// Siete letras hasta el 6/12/2026: palabras de 3 a 7 letras en 90 segundos.
// Desde el 7/12 se juega el panal (juegos/panal.js); esto queda para los días anteriores.
(function(){
  "use strict";
  if(Centro.dia >= 341) return;
  var C = Centro, $ = C.$, el = C.el;
  C.armar({juego:"siete", titulo:"Siete letras", ayuda:
    '<p>Con las siete letras armá todas las palabras que puedas en 90 segundos. Cada letra se usa una vez por palabra.</p>' +
    '<p class="tip">3 letras: 1 punto · 4: 2 · 5: 4 · 6: 6 · 7: 10. Las tildes no cuentan.</p>' +
    '<p class="tip">Un intento por día. Cuando empezás, el reloj no se frena.</p>'});
  var DURA = 90000, VALE = {3:1, 4:2, 5:4, 6:6, 7:10};
  var reto = C.delDia(SIETE);
  var base = reto[0].split(""), comunes = reto[1].split(" ");
  var validas = new Set(comunes.concat(reto[2] ? reto[2].split(" ") : []));
  var orden = base.map(function(l, i){ return i; }), usadas = [];
  var halladas = [], inicio = 0, fin = false, reloj, jugador = null;

  function puntos(){ return halladas.reduce(function(s, w){ return s + VALE[w.length]; }, 0); }
  function estado(){ C.guardar({halladas:halladas, inicio:inicio, fin:fin}); }

  function pintarLetras(){
    var caja = $("letras");
    caja.textContent = "";
    orden.forEach(function(i){
      var b = C.boton(base[i], "letra", function(){ tomar(i); });
      b.disabled = usadas.indexOf(i) >= 0;
      caja.appendChild(b);
    });
    var armada = $("armada");
    armada.textContent = usadas.map(function(i){ return base[i]; }).join("");
  }
  function pintarHalladas(){
    $("puntos").textContent = puntos();
    var ul = $("halladas");
    ul.textContent = "";
    halladas.slice().reverse().forEach(function(w){ ul.appendChild(el("li", w.length === 7 ? "plena" : "", w)); });
  }
  function tomar(i){
    if(fin || !inicio || usadas.indexOf(i) >= 0) return;
    usadas.push(i); Polilla.callar(); pintarLetras();
  }
  function mandar(){
    if(fin || !inicio || !usadas.length) return;
    var w = usadas.map(function(i){ return base[i]; }).join("");
    usadas = [];
    pintarLetras();
    if(w.length < 3) return C.aviso("Mínimo 3 letras");
    if(halladas.indexOf(w) >= 0){ C.sacudir($("letras")); if(!Polilla.decir("sieRepetida", {P:w})) C.aviso("Ya la tenías"); return; }
    if(!validas.has(w)){ C.sacudir($("letras")); if(!Polilla.decir("sieNo", {P:w})) C.aviso(w + " no está"); return; }
    halladas.push(w);
    estado();
    pintarHalladas();
    C.aviso("+" + VALE[w.length]);
    if(w.length === 7) Polilla.decir("sieSiete", {Y:jugador || "vos"});
  }

  function correr(){
    var queda = Math.max(0, inicio + DURA - Date.now());
    $("resto").textContent = Math.ceil(queda / 1000) + " s";
    $("tiempo").style.transform = "scaleX(" + queda / DURA + ")";
    $("tiempo").classList.toggle("poco", queda < 15000);
    if(queda <= 0) terminar();
  }
  function mostrarMesa(){
    $("intro").hidden = true;
    $("mesa").hidden = false;
    $("juego").hidden = fin;
    $("result-bar").hidden = !fin;
    pintarLetras();
    pintarHalladas();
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
    usadas = [];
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
    var faltan = comunes.filter(function(w){ return halladas.indexOf(w) < 0; })
      .sort(function(a, b){ return b.length - a.length; }).slice(0, 8);
    var extra = el("div", "solucion");
    if(faltan.length){
      extra.appendChild(el("p", "", "Algunas que se te escaparon"));
      extra.appendChild(el("p", "camino", faltan.join(" · ")));
    }
    var largas = halladas.filter(function(w){ return w.length >= 5; }).length;
    C.resultado({
      titulo: "¡Tiempo!",
      texto: puntos() + " puntos con " + halladas.length + (halladas.length === 1 ? " palabra." : " palabras."),
      extra: extra,
      compartir: "Siete letras #" + C.edicion + ": " + puntos() + " puntos, " + halladas.length + " palabras" + (largas ? " (" + largas + " de 5 o más)" : ""),
      frase: puntos() >= 20 ? "sieFinBien" : "sieFinPoco"
    });
  }

  $("empezar").addEventListener("click", function(){
    Polilla.callar();
    inicio = Date.now(); estado(); andar();
  });
  $("borrar").addEventListener("click", function(){ usadas.pop(); pintarLetras(); });
  $("mezclar").addEventListener("click", function(){
    for(var i = orden.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)), t = orden[i]; orden[i] = orden[j]; orden[j] = t; }
    pintarLetras();
  });
  $("mandar").addEventListener("click", mandar);
  $("open-result").addEventListener("click", mostrar);
  document.addEventListener("keydown", function(e){
    if(document.querySelector("dialog[open]") || e.ctrlKey || e.metaKey || e.altKey || fin || !inicio) return;
    if(e.key === "Enter"){ e.preventDefault(); mandar(); }
    else if(e.key === "Backspace"){ usadas.pop(); pintarLetras(); }
    else if(/^[a-zñ]$/i.test(e.key)){
      var l = e.key.toUpperCase();
      for(var i = 0; i < 7; i++) if(base[i] === l && usadas.indexOf(i) < 0) return tomar(i);
    }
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
