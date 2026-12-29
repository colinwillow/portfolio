# THE TAGS: every game's own title, repainted by one hand. The letterforms are the real ones (taken
# out of the title art by colour, or drawn here stroke by stroke where there is only a sign to look
# at); what they share is the paint: one cream, one accent, a dry brush, a little overspray, drips.
#   python tags.py            (pillow, numpy; the other games' repos lie beside this one)
import os, math, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..'); OUT = os.path.join(R, 'portfolio/site/tags'); H = 460
rng = np.random.default_rng(7); random.seed(7)
def noise(w, h, sx, sy, ang=0):               # soft value noise, stretched
    d = int(math.hypot(w, h)) + 8; n = Image.fromarray((rng.random((max(2, int(d / sy)), max(2, int(d / sx)))) * 255).astype(np.uint8)).resize((d, d), Image.BICUBIC).rotate(ang, Image.BICUBIC); x, y = (d - w) // 2, (d - h) // 2
    return np.asarray(n.crop((x, y, x + w, y + h)), np.float32) / 255
L = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)); A = lambda i: np.asarray(i, np.float32) / 255
def fit(masks, pad=(70, 40, 70, 110), h=H):   # crop to what is there, bring to one height, leave room for drips
    m = np.maximum.reduce(masks); ys, xs = np.where(m > .4); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1; k = h / (y1 - y0); w = round((x1 - x0) * k); o = []
    for a in masks: i = L(a[y0:y1, x0:x1]).resize((w, h), Image.LANCZOS); c = Image.new('L', (w + pad[0] + pad[2], h + pad[1] + pad[3])); c.paste(i, (pad[0], pad[1])); o.append(A(c.filter(ImageFilter.GaussianBlur(1.6)))) 
    return o
def finish(name, cream, acc, col, lean=12, drips=9, dry=.30, rough=1):
    cream, acc = fit([cream, acc]); h, w = cream.shape; both = np.maximum(cream, acc)
    edge = (noise(w, h, 7, 7) - .5) * .34 * rough + (noise(w, h, 60, 5, lean) - .5) * .30 * rough
    hard = lambda m: np.clip((m + edge * (1 - np.abs(m * 2 - 1) * .6) - .5) * 5 + .5, 0, 1)
    c, a = hard(cream), hard(acc)
    D = Image.new('L', (w, h)); Dd = ImageDraw.Draw(D); ys, xs = np.where((both > .5)[:-1] & ~(both > .5)[1:]); low = [i for i in range(len(xs)) if ys[i] > h * .45]; picks = []
    for i in random.sample(low, len(low)):
        if len(picks) >= drips: break
        x, y = int(xs[i]), int(ys[i])
        if all(abs(x - q[0]) > w / (drips * 1.6) for q in picks) and both[min(h - 1, y + 14), x] < .3: picks.append((x, y))
    Da = Image.new('L', (w, h)); Dda = ImageDraw.Draw(Da)
    for x, y in picks:
        l, r = random.uniform(26, 92), random.uniform(2.6, 4.6); d = Dda if acc[max(0, y - 3), x] > cream[max(0, y - 3), x] else Dd; d.polygon([(x - r * 1.9, y - 5), (x + r * 1.9, y - 5), (x + r * .8, y + l * .5), (x + r * .8, y + l), (x - r * .8, y + l), (x - r * .8, y + l * .5)], fill=255); d.ellipse((x - r * 1.25, y + l - r * 1.6, x + r * 1.25, y + l + r * 1.6), fill=255)
    c = np.maximum(c, A(D.filter(ImageFilter.GaussianBlur(.8)))); a = np.maximum(a, A(Da.filter(ImageFilter.GaussianBlur(.8))))
    streak = noise(w, h, 150, 3.2, lean) * .65 + noise(w, h, 40, 9, lean) * .35; big = noise(w, h, 130, 90); wear = np.clip((streak - (.80 - dry * .22 * (big * 2))) * 9, 0, 1) * np.clip((big - .30) * 3, 0, 1)      # the brush runs dry
    c *= 1 - wear * .92; a *= 1 - wear * .92
    spray = A(L(both).filter(ImageFilter.GaussianBlur(20))); speck = (rng.random((h, w)) < spray * .035).astype(np.float32); speck = A(L(speck).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.7)))
    ink = A(L(np.maximum(c, a)).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(1.6))); ink = np.roll(ink, (4, 3), (0, 1))
    tone = 1 - (noise(w, h, 90, 60) - .5) * .16 - (streak - .5) * .12; C = np.array([238, 231, 212.]) / 255; K = np.array(col) / 255.; rgb = np.zeros((h, w, 3)) + np.array([13, 15, 16.]) / 255; al = ink * .80
    lay = lambda m, k: (rgb * (1 - m[..., None]) + np.clip(k * tone[..., None], 0, 1) * m[..., None], np.maximum(al, m))
    rgb, al = lay(np.maximum(speck * .55 * (acc < .5), 0), C); rgb, al = lay(a, K); rgb, al = lay(c, C)
    Image.fromarray((np.dstack([rgb, al]) * 255).astype(np.uint8), 'RGBA').save(f'{OUT}/{name}.webp', quality=80, method=6); print(name, w, h, os.path.getsize(f'{OUT}/{name}.webp') // 1024, 'KB')
# ---- out of the title art, by colour
def art(p, crop=None, size=None):
    i = Image.open(os.path.join(R, p)).convert('RGBA'); i = i.crop(crop) if crop else i; a = np.asarray(i, np.float32) / 255; return a[..., 0], a[..., 1], a[..., 2], a[..., 3]
sm = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1)
def clean(m, least):                           # drop specks smaller than `least` points
    b = m > .5; h, w = b.shape; seen = np.zeros((h, w), bool); out = m.copy()
    for y0, x0 in zip(*np.where(b)):
        if seen[y0, x0]: continue
        st, pts = [(y0, x0)], []; seen[y0, x0] = True
        while st:
            y, x = st.pop(); pts.append((y, x))
            for v, u in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= v < h and 0 <= u < w and b[v, u] and not seen[v, u]: seen[v, u] = True; st.append((v, u))
        if len(pts) < least: q = np.array(pts); out[q[:, 0], q[:, 1]] = 0
    return np.minimum(out, A(L(out > .25).filter(ImageFilter.MaxFilter(3))))
