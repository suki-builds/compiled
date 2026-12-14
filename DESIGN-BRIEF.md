# Compiled: design brief

> *Your year in Claude Code, compiled.*
> A story of 12 cards about how you used Claude Code this year. It's made on your own computer from your own data and saved as images you can share.

---

## 1. Where this came from

The brief is distilled from the requests so far, in order:

1. A year-in-review of Claude Code for 2026, "just for myself".
2. **Colourful and geometric** (the daus cards, the bookmark graphics, the music-book covers), **inspired by coding interfaces** (recodio, the Software Fest poster).
3. **The concept and the design should mean the same thing,** the way the music books' patterns stand for musical notation.
4. **The base stays minimal, even architectural,** because stickers go on top.
5. **Stickers should be cute, simple and flat,** with even, hand-cut-looking borders. No glossy stickers, and nothing that looks AI-drawn.
6. **The numbers must be true.** The day count and the time zone were both wrong once and had to be fixed, so accuracy is a hard requirement.
7. **A light touch of writing:** mostly stats, with a few dry jokes (Baby Vibecoder, the long-chat habit).
8. **Some cards should feel full, like the Hours card,** though not every card needs to be dense.
9. **It should be shareable.** Other people should be able to make their own, without an API, and it should bring people to sukipark.com.

---

## 2. Who it's for and what it must do

| | |
|---|---|
| **Primary user** | Someone who uses Claude Code regularly, starting with you. |
| **Where it's made** | **On a computer.** The plugin runs where Claude Code runs, and the file never leaves that machine. |
| **Where it's seen** | Mostly as **shared screenshots** (story-sized PNGs). Phones see the shared images and the demo, not their own data. |
| **Feel** | **Nerdy, warm, a bit funny.** An inside-joke yearbook for someone who lives in a terminal. |
| **Success** | The person laughs at least once, would post at least one card, and believes every number on it. |
| **Your goal** | Bring people to **sukipark.com**. The shared images do the advertising; nobody has to hand over data for it to work. |

**Not in scope:** team or company dashboards, cost tracking, leaderboards, accounts or logins, making cards on a phone, anything that uploads usage data, and anything commercial (it stays a free personal tool).

---

## 3. How it works (no API, no server)

```
 their computer                              browser on the same computer
┌──────────────────────────────┐           ┌──────────────────────────────┐
│ Claude Code + "Compiled"     │           │ sukipark.com/compiled        │
│ plugin                       │           │ (static page)                │
│  1. script reads local files │  drop or  │  4. checks the file          │
│  2. Claude writes the words  │ ───────►  │  5. draws the 12 cards       │
│  3. plugin checks lengths,   │   paste   │  6. "Save card" → PNG        │
│     saves compiled.json      │           │  file never leaves the tab   │
└──────────────────────────────┘           └──────────────────────────────┘
```

- **Plugin:** shared from a public GitHub repo. People install it with `/plugin marketplace add <you>/compiled` and run `/compiled`. No marketplace approval is needed.
- **Numbers come from the script, never from Claude's memory.** Claude writes only the words, using the finished numbers. The plugin checks every word field against its length limit (section 7) and asks Claude to rewrite any field that's too long.
- **`compiled.json` is the hand-off file** (schema in section 11). It's also the last card, so the file format and the design are the same thing.
- **Static site:** **sukipark.com/compiled**, on the same free Vercel Hobby plan as the rest of sukipark.com. It's only HTML, one script and self-hosted fonts, with no backend.
  - All the work happens in the browser, so hosting costs stay close to zero.
  - Hobby is for personal, non-commercial projects. Keep Compiled free and unconnected to selling anything. If that ever changes, move it to a paid plan or another host.
- **Fully offline option:** `/compiled --png` makes the 12 PNGs on the computer, with no website involved. They look identical and carry the same signature.

