# Vídeo 3: verificação de veracidade

Cada afirmação da narração e onde ela pode ser conferida. Código: `src/cidade.js` (versão atual) e `historico/` (versões reais por que o motor passou).

## As versões
| arquivo | o que é |
|---|---|
| `historico/cidade_v00.js` | o primeiro arquivo escrito pelo Claude Code (tirado da conversa de produção) |
| `historico/cidade_v0.js` | a versão que o dono do canal reprovou ("simples demais"; pessoa de costas) |
| `historico/cidade_v1.js` | a versão com o desfoque no reflexo da balsa (lenta) |
| `historico/*.jpg, *.png` | quadros renderizados durante a produção (pessoa de costas, perfil com o dedo enorme, copa embolada, luzes da ponte, reflexo da balsa) |
| `src/erros/` | as imagens de erro usadas no vídeo. `v00.jpg` foi renderizada pela própria `cidade_v00.js` (`node foto.js`), no instante t = 0,85 |

## Números

| fala | o que diz | conferência |
|---|---|---|
| h3, c3 | mais de seis mil e quinhentas estrelas; sobram 6.550 | `Cidade.info().estrelas` = 6.550 |
| h3 | cento e onze meteoros | 110 meteoros (`for (let i = 0; i < 110; ...)` em `METEOROS`) + 1 bola de fogo (`BOLA`); `info().meteoros` = 111 |
| h3 | mais de três mil e seiscentas janelas acesas | `info().janelas` = 3.677 |
| h3, g8 | mais de cento e vinte mil florzinhas | `info().flores` = 123.710 |
| c6 | radiante fora da tela, no alto, à direita | `RAD`; cada meteoro anda na direção (x − RAD.x, y − RAD.y) |
| c7 | três partes | `risco()`: brilho largo e fraco, linha fina com cabeça branca, bola de luz na ponta |
| c8 | cento e dez, cada um com seu tempo, cor e tamanho | campos `P`, `ph`, `dur`, `c`, `w`, `cauda` sorteados por meteoro |
| c8 | em média, quase sete no céu ao mesmo tempo | `Cidade.quantos(t)` medido a cada 0,1 s durante 60 s: média 6,63, máximo 15 |
| c9 | a cada dezoito segundos, uma bola de fogo; fragmentos; cena um pouco verde; rastro que se retorce | `BOLA.P = 18`; 14 fragmentos; `brilhoBola` soma verde em modo `screen` na tela toda; rastro com `sin(v·22 + idade·0,6)·idade` por 7 s |
| c10 | cinco passos na direção da lua | `corNuvem`: `for (let k = 1; k <= 5; k++) s += densN(best, x + lx·k·15, ...)` |
| c11 | um número começava em zero, quando devia começar em menos um | `densN`: `let d = 0` em `cidade_v00.js`; `let d = -1` hoje |
| d1 | três fileiras com névoa entre elas | `desenhaCidade` (cabeçalho: "3 fileiras, névoa"; "névoa entre as fileiras") |
| d2 | os mais altos no centro | `prof(x)`: soma de curvas com o pico em x = 1180 |
| d3 | janelas que acendem e apagam, luzes vermelhas piscando, torre de TV | listas `TROCA` e `PISCA`; `torre()` |
| d5 | cortina, planta, TV piscando azul, roupa no varal da sacada | `janela()`: faixa escura lateral, folhas, `TV.push`; `roupas()` nas sacadas |
| d6 | dois letreiros de neon que falham | `NEON`: "CAFÉ" e "HOTEL"; `neon()` cai para 35% quando `sin·sin > 0,92` |
| m1–m2 | reflexo = a cidade de cabeça pra baixo, mais de cem faixas finas | laço `for (let y = AGUA; y < 912; y += 2)`: (912 − 698) / 2 = 107 faixas, cada uma deslocada a cada frame |
| m4 | cada ponto da ponte mistura posição e tamanho | `deck(u) = { x: mix(-160, 1015, u), y: mix(800, AGUA + 9, u), s: mix(1, 0.42, u) }` |
| q2 | deslocada uns três pixels | `parte(..., d = 3.2)` em `pessoa()`: deslocamento (−3,2; +3,2) unidades (1 unidade = 1 pixel em 1080p) |
| q6 | tubos que afinam, passando por pontos | `tubo(k, pts, ws)`: curva Catmull-Rom com largura variando ponto a ponto |
| g2 | cada galho se divide em dois ou três, até quatro vezes | `ramo()`: `nk = 2 + (r() < 0.65 ? 1 : 0)`; o galho principal começa com `d = 4` |
| g3 | trezentos e vinte e um cachos | `info().cachos` = 321 |
| g5 | trombeta com cinco pétalas e a garganta amarela | `trombeta()` em `desenhaGalho` |
| f3, f5 | dois décimos de segundo → dois segundos → dois décimos | medido (`draw` sozinho, frames seguidos): sem o desfoque 0,19 a 0,24 s; com `filter = 'blur(1.6px)'` cerca de 2,0 s; com a imagem guardada 0,17 a 0,22 s |

## Erros (todos aconteceram)

