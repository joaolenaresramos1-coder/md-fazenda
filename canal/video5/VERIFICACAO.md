# Vídeo 5: verificação de veracidade

Cada afirmação da narração (`src/roteiro.json`, texto puro em `NARRACAO.txt`) e onde ela pode ser conferida.
Código: `src/palito.js` (motor das cenas e do bonequinho), `src/short.js` (o Short: planos e legenda), `src/audio_short.py` (som do Short), `src/video.js` (slides deste vídeo).
Este vídeo **não tem skill grátis**, a pedido do dono do canal. A narração e a descrição não prometem nenhuma.

## O pedido (parte 1)
| fala | o que diz | conferência |
|---|---|---|
| a1, a2 | a mensagem que começou tudo | no slide, o pedido aparece reescrito de forma mais clara (a pedido do dono do canal, para o público entender), com o mesmo conteúdo do pedido original: "Um vídeo eu quero que ele ensine também, tipo, a criar conteúdo, tipo, conteúdo de short. Conteúdo de short em palito, um bonequinho de palito, entendeu?" |
| a3 | duas perguntas antes de fazer: formato e tema | as duas perguntas da conversa de produção, com as mesmas opções (texto das perguntas encurtado): formato ("Vídeo normal + Short pronto", "Só o vídeo normal", "Só o Short") e tema ("História em 60 segundos", "Curiosidade / E se...", "Historinha engraçada", "Programação / IA") |
| a4 | o vídeo explicando e o Short pronto, mostrando o processo inteiro; tema programação | resposta original: "Sim, ele vai criar, tem que mostrar ele criando... Faça um vídeo muito bem feito de shorts, pegue qualquer tema... Mostra até tipo os prompts colocados no Claude..." + a opção "Programação / IA"; no slide ela aparece resumida e mais clara |
| a5, a6 | o tema escolhido pelo Claude e o motivo | escolha feita na conversa; o Short tem máquina (`lab`, `painel`), mariposa (`mariposa()`), caderno (`caderno`) e a virada do final (s7 a s10) |

## Os fatos do Short (parte 2)
| fala | o que diz | fonte |
|---|---|---|
| b1 | o Claude pesquisou antes de desenhar | as três buscas no slide são as buscas reais da conversa de produção (texto encurtado com "…") |
| b2 | 1947, Harvard, Mark II, mariposa presa num relé, colada no caderno de registro | Smithsonian, National Museum of American History, "Log Book With Computer Bug", objeto nmah_334663 (a mariposa colada e a frase "First actual case of bug being found") |
| b3 | o caderno está no Smithsonian; a data é 9 de setembro | Smithsonian (acima); Computer History Museum: 9 de setembro de 1947, mariposa presa entre os contatos de um relé |
| b4 | o número do relé e do painel ficou de fora | o detalhe "Relay #70 Panel F" só apareceu num site fraco (maketecheasier); não entrou no Short |
| b5, b6 | muita gente diz que foi a Grace Hopper; o Smithsonian diz que o caderno provavelmente não era dela; ela ajudou a deixar a história famosa | texto do objeto nmah_334663 no Smithsonian; o Short diz "a equipe" (s3) e não cita nomes |
| b7 | Edison usava "bug" em cartas de 1878 | IEEE Spectrum e outras fontes citam as cartas de Thomas Edison de 1878 |

## O bonequinho (parte 3)
| fala | o que diz | conferência |
|---|---|---|
| d1 | quadril, pescoço, quatro membros de duas partes | `boneco()`: `hip`, `neck`; `membro()` com dois segmentos para `pT`, `pF`, `aT`, `aF` |
| d2 | a pose é uma lista de ângulos; apontar, coçar a cabeça, susto | `POSES.aponta`, `POSES.coca`, `POSES.susto`; os números do slide são os do código (ex.: `aponta.aF = [2.05, 0.05]`) |
| d3 | mistura os ângulos aos poucos | `misturaPose(a, b, k)` |
| d4 | o traço treme e muda 8 vezes por segundo | `BT = Math.floor(t * 8)` em `draw()`; `jit()` usa `BT` |
| d5 | piscam sozinhos, cada um no seu tempo; o tronco balança | piscada: `((t + seed * 0.37) % 3.7) < 0.12` (o `seed` muda por boneco); `resp`: `Math.sin(t * 2.2 + seed) * 0.015` na inclinação |
| d6 | reta, triste, susto, sorriso | `boca`: `reta`, `triste`, `o`, `sorriso`; `olhos`: `normal`, `surpreso` |

