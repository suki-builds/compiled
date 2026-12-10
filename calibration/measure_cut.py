"""Measure the GRAPHIC DESIGN IS MY PASSION? cut-out sticker."""
import numpy as np, math, json
from collections import deque
from PIL import Image
X0, Y0, X1, Y1 = 270, 190, 475, 345
img = np.array(Image.open('ref-bright.png').convert('RGB')).astype(float)[Y0:Y1, X0:X1]
R, G, B = img[..., 0], img[..., 1], img[..., 2]; H, W = R.shape
lum = 0.2126*R + 0.7152*G + 0.0722*B
white = (R > 180) & (G > 180) & (B > 180)
# the sticker = the connected white region containing a known white point, plus the dark letters it encloses
seed = (30, 30)
def flood(mask, seed):
    out = np.zeros_like(mask); q = deque([seed]); out[seed] = True
    while q:
        y, x = q.popleft()
        for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
            yy, xx = y+dy, x+dx
            if 0 <= yy < H and 0 <= xx < W and mask[yy, xx] and not out[yy, xx]: out[yy, xx] = True; q.append((yy, xx))
    return out
wy, wx = np.nonzero(white)
# pick seed: white pixel nearest the block's top-left interior
seed = min(zip(wy, wx), key=lambda p: (p[0]-25)**2 + (p[1]-30)**2)
paper = flood(white, seed)
# fill holes: background = flood of "not paper" from the image border
notp = ~paper
bg = np.zeros_like(notp); q = deque()
for y in range(H):
    for x in (0, W-1):
        if notp[y, x] and not bg[y, x]: bg[y, x] = True; q.append((y, x))
for x in range(W):
    for y in (0, H-1):
        if notp[y, x] and not bg[y, x]: bg[y, x] = True; q.append((y, x))
while q:
    y, x = q.popleft()
    for dy, dx in ((1,0),(-1,0),(0,1),(0,-1)):
        yy, xx = y+dy, x+dx
        if 0 <= yy < H and 0 <= xx < W and notp[yy, xx] and not bg[yy, xx]: bg[yy, xx] = True; q.append((yy, xx))
sticker = ~bg
ink = sticker & (lum < 80)
print('paper colour', np.median(img[paper], 0).round(), ' ink colour', np.median(img[ink], 0).round())
# die-cut offset: for every outline pixel of the sticker, distance to the nearest ink pixel
edge = sticker & ~(np.roll(sticker, 1, 0) & np.roll(sticker, -1, 0) & np.roll(sticker, 1, 1) & np.roll(sticker, -1, 1))
edge[:, :2] = edge[:, -2:] = False; edge[:2] = edge[-2:] = False
ey, ex = np.nonzero(edge); iy, ix = np.nonzero(ink)
INK = np.stack([ix, iy], 1).astype(float)
d = np.array([np.min(np.hypot(INK[:, 0]-x, INK[:, 1]-y)) for x, y in zip(ex, ey)])
print(f'die-cut distance from letters: median {np.median(d):.2f}px, p10 {np.percentile(d,10):.2f}, p90 {np.percentile(d,90):.2f} over {len(d)} outline px')
# lines of text: rows with ink
rows = ink.sum(1); bands = []; inb = False
for y, v in enumerate(rows):
    if v > 2 and not inb: s = y; inb = True
    if v <= 2 and inb: bands.append((s, y)); inb = False
if inb: bands.append((s, H))
print('ink bands (y0,y1):', bands)
lines = [b for b in bands if b[1]-b[0] > 8]
for (a, b) in lines:
    cols = np.nonzero(ink[a:b].any(0))[0]
    print(f'  line y {a}-{b}: height {b-a}px, x {cols.min()}-{cols.max()} (width {cols.max()-cols.min()+1}px)')
caps = [b-a for a, b in lines]; pitch = np.diff([a for a, b in lines])
print(f'cap height ~{np.median(caps):.1f}px; baseline-to-baseline ~{np.median(pitch):.1f}px = {np.median(pitch)/np.median(caps):.2f} x cap height; gap between lines {np.median(pitch)-np.median(caps):.1f}px')
# tilt: fit line to bottom edge of each line's ink
angs = []
for (a, b) in lines:
    xs, bot = [], []
    for x in range(W):
        ys = np.nonzero(ink[a:b, x])[0]
        if len(ys): xs.append(x); bot.append(a + ys.max())
    k = np.polyfit(xs, bot, 1); angs.append(math.degrees(math.atan(k[0])))
print('baseline tilt per line (deg):', [round(a, 2) for a in angs])
# stroke weight: typical horizontal run length of ink inside a line
runs = []
for (a, b) in lines:
    for y in range(a + 2, b - 2):
        r = 0
        for v in ink[y]:
            if v: r += 1
            elif r: runs.append(r); r = 0
print(f'stroke width ~{np.median(runs):.1f}px = {np.median(runs)/np.median(caps)*100:.0f}% of cap height')
json.dump(dict(diecut=float(np.median(d)), lines=lines, cap=float(np.median(caps)), pitch=float(np.median(pitch)), tilt=float(np.median(angs))), open('cut_fit.json', 'w'), indent=1)
