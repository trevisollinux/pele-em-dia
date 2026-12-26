"""Lembretes: avisos no celular pelo serviço de push do navegador (RFC 8030, 8188, 8291 e 8292).

Cada aparelho diz os horários, quantos cuidados há em cada dia da semana e quantos faltam hoje.
Quem já terminou a rotina não recebe nada. Se o app passa 14 dias sem abrir, os avisos param.
"""
import base64
import json
import logging
import os
import re
import threading
import time as clock
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, time, timezone
from typing import Annotated
from urllib.parse import urlsplit

import http_ece
import httpx
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.asymmetric.utils import decode_dss_signature
from pydantic import BaseModel, ConfigDict, Field, field_validator

log = logging.getLogger("uvicorn.error")
# Só os serviços de push dos navegadores. Sem esta lista, qualquer pessoa faria o servidor chamar outros endereços.
HOSTS = re.compile(r"fcm\.googleapis\.com|jmt17\.google\.com|updates\.push\.services\.mozilla\.com|[\w.-]+\.(push\.apple|notify\.windows)\.com")
LATE = 30        # minutos: depois disso, o aviso atrasado já não ajuda
RETRY = 5        # minutos em que uma falha passageira ainda é repetida
MAX_DEVICES = 50_000


def b64(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode()


def unb64(text: str) -> bytes:
    return base64.urlsafe_b64decode(text + "=" * (-len(text) % 4))


def raw_public(key: ec.EllipticCurvePrivateKey) -> bytes:
    return key.public_key().public_bytes(serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint)


def load_key(text: str) -> ec.EllipticCurvePrivateKey | None:
    return ec.derive_private_key(int.from_bytes(unb64(text)), ec.SECP256R1()) if text else None


KEY = load_key(os.getenv("VAPID_PRIVATE_KEY", "").strip())
PUBLIC_KEY = b64(raw_public(KEY)) if KEY else ""
SUBJECT = os.environ["PUBLIC_URL"].rstrip("/")

Count = Annotated[int, Field(ge=0, le=99)]


class Slot(BaseModel):
    at: time | None
    counts: Annotated[list[Count], Field(min_length=7, max_length=7)]  # segunda a domingo
    left: Count


class Reminder(BaseModel):
    model_config = ConfigDict(extra="ignore")
    endpoint: Annotated[str, Field(max_length=2048)]
    p256dh: Annotated[str, Field(max_length=100)]
    auth: Annotated[str, Field(max_length=30)]
    tz: Annotated[str, Field(min_length=1, max_length=64, pattern=r"^[A-Za-z0-9_+/-]+$")]
    day: date
    slots: Annotated[list[Slot], Field(min_length=2, max_length=2)]  # manhã e noite
    welcome: bool = False

    @field_validator("endpoint")
    @classmethod
    def known_service(cls, value: str) -> str:
        url = urlsplit(value)
        if url.scheme != "https" or url.netloc != url.hostname or not HOSTS.fullmatch(url.hostname or "") or not value.isascii():
            raise ValueError("serviço de push desconhecido")
        return value

    @field_validator("p256dh")
    @classmethod
    def point(cls, value: str) -> str:
        ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), unb64(value))
        return value

    @field_validator("auth")
    @classmethod
    def secret(cls, value: str) -> str:
        if len(unb64(value)) != 16:
            raise ValueError("segredo inválido")
        return value


# Quantos minutos se passaram do horário e a que dia do diário ele pertence. O dia do app vira às 3h.
MOMENT = """
  CROSS JOIN LATERAL (SELECT %(now)s::timestamptz AT TIME ZONE r.tz AS local) l
  CROSS JOIN LATERAL (SELECT mod(1440 + (extract(epoch FROM l.local::time)::int / 60) - (extract(epoch FROM t.at)::int / 60), 1440) AS late) m
  CROSS JOIN LATERAL (SELECT (l.local - make_interval(mins => m.late, hours => 3))::date AS day) d
"""


