// 인간형 로봇의 겉모습. 뼈대는 물리와 같은 크기이고, 재료는 고물입니다.
(function (root) {
  'use strict';
  const AR = root.AR;
  // 몸 조각 번호: 0 골반 1 가슴 2 머리 3,4 왼팔 5,6 오른팔 7,8,9 왼다리 10,11,12 오른다리
  const at = (S, o, i, x, y, z) => { const k = o + i * 7, qx = S[k + 3], qy = S[k + 4], qz = S[k + 5], qw = S[k + 6], tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x); return [S[k] + x + qw * tx + qy * tz - qz * ty, S[k + 1] + y + qw * ty + qz * tx - qx * tz, S[k + 2] + z + qw * tz + qx * ty - qy * tx]; };
  AR.manAt = at;
  AR.buildMan = function (K, spec, who) {
    const { T, mat, G, add, tube, span, face, scene, tex, env, plate, V } = K, d = spec.d, look = spec.look, S = AR.SKINS[look.skin], grp = new T.Group(), parts = [], B = d.b, corner = K.CORNER[who];
    const steel = mat('#8b929d', 0.75, 0.38), dark = mat('#34383f', 0.3, 0.55), rubber = mat('#24262b', 0, 0.85), joint = mat('#f0a02b', 0.25, 0.4), white = mat('#ffffff', 0, 0.4), ink = mat('#231a17', 0, 0.5), body = mat(S.body, S.metal, S.metal > 0.5 ? 0.28 : 0.38), trim = mat(S.trim, 0.15, 0.4), team = mat(corner, 0, 0.45), glove = mat(corner, 0, 0.32); scene.add(grp);
    for (let i = 0; i < 13; i++) { const g = new T.Group(); grp.add(g); parts.push(g); }
    // 골반: 트렁크. 가슴: 고물 통
    { const r = B[0].r, w = B[0].w + r; add(parts[0], G.sph, team, 0, 0, 0, w * 1.04, r * 1.12, r * 1.06); const belt = add(parts[0], G.cyl, white, 0, r * 0.72, 0, w * 0.86, r * 0.3, r * 0.92); void belt; }
    { const r = B[1].r, w = B[1].w + r, y0 = B[1].top, c = parts[1]; add(c, G.sph, body, 0, y0 + r * 0.35, 0, w * 1.12, r * 1.05, r * 1.0); add(c, G.cone, body, 0, y0 - r * 0.35, 0, w * 1.02, r * 1.7, r * 0.96).rotation.x = Math.PI; const t = add(c, G.tor, trim, 0, y0 - r * 0.02, 0, 1, 1, 1); t.scale.set(w * 1.08, r * 1.02, r * 0.9); t.rotation.x = Math.PI / 2; add(c, G.cyl, steel, 0, B[1].top + r * 1.35, 0, r * 0.36, r * 0.7, r * 0.36);
      const m = new T.Mesh(new T.CircleGeometry(r * 0.5, 24), new T.MeshStandardMaterial({ map: plate(look.num), transparent: true, roughness: 0.5 })); m.position.set(0, y0 + r * 0.25, r * 1.03); m.rotation.x = -0.12; c.add(m); add(c, G.box, dark, 0, y0 + r * 0.1, -r * 0.95, r * 0.95, r * 1.1, r * 0.4); add(c, G.cyl, steel, r * 0.3, y0 + r * 0.8, -r * 1.0, r * 0.1, r * 0.7, r * 0.1); }
    const waist = tube(grp, rubber, B[0].r * 0.78), rings = [0, 1, 2].map(() => add(grp, G.tor, dark, 0, 0, 0, B[0].r * 0.8));
    // 머리
    const head = parts[2], h = B[2].r * 0.92; let screen = null; const eyes = [];
    if (look.head === 0) { add(head, G.box, mat('#b9773b', 0, 0.6), 0, 0, 0, h * 2.1, h * 1.75, h * 1.7); screen = new T.Mesh(new T.PlaneGeometry(h * 1.75, h * 1.35), new T.MeshBasicMaterial({ map: face('ok', look.eye) })); screen.position.set(0, 0, h * 0.86); head.add(screen); for (const s of [-1, 1]) { const a = add(head, G.cyl, steel, s * h * 0.5, h * 1.35, 0, 0.012, h * 1.1, 0.012); a.rotation.z = -s * 0.6; add(head, G.low, mat('#e23a2c'), s * h * 0.8, h * 1.8, 0, 0.035); } }
    else { if (look.head === 1) { add(head, G.sph, new T.MeshStandardMaterial({ color: K.col('#ffe49a'), emissive: K.col('#ffb52e'), emissiveIntensity: 0.55, roughness: 0.2, envMap: env }), 0, h * 0.08, 0, h * 1.05); add(head, G.cyl, steel, 0, -h * 0.85, 0, h * 0.5, h * 0.4, h * 0.5); }
      else if (look.head === 2) { add(head, G.cyl, mat('#cfd5dc', 0.85, 0.25), 0, 0, 0, h, h * 1.6, h); add(head, G.cyl, mat('#e3e7eb', 0.85, 0.25), 0, h * 0.82, 0, h * 1.12, h * 0.1, h * 1.12); add(head, G.sph, ink, 0, h * 1.0, 0, h * 0.18); for (const s of [-1, 1]) add(head, G.box, ink, s * h * 1.15, h * 0.2, 0, h * 0.35, h * 0.18, h * 0.5); }
      else if (look.head === 3) { add(head, G.box, mat('#cf4a40', 0, 0.45), 0, 0, 0, h * 2.2, h * 1.6, h * 1.4); for (const s of [-1, 1]) { const q = add(head, G.cyl, dark, s * h * 0.66, -h * 0.3, h * 0.68, h * 0.3, h * 0.12, h * 0.3); q.rotation.x = Math.PI / 2; } const a = add(head, G.cyl, steel, h * 0.9, h * 1.3, 0, 0.012, h * 1.3, 0.012); a.rotation.z = -0.35; }
      else { add(head, G.box, mat('#dfe4ea', 0.6, 0.3), 0, 0, 0, h * 2, h * 1.6, h * 1.45); for (const s of [-1, 1]) add(head, G.box, mat('#c98a4b', 0, 0.8), 0, h * 0.95, s * h * 0.32, h * 1.3, h * 0.55, h * 0.24); }
      const ez = look.head === 1 ? h * 0.92 : look.head === 2 ? h * 0.92 : h * 0.73; for (const s of [-1, 1]) { const e = new T.Group(); e.position.set(s * h * 0.42, h * (look.head === 3 ? 0.3 : 0.14), ez); head.add(e); add(e, G.sph, white, 0, 0, 0, h * 0.32, h * 0.32, h * 0.2); const p = add(e, G.sph, ink, 0, 0, h * 0.14, h * 0.15, h * 0.15, h * 0.1), x = new T.Group(); for (const q of [-1, 1]) { const b = add(x, G.box, ink, 0, 0, h * 0.2, h * 0.52, h * 0.1, h * 0.06); b.rotation.z = q * 0.785; } x.visible = false; e.add(x); const b = add(e, G.box, ink, 0, h * 0.36, h * 0.12, h * 0.6, h * 0.1, h * 0.1); b.rotation.z = s * (look.eye % 2 ? 0.35 : 0.15); eyes.push({ p, x }); } }
    const band = add(head, G.tor, team, 0, h * 0.62, 0, 1); band.scale.set(h * 1.06, h * (look.head === 1 || look.head === 2 ? 1.06 : 0.9), h * 1.4); band.rotation.x = Math.PI / 2;
    // 팔다리: 위에서 아래로 가늘어지는 쇠관과 고무 관절
    const limb = (i, m, r0, r1, cap) => { const l = B[i].top - B[i].bot, g = new T.CylinderGeometry(r0, r1, l, 16); const o = new T.Mesh(g, m); o.position.y = (B[i].top + B[i].bot) / 2; o.castShadow = o.receiveShadow = true; parts[i].add(o); own.push(g); if (cap) add(parts[i], G.sph, cap, 0, B[i].top, 0, r0 * 1.16); return l; }, own = [];
    for (const s of [0, 1]) { const u = 3 + s * 2, f = u + 1, th = 7 + s * 3, sh = th + 1, ft = th + 2, r = B[u].r, rf = B[f].r, x = s ? -1 : 1;
      limb(u, body, r * 1.12, r * 0.86); add(parts[u], G.sph, trim, 0, B[u].top, 0, r * 1.5); limb(f, steel, rf * 1.12, rf * 0.8, joint); add(parts[f], G.cyl, white, 0, B[f].bot + rf * 0.6, 0, rf * 1.12, rf * 1.4, rf * 1.12);
      const w = d.fist; { const y = B[f].bot - 0.05 * AR.MM.SCALE; add(parts[f], G.sph, glove, 0, y, 0.004, w * 1.02, w * 1.12, w * 1.12); add(parts[f], G.sph, glove, x * -w * 0.75, y + w * 0.35, w * 0.35, w * 0.4, w * 0.55, w * 0.4); for (let k = 0; k < 4; k++) add(parts[f], G.low, steel, (k - 1.5) * w * 0.42, y - w * 0.75, w * 0.35, w * 0.22); }
      const rt = B[th].r, rs = B[sh].r; limb(th, body, rt * 1.18, rt * 0.82, team); { const g = new T.CylinderGeometry(rt * 1.32, rt * 1.3, (B[th].top - B[th].bot) * 0.42, 16); own.push(g); const o = new T.Mesh(g, team); o.position.y = B[th].top - (B[th].top - B[th].bot) * 0.17; o.castShadow = true; parts[th].add(o); }
      limb(sh, steel, rs * 1.22, rs * 0.8, joint); add(parts[sh], G.sph, trim, 0, B[sh].top - rs * 0.2, rs * 0.75, rs * 0.95, rs * 1.25, rs * 0.6); add(parts[sh], G.box, trim, 0, (B[sh].top + B[sh].bot) / 2, rs * 0.85, rs * 1.1, (B[sh].top - B[sh].bot) * 0.6, rs * 0.35);
      const q = AR.MM.SCALE * d.h, foot = parts[ft]; add(foot, G.sph, white, 0, 0.012 * q, 0.095 * q, 0.062 * q, 0.05 * q, 0.105 * q); add(foot, G.sph, white, 0, 0.016 * q, -0.015 * q, 0.052 * q, 0.056 * q, 0.078 * q); add(foot, G.box, rubber, 0, -0.026 * q, 0.05 * q, 0.105 * q, 0.022 * q, 0.25 * q); }
    const a = V(0, 0, 0), b = V(0, 0, 0); let mood = '';
    return { grp, parts, d, look, own, man: true, pose(S, o) {
      for (let i = 0; i < 13; i++) { const k = o + i * 7, p = parts[i]; p.position.set(S[k], S[k + 1], S[k + 2]); p.quaternion.set(S[k + 3], S[k + 4], S[k + 5], S[k + 6]); }
      const p0 = at(S, o, 0, 0, B[0].r * 0.5, 0), p1 = at(S, o, 1, 0, B[1].top - B[1].r * 0.6, 0); a.set(p0[0], p0[1], p0[2]); b.set(p1[0], p1[1], p1[2]); span(waist, a, b); rings.forEach((g, i) => { g.position.lerpVectors(a, b, 0.2 + i * 0.3); g.quaternion.copy(waist.quaternion); g.rotateX(Math.PI / 2); });
      const M = o + 91, dead = S[M] <= 0 || S[M + 11] > 0, m = dead ? 'dead' : S[M + 2] > 0.7 || S[M + 3] > 0.5 ? 'dizzy' : S[M] < 0.4 ? 'hurt' : 'ok'; if (m !== mood) { mood = m; if (screen) screen.material.map = face(m, look.eye); for (const e of eyes) { const x = m === 'dead' || m === 'dizzy'; e.x.visible = x; e.p.visible = !x; } } } };
  };

  // ---------- 이름과 초상화 ----------
  const NICK = ['골목대장', '느긋한', '막내', '새침한', '벼락', '묵묵한', '덤벙', '반장', '떠돌이', '수줍은', '우직한', '재빠른'];
  AR.manName = (look, taken) => { const base = NICK[(look.first * 2 + (look.num & 1)) % 12] + ' ' + AR.SKINS[look.skin].name; let n = base, k = 2; while (taken && taken.has(n)) n = base + ' ' + k++ + '세'; return n; };
  AR.portraitMan = function (cv, d, look, opt) {
    const g = cv.getContext('2d'); if (!g) return; const W = cv.width, H = cv.height, o = opt || {}, S = AR.SKINS[look.skin], K = AR.MM.SCALE, k = H / (2.02 * K) * 0.96, X = x => W / 2 + x * k, Y = y => H - 6 - y * k, B = d.b, h = d.h * K, ink = '#231a17', lw = Math.max(1.4, k * 0.028), team = o.team || '#e4164b';
    g.clearRect(0, 0, W, H); g.lineCap = 'round'; g.lineJoin = 'round'; const line = (p, w, c) => { for (const [ww, cc] of [[w * 2 * k + lw * 2, ink], [w * 2 * k, c]]) { g.strokeStyle = cc; g.lineWidth = ww; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); g.stroke(); } }, blob = (x, y, r, c, ry) => { g.fillStyle = c; g.strokeStyle = ink; g.lineWidth = lw; g.beginPath(); g.ellipse(X(x), Y(y), r * k, (ry || r) * k, 0, 0, 7); g.fill(); g.stroke(); };
    const lt = B[7].top - B[7].bot, ls = B[8].top - B[8].bot, lu = B[3].top - B[3].bot, lf = B[4].top - B[4].bot, hip = (lt + ls) * 0.965 + 0.07 * K, hw = 0.1 * h, sh = B[1].w + B[1].r * 0.9, cy = hip + 0.3 * h, sy = cy + 0.13 * h;
    g.fillStyle = 'rgba(35,26,23,.18)'; g.beginPath(); g.ellipse(W / 2, H - 6, 0.34 * h * k, 5, 0, 0, 7); g.fill();
    for (const s of [-1, 1]) { const kx = s * (hw + 0.09 * K), ky = hip - lt * 0.95, fx = s * (hw + 0.13 * K); line([[kx, ky], [fx, 0.08 * K]], B[8].r * 0.95, '#8b929d'); line([[s * hw, hip], [kx, ky]], B[7].r, S.body); line([[s * hw, hip], [s * hw + (kx - s * hw) * 0.45, hip + (ky - hip) * 0.45]], B[7].r * 1.12, team); blob(kx, ky, B[8].r * 1.05, '#f0a02b'); blob(fx + s * 0.03 * K, 0.045 * K, 0.085 * K, '#fff', 0.045 * K); }
    line([[0, hip], [0, cy]], B[0].r * 0.72, '#34383f'); line([[-hw * 0.8, hip], [hw * 0.8, hip]], B[0].r * 0.95, team);
    { const w = sh * 1.02, r = B[1].r * 1.15, x0 = X(-w), y0 = Y(cy + r * 1.25); g.fillStyle = S.body; g.strokeStyle = ink; g.lineWidth = lw; g.beginPath(); if (g.roundRect) g.roundRect(x0, y0, w * 2 * k, r * 2.3 * k, r * 0.8 * k); else g.rect(x0, y0, w * 2 * k, r * 2.3 * k); g.fill(); g.save(); g.clip(); g.fillStyle = S.trim; g.fillRect(x0, Y(cy - r * 0.2), w * 2 * k, r * 0.3 * k); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x0 + w * 0.3 * k, y0, w * 0.2 * k, r * 3 * k); g.restore(); g.stroke(); blob(0, cy - r * 0.1, r * 0.5, '#fff'); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 ' + r * 0.55 * k + 'px "Do Hyeon", sans-serif'; g.fillText(look.num, X(0), Y(cy - r * 0.13)); }
    for (const s of [-1, 1]) { const ex = s * (sh + lu * 0.42), ey = sy - lu * 0.86, tx = s * (sh * 0.62), ty = ey + lf * 0.82; line([[s * sh, sy], [ex, ey]], B[3].r, S.body); blob(s * sh, sy, B[3].r * 1.35, S.trim); line([[ex, ey], [tx + (ex - tx) * 0.15, ty - lf * 0.1]], B[4].r, '#a7aeb8'); blob(ex, ey, B[4].r * 1.15, '#f0a02b'); blob(tx, ty, d.fist * 1.12, team); }
    line([[0, sy - 0.02 * h], [0, sy + 0.12 * h]], B[2].r * 0.36, '#8b929d');
    { const q = B[2].r, hy = sy + 0.21 * h, x = X(0), y = Y(hy), r = q * k; g.lineWidth = lw; const box = (w, hh, c) => { g.fillStyle = c; g.strokeStyle = ink; g.beginPath(); if (g.roundRect) g.roundRect(x - w * r, y - hh * r, w * 2 * r, hh * 2 * r, r * 0.25); else g.rect(x - w * r, y - hh * r, w * 2 * r, hh * 2 * r); g.fill(); g.stroke(); }; if (look.head === 0) { box(1.08, 0.9, '#c98a4b'); box(0.84, 0.66, '#22302e'); } else if (look.head === 1) blob(0, hy, q * 1.02, '#ffe9a0'); else if (look.head === 2) box(0.98, 0.84, '#c9ced6'); else if (look.head === 3) box(1.12, 0.82, '#d4574c'); else box(1.02, 0.84, '#dfe4ea'); g.fillStyle = team; g.fillRect(x - r * 1.04, y - r * 0.72, r * 2.08, r * 0.24);
      const ec = look.head === 0 ? '#9dffcf' : ink; for (const s of [-1, 1]) { g.fillStyle = look.head === 0 ? '#22302e' : '#fff'; g.beginPath(); g.arc(x + s * 0.4 * r, y + r * 0.05, r * 0.27, 0, 7); g.fill(); if (look.head) g.stroke(); g.fillStyle = ec; g.beginPath(); g.arc(x + s * 0.4 * r, y + r * 0.08, r * 0.14, 0, 7); g.fill(); } }
  };

  // ---------- 중계 ----------
  const J = AR.josa, pick = a => a[(Math.random() * a.length) | 0], TECH = ['주먹', '팔꿈치', '발차기', '무릎'];
  AR.makeManCast = function (show) {
    let A, B, last = -9, t = 0, quiet = 0, used = {}, ended = false, lead = -1, tired = [0, 0]; const E = AR.EV, n = i => (i ? B : A).name, sub = i => J(n(i), '이', '가'), top = i => J(n(i), '은', '는');
    const say = (who, s, w) => { if (w < 2 && t - last < (w ? 1.2 : 2.4)) return; if (w < 3 && t - last < 0.6) return; last = t; show(who, s, w); }, once = (k, f) => { if (!used[k]) { used[k] = 1; f(); } }, alt = a => { let s = pick(a), i = 0; while (used['s' + s] && i++ < 6) s = pick(a); used['s' + s] = 1; return s; };
    return {
      start(a, b, m) { A = a; B = b; last = -9; t = 0; quiet = 0; used = {}; ended = false; lead = -1; const st = f => f.style ? f.style.name : ''; show(0, alt([`${m}, 시작합니다! ${top(0)} 빨강, ${top(1)} 파랑!`, `땡! ${m} 시작! ${n(0)} 대 ${n(1)}!`]) + (st(a) && st(b) ? ` ${st(a)} 대 ${st(b)}이에요.` : ''), 3); },
      frame(S, evs, dt) { t += dt; quiet += dt; if (ended) return; const R = AR.SNAP.ROBOT, H = AR.SNAP.HP;
        for (const e of evs) { const v = e.who, w = 1 - v, k = TECH[e.w - 10];
          if (e.type === E.HIT) { quiet = 0; if (e.s > 12) say(0, alt(e.part === 1 ? [`${k} 정통으로! ${n(v)}, 다리가 풀렸어요!`, `머리에 ${k}! ${sub(w)} 제대로 넣었습니다!`] : [`${n(w)}의 ${k}! 몸통이 울립니다!`, `${k} 한 방! ${n(v)} 숨이 턱 막혀요!`]), 2); else if (e.s > 5) say(1, alt([`${n(w)}, ${k}로 점수를 쌓고 있어요.`, `${n(v)}, 막는 손이 늦었어요.`, `방금 ${k}, 아무도 안 가르쳐 준 거예요.`]), 1); }
          else if (e.type === E.CLASH && Math.random() < 0.05) say(1, alt([`가드로 잘 막았어요.`, `팔로 막아 냅니다. 저래서 가드를 올리죠.`]), 0);
          else if (e.type === E.TAKE) say(0, alt([`넘어뜨렸습니다! ${n(w)}의 태클!`, `${n(v)}, 붙잡혀서 넘어갑니다!`, `바닥으로 끌고 갑니다! ${n(w)}!`]), 3);
          else if (e.type === E.DOWN) say(0, e.part === 2 ? alt([`${n(v)}, 밀려서 넘어졌어요.`, `균형을 잃었어요! ${n(v)}!`]) : e.part ? alt([`${n(v)}, 혼자 미끄러졌어요.`, `어, ${n(v)} 발이 꼬였어요!`]) : alt([`다운! ${n(v)} 쓰러졌습니다!`, `${n(v)}, 맞고 주저앉습니다!`]), e.part ? 1 : 3);
          else if (e.type === E.PIN) say(0, e.part >= 4 ? `하나만 더 버티면 끝입니다! ${n(v)}!` : `${n(v)}, 위에서 누르고 있어요! ${e.part}초!`, 2);
          else if (e.type === E.HOLD && Math.random() < 0.12) say(1, alt([`${sub(v)} 붙잡았어요.`, `엉겨 붙었습니다. 여기서부터는 힘 싸움이에요.`]), 1);
          else if (e.type === E.UP && e.s > 1.6) say(1, alt([`${n(v)}, 다시 일어났어요.`, `털고 일어납니다. 아직 끝난 게 아니에요.`]), 1);
          else if (e.type === E.COUNT && e.part >= 4) say(0, `${n(v)}, 일어나야 해요! ${e.part}초째!`, 2); }
        for (const i of [0, 1]) { if (S[i * R + H + 1] < 0.2) once('ti' + i, () => say(1, `${n(i)}, 숨이 찼어요. 주먹이 느려졌습니다.`, 2)); if (S[i * R + H] < 0.25) once('low' + i, () => say(0, `${n(i)}, 버티기 힘들어 보여요!`, 2)); }
        if (t > 6) { const a = S[H], b = S[R + H], l = a > b + 0.2 ? 0 : b > a + 0.2 ? 1 : -1; if (l >= 0 && l !== lead) { if (lead >= 0) say(0, `흐름이 뒤집혔어요! 이제 ${sub(l)} 앞섭니다!`, 2); lead = l; } }
        if (quiet > 5) { quiet = 0; say(1, alt([`거리를 재고 있어요.`, `숨을 고르는 중이에요. 체력도 실력이죠.`, `누가 먼저 들어갈까요?`]), 1); } if (S[2 * R] > 32) once('late', () => say(0, `8초 남았습니다! 이대로면 판정이에요!`, 2)); },
      end(win, how, up) { ended = true; const w = n(win), l = n(1 - win); show(0, how === 5 ? `5초 동안 눌렀습니다! ${w}, 누르기 승!` : how === 3 ? `시간 끝! 더 많이 맞힌 ${sub(win)} 판정승!` : how === 4 ? `${l}, 못 일어났어요! ${w} 승!` : alt([`KO! ${l} 쓰러졌습니다! ${w} 승!`, `끝났습니다! ${w}, KO승!`]), 4); if (up) setTimeout(() => show(1, alt([`이걸 이기네요. 배당표가 민망하겠어요.`, `이변입니다! 이래서 붙어 봐야 알아요.`]), 4), 1700); } };
  };
})(typeof globalThis !== 'undefined' ? globalThis : self);
