# Sticker calibration notes

The method: recreate a reference sticker in SVG next to the original, then check it with an **overlay and a difference view** (black = identical). Every value is measured from the reference pixels, not estimated by eye. Rules are recorded as **ratios**, so they carry over to any size.

> Lesson from round one: the side-by-side view at the browser pane's scale looked "nearly identical" when the difference view showed every edge and every letter misaligned. **Only the difference view counts.**

## 1. "NOW OR NEVER" oval (ref-bright.png)

Files:
- [now-or-never.html](now-or-never.html): the reference, the recreation, the overlay and the difference view.
- [fit.json](fit.json): every measured value.
- `fit_*.py`: the fitting scripts.

### Status
| Part | Matched? | How we know |
|---|---|---|
| Oval shape, size, tilt | **Yes** | Least-squares fit to the edge pixels; median error **0.2 px** |
| Inner line | **Yes** | Measured at 36 points round the edge; the difference view shows almost nothing |
| Lettering position, size, angle, wave | **Within about 1 px** | Measured per letter. A final search improved the match by only 6%, so placement was already near its best. |
| Letter shapes | **No, on purpose** | The reference typeface isn't installed here, and the real stickers will use JetBrains Mono anyway, so we take its **proportions**, not its shapes |
| Paper texture and creases | **No, on purpose** | The stickers are flat |

### Rules
| Property | Measured | Rule |
|---|---|---|
| Shape | Ellipse 160 × 103, tilted −13.6° | **1.56 : 1**, width to height |
| Edge | No white die-cut; the colour sits straight on the background | Edge treatment is chosen per sticker (outer white die-cut **or** inner line) |
| **Inner line** | **6.0 px from the edge all the way round** (±0.5 px over 36 points) | **A true offset curve at a constant distance, about 5.8% of the sticker's height.** Never a scaled-down copy: scaling would put it 8 px in at the long ends and 5 px at the top and bottom. |
| Inner line weight and colour | About 0.7 px, `rgb(222,236,214)` | A hairline, under 1% of the height, near-white |
| Fill | Flat `rgb(63,180,101)` | Flat: no gradient, no shading |
| Lettering colour | About `rgb(210,218,200)` | Cream, never pure white |
| Lettering tilt | −20° for both lines (parallel) | **About 6–7° steeper than the shape.** Lettering and shape are rotated separately. |
| **Wavy line** | Each letter sits **±0.5 px** off a straight line, and its top and bottom move together | **Letters bob individually by about 4% of the capital height** in a gentle irregular rhythm. They're displaced, never stretched or skewed. Line 1 goes down, up, down, up; line 2 makes a small arch. |
| Capital height | 13.5 px | About **13%** of the sticker's height |
| Line width | "NOW OR" 83 px, "NEVER" 66 px | The longest line is about **52%** of the sticker's width |
| Line spacing | 18.4 px between baselines | About **1.36 × capital height**, which is tight |
| Line alignment | Line 2 starts 3.8 px *left* of line 1 | Left-aligned, with tiny optical offsets |

### Corrections to earlier claims
- **Inner line:** "92% of the oval" was wrong. It's a constant 6 px inset, and you spotted the problem before I did.
- **Lines fanning apart:** "the lines fan apart" was a measurement artefact. They're parallel. The waviness is per letter.
- **The "skew" fit** was the wave, misread by a model that only allowed straight lines.
- **Resolution limit:** the reference crop is only 175 px wide. The wave is near the smallest thing that can be measured at that size, so a higher-resolution reference would confirm the rhythm.

## 2. "PRODUCTIVE IS A MUST" ring badge

Files: [ring.html](ring.html), [ring_template.js](ring_template.js), [measure_ring.py](measure_ring.py), [ring_fit.json](ring_fit.json).

### Status
| Part | Matched? |
|---|---|
| Outer circle, inner disc, white border | **Yes.** Both are true circles; the fit is within 0.2 px. |
| Lettering position and spacing | **Yes.** Each letter sits at its measured angle, and the overlay shows single letters. |
| Letter shapes | No, on purpose (different typeface; we use JetBrains Mono) |
| Star | Close. Its position is right; its exact point shape is slightly off. That's a detail, not a rule. |

