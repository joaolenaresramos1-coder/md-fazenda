# Vídeo 7: Como fazer anime só com código (Claude Code)

Uma cena de anime feita só com código: um fim de tarde numa passagem de trem na beira do mar, e a Aoi (personagem original) olhando o sol. O vídeo ensina as regras de desenho que dão cara de anime e mostra como cada uma virou código. Este vídeo não tem skill grátis.

## Entregáveis
- `como-fazer-anime-so-com-codigo.mp4`: 1920×1080, 30 fps, 6 min 42 s (402,4 s).
- `NARRACAO.txt`: o texto puro da narração (voz Rami do Gemini TTS, um pedido por parte do roteiro).
- `TITULO.txt` e `DESCRICAO_YOUTUBE.txt` (título + descrição com capítulos).
- `capas/youtube/`: as capas A e B, feitas sobre a cena aprovada (capa 2), e as miniaturas.
- `capas/`: as 4 opções de cena mostradas para aprovação.
- `VERIFICACAO.md`: cada fala conferida no código.

## Código
- `src/anime.js`: a cena inteira (`Anime.draw(cv, o)`). Opções para os slides:
  - `cel` liga e desliga a sombra, a luz e o contorno;
  - `olho` monta o olho em etapas, de 1 a 6;
  - `nuvem` monta as nuvens em etapas, de 0 a 4;
  - `luz` liga cada efeito de luz;
  - `lisa` deixa a Aoi sem "em três";
  - `trem` faz o trem passar;
  - `cam`, `zoom`, `zx` e `zy` controlam a câmera.
- `src/video.js` e `src/index.html`: os slides, presos à narração por `voz/timeline.json`.
- `src/erros/`: renders da produção salvos antes de cada correção.

## Como refazer
1. Voz:
   - `GEMINI_VOZ=Rami python3 src/gemini_lote.py src/roteiro.json voz/lote`
   - `python3 src/words.py voz/lote/narracao.wav voz/lote/palavras.json`
   - `JANELAS='{"a6":[71.0,71.7]}' python3 src/cortar_narracao.py src/roteiro.json voz/lote/narracao.wav voz/lote/palavras.json voz`
   - `TTS=gravada python3 src/tts.py src/roteiro.json voz`
2. Quadros: `node src/render.js voz/timeline.json frames 30 4` (com `FALTAM=1`, renderiza só os quadros que faltam).
3. Trilha:
   - `python3 src/audio.py voz/timeline.json voz/trilha.wav`
   - `ffmpeg -i voz/trilha.wav -af "volume=3.6dB,alimiter=limit=0.84:attack=2:release=60:level=false" -ar 48000 voz/trilha_lim.wav`
4. Vídeo: `ffmpeg -framerate 30 -i frames/f_%05d.jpg -i voz/trilha_lim.wav -c:v libx264 -crf 25 -preset slow -tune grain -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart como-fazer-anime-so-com-codigo.mp4`
5. Capas:
   - `node src/still.js capas 'cena_capa={"w":1920,"h":1080,"t":3.2,"zoom":1.5,"zx":640,"zy":398}'`
   - `node src/capa_yt.js pasta A,B`
