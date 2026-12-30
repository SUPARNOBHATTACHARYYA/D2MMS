"""Draws every figure of Lecture 3.4 from computed data. Run from this folder.

Bar: L = 2 m, EA = 1e5 N, p = 100 N/m, P = 100 N, fixed at x = 0. The SVG helpers are those of Lectures 3.1 and 3.3.
"""
import importlib.util
import numpy as np
from scipy.spatial import Delaunay

_s = importlib.util.spec_from_file_location('fd', '../../07-finite-differences/figs/make_figs.py'); fd = importlib.util.module_from_spec(_s)
import sys; sys.path.insert(0, '../../05-numerical-odes/figs'); _s.loader.exec_module(fd)
from make_figs import AXIS, DARK, GRID, INK, RED, Panel, dot, line, save, sub, text  # Lecture 3.1
arrow, square, BLUE, ORANGE, GREEN, PURPLE = fd.arrow, fd.square, fd.BLUE, fd.ORANGE, fd.GREEN, fd.PURPLE
EL = [BLUE, GREEN, PURPLE]                                   # element colors, also used in the slides
L, EA, AREA, LOAD, END = 2., 1e5, 1e-6, 100., 100.
G3 = np.polynomial.legendre.leggauss(3)


# ---------------------------------------------------------------- finite element solution of -(EA u')' = p, u(0) = 0, EA u'(L) = P
def bar(n, p=lambda x: LOAD, P=END, length=L, ea=EA):
    x = np.linspace(0, length, n + 1); K = np.zeros((n + 1, n + 1)); F = np.zeros(n + 1)
    for e in range(n):
        le = x[e + 1] - x[e]; K[e:e + 2, e:e + 2] += ea / le * np.array([[1, -1], [-1, 1]])
        for s, w in zip(*G3): N = np.array([1 - s, 1 + s]) / 2; F[e:e + 2] += w * N * p(N @ x[e:e + 2]) * le / 2
    F[-1] += P; d = np.zeros(n + 1); d[1:] = np.linalg.solve(K[1:, 1:], F[1:])
    return x, d, K, F


def exact(x): return ((END + LOAD * L) * x - LOAD * x ** 2 / 2) / EA
def force(x): return END + LOAD * (L - x)


def norms(x, d):                                             # L2 and energy norm of u - u_h, three Gauss points per element
    a = b = 0
    for e in range(len(d) - 1):
        le = x[e + 1] - x[e]
        for s, w in zip(*G3): N = np.array([1 - s, 1 + s]) / 2; z = N @ x[e:e + 2]; a += w * le / 2 * (exact(z) - N @ d[e:e + 2]) ** 2; b += w * le / 2 * (force(z) - EA * (d[e + 1] - d[e]) / le) ** 2 / EA
    return np.sqrt(a), np.sqrt(b)


# ---------------------------------------------------------------- drawing parts
def wall(x, y0, y1): return line(x, y0, x, y1, INK, 3) + ''.join(line(x, y, x - 12, y + 12, INK, 1.4) for y in np.arange(y0, y1 - 4, 13))
def path(pts, c, w=2.8, fill='none', dash=''): return '<polyline points="' + ' '.join(f'{a:.1f},{b:.1f}' for a, b in pts) + f'" fill="{fill}" stroke="{c}" stroke-width="{w}"' + (f' stroke-dasharray="{dash}"' if dash else '') + '/>'
def rect(x, y, w, h, c=INK, fill='#eef1f4', sw=2): return f'<rect x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{h:.1f}" fill="{fill}" stroke="{c}" stroke-width="{sw}"/>'
def ring(x, y, s, c=INK, r=15): return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="#fff" stroke="{c}" stroke-width="2"/>' + text(x, y + 6, s, c, size=17)
def both(a, b, y, c=INK): m = (a + b) / 2; return arrow(m, y, a + 2, y, c, 1.6) + arrow(m, y, b - 2, y, c, 1.6)


