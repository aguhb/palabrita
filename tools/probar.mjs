// Pruebas sin dependencias: node tools/probar.mjs
// Revisan las reglas que no se ven a simple vista: qué acepta y qué esconde el servidor,
// los días reiniciados y el sorteo de acompañantes. No tocan la base real ni la red.
import { readFileSync } from "node:fs";
import { webcrypto } from "node:crypto";
import vm from "node:vm";

globalThis.crypto ??= webcrypto;
const RAIZ = new URL("../", import.meta.url);
const leer = (ruta) => readFileSync(new URL(ruta, RAIZ), "utf8");
let fallas = 0, pruebas = 0;
function ok(cond, que) {
  pruebas++;
  if (!cond) { fallas++; console.log("FALLA:", que); }
}

// ---------- Servidor, con una base D1 de mentira ----------
const codigo = leer("servidor/worker.js");
const worker = (await import("data:text/javascript;base64," + Buffer.from(codigo).toString("base64"))).default;
const PEPPER = "prueba";
const sha = async (t) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t))),
  (b) => b.toString(16).padStart(2, "0")).join("");
const PASES = { ["a".repeat(64)]: "Ana", ["b".repeat(64)]: "Beto" };
const huellas = {};
for (const [pase, nombre] of Object.entries(PASES)) huellas[await sha([PEPPER, "pase", pase].join("|"))] = nombre;

const tablas = { partidas: [], retos: [], jugadores: [{ nombre: "Ana", nuevo: 0, invitado: 0 }, { nombre: "Beto", nuevo: 0, invitado: 0 }] };
const DB = {
  prepare(sql) {
    return { bind: (...a) => consulta(sql, a), ...consulta(sql, []) };
  }
};
function consulta(sql, a) {
  return {
    async run() {
      const t = /INTO (\w+)/.exec(sql)[1], fila = t === "partidas"
        ? { dia: a[0], nombre: a[1], intentos: a[2], gano: a[3], grilla: a[4] }
        : { juego: a[0], dia: a[1], nombre: a[2], puntos: a[3], detalle: a[4] };
      const igual = (f) => f.dia === fila.dia && f.nombre === fila.nombre && f.juego === fila.juego;
      if (!tablas[t].some(igual)) tablas[t].push(fila); // INSERT OR IGNORE
      return { meta: { changes: 1 } };
    },
    async first() { return sql.includes("FROM pases") && huellas[a[0]] ? { nombre: huellas[a[0]] } : null; },
    async all() { return { results: tablas[/FROM (\w+)/.exec(sql)[1]] }; }
  };
}
const env = { DB, PEPPER };
const hoy = Math.floor((Date.now() - Date.UTC(2026, 0, 1, 3)) / 86400000) + 1;
async function pedir(pase, p) {
  const r = await worker.fetch(new Request("https://x/", { method: "POST", body: JSON.stringify({ pase, ...p }) }), env);
  return r.json();
}
const ANA = "a".repeat(64), BETO = "b".repeat(64);

ok((await pedir("x", { accion: "centro" })).error === "pase", "sin pase no entra");
ok((await pedir(ANA, { accion: "guardar", dia: hoy + 1, grilla: "ccccc" })).error === "datos", "no acepta días futuros");
ok((await pedir(ANA, { accion: "guardar", dia: hoy, grilla: "ccccc,aaaaa" })).error === "datos", "no acepta una grilla imposible");
ok((await pedir(ANA, { accion: "reto", juego: "escalera", dia: hoy, puntos: 999, detalle: "" })).error === "datos", "respeta el tope de puntos");
ok((await pedir(ANA, { accion: "reto", juego: "otro", dia: hoy, puntos: 1, detalle: "" })).error === "datos", "solo juegos conocidos");
ok((await pedir(ANA, { accion: "guardar", dia: 339, grilla: "ccccc" })).error === "datos" || hoy - 7 > 339,
  "el día reiniciado rechaza lo de la vuelta vieja");
