"""Draws every figure of Lecture 3.2 from computed data. Run from this folder.

Rod: u_t = alpha u_xx on 0 < x < 1 m, u = 0 at both ends, u(x, 0) = 100 sin(pi x) K, alpha = 0.1 m^2/s.
The SVG helpers are those of Lecture 3.1.
"""
import sys
import numpy as np
sys.path.insert(0, '../../05-numerical-odes/figs')
from make_figs import AXIS, COL, DARK, GRID, INK, RED, Panel, dot, legend, line, save, sub, text  # Lecture 3.1

AL, UM = .1, 100.
BLUE, ORANGE, GREEN, PURPLE = COL['BE'], COL['FE'], COL['H'], COL['RK4']


def exact(x, t): return UM * np.exp(-AL * np.pi ** 2 * t) * np.sin(np.pi * np.asarray(x))


def second_difference(N):       # (N-1)x(N-1), length 1
    return (np.diag(-2. * np.ones(N - 1)) + np.diag(np.ones(N - 2), 1) + np.diag(np.ones(N - 2), -1)) * N ** 2


def march(method, U, dt, n, N):
    A, I = AL * second_difference(N), np.eye(N - 1)
    for _ in range(n): U = U + dt * A @ U if method == 'FE' else np.linalg.solve(I - dt * A, U)
    return U


def arrow(a, b, c, d, color=INK, w=2):
    L = np.hypot(c - a, d - b); u, v = (c - a) / L, (d - b) / L; e, f = c - 10 * u, d - 10 * v
    return line(a, b, e, f, color, w) + f'<polygon points="{c:.1f},{d:.1f} {e - 5 * v:.1f},{f + 5 * u:.1f} {e + 5 * v:.1f},{f - 5 * u:.1f}" fill="{color}"/>'


def spring(x0, x1, y, n=8, a=9):
    d = (x1 - x0 - 12) / n; p = [(x0, y), (x0 + 6, y)] + [(x0 + 6 + d * (i + .5), y + (a if i % 2 else -a)) for i in range(n)] + [(x1 - 6, y), (x1, y)]
    return '<polyline points="' + ' '.join(f'{u:.1f},{v:.1f}' for u, v in p) + f'" fill="none" stroke="{INK}" stroke-width="1.8" stroke-linejoin="round"/>'


def wall(x, y, side):
    return line(x, y - 32, x, y + 32, INK, 2.4) + ''.join(line(x, y + v, x + side * 10, y + v + 10, INK, 1.4) for v in range(-32, 32, 12))


def systems():
    P, x0, x1 = [], 60, 660
    for y, n, lab in ((50, 1, 'q(t)'), (150, 5, sub('q', '1') + '(t), …, ' + sub('q', '5') + '(t)'), (250, 0, 'u(x, t)')):
        P += [wall(x0, y, -1), wall(x1, y, 1), text(720, y + 7, lab, DARK, 'start', 23)]
        if n:
            c = x0 + (x1 - x0) * np.arange(1, n + 1) / (n + 1); s = 30 if n == 1 else 17; e = [x0] + [v for a in c for v in (a - s, a + s)] + [x1]
            P += [spring(e[2 * i], e[2 * i + 1], y) for i in range(n + 1)]
            P += [f'<rect x="{a - s:.1f}" y="{y - s:.1f}" width="{2 * s}" height="{2 * s}" fill="#e8f1fb" stroke="{BLUE}" stroke-width="2"/>' for a in c]
        else:
            P += [f'<rect x="{x0}" y="{y - 15}" width="{x1 - x0}" height="30" fill="#e8f1fb" stroke="{BLUE}" stroke-width="2"/>', line(330, y - 15, 330, y + 15, RED, 2.4), arrow(330, y + 34, 372, y + 34, RED), text(382, y + 41, 'u', RED, 'start', 20), arrow(x0, y + 60, 330, y + 60, INK, 1.6), text(195, y + 53, 'x', INK, size=20)]
    save('systems.svg', 920, 322, P, 'Three systems between two walls: one mass on springs with coordinate q(t), a chain of five masses with five coordinates, and an elastic bar whose cross section at x has the displacement u(x,t).')


