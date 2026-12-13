from dataclasses import dataclass


@dataclass(frozen=True)
class RobotWareVersion:
    """RobotWare version reported by the controller."""

    major: int
    version: str
    version_name: str | None = None