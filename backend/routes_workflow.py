import json
from datetime import date, datetime, timezone
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy import text
from sqlalchemy.orm import Session

from ai_service import calculate_risk_level
from auth import get_current_user, require_roles
from database import engine, get_db
from helpers import (
    create_notification,
    fetch_tasks,
    log_activity,
    new_id,
    to_iso,
    utc_now_iso,
)
from realtime import realtime_manager

router = APIRouter(prefix="/api", tags=["Workflow & Realtime"])

# Change this value if you want to allow more than 1 appeal/resubmission after rejection.
MAX_LEAVE_RESUBMITS = 1


# ── Safe Startup Schema Migration (Non-Destructive) ───────────────────────────

def ensure_leave_schema() -> None:
    """Safely upgrade leave_requests table in place without losing existing rows."""
    statements = [
        """
        ALTER TABLE leave_requests
          ADD COLUMN IF NOT EXISTS approved_start_date DATE,
          ADD COLUMN IF NOT EXISTS approved_end_date DATE,
          ADD COLUMN IF NOT EXISTS manager_note TEXT NOT NULL DEFAULT '',
          ADD COLUMN IF NOT EXISTS rejection_reason TEXT NOT NULL DEFAULT '',
          ADD COLUMN IF NOT EXISTS appeal_reason TEXT NOT NULL DEFAULT '',
          ADD COLUMN IF NOT EXISTS resubmit_count INTEGER NOT NULL DEFAULT 0,
          ADD COLUMN IF NOT EXISTS appeal_history_json JSONB NOT NULL DEFAULT '[]'::jsonb,
          ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ
        """,
        """
        DO $$
        DECLARE
            con_name TEXT;
        BEGIN
            IF to_regclass('public.leave_requests') IS NOT NULL THEN
                FOR con_name IN
                    SELECT c.conname
                    FROM pg_constraint c
                    JOIN pg_class t ON t.oid = c.conrelid
                    WHERE t.relname = 'leave_requests'
                      AND c.contype = 'c'
                      AND pg_get_constraintdef(c.oid) ILIKE '%status%'
                LOOP
                    EXECUTE format('ALTER TABLE leave_requests DROP CONSTRAINT %I', con_name);
                END LOOP;

                ALTER TABLE leave_requests
                  ADD CONSTRAINT leave_requests_status_check
                  CHECK (status IN ('Pending', 'Approved', 'Partially Approved', 'Rejected', 'Withdrawn'))
                  NOT VALID;
            END IF;
        END $$;
        """,
    ]
    with engine.begin() as conn:
        for stmt in statements:
            conn.execute(text(stmt))


# ── Shared Helpers ────────────────────────────────────────────────────────────

def record_audit_log(
    db: Session,
    actor_user_id: str | None,
    action: str,
    entity_type: str,
    entity_id: str | None = None,
    meta: dict[str, Any] | None = None,
) -> None:
    db.execute(
        text(
            """
            INSERT INTO audit_logs (id, actor_user_id, action, entity_type, entity_id, meta_json, created_at)
            VALUES (:id, :uid, :action, :etype, :eid, CAST(:meta AS jsonb), :cat)
            """
        ),
        {
            "id": new_id("aud"),
            "uid": actor_user_id,
            "action": action,
            "etype": entity_type,
            "eid": entity_id,
            "meta": json.dumps(meta or {}, default=str),
            "cat": utc_now_iso(),
        },
    )


def _as_date(val: Any) -> date | None:
    if val is None:
        return None
    if isinstance(val, datetime):
        return val.date()
    if isinstance(val, date):
        return val
    return date.fromisoformat(str(val)[:10])


def _days_between(start_d: Any, end_d: Any) -> int | None:
    sd = _as_date(start_d)
    ed = _as_date(end_d)
    if not sd or not ed:
        return None
    return max(1, (ed - sd).days + 1)


def _parse_history(raw: Any) -> list[dict[str, Any]]:
    if isinstance(raw, list):
        return raw
    if isinstance(raw, str):
        try:
            parsed = json.loads(raw)
            return parsed if isinstance(parsed, list) else []
        except Exception:
            return []
    return []


def _normalize_leave_review_status(raw: str) -> str | None:
    s = (raw or "").strip().lower().replace("-", "_").replace(" ", "_")
    if s == "approved":
        return "Approved"
    if s in ("partially_approved", "partial", "partial_approved"):
        return "Partially Approved"
    if s == "rejected":
        return "Rejected"
    return None


def _sync_employee_leave_state(db: Session, employee_id: str) -> None:
    """Keep employees.leave_status, status, and availability synced with today's approved/partial leaves."""
    active_leave = db.execute(
        text(
            """
            SELECT id FROM leave_requests
            WHERE employee_id = :eid
              AND status IN ('Approved', 'Partially Approved')
              AND CURRENT_DATE BETWEEN COALESCE(approved_start_date, start_date)
                                   AND COALESCE(approved_end_date, end_date)
            LIMIT 1
            """
        ),
        {"eid": employee_id},
    ).first()

    emp = db.execute(
        text(
            """
            SELECT leave_status, status, workload_pct, availability_pct
            FROM employees
            WHERE id = :eid
            """
        ),
        {"eid": employee_id},
    ).mappings().first()
    if not emp:
        return

    if active_leave:
        db.execute(
            text(
                """
                UPDATE employees
                SET leave_status = 'On Leave',
                    status = CASE WHEN status = 'deactivated' THEN 'deactivated' ELSE 'on_leave' END,
                    availability_pct = 0,
                    updated_at = NOW()
                WHERE id = :eid
                """
            ),
            {"eid": employee_id},
        )
    elif emp["leave_status"] == "On Leave":
        workload = int(emp["workload_pct"] or 0)
        restored_availability = max(0, min(100, 100 - workload))
        db.execute(
            text(
                """
                UPDATE employees
                SET leave_status = 'Active',
                    status = CASE
                        WHEN status = 'deactivated' THEN 'deactivated'
                        WHEN workload_pct >= 80 THEN 'busy'
                        ELSE 'available'
                    END,
                    availability_pct = CASE WHEN availability_pct = 0 THEN :avail ELSE availability_pct END,
                    updated_at = NOW()
                WHERE id = :eid
                """
            ),
            {"eid": employee_id, "avail": restored_availability},
        )


def _sync_employee_active_tasks(db: Session, employee_id: str | None) -> None:
    if not employee_id:
        return
    cnt = db.execute(
        text(
            """
            SELECT COUNT(DISTINCT t.id)
            FROM tasks t
            LEFT JOIN task_team_members ttm ON ttm.task_id = t.id
            WHERE (t.assigned_employee_id = :eid OR ttm.employee_id = :eid)
              AND t.status <> 'Completed'
            """
        ),
        {"eid": employee_id},
    ).scalar() or 0
    db.execute(
        text(
            """
            UPDATE employees
            SET active_tasks_count = :cnt, updated_at = NOW()
            WHERE id = :eid
            """
        ),
        {"eid": employee_id, "cnt": int(cnt)},
    )


def _can_access_task_timer(db: Session, task_id: str, current_user: dict) -> bool:
    role = current_user["role"]
    if role in ("manager", "admin"):
        return True

    row = db.execute(
        text(
            """
            SELECT t.assigned_employee_id, t.assigned_team_id, t.team_lead_id,
                   e.team_id AS assignee_team_id
            FROM tasks t
            LEFT JOIN employees e ON e.id = t.assigned_employee_id
            WHERE t.id = :tid
            """
        ),
        {"tid": task_id},
    ).mappings().first()
    if not row:
        return False

    emp_id = current_user.get("employee_id")
    team_id = current_user.get("team_id")

    if role == "teamLead":
        if (
            row["team_lead_id"] == emp_id
            or (team_id and row["assigned_team_id"] == team_id)
            or (team_id and row["assignee_team_id"] == team_id)
            or row["assigned_employee_id"] == emp_id
        ):
            return True

    if row["assigned_employee_id"] == emp_id:
        return True

    in_team_task = db.execute(
        text(
            """
            SELECT 1 FROM task_team_members
            WHERE task_id = :tid AND employee_id = :eid
            LIMIT 1
            """
        ),
        {"tid": task_id, "eid": emp_id},
    ).first()
    return bool(in_team_task)


