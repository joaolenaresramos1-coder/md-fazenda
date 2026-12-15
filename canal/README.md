# Canal "Cena em Código": prévia

| Arquivo | O que é |
|---|---|
| `ANALISE_E_GUIA.md` | Análise dos 3 vídeos de referência (formato, roteiro, fala, didática, visual, som) e guia do nosso canal |
| `previa/previa-ceu-noturno.mp4` | Vídeo-prévia (1080p, ~2min35): "Como fazer um céu noturno de anime com Claude Code" |
| `previa/thumbnail.jpg` | Thumbnail da prévia |
| `previa/src/roteiro.json` | Roteiro, uma fala por linha (`tts` = grafia para a pronúncia) |
| `previa/src/noite.js` | Motor da cena (tudo em código) |
| `previa/src/index.html`, `video.js` | Slides e linha do tempo, presos às falas |
| `skills/ceu-noturno/` | A "skill grátis" prometida no vídeo |

## Como gerar o vídeo de novo

Precisa de Python 3, Node, Playwright (Chromium) e ffmpeg.

```bash
pip install piper-tts numpy
python3 -m piper.download_voices pt_BR-faber-medium
cd canal/previa
python3 src/tts.py src/roteiro.json pt_BR-faber-medium.onnx build/voz      # narração + timeline.json
node src/render.js build/voz/timeline.json build/frames 30 4               # frames (4 processos)
python3 src/audio.py build/voz/timeline.json build/trilha.wav               # trilha
ffmpeg -framerate 30 -i build/frames/f_%05d.jpg -i build/trilha.wav -c:v libx264 -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest previa-ceu-noturno.mp4
```

Para ver os slides no navegador, abra `previa/src/index.html` e chame `render(segundos)` no console.
