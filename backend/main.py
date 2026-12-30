import json
import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from fastapi import (
    Depends,
    FastAPI,
    HTTPException,
    Query,
    WebSocket,
    WebSocketDisconnect,
    status,
)
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.orm import Session

from ai_service import (
    analyze_task,
    calculate_risk_level,
    generate_team_recommendations,
    rank_candidates,
    simulate_what_if,
)
from auth import (
    create_access_token,
    decode_access_token,
    get_current_user,
    require_roles,
    verify_password,
)
from chatbot_service import generate_assistant_reply
from database import SessionLocal, check_connection, get_db
from helpers import (
    create_notification,
    ensure_skills,
    fetch_employees,
    fetch_projects,
    fetch_tasks,
    fetch_teams,
    get_ai_weights,
    get_all_skill_names,
    log_activity,
    new_id,
    to_iso,
    utc_now_iso,
)
from realtime import realtime_manager
from routes_org import router as org_router
from routes_workflow import ensure_leave_schema, record_audit_log, router as workflow_router

ENV_PATH = Path(__file__).resolve().parent / ".env"
load_dotenv(dotenv_path=ENV_PATH)

raw_origins = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000",
)
ALLOWED_ORIGINS = [o.strip() for o in raw_origins.split(",") if o.strip()]


@asynccontextmanager
async def lifespan(_app: FastAPI):
    try:
        ensure_leave_schema()
    except Exception as exc:
        print(f"[startup] Warning: leave schema migration failed/skipped: {exc}")
    yield


app = FastAPI(title="Assignly.AI API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(workflow_router)
app.include_router(org_router)


# ── Request Models ────────────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    email: str | None = None
    username: str | None = None
    password: str


class SubtaskInput(BaseModel):
    id: str | None = None
    title: str
    completed: bool = False


class TeamMemberInput(BaseModel):
    employeeId: str
    role: str = "Member"
    progress: int = 0


class TaskCreateRequest(BaseModel):
    title: str = Field(min_length=2)
    description: str = ""
    department: str = "Engineering"
    priority: str = "Medium"
    deadline: str | None = None
    estimatedHours: float = 8.0
    type: str = "Individual"
    requiredSkills: list[str] = Field(default_factory=list)
    assignedEmployeeId: str | None = None
    assignedTeamId: str | None = None
    teamLeadId: str | None = None
    aiAuto: bool = False
    aiOriginalRecommendation: str | None = None
    subtasks: list[SubtaskInput] = Field(default_factory=list)
    teamMembers: list[TeamMemberInput] = Field(default_factory=list)


class TaskUpdateRequest(BaseModel):
    title: str | None = None
    description: str | None = None
    department: str | None = None
    priority: str | None = None
    status: str | None = None
    deadline: str | None = None
    estimatedHours: float | None = None
    progress: int | None = Field(default=None, ge=0, le=100)
    requiredSkills: list[str] | None = None
    assignedEmployeeId: str | None = None
    assignedTeamId: str | None = None
    teamLeadId: str | None = None
    aiOverridden: bool | None = None
    subtasks: list[SubtaskInput] | None = None
    teamMembers: list[TeamMemberInput] | None = None


class CommentCreateRequest(BaseModel):
    text: str = Field(min_length=1)
    type: str = "comment"


class FeedbackRequest(BaseModel):
    quality: float = Field(ge=0, le=5)
    timeliness: float = Field(ge=0, le=5)
    actualHours: float = Field(ge=0)
    notes: str = ""


class AIAnalyzeRequest(BaseModel):
    title: str = ""
    description: str = ""
    requiredSkills: list[str] = Field(default_factory=list)
    estimatedHours: float = 8.0
    priority: str = "Medium"
    excludeOnLeave: bool = False


class WhatIfRequest(BaseModel):
    employeeId: str
    taskId: str | None = None
    title: str = ""
    description: str = ""
    requiredSkills: list[str] = Field(default_factory=list)
    estimatedHours: float = 8.0
    priority: str = "Medium"


class ChatMessageRequest(BaseModel):
    text: str = Field(min_length=1)


class AssistantHistoryItem(BaseModel):
    role: str
    content: str = ""


class AssistantChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)
    history: list[AssistantHistoryItem] = Field(default_factory=list)


# ── Realtime WebSocket ────────────────────────────────────────────────────────

