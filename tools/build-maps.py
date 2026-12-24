#!/usr/bin/env python3
"""
Genera los mapas del mundo del módulo (scripts/data/maps/*.js) a partir de una imagen de mapa.
Muestrea la imagen en una rejilla hexagonal (vértice arriba, filas desplazadas), clasifica el terreno de cada casilla,
reparte las casillas entre los reinos (por cercanía a su capital, sin cruzar el mar) y coloca lugares con nombre.
Las imágenes no se distribuyen con el módulo; sólo el resultado (códigos de terreno, reinos y lugares).

Uso: python3 tools/build-maps.py marca  <PlanoHexagonos.tif>
     python3 tools/build-maps.py faerun <Sword-Coast-Map.jpg>
"""
import sys, json, math, os
from collections import deque
import numpy as np, cv2
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
SQ3 = math.sqrt(3)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def grid(x0, y0, W, H, ncol):
    w = W / ncol; size = w / SQ3; dy = 1.5 * size
    nrow = int((H - size) / dy) + 1
    cells = {}
    for r in range(nrow):
        for c in range(ncol):
            x = x0 + w * (c + 0.5 * (r & 1)) + w / 2; y = y0 + size + dy * r
            if x <= x0 + W and y <= y0 + H: cells[(c, r)] = (x, y)
    return cells, size, nrow

def neighbors(c, r):
    d = [(1, 0), (-1, 0), (0, -1), (1, -1), (0, 1), (1, 1)] if r & 1 else [(1, 0), (-1, 0), (-1, -1), (0, -1), (-1, 1), (0, 1)]
    return [(c + a, r + b) for a, b in d]

def nearest_cell(cells, x, y):
    return min(cells, key=lambda k: (cells[k][0] - x) ** 2 + (cells[k][1] - y) ** 2)

def to_lab(rgb): return cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB)

