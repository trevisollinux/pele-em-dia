"""Monta o catálogo do app a partir das lojas das marcas, de farmácias e de lojas de salão.

    python3 tools/catalog.py fetch [Marca ...]   lê as lojas e grava data/stores.json
    python3 tools/catalog.py build               gera public/catalog.js
    python3 tools/catalog.py photos              baixa as fotos das marcas de data/photos.json para data/fotos

Uma marca com loja em SOURCES usa os produtos da loja. As demais usam data/curated.json.
As lojas publicam nome, código de barras, endereço e foto. A foto pertence à marca: só entra no app
a de marcas listadas em data/photos.json, que registra a situação de cada uma. As fotos não vão para
o Git: a pasta data/fotos é copiada para o servidor.
"""
import hashlib
import html
import http.client
import io
import json
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STORES, CURATED, OUTPUT = ROOT / "data/stores.json", ROOT / "data/curated.json", ROOT / "public/catalog.js"
PERMITS, SKIP, PACKS = ROOT / "data/photos.json", ROOT / "data/photos_skip.json", ROOT / "data/fotos"
AGENT = "catalog-reader/1.0"
GROUPS = ["Brasil", "Coreia do Sul", "Outros países"]
# Farmácias e lojas de salão com o catálogo aberto: cada marca é lida pelo número dela na loja.
DROGARIA, PAGUE_MENOS, IKESAKI = "https://www.drogariasaopaulo.com.br", "https://www.paguemenos.com.br", "https://www.ikesaki.com.br"
# marca: (grupo, plataforma, loja[, números da marca na loja])
SOURCES = {
    "Sallve": (0, "shopify", "https://www.sallve.com.br"),
    "Creamy": (0, "vtex", "https://www.creamy.com.br"),
    "Simple Organic": (0, "shopify", "https://www.simpleorganic.com.br"),
    "Océane": (0, "vtex", "https://www.oceane.com.br"),
    "Beyoung": (0, "shopify", "https://www.beyoung.com.br"),
    "ADCOS": (0, "vtex", "https://www.lojaadcos.com.br"),
    "Dermage": (0, "vtex", "https://www.dermage.com.br"),
    "Zencial": (0, "shopify", "https://www.zencial.com.br"),
    "Ollie": (0, "shopify", "https://meuollie.com.br"),
    "Beauty of Joseon": (1, "shopify", "https://www.beautyofjoseon.com"),
    "COSRX": (1, "shopify", "https://www.cosrx.com"),
    "Anua": (1, "shopify", "https://www.anua.com"),
    "SKIN1004": (1, "shopify", "https://www.skin1004.com"),
    "Torriden": (1, "shopify", "https://www.torriden.us"),
    "Round Lab": (1, "shopify", "https://www.roundlab.com"),
    "Laneige": (1, "shopify", "https://us.laneige.com"),
    "Medicube": (1, "shopify", "https://www.medicube.us"),
    "Innisfree": (1, "shopify", "https://us.innisfree.com"),
    "mixsoon": (1, "shopify", "https://www.mixsoon.us"),
    "AXIS-Y": (1, "shopify", "https://www.axis-y.com"),
    "Glow Recipe": (2, "shopify", "https://www.glowrecipe.com"),
    "Weleda": (2, "vtex", "https://www.weleda.com.br"),
    "Moroccanoil": (2, "shopify", "https://www.moroccanoil.com"),
    "DevaCurl": (2, "shopify", "https://www.devacurl.com"),
    "CeraVe": (2, "vtex", DROGARIA, (5638,)),
    "La Roche-Posay": (2, "vtex", DROGARIA, (1946,)),
    "Vichy": (2, "vtex", DROGARIA, (3690,)),
    "SkinCeuticals": (2, "vtex", DROGARIA, (3240,)),
    "Bioderma": (2, "vtex", DROGARIA, (5787,)),
    "Avène": (2, "vtex", DROGARIA, (325,)),
    "Eucerin": (2, "vtex", DROGARIA, (1337,)),
    "Cetaphil": (2, "vtex", DROGARIA, (681,)),
    "ISDIN": (2, "vtex", DROGARIA, (1864,)),
    "Neutrogena": (2, "vtex", DROGARIA, (2457,)),
    "Mantecorp Skincare": (0, "vtex", DROGARIA, (6068, 1295)),
    "Darrow": (0, "vtex", DROGARIA, (6067,)),
    "Profuse": (0, "vtex", DROGARIA, (4139,)),
    "Ada Tina": (2, "vtex", DROGARIA, (2006944, 5232)),
    "TheraSkin": (0, "vtex", DROGARIA, (4429,)),
    "Ducray": (2, "vtex", DROGARIA, (1197,)),
    "SVR": (2, "vtex", DROGARIA, (2001349,)),
    "Heliocare": (2, "vtex", DROGARIA, (1707,)),
    "Pink Cheeks": (0, "vtex", PAGUE_MENOS, (2001708,)),
    "Granado": (0, "vtex", DROGARIA, (1672,)),
    "Phebo": (0, "vtex", DROGARIA, (2752,)),
    "L’Occitane": (2, "vtex", DROGARIA, (4162,)),
    "Lancôme": (2, "vtex", DROGARIA, (2000300,)),
    "Biotherm": (2, "vtex", DROGARIA, (4407,)),
    "Clinique": (2, "vtex", DROGARIA, (2000172,)),
    "Estée Lauder": (2, "vtex", DROGARIA, (2000207,)),
    "Shiseido": (2, "vtex", DROGARIA, (2000416,)),
    "Bioré": (2, "vtex", DROGARIA, (7599,)),
    "Hada Labo": (2, "vtex", DROGARIA, (7021,)),
    "Purito SEOUL": (1, "vtex", DROGARIA, (8669,)),
    "Kérastase": (2, "vtex", PAGUE_MENOS, (2001709,)),
    "Redken": (2, "vtex", DROGARIA, (2001503,)),
    "L’Oréal Professionnel": (2, "vtex", IKESAKI, (2000081,)),
    "Wella Professionals": (2, "vtex", DROGARIA, (2000091,)),
    "Sebastian": (2, "vtex", DROGARIA, (2001505,)),
    "Truss": (0, "vtex", DROGARIA, (7072,)),
    "Keune": (2, "vtex", IKESAKI, (225,)),
    "Joico": (2, "vtex", DROGARIA, (7126,)),
    "Senscience": (2, "vtex", DROGARIA, (2001506,)),
    "L’anza": (2, "vtex", DROGARIA, (2002208,)),
    "Davines": (2, "vtex", DROGARIA, (2002125,)),
    "Braé": (0, "vtex", "https://www.brae.com.br"),
    "Principia": (0, "magento", "https://www.principiaskin.com"),
}

