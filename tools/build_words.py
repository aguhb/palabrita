#!/usr/bin/env python3
"""Genera words.js.  Uso: build_words.py es_AR.dic es_AR.aff es_full.txt [lista_extra]

validas    = toda forma de 5 letras del diccionario (con plurales y conjugaciones)
soluciones = solo lemas (singular, infinitivo...) de uso frecuente
"""
import json, random, re, sys
from pathlib import Path

TILDES = str.maketrans("áéíóúü", "aeiouu")
OK = re.compile(r"[a-zñ]{5}")

def norm(w):
    return w.translate(TILDES).upper()

def es_valida(w):
    # minúscula inicial: descarta nombres propios y siglas
    return w == w.lower() and OK.fullmatch(w.translate(TILDES)) is not None

def leer_aff(path):
    reglas = {}
    for linea in open(path, encoding="utf-8"):
        p = linea.split()
        if len(p) >= 5 and p[0] in ("SFX", "PFX"):
            tipo, flag, quita, pone, cond = p[:5]
            quita = "" if quita == "0" else quita
            pone = pone.split("/")[0]
            pone = "" if pone == "0" else pone
            patron = "" if cond == "." else cond
            patron = patron + "$" if tipo == "SFX" else "^" + patron
            reglas.setdefault(flag, []).append((tipo, quita, pone, re.compile(patron)))
    return reglas

def expandir(raiz, flags, reglas):
    for f in flags:
        for tipo, quita, pone, patron in reglas.get(f, []):
            if not patron.search(raiz):
                continue
            if tipo == "SFX" and raiz.endswith(quita):
                yield raiz[: len(raiz) - len(quita)] + pone
            elif tipo == "PFX" and raiz.startswith(quita):
                yield pone + raiz[len(quita):]

def main(dic, aff, freq, *extras):
    aqui = Path(__file__).parent
    excluir = {norm(w) for w in (aqui / "excluir.txt").read_text(encoding="utf-8").split()}
    reglas = leer_aff(aff)
    validas, lemas = set(), set()
    for linea in open(dic, encoding="utf-8").read().splitlines()[1:]:
        if not linea.strip():
            continue
        raiz, _, flags = linea.split()[0].partition("/")
        if es_valida(raiz):
            validas.add(norm(raiz))
            lemas.add(raiz)
        validas.update(norm(w) for w in expandir(raiz, flags, reglas) if es_valida(w))
    for extra in extras:
        validas.update(norm(w) for w in open(extra, encoding="utf-8").read().split() if es_valida(w))

    frecuencia = {}
    for linea in open(freq, encoding="utf-8"):
        w, n = linea.rsplit(" ", 1)
        frecuencia[w] = int(n)

    mejores = {}
    for w in lemas:
        k, n = norm(w), frecuencia.get(w, 0)
        if n >= MINIMO and k not in excluir:
            mejores[k] = max(n, mejores.get(k, 0))
    soluciones = sorted(mejores)
    random.Random(2026).shuffle(soluciones)

    salida = aqui.parent / "words.js"
    salida.write_text(
        "// Generado por tools/build_words.py. Fuentes y licencias: ver README.md\n"
        f"var SOLUCIONES = {json.dumps(' '.join(soluciones), ensure_ascii=False)}.split(' ');\n"
        f"var VALIDAS = {json.dumps(' '.join(sorted(validas)), ensure_ascii=False)}.split(' ');\n",
        encoding="utf-8")
    print(len(soluciones), "soluciones;", len(validas), "válidas")

MINIMO = 1500

if __name__ == "__main__":
    main(*sys.argv[1:])