# ---------------------------------------------------------------- La Marca del Este
MARCA = {
    "id": "marca", "name": ["La Marca del Este", "La Marca del Este"], "ncol": 56,
    "credit": ["Recreación aproximada del mapamundi de La Marca del Este (Holocubierta / La Marca del Este), para jugar en Foundry.",
               "Approximate recreation of the La Marca del Este world map, for play in Foundry."],
    # 1 casilla ≈ 4,4 hexágonos de un día (Hp) del plano original ≈ 180 km
    "kmPerHex": 180, "hexesPerDay": 0.23,
    # Reinos: clave, nombre es, nombre en, color, estandarte, capital, radio (casillas)
    "realms": [
        ["marcaEste", "La Marca del Este", "The Eastern March", "#3b3b3b", "skull", "Robleda", 4],
        ["marcaOeste", "La Marca del Oeste", "The Western March", "#c9c9c0", "oak", "Olmeda", 4],
        ["esmeril", "Esmeril", "Esmeril", "#2f7fd5", "unicorn", "Florisel", 5],
        ["enanos", "Reinos Enanos", "Dwarf Kingdoms", "#8a8a8a", "anvil", "Moru", 3],
        ["ungoloz", "Ungoloz", "Ungoloz", "#8a1a1a", "eagle", "Augelmir", 4],
        ["visirtan", "Visirtán", "Visirtan", "#4a9a3a", "star", "Urusal-Din", 4],
        ["neferu", "Neferu", "Neferu", "#e0a820", "sun", "Semerkhet", 5],
        ["salmanasar", "Salmanasar", "Salmanasar", "#2ab0c8", "medusa", "Salmanasar", 4],
        ["kang", "Imperio Kang", "Kang Empire", "#d42a2a", "dragon", "Ming", 5],
        ["losang", "Losang", "Losang", "#8a5ac8", "moon", "Pamir", 3],
        ["endo", "Endo", "Endo", "#d47a1a", "phoenix", "Tenbin", 3],
        ["nomadas", "Tierras Nómadas", "Nomad Lands", "#6aa84f", "horse", "Puerta de Oriente", 6],
        ["scandia", "Reino de Scandia", "Kingdom of Scandia", "#5a7ab0", "wolf", "Refugio Invernal", 2],
        ["dormunder", "Dormunder", "Dormunder", "#7a5a3a", "bear", "Murgel", 3],
        ["boreal", "Boreal", "Boreal", "#9cc4dc", "stag", "Hogar Invernal", 3],
        ["barambali", "Barambali", "Barambali", "#c8782a", "lion", "Ofir", 5],
        ["vankor", "Vankor", "Vankor", "#3a8a6a", "tower", "Maegong", 4],
    ],
    # Lugares: nombre, x, y (en una imagen de 3600 px de ancho), tipo
    "places": [
        ["Robleda", 1552, 998, "capital"], ["Olmeda", 1034, 977, "city"], ["Florisel", 1000, 560, "capital"], ["Moru", 570, 712, "capital"],
        ["Augelmir", 1860, 550, "capital"], ["Urusal-Din", 2285, 1046, "capital"], ["Semerkhet", 1950, 1623, "capital"], ["Salmanasar", 480, 1313, "capital"],
        ["Ming", 2450, 1283, "capital"], ["Pamir", 2730, 1003, "capital"], ["Tenbin", 3370, 800, "capital"], ["Puerta de Oriente", 2740, 605, "town"],
        ["Refugio Invernal", 2670, 250, "capital"], ["Murgel", 1330, 300, "city"], ["Hogar Invernal", 570, 368, "town"], ["Ofir", 1775, 2046, "capital"],
        ["Maegong", 3140, 1473, "capital"], ["Marvalar", 1295, 1263, "city"], ["Sokenji", 3375, 860, "city"], ["Coronaburgo", 930, 1383, "port"],
        ["Las Minas", 1600, 1040, "mine"], ["Nidaros", 1810, 1110, "town"], ["Fonda", 1680, 1060, "village"], ["Lacarda", 1690, 1180, "village"],
        ["Cristalmir", 1810, 545, "town"], ["Puerta Umbría", 1935, 620, "fort"], ["Las Arenas", 2715, 275, "town"], ["Kurdz", 950, 710, "fort"],
        ["Ciudadela de Kondor", 525, 735, "fort"], ["Oasis de Amal", 2240, 1075, "oasis"], ["Palmira", 2210, 960, "town"], ["Ciudad de Polvo", 2010, 1080, "city"],
        ["Templo de Zeng Bao", 2410, 1250, "temple"], ["Dakshani-Daro", 2685, 1030, "city"], ["Shangri", 2770, 948, "monastery"], ["Kamusi", 3100, 2156, "capital"],
        ["Milai", 2790, 1756, "port"], ["Mukantangara", 1960, 2106, "ruin"], ["Ciudad de Pagán", 490, 2041, "town"], ["Volcán Kamwana", 2340, 1330, "volcano"],
        ["Mansión del Mago Malifax", 1265, 1225, "tower"], ["Vado del Oplontis", 520, 1210, "village"], ["Ciudad de Calamán", 655, 1220, "ruin"],
        ["Faro de los Elfos", 280, 1110, "tower"], ["Isla Tortuga", 1035, 1528, "port"], ["Fortaleza de Torreona", 1100, 1080, "fort"],
    ],
    # Regiones para nombrar casillas sin lugar: nombre, x, y (3600)
    "regions": [
        ["Bosque Viejo", 1050, 690], ["Picos del Trasgo", 975, 795], ["Montañas Grises", 590, 745], ["El Gran Pantano", 1635, 530], ["Naciones Orcas", 1715, 283],
        ["Bosque Umbrío", 1890, 470], ["Colinas del Trueno", 1960, 670], ["Tundra de los Ancestros", 2280, 580], ["La Marca de los Titanes", 1830, 120],
        ["Estepa de Asjian", 2980, 470], ["Llanura de Geniges", 2840, 725], ["Cordillera Kemikisizian", 3190, 330], ["Tundra de los Yukairs", 3000, 195],
        ["Aquilón", 3250, 140], ["Sombra de Poniente", 390, 983], ["Praderas de los Centauros", 725, 1003], ["Colinas Rotas", 1040, 1273],
        ["Colinas de los Bandidos", 560, 1291], ["Lamedal del Trasgo", 835, 868], ["Páramos del Pasto", 1760, 1028], ["Bosque Negro", 1630, 860],
        ["Bosque Azul", 1780, 1183], ["Desierto de Eretria", 2130, 1113], ["Desierto de Virt'hum", 1600, 1608], ["Valle de Neferu", 1550, 1500],
        ["Bosques de Tanjun", 2800, 1338], ["Llanura de Sichuan", 3120, 848], ["Montañas de la Luna", 2550, 1083], ["Cordillera Losang-Rampa", 2830, 870],
        ["Tierras Nómadas", 3100, 1183], ["Montañas Ontarexsan", 3330, 975], ["Bosque de Jukai", 3460, 1180], ["Selva Negra de Chilambuane", 2090, 1896],
        ["Montañas Ponente", 1270, 1821], ["Cirinea", 1365, 2068], ["Isla de Taranga", 1460, 2186], ["Reino Cobra", 2040, 2251], ["Selva Kamusi", 3120, 2096],
        ["Montañas Zukabar", 2890, 2001], ["Islas Brunas", 2720, 2366], ["Hombres Lagarto", 2650, 1916], ["Mujeres Tigre", 3090, 1986],
        ["Vestren", 210, 420], ["Osten", 480, 370], ["Monte Gram", 560, 170], ["Dormunder", 1350, 300], ["Isla Metiadusa", 700, 1495], ["Isla Reunión", 755, 1593],
        ["Isla Esqueleto", 780, 1746], ["Isla Negra", 1070, 1786], ["Isla de Buganvilla", 1070, 2066], ["Archipiélago de Javulquin", 180, 1816],
        ["Atolón de Ankaratra", 160, 2336], ["Mori", 3335, 1098], ["Gran Cordillera de Vandan", 2470, 1060], ["Llanura de Yinbei", 2600, 1590],
        ["Costa Tiburón", 830, 1408], ["Las Praderas", 700, 1100], ["Bosque Acebo", 1750, 880], ["Lago Cristal", 1040, 1078], ["Laguna Regia", 1830, 580],
        ["Lago de Mwanatabu", 1840, 1866], ["Lago Gaendra", 2480, 735], ["Mar de Osiris", 2090, 1440], ["Golfo de Sundar", 2590, 500], ["Mar de Poniente", 250, 680],
        ["Mar del Norte", 2600, 60], ["Golfo de los Gigantes", 2135, 195], ["Mar de Esmeril", 800, 330], ["Mar del Dragón", 1000, 1450], ["Océano de Meridión", 600, 2390],
        ["Mar del Coral", 2400, 1950], ["Mar de Kondo", 3200, 1730],
    ],
}

