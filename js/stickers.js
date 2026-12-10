// Compiled sticker library: calibrated families (oval, ring, cut-out), kept extrapolated styles (tag, donut, strips)
// and decorative marks. Built from calibration/NOTES.md. Generated from calibration/*.js - edit those, then rebuild.
// Test sheet: one sticker per calibrated family, built only from the rules in NOTES.md.
// Sizes are at the reference sheet's pixel scale (reference oval ~160 x 103, ring radius ~82, cut-out caps ~26 px).
const INK = '#0E0E0E', PAPER = 'rgb(221,220,223)', CREAMLINE = 'rgb(236,232,220)';
const PAL = { orange: '#FF6B2C', green: '#0DC992', lilac: '#EEA4FF', magenta: '#FF3EC8', yellow: '#FFD23F', blue: '#3082F6' };
const CAP = 0.73;          // JetBrains Mono cap height / em
const ADV = 0.6;           // JetBrains Mono advance / em
const r2 = v => +v.toFixed(2);


/* ---------- gloss: light falling on a slightly bent sticker (measured on the ring reference) ----------
   One light direction for the whole sheet. Across that direction: a soft shadow band (about -8% brightness)
   followed by a faint sheen (about +2..3%). Everything else untouched. `shift` moves the band per sticker
   so the sheet doesn't look stamped; `strength` scales it. Clipped to the sticker's outer shape. */
const LIGHT_DEG = 70;                       // measured on the ring reference (0 = right, 90 = down)
let _gid = 0;
function gloss(clipSvg, cx, cy, R, { shift = 0, strength = 1 } = {}) {
  const id = 'gl' + (_gid++), t = LIGHT_DEG * Math.PI / 180;
  const x1 = cx - R * Math.cos(t), y1 = cy - R * Math.sin(t), x2 = cx + R * Math.cos(t), y2 = cy + R * Math.sin(t);
  const o = s => ((s + shift + 1) / 2).toFixed(3);          // s in -1..1 across the sticker
  const stops = [[-1, '#000', 0], [-0.72, '#000', 0], [-0.47, '#000', 0.085 * strength], [-0.27, '#000', 0],
                 [-0.17, '#fff', 0.025 * strength], [0.12, '#fff', 0], [1, '#fff', 0]]
    .map(([sv, c, a]) => `<stop offset="${o(sv)}" stop-color="${c}" stop-opacity="${a.toFixed(3)}"/>`).join('');
  return `<defs><linearGradient id="${id}g" gradientUnits="userSpaceOnUse" x1="${r2(x1)}" y1="${r2(y1)}" x2="${r2(x2)}" y2="${r2(y2)}">${stops}</linearGradient>
    <clipPath id="${id}c">${clipSvg}</clipPath></defs>
    <rect x="${r2(cx - R)}" y="${r2(cy - R)}" width="${r2(2 * R)}" height="${r2(2 * R)}" fill="url(#${id}g)" clip-path="url(#${id}c)" pointer-events="none"/>`;
}
/* ---------- family 1: oval with inner line (rules: inset 5.8% of height as a true offset, text 6-7deg steeper,
   caps 13% of height, longest line <= 52% of width, leading 1.36 x cap, letters bob +-4% cap, bold) ---------- */
function oval({ x, y, w, fill, lines, tilt, weight = 700, capRatio = 0.13, track = 0, glossOpts = null }) {
  const rx = w / 2, ry = w / 1.56 / 2, h = ry * 2, inset = 0.058 * h;
  let d = '';
  for (let i = 0; i <= 180; i++) { const t = i / 90 * Math.PI, ex = rx * Math.cos(t), ey = ry * Math.sin(t);
    let nx = ex / rx ** 2, ny = ey / ry ** 2; const n = Math.hypot(nx, ny);
    d += (i ? 'L' : 'M') + r2(ex - nx / n * inset) + ' ' + r2(ey - ny / n * inset); }
  const cap = capRatio * h, size = cap / CAP, lead = 1.36 * cap;
  const longest = Math.max(...lines.map(l => l.length)) * (ADV + track) * size;
  const bob = [-1, .8, -.4, .9, -.7, .5, -.2, .6, -.9, .3];
  const tx = -longest / 2, ty = -((lines.length - 1) * lead) / 2 + cap / 2;
  const text = lines.map((l, i) => `<text x="${r2(tx)}" y="${r2(ty + i * lead)}">${[...l].map((ch, k) =>
      `<tspan dy="${r2((bob[(k + i * 3) % 10] - (k ? bob[(k - 1 + i * 3) % 10] : 0)) * 0.04 * cap)}">${ch === ' ' ? '&#160;' : ch}</tspan>`).join('')}</text>`).join('');
  return { svg: `<g transform="translate(${x},${y}) rotate(${tilt})"><ellipse rx="${r2(rx)}" ry="${r2(ry)}" fill="${fill}"/>
    <path d="${d}Z" fill="none" stroke="${CREAMLINE}" stroke-width="${r2(0.007 * h)}"/></g>
    <g transform="translate(${x},${y}) rotate(${tilt - 6.5})" font-family="JBM" font-weight="${weight}" font-size="${r2(size)}" letter-spacing="${track}em" fill="${INK}">${text}</g>`
    + (glossOpts ? gloss(`<ellipse cx="${x}" cy="${y}" rx="${r2(rx)}" ry="${r2(ry)}" transform="rotate(${tilt} ${x} ${y})"/>`, x, y, rx, glossOpts) : ''),
    check: { 'longest line / width': (longest / w * 100).toFixed(0) + '% (rule <= 52%)' } };
}

