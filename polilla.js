// El acompañante del día: Polilla, Sapo, Gato, Pulpo o, desde el 9/12/2026, León (dibujos y frases en bichos.js).
// Comenta cada jugada sin dar pistas, vive solo cuando no tocás nada y reacciona si lo tocás.
// Se llama Polilla por compatibilidad: los juegos usan Polilla.decir, Polilla.callar, etc.
var Polilla = (function(){
  "use strict";

  var DIA = Marcador.dia;
  var INICIO = 339; // 5/12/2026: primer día con acompañantes, y ese día sin polilla
  var CON_LEON = 343; // 9/12/2026: se suma el León
  var CUATRO = ["polilla", "sapo", "gato", "pulpo"];
  var TODOS = CUATRO.concat("leon");
  var ORDEN = DIA >= CON_LEON ? TODOS : CUATRO; // los que están hoy en la ruleta
  var practica = /[?&]practica(&|=|$)/.test(location.search);
  var calma = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : {matches:false};

  // Qué ánimo pone cada situación. Lo que no figura es "habla".
  var ANIMO = {};
  function grupo(animo, lista){ lista.split(" ").forEach(function(c){ ANIMO[c] = animo; }); }
  grupo("mal", "nada nadaPrimera invalida escInvalida escRendido sieNo sieFinPoco memCorto cubFinMal");
  grupo("ups", "faltan repetida descartada verdePerdido amarilloMismoLugar escAtras escVuelta escMas sieRepetida cubMenos cubMas");
  grupo("bien", "vocales enie amarillos unVerde variosVerdes memRonda memMedio");
  grupo("nervio", "casi ultimo escCerca");
  grupo("gana", "gano1 gano2 gano3 gano4 gano5 gano6 mejor ganaA escIdeal sieSiete sieFinBien memLargo cubExacto cubFinBien");
  grupo("pierde", "perdio peor pierdeA");
  grupo("mira", "aburrido");
  grupo("bostezo", "bostezo");
  grupo("susto", "despertar");
  var SALUDOS = "saludo saludoRival saludoPrimero hub escSaludo sieSaludo memSaludo cubSaludo".split(" ");

  // Cara de cada ánimo: [ojos, boca, sonido]. Sin entrada: la cara de siempre.
  var CARAS = {
    polilla:{habla:["abiertos","sonrisa"], bien:["sobra","sonrisa"], ups:["sobra","recta"], mal:["felices","risa","ji ji ji"],
      nervio:["chicos","tiembla"], gana:["sobra","recta"], pierde:["felices","risa","JI JI JI"], mira:["abiertos","recta"],
      bostezo:["cerrados","o"], duerme:["cerrados","recta"], susto:["chicos","o"], toque1:["chicos","o"],
      toque2:["felices","sonrisa"], toque3:["cerrados","recta","hmpf"], golpe:["cerrados","o","¡plaf!"]},
    sapo:{habla:["abiertos","sonrisa"], bien:["felices","sonrisa"], ups:["abiertos","recta","mmm..."], mal:["abiertos","recta","mmm..."],
      nervio:["abiertos","recta"], gana:["felices","abierta","croac"], pierde:["abiertos","recta"], mira:["abiertos","recta"],
      bostezo:["cerrados","o","uaaah"], duerme:["cerrados","recta"], susto:["chicos","o"], toque1:["chicos","sonrisa"],
      toque2:["felices","abierta"], toque3:["felices","sonrisa","croac"]},
    gato:{habla:["abiertos","abierta"], bien:["abiertos","sonrisa"], ups:["cerrados","recta"], mal:["cerrados","recta","Hmpf."],
      nervio:["chicos","recta"], gana:["cerrados","recta","Hmpf."], pierde:["felices","sonrisa","Prrr."], mira:["cerrados","sonrisa"],
      bostezo:["cerrados","o"], duerme:["cerrados","sonrisa","prrr"], susto:["chicos","abierta"], toque1:["cerrados","sonrisa"],
      toque2:["felices","sonrisa","Prrr."], toque3:["chicos","abierta","¡Ñac!"]},
    pulpo:{habla:["abiertos","tiembla"], bien:["abiertos","sonrisa"], ups:["chicos","tiembla"], mal:["chicos","o","¡blup!"],
      nervio:["chicos","tiembla","pum pum pum"], gana:["felices","abierta","ji... ay... jeje"], pierde:["abiertos","tiembla"],
      mira:["abiertos","tiembla"], bostezo:["cerrados","o"], duerme:["cerrados","tiembla","blub"], susto:["chicos","o","¡blup!"],
      toque1:["chicos","o","¡blup!"], toque2:["felices","sonrisa","jeje"], toque3:["cerrados","sonrisa"]},
    leon:{habla:["abiertos","abierta"], bien:["felices","sonrisa"], ups:["chicos","recta"], mal:["chicos","tiembla","uff"],
      nervio:["chicos","tiembla"], gana:["sobra","abierta","¡MASIVO!"], pierde:["cerrados","recta"], mira:["abiertos","sonrisa"],
      bostezo:["cerrados","o"], duerme:["cerrados","recta"], susto:["chicos","o","¡MA!"], toque1:["chicos","o"],
      toque2:["felices","sonrisa"], toque3:["sobra","sonrisa","link en bio"]}
  };

  var silencio = leer("polilla-silencio") === true;
  var caja, texto, boton, zz, reloj, relojAnimo, relojPendiente, relojToques;
  var actual = null, jugador = null, animo = null, finales = {};
  var interactuo = false, ruletaAbierta = false, pendiente = null, saludoHecho = false, ausenciaPendiente = false;
  var quieto = 0, oculto = 0, toques = 0, porToque = false;

  function leer(k){ try{ return JSON.parse(localStorage.getItem("wordle-es-" + k)); }catch(e){ return null; } }
  function escribir(k, v){ try{ localStorage.setItem("wordle-es-" + k, JSON.stringify(v)); }catch(e){} }
  function registro(){ return (jugador && leer("bicho-" + jugador)) || {}; }
  function anotar(campo, valor){
    if(!jugador || practica) return;
    var r = registro();
    r[campo] = valor;
    escribir("bicho-" + jugador, r);
  }

  // ---------- Sorteo del día ----------
  function hash(s){
    var h = 2166136261;
    for(var i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function azar(semilla){
    var a = semilla >>> 0;
    return function(){
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  // Por tandas del largo de la lista: salen todos, mezclados, y nunca el mismo dos días seguidos.
  function porTandas(base, d, inicio, lista, previo){
    var n = lista.length;
    for(var k = 0; ; k++){
      var desde = inicio + n * k, r = azar(base + 7919 * (k + 1)), p = lista.slice();
      for(var i = n - 1; i > 0; i--){ var j = Math.floor(r() * (i + 1)), x = p[i]; p[i] = p[j]; p[j] = x; }
      if(p[0] === previo) p.push(p.shift());
      if(d < desde + n) return p[d - desde];
      previo = p[n - 1];
    }
  }
  function bichoDe(nombre, d){
    var base = hash(String(nombre));
    if(d >= CON_LEON) return porTandas(base, d, CON_LEON, TODOS, bichoDe(nombre, CON_LEON - 1));
    var previo = ["sapo", "gato", "pulpo"][Math.floor(azar(base ^ 0x9E3779B9)() * 3)];
    return d <= INICIO ? previo : porTandas(base, d, INICIO + 1, CUATRO, previo);
  }
  function sesion(){ var s = leer("sesion"); return s && s.nombre; }

  function B(){ return BICHOS[actual]; }
  function quien(){ var b = B(); return b.art + " " + b.nombre; }
  function Quien(){ var q = quien(); return q.charAt(0).toUpperCase() + q.slice(1); }

  // ---------- Frases ----------
  // Elige sin repetir las últimas dichas y descarta las que piden datos que no hay.
  function frase(cat, vars, indice){
    var lista = (B().frases[cat] || []).filter(function(f){
      return (f.match(/\{\w\}/g) || []).every(function(m){ return vars && vars[m.charAt(1)] !== undefined && vars[m.charAt(1)] !== null; });
    });
    if(!lista.length) return null;
    var f;
    if(indice !== undefined) f = lista[indice % lista.length];
    else {
      var vistas = leer("polilla-vistas") || [];
      var libres = lista.filter(function(x){ return vistas.indexOf(x) < 0; });
      var de = libres.length ? libres : lista;
      f = de[Math.floor(Math.random() * de.length)];
      escribir("polilla-vistas", vistas.concat(f).slice(-60));
    }
    return f.replace(/\{(\w)\}/g, function(m, k){ return vars[k]; });
  }

  // Momento del día para "hora": madrugada, mañana, siesta, noche. Fuera de eso, nada.
  function momento(){
    var h = new Date().getHours();
    return h < 6 ? 0 : h >= 6 && h < 11 ? 1 : h >= 13 && h < 17 ? 2 : h >= 21 ? 3 : -1;
  }
  // El primer saludo del día puede cambiarse por la vuelta tras días sin venir, o por la hora.
  function especial(cat){
    if(SALUDOS.indexOf(cat) < 0 || saludoHecho) return null;
    saludoHecho = true;
    if(!jugador) return null;
    var r = registro();
    if(ausenciaPendiente && r.ausencia !== DIA){ anotar("ausencia", DIA); return ["ausencia"]; }
    var m = momento(), horas = B().frases.hora;
    if(m >= 0 && r.hora !== DIA && Math.random() < 0.3){
      anotar("hora", DIA);
      return ["hora", horas.length === 4 ? m : undefined];
    }
    return null;
  }

  // ---------- Cuerpo ----------
  function sonido(t){
    var s = document.createElement("span");
    s.className = "sonido";
    s.setAttribute("aria-hidden", "true");
    s.textContent = t;
    caja.appendChild(s);
    setTimeout(function(){ s.remove(); }, 1900);
  }
  function ponerAnimo(m, ms){
    if(!boton || !actual) return;
    var c = CARAS[actual][m] || CARAS[actual].habla;
    boton.className = "bicho b-" + actual;
    void boton.offsetWidth; // reinicia la animación si se repite el ánimo
    boton.classList.add("m-" + m);
    boton.setAttribute("data-ojos", c[0]);
    boton.setAttribute("data-boca", c[1]);
    caja.classList.toggle("durmiendo", m === "duerme");
    animo = m;
    if(c[2] && !silencio) sonido(c[2]); // callado: solo gestos
    clearTimeout(relojAnimo);
    if(ms) relojAnimo = setTimeout(reposo, ms);
  }
  function reposo(){
    clearTimeout(relojAnimo);
    if(!boton || !actual) return;
    boton.className = "bicho b-" + actual;
    boton.removeAttribute("data-ojos");
    boton.removeAttribute("data-boca");
    caja.classList.remove("durmiendo");
    animo = null;
  }
  function parpadear(){
    if(!boton || animo || ruletaAbierta || document.hidden) return;
    boton.classList.add("parpadea");
    setTimeout(function(){ boton.classList.remove("parpadea"); }, 150);
  }

  // ---------- Hablar ----------
  function mostrar(t, m){
    texto.textContent = t;
    caja.classList.remove("hablando");
    void caja.offsetWidth; // reinicia la entrada si ya estaba hablando
    caja.classList.add("hablando");
    var dura = (2800 + t.length * 55) * (actual === "sapo" ? 1.3 : 1);
    ponerAnimo(m, dura);
    clearTimeout(reloj);
    reloj = setTimeout(callar, dura);
  }
  function callar(){
    clearTimeout(reloj);
    if(caja) caja.classList.remove("hablando");
  }
  function decir(cat, vars, indice){
    if(!caja || !actual) return false;
    if(ruletaAbierta){ pendiente = [cat, vars]; return true; }
    var otra = especial(cat);
    vars = vars || {};
    if(otra){
      vars = {Y:jugador};
      var t2 = frase(otra[0], vars, otra[1]);
      if(t2){ if(silencio){ ponerAnimo("habla", 1500); return false; } mostrar(t2, "habla"); return true; }
    }
    var t = frase(cat, vars, indice);
    if(!t) return false;
    var m = ANIMO[cat] || "habla";
    if(silencio){ ponerAnimo(m, 1800); return false; }
    mostrar(t, m);
    return true;
  }

  // ---------- Vida propia ----------
  // Cada frase de aburrimiento sale como mucho una vez cada dos minutos; si no, solo el gesto.
  var ultimaCharla = {};
  function charla(cat){
    if(Date.now() - (ultimaCharla[cat] || 0) < 120000){ ponerAnimo(ANIMO[cat], 2400); return; }
    ultimaCharla[cat] = Date.now();
    decir(cat, {Y:jugador || "vos"});
  }
  function latido(){
    if(!actual || ruletaAbierta || document.hidden) return;
    if(document.querySelector("dialog[open]")){ quieto = 0; return; }
    quieto++;
    if(quieto === 12) ponerAnimo("mira", 2600);
    else if(quieto === 25) charla("aburrido");
    else if(quieto === 50) charla("bostezo");
    else if(quieto === 90){ callar(); ponerAnimo("duerme"); }
    else if(quieto === 180 && actual === "polilla"){ callar(); caja.classList.remove("durmiendo"); ponerAnimo("lejos"); }
  }
  // Al volver no habla mientras se escribe: espera una pausa.
  var esperando = null;
  function mas(cat, ya){
    clearTimeout(relojPendiente);
    esperando = cat;
    var intentos = 0;
    function probar(){
      if(document.querySelector("dialog[open]") || ruletaAbierta){ esperando = null; return; }
      if(caja.classList.contains("hablando")){
        if(intentos++ < 2) relojPendiente = setTimeout(probar, 2500); else esperando = null; // si sigue opinando del juego, lo deja pasar
        return;
      }
      esperando = null;
      decir(cat, {Y:jugador || "vos"});
    }
    if(ya) probar(); else relojPendiente = setTimeout(probar, 2500);
  }
  function actividad(e){
    if(!actual || ruletaAbierta) return;
    var alBicho = e.type === "pointerdown" && boton.contains(e.target);
    var era = animo === "duerme" ? "despertar" : animo === "lejos" ? "regreso" : null;
    quieto = 0;
    if(era){
      ponerAnimo("susto", 900);
      porToque = alBicho;
      mas(era, alBicho);
    } else if(esperando && !alBicho){
      mas(esperando, false); // sigue escribiendo: espera otra pausa
    } else if(animo === "mira" || animo === "bostezo") reposo();
  }
  function visibilidad(){
    if(document.hidden){ oculto = Date.now(); return; }
    if(oculto && Date.now() - oculto > 180000 && actual) mas("regreso", false);
    oculto = 0;
  }

  function tocar(e){
    if(e && e.detail) boton.blur(); // con el dedo o el mouse: que Enter siga siendo del juego
    if(!actual || ruletaAbierta) return;
    if(porToque){ porToque = false; return; } // ese toque ya lo despertó
    quieto = 0;
    if(actual === "polilla" && (animo === "mal" || animo === "pierde")){
      var golpes = (leer("bicho-golpes") || 0) + 1;
      escribir("bicho-golpes", golpes);
      var g = frase("golpe", {N:golpes});
      if(silencio || !g) return ponerAnimo("golpe", 1200);
      return mostrar(g, "golpe");
    }
    var lista = B().frases.tocado, i = toques % lista.length;
    toques++;
    clearTimeout(relojToques);
    relojToques = setTimeout(function(){ toques = 0; }, 20000);
    var m = "toque" + Math.min(i + 1, 3);
    if(silencio) return ponerAnimo(m, 1400);
    mostrar(frase("tocado", {Y:jugador || "vos"}, i) || lista[i], m);
  }

  // ---------- Dibujo, ayuda y silencio ----------
  function dibujo(){ return actual ? B().svg : ""; }
  function pintar(){
    if(!boton) return;
    boton.innerHTML = dibujo();
    boton.className = "bicho b-" + actual;
    boton.setAttribute("aria-label", Quien() + ", tu acompañante de hoy");
    TODOS.forEach(function(c){ caja.classList.remove("k-" + c); });
    caja.classList.add("k-" + actual);
    pintarAyuda();
  }
  function pintarAyuda(){
    var lugar = document.querySelector("#help .moth");
    if(!lugar || !actual) return;
    lugar.innerHTML = '<span id="help-moth"></span><p><span class="de-hoy"></span><br><button class="link" id="moth-toggle" type="button"></button></p>';
    lugar.querySelector("#help-moth").innerHTML = dibujo();
    lugar.querySelector(".de-hoy").textContent = "Hoy te acompaña " + quien() + ". " + B().texto +
      " Nunca da pistas, y cada día te puede tocar otro.";
    lugar.querySelector("#moth-toggle").addEventListener("click", alternar);
    marcarSilencio();
  }
  function marcarSilencio(){
    if(!caja) return;
    caja.classList.toggle("callada", silencio);
    var b = document.getElementById("moth-toggle");
    if(b && actual) b.textContent = silencio ? "Que vuelva a hablar" : "Callar " + (B().art === "la" ? "a la " : "al ") + B().nombre;
  }
  // Se calla o vuelve desde la ayuda; lo dice cuando se cierra la ventana, para que se vea.
  function alternar(){
    silencio = !silencio;
    escribir("polilla-silencio", silencio);
    marcarSilencio();
    var cat = silencio ? "callarse" : "volver";
    var ayuda = document.getElementById("help");
    function luego(){
      ayuda.removeEventListener("close", luego);
      setTimeout(function(){
        var t = frase(cat, {Y:jugador || "vos"});
        if(t) mostrar(t, silencio ? "duerme" : "habla");
      }, 250);
    }
    if(ayuda && ayuda.open) ayuda.addEventListener("close", luego); else luego();
  }

  // ---------- Ruleta del primer ingreso del día ----------
  function ruleta(listo){
    var gano = ORDEN.indexOf(actual), fin = false, paso = 0, giro;
    var d = document.createElement("dialog");
    d.id = "ruleta";
    d.className = "girando";
    d.setAttribute("aria-labelledby", "ruleta-t");
    d.innerHTML = '<h2 id="ruleta-t" tabindex="-1" autofocus>¿Quién te acompaña hoy?</h2>' +
      '<div class="lugares n' + ORDEN.length + '" aria-hidden="true">' + ORDEN.map(function(c){
        return '<div class="lugar"><span class="sombra">' + BICHOS[c].svg + '</span><span class="color">' + BICHOS[c].svg + '</span></div>';
      }).join("") + '</div><p class="r-nombre" aria-live="polite"></p><p class="r-dicho"></p>' +
      '<div class="r-btns"><button class="btn" type="button">Vamos</button></div>';
    document.body.appendChild(d);
    var lugares = d.querySelectorAll(".lugar"), dicho = d.querySelector(".r-dicho");
    var vamos = d.querySelector(".btn");
    // La frase y el botón ocupan su lugar desde el principio, invisibles: al revelar no salta nada.
    dicho.textContent = frase("ruleta", {Y:jugador}) || "";
    dicho.className = "r-dicho k-" + actual;
    dicho.style.setProperty("--x", ((gano + .5) * 100 / ORDEN.length) + "%");
    function luz(i){ Array.prototype.forEach.call(lugares, function(l, j){ l.classList.toggle("luz", j === i); }); }
    function revelar(){
      if(fin) return;
      fin = true;
      clearTimeout(giro);
      luz(gano);
      lugares[gano].classList.add("elegido");
      d.querySelector(".lugares").classList.add("listo");
      d.querySelector(".r-nombre").textContent = "¡" + Quien() + "!";
      d.classList.remove("girando");
      vamos.focus();
      if(navigator.vibrate && !calma.matches) navigator.vibrate(25);
    }
    var n = ORDEN.length, inicio = Math.floor(Math.random() * n), total = 12 + ((gano - 12 - inicio) % n + n) % n;
    function girar(){
      luz((inicio + paso) % n);
      if(paso >= total) return revelar();
      paso++;
      giro = setTimeout(girar, 60 + 430 * Math.pow(paso / total, 3));
    }
    // No se puede saltear: hasta que termina de girar, ni Escape ni el botón Atrás la cierran.
    vamos.addEventListener("click", function(){ if(fin && d.open) d.close(); });
    d.addEventListener("cancel", function(e){ if(!fin) e.preventDefault(); });
    d.addEventListener("close", function(){
      if(!fin){ d.showModal(); return; } // por si el navegador la cerró igual
      clearTimeout(giro);
      d.remove();
      ruletaAbierta = false;
      anotar("ruleta", DIA);
      listo();
      if(pendiente){
        var p = pendiente;
        pendiente = null;
        setTimeout(function(){ if(!interactuo) decir(p[0], p[1]); }, 500);
      }
    });
    ruletaAbierta = true;
    d.showModal();
    giro = setTimeout(girar, 450); // con movimiento reducido también gira: solo cambia la luz, nada se desplaza
  }

  // Jugador elegido (o null en práctica): sortea el acompañante, lo dibuja y, la primera vez del día, la ruleta.
  function conocer(nombre, listo){
    listo = listo || function(){};
    jugador = nombre && !practica ? nombre : null;
    actual = bichoDe(jugador || sesion() || "práctica", DIA);
    if(!window.BICHOS || !BICHOS[actual]){ // sin dibujos (falló la descarga): el juego sigue con sus avisos de texto
      actual = null;
      var ayuda = document.querySelector("#help .moth");
      if(ayuda) ayuda.style.display = "none";
      return listo();
    }
    if(jugador){
      var r = registro();
      ausenciaPendiente = !!(r.visita && DIA - r.visita >= 2);
      anotar("visita", DIA);
    }
    pintar();
    if(jugador && registro().ruleta !== DIA && window.HTMLDialogElement) ruleta(listo);
    else listo();
  }

  // ---------- Lo que los juegos ya usaban ----------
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

  // Saludo de Palabrita: espera un momento los datos del marcador para nombrar al rival.
  function saludar(nombre, datosPromesa){
    var hecho = false;
    function hablar(cat, vars){ if(hecho || interactuo) return; hecho = true; decir(cat, vars); }
    var plazo = setTimeout(function(){ hablar("saludo", {Y:nombre}); }, 2500);
    datosPromesa.then(function(d){
      clearTimeout(plazo);
      var otros = d ? d.partidas.filter(function(p){ return p.dia === d.hoy && p.nombre !== nombre; }) : [];
      if(otros.length) hablar("saludoRival", {R:otros[Math.floor(Math.random() * otros.length)].nombre, Y:nombre});
      else if(d && Math.random() < 0.5) hablar("saludoPrimero", {Y:nombre});
      else hablar("saludo", {Y:nombre});
    });
  }

  function cajaFinal(caja2){
    caja2.hidden = silencio || !actual;
    if(caja2.hidden) return null;
    if(!caja2.firstChild){
      caja2.innerHTML = dibujo();
      caja2.appendChild(document.createElement("div"));
    }
    return caja2.lastChild;
  }
  // Línea del acompañante en el resultado final de Palabrita.
  function final(caja2, gano, intentos, palabra){
    var textos = cajaFinal(caja2);
    if(!textos) return;
    var clave = gano ? "gano" + intentos : "perdio";
    finales[clave] = finales[clave] || frase(clave, {W:palabra});
    textos.textContent = "";
    var p = document.createElement("p");
    p.textContent = finales[clave];
    textos.appendChild(p);
    ponerAnimo(ANIMO[clave], 2600);
  }
  // Comentario suelto dentro de un resultado (caja con el dibujo y una o más líneas).
  function linea(caja2, cat, vars){
    var textos = cajaFinal(caja2);
    if(!textos) return;
    var clave = cat + JSON.stringify(vars || {});
    finales[clave] = finales[clave] || frase(cat, vars || {});
    if(!finales[clave] || [].some.call(textos.children, function(p){ return p.textContent === finales[clave]; })) return;
    var p = document.createElement("p");
    p.textContent = finales[clave];
    textos.appendChild(p);
    if(ANIMO[cat]) ponerAnimo(ANIMO[cat], 2600);
  }

  function puntaje(p){ return p.gano ? p.intentos : 7; }
  function rival(caja2, d, nombre){
    if(silencio || !d || caja2.hidden || !actual) return;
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
    if(!finales[cat]) return;
    var textos = caja2.lastChild;
    if(textos.children.length > 1) textos.removeChild(textos.lastChild);
    var p = document.createElement("p");
    p.textContent = finales[cat];
    textos.appendChild(p);
  }

  return {
    iniciar: function(barra){
      caja = barra;
      boton = document.createElement("button");
      boton.type = "button";
      boton.className = "bicho";
      boton.addEventListener("click", tocar);
      document.getElementById("moth-slot").replaceWith(boton);
      texto = document.createElement("p");
      texto.className = "dicho";
      texto.setAttribute("role", "status");
      texto.addEventListener("click", callar);
      var cola = document.createElement("span");
      cola.className = "cola";
      cola.setAttribute("aria-hidden", "true");
      zz = document.createElement("span");
      zz.className = "zz";
      zz.setAttribute("aria-hidden", "true");
      zz.innerHTML = "z<i>z</i>";
      caja.appendChild(zz);
      caja.appendChild(cola);
      caja.appendChild(texto);
      document.addEventListener("pointerdown", actividad, true);
      document.addEventListener("keydown", actividad, true);
      document.addEventListener("visibilitychange", visibilidad);
      setInterval(latido, 1000);
      setInterval(parpadear, 3700);
    },
    conocer: conocer,
    decir: function(cat, vars){ return decir(cat, vars); },
    callar: function(){ interactuo = true; callar(); if(animo && animo !== "duerme" && animo !== "lejos") reposo(); },
    reaccionar: reaccionar,
    saludar: saludar,
    final: final,
    linea: linea,
    rival: rival,
    actual: function(){ return actual; },
    sorteo: bichoDe // para revisar la distribución en pruebas
  };
})();
