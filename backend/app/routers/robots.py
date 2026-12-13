import logging
from os import environ
from uuid import uuid4

from abb_rws_8.exceptions import RWS8Exception
from abb_rws_8.rws_client import RWSClient
from fastapi import HTTPException, APIRouter, Request
from app.schemas.schemas import (
    ControllerConnectionRequest,
    ControllerIdentityResponse,
    ControllerDisconnectResponse,
    DisconnectStatus, ControllerConnectionResponse,
)
from app.services.robot_sessions import RobotSession
logger = logging.getLogger(__name__)

router = APIRouter(tags=["robots"])

@router.post("/controller/connect")
def controller_connect(request: ControllerConnectionRequest, http_request : Request) -> ControllerConnectionResponse:
    with http_request.app.state.write_lock:
        if http_request.app.state.robot_session is not None:
            raise HTTPException(
                status_code=409,
                detail="Disconnect from the current controller first",
            )

        robot = RWSClient(
            base_url=request.base_url,
            username=request.username,
            password=request.password.get_secret_value(),
            verify=False
        )
        try:
            name, controller_type = robot.controller.get_identity()
            robot_ware  = robot.controller.get_robotware_version()
            if robot_ware.major == 8:
                robot.control_station.register_remote(
                    name="Robot Dashboard",
                    station_id=f"{{{uuid4()}}}",
                    pincode=environ.get("ABB_RWS_PIN", "1234"),
                )
            session = RobotSession(client=robot, robot_ware=robot_ware)
            robot_id = str(uuid4())

        except Exception:
            robot.close()
            raise

        http_request.app.state.robot_sessions[robot_id] = session
        http_request.app.state.robot_session = session
        return ControllerConnectionResponse(robot_id=robot_id, name=name, type=controller_type)


@router.get("/controller/{robot_id}/identity")
def controller_identity(http_request: Request, robot_id: str) -> ControllerIdentityResponse:
    robot_session = http_request.app.state.robot_sessions.get(robot_id)
    if robot_session is None:
        raise HTTPException(status_code=404, detail="Robot session not found")
    name, controller_type = robot_session.client.controller.get_identity()
    return ControllerIdentityResponse(name=name, type=controller_type)


@router.post("/controller/{robot_id}/disconnect", status_code=200)
def controller_disconnect(http_request: Request, robot_id: str) -> ControllerDisconnectResponse:
    with http_request.app.state.write_lock:
        robot_session = http_request.app.state.robot_sessions.get(robot_id)
        if robot_session is None:
            return ControllerDisconnectResponse(
                status=DisconnectStatus.already_disconnected,
                message="Controller is already disconnected.",
            )

        with robot_session.write_lock:
            del http_request.app.state.robot_sessions[robot_id]
            if http_request.app.state.robot_session is robot_session:
                http_request.app.state.robot_session = None

            try:
                robot_session.client.logout()
            except RWS8Exception as error:
                logger.warning("Controller logout could not be confirmed: %s", error)
                return ControllerDisconnectResponse(
                    status=DisconnectStatus.logout_unconfirmed,
                    message="Local connection closed, Controller logout could not be confirmed",
                )
            finally:
                robot_session.client.close()
            return ControllerDisconnectResponse(status=DisconnectStatus.disconnected,
                                                message="Controller session closed successfully.")