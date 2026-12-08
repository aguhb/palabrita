// Memoria de polilla: repetir la secuencia de luces.
(function(){
  "use strict";
  var C = Centro, $ = C.$, el = C.el;
  C.armar({juego:"memoria", titulo:"Memoria de polilla", ayuda:
    '<p>Las lámparas se prenden en orden. Cuando terminan, repetí la secuencia tocándolas.</p>' +
    '<p class="tip">Arranca con 3 luces y cada ronda suma una. Tu puntaje es la secuencia más larga que repetiste.</p>' +
    '<p class="tip">Un solo error termina. Un intento por día; si salís mientras estás repitiendo, también termina.</p>'});
  var COLORES = ["#e0604c", "#e7a53a", "#f2d84c", "#5cae55", "#4f86d6", "#a666b8"];
  var NOTAS = [262, 330, 392, 440, 523, 659];
  var sorteo = C.azar(C.practica ? Math.floor(Math.random() * 1e9) : C.dia * 7919 + C.vuelta * 15485863); // un día reiniciado trae otra secuencia
  var secuencia = [];
  while(secuencia.length < 100){
    var n = Math.floor(sorteo() * 6), c = secuencia.length;
    if(c > 1 && secuencia[c-1] === n && secuencia[c-2] === n) continue;
    secuencia.push(n);
  }
  var largo = 3, mejor = 0, paso = 0, tocando = false, fin = false, enCurso = false, lamparas = [];
  var mudo = false, audio = null;
  try{ mudo = localStorage.getItem("wordle-es-mudo") === "1"; }catch(e){}
  function textoSonido(){ $("sonido").textContent = mudo ? "Activar sonido" : "Silenciar sonido"; }
  $("sonido").addEventListener("click", function(){
    mudo = !mudo; try{ localStorage.setItem("wordle-es-mudo", mudo ? "1" : "0"); }catch(e){} textoSonido();
  });
  textoSonido();
  function sonar(i, ms){
    var A = window.AudioContext || window.webkitAudioContext;
    if(mudo || !A) return;
    audio = audio || new A();
    var o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
    o.type = "sine"; o.frequency.value = i < 0 ? 120 : NOTAS[i];
    g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + ms / 1000);
    o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + ms / 1000);
  }
  function prender(i, ms){
    lamparas[i].classList.add("prendida");
    sonar(i, ms);
    clearTimeout(lamparas[i]._t);
    lamparas[i]._t = setTimeout(function(){ lamparas[i].classList.remove("prendida"); }, ms);
  }
  COLORES.forEach(function(color, i){
    var b = C.boton("", "lampara", function(e){ if(e.detail === 0) tocar(i); }); // detail 0: teclado o lector de pantalla
    // el toque cuenta al apoyar el dedo: "click" se pierde si el dedo se corre o hay otro apoyado
    b.addEventListener("pointerdown", function(e){ if(e.button === 0) tocar(i); });
    b.style.setProperty("--luz", color);
    b.setAttribute("aria-label", "Lámpara " + (i + 1));
    b.disabled = true;
    $("lamparas").appendChild(b);
    lamparas.push(b);
  });
  function habilitar(si){ tocando = si; lamparas.forEach(function(b){ b.disabled = !si; }); }
  function estado(){ C.guardar({largo:largo, mejor:mejor, enCurso:enCurso, fin:fin}); }
  function turno(t){ $("turno").textContent = t; }

  function mostrarSecuencia(){
    habilitar(false);
    paso = 0;
    turno("Mirá: " + largo + " luces");
    var ritmo = Math.max(330, 640 - (largo - 3) * 35), i = 0;
    setTimeout(function seguir(){
      if(fin) return;
      if(i >= largo){ habilitar(true); turno("Tu turno: 0 de " + largo); return; }
      prender(secuencia[i], ritmo * .65);
      i++;
      if(i === largo) return seguir(); // se puede responder apenas se prende la última
      setTimeout(seguir, ritmo);
    }, 700);
  }
  function tocar(i){
    if(!tocando || fin) return;
    Polilla.callar();
    if(!enCurso){ enCurso = true; estado(); }
    if(secuencia[paso] !== i){
      sonar(-1, 500);
      C.sacudir($("lamparas"));
      var buena = lamparas[secuencia[paso]];
      habilitar(false);
      buena.classList.add("prendida");
      setTimeout(function(){ buena.classList.remove("prendida"); }, 900);
      return terminar(1100);
    }
    prender(i, 260);
    C.animar(lamparas[i], [{filter:"brightness(.45)"}, {filter:"brightness(1)"}], {duration:160}); // dos toques seguidos se ven como dos
    paso++;
    turno("Tu turno: " + paso + " de " + largo);
    if(paso === largo){
      mejor = largo;
      largo++;
      enCurso = false;
      estado();
      habilitar(false);
      if(largo > secuencia.length) return terminar(600);
      turno("¡Bien!");
      if(mejor % 2 === 0) Polilla.decir("memRonda", {N:mejor});
      setTimeout(mostrarSecuencia, 700);
    }
  }
  function cerrar(){
    fin = true; enCurso = false;
    habilitar(false);
    turno("Llegaste a " + mejor + " luces");
    $("pie").hidden = true;
    $("result-bar").hidden = false;
  }
  function terminar(espera){
    cerrar();
    estado();
    C.enviar(mejor, "");
    setTimeout(mostrar, espera);
  }
  function mostrar(){
    C.resultado({
      titulo: "Se apagó",
      texto: mejor ? "Repetiste una secuencia de " + mejor + " luces." : "No llegaste a completar la primera ronda.",
      compartir: "Memoria de polilla #" + C.edicion + ": " + mejor + " luces",
      frase: mejor < 6 ? "memCorto" : mejor < 10 ? "memMedio" : "memLargo",
      vars: {N:mejor}
    });
  }
  $("empezar").addEventListener("click", function(){
    Polilla.callar();
    sonar(0, 1); // el primer toque habilita el audio
    $("pie").hidden = true;
    estado();
    mostrarSecuencia();
  });
  $("open-result").addEventListener("click", mostrar);
  document.addEventListener("keydown", function(e){
    if(document.querySelector("dialog[open]") || e.ctrlKey || e.metaKey || e.altKey) return; // Ctrl+1 cambia de pestaña, no toca
    if(/^[1-6]$/.test(e.key)) tocar(e.key - 1);
  });

  turno("Seis lámparas. Prestá atención.");
  C.entrar(function(nombre, guardado, previo){
    if(guardado){ largo = guardado.largo; mejor = guardado.mejor; if(guardado.fin){ cerrar(); C.enviar(mejor, ""); setTimeout(mostrar, 300); return; }
      if(guardado.enCurso) return terminar(300);
      $("empezar").textContent = "Seguir";
    } else if(previo){ mejor = previo.puntos; cerrar(); setTimeout(mostrar, 300); return; }
    $("empezar").disabled = false;
    setTimeout(function(){ if($("pie").hidden === false) Polilla.decir("memSaludo"); }, 600);
  });
})();
