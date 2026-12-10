"""Fit the NOW OR NEVER sticker to the reference pixels instead of eyeballing it.

1. Oval: least-squares ellipse fit to the sticker's outer edge pixels.
2. Inner line: median normalised radius of the light pixels near the edge.
3. Lettering: render the two lines with a real font and search size / angle /
   position / leading / line-2 offset / tracking to maximise overlap with the
   reference's light letter pixels. Several fonts are tried; the best overlap
   tells us which is closest.
Outputs fit.json with every parameter in the 175x130 crop's coordinates.
"""
import json, math, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

X0, Y0, W, H = 25, 355, 175, 130
img = np.array(Image.open('ref-bright.png').convert('RGB')).astype(float)[Y0:Y0+H, X0:X0+W]
R, G, B = img[..., 0], img[..., 1], img[..., 2]

# ---------- 1. oval ----------
greenish = (G - np.maximum(R, B)) > 25
light = (R > 150) & (G > 160) & (B > 140)
sticker = greenish | light
sticker[:, 165:] &= greenish[:, 165:]          # keep the pink neighbour out
pts = []
for y in range(H):                              # outer edge: extreme pixels per row and column
    xs = np.nonzero(sticker[y])[0]
    if len(xs) > 3: pts += [(xs[0], y), (xs[-1], y)]
for x in range(W):
    ys = np.nonzero(sticker[:, x])[0]
    if len(ys) > 3: pts += [(x, ys[0]), (x, ys[-1])]
P = np.array(pts, float) + 0.5

def fit_ellipse(P):  # Fitzgibbon direct least squares
    x, y = P[:, 0], P[:, 1]
    D = np.stack([x*x, x*y, y*y, x, y, np.ones_like(x)], 1)
    S = D.T @ D
    C = np.zeros((6, 6)); C[0, 2] = C[2, 0] = 2; C[1, 1] = -1
    w, v = np.linalg.eig(np.linalg.solve(S, C))
    a = np.real(v[:, np.argmax(np.real(w))])
    A, Bc, Cc, Dd, E, F = a
    den = Bc*Bc - 4*A*Cc
    cx = (2*Cc*Dd - Bc*E) / den; cy = (2*A*E - Bc*Dd) / den
    num = 2*(A*E*E + Cc*Dd*Dd - Bc*Dd*E + den*F)
    s = math.sqrt((A - Cc)**2 + Bc*Bc)
    r1 = -math.sqrt(num*(A + Cc + s)) / den; r2 = -math.sqrt(num*(A + Cc - s)) / den
    ang = 0.5*math.atan2(-Bc, Cc - A)
    rx, ry = max(r1, r2), min(r1, r2)
    if r1 < r2: ang += math.pi/2
    return cx, cy, rx, ry, math.degrees(ang)

cx, cy, rx, ry, ang = fit_ellipse(P)
ang = ((ang + 90) % 180) - 90
t = math.radians(ang)
def norm_r(x, y):
    dx, dy = x - cx, y - cy
    u = dx*math.cos(t) + dy*math.sin(t); v = -dx*math.sin(t) + dy*math.cos(t)
    return math.hypot(u/rx, v/ry)
res = np.array([abs(norm_r(x, y) - 1) for x, y in P])
print(f'oval: centre ({cx:.2f},{cy:.2f}) rx {rx:.2f} ry {ry:.2f} angle {ang:.2f}  edge residual median {np.median(res)*ry:.2f}px')

# ---------- 2. inner line ----------
ly, lx = np.nonzero(light)
nr = np.array([norm_r(x + .5, y + .5) for x, y in zip(lx, ly)])
ring = (nr > 0.84) & (nr < 0.98)
ring_scale = float(np.median(nr[ring]))
print(f'inner line at {ring_scale:.3f} of the oval ({ring.sum()} px)')

# ---------- 3. lettering ----------
target = np.zeros((H, W))
ty, tx = ly[nr < 0.80], lx[nr < 0.80]
target[ty, tx] = 1.0
SS = 8
def render(font_path, size, ang_t, bx, by, lead, dx2, track):
    f = ImageFont.truetype(font_path, max(4, int(round(size*SS))))
    canvas = Image.new('L', (W*SS*2, H*SS*2), 0)
    d = ImageDraw.Draw(canvas)
    ox, oy = W*SS, H*SS                                   # block origin = left baseline of line 1
    for i, line in enumerate(['NOW OR', 'NEVER']):
        x = ox + (dx2*SS if i else 0); y = oy + (lead*size*SS if i else 0)
        for ch in line:
            d.text((x, y), ch, font=f, fill=255, anchor='ls')
            x += f.getlength(ch) + track*size*SS
    canvas = canvas.rotate(-ang_t, center=(ox, oy), resample=Image.BILINEAR)
    # place block origin at (bx,by)
    shift = Image.new('L', (W*SS, H*SS), 0)
    shift.paste(canvas, (int(round(bx*SS - ox)), int(round(by*SS - oy))))
    return np.array(shift.resize((W, H), Image.BOX)).astype(float)/255

def score(fp, p):
    r = render(fp, *p)
    return (np.minimum(r, target).sum()) / (np.maximum(r, target).sum())

fonts = {'Arial Bold': r'C:\Windows\Fonts\arialbd.ttf', 'Segoe UI Bold': r'C:\Windows\Fonts\segoeuib.ttf',
         'Arial Narrow Bold': r'C:\Windows\Fonts\ARIALNB.TTF', 'Bahnschrift': r'C:\Windows\Fonts\bahnschrift.ttf'}
results = {}
for name, fp in fonts.items():
    p = [19.0, -19.8, 52.0, 66.0, 0.89, 1.0, -0.015]      # size, angle, x, y (line-1 baseline start), leading, line-2 dx, tracking
    steps = [2.0, 2.0, 3.0, 3.0, 0.06, 2.0, 0.02]
    best = score(fp, p)
    for rnd in range(6):
        improved = True
        while improved:
            improved = False
            for i in range(len(p)):
                for sgn in (1, -1):
                    q = p.copy(); q[i] += sgn*steps[i]
                    sc = score(fp, q)
                    if sc > best + 1e-5: best, p, improved = sc, q, True
        steps = [s/2 for s in steps]
    results[name] = (best, p)
    print(f'{name:18} overlap {best:.3f}  size {p[0]:.2f} angle {p[1]:.2f} at ({p[2]:.2f},{p[3]:.2f}) lead {p[4]:.3f} dx2 {p[5]:.2f} track {p[6]:.3f}')

bestname = max(results, key=lambda k: results[k][0])
json.dump({'oval': dict(cx=cx, cy=cy, rx=rx, ry=ry, angle=ang), 'ring': ring_scale,
           'colours': {'green': np.median(img[greenish & ~light], 0).round().tolist(), 'text': np.median(img[ty, tx], 0).round().tolist()},
           'text': {'font': bestname, 'overlap': results[bestname][0], 'params': dict(zip(['size', 'angle', 'x', 'y', 'leading', 'dx2', 'tracking'], results[bestname][1]))},
           'all_fonts': {k: v[0] for k, v in results.items()}}, open('fit.json', 'w'), indent=1)
print('best font:', bestname)
