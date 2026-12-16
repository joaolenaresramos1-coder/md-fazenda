# Vídeo 3: chuva de meteoros na cidade (cena primeiro)

Estado: **esperando o dono do canal aprovar a cena** (regra do CLAUDE.md, passo 3.2).
Roteiro, slides, narração e skill só começam depois disso.

## A cena
Motor: `src/cidade.js` (um arquivo, só código, nenhuma imagem externa). Mesma ideia do vídeo 2: camadas fixas em cache e o resto a cada frame.

Camadas, de trás para frente:
1. Céu pixel a pixel: degradê, brilho da cidade no horizonte, Via Láctea com faixas de poeira, milhares de estrelas (algumas cintilam), lua crescente, um avião piscando.
2. Meteoros: cerca de cem, todos saindo do mesmo ponto do céu (o radiante), e uma bola de fogo com fragmentos e um rastro que fica brilhando.
3. Nuvens: bolhas + ruído, iluminadas pela lua (cada pixel olha na direção da lua), borda prateada, base rosada pela cidade.
4. Serras e cidade distante: 3 fileiras de prédios com névoa entre elas, torre de TV, janelas que acendem e apagam, luzes vermelhas piscando, carros na orla.
5. Baía: o reflexo é a própria cidade espelhada e quebrada em faixas que ondulam; balsa atravessando.
6. Ponte pênsil em diagonal, com carros andando.
7. Prédios próximos: janelas com cortinas e plantas, TVs piscando, sacadas com roupa no varal, caixa d'água, antena, neon "HOTEL" e "CAFÉ".
8. Terraço: pessoa apontando para o céu, gato balançando o rabo, telescópio, mesinha com caneca soltando vapor, lanterna, vasos com folhas que balançam, varal de lâmpadas, poça que reflete as lâmpadas.
9. Galho de ipê-rosa e pétalas caindo.
Por cima: bloom, cor, vinheta e grão.

## Arquivos
- `capas/capa_1..4.jpg`: opções de capa (1280×720). `capas/todas_as_capas.jpg`: as quatro juntas.
- `capas/capas_tamanho_miniatura_320x180.png`: como ficam pequenas.
- `capas/cena_bola-de-fogo.jpg`, `capas/cena_chuva.jpg`: a cena em 1920×1080, sem texto.
- `capas/movimento_8s.mp4`: 8 segundos, para ver o movimento.

## Comandos
```bash
cd canal/video3/src
node still.js /tmp/saida 'a={"t":0.85}' 'b={"t":5.45}'     # quadros soltos
node clipe.js /tmp/frames 8 '{}'                           # frames de um trecho
```
