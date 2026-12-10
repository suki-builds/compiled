// starburst: n points, inner radius ratio, rotation, white die-cut = true offset (round join). crop origin 170,30
const P = { cx: 50.9, cy: 60.8, R: 35.75, ratio: 0.5, n: 12, rot: 27.5, cut: 8.4, round: 0.6 };
const C = { fill: 'rgb(195,51,85)', paper: 'rgb(215,214,216)', bg: '#141414' };
function starPath(P) { let d = ''; const N = Math.round(P.n);
  for (let i = 0; i < 2 * N; i++) { const a = (P.rot + i * 180 / N) * Math.PI / 180, r = i % 2 ? P.R * P.ratio : P.R;
    d += (i ? 'L' : 'M') + (P.cx + r * Math.cos(a)).toFixed(2) + ' ' + (P.cy + r * Math.sin(a)).toFixed(2); } return d + 'Z'; }
function draw(P) { const d = starPath(P);
  return `<rect width="${W}" height="${H}" fill="${C.bg}"/><path d="${d}" fill="${C.paper}" stroke="${C.paper}" stroke-width="${2 * P.cut}" stroke-linejoin="round"/>
  <path d="${d}" fill="${C.fill}" stroke="${C.fill}" stroke-width="${P.round}" stroke-linejoin="round"/>`; }
