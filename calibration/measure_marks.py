"""Measure the decorative marks in polar coordinates from each mark's centre."""
import numpy as np, math, json
from PIL import Image

def load(f, box):
    a = np.array(Image.open(f).convert('RGB')).astype(float); x0, y0, x1, y1 = box
    return a[y0:y1, x0:x1], x0, y0

def polar(mask, cx, cy, n=720, rmax=80, step=0.25):
    """outer radius of the mask along n directions (last pixel of the run that starts at the centre)"""
    H, W = mask.shape; out = np.zeros(n)
    for i in range(n):
        t = 2*math.pi*i/n; r = 0.0; last = 0.0; inside = False
        while r < rmax:
            x, y = cx + r*math.cos(t), cy + r*math.sin(t)
            if not (0 <= x < W-1 and 0 <= y < H-1): break
            if mask[int(round(y)), int(round(x))]: last = r; inside = True
            elif inside and r - last > 2.5: break
            r += step
        out[i] = last
    return out

def peaks(prof, min_sep=8):
    n = len(prof); idx = [i for i in range(n) if prof[i] >= max(prof[(i+k) % n] for k in range(-min_sep, min_sep+1))]
    merged = []
    for i in idx:
        if merged and (i - merged[-1]) % n < min_sep: continue
        merged.append(i)
    if len(merged) > 1 and (merged[0] - merged[-1]) % n < min_sep: merged.pop()
    return merged

res = {}
L = lambda a: 0.2126*a[..., 0] + 0.7152*a[..., 1] + 0.0722*a[..., 2]

# ---------- 1. starburst (pink, white die-cut) ----------
a, x0, y0 = load('ref-bright.png', (170, 30, 280, 130))
pink = (a[..., 0] > 150) & (a[..., 1] < 110) & (a[..., 2] > 60)
paper = (a[..., 0] > 185) & (a[..., 1] > 185) & (a[..., 2] > 185)
ys, xs = np.nonzero(pink); cx, cy = xs.mean(), ys.mean()
pp = polar(pink, cx, cy); po = polar(pink | paper, cx, cy, rmax=70)
pk = peaks(pp, 10); nP = len(pk)
R, r = np.percentile(pp, 99), np.percentile(pp, 3)
# die-cut: outer paper radius minus pink radius, sampled at tips and at valleys
dc_tip = np.median([po[i] - pp[i] for i in pk]); val = [int((pk[k] + ((pk[(k+1) % nP] - pk[k]) % 720)/2)) % 720 for k in range(nP)]
dc_val = np.median([po[i] - pp[i] for i in val])
rot = (pk[0] / 720 * 360) % (360/nP)
res['starburst'] = dict(centre=[cx + x0, cy + y0], points=nP, R=R, r=r, inner_ratio=r/R, diecut_tip=dc_tip, diecut_valley=dc_val, rotation=rot,
                        fill=np.median(a[pink], 0).round().tolist(), paper=np.median(a[paper], 0).round().tolist())

# ---------- 2. sparkle (green, white die-cut) ----------
a, x0, y0 = load('ref-bright.png', (430, 355, 535, 480))
green = (a[..., 1] > 140) & (a[..., 0] < 120) & (a[..., 2] < 150)
paper = (a[..., 0] > 185) & (a[..., 1] > 185) & (a[..., 2] > 185)
ys, xs = np.nonzero(green); cx, cy = xs.mean(), ys.mean()
pg = polar(green, cx, cy, rmax=70); pk = peaks(pg, 60)
tips = sorted(pk, key=lambda i: -pg[i])[:4]
tipang = sorted((i / 720 * 360) for i in tips)
# fit superellipse |x/a|^p + |y/b|^p = 1 to the green boundary, in the frame of the tips
A = np.percentile(pg, 99.5)
pts = np.array([(pg[i]*math.cos(2*math.pi*i/720), pg[i]*math.sin(2*math.pi*i/720)) for i in range(720)])
# axis: direction of the longest tip
t0 = math.radians(tipang[int(np.argmax([pg[int(t/360*720) % 720] for t in tipang]))])
u = pts[:, 0]*math.cos(t0) + pts[:, 1]*math.sin(t0); v = -pts[:, 0]*math.sin(t0) + pts[:, 1]*math.cos(t0)
a_ax, b_ax = np.abs(u).max(), np.abs(v).max()
best = None
for p in np.arange(0.3, 1.01, 0.02):
    err = np.mean((np.abs(u/a_ax)**p + np.abs(v/b_ax)**p - 1)**2)
    if best is None or err < best[0]: best = (err, p)
