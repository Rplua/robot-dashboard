from fastapi import APIRouter, HTTPException, Request

from abb_rws_8.models import RobotWareVersion


router = APIRouter(tags=["controller"])


@router.get("/controller/{robot_id}/version")
def get_robotware_version(http_request: Request, robot_id: str) -> RobotWareVersion:
    session = http_request.app.state.robot_sessions.get(robot_id)
    if session is None:
        raise HTTPException(status_code=404, detail="Robot session not found")

    return session.robot_ware
