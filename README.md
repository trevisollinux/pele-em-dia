# Pele em Dia

Diário de cuidados com rosto, corpo, costas, cabelo e barba, em português: rotina de manhã e à noite, cronograma capilar, prateleira de produtos e registro diário.

## Executar localmente

Na raiz do repositório, com Python 3 instalado, execute

```sh
python3 -m http.server 8080 --bind 127.0.0.1 --directory public
```

Abra [o Pele em Dia no navegador](http://127.0.0.1:8080). O projeto usa HTML, CSS e JavaScript sem dependências de compilação.

## Estrutura

| Arquivo em `public/` | Função |
| --- | --- |
| `index.html`, `style.css` | Página e estilos |
| `base.js` | Datas, textos e a tabela de etapas da rotina |
| `art.js`, `arte/` | Ícones, embalagens e as pinturas de cada fruta |
| `water.js` | Reflexos de água do fundo e frutas boiando |
| `app.js` | Dados do diário e as telas Rotina, Produtos, Diário e Perfil |
| `start.js` | Primeira visita: a tela que monta a rotina e o resumo do que foi montado |
| `suggest.js` | Rotina sugerida a partir do perfil |
| `advise.js` | Sugestões de produtos, com prós e contras |
| `facts.js` | O que as lojas informam de cada produto, gerado por `tools/catalog.py` |
| `skin.js`, `hair.js` | Tipo de pele, dicas, cabelo e cronograma capilar |
| `beard.js` | Barba: como a pessoa usa, dicas e etapas |
| `back.js` | Costas: tipo de pele, dicas e etapas |
| `care.js` | Ficha do produto, dias de uso, validade e cuidados do dia |
| `catalog.js` | Catálogo gerado por `tools/catalog.py` |
| `picker.js` | Busca e escolha de produtos |
| `lens.js` | Compara o texto do rótulo com o catálogo |
| `photo.js` | Busca por foto: câmera, produtos parecidos e escolha entre a foto oficial e a da pessoa |
| `arte/produtos/` | Lugar das fotos oficiais das marcas. No repositório, só uma lista vazia |
| `goals.js` | Dias seguidos, metas e compartilhamento |
| `remind.js` | Lembretes por notificação, instruções do iPhone e agenda como alternativa |
| `move.js` | Leva o diário do endereço antigo para o novo |
| `account.js` | Login, sincronização, exclusão da conta e link da Amazon |
| `sw.js`, `app.webmanifest` | Instalação no celular e uso sem internet |
| `compartilhar.jpg` | Prévia do link em redes sociais e mensagens |

A fonte é Livvic, com a licença em `livvic.txt`.

## Identidade visual

A referência é um spa botânico: água rasa sobre cimento queimado claro, frutas em aquarela boiando e placas brancas para ler e tocar. A rodela da fruta marca o cuidado feito. Em Perfil, a pessoa escolhe entre pepino, laranja e figo. A escolha fica no aparelho, em `peleemdia.fruta.v1`, e muda as pinturas de `arte/<fruta>/` e as cores de ação em `style.css`. De noite, a luz fica quente.

Quem abre o app pela primeira vez cai direto em “Do que você quer cuidar?” e, na mesma tela, escolhe o tipo de pele do rosto, o do corpo, o das costas, o tipo de cabelo e como usa a barba. Só entra na rotina a parte que ela escolher, e não há tela de apresentação. Quem pula recebe a rotina básica pronta. As perguntas não voltam, salvo depois de apagar tudo ou sair da conta, e pele e cabelo podem ser ajustados em Perfil.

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
| `OLD_URL` | Endereço antigo, enquanto as pessoas mudam para `PUBLIC_URL`. O login vale nos dois |
| `CONTACT_EMAIL` | Contato na política de privacidade |
| `AMAZON_TAG` | Código de afiliado. Sem ele, o link da Amazon não aparece |
| `VAPID_PRIVATE_KEY` | Chave dos lembretes. Sem ela, o app oferece só a agenda do celular |

O diário fica sempre no aparelho, na chave `peleemdia.diario.v1`, e é copiado para a conta. Cada gravação informa a versão em que se baseou. Se outro aparelho gravou antes, o app junta as duas e tenta de novo, sem descartar anotações.

## Lembretes

`server/reminders.py` confere a cada 20 segundos quem tem aviso na hora e entrega pelo serviço de push do navegador. O aparelho informa os horários, quantos cuidados há em cada dia da semana e quantos faltam hoje. Nome de produto e anotação não vão junto. Rotina feita não gera aviso, e 14 dias sem abrir o app pausam os envios.

Gere a chave uma vez e guarde, porque trocá-la cancela as inscrições até a pessoa abrir o app de novo:

```sh
python3 -c "import secrets,base64;print(base64.urlsafe_b64encode(secrets.token_bytes(32)).rstrip(b'=').decode())"
```

No iPhone, o aviso exige o app na tela de início. Na prévia do GitHub não há servidor, e `tools/previa.js` mostra um aviso de exemplo.

## Rotina e tamanhos de tela

Na rotina, tocar no produto abre a ficha dele, e tocar no círculo marca como feito. A aba Produtos mostra também o que não aparece no dia: produtos de outros dias, fora da rotina e na hora de repor.

Enquanto a etapa não tem o produto da pessoa (`isExample`, em `public/suggest.js`), a linha da Rotina diz **Adicionar o meu**, e a ficha começa por Fotografar e Procurar pelo nome. A janela que fecha a primeira visita mostra uma dessas linhas, que já pode ser tocada.

Em **Incluir etapa**, no fim de cada período, a pessoa acrescenta um tipo de cuidado, um cuidado com nome livre ou um produto. Nada sai da rotina por causa disso. A etapa sem produto fica com `own` em `state.products`, e mudar o tipo de pele não a tira nem a troca. Fora dali, um produto da mesma etapa de um exemplo do app pergunta se entra no lugar dele ou junto. Um produto de cabelo aparece quando ela lava ou, com `free`, nos próprios dias.

A partir de `47em` de largura (computador, tablet e celular deitado), a manhã e a noite aparecem lado a lado, e o menu vai para a lateral. A medida está em `style.css` e em `wide`, no `app.js`. As medidas são em `em` para valerem também com letra grande. Nenhuma palavra ou foto deve ser cortada de 280 a 1920 pixels.

## Sugestões de produtos

`public/advise.js` escolhe até três produtos para cada etapa, um por marca, conforme o tipo de pele, o cabelo e o tratamento do cronograma. Cada um aparece com prós e contras para aquela pele. Eles ficam na **Rotina**, enquanto ela tiver exemplos, na ficha de cada exemplo, em **Minha pele** e em **Meu cabelo**.

Os fatos vêm da página de cada produto. `python3 tools/catalog.py details` lê a descrição, a composição e o preço nas lojas do Brasil e grava `data/details.json`, fora do Git. O comando `build` transforma isso em letras curtas em `public/facts.js`, na mesma ordem de `catalog.js`, e `judge`, em `advise.js`, monta as frases e a nota.

- Um pró só sai do nome, da descrição ou da composição. As etiquetas da drogaria erram muito: em dezembro de 2026, só 27% das de “Sem Perfume” batiam com a descrição.
- O que não aparece na página vira contra: “Não confirmamos se tem perfume”. O app nunca presume.
- “Um dos mais baratos” e “um dos mais caros” comparam o preço por ml ou grama com o dos outros da mesma etapa, no dia da leitura.
- Quando a loja não vende mais o produto ou não deixa ler a página, ele não é sugerido.

Ficam de fora ácidos, retinoides, clareadores e antiacne, que pedem orientação, além de protetores com cor, tamanhos de viagem, produtos infantis e marcas lidas só em lojas de outros países. Protetor só entra com FPS 50 ou mais. Quem tem pele sensível não recebe produto com perfume. A ordem não depende de comissão. Ao mudar as regras ou o catálogo, rode os testes e leia as listas.

As costas (`public/back.js`) não têm produtos próprios no catálogo. Elas recebem os do corpo que servem para a pele delas, e os sabonetes do rosto completam a lista, com o aviso “Feito para o rosto”. O que a pessoa escolhe para uma etapa das costas fica nas costas. **Tratamento das costas** só entra por **Incluir etapa**, porque os produtos para acne pedem orientação.

## Busca por foto

A pessoa fotografa um produto. O aparelho reduz a foto, tira os dados dela e a envia a `POST /api/photo`. `server/photos.py` lê o texto do rótulo com o [RapidOCR](https://github.com/RapidAI/RapidOCR), que roda no próprio servidor, e devolve cada linha com a posição. A foto não é gravada, registrada nem enviada a outro serviço.

No aparelho, `public/lens.js` compara o texto com o catálogo. Palavras raras, como o nome da linha, pesam mais que "hidratante", e uma marca lida na foto afasta as outras. A pessoa escolhe entre os mais parecidos. O produto entra com a foto oficial, e o app pergunta se ela prefere a dela.

Quem fotografa um pote de cima confunde o sensor do celular, e a foto chega deitada. O leitor sabe para que lado estão as letras: a resposta traz em `turn` quantos graus girar, e o app põe a foto em pé. Creamy e Ollie escrevem o próprio nome na vertical, por isso o giro só acontece quando a maior parte das letras concorda. Para o resto, há o botão Girar.

Quando nenhuma marca aparece na leitura, o app manda a foto outra vez, virada de lado, porque o leitor erra nomes grandes na vertical. Essa segunda leitura também conta na cota do dia. Na Ollie, o nome vertical diz para que lado a foto está (`tallNames`, em `photo.js`).

O servidor lê uma foto por vez, em alguns segundos, e usa perto de 400 MB de memória. Há um limite diário por pessoa e no total.

## Catálogo

```sh
python3 tools/catalog.py fetch   # lê as lojas de SOURCES e grava data/stores.json, fora do Git
python3 tools/catalog.py details # lê descrição, composição e preço e grava data/details.json, fora do Git
python3 tools/catalog.py build   # gera public/catalog.js e public/facts.js
python3 tools/catalog.py photos  # baixa as fotos das marcas de data/photos.json para data/fotos
```

A foto de um produto pertence à marca. Só entram as das marcas listadas em `data/photos.json`, no formato `{"Marca": "situação da autorização"}`. As fotos ficam fora do Git: `data/fotos` é copiada para o servidor, que a monta em `public/arte/produtos`. `data/photos_skip.json` tira fotos avulsas, como as que mostram um rosto. Para tirar uma marca, apague-a do arquivo, rode `photos` e copie de novo. Os demais produtos aparecem com a ilustração, a menos que a pessoa os fotografe.

As marcas vêm da loja oficial ou, quando ela não permite leitura automática, de uma farmácia ou loja de salão com catálogo aberto. Farmácias repetem o mesmo produto com nomes diferentes: `same_product` junta os repetidos pela linha e pelo formato. O comando `photos` precisa do Pillow para reduzir as fotos grandes. O catálogo é de marcas selecionadas e deixa de fora as populares, como as de supermercado.

As marcas sem loja legível usam `data/curated.json`. Quando os itens de lá têm `url`, o nome vem do arquivo e a foto, da página da loja, como na Principia, que chama seus produtos por códigos. As ilustrações são representativas. O questionário apresenta uma estimativa sem valor diagnóstico, e as sugestões não avaliam interações entre produtos.

## Hospedagem

O app fica em <https://pele.unusual-apps.com/>. O endereço anterior, `pele.lombada.app`, continua no ar para as pessoas levarem o diário. A prévia em <https://trevisollinux.github.io/pele-em-dia/previa/> mostra a versão da `main`, sem login e com dados separados. Com `?nova` no fim do endereço, ela apaga os dados da prévia no aparelho e abre como na primeira visita. `tools/preview.sh` a monta a partir de `public/`. O endereço antigo, <https://trevisollinux.github.io/pele-em-dia/>, só redireciona, com os arquivos de `moved/`.

### Publicação

Todo PR mergeado na `main` entra no ar sozinho, em alguns minutos:

1. `server.yml` testa e monta a imagem ARM64 `ghcr.io/trevisollinux/pele-em-dia:<commit>`.
2. `publicar.yml` copia `deploy/` para a branch `producao`, com esse commit.
3. O Argo CD do servidor confere a `producao` a cada minuto, guarda uma cópia do banco e troca a versão. A anterior só sai quando a nova responde.
4. `publicar.yml` confere a versão em `/healthz`. Se ela não aparecer em 12 minutos, a `producao` volta para a anterior e o GitHub avisa por e-mail.

Push direto na `main`, sem PR, muda só a prévia. Para publicar a `main` ou voltar a um commit anterior, rode **Publicar no servidor** em Actions. A branch `producao` é escrita só pelo robô: mude os arquivos em `deploy/`, na `main`. O que fica fora daqui, como volumes, permissões e o próprio Argo CD, está no repositório `unusual-kube`.

Ao mudar de endereço, atualize as tags `og:url` e `og:image` em `public/index.html`.
