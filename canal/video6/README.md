# Vídeo 6: "Como fazer um jogo de plataforma com Claude Code (só com código)"

Pedido do dono do canal: "Agora ensine a criar um jogo" (escolhas: **Plataforma 2D**, **sem skill**). Depois da 1ª versão: "Melhore o cenário a raposa adicione uma dificuldade ao jogo inimigos e poderes a raposa e uma história também ao jogo", e em seguida "Depois passe para o roteiro e o resto do vídeo".

O jogo: **Lume**. O Breu apagou a Árvore-Mãe e espalhou os vagalumes; a Lume, uma raposinha com uma lanterna no pescoço, junta os 18 vagalumes e reacende a árvore. Inimigos: sombras, mariposas, espinhos e a sombra grande. Poderes: pulo duplo, investida e clarão.

Estado: pronto. Vídeo final `jogo-de-plataforma-claude-code.mp4` (6 min 17 s, 1920×1080, 30 fps, -14 LUFS), narração com a voz Rami (Gemini TTS) em 9 pedidos, cortada aqui em 60 falas e conferida por transcrição (ver `VERIFICACAO.md`).

Entregáveis: `jogo-de-plataforma-claude-code.mp4`, `NARRACAO.txt`, `TITULO.txt`, `DESCRICAO_YOUTUBE.txt` (gerada por `src/descricao.py`), capa do YouTube em `capas/youtube/` (A: "Claude fez este jogo", B: "Jogo 2D só com código"), `VERIFICACAO.md`, `ERROS.md`. Sem skill grátis (pedido do dono).

## Jogar
`lume-jogo.html` é o jogo para jogar de verdade, num arquivo só (abre em qualquer navegador, sem internet). Teclado: ← → andam, espaço pula (segure para ir mais alto), X investida, C clarão, P pausa. No celular aparecem botões de toque. A página se monta com `python3 src/monta_jogo.py` a partir de `src/jogar.html` e `src/jogo.js`. O jogo ao vivo usa o mesmo motor (`Jogo.motor()`) que a partida do vídeo; `simula()` agora chama esse motor e dá exatamente o mesmo resultado de antes.

## Arquivos
- `src/jogo.js`: o jogo inteiro (cenário em 6 camadas, raposa, inimigos, poderes, física `simula()` a 120 passos por segundo, desenho `draw()`).
- `src/partida.json`: a partida do vídeo (lista de teclas). `src/partida.js` é a mesma lista para o navegador.
- `src/busca.js`: testa vários momentos para uma tecla e dá nota a cada um. `src/plano.js`: imprime o rastro da partida.
- `src/video.js` + `src/index.html`: os slides do vídeo, presos às falas de `src/roteiro.json`.
- `src/erros/`: imagens reais dos erros (quadros tirados durante a produção).
- `capas/c1..c4.jpg`, `capas/mini.jpg`: as opções de capa da cena; `capas/cena_capa.jpg`: o quadro usado na capa do YouTube.
- `voz/`: falas cortadas (`NN_id.wav`), `voz/lote/narracao.wav` (os 9 pedidos juntos), `palavras.json`, `timeline.json`.

## Como refazer
1. Voz: `GEMINI_VOZ=Rami python3 src/gemini_lote.py src/roteiro.json voz/lote`, depois `python3 src/words.py voz/lote/narracao.wav voz/lote/palavras.json`, `JANELAS='{"b4":[96.65,97.35]}' python3 src/cortar_narracao.py src/roteiro.json voz/lote/narracao.wav voz/lote/palavras.json voz` e `TTS=gravada python3 src/tts.py src/roteiro.json voz`.
2. Quadros: `node src/render.js voz/timeline.json frames 30 4`.
3. Trilha: `python3 src/audio.py voz/timeline.json voz/trilha.wav`, depois `ffmpeg -i voz/trilha.wav -af "volume=3.6dB,alimiter=limit=0.84:attack=2:release=60:level=false" -ar 48000 voz/trilha_lim.wav`.
4. Vídeo: `ffmpeg -framerate 30 -i frames/f_%05d.jpg -i voz/trilha_lim.wav -c:v libx264 -crf 24 -preset slow -tune grain -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart jogo-de-plataforma-claude-code.mp4`.
5. Capa: `node src/capa_yt.js pasta A,B`.