def save(conn, item: Reminder, user_id: str | None, now: datetime | None = None) -> bool:
    now = now or datetime.now(timezone.utc)
    known = conn.execute("SELECT 1 FROM reminders WHERE endpoint = %s", (item.endpoint,)).fetchone()
    if not known and conn.execute("SELECT count(*) FROM reminders").fetchone()[0] >= MAX_DEVICES:
        return False
    conn.execute(
        "INSERT INTO reminders (endpoint, user_id, p256dh, auth, tz, seen_at) VALUES (%s, %s, %s, %s, %s, %s) "
        "ON CONFLICT (endpoint) DO UPDATE SET user_id = EXCLUDED.user_id, p256dh = EXCLUDED.p256dh, "
        "auth = EXCLUDED.auth, tz = EXCLUDED.tz, seen_at = EXCLUDED.seen_at",
        (item.endpoint, user_id, item.p256dh, item.auth, item.tz, now),
    )
    for n, slot in enumerate(item.slots):
        if slot.at is None:
            conn.execute("DELETE FROM reminder_times WHERE endpoint = %s AND slot = %s", (item.endpoint, n))
            continue
        at = slot.at.replace(second=0, microsecond=0, tzinfo=None)
        changed = conn.execute(
            "INSERT INTO reminder_times AS t (endpoint, slot, at) VALUES (%s, %s, %s) "
            "ON CONFLICT (endpoint, slot) DO UPDATE SET at = EXCLUDED.at WHERE t.at <> EXCLUDED.at RETURNING 1",
            (item.endpoint, n, at),
        ).fetchone()
        if changed:
            # Um horário novo que acabou de passar só vale a partir de amanhã.
            conn.execute(
                f"UPDATE reminder_times SET sent = x.day FROM (SELECT CASE WHEN m.late < {LATE} THEN d.day END AS day "
                f"FROM reminder_times t JOIN reminders r USING (endpoint) {MOMENT} WHERE t.endpoint = %(e)s AND t.slot = %(n)s) x "
                "WHERE endpoint = %(e)s AND slot = %(n)s",
                {"now": now, "e": item.endpoint, "n": n},
            )
    # A rotina é a mesma em todos os aparelhos da conta: terminar em um silencia os outros.
    for n, slot in enumerate(item.slots):
        conn.execute(
            "UPDATE reminder_times SET counts = %s, day = %s, remaining = %s WHERE slot = %s AND "
            "(endpoint = %s OR endpoint IN (SELECT endpoint FROM reminders WHERE user_id = %s))",
            (slot.counts, item.day, slot.left, n, item.endpoint, user_id),
        )
    return True


def remove(conn, endpoint: str) -> None:
    conn.execute("DELETE FROM reminders WHERE endpoint = %s", (endpoint,))


def claim(conn, now: datetime | None = None) -> list[dict]:
    """Escolhe os avisos da vez e já os marca como enviados. Dois servidores ao mesmo tempo não repetem nenhum."""
    rows = conn.execute(
        f"""
        WITH due AS (
          SELECT t.endpoint, t.slot, d.day, m.late, r.p256dh, r.auth, c.total,
                 CASE WHEN t.day = d.day THEN t.remaining ELSE c.total END AS remaining
          FROM reminder_times t JOIN reminders r USING (endpoint) {MOMENT}
          CROSS JOIN LATERAL (SELECT t.counts[extract(isodow FROM d.day)::int] AS total) c
          WHERE m.late < {LATE} AND r.seen_at > %(now)s::timestamptz - interval '14 days'
            AND t.sent IS DISTINCT FROM d.day
            AND CASE WHEN t.day = d.day THEN t.remaining ELSE c.total END > 0
          FOR UPDATE OF t SKIP LOCKED
        )
        UPDATE reminder_times t SET sent = due.day FROM due
        WHERE t.endpoint = due.endpoint AND t.slot = due.slot
        RETURNING due.endpoint, due.slot, due.late, due.p256dh, due.auth, due.total, due.remaining
        """,
        {"now": now or datetime.now(timezone.utc)},
    ).fetchall()
    return [dict(zip(("endpoint", "slot", "late", "p256dh", "auth", "total", "left"), row)) for row in rows]


