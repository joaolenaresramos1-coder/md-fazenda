"""tts.py — gera um .wav por fala do roteiro e o timeline.json (início e duração de cada fala).

uso:  python tts.py roteiro.json pasta_saida

Escolha a voz pela variável TTS:
  TTS=gemini      -> Google Gemini TTS   (chave em GEMINI_API_KEY; voz em GEMINI_VOZ; modelo em GEMINI_TTS_MODEL)
  TTS=elevenlabs  -> ElevenLabs          (precisa de ELEVENLABS_API_KEY e ELEVENLABS_VOICE_ID)
  TTS=piper       -> voz offline gratuita (padrão; precisa de PIPER_VOICE=caminho/pt_BR-faber-medium.onnx)

Regras: a voz nunca é esticada; a imagem é que se ajusta à voz.
Campos do roteiro: txt (o que é dito), tts (grafia fonética, usada só pela voz offline),
gap (pausa antes da fala), post (pausa depois), hold (a próxima fala só começa N s depois do início desta).
"""
import base64, json, os, ssl, subprocess, sys, time, urllib.error, urllib.request, wave

src, out = sys.argv[1], sys.argv[2]
MOTOR = os.environ.get("TTS", "piper")
os.makedirs(out, exist_ok=True)
CTX = ssl.create_default_context(cafile=os.environ.get("SSL_CERT_FILE") or None)


def salva_pcm(caminho, pcm, sr):
    w = wave.open(caminho, "w"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(pcm); w.close()


def post_json(url, corpo, cab):
    req = urllib.request.Request(url, data=json.dumps(corpo).encode(), headers={"Content-Type": "application/json", **cab})
    with urllib.request.urlopen(req, context=CTX, timeout=120) as r:
        return r.read()


def voz_gemini(texto, wav):
    modelo = os.environ.get("GEMINI_TTS_MODEL", "gemini-2.5-flash-preview-tts")
    estilo = os.environ.get("GEMINI_ESTILO", "Fale em português do Brasil, num tom calmo, amigável e confiante")
    corpo = {"contents": [{"parts": [{"text": f"{estilo}: {texto}" if estilo else texto}]}],   # GEMINI_ESTILO="" manda só o texto (modelos que leem a instrução em voz alta)
             "generationConfig": {"responseModalities": ["AUDIO"], "speechConfig": {"voiceConfig": {
                 "prebuiltVoiceConfig": {"voiceName": os.environ.get("GEMINI_VOZ", "Charon")}}}}}
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{modelo}:generateContent"
    for tentativa in range(6):       # limite de uso (429) ou instabilidade: espera e tenta de novo
        try:
            r = json.loads(post_json(url, corpo, {"x-goog-api-key": os.environ.get("GEMINI_API_KEY", "via-proxy")}))
            pcm = base64.b64decode(r["candidates"][0]["content"]["parts"][0]["inlineData"]["data"])
            break
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 503) or tentativa == 5: raise SystemExit(f"Gemini: {e.code} {e.read()[:300]}")
            time.sleep(15 * (tentativa + 1))
    salva_pcm(wav, apara(pcm), 24000)       # PCM 16 bits, mono, 24 kHz


def apara(pcm, sr=24000, limiar=0.012, folga=0.06):
    """Tira o silêncio do começo e do fim (o Gemini às vezes devolve uma pausa longa)."""
    import array
    a = array.array("h", pcm); n = len(a); jan = int(sr * 0.01)
    ativos = [i for i in range(0, n - jan, jan) if max(abs(x) for x in a[i:i + jan]) > limiar * 32767]
    if not ativos: return pcm
    i0 = max(0, ativos[0] - int(folga * sr)); i1 = min(n, ativos[-1] + jan + int(folga * sr))
    return a[i0:i1].tobytes()


def voz_elevenlabs(texto, wav):
    vid = os.environ["ELEVENLABS_VOICE_ID"]
    corpo = {"text": texto, "model_id": os.environ.get("ELEVENLABS_MODEL", "eleven_multilingual_v2"),
             "voice_settings": {"stability": 0.5, "similarity_boost": 0.75}}
    pcm = post_json(f"https://api.elevenlabs.io/v1/text-to-speech/{vid}?output_format=pcm_24000",
                    corpo, {"xi-api-key": os.environ["ELEVENLABS_API_KEY"]})
    salva_pcm(wav, pcm, 24000)


def voz_piper(texto, wav):
    subprocess.run([sys.executable, "-m", "piper", "-m", os.environ["PIPER_VOICE"], "--length-scale", "1.02",
                    "--sentence-silence", "0.25", "-f", wav], input=texto.encode(), check=True, capture_output=True)


lines = json.load(open(src))
t, tl, proximo_min = 1.2, [], 0
for i, ln in enumerate(lines):
    t = max(t + ln.get("gap", 0), proximo_min)
    wav = f"{out}/{i:02d}_{ln['id']}.wav"
    if not os.path.exists(wav) or os.environ.get("REFAZER"):
        if MOTOR == "gravada": raise SystemExit(f"falta a gravação {wav} (rode cortar_narracao.py antes)")
        if MOTOR == "gemini": voz_gemini(ln["txt"], wav)
        elif MOTOR == "elevenlabs": voz_elevenlabs(ln["txt"], wav)
        else: voz_piper(ln.get("tts", ln["txt"]), wav)
    w = wave.open(wav); d = w.getnframes() / w.getframerate()
    tl.append({"id": ln["id"], "txt": ln["txt"], "start": round(t, 3), "dur": round(d, 3), "wav": os.path.abspath(wav)})
    proximo_min = t + ln["hold"] if "hold" in ln else 0
    t += d + 0.28 + ln.get("post", 0)
    print(f"{ln['id']:>4}  {tl[-1]['start']:7.2f}s  {d:5.2f}s", flush=True)
json.dump({"lines": tl, "total": round(t + 0.5, 2), "voz": MOTOR}, open(f"{out}/timeline.json", "w"), ensure_ascii=False, indent=1)
print("total", round(t, 1), "s")
