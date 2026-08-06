(function () {
  "use strict";

  var STORAGE_KEY = "flipwise-active-set-v1";

  function createId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    return "card-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }

  function cleanText(value) {
    return typeof value === "string" ? value.trim() : "";
  }

  function normalizeSet(data, requireCards) {
    if (!data || typeof data !== "object" || Array.isArray(data)) {
      throw new Error("The JSON must contain a flashcard set object.");
    }
    if (!Array.isArray(data.cards)) {
      throw new Error("The JSON must include a cards array.");
    }
    if (requireCards && data.cards.length === 0) {
      throw new Error("The cards array must contain at least one card.");
    }

    var seenIds = Object.create(null);
    var cards = data.cards.map(function (card, index) {
      if (!card || typeof card !== "object" || Array.isArray(card)) {
        throw new Error("Card " + (index + 1) + " must be an object.");
      }
      var word = cleanText(card.word);
      var definition = cleanText(card.definition);
      if (!word) throw new Error("Card " + (index + 1) + " is missing a word.");
      if (!definition) throw new Error("Card " + (index + 1) + " is missing a definition.");
      var id = cleanText(card.id);
      if (!id || seenIds[id]) id = createId();
      seenIds[id] = true;
      return { id: id, word: word, definition: definition };
    });

    return {
      version: 1,
      title: cleanText(data.title) || "Untitled Flashcard Set",
      cards: cards
    };
  }

  function saveSet(set) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeSet(set, false)));
      return { ok: true };
    } catch (error) {
      return { ok: false, error: "This browser could not save your set locally." };
    }
  }

  function loadSet() {
    var raw;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { set: null, warning: "" };
      return { set: normalizeSet(JSON.parse(raw), false), warning: "" };
    } catch (error) {
      try { localStorage.removeItem(STORAGE_KEY); } catch (ignored) { /* Storage may be unavailable. */ }
      return { set: null, warning: "Saved data was damaged and has been safely discarded." };
    }
  }

  function clearSet() {
    try { localStorage.removeItem(STORAGE_KEY); } catch (ignored) { /* No action needed. */ }
  }

  function parseImportedText(text) {
    var data;
    try {
      data = JSON.parse(text);
    } catch (error) {
      throw new Error("This file is not valid JSON. Check for missing commas, quotes, or brackets.");
    }
    return normalizeSet(data, true);
  }

  function safeFilename(title) {
    var name = cleanText(title)
      .toLowerCase()
      .replace(/[^a-z0-9\s_-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return (name || "flashcard-set") + ".json";
  }

  function exportSet(set) {
    var normalized = normalizeSet(set, false);
    var blob = new Blob([JSON.stringify(normalized, null, 2) + "\n"], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = safeFilename(normalized.title);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    return link.download;
  }

  window.FlipwiseStorage = {
    createId: createId,
    normalizeSet: normalizeSet,
    saveSet: saveSet,
    loadSet: loadSet,
    clearSet: clearSet,
    parseImportedText: parseImportedText,
    exportSet: exportSet
  };
}());
