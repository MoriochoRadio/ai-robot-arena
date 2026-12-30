// 도박장 장부: 배당, 내기, 대진표, 세대 교체, 챔피언 벽. 화면과 상관없는 계산만 있습니다.
(function (root) {
  'use strict';
  const AR = root.AR, H = AR.house = {}, F = ['스파링', '무게', '체력', '팔 길이', '빠르기', '팔 수', '헐거운 팔', '맞대결 연습', '지난 챔피언'];
  // 유전자를 글자로 (2바이트씩)
  H.pack = g => { const a = new Int16Array(g.length); for (let i = 0; i < a.length; i++) a[i] = Math.round(Math.max(-7.99, Math.min(7.99, g[i])) * 4096); const b = new Uint8Array(a.buffer); let s = ''; for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]); return root.btoa(s); };
  H.unpack = t => { const s = root.atob(t), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); const a = new Int16Array(b.buffer), g = new Float32Array(a.length); for (let i = 0; i < g.length; i++) g[i] = a[i] / 4096; return g; };
  H.unpackAll = t => { const a = H.unpack(t), n = a.length / AR.G.LEN, r = []; for (let i = 0; i < n; i++) r.push(a.slice(i * AR.G.LEN, (i + 1) * AR.G.LEN)); return r; };

  // ---------- 배당 ----------
  // 공개된 정보로만 이길 확률을 셈함. 그날 컨디션은 도박장도 모르고, 맞대결 연습은 열두 판뿐이라 궁합도 어림만 함
  const logit = H.logit = s => Math.log((s[0] + 1) / (s[1] - s[0] + 1));
  H.features = (a, b, la, lb, h) => [logit(a.spar) - logit(b.spar), (a.d.mass - b.d.mass) / 3, (a.d.hp - b.d.hp) / 50, a.d.reach - b.d.reach, a.d.vmax - b.d.vmax, a.d.na - b.d.na, (la >= 0 ? 1 : 0) - (lb >= 0 ? 1 : 0), h ? logit(h) : 0, (a.champ ? 1 : 0) - (b.champ ? 1 : 0)];
  H.FEATURES = F;
  // 리그마다 다른 것: 배당에 넣는 숫자, 계수, 이름 짓기, 유전자 길이
  H.K = null; H.use = K => { H.K = K; };
  H.prob = (a, b, la, lb, h) => { const x = (H.K ? H.K.features : H.features)(a, b, la === undefined ? -1 : la, lb === undefined ? -1 : lb, h), w = H.K && H.K.odds || AR.ODDS || [0.6, 0, 0, 0, 0, 0, -0.3, 0.6]; let s = 0; for (let i = 0; i < x.length; i++) s += w[i] * x[i]; const c = H.K && H.K.clip || 0.07; return Math.max(c, Math.min(1 - c, 1 / (1 + Math.exp(-s)))); };
  H.odds = p => Math.round(100 / p) / 100; // 수수료 없음: 기대값이 1이 되는 배당
  // 맞대결 연습 전적: [a가 이긴 수, 판수]
  H.DUEL = 12; H.duel = (L, a, b) => { const k = L.h && L.h[Math.min(a.id, b.id) + '-' + Math.max(a.id, b.id)]; return k ? (a.id < b.id ? k : [k[1] - k[0], k[1]]) : null; };
  H.setDuel = (L, a, b, w, n) => { L.h = L.h || {}; L.h[Math.min(a.id, b.id) + '-' + Math.max(a.id, b.id)] = a.id < b.id ? [w, n] : [n - w, n]; };
  // 우승 확률: 대진표를 따라 곱함
  H.outright = (robots, L) => { let cur = robots.map((r, i) => { const o = Array(8).fill(0); o[i] = 1; return o; }); while (cur.length > 1) { const nx = []; for (let i = 0; i < cur.length; i += 2) { const o = Array(8).fill(0); for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) if (cur[i][a] && cur[i + 1][b]) { const p = cur[i][a] * cur[i + 1][b], q = H.prob(robots[a], robots[b], -1, -1, L && H.duel(L, robots[a], robots[b])); o[a] += p * q; o[b] += p * (1 - q); } nx.push(o); } cur = nx; } return cur[0]; };

  // ---------- 리그 ----------
  H.fresh = () => ({ v: 1, gen: 0, coins: 1000, next: 1, roster: [], m: [], at: 0, bet: null, cup: null, hall: [], folk: {}, st: { n: 0, hit: 0, put: 0, got: 0, best: 0, fights: 0, up: 0 }, mine: null, champs: 0 });
  const folk = (L, r) => { L.folk[r.id] = { n: r.name, k: r.look, p: r.pa || [], b: r.born, m: r.kind === 'mine' ? 1 : 0 }; };
  H.robot = function (L, A, g, look, o) { g = H.unpack(H.pack(g)); /* 저장했다 꺼낸 것과 똑같은 값으로 싸우게 */ const taken = new Set(L.roster.map(r => r.name).concat(Object.values(L.folk).map(f => f.n))), r = Object.assign({ id: L.next++, name: o && o.name || (H.K && H.K.nameOf || AR.nameOf)(g, look, taken), g, look, born: L.gen, pa: [], rec: [0, 0], champ: 0, spar: [24, 48], kind: 'new' }, o || {}); r.d = A.describe(g); folk(L, r); return r; };
  // 여덟 대를 섞어 대진표를 짬. 지난 챔피언은 1번 자리
  H.draw = function (L, r) { const rs = L.roster.slice(); for (let i = rs.length - 1; i > 0; i--) { const j = r.int(i + 1); [rs[i], rs[j]] = [rs[j], rs[i]]; } const c = rs.findIndex(x => x.champ && x.kind === 'champ'); if (c > 0) [rs[0], rs[c]] = [rs[c], rs[0]]; L.roster = rs; L.m = []; for (let i = 0; i < 4; i++) L.m.push(H.match(rs[i * 2].id, rs[i * 2 + 1].id, r)); for (let i = 0; i < 3; i++) L.m.push(H.match(0, 0, r)); L.at = 0; L.bet = null; L.cup = null; L.h = {}; };
  H.match = (a, b, r) => ({ a, b, seed: (r() * 4294967296) >>> 0, win: -1 });
  H.by = (L, id) => L.roster.find(r => r.id === id);
  H.ROUND = i => i < 4 ? '8강' : i < 6 ? '4강' : '결승';
  // 결과를 적고 다음 자리로 올림. 내기도 정산
  H.settle = function (L, res) { const i = L.at, m = L.m[i], w = res.win === 0 ? m.a : m.b, l = res.win === 0 ? m.b : m.a, W = H.by(L, w), X = H.by(L, l); m.win = res.win; m.how = res.how; m.t = res.t; W.rec[0]++; X.rec[1]++; L.st.fights++; let pay = 0, cup = 0; const p = m.p === undefined ? 0.5 : m.p; m.upset = (res.win === 0 ? p : 1 - p) < 0.4; if (m.upset) L.st.up++;
    if (L.bet) { const b = L.bet; L.st.n++; L.st.put += b.n; if (b.side === res.win) { pay = Math.round(b.n * b.o); L.coins += pay; L.st.hit++; L.st.got += pay; L.st.best = Math.max(L.st.best, pay - b.n); } m.bet = { n: b.n, side: b.side, o: b.o, pay }; L.bet = null; }
    if (i < 4) L.m[4 + (i >> 1)][i % 2 ? 'b' : 'a'] = w; else if (i < 6) L.m[6][i % 2 ? 'b' : 'a'] = w; else { W.champ++; L.champs++; if (L.cup) { const c = L.cup; L.st.n++; L.st.put += c.n; if (c.id === w) { cup = Math.round(c.n * c.o); L.coins += cup; L.st.hit++; L.st.got += cup; L.st.best = Math.max(L.st.best, cup - c.n); } }
      L.hall.unshift({ id: w, gen: L.gen, g: H.pack(W.g), rec: W.rec.slice(), name: W.name, look: W.look, pa: W.pa, champ: W.champ, spar: W.spar.slice(), mine: W.kind === 'mine' ? 1 : 0, hab: W.hab }); if (L.hall.length > 40) L.hall.pop(); }
    L.at++; return { pay, cup, winner: W, loser: X }; };
  // 4강에 오른 넷 사이의 여섯 쌍. 등수가 좋은 쌍부터 자식을 남김
  H.pairs = function (L) { const s = [L.m[4].a, L.m[4].b, L.m[5].a, L.m[5].b].filter(Boolean), out = []; for (let i = 0; i < s.length; i++) for (let j = 0; j < i; j++) out.push([s[j], s[i]]); return out; };
  H.place = function (L, id) { const f = L.m[6]; if (f.win >= 0) { const w = f.win ? f.b : f.a; return id === w ? 0 : id === f.a || id === f.b ? 1 : 2; } return id === f.a || id === f.b ? 1 : 2; };
  H.live = L => { const used = new Set(), walk = id => { if (!id || used.has(id)) return; used.add(id); (L.folk[id] && L.folk[id].p || []).forEach(walk); }; L.roster.forEach(r => walk(r.id)); L.hall.forEach(h => walk(h.id)); if (L.mine) walk(L.mine.id); for (const k in L.folk) if (!used.has(+k)) delete L.folk[k]; };
  // 다음 세대: 챔피언(3연패하면 은퇴) + 자식 다섯 + 바깥 도전자. 내 로봇은 도전자 자리로
  H.nextGen = function (L, A, kids, fresh, r) { const champ = H.by(L, L.m[6].win ? L.m[6].b : L.m[6].a), out = []; L.gen++; const stay = champ.champ < 3; if (stay) { champ.kind = 'champ'; out.push(champ); }
    const order = kids.slice().sort((x, y) => (H.place(L, x.pa[0]) + H.place(L, x.pa[1])) - (H.place(L, y.pa[0]) + H.place(L, y.pa[1]))); L.last = { champ: champ.id, stay }; const old = L.roster; for (const k of order.slice(0, 5)) { const a = old.find(q => q.id === k.pa[0]), b = old.find(q => q.id === k.pa[1]); out.push(H.robot(L, A, k.g, AR.childLook(a.look, b.look, r), { pa: k.pa, spar: k.spar, hab: k.hab, kind: 'child' })); }
    if (L.mine && L.mine.enter && !out.some(q => q.id === L.mine.id)) { const m = L.mine; out.push({ id: m.id, name: m.name, g: H.unpack(H.pack(m.g)), look: m.look, born: m.born, pa: [], rec: m.rec, champ: m.champ, spar: m.spar, hab: m.hab, kind: 'mine', d: A.describe(m.g) }); }
    for (const f of fresh) { if (out.length >= 8) break; out.push(H.robot(L, A, f.g, AR.newLook(r), { spar: f.spar, hab: f.hab, kind: 'new' })); } L.roster = out; H.draw(L, r); H.live(L); };
  H.save = L => { const f = r => Object.assign({}, r, { g: H.pack(r.g), d: undefined }); return JSON.stringify(Object.assign({}, L, { roster: L.roster.map(f), mine: L.mine ? f(L.mine) : null })); };
  H.load = (t, A) => { const L = JSON.parse(t); if (!L || L.v !== 1 || !Array.isArray(L.roster) || L.roster.length !== 8) return null; const f = r => { r.g = H.unpack(r.g); if (r.g.length !== (H.K && H.K.glen || AR.G.LEN)) throw new Error('old'); r.d = A.describe(r.g); return r; }; L.roster.forEach(f); if (L.mine) f(L.mine); return L; };
})(typeof globalThis !== 'undefined' ? globalThis : self);
