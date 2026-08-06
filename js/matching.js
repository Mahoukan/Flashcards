(function () {
  "use strict";

  var game = null;
  var timerId = null;
  var elements = {};

  function shuffle(items) {
    var copy = items.slice();
    for (var i = copy.length - 1; i > 0; i -= 1) {
      var index = Math.floor(Math.random() * (i + 1));
      var temporary = copy[i]; copy[i] = copy[index]; copy[index] = temporary;
    }
    return copy;
  }

  function formatTime(seconds) {
    return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  }

  function elapsedSeconds() {
    return game ? Math.floor((Date.now() - game.startedAt) / 1000) : 0;
  }

  function updateStats() {
    elements.moves.textContent = game.moves;
    elements.matches.textContent = game.matches;
    elements.total.textContent = game.pairCount;
    elements.time.textContent = formatTime(elapsedSeconds());
  }

  function stopTimer() {
    if (timerId) window.clearInterval(timerId);
    timerId = null;
  }

  function completeGame() {
    stopTimer();
    updateStats();
    document.getElementById("final-moves").textContent = game.moves;
    document.getElementById("final-time").textContent = formatTime(elapsedSeconds());
    window.setTimeout(function () { window.FlipwiseApp.showScreen("match-results"); }, 350);
  }

  function selectTile(button) {
    if (!game || game.locked || button.classList.contains("matched") || button.classList.contains("revealed")) return;
    button.classList.add("revealed");
    button.setAttribute("aria-pressed", "true");
    button.setAttribute("aria-label", "Revealed " + button.dataset.type + ": " + button.dataset.text);
    game.selected.push(button);
    if (game.selected.length < 2) return;
    game.moves += 1;
    var first = game.selected[0];
    var second = game.selected[1];
    if (first.dataset.pairId === second.dataset.pairId) {
      first.classList.replace("revealed", "matched");
      second.classList.replace("revealed", "matched");
      first.disabled = true; second.disabled = true;
      first.setAttribute("aria-label", "Matched " + first.dataset.type + ": " + first.dataset.text);
      second.setAttribute("aria-label", "Matched " + second.dataset.type + ": " + second.dataset.text);
      game.matches += 1;
      game.selected = [];
      updateStats();
      if (game.matches === game.pairCount) completeGame();
    } else {
      game.locked = true;
      updateStats();
      window.setTimeout(function () {
        first.classList.remove("revealed");
        second.classList.remove("revealed");
        first.setAttribute("aria-pressed", "false");
        second.setAttribute("aria-pressed", "false");
        first.setAttribute("aria-label", "Hidden matching tile");
        second.setAttribute("aria-label", "Hidden matching tile");
        game.selected = [];
        game.locked = false;
      }, 850);
    }
  }

  function createTile(tile, index) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "match-tile";
    button.dataset.pairId = tile.pairId;
    button.dataset.type = tile.type;
    button.dataset.text = tile.text;
    button.setAttribute("aria-label", "Hidden matching tile " + (index + 1));
    button.setAttribute("aria-pressed", "false");
    var type = document.createElement("span");
    type.className = "tile-type";
    type.textContent = tile.type;
    var text = document.createElement("span");
    text.className = "tile-text";
    text.textContent = tile.text;
    button.append(type, text);
    return button;
  }

  function start(pairCount) {
    stopTimer();
    var cards = shuffle(window.FlipwiseApp.getActiveSet().cards).slice(0, pairCount);
    var tiles = [];
    cards.forEach(function (card) {
      tiles.push({ pairId: card.id, type: "word", text: card.word });
      tiles.push({ pairId: card.id, type: "definition", text: card.definition });
    });
    tiles = shuffle(tiles);
    game = { pairCount: pairCount, moves: 0, matches: 0, selected: [], locked: false, startedAt: Date.now() };
    elements.grid.replaceChildren();
    elements.grid.style.setProperty("--match-columns", pairCount >= 8 ? 5 : (pairCount >= 5 ? 4 : 3));
    tiles.forEach(function (tile, index) { elements.grid.appendChild(createTile(tile, index)); });
    updateStats();
    window.FlipwiseApp.showScreen("match-game");
    timerId = window.setInterval(updateStats, 1000);
    var firstTile = elements.grid.querySelector("button");
    if (firstTile) firstTile.focus();
  }

  function renderPairOptions() {
    var set = window.FlipwiseApp.getActiveSet();
    var count = set ? set.cards.length : 0;
    elements.options.replaceChildren();
    var values = [4, 6, 8, 10].filter(function (value) { return value <= count; });
    if (count > 0 && values.indexOf(count) < 0) values.push(count);
    values.sort(function (a, b) { return a - b; });
    values.forEach(function (value, index) {
      var label = document.createElement("label");
      label.className = "pair-option";
      var input = document.createElement("input");
      input.type = "radio";
      input.name = "pair-count";
      input.value = value;
      input.checked = index === 0;
      var span = document.createElement("span");
      span.textContent = value === count ? "All (" + value + ")" : value + " pairs";
      label.append(input, span);
      elements.options.appendChild(label);
    });
  }

  function openSetup() {
    var set = window.FlipwiseApp.getActiveSet();
    if (!set || set.cards.length < 2) {
      window.FlipwiseApp.notify("Matching needs at least two cards.", "error");
      window.FlipwiseApp.showScreen("home");
      return;
    }
    renderPairOptions();
    window.FlipwiseApp.showScreen("match-setup");
  }

  function init() {
    elements.grid = document.getElementById("matching-grid");
    elements.options = document.getElementById("pair-options");
    elements.moves = document.getElementById("match-moves");
    elements.matches = document.getElementById("match-count");
    elements.total = document.getElementById("match-total");
    elements.time = document.getElementById("match-time");
    elements.grid.addEventListener("click", function (event) {
      var tile = event.target.closest(".match-tile");
      if (tile) selectTile(tile);
    });
    document.getElementById("match-setup-form").addEventListener("submit", function (event) {
      event.preventDefault();
      var selected = event.currentTarget.querySelector("input[name='pair-count']:checked");
      if (selected) start(Number(selected.value));
    });
    document.getElementById("match-exit").addEventListener("click", function () { stopTimer(); window.FlipwiseApp.showScreen("home"); });
    document.getElementById("match-again").addEventListener("click", function () { if (game) start(game.pairCount); });
    document.getElementById("match-change").addEventListener("click", openSetup);
  }

  window.FlipwiseMatching = { init: init, openSetup: openSetup, stopTimer: stopTimer };
}());
