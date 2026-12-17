# Vídeo 4: verificação de veracidade

Cada afirmação da narração e onde ela pode ser conferida. Código: `src/mapa.js` (motor) e `src/video.js` (slides). Números internos: `Mapa.info()`.

## As imagens de erro (`src/erros/`)
Todas são renders reais feitos durante a produção (recuperados da conversa de produção, não refeitos):
| arquivo | o que é |
|---|---|
| `v1.jpg` | a primeira versão que apareceu na tela |
| `v2.jpg` | a segunda versão (nomes batendo na terra) |
| `teste_c1.jpg` | o teste aprovado pelo dono do canal ("Aprovado, pode seguir com o mapa de Cabral") |
| `frota_embolada.jpg` | as três naus emboladas, linha vermelha atravessando as velas |
| `chegada_na_terra.jpg` | a frota parada em cima da terra na chegada |

## Números
| fala | o que diz | conferência |
|---|---|---|
| b4 | 498 contornos, 66 mil pontos | `TERRA` (em `src/terra.js`) tem 498 contornos; `Mapa.info().pontosCosta` = 66.226 |
| b6 | longitude reta, latitude esticada | `proj()`: x linear na longitude, y = ln(tan(45° + lat/2)) |
| b7 | Mercator é de 1569, 69 anos depois | Gerardus Mercator publicou o mapa-múndi com essa projeção em 1569; 1569 − 1500 = 69 |
| c1 | papel calculado pixel por pixel, ruído, borda queimada | `pinta()` na camada da folha: fbm para a cor, borda escurecida |
| c2 | nove manchas em anel, duas dobras | `manchas`: `for (let i = 0; i < 9; ...)`; `dobraV` e `dobraH` |
| c3 | mais de 22 mil pinceladas, na mesa e no papel | `info().pinceladas` = 22.575 |
| c5 | 32 direções por rosa; principais em preto, do meio em verde, menores em vermelho | `for (let i = 0; i < 32; ...)`: `i % 4 === 0` preto, `i % 2 === 0` verde, o resto vermelho |
| c6 | quatro rosas, 128 linhas | `rosas` tem 4 itens; `info().rumos` = 128 |
| c8 | traço grosso, apaga o miolo, repete mais fino, nove vezes | `for (let k = 9; k >= 1; k--)`: traço `k · 6,4`, apaga com `k · 6,4 − 1,6` (`destination-out`) |
| c9 | aguada ocre, sombra por dentro da costa, montes, Linha Equinocial, Trópico de Câncer, baleia | camada da terra; `montanhas()`; laço das linhas (o Trópico de Capricórnio também é desenhado, mas a fala não diz que só há essas); `baleia` |
| d7 | cada monte longe dos lugares, cada serra com limite; 43 montes | `montanhas()`: pula ponto a menos de 90 px de um lugar e conta no máximo `qt` montes num raio de 200 px; `info().montanhas` = 43 |
| v7 | onze pontos, curva suave, velocidade igual | `rota` tem 11 pontos; `ROTA`: Catmull-Rom amostrada por comprimento |
| v10 | data entre lugares é conta proporcional | `diaDeFrac()`: interpolação linear dos dias entre dois lugares |
| v11 | a frota tinha 13 navios; no mapa são 3 | fonte histórica (13 navios na armada de 1500); `frota` desenha a nau e mais 2 |
| m5 | única luz é a vela, tremula | não há outra fonte de luz no código; `fl` (tremulação) muda a cada quadro |
| m6 | poeira perto da chama, fio de fumaça | `POEIRA` (90 partículas na região da vela); `// fumaça fina subindo` |

## Datas (fala v2–v5): Carta de Pero Vaz de Caminha, 1º de maio de 1500
- Saída de Lisboa: 9 de março. Canárias: 14 de março. Cabo Verde (ilha de São Nicolau): 22 de março.
- 22 de abril: avistam um monte alto, chamado Monte Pascoal.
- 24 de abril: acham um arrecife com um porto dentro, "muito bom e muito seguro" (Porto Seguro).
- A carta é datada "deste Porto Seguro, da vossa Ilha de Vera Cruz". Por isso o mapa escreve ILHA DE VERA CRUZ (a 1ª versão escrevia "Terra de Vera Cruz", e o rótulo da chegada dizia "Porto Seguro, 22 de abril", que estava errado: foi trocado para Monte Pascoal).
- Mestre João (m3): o físico e astrônomo da armada escreveu ao rei em 1º de maio de 1500, contando que mediu a altura do sol com o astrolábio no Brasil.
- Aproximações ditas na narração: o caminho no meio do oceano (v6) e as datas entre dois lugares (v10).

