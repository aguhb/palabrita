// Marcador de Palabrita: Cloudflare Worker con base D1 (binding DB) y secreto PEPPER.
const PASE_MS = 90 * 86400000;
const CABECERAS = {
  "Content-Type": "application/json; charset=utf-8",
  "Access-Control-Allow-Origin": "https://aguhb.github.io", // solo el juego puede usarlo desde un navegador
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff"
};
const MAX_CUERPO = 2000; // ningún pedido legítimo pesa más
const responder = (datos) => new Response(JSON.stringify(datos), { headers: CABECERAS });
const diaActual = () => Math.floor((Date.now() - Date.UTC(2026, 0, 1, 3)) / 86400000) + 1;
// Días reiniciados: día -> vuelta (la misma tabla que REINICIOS en marcador.js). Un resultado de una
// vuelta anterior, que puede mandar un celular con el juego viejo, no se acepta.
const REINICIOS = { 339: 1 };
const vigente = (dia, r) => (Number(r) || 0) === (REINICIOS[dia] || 0);

async function sha256(texto) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
  return Array.from(new Uint8Array(h), (b) => b.toString(16).padStart(2, "0")).join("");
}
const huella = (env, ...partes) => sha256([env.PEPPER, ...partes].join("|"));

// PIN de 6 números, sin repetidos ni escaleras
const pinAceptable = (pin) => /^\d{6}$/.test(pin) && !/^(\d)\1{5}$/.test(pin) &&
  !"01234567890".includes(pin) && !"09876543210".includes(pin);

// Cuenta el intento antes de comparar. Cada 5 seguidos bloquea: 15 min, 1 h, 4 h, 16 h y 24 h.
// Todo en una sola consulta, así no se esquiva con pedidos en paralelo.
async function permitirIntento(env, clave) {
  const fila = await env.DB.prepare(
    "INSERT INTO fallos (nombre, n, hasta) VALUES (?1, 1, 0) ON CONFLICT(nombre) DO UPDATE SET " +
    "n = n + 1, hasta = CASE WHEN (n + 1) % 5 = 0 " +
    "THEN ?2 + MIN(900000 * (1 << (2 * (MIN((n + 1) / 5, 5) - 1))), 86400000) ELSE hasta END " +
    "WHERE hasta <= ?2 RETURNING n")
    .bind(clave, Date.now()).first();
  return fila !== null;
}

async function duenioDelPase(env, pase) {
  if (typeof pase !== "string" || pase.length !== 64) return null;
  const h = await huella(env, "pase", pase);
  const fila = await env.DB.prepare("SELECT nombre FROM pases WHERE huella = ? AND vence > ?")
    .bind(h, Date.now()).first();
  return fila ? { nombre: fila.nombre, huella: h } : null;
}

// Entrar: se verifica el PIN (o la invitación) y se entrega un pase. El PIN no se guarda en el celular.
async function entrar(env, p) {
  const j = await env.DB.prepare("SELECT * FROM jugadores WHERE nombre = ?").bind(String(p.nombre)).first();
  if (!j) return { ok: false, error: "pin" };
  // un celular que ya entró antes tiene su propio contador: nadie desde afuera lo puede bloquear
  const previo = await duenioDelPase(env, p.previo);
  const clave = previo && previo.nombre === j.nombre ? j.nombre + "#" + previo.huella : j.nombre;
  if (!(await permitirIntento(env, clave))) return { ok: false, error: "bloqueado" };
  const nuevo = String(p.nuevo || "");

  if (!j.pin_hash) {
    const codigo = String(p.codigo || "").trim().toUpperCase();
    // sin invitación cargada, el primero que entra crea el PIN
    if (j.invitacion && (await sha256(j.nombre + "|" + codigo)) !== j.invitacion) {
      return { ok: false, error: "codigo" };
    }
    if (!pinAceptable(nuevo)) return { ok: false, error: "debil" };
    const r = await env.DB.prepare(
      "UPDATE jugadores SET pin_hash = ?, version = 1, invitacion = NULL WHERE nombre = ? AND pin_hash IS NULL")
      .bind(await huella(env, j.nombre, nuevo), j.nombre).run();
    if (r.meta.changes !== 1) return { ok: false, error: "pin" };
  } else {
    if ((await huella(env, j.nombre, String(p.pin))) !== j.pin_hash) return { ok: false, error: "pin" };
    if (j.version < 1) { // PIN viejo de 4 números: hay que elegir uno de 6
      await env.DB.prepare("DELETE FROM fallos WHERE nombre = ?").bind(clave).run();
      if (!nuevo) return { ok: false, error: "actualizar" };
      if (!pinAceptable(nuevo)) return { ok: false, error: "debil" };
      await env.DB.prepare("UPDATE jugadores SET pin_hash = ?, version = 1 WHERE nombre = ?")
        .bind(await huella(env, j.nombre, nuevo), j.nombre).run();
    }
  }

  const pase = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, "0")).join("");
  const sentencias = [
    env.DB.prepare("DELETE FROM fallos WHERE nombre = ?").bind(clave),
    env.DB.prepare("DELETE FROM pases WHERE vence <= ?").bind(Date.now()),
    env.DB.prepare("INSERT INTO pases VALUES (?, ?, ?)")
      .bind(await huella(env, "pase", pase), j.nombre, Date.now() + PASE_MS)
  ];
  if (previo && previo.nombre === j.nombre) {
    sentencias.push(env.DB.prepare("DELETE FROM pases WHERE huella = ?").bind(previo.huella));
  }
  await env.DB.batch(sentencias);
  return { ok: true, pase };
}

