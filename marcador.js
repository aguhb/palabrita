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
          : r.puntos + " puntos" + (r.juego === "cubos" && t ? " en " + (Number(t[1]) / 10).toFixed(1).replace(".", ",") + " s" : "")});
    });
    return filas;
  }

  function ganados(filas, jugadores, hoy){
    var cuenta = {}, dias = {};
    jugadores.forEach(function(n){ cuenta[n] = 0; });
    var mes = fecha(hoy).getUTCMonth(), anio = fecha(hoy).getUTCFullYear();
    filas.forEach(function(f){
      if(f.valor === null) return;
      if(periodo === "mes" && (fecha(f.dia).getUTCMonth() !== mes || fecha(f.dia).getUTCFullYear() !== anio)) return;
      (dias[f.juego + f.dia] = dias[f.juego + f.dia] || []).push(f);
    });
    Object.keys(dias).forEach(function(k){
      var lista = dias[k];
      if(lista.length < 2) return;
      var min = Math.min.apply(null, lista.map(function(f){ return f.valor; }));
      var mejores = lista.filter(function(f){ return f.valor === min; });
      if(mejores.length === 1 && min !== 999 && cuenta[mejores[0].nombre] !== undefined) cuenta[mejores[0].nombre]++;
    });
    return cuenta;
  }

  function pintarCentro(){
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
