# Vídeo 6: verificação de veracidade

Cada afirmação da narração (`src/roteiro.json`, texto puro em `NARRACAO.txt`) e onde ela pode ser conferida.
Código do jogo: `src/jogo.js` (cenário, raposa, inimigos, poderes, física `simula()`, desenho `draw()`).
A partida do vídeo: `src/partida.json` (lista de teclas). Ferramentas usadas para montá-la: `src/busca.js` e `src/plano.js`.
Erros da produção: `ERROS.md` e as imagens em `src/erros/` (quadros reais tirados durante a produção).
Este vídeo **não tem skill grátis**, a pedido do dono do canal. A narração e a descrição não falam de skill.

## Gancho
| fala | o que diz | conferência |
|---|---|---|
| h1, h2 | tudo é código; nenhuma imagem, nenhum motor de jogo; um arquivo de JavaScript desenhando num canvas | `src/jogo.js` desenha tudo com a API do canvas 2D (`bezierCurveTo`, `quadraticCurveTo`, `ellipse`, gradientes). Não carrega nenhuma imagem e não usa biblioteca de jogo |
| h3 | a partida é uma lista de teclas que o código executa, sempre igual | `simula(teclas, ate)` com passo fixo, sem número aleatório; as teclas estão em `src/partida.json` |
| h5 | pedido de like e inscrição | regra do canal (vídeo 4 em diante) |

## A ideia (parte 1)
| fala | o que diz | conferência |
|---|---|---|
| a1 | pedi um jogo de plataforma 2D | pedido "Agora ensine a criar um jogo" e a escolha "Plataforma 2D" na conversa de produção |
| a2, a3 | a 1ª versão: raposa pegando vagalumes, sem perigo; depois o pedido de inimigos, poderes e história | a 1ª versão não tinha inimigos; pedido seguinte do dono do canal: "Melhore o cenário a raposa adicione uma dificuldade ao jogo inimigos e poderes a raposa e uma história também ao jogo". A imagem da 1ª versão no vídeo é `src/erros/arvores_manchas.jpg` |
| a4, a5 | o Breu apagou a Árvore-Mãe; a Lume, com uma lanterna no pescoço, junta a luz e reacende a árvore | comentário da história no topo de `jogo.js`; `toca(c, cam, t, acesa)` acende os veios do tronco; a lanterna está no desenho da `raposa()` |
| a6 | 18 vagalumes, 3 poderes, o Breu em 3 formas (sombras, mariposas, espinhos) | `VAGALUMES` (18 itens), `SEMENTES` (pulo2, investida, clarao), `INIMIGOS` (tipos `sombra` e `mariposa`) e `ESPINHOS` |

## A floresta (parte 2)
| fala | o que diz | conferência |
|---|---|---|
| b1, b2 | camadas: céu com lua, duas cadeias de montanhas, pinheiros longe, pinheiros perto, chão, plantas da frente | `draw()`: `ceu`, duas chamadas de `montanha`, `pinheiros`, `arvores`, `chao`, `frente` |
| b3 | montanha do fundo 8 %, chão 100 %, frente 135 % | `montanha(c, cam * 0.08, …)`, o chão usa `cam`, `frente(l, cam * 1.35, …)` |
| b5 | névoa entre as camadas; frente desfocada | chamadas de `nevoa()` entre as camadas; `c.filter = blur(...)` na camada da frente |
| b6 | textura de ruído pintada só onde a camada tem tinta | `pinta(l, lc, …)` em cada camada (o slide compara `textura: false` com o normal) |
| b7 | capim folha por folha, cada folha balança no seu tempo, tomba pra fora na borda | o capim do chão é desenhado folha a folha, cada uma com fase própria no seno do vento; nas bordas dos blocos as folhas pendem para fora |
| b8 | raízes penduradas, algumas com gota de luz | `raizes()` no desenho do chão |

## A raposa (parte 3)
| fala | o que diz | conferência |
|---|---|---|
| c1 | só curvas, nenhuma imagem | `raposa()`: curvas de Bézier, quadráticas e elipses |
| c2, c3 | cada pata com coxa e canela; ângulos seguem um seno; as de trás meio ciclo atrasadas | ângulos das patas com `Math.sin(ph)`; as patas de trás usam `ph + Math.PI` (meio ciclo) |
| c4 | no ar as patas encolhem; o rabo balança com a corrida e com a velocidade de queda | pose de ar quando `!noChao`; balanço do rabo usa `corre * Math.sin(ph * 2)` e `vy` |
| c5 | a lanterna brilha mais a cada vagalume | `luz = pegos / 18` controla o brilho da lanterna e o halo |
| c6 | ela pisca de vez em quando | `pisca = ((t + 1.3) % 4.1) < 0.12` |

## O pulo (parte 4)
| fala | o que diz | conferência |
|---|---|---|
| d1 | passos fixos, 120 por segundo | `dt = 1 / 120` em `simula()` |
| d2 | gravidade 2200 px/s²; pulo começa a 760 | `FIS.gravidade: 2200`, `FIS.pulo: 760` |
| d3 | soltar o botão corta a subida | `FIS.corte: 0.45` (a velocidade de subida é multiplicada por 0,45 ao soltar) |
| d5 | o aperto fica guardado por 0,12 s | `FIS.buffer: 0.12` |
| d6 | ainda dá pra pular por 0,1 s depois da borda | `FIS.coyote: 0.1` |
| d7 | colisão em duas etapas: horizontal, depois vertical | em `simula()`: move em x e resolve, depois move em y e resolve (o trecho aparece no slide) |

