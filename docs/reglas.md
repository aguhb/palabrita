# Reglas de La Polillera

Qué hace hoy el juego, regla por regla, sacado del código (versión del 6/12/2026). Este documento no cambia nada: si el código y el documento no coinciden, manda el código, y la diferencia es algo a corregir en uno de los dos. Al final, en **Para revisar**, están las reglas que conviene discutir.

Cada regla dice en qué archivo vive, para poder comprobarla.

---

## 1. El día de juego

- **Cambia a la medianoche argentina**, a la misma hora en todos los celulares y en el servidor (`marcador.js`, `Marcador.dia`; `servidor/worker.js`, `diaActual`).
- Cada día tiene un número: el 1/1/2026 es el día 1, el 5/12/2026 es el 339 y el 6/12/2026 es el 340. Todo el contenido se elige por ese número.
- **Un desafío por día, igual para todos.**
- El número que se ve en pantalla (la "edición") no es el mismo en todos los juegos: Palabrita arrancó en #1 el 4/12/2026 y los otros cuatro en #1 el 5/12/2026, así que el mismo día Palabrita va un número adelante (`juegos/palabrita.js`, `comun.js`).
- **Hasta cuándo hay contenido:**
  - Palabrita: 696 palabras que se recorren en orden. La lista vuelve a empezar el 1/11/2028.
  - Escalera y Siete letras: hay desafíos hasta el 3/12/2028. Después se repiten desde el del 5/12/2026 (`comun.js`, `delDia`).
  - Memoria y Cubitos se arman con el número del día: no se terminan nunca.
- **Días reiniciados:** un día se puede volver a jugar con contenido nuevo (se hizo con el 339). Lo jugado antes del reinicio deja de valer, en el celular y en el servidor (`REINICIOS` en `marcador.js` y en `servidor/worker.js`; procedimiento en el README).

## 2. Jugadores y entrada

- Hay cuatro jugadores: Gabi, Agus, Mati y Paloma. **No hay registro desde el juego**: los jugadores se cargan en la base.
- **PIN de 6 números.** No se aceptan seis iguales (111111) ni escaleras seguidas, para arriba o para abajo (123456, 654321) (`servidor/worker.js`, `pinAceptable`).
- La primera vez, cada uno crea su PIN. Si a un jugador se le cargó una invitación, además necesita ese código.
- El PIN se pide **una vez por visita**, no al pasar de un juego a otro. El celular guarda un pase que vence a los 90 días. El servidor nunca guarda el PIN ni el pase, solo una huella de cada uno.
- **Bloqueo por errores:** cada 5 PIN equivocados seguidos se bloquea la entrada durante 15 minutos, después 1 hora, 4 horas, 16 horas y, desde ahí, 24 horas. Un celular que ya entró antes tiene su propio contador: alguien de afuera no lo puede bloquear.
- Los PIN viejos de 4 números se cambian por uno de 6 al entrar.

## 3. Reglas comunes a todos los juegos

- **Un intento por día y por juego.** El celular guarda la partida en curso. El servidor se queda con el **primer resultado** que le llega de cada jugador, juego y día, e ignora los siguientes (`INSERT OR IGNORE`).
- Un resultado puede llegar **hasta 7 días tarde** (por ejemplo, si se jugó sin conexión). Los de días futuros se rechazan.
- **Los resultados de hoy de los demás se ven recién cuando terminaste el tuyo** de ese juego. Antes figura "Ya jugó. Terminá la tuya para verlo".
- De días pasados el servidor manda solo el puntaje, no el detalle.
- **Tope de puntaje por juego** en el servidor: Escalera 60, Siete letras 3000, Memoria 100, Cubitos 300.
- **Los puntajes los calcula el celular.** El servidor revisa que el formato sea correcto y que no pase el tope, pero no puede comprobar que el resultado sea verdadero.
- **Compartir:** al terminar cada juego, se puede copiar o mandar por WhatsApp el resultado. En el inicio, "Compartir mi día" junta en un mensaje lo de hoy en cada juego terminado; aparece cuando jugaste al menos uno. Ninguno revela la palabra ni las respuestas.
- **Práctica** (desde la ayuda de cada juego): no guarda nada ni cuenta para el marcador.
  - En Palabrita la palabra es siempre CASAS.
  - En los otros juegos sale el desafío de otro día cualquiera.