def behavior():
    P = []; x = np.linspace(0, 1, 201)
    # elliptic: Laplace equation on the unit square, u = sin(pi x) on the top edge; exact u = sin(pi x) sinh(pi y)/sinh(pi)
    n, S, ox, oy = 40, 230, 40, 60; cm = [(68, 1, 84), (59, 82, 139), (33, 145, 140), (94, 201, 98), (253, 231, 37)]
    def color(v):
        v = min(max(v, 0), 1) * 4; i = min(int(v), 3); return '#%02x%02x%02x' % tuple(round(a + (b - a) * (v - i)) for a, b in zip(cm[i], cm[i + 1]))
    d = S / n
    for i in range(n):
        for j in range(n):
            X, Y = (i + .5) / n, (j + .5) / n
            P.append(f'<rect x="{ox + i * d:.2f}" y="{oy + S - (j + 1) * d:.2f}" width="{d + 1.2:.2f}" height="{d + 1.2:.2f}" shape-rendering="crispEdges" fill="{color(np.sin(np.pi * X) * np.sinh(np.pi * Y) / np.sinh(np.pi))}"/>')
    P += [text(ox + S / 2, oy + S + 24, 'x'), text(ox - 14, oy + S / 2, 'y'), text(ox + S / 2, 26, 'Elliptic: equilibrium', DARK, size=20)]
    # parabolic: heat pulse exp(-(x-.5)^2/(4 s)), s = s0 + alpha t (exact on the infinite line)
    p = Panel(P, 370, 60, 240, 230, (0, 1), (0, 1.1), (), (), 'x', ''); P.append(text(490, 26, 'Parabolic: diffusion', DARK, size=20))
    for at, o in ((0, 1), (.002, .75), (.006, .55), (.016, .4)): s0 = .0012; p.curve(x, np.sqrt(s0 / (s0 + at)) * np.exp(-(x - .5) ** 2 / 4 / (s0 + at)), ORANGE, 2.8, op=o)
    p.note(.56, 1, 't = 0', ORANGE, 'start', 0, 0, 17); p.note(.74, .3, 'later', ORANGE, 'start', 0, 0, 17)
    # hyperbolic: the same pulse at rest splits into two halves (d'Alembert)
    q = Panel(P, 690, 60, 240, 230, (0, 1), (0, 1.1), (), (), 'x', ''); P.append(text(810, 26, 'Hyperbolic: propagation', DARK, size=20))
    g = lambda z: np.exp(-(z - .5) ** 2 / .0048)
    for ct, o in ((0, .4), (.28, 1)): q.curve(x, .5 * (g(x - ct) + g(x + ct)), BLUE, 2.8, op=o)
    q.note(.56, 1, 't = 0', BLUE, 'start', 0, 0, 17); q.note(.22, .6, 'later', BLUE); q.note(.78, .6, 'later', BLUE)
    P += [arrow(q.X(.86), q.Y(.4), q.X(.97), q.Y(.4), BLUE), arrow(q.X(.14), q.Y(.4), q.X(.03), q.Y(.4), BLUE)]
    save('behavior.svg', 960, 352, P, 'Left: solution of the Laplace equation on a square with one heated edge. Middle: a heat pulse that spreads and becomes lower. Right: a displacement pulse that splits into two halves which travel left and right without change of shape.')


def boundaries():
    P = []
    for i, (n, c) in enumerate((('Dirichlet', BLUE), ('Neumann', ORANGE), ('Robin', GREEN))):
        x, y = 20 + 325 * i, 74
        P += [text(x + 130, 26, n, c, size=22), f'<rect x="{x}" y="{y - 22}" width="190" height="44" fill="#f3f1ec" stroke="{INK}" stroke-width="1.8"/>', line(x + 190, y - 34, x + 190, y + 34, c, 4)]
        if i == 0: P.append(text(x + 204, y + 7, 'T given', c, 'start', 19))
        if i == 1: P += [arrow(x + 196, y + v, x + 240, y + v, c, 2.4) for v in (-14, 0, 14)] + [text(x + 248, y + 7, sub('q', 'n'), c, 'start', 21)]
        if i == 2: P += ['<path d="M' + ' '.join(f'{x + 200 + 9 * np.sin(s / 5):.1f},{y - 34 + s:.1f}' for s in range(0, 69, 2)).replace(' ', ' L') + f'" transform="translate({d} 0)" fill="none" stroke="{c}" stroke-width="2"/>' for d in (10, 30)] + [text(x + 252, y + 7, 'T∞', c, 'start', 21)]
        P += [arrow(x + 190, y + 50, x + 236, y + 50, INK, 1.8), text(x + 246, y + 57, 'n', INK, 'start', 20)]
    save('boundaries.svg', 980, 140, P, 'Right end of a rod under three boundary conditions: prescribed temperature, prescribed outward heat flux, and convection to a fluid. The outward normal n points out of the rod.')