# Categorias iguais às de stepTypes em public/app.js.
CLEANSE, SERUM, MOISTURIZE, SUN, BODY_WASH, BODY_CREAM, BODY_SUN, OTHER, TONER, EYES, MASK = range(11)
SHAMPOO, CONDITIONER, HAIR_MASK, STYLER, HAIR_OIL, HAIR_CARE = range(11, 17)
NOT_SKINCARE = re.compile(
    r"\b(kits?|combos?|bundles?|sets?|duos?|duplas?|trios?|quartetos?|1 ?\+ ?1|2 ?\+ ?1|essentials|stack|vault|topper|advent|collection|bojagi|packs? of|pack|leve \d|compre|rotinas?|routine|gifts?|gwp|presente|brindes?|mimo|cards?|vale|samples?|amostras?|sachets?|mini|minis|travel|deluxe|trial|refil|refis|refill|"
    r"batom|batons|gloss|lipstick|lip ?tint|tint|blush|contorno|bronzer|iluminador|highlighter|corretivos?|concealer|base|foundation|cushion|tinted|plumper|po compacto|po solto|po translucido|po facial|powder pact|paletas?|palettes?|sombras?|eyeshadow|delineador|eyeliner|rimel|mascara (de|para) cilios|cilios|mascara de sobrancelha|sobrancelhas?|brow|lash|primer|fixador|maquiagem|makeup|demaquilante de|esmaltes?|unhas?|nail|"
    r"pincel|pinceis|brush|esponjas?|sponge|puff|necessaire|bolsa|bag|pouch|tote|headband|faixa|toalhas?|towel|espelho|mirror|pinca|curvex|escova|organizador|chaveiro|keyring|garrafa|camiseta|merch|sticker|device|booster pro|age-r|gua sha|roller|spatula|espatula|tools?|acessorios?|case|holder|"
    r"pomada|barba|beard|perfumes?|colonia|cologne|fragrance|fragrancia|body splash|deo parfum|parfum|desodorante|deodorant|vela|candle|difusor|home spray|"
    r"capsulas?|suplementos?|supplement|gummies|vitaminas? em|cha|pasta de dentes?|creme dental|dental|enxaguante|bucal|lubrificante|intim[oa]s?|bebes?|baby|calendula bebe|pes|foot|gotas|globulos|medicament\w*|comprimidos|profissional|protocolo|higienizacao|massagem|cachorro|travesseiro|pillow|flavor|sabor|halloween|mystery|treat|edition|top \d|saver|nenem|cheek|limpeza de pele|warranty|garantia|shipping|frete|insurance|protection plan|test|do not|hidden|duplicate|copy|barbear|barbeador|shaving|calos?|bolhas?|filhotes|caes|gatos|pet|pets|lapis|talco|repelente|antimosquitos?|seios|mamilos|valvula|cronograma (capilar|de|super)|aromatizador|sache perfumado|agua de colonia|antisseptico|curativos?|cicatriz(es)?|algodao|hastes|menopausa|frieira|micose|gratis|assaduras?|fraldas?|preservativo)\b"
)
SUN_WORDS = r"spf ?\d*|fps ?\d*|sunscreen|sunstick|sun (cream|serum|stick|lotion|milk|fluid|gel|essence|balm)|relief sun|suncream|protetor|filtro solar"
# A ordem importa: vale a primeira regra que combina.
NOUNS = [
    (r"\b(lip|lips|labial|labiais|labios|boca)\b", OTHER, 2),
    (r"\b(patch|patches|adesivos?|secativ[oa])\b", OTHER, 4),
    (r"\b(eye|eyes|olhos|olheiras|antiolheiras)\b", EYES, 4),
    (rf"\b({SUN_WORDS})\b", SUN, 3),
    (r"\b(cleansing oil|cleansing balm|oleo de limpeza|oleo demaquilante|balm demaquilante|balm de limpeza)\b", CLEANSE, 7),
    (r"\b(esfoliante quimico|solucao)\b", SERUM, 1),
    (r"\b(cleans\w*|limpeza|limpador|facial wash|face wash|gel wash|sabonete|micelar|micellar|foam|espuma|wash|demaquilante|makeup remover|scrub|esfoliante|soap)\b", CLEANSE, 0),
    (r"\b(masks?|mascaras?|sheet|peel off|wash.?off|overnight pack|sleeping pack)\b", MASK, 5),
    (r"\b(toners?|tonicos?|tonica|toner pads?|pads?|mists?|bruma|agua termal|skin water)\b", TONER, 6),
    (r"\b(serums?|serun|ampoules?|ampolas?|essences?|essencia|booster|concentrad[oa]|concentrate|shot|drops)\b", SERUM, 1),
    (r"\b(cream|creme|gel.?creme?|moisturi[sz]er|lotion|locao|emulsion|emulsao)\b|^hidratante\b", MOISTURIZE, 2),
]
HINTS = [
    (r"\b(acido|acid|retinol|retinal|niacinamid\w*|vitamin c|vitamina c|peel|peeling|antioxidante|peptide|ghk-cu|pdrn)\b", SERUM, 1),
    (r"\b(hidratante|moisturi[sz]ing|balm|balsamo|fluid[oe]?|gel|reparador|firmador|water bank|milk|oil|oleo|soothing|skin food)\b", MOISTURIZE, 2),
    (r"\b(spot|blemish|acne)\b", OTHER, 4),
]
NOUNS, HINTS = ([(re.compile(pattern), step, img) for pattern, step, img in rules] for rules in (NOUNS, HINTS))
BODY = re.compile(r"\b(body|corpo|corporal|corporais|maos|hands?|banho|shower|estrias|celulite|joelhos|cotovelos)\b")
BODY_STEP = {CLEANSE: (BODY_WASH, 0), SUN: (BODY_SUN, 3), MOISTURIZE: (BODY_CREAM, 8), SERUM: (BODY_CREAM, 8)}


