"""Genera la wiki (docs/wiki) a partir del README, que sigue siendo la única fuente.
Cada sección «##» es una página y cada guía «###» de «Guías paso a paso», otra.
Uso: python3 tools/build-wiki.py     (falla si queda algún enlace interno roto)"""
import os
import re
import shutil
import sys
import unicodedata

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import wiki_ref  # noqa: E402  páginas de referencia sacadas del código

RAIZ = os.path.join(os.path.dirname(__file__), "..")
REPO = "https://github.com/elfonochasis/foundryvtt_modulo_adventureforge"
RAW = "https://raw.githubusercontent.com/elfonochasis/foundryvtt_modulo_adventureforge/main"
GUIAS = "Guías paso a paso"
SALIDA = os.path.join(RAIZ, "docs", "wiki")


def slug(titulo):
    """Ancla que GitHub da a un título."""
    s = unicodedata.normalize("NFC", titulo.strip().lower())
    s = re.sub(r"[^\w\- ]", "", s, flags=re.UNICODE)
    return s.replace(" ", "-")


def fichero(titulo):
    """Nombre de página: sin el número de orden ni signos que rompan una ruta."""
    t = re.sub(r"^\d+\.\s*", "", titulo.strip())
    t = re.sub(r"[`*:/?#«»¿¡(),…]", "", t).strip(" .")
    return re.sub(r"\s+", "-", t)


def partir(lineas, nivel):
    """Trocea por títulos del nivel dado, sin mirar dentro de los bloques de código."""
    trozos, actual, codigo = [], [None, []], False
    for l in lineas:
        if l.startswith("```"):
            codigo = not codigo
        if not codigo and l.startswith("#" * nivel + " "):
            trozos.append(actual)
            actual = [l[nivel + 1:].strip(), []]
        else:
            actual[1].append(l)
    trozos.append(actual)
    return trozos


lineas = open(os.path.join(RAIZ, "README.md"), encoding="utf-8").read().split("\n")
secciones = partir(lineas, 2)
intro = secciones[0][1]
paginas = []      # (grupo, título, líneas)
for titulo, cuerpo in secciones[1:]:
    if titulo == "Índice":
        continue
    if titulo == GUIAS:
        guias = partir(cuerpo, 3)
        paginas.append((None, titulo, guias[0][1]))            # lo que precede a la primera guía; luego se le añade la lista
        paginas += [(GUIAS, t, c) for t, c in guias[1:]]
    else:
        paginas.append((None, titulo, cuerpo))

# Mapa de anclas del README → página (y ancla dentro de ella, si no es su título)
anclas, vistos = {}, {}
def apunta(titulo, pagina, es_titulo):
    s = slug(titulo)
    n = vistos.get(s, 0)
    vistos[s] = n + 1
    anclas[s if not n else f"{s}-{n}"] = (pagina, None if es_titulo else s)

for grupo, titulo, cuerpo in paginas:
    apunta(titulo, fichero(titulo), True)
    codigo = False
    for l in cuerpo:
        if l.startswith("```"):
            codigo = not codigo
        m = None if codigo else re.match(r"(#{3,5}) (.+)", l)
        if m:
            apunta(m.group(2), fichero(titulo), False)

rotos = []
def enlaces(texto):
    def interno(m):
        destino = anclas.get(m.group(1))
        if not destino:
            rotos.append(m.group(1))
            return m.group(0)
        return f"]({destino[0]}.md{'#' + destino[1] if destino[1] else ''})"
    texto = re.sub(r"\]\(#([^)]+)\)", interno, texto)
    texto = texto.replace("](docs/wiki/Home.md)", "](Home.md)")
    texto = re.sub(r"\]\((docs/screenshots/[^)]+)\)", rf"]({RAW}/\1)", texto)
    return re.sub(r"\]\(((?:CHANGELOG|DESIGN|docs/REFERENCES)\.md)\)", rf"]({REPO}/blob/main/\1)", texto)


def escribe(nombre, cuerpo):
    with open(os.path.join(SALIDA, nombre + ".md"), "w", encoding="utf-8") as f:
        f.write(enlaces("\n".join(cuerpo).strip() + "\n"))


shutil.rmtree(SALIDA, ignore_errors=True)
os.makedirs(SALIDA)
lista_guias = [f"- [{t}]({fichero(t)}.md)" for g, t, _ in paginas if g == GUIAS]
indice = []
for grupo, titulo, cuerpo in paginas:
    if grupo is None:
        indice.append(f"- [{titulo}]({fichero(titulo)}.md)")
        if titulo == GUIAS:
            indice += ["  " + l for l in lista_guias]
            cuerpo = cuerpo + ["", *lista_guias]
    # un nivel menos en los títulos: la página ya lleva el suyo
    cuerpo = [re.sub(r"^#(#{2,5} )", r"\1", l) for l in cuerpo]
    pie = ["", "---", f"[Inicio de la wiki](Home.md)" + (f" · [{GUIAS}]({fichero(GUIAS)}.md)" if grupo else "")]
    escribe(fichero(titulo), [f"# {re.sub(r'^[0-9]+[.] *', '', titulo)}", "", *cuerpo, *pie])

indice.append("- Referencia generada del código")
for titulo, hacer in wiki_ref.PAGINAS:
    indice.append(f"  - [{titulo.split(': ', 1)[1].capitalize()}]({fichero(titulo)}.md)")
    escribe(fichero(titulo), [f"# {titulo}", "", *hacer(), "", "---",
                             "[Inicio de la wiki](Home.md) · Página generada a partir del código con `tools/build-wiki.py`."])

corte = next(i for i, l in enumerate(intro) if l.startswith("# "))
escribe("Home", [*intro[corte:], "", "## Páginas de la wiki", "", *indice, "",
                 "Esta wiki se genera con `tools/build-wiki.py`: las guías salen del README y las páginas de referencia, del propio código. Para corregirla, edita el README o el código."])
escribe("_Sidebar", ["**[Adventure Forge](Home.md)**", "", *indice])

if rotos:
    raise SystemExit(f"Enlaces internos sin destino: {sorted(set(rotos))}")
print(f"{len(os.listdir(SALIDA))} páginas en docs/wiki")
