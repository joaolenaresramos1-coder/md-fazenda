---
name: chuva-de-meteoros
description: Cria uma cena noturna de cidade com chuva de meteoros (céu com Via Láctea, meteoros saindo de um radiante, nuvens iluminadas pela lua, skyline em camadas, baía com reflexo, ponte, balsa, terraço com personagem de perfil e galho de ipê florido), feita 100% em código (canvas), e renderiza em MP4 com narração e trilha, ou em loop sem texto (1080p ou 4K). Use quando o usuário pedir uma cidade à noite, chuva de meteoros, estrelas cadentes, skyline, uma personagem olhando o céu, um vídeo nesse estilo, ou um loop de fundo para música.
---

# Chuva de meteoros na cidade → vídeo

Tudo o que foi usado no vídeo "Chuva de meteoros na cidade com Claude Code" (canal Descodificando).

```
chuva-de-meteoros/
  SKILL.md        este arquivo (regras e fluxo)
  cidade.js       o motor da cena
  projeto/
    cena.html     a cena sozinha, em tela cheia (?k=4 para 4K)
    still.js      quadros soltos para olhar
    loop.js       frames da câmera parada, para um loop
    fazloop.py    junta os frames num MP4 que emenda o fim no começo
    index.html    estilos dos slides do vídeo
    video.js      a linha do tempo: cada shot preso a uma fala
    roteiro.json  uma fala por linha
    tts.py        gera a voz (Gemini, ElevenLabs, voz offline ou gravação) + timeline.json
    gemini_lote.py  voz do Gemini em poucos pedidos grandes (um por parte), cortada depois
    words.py      marca o tempo de cada palavra de uma narração gravada (faster-whisper)
    cortar_narracao.py  corta a narração em uma fala por arquivo
    render.js     abre a página no Chromium e salva cada frame
    audio.py      narração + música em código
    erros/        quadros reais das versões antigas do motor, usados no vídeo
    fonts/        Newsreader, DM Sans e JetBrains Mono (SIL OFL 1.1)
```

## O motor: `cidade.js`

```js
Cidade.draw(canvas, { t: segundos });
```

Desenha em qualquer `<canvas>`. O mundo tem 1920×1080 unidades e é escalado para o tamanho do canvas; com o canvas maior que 2000 px de largura, as camadas são calculadas em 4K. É determinístico: os números aleatórios vêm de sementes fixas (`rng(seed)`), então o mesmo `t` sempre gera o mesmo frame e dá para renderizar em paralelo. As camadas que não mudam são calculadas uma vez e guardadas.

| opção | valores | efeito |
|---|---|---|
| `t` | segundos | tempo da animação |
| `pan`, `zoom`, `zx`, `zy` | -1 → 1, 1 →, unidades | câmera: passeio lateral com paralaxe; zoom com o ponto (zx, zy) parado |
| `camadas` | 1 → 9 | quantas camadas desenhar (1 = só o céu … 9 = cena inteira) |
| `luz` | `false` | sem a luz da lua nas nuvens, sem bloom e sem ajuste de cor (o jeito óbvio, para comparação) |
| `textura` | `false` | sem pinceladas e sem grão |
| `via` | `false` | sem a Via Láctea |
| `vento` | `false` | galho, folhas e flores parados |
| `meteoros` | 0 → | força dos meteoros (1 = normal) |
| `bloom` | `false` | desliga só o brilho; `bloomForca` muda a força |
| `q` | 1 / 2 | resolução das camadas (2 = 4K) |

