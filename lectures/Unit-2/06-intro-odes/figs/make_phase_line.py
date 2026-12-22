"""Draws phase-line.svg for the ODE lecture: the phase line of x' = a x for a < 0 (stable) and a > 0 (unstable)."""
import os

FONT = 'font-family="Noto Sans, Arial, sans-serif" font-size="17"'
GREY, INK, BLUE, RED, ORANGE, GREEN = '#b8b3a8', '#566573', '#0969da', '#cf222e', '#d95319', '#00897b'
W, H, Y0, R = 460, 240, 125, 92         # canvas, height of the x-axis, half-width of a panel


def text(x, y, s, fill=INK, anchor='middle'):
    return f'<text {FONT} x="{x}" y="{y}" fill="{fill}" text-anchor="{anchor}">{s}</text>'


def arrow(x1, x2):
    d = 11 if x2 > x1 else -11
    return (f'<line x1="{x1}" y1="{Y0}" x2="{x2 - d}" y2="{Y0}" stroke="{ORANGE}" stroke-width="2.8"/>'
            f'<polygon points="{x2},{Y0} {x2 - d},{Y0 - 5} {x2 - d},{Y0 + 5}" fill="{ORANGE}"/>')


def panel(cx, sign, title, note):
    el = [f'<line x1="{cx - R}" y1="{Y0}" x2="{cx + R}" y2="{Y0}" stroke="{GREY}" stroke-width="1.4"/>',
          f'<line x1="{cx}" y1="50" x2="{cx}" y2="200" stroke="{GREY}" stroke-width="1.4"/>',
          f'<line x1="{cx - 78}" y1="{Y0 + sign * 58}" x2="{cx + 78}" y2="{Y0 - sign * 58}" stroke="{BLUE}" stroke-width="2.4"/>',
          text(cx + R + 8, Y0 + 5, 'x'), text(cx, 24, title, BLUE), text(cx, 228, note)]
    for s in (-1, 1):
        inner, outer = cx + s * 22, cx + s * 76
        el.append(arrow(outer, inner) if sign < 0 else arrow(inner, outer))
    el.append(f'<circle cx="{cx}" cy="{Y0}" r="5" fill="{GREEN if sign < 0 else "#ffffff"}" '
              f'stroke="{GREEN if sign < 0 else RED}" stroke-width="2"/>')
    return ''.join(el)


alt = ('Phase lines of ẋ = ax. For a less than 0 the graph of f(x) = ax falls and the arrows on both sides point toward x = 0. '
       'For a greater than 0 the graph rises and the arrows point away from x = 0.')
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" role="img" aria-label="{alt}">'
       + panel(112, -1, 'f(x) = ax, a &lt; 0', 'stable') + panel(338, 1, 'f(x) = ax, a &gt; 0', 'unstable') + '</svg>')
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'phase-line.svg'), 'w', encoding='utf-8').write(svg)
print('phase-line.svg written')
