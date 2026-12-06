// Siete letras desde el 7/12/2026: el panal. Siete letras distintas; la del centro va en todas las
// palabras, de 4 letras o más, y cada letra se puede repetir. 3 minutos.
// Hasta el 6/12 se juega lo de antes (juegos/siete.js). Los tableros están en panal.js (tools/build_panal.py).

// Las reglas, aparte del juego para poder probarlas (tools/probar.mjs).
var PanalReglas = (function(){
  "use strict";
  var DESDE = 341, DURA = 180000;
  // Niveles: qué parte de los puntos de las palabras comunes del día hace falta
  var NIVELES = [["Huevo", 0], ["Oruga", .05], ["Capullo", .15], ["Primer vuelo", .3], ["Polilla", .5], ["Gran polilla", .7], ["Polilla de oro", 1]];

  function plena(w){ // usa las siete letras: la luz plena
    var vistas = {};
    w.split("").forEach(function(l){ vistas[l] = true; });
    return Object.keys(vistas).length === 7;
  }
  function puntos(w){ return w.length === 4 ? 1 : w.length + (plena(w) ? 7 : 0); }
  function suma(ws){ return ws.reduce(function(s, w){ return s + puntos(w); }, 0); }
  function niveles(comunes){
    var tope = suma(comunes);
    return NIVELES.map(function(n){ return {nombre:n[0], desde:Math.round(n[1] * tope)}; });
  }
  function nivel(p, lista){
    var k = 0;
    lista.forEach(function(n, i){ if(p >= n.desde) k = i; });
    return k;
  }
  // Por qué no vale una palabra, o null si vale. letras[0] es la del centro.
  function revisar(w, letras, validas, halladas){
    if(w.length < 4) return "corta";
    if(w.split("").some(function(l){ return letras.indexOf(l) < 0; })) return "letras";
    if(w.indexOf(letras[0]) < 0) return "centro";
    if(halladas.indexOf(w) >= 0) return "repetida";
    if(!validas.has(w)) return "no";
    return null;
  }
  // El tablero del día; en práctica, uno de los de práctica, que nunca salen en un día de juego.
  function delDia(datos, dia, practica, azar){
    if(practica) return datos.practica[Math.floor(azar() * datos.practica.length)];
    var n = datos.lista.length;
    return datos.lista[((dia - datos.desde) % n + n) % n];
  }
  return {DESDE:DESDE, DURA:DURA, plena:plena, puntos:puntos, suma:suma, niveles:niveles, nivel:nivel, revisar:revisar, delDia:delDia};
})();

