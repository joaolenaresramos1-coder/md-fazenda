"""descricao.py — gera a descrição do YouTube com capítulos tirados do timeline.json.
uso: python descricao.py timeline.json > DESCRICAO_YOUTUBE.txt"""
import json, sys
tl = json.load(open(sys.argv[1]))
L = {l["id"]: l["start"] for l in tl["lines"]}
mmss = lambda s: f"{int(s // 60)}:{int(s % 60):02d}"
caps = [(0, "Uma cena de anime feita só de código"), (L["p1"], "A cena: sete camadas e poucas cores"),
        (L["p2"], "A sombra de anime: segunda cor, borda dura"), (L["p3"], "O rosto: olho em camadas, cabelo em mechas"),
        (L["p4"], "As nuvens em três tons"), (L["p5"], "Animar em três"), (L["p6"], "A luz por cima de tudo"),
        (L["p7"], "Os erros do caminho"), (L["f1"], "O final")]
TITULO = "Como fazer anime só com código (Claude Code)"
print(f"""TÍTULO:
{TITULO}

DESCRIÇÃO:
Uma cena de anime inteira feita só com código pelo Claude Code: um fim de tarde numa passagem de trem na beira do mar, e a Aoi, uma garota de cabelo curto, olhando o sol. Nenhuma imagem, nenhum desenho feito à mão: um arquivo de JavaScript desenhando num canvas. Mostro as regras de desenho que deixam a cena com cara de anime e como cada uma virou código: a sombra de duas cores com borda dura, a luz de borda e o contorno, o olho montado em camadas, o cabelo em mechas, as nuvens em três tons, a personagem animada em três (8 desenhos por segundo) com o fundo liso, e a luz por cima de tudo. E os erros do caminho.

⏱️ Capítulos
""" + "\n".join(f"{mmss(t)} {n}" for t, n in caps) + """

Ferramentas: Claude Code, Playwright (Chromium), ffmpeg, Python. Voz: Google Gemini TTS. Fontes tipográficas: Newsreader, DM Sans e JetBrains Mono (SIL OFL).

Se curtiu, se inscreve pra ver a próxima cena. E me conta: que cena você quer ver feita só com código? 👇

#claudecode #anime #animação #programação #ia""")
