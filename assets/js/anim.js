/* Animations des titres, boucles périodiques. Schémas illustratifs : amplitudes exagérées, fréquences arbitraires. */
(function () {
var svg = document.querySelector("svg.anim");
if (!svg) return;
var NS = "http://www.w3.org/2000/svg", TAU = 2 * Math.PI;
function tools(svg) {
  return {
    add: function (cls, tag, attrs) {
      var e = document.createElementNS(NS, tag || "path");
      if (cls) e.setAttribute("class", cls);
      for (var k in attrs || {}) e.setAttribute(k, attrs[k]);
      svg.appendChild(e); return e;
    },
    set: function (e, pts, close) {
      e.setAttribute("d", "M" + pts.map(function (p) { return p[0].toFixed(2) + " " + p[1].toFixed(2); }).join("L") + (close ? "Z" : ""));
    }
  };
}
function range(n) { var a = []; for (var i = 0; i <= n; i++) a.push(i / n); return a; }
function mod(t, T) { return ((t % T) + T) % T; }

var scenes = {
/* A : balle rebondissant sur une poutre d'Euler-Bernoulli bi-appuyée (omega_n = n^2 omega_1), réponse établie périodique.
   Effort de contact en demi-sinus de durée tc. La balle suit la poutre pendant le contact, puis suit une parabole : apogée constant. */
A: { T: 4, still: 0.3, make: function (svg) {
  var t_ = tools(svg), T = 4, x0 = 0.28, N = 14, L = 40, W = 520, Y = 108, R = 9, H = 78, tc = 0.14, K = 16, modes = [], force = [], sum = 0, k;
  for (var n = 1; n <= N; n++) {
    var w = TAU * 0.4 * n * n, sg = 0.7 + 0.012 * n * n;
    var er = Math.exp(-sg * T), dr = 1 - er * Math.cos(w * T), di = -er * Math.sin(w * T);
    modes.push({ w: w, sg: sg, dr: dr, di: di, a: Math.sin(n * Math.PI * x0) / (n * n) });
  }
  for (k = 0; k < K; k++) { var f = Math.sin(Math.PI * (k + 0.5) / K); force.push({ t: (k + 0.5) * tc / K, f: f }); sum += f; }
  /* réponse à des impulsions répétées tous les T : Im[ exp(s tau) / (1 - exp(s T)) ] */
  function q(m, tau) {
    var e = Math.exp(-m.sg * tau), c = Math.cos(m.w * tau), s = Math.sin(m.w * tau);
    return e * (s * m.dr - c * m.di) / (m.dr * m.dr + m.di * m.di);
  }
  function coefs(tau) {
    return modes.map(function (m) { return m.a * force.reduce(function (v, p) { return v + p.f / sum * q(m, mod(tau - p.t, T)); }, 0); });
  }
  function defl(x, coef) { var v = 0; for (var i = 0; i < N; i++) v += coef[i] * Math.sin((i + 1) * Math.PI * x); return v; }
  var peak = 0;
  for (k = 0; k < 400; k++) { var c = coefs(T * k / 400); for (var j = 0; j <= 60; j++) peak = Math.max(peak, Math.abs(defl(j / 60, c))); }
  var G = 22 / peak, y0 = G * defl(x0, coefs(0)), yc = G * defl(x0, coefs(tc));
  t_.set(t_.add("ghost"), [[L, Y], [L + W, Y]]);
  [L, L + W].forEach(function (x) { t_.set(t_.add(), [[x, Y], [x - 9, Y + 15], [x + 9, Y + 15]], true); });
  var beam = t_.add("thick"), ball = t_.add("fill", "circle", { r: R });
  return function (t) {
    var tau = mod(t, T), c = coefs(tau), u = (tau - tc) / (T - tc);
    var low = tau < tc ? G * defl(x0, c) : yc + (y0 - yc) * u - H * 4 * u * (1 - u);   /* point bas de la balle */
    t_.set(beam, range(160).map(function (x) { return [L + W * x, Y + G * defl(x, c)]; }));
    ball.setAttribute("cx", L + W * x0);
    ball.setAttribute("cy", Y + low - R - 2);
  };
} },
/* B : pendule frappant une chaîne périodique ; l'onde se réfléchit sur le mur et relance le pendule (d'Alembert).
   Le choc lance l'onde sans délai ; à son retour, la première masse emporte la boule jusqu'à sa vitesse maximale. */
B: { T: 4.027, still: 2.9, make: function (svg) {
  var t_ = tools(svg), Tsw = 2, Tp = 2, N = 15, x1 = 112, dx = 30, Y = 112, wall = x1 + N * dx - 6;
  var Lw = wall - x1, A = 11, D = 0.3, c = 2 * Lw / Tp;
  var px = 94, py = 10, len = Y - py;
  var t0 = D / 4 - Math.asin(A / 2 / (len * 0.72)) * Tsw / Math.PI;
  var ti = t0 + Tsw, T = ti + Tp;   /* instant du choc ; période */
  t_.set(t_.add(), [[wall, Y - 24], [wall, Y + 24]]);
  var hatch = ""; for (var y = Y - 18; y <= Y + 24; y += 8) hatch += "M" + wall + " " + y + "l8 -8";
  t_.add("ghost", "path", { d: hatch });
  t_.set(t_.add("ghost"), [[40, Y + 14], [wall, Y + 14]]);
  var springs = [], masses = [];
  for (var i = 0; i < N; i++) springs.push(t_.add());
  for (var j = 0; j < N; j++) masses.push(t_.add("body-fill", "rect", { width: 11, height: 20, y: Y - 10, rx: 2 }));
  t_.set(t_.add(), [[px - 14, py], [px + 14, py]]);
  var rod = t_.add(), bob = t_.add("fill", "circle", { r: 11 });
  function h(s) { return s > 0 && s < D ? Math.pow(Math.sin(Math.PI * s / D), 2) : 0; }
  /* onde incidente et onde réfléchie (encastrement), y compris la fin du cycle précédent */
  function u(x, tau) {
    return [tau, tau + T].reduce(function (v, tt) { return v + A * (h(tt - ti - x / c) - h(tt - ti - (2 * Lw - x) / c)); }, 0);
  }
  return function (t) {
    var tau = mod(t, T), u0 = u(0, tau);
    var X = masses.map(function (m, i) { var v = x1 + i * dx + u(i * dx, tau); m.setAttribute("x", v - 5.5); return v; });
    springs.forEach(function (sp, i) {
      var a = X[i] + 5.5, b = i < N - 1 ? X[i + 1] - 5.5 : wall, pts = [[a, Y]];
      for (var k = 1; k < 6; k++) pts.push([a + (b - a) * k / 6, Y + (k % 2 ? -5 : 5)]);
      pts.push([b, Y]); t_.set(sp, pts);
    });
    /* contact avec la première masse au départ, puis vol libre jusqu'au choc, puis repos */
    var th = tau < D / 4 ? Math.asin(-Math.min(0, u0) / len) : tau < ti ? 0.72 * Math.sin(Math.PI * (tau - t0) / Tsw) : Math.asin(-Math.min(0, u0) / len);
    var bx = px - len * Math.sin(th), by = py + len * Math.cos(th);
    t_.set(rod, [[px, py], [bx, by]]); bob.setAttribute("cx", bx); bob.setAttribute("cy", by);
  };
} },
/* C : aile flexible en flottement (flexion et torsion déphasées) et sillage */
C: { T: 2.4, make: function (svg) {
  var t_ = tools(svg), T = 2.4, NR = 16;
  var half = range(14).map(function (u) { var x = u * u;
    return [x, 0.6 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x * x * x - 0.1036 * x * x * x * x)]; });
  var sec = half.concat(half.slice().reverse().map(function (p) { return [p[0], -p[1]]; }));
  function phi(e) { return (e * e * (6 - 4 * e + e * e)) / 3; }
  function point(e, xc, zc, t) {
    var w = TAU * t / T, h = 26 * phi(e) * Math.cos(w), al = 0.32 * Math.sin(Math.PI * e / 2) * Math.sin(w);
    var chord = 100 - 45 * e, x = (xc - 0.35) * chord, z = zc * chord * 1.3;
    var xr = Math.cos(al) * x + Math.sin(al) * z, zr = -Math.sin(al) * x + Math.cos(al) * z + h;
    return [62 + 380 * e + 0.8 * xr, 86 - 26 * e + 0.34 * xr - zr];
  }
  var wakes = [0.55, 0.78, 1].map(function () { return t_.add("ghost2"); });
  t_.set(t_.add("thick"), [[52, 40], [52, 132]]);
  var ribs = []; for (var i = 0; i <= NR; i++) ribs.push(t_.add("thin"));
  var le = t_.add(), te = t_.add(), tip = t_.add("thick");
  return function (t) {
    ribs.forEach(function (r, i) { t_.set(r, sec.map(function (p) { return point(i / NR, p[0], p[1], t); }), true); });
    t_.set(le, range(40).map(function (e) { return point(e, 0, 0, t); }));
    t_.set(te, range(40).map(function (e) { return point(e, 1, 0, t); }));
    t_.set(tip, sec.map(function (p) { return point(1, p[0], p[1], t); }), true);
    [0.55, 0.78, 1].forEach(function (e, k) {
      t_.set(wakes[k], range(60).map(function (s) { var p = point(e, 1, 0, t - 1.5 * s); return [p[0] + 95 * s, p[1] + 34 * s]; }));
    });
  };
} },
/* D : oscillateur de Van der Pol (mu = 2) : cycle limite dans le plan de phase et signal temporel */
D: { make: function (svg) {
  var t_ = tools(svg), mu = 2, dt = 0.002, x = 2, v = 0, i;
  function f(x, v) { return [v, mu * (1 - x * x) * v - x]; }
  function step() {
    var a = f(x, v), b = f(x + dt / 2 * a[0], v + dt / 2 * a[1]), c = f(x + dt / 2 * b[0], v + dt / 2 * b[1]), d = f(x + dt * c[0], v + dt * c[1]);
    x += dt / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0]); v += dt / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1]);
  }
  for (i = 0; i < 30000; i++) step();
  var orbit = [], prev = x, started = false;
  for (i = 0; i < 40000; i++) { prev = x; step(); var up = prev < 0 && x >= 0; if (up && started) break; if (up) started = true; if (started) orbit.push([x, v]); }
  var M = orbit.length;
  function at(u) { return orbit[Math.floor(mod(u, 1) * M) % M]; }
  function ph(p) { return [30 + 11.5 * p[0], 30 - 6.2 * p[1]]; }
  t_.set(t_.add("ghost"), [[2, 30], [58, 30]]); t_.set(t_.add("ghost"), [[30, 1], [30, 59]]);
  t_.set(t_.add("ghost2"), range(240).map(function (u) { return ph(at(u * 0.9999)); }), true);
  t_.set(t_.add("ghost"), [[72, 30], [198, 30]]);
  var trail = t_.add("thick"), link = t_.add("ghost"), sig = t_.add(), dot = t_.add("fill", "circle", { r: 2.6 }), dot2 = t_.add("fill", "circle", { r: 2.6 });
  return function (t) {
    var u = t / 4, p = at(u), a = ph(p), y = 30 - 11.5 * p[0];
    t_.set(trail, range(50).map(function (s) { return ph(at(u - 0.22 * (1 - s))); }));
    t_.set(sig, range(160).map(function (s) { return [72 + 126 * s, 30 - 11.5 * at(u - 1.6 * s)[0]]; }));
    t_.set(link, [a, [72, y]]);
    dot.setAttribute("cx", a[0]); dot.setAttribute("cy", a[1]); dot2.setAttribute("cx", 72); dot2.setAttribute("cy", y);
  };
}, T: 4 },
/* E : deux pendules couplés par un ressort (battements), pulsations dans le rapport 8/9 */
E: { T: 12, make: function (svg) {
  var t_ = tools(svg), T = 12, w1 = TAU * 16 / T, w2 = TAU * 18 / T;
  t_.set(t_.add(), [[4, 4], [78, 4]]);
  var rods = [t_.add(), t_.add()], sp = t_.add("thin"), bobs = [t_.add("fill", "circle", { r: 5 }), t_.add("fill", "circle", { r: 5 })];
  t_.set(t_.add("ghost"), [[92, 17], [198, 17]]); t_.set(t_.add("ghost"), [[92, 45], [198, 45]]);
  var s1 = t_.add(), s2 = t_.add();
  function th(k, t) { return (Math.cos(w1 * t) + (k ? -1 : 1) * Math.cos(w2 * t)) / 2; }
  return function (t) {
    var P = [0, 1].map(function (k) { var a = 0.42 * th(k, t), px = 24 + 36 * k;
      t_.set(rods[k], [[px, 4], [px + 48 * Math.sin(a), 4 + 48 * Math.cos(a)]]);
      bobs[k].setAttribute("cx", px + 48 * Math.sin(a)); bobs[k].setAttribute("cy", 4 + 48 * Math.cos(a));
      return [px + 28 * Math.sin(a), 4 + 28 * Math.cos(a)]; });
    var pts = [P[0]], dx = P[1][0] - P[0][0], dy = P[1][1] - P[0][1];
    for (var i = 1; i < 10; i++) pts.push([P[0][0] + dx * i / 10, P[0][1] + dy * i / 10 + (i % 2 ? -3 : 3)]);
    pts.push(P[1]); t_.set(sp, pts);
    [s1, s2].forEach(function (s, k) { t_.set(s, range(150).map(function (u) { return [92 + 106 * u, 17 + 28 * k - 11 * th(k, t - 6 * u)]; })); });
  };
} },
/* F : cerf-volant sur un huit couché, trajectoire visible et traînée */
F: { T: 5, make: function (svg) {
  var t_ = tools(svg);
  function pos(w) { return [122 + 66 * Math.sin(w), 28 + 20 * Math.sin(2 * w)]; }
  t_.set(t_.add("ghost2"), range(160).map(function (u) { return pos(TAU * u); }), true);
  t_.set(t_.add("ghost"), [[2, 58], [34, 58]]);
  var trail = t_.add("thick"), line = t_.add("thin"), kite = t_.add("body-fill");
  return function (t) {
    var w = TAU * t / 5, p = pos(w), a = Math.atan2(40 * Math.cos(2 * w), 66 * Math.cos(w)), c = Math.cos(a), s = Math.sin(a);
    t_.set(trail, range(40).map(function (u) { return pos(w - 1.6 * (1 - u)); }));
    line.setAttribute("d", "M10 58Q" + (10 + p[0]) / 2 + " " + ((58 + p[1]) / 2 + 9) + " " + p[0] + " " + p[1]);
    t_.set(kite, [[9, 0], [-2, -7], [-6, 0], [-2, 7]].map(function (q) { return [p[0] + c * q[0] - s * q[1], p[1] + s * q[0] + c * q[1]]; }), true);
  };
} }
};
var scene = scenes[svg.getAttribute("data-anim")];
if (!scene) return;
var draw = scene.make(svg);
if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { draw(scene.still || 0); return; }
draw(0);
requestAnimationFrame(function loop(ms) {
  draw(ms / 1000);
  requestAnimationFrame(loop);
});
})();
