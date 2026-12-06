# Historias de usuario de La Polillera

Qué necesita cada persona que usa La Polillera y cómo se sabe que funciona. Sirven para no romper nada: antes de cambiar algo, se buscan las historias que toca y se comprueba que sus criterios se sigan cumpliendo.

- **Formato:** como *quién*, quiero *qué*, para *para qué*. Debajo, los criterios de aceptación: lo que tiene que pasar para que la historia esté cumplida.
- **Prueba:** ✅ automática (`node tools/probar.mjs`, en cada push) · ✋ manual (hay que probarla a mano) · ⚠️ parcial.
- Las reglas en detalle están en [`reglas.md`](reglas.md); los principios que nada puede romper, en [`constitucion.md`](constitucion.md).
- Todas las historias de este documento están hechas y funcionando (6/12/2026).

**Quiénes:** *jugador* es cualquiera de los cuatro (Gabi, Agus, Mati, Paloma). *Administrador* es Agus cuando mantiene el juego.

---

## A. Entrar

### HU-01 · Elegir quién juega ✋
Como jugador, quiero elegir mi nombre al abrir La Polillera, para que mis resultados vayan a mi tablero.
- Aparecen los jugadores cargados en la base; no hay forma de registrarse desde el juego.
- En el inicio y en cada juego dice "Jugás como …", con un enlace "Cambiar".

### HU-02 · Crear mi PIN la primera vez ⚠️
Como jugador nuevo, quiero crear mi PIN, para que nadie más juegue con mi nombre.
- Pide 6 números y rechaza seis iguales (111111) y las escaleras (123456, 654321).
- Si al jugador se le cargó una invitación, también pide el código.
- El PIN solo se puede crear si ese jugador todavía no tenía uno.

### HU-03 · Entrar con mi PIN una vez por visita ⚠️
Como jugador, quiero poner el PIN una sola vez, para pasar de un juego a otro sin repetirlo.
- El PIN se pide al abrir el sitio; al cambiar de juego en la misma visita, no.
- El celular guarda un pase que vence a los 90 días. Sin pase válido, el servidor no acepta nada.

### HU-04 · Que nadie adivine mi PIN ✋
Como jugador, quiero que probar PIN al azar no sirva, para que mi tablero sea mío.
- Cada 5 errores seguidos se bloquea la entrada: 15 minutos, 1 hora, 4 horas, 16 horas y, desde ahí, 24 horas.
- Un celular que ya entró antes tiene su propio contador: otro no lo puede bloquear.
- Los PIN viejos de 4 números se cambian por uno de 6 al entrar.

## B. El inicio

### HU-05 · Ver los cinco juegos y cómo voy hoy ✋
Como jugador, quiero ver los cinco juegos y qué hice hoy en cada uno, para saber qué me falta.
- Cada juego muestra "Hoy: …" si ya jugué, "Ya jugó …" si jugó otro, o "Sin jugar hoy".
- Al volver atrás desde un juego, el estado se actualiza.

### HU-34 · Compartir mi día ✋
Como jugador, quiero mandar en un solo mensaje cómo me fue hoy en todos los juegos, sin revelar nada.
- En el inicio aparece "Compartir mi día" cuando jugué al menos un juego hoy; si no jugué ninguno, no aparece.
- El mensaje lleva "La Polillera #" y la edición, una línea por juego terminado (lo mismo que dice "Hoy: …") y el enlace al sitio.
- Se puede copiar o mandar por WhatsApp.

### HU-06 · Saber cómo se juega ✋
Como jugador, quiero una ayuda en cada juego, para entender las reglas sin preguntar.
- Cada juego tiene su ayuda en el ícono "?", y dice lo mismo que [`reglas.md`](reglas.md).
- Desde la ayuda se puede jugar una práctica que no cuenta.

## C. Palabrita

