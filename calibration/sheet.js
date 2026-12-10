// Full sticker sheet: every sticker in the library, drawn only from the calibrated families in test_sheet.js.
// Wording uses Suki's real numbers where the sticker has one. Each sticker renders in its own 300 x 300 cell.
// Each family has ONE tuning lever (from the visual-weight rule), settled automatically towards its ink target:
//   oval -> letter size (within width/height limits), ring -> weight 700-800, cut-out -> letter spacing.
const CELL = 300, C0 = CELL / 2, OVAL_W = 168, RING_R = 86;

const STICKERS = [
  { id: 'compiled',   card: '01 · 12', when: 'always (signature)',              fam: 'ring', fill: PAL.lilac,   text: 'COMPILED · 2026', mark: PAL.orange, shift: 0.05 },
  { id: 'streak',     card: '02',      when: 'best streak ≥ 5 days',            fam: 'oval', fill: PAL.green,   lines: ['6-DAY', 'STREAK'], tilt: -9, shift: 0.12 },
  { id: 'late-night', card: '04',      when: 'any prompt 00:00–04:00',          fam: 'ring', fill: PAL.blue,    text: 'LAST SEEN 03:36', mark: PAL.yellow, shift: 0.0 },
  { id: 'early-bird', card: '04',      when: 'peak before 10:00 (not late-night)', fam: 'oval', fill: PAL.yellow, lines: ['BEFORE', '10 AM'], tilt: 8, shift: 0.08 },
  { id: 'bash',       card: '06',      when: 'top tool is Bash',                fam: 'cut',  cap: 30, lines: ['>_', 'BASH'], tilt: -5 },
  { id: 'thinking',   card: '07',      when: 'more than 5,000 replies',         fam: 'ring', fill: PAL.magenta, text: 'STILL THINKING', mark: PAL.yellow, shift: 0.14 },
  { id: 'long-chat',  card: '08',      when: 'longest chat ≥ 100 turns',        fam: 'cut',  cap: 24, lines: ['V1', 'V2_FINAL', 'V230'], tilt: 3 },
  { id: 'tier-baby',  card: '10',      when: '< 10B tokens a year (Suki: 1.92B)',            fam: 'cut',  cap: 26, lines: ['BABY', 'VIBE', 'CODER?'], tilt: 4 },
  { id: 'tier-handler', card: '10',      when: '10–100B tokens a year',           fam: 'cut',  cap: 26, lines: ['AGENT', 'HANDLER'], tilt: -3 },
  { id: 'tier-god',     card: '10',      when: '> 100B tokens a year',            fam: 'cut',  cap: 28, lines: ['AGENTIC', 'GOD'], tilt: 3 },
  { id: 'esc',        card: '11',      when: '≥ 10 interrupts',                 fam: 'oval', fill: PAL.orange,  lines: ['ESC', '×22'], tilt: -12, shift: 0.1 },
  { id: 'thx',        card: '11',      when: 'thank-yous = 0',                  fam: 'oval', fill: PAL.lilac,   lines: ['THX', '×0'], tilt: 10, shift: 0.16 },
  { id: 'thx-heart',  card: '11',      when: 'thank-yous > 0 (variant)',        fam: 'oval', fill: PAL.magenta, lines: ['THX', '×5'], tilt: -6, shift: 0.04 },
  // decorative marks (calibrated; no lettering, so no ink target)
  { id: 'mark-starburst',      card: 'any', when: 'decoration / accent', fam: 'mark', svg: () => starburst({ x: C0, y: C0, R: 46, fill: PAL.magenta, rot: 8, gloss: { shift: 0.08 } }) },
  { id: 'mark-starburst-alt',  card: 'any', when: 'colour variant',      fam: 'mark', svg: () => starburst({ x: C0, y: C0, R: 40, fill: PAL.yellow, rot: -4, gloss: { shift: 0.14 } }) },
  { id: 'mark-sparkle',        card: 'any', when: 'decoration / accent', fam: 'mark', svg: () => sparkle({ x: C0, y: C0, b: 62, fill: PAL.green, rot: 6, gloss: { shift: 0.1 } }) },
  { id: 'mark-sparkle-alt',    card: 'any', when: 'colour variant',      fam: 'mark', svg: () => sparkle({ x: C0, y: C0, b: 50, fill: PAL.lilac, rot: -12, gloss: { shift: 0.04 } }) },
  { id: 'mark-flower',         card: 'any', when: 'decoration / accent', fam: 'mark', svg: () => flower({ x: C0, y: C0, R: 62, accent: PAL.orange, rot: 4 }) },
  { id: 'mark-line-burst',     card: 'any', when: 'decoration / accent', fam: 'mark', svg: () => lineBurst({ x: C0, y: C0, R: 52, rot: 3 }) },
];