Outras funções: `Cidade.info()` (contagens: estrelas, janelas, flores, cachos, meteoros…), `Cidade.quantos(t)` (meteoros visíveis no tempo t), `Cidade.cabecas(t)` (posição de cada um), `Cidade.deck(u)` (um ponto da ponte, 0 = perto, 1 = longe), `Cidade.prof(x)` (altura dos prédios ao longo da tela). Constantes do mundo: `W`, `H`, `AGUA` (linha d'água), `PAR` (topo do parapeito), `MOON`, `RAD` (radiante), `HEROI`, `GATO`.

## Como a cena é feita (regras de arte)

1. **Céu**, pixel a pixel e uma vez só: degradê do azul quase preto ao rosa da cidade; Via Láctea numa faixa diagonal com manchas escuras de poeira; estrelas sorteadas com mais chance dentro da faixa; algumas das maiores cintilam, cada uma no seu ritmo.
2. **Meteoros:** todos saem de um radiante fora da tela (alto, à direita). Cada risco tem três partes: brilho largo e fraco, linha fina com cabeça branca, bola de luz na ponta. 110 meteoros com período, cor e tamanho próprios, mais uma bola de fogo a cada 18 s (fragmentos, cena um pouco verde, rastro que se retorce).
3. **Nuvens** iluminadas pela lua: cada pixel dá 5 passos na direção da lua e soma quanta nuvem encontra. A densidade parte de `d = -1` (longe de qualquer nuvem), nunca de 0.
4. **Cidade de longe:** 3 fileiras com névoa rosada entre elas; mais longe = mais apagada. `prof(x)` deixa os prédios altos no centro. Janelas que acendem e apagam, luzes vermelhas piscando, torre de TV.
5. **Prédios da frente:** cortina, planta, TV piscando azul, roupa na sacada, dois neons que falham. Confira se o letreiro inteiro cabe na tela.
6. **Baía:** o reflexo é a própria cidade de cabeça pra baixo, borrada pra baixo e cortada em mais de cem faixas finas; cada faixa anda pro lado com ruído (nunca com uma onda regular).
7. **Ponte** em diagonal: `deck(u)` mistura posição e tamanho. Pilares, torres iluminadas de baixo, viga treliçada, postes, dois cabos com luz ciano (diferente das lâmpadas quentes do varal).
8. **Balsa, roda-gigante, veleiro.** A balsa e o reflexo desfocado são desenhados **uma vez** numa imagem guardada; a cada frame só se cola a imagem.
9. **Personagem de perfil**, com contorno de luz: desenhe a forma na cor da luz e, por cima, a mesma forma deslocada uns 3 px na cor escura. Braços e pernas são tubos que afinam (`tubo()`), passando por ombro, cotovelo e pulso. Duas luzes: a borda fria da lua e o calor da lanterna.
10. **Ipê:** galhos que se dividem em 2 ou 3, até 4 vezes; cachos ao longo dos ramos com sombra por dentro e flores por cima; cachos do fundo mais escuros; na borda, flores em trombeta (tubo, 5 pétalas, garganta amarela). Pétalas caindo.
11. **Acabamento:** bloom (cópia pequena só com o que é claro, borrada e somada), ajuste de cor, vinheta e grão.

## Fluxo para um vídeo

1. **Cena primeiro.** Mude a cena (`cidade.js`) e olhe quadros soltos: `node still.js quadros 'a={"t":0.85}' 'b={"t":5.45,"zoom":1.8,"zx":640,"zy":700}'`. Olhe também reduzida a 320×180: a cena tem que funcionar como miniatura.
2. **Roteiro** (`roteiro.json`): uma fala curta por linha, escrita para o ouvido. Ids `p` + número viram cartões "Parte N". `gap`/`post` são pausas; `hold` dá segundos até a próxima fala (plano final). `tts` é a grafia fonética para a voz.
3. **Voz:** `TTS=gemini GEMINI_API_KEY=... python3 tts.py roteiro.json voz` (ou `elevenlabs`, `piper`). Com o Gemini, prefira `gemini_lote.py`: um pedido por parte do roteiro (não o texto inteiro de uma vez), depois `words.py` + `cortar_narracao.py` + `TTS=gravada python3 tts.py roteiro.json voz`. O plano grátis tem poucos pedidos por dia por modelo.
4. **Conferir a voz:** transcreva cada `.wav` de volta (por exemplo, com faster-whisper) e compare com o texto.
5. **Shots** (`video.js`): `shot('id_inicio', 'id_fim', build)`; `L(id)` é o início da fala e `D(id)` a duração. `Z(x, y, largura)` dá o zoom que mostra o recorte do mundo que começa em (x, y).
6. **Conferir antes do render:** `node render.js voz/timeline.json checagem 30 1 "5,40,103"` e **abra cada imagem**.
7. **Render:** `node render.js voz/timeline.json frames 30 4`, depois `python3 audio.py voz/timeline.json trilha.wav` e
   `ffmpeg -framerate 30 -i frames/f_%05d.jpg -i trilha.wav -c:v libx264 -crf 19 -pix_fmt yuv420p -c:a aac -b:a 192k -af loudnorm=I=-14 -shortest video.mp4`

## Loop sem texto (fundo para música)

```bash
node loop.js loop_frames 92 '{}'                 # 90 s de loop + 2 s para emendar
python3 fazloop.py loop_frames loop_cidade.mp4 90 2
K4=1 node loop.js loop_frames_4k 92 '{}'         # 4K (3840x2160), mais lento
```

O loop emenda porque os últimos 2 s são misturados nos 2 primeiros (crossfade). Use 90 s: é o tempo da balsa atravessar a baía (com outro tempo, ela aparece em dois lugares durante a emenda) e cabem 5 bolas de fogo.

## Armadilhas reais (aconteceram neste projeto)

- **Nuvem vazando em manchas:** a densidade começava em `0` em vez de `-1`, e o ruído somado passava do limite longe das nuvens. As nuvens pequenas do alto também pegaram o rosa da cidade e ficaram chapadas.
- **Letreiro fora da tela:** do "CAFÉ" só sobrou "CA". Olhe o quadro inteiro, não só o centro.
- **Reflexo em zigue-zague:** faixas da água movidas por uma onda regular (seno). Use ruído.
- **Duas luzes iguais:** as luzes do cabo da ponte eram brancas como as lâmpadas do varal e se misturavam. Dê a cada grupo de luz uma cor.
- **Reflexo nítido demais** parecia um segundo barco de cabeça pra baixo. Desfoque.
- **Desfoque caro:** `c.filter = 'blur(...)'` desfoca cada traço, um por um. A balsa tem dezenas de traços e cada frame passou de ~0,2 s para ~2 s. Desenhe o objeto desfocado uma vez numa imagem e cole.
- **Braços pretos:** a função do contorno trocava `fillStyle`, e os braços eram linhas (`strokeStyle`). Troque os dois.
- **Pessoa de costas** virou uma mancha com uma bola em cima. De perfil, o rosto se reconhece pelo contorno.
- **Dedo enorme e mão na perna:** confira a proporção de mãos e dedos num zoom.
- **Copa embolada no canto** com gravetos pelados: abra os galhos para dentro da tela e corte os gravetos sem flor.
- As versões antigas estão no repositório do canal, em `video3/historico/`.

## Honestidade

Só chame de "erro" o que realmente aconteceu (na narração, diga só "erro"). Visões criadas de propósito para comparar (`luz: false`, `textura: false`, `via: false`, `camadas`) são "o jeito óbvio" ou "visão didática", nunca "a minha primeira versão".