# ---- drawn: letters as paths of a brush, on a box 1 wide and 1.5 tall
def arc(cx, cy, rx, ry, a, b, n=18): return [(cx + rx * math.cos(math.radians(a + (b - a) * i / n)), cy + ry * math.sin(math.radians(a + (b - a) * i / n))) for i in range(n + 1)]
ROUND = {'S': [arc(.5, .40, .42, .40, -20, -200) + arc(.5, 1.10, .44, .40, -80, 160)], 'I': [[(.5, 0), (.5, 1.5)]], 'L': [[(.1, 0), (.1, 1.5), (.85, 1.5)]], 'E': [[(.88, 0), (.1, 0), (.1, 1.5), (.9, 1.5)], [(.1, .72), (.74, .72)]], 'N': [[(.08, 1.5), (.08, 0), (.92, 1.5), (.92, 0)]], 'T': [[(0, 0), (1, 0)], [(.5, 0), (.5, 1.5)]], 'G': [arc(.52, .75, .46, .75, -38, -330) + [(.95, .80), (.58, .80)]], 'H': [[(.08, 0), (.08, 1.5)], [(.92, 0), (.92, 1.5)], [(.08, .74), (.92, .74)]], 'F': [[(.88, 0), (.1, 0), (.1, 1.5)], [(.1, .72), (.74, .72)]]}
WID = {'I': .42, 'L': .82, 'E': .86, 'F': .82, 'S': .92, 'M': 1.2, 'T': .92}
def word(d, text, x, y, s, w, font, lean=.24, gap=.30, jig=0, rnd=True):
    for ch in text:
        k = WID.get(ch, 1.0); ox, oy = x, y + random.uniform(-jig, jig) * s
        for p in font[ch]:
            q = [(ox + ((u - .5) * (1 if ch != 'I' else 1) + k / 2) * s + (1.5 - v) * s * lean, oy + v * s) for u, v in p]; d.line(q, fill=255, width=int(w), joint='curve')
            if rnd: [d.ellipse((a - w / 2, b - w / 2, a + w / 2, b + w / 2), fill=255) for a, b in (q if len(q) < 8 else (q[0], q[-1]))]
        x += (k + gap) * s
    return x