def _serialize_leave(r: Any) -> dict:
    req_days = _days_between(r["start_date"], r["end_date"])
    status_val = r["status"]
    app_start = r.get("approved_start_date")
    app_end = r.get("approved_end_date")

    if status_val == "Approved":
        eff_start = app_start or r["start_date"]
        eff_end = app_end or r["end_date"]
        app_days = _days_between(eff_start, eff_end)
    elif status_val == "Partially Approved" and app_start and app_end:
        eff_start = app_start
        eff_end = app_end
        app_days = _days_between(app_start, app_end)
    else:
        eff_start = None
        eff_end = None
        app_days = 0

    resubmit_count = int(r.get("resubmit_count") or 0)
    history = _parse_history(r.get("appeal_history_json"))

    return {
        "id": r["id"],
        "employeeId": r["employee_id"],
        "employeeName": r["employee_name"],
        "teamId": r["team_id"],
        "startDate": to_iso(r["start_date"]),
        "endDate": to_iso(r["end_date"]),
        "requestedDays": req_days,
        "approvedStartDate": to_iso(eff_start),
        "approvedEndDate": to_iso(eff_end),
        "approvedDays": app_days,
        "leaveType": r["leave_type"],
        "reason": r["reason"] or "",
        "status": status_val,
        "rejectionReason": r.get("rejection_reason") or "",
        "managerNote": r.get("manager_note") or "",
        "appealReason": r.get("appeal_reason") or "",
        "resubmitCount": resubmit_count,
        "maxResubmits": MAX_LEAVE_RESUBMITS,
        "canResubmit": status_val == "Rejected" and resubmit_count < MAX_LEAVE_RESUBMITS,
        "canWithdraw": status_val in ("Pending", "Rejected", "Partially Approved"),
        "appealHistory": history,
        "reviewedBy": r["reviewed_by"],
        "reviewerName": r["reviewer_name"],
        "reviewedAt": to_iso(r["reviewed_at"]),
        "createdAt": to_iso(r["created_at"]),
        "updatedAt": to_iso(r.get("updated_at")),
    }


_LEAVE_SELECT_SQL = """
    SELECT lr.id, lr.employee_id, lr.start_date, lr.end_date,
           lr.approved_start_date, lr.approved_end_date,
           lr.leave_type, lr.reason, lr.status,
           lr.rejection_reason, lr.manager_note, lr.appeal_reason,
           lr.resubmit_count, lr.appeal_history_json,
           lr.reviewed_by, lr.reviewed_at, lr.created_at, lr.updated_at,
           e.team_id,
           eu.name AS employee_name,
           ru.name AS reviewer_name
    FROM leave_requests lr
    JOIN employees e ON e.id = lr.employee_id
    JOIN users eu ON eu.id = e.user_id
    LEFT JOIN users ru ON ru.id = lr.reviewed_by
"""


def _fetch_leave_by_id(db: Session, leave_id: str) -> dict | None:
    row = db.execute(
        text(f"{_LEAVE_SELECT_SQL} WHERE lr.id = :lid"),
        {"lid": leave_id},
    ).mappings().first()
    return _serialize_leave(row) if row else None


def _serialize_reassignment(r: Any) -> dict:
    return {
        "id": r["id"],
        "taskId": r["task_id"],
        "taskTitle": r["task_title"],
        "fromEmployeeId": r["from_employee_id"],
        "fromEmployeeName": r["from_employee_name"],
        "toEmployeeId": r["to_employee_id"],
        "toEmployeeName": r["to_employee_name"],
        "requestedBy": r["requested_by"],
        "requestedByName": r["requested_by_name"],
        "approvedBy": r["approved_by"],
        "approvedByName": r["approved_by_name"],
        "reason": r["reason"] or "",
        "status": r["status"],
        "createdAt": to_iso(r["created_at"]),
    }


def _fetch_reassignment_by_id(db: Session, reassign_id: str) -> dict | None:
    row = db.execute(
        text(
            """
            SELECT rh.id, rh.task_id, rh.from_employee_id, rh.to_employee_id,
                   rh.requested_by, rh.approved_by, rh.reason, rh.status, rh.created_at,
                   t.title AS task_title,
                   fu.name AS from_employee_name,
                   tu.name AS to_employee_name,
                   req_u.name AS requested_by_name,
                   app_u.name AS approved_by_name
            FROM reassignment_history rh
            LEFT JOIN tasks t ON t.id = rh.task_id
            LEFT JOIN employees fe ON fe.id = rh.from_employee_id
            LEFT JOIN users fu ON fu.id = fe.user_id
            LEFT JOIN employees te ON te.id = rh.to_employee_id
            LEFT JOIN users tu ON tu.id = te.user_id
            LEFT JOIN users req_u ON req_u.id = rh.requested_by
            LEFT JOIN users app_u ON app_u.id = rh.approved_by
            WHERE rh.id = :rid
            """
        ),
        {"rid": reassign_id},
    ).mappings().first()
    return _serialize_reassignment(row) if row else None


# ── Request Models ────────────────────────────────────────────────────────────

class LeaveCreateRequest(BaseModel):
    employeeId: str | None = None
    startDate: date
    endDate: date
    leaveType: str = Field(default="Casual", min_length=2, max_length=40)
    reason: str = Field(default="", max_length=500)


class LeaveReviewRequest(BaseModel):
    status: str  # "Approved", "Partially Approved", or "Rejected"
    rejectionReason: str | None = Field(default=None, max_length=1000)
    managerNote: str | None = Field(default=None, max_length=1000)
    approvedStartDate: date | None = None
    approvedEndDate: date | None = None


class LeaveResubmitRequest(BaseModel):
    appealReason: str = Field(min_length=5, max_length=1000)
    startDate: date | None = None
    endDate: date | None = None
    leaveType: str | None = Field(default=None, min_length=2, max_length=40)


class LeaveWithdrawRequest(BaseModel):
    reason: str = Field(default="", max_length=500)


class ReassignmentCreateRequest(BaseModel):
    taskId: str
    toEmployeeId: str
    reason: str = Field(default="", max_length=500)


class ReassignmentReviewRequest(BaseModel):
    status: str  # "completed" (or alias "approved") / "rejected"


# ── Leave Requests ────────────────────────────────────────────────────────────