| fala | erro | onde ver | correção |
|---|---|---|---|
| c11–c12 | nuvem vazando em manchas (`let d = 0`) e nuvens pequenas do alto chapadas de rosa | `cidade_v00.js`, `erros/v00.jpg` | `let d = -1`; nuvens do alto com mais bolhas, e o rosa da cidade só nas nuvens baixas (`· smooth(300, 430, best.yb)` em `corNuvem`) |
| d7 | o letreiro "CAFÉ" ficou pra fora da tela; só sobrou "CA" | `erros/v00.jpg`; em `cidade_v00.js` o letreiro ficava em `B.x0 + 30` do prédio da borda | letreiro fixo em x = 1642, dentro da tela |
| m3 | reflexo em zigue-zague | `cidade_v00.js`: deslocamento dominado por duas senoides regulares (`sin(y·0,23 + t·1,8) + 0,8·sin(y·0,071 − t·1,13)`, mais um ruído pequeno) | hoje o termo principal é ruído: `vn(y·0,42, t·1,3)` |
| m6 | luzes do cabo brancas, iguais às lâmpadas do varal | `cidade_v00.js` e `cidade_v0.js` ("luzes ... do cabo (brancas)"), `erros/ponte_luzes.png` | cabo com luz ciano `[120, 230, 255]` |
| m8 | reflexo da balsa nítido, parecia um segundo barco | `erros/balsa_reflexo.png` | reflexo desfocado (`cidade_v1.js`) |
| q1, q3 | braços pretos: a função trocava `fillStyle` e os braços eram linhas | `cidade_v00.js`, `silhueta()`: só `k.fillStyle = ...` | `k.fillStyle = k.strokeStyle = ...` |
| a3, q4 | de costas, a pessoa não parecia gente | `erros/v0_pessoa.png` (`cidade_v0.js`); pedido do dono do canal: "não parece nada com uma pessoa" | personagem de perfil |
| q8 | dedo enorme e mão apoiada na perna | `erros/perfil_1.png`; pedido do dono do canal: "O dedo está muito desproporcional..." | mão e dedo menores; mão da perna tirada |
| g7 | copa embolada no canto, com gravetos pelados | `erros/copa_embolada.jpg` | galhos abertos pra direita, gravetos cortados |
| f2–f5 | o desfoque deixou cada frame quase dez vezes mais lento | `cidade_v1.js` (`c.filter = 'blur(1.6px)'` na balsa, a cada frame) | balsa e reflexo desenhados uma vez em imagens (`BALSA`) e colados |

## Rodadas de pedido (a1–a5)
Três pedidos do dono do canal antes de aprovar: (1) "ainda está muito simples o cenário"; (2) "não parece nada com uma pessoa ... deixar esse ipê aí mais cheio ... melhorar aquela ponte ... o barco ... mais detalhes"; (3) "O dedo está muito desproporcional ... a segunda mão ... não ficou legal". Depois: "Aprovado, usa a capa 4".

## "O jeito óbvio" e visões didáticas (criados de propósito, não são erros)
- f1: "sem a luz" é `luz: false` (sem luz da lua nas nuvens, sem bloom, sem ajuste de cor).
- c1–c2: céu só com o degradê (`camadas: 1`, `via: false`).
- q2: os três quadros do truque da borda são uma demonstração desenhada nos slides.
- g2: a árvore de linhas é um esquema desenhado nos slides, não o ipê.

## Promessas
- h5: o vídeo 2 terminava deixando a chuva de meteoros na cidade para o próximo (`../video2/NARRACAO.txt`).
- h6 / e1–e3: a skill está em `../skills/chuva-de-meteoros/` e no zip `../chuva-de-meteoros.zip`. Testada numa pasta limpa: `still.js` (2 quadros), `tts.py` com voz offline (69 falas, 477,7 s), `render.js` (quadros de checagem dos slides), `loop.js` + `fazloop.py` (MP4 1920×1080) e `audio.py` (trilha de 482 s).
- Voz: Google Gemini TTS, voz Rami (modelo gemini-3.8-flash-tts), gerada em 8 pedidos, um por parte (`src/gemini_lote.py`; blocos em `voz/lote/`), e cortada por fala aqui (`src/words.py` + `src/cortar_narracao.py`). Falas finais em `voz/`; total da narração 443,3 s.
- Conferência da voz: cada bloco foi transcrito de volta (faster-whisper large-v3) e comparado com o texto. As diferenças foram só de grafia ("6" por "seis", "120" por "cento e vinte", "Cloud" por "Claude", "pra"/"para"). Pontos ouvidos de perto: "dezoito segundos" (c9) e "cílios" (q9) saíram certos; "saíram" (q1) só é reconhecido com o contexto da frase; em g7 o Whisper oscila entre "uns gravetos" e "os gravetos" (as duas formas são verdadeiras); em e3 a voz disse "Tá tudo explicado" no lugar de "Está".
- Ruído: o `gemini_lote.py` troca por silêncio a rajada de chiado do fim de cada pedido. A narração montada foi varrida em janelas de 10 ms (pico > 0,95 ou volume alto com muitos cruzamentos de zero): nenhuma rajada.