def night():
    W, Hh = 1700, 1240; c, a = Image.new('L', (W, Hh)), Image.new('L', (W, Hh)); dc, da = ImageDraw.Draw(c), ImageDraw.Draw(a)
    word(dc, 'SILENT', 150, 60, 170, 46, ROUND); word(da, 'NIGHT', 40, 400, 250, 76, ROUND, gap=.26); word(dc, 'SHIFT', 60, 860, 205, 58, ROUND)
    n = Image.new('L', (W, Hh)); word(ImageDraw.Draw(n), 'NIGHT', 40, 400, 250, 14, ROUND, gap=.26); a = L(A(a) * (1 - A(n)))                                   # the tube down the middle of NIGHT, as on the sign
    m = Image.new('L', (W, Hh)); d = ImageDraw.Draw(m); d.ellipse((1270, 60, 1620, 410), fill=255); d.ellipse((1185, 20, 1500, 335), fill=0); h = ImageDraw.Draw(a); h.polygon([(1395, 88), (1470, 10), (1600, 0), (1668, 60), (1648, 150)], fill=255); dc.line([(1385, 100), (1500, 70), (1650, 170)], fill=255, width=46, joint='curve'); dc.ellipse((1640, 40, 1708, 108), fill=255); dc.arc((1520, 215, 1580, 255), 20, 170, fill=0)
    mm = A(m); e = Image.new('L', (W, Hh)); ed = ImageDraw.Draw(e); ed.arc((1512, 180, 1592, 250), 10, 175, fill=255, width=17); ed.arc((1490, 270, 1575, 345), 10, 110, fill=255, width=15); cc = np.maximum(A(c), mm * (1 - A(e)))
    finish('silent-night-shift', cc, np.minimum(A(a), 1 - (A(c) > .5)), (255, 74, 54), lean=14, drips=8)
