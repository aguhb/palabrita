# Palabrita

Un juego de adivinar la palabra del día, en español, pensado para que funcione bien en el celular.

- Una palabra de 5 letras nueva cada día (la misma para todos).
- 6 intentos, teclado en pantalla y teclado físico.
- Tocando una casilla del intento actual se edita esa letra (con teclado físico, flechas ← →).
- Al terminar: botón para **copiar** el resultado y para **compartirlo por WhatsApp**.
- Guarda el progreso del día en el navegador.

La página es `index.html`, las palabras están en `words.js` y el marcador en `marcador.js`. Se publica con GitHub Pages.

## Práctica

`?practica` (desde la ayuda): partida con la palabra fija CASAS, sin jugador, sin guardar nada y sin marcador.

## La polilla

`polilla.js`: un personaje que opina (con veneno) de cada intento, saluda picanteando con el rival y deja un comentario al final. Nunca da pistas. Se calla tocándola o desde la ayuda. Para sumar frases, agregarlas a la categoría que corresponda en `F`.

## Marcador

Al abrir el juego se elige quién juega y se pone el PIN; cada uno tiene su propio tablero. El ícono de barras muestra la tabla. Las partidas se guardan en Cloudflare (Worker `servidor/worker.js` con base D1 `wordle-marcador`, esquema en `servidor/schema.sql`).

- PIN de 6 números; el servidor solo guarda su huella y el celular guarda un pase que vence a los 90 días.
- Cada 5 intentos fallidos se bloquea, cada vez por más tiempo.
- No hay registro desde el juego: los jugadores se cargan en la base. Quien no tiene PIN lo crea al entrar (o necesita un código, si se le cargó una invitación).

## Palabras

- Se acepta cualquier palabra de 5 letras del diccionario, incluidos plurales y conjugaciones. Las tildes no cuentan; la Ñ sí.
- Las soluciones son solo palabras frecuentes en su forma básica, sin nombres propios ni groserías.

Para regenerar la lista (las exclusiones se editan en `tools/excluir.txt`):

    python3 tools/build_words.py es_AR.dic es_AR.aff es_full.txt /usr/share/dict/spanish

## Fuentes y licencias

- Diccionario `es_AR` de [RLA-ES](https://github.com/sbosio/rla-es), tomado de [LibreOffice/dictionaries](https://github.com/LibreOffice/dictionaries/tree/master/es) (GPL 3+ / LGPL 3+ / MPL 1.1+).
- Frecuencias de [hermitdave/FrequencyWords](https://github.com/hermitdave/FrequencyWords) (contenido CC BY-SA 4.0). La selección de soluciones deriva de ellas y se comparte con esa misma licencia.
- Lista `spanish` del paquete Debian `wspanish` (dominio público).
