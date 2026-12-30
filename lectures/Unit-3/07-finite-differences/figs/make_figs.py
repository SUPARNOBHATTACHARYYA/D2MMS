"""Draws every figure of Lecture 3.3 from computed data. Run from this folder.

The SVG helpers are those of Lecture 3.1.
"""
import sys
import numpy as np
sys.path.insert(0, '../../05-numerical-odes/figs')
from make_figs import AXIS, COL, DARK, GRID, INK, RED, Panel, dot, line, save, sub, text  # Lecture 3.1

BLUE, ORANGE, GREEN, PURPLE = COL['BE'], COL['FE'], COL['H'], COL['RK4']
NODE = {-2: 'i−2', -1: 'i−1', 0: 'i', 1: 'i+1', 2: 'i+2'}


def arrow(a, b, c, d, color=INK, w=2):
    L = np.hypot(c - a, d - b); u, v = (c - a) / L, (d - b) / L; e, f = c - 10 * u, d - 10 * v
    return line(a, b, e, f, color, w) + f'<polygon points="{c:.1f},{d:.1f} {e - 5 * v:.1f},{f + 5 * u:.1f} {e + 5 * v:.1f},{f - 5 * u:.1f}" fill="{color}"/>'


def square(x, y, c, r=8, fill=None): return f'<rect x="{x - r}" y="{y - r}" width="{2 * r}" height="{2 * r}" fill="{fill or c}" stroke="{c}" stroke-width="2"/>'
def ghost(x, y, r=9): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="#fff" stroke="{INK}" stroke-width="2" stroke-dasharray="4 3"/>'


def samples():
    P, h, i = [], .5, 3; f = np.sin; x = h * np.arange(8) - .25; z = np.linspace(-.35, 3.4, 300)
    p = Panel(P, 40, 24, 860, 250, (-.4, 3.45), (-.45, 1.35), xlabel='', ylabel='')
    p.curve(z, f(z), DARK, 2.8)
    for k in range(8): p.seg(x[k], 0, x[k], f(x[k]), GRID, 1.6)
    d = .62; p.seg(x[i] - d, f(x[i]) - d * np.cos(x[i]), x[i] + d, f(x[i]) + d * np.cos(x[i]), RED, 2.6)
    for k in range(8): p.dots([x[k]], [f(x[k])], RED if k == i else BLUE if abs(k - i) == 1 else AXIS, 6)
    for k, s in ((0, sub('x', '0')), (i - 1, sub('x', 'i−1')), (i, sub('x', 'i')), (i + 1, sub('x', 'i+1')), (7, sub('x', 'N'))):
        P.append(text(p.X(x[k]), p.Y(0) + (28 if k in (2, 3, 4) else -14), s, RED if k == i else INK, size=19))
    p.note(x[i], f(x[i]), sub('u', 'i'), RED, 'middle', 0, 34, 19); p.note(x[i - 1], f(x[i - 1]), sub('u', 'i−1'), BLUE, 'start', 10, 24, 19); p.note(x[i + 1], f(x[i + 1]), sub('u', 'i+1'), BLUE, 'middle', 6, 34, 19)
    p.note(2.72, f(2.72), 'u(x)', DARK, 'start', 14, 0, 20); p.note(x[i] + .1, 1.25, 'slope u′ at the node', RED, 'end', -40, 0, 18)
    save('samples.svg', 930, 290, P, 'A continuous curve u(x) with eight sampled values at equally spaced nodes. The node x_i and its tangent are marked in red, the two neighboring nodes in blue.')