# Cabelo: a palavra que decide a etapa também mostra que o produto é de cabelo.
HAIR = re.compile(r"\b(\w*shampo+s?|co.?wash|\w*condicionador\w*|banho de creme|acondicionador|conditioner|capilar|capilares|cabelos?|cabello|cachos?|cachead[oa]s?|cresp[oa]s?|curls?|fios|hair|scalp|couro cabeludo|leave.?in|pentear|peinar|finalizador\w*|ativador|mousse|frizz|antifrizz|umectacao|day after|reconstrutor)\b")
NOT_HAIR = re.compile(
    r"\b(cronograma|kits?|combos?|bundles?|sets?|duos?|duplas?|trios?|quartetos?|collection|gifts?|presente|brindes?|cards?|vale|amostras?|samples?|sache|sachets?|saches|mini|minis|travel|refil|refis|refill|leve \d|compre|\d ?x|\d+ (itens|produtos|unidades)|"
    r"coloracao|colorante|tonalizante|tintura|tinta|descolorante|po descolorante|agua oxigenada|oxidante|ox|matizador de|henna|progressiva|alisante|alisamento|relaxamento|permanente|botox|selagem|redutor[ae]? de volume|emulsao reveladora|revelador|developer|toalhas?|touca|escovas?|brush|comb|pente|secador|dryer|iron|chapinha|prancha|difusor|diffuser|clip|scrunchie|necessaire|bolsa|bag|camiseta|garrafa|"
    r"barba|beard|bigode|sobrancelhas?|cilios|corporal|corpo|body|maos|hand|labial|lip|facial|rosto|sabonete|soap|aromatizador|perfume|perfumado|fragrance|colonia|mist fragrance|desodorante|vela|candle|pet|cachorro|bebe|baby|capsulas?|suplemento|gummies|vitaminas? em|qrcode|display|expositor|teste|test|do not|copy|copia|massagem|crema|acondicionador|cabello|champu|mascarilla|anticaida|galao|bombona|lavatorio|filhotes|caes|gatos|pets|condicionante de roupas|profissional [35] ?l|liter|litro)\b"
)
HAIR_NOUNS = [(re.compile(pattern), step, img) for pattern, step, img in [
    (r"\b(\w*shampo+s?|co.?wash)\b", SHAMPOO, 9),
    (r"\b(mascaras?|supermascara|hair mask|mask|masque|mascarilla|banho de creme|creme de tratamento|creme de hidratacao)\b", HAIR_MASK, 10),
    (r"\b(leave.?in|creme (para|de|p/) pentear|crema para peinar|pentear|finalizador\w*|ativador|gelatina|geleia|gel|mousse|spray|cera|pomada|day after|texturizador|hairspray|styling|styler|defrizante|antifrizz|protetor termico|heat|umidificador|reativador|cream)\b", STYLER, 8),
    (r"\b(\w*condicionador\w*|acondicionador|conditioner)\b", CONDITIONER, 6),
    (r"\b(oleo|oil|aceite|reparador de pontas|umectacao|manteiga)\b", HAIR_OIL, 7),
    (r"\b(ampolas?|serum|tonico|tonic|reconstrutor|queratina|keratin|tratamento|treatment|tratamiento|fluido|scrub|esfoliante|acidificante|booster|concentrado|pre.?poo|pre.?shampoo|blindagem|balm|elixir)\b", HAIR_CARE, 1),
]]