/* ---------- family 2: ring badge (rules: outer white border 13.4% of radius, text regular, baseline at 64% of disc r,
   caps ~22% of disc r, text covers ~316deg, equal gaps, mark in the opening ~1 x cap) ---------- */
function ring({ x, y, r, fill, text, mark, weight = 500, capMax = 0.22, gapRule = 0.23, glossOpts = null }) {
  const disc = r * (1 - 0.134), base = 0.64 * disc;
  const chars = [...text], n = chars.length, cover = 316, pitch = cover / n, start = 90 + (360 - cover) / 2;
  // size from the spacing rule: (pitch arc - advance) = 0.23 x cap, with advance = 0.6em and cap = 0.73em
  const pitchArc0 = pitch * Math.PI / 180 * base, cap = Math.min(capMax * disc, pitchArc0 / (ADV / CAP + gapRule)), size = cap / CAP;
  const letters = chars.map((ch, i) => { const a = start + (i + 0.5) * pitch;
    return `<text transform="rotate(${r2(a + 90)}) translate(0,${r2(-base)})">${ch === ' ' ? '' : ch}</text>`; }).join('');
  const gapMid = start - (360 - cover) / 2, mr = base + cap / 2, mx = mr * Math.cos(gapMid * Math.PI / 180), my = mr * Math.sin(gapMid * Math.PI / 180);
  let star = ''; const sd = cap * 1.25;
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, rr = (i % 2 ? .48 : 1) * sd / 2; star += (i ? 'L' : 'M') + r2(mx + rr * Math.cos(a)) + ' ' + r2(my + rr * Math.sin(a)); }
  const advArc = ADV * size, pitchArc = pitch * Math.PI / 180 * base;
  return { svg: `<g transform="translate(${x},${y}) rotate(-40)"><circle r="${r}" fill="${PAPER}"/><circle r="${r2(disc)}" fill="${fill}"/>
    <g font-family="JBM" font-weight="${weight}" font-size="${r2(size)}" fill="${INK}" text-anchor="middle">${letters}</g><path d="${star}Z" fill="${mark}"/></g>`
    + (glossOpts ? gloss(`<circle cx="${x}" cy="${y}" r="${r}"/>`, x, y, r, glossOpts) : ''),
    check: { 'gap between letters / cap': ((pitchArc - advArc) / cap).toFixed(2) + ' (reference 0.23)', 'cap / disc radius': (cap / disc * 100).toFixed(0) + '% (reference 22%)' } };
}

/* ---------- family 3: cut-out (rules: border = true offset 0.37 x cap, concave corners softened, leading 1.12 x cap,
   heavy, flush left, sits nearly straight; tilt comes from placement) ---------- */
function cutout({ x, y, cap, lines, tilt, id, weight = 800, track = -0.02, cutRatio = 0.37 }) {
  const size = cap / CAP, lead = 1.12 * cap, cut = cutRatio * cap;
  const t = (extra) => lines.map((l, i) => `<text x="0" y="${r2(i * lead)}" ${extra}>${l}</text>`).join('');
  return { svg: `<defs><filter id="${id}" x="-20%" y="-20%" width="140%" height="140%" filterRes="" color-interpolation-filters="sRGB">
      <feGaussianBlur stdDeviation="${r2(cut * 0.22)}"/><feComponentTransfer><feFuncA type="linear" slope="10" intercept="-4.5"/></feComponentTransfer></filter></defs>
    <g transform="translate(${x},${y}) rotate(${tilt})" font-family="JBM" font-weight="${weight}" font-size="${r2(size)}" letter-spacing="${track}em">
      <g filter="url(#${id})" fill="${PAPER}">${t(`stroke="${PAPER}" stroke-width="${r2(2 * cut)}" stroke-linejoin="round"`)}</g>
      <g fill="${INK}">${t('')}</g></g>`,
    check: { 'border / cap': (cut / cap).toFixed(2) + ' (reference 0.37)' } };
}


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