def diffusion():
    P, x = [], np.linspace(0, 1, 201)
    p = Panel(P, 60, 40, 460, 270, (0, 1), (0, 110), (0, .5, 1), (0, 50, 100), 'x [m]', 'u [K]')
    for t, dy in ((0, -8), (.5, -8), (1, -8), (2, -8)): p.curve(x, exact(x, t), BLUE, 2.8, op=1 - .32 * min(t, 2)); p.note(.5, exact(.5, t), f't = {t:g} s', BLUE, 'middle', 0, dy, 16)
    save('diffusion.svg', 540, 362, P, 'Exact temperature excess of the rod at 0, 0.5, 1 and 2 seconds. The half sine keeps its shape and its maximum falls from 100 K to 61, 37 and 14 K.')


def domain():
    x0, x1, y0, y1 = 150, 610, 300, 60
    P = [f'<rect x="{x0}" y="{y1}" width="{x1 - x0}" height="{y0 - y1}" fill="#f3f6fa"/>', line(x0, y1, x1, y1, INK, 1.6, '6 5')]
    P += [line(x0, y0, x0, y1, BLUE, 4.5), line(x1, y0, x1, y1, BLUE, 4.5), line(x0, y0, x1, y0, ORANGE, 4.5), arrow(x1, y0, x1 + 70, y0), arrow(x0, y1, x0, y1 - 44)]
    P += [text(x1 + 84, y0 + 7, 'x', size=21), text(x0 - 18, y1 - 34, 't', size=21), text(x0, y0 + 28, '0', size=19), text(x1, y0 + 28, 'L', size=19), text(x0 - 14, y1 + 7, sub('t', 'f'), anchor='end', size=20)]
    P += [text((x0 + x1) / 2, y0 + 30, 'initial condition  u(x, 0) = f(x)', ORANGE, size=20), text(x0 - 14, 186, 'u(0, t) = 0', BLUE, 'end', 20), text(x1 + 14, 186, 'u(L, t) = 0', BLUE, 'start', 20)]
    P += [text((x0 + x1) / 2, 190, 'differential equation', DARK, size=20)]
    save('domain.svg', 760, 344, P, 'Space-time domain. Position x runs from 0 to L, time t from 0 to t_f. The initial condition is given on the bottom edge, boundary conditions on the left and right edges. No condition is given at the final time.')


def grid():
    X, y = lambda i: 70 + 105 * i, 70; P = [line(X(0), y, X(8), y, INK, 2)]
    lab = {0: ('x₀ = 0', BLUE), 1: ('x₁', DARK), 3: (sub('x', 'i−1'), DARK), 4: (sub('x', 'i'), RED), 5: (sub('x', 'i+1'), DARK), 7: (sub('x', 'N−1'), DARK), 8: (sub('x', 'N') + ' = L', BLUE)}
    for i in range(9):
        c = lab.get(i, ('', DARK))[1]
        P += [f'<rect x="{X(i) - 8}" y="{y - 8}" width="16" height="16" fill="{c}"/>' if i in (0, 8) else dot(X(i), y, c, 7)] + ([text(X(i), y + 38, lab[i][0], c, size=20)] if i in lab else [text(X(i), y + 36, '…', size=22)])
    P += [arrow(X(4) + 50, 34, X(4) + 6, 34, INK, 1.6), arrow(X(4) + 55, 34, X(5) - 6, 34, INK, 1.6), text(X(4.5), 24, 'Δx', size=20)]
    save('grid.svg', 980, 122, P, 'Grid with nodes x_0 to x_N at distance delta x. Squares mark the two boundary nodes, circles the interior nodes. Node i and its neighbors i-1 and i+1 are labeled.')


def stencil1d():
    P = [line(60, 74, 440, 74, AXIS, 1.6)]
    for i, (w, n) in enumerate((('1', 'i−1'), ('−2', 'i'), ('1', 'i+1'))):
        x = 100 + 150 * i; c = RED if i == 1 else BLUE
        P += [f'<circle cx="{x}" cy="74" r="25" fill="#fff" stroke="{c}" stroke-width="2.6"/>', text(x, 82, w, c, size=24), text(x, 128, sub('x', n), size=20)]
    save('stencil1d.svg', 500, 144, P, 'Three-point stencil with the weights 1, minus 2 and 1 at the nodes i-1, i and i+1.')