@app.websocket("/api/ws")
async def websocket_endpoint(websocket: WebSocket, token: str = Query(default="")):
    if not token:
        await websocket.close(code=1008, reason="Authentication token required")
        return

    try:
        payload = decode_access_token(token)
    except HTTPException as exc:
        await websocket.close(code=1008, reason=exc.detail)
        return

    user_id = payload.get("sub")
    if not user_id:
        await websocket.close(code=1008, reason="Invalid token payload")
        return

    with SessionLocal() as db:
        row = db.execute(
            text(
                """
                SELECT u.id, u.role, u.status, e.id AS employee_id, e.team_id
                FROM users u
                LEFT JOIN employees e ON e.user_id = u.id
                WHERE u.id = :uid
                """
            ),
            {"uid": user_id},
        ).mappings().first()

    if not row or row["status"] in ("deactivated", "inactive"):
        await websocket.close(code=1008, reason="Account unavailable")
        return

    conn = await realtime_manager.connect(
        websocket,
        user_id=row["id"],
        role=row["role"],
        employee_id=row["employee_id"],
        team_id=row["team_id"],
    )
    try:
        await websocket.send_json(
            {
                "event": "connected",
                "data": {
                    "userId": row["id"],
                    "role": row["role"],
                    "employeeId": row["employee_id"],
                    "teamId": row["team_id"],
                },
            }
        )
        while True:
            msg = await websocket.receive_text()
            if msg.strip().lower() == "ping":
                await websocket.send_json({"event": "pong"})
    except WebSocketDisconnect:
        pass
    except Exception:
        pass
    finally:
        await realtime_manager.disconnect(conn)


# ── Health & Auth ─────────────────────────────────────────────────────────────

@app.get("/api/health")
def health_check():
    db_ok = check_connection()
    return {"status": "ok" if db_ok else "degraded", "database": db_ok}


