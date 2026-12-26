"""Lembretes: quem recebe, quando, e se o aviso cifrado abre com as chaves do aparelho."""
import json
from datetime import datetime, timedelta, timezone

import http_ece
import pytest
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.asymmetric.utils import encode_dss_signature

from server import app as server, reminders
from tests.test_api import URL, login, visitor

KEY = ec.derive_private_key(12345, ec.SECP256R1())
PHONE = ec.derive_private_key(67890, ec.SECP256R1())
SECRET = b"0123456789abcdef"
DAY = "2026-12-25"  # sexta-feira


@pytest.fixture(autouse=True)
def turned_on(monkeypatch, running):
    monkeypatch.setattr(reminders, "KEY", KEY)
    monkeypatch.setattr(reminders, "PUBLIC_KEY", reminders.b64(reminders.raw_public(KEY)))
    with server.pool.connection() as conn:
        conn.execute("TRUNCATE reminders CASCADE")


def item(name="a", morning="08:00", night="21:00", left=(3, 2), counts=None, day=DAY, tz="America/Sao_Paulo", **extra):
    counts = counts or ([3] * 7, [2] * 7)
    return {
        "endpoint": f"https://fcm.googleapis.com/fcm/send/{name}", "p256dh": reminders.b64(reminders.raw_public(PHONE)),
        "auth": reminders.b64(SECRET), "tz": tz, "day": day,
        "slots": [{"at": at, "counts": c, "left": n} for at, c, n in zip((morning, night), counts, left)], **extra,
    }


def local(text):
    """Horário de Brasília em UTC."""
    return datetime.fromisoformat(text + "-03:00").astimezone(timezone.utc)


def put(data, now="2026-12-25T06:00", user=None):
    with server.pool.connection() as conn:
        return reminders.save(conn, reminders.Reminder.model_validate(data), user, local(now))


def due(now):
    with server.pool.connection() as conn:
        return [(row["endpoint"][-1], row["slot"], row["left"]) for row in reminders.claim(conn, local(now))]


def test_avisa_uma_vez_no_horario():
    put(item())
    assert due("2026-12-25T07:59") == []
    assert due("2026-12-25T08:00") == [("a", 0, 3)]
    assert due("2026-12-25T08:01") == []
    assert due("2026-12-25T21:10") == [("a", 1, 2)]
    assert due("2026-12-26T08:00") == [("a", 0, 3)]


def test_rotina_feita_ou_vazia_nao_avisa():
    put(item(left=(0, 1)))
    assert due("2026-12-25T08:00") == []
    assert due("2026-12-25T21:00") == [("a", 1, 1)]
    # No dia seguinte, o que valia ontem não vale mais.
    assert due("2026-12-26T08:00") == [("a", 0, 3)]
    put(item("b", counts=([3, 3, 3, 3, 3, 0, 3], [2] * 7)))
    assert ("b", 0, 3) not in due("2026-12-26T08:05")


def test_atrasado_demais_nao_chega():
    put(item())
    assert due("2026-12-25T08:29") == [("a", 0, 3)]
    assert due("2026-12-25T21:30") == []


def test_madrugada_pertence_ao_dia_anterior():
    put(item(night="00:30", morning=None, left=(3, 0)))
    assert due("2026-12-26T00:30") == []  # a noite de sexta já estava feita
    assert due("2026-12-27T00:30") == [("a", 1, 2)]
    put(item("b", night="02:55", morning=None), now="2026-12-25T20:00")
    assert due("2026-12-26T02:56") == [("b", 1, 2)]
    assert due("2026-12-26T03:05") == []


def test_horario_novo_que_acabou_de_passar_vale_amanha():
    put(item(night="21:00"), now="2026-12-25T21:02")
    assert due("2026-12-25T21:03") == []
    assert due("2026-12-26T21:00") == [("a", 1, 2)]
    # Mudar para mais tarde, depois do aviso, avisa de novo no horário novo.
    put(item(night="22:00"), now="2026-12-26T21:20")
    assert due("2026-12-26T22:00") == [("a", 1, 2)]
    # Abrir o app sem mudar o horário não repete o aviso.
    put(item(night="22:00"), now="2026-12-26T22:01")
    assert due("2026-12-26T22:02") == []


def test_fuso_do_aparelho():
    put(item(tz="Europe/Lisbon"))
    assert due("2026-12-25T05:00") == [("a", 0, 3)]


def test_para_depois_de_14_dias_sem_abrir():
    put(item())
    assert due("2027-01-07T08:00") == [("a", 0, 3)]
    assert due("2027-01-08T08:00") == []
    put(item(day="2027-01-08"), now="2027-01-08T12:00")
    assert due("2027-01-08T21:00") == [("a", 1, 2)]


def test_desligar_um_turno():
    put(item())
    put(item(morning=None))
    assert due("2026-12-25T08:00") == []
    assert due("2026-12-25T21:00") == [("a", 1, 2)]


def test_dois_servidores_nao_repetem():
    put(item())
    with server.pool.connection() as one, server.pool.connection() as two:
        assert len(reminders.claim(one, local("2026-12-25T08:00"))) == 1
        assert reminders.claim(two, local("2026-12-25T08:00")) == []


