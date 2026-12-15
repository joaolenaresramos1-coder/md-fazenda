---
name: ceu-noturno
description: Cria cenas de céu noturno estilo anime 100% em código (canvas) — estrelas que piscam no próprio ritmo, via láctea, aurora em cortinas, montanhas em camadas, lago com reflexo em faixas, vaga-lumes e câmera. Use quando o usuário pedir uma cena noturna, céu estrelado, aurora, lago à noite ou vaga-lumes para um vídeo animado.
---

# Céu noturno de anime (skill do canal Cena em Código)

O motor está em `noite.js`. Ele desenha em qualquer `<canvas>` e é determinístico: o mesmo tempo `t` gera sempre o mesmo frame, então dá para renderizar frame a frame (Playwright + ffmpeg).

```js
Noite.draw(canvas, { t: segundos, cam: 0.3, lake: 'ripple', aurora: 1, fireflies: 1 });
```

## Parâmetros

| opção | valores | efeito |
|---|---|---|
| `t` | segundos | tempo da animação |
| `cam` | 0 → 1 | câmera subindo (o chão desce e aparece mais céu) |
| `sky` | `'full'` / `'flat'` | degradê de 3 cores / degradê "papel de parede" (versão errada) |
| `stars` | 0 → 1 | fração das 3.000 estrelas visíveis |
| `sync` | `true` | BUG proposital: todas piscam juntas (para mostrar o "antes") |
| `milky` | 0 → 1 | via láctea |
| `aurora` | 0 → 1 | força da aurora |
| `auroraMode` | `'curtain'` / `'flat'` | cortinas em camadas / faixa sólida (versão errada) |
| `ground` | `true` / `false` | montanhas, pinheiros e cabana |
| `lake` | `'ripple'` / `'mirror'` / `'none'` | reflexo em faixas / espelho (versão errada) / sem lago |
| `ripple`, `lakeDark` | 0 → 1 | intensidade das faixas e escurecimento da água (-20% de luz) |
| `fireflies`, `fireflyMode` | 0 → 1, `'glow'` / `'dust'` | vaga-lumes que "respiram" / pontinhos parados (versão errada) |
| `shooting` | `[t0, …]` | estrelas cadentes nesses tempos |

## Regras de arte (não quebre)

1. **Céu**: três cores: azul-marinho no topo, violeta no meio e um brilho quente no horizonte. Nunca preto → azul.
2. **Estrelas**: cada uma com o próprio ritmo, e só 1 em cada 10 pisca de verdade. Algumas "heroínas" com brilho em cruz.
3. **Aurora**: 3 cortinas, cada uma numa velocidade. Verde embaixo, rosa no alto, sumindo no escuro. Desenhe em meia resolução e desfoque um pouco para não aparecerem listras.
4. **Lago**: reflexo cortado em faixas de 2 px, cada uma deslocada por senos, mais longe = mais deslocada. Escureça cerca de 20%, porque a água devolve menos luz.
5. **Vaga-lumes**: caminho próprio (soma de senos) e brilho que acende devagar, como respiração.
6. **Profundidade**: montanhas mais distantes são mais claras e frias, com névoa entre as camadas.

## Como pedir uma cena nova

Descreva em uma frase ("lua cheia sobre o mar, com névoa") e edite o motor: adicione um parâmetro novo em vez de duplicar código. Para cada novo elemento, guarde também a "versão errada", que serve para o antes/depois do vídeo.
