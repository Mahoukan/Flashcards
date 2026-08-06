(function () {
  "use strict";

  var session = null;
  var elements = {};

  function shuffle(items) {
    var copy = items.slice();
    for (var i = copy.length - 1; i > 0; i -= 1) {
      var randomIndex = Math.floor(Math.random() * (i + 1));
      var temporary = copy[i]; copy[i] = copy[randomIndex]; copy[randomIndex] = temporary;
    }
    return copy;
  }

  function cacheElements() {
    ["flash-card", "flash-front-label", "flash-front-text", "flash-back-label", "flash-back-text", "flash-progress", "flash-progress-bar", "assessment-controls", "flash-prev", "flash-next", "flash-reveal", "result-got", "result-learning", "flash-results-copy", "study-learning-only"].forEach(function (id) {
      elements[id] = document.getElementById(id);
    });
  }

  function getSides(card) {
    var frontType = session.frontById[card.id];
    if (frontType === "definition") {
      return { frontLabel: "Definition", frontText: card.definition, backLabel: "Word", backText: card.word };
    }
    return { frontLabel: "Word", frontText: card.word, backLabel: "Definition", backText: card.definition };
  }

  function renderCard() {
    if (!session || !session.cards.length) return;
    var card = session.cards[session.index];
    var sides = getSides(card);
    elements["flash-card"].classList.toggle("revealed", session.revealed);
    elements["flash-card"].setAttribute("aria-label", session.revealed ? "Flashcard answer revealed" : "Reveal flashcard answer");
    elements["flash-front-label"].textContent = sides.frontLabel;
    elements["flash-front-text"].textContent = sides.frontText;
    elements["flash-back-label"].textContent = sides.backLabel;
    elements["flash-back-text"].textContent = sides.backText;
    elements["flash-progress"].textContent = "Card " + (session.index + 1) + " of " + session.cards.length;
    elements["flash-progress-bar"].style.width = ((session.index + 1) / session.cards.length * 100) + "%";
    elements["assessment-controls"].hidden = !session.revealed;
    elements["flash-reveal"].textContent = session.revealed ? "Hide answer" : "Reveal";
    elements["flash-prev"].disabled = session.index === 0;
    elements["flash-next"].disabled = session.index === session.cards.length - 1;
  }

  function reveal() {
    if (!session) return;
    session.revealed = !session.revealed;
    renderCard();
  }

  function navigate(direction) {
    if (!session) return;
    var nextIndex = session.index + direction;
    if (nextIndex < 0 || nextIndex >= session.cards.length) return;
    session.index = nextIndex;
    session.revealed = false;
    renderCard();
  }

  function makeFrontMap(cards, presentation) {
    var map = {};
    cards.forEach(function (card) {
      map[card.id] = presentation === "random" ? (Math.random() < .5 ? "word" : "definition") : presentation;
    });
    return map;
  }

  function start(cards, options) {
    var source = cards.slice();
    var ordered = options.order === "shuffle" ? shuffle(source) : source;
    session = {
      allCards: source,
      cards: ordered,
      index: 0,
      revealed: false,
      presentation: options.presentation,
      order: options.order,
      frontById: makeFrontMap(source, options.presentation),
      results: {}
    };
    window.FlipwiseApp.showScreen("flash-study");
    renderCard();
    elements["flash-card"].focus();
  }

  function finish() {
    var got = 0;
    var learning = 0;
    session.cards.forEach(function (card) {
      if (session.results[card.id] === "got") got += 1;
      else learning += 1;
    });
    elements["result-got"].textContent = got;
    elements["result-learning"].textContent = learning;
    elements["flash-results-copy"].textContent = "You reviewed " + session.cards.length + (session.cards.length === 1 ? " card." : " cards.");
    elements["study-learning-only"].hidden = learning === 0;
    window.FlipwiseApp.showScreen("flash-results");
  }

  function assess(result) {
    if (!session || !session.revealed) return;
    session.results[session.cards[session.index].id] = result;
    if (session.index === session.cards.length - 1) finish();
    else navigate(1);
  }

  function restart(cards) {
    var targetCards = cards || session.allCards;
    start(targetCards, { presentation: session.presentation, order: session.order });
  }

  function openSetup() {
    var set = window.FlipwiseApp.getActiveSet();
    if (!set || !set.cards.length) {
      window.FlipwiseApp.notify("Add at least one card before starting Flashcards.", "error");
      window.FlipwiseApp.showScreen("home");
      return;
    }
    window.FlipwiseApp.showScreen("flash-setup");
  }

  function init() {
    cacheElements();
    document.getElementById("flash-setup-form").addEventListener("submit", function (event) {
      event.preventDefault();
      var data = new FormData(event.currentTarget);
      start(window.FlipwiseApp.getActiveSet().cards, { presentation: data.get("presentation"), order: data.get("order") });
    });
    elements["flash-card"].addEventListener("click", reveal);
    elements["flash-reveal"].addEventListener("click", reveal);
    elements["flash-prev"].addEventListener("click", function () { navigate(-1); });
    elements["flash-next"].addEventListener("click", function () { navigate(1); });
    document.getElementById("flash-got-it").addEventListener("click", function () { assess("got"); });
    document.getElementById("flash-learning").addEventListener("click", function () { assess("learning"); });
    document.getElementById("flash-shuffle").addEventListener("click", function () {
      if (!session) return;
      session.cards = shuffle(session.cards);
      session.index = 0;
      session.revealed = false;
      renderCard();
    });
    document.getElementById("flash-restart").addEventListener("click", function () { if (session) restart(); });
    document.getElementById("study-all-again").addEventListener("click", function () { if (session) restart(); });
    elements["study-learning-only"].addEventListener("click", function () {
      if (!session) return;
      var learningCards = session.cards.filter(function (card) { return session.results[card.id] !== "got"; });
      if (learningCards.length) restart(learningCards);
    });
    document.getElementById("flash-exit").addEventListener("click", function () { window.FlipwiseApp.showScreen("home"); });
    document.addEventListener("keydown", function (event) {
      if (window.FlipwiseApp.getCurrentScreen() !== "flash-study" || event.target.matches("input, textarea, select")) return;
      // Buttons already implement Space/Enter. The global shortcut is for focus elsewhere.
      if ((event.key === " " || event.key === "Enter") && !event.target.closest("button, a")) { event.preventDefault(); reveal(); }
      if (event.key === "ArrowRight") { event.preventDefault(); navigate(1); }
      if (event.key === "ArrowLeft") { event.preventDefault(); navigate(-1); }
    });
  }

  window.FlipwiseFlashcards = { init: init, openSetup: openSetup };
}());