### Privacy you can prove
- **The page never uploads the file.** It reads the dropped or pasted `compiled.json` inside the browser tab only.
- **The code is public** in the same GitHub repo as the plugin.
- **The site locks itself down.** Its content security policy sets `connect-src 'self'`, so the browser blocks any request to another site. The optional page-view counter is allowed because Vercel serves it from your own domain (`/_vercel/insights`). Fonts are served from your domain too, not Google.
- **It says so on the page,** in one plain line above the drop zone: "Your file never leaves this tab."
- **Page-view counting** is cookie-free and never reads the file or anything in it.

### Data rules (learned the hard way)
- **One reply is one entry:** deduplicate by message ID + request ID. Claude Code writes one reply as several log lines that repeat the same usage numbers.
- **Use the person's own time zone** (the computer's) for every hour, day and month.
- **Count active days from every local trace** (table below). If a source is missing, skip it; never fail.
- **For each day, use whichever source recorded more prompts.**
- **Every total is a minimum,** because Claude Code deletes old transcripts after a while. Say this once, on the summary card.
- **Names are shown as they are** (project names and chat titles), as you chose. Nothing leaves the computer unless the person shares an image.

| Source | Windows | macOS | Linux |
|---|---|---|---|
| Transcripts and file-history backups | `%USERPROFILE%\.claude\` | `~/.claude/` | `~/.claude/` |
| Desktop app logs (`sendMessage` lines) | `%LOCALAPPDATA%\Claude\logs\` and, for the Store app, `%LOCALAPPDATA%\Claude-Data\…\logs\` | `~/Library/Logs/Claude/` *(verify)* | none (terminal only) |
| Desktop session records | `%LOCALAPPDATA%\Claude-Data\…\claude-code-sessions\` | `~/Library/Application Support/Claude/claude-code-sessions/` *(verify)* | none |

*If `CLAUDE_CONFIG_DIR` is set, use it instead of `~/.claude`. Paths marked "verify" must be checked on a real Mac before launch.*

---

## 4. The idea that drives everything

**The card is a code editor, and the lines are the data.**

- Line numbers stand for something real: hours, ranks, weeks or weekdays.
- The length of a line is a count.
- **Colour does one job on each card:**
  - On cards **with categories** (Tools, Timeline), colour is the category.
  - On every other card, the interesting part gets **one accent colour** and the rest is grey.
  - Never a decorative rainbow. (The current Weeks card cycles colours through August, and has to change.)
- Empty lines are data too: the lunch gap, the September break.

This is the same move as the music-book covers, where the pattern is the subject itself.

---

## 5. Visual system (keep the look; tighten the rules)

### Frame
| Part | Spec |
|---|---|
| Card | 1080×1920, ink background |
| Tab bar | 120px tall: card number, a file-name tab, n/12 progress |
| **Gutter** | **150px wide**, with a 3px cream rule at x = 150. Gutter labels are 28px, right-aligned, with 20px of padding, which leaves 130px: enough for "03 Aug". |
| Data area | Starts at x = 190 |
| **Divider** | A 3px cream rule at one of **two fixed heights: 1056px (55%) or 1248px (65%)**. Each card uses one, chosen by how much data it has. |
| Stat block | Anchored to the **top** of its area: big stat, headline, warning, comment. Space left below it is a sticker landing spot, not a dead band. |
| Status bar | 72px, **ink background** with a 3px cream rule on top (see below) |

**Status bar:**
- Left: the signature **`● compiled · sukipark.com/compiled`** in blue (`#3082F6`, 5.2:1 on ink), regular weight.
- Right: the card-specific text, in cream.
- Ink instead of a solid blue bar, so the most saturated block on the card is the data, not the footer. The signature stays the one blue item down there, so it's still easy to spot.
- The signature is part of the card, so it's in every saved PNG and screenshot.

