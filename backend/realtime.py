import asyncio
from dataclasses import dataclass
from datetime import datetime, timezone
from typing import Any, Iterable, Optional

from fastapi import WebSocket


@dataclass(eq=False)
class ClientConnection:
    websocket: WebSocket
    user_id: str
    role: str
    employee_id: Optional[str] = None
    team_id: Optional[str] = None


class RealtimeManager:
    """Role-, user-, and team-scoped WebSocket connection manager."""

    def __init__(self) -> None:
        self._connections: set[ClientConnection] = set()
        self._lock = asyncio.Lock()
        self._loop: Optional[asyncio.AbstractEventLoop] = None

    def capture_loop(self) -> None:
        """Remember the main FastAPI event loop so sync routes can broadcast."""
        try:
            self._loop = asyncio.get_running_loop()
        except RuntimeError:
            pass

    async def connect(
        self,
        websocket: WebSocket,
        *,
        user_id: str,
        role: str,
        employee_id: Optional[str] = None,
        team_id: Optional[str] = None,
    ) -> ClientConnection:
        self.capture_loop()
        await websocket.accept()
        conn = ClientConnection(
            websocket=websocket,
            user_id=user_id,
            role=role,
            employee_id=employee_id,
            team_id=team_id,
        )
        async with self._lock:
            self._connections.add(conn)
        return conn

    async def disconnect(self, conn: ClientConnection) -> None:
        async with self._lock:
            self._connections.discard(conn)

    def _matches(
        self,
        conn: ClientConnection,
        *,
        roles: Optional[set[str]],
        user_ids: Optional[set[str]],
        employee_ids: Optional[set[str]],
        team_ids: Optional[set[str]],
    ) -> bool:
        # No filter means broadcast to every authenticated dashboard
        if not any((roles, user_ids, employee_ids, team_ids)):
            return True
        if roles and conn.role in roles:
            return True
        if user_ids and conn.user_id in user_ids:
            return True
        if employee_ids and conn.employee_id and conn.employee_id in employee_ids:
            return True
        if team_ids and conn.team_id and conn.team_id in team_ids:
            return True
        return False

    async def broadcast(
        self,
        event: str,
        data: Optional[dict[str, Any]] = None,
        *,
        roles: Optional[Iterable[str]] = None,
        user_ids: Optional[Iterable[str]] = None,
        employee_ids: Optional[Iterable[str]] = None,
        team_ids: Optional[Iterable[str]] = None,
    ) -> None:
        role_set = set(roles) if roles is not None else None
        user_set = set(user_ids) if user_ids is not None else None
        emp_set = set(employee_ids) if employee_ids is not None else None
        team_set = set(team_ids) if team_ids is not None else None

        payload = {
            "event": event,
            "data": data or {},
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }

        async with self._lock:
            targets = [
                conn
                for conn in self._connections
                if self._matches(
                    conn,
                    roles=role_set,
                    user_ids=user_set,
                    employee_ids=emp_set,
                    team_ids=team_set,
                )
            ]

        dead: list[ClientConnection] = []
        for conn in targets:
            try:
                await conn.websocket.send_json(payload)
            except Exception:
                dead.append(conn)

        if dead:
            async with self._lock:
                for conn in dead:
                    self._connections.discard(conn)

    def emit_sync(
        self,
        event: str,
        data: Optional[dict[str, Any]] = None,
        *,
        roles: Optional[Iterable[str]] = None,
        user_ids: Optional[Iterable[str]] = None,
        employee_ids: Optional[Iterable[str]] = None,
        team_ids: Optional[Iterable[str]] = None,
    ) -> None:
        """Safe trigger from synchronous FastAPI `def` route handlers."""
        if self._loop is None or self._loop.is_closed():
            return
        asyncio.run_coroutine_threadsafe(
            self.broadcast(
                event,
                data,
                roles=roles,
                user_ids=user_ids,
                employee_ids=employee_ids,
                team_ids=team_ids,
            ),
            self._loop,
        )


realtime_manager = RealtimeManager()