def grid():
    X, y = lambda i: 70 + 105 * i, 70; P = [line(X(0), y, X(8), y, INK, 2)]
    lab = {0: (sub('x', '0') + ' = a', BLUE), 1: (sub('x', '1'), DARK), 3: (sub('x', 'i−1'), DARK), 4: (sub('x', 'i'), RED), 5: (sub('x', 'i+1'), DARK), 7: (sub('x', 'N−1'), DARK), 8: (sub('x', 'N') + ' = b', BLUE)}
    for i in range(9):
        c = lab.get(i, ('', DARK))[1]
        P += [square(X(i), y, c) if i in (0, 8) else dot(X(i), y, c, 7), text(X(i), y + 38, lab[i][0], c, size=20) if i in lab else text(X(i), y + 36, '…', size=22)]
    P += [arrow(X(4) + 50, 34, X(4) + 6, 34, INK, 1.6), arrow(X(4) + 55, 34, X(5) - 6, 34, INK, 1.6), text(X(4.5), 24, 'h', size=20)]
    save('grid.svg', 980, 122, P, 'Uniform grid from x_0 = a to x_N = b with spacing h. Squares mark the two boundary nodes, circles the interior nodes. Node i and its neighbors are labeled.')


def secants():
    """u = sin x at x_i = 1 with h = 0.6; the lines are the exact tangent and the three secants."""
    P, xi, h, f = [], 1., .6, np.sin; z = np.linspace(0, 2.15, 300); s = {'t': np.cos(xi), '+': (f(xi + h) - f(xi)) / h, '-': (f(xi) - f(xi - h)) / h, '0': (f(xi + h) - f(xi - h)) / 2 / h}
    p = Panel(P, 30, 20, 560, 370, (-.1, 2.15), (0, 1.32))
    for k, t in ((-1, 'i−1'), (0, 'i'), (1, 'i+1')): p.seg(xi + k * h, 0, xi + k * h, f(xi + k * h), GRID, 1.8); P.append(text(p.X(xi + k * h), p.Y(0) + 26, sub('x', t), size=20))
    p.curve(z, f(z), DARK, 3)
    ln = lambda x0, m, a, b, c, w=2.6, d='': p.seg(a, f(x0) + m * (a - x0), b, f(x0) + m * (b - x0), c, w, d)
    ln(xi, s['t'], .28, 1.72, RED); p.note(1.72, f(xi) + s['t'] * .72, 'tangent', RED, 'end', -12, -4, 18); p.note(2.0, f(2.0), 'u(x)', DARK, 'middle', 0, 30, 19)
    for key, c, a, b, x0, name, (nx, ny), an in (('+', ORANGE, .55, 1.95, xi, 'forward', (1.96, f(xi) + s['+'] * .96), 'start'), ('-', GREEN, .08, 1.3, xi, 'backward', (1.3, f(xi) + s['-'] * .3), 'end'), ('0', BLUE, .1, 1.95, xi - h, 'central', (1.95, f(xi - h) + s['0'] * 1.55), 'start')):
        P.append('<g class="fragment">'); ln(x0, s[key], a, b, c, 2.4, '8 4' if key == '0' else '')
        dy = {'+': 6, '-': -4, '0': 4}[key]; dx = {'+': 5, '-': -8, '0': 6}[key]; P.append(text(p.X(nx) + dx, p.Y(ny) + dy, name, c, an, 18)); P.append('</g>')
    for k, t in ((-1, 'i−1'), (0, 'i'), (1, 'i+1')): p.dots([xi + k * h], [f(xi + k * h)], RED if k == 0 else DARK, 6)
    save('secants.svg', 660, 424, P, 'The curve u = sin x with three nodes. Exact tangent at x_i, and the forward, backward and central secant lines. The central secant is nearly parallel to the tangent.')


def stencil_rows(name, rows, alt, lo=-2, hi=2, labels=NODE):
    P, X = [], lambda j: 330 + 120 * (j - lo); W = X(hi) + 220
    P += [text(X(j), 26, sub('x', labels[j]), RED if j == 0 else INK, size=20) for j in range(lo, hi + 1)]
    for r, (lab, w, fac, c) in enumerate(rows):
        y = 74 + 68 * r; P += [line(X(lo) - 30, y, X(hi) + 30, y, GRID, 2), text(250, y + 7, lab, DARK, 'end', 20), text(X(hi) + 56, y + 7, fac, INK, 'start', 20)]
        for j in range(lo, hi + 1): P += [f'<circle cx="{X(j)}" cy="{y}" r="24" fill="#fff" stroke="{c}" stroke-width="2.6"/>', text(X(j), y + 7, w[j], c, size=20)] if j in w else [dot(X(j), y, AXIS, 4)]
    save(name, W, 74 + 68 * len(rows) - 26, P, alt)