po = polar(green | paper, cx, cy, rmax=80)
dc = np.median([po[i] - pg[i] for i in range(0, 720, 5)])
res['sparkle'] = dict(centre=[cx + x0, cy + y0], tip_angles=tipang, long_axis=a_ax, short_axis=b_ax, aspect=a_ax/b_ax, superellipse_p=best[1], diecut=dc,
                      fill=np.median(a[green], 0).round().tolist())

# ---------- 3. flower (white petals, orange centre + rays) ----------
a, x0, y0 = load('ref-bright.png', (115, 215, 220, 320))
orange = (a[..., 0] > 170) & (a[..., 1] > 90) & (a[..., 1] < 170) & (a[..., 2] < 110)
paper = (a[..., 0] > 190) & (a[..., 1] > 185) & (a[..., 2] > 175)
ys, xs = np.nonzero(orange)
# centre = densest orange blob: iterate centroid of orange within shrinking radius
cx, cy = xs.mean(), ys.mean()
for rad in (30, 15, 8):
    m = np.hypot(xs - cx, ys - cy) < rad; cx, cy = xs[m].mean(), ys[m].mean()
pf = polar(paper | orange, cx, cy, rmax=60); pk = peaks(pf, 12)
nPet = len(pk); Rf = np.median([pf[i] for i in pk])
val = [int((pk[k] + ((pk[(k+1) % nPet] - pk[k]) % 720)/2)) % 720 for k in range(nPet)]; rv = np.median([pf[i] for i in val])
disc = np.median(polar(orange, cx, cy, rmax=20, step=0.2)[::8])
# ray: along a petal axis, orange run from disc edge outward
ray_end = np.median([polar(orange, cx, cy, rmax=60)[i] for i in pk])
# ray width: count orange across the petal axis at mid-radius
widths = []
for i in pk[:8]:
    t = 2*math.pi*i/720; mid = (disc + ray_end)/2; px, py = cx + mid*math.cos(t), cy + mid*math.sin(t)
    w = sum(1 for s in np.arange(-4, 4, 0.25) if orange[int(round(py + s*math.cos(t))), int(round(px - s*math.sin(t)))]) * 0.25
    widths.append(w)
res['flower'] = dict(centre=[cx + x0, cy + y0], petals=nPet, R=Rf, valley_r=rv, valley_ratio=rv/Rf, disc_r=disc, ray_end=ray_end, ray_end_ratio=ray_end/Rf,
                     ray_width=float(np.median(widths)), petal_colour=np.median(a[paper], 0).round().tolist(), orange=np.median(a[orange], 0).round().tolist())

# ---------- 4. line burst (violet sheet, white rays, no die-cut) ----------
a, x0, y0 = load('ref-violet.png', (270, 390, 390, 500))
white = (a[..., 0] > 170) & (a[..., 1] > 170) & (a[..., 2] > 170)
white[:, 95:] &= False if False else white[:, 95:]          # keep full crop; the violet corner is not white
ys, xs = np.nonzero(white); cx, cy = xs.mean(), ys.mean()
for rad in (40, 20, 10):
    m = np.hypot(xs - cx, ys - cy) < rad; cx, cy = xs[m].mean(), ys[m].mean()
pb = polar(white, cx, cy, rmax=60, step=0.2); pk = peaks(pb, 8); nR = len(pk)
Rb = np.median([pb[i] for i in pk]); lens = [pb[i] for i in pk]
discb = np.percentile(pb, 15)
widths = []
for i in pk:
    t = 2*math.pi*i/720; mid = (discb + Rb)/2 + 3; px, py = cx + mid*math.cos(t), cy + mid*math.sin(t)
    w = sum(1 for s in np.arange(-4, 4, 0.2) if white[int(round(py + s*math.cos(t))), int(round(px - s*math.sin(t)))]) * 0.2
    widths.append(w)
res['burst'] = dict(centre=[cx + x0, cy + y0], rays=nR, R=Rb, ray_length_spread=float(np.std(lens)), disc_r=discb, disc_ratio=discb/Rb, ray_width=float(np.median(widths)),
                    ray_width_ratio=float(np.median(widths))/Rb, colour=np.median(a[white], 0).round().tolist())

for k, v in res.items():
    print(k, {a: (round(b, 2) if isinstance(b, float) else b) for a, b in v.items()})
json.dump(res, open('marks_fit.json', 'w'), indent=1, default=float)
