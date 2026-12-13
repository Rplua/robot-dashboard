from dataclasses import dataclass, field
from threading import Lock

from abb_rws_8.models import RobotWareVersion
from abb_rws_8.rws_client import RWSClient


@dataclass
class RobotSession:
    client: RWSClient
    robot_ware: RobotWareVersion
    write_lock: Lock = field(default_factory=Lock)
