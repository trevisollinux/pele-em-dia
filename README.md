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
| `skin.js` | Testes de rosto e corpo, resumo do perfil e dias de lavagem do cabelo |
| `care.js` | Dias de uso e validade dos produtos |
| `catalog.js` | Catálogo gerado por `tools/catalog.py` |
| `picker.js` | Busca, filtros e seleção de produtos |
| `goals.js` | Dias seguidos, metas e compartilhamento |
| `account.js` | Login, sincronização e exclusão da conta |
| `sw.js`, `app.webmanifest` | Instalação no celular e uso sem internet |
| `compartilhar.jpg` | Prévia do link em redes sociais e mensagens |

As imagens e fontes estão em `public/`. As licenças das fontes acompanham os arquivos em `caveat.txt`, `dm-sans.txt` e `fraunces.txt`.

## Servidor

`server/app.py` entrega o site e guarda o diário de quem entra com o Google. Sem ele, o app funciona só no navegador.

Para desenvolver com um login simulado, com PostgreSQL disponível:

```sh
pip install -r server/requirements.txt
DATABASE_URL=postgresql://... python -m tests.dev_server
```

| Variável | Uso |
| --- | --- |
| `DATABASE_URL`, `SECRET_KEY`, `PUBLIC_URL` | Obrigatórias |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Login. O retorno autorizado é `PUBLIC_URL/api/auth/callback` |
| `CONTACT_EMAIL` | Contato na política de privacidade |
| `AMAZON_TAG` | Código de afiliado. Sem ele, o link da Amazon não aparece |

O diário fica sempre no aparelho, na chave `peleemdia.diario.v1`, e é copiado para a conta. Cada gravação informa a versão em que se baseou. Se outro aparelho gravou antes, o app junta as duas e tenta de novo, sem descartar anotações.

## Catálogo

```sh
python3 tools/catalog.py fetch   # lê as lojas oficiais e grava data/stores.json, fora do Git
python3 tools/catalog.py build   # gera public/catalog.js
```

As marcas sem loja legível usam `data/curated.json`. As ilustrações são representativas. O questionário apresenta uma estimativa sem valor diagnóstico, e as sugestões não avaliam fórmulas ou interações entre produtos.

## Hospedagem

O app fica em <https://pele.lombada.app/>. A cada push na `main`, o GitHub Actions testa e publica a imagem ARM64 em `ghcr.io/trevisollinux/pele-em-dia:<commit>`, e a troca de versão no servidor é manual. A prévia estática em <https://trevisollinux.github.io/pele-em-dia/previa/> é uma cópia de revisão em `moved/previa`, com armazenamento isolado e sem login. O endereço antigo, <https://trevisollinux.github.io/pele-em-dia/>, só redireciona, com os arquivos de `moved/`.

Ao mudar de endereço, atualize as tags `og:url` e `og:image` em `public/index.html`.
