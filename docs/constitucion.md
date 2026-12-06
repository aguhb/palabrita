# Constitución de La Polillera

**Versión 1.0.0** · vigente desde el 6/12/2026

Son las reglas que ningún cambio puede romper. Valen por encima de cualquier pedido puntual: si un cambio choca con una de ellas, primero se discute la constitución y recién después se hace el cambio. Lo que hace cada juego está en [`reglas.md`](reglas.md); lo que necesita cada jugador, en [`historias-de-usuario.md`](historias-de-usuario.md).

Cada principio tiene tres partes: **la regla**, **por qué** existe y **cómo se cumple** en la práctica.

---

## 1. Lo acumulado no se pierde

**La regla.** Partidas, resultados, jugadores, PIN, pases y lo guardado en cada celular se conservan siempre. Los cambios solo agregan.

**Por qué.** El duelo es a largo plazo: el historial es lo más valioso del juego. El 5/12/2026 se empezó de cero por única vez, a pedido de Agus.

**Cómo se cumple.**
- En la base, solo cambios que agregan: nada de `DELETE`, `DROP` ni cambios masivos de PIN.
- Antes de tocar la base, un respaldo completo en `palabrita-respaldos/`, fuera del repo.
- Las claves que el celular guarda (`wordle-es-…`) no se renombran ni se borran. Si una tiene que cambiar, la nueva se arma leyendo la vieja.
- Lo que el servidor rechaza no se tira: queda en `rechazadas`, en el celular.
- Si un pedido implica borrar algo, se avisa y se confirma antes. Si se confirma, se sigue el procedimiento "Reiniciar un día" del README.

## 2. La regla de oro: nada que genere una injusticia

**La regla.** Ningún cambio publicado modifica partidas ni puntajes, ni puede generar una injusticia. El día en curso se termina de jugar con el mismo contenido y las mismas reglas con que empezó, y nadie puede saber más ni jugar distinto que otro.

**Por qué.** Si alguien jugó a la mañana con unas reglas y otro a la noche con otras, el duelo de ese día deja de ser justo.

**Cómo se cumple.**
- El contenido va por número de día. Solo se cambian días futuros, y `tools/build_juegos.py` se niega a tocar hoy o un día pasado.
- Un cambio de reglas lleva la fecha en la que empieza a regir. Los días anteriores siguen con las reglas de antes, como `CubosReglas` en Cubitos.
- Se publica antes de la medianoche, no a las 00:00 justas: GitHub Pages tarda un par de minutos en publicar y el celular guarda los archivos hasta 10.
- Un cambio que le daría ventaja a alguien (mostrar lo que está oculto, dar pistas) no entra en ninguna categoría: no se hace.

**Cada cambio tiene una categoría**, que se dice al proponerlo y queda anotada en el commit con una línea `Entra: …`:

| Categoría | Cuándo | Qué incluye | Cómo se publica |
|---|---|---|---|
| **Inmediato** | No toca partidas, puntajes, contenido de hoy ni cómo se juega, y no le da información ni ventaja a nadie | Lo visual que no cambia cómo se juega: marcador, inicio, colores, textos, frases de los acompañantes. También documentación, pruebas, herramientas, contenido de días futuros y cambios internos del servidor que no cambian qué acepta ni qué muestra | Cuando está listo. `Entra: inmediato` |
| **Medianoche** | Cambia algo que cuenta o cómo se juega | Reglas, puntaje, contenido, cómo se elige al ganador, los controles o la mecánica de un juego, y la ayuda que explica esas reglas | Con la fecha en el código (`dia >= N`) y una prueba de que hoy no cambia nada. Se publica antes de las 00:00 y al día siguiente se revisa que haya entrado. `Entra: 00:00 del D/M` |
| **Urgente** | Algo está roto o inseguro hoy: no carga, no guarda, deja entrar a quien no debe | El arreglo mínimo | Enseguida, avisándole a Agus. Si el arreglo cambiaría el contenido, las reglas o el puntaje de hoy, no es urgente: se arregla para mañana y hoy se tolera (como la escalera del 6/12). `Entra: inmediato (urgente)` |

Si hay duda entre dos categorías, se elige la más prudente: medianoche.

## 3. El mismo juego para todos

**La regla.** El mismo día, todos juegan el mismo desafío con las mismas reglas y tienen un solo intento por juego.

**Por qué.** Es un duelo: solo se puede comparar lo que es comparable.

**Cómo se cumple.**
- Todo lo que se sortea (pilas, secuencias, acompañantes) usa una semilla fija por día.
- Vale el primer resultado que llega al servidor; los siguientes se ignoran.
- Los resultados de hoy de los demás se ven recién después de jugar el propio.
- Los acompañantes nunca dan pistas.

## 4. Lo que el juego dice es verdad

**La regla.** Todo lo que el juego le afirma al jugador ("se podía en 4", "se te escaparon", "eran 27") se calcula con las mismas reglas con las que valida.

**Por qué.** El 6/12/2026 la Escalera anunciaba 4 pasos y se podía en 3. Pasaba en 318 de 730 días: el mínimo se calculaba con un diccionario y las jugadas se validaban con otro.

**Cómo se cumple.**
- Un solo diccionario y una sola regla para validar y para anunciar.
- Las pruebas revisan el contenido de todos los días futuros, no solo el código.
- Ningún juego adelanta la respuesta de otro: una palabra de Palabrita no puede aparecer en otro juego desde 2 días antes hasta 7 días después.