def field():
    P, f = [], lambda s: np.sin(np.pi * s) * (1 + .5 * s) * .8 + .12; z = np.linspace(0, 1, 200); k = np.linspace(0, 1, 6)
    for q, t in enumerate(('continuous field u(x)', 'finite differences: values at nodes', 'finite elements: a function u_h(x)')):
        X, Y = lambda s: 30 + 345 * q + 290 * s, lambda v: 190 - 135 * v
        P += [line(X(0), Y(0), X(1), Y(0), AXIS, 1.6), path([(X(a), Y(b)) for a, b in zip(z, f(z))], DARK if q == 0 else AXIS, 3 if q == 0 else 1.8, dash='' if q == 0 else '6 5')]
        if q == 2: P += [path([(X(a), Y(b)) for a, b in zip(k, f(k))], BLUE, 3)]
        if q: P += [line(X(a), Y(0), X(a), Y(f(a)), GRID, 1.6) + dot(X(a), Y(f(a)), BLUE, 6) + dot(X(a), Y(0), INK, 3) for a in k]
        P.append(text(X(.5), 226, t.replace('u_h(x)', sub('u', 'h') + '(x)'), DARK, size=18))
    save('field.svg', 1040, 240, P, 'Three pictures of one field: the continuous curve, separate values at six nodes, and a piecewise linear function through nodal values.')


def mesh():
    P, X = [], lambda s: 120 + 660 * s
    P += [wall(X(0), 18, 72), rect(X(0), 28, 660, 34), text(X(.5), 52, 'continuous bar, 0 ≤ x ≤ L', DARK, size=19)]
    for e in range(3):
        a, b = X(e / 3), X((e + 1) / 3); P += [line(a, 150, b, 150, EL[e], 9), text((a + b) / 2, 128, f'element {e + 1}', EL[e], size=19), both(a + 10, b - 10, 212), text((a + b) / 2, 202, sub('ℓ', str(e + 1)), size=19)]
        P += [text(a + 28, 180, '1', EL[e], size=16), text(b - 28, 180, '2', EL[e], size=16)]
    P += [ring(X(i / 3), 150, str(i + 1), DARK, 16) for i in range(4)] + [text(X(1) + 34, 156, 'nodes', DARK, 'start', 18), text(X(1) + 34, 182, 'local numbers', INK, 'start', 16)]
    save('mesh.svg', 960, 226, P, 'A bar and its mesh with three elements and four nodes. Nodes carry circled global numbers 1 to 4; inside each element small numbers 1 and 2 give the local node numbers.')


def bar_fig():
    P, a, b, y = [], 120, 750, 100
    P += [wall(a, 60, 140), rect(a, y - 22, b - a, 44)]
    P += [arrow(u, y - 44, u + 34, y - 44, ORANGE, 2) for u in np.arange(a + 14, b - 30, 47)] + [text((a + b) / 2, 34, 'distributed axial load p(x)', ORANGE, size=19)]
    P += [arrow(b, y, b + 84, y, RED, 3.4), text(b + 60, y - 14, 'P', RED, size=22), arrow(a, 158, a + 80, 158, INK, 1.8), text(a + 94, 164, 'x', size=20), text((a + b) / 2, y + 7, 'E, A', DARK, size=20)]
    P += [line(b, y + 26, b, 204, AXIS, 1.4), line(a, 142, a, 204, AXIS, 1.4), both(a, b, 196), text((a + b) / 2, 188, 'L', size=20), text(a - 20, 106, 'u(0) = 0', BLUE, 'end', 18)]
    P += [arrow(500, y + 40, 570, y + 40, BLUE, 2), text(580, y + 46, 'u(x)', BLUE, 'start', 18)]
    save('bar.svg', 860, 212, P, 'Elastic bar fixed at x = 0, loaded by a distributed axial load p and an end force P, both acting in the positive x direction.')


