"""Planos de batalla de las películas de Historia, dibujados soldado a soldado: python scripts/history/battle_plans.py

Son esquemas propios y simplificados: muestran el movimiento que cuenta la clase, no el número real de soldados.
Escribe public/history/films/img/<película>-<plano>.webp, que film.py ya no intenta bajar.
"""
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OX, OY = 90, 140  # margen: las posiciones se dan sobre un campo de 1080 x 1400
OUT = Path(__file__).resolve().parents[2] / 'public/history/films/img'
W, H, S = 1260, 1634, 2  # se dibuja al doble y se reduce, para que los bordes salgan suaves
ROME, CARTHAGE, HORSE = (196, 62, 52), (240, 180, 74), (250, 222, 160)


def ground(seed=3):
    """Tierra seca vista desde arriba, con luz de tarde."""
    rng = np.random.default_rng(seed)
    noise = sum(np.asarray(Image.fromarray(rng.integers(0, 255, (H // k, W // k), 'uint8')).resize((W, H), Image.BICUBIC), 'float32') * a
                for k, a in ((140, .5), (50, .3), (12, .12), (3, .08)))
    y, x = np.mgrid[0:H, 0:W]
    light = 1 - 0.55 * np.hypot((x - W / 2) / W, (y - H / 2) / H) ** 1.4 * 1.6
    tone = (0.6 + 0.4 * noise / 255) * light
    img = np.stack([tone * c for c in (112, 90, 62)], -1).clip(0, 255).astype('uint8')
    return Image.fromarray(img).resize((W * S, H * S), Image.BICUBIC)


class Plan:
    def __init__(self, river=None):
        self.im = ground()
        self.men = Image.new('RGBA', self.im.size); self.d = ImageDraw.Draw(self.men)
        self.rng = np.random.default_rng(1)
        if river:
            d = ImageDraw.Draw(self.im); pts = [((x + OX) * S, y * S) for x, y in zip(np.interp(np.linspace(0, len(river) - 1, 200), range(len(river)), [p[0] for p in river]), np.linspace(river[0][1], river[-1][1], 200))]
            d.line(pts, fill=(58, 84, 92), width=74 * S, joint='curve'); d.line(pts, fill=(72, 104, 112), width=52 * S, joint='curve')

    def man(self, x, y, color, r=3.6, a=0.0):
        x, y = (np.array([x + OX, y + OY]) + self.rng.normal(0, .9, 2)) * S
        k = 0.82 + 0.3 * self.rng.random(); c = tuple(min(255, int(v * k)) for v in color)
        if a is None: self.d.ellipse((x - r * S, y - r * S, x + r * S, y + r * S), fill=c + (255,))
        else:  # jinete: más largo, en la dirección en que cabalga
            dx, dy = math.cos(a) * 7 * S, math.sin(a) * 7 * S
            self.d.line((x - dx, y - dy, x + dx, y + dy), fill=c + (255,), width=6 * S)

    def block(self, cx, cy, cols, rows, color, gap=10.5, bend=0.0, turn=0.0):
        """Bloque de infantes. `bend`: cuánto se arquea el centro (hacia arriba si es negativo). `turn`: giro en grados."""
        t = math.radians(turn)
        for i in range(cols):
            for j in range(rows):
                u = (i - (cols - 1) / 2) * gap; v = (j - (rows - 1) / 2) * gap
                k = u / (cols * gap / 2); v += bend * (1 - k * k)
                self.man(cx + u * math.cos(t) - v * math.sin(t), cy + u * math.sin(t) + v * math.cos(t), color, a=None)

    def horse(self, cx, cy, cols, rows, color, heading):
        for i in range(cols):
            for j in range(rows):
                self.man(cx + (i - (cols - 1) / 2) * 17, cy + (j - (rows - 1) / 2) * 20, color, a=math.radians(heading))

    def arrow(self, pts, color=(255, 244, 214)):
        pts = [(np.array(p, float) + (OX, OY)) * S for p in pts]
        curve = [(1 - t) ** 2 * pts[0] + 2 * t * (1 - t) * pts[1] + t * t * pts[2] for t in np.linspace(0, 1, 40)]
        self.d.line([tuple(p) for p in curve], fill=color + (235,), width=9 * S, joint='curve')
        e = curve[-1]; v = e - curve[-4]; v /= np.hypot(*v); n = np.array([-v[1], v[0]])
        self.d.polygon([tuple(e + v * 30 * S), tuple(e + n * 19 * S), tuple(e - n * 19 * S)], fill=color + (235,))

    def save(self, name):
        shade = Image.new('RGBA', self.men.size, (0, 0, 0, 0)); shade.putalpha(self.men.getchannel('A').point(lambda a: a * 6 // 10))
        base = self.im.convert('RGBA')
        base.alpha_composite(shade.filter(ImageFilter.GaussianBlur(3 * S)), (4 * S, 6 * S)); base.alpha_composite(self.men)
        OUT.mkdir(parents=True, exist_ok=True)
        base.convert('RGB').resize((1080, 1400), Image.LANCZOS).save(OUT / f'{name}.webp', quality=80)


def cannae():
    river = [(130 + 34 * math.sin(k / 3.2), k * 86 - 40) for k in range(21)]  # el Aufido, a la izquierda romana
    p = Plan(river)  # los romanos, abajo, avanzan hacia arriba
    p.block(540, 880, 34, 16, ROME); p.horse(290, 900, 4, 6, ROME, -90); p.horse(800, 900, 5, 6, ROME, -90)
    p.block(540, 520, 30, 5, CARTHAGE, bend=110); p.block(325, 500, 8, 9, CARTHAGE); p.block(755, 500, 8, 9, CARTHAGE)
    p.horse(255, 560, 4, 8, HORSE, 90); p.horse(840, 560, 5, 8, HORSE, 90)
    p.save('g01-anibal-plan1')
    p = Plan(river)
    p.block(540, 640, 30, 18, ROME, bend=-95)
    p.block(540, 480, 30, 5, CARTHAGE, bend=-115); p.block(322, 560, 7, 11, CARTHAGE); p.block(758, 560, 7, 11, CARTHAGE)
    p.horse(262, 900, 4, 8, HORSE, 90); p.horse(835, 900, 5, 8, HORSE, 90)
    p.arrow([(540, 1010), (540, 930), (540, 850)], ROME)
    p.save('g01-anibal-plan2')
    p = Plan(river)
    p.block(540, 690, 23, 22, ROME, gap=9.2)
    p.block(540, 510, 28, 6, CARTHAGE, bend=-40); p.block(375, 690, 22, 7, CARTHAGE, turn=90); p.block(705, 690, 22, 7, CARTHAGE, turn=90)
    p.horse(540, 875, 17, 4, HORSE, -90)
    p.arrow([(240, 560), (225, 690), (300, 690)]); p.arrow([(840, 560), (855, 690), (780, 690)])
    p.arrow([(300, 960), (400, 1060), (480, 965)]); p.arrow([(780, 960), (680, 1060), (600, 965)])
    p.save('g01-anibal-plan3')


def zama():
    p = Plan()  # ahora los cartagineses están en medio
    p.block(540, 700, 40, 7, CARTHAGE); p.block(540, 860, 44, 8, ROME)
    p.horse(400, 545, 8, 4, (226, 104, 88), 90); p.horse(680, 545, 8, 4, (226, 104, 88), 90)
    p.arrow([(250, 420), (300, 330), (385, 460)], (226, 104, 88)); p.arrow([(830, 420), (780, 330), (695, 460)], (226, 104, 88))
    p.save('g01-anibal-plan4')


if __name__ == '__main__':
    cannae(); zama()
