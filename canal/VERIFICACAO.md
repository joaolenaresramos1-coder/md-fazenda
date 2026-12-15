# Verificação: o que é verdade no que foi ensinado

Revisão feita frase por frase, comparando o roteiro com o código e com o que realmente aconteceu durante a produção.

## ✅ O que é verdade (e pode ser conferido)

| Afirmação | Onde conferir |
|---|---|
| A cena é 100% código: canvas, sem imagens, sem vídeo de IA | `skills/ceu-noturno/noite.js` não carrega nenhuma imagem |
| Código vira vídeo assim: página web + `render(t)` + navegador sem tela (Playwright) tirando 1 print por frame + ffmpeg | `projeto/render.js`; as duas versões do vídeo foram feitas exatamente assim |
| Semente fixa: `rng(20261215)` sempre dá 0,3379 e depois 0,8505 | rode a função `rng` do `noite.js` |
| 4.664 frames em 4 min 49 s, com 4 abas em paralelo | log do render da prévia |
| 3.000 estrelas, só 1 em cada 10 pisca, 14 "heroínas" com brilho em cruz | `noite.js`, linhas das estrelas |
| 3 cortinas de aurora, colunas com altura dada por senos, velocidades diferentes | `noite.js`, `cortinas` |
| Reflexo em faixas de 2 px; escurecimento de 18% no horizonte a 55% na frente; brilhos que mudam 6× por segundo | `noite.js`, `desenhaLago` |
| A água reflete pouca luz olhando para baixo e muita perto do horizonte | Física real (efeito Fresnel) |
| Aurora verde embaixo, vermelha e rosada no alto | Física real: oxigênio emite verde (~100–250 km) e vermelho (acima de ~250 km); o nitrogênio deixa bordas rosadas |
| Skill do Claude Code = pasta em `.claude/skills/<nome>/` com um `SKILL.md` (cabeçalho com `name` e `description`) | Formato oficial de skills do Claude Code |
| A pasta grátis contém tudo o que o vídeo diz | Pacote testado numa pasta limpa: voz, trilha e render funcionaram |

**Erros reais contados no vídeo (todos aconteceram de verdade nesta sessão):**
1. A primeira aurora saiu com listras verticais e roxa demais. O vídeo mostra uma reprodução fiel, a partir do código original (`auroraV1`).
2. A fonte com nome `Serif` sem aspas virou fonte genérica em vários textos, sem dar erro.
3. Na troca de slides, dois títulos ficavam sobrepostos.
4. O primeiro halo dos vaga-lumes era grande demais (`lumeV1`).
5. A voz gratuita errava palavras. A conferência por transcrição devolveu "vídeo de ar" e "esse que o".
6. A música do plano final ficou baixa (cerca de −33 dB) e foi corrigida.

## ❌ O que estava errado na PRÉVIA (corrigido no vídeo completo)

1. **Histórias de "primeira versão" inventadas.** A prévia dizia "na primeira versão, todas piscavam juntas", "meu primeiro reflexo era um espelho" e "a aurora parecia plástico". **Isso não aconteceu.** Eram versões de comparação criadas de propósito. No vídeo completo elas aparecem como **"o jeito óbvio"**, e só o que realmente aconteceu é chamado de "erro real".
2. **"20 segundos, 600 frames".** O plano final da prévia tinha 16,9 s (506 frames). No vídeo completo ele tem exatamente **20,0 s = 600 frames**.
3. **"Escurecer tudo 20%".** Na verdade é um degradê de 18% a 55%. O vídeo completo diz isso.

A prévia (`previa/`) fica só como registro. **Não publique a prévia.**

## ⚠️ Limites honestos

- **Sobre o canal de referência:** a análise descreve o que ele *diz* nos vídeos. Não dá para confirmar os detalhes internos dele (biblioteca de 100 estilos, as notas 48/100, quais ferramentas ele usa de verdade). O método geral (código → frames → vídeo, skills do Claude Code) é real, e as partes que eu reproduzi funcionam.
- **"Anime":** o resultado é ilustração vetorial em estilo anime, não pintura de estúdio. O vídeo não promete mais que isso.
- **Vozes por API:** os modos Gemini e ElevenLabs do `tts.py` seguem a documentação dessas APIs, mas **ainda não foram testados** porque não havia chave. O nome do modelo pode mudar; ele é configurável (`GEMINI_TTS_MODEL`, `ELEVENLABS_MODEL`).
- **A skill não faz mágica:** quem baixar precisa instalar Node, Playwright, Python e ffmpeg. Para cenas novas, o Claude edita o `video.js` e o motor, seguindo as regras do `SKILL.md`.
- **Narração em 1ª pessoa:** o narrador ("eu vou te mostrar") é você, dono do canal, conduzindo o Claude Code. Os erros são atribuídos ao Claude ("a primeira aurora que o Claude desenhou"), que é o que aconteceu.
