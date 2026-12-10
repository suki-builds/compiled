// line burst: n thin rays with round ends from r0 to R, solid centre disc, no die-cut. violet sheet crop origin 270,390
const P = { cx: 55.6, cy: 56.2, R: 40, r0: 8, w: 2.2, n: 16, rot: 0, disc: 10.4 };
const C = { ray: 'rgb(236,236,236)', bg: '#000000' };
function draw(P) { let g = ''; const N = Math.round(P.n);
  for (let i = 0; i < N; i++) { const a = (P.rot + i * 360 / N) * Math.PI / 180;
    g += `<line x1="${(P.cx + P.r0 * Math.cos(a)).toFixed(2)}" y1="${(P.cy + P.r0 * Math.sin(a)).toFixed(2)}" x2="${(P.cx + P.R * Math.cos(a)).toFixed(2)}" y2="${(P.cy + P.R * Math.sin(a)).toFixed(2)}"/>`; }
  return `<rect width="${W}" height="${H}" fill="${C.bg}"/><g stroke="${C.ray}" stroke-width="${P.w}" stroke-linecap="round">${g}</g><circle cx="${P.cx}" cy="${P.cy}" r="${P.disc}" fill="${C.ray}"/>`; }
