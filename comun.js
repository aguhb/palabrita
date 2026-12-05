// Lo que comparten la pantalla de inicio y los juegos nuevos: barra, ventanas, día, guardado y resultado.
var Centro = (function(){
  "use strict";
  var EPOCH = Date.UTC(2026, 0, 1, 3); // medianoche argentina, igual que el servidor
  var dia = Math.floor((Date.now() - EPOCH) / 86400000) + 1;
  var edicion = dia - 338; // los juegos nuevos arrancan en #1 el 5/12/2026
  var practica = /[?&]practica(&|=|$)/.test(location.search);
  var X = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  var juego = null, nombre = null;

  function $(id){ return document.getElementById(id); }
  function el(tag, cls, texto){
    var e = document.createElement(tag);
    if(cls) e.className = cls;
    if(texto !== undefined) e.textContent = texto;
    return e;
  }
  function boton(texto, cls, accion){
    var b = el("button", cls, texto);
    b.type = "button";
    b.addEventListener("click", accion);
    return b;
  }
  function azar(semilla){ // mismo número, misma secuencia en todos los celulares
    var a = semilla >>> 0;
    return function(){
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function delDia(datos){ // desafío fijo de un archivo; en práctica, uno cualquiera de otro día
    var n = datos.lista.length, i = ((dia - datos.desde) % n + n) % n;
    if(practica) i = (i + 1 + Math.floor(Math.random() * (n - 1))) % n;
    return datos.lista[i];
  }

  function ventana(id, titulo, interior){
    return '<dialog id="' + id + '" aria-labelledby="' + id + '-t">' +
      '<button class="icon-btn close" type="button" aria-label="Cerrar">' + X + '</button>' +
      '<h2 id="' + id + '-t" tabindex="-1" autofocus>' + titulo + '</h2>' + interior + '</dialog>';
  }
  function abrir(d){
    var otro = document.querySelector("dialog[open]");
    if(otro && otro !== d) otro.close();
    if(!d.open) d.showModal();
  }

  // op: {juego, titulo, ayuda (HTML), inicio (true en la pantalla principal)}
  function armar(op){
    juego = op.juego || null;
    var cabeza = el("header");
    var titulo = op.inicio
      ? '<div class="title"><h1>La Polillera</h1><div id="day-info"></div></div>'
      : '<a class="title volver" href="./" aria-label="Volver a La Polillera"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg><span><h1>' + op.titulo + '</h1><span id="day-info"></span></span></a>';
    cabeza.innerHTML = '<span id="moth-slot"></span>' + titulo + '<div class="acciones">' +
      '<button class="icon-btn solo-juego" id="score-btn" type="button" aria-label="Marcador"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20v-7M12 20V4M19 20v-11"/></svg></button>' +
      '<button class="icon-btn" id="help-btn" type="button" aria-label="Cómo se juega"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M9.3 9.2a2.8 2.8 0 1 1 3.9 2.6c-.8.4-1.2 1-1.2 1.9v.3"/><path d="M12 17.2h.01"/></svg></button></div>';
    document.body.insertBefore(cabeza, document.body.firstChild);
    var cola = el("div");
    cola.innerHTML =
      '<dialog id="who" aria-labelledby="who-title"><div class="globo"><h2 id="who-title" tabindex="-1" autofocus>¿Quién va a jugar?</h2><div id="who-body"></div></div></dialog>' +
      ventana("score", op.inicio ? "Tabla general" : "Marcador", '<div id="score-body"></div>') +
      ventana("help", "Cómo se juega", op.ayuda +
        '<div class="moth"><span id="help-moth"></span><p>Tu acompañante comenta cada jugada. Nunca da pistas.<br><button class="link" id="moth-toggle" type="button"></button></p></div>' +
        (op.inicio ? "" : '<p class="tip"><a class="link solo-juego" href="?practica">Jugar una partida de práctica</a><a class="link solo-practica" href="' + location.pathname.split("/").pop() + '" hidden>Volver al desafío del día</a></p>')) +
      (op.inicio ? "" : ventana("result", "", '<p id="result-text"></p><div id="result-extra"></div><div class="moth-line" id="moth-line" hidden></div>' +
        '<p class="solo-juego" id="save-line" role="status"></p><button class="link solo-juego" id="open-score" type="button">Ver el marcador</button>' +
        '<div class="modal-btns solo-juego"><button class="btn" id="copy-btn" type="button">Copiar</button><a class="btn whatsapp" id="whatsapp-btn" href="#" target="_blank" rel="noopener">WhatsApp</a></div>' +
        '<div class="modal-btns"><a class="btn solo-practica" href="?practica" hidden>Otra vez</a><a class="btn" href="./">Más juegos</a></div>'));
    while(cola.firstChild) document.body.appendChild(cola.firstChild);
    Marcador.iniciar(op.inicio ? "general" : juego);
    Polilla.iniciar(cabeza);
    Array.prototype.forEach.call(document.querySelectorAll("dialog:not(#who)"), function(d){
      d.querySelector(".close").addEventListener("click", function(){ d.close(); });
      d.addEventListener("click", function(e){ // toque fuera de la hoja
        var b = d.getBoundingClientRect();
        if(e.target === d && (e.clientY < b.top || e.clientY > b.bottom || e.clientX < b.left || e.clientX > b.right)) d.close();
      });
    });
    $("help-btn").addEventListener("click", function(){ abrir($("help")); });
    if(practica){
      Array.prototype.forEach.call(document.querySelectorAll(".solo-juego"), function(e){ e.hidden = true; });
      Array.prototype.forEach.call(document.querySelectorAll(".solo-practica"), function(e){ e.hidden = false; });
    }
  }

  function clave(){ return "wordle-es-juego-" + juego + "-" + nombre; }
  function guardar(estado){
    if(practica) return;
    estado.dia = dia;
    estado.r = Marcador.vuelta(dia);
    try{ localStorage.setItem(clave(), JSON.stringify(estado)); }catch(e){}
  }
  function leer(){
    try{
      var d = JSON.parse(localStorage.getItem(clave()));
      return d && d.dia === dia && Marcador.vigente(d) ? d : null;
    }catch(e){ return null; }
  }

  // Elige jugador y entrega lo guardado hoy. "hecho": resultado ya enviado desde otro celular.
  function entrar(listo){
    if(practica){
      $("day-info").textContent = "Práctica";
      return Polilla.conocer(null, function(){ listo(null, null, null); });
    }
    Marcador.elegir(function(quien){ Polilla.conocer(quien, function(){ empezar(quien); }); });
    function empezar(quien){
      nombre = quien;
      $("day-info").textContent = "#" + edicion + " · " + quien;
      var local = leer();
      if(local) return listo(quien, local, null);
      var ya = false;
      function seguir(previo){ if(ya) return; ya = true; listo(quien, null, previo); }
      var plazo = setTimeout(function(){ seguir(null); }, 6000);
      $("day-info").textContent = "Cargando…";
      Marcador.centro().then(function(d){
        clearTimeout(plazo);
        $("day-info").textContent = "#" + edicion + " · " + quien;
        var mio = d && d.retos.filter(function(r){ return r.juego === juego && r.dia === d.hoy && d.hoy === dia && r.nombre === quien; })[0];
        seguir(mio || null);
      });
    }
  }

  function rival(caja){
    Marcador.centro().then(function(d){
      if(!d) return;
      var hoy = Marcador.normalizar(d).filter(function(f){ return f.juego === juego && f.dia === dia && f.valor !== null; });
      var mia = hoy.filter(function(f){ return f.nombre === nombre; })[0];
      if(!mia) return;
      var otros = hoy.filter(function(f){ return f.nombre !== nombre; });
      if(!otros.length) return Polilla.linea(caja, "sinRivales");
      var m = otros.reduce(function(a, b){ return b.valor < a.valor ? b : a; });
      Polilla.linea(caja, mia.valor < m.valor ? "ganaA" : mia.valor > m.valor ? "pierdeA" : "empateA", {R:m.nombre});
    });
  }

  // r: {titulo, texto, extra (nodo), compartir, frase, vars}
  function resultado(r){
    $("result-t").textContent = r.titulo;
    $("result-text").textContent = r.texto;
    var extra = $("result-extra");
    extra.textContent = "";
    if(r.extra) extra.appendChild(r.extra);
    var caja = $("moth-line");
    caja.textContent = "";
    Polilla.callar();
    Polilla.linea(caja, r.frase, r.vars);
    if(!practica){
      var texto = r.compartir + "\n" + location.origin + location.pathname.replace(/[^\/]*$/, "");
      $("whatsapp-btn").href = "https://wa.me/?text=" + encodeURIComponent(texto);
      $("copy-btn").onclick = function(){
        var b = this;
        function fin(ok){ b.textContent = ok ? "Copiado" : "No se pudo copiar"; setTimeout(function(){ b.textContent = "Copiar"; }, 1800); }
        if(navigator.clipboard) navigator.clipboard.writeText(texto).then(function(){ fin(true); }, function(){ fin(false); });
        else fin(false);
      };
      rival(caja);
    }
    abrir($("result"));
  }

  function enviar(puntos, detalle){
    if(!practica) Marcador.reto(juego, dia, puntos, detalle);
  }

  var calma = window.matchMedia("(prefers-reduced-motion: reduce)");
  function animar(nodo, cuadros, opciones){ if(!calma.matches && nodo.animate) nodo.animate(cuadros, opciones); }
  function sacudir(nodo){
    animar(nodo, [0,-9,8,-6,4,-2,0].map(function(x){ return {transform:"translateX(" + x + "px)"}; }), {duration:420, easing:"ease-out"});
    if(navigator.vibrate && !calma.matches) navigator.vibrate(60);
  }
  var reloj;
  function aviso(texto){
    var m = $("message");
    m.textContent = texto;
    m.classList.add("show");
    clearTimeout(reloj);
    reloj = setTimeout(function(){ m.classList.remove("show"); }, 1600);
  }

  return {
    dia:dia, vuelta:Marcador.vuelta(dia), edicion:edicion, practica:practica, $:$, el:el, boton:boton, azar:azar, delDia:delDia,
    armar:armar, abrir:abrir, entrar:entrar, guardar:guardar, enviar:enviar, resultado:resultado,
    animar:animar, sacudir:sacudir, aviso:aviso, finDelDia:EPOCH + dia * 86400000
  };
})();
