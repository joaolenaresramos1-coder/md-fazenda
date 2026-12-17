import sys, wave, json, numpy as np
from faster_whisper import WhisperModel
w = wave.open(sys.argv[1]); sr = w.getframerate()
a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
a = np.interp(np.arange(0, len(a), sr / 16000), np.arange(len(a)), a).astype(np.float32)
m = WhisperModel(__import__("os").environ.get("WHISPER","small"), device="cpu", compute_type="int8")
segs, _ = m.transcribe(a, language="pt", word_timestamps=True, vad_filter=False)
out = []
for s in segs:
    for wd in s.words: out.append([round(wd.start, 3), round(wd.end, 3), wd.word.strip()])
    print(f"[{s.start:6.1f}] {s.text.strip()}", flush=True)
json.dump(out, open(sys.argv[2], "w"), ensure_ascii=False)