@router.get("/leaves")
def list_leaves(
    leave_status: str | None = Query(default=None, alias="status"),
    employee_id: str | None = Query(default=None, alias="employeeId"),
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    clauses: list[str] = []
    params: dict[str, Any] = {}
    role = current_user["role"]

    if role == "employee":
        clauses.append("lr.employee_id = :self_emp")
        params["self_emp"] = current_user.get("employee_id")
    elif role == "teamLead":
        clauses.append("(e.team_id = :self_team OR lr.employee_id = :self_emp)")
        params["self_team"] = current_user.get("team_id")
        params["self_emp"] = current_user.get("employee_id")

    if leave_status:
        clauses.append("LOWER(lr.status) = LOWER(:status)")
        params["status"] = leave_status.strip()
    if employee_id:
        clauses.append("lr.employee_id = :filter_emp")
        params["filter_emp"] = employee_id.strip()

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    rows = db.execute(
        text(f"{_LEAVE_SELECT_SQL} {where_sql} ORDER BY lr.created_at DESC"),
        params,
    ).mappings().all()
    return [_serialize_leave(r) for r in rows]


@router.get("/leaves/{leave_id}")
def get_leave_detail(
    leave_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = _fetch_leave_by_id(db, leave_id)
    if not item:
        raise HTTPException(status_code=404, detail="Leave request not found.")

    role = current_user["role"]
    emp_id = current_user.get("employee_id")
    team_id = current_user.get("team_id")

    if role == "employee" and item["employeeId"] != emp_id:
        raise HTTPException(status_code=403, detail="You can only view your own leave requests.")
    if role == "teamLead" and item["employeeId"] != emp_id and item["teamId"] != team_id:
        raise HTTPException(status_code=403, detail="You can only view leave requests for your team.")

    return item


@router.post("/leaves", status_code=status.HTTP_201_CREATED)
def create_leave_request(
    body: LeaveCreateRequest,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if body.endDate < body.startDate:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="endDate must be on or after startDate.",
        )

    role = current_user["role"]
    self_emp_id = current_user.get("employee_id")
    if role in ("manager", "admin"):
        target_emp_id = body.employeeId or self_emp_id
    else:
        if body.employeeId and body.employeeId != self_emp_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only submit leave requests for yourself.",
            )
        target_emp_id = self_emp_id

    if not target_emp_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No employee profile linked to this account.",
        )

    emp = db.execute(
        text(
            """
            SELECT e.id, e.team_id, u.name, t.lead_employee_id
            FROM employees e
            JOIN users u ON u.id = e.user_id
            LEFT JOIN teams t ON t.id = e.team_id
            WHERE e.id = :eid
            """
        ),
        {"eid": target_emp_id},
    ).mappings().first()
    if not emp:
        raise HTTPException(status_code=404, detail="Employee not found.")

    overlap = db.execute(
        text(
            """
            SELECT id, start_date, end_date, approved_start_date, approved_end_date, status
            FROM leave_requests
            WHERE employee_id = :eid
              AND status IN ('Pending', 'Approved', 'Partially Approved')
              AND NOT (
                  COALESCE(approved_end_date, end_date) < :start_d
                  OR COALESCE(approved_start_date, start_date) > :end_d
              )
            LIMIT 1
            """
        ),
        {"eid": target_emp_id, "start_d": body.startDate, "end_d": body.endDate},
    ).mappings().first()
    if overlap:
        ov_s = overlap["approved_start_date"] or overlap["start_date"]
        ov_e = overlap["approved_end_date"] or overlap["end_date"]
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Overlaps an existing {overlap['status']} leave ({ov_s} to {ov_e}).",
        )

    leave_id = new_id("lv", 8)
    leave_type = body.leaveType.strip()
    clean_reason = body.reason.strip()
    now = utc_now_iso()
    req_days = _days_between(body.startDate, body.endDate) or 1
    history = [
        {
            "action": "submitted",
            "byUserId": current_user["id"],
            "byName": current_user["name"],
            "at": now,
            "startDate": body.startDate.isoformat(),
            "endDate": body.endDate.isoformat(),
            "days": req_days,
            "leaveType": leave_type,
            "note": clean_reason,
        }
    ]

    try:
        db.execute(
            text(
                """
                INSERT INTO leave_requests (
                    id, employee_id, start_date, end_date, leave_type, reason,
                    status, resubmit_count, appeal_history_json, created_at, updated_at
                )
                VALUES (
                    :id, :eid, :sd, :ed, :ltype, :reason,
                    'Pending', 0, CAST(:history AS jsonb), :cat, :uat
                )
                """
            ),
            {
                "id": leave_id,
                "eid": target_emp_id,
                "sd": body.startDate,
                "ed": body.endDate,
                "ltype": leave_type,
                "reason": clean_reason,
                "history": json.dumps(history, default=str),
                "cat": now,
                "uat": now,
            },
        )

        create_notification(
            db,
            notif_type="leave_requested",
            title="New Leave Request",
            message=f"{emp['name']} requested {leave_type} leave ({body.startDate} to {body.endDate}, {req_days} day{'s' if req_days != 1 else ''})",
            link=f"/manager/employees?leaveId={leave_id}",
            for_role="manager",
        )
        lead_emp_ids: list[str] = []
        if emp["lead_employee_id"] and emp["lead_employee_id"] != target_emp_id:
            lead_emp_ids.append(emp["lead_employee_id"])
            create_notification(
                db,
                notif_type="leave_requested",
                title="Team Leave Request",
                message=f"{emp['name']} requested {leave_type} leave ({body.startDate} to {body.endDate}, {req_days} day{'s' if req_days != 1 else ''})",
                link=f"/team-lead/my-team?leaveId={leave_id}",
                for_role="teamLead",
                for_employee_id=emp["lead_employee_id"],
            )

        record_audit_log(
            db,
            current_user["id"],
            "leave_requested",
            "leave_request",
            leave_id,
            {
                "employeeId": target_emp_id,
                "startDate": body.startDate.isoformat(),
                "endDate": body.endDate.isoformat(),
                "leaveType": leave_type,
            },
        )
        db.commit()
    except Exception:
        db.rollback()
        raise

    item = _fetch_leave_by_id(db, leave_id)
    realtime_manager.emit_sync(
        "leave.created",
        item,
        roles=["manager", "admin"],
        employee_ids=[target_emp_id, *lead_emp_ids],
        team_ids=[emp["team_id"]] if emp["team_id"] else None,
    )
    realtime_manager.emit_sync(
        "notification.created",
        {"type": "leave_requested", "leaveId": leave_id},
        roles=["manager"],
        employee_ids=lead_emp_ids or None,
    )
    return item


