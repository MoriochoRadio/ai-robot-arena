// 브라우저용 파일을 node에서 그대로 읽어 씀
const fs = require('fs'), path = require('path'), vm = require('vm');
module.exports = function load(extra) { for (const f of ['arena.wasm.js', 'part.js', 'sim.js', 'evolve.js'].concat(extra || [])) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../src', f), 'utf8'), { filename: f }); return globalThis.AR; };
