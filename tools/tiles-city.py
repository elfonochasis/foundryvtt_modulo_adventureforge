"""Compone el arte pintado de las ciudades (assets/tiles/bld, ground y la vista panorámica).

Edificios: Unknown Horizons (CC BY-SA 3.0) y, para los que no tiene, escenografía de The Battle for Wesnoth
(GPL-2.0-or-later). Suelos y paisaje: Wesnoth. Ver assets/tiles/LICENSE.md.

Uso:  python3 tools/tiles-city.py <wesnoth> <unknown-horizons>
      (clones con content/gfx/buildings de unknown-horizons/unknown-horizons y data/core/images de wesnoth/wesnoth)"""
import glob
import os
import sys
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

WES = os.path.join(sys.argv[1], "data", "core", "images")
UH = os.path.join(sys.argv[2], "content", "gfx", "buildings")
OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "tiles")
S = 144   # lado del lienzo de cada edificio


def wes(rel):
    return Image.open(os.path.join(WES, rel + ".png")).convert("RGBA")


def uh(rel):
    """Primera imagen en reposo, vista a 45°, de un edificio de Unknown Horizons."""
    c = sorted(glob.glob(os.path.join(UH, rel, "**", "45", "*.png"), recursive=True))
    c = [x for x in c if os.sep + "idle" + os.sep in x] or c
    return Image.open(c[0]).convert("RGBA")


