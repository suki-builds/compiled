// Ink coverage for test-sheet stickers, measured the same way as the reference (measure_cut.py etc.).
// Targets come from the reference stickers; tolerance is +-10% of the target.
// ringDisc: lettering only (band 24.4% x band share of disc). The raw 10.1% also counted the star and paper creases.
// cutSticker: ink / whole sticker area - fairer than the text box when line lengths are very uneven.
const INK_TARGETS = { cut: 38.6, cutSticker: 34.7, ringBand: 24.4, ringDisc: 8.3, oval: 7.4 };
let _fontStyle = null;
async function fontStyle() {
  if (_fontStyle) return _fontStyle;
  const u8 = new Uint8Array(await fetch('../fonts/JetBrainsMono-VariableFont_wght.ttf').then(r => r.arrayBuffer()));
  let bin = ''; for (let i = 0; i < u8.length; i += 8192) bin += String.fromCharCode.apply(null, u8.subarray(i, i + 8192));
  return (_fontStyle = `<style>@font-face{font-family:'JBM';src:url(data:font/ttf;base64,${btoa(bin)}) format('truetype');font-weight:100 800}</style>`);
}
async function rasterise(svgInner, S = 3, vw = 594, vh = 581) {
  const t = `<svg xmlns="http://www.w3.org/2000/svg" width="${vw * S}" height="${vh * S}" viewBox="0 0 ${vw} ${vh}">${await fontStyle()}${svgInner}</svg>`;
  const im = await new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(t); });
  await new Promise(r => setTimeout(r, 150));
  const c = document.createElement('canvas'); c.width = vw * S; c.height = vh * S;
  const x = c.getContext('2d'); x.drawImage(im, 0, 0); return { d: x.getImageData(0, 0, c.width, c.height).data, W: c.width, S };
}
const _lum = (d, k) => 0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2];
const _w = (L, ground, ink = 14) => Math.min(1, Math.max(0, (ground - L) / (ground - ink)));
async function inkCut(svg, vw, vh, whole = false) {   // ink / text-block box, or ink / whole sticker (paper ground ~ L 221)
  const { d, W } = await rasterise(svg, 3, vw, vh); let ink = 0, st = 0, x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0;
  for (let k = 0; k < d.length; k += 4) { if (d[k + 3] < 128) continue; st++; const L = _lum(d, k); ink += _w(L, 221);
    if (L < 80) { const p = k / 4, X = p % W, Y = (p / W) | 0; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } }
  return whole ? 100 * ink / st : 100 * ink / ((x1 - x0 + 1) * (y1 - y0 + 1));
}
async function inkRing(svg, cx, cy, disc, fillHex, vw, vh) {  // ink / lettering band, ink / disc
  const { d, W, S } = await rasterise(svg, 3, vw, vh); const f = [1, 3, 5].map(i => parseInt(fillHex.slice(i, i + 2), 16));
  const g = 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; let ink = 0, n = 0; const rs = [], ir = [];
  for (let k = 0; k < d.length; k += 4) { const p = k / 4, X = p % W + .5, Y = ((p / W) | 0) + .5, r = Math.hypot(X - cx * S, Y - cy * S);
    if (r >= (disc - 1) * S) continue; if (d[k] > 200 && d[k + 1] > 150 && d[k + 2] < 120) continue;   // skip the yellow star
    n++; const w = _w(_lum(d, k), g); ink += w; rs.push([r, w]); if (w > .5) ir.push(r); }
  ir.sort((a, b) => a - b); const r0 = ir[Math.floor(ir.length * .02)], r1 = ir[Math.floor(ir.length * .98)];
  let bi = 0, bn = 0; for (const [r, w] of rs) if (r >= r0 && r <= r1) { bn++; bi += w; }
  return { band: 100 * bi / bn, disc: 100 * ink / n };
}
async function inkOval(svg, vw, vh, fillHex = '#0DC992') {   // ink / shape, ground = the oval's own colour
  const { d } = await rasterise(svg, 3, vw, vh); let sh = 0, ink = 0;
  const f = [1, 3, 5].map(i => parseInt(fillHex.slice(i, i + 2), 16)), g = 0.76 * (0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]);   // 0.76 x ground = the threshold the oval target was tuned with (120 on green)
  for (let k = 0; k < d.length; k += 4) { if (d[k + 3] < 128) continue; sh++; ink += _w(_lum(d, k), g); }
  return 100 * ink / sh;
}
const verdict = (v, t) => `${v.toFixed(1)}% vs ${t}% (${((v / t - 1) * 100).toFixed(0)}%) ${Math.abs(v / t - 1) <= 0.10 ? 'OK' : 'OFF'}`;