ok((await pedir(ANA, { accion: "guardar", dia: hoy, grilla: "apaca,ccccc", r: hoy === 339 ? 1 : 0 })).ok, "guarda una partida válida");
ok((await pedir(ANA, { accion: "reto", juego: "cubos", dia: hoy, puntos: 40, detalle: "5,7,T120", r: hoy === 339 ? 1 : 0 })).ok, "guarda un reto válido");
tablas.retos.push({ juego: "siete", dia: hoy - 3, nombre: "Ana", puntos: 30, detalle: "ALMA,RAMO" },
  { juego: "cubos", dia: hoy - 3, nombre: "Beto", puntos: 50, detalle: "5,7,9,T221" });
tablas.partidas.push({ dia: hoy - 3, nombre: "Beto", intentos: 4, gano: 1, grilla: "aaaaa,apaaa,ccaac,ccccc" });

const deBeto = await pedir(BETO, { accion: "centro" });
const hoyAna = deBeto.retos.find((f) => f.dia === hoy && f.nombre === "Ana");
ok(hoyAna.puntos === null && hoyAna.detalle === null, "esconde lo de hoy de otros hasta que juegues");
ok(deBeto.partidas.find((f) => f.dia === hoy && f.nombre === "Ana").intentos === null, "esconde la Palabrita de hoy de otros");
ok(deBeto.retos.find((f) => f.juego === "siete" && f.dia === hoy - 3).detalle === "", "no manda el detalle de días pasados");
ok(deBeto.retos.find((f) => f.juego === "cubos" && f.dia === hoy - 3).detalle === "T221", "de Cubitos pasados manda solo el tiempo");
ok(deBeto.partidas.find((f) => f.dia === hoy - 3).grilla === null, "no manda grillas de días pasados");
const deAna = await pedir(ANA, { accion: "centro" });
ok(deAna.retos.find((f) => f.dia === hoy && f.nombre === "Ana").detalle === "5,7,T120", "lo propio de hoy viaja completo");

// ---------- Celular: días reiniciados y sorteo de acompañantes ----------
const almacen = {};
const ctx = {
  window: {}, location: { search: "" }, console,
  localStorage: { getItem: (k) => almacen[k] ?? null, setItem: (k, v) => { almacen[k] = String(v); }, removeItem: (k) => { delete almacen[k]; } },
  sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  document: {}
};
vm.runInNewContext(leer("marcador.js") + leer("bichos.js") + leer("polilla.js") + ";this.M=Marcador;this.P=Polilla;this.B=BICHOS;", ctx);
const { M, P, B } = ctx;
ok(M.dia === hoy, "el celular calcula el mismo día que el servidor");
ok(M.vuelta(339) === 1 && M.vuelta(340) === 0, "tabla de reinicios");
ok(!M.vigente({ dia: 339 }) && M.vigente({ dia: 339, r: 1 }) && M.vigente({ dia: 340 }), "lo guardado antes de un reinicio no vale");
const reinicioServidor = /const REINICIOS = (\{[^}]*\})/.exec(codigo)[1].replace(/\s/g, "");
const reinicioCelular = /var REINICIOS = (\{[^}]*\})/.exec(leer("marcador.js"))[1].replace(/\s/g, "").replace(/(\d+):/g, "$1:");
ok(reinicioServidor === reinicioCelular, "REINICIOS igual en el celular y en el servidor");

