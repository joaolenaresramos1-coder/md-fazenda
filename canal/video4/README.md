# Vídeo 4 (teste): mapa animado, "A viagem de Cabral, 1500"

Estado: **teste do formato mapa animado**, esperando o dono do canal aprovar a cena.

Motor: `src/mapa.js`. Contorno da terra: `src/terra.js`, gerado do Natural Earth 1:10m (domínio público) pelo pacote world-atlas (ISC).
- Mapa no estilo portulano (Mercator, do Caribe ao Mediterrâneo) sobre pergaminho com borda tostada, manchas e dobras.
- Mar com aguada, linhas d'água em volta da costa e linhas de rumo saindo de rosas dos ventos (preto, verde e vermelho).
- Terra em aguada ocre, costa a nanquim, montes à pena, nomes, Linha Equinocial e Trópico de Câncer, baleia de enfeite, cartela com o título.
- A rota em tinta vermelha e a nau com a cruz da Ordem de Cristo nas velas; datas que aparecem quando a nau chega.
- Mesa de madeira, tinteiro e pena, compasso de latão e uma vela que tremula (luz principal), poeira e fumaça.

Datas (carta de Pero Vaz de Caminha): saída de Lisboa em 9 de março de 1500, Canárias em 14 de março, Cabo Verde (São Nicolau) em 22 de março, terra avistada em 22 de abril. No mar aberto o caminho exato não é conhecido: a rota entre Cabo Verde e o Brasil é aproximada.

Teste: `teste/cena_c1..c4.jpg` (opções de quadro), `teste/miniaturas_320x180.png`, `teste/viagem_30s.mp4` (a viagem inteira em 30 s).
Velocidade: cerca de 4 s para montar as camadas fixas na primeira vez, depois cerca de 0,08 s por frame.

```bash
cd canal/video4/src
node still.js /tmp/saida 'a={"t":16}' 'b={"t":19,"zoom":2.2,"zx":1060,"zy":560}'
node clipe.js /tmp/frames 30 '{}'
```
