"""Servidor local com login simulado, só para desenvolvimento e testes.

DATABASE_URL=postgresql://... python -m tests.dev_server
O usuário simulado vem do cookie `fake_user` ou é "ana".
"""
import os
from datetime import datetime

os.environ.setdefault("PUBLIC_URL", "http://127.0.0.1:8090")
os.environ.setdefault("SECRET_KEY", "desenvolvimento-local")
os.environ.update(GOOGLE_CLIENT_ID="local", GOOGLE_CLIENT_SECRET="local")
os.environ.setdefault("VAPID_PRIVATE_KEY", "A" * 42 + "E")

import uvicorn  # noqa: E402

from server import app as server, reminders  # noqa: E402

server.authorize_url = lambda params: f"/__google?state={params['state']}"
server.google_profile = lambda code, verifier, redirect_uri: {"sub": f"fake-{code}", "email": f"{code}@example.com", "given_name": code.title()}


@server.app.get("/__google")
def fake_google(request: server.Request, state: str):
    return server.RedirectResponse(f"/api/auth/callback?state={state}&code={request.cookies.get('fake_user', 'ana')}", 303)


# Os lembretes não saem daqui: ficam em /__sent, e /__due manda os que vencem no momento informado.
sent = []
reminders.send = lambda target, message: sent.append({"endpoint": target["endpoint"], **message}) or 201


@server.app.get("/__sent")
def fake_sent():
    return sent


@server.app.get("/__due")
def fake_due(now: datetime):
    return reminders.deliver(server.pool, now)


# As rotas precisam vir antes dos arquivos estáticos, montados em "/".
routes = server.app.router.routes
routes[:] = [r for r in routes if r.path.startswith("/__")] + [r for r in routes if not r.path.startswith("/__")]

if __name__ == "__main__":
    uvicorn.run(server.app, host="127.0.0.1", port=8090, log_level="warning")