const nombres = ["Gabi", "Agus", "Mati", "Paloma", "práctica"].concat(Array.from({ length: 300 }, (_, i) => "n" + i));
let seguidos = 0, incompletos = 0, polillaEl339 = 0, leonAntes = 0;
for (const n of nombres) {
  for (let d = 340; d < 340 + 360; d++) if (P.sorteo(n, d) === P.sorteo(n, d - 1)) seguidos++;
  for (let k = 0; k < 90; k++) {
    if (new Set([0, 1, 2, 3, 4].map((i) => P.sorteo(n, 343 + 5 * k + i))).size !== 5) incompletos++;
  }
  for (let d = 339; d < 343; d++) if (P.sorteo(n, d) === "leon") leonAntes++;
  if (P.sorteo(n, 339) === "polilla") polillaEl339++;
}
ok(seguidos === 0, "nunca el mismo acompañante dos días seguidos");
ok(incompletos === 0, "desde el 9/12 salen los cinco cada cinco días");
ok(leonAntes === 0, "el León no sale antes del 9/12/2026");
// lo ya sorteado hasta el 8/12 (copiado del juego publicado antes de sumar al León) no cambia
const antes = ["sapo polilla sapo pulpo", "sapo gato pulpo sapo", "pulpo sapo gato polilla", "sapo gato polilla pulpo", "gato pulpo gato polilla"];
ok(["Gabi", "Agus", "Mati", "Paloma", "práctica"].every((n, i) => [339, 340, 341, 342].map((d) => P.sorteo(n, d)).join(" ") === antes[i]), "hasta el 8/12 el sorteo es el de siempre");
ok(polillaEl339 === 0, "el 5/12/2026 no sale la polilla");
for (const [quien, b] of Object.entries(B)) {
  for (const [cat, lista] of Object.entries(b.frases)) {
    ok(Array.isArray(lista) && lista.length > 0, `${quien}: ${cat} tiene frases`);
    ok(lista.every((f) => typeof f === "string" && f.length < 140 && !/[<>]/.test(f)), `${quien}: ${cat} sin marcas raras`);
  }
}

// ---------- Marcador: quién gana cada día ----------
// El mismo cálculo arma "Días ganados" y la tabla de hoy: si cambia, estas pruebas lo frenan.
const { duelo, ganados, mejorDeFila } = M.calculo;
const f = (juego, dia, nombre, valor) => ({ juego, dia, nombre, valor });
const nombresDuelo = (d) => d && JSON.stringify([d.mejores, d.ganador]);
ok(duelo([f("siete", 1, "Ana", -40)]) === null, "duelo: con uno solo no hay duelo");
ok(nombresDuelo(duelo([f("siete", 1, "Ana", -40), f("siete", 1, "Beto", -52)])) === '[["Beto"],"Beto"]', "duelo: gana el único mejor");
ok(nombresDuelo(duelo([f("siete", 1, "Ana", -52), f("siete", 1, "Beto", -52), f("siete", 1, "Caro", -10)])) === '[["Ana","Beto"],null]',
  "duelo: empate arriba, el punto no es para nadie");
ok(nombresDuelo(duelo([f("escalera", 1, "Ana", 999), f("escalera", 1, "Beto", 999)])) === "[[],null]", "duelo: si nadie llegó en Escalera, nadie gana");
ok(nombresDuelo(duelo([f("escalera", 1, "Ana", 999), f("escalera", 1, "Beto", 6)])) === '[["Beto"],"Beto"]', "duelo: llegar le gana a no llegar");
const jug = ["Ana", "Beto", "Caro"], hoyM = M.dia;
const historia = [
  f("siete", hoyM, "Ana", -50), f("siete", hoyM, "Beto", -40), f("siete", hoyM, "Caro", null),   // Caro oculta
  f("escalera", hoyM, "Ana", 5), f("escalera", hoyM, "Beto", 5),                                // empate
  f("memoria", hoyM, "Beto", -9),                                                                 // sin rival
  f("siete", hoyM - 40, "Beto", -60), f("siete", hoyM - 40, "Ana", -30)                           // otro mes
];
const ganadosEn = (c) => JSON.stringify(ganados(historia, jug, hoyM, c));
ok(ganadosEn("hoy") === '{"Ana":1,"Beto":0,"Caro":0}', "días ganados de hoy: solo hoy, sin ocultos, empates ni partidas sin rival");
ok(ganadosEn("todo") === '{"Ana":1,"Beto":1,"Caro":0}', "días ganados históricos");
ok(ganados(historia, jug, hoyM, "mes").Beto === 0, "días ganados del mes: no cuenta otro mes");
const filasM = M.normalizar({ hoy: hoyM, partidas: [
  { dia: hoyM, nombre: "Ana", intentos: 6, gano: false }, { dia: hoyM, nombre: "Beto", intentos: 6, gano: true }],
  retos: [{ juego: "cubos", dia: hoyM, nombre: "Ana", puntos: 90, detalle: "1,2,T300" }, { juego: "cubos", dia: hoyM, nombre: "Beto", puntos: 90, detalle: "1,2,T250" },
    { juego: "escalera", dia: hoyM, nombre: "Caro", puntos: 0, detalle: "" }, { juego: "siete", dia: hoyM, nombre: "Ana", puntos: null, detalle: null }] });
