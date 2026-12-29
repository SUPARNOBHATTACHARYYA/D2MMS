"""Draws every figure of Lecture 3.1 from computed data. Run from this folder.

Scalar problem: x' = -2x, x(0) = 1. Oscillator: m = 1 kg, k = 4 N/m, c = 0.4 N s/m (c = 0 for the energy figure).
Two masses: m = 1 kg, k1 = k3 = (4 pi)^2 N/m, k2 = 2.625 k1 (2 Hz and 5 Hz), as in Lecture 2.3 but without damping.
mass-spring-damper.svg and two-mass.svg are copies from Lectures 2.1 and 2.2.
"""
import contourpy
import numpy as np
from scipy.integrate import solve_ivp

FONT = 'font-family="Noto Sans, Arial, sans-serif"'
AXIS, GRID, INK, DARK, RED = '#b8b3a8', '#ebe7df', '#566573', '#1f2d3a', '#cf222e'
COL = {'FE': '#bc4c00', 'BE': '#0969da', 'H': '#00897b', 'RK4': '#8250df'}
NAME = {'FE': 'Forward Euler', 'BE': 'Backward Euler', 'H': 'Heun', 'RK4': 'RK4'}
STAGES = {'FE': 1, 'BE': 1, 'H': 2, 'RK4': 4}


# ---------------------------------------------------------------- numerical methods for z' = Az
def step(method, A, z, h):
    if method == 'BE': return np.linalg.solve(np.eye(len(z)) - h * A, z)
    k1 = A @ z
    if method == 'FE': return z + h * k1
    if method == 'H': return z + h / 2 * (k1 + A @ (z + h * k1))
    k2 = A @ (z + h / 2 * k1); k3 = A @ (z + h / 2 * k2); k4 = A @ (z + h * k3)
    return z + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)


def run(method, A, z0, h, n):
    Z = [np.array(z0, float)]
    for _ in range(n): Z.append(step(method, A, Z[-1], h))
    return np.array(Z)


SCALAR = np.array([[-2.]])
def exact(t): return np.exp(-2 * np.asarray(t, float))
def scalar(method, h, n): return run(method, SCALAR, [1], h, n)[:, 0]


# ---------------------------------------------------------------- SVG helpers (same style as Lectures 2.1-2.3)
def text(px, py, s, color=INK, anchor='middle', size=18, extra=''):
    return f'<text {FONT} font-size="{size}" x="{px:.1f}" y="{py:.1f}" fill="{color}" text-anchor="{anchor}" {extra}>{s}</text>'


def line(a, b, c, d, color=INK, w=2.0, dash=''):
    return f'<line x1="{a:.1f}" y1="{b:.1f}" x2="{c:.1f}" y2="{d:.1f}" stroke="{color}" stroke-width="{w}"' + (f' stroke-dasharray="{dash}"' if dash else '') + '/>'


def dot(a, b, color, r=4.5, fill=None):
    return f'<circle cx="{a:.1f}" cy="{b:.1f}" r="{r}" fill="{fill or color}" stroke="{color}" stroke-width="2"/>'


def sub(s, i): return f'{s}<tspan font-size="13" dy="5">{i}</tspan><tspan dy="-5">​</tspan>'


