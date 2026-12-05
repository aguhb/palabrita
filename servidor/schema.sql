CREATE TABLE IF NOT EXISTS jugadores (
  nombre TEXT PRIMARY KEY, pin_hash TEXT,
  version INTEGER NOT NULL DEFAULT 0,  -- 1 = PIN de 6 números
  invitacion TEXT);                    -- huella del código para crear el primer PIN
CREATE TABLE IF NOT EXISTS partidas (
  dia INTEGER NOT NULL, nombre TEXT NOT NULL, intentos INTEGER NOT NULL,
  gano INTEGER NOT NULL, grilla TEXT NOT NULL, guardado TEXT NOT NULL,
  PRIMARY KEY (dia, nombre));
CREATE TABLE IF NOT EXISTS fallos (nombre TEXT PRIMARY KEY, n INTEGER NOT NULL, hasta INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS pases (huella TEXT PRIMARY KEY, nombre TEXT NOT NULL, vence INTEGER NOT NULL);
-- Escalera, Siete letras y Memoria. puntos: pasos (0 = no llegó), puntaje o luces.
CREATE TABLE IF NOT EXISTS retos (
  juego TEXT NOT NULL, dia INTEGER NOT NULL, nombre TEXT NOT NULL, puntos INTEGER NOT NULL,
  detalle TEXT NOT NULL, guardado TEXT NOT NULL,
  PRIMARY KEY (juego, dia, nombre));
