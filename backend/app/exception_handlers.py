from abb_rws_8.exceptions import RWS8Exception, RWSHTTPError, RWSTimeoutError
from fastapi import Request
from fastapi.responses import JSONResponse
import httpx
from xml.etree import ElementTree as ET

async def handle_rws_error(_request: Request, error: RWS8Exception) -> JSONResponse:
    status = 502
    if isinstance(error, RWSHTTPError) and error.status_code in {400, 401, 403, 404, 409}:
        status = error.status_code
    elif isinstance(error, RWSTimeoutError):
        status = 504
    content = {"detail": str(error)}
    cause = error.__cause__
    if isinstance(error, RWSHTTPError) and isinstance(cause, httpx.HTTPStatusError):
        try:
            root = ET.fromstring(cause.response.content)
        except ET.ParseError:
            pass
        else:
            fields = {}
            for element in root.iter():
                if element.get("class") in {"code", "msg"}:
                    fields[element.get("class")] = "".join(element.itertext()).strip()

            code = fields.get("code")
            message = fields.get("msg")
            if code:
                content["controller_code"] = code
            if message:
                content["controller_message"] = message
                content["detail"] = f"{error}: {message}"

    return JSONResponse(status_code=status, content=content)