@router.patch("/leaves/{leave_id}")
def review_leave_request(
    leave_id: str,
    body: LeaveReviewRequest,
    current_user: dict = Depends(require_roles("manager", "teamLead", "admin")),
    db: Session = Depends(get_db),
):
    normalized = _normalize_leave_review_status(body.status)
    if not normalized:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="status must be 'Approved', 'Partially Approved', or 'Rejected'.",
        )

    existing = db.execute(
        text(
            """
            SELECT lr.id, lr.employee_id, lr.start_date, lr.end_date,
                   lr.approved_start_date, lr.approved_end_date,
                   lr.leave_type, lr.reason, lr.status,
                   lr.rejection_reason, lr.manager_note, lr.appeal_history_json,
                   e.team_id, eu.name AS employee_name
            FROM leave_requests lr
            JOIN employees e ON e.id = lr.employee_id
            JOIN users eu ON eu.id = e.user_id
            WHERE lr.id = :lid
            """
        ),
        {"lid": leave_id},
    ).mappings().first()
    if not existing:
        raise HTTPException(status_code=404, detail="Leave request not found.")

    if existing["status"] == "Withdrawn":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot review a withdrawn leave request.",
        )

    if current_user["role"] == "teamLead":
        if existing["team_id"] != current_user.get("team_id"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Team Leads can only review leave requests for their own team.",
            )
        if existing["employee_id"] == current_user.get("employee_id"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You cannot review your own leave request.",
            )
        if existing["status"] != "Pending":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Leave request is already {existing['status']}.",
            )

    req_start = _as_date(existing["start_date"])
    req_end = _as_date(existing["end_date"])
    req_days = _days_between(req_start, req_end) or 1

    approved_start: date | None = None
    approved_end: date | None = None
    rejection_reason = ""
    manager_note = (body.managerNote or "").strip()

    if normalized == "Rejected":
        rejection_reason = (body.rejectionReason or body.managerNote or "").strip()
        if len(rejection_reason) < 3:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Rejection reason is required (minimum 3 characters).",
            )
        if not manager_note:
            manager_note = rejection_reason
    elif normalized == "Partially Approved":
        if not body.approvedStartDate or not body.approvedEndDate:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="approvedStartDate and approvedEndDate are required for partial approval.",
            )
        approved_start = body.approvedStartDate
        approved_end = body.approvedEndDate
        if approved_end < approved_start:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="approvedEndDate must be on or after approvedStartDate.",
            )
        if approved_start < req_start or approved_end > req_end:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Approved dates must stay within the requested range ({req_start} to {req_end}).",
            )
        # If manager picked the full requested range, promote cleanly to Approved.
        if approved_start == req_start and approved_end == req_end:
            normalized = "Approved"
    else:
        approved_start = req_start
        approved_end = req_end

    if normalized != "Partially Approved" and existing["status"] == normalized:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Leave request is already {normalized}.",
        )
    if (
        normalized == "Partially Approved"
        and existing["status"] == "Partially Approved"
        and _as_date(existing["approved_start_date"]) == approved_start
        and _as_date(existing["approved_end_date"]) == approved_end
        and (existing["manager_note"] or "") == manager_note
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Leave request already has this exact partial approval.",
        )

    now = utc_now_iso()
    app_days = _days_between(approved_start, approved_end) if approved_start and approved_end else 0
    history = _parse_history(existing["appeal_history_json"])
    history_entry: dict[str, Any] = {
        "action": normalized.lower().replace(" ", "_"),
        "byUserId": current_user["id"],
        "byName": current_user["name"],
        "at": now,
        "note": rejection_reason if normalized == "Rejected" else manager_note,
    }
    if approved_start and approved_end:
        history_entry["approvedStartDate"] = approved_start.isoformat()
        history_entry["approvedEndDate"] = approved_end.isoformat()
        history_entry["approvedDays"] = app_days
        history_entry["requestedDays"] = req_days
    history.append(history_entry)

    try:
        db.execute(
            text(
                """
                UPDATE leave_requests
                SET status = :status,
                    approved_start_date = :asd,
                    approved_end_date = :aed,
                    rejection_reason = :rreason,
                    manager_note = :mnote,
                    appeal_history_json = CAST(:history AS jsonb),
                    reviewed_by = :uid,
                    reviewed_at = :rat,
                    updated_at = :uat
                WHERE id = :lid
                """
            ),
            {
                "status": normalized,
                "asd": approved_start,
                "aed": approved_end,
                "rreason": rejection_reason,
                "mnote": manager_note,
                "history": json.dumps(history, default=str),
                "uid": current_user["id"],
                "rat": now,
                "uat": now,
                "lid": leave_id,
            },
        )
        _sync_employee_leave_state(db, existing["employee_id"])

        notif_link = f"/employee/leaves?leaveId={leave_id}"
        if normalized == "Approved":
            notif_type = "leave_approved"
            notif_title = "Leave Approved"
            notif_msg = (
                f"Your {existing['leave_type']} leave ({req_start} to {req_end}, "
                f"{req_days} day{'s' if req_days != 1 else ''}) was approved by {current_user['name']}."
            )
            if manager_note:
                notif_msg += f" Note: {manager_note}"
        elif normalized == "Partially Approved":
            notif_type = "leave_partially_approved"
            notif_title = "Leave Partially Approved"
            notif_msg = (
                f"Your {existing['leave_type']} leave ({req_start} to {req_end}) was partially approved "
                f"by {current_user['name']}: {approved_start} to {approved_end} "
                f"({app_days} of {req_days} day{'s' if req_days != 1 else ''})."
            )
            if manager_note:
                notif_msg += f" Note: {manager_note}"
        else:
            notif_type = "leave_rejected"
            notif_title = "Leave Rejected"
            notif_msg = (
                f"Your {existing['leave_type']} leave ({req_start} to {req_end}) was rejected "
                f"by {current_user['name']}. Reason: {rejection_reason}"
            )

        create_notification(
            db,
            notif_type=notif_type,
            title=notif_title,
            message=notif_msg,
            link=notif_link,
            for_role="employee",
            for_employee_id=existing["employee_id"],
        )
        record_audit_log(
            db,
            current_user["id"],
            f"leave_{normalized.lower().replace(' ', '_')}",
            "leave_request",
            leave_id,
            {
                "employeeId": existing["employee_id"],
                "status": normalized,
                "approvedStartDate": approved_start.isoformat() if approved_start else None,
                "approvedEndDate": approved_end.isoformat() if approved_end else None,
                "rejectionReason": rejection_reason or None,
                "managerNote": manager_note or None,
            },
        )
        db.commit()
    except Exception:
        db.rollback()
        raise

    item = _fetch_leave_by_id(db, leave_id)
    team_filter = [existing["team_id"]] if existing["team_id"] else None
    realtime_manager.emit_sync(
        "leave.updated",
        item,
        roles=["manager", "admin"],
        employee_ids=[existing["employee_id"]],
        team_ids=team_filter,
    )
    realtime_manager.emit_sync(
        "employee.updated",
        {"employeeId": existing["employee_id"]},
        roles=["manager", "admin"],
        employee_ids=[existing["employee_id"]],
        team_ids=team_filter,
    )
    realtime_manager.emit_sync(
        "notification.created",
        {"type": notif_type, "leaveId": leave_id},
        employee_ids=[existing["employee_id"]],
    )
    return item


