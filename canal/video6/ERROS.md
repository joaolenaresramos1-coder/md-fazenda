# Erros que aconteceram na produção do vídeo 6 (para a narração ser honesta)

Só entra aqui o que aconteceu de fato, com o que foi feito para corrigir.

1. **Árvores do meio viraram manchas.** Na primeira versão da cena, as árvores da camada do meio (tronco + copa em bolas) saíram enormes e chapadas: cobriam o céu e esconderam a lua atrás de uma copa. Troquei por pinheiros mais finos, com fio de luz da lua na borda.
2. **A copa da árvore grande tapou a lua.** Quando a árvore da toca ganhou copa, a copa ficou bem na frente da lua. Inclinei a copa para o lado de lá (esquerda), longe da lua.
3. **O rabo da raposa nova saiu enorme e serrilhado.** Na primeira versão com pelo desenhado, o rabo ficou mais comprido que o corpo, quase reto, e o contorno de tufos virou um serrote embaixo. Encurtei o rabo, levantei o ângulo e deixei os tufos só de leve em cima.
4. **O peito parecia uma camisa.** O tufo creme do peito ficou grande e quadrado, com a lanterna parecendo um crachá. Diminuí o tufo e arredondei.
5. **Galho na frente da lua.** Com a câmera em certos pontos, um galho da Árvore-Mãe cortava a lua. Encurtei o galho da direita.
6. **Um pulo sumiu.** Montando a partida do vídeo, apertei "pulo" aos 14,30 s e a raposa não pulou: caiu na água. A simulação conferia se o tempo do passo estava entre 14,30 e 14,30 + 1/120. Só que 14,30 não tem representação exata em ponto flutuante; o passo 1716 dava 14,299999999999999 (antes da janela) e o 1717 dava 14,308333333333334, exatamente o fim da janela, que fica de fora. A tecla caiu entre dois passos. Correção: comparar o número do passo (Math.round(tempo / passo)) em vez dos segundos.
