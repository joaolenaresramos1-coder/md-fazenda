"""monta_jogo.py — junta jogar.html, jogo.js e as fontes num arquivo HTML só (../lume-jogo.html)."""
import base64, re
h = open('jogar.html', encoding='utf-8').read()
js = open('jogo.js', encoding='utf-8').read()
h = h.replace('<script src="jogo.js"></script>', '<script>\n' + js + '\n</script>')
h = re.sub(r'url\((fonts/[^)]+\.woff2)\)', lambda m: 'url(data:font/woff2;base64,' + base64.b64encode(open(m.group(1), 'rb').read()).decode() + ')', h)
assert 'src="jogo.js"' not in h and 'url(fonts/' not in h
open('../lume-jogo.html', 'w', encoding='utf-8').write(h)
print(len(h) // 1024, 'KB')