### HU-07 · Adivinar la palabra del día ⚠️
Como jugador, quiero adivinar una palabra de 5 letras en 6 intentos, para competir con los demás.
- Solo se aceptan palabras del diccionario; una que no está no gasta un intento.
- Colores: verde si la letra está en ese lugar, amarillo si está en otro lugar, gris si no está. Con letras repetidas se cuentan bien (primero las verdes).
- Las tildes no cuentan; la Ñ sí.
- La palabra es la misma para todos y no aparece en otro juego desde 2 días antes hasta 7 días después.

### HU-08 · Corregir una letra ✋
Como jugador, quiero tocar una casilla de mi intento para cambiar esa letra, sin borrar todo.

### HU-09 · Seguir donde estaba ✋
Como jugador, quiero que si se cierra la página mi partida siga igual, para no perder intentos.
- Lo jugado antes de un reinicio del día no vuelve a aparecer.

### HU-10 · Compartir el resultado ✋
Como jugador, quiero copiar o mandar por WhatsApp mi resultado, sin revelar la palabra.
- El texto lleva la edición, los intentos y la grilla de colores, más el enlace al sitio.

## D. Escalera

### HU-11 · Subir la escalera ✋
Como jugador, quiero cambiar una letra por paso hasta llegar a la palabra de destino.
- Cada escalón tiene que ser una palabra; si no lo es, no gasta un paso.
- La letra se confirma con ENTRAR; antes se puede corregir sin costo.
- "Deshacer" vuelve atrás, pero el paso cuenta.
- Rendirse pide tocar dos veces, para no hacerlo sin querer. A los 40 pasos se termina.

### HU-12 · Que el mínimo anunciado sea cierto ✅
Como jugador, quiero que "se puede en N" sea de verdad lo mínimo, para saber si lo hice perfecto.
- No existe un camino más corto con las palabras que el juego acepta (desde el 7/12/2026).
- El camino anunciado es válido paso por paso.
- Los días ya jugados nunca se regeneran.

## E. Siete letras

Desde el 7/12/2026 se juega con un panal (`juegos/panal.js`). Hasta el 6/12 eran siete fichas en 90 segundos (`juegos/siete.js`).

### HU-13 · Armar palabras con el panal ✅
Como jugador, quiero armar todas las palabras que pueda con las letras del panal en 3 minutos.
- Siete letras distintas; la del centro va en todas las palabras, de 4 letras o más, y cada letra se puede repetir.
- Se escribe tocando los hexágonos o con el teclado. Mezclar cambia de lugar las seis de afuera; la del centro queda fija.
- Avisa por qué no vale una palabra: muy corta, sin la del centro, con letras que no están, repetida o que no está en la lista.
- Puntos: 4 letras 1 · 5 o más, 1 por letra · la luz plena (usa las siete letras), 7 más. Una palabra repetida no suma.
- Todos los días hay al menos una luz plena entre las palabras comunes.
- El reloj arranca al tocar "Empezar" y no se frena aunque salga. Al terminar se manda el puntaje y las palabras.
- Vale todo el castellano del diccionario, malas palabras incluidas. No valen abreviaturas ni palabras de otros idiomas (TELL, MISS, SHOW).
- Las pruebas automáticas cubren el contenido de cada tablero, los puntos, los niveles y por qué no vale una palabra; la página completa se probó de punta a punta antes de publicarla.

### HU-14 · Ver cómo voy y las que se me escaparon ✅
Como jugador, quiero saber cómo voy mientras juego y ver al final algunas palabras comunes que no encontré, para aprender.
- Mientras juego veo los puntos, el nivel (de Huevo a Polilla de oro) y cuánto me falta para el siguiente.
- Al final se muestran hasta 8 comunes que no encontré, de la más larga a la más corta, y todas valían.
- No se sugieren palabras raras, aunque se acepten (DATE, DARE).

