"""Draws scalar-field.svg for the ODE lecture: the scalar field f(x) = -x of x' + x = 0 on the line.
Each marked state x carries one number, the rate f(x); the zero level set {0} is the equilibrium."""
import os

W, H = 340, 250
X0, Y0, S = 165, 125, 42            # origin in pixels, pixels per unit
FONT = 'font-family="Noto Sans, Arial, sans-serif" font-size="18"'
GREY, INK, BLUE, RED = '#b8b3a8', '#566573', '#0969da', '#cf222e'


def px(x, y):
    return X0 + S * x, Y0 - S * y


def text(x, y, s, fill=INK, anchor='middle'):
    return (f'<text stroke="#ffffff" stroke-width="5" paint-order="stroke" {FONT} x="{x:.1f}" y="{y:.1f}" '
            f'fill="{fill}" text-anchor="{anchor}">{s}</text>')


def axis(x1, y1, x2, y2, head):
    return (f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{GREY}" stroke-width="1.4"/>'
            f'<polygon points="{head}" fill="{GREY}"/>')


el = [axis(12, Y0, 314, Y0, f'325,{Y0} 314,{Y0 + 4.6} 314,{Y0 - 4.6}'),
      axis(X0, 240, X0, 23, f'{X0},12 {X0 + 4.6},23 {X0 - 4.6},23'),
      text(329, Y0 + 6, 'x', anchor='start'),
      text(X0 - 8, 18, 'ẋ = f(x)', anchor='end')]
a, b = px(-2.6, 2.6), px(2.6, -2.6)
el.append(f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{b[0]:.1f}" y2="{b[1]:.1f}" stroke="{BLUE}" stroke-width="2.4"/>')
el.append(text(px(0.5, 0)[0], px(0, 2.0)[1], 'f(x) = −x', BLUE, 'start'))
for x in (-2, -1, 1, 2):
    gx, gy = px(x, 0)
    fx, fy = px(x, -x)
    el.append(f'<line x1="{gx:.1f}" y1="{gy:.1f}" x2="{fx:.1f}" y2="{fy:.1f}" stroke="{RED}" stroke-width="1.4" stroke-dasharray="3 3"/>')
    el.append(f'<circle cx="{fx:.1f}" cy="{fy:.1f}" r="4.5" fill="{RED}"/>')
    el.append(f'<circle cx="{gx:.1f}" cy="{gy:.1f}" r="3.5" fill="{INK}"/>')
    lab = f'{-x:+d}'.replace('-', '−')
    el.append(text(fx + (14 if x > 0 else -14), fy + 6, lab, RED, 'start' if x > 0 else 'end'))
    el.append(text(gx, gy + (22 if x < 0 else -10), f'{x}'.replace('-', '−'), INK))
el.append(f'<circle cx="{X0}" cy="{Y0}" r="5" fill="none" stroke="{RED}" stroke-width="2"/>')
el.append(text(X0 - 12, Y0 + 46, 'f(0) = 0', RED, 'end'))

alt = ('The scalar field f(x) = −x of the equation ẋ + x = 0 on the line. The blue graph shows the rate f(x); '
       'the states x = −2, −1, 1, 2 carry the numbers 2, 1, −1, −2, and the state x = 0 carries 0.')
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" role="img" aria-label="{alt}">'
       + ''.join(el) + '</svg>')
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'scalar-field.svg'), 'w', encoding='utf-8').write(svg)
print('scalar-field.svg written')