def convergence(H=.2 / 2. ** np.arange(5)):
    P, L, u, s, c = [], np.log10, np.sin, np.sin(1), np.cos(1)
    E = {'forward': [abs((u(1 + h) - u(1)) / h - c) for h in H], 'backward': [abs((u(1) - u(1 - h)) / h - c) for h in H], 'central': [abs((u(1 + h) - u(1 - h)) / 2 / h - c) for h in H], 'second': [abs((u(1 + h) - 2 * u(1) + u(1 - h)) / h / h + s) for h in H],
         'fourth': [abs((u(1 - 2 * h) - 8 * u(1 - h) + 8 * u(1 + h) - u(1 + 2 * h)) / 12 / h - c) for h in H]}
    p = Panel(P, 80, 44, 440, 330, (-2.02, -.55), (-5.3, -.7), (), (-5, -4, -3, -2, -1), 'grid spacing h', '|E(h)|', log=True)
    for h in H: P += [line(p.X(L(h)), 44, p.X(L(h)), 374, GRID, 1), text(p.X(L(h)), 396, f'{h:g}', size=14)]
    for q, y0, t in ((1, -.95, 'slope 1'), (2, -2.8, 'slope 2')): p.seg(L(H[-1]), y0 - q * (L(H[0]) - L(H[-1])), L(H[0]), y0, AXIS, 2, '6 5'); p.note(L(H[1]), y0 - q * L(2), t, INK, 'middle', *((-46, -6) if q == 1 else (30, 34)), 16)
    p.curve(L(H), L(E['forward']), ORANGE); p.dots(L(H), L(E['forward']), ORANGE, 7, '#fff'); p.curve(L(H), L(E['backward']), GREEN, 1.6); p.dots(L(H), L(E['backward']), GREEN, 3.5)
    p.curve(L(H), L(E['central']), BLUE); p.dots(L(H), L(E['central']), BLUE, 5)
    p.note(-1.9, -1.72, 'forward (open), backward', ORANGE, 'start', 0, -26, 16); p.note(-1.62, -3.75, 'central', BLUE, 'end', -14, 0, 17)
    save('convergence.svg', 545, 430, P, 'Computed errors for u = sin x at x = 1 on logarithmic axes. Forward and backward differences follow slope 1, the central difference follows slope 2.')
    return E


def roundoff():
    P, L = [], np.log10; H = 10. ** np.arange(-15, .01, .08); u = np.sin; c = np.cos(1)
    A, B = (np.maximum(v, 1e-16) for v in (abs((u(1 + H) - u(1)) / H - c), abs((u(1 + H) - u(1 - H)) / 2 / H - c)))
    p = Panel(P, 80, 44, 850, 300, (-15.3, .3), (-13.5, .8), (-15, -12, -9, -6, -3, 0), (-12, -9, -6, -3, 0), 'grid spacing h', '|E(h)|', log=True)
    k = B > 10 ** -13.4; p.dots(L(H), L(A), ORANGE, 2.6); p.dots(L(H)[k], L(B)[k], BLUE, 2.6)
    p.note(-3.2, -2.1, 'forward', ORANGE, 'end', -6, 0, 18); p.note(-2.6, -6.6, 'central', BLUE, 'start', 22, 6, 18)
    p.note(-13.2, .25, 'round-off dominates', INK, 'start', 90, 6, 18); p.note(.2, -12.6, 'truncation dominates', INK, 'end', 0, 0, 18)
    i, j = -8., np.log10((3 * 1.1e-16) ** (1 / 3)); P += [arrow(p.X(i), p.Y(-10.6), p.X(i), p.Y(-9.1), ORANGE), text(p.X(i), p.Y(-10.6) + 20, 'h ≈ 10⁻⁸', ORANGE, size=17), arrow(p.X(j), p.Y(-12.9) + 0, p.X(j), p.Y(-11.9), BLUE), text(p.X(j) - 12, p.Y(-12.9) + 6, 'h ≈ 10⁻⁵', BLUE, 'end', 17)]
    save('roundoff.svg', 960, 400, P, 'Error of the forward and the central difference for sin x at x = 1 in double precision, for h from 1e-15 to 1. Both errors fall with h, reach a minimum near 1e-8 and 1e-5, and rise again for smaller h.')


