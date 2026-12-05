// La polilla: comenta cada intento con cariño y bastante veneno.
// Nunca da pistas: solo opina sobre lo que los colores ya mostraron.
var Polilla = (function(){
  "use strict";

  // {Y} quien juega · {R} rival · {P} la palabra probada · {L} una letra · {N} un número · {W} la solución
  var F = {
    saludo: [
      "Buenas, {Y}. Vengo a mirar cómo sufrís.",
      "Llegó {Y}. Me acomodo los anteojos.",
      "Otra vez vos. Bueno, alguien tiene que entretenerme.",
      "Hoy tengo fe en vos. Poca, pero tengo.",
      "Me comí medio diccionario esperándote.",
      "Cinco letras, seis intentos. Hasta vos podés.",
      "Traje pochoclo. Dale, empezá.",
      "Vamos, {Y}. Sorprendeme. Para bien, digo.",
      "Leí todos los libros de la biblioteca. Vos, el menú del delivery.",
      "Respirá hondo. Yo ya me estoy riendo.",
      "Prometo no reírme. Mentira.",
      "Arrancamos. Yo tomo nota de cada error.",
      "Hola, {Y}. ¿Desayunaste? Porque pensar en ayunas no te va.",
      "Hoy la palabra es facilísima. Para mí.",
      "Me puse los anteojos de ver papelones. Cuando quieras.",
      "Tengo una bufanda de lana para morder si esto se pone tenso.",
      "Otro día, otra oportunidad de decepcionarme. Vamos."
    ],
    saludoRival: [
      "{R} ya la terminó. Sin presión, eh.",
      "{R} pasó por acá hace rato. Vos, tranqui.",
      "{R} ya jugó. Yo vi cómo le fue. No digo nada.",
      "Llegás tarde: {R} ya la resolvió. O no. Secreto.",
      "{R} ya hizo lo suyo. Ahora te toca hacer el ridículo a vos.",
      "{R} ya jugó y yo ya me reí. Te toca.",
      "Te cuento algo: {R} madrugó. Vos no."
    ],
    saludoPrimero: [
      "Sos la primera persona del día. Marcá la vara alta. O bajita, como te salga.",
      "Nadie jugó todavía. Podés equivocarte sin testigos. Bueno, estoy yo.",
      "Primera del día. El resto va a copiar tu cara de sufrimiento.",
      "Nadie jugó aún. Dejá un récord. Del tipo que sea."
    ],
    faltan: [
      "Son cinco letras. Usá los dedos de una mano.",
      "¿Y las demás letras? ¿Te las comiste vos?",
      "Te faltan letras. Y a mí, paciencia.",
      "Cinco. C-I-N-C-O. Contalas conmigo.",
      "Una palabra entera, por favor. No un adelanto.",
      "Eso no es una palabra, es un borrador."
    ],
    invalida: [
      "¿{P}? Eso no existe ni en tus sueños.",
      "Revisé tres diccionarios. {P} no está en ninguno.",
      "{P}. Lindo invento. Patentalo.",
      "Yo como palabras. Esa no la tengo en el menú.",
      "{P} no es una palabra, es un estornudo.",
      "¿{P}? Te creo que en tu casa se dice así.",
      "Eso lo escribiste con el codo.",
      "La RAE te manda saludos. Y una denuncia.",
      "{P}: cinco letras y ningún sentido.",
      "Inventar palabras no vale. Bueno, vale, pero no anda.",
      "¿Teclado nuevo? Porque eso no es castellano.",
      "No, {P} no. Probá con una que exista.",
      "Me atraganté con {P}. Escupila.",
      "{P}. Suena a remedio para la tos.",
      "Eso es un nombre de planeta, no una palabra.",
      "¿{P}? Hasta el corrector se ríe."
    ],
    repetida: [
      "¿{P} otra vez? Los colores no van a cambiar.",
      "Ya probaste {P}. Tenés memoria de polilla. Y yo me ofendo.",
      "Repetir {P} no es estrategia, es terquedad.",
      "{P}, la secuela. Peor que la primera."
    ],
    nada: [
      "Cinco grises. Eso requiere talento.",
      "Ni una. Ni de casualidad. Admirable.",
      "Felicitaciones: descartaste cinco letras. Era la idea, ¿no? ¿No?",
      "Todo gris. Como tu futuro en este juego.",
      "Cero. Hasta yo, que soy polilla, embocaba alguna.",
      "Gris, gris, gris, gris, gris. Qué paleta.",
      "{P}. Ninguna sirve. Mirá el lado bueno: ahora sabés más.",
      "Ni tibio. Helado.",
      "Esto parece un apagón. Ni una luz.",
      "Si la idea era no acertar nada, salió perfecto.",
      "Cinco letras al tacho. Reciclar es importante.",
      "{P} no tiene nada que ver. Absolutamente nada."
    ],
    nadaPrimera: [
      "Arranque frío. Muy frío. Polar.",
      "Buen comienzo para descartar. Malísimo para todo lo demás.",
      "Primera y en blanco. Un clásico.",
      "Mirá cuántas letras menos para pensar. Te hiciste un favor.",
      "Cero de cinco en la primera. Prometedor. Para mí, que me río."
    ],
    vocales: [
      "{P}, la jugada de manual. Muy original.",
      "Todas vocales. Estratégico. Y aburrido.",
      "Arrancar con vocales: lo que haría cualquiera. Vos sos cualquiera.",
      "{P}. Ok, la táctica del ahorro. Veamos si rinde."
    ],
    enie: [
      "Una Ñ. Patriota.",
      "¿Ñ? Me gusta. Muy de acá.",
      "Ñ en el intento. Puntos por estilo, no por acierto."
    ],
    amarillos: [
      "Todo amarillo. Están, pero no ahí. Como vos en las reuniones.",
      "{N} en la palabra y ninguna en su lugar. Desordenado, ¿eh?",
      "Amarillo es 'casi'. Vos sos 'casi' profesional.",
      "Tenés las piezas. Te falta armar el rompecabezas.",
      "Las letras están. La puntería, no.",
      "Amarillo: la palabra te guiña el ojo. Mirala.",
      "Vas bien, pero en el orden equivocado. Como las medias arriba de los zapatos.",
      "Encontraste letras. Ahora encontrales casa.",
      "Mucho amarillo. Parece un patio de jardín de infantes."
    ],
    unVerde: [
      "Una verde. Algo es algo.",
      "Uno de cinco. Si fuera examen, desaprobado.",
      "Una en su lugar. Las otras cuatro están de vacaciones.",
      "Un verde. No te emociones.",
      "Bien, una. Faltan cuatro. Nomás.",
      "Arrancó la cosecha. Muy de a poquito.",
      "Una letrita verde. Te la enmarco.",
      "Un acierto. Que no se te suba a la cabeza."
    ],
    variosVerdes: [
      "{N} verdes. Ya olés la palabra.",
      "Ahí vamos. Te estás poniendo peligroso.",
      "{N} en su lugar. Casi me preocupo.",
      "Ojo que vas encaminado. No lo arruines.",
      "Mitad de camino. La parte fácil, obvio.",
      "{N} verdes. Me saqué los anteojos para ver mejor.",
      "Esto se pone interesante. Traigan más pochoclo.",
      "Bien. No te lo voy a decir dos veces. Bien.",
      "{N} verdes. ¿Quién te está soplando?"
    ],
    casi: [
      "Cuatro verdes. No la arruines ahora.",
      "Una letra. UNA. Te veo transpirar.",
      "Estás a una letra de la gloria. O del ridículo.",
      "Cuatro de cinco. El abecedario entero te mira.",
      "Una sola letra. Elegí bien, que yo me río igual.",
      "Tan cerca que da vergüenza ajena.",
      "Cuatro verdes y una incógnita. Qué nervios. Tuyos, no míos."
    ],
    descartada: [
      "La {L} ya te dijo que no. Superalo.",
      "¿Otra vez la {L}? Esa relación no va más.",
      "La {L} estaba descartada. Leer los colores es gratis.",
      "Insistir con la {L} no la va a hacer aparecer.",
      "La {L} es gris. Gris significa 'no'. De nada.",
      "Te encanta la {L}, eh. A la palabra no.",
      "Repetiste la {L}. Yo también repito: no está.",
      "La {L} ya fue eliminada. Dejala descansar.",
      "La {L} otra vez. ¿Le debés plata?",
      "Mirá el teclado: la {L} está apagada. Por algo."
    ],
    verdePerdido: [
      "Tenías la {L} en su lugar y la sacaste. ¿Por qué sos así?",
      "La {L} verde te esperaba. La abandonaste.",
      "Soltaste una verde. Eso no se hace.",
      "La {L} estaba perfecta ahí. Perfecta. Y la moviste.",
      "Tenías un verde y lo tiraste. Generosidad pura.",
      "¿Dónde quedó la {L}? Estaba tan bien..."
    ],
    amarilloMismoLugar: [
      "La {L} ahí ya era amarilla. Sigue sin ir ahí.",
      "Otra vez la {L} en el mismo lugar. Moverla también es una opción.",
      "La {L} está, pero NO ahí. Te lo dijo el amarillo.",
      "Pusiste la {L} donde ya sabías que no iba. Valentía.",
      "La {L} quiere mudarse. Dejala."
    ],
    ultimo: [
      "Último intento. Sin presión. Bueno, toda la presión.",
      "Queda una. Yo ya preparo el pañuelo.",
      "Última bala. Apuntá bien.",
      "Sexto intento. La historia te mira.",
      "Una más y se terminó. Tranqui, mañana hay revancha.",
      "Me estoy mordiendo la bufanda. Dale."
    ],
    gano1: [
      "¿En el primero? Sospechoso. Muy sospechoso.",
      "Primer intento. ¿Quién te pasó la palabra?",
      "Hola, vidente.",
      "No tengo nada para burlarme. Odio esto.",
      "En uno. Voy a revisar las cámaras."
    ],
    gano2: [
      "En dos. Bueno, está bien. No lo voy a repetir.",
      "Dos intentos. Te salió de suerte, admitilo.",
      "Rápido. Demasiado. Me quedé sin chistes.",
      "En dos. Te odio un poquito."
    ],
    gano3: [
      "En tres. Respetable. Me duele admitirlo.",
      "Tres intentos. Ok, hoy no te jodo. Mucho.",
      "Tres. Ni brillante ni papelón.",
      "En tres. Te doy una palmadita. Con el ala."
    ],
    gano4: [
      "Cuatro. Lo normal. Sos normal. Felicitaciones.",
      "En cuatro. Ni frío ni calor.",
      "La sacaste en cuatro. Aplausos tibios.",
      "Cuatro intentos. Del montón, pero del montón que gana."
    ],
    gano5: [
      "En cinco. Sufriste, pero llegaste.",
      "Cinco intentos. Hubo drama, eh.",
      "Raspando. Pero vale.",
      "En cinco. La próxima, sin tanta novela."
    ],
    gano6: [
      "En el sexto. ¿Te gusta el suspenso?",
      "Sobraba tiempo, ¿eh?",
      "Al límite. Casi me como una bufanda de los nervios.",
      "En el último. Mi corazoncito de polilla no aguanta.",
      "Sexto intento. Ganaste, pero con olor a milagro."
    ],
    perdio: [
      "Era {W}. Estaba ahí, frente a tus ojos.",
      "{W}. Seis intentos y nada. Mañana será otro día.",
      "No pasa nada. Bueno, sí: perdiste.",
      "Era {W}. Te la dejo de tarea.",
      "{W}. Hasta un libro cerrado la sacaba.",
      "Perdiste con {W}. La voy a enmarcar.",
      "Era {W}. Andá a leer un poco, que hace bien.",
      "Seis tiros, cero goles. Era {W}."
    ],
    mejor: [
      "Le ganaste a {R}. Mandale captura, sin piedad.",
      "{R} necesitó más intentos. Yo no digo nada. Bueno, sí: jaja.",
      "Mejor que {R}. Disfrutalo, que mañana no sé.",
      "Hoy el diccionario es tuyo. {R}, que mire y aprenda.",
      "Le pasaste el trapo a {R}. Avisale, por las dudas."
    ],
    peor: [
      "{R} la sacó en menos. Te lo digo con cariño: perdiste.",
      "{R} te pasó el trapo hoy.",
      "{R} lo hizo en menos intentos. Duele, ¿no?",
      "Hoy gana {R}. Te espero mañana para la revancha.",
      "{R} te ganó. No llores, que se corre la tinta."
    ],
    igual: [
      "Empate con {R}. Aburrido, pero justo.",
      "Igual que {R}. Están hechos el uno para el otro.",
      "Mismo resultado que {R}. Nadie se ríe de nadie. Excepto yo.",
      "Empate con {R}. Desempaten mañana."
    ],
    sinRivales: [
      "Nadie más jugó todavía. Mandales el resultado y que sufran.",
      "Sos la primera persona en terminar. Que los demás te persigan.",
      "Todavía no jugó nadie más. Presioná un poquito."
    ],
    practica: [
      "Modo práctica. Acá nadie te ve. Bueno, yo sí.",
      "Práctica. Equivocate tranqui, que no cuenta. Igual me río.",
      "Entrenamiento. La palabra es siempre la misma y aun así te puede costar.",
      "Práctica, ¿eh? Muy bien. Los grandes también entrenan. Vos, más."
    ],
    hub: [
      "¿A cuál le vas a fallar primero, {Y}?",
      "Cinco juegos, {Y}. Cinco oportunidades de hacer papelones.",
      "Bienvenido a mi casa. Limpiate los pies y elegí uno.",
      "Elegí tranqui. Yo ya elegí reírme de todos.",
      "Menú del día: palabras, escaleras y luces. Y tu orgullo."
    ],
    escSaludo: [
      "Una letra por vez. Como subir escaleras, pero pensando.",
      "De arriba abajo. Si te caés, yo vuelo.",
      "Cambiá una letra y que siga siendo palabra. Mirá qué exigencia."
    ],
    escInvalida: [
      "{P} no existe. Ese escalón está podrido.",
      "¿{P}? Pisaste en el aire.",
      "{P} la inventaste recién. Se nota."
    ],
    escAtras: [
      "Para atrás. La escalera también baja, parece.",
      "Deshacer es gratis para el ego, no para la cuenta."
    ],
    escVuelta: [
      "Por {P} ya pasaste. Estás dando vueltas.",
      "Otra vez {P}. Esto es una escalera, no una calesita."
    ],
    escCerca: [
      "Cuatro letras en su lugar. No te tropieces ahora.",
      "Estás a un escaloncito. Hasta yo lo veo."
    ],
    escIdeal: [
      "Por el camino justo. ¿Lo tenías anotado?",
      "Ni un paso de más. Qué fastidio."
    ],
    escMas: [
      "Llegaste. Por la ruta turística, pero llegaste.",
      "Había un camino más corto. Y vos paseando."
    ],
    escRendido: [
      "Te bajaste de la escalera. Entiendo, daba vértigo.",
      "Rendirse también es un paso. Para atrás."
    ],
    sieSaludo: [
      "Siete letras, noventa segundos. Respirá después.",
      "A juntar palabras. Rápido, que me aburro.",
      "Mezclá sin miedo. Peor no te puede ir."
    ],
    sieSiete: [
      "¡Las siete! Me atraganté con una pelusa.",
      "Usaste todas. ¿Quién sos y qué hiciste con {Y}?"
    ],
    sieNo: [
      "{P} no entra en el diccionario. Ni empujando.",
      "{P}. Muy creativo. No.",
      "¿{P}? Guardala para tus memorias."
    ],
    sieRepetida: [
      "{P} ya la tenías. No pago doble.",
      "Repetida. Como tus excusas."
    ],
    sieFinBien: [
      "Cosecha digna. Te dejo dormir en el diccionario.",
      "Bastante bien. No se lo digas a nadie.",
      "Mirá cuántas palabras. Hasta parece que leés."
    ],
    sieFinPoco: [
      "Noventa segundos para eso. Las polillas vivimos poco, no me hagas perderlos.",
      "Cortita la lista. Como el vocabulario.",
      "Había muchas más. Estaban ahí, mirándote."
    ],
    memSaludo: [
      "Mirá las lámparas y repetí. Lo de mirar lámparas me sale natural.",
      "Memoria de polilla. Vos dirás que es poca; probá.",
      "Prestá atención. Una sola vez que pestañees y chau."
    ],
    memRonda: [
      "Bien. Va una más.",
      "¿Te acordás de todo? Sospechoso.",
      "Seguís en pie. Subo la apuesta.",
      "{N} luces. Ya estás sudando."
    ],
    memCorto: [
      "{N} luces. Un pez dorado te gana.",
      "Se te apagó rápido la lamparita.",
      "{N}. Anotátelo, así no te lo olvidás también."
    ],
    memMedio: [
      "{N} luces. Memoria de persona promedio. Felicitaciones, supongo.",
      "Nada mal: {N}. Tampoco para un monumento."
    ],
    memLargo: [
      "{N} luces. Me das un poco de miedo.",
      "{N}. ¿Tenés un cuaderno escondido?"
    ],
    ganaA: [
      "Le ganaste a {R}. Mandale captura, sin piedad.",
      "Mejor que {R}. Disfrutalo, que mañana no sé."
    ],
    pierdeA: [
      "{R} te pasó el trapo en esta.",
      "Gana {R}. Te espero mañana para la revancha."
    ],
    empateA: [
      "Empate con {R}. Aburrido, pero justo.",
      "Igual que {R}. Desempaten mañana."
    ],
    cubSaludo: [
      "Cubos. Los de atrás también cuentan, aunque se hagan los tímidos.",
      "Mirá rápido y contá. Con los dedos no llegás.",
      "Ocho pilas. Yo las conté todas, pero tengo ojos compuestos."
    ],
    cubExacto: [
      "{N} justos. ¿Hiciste trampa con la mirada?",
      "Exacto. Qué molesto.",
      "Clavado. Dejame algo para criticar."
    ],
    cubMenos: [
      "Te faltaron {N}. Los escondidos existen igual.",
      "Contaste solo lo que se ve. Típico.",
      "Abajo también hay cubos, genio."
    ],
    cubMas: [
      "Te sobraron {N}. ¿De dónde los sacaste?",
      "Inventaste cubos. Arquitectura creativa.",
      "De más: {N}. Veías doble."
    ],
    cubFinBien: [
      "{N} exactas. Tenés ojo, lo admito con dolor.",
      "Muy bien contado. Podrías apilar libros para mí."
    ],
    cubFinMal: [
      "Exactas: {N}. Los cubos se rieron primero.",
      "Contar no era lo tuyo hoy. Mañana traé ábaco."
    ],
    callarse: [
      "Bueno, me callo. Si me extrañás, tocame.",
      "Ok, silencio. Igual te estoy mirando."
    ],
    volver: [
      "Volví. ¿Me extrañaste? Obvio.",
      "Ya estoy acá de nuevo. Sufrí en silencio, ¿no?"
    ]
  };

  var silencio = leer("polilla-silencio") === true;
  var caja, texto, reloj, interactuo = false, finales = {}; // caja: la barra de arriba

  function leer(k){ try{ return JSON.parse(localStorage.getItem("wordle-es-" + k)); }catch(e){ return null; } }
  function escribir(k, v){ try{ localStorage.setItem("wordle-es-" + k, JSON.stringify(v)); }catch(e){} }

  // Elige una frase de la categoría sin repetir las últimas que dijo.
  function frase(cat, vars){
    var lista = F[cat], vistas = leer("polilla-vistas") || [];
    var libres = lista.filter(function(f){ return vistas.indexOf(f) < 0; });
    var f = (libres.length ? libres : lista)[Math.floor(Math.random() * (libres.length || lista.length))];
    escribir("polilla-vistas", vistas.concat(f).slice(-60));
    return f.replace(/\{(\w)\}/g, function(m, k){ return vars && vars[k] !== undefined ? vars[k] : m; });
  }

  function dibujo(){
    return '<svg viewBox="0 0 64 64" aria-hidden="true">' +
      '<g class="alas">' +
        '<path d="M30 30C22 14 6 12 4 22c-2 9 9 15 26 12Z" fill="#cbbf9f"/>' +
        '<path d="M34 30C42 14 58 12 60 22c2 9-9 15-26 12Z" fill="#cbbf9f"/>' +
        '<path d="M30 36C20 38 10 46 14 53c4 6 13-2 17-12Z" fill="#b3a684"/>' +
        '<path d="M34 36C44 38 54 46 50 53c-4 6-13-2-17-12Z" fill="#b3a684"/>' +
        '<circle cx="15" cy="23" r="3.2" fill="#8f8162"/><circle cx="49" cy="23" r="3.2" fill="#8f8162"/>' +
      '</g>' +
      '<ellipse cx="32" cy="39" rx="5.5" ry="13" fill="#6e604a"/>' +
      '<path d="M28.5 34h7M28 39h8M28.5 44h7" stroke="#5a4e3b" stroke-width="1.2" stroke-linecap="round"/>' +
      '<path d="M29 15c-2-5-5-8-9-9M35 15c2-5 5-8 9-9" fill="none" stroke="#6e604a" stroke-width="1.6" stroke-linecap="round"/>' +
      '<circle cx="20" cy="6" r="1.8" fill="#6e604a"/><circle cx="44" cy="6" r="1.8" fill="#6e604a"/>' +
      '<circle cx="32" cy="22" r="9" fill="#857457"/>' +
      '<circle cx="28" cy="21" r="3.6" fill="#f6f6f4" stroke="#19191b" stroke-width="1.4"/>' +
      '<circle cx="36" cy="21" r="3.6" fill="#f6f6f4" stroke="#19191b" stroke-width="1.4"/>' +
      '<path d="M31.6 21h0.8" stroke="#19191b" stroke-width="1.4"/>' +
      '<circle class="ojo" cx="28.6" cy="21.4" r="1.4" fill="#19191b"/><circle class="ojo" cx="36.6" cy="21.4" r="1.4" fill="#19191b"/>' +
      '<path class="parpado" d="M25.6 21.4q2.4 1.6 4.8 0M33.6 21.4q2.4 1.6 4.8 0" fill="none" stroke="#19191b" stroke-width="1.3" stroke-linecap="round"/>' +
      '<path d="M29 26.5c1.6 1.3 4.5 1.3 6.4-0.6" fill="none" stroke="#19191b" stroke-width="1.3" stroke-linecap="round"/>' +
    '</svg>';
  }

  function mostrar(t){
    texto.textContent = t;
    caja.classList.remove("hablando");
    void caja.offsetWidth; // reinicia la entrada si ya estaba hablando
    caja.classList.add("hablando");
    clearTimeout(reloj);
    reloj = setTimeout(callar, 2800 + t.length * 55);
  }
  function callar(){
    clearTimeout(reloj);
    if(caja) caja.classList.remove("hablando");
  }
  function decir(cat, vars){
    if(silencio || !caja) return false;
    mostrar(frase(cat, vars));
    return true;
  }

  function marcarSilencio(){
    caja.classList.toggle("callada", silencio);
    var bicho = caja.querySelector(".bicho");
    bicho.setAttribute("aria-label", silencio ? "Despertar a la polilla" : "Callar a la polilla");
    var b = document.getElementById("moth-toggle");
    if(b) b.textContent = silencio ? "Despertar a la polilla" : "Callar a la polilla";
  }

  function alternar(){
    if(silencio){
      silencio = false; escribir("polilla-silencio", false);
      decir("volver");
    } else {
      silencio = true; escribir("polilla-silencio", true);
      mostrar(frase("callarse"));
    }
    marcarSilencio();
    return silencio;
  }

  // Opina sobre un intento ya revelado. info: guess, result, row y lo sabido antes de este intento.
  function reaccionar(info){
    var g = info.guess, res = info.result, i, j;
    var verdes = res.filter(function(s){ return s === "correct"; }).length;
    var amarillos = res.filter(function(s){ return s === "present"; }).length;
    if(info.antes.indexOf(g) >= 0) return decir("repetida", {P:g});
    if(verdes === 4) return decir("casi");
    for(i = 0; i < g.length; i++){
      if(info.teclas[g[i]] === "absent") return decir("descartada", {L:g[i]});
    }
    for(j = 0; j < info.antes.length; j++){
      for(i = 0; i < g.length; i++){
        if(info.colores[j][i] === "correct" && g[i] !== info.antes[j][i]) return decir("verdePerdido", {L:info.antes[j][i]});
      }
    }
    if(info.row === 4) return decir("ultimo");
    for(j = 0; j < info.antes.length; j++){
      for(i = 0; i < g.length; i++){
        if(info.colores[j][i] === "present" && g[i] === info.antes[j][i]) return decir("amarilloMismoLugar", {L:g[i]});
      }
    }
    var vocales = "AEIOU".split("").filter(function(v){ return g.indexOf(v) >= 0; }).length;
    if(info.row === 0 && vocales >= 3) return decir("vocales", {P:g});
    if(g.indexOf("Ñ") >= 0 && Math.random() < 0.5) return decir("enie");
    if(!verdes && !amarillos) return decir(info.row === 0 ? "nadaPrimera" : "nada", {P:g});
    if(!verdes) return decir("amarillos", {N:amarillos});
    if(verdes === 1) return decir("unVerde");
    return decir("variosVerdes", {N:verdes});
  }

  // Saludo al empezar el día. Espera un momento los datos del marcador para picantear con el rival.
  function saludar(nombre, datosPromesa){
    if(silencio) return;
    var hecho = false;
    function hablar(cat, vars){ if(hecho || interactuo) return; hecho = true; decir(cat, vars); }
    var plazo = setTimeout(function(){ hablar("saludo", {Y:nombre}); }, 2500);
    datosPromesa.then(function(d){
      clearTimeout(plazo);
      var otros = d ? d.partidas.filter(function(p){ return p.dia === d.hoy && p.nombre !== nombre; }) : [];
      if(otros.length) hablar("saludoRival", {R:otros[Math.floor(Math.random() * otros.length)].nombre});
      else if(d && Math.random() < 0.5) hablar("saludoPrimero");
      else hablar("saludo", {Y:nombre});
    });
  }

  // Línea de la polilla en el resultado final.
  function final(caja2, gano, intentos, palabra){
    caja2.hidden = silencio;
    if(silencio) return;
    if(!caja2.firstChild){
      caja2.innerHTML = dibujo();
      caja2.appendChild(document.createElement("div"));
    }
    var textos = caja2.lastChild;
    var clave = gano ? "gano" + intentos : "perdio";
    finales[clave] = finales[clave] || frase(clave, {W:palabra});
    textos.textContent = "";
    var p = document.createElement("p");
    p.textContent = finales[clave];
    textos.appendChild(p);
  }

  // Comentario suelto dentro de un resultado (caja con el dibujo y una o más líneas).
  function linea(caja2, cat, vars){
    caja2.hidden = silencio;
    if(silencio) return;
    if(!caja2.firstChild){
      caja2.innerHTML = dibujo();
      caja2.appendChild(document.createElement("div"));
    }
    var clave = cat + JSON.stringify(vars || {});
    finales[clave] = finales[clave] || frase(cat, vars);
    var textos = caja2.lastChild;
    if([].some.call(textos.children, function(p){ return p.textContent === finales[clave]; })) return;
    var p = document.createElement("p");
    p.textContent = finales[clave];
    textos.appendChild(p);
  }

  function puntaje(p){ return p.gano ? p.intentos : 7; }
  function rival(caja2, d, nombre){
    if(silencio || !d || caja2.hidden) return;
    var hoy = d.partidas.filter(function(p){ return p.dia === d.hoy && p.intentos !== null; });
    var mia = hoy.filter(function(p){ return p.nombre === nombre; })[0];
    if(!mia) return;
    var otros = hoy.filter(function(p){ return p.nombre !== nombre; });
    var cat, vars = {};
    if(!otros.length){
      cat = "sinRivales";
    } else {
      var mejor = otros.reduce(function(a, b){ return puntaje(b) < puntaje(a) ? b : a; });
      vars.R = mejor.nombre;
      cat = puntaje(mia) < puntaje(mejor) ? "mejor" : puntaje(mia) > puntaje(mejor) ? "peor" : "igual";
    }
    finales[cat] = finales[cat] || frase(cat, vars);
    var textos = caja2.lastChild;
    if(textos.children.length > 1) textos.removeChild(textos.lastChild);
    var p = document.createElement("p");
    p.textContent = finales[cat];
    textos.appendChild(p);
  }

  return {
    iniciar: function(barra){
      caja = barra;
      var bicho = document.createElement("button");
      bicho.type = "button";
      bicho.className = "bicho";
      bicho.innerHTML = dibujo();
      bicho.addEventListener("click", alternar);
      document.getElementById("moth-slot").replaceWith(bicho);
      texto = document.createElement("p");
      texto.className = "dicho";
      texto.setAttribute("role", "status");
      texto.addEventListener("click", callar);
      var cola = document.createElement("span");
      cola.className = "cola";
      cola.setAttribute("aria-hidden", "true");
      caja.appendChild(cola);
      caja.appendChild(texto);
      var b = document.getElementById("moth-toggle");
      if(b) b.addEventListener("click", alternar);
      marcarSilencio();
    },
    decir: decir,
    callar: function(){ interactuo = true; callar(); },
    reaccionar: reaccionar,
    saludar: saludar,
    final: final,
    linea: linea,
    rival: rival
  };
})();
