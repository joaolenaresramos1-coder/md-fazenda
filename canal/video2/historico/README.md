# Histórico do motor da cena (mar.js)

Estas são as versões reais por que o `mar.js` passou enquanto a cena era construída. Elas foram reconstruídas aplicando de novo, em ordem, as mesmas edições feitas na produção, a partir da primeira versão escrita (`mar_v0.js`).

As imagens de erro que aparecem no vídeo (`src/erros/*.jpg`) foram renderizadas a partir destes arquivos, no instante t = 0. Não são imitações.

| versão | o que mudou | erro que aparece no vídeo |
|---|---|---|
| v0 | primeira versão | mar com manchas e contorno duro; veleiro "ampulheta"; parede com escorridos laranja (1ª vez); imagem leitosa (bloom); sol sumido |
| v1 | brilho do sol menor, ondas menores, brilho suave na água, reflexo do veleiro corrigido, corte do bloom mais alto, relevo da parede mais fraco | |
| v2 | céu perto do horizonte menos estourado, brilho do sol menor, mar em resolução cheia | |
| v3 | capim e flores intercalados; arbustos no topo (pareciam pedras verdes) | |
| v4 | luz de pedra com céu de cima e mar de baixo; máscara dos raios mais estreita e mais fraca (sol volta a aparecer); reflexo mais contido | |
| v5 | contrafortes verticais na parede; 16 fachos de luz desenhados saindo do sol | parede com escorridos laranja (2ª vez) |
| v6 | clarão do farol menor, spray da onda mais suave | |
| v7 | parede mais escura e limpa | |
| v8 | tufos de capim espalhados na parede | tufos espalhados como papel de parede |
| v9 | relevo mais fraco; tufos agrupados em 9 saliências | |

Depois da v9 vieram o enquadramento com zoom (zx, zy), o sistema de paletas (modo sol e modo lua), o facho noturno em 3 camadas suaves e o modo 4K, que estão no `src/mar.js` atual.

Para ver uma versão antiga, carregue o arquivo no lugar de `src/mar.js` em `src/cena.html`.
