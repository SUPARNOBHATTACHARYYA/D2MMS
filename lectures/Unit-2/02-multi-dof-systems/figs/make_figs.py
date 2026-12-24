"""Figures for Lecture 2.2 (Multi-Degree-of-Freedom Systems). Run from this folder: python make_figs.py"""
import math

FONT = 'font-family="Noto Sans, Arial, sans-serif" font-size="18"'
BLUE, MUTED, RED, WALL, GREEN, ORANGE = '#0969da', '#566573', '#cf222e', '#b8b3a8', '#00897b', '#d95319'
TINT = '#ebf3fc'                    # opaque mass fill, so the equilibrium outline stays behind the mass
MW, MH, Y = 70, 64, 80              # mass width and height, height of the spring axis


def sub(s):
    return f'<tspan dy="4" font-size="13">{s}</tspan>'


def text(x, y, s, color=MUTED, anchor='middle'):
    return f'<text {FONT} x="{x:.0f}" y="{y:.0f}" fill="{color}" text-anchor="{anchor}">{s}</text>'


def line(x1, y1, x2, y2, color=MUTED, w=2, dash=''):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    return f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{color}" stroke-width="{w}"{d}/>'


def spring(x0, x1, label='', y=Y):
    n, lead = 6, 10
    a, b = x0 + lead, x1 - lead
    w = (b - a) / n
    pts = [(x0, y), (a, y)] + [(a + w / 2 + i * w, y + (12 if i % 2 else -12)) for i in range(n)] + [(b, y), (x1, y)]
    p = ' '.join(f'{px:.1f},{py:.1f}' for px, py in pts)
    return (f'<polyline points="{p}" fill="none" stroke="{MUTED}" stroke-width="2"/>'
            + (text((x0 + x1) / 2, y - 25, label) if label else ''))


def wall(x, side, y=Y):
    """Fixed wall whose face is at x; side = -1 if the wall lies to the left of its face, +1 to the right."""
    P = [line(x, y - 46, x, y + 46, MUTED, 2)]
    for k in range(6):
        yy = y - 44 + k * 16
        P.append(line(x, yy, x + side * 11, yy + 11, MUTED, 1.2))
    return ''.join(P)


def mass(x, label, y=Y):
    return (f'<rect x="{x}" y="{y - MH/2}" width="{MW}" height="{MH}" fill="{TINT}" stroke="{BLUE}" stroke-width="2"/>'
            + text(x + MW / 2, y + 6, label, BLUE))


def ghost(x, y=Y):
    return f'<rect x="{x}" y="{y - MH/2}" width="{MW}" height="{MH}" fill="none" stroke="{WALL}" stroke-width="2" stroke-dasharray="5 4"/>'


def arrow(x0, x1, y, label='', color=RED, at='tip'):
    s = 1 if x1 > x0 else -1
    P = [line(x0, y, x1 - s * 9, y, color),
         f'<polygon points="{x1},{y} {x1 - s*11},{y + 4.6} {x1 - s*11},{y - 4.6}" fill="{color}"/>']
    if label and at == 'tip':
        P.append(text(x1 + s * 7, y + 6, label, color, 'start' if s > 0 else 'end'))
    elif label:
        P.append(text((x0 + x1) / 2, y - 14, label, color))
    return ''.join(P)


def moved(eq, u, m, x, y=Y):
    """Mass displaced by u from its equilibrium position eq, with the displacement x measured at the left edge."""
    yb = y + MH / 2
    return (ghost(eq, y) + mass(eq + u, m, y) + line(eq, yb, eq, yb + 34, WALL, 1.4, '4 3')
            + line(eq + u, yb, eq + u, yb + 34, WALL, 1.4, '4 3') + arrow(eq, eq + u, yb + 24, x))


