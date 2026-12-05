// Escalera: de una palabra a otra, cambiando una letra por paso.
(function(){
  "use strict";
  var C = Centro, $ = C.$, el = C.el;
  C.armar({juego:"escalera", titulo:"Escalera", ayuda:
    '<p>Transformá la palabra de partida en la de llegada cambiando <b>una sola letra por paso</b>. Cada escalón tiene que ser una palabra.</p>' +
    '<p class="tip">Tocá la casilla que querés cambiar, escribí la letra y confirmá con <b>ENTRAR</b>. Mientras no confirmes, podés corregirla sin gastar un paso.</p>' +
    '<p class="tip">Gana quien usa menos pasos. Deshacer vuelve atrás, pero el paso ya cuenta. Un intento por día.</p>'});
  var VALIDA = new Set(VALIDAS);
  var camino = C.delDia(ESCALERAS).split(" ");
  var origen = camino[0], destino = camino[camino.length - 1], ideal = camino.length - 1;
  var cadena = [origen], usados = 0, fin = null, sel = null, nuevaLetra = null, listo = false, jugador = null;
  var enter = null; // tecla ENTRAR
  var MAXIMO = 40;

  // la palabra actual con la letra que todavía no se confirmó
  function propuesta(){
    var w = cadena[cadena.length - 1];
    return nuevaLetra === null ? w : w.slice(0, sel) + nuevaLetra + w.slice(sel + 1);
  }
  function fila(caja, palabra, tocable){
    caja.textContent = "";
    palabra.split("").forEach(function(l, i){
      var t = el(tocable ? "button" : "span", "tile filled", l);
      if(l === destino[i]) t.classList.add("correct");
      if(tocable){
        t.type = "button";
        t.setAttribute("aria-pressed", sel === i);
        if(sel === i) t.classList.add("cursor");
        t.addEventListener("click", function(){ if(!listo || fin) return; if(sel !== i) nuevaLetra = null; sel = i; Polilla.callar(); pintar(); });
      }
      caja.appendChild(t);
    });
  }
  function pintar(){
    fila($("meta"), destino, false);
    var pasos = $("pasos");
    pasos.textContent = "";
    cadena.slice(0, -1).forEach(function(w){ var li = el("li", "fila"); fila(li, w, false); pasos.appendChild(li); });
    fila($("actual"), propuesta(), true);
    if(enter) enter.classList.toggle("ready", !fin && propuesta() !== cadena[cadena.length - 1]);
    pasos.scrollTop = pasos.scrollHeight;
    $("cuenta").textContent = usados + (usados === 1 ? " paso" : " pasos") + " · se puede en " + ideal;
    $("deshacer").disabled = !listo || !!fin || cadena.length < 2;
    $("rendir").disabled = !listo || !!fin;
    $("keyboard").hidden = !!fin;
    $("result-bar").hidden = !fin;
  }
  function estado(){ C.guardar({cadena:cadena, usados:usados, fin:fin}); }

  function letra(l){
    if(!listo || fin) return;
    if(sel === null) return C.aviso("Primero tocá la casilla que querés cambiar");
    nuevaLetra = l === cadena[cadena.length - 1][sel] ? null : l;
    Polilla.callar();
    pintar();
  }
  function borrar(){
    if(!listo || fin) return;
    nuevaLetra = null;
    pintar();
  }
  // solo ENTRAR gasta un paso
  function confirmar(){
    if(!listo || fin) return;
    var nueva = propuesta();
    if(nueva === cadena[cadena.length - 1]) return C.aviso("Cambiá una letra y tocá ENTRAR");
    if(!VALIDA.has(nueva)){
      C.sacudir($("actual"));
      if(!Polilla.decir("escInvalida", {P:nueva})) C.aviso(nueva + " no está en el diccionario");
      return;
    }
    var repetida = cadena.indexOf(nueva) >= 0;
    cadena.push(nueva);
    usados++;
    sel = null;
    nuevaLetra = null;
    if(nueva === destino) return terminar("llego");
    if(usados >= MAXIMO) return terminar("rendido");
    estado();
    pintar();
    C.animar($("actual"), [{transform:"translateY(14px)", opacity:.3}, {transform:"none", opacity:1}], {duration:260, easing:"cubic-bezier(.16,1,.3,1)"});
    var iguales = nueva.split("").filter(function(x, i){ return x === destino[i]; }).length;
    if(repetida) Polilla.decir("escVuelta", {P:nueva});
    else if(iguales === 4) Polilla.decir("escCerca");
  }

  function terminar(como){
    fin = como;
    sel = null;
    nuevaLetra = null;
    estado();
    pintar();
    C.enviar(fin === "llego" ? usados : 0, cadena.join(","));
    setTimeout(mostrar, 500);
  }
  function mostrar(){
    var llego = fin === "llego";
    var extra = el("div", "solucion");
    extra.appendChild(el("p", "", "Un camino posible"));
    extra.appendChild(el("p", "camino", camino.join(" → ")));
    C.resultado({
      titulo: llego ? "¡Arriba!" : "Quedó para otro día",
      texto: llego ? "Llegaste en " + usados + " pasos. Se podía en " + ideal + "." : "No llegaste a " + destino + ".",
      extra: extra,
      compartir: "Escalera #" + C.edicion + ": " + (llego ? usados + " pasos (se podía en " + ideal + ")" : "no llegué"),
      frase: !llego ? "escRendido" : usados <= ideal ? "escIdeal" : "escMas"
    });
  }

  $("deshacer").addEventListener("click", function(){
    if(!listo || fin || cadena.length < 2) return;
    cadena.pop(); sel = null; nuevaLetra = null; estado(); pintar(); Polilla.decir("escAtras");
  });
  var seguro = 0;
  $("rendir").addEventListener("click", function(){
    if(!listo || fin) return;
    if(Date.now() - seguro < 3500) return terminar("rendido");
    seguro = Date.now();
    C.aviso("Tocá “Me rindo” otra vez para confirmar");
  });
  $("open-result").addEventListener("click", mostrar);

  var teclas = ["QWERTYUIOP", "ASDFGHJKLÑ", "ZXCVBNM"];
  teclas.forEach(function(f){
    var k = el("div", "krow");
    f.split("").forEach(function(l){ k.appendChild(C.boton(l, "key", function(){ letra(l); })); });
    if(f === teclas[2]){
      enter = C.boton("ENTRAR", "key wide", confirmar);
      k.insertBefore(enter, k.firstChild);
      var atras = C.boton("", "key wide", borrar);
      atras.setAttribute("aria-label", "Borrar");
      atras.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7z"/><path d="M12 9.5l5 5M17 9.5l-5 5"/></svg>';
      k.appendChild(atras);
    }
    $("keyboard").appendChild(k);
  });
  document.addEventListener("keydown", function(e){
    if(document.querySelector("dialog[open]") || e.ctrlKey || e.metaKey || e.altKey) return;
    if(e.key === "ArrowLeft" || e.key === "ArrowRight"){
      sel = sel === null ? 0 : (sel + (e.key === "ArrowLeft" ? 4 : 1)) % 5; nuevaLetra = null; pintar();
    } else if(e.key === "Backspace"){ borrar(); }
    else if(e.key === "Enter"){ if(e.target.matches && e.target.matches("button:focus-visible")) return; e.preventDefault(); confirmar(); }
    else if(/^[a-zñ]$/i.test(e.key)) letra(e.key.toUpperCase());
  });

  pintar();
  C.entrar(function(nombre, guardado, previo){
    jugador = nombre;
    listo = true;
    if(guardado){ cadena = guardado.cadena; usados = guardado.usados; fin = guardado.fin; }
    else if(previo){ cadena = previo.detalle.split(","); usados = previo.puntos || cadena.length - 1; fin = previo.puntos ? "llego" : "rendido"; }
    pintar();
    if(fin){ if(guardado) C.enviar(fin === "llego" ? usados : 0, cadena.join(",")); setTimeout(mostrar, 300); }
    else if(!usados) setTimeout(function(){ Polilla.decir("escSaludo"); }, 600);
  });
})();
