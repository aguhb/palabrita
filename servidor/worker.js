// Marcador del Wordle: Cloudflare Worker con base D1 (binding DB) y secreto PEPPER.
const MAX_FALLOS = 5, BLOQUEO_MS = 15 * 60 * 1000;
const CABECERAS = {
  "Content-Type": "application/json; charset=utf-8",
  "Access-Control-Allow-Origin": "*",
  "Cache-Control": "no-store"
};
const responder = (datos) => new Response(JSON.stringify(datos), { headers: CABECERAS });
const diaActual = () => Math.floor((Date.now() - Date.UTC(2026, 0, 1, 3)) / 86400000) + 1;

async function huella(env, nombre, pin) {
  const bytes = new TextEncoder().encode(env.PEPPER + "|" + nombre + "|" + pin);
  const h = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(h), (b) => b.toString(16).padStart(2, "0")).join("");
}

// Devuelve null si el PIN es correcto. Quien no tiene PIN lo crea al entrar por primera vez.
async function verificar(env, p) {
  const jugador = await env.DB.prepare("SELECT nombre, pin_hash FROM jugadores WHERE nombre = ?")
    .bind(String(p.nombre)).first();
  if (!jugador) return "pin";
  const ahora = Date.now();
  // el intento se cuenta antes de comparar, así no se esquiva con pedidos en paralelo
  const f = await env.DB.prepare(
    "INSERT INTO fallos (nombre, n, hasta) VALUES (?1, 1, ?2) ON CONFLICT(nombre) DO UPDATE SET " +
    "n = CASE WHEN hasta < ?3 THEN 1 ELSE n + 1 END, " +
    "hasta = CASE WHEN hasta < ?3 OR n < ?4 THEN ?2 ELSE hasta END RETURNING n")
    .bind(jugador.nombre, ahora + BLOQUEO_MS, ahora, MAX_FALLOS).first();
  if (f.n > MAX_FALLOS) return "bloqueado";
  const pin = String(p.pin);
  const h = await huella(env, jugador.nombre, pin);
  let ok = jugador.pin_hash === h;
  if (!jugador.pin_hash && p.accion === "entrar" && /^\d{4,8}$/.test(pin)) {
    const r = await env.DB.prepare("UPDATE jugadores SET pin_hash = ? WHERE nombre = ? AND pin_hash IS NULL")
      .bind(h, jugador.nombre).run();
    ok = r.meta.changes === 1;
  }
  if (!ok) return "pin";
  await env.DB.prepare("DELETE FROM fallos WHERE nombre = ?").bind(jugador.nombre).run();
  return null;
}

async function guardar(env, p) {
  const dia = Number(p.dia), hoy = diaActual();
  const intentos = String(p.grilla).split(",");
  const gano = intentos[intentos.length - 1] === "ccccc";
  const valida = Number.isInteger(dia) && dia <= hoy && dia >= hoy - 7 &&
    intentos.length <= 6 && intentos.every((f) => /^[cpa]{5}$/.test(f)) &&
    intentos.indexOf("ccccc") === (gano ? intentos.length - 1 : -1) &&
    (gano || intentos.length === 6);
  if (!valida) return { ok: false, error: "datos" };
  // vale el primer resultado de cada día
  await env.DB.prepare("INSERT OR IGNORE INTO partidas VALUES (?, ?, ?, ?, ?, ?)")
    .bind(dia, p.nombre, intentos.length, gano ? 1 : 0, intentos.join(","), new Date().toISOString()).run();
  return { ok: true };
}

async function listaJugadores(env) {
  const r = await env.DB.prepare("SELECT nombre, pin_hash IS NULL AS nuevo FROM jugadores ORDER BY rowid").all();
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
        grilla: oculta ? null : f.grilla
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
          sinPin: lista.filter((j) => j.nuevo).map((j) => j.nombre)
        });
      }
      const p = JSON.parse(await request.text());
      const error = await verificar(env, p);
      if (error) return responder({ ok: false, error });
      if (p.accion === "entrar") return responder({ ok: true });
      if (p.accion === "guardar") return responder(await guardar(env, p));
      if (p.accion === "marcador") return responder(await marcador(env, p.nombre));
      return responder({ ok: false, error: "accion" });
    } catch (e) {
      console.error(e);
      return responder({ ok: false, error: "servidor" });
    }
  }
};
