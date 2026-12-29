"""Pacotes cifrados de quem está mudando de endereço. Ficam só na memória, por alguns minutos, e saem uma vez."""
import secrets
import threading
import time

MINUTES, LIMIT = 10, 25
_lock = threading.Lock()
_boxes: dict[str, tuple[float, bytes]] = {}


def leave(body: bytes) -> str | None:
    now = time.monotonic()
    with _lock:
        for key in [key for key, (until, _) in _boxes.items() if until < now]:
            del _boxes[key]
        # Com até 2 MB cada, o limite protege a memória do servidor.
        if len(_boxes) >= LIMIT:
            return None
        key = secrets.token_urlsafe(16)
        _boxes[key] = (now + MINUTES * 60, body)
    return key


def take(key: str) -> bytes | None:
    with _lock:
        until, body = _boxes.pop(key, (0, b""))
    return body if until >= time.monotonic() else None
