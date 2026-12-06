// Marcador compartido. El servidor está en servidor/worker.js (Cloudflare Workers + D1).
var Marcador = (function(){
  "use strict";
  var URL_API = "https://wordle-marcador.aguhb.workers.dev/";
  var LETRA = {correct:"c", present:"p", absent:"a"};
  var COLOR = {c:"correct", p:"present", a:"absent"};
  var ERRORES = {
    pin:"Ese PIN no coincide.",
    codigo:"Ese código de invitación no sirve.",
    debil:"Elegí 6 números que no sean repetidos ni una escalera.",
    bloqueado:"Demasiados intentos. Esperá un rato antes de probar de nuevo.",
    red:"No hay conexión con el marcador. Probá de nuevo."
  };

  var dialog, cuerpo, partidaActual = null, datos = null, periodo = "mes", activo = false;

  // El día de juego, el mismo para todas las páginas: cambia a la medianoche argentina,
  // a la misma hora en todos los celulares y en el servidor (diaActual en servidor/worker.js).
  var EPOCH = Date.UTC(2026, 0, 1, 3);
  var DIA = Math.floor((Date.now() - EPOCH) / 86400000) + 1;
  // Desde el 7/12/2026 (día 341) los marcadores se ven con cuadros y el general arranca en "Hoy".
  // Hasta el 6/12 se ven como antes (pintar y pintarCentro).
  var CUADROS = DIA >= 341;

  // Días reiniciados: día -> vuelta. Lo jugado en una vuelta anterior no vale, ni en el celular
  // ni en el servidor (servidor/worker.js tiene la misma tabla). Ver README, "Reiniciar un día".
  var REINICIOS = {339:1};
  function vuelta(dia){ return REINICIOS[dia] || 0; }
  function vigente(x){ return !!x && (x.r || 0) === vuelta(x.dia); }

  function leer(k){ try{ return JSON.parse(localStorage.getItem("wordle-es-" + k)); }catch(e){ return null; } }
  function escribir(k, v){ try{ localStorage.setItem("wordle-es-" + k, JSON.stringify(v)); }catch(e){} }
  function sesion(){ return activo ? leer("sesion") : null; }

  function pedir(cuerpoPedido){
    var corte = new AbortController();
    var reloj = setTimeout(function(){ corte.abort(); }, 25000);
    var opciones = {signal:corte.signal};
    if(cuerpoPedido){
      // text/plain evita una consulta previa de CORS en cada envío
      opciones.method = "POST";
      opciones.headers = {"Content-Type":"text/plain;charset=utf-8"};
      opciones.body = JSON.stringify(cuerpoPedido);
    }
    return fetch(URL_API, opciones)
      .then(function(r){ return r.json(); })
      .catch(function(){ return {ok:false, error:"red"}; })
      .then(function(r){ clearTimeout(reloj); return r; });
  }
  // Quien ya puso su PIN en esta visita no lo repite al pasar de un juego a otro.
  function adentro(v){
    try{
      if(v === undefined) return sessionStorage.getItem("wordle-es-adentro");
      sessionStorage.setItem("wordle-es-adentro", v);
    }catch(e){ return null; }
  }
  function con(accion, extra){
    var s = sesion();
    return pedir(Object.assign({accion:accion, pase:s.pase}, extra));
  }

  // ---- envío de partidas, con reintento si falla la conexión ----
  var enviando = null;
  function encolar(){
    var s = sesion();
    if(!s || !partidaActual) return;
    var cola = leer("pendientes3") || [];
    if(!cola.some(function(p){ return p.dia === partidaActual.dia && p.nombre === s.nombre; })){
      cola.push({dia:partidaActual.dia, nombre:s.nombre, grilla:partidaActual.grilla, r:vuelta(partidaActual.dia)});
      escribir("pendientes3", cola);
    }
  }
  // Palabrita usa su cola de siempre; los demás juegos, la de "retos-pendientes".
  var COLAS = [["pendientes3", "guardar"], ["retos-pendientes", "reto"]];
  function mismo(a, b){ return a.dia === b.dia && a.nombre === b.nombre && a.juego === b.juego; }
  function enviar(){
    if(enviando) return enviando;
    var s = sesion(), p, cola, accion;
    for(var i = 0; s && !p && i < COLAS.length; i++){
      cola = COLAS[i][0]; accion = COLAS[i][1];
      p = (leer(cola) || []).filter(function(x){ return x.nombre === s.nombre; })[0];
    }
    if(!p) return Promise.resolve(true);
    estado("Guardando en el marcador…");
    var extra = p.juego ? {juego:p.juego, dia:p.dia, puntos:p.puntos, detalle:p.detalle} : {dia:p.dia, grilla:p.grilla};
    extra.r = p.r || 0;
    enviando = con(accion, extra).then(function(r){
      enviando = null;
      if(r.ok || r.error === "datos"){ // "datos": el servidor no la va a aceptar nunca
        escribir(cola, (leer(cola) || []).filter(function(x){ return !mismo(x, p); }));
        // lo rechazado no se tira: queda guardado en el celular por si hay que recuperarlo
        if(!r.ok) escribir("rechazadas", (leer("rechazadas") || []).concat(p));
        estado(r.ok ? "Guardado en el marcador." : "El marcador no aceptó esta partida.");
        return enviar();
      }
      estado(r.error === "pase" ? "Tu ingreso venció: volvé a entrar."
                               : "Sin conexión: se guarda la próxima vez que abras el juego.");
      return false;
    });
    return enviando;
  }
  function estado(texto){
    var linea = document.getElementById("save-line");
    if(linea) linea.textContent = texto;
  }

  // ---- cálculo ----
  function puntaje(p){ return p.gano ? p.intentos : 7; }
  function fecha(dia){ return new Date(Date.UTC(2026,0,dia)); }
  function resumen(partidas, jugadores, hoy){
    var mes = fecha(hoy).getUTCMonth(), anio = fecha(hoy).getUTCFullYear();
    var visibles = partidas.filter(function(p){
      if(p.intentos === null) return false;
      return periodo === "todo" || (fecha(p.dia).getUTCMonth() === mes && fecha(p.dia).getUTCFullYear() === anio);
    });
    var st = {}, dias = {}, empates = 0;
    jugadores.forEach(function(n){ st[n] = {ganados:0, jugadas:0, aciertos:0, suma:0, racha:0, mejor:0}; });
    visibles.forEach(function(p){
      var s = st[p.nombre];
      if(!s) return;
      (dias[p.dia] = dias[p.dia] || []).push(p);
      s.jugadas++;
      if(p.gano){ s.aciertos++; s.suma += p.intentos; }
    });
    Object.keys(dias).forEach(function(d){
      var lista = dias[d];
      if(lista.length < 2) return; // sin rival no hay duelo
      var min = Math.min.apply(null, lista.map(puntaje));
      var mejores = lista.filter(function(p){ return puntaje(p) === min; });
      if(mejores.length === 1) st[mejores[0].nombre].ganados++; else empates++;
    });
    jugadores.forEach(function(n){
      var ganadas = visibles.filter(function(p){ return p.nombre === n && p.gano; })
        .map(function(p){ return p.dia; }).sort(function(a,b){ return a - b; });
      var corrida = 0;
      ganadas.forEach(function(d, i){
        corrida = i && d === ganadas[i-1] + 1 ? corrida + 1 : 1;
        st[n].mejor = Math.max(st[n].mejor, corrida);
      });
      if(ganadas.length && ganadas[ganadas.length-1] >= hoy - 1) st[n].racha = corrida;
    });
    return {st:st, empates:empates, duelos:Object.keys(dias).filter(function(d){ return dias[d].length > 1; }).length};
  }

  // ---- interfaz ----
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
  function limpiar(){ cuerpo.textContent = ""; }

  function aviso(texto, reintento){
    limpiar();
    cuerpo.appendChild(el("p", "", texto));
    if(reintento){
      var fila = el("div", "modal-btns");
      fila.appendChild(boton("Reintentar", "btn", reintento));
      cuerpo.appendChild(fila);
    }
  }

  // Selector de jugador: pide el PIN siempre. El celular guarda un pase, nunca el PIN.
  function selector(caja, listo){
    var elegido = null, dibujado = "";
    function mensaje(texto){ caja.textContent = ""; caja.appendChild(el("p", "", texto)); }
    function campo(nombre, secreto){
      var c = el("input");
      c.type = secreto ? "password" : "text"; c.autocomplete = "off"; c.maxLength = 8;
      if(secreto) c.inputMode = "numeric"; else c.autocapitalize = "characters";
      c.placeholder = nombre; c.setAttribute("aria-label", nombre);
      return c;
    }
    function dibujar(lista){
      var nombres = lista.jugadores, sinPin = lista.sinPin || [], conCodigo = lista.conCodigo || [];
      if(JSON.stringify(lista) === dibujado || elegido) return;
      dibujado = JSON.stringify(lista);
      caja.textContent = "";
      var form = el("form");
      var quienes = el("div", "chips");
      var paso = el("div"); paso.hidden = true;
      var ayuda = el("p");
      var codigo = campo("Código", false), pin = campo("PIN", true);
      var nuevo = campo("PIN nuevo", true), repetir = campo("Repetí", true);
      var error = el("p", "error"); error.setAttribute("role", "alert");
      var entrar = el("button", "btn principal", "Entrar"); entrar.type = "submit";
      var fila = el("div", "modal-btns"); fila.appendChild(entrar);
      [ayuda, codigo, pin, nuevo, repetir, error, fila].forEach(function(x){ paso.appendChild(x); });

      // "entrar" (PIN), "crear" (primera vez), "invitacion" (primera vez con código) o "actualizar"
      var modo;
      function mostrar(m){
        modo = m;
        ayuda.textContent = m === "invitacion" ? "Primera vez: escribí tu código y creá un PIN de 6 números."
          : m === "crear" ? "Primera vez: creá tu PIN de 6 números."
          : m === "actualizar" ? "Ahora el PIN es de 6 números. Elegí el nuevo." : "";
        ayuda.hidden = m === "entrar";
        codigo.hidden = m !== "invitacion";
        pin.hidden = m !== "entrar";
        nuevo.hidden = repetir.hidden = m === "entrar";
        entrar.textContent = m === "entrar" ? "Entrar" : "Guardar PIN";
        error.textContent = "";
        (m === "invitacion" ? codigo : m === "entrar" ? pin : nuevo).focus();
      }

      nombres.forEach(function(n){
        var b = boton("", "jugador", function(){
          quienes.classList.add("elegido");
          elegido = n;
          Array.prototype.forEach.call(quienes.children, function(x){ x.setAttribute("aria-pressed", x === b); });
          paso.hidden = false;
          codigo.value = pin.value = nuevo.value = repetir.value = "";
          mostrar(sinPin.indexOf(n) < 0 ? "entrar" : conCodigo.indexOf(n) >= 0 ? "invitacion" : "crear");
        });
        var ficha = el("span", "ficha", n.charAt(0));
        ficha.setAttribute("aria-hidden", "true");
        b.appendChild(ficha); b.appendChild(el("span", "", n));
        b.setAttribute("aria-pressed", "false");
        quienes.appendChild(b);
      });
      form.appendChild(quienes); form.appendChild(paso);
      form.addEventListener("submit", function(e){
        e.preventDefault();
        if(!elegido) return;
        var pases = leer("pases") || {};
        var datosEntrada = {accion:"entrar", nombre:elegido, previo:pases[elegido]};
        if(modo === "entrar" || modo === "actualizar"){
          if(!pin.value){ error.textContent = "Escribí tu PIN."; return; }
          datosEntrada.pin = pin.value;
        }
        if(modo !== "entrar"){
          if(!/^\d{6}$/.test(nuevo.value)){ error.textContent = "El PIN son 6 números."; return; }
          if(nuevo.value !== repetir.value){ error.textContent = "Los dos PIN no coinciden."; return; }
          datosEntrada.nuevo = nuevo.value;
          if(modo === "invitacion") datosEntrada.codigo = codigo.value;
        }
        var etiqueta = entrar.textContent;
        entrar.disabled = true; entrar.textContent = "Entrando…"; error.textContent = "";
        pedir(datosEntrada).then(function(r){
          entrar.disabled = false; entrar.textContent = etiqueta;
          if(r.error === "actualizar") return mostrar("actualizar");
          if(!r.ok){ error.textContent = ERRORES[r.error] || ERRORES.red; return; }
          pases[elegido] = r.pase;
          escribir("pases", pases);
          escribir("sesion", {nombre:elegido, pase:r.pase});
          listo(elegido);
        });
      });
      caja.appendChild(form);
    }
    function cargar(){
      var guardados = leer("nombres3");
      if(guardados) dibujar(guardados); else mensaje("Cargando…");
      pedir().then(function(r){
        if(r.ok){ var lista = {jugadores:r.jugadores, sinPin:r.sinPin, conCodigo:r.conCodigo}; escribir("nombres3", lista); dibujar(lista); }
        else if(!guardados){
          mensaje(ERRORES.red);
          caja.appendChild(boton("Reintentar", "link", cargar));
        }
      });
    }
    cargar();
  }

  // Primera pantalla: no se puede jugar sin decidir quién juega.
  function elegir(listo){
    var quien = document.getElementById("who");
    var decidido = false;
    function terminar(nombre){
      if(decidido) return;
      decidido = true;
      activo = true;
      adentro(nombre);
      quien.close();
      listo(nombre);
      enviar();
    }
    var previa = leer("sesion");
    if(previa && previa.pase && adentro() === previa.nombre){
      activo = true;
      listo(previa.nombre);
      enviar();
      return;
    }
    quien.addEventListener("cancel", function(e){ e.preventDefault(); });
    quien.addEventListener("close", function(){ if(!decidido) quien.showModal(); });
    quien.showModal();
    selector(document.getElementById("who-body"), terminar);
  }

  // Cambiar de jugador vuelve a la primera pantalla, con el tablero de cada uno.
  function salir(){
    try{ localStorage.removeItem("wordle-es-sesion"); sessionStorage.removeItem("wordle-es-adentro"); }catch(e){}
    location.reload();
  }


  function vistaTabla(){
    if(datos) pintar(); else aviso("Cargando el marcador…");
    enviar().then(function(){ return con("marcador"); }).then(function(r){
      if(!sesion()) return;
      if(r.error === "pase") return salir();
      if(!r.ok){
        aviso(ERRORES[r.error] || ERRORES.red, vistaTabla);
        var fila = el("div", "modal-btns"); fila.appendChild(boton("Cambiar de jugador", "link", salir));
        cuerpo.appendChild(fila);
        return;
      }
      datos = r;
      pintar();
    });
  }

  function deHoy(nombre){
    return datos.partidas.filter(function(p){ return p.dia === datos.hoy && p.nombre === nombre; })[0];
  }

  function pintar(){
    if(CUADROS) return pintarCuadros();
    limpiar();
    var yo = sesion().nombre;
    var res = resumen(datos.partidas, datos.jugadores, datos.hoy);

    var hoy = el("div", "hoy");
    datos.jugadores.forEach(function(n){
      var col = el("div");
      var p = deHoy(n);
      col.appendChild(el("strong", "", n));
      col.appendChild(el("p", "", !p ? "Todavía no jugó" : p.intentos === null ? "Ya jugó. Terminá la tuya para verla."
        : "Hoy: " + (p.gano ? p.intentos : "X") + "/6"));
      if(p && p.grilla){
        var g = el("div", "mini");
        g.setAttribute("aria-hidden", "true");
        p.grilla.split(",").forEach(function(f){
          var linea = el("div");
          f.split("").forEach(function(c){ linea.appendChild(el("span", "tile " + COLOR[c])); });
          g.appendChild(linea);
        });
        col.appendChild(g);
      }
      hoy.appendChild(col);
    });
    cuerpo.appendChild(hoy);

    var filtro = el("div", "chips filtro");
    [["mes","Este mes"],["todo","Histórico"]].forEach(function(op){
      var b = boton(op[1], "btn", function(){ periodo = op[0]; pintar(); });
      b.setAttribute("aria-pressed", periodo === op[0]);
      filtro.appendChild(b);
    });
    cuerpo.appendChild(filtro);

    var orden = datos.jugadores.slice().sort(function(a,b){ return res.st[b].ganados - res.st[a].ganados; });
    var lider = "Todavía no hay duelos: hace falta que jueguen al menos dos el mismo día.";
    if(res.duelos && orden.length > 1){
      var a = res.st[orden[0]].ganados, b = res.st[orden[1]].ganados;
      lider = a === b ? "Van empatados, " + a + " a " + b + "." : "Va ganando " + orden[0] + ", " + a + " a " + b + ".";
    }
    cuerpo.appendChild(el("p", "lider", lider));

    var tabla = el("table");
    var cab = tabla.insertRow();
    cab.appendChild(el("td"));
    datos.jugadores.forEach(function(n){ var th = el("th", "", n); th.scope = "col"; cab.appendChild(th); });
    [
      ["Días ganados", function(s){ return s.ganados; }],
      ["Partidas", function(s){ return s.jugadas; }],
      ["Aciertos", function(s){ return s.jugadas ? Math.round(100 * s.aciertos / s.jugadas) + "%" : "–"; }],
      ["Promedio de intentos", function(s){ return s.aciertos ? (s.suma / s.aciertos).toFixed(1).replace(".", ",") : "–"; }],
      ["Racha actual", function(s){ return s.racha; }],
      ["Mejor racha", function(s){ return s.mejor; }]
    ].forEach(function(m){
      var tr = tabla.insertRow();
      var th = el("th", "", m[0]); th.scope = "row"; tr.appendChild(th);
      datos.jugadores.forEach(function(n){ tr.appendChild(el("td", "", m[1](res.st[n]))); });
    });
    cuerpo.appendChild(tabla);
    if(res.empates) cuerpo.appendChild(el("p", "", "Empates: " + res.empates));

    var pie = el("p", "", "Jugás como " + yo + ". ");
    pie.appendChild(boton("Cambiar", "link", salir));
    cuerpo.appendChild(pie);
  }

  // ---- La Polillera: todos los juegos ----
  var JUEGOS = [
    {id:"palabrita", nombre:"Palabrita"},
    {id:"escalera", nombre:"Escalera"},
    {id:"siete", nombre:"Siete letras"},
    {id:"memoria", nombre:"Memoria"},
    {id:"cubos", nombre:"Cubitos"}
  ];
  var vista = null; // null: tabla de Palabrita; "general"; o el id de un juego nuevo

  // valor: cuanto más chico, mejor. null: todavía oculto.
  function normalizar(d){
    var filas = d.partidas.map(function(p){
      return {juego:"palabrita", dia:p.dia, nombre:p.nombre,
        valor:p.intentos === null ? null : puntaje(p),
        texto:p.intentos === null ? null : (p.gano ? p.intentos : "X") + "/6"};
    });
    (d.retos || []).forEach(function(r){
      var oculto = r.puntos === null;
      // Cubitos: el detalle termina en ",T123" (décimas acumuladas); desempata el que tardó menos
      var t = /T(\d+)$/.exec(r.detalle || ""), decimas = t ? Number(t[1]) : 99999;
      filas.push({juego:r.juego, dia:r.dia, nombre:r.nombre,
        valor:oculto ? null : r.juego === "escalera" ? (r.puntos || 999) : r.juego === "cubos" ? -r.puntos * 100000 + decimas : -r.puntos,
        puntos:r.puntos,
        texto:oculto ? null : r.juego === "escalera" ? (r.puntos ? r.puntos + " pasos" : "Sin llegar")
          : r.juego === "memoria" ? r.puntos + " luces"
          : r.puntos + " puntos" + (r.juego === "cubos" && t ? " en " + (Number(t[1]) / 10).toFixed(1).replace(".", ",") + " s" : ""),
        corto:oculto ? null : r.juego === "escalera" && !r.puntos ? "no llegó" : String(r.puntos),
        sub:oculto || r.juego !== "cubos" || !t ? null : (Number(t[1]) / 10).toFixed(1).replace(".", ",") + " s"});
    });
    filas.forEach(function(f){ if(f.juego === "palabrita") f.corto = f.texto; });
    return filas;
  }

  // El duelo de un juego en un día: gana el único con el valor más chico, si jugaron al menos dos.
  // filas: las de ese juego y ese día, sin las ocultas. Lo usan los días ganados y la tabla de hoy,
  // así nunca pueden decir cosas distintas. 999 es "no llegó" en Escalera: nunca gana.
  function duelo(filas){
    if(filas.length < 2) return null;
    var min = Math.min.apply(null, filas.map(function(f){ return f.valor; }));
    var mejores = filas.filter(function(f){ return f.valor === min; }).map(function(f){ return f.nombre; });
    if(min === 999) mejores = [];
    return {mejores:mejores, ganador:mejores.length === 1 ? mejores[0] : null};
  }

  // cual: "hoy", "mes" o "todo" (si no se dice, el filtro elegido en pantalla)
  function ganados(filas, jugadores, hoy, cual){
    cual = cual || periodo;
    var cuenta = {}, dias = {};
    jugadores.forEach(function(n){ cuenta[n] = 0; });
    var mes = fecha(hoy).getUTCMonth(), anio = fecha(hoy).getUTCFullYear();
    filas.forEach(function(f){
      if(f.valor === null) return;
      if(cual === "hoy" && f.dia !== hoy) return;
      if(cual === "mes" && (fecha(f.dia).getUTCMonth() !== mes || fecha(f.dia).getUTCFullYear() !== anio)) return;
      (dias[f.juego + f.dia] = dias[f.juego + f.dia] || []).push(f);
    });
    Object.keys(dias).forEach(function(k){
      var d = duelo(dias[k]);
      if(d && d.ganador && cuenta[d.ganador] !== undefined) cuenta[d.ganador]++;
    });
    return cuenta;
  }

  function pintarCentro(){
    if(CUADROS) return pintarCentroCuadros();
    limpiar();
    var filas = normalizar(datos), nombres = datos.jugadores, hoy = datos.hoy;
    var elegidos = vista === "general" ? JUEGOS : JUEGOS.filter(function(j){ return j.id === vista; });

    var filtro = el("div", "chips filtro");
    [["mes","Este mes"],["todo","Histórico"]].forEach(function(op){
      var b = boton(op[1], "btn", function(){ periodo = op[0]; pintarCentro(); });
      b.setAttribute("aria-pressed", periodo === op[0]);
      filtro.appendChild(b);
    });

    if(vista !== "general"){
      var lista = el("table");
      nombres.forEach(function(n){
        var f = filas.filter(function(x){ return x.juego === vista && x.dia === hoy && x.nombre === n; })[0];
        var tr = lista.insertRow();
        var th = el("th", "", n); th.scope = "row"; tr.appendChild(th);
        tr.appendChild(el("td", "", !f ? "Todavía no jugó" : f.texto === null ? "Ya jugó. Terminá la tuya para verlo." : f.texto));
      });
      cuerpo.appendChild(el("p", "lider", "Hoy"));
      cuerpo.appendChild(lista);
    }
    cuerpo.appendChild(filtro);

    var total = ganados(filas.filter(function(f){ return elegidos.some(function(j){ return j.id === f.juego; }); }), nombres, hoy);
    var orden = nombres.slice().sort(function(a,b){ return total[b] - total[a]; });
    cuerpo.appendChild(el("p", "lider", !total[orden[0]] ? "Todavía no hay duelos ganados."
      : total[orden[0]] === total[orden[1]] ? "Hay empate en la punta, con " + total[orden[0]] + "."
      : "Va ganando " + orden[0] + " con " + total[orden[0]] + "."));

    var tabla = el("table");
    var cab = tabla.insertRow();
    cab.appendChild(el("td"));
    nombres.forEach(function(n){ var th = el("th", "", n); th.scope = "col"; cab.appendChild(th); });
    function fila(titulo, valores){
      var tr = tabla.insertRow();
      var th = el("th", "", titulo); th.scope = "row"; tr.appendChild(th);
      nombres.forEach(function(n){ tr.appendChild(el("td", "", valores[n])); });
    }
    if(vista === "general"){
      JUEGOS.forEach(function(j){ fila(j.nombre, ganados(filas.filter(function(f){ return f.juego === j.id; }), nombres, hoy)); });
      fila("Total", total);
      cuerpo.appendChild(tabla);
      cuerpo.appendChild(el("p", "", "Días ganados: el mejor resultado de cada juego, cuando jugaron al menos dos."));
    } else {
      var jugadas = {}, record = {};
      nombres.forEach(function(n){
        var mias = filas.filter(function(f){ return f.juego === vista && f.nombre === n && f.valor !== null; });
        jugadas[n] = mias.length;
        var buenas = mias.filter(function(f){ return f.valor !== 999; }).sort(function(a,b){ return a.valor - b.valor; });
        record[n] = buenas.length ? buenas[0].puntos : "–";
      });
      fila("Días ganados", total);
      fila("Partidas", jugadas);
      fila(vista === "escalera" ? "Menos pasos" : "Récord", record);
      cuerpo.appendChild(tabla);
    }
    var pie = el("p", "", "Jugás como " + sesion().nombre + ". ");
    pie.appendChild(boton("Cambiar", "link", salir));
    cuerpo.appendChild(pie);
  }

  // ---- Marcador con cuadros (desde el 7/12/2026) ----
  var UNIDAD = {palabrita:"intentos", escalera:"pasos", siete:"puntos", memoria:"luces", cubos:"puntos"};
  var SEMANA = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

  // El mejor de una fila de estadísticas. valores: nombre -> número (más chico es mejor) o null si
  // no cuenta. Devuelve nombre -> "mejor" (el único) o "empate" (varios arriba).
  function mejorDeFila(valores){
    var cuentan = Object.keys(valores).filter(function(n){ return valores[n] !== null && valores[n] !== undefined; });
    if(!cuentan.length) return {};
    var min = Math.min.apply(null, cuentan.map(function(n){ return valores[n]; }));
    var arriba = cuentan.filter(function(n){ return valores[n] === min; }), r = {};
    arriba.forEach(function(n){ r[n] = arriba.length === 1 ? "mejor" : "empate"; });
    return r;
  }
  function porJugador(nombres, f){ var r = {}; nombres.forEach(function(n){ r[n] = f(n); }); return r; }

  // filas: [{titulo, unidad, total, celdas: nombre -> {texto, sub, clase, nodo, etiqueta}}]
  function cuadros(nombres, filas){
    var yo = sesion() && sesion().nombre;
    var tabla = el("table", "cuadros");
    var cab = tabla.insertRow();
    cab.appendChild(el("td"));
    nombres.forEach(function(n){ var th = el("th", n === yo ? "yo" : "", n); th.scope = "col"; cab.appendChild(th); });
    filas.forEach(function(f){
      var tr = tabla.insertRow();
      if(f.total) tr.className = "total";
      var th = el("th", "", f.titulo); th.scope = "row";
      if(f.unidad) th.appendChild(el("small", "", f.unidad));
      tr.appendChild(th);
      nombres.forEach(function(n){
        var c = f.celdas[n] || {texto:"·", clase:"falta"};
        var td = el("td", c.clase || "", c.texto);
        if(c.sub) td.appendChild(el("small", "", c.sub));
        if(c.nodo) td.appendChild(c.nodo);
        if(c.etiqueta) td.setAttribute("aria-label", c.etiqueta);
        tr.appendChild(td);
      });
    });
    return tabla;
  }

  // La fila de hoy de un juego: verde el mejor por ahora, amarillo si empatan arriba,
  // rayado si ya jugó pero todavía no lo podés ver, y un punto si no jugó.
  function filaDeHoy(juego, deHoy, nombres, titulo){
    var deJuego = deHoy.filter(function(f){ return f.juego === juego; });
    var d = duelo(deJuego.filter(function(f){ return f.valor !== null; }));
    var celdas = porJugador(nombres, function(n){
      var f = deJuego.filter(function(x){ return x.nombre === n; })[0];
      if(!f) return {texto:"·", clase:"falta", etiqueta:n + ": todavía no jugó"};
      if(f.valor === null) return {texto:"jugó", clase:"oculto", etiqueta:n + " ya jugó: lo ves cuando juegues vos"};
      var marca = d && d.mejores.indexOf(n) >= 0 ? (d.mejores.length === 1 ? "mejor" : "empate") : "";
      return {texto:f.corto, sub:f.sub, clase:marca + (f.corto.length > 4 ? " palabra" : "")};
    });
    return {titulo:titulo, unidad:UNIDAD[juego], celdas:celdas};
  }

  function leyenda(){
    var p = el("p", "leyenda");
    [["l-mejor", "el mejor por ahora"], ["l-empate", "empate: no suma"],
     ["l-oculto", "jugó: lo ves cuando juegues vos"], ["l-falta", "todavía no jugó"]].forEach(function(x){
      var s = el("span");
      s.appendChild(el("i", x[0], x[0] === "l-falta" ? "·" : ""));
      s.appendChild(document.createTextNode(x[1]));
      p.appendChild(s);
    });
    return p;
  }
  function filtro(opciones, repintar){
    var caja = el("div", "chips filtro");
    opciones.forEach(function(op){
      var b = boton(op[1], "btn", function(){ periodo = op[0]; repintar(); });
      b.setAttribute("aria-pressed", periodo === op[0]);
      caja.appendChild(b);
    });
    return caja;
  }
  function piePagina(){
    var pie = el("p", "", "Jugás como " + sesion().nombre + ". ");
    pie.appendChild(boton("Cambiar", "link", salir));
    cuerpo.appendChild(pie);
  }
  function mini(grilla){
    var g = el("div", "mini");
    g.setAttribute("aria-hidden", "true");
    grilla.split(",").forEach(function(f){
      var linea = el("div");
      f.split("").forEach(function(c){ linea.appendChild(el("span", "tile " + COLOR[c])); });
      g.appendChild(linea);
    });
    return g;
  }
  // fila de conteos (días ganados, rachas…): se destaca el que más tiene, si tiene algo
  function filaDeConteo(titulo, unidad, cuenta, nombres, total){
    var marcas = mejorDeFila(porJugador(nombres, function(n){ return cuenta[n] > 0 ? -cuenta[n] : null; }));
    return {titulo:titulo, unidad:unidad, total:total,
      celdas:porJugador(nombres, function(n){ return {texto:cuenta[n], clase:marcas[n] || ""}; })};
  }
  function textoLider(total, nombres, prefijo){
    var orden = nombres.slice().sort(function(a, b){ return total[b] - total[a]; });
    if(!total[orden[0]]) return null;
    if(orden.length > 1 && total[orden[0]] === total[orden[1]]) return prefijo + "van empatados en la punta, con " + total[orden[0]] + ".";
    return prefijo + "va ganando " + orden[0] + ", " + total[orden[0]] + " a " + (orden.length > 1 ? total[orden[1]] : 0) + ".";
  }

  // General, "Hoy": los cinco juegos del día y quién va ganando cada uno
  function pintarHoy(filas, nombres, hoy){
    var deHoy = filas.filter(function(f){ return f.dia === hoy; });
    var total = ganados(filas, nombres, hoy, "hoy");
    var ocultos = deHoy.some(function(f){ return f.valor === null; });
    var lider = textoLider(total, nombres, "Hoy ");
    cuerpo.appendChild(el("p", "lider", lider ? lider.charAt(0).toUpperCase() + lider.slice(1)
      : ocultos ? "Jugá para ver cómo vienen los demás." : "Todavía no hay duelos hoy."));
    var f = fecha(hoy), faltan = nombres.length * JUEGOS.length - deHoy.length;
    var queda = Math.max(0, EPOCH + DIA * 86400000 - Date.now()), h = Math.floor(queda / 3600000), m = Math.floor(queda / 60000) % 60;
    cuerpo.appendChild(el("p", "sub", SEMANA[f.getUTCDay()] + " " + f.getUTCDate() + "/" + (f.getUTCMonth() + 1) + " · " +
      (faltan > 0 ? "faltan " + faltan + " de " + nombres.length * JUEGOS.length + " partidas" : "ya jugaron todos") +
      " · cierra en " + (h ? h + " h " : "") + m + " min"));
    var lista = JUEGOS.map(function(j){ return filaDeHoy(j.id, deHoy, nombres, j.nombre); });
    lista.push(filaDeConteo("Ganados", "hoy", total, nombres, true));
    cuerpo.appendChild(cuadros(nombres, lista));
    cuerpo.appendChild(leyenda());
  }

  // Marcador general y el de cada juego nuevo
  function pintarCentroCuadros(){
    limpiar();
    var filas = normalizar(datos), nombres = datos.jugadores, hoy = datos.hoy, general = vista === "general";
    var repintar = pintarCentroCuadros;
    if(!general){
      if(periodo === "hoy") periodo = "mes";
      var juego = JUEGOS.filter(function(j){ return j.id === vista; })[0];
      cuerpo.appendChild(cuadros(nombres, [filaDeHoy(juego.id, filas.filter(function(f){ return f.dia === hoy; }), nombres, "Hoy")]));
      cuerpo.appendChild(leyenda());
    }
    cuerpo.appendChild(filtro((general ? [["hoy", "Hoy"]] : []).concat([["mes", "Este mes"], ["todo", "Histórico"]]), repintar));
    if(general && periodo === "hoy"){ pintarHoy(filas, nombres, hoy); return piePagina(); }

    var elegidos = general ? JUEGOS : JUEGOS.filter(function(j){ return j.id === vista; });
    var de = filas.filter(function(f){ return elegidos.some(function(j){ return j.id === f.juego; }); });
    var total = ganados(de, nombres, hoy);
    cuerpo.appendChild(el("p", "lider", (function(t){ return t ? t.charAt(0).toUpperCase() + t.slice(1) : "Todavía no hay duelos ganados."; })(textoLider(total, nombres, ""))));
    var lista = [];
    if(general){
      JUEGOS.forEach(function(j){
        lista.push(filaDeConteo(j.nombre, "días ganados", ganados(filas.filter(function(f){ return f.juego === j.id; }), nombres, hoy), nombres));
      });
      lista.push(filaDeConteo("Total", "días ganados", total, nombres, true));
    } else {
      lista.push(filaDeConteo("Días ganados", "", total, nombres));
      var mias = porJugador(nombres, function(n){
        return de.filter(function(f){ return f.nombre === n && f.valor !== null; });
      });
      lista.push({titulo:"Partidas", celdas:porJugador(nombres, function(n){ return {texto:mias[n].length}; })});
      var mejor = porJugador(nombres, function(n){
        return mias[n].filter(function(f){ return f.valor !== 999; }).sort(function(a, b){ return a.valor - b.valor; })[0] || null;
      });
      var marcas = mejorDeFila(porJugador(nombres, function(n){ return mejor[n] ? mejor[n].valor : null; }));
      lista.push({titulo:vista === "escalera" ? "Menos pasos" : "Récord", unidad:UNIDAD[vista],
        celdas:porJugador(nombres, function(n){ return mejor[n] ? {texto:mejor[n].puntos, clase:marcas[n] || ""} : {texto:"–", clase:"falta"}; })});
    }
    cuerpo.appendChild(cuadros(nombres, lista));
    if(general) cuerpo.appendChild(el("p", "sub", "Días ganados: el mejor resultado de cada juego, cuando jugaron al menos dos."));
    piePagina();
  }

  // Marcador de Palabrita
  function pintarCuadros(){
    limpiar();
    var nombres = datos.jugadores, res = resumen(datos.partidas, nombres, datos.hoy);
    var deHoyP = normalizar({partidas:datos.partidas}).filter(function(f){ return f.dia === datos.hoy; });
    var lista = [filaDeHoy("palabrita", deHoyP, nombres, "Hoy")];
    var grillas = porJugador(nombres, function(n){ var p = deHoy(n); return p && p.grilla ? p.grilla : null; });
    if(nombres.some(function(n){ return grillas[n]; })){
      lista.push({titulo:"Jugadas", celdas:porJugador(nombres, function(n){
        return grillas[n] ? {texto:"", clase:"grilla", nodo:mini(grillas[n])} : {texto:"", clase:"grilla"};
      })});
    }
    cuerpo.appendChild(cuadros(nombres, lista));
    cuerpo.appendChild(leyenda());
    cuerpo.appendChild(filtro([["mes", "Este mes"], ["todo", "Histórico"]], pintarCuadros));

    var ganadosP = porJugador(nombres, function(n){ return res.st[n].ganados; });
    var lider = textoLider(ganadosP, nombres, "");
    cuerpo.appendChild(el("p", "lider", lider ? lider.charAt(0).toUpperCase() + lider.slice(1)
      : res.duelos ? "Van empatados: nadie ganó un día todavía."
      : "Todavía no hay duelos: hace falta que jueguen al menos dos el mismo día."));
    var st = res.st;
    // orden: -1 más es mejor, 1 menos es mejor, 0 sin destacar. Un 0 se muestra, pero no se destaca.
    function fila(titulo, valor, orden, texto){
      var marcas = orden ? mejorDeFila(porJugador(nombres, function(n){ var v = valor(st[n]); return v === null || (orden < 0 && !v) ? null : orden * v; })) : {};
      return {titulo:titulo, celdas:porJugador(nombres, function(n){
        var v = valor(st[n]);
        return {texto:v === null ? "–" : texto ? texto(v) : v, clase:v === null ? "falta" : marcas[n] || ""};
      })};
    }
    cuerpo.appendChild(cuadros(nombres, [
      fila("Días ganados", function(s){ return s.ganados; }, -1),
      fila("Partidas", function(s){ return s.jugadas; }, 0),
      fila("Aciertos", function(s){ return s.jugadas ? Math.round(100 * s.aciertos / s.jugadas) : null; }, -1, function(v){ return v + "%"; }),
      fila("Promedio de intentos", function(s){ return s.aciertos ? s.suma / s.aciertos : null; }, 1, function(v){ return v.toFixed(1).replace(".", ","); }),
      fila("Racha actual", function(s){ return s.racha; }, -1),
      fila("Mejor racha", function(s){ return s.mejor; }, -1)
    ]));
    if(res.empates) cuerpo.appendChild(el("p", "sub", "Empates: " + res.empates));
    piePagina();
  }

  // datos de todos los juegos (después de subir lo pendiente); null si no hay conexión
  function centro(){
    if(!sesion()) return Promise.resolve(null);
    return enviar().then(function(){ return con("centro"); }).then(function(r){
      if(r.error === "pase"){ salir(); return null; }
      return r.ok ? r : null;
    });
  }

  function vistaCentro(){
    aviso("Cargando el marcador…");
    centro().then(function(r){
      if(!r) return aviso(ERRORES.red, vistaCentro);
      datos = r;
      pintarCentro();
    });
  }

  function abrir(){
    var otro = document.querySelector("dialog[open]");
    if(otro && otro !== dialog) otro.close();
    if(!dialog.open) dialog.showModal();
    if(sesion()) (vista ? vistaCentro : vistaTabla)();
  }

  return {
    dia: DIA,
    finDelDia: EPOCH + DIA * 86400000,
    iniciar: function(cual){
      vista = cual || null;
      if(CUADROS && vista === "general") periodo = "hoy";
      dialog = document.getElementById("score");
      cuerpo = document.getElementById("score-body");
      document.getElementById("score-btn").addEventListener("click", abrir);
      var otro = document.getElementById("open-score");
      if(otro) otro.addEventListener("click", abrir);
      window.addEventListener("online", enviar);
      // versiones anteriores guardaban el PIN en el celular: se borra siempre
      ["jugador","jugador2","nombres","nombres2"].forEach(function(k){
        try{ localStorage.removeItem("wordle-es-" + k); }catch(e){}
      });
      // lo pendiente de una vuelta vieja no se manda: queda aparte en el celular, como lo rechazado
      COLAS.forEach(function(c){
        var cola = leer(c[0]) || [], viejas = cola.filter(function(p){ return !vigente(p); });
        if(!viejas.length) return;
        escribir("rechazadas", (leer("rechazadas") || []).concat(viejas));
        escribir(c[0], cola.filter(vigente));
      });
      // borrón de lo guardado por la versión anterior (una sola vez)
      if(!leer("v2")){
        ["save","duenio","pendientes","help"].forEach(function(k){
          try{ localStorage.removeItem("wordle-es-" + k); }catch(e){}
        });
        escribir("v2", true);
      }
    },
    elegir: elegir,
    salir: salir,
    vuelta: vuelta,
    vigente: vigente,
    centro: centro,
    normalizar: normalizar,
    calculo: {duelo:duelo, ganados:ganados, mejorDeFila:mejorDeFila}, // para tools/probar.mjs
    reto: function(juego, dia, puntos, detalle){
      var s = sesion();
      if(!s) return;
      var cola = leer("retos-pendientes") || [];
      var nuevo = {juego:juego, dia:dia, nombre:s.nombre, puntos:puntos, detalle:detalle, r:vuelta(dia)};
      if(!cola.some(function(p){ return mismo(p, nuevo); })) escribir("retos-pendientes", cola.concat(nuevo));
      enviar();
    },
    // datos del marcador de hoy (después de subir lo pendiente); null si no hay conexión
    hoy: function(){
      if(!sesion()) return Promise.resolve(null);
      if(datos) return Promise.resolve(datos); // ya cargado (se descarta al terminar una partida)
      return enviar().then(function(){ return con("marcador"); }).then(function(r){
        if(!r.ok) return null;
        datos = r;
        return r;
      });
    },
    partida: function(dia, results){
      partidaActual = {dia:dia, grilla:results.map(function(f){
        return f.map(function(s){ return LETRA[s]; }).join("");
      }).join(",")};
      datos = null;
      encolar();
      enviar();
    }
  };
})();
