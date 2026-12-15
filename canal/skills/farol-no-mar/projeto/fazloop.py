# fazloop.py: junta os frames num vídeo que emenda o fim no começo (crossfade).
# uso: python3 fazloop.py pasta_frames saida.mp4 segundos_do_loop segundos_do_crossfade
import sys, os, subprocess, numpy as np
from PIL import Image
pasta, saida, L, X = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
n, x = round(L * 30), round(X * 30)
tmp = pasta + '_loop'; os.makedirs(tmp, exist_ok=True)
fr = lambda i: np.asarray(Image.open(f'{pasta}/f_{i:04d}.jpg'), dtype=np.float32)
for i in range(n):
    if i < x:   # começo = mistura do fim (n+i) com o começo (i): o último frame emenda no primeiro
        w = i / x; im = fr(n + i) * (1 - w) + fr(i) * w
        Image.fromarray(im.round().astype(np.uint8)).save(f'{tmp}/f_{i:04d}.jpg', quality=95)
    else:
        os.link(f'{pasta}/f_{i:04d}.jpg', f'{tmp}/f_{i:04d}.jpg') if not os.path.exists(f'{tmp}/f_{i:04d}.jpg') else None
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '30', '-i', f'{tmp}/f_%04d.jpg', '-c:v', 'libx264', '-crf', '18',
                '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', saida], check=True)
print('ok', saida)
