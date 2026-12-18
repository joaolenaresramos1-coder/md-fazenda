"""audio.py — monta a trilha: narração no tempo certo + uma cama musical constante feita em código.
Regras do canal aplicadas: a voz nunca é esticada; a música não pula embaixo da voz;
um instante de silêncio antes do grande momento (a cena final).
uso: python audio.py timeline.json saida.wav"""
import json, sys, wave
import numpy as np

SR = 44100
tl = json.load(open(sys.argv[1]))
dur = tl["total"] + 4.0
N = int(dur * SR)
L = {l["id"]: l for l in tl["lines"]}
rng = np.random.default_rng(7)


def le_wav(p):
    w = wave.open(p)
    a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    sr = w.getframerate()
    x = np.arange(0, len(a), sr / SR)
    return np.interp(x, np.arange(len(a)), a).astype(np.float32)


# ---------- narração ----------
voz = np.zeros(N, np.float32)
for l in tl["lines"]:
    a = le_wav(l["wav"]); i = int(l["start"] * SR)
    voz[i:i + len(a)] += a[: N - i]
voz *= 0.85 / (np.abs(voz).max() + 1e-9)

# ---------- cama musical (pad suave, acordes longos) ----------
t = np.arange(N) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
acordes = [[50, 57, 61, 64, 66], [47, 54, 57, 61, 62], [43, 50, 54, 57, 62], [45, 52, 57, 59, 61]]  # Dmaj9 Bm9 Gmaj9 A
BLOCO = 8.0
pad = np.zeros(N, np.float32)
for k in range(int(dur / BLOCO) + 2):
    notas = acordes[k % 4]
    t0 = k * BLOCO - 1.5
    i0, i1 = max(0, int(t0 * SR)), min(N, int((t0 + BLOCO + 3.0) * SR))
    if i0 >= i1: continue
    tt = t[i0:i1] - t0
    env = np.clip(tt / 2.5, 0, 1) * np.clip((BLOCO + 3.0 - tt) / 3.0, 0, 1)
    env = env ** 1.5
    s = np.zeros(i1 - i0, np.float32)
    for j, m in enumerate(notas):
        f = hz(m + 12 if j else m)
        for d in (-0.12, 0, 0.13):
            s += np.sin(2 * np.pi * f * (1 + d / 100) * tt + j) * (0.5 if j else 0.8)
        s += 0.12 * np.sin(2 * np.pi * 2 * f * tt)
    s *= 1 + 0.15 * np.sin(2 * np.pi * 0.17 * tt)
    pad[i0:i1] += s * env
pad /= np.abs(pad).max()

# sininhos (pentatônica aguda) com eco
sinos = np.zeros(N, np.float32)
penta = [74, 76, 78, 81, 83, 86, 88]
tt = 2.0
while tt < dur - 4:
    m = penta[rng.integers(len(penta))]; f = hz(m)
    n = int(2.5 * SR); i = int(tt * SR); x = np.arange(min(n, N - i)) / SR
    sinos[i:i + len(x)] += (np.sin(2 * np.pi * f * x) + 0.3 * np.sin(2 * np.pi * 2.01 * f * x)) * np.exp(-x * 2.2) * 0.35
    tt += 1.6 + rng.random() * 2.8
eco = sinos.copy()
for k in range(1, 5):
    d = int(0.36 * k * SR); eco[d:] += sinos[:-d] * (0.38 ** k)
musica = pad * 0.75 + eco * 0.5

# envelope: entra, silêncio antes do plano final, volta mais forte, sai no fim
env = np.ones(N, np.float32)
def rampa(a, b, v0, v1):
    i, j = int(a * SR), int(b * SR); env[i:j] = np.linspace(v0, v1, j - i); return j
rampa(0, 2.0, 0, 1)
tem_final = all(k in L for k in ("f1", "f2", "e1")) and L["e1"]["start"] > L["f2"]["start"]   # plano final sem voz só se o e1 vier depois do f2
fim_f1 = L["f1"]["start"] + L["f1"]["dur"] if tem_final else 0
if tem_final:
    fim_f2 = L["f2"]["start"] + L["f2"]["dur"]                  # a música sobe quando a narração para
    j = rampa(fim_f2 + 0.2, fim_f2 + 2.5, 1, 5.0)               # e a cena passeia sozinha (pôr do sol -> noite)
    env[j:int((L["e1"]["start"] - 1.5) * SR)] = 5.0
    j = rampa(L["e1"]["start"] - 1.5, L["e1"]["start"], 5.0, 1)
rampa(dur - 3.5, dur, 1, 0)
env[int(dur * SR) - 1:] = 0
musica *= env

# swoosh suave nos cartões de parte
swoosh = np.zeros(N, np.float32)
for pid in [k for k in L if k[0] == "p" and k[1:].isdigit()]:     # cartões "Parte N"
    i = int((L[pid]["start"] - 0.45) * SR); n = int(0.9 * SR)
    ruido = rng.standard_normal(n).astype(np.float32)
    ruido = np.convolve(ruido, np.ones(40) / 40, mode="same")        # passa-baixa simples
    x = np.linspace(0, 1, n); swoosh[i:i + n] += ruido * np.sin(np.pi * x) ** 2 * 1.4

fundo = musica * 0.11 + swoosh * 0.05
off = int(0.012 * SR)                       # leve espaço estéreo: o fundo atrasa 12 ms à direita
dir_ = np.concatenate([np.zeros(off, np.float32), fundo[:-off]])
st = np.stack([voz + fundo, voz + dir_], 1)
st /= max(1.0, np.abs(st).max() / 0.97)
w = wave.open(sys.argv[2], "w"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
w.writeframes((st * 32767).astype(np.int16).tobytes()); w.close()
print("ok", dur)