def fit(im, size=S, pad=4):
    """Recorta al contenido y lo encaja, apoyado abajo y centrado, en un lienzo cuadrado."""
    im = im.crop(im.getbbox())
    k = min((size - pad * 2) / im.width, (size - pad * 2) / im.height)
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    c = Image.new("RGBA", (size, size))
    c.paste(im, ((size - im.width) // 2, size - pad - im.height))
    return c


def save(im, rel, q=86):
    path = os.path.join(OUT, rel + ".webp")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.save(path, "WEBP", quality=q, method=6)


# Edificio pintado → origen. Las claves son las que usa scripts/apps/painted.js.
U, WS = "uh", "wes"
BUILDINGS = {
    "apiary": (U, "citizens/as_alvearies0"), "foundry": (U, "citizens/as_cannonfoundry"), "field": (U, "citizens/as_cornfield0"),
    "market": (U, "citizens/as_pastryshop0"), "pigsty": (U, "citizens/as_pigsty0"), "quarry": (U, "citizens/as_stone_pit0"),
    "mason": (U, "citizens/as_stonemason0"), "vineyard": (U, "citizens/as_vineyard0"), "windmill": (U, "citizens/as_windmill0"),
    "winery": (U, "citizens/as_winery"), "bakery": (U, "citizens/bakery"), "stonehouse": (U, "citizens/residential"),
    "warehouse": (U, "citizens/warehouse"), "bath": (U, "merchants/as_bath"), "estate": (U, "merchants/as_estate1"),
    "townhouse": (U, "merchants/residential"), "pasture": (U, "pioneers/agricultural"), "shipyard": (U, "pioneers/boat_builder"),
    "brewery": (U, "pioneers/brewery"), "brickyard": (U, "pioneers/brickyard"), "chapel": (U, "pioneers/church_wooden"),
    "claypit": (U, "pioneers/clay_pit"), "distillery": (U, "pioneers/distillery"), "farm": (U, "pioneers/farm"),
    "lumber": (U, "pioneers/lumberjack_barrack"), "hut": (U, "pioneers/residential"), "school": (U, "pioneers/school"),
    "beacon": (U, "settlers/signalfire_clinker"), "depot": (U, "pioneers/storagetent"), "watchtower": (U, "pioneers/tower_wooden"),
    "weaver": (U, "pioneers/weaver"), "fishery": (U, "sailors/fisherman"), "hunter": (U, "sailors/hunter"), "camp": (U, "sailors/residential"),
    "pavilion": (U, "sailors/sunsail"), "harbour": (U, "sailors/warehouse"), "cattle": (U, "settlers/agricultural"),
    "barracks": (U, "settlers/barracks"), "herbs": (U, "settlers/blender"), "butchery": (U, "settlers/butchery"),
    "charcoal": (U, "settlers/charcoal_burning"), "church": (U, "settlers/clinker_church"), "hospital": (U, "settlers/doctor"),
    "house": (U, "settlers/residential"), "saltworks": (U, "settlers/salt_ponds"), "smelter": (U, "settlers/smeltery"),
    "tavern": (U, "settlers/tavern"), "shop": (U, "settlers/tobacconist"), "smithy": (U, "settlers/toolmaker"),
    "armoury": (U, "settlers/weaponsmith"), "storehouse": (U, "settlers/warehouse"),
    "temple": (WS, "scenery/temple1"), "lighthouse": (WS, "scenery/lighthouse"), "mausoleum": (WS, "scenery/mausoleum01"),
    "well": (WS, "scenery/well"), "mine": (WS, "scenery/mine-abandoned"), "tent": (WS, "scenery/tent-fancy-red"),
    "obelisk": (WS, "scenery/monolith1"), "portal": (WS, "scenery/summoning-center"), "stall": (WS, "scenery/tent-shop-weapons"),
    "ruin": (WS, "scenery/castle-ruins"), "keep": (WS, "terrain/castle/keep-tile"),
}
HALLS = ["sailors/mainsquare", "pioneers/mainsquare", "settlers/mainsquare", "citizens/mainsquare"]


def seamless(rel, variants=("", "2", "3"), scale=1.5):
    """Textura rectangular sin costura: las losetas de lado plano de Wesnoth se repiten cada 108×72 px."""
    tiles = [wes(rel + v) for v in variants if os.path.exists(os.path.join(WES, rel + v + ".png"))]
    c = Image.new("RGBA", (108 * 3, 72 * 3))
    n = 0
    for i in range(-1, 7):
        for j in range(-1, 5):
            c.alpha_composite(tiles[(i * 2 + j) % len(tiles)], (54 * i, 72 * j + 36 * (i % 2))) if 54 * i >= 0 and 72 * j + 36 * (i % 2) >= 0 else c.paste(tiles[n % len(tiles)], (54 * i, 72 * j + 36 * (i % 2)), tiles[n % len(tiles)])
            n += 1
    # el periodo central no toca los bordes del lienzo; con una sola variante casa exactamente
    t = c.crop((108, 72, 216, 144)).convert("RGB")
    return t.resize((round(108 * scale), round(72 * scale)), Image.LANCZOS)


def tiled(tex, w, h):
    c = Image.new("RGBA", (w, h))
    for x in range(0, w, tex.width):
        for y in range(0, h, tex.height):
            c.paste(tex, (x, y))
    return c


def noise_mask(w, h, cell, seed, blur):
    """Manchas suaves (ruido de valores ampliado y desenfocado) para variar el suelo."""
    import random
    rnd = random.Random(seed)
    small = Image.new("L", (w // cell + 2, h // cell + 2))
    small.putdata([rnd.randint(0, 255) for _ in range(small.width * small.height)])
    return small.resize((w + cell * 2, h + cell * 2), Image.BICUBIC).crop((cell, cell, w + cell, h + cell)).filter(ImageFilter.GaussianBlur(blur))


def tree(name, k):
    t = wes("terrain/forest/" + name)
    t = t.crop(t.getbbox())
    return t.resize((round(t.width * k), round(t.height * k)), Image.LANCZOS)


HOR = 300   # horizonte de la vista panorámica (1200×700); scripts/apps/realm-map.js usa el mismo valor


def backdrop():
    """Paisaje de la vista panorámica con el cielo transparente (lo pinta el mapa según la hora) y unas nubes."""
    W, H = 1200, 700
    c = Image.new("RGBA", (W, H))
    # nubes: manchas blancas blandas, más densas cerca del horizonte
    cl = noise_mask(W, HOR, 90, 3, 26).point(lambda v: max(0, v - 120) * 2)
    fade = Image.linear_gradient("L").resize((W, HOR)).point(lambda v: 60 + v * 0.75)
    cl = Image.composite(cl, Image.new("L", cl.size, 0), fade)
    cloud = Image.new("RGBA", (W, HOR), (250, 250, 255, 0))
    cloud.putalpha(cl.point(lambda v: int(v * 0.85)))
    c.alpha_composite(cloud)
    # cordillera lejana, azulada por la distancia
    far = Image.new("RGBA", (W, H))
    peaks = [wes("terrain/mountains/" + n) for n in ["basic", "snow", "basic2", "basic3", "snow2", "basic", "snow3", "basic2"]]
    for i, x in enumerate(range(-120, W, 150)):
        m = peaks[i % len(peaks)]
        m = m.crop(m.getbbox())
        k = 1.7 + 0.45 * ((i * 5) % 3) / 2
        m = m.resize((round(m.width * k), round(m.height * k)), Image.LANCZOS)
        pos = (x, HOR + 40 - m.height)
        far.alpha_composite(m, pos) if x >= 0 else far.paste(m, pos, m)
    haze = Image.new("RGBA", (W, H), (160, 186, 214, 255))
    c.alpha_composite(Image.composite(Image.blend(far, haze, 0.35), Image.new("RGBA", (W, H)), far.getchannel("A")))
    # suelo: hierba con manchas de hierba seca y tierra, que oscurece hacia el espectador
    gh = H - HOR + 30
    grass = tiled(seamless("terrain/grass/green", ("", "2", "3"), 1.6).convert("RGBA"), W, gh)
    dry = tiled(seamless("terrain/grass/semi-dry", ("", "2", "3"), 1.6).convert("RGBA"), W, gh)
    dirt = tiled(seamless("terrain/flat/dirt", ("", "2", "3"), 1.6).convert("RGBA"), W, gh)
    g = Image.composite(dry, grass, noise_mask(W, gh, 160, 7, 30).point(lambda v: int(min(150, max(0, (v - 120) * 3)))))
    g = Image.composite(dirt, g, noise_mask(W, gh, 120, 11, 22).point(lambda v: int(min(120, max(0, (v - 175) * 4)))))
    shade = Image.linear_gradient("L").resize((W, gh)).point(lambda v: int(v * 0.42))
    g = Image.composite(Image.new("RGBA", g.size, (14, 22, 8, 255)), g, shade)
    top = Image.linear_gradient("L").resize((W, 30)).point(lambda v: min(255, v * 3))
    gm = Image.new("L", (W, gh), 255)
    gm.paste(top, (0, 0))
    c.paste(g, (0, HOR - 30), gm)
    # bosque en el horizonte, de lado a lado, que tapa la junta del suelo con la cordillera
    names = ["deciduous-summer", "mixed-summer", "pine", "deciduous-summer2", "mixed-summer2", "pine2", "deciduous-summer3", "mixed-summer"]
    for i, x in enumerate(range(-60, W + 60, 70)):
        t = tree(names[i % len(names)], 0.85 + 0.25 * ((i * 3) % 4) / 3)
        c.paste(t, (x, HOR + 14 - t.height), t)
    return c


def foreground():
    """Árboles grandes en las esquinas de abajo que enmarcan la escena (se pintan encima de todo)."""
    W, H = 1200, 700
    c = Image.new("RGBA", (W, H))
    for name, k, x, y in [("deciduous-summer2", 3.4, -230, 800), ("mixed-summer", 2.8, -120, 760), ("pine", 3.0, 1000, 790), ("deciduous-summer", 3.4, 1060, 810)]:
        t = tree(name, k)
        dark = ImageEnhance.Brightness(t).enhance(0.72)
        c.alpha_composite(dark, (x, y - t.height)) if x >= 0 else c.paste(dark, (x, y - t.height), dark)
    return c


def wall():
    """Lienzo de muralla con almenas y dos torres, en piedra de Wesnoth; va detrás de la ciudad, sobre el horizonte."""
    W, H = 1200, 150
    stone = tiled(seamless("terrain/cave/flagstones-dark", ("", "2", "3"), 1.1).convert("RGBA"), W, H)
    stone = ImageEnhance.Brightness(stone).enhance(1.5)
    m = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(m)
    d.rectangle([0, 78, W, H], fill=255)
    for x in range(0, W, 34):
        d.rectangle([x, 62, x + 20, 80], fill=255)
    for tx in (300, 900):          # torres
        d.rectangle([tx - 46, 18, tx + 46, H], fill=255)
        for x in range(tx - 46, tx + 46, 24):
            d.rectangle([x, 2, x + 14, 20], fill=255)
    c = Image.new("RGBA", (W, H))
    c.paste(stone, (0, 0), m)
    # luz arriba e izquierda, sombra en la base, juntas oscuras
    sh = Image.linear_gradient("L").resize((W, H)).point(lambda v: int(v * 0.55))
    c = Image.composite(Image.new("RGBA", (W, H), (10, 8, 6, 255)), c, Image.composite(sh, Image.new("L", (W, H), 0), m))
    edge = m.filter(ImageFilter.FIND_EDGES).filter(ImageFilter.MaxFilter(3))
    c.paste(Image.new("RGBA", (W, H), (38, 30, 22, 255)), (0, 0), edge.point(lambda v: v // 2))
    for tx in (300, 900):          # puertas y saeteras
        d2 = ImageDraw.Draw(c)
        d2.rectangle([tx - 4, 50, tx + 4, 74], fill=(12, 10, 8, 255))
    return c


if __name__ == "__main__":
    for key, (src, rel) in BUILDINGS.items():
        im = uh(rel) if src == U else wes(rel)
        if key == "keep":   # loseta hexagonal completa: se difumina el borde para que no se vea su hexágono
            m = Image.new("L", (im.width * 4, im.height * 4), 0)
            ImageDraw.Draw(m).ellipse([im.width * 0.5, im.height * 0.5, im.width * 3.5, im.height * 3.5], fill=255)
            m = m.filter(ImageFilter.GaussianBlur(im.width * 0.3)).resize(im.size, Image.LANCZOS)
            im.putalpha(Image.composite(im.getchannel("A"), Image.new("L", im.size, 0), m))
        save(fit(im), f"bld/{key}")
    for i, rel in enumerate(HALLS):
        save(fit(uh(rel), 384, 6), f"hall-{i}", 84)
    for name, rel, var in [("grass", "terrain/grass/green", ("", "2", "3")), ("cobble", "terrain/flat/road", ("", "2", "3")), ("plaza", "terrain/flat/stone-path", ("", "2")),
                           ("dirt", "terrain/flat/dirt", ("", "2", "3")), ("water", "terrain/water/ocean-A01", ("",)), ("rock", "terrain/cave/floor", ("", "2", "3")), ("road", "terrain/flat/road", ("", "2", "3")),
                           ("sand", "terrain/sand/desert", ("", "2", "3")), ("snow", "terrain/frozen/snow", ("", "2", "3"))]:
        save(seamless(rel, var).convert("RGBA"), f"ground/{name}", 84)
    save(backdrop(), "backdrop", 82)
    save(foreground(), "foreground", 84)
    save(wall(), "wall", 84)
    n = sum(len(f) for _, _, f in os.walk(OUT))
    kb = sum(os.path.getsize(os.path.join(d, x)) for d, _, f in os.walk(OUT) for x in f) // 1024
    print(n, "ficheros,", kb, "KB")
