// 훈련소: 점수 매기기, 자식 고르기, 내 로봇 훈련. 웹 워커와 node가 같은 코드를 씁니다.
AR_PART(function (root) {
  'use strict';
  const AR = root.AR, G = AR.G;
  // 진화가 보는 점수. 이기면 1, 때린 몫만큼 조금 더, KO면 조금 더, 서로 피하기만 하면 감점
  AR.score = (f, s) => { const w = f.win === s ? 1 : 0, d = f.dealt[s], e = f.dealt[1 - s]; return w + 0.5 * d / (d + e + 20) + (w && f.how === 1 ? 0.15 : 0) - (d + e < 10 ? 0.35 : 0) + (w ? 0 : 0.15 * f.t / 25); };
  // n판 붙여 평균 점수와 이긴 수
  AR.trial = function (A, g, opps, n, seed) { let s = 0, w = 0; for (let i = 0; i < n; i++) { const o = opps[(i + seed) % opps.length], side = i & 1, f = side ? A.fight(o, g, seed * 131 + i) : A.fight(g, o, seed * 131 + i); s += AR.score(f, side); if (f.win === side) w++; } return { s: s / n, w, n }; };
  // 두 로봇만 n판. 자리를 번갈아 바꿈. a가 이긴 수
  AR.duel = function (A, a, b, n, seed) { let w = 0; for (let i = 0; i < n; i++) if (i & 1 ? A.fight(b, a, seed + i).win === 1 : A.fight(a, b, seed + i).win === 0) w++; return w; };
  // 공개 스파링: 늘 같은 열두 상대와 네 판씩
  AR.spar = (A, g, panel, seed) => { const t = AR.trial(A, g, panel, 48, seed || 7); return [t.w, t.n]; };
  // 두 부모에게서 후보를 많이 만들어 겨루게 하고 가장 나은 하나를 남김
  AR.breed = function (A, a, b, opps, r, tick) {
    const say = tick || (() => {}); let tried = 0; const legs = r() < 0.5 ? a[0] : b[0];
    const make = () => { const p = r() < 0.5, x = p ? a : b, y = p ? b : a; let c = AR.cross(x, y, r); if (r() < 0.75) c = AR.mutate(c, r, { rate: 0.05, w: 0.2, body: 0.08, swap: 0.03 }); if ((legs | 0) !== (c[0] | 0) && r() < 0.7) { const q = (a[0] | 0) === (legs | 0) ? a : b; c.set(q.subarray(0, G.BODY)); c.set(q.subarray(G.DRV), G.DRV); } return c; };
    let pool = []; const test = (g, n) => { g.n = (g.n || 0) + n; const t = AR.trial(A, g, opps, n, r.int(1e6)); g.sum = (g.sum || 0) + t.s * n; tried += n; }, rank = () => pool.sort((x, y) => y.sum / y.n - x.sum / x.n);
    for (let i = 0; i < 24; i++) { const c = make(); test(c, 6); pool.push(c); } say(0.4); rank(); pool = pool.slice(0, 7); pool.forEach(c => test(c, 8)); rank(); say(0.55); const top = pool.slice(0, 3);
    for (let i = 0; i < 15; i++) { const c = AR.mutate(top[i % 3], r, { rate: 0.05, w: 0.18, body: 0.05, swap: 0 }); test(c, 8); pool.push(c); } say(0.85); rank(); pool = pool.slice(0, 5); pool.forEach(c => test(c, 12)); rank(); say(1);
    const g = new Float32Array(pool[0]); return { g, cand: 39, fights: tried };
  };
  // 몸은 그대로 두고 버릇(두뇌)만 훈련. 한 세대씩 불러 씀
  AR.drill = function (A, g, opps, r) {
    const st = { best: new Float32Array(g), round: 0 }, head = G.BODY; let elite = [st.best];
    const keep = c => { c.set(g.subarray(0, head)); for (let k = 0; k < 2; k++) c.set(g.subarray(head + k * G.ONE, head + k * G.ONE + G.ARM), head + k * G.ONE); return c; };
    st.step = function () { const seed = r.int(1e6), all = elite.map(x => ({ g: x })); while (all.length < 16) all.push({ g: keep(AR.mutate(r.pick(elite), r, r() < 0.6 ? { rate: 0.06, w: 0.2 } : { rate: 0.15, w: 0.45 })) }); for (const c of all) c.s = AR.trial(A, c.g, opps, 8, seed).s; all.sort((x, y) => y.s - x.s); const f = all.slice(0, 5); for (const c of f) c.s = (c.s * 8 + AR.trial(A, c.g, opps, 12, seed + 1).s * 12) / 20; f.sort((x, y) => y.s - x.s); elite = f.slice(0, 3).map(x => x.g); st.best = elite[0]; st.round++; return st; }; return st;
  };
});
