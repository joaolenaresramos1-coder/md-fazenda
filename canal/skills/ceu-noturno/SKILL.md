---
name: ceu-noturno
description: Cria vídeos explicativos com cenas de céu noturno estilo anime feitas 100% em código (canvas) — estrelas, via láctea, aurora em cortinas, montanhas com névoa, lago com reflexo em faixas, vaga-lumes e câmera — e renderiza em MP4 com narração e trilha. Use quando o usuário pedir uma cena noturna, céu estrelado, aurora, lago à noite, vaga-lumes, ou um vídeo nesse estilo.
---

# Céu noturno de anime → vídeo

Tudo o que foi usado no vídeo "Como fazer um céu noturno de anime com Claude Code" (canal Descodificando).

```
ceu-noturno/
  SKILL.md       este arquivo (regras e fluxo)
  noite.js       o motor da cena
  projeto/       o projeto completo do vídeo, pronto para copiar e adaptar
    index.html   estilos dos slides
    video.js     a linha do tempo: cada shot preso a uma fala
    roteiro.json uma fala por linha
    tts.py       gera a voz (Gemini, ElevenLabs ou voz offline) + timeline.json
    render.js    abre a página no Chromium e salva cada frame
    audio.py     narração + música em código + silêncio antes do plano final
    fonts/       Newsreader, DM Sans e JetBrains Mono (SIL OFL 1.1)
```

## O motor: `noite.js`

```js
Noite.draw(canvas, { t: segundos, cam: 0.3, lake: 'ripple', aurora: 1, fireflies: 1 });
```

Desenha em qualquer `<canvas>`. É determinístico: os números aleatórios vêm de uma semente fixa (`rng(seed)`), então o mesmo `t` sempre gera o mesmo frame. Por isso dá para renderizar em paralelo.

| opção | valores | efeito |
|---|---|---|
| `t` | segundos | tempo da animação |
| `cam` | 0 → 1 | câmera subindo (o chão desce e aparece mais céu) |
| `sky` | `'full'` / `'flat'` | degradê de 3 cores / preto → azul (jeito óbvio) |
| `stars`, `milky` | 0 → 1 | fração das 3.000 estrelas / via láctea |
| `sync` | `true` | todas as estrelas piscam juntas (jeito óbvio, para comparação) |
| `aurora` | 0 → 1 | força da aurora |
| `auroraMode` | `'curtain'` / `'flat'` | cortinas / faixa sólida (jeito óbvio) |
| `auroraV1` | `true` | reprodução fiel da 1ª aurora real (listras + roxa) |
| `ground`, `front` | `true` / `false` | montanhas, pinheiros e cabana / capim em primeiro plano |
| `lake` | `'ripple'` / `'mirror'` / `'none'` | faixas deslocadas / espelho (jeito óbvio) / sem lago |
| `ripple`, `lakeDark` | 0 → 1 | intensidade das faixas e do escurecimento da água |
| `fireflies`, `lumeV1` | 0 → 1, `true` | vaga-lumes / reprodução da 1ª versão real (halo enorme) |
| `shooting` | `[t0, …]` | estrelas cadentes nesses tempos |

## Regras de arte

1. **Céu:** três cores: azul-marinho no topo, violeta no meio, brilho quente no horizonte.
2. **Estrelas:** velocidade e fase próprias. Só 1 em cada 10 pisca de verdade; as outras variam no máximo 10%. Algumas "heroínas" ganham brilho em cruz.
3. **Aurora:** 3 cortinas de colunas finas, cada coluna com altura dada por senos, e cada cortina com a sua velocidade. Verde embaixo, rosa no alto, sumindo no escuro. Desenhe em ¼ da largura e da altura e amplie com `blur(2.5px)`. Colunas sobrepostas com brilho somado fazem listras.
4. **Lago:** reflexo em faixas de 2 px deslocadas por senos; quanto mais perto do espectador, maior o deslocamento. Escureça com um degradê de 18% no horizonte a 55% na frente (a água reflete menos olhando para baixo).
5. **Vaga-lumes:** caminho próprio (soma de senos lentos) e brilho `(½ + ½·sen)^2,4`, que acende devagar. Halo pequeno e centro forte; halo grande vira mancha fora de foco.
6. **Profundidade:** serras mais distantes ficam mais claras, com névoa entre as camadas. A aurora acende a borda de cada serra.

## Fluxo para fazer um vídeo

1. **Roteiro** (`projeto/roteiro.json`): uma fala curta por linha, escrita para o ouvido. Os ids começados com `p` + número viram cartões "Parte N". `gap` e `post` são pausas, e `hold: 20` garante 20 s até a próxima fala (plano final). `tts` é a grafia fonética, usada só pela voz offline.
2. **Voz:** `TTS=gemini GEMINI_API_KEY=... python3 tts.py roteiro.json voz` (ou `TTS=elevenlabs`, ou `TTS=piper PIPER_VOICE=...`). A voz nunca é esticada: a imagem se ajusta a ela.
3. **Conferir a voz:** você não consegue ouvir áudio. Transcreva cada `.wav` de volta (por exemplo, com faster-whisper) e reescreva as falas que voltarem erradas.
4. **Shots** (`projeto/video.js`): cada `shot('id_inicio', 'id_fim', build)` aparece entre duas falas. Use `L(id)` (início da fala) e `D(id)` (duração) para sincronizar.
5. **Conferir antes do render:** `node render.js voz/timeline.json checagem 30 1 "5,40,103"` renderiza só esses segundos. **Abra e olhe cada imagem.** Fonte errada, sobreposição e listras só aparecem assim.
6. **Render:** `node render.js voz/timeline.json frames 30 4`, com 4 abas em paralelo.
7. **Trilha:** `python3 audio.py voz/timeline.json trilha.wav`, depois meça o volume (`ffmpeg -af volumedetect`).
8. **Vídeo:** `ffmpeg -framerate 30 -i frames/f_%05d.jpg -i trilha.wav -c:v libx264 -crf 20 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest video.mp4`

## Armadilhas reais (aconteceram neste projeto)

- `font: 600 36px Serif` **sem aspas**: `serif` é palavra reservada do CSS, e o navegador usa uma fonte genérica sem avisar. Dê às fontes nomes que não sejam palavras-chave (aqui: `News`, `Sans`, `Mono`).
- Crossfade entre slides deixa dois títulos sobrepostos: faça o slide que sai sumir antes de o próximo entrar.
- Música baixa demais quando não há voz: meça em dB, não confie no "parece bom".

## Honestidade

Só conte como "erro real" o que realmente aconteceu. Versões de comparação criadas de propósito (`sync`, `flat`, `mirror`) devem ser apresentadas como "o jeito óbvio", nunca como "a minha primeira versão".
