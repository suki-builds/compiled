# Compiled

Your year in Claude Code, as 12 shareable cards styled like a code editor.

**Status:** design prototype. `index.html` renders the 12 cards from sample data. The plugin that reads your own `~/.claude` logs and writes `compiled.json` is not built yet.

## Run it

```
python -m http.server 4190
```

Then open http://localhost:4190. Tap or use ← → to move between cards; add `#all` to the address to see every card at once.

## What's here

- `index.html`: the 12 cards (sample data).
- `js/stickers.js`: the vector sticker library, generated from `calibration/` sources (`test_sheet.js`, `styles.js`, `marks.js`).
- `DESIGN-BRIEF.md`: the full design brief, including the `compiled.json` schema.
- `calibration/NOTES.md`: the measured sticker rules (G1–G9) and how they were derived.
- `fonts/`: JetBrains Mono, self-hosted.

Your data never leaves your computer: no API, no uploads.