@router.post("/leaves/{leave_id}/resubmit")
def resubmit_leave_request(
    leave_id: str,
    body: LeaveResubmitRequest,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    existing = db.execute(
        text(
            """
            SELECT lr.id, lr.employee_id, lr.start_date, lr.end_date,
                   lr.leave_type, lr.reason, lr.status,
                   lr.rejection_reason, lr.resubmit_count, lr.appeal_history_json,
                   e.team_id, eu.name AS employee_name, t.lead_employee_id
            FROM leave_requests lr
            JOIN employees e ON e.id = lr.employee_id
            JOIN users eu ON eu.id = e.user_id
            LEFT JOIN teams t ON t.id = e.team_id
            WHERE lr.id = :lid
            """
        ),
        {"lid": leave_id},
    ).mappings().first()
    if not existing:
        raise HTTPException(status_code=404, detail="Leave request not found.")

    if existing["employee_id"] != current_user.get("employee_id"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only resubmit your own leave request.",
        )

    if existing["status"] != "Rejected":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only Rejected leave requests can be resubmitted.",
        )

    current_count = int(existing["resubmit_count"] or 0)
    if current_count >= MAX_LEAVE_RESUBMITS:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Maximum appeal/resubmission limit ({MAX_LEAVE_RESUBMITS}) reached for this request. You can withdraw it or submit a new request.",
        )

    appeal_reason = body.appealReason.strip()
    if len(appeal_reason) < 5:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide a solid reason (at least 5 characters) when resubmitting.",
        )

    new_start = body.startDate or _as_date(existing["start_date"])
    new_end = body.endDate or _as_date(existing["end_date"])
    if new_end < new_start:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="endDate must be on or after startDate.",
        )

    new_type = body.leaveType.strip() if body.leaveType else existing["leave_type"]

    overlap = db.execute(
        text(
            """
            SELECT id, start_date, end_date, approved_start_date, approved_end_date, status
            FROM leave_requests
            WHERE employee_id = :eid
              AND id <> :lid
              AND status IN ('Pending', 'Approved', 'Partially Approved')
              AND NOT (
                  COALESCE(approved_end_date, end_date) < :start_d
                  OR COALESCE(approved_start_date, start_date) > :end_d
              )
            LIMIT 1
            """
        ),
        {
            "eid": existing["employee_id"],
            "lid": leave_id,
            "start_d": new_start,
            "end_d": new_end,
        },
    ).mappings().first()
    if overlap:
        ov_s = overlap["approved_start_date"] or overlap["start_date"]
        ov_e = overlap["approved_end_date"] or overlap["end_date"]
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Overlaps an existing {overlap['status']} leave ({ov_s} to {ov_e}).",
        )

    now = utc_now_iso()
    next_count = current_count + 1
    new_days = _days_between(new_start, new_end) or 1
    history = _parse_history(existing["appeal_history_json"])
    history.append(
        {
            "action": "resubmitted",
            "attempt": next_count,
            "byUserId": current_user["id"],
            "byName": current_user["name"],
            "at": now,
            "startDate": new_start.isoformat(),
            "endDate": new_end.isoformat(),
            "days": new_days,
            "leaveType": new_type,
            "note": appeal_reason,
        }
    )

    try:
        db.execute(
            text(
                """
                UPDATE leave_requests
                SET start_date = :sd,
                    end_date = :ed,
                    leave_type = :ltype,
                    appeal_reason = :areason,
                    resubmit_count = :rcount,
                    status = 'Pending',
                    approved_start_date = NULL,
                    approved_end_date = NULL,
                    reviewed_by = NULL,
                    reviewed_at = NULL,
                    appeal_history_json = CAST(:history AS jsonb),
                    updated_at = :uat
                WHERE id = :lid
                """
            ),
            {
                "sd": new_start,
                "ed": new_end,
                "ltype": new_type,
                "areason": appeal_reason,
                "rcount": next_count,
                "history": json.dumps(history, default=str),
                "uat": now,
                "lid": leave_id,
            },
        )

        create_notification(
            db,
            notif_type="leave_resubmitted",
            title="Leave Request Resubmitted",
            message=(
                f"{existing['employee_name']} resubmitted {new_type} leave "
                f"({new_start} to {new_end}, {new_days} day{'s' if new_days != 1 else ''}). "
                f"Appeal reason: {appeal_reason}"
            ),
            link=f"/manager/employees?leaveId={leave_id}",
            for_role="manager",
        )
        lead_emp_ids: list[str] = []
        if existing["lead_employee_id"] and existing["lead_employee_id"] != existing["employee_id"]:
            lead_emp_ids.append(existing["lead_employee_id"])
            create_notification(
                db,
                notif_type="leave_resubmitted",
                title="Team Leave Resubmitted",
                message=(
                    f"{existing['employee_name']} resubmitted {new_type} leave "
                    f"({new_start} to {new_end}). Appeal reason: {appeal_reason}"
                ),
                link=f"/team-lead/my-team?leaveId={leave_id}",
                for_role="teamLead",
                for_employee_id=existing["lead_employee_id"],
            )

        record_audit_log(
            db,
            current_user["id"],
            "leave_resubmitted",
            "leave_request",
            leave_id,
            {
                "employeeId": existing["employee_id"],
                "attempt": next_count,
                "startDate": new_start.isoformat(),
                "endDate": new_end.isoformat(),
                "appealReason": appeal_reason,
            },
        )
        db.commit()
    except Exception:
        db.rollback()
        raise

    item = _fetch_leave_by_id(db, leave_id)
    team_filter = [existing["team_id"]] if existing["team_id"] else None
    realtime_manager.emit_sync(
        "leave.updated",
        item,
        roles=["manager", "admin"],
        employee_ids=[existing["employee_id"], *lead_emp_ids],
        team_ids=team_filter,
    )
    realtime_manager.emit_sync(
        "notification.created",
        {"type": "leave_resubmitted", "leaveId": leave_id},
        roles=["manager"],
        employee_ids=lead_emp_ids or None,
    )
    return item


@router.post("/leaves/{leave_id}/withdraw")
def withdraw_leave_request(
    leave_id: str,
    body: LeaveWithdrawRequest | None = None,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    existing = db.execute(
        text(
            """
            SELECT lr.id, lr.employee_id, lr.start_date, lr.end_date,
                   lr.leave_type, lr.status, lr.appeal_history_json,
                   e.team_id, eu.name AS employee_name, t.lead_employee_id
            FROM leave_requests lr
            JOIN employees e ON e.id = lr.employee_id
            JOIN users eu ON eu.id = e.user_id
            LEFT JOIN teams t ON t.id = e.team_id
            WHERE lr.id = :lid
            """
        ),
        {"lid": leave_id},
    ).mappings().first()
    if not existing:
        raise HTTPException(status_code=404, detail="Leave request not found.")

    is_privileged = current_user["role"] in ("manager", "admin")
    is_owner = existing["employee_id"] == current_user.get("employee_id")
    if not is_privileged and not is_owner:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only withdraw your own leave requests.",
        )

    if existing["status"] == "Withdrawn":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Leave request is already withdrawn.",
        )

    allowed_statuses = (
        ("Pending", "Rejected", "Partially Approved", "Approved")
        if is_privileged
        else ("Pending", "Rejected", "Partially Approved")
    )
    if existing["status"] not in allowed_statuses:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Approved leave requests can only be withdrawn by a manager or admin.",
        )

    prev_status = existing["status"]
    withdraw_note = (body.reason if body else "").strip()
    now = utc_now_iso()
    history = _parse_history(existing["appeal_history_json"])
    history.append(
        {
            "action": "withdrawn",
            "byUserId": current_user["id"],
            "byName": current_user["name"],
            "at": now,
            "previousStatus": prev_status,
            "note": withdraw_note,
        }
    )

    try:
        db.execute(
            text(
                """
                UPDATE leave_requests
                SET status = 'Withdrawn',
                    appeal_history_json = CAST(:history AS jsonb),
                    updated_at = :uat
                WHERE id = :lid
                """
            ),
            {
                "history": json.dumps(history, default=str),
                "uat": now,
                "lid": leave_id,
            },
        )
        if prev_status in ("Approved", "Partially Approved"):
            _sync_employee_leave_state(db, existing["employee_id"])

        lead_emp_ids: list[str] = []
        if is_owner and prev_status in ("Pending", "Partially Approved"):
            msg = f"{existing['employee_name']} withdrew their {existing['leave_type']} leave ({existing['start_date']} to {existing['end_date']})."
            if withdraw_note:
                msg += f" Note: {withdraw_note}"
            create_notification(
                db,
                notif_type="leave_withdrawn",
                title="Leave Request Withdrawn",
                message=msg,
                link=f"/manager/employees?leaveId={leave_id}",
                for_role="manager",
            )
            if existing["lead_employee_id"] and existing["lead_employee_id"] != existing["employee_id"]:
                lead_emp_ids.append(existing["lead_employee_id"])
                create_notification(
                    db,
                    notif_type="leave_withdrawn",
                    title="Team Leave Withdrawn",
                    message=msg,
                    link=f"/team-lead/my-team?leaveId={leave_id}",
                    for_role="teamLead",
                    for_employee_id=existing["lead_employee_id"],
                )

        record_audit_log(
            db,
            current_user["id"],
            "leave_withdrawn",
            "leave_request",
            leave_id,
            {"employeeId": existing["employee_id"], "previousStatus": prev_status},
        )
        db.commit()
    except Exception:
        db.rollback()
        raise

    item = _fetch_leave_by_id(db, leave_id)
    team_filter = [existing["team_id"]] if existing["team_id"] else None
    realtime_manager.emit_sync(
        "leave.updated",
        item,
        roles=["manager", "admin"],
        employee_ids=[existing["employee_id"], *lead_emp_ids],
        team_ids=team_filter,
    )
    if prev_status in ("Approved", "Partially Approved"):
        realtime_manager.emit_sync(
            "employee.updated",
            {"employeeId": existing["employee_id"]},
            roles=["manager", "admin"],
            employee_ids=[existing["employee_id"]],
            team_ids=team_filter,
        )
    if is_owner and prev_status in ("Pending", "Partially Approved"):
        realtime_manager.emit_sync(
            "notification.created",
            {"type": "leave_withdrawn", "leaveId": leave_id},
            roles=["manager"],
            employee_ids=lead_emp_ids or None,
        )
    return item


