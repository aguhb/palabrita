#!/usr/bin/env python3
"""Genera escaleras.js y siete.js (un desafío fijo por día).
Uso: build_juegos.py escaleras [DESDE]
     build_juegos.py siete es_AR.dic es_AR.aff es_full.txt [DESDE]

Solo cambia los días desde DESDE (por omisión, mañana en hora argentina); los
anteriores ya se jugaron o se están jugando y se copian tal cual del archivo
publicado. No se puede regenerar el día de hoy ni uno pasado.
"""
import json, random, re, sys, time
from collections import deque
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

def hoy():  # el día de juego, como Marcador.dia: cambia a la medianoche argentina
    return int((time.time() - 1767236400) // 86400) + 1   # 1767236400 = 1/1/2026 03:00 UTC

def publicados(archivo, variable, desde):
    texto = (RAIZ / archivo).read_text(encoding="utf-8")
    m = re.search(r"var " + variable + r" = \{desde:(\d+), lista:(.*)\};\n$", texto, re.S)
    assert int(m.group(1)) == PRIMER_DIA
    return json.loads(m.group(2))[:desde - PRIMER_DIA]

def escaleras(fijas):
    """Una escalera por día. Solo valen las que se pueden subir con palabras comunes y en las
    que el diccionario completo (el juego acepta cualquier palabra de VALIDAS) no tiene un
    camino más corto que el anunciado. Hay unas 570; cada una sale una vez y, cuando se
    terminan, vuelven al revés (de B a A), más de un año después."""
    azar = random.Random(339)
    comunes = set(SOL)
    posibles = []
    for a in SOL:
        dc, dv = caminos(a, comunes, 5)[0], caminos(a, VAL, 5)[0]
        posibles += [(a, b, d) for b, d in sorted(dc.items())
                     if d >= 3 and dv.get(b) == d and sum(x != y for x, y in zip(a, b)) >= 2]
    ultimo, salida = {}, []   # último día de cada palabra, de cada par y de cada escalera
    def anotar(a, b, dia):
        for k in (a, b, frozenset((a, b)), (a, b)):
            ultimo[k] = dia
    largos = [3, 4, 4, 3, 5, 4, 5]
    for n in range(DIAS):
        dia = PRIMER_DIA + n
        if n < len(fijas):   # ya publicada: se copia
            p = fijas[n].split()
            anotar(p[0], p[-1], dia)
            salida.append(fijas[n])
            continue
        quiero = largos[n % 7]
        # ninguna palabra de la escalera puede ser respuesta de Palabrita de esos días
        prohibidas = {respuesta(d) for d in range(dia - 2, dia + 8)}
        lejos = lambda k, dias: dia - ultimo.get(k, -10**6) > dias
        nueva = lambda a, b: (a, b) not in ultimo and lejos(frozenset((a, b)), 365)
        virgen = lambda a, b: frozenset((a, b)) not in ultimo
        niveles = [   # de la más deseable a la menos: se usa el primer nivel que tenga alguna
            lambda a, b, d: virgen(a, b) and d == quiero and lejos(a, 30) and lejos(b, 30),
            lambda a, b, d: virgen(a, b) and lejos(a, 14) and lejos(b, 14),
            lambda a, b, d: virgen(a, b) and lejos(a, 3) and lejos(b, 3),
            lambda a, b, d: nueva(a, b) and lejos(a, 14) and lejos(b, 14),
            lambda a, b, d: nueva(a, b) and lejos(a, 3) and lejos(b, 3),
        ]
        for nivel in niveles:
            candidatas = [x for x in posibles if nivel(*x)]
            azar.shuffle(candidatas)
            for a, b, d in candidatas:
                dist, previo = caminos(a, comunes - prohibidas, d)
                if a in prohibidas or dist.get(b) != d:
                    continue
                camino = [b]
                while previo[camino[-1]]:
                    camino.append(previo[camino[-1]])
                anotar(a, b, dia)
                salida.append(" ".join(camino[::-1]))
                break
            else:
                continue
            break
        else:
            raise SystemExit("sin escalera para el día %d" % dia)
    return salida

def norm(w):
    return w.translate(TILDES).upper()

def listas_siete():
    """Las listas a mano de Siete letras, en mayúsculas sin tildes: (fuera, no_comunes, tambien).
    fuera: no se aceptan. no_comunes: se aceptan, pero no se sugieren.
    tambien: se aceptan aunque estén en tools/excluir.txt (que es para Palabrita)."""
    def leer(nombre):
        texto = (RAIZ / "tools" / nombre).read_text(encoding="utf-8")
        return {norm(w) for linea in texto.splitlines() for w in linea.split("#")[0].split()}
    return leer("siete_fuera.txt"), leer("siete_no_comunes.txt"), leer("siete_tambien.txt")

def siete(fijas, dic, aff, freq):
    excluir = {norm(w) for w in (RAIZ / "tools/excluir.txt").read_text(encoding="utf-8").split()}
    fuera, no_comunes, tambien = listas_siete()
    excluir = (excluir - tambien) | fuera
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
        if frec.get(w, 0) >= 1500 and k not in excluir and k not in no_comunes:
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
    vistas.update(("".join(sorted(f[0])), 0) for f in fijas)
    for n in range(DIAS):
        if n < len(fijas):   # ya publicado: se copia
            salida.append(fijas[n])
            continue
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

def escribir(archivo, variable, datos, desde):
    cabeza = (RAIZ / archivo).read_text(encoding="utf-8").split("var " + variable)[0]   # conserva las notas
    nota = f"// Regenerado con tools/build_juegos.py desde el día {desde}; los anteriores quedaron como estaban.\n"
    (RAIZ / archivo).write_text(
        cabeza + (nota if nota not in cabeza else "") +
        f"var {variable} = {{desde:{PRIMER_DIA}, lista:{json.dumps(datos, ensure_ascii=False, separators=(',', ':'))}}};\n",
        encoding="utf-8")

if __name__ == "__main__":
    juego, resto = sys.argv[1], sys.argv[2:]
    n = 0 if juego == "escaleras" else 3
    desde = int(resto[n]) if len(resto) > n else hoy() + 1
    if desde <= hoy():
        raise SystemExit("el día %d ya se jugó o se está jugando" % desde)
    if juego == "escaleras":
        escribir("escaleras.js", "ESCALERAS", escaleras(publicados("escaleras.js", "ESCALERAS", desde)), desde)
    else:
        escribir("siete.js", "SIETE", siete(publicados("siete.js", "SIETE", desde), *resto[:3]), desde)
