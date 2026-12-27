"""Lê o que está escrito no rótulo de um produto. Tudo acontece neste servidor: a foto não é gravada nem enviada a ninguém."""
import io
import os
import threading
from collections import Counter
from datetime import date

import numpy
from PIL import Image

# O onnxruntime manda dados de uso à Microsoft se isto não estiver definido antes de ele ser carregado.
os.environ["ORT_DISABLE_TELEMETRY"] = "1"

# Fotos por dia: de cada pessoa e de todo mundo junto, para não ocupar o servidor inteiro.
EACH, TOTAL = 60, 3000
SIDE = 960
used, used_on, counting, reading = Counter(), date.min, threading.Lock(), threading.Lock()
queue = threading.BoundedSemaphore(6)
reader = None


def take(who: str) -> bool:
    """Conta a foto na cota do dia. A contagem fica só na memória e recomeça com o servidor."""
    global used_on
    with counting:
        if used_on != date.today():
            used.clear()
            used_on = date.today()
        if used[who] >= EACH or used[None] >= TOTAL:
            return False
        used[who] += 1
        used[None] += 1
        return True


class Busy(Exception):
    """Já há fotos demais na fila."""


def load():
    """Os modelos vêm dentro do pacote rapidocr. Carregar leva cerca de um segundo."""
    global reader
    if not reader:
        from rapidocr import RapidOCR
        reader = RapidOCR(params={
            "Global.log_level": "error",
            "EngineConfig.onnxruntime.intra_op_num_threads": min(2, os.cpu_count() or 1),
            # Sem isto ele aumenta as fotos estreitas antes de ler, e demora o dobro.
            "Det.limit_type": "max", "Det.limit_side_len": SIDE,
        })
    return reader


def read(photo: bytes) -> list[dict] | None:
    """Devolve as linhas do rótulo com o lugar de cada uma, ou None quando o arquivo não abre como foto."""
    try:
        image = Image.open(io.BytesIO(photo), formats=["JPEG"])
        # O app já manda reduzida. O limite é conferido antes de abrir os pixels.
        if max(image.size) > 2400:
            return None
        image = image.convert("RGB")
    except (OSError, ValueError, SyntaxError, Image.DecompressionBombError):
        return None
    width = image.width
    image.thumbnail((SIDE, SIDE))
    # As posições voltam na escala da foto recebida.
    back = width / image.width
    # Uma por vez: a memória fica dentro do limite, e quem chega junto espera alguns segundos.
    # A fila é curta para as fotos não ocuparem as vagas do resto do app.
    if not queue.acquire(blocking=False):
        raise Busy
    try:
        with reading:
            found = load()(numpy.asarray(image)[:, :, ::-1])
    finally:
        queue.release()
    if found.txts is None:
        return []
    return [
        {"text": text[:200], "box": [int(edge * back) for edge in (box[:, 0].min(), box[:, 1].min(), box[:, 0].max(), box[:, 1].max())]}
        for text, score, box in zip(found.txts, found.scores, found.boxes) if score > 0.6 and text.strip()
    ][:80]