## O Breu e os poderes (parte 5)
| fala | o que diz | conferência |
|---|---|---|
| e1 | as sombras vão e voltam; a posição é uma conta com o tempo, um cosseno | `posInimigo(e, t)`: `u = 0.5 - 0.5 * Math.cos(a)`; o desenho e a física usam a mesma função |
| e2 | de lado: perde um coração, é jogada pra trás, pisca; por cima: a sombra se desfaz e solta a luz | em `simula()`: dano com `FIS.invencivel: 1.3` e empurrão; pisão com `FIS.quique`; `soltaLuz()` no desenho da sombra desfeita. Clipes do slide: `SIM_DANO` (dano aos 2,11 s) e a partida |
| e3 | pulo duplo com anel de luz | `FIS.pulo2: 680`, `efeitoPulo2()` |
| e4 | investida: 0,17 s a 760 px/s sem gravidade; atravessa as sombras | `FIS.dashT: 0.17`, `FIS.dash: 760`; durante a investida a gravidade não age e a sombra comum é desfeita |
| e5 | clarão desfaz tudo a até 220 px; espera de 2,5 s | `FIS.raioLuz: 220`, `FIS.claraoEspera: 2.5` |
| e6 | sombra grande: pulo não derruba, investida não atravessa, só o clarão | `grande: true` em `INIMIGOS`; em `simula()` o pisão quica, a investida bate e volta, só o clarão desfaz. Clipes `SIM_G_PULO`, `SIM_G_DASH`, `SIM_G_LUZ` |
| e7 | caiu na água: perde um coração e volta pra última pedra-lanterna acesa | em `simula()`: queda na água tira uma vida e leva a raposa para a última de `LANTERNAS` acesa. Clipe `SIM_AGUA` (a partida sem o pulo de 7,45 s cai aos 8,02 s e volta para x 1720) |

## A partida (parte 6)
| fala | o que diz | conferência |
|---|---|---|
| g1 | a simulação recebe teclas com início, fim e qual tecla | formato `[início, fim, "tecla"]` em `src/partida.json` |
| g2 | o Claude montou a lista com um programa que testa vários momentos e fica com o melhor | `src/busca.js` (nota = vagalumes×10 + inimigos×15 + poderes×30 − danos×50 − quedas×80 + …). O slide mostra a saída real resumida de `TODOS=1 node busca.js pulo 13.9 14.6 0.02 0.2,0.4,0.6 15.3` (`src/busca_saida.js`): 108 tentativas; a de cima (14,28 s segurando 0,4 s) é a que entrou na partida |
| g3 | 18 vagalumes, 6 inimigos desfeitos, nenhum dano, a toca em 18 segundos | resultado de `simula()` com `partida.json`: 18/18 vagalumes, 6 de 7 inimigos (só a mariposa 2 fica), 0 danos, 0 quedas, chega na toca aos 18,15 s |

## Os erros (parte 7)
| fala | o que diz | conferência |
|---|---|---|
| r1 | árvores do meio enormes e chapadas, uma escondeu a lua | `ERROS.md` erro 1; imagem real `src/erros/arvores_manchas.jpg` |
| r2 | viraram pinheiros finos com fio de luz; depois a copa da árvore grande tapou a lua e foi inclinada | `ERROS.md` erros 1 e 2; imagem real `src/erros/copa_na_lua.jpg` |
| r3, r4 | rabo maior que o corpo, reto, serrilhado; peito de camisa com crachá; o rabo encolheu e subiu, o peito virou um tufo | `ERROS.md` erros 3 e 4; imagens reais `src/erros/raposa_rabo_serrote.jpg` e `raposa_rabo_corrigido.jpg` (a faixa preta da direita foi cortada) |
| r5 | mandou pular aos 14,30 s; a raposa não pulou e caiu na água | `ERROS.md` erro 6; o slide mostra linhas reais da saída de `plano.js` naquele momento (14,38 s no chão, sem pulo; 15,15 s "DANO (vidas 2), CAIU NA ÁGUA"); a seta "← o pulo de 14.30 não aconteceu" é anotação do slide |
| r6, r7 | janela de 1/120 s; 14,3 não tem valor exato; um passo dava 14,2999…, antes da janela; o seguinte caía no fim, que fica de fora | `ERROS.md` erro 6: passo 1716 = 14.299999999999999 (antes da janela), passo 1717 = 14.308333333333334 (fim exato da janela, excluído) |
| r8 | a correção foi comparar o número do passo; a partida foi montada de novo | `apertou = (i, k) => teclas.some(([a, , kk]) => kk === k && Math.round((a - t0) / dt) === i)` em `simula()` |

## Final
| fala | o que diz | conferência |
|---|---|---|
| f1 | a luz sobe pelos veios do tronco e os vagalumes pousam na copa | `toca(c, cam, t, acesa)` com `arvore` de 0 a 1 |
| f2 | sem imagem e sem motor de jogo | ver h1, h2 |
| f3 | inscrição e pergunta para os comentários | regra do canal |

## Números do vídeo final
- Duração: 6 min 17 s (377,3 s), 1920×1080, 30 fps.
- Narração: voz Rami (Gemini TTS), 9 pedidos (um por parte do roteiro), cortada aqui em 60 falas e conferida por transcrição (faster-whisper large-v3). Um corte (entre b3 e b4) caiu no lugar errado e foi refeito.
- Áudio do vídeo final: -14,1 LUFS integrado, pico -0,9 dBTP.
