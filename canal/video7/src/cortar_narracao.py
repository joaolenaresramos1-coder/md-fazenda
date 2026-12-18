"""cortar_narracao.py — corta uma narração gravada num arquivo só em um .wav por fala do roteiro.
Alinha as palavras transcritas (faster-whisper, com tempo por palavra) ao texto do roteiro
e corta no ponto mais silencioso entre uma fala e a próxima.
uso: python cortar_narracao.py roteiro.json narracao.wav palavras.json pasta_saida"""
import json, os, re, sys, unicodedata, wave, difflib
import numpy as np

rot, wav_in, words_in, out = sys.argv[1:5]
R = json.load(open(rot)); W = json.load(open(words_in))
w = wave.open(wav_in); SR = w.getframerate()
A = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768

def norm(s):
    s = unicodedata.normalize("NFD", s.lower()); s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.findall(r"[a-z0-9]+", s)

script, dono = [], []
for i, ln in enumerate(R):
    for tk in norm(ln["txt"]): script.append(tk); dono.append(i)
trans, tw = [], []
for j, (a, b, t) in enumerate(W):
    for tk in norm(t): trans.append(tk); tw.append(j)
mapa = {}
for m in difflib.SequenceMatcher(None, script, trans, autojunk=False).get_matching_blocks():
    for k in range(m.size): mapa[m.a + k] = tw[m.b + k]

def silencio(t0, t1):             # meio do trecho silencioso mais longo entre t0 e t1 (janelas de 10 ms)
    jan = int(0.01 * SR); i0, i1 = max(0, int(t0 * SR)), min(len(A), int(t1 * SR))
    e = np.array([np.sqrt(np.mean(A[k:k + jan] ** 2)) for k in range(i0, i1 - jan, jan)])
    if len(e) == 0: return (t0 + t1) / 2
    lim = max(10 ** (-40 / 20), e.min() * 2.5); melhor, ini = (0, None), None
    for k, v in enumerate(list(e) + [1]):
        if v < lim and ini is None: ini = k
        if v >= lim and ini is not None:
            if k - ini > melhor[0]: melhor = (k - ini, ini)
            ini = None
    if melhor[1] is None: return rms_min(t0, t1)
    return (i0 + (melhor[1] + melhor[0] / 2) * jan) / SR

# o transcritor escreve números com algarismos ("1947"), e aí a fala que começa com número
# não casa com o roteiro: para essas, o corte é procurado entre as duas palavras dadas aqui
JANELA = {k: tuple(v) for k, v in json.loads(os.environ.get("JANELAS", "{}")).items()}

def rms_min(t0, t1):              # ponto mais silencioso entre t0 e t1
    i0, i1 = int(t0 * SR), int(t1 * SR); jan = int(0.02 * SR)
    if i1 - i0 <= jan: return (t0 + t1) / 2
    e = [np.sqrt(np.mean(A[k:k + jan] ** 2)) for k in range(i0, i1 - jan, jan // 2)]
    return (i0 + int(np.argmin(e)) * (jan // 2) + jan // 2) / SR

cortes = [0.0]
for i in range(len(R) - 1):
    ult = max((mapa[k] for k in range(len(script)) if dono[k] == i and k in mapa), default=None)
    pri = min((mapa[k] for k in range(len(script)) if dono[k] == i + 1 and k in mapa), default=None)
    if ult is None or pri is None: raise SystemExit(f"não achei a fala {R[i]['id']} / {R[i+1]['id']} na gravação")
    if R[i + 1]["id"] in JANELA: cortes.append(silencio(*JANELA[R[i + 1]["id"]])); continue
    gaps = [(W[j + 1][0] - W[j][1], j) for j in range(ult, max(ult + 1, pri))]
    g, j = max(gaps)
    cortes.append(silencio(W[j][1] - 0.15, W[j + 1][0] + 0.30))
cortes.append(len(A) / SR)

def apara(seg):                   # tira silêncio das pontas, deixa 60 ms
    jan = int(0.01 * SR); lim = 10 ** (-42 / 20)
    e = np.array([np.sqrt(np.mean(seg[k:k + jan] ** 2)) for k in range(0, max(1, len(seg) - jan), jan)])
    voz = np.where(e > lim)[0]
    if len(voz) == 0: return seg
    a = max(0, voz[0] * jan - int(.06 * SR)); b = min(len(seg), (voz[-1] + 1) * jan + int(.06 * SR))
    return seg[a:b]

import os; os.makedirs(out, exist_ok=True)
for i, ln in enumerate(R):
    seg = apara(A[int(cortes[i] * SR):int(cortes[i + 1] * SR)])
    o = wave.open(f"{out}/{i:02d}_{ln['id']}.wav", "w"); o.setnchannels(1); o.setsampwidth(2); o.setframerate(SR)
    o.writeframes((np.clip(seg, -1, 1) * 32767).astype(np.int16).tobytes()); o.close()
    print(f"{i:02d} {ln['id']:>4} {cortes[i]:7.2f}-{cortes[i+1]:7.2f}  {len(seg)/SR:5.2f}s  {ln['txt'][:60]}")
