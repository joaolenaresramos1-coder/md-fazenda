"""audio.py — monta a trilha: narração no tempo certo + uma cama musical constante feita em código.
Regras do canal aplicadas: a voz nunca é esticada; a música não pula embaixo da voz;
um instante de silêncio antes do grande momento (a cena final).
uso: python audio.py timeline.json saida.wav [trilha_do_short.wav]
Vídeo 5: o Short inteiro toca depois da fala f1 (começa 0,3 s depois do fim dela, igual ao video.js);
a música do vídeo some enquanto ele toca, e o áudio dele (voz, música e efeitos) entra no lugar."""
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
short = None
if len(sys.argv) > 3 and "f1" in L:
    short = le_wav(sys.argv[3]) if wave.open(sys.argv[3]).getnchannels() == 1 else None
    if short is None:                                   # estéreo -> mono
        w_ = wave.open(sys.argv[3]); a_ = np.frombuffer(w_.readframes(w_.getnframes()), np.int16).astype(np.float32).reshape(-1, 2).mean(1) / 32768
        short = np.interp(np.arange(0, len(a_), w_.getframerate() / SR), np.arange(len(a_)), a_).astype(np.float32)
    t0s = L["f1"]["start"] + L["f1"]["dur"] + 0.3
    t1s = t0s + len(short) / SR
    rampa(t0s - 0.8, t0s - 0.05, 1, 0)                  # a música do vídeo sai antes do Short
    env[int((t0s - 0.05) * SR):int((t1s + 0.2) * SR)] = 0
    rampa(t1s + 0.2, t1s + 1.6, 0, 1)                   # e volta pro pedido final
    ativo = np.abs(voz) > 0.02
    alvo = np.sqrt(np.mean(voz[ativo] ** 2)); atual = np.sqrt(np.mean(short[np.abs(short) > 0.02] ** 2))
    short *= alvo / atual                               # o Short no mesmo volume da narração
    i = int(t0s * SR); voz[i:i + len(short)] += short[: N - i]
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