@router.delete("/leaves/{leave_id}")
def delete_leave_request(
    leave_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    existing = db.execute(
        text("SELECT id, employee_id, status FROM leave_requests WHERE id = :lid"),
        {"lid": leave_id},
    ).mappings().first()
    if not existing:
        raise HTTPException(status_code=404, detail="Leave request not found.")

    is_privileged = current_user["role"] in ("manager", "admin")
    if not is_privileged:
        if existing["employee_id"] != current_user.get("employee_id"):
            raise HTTPException(status_code=403, detail="You can only cancel your own leave requests.")
        if existing["status"] != "Pending":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Only Pending leave requests can be cancelled by employees.",
            )

    try:
        db.execute(text("DELETE FROM leave_requests WHERE id = :lid"), {"lid": leave_id})
        if existing["status"] in ("Approved", "Partially Approved"):
            _sync_employee_leave_state(db, existing["employee_id"])
        record_audit_log(
            db,
            current_user["id"],
            "leave_deleted",
            "leave_request",
            leave_id,
            {"employeeId": existing["employee_id"], "previousStatus": existing["status"]},
        )
        db.commit()
    except Exception:
        db.rollback()
        raise

    realtime_manager.emit_sync(
        "leave.deleted",
        {"id": leave_id, "employeeId": existing["employee_id"]},
        roles=["manager", "admin"],
        employee_ids=[existing["employee_id"]],
    )
    return {"deleted": True, "id": leave_id}


# ── Reassignment History & Requests ───────────────────────────────────────────

@router.get("/reassignments")
def list_reassignments(
    task_id: str | None = Query(default=None, alias="taskId"),
    req_status: str | None = Query(default=None, alias="status"),
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    clauses: list[str] = []
    params: dict[str, Any] = {}
    role = current_user["role"]

    if role == "employee":
        clauses.append("(rh.from_employee_id = :self_emp OR rh.to_employee_id = :self_emp)")
        params["self_emp"] = current_user.get("employee_id")
    elif role == "teamLead":
        clauses.append(
            "(fe.team_id = :self_team OR te.team_id = :self_team OR t.assigned_team_id = :self_team OR rh.requested_by = :self_uid)"
        )
        params["self_team"] = current_user.get("team_id")
        params["self_uid"] = current_user["id"]

    if task_id:
        clauses.append("rh.task_id = :tid")
        params["tid"] = task_id.strip()
    if req_status:
        clauses.append("LOWER(rh.status) = LOWER(:status)")
        params["status"] = req_status.strip()

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    rows = db.execute(
        text(
            f"""
            SELECT rh.id, rh.task_id, rh.from_employee_id, rh.to_employee_id,
                   rh.requested_by, rh.approved_by, rh.reason, rh.status, rh.created_at,
                   t.title AS task_title,
                   fu.name AS from_employee_name,
                   tu.name AS to_employee_name,
                   req_u.name AS requested_by_name,
                   app_u.name AS approved_by_name
            FROM reassignment_history rh
            LEFT JOIN tasks t ON t.id = rh.task_id
            LEFT JOIN employees fe ON fe.id = rh.from_employee_id
            LEFT JOIN users fu ON fu.id = fe.user_id
            LEFT JOIN employees te ON te.id = rh.to_employee_id
            LEFT JOIN users tu ON tu.id = te.user_id
            LEFT JOIN users req_u ON req_u.id = rh.requested_by
            LEFT JOIN users app_u ON app_u.id = rh.approved_by
            {where_sql}
            ORDER BY rh.created_at DESC
            """
        ),
        params,
    ).mappings().all()
    return [_serialize_reassignment(r) for r in rows]


def _apply_task_reassignment(
    db: Session,
    *,
    task_row: Any,
    to_emp_id: str,
    to_emp_name: str,
    actor_user: dict,
    reason: str,
) -> None:
    now = utc_now_iso()
    new_status = "Assigned" if task_row["status"] == "To Do" else task_row["status"]
    new_risk = calculate_risk_level(
        {
            "deadline": to_iso(task_row["deadline"]),
            "status": new_status,
            "progress": int(task_row["progress"] or 0),
        }
    )
    db.execute(
        text(
            """
            UPDATE tasks
            SET assigned_employee_id = :to_emp,
                assigned_at = :now,
                status = :status,
                risk_level = :risk,
                updated_at = NOW()
            WHERE id = :tid
            """
        ),
        {
            "to_emp": to_emp_id,
            "now": now,
            "status": new_status,
            "risk": new_risk,
            "tid": task_row["id"],
        },
    )

    from_emp_id = task_row["assigned_employee_id"]
    _sync_employee_active_tasks(db, from_emp_id)
    _sync_employee_active_tasks(db, to_emp_id)

    detail = f"Task reassigned to {to_emp_name}"
    if reason:
        detail += f" ({reason})"
    log_activity(db, task_row["id"], actor_user["id"], actor_user["name"], "reassigned", detail)

    create_notification(
        db,
        notif_type="task_assigned",
        title="Task Assigned to You",
        message=f'"{task_row["title"]}" has been reassigned to you.',
        link=f"/employee/tasks/{task_row['id']}",
        for_role="employee",
        for_employee_id=to_emp_id,
    )
    if from_emp_id:
        create_notification(
            db,
            notif_type="task_reassigned",
            title="Task Reassigned",
            message=f'"{task_row["title"]}" was reassigned to {to_emp_name}.',
            link=f"/employee/tasks/{task_row['id']}",
            for_role="employee",
            for_employee_id=from_emp_id,
        )


@router.post("/reassignments", status_code=status.HTTP_201_CREATED)
def create_reassignment(
    body: ReassignmentCreateRequest,
    current_user: dict = Depends(require_roles("manager", "teamLead", "admin")),
    db: Session = Depends(get_db),
):
    task_row = db.execute(
        text(
            """
            SELECT t.id, t.title, t.status, t.deadline, t.progress,
                   t.assigned_employee_id, t.assigned_team_id, t.team_lead_id,
                   e.team_id AS assignee_team_id
            FROM tasks t
            LEFT JOIN employees e ON e.id = t.assigned_employee_id
            WHERE t.id = :tid
            """
        ),
        {"tid": body.taskId},
    ).mappings().first()
    if not task_row:
        raise HTTPException(status_code=404, detail="Task not found.")

    to_emp = db.execute(
        text(
            """
            SELECT e.id, e.team_id, u.name, u.status AS user_status
            FROM employees e
            JOIN users u ON u.id = e.user_id
            WHERE e.id = :eid
            """
        ),
        {"eid": body.toEmployeeId},
    ).mappings().first()
    if not to_emp:
        raise HTTPException(status_code=404, detail="Target employee not found.")
    if to_emp["user_status"] in ("deactivated", "inactive"):
        raise HTTPException(status_code=400, detail="Cannot reassign task to a deactivated user.")
    if task_row["assigned_employee_id"] == body.toEmployeeId:
        raise HTTPException(status_code=400, detail="Task is already assigned to this employee.")

    role = current_user["role"]
    if role == "teamLead":
        team_id = current_user.get("team_id")
        emp_id = current_user.get("employee_id")
        in_scope = (
            (team_id and task_row["assigned_team_id"] == team_id)
            or (team_id and task_row["assignee_team_id"] == team_id)
            or (emp_id and task_row["team_lead_id"] == emp_id)
        )
        if not in_scope:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Team Leads can only request reassignment for their own team's tasks.",
            )

    rid = new_id("ra", 8)
    is_direct = role in ("manager", "admin")
    rec_status = "completed" if is_direct else "pending"
    approved_by = current_user["id"] if is_direct else None
    clean_reason = body.reason.strip()
    now = utc_now_iso()

    try:
        db.execute(
            text(
                """
                INSERT INTO reassignment_history (
                    id, task_id, from_employee_id, to_employee_id,
                    requested_by, approved_by, reason, status, created_at
                )
                VALUES (:id, :tid, :from_eid, :to_eid, :req_by, :app_by, :reason, :status, :cat)
                """
            ),
            {
                "id": rid,
                "tid": task_row["id"],
                "from_eid": task_row["assigned_employee_id"],
                "to_eid": to_emp["id"],
                "req_by": current_user["id"],
                "app_by": approved_by,
                "reason": clean_reason,
                "status": rec_status,
                "cat": now,
            },
        )

        if is_direct:
            _apply_task_reassignment(
                db,
                task_row=task_row,
                to_emp_id=to_emp["id"],
                to_emp_name=to_emp["name"],
                actor_user=current_user,
                reason=clean_reason,
            )
        else:
            create_notification(
                db,
                notif_type="reassignment_requested",
                title="Reassignment Requested",
                message=f'{current_user["name"]} requested reassigning "{task_row["title"]}" to {to_emp["name"]}.',
                link=f"/manager/tasks/{task_row['id']}",
                for_role="manager",
            )

        record_audit_log(
            db,
            current_user["id"],
            "task_reassigned" if is_direct else "reassignment_requested",
            "reassignment",
            rid,
            {
                "taskId": task_row["id"],
                "fromEmployeeId": task_row["assigned_employee_id"],
                "toEmployeeId": to_emp["id"],
                "status": rec_status,
            },
        )
        db.commit()
    except Exception:
        db.rollback()
        raise

    item = _fetch_reassignment_by_id(db, rid)
    realtime_manager.emit_sync("reassignment.created", item, roles=["manager", "admin", "teamLead"])
    if is_direct:
        updated_task = fetch_tasks(db, task_id=task_row["id"])[0]
        realtime_manager.emit_sync("task.updated", updated_task)
        realtime_manager.emit_sync("employee.updated", {"employeeId": to_emp["id"]})
        if task_row["assigned_employee_id"]:
            realtime_manager.emit_sync("employee.updated", {"employeeId": task_row["assigned_employee_id"]})
    return item


