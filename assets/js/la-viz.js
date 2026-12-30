/* LAViz — interactive linear-algebra figures for Unit 1.
   Usage in a page:  <div class="viz" data-viz="span"></div>
   Every widget is a 2-D canvas plane with draggable handles and a control panel.
   Colours come from CSS custom properties so light/dark themes just work. */
(function () {
  'use strict';

  // ------------------------------------------------------------ vector math
  var V = {
    add: function (a, b) { return [a[0] + b[0], a[1] + b[1]]; },
    sub: function (a, b) { return [a[0] - b[0], a[1] - b[1]]; },
    mul: function (a, s) { return [a[0] * s, a[1] * s]; },
    dot: function (a, b) { return a[0] * b[0] + a[1] * b[1]; },
    nrm: function (a) { return Math.hypot(a[0], a[1]); },
    unit: function (a) { var n = Math.hypot(a[0], a[1]) || 1; return [a[0] / n, a[1] / n]; },
    perp: function (a) { return [-a[1], a[0]]; },
    cross: function (a, b) { return a[0] * b[1] - a[1] * b[0]; },
    proj: function (b, a) { var d = a[0] * a[0] + a[1] * a[1]; return d < 1e-12 ? [0, 0] : V.mul(a, V.dot(a, b) / d); },
    mv: function (A, x) { return [A[0][0] * x[0] + A[0][1] * x[1], A[1][0] * x[0] + A[1][1] * x[1]]; },
    mm: function (A, B) { return [[A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]], [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]]]; },
    det: function (A) { return A[0][0] * A[1][1] - A[0][1] * A[1][0]; },
    dot3: function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  };

  // 2x2 SVD: returns {U, s:[s1,s2], Vt, v1, v2, u1, u2}
  function svd2(A) {
    var a = A[0][0] * A[0][0] + A[1][0] * A[1][0];
    var b = A[0][0] * A[0][1] + A[1][0] * A[1][1];
    var c = A[0][1] * A[0][1] + A[1][1] * A[1][1];
    var m = (a + c) / 2, r = Math.sqrt((a - c) * (a - c) / 4 + b * b);
    var l1 = m + r, l2 = Math.max(m - r, 0);
    var v1 = Math.abs(b) > 1e-12 ? V.unit([b, l1 - a]) : (a >= c ? [1, 0] : [0, 1]);
    var v2 = V.perp(v1);
    var s1 = Math.sqrt(Math.max(l1, 0)), s2 = Math.sqrt(l2);
    var u1 = s1 > 1e-9 ? V.mul(V.mv(A, v1), 1 / s1) : [1, 0];
    var u2 = s2 > 1e-9 ? V.mul(V.mv(A, v2), 1 / s2) : V.perp(u1);
    return { s: [s1, s2], v1: v1, v2: v2, u1: u1, u2: u2 };
  }

  // real eigen-decomposition of 2x2 (null eigvecs if complex)
  function eig2(A) {
    var tr = A[0][0] + A[1][1], dt = V.det(A), disc = tr * tr / 4 - dt;
    if (disc < -1e-12) return { complex: true, re: tr / 2, im: Math.sqrt(-disc) };
    var s = Math.sqrt(Math.max(disc, 0)), l = [tr / 2 + s, tr / 2 - s], vecs = [];
    l.forEach(function (lam) {
      var r0 = [A[0][0] - lam, A[0][1]], r1 = [A[1][0], A[1][1] - lam];
      var r = V.nrm(r0) > V.nrm(r1) ? r0 : r1;
      vecs.push(V.nrm(r) < 1e-10 ? null : V.unit([-r[1], r[0]]));
    });
    if (!vecs[0] && !vecs[1]) vecs = [[1, 0], [0, 1]];          // A = λI: every direction
    else if (!vecs[0]) vecs[0] = vecs[1] ? V.perp(vecs[1]) : [1, 0];
    else if (!vecs[1]) vecs[1] = V.perp(vecs[0]);
    var defective = Math.abs(V.cross(vecs[0], vecs[1])) < 1e-6;
    return { complex: false, l: l, vecs: vecs, defective: defective };
  }

  // Symmetric Jacobi eigen-solver (n<=~80). Returns {vals, vecs(col-major arrays)} sorted desc.
  function jacobi(S) {
    var n = S.length, A = S.map(function (r) { return r.slice(); }), Q = [];
    for (var i = 0; i < n; i++) { Q.push(new Float64Array(n)); Q[i][i] = 1; }
    for (var sweep = 0; sweep < 60; sweep++) {
      var off = 0;
      for (var p = 0; p < n; p++) for (var q = p + 1; q < n; q++) off += A[p][q] * A[p][q];
      if (off < 1e-22) break;
      for (p = 0; p < n; p++) for (q = p + 1; q < n; q++) {
        if (Math.abs(A[p][q]) < 1e-300) continue;
        var th = (A[q][q] - A[p][p]) / (2 * A[p][q]);
        var t = (th >= 0 ? 1 : -1) / (Math.abs(th) + Math.sqrt(th * th + 1));
        var cs = 1 / Math.sqrt(t * t + 1), sn = t * cs;
        for (var k = 0; k < n; k++) {
          var akp = A[k][p], akq = A[k][q];
          A[k][p] = cs * akp - sn * akq; A[k][q] = sn * akp + cs * akq;
        }
        for (k = 0; k < n; k++) {
          var apk = A[p][k], aqk = A[q][k];
          A[p][k] = cs * apk - sn * aqk; A[q][k] = sn * apk + cs * aqk;
        }
        for (k = 0; k < n; k++) {
          var qkp = Q[k][p], qkq = Q[k][q];
          Q[k][p] = cs * qkp - sn * qkq; Q[k][q] = sn * qkp + cs * qkq;
        }
      }
    }
    var idx = []; for (i = 0; i < n; i++) idx.push(i);
    idx.sort(function (x, y) { return A[y][y] - A[x][x]; });
    return {
      vals: idx.map(function (j) { return A[j][j]; }),
      vecs: idx.map(function (j) { var v = new Float64Array(n); for (var k = 0; k < n; k++) v[k] = Q[k][j]; return v; })
    };
  }

  function solve(M, b) { // Gaussian elimination with partial pivoting (small systems)
    var n = b.length, A = M.map(function (r, i) { return r.concat([b[i]]); });
    for (var c = 0; c < n; c++) {
      var p = c;
      for (var r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      var tmp = A[c]; A[c] = A[p]; A[p] = tmp;
      if (Math.abs(A[c][c]) < 1e-12) return null;
      for (r = c + 1; r < n; r++) { var f = A[r][c] / A[c][c]; for (var k = c; k <= n; k++) A[r][k] -= f * A[c][k]; }
    }
    var x = new Array(n);
    for (var i = n - 1; i >= 0; i--) { var s = A[i][n]; for (var j = i + 1; j < n; j++) s -= A[i][j] * x[j]; x[i] = s / A[i][i]; }
    return x;
  }

  var f2 = function (x) { var v = Math.abs(x) < 5e-3 ? 0 : x; return (v >= 0 ? ' ' : '') + v.toFixed(2); };
  var f3 = function (x) { return (Math.abs(x) < 5e-4 ? 0 : x).toFixed(3); };
  function mat(M) { return '⎡' + M[0].map(f2).join(' ') + ' ⎤\n⎣' + M[1].map(f2).join(' ') + ' ⎦'; }
  function vec(v) { return '(' + v.map(function (x) { return f2(x).trim(); }).join(', ') + ')'; }
  function ok(b) { return b ? '<span class="good">✓</span>' : '<span class="bad">✗</span>'; }

  function css(name) { return getComputedStyle(document.documentElement).getPropertyValue(name).trim(); }
  function colors() {
    return {
      grid: css('--viz-grid'), axis: css('--viz-axis'), ink: css('--ink'), muted: css('--muted'), bg: css('--bg'),
      c1: css('--viz-1'), c2: css('--viz-2'), c3: css('--viz-3'), c4: css('--viz-4'), c5: css('--viz-5'), fill: css('--viz-fill')
    };
  }
  function alpha(hex, a) {
    if (hex[0] !== '#') return hex;
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function mix(a, b, t) { // opaque blend of two #rrggbb colours
    if (a[0] !== '#' || b[0] !== '#') return b;
    var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), c = function (sh) { return Math.round((x >> sh & 255) * (1 - t) + (y >> sh & 255) * t); };
    return 'rgb(' + c(16) + ',' + c(8) + ',' + c(0) + ')';
  }

  // ------------------------------------------------------------------ Plane
  function Plane(canvas, R) {
    this.cv = canvas; this.ctx = canvas.getContext('2d'); this.R = R || 4;
    this.handles = []; this.draw = function () {}; this.drag = null;
    var self = this;
    this.resize();
    if (window.ResizeObserver) new ResizeObserver(function () { self.resize(); self.redraw(); }).observe(canvas.parentNode);
    window.addEventListener('themeChanged', function () { self.redraw(); });
    // Slide decks fire this after a slide transition ends (sizes measured mid-transition are distorted).
    window.addEventListener('la-viz:resize', function () { self.resize(); self.redraw(); });

    // Pointer position in layout pixels; correct when the canvas is scaled by a CSS transform or zoom.
    function pos(e) {
      var r = canvas.getBoundingClientRect();
      return [(e.clientX - r.left) * self.w / (r.width || 1), (e.clientY - r.top) * self.h / (r.height || 1)];
    }
    function nearest(p) {
      var best = null, bd = 18;
      self.handles.forEach(function (h) { var s = self.toS(h.get()); var d = Math.hypot(s[0] - p[0], s[1] - p[1]); if (d < bd) { bd = d; best = h; } });
      return best;
    }
    canvas.addEventListener('pointerdown', function (e) {
      var h = nearest(pos(e)); if (!h) return;
      self.drag = h; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing'; e.preventDefault();
    });
    canvas.addEventListener('pointermove', function (e) {
      var p = pos(e);
      if (self.drag) { self.drag.set(self.toW(p)); self.redraw(); }
      else canvas.style.cursor = nearest(p) ? 'grab' : 'default';
    });
    var end = function () { if (self.drag && self.drag.end) self.drag.end(); self.drag = null; canvas.style.cursor = 'default'; };
    canvas.addEventListener('pointerup', end);
    canvas.addEventListener('pointercancel', end);
  }
  Plane.prototype.resize = function () {
    // Draw in layout pixels (offsetWidth/Height ignore CSS transforms), so the drawing keeps its shape
    // even if measured during a slide transition. The bitmap also covers the on-screen scale, for sharpness.
    var r = this.cv.getBoundingClientRect(), d = window.devicePixelRatio || 1;
    this.w = Math.max(this.cv.offsetWidth || r.width, 10); this.h = Math.max(this.cv.offsetHeight || r.height, 10);
    var k = r.width > 0 ? r.width / this.w : 1;
    if (!(k > 0.25 && k < 4)) k = 1;
    d *= k;
    this.cv.width = Math.round(this.w * d); this.cv.height = Math.round(this.h * d);
    this.ctx.setTransform(d, 0, 0, d, 0, 0);
    this.s = Math.min(this.w, this.h) / (2 * this.R);
  };
  Plane.prototype.toS = function (p) { return [this.w / 2 + p[0] * this.s, this.h / 2 - p[1] * this.s]; };
  Plane.prototype.toW = function (p) { return [(p[0] - this.w / 2) / this.s, (this.h / 2 - p[1]) / this.s]; };
  Plane.prototype.redraw = function () {
    this.C = colors();
    this.ctx.clearRect(0, 0, this.w, this.h);
    this.draw(this.ctx, this.C);
    var self = this;
    this.handles.forEach(function (h) { if (!h.hidden) self.handle(h.get(), h.color || self.C.ink); });
  };
  Plane.prototype.grid = function (step) {
    var c = this.ctx, C = this.C, ex = this.w / 2 / this.s, ey = this.h / 2 / this.s;
    step = step || 1;
    c.lineWidth = 1; c.strokeStyle = C.grid; c.beginPath();
    for (var x = -Math.floor(ex / step) * step; x <= ex; x += step) { var p = this.toS([x, 0]); c.moveTo(p[0], 0); c.lineTo(p[0], this.h); }
    for (var y = -Math.floor(ey / step) * step; y <= ey; y += step) { var q = this.toS([0, y]); c.moveTo(0, q[1]); c.lineTo(this.w, q[1]); }
    c.stroke();
    c.strokeStyle = C.axis; c.beginPath();
    var o = this.toS([0, 0]); c.moveTo(0, o[1]); c.lineTo(this.w, o[1]); c.moveTo(o[0], 0); c.lineTo(o[0], this.h); c.stroke();
  };
  Plane.prototype.seg = function (a, b, color, width, dash) {
    var c = this.ctx, p = this.toS(a), q = this.toS(b);
    c.save(); c.strokeStyle = color; c.lineWidth = width || 1.5; c.setLineDash(dash || []);
    c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); c.stroke(); c.restore();
  };
  Plane.prototype.line = function (d, color, width, dash, through) { // infinite line along d (through point)
    var u = V.unit(d), L = 4 * this.R, o = through || [0, 0];
    this.seg(V.add(o, V.mul(u, -L)), V.add(o, V.mul(u, L)), color, width, dash);
  };
  Plane.prototype.arrow = function (a, b, color, width, label, dash) {
    var c = this.ctx, p = this.toS(a), q = this.toS(b), dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy);
    width = width || 2.4;
    c.save(); c.strokeStyle = color; c.fillStyle = color; c.lineWidth = width; c.setLineDash(dash || []); c.lineCap = 'round';
    if (L > 1) {
      var hl = Math.min(11 + width, L * 0.45), ux = dx / L, uy = dy / L;
      c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(q[0] - ux * hl * 0.8, q[1] - uy * hl * 0.8); c.stroke();
      c.setLineDash([]);
      c.beginPath(); c.moveTo(q[0], q[1]);
      c.lineTo(q[0] - ux * hl - uy * hl * 0.42, q[1] - uy * hl + ux * hl * 0.42);
      c.lineTo(q[0] - ux * hl + uy * hl * 0.42, q[1] - uy * hl - ux * hl * 0.42);
      c.closePath(); c.fill();
    }
    c.restore();
    if (label) this.label(b, label, color, [ (dx >= 0 ? 8 : -8), (dy <= 0 ? -8 : 14) ], dx >= 0 ? 'left' : 'right');
  };
  Plane.prototype.label = function (p, text, color, off, align) {
    var c = this.ctx, s = this.toS(p); off = off || [8, -8];
    c.save(); c.font = 'italic 600 15px "Source Serif 4", Georgia, serif'; c.textAlign = align || 'left';
    c.lineWidth = 4; c.strokeStyle = this.C.bg; c.strokeText(text, s[0] + off[0], s[1] + off[1]);
    c.fillStyle = color; c.fillText(text, s[0] + off[0], s[1] + off[1]); c.restore();
  };
  Plane.prototype.dot = function (p, color, r) {
    var c = this.ctx, s = this.toS(p);
    c.save(); c.fillStyle = color; c.beginPath(); c.arc(s[0], s[1], r || 4, 0, 7); c.fill(); c.restore();
  };
  Plane.prototype.handle = function (p, color) {
    var c = this.ctx, s = this.toS(p);
    c.save(); c.fillStyle = this.C.bg; c.strokeStyle = color; c.lineWidth = 2.5;
    c.beginPath(); c.arc(s[0], s[1], 7, 0, 7); c.fill(); c.stroke(); c.restore();
  };
  Plane.prototype.poly = function (pts, fill, stroke, dash) {
    var c = this.ctx, self = this; c.save(); c.beginPath();
    pts.forEach(function (p, i) { var s = self.toS(p); i ? c.lineTo(s[0], s[1]) : c.moveTo(s[0], s[1]); });
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1.5; c.setLineDash(dash || []); c.stroke(); }
    c.restore();
  };
  Plane.prototype.curve = function (f, color, width, dash, n) { // f(t), t in [0,1]
    var c = this.ctx; n = n || 180; c.save(); c.strokeStyle = color; c.lineWidth = width || 1.8; c.setLineDash(dash || []);
    c.beginPath();
    for (var i = 0; i <= n; i++) { var s = this.toS(f(i / n)); i ? c.lineTo(s[0], s[1]) : c.moveTo(s[0], s[1]); }
    c.stroke(); c.restore();
  };
  Plane.prototype.rightAngle = function (at, d1, d2, color) {
    var k = 12 / this.s, a = V.mul(V.unit(d1), k), b = V.mul(V.unit(d2), k);
    this.poly([at, V.add(at, a), V.add(V.add(at, a), b), V.add(at, b)], null, color);
  };
  Plane.prototype.circleMap = function (M, color, width, dash, fill) {
    var self = this;
    if (fill) { var pts = []; for (var i = 0; i < 120; i++) { var t = i / 120 * 2 * Math.PI; pts.push(V.mv(M, [Math.cos(t), Math.sin(t)])); } self.poly(pts, fill); }
    this.curve(function (t) { t *= 2 * Math.PI; return V.mv(M, [Math.cos(t), Math.sin(t)]); }, color, width, dash);
  };

  // ------------------------------------------------------------ UI helpers
  function UI(panel) { this.p = panel; }
  UI.prototype.slider = function (label, min, max, step, val, cb, fmt) {
    var row = document.createElement('div'); row.className = 'row';
    var id = 'v' + Math.random().toString(36).slice(2, 8);
    row.innerHTML = '<label for="' + id + '">' + label + '</label><input id="' + id + '" type="range" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"><output></output>';
    var inp = row.querySelector('input'), out = row.querySelector('output');
    fmt = fmt || function (v) { return (+v).toFixed(2); };
    var show = function () { out.textContent = fmt(+inp.value); };
    inp.addEventListener('input', function () { show(); cb(+inp.value); });
    show(); this.p.appendChild(row);
    return { set: function (v) { inp.value = v; show(); }, get: function () { return +inp.value; }, input: inp };
  };
  UI.prototype.buttons = function (labels, cb, active) {
    var d = document.createElement('div'); d.className = 'viz-btns';
    labels.forEach(function (l, i) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = l;
      if (active === i) b.className = 'on';
      b.onclick = function () {
        if (active != null) { d.querySelectorAll('button').forEach(function (x) { x.className = ''; }); b.className = 'on'; }
        cb(i, b);
      };
      d.appendChild(b);
    });
    this.p.appendChild(d);
    return { el: d, select: function (i) { d.querySelectorAll('button').forEach(function (x, j) { x.className = j === i ? 'on' : ''; }); } };
  };
  UI.prototype.read = function () { var d = document.createElement('div'); d.className = 'viz-read'; this.p.appendChild(d); return d; };
  UI.prototype.legend = function (items) {
    var d = document.createElement('div'); d.className = 'viz-legend';
    d.innerHTML = items.map(function (it) { return '<span><i style="background:' + it[0] + '"></i>' + it[1] + '</span>'; }).join('');
    this.p.appendChild(d); return d;
  };

  function handle(get, set, color) { return { get: get, set: set, color: color }; }
  function clampR(p, R) { return [Math.max(-R, Math.min(R, p[0])), Math.max(-R, Math.min(R, p[1]))]; }
  function snapGrid(p, on) { return on ? [Math.round(p[0] * 4) / 4, Math.round(p[1] * 4) / 4] : p; }

  // ================================================================ widgets
  var W = {};

  // ---------- Lecture 1: span & linear independence
  W.span = {
    tag: 'Interactive', title: 'Span and linear independence',
    hint: 'Drag the tips of v₁ and v₂. Use the sliders to set c₁ and c₂. The red arrow is c₁v₁ + c₂v₂. When v₁ and v₂ lie on one line, the span shrinks from the plane to that line.',
    R: 4.2,
    init: function (P, ui) {
      var v1 = [2, 1], v2 = [-1, 1], c1 = 1, c2 = 2;
      P.handles = [
        handle(function () { return v1; }, function (p) { v1 = clampR(snapGrid(p, true), 4); }),
        handle(function () { return v2; }, function (p) {
          v2 = clampR(snapGrid(p, true), 4);
          if (Math.abs(V.cross(V.unit(v1), V.unit(v2))) < 0.06 && V.nrm(v1) > 0.1) v2 = V.proj(v2, v1); // snap to dependence
        })
      ];
      var s1 = ui.slider('c₁', -2, 2, 0.05, c1, function (v) { c1 = v; P.redraw(); });
      var s2 = ui.slider('c₂', -2, 2, 0.05, c2, function (v) { c2 = v; P.redraw(); });
      var out = ui.read();
      ui.buttons(['Make dependent', 'Reset'], function (i) {
        if (i === 0) v2 = V.mul(v1, -0.5); else { v1 = [2, 1]; v2 = [-1, 1]; c1 = 1; c2 = 2; s1.set(1); s2.set(2); }
        P.redraw();
      });
      P.draw = function (c, C) {
        P.handles[0].color = C.c1; P.handles[1].color = C.c2;
        var d = V.cross(v1, v2), n1 = V.nrm(v1), n2 = V.nrm(v2);
        var indep = n1 > 1e-6 && n2 > 1e-6 && Math.abs(d) / (n1 * n2) > 1e-3;
        if (indep) {
          c.fillStyle = C.fill; c.fillRect(0, 0, P.w, P.h);
          for (var k = -12; k <= 12; k++) {
            P.line(v2, alpha(C.c1, 0.16), 1, null, V.mul(v1, k));
            P.line(v1, alpha(C.c2, 0.16), 1, null, V.mul(v2, k));
          }
          P.grid(1);
        } else {
          P.grid(1);
          var dir = n1 > 1e-6 ? v1 : v2;
          if (V.nrm(dir) > 1e-6) P.line(dir, alpha(C.c1, 0.35), 8);
        }
        var a = V.mul(v1, c1), w = V.add(a, V.mul(v2, c2));
        P.arrow([0, 0], v1, C.c1, 2.6, 'v₁');
        P.arrow([0, 0], v2, C.c2, 2.6, 'v₂');
        P.seg([0, 0], a, alpha(C.c1, 0.7), 2, [5, 4]);
        P.seg(a, w, alpha(C.c2, 0.7), 2, [5, 4]);
        P.arrow([0, 0], w, C.c4, 3, 'w');
        var rank = indep ? 2 : (n1 > 1e-6 || n2 > 1e-6 ? 1 : 0);
        out.innerHTML = '<span class="k">det[v₁ v₂]</span> = ' + f2(d) +
          '\n<span class="k">independent?</span> ' + (indep ? '<span class="good">yes</span>' : '<span class="bad">no</span>') +
          '\n<span class="k">dimension of span</span> = ' + rank +
          '\n<span class="k">basis of ℝ²?</span> ' + ok(indep) +
          '\n\nw = ' + f2(c1).trim() + '·v₁ + ' + f2(c2).trim() + '·v₂\n  = ' + vec(w);
      };
    }
  };

  // ---------- Lecture 1: subspace test
  W.subspace = {
    tag: 'Interactive', title: 'Is the set S a subspace?',
    hint: 'Pick a set S. Drag u and v. They stay inside S. Set c with the slider. The readout checks whether 0, u + v, and cu are in S. One failed check means that S is not a subspace.',
    R: 4.2,
    init: function (P, ui) {
      var sets = [
        { name: 'Line y = x/2', d: [2, 1], off: [0, 0] },
        { name: 'Line y = x/2 + 1', d: [2, 1], off: [0, 1] },
        { name: 'Half-plane y ≥ 0' },
        { name: 'Both axes' }
      ];
      var k = 0, u = [2, 1], v = [-1, -0.5], cc = -1.5;
      function snap(p) {
        var S = sets[k];
        if (S.d) { var q = V.sub(p, S.off); return V.add(S.off, V.proj(q, S.d)); }
        if (k === 2) return [p[0], Math.max(0, p[1])];
        return Math.abs(p[0]) < Math.abs(p[1]) ? [0, p[1]] : [p[0], 0];
      }
      function inS(p) {
        var S = sets[k], e = 1e-6;
        if (S.d) { var q = V.sub(p, S.off); return Math.abs(V.cross(q, S.d)) < 1e-6 * V.nrm(S.d) + e; }
        if (k === 2) return p[1] >= -e;
        return Math.abs(p[0]) < e || Math.abs(p[1]) < e;
      }
      P.handles = [
        handle(function () { return u; }, function (p) { u = snap(clampR(p, 4)); }),
        handle(function () { return v; }, function (p) { v = snap(clampR(p, 4)); })
      ];
      ui.buttons(sets.map(function (s) { return s.name; }), function (i) {
        k = i;
        var pre = [[[2, 1], [-1, -0.5]], [[2, 2], [-2, 0]], [[1.5, 1], [-2.5, 0.5]], [[2, 0], [0, 1.5]]][i];
        u = pre[0]; v = pre[1]; P.redraw();
      }, 0);
      ui.slider('c', -2, 2, 0.05, cc, function (x) { cc = x; P.redraw(); });
      var out = ui.read();
      P.draw = function (c, C) {
        P.handles[0].color = C.c1; P.handles[1].color = C.c2;
        P.grid(1);
        var S = sets[k];
        if (S.d) P.line(S.d, alpha(C.c5, 0.45), 7, null, S.off);
        else if (k === 2) { var o = P.toS([0, 0]); c.fillStyle = alpha(C.c5, 0.12); c.fillRect(0, 0, P.w, o[1]); P.line([1, 0], alpha(C.c5, 0.45), 3); }
        else { P.line([1, 0], alpha(C.c5, 0.45), 7); P.line([0, 1], alpha(C.c5, 0.45), 7); }
        var s = V.add(u, v), m = V.mul(u, cc), z = inS([0, 0]), a = inS(s), b = inS(m);
        P.seg(u, s, C.muted, 1.2, [4, 4]); P.seg(v, s, C.muted, 1.2, [4, 4]);
        P.arrow([0, 0], u, C.c1, 2.4, 'u');
        P.arrow([0, 0], v, C.c2, 2.4, 'v');
        P.arrow([0, 0], s, a ? C.c3 : C.c4, 2.8, 'u+v');
        P.arrow([0, 0], m, b ? C.c3 : C.c4, 2.8, 'cu', [6, 4]);
        P.dot([0, 0], z ? C.c3 : C.c4, 5);
        var verdict = [true, false, false, false][k];
        var why = ['This line passes through the origin.' + '\n' + 'It is closed under addition and scaling.',
          'This line does not contain the zero vector.' + '\n' + 'So S is not a subspace.',
          'For c < 0, the vector cu leaves the half-plane.',
          'Take one vector on each axis.' + '\n' + 'Their sum lies on neither axis.'][k];
        out.innerHTML = '0 ∈ S      ' + ok(z) + '\nu+v ∈ S    ' + ok(a) + '\ncu ∈ S     ' + ok(b) +
          '\n\n<span class="k">Is S a subspace?</span> ' + (verdict ? '<span class="good">yes</span>' : '<span class="bad">no</span>') + '\n<span class="k">' + why + '</span>';
      };
    }
  };

  // ---------- Lecture 2: column picture + transformation
  W.colpic = {
    tag: 'Interactive', title: 'Ax as a combination of columns, and A as a map of the plane',
    hint: 'Drag the columns a₁ and a₂ to change A, and use the sliders to set x. The shaded parallelogram is where the unit square lands, and the dashed ellipse is where the unit circle lands. Press Make singular to line the columns up.',
    R: 5.2,
    init: function (P, ui) {
      var a1 = [1, -1], a2 = [2, 1], x = [1, 2];
      P.handles = [
        handle(function () { return a1; }, function (p) { a1 = clampR(snapGrid(p, true), 5); }),
        handle(function () { return a2; }, function (p) {
          a2 = clampR(snapGrid(p, true), 5);
          if (Math.abs(V.cross(V.unit(a1), V.unit(a2))) < 0.05 && V.nrm(a1) > 0.1) a2 = V.proj(a2, a1);
        })
      ];
      var sx1 = ui.slider('x₁', -2, 3, 0.05, x[0], function (v) { x[0] = v; P.redraw(); });
      var sx2 = ui.slider('x₂', -2, 3, 0.05, x[1], function (v) { x[1] = v; P.redraw(); });
      var out = ui.read();
      ui.buttons(['Slide example', 'Make singular', 'Rotation', 'Shear'], function (i) {
        var pre = [[[1, -1], [2, 1]], [[1, -1], [-1.5, 1.5]], [[0.7071, 0.7071], [-0.7071, 0.7071]], [[1, 0], [1.5, 1]]][i];
        a1 = pre[0].slice(); a2 = pre[1].slice();
        if (i === 0) { x = [1, 2]; sx1.set(1); sx2.set(2); }
        P.redraw();
      });
      P.draw = function (c, C) {
        P.handles[0].color = C.c1; P.handles[1].color = C.c2;
        var A = [[a1[0], a2[0]], [a1[1], a2[1]]], d = V.det(A);
        var rank = Math.abs(d) > 1e-6 ? 2 : (V.nrm(a1) + V.nrm(a2) > 1e-6 ? 1 : 0);
        P.grid(1);
        if (rank === 2) for (var k = -10; k <= 10; k++) { P.line(a2, alpha(C.c1, 0.14), 1, null, V.mul(a1, k)); P.line(a1, alpha(C.c2, 0.14), 1, null, V.mul(a2, k)); }
        P.poly([[0, 0], a1, V.add(a1, a2), a2], C.fill, alpha(C.c1, 0.4));
        P.circleMap(A, C.muted, 1.4, [5, 4]);
        if (rank === 1) {
          var col = V.nrm(a1) > 1e-6 ? a1 : a2;
          P.line(col, alpha(C.c2, 0.4), 7);
          var nv = V.nrm(a1) > 1e-6 ? [-V.dot(a2, a1) / V.dot(a1, a1), 1] : [1, 0];
          P.line(nv, C.c5, 2, [8, 5]);
          P.label(V.mul(V.unit(nv), 3.6), 'N(A)', C.c5);
          P.label(V.mul(V.unit(col), -3.6), 'R(A)', C.c2);
        }
        var t1 = V.mul(a1, x[0]), b = V.add(t1, V.mul(a2, x[1]));
        P.arrow([0, 0], a1, C.c1, 2.4, 'a⁽¹⁾');
        P.arrow([0, 0], a2, C.c2, 2.4, 'a⁽²⁾');
        P.seg([0, 0], t1, alpha(C.c1, 0.75), 2, [5, 4]);
        P.seg(t1, b, alpha(C.c2, 0.75), 2, [5, 4]);
        P.arrow([0, 0], b, C.c4, 3, 'Ax');
        out.innerHTML = '<span class="k">A =</span>\n' + mat(A) + '\n<span class="k">x</span>  = ' + vec(x) + '\n<span class="k">Ax</span> = ' + vec(b) +
          '\n\n<span class="k">det A</span>  = ' + f2(d) + '\n<span class="k">rank</span>   = ' + rank + '\n<span class="k">nullity</span>= ' + (2 - rank) +
          '\n<span class="k">rank + nullity = 2</span> ' + ok(true);
      };
    }
  };

  // ---------- Lecture 1.2: a linear map takes a vector in and gives a vector out
  W.linmap = {
    tag: 'Interactive', title: 'A linear map: a vector in, a vector out',
    hint: 'Drag x in the input plane and watch T(x) in the output plane. Drag the tips of T(e₁) and T(e₂) on the right, or pick a preset, to change the map. The shaded square on the left lands on the shaded parallelogram on the right. Press Unit balls to see the unit balls of the 1-, 2-, 4- and ∞-norms (solid) and their images (dashed).',
    custom: true,
    init: function (box, ui) {
      box.querySelector('.viz-body').classList.add('lm');
      var holder = box.querySelector('.viz-canvas');
      holder.classList.add('lm');
      holder.innerHTML = '<div class="lm-pane lm-in"><canvas role="img" aria-label="Input plane with the vector x"></canvas></div>' +
        '<div class="lm-arrow">T<br>⟶</div>' +
        '<div class="lm-pane lm-out"><canvas role="img" aria-label="Output plane with the vector T(x)"></canvas></div>';
      var cvs = holder.querySelectorAll('canvas');
      var PL = new Plane(cvs[0], 3.6), PR = new Plane(cvs[1], 3.6);
      var x = [2, 1], a1 = [1, 1], a2 = [-1, 1];
      var presets = [[[2, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 1], [-1, 0]], [[1, 0], [0, -1]], [[1, 0], [0, 0]], [[1, 1], [-1, 1]]];
      PL.handles = [handle(function () { return x; }, function (p) { x = clampR(snapGrid(p, true), 3); PR.redraw(); })];
      PR.handles = [
        handle(function () { return a1; }, function (p) { a1 = clampR(snapGrid(p, true), 3); }),
        handle(function () { return a2; }, function (p) { a2 = clampR(snapGrid(p, true), 3); })
      ];
      ui.buttons(['Scaling', 'Shear', 'Rotation', 'Reflection', 'Projection', 'Reset'], function (i) {
        a1 = presets[i][0].slice(); a2 = presets[i][1].slice();
        if (i === 5) x = [2, 1];
        PL.redraw(); PR.redraw();
      });
      var shapes = 0;   // 0: unit square, 1: unit balls of the 1-, 2-, 4- and ∞-norms
      ui.buttons(['Unit square', 'Unit balls'], function (i) { shapes = i; PL.redraw(); PR.redraw(); }, 0);
      var balls = [[1, 'c5', '‖x‖₁ = 1'], [2, 'c1', '‖x‖₂ = 1'], [4, 'c3', '‖x‖₄ = 1'], [Infinity, 'c4', '‖x‖∞ = 1']];
      function sphere(p) {   // point on the unit sphere of the p-norm in direction t (t in [0,1])
        return function (t) {
          var a = 2 * Math.PI * t, u = [Math.cos(a), Math.sin(a)];
          var n = p === Infinity ? Math.max(Math.abs(u[0]), Math.abs(u[1])) : Math.pow(Math.pow(Math.abs(u[0]), p) + Math.pow(Math.abs(u[1]), p), 1 / p);
          return [u[0] / n, u[1] / n];
        };
      }
      var leg = ui.legend(balls.map(function (b) { return [css('--viz-' + b[1].slice(1)), b[2]]; }));
      leg.style.display = 'none';
      var out = ui.read();
      function title(P, t) {
        var c = P.ctx; c.save(); c.font = '600 14px "Noto Sans", Arial, sans-serif'; c.fillStyle = P.C.muted;
        c.fillText(t, 10, 20); c.restore();
      }
      PL.draw = function (c, C) {
        PL.handles[0].color = C.c4;
        PL.grid(1);
        leg.style.display = shapes ? '' : 'none';
        if (shapes) balls.forEach(function (b) { PL.curve(sphere(b[0]), C[b[1]], 2, null, 240); });
        else PL.poly([[0, 0], [1, 0], [1, 1], [0, 1]], alpha(C.muted, 0.14), C.muted, [5, 4]);
        PL.arrow([0, 0], [1, 0], C.c1, 2, 'e₁');
        PL.arrow([0, 0], [0, 1], C.c2, 2, 'e₂');
        PL.arrow([0, 0], x, C.c4, 3, 'x');
        title(PL, 'input');
      };
      PR.draw = function (c, C) {
        PR.handles[0].color = C.c1; PR.handles[1].color = C.c2;
        var A = [[a1[0], a2[0]], [a1[1], a2[1]]], d = V.det(A), Tx = V.mv(A, x);
        PR.grid(1);
        for (var k = -6; k <= 6; k++) {      // images of the grid lines: still straight, parallel and evenly spaced
          if (V.nrm(a2) > 1e-6) PR.line(a2, alpha(C.c1, 0.18), 1, null, V.mul(a1, k));
          if (V.nrm(a1) > 1e-6) PR.line(a1, alpha(C.c2, 0.18), 1, null, V.mul(a2, k));
        }
        if (shapes) balls.forEach(function (b) { var f = sphere(b[0]); PR.curve(function (t) { return V.mv(A, f(t)); }, C[b[1]], 2, [6, 4], 240); });
        else PR.poly([[0, 0], a1, V.add(a1, a2), a2], alpha(C.c1, 0.16), alpha(C.c1, 0.6));
        PR.arrow([0, 0], a1, C.c1, 2, 'T(e₁)');
        PR.arrow([0, 0], a2, C.c2, 2, 'T(e₂)');
        PR.seg([0, 0], V.mul(a1, x[0]), alpha(C.c1, 0.8), 1.6, [5, 4]);
        PR.seg(V.mul(a1, x[0]), Tx, alpha(C.c2, 0.8), 1.6, [5, 4]);
        PR.arrow([0, 0], Tx, C.c5, 3, 'T(x)');
        title(PR, 'output');
        var orient = Math.abs(d) < 1e-9 ? 'flattened' : (d > 0 ? 'kept' : 'reversed');
        out.innerHTML = '<span class="k">x</span>    = ' + vec(x) + '\n<span class="k">T(x)</span> = x₁T(e₁) + x₂T(e₂)\n     = ' + vec(Tx) +
          '\n\n<span class="k">A = [T(e₁) T(e₂)]</span>\n' + mat(A) +
          '\n\n<span class="k">area of square</span> = 1\n<span class="k">area of image</span>  = ' + Math.abs(d).toFixed(2) +
          '\n<span class="k">orientation</span>    ' + orient;
      };
      PL.redraw(); PR.redraw();
    }
  };

  // ---------- Lecture 3: p-norm unit balls
  W.norms = {
    tag: 'Interactive', title: 'Unit balls and unit spheres of the p-norms',
    hint: 'Drag x and move the p slider. The shaded region is the unit ball ‖y‖ₚ ≤ 1, and the solid curve around it is its boundary, the unit sphere ‖y‖ₚ = 1. The dashed curve is the sphere of radius ‖x‖ₚ that passes through x.',
    R: 2.6,
    init: function (P, ui) {
      var x = [1.2, 0.7], p = 2;
      var pn = function (v, q) { if (q === Infinity) return Math.max(Math.abs(v[0]), Math.abs(v[1])); return Math.pow(Math.pow(Math.abs(v[0]), q) + Math.pow(Math.abs(v[1]), q), 1 / q); };
      P.handles = [handle(function () { return x; }, function (q) { x = clampR(q, 2.4); })];
      ui.slider('p', 1, 10, 0.05, p, function (v) { p = v >= 10 ? Infinity : v; P.redraw(); }, function (v) { return v >= 10 ? '∞' : v.toFixed(2); });
      ui.legend([[css('--viz-3'), 'sphere, p = 1'], [css('--viz-1'), 'sphere, p = 2'], [css('--viz-5'), 'sphere, p = ∞'], [css('--viz-2'), 'current p: ball (shaded) and sphere']]);
      var out = ui.read();
      function ball(q, r, col, w, dash) {
        P.curve(function (t) { t *= 2 * Math.PI; var d = [Math.cos(t), Math.sin(t)]; return V.mul(d, r / pn(d, q)); }, col, w, dash, 360);
      }
      P.draw = function (c, C) {
        P.handles[0].color = C.c4;
        P.grid(0.5);
        var pts = []; for (var i = 0; i < 360; i++) { var tt = i / 360 * 2 * Math.PI, dd = [Math.cos(tt), Math.sin(tt)]; pts.push(V.mul(dd, 1 / pn(dd, p))); }
        P.poly(pts, alpha(C.c2, 0.16));
        ball(1, 1, alpha(C.c3, 0.55), 1.4); ball(2, 1, alpha(C.c1, 0.55), 1.4); ball(Infinity, 1, alpha(C.c5, 0.55), 1.4);
        ball(p, 1, C.c2, 3);
        ball(p, pn(x, p), C.c2, 1.5, [6, 4]);
        P.arrow([0, 0], x, C.c4, 2.6, 'x');
        out.innerHTML = '<span class="k">‖x‖₁</span> = ' + f3(pn(x, 1)) + '\n<span class="k">‖x‖₂</span> = ' + f3(pn(x, 2)) + '\n<span class="k">‖x‖∞</span> = ' + f3(pn(x, Infinity)) +
          '\n<span class="k">‖x‖ₚ</span> = ' + f3(pn(x, p)) + 
          '\n\n<span class="k">Only p = 2 comes from an inner product.</span>';
      };
    }
  };

  // ---------- Lecture 1.3: induced 1-, 2- and ∞-norms as the largest stretch of a unit ball (after Trefethen & Bau, Fig. 3.1)
  W.indnorm = {
    tag: 'Interactive', title: 'Induced matrix norms: how far A stretches a unit ball',
    hint: 'Pick a norm and a matrix. Drag x around the unit sphere on the left and watch Ax on the right. The solid curve on the right is the image of the unit sphere; the dashed curve is the sphere of radius ‖A‖, which the image just touches. Press Jump to max to see the vector that A stretches most.',
    custom: true,
    init: function (box, ui) {
      box.querySelector('.viz-body').classList.add('lm');
      var holder = box.querySelector('.viz-canvas');
      holder.classList.add('lm');
      holder.innerHTML = '<div class="lm-pane"><canvas role="img" aria-label="Unit sphere of the chosen norm with the unit vector x"></canvas></div>' +
        '<div class="lm-arrow">A<br>⟶</div>' +
        '<div class="lm-pane"><canvas role="img" aria-label="Image of the unit sphere under A with the vector Ax"></canvas></div>';
      var cvs = holder.querySelectorAll('canvas');
      var PL = new Plane(cvs[0], 1.6), PR = new Plane(cvs[1], 4.6);
      var mats = [[[2, 2], [-1, 1]], [[1, 2], [0, 2]], [[2, 0], [0, 1]]], A = mats[0];
      var ps = [1, 2, Infinity], pnames = ['1', '2', '∞'], k = 1, th = 1.2, N = 720;
      function pn(v, q) { if (q === Infinity) return Math.max(Math.abs(v[0]), Math.abs(v[1])); return Math.pow(Math.pow(Math.abs(v[0]), q) + Math.pow(Math.abs(v[1]), q), 1 / q); }
      function onSphere(t, q) { var d = [Math.cos(t), Math.sin(t)]; return V.mul(d, 1 / pn(d, q)); }
      function best() {   // the unit vector stretched most, by sampling the sphere (vertices of the 1- and ∞-balls are on the grid)
        var q = ps[k], bt = 0, bv = -1;
        for (var i = 0; i < N; i++) { var t = 2 * Math.PI * i / N, v = pn(V.mv(A, onSphere(t, q)), q); if (v > bv + 1e-12) { bv = v; bt = t; } }
        return { t: bt, n: bv };
      }
      function redraw() { PL.redraw(); PR.redraw(); }
      PL.handles = [handle(function () { return onSphere(th, ps[k]); }, function (p) { th = Math.atan2(p[1], p[0]); PR.redraw(); })];
      PR.handles = [];
      ui.buttons(['1-norm', '2-norm', '∞-norm'], function (i) { k = i; redraw(); }, 1);
      ui.buttons(['A = [2 2; −1 1]', 'A = [1 2; 0 2]', 'D = diag(2, 1)'], function (i) { A = mats[i]; redraw(); }, 0);
      ui.buttons(['Jump to max'], function () { th = best().t; redraw(); });
      var out = ui.read();
      function title(P, t) {
        var c = P.ctx; c.save(); c.font = '600 14px "Noto Sans", Arial, sans-serif'; c.fillStyle = P.C.muted;
        c.fillText(t, 10, 20); c.restore();
      }
      PL.draw = function (c, C) {
        var q = ps[k], b = best();
        PL.handles[0].color = C.c1;
        PL.grid(0.5);
        var pts = []; for (var i = 0; i < 360; i++) pts.push(onSphere(2 * Math.PI * i / 360, q));
        PL.poly(pts, alpha(C.c1, 0.12), C.c1);
        PL.seg([0, 0], onSphere(b.t, q), alpha(C.c4, 0.8), 1.6, [5, 4]);
        PL.arrow([0, 0], onSphere(th, q), C.c1, 2.6, 'x');
        title(PL, 'unit sphere ‖x‖' + pnames[k] + ' = 1');
      };
      PR.draw = function (c, C) {
        var q = ps[k], b = best(), x = onSphere(th, q), Ax = V.mv(A, x);
        PR.grid(1);
        PR.curve(function (t) { return V.mul(onSphere(2 * Math.PI * t, q), b.n); }, alpha(C.c4, 0.7), 1.5, [6, 4], 360);
        PR.curve(function (t) { return V.mv(A, onSphere(2 * Math.PI * t, q)); }, C.c2, 2.2, null, 360);
        PR.seg([0, 0], V.mv(A, onSphere(b.t, q)), alpha(C.c4, 0.8), 1.6, [5, 4]);
        PR.arrow([0, 0], Ax, C.c2, 2.8, 'Ax');
        title(PR, 'image under A');
        var col = Math.max(Math.abs(A[0][0]) + Math.abs(A[1][0]), Math.abs(A[0][1]) + Math.abs(A[1][1]));
        var row = Math.max(Math.abs(A[0][0]) + Math.abs(A[0][1]), Math.abs(A[1][0]) + Math.abs(A[1][1]));
        out.innerHTML = '<span class="k">A</span>\n' + mat(A) + '\n\n<span class="k">‖x‖' + pnames[k] + '</span>  = 1\n<span class="k">‖Ax‖' + pnames[k] + '</span> = ' + f3(pn(Ax, q)) +
          '\n<span class="k">‖A‖' + pnames[k] + '</span>  = ' + f3(b.n) + '  (largest stretch)' +
          (k === 0 ? '\nmax column sum = ' + f3(col) : k === 2 ? '\nmax row sum    = ' + f3(row) : '');
      };
      redraw();
    }
  };

  // ---------- Lecture 3: induced 2-norm
  W.opnorm = {
    tag: 'Interactive', title: 'The 2-norm is the largest stretch',
    hint: 'Drag x around the unit circle and watch the length of Ax. Press Jump to max stretch to see the largest value, which is ‖A‖₂.',
    R: 3.4,
    init: function (P, ui) {
      var A = [[2, 2], [-1, 1]], th = 0.3, anim = null;
      var x = function () { return [Math.cos(th), Math.sin(th)]; };
      P.handles = [handle(x, function (p) { th = Math.atan2(p[1], p[0]); })];
      var sl = [];
      [['a₁₁', 0, 0], ['a₁₂', 0, 1], ['a₂₁', 1, 0], ['a₂₂', 1, 1]].forEach(function (s) {
        sl.push(ui.slider(s[0], -2, 2, 0.05, A[s[1]][s[2]], function (v) { A[s[1]][s[2]] = v; P.redraw(); }));
      });
      var out = ui.read();
      ui.buttons(['Jump to max stretch'], function () {
        var S = svd2(A), tgt = Math.atan2(S.v1[1], S.v1[0]);
        if (Math.cos(tgt - th) < 0) tgt += Math.PI;
        var t0 = th, d = Math.atan2(Math.sin(tgt - t0), Math.cos(tgt - t0)), k = 0;
        cancelAnimationFrame(anim);
        (function step() { k++; th = t0 + d * Math.min(1, k / 30) ; P.redraw(); if (k < 30) anim = requestAnimationFrame(step); })();
      });
      P.draw = function (c, C) {
        P.handles[0].color = C.c1;
        P.grid(1);
        var S = svd2(A), Ax = V.mv(A, x()), fro = Math.hypot(A[0][0], A[0][1], A[1][0], A[1][1]);
        P.curve(function (t) { t *= 2 * Math.PI; return [Math.cos(t), Math.sin(t)]; }, alpha(C.c1, 0.6), 1.6);
        P.circleMap(A, C.c2, 2.2, null, alpha(C.c2, 0.08));
        P.seg(V.mul(S.u1, -S.s[0]), V.mul(S.u1, S.s[0]), alpha(C.c2, 0.45), 1.2, [4, 4]);
        P.seg(V.mul(S.u2, -S.s[1]), V.mul(S.u2, S.s[1]), alpha(C.c2, 0.45), 1.2, [4, 4]);
        P.arrow([0, 0], x(), C.c1, 2.6, 'x');
        P.arrow([0, 0], Ax, C.c4, 2.8, 'Ax');
        out.innerHTML = '<span class="k">‖x‖₂</span>  = 1\n<span class="k">‖Ax‖₂</span> = ' + f3(V.nrm(Ax)) +
          '\n\n<span class="k">‖A‖₂ = σ₁</span> = ' + f3(S.s[0]) + '\n<span class="k">σ₂ (min stretch)</span> = ' + f3(S.s[1]) +
          '\n<span class="k">‖A‖F</span>  = ' + f3(fro) + '\n<span class="k">√(σ₁²+σ₂²)</span> = ' + f3(Math.hypot(S.s[0], S.s[1])) +
          '\n‖A‖₂ ≤ ‖A‖F ' + ok(S.s[0] <= fro + 1e-9);
      };
    }
  };

  // ---------- Lecture 4: projection onto a line
  W.projection = {
    tag: 'Interactive', title: 'The projection is the closest point',
    hint: 'Drag a to turn the line, drag b to move the target, and slide q along the line. The leftover b − p always meets the line at a right angle, and every other q is farther from b.',
    R: 4.2,
    init: function (P, ui) {
      var a = [3, 1], b = [1, 3], t = 0.2;
      P.handles = [
        handle(function () { return a; }, function (p) { if (V.nrm(p) > 0.3) a = clampR(p, 4); }),
        handle(function () { return b; }, function (p) { b = clampR(p, 4); }),
        handle(function () { return V.mul(a, t); }, function (p) { t = V.dot(p, a) / V.dot(a, a); })
      ];
      var out = ui.read();
      ui.legend([[css('--viz-1'), 'subspace V'], [css('--viz-3'), 'projection p'], [css('--viz-4'), 'residual b − p'], [css('--muted'), 'some other q ∈ V']]);
      P.draw = function (c, C) {
        P.handles[0].color = C.c1; P.handles[1].color = C.ink; P.handles[2].color = C.muted;
        P.grid(1);
        var p = V.proj(b, a), r = V.sub(b, p), q = V.mul(a, t);
        P.line(a, alpha(C.c1, 0.4), 5);
        P.seg(b, q, C.muted, 1.6, [3, 4]);
        P.dot(q, C.muted, 4); P.label(q, 'q', C.muted, [8, 16]);
        P.arrow([0, 0], a, C.c1, 2.4, 'a');
        P.arrow([0, 0], b, C.ink, 2.4, 'b');
        P.arrow([0, 0], p, C.c3, 3, 'p');
        P.arrow(p, b, C.c4, 2.2, null, [6, 4]);
        if (V.nrm(r) > 0.15 && V.nrm(p) > 0.15) P.rightAngle(p, V.mul(p, -1), r, C.c4);
        var aa = V.dot(a, a), Pi = [[a[0] * a[0] / aa, a[0] * a[1] / aa], [a[1] * a[0] / aa, a[1] * a[1] / aa]];
        out.innerHTML = '<span class="k">p</span> = ' + vec(p) + '\n<span class="k">‖b − p‖</span> = ' + f3(V.nrm(r)) + '\n<span class="k">‖b − q‖</span> = ' + f3(V.nrm(V.sub(b, q))) +
          '\n‖b − p‖ ≤ ‖b − q‖ ' + ok(V.nrm(r) <= V.nrm(V.sub(b, q)) + 1e-9) +
          '\n<span class="k">(b − p)·a</span> = ' + f3(V.dot(r, a)) +
          '\n\n<span class="k">Π = aaᵀ/aᵀa =</span>\n' + mat(Pi) + '\n<span class="k">Π² = Π, Πᵀ = Π</span> ' + ok(true);
      };
    }
  };

  // ---------- Lecture 4: least-squares data fit
  W.lsq = {
    tag: 'Interactive', title: 'Least-squares fitting',
    hint: 'Drag the data points and pick a model. The curve is the least-squares fit, and the red bars are the residuals. The fit makes the sum of their squares as small as possible.',
    R: 4.2, ratio: 'r43',
    init: function (P, ui) {
      var pts = [[-3, -1.6], [-2, -0.4], [-1, -0.9], [0, 0.6], [1, 0.3], [2, 1.7], [3, 1.4]], deg = 1;
      P.handles = pts.map(function (pt, i) { return handle(function () { return pts[i]; }, function (p) { pts[i] = [pt[0], Math.max(-3, Math.min(3, p[1]))]; }); });
      ui.buttons(['Constant', 'Line', 'Quadratic', 'Cubic'], function (i) { deg = i; P.redraw(); }, 1);
      var out = ui.read();
      P.draw = function (c, C) {
        P.handles.forEach(function (h) { h.color = C.c1; });
        P.grid(1);
        var n = deg + 1, AtA = [], Aty = [];
        for (var i = 0; i < n; i++) { AtA.push(new Array(n).fill(0)); Aty.push(0); }
        pts.forEach(function (pt) { for (var i = 0; i < n; i++) { Aty[i] += Math.pow(pt[0], i) * pt[1]; for (var j = 0; j < n; j++) AtA[i][j] += Math.pow(pt[0], i + j); } });
        var cf = solve(AtA, Aty) || new Array(n).fill(0);
        var f = function (t) { var s = 0; for (var i = 0; i < n; i++) s += cf[i] * Math.pow(t, i); return s; };
        var sse = 0;
        pts.forEach(function (pt) { var yh = f(pt[0]); sse += (pt[1] - yh) * (pt[1] - yh); P.seg(pt, [pt[0], yh], C.c4, 2.2); });
        P.curve(function (u) { var t = -4 * (P.w / P.h) + u * 8 * (P.w / P.h); return [t, f(t)]; }, C.c3, 2.6, null, 240);
        var names = ['c₀', 'c₁', 'c₂', 'c₃'];
        out.innerHTML = '<span class="k">model</span>  y = ' + ['c₀', 'c₀ + c₁t', 'c₀ + c₁t + c₂t²', 'c₀ + … + c₃t³'][deg] +
          '\n<span class="k">A</span> is ' + pts.length + '×' + n + ', rank ' + n + '\n\n' + cf.map(function (v, i) { return '<span class="k">' + names[i] + '</span> = ' + f3(v); }).join('\n') +
          '\n\n<span class="k">‖y − Ac‖²</span> = ' + f3(sse);
      };
    }
  };

  // ---------- Unit 0: spring calibration data in plot coordinates (load 0–4 N, extension 0–9 mm)
  var SPRING = { x: [0, 1, 2, 3, 4], y: [0.5, 1.5, 4.5, 5.5, 8.0] };
  function lineLS(xs, ys) {
    var n = xs.length, mx = 0, my = 0, sxx = 0, sxy = 0;
    xs.forEach(function (v, i) { mx += v / n; my += ys[i] / n; });
    xs.forEach(function (v, i) { sxx += (v - mx) * (v - mx); sxy += (v - mx) * (ys[i] - my); });
    var b1 = sxy / sxx; return [my - b1 * mx, b1];
  }
  function dataAxes(P, C, T, xmax, ymax, xl, yl) {
    P.seg(T([0, 0]), T([xmax, 0]), C.axis, 1.4); P.seg(T([0, 0]), T([0, ymax]), C.axis, 1.4);
    for (var i = 1; i <= xmax; i++) P.label(T([i, 0]), String(i), C.muted, [-4, 18]);
    for (var j = 2; j <= ymax; j += 2) P.label(T([0, j]), String(j), C.muted, [-8, 5], 'right');
    P.label(T([xmax, 0]), xl, C.muted, [-6, -8], 'right'); P.label(T([0, ymax]), yl, C.muted, [8, 4]);
  }

  W.linefit = {
    tag: 'Interactive', title: 'Vary the parameters and check',
    hint: 'Move β₀ and β₁. The red bars are the residuals of the five spring readings, and S is the sum of their squares. Find the smallest S you can, then compare with the least-squares values.',
    R: 4.2, ratio: 'r43',
    init: function (P, ui) {
      var b0 = 1.0, b1 = 1.5, T = function (p) { return [(p[0] - 2) * 1.25, (p[1] - 4.3) * 0.85]; };
      ui.slider('β₀', -2, 3, 0.05, b0, function (v) { b0 = v; P.redraw(); });
      ui.slider('β₁', 0, 3, 0.05, b1, function (v) { b1 = v; P.redraw(); });
      var out = ui.read(), best = lineLS(SPRING.x, SPRING.y);
      P.draw = function (c, C) {
        dataAxes(P, C, T, 4, 8, 'load (N)', 'mm');
        var S = 0;
        SPRING.x.forEach(function (x, i) { var yh = b0 + b1 * x, r = SPRING.y[i] - yh; S += r * r; P.seg(T([x, SPRING.y[i]]), T([x, yh]), C.c4, 2.2); });
        P.seg(T([-0.4, b0 - 0.4 * b1]), T([4.4, b0 + 4.4 * b1]), C.c3, 2.6);
        SPRING.x.forEach(function (x, i) { P.dot(T([x, SPRING.y[i]]), C.c1, 5); });
        var Smin = 0; SPRING.x.forEach(function (x, i) { var r = SPRING.y[i] - best[0] - best[1] * x; Smin += r * r; });
        out.innerHTML = '<span class="k">your line</span>  y = ' + f2(b0).trim() + ' + ' + f2(b1).trim() + 'x\n<span class="k">S(β₀, β₁)</span> = ' + f3(S) +
          '\n\n<span class="k">least squares</span>  β̂₀ = ' + f2(best[0]).trim() + ', β̂₁ = ' + f2(best[1]).trim() + '\n<span class="k">S minimum</span> = ' + f3(Smin);
      };
    }
  };

  W.noisefit = {
    tag: 'Interactive', title: 'Sensitivity to noise',
    hint: 'The dashed line is the response of the spring, y = 0.2 + 1.9x, and σ is the size of the measurement error. Press Repeat the test and compare how much the regression line and the degree-4 interpolant change.',
    R: 4.2, ratio: 'r43',
    init: function (P, ui) {
      var sig = 0.3, z = [], T = function (p) { return [(p[0] - 2.7) * 1.0, (p[1] - 5.2) * 0.62]; };
      var gauss = function () { var u = 1 - Math.random(), v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
      var draw = function () { z = SPRING.x.map(gauss); P.redraw(); };
      ui.slider('σ (mm)', 0, 1.5, 0.05, sig, function (v) { sig = v; P.redraw(); });
      ui.buttons(['Repeat the test'], draw);
      ui.legend([[colors().c3, 'regression line'], [colors().c2, 'degree-4 interpolant']]);
      var out = ui.read();
      z = SPRING.x.map(gauss);
      P.draw = function (c, C) {
        dataAxes(P, C, T, 6, 12, 'load (N)', 'mm');
        var ys = SPRING.x.map(function (x, i) { return 0.2 + 1.9 * x + sig * z[i]; });
        var A = SPRING.x.map(function (x) { return [1, x, x * x, x * x * x, x * x * x * x]; });
        var a = solve(A, ys) || [0, 0, 0, 0, 0], q = function (t) { return a[0] + t * (a[1] + t * (a[2] + t * (a[3] + t * a[4]))); };
        var b = lineLS(SPRING.x, ys), X0 = -0.3, X1 = 6.2;
        P.seg(T([X0, 0.2 + 1.9 * X0]), T([X1, 0.2 + 1.9 * X1]), C.muted, 1.5, [6, 5]);
        P.curve(function (u) { var t = X0 + u * (X1 - X0); return T([t, q(t)]); }, C.c2, 2.2, null, 240);
        P.seg(T([X0, b[0] + b[1] * X0]), T([X1, b[0] + b[1] * X1]), C.c3, 2.6);
        ys.forEach(function (y, i) { P.dot(T([SPRING.x[i], y]), C.ink, 5); });
        out.innerHTML = '<span class="k">regression</span>  β̂₀ = ' + f2(b[0]).trim() + ', β̂₁ = ' + f2(b[1]).trim() +
          '\n<span class="k">prediction at 6 N</span>\n  spring      ' + f2(11.6) + '\n  regression  ' + f2(b[0] + 6 * b[1]) + '\n  interpolant ' + f2(q(6));
      };
    }
  };

  // Training and test sets of the seven spring readings of Lecture 0.1: choose the split and the model, compare the fits.
  W.trainlab = {
    tag: 'Interactive', title: 'Choose the training set and the model',
    hint: 'Click a reading, or its button, to move it between the training set and the test set. The solid curve is the model fitted to the training readings only, and the dashed curve is the previous model. Best five selects the five training readings that give the selected model the lowest test error.',
    R: 4.2, ratio: 'r43',
    init: function (P, ui) {
      var X = SPRING.x.concat([5, 6]), Y = SPRING.y.concat([9.8, 11.5]);
      var train = X.map(function (x) { return x <= 4; }), mode = 1, prev = null, cur = null, shown = false;
      var M = [['y = kx', [1]], ['Line', [0, 1]], ['Quadratic', [0, 1, 2]], ['Cubic', [0, 1, 2, 3]], ['Degree 4', [0, 1, 2, 3, 4]]];
      var T = function (p) { return [(p[0] - 2.9) * 1.5, (p[1] - 6.2) * 0.58]; };
      var pick = function (t) { return X.map(function (x, i) { return i; }).filter(function (i) { return train[i] === t; }); };
      var val = function (f, x) { return f.pw.reduce(function (s, q, j) { return s + f.a[j] * Math.pow(x, q); }, 0); };
      var fit = function (m) { // least squares on the training readings; null if they do not determine the model
        var pw = M[m][1], S = pick(true);
        if (S.length < pw.length) return null;
        var A = pw.map(function (p) { return pw.map(function (q) { return S.reduce(function (s, i) { return s + Math.pow(X[i], p + q); }, 0); }); });
        var b = pw.map(function (p) { return S.reduce(function (s, i) { return s + Math.pow(X[i], p) * Y[i]; }, 0); });
        var a = solve(A, b); return a && { a: a, pw: pw };
      };
      var rmse = function (f, S) { return Math.sqrt(S.reduce(function (s, i) { var r = Y[i] - val(f, X[i]); return s + r * r; }, 0) / S.length); };
      var num = function (v) { return f2(Math.abs(v)).trim(); };
      var sgn = function (v) { return (v <= -0.005 ? '−' : '') + num(v); };
      var eq = function (f) {
        return 'ŷ = ' + f.a.map(function (v, j) {
          var s = num(v) + ['', 'x', 'x²', 'x³', 'x⁴'][f.pw[j]];
          return j ? (v <= -0.005 ? ' − ' : ' + ') + s : (v <= -0.005 ? '−' : '') + s;
        }).join('');
      };
      var change = function (f) { if (cur) prev = cur; shown = false; f(); cur = fit(mode); marks(); P.redraw(); };
      var flip = function (i) { change(function () { train[i] = !train[i]; }); };
      // one toggle per reading: dark = training, light = test
      var row = document.createElement('div'), tog = [];
      row.className = 'viz-btns'; row.style.alignItems = 'center';
      row.innerHTML = '<b style="font-size:14px">Training readings</b>';
      X.forEach(function (x, i) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = x + ' N';
        b.addEventListener('click', function () { flip(i); }); row.appendChild(b); tog.push(b);
      });
      var marks = function () { tog.forEach(function (b, i) { b.classList.toggle('on', train[i]); b.setAttribute('aria-pressed', train[i]); }); };
      ui.p.appendChild(row); marks();
      var bestFive = function () { // all 21 choices of five training readings: the one with the lowest test RMSE for the selected model
        var keep = train, b = keep, e = Infinity;
        X.forEach(function (x, i) { X.forEach(function (z, j) {
          if (j <= i) return;
          train = X.map(function (w, q) { return q !== i && q !== j; });
          var f = fit(mode), r = f ? rmse(f, [i, j]) : Infinity;
          if (r < e) { e = r; b = train; }
        }); });
        train = keep; return b;
      };
      ui.buttons(['First five', 'Last five', 'Every second', 'Random five', 'Best five'], function (k) {
        if (k === 4) {
          var b = bestFive();
          if (b.some(function (t, i) { return t !== train[i]; })) change(function () { train = b; });
          shown = true; P.redraw(); return;
        }
        change(function () {
          var r = X.map(function (x, i) { return [Math.random(), i]; }).sort(function (a, b) { return a[0] - b[0]; }).slice(0, 5).map(function (q) { return q[1]; });
          train = X.map(function (x, i) { return k === 0 ? i < 5 : k === 1 ? i > 1 : k === 2 ? i % 2 === 0 : r.indexOf(i) >= 0; });
        });
      });
      ui.buttons(M.map(function (m) { return m[0]; }), function (k) { if (k !== mode) change(function () { mode = k; }); }, mode);
      ui.legend([[colors().c1, 'training'], [colors().c2, 'test'], [colors().c4, 'test error'], [colors().c3, 'model'], [colors().muted, 'previous model']]);
      var out = ui.read();
      out.style.lineHeight = '1.35'; out.style.padding = '7px 12px'; ui.p.style.gap = '8px';
      cur = fit(mode);
      // click a reading in the plot
      var hit = function (e) {
        var r = P.cv.getBoundingClientRect(), p = [(e.clientX - r.left) * P.w / (r.width || 1), (e.clientY - r.top) * P.h / (r.height || 1)], best = -1, bd = 20;
        X.forEach(function (x, i) { var s = P.toS(T([x, Y[i]])), d = Math.hypot(s[0] - p[0], s[1] - p[1]); if (d < bd) { bd = d; best = i; } });
        return best;
      };
      P.cv.addEventListener('click', function (e) { var i = hit(e); if (i >= 0) flip(i); });
      P.cv.addEventListener('pointermove', function (e) { P.cv.style.cursor = hit(e) >= 0 ? 'pointer' : 'default'; });
      P.draw = function (c, C) {
        var tr = pick(true), te = pick(false), X0 = -0.2, X1 = 6.4;
        var path = function (f, col, w, dash) { P.curve(function (u) { var t = X0 + u * (X1 - X0); return T([t, Math.max(-40, Math.min(90, val(f, t)))]); }, col, w, dash, 260); };
        dataAxes(P, C, T, 6, 12, 'load (N)', 'mm');
        if (prev) path(prev, C.muted, 1.8, [6, 5]);
        if (cur) {
          te.forEach(function (i) { P.seg(T([X[i], Y[i]]), T([X[i], Math.max(-40, Math.min(90, val(cur, X[i])))]), C.c4, 3); });
          path(cur, C.c3, 2.6);
        }
        tr.forEach(function (i) { P.dot(T([X[i], Y[i]]), C.c1, 6); });
        te.forEach(function (i) { var s = P.toS(T([X[i], Y[i]])); c.fillStyle = C.c2; c.fillRect(s[0] - 6, s[1] - 6, 12, 12); });
        var h = '<span class="k">model      </span>  ' + (cur ? eq(cur) + (mode < 2 ? '   (k = ' + num(1 / cur.a[cur.a.length - 1]) + ' N/mm)' : '') : 'not determined: ' + M[mode][1].length + ' or more training readings needed');
        h += '\n<span class="k">previous   </span>  ' + (prev ? eq(prev) : '–');
        h += '\n<span class="k">test errors</span>  ' + (!cur ? '–' : te.length ? te.map(function (i) { return sgn(Y[i] - val(cur, X[i])); }).join(', ') + ' mm' : 'no test readings, so the model cannot be judged');
        h += '\n<span class="k">RMSE (mm)   training      test</span>';
        M.forEach(function (m, k) {
          var f = fit(k), a = f ? num(rmse(f, tr)) : '–', b = f && te.length ? num(rmse(f, te)) : '–';
          var s = (k === mode ? '▸ ' : '  ') + (m[0] + '          ').slice(0, 10) + ('        ' + a).slice(-8) + ('          ' + b).slice(-10) + (shown && k === mode ? '  lowest of 21' : '');
          h += '\n' + (k === mode ? '<b>' + s + '</b>' : s);
        });
        out.innerHTML = h;
      };
    }
  };

  // Behaviour of a spring test with 41 loads for each choice; the settings match figs/make_figs.py of Lecture 0.1.
  W.linelab = {
    tag: 'Interactive', title: 'LINE lab: break one assumption at a time',
    hint: 'Top: the readings, the response of the spring (dashed) and the fitted line. Bottom: the residuals, in the order in which the readings were taken. The readout repeats the whole test 2000 times and compares the stated standard error with the actual spread of the slope.',
    R: 4.2,
    init: function (P, ui) {
      var X = [], i, mode = 0, y = [], Sxx = 0, info = [];
      for (i = 0; i <= 40; i++) { X.push(i / 10); Sxx += (i / 10 - 2) * (i / 10 - 2); }
      var gauss = function () { return Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()); };
      var truth = function (x) { return mode === 1 ? 0.2 + 3.5 * x - 0.4 * x * x : 0.2 + 1.9 * x; };
      var test = function () {
        var e = 0.5 * gauss();
        return X.map(function (x, k) {
          if (mode === 2) { if (k) e = 0.9 * e + 0.5 * Math.sqrt(0.19) * gauss(); }
          else if (mode === 3) e = -0.5 * (Math.log(1 - Math.random()) + 1);
          else if (mode === 4) e = (0.05 + 0.07 * x * x) * gauss();
          else e = 0.5 * gauss();
          return truth(x) + e;
        });
      };
      var fit = function (ys) {
        var b = lineLS(X, ys), sse = 0;
        X.forEach(function (x, k) { var r = ys[k] - b[0] - b[1] * x; sse += r * r; });
        return { b0: b[0], b1: b[1], se: Math.sqrt(sse / 39 / Sxx) };
      };
      var repeat = function () { // 2000 repeats of the test for the current choice
        var N = 2000, m = 0, q = 0, se = 0, hit = 0, d = 0;
        for (var k = 0; k < N; k++) {
          var f = fit(test()); m += f.b1 / N; q += f.b1 * f.b1 / N; se += f.se / N;
          if (Math.abs(f.b1 - 1.9) <= 2.0227 * f.se) hit++;
          d += (f.b0 + 2 * f.b1 - truth(2)) / N;
        }
        return { m: m, sd: Math.sqrt(Math.max(q - m * m, 0)), se: se, hit: 100 * hit / N, d: d };
      };
      var go = function () { if (!info[mode]) info[mode] = repeat(); y = test(); P.redraw(); };
      ui.buttons(['All met', 'L fails', 'I fails', 'N fails', 'E fails'], function (k) { mode = k; go(); }, 0);
      ui.buttons(['Repeat the test'], go);
      var out = ui.read();
      var up = function (x, v) { return [-3.45 + 1.8 * x, 0.55 + 0.34 * v]; };
      var lo = function (x, e) { return [-3.45 + 1.8 * x, -2.2 + 0.62 * Math.max(-2.5, Math.min(2.5, e))]; };
      P.draw = function (c, C) {
        var f = fit(y), t = info[mode], k;
        P.seg(up(0, 0), up(4.1, 0), C.axis, 1.4); P.seg(up(0, 0), up(0, 9.6), C.axis, 1.4);
        P.seg(lo(0, 0), lo(4.1, 0), C.axis, 1.4); P.seg(lo(0, -2.5), lo(0, 2.5), C.axis, 1.4);
        for (k = 1; k <= 4; k++) P.label(up(k, 0), String(k), C.muted, [-4, 17]);
        P.label(up(0, 9.6), 'extension (mm)', C.muted, [8, 6]); P.label(up(4.1, 0), 'load (N)', C.muted, [0, -8], 'right');
        P.label(lo(0, 2.5), 'residual (mm)', C.muted, [8, 2]);
        P.curve(function (u) { return up(4 * u, truth(4 * u)); }, C.muted, 1.5, [6, 5]);
        P.seg(up(0, f.b0), up(4, f.b0 + 4 * f.b1), C.c3, 2.6);
        X.forEach(function (x, j) {
          P.dot(up(x, y[j]), C.c1, 3.2); P.dot(lo(x, y[j] - f.b0 - f.b1 * x), C.c1, 3.2);
          if (j) P.seg(lo(X[j - 1], y[j - 1] - f.b0 - f.b1 * X[j - 1]), lo(x, y[j] - f.b0 - f.b1 * x), alpha(C.c1, 0.35), 1);
        });
        var L = mode !== 1, E = L && mode !== 2 && mode !== 4;
        out.innerHTML = '<span class="k">this test</span>\n  slope ' + f2(f.b1).trim() + ' mm/N, stated SE ' + f3(f.se) +
          '\n\n<span class="k">if the test is repeated 2000 times</span>\n  average slope        ' + f2(t.m).trim() + (L ? '  (spring 1.90)' : '  (spring has no single slope)') +
          '\n  line error at 2 N    ' + (t.d < -0.005 ? '−' : '') + f2(Math.abs(t.d)).trim() + ' mm' +
          '\n  stated SE            ' + f3(t.se) + '\n  actual spread        ' + f3(t.sd) +
          '\n  95 % interval holds  ' + (L ? t.hit.toFixed(0) + ' % of the time' : 'not defined') +
          '\n\n<span class="k">can be trusted</span>\n  estimates ' + ok(L) + '   standard errors ' + ok(E) + '   p-values ' + (mode === 3 ? 'nearly (n = 41)' : ok(E));
      };
      go();
    }
  };

  // ---------- Lecture 5: Gram–Schmidt step-through
  W.gramschmidt = {
    tag: 'Interactive', title: 'Gram–Schmidt, one step at a time',
    hint: 'Drag a₁ and a₂, then click through the steps. Each step removes a shadow or rescales a vector, and the numbers you compute fill the triangular matrix R in A = QR.',
    R: 3.4,
    init: function (P, ui) {
      var a1 = [2, 0.5], a2 = [1, 2], step = 4;
      P.handles = [
        handle(function () { return a1; }, function (p) { if (V.nrm(p) > 0.2) a1 = clampR(p, 3.2); }),
        handle(function () { return a2; }, function (p) { a2 = clampR(p, 3.2); })
      ];
      var labels = ['0 · start', '1 · q₁ = a₁/‖a₁‖', '2 · project a₂ on q₁', '3 · a₂′ = a₂ − (q₁ᵀa₂)q₁', '4 · q₂ = a₂′/‖a₂′‖'];
      var bt = ui.buttons(labels, function (i) { step = i; P.redraw(); }, 4);
      bt.el.style.flexDirection = 'column';
      var out = ui.read();
      P.draw = function (c, C) {
        P.handles[0].color = C.c1; P.handles[1].color = C.c2;
        P.grid(1);
        var v1 = V.unit(a1), r12 = V.dot(v1, a2), pr = V.mul(v1, r12), ap = V.sub(a2, pr), r22 = V.nrm(ap), v2 = r22 > 1e-9 ? V.mul(ap, 1 / r22) : [0, 0];
        P.curve(function (t) { t *= 2 * Math.PI; return [Math.cos(t), Math.sin(t)]; }, alpha(C.muted, 0.5), 1, [3, 4]);
        P.arrow([0, 0], a1, alpha(C.c1, step >= 1 ? 0.45 : 1), 2.2, 'a₁');
        P.arrow([0, 0], a2, alpha(C.c2, step >= 3 ? 0.45 : 1), 2.2, 'a₂');
        if (step >= 1) { P.line(v1, alpha(C.c1, 0.2), 4); P.arrow([0, 0], v1, C.c3, 3.2, 'q₁'); }
        if (step >= 2) { P.seg(a2, pr, C.muted, 1.4, [4, 4]); P.arrow([0, 0], pr, C.c5, 2.4, '(q₁ᵀa₂)q₁'); if (V.nrm(ap) > 0.1) P.rightAngle(pr, V.mul(v1, -1), ap, C.muted); }
        if (step >= 3) P.arrow([0, 0], ap, C.c4, 2.6, 'a₂′');
        if (step >= 4) P.arrow([0, 0], v2, C.c3, 3.2, 'q₂');
        var r11 = V.nrm(a1);
        out.innerHTML = '<span class="k">A = [a₁ a₂] =</span>\n' + mat([[a1[0], a2[0]], [a1[1], a2[1]]]) +
          (step >= 4 ? '\n<span class="k">Q = [q₁ q₂] =</span>\n' + mat([[v1[0], v2[0]], [v1[1], v2[1]]]) +
            '\n<span class="k">R =</span>\n' + mat([[r11, r12], [0, r22]]) + '\n<span class="k">q₁ᵀq₂</span> = ' + f3(V.dot(v1, v2)) :
            '\n<span class="k">r₁₁ = ‖a₁‖</span> = ' + f3(r11) + (step >= 2 ? '\n<span class="k">r₁₂ = q₁ᵀa₂</span> = ' + f3(r12) : '') + (step >= 3 ? '\n<span class="k">r₂₂ = ‖a₂′‖</span> = ' + f3(r22) : ''));
      };
    }
  };

  // ---------- Lecture 5: sum of projections needs orthogonality
  W.projsum = {
    tag: 'Interactive', title: 'Why the basis must be orthogonal',
    hint: 'Drag w₁, w₂, and x. The readout adds up the projections of x onto w₁ and w₂. Press Orthonormalize to make the basis perpendicular, and the sum becomes x.',
    R: 3.4,
    init: function (P, ui) {
      var w1 = [2, 0.3], w2 = [1.2, 1.6], x = [1.4, 2.1];
      P.handles = [
        handle(function () { return w1; }, function (p) { if (V.nrm(p) > 0.2) w1 = clampR(p, 3.2); }),
        handle(function () { return w2; }, function (p) { if (V.nrm(p) > 0.2) w2 = clampR(p, 3.2); }),
        handle(function () { return x; }, function (p) { x = clampR(p, 3.2); })
      ];
      ui.buttons(['Orthonormalize (Gram–Schmidt)', 'Skewed basis'], function (i) {
        if (i === 0) { var v1 = V.unit(w1), a = V.sub(w2, V.proj(w2, v1)); w1 = V.mul(v1, 1.6); w2 = V.mul(V.unit(a), 1.6); }
        else { w1 = [2, 0.3]; w2 = [1.2, 1.6]; }
        P.redraw();
      });
      var out = ui.read();
      P.draw = function (c, C) {
        P.handles[0].color = C.c1; P.handles[1].color = C.c2; P.handles[2].color = C.ink;
        P.grid(1);
        var p1 = V.proj(x, w1), p2 = V.proj(x, w2), s = V.add(p1, p2);
        P.line(w1, alpha(C.c1, 0.2), 3); P.line(w2, alpha(C.c2, 0.2), 3);
        P.seg(x, p1, C.muted, 1.2, [3, 4]); P.seg(x, p2, C.muted, 1.2, [3, 4]);
        P.arrow([0, 0], w1, C.c1, 2.2, 'w₁'); P.arrow([0, 0], w2, C.c2, 2.2, 'w₂');
        P.arrow([0, 0], p1, alpha(C.c1, 0.8), 2, null, [5, 4]); P.arrow([0, 0], p2, alpha(C.c2, 0.8), 2, null, [5, 4]);
        P.arrow([0, 0], x, C.ink, 2.8, 'x');
        P.arrow([0, 0], s, C.c4, 2.8, 'Σ proj');
        var cosang = V.dot(V.unit(w1), V.unit(w2));
        out.innerHTML = '<span class="k">cos∠(w₁,w₂)</span> = ' + f3(cosang) + '\n<span class="k">x</span>      = ' + vec(x) + '\n<span class="k">Σ proj</span> = ' + vec(s) +
          '\n<span class="k">‖x − Σ proj‖</span> = ' + f3(V.nrm(V.sub(x, s))) + '\n\nrecovers x? ' + ok(V.nrm(V.sub(x, s)) < 1e-6);
      };
    }
  };

  // ---------- Lecture 6: eigenvectors & power iteration
  W.eigen = {
    tag: 'Interactive', title: 'Where does A − λI collapse the plane?',
    hint: 'Move λ, or press λ = 1 or λ = 5. The dashed circle is the unit circle, and the solid curve is its image under A − λI for A = [2 1; 3 4]. When the image collapses to a segment, the purple line marks the input directions sent to 0 (the null space) and the orange segment is the image.',
    R: 5.6,
    init: function (P, ui) {
      var A = [[2, 1], [3, 4]], lam = 2.5, trail = [];
      var sl = ui.slider('λ', 0, 6, 0.01, lam, function (v) { lam = v; P.redraw(); });
      ui.buttons(['λ = 1', 'λ = 5', 'Reset'], function (i) {
        lam = i === 2 ? 2.5 : (i ? 5 : 1); sl.set(lam); P.redraw();
      });
      var out = ui.read();
      P.draw = function (c, C) {
        var B = [[A[0][0] - lam, A[0][1]], [A[1][0], A[1][1] - lam]], d = V.det(B), sing = Math.abs(d) < 0.03;
        P.grid(1);
        P.circleMap([[1, 0], [0, 1]], alpha(C.c1, 0.8), 1.4, [5, 4]);
        var txt = '<span class="k">A − λI</span> =\n' + mat(B) + '\n<span class="k">det(A − λI)</span> = λ² − 6λ + 5 = ' + f3(d);
        if (sing) {
          var r = Math.hypot(B[0][0], B[0][1]) >= Math.hypot(B[1][0], B[1][1]) ? B[0] : B[1];
          var nv = V.unit([-r[1], r[0]]);
          var col = Math.hypot(B[0][0], B[1][0]) >= Math.hypot(B[0][1], B[1][1]) ? [B[0][0], B[1][0]] : [B[0][1], B[1][1]];
          var u = V.unit(col), s1 = Math.sqrt(B[0][0] * B[0][0] + B[0][1] * B[0][1] + B[1][0] * B[1][0] + B[1][1] * B[1][1]);
          P.line(nv, alpha(C.c5, 0.85), 2.2, [8, 5]);
          P.seg(V.mul(u, -s1), V.mul(u, s1), C.c2, 4.5);
          P.dot(nv, C.c5, 5); P.dot(V.mul(nv, -1), C.c5, 5);
          P.label(V.mul(nv, 2.6), 'null space', C.c5); P.label(V.mul(u, s1), 'image', C.c2);
          txt += '\n\n<span class="good">singular: the image is a segment</span>\n<span class="k">null space</span>  span' + vec(nv) +
            '\n<span class="k">image line</span>  span' + vec(u) + '\n<span class="k">so Av = ' + (Math.round(lam)) + 'v for v in the null space</span>';
        } else {
          P.circleMap(B, C.c2, 2.4, null, alpha(C.c2, 0.08));
          txt += '\n\n<span class="k">invertible: the image is an ellipse,\nand only x = 0 maps to 0</span>';
        }
        out.innerHTML = txt;
      };
    }
  };

  // ---------- Lecture 6: symmetric, skew-symmetric and Jordan block acting on the unit circle
  W.symskew = {
    tag: 'Interactive', title: 'Symmetric, skew-symmetric and Jordan block',
    hint: 'Pick a matrix and drag x around the unit circle. The dashed circle is the unit circle, the shaded curve is its image under A, and the purple lines are the real eigenvector lines. The readout gives xᵀAx and the angle between x and Ax.',
    R: 3.6,
    init: function (P, ui) {
      var M = [
        { name: 'symmetric', A: [[2, 1], [1, 2]] },
        { name: 'skew-symmetric', A: [[0, -1.5], [1.5, 0]] },
        { name: 'Jordan block', A: [[1, 1], [0, 1]] }
      ], m = 0, th = 0.5;
      var x = function () { return [Math.cos(th), Math.sin(th)]; };
      P.handles = [handle(x, function (p) { th = Math.atan2(p[1], p[0]); })];
      ui.buttons(['Symmetric [2 1; 1 2]', 'Skew-symmetric [0 −1.5; 1.5 0]', 'Jordan block [1 1; 0 1]'], function (i) { m = i; P.redraw(); }, 0);
      var out = ui.read();
      P.draw = function (c, C) {
        var A = M[m].A, e = eig2(A), xv = x(), Ax = V.mv(A, xv);
        P.handles[0].color = C.c1;
        P.grid(1);
        P.curve(function (t) { t *= 2 * Math.PI; return [Math.cos(t), Math.sin(t)]; }, alpha(C.c1, 0.6), 1.4, [5, 4]);
        P.circleMap(A, C.c2, 2.2, null, alpha(C.c2, 0.08));
        var lines = 0;
        if (!e.complex) {
          lines = e.defective ? 1 : 2;
          for (var k = 0; k < lines; k++) {
            P.line(e.vecs[k], alpha(C.c5, 0.85), 1.8, [8, 5]);
            P.label(V.mul(e.vecs[k], 3.1), 'λ = ' + f2(e.l[k]).trim(), C.c5);
          }
        }
        P.arrow([0, 0], xv, C.c1, 2.6, 'x');
        P.arrow([0, 0], Ax, C.c4, 2.8, 'Ax');
        var q = V.dot(xv, Ax), ang = Math.acos(Math.max(-1, Math.min(1, q / V.nrm(Ax)))) * 180 / Math.PI;
        var txt = '<span class="k">A</span> (' + M[m].name + ') =\n' + mat(A) +
          '\n\n<span class="k">xᵀAx</span> = ' + f3(q) + '\n<span class="k">angle(x, Ax)</span> = ' + ang.toFixed(1) + '°';
        if (e.complex) txt += '\n\n<span class="k">eigenvalues</span> ' + f2(e.re).trim() + ' ± ' + f2(e.im).trim() + 'i\n<span class="k">no real eigenvector line</span>';
        else if (e.defective) txt += '\n\n<span class="k">eigenvalue</span> ' + f2(e.l[0]).trim() + ' (twice)\n<span class="k">one eigenvector line:</span> defective';
        else txt += '\n\n<span class="k">eigenvalues</span> ' + f2(e.l[0]).trim() + ', ' + f2(e.l[1]).trim() +
          '\n<span class="k">eigenvector lines</span> perpendicular ' + ok(Math.abs(V.dot(e.vecs[0], e.vecs[1])) < 1e-9);
        out.innerHTML = txt;
      };
    }
  };

  // ---------- Lecture 7: SVD = rotate, stretch, rotate
  W.svdgeo = {
    tag: 'Interactive', title: 'A = UΣVᵀ: rotate, stretch, rotate',
    hint: 'Move the stage slider, or press Play, to apply Vᵀ, then Σ, then U to the unit circle. Every matrix does these three steps.',
    R: 3.6,
    init: function (P, ui) {
      var A = [[2, 2], [-1, 1]], st = 0, anim = null;
      var sl = [];
      [['a₁₁', 0, 0], ['a₁₂', 0, 1], ['a₂₁', 1, 0], ['a₂₂', 1, 1]].forEach(function (s) {
        sl.push(ui.slider(s[0], -2, 2, 0.05, A[s[1]][s[2]], function (v) { A[s[1]][s[2]] = v; P.redraw(); }));
      });
      var ss = ui.slider('stage', 0, 3, 0.01, 0, function (v) { st = v; P.redraw(); }, function (v) { return ['circle', 'Vᵀx', 'ΣVᵀx', 'UΣVᵀx'][Math.round(v)] || v.toFixed(1); });
      ui.buttons(['Play ▶'], function () {
        cancelAnimationFrame(anim); var t0 = performance.now();
        (function f(now) { st = Math.min(3, (now - t0) / 1400); ss.set(st); P.redraw(); if (st < 3) anim = requestAnimationFrame(f); })(t0);
      });
      var out = ui.read();
      function rot(a) { return [[Math.cos(a), -Math.sin(a)], [Math.sin(a), Math.cos(a)]]; }
      P.draw = function (c, C) {
        P.grid(1);
        var S = svd2(A), v1 = S.v1, v2 = S.v2, u1 = S.u1, u2 = S.u2, s2 = S.s[1];
        // make V a proper rotation; if U is then a reflection, fold the sign into σ₂
        if (V.cross(u1, u2) < 0) { u2 = V.mul(u2, -1); s2 = -s2; }
        var aV = Math.atan2(v1[1], v1[0]), aU = Math.atan2(u1[1], u1[0]);
        var e = function (k) { return Math.max(0, Math.min(1, st - k)); };
        var M = V.mm(V.mm(rot(aU * e(2)), [[1 + (S.s[0] - 1) * e(1), 0], [0, 1 + (s2 - 1) * e(1)]]), rot(-aV * e(0)));
        P.circleMap([[1, 0], [0, 1]], alpha(C.muted, 0.5), 1, [3, 4]);
        P.circleMap(M, C.c2, 2.4, null, alpha(C.c2, 0.08));
        // track images of v1, v2 and of e1 (to show orientation)
        var b1 = V.mv(M, v1), b2 = V.mv(M, v2);
        P.arrow([0, 0], b1, C.c1, 2.8, st < 0.02 ? 'v₁' : st > 2.98 ? 'σ₁u₁' : null);
        P.arrow([0, 0], b2, C.c3, 2.8, st < 0.02 ? 'v₂' : st > 2.98 ? 'σ₂u₂' : null);
        P.dot(V.mv(M, [1, 0]), C.c4, 4.5);
        var Sg = S.s;
        out.innerHTML = '<span class="k">σ₁</span> = ' + f3(Sg[0]) + '   <span class="k">σ₂</span> = ' + f3(Sg[1]) +
          '\n<span class="k">V = [v₁ v₂] =</span>\n' + mat([[S.v1[0], S.v2[0]], [S.v1[1], S.v2[1]]]) +
          '\n<span class="k">U = [u₁ u₂] =</span>\n' + mat([[S.u1[0], S.u2[0]], [S.u1[1], S.u2[1]]]) +
          '\n<span class="k">|det A| = σ₁σ₂</span> = ' + f3(Sg[0] * Sg[1]) + '\n<span class="k">red dot: image of e₁</span>';
      };
    }
  };

  // ---------- Lecture 7: low-rank approximation of a snapshot matrix
  W.lowrank = {
    tag: 'Interactive', title: 'Truncated SVD of a data matrix',
    hint: 'Each column of the data matrix is a field at one time, and each row follows one point. Pick a field and move k. Smooth standing waves need only a few layers. A traveling pulse needs many more.',
    wide: true, ratio: 'r21',
    custom: true,
    init: function (box, ui) {
      var m = 40, n = 72, kind = 0, k = 3, X, E, U, sig, total;
      var cv = box.querySelector('canvas'), ctx = cv.getContext('2d');
      function build() {
        X = []; var rnd = mulberry(7);
        for (var i = 0; i < m; i++) {
          var row = [], xx = i / (m - 1);
          for (var j = 0; j < n; j++) {
            var t = j / (n - 1) * 2 * Math.PI, v;
            if (kind === 0) v = 1.0 * Math.sin(Math.PI * xx) * Math.cos(t) + 0.45 * Math.sin(2 * Math.PI * xx) * Math.cos(2.6 * t + 0.4) + 0.2 * Math.sin(3 * Math.PI * xx) * Math.sin(4.1 * t);
            else if (kind === 1) { var c0 = 0.1 + 0.8 * j / (n - 1); v = Math.exp(-Math.pow((xx - c0) / 0.06, 2)); }
            else v = rnd() * 2 - 1;
            if (kind === 0) v += 0.03 * (rnd() * 2 - 1);
            row.push(v);
          }
          X.push(row);
        }
        var G = []; // X Xᵀ (m×m)
        for (i = 0; i < m; i++) { G.push([]); for (var l = 0; l < m; l++) { var s = 0; for (j = 0; j < n; j++) s += X[i][j] * X[l][j]; G[i].push(s); } }
        E = jacobi(G); U = E.vecs; sig = E.vals.map(function (v) { return Math.sqrt(Math.max(v, 0)); });
        total = sig.reduce(function (a, b) { return a + b * b; }, 0);
      }
      function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
      function approx() { // X_k = U_k U_kᵀ X  (projection onto the first k left singular vectors)
        var Y = [];
        for (var i = 0; i < m; i++) Y.push(new Float64Array(n));
        for (var q = 0; q < k; q++) {
          var u = U[q], c = new Float64Array(n);
          for (var j = 0; j < n; j++) { var s = 0; for (var i2 = 0; i2 < m; i2++) s += u[i2] * X[i2][j]; c[j] = s; }
          for (i = 0; i < m; i++) for (j = 0; j < n; j++) Y[i][j] += u[i] * c[j];
        }
        return Y;
      }
      ui.buttons(['Standing modes', 'Traveling pulse', 'Random noise'], function (i) { kind = i; build(); draw(); }, 0);
      var ks = ui.slider('rank k', 1, m, 1, k, function (v) { k = v; draw(); }, function (v) { return String(v); });
      var out = ui.read();
      function heat(Y, x0, y0, w, h, vmax, C) {
        var cw = w / n, ch = h / m;
        for (var i = 0; i < m; i++) for (var j = 0; j < n; j++) {
          var v = Math.max(-1, Math.min(1, Y[i][j] / vmax));
          ctx.fillStyle = mix(C.bg, v >= 0 ? C.c2 : C.c1, Math.abs(v) * 0.95);
          ctx.fillRect(Math.floor(x0 + j * cw), Math.floor(y0 + i * ch), Math.ceil(cw) + 1, Math.ceil(ch) + 1);
        }
        ctx.strokeStyle = C.grid; ctx.strokeRect(x0 + 0.5, y0 + 0.5, w, h);
      }
      function draw() {
        var r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1, Wd = r.width, H = r.height;
        cv.width = Wd * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
        var C = colors(); ctx.clearRect(0, 0, Wd, H);
        var Y = approx(), Rz = X.map(function (row, i) { return row.map(function (v, j) { return v - Y[i][j]; }); });
        var vmax = 0; X.forEach(function (row) { row.forEach(function (v) { vmax = Math.max(vmax, Math.abs(v)); }); });
        var pad = 10, top = 24, gap = 12, hw = (Wd - 2 * pad - 2 * gap) / 3, hh = H * 0.5 - top;
        ctx.font = '600 12px Inter, sans-serif'; ctx.fillStyle = C.muted;
        [['data X', 0], ['rank-' + k + ' approx Xₖ', 1], ['error X − Xₖ', 2]].forEach(function (L) { ctx.fillText(L[0], pad + L[1] * (hw + gap), 16); });
        heat(X, pad, top, hw, hh, vmax, C); heat(Y, pad + hw + gap, top, hw, hh, vmax, C); heat(Rz, pad + 2 * (hw + gap), top, hw, hh, vmax, C);
        // singular value spectrum (log scale)
        var by = H * 0.5 + 26, bh = H - by - 22, nb = m, bw = (Wd - 2 * pad) / nb;
        ctx.fillStyle = C.muted;
        ctx.fillText('singular values σᵢ (log scale), first k kept', pad, by - 8);
        var lmax = Math.log10(sig[0] + 1e-12), lmin = lmax - 4;
        for (var i = 0; i < nb; i++) {
          var hv = Math.max(0, (Math.log10(sig[i] + 1e-12) - lmin) / (lmax - lmin)) * bh;
          ctx.fillStyle = i < k ? C.c1 : alpha(C.muted, 0.35);
          ctx.fillRect(pad + i * bw + 2, by + bh - hv, bw - 4, hv);
        }
        var kept = 0; for (i = 0; i < k; i++) kept += sig[i] * sig[i];
        var en = kept / total, e2 = 0, x2 = 0;
        for (i = 0; i < m; i++) for (var jj = 0; jj < n; jj++) { e2 += Rz[i][jj] * Rz[i][jj]; x2 += X[i][jj] * X[i][jj]; }
        out.innerHTML = '<span class="k">X</span> is ' + m + ' × ' + n + '\n<span class="k">energy kept</span> Σᵢ≤ₖσᵢ²/Σσᵢ² = ' + (100 * en).toFixed(2) + '%' +
          '\n<span class="k">‖X − Xₖ‖F / ‖X‖F</span> = ' + f3(Math.sqrt(e2 / x2)) + '  (from Σᵢ>ₖσᵢ²: ' + f3(Math.sqrt(Math.max(0, 1 - en))) + ')' +
          '\n<span class="k">storage</span> k(m+n+1) = ' + k * (m + n + 1) + '  vs  mn = ' + m * n;
      }
      build(); draw();
      if (window.ResizeObserver) new ResizeObserver(draw).observe(cv.parentNode);
      window.addEventListener('themeChanged', draw);
    }
  };

  // ---------- Lecture 1.1: coordinates in a basis
  W.basis = {
    tag: 'Interactive', title: 'Coordinates in a basis',
    hint: 'Drag the basis vectors b₁ and b₂ and the point x. The basis draws the skewed grid. The dashed path takes c₁ steps along b₁ and c₂ steps along b₂ to reach x.',
    R: 4.2,
    init: function (P, ui) {
      var b1 = [1, 1], b2 = [1, -1], x = [3, 1];
      P.handles = [
        handle(function () { return b1; }, function (p) { b1 = clampR(snapGrid(p, true), 4); }),
        handle(function () { return b2; }, function (p) { b2 = clampR(snapGrid(p, true), 4); }),
        handle(function () { return x; }, function (p) { x = clampR(snapGrid(p, true), 4); })
      ];
      ui.buttons(['Lecture example', 'Standard basis'], function (i) {
        if (i === 0) { b1 = [1, 1]; b2 = [1, -1]; x = [3, 1]; } else { b1 = [1, 0]; b2 = [0, 1]; }
        P.redraw();
      });
      var out = ui.read();
      P.draw = function (c, C) {
        P.handles[0].color = C.c1; P.handles[1].color = C.c2; P.handles[2].color = C.c4;
        var d = V.cross(b1, b2), ok2 = Math.abs(d) > 0.05;
        P.grid(1);
        if (ok2) for (var k = -10; k <= 10; k++) { P.line(b2, alpha(C.c1, 0.18), 1, null, V.mul(b1, k)); P.line(b1, alpha(C.c2, 0.18), 1, null, V.mul(b2, k)); }
        P.arrow([0, 0], b1, C.c1, 2.6, 'b₁'); P.arrow([0, 0], b2, C.c2, 2.6, 'b₂');
        var txt = '<span class="k">x</span> = ' + vec(x) + '  (standard coordinates)';
        if (ok2) {
          var c1 = V.cross(x, b2) / d, c2 = V.cross(b1, x) / d, m = V.mul(b1, c1);
          P.seg([0, 0], m, alpha(C.c1, 0.8), 2, [5, 4]); P.seg(m, x, alpha(C.c2, 0.8), 2, [5, 4]);
          txt += '\n<span class="k">[x]_B</span> = (' + f2(c1).trim() + ', ' + f2(c2).trim() + ')\n<span class="k">det[b₁ b₂]</span> = ' + f2(d).trim() +
            (Math.abs(d) < 0.6 ? '\n<span class="bad">The basis is nearly dependent.\nSmall moves change the coordinates a lot.</span>' : '');
        } else txt += '\n<span class="bad">b₁ and b₂ are dependent. They are not a basis.\nThe coordinates of x are not defined.</span>';
        P.dot(x, C.c4, 5); P.label(x, 'x', C.c4);
        out.innerHTML = txt;
      };
    }
  };

  // ---------- Lecture 1.2: composition is not commutative
  W.compose = {
    tag: 'Interactive', title: 'Composition: AB versus BA',
    hint: 'A rotates by θ and B shears by k. Choose the order of composition. The shaded shape is the image of the unit square, and the dashed outline is the image under the other order.',
    R: 3.2,
    init: function (P, ui) {
      var th = 0.6, k = 1, ab = true;
      ui.slider('θ', -3.14, 3.14, 0.01, th, function (v) { th = v; P.redraw(); });
      ui.slider('k', -2, 2, 0.05, k, function (v) { k = v; P.redraw(); });
      ui.buttons(['AB: shear, then rotate', 'BA: rotate, then shear'], function (i) { ab = i === 0; P.redraw(); }, 0);
      var out = ui.read();
      P.draw = function (c, C) {
        var A = [[Math.cos(th), -Math.sin(th)], [Math.sin(th), Math.cos(th)]], B = [[1, k], [0, 1]];
        var AB = V.mm(A, B), BA = V.mm(B, A), M = ab ? AB : BA, Mo = ab ? BA : AB;
        var sq = [[0, 0], [1, 0], [1, 1], [0, 1]], img = function (T) { return sq.map(function (p) { return V.mv(T, p); }); };
        P.grid(1);
        P.poly(sq, null, alpha(C.muted, 0.6), [3, 3]);
        P.poly(img(Mo), null, alpha(C.c5, 0.8), [6, 4]);
        P.poly(img(M), alpha(C.c2, 0.18), C.c2);
        P.arrow([0, 0], V.mv(M, [1, 0]), C.c1, 2.6, 'Me₁'); P.arrow([0, 0], V.mv(M, [0, 1]), C.c3, 2.6, 'Me₂');
        var diff = Math.abs(AB[0][0] - BA[0][0]) + Math.abs(AB[0][1] - BA[0][1]) + Math.abs(AB[1][0] - BA[1][0]) + Math.abs(AB[1][1] - BA[1][1]);
        out.innerHTML = '<span class="k">AB</span> =\n' + mat(AB) + '\n<span class="k">BA</span> =\n' + mat(BA) +
          '\n<span class="k">AB = BA?</span> ' + (diff < 0.02 ? '<span class="good">yes</span>' : '<span class="bad">no</span>');
      };
    }
  };

  // ---------- Lecture 1.3: inner products, Cauchy–Schwarz, weighted geometry
  W.inner = {
    tag: 'Interactive', title: 'Angles and orthogonality in a weighted inner product',
    hint: 'Drag u and v. The weight w defines ⟨x, y⟩_M = x₁y₁ + w x₂y₂, that is, M = diag(1, w). The ellipse is the unit sphere of the M-norm, and the dashed arrow is the M-orthogonal projection of v onto u.',
    R: 3.2,
    init: function (P, ui) {
      var u = [2, 1], v = [1, 1.5], w = 1;
      P.handles = [handle(function () { return u; }, function (p) { u = clampR(snapGrid(p, true), 3); }),
        handle(function () { return v; }, function (p) { v = clampR(snapGrid(p, true), 3); })];
      ui.slider('w', 0.25, 4, 0.05, w, function (x) { w = x; P.redraw(); });
      var out = ui.read();
      P.draw = function (c, C) {
        P.handles[0].color = C.c1; P.handles[1].color = C.c2;
        var ip = function (a, b) { return a[0] * b[0] + w * a[1] * b[1]; }, nu = Math.sqrt(ip(u, u)), nv = Math.sqrt(ip(v, v)), g = ip(u, v);
        P.grid(1);
        P.circleMap([[1, 0], [0, 1 / Math.sqrt(w)]], C.c5, 1.8, null, alpha(C.c5, 0.08));
        P.arrow([0, 0], u, C.c1, 2.6, 'u'); P.arrow([0, 0], v, C.c2, 2.6, 'v');
        if (nu > 1e-6) { var pr = V.mul(u, g / (nu * nu)); P.arrow([0, 0], pr, C.c4, 2, null, [6, 4]); P.seg(pr, v, C.muted, 1.2, [3, 3]); }
        var cs = nu * nv > 1e-9 ? g / (nu * nv) : 0;
        out.innerHTML = '<span class="k">⟨u, v⟩_M</span> = ' + f3(g) + '\n<span class="k">‖u‖_M ‖v‖_M</span> = ' + f3(nu * nv) +
          '\n<span class="k">cos θ_M</span> = ' + f3(cs) + '  (θ_M = ' + (Math.acos(Math.max(-1, Math.min(1, cs))) * 180 / Math.PI).toFixed(1) + '°)' +
          '\n<span class="k">M-orthogonal?</span> ' + (Math.abs(g) < 0.03 ? '<span class="good">yes</span>' : 'no') + '\n<span class="k">Euclidean u·v</span> = ' + f3(V.dot(u, v));
      };
    }
  };

  // ---------- Lecture 1.4: orthogonal versus oblique projection
  W.oblique = {
    tag: 'Interactive', title: 'Orthogonal and oblique projectors',
    hint: 'P projects onto the line V along the direction N. Turn V and N with the sliders and drag b. When N is perpendicular to V, P is the orthogonal projector.',
    R: 3.4,
    init: function (P, ui) {
      var al = 0.3, be = 1.3, b = [1.5, 2];
      P.handles = [handle(function () { return b; }, function (p) { b = clampR(p, 3.2); })];
      var sb = null;
      ui.slider('angle of V', -1.57, 1.57, 0.01, al, function (x) { al = x; P.redraw(); });
      sb = ui.slider('angle of N', -1.57, 3.14, 0.01, be, function (x) { be = x; P.redraw(); });
      ui.buttons(['Make orthogonal'], function () { be = al + Math.PI / 2; sb.set(be); P.redraw(); });
      var out = ui.read();
      P.draw = function (c, C) {
        P.handles[0].color = C.c4;
        var dv = [Math.cos(al), Math.sin(al)], dn = [Math.cos(be), Math.sin(be)], D = V.cross(dv, dn);
        P.grid(1);
        P.line(dv, alpha(C.c1, 0.6), 3);
        P.label(V.mul(dv, 2.8), 'V', C.c1);
        if (Math.abs(D) < 0.05) { out.innerHTML = '<span class="bad">N is parallel to V:\nno projector exists</span>'; P.arrow([0, 0], b, C.c4, 2.4, 'b'); return; }
        var s = V.cross(b, dn) / D, p = V.mul(dv, s);
        var Pm = [[dv[0] * dn[1] / D, -dv[0] * dn[0] / D], [dv[1] * dn[1] / D, -dv[1] * dn[0] / D]];
        var P2 = V.mm(Pm, Pm), err = Math.abs(P2[0][0] - Pm[0][0]) + Math.abs(P2[0][1] - Pm[0][1]) + Math.abs(P2[1][0] - Pm[1][0]) + Math.abs(P2[1][1] - Pm[1][1]);
        P.seg(b, p, C.c5, 2, [6, 4]);
        P.arrow([0, 0], b, C.c4, 2.4, 'b'); P.arrow([0, 0], p, C.c3, 2.8, 'Pb');
        var sym = Math.abs(Pm[0][1] - Pm[1][0]) < 0.01;
        out.innerHTML = '<span class="k">P</span> =\n' + mat(Pm) + '\n<span class="k">P² = P?</span> ' + (err < 1e-9 ? '<span class="good">yes</span>' : 'no') +
          '\n<span class="k">‖P‖₂</span> = ' + f3(svd2(Pm).s[0]) + ' = 1/|sin∠(V, N)|\n<span class="k">symmetric?</span> ' + (sym ? '<span class="good">yes: orthogonal projector</span>' : '<span class="bad">no: oblique</span>');
      };
    }
  };

  // ================================================ Units 2–3: shared helpers
  // Chart: redraws a custom canvas on resize and theme change; returns the redraw function.
  function Chart(box, draw) {
    var cv = box.querySelector('canvas'), ctx = cv.getContext('2d');
    function go() {
      var r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1, W = Math.max(r.width, 10), H = Math.max(r.height, 10);
      cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.clearRect(0, 0, W, H); draw(ctx, W, H, colors());
    }
    if (window.ResizeObserver) new ResizeObserver(go).observe(cv.parentNode);
    window.addEventListener('themeChanged', go);
    return go;
  }
  function num(x) { return String(+x.toFixed(2)); }
  function frame(ctx, W, H, x0, x1, y0, y1, C, xl, yl) { // axes box; returns world→pixel maps
    var L = 40, R = 12, T = 12, B = 28;
    var F = { X: function (x) { return L + (x - x0) / (x1 - x0) * (W - L - R); }, Y: function (y) { return T + (y1 - y) / (y1 - y0) * (H - T - B); }, box: [L, T, W - L - R, H - T - B] };
    ctx.strokeStyle = C.axis; ctx.lineWidth = 1; ctx.strokeRect(L, T, W - L - R, H - T - B);
    ctx.fillStyle = C.muted; ctx.font = '12px Lora, Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(num(x0), F.X(x0), H - 10); ctx.fillText(num(x1), F.X(x1), H - 10);
    if (xl) ctx.fillText(xl, (L + W - R) / 2, H - 10);
    ctx.textAlign = 'right'; ctx.fillText(num(y1), L - 6, T + 10); ctx.fillText(num(y0), L - 6, H - B);
    if (yl) { ctx.textAlign = 'left'; ctx.fillText(yl, L + 6, T + 14); }
    return F;
  }
  function plot(ctx, f, a, b, F, color, w, dash, n) {
    n = n || 300; ctx.save(); ctx.beginPath(); ctx.rect.apply(ctx, F.box); ctx.clip();
    ctx.strokeStyle = color; ctx.lineWidth = w || 2; ctx.setLineDash(dash || []); ctx.beginPath();
    for (var i = 0; i <= n; i++) { var x = a + (b - a) * i / n, y = f(x); i ? ctx.lineTo(F.X(x), F.Y(y)) : ctx.moveTo(F.X(x), F.Y(y)); }
    ctx.stroke(); ctx.restore();
  }
  function rk4(f, s, h) { // one RK4 step for a 2-D autonomous system
    var k1 = f(s), k2 = f([s[0] + h / 2 * k1[0], s[1] + h / 2 * k1[1]]), k3 = f([s[0] + h / 2 * k2[0], s[1] + h / 2 * k2[1]]), k4 = f([s[0] + h * k3[0], s[1] + h * k3[1]]);
    return [s[0] + h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), s[1] + h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])];
  }
  function orbit(f, s, h, n, R) { var pts = [s]; for (var i = 0; i < n; i++) { s = rk4(f, s, h); if (Math.abs(s[0]) > R || Math.abs(s[1]) > R) break; pts.push(s); } return pts; }
  function path(P, pts, color, w) {
    var c = P.ctx; c.save(); c.strokeStyle = color; c.lineWidth = w || 1.8; c.beginPath();
    pts.forEach(function (p, i) { var s = P.toS(p); i ? c.lineTo(s[0], s[1]) : c.moveTo(s[0], s[1]); }); c.stroke(); c.restore();
  }
  function field(P, f, step, color) { // short direction segments
    for (var x = -P.R; x <= P.R + 1e-9; x += step) for (var y = -P.R; y <= P.R + 1e-9; y += step) {
      var d = f([x, y]), n = Math.hypot(d[0], d[1]); if (n < 1e-9) continue;
      var u = [d[0] / n * step * 0.35, d[1] / n * step * 0.35]; P.seg([x - u[0], y - u[1]], [x + u[0], y + u[1]], color, 1.2);
    }
  }
  function zig(ctx, x0, x1, y, color) {
    var n = 8, L = x1 - x0; ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x0, y);
    if (L > 12) { ctx.lineTo(x0 + 6, y); for (var i = 1; i < n; i++) ctx.lineTo(x0 + 6 + (L - 12) * i / n, y + (i % 2 ? -7 : 7)); ctx.lineTo(x1 - 6, y); }
    ctx.lineTo(x1, y); ctx.stroke();
  }
  var REDUCE = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Unit 2.1: frequency response of a rotating unbalance
  W.frf = {
    tag: 'Interactive', title: 'Frequency response of a rotating unbalance',
    hint: 'Move the sliders for r and ζ. The solid curve is the amplitude ratio M(r), and the dashed curve is the transmissibility T(r). The dot marks the current speed.',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var r = 1, z = 0.1, out;
      var go = Chart(box, function (ctx, W, H, C) {
        var F = frame(ctx, W, H, 0, 3, 0, 6, C, 'r = ω/ωₙ', 'M, T');
        var D = function (x) { return Math.sqrt((1 - x * x) * (1 - x * x) + 4 * z * z * x * x); };
        var M = function (x) { return x * x / D(x); }, T = function (x) { return Math.sqrt(1 + 4 * z * z * x * x) / D(x); };
        plot(ctx, function () { return 1; }, 0, 3, F, C.grid, 1, [4, 4], 2);
        plot(ctx, M, 0, 3, F, C.c1, 2.4); plot(ctx, T, 0, 3, F, C.c2, 2, [6, 4]);
        ctx.fillStyle = C.c4; ctx.beginPath(); ctx.arc(F.X(r), F.Y(Math.min(M(r), 6)), 5, 0, 7); ctx.fill();
        out.innerHTML = '<span class="k">M(r)</span> = ' + f2(M(r)).trim() + '\n<span class="k">T(r)</span> = ' + f2(T(r)).trim() +
          '\n<span class="k">phase φ</span> = ' + (Math.atan2(2 * z * r, 1 - r * r) * 180 / Math.PI).toFixed(1) + '°';
      });
      ui.slider('r', 0, 3, 0.01, r, function (v) { r = v; go(); });
      ui.slider('ζ', 0.02, 1, 0.01, z, function (v) { z = v; go(); });
      out = ui.read(); go();
    }
  };

  // ---------- Lecture 2.2: coupled motion of two equal masses, three equal springs (time in units of √(m/k))
  W.modes2 = {
    tag: 'Interactive', title: 'Coupled motion of two equal masses',
    hint: 'Release both masses from rest. Dashed lines mark equilibrium. The curves are x₁(t) and x₂(t).',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var x0 = [1, 0], t0 = performance.now(), w2 = Math.sqrt(3), T = 30, ts = 0;
      function x(t) { // superposition of the two modes, released from rest
        var a = (x0[0] + x0[1]) / 2 * Math.cos(t), b = (x0[0] - x0[1]) / 2 * Math.cos(w2 * t);
        return [a + b, a - b];
      }
      var go = Chart(box, function (ctx, W, H, C) {
        if (W < 50) { t0 = performance.now(); return; }      // hidden slide: the motion starts when the slide opens
        var t = REDUCE ? ts : (performance.now() - t0) / 450, u = x(t), col = [C.c1, C.c2];
        var y = H * 0.2, cw = 64, ch = 52, A = W * 0.07, L = 40, R = W - 12;
        var eq = [L + (R - L) / 3, L + 2 * (R - L) / 3], p = [eq[0] + A * u[0], eq[1] + A * u[1]];
        ctx.strokeStyle = C.muted; ctx.lineWidth = 2; ctx.beginPath();
        [L, R].forEach(function (w) { ctx.moveTo(w, y - 36); ctx.lineTo(w, y + 36); }); ctx.stroke();
        zig(ctx, L, p[0] - cw / 2, y, C.muted); zig(ctx, p[0] + cw / 2, p[1] - cw / 2, y, C.muted); zig(ctx, p[1] + cw / 2, R, y, C.muted);
        [0, 1].forEach(function (i) {
          ctx.fillStyle = mix(C.bg, col[i], 0.12); ctx.strokeStyle = col[i]; ctx.lineWidth = 2;
          ctx.fillRect(p[i] - cw / 2, y - ch / 2, cw, ch); ctx.strokeRect(p[i] - cw / 2, y - ch / 2, cw, ch);
          ctx.fillStyle = col[i]; ctx.font = '600 18px "Noto Sans", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(['x₁', 'x₂'][i], p[i], y - ch / 2 - 8);
          ctx.save(); ctx.strokeStyle = C.muted; ctx.lineWidth = 1.2; ctx.setLineDash([4, 4]); ctx.beginPath();
          ctx.moveTo(eq[i], y - ch / 2); ctx.lineTo(eq[i], y + 42); ctx.stroke(); ctx.restore();
        });
        ctx.save(); ctx.translate(0, H * 0.4);
        var s = Math.max(0, t - T), F = frame(ctx, W, H * 0.6, s, s + T, -1.2, 1.2, C, 't √(k/m)', '');
        [0, 1].forEach(function (i) {
          plot(ctx, function (v) { return x(v)[i]; }, s, Math.min(t, s + T), F, col[i], 2.2, null, 500);
          ctx.fillStyle = col[i]; ctx.beginPath(); ctx.arc(F.X(Math.min(t, s + T)), F.Y(u[i]), 5, 0, 7); ctx.fill();
        });
        ctx.restore();
      });
      ui.buttons(['x(0) = (1, 0)', 'x(0) = (1, 1)', 'x(0) = (1, −1)'], function (i) {
        x0 = [[1, 0], [1, 1], [1, -1]][i]; t0 = performance.now(); if (REDUCE) go();
      }, 0);
      if (REDUCE) { ui.slider('t', 0, T, 0.1, 0, function (v) { ts = v; go(); }); go(); }   // reduced motion: move time by hand
      else (function loop() { go(); requestAnimationFrame(loop); })();
    }
  };

  // ---------- Unit 2.4: damped oscillator in state space (ωₙ = 1)
  W.statespace = {
    tag: 'Interactive', title: 'A damped oscillator in state space',
    hint: 'The state starts at (1, 0). Move the ζ slider and watch the path: a spiral while the eigenvalues are complex, and a direct approach once they are real.',
    R: 1.4,
    init: function (P, ui) {
      var z = 0.1;
      ui.slider('ζ', 0, 1.5, 0.01, z, function (v) { z = v; P.redraw(); });
      var out = ui.read();
      P.draw = function (c, C) {
        P.grid(0.5);
        path(P, orbit(function (s) { return [s[1], -s[0] - 2 * z * s[1]]; }, [1, 0], 0.02, 2500, 5), C.c1, 2);
        P.dot([1, 0], C.c4, 5); P.dot([0, 0], C.ink, 3);
        var d = z * z - 1, L = d < 0 ? '−' + f2(z).trim() + ' ± ' + f2(Math.sqrt(-d)).trim() + 'i' : f2(-z + Math.sqrt(d)).trim() + ', ' + f2(-z - Math.sqrt(d)).trim();
        out.innerHTML = '<span class="k">A</span> = [0 1; −1 ' + f2(-2 * z).trim() + ']\n<span class="k">λ</span> = ' + L +
          '\n<span class="k">motion</span> ' + (z === 0 ? 'undamped: closed orbit' : d < 0 ? 'decaying oscillation' : 'no oscillation');
      };
    }
  };

  // ---------- Lecture 2.2: two equal masses (m = k = 1), a damper c beside every spring, so C = cK.
  // Mode j solves q̈ + cμq̇ + μq = 0 with μ = 1, 3, hence λ = −cμ/2 ± i√(μ − c²μ²/4).
  W.stab2 = {
    tag: 'Interactive', title: 'Eigenvalues and response',
    hint: 'Move c. Left: the four eigenvalues of A. Right: the response to x(0) = (1, 0), released from rest.',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var c = 0.1, out;
      function lam(mu) { var s = -c * mu / 2; return [s, Math.sqrt(mu - s * s)]; } // |c| < 2/√3: always a complex pair
      function q(mu, t) { var l = lam(mu); return 0.5 * Math.exp(l[0] * t) * (Math.cos(l[1] * t) - l[0] / l[1] * Math.sin(l[1] * t)); }
      var go = Chart(box, function (ctx, W, H, C) {
        if (W < 50) return;
        var Wl = W * 0.36, F = frame(ctx, Wl, H, -1, 0.4, -2, 2, C, 'Re λ', 'Im λ');
        ctx.fillStyle = alpha(C.c3, 0.08); ctx.fillRect(F.X(-1), F.Y(2), F.X(0) - F.X(-1), F.Y(-2) - F.Y(2));
        ctx.strokeStyle = C.axis; ctx.beginPath(); ctx.moveTo(F.X(0), F.Y(2)); ctx.lineTo(F.X(0), F.Y(-2)); ctx.moveTo(F.X(-1), F.Y(0)); ctx.lineTo(F.X(0.4), F.Y(0)); ctx.stroke();
        var col = c > 0 ? C.c3 : c < 0 ? C.c4 : C.ink;
        [1, 3].forEach(function (mu) { var l = lam(mu); [1, -1].forEach(function (k) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(F.X(l[0]), F.Y(k * l[1]), 6, 0, 7); ctx.fill(); }); });
        ctx.save(); ctx.translate(Wl, 0);
        var G = frame(ctx, W - Wl, H, 0, 30, -2, 2, C, 't', '');
        plot(ctx, function () { return 0; }, 0, 30, G, C.axis, 1, null, 2);
        plot(ctx, function (t) { return q(1, t) + q(3, t); }, 0, 30, G, C.c1, 2.2, null, 800);
        plot(ctx, function (t) { return q(1, t) - q(3, t); }, 0, 30, G, C.c2, 2.2, null, 800);
        ctx.font = '600 18px "Noto Sans", sans-serif'; ctx.textAlign = 'left';
        ctx.fillStyle = C.c1; ctx.fillText('x₁', G.X(0) + 14, G.Y(2) + 24); ctx.fillStyle = C.c2; ctx.fillText('x₂', G.X(0) + 46, G.Y(2) + 24);
        ctx.restore();
        out.innerHTML = '<span class="k">λ</span> = ' + [1, 3].map(function (mu) { var l = lam(mu); return f2(l[0]).trim() + ' ± ' + f2(l[1]).trim() + 'i'; }).join(',  ') +
          '   ' + (c > 0 ? '<span class="good">asymptotically stable</span>' : c < 0 ? '<span class="bad">unstable</span>' : 'stable, not asymptotically stable');
      });
      ui.slider('c', -0.1, 0.6, 0.02, c, function (v) { c = Math.abs(v) < 1e-9 ? 0 : v; go(); });
      out = ui.read(); go();
    }
  };

  function keysBack(box) {
    box.addEventListener('pointerup', function () { setTimeout(function () { if (box.contains(document.activeElement)) document.activeElement.blur(); }, 0); }); // arrow keys go back to the slides
  }
  // ---------- Lecture 2.1: play/pause/reset for an exact solution on 0 ≤ t ≤ end(); draw(t) redraws everything
  function player(box, ui, rate, end, draw) {
    var t = 0, last = 0, on = false, play;
    function show() { play.textContent = on ? 'Pause' : 'Play'; draw(t); }
    function reset() { t = 0; on = false; show(); }
    function step(now) {
      if (!on) return;
      t = Math.min(t + (now - last) / 1000 * rate, end()); last = now;
      if (t >= end()) on = false;
      show(); if (on) requestAnimationFrame(step);
    }
    var bt = ui.buttons(['Play', 'Reset'], function (i) {
      if (i) { reset(); return; }
      on = !on; if (on) { if (t >= end()) t = 0; last = performance.now(); requestAnimationFrame(step); }
      show();
    }).el;
    play = bt.firstChild;
    bt.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') e.stopPropagation(); }); // the key presses the button, not "next slide"
    keysBack(box);
    if (window.Reveal && window.Reveal.on) window.Reveal.on('slidechanged', reset);
    return { redraw: function () { t = Math.min(t, end()); show(); }, time: function () { return t; }, seek: function (v) { t = v; on = false; show(); } };
  }
  function DeckChart(box, draw) { // Chart in slide units: text keeps its size relative to the slide in fullscreen
    return Chart(box, function (ctx, W, H, C) { var q = W / (box.querySelector('canvas').offsetWidth || W); ctx.scale(q, q); draw(ctx, W / q, H / q, C); });
  }
  function disc(ctx, x, y, r, fill, stroke) { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2.2; ctx.stroke(); } }
  function tip(ctx, x0, y0, x1, y1, color, w) { // arrow in pixels; the head shrinks with short arrows
    var L = Math.hypot(x1 - x0, y1 - y0); if (L < 1) return;
    var h = Math.min(11, L * 0.5), ux = (x1 - x0) / L, uy = (y1 - y0) / L, bx = x1 - ux * h, by = y1 - uy * h, q = h * 0.45;
    ctx.strokeStyle = ctx.fillStyle = color; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(bx, by); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(bx - uy * q, by + ux * q); ctx.lineTo(bx + uy * q, by - ux * q); ctx.fill();
  }

  W.phaseline = {
    tag: 'Interactive', title: 'Phase line and solution',
    hint: 'Set a and x₀, then press Play. The red point is the same state on the phase line and on the graph of x(t).',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var a = -0.5, x0 = 2, T = 6, R = 3, pl, out;
      function x(t) { return x0 * Math.exp(a * t); }
      function end() { return a * Math.abs(x0) > 0 ? Math.min(T, Math.log(R / Math.abs(x0)) / a) : T; } // growth stops at the edge |x| = R
      var go = DeckChart(box, function (ctx, W, H, C) {
        if (W < 50 || !pl) return;
        var t = pl.time(), y = 34, X = function (v) { return W / 2 + v * (W / 2 - 40) / R; };
        ctx.strokeStyle = a === 0 ? C.c3 : C.axis; ctx.lineWidth = a === 0 ? 4 : 1.6; ctx.beginPath(); ctx.moveTo(X(-R), y); ctx.lineTo(X(R), y); ctx.stroke();
        ctx.font = '16px "Noto Sans", sans-serif'; ctx.textAlign = 'center';
        for (var v = -2; v <= 2; v++) {
          if (v && a) tip(ctx, X(v), y, X(v + 0.3 * a * v), y, C.c1, 2.6);     // length proportional to |ax|
          ctx.strokeStyle = C.muted; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(X(v), y - 5); ctx.lineTo(X(v), y + 5); ctx.stroke();
          ctx.fillStyle = C.muted; ctx.fillText(String(v).replace('-', '−'), X(v), y + 26);
        }
        ctx.fillText('x', X(R) + 16, y + 5);
        if (a) disc(ctx, X(0), y, 6, a < 0 ? C.c3 : C.bg, a < 0 ? C.c3 : C.c4);
        disc(ctx, X(x(t)), y, 7, C.c4);
        ctx.save(); ctx.translate(0, 66);
        var F = frame(ctx, W, H - 66, 0, T, -R, R, C, 't', '');
        plot(ctx, function () { return 0; }, 0, T, F, C.axis, 1, null, 2);
        plot(ctx, x, 0, end(), F, alpha(C.c1, 0.35), 2, [6, 5]);
        plot(ctx, x, 0, t, F, C.c1, 2.6);
        disc(ctx, F.X(t), F.Y(x(t)), 6, C.c4);
        ctx.font = '600 17px "Noto Sans", sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = C.c1; ctx.fillText('x(t)', F.X(0) + 12, F.Y(R) + 24);
        ctx.restore();
        out.innerHTML = 't = ' + f2(t).trim() + ',  x = ' + f2(x(t)).trim() + '   ' +
          (x0 === 0 ? 'equilibrium solution' : a === 0 ? 'constant solution' : a < 0 ? 'exponential decay' : 'exponential growth');
      });
      ui.slider('a', -1.5, 1.5, 0.1, a, function (v) { a = Math.abs(v) < 1e-9 ? 0 : v; pl.redraw(); });
      ui.slider('x₀', -2, 2, 0.1, x0, function (v) { x0 = Math.abs(v) < 1e-9 ? 0 : v; pl.redraw(); });
      pl = player(box, ui, 1, end, function () { go(); });
      var panel = box.querySelector('.viz-panel'); panel.style.display = 'grid'; panel.style.gridTemplateColumns = '1fr 1fr';
      out = ui.read(); pl.redraw();
    }
  };

  W.undamped = {
    tag: 'Interactive', title: 'Phase portrait of the undamped system',
    hint: 'Set m, k and the initial state, or drag the open circle. Press Play or move t. The red arrow is the field at the current state.',
    R: 2.5,
    init: function (P, ui) {
      var m = 1, k = 1, x0 = 1, v0 = 0, T = 20, pl, out, st, box = ui.p.closest('.viz');
      function wn() { return Math.sqrt(k / m); }
      function z(t) { var w = wn(), c = Math.cos(w * t), s = Math.sin(w * t); return [x0 * c + v0 / w * s, v0 * c - x0 * w * s]; } // exact, so the orbit closes
      function amp() { return Math.hypot(x0, v0 / wn()); }
      ui.p.style.gap = '7px';
      ui.slider('m', 1, 4, 0.1, m, function (v) { m = v; pl.redraw(); });
      ui.slider('k', 1, 4, 0.1, k, function (v) { k = v; pl.redraw(); });
      var sx = ui.slider('x₀', -1, 1, 0.1, x0, function (v) { x0 = v; pl.redraw(); });
      var sv = ui.slider('v₀', -1, 1, 0.1, v0, function (v) { v0 = v; pl.redraw(); });
      st = ui.slider('t', 0, T, 0.05, 0, function (v) { pl.seek(v); });
      var lim = function (v) { return Math.round(Math.max(-1, Math.min(1, v)) * 10) / 10; };
      P.handles = [handle(function () { return [x0, v0]; }, function (p) { x0 = lim(p[0]); v0 = lim(p[1]); sx.set(x0); sv.set(v0); pl.redraw(); })];
      pl = player(box, ui, 1.5, function () { return T; }, function (t) { st.set(t); P.redraw(); go(); });
      out = ui.read();
      var strip = document.createElement('div'); strip.innerHTML = '<canvas role="img" aria-label="Displacement x(t)" style="display:block;width:100%;height:115px"></canvas>'; ui.p.appendChild(strip);
      var go = DeckChart(strip, function (ctx, W, H, C) {
        if (W < 50) return;
        var t = pl.time(), A = amp(), G = frame(ctx, W, H, 0, T, -2.5, 2.5, C, 't', '');
        [0, A, -A].forEach(function (y, i) { plot(ctx, function () { return y; }, 0, T, G, i ? C.muted : C.axis, 1, i ? [5, 5] : null, 2); });
        plot(ctx, function (s) { return z(s)[0]; }, 0, T, G, alpha(C.c1, 0.35), 2, null, 600);
        plot(ctx, function (s) { return z(s)[0]; }, 0, t, G, C.c1, 2.4, null, 600);
        disc(ctx, G.X(t), G.Y(z(t)[0]), 5, C.c2);
        ctx.fillStyle = C.c1; ctx.font = '600 14px "Noto Sans", sans-serif'; ctx.textAlign = 'right'; ctx.fillText('x(t)', G.X(0) - 8, G.Y(0) + 5);
      });
      P.draw = function (ctx, C) {
        var t = pl.time(), w = wn(), A = amp(), u = z(t);
        P.handles[0].color = C.c4;
        P.grid(1);
        for (var x = -2; x <= 2; x += 0.5) for (var y = -2; y <= 2; y += 0.5) {
          var n = Math.hypot(y, w * w * x); if (!n) continue;
          P.arrow([x, y], [x + y / n * 0.32, y - w * w * x / n * 0.32], alpha(C.muted, 0.55), 1.2);
        }
        P.curve(function (s) { s *= 2 * Math.PI; return [A * Math.cos(s), -A * w * Math.sin(s)]; }, C.c1, 2.2);
        P.arrow(u, [u[0] + 0.4 * u[1], u[1] - 0.4 * w * w * u[0]], C.c4, 2.4); P.dot(u, C.c2, 5);
        P.label([2.5, 0], 'x₁', C.muted, [-8, -8], 'right'); P.label([0, 2.5], 'x₂', C.muted, [8, 18]);
        out.innerHTML = '<span class="k">ODE</span> ẍ + ' + (k / m).toFixed(2) + 'x = 0' +
          '\n<span class="k">x₀, v₀</span> = ' + f2(x0).trim() + ', ' + f2(v0).trim() +
          '\n<span class="k">A</span> = [0 1; ' + (-k / m).toFixed(2) + ' 0]' +
          '\n<span class="k">λ</span> = ±' + w.toFixed(2) + 'i,  <span class="k">ωₙ</span> = ' + w.toFixed(2) +
          '\n<span class="k">state at t</span> ' + vec(u);
      };
    }
  };

  // ---------- Lecture 2.3: one harmonic
  W.harmonic = {
    tag: 'Interactive', title: 'Harmonic signal',
    hint: 'Set the amplitude, frequency and phase. The dashed curve has the same amplitude and frequency, and zero phase.',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var def = [1, 1, 0], p = def.slice(), T = 2, out, sl;
      var go = DeckChart(box, function (ctx, W, H, C) {
        if (W < 50 || !out) return;
        var A = p[0], f = p[1], ph = p[2], F = frame(ctx, W, H, 0, T, -2, 2, C, 't [s]', '');
        plot(ctx, function () { return 0; }, 0, T, F, C.axis, 1, null, 2);
        if (ph) plot(ctx, function (t) { return A * Math.sin(2 * Math.PI * f * t); }, 0, T, F, C.muted, 1.3, [6, 5], 600);
        plot(ctx, function (t) { return A * Math.sin(2 * Math.PI * f * t + ph); }, 0, T, F, C.c1, 2.8, null, 600);
        var per = 1 / f, t0 = ((0.25 - ph / (2 * Math.PI)) % 1 + 1) % 1 * per, x = F.X(t0), y = F.Y(A); // first crest
        ctx.font = '600 17px "Noto Sans", sans-serif';
        if (t0 <= T) { tip(ctx, x, F.Y(0), x, y, C.c4, 1.8); ctx.fillStyle = C.c4; ctx.textAlign = 'left'; ctx.fillText('A', x + 8, (y + F.Y(0)) / 2 + 6); }
        if (t0 + per <= T) {
          var x1 = F.X(t0 + per), m = (x + x1) / 2, yy = Math.min(y, F.Y(0.6)) + 1;
          tip(ctx, m, yy, x + 1, yy, C.c2, 1.8); tip(ctx, m, yy, x1 - 1, yy, C.c2, 1.8);
          ctx.fillStyle = C.c2; ctx.textAlign = 'center'; ctx.fillText('T', m, yy + 22);
        }
        out.textContent = 'x(t) = ' + A.toFixed(2) + ' sin(2π·' + f.toFixed(2) + ' t ' + (ph < 0 ? '− ' : '+ ') + Math.abs(ph).toFixed(2) + ') mm\nω = ' + (2 * Math.PI * f).toFixed(2) + ' rad/s,  T = ' + per.toFixed(2) + ' s';
      });
      var set = function (i) { return function (v) { p[i] = v; go(); }; };
      sl = [ui.slider('A [mm]', 0.2, 1.8, 0.1, 1, set(0)), ui.slider('f [Hz]', 0.5, 4, 0.1, 1, set(1)), ui.slider('φ [rad]', -3.1, 3.1, 0.1, 0, set(2))];
      ui.buttons(['Reset'], function () { p = def.slice(); sl.forEach(function (s, i) { s.set(p[i]); }); go(); });
      out = ui.read(); keysBack(box);
      var panel = box.querySelector('.viz-panel'); panel.style.display = 'grid'; panel.style.gridTemplateColumns = '1fr 1fr';
      go();
    }
  };

  // ---------- Lecture 2.3: partial Fourier sums of a square wave
  W.fourier = {
    tag: 'Interactive', title: 'Partial sums of the square wave',
    hint: 'Add odd harmonics with the slider. The overshoot next to a jump becomes narrower but does not vanish.',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var N = 3, out, sl;
      function b(n) { return n % 2 ? 4 / (Math.PI * n) : 0; }
      function sum(t) { var s = 0; for (var j = 1; j <= N; j++) s += b(2 * j - 1) * Math.sin(2 * Math.PI * (2 * j - 1) * t); return s; } // t in periods
      var go = DeckChart(box, function (ctx, W, H, C) {
        if (W < 50 || !out) return;
        var h = H * 0.6, F = frame(ctx, W, h, 0, 1, -1.5, 1.5, C, 't / T', '');
        plot(ctx, function (t) { return t < 0.5 ? 1 : -1; }, 0, 1, F, C.muted, 1.5, [6, 5], 1200);
        plot(ctx, sum, 0, 1, F, C.c1, 2.4, null, 1200);
        ctx.save(); ctx.translate(0, h);
        var G = frame(ctx, W, H - h, 0, 50, 0, 1.4, C, 'harmonic n', '');
        for (var n = 1; n < 50; n += 2) { // even harmonics are zero
          ctx.strokeStyle = n < 2 * N ? C.c2 : C.axis; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(G.X(n), G.Y(0)); ctx.lineTo(G.X(n), G.Y(b(n))); ctx.stroke();
          disc(ctx, G.X(n), G.Y(b(n)), 3, n < 2 * N ? C.c2 : C.axis);
        }
        ctx.restore();
        ctx.font = '600 15px "Noto Sans", sans-serif'; ctx.textAlign = 'right';
        ctx.fillStyle = C.c1; ctx.fillText('square wave (dashed) and x_N(t)', W - 20, 30); ctx.fillStyle = C.c2; ctx.fillText('bₙ', W - 20, h + 30);
        out.textContent = 'harmonics 1 to ' + (2 * N - 1) + ' (odd),  largest x_N = ' + sum(1 / (4 * N)).toFixed(3); // first crest: w0 t = pi/(2N)
      });
      sl = ui.slider('N', 1, 25, 1, N, function (v) { N = v; go(); }, function (v) { return String(v); });
      ui.buttons(['Reset'], function () { N = 3; sl.set(N); go(); });
      out = ui.read(); keysBack(box);
      var panel = box.querySelector('.viz-panel'); panel.style.display = 'flex'; panel.style.flexFlow = 'row wrap'; panel.style.alignItems = 'center'; panel.firstElementChild.style.flex = '1 1 340px'; // wraps in the narrow zoom panel
      go();
    }
  };

  // ---------- Lecture 2.3: FFT of any length N (splits by the smallest prime factor of N; a prime length is a direct DFT)
  function fft(re, im) {
    var N = re.length, p = 2, R = new Array(N).fill(0), I = new Array(N).fill(0), q, k, n;
    if (N === 1) return [[re[0]], [im[0]]];
    while (N % p) p++;
    var M = N / p;
    for (q = 0; q < p; q++) {
      var a = [], b = []; for (n = q; n < N; n += p) { a.push(re[n]); b.push(im[n]); }
      var S = fft(a, b);
      for (k = 0; k < N; k++) {
        var t = -2 * Math.PI * (q * k % N) / N, c = Math.cos(t), s = Math.sin(t), u = S[0][k % M], v = S[1][k % M];
        R[k] += u * c - v * s; I[k] += u * s + v * c;
      }
    }
    return [R, I];
  }
  function amplitude(x) { // one-sided: 2|X[k]|/N, but |X[k]|/N at DC and at the Nyquist frequency
    var N = x.length, X = fft(x, x.map(function () { return 0; })), a = [];
    for (var k = 0; k <= N / 2; k++) a.push((k === 0 || 2 * k === N ? 1 : 2) * Math.hypot(X[0][k], X[1][k]) / N);
    return a;
  }
  W.fftlab = {
    tag: 'Interactive', title: 'Sampled signal and its FFT',
    hint: 'Set the two frequencies and amplitudes. The spectrum is the FFT of 1000 samples taken at 100 Hz.',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var def = [2, 5, 1, 0.5], p = def.slice(), fs = 100, N = 1000, TS = 2, FM = 12, out, sl;
      var go = DeckChart(box, function (ctx, W, H, C) {
        if (W < 50 || !out) return;
        var x = [], n, k;
        for (n = 0; n < N; n++) x.push(p[2] * Math.sin(2 * Math.PI * p[0] * n / fs) + p[3] * Math.sin(2 * Math.PI * p[1] * n / fs));
        var a = amplitude(x), h = H * 0.47;
        var F = frame(ctx, W, h, 0, TS, -2, 2, C, 't [s], first 2 s of 10 s', '');
        plot(ctx, function () { return 0; }, 0, TS, F, C.axis, 1, null, 2);
        plot(ctx, function (t) { return x[Math.round(t * fs)]; }, 0, TS, F, C.c1, 2, null, TS * fs); // through the samples
        ctx.save(); ctx.translate(0, h);
        var top = Math.max(1.2, 1.1 * Math.max.apply(null, a)), G = frame(ctx, W, H - h, 0, FM, 0, top, C, 'f [Hz]', '');
        for (k = 1; k < FM; k++) { ctx.strokeStyle = C.axis; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(G.X(k), G.Y(0)); ctx.lineTo(G.X(k), G.Y(0) + 5); ctx.stroke(); if (k !== 6) ctx.fillText(k, G.X(k), G.Y(0) + 18); }
        ctx.strokeStyle = C.c2; ctx.lineWidth = 2;
        for (k = 0; k <= FM * N / fs; k++) if (a[k] > 1e-3) { ctx.beginPath(); ctx.moveTo(G.X(k * fs / N), G.Y(0)); ctx.lineTo(G.X(k * fs / N), G.Y(a[k])); ctx.stroke(); disc(ctx, G.X(k * fs / N), G.Y(a[k]), 2.6, C.c2); }
        ctx.restore();
        ctx.font = '600 15px "Noto Sans", sans-serif'; ctx.textAlign = 'right';
        ctx.fillStyle = C.c1; ctx.fillText('x[n] [mm]', W - 20, 30); ctx.fillStyle = C.c2; ctx.fillText('A[k] [mm]', W - 20, h + 30);
        var pk = []; for (k = 1; k < a.length - 1; k++) if (a[k] > 0.02 && a[k] >= a[k - 1] && a[k] > a[k + 1]) pk.push(k);
        pk = pk.sort(function (u, v) { return a[v] - a[u]; }).slice(0, 2).sort(function (u, v) { return u - v; });
        out.textContent = 'Δf = 0.10 Hz,  f_N = 50 Hz\n' + (pk.length ? 'largest: ' + pk.map(function (k) { return (k * fs / N).toFixed(1) + ' Hz → ' + a[k].toFixed(3) + ' mm'; }).join(',  ') : 'no peaks');
      });
      var set = function (i) { return function (v) { p[i] = v; go(); }; };
      sl = [ui.slider('f₁ [Hz]', 0.5, 10, 0.05, 2, set(0)), ui.slider('f₂ [Hz]', 0.5, 10, 0.05, 5, set(1)), ui.slider('A₁ [mm]', 0, 1, 0.05, 1, set(2)), ui.slider('A₂ [mm]', 0, 1, 0.05, 0.5, set(3))];
      ui.buttons(['Reset'], function () { p = def.slice(); sl.forEach(function (s, i) { s.set(p[i]); }); go(); });
      out = ui.read(); keysBack(box);
      var panel = box.querySelector('.viz-panel'); panel.style.display = 'grid'; panel.style.gridTemplateColumns = '1fr 1fr';
      go();
    }
  };

  // ---------- Unit 3.1: pendulum phase plane
  W.pendulum = {
    tag: 'Interactive', title: 'Phase plane of the pendulum',
    hint: 'Drag the starting state (θ, ω). Closed loops are swings, and wavy curves are rotations over the top. The dashed curves are the separatrices, where E = 1.',
    R: 4,
    init: function (P, ui) {
      var s0 = [1, 0], f = function (s) { return [s[1], -Math.sin(s[0])]; };
      P.handles = [handle(function () { return s0; }, function (p) { s0 = clampR(p, 3.9); })];
      var out = ui.read();
      P.draw = function (c, C) {
        P.handles[0].color = C.c4;
        P.grid(1); field(P, f, 0.5, alpha(C.muted, 0.5));
        [1, -1].forEach(function (sg) { P.curve(function (t) { var th = -4 + 8 * t; return [th, sg * 2 * Math.abs(Math.cos(th / 2))]; }, C.c2, 1.6, [6, 4]); });
        path(P, orbit(f, s0, 0.02, 1500, 4.3), C.c1, 2.4);
        var E = s0[1] * s0[1] / 2 - Math.cos(s0[0]);
        out.innerHTML = '<span class="k">θ₀, ω₀</span> = ' + f2(s0[0]).trim() + ', ' + f2(s0[1]).trim() + '\n<span class="k">E</span> = ω²/2 − cos θ = ' + f3(E) +
          '\n<span class="k">motion</span> ' + (Math.abs(E - 1) < 0.02 ? 'on the separatrix' : E < 1 ? 'swing (libration)' : 'over the top (rotation)');
      };
    }
  };

  // ---------- Unit 3.2: linear systems by trace and determinant
  W.lin2 = {
    tag: 'Interactive', title: 'Phase portraits from trace and determinant',
    hint: 'The system is ẋ = y, ẏ = −Δx + τy, so its matrix has trace τ and determinant Δ. Move the sliders and watch the portrait change type.',
    R: 3,
    init: function (P, ui) {
      var tr = -0.5, de = 1, out;
      ui.slider('trace τ', -3, 3, 0.1, tr, function (v) { tr = v; P.redraw(); });
      ui.slider('det Δ', -3, 3, 0.1, de, function (v) { de = v; P.redraw(); });
      out = ui.read();
      P.draw = function (c, C) {
        var f = function (s) { return [s[1], -de * s[0] + tr * s[1]]; };
        P.grid(1); field(P, f, 0.5, alpha(C.muted, 0.45));
        for (var i = 0; i < 12; i++) { var a = i * Math.PI / 6; path(P, orbit(f, [2.6 * Math.cos(a), 2.6 * Math.sin(a)], 0.02, 600, 3.5), C.c1, 1.6); }
        P.dot([0, 0], C.c4, 5);
        var T = Math.abs(tr) < 1e-6 ? 0 : tr, D = Math.abs(de) < 1e-6 ? 0 : de, disc = T * T - 4 * D;
        var type = D < 0 ? 'saddle' : D === 0 ? 'degenerate: a line of equilibria' : disc < 0 ? (T < 0 ? 'stable spiral' : T > 0 ? 'unstable spiral' : 'center') : (T < 0 ? 'stable node' : 'unstable node');
        var lam = disc < 0 ? f2(T / 2).trim() + ' ± ' + f2(Math.sqrt(-disc) / 2).trim() + 'i' : f2((T + Math.sqrt(disc)) / 2).trim() + ', ' + f2((T - Math.sqrt(disc)) / 2).trim();
        out.innerHTML = '<span class="k">τ² − 4Δ</span> = ' + f2(disc).trim() + '\n<span class="k">λ</span> = ' + lam + '\n<span class="k">type</span> ' + type;
      };
    }
  };

  // ---------- Unit 3.3: Euler and RK4 on y' = λy
  W.odestep = {
    tag: 'Interactive', title: 'Step size and stability on y′ = λy',
    hint: 'Move the step size h. The smooth curve is the exact solution. Euler starts to oscillate and grow once |1 + hλ| > 1, and RK4 holds out to larger steps.',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var h = 0.5, lam = -2, out;
      function R4(z) { return 1 + z + z * z / 2 + z * z * z / 6 + z * z * z * z / 24; }
      function pts(g) { var p = [], y = 1; for (var t = 0; t <= 8 + 1e-9; t += h) { p.push([t, y]); y *= g; } return p; }
      var go = Chart(box, function (ctx, W, H, C) {
        var F = frame(ctx, W, H, 0, 8, -1.5, 1.5, C, 't', 'y');
        plot(ctx, function () { return 0; }, 0, 8, F, C.grid, 1, [4, 4], 2);
        plot(ctx, function (t) { return Math.exp(lam * t); }, 0, 8, F, C.muted, 2);
        [[pts(1 + h * lam), C.c2], [pts(R4(h * lam)), C.c1]].forEach(function (q) {
          ctx.save(); ctx.beginPath(); ctx.rect.apply(ctx, F.box); ctx.clip();
          ctx.strokeStyle = q[1]; ctx.fillStyle = q[1]; ctx.lineWidth = 1.8; ctx.beginPath();
          q[0].forEach(function (p, i) { i ? ctx.lineTo(F.X(p[0]), F.Y(p[1])) : ctx.moveTo(F.X(p[0]), F.Y(p[1])); }); ctx.stroke();
          q[0].forEach(function (p) { ctx.beginPath(); ctx.arc(F.X(p[0]), F.Y(p[1]), 3, 0, 7); ctx.fill(); });
          ctx.restore();
        });
        var z = h * lam, e = Math.abs(1 + z), r = Math.abs(R4(z));
        out.innerHTML = '<span class="k">z = hλ</span> = ' + f2(z).trim() +
          '\n<span class="k">Euler |1 + z|</span> = ' + f3(e) + ' ' + (e <= 1 ? '<span class="good">stable</span>' : '<span class="bad">unstable</span>') +
          '\n<span class="k">RK4 |R(z)|</span> = ' + f3(r) + ' ' + (r <= 1 ? '<span class="good">stable</span>' : '<span class="bad">unstable</span>');
      });
      ui.slider('step h', 0.05, 2.5, 0.05, h, function (v) { h = v; go(); });
      ui.slider('λ', -4, -0.5, 0.1, lam, function (v) { lam = v; go(); });
      ui.legend([[css('--viz-2'), 'Euler'], [css('--viz-1'), 'RK4'], [css('--muted'), 'exact']]);
      out = ui.read(); go();
    }
  };

  // ================================================ Lecture 3.1: numerical solution of ODEs
  // One step of size h for s' = As (any dimension). BE solves (I − hA) s_{n+1} = s_n.
  function odeStep(m, A, s, h) {
    var f = function (x) { return A.map(function (r) { return r.reduce(function (q, a, j) { return q + a * x[j]; }, 0); }); };
    var ax = function (a, k) { return s.map(function (x, i) { return x + a * k[i]; }); };
    if (m === 'BE') return solve(A.map(function (r, i) { return r.map(function (a, j) { return (i === j ? 1 : 0) - h * a; }); }), s);
    var k1 = f(s); if (m === 'FE') return ax(h, k1);
    if (m === 'H') { var q2 = f(ax(h, k1)); return s.map(function (x, i) { return x + h / 2 * (k1[i] + q2[i]); }); }
    var k2 = f(ax(h / 2, k1)), k3 = f(ax(h / 2, k2)), k4 = f(ax(h, k3));
    return s.map(function (x, i) { return x + h / 6 * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]); });
  }
  function odeRun(m, A, s, h, T, stop) { // states at t = 0, h, 2h, … ≤ T; ends early once stop(state) is true
    var p = [s], N = Math.floor(T / h + 1e-9);
    for (var n = 0; n < N && !(stop && stop(s)); n++) { s = odeStep(m, A, s, h); p.push(s); }
    return p;
  }
  var ODEM = [['FE', 'Forward Euler', '--viz-2'], ['BE', 'Backward Euler', '--viz-1'], ['H', 'Heun', '--viz-3'], ['RK4', 'RK4', '--viz-5']];
  var PRINT = /view=print|print-pdf/.test(window.location.search);      // the PDF shows a finished state
  function decay(t) { return Math.exp(-2 * t); }                         // exact solution of x' = −2x, x(0) = 1
  function poly(ctx, F, pts, color, w, r) { // polyline through [x, y] points with a marker at each
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath();
    pts.forEach(function (p, i) { i ? ctx.lineTo(F.X(p[0]), F.Y(p[1])) : ctx.moveTo(F.X(p[0]), F.Y(p[1])); }); ctx.stroke();
    if (r) pts.forEach(function (p) { disc(ctx, F.X(p[0]), F.Y(p[1]), r, color); });
  }
  function onReset(box, f) { // Reset also restores the parameters
    var b = box.querySelectorAll('.viz-btns button'); b[b.length - 1].addEventListener('click', f);
  }
  function tag(ctx, s, x, y, color, align) { ctx.font = '600 16px "Noto Sans", sans-serif'; ctx.textAlign = align || 'left'; ctx.fillStyle = color; ctx.fillText(s, x, y); }
  function panel2(box, cols) { var p = box.querySelector('.viz-panel'); p.style.display = 'grid'; p.style.gridTemplateColumns = cols; p.style.alignItems = 'center'; }

  W.eulerstep = {
    tag: 'Interactive', title: 'Forward Euler, step by step',
    hint: 'Move through the steps. The orange line is the tangent of slope f(tₙ, xₙ) from the current point; the open circle is the next value.',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var h = 0.2, T = 3, pl, out, sl, A = [[-2]];
      function end() { return Math.floor(T / h + 1e-9); }
      var go = DeckChart(box, function (ctx, W, H, C) {
        if (W < 50 || !pl) return;
        var n = Math.floor(pl.time() + 1e-9), x = odeRun('FE', A, [1], h, T + h), F = frame(ctx, W, H, 0, T, 0, 1.1, C, 't', '');
        plot(ctx, decay, 0, T, F, C.ink, 2.6);
        poly(ctx, F, x.slice(0, n + 1).map(function (s, i) { return [i * h, s[0]]; }), C.c2, 1.8, 4);
        var t = n * h, X = F.X(t), y = F.Y(x[n][0]), ye = F.Y(decay(t));
        if (n) { ctx.strokeStyle = C.c4; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X, ye); ctx.lineTo(X, y); ctx.stroke(); disc(ctx, X, ye, 4, C.ink); }
        if (n < end()) { ctx.strokeStyle = C.c2; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X, y); ctx.lineTo(F.X(t + h), F.Y(x[n + 1][0])); ctx.stroke(); disc(ctx, F.X(t + h), F.Y(x[n + 1][0]), 6, C.bg, C.c2); }
        disc(ctx, X, y, 6, C.c2);
        tag(ctx, 'exact x(t)', W - 24, 38, C.ink, 'right'); tag(ctx, 'Forward Euler xₙ', W - 24, 62, C.c2, 'right'); tag(ctx, 'error at tₙ', W - 24, 86, C.c4, 'right');
        out.textContent = 'n = ' + n + ',  tₙ = ' + t.toFixed(2) + ',  xₙ = ' + x[n][0].toFixed(6) + '\nx(tₙ) = ' + decay(t).toFixed(6) + ',  |eₙ| = ' + Math.abs(decay(t) - x[n][0]).toFixed(6);
      });
      sl = ui.slider('step h', 0.05, 0.5, 0.05, h, function (v) { h = v; pl.redraw(); });
      ui.buttons(['‹ Previous', 'Next ›'], function (i) { pl.seek(Math.max(0, Math.min(end(), Math.floor(pl.time() + 1e-9) + (i ? 1 : -1)))); });
      out = ui.read();
      pl = player(box, ui, 1.6, end, function () { go(); });
      onReset(box, function () { h = 0.2; sl.set(h); pl.redraw(); });
      box.querySelector('.viz-panel').appendChild(out); panel2(box, '1fr auto auto 1.3fr');
      if (PRINT) pl.seek(3); else pl.redraw();
    }
  };

  W.eulerstab = {
    tag: 'Interactive', title: 'Step size and stability of Forward Euler',
    hint: 'Move h. Left: the numerical and the exact solution. Right: the point z = −2h and the disk |1 + z| ≤ 1.',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var h = 0.2, T = 6, out, sl;
      var go = DeckChart(box, function (ctx, W, H, C) {
        if (W < 50 || !out) return;
        var R = 1 - 2 * h, x = odeRun('FE', [[-2]], [1], h, T).map(function (s, i) { return [i * h, s[0]]; }), a = Math.abs(R);
        var top = Math.max.apply(null, x.map(function (p) { return Math.abs(p[1]); })), lim = top > 1 + 1e-9 ? Math.ceil(1.05 * top) : 1.1;   // the axis grows with an unstable solution
        var w = W * 0.62, F = frame(ctx, w, H, 0, T, R < -1e-9 ? -lim : -0.1, lim, C, 't', '');
        plot(ctx, function () { return 0; }, 0, T, F, C.axis, 1, null, 2);
        plot(ctx, decay, 0, T, F, C.ink, 2.6); poly(ctx, F, x, C.c2, 2, 4.5);
        tag(ctx, 'exact', w - 24, 36, C.ink, 'right'); tag(ctx, 'Forward Euler', w - 24, 58, C.c2, 'right');
        var L = W - w - 30, s = Math.min(L / 4.1, (H - 20) / 2.5), cx = w + 24 + 3.25 * s, cy = H / 2, X = function (v) { return cx + v * s; };
        ctx.beginPath(); ctx.arc(X(-1), cy, s, 0, 7); ctx.fillStyle = alpha(C.c2, 0.12); ctx.fill(); ctx.strokeStyle = C.c2; ctx.lineWidth = 2; ctx.stroke();
        ctx.strokeStyle = C.axis; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(X(-3.2), cy); ctx.lineTo(X(0.8), cy); ctx.moveTo(cx, cy - 1.2 * s); ctx.lineTo(cx, cy + 1.2 * s); ctx.stroke();
        ctx.font = '14px "Noto Sans", sans-serif'; ctx.fillStyle = C.muted; ctx.textAlign = 'center';
        ctx.fillText('−1', X(-1), cy + 20); ctx.fillText('−2', X(-2) - 14, cy + 20); ctx.fillText('0', cx + 9, cy + 20); ctx.textAlign = 'right'; ctx.fillText('Re z', X(0.8), cy - 9); ctx.textAlign = 'left'; ctx.fillText('Im z', cx + 7, cy - 1.1 * s);
        disc(ctx, X(-2 * h), cy, 7, C.c4); tag(ctx, 'z = hλ', X(-2 * h), cy - 15, C.c4, 'center');
        var e = 1e-9, m = a < e ? 'zero after one step' : Math.abs(a - 1) < e ? 'bounded oscillation, no decay' : a > 1 ? '<span class="bad">unstable: |x| grows without bound</span>' : R > 0 ? 'monotonic decay' : 'alternating decay';
        out.innerHTML = 'R = 1 − 2h = ' + (a < e ? '0.00' : R.toFixed(2).replace('-', '−')) + ',  |R| = ' + a.toFixed(2) + ':  ' + m;
      });
      sl = ui.slider('step h', 0.05, 1.5, 0.05, h, function (v) { h = v; go(); });
      ui.buttons(['Reset'], function () { h = 0.2; sl.set(h); go(); });
      out = ui.read(); keysBack(box); panel2(box, '1fr auto 1.3fr'); go();
    }
  };

  W.odecompare = {
    tag: 'Interactive', title: 'Four methods on x′ = −2x',
    hint: 'Select the methods and the step size. Left: solutions. Right: absolute errors on a logarithmic scale.',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var h = 0.2, T = 3, on = [1, 1, 1, 1], out, sl, bt;
      function paint() { [].forEach.call(bt.children, function (b, i) { var c = i < 4 && on[i] ? css(ODEM[i][2]) : ''; b.style.background = c; b.style.borderColor = c; b.style.color = c ? '#fff' : ''; if (i < 4) b.setAttribute('aria-pressed', !!on[i]); }); }
      var go = DeckChart(box, function (ctx, W, H, C) {
        if (W < 50 || !out) return;
        var w = W / 2, runs = ODEM.map(function (m) { return odeRun(m[0], [[-2]], [1], h, T).map(function (s, i) { return [i * h, s[0]]; }); });
        var F = frame(ctx, w, H, 0, T, on[0] && h > 0.5 + 1e-9 ? -1 : -0.1, 1.1, C, 't', '');
        plot(ctx, function () { return 0; }, 0, T, F, C.axis, 1, null, 2); plot(ctx, decay, 0, T, F, C.ink, 2.8);
        ctx.save(); ctx.translate(w, 0);
        var G = frame(ctx, w, H, 0, T, -9, 1, C, 't', '');
        ctx.fillStyle = C.bg; ctx.fillRect(0, 0, 39, H - 24);                // powers of ten replace the plain numbers of the vertical axis
        ctx.font = '13px "Noto Sans", sans-serif'; ctx.textAlign = 'right';
        for (var k = -8; k <= 0; k += 2) { ctx.strokeStyle = C.grid; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(G.X(0), G.Y(k)); ctx.lineTo(G.X(T), G.Y(k)); ctx.stroke(); ctx.fillStyle = C.muted; ctx.fillText('10' + ['⁰', '⁻²', '⁻⁴', '⁻⁶', '⁻⁸'][-k / 2], 35, G.Y(k) + 5); }
        ctx.restore();
        ODEM.forEach(function (m, j) {
          if (!on[j]) return;
          poly(ctx, F, runs[j], css(m[2]), 1.8, 3.6);
          ctx.save(); ctx.translate(w, 0); ctx.beginPath(); ctx.rect.apply(ctx, G.box); ctx.clip();
          poly(ctx, G, runs[j].slice(1).map(function (p) { return [p[0], Math.log(Math.abs(p[1] - decay(p[0]))) / Math.LN10]; }), css(m[2]), 1.8, 3.2); ctx.restore();
        });
        tag(ctx, 'exact (dark) and xₙ', w - 24, 34, C.ink, 'right'); tag(ctx, '|x(tₙ) − xₙ|', W - 24, 34, C.ink, 'right');
        out.textContent = 'largest error:  ' + ODEM.map(function (m, j) { return on[j] ? m[1] + ' ' + Math.max.apply(null, runs[j].map(function (p) { return Math.abs(p[1] - decay(p[0])); })).toExponential(1) : ''; }).filter(Boolean).join(',  ');
      });
      sl = ui.slider('step h', 0.05, 1, 0.05, h, function (v) { h = v; go(); });
      bt = ui.buttons(ODEM.map(function (m) { return m[1]; }).concat('Reset'), function (i) { if (i < 4) on[i] = 1 - on[i]; else { on = [1, 1, 1, 1]; h = 0.2; sl.set(h); } paint(); go(); }).el;
      out = ui.read(); keysBack(box); panel2(box, '1fr auto'); out.style.gridColumn = '1 / -1'; paint(); go();
    }
  };

  // m = 1 kg, k = 4 N/m, x(0) = 1 m, v(0) = 0. The mass, the curve and the phase point all show the same computed state z_n.
  W.oscstep = {
    tag: 'Interactive', title: 'Computed motion of the mass-spring-damper system',
    hint: 'Choose a method, h and c, then press Play. The mass, x(t) and the phase plane show the same computed state.',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var K = 4, T = 12, LIM = 3, M = ['FE', 'BE', 'RK4'], NM = [ODEM[0], ODEM[1], ODEM[3]], def = [0, 0.1, 0.4], p = def.slice(), pl, out, sh, sc, mb, run;
      function calc() { run = odeRun(M[p[0]], [[0, 1], [-K, -p[2]]], [1, 0], p[1], T, function (s) { return Math.abs(s[0]) > LIM || Math.abs(s[1]) > 2 * LIM; }); }
      function exact(t) { var a = p[2] / 2, w = Math.sqrt(K - a * a), E = Math.exp(-a * t); return [E * (Math.cos(w * t) + a / w * Math.sin(w * t)), -E * K / w * Math.sin(w * t)]; }
      function end() { return (run.length - 1) * p[1]; }
      var go = DeckChart(box, function (ctx, W, H, C) {
        if (W < 50 || !pl) return;
        var h = p[1], n = Math.min(run.length - 1, Math.floor(pl.time() / h + 1e-6)), s = run[n], col = css(NM[p[0]][2]);
        var lim = 1.1 * run.reduce(function (q, z) { return Math.max(q, Math.abs(z[0]), Math.abs(z[1]) / 2); }, 1);   // the axes hold the whole run
        var w = W - H - 6, a = 84, u = a / lim, y0 = 44, wall = 40, xe = 350, xm = xe + u * s[0], yS = 26, yD = 66;
        ctx.strokeStyle = C.muted; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(wall, 8); ctx.lineTo(wall, 88); ctx.lineTo(560, 88); ctx.stroke();
        zig(ctx, wall, xm, yS, C.muted);
        ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(wall, yD); ctx.lineTo(60, yD); ctx.moveTo(250, yD - 11); ctx.lineTo(60, yD - 11); ctx.lineTo(60, yD + 11); ctx.lineTo(250, yD + 11);   // cylinder fixed to the wall
        ctx.moveTo(xm - 195, yD - 8); ctx.lineTo(xm - 195, yD + 8); ctx.moveTo(xm - 195, yD); ctx.lineTo(xm, yD); ctx.stroke();                                                        // piston and rod fixed to the mass
        ctx.fillStyle = mix(C.bg, col, 0.12); ctx.strokeStyle = col; ctx.fillRect(xm, 10, 64, 76); ctx.strokeRect(xm, 10, 64, 76); tag(ctx, 'm', xm + 32, y0 + 10, col, 'center');
        ctx.save(); ctx.strokeStyle = C.muted; ctx.lineWidth = 1.2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(xe + 32, 0); ctx.lineTo(xe + 32, 98); ctx.stroke(); ctx.restore();
        ctx.save(); ctx.translate(0, 98);
        var F = frame(ctx, w, H - 98, 0, T, -lim, lim, C, 't [s]', '');
        plot(ctx, function () { return 0; }, 0, T, F, C.axis, 1, null, 2); plot(ctx, function (t) { return exact(t)[0]; }, 0, T, F, alpha(C.ink, 0.45), 2, null, 500);
        poly(ctx, F, run.slice(0, n + 1).map(function (z, i) { return [i * h, z[0]]; }), col, 2.2); disc(ctx, F.X(n * h), F.Y(s[0]), 6, C.c4);
        tag(ctx, 'exact', w - 12, 2, alpha(C.ink, 0.6), 'right'); tag(ctx, NM[p[0]][1], w - 66, 2, col, 'right'); tag(ctx, 'x [m]', w - 12, -22, C.muted, 'right'); ctx.restore();
        ctx.save(); ctx.translate(w + 6, 0);
        var G = frame(ctx, H, H, -lim, lim, -2 * lim, 2 * lim, C, 'x [m]', '');
        ctx.strokeStyle = C.axis; ctx.beginPath(); ctx.moveTo(G.X(0), G.Y(2 * lim)); ctx.lineTo(G.X(0), G.Y(-2 * lim)); ctx.moveTo(G.X(-lim), G.Y(0)); ctx.lineTo(G.X(lim), G.Y(0)); ctx.stroke();
        var e = []; for (var i = 0; i <= 400; i++) e.push(exact(T * i / 400)); poly(ctx, G, e, alpha(C.ink, 0.45), 1.6);
        poly(ctx, G, run.slice(0, n + 1), col, 2); disc(ctx, G.X(s[0]), G.Y(s[1]), 6, C.c4); tag(ctx, 'v [m/s]', 50, 32, C.muted); ctx.restore();
        var stopped = end() < T - h - 1e-9;
        out.innerHTML = 't = ' + (n * h).toFixed(2) + ' s,  x = ' + f3(s[0]).replace('-', '−') + ' m,  v = ' + f3(s[1]).replace('-', '−') + ' m/s,  E/E₀ = ' + ((s[1] * s[1] + K * s[0] * s[0]) / K).toFixed(3) +
          (stopped ? '   <span class="bad">unstable: run stopped at t = ' + end().toFixed(2) + ' s</span>' : '');
      });
      function change() { calc(); pl.seek(0); }
      mb = ui.buttons(NM.map(function (m) { return m[1]; }), function (i) { p[0] = i; change(); }, 0);
      sh = ui.slider('h [s]', 0.01, 0.5, 0.01, def[1], function (v) { p[1] = v; change(); });
      sc = ui.slider('c [N·s/m]', 0, 1.2, 0.1, def[2], function (v) { p[2] = v; change(); });
      calc(); pl = player(box, ui, 1, end, function () { go(); });
      onReset(box, function () { p = def.slice(); mb.select(0); sh.set(p[1]); sc.set(p[2]); change(); });
      out = ui.read(); panel2(box, 'auto 1fr 1fr auto'); out.style.gridColumn = '1 / -1';
      if (PRINT) pl.seek(end()); else pl.redraw();
    }
  };

  // ================================================ Lecture 3.2: numerical solution of PDEs
  // Rod: u_t = α u_xx, L = 1 m, u = 0 at both ends. ftcs and leap return a new array; the old time level is never overwritten.
  function ftcs(U, r) { return U.map(function (u, i) { return i && i < U.length - 1 ? u + r * (U[i - 1] - 2 * u + U[i + 1]) : u; }); }
  function top(U) { return U.reduce(function (q, u) { return Math.max(q, Math.abs(u)); }, 0); }
  function nodes(N, f) { var a = []; for (var i = 0; i <= N; i++) a.push(i && i < N ? f(i / N) : 0); return a; }
  function sine(x) { return 100 * Math.sin(Math.PI * x); }
  function xy(U) { return U.map(function (u, i) { return [i / (U.length - 1), u]; }); }
  function march(U, r, n, lim) { var p = [U]; while (p.length <= n && top(U) < lim) { U = ftcs(U, r); p.push(U); } return p; }   // ends early on divergence
  function minus(s) { return String(s).replace(/-/g, '−'); }
  function clipTo(ctx, F, f) { ctx.save(); ctx.beginPath(); ctx.rect.apply(ctx, F.box); ctx.clip(); f(); ctx.restore(); }

  W.pdechain = {
    tag: 'Interactive', title: 'Chain of masses and elastic bar',
    hint: 'Change the number of masses. The chain always has the mass and the stiffness of the bar. Both start in the shape sin(πx/L).',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var n = 3, pl, out, sl;                                    // time in periods of the bar
      function ratio() { var a = Math.PI / 2 / (n + 1); return Math.sin(a) / a; }   // ω₁ of the chain / ω₁ of the bar, exact for mᵢ = ρAΔx, kᵢ = EA/Δx
      var go = DeckChart(box, function (ctx, W, H, C) {
        if (W < 50 || !pl) return;
        var t = pl.time(), q = Math.cos(2 * Math.PI * ratio() * t), b = Math.cos(2 * Math.PI * t), y = 44, X = function (v) { return 40 + v * (W - 52); }, amp = 0.035, i, xi, s = Math.min(17, 150 / n), px = X(0);
        ctx.strokeStyle = C.muted; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(X(0), 14); ctx.lineTo(X(0), 74); ctx.moveTo(X(1), 14); ctx.lineTo(X(1), 74); ctx.stroke();
        for (i = 1; i <= n + 1; i++) { xi = i / (n + 1); var c = X(xi + (i <= n ? amp * q * Math.sin(Math.PI * xi) : 0)); zig(ctx, px, i <= n ? c - s : X(1), y, C.muted); if (i <= n) { ctx.fillStyle = mix(C.bg, C.c1, 0.15); ctx.strokeStyle = C.c1; ctx.lineWidth = 2; ctx.fillRect(c - s, y - s, 2 * s, 2 * s); ctx.strokeRect(c - s, y - s, 2 * s, 2 * s); } px = c + s; }
        ctx.save(); ctx.translate(0, 88);
        var F = frame(ctx, W, H - 88, 0, 1, -1.1, 1.1, C, 'x/L', '');
        plot(ctx, function () { return 0; }, 0, 1, F, C.axis, 1, null, 2); plot(ctx, function (x) { return b * Math.sin(Math.PI * x); }, 0, 1, F, C.ink, 2.6);
        poly(ctx, F, nodes(n + 1, function (x) { return q * Math.sin(Math.PI * x); }).map(function (u, j) { return [j / (n + 1), u]; }), C.c1, 1.8, 5);
        tag(ctx, 'bar', W - 24, 34, C.ink, 'right'); tag(ctx, 'chain', W - 66, 34, C.c1, 'right'); ctx.restore();
        out.textContent = 't = ' + t.toFixed(2) + ' periods of the bar\nω₁(chain)/ω₁(bar) = ' + ratio().toFixed(4);
      });
      sl = ui.slider('masses', 1, 20, 1, n, function (v) { n = v; pl.redraw(); }, function (v) { return v; });
      pl = player(box, ui, 0.5, function () { return 8; }, function () { go(); });
      onReset(box, function () { n = 3; sl.set(n); pl.redraw(); });
      out = ui.read(); panel2(box, '1fr auto 1.2fr'); if (PRINT) pl.seek(4); else pl.redraw();
    }
  };

  // u = 100 e^{-απ²t} sin πx + 50 e^{-9απ²t} sin 3πx solves the diffusion equation with α = 0.1 m²/s
  W.pdefield = {
    tag: 'Interactive', title: 'One field, two sections',
    hint: 'Left: the field at the time t₀. Right: the history at the position x₀. The red point is the same value u(x₀, t₀) in both graphs.',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var x0 = 0.3, t0 = 0.1, out, a = 0.1 * Math.PI * Math.PI, P = Math.PI, s1, s2;
      function u(x, t, d) { // d: 0 value, 1 u_x, 2 u_xx, 3 u_t
        var A = 100 * Math.exp(-a * t), B = 50 * Math.exp(-9 * a * t), s = Math.sin(P * x), z = Math.sin(3 * P * x);
        return d === 1 ? P * (A * Math.cos(P * x) + 3 * B * Math.cos(3 * P * x)) : d === 2 ? -P * P * (A * s + 9 * B * z) : d === 3 ? -a * (A * s + 9 * B * z) : A * s + B * z;
      }
      var go = DeckChart(box, function (ctx, W, H, C) {
        if (W < 50 || !out) return;
        var w = W / 2, v = u(x0, t0, 0), F = frame(ctx, w, H, 0, 1, 0, 120, C, 'x [m]', ''), m = u(x0, t0, 1), k = u(x0, t0, 2);
        plot(ctx, function (x) { return u(x, t0, 0); }, 0, 1, F, C.c1, 2.8); plot(ctx, function (x) { return v + m * (x - x0); }, x0 - 0.13, x0 + 0.13, F, C.c2, 2.4);
        plot(ctx, function (x) { return v + m * (x - x0) + k / 2 * (x - x0) * (x - x0); }, x0 - 0.13, x0 + 0.13, F, C.c3, 2.4, [6, 4]); disc(ctx, F.X(x0), F.Y(v), 6, C.c4);
        tag(ctx, 'u(x, t₀)', w - 24, 36, C.c1, 'right'); tag(ctx, 'tangent', w - 24, 58, C.c2, 'right'); tag(ctx, 'parabola', w - 24, 80, C.c3, 'right');
        ctx.save(); ctx.translate(w, 0); var G = frame(ctx, w, H, 0, 1, 0, 120, C, 't [s]', ''), d = u(x0, t0, 3);
        plot(ctx, function (t) { return u(x0, t, 0); }, 0, 1, G, C.c5, 2.8); plot(ctx, function (t) { return v + d * (t - t0); }, Math.max(0, t0 - 0.13), t0 + 0.13, G, C.c2, 2.4); disc(ctx, G.X(t0), G.Y(v), 6, C.c4);
        tag(ctx, 'u(x₀, t)', w - 24, 36, C.c5, 'right'); tag(ctx, 'tangent', w - 24, 58, C.c2, 'right'); ctx.restore();
        out.textContent = minus('u = ' + v.toFixed(1) + ' K,   ∂u/∂x = ' + m.toFixed(0) + ' K/m,   ∂²u/∂x² = ' + k.toFixed(0) + ' K/m²,   ∂u/∂t = ' + d.toFixed(1) + ' K/s');
      });
      s1 = ui.slider('x₀ [m]', 0.05, 0.95, 0.05, x0, function (v) { x0 = v; go(); }); s2 = ui.slider('t₀ [s]', 0, 0.8, 0.02, t0, function (v) { t0 = v; go(); });
      ui.buttons(['Reset'], function () { x0 = 0.3; t0 = 0.1; s1.set(x0); s2.set(t0); go(); });
      out = ui.read(); keysBack(box); panel2(box, '1fr 1fr auto'); out.style.gridColumn = '1 / -1'; go();
    }
  };

  // Steel rod: k = 50 W/(m K), α = 1.3e-5 m²/s, L = 0.1 m, T(0,t) = 100 °C, start and fluid at 20 °C. Backward Euler, half cell at x = L.
  function rodBC(type, p, dt, n) {
    var M = 20, d = 0.1 / M, K = 50, r = 1.3e-5 * dt / d / d, T = [100], out = [], A = [], i, j;
    for (i = 1; i <= M; i++) T.push(20);
    for (i = 0; i <= M; i++) { A.push([]); for (j = 0; j <= M; j++) A[i].push(0); A[i][i] = 1; if (i && i < M) { A[i][i] += 2 * r; A[i][i - 1] = A[i][i + 1] = -r; } }
    if (type) { A[M][M - 1] = -2 * r; A[M][M] += 2 * r + (type === 2 ? 2 * r * d * p / K : 0); }
    for (j = 0; j < n; j++) { var b = T.slice(); if (type === 0) b[M] = p; else b[M] -= 2 * r * d / K * (type === 1 ? p : -p * 20); T = solve(A, b); out.push(T); }
    return out;
  }
  function rodSteady(type, p) { var q = type === 0 ? 50 * (100 - p) / 0.1 : type === 1 ? p : p ? 80 / (0.1 / 50 + 1 / p) : 0; return function (x) { return 100 - q * x / 50; }; }
  W.pdebc = {
    tag: 'Interactive', title: 'Right end of a steel rod',
    hint: 'The left end is held at 100 °C and the rod starts at 20 °C. Choose the condition at x = L. Curves: 10, 60, 180 s and the steady state (dashed).',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var B = [['Dirichlet', 'T(L)', 0, 150, 10, 40, ' °C', 1], ['Neumann', 'qₙ', -40, 40, 5, 0, ' kW/m²', 1000], ['Robin', 'h_c', 0, 2000, 100, 500, ' W/(m²K)', 1]], k = 0, v = [40, 0, 500], out, sl = [], mb;
      var go = DeckChart(box, function (ctx, W, H, C) {
        if (W < 50 || !out) return;
        var p = v[k] * B[k][7], F = frame(ctx, W, H, 0, 0.1, 0, 200, C, 'x [m]', ''), R = rodBC(k, p, 2, 90), S = rodSteady(k, p);
        [[5, 0.35], [30, 0.6], [90, 1]].forEach(function (q) { poly(ctx, F, R[q[0] - 1].map(function (T, i) { return [i * 0.005, T]; }), alpha(C.c1, q[1]), 2.6); });
        plot(ctx, S, 0, 0.1, F, C.ink, 2.2, [7, 5]); disc(ctx, F.X(0), F.Y(100), 6, C.ink); disc(ctx, F.X(0.1), F.Y(S(0.1)), 6, C.c4);
        tag(ctx, 'T [°C]', 52, 34, C.muted); tag(ctx, 'steady state (dashed)', W - 24, 36, C.ink, 'right'); tag(ctx, '10, 60, 180 s', W - 24, 58, C.c1, 'right');
        var qL = 50 * (S(0) - S(0.1)) / 0.1, dir = Math.abs(qL) < 1 ? 'no heat flow at x = L' : qL > 0 ? 'heat leaves at x = L' : 'heat enters at x = L';
        out.textContent = minus(['T = ' + v[0] + ' °C', '−k ∂T/∂n = ' + v[1] + ' kW/m²', '−k ∂T/∂n = h_c (T − T∞),  T∞ = 20 °C'][k] + '\nsteady: T(L) = ' + S(0.1).toFixed(1) + ' °C,  qₙ = ' + (qL / 1000).toFixed(1) + ' kW/m²,  ' + dir);
      });
      function pick() { sl.forEach(function (s, i) { s.row.style.display = i === k ? '' : 'none'; }); go(); }
      mb = ui.buttons(['Dirichlet', 'Neumann', 'Robin'], function (i) { k = i; pick(); }, 0);
      B.forEach(function (b, i) { var n = box.querySelectorAll('.row').length; var s = ui.slider(b[1], b[2], b[3], b[4], b[5], function (x) { v[i] = x; go(); }, function (x) { return minus(x) + b[6]; }); s.row = box.querySelectorAll('.viz-panel .row')[n]; sl.push(s); });
      ui.buttons(['Reset'], function () { v = [40, 0, 500]; sl.forEach(function (s, i) { s.set(v[i]); }); k = 0; mb.select(0); pick(); });
      out = ui.read(); keysBack(box); panel2(box, 'auto 1fr auto'); out.style.gridColumn = '1 / -1';
      if (PRINT) { k = 2; mb.select(2); } pick();
    }
  };

  W.pdegrid = {
    tag: 'Interactive', title: 'Nodal values of a given field',
    hint: 'Change the number of intervals N. The values are taken from the known function; no equation is solved here.',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var N = 4, out, sl;
      var go = DeckChart(box, function (ctx, W, H, C) {
        if (W < 50 || !out) return;
        var F = frame(ctx, W, H, 0, 1, 0, 110, C, 'x [m]', ''), U = nodes(N, sine), e = 0, i;
        for (i = 0; i <= 4000; i++) { var x = i / 4000, j = Math.min(N - 1, Math.floor(x * N)), s = x * N - j; e = Math.max(e, Math.abs(sine(x) - U[j] * (1 - s) - U[j + 1] * s)); }
        U.forEach(function (u, q) { ctx.strokeStyle = C.grid; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(F.X(q / N), F.Y(0)); ctx.lineTo(F.X(q / N), F.Y(u)); ctx.stroke(); });
        plot(ctx, sine, 0, 1, F, C.ink, 2.6); poly(ctx, F, xy(U), C.c1, 2.2, 5);
        tag(ctx, 'u(x) [K]', W - 24, 36, C.ink, 'right'); tag(ctx, 'nodal values, joined linearly', W - 24, 58, C.c1, 'right');
        out.textContent = 'Δx = ' + (1 / N).toFixed(4) + ' m,  ' + (N + 1) + ' nodes,  ' + (N - 1) + ' interior\nlargest interpolation error = ' + e.toFixed(2) + ' K';
      });
      sl = ui.slider('intervals N', 2, 32, 1, N, function (v) { N = v; go(); }, function (v) { return v; });
      ui.buttons(['Reset'], function () { N = 4; sl.set(N); go(); }); out = ui.read(); keysBack(box); panel2(box, '1fr auto 1.2fr'); go();
    }
  };

  W.pdediff = {
    tag: 'Interactive', title: 'Forward Euler solution of the diffusion equation',
    hint: 'Move through the time steps. Orange: numerical values. Dark: exact solution. Gray: initial field.',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var d = [8, 0.05, 0.1], p = d.slice(), T = 2, run, pl, out, s = [];
      function r() { return p[2] * p[1] * p[0] * p[0]; }
      function calc() { run = march(nodes(p[0], sine), r(), Math.floor(T / p[1] + 1e-9), 1000); }
      function end() { return run.length - 1; }
      var go = DeckChart(box, function (ctx, W, H, C) {
        if (W < 50 || !pl) return;
        var n = Math.min(end(), Math.floor(pl.time() + 1e-6)), t = n * p[1], q = Math.exp(-p[2] * Math.PI * Math.PI * t), U = run[n], bad = top(U) > 110, F = frame(ctx, W, H, 0, 1, bad ? -Math.ceil(top(U) * 1.05) : 0, bad ? Math.ceil(top(U) * 1.05) : 110, C, 'x [m]', '');
        plot(ctx, sine, 0, 1, F, C.axis, 2); plot(ctx, function (x) { return q * sine(x); }, 0, 1, F, C.ink, 2.6); poly(ctx, F, xy(U), C.c2, 1.8, 5);
        disc(ctx, F.X(0), F.Y(0), 6, C.c1); disc(ctx, F.X(1), F.Y(0), 6, C.c1);
        tag(ctx, 'exact u(x, t) [K]', W - 24, 36, C.ink, 'right'); tag(ctx, 'numerical', W - 24, 58, C.c2, 'right'); tag(ctx, 'initial', W - 24, 80, C.muted, 'right'); if (!bad) tag(ctx, 'end nodes: u = 0', F.X(0.5), F.Y(0) - 10, C.c1, 'center');
        var e = top(U.map(function (u, i) { return u - q * (i && i < p[0] ? sine(i / p[0]) : 0); }));
        out.innerHTML = 'n = ' + n + ',  t = ' + t.toFixed(3) + ' s,  Δx = ' + (1 / p[0]).toFixed(4) + ' m,  r = αΔt/Δx² = ' + r().toFixed(3) + ',  largest error = ' + (e < 1000 ? e.toFixed(3) : e.toExponential(1)) + ' K' +
          (n === end() && n < Math.floor(T / p[1] + 1e-9) ? '   <span class="bad">unstable: run stopped at t = ' + (end() * p[1]).toFixed(3) + ' s</span>' : '');
      });
      function change() { calc(); pl.seek(0); }
      [['N', 4, 20, 1, 0], ['Δt [s]', 0.01, 0.1, 0.005, 3], ['α [m²/s]', 0.02, 0.2, 0.02, 2]].forEach(function (a, i) { s.push(ui.slider(a[0], a[1], a[2], a[3], p[i], function (v) { p[i] = v; change(); }, function (v) { return v.toFixed(a[4]); })); });
      ui.buttons(['‹ Previous', 'Next ›'], function (i) { pl.seek(Math.max(0, Math.min(end(), Math.floor(pl.time() + 1e-6) + (i ? 1 : -1)))); });
      calc(); pl = player(box, ui, 6, end, function () { go(); });
      onReset(box, function () { p = d.slice(); s.forEach(function (q, i) { q.set(p[i]); }); change(); });
      out = ui.read(); panel2(box, '1fr 1fr 1fr auto auto'); out.style.gridColumn = '1 / -1'; if (PRINT) pl.seek(10); else pl.redraw();
    }
  };

  // N = 20, α = 0.1 m²/s; initial field 100 sin(πx) + 1·sin(19πx): the second term is the highest mode of the grid
  W.pdestab = {
    tag: 'Interactive', title: 'Diffusion number and stability',
    hint: 'The initial field contains a zigzag of amplitude 1 K. Choose r and press Play. The scheme decides whether the zigzag decays or grows.',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var N = 20, rs = [0.25, 0.5, 0.6], k = 2, run, pl, out, mb, M = 40;
      function calc() { run = march(nodes(N, function (x) { return sine(x) + Math.sin((N - 1) * Math.PI * x); }), rs[k], M, 300); }
      function end() { return run.length - 1; }
      var go = DeckChart(box, function (ctx, W, H, C) {
        if (W < 50 || !pl) return;
        var n = Math.min(end(), Math.floor(pl.time() + 1e-6)), dt = rs[k] / N / N / 0.1, t = n * dt, q = Math.exp(-0.1 * Math.PI * Math.PI * t), U = run[n], L = Math.max(150, Math.ceil(top(U) * 1.05)), F = frame(ctx, W, H, 0, 1, top(U) > 125 ? -L : -20, L, C, 'x [m]', '');
        plot(ctx, function () { return 0; }, 0, 1, F, C.axis, 1, null, 2); plot(ctx, function (x) { return q * sine(x); }, 0, 1, F, C.ink, 2.6); poly(ctx, F, xy(U), C.c2, 1.8, 4.5);
        tag(ctx, 'exact, without the zigzag', W - 24, 36, C.ink, 'right'); tag(ctx, 'Forward Euler', W - 24, 58, C.c2, 'right');
        var e = top(U.map(function (u, i) { return u - q * (i && i < N ? sine(i / N) : 0); })), g = 1 - 4 * rs[k] * Math.pow(Math.sin((N - 1) * Math.PI / 2 / N), 2);
        out.innerHTML = minus('n = ' + n + ',  t = ' + t.toFixed(3) + ' s,  factor of the zigzag G = ' + g.toFixed(3) + ',  largest error = ' + e.toFixed(2) + ' K') + (n === end() && n < M ? '   <span class="bad">unstable: run stopped at n = ' + end() + '</span>' : '');
      });
      mb = ui.buttons(['r = 0.25', 'r = 0.50', 'r = 0.60'], function (i) { k = i; calc(); pl.seek(0); }, k);
      calc(); pl = player(box, ui, 6, end, function () { go(); });
      onReset(box, function () { k = 2; mb.select(k); calc(); pl.seek(0); });
      out = ui.read(); panel2(box, 'auto auto 1fr'); if (PRINT) pl.seek(12); else pl.redraw();
    }
  };

  // Plate 1.5 m × 1 m, α = 0.1 m²/s, h = 1/16 m, αΔt/h² = 0.2; edges at u = 0; u(x,y,0) = 100 sin(πx/1.5) sin(πy)
  function plate(n) {
    var X = 24, Y = 16, r = 0.2, U = [], i, j, p; for (j = 0; j <= Y; j++) { U.push([]); for (i = 0; i <= X; i++) U[j].push(i && j && i < X && j < Y ? 100 * Math.sin(Math.PI * i / X) * Math.sin(Math.PI * j / Y) : 0); }
    p = [U];
    while (p.length <= n) { U = p[p.length - 1]; p.push(U.map(function (w, b) { return w.map(function (u, a) { return a && b && a < X && b < Y ? u + r * (w[a - 1] + w[a + 1] + U[b - 1][a] + U[b + 1][a] - 4 * u) : 0; }); })); }
    return p;
  }
  var VIR = ['#440154', '#472d7b', '#3b528b', '#2c728e', '#21918c', '#28ae80', '#5ec962', '#addc30', '#fde725'];
  function viridis(v) { v = Math.max(0, Math.min(1, v)) * 8; var i = Math.min(7, Math.floor(v)); return mix(VIR[i], VIR[i + 1], v - i); }
  W.pdeplate = {
    tag: 'Interactive', title: 'Cooling of a plate',
    hint: 'Each cell shows one computed nodal value. The color scale stays fixed at 0 to 100 K.',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var dt = 0.2 / 256 / 0.1, M = 128, run = plate(M), pl, out;
      var go = DeckChart(box, function (ctx, W, H, C) {
        if (W < 50 || !pl) return;
        var n = Math.floor(pl.time() + 1e-6), U = run[n], h = (H - 34) / 17, x0 = 46, y0 = 8, i, j, e = 0, f = Math.exp(-0.1 * Math.PI * Math.PI * (1 / 2.25 + 1) * n * dt);
        for (j = 0; j <= 16; j++) for (i = 0; i <= 24; i++) { ctx.fillStyle = viridis(U[j][i] / 100); ctx.fillRect(x0 + i * h, y0 + (16 - j) * h, h + 0.6, h + 0.6); e = Math.max(e, Math.abs(U[j][i] - (i % 24 && j % 16 ? 100 * f * Math.sin(Math.PI * i / 24) * Math.sin(Math.PI * j / 16) : 0))); }
        var y1 = y0 + 17 * h, xb = x0 + 25 * h + 22, k; tag(ctx, 'x', x0 + 12.5 * h, y1 + 20, C.muted, 'center'); tag(ctx, 'y', 24, y0 + 8.5 * h, C.muted, 'center');
        for (k = 0; k < 100; k++) { ctx.fillStyle = viridis(k / 99); ctx.fillRect(xb, y1 - (k + 1) * (y1 - y0) / 100, 18, (y1 - y0) / 100 + 0.7); }
        ctx.font = '15px "Noto Sans", sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = C.muted; ctx.fillText('100 K', xb + 24, y0 + 13); ctx.fillText('50', xb + 24, (y0 + y1) / 2 + 5); ctx.fillText('0', xb + 24, y1);
        var gx = xb + 82; ctx.save(); ctx.translate(gx, 0); var G = frame(ctx, W - gx, H, 0, 1, 0, 110, C, 't [s]', '');
        plot(ctx, function (t) { return 100 * Math.exp(-0.1 * Math.PI * Math.PI * (1 / 2.25 + 1) * t); }, 0, 1, G, C.ink, 2.4);
        for (k = 0; k <= n; k += 8) disc(ctx, G.X(k * dt), G.Y(run[k][8][12]), 4, C.c2); disc(ctx, G.X(n * dt), G.Y(U[8][12]), 6, C.c4);
        tag(ctx, 'center: exact', W - gx - 22, 36, C.ink, 'right'); tag(ctx, 'numerical', W - gx - 22, 58, C.c2, 'right'); ctx.restore();
        out.textContent = 't = ' + (n * dt).toFixed(3) + ' s,  center ' + U[8][12].toFixed(2) + ' K,  exact ' + (100 * f).toFixed(2) + ' K,  largest error ' + e.toFixed(3) + ' K';
      });
      pl = player(box, ui, 24, function () { return M; }, function () { go(); });
      out = ui.read(); panel2(box, 'auto 1fr'); if (PRINT) pl.seek(48); else pl.redraw();
    }
  };

  // ================================================ Lecture 3.3: finite difference method
  var SUBS = '₀₁₂₃₄₅₆₇₈₉';
  function subs(k) { return String(k).replace(/\d/g, function (d) { return SUBS[+d]; }); }
  function sci(v) { return v === 0 ? '0' : v.toExponential(2).replace(/e([+-])(\d+)/, function (m, s, d) { return '·10' + (s === '-' ? '⁻' : '') + d.replace(/\d/g, function (c) { return '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]; }); }); }
  // Weights c_j with u^(m)(x) ≈ h^(−m) Σ c_j u(x + jh): Σ c_j j^k = 0 for k ≠ m, m! for k = m. p: order, K: first error constant (E ≈ K h^p u^(m+p)).
  function fdWeights(js, m) {
    var n = js.length, A = [], b = [], k, f = 1, s, c;
    for (k = 0; k < n; k++) { A.push(js.map(function (j) { return Math.pow(j, k); })); b.push(k === m ? (m === 2 ? 2 : 1) : 0); }
    c = solve(A, b); k = n;
    do { s = js.reduce(function (q, j, i) { return q + c[i] * Math.pow(j, k); }, 0); k++; } while (Math.abs(s) < 1e-9);
    for (var i = 2; i < k; i++) f *= i;
    return { c: c, p: k - 1 - m, K: s / f };
  }
  // −u'' = f, u(0) = g0, u(1) = g1: assembles −U_{i−1} + 2U_i − U_{i+1} = h² f_i and solves it by elimination on the three diagonals
  function poisson1(N, f, g0, g1) {
    var h = 1 / N, d = [], b = [], U = [g0], i, q, r = 0;
    for (i = 1; i < N; i++) { d.push(2); b.push(h * h * f(i * h) + (i === 1 ? g0 : 0) + (i === N - 1 ? g1 : 0)); }
    var a = d.slice(), y = b.slice(); for (i = 1; i < N - 1; i++) { q = -1 / a[i - 1]; a[i] += q; y[i] -= q * y[i - 1]; }
    var x = new Array(N - 1); for (i = N - 2; i >= 0; i--) x[i] = (y[i] + (i < N - 2 ? x[i + 1] : 0)) / a[i];
    for (i = 0; i < N - 1; i++) r = Math.max(r, Math.abs(2 * x[i] - (i ? x[i - 1] : 0) - (i < N - 2 ? x[i + 1] : 0) - b[i]));
    return { U: U.concat(x, [g1]), res: r };
  }
  // −∇²u = f on the unit square, u = 0 on the edges. Conjugate gradients with the five-point formula; no matrix is stored. U[j][i] ≈ u(x_i, y_j).
  function poisson2(N, f) {
    var n = N + 1, b = new Float64Array(n * n), x = new Float64Array(n * n), i, j, k, it = 0;
    function A(v) { var w = new Float64Array(n * n); for (j = 1; j < N; j++) for (i = 1; i < N; i++) { k = j * n + i; w[k] = 4 * v[k] - v[k - 1] - v[k + 1] - v[k - n] - v[k + n]; } return w; }
    function dot(u, v) { var s = 0; for (k = 0; k < u.length; k++) s += u[k] * v[k]; return s; }
    for (j = 1; j < N; j++) for (i = 1; i < N; i++) b[j * n + i] = f(i / N, j / N) / N / N;
    var r = b.slice(), p = r.slice(), rr = dot(r, r), stop = 1e-28 * rr;
    while (rr > stop && it++ < 20 * N) { var q = A(p), a = rr / dot(p, q), old = rr; for (k = 0; k < x.length; k++) { x[k] += a * p[k]; r[k] -= a * q[k]; } rr = dot(r, r); for (k = 0; k < x.length; k++) p[k] = r[k] + rr / old * p[k]; }
    var z = A(x), res = 0, U = []; for (k = 0; k < x.length; k++) res = Math.max(res, Math.abs(z[k] - b[k]));
    for (j = 0; j < n; j++) U.push(Array.from(x.subarray(j * n, j * n + n)));
    return { U: U, res: res };
  }
  function sinpi(x) { return Math.sin(Math.PI * x); }

  W.fdderiv = {
    tag: 'Interactive', title: 'Tangent and secant',
    hint: 'u(x) = sin x. Choose the formula, move the node and reduce h. The secant turns toward the tangent.',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var x0 = 1, h = 0.6, k = 0, out, s1, s2, mb, name = ['forward', 'backward', 'central'], S = Math.sin;
      var go = DeckChart(box, function (ctx, W, H, C) {
        if (W < 50 || !out) return;
        var a = k === 0 ? x0 : x0 - h, b = k === 1 ? x0 : x0 + h, d = (S(b) - S(a)) / (b - a), e = Math.cos(x0), F = frame(ctx, W, H, -1, 4, -1.2, 1.7, C, 'x', '');
        plot(ctx, function () { return 0; }, -1, 4, F, C.axis, 1, null, 2);
        [a, x0, b].forEach(function (x) { ctx.strokeStyle = C.grid; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(F.X(x), F.Y(0)); ctx.lineTo(F.X(x), F.Y(S(x))); ctx.stroke(); });
        plot(ctx, S, -1, 4, F, C.ink, 2.8);
        plot(ctx, function (x) { return S(x0) + e * (x - x0); }, x0 - 1.1, x0 + 1.1, F, C.c4, 2.6);
        plot(ctx, function (x) { return S(a) + d * (x - a); }, a - 0.45, b + 0.45, F, C.c1, 2.6);
        disc(ctx, F.X(a), F.Y(S(a)), 5.5, C.c1); disc(ctx, F.X(b), F.Y(S(b)), 5.5, C.c1); disc(ctx, F.X(x0), F.Y(S(x0)), 6, C.c4);
        tag(ctx, 'u(x) = sin x', W - 24, 36, C.ink, 'right'); tag(ctx, 'tangent', W - 24, 58, C.c4, 'right'); tag(ctx, name[k] + ' secant', W - 24, 80, C.c1, 'right');
        out.textContent = minus('exact u′ = ' + e.toFixed(6) + ',  ' + name[k] + ' = ' + d.toFixed(6) + ',  |E| = ' + Math.abs(d - e).toFixed(6));
      });
      s1 = ui.slider('xᵢ', 0, 3, 0.05, x0, function (v) { x0 = v; go(); }); s2 = ui.slider('h', 0.01, 1, 0.01, h, function (v) { h = v; go(); });
      mb = ui.buttons(['Forward', 'Backward', 'Central'], function (i) { k = i; go(); }, 0);
      ui.buttons(['Reset'], function () { x0 = 1; h = 0.6; k = 0; s1.set(x0); s2.set(h); mb.select(0); go(); });
      out = ui.read(); keysBack(box); panel2(box, '1fr 1fr auto auto'); out.style.gridColumn = '1 / -1'; go();
    }
  };

  W.fdcurv = {
    tag: 'Interactive', title: 'Parabola through three nodes',
    hint: 'u(x) = sin x. The second difference is the second derivative of the parabola through the three nodal values.',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var q = 6, h = 0.8, out, s1, s2, S = Math.sin;
      var go = DeckChart(box, function (ctx, W, H, C) {
        if (W < 50 || !out) return;
        var x = q * Math.PI / 12, L = S(x - h), M = S(x), R = S(x + h), dp = (R - M) / h, dm = (M - L) / h, d2 = (dp - dm) / h, F = frame(ctx, W, H, 0, 6.28, -1.5, 1.5, C, 'x', '');
        plot(ctx, function () { return 0; }, 0, 6.28, F, C.axis, 1, null, 2); plot(ctx, S, 0, 6.28, F, C.ink, 2.8);
        plot(ctx, function (z) { z -= x; return M + (R - L) / 2 / h * z + d2 / 2 * z * z; }, x - 1.35 * h, x + 1.35 * h, F, C.c5, 2.8);
        poly(ctx, F, [[x - h, L], [x, M], [x + h, R]], C.c2, 1.8, 5.5); disc(ctx, F.X(x), F.Y(M), 6.5, C.c4);
        tag(ctx, 'u(x) = sin x', W - 24, 36, C.ink, 'right'); tag(ctx, 'parabola', W - 24, 58, C.c5, 'right'); tag(ctx, 'secants', W - 24, 80, C.c2, 'right');
        var z = function (v) { return Math.abs(v) < 5e-7 ? 0 : v; };
        out.textContent = minus('slopes: left ' + dm.toFixed(4) + ', right ' + dp.toFixed(4) + '\nD²u = (right − left)/h = ' + z(d2).toFixed(6) + ',  exact u″ = ' + z(-M).toFixed(6) + ',  ' + (z(d2) > 0 ? 'positive: slope increases' : z(d2) < 0 ? 'negative: slope decreases' : 'zero'));
      });
      s1 = ui.slider('xᵢ', 4, 20, 1, q, function (v) { q = v; go(); }, function (v) { return (v / 12).toFixed(2) + 'π'; }); s2 = ui.slider('h', 0.05, 1, 0.05, h, function (v) { h = v; go(); });
      ui.buttons(['Reset'], function () { q = 6; h = 0.8; s1.set(q); s2.set(h); go(); });
      out = ui.read(); keysBack(box); panel2(box, '1fr 1fr auto'); out.style.gridColumn = '1 / -1'; go();
    }
  };

  W.fdstencil = {
    tag: 'Interactive', title: 'Weights from the moment conditions',
    hint: 'The weights are computed for each choice. Below: measured error for u = sin x at x = 1, on logarithmic axes.',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var v = [0, 1, 1], PT = [2, 3, 5], out, g = [];              // derivative, type, points
      function js() { var n = PT[v[2]], a = v[1] === 0 ? 1 - n : v[1] === 1 ? -(n - 1) / 2 : 0, r = []; for (var i = 0; i < n; i++) r.push(a + i); return r; }
      function bad(t, d, p) { return p === 0 && (d === 1 || t === 1); } // two points: no second derivative, no centered stencil
      var go = DeckChart(box, function (ctx, W, H, C) {
        if (W < 50 || !out) return;
        var J = js(), m = v[0] + 1, w = fdWeights(J, m), den = [1, 2, 12].filter(function (d) { return w.c.every(function (c) { return Math.abs(c * d - Math.round(c * d)) < 1e-9; }); })[0], X = function (j) { return W / 2 + j * (W - 120) / 8; }, y = 62, I = w.c.map(function (c) { return Math.round(c * den); });
        ctx.strokeStyle = C.grid; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(-4) - 24, y); ctx.lineTo(X(4) + 24, y); ctx.stroke(); ctx.textAlign = 'center';
        for (var j = -4; j <= 4; j++) { var i = J.indexOf(j); tag(ctx, j ? 'i' + minus(j > 0 ? '+' + j : j) : 'i', X(j), 22, j ? C.muted : C.c4, 'center'); if (i < 0) disc(ctx, X(j), y, 4, C.axis); else { disc(ctx, X(j), y, 22, C.bg, j ? C.c1 : C.c4); tag(ctx, minus(I[i]), X(j), y + 6, j ? C.c1 : C.c4, 'center'); } }
        ctx.save(); ctx.translate(0, 92); var F = frame(ctx, W, H - 92, -2, -0.5, -9, 1, C, 'log₁₀ h', ''), P = [];
        for (var q = -2; q <= -0.49; q += 0.125) { var h = Math.pow(10, q), s = 0; J.forEach(function (a, i2) { s += w.c[i2] * Math.sin(1 + a * h); }); P.push([q, Math.log(Math.abs(s / Math.pow(h, m) - (m === 1 ? Math.cos(1) : -Math.sin(1)))) / Math.LN10]); }
        plot(ctx, function (q2) { return P[P.length - 1][1] + 0.6 + w.p * (q2 + 0.5); }, -2, -0.5, F, C.axis, 2, [6, 5]); clipTo(ctx, F, function () { poly(ctx, F, P, C.c2, 1.8, 4); });
        tag(ctx, 'log₁₀ |E|', 52, 34, C.muted); tag(ctx, 'measured', W - 24, H - 92 - 68, C.c2, 'right'); tag(ctx, 'slope ' + w.p, W - 24, H - 92 - 46, C.muted, 'right'); ctx.restore();
        var t = J.map(function (a, i3) { var c = I[i3]; return c ? (c < 0 ? ' − ' : ' + ') + (Math.abs(c) === 1 ? '' : Math.abs(c)) + 'u(' + (a ? 'x' + minus(a > 0 ? '+' : '-') + (Math.abs(a) > 1 ? Math.abs(a) : '') + 'h' : 'x') + ')' : ''; }).join('').replace(/^ \+ /, '').replace(/^ − /, '−');
        out.textContent = 'u' + (m === 1 ? '′' : '″') + '(x) ≈ [' + t + '] / ' + (den === 1 ? 'h' + (m === 2 ? '²' : '') : '(' + den + 'h' + (m === 2 ? '²' : '') + ')') + '     order ' + w.p;
      });
      function set(r, i) { v[r] = i; if (bad(v[1], v[0], v[2])) { v[2] = 1; g[2].select(1); } lock(); go(); }
      function lock() { g[2].el.firstChild.disabled = bad(v[1], v[0], 0); g[2].el.firstChild.style.opacity = g[2].el.firstChild.disabled ? 0.4 : 1; }
      [['u′', 'u″'], ['Backward', 'Central', 'Forward'], ['2 points', '3 points', '5 points']].forEach(function (L, r) { g.push(ui.buttons(L, function (i) { set(r, i); }, v[r])); });
      ui.buttons(['Reset'], function () { v = [0, 1, 1]; g.forEach(function (b, r) { b.select(v[r]); }); lock(); go(); });
      out = ui.read(); keysBack(box); panel2(box, 'auto auto auto auto'); out.style.gridColumn = '1 / -1'; lock(); go();
    }
  };

  W.fdassembly = {
    tag: 'Interactive', title: 'From node to matrix row',
    hint: 'Select an interior node. Its equation is one row of AU = b. Known boundary values move to the right side.',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var N = 6, i = 1, out, s1, s2;
      function rhs(r) { return 'h²f' + subs(r) + (r === 1 ? ' + g₀' : '') + (r === N - 1 ? ' + g₁' : ''); }
      var go = DeckChart(box, function (ctx, W, H, C) {
        if (W < 50 || !out) return;
        var n = N - 1, w = W * 0.5, X = function (k) { return 34 + k * (w - 78) / N; }, y = 96, k, r, c, col = function (q) { return q === i ? C.c4 : Math.abs(q - i) === 1 ? C.c1 : C.axis; };
        ctx.strokeStyle = C.muted; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(0), y); ctx.lineTo(X(N), y); ctx.stroke();
        for (k = 0; k <= N; k++) {
          if (k === 0 || k === N) { ctx.fillStyle = col(k); ctx.fillRect(X(k) - 7, y - 7, 14, 14); } else disc(ctx, X(k), y, k === i ? 8 : 6.5, col(k));
          if (N <= 10 || k === 0 || k === N || Math.abs(k - i) < 2) tag(ctx, 'x' + subs(k), X(k), y + 30, col(k) === C.axis ? C.muted : col(k), 'center');
          if (Math.abs(k - i) < 2) tag(ctx, k === i ? '2' : '−1', X(k), y - 20, col(k), 'center');
        }
        var T = 'node i = ' + i + ':', e = [], b0 = i === 1, b1 = i === N - 1; tag(ctx, T, 34, y + 84, C.muted);
        e = [[(b0 ? '−g₀' : '−U' + subs(i - 1)), C.c1], [' + 2U' + subs(i), C.c4], [b1 ? ' − g₁' : ' − U' + subs(i + 1), C.c1], [' = h²f' + subs(i), C.ink]];
        function wr(L, x, yy) { ctx.textAlign = 'left'; ctx.font = '600 21px "Noto Sans", sans-serif'; L.forEach(function (p) { ctx.fillStyle = p[1]; ctx.fillText(p[0], x, yy); x += ctx.measureText(p[0]).width; }); }
        wr(e, 34, y + 120);
        tag(ctx, 'row ' + i + ':', 34, y + 166, C.muted); wr([].concat(b0 ? [] : [['−U' + subs(i - 1) + ' + ', C.c1]], [['2U' + subs(i), C.c4]], b1 ? [] : [[' − U' + subs(i + 1), C.c1]], [[' = ' + rhs(i), C.ink]]), 34, y + 202);
        var small = N <= 8, sz = Math.min((H - 36) / n, small ? 46 : 60), ox = w + 8, oy = (H - n * sz) / 2;
        ctx.fillStyle = mix(C.bg, C.c4, 0.1); ctx.fillRect(ox, oy + (i - 1) * sz, n * sz, sz);
        for (r = 1; r <= n; r++) for (c = Math.max(1, small ? 1 : r - 1); c <= Math.min(n, small ? n : r + 1); c++) {
          var a = r === c ? 2 : Math.abs(r - c) === 1 ? -1 : 0, cl = r === i && a ? col(c) : a ? C.ink : C.axis, cx = ox + (c - 0.5) * sz, cy = oy + (r - 0.5) * sz;
          if (small) tag(ctx, minus(a), cx, cy + 6, cl, 'center'); else { ctx.fillStyle = cl; ctx.fillRect(cx - sz * 0.38, cy - sz * 0.38, sz * 0.76, sz * 0.76); }
        }
        ctx.strokeStyle = C.muted; ctx.lineWidth = 1.8; [[ox - 4, 7], [ox + n * sz + 4, -7]].forEach(function (p) { ctx.beginPath(); ctx.moveTo(p[0] + p[1], oy - 3); ctx.lineTo(p[0], oy - 3); ctx.lineTo(p[0], oy + n * sz + 3); ctx.lineTo(p[0] + p[1], oy + n * sz + 3); ctx.stroke(); });
        if (small) for (r = 1; r <= n; r++) { tag(ctx, 'U' + subs(r), ox + n * sz + 32, oy + (r - 0.5) * sz + 6, r === i ? C.c4 : C.muted, 'center'); tag(ctx, '=', ox + n * sz + 60, oy + (r - 0.5) * sz + 6, C.muted, 'center'); tag(ctx, rhs(r), ox + n * sz + 76, oy + (r - 0.5) * sz + 6, r === i ? C.ink : C.muted); }
        else tag(ctx, 'filled: nonzero', ox + n * sz + 18, oy + 16, C.muted);
        out.textContent = N + ' intervals,  A: ' + n + ' × ' + n + ',  ' + (3 * n - 2) + ' nonzero entries' + (b0 ? ',  u(0) = g₀ is known' : '') + (b1 ? ',  u(1) = g₁ is known' : '');
      });
      function pick(k) { i = Math.max(1, Math.min(N - 1, k)); s2.set(i); go(); }
      s1 = ui.slider('intervals N', 3, 24, 1, N, function (v) { N = v; s2.input.max = N - 1; pick(i); }, function (v) { return v; });
      s2 = ui.slider('node i', 1, N - 1, 1, i, function (v) { pick(v); }, function (v) { return v; });
      ui.buttons(['‹ Previous', 'Next ›', 'Reset'], function (b) { if (b === 2) { N = 6; s1.set(N); s2.input.max = N - 1; pick(1); } else pick(i + (b ? 1 : -1)); });
      out = ui.read(); keysBack(box); panel2(box, '1fr 1fr auto'); out.style.gridColumn = '1 / -1'; go();
    }
  };

  W.fdpoisson = {
    tag: 'Interactive', title: 'Finite difference solution of −u″ = π² sin πx',
    hint: 'The tridiagonal system is assembled and solved for each N. Left: solution. Right: absolute error at the nodes.',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var k = 0, NS = [4, 8, 16, 32, 64, 128], out, mb;
      var go = DeckChart(box, function (ctx, W, H, C) {
        if (W < 50 || !out) return;
        var N = NS[k], R = poisson1(N, function (x) { return Math.PI * Math.PI * sinpi(x); }, 0, 0), E = R.U.map(function (u, i) { return Math.abs((i % N ? sinpi(i / N) : 0) - u); }), e = top(E), q = Math.ceil(-Math.log(e) / Math.LN10), z = Math.pow(10, q), w = W / 2, r = N > 32 ? 2.4 : 5;
        var F = frame(ctx, w, H, 0, 1, 0, 1.2, C, 'x', ''); R.U.forEach(function (u, i) { ctx.strokeStyle = C.grid; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(F.X(i / N), F.Y(0)); ctx.lineTo(F.X(i / N), F.Y(u)); ctx.stroke(); });
        plot(ctx, sinpi, 0, 1, F, C.ink, 2.6); poly(ctx, F, xy(R.U), C.c1, 1.6, r); tag(ctx, 'exact', w - 24, 36, C.ink, 'right'); tag(ctx, 'numerical', w - 24, 58, C.c1, 'right');
        ctx.save(); ctx.translate(w, 0); var G = frame(ctx, w, H, 0, 1, 0, 10, C, 'x', ''); poly(ctx, G, xy(E.map(function (v) { return v * z; })), C.c2, 1.6, r); tag(ctx, '|e| in units of 10⁻' + '⁰¹²³⁴⁵⁶⁷⁸⁹'[q], w - 24, 36, C.c2, 'right'); ctx.restore();
        out.textContent = 'h = 1/' + N + ',  ' + (N - 1) + ' unknowns,  largest error = ' + sci(e) + ',  error/h² = ' + (e * N * N).toFixed(4) + ',  residual |AU − b| = ' + sci(R.res);
      });
      mb = ui.buttons(NS.map(function (n) { return 'N = ' + n; }), function (i) { k = i; go(); }, 0);
      ui.buttons(['Reset'], function () { k = 0; mb.select(0); go(); });
      out = ui.read(); keysBack(box); panel2(box, 'auto auto'); out.style.gridColumn = '1 / -1'; go();
    }
  };

  W.fdfield = {
    tag: 'Interactive', title: 'Poisson equation on the unit square',
    hint: 'Each cell shows one nodal value. The graph shows the values along the horizontal line y = 1/2.',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var NS = [4, 8, 16, 32, 64], k = 2, m = 0, memo = {}, out, g1, g2;
      function sol(N) { return memo[N] || (memo[N] = poisson2(N, function (x, y) { return 2 * Math.PI * Math.PI * sinpi(x) * sinpi(y); })); }
      var go = DeckChart(box, function (ctx, W, H, C) {
        if (W < 50 || !out) return;
        var N = NS[k], R = sol(N), U = R.U, n = N + 1, S = H - 36, c = S / n, x0 = 44, y0 = 8, i, j, ex = function (a, b) { return a % N && b % N ? sinpi(a / N) * sinpi(b / N) : 0; }, e = 0, hi, q = N - 1, t;
        for (j = 0; j < n; j++) for (i = 0; i < n; i++) e = Math.max(e, Math.abs(U[j][i] - ex(i, j)));
        hi = m === 2 ? e : 1.06;                                       // one scale for both solutions, its own scale for the error
        if (m < 3) {
          for (j = 0; j < n; j++) for (i = 0; i < n; i++) { ctx.fillStyle = viridis((m === 0 ? U[j][i] : m === 1 ? ex(i, j) : Math.abs(U[j][i] - ex(i, j))) / hi); ctx.fillRect(x0 + i * c, y0 + (N - j) * c, c + 0.5, c + 0.5); }
          tag(ctx, 'x', x0 + S / 2, y0 + S + 20, C.muted, 'center'); tag(ctx, 'y', 24, y0 + S / 2, C.muted, 'center');
          var xb = x0 + S + 20; for (t = 0; t < 100; t++) { ctx.fillStyle = viridis(t / 99); ctx.fillRect(xb, y0 + S - (t + 1) * S / 100, 16, S / 100 + 0.7); }
          tag(ctx, m === 2 ? sci(hi) : hi.toFixed(2), xb + 22, y0 + 14, C.muted); tag(ctx, '0', xb + 22, y0 + S, C.muted);
        } else {
          t = S / (q * q); ctx.fillStyle = C.c1; var d = Math.max(t * 0.9, 1);
          for (j = 0; j < q; j++) for (i = 0; i < q; i++) { var r = j * q + i; [[0, 1], [-1, i > 0], [1, i < q - 1], [-q, j > 0], [q, j < q - 1]].forEach(function (p) { if (p[1]) ctx.fillRect(x0 + (r + p[0]) * t, y0 + r * t, d, d); }); }
          ctx.strokeStyle = C.axis; ctx.lineWidth = 1; ctx.strokeRect(x0, y0, S, S); tag(ctx, 'A: ' + q * q + ' × ' + q * q, x0 + S / 2, y0 + S + 20, C.muted, 'center');
        }
        var gx = x0 + S + 116; ctx.save(); ctx.translate(gx, 0); var w = W - gx, F = frame(ctx, w, H, 0, 1, 0, 1.2, C, 'x', ''); plot(ctx, sinpi, 0, 1, F, C.ink, 2.6); poly(ctx, F, xy(U[N / 2]), C.c1, 1.6, N > 32 ? 2.4 : 4.5);
        tag(ctx, 'exact', w - 24, 36, C.ink, 'right'); tag(ctx, 'numerical', w - 24, 58, C.c1, 'right'); ctx.restore();
        out.textContent = 'h = 1/' + N + ',  ' + q * q + ' unknowns,  ' + (5 * q * q - 4 * q) + ' nonzeros,  largest error = ' + sci(e) + ',  residual |AU − b| = ' + sci(R.res);
      });
      g1 = ui.buttons(NS.map(function (n) { return 'N = ' + n; }), function (i) { k = i; go(); }, k);
      g2 = ui.buttons(['Numerical', 'Exact', 'Error', 'Matrix'], function (i) { m = i; go(); }, m);
      ui.buttons(['Reset'], function () { k = 2; m = 0; g1.select(k); g2.select(m); go(); });
      out = ui.read(); keysBack(box); panel2(box, 'auto auto auto'); out.style.gridColumn = '1 / -1'; go();
    }
  };

  // ================================================ Lecture 3.4: finite element method
  var GP = [[-Math.sqrt(0.6), 5 / 9], [0, 8 / 9], [Math.sqrt(0.6), 5 / 9]];   // three Gauss points on −1 ≤ ξ ≤ 1
  // −(EA u')' = p on 0 < x < L, u(0) = u0, EA u'(L) = P; n linear elements. Element loop, assembly, elimination of the known u(0), reaction from the full system.
  function femBar1(n, L, EA, p, P, u0) {
    var x = [], K = [], F = [], i, e, a, b;
    for (i = 0; i <= n; i++) { x.push(L * i / n); F.push(0); K.push(new Array(n + 1).fill(0)); }
    for (e = 0; e < n; e++) {
      var le = x[e + 1] - x[e], k = EA / le, ke = [[k, -k], [-k, k]], fe = [0, 0];
      GP.forEach(function (g) { var N = [(1 - g[0]) / 2, (1 + g[0]) / 2], w = g[1] * le / 2 * p(N[0] * x[e] + N[1] * x[e + 1]); fe[0] += w * N[0]; fe[1] += w * N[1]; });
      for (a = 0; a < 2; a++) { F[e + a] += fe[a]; for (b = 0; b < 2; b++) K[e + a][e + b] += ke[a][b]; }
    }
    F[n] += P;
    var d = [u0].concat(solve(K.slice(1).map(function (r) { return r.slice(1); }), F.slice(1).map(function (f, j) { return f - K[j + 1][0] * u0; })));
    return { x: x, d: d, K: K, F: F, R: K[0].reduce(function (s, v, j) { return s + v * d[j]; }, 0) - F[0], S: x.slice(1).map(function (_, j) { return EA * (d[j + 1] - d[j]) / (x[j + 1] - x[j]); }) };
  }
  // −∇²u = f on the unit square, u = 0 on the edges; every cell of an N × N grid gives two linear triangles. Rows of K are maps {column: value}.
  function femPoisson2(N, f) {
    var n = N + 1, M = n * n, K = [], F = new Float64Array(M), T = [], i, j, k = function (a, b) { return b * n + a; }, inner = function (q) { var a = q % n, b = (q - a) / n; return a && a < N && b && b < N; };
    for (i = 0; i < M; i++) K.push({});
    for (j = 0; j < N; j++) for (i = 0; i < N; i++) T.push([k(i, j), k(i + 1, j), k(i + 1, j + 1)], [k(i, j), k(i + 1, j + 1), k(i, j + 1)]);
    T.forEach(function (t) {
      var X = t.map(function (q) { return q % n / N; }), Y = t.map(function (q) { return Math.floor(q / n) / N; }), a, b;
      var A2 = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]);            // twice the area, positive for counterclockwise nodes
      var bx = [Y[1] - Y[2], Y[2] - Y[0], Y[0] - Y[1]], by = [X[2] - X[1], X[0] - X[2], X[1] - X[0]];   // ∇N_a = (bx, by)/A2
      for (a = 0; a < 3; a++) {
        for (b = 0; b < 3; b++) K[t[a]][t[b]] = (K[t[a]][t[b]] || 0) + (bx[a] * bx[b] + by[a] * by[b]) / (2 * A2);
        for (b = 0; b < 3; b++) { var c = (b + 1) % 3; if (a === b || a === c) F[t[a]] += A2 / 12 * f((X[b] + X[c]) / 2, (Y[b] + Y[c]) / 2); }   // edge midpoints: exact for degree 2
      }
    });
    var rows = K.map(function (r, q) { return inner(q) ? Object.keys(r).map(Number).filter(function (s) { return inner(s) && Math.abs(r[s]) > 1e-12; }).map(function (s) { return [s, r[s]]; }) : []; }), x = new Float64Array(M), r = new Float64Array(M), it = 0, nz = 0;
    function mul(v) { var w = new Float64Array(M); rows.forEach(function (R, q) { R.forEach(function (e) { w[q] += e[1] * v[e[0]]; }); }); return w; }
    function dot(u, v) { var s = 0; for (var q = 0; q < M; q++) s += u[q] * v[q]; return s; }
    for (i = 0; i < M; i++) { if (inner(i)) r[i] = F[i]; nz += rows[i].length; }
    var p = r.slice(), rr = dot(r, r), stop = 1e-28 * rr;
    while (rr > stop && it++ < 20 * N) { var q = mul(p), al = rr / dot(p, q), old = rr; for (i = 0; i < M; i++) { x[i] += al * p[i]; r[i] -= al * q[i]; } rr = dot(r, r); for (i = 0; i < M; i++) p[i] = r[i] + rr / old * p[i]; }
    var z = mul(x), res = 0, U = []; for (i = 0; i < M; i++) if (inner(i)) res = Math.max(res, Math.abs(z[i] - F[i]));
    for (j = 0; j < n; j++) U.push(Array.from(x.subarray(j * n, j * n + n)));
    return { U: U, rows: rows, res: res, nz: nz, tri: T.length };
  }
  function triEval(U, x, y) { var N = U.length - 1, i = Math.min(N - 1, Math.floor(x * N)), j = Math.min(N - 1, Math.floor(y * N)), a = x * N - i, b = y * N - j; return a >= b ? U[j][i] * (1 - a) + U[j][i + 1] * (a - b) + U[j + 1][i + 1] * b : U[j][i] * (1 - b) + U[j + 1][i + 1] * a + U[j + 1][i] * (b - a); }

  W.femmesh = {
    tag: 'Interactive', title: 'Piecewise linear interpolation of a known field',
    hint: 'The nodal values are taken from u(x) = sin(πx/L). This is interpolation, not a finite element solution.',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var NS = [2, 4, 8, 16, 32, 64], k = 1, out, mb;
      var go = DeckChart(box, function (ctx, W, H, C) {
        if (W < 50 || !out) return;
        var n = NS[k], F = frame(ctx, W, H, 0, 1, -0.2, 1.2, C, 'x/L', ''), U = [], e = 0, i, q;
        for (i = 0; i <= n; i++) U.push(i % n ? sinpi(i / n) : 0);
        for (i = 0; i < n; i++) for (q = 1; q < 200; q++) e = Math.max(e, Math.abs(sinpi((i + q / 200) / n) - U[i] - q / 200 * (U[i + 1] - U[i])));
        plot(ctx, function () { return 0; }, 0, 1, F, C.axis, 1, null, 2);
        U.forEach(function (u, j) { ctx.strokeStyle = C.grid; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(F.X(j / n), F.Y(0)); ctx.lineTo(F.X(j / n), F.Y(u)); ctx.stroke(); if (j < n) { ctx.strokeStyle = j % 2 ? C.c3 : C.c1; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(F.X(j / n), F.Y(-0.055)); ctx.lineTo(F.X((j + 1) / n), F.Y(-0.055)); ctx.stroke(); } });
        plot(ctx, sinpi, 0, 1, F, C.ink, 2.6); poly(ctx, F, xy(U), C.c1, 2, n > 32 ? 2.6 : 5);
        tag(ctx, 'u(x)', W - 24, 36, C.ink, 'right'); tag(ctx, 'interpolant', W - 24, 58, C.c1, 'right'); if (n <= 16) tag(ctx, 'elements', 40, F.Y(-0.055) + 20, C.muted);
        out.textContent = n + ' elements,  ' + (n + 1) + ' nodes,  element length L/' + n + ',  largest interpolation error = ' + sci(e);
      });
      mb = ui.buttons(NS.map(function (n) { return String(n); }), function (i) { k = i; go(); }, k);
      ui.buttons(['Reset'], function () { k = 1; mb.select(k); go(); });
      out = ui.read(); keysBack(box); panel2(box, 'auto auto'); out.style.gridColumn = '1 / -1'; go();
    }
  };

  W.femshape = {
    tag: 'Interactive', title: 'Two shape functions, one displacement field',
    hint: 'Left: the shape functions. Right: d₁N₁, d₂N₂ and their sum uₕ. The marker is at the selected coordinate.',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var d1 = 1, d2 = 2, s = 0.25, out, a, b, c;
      var go = DeckChart(box, function (ctx, W, H, C) {
        if (W < 50 || !out) return;
        var w = W / 2, N1 = function (t) { return 1 - t; }, N2 = function (t) { return t; }, u = function (t) { return N1(t) * d1 + N2(t) * d2; }, F = frame(ctx, w, H, 0, 1, 0, 1.2, C, '(x − x₁)/ℓₑ', '');
        function mark(G, v, col) { disc(ctx, G.X(s), G.Y(v), 5.5, col); }
        function vert(G, lo, hi) { ctx.strokeStyle = C.axis; ctx.setLineDash([5, 5]); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(G.X(s), G.Y(lo)); ctx.lineTo(G.X(s), G.Y(hi)); ctx.stroke(); ctx.setLineDash([]); }
        vert(F, 0, 1.2); plot(ctx, N1, 0, 1, F, C.c1, 2.8); plot(ctx, N2, 0, 1, F, C.c2, 2.8); mark(F, N1(s), C.c1); mark(F, N2(s), C.c2);
        tag(ctx, 'N₁', F.X(0.06), F.Y(1.04), C.c1); tag(ctx, 'N₂', F.X(0.94), F.Y(1.04), C.c2, 'right');
        ctx.save(); ctx.translate(w, 0); var G = frame(ctx, w, H, 0, 1, -2.4, 2.4, C, '(x − x₁)/ℓₑ', ''); vert(G, -2.4, 2.4);
        plot(ctx, function () { return 0; }, 0, 1, G, C.axis, 1, null, 2); plot(ctx, function (t) { return d1 * N1(t); }, 0, 1, G, C.c1, 2, [6, 5]); plot(ctx, function (t) { return d2 * N2(t); }, 0, 1, G, C.c2, 2, [6, 5]); plot(ctx, u, 0, 1, G, C.ink, 3.2);
        disc(ctx, G.X(0), G.Y(d1), 6, C.c1); disc(ctx, G.X(1), G.Y(d2), 6, C.c2); mark(G, u(s), C.c4); tag(ctx, 'uₕ in mm', 52, 34, C.ink); ctx.restore();
        out.textContent = minus('N₁ = ' + N1(s).toFixed(2) + ',  N₂ = ' + N2(s).toFixed(2) + ',  N₁ + N₂ = ' + (N1(s) + N2(s)).toFixed(2) + ',  uₕ = ' + N1(s).toFixed(2) + ' · ' + d1.toFixed(1) + ' + ' + N2(s).toFixed(2) + ' · ' + (d2 < 0 ? '(' + d2.toFixed(1) + ')' : d2.toFixed(1)) + ' = ' + u(s).toFixed(3) + ' mm');
      });
      a = ui.slider('d₁', -2, 2, 0.1, d1, function (v) { d1 = v; go(); }); b = ui.slider('d₂', -2, 2, 0.1, d2, function (v) { d2 = v; go(); }); c = ui.slider('position', 0, 1, 0.05, s, function (v) { s = v; go(); });
      ui.buttons(['Reset'], function () { d1 = 1; d2 = 2; s = 0.25; a.set(d1); b.set(d2); c.set(s); go(); });
      out = ui.read(); keysBack(box); panel2(box, '1fr 1fr 1fr auto'); out.style.gridColumn = '1 / -1'; go();
    }
  };

  W.femassembly = {
    tag: 'Interactive', title: 'Adding one element at a time',
    hint: 'Bar of the worked example, EA = 100 000 N, L = 2 m. All entries are in 10⁵ N/m.',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var n = 3, e = PRINT ? 2 : 1, out, s1, s2;
      function f(v) { return minus(String(+v.toFixed(2))); }
      var go = DeckChart(box, function (ctx, W, H, C) {
        if (W < 50 || !out) return;
        var k = n / 2, m = n + 1, w = W * 0.46, X = function (i) { return 34 + (i - 1) * (w - 74) / n; }, y = 54, i, r, c, pal = [C.c1, C.c3, C.c5], col = function (q) { return pal[(q - 1) % 3]; }, K = [];
        for (r = 0; r < m; r++) K.push(new Array(m).fill(0));
        for (i = 1; i <= e; i++) { K[i - 1][i - 1] += k; K[i][i] += k; K[i - 1][i] -= k; K[i][i - 1] -= k; }           // elements 1 to e are in
        for (i = 1; i <= n; i++) { ctx.strokeStyle = i === e ? col(i) : i < e ? mix(C.bg, col(i), 0.45) : C.grid; ctx.lineWidth = i === e ? 10 : 6; ctx.beginPath(); ctx.moveTo(X(i), y); ctx.lineTo(X(i + 1), y); ctx.stroke(); }
        for (i = 1; i <= m; i++) { var on = i === e || i === e + 1; disc(ctx, X(i), y, on ? 8 : 5, on ? C.c4 : C.muted); if (n <= 12 || on) tag(ctx, String(i), X(i), y + 30, on ? C.c4 : C.muted, 'center'); }
        if (e) {
          tag(ctx, 'element ' + e, (X(e) + X(e + 1)) / 2, y - 18, col(e), n > 6 && e < 3 ? 'left' : n > 6 && e > n - 2 ? 'right' : 'center');
          var bx = 100, by = 150, z = 52; tag(ctx, 'Kₑ', 34, by + z + 6, col(e));
          for (r = 0; r < 2; r++) { tag(ctx, String(e + r), bx + (r + 0.5) * z, by - 10, C.c4, 'center'); tag(ctx, String(e + r), bx - 14, by + (r + 0.5) * z + 6, C.c4, 'center'); for (c = 0; c < 2; c++) { ctx.fillStyle = mix(C.bg, col(e), 0.13); ctx.fillRect(bx + c * z, by + r * z, z, z); ctx.strokeStyle = col(e); ctx.lineWidth = 1.6; ctx.strokeRect(bx + c * z, by + r * z, z, z); tag(ctx, f(r === c ? k : -k), bx + (c + 0.5) * z, by + (r + 0.5) * z + 6, col(e), 'center'); } }
          tag(ctx, 'local 1, 2', bx + 2 * z + 20, by + z - 6, C.muted); tag(ctx, '→ global ' + e + ', ' + (e + 1), bx + 2 * z + 20, by + z + 18, C.c4);
        } else tag(ctx, 'no element added yet', 34, 170, C.muted);
        var small = n <= 6, q = Math.min((H - 44) / m, 54), ox = w + 42, oy = (H - m * q) / 2 + 8;
        if (e) { ctx.fillStyle = mix(C.bg, col(e), 0.13); ctx.fillRect(ox + (e - 1) * q, oy + (e - 1) * q, 2 * q, 2 * q); }
        for (r = 0; r < m; r++) {
          if (small || r === e - 1 || r === e) { var hot = r === e - 1 || r === e; tag(ctx, String(r + 1), ox - 16, oy + (r + 0.5) * q + 6, hot && e ? C.c4 : C.muted, 'center'); tag(ctx, String(r + 1), ox + (r + 0.5) * q, oy - 8, hot && e ? C.c4 : C.muted, 'center'); }
          for (c = 0; c < m; c++) { var v = K[r][c], cx = ox + (c + 0.5) * q, cy = oy + (r + 0.5) * q, act = e && (r === e - 1 || r === e) && (c === e - 1 || c === e); if (small) tag(ctx, f(v), cx, cy + 6, act ? col(e) : v ? C.ink : C.axis, 'center'); else if (v) { ctx.fillStyle = act ? col(e) : C.ink; ctx.fillRect(cx - q * 0.38, cy - q * 0.38, q * 0.76, q * 0.76); } }
        }
        ctx.strokeStyle = C.muted; ctx.lineWidth = 1.8; [[ox - 3, 7], [ox + m * q + 3, -7]].forEach(function (p) { ctx.beginPath(); ctx.moveTo(p[0] + p[1], oy - 1); ctx.lineTo(p[0], oy - 1); ctx.lineTo(p[0], oy + m * q + 1); ctx.lineTo(p[0] + p[1], oy + m * q + 1); ctx.stroke(); }); tag(ctx, 'K', ox + m * q + 18, oy + m * q / 2 + 6, C.ink);
        out.textContent = minus(n + ' elements,  EA/ℓₑ = ' + f(k) + ' · 10⁵ N/m,  K is ' + m + ' × ' + m + (e ? '\nentry (' + e + ', ' + e + ') = ' + (e > 1 ? f(k) + ' + ' + f(k) + ' = ' + f(2 * k) + ',  from elements ' + (e - 1) + ' and ' + e : f(k) + ',  from element 1 only') + (e === n ? ';  assembly complete' : '') : '\nall entries are zero'));
      });
      function pick(v) { e = Math.max(0, Math.min(n, v)); s2.set(e); go(); }
      s1 = ui.slider('elements', 2, 16, 1, n, function (v) { n = v; s2.input.max = n; pick(Math.min(e, n)); }, function (v) { return v; });
      s2 = ui.slider('added up to', 0, n, 1, e, function (v) { pick(v); }, function (v) { return v; });
      ui.buttons(['‹ Previous', 'Next ›', 'Reset'], function (b) { if (b === 2) { n = 3; s1.set(n); s2.input.max = n; pick(1); } else pick(e + (b ? 1 : -1)); });
      out = ui.read(); keysBack(box); panel2(box, '1fr 1fr auto'); out.style.gridColumn = '1 / -1'; go();
    }
  };

  W.fembar = {
    tag: 'Interactive', title: 'Finite element solution of the bar',
    hint: 'L = 2 m, EA = 100 000 N, A = 1 mm². The system is assembled and solved for every setting.',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var NS = [1, 2, 4, 8, 16, 32], k = 1, P = 100, p = 100, m = 0, L = 2, EA = 1e5, out, g1, g2, s1, s2;
      var go = DeckChart(box, function (ctx, W, H, C) {
        if (W < 50 || !out) return;
        var n = NS[k], R = femBar1(n, L, EA, function () { return p; }, P, 0), le = L / n, u = function (x) { return ((P + p * L) * x - p * x * x / 2) / EA; }, S = function (x) { return P + p * (L - x); };
        var el = function (x) { return Math.min(n - 1, Math.floor(x / le)); }, uh = function (x) { var e = el(x), t = x / le - e; return R.d[e] * (1 - t) + R.d[e + 1] * t; }, w = W * 0.45, i;
        var um = Math.max(top(R.d), 1e-12), scale = top(R.d) < 1e-12 ? 0 : Math.pow(10, Math.floor(Math.log(0.4 / um) / Math.LN10)); if (scale * um < 0.08) scale *= 5; else if (scale * um < 0.2) scale *= 2;
        var X = function (x) { return 52 + x * (w - 150) / L; }, y1 = 74, y2 = 168, hb = 26;
        function bar(y, D, fill, edge) { for (i = 0; i < n; i++) { var a = X(R.x[i] + D(i)), b = X(R.x[i + 1] + D(i + 1)); ctx.fillStyle = fill; ctx.fillRect(a, y - hb / 2, b - a, hb); ctx.strokeStyle = edge; ctx.lineWidth = n > 16 ? 0.8 : 1.6; ctx.strokeRect(a, y - hb / 2, b - a, hb); } }
        bar(y1, function () { return 0; }, mix(C.bg, C.axis, 0.25), C.muted); bar(y2, function (j) { return R.d[j] * scale; }, mix(C.bg, C.c1, 0.16), C.c1);
        [y1, y2].forEach(function (y) { ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X(0), y - 26); ctx.lineTo(X(0), y + 26); ctx.stroke(); ctx.lineWidth = 1.2; for (i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(X(0), y - 24 + i * 11); ctx.lineTo(X(0) - 9, y - 15 + i * 11); ctx.stroke(); } });
        if (p) { for (i = 0; i < 6; i++) { var xa = X((i + 0.5) * L / 6); tip(ctx, xa - Math.sign(p) * 14, y1 - 26, xa + Math.sign(p) * 14, y1 - 26, C.c2, 2); } tag(ctx, minus('p = ' + p + ' N/m'), X(1), y1 - 40, C.c2, 'center'); }
        if (P) { var q = P > 0 ? 1 : -1, x0 = X(L) + 4; tip(ctx, q > 0 ? x0 : x0 + 50, y1, q > 0 ? x0 + 50 : x0, y1, C.c4, 3); tag(ctx, minus('P = ' + P + ' N'), x0, y1 - 18, C.c4); }
        tag(ctx, 'undeformed', X(0) + 8, y1 + 36, C.muted); tag(ctx, 'deformed, displacements × ' + scale, X(0) + 8, y2 + 40, C.c1);
        if (Math.abs(R.R) > 1e-9) { var qr = R.R > 0 ? 1 : -1; tip(ctx, X(0) + (qr > 0 ? 0 : 62), H - 24, X(0) + (qr > 0 ? 62 : 0), H - 24, C.c3, 3); } tag(ctx, minus('support reaction ' + (Math.abs(R.R) < 1e-9 ? 0 : +R.R.toFixed(2)) + ' N'), X(0) + 74, H - 18, C.c3);
        ctx.save(); ctx.translate(w, 0); var ww = W - w, un = [1e3, 1e3, 1, 1e3][m], ex = [u, function (x) { return S(x) / EA; }, S, null][m], hi = 0, lo = 0, G, z, e, v;      // 1 N on 1 mm² is 1 MPa
        for (i = 0; i <= 320; i++) { z = L * i / 320; v = un * (m < 3 ? ex(z) : Math.abs(u(z) - uh(z))); hi = Math.max(hi, v); lo = Math.min(lo, v); } if (m === 1 || m === 2) R.S.forEach(function (s) { v = m === 1 ? un * s / EA : s; hi = Math.max(hi, v); lo = Math.min(lo, v); });
        if (hi - lo < 1e-9) hi = 1; hi = hi ? hi + 0.24 * (hi - lo) : 0; lo = lo ? lo - 0.2 * (hi - lo) : 0; if (!hi) hi = -0.24 * lo;
        var rd = Math.pow(10, Math.floor(Math.log(hi - lo) / Math.LN10) - 1); hi = Math.ceil(hi / rd) * rd; lo = Math.floor(lo / rd) * rd; ctx.translate(14, 0); ww -= 14; G = frame(ctx, ww, H, 0, L, lo, hi, C, 'x in m', '');
        if (hi < 0.01) { ctx.fillStyle = C.bg; ctx.fillRect(-14, 6, 52, 20); ctx.fillStyle = C.muted; ctx.font = '12px Lora, Georgia, serif'; ctx.textAlign = 'right'; ctx.fillText(sci(hi), 36, 22); }
        plot(ctx, function () { return 0; }, 0, L, G, C.axis, 1, null, 2);
        if (m < 3) plot(ctx, function (x) { return un * ex(x); }, 0, L, G, C.ink, 2.6);
        if (m === 0) poly(ctx, G, R.x.map(function (x, j) { return [x, un * R.d[j]]; }), C.c1, 2.2, n > 16 ? 2.6 : 5);
        else if (m < 3) R.S.forEach(function (s, j) { v = m === 1 ? un * s / EA : s; ctx.strokeStyle = C.c1; ctx.lineWidth = 3.2; ctx.beginPath(); ctx.moveTo(G.X(R.x[j]), G.Y(v)); ctx.lineTo(G.X(R.x[j + 1]), G.Y(v)); ctx.stroke(); });
        else plot(ctx, function (x) { return un * Math.abs(u(x) - uh(x)); }, 0, L, G, C.c2, 2.4, null, 640);
        tag(ctx, ['u in mm', 'strain in 10⁻³', 'stress in MPa', '|u − uₕ| in mm'][m], 52, 34, C.muted); if (m < 3) { tag(ctx, 'exact', ww - 24, 34, C.ink, 'right'); tag(ctx, 'finite elements', ww - 84, 34, C.c1, 'right'); } ctx.restore();
        var l2 = 0, en = 0; for (e = 0; e < n; e++) GP.forEach(function (g) { z = R.x[e] + (1 + g[0]) * le / 2; v = u(z) - uh(z); l2 += g[1] * le / 2 * v * v; v = S(z) - R.S[e]; en += g[1] * le / 2 * v * v / EA; });
        var ze = function (a) { return a < 1e-12 ? '0' : sci(a); };
        out.textContent = minus('end displacement ' + (1e3 * R.d[n]).toFixed(3) + ' mm,  reaction + p L + P = ' + (Math.abs(R.R + p * L + P) < 1e-8 ? '0' : sci(R.R + p * L + P)) + ' N') + '\nerror: L² norm ' + ze(Math.sqrt(l2)) + ' m³ᐟ²,  energy norm ' + ze(Math.sqrt(en)) + ' (N m)¹ᐟ²';
      });
      g1 = ui.buttons(NS.map(function (n) { return String(n); }), function (i) { k = i; go(); }, k);
      g2 = ui.buttons(['Displacement', 'Strain', 'Stress', 'Error'], function (i) { m = i; go(); }, m);
      ui.buttons(['Reset'], function () { k = 1; P = 100; p = 100; m = 0; g1.select(k); g2.select(m); s1.set(P); s2.set(p); go(); });
      s1 = ui.slider('P in N', -200, 200, 20, P, function (v) { P = v; go(); }, function (v) { return minus(v); }); s2 = ui.slider('p in N/m', -200, 200, 20, p, function (v) { p = v; go(); }, function (v) { return minus(v); });
      out = ui.read(); keysBack(box); panel2(box, 'auto auto auto'); s2.input.parentNode.style.gridColumn = '2 / -1'; out.style.gridColumn = '1 / -1'; go();
    }
  };

  W.femfield = {
    tag: 'Interactive', title: 'Poisson equation with linear triangles',
    hint: 'Element matrices are computed for every triangle, assembled and solved. The graph shows the line y = 1/2.',
    wide: true, ratio: 'r21', custom: true,
    init: function (box, ui) {
      var NS = [4, 8, 16, 32], k = 1, m = 1, memo = {}, out, g1, g2;
      function sol(N) { return memo[N] || (memo[N] = femPoisson2(N, function (x, y) { return 2 * Math.PI * Math.PI * sinpi(x) * sinpi(y); })); }
      var go = DeckChart(box, function (ctx, W, H, C) {
        if (W < 50 || !out) return;
        var N = NS[k], R = sol(N), U = R.U, S = H - 36, x0 = 44, y0 = 8, i, j, t, q = N - 1, Q = 90, c = S / Q, ex = function (x, y) { return sinpi(x) * sinpi(y); }, er = function (x, y) { return Math.abs(ex(x, y) - triEval(U, x, y)); }, e = 0, en = 0, hi;
        for (j = 0; j <= 4 * N; j++) for (i = 0; i <= 4 * N; i++) e = Math.max(e, er(i / 4 / N, j / 4 / N)); for (j = 1; j < N; j++) for (i = 1; i < N; i++) en = Math.max(en, er(i / N, j / N));
        hi = m === 3 ? e : 1.06;                                       // one scale for both solutions, its own scale for the error
        if (m && m < 4) {
          for (j = 0; j < Q; j++) for (i = 0; i < Q; i++) { var a = (i + 0.5) / Q, b = (j + 0.5) / Q; ctx.fillStyle = viridis((m === 1 ? triEval(U, a, b) : m === 2 ? ex(a, b) : er(a, b)) / hi); ctx.fillRect(x0 + i * c, y0 + S - (j + 1) * c, c + 0.6, c + 0.6); }
          var xb = x0 + S + 20; for (t = 0; t < 100; t++) { ctx.fillStyle = viridis(t / 99); ctx.fillRect(xb, y0 + S - (t + 1) * S / 100, 16, S / 100 + 0.7); }
          tag(ctx, m === 3 ? sci(hi) : hi.toFixed(2), xb + 22, y0 + 14, C.muted); tag(ctx, '0', xb + 22, y0 + S, C.muted);
        }
        if (m === 0) {
          ctx.strokeStyle = C.muted; ctx.lineWidth = N > 16 ? 0.7 : 1.2; ctx.beginPath(); for (i = 0; i <= N; i++) { t = i * S / N; ctx.moveTo(x0 + t, y0); ctx.lineTo(x0 + t, y0 + S); ctx.moveTo(x0, y0 + t); ctx.lineTo(x0 + S, y0 + t); ctx.moveTo(x0 + t, y0 + S); ctx.lineTo(x0 + S, y0 + t); if (i) { ctx.moveTo(x0, y0 + S - t); ctx.lineTo(x0 + S - t, y0); } } ctx.stroke();
          for (j = 0; j <= N; j++) for (i = 0; i <= N; i++) disc(ctx, x0 + i * S / N, y0 + j * S / N, N > 16 ? 1.6 : 3.2, i % N && j % N ? C.ink : C.c1);
        }
        if (m < 4) { tag(ctx, 'x', x0 + S / 2, y0 + S + 20, C.muted, 'center'); tag(ctx, 'y', 24, y0 + S / 2, C.muted, 'center'); }
        else {
          var idx = {}, r = 0; for (j = 1; j < N; j++) for (i = 1; i < N; i++) idx[j * (N + 1) + i] = r++;
          t = S / (q * q); ctx.fillStyle = C.c1; var d = Math.max(t * 0.9, 1); R.rows.forEach(function (row, z) { row.forEach(function (p) { ctx.fillRect(x0 + idx[p[0]] * t, y0 + idx[z] * t, d, d); }); });
          ctx.strokeStyle = C.axis; ctx.lineWidth = 1; ctx.strokeRect(x0, y0, S, S); tag(ctx, 'K: ' + q * q + ' × ' + q * q, x0 + S / 2, y0 + S + 20, C.muted, 'center');
        }
        var gx = x0 + S + 116; ctx.save(); ctx.translate(gx, 0); var w = W - gx, F = frame(ctx, w, H, 0, 1, 0, 1.2, C, 'x', ''); plot(ctx, sinpi, 0, 1, F, C.ink, 2.6); poly(ctx, F, xy(U[N / 2]), C.c1, 1.8, 4.5);
        tag(ctx, 'exact', w - 24, 36, C.ink, 'right'); tag(ctx, 'finite elements', w - 24, 58, C.c1, 'right'); ctx.restore();
        out.textContent = R.tri + ' triangles,  ' + q * q + ' unknowns,  ' + R.nz + ' nonzeros,  largest error: nodes ' + sci(en) + ', field ' + sci(e) + ',  residual |KU − F| = ' + sci(R.res);
      });
      g1 = ui.buttons(NS.map(function (n) { return n + ' × ' + n; }), function (i) { k = i; go(); }, k);
      g2 = ui.buttons(['Mesh', 'Numerical', 'Exact', 'Error', 'Matrix'], function (i) { m = i; go(); }, m);
      ui.buttons(['Reset'], function () { k = 1; m = 1; g1.select(k); g2.select(m); go(); });
      out = ui.read(); keysBack(box); panel2(box, 'auto auto auto'); out.style.gridColumn = '1 / -1'; go();
    }
  };

  // ---------- hub hero: a slowly turning matrix maps the circle to an ellipse
  W.hero = {
    bare: true, R: 2.4,
    init: function (P) {
      var t0 = performance.now(), reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      P.draw = function (c, C) {
        var t = reduce ? 1.2 : (performance.now() - t0) / 2600;
        P.grid(0.5);
        var A = [[1.4 + 0.3 * Math.cos(t), 0.7 * Math.sin(t * 0.7)], [0.5 * Math.sin(t), 0.8 + 0.25 * Math.cos(t * 1.3)]];
        var S = svd2(A);
        P.circleMap([[1, 0], [0, 1]], alpha(C.c1, 0.6), 1.4, [4, 4]);
        P.circleMap(A, C.c2, 2.4, null, alpha(C.c2, 0.1));
        P.arrow([0, 0], S.v1, alpha(C.c1, 0.9), 2.2, 'v₁');
        P.arrow([0, 0], V.mul(S.u1, S.s[0]), C.c4, 2.8, 'σ₁u₁');
        P.arrow([0, 0], V.mul(S.u2, S.s[1]), C.c3, 2.4, 'σ₂u₂');
      };
      if (!reduce) (function loop() { P.redraw(); requestAnimationFrame(loop); })(); else P.redraw();
    }
  };

  // ------------------------------------------------------------------ mount
  function mount(box) {
    if (box.dataset.mounted) return;
    var spec = W[box.dataset.viz];
    if (!spec) { box.textContent = 'Unknown figure: ' + box.dataset.viz; return; }
    box.dataset.mounted = '1';
    if (spec.bare) {
      var cv0 = document.createElement('canvas'); box.appendChild(cv0);
      var P0 = new Plane(cv0, spec.R); spec.init(P0); P0.redraw(); return;
    }
    box.innerHTML = '<div class="viz-head"><span class="viz-tag">' + spec.tag + '</span><span class="viz-title">' + spec.title + '</span></div>' +
      '<p class="viz-hint">' + spec.hint + '</p>' +
      '<div class="viz-body' + (spec.wide ? ' wide' : '') + '"><div class="viz-canvas ' + (spec.ratio || '') + '"><canvas role="img" aria-label="' + spec.title + '"></canvas></div><div class="viz-panel"></div></div>';
    var ui = new UI(box.querySelector('.viz-panel'));
    if (spec.custom) { spec.init(box, ui); return; }
    var P = new Plane(box.querySelector('canvas'), spec.R);
    spec.init(P, ui);
    P.redraw();
  }

  window.LAViz = {
    mountAll: function (root) { (root || document).querySelectorAll('[data-viz]').forEach(mount); },
    _test: { svd2: svd2, eig2: eig2, jacobi: jacobi, solve: solve, V: V, fft: fft, amplitude: amplitude, odeStep: odeStep, odeRun: odeRun, ftcs: ftcs, rodBC: rodBC, rodSteady: rodSteady, plate: plate, fdWeights: fdWeights, poisson1: poisson1, poisson2: poisson2, femBar1: femBar1, femPoisson2: femPoisson2, triEval: triEval }
  };
})();
