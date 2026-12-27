"""Draws every figure of Lecture 2.3 from computed data. Run from this folder.

Running signal: x(t) = sin(2 pi 2 t) + 0.5 sin(2 pi 5 t) in mm.
Vibration slides: two-mass system m = 1 kg, k1 = k3 = k = (4 pi)^2 N/m, k2 = 2.625 k (2 Hz and 5 Hz), C = beta K.
superposition.svg and butterfly.svg hold <g class="fragment"> groups; the deck includes them inline so they reveal in steps.
"""
import numpy as np

FONT = 'font-family="Noto Sans, Arial, sans-serif"'
AXIS, INK, DARK, BLUE, ORANGE, GREEN, RED = '#b8b3a8', '#566573', '#1f2d3a', '#0969da', '#bc4c00', '#00897b', '#cf222e'
FK = 'f<tspan font-size="12" dy="4">k</tspan><tspan dy="-4"> [Hz]</tspan>'
W1, W2 = 2 * np.pi * 2, 2 * np.pi * 5


def x1(t): return np.sin(W1 * t)
def x2(t): return 0.5 * np.sin(W2 * t)
def x(t): return x1(t) + x2(t)


def one_sided(s):
    """Amplitude spectrum: 2|X[k]|/N, but |X[k]|/N at DC and (even N) at the Nyquist frequency."""
    a = 2 * np.abs(np.fft.rfft(s)) / len(s)
    a[0] /= 2
    if len(s) % 2 == 0:
        a[-1] /= 2
    return a


def text(px, py, s, color=INK, anchor='middle', size=18, extra=''):
    return f'<text {FONT} font-size="{size}" x="{px:.1f}" y="{py:.1f}" fill="{color}" text-anchor="{anchor}" {extra}>{s}</text>'


def line(a, b, c, d, color=INK, w=2.0, dash=''):
    return f'<line x1="{a:.1f}" y1="{b:.1f}" x2="{c:.1f}" y2="{d:.1f}" stroke="{color}" stroke-width="{w}"' + (f' stroke-dasharray="{dash}"' if dash else '') + '/>'


def dot(a, b, color, r=4.5):
    return f'<circle cx="{a:.1f}" cy="{b:.1f}" r="{r}" fill="{color}"/>'


