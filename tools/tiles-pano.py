"""Vista panorámica de ciudad con perspectiva real (assets/tiles/pano-*.webp y scripts/apps/pano-layout.js).

Una sola cámara para todo: el suelo (hierba, camino, plaza y calles) se dibuja en coordenadas del mundo y se proyecta;
las parcelas y el ayuntamiento salen de la misma proyección, así que lo lejano se ve más pequeño, más junto, más alto en
pantalla y más azulado. Los edificios de Unknown Horizons están dibujados desde arriba, por eso la cámara mira desde lo
alto y el horizonte queda cerca del borde superior.

Uso:  python3 tools/tiles-pano.py <wesnoth> <unknown-horizons>
Arte: The Battle for Wesnoth (GPL-2.0-or-later). Ver assets/tiles/LICENSE.md."""
import importlib.util
import json
import math
import os
import random
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

HERE = os.path.dirname(__file__)
spec = importlib.util.spec_from_file_location("tc", os.path.join(HERE, "tiles-city.py"))
tc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(tc)
OUT = os.path.join(HERE, "..", "assets", "tiles")

# Cámara: pantalla de 1200×700, horizonte en y=HOR. Un punto del suelo a profundidad d y desplazamiento X sale en
# x = CX + F·X/d, y = HOR + K/d  (K = F·altura de la cámara). Un objeto de anchura w mide F·w/d píxeles.
W, H, HOR, CX, F, K = 1200, 700, 128, 600, 900, 9200
HALL_D = 58
ROWS = [(21, [5.6, 10.8]), (27.5, [5.8, 11.4, 16.6]), (35, [6.2, 12.2, 18.4]), (44, [6.8, 13.4, 20.2, 26.6])]
LANE = 3.4          # las calles transversales pasan por delante de cada fila
ROAD = 1.7          # semianchura del camino principal
PLAZA = (11.5, 6.5)  # semiejes de la plaza alrededor del ayuntamiento
BLD_W = 4.6         # anchura de un edificio en el mundo
HAZE = np.array([168, 188, 210], float)

proj = lambda X, d: (CX + F * X / d, HOR + K / d)

# ---------------- Suelo en coordenadas del mundo ----------------
PPU = 14                        # píxeles de textura por unidad
X0, X1, D0, D1 = -90, 90, 9, 360
WW, WH = (X1 - X0) * PPU, (D1 - D0) * PPU


def tile_world(tex):
    c = Image.new("RGB", (WW, WH))
    for x in range(0, WW, tex.width):
        for y in range(0, WH, tex.height):
            c.paste(tex, (x, y))
    return c


