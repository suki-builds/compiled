---
description: Compile your year in Claude Code into 12 shareable cards (writes compiled.json; nothing is uploaded)
argument-hint: "[year]"
allowed-tools: Read, Edit
---

Make the person's **Compiled** file: their year in Claude Code as 12 cards. Work through these steps in order and keep your messages short.

This command auto-approves nothing that runs code: Claude Code will ask the person to approve each `node` command, showing it in full. Say so once at the start, in one line.

1. **Collect the stats.** Run:
   `node "${CLAUDE_PLUGIN_ROOT}/scripts/compile.mjs" --out compiled.json` (add `--year $ARGUMENTS` if a year was given).
   It reads only local files (Claude Code transcripts, the CLI's prompt history and, if present, the Claude desktop app's logs and session list) and prints a fact sheet. If `node` is missing, say Compiled needs Node.js 18+ and stop. If it finds no activity, pass on its message and stop.

2. **Check the chat titles first.** The fact sheet ends with the chat titles that will appear on cards 08 and 09. Show that list to the person and ask which, if any, to rename or hide before anything else happens (client and project names are common). Make only the changes they ask for, in `stats.chats` in `compiled.json`: change a `title`, or delete the whole entry to hide it. That is the only edit to `stats` you may ever make. If they're happy as is, carry on.

3. **Write the words.** Read `${CLAUDE_PLUGIN_ROOT}/WRITING.md` and follow it exactly. Using only the numbers in the fact sheet (and `compiled.json` if you need more), fill `words` in `compiled.json`: `persona`, `personaBlurb`, and `cards` "01" to "12". Edit only `words`; never change `stats`.

4. **Check the limits.** Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/compile.mjs" --check compiled.json`. If it lists problems, rewrite those lines (shorten the setup, keep the joke) and check again until it passes.

5. **Open the cards.** Run `node "${CLAUDE_PLUGIN_ROOT}/scripts/compile.mjs" --open compiled.json`. It writes `compiled.html` (one self-contained file with their data inside) next to `compiled.json` and opens it in their browser. Nothing is uploaded and no website is involved; the page can't make network requests at all.

6. **Hand it over.** Tell the person, in a few lines:
   - their persona and weight class;
   - that they can still rename or hide chat titles later (offer to do it, then run step 5 again);
   - to click through the cards and use **Save card** on the ones they want to share;
   - that `compiled.html` and `compiled.json` stay on their computer; delete them whenever they like.