### HU-33 · Practicar sin adelantar días ✅
Como jugador, quiero practicar Siete letras sin ver por adelantado las letras de un día que todavía no se jugó.
- La práctica usa tableros propios, con letras que nunca salen en un día de juego, y no manda nada al marcador.

## F. Memoria de polilla

### HU-15 · Repetir la secuencia ✋
Como jugador, quiero repetir una secuencia de luces que crece cada ronda.
- Arranca con 3 luces y suma una por ronda; un error termina.
- La secuencia es la misma para todos ese día y nunca prende la misma lámpara tres veces seguidas.
- Salir mientras repito termina la partida.

## G. Cubitos

### HU-16 · Contar la pila ⚠️
Como jugador, quiero ver una pila un instante y decir cuántos cubos tenía.
- Siempre se puede saber el total: ningún cubo flota y las columnas de atrás nunca son más bajas que las de adelante.
- Las pilas son las mismas para todos ese día.
- Salir después de ver una pila hace que esa ronda valga 0 y sume 15 segundos.
- La prueba automática cubre el tamaño de las pilas; que se pueda saber siempre el total y que sean iguales para todos, no.

### HU-17 · Que el puntaje premie contar bien ✅
Como jugador, quiero que acertar valga más que adivinar rápido, para que gane quien cuenta mejor.
- Acertar siempre da más que errar por 1, aunque sea más lento; errar por 1, más que errar por 2.
- Contestar sin mirar da mucho menos que contar bien.
- La barra de rapidez se vacía justo cuando el extra llega a 0.
- A igual puntaje gana quien tardó menos.
- Cada día se juega con sus reglas: el cambio del 7/12/2026 no tocó los días anteriores.

## H. Marcador

### HU-18 · Ver los resultados de hoy sin que me los adelanten ✅
Como jugador, quiero ver cómo les fue a los demás hoy, pero recién después de jugar yo.
- Antes de jugar dice "Ya jugó. Terminá la tuya para verlo".
- Lo propio de hoy se ve completo; de días pasados solo viaja el puntaje.

### HU-19 · Saber quién va ganando ✅
Como jugador, quiero una tabla de días ganados por juego y en total, por mes o histórica.
- En cada juego y cada día, el punto es para el único mejor, si jugaron al menos dos.
- Si hay empate arriba, el punto no es para nadie.
- "Sin llegar" en Escalera nunca gana.
- Se destaca en verde el mejor y en amarillo los empatados.

### HU-32 · Ver cómo venimos hoy ✅
Como jugador, quiero una tabla con los cinco juegos de hoy y los resultados de todos, para ver de un vistazo cómo va el día.
- El marcador del inicio abre en "Hoy".
- Cada juego muestra el resultado de cada uno: verde el mejor por ahora, amarillo si empatan arriba, "jugó" si todavía no lo podés ver y un punto si no jugó.
- Abajo, cuántos juegos gana hoy cada uno; arriba, quién va ganando el día, cuántas partidas faltan y cuánto falta para que cierre.
- Lo que dice "Hoy" y lo que suman los días ganados sale del mismo cálculo.
- No adelanta resultados: lo que el servidor esconde, la tabla no lo muestra.

### HU-20 · Ver mis números de Palabrita ✋
Como jugador, quiero ver mis partidas, mi porcentaje de aciertos, mi promedio de intentos y mis rachas.
- La racha cuenta días seguidos adivinando la palabra; la actual sigue viva si acerté hoy o ayer.

### HU-21 · No perder un resultado sin conexión ⚠️
Como jugador, quiero que si juego sin red mi resultado se guarde igual.
- El resultado queda en cola en el celular y se manda la próxima vez que haya conexión.
- El servidor acepta resultados de hasta 7 días atrás y rechaza los de días futuros.
- Lo que el servidor rechaza no se borra: queda guardado en el celular.

