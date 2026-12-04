// Marcador del Wordle. Se pega en Extensiones → Apps Script de la planilla.
// Los PIN viven solo en la pestaña "jugadores", nunca en el repo.

var MAX_FALLOS = 5, BLOQUEO_SEG = 15 * 60;

// Ejecutar una sola vez: crea las pestañas.
function preparar() {
  crearHoja('jugadores', ['nombre', 'pin']);
  crearHoja('partidas', ['dia', 'nombre', 'intentos', 'gano', 'grilla', 'guardado']);
}

function crearHoja(nombre, titulos) {
  var libro = SpreadsheetApp.getActiveSpreadsheet();
  var hoja = libro.getSheetByName(nombre) || libro.insertSheet(nombre);
  hoja.getRange('A:F').setNumberFormat('@'); // texto: un PIN como 0412 no pierde el cero
  hoja.getRange(1, 1, 1, titulos.length).setValues([titulos]).setFontWeight('bold');
  hoja.setFrozenRows(1);
}

function filas(nombre) {
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombre)
    .getDataRange().getDisplayValues().slice(1)
    .filter(function (f) { return f[0] !== ''; });
}

function nombres() {
  return filas('jugadores').map(function (f) { return f[0].trim(); });
}

function responder(datos) {
  return ContentService.createTextOutput(JSON.stringify(datos))
    .setMimeType(ContentService.MimeType.JSON);
}

// Abrir la URL en el navegador muestra los nombres: sirve para probar.
function doGet() {
  return responder({ ok: true, jugadores: nombres() });
}

function doPost(e) {
  try {
    var p = JSON.parse(e.postData.contents);
    var error = verificarPin(p.nombre, p.pin);
    if (error) return responder({ ok: false, error: error });
    if (p.accion === 'entrar') return responder({ ok: true });
    if (p.accion === 'guardar') return responder(guardar(p));
    if (p.accion === 'marcador') return responder(marcador(p.nombre));
    return responder({ ok: false, error: 'accion' });
  } catch (err) {
    return responder({ ok: false, error: 'servidor' });
  }
}

function verificarPin(nombre, pin) {
  var cache = CacheService.getScriptCache(), clave = 'fallos-' + nombre;
  var fallos = Number(cache.get(clave) || 0);
  if (fallos >= MAX_FALLOS) return 'bloqueado';
  var ok = filas('jugadores').some(function (f) {
    return f[0].trim() === nombre && f[1].trim() !== '' && f[1].trim() === String(pin);
  });
  if (ok) { cache.remove(clave); return null; }
  cache.put(clave, String(fallos + 1), BLOQUEO_SEG);
  return 'pin';
}

// Número de palabra del día en hora argentina (el #1 es el 1/1/2026).
function diaActual() {
  return Math.floor((Date.now() - Date.UTC(2026, 0, 1, 3)) / 86400000) + 1;
}

// grilla: una fila por intento, con c (correcta), p (presente), a (ausente).
function guardar(p) {
  var dia = Number(p.dia), hoy = diaActual();
  var intentos = String(p.grilla).split(',');
  var valida = Number.isInteger(dia) && dia <= hoy && dia >= hoy - 7 &&
    intentos.length <= 6 && intentos.every(function (f) { return /^[cpa]{5}$/.test(f); });
  if (!valida) return { ok: false, error: 'datos' };
  var gano = intentos[intentos.length - 1] === 'ccccc';
  if (!gano && intentos.length < 6) return { ok: false, error: 'datos' };

  var candado = LockService.getScriptLock();
  candado.waitLock(10000);
  try {
    var repetida = filas('partidas').some(function (f) {
      return Number(f[0]) === dia && f[1] === p.nombre;
    });
    if (!repetida) { // vale el primer resultado de cada día
      SpreadsheetApp.getActiveSpreadsheet().getSheetByName('partidas').appendRow(
        [String(dia), p.nombre, String(intentos.length), gano ? 'si' : 'no',
         intentos.join(','), new Date().toISOString()]);
      SpreadsheetApp.flush();
    }
    return { ok: true };
  } finally {
    candado.releaseLock();
  }
}

function marcador(quien) {
  var todas = filas('partidas'), hoy = diaActual();
  var yaJugo = todas.some(function (f) { return Number(f[0]) === hoy && f[1] === quien; });
  return {
    ok: true,
    hoy: hoy,
    jugadores: nombres(),
    partidas: todas.map(function (f) {
      var oculta = Number(f[0]) === hoy && f[1] !== quien && !yaJugo;
      return {
        dia: Number(f[0]), nombre: f[1],
        intentos: oculta ? null : Number(f[2]),
        gano: oculta ? null : f[3] === 'si',
        grilla: oculta ? null : f[4]
      };
    })
  };
}
