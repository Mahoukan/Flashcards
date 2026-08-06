# Flipwise Flashcards

Flipwise is a polished, mobile-friendly flashcard app that runs entirely in the browser. Build a study set, save it automatically in local storage, export or import JSON, and study with flashcards or a matching game. No account, server, package manager, build step, or external dependency is used.

## Main features

- Create, edit, delete, and reorder cards
- Automatic browser `localStorage` persistence
- Portable JSON import and export with validation
- Word-first, definition-first, and per-card random flashcard modes
- Original or shuffled flashcard order, keyboard navigation, and self-assessment
- Responsive matching games with selectable pair counts, move tracking, and a timer
- Drag-and-drop import, accessible forms, visible focus states, and reduced-motion support

## File structure

```text
.
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── app.js
│   ├── builder.js
│   ├── flashcards.js
│   ├── matching.js
│   └── storage.js
└── examples/
    └── example-set.json
```

## Run the website

Open `index.html` in a modern browser. All features work directly from the local file.

You can also serve the folder with any simple static server and visit the address it displays. A server is optional; the project has no installation or build step.

## JSON format

```json
{
  "version": 1,
  "title": "Computer Science Terms",
  "cards": [
    {
      "id": "unique-card-id",
      "word": "Algorithm",
      "definition": "A sequence of steps used to solve a problem."
    }
  ]
}
```

Imported files must contain a non-empty `cards` array, and each card must have a non-empty string `word` and `definition`. A missing title receives a default, and missing or duplicate IDs are replaced safely. Duplicate words and definitions are allowed.

## Using Flipwise

### Builder

Choose **Build a new set**, enter a title, then add words and definitions. Use the controls beside each card to reorder, edit, or delete it. Press Ctrl+Enter on Windows/Linux or Command+Enter on macOS to save a card. Builder buttons let you download JSON or move directly into either study mode.

### Import and export

Use **Import JSON** to choose or drop a compatible file. Flipwise validates it before asking to replace an existing set. In Builder, **Download JSON** saves the complete active set with a safe filename. `examples/example-set.json` is ready to import.

### Flashcards

Choose which side appears first and whether to shuffle. Tap or click the card, or press Space/Enter, to reveal it. Use the arrow buttons or Left/Right arrow keys to navigate. Mark revealed cards as **Got it** or **Still learning** to see a summary and optionally repeat the learning pile.

### Matching

Choose an available pair count, then reveal two tiles per move. Correct word-definition pairs remain visible; incorrect choices hide after a short delay. The game records moves, matches, and elapsed time.

## Known limitations

Data is stored only in the current browser profile. Clearing site data or using a different browser/device removes local sets unless they were exported first. Only one active set is stored at a time.
