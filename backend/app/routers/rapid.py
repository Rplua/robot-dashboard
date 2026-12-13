from fastapi import APIRouter, Request

from app.schemas.schemas import (
    RapidExecutionResponse,
    RapidProgramPointerRequest,
    RapidProgramPointerResponse,
    RapidVariableResponse,
    RapidVariableWriteRequest,
)
from app.services.robot_sessions import get_robot_session
from app.services.rapid import rapid_write_access

router = APIRouter(prefix="/controller/{robot_id}/rapid", tags=["rapid"])


@router.get("/execution")
def rapid_execution(http_request: Request, robot_id: str) -> RapidExecutionResponse:
    session = get_robot_session(http_request, robot_id)
    return RapidExecutionResponse(state=session.client.rapid.get_execution_state())


@router.get("/tasks/{task}/program-pointer")
def rapid_program_pointer(http_request: Request, robot_id: str, task: str) -> RapidProgramPointerResponse:
    session = get_robot_session(http_request, robot_id)
    module, routine, position = session.client.rapid.get_program_pointer(task)
    return RapidProgramPointerResponse(module=module, routine=routine, position=position)


@router.get("/tasks/{task}/modules/{module}/variables/{variable}")
def rapid_read_variable(
    http_request: Request, robot_id: str, task: str, module: str, variable: str,
) -> RapidVariableResponse:
    session = get_robot_session(http_request, robot_id)
    value = session.client.rapid.read_variable(task, module, variable)
    return RapidVariableResponse(value=value)


@router.put("/tasks/{task}/modules/{module}/variables/{variable}", status_code=204)
def rapid_write_variable(
    http_request: Request, robot_id: str, task: str, module: str, variable: str,
    request: RapidVariableWriteRequest,
) -> None:
    with rapid_write_access(http_request, robot_id) as robot:
        robot.rapid.write_variable(task, module, variable, request.value)


@router.put("/tasks/{task}/program-pointer", status_code=204)
def rapid_set_program_pointer(
    http_request: Request, robot_id: str, task: str, request: RapidProgramPointerRequest,
) -> None:
    with rapid_write_access(http_request, robot_id) as robot:
        robot.rapid.set_program_pointer(task, request.module, request.routine)


@router.post("/execution/reset-pointer", status_code=204)
def rapid_reset_program_pointer(http_request: Request, robot_id: str) -> None:
    with rapid_write_access(http_request, robot_id) as robot:
        robot.rapid.reset_program_pointer()


@router.post("/execution/start", status_code=204)
def rapid_start(http_request: Request, robot_id: str) -> None:
    with rapid_write_access(http_request, robot_id) as robot:
        robot.control_station.allow_motion_control(True)
        robot.rapid.start()


@router.post("/execution/stop", status_code=204)
def rapid_stop(http_request: Request, robot_id: str) -> None:
    with rapid_write_access(http_request, robot_id) as robot:
        robot.rapid.stop()
