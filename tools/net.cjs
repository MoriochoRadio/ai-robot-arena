// 훈련기가 저장한 신경망(.net)을 게임이 읽는 글자로. 무게는 2바이트로 줄임
const fs = require('fs'), OBS = 116, H = 128, ACT = 23, BL = [OBS * H, H, H * H, H, H * ACT, ACT], SUM = BL.reduce((a, b) => a + b, 0);
exports.read = f => { const b = fs.readFileSync(f), all = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), end = all.length, tail = all.subarray(end - 2 * OBS), w = all.subarray(0, SUM); return { fm: tail.slice(0, OBS), fs: tail.slice(OBS), w }; };
// [fm, fs 는 4바이트][조각마다 크기 하나 4바이트][무게 2바이트]
exports.pack = f => { const n = exports.read(f), i16 = new Int16Array(SUM), sc = new Float32Array(BL.length); let o = 0; BL.forEach((len, k) => { let m = 1e-6; for (let i = 0; i < len; i++) m = Math.max(m, Math.abs(n.w[o + i])); sc[k] = m / 32767; for (let i = 0; i < len; i++) i16[o + i] = Math.round(n.w[o + i] / sc[k]); o += len; }); return Buffer.concat([Buffer.from(n.fm.buffer), Buffer.from(n.fs.buffer), Buffer.from(sc.buffer), Buffer.from(i16.buffer)]).toString('base64'); };
exports.BL = BL;