const de = (j, n) => filasM.find((x) => x.juego === j && x.nombre === n);
ok(de("palabrita", "Ana").valor === 7 && de("palabrita", "Beto").valor === 6 && de("palabrita", "Ana").corto === "X/6",
  "Palabrita: no adivinar cuenta 7, peor que adivinar en 6");
ok(de("cubos", "Beto").valor < de("cubos", "Ana").valor && de("cubos", "Beto").sub === "25,0 s", "Cubitos: a igual puntaje gana quien tardó menos");
ok(de("escalera", "Caro").valor === 999 && de("escalera", "Caro").corto === "no llegó", "Escalera: no llegar vale 999");
ok(de("siete", "Ana").valor === null && de("siete", "Ana").corto === null, "lo oculto no muestra nada");
ok(JSON.stringify(mejorDeFila({ Ana: -3, Beto: -1, Caro: null })) === '{"Ana":"mejor"}' &&
  JSON.stringify(mejorDeFila({ Ana: -3, Beto: -3 })) === '{"Ana":"empate","Beto":"empate"}', "estadísticas: se destaca el mejor, o los empatados");

// ---------- Contenido de cada día: lo que el juego le dice al jugador tiene que ser cierto ----------
// Lo que se anuncia ("se podía en 4", "se te escaparon") se comprueba con las mismas palabras
// que acepta el juego. El 340 (6/12/2026) se jugó con un atajo (BARCA MARCA MARTA TARTA, 3
// pasos, se anunciaban 4); desde el 341 no tiene que haber ninguno.
const datos = {};
vm.runInNewContext(leer("words.js") + leer("escaleras.js") + leer("siete.js") +
  ";this.V=VALIDAS;this.E=ESCALERAS;this.S=SIETE;", datos);
const VAL = new Set(datos.V), ABC = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";
function distancia(a, b, tope) {
  let borde = [a], vistas = new Set(borde);
  for (let d = 1; d <= tope; d++) {
    const otro = [];
    for (const w of borde) for (let i = 0; i < w.length; i++) for (const c of ABC) {
      const x = w.slice(0, i) + c + w.slice(i + 1);
      if (x === b) return d;
      if (VAL.has(x) && !vistas.has(x)) { vistas.add(x); otro.push(x); }
    }
    borde = otro;
  }
  return Infinity;
}
const unaLetra = (a, b) => a.length === b.length && [...a].filter((x, i) => x !== b[i]).length === 1;
let atajos = [], escalonesMalos = 0;
datos.E.lista.forEach((e, n) => {
  const dia = datos.E.desde + n, c = e.split(" ");
  if (!c.every((w, i) => VAL.has(w) && (i === 0 || unaLetra(c[i - 1], w)))) escalonesMalos++;
  if (dia >= 341 && distancia(c[0], c.at(-1), c.length - 1) < c.length - 1) atajos.push(dia);
});
ok(escalonesMalos === 0, "cada escalera anunciada es un camino válido");
ok(atajos.length === 0, `escalera sin atajos más cortos que el anunciado (días ${atajos.slice(0, 5).join(", ")}…)`);
const cuenta = (w) => [...w].reduce((m, l) => (m[l] = (m[l] || 0) + 1, m), {});
const sale = (w, base) => Object.entries(cuenta(w)).every(([l, k]) => (cuenta(base)[l] || 0) >= k);
ok(datos.S.lista.every(([base, comunes, otras]) => (comunes + " " + otras).trim().split(" ").every((w) => sale(w, base))),
  "siete letras: cada palabra aceptada se arma con las fichas");