def test_conta_silencia_os_outros_aparelhos_e_apaga_tudo(monkeypatch):
    phone, tablet = visitor(), visitor()
    login(phone, "gabi", monkey=monkeypatch)
    login(tablet, "gabi", monkey=monkeypatch)
    assert phone.put("/api/reminders", json=item("p")).status_code == 204
    assert tablet.put("/api/reminders", json=item("t", left=(0, 2))).status_code == 204
    assert due("2026-12-25T08:00") == []
    assert sorted(due("2026-12-25T21:00")) == [("p", 1, 2), ("t", 1, 2)]
    phone.delete("/api/account")
    with server.pool.connection() as conn:
        assert conn.execute("SELECT count(*) FROM reminder_times").fetchone()[0] == 0


def test_sem_conta_liga_e_desliga():
    client = visitor()
    assert client.get("/api/me").json()["push"] == reminders.PUBLIC_KEY
    assert client.put("/api/reminders", json=item()).status_code == 204
    assert client.request("DELETE", "/api/reminders", json={"endpoint": item()["endpoint"]}).status_code == 204
    assert due("2026-12-25T08:00") == []


@pytest.mark.parametrize("change", [
    {"endpoint": "https://example.com/x"}, {"endpoint": "http://fcm.googleapis.com/x"}, {"endpoint": "https://fcm.googleapis.com:8443/x"},
    {"endpoint": "https://fcm.googleapis.com@10.0.0.1/x"}, {"endpoint": "https://push.apple.com.example.com/x"}, {"endpoint": "https://10.43.0.1/x"},
    {"p256dh": "AAAA"}, {"p256dh": "é"}, {"auth": "AAAA"}, {"tz": "Marte/Base"}, {"tz": "'; --"}, {"slots": []}, {"day": "ontem"},
])
def test_recusa_dados_invalidos(change):
    assert visitor().put("/api/reminders", json={**item(), **change}).status_code == 422
    with server.pool.connection() as conn:
        assert conn.execute("SELECT count(*) FROM reminders").fetchone()[0] == 0


def test_outra_origem_e_corpo_invalido():
    client = visitor()
    assert client.put("/api/reminders", json=item(), headers={"origin": "https://lombada.app"}).status_code == 403
    assert client.put("/api/reminders", content=b"x").status_code == 422
    assert client.request("DELETE", "/api/reminders", content=b"[]").status_code == 422


def test_desligado_sem_chave(monkeypatch):
    monkeypatch.setattr(reminders, "KEY", None)
    monkeypatch.setattr(reminders, "PUBLIC_KEY", "")
    assert visitor().get("/api/me").json()["push"] == ""
    assert visitor().put("/api/reminders", json=item()).status_code == 404


def test_aviso_cifrado_e_assinado(monkeypatch):
    sent = []

    class Reply:
        status_code = 201

    monkeypatch.setattr(reminders.httpx, "post", lambda url, **kw: sent.append((url, kw)) or Reply())
    assert visitor().put("/api/reminders", json=item(welcome=True)).status_code == 204
    url, kw = sent[0]
    message = json.loads(http_ece.decrypt(kw["content"], private_key=PHONE, auth_secret=SECRET, version="aes128gcm"))
    assert message == {"title": "Lembretes ligados", "body": "O aviso chega assim, às 08:00 e às 21:00."}
    token, key = kw["headers"]["Authorization"].removeprefix("vapid t=").split(", k=")
    head, claims, signature = token.split(".")
    raw = reminders.unb64(signature)
    public = ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), reminders.unb64(key))
    public.verify(encode_dss_signature(int.from_bytes(raw[:32]), int.from_bytes(raw[32:])), f"{head}.{claims}".encode(), ec.ECDSA(hashes.SHA256()))
    claims = json.loads(reminders.unb64(claims))
    assert claims["aud"] == "https://fcm.googleapis.com" and claims["sub"] == URL
    assert claims["exp"] < datetime.now(timezone.utc).timestamp() + 24 * 3600


@pytest.mark.parametrize("status, left, again", [(201, 1, False), (410, 0, False), (404, 0, False), (503, 1, True), (0, 1, True), (400, 1, False)])
def test_resposta_do_servico(monkeypatch, status, left, again):
    put(item())
    monkeypatch.setattr(reminders, "send", lambda target, message: status)
    now = local("2026-12-25T08:00")
    assert reminders.deliver(server.pool, now) == (status == 201)
    with server.pool.connection() as conn:
        assert conn.execute("SELECT count(*) FROM reminders").fetchone()[0] == left
        assert bool(reminders.claim(conn, now + timedelta(seconds=20))) == again


def test_textos():
    assert reminders.text(1, 2, 2) == {"title": "Hora da rotina da noite", "body": "São 2 cuidados.", "slot": 1}
    assert [reminders.text(0, t, n)["body"] for t, n in ((1, 1), (3, 1), (3, 2))] == ["É só 1 cuidado.", "Falta 1 cuidado.", "Faltam 2 cuidados."]
