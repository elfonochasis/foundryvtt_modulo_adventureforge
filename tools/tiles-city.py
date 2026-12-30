"""Compone el arte pintado de las ciudades (assets/tiles/bld, hall-*, ground). La vista panorámica sale de tools/tiles-pano.py.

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
    """Manchas suaves (ruido de valores ampliado y desenfocado)."""
    import random
    rnd = random.Random(seed)
    small = Image.new("L", (w // cell + 2, h // cell + 2))
    small.putdata([rnd.randint(0, 255) for _ in range(small.width * small.height)])
    return small.resize((w + cell * 2, h + cell * 2), Image.BICUBIC).crop((cell, cell, w + cell, h + cell)).filter(ImageFilter.GaussianBlur(blur))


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
    n = sum(len(f) for _, _, f in os.walk(OUT))
    kb = sum(os.path.getsize(os.path.join(d, x)) for d, _, f in os.walk(OUT) for x in f) // 1024
    print(n, "ficheros,", kb, "KB")
