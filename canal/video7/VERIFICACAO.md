# Vídeo 7: verificação de veracidade

Cada afirmação da narração, com onde ela pode ser conferida. Os números de linha são de `src/anime.js`.

## Gancho
| Fala | Conferência |
|---|---|
| "Essa cena de anime é código… nenhuma imagem, nenhum desenho feito à mão" | `anime.js` não carrega nenhuma imagem (não tem `new Image`, `.png`, `.jpg` nem `url(`). Os `drawImage` dele só copiam camadas desenhadas pelo próprio código. |
| "um arquivo de JavaScript desenhando num canvas" | A cena inteira está em `anime.js` (534 linhas), em `Anime.draw(cv, o)`. |
| "o trem" | A função `trem()` desenha o trem. No gancho ele passa atrás da Aoi, de 0,4 s a 6,9 s (`trem` no shot do gancho). |
| Pedido de like e inscrição | É um pedido, sem promessa nenhuma. |

## Parte 1: a cena
| Fala | Conferência |
|---|---|
| "Eu pedi pro Claude Code um vídeo ensinando a fazer anime" | A mensagem do dono do canal foi literalmente "faça um ensinando a fazer anime" (é o texto que aparece na nota do slide). |
| Sete camadas, nesta ordem | `draw()`, linhas 507–515: céu, nuvens, mar, trilho (postes, fios, aterro), passagem (estrada, capim, sinal, cancela), Aoi e capim da frente desfocado (`blur`). |
| Nuvens 10%, Aoi 80%, capim da frente 130% | Linha 509 `-cam * 0.1`, linha 514 `400 - cam * 0.8`, linha 515 `-cam * 1.3`. |
| Duas cores dominantes, azul e dourado | Paleta `COR`: céu e mar azuis (`ceuAlto`, `mar`) e o dourado do sol (`horizonte`, `sol`). |
| O vermelho forte só em quatro lugares | `COR.vermelho` é usado na fita do uniforme (linhas 316–320), no grampo (416) e na fita do chapéu (334). As luzes do sinal são vermelhas (linha 209). O rubor da bochecha é rosa claro e transparente, não vermelho forte. |

## Parte 2: a sombra
| Fala | Conferência |
|---|---|
| Base, sombra recortada, luz de borda, contorno, nessa ordem | `peca()`, linhas 256–263: base, `clip`, sombra, luz e depois `stroke`. O slide mostra o código real. |
| "a sombra fica do lado esquerdo" | Nas peças do corpo, do rosto e do cabelo, a forma da sombra fica no lado de x menor, longe do sol (à direita). |
| A sombra da franja em zigue-zague | Na sombra do rosto em `cabeca()`, o polígono tem a borda de baixo em zigue-zague. |
| A luz de borda dourada no cabelo, no rosto e no braço | Os traços `COR.aro` no cabelo e no perfil, e `peleLuz` no rosto e no braço da frente. |
| O contorno mais grosso por fora e mais fino por dentro | O contorno de fora usa `linha(c, 2)` a `2.6`; as dobras de dentro usam `linha(c, 1.2)` a `1.4`. |
| A Aoi "sem nada", só com a base | É desenhada ao vivo com `cel: {sombra:false, luz:false, linha:false}` (as chaves `CEL`). |

## Parte 3: o rosto
| Fala | Conferência |
|---|---|
| A ordem do olho: branco, íris em degradê, pupila, sombra da pálpebra, dois brilhos, cílio | A função `olho()` segue essa ordem. O slide monta o olho com `etapa` de 1 a 6. |
| O degradê da íris: azul escuro, azul claro, laranja embaixo | Linha 426: `#141a44`, `#33509e`, `#6f8fd0` e `#f2b874`. |
| O cílio mais grosso no canto de fora | O formato do cílio tem uns 3 de espessura no canto de fora, contra uns 1,8 no meio e 2,4 no canto de dentro. |
| O olho de longe espremido pela metade | Linha 381: o mesmo `olho()` com `k = 0.5`. |
| Pisca a cada 4,3 s | Linha 380: `((t + 0.7) % 4.3) < 0.13`. A barra do slide usa a mesma conta. |
| Cinco pontas na franja, duas do lado e cinco atrás | Na lista `franja` de `cabeca()`: 5 pontas da franja e 2 da mecha do lado. A lista `P` de `cabeloTras()` tem 5 pontas atrás. As bolinhas do slide vêm de `pontasCabelo()`, que repete essas contas. |
| A faixa de brilho com a borda em zigue-zague | Na faixa `cabeloBrilho` de `cabeca()`, a borda de baixo alterna `k % 2`. |
| A mão de trás é só a ponta do braço; a da frente tem os dedos dobrados sobre a aba | No braço de trás não existe forma de mão. A mão da frente tem duas linhas de dedos por cima da aba. |