def fbd():
    P = []; a, b, y = 170, 390, 92
    P += [rect(a, y - 34, b - a, 68), arrow(a, y, a - 100, y, BLUE, 3), text(a - 62, y - 16, 'S(x)', BLUE, size=21), arrow(b, y, b + 100, y, BLUE, 3), text(b + 76, y - 16, 'S(x + Δx)', BLUE, size=21)]
    P += [arrow(u, y - 54, u + 36, y - 54, ORANGE, 2) for u in np.arange(a + 8, b - 30, 54)] + [text(280, 22, 'p Δx', ORANGE, size=21), both(a, b, y + 56), text(280, y + 82, 'Δx', size=20)]
    save('fbd.svg', 560, 182, P, 'Free body of a bar segment of length delta x: internal force S(x) to the left on the left face, S(x + delta x) to the right on the right face, load p delta x to the right.')


def shape():
    P = []; p = Panel(P, 50, 30, 440, 190, (0, 1), (0, 1.12)); z = [0, 1]
    p.curve(z, [1, 0], BLUE, 3.2); p.curve(z, [0, 1], ORANGE, 3.2); P += [line(p.X(0), p.Y(1), p.X(1), p.Y(1), GRID, 1.6, '5 5')]
    P += [text(p.X(.13), p.Y(.97), sub('N', '1'), BLUE, 'start', 22), text(p.X(.87), p.Y(.97), sub('N', '2'), ORANGE, 'end', 22), text(38, p.Y(1) + 6, '1', size=18), text(38, p.Y(0) + 6, '0', size=18)]
    P += [dot(p.X(v), p.Y(0), DARK, 7) + text(p.X(v), p.Y(0) + 34, sub('x', str(i)), DARK, size=20) for i, v in ((1, 0), (2, 1))] + [both(p.X(0) + 24, p.X(1) - 24, p.Y(0) + 28), text(p.X(.5), p.Y(0) + 22, '', size=18), text(p.X(.5), p.Y(0) + 52, sub('ℓ', 'e'), size=20)]
    save('shape.svg', 540, 280, P, 'The two linear shape functions on one element. N1 falls from 1 to 0, N2 rises from 0 to 1.')


def hats():
    P, X = [], lambda i: 60 + 150 * (i - 1); Y = lambda v: 150 - 105 * v
    P.append(line(X(1), Y(0), X(5), Y(0), AXIS, 1.8))
    for i in range(1, 6):
        c = RED if i == 3 else AXIS; P.append(path([(X(j), Y(j == i)) for j in range(max(1, i - 1), min(5, i + 1) + 1)], c, 3.4 if i == 3 else 1.8))
    P += [dot(X(i), Y(0), RED if i == 3 else DARK, 6) + text(X(i), Y(0) + 32, str(i), RED if i == 3 else DARK, size=19) for i in range(1, 6)] + [text(X(3), Y(1) - 12, sub('N', '3') + '(x)', RED, size=21)]
    save('hats.svg', 720, 196, P, 'Global hat functions on a mesh with five nodes. The function of node 3 is 1 at node 3, falls to 0 at nodes 2 and 4, and is zero elsewhere.')


def mapping():
    P = []; a, b, c, d = 50, 330, 560, 860
    P += [line(a, 90, b, 90, DARK, 5), line(c, 90, d, 90, BLUE, 5)] + [dot(v, 90, DARK, 7) + text(v, 126, s, DARK, size=20) for v, s in ((a, 'ξ = −1'), (190, '0'), (b, 'ξ = 1'))]
    P += [dot(v, 90, BLUE, 7) for v in (c, 710, d)] + [text(c, 126, sub('x', '1'), BLUE, size=20), text(d, 126, sub('x', '2'), BLUE, size=20), text(710, 126, '½(' + sub('x', '1') + ' + ' + sub('x', '2') + ')', BLUE, size=20)]
    P += [text(190, 56, 'reference element, length 2', DARK, size=18), text(710, 56, 'physical element, length ' + sub('ℓ', 'e'), BLUE, size=18), arrow(385, 90, 505, 90, INK, 2.2), text(445, 74, 'x(ξ)', size=20)]
    save('mapping.svg', 920, 146, P, 'Mapping from the reference element from minus 1 to 1 onto the physical element from x1 to x2. The middle xi = 0 goes to the midpoint.')


