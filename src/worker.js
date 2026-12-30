// 웹 워커: 시키는 훈련을 하나씩 처리
AR_PART(function (root) {
  'use strict';
  const AR = root.AR; if (typeof root.importScripts !== 'function' && !root.AR_IS_WORKER) return;
  let A = null, panel = [], stop = 0, K = null; const MM = () => AR.MM;
  // 리그마다 쓰는 물리와 섞는 법이 다름. 결과 모양은 같음
  const JUNK = { spar: g => ({ spar: AR.spar(A, g, panel) }), breed: (m, r, t) => AR.breed(A, m.a, m.b, m.opps.concat(panel), r, t), drill: (g, r) => AR.drill(A, g, panel, r) };
  const MAN = { spar: g => MM().spar(A, g, panel), breed: (m, r, t) => MM().breed(A, m.a, m.b, m.opps.concat(panel), r, t), drill: (g, r) => MM().drill(A, g, panel, r) };
  root.onmessage = e => { const m = e.data; try {
    if (m.op === 'init') { if (m.kind === 'man') { MM().nets = [m.net]; A = MM().makeArena(); K = MAN; } else { AR.TUNE = m.tune; A = AR.makeArena(); K = JUNK; } panel = m.panel; root.postMessage({ id: m.id, ok: 1 }); }
    else if (m.op === 'spar') root.postMessage(Object.assign({ id: m.id }, K.spar(m.g)));
    else if (m.op === 'breed') { const r = AR.rng(m.seed), b = K.breed(m, r, p => root.postMessage({ id: m.id, p })); root.postMessage(Object.assign({ id: m.id, g: b.g, cand: b.cand, fights: b.fights }, K.spar(b.g))); }
    else if (m.op === 'odds') root.postMessage({ id: m.id, w: AR.duel(A, m.a, m.b, m.n, m.seed), n: m.n });
    else if (m.op === 'stop') stop = m.what;
    else if (m.op === 'drill') { const d = K.drill(m.g, AR.rng(m.seed)), first = K.spar(m.g).spar; root.postMessage({ id: m.id, first }); const step = () => { if (stop === m.id || d.round >= m.rounds) { root.postMessage(Object.assign({ id: m.id, g: d.best, done: 1 }, K.spar(d.best))); return; } d.step(); root.postMessage({ id: m.id, round: d.round, spar: K.spar(d.best).spar }); setTimeout(step, 0); }; step(); }
  } catch (err) { root.postMessage({ id: m.id, error: String(err && err.message || err) }); } };
});