def save(name, w, h, parts, alt):
    open(name, 'w', encoding='utf-8').write(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" role="img" aria-label="{alt}">' + ''.join(parts) + '</svg>')


def num(v): return f'{v:g}'.replace('-', '−')


class Panel:
    """Axes at pixel box (px, py, w, h) with limits xl, yl; methods append SVG to P."""
    def __init__(self, P, px, py, w, h, xl, yl, xt=(), yt=(), xlabel='', ylabel='', fmt=num):
        self.P, self.X = P, lambda v: px + (v - xl[0]) / (xl[1] - xl[0]) * w
        self.Y = lambda v: py + (yl[1] - v) / (yl[1] - yl[0]) * h
        y0 = self.Y(max(yl[0], 0))
        P += [line(px, py, px, py + h, AXIS, 1.5), line(px, y0, px + w, y0, AXIS, 1.5)]
        P += [text(self.X(v), py + h + 22, fmt(v), size=16) for v in xt] + [text(px - 8, self.Y(v) + 6, num(v), anchor='end', size=16) for v in yt]
        if xlabel: P.append(text(px + w / 2, py + h + 46, xlabel))
        if ylabel: P.append(text(px, py - 12, ylabel, anchor='start'))

    def curve(self, t, v, color, w=2.6, dash='', op=1):
        pts = ' '.join(f'{self.X(a):.1f},{self.Y(b):.1f}' for a, b in zip(t, v))
        self.P.append(f'<polyline points="{pts}" fill="none" stroke="{color}" stroke-width="{w}" stroke-opacity="{op}" stroke-linejoin="round"' + (f' stroke-dasharray="{dash}"' if dash else '') + '/>')

    def stem(self, f, a, color, r=4.5, w=2.4):
        for p, q in zip(f, a):
            if abs(q) > 1e-9: self.P.append(line(self.X(p), self.Y(0), self.X(p), self.Y(q), color, w))
            self.P.append(dot(self.X(p), self.Y(q), color, r))

    def note(self, a, b, s, color=INK, anchor='middle'): self.P.append(text(self.X(a), self.Y(b), s, color, anchor))


def response():
    t, P = np.linspace(0, 2, 801), []
    p = Panel(P, 60, 40, 900, 220, (0, 2), (-1.6, 1.6), (0, .5, 1, 1.5, 2), (-1, 0, 1), 't [s]', 'x(t) [mm]')
    p.curve(t, x1(t), BLUE, 2, op=.45); p.curve(t, x2(t), ORANGE, 2, op=.45); p.curve(t, x(t), DARK, 3)
    save('response.svg', 980, 316, P, 'The running signal over two seconds, with its 2 hertz and 5 hertz components drawn faintly behind it.')


def superposition():
    """Three panels over one time axis; the second and third are revealed in turn."""
    t, P, xl = np.linspace(0, 2, 801), [], (0, 2)
    for i, (f, c, lab) in enumerate(((x1, BLUE, 'x₁(t) = sin(4πt)  [mm]'), (x2, ORANGE, 'x₂(t) = 0.5 sin(10πt)  [mm]'), (x, DARK, 'x(t) = x₁(t) + x₂(t)  [mm]'))):
        if i: P.append('<g class="fragment">')
        p = Panel(P, 60, 34 + 150 * i, 900, 104, xl, (-1.6, 1.6), (), (-1, 0, 1), '', lab)
        p.curve(t, f(t), c, 2.8)
        if i: P.append('</g>')
    P += [text(p.X(v), 460, num(v), size=16) for v in (0, .5, 1, 1.5, 2)] + [text(510, 484, 't [s]')]
    save('superposition.svg', 980, 492, P, 'A 2 hertz sine of amplitude 1, a 5 hertz sine of amplitude 0.5 and their sum, on one time axis.')


def time_frequency():
    t, P = np.linspace(0, 2, 801), []
    p = Panel(P, 50, 44, 440, 250, (0, 2), (-1.6, 1.6), (0, 1, 2), (-1, 0, 1), 't [s]', 'x(t) [mm]'); p.curve(t, x(t), DARK)
    q = Panel(P, 580, 44, 380, 250, (0, 8), (0, 1.2), (0, 2, 5, 8), (0, .5, 1), 'f [Hz]', 'Amplitude [mm]')
    q.stem([2], [1], BLUE, 6, 3); q.stem([5], [.5], ORANGE, 6, 3)
    save('time-frequency.svg', 980, 350, P, 'Left: the signal against time. Right: its one-sided amplitude spectrum, with amplitude 1 at 2 hertz and 0.5 at 5 hertz.')


def series_to_transform():
    """Pulse x = 1 for |t| < 1/2 repeated with period T: T c_n lies on X(w) = sin(w/2)/(w/2)."""
    P, w = [], np.linspace(-4 * np.pi, 4 * np.pi, 601)
    X = lambda v: np.sinc(np.asarray(v) / (2 * np.pi))
    for i, T in enumerate((2, 4, 8)):
        p = Panel(P, 30 + 325 * i, 44, 290, 150, (-4 * np.pi, 4 * np.pi), (-.3, 1.1), (), (), 'ω')
        P.append(text(30 + 325 * i, 28, f'T = {T} s,  ω₀ = {("π", "π/2", "π/4")[i]} rad/s', anchor='start'))
        p.curve(w, X(w), BLUE, 2, op=.5)
        n = np.arange(-2 * T, 2 * T + 1); p.stem(n * 2 * np.pi / T, X(n * 2 * np.pi / T), DARK, 3.2, 1.8)
    save('series-to-transform.svg', 980, 246, P, 'Fourier coefficients times T for a one-second pulse repeated with period 2, 4 and 8 seconds. The lines move closer together under the same continuous transform.')


def damped(w, a): return W1 / ((a + 1j * w) ** 2 + W1 ** 2)      # transform of exp(-a t) sin(W1 t), t >= 0


def decay():
    P, f = [], np.linspace(0, 5, 1001)
    p = Panel(P, 60, 44, 400, 200, (0, 5), (0, .55), (0, 1, 2, 3, 4, 5), (0, .25, .5), 'ω/2π [Hz]', '|X(ω)|')
    q = Panel(P, 580, 44, 380, 200, (0, 5), (-np.pi, .3), (0, 1, 2, 3, 4, 5), (), 'ω/2π [Hz]', 'φ(ω) [rad]')
    for v, s in ((0, '0'), (-np.pi / 2, '−π/2'), (-np.pi, '−π')): P.append(text(572, q.Y(v) + 6, s, anchor='end', size=16))
    for a, c in ((1, BLUE), (4, ORANGE)):
        X = damped(2 * np.pi * f, a); p.curve(f, abs(X), c); q.curve(f, np.angle(X), c)
    for a, c in ((1, BLUE), (4, ORANGE)):
        w = np.sqrt(W1 ** 2 - a ** 2); P.append(dot(p.X(w / 2 / np.pi), p.Y(abs(damped(w, a))), c, 5))
    p.note(2.2, .44, 'a = 1 s⁻¹', BLUE, 'start'); p.note(2.75, .12, 'a = 4 s⁻¹', ORANGE, 'start')
    save('decay-spectrum.svg', 980, 300, P, 'Magnitude and phase of the transform of a decaying 2 hertz sine. The magnitude peaks at 1.994 hertz for decay rate 1 and at 1.896 hertz for decay rate 4, where the peak is lower and wider. The phase falls from 0 toward minus pi.')


def transient(t, a=1.0): return np.exp(-a * t) * x(t)


def band(t, f0, f1, a=1.0):
    """Inverse transform restricted to f0 <= |f| <= f1 (x real, so twice the real part of the positive side)."""
    f = np.linspace(f0, f1, int((f1 - f0) * 80) + 1); s = a + 2j * np.pi * f
    X = W1 / (s ** 2 + W1 ** 2) + .5 * W2 / (s ** 2 + W2 ** 2)
    return np.array([2 * np.trapezoid((X * np.exp(2j * np.pi * f * u)).real, f) for u in t])


def inverse():
    P, t = [], np.linspace(0, 2, 401)
    lo, hi = band(t, 0, 3.5), band(t, 3.5, 400)
    lim = dict(xl=(0, 2), yl=(-1.4, 1.4), yt=(-1, 0, 1))
    Panel(P, 60, 34, 900, 80, ylabel='Original signal x(t)', **lim).curve(t, transient(t), DARK)
    p = Panel(P, 60, 154, 900, 80, ylabel='Frequency components:', **lim); p.curve(t, lo, BLUE); p.curve(t, hi, ORANGE)
    P += [text(275, 142, '0 to 3.5 Hz', BLUE, 'start'), text(395, 142, 'above 3.5 Hz', ORANGE, 'start')]
    q = Panel(P, 60, 274, 900, 80, xt=(0, .5, 1, 1.5, 2), xlabel='t [s]', ylabel='Sum of the components (green) over the original', **lim)
    q.curve(t, transient(t), DARK, 6, op=.25); q.curve(t, lo + hi, GREEN, 2.4)
    save('inverse.svg', 980, 406, P, 'A decaying two-frequency signal, its parts below and above 3.5 hertz, and their sum, which coincides with the original.')
    return np.abs(lo + hi - transient(t)).max()


def sampling():
    P, t, n = [], np.linspace(0, 1, 801), np.arange(21) / 20
    p = Panel(P, 60, 44, 900, 195, (0, 1), (-1.7, 1.7), (0, .25, .5, .75, 1), (-1, 0, 1), 't [s]', 'x(t) and x[n] [mm]')
    p.curve(t, x(t), BLUE, 2.2, op=.55); p.stem(n[:20], x(n[:20]), DARK, 5, 1.4)
    a, b, y = p.X(.45), p.X(.5), p.Y(1.35)
    P += [line(a, y, b, y, RED, 2), line(a, y - 8, a, y + 8, RED, 2), line(b, y - 8, b, y + 8, RED, 2), text((a + b) / 2, y - 12, 'Δt', RED)]
    save('sampling.svg', 980, 295, P, 'One second of the signal with 20 samples taken every 0.05 seconds.')


def bins():
    P, k = [], np.arange(20); X = np.abs(np.fft.fft(x(k / 20)))
    p = Panel(P, 60, 40, 900, 170, (-.5, 19.5), (0, 11), k, (0, 5, 10), '', '|X[k]|')
    p.stem(k[:11], X[:11], DARK, 5); p.stem(k[11:], X[11:], RED, 5)
    P += [text(p.X(i), 260, num(i if i <= 10 else i - 20), INK if i <= 10 else RED, size=16) for i in k]
    P += [text(975, 232, 'k', anchor='start'), text(975, 260, FK, anchor='start')]
    save('dft-bins.svg', 1040, 275, P, 'DFT magnitude of 20 samples taken at 20 hertz. Bins 2 and 5 have heights 10 and 5; bins 15 and 18 repeat them and stand for minus 5 and minus 2 hertz.')


def aliasing():
    """25 Hz and 15 Hz cosines share every sample taken at 40 Hz."""
    P, t, n = [], np.linspace(0, .2, 1201), np.arange(9) / 40
    p = Panel(P, 60, 44, 900, 170, (0, .2), (-1.25, 1.25), (0, .05, .1, .15, .2), (-1, 0, 1), 't [s]')
    c = lambda f, u: np.cos(2 * np.pi * f * u)
    p.curve(t, c(25, t), BLUE, 2, op=.7); p.curve(t, c(15, t), ORANGE, 2.8, '9 6')
    P += [dot(p.X(u), p.Y(c(25, u)), DARK, 6) for u in n]
    P += [text(60, 24, 'cos(2π·25t)', BLUE, 'start'), text(200, 24, 'cos(2π·15t)', ORANGE, 'start'), text(340, 24, 'samples at 40 Hz', DARK, 'start')]
    save('aliasing.svg', 980, 268, P, 'A 25 hertz cosine and a 15 hertz cosine over 0.2 seconds. Both pass through every sample taken at 40 hertz.')


FS, NS = 100, 1000             # sampling rate [Hz] and record length of the lecture: df = 0.1 Hz


def hann(N): return .5 * (1 - np.cos(2 * np.pi * np.arange(N) / (N - 1)))


def one_sided_fig():
    P, t = [], np.arange(NS) / FS
    X = np.fft.fft(x(t)) / NS; f = np.fft.fftfreq(NS, 1 / FS); A = one_sided(x(t))
    sel = np.abs(f) <= 6.001; o = np.argsort(f[sel])
    p = Panel(P, 60, 60, 480, 180, (-6, 6), (0, 1.15), (-5, -2, 0, 2, 5), (0, .5, 1), 'f [Hz]')
    P.append(text(60, 34, 'Two-sided, |X[k]|/N  [mm]', anchor='start')); p.stem(f[sel][o], np.abs(X[sel][o]).round(9), DARK, 2.6)
    q = Panel(P, 640, 60, 320, 180, (0, 6), (0, 1.15), (0, 2, 5), (0, .5, 1), 'f [Hz]')
    P.append(text(640, 34, 'One-sided, A[k]  [mm]', anchor='start')); q.stem(np.arange(61) / 10, A[:61].round(9), DARK, 2.6)
    save('one-sided.svg', 980, 296, P, 'Spectrum of the running signal from 1000 samples. Two-sided: 0.5 at plus and minus 2 hertz, 0.25 at plus and minus 5 hertz. One-sided: 1 at 2 hertz and 0.5 at 5 hertz.')


def leakage():
    """One sine of amplitude 1 at 2.05 Hz (halfway between bins), rectangular and Hann window, divided by the mean of the window."""
    P, t, f = [], np.arange(NS) / FS, np.arange(501) / 10
    on, off, w = np.sin(2 * np.pi * 2 * t), np.sin(2 * np.pi * 2.05 * t), hann(NS)
    r, h = one_sided(off), one_sided(w * off) / w.mean()
    p = Panel(P, 60, 60, 420, 210, (1.45, 2.65), (0, 1.1), (1.6, 1.8, 2, 2.2, 2.4, 2.6), (0, .5, 1), 'f [Hz]')
    k = np.arange(15, 27); d = .016
    p.stem(f[k] - d, one_sided(on)[k].round(9), GREEN, 4); p.stem(f[k], r[k], BLUE, 4); p.stem(f[k] + d, h[k], ORANGE, 4)
    q = Panel(P, 580, 60, 380, 210, (0, 12), (0, 5.3), (0, 2, 4, 6, 8, 10, 12), (), 'f [Hz]')
    for v, lab in ((0, '−5'), (2, '−3'), (4, '−1')): P.append(text(572, q.Y(v) + 6, f'10<tspan font-size="12" dy="-7">{lab}</tspan>', anchor='end', size=16))
    lg = lambda a: np.maximum(np.log10(np.maximum(a, 1e-12)) + 5, 0)
    q.curve(f[:121], lg(r)[:121], BLUE, 2.2); q.curve(f[:121], lg(h)[:121], ORANGE, 2.2)
    P += [text(60, 34, 'A[k]: 2 Hz', GREEN, 'start'), text(172, 34, '2.05 Hz, rectangular', BLUE, 'start'), text(372, 34, '2.05 Hz, Hann', ORANGE, 'start')]
    P += [text(580, 34, '2.05 Hz on a logarithmic scale', INK, 'start')]
    save('leakage.svg', 980, 326, P, 'Amplitude spectra of a unit sine. At 2 hertz a single line of height 1. At 2.05 hertz the rectangular window gives 0.64 and 0.63 in the two nearest bins and a slow decay; the Hann window gives 0.85 in both and a much faster decay, with a wider main lobe.')
    return r[[19, 20, 21]], h[[19, 20, 21, 22]], (r[100], h[100])


def arrow(a, b, c, d, color, w=2.0):
    L = np.hypot(c - a, d - b); u, v = (c - a) / L, (d - b) / L
    m, n = c - 12 * u, d - 12 * v
    return line(a, b, m, n, color, w) + f'<polygon points="{c:.1f},{d:.1f} {m - 5 * v:.1f},{n + 5 * u:.1f} {m + 5 * v:.1f},{n - 5 * u:.1f}" fill="{color}"/>'


def butterfly():
    """N = 4 radix-2 signal flow with the numbers of x = (1, 2, 3, 4); groups are revealed in turn."""
    Y, col = (60, 155, 250, 345), (BLUE, BLUE, ORANGE, ORANGE)
    W = lambda k: f'<tspan font-style="italic">W</tspan><tspan font-size="14" dy="6">4</tspan><tspan font-size="14" dx="-8" dy="-15">{k}</tspan><tspan dy="9">'
    a0, a, b, d, e, step = 120, 280, 480, 745, 960, ['<g class="fragment">', '</g>']
    order = (0, 2, 1, 3)
    P = [text(a0 - 14, y + 7, f'x[{n}] = {n + 1}', DARK, 'end', 20) for n, y in enumerate(Y)] + [dot(a0, y, DARK) for y in Y]
    g = [arrow(a0, Y[n], a - 5, y, cl, 1.6) for n, y, cl in zip(order, Y, col)] + [dot(a, y, cl) for y, cl in zip(Y, col)]
    g += [text(a + 4, y - 13, str(n + 1), cl, 'start', 20) for n, y, cl in zip(order, Y, col)] + [text(a + 50, Y[0] - 13, 'even', BLUE), text(a + 46, Y[2] - 13, 'odd', ORANGE)]
    P += [step[0]] + g + [step[1]]; g = []
    for i, vals in ((0, ('4', '−2')), (2, ('6', '−2'))):
        u, v, cl = Y[i], Y[i + 1], col[i]
        g += [arrow(a, u, b - 5, u, cl), arrow(a, v, b - 5, v, cl), arrow(a, u, b - 4, v - 3, cl), arrow(a, v, b - 4, u + 3, cl), text(b - 36, v + 24, '−1', cl, size=17)]
        g += [dot(b, y, cl) for y in (u, v)] + [text(b + 4, y - 13, f'{"EO"[i // 2]}[{j}] = {vals[j]}', cl, 'start', 20) for j, y in enumerate((u, v))]
    P += [step[0]] + g + [step[1]]
    g = [arrow(b, y, d - 5, y, cl) for y, cl in zip(Y, col)] + [dot(d, y, cl) for y, cl in zip(Y, col)]
    g += [text(612, Y[2] + 28, '× ' + W(0) + ' = 1</tspan>', RED, size=20), text(612, Y[3] + 28, '× ' + W(1) + ' = −i</tspan>', RED, size=20)]
    g += [text(d - 6, y - 13, s, cl, 'end', 20) for y, s, cl in zip(Y, ('4', '−2', '6', '2i'), col)]
    P += [step[0]] + g + [step[1]]; g = []
    for i in (0, 1):
        u, v = Y[i], Y[i + 2]
        g += [arrow(d, u, e - 5, u, BLUE), arrow(d, v, e - 5, v, ORANGE), arrow(d, u, e - 4, v - 3, BLUE), arrow(d, v, e - 4, u + 3, ORANGE), text(e - 36, v + 24, '−1', ORANGE, size=17)]
    g += [dot(e, y, DARK) for y in Y] + [text(e + 14, y + 7, s, DARK, 'start', 20) for y, s in zip(Y, ('X[0] = 10', 'X[1] = −2 + 2i', 'X[2] = −2', 'X[3] = −2 − 2i'))]
    P += [step[0]] + g + [step[1]]
    save('butterfly.svg', 1120, 385, P, 'Four-point FFT of 1, 2, 3, 4. The samples are ordered 1, 3, 2, 4. Two-point transforms give E = 4, minus 2 and O = 6, minus 2. The twiddle factors 1 and minus i give 6 and 2i. Sums and differences give 10, minus 2 plus 2i, minus 2, minus 2 minus 2i.')


Z1 = .003                      # damping ratio of mode 1; C = beta K, beta = 2 Z1/W1 = 4.77e-4 s, gives mode 2 the ratio 0.0075


def two_mass(t, v0, w2=W2):
    """Displacements [mm] of masses 1 and 2 for x(0) = 0 and the initial velocities v0 [mm/s]."""
    q = []
    for v, w in (((v0[0] + v0[1]) / 2, W1), ((v0[0] - v0[1]) / 2, w2)):    # modal velocities for phi1 = (1, 1), phi2 = (1, -1)
        z = Z1 * w / W1; wd = w * np.sqrt(1 - z * z); q.append(v / wd * np.exp(-z * w * t) * np.sin(wd * t))
    return q[0] + q[1], q[0] - q[1]


def mechanical():
    t, fine, f, out = np.arange(NS) / FS, np.linspace(0, 10, 4001), np.arange(501) / 10, []
    for name, v0, alt in (('mech-both', (2 * W1, 0), 'two peaks, 0.83 at 2.0 hertz and 0.15 at 5.0 hertz'), ('mech-one', (W1, W1), 'one peak, 0.83 at 2.0 hertz')):
        A = one_sided(two_mass(t, v0)[0]); P = []
        p = Panel(P, 50, 44, 520, 200, (0, 10), (-1.5, 1.5), (0, 2, 4, 6, 8, 10), (-1, 0, 1), 't [s]', 'Displacement of mass 1 [mm]'); p.curve(fine, two_mass(fine, v0)[0], DARK, 1.6)
        q = Panel(P, 650, 44, 310, 200, (0, 8), (0, 1), (0, 2, 5, 8), (0, .5, 1), 'f [Hz]', 'Amplitude spectrum [mm]')
        q.stem(f[:81], A[:81], DARK, 2.4, 1.8)
        q.note(2.25, A[20] - .02, '2.0 Hz', BLUE, 'start')
        if v0[1] == 0: q.note(5, A[50] + .05, '5.0 Hz', ORANGE)
        save(name + '.svg', 980, 298, P, 'Decaying displacement of mass 1 over ten seconds and its FFT amplitude spectrum with ' + alt + '.')
        out.append((round(A[20], 3), round(A[50], 3)))
    return out


def stiffness_loss():
    """Strike on mass 1 before and after k2 drops by 20 %: w2^2 = (k + 2 k2)/m."""
    t, fine, f, P, v0 = np.arange(NS) / FS, np.linspace(0, 10, 4001), np.arange(501) / 10, [], (2 * W1, 0)
    q = Panel(P, 650, 44, 330, 250, (0, 6), (0, 1), (0, 2, 4, 5, 6), (0, .5, 1), 'f [Hz]', 'Amplitude of each frequency [mm]')
    for i, (k2, cl, name) in enumerate(((2.625, BLUE, 'before'), (2.1, ORANGE, 'after'))):
        w2 = W1 * np.sqrt(1 + 2 * k2); A = one_sided(two_mass(t, v0, w2)[0]); k = 35 + np.argmax(A[35:80])
        p = Panel(P, 50, 44 + 145 * i, 520, 105, (0, 10), (-1.5, 1.5), (0, 2, 4, 6, 8, 10) if i else (), (-1, 0, 1), 't [s]' if i else '', f'x(t) [mm], {name}')
        p.curve(fine, two_mass(fine, v0, w2)[0], cl, 1.6)
        q.curve(f[:61], A[:61], cl, 2.4); q.note(f[k] + (.1 if not i else -.1), A[k] + .06, f'{f[k]:.1f} Hz', cl, 'start' if not i else 'end')
        print('stiffness', name, w2 / 2 / np.pi, f[k], A[k])
    q.note(2.2, .8, '2.0 Hz', INK, 'start')
    save('stiffness-loss.svg', 1000, 345, P, 'Two records before and after a loss of stiffness, and the amplitude of each frequency. One peak moves from 5.0 to 4.6 hertz.')


if __name__ == '__main__':
    stiffness_loss()
    response(); superposition(); time_frequency(); series_to_transform(); decay(); sampling(); aliasing(); bins(); one_sided_fig(); butterfly()
    print('leakage', leakage())
    print('inverse error', inverse()); print('peaks at 2 and 5 Hz', mechanical())