def element():
    P = []; a, l, d1, d2, y1, y2 = 60, 330, 60, 120, 36, 116
    P += [rect(a, y1, l, 34, AXIS, '#f3f2ee'), rect(a + d1, y2, l + d2 - d1, 34, BLUE, '#e3eefb'), text(a + l / 2, y1 + 24, 'undeformed, length ' + sub('ℓ', 'e'), INK, size=18), text(a + d1 + (l + d2 - d1) / 2, y2 + 24, 'deformed', BLUE, size=18)]
    for x, d, s in ((a, d1, '1'), (a + l, d2, '2')): P += [line(x, y1 + 34, x, 196, AXIS, 1.4, '5 4'), line(x + d, y2 + 34, x + d, 196, BLUE, 1.4, '5 4'), arrow(x, 186, x + d, 186, RED, 2), text(x + d / 2, 212, sub('d', s), RED, size=20)]
    save('element.svg', 560, 222, P, 'An element before and after deformation. Its ends move by d1 and d2, so its length changes by d2 minus d1. Displacements are drawn strongly enlarged.')


def gauss():
    P = []
    for q, (pts, t) in enumerate((([0], 'one point: exact up to degree 1'), ([-3 ** -.5, 3 ** -.5], 'two points: exact up to degree 3'))):
        X = lambda s: 60 + 460 * q + 170 * (s + 1); P += [line(X(-1), 56, X(1), 56, DARK, 4), text(X(0), 24, t, DARK, size=18)] + [line(X(s), 46, X(s), 66, DARK, 3) + text(X(s), 94, n, size=18) for s, n in ((-1, '−1'), (1, '1'))]
        P += [dot(X(s), 56, RED, 7) + text(X(s), 94, '0' if s == 0 else ('−' if s < 0 else '') + '1/√3', RED, size=18) for s in pts]
    save('gauss.svg', 920, 106, P, 'Gauss points on the reference element: one point at 0; two points at plus and minus one over root 3.')


def connectivity():
    P, X, c, ox, oy = [], lambda i: 50 + 125 * (i - 1), 58, 560, 34
    for e in range(3): P += [line(X(e + 1), 80, X(e + 2), 80, EL[e], 8), text((X(e + 1) + X(e + 2)) / 2, 56, str(e + 1), EL[e], size=20)]
    P += [ring(X(i), 80, str(i), DARK) for i in range(1, 5)] + [text(X(2.5), 26, 'elements and global nodes', INK, size=17)]
    for e in range(3):
        x0 = 44 + 140 * e; P += [text(x0 + 52, 156, f'element {e + 1}', EL[e], size=17)]
        for r in range(2):
            P += [text(x0 + 24 + 48 * r, 180, str(e + 1 + r), INK, size=15), text(x0 - 10, 210 + 40 * r, str(e + 1 + r), INK, size=15)] + [rect(x0 + 48 * s, 186 + 40 * r, 48, 40, EL[e], '#fff', 1.8) + text(x0 + 24 + 48 * s, 212 + 40 * r, sub('k', str(e + 1)) if r == s else '−' + sub('k', str(e + 1)), EL[e], size=18) for s in range(2)]
    for r in range(4):
        P += [text(ox - 16, oy + c * r + 36, str(r + 1), size=16), text(ox + c * r + 29, oy - 10, str(r + 1), size=16)] + [rect(ox + c * s, oy + c * r, c, c, GRID, '#fff', 1.4) for s in range(4)]
    for e in range(3):
        P.append(f'<rect x="{ox + c * e + 3 + e % 2 * 0}" y="{oy + c * e + 3}" width="{2 * c - 6}" height="{2 * c - 6}" fill="{EL[e]}" fill-opacity=".13" stroke="{EL[e]}" stroke-width="2.4"/>')
    save('connectivity.svg', 820, 284, P, 'Three elements, their 2 by 2 matrices labeled with global node numbers, and the 4 by 4 global matrix. The three blocks overlap in the entries (2,2) and (3,3).')


