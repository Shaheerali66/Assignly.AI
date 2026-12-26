import re
from datetime import date, datetime, timezone
from decimal import Decimal
from uuid import uuid4

from sqlalchemy import text
from sqlalchemy.orm import Session

from ai_service import DEFAULT_WEIGHTS, calculate_risk_level, get_risk_explanation


def new_id(prefix: str, length: int = 10) -> str:
    return f"{prefix}-{uuid4().hex[:length]}"


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def to_iso(val) -> str | None:
    if val is None:
        return None
    if isinstance(val, (datetime, date)):
        return val.isoformat()
    return str(val)


def to_float(val, default: float = 0.0) -> float:
    if val is None:
        return default
    if isinstance(val, Decimal):
        return float(val)
    return float(val)


def skill_slug(name: str) -> str:
    s = name.lower().replace("c#", "c-sharp").replace(".net", "dotnet").replace("ci/cd", "ci-cd")
    s = re.sub(r"[^a-z0-9]+", "-", s).strip("-")
    return f"sk-{s}"


def ensure_skills(db: Session, skill_names: list[str]) -> list[str]:
    cleaned = []
    seen = set()
    for raw in skill_names or []:
        name = (raw or "").strip()
        if not name or name.lower() in seen:
            continue
        seen.add(name.lower())
        cleaned.append(name)

    if not cleaned:
        return []

    existing_rows = db.execute(text("SELECT id, name FROM skills")).mappings().all()
    by_lower = {r["name"].lower(): r["id"] for r in existing_rows}

    skill_ids: list[str] = []
    for name in cleaned:
        sid = by_lower.get(name.lower())
        if not sid:
            sid = skill_slug(name)
            db.execute(
                text(
                    """
                    INSERT INTO skills (id, name, category_id)
                    VALUES (:id, :name, NULL)
                    ON CONFLICT (id) DO NOTHING
                    """
                ),
                {"id": sid, "name": name},
            )
            by_lower[name.lower()] = sid
        skill_ids.append(sid)

    return skill_ids


def get_all_skill_names(db: Session) -> list[str]:
    rows = db.execute(text("SELECT name FROM skills ORDER BY name")).scalars().all()
    return list(rows)


def get_ai_weights(db: Session) -> dict:
    row = db.execute(
        text("SELECT value_json FROM system_settings WHERE key = 'ai_weights'")
    ).mappings().first()
    if row and isinstance(row["value_json"], dict):
        return {**DEFAULT_WEIGHTS, **row["value_json"]}
    return dict(DEFAULT_WEIGHTS)


def fetch_employees(db: Session, employee_id: str | None = None) -> list[dict]:
    base_sql = """
        SELECT e.id, e.user_id, e.team_id, e.capacity_hours, e.workload_pct,
               e.availability_pct, e.active_tasks_count, e.completed_tasks_count,
               e.perf_quality, e.perf_timeliness, e.perf_reliability, e.perf_overall,
               e.perf_rating, e.experience_years, e.similar_tasks_completed,
               e.leadership_score, e.leave_status, e.status,
               u.name, u.email, u.username, u.role, u.title, u.department,
               u.avatar, u.phone, u.status AS user_status, u.join_date
        FROM employees e
        JOIN users u ON u.id = e.user_id
    """
    params = {}
    if employee_id:
        base_sql += " WHERE e.id = :eid"
        params["eid"] = employee_id
    else:
        base_sql += " ORDER BY e.id"

    rows = db.execute(text(base_sql), params).mappings().all()
    if not rows:
        return []

    skills_sql = """
        SELECT es.employee_id, s.name, es.proficiency
        FROM employee_skills es
        JOIN skills s ON s.id = es.skill_id
    """
    if employee_id:
        skills_sql += " WHERE es.employee_id = :eid"
    skills_sql += " ORDER BY es.proficiency DESC"

    skill_rows = db.execute(text(skills_sql), params).mappings().all()
    skills_by_emp: dict[str, list[dict]] = {}
    for sr in skill_rows:
        skills_by_emp.setdefault(sr["employee_id"], []).append(
            {"name": sr["name"], "proficiency": int(sr["proficiency"])}
        )

    result = []
    for r in rows:
        emp_status = "deactivated" if r["user_status"] in ("deactivated", "inactive") else r["status"]
        result.append(
            {
                "id": r["id"],
                "userId": r["user_id"],
                "teamId": r["team_id"],
                "name": r["name"],
                "email": r["email"],
                "username": r["username"],
                "role": r["role"],
                "title": r["title"],
                "department": r["department"],
                "avatar": r["avatar"],
                "phone": r["phone"],
                "joinDate": to_iso(r["join_date"]),
                "capacity": int(r["capacity_hours"] or 40),
                "workload": int(r["workload_pct"] or 0),
                "availability": int(r["availability_pct"] or 0),
                "activeTasks": int(r["active_tasks_count"] or 0),
                "completedTasks": int(r["completed_tasks_count"] or 0),
                "experience": int(r["experience_years"] or 0),
                "similarTasksCompleted": int(r["similar_tasks_completed"] or 0),
                "leadershipScore": int(r["leadership_score"] or 50),
                "leaveStatus": r["leave_status"] or "Active",
                "status": emp_status,
                "performance": {
                    "quality": to_float(r["perf_quality"], 70.0),
                    "timeliness": to_float(r["perf_timeliness"], 70.0),
                    "reliability": to_float(r["perf_reliability"], 70.0),
                    "overall": to_float(r["perf_overall"], 70.0),
                    "rating": to_float(r["perf_rating"], 4.0),
                },
                "skills": skills_by_emp.get(r["id"], []),
            }
        )
    return result