def boundary():
    P, X, y = [], lambda i: 150 + 110 * i, 66
    P += [line(X(0), y, X(6) + 0, y, INK, 2), line(X(-1), y, X(0), y, AXIS, 1.6, '5 5'), line(X(6), y, X(7), y, AXIS, 1.6, '5 5'), ghost(X(-1), y), ghost(X(7), y), square(X(0), y, BLUE), square(X(6), y, BLUE)]
    P += [dot(X(i), y, DARK, 7) for i in range(1, 6)] + [text(X(i), y + 40, sub('x', s), c, size=20) for i, s, c in ((-1, '−1', INK), (0, '0', BLUE), (1, '1', DARK), (2, '2', DARK), (5, 'N−1', DARK), (6, 'N', BLUE), (7, 'N+1', INK))]
    P += [text(X(0), 34, 'x = 0', BLUE, size=19), text(X(6), 34, 'x = L', BLUE, size=19), text(X(-1), 34, 'missing', INK, size=17), text(X(7), 34, 'missing', INK, size=17)]
    save('boundary.svg', 960, 122, P, 'Grid on the interval from 0 to L. The nodes x_-1 and x_N+1 that a central difference at the two end nodes would need lie outside the interval.')


def string():
    P = []; x = np.linspace(0, 1, 201); w = np.sin(np.pi * x); p = Panel(P, 60, 96, 560, 130, (0, 1), (0, 1.15))
    P.clear(); X, Y = lambda s: 60 + 560 * s, lambda v: 110 + 105 * v
    P += [line(X(0), Y(0), X(1), Y(0), AXIS, 1.8, '6 5'), '<polyline points="' + ' '.join(f'{X(a):.1f},{Y(b):.1f}' for a, b in zip(x, w)) + f'" fill="none" stroke="{BLUE}" stroke-width="3"/>']
    for a in np.linspace(.08, .92, 13): b = np.sin(np.pi * a); P.append(arrow(X(a), Y(0) - 14 - 48 * b, X(a), Y(0) - 6, ORANGE, 1.8))
    P += [square(X(0), Y(0), INK, 7), square(X(1), Y(0), INK, 7), text(X(.5), 34, 'load q(x) per unit length', ORANGE, size=19), text(X(.5), Y(1) + 28, 'deflection w(x)', BLUE, size=19), text(X(0) - 6, Y(0) + 34, 'w = 0', size=18), text(X(1) + 6, Y(0) + 34, 'w = 0', size=18)]
    P += [arrow(X(0) - 8, Y(0), X(0) - 48, Y(0), INK), arrow(X(1) + 8, Y(0), X(1) + 48, Y(0), INK), text(X(0) - 34, Y(0) - 12, 'T', size=19), text(X(1) + 34, Y(0) - 12, 'T', size=19)]
    save('string.svg', 680, 250, P, 'A string under the tension T, fixed at both ends, with a distributed load that is largest in the middle. The deflection has the shape of a half sine.')


def poisson_error(N, d=1):          # assembled and solved, no closed form
    A = 2 * np.eye(N - 1) - np.eye(N - 1, k=1) - np.eye(N - 1, k=-1); x = np.arange(1, N) / N; s = np.sin(np.pi * x)
    if d == 2: I = np.eye(N - 1); A = np.kron(I, A) + np.kron(A, I); s = np.outer(s, s).ravel()
    return abs(np.linalg.solve(A, d * np.pi ** 2 * s / N ** 2) - s).max()


