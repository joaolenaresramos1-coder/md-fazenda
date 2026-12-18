"""descricao.py — gera a descrição do YouTube com capítulos tirados do timeline.json.
uso: python descricao.py timeline.json > DESCRICAO_YOUTUBE.txt"""
import json, sys
tl = json.load(open(sys.argv[1]))
L = {l["id"]: l["start"] for l in tl["lines"]}
mmss = lambda s: f"{int(s // 60)}:{int(s % 60):02d}"
caps = [(0, "Um jogo feito só de código"), (L["p1"], "A ideia e a história da Lume"),
        (L["p2"], "A floresta: camadas, paralaxe e textura"), (L["p3"], "A raposa: só curvas e um seno"),
        (L["p4"], "O pulo: física em passos fixos"), (L["p5"], "O Breu e os três poderes"),
        (L["p6"], "A partida que ninguém jogou"), (L["p7"], "Os erros do caminho"),
        (L["f1"], "O final")]
TITULO = "Como fazer um jogo de plataforma com Claude Code (só com código)"
print(f"""TÍTULO:
{TITULO}

DESCRIÇÃO:
Um jogo de plataforma 2D inteiro feito só com código pelo Claude Code: a Lume, uma raposinha com uma lanterna no pescoço, precisa juntar 18 vagalumes e reacender a Árvore-Mãe que o Breu apagou. Floresta em camadas com paralaxe, névoa e textura pintada, a raposa desenhada só com curvas, física com 120 passos por segundo, sombras, mariposas e espinhos, e três poderes: pulo duplo, investida e clarão. Nenhuma imagem, nenhum motor de jogo pronto: um arquivo de JavaScript desenhando num canvas. A partida do vídeo não foi jogada por uma pessoa: é uma lista de teclas que o próprio código executa, sempre igual. Mostro como foi feito, inclusive os erros do caminho.

⏱️ Capítulos
""" + "\n".join(f"{mmss(t)} {n}" for t, n in caps) + """

Ferramentas: Claude Code, Playwright (Chromium), ffmpeg, Python. Voz: Google Gemini TTS. Fontes tipográficas: Newsreader, DM Sans e JetBrains Mono (SIL OFL).

Se curtiu, se inscreve pra ver a próxima cena. E me conta: qual cena ou qual jogo você quer ver feito só com código? 👇

#claudecode #gamedev #jogo2d #programação #ia""")
