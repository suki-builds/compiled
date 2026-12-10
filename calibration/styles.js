// Kept (Suki, 10 Dec): tag, donut, strips. Binned: pill, label block, colour cut-out.
// New sticker styles extrapolated from the calibrated rules (NOTES.md). Nothing here is calibrated against a
// reference yet; every geometric choice cites the general rule it comes from (G1..G9 in NOTES.md).
//  G1 one die-cut width per sheet (~10 px at reference scale)   G2 edges are constant-distance offsets
//  G3 one edge treatment per sticker (outer die-cut OR inner line)   G4 flat fill + one shared gloss
//  G5 ink, never #FFF / never #000                              G6 text hugs an edge (0.57 cap) or floats (>= 2 cap)
//  G7 tight stacking: lines 1.12 cap apart (blocks), 1.36 cap (floating phrases)
//  G8 even spacing: equal gaps on paths, letters bob +-4% cap in floating text
//  G9 JetBrains Mono one weight step heavier than the grotesk references; ink coverage is the final judge
const DIECUT = 10;                 // G1
const BG = '#141414';
const bob = (k, i, cap) => [-1, .8, -.4, .9, -.7, .5, -.2, .6, -.9, .3][(k + i * 3) % 10] * 0.04 * cap;   // G8
function bobbed(line, i, cap) {    // per-letter dy so letters sit on a gently wavy line
  return [...line].map((ch, k) => `<tspan dy="${r2(bob(k, i, cap) - (k ? bob(k - 1, i, cap) : 0))}">${ch === ' ' ? '&#160;' : ch}</tspan>`).join('');
}
const rr = (w, h, r) => `<rect x="${r2(-w / 2)}" y="${r2(-h / 2)}" width="${r2(w)}" height="${r2(h)}" rx="${r2(r)}"/>`;

/* B. TAG - luggage tag with a punched hole (DEAR SATAN / PUT YOUR PHONE AWAY, ref 1). Stacked block lettering
   (G7: 1.12 cap) hugging the right/top margins at 0.57 cap (G6); the hole sits in the left margin, its own keyline
   ring is a constant offset (G2). Edge: outer die-cut (G1). */
function tag({ x, y, fill, lines, cap = 24, tilt = 6, ink = INK, dot = null, shift = 0 }) {
  const size = cap / CAP, lead = 1.12 * cap, m = 0.57 * cap;
  const tw = Math.max(...lines.map(l => [...l].length)) * ADV * size * 0.96, th = (lines.length - 1) * lead + cap;
  const hole = cap * 0.55, left = m + hole * 2 + m * 1.2, w = left + tw + m * 1.6, h = th + 2 * m * 1.4, R = Math.min(h, w) * 0.16;
  const x0 = -w / 2 + left, y0 = -h / 2 + m * 1.4 + cap, hx = -w / 2 + m + hole;
  return `<g transform="translate(${x},${y}) rotate(${tilt})">
    <g fill="${PAPER}" stroke="${PAPER}" stroke-width="${2 * DIECUT}" stroke-linejoin="round">${rr(w, h, R)}</g>
    <g fill="${fill}">${rr(w, h, R)}</g>
    <circle cx="${r2(hx)}" cy="0" r="${r2(hole / 2 + 1.6)}" fill="${CREAMLINE}"/><circle cx="${r2(hx)}" cy="0" r="${r2(hole / 2)}" fill="${BG}"/>
    ${dot ? `<circle cx="${r2(hx)}" cy="${r2(h / 2 - m * 1.2)}" r="${r2(cap * 0.32)}" fill="${dot}"/>` : ''}
    <g font-family="JBM" font-weight="800" font-size="${r2(size)}" letter-spacing="-0.04em" fill="${ink}">${lines.map((l, i) => `<text x="${r2(x0)}" y="${r2(y0 + i * lead)}">${l}</text>`).join('')}</g></g>`
    + gloss(`<g transform="translate(${x},${y}) rotate(${tilt})">${rr(w, h, R)}</g>`, x, y, Math.max(w, h) / 2, { shift, strength: 0.8 });
}

/* C. DONUT - lettering round a ring with an open centre (the white ring, ref 3). Derived from the ring badge: the
   band is exactly the lettering band plus 0.57 cap of room on both sides (G6), equal gaps (G8), weight from G9.
   The ring is cut out, so the centre shows the sheet. Edge: outer die-cut only (G3). */
