"""Draws the phase lines of x' = ax and the mass-spring-damper schematic for Lecture 2.1. Run from this folder."""

FONT = 'font-family="Noto Sans, Arial, sans-serif" font-size="18"'
AXIS, INK, BLUE, RED, GREEN, TINT = '#b8b3a8', '#566573', '#0969da', '#cf222e', '#00897b', '#ebf3fc'


def text(x, y, s, color=INK, anchor='middle'):
    return f'<text {FONT} x="{x:.0f}" y="{y:.0f}" fill="{color}" text-anchor="{anchor}">{s}</text>'


def line(x1, y1, x2, y2, color=INK, w=2, dash=''):
    d = f' stroke-dasharray="{dash}"' if dash else ''
    return f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{color}" stroke-width="{w}"{d}/>'


def arrow(x0, x1, y, color, w=2.6):
    s = 1 if x1 > x0 else -1
    return (line(x0, y, x1 - s * 10, y, color, w)
            + f'<polygon points="{x1:.1f},{y} {x1 - s * 12:.1f},{y - 6} {x1 - s * 12:.1f},{y + 6}" fill="{color}"/>')


def save(name, w, h, parts, alt):
    open(name, 'w', encoding='utf-8').write(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img" aria-label="{alt}">' + ''.join(parts) + '</svg>')


def phase_line(name, a, alt):
    """The arrow that starts at x has a length proportional to |ax|; a filled dot is stable, an open dot unstable."""
    X0, S, Y = 430, 105, 45
    P = [line(20, Y, 836, Y, AXIS, 2), f'<polygon points="848,{Y} 835,{Y - 5} 835,{Y + 5}" fill="{AXIS}"/>', text(856, Y + 6, 'x', INK, 'start')]
    for x in (-3, -2, -1, 1, 2, 3):
        px = X0 + S * x
        if a:
            P.append(arrow(px, px + S * 0.26 * a * x, Y, BLUE))
            P.append(line(px, Y - 6, px, Y + 6, INK, 1.6))
    if a:
        P.append(f'<circle cx="{X0}" cy="{Y}" r="7" fill="{GREEN if a < 0 else "#ffffff"}" stroke="{GREEN if a < 0 else RED}" stroke-width="2.4"/>')
    else:
        P.append(line(20, Y, 834, Y, GREEN, 5))
    P.append(text(X0, Y + 32, '0'))
    save(name, 880, 90, P, alt)


def schematic():
    """Mass displaced to the right of its equilibrium position; spring and damper in parallel."""
    WX, ML, MW, MT, MB, YS, YD = 40, 260, 110, 70, 190, 98, 160
    eq, now = 270, ML + MW / 2
    P = [line(WX, 55, WX, 205), line(WX, 205, 440, 205, INK, 1.6)]
    P += [line(WX, y, WX - 11, y + 11, INK, 1.2) for y in range(60, 200, 17)]
    a, b, n = WX + 22, ML - 22, 10
    w = (b - a) / n
    pts = [(WX, YS), (a, YS)] + [(a + w / 2 + i * w, YS + (11 if i % 2 else -11)) for i in range(n)] + [(b, YS), (ML, YS)]
    P.append(f'<polyline points="{" ".join(f"{x:.1f},{y:.1f}" for x, y in pts)}" fill="none" stroke="{INK}" stroke-width="2"/>')
    P += [line(WX, YD, 120, YD), f'<polyline points="185,{YD - 15} 120,{YD - 15} 120,{YD + 15} 185,{YD + 15}" fill="none" stroke="{INK}" stroke-width="2"/>',
          line(158, YD - 11, 158, YD + 11, INK, 3), line(158, YD, ML, YD)]
    P += [f'<rect x="{ML}" y="{MT}" width="{MW}" height="{MB - MT}" fill="{TINT}" stroke="{BLUE}" stroke-width="2"/>', text(now, 137, 'm', BLUE)]
    P += [f'<circle cx="{x}" cy="{(MB + 205) / 2}" r="{(205 - MB) / 2 - 0.8}" fill="none" stroke="{INK}" stroke-width="1.6"/>' for x in (ML + 24, ML + MW - 24)]
    P += [text(150, YS - 22, 'k'), text(152, YD + 36, 'c')]
    P += [line(eq, 26, eq, MT, AXIS, 1.8, '5 4'), line(now, 26, now, MT, AXIS, 1.8, '5 4'), arrow(eq, now, 40, RED, 2.2),
          text(now + 10, 46, 'x(t)', RED, 'start'), text(eq, 18, 'equilibrium')]
    save('mass-spring-damper.svg', 450, 220, P, 'A mass m on a horizontal floor, joined to a fixed wall on the left by a spring k and a viscous damper c '
         'in parallel. The displacement x(t) is measured to the right from the equilibrium position.')


phase_line('phase-line-decay.svg', -1, 'Phase line for a less than 0: the arrows point toward the equilibrium x = 0.')
phase_line('phase-line-growth.svg', 1, 'Phase line for a greater than 0: the arrows point away from the equilibrium x = 0.')
phase_line('phase-line-zero.svg', 0, 'Phase line for a = 0: there are no arrows and every point is an equilibrium.')
schematic()
