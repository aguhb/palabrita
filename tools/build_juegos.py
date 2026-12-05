#!/usr/bin/env python3
"""Genera escaleras.js y siete.js (un desafío fijo por día).
Uso: build_juegos.py es_AR.dic es_AR.aff es_full.txt

Ojo: regenerarlos cambia los desafíos. Una vez publicados, no volver a correrlo
sobre días ya jugados.
"""
import json, random, re, sys
from collections import Counter, deque
from pathlib import Path
from build_words import leer_aff, expandir, TILDES

RAIZ = Path(__file__).parent.parent
PRIMER_DIA, DIAS = 339, 730   # desde el 5/12/2026, dos años
ABC = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ"
OK = re.compile(r"[a-zñ]{3,7}")

def lista(nombre):
    s = (RAIZ / "words.js").read_text(encoding="utf-8")
    return re.search(nombre + r" = '([^']*)'|" + nombre + r' = "([^"]*)"', s).group(2).split()

SOL, VAL = lista("SOLUCIONES"), set(lista("VALIDAS"))

def respuesta(dia):  # la de Palabrita: nunca se debe adelantar en otro juego
    return SOL[{338: 641, 339: 695}[dia]] if dia in (338, 339) else SOL[(dia - 1) % len(SOL)]

def vecinas(w, universo):
    for i in range(len(w)):
        for c in ABC:
            x = w[:i] + c + w[i+1:]
            if x != w and x in universo:
                yield x

def caminos(origen, universo, tope):
    previo, dist, cola = {origen: None}, {origen: 0}, deque([origen])
    while cola:
        w = cola.popleft()
        if dist[w] >= tope:
            continue
        for x in vecinas(w, universo):
            if x not in dist:
                dist[x], previo[x] = dist[w] + 1, w
                cola.append(x)
    return dist, previo

def escaleras():
    azar = random.Random(339)
    comunes = set(SOL)
    usadas, salida, hechas = Counter(), [], set()
    largos = [3, 4, 4, 3, 5, 4, 5]
    for n in range(DIAS):
        dia = PRIMER_DIA + n
        quiero, prohibida = largos[n % 7], respuesta(dia)
        # si ya no quedan del largo preferido, se usa otro
        pruebas = [(i, q) for q in (quiero, 3, 4, 5) for i in range(1500)]
        for intento, quiero in pruebas:
            a = azar.choice(SOL)
            if a == prohibida or usadas[a] > 3 + intento // 150:
                continue
            dist, previo = caminos(a, comunes - {prohibida}, quiero)
            fines = sorted(w for w, d in dist.items() if d == quiero and usadas[w] <= 3 + intento // 150
                           and frozenset((a, w)) not in hechas
                           and sum(x != y for x, y in zip(a, w)) >= 2)
            if not fines:
                continue
            b = azar.choice(fines)
            corto = caminos(a, VAL, quiero)[0].get(b, quiero)
            if corto < 3:
                continue
            camino = [b]
            while previo[camino[-1]]:
                camino.append(previo[camino[-1]])
            usadas[a] += 1
            usadas[b] += 1
            hechas.add(frozenset((a, b)))
            salida.append(" ".join(camino[::-1]))
            break
        else:
            raise SystemExit("sin escalera para el día %d" % dia)
    return salida

def norm(w):
    return w.translate(TILDES).upper()

def siete(dic, aff, freq):
    excluir = {norm(w) for w in (RAIZ / "tools/excluir.txt").read_text(encoding="utf-8").split()}
    reglas = leer_aff(aff)
    es = lambda w: w == w.lower() and OK.fullmatch(w.translate(TILDES))
    todas, lemas = set(), set()
    for linea in open(dic, encoding="utf-8").read().splitlines()[1:]:
        if not linea.strip():
            continue
        raiz, _, flags = linea.split()[0].partition("/")
        if es(raiz):
            todas.add(norm(raiz))
            lemas.add(raiz)
        todas.update(norm(w) for w in expandir(raiz, flags, reglas) if es(w))
    frec = {}
    for linea in open(freq, encoding="utf-8"):
        w, n = linea.rsplit(" ", 1)
        frec[w] = int(n)
    comunes = {}
    for w in lemas:
        k = norm(w)
        if frec.get(w, 0) >= 1500 and k not in excluir:
            comunes[k] = max(frec[w], comunes.get(k, 0))
    todas -= excluir
    por_letras = {}
    for w in todas:
        por_letras.setdefault("".join(sorted(w)), []).append(w)
    from itertools import combinations
    def salen(base):
        s = sorted(base)
        claves = {"".join(c) for n in range(3, 8) for c in combinations(s, n)}
        return sorted(w for k in claves for w in por_letras.get(k, []))
    bases = sorted(w for w, n in comunes.items() if len(w) == 7 and n >= 1500)
    azar = random.Random(7)
    azar.shuffle(bases)
    salida, vistas, i = [], set(), 0
    for n in range(DIAS):
        prohibida = respuesta(PRIMER_DIA + n)
        while True:
            base = bases[i % len(bases)]
            vuelta = i // len(bases)
            i += 1
            clave = ("".join(sorted(base)), vuelta)
            if clave in vistas:
                continue
            ws = salen(base)
            buenas = [w for w in ws if w in comunes]
            if prohibida not in ws and 15 <= len(buenas) <= 130 and len(ws) <= 450:
                break
            if i > 40 * len(bases):
                raise SystemExit("faltan bases")
        vistas.add(clave)
        letras = list(base)
        while "".join(letras) == base:
            azar.shuffle(letras)
        salida.append(["".join(letras), " ".join(buenas), " ".join(w for w in ws if w not in comunes)])
    print("bases distintas:", len(bases))
    return salida

def escribir(archivo, variable, datos):
    (RAIZ / archivo).write_text(
        "// Generado por tools/build_juegos.py. Un desafío fijo por día desde el 5/12/2026.\n"
        f"var {variable} = {{desde:{PRIMER_DIA}, lista:{json.dumps(datos, ensure_ascii=False, separators=(',', ':'))}}};\n",
        encoding="utf-8")

if __name__ == "__main__":
    escribir("escaleras.js", "ESCALERAS", escaleras())
    escribir("siete.js", "SIETE", siete(*sys.argv[1:]))
