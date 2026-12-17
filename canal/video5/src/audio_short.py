"""audio_short.py — trilha do Short: narração no tempo certo, cama musical baixa e efeitos feitos em código.
uso: python audio_short.py ../short/voz/timeline.json ../short/legendas.js saida.wav"""
import json, sys, wave, re
import numpy as np

SR = 44100
tl = json.load(open(sys.argv[1]))
S = json.loads(re.sub(r"^window\.SHORT = |;\s*$", "", open(sys.argv[2]).read().strip()))
dur = tl["total"] + 0.3
N = int(dur * SR); t = np.arange(N) / SR
L = {l["id"]: l for l in S["linhas"]}
rng = np.random.default_rng(3)

def le_wav(p):
    w = wave.open(p); a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
    return np.interp(np.arange(0, len(a), w.getframerate() / SR), np.arange(len(a)), a).astype(np.float32)

voz = np.zeros(N, np.float32)
for l in tl["lines"]:
    a = le_wav(l["wav"]); i = int(l["start"] * SR); voz[i:i + len(a)] += a[: N - i]
voz *= 0.85 / (np.abs(voz).max() + 1e-9)

# cama: acordes longos e um pulso leve (Short pede um pouco de ritmo)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
acordes = [[45, 52, 57, 60, 64], [41, 48, 53, 57, 60], [43, 50, 55, 59, 62], [40, 47, 52, 55, 59]]  # Am F G Em
pad = np.zeros(N, np.float32); B = 4.0
for k in range(int(dur / B) + 2):
    t0 = k * B - 0.5; i0, i1 = max(0, int(t0 * SR)), min(N, int((t0 + B + 1.5) * SR))
    if i0 >= i1: continue
    tt = t[i0:i1] - t0; env = (np.clip(tt / 0.8, 0, 1) * np.clip((B + 1.5 - tt) / 1.5, 0, 1)) ** 1.5
    s = sum(np.sin(2 * np.pi * hz(m + (12 if j else 0)) * tt + j) * (0.45 if j else 0.8) for j, m in enumerate(acordes[k % 4]))
    pad[i0:i1] += s * env
pad /= np.abs(pad).max()
pulso = np.zeros(N, np.float32)
for b in np.arange(0.0, dur, 0.5):                       # bumbo macio a 120 bpm, mais fraco embaixo da voz
    i = int(b * SR); n = min(int(0.25 * SR), N - i); x = np.arange(n) / SR
    pulso[i:i + n] += np.sin(2 * np.pi * (55 + 60 * np.exp(-x * 30)) * x) * np.exp(-x * 14)
musica = pad * 0.7 + pulso * 0.45
env = np.clip(t / 0.4, 0, 1) * np.clip((dur - t) / 1.2, 0, 1)
musica *= env

fx = np.zeros(N, np.float32)
def poe(t0, s, g=1.0):
    i = int(t0 * SR); n = min(len(s), N - i)
    if i < N and n > 0: fx[i:i + n] += s[:n] * g
def clique():
    n = int(0.03 * SR); x = np.arange(n) / SR; r = rng.standard_normal(n).astype(np.float32)
    return (r * np.exp(-x * 260) + np.sin(2 * np.pi * 2400 * x) * np.exp(-x * 180) * 0.6).astype(np.float32)
# relés clicando: da palavra "relés" até o fim de s3
p3 = {w[0].strip(".,:").upper(): w[1] for w in L["s3"]["palavras"]}
a, b = p3.get("RELÉS", L["s3"]["start"] + 2), L["s3"]["start"] + L["s3"]["dur"]
tt = a
while tt < b:
    poe(tt, clique(), 0.5 + 0.4 * rng.random()); tt += 0.06 + rng.random() * 0.16
cl = p3.get("CLIQUE", b - 0.4); poe(cl, clique(), 1.4)
# alarme no "problema"
p4 = {w[0].strip(".,:").upper(): w[1] for w in L["s4"]["palavras"]}; ta = p4.get("PROBLEMA", L["s4"]["start"])
for k in range(3):
    n = int(0.16 * SR); x = np.arange(n) / SR; poe(ta + k * 0.28, np.sign(np.sin(2 * np.pi * 660 * x)) * 0.25 * np.clip(x / 0.01, 0, 1) * np.clip((0.16 - x) / 0.02, 0, 1), 0.5)
# fita puxada (no caderno)
s6 = L["s6"]; t6 = s6["start"] + 0.36 * (s6["dur"] + 0.5) + 0.05
n = int(0.35 * SR); x = np.arange(n) / SR; r = rng.standard_normal(n).astype(np.float32)
r = np.convolve(r, np.ones(6) / 6, "same"); poe(t6, r * (1 + 0.6 * np.sin(2 * np.pi * 70 * x)) * np.exp(-((x - 0.15) / 0.1) ** 2) * 0.5)
# asas batendo: no fim, quando a mariposa chega na tela
s10 = L["s10"]; ini = s10["start"]; fim = S["total"]
pz = ini + 0.7 * (fim - ini)
n = int(1.2 * SR); x = np.arange(n) / SR; r = rng.standard_normal(n).astype(np.float32)
poe(pz - 1.2, r * (0.5 + 0.5 * np.sin(2 * np.pi * 22 * x)) ** 2 * np.clip(x / 0.6, 0, 1) * 0.18)
n = int(0.5 * SR); x = np.arange(n) / SR; poe(pz, np.sin(2 * np.pi * 880 * x) * np.exp(-x * 9) * 0.35 + np.sin(2 * np.pi * 1320 * x) * np.exp(-x * 12) * 0.2)

fundo = musica * 0.13 + fx * 0.22
st = np.stack([voz + fundo, voz + np.concatenate([np.zeros(500, np.float32), fundo[:-500]])], 1)
st /= max(1.0, np.abs(st).max() / 0.97)
w = wave.open(sys.argv[3], "w"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype(np.int16).tobytes()); w.close()
print("ok", round(dur, 2))
