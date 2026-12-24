"""Dibuja el esquema de la luz que se curva junto al Sol (película c10-einstein). Uso: python3 light_bend.py"""
import numpy as np
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parents[2] / 'public/history/films/img/c10-einstein-bend.webp'
W, H, K = 1200, 1600, 2
rng = np.random.default_rng(3)
im = Image.new('RGB', (W * K, H * K), '#050912')
glow = Image.new('RGB', im.size, 'black')
d, g = ImageDraw.Draw(im), ImageDraw.Draw(glow)
for x, y, r in zip(rng.uniform(0, W, 220), rng.uniform(0, H, 220), rng.uniform(.6, 2.2, 220)):
    d.ellipse([(x - r) * K, (y - r) * K, (x + r) * K, (y + r) * K], fill='#8d9ab5')
sx, sy, sr = 600, 800, 150
g.ellipse([(sx - 230) * K, (sy - 230) * K, (sx + 230) * K, (sy + 230) * K], fill='#d98a1f')


def star(x, y, r, color):
    g.ellipse([(x - 3 * r) * K, (y - 3 * r) * K, (x + 3 * r) * K, (y + 3 * r) * K], fill=color)
    d.ellipse([(x - r) * K, (y - r) * K, (x + r) * K, (y + r) * K], fill='white')


# La curvatura real (1,75 segundos de arco) no se vería: está exagerada para que se entienda.
y = np.linspace(120, 1480, 400)
bend = 60 * np.log1p(np.exp((sy - y) / 90)) * 90 / 90
x = 835 - bend * .62
eye = (835 - 60 * np.log1p(np.exp((sy - 1480) / 90)) * .62, 1480)
star(x[0], 120, 11, '#6f8fd0')
star(835, 120, 8, '#40506f')
for a in range(0, 1360, 34):
    d.line([835 * K, (120 + a) * K, 835 * K, (120 + a + 16) * K], fill='#5b6b8c', width=4 * K)
d.line([(a * K, b * K) for a, b in zip(x, y)], fill='#ffd166', width=7 * K, joint='curve')
im = Image.fromarray(np.minimum(np.asarray(im, 'uint16') + np.asarray(glow.resize((W // 2, H // 2)).filter(ImageFilter.GaussianBlur(28)).resize(im.size), 'uint16'), 255).astype('uint8'))
d = ImageDraw.Draw(im)
d.ellipse([(sx - sr) * K, (sy - sr) * K, (sx + sr) * K, (sy + sr) * K], fill='#ffcf5c')
d.ellipse([(eye[0] - 34) * K, (eye[1] - 34) * K, (eye[0] + 34) * K, (eye[1] + 34) * K], fill='#3f7fbf')
im.resize((W, H), Image.LANCZOS).save(OUT, quality=70, method=6)
print(OUT.name)