### Palette (refined with the UI colour workflow)
The palette was checked in OKLCH, a colour space where equal steps look equally different, and against simulated red–green colour blindness (protanopia, deuteranopia) and blue–yellow colour blindness (tritanopia). Three problems were fixed:
1. **Blue and purple were identical to protanopes.** The difference between them was 0, so on any card where they meant different things, about 1 in 100 men couldn't tell them apart. The four category colours now sit at deliberately different lightness levels (blue darkest, lilac lightest), so they stay distinguishable under all three simulations.
2. **Green was much lighter than the other accents,** so green bars looked more important than they were. It's now darker and slightly cooler.
3. **The greys mixed cold and warm.** All greys are now one warm ramp running from ink to cream, so the ink and cream finally read as one family.

**Neutrals: one warm ramp**
| Role | Hex | Contrast on ink | Used for |
|---|---|---|---|
| Ink | `#0E0E0E` | — | Background |
| Raised | `#191815` | — | Empty heatmap and calendar cells |
| Inactive | `#383530` *(was `#3A3A3A`)* | decorative | Grey bars |
| Muted | `#A39E92` *(was `#9A9384`)* | 7.2:1 | Gutter labels, comments |
| Cream | `#EDE6D6` | 15.5:1 | Text, rules, **progress bar** |

**Categories:** the only colours that carry meaning in the data.
| Role | Hex | Contrast on ink | Lightness |
|---|---|---|---|
| Orange · keyword | `#FF6B2C` *(unchanged)* | 6.8:1 | 0.70: also the default single accent |
| Blue · function | `#3082F6` *(was `#3D8BFF`)* | 5.2:1 | 0.62: darkest |
| Green · string | `#0DC992` *(was `#3DDC84`)* | 9.0:1 | 0.74 |
| Lilac · type | `#EEA4FF` *(was purple `#B07CFF`)* | 10.5:1 | 0.82: lightest |

- **How distinguishable they are:** the smallest difference between any two categories, under normal vision and all three simulations, is now **11** (it was **0**). That's on a scale where 10 or more counts as reliably different at a glance.
- **Order of use:** orange first, then blue, green, lilac. Anything beyond four categories goes grey ("other"). This also matches Tools' categories: shell orange, files green, web blue, browser lilac, plan and other grey.

**Heatmap: one sequential orange ramp**, with even lightness steps (OKLCH lightness 0.33 → 0.47 → 0.60 → 0.73). This replaces the opacity steps, which looked muddy against ink.
| Prompts in that hour | 0 | 1–3 | 4–8 | 9–15 | 16+ |
|---|---|---|---|---|---|
| Colour | `#191815` | `#59220C` | `#97390E` | `#D25116` | `#FF7C49` |

Every step stays at least 11 apart under red–green colour blindness, so the ramp reads for everyone.

**Special roles:** never used for data.
| Role | Hex | Contrast on ink | Rule |
|---|---|---|---|
| Warning / HEAD | `#FFD23F` | 13.4:1 | Only the ⚠ line and the HEAD tag |
| Magenta | `#FF3EC8` | 6.2:1 | Stickers only. It's 18.5 apart from lilac, so the two never read as the same colour |

### Type
**JetBrains Mono only.** It's self-hosted, and Bricolage Grotesque is dropped. Sticker lettering is pixel letters (section 8).

| Size | Use | Limit |
|---|---|---|
| 250 | Big stat | Numbers only, at most 6 characters ("12,345") |
| 132 | Big word | At most **10 characters per line, 2 lines** |
| 60 | Headline | At most **46 characters** (2 lines of 23) |
| 32 | Warning, comment | At most **43 characters** (one line). Was 36 px / 38 characters; the cuts that forced made the jokes flat, so the size came down instead of the wording. |
| 28 | Labels, gutter, status bar | The smallest size used anywhere |

*Limits are based on 842px of text width (1080 − 190 − 48), with JetBrains Mono at 0.6em per character.*

### The two reveal cards (10, 11)
- **Inverted:** a cream background with ink text and ink rules.
- **Darker accents on cream.** The bright accents fail contrast on cream (green is only 1.4:1). Each reveal colour is the *same hue*, darkened only until it reaches **4.5:1** on cream, so the reveal still looks like the same palette.