# ---------------------------------------------------------------- Costa de la Espada
FAERUN = {
    "id": "faerun", "name": ["Costa de la Espada (Reinos Olvidados)", "Sword Coast (Forgotten Realms)"], "ncol": 52,
    "credit": ["Recreación aproximada y no oficial de la geografía de la Costa de la Espada. Contenido de fans no oficial permitido por la Política de Contenido de Fans; no aprobado ni respaldado por Wizards of the Coast.",
               "Approximate, unofficial recreation of the Sword Coast's geography. Unofficial Fan Content permitted under the Fan Content Policy; not approved or endorsed by Wizards of the Coast."],
    "kmPerHex": 82, "hexesPerDay": 0.45,
    "box": [42, 42, 2490, 1592],
    "realms": [
        ["waterdeep", "Aguas Profundas", "Waterdeep", "#2f6fb5", "crown", "Waterdeep", 3],
        ["neverwinter", "Neverwinter", "Neverwinter", "#3a9a8a", "griffin", "Neverwinter", 3],
        ["luskan", "Luskan", "Luskan", "#4a3a5a", "raven", "Luskan", 2],
        ["mirabar", "Mirabar", "Mirabar", "#8a6a3a", "shield", "Mirabar", 2],
        ["silvermarches", "Marcas Argénteas", "Silver Marches", "#a0b8d8", "moon", "Silverymoon", 4],
        ["manyarrows", "Reino de las Muchas Flechas", "Kingdom of Many Arrows", "#6a1a1a", "wolf", "Many-Arrows", 3],
        ["baldursgate", "Puerta de Baldur", "Baldur's Gate", "#c8a020", "fleur", "Baldur's Gate", 3],
        ["elturgard", "Elturgard", "Elturgard", "#e0c050", "sun", "Elturel", 3],
        ["amn", "Amn", "Amn", "#b05a2a", "boar", "Athkatla", 5],
        ["cormyr", "Cormyr", "Cormyr", "#7a3a9a", "dragon", "Suzail", 4],
        ["sembia", "Sembia", "Sembia", "#2a8a5a", "eagle", "Selgaunt", 3],
        ["dalelands", "Los Valles", "The Dalelands", "#5a9a3a", "oak", "Mistledale", 3],
        ["zhentil", "Bastión Zhentil", "Zhentil Keep", "#3a3a3a", "swords", "Zhentil Keep", 2],
        ["moonshae", "Islas Moonshae", "Moonshae Isles", "#3a7a5a", "stag", "Caer Callidyrr", 4],
        ["ruathym", "Ruathym", "Ruathym", "#5a5a8a", "tower", "Ruathym", 2],
    ],
    # Lugares: nombre, x, y (imagen de 2576 px), tipo
    "places": [
        ["Waterdeep", 1163, 619, "capital", "Aguas Profundas"], ["Neverwinter", 1025, 342, "capital"], ["Luskan", 995, 227, "capital"], ["Mirabar", 1118, 170, "capital"],
        ["Silverymoon", 1442, 258, "capital", "Lunargenta"], ["Many-Arrows", 1380, 120, "capital", "Muchas Flechas"], ["Baldur's Gate", 1350, 1078, "capital", "Puerta de Baldur"], ["Elturel", 1532, 1040, "capital"],
        ["Athkatla", 1420, 1440, "capital"], ["Suzail", 2040, 1130, "capital"], ["Selgaunt", 2383, 1128, "capital"], ["Mistledale", 2290, 940, "capital"],
        ["Zhentil Keep", 2373, 727, "capital", "Bastión Zhentil"], ["Caer Callidyrr", 918, 1009, "capital"], ["Ruathym", 658, 620, "capital"],
        ["Daggerford", 1245, 673, "town"], ["Triboar", 1200, 370, "town"], ["Longsaddle", 1165, 292, "village"], ["Sundabar", 1547, 247, "city"],
        ["Citadel Adbar", 1665, 167, "fort", "Ciudadela Adbar"], ["Mithral Hall", 1380, 196, "fort", "Salón de Mithril"], ["Helm's Hold", 1052, 357, "temple", "Bastión de Helm"], ["Candlekeep", 1308, 1201, "monastery", "Fortaleza de la Vela"],
        ["Scornubel", 1638, 1055, "town"], ["Berdusk", 1643, 1149, "town"], ["Iriaebor", 1738, 1178, "city"], ["Darkhold", 1763, 1020, "fort"],
        ["Proskur", 1908, 1158, "town"], ["Marsember", 1988, 1126, "port"], ["Arabel", 2083, 1020, "city"], ["Westgate", 2168, 1188, "port"],
        ["Ordulin", 2503, 1021, "city"], ["Myth Drannor", 2330, 862, "ruin"], ["Hillsfar", 2403, 793, "city"], ["Evereska", 1778, 770, "city"],
        ["Murann", 1378, 1458, "port"], ["Riatavin", 1778, 1513, "town"], ["Ormath", 2128, 1530, "town"], ["Hlondeth", 2368, 1566, "city"],
        ["Caer Corwell", 826, 1144, "town"], ["Mintarn", 1067, 881, "port"], ["Gundbarg", 697, 335, "town"], ["Tuern", 282, 117, "village"],
        ["Ten-Towns", 905, 130, "village", "Diez Ciudades"], ["Amphail", 1168, 560, "village"], ["Dragonspear Castle", 1380, 810, "ruin", "Castillo Lanza de Dragón"], ["Secomber", 1350, 630, "village"],
        ["Najara", 1618, 838, "ruin"], ["Ascore", 1720, 220, "ruin"], ["Easting", 1805, 1205, "village"], ["Priapurl", 1830, 1220, "village"],
    ],
    "regions": [
        ["Espinazo del Mundo", 1150, 113], ["Valle del Viento Helado", 905, 85], ["Bosque de Neverwinter", 1095, 320], ["Montañas de la Espada", 1145, 410],
        ["Gran Bosque", 1500, 365], ["Montes Estelares", 1440, 418], ["Pantanos Eternos", 1340, 293], ["Bosque del Sur", 1490, 615], ["Gran Páramo", 1405, 750],
        ["Colinas de la Serpiente", 1560, 775], ["Marisma de Chelimber", 1665, 725], ["Colinas Capagrís", 1755, 720], ["Anauroch", 1960, 695], ["Gran Hielo", 1975, 200],
        ["Bosque Helado", 2320, 290], ["Llanura de las Piedras Erguidas", 2000, 532], ["Bosque Brumoso", 1300, 706], ["Bosque Trollbark", 1300, 815],
        ["Ciénaga de los Hombres Muertos", 1030, 470], ["Garras del Troll", 1398, 903], ["Bosque de los Wyrms", 1570, 893], ["Campos de los Muertos", 1432, 982],
        ["Colinas Trielta", 1615, 955], ["Bosque del Alcance", 1660, 1028], ["Bosque de los Dientes Afilados", 1470, 1135], ["Colinas Lejanas", 1750, 1048],
        ["Montañas del Ocaso", 1800, 1116], ["Cuernos de la Tormenta", 1928, 1018], ["Lago de los Dragones", 2065, 1158], ["Mar de las Estrellas Fugaces", 2520, 1166],
        ["Campos Verdes", 1625, 1252], ["Montañas del Troll", 1755, 1297], ["Llanura de los Gigantes", 1895, 1324], ["Picos Nublados", 1400, 1330],
        ["Bosque de las Serpientes", 1645, 1330], ["Dientes Pequeños", 1385, 1450], ["Colinas Tejarn", 1645, 1490], ["Bosque de Tethir", 1550, 1567],
        ["Bosque de Shilmista", 1840, 1442], ["Montañas del Copo de Nieve", 1885, 1446], ["Llanuras Brillantes", 2045, 1515], ["Gulthmere", 2205, 1316],
        ["Montañas Orsraun", 2330, 1435], ["Bosque Inundado", 2195, 1464], ["Montañas Alas Profundas", 2200, 1597], ["Picos del Trueno", 2230, 1033],
        ["Bosque Hullack", 2120, 1045], ["Bosque Fronterizo", 2225, 690], ["Tierra Torturada", 2345, 495], ["Montañas del Regreso", 2245, 408],
        ["Cormanthor", 2408, 878], ["Los Valles", 2268, 943], ["Islas Nelanther", 1110, 1368], ["Mar de las Espadas", 1150, 1032], ["Mar Sin Rastro", 430, 487],
        ["Islas Moonshae", 800, 1050], ["Rocas Púrpura", 370, 300], ["Gundarlun", 697, 335], ["Turmish", 2483, 1431], ["Mar del Hielo Móvil", 820, 95],
        ["Bosque Lurkwood", 1260, 170], ["Marcas Argénteas", 1500, 230], ["Elturgard", 1560, 1090], ["Amn", 1543, 1400], ["Cormyr", 2073, 1081], ["Sembia", 2370, 1066],
    ],
}

