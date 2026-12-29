# One bay of the carriage, repeated along its length: a rib at x = 0 and everything up to the next one.
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); from bk import *
import bk
W = 2.6                                       # a bay
# THE SECTION: one continuous line from the front lip of the floor, up the back, over, to the front lip of the roof
def section():
    P = [(-2.12, 0.0)]; add = lambda c, r, a0, a1, n: P.extend((c[0] + math.cos(math.radians(a0 + (a1 - a0) * i / n)) * r, c[1] + math.sin(math.radians(a0 + (a1 - a0) * i / n)) * r) for i in range(n + 1))
    add((1.42, .52), .52, -90, 0, 10); add((1.02, 3.24), .86, 0, 90, 16); add((-1.55, 3.55), .55, 90, 158, 9); return P
P = section(); S = [0]
for a, b in zip(P, P[1:]): S.append(S[-1] + math.dist(a, b))
TOT = S[-1]
def at(s):
    s = max(0, min(TOT, s)); i = max(j for j in range(len(S) - 1) if S[j] <= s + 1e-9); t = (s - S[i]) / (S[i + 1] - S[i]); a, b = P[i], P[i + 1]
    lo, hi = max(0, s - .02), min(TOT, s + .02)
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)
def norm(s): a, b = at(max(0, s - .03)), at(min(TOT, s + .03)); d = math.dist(a, b); return ((b[1] - a[1]) / d, -(b[0] - a[0]) / d)   # out of the room
def strip(s0, s1, off, th, x0, x1, **k):      # a skin that follows the section from s0 to s1, `off` outside the line, `th` thick
    n = max(2, int((s1 - s0) / .11)); q = [s0 + (s1 - s0) * i / n for i in range(n + 1)]; q = sorted(set(q + [s for s in S if s0 < s < s1 and (3.4 < s < 4.5 or s > 6.9)]))
    A = [(at(s)[0] + norm(s)[0] * off, at(s)[1] + norm(s)[1] * off) for s in q]; B = [(at(s)[0] + norm(s)[0] * (off + th), at(s)[1] + norm(s)[1] * (off + th)) for s in q]
    k.setdefault('bevel', .008); return prism(A + B[::-1], x0, x1, **k)
F1 = 3.54; W0 = F1 + .817; W1 = W0 + 2.72; C0 = W1 + 1.351; C1 = C0 + 2.57   # end of floor, wall from W0 to W1, ceiling from C0 to C1
wz = lambda s: .52 + (s - W0)

