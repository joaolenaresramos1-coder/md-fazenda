# Canal "Cena em Código"

## 🎬 Vídeo 1, pronto para publicar: `video1/`

| Arquivo | O que é |
|---|---|
| `video1/ceu-noturno-anime-claude-code.mp4` | Vídeo completo (~7min30, 1080p). **A voz é de rascunho (offline)**: refaça com a sua chave de API (passo abaixo) |
| `video1/ROTEIRO_NARRACAO.md` | Roteiro de narração, separado por partes, uma fala por linha |
| `video1/DESCRICAO_YOUTUBE.txt` | Descrição pronta, com capítulos (cole o link da skill no lugar indicado) |
| `video1/thumbnail.jpg` | Thumbnail |
| `ceu-noturno.zip` | **A skill grátis**: o arquivo que vai no link da descrição |
| `VERIFICACAO.md` | O que é verdade no que foi ensinado, e o que estava errado na prévia |
| `ANALISE_E_GUIA.md` | Análise do canal de referência e guia do nosso canal |
| `previa/` | Prévia antiga, **não publicar** (tem afirmações erradas, veja `VERIFICACAO.md`) |

## Refazer o vídeo com a voz boa (Gemini ou ElevenLabs)

```bash
cd canal/video1/src
TTS=gemini GEMINI_API_KEY=SUA_CHAVE python3 tts.py roteiro.json ../build/voz
#   ou: TTS=elevenlabs ELEVENLABS_API_KEY=SUA_CHAVE ELEVENLABS_VOICE_ID=ID python3 tts.py roteiro.json ../build/voz
node render.js ../build/voz/timeline.json ../build/frames 30 4
python3 audio.py ../build/voz/timeline.json ../build/trilha.wav
ffmpeg -framerate 30 -i ../build/frames/f_%05d.jpg -i ../build/trilha.wav -c:v libx264 -crf 20 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest ../ceu-noturno-anime-claude-code.mp4
python3 descricao.py ../build/voz/timeline.json "LINK_DA_SKILL" > ../DESCRICAO_YOUTUBE.txt   # capítulos com os tempos novos
```

Os slides se ajustam sozinhos aos tempos da voz nova.
