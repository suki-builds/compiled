"""Measure the PRODUCTIVE IS A MUST ring badge from the reference pixels."""
import numpy as np, math, json
from PIL import Image
X0, Y0, X1, Y1 = 45, 40, 240, 255
img = np.array(Image.open('ref-bright.png').convert('RGB')).astype(float)[Y0:Y1, X0:X1]
R, G, B = img[..., 0], img[..., 1], img[..., 2]
H, W = R.shape
lum = 0.2126*R + 0.7152*G + 0.0722*B
lime = (R > 150) & (G > 170) & (B < 120)
white = (R > 190) & (G > 190) & (B > 190)
pink = (R > 170) & (G < 110) & (B > 70)
dark = lum < 70

def fit_circle(P):          # algebraic least-squares circle (Kasa), then report residual
    x, y = P[:, 0], P[:, 1]
    A = np.stack([x, y, np.ones_like(x)], 1); b = x*x + y*y
    c = np.linalg.lstsq(A, b, rcond=None)[0]
    cx, cy = c[0]/2, c[1]/2; r = math.sqrt(c[2] + cx*cx + cy*cy)
    res = np.hypot(x - cx, y - cy) - r
    return cx, cy, r, res

def edge_pts(mask, keep):
    pts = []
    for y in range(H):
        xs = np.nonzero(mask[y])[0]
        if len(xs) > 2: pts += [(xs[0] + .5, y + .5), (xs[-1] + .5, y + .5)]
    for x in range(W):
        ys = np.nonzero(mask[:, x])[0]
        if len(ys) > 2: pts += [(x + .5, ys[0] + .5), (x + .5, ys[-1] + .5)]
    P = np.array(pts)
    return P[keep(P)]

# lime disc edge (inner edge of the white border). Avoid the star (top right) and the flower (bottom).
P = edge_pts(lime, lambda P: ~(((P[:, 0] > 120) & (P[:, 1] < 70)) | (P[:, 1] > 185)))
cx, cy, r_lime, res = fit_circle(P)
keep = np.abs(res) < 2.5
cx, cy, r_lime, res = fit_circle(P[keep])
print(f'lime disc: centre ({cx:.2f},{cy:.2f}) r {r_lime:.2f}  residual {np.median(np.abs(res)):.2f}px')

# outer edge of the sticker: radial scan for the white -> background step, away from the neighbours
outer = []
for deg in range(0, 360, 3):
    t = math.radians(deg)
    if 10 < deg < 80 or 45 < (deg - 0) % 360 < 60: pass
    prof = []
    for d in np.arange(r_lime - 2, r_lime + 25, 0.25):
        x, y = cx + d*math.cos(t), cy + d*math.sin(t)
        if 0 <= x < W - 1 and 0 <= y < H - 1: prof.append((d, lum[int(y), int(x)]))
    for (d0, v0), (d1, v1) in zip(prof, prof[1:]):
        if d0 > r_lime + 3 and v0 > 150 and v1 < 90:
            outer.append((deg, d0)); break
od = np.array(outer)
med = np.median(od[:, 1]); clean = od[np.abs(od[:, 1] - med) < 2.5]
r_out = float(np.median(clean[:, 1]))
print(f'outer edge: r {r_out:.2f} (from {len(clean)} of {len(od)} angles, spread {clean[:,1].std():.2f})')
border = r_out - r_lime
print(f'white border thickness {border:.2f}px = {100*border/r_out:.1f}% of the sticker radius')
print('white colour', np.median(img[white & (np.hypot(*np.meshgrid(np.arange(W)-cx, np.arange(H)-cy)) > r_lime + 1)], 0).round(),
      ' lime', np.median(img[lime], 0).round(), ' text', np.median(img[dark & (np.hypot(*np.meshgrid(np.arange(W)-cx, np.arange(H)-cy)) < r_lime - 1)], 0).round(),
      ' pink', np.median(img[pink], 0).round())

# text in polar coordinates (inside the lime disc)
yy, xx = np.nonzero(dark)
dx, dy = xx + .5 - cx, yy + .5 - cy
rr = np.hypot(dx, dy); th = (np.degrees(np.arctan2(dy, dx)) + 360) % 360
m = rr < r_lime - 0.5
rr, th = rr[m], th[m]
print(f'text radial band: {np.percentile(rr,2):.2f} .. {np.percentile(rr,98):.2f}  (inner/outer as % of lime radius {100*np.percentile(rr,2)/r_lime:.1f}% / {100*np.percentile(rr,98)/r_lime:.1f}%)')
cap = np.percentile(rr, 98) - np.percentile(rr, 2)
gap = r_lime - np.percentile(rr, 98)
print(f'cap height {cap:.2f}px = {100*cap/r_out:.1f}% of sticker radius;  gap from letter tops to lime edge {gap:.2f}px')
# angular coverage, in 1-degree bins
hist = np.histogram(th, bins=np.arange(0, 361, 1))[0] > 0
occupied = np.nonzero(hist)[0]
# find the largest empty gap (the open part of the ring)
gaps = []
run = None
for d in list(range(360)) + list(range(360)):
    if not hist[d % 360]:
        run = d if run is None else run
    else:
        if run is not None: gaps.append((d - run, run % 360, d % 360)); run = None
gl, gs, ge = max(gaps)
print(f'text covers {360-gl} degrees; open gap {gl} degrees from {gs} to {ge} (0 = 3 o\'clock, clockwise)')
# glyph segmentation by angle: runs of occupied bins
runs = []; start = None
order = [(ge + k) % 360 for k in range(360 - gl)]
for d in order:
    if hist[d] and start is None: start = d
    if not hist[d] and start is not None: runs.append((start, d)); start = None
if start is not None: runs.append((start, order[-1]))
print(f'{len(runs)} angular runs (letters or letter clusters):', runs)

# star
py, px = np.nonzero(pink)
sel = np.hypot(px + .5 - cx, py + .5 - cy) < r_lime
sx, sy = px[sel].mean() + .5, py[sel].mean() + .5
sr = math.hypot(sx - cx, sy - cy); sa = (math.degrees(math.atan2(sy - cy, sx - cx)) + 360) % 360
size = max(np.ptp(px[sel]), np.ptp(py[sel])) + 1
print(f'star: at radius {sr:.2f} ({100*sr/r_lime:.0f}% of lime r), angle {sa:.1f} deg, size {size}px = {100*size/r_out:.1f}% of sticker radius, {sel.sum()} px')
json.dump(dict(centre=[cx, cy], r_lime=r_lime, r_out=r_out, border=border, text_r_in=float(np.percentile(rr, 2)), text_r_out=float(np.percentile(rr, 98)),
               gap_start=gs, gap_end=ge, star=dict(r=sr, angle=sa, size=int(size))), open('ring_fit.json', 'w'), indent=1)
