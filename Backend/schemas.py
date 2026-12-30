from typing import Literal,Any
from pydantic import BaseModel,Field, ConfigDict

MessageType = Literal[
    "join",
    "offer",
    "answer",
    "ice-candidate",
    "peer-left",
    "ping",
]



class SignalingMessage(BaseModel):
    type:MessageType
    roomId:str =  Field(
        min_length=4,
        max_length=12,
        pattern=r"^[A-Z0-9]+$"
    )
    from_:str = Field(alias="from", min_length=1, max_length=64)
    to: str | None = Field(default=None, max_length=64)
    name: str | None = Field(default="Peer", max_length=40)
    joinedAt: int | None = None
    sdp: dict[str, Any] | None = None
    candidate: dict[str, Any] | None = None
    model_config = ConfigDict(populate_by_name=True)