# Compiled

Your year in Claude Code, as 12 shareable cards styled like a code editor.

**Status:** the web page works: it shows a sample year (`demo.json`), and **Make yours** loads any `compiled.json` and saves each card as a 1080×1920 PNG. The `/compiled` plugin makes that file from your own logs.

## What it reads, and what leaves your computer

**It reads** (on your computer only): your Claude Code transcripts in `~/.claude/projects`, the CLI's prompt history (`~/.claude/history.jsonl`) and, if you use the Claude desktop app, its logs and session list. Those files contain everything you've typed, so here is exactly what is taken from them: dates and times, counts (prompts, replies, tokens, tool calls, shell command names), model names, and each chat's title, folder name and turn count. Never your prompts, code, files or email address.

**It writes** `compiled.json` (those numbers and titles, plus the jokes) and `compiled.html` (the cards, with that data inside). Both stay in the folder you ran it from; delete them whenever you like.

**What leaves your computer:**
- **Nothing goes to any website.** The script never makes a network connection (it uses nothing but Node's own file tools: check `plugin/scripts/compile.mjs`), and the cards page can't make network requests at all.
- **One caveat:** your own Claude writes the jokes, so the fact sheet (the numbers and chat titles above) is part of that Claude Code session and goes to Anthropic like any other message you send. Before anything else, `/compiled` shows you the chat titles that will appear on the cards so you can rename or hide any.

**Permissions:** `/compiled` auto-approves nothing that runs code. Claude Code asks you before each run of the script and shows the full command.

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

## Tests

```
node tests/fixtures.mjs
```

Builds fake Claude logs for four made-up people (a 3-day beginner, a 340-day night owl on 178B tokens, a weekends-only PowerShell user, and someone with Korean and emoji chat titles), runs the real script on them, and checks every stat against answers known in advance. The results land in `tests/out/` for checking the cards in the page.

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

## Licence

Code: [MIT](LICENSE). The bundled JetBrains Mono font is under the [SIL Open Font License 1.1](fonts/OFL.txt); the plugin's one-file page embeds it under the same licence.