def grid_convergence():
    P, L = [], np.log10; N = np.array([4, 8, 16, 32, 64, 128]); E = np.array([poisson_error(n) for n in N]); lab = ['1/4', '1/8', '1/16', '1/32', '1/64', '1/128']
    p = Panel(P, 80, 44, 440, 310, (-2.2, -.5), (-4.7, -.9), (), (-4, -3, -2, -1), 'h', sub('E', '∞'), log=True)
    for n, s in zip(N, lab): P += [line(p.X(-L(n)), 44, p.X(-L(n)), 354, GRID, 1), text(p.X(-L(n)), 376, s, size=15)]
    p.seg(-L(128), L(E[0]) + .35 - 2 * L(32), -L(4), L(E[0]) + .35, AXIS, 2, '6 5'); p.note(-1.35, -2.45, 'slope 2', INK, 'end', -22, 0, 17)
    p.curve(-L(N), L(E), BLUE); p.dots(-L(N), L(E), BLUE, 5)
    save('grid-convergence.svg', 545, 408, P, 'Maximum error of the finite difference solution of the Poisson problem for N = 4 to 128 on logarithmic axes. The points follow slope 2.')
    return E


def ghost_nodes():
    P, X, y = [], lambda i: 110 + 125 * i, 72
    P += [f'<rect x="{X(1)}" y="24" width="{X(4) - X(1) + 40}" height="96" fill="#f3f6fa"/>', line(X(1), 24, X(1), 120, BLUE, 3), line(X(1), y, X(4) + 40, y, INK, 2), line(X(0), y, X(1), y, AXIS, 1.8, '5 5')]
    P += [ghost(X(0), y, 10), square(X(1), y, BLUE), dot(X(2), y, DARK, 8), dot(X(3), y, DARK, 8), dot(X(4), y, DARK, 8)]
    P += [text(X(0), y - 24, sub('U', '−1'), INK, size=21)] + [text(X(i) + (26 if i == 1 else 0), y - 24, sub('U', str(i - 1)), BLUE if i == 1 else DARK, size=21) for i in range(1, 5)]
    P += [text(X(0), 150, 'ghost node', INK, size=18), text(X(1), 150, 'boundary node', BLUE, size=18), text(X(3), 150, 'interior nodes', DARK, size=18)]
    save('ghost.svg', 680, 162, P, 'Left end of the grid: a dashed ghost node U_-1 outside the domain, the boundary node U_0, and the interior nodes U_1, U_2 and U_3.')


def nonuniform():
    P, y = [], 66; x = [70, 250, 370, 640]; P.append(line(30, y, 690, y, INK, 2)); x = [130, 290, 590]
    P += [dot(v, y, RED if k == 1 else BLUE, 8) for k, v in enumerate(x)] + [text(v, y + 38, sub('x', s), RED if k == 1 else BLUE, size=20) for k, (v, s) in enumerate(zip(x, ('i−1', 'i', 'i+1')))]
    for a, b, s in ((x[0], x[1], '−'), (x[1], x[2], '+')): m = (a + b) / 2; P += [arrow(m, 34, a + 5, 34, INK, 1.6), arrow(m, 34, b - 5, 34, INK, 1.6), text(m, 24, sub('h', s), size=20)]
    save('nonuniform.svg', 720, 118, P, 'Three nodes with a left spacing h minus and a larger right spacing h plus.')


