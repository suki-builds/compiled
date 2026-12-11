# Compiled

Your year in Claude Code, as 12 shareable cards styled like a code editor.

**Status:** the web page works: it shows a sample year (`demo.json`), and **Make yours** loads any `compiled.json` and saves each card as a 1080×1920 PNG. The `/compiled` plugin makes that file from your own logs.

## Make yours

In Claude Code:

```
/plugin marketplace add suki-builds/compiled
/plugin install compiled@sukipark
/compiled
```

The plugin's script (Node.js 18+) reads your local Claude Code transcripts, the CLI's prompt history and, if you use it, the Claude desktop app's logs and session list. Your own Claude then writes the jokes and checks them against the length limits. Finally it writes `compiled.html`, a single self-contained page with your data inside, and opens it in your browser. Your data never goes to any website: the page runs from that file and can't make network requests. (The site at sukipark.com/compiled shows a sample and can also open a `compiled.json` in your browser, but you don't need it.)

Chat titles appear on two cards as they are; rename any you'd rather not share before posting.

## Working on the page

After changing `index.html`, `js/` or `fonts/`, rebuild the plugin's one-file copy:

```
node tools/build-local.mjs
```

## Run the page locally

```
python -m http.server 4190
```

Then open http://localhost:4190. Tap or use ← → to move between cards; add `#all` to the address to see every card at once.

## What's here

- `index.html`: the page shell.
- `js/app.js`: builds the 12 cards from a `compiled.json` and places the stickers.
- `js/page.js`: the demo, Make yours, file checks, tap-through and Save card.
- `demo.json`: the sample year, in the `compiled.json` format.
- `js/stickers.js`: the vector sticker library, generated from `calibration/` sources (`test_sheet.js`, `styles.js`, `marks.js`).
- `DESIGN-BRIEF.md`: the full design brief, including the `compiled.json` schema.
- `calibration/NOTES.md`: the measured sticker rules (G1–G9) and how they were derived.
- `fonts/`: JetBrains Mono, self-hosted.
- `plugin/`: the Claude Code plugin (`scripts/compile.mjs` for the stats, `commands/compiled.md` for `/compiled`, `WRITING.md` for the voice rules).

Your data never leaves your computer: no API, no uploads.
