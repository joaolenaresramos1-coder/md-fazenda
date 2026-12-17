# Vídeo 5 : "O primeiro bug era um inseto de verdade" (Short de bonequinho de palito)

Pedido do dono do canal: um vídeo que ensine a criar conteúdo de Short com bonequinho de palito, mostrando o Claude criando (inclusive os prompts no chat, numa animação). Tema do Short: programação. **Sem skill grátis neste vídeo** (pedido do dono).

Estado: pronto. Vídeo final `short-de-palito-claude-code.mp4` (5 min 31 s, 1080p, -14 LUFS), com a narração gravada enviada pelo dono do canal, cortada por fala e conferida (ver `VERIFICACAO.md`). O Short está em `short/o-primeiro-bug-short.mp4`.

Entregáveis: `short-de-palito-claude-code.mp4`, `short/o-primeiro-bug-short.mp4`, `NARRACAO.txt`, `TITULO.txt`, `DESCRICAO_YOUTUBE.txt` (gerada por `src/descricao.py`), capa do YouTube em `capas/youtube/` (A: "Short de palito", B: "Claude fez este Short"), `VERIFICACAO.md`.
Como renderizar: `node src/render_short.js pasta` (Short), `node src/render.js voz/timeline.json pasta` (vídeo longo), `python src/audio.py voz/timeline.json saida.wav trilha_do_short.wav` (áudio do vídeo longo com o Short dentro).

- Motor: `src/palito.js` (canvas, determinístico). Cenas: `lab` (laboratório com o Mark II), `painel` (close nos relés), `caderno` (o caderno de registro), `retrato` (capa: o boneco segurando a mariposa contra a luz).
- Quadros: `capas/cena_c1..c4.jpg` (capa do vídeo longo, 1280×720), `capas/miniaturas_320x180.png`, `capas/short_1..4.jpg` (1080×1920).
- Fontes: Caveat (letra de mão), DM Sans, JetBrains Mono, Newsreader (SIL OFL).

## Fatos do Short (conferidos)
- 1947, Harvard: a equipe do Mark II achou uma mariposa presa na máquina, colou no caderno de registro e escreveu "First actual case of bug being found." (Smithsonian, National Museum of American History, objeto nmah_334663).
- Data: 9 de setembro de 1947 (Computer History Museum, citado pela Wikipedia do Harvard Mark II).
- O caderno provavelmente não era da Grace Hopper, mas ela e a equipe do Mark II popularizaram o termo (Smithsonian).
- "Bug" já era gíria de engenheiro para defeito: Thomas Edison usou a palavra em cartas de 1878 (IEEE Spectrum).
- O caderno está hoje no Smithsonian.
- Não usado: "relé 70, painel F" (só achado em fonte fraca).

## Prompts reais (para a animação do chat)
1. "Um vídeo eu quero que ele ensine também, tipo, a criar conteúdo, tipo, conteúdo de short. Conteúdo de short em palito, um bonequinho de palito, entendeu?"
2. (resposta às perguntas do Claude) "Sim, ele vai criar, tem que mostrar ele criando, fazendo vídeo, entendeu? Faça um vídeo muito bem feito de shorts, pegue qualquer tema, só mesmo para ser a demonstração... Mostra até tipo os prompts colocados no Claude... E esse não precisa colocar uma skill não, sem skill grátis, beleza?" + tema escolhido: "Programação / IA".
