import re
from datetime import date
from typing import Any
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from auth import (
    create_access_token,
    get_current_user,
    hash_password,
    require_roles,
    verify_password,
)
from database import get_db
from helpers import (
    ensure_skills,
    fetch_employees,
    fetch_projects,
    fetch_teams,
    new_id,
    skill_slug,
    to_iso,
    utc_now_iso,
)
from realtime import realtime_manager
from routes_workflow import record_audit_log

router = APIRouter(prefix="/api", tags=["Organization & CRUD"])

ALLOWED_ROLES = {"manager", "teamLead", "employee", "admin"}
ALLOWED_USER_STATUSES = {"active", "inactive", "deactivated"}
ALLOWED_EMP_STATUSES = {"available", "busy", "active", "on_leave", "deactivated"}
ALLOWED_LEAVE_STATUSES = {"Active", "On Leave", "Partial"}


# ── Helpers ───────────────────────────────────────────────────────────────────

def _clean_opt(val: str | None) -> str | None:
    if val is None:
        return None
    s = val.strip()
    return s or None


def _generate_username(db: Session, email: str, preferred: str | None = None) -> str:
    base = (preferred or email.split("@")[0]).strip().lower()
    base = re.sub(r"[^a-z0-9._-]+", "", base) or "user"
    candidate = base
    while db.execute(
        text("SELECT 1 FROM users WHERE LOWER(username) = LOWER(:u) LIMIT 1"),
        {"u": candidate},
    ).first():
        candidate = f"{base}-{uuid4().hex[:4]}"
    return candidate


def _ensure_team_exists(db: Session, team_id: str) -> None:
    if not db.execute(text("SELECT 1 FROM teams WHERE id = :tid"), {"tid": team_id}).first():
        raise HTTPException(status_code=404, detail="Team not found.")


def _ensure_employee_exists(db: Session, employee_id: str) -> None:
    if not db.execute(text("SELECT 1 FROM employees WHERE id = :eid"), {"eid": employee_id}).first():
        raise HTTPException(status_code=404, detail="Employee not found.")


def _serialize_user_row(r: Any) -> dict:
    return {
        "id": r["id"],
        "name": r["name"],
        "email": r["email"],
        "username": r["username"],
        "role": r["role"],
        "title": r["title"],
        "department": r["department"],
        "avatar": r["avatar"],
        "phone": r["phone"],
        "status": r["status"],
        "joinDate": to_iso(r["join_date"]),
        "employeeId": r["employee_id"],
        "teamId": r["team_id"],
    }


def _fetch_user_by_id(db: Session, user_id: str) -> dict | None:
    row = db.execute(
        text(
            """
            SELECT u.id, u.name, u.email, u.username, u.role, u.title, u.department,
                   u.avatar, u.phone, u.status, u.join_date,
                   e.id AS employee_id, e.team_id
            FROM users u
            LEFT JOIN employees e ON e.user_id = u.id
            WHERE u.id = :uid
            """
        ),
        {"uid": user_id},
    ).mappings().first()
    return _serialize_user_row(row) if row else None


def _sync_single_employee_team(db: Session, employee_id: str, old_team_id: str | None, new_team_id: str | None) -> None:
    if new_team_id:
        _ensure_team_exists(db, new_team_id)
    db.execute(
        text("UPDATE employees SET team_id = :tid, updated_at = NOW() WHERE id = :eid"),
        {"tid": new_team_id, "eid": employee_id},
    )
    if old_team_id and old_team_id != new_team_id:
        db.execute(
            text("DELETE FROM team_members WHERE team_id = :tid AND employee_id = :eid"),
            {"tid": old_team_id, "eid": employee_id},
        )
    if new_team_id:
        db.execute(
            text(
                """
                INSERT INTO team_members (team_id, employee_id)
                VALUES (:tid, :eid)
                ON CONFLICT (team_id, employee_id) DO NOTHING
                """
            ),
            {"tid": new_team_id, "eid": employee_id},
        )


def _category_slug(db: Session, name: str) -> str:
    base = "cat-" + (re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "general")
    candidate = base
    if db.execute(text("SELECT 1 FROM skill_categories WHERE id = :id"), {"id": candidate}).first():
        candidate = f"{base}-{uuid4().hex[:4]}"
    return candidate


def _unique_skill_id(db: Session, name: str) -> str:
    candidate = skill_slug(name)
    if db.execute(text("SELECT 1 FROM skills WHERE id = :id"), {"id": candidate}).first():
        candidate = f"{candidate}-{uuid4().hex[:4]}"
    return candidate


def _get_team_by_id(db: Session, team_id: str) -> dict | None:
    return next((t for t in fetch_teams(db) if t["id"] == team_id), None)


def _get_project_by_id(db: Session, project_id: str) -> dict | None:
    return next((p for p in fetch_projects(db) if p["id"] == project_id), None)


# ── Request Models ────────────────────────────────────────────────────────────

class SignupRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: str = Field(min_length=5, max_length=160)
    username: str | None = Field(default=None, max_length=60)
    password: str = Field(min_length=6, max_length=128)
    title: str = Field(default="Team Member", max_length=120)
    department: str = Field(default="Engineering", max_length=80)
    phone: str | None = Field(default=None, max_length=40)
    avatar: str | None = None


class ProfileUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    phone: str | None = Field(default=None, max_length=40)
    avatar: str | None = None
    currentPassword: str | None = None
    newPassword: str | None = Field(default=None, min_length=6, max_length=128)


class UserCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: str = Field(min_length=5, max_length=160)
    username: str | None = Field(default=None, max_length=60)
    password: str = Field(min_length=6, max_length=128)
    role: str = "employee"
    title: str = Field(default="Team Member", max_length=120)
    department: str = Field(default="Engineering", max_length=80)
    phone: str | None = Field(default=None, max_length=40)
    avatar: str | None = None
    status: str = "active"
    teamId: str | None = None
    capacity: int = Field(default=40, gt=0)
    experience: int = Field(default=1, ge=0)


class UserUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    username: str | None = Field(default=None, max_length=60)
    password: str | None = Field(default=None, min_length=6, max_length=128)
    role: str | None = None
    title: str | None = Field(default=None, max_length=120)
    department: str | None = Field(default=None, max_length=80)
    phone: str | None = Field(default=None, max_length=40)
    avatar: str | None = None
    status: str | None = None
    teamId: str | None = None


class EmployeeUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    title: str | None = Field(default=None, max_length=120)
    department: str | None = Field(default=None, max_length=80)
    phone: str | None = Field(default=None, max_length=40)
    avatar: str | None = None
    teamId: str | None = None
    capacity: int | None = Field(default=None, gt=0)
    workload: int | None = Field(default=None, ge=0, le=100)
    availability: int | None = Field(default=None, ge=0, le=100)
    experience: int | None = Field(default=None, ge=0)
    leadershipScore: int | None = Field(default=None, ge=0, le=100)
    leaveStatus: str | None = None
    status: str | None = None


class EmployeeSkillUpsertRequest(BaseModel):
    skillId: str | None = None
    name: str | None = Field(default=None, min_length=1, max_length=80)
    proficiency: int = Field(ge=0, le=100)
    verify: bool = False


class TeamCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    department: str = Field(default="Engineering", max_length=80)
    leadEmployeeId: str | None = None
    memberIds: list[str] = Field(default_factory=list)


class TeamUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    department: str | None = Field(default=None, max_length=80)
    leadEmployeeId: str | None = None
    memberIds: list[str] | None = None
    activeProjects: int | None = Field(default=None, ge=0)
    completedProjects: int | None = Field(default=None, ge=0)


class TeamMemberAddRequest(BaseModel):
    employeeId: str


class SkillCategoryCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=80)


class SkillCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    categoryId: str | None = None


class SkillUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=80)
    categoryId: str | None = None


class ProjectCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=160)
    description: str = ""
    department: str = Field(default="Engineering", max_length=80)
    status: str = Field(default="In Progress", max_length=50)
    progress: int = Field(default=0, ge=0, le=100)
    startDate: date | None = None
    deadline: date | None = None
    teamId: str | None = None
    teamLeadId: str | None = None
    memberIds: list[str] = Field(default_factory=list)
    taskIds: list[str] = Field(default_factory=list)


class ProjectUpdateRequest(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=160)
    description: str | None = None
    department: str | None = Field(default=None, max_length=80)
    status: str | None = Field(default=None, max_length=50)
    progress: int | None = Field(default=None, ge=0, le=100)
    startDate: date | None = None
    deadline: date | None = None
    teamId: str | None = None
    teamLeadId: str | None = None
    memberIds: list[str] | None = None
    taskIds: list[str] | None = None


# ── Public Signup & Self Profile ──────────────────────────────────────────────

@router.post("/auth/signup", status_code=status.HTTP_201_CREATED)
def signup(body: SignupRequest, db: Session = Depends(get_db)):
    clean_email = body.email.strip().lower()
    if "@" not in clean_email or "." not in clean_email.split("@")[-1]:
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")

    dup_email = db.execute(
        text("SELECT 1 FROM users WHERE LOWER(email) = LOWER(:email) LIMIT 1"),
        {"email": clean_email},
    ).first()
    if dup_email:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    preferred_user = _clean_opt(body.username)
    if preferred_user:
        dup_user = db.execute(
            text("SELECT 1 FROM users WHERE LOWER(username) = LOWER(:u) LIMIT 1"),
            {"u": preferred_user},
        ).first()
        if dup_user:
            raise HTTPException(status_code=409, detail="That username is already taken.")
        username = preferred_user
    else:
        username = _generate_username(db, clean_email)

    uid = new_id("u", 8)
    eid = new_id("e", 8)
    now = utc_now_iso()
    pw_hash = hash_password(body.password)

    try:
        db.execute(
            text(
                """
                INSERT INTO users (
                    id, name, email, username, password_hash, role, title,
                    department, avatar, phone, status, created_at, updated_at
                )
                VALUES (
                    :id, :name, :email, :username, :pw, 'employee', :title,
                    :dept, :avatar, :phone, 'active', :now, :now
                )
                """
            ),
            {
                "id": uid,
                "name": body.name.strip(),
                "email": clean_email,
                "username": username,
                "pw": pw_hash,
                "title": body.title.strip() or "Team Member",
                "dept": body.department.strip() or "Engineering",
                "avatar": _clean_opt(body.avatar),
                "phone": _clean_opt(body.phone),
                "now": now,
            },
        )
        db.execute(
            text(
                """
                INSERT INTO employees (id, user_id, team_id, capacity_hours, experience_years, status, updated_at)
                VALUES (:eid, :uid, NULL, 40, 1, 'available', :now)
                """
            ),
            {"eid": eid, "uid": uid, "now": now},
        )
        record_audit_log(
            db,
            uid,
            "user_signed_up",
            "user",
            uid,
            {"email": clean_email, "role": "employee"},
        )
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Email or username already exists.")
    except Exception:
        db.rollback()
        raise

    user = _fetch_user_by_id(db, uid)
    token = create_access_token(uid, "employee", clean_email)
    realtime_manager.emit_sync("employee.created", {"employeeId": eid, "userId": uid}, roles=["admin", "manager"])
    return {"token": token, "tokenType": "bearer", "user": user}


