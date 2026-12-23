import pytest

from tools.catalog import classify, tidy

CASES = [
    ("Relief Sun: Rice + Probiotics (SPF50+ PA++++)", 3), ("The Retinol 0.3 Cream", 2), ("Dark Spot Correcting Glow Serum", 1),
    ("Loção Hidratante Corporal Wild Radiance", 5), ("Sabonete Líquido Corporal", 4), ("Photoage Corpo FPS 50", 6),
    ("Creme Clareador para Olhos", 9), ("Lip Sleeping Mask", 7), ("Super Volcanic Pore Clay Mask – Deep Cleanse & Clear", 10),
    ("Sabonete Hialurônico + Aloe Vera + Niacinamida", 0), ("Advanced Snail 92 All in One Cream_CPNP", 2),
    ("Kit Pele Oleosa", None), ("Sérum PDRN + Protetor Oil Control", None), ("Batom Matte Rosa", None), ("Shampoo Antiqueda", None),
    ("Watermelon Glow Toner Mini", None), ("Pantufa Rosa", None),
]


@pytest.mark.parametrize("name,step", CASES)
def test_classificacao(name, step):
    found = classify(name, "")
    assert (found and found[0]) == step


def test_nomes_limpos():
    assert tidy("COSRX Advanced Snail 92 All in One Cream_CPNP 100g", "COSRX") == "Advanced Snail 92 All in One Cream"
    assert tidy("[Official] Relief Sun: Rice (SPF50+ PA++++) 50ml", "Beauty of Joseon") == "Relief Sun: Rice SPF50+"
    assert tidy("HIDRATANTE FACIAL 50 G", "X") == "Hidratante Facial"
