// Palabrita: la palabra del día en seis intentos.
(function(){
  "use strict";

  var VALID = new Set(VALIDAS);

  var dayNumber = Marcador.dia, dayIndex = dayNumber - 1; // interno: elige la palabra y la identifica en el marcador
  var edicion = dayNumber - 337; // el que se muestra: Palabrita #1 fue el 4/12/2026
  // ?practica: siempre la misma palabra, sin jugador, sin guardar nada y sin marcador
  var practica = /[?&]practica(&|=|$)/.test(location.search);
  var answer = SOLUCIONES[((dayIndex % SOLUCIONES.length) + SOLUCIONES.length) % SOLUCIONES.length];

  // reinicio del 4/12/2026: ese día lleva otra palabra
  if(dayNumber === 338) answer = SOLUCIONES[641];
  if(dayNumber === 339) answer = SOLUCIONES[695]; // reinicio del 5/12/2026 (ver README, "Reiniciar un día")
  if(practica) answer = "CASAS"; // nunca es la palabra del día: las soluciones van en singular

  var MAX_ROWS = 6, WORD_LEN = 5;
  var board = document.getElementById("board");
  var messageEl = document.getElementById("message");
  var keyboardEl = document.getElementById("keyboard");
  document.getElementById("day-info").textContent = "La palabra del día · #" + edicion;

  var state = {
    row: 0, col: 0,
    grid: [],
    rowsEls: [],
    finished: false,
    busy: true, // hasta que se elija jugador
    results: [],
    keyState: {}
  };

  var saveKey = "wordle-es-v4-save"; // se completa con el nombre del jugador

  function loadSave(){
    if(practica) return null;
    try{
      var raw = localStorage.getItem(saveKey);
      if(!raw) return null;
      var data = JSON.parse(raw);
      if(!data || data.day !== dayNumber || !Marcador.vigente({dia:data.day, r:data.r})) return null;
      // si lo guardado está dañado, se empieza de cero en vez de trabar el juego
      var sana = Number.isInteger(data.row) && data.row >= 0 && data.row <= MAX_ROWS && Array.isArray(data.grid) &&
        data.grid.slice(0, data.row).every(function(f){ return Array.isArray(f) && f.length === WORD_LEN && f.every(function(l){ return typeof l === "string" && l.length === 1; }); });
      return sana ? data : null;
    }catch(e){ return null; }
  }
  function save(){
    if(practica) return;
    try{
      localStorage.setItem(saveKey, JSON.stringify({
        day: dayNumber, r: Marcador.vuelta(dayNumber), row: state.row, grid: state.grid, finished: state.finished, won: state.won
      }));
    }catch(e){}
  }

  function buildBoard(){
    for(var r=0;r<MAX_ROWS;r++){
      var rowEl = document.createElement("div");
      rowEl.className = "row";
      var tiles = [];
      for(var c=0;c<WORD_LEN;c++){
        var t = document.createElement("button");
        t.type = "button";
        t.tabIndex = -1;
        t.className = "tile";
        t.addEventListener("click", select.bind(null, r, c));
        rowEl.appendChild(t);
        tiles.push(t);
      }
      board.appendChild(rowEl);
      state.rowsEls.push(tiles);
      state.grid.push(["","","","",""]);
    }
  }

  var KEY_ROWS = [
    "Q W E R T Y U I O P".split(" "),
    "A S D F G H J K L Ñ".split(" "),
    ["ENTER","Z","X","C","V","B","N","M","BACK"]
  ];
  var keyEls = {};
  function buildKeyboard(){
    KEY_ROWS.forEach(function(rowKeys){
      var krow = document.createElement("div");
      krow.className = "krow";
      rowKeys.forEach(function(k){
        var btn = document.createElement("button");
        btn.className = "key";
        btn.type = "button";
        if(k === "ENTER" || k === "BACK"){
          btn.classList.add("wide");
          if(k === "ENTER"){ btn.textContent = "ENTRAR"; keyEls.ENTER = btn; }
          else {
            btn.setAttribute("aria-label", "Borrar");
            btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7z"/><path d="M12 9.500l5 5M17 9.500l-5 5"/></svg>';
          }
        } else {
          btn.textContent = k;
        }
        btn.addEventListener("click", function(){ handleKey(k); });
        krow.appendChild(btn);
        if(k !== "ENTER" && k !== "BACK") keyEls[k] = btn;
      });
      keyboardEl.appendChild(krow);
    });
  }

  function showMessage(text, timeout){
    messageEl.textContent = text;
    messageEl.classList.add("show");
    clearTimeout(messageEl._t);
    messageEl._t = setTimeout(function(){ messageEl.classList.remove("show"); }, timeout || 1600);
  }

  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  function animate(el, frames, opts){
    if(!calm.matches && el.animate) el.animate(frames, opts);
  }

  function shakeRow(r){
    animate(state.rowsEls[r][0].parentNode,
      [0,-9,8,-6,4,-2,0].map(function(x){ return {transform:"translateX(" + x + "px)"}; }),
      {duration:420, easing:"ease-out"});
    if(navigator.vibrate && !calm.matches) navigator.vibrate(60);
  }

  // Pinta la fila en juego: letras, cursor y estado de la tecla ENTRAR.
  function paint(){
    state.rowsEls.forEach(function(tiles, r){
      var active = r === state.row && !state.finished && !state.busy;
      tiles[0].parentNode.classList.toggle("active", active);
      tiles.forEach(function(t, c){
        var letter = state.grid[r][c];
        t.textContent = letter;
        t.classList.toggle("filled", !!letter);
        t.classList.toggle("cursor", active && c === state.col);
        t.setAttribute("aria-label", "Intento " + (r+1) + ", letra " + (c+1) + ": " + (letter || "vacía"));
      });
    });
    var full = state.row < MAX_ROWS && state.grid[state.row].every(Boolean);
    keyEls.ENTER.classList.toggle("ready", full && !state.finished && !state.busy);
  }

  function select(r, c){
    if(state.finished || state.busy || r !== state.row) return;
    state.col = c;
    paint();
  }

  // Próxima casilla vacía a partir de "from"; WORD_LEN si la fila está completa.
  function nextEmpty(from){
    for(var i=0;i<WORD_LEN;i++){
      var c = (from + i) % WORD_LEN;
      if(!state.grid[state.row][c]) return c;
    }
    return WORD_LEN;
  }

  function handleKey(k){
    if(state.finished || state.busy) return;
    var row = state.grid[state.row];
    if(k !== "ENTER") Polilla.callar();
    if(k === "ENTER"){
      submitRow();
    } else if(k === "BACK"){
      // Borra la casilla marcada; si ya está vacía, borra la anterior.
      if(!(state.col < WORD_LEN && row[state.col])) state.col = Math.max(0, state.col - 1);
      row[state.col] = "";
      paint();
    } else if(state.col < WORD_LEN){
      var tile = state.rowsEls[state.row][state.col];
      row[state.col] = k;
      state.col = nextEmpty(state.col + 1);
      paint();
      animate(tile, [{transform:"scale(.88)"},{transform:"scale(1.07)",offset:.6},{transform:"scale(1)"}],
        {duration:170, easing:"ease-out"});
    }
  }

  function submitRow(){
    var row = state.grid[state.row];
    if(!row.every(Boolean)){
      state.col = nextEmpty(0);
      paint();
      if(!Polilla.decir("faltan")) showMessage("Faltan letras");
      shakeRow(state.row);
      return;
    }
    var guess = row.join("");
    if(!VALID.has(guess)){
      if(!Polilla.decir("invalida", {P:guess})) showMessage("Esa palabra no está en la lista. Tocá una letra para cambiarla.", 2600);
      shakeRow(state.row);
      return;
    }
    evaluateRow(guess);
  }

  function score(guess){
    var answerArr = answer.split("");
    var result = new Array(WORD_LEN).fill("absent");
    var used = new Array(WORD_LEN).fill(false);
    for(var i=0;i<WORD_LEN;i++){
      if(guess[i] === answerArr[i]){ result[i] = "correct"; used[i] = true; }
    }
    for(var i2=0;i2<WORD_LEN;i2++){
      if(result[i2] === "correct") continue;
      for(var j=0;j<WORD_LEN;j++){
        if(!used[j] && guess[i2] === answerArr[j]){ result[i2] = "present"; used[j] = true; break; }
      }
    }
    return result;
  }

  function learnKeys(guess, result){
    var rank = {absent:0, present:1, correct:2};
    guess.split("").forEach(function(letter, i){
      var prev = state.keyState[letter];
      if(!prev || rank[result[i]] > rank[prev]) state.keyState[letter] = result[i];
    });
  }
  function paintKeys(){
    Object.keys(state.keyState).forEach(function(letter){
      var el = keyEls[letter];
      if(!el) return;
      el.classList.remove("correct","present","absent");
      el.classList.add(state.keyState[letter]);
    });
  }

  var STEP = 260, HALF = 230, SETTLE = 380;
  var NAMES = {correct:"en su lugar", present:"en otro lugar", absent:"no está"};
  function mark(tile, st){
    tile.classList.add(st);
    tile.setAttribute("aria-label", tile.textContent + ": " + NAMES[st]);
  }
  // Giro en dos mitades: el color aparece cuando la casilla está de canto.
  function flip(tile, st){
    if(calm.matches || !tile.animate){ mark(tile, st); return; }
    var away = tile.animate([
      {transform:"perspective(600px) rotateX(0) scale(1)"},
      {transform:"perspective(600px) rotateX(-90deg) scale(1.08)"}
    ], {duration:HALF, easing:"cubic-bezier(.5,0,.9,.5)", fill:"forwards"});
    setTimeout(function(){
      mark(tile, st);
      away.cancel();
      tile.animate([
        {transform:"perspective(600px) rotateX(90deg) scale(1.08)"},
        {transform:"perspective(600px) rotateX(0) scale(1)"}
      ], {duration:SETTLE, easing:"cubic-bezier(.2,1.35,.4,1)"});
    }, HALF);
  }

  function celebrate(r){
    state.rowsEls[r].forEach(function(t, i){
      animate(t, [{transform:"translateY(0)"},{transform:"translateY(-18px)",offset:.4},{transform:"translateY(0)"}],
        {duration:520, delay:i*80, easing:"cubic-bezier(.3,.7,.4,1)"});
    });
  }

  function evaluateRow(guess){
    var r = state.row;
    var result = score(guess);
    var won = guess === answer;
    messageEl.classList.remove("show");
    Polilla.callar();
    // lo sabido antes de este intento, para que la polilla opine
    var opinion = {
      guess:guess, result:result, row:r,
      antes:state.grid.slice(0, r).map(function(f){ return f.join(""); }),
      colores:state.results.slice(),
      teclas:Object.assign({}, state.keyState)
    };
    state.results.push(result);
    state.busy = true;
    state.row++;
    state.col = 0;
    state.won = won;
    var over = won || state.row >= MAX_ROWS;
    state.finished = over;
    save(); // antes de animar: recargar a mitad del giro no pierde el intento
    if(over && !practica) Marcador.partida(dayNumber, state.results);
    paint();

    state.rowsEls[r].forEach(function(tile, i){
      setTimeout(function(){ flip(tile, result[i]); }, i * STEP);
    });

    var revealed = (WORD_LEN - 1) * STEP + HALF + SETTLE;
    setTimeout(function(){
      learnKeys(guess, result);
      paintKeys();
      state.busy = false;
      paint();
      if(!over){ Polilla.reaccionar(opinion); return; }
      showResultBar();
      if(won){
        celebrate(r);
        showMessage(["¡Increíble!","¡Brillante!","¡Muy bien!","¡Bien ahí!","¡Buena!","¡Por poco!"][r], 1500);
      }
      setTimeout(showEndModal, won ? 1300 : 500);
    }, revealed);
  }

  var EMOJI = {correct:"🟩", present:"🟨", absent:"⬜"};
  function buildShareText(){
    var tries = state.won ? state.row : "X";
    var header = "Palabrita #" + edicion + " " + tries + "/" + MAX_ROWS;
    var grid = state.results.map(function(row){
      return row.map(function(s){ return EMOJI[s]; }).join("");
    }).join("\n");
    return header + "\n" + grid + "\n" + window.location.origin + window.location.pathname.replace(/[^\/]*$/, "");
  }

  var resultDialog = document.getElementById("result");
  var helpDialog = document.getElementById("help");
  function open(dialog){ if(!dialog.open) dialog.showModal(); }

  function el(tag, cls, text){
    var e = document.createElement(tag);
    if(cls) e.className = cls;
    if(text) e.textContent = text;
    return e;
  }

  function tick(){
    var left = Marcador.finDelDia - Date.now();
    var line = document.getElementById("next-line");
    if(left <= 0){ line.textContent = "Ya hay palabra nueva: recargá la página."; return; }
    var t = Math.floor(left / 1000);
    var two = function(n){ return (n < 10 ? "0" : "") + n; };
    line.textContent = "Próxima palabra en ";
    line.appendChild(el("strong", "", two(Math.floor(t/3600)) + ":" + two(Math.floor(t/60)%60) + ":" + two(t%60)));
  }

  function showResultBar(){
    keyboardEl.hidden = true;
    document.getElementById("result-bar").hidden = false;
  }

  function showEndModal(){
    document.getElementById("modal-title").textContent = state.won ? "¡La sacaste!" : "La próxima sale";
    var word = document.getElementById("result-word");
    word.textContent = "";
    word.setAttribute("aria-label", "La palabra era " + answer);
    answer.split("").forEach(function(l){ word.appendChild(el("div", "tile correct", l)); });
    document.getElementById("attempts-line").textContent = state.won
      ? "En " + state.row + " de " + MAX_ROWS + " intentos."
      : "Esa era la palabra de hoy.";
    var mothLine = document.getElementById("moth-line");
    Polilla.final(mothLine, state.won, state.row, answer);
    Marcador.hoy().then(function(d){ Polilla.rival(mothLine, d, jugador); });
    var grid = document.getElementById("share-grid");
    grid.textContent = "";
    state.results.forEach(function(row){
      var line = el("div");
      row.forEach(function(s){ var cell = el("span", "tile " + s); line.appendChild(cell); });
      grid.appendChild(line);
    });
    document.getElementById("whatsapp-btn").href = "https://wa.me/?text=" + encodeURIComponent(buildShareText());
    tick();
    clearInterval(resultDialog._t);
    resultDialog._t = setInterval(tick, 1000);
    open(resultDialog);
  }
  resultDialog.addEventListener("close", function(){ clearInterval(resultDialog._t); });

  [resultDialog, helpDialog, document.getElementById("score")].forEach(function(d){
    d.querySelector(".close").addEventListener("click", function(){ d.close(); });
    d.addEventListener("click", function(e){ // toque fuera de la hoja
      var b = d.getBoundingClientRect();
      if(e.target === d && (e.clientY < b.top || e.clientY > b.bottom || e.clientX < b.left || e.clientX > b.right)) d.close();
    });
  });
  document.getElementById("open-result").addEventListener("click", showEndModal);
  document.getElementById("help-btn").addEventListener("click", function(){ open(helpDialog); });

  document.getElementById("copy-btn").addEventListener("click", function(){
    var label = this.querySelector("span");
    function done(ok){
      label.textContent = ok ? "Copiado" : "No se pudo copiar";
      setTimeout(function(){ label.textContent = "Copiar"; }, 1800);
    }
    if(navigator.clipboard && navigator.clipboard.writeText){
      navigator.clipboard.writeText(buildShareText()).then(function(){ done(true); }, function(){ done(false); });
    } else {
      done(false);
    }
  });

  document.addEventListener("keydown", function(e){
    if(document.querySelector("dialog[open]") || e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key;
    if(k === "Enter"){
      // con un botón enfocado por teclado, Enter activa ese botón
      if(e.target.matches && e.target.matches("button:focus-visible")) return;
      e.preventDefault();
      handleKey("ENTER");
    }
    else if(k === "Backspace"){ handleKey("BACK"); }
    else if(k === "ArrowLeft"){ select(state.row, Math.max(0, state.col - 1)); }
    else if(k === "ArrowRight"){ select(state.row, Math.min(WORD_LEN - 1, state.col + 1)); }
    else if(/^[a-zñáéíóúü]$/i.test(k)){
      k = k.toUpperCase();
      handleKey(k === "Ñ" ? k : k.normalize("NFD")[0]);
    }
  });

  function restoreIfAny(){
    var data = loadSave();
    if(!data) return;
    state.row = data.row;
    state.finished = data.finished;
    state.won = data.won;
    for(var r=0;r<data.row;r++){
      state.grid[r] = data.grid[r].slice();
      var guess = state.grid[r].join("");
      var result = score(guess);
      state.results.push(result);
      learnKeys(guess, result);
    }
  }

  Marcador.iniciar();
  Polilla.iniciar(document.querySelector("header"));
  var jugador = null;
  buildBoard();
  buildKeyboard();
  paint();
  if(practica){
    document.getElementById("day-info").textContent = "Partida de práctica";
    Array.prototype.forEach.call(document.querySelectorAll(".solo-juego"), function(e){ e.hidden = true; });
    Array.prototype.forEach.call(document.querySelectorAll(".solo-practica"), function(e){ e.hidden = false; });
    state.busy = false;
    paint();
    Polilla.conocer(null);
    setTimeout(function(){ Polilla.decir("practica"); }, 600);
  } else Marcador.elegir(function(nombre){ Polilla.conocer(nombre, function(){ empezar(nombre); }); });
  function empezar(nombre){
    saveKey += "-" + nombre;
    jugador = nombre;
    document.getElementById("day-info").textContent = "#" + edicion + " · " + nombre;
    state.busy = false;
    restoreIfAny();
    paint();
    state.results.forEach(function(result, r){
      state.rowsEls[r].forEach(function(tile, i){ mark(tile, result[i]); });
    });
    paintKeys();
    if(state.finished){
      Marcador.partida(dayNumber, state.results);
      showResultBar();
      setTimeout(showEndModal, 300);
    } else if(state.row === 0){
      Polilla.saludar(nombre, Marcador.hoy());
    }
  }
})();