def plain(text):
    text = unicodedata.normalize("NFD", text.replace("’", "'"))
    return "".join(c for c in text if not unicodedata.combining(c)).lower()


# Como as lojas escrevem a marca dentro do nome, além do próprio nome dela.
SPELLINGS = {
    "Mantecorp Skincare": ("Mantecorp",), "Ada Tina": ("Ada Tina Italy",), "Wella Professionals": ("Wella",), "Purito SEOUL": ("Purito",),
    "L’Oréal Professionnel": ("L'Oréal Profissional", "L'Oréal Professionel", "L'Oréal"), "L’anza": ("Lanza", "L anza"), "SVR": ("SVR Laboratoires",),
    "Sebastian": ("Sebastian Professional",), "L’Occitane": ("L'Occitane en Provence", "L'Occitane au Brésil", "Loccitane"), "Braé": ("Brae",),
}


def drop_brand(name, brand):
    """Tira a marca de qualquer ponto do nome: "Gel de Limpeza CeraVe Acne Control" vira "Gel de Limpeza Acne Control"."""
    for spelling in sorted((brand, *SPELLINGS.get(brand, ())), key=len, reverse=True):
        pattern = r"[\s'.-]*".join(re.findall(r"[a-z0-9]+", plain(spelling)))
        while (hit := re.search(rf"(?<![a-z0-9]){pattern}(?![a-z0-9])", plain(name))) and len(plain(name)) == len(name):
            name = f"{name[:hit.start()]} {name[hit.end():]}"
    return name


