# Canal "Descodificando": regras para os próximos vídeos

Material do canal: `canal/` (comece por `canal/README.md`, `canal/ANALISE_E_GUIA.md` e `canal/VERIFICACAO.md`).

## 1. Honestidade (obrigatório)
- Tudo o que a narração afirma precisa ser verdade e conferível no código ou no que aconteceu na produção.
- "Erro" só para erros que realmente aconteceram. Na narração e nos slides diga só "erro", não "erro real" (pedido do dono do canal). Comparações criadas de propósito são "o jeito óbvio".
- Números ditos na narração (frames, segundos, porcentagens) precisam bater com o vídeo final.
- A skill grátis prometida precisa existir, estar completa e ter sido testada numa pasta limpa.

## 2. A cena precisa ser bonita e chamativa (pedido do dono do canal)
A cena principal vai na capa e é ela que gera o clique. Ela precisa ser **bem mais detalhada** que a do vídeo 1 (céu noturno), que ficou simples: silhuetas chapadas e morros lisos.
- **Primeiro plano rico:** objetos com forma e volume (pedras, flores, capim com folhas individuais, um personagem ou objeto-herói com silhueta forte).
- **Profundidade:** de 5 a 7 camadas, com névoa e perspectiva atmosférica entre elas.
- **Luz:** uma fonte de luz principal clara (lua, sol, lanterna), contraluz nas bordas, brilho suave (bloom), raios de luz quando couber.
- **Textura pintada:** ruído e pinceladas procedurais, nada de cor chapada em áreas grandes.
- **Cor:** paleta de 2 ou 3 cores dominantes com um acento quente, contraste forte. A cena tem que funcionar pequena, no tamanho de uma thumbnail.
- **Movimento em detalhes:** partículas, vento, reflexos e cintilação, cada um no seu ritmo.

## 3. Ordem de trabalho
1. Construir a cena primeiro e renderizar 3 ou 4 opções de capa (1280×720, também vista reduzida a 320×180).
2. Mostrar ao dono do canal e só seguir quando ele aprovar a cena.
3. Depois: roteiro (escrito para o ouvido, frases curtas), slides, render, áudio.
4. Renderizar frames soltos e olhar cada um antes do render completo.
5. A narração é gravada pelo dono do canal: entregar o texto puro (`NARRACAO.txt`) e, quando o áudio chegar, cortar com `cortar_narracao.py`.

## 4. Entregáveis de cada vídeo
Vídeo (5 a 8 min, 1080p), `NARRACAO.txt`, título, thumbnail, `DESCRICAO_YOUTUBE.txt` com capítulos, a skill em .zip e a verificação de veracidade.