CUT = {'T': [[(0, .12), (1, .12)], [(.5, .34), (.5, 1.5)]], 'H': [[(.12, 0), (.12, 1.5)], [(.88, 0), (.88, 1.5)], [(.30, .75), (.70, .75)]], 'E': [[(.12, 0), (.12, 1.5)], [(.32, .12), (.94, .12)], [(.32, .75), (.84, .75)], [(.32, 1.38), (.94, 1.38)]], 'M': [[(.02, 1.5), (.02, 0)], [(.20, .10), (.5, .82), (.80, .10)], [(.98, 0), (.98, 1.5)]], 'A': [[(.10, 1.5), (.10, .30), (.30, .12), (.70, .12), (.90, .30), (.90, 1.5)], [(.30, .92), (.70, .92)]], 'C': [[(.94, .12), (.32, .12), (.12, .32), (.12, 1.18), (.32, 1.38), (.94, 1.38)]], 'I': [[(.5, 0), (.5, 1.5)]], 'N': [[(.10, 1.5), (.10, 0)], [(.27, .18), (.73, 1.32)], [(.90, 0), (.90, 1.5)]], 'S': [[(.94, .12), (.12, .12), (.12, .70)], [(.32, .75), (.70, .75)], [(.88, .80), (.88, 1.38), (.06, 1.38)]]}
def machines():
    W, Hh = 2150, 900; c, a = Image.new('L', (W, Hh)), Image.new('L', (W, Hh)); dc, da = ImageDraw.Draw(c), ImageDraw.Draw(a)
    word(da, 'THE', 150, 40, 110, 40, CUT, lean=.12, gap=.34, rnd=False); word(dc, 'MACHINES', 60, 300, 205, 74, CUT, lean=.12, gap=.36, rnd=False)
    for i in range(26): x = 640 + i * 52; da.polygon([(x, 200), (x + 26, 200), (x + 6, 152), (x - 20, 152)], fill=255)                                               # hazard teeth
    g = [(1920 + math.cos(t * math.tau / 80) * (92 if (t // 5) % 2 else 70), 130 + math.sin(t * math.tau / 80) * (92 if (t // 5) % 2 else 70)) for t in range(80)]; dc.polygon(g, fill=255); dc.ellipse((1886, 96, 1954, 164), fill=0)
    for k, x in enumerate(range(120, 2000, 268)): dc.ellipse((x, 700, x + 16, 716), fill=0)
    finish('machines', A(c), A(a), (255, 176, 31), lean=7, drips=9, dry=.45, rough=.8)
CUT.update({'G': [[(.98, .12), (.34, .12), (.12, .34), (.12, 1.16), (.34, 1.38), (.98, 1.38), (.98, .84)], [(.98, .84), (.62, .84)]], 'R': [[(.12, 0), (.12, 1.5)], [(.32, .12), (.78, .12), (.95, .30), (.95, .56), (.78, .74), (.32, .74)], [(.60, .92), (.95, 1.5)]]})
def garage():
    W, Hh = 1900, 900; c, a = Image.new('L', (W, Hh)), Image.new('L', (W, Hh)); dc, da = ImageDraw.Draw(c), ImageDraw.Draw(a)
    word(da, 'THE', 150, 40, 110, 40, CUT, lean=.2, gap=.34, rnd=False); word(dc, 'GARAGE', 60, 300, 215, 78, CUT, lean=.2, gap=.36, rnd=False)
    for x0 in (620, ): [da.line([(x0, 90 + k * 46), (x0 + 1050 - k * 130, 90 + k * 46)], fill=255, width=20) for k in range(3)]                                    # speed lines
    g = [(1660 + math.cos(t / 90 * math.tau) * 92, 700 + 40 + math.sin(t / 90 * math.tau) * 92) for t in range(90)]
    da.line([(60, 730), (1500, 730)], fill=255, width=26); [da.rectangle((90 + i * 120, 704, 126 + i * 120, 756), fill=0) for i in range(12)]
    finish('garage', A(c), A(a), (182, 226, 255), lean=9, drips=8, dry=.45, rough=.8)
HAND = {'S': [[(.95, .12), (.55, -.02), (.10, .22), (.18, .62), (.80, .84), (.92, 1.24), (.45, 1.52), (-.12, 1.36)]], 'T': [[(-.10, .10), (1.12, -.06)], [(.52, .02), (.42, 1.62)]], 'R': [[(.16, -.02), (.06, 1.55)], [(-.06, .08), (.70, -.06), (.98, .32), (.62, .74), (.14, .82)], [(.40, .80), (1.10, 1.58)]], 'A': [[(-.06, 1.58), (.52, -.10), (.98, 1.52)], [(.12, .98), (.92, .90)]], 'Y': [[(.0, -.04), (.50, .70)], [(1.08, -.12), (.30, 1.62)]]}
HAND.update({'G': [[(1.02, .16), (.62, -.06), (.12, .26), (-.02, .86), (.22, 1.42), (.72, 1.52), (1.02, 1.18), (1.02, .84)], [(1.10, .82), (.56, .88)]], 'M': [[(-.04, 1.58), (.10, -.06)], [(.10, -.06), (.52, .92)], [(.52, .92), (1.04, -.10)], [(1.04, -.10), (1.16, 1.54)]], 'E': [[(.14, -.02), (.04, 1.50)], [(-.02, .04), (.96, -.08)], [(.10, .74), (.80, .66)], [(.02, 1.50), (1.00, 1.40)]]})
def curvy(p, n=10): 
    out = []; q = [p[0]] + p + [p[-1]]
    for i in range(1, len(q) - 2): out += [tuple(.5 * (2 * q[i][k] + (q[i + 1][k] - q[i - 1][k]) * t + (2 * q[i - 1][k] - 5 * q[i][k] + 4 * q[i + 1][k] - q[i + 2][k]) * t * t + (3 * q[i][k] - q[i - 1][k] - 3 * q[i + 1][k] + q[i + 2][k]) * t ** 3) for k in (0, 1)) for t in (j / n for j in range(n))]
    return out + [p[-1]]
def strays():
    W, Hh = 1750, 980; c, a = Image.new('L', (W, Hh)), Image.new('L', (W, Hh)); d, e = ImageDraw.Draw(c), ImageDraw.Draw(a); x = 120
    for i, ch in enumerate('STRAYS'):
        s = 235 + (i % 2) * 18; y = 230 + [0, -26, 14, -10, 22, -12][i]
        for p in HAND[ch]:
            q = curvy([(x + u * s * .92 + (1.5 - v) * s * .16, y + v * s) for u, v in p], 40)
            for j, (px, py) in enumerate(q): t = j / (len(q) - 1); dx, dy = (q[min(j + 1, len(q) - 1)][0] - q[max(j - 1, 0)][0]), (q[min(j + 1, len(q) - 1)][1] - q[max(j - 1, 0)][1]); m = 80 * (.62 + .38 * abs(math.sin(math.atan2(dy, dx) + .7))) * (1 - .35 * t ** 4); d.ellipse((px - m / 2 * 1.1, py - m / 2, px + m / 2 * 1.1, py + m / 2), fill=255); q2 = q[max(0, j - 1)]; d.line([q2, (px, py)], fill=255, width=int(m * .9))
        x += s * 1.14
    st = [(1610 + math.cos(-math.pi / 2 + i * math.tau * 2 / 5) * 92, 150 + math.sin(-math.pi / 2 + i * math.tau * 2 / 5) * 92) for i in range(6)]; e.line(st, fill=255, width=20, joint='curve'); e.line(curvy([(90, 760), (620, 700), (1180, 730), (1690, 640), (1500, 735), (900, 800), (420, 830)], 20), fill=255, width=26, joint='curve')
    e.line([(150, 170), (190, 60), (255, 130), (318, 30), (372, 118), (440, 40), (462, 158), (150, 170)], fill=255, width=20, joint='curve')                      # the crown the other titles wear
    finish('strays', A(c), np.minimum(A(a), 1 - A(c)), (255, 122, 208), lean=10, drips=9)
def games():
    W, Hh = 1700, 760; c, a = Image.new('L', (W, Hh)), Image.new('L', (W, Hh)); d, e = ImageDraw.Draw(c), ImageDraw.Draw(a); x = 130
    for i, ch in enumerate('GAMES'):
        s = 262 + [18, -8, 6, -6, 14][i]; y = 170 + [0, -20, 8, -14, -4][i]
        for p in HAND[ch]:
            q = curvy([(x + u * s * .92 + (1.5 - v) * s * .18, y + v * s) for u, v in p], 40)
            for j, (px, py) in enumerate(q): k = j / (len(q) - 1); dx, dy = (q[min(j + 1, len(q) - 1)][0] - q[max(j - 1, 0)][0]), (q[min(j + 1, len(q) - 1)][1] - q[max(j - 1, 0)][1]); m = 100 * (.62 + .38 * abs(math.sin(math.atan2(dy, dx) + .7))) * (1 - .3 * k ** 4); d.ellipse((px - m / 2 * 1.1, py - m / 2, px + m / 2 * 1.1, py + m / 2), fill=255)
        x += s * (1.32 if ch == 'M' else 1.14)
    e.line(curvy([(90, 668), (620, 628), (1180, 640), (1600, 590), (1420, 662), (900, 700)], 20), fill=255, width=28, joint='curve')
    finish('games', A(c), np.minimum(A(a), 1 - A(c)), (255, 157, 60), lean=10, drips=6)
def from_art():
    r, g, b, a = art('korajin/images/korajin/korajin_spiritkeeper_logo.webp', (0, 0, 1200, 597)); cr = sm(g, .42, .58) * a; red = sm(r - g, .30, .45) * sm(r, .5, .65) * (1 - cr) * a; cr[430:, :] = 0; red[430:, :940] = 0; finish('korajin', clean(cr, 60), clean(red, 60), (255, 157, 60), lean=8, drips=5, dry=.2, rough=.6)
    r, g, b, a = art('colinwillow/jax/images/logo_cyanide.webp'); cy = sm(g - r, .15, .40) * sm(g, .35, .55) * a; mg = sm(r - g, .25, .45) * sm(r, .45, .65) * a; cy[425:, 370:850] = 0; mg[425:, 370:850] = 0; finish('cyanide', clean(cy, 300), clean(mg * (1 - cy), 200), (40, 232, 255), lean=14, drips=5, rough=.7)
    r, g, b, a = art('soccer/assets/ui/logo.webp'); li = sm(g - b, .35, .55) * sm(g, .55, .7) * a; cr = sm(np.minimum(np.minimum(r, g), b), .55, .70) * a; pk = sm(r - g, .45, .6) * sm(r, .5, .7) * a; finish('goal-hogs', clean(np.maximum(cr, li), 90), clean(pk * (1 - np.maximum(cr, li)), 900), (255, 36, 112), lean=16, drips=6, rough=.7)
    r, g, b, a = art('portfolio/site/shots/zap-n-clancy-key.webp', (20, 0, 640, 500)); i = Image.new('L', (620, 500)); ImageDraw.Draw(i).polygon([(20, 40), (120, 0), (482, 0), (486, 70), (452, 200), (452, 330), (390, 360), (380, 372), (200, 440), (160, 480), (120, 470), (80, 330), (40, 330)], fill=255); M = A(i)
    wh = sm(np.minimum(np.minimum(r, g), b), .72, .86); yy, xx = np.mgrid[0:500, 0:620]; wh *= yy > np.where(xx < 330, 262, 262 - (xx - 330) * .62); orr = sm(r - b, .35, .55) * sm(r, .6, .75); up = lambda m: A(L(m).resize((1860, 1500), Image.LANCZOS))
    finish('zap-n-clancy', clean(up(wh * M), 500), clean(up(orr * M), 1200), (182, 255, 58), lean=12, drips=5, rough=.8)
ALL = {'art': from_art, 'night': night, 'machines': machines, 'garage': garage, 'strays': strays, 'games': games}
if __name__ == '__main__': [ALL[n]() for n in (sys.argv[1:] or ALL)]
