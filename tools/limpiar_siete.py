#!/usr/bin/env python3
"""Aplica las listas a mano de Siete letras a siete.js, desde mañana.

Uso: limpiar_siete.py [DESDE]

- tools/siete_fuera.txt: esas palabras dejan de aceptarse (abreviaturas, palabras que no son castellano).
- tools/siete_no_comunes.txt: se siguen aceptando, pero no aparecen en "Algunas que se te escaparon".

No toca hoy ni días pasados (por omisión empieza mañana) y no necesita los diccionarios.
Para sumar una palabra: agregarla a la lista que corresponda y correr esto.
"""
import json, re, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from build_juegos import RAIZ, PRIMER_DIA, hoy, listas_siete

NOTA = "// Desde el día {} se aplicaron tools/siete_fuera.txt y tools/siete_no_comunes.txt (tools/limpiar_siete.py)."

def main():
    desde = int(sys.argv[1]) if len(sys.argv) > 1 else hoy() + 1
    if desde <= hoy():
        raise SystemExit("el día %d ya se jugó o se está jugando" % desde)
    fuera, no_comunes = listas_siete()
    ruta = RAIZ / "siete.js"
    texto = ruta.read_text(encoding="utf-8")
    m = re.search(r"var SIETE = \{desde:(\d+), lista:(.*)\};\n$", texto, re.S)
    assert int(m.group(1)) == PRIMER_DIA
    lista, sacadas, movidas = json.loads(m.group(2)), 0, 0
    for i, (base, comunes, otras) in enumerate(lista):
        if PRIMER_DIA + i < desde:
            continue
        c, o = comunes.split(), otras.split()
        nuevas_c = [w for w in c if w not in fuera and w not in no_comunes]
        nuevas_o = sorted({w for w in o if w not in fuera} | {w for w in c if w in no_comunes and w not in fuera})
        sacadas += sum(w in fuera for w in c + o)
        movidas += sum(w in no_comunes and w not in fuera for w in c)
        lista[i] = [base, " ".join(nuevas_c), " ".join(nuevas_o)]
    cabeza = texto.split("var SIETE")[0]
    nota = NOTA.format(desde)
    if not any(l.startswith("// Desde el día") and "limpiar_siete" in l for l in cabeza.splitlines()):
        cabeza += nota + "\n"
    ruta.write_text(cabeza + "var SIETE = {desde:%d, lista:%s};\n" % (
        PRIMER_DIA, json.dumps(lista, ensure_ascii=False, separators=(",", ":"))), encoding="utf-8")
    print("desde el día %d: %d palabras sacadas, %d pasadas a no comunes" % (desde, sacadas, movidas))

if __name__ == "__main__":
    main()
