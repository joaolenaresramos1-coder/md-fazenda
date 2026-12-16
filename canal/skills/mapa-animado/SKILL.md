---
name: mapa-animado
description: Cria um mapa animado de viagem no estilo das cartas de navegar antigas (pergaminho queimado, linhas de rumo, rosas dos ventos, montes à pena, frota que navega deixando a rota em tinta vermelha, datas que aparecem em cada lugar) sobre uma mesa à luz de vela, feito 100% em código (canvas), e renderiza em MP4 com narração e trilha. Use quando o usuário pedir um mapa animado, uma rota de viagem, uma expedição, uma navegação histórica, um mapa antigo, ou um vídeo nesse estilo.
---

# Mapa animado de viagem → vídeo

Tudo o que foi usado no vídeo "A viagem de Cabral: mapa animado com Claude Code" (canal Descodificando).

```
mapa-animado/
  SKILL.md        este arquivo (regras e fluxo)
  mapa.js         o motor do mapa
  terra.js        o contorno da terra (Natural Earth, domínio público), do Caribe à Europa e África
  viagem.js       a viagem: lugares, datas, rota, nomes, rosas, serras  ← troque este para outra viagem
  faz_terra.js    gera outro terra.js para outra parte do mundo
  projeto/
    cena.html     o mapa sozinho, em tela cheia
    still.js      quadros soltos para olhar
    clipe.js      a viagem inteira em N segundos, para ver o movimento
    index.html    estilos dos slides do vídeo
    video.js      a linha do tempo: cada shot preso a uma fala
    roteiro.json  uma fala por linha
    tts.py        gera a voz (Gemini, ElevenLabs, voz offline ou gravação) + timeline.json
    gemini_lote.py  voz do Gemini em poucos pedidos (um por parte), cortada depois
    words.py      marca o tempo de cada palavra de uma narração (faster-whisper)
    cortar_narracao.py  corta a narração em uma fala por arquivo
    render.js     abre a página no Chromium e salva cada frame
    audio.py      narração + música em código
    erros/        quadros reais das versões com erro, usados no vídeo
    fonts/        Newsreader, DM Sans e JetBrains Mono (SIL OFL 1.1)
```

## O motor: `mapa.js`

```js
Mapa.draw(canvas, { t: segundos, prog: 0.5 });
```

Desenha em qualquer `<canvas>`. O mundo tem 1920×1080 unidades e é escalado para o tamanho do canvas. É determinístico (sementes fixas em `rng(seed)`): o mesmo `t` e o mesmo `prog` sempre dão o mesmo frame, e dá para renderizar em paralelo. As camadas que não mudam (mesa, folha, mar, terra, objetos) são calculadas uma vez (uns 4 a 5 s) e guardadas; depois cada frame leva por volta de um décimo de segundo.

| opção | valores | efeito |
|---|---|---|
| `t` | segundos | tempo: vela, poeira, ondas, velas da nau |
| `prog` | 0 → 1 | quanto da rota já foi feito. Sem `prog`, a viagem anda sozinha em `duracao` segundos (padrão 30) |
| `zoom`, `zx`, `zy` | 1 →, unidades | zoom com o ponto (zx, zy) parado |
| `q` | 1 / 2 | resolução das camadas. Use `q: 2` em zoom (com `q: 1` o zoom fica mole) |
| `rota` | 1 → | grossura da rota (use uns 1,8 para capa/miniatura) |
| `nau` | 0,95 | tamanho da nau |
| `frota` | `false` | só uma nau (sem as duas menores) |
| `luz` | `false` | sem a luz da vela (o jeito óbvio, para comparação) |
| `textura` | `false` | sem pinceladas e sem grão |
| `bloom` | `false` | sem o brilho; `bloomForca` muda a força |

Outras funções: `Mapa.proj(lon, lat)` (ponto na folha), `Mapa.folhaMundo(x, y)` (folha → mundo, com a folha girada), `Mapa.pontoRota(f)` (onde está a nau), `Mapa.fracLugar` (o `prog` de cada lugar), `Mapa.LUGARES`, `Mapa.info()` (pinceladas, pontos da costa, montes, linhas de rumo).

## A viagem: `viagem.js`

`window.VIAGEM = { titulo, subtitulo, inicio, caixa, lugares, rota, nomes, rosas, baleia, serras, rotuloLinhas }`. Cada campo está explicado no próprio arquivo. O `cena.html` e o `index.html` carregam o `viagem.js` antes do `mapa.js`. Sem `viagem.js`, o motor usa a viagem de Cabral.

- `caixa`: [lon oeste, lon leste, lat topo, lat base]. A folha fica com até 1290 de largura e encolhe se a caixa for alta. A cartela do título fica no canto de cima à esquerda: escolha a caixa para esse canto não cobrir a rota.
- `lugares`: `dia` = dias desde `inicio`; a data de cada lugar e a data da cartela saem daí. Entre dois lugares, a data da cartela é só uma divisão proporcional (não é diário de bordo): diga isso no vídeo.
- `rota`: pontos [lon, lat]. Uma curva suave (Catmull-Rom) passa por eles e é medida pelo comprimento, então a nau anda com velocidade igual. Termine no mar, não em cima da terra.
- Se a caixa sair da área do `terra.js`, gere outro: `npm i world-atlas@2 topojson-client@3` e `node faz_terra.js -80 -45 25 55 10m terra.js` (lon oeste, lat sul, lon leste, lat norte, com uma folga de uns 5 graus).