function donut({ x, y, R = 84, fill, text, cap = 15, weight = 780, rot = -30, shift = 0 }) {
  const band = cap * (1 + 2 * 0.57), r0 = R - band, base = r0 + 0.57 * cap, size = cap / CAP;
  const chars = [...text], pitch = 360 / chars.length;
  const letters = chars.map((ch, i) => `<text transform="rotate(${r2(i * pitch + 90)}) translate(0,${r2(-base)})">${ch === ' ' ? '' : ch}</text>`).join('');
  const ringPath = `M ${R} 0 A ${R} ${R} 0 1 1 ${-R} 0 A ${R} ${R} 0 1 1 ${R} 0 Z M ${r0} 0 A ${r0} ${r0} 0 1 0 ${-r0} 0 A ${r0} ${r0} 0 1 0 ${r0} 0 Z`;
  return `<g transform="translate(${x},${y}) rotate(${rot})">
    <path d="${ringPath}" fill="${PAPER}" fill-rule="evenodd" stroke="${PAPER}" stroke-width="${2 * DIECUT}" stroke-linejoin="round"/>
    <path d="${ringPath}" fill="${fill}" fill-rule="evenodd"/>
    <g font-family="JBM" font-weight="${weight}" font-size="${r2(size)}" fill="${INK}" text-anchor="middle">${letters}</g></g>`
    + gloss(`<path transform="translate(${x},${y})" d="${ringPath}" fill-rule="evenodd"/>`, x, y, R, { shift });
}

/* D. STRIP STACK - each line on its own offset bar (FINAL_V9, ref 6; NEON WAVE, ref 3). Bars are the cut-out's
   tight stacking applied to colour blocks: they touch (G7), each bar hugs its text at 0.57 cap (G6), offsets are
   multiples of one character width so the stair-step stays on the mono grid. No die-cut (G3: the bars ARE the edge). */
function strips({ x, y, fill, lines, offsets, cap = 20, tilt = -6, ink = INK }) {
  const size = cap / CAP, ch = ADV * size * 0.97, m = 0.57 * cap, bh = cap + 2 * m * 0.8;
  const H = lines.length * bh, wmax = Math.max(...lines.map((l, i) => offsets[i] * ch + [...l].length * ch + 2 * m));
  const bars = lines.map((l, i) => { const bx = -wmax / 2 + offsets[i] * ch, by = -H / 2 + i * bh, bw = [...l].length * ch + 2 * m;
    return `<rect x="${r2(bx)}" y="${r2(by)}" width="${r2(bw)}" height="${r2(bh)}" fill="${fill}"/>
      <text x="${r2(bx + m)}" y="${r2(by + bh / 2 + cap / 2)}" fill="${ink}">${l}</text>`; }).join('');
  return `<g transform="translate(${x},${y}) rotate(${tilt})" font-family="JBM" font-weight="700" font-size="${r2(size)}" letter-spacing="-0.03em">${bars}</g>`;
}

const STYLES = [
  { id: 'B · tag', rules: 'G7 stack · G6 hug · G2 hole ring · G1 die-cut', ref: 'DEAR SATAN tag (ref 1)', svg: () => tag({ x: 150, y: 150, fill: PAL.green, lines: ['PLEASE', 'DO NOT', 'COMPILE'], cap: 20, dot: PAL.magenta }) },
  { id: 'B · tag', rules: 'same, lilac', ref: '', svg: () => tag({ x: 150, y: 150, fill: PAL.lilac, lines: ['ONE MORE', 'PROMPT'], cap: 22, tilt: -8, shift: 0.1 }) },
  { id: 'C · donut', rules: 'ring band + G6 room · G8 gaps · G9 weight', ref: 'white ring (ref 3)', svg: () => donut({ x: 150, y: 150, fill: PAL.orange, text: 'LOOP · LOOP · LOOP · LOOP · ' }) },
  { id: 'C · donut', rules: 'same, blue', ref: '', svg: () => donut({ x: 150, y: 150, fill: PAL.blue, text: 'RETRY · RETRY · RETRY · ', rot: 20, shift: 0.1 }) },
  { id: 'D · strips', rules: 'G7 touch · G6 hug · mono-grid offsets', ref: 'FINAL_V9 strips (ref 6), NEON WAVE', svg: () => strips({ x: 150, y: 150, fill: PAL.green, lines: ['CAREERS', 'PAGE-V2', 'PAGE-V47', 'PAGE-V230'], offsets: [0, 3, 1, 4] }) },
  { id: 'D · strips', rules: 'same, repeated word', ref: '', svg: () => strips({ x: 150, y: 150, fill: PAL.lilac, lines: ['MONDAY', 'MONDAY', 'MONDAY', 'MONDAY'], offsets: [0, 1, 2, 3], tilt: 8 }) },
];
