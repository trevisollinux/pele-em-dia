# Pele em Dia

Diário de skincare em português com calendário semanal, lista de cuidados de manhã e à noite, prateleira de produtos e registro diário.

## Executar localmente

Na raiz do repositório, com Python 3 instalado, execute

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory public
```

Abra [o Pele em Dia no navegador](http://127.0.0.1:8080). O projeto usa HTML, CSS e JavaScript sem dependências de compilação.

## Estrutura

| Arquivo em `public/` | Função |
| --- | --- |
| `index.html`, `style.css` | Página e estilos responsivos |
| `app.js` | Rotina, preferências, prateleira e diário |
| `skin.js` | Questionário de quatro perguntas e estimativa de tipo de pele |
| `catalog.js` | Seleção inicial de 275 produtos de 56 marcas |
| `picker.js` | Busca, filtros e seleção de produtos |
| `goals.js` | Dias seguidos, metas e compartilhamento |
| `compartilhar.jpg` | Prévia do link em redes sociais e mensagens |

As imagens e fontes estão em `public/`. As licenças das fontes acompanham os arquivos em `caveat.txt`, `dm-sans.txt` e `fraunces.txt`.

## Dados e limites

As informações ficam no armazenamento local do navegador, na chave `peleemdia.diario.v1`. Cada endereço de hospedagem tem seu próprio armazenamento. As anotações e os dados de uso da versão original não acompanham o código.

O catálogo é estático e as ilustrações são representativas. O questionário apresenta uma estimativa sem valor diagnóstico. As sugestões não avaliam fórmulas ou interações entre produtos.

## Hospedagem

O site é publicado no GitHub Pages em <https://trevisollinux.github.io/pele-em-dia/>. A cada push na `main`, o workflow `.github/workflows/pages.yml` publica o conteúdo de `public/`.

Ao mudar de endereço, atualize as tags `og:url` e `og:image` em `public/index.html`.