def grid2d():
    P, n, S, x0, y0 = [], 5, 66, 70, 380; X, Y = lambda i: x0 + S * 1.25 * i, lambda j: y0 - S * j
    P += [line(X(i), Y(0), X(i), Y(n), GRID, 1.8) for i in range(n + 1)] + [line(X(0), Y(j), X(n), Y(j), GRID, 1.8) for j in range(n + 1)]
    c = (2, 3); nb = [(1, 3), (3, 3), (2, 2), (2, 4)]; P += [line(X(1), Y(3), X(3), Y(3), INK, 2.4), line(X(2), Y(2), X(2), Y(4), INK, 2.4)]
    for i in range(n + 1):
        for j in range(n + 1): P.append(square(X(i), Y(j), BLUE, 6) if i in (0, n) or j in (0, n) else dot(X(i), Y(j), RED if (i, j) == c else GREEN if (i, j) in nb else AXIS, 8 if (i, j) == c or (i, j) in nb else 5))
    lab = lambda i, j, s, dx, dy, a, col: text(X(i) + dx, Y(j) + dy, s, col, a, 16)
    P += [lab(2, 3, 'i, j', 12, -12, 'start', RED), lab(1, 3, 'i−1, j', 0, 26, 'middle', GREEN), lab(3, 3, 'i+1, j', 0, 26, 'middle', GREEN), lab(2, 4, 'i, j+1', 12, -12, 'start', GREEN), lab(2, 2, 'i, j−1', 12, 24, 'start', GREEN)]
    P += [arrow(X(0), Y(0) + 0, X(n) + 44, Y(0), INK, 1.6), arrow(X(0), Y(0), X(0), Y(n) - 34, INK, 1.6), text(X(n) + 58, Y(0) + 6, 'x', size=20), text(X(0) - 18, Y(n) - 24, 'y', size=20)]
    P += [arrow(X(3.5), Y(0) + 26, X(3) + 3, Y(0) + 26, INK, 1.5), arrow(X(3.5), Y(0) + 26, X(4) - 3, Y(0) + 26, INK, 1.5), text(X(3.5), Y(0) + 48, 'Δx', size=18), arrow(X(n) + 26, Y(1.5), X(n) + 26, Y(1) - 3, INK, 1.5), arrow(X(n) + 26, Y(1.5), X(n) + 26, Y(2) + 3, INK, 1.5), text(X(n) + 38, Y(1.5) + 6, 'Δy', size=18, anchor='start')]
    save('grid2d.svg', 580, 440, P, 'Rectangular grid with boundary nodes as blue squares and interior nodes as circles. Node (i,j) is red, its four neighbors are green.')


def stencil2d():
    P = []; X, Y = lambda i: 190 + 105 * i, lambda j: 165 - 105 * j
    P += [line(X(-1.4), Y(j), X(1.4), Y(j), GRID, 1.6) + line(X(j), Y(-1.4), X(j), Y(1.4), GRID, 1.6) for j in (-1, 0, 1)] + [line(X(-1), Y(0), X(1), Y(0), INK, 2), line(X(0), Y(-1), X(0), Y(1), INK, 2)]
    P += [dot(X(i), Y(j), AXIS, 4) for i in (-1, 1) for j in (-1, 1)]
    for i, j, w, s, dx, dy, a in ((0, 0, '4', 'i, j', 30, 38, 'start'), (-1, 0, '−1', 'i−1, j', 0, 48, 'middle'), (1, 0, '−1', 'i+1, j', 0, 48, 'middle'), (0, 1, '−1', 'i, j+1', 32, -10, 'start'), (0, -1, '−1', 'i, j−1', 32, 26, 'start')):
        c = RED if i == j == 0 else GREEN; P += [f'<circle cx="{X(i)}" cy="{Y(j)}" r="25" fill="#fff" stroke="{c}" stroke-width="2.6"/>', text(X(i), Y(j) + 8, w, c, size=23), text(X(i) + dx, Y(j) + dy, s, anchor=a, size=17)]
    save('stencil2d.svg', 390, 330, P, 'Five-point stencil of the negative Laplacian: weight 4 at node (i,j), weight minus 1 at the four nearest neighbors, no weight at the diagonal nodes.')


