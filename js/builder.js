(function () {
  "use strict";

  var elements = {};

  function cacheElements() {
    elements.form = document.getElementById("builder-form");
    elements.title = document.getElementById("set-title");
    elements.word = document.getElementById("card-word");
    elements.definition = document.getElementById("card-definition");
    elements.editingId = document.getElementById("editing-id");
    elements.editorTitle = document.getElementById("editor-title");
    elements.saveButton = document.getElementById("save-card");
    elements.cancelButton = document.getElementById("cancel-edit");
    elements.list = document.getElementById("card-list");
    elements.count = document.getElementById("builder-count");
    elements.message = document.getElementById("builder-message");
  }

  function getSet() { return window.FlipwiseApp.getActiveSet(); }

  function showMessage(text, type) {
    window.FlipwiseApp.showMessage(elements.message, text, type);
  }

  function resetEditor(focusWord) {
    elements.editingId.value = "";
    elements.word.value = "";
    elements.definition.value = "";
    elements.editorTitle.textContent = "Add a card";
    elements.saveButton.textContent = "Add card";
    elements.cancelButton.hidden = true;
    if (focusWord) elements.word.focus();
  }

  function saveCard(event) {
    event.preventDefault();
    var word = elements.word.value.trim();
    var definition = elements.definition.value.trim();
    if (!word || !definition) {
      showMessage(!word && !definition ? "Enter both a word and a definition." : (!word ? "Enter a word before saving." : "Enter a definition before saving."), "error");
      (!word ? elements.word : elements.definition).focus();
      return;
    }
    var set = getSet();
    var editingId = elements.editingId.value;
    if (editingId) {
      var existing = set.cards.find(function (card) { return card.id === editingId; });
      if (!existing) { resetEditor(false); return; }
      existing.word = word;
      existing.definition = definition;
      window.FlipwiseApp.commitSet("Card updated.");
    } else {
      set.cards.push({ id: window.FlipwiseStorage.createId(), word: word, definition: definition });
      window.FlipwiseApp.commitSet("Card added.");
    }
    var message = editingId ? "Card updated." : "Card added.";
    resetEditor(true);
    render();
    showMessage(message, "success");
  }

  function startEdit(id) {
    var card = getSet().cards.find(function (item) { return item.id === id; });
    if (!card) return;
    elements.editingId.value = card.id;
    elements.word.value = card.word;
    elements.definition.value = card.definition;
    elements.editorTitle.textContent = "Edit card";
    elements.saveButton.textContent = "Save changes";
    elements.cancelButton.hidden = false;
    elements.word.focus();
    elements.form.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function deleteCard(id) {
    var set = getSet();
    var index = set.cards.findIndex(function (card) { return card.id === id; });
    if (index < 0) return;
    set.cards.splice(index, 1);
    if (elements.editingId.value === id) resetEditor(false);
    window.FlipwiseApp.commitSet("Card deleted.");
    render();
    showMessage("Card deleted.", "success");
  }

  function moveCard(id, direction) {
    var set = getSet();
    var index = set.cards.findIndex(function (card) { return card.id === id; });
    var target = index + direction;
    if (index < 0 || target < 0 || target >= set.cards.length) return;
    var moved = set.cards.splice(index, 1)[0];
    set.cards.splice(target, 0, moved);
    window.FlipwiseApp.commitSet("Card order updated.");
    render();
  }

  function makeActionButton(label, symbol, action, id, disabled, extraClass) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = "icon-button" + (extraClass ? " " + extraClass : "");
    button.setAttribute("aria-label", label);
    button.title = label;
    button.dataset.action = action;
    button.dataset.id = id;
    button.disabled = disabled;
    button.textContent = symbol;
    return button;
  }

  function render() {
    var set = getSet();
    if (!set) return;
    elements.title.value = set.title === "Untitled Flashcard Set" ? "" : set.title;
    elements.count.textContent = set.cards.length + (set.cards.length === 1 ? " card" : " cards");
    elements.list.replaceChildren();
    if (!set.cards.length) {
      var empty = document.createElement("div");
      empty.className = "empty-state";
      empty.innerHTML = "<strong>No cards yet</strong><br>Add your first word and definition to begin.";
      elements.list.appendChild(empty);
      return;
    }
    set.cards.forEach(function (card, index) {
      var row = document.createElement("article");
      row.className = "builder-card";
      var number = document.createElement("span");
      number.className = "card-number";
      number.textContent = index + 1;
      var content = document.createElement("div");
      content.className = "card-content";
      var word = document.createElement("strong");
      word.textContent = card.word;
      var definition = document.createElement("p");
      definition.textContent = card.definition;
      content.append(word, definition);
      var actions = document.createElement("div");
      actions.className = "card-actions";
      actions.append(
        makeActionButton("Move card up", "↑", "up", card.id, index === 0),
        makeActionButton("Move card down", "↓", "down", card.id, index === set.cards.length - 1),
        makeActionButton("Edit card", "✎", "edit", card.id, false),
        makeActionButton("Delete card", "×", "delete", card.id, false, "delete")
      );
      row.append(number, content, actions);
      elements.list.appendChild(row);
    });
  }

  function init() {
    cacheElements();
    elements.form.addEventListener("submit", saveCard);
    elements.cancelButton.addEventListener("click", function () { resetEditor(true); showMessage("Editing cancelled.", ""); });
    elements.title.addEventListener("input", function () {
      var set = getSet();
      if (!set) return;
      set.title = elements.title.value.trim() || "Untitled Flashcard Set";
      window.FlipwiseApp.commitSet();
    });
    elements.form.addEventListener("keydown", function (event) {
      if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
        event.preventDefault();
        elements.form.requestSubmit();
      }
    });
    elements.list.addEventListener("click", function (event) {
      var button = event.target.closest("button[data-action]");
      if (!button) return;
      if (button.dataset.action === "edit") startEdit(button.dataset.id);
      if (button.dataset.action === "delete") deleteCard(button.dataset.id);
      if (button.dataset.action === "up") moveCard(button.dataset.id, -1);
      if (button.dataset.action === "down") moveCard(button.dataset.id, 1);
    });
    document.getElementById("clear-set").addEventListener("click", function () {
      if (!getSet().cards.length && !elements.title.value.trim()) return;
      window.FlipwiseApp.confirm("Clear this set?", "This removes the title and every card. This cannot be undone.", "Clear set").then(function (confirmed) {
        if (!confirmed) return;
        window.FlipwiseApp.replaceActiveSet({ version: 1, title: "Untitled Flashcard Set", cards: [] });
        resetEditor(false);
        render();
        showMessage("The set has been cleared.", "success");
      });
    });
  }

  window.FlipwiseBuilder = { init: init, render: render, resetEditor: resetEditor };
}());
