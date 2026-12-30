"""Vista de ciudad isométrica (assets/tiles/iso/* y scripts/apps/iso-layout.js).

Los edificios de Unknown Horizons están dibujados en isometría 2:1 con casillas de 64×32 píxeles; aquí se usan a su
tamaño original, así que conservan sus proporciones entre sí. El suelo (hierba, calles empedradas y plaza) se dibuja en
coordenadas de casilla y se proyecta con la misma isometría. No hay horizonte: todo se ve desde el mismo ángulo.

Uso:  python3 tools/tiles-iso.py <wesnoth> <unknown-horizons>
Arte: Unknown Horizons (CC BY-SA 3.0) y The Battle for Wesnoth (GPL-2.0-or-later). Ver assets/tiles/LICENSE.md."""
import importlib.util
import json
import os
import random
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

HERE = os.path.dirname(__file__)
spec = importlib.util.spec_from_file_location("tc", os.path.join(HERE, "tiles-city.py"))
tc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(tc)
OUT = os.path.join(HERE, "..", "assets", "tiles", "iso")

TW, TH = 64, 32          # casilla isométrica
N = 36                   # el mapa tiene N×N casillas
TOWN0, CELLS, PITCH = 6, 6, 4   # el pueblo empieza en la casilla 6: 6×6 manzanas de 3 casillas con calle de 1
PLOT = 3
W, H = N * TW, N * TH    # 2304 × 1152
OX, OY = W / 2, 0
iso = lambda u, v: (OX + (u - v) * TW / 2, OY + (u + v) * TH / 2)
CENTER = TOWN0 + CELLS * PITCH / 2 - 0.5     # centro del pueblo (en medio de las dos manzanas centrales, sin la calle)


def plot_cells():
    """Manzanas del pueblo (las cuatro centrales son la plaza del ayuntamiento), de dentro afuera."""
    out = []
    for i in range(CELLS):
        for j in range(CELLS):
            if i in (2, 3) and j in (2, 3):
                continue
            u0, v0 = TOWN0 + i * PITCH, TOWN0 + j * PITCH
            cu, cv = u0 + PLOT / 2, v0 + PLOT / 2
            out.append((max(abs(i - 2.5), abs(j - 2.5)) + 0.01 * (abs(i - 2.5) + abs(j - 2.5)), cu, cv))
    out.sort()
    return [(cu, cv) for _, cu, cv in out]


# ---------------- Suelo ----------------
PPT = 40   # píxeles de textura por casilla


def world(tex, n=N):
    c = Image.new("RGB", (n * PPT, n * PPT))
    for x in range(0, c.width, tex.width):
        for y in range(0, c.height, tex.height):
            c.paste(tex, (x, y))
    return c


def mask(fn):
    u = ((np.arange(N * PPT) + 0.5) / PPT)[None, :]
    v = ((np.arange(N * PPT) + 0.5) / PPT)[:, None]
    return Image.fromarray((np.clip(fn(u, v), 0, 1) * 255).astype(np.uint8))