// ---------- El juego ----------
(function(){
  "use strict";
  var R = PanalReglas, C = Centro;
  if(C.dia < R.DESDE) return; // hasta el 6/12 juega juegos/siete.js
  var $ = C.$, el = C.el;
  C.armar({juego:"siete", titulo:"Siete letras", ayuda:
    '<p>Armá todas las palabras que puedas con las letras del panal en 3 minutos. La del centro va en todas.</p>' +
    '<p class="tip">Palabras de 4 letras o más. Cada letra se puede usar las veces que quieras. Las tildes no cuentan.</p>' +
    '<p class="tip">4 letras: 1 punto · 5 o más: 1 por letra · la que usa las siete letras (luz plena): 7 más.</p>' +
    '<p class="tip">Los niveles muestran cómo vas, de Huevo a Polilla de oro. Un intento por día: cuando empezás, el reloj no se frena.</p>'});

  var reto = R.delDia(PANAL, C.dia, C.practica, Math.random);
  var letras = reto[0].split(""), centro = letras[0], fuera = letras.slice(1);
  var comunes = reto[1].split(" "), validas = new Set(comunes.concat(reto[2] ? reto[2].split(" ") : []));
  var NIV = R.niveles(comunes);
  var halladas = [], armada = "", inicio = 0, fin = false, reloj, jugador = null;

  // La pantalla es la de siete.html: se cambian los textos y se suma la fila del nivel
  document.querySelector("main.siete").classList.add("panal");
  $("intro").querySelector("h2").textContent = "Siete letras, 3 minutos";
  $("intro").querySelector("p").textContent = "Armá palabras de 4 letras o más con las letras del panal. La del centro va siempre. El reloj corre aunque salgas.";
  var fila = el("div", "nivel");
  fila.appendChild(el("b", "", NIV[0].nombre)).id = "nivel";
  fila.appendChild(el("div", "escalon")).id = "escalon";
  var falta = el("p", "falta");
  falta.id = "falta";
  var tanteo = document.querySelector(".tanteo");
  tanteo.parentNode.insertBefore(falta, tanteo.nextSibling);
  tanteo.parentNode.insertBefore(fila, falta);

  function puntos(){ return R.suma(halladas); }
  function estado(){ C.guardar({halladas:halladas, inicio:inicio, fin:fin}); }

  // Panal: hexágonos con punta arriba; el del centro y seis alrededor, con una junta fina.
  // Posiciones en % de la caja (su proporción está en juegos/siete.css: aspect-ratio 314/301).
  var ANCHO = 1, ALTO = 2 / Math.sqrt(3), PASO = 1.07;
  var CAJA_X = 2 * PASO + ANCHO, CAJA_Y = PASO * Math.sqrt(3) + ALTO;
  function pintarPanal(){
    var caja = $("letras");
    caja.textContent = "";
    caja.classList.add("panal");
    [centro].concat(fuera).forEach(function(l, i){
      var b = C.boton(l, "celda" + (i ? "" : " centro"), function(){ tipear(l); });
      var a = -Math.PI / 3 + (i - 1) * Math.PI / 3; // de arriba a la derecha, en el sentido del reloj
      var x = i ? .5 + PASO * Math.cos(a) / CAJA_X : .5, y = i ? .5 + PASO * Math.sin(a) / CAJA_Y : .5;
      b.style.width = ANCHO / CAJA_X * 100 + "%";
      b.style.height = ALTO / CAJA_Y * 100 + "%";
      b.style.left = (x - ANCHO / CAJA_X / 2) * 100 + "%";
      b.style.top = (y - ALTO / CAJA_Y / 2) * 100 + "%";
      if(!i) b.setAttribute("aria-label", l + ", la del centro: va en todas");
      caja.appendChild(b);
    });
  }
  function pintarArmada(){
    var caja = $("armada");
    caja.textContent = "";
    armada.split("").forEach(function(l){
      caja.appendChild(el("span", l === centro ? "c" : letras.indexOf(l) < 0 ? "no" : "", l));
    });
  }
  function pintarTanteo(){
    var p = puntos(), k = R.nivel(p, NIV);
    $("puntos").textContent = p;
    $("nivel").textContent = NIV[k].nombre;
    var esc = $("escalon");
    esc.textContent = "";
    NIV.forEach(function(n, i){
      var punto = el("i", i < k ? "ok" : i === k ? "aca" : "");
      if(i === k) punto.appendChild(el("span", "", String(p)));
      esc.appendChild(punto);
    });
    var cuantas = halladas.length + (halladas.length === 1 ? " palabra" : " palabras");
    if(k < NIV.length - 1){
      var resta = NIV[k + 1].desde - p;
      falta.textContent = (resta === 1 ? "Te falta 1" : "Te faltan " + resta) + " para " + NIV[k + 1].nombre + " · " + cuantas;
    } else falta.textContent = "¡Llegaste arriba! · " + cuantas;
    var ul = $("halladas");
    ul.textContent = "";
    halladas.slice().reverse().forEach(function(w){ ul.appendChild(el("li", R.plena(w) ? "plena" : "", w)); });
  }
  function tipear(l){
    if(fin || !inicio || armada.length >= 15) return;
    armada += l;
    Polilla.callar();
    pintarArmada();
  }
  function borrar(){ armada = armada.slice(0, -1); pintarArmada(); }
  function mandar(){
    if(fin || !inicio || !armada) return;
    var w = armada;
    armada = "";
    pintarArmada();
    var error = R.revisar(w, letras, validas, halladas);
    if(error === "corta") return C.aviso("Mínimo 4 letras");
    if(error === "letras"){ C.sacudir($("letras")); return C.aviso("Tiene letras que no están"); }
    if(error === "centro"){ C.sacudir($("letras")); return C.aviso("Falta la " + centro + ", la del centro"); }
    if(error === "repetida"){ C.sacudir($("letras")); if(!Polilla.decir("sieRepetida", {P:w})) C.aviso("Ya la tenías"); return; }
    if(error === "no"){ C.sacudir($("letras")); if(!Polilla.decir("sieNo", {P:w})) C.aviso(w + " no está"); return; }
    var antes = R.nivel(puntos(), NIV);
    halladas.push(w);
    estado();
    pintarTanteo();
    var ahora = R.nivel(puntos(), NIV);
    C.aviso((R.plena(w) ? "¡Luz plena! " : "") + "+" + R.puntos(w) + (ahora > antes ? " · " + NIV[ahora].nombre : ""));
    if(R.plena(w)) Polilla.decir("sieSiete", {Y:jugador || "vos"});
  }

  function correr(){
    var queda = Math.max(0, inicio + R.DURA - Date.now()), s = Math.ceil(queda / 1000);
    $("resto").textContent = Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2);
    $("tiempo").style.transform = "scaleX(" + queda / R.DURA + ")";
    $("tiempo").classList.toggle("poco", queda < 20000);
    if(queda <= 0) terminar();
  }
  function mostrarMesa(){
    $("intro").hidden = true;
    $("mesa").hidden = false;
    $("juego").hidden = fin;
    $("result-bar").hidden = !fin;
    pintarPanal();
    pintarArmada();
    pintarTanteo();
  }
  function andar(){
    mostrarMesa();
    clearInterval(reloj);
    reloj = setInterval(correr, 200);
    correr();
  }
  function cerrar(){
    clearInterval(reloj);
    fin = true;
    armada = "";
    mostrarMesa();
    $("resto").textContent = "Tiempo";
    $("tiempo").style.transform = "scaleX(0)";
  }
  function terminar(){
    if(fin) return;
    cerrar();
    estado();
    C.enviar(puntos(), halladas.join(","));
    mostrar();
  }
  function mostrar(){
    var p = puntos(), k = R.nivel(p, NIV), plenas = halladas.some(R.plena);
    var faltan = comunes.filter(function(w){ return halladas.indexOf(w) < 0; })
      .sort(function(a, b){ return b.length - a.length || (a < b ? -1 : 1); }).slice(0, 8);
    var extra = el("div", "solucion");
    if(faltan.length){
      extra.appendChild(el("p", "", "Algunas que se te escaparon"));
      extra.appendChild(el("p", "camino", faltan.join(" · ")));
    } else extra.appendChild(el("p", "", "Encontraste todas las comunes."));
    C.resultado({
      titulo: "¡Tiempo!",
      texto: p + (p === 1 ? " punto" : " puntos") + " con " + halladas.length + (halladas.length === 1 ? " palabra" : " palabras") +
        " · " + NIV[k].nombre + (plenas ? " · con luz plena." : "."),
      extra: extra,
      compartir: "Siete letras #" + C.edicion + ": " + p + " puntos, " + halladas.length + " palabras · " + NIV[k].nombre + (plenas ? " · luz plena" : ""),
      frase: k >= 3 ? "sieFinBien" : "sieFinPoco"
    });
  }

  $("empezar").addEventListener("click", function(){
    Polilla.callar();
    inicio = Date.now(); estado(); andar();
  });
  $("borrar").addEventListener("click", borrar);
  $("mezclar").addEventListener("click", function(){
    for(var i = fuera.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)), t = fuera[i]; fuera[i] = fuera[j]; fuera[j] = t; }
    pintarPanal();
  });
  $("mandar").addEventListener("click", mandar);
  $("open-result").addEventListener("click", mostrar);
  var TILDE = {"Á":"A", "É":"E", "Í":"I", "Ó":"O", "Ú":"U", "Ü":"U"};
  document.addEventListener("keydown", function(e){
    if(document.querySelector("dialog[open]") || e.ctrlKey || e.metaKey || e.altKey || fin || !inicio) return;
    if(e.key === "Enter"){ e.preventDefault(); mandar(); }
    else if(e.key === "Backspace"){ e.preventDefault(); borrar(); }
    else if(/^[a-zñáéíóúü]$/i.test(e.key)){ var l = e.key.toUpperCase(); tipear(TILDE[l] || l); }
  });

  C.entrar(function(nombre, guardado, previo){
    jugador = nombre;
    if(guardado){ halladas = guardado.halladas; inicio = guardado.inicio; fin = guardado.fin; }
    else if(previo){ halladas = previo.detalle ? previo.detalle.split(",") : []; inicio = 1; fin = true; }
    if(fin){ cerrar(); if(guardado) C.enviar(puntos(), halladas.join(",")); setTimeout(mostrar, 300); }
    else if(inicio) andar();
    else { $("empezar").disabled = false; setTimeout(function(){ if(!inicio) Polilla.decir("sieSaludo"); }, 600); }
  });
})();