### HU-22 · Un solo resultado por día ⚠️
Como jugador, quiero que cada uno tenga un solo intento por juego y por día, para que el duelo sea justo.
- Vale el primer resultado que llega; los siguientes se ignoran.
- El servidor rechaza puntajes imposibles: grillas inválidas, juegos desconocidos o más que el tope (esto tiene prueba automática; que valga el primero, no, porque depende de la base real).

## I. Acompañantes

### HU-23 · Tener un acompañante del día ✅
Como jugador, quiero que me acompañe un personaje distinto cada día.
- Cada jugador tiene el suyo. De a cuatro días salen los cuatro, nunca el mismo dos días seguidos.
- La primera vez del día aparece una ruleta, que no se puede saltear.

### HU-24 · Que opine sin ayudar ⚠️
Como jugador, quiero que el acompañante comente mis jugadas y reaccione si lo toco, sin darme pistas.
- Si no toco nada, se aburre, bosteza y se duerme; la polilla, además, se va.
- Si lo toco, reacciona. A la polilla se le puede pegar cuando está mal.
- Ninguna frase da pistas sobre la respuesta. Lo cuidan los textos; el código no lo controla.
- Las frases no tienen marcas raras y cada situación tiene alguna (esto sí tiene prueba automática).

### HU-25 · Callarlo ✋
Como jugador, quiero poder silenciar al acompañante desde la ayuda.

## J. Administración (Agus)

### HU-26 · Sumar un jugador ✋
Como administrador, quiero sumar un jugador nuevo, para que se una al duelo.
- Se agrega por SQL en la base; si se quiere, con una invitación (código) para crear el PIN.
- La pantalla para elegir jugador y las tablas están pensadas para cuatro; un quinto habría que probarlo antes.

### HU-27 · Reiniciar un día ✅
Como administrador, quiero poder anular un día y que se vuelva a jugar con contenido nuevo.
- Se sigue el procedimiento del README (respaldo, `REINICIOS`, contenido nuevo).
- Lo jugado antes del reinicio no vale ni en el celular ni en el servidor.
- `REINICIOS` es igual en el celular y en el servidor.

### HU-28 · Generar contenido sin tocar lo jugado ✅
Como administrador, quiero generar desafíos para los días que vienen, sin cambiar los ya jugados.
- `tools/build_juegos.py` solo regenera desde mañana y copia tal cual los días anteriores.
- Las pruebas revisan el contenido de todos los días futuros.

### HU-29 · Cambiar una regla desde una fecha ✅
Como administrador, quiero que un cambio de reglas empiece un día determinado, para no cambiarle el juego a nadie a mitad del día.
- Las reglas nuevas llevan su día de inicio; los días anteriores siguen con las de antes.
- Hay una prueba que confirma que los días anteriores no cambiaron.
- `reglas.md` y estas historias se actualizan en el mismo cambio.

### HU-30 · Publicar sin romper nada ⚠️
Como administrador, quiero publicar cambios sabiendo que no rompo nada.
- Antes de publicar se cumple la lista de [`constitucion.md`](constitucion.md).
- Las pruebas corren en cada push.
- Si se publica el Worker, se conserva el secreto `PEPPER` y la base.

### HU-31 · Respaldar la base ✋
Como administrador, quiero un respaldo completo antes de tocar la base, para poder volver atrás.
- Se guarda en `palabrita-respaldos/`, fuera del repo.

---

## Lo que no tiene prueba automática

Son los lugares donde un cambio puede romper algo sin que nadie se entere hasta que juega. En orden de riesgo:

1. **Los colores de Palabrita con letras repetidas** (HU-07).
2. **La cola de resultados sin conexión** (HU-21).
3. **La entrada con PIN y el bloqueo** (HU-02 a HU-04): el servidor se prueba con pases, pero no la creación del PIN ni los bloqueos.
4. **El puntaje de Memoria** (HU-15). El de Siete letras tiene pruebas desde el 7/12/2026.

Sumarles pruebas no cambia nada para los jugadores y se puede hacer cuando quieras.