def tidy(name, brand):
    name = unicodedata.normalize("NFC", html.unescape(re.sub(r"<[^>]+>", " ", name)).replace("_", " "))
    if len(SOURCES.get(brand, ())) > 3 or brand == "Braé":
        name = drop_brand(name, brand)
        # Os tons de um protetor com cor são um produto só.
        name = re.sub(r"\b(com )?cor:? ?[\d.,]+\b|\btom \d+\b|\b(noce|miele|vaniglia|bianco|nocciola|cioccolato) \d+\b", "com cor", name, flags=re.I)
        name = re.sub(r"\bpele (extra |muito )?(clara|m[ée]dia|morena|negra|escura)( mais)?\b", " ", name, flags=re.I)
        name = re.sub(r"\bcor (extra |muito )?(clara|m[ée]dia|morena|negra|escura)( mais)?\b", "com cor", name, flags=re.I)
        name = re.sub(r"\b(com cor)( com cor)+\b", "com cor", re.sub(r"\s+", " ", name), flags=re.I)
        name = re.sub(r"\b(fps|spf) ?(\d+)", r"FPS \2", name, flags=re.I)
        name = re.sub(r"\b(tubo|bisnaga|hypermarcas|galderma)\b", " ", name, flags=re.I)
    factor = re.search(r"\((?:[^)]*\b)?(SPF ?\d+\+?)", name, re.I)
    name = re.sub(r"\[[^\]]*\]|\([^)]*\)|【[^】]*】", " ", name)
    name = "".join(c for c in name if unicodedata.category(c) not in ("So", "Cs", "Co", "Cc", "Cf"))
    name = re.sub(r"\s(–|—|\|)\s.*$|\bc/ ?\d+\b|\bsabrina sato\b", " ", name, flags=re.I)
    name = re.sub(r"([a-zà-ú])(\d+ ?(ml|g)\b)", r"\1 \2", name, flags=re.I)
    name = re.sub(r"\b\d+([.,]\d+)?\s?(ml|l|lt|litros?|g|gr|kg|oz|fl\.? ?oz\.?|un|unidades|pcs|pads|ea|sheets?)\b\.?|\b(elbo|cpnp)\b", " ", name, flags=re.I)
    name = re.sub(rf"^\s*{re.escape(brand)}\b[\s:|-]*|[\s:|-]*\b{re.escape(brand)}\s*$", " ", name, flags=re.I)
    name = re.sub(r"(\s|^)(com|de|para|e|\+|-)\s*$", "", name.strip(), flags=re.I)
    if factor and "spf" not in name.lower():
        name += " " + factor[1]
    name = re.sub(r"\s+([,:;.])", r"\1", re.sub(r"\s+", " ", name)).strip(" -–—:|/,*.&")
    return " ".join(w.capitalize() for w in name.split()) if name.isupper() else name


def match(text, rules):
    return next(((step, img) for rule, step, img in rules if rule.search(text)), None)


def classify(name, category):
    """Devolve (etapa, ilustração) ou None quando o produto não é de skincare ou não foi reconhecido."""
    title, kind = plain(name).replace("_", " "), plain(category)
    if HAIR.search(title):
        return classify_hair(title)
    if NOT_SKINCARE.search(title) or NOT_SKINCARE.search(kind):
        return None
    # "Sérum X + Protetor Y" é um conjunto; "Sérum X + Niacinamida" é um produto só.
    if len({found[0] for part in re.split(r"\s\+\s", title) if (found := match(part, NOUNS))}) > 1:
        return None
    # O nome vem antes do travessão; o resto costuma ser descrição.
    head = re.split(r"\s[–—|-]\s", title)[0]
    if re.search(rf"\b({SUN_WORDS})\b", title):
        found = SUN, 3
    else:
        found = match(head, NOUNS) or match(title, NOUNS) or match(kind, NOUNS) or match(title, HINTS) or match(kind, HINTS)
    if found and (BODY.search(title) or BODY.search(kind)):
        return BODY_STEP.get(found[0], (OTHER, found[1]))
    return found


def classify_hair(title):
    # "Shampoo + Condicionador" e "Shampoo e Condicionador" são conjuntos.
    found = [(rule.search(title), step, img) for rule, step, img in HAIR_NOUNS]
    steps = {step for hit, step, _ in found if hit}
    if NOT_HAIR.search(title) or (re.search(r"\+|/| e | & |, ", title) and {SHAMPOO, CONDITIONER} <= steps):
        return None
    if re.search(r"\bspray\b", title) and STYLER in steps and not steps & {SHAMPOO, HAIR_MASK, CONDITIONER}:
        return STYLER, 11
    # Leave-in e "creme para pentear" valem mais que "condicionador sem enxágue".
    return next(((step, img) for hit, step, img in found if hit), None)


def read(url):
    request = urllib.request.Request(url, headers={"User-Agent": AGENT, "Accept": "application/json"})
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.loads(response.read())


def allowed(base, path):
    robots = urllib.robotparser.RobotFileParser()
    request = urllib.request.Request(base + "/robots.txt", headers={"User-Agent": AGENT})
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            robots.parse(response.read().decode("utf-8", "replace").splitlines())
    except urllib.error.HTTPError as error:
        if error.code != 404:
            raise
        return True  # sem robots.txt, não há restrição (RFC 9309)
    return robots.can_fetch(AGENT, base + path)


def shopify(base):
    for page in range(1, 21):
        products = read(f"{base}/products.json?limit=250&page={page}")["products"]
        for p in products:
            image = (p.get("images") or [{}])[0].get("src", "")
            yield p["title"], p.get("product_type", ""), "", f"{base}/products/{p['handle']}", image
        if len(products) < 250:
            return
        time.sleep(1)


