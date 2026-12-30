// 각 파일을 페이지에서 실행하고, 같은 글자를 모아 웹 워커에도 넘깁니다.
(function (root) {
  root.AR = root.AR || {};
  root.AR_PARTS = [];
  root.AR_PART = def => { root.AR_PARTS.push('(' + def + ')(self);'); def(root); };
  root.AR.workerSource = () => 'self.AR={};self.ARENA_WASM=' + JSON.stringify(root.ARENA_WASM || '') + ';self.MMA_WASM=' + JSON.stringify(root.MMA_WASM || '') + ';' + root.AR_PARTS.join('\n');
})(typeof globalThis !== 'undefined' ? globalThis : self);