def save(name, w, h, parts, alt):
    open(name, 'w', encoding='utf-8').write(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img" aria-label="{alt}">' + ''.join(parts) + '</svg>')


def one_mass():
    save('one-mass.svg', 620, 160, [wall(16, -1), spring(16, 186, 'k'), moved(150, 36, 'm', 'x')],
         'One mass m joined to a wall by a spring k. Its displacement x is measured from the dashed equilibrium position.')


def two_mass():
    P = [wall(16, -1), wall(604, 1), spring(16, 176, 'k₁'), spring(246, 412, 'k₂'), spring(482, 604, 'k₃'),
         moved(140, 36, 'm₁', 'x₁'), moved(360, 52, 'm₂', 'x₂')]
    save('two-mass.svg', 620, 160, P, 'Two masses m1 and m2 between two fixed walls, joined by springs k1, k2 and k3. '
         'The displacements x1 and x2 to the right are measured from the dashed equilibrium positions.')


def free_body():
    P = [mass(170, 'm₁'), arrow(170, 60, Y, 'k₁x₁', at='mid'), arrow(240, 350, Y, 'k₂(x₂ − x₁)', at='mid'),
         mass(620, 'm₂'), arrow(620, 510, Y, 'k₂(x₂ − x₁)', at='mid'), arrow(800, 690, Y, 'k₃x₂', at='mid')]
    save('free-body.svg', 860, 130, P, 'Free-body diagrams for x2 greater than x1 greater than 0. On mass 1 the force k1 x1 acts to the '
         'left and k2 (x2 minus x1) to the right. On mass 2 the forces k2 (x2 minus x1) and k3 x2 both act to the left.')


def chain():
    N, I, I1, N1 = sub('N'), sub('i'), sub('i+1'), sub('N+1')
    P = [wall(16, -1), wall(984, 1)]
    for a, b, lab in [(16, 110, 'k₁'), (180, 270, 'k₂'), (350, 440, 'k' + I), (510, 600, 'k' + I1), (680, 770, 'k' + N), (840, 984, 'k' + N1)]:
        P.append(spring(a, b, lab))
    P += [text(310, Y + 6, '⋯'), text(640, Y + 6, '⋯')]
    for x, m, u in [(110, 'm₁', 'x₁'), (440, 'm' + I, 'x' + I), (770, 'm' + N, 'x' + N)]:
        P += [mass(x, m), line(x, 118, x, 140, RED, 1.6), arrow(x, x + 40, 129, u)]
    save('n-mass.svg', 1000, 150, P, 'A chain of N masses m1 to mN between two fixed walls, joined by N plus 1 springs k1 to kN+1. '
         'Mass i lies between springs ki and ki+1. The displacements x1 to xN are positive to the right.')


def modes():
    P = []
    for r, (u1, u2) in enumerate([(40, 40), (40, -40)]):
        y = Y + r * 160
        P += [wall(16, -1, y), wall(604, 1, y), spring(16, 140 + u1, y=y), spring(210 + u1, 410 + u2, y=y), spring(480 + u2, 604, y=y)]
        for eq, u in [(140, u1), (410, u2)]:
            P += [ghost(eq, y), mass(eq + u, 'm', y), arrow(eq + MW / 2, eq + MW / 2 + u, y + 52)]
    save('two-mass-modes.svg', 620, 310, P, 'The two mode shapes of two equal masses. Top: both masses move right by the same amount, '
         'so the middle spring keeps its length. Bottom: the masses move by equal amounts in opposite directions, so the middle '
         'spring is deformed twice as much as each outer spring. Dashed outlines mark equilibrium.')


def pairs():
    """Two undamped systems with a repeated eigenvalue on the imaginary axis."""
    save('separate-pair.svg', 450, 130, [wall(16, -1), spring(16, 110, 'k'), mass(110, 'm'), mass(270, 'm'), spring(340, 434, 'k'), wall(434, 1)],
         'Two identical oscillators, each with its own spring to its own wall, not connected to each other.')
    save('free-pair.svg', 450, 130, [mass(95, 'm'), spring(165, 285, 'k'), mass(285, 'm')], 'Two masses joined by one spring, with no walls.')


def push_response():
    """Response to v1(0) = 1 with m = k = 1: separate oscillators (left) and masses without walls (right)."""
    P, T, w2 = [], 20, math.sqrt(2)
    cases = [(math.sin, lambda t: 0.0), (lambda t: t / 2 + math.sin(w2 * t) / (2 * w2), lambda t: t / 2 - math.sin(w2 * t) / (2 * w2))]
    for c, fs in enumerate(cases):
        x0 = 40 + c * 480
        X, Yp = (lambda t, x0=x0: x0 + 390 * t / T), (lambda v: 245 - 21 * v)
        P += [line(x0, Yp(0), x0 + 405, Yp(0), WALL, 1.4), line(x0, Yp(-1.4), x0, Yp(10.6), WALL, 1.4), text(x0 + 412, Yp(0) + 6, 't', MUTED, 'start')]
        P += [line(x0 - 5, Yp(v), x0, Yp(v), WALL, 1.4) + text(x0 - 9, Yp(v) + 6, str(v), MUTED, 'end') for v in (0, 5, 10)]
        for g, col in zip(fs, (BLUE, ORANGE)):
            pts = ' '.join(f'{X(T * i / 400):.1f},{Yp(g(T * i / 400)):.1f}' for i in range(401))
            P.append(f'<polyline points="{pts}" fill="none" stroke="{col}" stroke-width="2.4"/>')
        P += [text(x0 + 30, 40, 'x₁', BLUE), text(x0 + 62, 40, 'x₂', ORANGE)]
    save('push-response.svg', 960, 285, P, 'Responses to a push on mass 1, on equal axes. Left, two separate oscillators: mass 1 oscillates with '
         'constant amplitude and mass 2 stays at rest. Right, two masses without walls: both displacements grow along a straight line.')


def stability():
    """Three eigenvalue pairs sigma +- i in the complex plane, each above its response e^{sigma t} cos t."""
    P, W = [], 340
    for c, (s, col, name, cond) in enumerate([(-0.15, GREEN, 'asymptotically stable', 'Re λ &lt; 0'),
                                              (0.0, BLUE, 'stable', 'Re λ = 0'), (0.09, RED, 'unstable', 'Re λ &gt; 0')]):
        x0 = c * W + 10
        ox, oy = x0 + 160, 125
        P += [text(x0 + 160, 18, name, col),
              line(x0 + 40, oy, x0 + 280, oy, WALL, 1.4), line(ox, 40, ox, 210, WALL, 1.4),
              text(x0 + 284, oy + 6, 'Re', MUTED, 'start'), text(ox + 8, 46, 'Im', MUTED, 'start')]
        px = ox + s * 420
        P += [f'<circle cx="{px:.1f}" cy="{oy + k * 58}" r="6" fill="{col}"/>' for k in (-1, 1)]
        P.append(text(ox if s == 0 else px, 234, cond, col))
        ty, A, T = 335, 26, 8 * math.pi
        X = lambda t: x0 + 30 + 250 * t / T
        P += [line(x0 + 30, ty, x0 + 290, ty, WALL, 1.4), line(x0 + 30, ty - 75, x0 + 30, ty + 75, WALL, 1.4),
              text(x0 + 296, ty + 6, 't', MUTED, 'start')]
        ts = [T * i / 400 for i in range(401)]
        amp = 60 if s < 0 else 36 if s == 0 else 7
        for f, dash, w, cc in [(lambda t: 1, '5 4', 1.4, MUTED), (lambda t: -1, '5 4', 1.4, MUTED), (math.cos, '', 2.4, col)]:
            pts = ' '.join(f'{X(t):.1f},{ty - amp * math.exp(s * t) * f(t):.1f}' for t in ts)
            d = f' stroke-dasharray="{dash}"' if dash else ''
            P.append(f'<polyline points="{pts}" fill="none" stroke="{cc}" stroke-width="{w}"{d}/>')
    save('stability.svg', 1020, 420, P, 'Three cases side by side, each with a pair of conjugate eigenvalues in the complex plane above its '
         'response. Left: real part negative, the oscillation decays. Middle: real part zero, the amplitude stays constant. Right: real '
         'part positive, the oscillation grows. The dashed envelopes are plus and minus the exponential of the real part times t.')


if __name__ == '__main__':
    for draw in (one_mass, two_mass, free_body, chain, modes, pairs, push_response, stability):
        draw()
