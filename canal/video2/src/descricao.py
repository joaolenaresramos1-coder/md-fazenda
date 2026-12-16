"""descricao.py — gera a descrição do YouTube com capítulos tirados do timeline.json.
uso: python descricao.py timeline.json LINK_DA_SKILL > DESCRICAO_YOUTUBE.txt"""
import json, sys
tl = json.load(open(sys.argv[1])); link = sys.argv[2] if len(sys.argv) > 2 else "[COLE AQUI O LINK DA SKILL]"
L = {l["id"]: l["start"] for l in tl["lines"]}
mmss = lambda s: f"{int(s // 60)}:{int(s % 60):02d}"
caps = [(0, "Cena pronta: tudo é código"), (L["p1"], "A regra da capa"), (L["p2"], "Céu e nuvens iluminadas"),
        (L["p3"], "O mar que reflete o céu (e o erro das manchas)"), (L["p4"], "Penhasco, farol e primeiro plano"),
        (L["p5"], "Luz e acabamento (e o sol que sumiu)"), (L["p6"], "Mesmo código, outra luz: lua cheia"),
        (L["f1"], "Tudo junto: do pôr do sol à noite"), (L["e1"], "Skill grátis")]
TITULO = "Claude fez este mar: pôr do sol e lua cheia só com código (skill grátis)"
print(f"""TÍTULO:
{TITULO}

DESCRIÇÃO:
Como fazer um pôr do sol no mar só com código, usando o Claude Code: céu, nuvens iluminadas, mar que reflete o céu, farol, veleiro e capim no vento. E no final, com o mesmo código, a cena vira uma noite de lua cheia. Sem desenho, sem vídeo de IA, sem banco de imagens. Mostro o método inteiro, inclusive os erros do caminho.

🎁 SKILL GRÁTIS (tudo o que foi usado neste vídeo):
{link}

O que vem na pasta:
• SKILL.md: as regras e o passo a passo para o Claude Code
• mar.js: o motor da cena, com o modo sol e o modo lua
• projeto/: os slides deste vídeo, o roteiro, e os scripts de voz (tts.py), render (render.js), trilha (audio.py) e loop (loop.js + fazloop.py)

Como usar:
1. Coloque a pasta em .claude/skills/ dentro do seu projeto
2. Abra o Claude Code e peça o seu mar numa frase (ex.: "um mar ao amanhecer")
3. Precisa de Node, Playwright, Python e ffmpeg (instruções no LEIA-ME.md)

⏱️ Capítulos
""" + "\n".join(f"{mmss(t)} {n}" for t, n in caps) + """

Ferramentas: Claude Code, Playwright (Chromium), ffmpeg, Python""" + {"gemini": ". Voz: Google Gemini TTS", "elevenlabs": ". Voz: ElevenLabs", "piper": ". Voz: Piper (voz offline)"}.get(tl.get("voz"), "") + """. Fontes: Newsreader, DM Sans e JetBrains Mono (SIL OFL).

Esse vídeo responde a pergunta do anterior: lua cheia sobre o mar. E a chuva de meteoros na cidade? Fica pro próximo, se vocês quiserem. Comenta aí 👇

#claudecode #animação #pordosol #programação #ia""")
