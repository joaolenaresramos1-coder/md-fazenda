# Vídeo 2: farol no mar (cena primeiro)

Estado: **pronto para publicar.**

## Entregáveis
| Arquivo | O que é |
|---|---|
| `farol-no-mar-claude-code.mp4` | Vídeo completo (7min03, 1080p), voz Rami (Google Gemini TTS) |
| `NARRACAO.txt` | Texto puro da narração |
| `TITULO.txt` | Opções de título |
| `DESCRICAO_YOUTUBE.txt` | Descrição com capítulos (cole o link da skill no lugar indicado) |
| `VERIFICACAO.md` | Cada número e cada "erro real" do vídeo, e onde conferir |
| `../farol-no-mar.zip` | **A skill grátis** (testada numa pasta limpa: cena, quadros de checagem, loop e áudio) |
| `capas/cena_por-do-sol.jpg`, `capas/cena_lua-cheia.jpg` | A cena limpa, para montar a capa |
| `loops/loop_*_20s.mp4` | Loops de 20 s sem texto (1080p; as versões 4K ficam fora do git) |
| `voz/` | Falas da narração Rami (`rami/`) e `timeline.json` usado no render |
| `historico/` | Versões antigas do motor (v0 a v9), de onde saem os erros reais mostrados |

## Refazer
```bash
cd canal/video2/src
node render.js ../voz/timeline.json /tmp/frames 30 4
python3 audio.py ../voz/timeline.json /tmp/trilha.wav
ffmpeg -framerate 30 -i /tmp/frames/f_%05d.jpg -i /tmp/trilha.wav -c:v libx264 -crf 23 -pix_fmt yuv420p -af loudnorm=I=-14:TP=-1 -c:a aac -b:a 192k -shortest ../farol-no-mar-claude-code.mp4
```

## A cena
Motor: `src/mar.js` (um arquivo, só código, nenhuma imagem externa). O mesmo código tem dois modos:
- `modo: 'sol'`: pôr do sol (roxo e laranja, sol com raios, faixa de brilho na água).
- `modo: 'lua'`: lua cheia sobre o mar (azul-marinho, estrelas, farol e janelas quentes, vaga-lumes).
  Isso responde à pergunta do fim do vídeo 1 ("lua cheia sobre o mar ou chuva de meteoros na cidade?").

Camadas (de trás para frente): céu calculado pixel a pixel · nuvens iluminadas (cada pixel "olha" na direção do sol
e soma quanta nuvem tem no caminho) · morros com névoa · mar calculado pixel a pixel a cada frame (o reflexo é o
próprio céu espelhado e torto pelas ondas) · rochedo e veleiro · penhasco com farol e casa · primeiro plano
(morro, pedras, 2.200 folhas de capim, 95 flores).
Por cima: raios de luz, gaivotas, poeira/vaga-lumes, bloom, cor, vinheta e grão.
Movimento: vento no capim, ondas, cintilação na água, facho do farol girando, onda batendo na pedra, veleiro balançando.

Desligar partes, para mostrar "antes e depois" no vídeo: `luz: false`, `textura: false`, `bloom: false`, `raios: false`, `camadas: 1..7`.

## Arquivos
- `capas/capa_1..4.jpg`: opções de capa (1280×720). `capas/todas_as_capas.jpg`: as quatro juntas.
- `capas/capas_tamanho_miniatura_320x180.png`: como ficam pequenas.
- `capas/cena_por-do-sol.jpg`, `capas/cena_lua-cheia.jpg`: a cena em 1920×1080, sem texto.
- `capas/movimento_*.mp4`: 6 segundos de cada modo, para ver o movimento.

## Comandos
```bash
cd canal/video2/src
node still.js /tmp/saida 'a={"t":2}' 'b={"t":2,"modo":"lua"}'   # quadros soltos
node thumbs.js ../capas                                            # as 4 capas
node clipe.js /tmp/frames 6 '{"modo":"lua"}'                       # frames de um trecho
```
Tempo: cerca de 1,5 s para preparar as camadas fixas (uma vez) e cerca de 0,2 s por frame em 1080p.
