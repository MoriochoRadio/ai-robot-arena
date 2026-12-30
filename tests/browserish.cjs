// 진짜 브라우저 대신 jsdom + headless-gl 위에서 페이지 전체를 켭니다. (글꼴과 배치는 확인하지 못함)
const { JSDOM, VirtualConsole } = require('jsdom'), fs = require('fs'), path = require('path'), { Worker: NodeWorker } = require('worker_threads');
const { createCanvas } = require('@napi-rs/canvas'), ROOT = path.join(__dirname, '..'), opened = new Set();
module.exports = function open(opt) {
  const o = Object.assign({ width: 640, height: 420, workers: true, webgl: true, store: {} }, opt), errors = [], vc = new VirtualConsole();
  vc.on('jsdomError', e => { if (!/Could not load link|Not implemented/.test(e.message)) errors.push(e.message + ' ' + (e.detail && e.detail.stack || '')); }); vc.on('error', (...a) => { const s = a.join(' '); if (o.webgl || !/WebGL/.test(s)) errors.push(s.slice(0, 600)); });
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace(/<link[^>]+stylesheet[^>]*>/g, ''), srcs = [...html.matchAll(/<script src="([^"?]+)/g)].map(m => m[1]);
  const dom = new JSDOM(html.replace(/<script src="[^"]+"><\/script>/g, ''), { url: 'https://example.test/', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: vc }), w = dom.window;
  const ctx = o.webgl ? require('gl')(o.width, o.height, { preserveDrawingBuffer: true, antialias: true, alpha: true }) : null;
  w.HTMLCanvasElement.prototype.getContext = function (k) { if (k === '2d') { if (this.__c && this.__c.width === this.width && this.__c.height === this.height) return this.__g; this.__c = createCanvas(this.width, this.height); return this.__g = this.__c.getContext('2d'); } if (!ctx) return null; ctx.canvas = this; return ctx; };
  for (const k of ['width', 'height']) { const d = Object.getOwnPropertyDescriptor(w.HTMLCanvasElement.prototype, k); Object.defineProperty(w.HTMLCanvasElement.prototype, k, { configurable: true, get: d.get, set(v) { d.set.call(this, v); if (this.__c) this.__c[k] = v; } }); }
  if (ctx) { const up = ctx.texImage2D.bind(ctx); ctx.texImage2D = (...a) => { const c = a[a.length - 1]; if (c && c.__c) { const d = c.__c.getContext('2d').getImageData(0, 0, c.width, c.height); return up(a[0], a[1], a[2], c.width, c.height, 0, a[3], a[4], new Uint8Array(d.data.buffer)); } return up(...a); }; }
  w.Element.prototype.getBoundingClientRect = function () { return { left: 0, top: 0, width: o.width, height: o.height, right: o.width, bottom: o.height }; }; w.Element.prototype.setPointerCapture = () => {}; w.scrollTo = () => {};
  w.matchMedia = () => ({ matches: false, addEventListener() {} }); w.ResizeObserver = class { constructor(f) { this.f = f; } observe() { setTimeout(this.f, 0); } };
  for (const k in o.store) w.localStorage.setItem(k, o.store[k]);
  w.WebAssembly = WebAssembly; for (const k of ['Float32Array', 'Uint8Array', 'Uint16Array', 'Uint32Array', 'Float64Array', 'Int32Array', 'Int8Array', 'Uint8ClampedArray', 'Int16Array', 'ArrayBuffer']) w[k] = globalThis[k];
  const workers = new Set(), blobs = {}; let bid = 0; w.Blob = class { constructor(p) { this.text = p.join(''); } }; w.URL.createObjectURL = b => { const u = 'blob:' + ++bid; blobs[u] = b.text; return u; };
  w.Worker = o.workers ? class { constructor(u) { this.n = new NodeWorker("const {parentPort:p}=require('worker_threads');globalThis.self=globalThis;globalThis.AR_IS_WORKER=true;globalThis.postMessage=m=>p.postMessage(m);p.on('message',d=>globalThis.onmessage({data:d}));\n" + blobs[u], { eval: true }); workers.add(this.n); this.n.on('message', d => this.onmessage && this.onmessage({ data: d })); this.n.on('error', e => { errors.push('worker ' + e.stack); if (this.onerror) this.onerror({ message: e.message }); }); } postMessage(m) { this.n.postMessage(m); } terminate() { this.n.terminate(); } } : undefined;
  if (!o.fps) w.requestAnimationFrame = () => 0; // 시험이 직접 시간을 돌림
  for (const s of srcs) { try { w.eval(fs.readFileSync(path.join(ROOT, s), 'utf8') + '\n//# sourceURL=' + s); } catch (e) { errors.push(s + ' ' + String(e.stack).slice(0, 700)); } }
  if (errors.length) throw new Error('페이지를 켜다 멈춤: ' + errors.join('\n').slice(0, 1500));
  const $ = id => w.document.getElementById(id), wait = ms => new Promise(f => setTimeout(f, ms));
  const until = async (f, ms, what) => { const t = Date.now(); while (!f()) { if (errors.length) throw new Error(errors.join('\n').slice(0, 1500)); if (Date.now() - t > ms) throw new Error('기다리다 끝남: ' + what); await wait(30); } };
  const page = { w, $, errors, wait, until, ctx, AR: w.AR, app: w.AR.app, run(sec) { for (let i = 0; i < sec * 30; i++) w.AR.app.step(1 / 30); }, btn: t => [...w.document.querySelectorAll('button')].find(b => b.textContent.includes(t) && !b.closest('[hidden]')), click(t) { const b = page.btn(t); if (!b) throw new Error('버튼 없음: ' + t); b.click(); },
    png(f, bg) { const W = o.width, HH = o.height, out = createCanvas(W, HH), g = out.getContext('2d'); g.fillStyle = bg || '#e9571f'; g.fillRect(0, 0, W, HH); if (ctx) { const px = new Uint8Array(W * HH * 4); ctx.readPixels(0, 0, W, HH, ctx.RGBA, ctx.UNSIGNED_BYTE, px); const t = createCanvas(W, HH), tg = t.getContext('2d'), d = tg.createImageData(W, HH); for (let y = 0; y < HH; y++) d.data.set(px.subarray((HH - 1 - y) * W * 4, (HH - y) * W * 4), y * W * 4); tg.putImageData(d, 0, 0); g.drawImage(t, 0, 0); } else g.drawImage($('view').__c, 0, 0, W, HH); fs.writeFileSync(f, out.toBuffer('image/png')); },
    close() { if (!opened.delete(page)) return; for (const n of workers) n.terminate(); w.close(); } };
  opened.add(page); return page;
};
module.exports.closeAll = () => { for (const p of [...opened]) p.close(); };
