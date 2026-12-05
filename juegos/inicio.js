// La Polillera: pantalla de inicio.
(function(){
  "use strict";
  // los links viejos de práctica siguen andando
  if(/[?&]practica(&|=|$)/.test(location.search)) return location.replace("palabrita.html?practica");
  var C = Centro, $ = C.$, el = C.el;
  C.armar({inicio:true, ayuda:'<p>Cinco juegos cortos. Cada uno tiene un desafío por día, igual para todos.</p>' +
    '<p class="tip">En cada juego, el mejor resultado del día suma un día ganado, si jugaron al menos dos. La tabla general está en el ícono de barras.</p>'});

  function tiles(letras, clases){
    return letras.split("").map(function(l, i){ return '<i class="' + clases[i] + '">' + l + '</i>'; }).join("");
  }
  var JUEGOS = [
    {id:"palabrita", url:"palabrita.html", nombre:"Palabrita", texto:"La palabra del día en seis intentos.",
     arte:'<span class="arte a-pal">' + tiles("PAL", ["c","p","a"]) + '</span>'},
    {id:"escalera", url:"escalera.html", nombre:"Escalera", texto:"De una palabra a otra, letra por letra.",
     arte:'<span class="arte a-esc"><i></i><i></i><i></i></span>'},
    {id:"siete", url:"siete.html", nombre:"Siete letras", texto:"Todas las palabras que puedas en 90 segundos.",
     arte:'<span class="arte a-sie">' + tiles("SIETEYA", ["","","","","","",""]) + '</span>'},
    {id:"memoria", url:"memoria.html", nombre:"Memoria de polilla", texto:"Repetí las luces. Cada vez son más.",
     arte:'<span class="arte a-mem"><i></i><i></i><i></i><i></i></span>'},
    {id:"cubos", url:"cubos.html", nombre:"Cubitos", texto:"La pila aparece y se va. ¿Cuántos eran?",
     arte:'<span class="arte"><svg class="a-cub" viewBox="-1.8 -1.6 3.6 3.2" aria-hidden="true">' +
       '<path class="t" d="M0-1.5.87-1 0-.5-.87-1ZM-.87 0 0 .5-.87 1-1.74.5ZM.87 0 1.74.5.87 1 0 .5Z"/>' +
       '<path class="i" d="M-.87-1 0-.5V.5L-.87 0ZM-1.74.5-.87 1v.5L-1.74 1ZM0 .5.87 1v.5L0 1Z"/>' +
       '<path class="d" d="M0-.5.87-1V0L0 .5ZM-.87 1 0 .5V1l-.87.5ZM.87 1l.87-.5V1l-.87.5Z"/></svg></span>'}
  ];
  var lista = $("juegos"), estados = {};
  JUEGOS.forEach(function(j){
    var a = el("a", "juego");
    a.href = j.url;
    a.innerHTML = j.arte + '<span class="datos"><strong>' + j.nombre + '</strong><span>' + j.texto + '</span><em></em></span>';
    lista.appendChild(a);
    estados[j.id] = a.querySelector("em");
  });

  Marcador.elegir(function(nombre){ Polilla.conocer(nombre, function(){ empezar(nombre); }); });
  function empezar(nombre){
    $("day-info").textContent = "Hola, " + nombre;
    var pie = $("quien");
    pie.textContent = "Jugás como " + nombre + ". ";
    pie.appendChild(C.boton("Cambiar", "link", Marcador.salir));
    setTimeout(function(){ Polilla.decir("hub", {Y:nombre}); }, 600);
    function pintar(){
      Marcador.centro().then(function(d){
        if(!d) return;
        var filas = Marcador.normalizar(d).filter(function(f){ return f.dia === d.hoy; });
        JUEGOS.forEach(function(j){
          var deHoy = filas.filter(function(f){ return f.juego === j.id; });
          var mia = deHoy.filter(function(f){ return f.nombre === nombre; })[0];
          var otros = deHoy.filter(function(f){ return f.nombre !== nombre; }).map(function(f){ return f.nombre; });
          var e = estados[j.id];
          e.classList.toggle("hecho", !!mia);
          e.textContent = mia ? "Hoy: " + mia.texto
            : otros.length ? "Ya " + (otros.length > 1 ? "jugaron " : "jugó ") + otros.join(", ") : "Sin jugar hoy";
        });
      });
    }
    pintar();
    window.addEventListener("pageshow", function(e){ if(e.persisted) pintar(); });
  }
})();
