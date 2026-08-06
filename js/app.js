(function () {
  "use strict";

  var activeSet = null;
  var currentScreen = "home";
  var screens = {};
  var messageTimer = null;
  var THEME_KEY = "flipwise-theme";
  var PALETTE_KEY = "flipwise-palette";
  var currentPaletteName = "starry-blue";
  var PALETTES = {
    "starry-blue": { light: ["#2563eb", "#1d4ed8", "#0f8f83", "#0b756c", "#dcecff"], dark: ["#6fa0ff", "#4e83ef", "#43c6b5", "#2fa594", "#152d4d"] },
    "woodland": { light: ["#28745c", "#1e5d49", "#b46a32", "#925326", "#dcefe5"], dark: ["#6fc49e", "#4ba77f", "#e2a66d", "#c5864f", "#193329"] },
    "berry-bloom": { light: ["#8b3f8f", "#6f2f73", "#d05478", "#aa3d5d", "#f2dff1"], dark: ["#d99cdd", "#ba79bf", "#ff91af", "#df6e8f", "#38213b"] },
    "ocean-glass": { light: ["#087ea4", "#056783", "#5b5bd6", "#4747b8", "#d9f0f6"], dark: ["#5cc7e7", "#36a9cc", "#9a9aff", "#7c7ce8", "#15343f"] }
  };

  function applyPalette(name, persist) {
    if (!PALETTES[name]) name = "starry-blue";
    currentPaletteName = name;
    var dark = document.documentElement.dataset.theme === "dark";
    var colors = PALETTES[name][dark ? "dark" : "light"];
    var rootStyle = document.documentElement.style;
    rootStyle.setProperty("--primary", colors[0]);
    rootStyle.setProperty("--primary-dark", colors[1]);
    rootStyle.setProperty("--accent", colors[2]);
    rootStyle.setProperty("--accent-dark", colors[3]);
    rootStyle.setProperty("--focus", colors[2]);
    rootStyle.setProperty("--page-glow", colors[4]);
    var themeMeta = document.querySelector("meta[name='theme-color']");
    if (themeMeta && !dark) themeMeta.content = colors[0];
    document.querySelectorAll("[data-palette]").forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.dataset.palette === name));
    });
    if (persist) {
      try { localStorage.setItem(PALETTE_KEY, name); } catch (ignored) { /* Palette still applies for this visit. */ }
    }
  }

  function applyTheme(theme) {
    var dark = theme === "dark";
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    applyPalette(currentPaletteName, false);
    var toggle = document.getElementById("theme-toggle");
    if (toggle) {
      toggle.setAttribute("aria-pressed", String(dark));
      toggle.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
      toggle.title = dark ? "Switch to light mode" : "Switch to dark mode";
    }
    var themeMeta = document.querySelector("meta[name='theme-color']");
    if (themeMeta) themeMeta.content = dark ? "#0d1422" : "#2563eb";
  }

  function initializeTheme() {
    var savedTheme = "";
    try { savedTheme = localStorage.getItem(THEME_KEY) || ""; } catch (ignored) { /* Use system preference. */ }
    var systemDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(savedTheme === "dark" || savedTheme === "light" ? savedTheme : (systemDark ? "dark" : "light"));
    document.getElementById("theme-toggle").addEventListener("click", function () {
      var nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      applyTheme(nextTheme);
      try { localStorage.setItem(THEME_KEY, nextTheme); } catch (ignored) { /* Theme still applies for this visit. */ }
    });
  }

  function initializePalette() {
    var savedPalette = "";
    try { savedPalette = localStorage.getItem(PALETTE_KEY) || ""; } catch (ignored) { /* Use the default palette. */ }
    applyPalette(PALETTES[savedPalette] ? savedPalette : "starry-blue", false);
    var dialog = document.getElementById("palette-dialog");
    document.getElementById("palette-toggle").addEventListener("click", function () {
      if (typeof dialog.showModal === "function") dialog.showModal();
      else dialog.setAttribute("open", "");
    });
    document.getElementById("palette-close").addEventListener("click", function () { dialog.close(); });
    dialog.querySelectorAll("[data-palette]").forEach(function (button) {
      button.addEventListener("click", function () {
        applyPalette(button.dataset.palette, true);
        dialog.close();
      });
    });
  }

  function blankSet() {
    return { version: 1, title: "Untitled Flashcard Set", cards: [] };
  }

  function cardCountLabel(count) {
    return count + (count === 1 ? " card" : " cards");
  }

  function showMessage(element, text, type) {
    if (!element) return;
    element.textContent = text;
    element.className = "message" + (element.id === "builder-message" ? " compact" : "") + (type ? " " + type : "");
    element.hidden = !text;
  }

  function notify(text, type) {
    var element = document.getElementById("global-message");
    window.clearTimeout(messageTimer);
    showMessage(element, text, type);
    if (text) messageTimer = window.setTimeout(function () { element.hidden = true; }, 6000);
  }

  function updateSharedInterface() {
    var count = activeSet ? activeSet.cards.length : 0;
    var hasCards = count > 0;
    document.getElementById("header-set-title").textContent = activeSet ? activeSet.title : "No active set";
    document.getElementById("header-card-count").textContent = cardCountLabel(count);
    document.getElementById("active-set-panel").hidden = !activeSet;
    if (activeSet) {
      document.getElementById("home-active-title").textContent = activeSet.title;
      document.getElementById("home-active-meta").textContent = cardCountLabel(count) + " saved in this browser";
    }
    ["home-flashcards", "mode-flashcards", "builder-flashcards"].forEach(function (id) {
      document.getElementById(id).disabled = !hasCards;
    });
    ["home-matching", "mode-matching", "builder-matching"].forEach(function (id) {
      document.getElementById(id).disabled = count < 2;
    });
    document.getElementById("export-set").disabled = !activeSet;
  }

  function commitSet(message) {
    if (!activeSet) return;
    var result = window.FlipwiseStorage.saveSet(activeSet);
    updateSharedInterface();
    if (!result.ok) notify(result.error, "error");
    else if (message && currentScreen !== "builder") notify(message, "success");
  }

  function replaceActiveSet(set) {
    activeSet = window.FlipwiseStorage.normalizeSet(set, false);
    commitSet();
    updateSharedInterface();
  }

  function showScreen(name) {
    if (!screens[name]) return;
    Object.keys(screens).forEach(function (key) { screens[key].hidden = key !== name; });
    currentScreen = name;
    if (name === "builder") {
      if (!activeSet) replaceActiveSet(blankSet());
      window.FlipwiseBuilder.render();
    }
    if (name !== "match-game" && window.FlipwiseMatching) window.FlipwiseMatching.stopTimer();
    window.scrollTo(0, 0);
    document.getElementById("main-content").focus({ preventScroll: true });
  }

  function confirmAction(title, copy, actionLabel) {
    var dialog = document.getElementById("confirm-dialog");
    document.getElementById("confirm-title").textContent = title;
    document.getElementById("confirm-copy").textContent = copy;
    document.getElementById("confirm-action").textContent = actionLabel;
    if (typeof dialog.showModal !== "function") return Promise.resolve(window.confirm(copy));
    dialog.showModal();
    return new Promise(function (resolve) {
      dialog.addEventListener("close", function onClose() {
        dialog.removeEventListener("close", onClose);
        resolve(dialog.returnValue === "confirm");
      });
    });
  }

  function beginNewSet() {
    function proceed() {
      replaceActiveSet(blankSet());
      window.FlipwiseBuilder.resetEditor(false);
      showScreen("builder");
      window.setTimeout(function () { document.getElementById("set-title").focus(); }, 0);
    }
    if (activeSet && (activeSet.cards.length || activeSet.title !== "Untitled Flashcard Set")) {
      confirmAction("Start a new set?", "This replaces your current active set. Export it first if you want a backup.", "Start new set").then(function (confirmed) { if (confirmed) proceed(); });
    } else proceed();
  }

  function readImportedFile(file) {
    var message = document.getElementById("import-message");
    if (!file) return;
    if (!/\.json$/i.test(file.name) && file.type !== "application/json") {
      showMessage(message, "Choose a .json file.", "error");
      return;
    }
    var reader = new FileReader();
    reader.onerror = function () { showMessage(message, "The file could not be read. Please try another file.", "error"); };
    reader.onload = function () {
      var imported;
      try {
        imported = window.FlipwiseStorage.parseImportedText(reader.result);
      } catch (error) {
        showMessage(message, error.message, "error");
        return;
      }
      function finishImport() {
        replaceActiveSet(imported);
        document.getElementById("import-file").value = "";
        showScreen("home");
        notify("Imported “" + imported.title + "” with " + cardCountLabel(imported.cards.length) + ".", "success");
      }
      if (activeSet && activeSet.cards.length) {
        confirmAction("Replace your active set?", "Importing “" + imported.title + "” will replace the set currently saved in this browser.", "Import set").then(function (confirmed) {
          if (confirmed) finishImport();
          else showMessage(message, "Import cancelled. Your active set was not changed.", "");
        });
      } else finishImport();
    };
    reader.readAsText(file);
  }

  function wireImport() {
    var input = document.getElementById("import-file");
    var zone = document.getElementById("drop-zone");
    input.addEventListener("change", function () { readImportedFile(input.files[0]); });
    ["dragenter", "dragover"].forEach(function (type) {
      zone.addEventListener(type, function (event) { event.preventDefault(); zone.classList.add("dragging"); });
    });
    ["dragleave", "drop"].forEach(function (type) {
      zone.addEventListener(type, function (event) { event.preventDefault(); zone.classList.remove("dragging"); });
    });
    zone.addEventListener("drop", function (event) { readImportedFile(event.dataTransfer.files[0]); });
  }

  function wireNavigation() {
    document.getElementById("header-home").addEventListener("click", function () { showScreen("home"); });
    document.querySelectorAll("[data-nav='home']").forEach(function (button) { button.addEventListener("click", function () { showScreen("home"); }); });
    document.getElementById("home-build").addEventListener("click", beginNewSet);
    document.getElementById("home-import").addEventListener("click", function () { showScreen("import"); });
    document.getElementById("mode-import").addEventListener("click", function () { showScreen("import"); });
    document.getElementById("home-continue").addEventListener("click", function () { showScreen("builder"); });
    ["home-flashcards", "mode-flashcards", "builder-flashcards"].forEach(function (id) { document.getElementById(id).addEventListener("click", window.FlipwiseFlashcards.openSetup); });
    ["home-matching", "mode-matching", "builder-matching"].forEach(function (id) { document.getElementById(id).addEventListener("click", window.FlipwiseMatching.openSetup); });
    document.getElementById("export-set").addEventListener("click", function () {
      if (!activeSet) return;
      var filename = window.FlipwiseStorage.exportSet(activeSet);
      window.FlipwiseApp.showMessage(document.getElementById("builder-message"), "Downloaded " + filename + ".", "success");
    });
  }

  function init() {
    initializeTheme();
    initializePalette();
    document.querySelectorAll(".screen").forEach(function (screen) { screens[screen.id.replace("screen-", "")] = screen; });
    var loaded = window.FlipwiseStorage.loadSet();
    activeSet = loaded.set;
    window.FlipwiseBuilder.init();
    window.FlipwiseFlashcards.init();
    window.FlipwiseMatching.init();
    wireNavigation();
    wireImport();
    updateSharedInterface();
    showScreen("home");
    if (loaded.warning) notify(loaded.warning, "error");
  }

  window.FlipwiseApp = {
    getActiveSet: function () { return activeSet; },
    getCurrentScreen: function () { return currentScreen; },
    commitSet: commitSet,
    replaceActiveSet: replaceActiveSet,
    showScreen: showScreen,
    showMessage: showMessage,
    notify: notify,
    confirm: confirmAction
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
}());
