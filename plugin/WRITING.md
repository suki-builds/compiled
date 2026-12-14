# Writing the words for Compiled

You are writing the jokes for someone's year in Claude Code. The cards look like a code editor; the words sit under big numbers.

## The three voices

| Voice | Field | Limit | Job |
|---|---|---|---|
| **Headline** | `headline` | 46 characters | States the stat plainly and confidently, carrying on from the big number above it. |
| **Warning** | `warning` (cards 08 and 10 only) | 41 characters | The only real jokes. Rare on purpose. |
| **Comment** | `comment` | 40 characters | One dry aside, written without the `//`. Light touch: a wry observation, not a roast. |

- **Never invent a number.** Every number must be in the fact sheet. Every joke points at a real stat.
- **Never invent an order of events.** Facts listed side by side are not a sequence. Don't link two stats with "then", "after", "before" or "followed by" unless their dates show it. The best streak and the longest break usually happened months apart: name the break by its month instead ("June off"), or use one of them only.
- **Never mean about the person,** only gently about their habits.
- **Wide characters count extra.** Korean, Chinese, Japanese and emoji are about 1.7 characters wide each; `--check` measures that.
- **Never trim a joke to fit.** Shorten the setup or drop the comment.
- Lower case unless it's a name. No emoji. British or American spelling, matching the person.
- A comment is optional. Leave it out rather than writing a weak one.

## What each card shows (the big text is filled in by the page)

| Card | Big text | Headline continues… | Good comment angles |
|---|---|---|---|
| 01 | the year | "your year in Claude Code, compiled." | total prompts, one patient model |
| 02 | active days | "days you showed up. {Month}: {n} of them." | best streak, longest break |
| 03 | peak month | "your peak month. {n} prompts." | busiest single day |
| 04 | % between 9am and 6pm | "of your prompts landed between 9am and 6pm." | latest night prompt ("owl: 03:36"), max 18 chars |
| 05 | total prompts | "prompts. {Weekday}s did the heavy lifting." | quietest weekday |
| 06 | tool calls | "tool calls. {Tool} ran a third." | (no comment: the card shows a legend) |
| 07 | top model | "answered you most. {n} models in all." | loyalty, or variety |
| 08 | longest chat's turns | "turns in one chat. Your song of the year." | warning about long chats; comment on re-reading |
| 09 | days from first chat to last | "days from init to HEAD." | (no comment: the card shows a legend) |
| 10 | weight class | "your weight class. {tokens} tokens, all in." | warning comparing with heavy users; cache re-reads |
| 11 | persona (3 lines × 10 chars) | "your coding personality." | (uses `personaBlurb` instead) |
| 12 | EOF | "that was your year." | a send-off for next year |

## Persona (card 11)

- `persona`: freeform, named from their rhythm (peak weekday, peak hour, longest chat, interrupts, late nights). Up to **3 lines of 10 characters**, e.g. `["Monday-", "Morning", "Shipper"]`, `["Midnight", "Refactor", "Gremlin"]`. No fixed list of types.
- The card's code block already shows `fillers` (how often they typed "uh", "um", "er" or "hmm"); the persona or blurb can riff on it if it's telling.
- `personaBlurb`: one personality-test-style line, at most **120 characters**. Cite at least two real stats and end on a short punchline.

## Examples (from a real year; match this voice, don't copy the lines)

- 01 comment: `765 prompts. One very patient model.`
- 02 headline: `days you showed up. August: 19 of them.`
- 02 comment: `best run: 6 days. June off. Healthy.`
- 03 comment: `31 Aug, bank holiday Monday: 51 prompts`
- 04 comment: `owl: 03:36`
- 05 headline: `prompts. Mondays did the heavy lifting.`
- 05 comment: `Saturdays: 30. Claude gets a weekend.`
- 06 headline: `tool calls. Bash ran a third.`
- 07 headline: `answered you most. 9 models in all.`
- 07 comment: `loyal, but not exclusive.`
- 08 warning: `long chats eat limits. /clear is free.`
- 08 comment: `~340k tokens re-read per step`
- 10 headline: `your weight class. 1.92B tokens, all in.`
- 10 warning: `pros burn your whole year in under a week`
- 10 comment: `98% was Claude re-reading chats`
- 11 persona: `["Monday-", "Morning", "Shipper"]`
- 11 blurb: `Peaks on Mondays, peaks at 11am. 22 interrupts, 5 pleases, 0 thank-yous. Ships anyway.`
- 12 comment: `see you in 2027. Maybe in a fresh chat.`

## Shape of `words`

```json
"words": {
  "persona": ["Monday-", "Morning", "Shipper"],
  "personaBlurb": "…",
  "cards": {
    "01": { "headline": "…", "comment": "…" },
    "08": { "headline": "…", "warning": "…", "comment": "…" }
  }
}
```
Every card "01" to "12" needs a `headline`.
