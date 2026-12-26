#!/bin/sh
# Monta a prévia do app em moved/previa: sem login e com dados separados dos do app publicado.
set -eu
cd "$(dirname "$0")/.."
rm -rf moved/previa
cp -R public moved/previa
cd moved/previa
sed -i "s/'peleemdia\./'peleemdia.previa./" app.js account.js art.js
cp ../../tools/previa.js .
sed -i 's#</body>#<script src="previa.js"></script>\n</body>#' index.html
sed -i 's#<title>[^<]*</title>#<meta name="robots" content="noindex">\n<title>Pele em Dia • Prévia</title>#' index.html
grep -q "'peleemdia.previa.diario.v1'" app.js
grep -q "'peleemdia.previa.conta.v1'" account.js
grep -q 'noindex' index.html
grep -q 'previa.js' index.html
