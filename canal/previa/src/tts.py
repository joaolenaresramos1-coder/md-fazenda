"""Gera um .wav por linha do roteiro (piper, voz pt_BR) e um timeline.json com os tempos."""
import json, subprocess, sys, wave, os
src, voice, out = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(out, exist_ok=True)
lines = json.load(open(src))
t, tl = 1.2, []           # começa após 1.2s de imagem
for i, ln in enumerate(lines):
    t += ln.get("gap", 0)
    wav = f"{out}/{i:02d}_{ln['id']}.wav"
    subprocess.run([sys.executable, "-m", "piper", "-m", voice, "--length-scale", "1.02",
                    "--sentence-silence", "0.25", "-f", wav],
                   input=ln.get("tts", ln["txt"]).encode(), check=True, capture_output=True)
    w = wave.open(wav); d = w.getnframes() / w.getframerate()
    tl.append({"id": ln["id"], "txt": ln["txt"], "start": round(t, 3), "dur": round(d, 3), "wav": wav})
    t += d + 0.28 + ln.get("post", 0)
json.dump({"lines": tl, "total": round(t + 0.5, 2)}, open(f"{out}/timeline.json", "w"), ensure_ascii=False, indent=1)
print("total", t)
