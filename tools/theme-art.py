"""Genera el arte del tema «heroes» (texturas y marco 9-slice) en assets/ui/heroes.
Todo procedural: ruido periódico por FFT (las texturas casan sin costura) y biseles dibujados.
Uso: python3 tools/theme-art.py"""
import os
import numpy as np
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "ui", "heroes")
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)


def noise(w, h, fx, fy, power=2.0):
    """Ruido periódico: filtra ruido blanco en frecuencia; fx/fy alargan el grano."""
    ky = np.fft.fftfreq(h)[:, None] * fy
    kx = np.fft.fftfreq(w)[None, :] * fx
    k = np.sqrt(kx ** 2 + ky ** 2)
    k[0, 0] = 1
    spec = np.fft.fft2(rng.standard_normal((h, w))) / k ** power
    n = np.real(np.fft.ifft2(spec))
    return (n - n.min()) / (n.max() - n.min())


def colorize(n, dark, light):
    d, l = np.array(dark, float), np.array(light, float)
    return (d + (l - d) * n[..., None]).clip(0, 255).astype(np.uint8)


def wood(w, h, dark, light):
    grain = noise(w, h, 14, 1, 1.6)                  # vetas largas en horizontal
    rings = (np.sin(grain * 38) + 1) / 2              # anillos
    fine = noise(w, h, 3, 1, 0.9)
    n = 0.55 * grain + 0.25 * rings + 0.2 * fine
    return colorize(n, dark, light)


def save(arr, name, q=82):
    Image.fromarray(arr).save(os.path.join(OUT, name), "WEBP", quality=q, method=6)


# Texturas que se repiten
save(wood(256, 256, (38, 20, 9), (104, 62, 30)), "wood.webp")
save(wood(256, 256, (22, 12, 6), (66, 38, 18)), "wood-dark.webp")
leather = 0.7 * noise(256, 256, 1, 1, 1.4) + 0.3 * noise(256, 256, 1, 1, 0.6)
save(colorize(leather, (58, 14, 10), (118, 38, 24)), "leather.webp")
parch = 0.8 * noise(256, 256, 1, 1, 1.5) + 0.2 * noise(256, 256, 1, 1, 0.5)
save(colorize(parch, (214, 190, 140), (246, 232, 196)), "parchment.webp")

GOLD_L, GOLD, GOLD_D = (250, 226, 150), (201, 154, 63), (110, 74, 20)


def frame(size, b, name):
    """Marco 9-slice a 2x: filo negro, bisel dorado, banda de madera, filete dorado y tachones en las esquinas.
    b = grosor del borde en píxeles de imagen (corte de border-image)."""
    hz = wood(size, size, (30, 15, 7), (92, 52, 24))
    yy, xx = np.mgrid[0:size, 0:size] - (size - 1) / 2
    sides = np.abs(xx) > np.abs(yy)                           # laterales con la veta en vertical
    hz[sides] = np.transpose(hz, (1, 0, 2))[sides]
    img = Image.fromarray(hz).convert("RGBA")
    d = ImageDraw.Draw(img)
    s = size - 1
    u = max(1, b // 14)                                       # unidad de grosor
    d.rectangle([0, 0, s, s], outline=(0, 0, 0), width=u)
    # bisel exterior: luz arriba-izquierda, sombra abajo-derecha (luz coherente con todo el tema)
    for i in range(u, 4 * u):
        t = (i - u) / (3 * u)
        hi = tuple(int(GOLD_L[c] * (1 - t) + GOLD[c] * t) for c in range(3))
        lo = tuple(int(GOLD[c] * (1 - t) + GOLD_D[c] * t) for c in range(3))
        d.line([i, i, s - i, i], fill=hi); d.line([i, i, i, s - i], fill=hi)
        d.line([i, s - i, s - i, s - i], fill=lo); d.line([s - i, i, s - i, s - i], fill=lo)
    d.rectangle([4 * u, 4 * u, s - 4 * u, s - 4 * u], outline=(0, 0, 0), width=u)
    # filete interior (sombra arriba-izquierda: está hundido)
    i0 = b - 3 * u
    d.rectangle([i0, i0, s - i0, s - i0], outline=GOLD_D, width=u)
    d.line([i0 + u, s - i0 - u, s - i0 - u, s - i0 - u], fill=GOLD_L, width=u)
    d.line([s - i0 - u, i0 + u, s - i0 - u, s - i0 - u], fill=GOLD_L, width=u)
    d.rectangle([b - u, b - u, s - b + u, s - b + u], outline=(0, 0, 0), width=u)
    # tachones de las esquinas: rombo dorado con luz arriba-izquierda
    r = int(b * 0.42)
    for cx, cy in [(b // 2, b // 2), (s - b // 2, b // 2), (b // 2, s - b // 2), (s - b // 2, s - b // 2)]:
        d.polygon([(cx, cy - r - u), (cx + r + u, cy), (cx, cy + r + u), (cx - r - u, cy)], fill=(0, 0, 0))
        d.polygon([(cx, cy - r), (cx + r, cy), (cx, cy + r), (cx - r, cy)], fill=GOLD_D)
        d.polygon([(cx, cy - r), (cx, cy), (cx - r, cy)], fill=GOLD_L)
        d.polygon([(cx, cy - r), (cx + r, cy), (cx, cy)], fill=GOLD)
        d.polygon([(cx - r, cy), (cx, cy), (cx, cy + r)], fill=GOLD)
        d.ellipse([cx - u * 2, cy - u * 2, cx + u * 2, cy + u * 2], fill=GOLD_L)
    # el centro se deja transparente: lo pinta cada ventana
    d.rectangle([b, b, s - b, s - b], fill=(0, 0, 0, 0))
    img.save(os.path.join(OUT, name), "WEBP", quality=88, method=6)


frame(184, 36, "frame.webp")       # ventanas: border 18px
frame(96, 18, "frame-sm.webp")     # tarjetas de chat y paneles: border 9px

if __name__ == "__main__":
    for f in sorted(os.listdir(OUT)):
        print(f, os.path.getsize(os.path.join(OUT, f)))