## 4. Los juegos

### Palabrita (`juegos/palabrita.js`)

- Adivinar una palabra de 5 letras en 6 intentos.
- **Colores:** verde si la letra está en ese lugar, amarillo si está en la palabra pero en otro lugar, gris si no está. Con letras repetidas, primero se marcan las verdes y después las amarillas, como mucho tantas como veces aparece la letra en la respuesta.
- **Palabras aceptadas:** cualquiera de 5 letras del diccionario (9866), con plurales y conjugaciones. Las tildes no cuentan; la Ñ sí.
- **Respuestas:** 696 palabras frecuentes en su forma básica, sin nombres propios ni groserías, en un orden mezclado. Se recorren en orden, una por día. El 4/12 y el 5/12 se cambiaron por los reinicios.
- Se puede tocar cualquier casilla del intento actual para cambiar esa letra.
- No hay "modo difícil": no hace falta usar las pistas anteriores.
- **Puntaje:** la cantidad de intentos. Si no la adivinaste, cuenta como 7.

### Escalera (`juegos/escalera.js`, contenido en `escaleras.js`)

- Pasar de la palabra de partida a la de llegada **cambiando una letra por paso**. Cada escalón tiene que ser una palabra del mismo diccionario de Palabrita.
- La letra se confirma con ENTRAR. **Una palabra que no existe no gasta un paso.**
- **Puntaje:** la cantidad de pasos; gana el que usa menos.
  - "Deshacer" vuelve atrás, pero el paso ya cuenta.
  - Se puede pasar dos veces por la misma palabra.
- **Rendirse:** tocando "Me rindo" dos veces en 3,5 segundos, o al llegar a 40 pasos. Queda como "Sin llegar".
- **"Se puede en N"** es el largo del camino que se muestra al final.
- **Cómo se arma cada escalera** (`tools/build_juegos.py`; reglas válidas desde el 7/12/2026):
  - Se puede subir solo con palabras comunes (las 696 respuestas de Palabrita), en 3 a 5 pasos.
  - La partida y la llegada difieren en al menos 2 letras.
  - **Con el diccionario completo no hay un camino más corto que el anunciado.** El 6/12 sí lo había, y por eso se pudo en 3 cuando se anunciaban 4.
  - Ninguna palabra de la escalera es respuesta de Palabrita desde 2 días antes hasta 7 días después.
  - Los largos siguen un ciclo de 7 días (3, 4, 4, 3, 5, 4, 5 pasos), si se puede.
  - Se prefieren partidas y llegadas que no salieron en el último mes. Ninguna se repite en menos de 4 días.
  - Hay unas 570 escaleras posibles. Cada una sale una vez; cuando se terminan (desde el 11/6/2028), vuelven al revés, más de un año después.
  - Los días ya jugados nunca se regeneran.

### Siete letras (`juegos/panal.js`, contenido en `panal.js`)

**Desde el 7/12/2026: el panal.**

