import io

import pytest
from PIL import Image, ImageDraw, ImageFont

from server import app as server, photos
from tests.test_api import login, visitor

JPEG = b"\xff\xd8\xff\xe0" + b"0" * 50
FOUND = {"turn": 0, "lines": [{"text": "Limpador Facial", "box": [1, 2, 3, 4]}]}


@pytest.fixture
def reader(monkeypatch):
    """Troca a leitura por uma resposta pronta."""
    seen = []
    monkeypatch.setattr(photos, "read", lambda photo: seen.append(photo) or FOUND)
    photos.used.clear()
    yield seen
    photos.used.clear()


def send(client, body=JPEG, **headers):
    return client.post("/api/photo", content=body, headers=headers)


def test_le_com_e_sem_conta(reader, monkeypatch):
    client = visitor()
    assert client.get("/api/me").json()["photo"] is True
    assert send(client).json() == FOUND
    login(client, "fotografa", monkey=monkeypatch)
    assert send(client).json() == FOUND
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


def test_foto_que_nao_abre_e_fila_cheia(reader, monkeypatch):
    monkeypatch.setattr(photos, "read", lambda _photo: None)
    assert send(visitor()).status_code == 422
    def full(_photo):
        raise photos.Busy
    monkeypatch.setattr(photos, "read", full)
    assert send(visitor()).status_code == 503


def jpeg(size, text=""):
    image, out = Image.new("RGB", size, "white"), io.BytesIO()
    if text:
        ImageDraw.Draw(image).text((60, 80), text, "black", ImageFont.load_default(64))
    image.save(out, "JPEG")
    return out.getvalue()


def test_le_um_rotulo_de_verdade():
    found = photos.read(jpeg((900, 600), "Limpador Facial\nPS-01 FPS 60"))
    lines = found["lines"]
    assert found["turn"] == 0
    assert [line["text"] for line in lines] == ["Limpador Facial", "PS-01 FPS 60"]
    left, top, right, bottom = lines[0]["box"]
    assert 0 < left < right < 900 and 0 < top < bottom < 300
    assert photos.read(jpeg((400, 400))) == {"turn": 0, "lines": []}
    # A foto maior é reduzida para ler, e as posições continuam na escala dela.
    big = photos.read(jpeg((1800, 1200), "Limpador Facial"))["lines"][0]["box"]
    assert abs(big[0] - left) < 15 and abs(big[2] - right) < 15


@pytest.mark.parametrize("degrees", [90, 180, 270])
def test_foto_deitada(degrees):
    """O giro devolvido põe a foto em pé, e as posições já são as da foto em pé."""
    text, out = "Limpador Facial\nPS-01 FPS 60", io.BytesIO()
    up = photos.read(jpeg((900, 600), text))["lines"]
    # O Pillow gira para a esquerda; o app desfaz girando para a direita.
    Image.open(io.BytesIO(jpeg((900, 600), text))).rotate(degrees, expand=True).save(out, "JPEG")
    found = photos.read(out.getvalue())
    assert found["turn"] == degrees
    assert {line["side"] for line in found["lines"]} == {degrees}
    assert [line["text"] for line in found["lines"]] == [line["text"] for line in up]
    assert all(abs(a - b) < 20 for x, y in zip(up, found["lines"]) for a, b in zip(x["box"], y["box"]))


def test_nome_na_vertical_nao_gira():
    logo, label = Image.open(io.BytesIO(jpeg((560, 200), "ollie"))).rotate(90, expand=True), Image.new("RGB", (900, 700), "white")
    label.paste(logo, (30, 60))
    draw, small = ImageDraw.Draw(label), ImageFont.load_default(44)
    draw.multiline_text((270, 300), "creme hidratante\npara as mãos\ncom vitamina E", "black", small, spacing=24)
    out = io.BytesIO()
    label.save(out, "JPEG")
    assert photos.read(out.getvalue())["turn"] == 0


def test_arquivo_estranho_nao_derruba():
    assert photos.read(JPEG) is None
    assert photos.read(jpeg((3000, 10))) is None


def test_fila_curta(monkeypatch):
    monkeypatch.setattr(photos, "queue", photos.threading.BoundedSemaphore(1))
    photos.queue.acquire()
    with pytest.raises(photos.Busy):
        photos.read(jpeg((50, 50)))


def test_leitor_nao_manda_dados_de_uso():
    # O onnxruntime confere esta variável ao ser carregado, depois de server.photos.
    assert photos.os.environ["ORT_DISABLE_TELEMETRY"] == "1"