def numbering():
    P, n, S, x0, y0 = [], 4, 76, 40, 350; X, Y = lambda i: x0 + S * i, lambda j: y0 - S * j
    P += [line(X(i), Y(0), X(i), Y(n), GRID, 1.8) + line(X(0), Y(i), X(n), Y(i), GRID, 1.8) for i in range(n + 1)]
    for i in range(n + 1):
        for j in range(n + 1):
            if i in (0, n) or j in (0, n): P.append(square(X(i), Y(j), BLUE, 5)); continue
            k = (j - 1) * 3 + i; c = RED if k == 5 else GREEN if k in (2, 4, 6, 8) else DARK; P += [f'<circle cx="{X(i)}" cy="{Y(j)}" r="19" fill="#fff" stroke="{c}" stroke-width="2.4"/>', text(X(i), Y(j) + 7, str(k), c, size=20)]
    P += [text(X(i), Y(0) + 32, str(i), size=17) for i in range(1, 4)] + [text(X(0) - 18, Y(j) + 6, str(j), size=17) for j in range(1, 4)] + [text(X(4), Y(0) + 32, 'i', INK, size=19), text(X(0) - 18, Y(4) + 6, 'j', INK, size=19)]
    save('numbering.svg', 370, 396, P, 'Grid with 3 by 3 interior nodes numbered 1 to 9, row by row from the bottom left. Node 5 is connected to nodes 2, 4, 6 and 8.')


def matrix2d():
    N, n = 4, 3; T = 2 * np.eye(n) - np.eye(n, k=1) - np.eye(n, k=-1); A = np.kron(np.eye(n), T) + np.kron(T, np.eye(n)); P, c, o = [], 40, 34
    P += [f'<rect x="{o}" y="{o + 4 * c}" width="{9 * c}" height="{c}" fill="#fdecec"/>']
    for r in range(9):
        P += [text(o - 14, o + r * c + 26, str(r + 1), RED if r == 4 else INK, size=15), text(o + r * c + 20, o - 10, str(r + 1), GREEN if r in (1, 3, 5, 7) else RED if r == 4 else INK, size=15)]
        for q in range(9):
            v = int(A[r, q]); col = (RED if q == 4 else GREEN) if r == 4 and v else DARK if v else AXIS
            P.append(text(o + q * c + 20, o + r * c + 27, str(v).replace('-', '−') if v else '·', col, size=18))
    P += [line(o + 3 * k * c, o, o + 3 * k * c, o + 9 * c, INK if k in (0, 3) else AXIS, 1.6) + line(o, o + 3 * k * c, o + 9 * c, o + 3 * k * c, INK if k in (0, 3) else AXIS, 1.6) for k in range(4)]
    save('matrix2d.svg', o + 9 * c + 14, o + 9 * c + 14, P, 'The 9 by 9 matrix in 3 by 3 blocks. Diagonal blocks have 4 on the diagonal and minus 1 beside it; the neighboring blocks are minus the identity. Row 5 has 4 in column 5 and minus 1 in columns 2, 4, 6 and 8.')


if __name__ == '__main__':
    samples(); grid(); secants(); roundoff(); boundary(); string(); ghost_nodes(); nonuniform(); grid2d(); stencil2d(); numbering(); matrix2d()
    stencil_rows('stencils.svg', [('forward, u′', {0: '−1', 1: '1'}, '/ h', ORANGE), ('backward, u′', {-1: '−1', 0: '1'}, '/ h', GREEN), ('central, u′', {-1: '−1', 0: '0', 1: '1'}, '/ (2h)', BLUE), ('central, u″', {-1: '1', 0: '−2', 1: '1'}, '/ h²', PURPLE)],
                 'Weights on the nodes i-2 to i+2. Forward: -1, 1 at i, i+1. Backward: -1, 1 at i-1, i. Central first derivative: -1, 0, 1. Central second derivative: 1, -2, 1.')
    stencil_rows('stencils4.svg', [('three points, u′', {-1: '−1', 0: '0', 1: '1'}, '/ (2h)', BLUE), ('five points, u′', {-2: '1', -1: '−8', 0: '0', 1: '8', 2: '−1'}, '/ (12h)', BLUE), ('five points, u″', {-2: '−1', -1: '16', 0: '−30', 1: '16', 2: '−1'}, '/ (12h²)', PURPLE)],
                 'Weights of the second-order and fourth-order central formulas: -1, 0, 1 over 2h; 1, -8, 0, 8, -1 over 12h; -1, 16, -30, 16, -1 over 12 h squared.')
    print({k: np.array(v) for k, v in convergence().items()}); print(grid_convergence()); print('2D', [poisson_error(n, 2) for n in (4, 8, 16, 32)])