## Erros (todos aconteceram)
| fala | erro | onde ver | correção |
|---|---|---|---|
| d1–d2 | a página abriu vazia: "Unary operator used immediately before exponentiation expression" | log da produção (`node still.js` → "ERRO NA PÁGINA") | parênteses em 3 contas: `Math.exp(-(((d - 1) / 0.06) ** 2))`, e as duas dobras `dobraV`/`dobraH` |
| d3–d5 | Lisboa colada na borda, compasso sobre o Mediterrâneo, montanhas cobrindo o nome de Porto Seguro, nau pequena, data fora da cartela | `erros/v1.jpg` | caixa de −80…40 (topo 41,6°) para −73…32 (topo 46°); folha de 1620 para 1290 px; compasso para a mesa; montes longe dos lugares e com limite; nau maior; data dentro da cartela |
| d8–d9 | nomes batendo na terra (Lisboa sobre a Espanha; Canárias e Cabo Verde sobre a costa da África) | `erros/v2.jpg` | cada lugar com `dx`/`dy` próprio, do lado do mar |
| m7–m8 | naus emboladas e linha vermelha atravessando as velas | `erros/frota_embolada.jpg` | naus afastadas; a rota para em `f − 0,008`, logo atrás da nau da frente |
| m9 | frota parada em cima da terra | `erros/chegada_na_terra.jpg` | último ponto da rota movido para o mar (−36,3; −16,5) |

## "O jeito óbvio" e visões didáticas (não são erros)
- b6: a grade de Mercator dos slides é um esquema, não o mapa.
- c7–c8: o recorte com os anéis sendo feitos um a um é uma demonstração desenhada nos slides com o mesmo método do motor.
- b1: a lista de formatos (mapa animado, 3D, gráficos, Shorts) resume a pesquisa feita na conversa de produção (`canal/PESQUISA_ESTILOS.md`).

## Promessas
- m1: o dono do canal aprovou o tema e escolheu a capa da mesa inteira ("Usa a capa da mesa inteira e segue pro roteiro"); a regra da cena rica está no `CLAUDE.md`, seção 2.
- f1–f3: a skill está em `../skills/mapa-animado/` e no zip `../mapa-animado.zip`. Testada numa pasta limpa: `still.js`, `clipe.js` (90 quadros) + ffmpeg, `faz_terra.js` com outra caixa (372 contornos, 63.484 pontos), uma viagem de Colombo pelo `viagem.js`, `tts.py` com voz offline (389,7 s), `render.js` (quadros de checagem) e `audio.py`.
- h5 e f4: pedido de like, inscrição e comentário, sem prometer nada além disso.

## Voz
- Google Gemini TTS, voz Rami (modelo gemini-3.8-flash-tts), gerada em 7 pedidos, um por parte (`src/gemini_lote.py`; blocos em `voz/lote/`), e cortada por fala aqui (`src/words.py` + `src/cortar_narracao.py`).
- Erro da voz: no bloco 2 a voz repetiu as falas b7 e b8 duas vezes. A repetição (85,95 s a 98,0 s da narração bruta, `voz/lote/narracao_bruta.wav`) foi cortada; ficou a primeira leitura de cada fala.
- Conferência: a narração inteira foi transcrita (faster-whisper) e comparada com o roteiro; as diferenças são de grafia (números em algarismos, "Clode", "nal"/"naos" por "nau"/"naus", "para" por "pra"). Trechos ouvidos de perto com o modelo large-v3: b7, b8, p2, c1, v3 saíram certos; em v4 a voz disse "acharam **o** porto abrigado" no lugar de "um porto abrigado" (o sentido continua verdadeiro); "Pascoal" é transcrito como "Pascual"/"Pasqual".
- Ruído: varredura em janelas de 10 ms (pico > 0,95, ou volume alto com muitos cruzamentos de zero) nas 60 falas: nenhuma rajada.
- Duração da narração montada: 359,4 s (5 min 59 s).
