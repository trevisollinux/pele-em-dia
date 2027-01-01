"""Pele em Dia: entrega o site e guarda o diário de quem entra com o Google."""
import base64
import hashlib
import json
import logging
import os
import secrets
import threading
from contextlib import asynccontextmanager
from html import escape
from pathlib import Path
from urllib.parse import urlencode, urlsplit

import httpx
from fastapi import BackgroundTasks, Depends, FastAPI, HTTPException, Request
from fastapi.responses import HTMLResponse, JSONResponse, RedirectResponse, Response
from fastapi.staticfiles import StaticFiles
from psycopg import DataError
from psycopg.types.json import Jsonb
from psycopg_pool import ConnectionPool
from pydantic import ValidationError
from starlette.middleware.sessions import SessionMiddleware

from server import moves, photos, reminders

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
PUBLIC_URL = os.environ["PUBLIC_URL"].rstrip("/")
# Endereço anterior, que continua no ar enquanto as pessoas mudam para o PUBLIC_URL.
OLD_URL = os.getenv("OLD_URL", "").rstrip("/")
ADDRESSES = {urlsplit(url).netloc: url for url in (OLD_URL, PUBLIC_URL) if url}
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "")
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET", "")
CONTACT_EMAIL = os.getenv("CONTACT_EMAIL", "").strip()
AMAZON_TAG = os.getenv("AMAZON_TAG", "").strip()
VERSION = os.getenv("APP_VERSION", "local")
# Mude a versão quando a política de privacidade passar a pedir um novo consentimento.
CONSENT_VERSION = "2026-12"
MAX_BODY = 2 * 1024 * 1024
HTTPS = PUBLIC_URL.startswith("https://")
CSP = (
    "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; "
    "object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
)

log = logging.getLogger("uvicorn.error")
pool = ConnectionPool(os.environ["DATABASE_URL"], min_size=1, max_size=5, open=False)


@asynccontextmanager
async def lifespan(_app):
    pool.open(wait=True, timeout=30)
    with pool.connection() as conn:
        conn.execute((ROOT / "server" / "schema.sql").read_text())
    stop = threading.Event()
    # Deixa o leitor de rótulos pronto antes da primeira foto.
    threading.Thread(target=photos.load, daemon=True).start()
    if reminders.KEY:
        threading.Thread(target=reminders.watch, args=(pool, stop), daemon=True).start()
    yield
    stop.set()
    pool.close()


app = FastAPI(title="Pele em Dia", lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None)


def address(request: Request) -> str:
    """O endereço por onde a pessoa entrou. Só valem os configurados: outro Host cai no principal."""
    return ADDRESSES.get(request.headers.get("host", "").lower(), PUBLIC_URL)


@app.middleware("http")
async def protect(request: Request, call_next):
    # Outros subdomínios contam como "mesmo site" para o SameSite, então a origem é conferida aqui.
    if request.method not in ("GET", "HEAD", "OPTIONS") and request.headers.get("origin") != address(request):
        return JSONResponse({"detail": "origem inválida"}, 403)
    response = await call_next(request)
    response.headers["Content-Security-Policy"] = CSP
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    path = request.url.path
    response.headers["Cache-Control"] = (
        "no-store" if path.startswith("/api/")
        else "public, max-age=604800" if response.status_code == 200 and path.endswith((".woff2", ".png", ".webp", ".jpg"))
        else "no-cache"
    )
    return response


app.add_middleware(
    SessionMiddleware,
    secret_key=os.environ["SECRET_KEY"],
    # O prefixo __Host- impede que outro subdomínio defina este cookie.
    session_cookie="__Host-pele" if HTTPS else "pele",
    max_age=90 * 24 * 3600,
    same_site="lax",
    https_only=HTTPS,
)


def current_user(request: Request) -> dict | None:
    uid = request.session.get("uid")
    if not uid:
        return None
    with pool.connection() as conn:
        row = conn.execute("SELECT id, name, email FROM users WHERE id = %s", (uid,)).fetchone()
    return {"id": str(row[0]), "name": row[1], "email": row[2]} if row else None


def require_user(user: dict | None = Depends(current_user)) -> dict:
    if not user:
        raise HTTPException(401, "entre na sua conta")
    return user


async def limited_body(request: Request) -> bytes:
    body = bytearray()
    async for chunk in request.stream():
        body += chunk
        if len(body) > MAX_BODY:
            raise HTTPException(413, "grande demais")
    return bytes(body)


# ─── login ───
def authorize_url(params: dict) -> str:
    return "https://accounts.google.com/o/oauth2/v2/auth?" + urlencode(params)


