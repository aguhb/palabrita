#!/usr/bin/env python3
"""Genera panal.js: los tableros de Siete letras desde el 7/12/2026 (el panal).

Uso: build_panal.py es_AR.dic es_AR.aff es_full.txt [DESDE]

Cada tablero tiene siete letras distintas. La primera es la del centro, que va en todas
las palabras; las palabras tienen 4 letras o más y cada letra se puede repetir.

- Aceptadas: todas las formas del diccionario (plurales, conjugaciones) que se arman con
  esas letras, menos tools/excluir.txt (salvo tools/siete_tambien.txt), tools/siete_fuera.txt
  y todas las formas de los verbos de GROSEROS.
- Comunes: las aceptadas que aparecen 1000 veces o más en la lista de frecuencias, menos
  tools/siete_no_comunes.txt. Son las que se sugieren al final y la base de los niveles.
- Un tablero sirve si tiene entre 20 y 50 comunes, no más de 220 aceptadas y al menos una
  común que usa las siete letras (la luz plena).
- Ninguna aceptada puede ser respuesta de Palabrita de dos días antes a siete después.
- Las mismas siete letras no vuelven antes de un año.
- La práctica tiene sus propios tableros, con letras que nunca salen en un día de juego.

Solo cambia los días desde DESDE (por omisión, mañana); los anteriores se copian tal cual.
"""
import json, random, re, sys
from itertools import combinations
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from build_words import leer_aff, expandir, TILDES
from build_juegos import RAIZ, respuesta, hoy, norm, listas_siete

PRIMER_DIA, ULTIMO_DIA = 341, 1068    # del 7/12/2026 hasta donde llega siete.js
PRACTICA = 120
FRECUENTE = 1000
MUESTRA = frozenset("AGINOTU")        # el tablero de la vista previa: no sale nunca
FORMA = re.compile(r"[a-zñ]{4,15}")
GROSEROS = {"joder", "follar", "cagar", "coger"}   # verbos: ninguna de sus formas se acepta
ARCHIVO = RAIZ / "panal.js"

CABEZA = """// Generado por tools/build_panal.py. Siete letras desde el 7/12/2026: un panal por día.
// Cada tablero: [letras (la primera es la del centro), comunes, otras aceptadas].
// "practica" son tableros que nunca salen en un día de juego.
"""

def palabras(dic, aff, freq):
    excluir = {norm(w) for w in (RAIZ / "tools/excluir.txt").read_text(encoding="utf-8").split()}
    fuera, no_comunes, tambien = listas_siete()
    excluir = (excluir - tambien) | fuera
    reglas = leer_aff(aff)
    es = lambda w: w == w.lower() and FORMA.fullmatch(w.translate(TILDES))
    todas = set()
    for linea in open(dic, encoding="utf-8").read().splitlines()[1:]:
        if not linea.strip():
            continue
        raiz, _, flags = linea.split()[0].partition("/")
        if raiz in GROSEROS:
            excluir.add(norm(raiz))
            excluir.update(norm(w) for w in expandir(raiz, flags, reglas))
            continue
        if es(raiz):
            todas.add(norm(raiz))
        todas.update(norm(w) for w in expandir(raiz, flags, reglas) if es(w))
    todas -= excluir
    frec = {}
    for linea in open(freq, encoding="utf-8"):
        w, n = linea.rsplit(" ", 1)
        if es(w):
            frec[norm(w)] = frec.get(norm(w), 0) + int(n)
    comunes = {w for w in todas if frec.get(w, 0) >= FRECUENTE and w not in no_comunes}
    return todas, comunes