- **Siete letras distintas en un panal.** La del centro va en todas las palabras.
- Palabras de **4 letras o más**. Cada letra se puede usar las veces que quieras. Las tildes no cuentan; la Ñ es una letra aparte.
- **3 minutos.** El reloj arranca al tocar "Empezar" y no se frena aunque salgas. Un intento por día.
- **Puntos:** 4 letras, 1. De 5 en adelante, 1 por letra. La que usa las siete letras (**la luz plena**) suma 7 más: ANTIGUO vale 14. Una palabra repetida no suma. El duelo lo gana quien hace más puntos, como antes.
- **Niveles:** Huevo, Oruga (5 %), Capullo (15 %), Primer vuelo (30 %), Polilla (50 %), Gran polilla (70 %) y Polilla de oro (100 %), sobre los puntos que dan las palabras comunes del día. Las raras también suman, así que se puede llegar arriba sin encontrar todas las comunes. Solo muestran cómo vas: el duelo es por puntos.
- **Palabras aceptadas: todo el castellano del diccionario `es_AR`** que se arma con esas letras: plurales, conjugaciones y también las malas palabras. Valen además las que `tools/excluir.txt` saca de Palabrita (USTED, DÓNDE, EXTRA, JULIO…), porque esa lista es solo para Palabrita. No valen:
  - nombres propios (los que el diccionario escribe con mayúscula);
  - las de `tools/siete_fuera.txt`: abreviaturas (SRA, ETC, AYTO…) y palabras de otros idiomas que el diccionario trae sin adaptar (TELL, MISS, SHOW, HALL, SEXY…). Las que la RAE ya tomó como propias (CLUB, CHAT, ROBOT, JAZZ, TEST) valen.
- **"Algunas que se te escaparon":** hasta 8 palabras comunes que no encontraste, de la más larga a la más corta. "Comunes" son las aceptadas que aparecen 1000 veces o más en una lista de frecuencias armada con subtítulos, salvo las de `tools/siete_no_comunes.txt`, que se aceptan pero no se sugieren: DATE y DARE, y nombres que también son palabras (MARÍA, JUAN, PEDRO…), que parecen comunes solo por ser nombres.
- **Cómo se arma cada tablero** (`tools/build_panal.py`; las pruebas comprueban todo esto):
  - Entre 20 y 50 comunes, no más de 220 aceptadas y al menos una luz plena entre las comunes.
  - Ninguna aceptada es respuesta de Palabrita de dos días antes a siete después.
  - Las mismas siete letras no vuelven antes de un año, y la del centro no se repite dos días seguidos.
  - La práctica tiene 120 tableros propios, con letras que nunca salen en un día de juego.
  - El tablero de la vista previa (A G I N O T U) no sale nunca.
- **El récord** de Siete letras en el marcador cuenta desde el 7/12 ("Récord desde el 7/12"), porque los puntos de antes eran de otro juego. Los días ganados y las partidas no cambian.

**Hasta el 6/12/2026** (`juegos/siete.js`, contenido en `siete.js`; desde el 7/12 esos archivos ya no se usan):

- Siete fichas, que eran las letras mezcladas de una palabra de 7 letras. **Podía haber letras repetidas**: el 6/12 eran R O R D T A E, con dos R.
- Cada ficha se usaba una vez por palabra. Una letra que aparecía dos veces se podía usar dos veces.
- **Palabras de 3 a 7 letras, en 90 segundos.**
- **Puntos:** 3 letras 1 · 4 letras 2 · 5 letras 4 · 6 letras 6 · 7 letras 10.
- **Palabras aceptadas:** todas las formas del diccionario de 3 a 7 letras, sin nombres propios ni las de `tools/excluir.txt`.
- **"Algunas que se te escaparon":** hasta 8 formas básicas que aparecen al menos 1500 veces en la lista de frecuencias.
- **Cada tablero:** una palabra común de 7 letras como base, entre 15 y 130 palabras comunes y no más de 450 aceptadas, y con esas letras no se podía armar la respuesta de Palabrita del día.

### Memoria de polilla (`juegos/memoria.js`)

- Seis lámparas que se prenden en orden; hay que repetir la secuencia.
- Arranca con 3 luces y cada ronda suma una. **Puntaje:** la secuencia más larga que repetiste. Como mucho 100.
- **Un solo error termina.** Si salís mientras estás repitiendo, también termina.
- Va cada vez más rápido: 640 milésimas por luz con 3 luces, 35 menos por ronda, hasta 330.
- La misma lámpara nunca se prende tres veces seguidas. La secuencia es la misma para todos ese día.
- El toque cuenta apenas se apoya el dedo, la zona de toque es un poco más grande que la lámpara y se puede responder apenas se prende la última luz.

