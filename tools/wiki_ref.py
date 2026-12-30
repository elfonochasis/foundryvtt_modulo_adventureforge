"""Páginas de referencia de la wiki sacadas del propio código (ajustes, funciones y generadores).

Se usa desde build-wiki.py: así la referencia no se queda atrás cuando se añade un ajuste o una tabla.
"""
import json
import os
import re

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def _lee(ruta):
    with open(os.path.join(RAIZ, ruta), encoding="utf-8") as f:
        return f.read()


AF = json.loads(_lee("lang/es.json"))["AF"]


def _txt(*claves, defecto=""):
    x = AF
    for c in claves:
        x = x.get(c) if isinstance(x, dict) else None
    return x if isinstance(x, str) else defecto


def _celda(s):
    return str(s).replace("|", "\\|").replace("\n", " ").strip()


def _bloque(src, ini):
    """Texto entre la llave que abre en «ini» y la que la cierra."""
    nivel, i = 0, ini
    while i < len(src):
        if src[i] == "{":
            nivel += 1
        elif src[i] == "}":
            nivel -= 1
            if nivel == 0:
                return src[ini + 1:i]
        i += 1
    return src[ini + 1:]


def ajustes():
    src = _lee("scripts/core/settings.js")
    filas = {}
    for m in re.finditer(r'\breg\("([\w.]+)",\s*\{', src):
        clave, cuerpo = m.group(1), _bloque(src, m.end() - 1)
        if "...hidden" in cuerpo or "config: false" in cuerpo:
            continue
        tipo = (re.search(r"type: (\w+)", cuerpo) or [None, "?"])[1]
        defecto = (re.search(r"default: ([^,\n]+?)(?:,|\s*$)", cuerpo) or [None, ""])[1].strip()
        rango = re.search(r"range: \{ min: ([\d.-]+), max: ([\d.-]+)", cuerpo)
        opciones = [k for k, v in (AF.get("Settings", {}).get(clave) or {}).items() if k not in ("Name", "Hint") and isinstance(v, str)]
        filas[clave] = dict(tipo=tipo, defecto=defecto.strip('"'), rango=rango.groups() if rango else None, opciones=opciones)
    # Los multiplicadores se registran en un bucle
    m = re.search(r'for \(const k of \[([^\]]+)\]\) reg\(k, \{ type: Number, default: 1 \}\)', src)
    if m:
        for k in re.findall(r'"(\w+)"', m.group(1)):
            filas.setdefault(k, dict(tipo="Number", defecto="1", rango=None, opciones=[]))
    out = ["Todos los ajustes del módulo que aparecen en **Configuración → Ajustes del módulo → Adventure Forge**, "
           "tal como están en el código. Los que no salen aquí son internos (listas guardadas, estado de la partida).", "",
           "| Ajuste | Qué hace | Tipo | Por defecto |", "|---|---|---|---|"]
    for clave, f in filas.items():
        nombre = _txt("Settings", clave, "Name", defecto=clave)
        pista = _txt("Settings", clave, "Hint")
        if f["opciones"]:
            pista += " Opciones: " + ", ".join(f"«{_txt('Settings', clave, o)}»" for o in f["opciones"]) + "."
        if f["rango"]:
            pista += f" De {f['rango'][0]} a {f['rango'][1]}."
        tipo = {"String": "texto", "Number": "número", "Boolean": "sí/no", "Object": "objeto", "Array": "lista"}.get(f["tipo"], f["tipo"])
        out.append(f"| **{_celda(nombre)}** <br>`{clave}` | {_celda(pista)} | {tipo} | `{_celda(f['defecto']) or '—'}` |")
    out += ["", f"{len(filas)} ajustes visibles."]
    return out


