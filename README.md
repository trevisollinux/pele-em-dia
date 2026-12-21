# Pétala

Diário de skincare em português com calendário semanal, lista de cuidados de manhã e à noite, prateleira de produtos e registro diário.

## Executar localmente

Na raiz do repositório, com Python 3 instalado, execute

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory public
```

Abra [o Pétala no navegador](http://127.0.0.1:8080). O projeto usa HTML, CSS e JavaScript sem dependências de compilação.

## Estrutura

| Arquivo em `public/` | Função |
| --- | --- |
| `index.html`, `style.css` | Página e estilos responsivos |
| `app.js` | Rotina, preferências, prateleira e diário |
| `skin.js` | Questionário de quatro perguntas e estimativa de tipo de pele |
| `catalog.js` | Seleção inicial de 275 produtos de 56 marcas |
| `picker.js` | Busca, filtros e seleção de produtos |

As imagens e fontes estão em `public/`. As licenças das fontes acompanham os arquivos em `caveat.txt`, `dm-sans.txt` e `fraunces.txt`.

## Dados e limites

As informações ficam no armazenamento local do navegador, na chave `petala.diario.v1`. Cada endereço de hospedagem tem seu próprio armazenamento. As anotações e os dados de uso da versão original não acompanham o código.

O catálogo é estático e as ilustrações são representativas. O questionário apresenta uma estimativa sem valor diagnóstico. As sugestões não avaliam fórmulas ou interações entre produtos.

## Hospedagem

A raiz para um servidor de arquivos estáticos é `public/`. Esta cópia é independente da hospedagem original. Publicar o repositório em um endereço acessível a outras pessoas exige configurar a hospedagem e o controle de acesso separadamente.