def vtex(base, brands=()):
    # A busca pública da VTEX entrega no máximo 2.500 produtos, de 50 em 50.
    only = f"fq={','.join(f'B:{n}' for n in brands)}&" if brands else ""
    for start in range(0, 2500, 50):
        products = read(f"{base}/api/catalog_system/pub/products/search?{only}_from={start}&_to={start + 49}")
        for p in products:
            item = (p.get("items") or [{}])[0]
            image = (item.get("images") or [{}])[0].get("imageUrl", "")
            path = f"{base}/{p['linkText']}/p"
            yield p["productName"], " ".join(p.get("categories") or []).replace("/", " "), item.get("ean") or "", path, image
        if len(products) < 50:
            return
        time.sleep(1)


def magento(base):
    query = '{products(search:"",filter:{},pageSize:300){items{name url_key image{url}}}}'
    request = urllib.request.Request(base + "/graphql", json.dumps({"query": query}).encode(), {"User-Agent": AGENT, "Content-Type": "application/json"})
    with urllib.request.urlopen(request, timeout=60) as response:
        for p in json.loads(response.read())["data"]["products"]["items"]:
            # O endereço com "cache" às vezes devolve o logotipo da plataforma no lugar da foto. O original funciona.
            yield p["name"].strip(), "", "", f"{base}/{p['url_key']}", re.sub(r"/cache/[0-9a-f]{32}", "", p["image"]["url"])


HAIR_BRANDS = {"Moroccanoil", "DevaCurl", "Kérastase", "Redken", "L’Oréal Professionnel", "Wella Professionals", "Sebastian", "Truss", "Braé", "Keune", "Joico", "Senscience", "L’anza", "Davines"}
PLATFORMS = {"shopify": (shopify, "/products.json"), "vtex": (vtex, "/api/catalog_system/pub/products/search"), "magento": (magento, "/graphql")}


def fetch(only):
    stores = json.loads(STORES.read_text("utf-8")) if STORES.exists() else {}
    for brand, (_, platform, base, *brands) in SOURCES.items():
        if only and brand not in only:
            continue
        reader, path = PLATFORMS[platform]
        try:
            if not allowed(base, path):
                print(f"{brand}: robots.txt não permite, pulando")
                continue
            rows = list(reader(base, *brands))
        except (OSError, ValueError, KeyError) as error:
            print(f"{brand}: falhou ({error}), mantendo os dados anteriores")
            continue
        stores[brand] = [dict(zip(("name", "category", "gtin", "url", "image"), row)) for row in rows]
        print(f"{brand}: {len(rows)} itens na loja")
        time.sleep(1)
    lines = (f" {json.dumps(b, ensure_ascii=False)}: [\n" + ",\n".join("  " + json.dumps(p, ensure_ascii=False) for p in rows) + "\n ]" for b, rows in sorted(stores.items()))
    STORES.write_text("{\n" + ",\n".join(lines) + "\n}\n", "utf-8")


# Linhas de supermercado de marcas que, no resto, são de salão.
POPULAR = {"Wella Professionals": re.compile(r"\b(pro ?series|pro series|koleston|kolestint|soft color)\b")}


def other_brand(name, brand):
    """A loja às vezes cadastra um produto na marca errada, como um protetor da Avène em Darrow."""
    words = plain(name)
    return any(len(other) > 4 and other != brand and re.search(rf"\b{re.escape(plain(other))}\b", words) for other in SOURCES)


# Farmácias e lojas de salão repetem o mesmo produto com nomes diferentes: "Creme Multirreparador Cicaplast Baume B5" e
# "Multirreparador Corporal Cicaplast Baume B5". O que identifica o produto é a linha e o formato.
FORMS = set("gel espuma barra sabonete oleo locao serum spray stick po balm baume fluido mousse aerosol ampola compacto bruma lenco lencos creme".split())
DESCRIPTIONS = set("""de da do das dos e em a o as os com para por sem facial faciais face corporal corporais corpo rosto pele peles cabelo cabelos capilar fios
limpeza hidratante hidratacao reparador reparadora multirreparador multirreparadora calmante suave sensivel sensiveis skincare dermatologico dermatologica frasco caneta
antirrugas antirruga anti rugas idade antiidade sinais rejuvenescedor rejuvenescedora rejuvenecedor clareador clareadora antimanchas manchas antiacne acne antioleosidade seborregulador
tratamento trat profunda preenchedor fortalecedor fortalecedora uniformizador uniformizadora protetor solar shampoo condicionador mascara leave in pos sol concentrado intensivo
oleosa oleosas mista mistas normal normais acneica acneicas seca secas ressecada ressecadas extra muito todos tipos tipo ideal uso diario liquido liquida efeito acao alta rapida absorcao""".split())
# "Concentrado" é o nome de uma versão da linha Effaclar, e não só um elogio.
MEANINGFUL = {"La Roche-Posay": {"concentrado"}}


