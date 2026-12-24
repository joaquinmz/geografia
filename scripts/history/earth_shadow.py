"""Dibuja los dos esquemas de Eratóstenes (película c01-eratostenes). Uso: python3 earth_shadow.py

shadow: las dos ciudades con el ángulo real, 7,2°. slice: la Tierra partida en 50 porciones iguales.
"""
from math import cos, pi, radians, sin, tan
from pathlib import Path
from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[2] / 'public/history/films/img'
W, H, K = 1200, 1600, 2
NIGHT, SUN, SAND, STICK, SHADE = '#0b1526', '#ffd166', '#c9a46a', '#f4ead5', '#3a2a18'


def canvas():
    im = Image.new('RGB', (W * K, H * K), NIGHT)
    d = ImageDraw.Draw(im)
    def line(a, b, color, w): d.line([a[0] * K, a[1] * K, b[0] * K, b[1] * K], fill=color, width=w * K)
    def disc(x, y, r, color): d.ellipse([(x - r) * K, (y - r) * K, (x + r) * K, (y + r) * K], fill=color)
    return im, d, line, disc


def save(im, name):
    im.resize((W, H), Image.LANCZOS).save(OUT / f'c01-eratostenes-{name}.webp', quality=75, method=6)


# 1. Rayos paralelos (verticales) sobre un suelo curvo. El palo de la derecha no da sombra; el de la izquierda, sí.
im, d, line, disc = canvas()
R, cx, top, h, ang = 4300, 860, 1000, 430, radians(7.2)
cy = top + R
base = (cx - R * sin(ang), cy - R * cos(ang))
tip = (cx - (R + h) * sin(ang), cy - (R + h) * cos(ang))
for x in range(20, W, 78): line((x, 0), (x, H), '#4a4630', 3)
disc(cx, cy, R, SAND)
disc(cx, cy, R - 26, '#9c7a48')
foot = (tip[0], cy - (R * R - (cx - tip[0]) ** 2) ** .5)
line((foot[0], 0), foot, SUN, 6)
line((cx, 0), (cx, top - h), SUN, 6)
line(foot, base, SHADE, 26)
line(base, tip, STICK, 14)
line((cx, top), (cx, top - h), STICK, 14)
d.arc([(tip[0] - 200) * K, (tip[1] - 200) * K, (tip[0] + 200) * K, (tip[1] + 200) * K], 90 - 7.2, 90, fill='#ff6b4a', width=12 * K)
# El pozo, a los pies del palo de Siena, iluminado hasta el fondo.
d.rectangle([(cx + 110) * K, (top + 2) * K, (cx + 180) * K, (top + 330) * K], fill='#2a1c0f')
d.polygon([(a * K, b * K) for a, b in ((cx + 118, 0), (cx + 172, 0), (cx + 172, top + 322), (cx + 118, top + 322))], fill='#8a7434')
d.rectangle([(cx + 112) * K, (top + 300) * K, (cx + 178) * K, (top + 330) * K], fill='#8fd3ff')
save(im, 'shadow')

# 2. Cincuenta porciones de 7,2°; una, encendida.
im, d, line, disc = canvas()
x, y, r = 600, 800, 470
disc(x, y, r, '#2f6ea5')
d.pieslice([(x - r) * K, (y - r) * K, (x + r) * K, (y + r) * K], -90 - 7.2, -90, fill=SUN)
for i in range(50):
    a = -pi / 2 + 2 * pi * i / 50
    line((x, y), (x + r * cos(a), y + r * sin(a)), '#8fb8dc' if i else SUN, 2)
d.arc([(x - r - 40) * K, (y - r - 40) * K, (x + r + 40) * K, (y + r + 40) * K], -90 - 7.2, -90, fill='#ff6b4a', width=16 * K)
save(im, 'slice')
assert abs((base[0] - foot[0]) / h - tan(ang)) < .02
