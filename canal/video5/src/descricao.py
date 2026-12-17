"""descricao.py — gera a descrição do YouTube do vídeo 5 com capítulos tirados do timeline.json.
uso: python descricao.py timeline.json > DESCRICAO_YOUTUBE.txt
Este vídeo não tem skill grátis (pedido do dono do canal)."""
import json, sys
tl = json.load(open(sys.argv[1]))
L = {l["id"]: l for l in tl["lines"]}
mmss = lambda s: f"{int(s // 60)}:{int(s % 60):02d}"
inicio_short = L["f1"]["start"] + L["f1"]["dur"] + 0.3          # igual ao video.js
caps = [(0, "Um Short feito só com código"), (L["p1"]["start"], "O pedido"),
        (L["p2"]["start"], "Os fatos (e o que ficou de fora)"), (L["p3"]["start"], "O bonequinho de palito"),
        (L["p4"]["start"], "O cenário e os erros"), (L["p5"]["start"], "Montando o Short: voz, legenda e som"),
        (inicio_short, "O Short inteiro")]
TITULO = "Como fazer um Short de bonequinho de palito com Claude Code (só com código)"
print(f"""TÍTULO:
{TITULO}

DESCRIÇÃO:
Um Short inteiro de bonequinho de palito, feito só com código pelo Claude Code: a história do primeiro bug de computador, a mariposa presa num relé do Mark II, em Harvard, em 1947. São 7 cenas desenhadas em código, bonecos com poses, piscadas e traço que treme, legenda palavra por palavra e até o som (música, cliques de relé, alarme, fita e asas) gerado por código. Sem desenho, sem vídeo de IA, sem banco de imagens. Mostro como foi feito, do pedido no chat até o Short pronto, inclusive os erros do caminho. O Short inteiro passa no fim do vídeo.

⏱️ Capítulos
""" + "\n".join(f"{mmss(t)} {n}" for t, n in caps) + """

Fontes dos fatos do Short:
• Smithsonian, National Museum of American History: "Log Book With Computer Bug" (objeto nmah_334663). O caderno com a mariposa colada e a frase "First actual case of bug being found". O museu diz que o caderno provavelmente não era da Grace Hopper.
• Computer History Museum: a data, 9 de setembro de 1947, e a mariposa presa entre os contatos de um relé do Mark II.
• Cartas de Thomas Edison de 1878 usando "bug" para defeito (citadas pela IEEE Spectrum, entre outras).
O número exato do relé e do painel ficou de fora: só achei numa fonte fraca.

Ferramentas: Claude Code, Playwright (Chromium), ffmpeg, Python, faster-whisper (tempo de cada palavra da legenda). Voz: Google Gemini TTS. Fontes tipográficas: DM Sans, Caveat, Newsreader e JetBrains Mono (SIL OFL).

Se curtiu, se inscreve pra ver a próxima cena. E me conta: qual cena você quer ver feita só com código? 👇

#claudecode #shorts #bonecodepalito #programação #ia""")
