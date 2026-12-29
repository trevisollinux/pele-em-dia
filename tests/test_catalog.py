import pytest

from tools import catalog
from tools.catalog import classify, from_store, is_bundle, small, tidy

CASES = [
    ("Relief Sun: Rice + Probiotics (SPF50+ PA++++)", 3), ("The Retinol 0.3 Cream", 2), ("Dark Spot Correcting Glow Serum", 1),
    ("Loção Hidratante Corporal Wild Radiance", 5), ("Sabonete Líquido Corporal", 4), ("Photoage Corpo FPS 50", 6),
    ("Creme Clareador para Olhos", 9), ("Lip Sleeping Mask", 7), ("Super Volcanic Pore Clay Mask – Deep Cleanse & Clear", 10),
    ("Sabonete Hialurônico + Aloe Vera + Niacinamida", 0), ("Advanced Snail 92 All in One Cream_CPNP", 2),
    ("Kit Pele Oleosa", None), ("Sérum PDRN + Protetor Oil Control", None), ("Batom Matte Rosa", None), ("Shampoo Antiqueda", 11),
    ("Watermelon Glow Toner Mini", None), ("Pantufa Rosa", None),
    ("Condicionador Hidratação Profunda", 12), ("Máscara Capilar Reconstrutora", 13), ("Creme para Pentear Cachos Definidos", 14),
    ("Óleo Capilar de Argan", 15), ("Ampola Capilar de Tratamento", 16), ("Shampoo e Condicionador Babosa", None), ("Escova de Cabelo", None),
    ("Banho de Creme Pós-Química", 13), ("Fitocondicionador Reparador Argan", 12),
]


@pytest.mark.parametrize("name,step", CASES)
def test_classificacao(name, step):
    found = classify(name, "")
    assert (found and found[0]) == step


def test_nomes_limpos():
    assert tidy("COSRX Advanced Snail 92 All in One Cream_CPNP 100g", "COSRX") == "Advanced Snail 92 All in One Cream"
    assert tidy("[Official] Relief Sun: Rice (SPF50+ PA++++) 50ml", "Beauty of Joseon") == "Relief Sun: Rice SPF50+"
    assert tidy("HIDRATANTE FACIAL 50 G", "X") == "Hidratante Facial"


def test_foto_pequena():
    assert small("https://x.vteximg.com.br/arquivos/ids/218495/Vetor copiar.jpg?v=1") == "https://x.vteximg.com.br/arquivos/ids/218495-240-auto/Vetor%20copiar.jpg?v=1"
    assert small("https://cdn.shopify.com/s/files/a.png?v=1&width=900") == "https://cdn.shopify.com/s/files/a.png?v=1&width=240"


def test_nome_de_farmacia():
    assert tidy("Gel de Limpeza Facial CeraVe Acne Control 227g", "CeraVe") == "Gel de Limpeza Facial Acne Control"
    assert tidy("Protetor Solar Facial La Roche Posay FPS 60 Anthelios Ultra Cover Cor 2.0 30g", "La Roche-Posay") == "Protetor Solar Facial FPS 60 Anthelios Ultra Cover com cor"
    assert tidy("Óleo Para Banho Loccitane Amêndoa 250ml", "L’Occitane") == "Óleo Para Banho Amêndoa"
    assert tidy("All Soft Redken - Condicionador300ml", "Redken") == "All Soft - Condicionador"
    assert classify("Espuma de Barbear L'Occitane", "") is None
    assert classify("Shampoo Filhotes Granado", "") is None


def test_junta_o_mesmo_produto_da_farmacia():
    rows = [{"name": n, "category": "", "image": "x", "url": n} for n in (
        "Creme Multirreparador La Roche-Posay Cicaplast Baume B5 40ml", "Multirreparador Corporal Facial Cicaplast Baume B5 La Roche-Posay 20ml",
        "Creme Multirreparador Cicaplast Baume B5 La Roche-Posay + Água Termal", "Gel de Limpeza Facial Effaclar Concentrado La Roche-Posay 60g",
        "Gel de Limpeza Facial La Roche-Posay Effaclar 60g", "Protetor Solar La Roche-Posay Anthelios Airlicium FPS30", "Protetor Solar La Roche-Posay Anthelios Airlicium FPS 70")]
    names = [name for *_, name in from_store("La Roche-Posay", rows)]
    assert len(names) == 5 and "Creme Multirreparador Cicaplast Baume B5" in names, names
    shades = [{"name": f"Protetor Solar Episol Color Pele {n} FPS 70 Mantecorp 40g", "category": "", "image": "x", "url": n} for n in ("Clara", "Morena Mais", "Negra")]
    assert [name for *_, name in from_store("Mantecorp Skincare", shades)] == ["Protetor Solar Episol Color FPS 70"]
    assert not is_bundle("Condicionador Absolut Repair Protein + Omega-9") and is_bundle("Episol Sec FPS 30 + Sacola de Praia")


def test_deixa_fora_o_que_a_loja_mistura():
    row = lambda name: {"name": name, "category": "", "image": "x", "url": name}
    assert from_store("Darrow", [row("Protetor Solar Facial Avène Ultra Fluid FPS 60")]) == []
    assert from_store("Wella Professionals", [row("Shampoo Pro Series Hidratação Wella 500ml")]) == []
    assert classify("Cronograma Capilar Completo Máscara Divine", "") is None
    assert tidy("Sabonete Odor de Rosas Phebo 90g c/3", "Phebo") == "Sabonete Odor de Rosas"


def test_fatos_saem_da_descricao_e_nao_da_etiqueta():
    def facts(name, text, **spec):
        skins, has, _, where = catalog.read_facts({"name": name, "text": text, "price": 50, "spec": spec})
        return skins, has, where

    # A etiqueta diz oleosa, e a descrição diz seca e sensível: vale a descrição.
    skins, has, where = facts("Óleo de Banho Calm 400ml", "Para quem tem pele seca, sensível ou com coceira depois do banho.", **{"Tipos de Pele": "Para Pele Oleosa", "Variações": "Sem Perfume Toque Seco"})
    assert skins == "de" and where == "body" and not set("fFM") & set(has)
    # Só a etiqueta: fica marcado como não confirmado.
    assert facts("Gel 100g", "Limpa o rosto.", **{"Tipos de Pele": "Para Pele Oleosa"})[0] == "?o"
    # Modo de usar e "não deixa a pele oleosa" não dizem para quem é.
    assert facts("Creme 50g", "Aplique sobre a pele limpa e seca. Não deixa a pele oleosa.")[0] == ""
    for text, letter in (
        ("Fórmula sem parabenos, corantes e fragrância.", "f"), ("Livre de fragrância.", "f"), ("Não possui filtros químicos e nem perfume.", "f"),
        ("As versões com e sem perfume.", ""), ("Sem sulfato fragrância suave.", "F"), ("Livre de fragrâncias artificiais.", ""), ("Possui fragrância refrescante.", "F"),
    ):
        assert "".join(set(facts("Loção 200ml", text)[1]) & set("fF")) == letter, text
    # Com a composição inteira, o perfume e o álcool aparecem nela. Álcool graxo não conta.
    listed = "Aqua, Glycerin, Cetyl Alcohol, Dimethicone, Niacinamide, Panthenol, Carbomer, Phenoxyethanol, Tocopherol, Xanthan Gum"
    assert set("fgibI") <= set(facts("Loção 200ml", "", **{"Composição": listed})[1])
    has = facts("Loção 200ml", "", **{"Composição": listed + ", Alcohol Denat., Parfum"})[1]
    assert "A" in has and "F" in has and "f" not in has
