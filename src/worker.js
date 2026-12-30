// 웹 워커: 시키는 훈련을 하나씩 처리
AR_PART(function (root) {
  'use strict';
  const AR = root.AR; if (typeof root.importScripts !== 'function' && !root.AR_IS_WORKER) return;
  let A = null, panel = [], stop = 0;
  root.onmessage = e => { const m = e.data; try {
    if (m.op === 'init') { AR.TUNE = m.tune; A = AR.makeArena(); panel = m.panel; root.postMessage({ id: m.id, ok: 1 }); }
    else if (m.op === 'spar') root.postMessage({ id: m.id, spar: AR.spar(A, m.g, panel) });
    else if (m.op === 'breed') { const r = AR.rng(m.seed), b = AR.breed(A, m.a, m.b, m.opps.concat(panel), r, p => root.postMessage({ id: m.id, p })); root.postMessage({ id: m.id, g: b.g, cand: b.cand, fights: b.fights, spar: AR.spar(A, b.g, panel) }); }
    else if (m.op === 'odds') { let w = 0; for (let i = 0; i < m.n; i++) if (A.fight(m.a, m.b, m.seed + i).win === 0) w++; root.postMessage({ id: m.id, w, n: m.n }); }
    else if (m.op === 'stop') stop = m.what;
    else if (m.op === 'drill') { const d = AR.drill(A, m.g, panel, AR.rng(m.seed)), first = AR.spar(A, m.g, panel); root.postMessage({ id: m.id, first }); const step = () => { if (stop === m.id || d.round >= m.rounds) { root.postMessage({ id: m.id, g: d.best, spar: AR.spar(A, d.best, panel), done: 1 }); return; } d.step(); root.postMessage({ id: m.id, round: d.round, spar: AR.spar(A, d.best, panel) }); setTimeout(step, 0); }; step(); }
  } catch (err) { root.postMessage({ id: m.id, error: String(err && err.message || err) }); } };
});
