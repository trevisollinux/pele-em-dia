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

        class Reader(RapidOCR):
            """O leitor já descobre para que lado cada linha está virada, mas joga isso fora. Aqui o sentido da foto é guardado."""

            def build_final_output(self, image, found, sides, texts, *rest):
                ways = facing(found.boxes, sides.cls_res, texts.txts, texts.scores)
                result = super().build_final_output(image, found, sides, texts, *rest)
                # O resultado perde as linhas fracas: o par de texto e nota diz qual é qual.
                result.turn, result.sides = turned(ways), {(text, score): side for text, score, side, _ in ways}
                return result

        reader = Reader(params={
            "Global.log_level": "error",
            "EngineConfig.onnxruntime.intra_op_num_threads": min(2, os.cpu_count() or 1),
            # Sem isto ele aumenta as fotos estreitas antes de ler, e demora o dobro.
            "Det.limit_type": "max", "Det.limit_side_len": SIDE,
        })
    return reader


def facing(boxes, sides, texts, scores) -> list[tuple]:
    """Para cada linha: texto, nota, quantos graus girar no sentido do relógio para ela ficar em pé, e a área."""
    ways = []
    for box, (side, sure), text, score in zip(*(() if part is None else part for part in (boxes, sides, texts, scores))):
        across, down = numpy.linalg.norm(box[0] - box[1]), numpy.linalg.norm(box[0] - box[3])
        # Uma linha alta é lida depois de um giro para a esquerda. Se saiu de cabeça para baixo, o certo era o outro lado.
        over = "180" in side and sure > 0.9
        ways.append((text, score, (90 if over else 270) if down >= 1.5 * across else (180 if over else 0), across * down))
    return ways


def turned(ways) -> int:
    """Quantos graus girar a foto para as letras ficarem em pé.

    Quem fotografa um pote de cima confunde o sensor do celular, e a foto chega deitada.
    """
    letters, area = Counter(), Counter()
    for text, score, side, size in ways:
        if len(text.strip()) >= 3 and score >= 0.6:
            letters[side] += len(text.strip())
            area[side] += size
    if not letters:
        return 0
    turn = letters.most_common(1)[0][0]
    # Creamy e Ollie escrevem o próprio nome na vertical, e outras marcas, a letra miúda.
    # Só gira quando a maior parte das letras e do espaço que elas ocupam concorda. As proporções vêm de 161 fotos de produtos.
    return turn if letters[turn] >= 0.6 * letters.total() and area[turn] >= 0.5 * area.total() else 0


def stand(box, turn, width, height):
    """O lugar de uma linha depois do giro da foto."""
    left, top, right, bottom = box
    return {
        90: (height - bottom, left, height - top, right),
        180: (width - right, height - bottom, width - left, height - top),
        270: (top, width - right, bottom, width - left),
    }.get(turn, box)


def read(photo: bytes) -> dict | None:
    """Devolve o giro da foto e as linhas do rótulo, cada uma com o próprio giro e o lugar dela na foto em pé. None quando o arquivo não abre como foto."""
    try:
        image = Image.open(io.BytesIO(photo), formats=["JPEG"])
        # O app já manda reduzida. O limite é conferido antes de abrir os pixels.
        if max(image.size) > 2400:
            return None
        image = image.convert("RGB")
    except (OSError, ValueError, SyntaxError, Image.DecompressionBombError):
        return None
    width, height = image.size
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
        return {"turn": 0, "lines": []}
    lines = []
    for text, score, box in zip(found.txts, found.scores, found.boxes):
        if score > 0.6 and text.strip():
            edges = [edge * back for edge in (box[:, 0].min(), box[:, 1].min(), box[:, 0].max(), box[:, 1].max())]
            lines.append({"text": text[:200], "side": found.sides.get((text, score), found.turn), "box": [int(edge) for edge in stand(edges, found.turn, width, height)]})
    # De cima para baixo, como numa foto em pé.
    return {"turn": found.turn, "lines": sorted(lines, key=lambda line: line["box"][1])[:80]}