### Rules
| Property | Measured | Rule |
|---|---|---|
| **Outer white border** | 11.0 px on an 82 px radius | **13.4% of the sticker's radius,** a constant thickness |
| Border colour | `rgb(218,218,221)` | A slightly cool, slightly grey white, never pure `#FFF` |
| Disc colour | `rgb(191,204,38)` lime, flat | Flat |
| **Lettering on the ring** | Regular weight, near-black `rgb(42,42,10)` | **Regular, not bold.** Ring lettering stays light so it doesn't crowd the edge. |
| Letter orientation | Bottoms towards the centre, reading clockwise | Upright at the top of the ring |
| Baseline radius | 64% of the disc's radius | |
| Capital height | 16 px, about **22% of the disc's radius** | |
| Margin above letters | 9 px from letter tops to the disc edge, about **0.57× the capital height** | |
| **Letter spacing** | A constant **≈4° gap between letters** (about 0.23× the capital height at the baseline), whatever each letter's width | Space by the *gap*, not by fixed steps. Fixed steps let wide letters crowd and narrow ones float. |
| Word spacing | About 13°, **≈3× the letter gap** | |
| Coverage | Text runs **316°**, leaving a **44° gap** | Don't wrap the full circle: leave an opening |
| **Mark in the gap** | An 8-point star, centred in the gap, at the lettering's middle radius, about **1× the capital height** across | The opening is where the accent goes, and it closes the loop |

## 3. "GRAPHIC DESIGN IS MY PASSION?" cut-out

Files: [cut.html](cut.html), [cut_template.js](cut_template.js), [measure_cut.py](measure_cut.py), [cut_fit.json](cut_fit.json).

### Status
| Part | Matched? |
|---|---|
| Line positions, size, spacing, tilt | **Yes.** The overlay shows single letters, and the search improved the match by 38%, mostly by settling the border width. |
| White border | **Yes,** apart from softer inner corners (see the rule below) |
| Letter shapes | No, on purpose |

### Rules
| Property | Measured | Rule |
|---|---|---|
| **White border** | 9.4 px from the letters at every point (between 9.0 and 10.0); the fit gives 10 px | **A true offset of the letter shapes, ≈0.37× the capital height.** It follows every letter bump, not boxes around the lines. |
| Border corners | Convex corners round; **concave corners (the steps between lines) softened too** | After offsetting, soften the inner corners as well, by about half the offset, so the outline reads as one smooth blob |
| Paper colour | `rgb(221,220,223)` | The same cool grey-white as the ring badge |
| Ink | `rgb(28,28,30)` | Near-black, not pure black |
| Weight | Strokes 19% of the capital height | **Heavy.** Cut-outs are the loud family |
| **Line spacing** | Baselines 1.12× the capital height apart, a 3 px gap | **Extremely tight.** The lines nearly touch, so the block reads as one shape. |
| Alignment | Flush left; line widths 147, 122, 90 and 157 | A ragged right edge is fine. The border's steps make it a feature. |
| Tilt | About −0.1° to −1° | Cut-outs sit almost straight. The tilt comes from placing the whole sticker, not from tilting the lettering inside it. |

---

## What the three references share: rules for our own stickers

| Rule | Oval | Ring badge | Cut-out |
|---|---|---|---|
| Whites are **cool grey-whites or creams, never `#FFF`** | cream lettering | `rgb(218,218,221)` | `rgb(221,220,223)` |
| **Edges are constant-distance offsets,** never scaled copies | inner line 5.8% of height | border 13.4% of radius | border 0.37× the capital height |
| **Flat fills,** no shading | ✓ | ✓ | ✓ |
| Lettering size is tied to the sticker | capitals 13% of height | capitals 22% of disc radius | capitals = the sticker |
| Spacing is optically even | letters bob ±4% | constant letter **gap** | tight 1.12× line spacing |
| **One edge treatment per sticker** | inner line | outer border | outer border |
| Each family has a set weight | bold | **regular** | **heavy** |

## Test sheet: our stickers in JetBrains Mono ([test-sheet.html](test-sheet.html), served at http://localhost:4190/calibration/test-sheet.html)

| Sticker | Rule checks | What we learned |
|---|---|---|
| Oval "MONDAY MORNING" | Longest line 48% of the width ✓ | Mono fits the oval rule at about 7 characters per line. Ink on our brighter green reads better than cream would. **Tuned:** ExtraBold (800). |
| Ring "SHIP IT MONDAYS" (tuned; was "SHIPPED ON MONDAYS") | Letter gap 0.25 ✓ · caps 22% of the disc ✓ | **Mono forces a trade-off.** At equal gaps, wide mono letters must shrink. **Keep ring text to about 15 characters** so the caps can reach 22%. **Tuned:** weight 780, between Bold and ExtraBold (the variable font allows any weight). |
| Cut-out "BABY / VIBE / CODER?" | Border 0.37× the capital height ✓ | Works in ExtraBold (800). **Corner softening:** blur by 0.22× the border width, then a *steep ramp* (slope 10), never a hard on/off threshold. A hard threshold kills the anti-aliasing and gives jagged pixel steps. Too much blur (0.45×) melts the bumps over each letter into a wobbly blob. Mono letters are squarer than a grotesk, so the outline is naturally less bubbly than the reference. |