def candidatos(todas, comunes):
    por_conjunto = {}
    for w in todas:
        s = frozenset(w)
        if len(s) <= 7:
            por_conjunto.setdefault(s, []).append(w)
    salida = []
    for letras in sorted((s for s in por_conjunto if len(s) == 7), key=lambda s: "".join(sorted(s))):
        if letras == MUESTRA or not any(w in comunes for w in por_conjunto[letras]):
            continue
        ws = [w for n in range(1, 8) for c in combinations(sorted(letras), n) for w in por_conjunto.get(frozenset(c), [])]
        for centro in sorted(letras):
            aceptadas = sorted(w for w in ws if centro in w)
            buenas = [w for w in aceptadas if w in comunes]
            if 20 <= len(buenas) <= 50 and len(aceptadas) <= 220 and any(len(set(w)) == 7 for w in buenas):
                salida.append((letras, centro, aceptadas, buenas))
    return salida

def tablero(letras, centro, aceptadas, buenas, azar):
    resto = sorted(letras - {centro})
    azar.shuffle(resto)
    orden = lambda ws: sorted(ws, key=lambda w: (len(w), w))
    return [centro + "".join(resto), " ".join(orden(buenas)), " ".join(orden(set(aceptadas) - set(buenas)))]

def main():
    dic, aff, freq = sys.argv[1:4]
    desde = int(sys.argv[4]) if len(sys.argv) > 4 else max(hoy() + 1, PRIMER_DIA)
    if desde <= hoy():
        raise SystemExit("el día %d ya se jugó o se está jugando" % desde)
    fijas, practica_fija = [], None
    if ARCHIVO.exists():
        m = re.search(r"var PANAL = (\{.*\});\n$", ARCHIVO.read_text(encoding="utf-8"), re.S)
        viejo = json.loads(re.sub(r"(desde|lista|practica):", r'"\1":', m.group(1)))
        assert viejo["desde"] == PRIMER_DIA
        fijas = viejo["lista"][:desde - PRIMER_DIA]
        practica_fija = viejo["practica"]   # la práctica no se cambia: alguien pudo haberla jugado
    todas, comunes = palabras(dic, aff, freq)
    cands = candidatos(todas, comunes)
    azar = random.Random(341)
    azar.shuffle(cands)
    conjuntos = sorted({c[0] for c in cands}, key=lambda s: "".join(sorted(s)))
    print("tableros posibles:", len(cands), "· juegos de letras distintos:", len(conjuntos))

    # la práctica se queda con sus propios juegos de letras
    if practica_fija is None:
        reservados, practica = set(), []
        for letras, centro, aceptadas, buenas in cands:
            if len(practica) < PRACTICA and letras not in reservados:
                reservados.add(letras)
                practica.append(tablero(letras, centro, aceptadas, buenas, azar))
    else:
        practica = practica_fija
    reservados = {frozenset(t[0]) for t in practica}

    salida, ultimo = [], {}
    for n, t in enumerate(fijas):
        ultimo[frozenset(t[0])] = PRIMER_DIA + n
        salida.append(t)
    for dia in range(PRIMER_DIA + len(fijas), ULTIMO_DIA + 1):
        prohibidas = {respuesta(d) for d in range(dia - 2, dia + 8)}
        centro_ayer = salida[-1][0][0] if salida else None
        elegido = None
        for exigente in (True, False):
            for letras, centro, aceptadas, buenas in cands:
                if letras in reservados or dia - ultimo.get(letras, -10**6) <= 365:
                    continue
                if exigente and centro == centro_ayer:
                    continue
                if prohibidas.intersection(aceptadas):
                    continue
                elegido = (letras, centro, aceptadas, buenas)
                break
            if elegido:
                break
        if not elegido:
            raise SystemExit("sin tablero para el día %d" % dia)
        ultimo[elegido[0]] = dia
        salida.append(tablero(*elegido, azar))

    datos = json.dumps(salida, ensure_ascii=False, separators=(",", ":"))
    pract = json.dumps(practica, ensure_ascii=False, separators=(",", ":"))
    ARCHIVO.write_text(CABEZA + "var PANAL = {desde:%d, lista:%s, practica:%s};\n" % (PRIMER_DIA, datos, pract), encoding="utf-8")
    print("días %d a %d (%d) · práctica %d" % (PRIMER_DIA, ULTIMO_DIA, len(salida), len(practica)))

if __name__ == "__main__":
    main()
