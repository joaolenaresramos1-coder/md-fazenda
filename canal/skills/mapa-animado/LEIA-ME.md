# mapa-animado: skill grátis do canal Descodificando

## 1. Instalar no Claude Code

Copie esta pasta para dentro do seu projeto:

```
seu-projeto/
  .claude/
    skills/
      mapa-animado/     ← esta pasta
```

Para usar em todos os seus projetos, coloque em `~/.claude/skills/mapa-animado/`.

Depois, abra o Claude Code no projeto e peça, por exemplo: *"use a skill mapa-animado e faça o mapa da viagem de Colombo em 1492"*. O Claude lê o `SKILL.md`, troca o `viagem.js` e segue o fluxo.

## 2. Programas necessários

| programa | para quê | como instalar |
|---|---|---|
| Node.js 18+ | rodar o render | nodejs.org |
| Playwright + Chromium | abrir a página e salvar os frames | `npm i playwright` e depois `npx playwright install chromium` |
| Python 3.10+, numpy | voz e trilha | python.org, depois `pip install numpy` |
| ffmpeg | juntar frames e áudio | ffmpeg.org |
| (opcional) world-atlas e topojson-client | gerar o contorno de outra parte do mundo | `npm i world-atlas@2 topojson-client@3` |
| (opcional) piper-tts | voz offline gratuita | `pip install piper-tts` e depois `python3 -m piper.download_voices pt_BR-faber-medium` |
| (opcional) faster-whisper | conferir a voz e cortar uma narração gravada | `pip install faster-whisper` |

## 3. Só o mapa (dentro de `projeto/`)

```bash
node still.js quadros 'mapa={"prog":0.6}' 'chegada={"prog":1,"zoom":2,"zx":560,"zy":900,"q":2}'   # duas imagens 1920x1080
node clipe.js previa 20 '{}'                                       # a viagem inteira em 20 s (frames)
ffmpeg -framerate 30 -i previa/f_%04d.jpg -pix_fmt yuv420p previa.mp4
```

Para outra viagem, edite `../viagem.js` (os campos estão explicados lá). Se o mapa sair da área do `terra.js`, gere outro (na pasta da skill):

```bash
npm i world-atlas@2 topojson-client@3
node faz_terra.js -80 -45 25 55 10m terra.js
```

Para ver o mapa no navegador, abra `projeto/cena.html` e digite `go({ prog: 0.5 })` no console.

## 4. Gerar o vídeo de exemplo (dentro de `projeto/`)

```bash
# voz: escolha UMA das opções
TTS=gemini GEMINI_API_KEY=sua_chave python3 tts.py roteiro.json voz
TTS=elevenlabs ELEVENLABS_API_KEY=sua_chave ELEVENLABS_VOICE_ID=id_da_voz python3 tts.py roteiro.json voz
TTS=piper PIPER_VOICE=pt_BR-faber-medium.onnx python3 tts.py roteiro.json voz

node render.js voz/timeline.json checagem 30 1 "5,60,120"   # alguns frames soltos: OLHE antes de seguir
node render.js voz/timeline.json frames 30 4                # todos os frames, 4 abas em paralelo
python3 audio.py voz/timeline.json trilha.wav
ffmpeg -framerate 30 -i frames/f_%05d.jpg -i trilha.wav -c:v libx264 -crf 19 -pix_fmt yuv420p -c:a aac -b:a 192k -af loudnorm=I=-14 -shortest video.mp4
```

O `video.js` de exemplo é o do vídeo da viagem de Cabral: com outra viagem, os recortes e os textos dos slides precisam ser trocados (peça ao Claude).

Para ver os slides no navegador, rode o `render.js` uma vez (ele cria o `timeline.js`), abra o `index.html` e digite `render(30)` no console.

## Licenças

O código desta pasta é livre para usar e modificar. O contorno da terra (`terra.js`) vem do Natural Earth (domínio público), pelo pacote world-atlas (licença ISC). As fontes em `projeto/fonts/` estão sob a SIL Open Font License 1.1 (veja os arquivos LICENSE).