@router.patch("/reassignments/{reassign_id}")
def review_reassignment(
    reassign_id: str,
    body: ReassignmentReviewRequest,
    current_user: dict = Depends(require_roles("manager", "admin")),
    db: Session = Depends(get_db),
):
    raw_status = body.status.strip().lower()
    if raw_status == "approved":
        raw_status = "completed"
    if raw_status not in ("completed", "rejected"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="status must be 'completed' (or 'approved') or 'rejected'.",
        )

    rec = db.execute(
        text(
            """
            SELECT id, task_id, from_employee_id, to_employee_id, requested_by, reason, status
            FROM reassignment_history
            WHERE id = :rid
            """
        ),
        {"rid": reassign_id},
    ).mappings().first()
    if not rec:
        raise HTTPException(status_code=404, detail="Reassignment record not found.")
    if rec["status"] != "pending":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Reassignment request is already {rec['status']}.",
        )

    try:
        task_row = None
        if raw_status == "completed":
            task_row = db.execute(
                text(
                    """
                    SELECT id, title, status, deadline, progress, assigned_employee_id
                    FROM tasks
                    WHERE id = :tid
                    """
                ),
                {"tid": rec["task_id"]},
            ).mappings().first()
            to_emp = db.execute(
                text(
                    """
                    SELECT e.id, u.name, u.status AS user_status
                    FROM employees e JOIN users u ON u.id = e.user_id
                    WHERE e.id = :eid
                    """
                ),
                {"eid": rec["to_employee_id"]},
            ).mappings().first()
            if not task_row or not to_emp:
                raise HTTPException(status_code=404, detail="Task or target employee no longer exists.")
            if to_emp["user_status"] in ("deactivated", "inactive"):
                raise HTTPException(status_code=400, detail="Target employee account is deactivated.")

            _apply_task_reassignment(
                db,
                task_row=task_row,
                to_emp_id=to_emp["id"],
                to_emp_name=to_emp["name"],
                actor_user=current_user,
                reason=rec["reason"] or "",
            )

        db.execute(
            text(
                """
                UPDATE reassignment_history
                SET status = :status, approved_by = :uid
                WHERE id = :rid
                """
            ),
            {"status": raw_status, "uid": current_user["id"], "rid": reassign_id},
        )

        if rec["requested_by"]:
            label = "approved" if raw_status == "completed" else "rejected"
            create_notification(
                db,
                notif_type=f"reassignment_{label}",
                title=f"Reassignment {label.capitalize()}",
                message=f"Your reassignment request for task {rec['task_id']} was {label}.",
                link=f"/team-lead/tasks/{rec['task_id']}",
                for_user_id=rec["requested_by"],
            )

        record_audit_log(
            db,
            current_user["id"],
            f"reassignment_{raw_status}",
            "reassignment",
            reassign_id,
            {"taskId": rec["task_id"], "status": raw_status},
        )
        db.commit()
    except Exception:
        db.rollback()
        raise

    item = _fetch_reassignment_by_id(db, reassign_id)
    realtime_manager.emit_sync("reassignment.updated", item, roles=["manager", "admin", "teamLead"])
    if raw_status == "completed" and task_row:
        updated_task = fetch_tasks(db, task_id=task_row["id"])[0]
        realtime_manager.emit_sync("task.updated", updated_task)
    return item


# ── Risk Dismissals (Per User) ────────────────────────────────────────────────