def lines():
    """Exact solution of the semi-discrete system for N = 8, drawn along the lines x = x_i."""
    P, N, sx, sy = [], 8, 74, .9; X = lambda i, t: 60 + sx * i + 95 * t; Y = lambda t, u: 320 - 95 * t - sy * u
    lam = -4 * AL * N * N * np.sin(np.pi / 2 / N) ** 2; t = np.linspace(0, 2, 61); U = lambda i, s: UM * np.exp(lam * s) * np.sin(np.pi * i / N)
    P += [arrow(X(0, 0), Y(0, 0), X(N, 0) + 60, Y(0, 0)), arrow(X(0, 0), Y(0, 0), X(0, 2.45), Y(2.45, 0)), text(X(N, 0) + 74, Y(0, 0) + 6, 'x', size=20), text(X(0, 2.5) + 8, Y(2.5, 0), 't', size=20)]
    for i in range(N, -1, -1):
        P += [line(X(i, 0), Y(0, 0), X(i, 2), Y(2, 0), AXIS, 1.3), '<polyline points="' + ' '.join(f'{X(i, s):.1f},{Y(s, U(i, s)):.1f}' for s in t) + f'" fill="none" stroke="{BLUE}" stroke-width="2.8"/>']
    for s, c in ((0, ORANGE), (2, INK)):
        P.append('<polyline points="' + ' '.join(f'{X(i, s):.1f},{Y(s, U(i, s)):.1f}' for i in range(N + 1)) + f'" fill="none" stroke="{c}" stroke-width="1.6" stroke-dasharray="5 4"/>')
    P += [dot(X(i, 0), Y(0, U(i, 0)), ORANGE, 5) for i in range(N + 1)] + [text(X(4, 0), 346, sub('x', 'i'), size=20), text(X(1, 0) - 30, 346, 'initial values', ORANGE, 'start', 18), text(X(4, 2), Y(2, 0) - 28, sub('U', 'i') + '(t)', BLUE, 'middle', 21)]
    save('lines.svg', 890, 356, P, 'Method of lines. Over the x-t plane, one curve U_i(t) runs along each line x = x_i. The curves start from the initial nodal values and decay in time.')


def spacetime(name, implicit):
    P = []; X, Y = lambda i: 140 + 120 * i, lambda n: 232 - 130 * n; i0 = 1
    P += [line(X(-.6), Y(n), X(2.6), Y(n), GRID, 1.6) for n in (0, 1)] + [line(X(i), Y(-.35), X(i), Y(1.35), GRID, 1.6) for i in range(3)]
    P += [arrow(X(-.6), Y(-.35), X(2.75), Y(-.35), INK, 1.6), arrow(X(-.6), Y(-.35), X(-.6), Y(1.5), INK, 1.6), text(X(2.75) + 14, Y(-.35) + 6, 'x', size=19), text(X(-.6), Y(1.5) - 8, 't', size=19)]
    P += [text(X(-.6) - 10, Y(n) + 6, s, anchor='end', size=19) for n, s in ((0, 'n'), (1, 'n+1'))] + [text(X(i), Y(-.35) + 26, s, size=19) for i, s in enumerate(('i−1', 'i', 'i+1'))]
    if implicit:
        P += [line(X(0), Y(1), X(2), Y(1), RED, 2.4), line(X(1), Y(0), X(1), Y(1), INK, 2.4), dot(X(1), Y(0), DARK, 10)] + [dot(X(i), Y(1), RED, 10, '#fff') for i in range(3)]
        P += [text(X(i) + (0 if i != 1 else 0), Y(1) - 22, s, RED, size=19) for i, s in enumerate(('−r', '1 + 2r', '−r'))] + [text(X(1) + 20, Y(0) - 14, '1', DARK, 'start', 19)]
    else:
        P.append(''.join(dot(X(i), Y(0), DARK, 10) for i in range(3)))
        e = lambda i: (X(i) + (X(1) - X(i)) * .11, Y(0) - 16, X(1) + (X(i) - X(1)) * .11, Y(1) + 16)
        P.append('<g class="fragment">' + ''.join(arrow(*e(i), INK, 2.4) for i in range(3)) + text(X(.42) - 12, Y(.5) - 2, 'r', INK, 'end', 20) + text(X(1) + 10, Y(.36), '1 − 2r', INK, 'start', 19) + text(X(1.58) + 14, Y(.5) - 2, 'r', INK, 'start', 20) + dot(X(1), Y(1), RED, 10, '#fff') + '</g>')
    save(name, 520, 312, P, ('Implicit stencil: the three unknown values at time level n+1 are coupled, with weights -r, 1+2r, -r, to one known value at level n.' if implicit else 'Explicit stencil: the known values at nodes i-1, i and i+1 of time level n, with weights r, 1-2r and r, give the unknown value at node i of level n+1.'))