### Cubitos (`juegos/cubos.js`)

- **8 rondas.** Una pila de cubos aparece un momento y hay que decir cuántos cubos tenía, contando los escondidos.
- Las pilas van creciendo y se ven cada vez menos tiempo (de 2,8 a 1,6 segundos). Antes de cada pila hay una cuenta 3, 2, 1.
- **Siempre se puede saber el total:** ningún cubo flota y las columnas de atrás nunca son más bajas que las de adelante.
- El tiempo de respuesta se acumula: **a igual puntaje gana el que tardó menos**.
- Si salís después de ver una pila, esa ronda vale 0 y suma 15 segundos.
- **Cada día se juega con las reglas de ese día.** Están al principio de `juegos/cubos.js` (`CubosReglas`), y las pruebas comprueban que acertar siempre valga más que errar por 1.

**Desde el 7/12/2026:**

- **Tamaño de las pilas:** cada ronda tiene un número de cubos de referencia (5, 7, 10, 13, 15, 18, 22 y 27), y la pila lleva hasta un 20 % más o menos. La ronda 8, por ejemplo, va de 22 a 32. No se puede contestar sin mirar.
- **Puntos por ronda:**

  | | Pila de menos de 15 cubos | Pila de 15 o más |
  |---|---|---|
  | Exacto | 10 + extra | 10 + extra |
  | Errar por 1 | 5 + la mitad del extra | 7 + la mitad del extra |
  | Errar por 2 | 2 | 4 |
  | Errar por más | 0 | 0 |

- **Extra por rapidez:** 5 si respondés en menos de 2 segundos y un punto menos por cada segundo más; 0 desde los 6 segundos. La barra se vacía justo ahí. Máximo del juego: 120 puntos.
- **Así queda una ronda:**

  | Segundos | 1 | 2 | 3 | 4 | 5 | 6 o más |
  |---|---|---|---|---|---|---|
  | Exacto | 15 | 14 | 13 | 12 | 11 | 10 |
  | Errar por 1, pila chica | 7 | 7 | 6 | 6 | 5 | 5 |
  | Errar por 1, pila grande | 9 | 9 | 8 | 8 | 7 | 7 |

- **Acertar despacio siempre le gana a errar por 1 rápido.** Contestar sin mirar el número de referencia de cada ronda da unos 56 puntos; contar bien y tardar entre 3 y 5 segundos da de 88 a 104.

**Hasta el 6/12/2026** (lo que se jugó esos días):

- Cada ronda tenía siempre su número de cubos de referencia, más o menos 1.
- Exacto: 10 + extra. Errar por 1: 5 + la mitad del extra. Errar por 2: 2. Errar por más: 0.
- El extra era de 10 si respondías en menos de 1,5 segundos, un punto menos por cada medio segundo más, y 0 desde los 6 segundos. Máximo del juego: 160.
- Ojo: el "Récord" de Cubitos en el marcador compara días con las dos escalas, así que un récord del 5/12 o del 6/12 puede quedar más alto que cualquiera posterior.

## 5. El marcador: quién gana

- **Duelo:** en cada juego y cada día hay duelo si jugaron al menos dos.
- **El día lo gana el único mejor.** Si dos o más empatan arriba, el punto no es para nadie. En Palabrita eso cuenta como "empate".
- **Cómo se comparan:**
  - Palabrita: menos intentos (no adivinar = 7).
  - Escalera: menos pasos. "Sin llegar" nunca gana; si nadie llegó, el punto no es para nadie.
  - Siete letras y Memoria: más puntos.
  - Cubitos: más puntos y, a igual puntaje, menos tiempo.