def loads():
    P, X = [], lambda i: 70 + 220 * i
    P += [text(X(1.5), 22, 'uniform load p', ORANGE, size=19), line(X(0), 62, X(3), 62, DARK, 6)] + [arrow(u, 42, u + 32, 42, ORANGE, 2) for u in np.arange(X(0) + 8, X(3) - 30, 44)]
    for e in range(3):
        a, b = X(e) + 10, X(e + 1) - 10; P.append(line(a, 128, b, 128, EL[e], 6))
        for v, s in ((a, 1), (b, -1)): P += [dot(v, 128, EL[e], 5), arrow(v, 128 - 20, v + 38 if s > 0 else v + 38, 108, EL[e], 2)] if s > 0 else [dot(v, 128, EL[e], 5), arrow(v - 38, 108, v, 108, EL[e], 2)]
        P += [text(a + 16, 98, '½pℓ', EL[e], size=16), text(b - 18, 98, '½pℓ', EL[e], size=16)]
    P += [line(X(0), 200, X(3), 200, DARK, 4)] + [dot(X(i), 200, DARK, 7) + arrow(X(i), 178, X(i) + (34 if i in (0, 3) else 68), 178, ORANGE, 2.8) + text(X(i), 236, t, DARK, size=19) for i, t in enumerate(('½pℓ', 'pℓ', 'pℓ', '½pℓ'))]
    save('loads.svg', 800, 250, P, 'A uniform axial load is split into forces of p l over 2 at both nodes of each element. At interior nodes two such forces add up to p l.')


def assembly():                                              # K of three elements; every element is one click in the slides
    P, c, h, ox, oy = [], 150, 62, 60, 34; w = 4 * c
    P += [text(ox + c * (i + .5), 22, str(i + 1), INK, size=17) + text(ox - 26, oy + h * (i + .5) + 6, str(i + 1), INK, size=17) for i in range(4)]
    P += [text(ox + c * (s + .5), oy + h * (r + .5) + 7, '0', AXIS, size=21) for r in range(4) for s in range(4) if abs(r - s) > 1]
    P += [line(x, oy, x, oy + 4 * h, INK, 2) + line(x, oy, x + d, oy, INK, 2) + line(x, oy + 4 * h, x + d, oy + 4 * h, INK, 2) for x, d in ((ox - 4, 9), (ox + w + 4, -9))]
    for e in range(3):
        k, g = sub('k', str(e + 1)), [f'<rect x="{ox + c * e + 4}" y="{oy + h * e + 3}" width="{2 * c - 8}" height="{2 * h - 6}" fill="{EL[e]}" fill-opacity=".10" stroke="{EL[e]}" stroke-width="1.8"/>']
        for r in (e, e + 1):
            for s in (e, e + 1):
                x = ox + c * (s + .5)
                if r != s: q, a = '−' + k, 'middle'
                elif r == e and e: q, a, x = '+ ' + k, 'start', x + 4            # second share of a shared node
                elif r == e + 1 and e < 2: q, a, x = k, 'end', x - 6              # first share of a shared node
                else: q, a = k, 'middle'
                g.append(text(x, oy + h * (r + .5) + 7, q, EL[e], a, 22))
        P.append('<g class="fragment">' + ''.join(g) + '</g>')
    save('assembly.svg', 700, 292, P, 'Global 4 by 4 stiffness matrix filled element by element. The diagonal entries of nodes 2 and 3 are the sums k1 + k2 and k2 + k3.')


def reaction():
    P, a, b, y = [], 190, 670, 80; P += [rect(a, y - 18, b - a, 36), arrow(a, y, a - 120, y, GREEN, 3.4), text(a - 74, y - 16, '300 N', GREEN, size=20), arrow(b, y, b + 80, y, RED, 3.4), text(b + 44, y - 16, '100 N', RED, size=20)]
    P += [arrow(u, y - 38, u + 34, y - 38, ORANGE, 2) for u in np.arange(a + 10, b - 30, 48)] + [text((a + b) / 2, 24, '100 N/m over 2 m: 200 N', ORANGE, size=19)]
    save('reaction.svg', 860, 112, P, 'Free body of the whole bar: reaction of 300 N to the left, distributed load of 200 N in total and end force of 100 N to the right.')


