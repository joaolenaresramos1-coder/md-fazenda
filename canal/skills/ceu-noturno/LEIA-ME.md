# ceu-noturno: skill grátis do canal Cena em Código

## 1. Instalar no Claude Code

Copie esta pasta para dentro do seu projeto:

```
seu-projeto/
  .claude/
    skills/
      ceu-noturno/     ← esta pasta
```

Para usar em todos os seus projetos, coloque em `~/.claude/skills/ceu-noturno/`.

Depois, abra o Claude Code no projeto e peça, por exemplo: *"use a skill ceu-noturno e faça uma cena de lua cheia sobre o mar"*. O Claude lê o `SKILL.md` e segue as regras e o fluxo.

## 2. Programas necessários

| programa | para quê | como instalar |
|---|---|---|
| Node.js 18+ | rodar o render | nodejs.org |
| Playwright + Chromium | abrir a página e salvar os frames | `npm i playwright` e depois `npx playwright install chromium` |
| Python 3.10+ e numpy | voz e trilha | python.org, depois `pip install numpy` |
| ffmpeg | juntar frames e áudio | ffmpeg.org |
| (opcional) piper-tts | voz offline gratuita | `pip install piper-tts` e depois `python3 -m piper.download_voices pt_BR-faber-medium` |

## 3. Gerar o vídeo de exemplo (dentro de `projeto/`)

```bash
# voz: escolha UMA das opções
TTS=gemini GEMINI_API_KEY=sua_chave python3 tts.py roteiro.json voz
TTS=elevenlabs ELEVENLABS_API_KEY=sua_chave ELEVENLABS_VOICE_ID=id_da_voz python3 tts.py roteiro.json voz
TTS=piper PIPER_VOICE=pt_BR-faber-medium.onnx python3 tts.py roteiro.json voz

node render.js voz/timeline.json checagem 30 1 "5,60,120"   # alguns frames soltos: OLHE antes de seguir
node render.js voz/timeline.json frames 30 4                # todos os frames, 4 abas em paralelo
python3 audio.py voz/timeline.json trilha.wav
ffmpeg -framerate 30 -i frames/f_%05d.jpg -i trilha.wav -c:v libx264 -crf 20 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest video.mp4
```

Para ver os slides no navegador, rode o `render.js` uma vez (ele cria o `timeline.js`), abra o `index.html` e digite `render(30)` no console.

## Licenças

O código desta pasta é livre para usar e modificar. As fontes em `projeto/fonts/` estão sob a SIL Open Font License 1.1 (veja os arquivos LICENSE).
