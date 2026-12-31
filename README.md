<img src="docs/readme/banner.jpg" width="100%" alt="ai-robot-arena — AI 격투 도박장, 싸움을 배운 로봇들의 토너먼트. 1인 개인 프로젝트, 2026.12, AI 코딩 도구(Claude)로 구현, 가짜 코인만 씀. 두 리그(고물 로봇과 인간형 MMA), 승률 10%에서 68%로(고물 0세대와 200세대, 같은 상대), 넘어뜨리기 78%(다섯 스타일 2,400판). 오른쪽은 인간형 로봇 둘이 양은쟁반 위에서 마주 선 평면 화면">

<div align="center">

![JavaScript](https://img.shields.io/badge/JavaScript-진화와_화면-F7DF1E?logo=javascript&logoColor=black) ![C](https://img.shields.io/badge/C-WebAssembly_물리-654FF0?logo=webassembly&logoColor=white) ![three.js](https://img.shields.io/badge/three.js-r128-000000?logo=threedotjs&logoColor=white) ![Node.js](https://img.shields.io/badge/Node.js-자동_시험-339933?logo=nodedotjs&logoColor=white) ![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-배포-222222?logo=github&logoColor=white) ![License](https://img.shields.io/badge/코드-MIT-blue)

**바로 해 보기 → [moriochoradio.github.io/ai-robot-arena](https://moriochoradio.github.io/ai-robot-arena/)**

**한국어** | [English](README.en.md)

</div>

> [!IMPORTANT]
> 싸움을 배운 로봇들이 양은쟁반 위에서 토너먼트로 붙는 3D 웹 게임입니다. AI 코딩 도구(Claude)로 만든 1인 개인 프로젝트이고, 내가 한 일과 AI가 한 일은 [아래](#ai와-나눈-일)에 나눠 적었습니다. **코인은 게임 안에서만 쓰는 숫자입니다.** 진짜 돈, 결제, 경품과 상관없고 도박 사이트로 이어지지 않습니다.

## 한눈에 보기

<table>
<tr><th width="110" align="left">기획 의도</th><td>AI가 효율적인 싸움 방법을 찾게 하고, 스타일이 다른 로봇끼리 겨루게 해서 무엇이 센지 보자</td></tr>
<tr><th align="left">기간 · 인원</th><td>2026.12.30 ~ 31 · 1인 (이번 문서 정리 전까지 커밋 8개)</td></tr>
<tr><th align="left">기술</th><td>C(직접 짠 물리, WebAssembly) · JavaScript · 웹 워커 · three.js r128 · Node.js 내장 시험 · GitHub Pages</td></tr>
<tr><th align="left">내 역할</th><td><b>AI가 낸 후보에서 게임을 고름. 고물 로봇은 남기고 MMA 같은 인간형 리그를 더하자고 정함(본인 생각). 공개 저장소와 GitHub Pages 배포</b></td></tr>
<tr><th align="left">주요 결과</th><td>고물 리그: 같은 상대(60세대)를 이긴 비율이 0세대 <b>10%</b>에서 200세대 <b>68%</b>로 오름<br>인간형 MMA: 도장끼리 2,400판에서 <b>넘어뜨리기 78%</b>, 붙어 싸우기 71%, 주먹 49%, 발차기 34%, 거리 두기 18%<br>자동 시험 30개 가운데 물리, 유전자, 배당 <b>17개 통과</b> (2026-12-31 실행). 화면 시험 13개는 설치가 필요해 이번 정리에서는 돌리지 않음</td></tr>
</table>

<p align="center">
<a href="#1-왜-만들었나">왜 만들었나</a> ·
<a href="#2-무엇을-하나">무엇을 하나</a> ·
<a href="#3-어떻게-만들었나">어떻게 만들었나</a> ·
<a href="#4-결과와-한계">결과와 한계</a> ·
<a href="#5-리뷰">리뷰</a> ·
<a href="#코드와-실행">코드와 실행</a>
</p>

## 1. 왜 만들었나

처음에는 제멋대로 진화한 고물 로봇들의 싸움이었습니다. 여기에 "사람처럼 두 팔 두 다리로 싸우면 어떤 방법이 가장 셀까"라는 물음을 더해, 다섯 스타일을 따로 키워 서로 겨루게 했습니다.

| 문제 | 지금은 | 이 프로젝트는 |
|---|---|---|
| **정해진&nbsp;동작** | 싸우는 동작을 미리 만들어 넣으면 만든 사람이 아는 싸움만 나옴 | 공격 동작은 넣지 않음. 관절을 얼마나 움직일지를 신경망이 정하고, 손상은 부딪힌 세기로 셈 |
| **무엇이&nbsp;센가** | 말로는 스타일의 우열을 가리기 어려움 | 다섯 도장에 저마다 다른 점수표를 주고, 2,400판을 붙여 상성표로 보여 줌 |
| **보는&nbsp;재미** | 남의 싸움은 걸린 것이 없으면 심심함 | 가짜 코인과 배당으로 이길 쪽을 맞힘. 코인이 떨어지면 쟁반의 나사를 주움 |

## 2. 무엇을 하나

여덟 로봇이 8강부터 토너먼트로 싸웁니다. 끝나면 4강에 오른 로봇끼리 섞여 다음 세대가 나옵니다. 리그는 고물 리그와 인간형 MMA 두 가지이고, 코인은 함께 씁니다.

<img src="docs/readme/screens.jpg" width="100%" alt="배포된 페이지 화면 두 장. 1 고물 리그: 팔 네 개 달린 항아리 로봇과 궤도 달린 주전자 로봇이 쟁반 위에서 싸우고, 오른쪽에 배당 4.48배와 1.29배, 맞대결 연습 3승 대 9승이 보임. 2 인간형 MMA: 넘기기파와 발차기파 로봇이 마주 서 있고, 배당 1.08배와 13.46배, 맞힌 주먹과 발 횟수가 보임">

<p align="center"><sub>2026-12-31에 배포된 페이지를 찍었습니다. WebGL이 없는 브라우저라 평면 화면이고, 3D를 켤 수 있는 브라우저에서는 three.js 장면으로 나옵니다.</sub></p>

| 쓰는 사람 | 할 수 있는 일 |
|---|---|
| **맞히는 사람** | 배당, 스파링 전적, 버릇을 보고 가짜 코인을 걺. 경기가 끝나면 숨겨 둔 컨디션과 다시 여러 번 붙였을 때의 승률을 알려 줌 |
| **키우는 사람** | 내 로봇이나 내 선수를 만들고 훈련시켜 대회에 내보냄. 챔피언은 벽에 걸리고 족보가 이어짐 |
| **지켜보는 사람** | 갓 태어난 때와 다 배운 때를 붙여 보고, 스타일끼리의 상성표를 봄 |

쟁반을 끌면 시점이 돌고, 휠이나 두 손가락으로 확대합니다.

## 3. 어떻게 만들었나

물리(강체, 관절 모터, 충돌, 마찰)를 C로 직접 짜서 WebAssembly로 돌립니다. 두 리그는 배우는 방법이 다릅니다. **고물 리그는 진화**입니다. 유전자 641개에 몸의 모양과 작은 신경망이 함께 들어 있고, 많이 이긴 로봇이 자식을 남기며 200세대(298,200판)를 키웠습니다. **인간형은 강화학습(PPO)** 입니다. 다섯 도장의 신경망(은닉층 128, 128)이 저마다 다른 점수표로 서로를 상대하며 모두 합쳐 약 6억 걸음을 배웠습니다. 게임 안에서 세대가 바뀔 때는 몸, 도장 배합, 버릇만 바뀝니다.

```mermaid
flowchart LR
    R[게임 고름<br/>인간형 리그를 더하자고 정함] --> A[물리<br/>C로 짠 WebAssembly]
    A --> J[고물 리그<br/>몸과 두뇌가 함께 진화]
    A --> M[인간형 MMA<br/>도장 다섯, 강화학습]
    J --> T[토너먼트<br/>8강 · 4강 · 결승]
    M --> T
    T --> G[다음 세대<br/>4강끼리 섞기]
    G --> T
    T --> O[배당<br/>공개된 숫자로만 계산]
    T --> V[화면<br/>three.js · 평면 그림]
    O --> P[공개 · 배포<br/>GitHub Pages]
    V --> P
    classDef mine fill:#FFFFFF,stroke:#C8322B,stroke-width:3px,color:#C8322B
    classDef plain fill:#FFFFFF,stroke:#9AA0A8,stroke-width:1px,color:#2B3038
    class R,P mine
    class A,J,M,T,G,O,V plain
```

<p align="center"><sub>빨간 굵은 테두리 = 내가 정하고 한 단계 · 회색 = AI 코딩 도구(Claude)로 만든 부분</sub></p>

**순수하게 혼자 배운 것은 아닙니다.** 균형을 잡고 일어나기를 돕는 힘이 있고, 인간형은 손을 든 격투 자세에서 시작합니다. 도장마다 무엇에 점수를 줄지는 미리 정해 주었고 훈련 도중에도 고쳤습니다. 고물 리그는 약한 종류가 사라지지 않게 집안을 나눠 두고 무기의 세기를 맞췄습니다. 전부는 [고물 리그](docs/how-it-works.md)와 [인간형 MMA](docs/mma.md#도와준-것) 문서에 있습니다.

### AI와 나눈 일

| | 맡은 일 |
|---|---|
| **AI&nbsp;코딩&nbsp;도구** | 게임 후보 제안, 규칙과 점수표 설계, 물리와 화면 코드, 훈련, 측정, 그림, 문서와 이번 README 정리. 커밋 8개 모두에 Claude 공동 작성 표시가 있음 |
| **나** | AI가 낸 후보 가운데 이 게임을 고름. 고물 로봇은 남기고, MMA처럼 AI가 효율적인 싸움을 찾게 하고, 스타일마다 다르게 키워 무엇이 센지 겨루게 하자고 정함. 공개 저장소를 만들고 GitHub Pages로 배포 |

<table>
<tr><th width="70" align="left">상황</th><td>고물 리그에서 똑같은 로봇끼리 붙여도 빨강 쪽이 58 ~ 62% 이겼습니다.</td></tr>
<tr><th align="left">한 일</th><td>물리를 늘 빨강 먼저 풀고 빨강의 손상을 먼저 계산한 것이 까닭이었습니다. 순서를 매번 바꾸고 양쪽 손상을 한꺼번에 계산하게 고쳤습니다(커밋 <code>d55c56f</code>).</td></tr>
<tr><th align="left">결과</th><td>똑같은 로봇끼리의 대결에서 빨강이 이긴 비율이 <b>48.6%와 50.1%</b>가 됐습니다(두 번 잰 값).</td></tr>
</table>

## 4. 결과와 한계

| 항목 | 결과 |
|---|---|
| 고물&nbsp;리그의&nbsp;성장 | 세대마다 로봇 30대가 60세대 30대와 붙은 승률: 0세대 **10%**, 30세대 31%, 120세대 60%, 200세대 **68%** |
| 늘&nbsp;이기는&nbsp;몸 | 200세대 30대의 6,090판에서 가장 센 로봇도 **64%**. 모두를 이기는 로봇은 없음 (2026-12-31 다시 실행해 같은 값) |
| 인간형&nbsp;스타일 | 도장끼리 2,400판 평균: **넘어뜨리기 78%**, 붙어 싸우기 71%, 주먹 49%, 발차기 34%, 거리 두기 18% |
| 순위&nbsp;바뀜 | 다섯째 바퀴까지는 붙어 싸우기, 여섯째부터 넘어뜨리기가 1등. 도중에 점수표도 고쳐서 훈련량만의 효과는 아님 |
| 배당 | 배당이 보지 못한 경기에서 예상과 실제의 차이가 고물 리그(4,500판)는 다섯 구간 중 네 구간에서 3%포인트 안, 인간형(3,780판)은 모두 5%포인트 안 |
| 시험 | `npm test` **17개 통과** (Node 22, 2026-12-31) |

> [!WARNING]
> **한계** — 스타일 순위는 이 규칙, 이 점수표, 이 훈련량에서 나온 것이고 진짜 격투기의 답이 아닙니다. 도장을 지켜 주지 않고 10세대를 진화시켰을 때는 넘어뜨리기가 아니라 붙어 싸우기(57%)가 가장 많이 남았고, 왜 갈리는지는 확인하지 못했습니다. 배당이 완벽히 공정하다고 말할 수도 없습니다. 이번 정리에 쓴 브라우저에는 WebGL이 없어 3D가 얼마나 매끄러운지 못 봤고, 소리와 실제 휴대폰도 확인하지 못했습니다.

## 5. 리뷰

고물 리그로 먼저 열고 인간형 리그를 더한 뒤, 여덟 바퀴까지 훈련하며 점수표와 배당을 고쳤습니다. 첫 점수표로는 모두가 비슷하게 붙어 때리기만 했고, 거리 두기 도장은 끝까지 강해지지 않았습니다. 이런 과정과 실패도 [인간형 MMA 문서](docs/mma.md)에 남겼습니다.

**다시 한다면** 점수표를 고정한 채 더 오래 훈련해, 훈련량만으로도 스타일 순위가 바뀌는지 따로 재 보겠습니다.

## 코드와 실행

| 위치 | 내용 |
|---|---|
| [`src/`](src) | 물리(`arena.c`, `mma.c`), 진화(`evolve.js`, `camp.js`), 배당과 대회(`house.js`), 화면(`render.js`, `flat.js`, `app.js`) 등 |
| [`native/ppo.c`](native/ppo.c) | 인간형 훈련기 |
| [`data/`](data) | 미리 키운 로봇과 신경망, 배당 식, 상성표 |
| [`tools/`](tools) · [`tests/`](tests) | 훈련, 측정, 빌드 도구 · 물리와 배당 시험 17개, 화면 시험 13개 |

```bash
git clone https://github.com/MoriochoRadio/ai-robot-arena.git
cd ai-robot-arena
start index.html     # Windows. macOS는 open, Linux는 xdg-open
npm test             # 물리, 유전자, 배당 17개. 설치 필요 없음
npm install && npm run test:page   # 화면 13개. 리눅스와 xvfb 필요
```

게임은 브라우저만 있으면 되고 설치, 빌드, 키가 없습니다. 기록은 쓰는 사람의 브라우저에만 남습니다.

## 더 보기

| 문서 | 내용 |
|---|---|
| [고물&nbsp;리그가&nbsp;움직이는&nbsp;법](docs/how-it-works.md) | 파일별 설명, 로봇의 몸과 두뇌, 진화, 배당, 다시 훈련하기 |
| [고물&nbsp;리그&nbsp;측정](docs/measurements.md) · [인간형&nbsp;MMA](docs/mma.md) | 전체 숫자, 도장마다 다른 점수표, 도와준 것 |
| [프로젝트&nbsp;기록](docs/프로젝트_기록.md) | 이전 README 전체 |

<sub>외부 데이터 없음 · 3D 그리기 three.js r128(MIT) · 글꼴 Do Hyeon과 IBM Plex Sans KR(OFL)은 Google Fonts에서 불러오기만 함 · 코드 [MIT License](LICENSE) · 가져온 것 [THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES.md)</sub>
