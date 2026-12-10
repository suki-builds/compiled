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

const parts = [
  oval({ x: 150, y: 140, w: 168, fill: PAL.green, lines: ['MONDAY', 'MORNING'], tilt: -11, weight: 800, glossOpts: { shift: 0.15, strength: 0.8 } }),            // ink 7.6% vs 7.4%
  ring({ x: 430, y: 175, r: 86, fill: PAL.magenta, text: 'SHIP IT MONDAYS', mark: PAL.yellow, weight: 780, glossOpts: { shift: 0.1 } }),         // band 24.5% vs 24.4%, disc 8.2% vs 8.3%
  cutout({ x: 175, y: 360, cap: 26, lines: ['BABY', 'VIBE', 'CODER?'], tilt: 4, id: 'goo1', track: -0.04 }),   // ink 36.7% vs 38.6%
];
function drawSheet() { return `<rect width="594" height="581" fill="#141414"/>` + parts.map(p => p.svg).join(''); }
const CHECKS = parts.map(p => p.check);