// Decorative marks, drawn from the calibrated proportions in NOTES.md ("Decorative marks").
// All sizes are ratios of the mark's radius R, so the marks scale without changing character.
// Coloured marks (starburst, sparkle) get the sheet's shared gloss (G4); white/line marks don't.

/* Starburst: 10 points, inner points at 0.47 R, sharp tips, white die-cut 0.22 R with round corners. */
function starburst({ x, y, R = 40, fill, rot = 10, gloss: g = null }) {
  let d = '';
  for (let i = 0; i < 20; i++) { const a = (rot + i * 18) * Math.PI / 180, r = i % 2 ? 0.47 * R : R;
    d += (i ? 'L' : 'M') + r2(x + r * Math.cos(a)) + ' ' + r2(y + r * Math.sin(a)); }
  d += 'Z';
  return `<path d="${d}" fill="${PAPER}" stroke="${PAPER}" stroke-width="${r2(2 * 0.22 * R)}" stroke-linejoin="round"/>
    <path d="${d}" fill="${fill}" stroke="${fill}" stroke-width="0.6" stroke-linejoin="round"/>`
    + (g ? gloss(`<path d="${d}"/>`, x, y, R, g) : '');
}

/* Sparkle: 4 tips on the axes, 1.38x taller than wide, sides = superellipse p 0.60, white die-cut 0.135 x long radius. */
function sparkle({ x, y, b = 52, fill, rot = 0, gloss: g = null }) {
  const a = b / 1.38, p = 0.60, t0 = rot * Math.PI / 180; let d = '';
  for (let i = 0; i <= 360; i++) { const t = i / 360 * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t);
    const u = a * Math.sign(c) * Math.abs(c) ** (2 / p), v = b * Math.sign(s) * Math.abs(s) ** (2 / p);
    d += (i ? 'L' : 'M') + r2(x + u * Math.cos(t0) - v * Math.sin(t0)) + ' ' + r2(y + u * Math.sin(t0) + v * Math.cos(t0)); }
  d += 'Z';
  return `<path d="${d}" fill="${PAPER}" stroke="${PAPER}" stroke-width="${r2(2 * 0.135 * b)}" stroke-linejoin="round"/><path d="${d}" fill="${fill}"/>`
    + (g ? gloss(`<path d="${d}"/>`, x, y, b, g) : '');
}

/* Flower: 16 capsule petals 0.23 R wide with round tips, centre disc 0.18 R, a line 0.05 R wide down each petal to
   0.87 R, faint grey keyline round the petals. Petals are paper; the accent is one palette colour. */
function flower({ x, y, R = 54, accent, rot = 0 }) {
  const w = 0.23 * R; let petals = '', lines = '';
  for (let i = 0; i < 16; i++) { const t = (rot + i * 22.5) * Math.PI / 180, c = Math.cos(t), s = Math.sin(t);
    petals += `<line x1="${x}" y1="${y}" x2="${r2(x + (R - w / 2) * c)}" y2="${r2(y + (R - w / 2) * s)}"/>`;
    lines += `<line x1="${r2(x + 0.1 * R * c)}" y1="${r2(y + 0.1 * R * s)}" x2="${r2(x + 0.87 * R * c)}" y2="${r2(y + 0.87 * R * s)}"/>`; }
  return `<g stroke="rgb(150,150,152)" stroke-width="${r2(w + 2)}" stroke-linecap="round">${petals}</g>
    <g stroke="${PAPER}" stroke-width="${r2(w)}" stroke-linecap="round">${petals}</g><circle cx="${x}" cy="${y}" r="${r2(w * 0.9)}" fill="${PAPER}"/>
    <g stroke="${accent}" stroke-width="${r2(0.05 * R)}" stroke-linecap="round">${lines}</g><circle cx="${x}" cy="${y}" r="${r2(0.18 * R)}" fill="${accent}"/>`;
}

/* Line burst: 16 rays 0.054 R wide with round ends, solid centre disc 0.29 R covering where the rays start. No die-cut. */
function lineBurst({ x, y, R = 40, colour = CREAMLINE, rot = 0 }) {
  let rays = '';
  for (let i = 0; i < 16; i++) { const t = (rot + i * 22.5) * Math.PI / 180;
    rays += `<line x1="${r2(x + 0.28 * R * Math.cos(t))}" y1="${r2(y + 0.28 * R * Math.sin(t))}" x2="${r2(x + R * Math.cos(t))}" y2="${r2(y + R * Math.sin(t))}"/>`; }
  return `<g stroke="${colour}" stroke-width="${r2(0.054 * R)}" stroke-linecap="round">${rays}</g><circle cx="${x}" cy="${y}" r="${r2(0.29 * R)}" fill="${colour}"/>`;
}