def classify_marca(path):
    big = Image.open(path).convert("RGB")
    W = 1800; H = int(W * big.height / big.width)
    im = cv2.medianBlur(np.array(big.resize((W, H), Image.LANCZOS)), 5)
    protos = {"sea": [(21, 140, 254), (17, 167, 254), (38, 171, 254)], "shallow": [(71, 184, 253), (95, 173, 209)], "plains": [(175, 187, 107), (188, 194, 129)],
              "steppe": [(210, 218, 156)], "forest": [(142, 157, 83)], "darkforest": [(80, 133, 79)], "hills": [(155, 168, 125)], "mountains": [(131, 131, 107)],
              "desert": [(230, 213, 110)], "snow": [(221, 224, 224)], "snowmt": [(175, 193, 190)], "swamp": [(104, 175, 147)]}
    names = list(protos); P = []; lab = []
    for i, n in enumerate(names):
        for c in protos[n]: P.append(c); lab.append(i)
    lp = to_lab(np.array(P, np.uint8)[None])[0].astype(float); li = to_lab(im).reshape(-1, 3).astype(float)
    L = np.array(lab)[((li[:, None, :] - lp[None]) ** 2).sum(-1).argmin(1)].reshape(H, W)
    cells, size, nrow = grid(0, 0, W, H, MARCA["ncol"])
    rad = int(size * 0.75); scale = W / 3600
    out = {}
    for (c, r), (x, y) in cells.items():
        sl = L[max(0, int(y) - rad):int(y) + rad + 1, max(0, int(x) - rad):int(x) + rad + 1]
        h = np.bincount(sl.ravel(), minlength=len(names)) / sl.size
        f = dict(zip(names, h))
        yr = y / H
        water = f["sea"] + f["shallow"]
        if water > 0.5: code = "~"
        else:
            land = {k: v for k, v in f.items() if k not in ("sea", "shallow")}
            tot = sum(land.values()) or 1
            land = {k: v / tot for k, v in land.items()}
            if land["mountains"] > 0.28: code = "m"
            elif land["snow"] + land["snowmt"] > 0.45: code = "g" if yr < 0.1 else ("t" if yr < 0.18 else "s")
            elif land["desert"] > 0.4: code = "d"
            elif land["swamp"] > 0.3: code = "s"
            elif land["darkforest"] + land["forest"] > 0.4: code = "j" if yr > 0.62 else ("a" if yr < 0.2 else "f")
            elif land["hills"] > 0.3: code = "h"
            elif land["steppe"] > 0.35: code = "v" if yr > 0.62 else "e"
            else: code = "v" if yr > 0.62 and land["plains"] < 0.5 else "p"
        # La rosa de los vientos y el logotipo no son tierra
        if (x / scale - 240) ** 2 + (y / scale - 1500) ** 2 < 230 ** 2 or (x / scale < 430 and y / scale < 110): code = "~"
        out[(c, r)] = code
    return out, cells, scale, nrow

