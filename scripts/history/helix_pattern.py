"""Dibujo que deja una doble hélice al ser atravesada por rayos X: python scripts/history/helix_pattern.py

La fotografía 51 original no tiene licencia libre, así que se calcula el patrón (Cochran, Crick y Vand): en la línea n
la intensidad es J_n(2πRr)² y las dos cadenas, separadas 3/8 de vuelta, anulan la línea 4. Medidas de la forma B del ADN:
radio 10 Å, vuelta 34 Å, 10 pares por vuelta. Escribe public/history/films/img/c12-adn-pattern.webp.
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from scipy.special import jv

OUT = Path(__file__).resolve().parents[2] / 'public/history/films/img/c12-adn-pattern.webp'
N, RADIUS, PITCH, PAIRS = 1300, 10.0, 34.0, 10

y, x = np.mgrid[-1:1:N * 1j, -1:1:N * 1j]
R, Z = np.abs(x) * 0.36, y * 0.36  # espacio recíproco, en 1/Å
ink = np.zeros((N, N))
for n in range(-12, 13):
    # Cada línea recibe la hélice (orden n) y su repetición cada 10 pares, que da los arcos de arriba y abajo.
    line = sum(jv(m, 2 * np.pi * R * RADIUS) ** 2 for m in {n, n - PAIRS, n + PAIRS} if abs(m) <= 12)
    line = line * np.cos(np.pi * n * 3 / 8) ** 2 * np.exp(-7 * np.hypot(R, Z))
    ink += line * np.exp(-((Z - n / PITCH) / 0.0042) ** 2)
r = np.hypot(x, y)
ink = gaussian_filter(ink, 5) ** 0.62
ink = ink / ink[r > 0.09].max()
ink = np.clip(ink * 1.25, 0, 1) + 0.42 * np.exp(-(r / 0.33) ** 2) + 0.1
rng = np.random.default_rng(5)
ink += gaussian_filter(rng.normal(size=(N, N)), 1.1) * 0.05
ink = np.where(r < 0.055, 0.02, ink)
plate = np.clip(1 - ink, 0, 1) * (1 / (1 + np.exp((r - 0.93) * 90)))
rgb = np.stack([plate * c for c in (226, 224, 214)], -1) + 10
Image.fromarray(rgb.clip(0, 255).astype('uint8')).save(OUT, quality=70)
