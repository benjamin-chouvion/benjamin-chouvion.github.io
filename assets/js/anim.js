/* Petites animations des titres. Schémas illustratifs : amplitudes exagérées, fréquences arbitraires. */
(function () {
  var svg = document.querySelector("svg.anim");
  if (!svg) return;
  var NS = "http://www.w3.org/2000/svg", TAU = 2 * Math.PI;

  function add(cls, tag) {
    var e = document.createElementNS(NS, tag || "path");
    if (cls) e.setAttribute("class", cls);
    svg.appendChild(e);
    return e;
  }
  function path(pts, close) {
    return "M" + pts.map(function (p) { return p[0].toFixed(2) + " " + p[1].toFixed(2); }).join("L") + (close ? "Z" : "");
  }
  function set(e, pts, close) { e.setAttribute("d", path(pts, close)); }
  function range(n) { var a = []; for (var i = 0; i <= n; i++) a.push(i / n); return a; }
  function ground(x) {
    set(add(), [[x, 16], [x, 44]]);
    var d = "", side = x < 60 ? -1 : 1;
    for (var y = 20; y <= 44; y += 6) d += "M" + x + " " + y + "l" + 5 * side + " -5";
    add("ghost").setAttribute("d", d);
  }

  var scenes = {
    /* 2e mode de flexion d'une poutre encastrée-libre (Euler-Bernoulli) */
    beam: function () {
      var bL = 4.69409, s = 1.018467;
      var shape = range(40).map(function (x) {
        var z = bL * x;
        return [x, (Math.cosh(z) - Math.cos(z) - s * (Math.sinh(z) - Math.sin(z))) / 2];
      });
      ground(10);
      set(add("ghost"), [[10, 30], [112, 30]]);
      var beam = add();
      return function (t) {
        var q = 17 * Math.cos(TAU * t / 1.8);
        set(beam, shape.map(function (p) { return [10 + 102 * p[0], 30 + q * p[1]]; }));
      };
    },
    /* réponse libre d'un oscillateur amorti */
    decay: function () {
      var z = 0.07, pts = range(160).map(function (x) {
        var ph = TAU * 5 * x;
        return [6 + 108 * x, 30 - 24 * Math.exp(-z * ph) * Math.cos(Math.sqrt(1 - z * z) * ph)];
      });
      set(add("ghost"), [[6, 30], [114, 30]]);
      var line = add(), dot = add("fill", "circle");
      dot.setAttribute("r", 2.4);
      return function (t) {
        var i = Math.min(160, Math.floor(((t / 4) % 1) * 200));
        set(line, pts.slice(0, i + 1));
        dot.setAttribute("cx", pts[i][0]);
        dot.setAttribute("cy", pts[i][1]);
      };
    },
    /* profil en pilonnement et tangage déphasés (flottement) */
    airfoil: function () {
      var half = range(24).map(function (u) {
        var x = u * u;
        var y = 0.6 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x * x * x - 0.1036 * x * x * x * x);
        return [x, y];
      });
      var outline = half.concat(half.slice().reverse().map(function (p) { return [p[0], -p[1]]; }));
      var spring = add(), foil = add("body-fill"), axis = add("fill", "circle");
      set(add("ghost"), [[30, 58], [52, 58]]);
      axis.setAttribute("r", 2.2);
      return function (t) {
        var w = TAU * t / 1.6, h = 27 + 7 * Math.cos(w), a = 0.3 * Math.sin(w);
        var c = Math.cos(a), s = Math.sin(a);
        set(foil, outline.map(function (p) {
          var x = (p[0] - 0.35) * 76, y = p[1] * 76 * 1.4;
          return [41 + c * x - s * y, h + s * x + c * y];
        }), true);
        axis.setAttribute("cx", 41);
        axis.setAttribute("cy", h);
        var zig = [[41, h]], n = 6, top = h + 7, len = 54 - top;
        for (var i = 0; i <= n; i++) zig.push([41 + (i === 0 || i === n ? 0 : i % 2 ? -5 : 5), top + len * i / n]);
        zig.push([41, 58]);
        set(spring, zig);
      };
    },
    /* chaîne à trois masses, 3e mode */
    chain: function () {
      var shape = [Math.SQRT1_2, -1, Math.SQRT1_2], rest = [32, 60, 88];
      ground(6);
      ground(114);
      var springs = [0, 1, 2, 3].map(function () { return add(); });
      var masses = rest.map(function () {
        var m = add("body-fill", "rect");
        m.setAttribute("width", 12); m.setAttribute("height", 16); m.setAttribute("y", 22); m.setAttribute("rx", 2);
        return m;
      });
      return function (t) {
        var q = 6 * Math.cos(TAU * t / 1.4);
        var x = rest.map(function (r, i) { return r + q * shape[i]; });
        x.forEach(function (v, i) { masses[i].setAttribute("x", v - 6); });
        var ends = [6, x[0] - 6, x[0] + 6, x[1] - 6, x[1] + 6, x[2] - 6, x[2] + 6, 114];
        springs.forEach(function (sp, k) {
          var a = ends[2 * k], b = ends[2 * k + 1], pts = [[a, 30]];
          for (var i = 1; i < 8; i++) pts.push([a + (b - a) * i / 8, 30 + (i % 2 ? -4 : 4)]);
          pts.push([b, 30]);
          set(sp, pts);
        });
      };
    },
    /* roue aubagée : onde tournante à 3 diamètres nodaux */
    disk: function () {
      var N = 16, hub = add(null, "circle"), rim = add(null, "circle");
      [[hub, 4], [rim, 11]].forEach(function (c) {
        c[0].setAttribute("cx", 30); c[0].setAttribute("cy", 30); c[0].setAttribute("r", c[1]);
      });
      var blades = [];
      for (var k = 0; k < N; k++) blades.push(add());
      return function (t) {
        var w = TAU * t / 1.8;
        blades.forEach(function (b, k) {
          var th = TAU * k / N, d = 0.17 * Math.cos(3 * th - w);
          set(b, range(6).map(function (s) {
            var r = 11 + 18 * s, ang = th + d * s * s;
            return [30 + r * Math.cos(ang), 30 + r * Math.sin(ang)];
          }));
        });
      };
    },
    /* cerf-volant de traction décrivant des « huit » */
    kite: function () {
      set(add("ghost"), [[2, 57], [30, 57]]);
      var line = add(), kite = add("body-fill");
      return function (t) {
        var w = TAU * t / 5, x = 84 + 24 * Math.sin(w), y = 20 + 9 * Math.sin(2 * w);
        var a = Math.atan2(18 * Math.cos(2 * w), 24 * Math.cos(w)), c = Math.cos(a), s = Math.sin(a);
        line.setAttribute("d", "M10 57Q" + (10 + x) / 2 + " " + ((57 + y) / 2 + 9) + " " + x + " " + y);
        set(kite, [[10, 0], [-2, -8], [-6, 0], [-2, 8]].map(function (p) {
          return [x + c * p[0] - s * p[1], y + s * p[0] + c * p[1]];
        }), true);
      };
    }
  };

  var make = scenes[svg.getAttribute("data-anim")];
  if (!make) return;
  var draw = make();
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (still.matches) { draw(svg.getAttribute("data-anim") === "decay" ? 3.9 : 0); return; }
  draw(0);
  requestAnimationFrame(function loop(ms) {
    draw(ms / 1000);
    requestAnimationFrame(loop);
  });
})();
