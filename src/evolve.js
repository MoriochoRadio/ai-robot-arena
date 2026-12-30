// 유전자를 만들고, 섞고, 조금씩 바꾸는 곳
AR_PART(function (root) {
  'use strict';
  const AR = root.AR, G = AR.G, cl = (x, a, b) => x < a ? a : x > b ? b : x;
  // 정수 유전자: 몸 0 다리, 1 몸통 방향 / 팔 0 개수, 6 무기
  AR.randomGenome = function (r, legs) {
    const g = new Float32Array(G.LEN); for (let i = 0; i < G.BODY; i++) g[i] = r(); g[0] = (legs === undefined ? r.int(5) : legs) + 0.5; g[1] = r.int(3) + 0.5;
    for (let k = 0; k < 2; k++) { const o = G.BODY + k * G.ONE; for (let i = 0; i < G.ARM; i++) g[o + i] = r(); g[o] = (k ? r.pick([0, 0, 1, 2, 3]) : r.pick([1, 2, 3, 3])) + 0.5; g[o + 6] = r.int(6) + 0.5; for (let i = G.ARM; i < G.ONE; i++) g[o + i] = r.gauss() * 0.6; }
    for (let i = G.DRV; i < G.LEN; i++) g[i] = r.gauss() * 0.6; return g;
  };
  // 집안 = 다리 5 x 주무기 6 = 서른
  AR.clan = g => (g[0] | 0) * 6 + (g[G.BODY + 6] | 0);
  AR.intoClan = (g, c) => { g[0] = ((c / 6) | 0) + 0.5; g[G.BODY + 6] = c % 6 + 0.5; return g; };
  // 섞기: 몸통과 다리, 운전 습관, 팔(모양과 버릇이 한 묶음)을 덩어리째 물려받음
  AR.cross = function (a, b, r) {
    const c = new Float32Array(a), from = { arm0: 0, arm1: 0, drive: 0 };
    for (let k = 0; k < 2; k++) if (r() < 0.4) { const o = G.BODY + k * G.ONE, s = r() < 0.75 ? k : 1 - k, p = G.BODY + s * G.ONE; if (k || b[p] >= 1) { c.set(b.subarray(p, p + G.ONE), o); from['arm' + k] = 1; } }
    if ((a[0] | 0) === (b[0] | 0) && r() < 0.35) { c.set(b.subarray(G.DRV), G.DRV); from.drive = 1; }
    for (let i = 2; i < G.BODY; i++) if (r() < 0.25) c[i] = b[i];
    c.from = from; return c;
  };
  AR.mutate = function (g, r, s) {
    const o = Object.assign({ body: 0.12, rate: 0.12, w: 0.25, swap: 0.05, legs: 0 }, s), c = new Float32Array(g);
    for (let i = 2; i < G.BODY; i++) if (r() < 0.25) c[i] = cl(c[i] + r.gauss() * o.body, 0, 1);
    if (r() < o.swap) c[1] = r.int(3) + 0.5; if (r() < o.legs) c[0] = r.int(5) + 0.5;
    for (let k = 0; k < 2; k++) { const p = G.BODY + k * G.ONE; for (let i = 1; i < G.ARM; i++) if (i !== 6 && r() < 0.25) c[p + i] = cl(c[p + i] + r.gauss() * o.body, 0, 1);
      if (r() < o.swap) c[p + 6] = r.int(6) + 0.5; if (r() < o.swap) c[p] = r.pick(k ? [0, 1, 2, 3] : [1, 2, 3]) + 0.5;
      const e = r() < 0.7; if (e) for (let i = p + G.ARM; i < p + G.ONE; i++) if (r() < o.rate) c[i] = cl(c[i] + r.gauss() * o.w, -4, 4); }
    if (r() < 0.7) for (let i = G.DRV; i < G.LEN; i++) if (r() < o.rate) c[i] = cl(c[i] + r.gauss() * o.w, -4, 4);
    return c;
  };
});