def same_product(brand, step, name):
    words = set(re.findall(r"[a-z0-9]+", re.sub(r"\bfps (\d+)", r"fps\1", plain(name).replace("+", " "))))
    line = words - FORMS - (DESCRIPTIONS - MEANINGFUL.get(brand, set()))
    # Sem uma linha no nome ("Loção Hidratante para Pele Seca"), cada palavra conta.
    return step, frozenset(line | (words & (FORMS - {"creme"})) if any(not re.fullmatch(r"(fps)?\d*", w) for w in line) else words - {"de", "para", "com", "e", "a", "o"})


def is_bundle(name):
    """"Episol Sec FPS 30 + Sacola de Praia" é um kit. "Protein + Omega-9" não é."""
    first, *rest = re.split(r"\s\+\s?(?=[^\s])", plain(name))
    return any(re.search(r"\b(sacola|saboneteira|necessaire|necessarie|esponja|solucao|agua|sabonete|locao|leite|creme|gel|serum|protetor|shampoo|condicionador|mascara|oleo|miniatura|mini|brinde|refil|noite|bola)\b", part)
               or ("fps" in first and "fps" in part) for part in rest)


def from_store(brand, rows):
    chosen, repeated = {}, len(SOURCES.get(brand, ())) > 3
    for row in rows:
        name = row["name"]
        # Em lojas só de cabelo, "Máscara Babosa" não traz a palavra que diria a área.
        kind = classify(f"{name} capilar" if brand in HAIR_BRANDS and not BODY.search(plain(name).replace("banho de creme", "")) else name, row["category"])
        name = tidy(row["name"], brand)
        if not kind or not 4 <= len(name) <= 110 or (repeated and (is_bundle(name) or other_brand(name, brand))):
            continue
        if brand in POPULAR and POPULAR[brand].search(plain(row["name"])):
            continue
        key = same_product(brand, kind[0], name) if repeated else re.sub(r"[^a-z0-9]", "", plain(name))
        # Entre nomes do mesmo produto fica o mais curto.
        if key not in chosen or (repeated and row["image"] and len(name) < len(chosen[key][2])):
            chosen[key] = (*kind, name)
    return sorted(chosen.values(), key=lambda p: (p[0], plain(p[2])))


def by_hand():
    """Marcas em que o nome da loja diz pouco ("MIX-01"): o nome vem de data/curated.json e a foto, da página em `url`."""
    curated = json.loads(CURATED.read_text("utf-8"))
    return {brand: {p["url"]: p["name"] for p in data["items"]} for brand, data in curated.items() if all("url" in p for p in data["items"])}


def build():
    stores, brands, named = json.loads(STORES.read_text("utf-8")), [{} for _ in GROUPS], by_hand()
    for brand, data in json.loads(CURATED.read_text("utf-8")).items():
        brands[data["region"]][brand] = [(p["step"], p["img"], p["name"]) for p in data["items"]]
    for brand, (region, *_) in SOURCES.items():
        if brand in named:
            continue
        items = from_store(brand, stores.get(brand, []))
        if len(items) >= 3:
            brands[region][brand] = items
    digits = "0123456789abcdefghijklmnopqrstuvwxyz"
    encode = lambda value: json.dumps(value, ensure_ascii=False, separators=(",", ":"))
    body = ",\n".join("{\n" + ",\n".join(f"{encode(b)}:{encode([digits[s] + digits[i] + n for s, i, n in rows])}" for b, rows in group.items()) + "\n}" for group in brands)
    OUTPUT.write_text(
        "// Gerado por tools/catalog.py. Não edite à mão. Cada registro contém categoria, ilustração e nome.\n"
        "// 0 limpeza, 1 sérum, 2 hidratação, 3 FPS, 4/5/6 corpo, 7 outros, 8 tônico, 9 olhos, a máscara,\n"
        "// b shampoo, c condicionador, d máscara capilar, e finalizador, f óleo capilar, g tratamento capilar.\n"
        f"const catalogGroups={encode(GROUPS)}\nconst brands=[\n{body}\n]\n", "utf-8")
    print(sum(len(rows) for g in brands for rows in g.values()), "produtos de", sum(map(len, brands)), "marcas")


