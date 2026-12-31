이 저장소의 코드는 MIT([LICENSE](LICENSE))이고, 아래 것들은 각자의 조건을 따릅니다.
The code in this repository is MIT ([LICENSE](LICENSE)); the items below follow their own terms.

## 저장소에 들어 있는 것 / Included in this repository

| 무엇 / What | 어디에 / Where | 라이선스 / License | 출처 / Source | 라이선스 전문 / License text |
|---|---|---|---|---|
| three.js r128 (`three.min.js`) | [`vendor/three.min.js`](vendor/three.min.js) | MIT, Copyright 2010-2021 three.js authors | <https://github.com/mrdoob/three.js> | [`vendor/three-LICENSE.txt`](vendor/three-LICENSE.txt) |

`package.json`의 개발용 패키지(jsdom, gl, @napi-rs/canvas)는 화면 시험에만 쓰고 저장소에 들어 있지 않습니다.
The development packages in `package.json` (jsdom, gl, @napi-rs/canvas) are used only by the page tests and are not included here.

## 파일은 들어 있지 않고 불러오기만 함 / Loaded only, no files included

페이지를 열 때 `index.html`이 Google Fonts에서 글꼴을 불러옵니다. 불러오지 못하면 기기의 글꼴로 보입니다.
When the page opens, `index.html` loads these fonts from Google Fonts. If that fails, the device's own fonts are used.

| 무엇 / What | 어디에 / Where | 라이선스 / License | 출처 / Source | 라이선스 전문 / License text |
|---|---|---|---|---|
| Do Hyeon | `index.html`, `style.css` | SIL Open Font License 1.1 | <https://fonts.google.com/specimen/Do+Hyeon> | <https://openfontlicense.org> |
| IBM Plex Sans KR | `index.html`, `style.css` | SIL Open Font License 1.1 | <https://fonts.google.com/specimen/IBM+Plex+Sans+KR> | <https://openfontlicense.org> |
