# Robot Dashboard

A FastAPI and React dashboard for an ABB RobotWare 8 controller using the
Python driver included in `Driver-ABB-RWS-8.0/`.

Tested with a RobotStudio virtual controller. Physical controller validation
is pending.

## Current features

- Connect to a controller using its HTTPS URL, username and password.
- Display controller identity and disconnect the backend session.
- Detect the RobotWare version through `GET /controller/{robot_id}/version`.
- Keep the client and detected version together in a `RobotSession`.
- Report whether logout succeeded, was unconfirmed, or the session was already disconnected.
- Read RAPID execution state once per second and after execution commands.
- Enter a task and module, choose the demo routine main or UWU, and set its
  program pointer.
- Start or resume one cycle, stop execution, and reset program pointers to main.
- Read and write T_ROB1 / CoordinationData / test_value and read back writes.
- Receive that variable's updates through a WebSocket from ABB through FastAPI.
- Display command errors, subscription connection status and confirmations.
  Successful command confirmations disappear after two seconds.

Routine choices and the live variable are fixed for this demo. Dynamic routine
discovery and subscriptions to multiple variables are planned for a later version.

## Run the backend

Requires Python 3.13 or later and uv. The backend installs the bundled driver
as an editable dependency from `../Driver-ABB-RWS-8.0`, configured through
`tool.uv.sources` in `backend/pyproject.toml`. No separate driver clone is needed.

From the repository root:

```bash
cd backend
uv sync --locked
export ABB_RWS_PIN='<remote-station-pin>'
uv run uvicorn app.main:app --reload
```

The lab defaults to PIN 1234 when ABB_RWS_PIN is unset. The backend currently
uses verify=False for the virtual controller's TLS certificate.

Interactive HTTP documentation is at http://127.0.0.1:8000/docs.
Run one backend worker for the demo. The controller session is shared in memory
and must be reconnected after a backend restart.

## Run the frontend

In another terminal:

```bash
cd frontend
npm ci
npm run dev
```

Open the URL printed by Vite. Its development proxy forwards /controller HTTP
requests and /ws WebSocket connections to the backend on port 8000.
The frontend and backend must both be running.

Enter the controller URL using the format https://<vm-ip>:8001 when using the
Windows port proxy from the Parallels lab. Port 8001 forwards to the virtual
controller's HTTPS listener at 127.0.0.1:80 inside Windows.

## RobotStudio demo

Create PERS num test_value := 0; in the CoordinationData module in T_ROB1.
Load this program module into the same task:

```rapid
MODULE RwsPointerTest
    PROC main()
        WaitTime 1;
    ENDPROC

    PROC UWU()
        WaitTime 8;
        test_value := test_value + 1;
    ENDPROC
ENDMODULE
```

Release RobotStudio's write access before issuing dashboard commands. The
backend registers a remote station, requests write access for each operation,
and releases it afterwards. Start also enables motion control for that station.

1. Connect from the frontend.
2. Enter task T_ROB1 and module RwsPointerTest, select UWU and press Set pointer.
3. Press Start / Resume, observe Running, and press Stop during WaitTime.
4. Press Start / Resume again. The live counter should increase once when the
   routine finishes and the execution indicator should return to Stopped.
5. Enter a value in Live variable and press Write. The card reads back the
   value after writing.
6. Change test_value in RobotStudio to verify WebSocket delivery independently.
7. Disconnect to end the controller session.

The live card performs an initial GET, then consumes JSON events with a value
field over /ws/rapid. Leaving the dashboard closes the browser socket and the
backend closes its ABB subscription connection. If the live connection ends,
reload the dashboard to reconnect it.

## Project organization

| Directory | Responsibility |
| --- | --- |
| Driver-ABB-RWS-8.0 | Bundled Python driver, examples and driver documentation. |
| backend/app/main.py | Application setup, legacy write-access status and WebSocket forwarding. |
| backend/app/routers | Health, connection, identity, disconnection, version and RAPID routes. |
| backend/app/services | RobotSession groups the client, RobotWare version and a per-session write lock. |
| backend/app/schemas | API request and response models. |
| backend/app/exception_handlers.py | Shared mapping of driver errors to HTTP responses. |
| frontend/src/api | Typed HTTP functions and response/request types. |
| frontend/src/pages | Connection page and dashboard. |
| frontend/src/components | Header, RAPID control and live-variable panels. |
| frontend/src/hooks | Controller session, RAPID controls and live-variable/WebSocket state. |

## Checks and next phase

```bash
cd frontend
npm run build
npm run lint
```

The dashboard is split into components and hooks. Backend router extraction
is in progress: RAPID endpoints now live in `routers/rapid.py`; subscription
and write-access status endpoints still live in `main.py`.

Only one controller session is supported per backend process. Connect/disconnect still use the application lock. RAPID writes and client
closure use the per-session lock so disconnect waits for an active write. Multiple robot IDs and command queues are not
implemented.

The connection flow registers a remote control station only for RobotWare 8.
Version detection is in place, but complete RobotWare 7 operation support is
pending. RobotWare 8 behavior has been tested with a virtual controller only;
a real controller still needs validation.

Next steps are to finish session management, add multiple robot sessions and
version-specific access control, and validate the full browser workflow.

## Session ID migration

`POST /controller/connect` returns `robot_id`, `name` and `type`. Use that ID
for `GET /controller/{robot_id}/identity`, `GET /controller/{robot_id}/version`
and `POST /controller/{robot_id}/disconnect`. Unknown identity/version IDs
return 404. Repeated disconnection returns `already_disconnected`.

The ID identifies an in-memory connection and changes after reconnecting.
Only one connection is allowed while RAPID and WebSocket routes are being
migrated. The frontend still needs to adopt the new identity/disconnect URLs;
its previous URLs no longer match these routes.

RAPID HTTP endpoints now use `/controller/{robot_id}/rapid` as their prefix.
This includes execution state, variable reads/writes, pointer reads/updates,
reset-pointer, start and stop. A missing session returns 404. The frontend
still needs to use these ID-based URLs. The WebSocket remains `/ws/rapid`
until the next migration step.