def save(name, w, h, parts, alt):
    open(name, 'w', encoding='utf-8').write(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img" aria-label="{alt}">' + ''.join(parts) + '</svg>')


def num(v): return f'{v:g}'.replace('-', '−')


class Panel:
    """Axes at pixel box (px, py, w, h) with limits xl, yl; methods append SVG to P. log=True: limits and data are log10."""
    def __init__(self, P, px, py, w, h, xl, yl, xt=(), yt=(), xlabel='', ylabel='', log=False, grid=False):
        self.P, self.log = P, log
        self.X = lambda v: px + (v - xl[0]) / (xl[1] - xl[0]) * w
        self.Y = lambda v: py + (yl[1] - v) / (yl[1] - yl[0]) * h
        y0 = py + h if log else self.Y(min(max(yl[0], 0), yl[1]))
        if grid or log: P += [line(self.X(v), py, self.X(v), py + h, GRID, 1) for v in xt] + [line(px, self.Y(v), px + w, self.Y(v), GRID, 1) for v in yt]
        P += [line(px, py, px, py + h, AXIS, 1.5), line(px, y0, px + w, y0, AXIS, 1.5)]
        lab = (lambda v: f'10<tspan font-size="11" dy="-7">{num(v)}</tspan>') if log else num
        P += [text(self.X(v), py + h + 22, lab(v), size=16) for v in xt] + [text(px - 8, self.Y(v) + 6, lab(v), anchor='end', size=16) for v in yt]
        if xlabel: P.append(text(px + w / 2, py + h + 46, xlabel))
        if ylabel: P.append(text(px, py - 12, ylabel, anchor='start'))

    def curve(self, t, v, color, w=2.6, dash='', op=1):
        pts = ' '.join(f'{self.X(a):.1f},{self.Y(b):.1f}' for a, b in zip(t, v))
        self.P.append(f'<polyline points="{pts}" fill="none" stroke="{color}" stroke-width="{w}" stroke-opacity="{op}" stroke-linejoin="round"' + (f' stroke-dasharray="{dash}"' if dash else '') + '/>')

    def dots(self, t, v, color, r=4, fill=None): self.P += [dot(self.X(a), self.Y(b), color, r, fill) for a, b in zip(t, v)]
    def note(self, a, b, s, color=INK, anchor='middle', dx=0, dy=0, size=18): self.P.append(text(self.X(a) + dx, self.Y(b) + dy, s, color, anchor, size))
    def seg(self, a, b, c, d, color, w=2, dash=''): self.P.append(line(self.X(a), self.Y(b), self.X(c), self.Y(d), color, w, dash))


def legend(P, x, y, items, gap=26):
    for s, c, dash in items:
        P += [line(x, y - 6, x + 30, y - 6, c, 3, dash), text(x + 38, y, s, c, 'start', 17)]
        x += 38 + 9.2 * len(s) + gap


# ---------------------------------------------------------------- figures
def exact_discrete():
    P, t, tn = [], np.linspace(0, 2, 201), np.arange(11) * .2
    p = Panel(P, 60, 44, 900, 250, (0, 2), (0, 1.1), (0, .5, 1, 1.5, 2), (0, .5, 1), 't')
    v = scalar('FE', .2, 10)
    p.curve(t, exact(t), DARK, 3); p.dots(tn, v, COL['FE'], 5); p.P.append(dot(p.X(0), p.Y(1), DARK, 7, '#fff'))
    p.note(0, 1, 'x(0) = 1', DARK, 'start', 14, -4)
    p.note(.62, .42, 'exact solution x(t)', DARK, 'start'); p.note(.03, .17, sub('numerical values x', 'n'), COL['FE'], 'start')
    save('exact-discrete.svg', 980, 344, P, 'The exact solution of x prime = minus 2x from x(0) = 1 as a continuous curve, and eleven separate numerical values below it.')


def time_grid():
    X, y = lambda n: 70 + n * 120, 74
    P = [line(40, y, 930, y, INK, 2), f'<polygon points="944,{y} 930,{y - 6} 930,{y + 6}" fill="{INK}"/>', text(956, y + 6, 't', anchor='start')]
    labs = ['t₀', 't₁', 't₂', '', sub('t', 'n'), sub('t', 'n+1'), '', sub('t', 'N') + ' = ' + sub('t', 'f')]
    for i, s in enumerate(labs):
        if i in (3, 6): P += [f'<rect x="{X(i) - 26}" y="{y - 8}" width="52" height="16" fill="#fff"/>', text(X(i), y + 4, '· · ·', size=22)]; continue
        c = RED if i in (4, 5) else DARK
        P += [line(X(i), y - 10, X(i), y + 10, c, 2.4), text(X(i), y + 38, s, c, size=20)]
    for a in (0, 1, 4):
        c = RED if a == 4 else INK
        P += [line(X(a) + 9, 40, X(a + 1) - 9, 40, c, 1.8), f'<polygon points="{X(a) + 2},40 {X(a) + 12},35 {X(a) + 12},45" fill="{c}"/>', f'<polygon points="{X(a + 1) - 2},40 {X(a + 1) - 12},35 {X(a + 1) - 12},45" fill="{c}"/>', text(X(a) + 60, 28, 'h', c, size=20)]
    save('time-grid.svg', 980, 128, P, 'Time axis from t0 to tN = tf with equally spaced nodes a distance h apart. The current node tn and the next node tn+1 are marked.')


def euler_geometry():
    """Second Euler step for h = 0.3: from (0.3, 0.4) to (0.6, 0.16)."""
    P, h = [], .3
    p = Panel(P, 60, 20, 470, 340, (.12, .78), (0, .82))
    v = scalar('FE', h, 2); t = np.linspace(.12, .78, 100); a, b = h, 2 * h
    p.curve(t, exact(t), DARK, 3)
    for u in (a, b): p.seg(u, 0, u, exact(u), AXIS, 1.4, '5 5')
    p.seg(a, v[1], b, v[2], COL['FE'], 3)
    p.seg(a, v[1], b, v[1], INK, 1.6, '4 4'); p.note(.45, v[1], 'h', INK, dy=-8)
    p.seg(b + .012, v[2], b + .012, exact(b), RED, 2.4)
    p.dots([a, b], v[1:], COL['FE'], 6); p.dots([b], [exact(b)], DARK, 6, '#fff')
    p.note(a, v[1], sub('x', 'n'), COL['FE'], 'end', -12, 4, 20); p.note(b, v[2], sub('x', 'n+1'), COL['FE'], 'end', -12, 14, 20)
    p.note(b, exact(b), 'x(' + sub('t', 'n+1') + ')', DARK, 'start', 14, -8, 20); p.note(b, .22, 'error', RED, 'start', 18, 0)
    p.note(.33, .56, 'exact x(t)', DARK, 'start', 0, -4); p.note(.41, .235, 'slope k₁', COL['FE'], 'end')
    P += [text(p.X(a), 384, sub('t', 'n'), size=20), text(p.X(b), 384, sub('t', 'n+1'), size=20)]
    save('euler-geometry.svg', 560, 396, P, 'One Forward Euler step. From the numerical point x_n, which lies below the exact curve, the line of slope k1 leads over the time h to x_n+1. The vertical gap to the exact value at t_n+1 is the error.')


def local_error():
    """One step from an exact starting value, h = 0.4."""
    P, h = [], .4
    p = Panel(P, 60, 20, 470, 340, (-.08, .56), (0, 1.12)); t = np.linspace(-.04, .56, 100)
    p.curve(t, exact(t), DARK, 3); p.seg(0, 1, h, .2, COL['FE'], 3)
    for u, w in ((0, 1), (h, exact(h))): p.seg(u, 0, u, w, AXIS, 1.4, '5 5')
    p.seg(h, .2, h, exact(h), RED, 3.4)
    p.dots([0], [1], DARK, 6); p.dots([h], [exact(h)], DARK, 6, '#fff'); p.dots([h], [.2], COL['FE'], 6)
    p.note(0, 1, 'x(' + sub('t', 'n') + ')', DARK, 'start', 12, -6, 20); p.note(h, exact(h), 'x(' + sub('t', 'n+1') + ')', DARK, 'start', 12, -8, 20)
    p.note(h, .31, sub('δ', 'n+1'), RED, 'start', 12, 0, 20); p.note(.2, .5, 'tangent', COL['FE'], 'end', -4)
    P += [text(p.X(0), 384, sub('t', 'n'), size=20), text(p.X(h), 384, sub('t', 'n+1'), size=20)]
    save('local-error.svg', 560, 396, P, 'One Euler step that starts on the exact curve. The tangent ends below the exact value; the vertical gap is the local truncation error.')


def fe_order():
    P, h = [], np.array([.2, .1, .05, .025])
    e = np.array([abs(scalar('FE', a, round(1 / a))[-1] - exact(1)) for a in h]); L = np.log10
    p = Panel(P, 80, 40, 430, 290, (-1.8, -.5), (-2.4, -1), (), (-2, -1), 'h', 'E(h) at t = 1', log=True)
    for a in h: P += [line(p.X(L(a)), 40, p.X(L(a)), 330, GRID, 1), text(p.X(L(a)), 352, num(a), size=16)]
    g = np.array([.022, .25]); p.curve(L(g), L(g * e[-1] / h[-1] * .72), INK, 1.8, '7 6'); p.note(-1.02, -1.83, 'slope 1', INK, 'start')
    p.curve(L(h), L(e), COL['FE'], 2.6); p.dots(L(h), L(e), COL['FE'], 5)
    save('fe-order.svg', 540, 388, P, 'Forward Euler error at t = 1 against the step size on logarithmic axes. The four points follow a line of slope 1.')


def disk():
    P = []; s = 130; X, Y = lambda x: 370 + s * x, lambda y: 180 - s * y
    P += [f'<circle cx="{X(-1)}" cy="{Y(0)}" r="{s}" fill="{COL["FE"]}" fill-opacity="0.12" stroke="{COL["FE"]}" stroke-width="2.4"/>']
    P += [line(20, Y(0), 500, Y(0), AXIS, 1.5), line(X(0), 20, X(0), 340, AXIS, 1.5), text(500, Y(0) - 10, 'Re z', anchor='end'), text(X(0) + 10, 34, 'Im z', anchor='start')]
    P += [text(X(-2) - 6, Y(0) + 24, '−2', anchor='end', size=16), text(X(-1), Y(0) + 24, '−1', size=16)] + [text(X(0) + 12, Y(0) + 24, '0', size=16), text(X(-1), Y(.5), '|1 + z| &lt; 1', COL['FE'], size=20)]
    P += [dot(X(-1), Y(0), INK, 3)] + [text(X(-1), Y(-1) + 26, '|1 + z| = 1', COL['FE'])]
    save('disk.svg', 520, 350, P, 'Complex plane. The stability region of Forward Euler is the disk of radius 1 centered at minus 1. It touches the imaginary axis only at 0.')


def fe_be():
    P, t = [], np.linspace(0, 6, 301)
    for i, (h, T, yl, yt) in enumerate(((.2, 3, (-.4, 1.1), (0, .5, 1)), (1.2, 5, (-3, 4), (-2, 0, 2, 4)))):
        p = Panel(P, 60 + 490 * i, 70, 410, 230, (0, T), yl, range(T + 1), yt, 't', f'h = {h}')
        n = int(T / h + 1e-9); tn = np.arange(n + 1) * h; p.curve(t[t <= T], exact(t[t <= T]), DARK, 3)
        for m in ('FE', 'BE'): v = scalar(m, h, n); p.curve(tn, v, COL[m], 2.2); p.dots(tn, v, COL[m], 4)
    legend(P, 60, 24, [('exact', DARK, ''), ('Forward Euler', COL['FE'], ''), ('Backward Euler', COL['BE'], '')])
    save('fe-be.svg', 980, 350, P, 'Left, h = 0.2: Forward Euler lies below the exact decay and Backward Euler above it, by similar amounts. Right, h = 1.2: Forward Euler alternates in sign and grows, Backward Euler decays, more slowly than the exact solution.')


def heun():
    P, h = [], .4
    p = Panel(P, 60, 20, 470, 340, (-.08, .62), (0, 1.12)); t = np.linspace(-.04, .6, 100)
    k1 = -2.; xs = 1 + h * k1; k2 = -2 * xs; x1 = 1 + h / 2 * (k1 + k2)
    p.curve(t, exact(t), DARK, 3)
    for u, w in ((0, 1), (h, exact(h))): p.seg(u, 0, u, w, AXIS, 1.4, '5 5')
    p.seg(0, 1, h, xs, COL['FE'], 2.6); p.seg(h - .13, xs - .13 * k2, h + .13, xs + .13 * k2, RED, 3); p.seg(0, 1, h, x1, COL['H'], 3)
    p.dots([0], [1], COL['H'], 6); p.dots([h], [xs], COL['FE'], 6); p.dots([h], [exact(h)], DARK, 5, '#fff'); p.dots([h], [x1], COL['H'], 6)
    p.note(0, 1, sub('x', 'n'), COL['H'], 'start', 12, -6, 20); p.note(h, xs, 'x*', COL['FE'], 'start', 8, -12, 20); p.note(.2, .5, 'slope k₁', COL['FE'], 'end', -8)
    p.note(h + .13, xs + .13 * k2, 'slope k₂', RED, 'middle', 0, 24); p.note(h, x1, sub('x', 'n+1'), COL['H'], 'start', 12, -4, 20); p.note(.5, .37, 'exact', DARK, 'start', 6, -12)
    p.note(.2, .8, 'mean slope', COL['H'], 'start', 6, -4)
    P += [text(p.X(0), 384, sub('t', 'n'), size=20), text(p.X(h), 384, sub('t', 'n+1'), size=20)]
    save('heun.svg', 560, 396, P, 'One Heun step. The slope k1 at the start gives the predicted state x star. The slope k2 is evaluated there. The step with the mean of both slopes ends much closer to the exact curve.')
    return x1


def rk4_stages():
    P, h = [], .6
    p = Panel(P, 50, 20, 450, 340, (-.06, .68), (0, 1.12)); t = np.linspace(-.04, .66, 100); q = COL['RK4']
    k1 = -2.; a = 1 + h / 2 * k1; k2 = -2 * a; b = 1 + h / 2 * k2; k3 = -2 * b; c = 1 + h * k3; k4 = -2 * c; x1 = 1 + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
    p.curve(t, exact(t), DARK, 2.6)
    for u in (0, h / 2, h): p.seg(u, 0, u, 1.05, AXIS, 1.2, '5 5')
    for (u, v, k, s, dx, dy) in ((0, 1, k1, 'k₁', 16, 0), (h / 2, a, k2, 'k₂', 20, 30), (h / 2, b, k3, 'k₃', 12, -8), (h, c, k4, 'k₄', 6, -12)):
        d = .045; p.seg(u - d, v - d * k, u + d, v + d * k, COL['FE'], 4); p.note(u, v, s, COL['FE'], 'start', dx, dy, 20)
    p.dots([0], [1], q, 6); p.dots([h], [x1], q, 6); p.note(0, 1, sub('x', 'n'), q, 'end', -10, 4, 20); p.note(h, x1, sub('x', 'n+1'), q, 'start', 10, -6, 20)
    P += [text(p.X(0), 384, sub('t', 'n'), size=20), text(p.X(h / 2), 384, sub('t', 'n') + ' + h/2', size=20), text(p.X(h), 384, sub('t', 'n+1'), size=20)]
    save('rk4-stages.svg', 540, 396, P, 'The four slopes of one RK4 step, drawn at the states where they are evaluated: k1 at the start, k2 and k3 at the midpoint, k4 at the end. The weighted mean gives x_n+1 close to the exact curve.')
    return x1


def convergence():
    """Errors at t = 1 for x' = -2x, against h and against the number of slope evaluations (linear solves for Backward Euler)."""
    P, L, H = [], np.log10, np.array([.2, .1, .05, .025, .0125])
    e = {m: np.array([abs(scalar(m, h, round(1 / h))[-1] - exact(1)) for h in H]) for m in COL}
    p = Panel(P, 80, 60, 520, 300, (-2.1, -.12), (-10, -.5), (), (-10, -8, -6, -4, -2), 'h', '', log=True)
    for h in H: P += [line(p.X(L(h)), 60, p.X(L(h)), 360, GRID, 1), text(p.X(L(h)), 382, num(h), size=16)]
    for m, dy, lab in (('FE', -14, 'Forward Euler'), ('BE', 2, 'Backward Euler'), ('H', 12, 'Heun'), ('RK4', 6, 'RK4')):
        p.curve(L(H), L(e[m]), COL[m]); p.dots(L(H), L(e[m]), COL[m], 4.5); p.note(L(.2), L(e[m][0]), lab, COL[m], 'start', 14, dy)
    save('convergence.svg', 620, 412, P, 'Error at t = 1 against the step size on logarithmic axes. The two Euler methods follow slope 1, Heun slope 2 and RK4 slope 4.')
    P = []; N = np.unique(np.round(np.logspace(np.log10(3), 6, 40)).astype(int))
    amp = {'FE': lambda n: 1 - 2 / n, 'H': lambda n: 1 - 2 / n + 2 / n ** 2, 'RK4': lambda n: 1 - 2 / n + 2 / n ** 2 - 8 / 6 / n ** 3 + 16 / 24 / n ** 4}
    p = Panel(P, 80, 40, 520, 290, (.5, 6), (-8, 0), (1, 2, 3, 4, 5, 6), (-8, -6, -4, -2, 0), 'slope evaluations', 'E(h) at t = 1', log=True)
    p.curve([.5, 6], [-6, -6], INK, 1.6, '7 6')
    for m, x, y, a in (('FE', 4.4, -4.2, 'start'), ('H', 2.95, -5.1, 'start'), ('RK4', 1.55, -7, 'end')):
        er = np.array([abs(amp[m](float(n)) ** float(n) - exact(1)) for n in N]); ev = STAGES[m] * N; s = (er > 1e-8) & (ev <= 1e6)
        p.curve(L(ev[s]), L(er[s]), COL[m], 3); p.note(x, y, NAME[m], COL[m], a)
    save('cost.svg', 620, 388, P, 'Error at t = 1 against the number of slope evaluations. For an error of one millionth, RK4 needs about 60 evaluations, Heun about 850 and Forward Euler about 271 thousand.')
    return e


def regions():
    P, S = [], 36; g = np.linspace(-3.6, 2.6, 621), np.linspace(-3.2, 3.2, 641); Z = g[0][None] + 1j * g[1][:, None]
    R = {'FE': 1 + Z, 'BE': 1 / np.where(abs(1 - Z) < 1e-12, 1e-12, 1 - Z), 'H': 1 + Z + Z ** 2 / 2, 'RK4': 1 + Z + Z ** 2 / 2 + Z ** 3 / 6 + Z ** 4 / 24}
    for i, m in enumerate(R):
        ox = 10 + 246 * i; X, Y = lambda x: ox + (x + 3.6) * S, lambda y: 44 + (3.2 - y) * S
        path = ''.join('M' + 'L'.join(f'{X(a):.1f},{Y(b):.1f}' for a, b in l) + 'Z' for l in contourpy.contour_generator(*g, abs(R[m])).lines(1.0))
        if m == 'BE': P.append(f'<path d="M{X(-3.6)},{Y(3.2)}H{X(2.6)}V{Y(-3.2)}H{X(-3.6)}Z{path}" fill="{COL[m]}" fill-opacity="0.16" fill-rule="evenodd"/>')
        P.append(f'<path d="{path}" fill="{COL[m] if m != "BE" else "none"}" fill-opacity="0.16" stroke="{COL[m]}" stroke-width="2.4"/>')
        P += [line(X(-3.6), Y(0), X(2.6), Y(0), AXIS, 1.4), line(X(0), Y(3.2), X(0), Y(-3.2), AXIS, 1.4), text(X(-.5), 26, NAME[m], COL[m])]
        P += [line(X(v), Y(0) - 4, X(v), Y(0) + 4, AXIS, 1.4) for v in (-3, -2, -1, 1, 2)] + [line(X(0) - 4, Y(v), X(0) + 4, Y(v), AXIS, 1.4) for v in (-3, -2, -1, 1, 2, 3)]
        P += [text(X(-2) - 12, Y(0) + 20, '−2', size=14), text(X(0) + 16, Y(2) + 5, '2', anchor='start', size=14), text(X(0) + 16, Y(-2) + 5, '−2', anchor='start', size=14)]
    P += [text(490, 300, 'horizontal: Re(hλ),   vertical: Im(hλ),   shaded: |R| ≤ 1', size=17)]
    save('regions.svg', 980, 312, P, 'Stability regions in the complex plane. Forward Euler: disk of radius 1 about minus 1. Backward Euler: everything outside the disk of radius 1 about plus 1. Heun: an oval reaching minus 2. RK4: a larger region reaching minus 2.79 and 2.83 on the imaginary axis.')


MK = 4.                         # k/m of the oscillator, omega_n = 2 rad/s
def osc(c): return np.array([[0, 1], [-MK, -c]])
def osc_exact(t, c):            # x(0) = 1, v(0) = 0
    s, wd = c / 2, np.sqrt(MK - c * c / 4); E = np.exp(-s * t)
    return E * (np.cos(wd * t) + s / wd * np.sin(wd * t)), -E * MK / wd * np.sin(wd * t)


def vibration():
    P, h, c, T = [], .1, .4, 10; t = np.linspace(0, T, 801); x, v = osc_exact(t, c); tn = np.arange(round(T / h) + 1) * h
    p = Panel(P, 60, 70, 560, 260, (0, T), (-1.1, 1.1), (0, 2, 4, 6, 8, 10), (-1, 0, 1), 't [s]', 'x [m]')
    q = Panel(P, 700, 70, 260, 260, (-1.1, 1.1), (-2.2, 2.2), (-1, 1), (-2, 2), 'x [m]', 'v [m/s]'); P.append(line(q.X(0), 70, q.X(0), 330, AXIS, 1.5))
    for a, s in ((p, (tn, 0)), (q, (0, 1))):
        for m in ('FE', 'BE'):
            Z = run(m, osc(c), [1, 0], h, len(tn) - 1); a.curve(tn if a is p else Z[:, 0], Z[:, 0] if a is p else Z[:, 1], COL[m], 2)
        a.curve(t if a is p else x, x if a is p else v, DARK, 2.6)
        Z = run('RK4', osc(c), [1, 0], h, len(tn) - 1); a.dots((tn if a is p else Z[:, 0])[::2], (Z[:, 0] if a is p else Z[:, 1])[::2], COL['RK4'], 2.4)
    legend(P, 60, 24, [('exact', DARK, ''), ('Forward Euler', COL['FE'], ''), ('Backward Euler', COL['BE'], ''), ('RK4', COL['RK4'], '2 5')])
    save('vibration.svg', 980, 380, P, 'Damped oscillator with h = 0.1 s. Forward Euler oscillates with constant amplitude although the exact motion decays. Backward Euler decays too fast. RK4 lies on the exact curve. Right: the same results in the phase plane.')


def energy():
    P, h, n = [], .05, 100; tn = np.arange(n + 1) * h; E = lambda Z: Z[:, 1] ** 2 / 2 + MK * Z[:, 0] ** 2 / 2
    p = Panel(P, 60, 70, 520, 260, (0, 5), (0, 2.9), range(6), (0, 1, 2), 't [s]', 'E(t)/E(0)')
    q = Panel(P, 680, 70, 280, 280, (-1.7, 1.7), (-3.4, 3.4), (-1, 1), (-2, 2), 'x [m]', 'v [m/s]'); P.append(line(q.X(0), 70, q.X(0), 350, AXIS, 1.5))
    out = {}
    for m in ('FE', 'BE'):
        Z = run(m, osc(0), [1, 0], h, n); p.curve(tn, E(Z) / 2, COL[m], 2.8); q.curve(Z[:, 0], Z[:, 1], COL[m], 2.2); out[m] = E(Z)[-1] / 2
    p.curve([0, 5], [1, 1], DARK, 3); a = np.linspace(0, 2 * np.pi, 201); q.curve(np.cos(a), 2 * np.sin(a), DARK, 2.8)
    Z = run('RK4', osc(0), [1, 0], h, n); p.dots(tn[::5], (E(Z) / 2)[::5], COL['RK4'], 3); q.dots(Z[::3, 0], Z[::3, 1], COL['RK4'], 2.4); out['RK4'] = E(Z)[-1] / 2
    legend(P, 60, 24, [('exact', DARK, ''), ('Forward Euler', COL['FE'], ''), ('Backward Euler', COL['BE'], ''), ('RK4', COL['RK4'], '2 5')])
    save('energy.svg', 980, 400, P, 'Undamped oscillator with h = 0.05 s. The exact energy is constant. Forward Euler raises it to 2.7 times the initial value in 5 seconds and spirals outward; Backward Euler lowers it to 0.37 and spirals inward; RK4 stays on the exact values at this scale.')
    return out


def two_masses():
    k = (4 * np.pi) ** 2; K = k * np.array([[3.625, -2.625], [-2.625, 3.625]]); M = np.eye(2)
    A = np.block([[np.zeros((2, 2)), np.eye(2)], [-np.linalg.solve(M, K), np.zeros((2, 2))]]); z0 = [0, 0, 8 * np.pi, 0]
    ex = lambda t: (np.sin(4 * np.pi * t) + .4 * np.sin(10 * np.pi * t), np.sin(4 * np.pi * t) - .4 * np.sin(10 * np.pi * t))
    P, t = [], np.linspace(0, 1, 501); h = .01; Z = run('RK4', A, z0, h, 100); tn = np.arange(101) * h
    for i, c in enumerate(('#0969da', '#bc4c00')):
        p = Panel(P, 60, 44 + 158 * i, 440, 110, (0, 1), (-1.5, 1.5), (0, .5, 1) if i else (), (-1, 0, 1), 't [s]' if i else '', f'x{"₁₂"[i]} [mm]')
        p.curve(t, ex(t)[i], DARK, 2.4); p.dots(tn[::2], Z[::2, i], c, 2.8)
    q = Panel(P, 610, 44, 350, 268, (0, 2), (-7, 0), (), (-6, -4, -2, 0), 't [s]', 'Error of x₁ [mm]', log=True); P += [text(q.X(v), 334, num(v), size=16) for v in (0, 1, 2)]
    out = {}
    for h, c, x in ((.02, RED, .06), (.01, COL['RK4'], .72), (.005, COL['H'], 1.36)):
        Z = run('RK4', A, z0, h, round(2 / h)); tn = np.arange(len(Z)) * h; e = abs(Z[:, 0] - ex(tn)[0]); out[h] = e.max()
        s = e > 1e-7; q.curve(tn[s], np.log10(e[s]), c, 1.6); q.note(x, -.6, f'h = {h} s', c, 'start', 0, 0, 16)
    save('two-masses.svg', 980, 362, P, 'Left: displacements of both masses over one second; the RK4 points with h = 0.01 s lie on the exact curves. Right: error of mass 1 on a logarithmic scale for h = 0.02, 0.01 and 0.005 s. Halving h lowers it about sixteen times.')
    return out


def adaptive():
    f = lambda t, y: [y[1], -.1 * y[1] - np.sin(y[0])]
    s = solve_ivp(f, (0, 40), [3, 0], rtol=1e-6, atol=1e-9, dense_output=True); P, t = [], np.linspace(0, 40, 1601)
    p = Panel(P, 60, 40, 900, 150, (0, 40), (-3.3, 3.3), (), (-3, 0, 3), '', 'θ(t) [rad]'); p.curve(t, s.sol(t)[0], DARK, 2.2); p.dots(s.t, s.y[0], COL['RK4'], 2.4)
    q = Panel(P, 60, 236, 900, 110, (0, 40), (0, .5), (0, 10, 20, 30, 40), (0, .2, .4), 't', 'step size h')
    e = np.repeat(s.t, 2)[1:-1]; q.curve(e, np.repeat(np.diff(s.t), 2), COL['RK4'], 2)
    save('adaptive.svg', 980, 396, P, 'Damped pendulum released from 3 radians, solved with RK45. Dots mark the internal steps. The solver changes the step size between 0.007 and 0.44 during the motion.')
    return len(s.t) - 1


if __name__ == '__main__':
    exact_discrete(); time_grid(); euler_geometry(); local_error(); fe_order(); disk(); fe_be(); regions(); vibration()
    print('Heun', heun(), 'RK4', rk4_stages()); print(convergence()); print(energy(), two_masses(), adaptive())
