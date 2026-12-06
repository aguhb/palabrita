#!/usr/bin/env python3
"""Contenido nuevo de Escalera y Siete letras para un día que se reinicia.

Uso: reiniciar_dia.py DIA es_AR.dic es_AR.aff es_full.txt

Cambia solo la entrada de ese día en escaleras.js y siete.js; el resto queda
igual (se comprueba antes de escribir). Evita las respuestas de Palabrita de
la semana alrededor, para que ningún juego adelante la palabra de otro día, y
no repite escaleras ni juegos de letras ya usados.

Para reiniciar un día hace falta además (ver README, "Reiniciar un día"):
la respuesta nueva de Palabrita en palabrita.html, y el número de vuelta en
REINICIOS de marcador.js y de servidor/worker.js.
"""
import json, random, re, sys
from collections import Counter
from itertools import combinations
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from build_words import leer_aff, expandir, TILDES
from build_juegos import RAIZ, SOL, VAL, caminos, OK, norm, listas_siete

PALABRITA = {338: 641, 339: 695}   # respuestas cambiadas en palabrita.html (día: índice en SOLUCIONES)

def respuesta(dia):
    return SOL[PALABRITA[dia]] if dia in PALABRITA else SOL[(dia - 1) % len(SOL)]

def leer_js(archivo, variable):
    texto = (RAIZ / archivo).read_text(encoding="utf-8")
    m = re.search(r"var " + variable + r" = \{desde:(\d+), lista:(.*)\};\n$", texto, re.S)
    desde, lista = int(m.group(1)), json.loads(m.group(2))
    return texto, desde, lista

def armar_js(texto, variable, desde, lista, nota):
    cabeza = texto.split("var " + variable)[0]
    if nota not in cabeza:
        cabeza += nota + "\n"
    return cabeza + f"var {variable} = {{desde:{desde}, lista:{json.dumps(lista, ensure_ascii=False, separators=(',', ':'))}}};\n"

def escalera_nueva(dia, lista, desde, prohibidas):
    azar = random.Random(dia * 7 + 1)
    largos = [3, 4, 4, 3, 5, 4, 5]
    usadas, hechas = Counter(), set()
    for e in lista:
        p = e.split()
        usadas[p[0]] += 1
        usadas[p[-1]] += 1
        hechas.add(frozenset((p[0], p[-1])))
    # tampoco repite palabras de las escaleras de la semana alrededor
    for d in range(max(desde, dia - 7), min(desde + len(lista), dia + 8)):
        if d != dia:
            prohibidas = prohibidas | set(lista[d - desde].split())
    universo = set(SOL) - prohibidas
    # como en build_juegos.py: si no hay con el largo del día o con palabras poco usadas, se afloja de a poco
    for tope in range(3, 14):
        for quiero in dict.fromkeys((largos[(dia - desde) % 7], 4, 3, 5)):
            buenas = []
            for a in sorted(w for w in universo if usadas[w] <= tope):
                dist, previo = caminos(a, universo, quiero)
                for b in sorted(w for w, d in dist.items() if d == quiero):
                    if usadas[b] <= tope and frozenset((a, b)) not in hechas and sum(x != y for x, y in zip(a, b)) >= 2 \
                            and caminos(a, VAL, quiero)[0].get(b, quiero) >= quiero:   # sin atajo más corto
                        camino = [b]
                        while previo[camino[-1]]:
                            camino.append(previo[camino[-1]])
                        buenas.append(" ".join(camino[::-1]))
            if buenas:
                return azar.choice(buenas)
    raise SystemExit("sin escalera nueva")

def diccionario(dic, aff, freq):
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
    def salen(base):
        s = sorted(base)
        claves = {"".join(c) for n in range(3, 8) for c in combinations(s, n)}
        return sorted(w for k in claves for w in por_letras.get(k, []))
    return comunes, salen

SIETE_DESDE = 339

def siete_nuevo(dia, lista, comunes, salen, prohibidas):
    # el diccionario tiene que ser casi el mismo con el que se generó siete.js (cada día valida con su propia lista)
    # (las ediciones nuevas del diccionario difieren en pocas palabras, casi todas raras)
    d1 = t1 = d2 = t2 = 0
    for e in lista[:30]:
        ws, antes, comunes_antes = set(salen(e[0])), set(e[1].split()) | set(e[2].split()), set(e[1].split())
        d1, t1 = d1 + len(ws ^ antes), t1 + len(antes)
        d2, t2 = d2 + len({w for w in ws if w in comunes} ^ comunes_antes), t2 + len(comunes_antes)
    print("diferencia con siete.js: %.1f%% de todas, %.1f%% de las comunes" % (100 * d1 / t1, 100 * d2 / t2))
    assert d1 <= t1 * 0.06 and d2 <= t2 * 0.03, "otro diccionario: no coincide con siete.js"
    # build_juegos.py ya repite letras en otra vuelta; acá se evita lo que salga en el próximo año
    desde = SIETE_DESDE
    usadas = {"".join(sorted(e[0])) for i, e in enumerate(lista) if desde + i < dia + 365}
    bases = sorted(w for w, n in comunes.items() if len(w) == 7 and n >= 1500)
    azar = random.Random(dia)
    azar.shuffle(bases)
    for base in bases:
        if "".join(sorted(base)) in usadas:
            continue
        ws = salen(base)
        buenas = [w for w in ws if w in comunes]
        if prohibidas & set(ws) or not (25 <= len(buenas) <= 80 and len(ws) <= 450):   # ni muy pobre ni interminable
            continue
        letras = list(base)
        while "".join(letras) == base:
            azar.shuffle(letras)
        return ["".join(letras), " ".join(buenas), " ".join(w for w in ws if w not in comunes)]
    raise SystemExit("sin juego de letras nuevo")

if __name__ == "__main__":
    dia = int(sys.argv[1])
    prohibidas = {respuesta(d) for d in range(dia - 2, dia + 8)}
    nota = f"// El día {dia} se reemplazó con tools/reiniciar_dia.py al reiniciarlo."

    texto, desde, lista = leer_js("escaleras.js", "ESCALERAS")
    assert armar_js(texto, "ESCALERAS", desde, lista, "") == texto, "escaleras.js no se reescribe igual"
    vieja = lista[dia - desde]
    lista[dia - desde] = escalera_nueva(dia, lista, desde, prohibidas)
    print("escalera:", vieja, "→", lista[dia - desde])
    nuevo_esc = armar_js(texto, "ESCALERAS", desde, lista, nota)

    comunes, salen = diccionario(*sys.argv[2:5])
    texto7, desde7, lista7 = leer_js("siete.js", "SIETE")
    assert armar_js(texto7, "SIETE", desde7, lista7, "") == texto7, "siete.js no se reescribe igual"
    vieja7 = lista7[dia - desde7][0]
    lista7[dia - desde7] = siete_nuevo(dia, lista7, comunes, salen, prohibidas)
    print("siete:", vieja7, "→", lista7[dia - desde7][0], len(lista7[dia - desde7][1].split()), "comunes")
    nuevo_7 = armar_js(texto7, "SIETE", desde7, lista7, nota)

    (RAIZ / "escaleras.js").write_text(nuevo_esc, encoding="utf-8")
    (RAIZ / "siete.js").write_text(nuevo_7, encoding="utf-8")
    print("palabrita:", respuesta(dia), "| evitadas:", " ".join(sorted(prohibidas)))
