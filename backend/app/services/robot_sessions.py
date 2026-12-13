from dataclasses import dataclass, field
from threading import Lock

from fastapi import HTTPException, Request

from abb_rws_8.models import RobotWareVersion
from abb_rws_8.rws_client import RWSClient


@dataclass
class RobotSession:
    client: RWSClient
    robot_ware: RobotWareVersion
    write_lock: Lock = field(default_factory=Lock)


def get_robot_session(http_request: "Request", robot_id: str) -> RobotSession:
    session = http_request.app.state.robot_sessions.get(robot_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Robot session not found")
    return session
