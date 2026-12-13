from asyncio import CancelledError, create_task
from contextlib import suppress
from threading import Lock
from xml.etree import ElementTree as ET
from anyio import CancelScope
from fastapi import FastAPI, HTTPException,WebSocket, WebSocketDisconnect
from fastapi.concurrency import run_in_threadpool

from websockets.exceptions import WebSocketException
from app.exception_handlers import handle_rws_error
from abb_rws_8.exceptions import RWS8Exception

from app.routers.health import router as health_router
from app.routers.robots import router as robots_router
from app.routers.controller import router as controller_router
from app.routers.rapid import router as rapid_router

from app.schemas.schemas import WriteAccessStatusResponse

app = FastAPI()
app.include_router(health_router)
app.include_router(robots_router)
app.include_router(controller_router)
app.include_router(rapid_router)
app.add_exception_handler(RWS8Exception, handle_rws_error)
app.state.robot_session = None
app.state.robot_sessions = {}
app.state.write_lock = Lock()



@app.get("/controller/write-access")
def controller_write_access() -> WriteAccessStatusResponse:
    session = app.state.robot_session
    if session is None:
        raise HTTPException(status_code=409, detail="Connect to a controller first")

    robot = session.client
    holder = robot.control_station.get_write_access_holder()
    if holder is None:
        return WriteAccessStatusResponse(held=False)

    holder_id, holder_name = holder
    return WriteAccessStatusResponse(
        held=True,
        holder_id=holder_id,
        holder_name=holder_name,
    )


async def wait_for_browser_disconnect(websocket: WebSocket) -> None:
    async for _ in websocket.iter_text():
        pass


@app.websocket("/ws/rapid")
async def rapid_websocket(websocket: WebSocket) -> None:
    await websocket.accept()

    session = app.state.robot_session
    if session is None:
        await websocket.send_json({"error": "Connect to a controller first"})
        await websocket.close()
        return

    robot = session.client
    browser_disconnected = create_task(wait_for_browser_disconnect(websocket))
    abb_socket = None
    try:
        abb_socket = await run_in_threadpool(
            robot.subscription.subscribe_variable,
            "T_ROB1",
            "CoordinationData",
            "test_value",
        )
        while not browser_disconnected.done() and app.state.robot_session is session:
            try:
                event = await run_in_threadpool(abb_socket.recv, timeout=1)
            except TimeoutError:
                continue

            if browser_disconnected.done() or app.state.robot_session is not session:
                break

            try:
                root = ET.fromstring(event)
            except ET.ParseError:
                continue

            value = root.find(".//{http://www.w3.org/1999/xhtml}span[@class='value']")
            if value is not None:
                await websocket.send_json({"value": value.text})
    except (RWS8Exception, WebSocketException, OSError):
        if not browser_disconnected.done():
            with suppress(WebSocketDisconnect):
                await websocket.send_json({"error": "RAPID subscription ended"})
    except WebSocketDisconnect:
        pass
    finally:
        try:
            if abb_socket is not None:
                with CancelScope(shield=True):
                    await run_in_threadpool(abb_socket.close)
        finally:
            if not browser_disconnected.done():
                browser_disconnected.cancel()
                with suppress(CancelledError):
                    await browser_disconnected
                with suppress(WebSocketDisconnect):
                    await websocket.close()