def large_steps():
    """N = 20, r = 0.6, 100 sin(pi x) + 1 sin(19 pi x), 12 steps of 0.015 s: the same data as in the stability applet."""
    N, r, n = 20, .6, 12; dt = r / N ** 2 / AL; xi = np.arange(1, N) / N; U = UM * np.sin(np.pi * xi) + np.sin((N - 1) * np.pi * xi); P, x = [], np.linspace(0, 1, 201); z = np.linspace(0, 1, N + 1); out = {}
    for k, (m, c, s) in enumerate((('FE', ORANGE, 'Forward Euler'), ('BE', BLUE, 'Backward Euler'))):
        p = Panel(P, 60 + 490 * k, 44, 410, 230, (0, 1), (-20, 150), (0, .5, 1), (0, 50, 100, 150), 'x [m]', s + ', u [K]')
        V = np.r_[0, march(m, U, dt, n, N), 0]; p.curve(x, exact(x, n * dt), DARK, 2.4); p.curve(z, V, c, 1.8); p.dots(z, V, c, 4); out[m] = abs(V - exact(z, n * dt)).max()
    save('large-steps.svg', 980, 326, P, 'Rod after 12 steps with r = 0.6. Forward Euler: a zigzag with an amplitude of about 50 K covers the profile. Backward Euler: the values lie close to the exact curve.')
    return out


def convergence():
    P, L, T = [], np.log10, .5; H, D = 1 / np.array([4, 8, 16, 32.]), np.array([.0125, .00625, .003125, .0015625])
    mu = lambda N: -4 * AL * N * N * np.sin(np.pi / 2 / N) ** 2                      # exact decay rate of the semi-discrete system
    es = np.array([abs(UM * np.exp(mu(1 / h) * T) - UM * np.exp(-AL * np.pi ** 2 * T)) for h in H])
    N = 20; s = np.sin(np.pi * np.arange(1, N) / N); et = {m: np.array([abs(march(m, UM * s, d, round(T / d), N) - UM * np.exp(mu(N) * T) * s).max() for d in D]) for m in ('FE', 'BE')}
    p = Panel(P, 90, 50, 360, 260, (-1.65, -.45), (-2, .5), (), (-2, -1, 0), 'Δx [m]', 'error [K], Δt → 0', log=True); q = Panel(P, 580, 50, 360, 260, (-2.95, -1.75), (-2, -.5), (), (-2, -1), 'Δt [s]', 'error [K], fixed Δx', log=True)
    for a, V, lab in ((p, H, ('1/4', '1/8', '1/16', '1/32')), (q, D, ('0.0125', '0.00625', '0.0031', '0.0016'))): P += [line(a.X(L(v)), 50, a.X(L(v)), 310, GRID, 1) + text(a.X(L(v)), 332, s2, size=15) for v, s2 in zip(V, lab)]
    p.curve(L(H), L(es), PURPLE); p.dots(L(H), L(es), PURPLE, 5); p.note(-1.05, -.15, 'slope 2', PURPLE, 'end', -6, 0)
    q.curve(L(D), L(et['FE']), ORANGE); q.dots(L(D), L(et['FE']), ORANGE, 7, '#fff'); q.curve(L(D), L(et['BE']), BLUE, 1.6); q.dots(L(D), L(et['BE']), BLUE, 3.5)
    q.note(-2.35, -.86, 'Forward Euler', ORANGE, 'end', 0, 0); q.note(-2.3, -1.45, 'Backward Euler', BLUE, 'start', 0, 0)
    save('convergence.svg', 980, 366, P, 'Measured errors at t = 0.5 s on logarithmic axes. Left: spatial error against delta x with slope 2. Right: temporal error against delta t with slope 1 for both Euler methods.')
    return es, L(es[:-1] / es[1:]) / L(2), et, {m: L(v[:-1] / v[1:]) / L(2) for m, v in et.items()}