def google_profile(code: str, verifier: str, redirect_uri: str) -> dict:
    with httpx.Client(timeout=12) as client:
        token = client.post("https://oauth2.googleapis.com/token", data={
            "code": code,
            "code_verifier": verifier,
            "client_id": GOOGLE_CLIENT_ID,
            "client_secret": GOOGLE_CLIENT_SECRET,
            "redirect_uri": redirect_uri,
            "grant_type": "authorization_code",
        }).raise_for_status().json()
        return client.get(
            "https://openidconnect.googleapis.com/v1/userinfo",
            headers={"Authorization": f"Bearer {token['access_token']}"},
        ).raise_for_status().json()


def return_to(request: Request) -> str:
    # O Google exige o mesmo retorno nas duas etapas, e cada endereço tem o seu cadastrado.
    return f"{address(request)}/api/auth/callback"


def back(result: str) -> RedirectResponse:
    return RedirectResponse(f"/?conta={result}", 303)


@app.get("/api/me")
def me(request: Request, user: dict | None = Depends(current_user)):
    moved = address(request) != PUBLIC_URL
    return {"moved": PUBLIC_URL if moved else "", "old": "" if moved else OLD_URL, "user": user, "login": bool(GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET), "amazon": AMAZON_TAG, "push": reminders.PUBLIC_KEY, "photo": True}


@app.get("/api/auth/google")
def login(request: Request, consent: bool = False):
    if not (GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET):
        return back("erro")
    state, verifier = secrets.token_urlsafe(24), secrets.token_urlsafe(48)
    request.session["oauth"] = {"state": state, "verifier": verifier, "consent": consent}
    challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).rstrip(b"=").decode()
    return RedirectResponse(authorize_url({
        "client_id": GOOGLE_CLIENT_ID,
        "redirect_uri": return_to(request),
        "response_type": "code",
        "scope": "openid email profile",
        "state": state,
        "code_challenge": challenge,
        "code_challenge_method": "S256",
        "prompt": "select_account",
    }), 303)


@app.get("/api/auth/callback")
def callback(request: Request, code: str = "", state: str = "", error: str = ""):
    pending = request.session.pop("oauth", None)
    if error == "access_denied":
        return back("cancelado")
    if error or not code or not pending or not secrets.compare_digest(state.encode(), pending["state"].encode()):
        return back("erro")
    try:
        profile = google_profile(code, pending["verifier"], return_to(request))
        sub = profile["sub"]
    except (httpx.HTTPError, KeyError, ValueError) as exc:
        log.warning("login google falhou: %s", type(exc).__name__)
        return back("erro")
    email, name = profile.get("email") or "", profile.get("given_name") or profile.get("name") or ""
    with pool.connection() as conn:
        row = conn.execute(
            "UPDATE users SET email = %s, name = %s WHERE google_sub = %s RETURNING id", (email, name, sub)
        ).fetchone()
        if not row:
            if not pending["consent"]:
                return back("consentimento")
            row = conn.execute(
                "INSERT INTO users (google_sub, email, name, consent_version) VALUES (%s, %s, %s, %s) "
                "ON CONFLICT (google_sub) DO UPDATE SET email = EXCLUDED.email RETURNING id",
                (sub, email, name, CONSENT_VERSION),
            ).fetchone()
    request.session["uid"] = str(row[0])
    return back("ok")


@app.post("/api/logout", status_code=204)
def logout(request: Request):
    request.session.clear()


@app.delete("/api/account", status_code=204)
def delete_account(request: Request, user: dict = Depends(require_user)):
    with pool.connection() as conn:
        conn.execute("DELETE FROM users WHERE id = %s", (user["id"],))
    request.session.clear()


# ─── diário ───
def stored(conn, uid: str) -> dict:
    row = conn.execute("SELECT version, data FROM diaries WHERE user_id = %s", (uid,)).fetchone()
    return {"version": row[0], "data": row[1]} if row else {"version": 0, "data": None}


def valid(data) -> bool:
    return (
        isinstance(data, dict)
        and all(isinstance(data.get(k), dict) for k in ("checks", "done", "diary"))
        and isinstance(data.get("products"), list)
        and isinstance(data.get("plan"), list)
        and len(data["plan"]) == 2
        and all(isinstance(period, list) for period in data["plan"])
    )


@app.get("/api/diary")
def read_diary(user: dict = Depends(require_user)):
    with pool.connection() as conn:
        return stored(conn, user["id"])