def text(slot: int, total: int, left: int) -> dict:
    body = "Falta 1 cuidado." if left < total and left == 1 else f"Faltam {left} cuidados." if left < total else "É só 1 cuidado." if left == 1 else f"São {left} cuidados."
    return {"title": f"Hora da rotina da {('manhã', 'noite')[slot]}", "body": body, "slot": slot}


def welcome(item: Reminder) -> dict:
    times = [slot.at.strftime("%H:%M") for slot in item.slots if slot.at]
    return {"title": "Lembretes ligados", "body": "O aviso chega assim, às " + " e às ".join(times) + "."}


def authorization(endpoint: str) -> str:
    url = urlsplit(endpoint)
    claims = {"aud": f"{url.scheme}://{url.netloc}", "exp": int(clock.time()) + 12 * 3600, "sub": SUBJECT}
    token = ".".join(b64(json.dumps(part, separators=(",", ":")).encode()) for part in ({"typ": "JWT", "alg": "ES256"}, claims))
    r, s = decode_dss_signature(KEY.sign(token.encode(), ec.ECDSA(hashes.SHA256())))
    return f"vapid t={token}.{b64(r.to_bytes(32) + s.to_bytes(32))}, k={PUBLIC_KEY}"


def send(target: dict, message: dict) -> int:
    """Entrega um aviso e devolve o código HTTP, ou 0 se não houve resposta."""
    body = http_ece.encrypt(
        json.dumps(message, ensure_ascii=False).encode(), private_key=ec.generate_private_key(ec.SECP256R1()),
        dh=unb64(target["p256dh"]), auth_secret=unb64(target["auth"]), version="aes128gcm",
    )
    headers = {
        "Authorization": authorization(target["endpoint"]), "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream", "TTL": str(LATE * 60), "Urgency": "high", "Topic": "rotina",
    }
    try:
        status = httpx.post(target["endpoint"], content=body, headers=headers, timeout=10).status_code
    except httpx.HTTPError as exc:
        log.warning("lembrete sem resposta: %s", type(exc).__name__)
        return 0
    if status >= 300 and status not in (404, 410):
        log.warning("lembrete recusado por %s: %s", urlsplit(target["endpoint"]).hostname, status)
    return status


def deliver(pool, now: datetime | None = None) -> int:
    with pool.connection() as conn:
        due = claim(conn, now)
    if not due:
        return 0
    with ThreadPoolExecutor(8) as workers:
        results = list(workers.map(lambda item: send(item, text(item["slot"], item["total"], item["left"])), due))
    with pool.connection() as conn:
        for item, status in zip(due, results):
            if status in (404, 410):  # a pessoa desligou o aviso ou removeu o app
                remove(conn, item["endpoint"])
            elif (status == 0 or status == 429 or status >= 500) and item["late"] < RETRY:
                conn.execute("UPDATE reminder_times SET sent = NULL WHERE endpoint = %s AND slot = %s", (item["endpoint"], item["slot"]))
    return sum(200 <= status < 300 for status in results)


def watch(pool, stop: threading.Event) -> None:
    cleaned = 0.0
    while not stop.wait(20):
        try:
            deliver(pool)
            if clock.monotonic() - cleaned > 3600:
                cleaned = clock.monotonic()
                with pool.connection() as conn:
                    conn.execute("DELETE FROM reminders WHERE seen_at < now() - interval '60 days'")
        except Exception as exc:  # o próximo ciclo tenta de novo
            log.warning("lembretes: %s", type(exc).__name__)