def ground():
    sm = lambda x, w: np.clip(x / w, 0, 1)
    g = world(tc.seamless("terrain/grass/green", ("", "2", "3"), 0.9))
    dry = world(tc.seamless("terrain/grass/semi-dry", ("", "2", "3"), 0.9))
    g = Image.composite(dry, g, tc.noise_mask(N * PPT, N * PPT, 90, 7, 20).point(lambda x: int(min(170, max(0, (x - 120) * 2.5)))))
    town1 = TOWN0 + CELLS * PITCH - 1
    inside = lambda u, v: (u > TOWN0 - 1) & (u < town1 + 1) & (v > TOWN0 - 1) & (v < town1 + 1)

    def streets(u, v):
        # calles de una casilla entre manzanas, y una de ronda alrededor del pueblo
        su = (np.mod(u - TOWN0, PITCH) > PLOT) | (u < TOWN0) | (u > town1)
        sv = (np.mod(v - TOWN0, PITCH) > PLOT) | (v < TOWN0) | (v > town1)
        return (su | sv) & inside(u, v)
    road = mask(lambda u, v: streets(u, v).astype(float))
    road = road.filter(ImageFilter.GaussianBlur(2))
    g = Image.composite(world(tc.seamless("terrain/flat/road", ("", "2", "3"), 0.7)), g, road)
    c0, c1 = TOWN0 + 2 * PITCH - 0.6, TOWN0 + 4 * PITCH - 0.4
    plaza = mask(lambda u, v: ((u > c0) & (u < c1) & (v > c0) & (v < c1)).astype(float)).filter(ImageFilter.GaussianBlur(2))
    g = Image.composite(world(tc.seamless("terrain/flat/stone-path", ("", "2"), 0.7)), g, plaza)
    # bordillo oscuro donde la calle se junta con la hierba
    edge = road.filter(ImageFilter.FIND_EDGES).filter(ImageFilter.GaussianBlur(1.5)).point(lambda x: min(255, x * 2))
    g = Image.composite(Image.new("RGB", g.size, (40, 32, 20)), g, edge.point(lambda x: x // 3))
    return g


def project(img, ss=2):
    """Proyecta el suelo a isometría (con 2× de superficie para suavizar) y funde el borde del rombo con el fondo."""
    src = np.asarray(img)
    Ws, Hs = W * ss, H * ss
    x = (np.arange(Ws)[None, :] + 0.5) / ss - OX
    y = (np.arange(Hs)[:, None] + 0.5) / ss - OY
    u = x / TW + y / TH
    v = y / TH - x / TW
    ui = np.clip((u * PPT).astype(np.int32), 0, src.shape[1] - 1)
    vi = np.clip((v * PPT).astype(np.int32), 0, src.shape[0] - 1)
    rgb = src[vi, ui]
    # borde del mapa: se funde en las dos últimas casillas
    edge = np.minimum(np.minimum(u, v), np.minimum(N - u, N - v))
    a = (np.clip(edge / 2.2, 0, 1) * 255).astype(np.uint8)
    out = Image.fromarray(np.dstack([rgb, a]))
    return out.resize((W, H), Image.LANCZOS)


def native(src, rel, wes_width=None):
    im = tc.uh(rel) if src == "uh" else tc.wes(rel)
    im = im.crop(im.getbbox())
    if wes_width:
        k = wes_width / im.width
        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    return im


def paste_bottom(c, im, x, y):
    """Pega con el borde inferior centrado en (x, y)."""
    lay = Image.new("RGBA", c.size)
    lay.paste(im, (round(x - im.width / 2), round(y - im.height)))
    c.alpha_composite(lay)


def decor():
    """Campos de cultivo y arboledas fuera del pueblo. Lo que queda delante del pueblo va en otra capa, por encima."""
    rnd = random.Random(9)
    back, front = Image.new("RGBA", (W, H)), Image.new("RGBA", (W, H))
    town1 = TOWN0 + CELLS * PITCH - 1
    items = []
    fields = ["citizens/as_cornfield0", "citizens/as_hopfield", "citizens/as_vineyard0", "pioneers/agricultural", "settlers/agricultural"]
    for u, v in [(2.2, 12), (2.2, 21), (12, 2.2), (21, 2.2), (33.8, 14), (14, 33.8), (33.8, 23), (23, 33.8)]:
        items.append((u + v, u, v, native("uh", rnd.choice(fields))))
    trees = ["deciduous-summer", "mixed-summer", "pine", "deciduous-summer2", "mixed-summer2", "pine2"]
    for _ in range(420):
        u, v = rnd.uniform(0.6, N - 0.6), rnd.uniform(0.6, N - 0.6)
        if TOWN0 - 2.5 < u < town1 + 2.5 and TOWN0 - 2.5 < v < town1 + 2.5:
            continue
        if any(abs(u - a) < 2.6 and abs(v - b) < 2.6 for _, a, b, _ in items[:8]):
            continue
        t = tc.wes("terrain/forest/" + rnd.choice(trees))
        t = t.crop(t.getbbox())
        k = rnd.uniform(0.6, 0.9)
        items.append((u + v, u, v, t.resize((round(t.width * k), round(t.height * k)), Image.LANCZOS)))
    for depth, u, v, im in sorted(items, key=lambda t: t[0]):
        x, y = iso(u, v)
        paste_bottom(front if depth > 2 * CENTER + 2 else back, im, x, y + TH * 0.35)
    return back, front


def wall():
    """Muralla de piedra por la calle de ronda: los lienzos del fondo van detrás del pueblo y los de delante, encima."""
    stone = ImageEnhance.Brightness(tc.seamless("terrain/cave/flagstones-dark", ("", "2", "3"), 0.5).convert("RGB")).enhance(1.55)
    a, b = TOWN0 - 1.6, TOWN0 + CELLS * PITCH - 1 + 0.6
    corners = [iso(a, a), iso(b, a), iso(b, b), iso(a, b)]   # N, E, S, O
    hgt, thick = 26, 7
    layers = []
    for sides in (((3, 0), (0, 1)), ((1, 2), (2, 3))):        # fondo: O→N y N→E · delante: E→S y S→O
        c = Image.new("RGBA", (W, H))
        tex = Image.new("RGB", (W, H))
        for x in range(0, W, stone.width):
            for y in range(0, H, stone.height):
                tex.paste(stone, (x, y))
        for i, j in sides:
            (x0, y0), (x1, y1) = corners[i], corners[j]
            m = Image.new("L", (W, H), 0)
            d = ImageDraw.Draw(m)
            d.polygon([(x0, y0), (x1, y1), (x1, y1 - hgt), (x0, y0 - hgt)], fill=255)
            shade = 0.72 if x1 > x0 else 0.9          # la cara que mira al sudeste, más oscura (luz desde arriba a la izquierda)
            face = ImageEnhance.Brightness(tex).enhance(shade)
            c.paste(face, (0, 0), m)
            top = Image.new("L", (W, H), 0)
            ImageDraw.Draw(top).polygon([(x0, y0 - hgt), (x1, y1 - hgt), (x1, y1 - hgt - thick / 2), (x0, y0 - hgt - thick / 2)], fill=255)
            c.paste(ImageEnhance.Brightness(tex).enhance(1.15), (0, 0), top)
            # almenas
            n = int(abs(x1 - x0) / 14)
            for k in range(n):
                t0, t1 = k / n, (k + 0.5) / n
                pa = (x0 + (x1 - x0) * t0, y0 + (y1 - y0) * t0 - hgt)
                pb = (x0 + (x1 - x0) * t1, y0 + (y1 - y0) * t1 - hgt)
                mm = Image.new("L", (W, H), 0)
                ImageDraw.Draw(mm).polygon([pa, pb, (pb[0], pb[1] - 7), (pa[0], pa[1] - 7)], fill=255)
                c.paste(face, (0, 0), mm)
            ImageDraw.Draw(c).line([(x0, y0), (x1, y1)], fill=(24, 18, 12, 255), width=2)
        # torres en las esquinas de esta mitad
        for ci in {sides[0][0], sides[0][1], sides[1][1]}:
            x, y = corners[ci]
            tw2 = 16
            d = ImageDraw.Draw(c)
            d.rectangle([x - tw2, y - hgt - 26, x, y], fill=tuple(int(v * 0.95) for v in (150, 140, 128)) + (255,))
            d.rectangle([x, y - hgt - 26, x + tw2, y], fill=(112, 104, 94, 255))
            d.polygon([(x - tw2 - 3, y - hgt - 26), (x, y - hgt - 54), (x + tw2 + 3, y - hgt - 26)], fill=(118, 46, 34, 255))
            d.line([(x, y - hgt - 54), (x + tw2 + 3, y - hgt - 26)], fill=(70, 26, 18, 255), width=2)
        layers.append(c)
    return layers


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    g = project(ground())
    back, front = decor()
    g.alpha_composite(back)
    g.save(os.path.join(OUT, "ground.webp"), "WEBP", quality=74, method=6)
    front.save(os.path.join(OUT, "front.webp"), "WEBP", quality=84, method=6)
    wb, wf = wall()
    wb.save(os.path.join(OUT, "wall-back.webp"), "WEBP", quality=84, method=6)
    wf.save(os.path.join(OUT, "wall-front.webp"), "WEBP", quality=84, method=6)
    sizes = {}
    for key, (src, rel) in tc.BUILDINGS.items():
        # Wesnoth no es isométrico: se escala a unas dos casillas de ancho
        im = native(src, rel, None if src == "uh" else (150 if key == "keep" else 112))
        if key == "keep":
            m = Image.new("L", (im.width * 4, im.height * 4), 0)
            ImageDraw.Draw(m).ellipse([im.width * 0.5, im.height * 0.5, im.width * 3.5, im.height * 3.5], fill=255)
            im.putalpha(Image.composite(im.getchannel("A"), Image.new("L", im.size, 0), m.filter(ImageFilter.GaussianBlur(im.width * 0.3)).resize(im.size, Image.LANCZOS)))
        im.save(os.path.join(OUT, f"{key}.webp"), "WEBP", quality=86, method=6)
        sizes[key] = [im.width, im.height]
    for i, rel in enumerate(tc.HALLS):
        im = native("uh", rel)
        im.save(os.path.join(OUT, f"hall-{i}.webp"), "WEBP", quality=86, method=6)
        sizes[f"hall-{i}"] = [im.width, im.height]
    plots = [[round(c, 1) for c in iso(cu, cv)] for cu, cv in plot_cells()]
    hx, hy = iso(CENTER + 0.5, CENTER + 0.5)
    lay = {"W": W, "H": H, "TW": TW, "TH": TH, "plot": PLOT, "plots": plots, "hall": [round(hx, 1), round(hy, 1)], "sizes": sizes}
    with open(os.path.join(HERE, "..", "scripts", "apps", "iso-layout.js"), "w") as f:
        f.write("// Generado por tools/tiles-iso.py: no editar a mano.\n")
        f.write(f"export const ISO = {json.dumps(lay)};\n")
    kb = sum(os.path.getsize(os.path.join(OUT, x)) for x in os.listdir(OUT)) // 1024
    print(len(plots), "manzanas,", kb, "KB")
