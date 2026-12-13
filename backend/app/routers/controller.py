from fastapi import APIRouter, HTTPException, Request

from abb_rws_8.models import RobotWareVersion


router = APIRouter(tags=["controller"])


@router.get("/controller/version")
def get_robotware_version(http_request: Request) -> RobotWareVersion:
    session = http_request.app.state.robot_session
    if session is None:
        raise HTTPException(status_code=409, detail="Connect to a controller first")

    return session.robot_ware
