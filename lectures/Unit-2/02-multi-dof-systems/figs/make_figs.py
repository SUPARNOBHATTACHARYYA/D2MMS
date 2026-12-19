"""Figures for Lecture 2.2. Run from this folder: python make_figs.py"""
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


def text(x, y, s, color=MUTED, anchor='middle'):
    return f'<text {FONT} x="{x:.0f}" y="{y:.0f}" fill="{color}" text-anchor="{anchor}">{s}</text>'


def save(name, w, h, parts, alt):
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img" aria-label="{alt}">'
           + ''.join(parts) + '</svg>')
    open(name, 'w', encoding='utf-8').write(svg)


def chain():
    """N masses between two walls; the middle of the chain is elided."""
    w, h, y = 640, 160, 90
    P = [f'<rect x="10" y="40" width="14" height="100" fill="{WALL}" fill-opacity="0.35" stroke="{MUTED}" stroke-width="1.4"/>',
         f'<rect x="{w-24}" y="40" width="14" height="100" fill="{WALL}" fill-opacity="0.35" stroke="{MUTED}" stroke-width="1.4"/>']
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
    chain()
    plane()
