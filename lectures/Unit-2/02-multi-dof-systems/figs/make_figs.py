"""Figures for Lecture 2.1 (Multi-Degree-of-Freedom Systems). Run from this folder: python make_figs.py
Draws two-mass.svg, two-mass-damped.svg, two-mass-modes.svg, n-mass.svg, cantilever-fem.svg and eigen-plane.svg."""
import math

FONT = 'font-family="Noto Sans, Arial, sans-serif" font-size="18"'
BLUE, MUTED, RED, WALL, GREEN, ORANGE = '#0969da', '#566573', '#cf222e', '#b8b3a8', '#00897b', '#d95319'


def SUB(s):
    return f'<tspan baseline-shift="sub" font-size="13">{s}</tspan>'


def spring(x0, x1, y):
    n, lead = 6, 10
    a, b = x0 + lead, x1 - lead
    w = (b - a) / n
    pts = [(x0, y), (a, y), (a + w / 2, y - 12)]
    for i in range(1, n):
        pts.append((a + w / 2 + i * w, y + (12 if i % 2 else -12)))
    pts += [(b, y), (x1, y)]
    p = ' '.join(f'{px:.1f},{py:.1f}' for px, py in pts)
    return f'<polyline points="{p}" fill="none" stroke="{MUTED}" stroke-width="2"/>'


def damper(x0, x1, y):
    """Viscous damper (dashpot) from x0 to x1 at height y: rod, open cylinder, piston."""
    cx0, cx1, pis = x0 + 14, x0 + 50, x0 + 38
    return (f'<line x1="{x0}" y1="{y}" x2="{cx0}" y2="{y}" stroke="{MUTED}" stroke-width="2"/>'
            f'<polyline points="{cx1},{y-10} {cx0},{y-10} {cx0},{y+10} {cx1},{y+10}" fill="none" stroke="{MUTED}" stroke-width="2"/>'
            f'<line x1="{pis}" y1="{y-7}" x2="{pis}" y2="{y+7}" stroke="{MUTED}" stroke-width="2.4"/>'
            f'<line x1="{pis}" y1="{y}" x2="{x1}" y2="{y}" stroke="{MUTED}" stroke-width="2"/>')


def text(x, y, s, color=MUTED, anchor='middle'):
    return f'<text {FONT} x="{x:.0f}" y="{y:.0f}" fill="{color}" text-anchor="{anchor}">{s}</text>'


def wall(x, top=40, h=100):
    return f'<rect x="{x}" y="{top}" width="14" height="{h}" fill="{WALL}" fill-opacity="0.35" stroke="{MUTED}" stroke-width="1.4"/>'


def mass(x, label='m', w=70, y=58, h=64, ghost=False):
    if ghost:
        return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="8" fill="none" stroke="{WALL}" stroke-width="1.6" stroke-dasharray="5 4"/>'
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="8" fill="{BLUE}" fill-opacity="0.08" stroke="{BLUE}" stroke-width="2.4"/>'
            + text(x + w / 2, y + 39, label, BLUE))


def arrow(x, y, length, label, color=RED, tick=True):
    """Horizontal arrow from x (length > 0 to the right, < 0 to the left) with a label at its tip."""
    s = 1 if length > 0 else -1
    tip = x + length
    P = [f'<line x1="{x}" y1="{y}" x2="{tip - s*10}" y2="{y}" stroke="{color}" stroke-width="2"/>',
         f'<polygon points="{tip},{y} {tip - s*11},{y+4.6} {tip - s*11},{y-4.6}" fill="{color}"/>']
    if tick:
        P.append(f'<line x1="{x}" y1="{y-8}" x2="{x}" y2="{y+8}" stroke="{color}" stroke-width="1.6"/>')
    P.append(text(tip + s * 6, y + 6, label, color, 'start' if s > 0 else 'end'))
    return ''.join(P)


def save(name, w, h, parts, alt):
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img" aria-label="{alt}">'
           + ''.join(parts) + '</svg>')
    open(name, 'w', encoding='utf-8').write(svg)


