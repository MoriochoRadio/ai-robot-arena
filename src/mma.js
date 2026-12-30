// 인간형 격투 물리와 신경망(WebAssembly)을 부르는 껍데기
AR_PART(function (root) {
  'use strict';
  const AR = root.AR, BL = [116 * 128, 128, 128 * 128, 128, 128 * 23, 23], OBS = 116;
  const MM = AR.MM = { SCALE: 1.3, GENE: 31, NB: 13, ROBOT: 106, DOJO: ['주먹', '발차기', '붙어 싸우기', '넘어뜨리기', '받아치기'], BODY: ['키', '팔', '다리', '덩치', '힘'], HOW: { 1: 'KO', 3: '판정', 4: '다운 KO', 5: '누르기' }, EV: { HIT: 1, BLOCK: 2, KD: 3, TD: 4, UP: 5, GRAB: 6, KO: 7, BELL: 8, COUNT: 9, PIN: 10 }, SNAP: { ROBOT: 106, HP: 91, NB: 13, STEP: 7, MISC: 91, SUP: -1 } };
  // 화면, 소리, 중계가 함께 쓰는 사건 번호로 바꿈
  const TO = { 1: 1, 2: 9, 3: 4, 4: 12, 5: 5, 6: 13, 7: 8, 8: 10, 9: 11, 10: 14 }, K = MM.SCALE;
  let mod = null; const bin = s => { s = root.atob(s); const b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); return b; };
  MM.unpackNet = t => { const b = bin(t).buffer, sc = new Float32Array(b, OBS * 8, BL.length), w = new Int16Array(b, OBS * 8 + BL.length * 4), n = new Float32Array(OBS * 2 + w.length); n.set(new Float32Array(b, 0, OBS * 2)); let o = 0; BL.forEach((len, k) => { for (let i = 0; i < len; i++, o++) n[OBS * 2 + o] = w[o] * sc[k]; }); return n; };
  MM.makeArena = function () {
    if (!mod) mod = new WebAssembly.Module(bin(root.MMA_WASM));
    const x = new WebAssembly.Instance(mod, {}).exports, mem = x.memory.buffer, F = (p, n) => new Float32Array(mem, p, n), N = x.geneLen(), g = [F(x.gene(0), N), F(x.gene(1), N)], net = [F(x.net(0), x.netLen()), F(x.net(1), x.netLen())], out = F(x.outp(), 96), ev = F(x.events(), 384), snap = F(x.snapshot(), 216), cond = F(x.cond(), 2), view = new Float32Array(216), cur = [null, null];
    const put = (k, a) => { g[k].set(a); const n = a.stage !== undefined && MM.nets[a.stage] || MM.gyms[MM.gymOf(a)]; if (cur[k] !== n) { net[k].set(n); cur[k] = n; } };
    const side = k => { const o = out.subarray(8 + k * 24, 32 + k * 24); return { hits: Array.from(o.subarray(0, 4)), dealt: Array.from(o.subarray(4, 8)), kd: o[8], td: o[9], ctrl: o[10], blk: o[11], work: o[12], ground: o[13], grab: o[14], hp: o[15], sta: o[16], slip: o[17] }; };
    return { x, noise: v => x.noise(v),
      // a, b: 유전자 31개. 신경망은 가장 많이 섞은 도장의 것. a.stage가 있으면 훈련 도중에 떼어 둔 것을 씀
      begin(a, b, seed) { put(0, a); put(1, b); x.begin(seed >>> 0); }, frame: () => x.frame(),
      fight(a, b, seed) { put(0, a); put(1, b); const win = x.fight(seed >>> 0); const p = [side(0), side(1)], sum = q => q.dealt[0] + q.dealt[1] + q.dealt[2] + q.dealt[3] + 8 * q.td + 3 * q.ctrl; return { win, how: out[1], t: out[2], dist: out[3], s: p, dealt: [sum(p[0]), sum(p[1])] }; },
      stats() { x.stats(); return { win: out[0], how: out[1], t: out[2], dist: out[3], s: [side(0), side(1)] }; },
      cond: () => ({ power: [cond[0], cond[1]], loose: [-1, -1] }), snapshot() { x.snapshot(); view.set(snap); for (let q = 0; q < 2; q++) for (let i = 0; i < 13; i++) { const o = q * 106 + i * 7; view[o] *= K; view[o + 1] *= K; view[o + 2] *= K; } return view; },
      events() { const n = x.nevents(), r = []; for (let i = 0; i < n; i++) { const e = i * 8; const t = ev[e]; r.push({ type: TO[t] || 0, raw: t, who: ev[e + 1], part: t < 3 ? (ev[e + 2] === 2 ? 1 : 0) : ev[e + 2], s: ev[e + 3], x: ev[e + 4] * K, y: ev[e + 5] * K, z: ev[e + 6] * K, w: t < 3 ? 10 + ev[e + 7] : ev[e + 7] }); } return r; },
      describe(gene) { g[0].set(gene); x.describe(0); const b = []; for (let i = 0; i < 13; i++) { const o = 5 + i * 4; b.push({ top: out[o] * K, bot: out[o + 1] * K, w: out[o + 2] * K, r: out[o + 3] * K }); } return { man: true, fist: 0.062 * K, mass: out[0], h: out[1], reach: out[2], power: out[3], tank: out[4], b }; } };
  };

  // ---------- 유전자: 몸 5, 도장 배합 5, 버릇(기본 자세에서 벗어난 정도) 21 ----------
  const cl = (x, a, b) => x < a ? a : x > b ? b : x; MM.nets = MM.nets || []; MM.gyms = MM.gyms || []; // nets: 훈련 도중의 것, gyms: 도장 다섯의 완성된 것
  MM.gymOf = g => { let b = 5; for (let i = 6; i < 10; i++) if (g[i] > g[b]) b = i; return b - 5; };
  MM.random = (r, z) => { const g = new Float32Array(31); for (let i = 0; i < 5; i++) g[i] = cl(0.5 + r.gauss() * 0.24, 0, 1); if (z === undefined) { for (let i = 5; i < 10; i++) g[i] = Math.pow(r(), 3); } else for (let i = 5; i < 10; i++) g[i] = i - 5 === z ? 1 : 0.06 * r(); for (let i = 10; i < 31; i++) g[i] = r.gauss() * 0.08; return MM.norm(g); };
  MM.norm = g => { let s = 1e-6; for (let i = 5; i < 10; i++) s += g[i] = Math.max(0, g[i]); for (let i = 5; i < 10; i++) g[i] /= s; return g; };
  MM.cross = (a, b, r) => { const c = new Float32Array(31), k = r(), m = r(); for (let i = 0; i < 5; i++) c[i] = r() < 0.5 ? a[i] : b[i]; for (let i = 5; i < 10; i++) c[i] = r() < 0.5 ? a[i] * k + b[i] * (1 - k) : (m < 0.5 ? a : b)[i]; for (let i = 10; i < 31; i++) c[i] = r() < 0.5 ? a[i] : b[i]; return MM.norm(c); };
  MM.mutate = (g, r, k) => { k = k === undefined ? 1 : k; const c = new Float32Array(g); for (let i = 0; i < 5; i++) if (r() < 0.4) c[i] = cl(c[i] + r.gauss() * 0.13 * k, 0, 1); for (let i = 5; i < 10; i++) if (r() < 0.4) c[i] = Math.max(0, c[i] + r.gauss() * 0.16 * k); for (let i = 10; i < 31; i++) if (r() < 0.3) c[i] = cl(c[i] + r.gauss() * 0.08 * k, -0.45, 0.45); return MM.norm(c); };
  // 스파링 스물네 판. 이긴 수와 함께 실제로 한 행동(버릇)을 잼: 판마다 맞힌 주먹, 팔꿈치, 발, 무릎, 넘어뜨리기, 누른 시간, 1초에 쓴 힘, 거리, 막은 수, KO로 이긴 비율
  MM.SPAR = 24;
  MM.spar = (A, g, opps, n) => { n = n || MM.SPAR; let w = 0; const h = Array(10).fill(0); let time = 0; for (let i = 0; i < n; i++) { const o = opps[i % opps.length], s = i & 1, f = s ? A.fight(o, g, 900 + i) : A.fight(g, o, 900 + i), q = f.s[s]; if (f.win === s) { w++; if (f.how === 1) h[9]++; } for (let k = 0; k < 4; k++) h[k] += q.hits[k]; h[4] += q.td; h[5] += q.ctrl; h[6] += q.work; h[7] += f.dist * f.t; h[8] += q.blk; time += f.t; } for (const i of [6, 7]) h[i] /= time; for (const i of [0, 1, 2, 3, 4, 5, 8]) h[i] = h[i] / time * 30; h[9] /= n; return { spar: [w, n], hab: h.map(x => Math.round(x * 100) / 100) }; };
  // 두 부모에게서 후보 열둘을 만들어 겨루게 하고 하나를 남김
  MM.breed = (A, a, b, opps, r, tick) => { let pool = [], n = 0; const say = tick || (() => {}), test = (g, k) => { const t = AR.trial(A, g, opps, k, r.int(1e6)); g.sum = (g.sum || 0) + t.s * k; g.n = (g.n || 0) + k; n += k; }, rank = () => pool.sort((x, y) => y.sum / y.n - x.sum / x.n); for (let i = 0; i < 12; i++) { let c = MM.cross(a, b, r); if (r() < 0.8) c = MM.mutate(c, r); test(c, 4); pool.push(c); say((i + 1) / 20); } rank(); pool = pool.slice(0, 4); pool.forEach((c, i) => { test(c, 8); say(0.6 + i * 0.1); }); rank(); return { g: new Float32Array(pool[0]), cand: 12, fights: n }; };
  // 내 선수 훈련: 몸은 그대로 두고 도장 배합과 버릇만 진화
  MM.drill = (A, g, opps, r) => { const st = { best: new Float32Array(g), round: 0 }; let elite = [st.best]; const keep = c => { c.set(g.subarray(0, 5)); return c; }; st.step = () => { const seed = r.int(1e6), all = elite.map(x => ({ g: x })); while (all.length < 9) all.push({ g: keep(MM.mutate(r.pick(elite), r, 0.8)) }); for (const c of all) c.s = AR.trial(A, c.g, opps, 6, seed).s; all.sort((x, y) => y.s - x.s); const f = all.slice(0, 3); for (const c of f) c.s = (c.s * 6 + AR.trial(A, c.g, opps, 8, seed + 1).s * 8) / 14; f.sort((x, y) => y.s - x.s); elite = f.slice(0, 2).map(x => x.g); st.best = elite[0]; st.round++; return st; }; return st; };

  // ---------- 잰 버릇으로 붙이는 이름 ----------
  // hab: 30초마다 맞힌 주먹, 팔꿈치, 발, 무릎, 넘어뜨리기, 누른 초 | 1초에 쓴 힘, 거리, 막기, KO 비율. avg는 선수 전체의 평균
  MM.STYLES = [{ id: 0, name: '주먹파' }, { id: 1, name: '발차기파' }, { id: 2, name: '근접파' }, { id: 3, name: '넘기기파' }, { id: 4, name: '거리파' }];
  MM.COLORS = ['#f08a24', '#2f8a58', '#8e4fb0', '#1c7890', '#b9a22e'];
  // prof: 도장마다 잰 평균 행동. 실제 행동이 어느 도장의 평균과 가장 닮았는지로 이름을 붙임
  // 도장별 평균 버릇: 유전자에서 가장 많이 섞은 도장으로 묶음
  MM.profiles = list => { const S = [0, 1, 2, 3, 4].map(() => Array(8).fill(0)), n = [0, 0, 0, 0, 0]; for (const f of list) { const k = MM.gymOf(f.g); n[k]++; for (let i = 0; i < 8; i++) S[k][i] += f.hab[i]; } return S.map((s, k) => s.map(v => v / Math.max(1, n[k]))); };
  MM.styleOf = (h, avg, prof) => { if (!h || !avg || !prof) return null; let b = 0, bd = 1e9; prof.forEach((p, k) => { let d = 0; for (let i = 0; i < 8; i++) { const e = 0.15 * avg[i], x = Math.log((h[i] + e) / (p[i] + e)); d += x * x * (i > 5 ? 9 : 1); } if (d < bd) { bd = d; b = k; } }); return MM.STYLES[b]; };
  // 배당에 넣는 공개 숫자
  // 도장끼리의 상성: 화면에 보여 주는 상성표에서 가져온 유불리와, 어느 도장인지
  MM.tab = null; MM.clash = (x, y) => { const top = z => { let b = 0; for (let i = 1; i < 5; i++) if (z[i] > z[b]) b = i; return b; }, i = top(x), j = top(y), l = v => Math.log(Math.max(2, Math.min(98, v)) / (100 - Math.max(2, Math.min(98, v)))); return [i === j || !MM.tab ? 0 : (l(MM.tab[i][j]) - l(MM.tab[j][i])) / 2].concat([0, 1, 2, 3].map(k => (i === k) - (j === k))); };
  MM.features = (a, b, la, lb, h) => { const lg = AR.house.logit; return [lg(a.spar) - lg(b.spar), (a.d.mass - b.d.mass) / 10, (a.d.reach - b.d.reach) * 10, (a.d.power - b.d.power) / 10, h ? lg(h) : 0, (a.champ ? 1 : 0) - (b.champ ? 1 : 0), a.g[5] - b.g[5], a.g[6] - b.g[6], a.g[7] - b.g[7], a.g[8] - b.g[8], (a.kind === 'child' ? 1 : 0) - (b.kind === 'child' ? 1 : 0)].concat(MM.clash(a.g.slice(5, 10), b.g.slice(5, 10))); };
});