def classify_faerun(path):
    im = np.array(Image.open(path).convert("RGB"))
    lab = to_lab(im)
    x0, y0, x1, y1 = FAERUN["box"]
    cells, size, nrow = grid(x0, y0, x1 - x0, y1 - y0, FAERUN["ncol"])
    train = {"~": [(430, 487), (300, 1100), (800, 1400), (1100, 800), (600, 200), (950, 1300)], "w": [(2400, 1200), (2300, 1230), (2060, 1158), (2470, 1250)],
             "g": [(1975, 250), (1880, 150), (2400, 400), (2100, 180)], "d": [(1850, 600), (2000, 450), (1800, 800), (2100, 700), (1750, 450)],
             "p": [(1432, 982), (1700, 1200), (2380, 1060), (1300, 1150), (1600, 1380), (2300, 950), (1200, 560)],
             "e": [(1500, 1240), (1900, 1330), (2050, 1530), (1405, 750), (2150, 1550)], "f": [(1500, 450), (1095, 320), (2205, 1316), (1550, 1567), (2400, 870), (1470, 1135), (1400, 500)],
             "h": [(1560, 775), (1645, 1490), (1340, 293), (1250, 250), (1450, 1450)], "m": [(1755, 1297), (1928, 1050), (2330, 1435), (1150, 113), (1880, 1440), (2250, 1440)],
             "s": [(1665, 725), (2195, 1464), (1050, 480)], "t": [(1000, 90), (1250, 100), (900, 140)]}
    def feat(x, y, rad):
        p = lab[max(0, int(y - rad)):int(y + rad), max(0, int(x - rad)):int(x + rad)].reshape(-1, 3).astype(float)
        m = np.median(p, 0); return np.array([m[0], m[1] * 1.6, m[2] * 1.6, p[:, 0].std() * 0.8])
    cent = {k: np.mean([feat(x, y, 20) for x, y in v], 0) for k, v in train.items()}
    out = {}
    for (c, r), (x, y) in cells.items():
        f = feat(x, y, size * 0.75)
        code = min(cent, key=lambda k: ((f - cent[k]) ** 2).sum())
        if code == "g" and not (x > 1600 or y < 130): code = "h"
        if code == "t" and y > 260: code = "h"
        if code == "w": code = "~"
        # El arenal sólo en Anauroch; las marismas sólo donde las hay; el resto se parece y no lo es
        if code == "d" and not (1650 < x < 2300 and 280 < y < 900): code = "p"
        marsh = [(1030, 470), (1665, 725), (2195, 1464), (1340, 293)]
        if code == "s" and not any((x - mx) ** 2 + (y - my) ** 2 < 70 ** 2 for mx, my in marsh): code = "t" if y < 200 else "p"
        if x < 100 or (x < 140 and (y < 140 or y > 1500)): code = "~"
        out[(c, r)] = code
    return out, cells, 1.0, nrow

