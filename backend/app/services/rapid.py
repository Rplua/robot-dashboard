from collections.abc import Iterator
from contextlib import contextmanager

from fastapi import HTTPException, Request
from abb_rws_8.rws_client import RWSClient
from app.services.robot_sessions import get_robot_session


@contextmanager
def rapid_write_access(http_request: Request, robot_id: str) -> Iterator[RWSClient]:
    """Serialize a session's writes and release controller access after each operation."""
    session = get_robot_session(http_request, robot_id)
    with session.write_lock:
        if http_request.app.state.robot_sessions.get(robot_id) is not session:
            raise HTTPException(status_code=404, detail="Robot session not found")
        robot = session.client
        station = robot.control_station
        station.request_write_access()
        try:
            yield robot
        finally:
            station.release_write_access()
