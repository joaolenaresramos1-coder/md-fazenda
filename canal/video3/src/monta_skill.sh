#!/bin/bash
# monta_skill.sh: copia o motor e os scripts do vídeo 3 para a skill grátis e gera o .zip.
# uso (dentro de canal/video3/src): bash monta_skill.sh
set -e
cd "$(dirname "$0")"
SK=../../skills/chuva-de-meteoros
mkdir -p $SK/projeto/erros $SK/projeto/fonts
cp cidade.js $SK/
for f in still.js render.js video.js roteiro.json tts.py words.py cortar_narracao.py gemini_lote.py audio.py; do cp $f $SK/projeto/; done
cp ../../video2/src/loop.js ../../video2/src/fazloop.py $SK/projeto/
sed 's#src="cidade.js"#src="../cidade.js"#' cena.html > $SK/projeto/cena.html
sed 's#src="cidade.js"#src="../cidade.js"#' index.html > $SK/projeto/index.html
cp erros/*.jpg erros/*.png $SK/projeto/erros/
cp fonts/*.woff2 ../../skills/farol-no-mar/projeto/fonts/LICENSE-*.txt $SK/projeto/fonts/
cd ../../skills && rm -f ../chuva-de-meteoros.zip && zip -qr ../chuva-de-meteoros.zip chuva-de-meteoros -x '*/timeline.js' '*/__pycache__/*'
ls -la ../chuva-de-meteoros.zip
