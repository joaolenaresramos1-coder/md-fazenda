"""descricao.py — gera a descrição do YouTube com capítulos tirados do timeline.json.
uso: python descricao.py timeline.json LINK_DA_SKILL > DESCRICAO_YOUTUBE.txt"""
import json, sys
tl = json.load(open(sys.argv[1])); link = sys.argv[2] if len(sys.argv) > 2 else "[COLE AQUI O LINK DA SKILL]"
L = {l["id"]: l["start"] for l in tl["lines"]}
mmss = lambda s: f"{int(s // 60)}:{int(s % 60):02d}"
caps = [(0, "Um mapa inteiro feito de código"), (L["p1"], "Por que um mapa (contorno e projeção)"),
        (L["p2"], "O papel e o mar (linhas de rumo e anéis da costa)"), (L["p3"], "Os erros da primeira versão"),
        (L["p4"], "A viagem: datas da carta de Caminha"), (L["p5"], "A mesa, a vela e a frota"),
        (L["f1"], "Skill grátis")]
TITULO = "Claude fez este mapa: a viagem de Cabral só com código (skill grátis)"
print(f"""TÍTULO:
{TITULO}

DESCRIÇÃO:
Um mapa antigo animado, feito só com código pelo Claude Code: a viagem de Pedro Álvares Cabral em 1500, de Lisboa até o Monte Pascoal. Papel queimado, quatro rosas dos ventos, 128 linhas de rumo, mais de 22 mil pinceladas, a mesa com astrolábio, ampulheta e vela, e a frota cruzando o Atlântico. Só o contorno dos continentes vem de um mapa público (Natural Earth); o resto é código. Sem desenho, sem vídeo de IA, sem banco de imagens. Mostro como foi feito, inclusive os erros do caminho.

🎁 SKILL GRÁTIS (tudo o que foi usado neste vídeo):
{link}

O que vem na pasta:
• SKILL.md: as regras e o passo a passo para o Claude Code
• mapa.js: o motor do mapa
• viagem.js: os lugares, as datas e a rota (troque para fazer outra viagem)
• faz_terra.js: gera o contorno de outra parte do mundo
• projeto/: os slides deste vídeo, o roteiro, e os scripts de voz (tts.py, gemini_lote.py), render (render.js) e trilha (audio.py)

Como usar:
1. Coloque a pasta em .claude/skills/ dentro do seu projeto
2. Abra o Claude Code e peça o seu mapa numa frase (ex.: "a viagem de Colombo em 1492")
3. Precisa de Node, Playwright, Python e ffmpeg (instruções no LEIA-ME.md)

⏱️ Capítulos
""" + "\n".join(f"{mmss(t)} {n}" for t, n in caps) + """

Fontes: datas da Carta de Pero Vaz de Caminha (1500). O caminho no meio do oceano é aproximado: a carta não dá a rota exata. A projeção de Mercator (1569) é posterior à viagem; foi usada para o litoral ficar como estamos acostumados a ver.
Contorno da terra: Natural Earth (domínio público), via world-atlas.
Ferramentas: Claude Code, Playwright (Chromium), ffmpeg, Python. Voz: Google Gemini TTS. Fontes tipográficas: Newsreader, DM Sans e JetBrains Mono (SIL OFL).

Qual cena você quer ver feita só com código? Comenta aí 👇

#claudecode #mapaanimado #cabral #programação #ia""")
