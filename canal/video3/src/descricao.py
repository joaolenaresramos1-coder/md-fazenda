"""descricao.py — gera a descrição do YouTube com capítulos tirados do timeline.json.
uso: python descricao.py timeline.json LINK_DA_SKILL > DESCRICAO_YOUTUBE.txt"""
import json, sys
tl = json.load(open(sys.argv[1])); link = sys.argv[2] if len(sys.argv) > 2 else "[COLE AQUI O LINK DA SKILL]"
L = {l["id"]: l["start"] for l in tl["lines"]}
mmss = lambda s: f"{int(s // 60)}:{int(s % 60):02d}"
caps = [(0, "Uma cidade inteira feita de código"), (L["p1"], "A cena primeiro (e três rodadas de pedido)"),
        (L["p2"], "Céu, Via Láctea e meteoros (e o erro do zero)"), (L["p3"], "A cidade em camadas"),
        (L["p4"], "Baía, ponte e balsa (e o reflexo que virou outro barco)"), (L["p5"], "A personagem: de costas pra perfil"),
        (L["p6"], "O ipê"), (L["f1"], "A luz e o desfoque caro demais"), (L["e1"], "Skill grátis")]
TITULO = "Claude fez esta cidade: chuva de meteoros só com código (skill grátis)"
print(f"""TÍTULO:
{TITULO}

DESCRIÇÃO:
Uma cidade à noite, com chuva de meteoros, feita só com código pelo Claude Code: mais de 6.500 estrelas, 111 meteoros, mais de 3.600 janelas acesas e mais de 120 mil florzinhas no ipê. Baía com reflexo, ponte, balsa, roda-gigante e uma personagem olhando o céu. Sem desenho, sem vídeo de IA, sem banco de imagens. Mostro como foi feito, inclusive os erros do caminho.

🎁 SKILL GRÁTIS (tudo o que foi usado neste vídeo):
{link}

O que vem na pasta:
• SKILL.md: as regras e o passo a passo para o Claude Code
• cidade.js: o motor da cena
• projeto/: os slides deste vídeo, o roteiro, e os scripts de voz (tts.py, gemini_lote.py), render (render.js), trilha (audio.py) e loop (loop.js + fazloop.py)

Como usar:
1. Coloque a pasta em .claude/skills/ dentro do seu projeto
2. Abra o Claude Code e peça a sua cena numa frase (ex.: "uma cidade com neve caindo")
3. Precisa de Node, Playwright, Python e ffmpeg (instruções no LEIA-ME.md)

⏱️ Capítulos
""" + "\n".join(f"{mmss(t)} {n}" for t, n in caps) + """

Ferramentas: Claude Code, Playwright (Chromium), ffmpeg, Python. Voz: Google Gemini TTS. Fontes: Newsreader, DM Sans e JetBrains Mono (SIL OFL).

No vídeo do farol, a chuva de meteoros na cidade ficou pro próximo: é este. E agora, qual cena você quer ver feita só com código? Comenta aí 👇

#claudecode #animação #chuvademeteoros #programação #ia""")