def solution():
    x, d, _, _ = bar(2); z = np.linspace(0, L, 201); P = []
    p = Panel(P, 70, 40, 440, 290, (0, 2), (0, 4.4), (0, .5, 1, 1.5, 2), (0, 1, 2, 3, 4), 'x in m', 'u in mm', grid=True)
    p.curve(z, 1e3 * exact(z), DARK, 2.8); p.curve(x, 1e3 * d, BLUE, 2.8); p.dots(x, 1e3 * d, BLUE, 6)
    for a in (.5, 1.5): p.seg(a, 1e3 * exact(a), a, 1e3 * np.interp(a, x, d), RED, 4)
    p.note(.62, 1.62, 'exact', DARK, 'end', -8, -14, 19); p.note(1.06, 1.9, 'finite elements', BLUE, 'start', 6, 10, 19); P.append(line(p.X(1), 40, p.X(1), 330, AXIS, 1.4, '5 5'))
    save('displacement.svg', 540, 388, P, 'Exact quadratic displacement and piecewise linear finite element displacement of the bar with two elements. They agree at the nodes x = 0, 1 and 2 m and differ between them.')
    P = []; p = Panel(P, 70, 40, 440, 290, (0, 2), (0, 340), (0, .5, 1, 1.5, 2), (0, 100, 200, 300), 'x in m', 'σ in MPa', grid=True)
    p.curve(z, force(z) / AREA / 1e6, DARK, 2.8)
    s = np.diff(d) / np.diff(x) * EA / AREA / 1e6
    for e in range(2): p.curve(x[e:e + 2], [s[e]] * 2, BLUE, 3.4); p.dots([x[e:e + 2].mean()], [s[e]], RED, 5.5); p.note(x[e:e + 2].mean(), s[e], f'{s[e]:.0f}', BLUE, 'middle', 22, -12, 19)
    P.append(line(p.X(1), 40, p.X(1), 330, AXIS, 1.4, '5 5')); p.note(.1, 292, 'exact', DARK, 'start', 12, -12, 19)
    save('stress.svg', 540, 388, P, 'Exact stress, falling linearly from 300 to 100 MPa, and finite element stress: 250 MPa in element 1 and 150 MPa in element 2, with a jump at x = 1 m. The two agree at the element midpoints.')


def convergence():
    P, lg, ns = [], np.log10, 2 ** np.arange(1, 7); u, v = np.sqrt(np.trapezoid(exact(t := np.linspace(0, L, 200001)) ** 2, t)), np.sqrt(np.trapezoid(force(t) ** 2 / EA, t))
    E = np.array([norms(*bar(n)[:2]) for n in ns]) / (u, v); h = L / ns
    p = Panel(P, 80, 44, 430, 310, (-1.62, .12), (-5.1, -.4), (), (-5, -4, -3, -2, -1), sub('ℓ', 'e') + ' in m', 'relative error', log=True)
    for a, n in zip(h, ns): P += [line(p.X(lg(a)), 44, p.X(lg(a)), 354, GRID, 1), text(p.X(lg(a)), 376, f'1/{n // 2}' if n > 2 else '1', size=15)]
    for k, c, q, t in ((1, ORANGE, 1, 'energy norm'), (0, BLUE, 2, sub('L', '2') + ' norm')):
        y0 = lg(E[0, k]) + (.33 if k == 0 else .3); p.seg(lg(h[-1]), y0 - q * lg(32), 0, y0, AXIS, 2, '6 5'); p.curve(lg(h), lg(E[:, k]), c); p.dots(lg(h), lg(E[:, k]), c, 5)
        p.note(lg(h[3 if q == 1 else 4]), y0 - q * lg(8 if q == 1 else 16), f'slope {q}', INK, 'end', -10, -8, 17); p.note(lg(h[2] if k == 0 else h[5]), lg(E[2 if k == 0 else 5, k]), t, c, 'start', 10, 28, 18)
    save('convergence.svg', 535, 408, P, 'Relative errors of the bar solution for 2 to 64 elements on logarithmic axes. The L2 error follows slope 2, the energy error follows slope 1.')
    return ns, h, E, np.log2(E[:-1] / E[1:]), (u, v)


