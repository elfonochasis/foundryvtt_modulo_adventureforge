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


def wall_piece(name, rot):
    return Image.open(os.path.join(tc.UH, "pioneers", "wall", "as_claywall", name, rot, "0.png")).convert("RGBA")


def no_grass(im):
    """Quita la hierba del pie de una pieza (para apilarla sin que asomen franjas verdes): lo verde pasa a piedra gris."""
    a = np.asarray(im).astype(np.int16)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    green = (g > r + 12) & (g > b + 12)
    grey = ((r + g + b) // 3 * 0.9).astype(np.int16)
    for k in range(3):
        a[..., k] = np.where(green, grey, a[..., k])
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))


WALL0, WALL1 = TOWN0 - 2, TOWN0 + CELLS * PITCH    # casillas de la muralla (fuera de la calle de ronda)


def wall():
    """Muralla de piedra de Unknown Horizons, casilla a casilla, con torres cuadradas en las esquinas y a media
    distancia (bloques de la misma muralla apilados). Los lienzos del fondo van detrás del pueblo; los de delante, encima."""
    along_u, along_v, block = wall_piece("ac", "45"), wall_piece("ac", "135"), wall_piece("single", "45")
    mid = (WALL0 + WALL1) // 2
    towers = {(WALL0, WALL0), (WALL1, WALL0), (WALL1, WALL1), (WALL0, WALL1), (mid, WALL0), (mid, WALL1), (WALL0, mid), (WALL1, mid)}
    cells = []
    for u in range(WALL0, WALL1 + 1):
        for v in range(WALL0, WALL1 + 1):
            if u in (WALL0, WALL1) or v in (WALL0, WALL1):
                cells.append((u, v))
    back, front = Image.new("RGBA", (W, H)), Image.new("RGBA", (W, H))
    for u, v in sorted(cells, key=lambda c: (c[0] + c[1], c[0])):
        x, y = iso(u, v)                     # vértice superior de la casilla
        layer = front if (u == WALL1 or v == WALL1) else back
        if (u, v) in towers:
            # torre: tres bloques apilados y almenas de un tramo de muralla encima
            for k in range(3):
                layer.alpha_composite(block if k == 0 else no_grass(block), (round(x - 32), round(y - 32 - k * 22)))
            layer.alpha_composite(no_grass(wall_piece("abcd", "45")), (round(x - 32), round(y - 32 - 3 * 22 + 6)))
        else:
            layer.alpha_composite(along_v if u in (WALL0, WALL1) else along_u, (round(x - 32), round(y - 32)))
    return back, front


def keep():
    """Fortín de 3×3 casillas con las piezas de la muralla: lienzos alrededor, torres en las esquinas y torre del homenaje."""
    along_u, along_v, block, top = wall_piece("ac", "45"), wall_piece("ac", "135"), wall_piece("single", "45"), wall_piece("abcd", "45")
    stacked = no_grass(block)
    c = Image.new("RGBA", (3 * TW, 3 * TH + 200))
    oy = 200 - 32
    at = lambda i, j: (round(3 * TW / 2 + (i - j) * TW / 2 - 32), round(oy + (i + j) * TH / 2 - 32))
    def tower(i, j, k):
        x, y = at(i, j)
        for n in range(k):
            c.alpha_composite(block if n == 0 else stacked, (x, y - n * 22))
        c.alpha_composite(no_grass(top), (x, y - k * 22 + 6))
    for i, j in sorted([(i, j) for i in range(3) for j in range(3)], key=lambda t: (t[0] + t[1], t[0])):
        if (i, j) == (1, 1):
            tower(1, 1, 5)
        elif i in (0, 2) and j in (0, 2):
            tower(i, j, 2)
        else:
            c.alpha_composite(along_v if i in (0, 2) else along_u, at(i, j))
    return c.crop(c.getbbox())


# Anchura (px) y lado de la huella (casillas) de los edificios de Wesnoth, que no son isométricos: a la escala de las
# casas de Unknown Horizons (una casa de dos casillas mide 128 px de ancho).
WES_SCALE = {"temple": (120, 2), "lighthouse": (44, 1), "mausoleum": (118, 2), "well": (44, 1), "mine": (96, 2), "tent": (80, 2),
             "obelisk": (40, 1), "portal": (104, 2), "stall": (72, 1), "ruin": (128, 2)}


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
        wes_w, n = WES_SCALE.get(key, (None, None))
        if key == "keep":
            im, n = keep(), 3
        else:
            im = native(src, rel, wes_w)
        im.save(os.path.join(OUT, f"{key}.webp"), "WEBP", quality=86, method=6)
        # huella de los de Unknown Horizons: su anchura en casillas de 64 px (las imágenes vienen recortadas, se redondea al alza)
        sizes[key] = [im.width, im.height, n or max(1, min(4, round(im.width / TW + 0.3)))]
    for i, rel in enumerate(tc.HALLS):
        im = native("uh", rel)
        im.save(os.path.join(OUT, f"hall-{i}.webp"), "WEBP", quality=86, method=6)
        sizes[f"hall-{i}"] = [im.width, im.height, 6]
    plots = [[round(c, 1) for c in iso(cu, cv)] for cu, cv in plot_cells()]
    hx, hy = iso(CENTER + 0.5, CENTER + 0.5)
    lay = {"W": W, "H": H, "TW": TW, "TH": TH, "plot": PLOT, "plots": plots, "hall": [round(hx, 1), round(hy, 1)], "sizes": sizes}
    with open(os.path.join(HERE, "..", "scripts", "apps", "iso-layout.js"), "w") as f:
        f.write("// Generado por tools/tiles-iso.py: no editar a mano.\n")
        f.write(f"export const ISO = {json.dumps(lay)};\n")
    kb = sum(os.path.getsize(os.path.join(OUT, x)) for x in os.listdir(OUT)) // 1024
    print(len(plots), "manzanas,", kb, "KB")