| On cream | Hex | Contrast on cream | Stands in for |
|---|---|---|---|
| Orange | `#B74000` | 4.5:1 | `#FF6B2C` |
| Blue | `#0362D3` | 4.6:1 | `#3082F6` |
| Green | `#047654` | 4.5:1 | `#0DC992` |
| Lilac | `#904BA0` | 4.6:1 | `#EEA4FF` |
| Warning / HEAD | `#7C6301` | 4.6:1 | `#FFD23F` |
| Magenta (stickers) | `#C10394` | 4.6:1 | `#FF3EC8` |
| Muted text | `#676359` | 4.8:1 | `#A39E92` |
| Inactive bars | `#C1BDB4` | decorative | `#383530` |

- **No categories on the reveal cards.** On cream, the darker accents get too close together for people with blue–yellow colour blindness. That's acceptable only because card 10 uses one accent plus grey, and on card 11 colour is code highlighting, not data. Keep it that way.
- **The hero sticker** is drawn at a 24px pixel unit, the one exception to the 12px rule.
- Everything else matches the frame, so the reveal looks like the same editor with the lights turned on.

### The landing page
It reuses the card system: ink background, JetBrains Mono, the palette and a 150px gutter rule down the left edge. Short text, then the demo, then the drop zone.

---

## 6. The 12 cards (builds to a reveal)

| # | File tab | Divider | Pattern (the data) | Stat / headline | Possible sticker |
|---|---|---|---|---|---|
| 01 | `README.md` | 55% | Code that "runs" the year | year · *your year in Claude Code, compiled* | — |
| 02 | `streaks.ts` | 55% | Month lines, a square per active day; longest streak and longest break highlighted | best streak · the longest break | streak flame |
| 03 | `weeks.ts` | 65% | Week lines, a pill per day sized by prompts | peak month | — |
| 04 | `when_you_worked.ts` | 65% | 24 hour lines | % of prompts in peak window | owl + time strip (after midnight) or coffee cup (early peak) |
| 05 | `prompts.ts` | 55% | 7×24 weekday × hour heatmap | total prompts · busiest weekday | — |
| 06 | `top_tools.sh` | 65% | Ranked tools by category; the top shell commands fold in here | tool calls · top tool | `>_` pill |
| 07 | `models.json` | 55% | Ranked models by reply | top model · total replies | loading ring |
| 08 | `on_repeat.mp3` | 55% | Ranked chats by turns; projects fold in here | longest chat · ⚠ long-chat habit | file-name stack |
| 09 | `git log` | 65% | Named chats as commits, colour = project | days from init to HEAD | — |
| 10 | `weight_class.txt` | 55% | **Reveal.** You vs heavy users, as bars | **weight class** · ⚠ | tier sticker (pacifier, …) |
| 11 | `you.d.ts` | 55% | **Reveal.** Persona written as a TypeScript type | **persona** | Esc · THX |
| 12 | `compiled.json` | 65% | All the headline stats as JSON | EOF · *that was your year* | — |

- **Peak and end:** cards 10 and 11 are the two reveals (inverted). Card 12 is the calm wrap-up, made to be screenshotted.
- **Cards 02 and 03 no longer repeat each other.** Streaks is about *rhythm* (runs and breaks). Weeks is about *volume* (how many prompts, when).

### Weight-class tiers (total tokens a year, every kind counted)
Three tiers (Suki, 10 Dec):

| Total tokens a year | Tier | Reference point |
|---|---|---|
| < 10B | **Baby Vibecoder** | Suki: 1.92B |
| 10B–100B | **Agent Handler** | The leaderboard's #1 month (5.6B) is about 67B a year |
| > 100B | **Agentic God** | A "Swarm Rider" passes 10B a month, so 120B+ a year |

*Fixed thresholds that ship with the plugin. Proposed from public leaderboard figures, then calibrated once by hand before launch.*

---|---|
| < 500M | Hello World |
| 0.5–3B | **Baby Vibecoder** |
| 3–15B | Pair Programmer |
| 15–75B | Tab Hoarder |
| > 75B | Agent Wrangler |

