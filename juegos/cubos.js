// Cubitos: cuántos cubos tenía la pila.

// Las reglas: tamaño de las pilas y puntaje. Cada día se juega con las suyas: hasta el 6/12/2026
// (día 340) las de antes, desde el 7/12/2026 (día 341) las nuevas, así el cambio entra solo a la
// medianoche. Van antes del juego para que tools/probar.mjs las revise sin abrir la página
// (lee este archivo hasta "El juego").
var CubosReglas = (function(){
  "use strict";
  // [ancho, fondo, alto máximo, cubos, milisegundos a la vista]
  var RONDAS = [[3,2,2,5,2800],[3,2,3,7,2600],[3,3,3,10,2500],[3,3,3,13,2300],
                [3,3,4,15,2100],[4,3,4,18,2000],[4,4,4,22,1800],[4,4,4,27,1600]];
  var ANTES = {
    // cada ronda tenía siempre su número de cubos, más o menos 1: se podía contestar sin mirar
    total: function(cubos, u){ return cubos + Math.floor(u * 3) - 1; },
    // 10 hasta 1,5 s y un punto menos cada medio segundo
    extra: function(seg){ return Math.max(0, Math.min(10, 10 - Math.floor((seg - 1.5) / 0.5) - 1)); },
    extraMax: 10,
    puntos: function(dicho, real, seg){
      var d = Math.abs(dicho - real), e = ANTES.extra(seg);
      return d === 0 ? 10 + e : d === 1 ? 5 + Math.floor(e / 2) : d === 2 ? 2 : 0;
    },
    barra: function(seg){ return Math.max(0, 1 - Math.max(0, seg - 1.5) / 5); },
    ayuda: '<p>Una pila de cubos aparece un momento y se va. Escribí cuántos cubos había, <b>contando los escondidos</b>.</p>' +
      '<p class="tip">Ningún cubo flota, y las columnas de atrás nunca son más bajas que las de adelante: siempre se puede saber el total.</p>' +
      '<p class="tip">8 rondas. Exacto: 10 puntos. Errar por 1: 5. Por 2: 2.</p>' +
      '<p class="tip">Mientras respondés corre el cronómetro. Responder rápido suma hasta <b>10 puntos más</b> si fue exacto y hasta 5 si erraste por 1. A igual puntaje gana quien acumuló menos tiempo.</p>' +
      '<p class="tip">Un intento por día. Si salís después de ver una pila, esa ronda vale cero.</p>'
  };
  var NUEVAS = {
    // un 20 % más o menos que el número de la ronda: no queda otra que contar
    total: function(cubos, u){ return Math.round(cubos * (0.8 + 0.4 * u)); },
    // 5 hasta los 2 s (con dos cifras hay que tocar tres teclas) y uno menos por segundo; 0 desde los 6 s
    extra: function(seg){ return Math.max(0, Math.min(5, 5 - Math.floor(seg - 1))); },
    extraMax: 5,
    // acertar despacio (10) le gana siempre a errar por 1 rápido (9 como mucho);
    // en las pilas grandes, errar por poco vale más
    puntos: function(dicho, real, seg){
      var d = Math.abs(dicho - real), e = NUEVAS.extra(seg), grande = real >= 15;
      return d === 0 ? 10 + e : d === 1 ? (grande ? 7 : 5) + Math.floor(e / 2) : d === 2 ? (grande ? 4 : 2) : 0;
    },
    // se vacía justo cuando el extra llega a 0
    barra: function(seg){ return Math.max(0, 1 - Math.max(0, seg - 2) / 4); },
    ayuda: '<p>Una pila de cubos aparece un momento y se va. Escribí cuántos cubos había, <b>contando los escondidos</b>.</p>' +
      '<p class="tip">Ningún cubo flota, y las columnas de atrás nunca son más bajas que las de adelante: siempre se puede saber el total.</p>' +
      '<p class="tip">8 rondas; las pilas van creciendo. Exacto: 10 puntos. Errar por 1: 5. Por 2: 2. En pilas de 15 cubos o más, errar por 1 da 7 y por 2 da 4.</p>' +
      '<p class="tip">Mientras respondés corre el cronómetro. Si fue exacto, responder rápido suma hasta <b>5 puntos más</b>: 5 hasta los 2 segundos y uno menos por cada segundo. Si erraste por 1, la mitad. A igual puntaje gana quien acumuló menos tiempo.</p>' +
      '<p class="tip">Un intento por día. Si salís después de ver una pila, esa ronda vale cero.</p>'
  };
  return {DESDE: 341, RONDAS: RONDAS, de: function(dia){ return dia >= 341 ? NUEVAS : ANTES; }};
})();