### Visual weight: match the ink, not just the numbers

*(Suki's note.)* Matching cap height, font weight and spacing ratios isn't enough. JetBrains Mono's letters are a little narrower and more open than the reference grotesk. So at the *same* size and weight they put less ink down, and the sticker reads as more "paper" than "lettering". That balance between the dark lettering and the light ground (designers call it **typographic colour**) is what separates a designed sticker from "text slapped on a circle". It comes from many small things together: kerning, weight, size, letter gaps and border width.

**Measured as ink coverage** (the share of an area covered by lettering, counting anti-aliased edge pixels partly):

| Sticker | Reference | Ours (test sheet) | Verdict |
|---|---|---|---|
| Cut-out: ink ÷ text block | **38.6%** | 34.7% | ~10% too light |
| Cut-out: ink ÷ whole sticker | **34.7%** | 32.3% | ~7% too light |
| Ring: ink ÷ lettering band | **24.4%** | 21.2% | ~13% too light |
| Ring: ink ÷ whole disc | **8.3%** *(corrected: the raw 10.1% also counted the star and paper creases)* | 5.9% | **~30% too light**: the lettering band is too narrow for the disc, and the letters too thin |
| Oval: ink ÷ shape | **7.4%** | 6.5% | ~12% too light |

**Rule: every sticker family has an ink-coverage target, and a sticker should land within about ±10% of it.** The targets are the reference values above. Check it with the same measurement, never by eye. Our eyes adjust to whatever is in front of them.

**How to add ink, best first** (each move keeps the other calibrated rules intact):
1. **Weight first.** Medium → SemiBold on ring lettering, Bold → ExtraBold on ovals. It thickens strokes without changing spacing or size.
2. **Then tracking.** Tighten letter spacing slightly (cut-outs: −0.02 → −0.04 em), so the black packs closer.
3. **Then size.** Raise the capital height towards the top of its rule (ring: from 19% towards the 22% target of the disc radius), so the lettering band takes more of the disc.
4. **Then the paper.** On cut-outs, a slightly thinner border (0.37 → 0.34× the capital height) means less white around the same black.

Never fix visual weight by changing colour (greying the ground or darkening the ink beyond the palette). That changes the palette, not the balance.

### After tuning (same measurement, ±10% tolerance)

| Sticker | Lever used, in the rule's order | Ink | Target | Result |
|---|---|---|---|---|
| Oval | Weight: Bold → **ExtraBold** (that alone was enough; a bigger size overshot to +11%) | 7.6% | 7.4% | **+2% ✓** |
| Ring | Weight: Medium → **780**. Size: **15 characters**, so caps reach 22% of the disc. | band 24.5% · disc 8.2% | 24.4% · 8.3% | **0% ✓ · −2% ✓** |
| Cut-out | Letter spacing: −0.02 → **−0.04 em** (already at max weight); border unchanged | 36.7% | 38.6% | **−5% ✓** |

**The general lesson: JetBrains Mono needs about one weight step heavier than the grotesk reference** to put down the same ink. Bold ovals become ExtraBold, and regular ring text becomes about 780. Cut-outs are already at the font's maximum weight, so tighter letter spacing does the rest.

**Two bugs found while tuning, both fixed:**
- **Border spacing mismatch:** the cut-out's letter spacing was applied to the black letters but not to the white border underneath, so the border never exactly hugged the letters.
- **Stale script:** the local server let the browser cache the drawing script, so new settings didn't show up. The test sheet now always loads fresh copies.


**Font note:** the browser pane has no internet, so every earlier preview used a fallback font. JetBrains Mono must be **self-hosted** (`fonts/JetBrainsMono-VariableFont_wght.ttf`); the cards need it too.

**Still uncalibrated:** pills, bars and tags (the "DEAR SATAN" tag, the "DESIGN FOR STOLEN" block), and the marks (sparkle, burst, flower). You chose both families, but the test sheet doesn't cover them yet.

## Gloss: suggesting a glossy, slightly bent sticker

The shine on the reference oval and ring isn't a printed gradient. It's light falling on real stickers that are slightly bent. Measured on the ring (brightness across the disc in tenths, perpendicular to the light, as % change from the median):

| | across the sticker → |
|---|---|
| Reference | −2 0 0 −2 −6 **−8** −6 +1 +2 +1 0 … |
| Ours | 0 0 0 −2 −5 **−8** −5 −2 0 +3 +2 +1 0 … |

The oval reference is almost perfectly even (±0.6%) apart from one dark crease, so its "gloss" is the same effect, just weaker.

### Rule
- **One soft shadow band (about −8% brightness) followed by a faint sheen (about +2–3%)**, running across the sticker perpendicular to the light. Everything outside the band is untouched. Built as a gradient overlay clipped to the sticker's outer shape (`gloss()` in [test_sheet.js](test_sheet.js)).
- **One light direction for the whole sheet: 70°** (light from the upper left, the band runs from about 9 o'clock to 2 o'clock). A sheet lit from two directions looks fake.
- **Move the band slightly on each sticker** (`shift` 0 to 0.15) and soften it on small or busy stickers (`strength` 0.8), so the sheet doesn't look stamped out.
- **It stays subtle.** If you can *see* a gradient rather than *sense* shine, it's too strong. The first try used a +8% sheen and looked like a plastic button; the reference's sheen is +2%.
- **Measure ink coverage without the gloss layer.** The shadow band darkens the ground and gets partly counted as ink: the ring read +12% with gloss against −2% without. Gloss isn't lettering.
- **Applies to:** ovals and rings, and any coloured sticker. Not applied to the cut-out for now (not requested). Its paper-white ground would need a weaker version.

## Sticker sheet v1 ([sheet.html](sheet.html), http://localhost:4190/calibration/sheet.html)

All 15 library stickers, built only from the calibrated families. Each family settles its own lever automatically towards its ink target (oval → letter size within the width and height limits, ring → weight 700–800, cut-out → letter spacing). Ink is measured without gloss. **13 of 15 are on target.**

What v1 taught us:
- **Short words need bigger letters.** "THX ×0" and "ESC ×22" reach the oval's ink target only with capitals at about 21–23% of its height, against 13% for a phrase like "NOW OR NEVER". The 13% rule is for full phrases. The real rule is the ink target.
- **Ink is now measured on each oval's own colour.** It used to assume green, which counted part of the darker magenta background as ink.
- **Cut-outs are measured as ink ÷ whole sticker** (target 34.7%), not ink ÷ text box. Uneven line lengths made the box measure unfair.
- **Underscores vanish in cut-outs.** `_` sits below the baseline, and at 1.12× line spacing it merges into the tops of the letters in the next line (`>_` → `>`, `V2_FINAL` → `V2 FINAL`). Avoid `_` except on a last line, or use `-` instead.
- **A 2-character line can't carry its share of ink.** "bash" (−16%) and "long-chat" (−11%) miss even at the tightest spacing, because the short line leaves a patch of bare paper. Fix the wording or layout: put `>_ BASH` on one line, and use lines of similar length.

## General rules (shape-independent), distilled from the three calibrations

| # | Rule | Evidence |
|---|---|---|
| **G1** | **One die-cut width per sheet**, about 10 px at reference scale, whatever the sticker's size | Ring 11.0 px, cut-out 9.4 px |
| **G2** | Every edge, inner line, hole ring and border is a **constant-distance offset**, never a scaled copy | Oval inner line 6.0 ± 0.5 px; cut-out border 9–10 px everywhere |
| **G3** | **One edge treatment per sticker:** an outer die-cut *or* an inner line *or* none (the colour is the edge) | Oval has an inner line, ring and cut-out have a die-cut, strips have none |
| **G4** | **Flat fills plus one shared gloss** (a −8% band and a +2–3% sheen, light at 70° for the whole sheet) | Gloss measurement |
| **G5** | Lettering is cream or near-black, **never #FFF or #000**; paper is a cool grey-white | All three references |
| **G6** | **Lettering either hugs an edge (0.57× the capital height) or floats (about 2× the capital height or more), never in between** | Ring 0.57; oval 2.18 |
| **G7** | **Tight stacking:** blocks 1.12× the capital height apart, floating phrases 1.36× | Cut-out; oval |
| **G8** | **Even spacing:** equal gaps along a path; letters in floating text bob ±4% of the capital height | Ring; oval |
| **G9** | **JetBrains Mono needs one weight step heavier than the references.** Ink coverage is the final judge, measured without gloss. | Visual-weight tuning |

## Extrapolated styles v1 ([styles.html](styles.html), http://localhost:4190/calibration/styles.html), not yet calibrated

| Style | Built from | Matching reference to calibrate against | First impression |
|---|---|---|---|
| **A · Pill / bar** | G6 hug (height = cap + 2 × 0.57 cap), G2, G8, G4 | INHALE PEACE bar (ref 3) | Clean, but **thin and small** next to the others. Hugging both edges at this letter size makes a slim bar, so check the hug distance against the reference. |
| **B · Tag** | G7 block, G6 margins, G2 hole ring, G1 die-cut | DEAR SATAN tag (ref 1) | Works. The hole's constant-offset ring reads as a real punch. |
| **C · Donut** | Ring band + G6 room on both sides, G8, G9 | White ring (ref 3) | Strong straight away |
| **D · Strip stack** | G7 (bars touch), G6 hug, offsets on the mono character grid, G3 none | FINAL_V9 strips (ref 6), NEON WAVE (ref 3) | Strong straight away. It's the cut-out stacking rule in colour. |
| **E · Label block** | G7, inner line G2, two marks, lettering 6.5° off the shape | DESIGN FOR STOLEN (ref 1) | **The 6.5° offset looks like a mistake in a rectangle.** Straight parallel edges reveal it. That oval rule probably **doesn't transfer** to straight-edged shapes. Keep lettering aligned with rectangles. |
| **F · Colour cut-out** | The calibrated cut-out with a palette die-cut instead of paper | Colour die-cuts on ref 1 | Works. Check the notch where a word space breaks the outline. |

None of these have ink targets yet. Each needs one calibration pass against its matching reference, as with the oval, ring and cut-out.

## Decorative marks (calibrated)

Each mark was fitted by drawing it from parameters, trying every plausible point, petal or ray count, and letting the overlay search pick the best match against the reference pixels. Pages: [star.html](star.html), [sparkle.html](sparkle.html), [flower.html](flower.html), [burst.html](burst.html). Templates: `*_t.js`.

| Mark | Count | Proportions (as ratios of the mark's radius R) | Edge | How sure |
|---|---|---|---|---|
| **Starburst** (pink, ref 1) | **10 points** (11–13 fit clearly worse) | Inner points at **0.47 R**; sharp tips | White die-cut **8.0 px ≈ 0.22 R**, round corners | Overlay single, difference shows hairlines only |
| **Sparkle** (green, ref 1) | 4 tips on the axes | **1.38× taller than wide**; sides = superellipse with exponent **0.60** (pinched, a little fuller than the classic 0.67) | White die-cut **6.9 px ≈ 0.135 × the long radius** | Matched from the measurement; the search improved it only 4.5% |
| **Flower** (ref 1) | **16 petals** (15/17/18/14 fit far worse) | Petals are capsules with round tips, **0.23 R** wide; orange centre disc **0.18 R**; a thin orange line (**0.05 R**) down each petal to **0.87 R** | None. White petals with a faint grey keyline. | Overlay petal for petal |
| **Line burst** (white, ref 3) | **16 rays** | Ray width **0.054 R**, round ends; solid centre disc **0.29 R** covering where the rays start | None | Overlay single rays; only the reference's blur remains |

**Patterns across the marks:**
- **16-fold symmetry is the house number** for radial marks (flower, burst). The starburst is 10. Keep these counts. Counts that are "almost right" (15, 17) were measurably worse, and wrong counts are what made my first sketch feel off.
- **Thin lines are about 5% of the radius** (flower lines 0.05 R, burst rays 0.054 R), always with **round ends**.
- **Solid centres** sit at roughly **0.2–0.3 R** and cover where the rays begin, so the rays never meet in a messy point.
- **Die-cut width correction to G1:** with the marks included, borders run from **7 to 11 px**, growing gently with sticker size: sparkle 6.9, starburst 8.0, cut-out 9.4, ring 11.0. So G1 becomes *"one border family per sheet, 7–11 px at reference scale, slightly thinner on small marks"*, not one fixed number.
- **Colours** follow G5: paper `rgb(215–221, …)`, pink `rgb(195,51,85)`, green `rgb(63,177,100)`, orange `rgb(191,119,71)` to `rgb(214,128,60)`. On our sheet, use the palette equivalents.
- **Not calibrated:** the palm tree. It's an illustration, not a geometric mark, so it's outside this rule system.