// las listas a mano (tools/siete_fuera.txt y tools/siete_no_comunes.txt) rigen desde el 7/12/2026
const listaAMano = (f) => new Set(leer(f).split("\n").flatMap((l) => l.split("#")[0].trim().split(/\s+/)).filter(Boolean));
const FUERA = listaAMano("tools/siete_fuera.txt"), NO_COMUNES = listaAMano("tools/siete_no_comunes.txt");
const futuros = datos.S.lista.slice(341 - datos.S.desde);
ok(FUERA.has("ART") && NO_COMUNES.has("DATE"), "siete letras: se leen las listas a mano");
ok(futuros.every(([, c, o]) => !(c + " " + o).split(" ").some((w) => FUERA.has(w))), "siete letras: desde el 341 no acepta abreviaturas ni palabras de afuera");
ok(futuros.every(([, c]) => !c.split(" ").some((w) => NO_COMUNES.has(w))), "siete letras: desde el 341 no sugiere las no comunes");
const sinTilde = (w) => w.toUpperCase().replace(/[ÁÉÍÓÚÜ]/g, (l) => "AEIOUU"["ÁÉÍÓÚÜ".indexOf(l)]); // la Ñ queda, como en tools/build_words.py
const TAMBIEN = new Set([...listaAMano("tools/siete_tambien.txt")].map(sinTilde));
ok(TAMBIEN.has("TENIA") && TAMBIEN.has("USTED"), "siete letras: se lee la lista de las que también valen");
ok(futuros.every(([b, c, o]) => { const s = new Set((c + " " + o).split(" ")); return [...TAMBIEN].every((w) => FUERA.has(w) || !sale(w, b) || s.has(w)); }),
  "siete letras: desde el 341 acepta las de excluir.txt que valen (TENÍA, USTED…) si se arman");
ok(futuros.every(([, c, o]) => (c + " " + o).split(" ").length <= 450), "siete letras: ningún tablero pasa de 450 palabras");

// ---------- Siete letras desde el 7/12/2026: el panal ----------
// Siete letras distintas, la del centro (la primera) en todas las palabras, 4 letras o más.
// Lo que el juego anuncia (luz plena, "se te escaparon", niveles) tiene que ser cierto.
const pan = {};
vm.runInNewContext(leer("words.js") + leer("panal.js") + leer("juegos/panal.js").split("// ---------- El juego ----------")[0] +
  ";this.SOL=SOLUCIONES;this.P=PANAL;this.R=PanalReglas;", pan);
const { P: PANAL, R: PR } = pan;
const tablerosPanal = PANAL.lista.concat(PANAL.practica);
const palabrasDe = ([, c, o]) => (c + " " + o).trim().split(" ");
const conjunto = (t) => [...t[0]].sort().join("");
ok(PANAL.desde === 341 && PR.DESDE === 341 && /if\(Centro\.dia >= 341\) return;/.test(leer("juegos/siete.js")),
  "panal: arranca el 7/12 y el juego viejo se corre solo hasta el 6/12");
ok(PANAL.lista.length >= 700 && PANAL.practica.length >= 100, `panal: ${PANAL.lista.length} días y ${PANAL.practica.length} de práctica`);
ok(tablerosPanal.every((t) => /^[A-ZÑ]{7}$/.test(t[0]) && new Set(t[0]).size === 7), "panal: siete letras distintas en cada tablero");
ok(tablerosPanal.every((t) => { const ws = palabrasDe(t); return new Set(ws).size === ws.length && ws.every((w) => w.length >= 4 && w.includes(t[0][0]) && [...w].every((l) => t[0].includes(l))); }),
  "panal: cada palabra aceptada tiene 4 letras o más, usa solo las del panal y lleva la del centro");
