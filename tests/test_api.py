import os

from fastapi.testclient import TestClient

from server import app as server

URL = os.environ["PUBLIC_URL"]
DATA = {"profile": None, "checks": {}, "done": {}, "diary": {}, "products": [], "plan": [[], []]}


def visitor():
    client = TestClient(server.app, base_url=URL, headers={"origin": URL}, follow_redirects=False)
    return client


def login(client, sub, consent=True, monkey=None):
    monkey.setattr(server, "google_profile", lambda code, verifier, redirect_uri: {"sub": sub, "email": f"{sub}@x.com", "given_name": sub})
    step = client.get("/api/auth/google", params={"consent": consent})
    state = step.headers["location"].split("state=")[1].split("&")[0]
    return client.get("/api/auth/callback", params={"state": state, "code": "c"}).headers["location"]


def test_anonimo_nao_acessa_diario():
    client = visitor()
    assert client.get("/api/me").json()["user"] is None
    assert client.get("/api/diary").status_code == 401
    assert client.put("/api/diary", json={"base": 0, "data": DATA}).status_code == 401
    assert client.delete("/api/account").status_code == 401


def test_conta_nova_exige_consentimento(monkeypatch):
    client = visitor()
    assert login(client, "sem-consentimento", False, monkeypatch) == "/?conta=consentimento"
    assert client.get("/api/me").json()["user"] is None
    assert login(client, "sem-consentimento", True, monkeypatch) == "/?conta=ok"
    # Quem já consentiu entra de novo sem repetir a etapa.
    assert login(visitor(), "sem-consentimento", False, monkeypatch) == "/?conta=ok"


def test_state_invalido_ou_reusado(monkeypatch):
    client = visitor()
    client.get("/api/auth/google", params={"consent": True})
    assert client.get("/api/auth/callback", params={"state": "outro", "code": "c"}).headers["location"] == "/?conta=erro"
    assert client.get("/api/auth/callback", params={"state": "é", "code": "c"}).headers["location"] == "/?conta=erro"
    assert client.get("/api/me").json()["user"] is None


def test_versoes_e_conflito(monkeypatch):
    client = visitor()
    login(client, "bia", monkey=monkeypatch)
    assert client.get("/api/diary").json() == {"version": 0, "data": None}
    assert client.put("/api/diary", json={"base": 0, "data": DATA}).json() == {"version": 1}
    newer = {**DATA, "diary": {"2026-12-22": {"feel": "Hidratada", "text": "ok"}}}
    assert client.put("/api/diary", json={"base": 1, "data": newer}).json() == {"version": 2}
    for base in (0, 1):
        stale = client.put("/api/diary", json={"base": base, "data": DATA})
        assert stale.status_code == 409 and stale.json() == {"version": 2, "data": newer}


def test_usuarios_isolados_e_exclusao(monkeypatch):
    one, two = visitor(), visitor()
    login(one, "caio", monkey=monkeypatch)
    login(two, "duda", monkey=monkeypatch)
    one.put("/api/diary", json={"base": 0, "data": DATA})
    assert two.get("/api/diary").json()["data"] is None
    copied = dict(one.cookies)
    assert one.delete("/api/account").status_code == 204
    ghost = visitor()
    ghost.cookies.update(copied)
    assert ghost.get("/api/diary").status_code == 401
    with server.pool.connection() as conn:
        assert conn.execute("SELECT count(*) FROM diaries d LEFT JOIN users u ON u.id = d.user_id WHERE u.id IS NULL OR u.google_sub = 'caio'").fetchone()[0] == 0
    assert two.get("/api/me").json()["user"]["name"] == "duda"


def test_entradas_ruins(monkeypatch):
    client = visitor()
    login(client, "eva", monkey=monkeypatch)
    for bad in ({}, [], {"base": 0}, {"base": "0", "data": DATA}, {"base": True, "data": DATA}, {"base": 0, "data": {**DATA, "plan": [[]]}},
                {"base": 0, "data": {**DATA, "profile": "\x00"}}):
        assert client.put("/api/diary", json=bad).status_code == 422, bad
    assert client.put("/api/diary", content=b"{" + b" " * (server.MAX_BODY + 1)).status_code == 413