- **Tabla general:** "Días ganados" de cada juego y el total, que es la suma de los cinco. Se ve "Este mes" (el mes calendario) o el "Histórico".
- **Tabla de cada juego:** los resultados de hoy, los días ganados, las partidas y el récord ("Menos pasos" en Escalera; en Siete letras, desde el 7/12).
- **Tabla de Palabrita:**
  - Días ganados, partidas, porcentaje de aciertos y promedio de intentos cuando acertó.
  - **Racha:** días seguidos en que adivinaste la palabra, haya habido duelo o no. La "racha actual" sigue viva si acertaste hoy o ayer.
- **Cómo se ven** (desde el 6/12/2026):
  - Todas las tablas tienen una columna por jugador; la tuya va resaltada en el encabezado.
  - Cada resultado va en un cuadro. 🟩 **Verde:** el mejor (en el día, "por ahora", porque todavía pueden jugar otros). 🟨 **Amarillo:** empate arriba, que no suma. ▨ **Rayado, "jugó":** ya jugó, pero lo ves cuando juegues vos. **·** todavía no jugó.
  - En las estadísticas (días ganados, récord, aciertos, rachas) se destaca el mejor; un 0 no se destaca.
  - **El marcador del inicio abre en "Hoy":** los cinco juegos del día, quién va ganando cada uno y cuántos gana hoy cada jugador. Arriba dice quién va ganando el día, cuántas partidas faltan y cuánto falta para que cierre. También están "Este mes" e "Histórico".
  - Los "Días ganados" y la tabla de "Hoy" salen del mismo cálculo (`duelo` en `marcador.js`), así que nunca dicen cosas distintas, y tiene pruebas.

## 6. Los acompañantes (`polilla.js`, `bichos.js`)

- **Cinco personajes:** Polilla (irónica), Sapo (lento, alienta), Gato (egocéntrico), Pulpo (ansioso, tierno) y, desde el 9/12/2026, León (vende cursos y todavía no trabaja).
- **Uno por jugador y por día**, sorteado en el celular, sin servidor. De a cinco días salen los cinco (hasta el 8/12, de a cuatro), mezclados, y nunca el mismo dos días seguidos. El 5/12/2026 no salió la polilla.
- La primera vez del día aparece una ruleta que no se puede saltear.
- **Opinan de cada jugada sin dar pistas.** Las frases están escritas así; el código no lo controla.
- **Si no tocás nada:**
  - A los 12 segundos te mira.
  - A los 25 se aburre.
  - A los 50 bosteza.
  - A los 90 se duerme.
  - A los 3 minutos la polilla se va (solo ella).
  - Cada frase de aburrimiento sale como mucho una vez cada dos minutos.
- **Si lo tocás:** reacciona. A la polilla se le puede pegar solo cuando está mal o perdió, y lleva la cuenta de los golpes.
- Se calla desde la ayuda. No aparece en el marcador.

## 7. Cómo se hacen los cambios

- **Nada de lo que se publica puede cambiar el día que se está jugando.**
  - El contenido va por número de día, así que solo se cambian días futuros. `tools/build_juegos.py` no deja tocar hoy ni días pasados.
  - Un cambio de reglas se condiciona al número de día.
  - Se publica antes de la medianoche, no a las 00:00 justas: GitHub Pages tarda un par de minutos en publicar y el celular guarda los archivos hasta 10.
- **Nunca se pierde lo acumulado:** en la base solo se agregan cosas, y antes de tocarla se respalda.
- Las pruebas (`node tools/probar.mjs`) revisan el servidor, los reinicios, el sorteo de acompañantes y el contenido de todos los días futuros.

---

## Para revisar

Reglas que quizás no tienen sentido, numeradas para responder por número. Las tachadas ya se resolvieron; el resto sigue como está hasta que Agus decida.

**Marcador**