@router.get("/risk-dismissals")
def list_risk_dismissals(
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    rows = db.execute(
        text(
            """
            SELECT task_id, dismissed_at
            FROM risk_dismissals
            WHERE user_id = :uid
            ORDER BY dismissed_at DESC
            """
        ),
        {"uid": current_user["id"]},
    ).mappings().all()
    return [
        {"taskId": r["task_id"], "dismissedAt": to_iso(r["dismissed_at"])}
        for r in rows
    ]


@router.post("/risk-dismissals/{task_id}")
def dismiss_risk_alert(
    task_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exists = db.execute(text("SELECT id FROM tasks WHERE id = :tid"), {"tid": task_id}).first()
    if not exists:
        raise HTTPException(status_code=404, detail="Task not found.")

    now = utc_now_iso()
    db.execute(
        text(
            """
            INSERT INTO risk_dismissals (task_id, user_id, dismissed_at)
            VALUES (:tid, :uid, :now)
            ON CONFLICT (task_id, user_id) DO UPDATE SET dismissed_at = EXCLUDED.dismissed_at
            """
        ),
        {"tid": task_id, "uid": current_user["id"], "now": now},
    )
    db.commit()
    payload = {"taskId": task_id, "dismissedAt": now}
    realtime_manager.emit_sync("risk.dismissed", payload, user_ids=[current_user["id"]])
    return payload


@router.delete("/risk-dismissals/{task_id}")
def restore_risk_alert(
    task_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    db.execute(
        text("DELETE FROM risk_dismissals WHERE task_id = :tid AND user_id = :uid"),
        {"tid": task_id, "uid": current_user["id"]},
    )
    db.commit()
    realtime_manager.emit_sync("risk.restored", {"taskId": task_id}, user_ids=[current_user["id"]])
    return {"restored": True, "taskId": task_id}


# ── Task Time Tracking Sessions ───────────────────────────────────────────────

@router.get("/tasks/{task_id}/time-sessions")
def list_time_sessions(
    task_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exists = db.execute(text("SELECT id FROM tasks WHERE id = :tid"), {"tid": task_id}).first()
    if not exists:
        raise HTTPException(status_code=404, detail="Task not found.")
    if not _can_access_task_timer(db, task_id, current_user):
        raise HTTPException(status_code=403, detail="Access denied for this task's time sessions.")

    rows = db.execute(
        text(
            """
            SELECT ts.id, ts.task_id, ts.employee_id, ts.started_at, ts.ended_at,
                   ts.duration_ms, ts.is_running, u.name AS employee_name
            FROM time_sessions ts
            LEFT JOIN employees e ON e.id = ts.employee_id
            LEFT JOIN users u ON u.id = e.user_id
            WHERE ts.task_id = :tid
            ORDER BY ts.started_at DESC
            """
        ),
        {"tid": task_id},
    ).mappings().all()

    worked_ms = sum(int(r["duration_ms"] or 0) for r in rows)
    running = next((r for r in rows if r["is_running"]), None)
    return {
        "taskId": task_id,
        "workedMs": worked_ms,
        "isTimerRunning": running is not None,
        "activeTimerStartedAt": to_iso(running["started_at"]) if running else None,
        "sessions": [
            {
                "id": r["id"],
                "taskId": r["task_id"],
                "employeeId": r["employee_id"],
                "employeeName": r["employee_name"],
                "startedAt": to_iso(r["started_at"]),
                "endedAt": to_iso(r["ended_at"]),
                "durationMs": int(r["duration_ms"] or 0),
                "isRunning": bool(r["is_running"]),
            }
            for r in rows
        ],
    }


@router.post("/tasks/{task_id}/timer/start", status_code=status.HTTP_201_CREATED)
def start_task_timer(
    task_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    task_row = db.execute(
        text("SELECT id, status, deadline, progress, started_at FROM tasks WHERE id = :tid"),
        {"tid": task_id},
    ).mappings().first()
    if not task_row:
        raise HTTPException(status_code=404, detail="Task not found.")
    if not _can_access_task_timer(db, task_id, current_user):
        raise HTTPException(status_code=403, detail="You cannot start a timer on this task.")

    active = db.execute(
        text("SELECT id FROM time_sessions WHERE task_id = :tid AND is_running = TRUE LIMIT 1"),
        {"tid": task_id},
    ).first()
    if active:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A timer is already running for this task.",
        )

    sid = new_id("ts", 8)
    now_dt = datetime.now(timezone.utc)
    now_iso = now_dt.isoformat()

    try:
        db.execute(
            text(
                """
                INSERT INTO time_sessions (id, task_id, employee_id, started_at, ended_at, duration_ms, is_running)
                VALUES (:id, :tid, :eid, :sat, NULL, 0, TRUE)
                """
            ),
            {"id": sid, "tid": task_id, "eid": current_user.get("employee_id"), "sat": now_dt},
        )

        if task_row["status"] in ("To Do", "Assigned"):
            new_risk = calculate_risk_level(
                {
                    "deadline": to_iso(task_row["deadline"]),
                    "status": "In Progress",
                    "progress": int(task_row["progress"] or 0),
                }
            )
            db.execute(
                text(
                    """
                    UPDATE tasks
                    SET status = 'In Progress',
                        started_at = COALESCE(started_at, :sat),
                        risk_level = :risk,
                        updated_at = NOW()
                    WHERE id = :tid
                    """
                ),
                {"sat": now_dt, "risk": new_risk, "tid": task_id},
            )
            log_activity(
                db,
                task_id,
                current_user["id"],
                current_user["name"],
                "timer_started",
                "Timer started (status moved to In Progress)",
            )
        db.commit()
    except Exception:
        db.rollback()
        raise

    updated_task = fetch_tasks(db, task_id=task_id)[0]
    payload = {
        "id": sid,
        "taskId": task_id,
        "employeeId": current_user.get("employee_id"),
        "startedAt": now_iso,
        "isRunning": True,
    }
    realtime_manager.emit_sync("timer.started", payload)
    realtime_manager.emit_sync("task.updated", updated_task)
    return {**payload, "workedMs": updated_task["workedMs"]}


@router.post("/tasks/{task_id}/timer/stop")
def stop_task_timer(
    task_id: str,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    running = db.execute(
        text(
            """
            SELECT id, task_id, employee_id, started_at
            FROM time_sessions
            WHERE task_id = :tid AND is_running = TRUE
            ORDER BY started_at DESC
            LIMIT 1
            """
        ),
        {"tid": task_id},
    ).mappings().first()
    if not running:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No running timer found for this task.",
        )

    if current_user["role"] == "employee":
        if running["employee_id"] and running["employee_id"] != current_user.get("employee_id"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You cannot stop another employee's running timer.",
            )

    started_at = running["started_at"]
    if started_at.tzinfo is None:
        started_at = started_at.replace(tzinfo=timezone.utc)
    now_dt = datetime.now(timezone.utc)
    duration_ms = max(0, int((now_dt - started_at).total_seconds() * 1000))

    try:
        db.execute(
            text(
                """
                UPDATE time_sessions
                SET ended_at = :eat, duration_ms = :dur, is_running = FALSE
                WHERE id = :sid
                """
            ),
            {"eat": now_dt, "dur": duration_ms, "sid": running["id"]},
        )
        db.commit()
    except Exception:
        db.rollback()
        raise

    updated_task = fetch_tasks(db, task_id=task_id)[0]
    payload = {
        "id": running["id"],
        "taskId": task_id,
        "employeeId": running["employee_id"],
        "startedAt": to_iso(started_at),
        "endedAt": now_dt.isoformat(),
        "durationMs": duration_ms,
        "isRunning": False,
        "workedMs": updated_task["workedMs"],
    }
    realtime_manager.emit_sync("timer.stopped", payload)
    realtime_manager.emit_sync("task.updated", updated_task)
    return payload


# ── Admin Audit Logs ──────────────────────────────────────────────────────────

@router.get("/audit-logs")
def list_audit_logs(
    entity_type: str | None = Query(default=None, alias="entityType"),
    action: str | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    _: dict = Depends(require_roles("admin")),
    db: Session = Depends(get_db),
):
    clauses: list[str] = []
    params: dict[str, Any] = {"limit": limit}

    if entity_type:
        clauses.append("LOWER(a.entity_type) = LOWER(:etype)")
        params["etype"] = entity_type.strip()
    if action:
        clauses.append("LOWER(a.action) = LOWER(:action)")
        params["action"] = action.strip()

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
    rows = db.execute(
        text(
            f"""
            SELECT a.id, a.actor_user_id, a.action, a.entity_type, a.entity_id,
                   a.meta_json, a.created_at,
                   u.name AS actor_name, u.email AS actor_email, u.role AS actor_role
            FROM audit_logs a
            LEFT JOIN users u ON u.id = a.actor_user_id
            {where_sql}
            ORDER BY a.created_at DESC
            LIMIT :limit
            """
        ),
        params,
    ).mappings().all()

    return [
        {
            "id": r["id"],
            "actorUserId": r["actor_user_id"],
            "actorName": r["actor_name"],
            "actorEmail": r["actor_email"],
            "actorRole": r["actor_role"],
            "action": r["action"],
            "entityType": r["entity_type"],
            "entityId": r["entity_id"],
            "meta": r["meta_json"] or {},
            "createdAt": to_iso(r["created_at"]),
        }
        for r in rows
    ]