def noise(cell, seed, blur, fn):
    """Máscara L de manchas suaves; fn convierte el valor 0..1 en opacidad 0..1."""
    rnd = random.Random(seed)
    s = Image.new("L", (WW // cell + 2, WH // cell + 2))
    s.putdata([int(255 * fn(rnd.random())) for _ in range(s.width * s.height)])
    return s.resize((WW + 2 * cell, WH + 2 * cell), Image.BICUBIC).crop((cell, cell, WW + cell, WH + cell)).filter(ImageFilter.GaussianBlur(blur))


def mask(fn):
    """Máscara L calculada por filas de 256 píxeles a partir de las coordenadas del mundo (X, D)."""
    m = Image.new("L", (WW, WH))
    X = ((np.arange(WW) + 0.5) / PPU + X0)[None, :].astype(np.float32)
    for y0 in range(0, WH, 256):
        D = ((np.arange(y0, min(WH, y0 + 256)) + 0.5) / PPU + D0)[:, None].astype(np.float32)
        m.paste(Image.fromarray((np.clip(fn(X, D), 0, 1) * 255).astype(np.uint8)), (0, y0))
    return m


def world_ground():
    sm = lambda v, w: np.clip(v / w, 0, 1)
    g = tile_world(tc.seamless("terrain/grass/green", ("", "2", "3"), 1.0))
    dirt = tile_world(tc.seamless("terrain/flat/dirt", ("", "2", "3"), 1.0))
    g = Image.composite(tile_world(tc.seamless("terrain/grass/semi-dry", ("", "2", "3"), 1.0)), g, noise(110, 7, 24, lambda v: min(0.75, max(0, (v - 0.5) * 2.2))))
    g = Image.composite(dirt, g, noise(70, 11, 14, lambda v: min(0.6, max(0, (v - 0.72) * 3))))
    def lanes(X, D):
        out = np.zeros(np.broadcast(X, D).shape, np.float32)
        for d, xs in ROWS:
            out = np.maximum(out, sm(0.75 - np.abs(D - (d - LANE)), 0.2) * sm(max(xs) + 3 - np.abs(X), 1.0))
        return out * 0.9
    g = Image.composite(dirt, g, mask(lanes))
    paved = mask(lambda X, D: np.maximum(sm(ROAD - np.abs(X), 0.25) * (D <= HALL_D), sm(1 - np.sqrt((X / PLAZA[0]) ** 2 + ((D - HALL_D) / PLAZA[1]) ** 2), 0.04)))
    g = Image.composite(tile_world(tc.seamless("terrain/flat/road", ("", "2", "3"), 0.8)), g, paved)
    # bordillo oscuro alrededor de lo empedrado
    edge = paved.point(lambda v: int(min(255, v * (255 - v) / 255 * 4 * 0.35)))
    return Image.composite(Image.new("RGB", g.size, (24, 20, 14)), g, edge)


def project_ground(img):
    """Proyecta el suelo con niveles de detalle por profundidad (sin parpadeo a lo lejos) y bruma con la distancia."""
    ims = [img]
    for _ in range(6):
        ims.append(ims[-1].reduce(2))
    levels = [np.asarray(im) for im in ims]
    del ims
    out = np.zeros((H, W, 4), np.float32)
    ys = np.arange(HOR + 1, H)
    d = K / (ys - HOR + 0.5)
    xs = np.arange(W)
    Xg = (xs[None, :] - CX) * d[:, None] / F
    tex_h = PPU * d / F                       # textura por píxel en horizontal…
    tex_v = PPU * d ** 2 / K                  # …y en vertical
    lvl = np.clip(np.log2(np.sqrt(tex_h * tex_v)), 0, 6).round().astype(int)
    for L in range(7):
        rows = np.where(lvl == L)[0]
        if not len(rows):
            continue
        arr, s = levels[L], 2 ** L
        u = ((Xg[rows] - X0) * PPU / s).astype(int)
        v = ((np.minimum(d[rows], D1 - 0.01)[:, None] - D0) * PPU / s).astype(int)
        u = np.clip(u, 0, arr.shape[1] - 1)
        v = np.clip(np.broadcast_to(v, u.shape), 0, arr.shape[0] - 1)
        out[ys[rows], :, :3] = arr[v, u]
    a = np.clip((d - 18) / 260, 0, 0.88)[:, None, None]
    out[HOR + 1:, :, :3] = out[HOR + 1:, :, :3] * (1 - a) + HAZE * a
    out[HOR + 1:, :, 3] = 255
    return out


def sprite_at(c, im, X, d, width, haze=True):
    """Pega un sprite apoyado en (X, d) con la anchura del mundo dada, oscurecido y azulado según la distancia."""
    im = im.crop(im.getbbox())
    px = F * width / d
    k = px / im.width
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    if haze:
        a = min(0.88, max(0, (d - 18) / 260))
        tint = Image.new("RGBA", im.size, tuple(int(v) for v in HAZE) + (255,))
        im = Image.composite(Image.blend(im, tint, a), Image.new("RGBA", im.size), im.getchannel("A"))
    x, y = proj(X, d)
    pos = (round(x - im.width / 2), round(y - im.height))
    lay = Image.new("RGBA", c.size)
    lay.paste(im, pos)
    c.alpha_composite(lay)


def backdrop():
    rnd = random.Random(5)
    c = Image.fromarray(np.zeros((H, W, 4), np.uint8))
    # nubes en el cielo (el color del cielo lo pone el mapa según la hora)
    cl = tc.noise_mask(W, HOR, 70, 3, 18).point(lambda v: max(0, v - 125) * 2)
    cloud = Image.new("RGBA", (W, HOR), (250, 250, 255, 0))
    cloud.putalpha(cl.point(lambda v: int(v * 0.8)))
    c.alpha_composite(cloud)
    # cordillera lejana: dos planos de silueta continua (desplazamiento de punto medio), con nieve en lo alto,
    # roca texturizada y bruma; el más lejano, más claro. El pie queda en el horizonte.
    for layer, (amp, base_col, snow_a, seed) in enumerate([(112, (150, 166, 190), 0.9, 21), (70, (108, 122, 142), 0.6, 34)]):
        r = random.Random(seed)
        n = 257
        pts = [0.0] * n
        pts[0], pts[-1] = r.random(), r.random()
        step, rough = n - 1, 1.0
        while step > 1:
            for i in range(0, n - 1, step):
                pts[i + step // 2] = (pts[i] + pts[i + step]) / 2 + r.uniform(-rough, rough)
            step //= 2
            rough *= 0.62
        lo, hi = min(pts), max(pts)
        ridge = [HOR + 4 - (v - lo) / (hi - lo) * amp - 10 for v in pts]
        col = np.zeros((H, W), np.float32)
        top = np.interp(np.arange(W), np.linspace(0, W - 1, n), ridge)
        yy = np.arange(H)[:, None]
        inside = (yy >= top[None, :]) & (yy <= HOR + 6)
        # sombreado: la ladera que mira a la izquierda, más clara (luz desde arriba a la izquierda)
        slope = np.convolve(np.gradient(top), np.ones(31) / 31, mode="same")
        light = np.clip(0.55 - slope[None, :] * 0.12, 0.3, 0.8)
        height = np.clip((HOR + 4 - yy) / amp, 0, 1)
        snow = np.clip((height - 0.62) * 8, 0, 1) * snow_a * (light > 0.4)
        rgb = np.zeros((H, W, 3), np.float32)
        for k in range(3):
            rgb[..., k] = base_col[k] * (0.75 + 0.5 * light) * (1 - snow) + (236 + 12 * light) * snow
        sky_mix = 0.35 if layer == 0 else 0.15
        # textura de roca muy suave para que no sea un plano liso
        tex = np.asarray(tc.tiled(tc.seamless("terrain/cave/floor", ("", "2", "3"), 1.4).convert("RGB"), W, H), np.float32).mean(axis=2, keepdims=True) / 128
        rgb = rgb * (0.8 + 0.2 * tex)
        rgb = rgb * (1 - sky_mix) + np.array([190, 206, 226], np.float32) * sky_mix
        a = (inside * 255).astype(np.uint8)
        im = Image.fromarray(np.dstack([rgb.clip(0, 255).astype(np.uint8), a]))
        c.alpha_composite(im.filter(ImageFilter.GaussianBlur(0.6)))
    g = Image.fromarray(project_ground(world_ground()).clip(0, 255).astype(np.uint8))
    c.alpha_composite(g)
    # arboledas detrás del pueblo y a los lados (siempre por detrás de las parcelas), de lejos a cerca
    trees = []
    for _ in range(260):
        d = rnd.uniform(HALL_D + 12, 380)
        trees.append((d, rnd.uniform(-0.75, 0.75) * d))
    for _ in range(40):
        d = rnd.uniform(22, HALL_D + 8)
        edge = max(xs[-1] for dd, xs in ROWS if dd <= d + 9) + 6 if d < 50 else PLAZA[0] + 8
        side = rnd.choice((-1, 1))
        trees.append((d, side * rnd.uniform(edge, edge + 18)))
    names = ["deciduous-summer", "mixed-summer", "pine", "deciduous-summer2", "mixed-summer2", "pine2"]
    for d, X in sorted(trees, reverse=True):
        sprite_at(c, tc.wes("terrain/forest/" + rnd.choice(names)), X, d, rnd.uniform(5.5, 8))
    return c


def foreground():
    c = Image.new("RGBA", (W, H))
    for name, X, d, w in [("deciduous-summer2", -15, 12, 9), ("mixed-summer", -12.5, 14.5, 7), ("pine", 14.5, 12.5, 8), ("deciduous-summer", 12.5, 15, 7)]:
        sprite_at(c, ImageEnhance.Brightness(tc.wes("terrain/forest/" + name)).enhance(0.8), X, d, w, haze=False)
    return c


def wall():
    """Muralla en el mundo, detrás del ayuntamiento, de lado a lado: un frente de piedra con almenas y dos torres."""
    c = Image.new("RGBA", (W, H))
    d, hgt = HALL_D + 9, 3.2
    stone = tc.seamless("terrain/cave/flagstones-dark", ("", "2", "3"), 0.6).convert("RGBA")
    stone = ImageEnhance.Brightness(stone).enhance(1.45)
    y0 = HOR + K / d
    px = F / d                                   # píxeles por unidad a esa distancia
    wh = round(hgt * px)
    strip = Image.new("RGBA", (W, wh + round(1.6 * px)))
    for x in range(0, W, stone.width):
        for y in range(0, strip.height, stone.height):
            strip.paste(stone, (x, y))
    from PIL import ImageDraw
    m = Image.new("L", strip.size, 0)
    dr = ImageDraw.Draw(m)
    top = strip.height - wh
    dr.rectangle([0, top, W, strip.height], fill=255)
    step = max(6, round(0.9 * px))
    for x in range(0, W, step):
        dr.rectangle([x, top - round(0.45 * px), x + step // 2, top], fill=255)
    for X in (-22, 22):
        tx = round(CX + F * X / d)
        tw = round(3.4 * px)
        dr.rectangle([tx - tw // 2, 0, tx + tw // 2, strip.height], fill=255)
    a = np.asarray(m, float)
    shade = np.linspace(0, 0.5, strip.height)[:, None]
    arr = np.asarray(strip, float)
    arr[..., :3] *= (1 - shade)[..., None]
    t = np.clip((d - 18) / 260, 0, 0.88)
    arr[..., :3] = arr[..., :3] * (1 - t) + HAZE * t
    arr[..., 3] = a
    s = Image.fromarray(arr.clip(0, 255).astype(np.uint8))
    c.alpha_composite(s, (0, round(y0 - strip.height)))
    return c


def layout():
    """Parcelas en pantalla: [x, y del pie, anchura del edificio, aplastamiento de un círculo del suelo]. Se ocupan
    primero las del centro de la escena junto al camino, para que una ciudad pequeña no deje vacío el primer plano."""
    slots = []
    for d, xs in ROWS:
        for X in xs:
            for s in (-1, 1):
                x, y = proj(s * X, d)
                slots.append((X + abs(d - 31) * 0.6 + (0.01 if s > 0 else 0), [round(x, 1), round(y, 1), round(F * BLD_W / d, 1), round((K / F) / d, 3)]))
    slots.sort(key=lambda t: t[0])
    hx, hy = proj(0, HALL_D)
    return {"W": W, "H": H, "HOR": HOR, "hall": [round(hx, 1), round(hy, 1), round(F * 20 / HALL_D, 1)], "slots": [s for _, s in slots]}


if __name__ == "__main__":
    backdrop().save(os.path.join(OUT, "pano-back.webp"), "WEBP", quality=84, method=6)
    foreground().save(os.path.join(OUT, "pano-front.webp"), "WEBP", quality=84, method=6)
    wall().save(os.path.join(OUT, "pano-wall.webp"), "WEBP", quality=84, method=6)
    lay = layout()
    with open(os.path.join(HERE, "..", "scripts", "apps", "pano-layout.js"), "w") as f:
        f.write("// Generado por tools/tiles-pano.py: no editar a mano (cambia la cámara allí y vuelve a ejecutarlo).\n")
        f.write(f"export const PANO = {json.dumps(lay)};\n")
    print(len(lay["slots"]), "parcelas")