1. **Empate arriba = punto para nadie.** Con cuatro jugadores, si dos empatan y les ganan a los otros dos, ninguno de los dos suma. ¿Debería sumar cada uno de los empatados?
2. **Un duelo de dos vale lo mismo que uno de cuatro.** Si un día juegan solo dos, el ganador suma igual que si hubieran jugado los cuatro.
3. **El desempate es distinto en cada juego.** En Cubitos desempata el tiempo; en los otros no hay desempate.
4. **La racha de Palabrita cuenta días acertados, no días ganados.** ¿Es lo que se quiere mostrar?

**Juegos**

5. ~~**Siete letras: "comunes" con ruido.**~~ Resuelto desde el 7/12/2026: ART ya no se acepta; DATE y DARE se aceptan, pero no se sugieren.
6. ~~**Siete letras acepta abreviaturas.**~~ Resuelto desde el 7/12/2026: se sacaron unas 50 (NRO, SRA, SRTA, ETC, TEL, CIA…), que aparecían 1720 veces en los tableros que vienen.
    - ~~**Siete letras rechazaba palabras normales que están en `tools/excluir.txt`**~~ (SERÍA, ESTÁN, PODÍA, TENÍA, DAÑAR, SABOR, ADIÓS, DÓNDE, USTED…). Resuelto desde el 7/12/2026: se suman 459 veces en los tableros que vienen (`tools/siete_tambien.txt`).
    - **Sigue sin aceptar** las de `tools/excluir.txt` que son nombres o groserías, aunque algunas también son palabras comunes: ÁNGEL, CONDE, LATÍN, JULIO, QUITO, DIANA o CHINA; ORINA, CERDO o MATÓN. ¿Se suman a `tools/siete_tambien.txt`?
7. ~~**Siete letras: las letras repetidas no se avisan.**~~ Resuelto desde el 7/12/2026: con el panal, las siete letras son siempre distintas.
8. **Memoria: se puede volver a ver la secuencia.** Saliendo y volviendo *mientras se muestra*, antes de tocar la primera lámpara, la ronda arranca de nuevo y se vuelve a ver. Solo termina si salís mientras repetís.
9. **Cubitos** (resuelto desde el 7/12/2026; ver la sección de Cubitos):
    - ~~La barra no coincidía con el extra.~~ Ahora se vacía justo cuando el extra llega a 0.
    - ~~El tamaño de la pila se podía adivinar.~~ Contestar sin mirar daba unos 99 puntos, casi lo mismo que contar bien y tardar 4 segundos (112). Ahora da unos 56.
    - ~~La rapidez pesaba tanto como acertar.~~ Ahora el extra llega a 5 y el extra completo dura hasta los 2 segundos.
    - ~~El error se medía solo en cubos.~~ En pilas de 15 o más, errar por 1 o por 2 vale más.
10. **Escalera: rendirse y no llegar dan lo mismo.** Rendirse temprano o llegar a 40 pasos queda igual, "Sin llegar".
11. ~~**Escalera del 6/12:** anunciaba 4 pasos y se podía en 3.~~ Resuelto y publicado: desde el 7/12 ninguna escalera tiene un camino más corto que el anunciado (hay una prueba).

**Día y contenido**

12. **La edición no coincide entre juegos.** Palabrita va un número adelante de los otros juegos.
13. **La práctica adelanta días futuros.** En Escalera, la práctica saca el desafío de otro día de la lista, y casi todos son días que todavía no se jugaron. Que sea justo el de mañana pasa 1 de cada 729 veces. En Siete letras se resolvió desde el 7/12/2026: el panal tiene tableros propios de práctica.
14. **Palabras que vuelven antes de tiempo:** las dos palabras que se usaron en los reinicios del 4/12 y del 5/12 vuelven a ser respuesta de Palabrita en 2027 (4/10 y 27/11).
15. **Los puntajes no se pueden verificar.** Los calcula el celular. Alcanza mientras se juegue entre conocidos.