def build(cfg, codes, cells, scale, nrow):
    ncol = cfg["ncol"]
    # Agua: el mar que toca el borde es mar; el resto, lago. Sólo se guarda el mar junto a la costa.
    water = {k for k, v in codes.items() if v == "~"}
    seen = set(); sea = set()
    border = [k for k in water if k[0] in (0, ncol - 1) or k[1] in (0, nrow - 1)]
    dq = deque(border); seen.update(border)
    while dq:
        k = dq.popleft(); sea.add(k)
        for n in neighbors(*k):
            if n in water and n not in seen: seen.add(n); dq.append(n)
    # Componentes interiores pequeños: lagos; los grandes (golfos cerrados por hielo) siguen siendo mar
    rest = water - sea; done = set()
    for k0 in rest:
        if k0 in done: continue
        comp = []; dq = deque([k0]); done.add(k0)
        while dq:
            k = dq.popleft(); comp.append(k)
            for n in neighbors(*k):
                if n in rest and n not in done: done.add(n); dq.append(n)
        for k in comp:
            if len(comp) <= 8: codes[k] = "w"
            else: sea.add(k)
    land = {k for k, v in codes.items() if v not in ("~",)}
    for k in sea:
        codes[k] = "~" if any(n in land and codes[n] != "w" for n in neighbors(*k)) else "."
    # Lugares
    places = []; used = {}
    rank = {"capital": 0, "city": 1, "port": 2, "fort": 3, "town": 4, "temple": 5, "monastery": 5, "mine": 6, "tower": 6, "oasis": 6, "volcano": 6, "ruin": 7, "village": 8}
    for name, x, y, kind, *alt in sorted(cfg["places"], key=lambda p: rank.get(p[3], 9)):
        cand = sorted((k for k in cells if codes.get(k, ".") not in (".", "~", "w")), key=lambda k: (cells[k][0] - x * scale) ** 2 + (cells[k][1] - y * scale) ** 2)
        for k in cand[:4]:
            if k not in used:
                used[k] = name; places.append([name, k[0], k[1], kind] + alt)
                if kind == "volcano": codes[k] = "o"
                if kind == "oasis": codes[k] = "q"
                break
    pos = {p[0]: (p[1], p[2]) for p in places}
    # Reinos: crecimiento desde la capital por tierra, con radio máximo
    owner = {}; dist = {}
    dq = deque()
    for i, rl in enumerate(cfg["realms"]):
        k = pos.get(rl[5])
        if not k: print("sin capital", rl[5]); continue
        owner[k] = i; dist[k] = 0; dq.append(k)
    while dq:
        k = dq.popleft(); i = owner[k]
        if dist[k] >= cfg["realms"][i][6]: continue
        for n in neighbors(*k):
            if n in owner or codes.get(n, ".") in (".", "~", "w", "g"): continue
            owner[n] = i; dist[n] = dist[k] + 1; dq.append(n)
    regions = []
    for name, x, y in cfg["regions"]:
        k = min(cells, key=lambda k: (cells[k][0] - x * scale) ** 2 + (cells[k][1] - y * scale) ** 2)
        regions.append([name, k[0], k[1]])
    rows = ["".join(codes.get((c, r), ".") for c in range(ncol)) for r in range(nrow)]
    realmRows = ["".join(chr(97 + owner[(c, r)]) if (c, r) in owner else "." for c in range(ncol)) for r in range(nrow)]
    return {"id": cfg["id"], "name": cfg["name"], "credit": cfg["credit"], "kmPerHex": cfg["kmPerHex"], "hexesPerDay": cfg["hexesPerDay"],
            "cols": ncol, "rows": rows, "realmRows": realmRows, "realms": [r[:6] for r in cfg["realms"]], "places": places, "regions": regions}

if __name__ == "__main__":
    which, path = sys.argv[1], sys.argv[2]
    cfg = MARCA if which == "marca" else FAERUN
    codes, cells, scale, nrow = (classify_marca if which == "marca" else classify_faerun)(path)
    data = build(cfg, codes, cells, scale, nrow)
    out = os.path.join(ROOT, "scripts/data/maps", f"{which}.js")
    body = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace('"rows":[', '"rows":[\n').replace('","', '",\n"')
    with open(out, "w") as f:
        f.write(f"/* Generado por tools/build-maps.py: no editar a mano. */\nexport default {json.dumps(data, ensure_ascii=False, indent=0)};\n")
    land = sum(ch not in ".~" for row in data["rows"] for ch in row); seac = sum(ch == "~" for row in data["rows"] for ch in row)
    print(which, "filas", len(data["rows"]), "tierra", land, "mar costero", seac, "lugares", len(data["places"]))