@app.post("/api/auth/login")
def login(body: LoginRequest, db: Session = Depends(get_db)):
    identifier = (body.email or body.username or "").strip()
    if not identifier:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email or username is required.",
        )

    row = db.execute(
        text(
            """
            SELECT u.id, u.name, u.email, u.username, u.password_hash, u.role, u.title,
                   u.department, u.avatar, u.phone, u.status, u.join_date,
                   e.id AS employee_id, e.team_id
            FROM users u
            LEFT JOIN employees e ON e.user_id = u.id
            WHERE LOWER(u.email) = LOWER(:ident) OR LOWER(u.username) = LOWER(:ident)
            """
        ),
        {"ident": identifier},
    ).mappings().first()

    if not row or not verify_password(body.password, row["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email/username or password.",
        )

    if row["status"] in ("deactivated", "inactive"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account has been deactivated. Login access disabled.",
        )

    token = create_access_token(row["id"], row["role"], row["email"])
    user = {
        "id": row["id"],
        "name": row["name"],
        "email": row["email"],
        "username": row["username"],
        "role": row["role"],
        "title": row["title"],
        "department": row["department"],
        "avatar": row["avatar"],
        "phone": row["phone"],
        "status": row["status"],
        "joinDate": to_iso(row["join_date"]),
        "employeeId": row["employee_id"],
        "teamId": row["team_id"],
    }
    return {"token": token, "tokenType": "bearer", "user": user}


@app.get("/api/auth/me")
def get_me(current_user: dict = Depends(get_current_user)):
    return {
        "id": current_user["id"],
        "name": current_user["name"],
        "email": current_user["email"],
        "username": current_user["username"],
        "role": current_user["role"],
        "title": current_user["title"],
        "department": current_user["department"],
        "avatar": current_user["avatar"],
        "phone": current_user["phone"],
        "status": current_user["status"],
        "joinDate": to_iso(current_user.get("join_date")),
        "employeeId": current_user.get("employee_id"),
        "teamId": current_user.get("team_id"),
    }


# ── Workforce, Teams, Skills & Projects ───────────────────────────────────────

@app.get("/api/employees")
def list_employees(_: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    return fetch_employees(db)


@app.get("/api/employees/{employee_id}")
def get_employee(
    employee_id: str,
    _: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    items = fetch_employees(db, employee_id=employee_id)
    if not items:
        raise HTTPException(status_code=404, detail="Employee not found.")
    return items[0]


@app.get("/api/teams")
def list_teams(_: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    return fetch_teams(db)


@app.get("/api/skills")
def list_skills(_: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    cats = db.execute(text("SELECT id, name FROM skill_categories ORDER BY id")).mappings().all()
    rows = db.execute(
        text("SELECT id, name, category_id FROM skills ORDER BY name")
    ).mappings().all()
    return {
        "categories": [{"id": c["id"], "name": c["name"]} for c in cats],
        "skills": [
            {"id": r["id"], "name": r["name"], "categoryId": r["category_id"]}
            for r in rows
        ],
    }


@app.get("/api/projects")
def list_projects(_: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    return fetch_projects(db)


# ── Tasks ─────────────────────────────────────────────────────────────────────

@app.get("/api/tasks")
def list_tasks(
    task_status: str | None = Query(default=None, alias="status"),
    department: str | None = Query(default=None),
    assigned_employee_id: str | None = Query(default=None, alias="assignedEmployeeId"),
    priority: str | None = Query(default=None),
    _: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    tasks = fetch_tasks(db)
    if task_status:
        tasks = [t for t in tasks if t["status"].lower() == task_status.lower()]
    if department:
        tasks = [t for t in tasks if t["department"].lower() == department.lower()]
    if assigned_employee_id:
        tasks = [
            t
            for t in tasks
            if t["assignedEmployeeId"] == assigned_employee_id
            or any(m["employeeId"] == assigned_employee_id for m in t["teamMembers"])
        ]
    if priority:
        tasks = [t for t in tasks if t["priority"].lower() == priority.lower()]
    return tasks


@app.get("/api/tasks/{task_id}")
def get_task(
    task_id: str,
    _: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    items = fetch_tasks(db, task_id=task_id)
    if not items:
        raise HTTPException(status_code=404, detail="Task not found.")
    return items[0]


@app.post("/api/tasks", status_code=status.HTTP_201_CREATED)
def create_task(
    body: TaskCreateRequest,
    current_user: dict = Depends(require_roles("manager", "teamLead", "admin")),
    db: Session = Depends(get_db),
):
    known_skills = get_all_skill_names(db)
    analysis = analyze_task(
        {
            "title": body.title,
            "description": body.description,
            "requiredSkills": body.requiredSkills,
            "estimatedHours": body.estimatedHours,
            "priority": body.priority,
        },
        known_skills=known_skills,
    )
    final_skills = body.requiredSkills or analysis["extractedSkills"]
    task_type = "Team" if body.type.lower() == "team" else "Individual"
    initial_status = "Assigned" if (body.assignedEmployeeId or body.assignedTeamId) else "To Do"
    now = utc_now_iso()
    task_id = new_id("task", 8)
    risk = calculate_risk_level(
        {"deadline": body.deadline, "status": initial_status, "progress": 0}
    )

    try:
        db.execute(
            text(
                """
                INSERT INTO tasks (
                    id, title, description, department, priority, status, task_type,
                    deadline, estimated_hours, progress, risk_level,
                    assigned_employee_id, assigned_team_id, team_lead_id,
                    ai_auto, ai_overridden, ai_original_recommendation,
                    created_by, created_at, assigned_at
                )
                VALUES (
                    :id, :title, :desc, :dept, :priority, :status, :ttype,
                    :deadline, :hours, 0, :risk,
                    :emp_id, :team_id, :lead_id,
                    :ai_auto, FALSE, :ai_rec,
                    :created_by, :created_at, :assigned_at
                )
                """
            ),
            {
                "id": task_id,
                "title": body.title.strip(),
                "desc": body.description.strip(),
                "dept": body.department,
                "priority": body.priority,
                "status": initial_status,
                "ttype": task_type,
                "deadline": body.deadline,
                "hours": body.estimatedHours,
                "risk": risk,
                "emp_id": body.assignedEmployeeId,
                "team_id": body.assignedTeamId,
                "lead_id": body.teamLeadId,
                "ai_auto": body.aiAuto,
                "ai_rec": body.aiOriginalRecommendation,
                "created_by": current_user["id"],
                "created_at": now,
                "assigned_at": now if (body.assignedEmployeeId or body.assignedTeamId) else None,
            },
        )

        for sid in ensure_skills(db, final_skills):
            db.execute(
                text(
                    """
                    INSERT INTO task_required_skills (task_id, skill_id)
                    VALUES (:tid, :sid)
                    ON CONFLICT (task_id, skill_id) DO NOTHING
                    """
                ),
                {"tid": task_id, "sid": sid},
            )

        for idx, sub in enumerate(body.subtasks):
            db.execute(
                text(
                    """
                    INSERT INTO task_subtasks (id, task_id, title, completed, sort_order)
                    VALUES (:id, :tid, :title, :done, :order)
                    """
                ),
                {
                    "id": sub.id or new_id("st"),
                    "tid": task_id,
                    "title": sub.title,
                    "done": sub.completed,
                    "order": idx,
                },
            )

        for m in body.teamMembers:
            db.execute(
                text(
                    """
                    INSERT INTO task_team_members (task_id, employee_id, role, progress)
                    VALUES (:tid, :eid, :role, :prog)
                    ON CONFLICT (task_id, employee_id) DO UPDATE SET role = EXCLUDED.role, progress = EXCLUDED.progress
                    """
                ),
                {"tid": task_id, "eid": m.employeeId, "role": m.role, "prog": m.progress},
            )

        log_activity(
            db,
            task_id,
            current_user["id"],
            current_user["name"],
            "created",
            f"Task created by {current_user['name']}",
        )

        if body.assignedEmployeeId:
            create_notification(
                db,
                notif_type="task_assigned",
                title="New Task Assigned",
                message=f'You have been assigned "{body.title}"',
                link=f"/employee/tasks/{task_id}",
                for_role="employee",
                for_employee_id=body.assignedEmployeeId,
            )

        record_audit_log(
            db,
            current_user["id"],
            "task_created",
            "task",
            task_id,
            {"title": body.title.strip(), "assignedEmployeeId": body.assignedEmployeeId},
        )
        db.commit()
    except Exception:
        db.rollback()
        raise

    created_task = fetch_tasks(db, task_id=task_id)[0]
    realtime_manager.emit_sync("task.created", created_task)
    if body.assignedEmployeeId:
        realtime_manager.emit_sync(
            "notification.created",
            {"type": "task_assigned", "taskId": task_id},
            employee_ids=[body.assignedEmployeeId],
        )
    return created_task


@app.patch("/api/tasks/{task_id}")
def update_task(
    task_id: str,
    body: TaskUpdateRequest,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    existing_list = fetch_tasks(db, task_id=task_id)
    if not existing_list:
        raise HTTPException(status_code=404, detail="Task not found.")
    existing = existing_list[0]

    role = current_user["role"]
    is_privileged = role in ("manager", "teamLead", "admin")
    emp_id = current_user.get("employee_id")

    if not is_privileged:
        is_owner = existing["assignedEmployeeId"] == emp_id or any(
            m["employeeId"] == emp_id for m in existing["teamMembers"]
        )
        if not is_owner:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only update tasks assigned to you.",
            )

    fields = body.model_dump(exclude_unset=True)
    if not is_privileged:
        allowed_emp_fields = {"status", "progress", "subtasks"}
        blocked = set(fields.keys()) - allowed_emp_fields
        if blocked:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Employees cannot modify: {', '.join(sorted(blocked))}",
            )

    now = utc_now_iso()
    sets: list[str] = []
    params: dict[str, Any] = {"tid": task_id}

    column_map = {
        "title": "title",
        "description": "description",
        "department": "department",
        "priority": "priority",
        "status": "status",
        "deadline": "deadline",
        "estimatedHours": "estimated_hours",
        "progress": "progress",
        "assignedEmployeeId": "assigned_employee_id",
        "assignedTeamId": "assigned_team_id",
        "teamLeadId": "team_lead_id",
        "aiOverridden": "ai_overridden",
    }

    for key, col in column_map.items():
        if key in fields:
            sets.append(f"{col} = :{key}")
            params[key] = fields[key]

    new_status = fields.get("status", existing["status"])
    new_progress = fields.get("progress", existing["progress"])
    new_deadline = fields.get("deadline", existing["deadline"])

    if "status" in fields and fields["status"] != existing["status"]:
        if new_status == "In Progress" and not existing["startedAt"]:
            sets.append("started_at = :started_at")
            params["started_at"] = now
        elif new_status == "Under Review":
            sets.append("submitted_at = :submitted_at")
            params["submitted_at"] = now
        elif new_status == "Completed":
            sets.append("completed_at = :completed_at")
            sets.append("reviewed_at = :reviewed_at")
            params["completed_at"] = now
            params["reviewed_at"] = now
            if "progress" not in fields:
                sets.append("progress = 100")
                new_progress = 100

    if "assignedEmployeeId" in fields and fields["assignedEmployeeId"] != existing["assignedEmployeeId"]:
        sets.append("assigned_at = :assigned_at")
        params["assigned_at"] = now

    new_risk = calculate_risk_level(
        {"deadline": new_deadline, "status": new_status, "progress": new_progress}
    )
    sets.append("risk_level = :risk_level")
    params["risk_level"] = new_risk

    try:
        if sets:
            db.execute(text(f"UPDATE tasks SET {', '.join(sets)} WHERE id = :tid"), params)

        if "requiredSkills" in fields and body.requiredSkills is not None:
            db.execute(text("DELETE FROM task_required_skills WHERE task_id = :tid"), {"tid": task_id})
            for sid in ensure_skills(db, body.requiredSkills):
                db.execute(
                    text(
                        """
                        INSERT INTO task_required_skills (task_id, skill_id)
                        VALUES (:tid, :sid)
                        ON CONFLICT (task_id, skill_id) DO NOTHING
                        """
                    ),
                    {"tid": task_id, "sid": sid},
                )

        if "subtasks" in fields and body.subtasks is not None:
            db.execute(text("DELETE FROM task_subtasks WHERE task_id = :tid"), {"tid": task_id})
            for idx, sub in enumerate(body.subtasks):
                db.execute(
                    text(
                        """
                        INSERT INTO task_subtasks (id, task_id, title, completed, sort_order)
                        VALUES (:id, :tid, :title, :done, :order)
                        """
                    ),
                    {
                        "id": sub.id or new_id("st"),
                        "tid": task_id,
                        "title": sub.title,
                        "done": sub.completed,
                        "order": idx,
                    },
                )

        if "teamMembers" in fields and body.teamMembers is not None:
            db.execute(text("DELETE FROM task_team_members WHERE task_id = :tid"), {"tid": task_id})
            for m in body.teamMembers:
                db.execute(
                    text(
                        """
                        INSERT INTO task_team_members (task_id, employee_id, role, progress)
                        VALUES (:tid, :eid, :role, :prog)
                        """
                    ),
                    {"tid": task_id, "eid": m.employeeId, "role": m.role, "prog": m.progress},
                )

        changed_bits = list(fields.keys())
        if changed_bits:
            log_activity(
                db,
                task_id,
                current_user["id"],
                current_user["name"],
                "updated",
                f"Updated {', '.join(changed_bits)}",
            )

        db.commit()
    except Exception:
        db.rollback()
        raise

    updated_task = fetch_tasks(db, task_id=task_id)[0]
    realtime_manager.emit_sync("task.updated", updated_task)
    return updated_task


@app.delete("/api/tasks/{task_id}")
def delete_task(
    task_id: str,
    current_user: dict = Depends(require_roles("manager", "admin")),
    db: Session = Depends(get_db),
):
    exists = db.execute(text("SELECT id, title FROM tasks WHERE id = :tid"), {"tid": task_id}).mappings().first()
    if not exists:
        raise HTTPException(status_code=404, detail="Task not found.")

    try:
        for table in (
            "project_tasks",
            "task_required_skills",
            "task_subtasks",
            "task_team_members",
            "time_sessions",
            "task_comments",
            "task_activity_history",
            "task_feedback",
            "reassignment_history",
        ):
            db.execute(text(f"DELETE FROM {table} WHERE task_id = :tid"), {"tid": task_id})
        db.execute(text("DELETE FROM tasks WHERE id = :tid"), {"tid": task_id})
        record_audit_log(
            db,
            current_user["id"],
            "task_deleted",
            "task",
            task_id,
            {"title": exists["title"]},
        )
        db.commit()
    except Exception:
        db.rollback()
        raise

    realtime_manager.emit_sync("task.deleted", {"id": task_id})
    return {"deleted": True, "id": task_id}


@app.post("/api/tasks/{task_id}/comments", status_code=status.HTTP_201_CREATED)
def add_comment(
    task_id: str,
    body: CommentCreateRequest,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task_row = db.execute(
        text(
            """
            SELECT id, title, assigned_employee_id, assigned_team_id, team_lead_id
            FROM tasks
            WHERE id = :tid
            """
        ),
        {"tid": task_id},
    ).mappings().first()
    if not task_row:
        raise HTTPException(status_code=404, detail="Task not found.")

    member_ids = db.execute(
        text("SELECT employee_id FROM task_team_members WHERE task_id = :tid"),
        {"tid": task_id},
    ).scalars().all()

    cid = new_id("c")
    now = utc_now_iso()
    clean_text = body.text.strip()
    is_blocker = body.type == "blocker"

    db.execute(
        text(
            """
            INSERT INTO task_comments (id, task_id, user_id, comment_type, text, created_at)
            VALUES (:id, :tid, :uid, :ctype, :txt, :cat)
            """
        ),
        {
            "id": cid,
            "tid": task_id,
            "uid": current_user["id"],
            "ctype": body.type,
            "txt": clean_text,
            "cat": now,
        },
    )

    # Persist real-time DB notifications for relevant participants
    sender_emp_id = current_user.get("employee_id")
    sender_role = current_user["role"]
    snippet = clean_text if len(clean_text) <= 100 else f"{clean_text[:97]}..."
    notif_type = "high_risk" if is_blocker else "task_comment"
    notif_title = "Blocker Reported" if is_blocker else "New Task Comment"

    notified_emp_ids: list[str] = []
    notify_managers = False

    if sender_role in ("manager", "teamLead", "admin"):
        candidates = set(member_ids)
        if task_row["assigned_employee_id"]:
            candidates.add(task_row["assigned_employee_id"])
        candidates.discard(sender_emp_id)
        for eid in candidates:
            if not eid:
                continue
            create_notification(
                db,
                notif_type=notif_type,
                title=notif_title,
                message=f'{current_user["name"]} on "{task_row["title"]}": {snippet}',
                link=f"/employee/tasks/{task_id}",
                for_role="employee",
                for_employee_id=eid,
            )
            notified_emp_ids.append(eid)
        if is_blocker and sender_role == "teamLead":
            notify_managers = True
            create_notification(
                db,
                notif_type=notif_type,
                title=notif_title,
                message=f'{current_user["name"]} logged a blocker on "{task_row["title"]}": {snippet}',
                link=f"/manager/tasks/{task_id}",
                for_role="manager",
            )
    else:
        notify_managers = True
        create_notification(
            db,
            notif_type=notif_type,
            title=notif_title,
            message=f'{current_user["name"]} on "{task_row["title"]}": {snippet}',
            link=f"/manager/tasks/{task_id}",
            for_role="manager",
        )
        lead_id = task_row["team_lead_id"]
        if lead_id and lead_id != sender_emp_id:
            create_notification(
                db,
                notif_type=notif_type,
                title=notif_title,
                message=f'{current_user["name"]} on "{task_row["title"]}": {snippet}',
                link=f"/tasks/{task_id}",
                for_role="teamLead",
                for_employee_id=lead_id,
            )
            notified_emp_ids.append(lead_id)

    db.commit()

    comment_data = {
        "id": cid,
        "taskId": task_id,
        "userId": current_user["id"],
        "userName": current_user["name"],
        "userAvatar": current_user["avatar"],
        "type": body.type,
        "text": clean_text,
        "createdAt": now,
    }
    realtime_manager.emit_sync("task.comment_added", comment_data)
    if notify_managers or notified_emp_ids:
        realtime_manager.emit_sync(
            "notification.created",
            {"type": notif_type, "taskId": task_id},
            roles=["manager"] if notify_managers else None,
            employee_ids=notified_emp_ids or None,
        )
    return comment_data


@app.post("/api/tasks/{task_id}/feedback")
def submit_feedback(
    task_id: str,
    body: FeedbackRequest,
    current_user: dict = Depends(require_roles("manager", "teamLead", "admin")),
    db: Session = Depends(get_db),
):
    task_row = db.execute(
        text("SELECT id, title, assigned_employee_id FROM tasks WHERE id = :tid"),
        {"tid": task_id},
    ).mappings().first()
    if not task_row:
        raise HTTPException(status_code=404, detail="Task not found.")

    member_ids = db.execute(
        text("SELECT employee_id FROM task_team_members WHERE task_id = :tid"),
        {"tid": task_id},
    ).scalars().all()

    now = utc_now_iso()
    clean_notes = body.notes.strip()
    db.execute(
        text(
            """
            INSERT INTO task_feedback (id, task_id, reviewer_user_id, quality, timeliness, actual_hours, notes, reviewed_at)
            VALUES (:id, :tid, :uid, :q, :tm, :hrs, :notes, :rat)
            ON CONFLICT (task_id) DO UPDATE SET
                reviewer_user_id = EXCLUDED.reviewer_user_id,
                quality = EXCLUDED.quality,
                timeliness = EXCLUDED.timeliness,
                actual_hours = EXCLUDED.actual_hours,
                notes = EXCLUDED.notes,
                reviewed_at = EXCLUDED.reviewed_at
            """
        ),
        {
            "id": f"fb-{task_id}",
            "tid": task_id,
            "uid": current_user["id"],
            "q": body.quality,
            "tm": body.timeliness,
            "hrs": body.actualHours,
            "notes": clean_notes,
            "rat": now,
        },
    )
    log_activity(
        db,
        task_id,
        current_user["id"],
        current_user["name"],
        "feedback",
        f"Review submitted (Quality: {body.quality}, Timeliness: {body.timeliness})",
    )

    reviewer_emp_id = current_user.get("employee_id")
    candidates = set(member_ids)
    if task_row["assigned_employee_id"]:
        candidates.add(task_row["assigned_employee_id"])
    candidates.discard(reviewer_emp_id)

    snippet = clean_notes if len(clean_notes) <= 90 else f"{clean_notes[:87]}..."
    msg = f'{current_user["name"]} submitted feedback on "{task_row["title"]}" (Quality: {body.quality}/5).'
    if snippet:
        msg += f" {snippet}"

    notified_emp_ids: list[str] = []
    for eid in candidates:
        if not eid:
            continue
        create_notification(
            db,
            notif_type="task_feedback",
            title="Feedback Received",
            message=msg,
            link=f"/employee/tasks/{task_id}",
            for_role="employee",
            for_employee_id=eid,
        )
        notified_emp_ids.append(eid)

    db.commit()

    updated_task = fetch_tasks(db, task_id=task_id)[0]
    realtime_manager.emit_sync("task.updated", updated_task)
    if notified_emp_ids:
        realtime_manager.emit_sync(
            "notification.created",
            {"type": "task_feedback", "taskId": task_id},
            employee_ids=notified_emp_ids,
        )
    return updated_task


# ── AI Recommendation Engine ──────────────────────────────────────────────────

@app.post("/api/ai/analyze-task")
def ai_analyze_task(
    body: AIAnalyzeRequest,
    _: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    known_skills = get_all_skill_names(db)
    weights = get_ai_weights(db)
    employees = fetch_employees(db)

    task_payload = {
        "title": body.title,
        "description": body.description,
        "requiredSkills": body.requiredSkills,
        "estimatedHours": body.estimatedHours,
        "priority": body.priority,
    }
    analysis = analyze_task(task_payload, known_skills=known_skills)
    task_for_matching = {**task_payload, "requiredSkills": analysis["extractedSkills"]}

    ranked = rank_candidates(
        employees,
        task_for_matching,
        weights=weights,
        exclude_on_leave=body.excludeOnLeave,
    )
    teams = generate_team_recommendations(employees, task_for_matching, weights=weights)

    return {
        "analysis": analysis,
        "weightsUsed": weights,
        "rankedCandidates": ranked,
        "teamRecommendations": teams,
    }


@app.post("/api/ai/what-if")
def ai_what_if(
    body: WhatIfRequest,
    _: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    emp_list = fetch_employees(db, employee_id=body.employeeId)
    if not emp_list:
        raise HTTPException(status_code=404, detail="Employee not found.")

    if body.taskId:
        t_list = fetch_tasks(db, task_id=body.taskId)
        if not t_list:
            raise HTTPException(status_code=404, detail="Task not found.")
        task_payload = t_list[0]
    else:
        known_skills = get_all_skill_names(db)
        task_payload = {
            "title": body.title,
            "description": body.description,
            "requiredSkills": body.requiredSkills,
            "estimatedHours": body.estimatedHours,
            "priority": body.priority,
        }
        if not task_payload["requiredSkills"]:
            task_payload["requiredSkills"] = analyze_task(task_payload, known_skills)["extractedSkills"]

    weights = get_ai_weights(db)
    return simulate_what_if(emp_list[0], task_payload, weights=weights)


# ── Ask Assi Chatbot ──────────────────────────────────────────────────────────

@app.post("/api/ai/chat")
def ai_chat(
    body: AssistantChatRequest,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not body.message.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Message cannot be empty.",
        )
    history_dicts = [h.model_dump() for h in body.history]
    return generate_assistant_reply(db, current_user, body.message, history_dicts)


# ── Notifications ─────────────────────────────────────────────────────────────

@app.get("/api/notifications")
def list_notifications(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user["role"] == "admin":
        rows = db.execute(
            text(
                """
                SELECT id, type, title, message, link, for_role, for_user_id, for_employee_id, is_read, created_at
                FROM notifications
                ORDER BY created_at DESC
                """
            )
        ).mappings().all()
    else:
        rows = db.execute(
            text(
                """
                SELECT id, type, title, message, link, for_role, for_user_id, for_employee_id, is_read, created_at
                FROM notifications
                WHERE for_user_id = :uid
                   OR for_employee_id = :eid
                   OR (for_role = :role AND for_user_id IS NULL AND for_employee_id IS NULL)
                ORDER BY created_at DESC
                """
            ),
            {
                "uid": current_user["id"],
                "eid": current_user.get("employee_id"),
                "role": current_user["role"],
            },
        ).mappings().all()

    return [
        {
            "id": r["id"],
            "type": r["type"],
            "title": r["title"],
            "message": r["message"],
            "link": r["link"],
            "forRole": r["for_role"],
            "forUserId": r["for_user_id"],
            "forEmployeeId": r["for_employee_id"],
            "read": bool(r["is_read"]),
            "createdAt": to_iso(r["created_at"]),
        }
        for r in rows
    ]


@app.patch("/api/notifications/{notif_id}/read")
def mark_notification_read(
    notif_id: str,
    _: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    res = db.execute(
        text("UPDATE notifications SET is_read = TRUE WHERE id = :nid RETURNING id"),
        {"nid": notif_id},
    ).first()
    if not res:
        raise HTTPException(status_code=404, detail="Notification not found.")
    db.commit()
    return {"id": notif_id, "read": True}


@app.post("/api/notifications/read-all")
def mark_all_notifications_read(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user["role"] == "admin":
        db.execute(text("UPDATE notifications SET is_read = TRUE"))
    else:
        db.execute(
            text(
                """
                UPDATE notifications SET is_read = TRUE
                WHERE for_user_id = :uid
                   OR for_employee_id = :eid
                   OR (for_role = :role AND for_user_id IS NULL AND for_employee_id IS NULL)
                """
            ),
            {
                "uid": current_user["id"],
                "eid": current_user.get("employee_id"),
                "role": current_user["role"],
            },
        )
    db.commit()
    return {"ok": True}


# ── Team Chat ─────────────────────────────────────────────────────────────────

@app.get("/api/teams/{team_id}/messages")
def list_team_messages(
    team_id: str,
    _: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = db.execute(
        text(
            """
            SELECT m.id, m.team_id, m.sender_user_id, m.sender_employee_id, m.text, m.created_at,
                   u.name AS sender_name, u.avatar AS sender_avatar, u.role AS sender_role
            FROM team_messages m
            LEFT JOIN users u ON u.id = m.sender_user_id
            WHERE m.team_id = :tid
            ORDER BY m.created_at ASC
            """
        ),
        {"tid": team_id},
    ).mappings().all()
    return [
        {
            "id": r["id"],
            "teamId": r["team_id"],
            "senderUserId": r["sender_user_id"],
            "senderEmployeeId": r["sender_employee_id"],
            "senderName": r["sender_name"],
            "senderAvatar": r["sender_avatar"],
            "senderRole": r["sender_role"],
            "text": r["text"],
            "createdAt": to_iso(r["created_at"]),
        }
        for r in rows
    ]


@app.post("/api/teams/{team_id}/messages", status_code=status.HTTP_201_CREATED)
def send_team_message(
    team_id: str,
    body: ChatMessageRequest,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    team_exists = db.execute(text("SELECT id FROM teams WHERE id = :tid"), {"tid": team_id}).first()
    if not team_exists:
        raise HTTPException(status_code=404, detail="Team not found.")

    mid = new_id("m")
    now = utc_now_iso()
    db.execute(
        text(
            """
            INSERT INTO team_messages (id, team_id, sender_user_id, sender_employee_id, text, created_at)
            VALUES (:id, :tid, :uid, :eid, :txt, :cat)
            """
        ),
        {
            "id": mid,
            "tid": team_id,
            "uid": current_user["id"],
            "eid": current_user.get("employee_id"),
            "txt": body.text.strip(),
            "cat": now,
        },
    )
    db.commit()

    msg_data = {
        "id": mid,
        "teamId": team_id,
        "senderUserId": current_user["id"],
        "senderEmployeeId": current_user.get("employee_id"),
        "senderName": current_user["name"],
        "senderAvatar": current_user["avatar"],
        "senderRole": current_user["role"],
        "text": body.text.strip(),
        "createdAt": now,
    }
    realtime_manager.emit_sync(
        "team_message.created",
        msg_data,
        team_ids=[team_id],
        roles=["manager", "admin"],
    )
    return msg_data


# ── System Settings ───────────────────────────────────────────────────────────

@app.get("/api/settings")
def get_settings(_: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = db.execute(text("SELECT key, value_json FROM system_settings")).mappings().all()
    return {r["key"]: r["value_json"] for r in rows}


@app.put("/api/settings/{key}")
def update_setting(
    key: str,
    payload: dict[str, Any],
    current_user: dict = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    db.execute(
        text(
            """
            INSERT INTO system_settings (key, value_json, updated_by)
            VALUES (:key, CAST(:val AS jsonb), :uid)
            ON CONFLICT (key) DO UPDATE SET
                value_json = EXCLUDED.value_json,
                updated_by = EXCLUDED.updated_by
            """
        ),
        {"key": key, "val": json.dumps(payload), "uid": current_user["id"]},
    )
    record_audit_log(
        db,
        current_user["id"],
        "setting_updated",
        "system_setting",
        key,
        {"key": key},
    )
    db.commit()
    realtime_manager.emit_sync("settings.updated", {"key": key, "value": payload})
    return {"key": key, "value": payload}