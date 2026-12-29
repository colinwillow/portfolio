# Everything on the train that is not a bay: portals, bogies, shutters, seats, and one centrepiece per game.
#   python parts.py <name> [look]
import sys, os; sys.path.insert(0, os.path.dirname(__file__)); from bk import *
import bk, module as M
R = lambda a, ax='Y': Matrix.Rotation(a, 4, ax)
def soft(c=(0, 0, 1.2), k=1): return [area((c[0] - 1, -5.5, 5.4), c, 6, 330 * k, 3), area((c[0] + 3, -4, 1.4), c, 5, 40 * k, 2), area((c[0], 3.2, 3.6), c, 5, 130 * k, 2)]
def ring(cx, cz, r0, r1, y0, y1, n=64, **k): return plate(circle(cx, cz, r1, n), [circle(cx, cz, r0, n)], y0, y1, **k)

def portal():                                 # the end of a car: a deep stepped doorway you look through
    out = [(y, z) for y, z in M.P]; o2 = [(-2.12, -.2), (1.62, -.2), (2.16, .4), (2.16, 3.3), (1.2, 4.36), (-1.7, 4.36), (-2.2, 3.7)]
    def lay(x0, x1, dw, dh, r, **k): slab([[Vector((0, y, z)) for y, z in rg] for rg in (o2, rrect(-.05, dh / 2 + .06, dw, dh, r, 8))], Vector((x0, 0, 0)), Vector((x1, 0, 0)), **k)
    lay(-.09, .02, 2.1, 3.0, .5, bevel=.014, seg=2); lay(.02, .13, 1.92, 2.9, .44, bevel=.014, seg=2); lay(.13, .24, 1.74, 2.8, .38, bevel=.02, seg=2)
    ringp = lambda x, w, h, r, rad, **k: tube([(x, y, z) for y, z in rrect(-.05, h / 2 + .06, w, h, r, 8)], rad, 6, True, **k); ringp(-.095, 2.14, 3.04, .52, .012, m='a'); ringp(-.1, 2.3, 3.2, .58, .02)
    for i in range(9): box(-.1, -1.62 - (i % 3) * .1, .5 + (i // 3) * .11, .02, .06, .07, bevel=.006)
    return join()
def bogie():                                  # one wheel set's frame: sideframes, springs, dampers, pipes
    for sy in (-1, 1):
        y = sy * 1.62; prism_x = [(-1.35, -.78), (-1.2, -.6), (-.55, -.56), (-.36, -.7), (.36, -.7), (.55, -.56), (1.2, -.6), (1.35, -.78), (1.2, -.94), (.62, -.92), (.4, -1.02), (-.4, -1.02), (-.62, -.92), (-1.2, -.94)]
        plate(prism_x, [circle(-.95, -.78, .1, 20), circle(.95, -.78, .1, 20)], y - .07, y + .07, bevel=.022, seg=2)
        for x in (-.95, .95): lathe([(.16, -.06), (.16, .05), (.13, .1), (.05, .12), (0, .12)] if sy > 0 else [(.16, .06), (.16, -.05), (.13, -.1), (.05, -.12), (0, -.12)], (x, y + sy * .06, -.78), 'y', 28); [bolt(x + math.cos(a) * .115, y + sy * .165, -.78 + math.sin(a) * .115, .014, 'y', sy) for a in (i * math.tau / 6 for i in range(6))]
        for x in (-.2, 0.2): tube([(x + math.cos(t) * .075, y + sy * .02 + math.sin(t) * .075, -.68 + t / math.tau * .075) for t in (i / 12 * math.tau for i in range(12 * 5))], .017, 6); lathe([(.1, -.03), (.1, 0), (0, 0)], (x, y + sy * .02, -.66), 'z', 20); lathe([(0, 0), (.1, 0), (.1, .03), (0, .03)], (x, y + sy * .02, -.3), 'z', 20)
        tube([(-.55, y + sy * .1, -.62), (-.8, y + sy * .12, -.34)], .035, 10); tube([(-.68, y + sy * .11, -.48), (-.86, y + sy * .125, -.28)], .022, 10); tube([(.55, y + sy * .1, -.62), (.8, y + sy * .12, -.34)], .035, 10); tube([(.68, y + sy * .11, -.48), (.86, y + sy * .125, -.28)], .022, 10)
        tube(bez((-1.3, y + sy * .09, -.7), (-.7, y + sy * .16, -.5), (.7, y + sy * .16, -.95), (1.3, y + sy * .09, -.68), n=20), .014, 6)
    box(0, 0, -.5, .5, 3.1, .2, bevel=.05, seg=2); return join()
def wheel():
    n = 40; lathe([(.05, -.1), (.12, -.1), (.13, -.05), (.33, -.03), (.36, -.06), (.44, -.06), (.44, .035), (.49, .05), (.49, .075), (.36, .075), (.33, .03), (.13, .05), (.12, .1), (.05, .1)], n=n, axis='y', bevel=0)
    for i in range(8): a = i / 8 * math.tau; box(math.cos(a) * .23, 0, math.sin(a) * .23, .2, .1, .035, R(-a), bevel=.01)
    lathe([(.07, -.14), (.07, .14)], n=16, axis='y'); lathe([(0, -.15), (.06, -.15), (.07, -.14)], n=16, axis='y'); [bolt(math.cos(a) * .095, -.1, math.sin(a) * .095, .012) for a in (i * math.tau / 6 for i in range(6))]; return join()
def bench():                                  # a cantilevered seat for two
    w = 1.75; prof = [(.62, .44), (.0, .42), (-.02, .47), (.0, .52), (.5, .5), (.66, .58), (.76, 1.12), (.83, 1.13), (.86, 1.08), (.76, .5)]
    for x0, x1 in ((-w / 2, -.02), (.02, w / 2)): prism(prof, x0, x1, bevel=.018, seg=2)
    for x in (-w / 2 - .03, w / 2 + .03): prism([(.1, .4), (.8, .4), (.9, 1.0), (.8, 1.0), (.68, .74), (.16, .74), (.1, .69)], x - .022, x + .022, bevel=.012, seg=2)
    tube([(-w / 2, .56, .4), (w / 2, .56, .4)], .03, 10)
    for x in (-.55, .55): prism([(.3, .42), (.62, .42), (.9, .1), (.9, .0), (.8, .0)], x - .03, x + .03, bevel=.012, seg=2)
    box(0, .06, .41, w - .2, .02, .012, m='a'); return join()

def nose():                                   # the front of the train, and turned round, the back of it
    def ringat(t):                             # t = 0 at the tip, 1 where it meets the first car
        k = 1 - (1 - t) ** 2.3; w = .32 + 1.86 * k ** .8; top = .45 + 3.88 * (1 - (1 - t) ** 1.9); bot = -.55 - .35 * min(1, t * 3); n = 40; P = []
        for i in range(n):
            a = i / n * math.tau; c, s_ = math.cos(a), math.sin(a); e = .42 + .1 * (1 - t); f = lambda v: math.copysign(abs(v) ** (2 * e), v); P.append((f(c) * w, (top + bot) / 2 + f(s_) * (top - bot) / 2))
        return P
    X = lambda t: -7.8 + 7.7 * t
    def shellp(t0, t1, off=0, n=10, **k):
        bm = bmesh.new(); R_ = []
        for j in range(n + 1): t = t0 + (t1 - t0) * j / n; R_.append([bm.verts.new((X(t), y * (1 - off), .9 + (z - .9) * (1 - off))) for y, z in ringat(t)])
        for i in range(n):
            for j in range(40): bm.faces.new((R_[i][j], R_[i + 1][j], R_[i + 1][(j + 1) % 40], R_[i][(j + 1) % 40]))
        inner = [[bm.verts.new((v.co.x, v.co.y * .965, .9 + (v.co.z - .9) * .965)) for v in r] for r in (R_[0], R_[-1])]
        for r, q in zip((R_[0], R_[-1]), inner): [bm.faces.new((r[j], r[(j + 1) % 40], q[(j + 1) % 40], q[j])) for j in range(40)]
        return obj(bm, **k)
    cuts = [0, .13, .30, .46, .62, .78, .92, 1]
    for a, b in zip(cuts, cuts[1:]): shellp(a + .004, b - .004, bevel=.018, seg=2)
    shellp(0, .999, .03, 30)
    bm = bmesh.new(); bm.faces.new([bm.verts.new((X(0) + .02, y, z)) for y, z in ringat(0)]); obj(bm)
    def on(t, fz):                             # a point on the skin, at a fraction up its side
        P = ringat(t); i = int(fz * 40) % 40; return Vector((X(t), P[i][0], P[i][1]))
    for m, lo, r in (('a', 38, .016), (None, 2, .03), (None, 36, .03)):
        for flip in (0, 1): tube([on(.02 + .97 * j / 30, ((lo if not flip else (60 - lo) % 40) / 40)) for j in range(31)], r, 6, m=m)
    for sy in (-1, 1): lathe([(.0, .02), (.1, .02), (.13, 0), (.15, -.02), (.15, -.1)][::-1], (X(0) - .02, sy * .16, .1), 'x', 24, m='l')
    for k in range(5): t = .34 + k * .03; tube([on(t, (14 + j) / 40) for j in range(13)], .014, 6)
    box(-3.6, 0, -.75, 6.2, 3.0, .3, bevel=.06, seg=2); return join()

def pendant():                                # a works lamp on a cord; the origin is where it hangs from
    tube([(0, 0, 0), (0, 0, -.42)], .012, 6); lathe([(0, .0), (.06, .0), (.06, -.03), (0, -.03)], axis='z', n=20)
    lathe([(0, -.40), (.05, -.41), (.055, -.50), (.085, -.52), (.10, -.56), (.33, -.74), (.35, -.79), (.335, -.79), (.315, -.745), (.09, -.58), (0, -.56)], axis='z', n=36, bevel=.004)
    lathe([(0, -.60), (.05, -.61), (.085, -.68), (.08, -.74), (.04, -.78), (0, -.785)], axis='z', n=20, m='l')
    for i in range(3): a = i * math.tau / 3; tube(bez((math.cos(a) * .11, math.sin(a) * .11, -.6), (math.cos(a) * .15, math.sin(a) * .15, -.75), (math.cos(a) * .06, math.sin(a) * .06, -.84), (0, 0, -.85), n=8), .007, 5)
    return join()
def pillar():                                 # a riveted steel column on the platform, with its cables and a bulkhead lamp
    for y in (-.16, .16): box(0, y, 2.5, .42, .035, 4.7, bevel=.008)
    box(0, 0, 2.5, .035, .32, 4.7, bevel=.006); prism([(-.34, 0), (.34, 0), (.34, .16), (.26, .26), (-.26, .26), (-.34, .16)], -.34, .34, bevel=.02, seg=2)
    for z in (.62, 1.9, 3.2, 4.3): box(0, -.19, z, .46, .025, .2, bevel=.008); [bolt(x, -.205, z + dz, .02) for x in (-.18, -.06, .06, .18) for dz in (-.055, .055)]
    for i in range(22): [bolt(sx * .17, -.18, .85 + i * .16, .013) for sx in (-1, 1)]
    for k, (x, r) in enumerate(((.27, .03), (.335, .018), (.375, .018))): tube([(x, .02, .3), (x, .02, 4.8)], r, 8); [lathe([(r, -.02), (r + .012, -.016), (r + .012, .016), (r, .02)], (x, .02, z), 'z', 10) for z in (1.1, 2.4, 3.7)]
    for sx in (-1, 1): prism([(-.05, 4.0), (-.05, 4.7), (-1.0, 4.7), (-1.0, 4.62), (-.2, 4.35)], sx * .13 - .02, sx * .13 + .02, bevel=.01)
    box(-.0, -.25, 2.72, .2, .1, .34, bevel=.03, seg=2); lathe([(0, 0), (.07, 0), (.085, -.02), (.07, -.09), (0, -.11)], (0, -.3, 2.72), 'y', 20, m='l'); [tube([(-.09, -.3, 2.72 + d), (0, -.43, 2.72 + d), (.09, -.3, 2.72 + d)], .008, 5) for d in (-.05, .05)]
    box(0, -.21, 1.42, .34, .02, .5, bevel=.01); box(0, -.222, 1.42, .28, .01, .44, bevel=.004); return join()

# ---- the centrepieces ----
def korajin():                                # a moon gate: a lattice ring held in jointed timber
    cz = 1.95; ring(0, cz, 1.36, 1.5, -.12, .12, 72, bevel=.014, seg=2); ring(0, cz, 1.3, 1.36, -.06, .06, 72, bevel=.006); ring(0, cz, 1.53, 1.62, -.05, .05, 72, bevel=.008); tube([(math.cos(a) * 1.29, -.0, cz + math.sin(a) * 1.29) for a in (i / 72 * math.tau for i in range(72))], .012, 6, True, m='a')
    r = 1.3                                    # the lattice: kumiko, denser toward the edge
    for i in range(-11, 12):
        d = i * .115
        if abs(d) < r: h = math.sqrt(r * r - d * d); inner = math.sqrt(max(0, .78 ** 2 - d * d))
        for sgn in ((1, -1) if inner > 0 else (0,)):
            lo, hi = (sgn * inner, sgn * h) if sgn else (-h, h)
            L = abs(hi - lo); c = (lo + hi) / 2; w = .02 if i % 3 else .034
            box(d, 0, cz + c, w, .05, L, bevel=.004); box(c, .012, cz + d, L, .04, w, bevel=.004)
    ring(0, cz, .76, .81, -.05, .05, 56, bevel=.008)
    for sx in (-1, 1):                         # posts, and the stacked brackets under the beam
        lathe([(.2, 0), (.2, .1), (.15, .16), (.125, .22), (.11, 3.4), (.13, 3.46)], (sx * 1.86, 0, 0), 'z', 28)
        for k in range(4): box(sx * 1.86, 0, 3.02 + k * .13, .3 + k * .17, .16 - (k % 2) * .05, .07, bevel=.014, seg=2); box(sx * 1.86, 0, 3.02 + k * .13, .13, .26 + k * .15, .07, bevel=.014, seg=2); [box(sx * 1.86 + e * (.12 + k * .085), 0, 3.075 + k * .13, .075, .1, .05, bevel=.01) for e in (-1, 1)]
    for z, w, d, lift in ((3.56, 5.0, .2, .1), (3.7, 5.5, .3, .16), (3.8, 5.8, .4, .22)):
        n = 28; top = [(-w / 2 + w * i / n, z + lift * abs(2 * i / n - 1) ** 3) for i in range(n + 1)]; plate([(x, q) for x, q in top] + [(x, q + .085) for x, q in top[::-1]], [], -d / 2, d / 2, bevel=.012)
    box(0, 0, 2.98 + .28, 4.3, .1, .13, bevel=.014); box(0, 0, .03, 4.1, .5, .06, bevel=.02); return join()
def cyanide():                                # a reactor: rings inside rings, and four arms folded over it
    cz = 2.0; random.seed(4); ring(0, cz, 1.32, 1.5, -.1, .1, 72, bevel=.012, seg=2)
    for i in range(24): a0 = i / 24 * math.tau + .02; a1 = a0 + math.tau / 24 - .04; q = [a0 + (a1 - a0) * j / 4 for j in range(5)]; r0, r1 = (1.53, 1.74) if i % 4 else (1.53, 1.86); plate([(math.cos(a) * r1, cz + math.sin(a) * r1) for a in q] + [(math.cos(a) * r0, cz + math.sin(a) * r0) for a in q[::-1]], [], -.08 - (i % 3 == 0) * .05, .08, bevel=.012)
    for i in range(48): a = i / 48 * math.tau; box(math.cos(a) * 1.41, -.11, cz + math.sin(a) * 1.41, .1, .04, .03, R(-a), bevel=.006)
    for i in range(36): a = i / 36 * math.tau; box(math.cos(a) * 1.2, 0, cz + math.sin(a) * 1.2, .17, .1, .022, R(-a - .35), bevel=.005)
    ring(0, cz, .98, 1.09, -.09, .09, 64, bevel=.012, seg=2); ring(0, cz, .93, .955, -.04, .04, 64, m='a'); ring(0, cz, .74, .9, -.05, .07, 6, bevel=.014, seg=2)
    for i in range(6): a = (i + .5) / 6 * math.tau; bolt(math.cos(a) * .8, -.05, cz + math.sin(a) * .8, .03); tube(bez((math.cos(a) * 1.05, .05, cz + math.sin(a) * 1.05), (math.cos(a) * 1.3, .4, cz + math.sin(a) * 1.3), (math.cos(a + .3) * 1.7, .5, cz + math.sin(a + .3) * 1.7), (math.cos(a + .35) * 1.66, .06, cz + math.sin(a + .35) * 1.66), n=18), .035, 8); tube(bez((math.cos(a) * .95, .05, cz + math.sin(a) * .95), (math.cos(a) * 1.2, .5, cz + math.sin(a) * 1.2), (math.cos(a + .4) * 1.6, .6, cz + math.sin(a + .4) * 1.6), (math.cos(a + .5) * 1.6, .06, cz + math.sin(a + .5) * 1.6), n=18), .016, 6)
    for sx in (-1, 1): arm(sx * 2.0, .1, 4.0, sx)
    for sx in (-1, 1): prism([(-.35, 0), (.35, 0), (.18, .5), (-.18, .5)], sx * .95 - .1, sx * .95 + .1, bevel=.02, seg=2)
    box(0, 0, .04, 2.6, .8, .08, bevel=.03, seg=2); return join()
def arm(x, y, z, s, reach=1.0):               # a ceiling-hung surgical arm
    J = lambda c, r, w: (lathe([(0, -w), (r * .8, -w), (r, -w * .8), (r, w * .8), (r * .8, w), (0, w)], c, 'y', 28), lathe([(0, -w - .015), (r * .5, -w - .015), (r * .55, -w)], c, 'y', 20))
    a, b, c, d = (x, y, z - .25), (x + s * .28, y - .1, z - .95), (x - s * .5 * reach, y - .25, z - 1.35), (x - s * .72 * reach, y - .3, z - 1.72)
    lathe([(0, .02), (.24, .02), (.24, -.06), (.16, -.1), (.13, -.26), (0, -.26)], (x, y, z), 'z', 28)
    for p, q, r in ((a, b, .075), (b, c, .06), (c, d, .04)):
        P, Q = Vector(p), Vector(q); tube([P, P.lerp(Q, .12), P.lerp(Q, .16), P.lerp(Q, .84), P.lerp(Q, .88), Q], lambda t: r * (1.25 if t < .3 or t > .7 else .9), 14); o = (Q - P).cross(Vector((0, 1, 0))).normalized() * r * 1.5; tube([P + o, Q + o], .016, 8); tube([P.lerp(Q, .2) + o, P.lerp(Q, .6) + o], .026, 10)
    J(a, .13, .11); J(b, .15, .12); J(c, .115, .1); J(d, .075, .07)
    for e in (-1, 0, 1): tube(bez(d, (d[0] + e * .1, d[1], d[2] - .08), (d[0] + e * .1, d[1], d[2] - .16), (d[0] + e * .03, d[1] - .02, d[2] - .25), n=8), lambda t: .02 - .012 * t, 6)
    tube(bez(a, (a[0] - s * .3, y + .3, a[2] - .2), (b[0] - s * .1, y + .2, b[2] - .1), c, n=20), .018, 6); lathe([(.05, 0), (.05, -.012), (0, -.012)], (d[0], d[1] - .07, d[2]), 'y', 20, m='a')
def machines():                               # an assembly gantry: a track, two arms, a turntable
    for y in (-.1, .3): box(0, y, 3.86, 7.4, .09, .13, bevel=.02, seg=2)
    for i in range(38): box(-3.6 + i * .195, .1, 3.86, .035, .34, .05, R(.5, 'Z'), bevel=.006)
    for x in (-2.5, 2.5): box(x, .1, 3.76, .62, .6, .14, bevel=.03, seg=2); arm(x, .05, 3.7, -1 if x > 0 else 1, 1.1)
    lathe([(0, .16), (1.18, .16), (1.24, .13), (1.24, .1), (1.3, .1), (1.34, .06), (1.34, 0)], (0, -.3, 0), 'z', 72); lathe([(1.245, .098), (1.262, .098), (1.262, .118), (1.245, .118)], (0, -.3, 0), 'z', 72, m='a')
    for i in range(40): a = i / 40 * math.tau; box(math.cos(a) * .98, -.3 + math.sin(a) * .98, .165, .2, .02, .014, R(a, 'Z'))
    for r in (.3, .62): lathe([(r, .158), (r + .012, .17), (r + .024, .158)], (0, -.3, 0), 'z', 64)
    for sx in (-1, 1):
        for k in range(3): box(sx * (3.25 + k * .0), .62, .35 + k * .52, .74, .5, .48, bevel=.03, seg=2); [box(sx * 3.25 - .24 + i * .08, .365, .35 + k * .52, .035, .02, .28, bevel=.004) for i in range(5)]; bolt(sx * 3.25 + .28, .37, .5 + k * .52, .02); box(sx * 3.25 + .25, .366, .28 + k * .52, .1, .012, .02, m='a')
    return join()
def garage():                                 # a workshop wall: tools on a board, a tyre rack, drawers, an engine on a hoist
    box(0, .5, 1.55, 6.6, .06, 2.3, bevel=.02, seg=2)
    for i in range(33): box(-3.2 + i * .2, .462, 1.86, .012, .012, 1.5)
    for sx in (-1, 1): box(sx * 3.36, .42, 1.55, .12, .22, 3.0, bevel=.025, seg=2); [bolt(sx * 3.36, .3, .3 + k * .5, .022) for k in range(6)]
    for k in range(9):                        # spanners, hung in order of size
        x, h = -2.95 + k * .17, .62 - k * .045; tube([(x, .43, 2.42), (x, .43, 2.42 - h)], .017, 8); lathe([(.026, 0), (.052, 0), (.052, .026), (.026, .026)], (x, .415, 2.45), 'y', 16); lathe([(.03, 0), (.058, 0), (.058, .026), (.03, .026)], (x, .415, 2.39 - h), 'y', 6)
    for k in range(5): x = -1.2 + k * .2; tube([(x, .43, 2.44), (x, .43, 2.06)], .013, 8); lathe([(.03, 0), (.036, .03), (.036, .15), (.024, .19)], (x, .43, 2.26), 'z', 10)
    for k in range(6):                        # belts and hoses on hooks
        x = .05 + (k % 3) * .52; z = 2.28 - (k // 3) * .62; r = .19 - .02 * (k % 3); tube([(x + math.cos(a / 28 * math.tau) * r, .42 - .012 * (a % 2), z + math.sin(a / 28 * math.tau) * r * 1.12) for a in range(28)], .018, 8, closed=True); lathe([(0, 0), (.03, 0), (.03, .1), (0, .1)], (x, .36, z + r * 1.05), 'y', 12)
    for k in range(3):                        # tyres
        for j in range(2):
            x, z = 1.86 + j * .82, .62 + k * .78; lathe([(.22, -.12), (.34, -.13), (.375, -.09), (.375, .09), (.34, .13), (.22, .12)], (x, .22, z), 'y', 40)
            for i in range(26): a = i / 26 * math.tau; box(x + math.cos(a) * .378, .22, z + math.sin(a) * .378, .03, .2, .034, R(-a), bevel=.006)
            lathe([(.05, -.05), (.12, -.05), (.21, -.09), (.225, -.09), (.225, .09), (.05, .06)], (x, .22, z), 'y', 28); [tube([(x, .16, z), (x + math.cos(a) * .2, .14, z + math.sin(a) * .2)], .018, 6) for a in [q * math.tau / 5 + k for q in range(5)]]
        tube([(1.42, .22, .2 + k * .78), (3.1, .22, .2 + k * .78)], .022, 10)
    for d in range(4):                        # the drawers
        box(-2.15, .1, .2 + d * .23, 1.7, .62, .2, bevel=.018, seg=2); box(-2.15, -.225, .25 + d * .23, 1.3, .03, .022, bevel=.008); box(-1.42, -.217, .17 + d * .23, .1, .012, .02, m='a')
    box(-2.15, .1, 1.03, 1.82, .7, .06, bevel=.015, seg=2); box(-2.5, .02, 1.12, .3, .16, .12, bevel=.02, seg=2); box(-2.2, .02, 1.14, .14, .16, .16, bevel=.02, seg=2); tube([(-2.05, -.1, 1.14), (-2.05, .16, 1.14)], .012, 8)
    for y in (-.25,): box(0, y, 3.72, 7.2, .12, .16, bevel=.02, seg=2)                                     # the hoist and its engine
    box(.1, -.25, 3.55, .5, .26, .2, bevel=.03, seg=2); [lathe([(.05, -.03), (.07, -.03), (.07, .03), (.05, .03)], (.1 + s * .16, -.25, 3.66), 'y', 18) for s in (-1, 1)]
    for i in range(15): tube([(.1 + math.cos(a / 12 * math.tau) * (.020 if i % 2 else .006), -.25 + math.cos(a / 12 * math.tau) * (.006 if i % 2 else .020), 3.42 - i * .052 + math.sin(a / 12 * math.tau) * .036) for a in range(12)], .007, 6, closed=True)
    box(.1, -.25, 2.30, .62, .5, .34, bevel=.05, seg=3)
    for s in (-1, 1):
        box(.1 + s * .26, -.25, 2.54, .24, .5, .26, R(s * .72), bevel=.03, seg=2); box(.1 + s * .36, -.25, 2.64, .2, .46, .07, R(s * .72), bevel=.02, seg=2)
        for k in range(3): tube(bez((.1 + s * .36, -.42 + k * .17, 2.46), (.1 + s * .62, -.42 + k * .17, 2.46), (.1 + s * .60, -.40 + k * .12, 2.1), (.1 + s * .46, -.25, 1.98), n=12), .028, 10)
        tube([(.1 + s * .46, -.5, 1.98), (.1 + s * .46, .05, 1.98)], .042, 12); tube([(.1 + s * .2, -.25, 2.66), (.1, -.25, 2.72)], .012, 8)
    lathe([(0, -.07), (.16, -.07), (.17, -.05), (.17, 0), (0, 0)], (.1, -.5, 2.3), 'y', 32); lathe([(0, -.05), (.07, -.05), (.07, 0), (0, 0)], (.36, -.5, 2.42), 'y', 24)
    return join()
def goalhogs():                               # the goal, as a tensioned structure; and the square spiral
    w, h, d = 4.4, 2.75, 1.05; T = lambda pts, r, **k: tube(pts, r, 14, **k); c = .22
    T([(-w / 2, 0, 0)] + bez((-w / 2, 0, h - c), (-w / 2, 0, h), (-w / 2 + c, 0, h), n=8) + bez((w / 2 - c, 0, h), (w / 2, 0, h), (w / 2, 0, h - c), n=8) + [(w / 2, 0, 0)], .065)
    for s in (-1, 1): T(bez((s * w / 2, .02, h - .1), (s * w / 2, d * .6, h - .1), (s * w / 2, d, h * .5), (s * w / 2, d, .03), n=16), .032); T([(s * w / 2, 0, .03), (s * w / 2, d, .03)], .032); lathe([(.13, 0), (.13, .03), (.085, .06), (.08, .2)], (s * w / 2, 0, 0), 'z', 24); [lathe([(.066, -.05), (.078, -.045), (.078, .045), (.066, .05)], (s * w / 2, 0, z), 'z', 20) for z in (.9, 1.7)]
    T([(-w / 2, d, .03), (w / 2, d, .03)], .032); T([(-w / 2, d * .52, h - .16), (w / 2, d * .52, h - .16)], .02)
    pt = lambda u, v: Vector((-w / 2 + w * u, 0, 0)) + (lambda q: Vector((0, q[1], q[2])))(bez((0, .02, h - .06), (0, d * .62, h - .12), (0, d, h * .5), (0, d, .03), n=24)[int(v * 24)]) + Vector((0, math.sin(u * math.pi) * math.sin(v * math.pi) * .16, 0))
    for i in range(27): tube([pt(i / 26, j / 24) for j in range(0, 25, 2)], .0065, 4)
    for j in range(1, 24): tube([pt(i / 13, j / 24) for i in range(14)], .0065, 4)
    q = [(0, 0), (1.5, 0), (1.5, 1.5), (.3, 1.5), (.3, .6), (.9, .6), (.9, 1.02)]; x0, z0 = -3.55, 1.45
    for k, (r, yy, m) in enumerate(((.07, 0.8, None), (.016, .725, 'a'))): tube([(x0 + a * .72, yy, z0 + b * .72) for a, b in q], r, 4 if not m else 6, m=m)
    for x, y, r in ((2.95, -.35, .3), (-1.1, -.75, .22)): ball(x, y, r)
    return join()
def ball(x, y, r):                            # a football with real seams: a truncated icosahedron, each face its own puffed panel
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1); V = [v.co.normalized() for v in bm.verts]; E = [(e.verts[0].index, e.verts[1].index) for e in bm.edges]; FA = [[v.index for v in f.verts] for f in bm.faces]; bm.free(); cut = lambda a, b: V[a].lerp(V[b], 1 / 3)
    faces = [[cut(f[0], f[1]), cut(f[1], f[0]), cut(f[1], f[2]), cut(f[2], f[1]), cut(f[2], f[0]), cut(f[0], f[2])] for f in FA]
    for i in range(12): nb = [b if a == i else a for a, b in E if i in (a, b)]; c = V[i]; ref = c.orthogonal(); nb.sort(key=lambda n: math.atan2((V[n]).dot(c.cross(ref)), V[n].dot(ref))); faces.append([cut(i, n) for n in nb])
    for f in faces:
        c = sum(f, Vector()) / len(f); bm = bmesh.new(); rings = []
        for k, rad in ((.965, .97), (.93, 1.0), (.6, 1.012), (0, 1.016)):
            if k: rings.append([bm.verts.new((c.lerp(p, k).normalized() * r * rad) + Vector((x, y, r))) for a, b in zip(f, f[1:] + f[:1]) for p in (a, a.lerp(b, .5))])
            else: top = bm.verts.new(c.normalized() * r * rad + Vector((x, y, r)))
        for A, B in zip(rings, rings[1:]): [bm.faces.new((A[i], A[(i + 1) % len(A)], B[(i + 1) % len(B)], B[i])) for i in range(len(A))]
        [bm.faces.new((rings[-1][i], rings[-1][(i + 1) % len(rings[-1])], top)) for i in range(len(rings[-1]))]; obj(bm)
def gear(r, teeth, th, holes=5, hub=.18):     # one gear at the origin; the page places, meshes and turns them
    P = []; m = 2 * r / teeth; ro, rr = r + m, r - 1.2 * m
    for i in range(teeth):
        for a, q in ((-.27, rr), (-.235, r), (-.13, ro), (.13, ro), (.235, r), (.27, rr)): t = (i + a) / teeth * math.tau; P.append((math.cos(t) * q, math.sin(t) * q))
    H = []; ri, rh = rr * .83, rr * (hub + .16)
    for i in range(holes): a0, a1 = (i + .1) / holes * math.tau, (i + .9) / holes * math.tau; q = [a0 + (a1 - a0) * j / 8 for j in range(9)]; q2 = [a0 + .06 + (a1 - a0 - .12) * j / 5 for j in range(6)]; H.append([(math.cos(a) * ri, math.sin(a) * ri) for a in q] + [(math.cos(a) * rh, math.sin(a) * rh) for a in q2[::-1]])
    plate(P, H + [circle(0, 0, rr * .07, 16)], -th / 2, th / 2, bevel=min(.008, m * .12)); ring(0, 0, rr * .85, rr * .91, -th / 2 - .012, -th / 2 + .01, 64, bevel=.004); lathe([(rr * .07, -th * 1.3), (rr * hub * .8, -th * 1.3), (rr * hub, -th), (rr * hub, th)], n=32); [bolt(math.cos(a) * rr * hub * .62, -th * 1.3, math.sin(a) * rr * hub * .62, rr * .025) for a in (i * math.tau / 5 for i in range(5))]; ring(0, 0, rr * .275, rr * .29, -th / 2 - .006, 0, 40, m='a'); return join()
def night():                                  # the clock everything hangs off: the plate the gears sit on
    cz = 2.25; ring(0, cz, 1.5, 1.66, .1, .3, 72, bevel=.016, seg=2); ring(0, cz, 1.44, 1.5, .14, .26, 72, bevel=.008); ring(0, cz, 1.405, 1.42, .16, .2, 72, m='a')
    for i in range(60): a = i / 60 * math.tau; L = .13 if i % 5 == 0 else .06; box(math.cos(a) * (1.4 - L / 2), .2, cz + math.sin(a) * (1.4 - L / 2), L, .03, .034 if i % 5 == 0 else .014, R(-a), bevel=.004)
    for i in range(3): a = i / 3 * math.tau + .5; tube([(math.cos(a) * 1.5, .26, cz + math.sin(a) * 1.5), (0, .26, cz)], .045, 12)
    for sx in (-1, 1): prism([(-.1, 0), (.55, 0), (.42, .22), (.34, 1.2), (.08, 1.2), (.03, .22)], sx * 1.1 - .07, sx * 1.1 + .07, bevel=.018, seg=2); tube([(sx * 2.0, .3, 3.9), (sx * 1.35, .25, 3.15)], .022, 10)
    for s in (-1, 1):                          # weights on chains
        for k in range(20): lathe([(.018, -.028), (.03, 0), (.018, .028), (.009, 0), (.018, -.028)], (s * 1.95, .1, 3.9 - k * .085 * (1 if s > 0 else .8)), 'x' if k % 2 else 'y', 10)
        z = 2.2 if s > 0 else 2.5; lathe([(0, .02), (.03, .02), (.1, -.04), (.11, -.09), (.11, -.62), (.1, -.68), (.03, -.72), (0, -.72)], (s * 1.95, .1, z), 'z', 28)
    return join()
def weird():                                  # a grown thing: ribs that lean, and pods hung between them
    random.seed(9)
    for i in range(13):
        x = -2.7 + i * .45; k = math.sin(i / 12 * math.pi); h = 2.4 + k * 1.35; tube(bez((x - .1, .7, 0), (x + .25, 1.0, h * .5), (x - .12, .95, h), (x + .1, -.55 - k * .4, h * .93), n=30), lambda t: .075 * (1 - t * .86) + .012, 10)
        for j in range(5): t = .22 + j * .13; p = bez((x - .1, .7, 0), (x + .25, 1.0, h * .5), (x - .12, .95, h), (x + .1, -.55 - k * .4, h * .93), n=30)[int(t * 30)]; tube(bez(p, p + Vector((.12, -.02, .05)), p + Vector((.3, .02, -.05)), p + Vector((.44, 0, .0)), n=8), lambda q: .02 + .018 * abs(2 * q - 1), 6)
    for x, z, r in ((-1.5, 1.55, .42), (0, 1.95, .56), (1.55, 1.5, .4)):
        n = 14; lathe([(math.sin(i / 20 * math.pi) * r * (1 + .12 * math.cos(i / 20 * math.pi)), math.cos(i / 20 * math.pi) * r * 1.35) for i in range(21)], (x, .25, z), 'z', 36)
        for i in range(n): a = i / n * math.tau; tube([(x + math.cos(a + math.sin(t * 3) * .12) * math.sin(t) * r * 1.05, .25 + math.sin(a + math.sin(t * 3) * .12) * math.sin(t) * r * 1.05, z + math.cos(t) * r * 1.4) for t in (j / 16 * math.pi for j in range(17))], lambda q: .008 + .016 * math.sin(q * math.pi), 6)
        lathe([(r * .5, -.02), (r * .56, 0), (r * .5, .02)], (x, .25 - r * .86, z), 'y', 32); lathe([(r * .43, 0), (r * .3, -.03), (0, -.045)], (x, .25 - r * .87, z), 'y', 32, m='a'); tube(bez((x, .3, z + r * 1.35), (x, .5, z + r * 1.9), (x + .1, .9, z + 1.1), (x + .1, .95, 3.4), n=14), .03, 8)
    return join()
def strays():                                 # a planetarium: rings and worlds on arms
    cz = 2.1; random.seed(3)
    for i, (r, tilt) in enumerate(((1.75, .35), (1.4, -.5), (1.05, .9))):
        m = Matrix.Rotation(tilt, 3, 'X') @ Matrix.Rotation(i * .7, 3, 'Z'); f = lambda a, q: m @ Vector((math.cos(a) * q, math.sin(a) * q, 0)) + Vector((0, 0, cz)); tube([f(j / 80 * math.tau, r) for j in range(80)], .026, 10, True); tube([f(j / 80 * math.tau, r + .07) for j in range(80)], .009, 6, True, m='a' if i == 1 else None)
        for j in range(72): a = j / 72 * math.tau; tube([f(a, r - .02), f(a, r - (.1 if j % 6 == 0 else .055))], .005, 4)
        a = i * 2.2 + .6; p = f(a, r); q = .13 + .07 * i; lathe([(math.sin(k / 16 * math.pi) * q, math.cos(k / 16 * math.pi) * q) for k in range(17)], p, 'z', 32); lathe([(q * 1.4, 0), (q * 1.75, .006), (q * 1.4, .012)], p, 'z', 40)
    lathe([(math.sin(k / 24 * math.pi) * .42, math.cos(k / 24 * math.pi) * .42) for k in range(25)], (0, 0, cz), 'z', 48); [lathe([(.421 * math.sin(b), .421 * math.cos(b)), (.436 * math.sin(b + .02), .436 * math.cos(b + .02)), (.421 * math.sin(b + .05), .421 * math.cos(b + .05))], (0, 0, cz), 'z', 48) for b in (.5, .9, 1.3, 1.7, 2.1, 2.5)]
    lathe([(0, .12), (.5, .12), (.62, .06), (.66, 0)], n=48, axis='z'); lathe([(.13, .1), (.07, .24), (.05, .5), (.075, .56), (.05, .62), (.04, 1.7)], n=24, axis='z'); return join()

ALL = {'pendant': (pendant, 512, None), 'pillar': (pillar, 1024, None), 'nose': (nose, 1024, None), 'portal': (portal, 1024, None), 'bogie': (bogie, 1024, None), 'wheel': (wheel, 512, None), 'bench': (bench, 512, None), 'korajin': (korajin, 1536, 0), 'cyanide': (cyanide, 1536, 0), 'machines': (machines, 1536, 0), 'garage': (garage, 1536, 0), 'goal-hogs': (goalhogs, 1536, 0), 'silent-night-shift': (night, 1024, 0), 'gear-a': (lambda: gear(.78, 36, .09), 1024, 1), 'gear-b': (lambda: gear(.52, 24, .09, 4), 512, 1), 'gear-c': (lambda: gear(.26, 12, .11, 3, .3), 512, 1), 'zap-n-clancy': (weird, 1536, 0), 'strays': (strays, 1024, 0)}
if __name__ == '__main__':
    n = sys.argv[1]; f, size, kind = ALL[n]; reset(); o = f(); tris = sum(len(p.vertices) - 2 for p in o.data.polygons); print(n, 'TRIS', tris, flush=True); c = sum((Vector(b) for b in o.bound_box), Vector()) / 8; ext = max(o.dimensions)
    if 'look' in sys.argv: soft(c); emit(bk.LIT, 5); emit(bk.ACC, 2); preview(o, f'/tmp/claude-0/s/955146957699/scratchpad/pv_{n}.png', (c.x + ext * .5, c.y - ext * 1.75, c.z + ext * .25), c, 45, res=(700, 560))
    else:
        if kind == 0: bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, -.001)); bpy.context.object.data.materials.append(bk.MAT)      # the floor it stands on, for the light it gives back
        bake(o, n, size, 32, key=lambda: soft(c, max(.35, min(1, ext / 4)) if ext < 3 else 1))