def test_origem_cookie_e_cabecalhos(monkeypatch):
    client = visitor()
    login(client, "fabi", monkey=monkeypatch)
    for origin in ("https://lombada.app", "null", ""):
        assert client.post("/api/logout", headers={"origin": origin}).status_code == 403
    cookie = client.get("/api/auth/google").headers["set-cookie"].lower()
    assert cookie.startswith("__host-pele=") and "secure" in cookie and "httponly" in cookie and "samesite=lax" in cookie and "domain" not in cookie
    assert client.get("/api/me").headers["cache-control"] == "no-store"
    home = client.get("/")
    assert home.status_code == 200 and "default-src 'self'" in home.headers["content-security-policy"]
    assert client.get("/privacidade").status_code == 200 and "{{" not in client.get("/privacidade").text
    assert client.get("/server/app.py").status_code == 404
    assert client.post("/api/logout").status_code == 204
    assert client.get("/api/me").json()["user"] is None


def test_endereco_antigo(monkeypatch):
    """Durante a mudança, cada endereço tem o seu login, e um não grava pelo outro."""
    old = TestClient(server.app, base_url=server.OLD_URL, headers={"origin": server.OLD_URL}, follow_redirects=False)
    new = visitor()
    assert old.get("/api/me").json()["moved"] == URL and new.get("/api/me").json()["moved"] == ""
    assert new.get("/api/me").json()["old"] == server.OLD_URL
    for client, url in ((old, server.OLD_URL), (new, URL)):
        seen = []
        monkeypatch.setattr(server, "authorize_url", lambda params: seen.append(params["redirect_uri"]) or f"/?state={params['state']}")
        monkeypatch.setattr(server, "google_profile", lambda code, verifier, redirect_uri: seen.append(redirect_uri) or {"sub": "gabi", "given_name": "gabi"})
        state = client.get("/api/auth/google", params={"consent": True}).headers["location"].split("state=")[1]
        assert client.get("/api/auth/callback", params={"state": state, "code": "c"}).headers["location"] == "/?conta=ok"
        assert seen == [f"{url}/api/auth/callback"] * 2
        assert client.get("/api/me").json()["user"]["name"] == "gabi"
    assert new.post("/api/logout", headers={"origin": server.OLD_URL}).status_code == 403
    assert old.post("/api/logout", headers={"origin": URL}).status_code == 403
    # Um Host desconhecido não escolhe para onde o Google devolve a pessoa.
    assert new.post("/api/logout", headers={"host": "outro.test", "origin": "https://outro.test"}).status_code == 403


def test_pacote_da_mudanca(monkeypatch):
    client = visitor()
    monkeypatch.setattr(server.moves, "_boxes", {})
    key = client.post("/api/move", content=b"cifrado").json()["id"]
    assert client.post("/api/move/" + key, headers={"origin": "https://outro.test"}).status_code == 403
    assert client.post("/api/move/" + key).content == b"cifrado"
    assert client.post("/api/move/" + key).status_code == 404
    late = client.post("/api/move", content=b"x").json()["id"]
    now = server.moves.time.monotonic()
    monkeypatch.setattr(server.moves.time, "monotonic", lambda: now + 11 * 60)
    assert client.post("/api/move/" + late).status_code == 404
    for _ in range(server.moves.LIMIT):
        assert client.post("/api/move", content=b"x").status_code == 200
    assert client.post("/api/move", content=b"x").status_code == 503
    assert client.post("/api/move", content=b" " * (server.MAX_BODY + 1)).status_code == 413
    monkeypatch.setattr(server, "OLD_URL", "")
    assert client.post("/api/move", content=b"x").status_code == 404


def test_healthz_informa_a_versao():
    assert visitor().get("/healthz").json() == {"ok": True, "version": server.VERSION}