## Parte 4: as nuvens
| Fala | Conferência |
|---|---|
| Cada nuvem é um monte de círculos | `monte()` monta a lista de círculos. Na etapa 0 o slide mostra só os contornos. |
| Lilás, depois rosa menor e empurrado pro sol, depois dourado menor ainda | Linhas 92–96: `bolas(m, 0, 1)` em `nuvemSombra`, depois `bolas(m, 0.34, 0.78)` em rosa e `bolas(m, 0.62, 0.5)` em dourado. |
| "Essas duas passadas só pintam onde já tem nuvem" | Linha 94: `source-atop`. |
| A borda acesa é a nuvem menos ela mesma, empurrada | Linha 103: `destination-out` com o deslocamento `-lx * 2.6, -ly * 2.6`. O slide avisa que lá o empurrão foi exagerado e que no código são 2,6 pixels. |

## Parte 5: em três
| Fala | Conferência |
|---|---|
| 24 quadros por segundo no cinema; um desenho a cada três quadros dá 8 desenhos por segundo | É a definição de animar "em três" (24 ÷ 3 = 8). |
| O tempo da Aoi anda em degraus de 1/8 s | Linha 271: `Math.floor(t * 8) / 8`. O cabelo, a fita, a saia e o chapéu usam `v()`, que é calculado com esse `tc`. |
| O resto anda liso | As nuvens, o mar, o capim e o brilho na água recebem `t` sem degraus. O vídeo tem 30 quadros por segundo. |
| Lado a lado: lisa e em três | Os dois cartões são desenhados ao vivo, um com `lisa: true` e o outro sem. |

## Parte 6: a luz
| Fala | Conferência |
|---|---|
| Raios e reflexo da lente com hexágonos numa linha pelo meio da tela | `raios()` (linha 454) e `lente()` (linha 462): polígonos de 6 lados, de `mix(sol, centro)`. |
| Brilho, vazamento de luz quente à direita, borda escurecida e grão | `posProc()`: o brilho (475), o vazamento a partir de `W` (483), a vinheta (486) e o grão (490). |
| A textura de pincel: um ruído esticado na horizontal | Linha 479: `fbm(x * 0.012, y * 0.06)`, com frequência 5 vezes menor em x. É aplicada com `soft-light`. |
| "Sem a luz, e com a luz" | `luz: false` contra a cena normal. |

## Parte 7: os erros (todos aconteceram nesta produção)
| Erro | Prova |
|---|---|
| 1. O primeiro rosto: pescoço em retângulo, cabeça pequena, cabelo em pontas compridas | `src/erros/rosto_1.jpg` é o render salvo da 1ª versão. A cabeça foi refeita numa grade própria (`cabeca()`, escala `HS`) e depois aumentada de 0,6 para 0,66. |
| 2. As nuvens: luz bola por bola, cobrindo quase tudo, e a borda rabiscada por dentro | `src/erros/nuvens_1.jpg` é o 1º render da cena. A correção foi uma direção de luz por nuvem (`lx, ly` a partir do centro dela) e a borda por `destination-out`. |
| 3. O corpo: uma caixa com os braços de vareta | `src/erros/corpo_1.jpg` é o render antes da troca do tronco. A correção trouxe o ombro caído, a cintura fina, as mangas bufantes e um braço de cada lado. |

## Números
- Vídeo final: 402,35 s (6:42), que é o total de `voz/timeline.json` (397,9 s) mais o fim com o logo. 1920×1080, CRF 25, 81,6 MB.
- Áudio do mp4: −13,9 LUFS integrado, pico −1,0 dBFS (medido com `ebur128`).
- As 62 falas foram conferidas por transcrição (faster-whisper medium; os casos duvidosos com large-v3). Foi corrigido um corte: "cento e trinta" tinha caído no começo da fala seguinte (`JANELAS='{"a6":[71.0,71.7]}'`).