def two_mass():
    """Two equal masses, three equal springs, two walls (the scenario of the lecture)."""
    P = [wall(10), wall(456), spring(24, 110, 90), spring(180, 300, 90), spring(370, 456, 90),
         mass(110), mass(300), text(67, 68, 'k'), text(240, 68, 'k'), text(413, 68, 'k')]
    for x, s in [(110, 'x₁'), (300, 'x₂')]:
        P.append(f'<line x1="{x}" y1="138" x2="{x+42}" y2="138" stroke="{RED}" stroke-width="2"/>')
        P.append(f'<polygon points="{x+52},138 {x+41},142.6 {x+41},133.4" fill="{RED}"/>')
        P.append(f'<line x1="{x}" y1="130" x2="{x}" y2="146" stroke="{RED}" stroke-width="1.6"/>')
        P.append(f'<text {FONT} x="{x+58}" y="144" fill="{RED}">{s}</text>')
    save('two-mass.svg', 480, 160, P, 'Two equal masses m in a row between two fixed walls, joined by three equal springs k. '
         'Their displacements to the right are x1 and x2.')


def two_mass_damped():
    """The two-mass chain with a viscous damper c between the left wall and mass 1."""
    P = [wall(10, 30, 120), wall(456, 30, 120), spring(24, 110, 72), damper(24, 110, 110),
         spring(180, 300, 90), spring(370, 456, 90), mass(110), mass(300),
         text(67, 52, 'k'), text(52, 140, 'c'), text(240, 68, 'k'), text(413, 68, 'k')]
    P.append(arrow(110, 150, 46, 'x₁'))
    P.append(arrow(300, 150, 46, 'x₂'))
    save('two-mass-damped.svg', 480, 170, P, 'The two-mass chain with a viscous damper c added in parallel with the left spring, '
         'between the left wall and mass 1. The displacements to the right are x1 and x2.')


def two_mass_modes():
    """Mode 1 (in phase) and mode 2 (out of phase) of the two-mass chain; dashed outlines mark equilibrium."""
    d, dy = 32, 150
    P = []
    for row, (u1, u2, title, l1, l2) in enumerate([
            (d, d, 'Mode 1: φ₁ = (1, 1), in phase', 'ω₁ = √(k/m) = 10 rad/s', 'middle spring unstretched'),
            (d, -d, 'Mode 2: φ₂ = (1, −1), out of phase', 'ω₂ = √(3k/m) ≈ 17.3 rad/s', 'middle spring deformed by 2d')]):
        o = row * dy - 20
        y = 90 + o
        P += [wall(10, 40 + o, 100), wall(456, 40 + o, 100)]
        P += [mass(110, y=58 + o, ghost=True), mass(300, y=58 + o, ghost=True)]
        x1, x2 = 110 + u1, 300 + u2
        P += [spring(24, x1, y), spring(x1 + 70, x2, y), spring(x2 + 70, 456, y)]
        P += [mass(x1, y=58 + o), mass(x2, y=58 + o)]
        P.append(arrow(110 + 35, 44 + o, u1, 'd'))
        P.append(arrow(300 + 35, 44 + o, u2, 'd'))
        P.append(text(500, 62 + o, title, BLUE, 'start'))
        P.append(text(500, 92 + o, l1, MUTED, 'start'))
        P.append(text(500, 120 + o, l2, ORANGE if row else GREEN, 'start'))
    save('two-mass-modes.svg', 820, 290, P, 'The two mode shapes of the two-mass chain. Mode 1: both masses move right by '
         'the same amount d, the middle spring keeps its length, and the frequency is the square root of k over m, '
         '10 rad/s. Mode 2: mass 1 moves right by d and mass 2 left by d, so the middle spring deforms by 2d, and the '
         'frequency is the square root of 3k over m, about 17.3 rad/s. Dashed outlines mark the equilibrium positions.')


