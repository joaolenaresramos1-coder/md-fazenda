#!/bin/bash
# monta_skill.sh: copia o motor e os scripts do vídeo 4 para a skill grátis e gera o .zip.
# uso (dentro de canal/video4/src): bash monta_skill.sh
set -e
cd "$(dirname "$0")"
SK=../../skills/mapa-animado
mkdir -p $SK/projeto/erros $SK/projeto/fonts
cp mapa.js terra.js skill/viagem.js skill/faz_terra.js $SK/
for f in still.js clipe.js render.js video.js roteiro.json tts.py words.py cortar_narracao.py gemini_lote.py audio.py; do cp $f $SK/projeto/; done
# a cena e os slides leem o motor da pasta de cima, e a viagem antes do motor
sed -e 's#<script src="terra.js"></script>#<script src="../viagem.js"></script>\n<script src="../terra.js"></script>#' -e 's#src="mapa.js"#src="../mapa.js"#' cena.html > $SK/projeto/cena.html
sed -e 's#<script src="terra.js"></script>#<script src="../viagem.js"></script>\n<script src="../terra.js"></script>#' -e 's#src="mapa.js"#src="../mapa.js"#' index.html > $SK/projeto/index.html
cp erros/*.jpg $SK/projeto/erros/
cp fonts/*.woff2 ../../skills/farol-no-mar/projeto/fonts/LICENSE-*.txt $SK/projeto/fonts/
cd ../../skills && rm -f ../mapa-animado.zip && zip -qr ../mapa-animado.zip mapa-animado -x '*/timeline.js' '*/__pycache__/*'
ls -la ../mapa-animado.zip