def quadratic():
    P = []; p = Panel(P, 50, 26, 470, 250, (-1, 1), (-.25, 1.12)); z = np.linspace(-1, 1, 101); P += [line(p.X(-1), p.Y(1), p.X(1), p.Y(1), GRID, 1.6, '5 5')]
    for f, c, i, x, dx, dy in ((z * (z - 1) / 2, BLUE, '1', -.86, 6, 0), (1 - z * z, GREEN, '2', 0, 0, -14), (z * (z + 1) / 2, ORANGE, '3', .86, -6, 0)): p.curve(z, f, c, 3); p.note(x, np.interp(x, z, f), sub('N', i), c, 'start' if i == '1' else 'middle' if i == '2' else 'end', dx + (10 if i == '1' else -10 if i == '3' else 0), dy + (-4 if i != '2' else 0), 21)
    P += [dot(p.X(v), p.Y(0), DARK, 6) + text(p.X(v) - (22 if v < 0 else 0), p.Y(0) + 30, s, DARK, size=18) for v, s in ((-1, '−1'), (0, '0'), (1, '1'))] + [text(36, p.Y(1) + 6, '1', size=18), text(p.X(1) + 22, p.Y(0) + 6, 'ξ', size=20)]
    save('quadratic.svg', 560, 292, P, 'The three quadratic shape functions on the reference element. Each is 1 at its own node and 0 at the other two.')


def plate_meshes():
    R, a = .35, 1.; rng = np.random.default_rng(2); P = []
    edge = [(-a + 2 * a * k / 8, s) for k in range(9) for s in (-a, a)] + [(s, -a + 2 * a * k / 8) for k in range(1, 8) for s in (-a, a)]
    hole = [(R * np.cos(t), R * np.sin(t)) for t in np.arange(16) * np.pi / 8]
    ring2 = [(.55 * np.cos(t), .55 * np.sin(t)) for t in (np.arange(16) + .5) * np.pi / 8]
    inner = [(x, y) for x in np.arange(-.75, .8, .25) for y in np.arange(-.75, .8, .25) if np.hypot(x, y) > .7]
    pts = np.array(edge + hole + ring2 + [(x + rng.uniform(-.03, .03), y + rng.uniform(-.03, .03)) for x, y in inner]); T = Delaunay(pts).simplices; T = T[np.hypot(*pts[T].mean(1).T) > R * .98]
    ar = np.array([np.linalg.det(np.c_[np.ones(3), pts[t]]) / 2 for t in T]); assert abs(ar).min() > 1e-3 and abs(abs(ar).sum() - (4 - 8 * R * R * np.sin(np.pi / 8))) < 1e-9
    onb = lambda q: abs(max(abs(q[0]), abs(q[1])) - a) < 1e-9 or abs(np.hypot(*q) - R) < 1e-9
    def draw(o, elems, nodes, title):
        X, Y = lambda v: o + 135 * v, lambda v: 170 - 135 * v
        for t in elems: P.append('<polygon points="' + ' '.join(f'{X(x):.1f},{Y(y):.1f}' for x, y in nodes[t]) + f'" fill="#f3f6fa" stroke="{INK}" stroke-width="1.1"/>')
        P.extend(dot(X(x), Y(y), BLUE if onb((x, y)) else DARK, 2.6) for x, y in nodes); P.append(text(o, 336, title, DARK, size=18))
    o = 160; P += [rect(o - 135, 35, 270, 270, BLUE, '#e9eef4', 2.6), f'<circle cx="{o}" cy="170" r="{135 * R}" fill="#fff" stroke="{BLUE}" stroke-width="2.6"/>', text(o - 90, 80, 'Ω', DARK, size=24), text(o + 116, 60, '∂Ω', BLUE, 'end', 20), text(o, 336, 'plate with a hole', DARK, size=18)]
    draw(480, T, pts, f'{len(T)} triangles, {len(pts)} nodes')
    m, r = 32, 5; Q = [];
    for j in range(r):
        for k in range(m):
            t = 2 * np.pi * k / m; c, s = np.cos(t), np.sin(t); out = 1 / max(abs(c), abs(s)); w = (j / (r - 1)) ** 1.15; Q.append(((1 - w) * R * c + w * out * c, (1 - w) * R * s + w * out * s))
    Q = np.array(Q); quads = [[j * m + k, j * m + (k + 1) % m, (j + 1) * m + (k + 1) % m, (j + 1) * m + k] for j in range(r - 1) for k in range(m)]; draw(800, quads, Q, f'{len(quads)} quadrilaterals, {len(Q)} nodes')
    save('meshes2d.svg', 960, 350, P, 'A square plate with a circular hole, meshed with triangles and with quadrilaterals. Nodes on the boundary are blue, interior nodes are dark.')
    print('2D meshes', len(T), len(pts), len(quads), len(Q))