def small(url):
    """Pede à própria loja a foto com 240 pixels de largura."""
    # Há lojas com espaço e acento no nome do arquivo.
    url = urllib.parse.quote(url, safe=":/?&=%")
    if "/arquivos/ids/" in url:
        return re.sub(r"/ids/(\d+)(-[^/]+)?/", r"/ids/\1-240-auto/", url)
    parts = urllib.parse.urlsplit(url)
    query = [(k, v) for k, v in urllib.parse.parse_qsl(parts.query) if k not in ("width", "height")]
    return urllib.parse.urlunsplit(parts._replace(query=urllib.parse.urlencode([*query, ("width", 240)])))


def shrink(data):
    """Reduz a foto das lojas que só entregam a original. Precisa do Pillow."""
    from PIL import Image
    image, out = Image.open(io.BytesIO(data)), io.BytesIO()
    image.thumbnail((240, 320))
    image.convert("RGBA" if image.has_transparency_data else "RGB").save(out, "WEBP", quality=80)
    return "webp", out.getvalue()


def brand_photos(brand, rows, skip, named):
    """Baixa o que falta de uma marca, uma foto por vez, e devolve {nome: arquivo}."""
    pictures, items = {}, from_store(brand, rows)
    names = set(named.values()) if named else {name for *_, name in items}
    # Nas farmácias, outra ficha do mesmo produto pode ter uma foto melhor que a da ficha que deu o nome.
    twins = {same_product(brand, step, name): name for step, _, name in items} if len(SOURCES.get(brand, ())) > 3 else {}
    kinds = {"image/webp": "webp", "image/jpeg": "jpg", "image/png": "png"}
    for row in rows:
        name = named.get(row["url"]) if named else tidy(row["name"], brand)
        if twins and name not in names and not is_bundle(name) and (kind := classify(f"{name} capilar" if brand in HAIR_BRANDS else name, row["category"])):
            name = twins.get(same_product(brand, kind[0], name))
        if name not in names or name in pictures or not row["image"]:
            continue
        stem = re.sub(r"[^a-z0-9]+", "-", plain(brand)).strip("-") + "-" + hashlib.sha256(row["image"].encode()).hexdigest()[:10]
        if stem in skip:
            continue
        file = next(PACKS.glob(stem + ".*"), None)
        if not file:
            try:
                request = urllib.request.Request(small(row["image"]), headers={"User-Agent": AGENT, "Accept": "image/webp,image/jpeg,image/png"})
                with urllib.request.urlopen(request, timeout=30) as response:
                    kind, data = kinds.get(response.headers.get_content_type()), response.read()
            except (OSError, http.client.HTTPException) as error:
                print(f"{brand}: {name} falhou ({error})", flush=True)
                continue
            if kind and len(data) > 40_000:
                kind, data = shrink(data)
            if not kind or len(data) > 80_000:
                print(f"{brand}: {name} veio em formato ou tamanho inesperado, pulando", flush=True)
                continue
            file = PACKS / f"{stem}.{kind}"
            file.write_bytes(data)
            time.sleep(0.2)
        pictures[name] = file.name
    print(f"{brand}: {len(pictures)} fotos de {len(names)} produtos", flush=True)
    return pictures


def photos():
    """Baixa só o que falta e apaga as fotos de marcas que saíram da lista."""
    stores, permits = json.loads(STORES.read_text("utf-8")), json.loads(PERMITS.read_text("utf-8"))
    # Fotos com o rosto de alguém ou sem o produto, vistas uma a uma.
    skip, named = set(json.loads(SKIP.read_text("utf-8"))), by_hand()
    PACKS.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(6) as crew:
        found = dict(zip(permits, crew.map(lambda brand: brand_photos(brand, stores.get(brand, []), skip, named.get(brand, {})), permits)))
    # Uma mesma imagem em produtos com fotos diferentes na loja é aviso de "sem foto", não o produto.
    content = {file: hashlib.sha256((PACKS / file).read_bytes()).hexdigest() for pictures in found.values() for file in pictures.values()}
    times = Counter(content.values())
    for brand, pictures in found.items():
        for name in [name for name, file in pictures.items() if times[content[file]] > 2]:
            print(f"{brand}: {name} ficou sem foto, a imagem se repete", flush=True)
            del pictures[name]
    keep = {file for pictures in found.values() for file in pictures.values()}
    for file in PACKS.iterdir():
        if file.name not in keep:
            file.unlink()
    (PACKS / "lista.js").write_text(f"const pictures={json.dumps(found, ensure_ascii=False, separators=(',', ':'))}\n", "utf-8")
    print(len(keep), "fotos")


if __name__ == "__main__":
    command, args = (sys.argv[1] if len(sys.argv) > 1 else ""), sys.argv[2:]
    if command == "fetch":
        fetch(args)
    elif command == "build":
        build()
    elif command == "photos":
        photos()
    else:
        sys.exit(__doc__)
