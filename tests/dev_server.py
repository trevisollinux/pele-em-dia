"""Servidor local com login simulado, só para desenvolvimento e testes.

DATABASE_URL=postgresql://... python -m tests.dev_server
O usuário simulado vem do cookie `fake_user` ou é "ana".
"""
import os

os.environ.setdefault("PUBLIC_URL", "http://127.0.0.1:8090")
os.environ.setdefault("SECRET_KEY", "desenvolvimento-local")
os.environ.update(GOOGLE_CLIENT_ID="local", GOOGLE_CLIENT_SECRET="local")

import uvicorn  # noqa: E402

from server import app as server  # noqa: E402

server.authorize_url = lambda params: f"/__google?state={params['state']}"
server.google_profile = lambda code, verifier: {"sub": f"fake-{code}", "email": f"{code}@example.com", "given_name": code.title()}


@server.app.get("/__google")
def fake_google(request: server.Request, state: str):
    return server.RedirectResponse(f"/api/auth/callback?state={state}&code={request.cookies.get('fake_user', 'ana')}", 303)


# A rota precisa vir antes dos arquivos estáticos, montados em "/".
server.app.router.routes.insert(0, server.app.router.routes.pop())

if __name__ == "__main__":
    uvicorn.run(server.app, host="127.0.0.1", port=8090, log_level="warning")