*Fixed thresholds that ship with the plugin. They're calibrated once, by hand, before launch, and never compared live against anyone else's data.*

---

## 7. Writing

There are three voices, each with one job:

| Voice | Where | Rules |
|---|---|---|
| **Headline** | Under the big stat | States the stat plainly and confidently. At most 46 characters. |
| **`⚠ warning`** | At most **2** cards (08 long chats, 10 weight class) | The only real jokes. Rarity keeps them funny. At most 41 characters after the ⚠. |
| **`// comment`** | Most cards | One dry aside. **Light touch:** a wry observation, not a roast. At most 40 characters after the `// ` (18 on card 04, which shares its line with code). Korean, Chinese, Japanese and emoji count as 1.7 each. **Never trim a joke to fit; shorten the setup or drop the comment.** |

- **Written by the person's own Claude** from their numbers, following these rules. The plugin ships the rules and around 20 example lines in your voice.
- **The plugin enforces the limits** (section 5) and has Claude rewrite any field that's too long.
- **Never mean about the person,** only gently about their habits. Never invent a number. Every joke has to point at a real stat.
- **Persona (card 11):** freeform: Claude names it from the person's rhythm (peak day, peak hour, longest chat, interrupts). There is no fixed list of types. It must fit the big-word limit: up to 3 lines of 10 characters ("Monday- / Morning / Shipper").
- **Persona blurb (card 11):** one personality-test-style line under "your coding personality.", written by Claude. At most 3 lines on the card (about 120 characters), shown in the muted colour. It must cite at least two real stats and end on a short punchline, e.g. "Peaks on Mondays, peaks at 11am. 22 interrupts, 5 pleases, 0 thank-yous. Ships anyway."

---

## 8. Stickers

*How they're drawn: [calibration/NOTES.md](calibration/NOTES.md) (rules G1–G9, measured from the reference sheets). Code: `js/stickers.js`. The pixel-art spec in `specs/sticker.md` is retired.*

- **What they're for:** mostly **punchlines**, plus a light sprinkle of decoration. A text sticker only shows when its stat earns it.
- **Size:** about 360px across on the 1080px card (by real outline, not bounding box). Spiky marks are sized by eye, a little smaller.
- **Landing:** each sticker has a hand-tuned spot. If the person's text would collide with it, the page moves it to the nearest clear spot (28px from any text or data, never across the divider). If there is none, the sticker is left off.
- **Text on stickers** comes from the data but is reduced to safe capitals, digits and `× . - ? # : ! > _`.

| Sticker | Card | Shown when |
|---|---|---|
| `COMPILED · year` ring | 01 | Always |
| `n-DAY STREAK` oval | 02 | Best streak of 5+ days |
| `WEEK AFTER WEEK` donut | 03 | Always |
| `LAST SEEN hh:mm` ring | 04 | Latest prompt between 00:00 and 04:59 |
| `MONDAYS ONLY` tag | 05 | The busiest weekday has 22%+ of prompts (names that day) |
| Tool strips | 06 | Always: `>_ BASH` + top two shell commands, or the top tool and its count |
| `STILL THINKING` ring | 07 | More than 5,000 replies |
| Chat strips (`TITLE`, `V2`, `V47-FINAL`, `Vn`) | 08 | The longest chat has 100+ turns |
| Sparkle | 09 | Always |
| Tier cut-out | 10 | `BABY VIBE CODER?` · `AGENT HANDLER` · `AGENTIC GOD MODE` |
| `ESC ×n` oval | 11 | 10+ interrupts |
| `THX ×n` oval | 11 | Always (×0 is the joke) |
| Flower + line burst | 12 | Always |

---

## 9. Interaction (the web page)

### States
```
landing ──"Make yours"──► empty ──drop/paste file──► checking ──ok──► story(1) ◄──► story(n)
   │                        ▲                           │                │
   └─ demo story (Suki's) ──┘        error (inline) ◄───┘                ├─"Save card"─► saving ─► story
                                                                          └─"Load another file"─► empty
```

