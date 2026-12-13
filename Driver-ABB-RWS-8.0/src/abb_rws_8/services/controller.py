from typing import TYPE_CHECKING

from abb_rws_8.exceptions import RWS8Exception
from abb_rws_8.models import RobotWareVersion

if TYPE_CHECKING:
    from abb_rws_8.rws_client import RWSClient


class ControllerService:
    """Operations belonging to ABB Controller Service."""

    def __init__(self, client: "RWSClient") -> None:
        self._client = client

    def get_identity(self) -> tuple[str, str]:
        """Return the controller name and type."""
        response = self._client._get("/ctrl/identity")
        states = response.json()["state"]
        identity = states[0]
        return identity["ctrl-name"], identity["ctrl-type"]

    def get_robotware_version(self) -> RobotWareVersion:
        """Read the RobotWare version reported by the controller."""
        response = self._client._get("/rw/system")
        for state in response.json()["state"]:
            version = state.get("rwversion")
            major = state.get("major")
            if version is not None and major is not None:
                break
        else:
            raise RWS8Exception("RobotWare version not found in controller response")

        try:
            major_number = int(str(major))
        except ValueError as error:
            raise RWS8Exception(
                f"Invalid RobotWare major version: {major}"
            ) from error

        version_name = state.get("rwversionname")
        return RobotWareVersion(
            major=major_number,
            version=str(version),
            version_name=str(version_name) if version_name is not None else None,
        )