ok(tablerosPanal.every((t) => t[1].split(" ").some(PR.plena)), "panal: todos los días hay una luz plena entre las comunes");
ok(tablerosPanal.every((t) => { const c = t[1].split(" ").length; return c >= 20 && c <= 50 && palabrasDe(t).length <= 220; }), "panal: entre 20 y 50 comunes y no más de 220 aceptadas");
const topeSiete = Number(/siete:\s*(\d+)/.exec(/const TOPES = \{[^}]*\}/.exec(codigo)[0])[1]);
ok(tablerosPanal.every((t) => PR.suma(palabrasDe(t)) <= topeSiete), `panal: ni encontrando todo se pasa del tope del servidor (${topeSiete})`);
const diasPanal = new Set(PANAL.lista.map(conjunto));
ok(PANAL.practica.every((t) => !diasPanal.has(conjunto(t))), "panal: la práctica nunca adelanta las letras de un día de juego");
ok(!tablerosPanal.some((t) => conjunto(t) === "AGINOTU"), "panal: el tablero de la vista previa no sale nunca");
const ultimoUso = {};
let repetidoPronto = 0;
PANAL.lista.forEach((t, n) => { const k = conjunto(t), dia = PANAL.desde + n; if (dia - (ultimoUso[k] ?? -1e6) <= 365) repetidoPronto++; ultimoUso[k] = dia; });
ok(repetidoPronto === 0, "panal: las mismas siete letras no vuelven antes de un año");
const respuestaPalabrita = (d) => pan.SOL[{ 338: 641, 339: 695 }[d] ?? (d - 1) % pan.SOL.length];
ok(PANAL.lista.every((t, n) => { const dia = PANAL.desde + n, ws = new Set(palabrasDe(t)); for (let x = dia - 2; x <= dia + 7; x++) if (ws.has(respuestaPalabrita(x))) return false; return true; }),
  "panal: no acepta respuestas de Palabrita de esos días");
ok(tablerosPanal.every((t) => !palabrasDe(t).some((w) => FUERA.has(w)) && !t[1].split(" ").some((w) => NO_COMUNES.has(w))),
  "panal: sin abreviaturas ni palabras de otros idiomas, y sin sugerir las no comunes");
ok(FUERA.has("TELL") && FUERA.has("MISS") && FUERA.has("SHOW"), "panal: TELL, MISS y SHOW no son castellano");
// Siete letras acepta todo el castellano del diccionario: las malas palabras y lo que tools/excluir.txt saca de Palabrita
const siempreValen = ["USTED", "DONDE", "EXTRA", "AEREO", "JULIO", "CERDO", "JODER", "PUTA", "CULO", "COÑO"];
ok(tablerosPanal.every((t) => { const ws = new Set(palabrasDe(t)); return siempreValen.every((w) => !w.includes(t[0][0]) || ![...w].every((l) => t[0].includes(l)) || ws.has(w)); }) &&
  siempreValen.every((w) => tablerosPanal.some((t) => palabrasDe(t).includes(w)) || !tablerosPanal.some((t) => w.includes(t[0][0]) && [...w].every((l) => t[0].includes(l)))),
  "panal: valen las malas palabras y las que Palabrita no usa (USTED, EXTRA, JODER…)");
ok(PR.puntos("GATO") === 1 && PR.puntos("GITANO") === 6 && PR.puntos("ANTIGUO") === 14 && PR.plena("ANTIGUO") && !PR.plena("AGUANTO"),
  "panal: puntos (4 letras 1, 5 o más 1 por letra, luz plena +7)");
