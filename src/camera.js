// 중계 카메라. 3D와 평면 그림이 함께 씁니다.
(function (root) {
  'use strict';
  const AR = root.AR, lerp = (a, b, t) => a + (b - a) * t;
  AR.makeCamera = function () {
    const c = { yaw: 0.6, pitch: 0.42, dist: 9.5, tx: 0, ty: 0.7, tz: 0, shake: 0, hold: 0, zoom: 1, fov: 36, aspect: 1.5, mode: 'idle', focus: -1, eye: [0, 5, 9], calm: false };
    c.drag = (dx, dy) => { c.yaw -= dx * 0.007; c.pitch = Math.max(0.06, Math.min(1.35, c.pitch + dy * 0.006)); c.hold = 7; };
    c.wheel = k => { c.zoom = Math.max(0.5, Math.min(1.9, c.zoom * k)); };
    c.hit = s => { if (!c.calm) c.shake = Math.min(0.5, c.shake + s); };
    c.update = function (S, dt) { // S: 스냅샷(없으면 빈 쟁반을 돌아봄)
      let gx = 0, gy = 0.6, gz = 0, want = 10.5, yaw = c.yaw + dt * 0.12, pitch = 0.4;
      if (S) { const R = AR.SNAP.ROBOT, man = AR.SNAP.NB === 13, ax = S[0], ay = S[1], az = S[2], bx = S[R], by = S[R + 1], bz = S[R + 2], f = c.focus, gap = Math.hypot(ax - bx, az - bz);
        if (f >= 0) { const x = f ? bx : ax, y = f ? by : ay, z = f ? bz : az; gx = x * 0.9; gy = Math.max(-0.9, y) + 0.15; gz = z * 0.9; want = c.mode === 'card' ? 5.1 : 6.2; pitch = 0.27; if (c.mode === 'card') { const o = f ? 0 : R, a = Math.atan2(S[o] - x, S[o + 2] - z) + (f ? -1.2 : 1.2); let d = a - c.yaw; d = ((d + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; yaw = c.yaw + d * (1 - Math.exp(-dt * 3)); } }
        else { gx = (ax + bx) / 2 * 0.8; gz = (az + bz) / 2 * 0.8; gy = man ? Math.max(0.55, Math.min(1.05, (ay + by) / 2)) : 0.75; want = man ? Math.max(5.6, 4.6 + gap * 0.8) : Math.max(7.2, 5.3 + gap); pitch = man ? 0.24 : 0.4; let side = Math.atan2(bx - ax, bz - az) + Math.PI / 2; let d = side - c.yaw; d = ((d + Math.PI / 2) % Math.PI + Math.PI) % Math.PI - Math.PI / 2; yaw = c.yaw + Math.max(-0.5, Math.min(0.5, d * 0.8)) * dt; } } // 두 로봇이 나란히 보이는 옆쪽으로 천천히 돎
      if (c.hold > 0) { c.hold -= dt; } else { c.yaw = yaw; c.pitch = lerp(c.pitch, pitch, 1 - Math.exp(-dt * 1.2)); }
      if (c.aspect < 1.3) want *= 1 + (1.3 / c.aspect - 1) * 0.7;
      const k = 1 - Math.exp(-dt * 3.2); c.tx = lerp(c.tx, gx, k); c.ty = lerp(c.ty, gy, k); c.tz = lerp(c.tz, gz, k); c.dist = lerp(c.dist, want * c.zoom, 1 - Math.exp(-dt * 2.4)); c.shake *= Math.exp(-dt * 7);
      const s = c.shake, j = () => (Math.random() - 0.5) * s, cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
      c.at = [c.tx + j(), c.ty + j(), c.tz + j()]; c.eye = [c.tx + Math.sin(c.yaw) * cp * c.dist, Math.max(-0.6, c.ty + sp * c.dist), c.tz + Math.cos(c.yaw) * cp * c.dist];
    };
    return c;
  };
})(typeof globalThis !== 'undefined' ? globalThis : self);