def chain():
    """N masses between two walls; the middle of the chain is elided."""
    w, h, y = 640, 160, 90
    P = [wall(10), wall(w - 24)]
    xs = [100, 230, 470]           # left edges of masses 1, 2, N
    labels = ['m₁', 'm₂', 'm' + SUB('N')]
    subs = ['x₁', 'x₂', 'x' + SUB('N')]
    P.append(spring(24, xs[0], y)); P.append(text((24 + xs[0]) / 2, 68, 'k₁'))
    P.append(spring(xs[0] + 60, xs[1], y)); P.append(text((xs[0] + 60 + xs[1]) / 2, 68, 'k₂'))
    P.append(spring(xs[1] + 60, 360, y)); P.append(text((xs[1] + 60 + 360) / 2, 68, 'k₃'))
    P.append(text(385, y + 6, '⋯', MUTED))
    P.append(spring(410, xs[2], y)); P.append(text((410 + xs[2]) / 2, 68, 'k' + SUB('N')))
    P.append(spring(xs[2] + 60, w - 24, y)); P.append(text((xs[2] + 60 + w - 24) / 2, 68, 'k' + SUB('N+1')))
    for x, lab, sub in zip(xs, labels, subs):
        P.append(f'<rect x="{x}" y="58" width="60" height="64" rx="8" fill="{BLUE}" fill-opacity="0.08" stroke="{BLUE}" stroke-width="2.4"/>')
        P.append(text(x + 30, 97, lab, BLUE))
        P.append(f'<line x1="{x}" y1="138" x2="{x+36}" y2="138" stroke="{RED}" stroke-width="2"/>')
        P.append(f'<polygon points="{x+46},138 {x+35},142.6 {x+35},133.4" fill="{RED}"/>')
        P.append(f'<line x1="{x}" y1="130" x2="{x}" y2="146" stroke="{RED}" stroke-width="1.6"/>')
        P.append(text(x + 52, 144, sub, RED, 'start'))
    save('n-mass.svg', w, h, P, 'A chain of N masses m1 to mN between two fixed walls, joined by N plus 1 springs k1 to kN+1. '
         'The displacements to the right are x1 to xN.')


def cantilever():
    """10-element cantilever: clamped node 1, deflected shape through 11 nodes, w_i and theta_i at one node."""
    w, h = 700, 270
    x0, L, y0, tipw = 70, 540, 80, 120          # clamp position, beam length (px), beam axis, tip deflection (px)

    def wf(s):                                  # static cantilever shape under a tip load, s in [0, 1]
        return tipw * s * s * (3 - s) / 2

    def slope(s):                               # dw/dx in px per px
        return tipw * 3 * s * (2 - s) / 2 / L

    P = [f'<rect x="{x0-22}" y="{y0-50}" width="22" height="100" fill="{WALL}" fill-opacity="0.35" stroke="{MUTED}" stroke-width="1.4"/>']
    for k in range(6):                          # hatching of the clamp
        yy = y0 - 46 + k * 16
        P.append(f'<line x1="{x0-22}" y1="{yy+14}" x2="{x0-8}" y2="{yy}" stroke="{MUTED}" stroke-width="1"/>')
    P.append(f'<line x1="{x0}" y1="{y0}" x2="{x0+L+20}" y2="{y0}" stroke="{WALL}" stroke-width="1.6" stroke-dasharray="6 5"/>')
    pts = ' '.join(f'{x0 + L*s:.1f},{y0 + wf(s):.1f}' for s in [i / 100 for i in range(101)])
    P.append(f'<polyline points="{pts}" fill="none" stroke="{BLUE}" stroke-width="3"/>')
    for i in range(11):
        s = i / 10
        P.append(f'<circle cx="{x0 + L*s:.1f}" cy="{y0 + wf(s):.1f}" r="{5.5 if i else 6.5}" '
                 f'fill="{BLUE if i else MUTED}" stroke="#fff" stroke-width="1.4"/>')
    s = 0.7
    xi, yi = x0 + L * s, y0 + wf(s)
    P.append(f'<line x1="{xi}" y1="{y0}" x2="{xi}" y2="{yi-9:.1f}" stroke="{RED}" stroke-width="2"/>')
    P.append(f'<polygon points="{xi},{yi-1:.1f} {xi-4.6},{yi-12:.1f} {xi+4.6},{yi-12:.1f}" fill="{RED}"/>')
    P.append(f'<line x1="{xi-8}" y1="{y0}" x2="{xi+8}" y2="{y0}" stroke="{RED}" stroke-width="1.6"/>')
    P.append(text(xi - 10, (y0 + yi) / 2 + 6, 'w' + SUB('i'), RED, 'end'))
    th, tl, r = math.atan(slope(s)), 150, 110
    P.append(f'<line x1="{xi}" y1="{yi:.1f}" x2="{xi + tl*math.cos(th):.1f}" y2="{yi + tl*math.sin(th):.1f}" stroke="{ORANGE}" stroke-width="2"/>')
    P.append(f'<line x1="{xi}" y1="{yi:.1f}" x2="{xi+tl}" y2="{yi:.1f}" stroke="{ORANGE}" stroke-width="1.4" stroke-dasharray="4 4"/>')
    P.append(f'<path d="M {xi+r} {yi:.1f} A {r} {r} 0 0 1 {xi + r*math.cos(th):.1f} {yi + r*math.sin(th):.1f}" fill="none" stroke="{ORANGE}" stroke-width="2"/>')
    P.append(text(xi + (r + 12) * math.cos(th / 2), yi + (r + 12) * math.sin(th / 2) + 7, 'θ' + SUB('i'), ORANGE, 'start'))
    P.append(text(x0 + 4, y0 - 18, 'node 1 (clamped): w₁ = θ₁ = 0', MUTED, 'start'))
    P.append(text(xi - 20, yi + 30, 'node i', BLUE, 'end'))
    P.append(text(x0 + L, y0 + tipw + 30, 'node 11', BLUE))
    P.append(text(x0 - 22, h - 14, '11 nodes × 2 coordinates − 2 fixed = 20 degrees of freedom', MUTED, 'start'))
    save('cantilever-fem.svg', w, h, P, 'A cantilever beam clamped at the left, divided into 10 equal elements with 11 nodes. '
         'The dashed line is the undeformed axis and the blue curve the deflected beam. At a node i the transverse '
         'deflection w_i and the rotation theta_i are marked. Node 1 at the clamp has w1 = theta1 = 0, so the model has '
         '11 times 2 minus 2 = 20 degrees of freedom.')


