// 물리(WebAssembly)를 부르는 얇은 껍데기와 유전자 지도
AR_PART(function (root) {
  'use strict';
  const AR = root.AR;
  AR.rng = function (seed) { let a = (seed >>> 0) || 1; const f = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; f.gauss = () => Math.sqrt(-2 * Math.log(1 - f())) * Math.cos(6.283185307 * f()); f.int = n => (f() * n) | 0; f.pick = a => a[(f() * a.length) | 0]; return f; };
  AR.LEGS = ['바퀴', '두 발', '거미 다리', '스프링 외발', '무한궤도'];
  AR.WEAPONS = ['고무장갑 주먹', '망치', '포크', '선풍기 날', '프라이팬', '뚫어뻥'];
  AR.HOW = { 1: 'KO', 2: '장외', 3: '판정', 4: '다운 KO' };
  AR.EV = { HIT: 1, ARMOFF: 2, HEADOFF: 3, DOWN: 4, UP: 5, STICK: 6, OUT: 7, KO: 8, CLASH: 9, TIME: 10, COUNT: 11, TAKE: 12, HOLD: 13, PIN: 14 };
  let mod = null;
  const bytes = () => { const s = root.atob(root.ARENA_WASM), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); return b; };
  // 경기 하나를 담는 기계. 화면용과 훈련용이 서로 섞이지 않게 따로 만듭니다.
  AR.makeArena = function () {
    if (!mod) mod = new WebAssembly.Module(bytes());
    const x = new WebAssembly.Instance(mod, {}).exports, mem = x.memory.buffer, F = (p, n) => new Float32Array(mem, p, n), N = x.genLen(0);
    const g = [F(x.gen(0), N), F(x.gen(1), N)], out = F(x.outp(), 256), ev = F(x.events(), 512), snapP = x.snapshot(), snap = F(snapP, 2 * 130 + 4), cond = F(x.cond(), 4), tune = F(x.tune(), 11); if (AR.TUNE) tune.set(AR.TUNE);
    return {
      N, tune, load(a, b) { g[0].set(a); if (b) g[1].set(b); },
      fight(a, b, seed) { g[0].set(a); g[1].set(b); const win = x.fight(seed >>> 0); return { win, how: out[1], t: out[2], hp: [out[3], out[4]], dealt: [out[5], out[6]], downs: [out[7], out[8]], dist: out[9], lost: [out[10], out[11]], blind: [out[12], out[13]] }; },
      begin(a, b, seed) { g[0].set(a); g[1].set(b); x.begin(seed >>> 0); }, frame: () => x.frame(),
      cond: () => ({ power: [cond[0], cond[1]], loose: [cond[2], cond[3]] }),
      snapshot() { x.snapshot(); return snap; },
      events() { const n = x.nevents(), r = []; for (let i = 0; i < n; i++) { const e = i * 8; r.push({ type: ev[e], who: ev[e + 1], part: ev[e + 2], s: ev[e + 3], x: ev[e + 4], y: ev[e + 5], z: ev[e + 6], w: ev[e + 7] }); } return r; },
      brain(who, arm) { const n = arm < 0 ? AR.G.ND : AR.G.NI; return Array.from(F(x.brain(who, arm), n)); },
      describe(a) { g[0].set(a); x.describe(0); const o = out, arms = []; for (let i = 0; i < 4; i++) { const p = 20 + i * 14; if (o[p]) arms.push({ slot: i, weapon: o[p + 1], size: o[p + 2], l1: o[p + 3], l2: o[p + 4], th: o[p + 5], mount: [o[p + 6], o[p + 7], o[p + 8]], tipR: o[p + 9], tipZ: o[p + 10], mass: o[p + 11], mir: o[p + 12], gene: o[p + 13] }); }
        const d = { legs: o[0], axis: o[1], r: o[2], hl: o[3], up: o[4], headR: o[5], legH: o[6], sw: o[7], sl: o[8], ns: o[9], na: o[10], mass: o[11], hp: o[12], vmax: o[13], ride: o[14], reach: o[15], hit: o[16], armHp: o[17], headY: o[18], headZ: o[19], arms };
        x.supports(); d.sup = []; for (let i = 0; i < d.ns; i++) d.sup.push([o[i * 2], o[i * 2 + 1]]); return d; }
    };
  };
  const L = (() => { const t = []; const x = new WebAssembly.Instance(mod = mod || new WebAssembly.Module(bytes()), {}).exports; for (let i = 0; i < 10; i++) t.push(x.genLen(i)); return t; })();
  AR.G = { LEN: L[0], BODY: L[1], ONE: L[2], ARM: L[3], ND: L[4], HD: L[5], OD: L[6], NI: L[7], HI: L[8], OI: L[9] };
  AR.G.DRV = AR.G.BODY + 2 * AR.G.ONE;
  AR.SNAP = { ROBOT: 10 * 9 + 6 * 4 + 16, BODY: 9, SUP: 90, MISC: 114, HP: 8, NB: 10, STEP: 9 };
});
