// flower: n petals = capsules from the centre to radius R (petal width w, round tips), orange disc + a thin orange
// line down each petal, paper-white petals; outline = thin grey keyline. crop origin 115,215
const P = { cx: 61.1, cy: 59.5, R: 46, w: 15, n: 16, rot: 0, disc: 8, rayIn: 8, rayOut: 38, rayW: 2.2, key: 1.0 };
const C = { petal: 'rgb(219,218,221)', orange: 'rgb(214,128,60)', key: 'rgb(150,150,150)', bg: '#141414' };
function petals(P, extra) { let g = ''; const N = Math.round(P.n);
  for (let i = 0; i < N; i++) { const a = P.rot + i * 360 / N;
    g += `<line x1="${P.cx}" y1="${P.cy}" x2="${(P.cx + (P.R - P.w / 2) * Math.cos(a * Math.PI / 180)).toFixed(2)}" y2="${(P.cy + (P.R - P.w / 2) * Math.sin(a * Math.PI / 180)).toFixed(2)}" ${extra}/>`; } return g; }
function rays(P) { let g = ''; const N = Math.round(P.n);
  for (let i = 0; i < N; i++) { const a = (P.rot + i * 360 / N) * Math.PI / 180;
    g += `<line x1="${(P.cx + P.rayIn * Math.cos(a)).toFixed(2)}" y1="${(P.cy + P.rayIn * Math.sin(a)).toFixed(2)}" x2="${(P.cx + P.rayOut * Math.cos(a)).toFixed(2)}" y2="${(P.cy + P.rayOut * Math.sin(a)).toFixed(2)}"/>`; } return g; }
function draw(P) {
  return `<rect width="${W}" height="${H}" fill="${C.bg}"/>
  <g stroke="${C.key}" stroke-width="${P.w + 2 * P.key}" stroke-linecap="round">${petals(P, '')}</g>
  <g stroke="${C.petal}" stroke-width="${P.w}" stroke-linecap="round">${petals(P, '')}</g>
  <circle cx="${P.cx}" cy="${P.cy}" r="${P.w * 0.9}" fill="${C.petal}"/>
  <g stroke="${C.orange}" stroke-width="${P.rayW}" stroke-linecap="round">${rays(P)}</g><circle cx="${P.cx}" cy="${P.cy}" r="${P.disc}" fill="${C.orange}"/>`;
}