@app.put("/api/diary")
def write_diary(user: dict = Depends(require_user), body: bytes = Depends(limited_body)):
    """Grava só se `base` ainda for a versão atual. Se não for, devolve a atual com 409 para o app juntar."""
    try:
        payload = json.loads(body)
        base, data = payload["base"], payload["data"]
    except (ValueError, KeyError, TypeError):
        raise HTTPException(422, "diário inválido")
    if type(base) is not int or not valid(data) or "\\u0000" in body.decode("utf-8", "replace"):
        raise HTTPException(422, "diário inválido")
    with pool.connection() as conn:
        if base == 0:
            row = conn.execute(
                "INSERT INTO diaries (user_id, data) VALUES (%s, %s) ON CONFLICT DO NOTHING RETURNING version",
                (user["id"], Jsonb(data)),
            ).fetchone()
        else:
            row = conn.execute(
                "UPDATE diaries SET data = %s, version = version + 1, updated_at = now() "
                "WHERE user_id = %s AND version = %s RETURNING version",
                (Jsonb(data), user["id"], base),
            ).fetchone()
        if not row:
            return JSONResponse(stored(conn, user["id"]), 409)
    return {"version": row[0]}


# ─── lembretes ───
@app.put("/api/reminders", status_code=204)
def save_reminder(tasks: BackgroundTasks, user: dict | None = Depends(current_user), body: bytes = Depends(limited_body)):
    if not reminders.KEY:
        raise HTTPException(404, "lembretes desligados")
    try:
        item = reminders.Reminder.model_validate_json(body)
        with pool.connection() as conn:
            if not reminders.save(conn, item, user and user["id"]):
                raise HTTPException(503, "sem espaço para mais lembretes")
    except (ValidationError, DataError):  # inclui fuso que o banco não conhece
        raise HTTPException(422, "lembrete inválido")
    if item.welcome and any(slot.at for slot in item.slots):
        tasks.add_task(reminders.send, item.model_dump(include={"endpoint", "p256dh", "auth"}), reminders.welcome(item))


@app.delete("/api/reminders", status_code=204)
def delete_reminder(body: bytes = Depends(limited_body)):
    try:
        endpoint = json.loads(body)["endpoint"]
    except (ValueError, KeyError, TypeError):
        raise HTTPException(422, "lembrete inválido")
    with pool.connection() as conn:
        reminders.remove(conn, str(endpoint).replace("\0", ""))


# ─── mudança de endereço ───
@app.post("/api/move")
def leave_move(body: bytes = Depends(limited_body)):
    """Guarda por alguns minutos o diário cifrado de quem está mudando de endereço. A chave não vem junto."""
    if not OLD_URL:
        raise HTTPException(404, "sem mudança em andamento")
    if not (key := moves.leave(body)):
        raise HTTPException(503, "muitas mudanças ao mesmo tempo")
    return {"id": key}


@app.post("/api/move/{key}")
def take_move(key: str):
    """Entrega o pacote uma única vez."""
    if (body := moves.take(key)) is None:
        raise HTTPException(404, "pacote não encontrado")
    return Response(body, media_type="application/octet-stream")


# ─── foto ───
@app.post("/api/photo")
def read_photo(request: Request, user: dict | None = Depends(current_user), body: bytes = Depends(limited_body)):
    """Devolve o texto do rótulo. O app procura o produto no catálogo. Funciona com ou sem conta."""
    if not body.startswith(b"\xff\xd8\xff"):
        raise HTTPException(422, "foto inválida")
    # O Caddy escreve o endereço de quem acessa no fim deste cabeçalho.
    address = request.headers.get("x-forwarded-for", "").split(",")[-1].strip() or request.client.host
    if not photos.take(user["id"] if user else address):
        raise HTTPException(429, "limite de fotos do dia")
    try:
        found = photos.read(body)
    except photos.Busy:
        raise HTTPException(503, "muitas fotos ao mesmo tempo")
    if found is None:
        raise HTTPException(422, "foto inválida")
    return found


# ─── operação e páginas ───
@app.get("/healthz")
def healthz():
    # O publicar.yml compara a versão para saber se a nova já está no ar.
    return {"ok": True, "version": VERSION}


@app.get("/readyz")
def readyz():
    try:
        with pool.connection(timeout=3) as conn:
            conn.execute("SELECT 1")
    except Exception:
        return JSONResponse({"ok": False}, 503)
    return {"ok": True}


@app.get("/privacidade")
def privacy():
    contact = (
        f'<a href="mailto:{escape(CONTACT_EMAIL)}">{escape(CONTACT_EMAIL)}</a>' if CONTACT_EMAIL
        else '<a href="https://github.com/trevisollinux/pele-em-dia/issues">página do projeto no GitHub</a> (sem incluir dados pessoais, pois ela é pública)'
    )
    return HTMLResponse((ROOT / "server" / "privacidade.html").read_text("utf-8").replace("{{contato}}", contact))


app.mount("/", StaticFiles(directory=PUBLIC, html=True))
