"""Erzeugt die Drehung von Michelles Ball um die Hochachse als Bildfolge (public/ring/ball/00.png ...).

Die sichtbare Ballhälfte aus dem Freisteller wird auf eine Kugel gelegt, die Rückseite ist ihr Spiegelbild.
Licht und Schatten aus dem Foto bleiben stehen, nur das Muster dreht sich. Pro Bild etwas Bewegungsunschärfe.
Aufruf: python3 scripts/ball-spin.py   (liest public/ring/michelle.png)
"""
import os
import numpy as np
from PIL import Image

SRC = 'public/ring/michelle.png'
OUT = 'public/ring/ball'
CX, CY, R = 135.5, 133.5, 128.5  # Ball im PNG gemessen
BOX = 280  # Ausschnitt oben links, enthält den ganzen Ball
FRAMES = 15  # eine Umdrehung = 15 Bilder (2 Umdrehungen pro Sekunde bei 30 fps)
BLUR_STEPS = 8
BLUR_DEG = 14  # Verschlusswinkel in Grad Drehung

im = np.asarray(Image.open(SRC).convert('RGBA')).astype(np.float64)[:BOX, :BOX]
rgb, alpha = im[..., :3], im[..., 3]
h, w = alpha.shape
yy, xx = np.mgrid[0:h, 0:w].astype(np.float64)
nx = (xx + 0.5 - CX) / R
ny = (yy + 0.5 - CY) / R
inside = nx**2 + ny**2 < 0.995
nz = np.sqrt(np.clip(1 - nx**2 - ny**2, 0, 1))

# Beleuchtung als glatte Funktion der Normalen schätzen (Muster mittelt sich raus)
lum = rgb @ np.array([0.299, 0.587, 0.114])
m = inside & (alpha > 250)
A = np.stack([np.ones_like(nx), nx, ny, nz, nx * ny, nx**2, ny**2], -1)
coef, *_ = np.linalg.lstsq(A[m], lum[m], rcond=None)
shade = np.clip(A @ coef, 20, None)
shade = shade / np.median(shade[m])
albedo = rgb / shade[..., None]

lam = np.arctan2(nx, nz)  # Längengrad, sichtbar -90..90°
phi = np.arcsin(np.clip(ny, -1, 1))


def sample(img, x, y):
    """bilinear abtasten"""
    x = np.clip(x, 0, w - 1.001)
    y = np.clip(y, 0, h - 1.001)
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = (x - x0)[..., None], (y - y0)[..., None]
    a = img[y0, x0] * (1 - fx) + img[y0, x0 + 1] * fx
    b = img[y0 + 1, x0] * (1 - fx) + img[y0 + 1, x0 + 1] * fx
    return a * (1 - fy) + b * fy


def view(theta):
    src = lam + theta
    src = (src + np.pi) % (2 * np.pi) - np.pi
    # Rückseite: Spiegelbild der Vorderseite
    back = np.abs(src) > np.pi / 2
    src = np.where(back, np.sign(src) * np.pi - src, src)
    sx = CX + R * np.cos(phi) * np.sin(src) - 0.5
    sy = yy
    return sample(albedo, sx, sy)


os.makedirs(OUT, exist_ok=True)
for i in range(FRAMES):
    base = 2 * np.pi * i / FRAMES
    acc = np.zeros_like(rgb)
    for k in range(BLUR_STEPS):
        acc += view(base + np.radians(BLUR_DEG) * (k / (BLUR_STEPS - 1) - 0.5))
    col = acc / BLUR_STEPS * shade[..., None]
    # Kante weich auf das Original überblenden, damit der Umriss gleich bleibt
    rr = np.sqrt(nx**2 + ny**2)
    edge = np.clip((0.985 - rr) / 0.03, 0, 1)[..., None]
    col = col * edge + rgb * (1 - edge)
    a = np.where(rr < 1.02, alpha, 0)
    out = np.dstack([np.clip(col, 0, 255), a]).astype(np.uint8)
    Image.fromarray(out, 'RGBA').save(f'{OUT}/{i:02d}.png')
print('ok', FRAMES)