def stencil2d():
    P = []; X, Y = lambda i: 190 + 105 * i, lambda j: 165 - 105 * j
    P += [line(X(-1.4), Y(j), X(1.4), Y(j), GRID, 1.6) + line(X(j), Y(-1.4), X(j), Y(1.4), GRID, 1.6) for j in (-1, 0, 1)] + [line(X(-1), Y(0), X(1), Y(0), INK, 2), line(X(0), Y(-1), X(0), Y(1), INK, 2)]
    P += [dot(X(i), Y(j), AXIS, 4) for i in (-1, 1) for j in (-1, 1)]
    for i, j, w, s, dx, dy, a in ((0, 0, '−4', 'i, j', 30, 38, 'start'), (-1, 0, '1', 'i−1, j', 0, 48, 'middle'), (1, 0, '1', 'i+1, j', 0, 48, 'middle'), (0, 1, '1', 'i, j+1', 32, -10, 'start'), (0, -1, '1', 'i, j−1', 32, 26, 'start')):
        c = RED if i == j == 0 else BLUE; P += [f'<circle cx="{X(i)}" cy="{Y(j)}" r="25" fill="#fff" stroke="{c}" stroke-width="2.6"/>', text(X(i), Y(j) + 8, w, c, size=23), text(X(i) + dx, Y(j) + dy, s, anchor=a, size=17)]
    save('stencil2d.svg', 390, 330, P, 'Five-point stencil on a square grid: weight minus 4 at node (i,j) and weight 1 at the four nearest neighbors.')


def leapfrog(U, C, n):          # fixed ends, zero initial velocity
    V = U.copy(); V[1:-1] += C * C / 2 * (U[:-2] - 2 * U[1:-1] + U[2:])
    for _ in range(n - 1): W = 2 * V - U; W[1:-1] += C * C * (V[:-2] - 2 * V[1:-1] + V[2:]); W[0] = W[-1] = 0; U, V = V, W
    return V


def string():
    """Triangular pulse at rest, L = 1 m, c = 100 m/s, N = 50. Exact until the pulse reaches the ends: two halves moving at c (d'Alembert)."""
    P, N, c, n = [], 50, 100., 10; x, z = np.linspace(0, 1, N + 1), np.linspace(0, 1, 501); g = lambda s: np.maximum(0, 1 - abs(s - .5) / .12); out = {}
    for k, (C, col) in enumerate(((.9, BLUE), (1.05, ORANGE))):
        p = Panel(P, 60 + 490 * k, 44, 410, 230, (0, 1), (-1.4, 1.4), (0, .5, 1), (-1, 0, 1), 'x [m]', f'u [mm] after {n} steps, C = {C:g}')
        d = C / N * n; V = leapfrog(g(x), C, n); out[C] = (abs(V).max(), d / c, np.abs(V - .5 * (g(x - d) + g(x + d))).max())
        p.curve(z, g(z), AXIS, 1.8, '6 5'); p.curve(z, .5 * (g(z - d) + g(z + d)), DARK, 2.2); p.curve(x, V, col, 1.8); p.dots(x, V, col, 2.6)
    save('string.svg', 980, 326, P, 'Triangular pulse on a string (dashed) after 10 steps of the central-difference scheme. Left, C = 0.9: the pulse has split into two halves close to the exact solution. Right, C = 1.05: a growing zigzag covers the string.')
    return out


def methods():
    P, x, xi = [], np.linspace(0, 1, 201), np.array([0, .2, .4, .6, .8, 1]); f = lambda z: np.sin(np.pi * z) * (1 + .5 * z)
    p = Panel(P, 40, 40, 410, 220, (0, 1), (0, 1.5), (), (), 'x', ''); q = Panel(P, 530, 40, 410, 220, (0, 1), (0, 1.5), (), (), 'x', '')
    P += [text(245, 24, 'Finite differences: values at nodes', DARK, size=19), text(735, 24, 'Finite elements: basis functions', DARK, size=19)]
    for a in (p, q): a.curve(x, f(x), AXIS, 2)
    for a in xi: p.seg(a, 0, a, f(a), GRID, 2)
    p.dots(xi, f(xi), ORANGE, 6)
    for i in range(1, 5): q.curve([xi[i - 1], xi[i], xi[i + 1]], [0, f(xi[i]), 0], BLUE, 1.6, op=.55)
    q.curve(xi, f(xi), BLUE, 3); q.dots(xi, f(xi), BLUE, 5)
    save('methods.svg', 980, 322, P, 'Left: a function represented by separate values at six nodes. Right: the same function represented by a sum of hat functions, which gives a continuous piecewise linear curve.')


if __name__ == '__main__':
    systems(); behavior(); boundaries(); diffusion(); domain(); grid(); stencil1d(); lines(); spacetime('explicit.svg', False); spacetime('implicit.svg', True); stencil2d(); methods()
    print('large steps', large_steps()); print('convergence', convergence()); print('string', string())