### The demo
- **Your 12 cards are the demo,** clearly labelled **"Suki's year (sample)"** above the card, with a **Make yours** button next to it.
- The demo never mixes with a visitor's own cards. Loading a file replaces it completely.

### Navigation (tap-through, no autoplay)
- **Computer:** click the right ⅔ of the card for next, the left ⅓ for previous. ← and → do the same.
- **Phone (demo only):** swipe, or tap the same zones.
- **Progress:** 12 cream segments at the top show where you are, 10px tall.
- **First visit only:** a hint ("tap →") that fades after the first tap.
- **Load another file** sits under the card, next to Save card.

### Micro-interactions
- **Card entrance:** lines fade in from the left, one after another (30ms apart). Bars grow from the gutter (700ms, ease-out). Stickers pop in last (500ms, a slight overshoot).
  - Each plays once per card per visit.
  - With reduced motion turned on, everything appears instantly.
- **Save card:** a single quiet button under the card.
  - Pressing it shows "Saving…", then "Saved", then it returns to normal.
  - The PNG is the bare 1080×1920 card, with no page interface.
  - Files are named `compiled-2026-04-when_you_worked.png`.
  - **On phones** (the demo), the button opens the system share sheet instead of downloading.

### Loading and errors
- **Before saving any PNG,** wait for the fonts to finish loading. Otherwise images come out in fallback fonts.
- **Unreadable file:** an inline message says what failed ("Missing `hours`") and how to fix it ("Run `/compiled` again").
- **A missing field** hides that one card, not the whole story.
- **Old file version:** a one-line message asks the person to update the plugin.
- **Text over its limit** (from a hand-edited file): the page cuts it off with "…" rather than breaking the layout.

### Export
**Each card as a PNG** (1080×1920), or **Save all 12** as one zip (`compiled-2026.zip`, written in the browser, no library). **Share**: the system share sheet where the browser has one; otherwise **Copy image** plus links that open X, LinkedIn, Bluesky or Threads with the post text pre-filled ("My year in Claude Code, compiled. Make yours: sukipark.com/compiled"). Nothing is posted automatically.

---

## 10. Getting it out there

**The model: the tool runs on people's own computers, and every shared image points back to you.**

| Piece | What it does for traffic |
|---|---|
| **Signature on every card** | `compiled · sukipark.com/compiled` in the status bar, so every posted screenshot is a small ad, even from people who never visit the site. |
| **sukipark.com/compiled** | The home of the tool: a short explanation, the labelled demo, install steps, the privacy line and the drop zone. |
| **GitHub repo** | The plugin and the site code in one place. The README opens with a sample card and a link to sukipark.com/compiled. |
| **Plugin output** | When `/compiled` finishes, its last line points to sukipark.com/compiled. |
| **Page views (optional)** | Cookie-free counting only, to see whether the signature is working. |

- **The signature is on by default** and small: regular weight, in the status bar. It credits the tool rather than shouting. (The code is open, so it can't be truly locked, and the brief doesn't pretend otherwise.)
- **sukipark.com stays the destination.** Compiled links back to the main page, and the main page gets one new plain text link to Compiled.
- **Two looks side by side:** /compiled has the dark editor look, and the main page keeps its hand-coded, old-school style.
- **Deploying:** sukipark.com changes go live only on your explicit go-ahead, one deploy at a time.

---

## 11. `compiled.json` (schema v1)

There are two kinds of field. **`stats`** come only from the script; Claude never touches them. **`words`** are written only by Claude, from `stats`, within the length limits in section 5.