@router.patch("/auth/me")
def update_my_profile(
    body: ProfileUpdateRequest,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    fields = body.model_dump(exclude_unset=True)
    sets: list[str] = ["updated_at = NOW()"]
    params: dict[str, Any] = {"uid": current_user["id"]}

    if "name" in fields and body.name is not None:
        sets.append("name = :name")
        params["name"] = body.name.strip()
    if "phone" in fields:
        sets.append("phone = :phone")
        params["phone"] = _clean_opt(body.phone)
    if "avatar" in fields:
        sets.append("avatar = :avatar")
        params["avatar"] = _clean_opt(body.avatar)

    if body.newPassword:
        if not body.currentPassword:
            raise HTTPException(
                status_code=400,
                detail="currentPassword is required to change your password.",
            )
        pw_row = db.execute(
            text("SELECT password_hash FROM users WHERE id = :uid"),
            {"uid": current_user["id"]},
        ).mappings().first()
        if not pw_row or not verify_password(body.currentPassword, pw_row["password_hash"]):
            raise HTTPException(status_code=401, detail="Current password is incorrect.")
        sets.append("password_hash = :pw")
        params["pw"] = hash_password(body.newPassword)

    db.execute(text(f"UPDATE users SET {', '.join(sets)} WHERE id = :uid"), params)
    db.commit()

    updated = _fetch_user_by_id(db, current_user["id"])
    if updated and updated.get("employeeId"):
        realtime_manager.emit_sync("employee.updated", {"employeeId": updated["employeeId"]})
    return updated


# ── Users CRUD (Admin Governance) ─────────────────────────────────────────────

@router.get("/users")
def list_users(
    _: dict = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    rows = db.execute(
        text(
            """
            SELECT u.id, u.name, u.email, u.username, u.role, u.title, u.department,
                   u.avatar, u.phone, u.status, u.join_date,
                   e.id AS employee_id, e.team_id
            FROM users u
            LEFT JOIN employees e ON e.user_id = u.id
            ORDER BY u.created_at DESC, u.id ASC
            """
        )
    ).mappings().all()
    return [_serialize_user_row(r) for r in rows]


@router.post("/users", status_code=status.HTTP_201_CREATED)
def create_user(
    body: UserCreateRequest,
    current_user: dict = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    if body.role not in ALLOWED_ROLES:
        raise HTTPException(status_code=400, detail=f"Invalid role. Allowed: {', '.join(sorted(ALLOWED_ROLES))}")
    if body.status not in ALLOWED_USER_STATUSES:
        raise HTTPException(status_code=400, detail=f"Invalid status. Allowed: {', '.join(sorted(ALLOWED_USER_STATUSES))}")

    clean_email = body.email.strip().lower()
    if db.execute(text("SELECT 1 FROM users WHERE LOWER(email) = LOWER(:e)"), {"e": clean_email}).first():
        raise HTTPException(status_code=409, detail="Email already exists.")

    team_id = _clean_opt(body.teamId)
    if team_id:
        _ensure_team_exists(db, team_id)

    preferred = _clean_opt(body.username)
    if preferred and db.execute(text("SELECT 1 FROM users WHERE LOWER(username) = LOWER(:u)"), {"u": preferred}).first():
        raise HTTPException(status_code=409, detail="Username already exists.")
    username = preferred or _generate_username(db, clean_email)

    uid = new_id("u", 8)
    eid = new_id("e", 8)
    emp_status = "deactivated" if body.status in ("deactivated", "inactive") else "available"
    now = utc_now_iso()

    try:
        db.execute(
            text(
                """
                INSERT INTO users (
                    id, name, email, username, password_hash, role, title,
                    department, avatar, phone, status, created_at, updated_at
                )
                VALUES (
                    :id, :name, :email, :username, :pw, :role, :title,
                    :dept, :avatar, :phone, :status, :now, :now
                )
                """
            ),
            {
                "id": uid,
                "name": body.name.strip(),
                "email": clean_email,
                "username": username,
                "pw": hash_password(body.password),
                "role": body.role,
                "title": body.title.strip() or "Team Member",
                "dept": body.department.strip() or "Engineering",
                "avatar": _clean_opt(body.avatar),
                "phone": _clean_opt(body.phone),
                "status": body.status,
                "now": now,
            },
        )
        db.execute(
            text(
                """
                INSERT INTO employees (
                    id, user_id, team_id, capacity_hours, experience_years, status, updated_at
                )
                VALUES (:eid, :uid, :tid, :cap, :exp, :estatus, :now)
                """
            ),
            {
                "eid": eid,
                "uid": uid,
                "tid": team_id,
                "cap": body.capacity,
                "exp": body.experience,
                "estatus": emp_status,
                "now": now,
            },
        )
        if team_id:
            db.execute(
                text(
                    """
                    INSERT INTO team_members (team_id, employee_id)
                    VALUES (:tid, :eid)
                    ON CONFLICT (team_id, employee_id) DO NOTHING
                    """
                ),
                {"tid": team_id, "eid": eid},
            )
        record_audit_log(
            db,
            current_user["id"],
            "user_created",
            "user",
            uid,
            {"email": clean_email, "role": body.role, "status": body.status},
        )
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Email or username already exists.")
    except Exception:
        db.rollback()
        raise

    created = _fetch_user_by_id(db, uid)
    realtime_manager.emit_sync("employee.created", {"employeeId": eid, "userId": uid})
    return created


@router.patch("/users/{user_id}")
def update_user(
    user_id: str,
    body: UserUpdateRequest,
    current_user: dict = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    existing = _fetch_user_by_id(db, user_id)
    if not existing:
        raise HTTPException(status_code=404, detail="User not found.")

    fields = body.model_dump(exclude_unset=True)
    if "role" in fields and body.role not in ALLOWED_ROLES:
        raise HTTPException(status_code=400, detail=f"Invalid role. Allowed: {', '.join(sorted(ALLOWED_ROLES))}")
    if "status" in fields and body.status not in ALLOWED_USER_STATUSES:
        raise HTTPException(status_code=400, detail=f"Invalid status. Allowed: {', '.join(sorted(ALLOWED_USER_STATUSES))}")
    if user_id == current_user["id"] and fields.get("status") in ("inactive", "deactivated"):
        raise HTTPException(status_code=400, detail="You cannot deactivate your own admin account.")

    sets: list[str] = ["updated_at = NOW()"]
    params: dict[str, Any] = {"uid": user_id}

    for key, col in (
        ("name", "name"),
        ("role", "role"),
        ("title", "title"),
        ("department", "department"),
        ("status", "status"),
    ):
        if key in fields and fields[key] is not None:
            sets.append(f"{col} = :{key}")
            params[key] = fields[key].strip() if isinstance(fields[key], str) else fields[key]

    for opt_key in ("username", "phone", "avatar"):
        if opt_key in fields:
            sets.append(f"{opt_key} = :{opt_key}")
            params[opt_key] = _clean_opt(fields[opt_key])

    if body.password:
        sets.append("password_hash = :pw")
        params["pw"] = hash_password(body.password)

    try:
        db.execute(text(f"UPDATE users SET {', '.join(sets)} WHERE id = :uid"), params)

        emp_id = existing.get("employeeId")
        if emp_id:
            if "status" in fields:
                if body.status in ("inactive", "deactivated"):
                    db.execute(
                        text("UPDATE employees SET status = 'deactivated', updated_at = NOW() WHERE id = :eid"),
                        {"eid": emp_id},
                    )
                elif body.status == "active":
                    db.execute(
                        text(
                            """
                            UPDATE employees
                            SET status = CASE
                                WHEN leave_status = 'On Leave' THEN 'on_leave'
                                WHEN workload_pct >= 80 THEN 'busy'
                                ELSE 'available'
                            END,
                            updated_at = NOW()
                            WHERE id = :eid AND status = 'deactivated'
                            """
                        ),
                        {"eid": emp_id},
                    )
            if "teamId" in fields:
                _sync_single_employee_team(db, emp_id, existing.get("teamId"), _clean_opt(body.teamId))

        safe_meta = {k: v for k, v in fields.items() if k != "password"}
        if body.password:
            safe_meta["passwordReset"] = True
        record_audit_log(db, current_user["id"], "user_updated", "user", user_id, safe_meta)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Username or email already exists.")
    except Exception:
        db.rollback()
        raise

    updated = _fetch_user_by_id(db, user_id)
    if updated and updated.get("employeeId"):
        realtime_manager.emit_sync("employee.updated", {"employeeId": updated["employeeId"], "userId": user_id})
    return updated


@router.delete("/users/{user_id}")
def delete_user(
    user_id: str,
    current_user: dict = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    if user_id == current_user["id"]:
        raise HTTPException(status_code=400, detail="You cannot delete your own account.")
    existing = _fetch_user_by_id(db, user_id)
    if not existing:
        raise HTTPException(status_code=404, detail="User not found.")

    try:
        db.execute(text("DELETE FROM users WHERE id = :uid"), {"uid": user_id})
        record_audit_log(
            db,
            current_user["id"],
            "user_deleted",
            "user",
            user_id,
            {"email": existing["email"], "role": existing["role"]},
        )
        db.commit()
    except Exception:
        db.rollback()
        raise

    realtime_manager.emit_sync(
        "employee.deleted",
        {"userId": user_id, "employeeId": existing.get("employeeId")},
    )
    return {"deleted": True, "id": user_id}


# ── Employee Profile & Skills ─────────────────────────────────────────────────

@router.patch("/employees/{employee_id}")
def update_employee(
    employee_id: str,
    body: EmployeeUpdateRequest,
    current_user: dict = Depends(require_roles("admin", "manager", "teamLead")),
    db: Session = Depends(get_db),
):
    emp_row = db.execute(
        text("SELECT id, user_id, team_id FROM employees WHERE id = :eid"),
        {"eid": employee_id},
    ).mappings().first()
    if not emp_row:
        raise HTTPException(status_code=404, detail="Employee not found.")

    fields = body.model_dump(exclude_unset=True)
    if current_user["role"] == "teamLead":
        if emp_row["team_id"] != current_user.get("team_id"):
            raise HTTPException(status_code=403, detail="Team Leads can only update members of their own team.")
        allowed_lead_fields = {"capacity", "workload", "availability", "leaveStatus", "status"}
        blocked = set(fields.keys()) - allowed_lead_fields
        if blocked:
            raise HTTPException(
                status_code=403,
                detail=f"Team Leads cannot modify: {', '.join(sorted(blocked))}",
            )

    if "leaveStatus" in fields and body.leaveStatus not in ALLOWED_LEAVE_STATUSES:
        raise HTTPException(status_code=400, detail=f"leaveStatus must be one of: {', '.join(sorted(ALLOWED_LEAVE_STATUSES))}")
    if "status" in fields and body.status not in ALLOWED_EMP_STATUSES:
        raise HTTPException(status_code=400, detail=f"status must be one of: {', '.join(sorted(ALLOWED_EMP_STATUSES))}")

    user_sets: list[str] = []
    user_params: dict[str, Any] = {"uid": emp_row["user_id"]}
    for key in ("name", "title", "department"):
        if key in fields and fields[key] is not None:
            user_sets.append(f"{key} = :{key}")
            user_params[key] = fields[key].strip()
    for opt_key in ("phone", "avatar"):
        if opt_key in fields:
            user_sets.append(f"{opt_key} = :{opt_key}")
            user_params[opt_key] = _clean_opt(fields[opt_key])

    emp_sets: list[str] = ["updated_at = NOW()"]
    emp_params: dict[str, Any] = {"eid": employee_id}
    emp_col_map = {
        "capacity": "capacity_hours",
        "workload": "workload_pct",
        "availability": "availability_pct",
        "experience": "experience_years",
        "leadershipScore": "leadership_score",
        "leaveStatus": "leave_status",
        "status": "status",
    }
    for key, col in emp_col_map.items():
        if key in fields and fields[key] is not None:
            emp_sets.append(f"{col} = :{key}")
            emp_params[key] = fields[key]

    try:
        if user_sets:
            user_sets.append("updated_at = NOW()")
            db.execute(text(f"UPDATE users SET {', '.join(user_sets)} WHERE id = :uid"), user_params)

        db.execute(text(f"UPDATE employees SET {', '.join(emp_sets)} WHERE id = :eid"), emp_params)

        if "teamId" in fields:
            _sync_single_employee_team(db, employee_id, emp_row["team_id"], _clean_opt(body.teamId))

        record_audit_log(db, current_user["id"], "employee_updated", "employee", employee_id, fields)
        db.commit()
    except Exception:
        db.rollback()
        raise

    updated = fetch_employees(db, employee_id=employee_id)[0]
    realtime_manager.emit_sync("employee.updated", updated)
    return updated


@router.put("/employees/{employee_id}/skills")
def upsert_employee_skill(
    employee_id: str,
    body: EmployeeSkillUpsertRequest,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    emp_row = db.execute(
        text("SELECT id, team_id FROM employees WHERE id = :eid"),
        {"eid": employee_id},
    ).mappings().first()
    if not emp_row:
        raise HTTPException(status_code=404, detail="Employee not found.")

    role = current_user["role"]
    is_self = current_user.get("employee_id") == employee_id
    is_lead_of_team = role == "teamLead" and emp_row["team_id"] == current_user.get("team_id")
    if role not in ("admin", "manager") and not is_lead_of_team and not is_self:
        raise HTTPException(status_code=403, detail="Not authorized to update skills for this employee.")

    if body.skillId:
        sk = db.execute(text("SELECT id, name FROM skills WHERE id = :sid"), {"sid": body.skillId}).mappings().first()
        if not sk:
            raise HTTPException(status_code=404, detail="Skill not found.")
        sid = sk["id"]
    elif body.name and body.name.strip():
        sid = ensure_skills(db, [body.name.strip()])[0]
    else:
        raise HTTPException(status_code=400, detail="Either skillId or name is required.")

    can_verify = role in ("admin", "manager") or is_lead_of_team
    do_verify = bool(body.verify and can_verify)

    db.execute(
        text(
            """
            INSERT INTO employee_skills (employee_id, skill_id, proficiency, verified_by, verified_at)
            VALUES (:eid, :sid, :prof, :vby, CASE WHEN :do_v THEN NOW() ELSE NULL END)
            ON CONFLICT (employee_id, skill_id) DO UPDATE SET
                proficiency = EXCLUDED.proficiency,
                verified_by = CASE WHEN :do_v THEN EXCLUDED.verified_by ELSE employee_skills.verified_by END,
                verified_at = CASE WHEN :do_v THEN NOW() ELSE employee_skills.verified_at END
            """
        ),
        {
            "eid": employee_id,
            "sid": sid,
            "prof": body.proficiency,
            "vby": current_user["id"] if do_verify else None,
            "do_v": do_verify,
        },
    )
    record_audit_log(
        db,
        current_user["id"],
        "employee_skill_updated",
        "employee",
        employee_id,
        {"skillId": sid, "proficiency": body.proficiency, "verified": do_verify},
    )
    db.commit()

    updated = fetch_employees(db, employee_id=employee_id)[0]
    realtime_manager.emit_sync("employee.updated", updated)
    return updated


@router.delete("/employees/{employee_id}/skills/{skill_id}")
def remove_employee_skill(
    employee_id: str,
    skill_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    emp_row = db.execute(
        text("SELECT id, team_id FROM employees WHERE id = :eid"),
        {"eid": employee_id},
    ).mappings().first()
    if not emp_row:
        raise HTTPException(status_code=404, detail="Employee not found.")

    role = current_user["role"]
    is_self = current_user.get("employee_id") == employee_id
    is_lead_of_team = role == "teamLead" and emp_row["team_id"] == current_user.get("team_id")
    if role not in ("admin", "manager") and not is_lead_of_team and not is_self:
        raise HTTPException(status_code=403, detail="Not authorized to remove skills for this employee.")

    res = db.execute(
        text("DELETE FROM employee_skills WHERE employee_id = :eid AND skill_id = :sid RETURNING skill_id"),
        {"eid": employee_id, "sid": skill_id},
    ).first()
    if not res:
        raise HTTPException(status_code=404, detail="Skill not assigned to this employee.")

    db.commit()
    updated = fetch_employees(db, employee_id=employee_id)[0]
    realtime_manager.emit_sync("employee.updated", updated)
    return updated


# ── Teams CRUD ────────────────────────────────────────────────────────────────

@router.post("/teams", status_code=status.HTTP_201_CREATED)
def create_team(
    body: TeamCreateRequest,
    current_user: dict = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    lead_id = _clean_opt(body.leadEmployeeId)
    if lead_id:
        _ensure_employee_exists(db, lead_id)

    member_ids = list(dict.fromkeys(m.strip() for m in body.memberIds if m.strip()))
    if lead_id and lead_id not in member_ids:
        member_ids.append(lead_id)
    for eid in member_ids:
        _ensure_employee_exists(db, eid)

    tid = new_id("t", 8)
    try:
        db.execute(
            text(
                """
                INSERT INTO teams (id, name, department, lead_employee_id, created_at, updated_at)
                VALUES (:id, :name, :dept, :lead, NOW(), NOW())
                """
            ),
            {"id": tid, "name": body.name.strip(), "dept": body.department.strip(), "lead": lead_id},
        )
        for eid in member_ids:
            db.execute(
                text(
                    """
                    INSERT INTO team_members (team_id, employee_id)
                    VALUES (:tid, :eid)
                    ON CONFLICT (team_id, employee_id) DO NOTHING
                    """
                ),
                {"tid": tid, "eid": eid},
            )
            db.execute(
                text("UPDATE employees SET team_id = :tid, updated_at = NOW() WHERE id = :eid"),
                {"tid": tid, "eid": eid},
            )
        record_audit_log(db, current_user["id"], "team_created", "team", tid, {"name": body.name.strip()})
        db.commit()
    except Exception:
        db.rollback()
        raise

    team = _get_team_by_id(db, tid)
    realtime_manager.emit_sync("team.created", team)
    return team


@router.patch("/teams/{team_id}")
def update_team(
    team_id: str,
    body: TeamUpdateRequest,
    current_user: dict = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    _ensure_team_exists(db, team_id)
    fields = body.model_dump(exclude_unset=True)
    sets: list[str] = ["updated_at = NOW()"]
    params: dict[str, Any] = {"tid": team_id}

    if "name" in fields and body.name is not None:
        sets.append("name = :name")
        params["name"] = body.name.strip()
    if "department" in fields and body.department is not None:
        sets.append("department = :dept")
        params["dept"] = body.department.strip()
    if "activeProjects" in fields and body.activeProjects is not None:
        sets.append("active_projects = :ap")
        params["ap"] = body.activeProjects
    if "completedProjects" in fields and body.completedProjects is not None:
        sets.append("completed_projects = :cp")
        params["cp"] = body.completedProjects

    lead_id = None
    if "leadEmployeeId" in fields:
        lead_id = _clean_opt(body.leadEmployeeId)
        if lead_id:
            _ensure_employee_exists(db, lead_id)
        sets.append("lead_employee_id = :lead")
        params["lead"] = lead_id

    try:
        db.execute(text(f"UPDATE teams SET {', '.join(sets)} WHERE id = :tid"), params)

        if "memberIds" in fields and body.memberIds is not None:
            new_members = list(dict.fromkeys(m.strip() for m in body.memberIds if m.strip()))
            if lead_id and lead_id not in new_members:
                new_members.append(lead_id)
            for eid in new_members:
                _ensure_employee_exists(db, eid)

            old_members = set(
                db.execute(
                    text("SELECT employee_id FROM team_members WHERE team_id = :tid"),
                    {"tid": team_id},
                ).scalars().all()
            )
            new_set = set(new_members)

            db.execute(text("DELETE FROM team_members WHERE team_id = :tid"), {"tid": team_id})
            for eid in new_members:
                db.execute(
                    text("INSERT INTO team_members (team_id, employee_id) VALUES (:tid, :eid)"),
                    {"tid": team_id, "eid": eid},
                )
                db.execute(
                    text("UPDATE employees SET team_id = :tid, updated_at = NOW() WHERE id = :eid"),
                    {"tid": team_id, "eid": eid},
                )
            for removed_eid in old_members - new_set:
                db.execute(
                    text("UPDATE employees SET team_id = NULL, updated_at = NOW() WHERE id = :eid AND team_id = :tid"),
                    {"eid": removed_eid, "tid": team_id},
                )
        elif lead_id:
            db.execute(
                text(
                    """
                    INSERT INTO team_members (team_id, employee_id)
                    VALUES (:tid, :eid)
                    ON CONFLICT (team_id, employee_id) DO NOTHING
                    """
                ),
                {"tid": team_id, "eid": lead_id},
            )
            db.execute(
                text("UPDATE employees SET team_id = :tid, updated_at = NOW() WHERE id = :eid"),
                {"tid": team_id, "eid": lead_id},
            )

        record_audit_log(db, current_user["id"], "team_updated", "team", team_id, fields)
        db.commit()
    except Exception:
        db.rollback()
        raise

    team = _get_team_by_id(db, team_id)
    realtime_manager.emit_sync("team.updated", team)
    return team


@router.post("/teams/{team_id}/members")
def add_team_member(
    team_id: str,
    body: TeamMemberAddRequest,
    current_user: dict = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    _ensure_team_exists(db, team_id)
    _ensure_employee_exists(db, body.employeeId)
    db.execute(
        text(
            """
            INSERT INTO team_members (team_id, employee_id)
            VALUES (:tid, :eid)
            ON CONFLICT (team_id, employee_id) DO NOTHING
            """
        ),
        {"tid": team_id, "eid": body.employeeId},
    )
    db.execute(
        text("UPDATE employees SET team_id = :tid, updated_at = NOW() WHERE id = :eid"),
        {"tid": team_id, "eid": body.employeeId},
    )
    record_audit_log(db, current_user["id"], "team_member_added", "team", team_id, {"employeeId": body.employeeId})
    db.commit()

    team = _get_team_by_id(db, team_id)
    realtime_manager.emit_sync("team.updated", team)
    return team


@router.delete("/teams/{team_id}/members/{employee_id}")
def remove_team_member(
    team_id: str,
    employee_id: str,
    current_user: dict = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    _ensure_team_exists(db, team_id)
    db.execute(
        text("DELETE FROM team_members WHERE team_id = :tid AND employee_id = :eid"),
        {"tid": team_id, "eid": employee_id},
    )
    db.execute(
        text("UPDATE employees SET team_id = NULL, updated_at = NOW() WHERE id = :eid AND team_id = :tid"),
        {"eid": employee_id, "tid": team_id},
    )
    record_audit_log(db, current_user["id"], "team_member_removed", "team", team_id, {"employeeId": employee_id})
    db.commit()

    team = _get_team_by_id(db, team_id)
    realtime_manager.emit_sync("team.updated", team)
    return team


@router.delete("/teams/{team_id}")
def delete_team(
    team_id: str,
    current_user: dict = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    _ensure_team_exists(db, team_id)
    db.execute(text("DELETE FROM teams WHERE id = :tid"), {"tid": team_id})
    record_audit_log(db, current_user["id"], "team_deleted", "team", team_id, {})
    db.commit()
    realtime_manager.emit_sync("team.deleted", {"id": team_id})
    return {"deleted": True, "id": team_id}


# ── Skill Categories & Skills CRUD ────────────────────────────────────────────

@router.post("/skill-categories", status_code=status.HTTP_201_CREATED)
def create_skill_category(
    body: SkillCategoryCreateRequest,
    current_user: dict = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    name = body.name.strip()
    if db.execute(text("SELECT 1 FROM skill_categories WHERE LOWER(name) = LOWER(:n)"), {"n": name}).first():
        raise HTTPException(status_code=409, detail="Skill category already exists.")

    cid = _category_slug(db, name)
    db.execute(
        text("INSERT INTO skill_categories (id, name, created_at) VALUES (:id, :name, NOW())"),
        {"id": cid, "name": name},
    )
    record_audit_log(db, current_user["id"], "skill_category_created", "skill_category", cid, {"name": name})
    db.commit()
    realtime_manager.emit_sync("skills.updated", {"categoryId": cid})
    return {"id": cid, "name": name}


@router.delete("/skill-categories/{category_id}")
def delete_skill_category(
    category_id: str,
    current_user: dict = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    res = db.execute(
        text("DELETE FROM skill_categories WHERE id = :cid RETURNING id"),
        {"cid": category_id},
    ).first()
    if not res:
        raise HTTPException(status_code=404, detail="Skill category not found.")
    record_audit_log(db, current_user["id"], "skill_category_deleted", "skill_category", category_id, {})
    db.commit()
    realtime_manager.emit_sync("skills.updated", {"categoryId": category_id})
    return {"deleted": True, "id": category_id}


@router.post("/skills", status_code=status.HTTP_201_CREATED)
def create_skill(
    body: SkillCreateRequest,
    current_user: dict = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    name = body.name.strip()
    if db.execute(text("SELECT 1 FROM skills WHERE LOWER(name) = LOWER(:n)"), {"n": name}).first():
        raise HTTPException(status_code=409, detail="Skill already exists.")

    cat_id = _clean_opt(body.categoryId)
    if cat_id and not db.execute(text("SELECT 1 FROM skill_categories WHERE id = :c"), {"c": cat_id}).first():
        raise HTTPException(status_code=404, detail="Skill category not found.")

    sid = _unique_skill_id(db, name)
    db.execute(
        text("INSERT INTO skills (id, name, category_id) VALUES (:id, :name, :cid)"),
        {"id": sid, "name": name, "cid": cat_id},
    )
    record_audit_log(db, current_user["id"], "skill_created", "skill", sid, {"name": name, "categoryId": cat_id})
    db.commit()
    realtime_manager.emit_sync("skills.updated", {"skillId": sid})
    return {"id": sid, "name": name, "categoryId": cat_id}


@router.patch("/skills/{skill_id}")
def update_skill(
    skill_id: str,
    body: SkillUpdateRequest,
    current_user: dict = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    existing = db.execute(text("SELECT id, name, category_id FROM skills WHERE id = :sid"), {"sid": skill_id}).mappings().first()
    if not existing:
        raise HTTPException(status_code=404, detail="Skill not found.")

    fields = body.model_dump(exclude_unset=True)
    new_name = body.name.strip() if body.name is not None else existing["name"]
    new_cat = _clean_opt(body.categoryId) if "categoryId" in fields else existing["category_id"]

    if new_cat and not db.execute(text("SELECT 1 FROM skill_categories WHERE id = :c"), {"c": new_cat}).first():
        raise HTTPException(status_code=404, detail="Skill category not found.")

    try:
        db.execute(
            text("UPDATE skills SET name = :n, category_id = :c WHERE id = :sid"),
            {"n": new_name, "c": new_cat, "sid": skill_id},
        )
        record_audit_log(db, current_user["id"], "skill_updated", "skill", skill_id, fields)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Another skill with that name already exists.")

    realtime_manager.emit_sync("skills.updated", {"skillId": skill_id})
    return {"id": skill_id, "name": new_name, "categoryId": new_cat}


@router.delete("/skills/{skill_id}")
def delete_skill(
    skill_id: str,
    current_user: dict = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    res = db.execute(text("DELETE FROM skills WHERE id = :sid RETURNING id"), {"sid": skill_id}).first()
    if not res:
        raise HTTPException(status_code=404, detail="Skill not found.")
    record_audit_log(db, current_user["id"], "skill_deleted", "skill", skill_id, {})
    db.commit()
    realtime_manager.emit_sync("skills.updated", {"skillId": skill_id})
    return {"deleted": True, "id": skill_id}


# ── Projects CRUD ─────────────────────────────────────────────────────────────

@router.get("/projects/{project_id}")
def get_project(
    project_id: str,
    _: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    proj = _get_project_by_id(db, project_id)
    if not proj:
        raise HTTPException(status_code=404, detail="Project not found.")
    return proj


@router.post("/projects", status_code=status.HTTP_201_CREATED)
def create_project(
    body: ProjectCreateRequest,
    current_user: dict = Depends(require_roles("admin", "manager", "teamLead")),
    db: Session = Depends(get_db),
):
    if body.startDate and body.deadline and body.deadline < body.startDate:
        raise HTTPException(status_code=400, detail="deadline must be on or after startDate.")

    team_id = _clean_opt(body.teamId)
    lead_id = _clean_opt(body.teamLeadId)
    if team_id:
        _ensure_team_exists(db, team_id)
    if lead_id:
        _ensure_employee_exists(db, lead_id)

    pid = new_id("proj", 8)
    try:
        db.execute(
            text(
                """
                INSERT INTO projects (
                    id, name, description, department, status, progress,
                    start_date, deadline, team_id, team_lead_id, created_by,
                    created_at, updated_at
                )
                VALUES (
                    :id, :name, :desc, :dept, :status, :prog,
                    :sd, :dl, :tid, :lid, :uid, NOW(), NOW()
                )
                """
            ),
            {
                "id": pid,
                "name": body.name.strip(),
                "desc": body.description.strip(),
                "dept": body.department.strip(),
                "status": body.status.strip(),
                "prog": body.progress,
                "sd": body.startDate,
                "dl": body.deadline,
                "tid": team_id,
                "lid": lead_id,
                "uid": current_user["id"],
            },
        )
        for eid in dict.fromkeys(m.strip() for m in body.memberIds if m.strip()):
            db.execute(
                text(
                    """
                    INSERT INTO project_members (project_id, employee_id)
                    VALUES (:pid, :eid)
                    ON CONFLICT (project_id, employee_id) DO NOTHING
                    """
                ),
                {"pid": pid, "eid": eid},
            )
        for tid in dict.fromkeys(t.strip() for t in body.taskIds if t.strip()):
            db.execute(
                text(
                    """
                    INSERT INTO project_tasks (project_id, task_id)
                    VALUES (:pid, :tid)
                    ON CONFLICT (project_id, task_id) DO NOTHING
                    """
                ),
                {"pid": pid, "tid": tid},
            )
        record_audit_log(db, current_user["id"], "project_created", "project", pid, {"name": body.name.strip()})
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=400, detail="One or more memberIds or taskIds do not exist.")
    except Exception:
        db.rollback()
        raise

    proj = _get_project_by_id(db, pid)
    realtime_manager.emit_sync("project.created", proj)
    return proj


@router.patch("/projects/{project_id}")
def update_project(
    project_id: str,
    body: ProjectUpdateRequest,
    current_user: dict = Depends(require_roles("admin", "manager", "teamLead")),
    db: Session = Depends(get_db),
):
    existing = _get_project_by_id(db, project_id)
    if not existing:
        raise HTTPException(status_code=404, detail="Project not found.")

    if current_user["role"] == "teamLead":
        if existing.get("teamId") != current_user.get("team_id") and existing.get("teamLeadId") != current_user.get("employee_id"):
            raise HTTPException(status_code=403, detail="Team Leads can only update their own team's projects.")

    fields = body.model_dump(exclude_unset=True)
    sets: list[str] = ["updated_at = NOW()"]
    params: dict[str, Any] = {"pid": project_id}

    col_map = {
        "name": "name",
        "description": "description",
        "department": "department",
        "status": "status",
        "progress": "progress",
        "startDate": "start_date",
        "deadline": "deadline",
    }
    for key, col in col_map.items():
        if key in fields:
            val = fields[key]
            if isinstance(val, str):
                val = val.strip()
            sets.append(f"{col} = :{key}")
            params[key] = val

    if "teamId" in fields:
        tid = _clean_opt(body.teamId)
        if tid:
            _ensure_team_exists(db, tid)
        sets.append("team_id = :teamId")
        params["teamId"] = tid

    if "teamLeadId" in fields:
        lid = _clean_opt(body.teamLeadId)
        if lid:
            _ensure_employee_exists(db, lid)
        sets.append("team_lead_id = :teamLeadId")
        params["teamLeadId"] = lid

    try:
        db.execute(text(f"UPDATE projects SET {', '.join(sets)} WHERE id = :pid"), params)

        if "memberIds" in fields and body.memberIds is not None:
            db.execute(text("DELETE FROM project_members WHERE project_id = :pid"), {"pid": project_id})
            for eid in dict.fromkeys(m.strip() for m in body.memberIds if m.strip()):
                db.execute(
                    text("INSERT INTO project_members (project_id, employee_id) VALUES (:pid, :eid)"),
                    {"pid": project_id, "eid": eid},
                )

        if "taskIds" in fields and body.taskIds is not None:
            db.execute(text("DELETE FROM project_tasks WHERE project_id = :pid"), {"pid": project_id})
            for tid in dict.fromkeys(t.strip() for t in body.taskIds if t.strip()):
                db.execute(
                    text("INSERT INTO project_tasks (project_id, task_id) VALUES (:pid, :tid)"),
                    {"pid": project_id, "tid": tid},
                )

        record_audit_log(db, current_user["id"], "project_updated", "project", project_id, fields)
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=400, detail="One or more memberIds or taskIds do not exist.")
    except Exception:
        db.rollback()
        raise

    proj = _get_project_by_id(db, project_id)
    realtime_manager.emit_sync("project.updated", proj)
    return proj


@router.delete("/projects/{project_id}")
def delete_project(
    project_id: str,
    current_user: dict = Depends(require_roles("admin", "manager")),
    db: Session = Depends(get_db),
):
    res = db.execute(text("DELETE FROM projects WHERE id = :pid RETURNING id"), {"pid": project_id}).first()
    if not res:
        raise HTTPException(status_code=404, detail="Project not found.")
    record_audit_log(db, current_user["id"], "project_deleted", "project", project_id, {})
    db.commit()
    realtime_manager.emit_sync("project.deleted", {"id": project_id})
    return {"deleted": True, "id": project_id}