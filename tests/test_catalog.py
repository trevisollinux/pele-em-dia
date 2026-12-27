import pytest

from tools.catalog import classify, small, tidy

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
