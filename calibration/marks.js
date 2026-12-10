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
