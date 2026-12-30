// 겉모습과 이름. 싸움 실력과는 상관없지만 부모에게서 물려받습니다.
(function (root) {
  'use strict';
  const AR = root.AR;
  const SKINS = AR.SKINS = [
    { name: '밥솥', body: '#f3ece0', trim: '#d8474b', metal: 0.05 }, { name: '주전자', body: '#d9b23c', trim: '#8a5a12', metal: 0.75 }, { name: '냉장고', body: '#8fd0b4', trim: '#f4f1e6', metal: 0.1 },
    { name: '가스통', body: '#8d939c', trim: '#d4472f', metal: 0.5 }, { name: '드럼통', body: '#2f6db3', trim: '#f0c43a', metal: 0.35 }, { name: '세탁기', body: '#e7edf2', trim: '#4b87c5', metal: 0.05 },
    { name: '보온병', body: '#c9374d', trim: '#e9e4da', metal: 0.2 }, { name: '압력솥', body: '#b9bfc7', trim: '#33373d', metal: 0.85 }, { name: '양동이', body: '#e98a2b', trim: '#fbe7c4', metal: 0.1 }, { name: '항아리', body: '#6d4630', trim: '#a9764f', metal: 0.1 } ];
  AR.HEADS = ['텔레비전', '전구', '냄비', '라디오', '토스터'];
  const FIRST = [['덜컹', '번개', '뺑소니', '마을버스', '굴렁쇠', '배달'], ['뚜벅', '팔자걸음', '헛둘', '등산', '계주', '까치발'], ['여섯발', '문어', '돗자리', '게걸음', '엉금', '바글'], ['콩콩', '방방', '개구리', '널뛰기', '통통', '딸꾹'], ['불도저', '묵직', '논두렁', '느긋', '고집', '황소']];
  AR.newLook = function (r) { return { skin: r.int(SKINS.length), head: r.int(5), num: 1 + r.int(99), first: r.int(6), eye: r.int(4) }; };
  AR.childLook = function (a, b, r) { return { skin: r() < 0.55 ? a.skin : r() < 0.8 ? b.skin : r.int(SKINS.length), head: r() < 0.5 ? a.head : r() < 0.8 ? b.head : r.int(5), num: 1 + r.int(99), first: r() < 0.6 ? a.first : b.first, eye: r() < 0.5 ? a.eye : b.eye }; };
  // 이름은 다리와 겉모습에서. 이미 있으면 2세, 3세
  AR.nameOf = function (genome, look, taken) { const base = FIRST[genome[0] | 0][look.first] + ' ' + SKINS[look.skin].name; let n = base, k = 2; while (taken && taken.has(n)) n = base + ' ' + k++ + '세'; return n; };
  AR.josa = function (w, a, b) { const c = w.charCodeAt(w.length - 1), n = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 : '013678'.includes(w[w.length - 1]) ? 1 : 0; return w + (n ? a : b); };

  // ---------- 초상화 (2D) ----------
  const shade = AR.shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return 'rgb(' + f(n >> 16) + ',' + f(n >> 8 & 255) + ',' + f(n & 255) + ')'; };
  AR.WCOL = ['#ef3f6b', '#e23a2c', '#c3ccd6', '#3f9bd8', '#3b3f45', '#c4402e'];
  // 앞에서 본 모습. d: describe 결과
  AR.portrait = function (cv, d, look, opt) {
    const g = cv.getContext('2d'); if (!g) return; const W = cv.width, H = cv.height, o = opt || {}, S = SKINS[look.skin], span = Math.max(2.7, d.reach * 1.35), k = Math.min(W / span, H / 2.75) * 0.95, X = x => W / 2 + x * k, Y = y => H - 8 - y * k;
    g.clearRect(0, 0, W, H); if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, W, H); } g.lineCap = 'round'; g.lineJoin = 'round'; const ink = '#231a17', lw = Math.max(1.5, k * 0.035);
    const line = (pts, w, c) => { for (const [ww, cc] of [[w * 2 * k + lw * 2, ink], [w * 2 * k, c]]) { g.strokeStyle = cc; g.lineWidth = ww; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.stroke(); } };
    const blob = (x, y, r, c, ry) => { g.fillStyle = c; g.strokeStyle = ink; g.lineWidth = lw; g.beginPath(); g.ellipse(X(x), Y(y), r * k, (ry || r) * k, 0, 0, 7); g.fill(); g.stroke(); };
    const cy = d.ride - 0.05, bot = cy + d.up - d.r - (d.axis === 1 ? d.hl : 0), leg = d.legs, dk = '#4a4f58';
    g.fillStyle = 'rgba(35,26,23,.18)'; g.beginPath(); g.ellipse(W / 2, H - 7, d.sw * k * 1.3 + 8, 5, 0, 0, 7); g.fill();
    if (leg === 0) for (const s of [-1, 1]) { line([[s * d.sw * 0.6, bot + 0.1], [s * d.sw, 0.2]], 0.05, dk); blob(s * d.sw, 0.2, 0.09, '#2b2e33', 0.2); }
    else if (leg === 1) for (const s of [-1, 1]) { line([[s * d.sw * 0.5, bot + 0.15], [s * d.sw * 0.72, bot * 0.55], [s * d.sw * 0.62, 0.12]], 0.07, dk); blob(s * d.sw * 0.66, 0.1, 0.17, S.trim, 0.1); }
    else if (leg === 2) for (const s of [-1, 1]) for (const q of [0.55, 1, 1.25]) line([[s * d.sw * 0.4, bot + 0.2], [s * d.sw * q * 0.9, bot + 0.25 + q * 0.12], [s * d.sw * q, 0.05]], 0.045, dk);
    else if (leg === 3) { g.strokeStyle = ink; g.lineWidth = lw * 2.4; g.beginPath(); const n = 7; for (let i = 0; i <= n; i++) { const y = bot + 0.1 - i * (bot + 0.02) / n; g.lineTo(X((i % 2 ? 1 : -1) * 0.13), Y(y)); } g.stroke(); blob(0, 0.06, 0.24, S.trim, 0.07); }
    else for (const s of [-1, 1]) { g.fillStyle = '#33373d'; g.strokeStyle = ink; g.lineWidth = lw; const x = X(s * d.sw) - 0.14 * k, y = Y(0.4); g.beginPath(); g.roundRect ? g.roundRect(x, y, 0.28 * k, 0.38 * k, 5) : g.rect(x, y, 0.28 * k, 0.38 * k); g.fill(); g.stroke(); }
    const arms = d.arms.slice().sort((a, b) => a.mount[2] - b.mount[2]);
    const drawArm = a => { const sx = a.mount[0], sy = cy + a.mount[1], side = Math.abs(sx) < 0.05 ? (a.slot % 2 ? -1 : 1) * 0.35 : Math.sign(sx), lift = a.gene ? 0.25 : 0.75, ex = sx + side * a.l1 * 0.75, ey = sy + a.l1 * (lift - 0.5) * 0.8, tx = ex + side * a.l2 * 0.35, ty = ey + a.l2 * 0.85 * (a.gene ? 0.5 : 1);
      line([[sx, sy], [ex, ey], [tx, ty]], a.th, '#7d848f'); blob(ex, ey, a.th * 1.2, '#f0a02b'); const z = a.size, c = AR.WCOL[a.weapon], w = a.weapon;
      if (w === 0) { blob(tx, ty, 0.2 * z, c); blob(tx - side * 0.17 * z, ty + 0.05, 0.07 * z, c); } else if (w === 1) line([[tx - 0.2 * z, ty + 0.05], [tx + 0.2 * z, ty + 0.05]], 0.13 * z, c);
      else if (w === 2) for (const q of [-0.1, 0, 0.1]) line([[tx, ty], [tx + q * z, ty + 0.1], [tx + q * z, ty + 0.38 * z]], 0.022, c);
      else if (w === 3) { blob(tx, ty, 0.27 * z, 'rgba(63,155,216,.35)'); g.fillStyle = c; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(X(tx) + Math.cos(i * 2.09) * 0.13 * z * k, Y(ty) + Math.sin(i * 2.09) * 0.13 * z * k, 0.13 * z * k, 0.07 * z * k, i * 2.09, 0, 7); g.fill(); } blob(tx, ty, 0.05, ink); }
      else if (w === 4) { blob(tx, ty + 0.1, 0.28 * z, c); blob(tx, ty + 0.1, 0.21 * z, '#5a606a'); } else { blob(tx, ty + 0.06, 0.18 * z, c, 0.13 * z); } };
    arms.filter(a => a.mount[2] < 0).forEach(drawArm);
    // 몸통
    const bx = d.axis === 0 ? d.hl + d.r : d.r, by = d.axis === 1 ? d.hl + d.r : d.r, yy = cy + d.up, rr = d.r * 0.8 * k, x0 = X(-bx), y0 = Y(yy + by);
    g.fillStyle = S.body; g.strokeStyle = ink; g.lineWidth = lw; g.beginPath(); if (g.roundRect) g.roundRect(x0, y0, bx * 2 * k, by * 2 * k, rr); else g.rect(x0, y0, bx * 2 * k, by * 2 * k); g.fill(); g.save(); g.clip(); g.fillStyle = S.trim; g.fillRect(x0, Y(yy + by * 0.42), bx * 2 * k, by * 0.22 * k); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x0 + bx * 0.3 * k, y0, bx * 0.22 * k, by * 2 * k); g.fillStyle = 'rgba(35,26,23,.13)'; g.fillRect(x0 + bx * 1.55 * k, y0, bx * k, by * 2 * k); g.restore(); g.stroke();
    g.fillStyle = '#fff'; g.strokeStyle = ink; g.beginPath(); g.arc(X(0), Y(yy - by * 0.25), Math.min(bx, by) * 0.4 * k, 0, 7); g.fill(); g.stroke(); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 ' + Math.max(8, Math.min(bx, by) * 0.46 * k) + 'px "Do Hyeon", sans-serif'; g.fillText(look.num, X(0), Y(yy - by * 0.27));
    arms.filter(a => a.mount[2] >= 0).forEach(drawArm);
    // 머리
    if (!o.headless) { const h = d.headR, hy = cy + d.headY + h * 0.3, x = X(0), y = Y(hy), q = h * k; line([[0, hy - h], [0, hy]], 0.05, '#7d848f'); g.lineWidth = lw; g.strokeStyle = ink; const box = (w, hh, c) => { g.fillStyle = c; g.beginPath(); if (g.roundRect) g.roundRect(x - w * q, y - hh * q, w * 2 * q, hh * 2 * q, q * 0.25); else g.rect(x - w * q, y - hh * q, w * 2 * q, hh * 2 * q); g.fill(); g.stroke(); };
      if (look.head === 0) { box(1.2, 0.95, '#c98a4b'); box(0.92, 0.7, '#22302e'); line([[0, hy + h * 0.95], [-0.2, hy + h * 1.7]], 0.012, dk); line([[0, hy + h * 0.95], [0.2, hy + h * 1.7]], 0.012, dk); } else if (look.head === 1) { blob(0, hy + h * 0.15, h * 1.08, '#ffe9a0'); } else if (look.head === 2) { box(1.1, 0.85, '#c9ced6'); line([[-h * 1.2, hy + h * 0.85], [h * 1.2, hy + h * 0.85]], 0.03, '#e9ecf0'); } else if (look.head === 3) { box(1.3, 0.8, '#d4574c'); line([[h, hy + h * 0.8], [h * 1.3, hy + h * 1.9]], 0.012, dk); } else box(1.2, 0.85, '#dfe4ea');
      const ec = look.head === 0 ? '#9dffcf' : ink; g.fillStyle = look.head === 0 ? '#22302e' : '#fff'; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * 0.42 * q, y, q * 0.3, 0, 7); g.fill(); if (look.head) g.stroke(); g.fillStyle = ec; g.beginPath(); g.arc(x + s * 0.42 * q, y + q * 0.04, q * 0.15, 0, 7); g.fill(); g.strokeStyle = ec; if (look.eye % 2) { g.beginPath(); g.moveTo(x + s * 0.72 * q, y - q * 0.5); g.lineTo(x + s * 0.18 * q, y - q * 0.28); g.stroke(); } g.strokeStyle = ink; g.fillStyle = look.head === 0 ? '#22302e' : '#fff'; } }
  };
})(typeof globalThis !== 'undefined' ? globalThis : self);
