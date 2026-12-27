import anthropic
import pytest

from server import app as server, photos
from tests.test_api import login, visitor

JPEG = b"\xff\xd8\xff\xe0" + b"0" * 50
FOUND = [{"brand": "Sallve", "name": "Limpador Facial", "step": 0, "box": [1, 2, 3, 4]}]


@pytest.fixture
def reader(monkeypatch):
    """Liga a leitura com uma resposta pronta, sem sair desta máquina."""
    seen = []
    monkeypatch.setattr(photos, "ON", True)
    monkeypatch.setattr(photos, "read", lambda photo: seen.append(photo) or FOUND)
    photos.used.clear()
    yield seen
    photos.used.clear()


def send(client, body=JPEG, **headers):
    return client.post("/api/photo", content=body, headers=headers)


def test_desligada_sem_chave():
    client = visitor()
    assert client.get("/api/me").json()["photo"] is False
    assert send(client).status_code == 404


def test_le_com_e_sem_conta(reader, monkeypatch):
    client = visitor()
    assert client.get("/api/me").json()["photo"] is True
    assert send(client).json() == {"products": FOUND}
    login(client, "fotografa", monkey=monkeypatch)
    assert send(client).json() == {"products": FOUND}
    assert reader == [JPEG, JPEG]


def test_recusa_o_que_nao_e_foto(reader):
    client = visitor()
    assert send(client, b"GIF89a").status_code == 422
    assert send(client, JPEG + b"0" * server.MAX_BODY).status_code == 413
    assert send(client, origin="https://outro.site").status_code == 403
    assert not reader


def test_cota_por_pessoa(reader, monkeypatch):
    monkeypatch.setattr(photos, "EACH", 2)
    client = visitor()
    # Só o último endereço é escrito pelo Caddy; o começo do cabeçalho pode ser forjado.
    codes = [send(client, **{"x-forwarded-for": f"{n}.1.1.1, 9.9.9.9"}).status_code for n in range(3)]
    assert codes == [200, 200, 429]
    assert send(client, **{"x-forwarded-for": "8.8.8.8"}).status_code == 200


def test_teto_do_dia_e_recomeco(reader, monkeypatch):
    monkeypatch.setattr(photos, "TOTAL", 1)
    client = visitor()
    assert send(client, **{"x-forwarded-for": "1.1.1.1"}).status_code == 200
    assert send(client, **{"x-forwarded-for": "2.2.2.2"}).status_code == 429
    monkeypatch.setattr(photos, "used_on", photos.date.min)
    assert send(client, **{"x-forwarded-for": "2.2.2.2"}).status_code == 200


def test_falha_da_leitura_nao_derruba(reader, monkeypatch):
    def fail(_photo):
        raise anthropic.APIConnectionError(request=None)
    monkeypatch.setattr(photos, "read", fail)
    assert send(visitor()).status_code == 502
    monkeypatch.setattr(photos, "read", lambda _photo: None)
    assert send(visitor()).status_code == 502


class Reply:
    def __init__(self, stop, *items):
        self.stop_reason, self.parsed_output = stop, photos.Shelf(products=items)


def item(name, kind="shampoo"):
    return photos.Item(brand=" Skala ", name=name, kind=kind, left=1, top=2, right=3, bottom=4)


def test_resposta_do_modelo(monkeypatch):
    replies, asked = [Reply("end_turn", item(" Babosa "), item("  ")), Reply("max_tokens", item("x"))], []

    class Messages:
        def parse(self, **request):
            asked.append(request)
            return replies.pop(0)

    monkeypatch.setattr(photos, "client", type("Fake", (), {"messages": Messages()})())
    assert photos.read(JPEG) == [{"brand": "Skala", "name": "Babosa", "step": 11, "box": [1, 2, 3, 4]}]
    assert photos.read(JPEG) is None
    assert asked[0]["messages"][0]["content"][0]["source"]["media_type"] == "image/jpeg"