def plane():
    """Complex plane with the stable half-plane shaded and the eigenvalues of the damped two-mass example."""
    w, h, ox, oy, sx, sy = 420, 400, 250, 175, 120, 7
    top, bot = 10, 340
    P = [f'<rect x="20" y="{top}" width="{ox-20}" height="{bot-top}" fill="{GREEN}" fill-opacity="0.08"/>',
         f'<line x1="20" y1="{oy}" x2="{w-20}" y2="{oy}" stroke="{WALL}" stroke-width="1.4"/>',
         f'<line x1="{ox}" y1="{top}" x2="{ox}" y2="{bot}" stroke="{WALL}" stroke-width="1.4"/>',
         text(w - 22, oy + 24, 'Re λ', MUTED, 'end'), text(ox + 30, top + 18, 'Im λ', MUTED, 'start'),
         text(30, bot - 12, 'stable', GREEN, 'start'), text(w - 22, bot - 12, 'unstable', RED, 'end')]
    for re, im in [(-0.503, 10.01), (-0.503, -10.01), (-0.497, 17.27), (-0.497, -17.27)]:
        P.append(f'<circle cx="{ox+re*sx:.1f}" cy="{oy-im*sy:.1f}" r="6" fill="{BLUE}"/>')
    for im in [10.0, -10.0, 17.32, -17.32]:
        P.append(f'<circle cx="{ox:.1f}" cy="{oy-im*sy:.1f}" r="6" fill="none" stroke="{ORANGE}" stroke-width="2"/>')
    for im, lab in [(10.0, '10.0i'), (17.32, '17.3i'), (-10.0, '−10.0i'), (-17.32, '−17.3i')]:
        P.append(text(ox + 14, oy - im * sy + 6, lab, MUTED, 'start'))
    ly = bot + 34
    P.append(f'<circle cx="36" cy="{ly-6}" r="6" fill="none" stroke="{ORANGE}" stroke-width="2"/>')
    P.append(text(50, ly, 'c = 0', ORANGE, 'start'))
    P.append(f'<circle cx="146" cy="{ly-6}" r="6" fill="{BLUE}"/>')
    P.append(text(160, ly, 'c = 2 N·s/m (Re λ ≈ −0.5)', BLUE, 'start'))
    save('eigen-plane.svg', w, h, P, 'Complex plane of eigenvalues. Without damping the four eigenvalues of A lie on the '
         'imaginary axis at plus or minus 10 i and plus or minus 17.3 i. With a damper c = 2 N s/m on mass 1 they move '
         'to the left, to real part about minus 0.5, inside the shaded stable half-plane.')


if __name__ == '__main__':
    two_mass()
    two_mass_damped()
    two_mass_modes()
    chain()
    cantilever()
    plane()
