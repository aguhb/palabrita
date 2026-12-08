# La Polillera

[![Pruebas](https://github.com/aguhb/palabrita/actions/workflows/pruebas.yml/badge.svg)](https://github.com/aguhb/palabrita/actions/workflows/pruebas.yml)

Cinco juegos cortos en español, pensados para el celular. Cada uno tiene un desafío por día, igual para todos.

Las reglas completas (de cada juego, del marcador y de cómo se arma el contenido) están en [`docs/reglas.md`](docs/reglas.md). Los principios que no se negocian, entre ellos qué cambio puede entrar enseguida y cuál a la medianoche, están en [`docs/constitucion.md`](docs/constitucion.md); lo que cada jugador puede hacer, en [`docs/historias-de-usuario.md`](docs/historias-de-usuario.md).

| Juego | Página | Se gana con |
|---|---|---|
| Palabrita: la palabra del día en 6 intentos | `palabrita.html` | menos intentos |
| Escalera: de una palabra a otra, cambiando una letra | `escalera.html` | menos pasos |
| Siete letras: palabras de 3 a 7 letras en 90 segundos | `siete.html` | más puntos |
| Memoria de polilla: repetir la secuencia de luces | `memoria.html` | secuencia más larga |
| Cubitos: decir cuántos cubos tenía una pila vista un instante | `cubos.html` | más puntos |

## Estructura

```
index.html, palabrita.html, escalera.html,   las páginas (sus direcciones no se cambian:
siete.html, memoria.html, cubos.html          son los enlaces que tiene cada jugador)
juegos/          código y estilos propios de cada página
marcador.js      sesión, marcador y el día de juego (compartido)
comun.js         barra, ventanas y resultado de los juegos (compartido)
polilla.js       acompañantes: el motor; bichos.js: dibujos y frases
estilos.css      estilos compartidos
words.js         palabras de Palabrita (soluciones y válidas); escaleras.js, panal.js: un desafío por día
                 (siete.js: los de Siete letras hasta el 6/12/2026)
servidor/        Worker de Cloudflare (marcador) y esquema de la base D1
tools/           generadores de contenido y pruebas (no los carga ninguna página)
docs/           reglas, constitución e historias de usuario
```

Los archivos que cargan las páginas viven en la raíz a propósito: moverlos cambiaría las direcciones que el celular tiene guardadas en caché. Se publica con GitHub Pages desde `main`: al cambiar un archivo, subir su `?v=` en las páginas que lo cargan.

Ninguna página lleva código ni estilos incrustados: la política de seguridad (`Content-Security-Policy` en cada `<head>`) solo deja correr archivos del sitio y hablar con el marcador. Mantenerlo así.

## Cambios sin afectar el día en curso

La regla de oro: ningún cambio modifica partidas ni puntajes, ni puede generar una injusticia. Cada cambio es de una de tres clases (detalle en [`docs/constitucion.md`](docs/constitucion.md), principio 2):

- **Inmediato:** lo visual que no cambia cómo se juega (marcador, textos, colores), documentación, pruebas y contenido de días futuros. Se publica cuando está listo.
- **Medianoche:** reglas, puntaje, contenido de hoy, cómo se elige al ganador. Se condiciona al día (`dia >= N`) y se publica antes de la medianoche, no a las 00:00 justas: GitHub Pages tarda un par de minutos y el celular guarda los archivos hasta 10.
- **Urgente:** algo roto o inseguro hoy; el arreglo mínimo, enseguida.

Cada commit dice cuál es con una línea `Entra: …`.

## Pruebas

`node tools/probar.mjs` (sin red ni base real). Revisa el servidor con una base de mentira, los días reiniciados, el sorteo de acompañantes y el contenido de cada día: que cada escalera sea un camino válido y que **no haya uno más corto que el anunciado** con las palabras que el juego acepta, y que cada palabra de Siete letras se arme con las fichas. Corren solas en cada push (GitHub Actions).

Los desafíos de Escalera (`escaleras.js`) se generan con `tools/build_juegos.py escaleras`, y los de Siete letras (`panal.js`, desde el 7/12/2026) con `tools/build_panal.py es_AR.dic es_AR.aff es_full.txt`. Los de Siete letras hasta el 6/12 están en `siete.js` (`tools/build_juegos.py siete`). Solo cambian los días desde mañana (o desde el día que se indique al final, nunca hoy ni antes): los ya jugados se copian tal cual.

## Práctica

`?practica` (desde la ayuda de cada juego). En Palabrita: partida con la palabra fija CASAS, sin jugador, sin guardar nada y sin marcador.

## Acompañantes

Cada jugador tiene un acompañante por día: Polilla, Sapo, Gato, Pulpo o León (desde el 9/12/2026). Opina de cada jugada sin dar pistas, vive solo si no tocás nada y reacciona si lo tocás. Se calla solo desde la ayuda.

- `bichos.js`: dibujos y frases. Se genera con `polilla-viva/armar_bichos.py` (fuera del repo) desde las bases de personalidad; el León se suma o actualiza con `polilla-viva/agregar_leon.py`, que no toca a los demás.
- `polilla.js`: el motor (se sigue llamando `Polilla`). Sorteo por jugador y día, sin servidor: de a cinco días salen los cinco y nunca el mismo dos días seguidos. La primera vez del día, una ruleta que no se puede saltear.

## Marcador

Al abrir el juego se elige quién juega y se pone el PIN; cada uno tiene su propio tablero. El ícono de barras muestra la tabla. Las partidas se guardan en Cloudflare (Worker `servidor/worker.js` con base D1 `wordle-marcador`, esquema en `servidor/schema.sql`). Palabrita usa la tabla `partidas`; los otros juegos, `retos`.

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

## Reiniciar un día

Si hay que borrar las partidas de un día y que se vuelva a jugar con contenido nuevo (se hizo el 5/12/2026, día 339):

1. Respaldar la base D1 entera (`palabrita-respaldos/`, fuera del repo).
2. Sumar el día con su número de vuelta en `REINICIOS`, igual en `marcador.js` y en `servidor/worker.js`. Lo jugado en una vuelta anterior deja de valer: el celular lo ignora (y lo pendiente pasa a `rechazadas`, sin borrarse) y el servidor no lo acepta, aunque lo mande un celular con el juego viejo.
3. Contenido nuevo: palabra de Palabrita en `palabrita.html` (y en `respuesta()` de `tools/build_juegos.py` y `PALABRITA` de `tools/reiniciar_dia.py`); Escalera y Siete letras con `tools/reiniciar_dia.py DIA es_AR.dic es_AR.aff es_full.txt`, que cambia solo ese día; Memoria y Cubitos cambian solos con la vuelta.
4. Publicar el Worker (conservando el secreto `PEPPER`), borrar las filas de ese día y después publicar el juego, subiendo los `?v=`.