const nivelesMuestra = PR.niveles(["GATO", "GITANO", "ANTIGUO"]); // 21 puntos
ok(nivelesMuestra.map((n) => n.desde).join() === "0,1,3,6,11,15,21" && nivelesMuestra[6].nombre === "Polilla de oro", "panal: niveles sobre los puntos de las comunes");
ok(PR.nivel(0, nivelesMuestra) === 0 && PR.nivel(6, nivelesMuestra) === 3 && PR.nivel(21, nivelesMuestra) === 6 && PR.nivel(99, nivelesMuestra) === 6, "panal: el nivel según los puntos");
const valMuestra = new Set(["GATO", "GITANO"]), letrasMuestra = "GAINOTU".split("");
ok(PR.revisar("GAT", letrasMuestra, valMuestra, []) === "corta" && PR.revisar("GXTO", letrasMuestra, valMuestra, []) === "letras" &&
  PR.revisar("TOTO", letrasMuestra, valMuestra, []) === "centro" && PR.revisar("GATO", letrasMuestra, valMuestra, ["GATO"]) === "repetida" &&
  PR.revisar("GOTA", letrasMuestra, valMuestra, []) === "no" && PR.revisar("GATO", letrasMuestra, valMuestra, []) === null,
  "panal: por qué no vale una palabra");
ok(PR.delDia(PANAL, 341, false) === PANAL.lista[0] && PANAL.practica.includes(PR.delDia(PANAL, 341, true, () => 0.5)), "panal: tablero del día y de práctica");

// ---------- Cubitos: el puntaje premia contar bien ----------
// Desde el 7/12/2026 (día 341): pilas de tamaño impredecible, rapidez que pesa menos que acertar
// y más tolerancia en las pilas grandes. Hasta el 6/12 rige lo de antes, sin tocar.
const cub = {};
vm.runInNewContext(leer("juegos/cubos.js").split("// ---------- El juego ----------")[0] + ";this.CR=CubosReglas;", cub);
const VIEJAS = cub.CR.de(340), NUEVAS = cub.CR.de(341);
ok(VIEJAS !== NUEVAS && cub.CR.de(cub.CR.DESDE - 1) === VIEJAS, "cubitos: las reglas nuevas empiezan el día 341");
ok(VIEJAS.puntos(10, 10, 1) === 20 && VIEJAS.puntos(9, 10, 1) === 10 && VIEJAS.puntos(10, 10, 6) === 10 &&
  VIEJAS.puntos(8, 10, 1) === 2 && VIEJAS.total(5, 0) === 4 && VIEJAS.total(5, 0.99) === 6, "cubitos: hasta el 340, el puntaje de antes");
const SEGS = Array.from({ length: 121 }, (_, i) => i / 10);
let ordenMalo = 0, barraMala = 0;
for (let real = 3; real <= 34; real++) for (const s of SEGS) for (const t of SEGS) {
  const p = (d, seg) => NUEVAS.puntos(real + d, real, seg);
  if (!(p(0, s) > p(1, t) && p(1, s) > p(2, t) && p(2, s) >= p(3, t) && p(-1, s) === p(1, s))) ordenMalo++;
}
for (const s of SEGS) if ((NUEVAS.barra(s) === 0) !== (NUEVAS.extra(s) === 0)) barraMala++;
ok(ordenMalo === 0, "cubitos: acertar siempre vale más que errar por 1, aunque sea más lento; y así para abajo");
ok(barraMala === 0, "cubitos: la barra se vacía justo cuando el extra llega a 0");
ok(NUEVAS.puntos(20, 20, 0) * cub.CR.RONDAS.length <= 300, "cubitos: el máximo entra en el tope del servidor");
// contestar sin mirar el número de cada ronda, rápido: antes daba casi lo mismo que contar
const sinMirar = (R) => cub.CR.RONDAS.reduce((s, r) => {
  let suma = 0;
  for (let k = 0; k < 1000; k++) suma += R.puntos(r[3], R.total(r[3], (k + 0.5) / 1000), 1.5);
  return s + suma / 1000;
}, 0);
ok(sinMirar(VIEJAS) > 90 && sinMirar(NUEVAS) < 60, `cubitos: adivinar sin mirar ya no conviene (antes ${Math.round(sinMirar(VIEJAS))}, ahora ${Math.round(sinMirar(NUEVAS))})`);

console.log(fallas ? `${fallas} de ${pruebas} pruebas fallaron` : `${pruebas} pruebas, todas bien`);
process.exit(fallas ? 1 : 0);
