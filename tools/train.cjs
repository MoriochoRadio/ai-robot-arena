// 서른 집안(다리 5 x 주무기 6)을 따로 키우며 서로 싸움 붙이는 진화.
// node tools/train.cjs out 세대수 씨앗 '{"warm":"이어갈 pop.json","tune":[...],"free":0}'   free: 이 세대까지 심판이 힘 조절값을 맞춤
const fs = require('fs'), path = require('path'), out = process.argv[2] || 'out', GEN = +process.argv[3] || 100, SEED = +process.argv[4] || 1;
const P = Object.assign({ per: 10, rounds: 8, elite: 2, hof: 90, save: 10, free: 60, tune: Array(11).fill(1), warm: null, threads: 4, from: 0 }, JSON.parse(process.argv[5] || '{}'));
(async () => {
  const K = 30, n = K * P.per, pool = require('./pool.cjs')(n + P.hof + 8, P.threads), AR = pool.AR, G = AR.G, r = AR.rng(SEED); fs.mkdirSync(out, { recursive: true });
  let pop = []; if (P.warm) pop = JSON.parse(fs.readFileSync(P.warm)).map(a => new Float32Array(a)); else for (let c = 0; c < K; c++) for (let i = 0; i < P.per; i++) pop.push(AR.intoClan(AR.randomGenome(r), c));
  let hof = [], log = [], tune = Float64Array.from(P.tune), fights = 0; const t0 = Date.now(), ema = Array(11).fill(0.5), pack = a => JSON.stringify(a.map(g => Array.from(g, x => +x.toFixed(4)))); pool.tune(tune);
  for (let gen = P.from; gen <= GEN; gen++) {
    pop.forEach((g, i) => pool.set(i, g)); hof.forEach((g, i) => pool.set(n + i, g)); const jobs = [], base = gen * 100003 + SEED * 7919;
    for (let k = 0; k < P.rounds; k++) { if (hof.length > 20 && k % 4 === 3) { for (let i = 0; i < n; i++) jobs.push([i, n + r.int(hof.length), base + jobs.length]); continue; }
      const o = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = r.int(i + 1); [o[i], o[j]] = [o[j], o[i]]; } for (let i = 0; i < n; i += 2) jobs.push([o[i], o[i + 1], base + jobs.length]); }
    const res = await pool.run(jobs); fights += jobs.length;
    const fit = new Float64Array(n), cnt = new Float64Array(n), W = Array(11).fill(0).map(() => [0, 0]), how = [0, 0, 0, 0, 0]; let T = 0, dealt = 0, lost = 0, blind = 0;
    res.forEach((f, q) => { const j = jobs[q]; T += f.t; how[f.how]++; dealt += f.dealt[0] + f.dealt[1]; lost += f.lost[0] + f.lost[1]; blind += f.blind;
      for (let s = 0; s < 2; s++) { const i = j[s]; if (i >= n) continue; const w = f.win === s ? 1 : 0, d = f.dealt[s], e = f.dealt[1 - s], idle = f.dealt[0] + f.dealt[1] < 10 ? 1 : 0;
        // 점수: 이기면 1, 때린 몫만큼 조금 더, KO로 이기면 조금 더, 서로 피하기만 하면 감점, 져도 오래 버티면 아주 조금
        fit[i] += w + 0.5 * d / (d + e + 20) + (w && f.how === 1 ? 0.15 : 0) - (idle ? 0.35 : 0) + (w ? 0 : 0.15 * f.t / 25); cnt[i]++;
        if (j[1 - s] < n && jobs[q][0] < n) { const c = AR.clan(pop[i]); for (const z of [c % 6, 6 + (c / 6 | 0)]) { W[z][0] += w; W[z][1]++; } } } });
    for (let i = 0; i < n; i++) fit[i] /= cnt[i]; for (let z = 0; z < 11; z++) { const p = W[z][0] / W[z][1]; ema[z] += 0.15 * (p - ema[z]); if (gen < P.free && gen > 5) tune[z] = Math.min(2.2, Math.max(0.45, tune[z] * Math.exp(-0.18 * (ema[z] - 0.5)))); } if (gen < P.free) pool.tune(tune);
    const next = [], best = [], ord = []; for (let c = 0; c < K; c++) ord.push([...Array(P.per).keys()].map(i => c * P.per + i).sort((a, b) => fit[b] - fit[a])); ord.forEach(o => best.push(pop[o[0]]));
    if (gen % P.save === 0) { fs.writeFileSync(path.join(out, 'g' + String(gen).padStart(4, '0') + '.json'), pack(best)); fs.writeFileSync(path.join(out, 'pop.json'), pack(pop)); if (gen) hof.push(...best); while (hof.length > P.hof) hof.splice(r.int(hof.length - 30), 1); }
    for (let c = 0; c < K; c++) { const o = ord[c]; for (let e = 0; e < P.elite; e++) next.push(pop[o[e]]);
      while (next.length < (c + 1) * P.per) { const a = pop[o[(r() * r() * 4) | 0]], u = r(); let ch;
        if (u < 0.4) { const L = (c / 6) | 0, w = c % 6, c2 = u < 0.18 ? L * 6 + r.int(6) : u < 0.34 ? r.int(5) * 6 + w : r.int(K), b = pop[ord[c2][r.int(2)]]; ch = AR.cross(a, b, r); ch = AR.mutate(ch, r, { rate: 0.04, w: 0.2, body: 0.06, swap: 0.01 }); }
        else ch = AR.mutate(a, r, u < 0.75 ? { rate: 0.05, w: 0.2, body: 0.07, swap: 0.02 } : { rate: 0.15, w: 0.4 }); next.push(AR.intoClan(ch, c)); } }
    const m = res.length, line = { gen, s: ((Date.now() - t0) / 1000) | 0, fights, t: +(T / m).toFixed(1), how: how.slice(1).map(x => Math.round(100 * x / m)), dealt: Math.round(dealt / m), lost: +(lost / m).toFixed(2), blind: +(blind / m).toFixed(2), win: W.map(a => Math.round(100 * a[0] / a[1])), tune: Array.from(tune, x => +x.toFixed(2)) };
    log.push(line); if (gen % 5 === 0) console.log(JSON.stringify(line)); fs.writeFileSync(path.join(out, 'log.json'), JSON.stringify(log)); pop = next;
  }
  pool.close();
})();