function draw(s, v, withGloss) {
  if (s.fam === 'mark') return { svg: s.svg(), check: {} };
  if (s.fam === 'ring') return ring({ x: C0, y: C0, r: RING_R, fill: s.fill, text: s.text, mark: s.mark, weight: v, glossOpts: withGloss && { shift: s.shift } });
  if (s.fam === 'oval') return oval({ x: C0, y: C0, w: OVAL_W, fill: s.fill, lines: s.lines, tilt: s.tilt, weight: 800, capRatio: v, glossOpts: withGloss && { shift: s.shift, strength: 0.8 } });
  const size = s.cap / CAP, lead = 1.12 * s.cap;                       // cut-out, centred in the cell
  const w = Math.max(...s.lines.map(l => [...l].length)) * (ADV + v) * size, h = (s.lines.length - 1) * lead + s.cap;
  return cutout({ x: C0 - w / 2, y: C0 - h / 2 + s.cap, cap: s.cap, lines: s.lines, tilt: s.tilt, id: 'cut-' + s.id, track: v });
}
const START = { ring: 780, oval: 0.13, cut: -0.04 };
const TARGET = s => s.fam === 'oval' ? INK_TARGETS.oval : s.fam === 'cut' ? INK_TARGETS.cutSticker : INK_TARGETS.ringDisc;

async function measure(s, v) {
  const p = draw(s, v, false);                                        // never measure with gloss on
  if (s.fam === 'oval') return { ink: await inkOval(p.svg, CELL, CELL, s.fill), p };
  if (s.fam === 'cut') return { ink: await inkCut(p.svg, CELL, CELL, true), p };
  const r = await inkRing(p.svg, C0, C0, RING_R * (1 - 0.134), s.fill, CELL, CELL); return { ink: r.disc, band: r.band, p };
}
function ovalFits(s, v) {                                             // geometry limits for oval lettering
  const h = OVAL_W / 1.56, cap = v * h, size = cap / CAP;
  const longest = Math.max(...s.lines.map(l => [...l].length)) * ADV * size, block = (s.lines.length - 1) * 1.36 * cap + cap;
  return longest <= 0.52 * OVAL_W && block <= 0.62 * h;
}
async function tune(s) {
  if (s.fam === 'mark') { s.v = '-'; return 'calibrated mark, no lettering'; }
  let lo = START[s.fam], hi;                                          // lo = calibrated default; hi = the 'more ink' end
  if (s.fam === 'ring') hi = 800;
  if (s.fam === 'cut') hi = -0.08;
  if (s.fam === 'oval') { hi = lo; while (ovalFits(s, +(hi + 0.005).toFixed(3))) hi = +(hi + 0.005).toFixed(3); }
  const T = TARGET(s), at = async v => (await measure(s, v)).ink;
  const a = await at(lo);
  if (a >= T * 0.9 && a <= T * 1.1) { s.v = lo; return 'default already on target'; }
  if (a > T) {                                                        // too heavy: go the other way (lighter end)
    const light = { ring: 650, oval: 0.10, cut: 0.0 }[s.fam]; hi = lo; lo = light;
    for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (await at(m) > T) hi = m; else lo = m; }
    s.v = +((lo + hi) / 2).toFixed(4); return 'lightened';
  }
  if (await at(hi) < T) { s.v = hi; return 'at the limit of its lever'; }
  for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (await at(m) < T) lo = m; else hi = m; }
  s.v = +((lo + hi) / 2).toFixed(4); return 'tuned';
}
async function checkOne(s) {
  if (s.fam === 'mark') return { rules: {}, ink: 'no ink target (no lettering)' };
  const m = await measure(s, s.v), out = { rules: m.p.check };
  out.ink = s.fam === 'ring' ? 'band ' + verdict(m.band, INK_TARGETS.ringBand) + ' · disc ' + verdict(m.ink, INK_TARGETS.ringDisc)
                             : verdict(m.ink, TARGET(s));
  return out;
}
