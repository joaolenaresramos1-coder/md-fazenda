"""descricao.py — gera a descrição do YouTube com capítulos tirados do timeline.json.
uso: python descricao.py timeline.json LINK_DA_SKILL > DESCRICAO.txt"""
import json, sys
tl = json.load(open(sys.argv[1])); link = sys.argv[2] if len(sys.argv) > 2 else "[COLE AQUI O LINK DA SKILL]"
L = {l["id"]: l["start"] for l in tl["lines"]}
mmss = lambda s: f"{int(s // 60)}:{int(s % 60):02d}"
caps = [(0, "Cena pronta: tudo é código"), (L["p1"], "Do código ao vídeo"), (L["p2"], "O céu e as 3.000 estrelas"),
        (L["p3"], "A aurora (e o erro das listras)"), (L["p4"], "O lago e o reflexo"), (L["p5"], "Vaga-lumes e profundidade"),
        (L["p6"], "A voz e o som"), (L["p7"], "O que ninguém te conta"), (L["f1"], "O plano final (20 s)"), (L["e1"], "Skill grátis")]
print(f"""Como fazer um céu noturno de anime só com código, usando o Claude Code: estrelas, aurora, lago com reflexo e vaga-lumes. Sem desenho, sem vídeo de IA, sem banco de imagens. Mostro o método inteiro, inclusive os erros reais que aconteceram no caminho.

🎁 SKILL GRÁTIS (tudo o que foi usado neste vídeo):
{link}

O que vem na pasta:
• SKILL.md: as regras e o passo a passo para o Claude Code
• noite.js: o motor da cena (céu, estrelas, aurora, lago, vaga-lumes, câmera)
• projeto/: os slides deste vídeo, o roteiro, e os scripts de voz (tts.py), render (render.js) e trilha (audio.py)

Como usar:
1. Coloque a pasta em .claude/skills/ dentro do seu projeto
2. Abra o Claude Code e peça a sua cena numa frase (ex.: "lua cheia sobre o mar")
3. Precisa de Node, Playwright, Python e ffmpeg (instruções no LEIA-ME.md)

⏱️ Capítulos
""" + "\n".join(f"{mmss(t)} {n}" for t, n in caps) + """

Ferramentas: Claude Code, Playwright (Chromium), ffmpeg, Python""" + {"gemini": ". Voz: Google Gemini TTS", "elevenlabs": ". Voz: ElevenLabs", "piper": ". Voz: Piper (voz offline)"}.get(tl.get("voz"), "") + """. Fontes: Newsreader, DM Sans e JetBrains Mono (SIL OFL).

Qual céu no próximo vídeo: lua cheia sobre o mar ou chuva de meteoros na cidade? Comenta aí 👇

#claudecode #animação #anime #programação #ia""")
