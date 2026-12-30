import asyncio
import json
import re
import socket
import time
from contextlib import asynccontextmanager

from fastapi import FastAPI, Query, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import ValidationError

from config import settings
from manager import RoomManager
from schemas import SignalingMessage

ROOM_RE = re.compile(r"^[A-Z0-9]{4,12}$")
MDNS_RE = re.compile(r"\b[0-9a-fA-F-]{8,}\.local\b")


def get_lan_ip() -> str:
    """Best-effort local LAN IPv4 address (no packets sent, works offline)."""
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        sock.connect(("10.255.255.255", 1))
        return sock.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        sock.close()


def resolve_mdns_candidate(
    candidate: dict | None,
    client_ip: str | None,
    target_ip: str | None = None,
) -> dict | None:
    """Replace browser-masked *.local mDNS hostnames with the peer's real LAN IP
    so WebRTC works 100% offline on local networks (iceServers: []) without STUN."""
    if not candidate or not client_ip:
        return candidate
    raw_cand = candidate.get("candidate")
    if isinstance(raw_cand, str) and MDNS_RE.search(raw_cand):
        resolved_ip = client_ip
        if client_ip in ("127.0.0.1", "::1"):
            # If relaying from localhost host PC to another device on Wi-Fi, send PC's LAN IP
            if target_ip and target_ip not in ("127.0.0.1", "::1"):
                resolved_ip = get_lan_ip()
            else:
                resolved_ip = "127.0.0.1"
        return {**candidate, "candidate": MDNS_RE.sub(resolved_ip, raw_cand)}
    return candidate

manager = RoomManager(
    max_peers_per_room=settings.MAX_PEERS_PER_ROOM,
    max_rooms=settings.MAX_ROOMS,
)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    yield
    await manager.close_all()


app = FastAPI(title="InstaShare Signaling", lifespan=lifespan)


app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Health Check Endpoint
@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "message": "Server is running"
    }

@app.get("/")
def home():
    return {"message": "Hello, FastAPI!"}

@app.get("/users")
def get_users():
    return {"users": ["Ayush", "Rahul", "Amit"]}


@app.websocket("/ws")
async def websocket_endpoint(
    websocket: WebSocket,
    room: str = Query(...),
    peerId: str = Query(...),
):
    room_id = room.upper().replace("-", "").strip()
    peer_id = peerId.strip()

    if not ROOM_RE.match(room_id) or not (1 <= len(peer_id) <= 64):
        await websocket.close(code=1008, reason="Invalid room or peerId")
        return

    await websocket.accept()
    print(f"Peer {peer_id} connected to room {room_id}")

    joined = False
    peer_name = "Peer"
    joined_at = int(time.time() * 1000)

    try:
        while True:
            raw = await asyncio.wait_for(
                websocket.receive_text(),
                timeout=settings.IDLE_TIMEOUT_SECONDS,
            )

            if len(raw.encode("utf-8")) > settings.MAX_MESSAGE_BYTES:
                await manager.safe_send(websocket, {
                    "type": "error",
                    "roomId": room_id,
                    "from": "server",
                    "message": "Message too large",
                })
                continue

            try:
                msg = SignalingMessage.model_validate(json.loads(raw))
            except (json.JSONDecodeError, ValidationError):
                await manager.safe_send(websocket, {
                    "type": "error",
                    "roomId": room_id,
                    "from": "server",
                    "message": "Invalid signaling payload",
                })
                continue

            if msg.type == "join":
                peer_name = msg.name or "Peer"
                joined_at = msg.joinedAt or joined_at
                ok, existing_peers = await manager.join_room(
                    room_id=room_id,
                    peer_id=peer_id,
                    name=peer_name,
                    joined_at=joined_at,
                    ws=websocket,
                )
                if not ok:
                    await manager.safe_send(websocket, {
                        "type": "room-full",
                        "roomId": room_id,
                        "from": "server",
                        "message": f"Room {room_id} is full ({settings.MAX_PEERS_PER_ROOM}/{settings.MAX_PEERS_PER_ROOM} users).",
                    })
                    await websocket.close(code=1000, reason="Room full")
                    return

                joined = True
                # Introduce both peers so the frontend's decideInitiator() picks the offerer
                for other in existing_peers:
                    await manager.safe_send(other.websocket, {
                        "type": "peer-joined",
                        "roomId": room_id,
                        "from": peer_id,
                        "name": peer_name,
                        "joinedAt": joined_at,
                    })
                    await manager.safe_send(websocket, {
                        "type": "peer-ack",
                        "roomId": room_id,
                        "from": other.id,
                        "name": other.name,
                        "joinedAt": other.joined_at,
                    })

            elif msg.type in ("offer", "answer", "ice-candidate") and joined:
                client_ip = websocket.client.host if websocket.client else None
                target_ip = None
                if msg.type == "ice-candidate" and msg.to:
                    room = manager._rooms.get(room_id)
                    target_peer = room.get(msg.to) if room else None
                    if target_peer and target_peer.websocket.client:
                        target_ip = target_peer.websocket.client.host
                candidate = (
                    resolve_mdns_candidate(msg.candidate, client_ip, target_ip)
                    if msg.type == "ice-candidate" and settings.RESOLVE_MDNS_LOCAL
                    else msg.candidate
                )
                await manager.relay(
                    room_id=room_id,
                    sender_id=peer_id,
                    target_id=msg.to,
                    payload={
                        "type": msg.type,
                        "roomId": room_id,
                        "from": peer_id,
                        "to": msg.to,
                        "sdp": msg.sdp,
                        "candidate": candidate,
                    },
                )

            elif msg.type == "ping":
                await manager.safe_send(websocket, {
                    "type": "pong",
                    "roomId": room_id,
                    "from": "server",
                })

            elif msg.type == "peer-left":
                break

    except (WebSocketDisconnect, asyncio.TimeoutError):
        pass
    finally:
        if joined:
            remaining = await manager.leave_room(room_id, peer_id, ws=websocket)
            for other in remaining:
                await manager.safe_send(other.websocket, {
                    "type": "peer-left",
                    "roomId": room_id,
                    "from": peer_id,
                })
        print(f"Peer {peer_id} disconnected from room {room_id}")
            