def fetch_tasks(db: Session, task_id: str | None = None) -> list[dict]:
    base_sql = """
        SELECT id, title, description, department, priority, status, task_type,
               deadline, estimated_hours, progress, risk_level,
               assigned_employee_id, assigned_team_id, team_lead_id,
               ai_auto, ai_overridden, ai_original_recommendation,
               created_by, created_at, assigned_at, started_at,
               submitted_at, reviewed_at, completed_at
        FROM tasks
    """
    params = {}
    if task_id:
        base_sql += " WHERE id = :tid"
        params["tid"] = task_id
    else:
        base_sql += " ORDER BY created_at DESC"

    rows = db.execute(text(base_sql), params).mappings().all()
    if not rows:
        return []

    where_tid = " WHERE task_id = :tid" if task_id else ""
    where_t_tid = " WHERE ts.task_id = :tid" if task_id else ""
    where_tr_tid = " WHERE trs.task_id = :tid" if task_id else ""
    where_tc_tid = " WHERE tc.task_id = :tid" if task_id else ""

    req_rows = db.execute(
        text(
            f"""
            SELECT trs.task_id, s.name
            FROM task_required_skills trs
            JOIN skills s ON s.id = trs.skill_id
            {where_tr_tid}
            ORDER BY s.name
            """
        ),
        params,
    ).mappings().all()
    skills_by_task: dict[str, list[str]] = {}
    for r in req_rows:
        skills_by_task.setdefault(r["task_id"], []).append(r["name"])

    sub_rows = db.execute(
        text(
            f"""
            SELECT id, task_id, title, completed, sort_order
            FROM task_subtasks
            {where_tid}
            ORDER BY sort_order ASC, id ASC
            """
        ),
        params,
    ).mappings().all()
    subs_by_task: dict[str, list[dict]] = {}
    for r in sub_rows:
        subs_by_task.setdefault(r["task_id"], []).append(
            {"id": r["id"], "title": r["title"], "completed": bool(r["completed"])}
        )

    tm_rows = db.execute(
        text(
            f"""
            SELECT task_id, employee_id, role, progress
            FROM task_team_members
            {where_tid}
            """
        ),
        params,
    ).mappings().all()
    tm_by_task: dict[str, list[dict]] = {}
    for r in tm_rows:
        tm_by_task.setdefault(r["task_id"], []).append(
            {
                "employeeId": r["employee_id"],
                "role": r["role"],
                "progress": int(r["progress"] or 0),
            }
        )

    ts_rows = db.execute(
        text(
            f"""
            SELECT ts.task_id, ts.duration_ms, ts.is_running, ts.started_at
            FROM time_sessions ts
            {where_t_tid}
            """
        ),
        params,
    ).mappings().all()
    worked_by_task: dict[str, int] = {}
    running_by_task: dict[str, str] = {}
    for r in ts_rows:
        tid = r["task_id"]
        worked_by_task[tid] = worked_by_task.get(tid, 0) + int(r["duration_ms"] or 0)
        if r["is_running"]:
            running_by_task[tid] = to_iso(r["started_at"]) or ""

    cmt_rows = db.execute(
        text(
            f"""
            SELECT tc.id, tc.task_id, tc.user_id, tc.comment_type, tc.text, tc.created_at,
                   u.name AS user_name, u.avatar AS user_avatar
            FROM task_comments tc
            LEFT JOIN users u ON u.id = tc.user_id
            {where_tc_tid}
            ORDER BY tc.created_at ASC
            """
        ),
        params,
    ).mappings().all()
    cmts_by_task: dict[str, list[dict]] = {}
    for r in cmt_rows:
        cmts_by_task.setdefault(r["task_id"], []).append(
            {
                "id": r["id"],
                "userId": r["user_id"],
                "userName": r["user_name"],
                "userAvatar": r["user_avatar"],
                "type": r["comment_type"],
                "text": r["text"],
                "createdAt": to_iso(r["created_at"]),
            }
        )

    act_rows = db.execute(
        text(
            f"""
            SELECT id, task_id, actor_user_id, actor_label, action, details, created_at
            FROM task_activity_history
            {where_tid}
            ORDER BY created_at ASC
            """
        ),
        params,
    ).mappings().all()
    acts_by_task: dict[str, list[dict]] = {}
    for r in act_rows:
        acts_by_task.setdefault(r["task_id"], []).append(
            {
                "id": r["id"],
                "actorUserId": r["actor_user_id"],
                "actor": r["actor_label"],
                "action": r["action"],
                "details": r["details"],
                "timestamp": to_iso(r["created_at"]),
            }
        )

    fb_rows = db.execute(
        text(
            f"""
            SELECT id, task_id, reviewer_user_id, quality, timeliness, actual_hours, notes, reviewed_at
            FROM task_feedback
            {where_tid}
            """
        ),
        params,
    ).mappings().all()
    fb_by_task: dict[str, dict] = {}
    for r in fb_rows:
        fb_by_task[r["task_id"]] = {
            "id": r["id"],
            "reviewerUserId": r["reviewer_user_id"],
            "quality": to_float(r["quality"]),
            "timeliness": to_float(r["timeliness"]),
            "actualHours": to_float(r["actual_hours"]),
            "notes": r["notes"],
            "reviewedAt": to_iso(r["reviewed_at"]),
        }

    result = []
    for r in rows:
        tid = r["id"]
        item = {
            "id": tid,
            "title": r["title"],
            "description": r["description"] or "",
            "department": r["department"],
            "priority": r["priority"],
            "status": r["status"],
            "type": r["task_type"],
            "deadline": to_iso(r["deadline"]),
            "estimatedHours": to_float(r["estimated_hours"], 8.0),
            "progress": int(r["progress"] or 0),
            "requiredSkills": skills_by_task.get(tid, []),
            "assignedEmployeeId": r["assigned_employee_id"],
            "assignedTeamId": r["assigned_team_id"],
            "teamLeadId": r["team_lead_id"],
            "aiAuto": bool(r["ai_auto"]),
            "aiOverridden": bool(r["ai_overridden"]),
            "aiOriginalRecommendation": r["ai_original_recommendation"],
            "createdBy": r["created_by"],
            "createdAt": to_iso(r["created_at"]),
            "assignedAt": to_iso(r["assigned_at"]),
            "startedAt": to_iso(r["started_at"]),
            "submittedAt": to_iso(r["submitted_at"]),
            "reviewedAt": to_iso(r["reviewed_at"]),
            "completedAt": to_iso(r["completed_at"]),
            "workedMs": worked_by_task.get(tid, 0),
            "isTimerRunning": tid in running_by_task,
            "activeTimerStartedAt": running_by_task.get(tid),
            "subtasks": subs_by_task.get(tid, []),
            "teamMembers": tm_by_task.get(tid, []),
            "comments": cmts_by_task.get(tid, []),
            "activityHistory": acts_by_task.get(tid, []),
            "feedback": fb_by_task.get(tid),
        }
        item["riskLevel"] = calculate_risk_level(item)
        item["riskExplanation"] = get_risk_explanation(item)
        result.append(item)
    return result


