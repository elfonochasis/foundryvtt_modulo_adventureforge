"""Compone las losetas pintadas del mapa (assets/tiles) a partir del arte de The Battle for Wesnoth.

El arte de Wesnoth es para hexágonos de lado plano; el mapa de la Forja los tiene de punta. Los suelos se giran
90° (un suelo no tiene arriba ni abajo y siguen casando entre sí) y encima se pegan, derechos, los árboles,
montañas y casas. Cada loseta sale con margen para que lo alto asome sobre la fila de arriba.

Uso:  git clone --depth 1 --filter=blob:none --sparse https://github.com/wesnoth/wesnoth.git
      (cd wesnoth && git sparse-checkout set --no-cone /data/core/images/terrain /data/core/images/scenery /data/core/images/items /data/core/images/icons)
      python3 tools/tiles-wesnoth.py wesnoth
Licencia del arte: GPL-2.0-or-later (ver assets/tiles/LICENSE.md)."""
import math
import os
import sys
from PIL import Image, ImageDraw, ImageFilter

SRC = os.path.join(sys.argv[1], "data", "core", "images")
OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "tiles")
R = 64                                  # radio del hexágono en la imagen
W, H = 176, 208                         # lienzo: margen a los lados y, sobre todo, arriba
CX, CY = W // 2, 136                    # centro del hexágono en el lienzo
HW, HH = round(math.sqrt(3) * R), 2 * R  # caja del hexágono de punta


def img(rel):
    return Image.open(os.path.join(SRC, rel + ".png")).convert("RGBA")


def hex_mask(grow=7, blur=3.2):
    """Máscara algo mayor que el hexágono y de borde blando: las losetas vecinas se funden en vez de cortarse."""
    m = Image.new("L", (W * 4, H * 4), 0)
    pts = [((CX + (R + grow) * math.cos(math.radians(60 * i - 30))) * 4, (CY + (R + grow) * math.sin(math.radians(60 * i - 30))) * 4) for i in range(6)]
    ImageDraw.Draw(m).polygon(pts, fill=255)
    return m.resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(blur))


MASK = hex_mask()


def ground(rel):
    """Suelo de Wesnoth (72×72, lado plano) girado y ajustado al hexágono de punta."""
    t = img(rel).rotate(90, expand=True).resize((HW + 2, HH + 2), Image.LANCZOS)
    c = Image.new("RGBA", (W, H))
    # la misma loseta en las seis casillas vecinas rellena el margen blando (los suelos de Wesnoth casan entre sí)
    for dx, dy in [(-HW, 0), (HW, 0), (-HW / 2, -0.75 * HH), (HW / 2, -0.75 * HH), (-HW / 2, 0.75 * HH), (HW / 2, 0.75 * HH), (0, 0)]:
        c.alpha_composite(t, (round(CX - t.width / 2 + dx), round(CY - t.height / 2 + dy))) if 0 <= round(CX - t.width / 2 + dx) and 0 <= round(CY - t.height / 2 + dy) else c.paste(t, (round(CX - t.width / 2 + dx), round(CY - t.height / 2 + dy)), t)
    solid = c
    solid.putalpha(Image.composite(MASK, Image.new("L", (W, H), 0), c.getchannel("A").point(lambda v: 255 if v > 8 else 0)))
    return solid