## O cenário e os erros (parte 4)
| fala | o que diz | conferência |
|---|---|---|
| e2 | parede, armários do fundo na névoa, Mark II, chão, bonecos, cabos fora de foco na frente | comentário do topo de `palito.js` e a ordem de desenho em `lab()` (camadas 1 a 6) |
| e3 | cada relé tem um contato que abre e fecha; luzes piscam cada uma no seu ritmo | `rele()`: `ab = Math.sin(t * 6 + r * 6) > 0` abre/fecha os contatos; cada luz tem a sua fase |
| e4 | a única luz forte é a lâmpada; o longe escurece; fio de luz na borda | `luz()`: escurecimento radial a partir da lâmpada (`escuro`); contraluz fina nos bonecos. O slide "sem a lâmpada" usa a opção `semLuz` |
| e5 a e8 | a 1ª versão: sala clara e chapada, luzes viraram manchas, fio de luz pintou os braços de laranja, mariposa em cima da frase; o conserto | imagens reais `src/erros/v1_tres_cenas.jpg` e `v1_lab_horizontal.jpg`; o conserto está no código atual (escuro `52,38,30`, luzes de 22% para 12% dos relés, glow `r*1.3`, contraluz `w*0.16` deslocada `w*0.45`, mariposa movida no caderno) |
| e9 | versão deitada cortou os bonecos no ombro; no quadro de abertura do Short, o fio de luz passou por cima da cabeça | imagens reais `src/erros/v3_lab_e_retrato.jpg` e `src/erros/linhas_na_cabeca.jpg` |
| e10 | o dono do canal não viu nada disso; foi corrigido antes de mandar as opções | na conversa de produção, as correções vieram antes do envio das 4 opções de capa (`src/erros/capas_opcoes.jpg`) |

## Montando o Short (parte 5)
| fala | o que diz | conferência |
|---|---|---|
| g1 | 10 frases, 140 palavras | `short/roteiro_short.json`: 10 falas (s1 a s10), 140 palavras |
| g2 | voz Rami do Gemini, num pedido só, 48 segundos | `short/voz/lote/bloco_00.wav`: um pedido, 48,0 s |
| g3 | um programa transcreve e acha o tempo de cada palavra | `words.py` (faster-whisper) gera `short/voz/palavras_final.json`; `src/legendas.js` guarda `[palavra, segundo]` |
| g4 | pedaços de até 3 palavras; a palavra dita cresce; importantes em laranja | `legenda()` em `short.js`: corta em 3 palavras (ou mais de 15 letras, ou pontuação); escala até 1,12; palavras em CAIXA ALTA no campo `leg` ficam `#f68c28` |
| g5 | as palavras grudaram; o conserto foi um espaço fixo | imagem real `src/erros/legenda_grudada_2.jpg`; código: `esp = fs * 0.3` e `x += ww * sc + esp`. O "depois" do slide é o Short final desenhado na hora. Depois disso apareceu mais um detalhe: a palavra que cresce cobria um pedaço da vizinha por um instante; agora a largura crescida entra na conta (`* sc`) e o Short foi renderizado de novo |
| g6 | um plano por frase, câmera andando devagar, cortes rápidos | `PLANOS` s1 a s10, cada um com zoom e foco andando com `u`; a mistura no corte é de 0,12 s |
| g7 | música, cliques de relé, alarme no problema, fita puxada, asas no final, tudo em código | `audio_short.py`: pad e batida, cliques de "RELÉS" até o fim de s3, 3 bipes em "PROBLEMA", fita em s6, asas e sino no pouso de s10; nenhum arquivo de som de fora |

## O Short
- Vídeo longo `short-de-palito-claude-code.mp4`: 1920×1080, 30 fps, 5 min 31 s, -14 LUFS, sem estouros de áudio (varredura em janelas de 10 ms).
- `short/o-primeiro-bug-short.mp4`: 1080×1920, 30 fps, 50,0 s, áudio AAC 48 kHz, -14 LUFS.
- 7 cenas: `retrato`, `lab`, `painel`, `caderno`, `carta`, `museu`, `final`.
- No fim do vídeo longo ele passa inteiro: o celular desenha `Short.draw()` no mesmo tempo, e `audio.py` põe a trilha do Short no mesmo segundo (0,3 s depois do fim da fala f1) e tira a música do vídeo enquanto ele toca.

## Pedido de inscrição, like e comentário
- h4 (depois do gancho) e f2 (no fim), com os botões "Like", "Inscreva-se" e "Comente". Nada de sorteio nem promessa de frequência.

## Narração do vídeo longo
- Gravação enviada pelo dono do canal num arquivo só (`voz/lote/narracao_bruta.wav`, 295,3 s), seguindo o `NARRACAO.txt`.
- Transcrita com tempo por palavra (`words.py`, faster-whisper large-v3, `voz/lote/palavras_bruta.json`) e cortada por fala (`cortar_narracao.py`), no meio do silêncio entre uma fala e a próxima. O transcritor escreve números com algarismos ("1947"), e aí o corte entre b1 e b2 foi procurado entre 66,6 s e 67,7 s (`JANELAS`).
- Cada um dos 47 cortes foi transcrito de novo (large-v3, sem mostrar o roteiro) e comparado com o roteiro: todas as falas batem. As diferenças são só números em algarismos e homófonos ("concerto" por "conserto"). Na primeira transcrição, "ficou de fora" saiu "ficou de fome"; transcrevendo só aquele trecho, saiu "ficou de fora", com probabilidade 1,0.
- Pontas de cada fala com fade de 12 ms na entrada e 60 ms na saída, para não ter estalo nem chiado no fim.
