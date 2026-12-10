// Cut-out word, measured values (crop origin 270,190).
const P = { x: 23.0, y0: 48.0, pitch: 29.0, size: 36.3, tilt: -1.0, cut: 9.43, w1: 147, w2: 122, w3: 90, w4: 157, weight: 700 };
const C = { paper: 'rgb(221,220,223)', ink: 'rgb(28,28,30)', bg: '#0d0d0d' };
const LINES = ['GRAPHIC', 'DESIGN', 'IS MY', 'PASSION?'];
function draw(P) {
  const widths = [P.w1, P.w2, P.w3, P.w4];
  const t = (fill, extra) => LINES.map((s, i) =>
    `<text x="${P.x}" y="${P.y0 + i * P.pitch}" textLength="${widths[i]}" lengthAdjust="spacingAndGlyphs" fill="${fill}" ${extra}>${s.replace('?', '?')}</text>`).join('');
  return `<rect width="${W}" height="${H}" fill="${C.bg}"/>
  <g transform="rotate(${P.tilt} ${P.x} ${P.y0})" font-family="Arial, Helvetica, sans-serif" font-weight="${P.weight}" font-size="${P.size}">
    <g>${t(C.paper, `stroke="${C.paper}" stroke-width="${2 * P.cut}" stroke-linejoin="round"`)}</g>
    <g>${t(C.ink, '')}</g>
  </g>`;
}