## Como o mapa é feito (regras de arte)

1. **Projeção de Mercator:** `x = lon · k`, `y = ln(tan(45° + lat/2)) · k`. É de 1569; os mapas antes disso não usavam essa conta. Se a viagem for mais antiga, diga que é uma licença.
2. **Pergaminho pixel a pixel:** ruído para a cor, borda irregular que escurece como queimada, manchas em anel (marca de copo), duas dobras no meio, e milhares de pinceladas por cima para nenhuma área ficar chapada.
3. **Mar:** aguada esverdeada; **linhas de rumo** saindo de cada rosa dos ventos em 32 direções (principais em preto, meias em verde, quartas em vermelho); **linhas d'água** em volta da costa: traço largo, apaga o miolo, repete mais fino (9 vezes).
4. **Terra:** aguada ocre com manchas, sombra por dentro da costa, costa a nanquim, montes à pena (longe dos lugares da viagem e com limite por serra), nomes, Equador e trópicos tracejados, baleia de enfeite.
5. **Moldura** com escala alternada a cada 5 graus, e cartela com o título.
6. **Rota e frota:** tinta vermelha tracejada que anda, brilho claro por baixo, esteira branca, linha que para logo atrás da nau; três naus com a cruz da Ordem de Cristo nas velas (troque se a viagem não for portuguesa). Em cada lugar, um círculo pulsa e a data aparece.
7. **Mesa:** madeira em tábuas, duas folhas velhas por baixo, pena e tinteiro, compasso, astrolábio, ampulheta, corda fora de foco no canto (profundidade).
8. **Luz:** a vela é a única luz: escurece o longe, esquenta o perto, tremula com ruído; poeira brilhando perto da chama, fio de fumaça, bloom, vinheta e grão.

## Fluxo para um vídeo

1. **Mapa primeiro.** Troque o `viagem.js` e olhe quadros soltos: `node still.js quadros 'a={"prog":0.6}' 'b={"prog":1,"zoom":2,"zx":560,"zy":900,"q":2}'`. Olhe também reduzido a 320×180: tem que funcionar como miniatura (engrosse a rota com `rota: 1.8`).
2. **Roteiro** (`roteiro.json`): uma fala curta por linha, escrita para o ouvido. Ids `p` + número viram cartões "Parte N". `gap`/`post` são pausas. `tts` é a grafia fonética para a voz offline.
3. **Voz:** `TTS=gemini GEMINI_API_KEY=... python3 tts.py roteiro.json voz` (ou `elevenlabs`, `piper`). Com o Gemini, prefira `gemini_lote.py`: um pedido por parte do roteiro, nunca o texto inteiro de uma vez; depois `words.py` + `cortar_narracao.py` + `TTS=gravada python3 tts.py roteiro.json voz`. O plano grátis tem poucos pedidos por dia por modelo.
4. **Conferir a voz:** transcreva cada `.wav` de volta e compare com o texto.
5. **Shots** (`video.js`): `shot('id_inicio', 'id_fim', build)`; `L(id)` é o início da fala e `D(id)` a duração. `Z(x, y, largura)` dá o zoom que mostra o recorte do mundo que começa em (x, y). A viagem anda no ritmo da fala: veja `progViagem(t)`.
6. **Conferir antes do render:** `node render.js voz/timeline.json checagem 30 1 "5,40,103"` e **abra cada imagem**.
7. **Render:** `node render.js voz/timeline.json frames 30 4`, depois `python3 audio.py voz/timeline.json trilha.wav` e
   `ffmpeg -framerate 30 -i frames/f_%05d.jpg -i trilha.wav -c:v libx264 -crf 19 -pix_fmt yuv420p -c:a aac -b:a 192k -af loudnorm=I=-14 -shortest video.mp4`

## Armadilhas reais (aconteceram neste projeto)

- **Página vazia:** `-x ** 2` não é aceito pelo JavaScript ("Unary operator used immediately before exponentiation"). Escreva `-(x ** 2)`.
- **Primeira versão:** Lisboa colada na borda de cima, o compasso em cima do Mediterrâneo, montes demais cobrindo um nome, nau pequena, data fora da cartela. Ajuste a `caixa`, deixe os objetos na mesa, afaste os montes dos lugares e limite por serra.
- **Nomes em cima da terra:** dê a cada lugar o seu `dx`/`dy`, do lado do mar.
- **Frota embolada** e a linha vermelha atravessando as velas: afaste as naus e pare a linha logo atrás da nau da frente.
- **Frota parada em cima da terra** e a última data apagada: termine a rota no mar e deixe a data aparecer por inteiro.
- **Dado histórico misturado:** o rótulo dizia "Porto Seguro, 22 de abril", mas no dia 22 eles avistaram o Monte Pascoal; o porto foi achado no dia 24. Confira cada data na fonte.
- **Zoom mole** com `q: 1`, e rota fina demais na miniatura.

## Honestidade

Só chame de "erro" o que realmente aconteceu (na narração, diga só "erro"). Visões criadas de propósito para comparar (`luz: false`, `textura: false`) são "o jeito óbvio" ou "visão didática". Diga o que é aproximado: a rota em mar aberto, a data entre dois lugares, a projeção de Mercator antes de 1569.