def sprite(rel, width, base=0.55, dx=0):
    """Adorno derecho: se recorta a su contenido, se escala a «width» px y se apoya a «base»·R bajo el centro."""
    s = img(rel)
    s = s.crop(s.getbbox())
    k = width / s.width
    s = s.resize((round(s.width * k), round(s.height * k)), Image.LANCZOS)
    return s, (CX - s.width // 2 + dx, round(CY + base * R) - s.height)


def medal(rel, width):
    """Loseta completa de Wesnoth usada como medallón: se difumina el borde para que no se vea su hexágono."""
    s = img(rel).resize((width, width), Image.LANCZOS)
    m = Image.new("L", (width * 2, width * 2), 0)
    ImageDraw.Draw(m).ellipse([width * 0.22, width * 0.22, width * 1.78, width * 1.78], fill=255)
    m = m.filter(ImageFilter.GaussianBlur(width * 0.12)).resize((width, width), Image.LANCZOS)
    s.putalpha(Image.composite(s.getchannel("A"), Image.new("L", s.size, 0), m))
    return s, (CX - width // 2, CY - width // 2)


def shadow(s, pos):
    """Sombra corta hacia abajo-derecha (la luz viene de arriba a la izquierda, como en la interfaz)."""
    sh = Image.new("RGBA", (W, H))
    a = s.getchannel("A").point(lambda v: v * 0.45)
    sh.paste(Image.merge("RGBA", (*[Image.new("L", s.size, 0)] * 3, a)), (pos[0] + 3, pos[1] + 3))
    return sh.filter(ImageFilter.GaussianBlur(2))


def tile(name, base, *layers, clip=False):
    c = ground(base)
    for s, pos in layers:
        lay = Image.new("RGBA", (W, H))
        lay.paste(s, pos)
        c = Image.alpha_composite(Image.alpha_composite(c, shadow(s, pos)), lay)
    if clip:
        c.putalpha(Image.composite(c.getchannel("A"), Image.new("L", (W, H), 0), MASK))
    c.save(os.path.join(OUT, name + ".webp"), "WEBP", quality=86, method=6)


T = "terrain/"
# Cada juego tiene 3 variantes (el mapa elige una por casilla): nombre → [(suelo, adornos…)]
SETS = {
    "plains": [(T + "grass/green",), (T + "grass/green3",), (T + "grass/green5", (T + "embellishments/flowers-mixed", 70, 0.4))],
    "steppe": [(T + "grass/dry",), (T + "grass/dry3",), (T + "grass/semi-dry2", (T + "embellishments/stones-small3", 60, 0.4))],
    "farmland": [(T + "grass/semi-dry", (T + "embellishments/farm-veg-spring", 100, 0.62)), (T + "grass/semi-dry3", (T + "embellishments/farm-veg-spring2", 100, 0.62)),
                 (T + "grass/green2", (T + "embellishments/farm-veg-spring3", 92, 0.7), (T + "misc/windmill-A01", 62, 0.2, 14))],
    "forest": [(T + "grass/green2", (T + "forest/mixed-summer", 150, 0.8)), (T + "grass/green4", (T + "forest/deciduous-summer", 150, 0.8)), (T + "grass/green6", (T + "forest/mixed-summer2", 150, 0.8))],
    "taiga": [(T + "grass/semi-dry4", (T + "forest/pine", 150, 0.8)), (T + "grass/green7", (T + "forest/pine2", 150, 0.8)), (T + "frozen/snow2", (T + "forest/snow-forest", 150, 0.8))],
    "jungle": [(T + "grass/green8", (T + "forest/tropical/jungle", 156, 0.82)), (T + "grass/green", (T + "forest/tropical/jungle3", 156, 0.82)), (T + "grass/green3", (T + "forest/tropical/jungle5", 156, 0.82))],
    "hills": [(T + "hills/regular",), (T + "hills/regular2",), (T + "hills/regular3",)],
    "badlands": [(T + "hills/dry",), (T + "hills/dry2",), (T + "hills/desert",)],
    "mountains": [(T + "hills/regular2", (T + "mountains/basic", 168, 0.9)), (T + "hills/regular3", (T + "mountains/basic2", 168, 0.9)), (T + "hills/regular", (T + "mountains/basic3", 168, 0.9))],
    "tundra": [(T + "frozen/snow",), (T + "frozen/snow2", (T + "embellishments/snowbits-small3", 64, 0.4)), (T + "frozen/snow3",)],
    "glacier": [(T + "frozen/ice",), (T + "frozen/ice3",), (T + "frozen/ice5",)],
    "swamp": [(T + "swamp/water", (T + "swamp/reed", 128, 0.78)), (T + "swamp/water2", (T + "swamp/reed3", 128, 0.78)), (T + "swamp/mud", (T + "swamp/reed5", 128, 0.78))],
    "desert": [(T + "sand/desert",), (T + "sand/desert3",), (T + "sand/desert6", (T + "embellishments/rocks3", 60, 0.4))],
    "volcano": [(T + "flat/dirt-dark", (T + "mountains/volcano", 150, 0.85)), (T + "flat/dirt-dark3", (T + "mountains/volcano-small", 150, 0.85)), (T + "flat/dirt-dark5", (T + "mountains/volcano", 150, 0.85))],
    "coast": [(T + "water/coast-tropical-A01",), (T + "water/coast-tropical-A04",), (T + "water/coast-tropical-A07",)],
    "lake": [(T + "water/ocean-A01",), (T + "water/ocean-A04",), (T + "water/ocean-A07",)],
    "city": [(T + "flat/road", (T + "village/human-city", 96, 0.62)), (T + "flat/road2", (T + "village/human-city2", 96, 0.62)), (T + "flat/road3", (T + "village/human-city3", 96, 0.62))],
    "ruins": [(T + "flat/dirt", (T + "village/human-city-ruin", 96, 0.62)), (T + "flat/dirt3", ("scenery/castle-ruins", 110, 0.55)), (T + "flat/dirt5", (T + "village/human-city-ruin3", 96, 0.62))],
}

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for name, variants in SETS.items():
        for i, (base, *layers) in enumerate(variants):
            tile(f"{name}-{i}", base, *[sprite(*l) for l in layers])
    # Piezas sueltas: castillo (capitales) y niebla
    c = Image.new("RGBA", (W, H))
    s, pos = medal(T + "castle/keep-tile", 132)
    c.paste(s, pos)
    c.save(os.path.join(OUT, "castle.webp"), "WEBP", quality=88, method=6)
    total = sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT))
    print(len(os.listdir(OUT)), "ficheros,", total // 1024, "KB")