def fetch_teams(db: Session) -> list[dict]:
    team_rows = db.execute(
        text(
            """
            SELECT id, name, department, lead_employee_id, active_projects, completed_projects
            FROM teams
            ORDER BY id
            """
        )
    ).mappings().all()
    mem_rows = db.execute(text("SELECT team_id, employee_id FROM team_members")).mappings().all()
    mems_by_team: dict[str, list[str]] = {}
    for m in mem_rows:
        mems_by_team.setdefault(m["team_id"], []).append(m["employee_id"])

    return [
        {
            "id": r["id"],
            "name": r["name"],
            "department": r["department"],
            "leadEmployeeId": r["lead_employee_id"],
            "activeProjects": int(r["active_projects"] or 0),
            "completedProjects": int(r["completed_projects"] or 0),
            "memberIds": mems_by_team.get(r["id"], []),
        }
        for r in team_rows
    ]


def fetch_projects(db: Session) -> list[dict]:
    proj_rows = db.execute(
        text(
            """
            SELECT id, name, description, department, status, progress,
                   start_date, deadline, team_id, team_lead_id, created_by
            FROM projects
            ORDER BY id
            """
        )
    ).mappings().all()
    pt_rows = db.execute(text("SELECT project_id, task_id FROM project_tasks")).mappings().all()
    pm_rows = db.execute(text("SELECT project_id, employee_id FROM project_members")).mappings().all()

    tasks_by_p: dict[str, list[str]] = {}
    for r in pt_rows:
        tasks_by_p.setdefault(r["project_id"], []).append(r["task_id"])

    mems_by_p: dict[str, list[str]] = {}
    for r in pm_rows:
        mems_by_p.setdefault(r["project_id"], []).append(r["employee_id"])

    return [
        {
            "id": r["id"],
            "name": r["name"],
            "description": r["description"] or "",
            "department": r["department"],
            "status": r["status"],
            "progress": int(r["progress"] or 0),
            "startDate": to_iso(r["start_date"]),
            "deadline": to_iso(r["deadline"]),
            "teamId": r["team_id"],
            "teamLeadId": r["team_lead_id"],
            "createdBy": r["created_by"],
            "taskIds": tasks_by_p.get(r["id"], []),
            "memberIds": mems_by_p.get(r["id"], []),
        }
        for r in proj_rows
    ]


