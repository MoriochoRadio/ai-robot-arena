// 경기를 여러 스레드로 나눠 돌림. 유전자는 공유 메모리로 넘김
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads'), os = require('os');
if (!isMainThread) {
  const AR = require('./load.cjs')(), A = AR.makeArena(), N = AR.G.LEN, G = new Float32Array(workerData.sab);
  parentPort.on('message', m => { if (m.tune) return A.tune.set(m.tune); const j = m.jobs, out = new Float32Array(j.length / 3 * 12); for (let i = 0, k = 0; i < j.length; i += 3, k += 12) { const f = A.fight(G.subarray(j[i] * N, j[i] * N + N), G.subarray(j[i + 1] * N, j[i + 1] * N + N), j[i + 2]); out.set([f.win, f.how, f.t, f.hp[0], f.hp[1], f.dealt[0], f.dealt[1], f.dist, f.lost[0], f.lost[1], f.downs[0] + f.downs[1], f.blind[0] + f.blind[1]], k); } parentPort.postMessage({ id: m.id, out }, [out.buffer]); });
}
module.exports = function (cap, threads) {
  const AR = require('./load.cjs')(), sab = new SharedArrayBuffer(cap * AR.G.LEN * 4), G = new Float32Array(sab), n = threads || os.cpus().length, ws = [];
  for (let i = 0; i < n; i++) ws.push(new Worker(__filename, { workerData: { sab } }));
  return { AR, N: AR.G.LEN, set(i, g) { G.set(g, i * AR.G.LEN); }, get(i) { return G.slice(i * AR.G.LEN, (i + 1) * AR.G.LEN); },
    run(jobs) { // [a, b, seed]의 목록 -> 결과 목록
      return new Promise(done => { const chunk = 24, res = new Array(jobs.length); let next = 0, left = Math.ceil(jobs.length / chunk); if (!left) return done(res);
        const give = w => { if (next >= jobs.length) { w.removeAllListeners('message'); return; } const from = next, part = jobs.slice(from, from + chunk); next += chunk; w.removeAllListeners('message'); w.on('message', m => { for (let i = 0; i < part.length; i++) { const o = m.out.subarray(i * 12, i * 12 + 12); res[from + i] = { win: o[0], how: o[1], t: o[2], hp: [o[3], o[4]], dealt: [o[5], o[6]], dist: o[7], lost: [o[8], o[9]], downs: o[10], blind: o[11] }; } if (--left === 0) done(res); give(w); }); const j = new Uint32Array(part.length * 3); part.forEach((p, i) => j.set(p, i * 3)); w.postMessage({ id: from, jobs: j }); };
        ws.forEach(give); }); },
    tune(t) { ws.forEach(w => w.postMessage({ tune: Array.from(t) })); }, close() { process.exit(0); } };
};
