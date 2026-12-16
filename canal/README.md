# Canal "Descodificando"

## 🎬 Vídeo 1, pronto para publicar: `video1/`

| Arquivo | O que é |
|---|---|
| `video1/ceu-noturno-anime-claude-code.mp4` | Vídeo completo (6min47, 1080p) com a narração gravada (`video1/voz/narracao-original.wav`) |
| `video1/ROTEIRO_NARRACAO.md` | Roteiro de narração, separado por partes, uma fala por linha |
| `video1/DESCRICAO_YOUTUBE.txt` | Descrição pronta, com capítulos (cole o link da skill no lugar indicado) |
| `video1/thumbnail.jpg` | Thumbnail |
| `ceu-noturno.zip` | **A skill grátis**: o arquivo que vai no link da descrição |
| `VERIFICACAO.md` | O que é verdade no que foi ensinado, e o que estava errado na prévia |
| `ANALISE_E_GUIA.md` | Análise do canal de referência e guia do nosso canal |
| `previa/` | Prévia antiga, **não publicar** (tem afirmações erradas, veja `VERIFICACAO.md`) |

## 🎬 Vídeo 2, pronto para publicar: `video2/`

Farol no mar: pôr do sol e lua cheia com o mesmo código. Vídeo `video2/farol-no-mar-claude-code.mp4` (7min03, 1080p, voz Rami),
`video2/NARRACAO.txt`, `video2/TITULO.txt`, `video2/DESCRICAO_YOUTUBE.txt`, `video2/VERIFICACAO.md`,
skill grátis `farol-no-mar.zip`, loops sem texto em `video2/loops/`. Detalhes em `video2/README.md`.

## 🌠 Vídeo 3, em andamento: `video3/`

Chuva de meteoros na cidade. Cena pronta para aprovação (`video3/capas/`). Detalhes em `video3/README.md`.

## Refazer o vídeo 1 com a voz boa (Gemini ou ElevenLabs)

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

## Usar uma narração gravada num arquivo só

```bash
cd canal/video1/src
python3 words.py ../voz/narracao-original.wav ../build/palavras.json   # transcrição com tempo por palavra (faster-whisper)
python3 cortar_narracao.py roteiro.json ../voz/narracao-original.wav ../build/palavras.json ../build/voz
TTS=gravada python3 tts.py roteiro.json ../build/voz
```

Depois siga os passos de render, áudio e ffmpeg acima.
