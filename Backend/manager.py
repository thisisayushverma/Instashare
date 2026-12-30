import asyncio
import json
from dataclasses import dataclass
from fastapi import WebSocket
from starlette.websockets import WebSocketState

@dataclass
class Peer:
    id: str
    name: str
    joined_at: int
    websocket: WebSocket


class RoomManager():
    def __init__(self, max_peers_per_room: int = 2, max_rooms: int = 100):
        self._rooms: dict[str, dict[str, Peer]] = {}
        self._lock = asyncio.Lock()
        self._max_peers = max_peers_per_room
        self._max_rooms = max_rooms


    async def safe_send(self, ws: WebSocket, payload: dict) -> bool:
        try:
            await ws.send_text(json.dumps(payload))
            return True
        except Exception :
            return False


    async def join_room(self, room_id, peer_id, name, joined_at, ws) -> tuple[bool, list[Peer]]:
        async with self._lock:
            room = self._rooms.get(room_id)
            if room is None:
                if len(self._rooms) >= self._max_rooms:
                    return (False, [])
                room = {}
                self._rooms[room_id] = room

            # Evict any ghost peers whose sockets are already closed/disconnected
            dead_ids = [
                pid
                for pid, peer in room.items()
                if pid != peer_id
                and (
                    peer.websocket.client_state != WebSocketState.CONNECTED
                    or peer.websocket.application_state != WebSocketState.CONNECTED
                )
            ]
            for pid in dead_ids:
                del room[pid]

            if peer_id not in room and len(room) >= self._max_peers:
                return (False, [])

            existing_peers = [p for pid, p in room.items() if pid != peer_id]
            room[peer_id] = Peer(
                id=peer_id,
                name=name,
                joined_at=joined_at,
                websocket=ws,
            )
            return (True, existing_peers)

    async def leave_room(
        self,
        room_id: str,
        peer_id: str,
        ws: WebSocket | None = None,
    ) -> list[Peer]:
        async with self._lock:
            room = self._rooms.get(room_id)
            if room is None or peer_id not in room:
                return []

            # Only remove if this is still the same socket (avoid kicking a new reconnect)
            if ws is not None and room[peer_id].websocket is not ws:
                return []

            del room[peer_id]

            if not room:
                del self._rooms[room_id]
                return []

            return list(room.values())


    async def relay(
        self,
        room_id: str,
        sender_id: str,
        target_id: str | None,
        payload: dict,
    ) -> None:
        async with self._lock:
            room = self._rooms.get(room_id)
            if room is None:
                return

            if target_id:
                target = room.get(target_id)
                targets = [target] if target is not None else []
            else:
                targets = [p for pid, p in room.items() if pid != sender_id]

        # Send outside the lock so a slow device never blocks other rooms
        for peer in targets:
            await self.safe_send(peer.websocket, payload)

    async def close_all(self) -> None:
        async with self._lock:
            sockets = [
                peer.websocket
                for room in self._rooms.values()
                for peer in room.values()
            ]
            self._rooms.clear()

        for ws in sockets:
            try:
                await ws.close(code=1001, reason="Server shutting down")
            except Exception:
                pass
    