// ---------- El juego ----------
(function(){
  "use strict";
  var C = Centro, $ = C.$, el = C.el;
  var R = CubosReglas.de(C.dia), RONDAS = CubosReglas.RONDAS;
  C.armar({juego:"cubos", titulo:"Cubitos", ayuda:R.ayuda});
  var semilla = C.practica ? Math.floor(Math.random() * 1e9) : C.dia * 104729 + C.vuelta * 15485863; // un día reiniciado trae otras pilas

  // La pila de cada ronda: alturas[x][y]. (0,0) es el rincón del fondo.
  function pila(r){
    var conf = RONDAS[r], sorteo = C.azar(semilla + r * 31 + 7);
    var h = [], x, y;
    for(x = 0; x < conf[0]; x++){ h.push([]); for(y = 0; y < conf[1]; y++) h[x].push(0); }
    var total = R.total(conf[3], sorteo());
    for(var n = 0; n < total; n++){
      var libres = [];
      for(x = 0; x < conf[0]; x++) for(y = 0; y < conf[1]; y++){
        var a = h[x][y];
        if(a < conf[2] && (!x || h[x-1][y] > a) && (!y || h[x][y-1] > a)) libres.push([x, y]);
      }
      if(!libres.length) break;
      var c = libres[Math.floor(sorteo() * libres.length)];
      h[c[0]][c[1]]++;
    }
    return h;
  }
  function contar(h){ return h.reduce(function(s, f){ return s + f.reduce(function(a, b){ return a + b; }, 0); }, 0); }

  var NS = "http://www.w3.org/2000/svg", K = 0.866;
  function dibujar(h, conNumeros){
    var svg = document.createElementNS(NS, "svg");
    var celdas = [], puntos = [], formas = [];
    h.forEach(function(f, x){ f.forEach(function(alto, y){ if(alto) celdas.push([x, y, alto]); }); });
    celdas.sort(function(a, b){ return a[0] + a[1] - b[0] - b[1]; });
    function p(x, y, z){ var q = [(x - y) * K, (x + y) / 2 - z]; puntos.push(q); return q.join(","); }
    celdas.forEach(function(c){
      var x = c[0], y = c[1], z;
      for(z = 0; z < c[2]; z++){
        formas.push(["izq", [p(x,y+1,z), p(x+1,y+1,z), p(x+1,y+1,z+1), p(x,y+1,z+1)]]);
        formas.push(["der", [p(x+1,y,z), p(x+1,y+1,z), p(x+1,y+1,z+1), p(x+1,y,z+1)]]);
        formas.push(["arriba", [p(x,y,z+1), p(x+1,y,z+1), p(x+1,y+1,z+1), p(x,y+1,z+1)]]);
      }
      if(conNumeros) formas.push(["num", [(x - y) * K, (x + y + 1) / 2 - c[2]], c[2]]);
    });
    formas.forEach(function(f){
      var e = document.createElementNS(NS, f[0] === "num" ? "text" : "polygon");
      if(f[0] === "num"){ e.setAttribute("x", f[1][0]); e.setAttribute("y", f[1][1]); e.textContent = f[2]; }
      else { e.setAttribute("class", f[0]); e.setAttribute("points", f[1].join(" ")); }
      svg.appendChild(e);
    });
    // marco fijo: el tamaño de los cubos no delata cuántos hay
    var xs = puntos.map(function(q){ return q[0]; }), ys = puntos.map(function(q){ return q[1]; });
    var cx = (Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2;
    var cy = (Math.min.apply(null, ys) + Math.max.apply(null, ys)) / 2;
    svg.setAttribute("viewBox", [cx - 3.7, cy - 4.1, 7.4, 8.2].join(" "));
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Pila de cubos");
    return svg;
  }

  var resp = [], puntos = 0, tiempo = 0, vista = false, fin = false; // tiempo: décimas de segundo acumuladas
  var fase = "quieto", escrito = "", desde = 0, reloj, marcha;
  var PERDIDA = 150; // una ronda abandonada suma 15 s
  function estado(){ C.guardar({resp:resp, puntos:puntos, tiempo:tiempo, vista:vista, fin:fin}); }
  function detalle(){ return resp.join(",").replace(/-1/g, "X") + ",T" + tiempo; }
  function segundos(d){ return (d / 10).toFixed(1).replace(".", ","); }
  function turno(t){ $("turno").textContent = t; }
  function escena(nodo){ $("escena").textContent = ""; if(nodo) $("escena").appendChild(nodo); }
  function cartel(t){ var d = el("div", "", t); d.id = "cartel"; escena(d); }
  function abajo(que){
    $("pie").hidden = que !== "pie";
    $("entrada").hidden = que !== "entrada";
    $("result-bar").hidden = que !== "fin";
  }

  function mostrar(){
    var r = resp.length;
    fase = "mirando";
    Polilla.callar();
    abajo("nada");
    turno("Ronda " + (r + 1) + " de " + RONDAS.length);
    var cuenta = 3;
    cartel(cuenta);
    reloj = setTimeout(function paso(){
      if(--cuenta){ cartel(cuenta); reloj = setTimeout(paso, 450); return; }
      vista = true; estado();
      escena(dibujar(pila(r)));
      $("barra").style.visibility = "visible";
      var ms = RONDAS[r][4];
      if($("barra").firstChild.animate) $("barra").firstChild.animate([{transform:"scaleX(1)"}, {transform:"scaleX(0)"}], {duration:ms});
      reloj = setTimeout(preguntar, ms);
    }, 450);
  }
  function preguntar(){
    fase = "contando";
    cartel("?");
    escrito = ""; $("respuesta").textContent = "";
    turno("¿Cuántos cubos había?");
    desde = Date.now();
    abajo("entrada");
    $("marcha").classList.add("corre");
    $("barra").classList.add("bonus");
    $("barra").style.visibility = "visible";
    clearInterval(marcha);
    marcha = setInterval(latir, 100);
    latir();
  }
  function latir(){
    var seg = (Date.now() - desde) / 1000, extra = R.extra(seg), poco = extra < R.extraMax / 2;
    $("crono").textContent = segundos(tiempo + Math.round(seg * 10));
    $("extra").textContent = "extra +" + extra;
    $("extra").className = !extra ? "nada" : poco ? "poco" : "";
    $("barra").firstChild.style.transform = "scaleX(" + R.barra(seg) + ")";
    $("barra").classList.toggle("poco", poco);
  }
  function frenar(){
    clearInterval(marcha);
    $("marcha").classList.remove("corre");
    $("barra").classList.remove("bonus", "poco");
    $("barra").firstChild.style.transform = "";
    $("barra").style.visibility = "hidden";
    $("extra").textContent = "";
    $("crono").textContent = segundos(tiempo);
  }
  function tecla(t){
    if(fase !== "contando") return;
    if(t === "ok"){ if(escrito) responder(Number(escrito)); return; }
    escrito = t === "menos" ? escrito.slice(0, -1) : (escrito + t).slice(0, 2);
    $("respuesta").textContent = escrito;
  }
  function responder(n){
    var r = resp.length, h = pila(r), real = contar(h);
    var tardo = (Date.now() - desde) / 1000;
    var gana = R.puntos(n, real, tardo);
    resp.push(n); puntos += gana; tiempo += Math.round(tardo * 10); vista = false; fase = "quieto";
    frenar();
    var ultima = resp.length >= RONDAS.length;
    fin = ultima;
    estado();
    if(fin) C.enviar(puntos, detalle());
    escena(dibujar(h, true));
    C.animar($("escena").firstChild, [{opacity:0, transform:"translateY(-14px)"}, {opacity:1, transform:"none"}], {duration:420, easing:"cubic-bezier(.16,1,.3,1)"});
    turno("Eran " + real + ", dijiste " + n + " · +" + gana + " en " + segundos(Math.round(tardo * 10)) + " s");
    abajo("pie");
    $("seguir").textContent = ultima ? "Ver resultado" : "Siguiente pila";
    if(n === real) Polilla.decir("cubExacto", {N:real});
    else Polilla.decir(n < real ? "cubMenos" : "cubMas", {N:Math.abs(n - real)});
  }

  function cerrar(){
    fin = true; fase = "quieto";
    clearTimeout(reloj);
    abajo("fin");
    turno(puntos + " puntos");
    if(!$("escena").firstChild) cartel(puntos);
  }
  function resultado(){
    var extra = el("div", "rondas"), exactas = 0;
    resp.forEach(function(n, i){
      var real = contar(pila(i)), d = Math.abs(n - real);
      if(!d) exactas++;
      var s = el("span", !d ? "exacta" : d < 3 ? "cerca" : "", n < 0 ? "–" : n + "/" + real);
      s.title = "Ronda " + (i + 1) + ": dijiste / eran";
      extra.appendChild(s);
    });
    C.resultado({
      titulo: "Se acabaron las pilas",
      texto: puntos + " puntos en " + segundos(tiempo) + " s, " + exactas + " de " + RONDAS.length + " exactas. Abajo: lo que dijiste / lo que había.",
      extra: extra,
      compartir: "Cubitos #" + C.edicion + ": " + puntos + " puntos en " + segundos(tiempo) + " s, " + exactas + "/" + RONDAS.length + " exactas",
      frase: exactas >= 5 ? "cubFinBien" : "cubFinMal",
      vars: {N:exactas}
    });
  }

  $("seguir").addEventListener("click", function(){
    if($("seguir").disabled) return;
    if(fin){ cerrar(); resultado(); } else mostrar();
  });
  $("open-result").addEventListener("click", resultado);
  ["1","2","3","4","5","6","7","8","9","menos","0","ok"].forEach(function(t){
    var b = C.boton(t === "menos" ? "Borrar" : t === "ok" ? "Listo" : t, t === "menos" || t === "ok" ? t : "", function(){ tecla(t); });
    $("teclado").appendChild(b);
  });
  document.addEventListener("keydown", function(e){
    if(document.querySelector("dialog[open]") || e.ctrlKey || e.metaKey || e.altKey) return;
    if(/^[0-9]$/.test(e.key)) tecla(e.key);
    else if(e.key === "Backspace") tecla("menos");
    else if(e.key === "Enter" && fase === "contando"){ e.preventDefault(); tecla("ok"); }
  });

  turno("8 pilas. Contá rápido.");
  escena(dibujar([[3,2,1],[2,1,0],[1,0,0]]));
  C.entrar(function(nombre, guardado, previo){
    if(guardado){
      resp = guardado.resp; puntos = guardado.puntos; tiempo = guardado.tiempo || 0; fin = guardado.fin;
      $("crono").textContent = segundos(tiempo);
      if(guardado.vista && !fin){ // salió con la pila vista: la ronda vale cero
        resp.push(-1); tiempo += PERDIDA; $("crono").textContent = segundos(tiempo); vista = false; fin = resp.length >= RONDAS.length; estado();
        C.aviso("Esa ronda se perdió");
      }
      if(fin){ escena(null); cerrar(); C.enviar(puntos, detalle()); setTimeout(resultado, 300); return; }
      if(resp.length){ $("seguir").textContent = "Seguir"; turno("Vas por la ronda " + (resp.length + 1) + " · " + puntos + " puntos"); }
    } else if(previo){
      var partes = previo.detalle.split(",");
      if(partes[partes.length - 1].charAt(0) === "T") tiempo = Number(partes.pop().slice(1));
      resp = partes.map(function(x){ return x === "X" ? -1 : Number(x); });
      puntos = previo.puntos; $("crono").textContent = segundos(tiempo); escena(null); cerrar(); setTimeout(resultado, 300); return;
    }
    $("seguir").disabled = false;
    if(!resp.length) setTimeout(function(){ if(fase === "quieto" && !resp.length) Polilla.decir("cubSaludo"); }, 600);
  });
})();
