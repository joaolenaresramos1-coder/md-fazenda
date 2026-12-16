"""gemini_lote.py — gera a narração inteira com o Gemini TTS em poucos pedidos (um por parte do vídeo).
Serve para o plano gratuito, que tem um limite baixo de pedidos por dia (10 no gemini-3.8-flash-tts).
Cada bloco fica salvo; se a cota acabar no meio, rode de novo no dia seguinte e ele continua de onde parou.
No fim junta tudo em narracao.wav. Depois:
  python3 words.py pasta/narracao.wav pasta/palavras.json
  python3 cortar_narracao.py roteiro.json pasta/narracao.wav pasta/palavras.json voz
  TTS=gravada python3 tts.py roteiro.json voz
uso: GEMINI_VOZ=Rami GEMINI_TTS_MODEL=gemini-3.8-flash-tts python3 gemini_lote.py roteiro.json pasta"""
import json, os, re, sys, wave, base64, urllib.request, urllib.error
import numpy as np

rot, pasta = sys.argv[1], sys.argv[2]
os.makedirs(pasta, exist_ok=True)
R = json.load(open(rot))
MODELO = os.environ.get("GEMINI_TTS_MODEL", "gemini-3.8-flash-tts")
VOZ = os.environ.get("GEMINI_VOZ", "Rami")
SR = 24000

# um bloco novo em cada cartão de parte (p1, p2...) e no plano final (f1)
blocos = []
for ln in R:
    if not blocos or re.fullmatch(r"p\d+", ln["id"]) or ln["id"] == "f1": blocos.append([])
    blocos[-1].append(ln)

def pede(texto):
    corpo = {"contents": [{"parts": [{"text": texto}]}],
             "generationConfig": {"responseModalities": ["AUDIO"], "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": VOZ}}}}}
    req = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{MODELO}:generateContent",
                                 data=json.dumps(corpo).encode(), headers={"Content-Type": "application/json",
                                 "x-goog-api-key": os.environ.get("GEMINI_API_KEY", "via-proxy")})
    d = json.load(urllib.request.urlopen(req, timeout=600))
    return base64.b64decode(d["candidates"][0]["content"]["parts"][0]["inlineData"]["data"])

def limpa(a):
    """O áudio do Gemini TTS chega com uma rajada de chiado no volume máximo nos últimos ~0,15 s
    (aconteceu em todos os blocos da voz Rami). Troca essa rajada por silêncio e suaviza as bordas."""
    a = a.astype(np.float32); W = int(0.01 * SR)
    for i in range(max(0, len(a) - int(0.5 * SR)), len(a) - W + 1, W // 2):
        x = a[i:i + W]
        if np.sqrt(np.mean(x ** 2)) > 9000 and np.mean(np.abs(np.diff(np.sign(x)))) / 2 > 0.1:
            c = max(0, i - W); f = int(0.012 * SR)
            a[max(0, c - f):c] *= np.linspace(1, 0, c - max(0, c - f)); a[c:] = 0; break
    f = int(0.008 * SR); a[:f] *= np.linspace(0, 1, f); a[-f:] *= np.linspace(1, 0, f)
    return np.round(a).astype(np.int16)

partes = []
for n, b in enumerate(blocos):
    arq = os.path.join(pasta, f"bloco_{n:02d}.wav")
    if not os.path.exists(arq):
        texto = "\n\n".join(ln["txt"] for ln in b)
        try: pcm = pede(texto)
        except urllib.error.HTTPError as e:
            raise SystemExit(f"bloco {n} ({b[0]['id']}…{b[-1]['id']}): Gemini {e.code} {e.read()[:400]!r}\nRode de novo mais tarde: os blocos prontos ficam salvos.")
        w = wave.open(arq, "w"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm); w.close()
    w = wave.open(arq); a = limpa(np.frombuffer(w.readframes(w.getnframes()), np.int16)); partes.append(a)
    print(f"bloco {n}: {b[0]['id']}…{b[-1]['id']}  {len(a) / SR:6.1f} s")

pausa = np.zeros(int(0.8 * SR), np.int16)
tudo = np.concatenate([x for a in partes for x in (a, pausa)])
w = wave.open(os.path.join(pasta, "narracao.wav"), "w"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(tudo.tobytes()); w.close()
print(f"narracao.wav: {len(tudo) / SR:.1f} s em {len(blocos)} pedidos")
