# farol-no-mar: skill grátis do canal Descodificando

## 1. Instalar no Claude Code

Copie esta pasta para dentro do seu projeto:

```
seu-projeto/
  .claude/
    skills/
      farol-no-mar/     ← esta pasta
```

Para usar em todos os seus projetos, coloque em `~/.claude/skills/farol-no-mar/`.

Depois, abra o Claude Code no projeto e peça, por exemplo: *"use a skill farol-no-mar e faça um mar ao amanhecer"*. O Claude lê o `SKILL.md` e segue as regras e o fluxo.

## 2. Programas necessários

| programa | para quê | como instalar |
|---|---|---|
| Node.js 18+ | rodar o render | nodejs.org |
| Playwright + Chromium | abrir a página e salvar os frames | `npm i playwright` e depois `npx playwright install chromium` |
| Python 3.10+, numpy e Pillow | voz, trilha e loop | python.org, depois `pip install numpy pillow` |
| ffmpeg | juntar frames e áudio | ffmpeg.org |
| (opcional) piper-tts | voz offline gratuita | `pip install piper-tts` e depois `python3 -m piper.download_voices pt_BR-faber-medium` |
| (opcional) faster-whisper | conferir a voz e cortar uma narração gravada | `pip install faster-whisper` |

## 3. Só a cena (dentro de `projeto/`)

```bash
node still.js quadros 'sol={"t":0}' 'lua={"t":0,"modo":"lua"}'    # duas imagens 1920x1080
node loop.js loop_frames 22 '{"modo":"lua"}'                       # frames de um loop de 20 s
python3 fazloop.py loop_frames loop_lua.mp4 20 2                   # MP4 que emenda o fim no começo
K4=1 node loop.js loop_frames_4k 22 '{"modo":"sol"}'               # o mesmo em 4K (mais lento)
```

Para ver a cena no navegador, abra `projeto/cena.html` e digite `go({ t: 3, modo: 'lua' })` no console.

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

Para ver os slides no navegador, rode o `render.js` uma vez (ele cria o `timeline.js`), abra o `index.html` e digite `render(30)` no console.

## Licenças

O código desta pasta é livre para usar e modificar. As fontes em `projeto/fonts/` estão sob a SIL Open Font License 1.1 (veja os arquivos LICENSE).
