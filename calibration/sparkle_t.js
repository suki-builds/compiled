// sparkle: superellipse |x/a|^p + |y/b|^p = 1 (p < 1 = pinched sides). crop origin 430,355
const P = { cx: 52.7, cy: 64.5, a: 36.75, b: 50.0, p: 0.6, rot: 0, cut: 7.5 };
const C = { fill: 'rgb(63,177,100)', paper: 'rgb(218,218,221)', bg: '#141414' };
function sparkPath(P) { let d = ''; const t0 = P.rot * Math.PI / 180;
  for (let i = 0; i <= 720; i++) { const t = i / 720 * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t);
    const x = P.a * Math.sign(c) * Math.abs(c) ** (2 / P.p), y = P.b * Math.sign(s) * Math.abs(s) ** (2 / P.p);
    d += (i ? 'L' : 'M') + (P.cx + x * Math.cos(t0) - y * Math.sin(t0)).toFixed(2) + ' ' + (P.cy + x * Math.sin(t0) + y * Math.cos(t0)).toFixed(2); } return d + 'Z'; }
function draw(P) { const d = sparkPath(P);
  return `<rect width="${W}" height="${H}" fill="${C.bg}"/><path d="${d}" fill="${C.paper}" stroke="${C.paper}" stroke-width="${2 * P.cut}" stroke-linejoin="round"/><path d="${d}" fill="${C.fill}"/>`; }
