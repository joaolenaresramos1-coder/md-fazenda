# Vídeo 2: verificação de veracidade

Cada afirmação da narração e onde ela pode ser conferida. Código: `src/mar.js` (versão atual) e `historico/` (versões reais por que o motor passou).

## Números

| fala | o que diz | conferência |
|---|---|---|
| h3 | sete camadas | cabeçalho do `mar.js`: céu, nuvens, morros, mar, rochedo + veleiro, penhasco + farol, primeiro plano |
| h3 | mais de mil e oitocentas folhas de capim | `Mar.info()`: 1.369 no primeiro plano + 520 no topo do penhasco = 1.889 |
| c1 | degradê de sete cores | `PAL.sol.stops` tem 7 cores |
| c2 | três brilhos somados | `corCeu`: g1, g2, g3 (tamanhos 380, 110 e 52) |
| c5 | até seis passos na direção do sol | laço `for (k2 = 1; k2 <= 6; ...)`, 15 unidades por passo, para se passar do sol |
| c8 | nuvens em meia resolução, calculadas uma vez | `NW = CW / 2`; resultado guardado em `cache[k]` |
| c9 | mais de trinta e sete mil pinceladas, no céu, nas nuvens e no penhasco | `Mar.info().pinceladas` = 37.087 no modo sol (26.672 no céu e nas nuvens + 10.415 no penhasco, medido com `Mar.info().pincPen`; na lua, 37.085) |
| m1 | quase novecentos mil pixels de água a cada frame | 1920 × (1080 − 612) = 898.560, calculados em `desenhaMar` a cada frame |
| m3 | três camadas de ondas | `alturaOnda`: 3 termos de ruído com direções e velocidades diferentes |
| m6 | perto do horizonte reflete quase tudo; na frente, uns trinta por cento | `Rf = 0.28 + 0.72·exp(−dy/150)`: 1,0 no horizonte, 0,312 na borda de baixo |
| q6 | nove saliências | `ledges`: 9 grupos |
| q8 | dois fachos de luz | laço `for (const off of [0, Math.PI])` |
| q9 | mil trezentas e sessenta e nove folhas, sessenta e oito flores | `Mar.info()`: capim 1.369, flores 68 |
| q10 | vento = duas ondas lentas e um ruído | `vento = sen(...)·0,5 + sen(...)·0,6 + ruído` |
| l5 | mancha dos raios empilhada quarenta vezes | `historico/mar_v0.js`: `for (k2 = 0; k2 < 40; ...)` |
| l6 | dezesseis fachos desenhados | `PAL.sol.fachos = 16` |
| n4 | duas mil e seiscentas estrelas; a lua sobe um pouco | laço de 2.600 em `estatico`; astro em y = 552 (sol) e y = 470 (lua) |
| f2 | 1080p: menos de um terço de segundo por frame; 4K: cerca de um segundo | medido na cena em tela cheia: 240 a 289 ms por frame em 1080p e 973 a 1.145 ms em 4K |

## Erros reais (todos aconteceram e estão em `historico/`)

As imagens de erro do vídeo (`src/erros/`) foram renderizadas pelas próprias versões antigas, no instante t = 0.

| fala | erro | versão | correção |
|---|---|---|---|
| m8–m10 | mar com manchas e contorno duro (`KX = 26`, `KZ = 34 + dy·0,75`, corte `r > 250 ? 1,35 : 1`, meia resolução) | v0 | v1, v2 e v4: ondas menores, reflexo contido, brilho suave, resolução cheia |
| m11 | reflexo do veleiro espelhado na linha errada (ampulheta) | v0 | v1 |
| q4 | escorridos laranja na parede, duas vezes | v0 e v5 | v1, v7 e v9: relevo mais fraco, parede na sombra, luz nas bordas |
| q6 | tufos espalhados como papel de parede | v8 | v9: 9 saliências |
| l2–l3 | imagem leitosa: corte do bloom baixo (`brightness(0.95) contrast(2.6)`) | v0 | v1: `brightness(0.72) contrast(4.2)` |
| l4–l6 | o sol sumiu: brilho em volta do sol forte demais (`g3 = 0,8·exp(−d/46)`) e raios largos (`exp(−d/230)`) empilhados 40 vezes | v0 | v1 e v2 (brilho mais fraco) e v4 (mancha `exp(−d/110)`, mais fraca); os 16 fachos vieram na v5 |

## "O jeito óbvio" e visões didáticas (criados de propósito, não são erros)

- c4: nuvem de uma cor só (`luz: false`).
- Visões de explicação: céu sem nuvens (`nuvens: false`), só o degradê (`halo: false`), nuvem sem brilho na borda (`borda: false`), mar só com ondas, sem ondas e com o quanto reflete (`marVer`), relevo do penhasco em cores (`penVer: 'normal'`), sem pinceladas (`textura: false`), sem traços (`tracos: false`), sem bloom (`bloom: false`).

## Promessas

- h6: o vídeo 1 terminava perguntando "lua cheia sobre o mar, ou chuva de meteoros na cidade?" (`../video1/NARRACAO.txt`).
- h7 / e1–e4: a skill está em `../skills/farol-no-mar/` e no zip `../farol-no-mar.zip`, testada numa pasta limpa.
- Voz: Google Gemini TTS, voz Rami (modelo gemini-3.8-flash-tts), gerada em 8 pedidos, um por parte (`src/gemini_lote.py`), e cortada por fala aqui (`src/words.py` + `src/cortar_narracao.py`). Falas finais em `voz/rami/`.
- A narração diz só "erro" (não "erro real"). A fala m8 foi gerada de novo, sozinha, com o texto novo (na primeira, "mar" saiu embolado). Em h4, m11, q4, l2 e l4 a palavra "real"/"reais" foi cortada do áudio; cada corte foi conferido transcrevendo o resultado (faster-whisper large-v3).
- Ruído: cada bloco do Gemini terminava com ~0,15 s de chiado no volume máximo. Foi trocado por silêncio nas falas afetadas (fim de h7, a6, c9, m8, m11, q10, l7, n8, e5; começo de p1 a p6 e f1), sem mudar a duração de nenhuma fala. A trilha final foi varrida e não tem mais rajadas.
- Diferença conhecida: em h5 a voz disse "virou" no lugar de "vira" ("esse pôr do sol virou uma noite de lua cheia"); continua verdadeiro.