def funciones():
    src = _lee("scripts/core/features.js")
    cuerpo = _bloque(src, src.index("FEATURES = {") + len("FEATURES = "))
    out = ["Cada parte del módulo se enciende o se apaga por separado en **Ajustes → Funciones**. "
           "Si una depende de otra, se activa con ella. Esta lista sale del código.", "",
           "| Función | Para qué sirve | Necesita |", "|---|---|---|"]
    n = 0
    for m in re.finditer(r"^\s*(\w+): \[([^\]]*)\]", cuerpo, re.M):
        fid, deps = m.group(1), re.findall(r'"(\w+)"', m.group(2))
        dep = ", ".join(_txt("Features", d, "Name", defecto=d) for d in deps) or "—"
        opts = AF.get("FeatureOpt", {}).get(fid) or {}
        extra = [v for k, v in opts.items() if not k.endswith("Hint") and isinstance(v, str)]
        pista = _txt("Features", fid, "Hint") + (f" Opciones: {', '.join(extra)}." if extra else "")
        out.append(f"| **{_celda(_txt('Features', fid, 'Name', defecto=fid))}** <br>`{fid}` | {_celda(pista)} | {_celda(dep)} |")
        n += 1
    out += ["", f"{n} funciones."]
    return out


def _listas():
    listas = {}
    for linea in _lee("scripts/data/gen-es.js").splitlines():
        m = re.match(r'^  ("[^"]+"): (\[.*\]),?$', linea)
        if m:
            try:
                listas[json.loads(m.group(1))] = json.loads(m.group(2))
            except ValueError:
                pass
    return listas


def generadores():
    src = _lee("scripts/features/generators.js")
    reg = _bloque(src, src.index("export const GENERATORS = {") + len("export const GENERATORS = "))
    gens = re.findall(r'^\s*(\w+): \{ group: "(\w+)"', reg, re.M)
    listas = _listas()
    out = ["Los generadores están en **Panel → Generadores**. Cada uno tira en varias tablas; "
           "las tablas se editan en **Generadores → Editar listas** y se pueden ampliar con las tuyas. "
           "En las tablas, `3|texto` pesa el triple, `{o|a}` concuerda con el género y `=> stab:-2` aplica efectos al reino.", ""]
    for g in AF["Gen"].get("Group", {}):
        de = [k for k, gg in gens if gg == g]
        if not de:
            continue
        out += [f"## {AF['Gen']['Group'][g]}", ""]
        for k in de:
            caso = _caso(src, k)
            usa = set(re.findall(r'"([\w.]+)"', caso)) & set(listas)
            # Plantillas como `townenc.${key}`: cualquier tabla que encaje con el patrón
            for pat in re.findall(r'([a-z][\w]*\.(?:[\w.]*)\$\{\w+\}[\w.]*)', caso):
                rx = re.compile("^" + re.sub(r"\\\$\\\{[^}]*\\\}", r"\\w+", re.escape(pat)) + "$")
                usa |= {x for x in listas if rx.match(x)}
            usa = sorted(usa)
            tablas = ", ".join(f"`{u}` ({len(listas[u])})" for u in usa) or "—"
            out.append(f"- **{_txt('Gen', 'Kind', k, defecto=k)}** · tablas: {tablas}")
        out.append("")
    total = sum(len(v) for v in listas.values())
    out += ["## Todas las tablas", "", f"{len(listas)} tablas con {total} entradas en español (y las mismas en inglés).", "",
            "| Tabla | Entradas | Ejemplo |", "|---|---|---|"]
    for k, v in sorted(listas.items()):
        ej = re.sub(r"^\d+\|", "", str(v[0])).split(" => ")[0].split(" :: ")[0] if v else ""
        out.append(f"| `{k}` | {len(v)} | {_celda(ej[:70])} |")
    return out


def _caso(src, k):
    """Código del «case» de un generador (para saber qué tablas usa)."""
    m = re.search(rf'case "{k}":', src)
    if not m:
        return ""
    fin = re.search(r'\n    case "|\n  \}\n', src[m.end():])
    return src[m.end():m.end() + (fin.start() if fin else 4000)]


PAGINAS = [
    ("Referencia: ajustes", ajustes),
    ("Referencia: funciones activables", funciones),
    ("Referencia: generadores y tablas", generadores),
]
