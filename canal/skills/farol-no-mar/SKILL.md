---
name: farol-no-mar
description: Cria cenas de pôr do sol ou de lua cheia sobre o mar, com farol, penhasco, veleiro, capim e flores, feitas 100% em código (canvas), e renderiza em MP4 com narração e trilha, ou em loop sem texto (1080p ou 4K). Use quando o usuário pedir um mar, pôr do sol, lua cheia, farol, praia, um vídeo nesse estilo, ou um loop de fundo para música.
---

# Pôr do sol no mar (e lua cheia) → vídeo

Tudo o que foi usado no vídeo "Pôr do sol no mar com Claude Code" (canal Descodificando).

```
farol-no-mar/
  SKILL.md        este arquivo (regras e fluxo)
  mar.js          o motor da cena: modo sol e modo lua
  projeto/
    cena.html     a cena sozinha, em tela cheia (?k=4 para 4K)
    still.js      quadros soltos para olhar
    loop.js       frames da câmera parada, para um loop
    fazloop.py    junta os frames num MP4 que emenda o fim no começo
    index.html    estilos dos slides do vídeo
    video.js      a linha do tempo: cada shot preso a uma fala
    roteiro.json  uma fala por linha
    tts.py        gera a voz (Gemini, ElevenLabs, voz offline ou gravação) + timeline.json
    words.py      marca o tempo de cada palavra de uma narração gravada (faster-whisper)
    cortar_narracao.py  corta a narração gravada em uma fala por arquivo
    render.js     abre a página no Chromium e salva cada frame
    audio.py      narração + música em código
    erros/        quadros reais das versões antigas do motor, usados no vídeo
    fonts/        Newsreader, DM Sans e JetBrains Mono (SIL OFL 1.1)
```

## O motor: `mar.js`

```js
Mar.draw(canvas, { t: segundos, modo: 'sol' });   // ou modo: 'lua'
```

Desenha em qualquer `<canvas>`. O mundo tem 1920×1080 unidades e é escalado para o tamanho do canvas; com o canvas maior que 2000 px de largura, as camadas são calculadas em 4K. É determinístico: os números aleatórios vêm de sementes fixas (`rng(seed)`), então o mesmo `t` sempre gera o mesmo frame e dá para renderizar em paralelo.

| opção | valores | efeito |
|---|---|---|
| `t` | segundos | tempo da animação |
| `modo` | `'sol'` / `'lua'` | troca a paleta inteira: pôr do sol ou noite de lua cheia com 2.600 estrelas |
| `pan`, `zoom`, `zx`, `zy` | -1 → 1, 1 →, unidades | câmera: passeio lateral com paralaxe, zoom em volta do ponto (zx, zy) |
| `camadas` | 1 → 7 | quantas camadas desenhar (1 = só o céu … 7 = cena inteira) |
| `luz` | `false` | sem luz: nuvem de uma cor só e pedra chapada (o jeito óbvio, para comparação) |
| `textura` | `false` | sem pinceladas, relevo e tufos |
| `bloom`, `raios`, `barco`, `tracos` | `false` | desliga o brilho, os raios do sol, o veleiro, os traços e brilhos na água |
| `vento` | 0 → | força do vento no capim (1 = normal) |
| `nuvens`, `halo`, `borda` | `false` | visões didáticas: céu sem nuvens, só o degradê, nuvem sem o brilho da borda |
| `marVer` | `'ondas'` / `'espelho'` / `'fresnel'` | visões didáticas do mar: só as ondas, reflexo sem ondas, quanto a água reflete |
| `penVer` | `'normal'` | visão didática do penhasco: a direção de cada ponto do relevo, em cores |

`Mar.info()` devolve as contagens (pinceladas, folhas de capim, flores, traços, poeira). `Mar.PAL` tem as duas paletas.

## Como a cena é feita (regras de arte)

1. **Céu**, pixel a pixel e uma vez só: degradê de 7 cores, mais frio longe do sol; três brilhos somados em volta do sol (tamanhos 380, 110 e 52) e o disco.
2. **Nuvens**, em meia resolução e uma vez só: elipses misturadas com ruído. A luz vem de até 6 passos de 15 unidades na direção do sol, somando a nuvem do caminho: muita nuvem = sombra roxa, pouca = laranja. A borda fina perto do sol ganha brilho extra.
3. **Pinceladas** por cima de céu, nuvens e penhasco: cada uma pega a cor que já está ali e espalha um pouco.
4. **Mar**, pixel a pixel e a cada frame: 3 camadas de ondas; a inclinação da água escolhe onde o reflexo olha no céu (o reflexo é o próprio céu invertido); perto do horizonte a água reflete quase tudo, na frente cerca de 30%. Por cima: coluna de brilho, traços de onda e brilhos em cruz.
5. **Penhasco**, pixel a pixel e uma vez só: ruído → relevo → direção de cada ponto → luz do sol (de trás), do céu (de cima) e do mar (de baixo). Com o sol atrás, a parede fica na sombra e a luz só nas bordas. Tufos agrupados em saliências.
6. **Farol** vetorial, com dois fachos girando e um clarão quando um deles aponta para a câmera.
7. **Primeiro plano:** capim com folhas individuais, flores, pedras; vento = 2 senos lentos + ruído.
8. **Acabamento:** bloom (cópia pequena só com o que é claro, borrada e somada), contraste, vinheta e grão.

