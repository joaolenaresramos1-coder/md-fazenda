# Vídeo 4 : mapa animado, "A viagem de Cabral, 1500"

Estado: pronto. Vídeo final `mapa-de-cabral-claude-code.mp4` (1080p, 6:04, voz Rami, -14 LUFS), `NARRACAO.txt`, `TITULO.txt`, `DESCRICAO_YOUTUBE.txt` (capítulos), `VERIFICACAO.md`, skill `../skills/mapa-animado` e `../mapa-animado.zip` (testada em pasta limpa). Voz em `voz/` (falas cortadas) e `voz/lote/` (7 pedidos; `narracao_bruta.wav` tem a repetição de b7–b8 que foi cortada). `previa_voz_provisoria.mp4` é a prévia com a voz offline, só de referência. Falta só a escolha da capa (A ou B).

- Motor: `src/mapa.js` (lê a viagem de `window.VIAGEM`; sem ele, usa a de Cabral). Contorno: `src/terra.js` (Natural Earth 1:10m, domínio público, via world-atlas, ISC).
- Capas: `capas/cena_capa.jpg` (a cena escolhida), `capas/youtube/` (A: "Claude fez este mapa", B: "Cabral em código 1500").
- Erros reais: `src/erros/` (v1.jpg, v2.jpg, frota_embolada.jpg, chegada_na_terra.jpg: renders salvos no histórico da sessão; teste_c1.jpg: o teste aprovado).
- Datas: carta de Pero Vaz de Caminha (saída 9/3, Canárias 14/3, Cabo Verde 22/3, terra à vista 22/4 = Monte Pascoal; Porto Seguro achado em 24/4). A rota em mar aberto é aproximada; a data da cartela entre dois lugares é proporcional.

```bash
cd canal/video4/src
node still.js /tmp/saida 'a={"prog":0.6}' 'b={"prog":1,"zoom":2,"zx":560,"zy":900,"q":2}'
GEMINI_VOZ=Rami GEMINI_TTS_MODEL=gemini-3.8-flash-tts python3 gemini_lote.py roteiro.json ../voz/lote
```
