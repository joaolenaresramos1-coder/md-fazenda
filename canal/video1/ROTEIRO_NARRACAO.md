# Roteiro de narração: "Como fazer um céu noturno de anime com Claude Code"

Duração estimada: cerca de 7min30, com a voz de rascunho (os tempos mudam um pouco com outra voz; os slides se ajustam sozinhos).

**Como gravar:** cada linha numerada é **um arquivo de áudio separado**. Tom calmo, amigável e confiante, sem exagero. Pausa curta entre as frases.
Se for gerar pela API, não precisa copiar nada daqui: o `tts.py` lê o `src/roteiro.json` direto.
Se for gravar com a sua própria voz, salve cada fala como `voz/NN_id.wav` (ex.: `voz/00_h1.wav`) e rode o `tts.py`: ele pula as falas que já têm arquivo. Os arquivos precisam ser WAV mono de 16 bits.


## Gancho

00. `h1` Cada estrela desse céu é código.
01. `h2` Nada de desenho, nada de vídeo de IA, nada de banco de imagens.
02. `h3` Três mil estrelas, uma aurora, vaga-lumes, e um lago que reflete tudo.
03. `h4` Quem escreveu cada linha foi o Claude Code. E eu vou te mostrar o método inteiro.
04. `h5` Inclusive os erros reais que aconteceram no caminho. Um deles trocou a fonte de vários textos, sem dar nenhum aviso.
05. `h6` E no final, tudo o que foi usado vai de graça na descrição. O motor, os scripts, e a skill do Claude Code.

## Parte 1: Do código ao vídeo

06. `p1` Parte um. Do código ao vídeo.
07. `v1` Primeiro, a pergunta que todo mundo faz. Como um código vira um vídeo?
08. `v2` A cena é uma página web comum. Um canvas, e uma função chamada render, que recebe um tempo em segundos.
09. `v3` Você pede o segundo doze, ela desenha exatamente o segundo doze.
10. `v4` Aí um navegador sem tela abre essa página, e tira um print de cada frame. Trinta por segundo.
11. `v5` No fim, o ffmpeg junta os prints e o áudio num arquivo de vídeo.
12. `v6` O detalhe que faz tudo funcionar: a cena não tem sorteio de verdade.
13. `v7` Os números aleatórios saem de uma semente fixa. Então o mesmo tempo gera sempre o mesmo frame.
14. `v8` E isso deixa dividir o trabalho. Quatro abas do navegador, cada uma renderizando um pedaço do vídeo.
15. `v9` Na prévia desse vídeo, foram quatro mil seiscentos e sessenta e quatro frames, em menos de cinco minutos.

## Parte 2: O céu

16. `p2` Parte dois. O céu.
17. `c1` Todo céu de anime começa com um degradê.
18. `c2` O jeito óbvio é ir do preto pro azul. Fica com cara de papel de parede.
19. `c3` O que funciona são três cores. Azul-marinho no topo, violeta no meio, e um brilho quente no horizonte.
20. `c4` Cada estrela é só uma linha de números. Posição, tamanho, brilho e cor.
21. `c5` São três mil linhas dessas, todas geradas pela mesma semente.
22. `c6` Agora, se todas piscarem no mesmo ritmo, olha o que acontece.
23. `c7` Vira pisca-pisca de Natal.
24. `c8` A correção: cada estrela ganha a sua própria velocidade e o seu próprio ponto de partida. E só uma em cada dez pisca de verdade. As outras quase não mexem.
25. `c9` Catorze estrelas mais fortes ganham um brilho em cruz. É o detalhe que deixa com cara de anime.

## Parte 3: A aurora

26. `p3` Parte três. A aurora.
27. `a1` Já a aurora é a parte difícil.
28. `a2` Uma faixa sólida, parada, parece uma cortina de plástico.
29. `a3` Aurora de verdade são cortinas de luz. Verde embaixo, tons de rosa e vermelho mais no alto, sumindo no escuro.
30. `a4` No código, são três cortinas. Cada uma é feita de colunas finas, e cada coluna sobe e desce com ondas de seno.
31. `a5` E cada cortina ondula numa velocidade diferente. É isso que dá vida.
32. `a6` Agora, um erro real. A primeira aurora que o Claude desenhou saiu assim.
33. `a7` Cheia de listras verticais, como um pente. E roxa demais.
34. `a8` As listras vinham de colunas sobrepostas, com o brilho somado, e de um padrão de raios regular demais.
35. `a9` A correção foi desenhar a aurora numa tela com um quarto da largura e da altura, e ampliar com um leve desfoque. As listras somem, e ainda fica mais leve de calcular.
36. `a10` Pra cor, mais verde na base das cortinas, e um céu mais azul-marinho atrás.

