# Palabrita

Un juego de adivinar la palabra del día, en español, pensado para que funcione bien en el celular.

- Una palabra de 5 letras nueva cada día (la misma para todos).
- 6 intentos, teclado en pantalla y teclado físico.
- Tocando una casilla del intento actual se edita esa letra (con teclado físico, flechas ← →).
- Al terminar: botón para **copiar** el resultado y para **compartirlo por WhatsApp**.
- Guarda el progreso del día en el navegador.

La página es `index.html`, las palabras están en `words.js` y el marcador en `marcador.js`. Se publica con GitHub Pages.

## Marcador

Al abrir el juego se elige quién juega y se pone el PIN; cada uno tiene su propio tablero. El ícono de barras muestra la tabla. Las partidas se guardan en Cloudflare (Worker `servidor/worker.js` con base D1 `wordle-marcador`, esquema en `servidor/schema.sql`). Cada jugador crea su PIN la primera vez; solo se guarda su huella (hash). En la consola de D1:

    INSERT INTO jugadores (nombre) VALUES ('Nombre');          -- sumar a alguien
    UPDATE jugadores SET pin_hash = NULL WHERE nombre = 'Nombre';  -- olvidó el PIN Gana el día quien usa menos intentos.

## Palabras

- Se acepta cualquier palabra de 5 letras del diccionario, incluidos plurales y conjugaciones. Las tildes no cuentan; la Ñ sí.
- Las soluciones son solo palabras frecuentes en su forma básica, sin nombres propios ni groserías.

Para regenerar la lista (las exclusiones se editan en `tools/excluir.txt`):

    python3 tools/build_words.py es_AR.dic es_AR.aff es_full.txt /usr/share/dict/spanish

## Fuentes y licencias

- Diccionario `es_AR` de [RLA-ES](https://github.com/sbosio/rla-es), tomado de [LibreOffice/dictionaries](https://github.com/LibreOffice/dictionaries/tree/master/es) (GPL 3+ / LGPL 3+ / MPL 1.1+).
- Frecuencias de [hermitdave/FrequencyWords](https://github.com/hermitdave/FrequencyWords) (contenido CC BY-SA 4.0). La selección de soluciones deriva de ellas y se comparte con esa misma licencia.
- Lista `spanish` del paquete Debian `wspanish` (dominio público).