```jsonc
{
  "schema": "compiled/1",
  "year": 2026,
  "generatedAt": "2026-12-10T18:00:00+00:00",
  "timezone": "Europe/London",
  "name": "Suki",                               // optional; shown as "Suki's year"
  "range": { "from": "2026-04-19", "to": "2026-12-10" },

  "stats": {                                   // script only
    "activeDays": 75,
    "bestStreak": { "days": 6, "from": "2026-08-21", "to": "2026-08-26" },
    "longestBreak": { "days": 31, "from": "2026-05-19", "to": "2026-06-18" },
    "promptsPerDay": { "2026-08-31": 51 },     // every active day
    "hours": [45, 23, 12],                     // 24 numbers
    "weekHour": [[0, 0, 0]],                   // 7 rows × 24, Monday first
    "prompts": 765,
    "toolCalls": 6723,                         // all tool calls (the list below can be just the top ones)
    "replies": 5548,
    "tokens": { "input": 11549, "output": 4515461, "cacheWrite": 38449253, "cacheRead": 1878653008, "total": 1921629271 },
    "tools": [{ "name": "Bash", "count": 2163, "kind": "shell" }],   // kind: shell | files | web | browser | plan | other
    "shell": [{ "command": "git", "count": 384 }],
    "models": [{ "id": "claude-sonnet-5", "replies": 2955 }],
    "chats": [{ "title": "Pricing page redesign", "turns": 230, "project": "work", "created": "2026-09-02" }],
    "interrupts": 22,
    "please": 5,
    "thanks": 0,
    "fillers": { "total": 7, "words": { "uh": 6, "hmm": 1 } },   // "uh", "um", "er", "hmm" in your own words (not code, quotes or pasted keys)
    "latestNight": "03:36",
    "weightClass": "Baby Vibecoder",
    "stickers": ["owl", "time-strip", "bash", "loading-ring", "file-stack", "pacifier", "esc", "thx"]
  },

  "words": {                                   // Claude only
    "persona": ["Monday-", "Morning", "Shipper"], // ≤ 3 lines × 10 characters
    "personaBlurb": "Peaks on Mondays, peaks at 11am. 22 interrupts, 5 pleases, 0 thank-yous. Ships anyway.", // ≤ 120 characters
    "cards": {
      "01": { "headline": "…", "comment": "…" },
      "08": { "headline": "…", "warning": "…", "comment": "…" }
      // one entry per card; "warning" is allowed only on 08 and 10
    }
  }
}
```

- **The page checks `schema` first.** An unknown version shows the "update the plugin" message.
- **Every `stats` field is optional on the page side.** Missing data hides its card (section 9).
- **All totals are minimums** (section 3). The summary card says so once.

---

## 12. Still open
- **Tier thresholds:** check the proposed 10B / 100B cut-offs against a few real `compiled.json` files, then fix them in the plugin.
- **macOS paths:** check the log and session paths marked "verify" on a real Mac.
- **Character limits:** confirm 38, 46 and 10 with real text set in JetBrains Mono.
- **Privacy rules for the plugin (fixed):** `compile.mjs` imports only Node built-ins for files, paths, OS info and opening the browser (`fs`, `path`, `os`, `url`, `child_process`); it must never import or call anything that can reach the network (`http`, `https`, `net`, `dgram`, `fetch`). It reads only counts, dates, model names and chat titles/folders/turns, never prompt text. `/compiled` auto-approves no Bash, and shows the chat titles for renaming before writing the words.
- **Current build (11 Dec):** the page is data-driven. `index.html` is the shell (strict CSP: scripts only from the site, no outside requests); `js/app.js` builds the cards from any `compiled.json`; `js/page.js` runs the demo (`demo.json`, sample names), Make yours, file checks, tap-through and Save card (PNG via an SVG snapshot with the font embedded). Card 09's git log is built from `stats.chats` (dates, titles, projects); commit prefixes are guessed from the titles. The plugin is in `plugin/` (11 Dec): `compile.mjs` merges transcripts, `~/.claude/history.jsonl` and the desktop app's prompt log and session list, taking for each day whichever source saw most prompts; it reads only titles, dates, folders and turn counts from session files (never prompts, emails or system prompts). `--check` enforces the word limits. `--open` writes `compiled.html` (the page as one self-contained file, built by `tools/build-local.mjs` into `plugin/page/`, with the data inlined) and opens it in the browser, so the data never touches sukipark.com; that copy's CSP blocks every network request. macOS desktop-app paths are still unverified.