## Fluxo para um vídeo

1. **Cena primeiro.** Mude a cena (`mar.js`) e olhe quadros soltos: `node still.js quadros 'a={"t":0}' 'b={"t":3,"modo":"lua"}'`. Olhe também reduzida a 320×180: a cena tem que funcionar como miniatura.
2. **Roteiro** (`roteiro.json`): uma fala curta por linha, escrita para o ouvido. Ids `p` + número viram cartões "Parte N". `gap`/`post` são pausas; `hold: 22` dá 22 s até a próxima fala (plano final). `tts` é a grafia fonética, só para a voz offline.
3. **Voz:** `TTS=gemini GEMINI_API_KEY=... python3 tts.py roteiro.json voz` (ou `elevenlabs`, `piper`). Narração gravada por você (mono, 16 bits): `python3 words.py gravacao.wav palavras.json` (marca o tempo de cada palavra com faster-whisper), `python3 cortar_narracao.py roteiro.json gravacao.wav palavras.json voz` e depois `TTS=gravada python3 tts.py roteiro.json voz`.
4. **Conferir a voz:** você não ouve áudio. Transcreva cada `.wav` de volta (por exemplo, com faster-whisper) e reescreva as falas que voltarem erradas.
5. **Shots** (`video.js`): `shot('id_inicio', 'id_fim', build)`; `L(id)` é o início da fala e `D(id)` a duração.
6. **Conferir antes do render:** `node render.js voz/timeline.json checagem 30 1 "5,40,103"` e **abra cada imagem**.
7. **Render:** `node render.js voz/timeline.json frames 30 4`, depois `python3 audio.py voz/timeline.json trilha.wav` e
   `ffmpeg -framerate 30 -i frames/f_%05d.jpg -i trilha.wav -c:v libx264 -crf 19 -pix_fmt yuv420p -c:a aac -b:a 192k -af loudnorm=I=-14 -shortest video.mp4`

## Loop sem texto (fundo para música)

```bash
node loop.js loop_frames 22 '{"modo":"lua"}'            # 20 s de loop + 2 s para emendar
python3 fazloop.py loop_frames loop_lua.mp4 20 2
K4=1 node loop.js loop_frames_4k 22 '{"modo":"sol"}'    # 4K (3840x2160): cerca de 1 s por frame
```

O loop emenda porque os últimos 2 s são misturados nos 2 primeiros (crossfade).

## Armadilhas reais (aconteceram neste projeto)

- O áudio do Gemini TTS chegou com uma rajada de chiado no volume máximo no fim de cada pedido (~0,15 s). Depois do corte por fala, ela aparece no fim de uma fala e no começo da seguinte. `gemini_lote.py` já troca essa rajada por silêncio; confira com uma varredura antes do render (janelas de 10 ms com volume alto e muitos cruzamentos de zero).
- **Mar manchado:** ondas grandes demais, reflexo olhando longe demais e um corte seco no brilho (`r > 250 ? 1.35 : 1`) desenham contornos. Use ondas menores, um brilho que sobe suave (`smooth`) e resolução cheia.
- **Veleiro ampulheta:** o reflexo precisa ser espelhado na linha d'água do próprio objeto.
- **Escorridos laranja na parede** (duas vezes): relevo forte demais com luz de trás. Deixe a face na sombra e acenda só as bordas.
- **Tufos como papel de parede:** espalhados por igual ficam artificiais; agrupe em poucas saliências.
- **Imagem leitosa:** o corte do bloom baixo demais deixa tudo passar. Suba o corte.
- **O sol sumiu:** brilho em volta do sol forte demais + mancha dos raios larga e empilhada 40 vezes estouram a região. Enfraqueça os dois.
- As versões antigas estão no repositório do canal, em `video2/historico/`.

## Honestidade

Só chame de "erro" o que realmente aconteceu (na narração, diga só "erro"). Visões criadas de propósito para comparar (`luz: false`, `textura: false`, `nuvens`, `halo`, `borda`, `marVer`, `penVer`) são "o jeito óbvio" ou "visão didática", nunca "a minha primeira versão".