def triangles():
    P = []; C = [(0, 0), (1, 0), (0, 1)]; ax = lambda o, x, y, z: (o + 125 * x - 95 * y, 180 + 30 * x + 22 * y - 118 * z)        # parallel projection, y toward the viewer
    P += [f'<polygon points="50,190 210,190 50,30" fill="#f3f6fa" stroke="{INK}" stroke-width="2.4"/>', arrow(50, 190, 262, 190, INK, 1.4), arrow(50, 190, 50, 4, INK, 1.4), text(270, 212, 'ξ', size=20), text(30, 16, 'η', size=20)]
    P += [dot(x, y, c, 7) + text(x + dx, y + dy, s, c, a, 17) for (x, y), c, s, dx, dy, a in (((50, 190), BLUE, '1 (0, 0)', 0, 28, 'middle'), ((210, 190), ORANGE, '2 (1, 0)', 0, 28, 'middle'), ((50, 30), GREEN, '3 (0, 1)', 14, -4, 'start'))]
    for i, (c, f) in enumerate(((BLUE, 'N₁ = 1 − ξ − η'), (ORANGE, 'N₂ = ξ'), (GREEN, 'N₃ = η'))):
        o = 395 + 240 * i; b = [ax(o, *q, 0) for q in C]; t = [ax(o, *q, k == i) for k, q in enumerate(C)]
        P += ['<polygon points="' + ' '.join(f'{a:.1f},{d:.1f}' for a, d in b) + f'" fill="#f3f2ee" stroke="{AXIS}" stroke-width="1.6"/>', line(*b[i], *t[i], c, 1.8, '5 4'), '<polygon points="' + ' '.join(f'{a:.1f},{d:.1f}' for a, d in t) + f'" fill="{c}" fill-opacity=".22" stroke="{c}" stroke-width="2.4"/>']
        P += [text(b[0][0] - (12 if i == 0 else 0), b[0][1] - 8, '1', INK, size=15), text(b[1][0] + 2, b[1][1] + 18, '2', INK, size=15), text(b[2][0], b[2][1] + 18, '3', INK, size=15), text(o + 15, 252, f, c, size=18)]
    save('triangle.svg', 1010, 262, P, 'Reference triangle with nodes (0,0), (1,0), (0,1) and the three linear shape functions drawn as planes. Each plane has height 1 at its own node and 0 at the other two.')


if __name__ == '__main__':
    for f in (field, mesh, bar_fig, fbd, shape, hats, mapping, element, gauss, connectivity, assembly, loads, reaction, solution, quadratic, plate_meshes, triangles): f()
    x, d, K, F = bar(2); print('two elements', d, F, K @ d - F, 'stress', np.diff(d) * EA / AREA / 1e6, 'Pi', d @ K @ d / 2 - F @ d, 'abs', norms(x, d))
    ns, h, E, r, nu = convergence(); print(nu); [print(n, a, f'{e[0]:.3e} {e[1]:.3e}') for n, a, e in zip(ns, h, E)]; print(r)