def build():
    a, b = .13, W - .13
    # the rib: a deep arch with a slot cut down its face, and a thinner one behind it
    strip(.03, TOT - .03, -.055, .30, -.085, .085, bevel=.018, seg=2); strip(F1 + .3, TOT - .1, -.075, .03, -.05, .05, bevel=.008)
    for s in [x * .29 + F1 + .55 for x in range(20)]:
        if s < TOT - .2:
            y, z = at(s); n = norm(s); v = (y - n[0] * .078, z - n[1] * .078); box(0, v[0], v[1], .036, .075, .02, Matrix.Rotation(math.atan2(n[1], n[0]) + math.pi / 2, 4, 'X'), bevel=.006)
    # floor: three long boards, a sunk channel, gratings front and back
    for s0, s1 in ((.62, 1.42), (1.45, 2.25), (2.28, 3.02)): strip(s0, s1, 0, .06, a - .035, b + .035, bevel=.009)
    strip(.05, 3.5, .075, .06, a - .04, b + .04, bevel=0)
    for i in range(31): x = a + (i + .5) * (b - a) / 31; box(x, -2.12 + .37, -.012, .034, .36, .03, bevel=.005, seg=1); box(x, 1.12, -.012, .034, .3, .03, bevel=.005, seg=1)
    strip(.0, .115, 0, .19, -.09, W - .09, bevel=.03, seg=3)                                   # the lip
    strip(.128, .15, .012, .02, a, b, m='a', bevel=0)
    # the corner and the lower wall: louvres, a hatch, screws
    strip(F1 + .06, W0 - .02, .01, .05, a, b); 
    for i in range(9): s = W0 + .04 + i * .056; strip(s, s + .03, .005 + (i % 2) * 0, .05, a + .02, a + 1.28, bevel=.007, seg=1)
    strip(W0, W0 + .56, .07, .03, a, b, bevel=0)
    y = at(W0 + .2)[0]; plate(rrect(1.98, wz(W0 + .27), .86, .5, .06), [], y + .0, y + .06, bevel=.012); plate(rrect(1.98, wz(W0 + .27), .66, .3, .04), [rrect(1.98, wz(W0 + .27), .61, .25, .03)], y - .008, y + .02, bevel=.003, seg=1)
    for sx in (-.39, .39):
        for sz in (-.21, .21): bolt(1.98 + sx, y, wz(W0 + .27) + sz)
    for i in range(5): box(1.86 + i * .05, y - .002, wz(W0 + .27), .022, .016, .16, bevel=.004, seg=1)
    tube([(2.2, y - .0, .66), (2.2, y - .05, .67), (2.2, y - .05, .91), (2.2, y, .92)], .011)
    # the window: a wide opening with a stepped gasket
    cx, zc, w, h = W / 2, 2.17, 2.16, 1.78; hole = rrect(cx, zc, w, h, .4, 8)
    plate([(a, wz(W0 + .59)), (b, wz(W0 + .59)), (b, wz(W1)), (a, wz(W1))], [rrect(cx, zc, w + .16, h + .16, .48, 8)], y, y + .08, bevel=.01)
    plate(rrect(cx, zc, w + .13, h + .13, .46, 8), [hole], y - .035, y + .12, bevel=.016, seg=3); plate(rrect(cx, zc, w - .012, h - .012, .394, 8), [rrect(cx, zc, w - .07, h - .07, .365, 8)], y + .03, y + .09, bevel=.006)
    plate(rrect(cx, zc, w - .085, h - .085, .36, 8), [rrect(cx, zc, w - .105, h - .105, .35, 8)], y + .05, y + .07, m='a', bevel=0)
    for i in range(8): bolt(cx - .84 + i * .24, y - .035, zc + h / 2 + .034, .011); bolt(cx - .84 + i * .24, y - .035, zc - h / 2 - .034, .011)
    # a rail on standoffs under the glass
    z = 1.18; tube([(-.02, y - .13, z), (W + .02, y - .13, z)], .021, 10)
    for x in (.34, W - .34): tube([(x, y, z - .05), (x, y - .07, z - .045), (x, y - .13, z)], .012); lathe([(.034, 0), (.034, -.012), (.02, -.018), (0, -.018)], (x, y, z - .05), 'y', 14)
    # the shoulder: a smooth cove, then a run of fins
    strip(W1 + .03, W1 + .62, .0, .05, a, b); strip(W1 + .65, C0 - .02, .03, .04, a, b, bevel=.004)
    for i in range(34): x = a + (i + .5) * (b - a) / 34; strip(W1 + .69, C0 - .06, -.012, .05, x - .011, x + .011, bevel=.004, seg=1)
    # the ceiling: panels, two light troughs, slots, pipework, cable tray
    strip(C0 + .02, C0 + .62, 0, .05, a, b); strip(C0 + .64, C0 + .665, .02, .03, a, b, bevel=0); strip(C0 + .80, C0 + 1.5, 0, .05, a, b); strip(C0 + 1.66, C1 - .1, 0, .05, a, b); strip(C0, C1, .075, .04, a - .03, b + .03, bevel=0)
    strip(C0 + .69, C0 + .775, .02, .02, a + .08, b - .08, m='l', bevel=0); strip(C0 + 1.53, C0 + 1.62, .02, .02, a + .08, b - .08, m='l', bevel=0)
    for i in range(12): yy = at(C0 + 1.15)[0]; plate_x = a + .3 + i * .16; box(plate_x, yy, 4.088, .06, .34, .03, bevel=.01, seg=1)
    for k, (yy, r) in enumerate(((.62, .034), (.52, .022), (.455, .022))):
        tube([(-.02, yy, 3.97), (W + .02, yy, 3.97)], r, 10)
        for x in (.5, 1.35, 2.1): lathe([(r, -.02), (r + .012, -.018), (r + .012, .018), (r, .02)], (x, yy, 3.97), 'x', 12); box(x, yy, 4.03, .022, .022, .09)
    for x in (.9, 1.75): tube(bez((x, .62, 3.97), (x + .02, .3, 3.86), (x + .1, .1, 3.98), (x + .12, .02, 4.09), n=12), .012, 6)
    # the front lip of the roof: a bull-nose with the track the shutters hang from
    strip(C1 + .02, TOT, -.02, .16, -.09, W - .09, bevel=.03, seg=3); 
    for i in range(26): x = a + (i + .5) * (b - a) / 26; strip(C1 - .07, C1 + .0, .0, .03, x - .017, x + .017, bevel=.004, seg=1)
    # underneath: the sole bar, a skirt with louvres, boxes and pipes
    box(W / 2, -1.98, -.31, W, .10, .2, bevel=.012); box(W / 2, -1.9, -.62, W * .92, .12, .4, bevel=.03, seg=3)
    for i in range(16): box(.42 + i * .075, -1.965, -.62, .03, .03, .28, bevel=.006, seg=1)
    box(2.02, -1.97, -.62, .56, .05, .3, bevel=.02); [bolt(2.02 + sx, -1.995, -.62 + sz) for sx in (-.24, .24) for sz in (-.11, .11)]
    tube([(-.02, -2.0, -.46), (W + .02, -2.0, -.46)], .018, 8); tube([(-.02, -1.85, -.88), (W + .02, -1.85, -.88)], .03, 8)
    strip(.1, 3.5, .15, .08, -.0, W, bevel=0); strip(C0 - .3, C1, .14, .05, -.0, W, bevel=0)                   # the outer skins, so no light leaks
    return join()
def key(): return [area((W / 2, -6.5, 6.2), (W / 2, .2, .8), 9, 420, 3), area((W / 2, -5, 1.0), (W / 2, 1, 1.8), 8, 34, 1.5), area((W / 2, 4.5, 3.4), (W / 2, -1, .2), 7, 150, 2.4)]
if __name__ == '__main__':
    reset(); o = build(); print('TRIS', sum(len(p.vertices) - 2 for p in o.data.polygons), flush=True)
    if 'look' in sys.argv: key(); emit(bk.LIT, 5); emit(bk.ACC, 2); preview(o, '/tmp/claude-0/s/955146957699/scratchpad/mod.png', (W / 2 + 1.2, -8.2, 2.3), (W / 2, 0, 1.7), 34, tile=W)
    else: bake(o, 'module', 2048, 40, W, key)