def log_activity(
    db: Session,
    task_id: str,
    actor_user_id: str | None,
    actor_label: str,
    action: str,
    details: str,
) -> None:
    db.execute(
        text(
            """
            INSERT INTO task_activity_history (id, task_id, actor_user_id, actor_label, action, details, created_at)
            VALUES (:id, :tid, :uid, :label, :action, :details, :cat)
            """
        ),
        {
            "id": new_id("act"),
            "tid": task_id,
            "uid": actor_user_id,
            "label": actor_label,
            "action": action,
            "details": details,
            "cat": utc_now_iso(),
        },
    )


def create_notification(
    db: Session,
    notif_type: str,
    title: str,
    message: str,
    link: str,
    for_role: str | None = None,
    for_user_id: str | None = None,
    for_employee_id: str | None = None,
) -> None:
    db.execute(
        text(
            """
            INSERT INTO notifications (id, type, title, message, link, for_role, for_user_id, for_employee_id, is_read, created_at)
            VALUES (:id, :type, :title, :msg, :link, :role, :uid, :eid, FALSE, :cat)
            """
        ),
        {
            "id": new_id("n"),
            "type": notif_type,
            "title": title,
            "msg": message,
            "link": link,
            "role": for_role,
            "uid": for_user_id,
            "eid": for_employee_id,
            "cat": utc_now_iso(),
        },
    )