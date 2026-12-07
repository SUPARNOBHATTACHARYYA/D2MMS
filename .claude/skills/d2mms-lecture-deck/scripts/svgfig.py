#!/usr/bin/env python3
"""Small SVG builder for D2MMS deck figures (vectors, axes, guides, labels) in the course palette.

Use it from a short script saved to a file (never through a bash heredoc, which mangles backslashes):

    import sys; sys.path.insert(0, '.claude/skills/d2mms-lecture-deck/scripts')
    from svgfig import Fig
    f = Fig(width=420, height=300, origin=(80, 250), scale=55)
    f.axes(xmax=4.5, ymax=3.8, labels=('x', 'y'))
    f.vector((3, 2), color='blue', label='<tspan font-weight="bold">x</tspan> = (3, 2)ᵀ')
    f.guide((3, 0), (3, 2)); f.guide((0, 2), (3, 2))
    f.save('lectures/Unit-1/01-vector-spaces/figs/example.svg', alt='The vector (3, 2) drawn from the origin.')

Rules this follows: one idea per figure, axes solid grey, guide lines dotted, colours from the theme, labels 18 px,
coordinates in world units (y up). Keep vectors' components positive so guides do not run off the axes.
"""
import math

COLORS = {'blue': '#0969da', 'orange': '#d95319', 'red': '#cf222e', 'green': '#00897b', 'violet': '#8250df',
          'axis': '#b8b3a8', 'muted': '#566573'}
FONT = 'font-family="Noto Sans, Arial, sans-serif" font-size="18"'


def _c(name):
    return COLORS.get(name, name)


class Fig:
    def __init__(self, width=420, height=300, origin=(80, 250), scale=55):
        self.w, self.h, self.o, self.s = width, height, origin, scale
        self.parts = []

    def P(self, a, b):
        """World point (a, b) to SVG pixels."""
        return (self.o[0] + a * self.s, self.o[1] - b * self.s)

    def _arrow_px(self, a, b, color, width=2.4, dash=None, head=11):
        dx, dy = b[0] - a[0], b[1] - a[1]
        L = math.hypot(dx, dy) or 1.0
        ux, uy = dx / L, dy / L
        base = (b[0] - ux * head, b[1] - uy * head)
        hw = head * 0.42
        p1 = (base[0] - uy * hw, base[1] + ux * hw)
        p2 = (base[0] + uy * hw, base[1] - ux * hw)
        d = f' stroke-dasharray="{dash}"' if dash else ''
        self.parts.append(f'<line x1="{a[0]:.1f}" y1="{a[1]:.1f}" x2="{base[0]:.1f}" y2="{base[1]:.1f}" '
                          f'stroke="{color}" stroke-width="{width}"{d}/>')
        self.parts.append(f'<polygon points="{b[0]:.1f},{b[1]:.1f} {p1[0]:.1f},{p1[1]:.1f} {p2[0]:.1f},{p2[1]:.1f}" '
                          f'fill="{color}"/>')

    def axes(self, xmax=4.5, ymax=3.5, xmin=-0.3, ymin=-0.3, labels=('x', 'y'), color='axis'):
        c = _c(color)
        self._arrow_px(self.P(xmin, 0), self.P(xmax, 0), c, 1.4)
        self._arrow_px(self.P(0, ymin), self.P(0, ymax), c, 1.4)
        ex, ey = self.P(xmax, 0), self.P(0, ymax)
        self.text((ex[0] + 6, ex[1] + 6), labels[0], 'muted', px=True)
        self.text((ey[0] - 8, ey[1] + 4), labels[1], 'muted', anchor='end', px=True)

    def vector(self, tip, color='blue', label=None, start=(0, 0), width=2.6, dash=None, label_offset=(8, -6)):
        a, b = self.P(*start), self.P(*tip)
        self._arrow_px(a, b, _c(color), width, dash)
        if label:
            self.text((b[0] + label_offset[0], b[1] + label_offset[1]), label, color, px=True)

    def axis_dir(self, direction, length, label=None, color='blue', width=1.6):
        """An extra axis through the origin along a direction (e.g. a rotated frame)."""
        n = math.hypot(*direction)
        u = (direction[0] / n, direction[1] / n)
        tip = (u[0] * length, u[1] * length)
        self._arrow_px(self.P(0, 0), self.P(*tip), _c(color), width)
        if label:
            b = self.P(*tip)
            self.text((b[0] + 6, b[1]), label, color, px=True)

    def guide(self, a, b, color='axis'):
        """Dotted construction line between two world points."""
        p, q = self.P(*a), self.P(*b)
        self.parts.append(f'<line x1="{p[0]:.1f}" y1="{p[1]:.1f}" x2="{q[0]:.1f}" y2="{q[1]:.1f}" '
                          f'stroke="{_c(color)}" stroke-width="1.2" stroke-dasharray="2 4"/>')

    def arc(self, radius, theta0, theta1, color='blue', label=None):
        pts = [self.P(radius * math.cos(theta0 + (theta1 - theta0) * k / 20),
                      radius * math.sin(theta0 + (theta1 - theta0) * k / 20)) for k in range(21)]
        self.parts.append('<polyline fill="none" stroke="%s" stroke-width="1.4" points="%s"/>'
                          % (_c(color), ' '.join('%.1f,%.1f' % q for q in pts)))
        if label:
            mid = (theta0 + theta1) / 2
            self.text(self.P((radius + 0.25) * math.cos(mid), (radius + 0.25) * math.sin(mid)), label, color, px=True)

    def text(self, at, s, color='muted', anchor='start', px=False):
        x, y = at if px else self.P(*at)
        self.parts.append(f'<text {FONT} x="{x:.1f}" y="{y:.1f}" fill="{_c(color)}" text-anchor="{anchor}">{s}</text>')

    def svg(self, alt=''):
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {self.w} {self.h}" role="img" '
                f'aria-label="{alt}">' + ''.join(self.parts) + '</svg>')

    def save(self, path, alt=''):
        with open(path, 'w', encoding='utf-8') as f:
            f.write(self.svg(alt))
        return path


if __name__ == '__main__':
    # Self-test: the rotation figure from Lecture 1.1, written to the path given (default: rotation-demo.svg).
    import sys
    out = sys.argv[1] if len(sys.argv) > 1 else 'rotation-demo.svg'
    th = math.radians(30)
    f = Fig(width=415, height=300, origin=(130, 270), scale=55)
    f.axes(xmax=4.6, ymax=3.9)
    f.axis_dir((math.cos(th), math.sin(th)), 4.4, "x′")
    f.axis_dir((-math.sin(th), math.cos(th)), 3.6, "y′")
    f.arc(1.2, 0, th, label='θ')
    X = (2.0, 2.5)
    f.vector(X, 'red', '<tspan font-weight="bold">x</tspan>')
    f.guide((X[0], 0), X); f.guide((0, X[1]), X)
    a1 = X[0] * math.cos(th) + X[1] * math.sin(th); a2 = -X[0] * math.sin(th) + X[1] * math.cos(th)
    f.guide((a1 * math.cos(th), a1 * math.sin(th)), X, 'blue')
    f.guide((-a2 * math.sin(th), a2 * math.cos(th)), X, 'blue')
    print(f.save(out, 'Axes x-y and x′-y′ rotated by θ, with one vector x and its components in each frame.'))
