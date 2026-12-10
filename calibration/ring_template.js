// Ring badge, measured values (crop origin 45,40). Angles: 0 = 3 o'clock, clockwise.
const P = { cx: 93.53, cy: 121.87, rOut: 81.95, rLime: 70.95, rBase: 47.05, size: 20.24, rotOff: 0, spread: 1,
            weight: 400, starA: 36.5, starR: 54.25, starD: 17.25, starInner: 0.5 };
// letter centre angles measured from the reference (one per letter)
const LET = [['P',64.5],['R',82],['O',102],['D',122],['U',141.5],['C',161.5],['T',181],['I',193.5],['V',205],['E',221.5],['I',242.5],['S',253.5],['A',280],['M',310.5],['U',332],['S',349],['T',366.5]];
const C = { white: 'rgb(218,218,221)', lime: 'rgb(191,204,38)', text: 'rgb(42,42,10)', pink: 'rgb(196,51,85)', bg: '#0d0d0d' };
function draw(P) {
  const r = P.rBase, circ = 2 * Math.PI * r;
  let star = '';
  const sx = P.cx + P.starR * Math.cos(P.starA * Math.PI / 180), sy = P.cy + P.starR * Math.sin(P.starA * Math.PI / 180);
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 - Math.PI / 2, rr = (i % 2 ? P.starInner : 1) * P.starD / 2;
    star += (i ? 'L' : 'M') + (sx + rr * Math.cos(a)).toFixed(2) + ' ' + (sy + rr * Math.sin(a)).toFixed(2); }
  return `<rect width="${W}" height="${H}" fill="${C.bg}"/>
  <circle cx="${P.cx}" cy="${P.cy}" r="${P.rOut}" fill="${C.white}"/><circle cx="${P.cx}" cy="${P.cy}" r="${P.rLime}" fill="${C.lime}"/>
  <g font-family="Arial, Helvetica, sans-serif" font-weight="${P.weight}" font-size="${P.size}" fill="${C.text}" text-anchor="middle">${
   LET.map(([ch,a])=>{const A=(181+(a-181)*P.spread+P.rotOff);   // letter sits on the circle, bottom towards the centre
     return `<text transform="translate(${P.cx},${P.cy}) rotate(${(A+90).toFixed(2)}) translate(0,${-r})">${ch}</text>`}).join('')}</g>
  <path d="${star}Z" fill="${C.pink}"/>`;
}