## 5. Las direcciones no se mueven

**La regla.** No cambian la dirección del sitio (`aguhb.github.io/palabrita`), los nombres de las páginas y de los archivos que cargan, las claves guardadas en el celular ni las acciones del servidor.

**Por qué.** Cada celular tiene guardados los enlaces, los archivos en caché, su sesión y sus partidas. Lo guardado en el celular depende de la dirección: si el sitio se muda, cada jugador pierde su sesión y lo que tenía guardado.

**Cómo se cumple.**
- La carpeta se ordena sin mover lo que se publica.
- El repo sigue público, porque GitHub Pages gratis lo necesita; ver el principio 6.
- Un archivo nuevo no puede ser obligatorio para el código existente: una página vieja que todavía esté en caché tiene que seguir andando con el código nuevo.

## 6. Seguridad sin excepciones

**La regla.** El repo es público, así que no contiene nada que no pueda ver cualquiera, y el sitio solo corre su propio código.

**Por qué.** El historial ya tuvo que reescribirse una vez para sacar un correo personal.

**Cómo se cumple.**
- Ninguna página lleva código ni estilos incrustados: cada una tiene su `Content-Security-Policy` estricta.
- Ningún secreto en el repo. El secreto `PEPPER` vive solo en Cloudflare y se conserva al publicar el Worker (`keep_bindings: ["secret_text"]`); si se pierde, se invalidan todos los PIN.
- Los commits se firman con el correo `noreply` de GitHub. Nada de nombres reales, correos ni rutas de la compu.
- El servidor no guarda ni PIN ni pases, solo huellas. Bloquea cada vez por más tiempo ante errores, y desde un navegador solo deja que le hable el sitio.
- Antes de publicar, se revisa el cambio en busca de datos privados.

## 7. Simple y para el celular

**La regla.** HTML, CSS y JavaScript sin dependencias ni paso de compilación, pensados primero para el celular y en castellano rioplatense.

**Por qué.** Se mantiene casi siempre desde el celular. Cuanto menos piezas, menos se rompe.

**Cómo se cumple.**
- Nada de frameworks ni `npm install` para que el sitio ande.
- Las herramientas (`tools/`) usan Python y Node sin paquetes externos.
- Sin conexión no se pierde nada: el resultado queda en cola y se manda cuando vuelve la red.
- Se respeta "reducir movimiento" en las animaciones.

## 8. Nada se publica sin pruebas

**La regla.** Cada publicación pasa `node tools/probar.mjs`, y cada regla nueva o error corregido suma una prueba que lo detecte.

**Por qué.** Los errores que llegaron a los jugadores fueron justamente los que ninguna prueba miraba.

**Cómo se cumple.**
- Las pruebas corren en cada push (GitHub Actions); si fallan, se arregla antes de seguir.
- Un cambio que el jugador no puede probar antes de que entre en vigencia (como una regla que empieza mañana) se prueba simulando ese día.
- Las historias de usuario marcan cuáles tienen prueba automática y cuáles no.

## 9. La documentación va en el mismo cambio

**La regla.** Si cambia una regla, en el mismo commit cambian `docs/reglas.md`, la historia de usuario que corresponda y, si hace falta, el README.

**Por qué.** Si la documentación no está al día, no sirve para decidir.

**Cómo se cumple.**
- Si el código y la documentación no coinciden, manda el código, y la diferencia se corrige.

## 10. Decide Agus

**La regla.** Los cambios de reglas, de contenido, de jugadores o de esta constitución los aprueba Agus antes de publicarse.

**Por qué.** Es su juego y su duelo.

**Cómo se cumple.**
- Se propone, se muestra el efecto con números cuando se puede, y se espera el sí.
- Lo puramente técnico que no cambia nada para el jugador (pruebas, documentación, orden interno) se puede hacer sin preguntar, siempre que respete los principios 1 a 9.

---

## Antes de publicar

1. ¿Puede modificar una partida o un puntaje, o generar una injusticia? Si puede, no se publica así. ¿Qué categoría es (inmediato, medianoche o urgente)? Si es de medianoche, ¿tiene la fecha en el código y una prueba de que hoy no cambia?
2. ¿Borra o renombra algo guardado, en la base o en el celular? Si es así, se frena y se pregunta.
3. ¿Cambia el nombre de alguna página, archivo publicado, clave o acción del servidor? Si es así, se frena.
4. ¿Lo que el juego anuncia se calcula con la misma regla con la que valida?
5. ¿`node tools/probar.mjs` pasa? ¿Hay una prueba nueva para lo nuevo?
6. ¿Se subió el `?v=` de cada archivo cambiado en las páginas que lo cargan?
7. ¿El cambio tiene datos privados o secretos?
8. ¿Se actualizaron `reglas.md`, las historias y el README?
9. Si se toca el Worker: ¿se bajó lo publicado y se comparó con lo local, y se conservan `PEPPER` y la base?
10. ¿Se publica antes de la medianoche?

## Cómo se cambia esta constitución

- Cualquiera puede proponer un cambio; lo aprueba Agus.
- Cada cambio sube la versión:
  - **mayor** si se saca o se cambia el sentido de un principio;
  - **menor** si se suma un principio o una regla;
  - **parche** si se aclara la redacción.
- Cada versión anota su fecha.
- Si más adelante se usa Spec Kit, este archivo pasa a ser su `constitution.md`.