async function guardar(env, p) {
  const dia = Number(p.dia), hoy = diaActual();
  const intentos = String(p.grilla).split(",");
  const gano = intentos[intentos.length - 1] === "ccccc";
  const valida = Number.isInteger(dia) && dia <= hoy && dia >= hoy - 7 &&
    intentos.length <= 6 && intentos.every((f) => /^[cpa]{5}$/.test(f)) &&
    intentos.indexOf("ccccc") === (gano ? intentos.length - 1 : -1) &&
    (gano || intentos.length === 6) && vigente(dia, p.r);
  if (!valida) return { ok: false, error: "datos" };
  // vale el primer resultado de cada día
  await env.DB.prepare("INSERT OR IGNORE INTO partidas VALUES (?, ?, ?, ?, ?, ?)")
    .bind(dia, p.nombre, intentos.length, gano ? 1 : 0, intentos.join(","), new Date().toISOString()).run();
  return { ok: true };
}

// Los demás juegos de La Polillera van en su propia tabla; Palabrita sigue en "partidas".
const TOPES = { escalera: 60, siete: 3000, memoria: 100, cubos: 300 };

async function reto(env, p) {
  const dia = Number(p.dia), hoy = diaActual(), puntos = p.puntos;
  const detalle = String(p.detalle || "");
  const valido = Object.prototype.hasOwnProperty.call(TOPES, p.juego) &&
    Number.isInteger(dia) && dia <= hoy && dia >= hoy - 7 &&
    Number.isInteger(puntos) && puntos >= 0 && puntos <= TOPES[p.juego] &&
    /^[A-ZÑ0-9,]{0,1200}$/.test(detalle) && vigente(dia, p.r);
  if (!valido) return { ok: false, error: "datos" };
  await env.DB.prepare("INSERT OR IGNORE INTO retos VALUES (?, ?, ?, ?, ?, ?)")
    .bind(p.juego, dia, p.nombre, puntos, detalle, new Date().toISOString()).run();
  return { ok: true };
}

// De los días pasados el juego solo usa el puntaje (y, en Cubitos, el tiempo que desempata):
// el detalle completo viaja solo el día de hoy, así la respuesta no crece con el historial.
// En la base no se toca nada.
function detalleDe(f, hoy) {
  if (f.dia === hoy) return f.detalle;
  const tiempo = f.juego === "cubos" && /T\d+$/.exec(f.detalle);
  return tiempo ? tiempo[0] : "";
}

async function centro(env, quien) {
  const base = await marcador(env, quien);
  const todas = (await env.DB.prepare("SELECT * FROM retos ORDER BY dia").all()).results;
  const jugados = new Set(todas.filter((f) => f.dia === base.hoy && f.nombre === quien).map((f) => f.juego));
  base.retos = todas.map((f) => {
    const oculta = f.dia === base.hoy && f.nombre !== quien && !jugados.has(f.juego);
    return {
      juego: f.juego, dia: f.dia, nombre: f.nombre,
      puntos: oculta ? null : f.puntos,
      detalle: oculta ? null : detalleDe(f, base.hoy)
    };
  });
  return base;
}

async function listaJugadores(env) {
  const r = await env.DB.prepare(
    "SELECT nombre, pin_hash IS NULL AS nuevo, invitacion IS NOT NULL AS invitado FROM jugadores ORDER BY rowid").all();
  return r.results;
}

async function marcador(env, quien) {
  const hoy = diaActual();
  const todas = (await env.DB.prepare("SELECT * FROM partidas ORDER BY dia").all()).results;
  const yaJugo = todas.some((f) => f.dia === hoy && f.nombre === quien);
  return {
    ok: true,
    hoy,
    jugadores: (await listaJugadores(env)).map((j) => j.nombre),
    partidas: todas.map((f) => {
      const oculta = f.dia === hoy && f.nombre !== quien && !yaJugo;
      return {
        dia: f.dia, nombre: f.nombre,
        intentos: oculta ? null : f.intentos,
        gano: oculta ? null : f.gano === 1,
        grilla: oculta || f.dia !== hoy ? null : f.grilla // la grilla solo se muestra la de hoy
      };
    })
  };
}

export default {
  async fetch(request, env) {
    try {
      if (request.method === "OPTIONS") return new Response(null, { headers: CABECERAS });
      if (request.method === "GET") {
        const lista = await listaJugadores(env);
        return responder({
          ok: true,
          jugadores: lista.map((j) => j.nombre),
          sinPin: lista.filter((j) => j.nuevo).map((j) => j.nombre),
          conCodigo: lista.filter((j) => j.nuevo && j.invitado).map((j) => j.nombre)
        });
      }
      const texto = await request.text();
      if (texto.length > MAX_CUERPO) return responder({ ok: false, error: "datos" });
      let p;
      try { p = JSON.parse(texto); } catch { p = null; } // un pedido mal armado no es un error del servidor
      if (!p || typeof p !== "object") return responder({ ok: false, error: "datos" });
      if (p.accion === "entrar") return responder(await entrar(env, p));
      const quien = await duenioDelPase(env, p.pase);
      if (!quien) return responder({ ok: false, error: "pase" });
      if (p.accion === "guardar") return responder(await guardar(env, { ...p, nombre: quien.nombre }));
      if (p.accion === "marcador") return responder(await marcador(env, quien.nombre));
      if (p.accion === "reto") return responder(await reto(env, { ...p, nombre: quien.nombre }));
      if (p.accion === "centro") return responder(await centro(env, quien.nombre));
      return responder({ ok: false, error: "accion" });
    } catch (e) {
      console.error(e);
      return responder({ ok: false, error: "servidor" });
    }
  }
};