## Parte 4: O lago

37. `p4` Parte quatro. O lago.
38. `l1` O reflexo mais simples é copiar o céu de cabeça pra baixo.
39. `l2` Só que isso parece um espelho, não água.
40. `l3` A correção: cortar o reflexo em faixas de dois pixels, e empurrar cada faixa um pouquinho pro lado, com ondas de seno.
41. `l4` Quanto mais perto de você, maior o deslocamento. Assim a água ganha profundidade.
42. `l5` Depois, escurecer. A água reflete pouca luz quando você olha pra baixo, e reflete bem mais perto do horizonte.
43. `l6` Então o lago escurece aos poucos. Uns dezoito por cento lá no fundo, e mais da metade aqui na frente.
44. `l7` Por último, uns traços finos de brilho na superfície, que mudam seis vezes por segundo.

## Parte 5: Vaga-lumes e profundidade

45. `p5` Parte cinco. Vaga-lumes e profundidade.
46. `g1` Cada vaga-lume segue o seu próprio caminho, uma soma de ondas lentas.
47. `g2` E o brilho não liga e desliga. Ele acende devagar, como se respirasse.
48. `g3` Mais um erro real. Os primeiros vaga-lumes tinham um halo enorme.
49. `g4` Pareciam manchas de luz fora de foco, não insetos.
50. `g5` A correção foi um halo bem menor, e um centro mais forte.
51. `g6` Pra profundidade, três serras de montanha. Quanto mais longe, mais clara, com uma névoa entre uma e outra.
52. `g7` E a aurora acende de leve a borda de cada serra.

## Parte 6: A voz e o som

53. `p6` Parte seis. A voz e o som.
54. `s1` A narração é escrita pro ouvido. Frases curtas, uma por linha, e cada linha vira um arquivo de áudio.
55. `s2` O tempo de cada fala vira a linha do tempo do vídeo. A imagem se ajusta à voz, nunca o contrário.
56. `s3` Na prévia desse vídeo, a voz era uma voz gratuita, que roda no próprio computador.
57. `s4` E tem um problema: o Claude não consegue ouvir áudio. Então como saber se a voz falou certo?
58. `s5` Ele pediu pra outra inteligência artificial transcrever o áudio de volta pra texto.
59. `s6` Vídeo de IA voltou como vídeo de ar. E a palavra skill voltou como esse que o.
60. `s7` Onde o texto voltava errado, a frase era reescrita do jeito que se fala, e testada de novo.
61. `s8` A música também é código. Acordes longos e uns sininhos com eco, sempre no mesmo volume embaixo da voz.
62. `s9` Antes do plano final, um segundo de silêncio. Pra quando a imagem entrar, ela bater.
63. `s10` E um erro real aqui também: no plano final, a música ficou baixa demais. O volume foi medido em decibéis, e corrigido.

## Parte 7: O que ninguém te conta

64. `p7` Parte sete. O que ninguém te conta.
65. `m1` Lembra da fonte que trocou sozinha?
66. `m2` A fonte dos títulos ganhou o nome de Serif. Parece inofensivo.
67. `m3` Só que, escrito sem aspas, serif é uma palavra reservada do CSS. Em vários textos, o navegador ignorou a fonte e usou uma genérica. Sem erro nenhum.
68. `m4` A correção foi só trocar o nome. Mas só deu pra perceber porque alguns frames foram renderizados antes, e conferidos um por um.
69. `m5` O segundo erro: na troca de um slide pro outro, os dois títulos apareciam um em cima do outro.
70. `m6` A correção: o slide que sai some primeiro, e só depois o próximo entra.
71. `m7` Por isso, a regra mais importante: antes de renderizar o vídeo inteiro, renderize alguns frames soltos, e olhe cada um.

## Plano final

72. `f1` Agora, tudo junto. Cinco camadas, uma câmera subindo devagar.
73. `f2` Vinte segundos. Seiscentos frames. Tudo código.  *(depois desta fala: ~17 s só de imagem e música; o plano final dura exatamente 20 s)*

## Skill grátis e encerramento

74. `e1` Tudo isso está na descrição, de graça.
75. `e2` O motor da cena, os slides desse vídeo, os scripts de render, de voz e de áudio, e a skill do Claude Code com todas essas regras.
76. `e3` Você coloca a pasta em ponto claude, barra skills, no seu projeto, e pede a sua noite numa frase.
77. `e4` Vai precisar de Node, Playwright, Python e ffmpeg instalados. Está tudo explicado no arquivo.
78. `e5` E qual céu eu faço no próximo vídeo? Lua cheia sobre o mar, ou chuva de meteoros na cidade?
79. `e6` Me conta nos comentários.
