<img src="docs/readme/banner_en.jpg" width="100%" alt="ai-robot-arena — a tournament of robots that learned to fight. Solo personal project, Dec 2026, built with an AI coding tool (Claude), pretend coins only. Two leagues (junk robots and humanoid MMA), win rate from 10% to 68% (junk league, generation 0 and 200, same opponents), takedowns 78% (five styles, 2,400 bouts). On the right, the flat view of two humanoid robots facing each other on a brass tray">

<div align="center">

![JavaScript](https://img.shields.io/badge/JavaScript-evolution_and_screen-F7DF1E?logo=javascript&logoColor=black) ![C](https://img.shields.io/badge/C-WebAssembly_physics-654FF0?logo=webassembly&logoColor=white) ![three.js](https://img.shields.io/badge/three.js-r128-000000?logo=threedotjs&logoColor=white) ![Node.js](https://img.shields.io/badge/Node.js-automated_tests-339933?logo=nodedotjs&logoColor=white) ![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-deployed-222222?logo=github&logoColor=white) ![License](https://img.shields.io/badge/code-MIT-blue)

**Play now → [moriochoradio.github.io/ai-robot-arena](https://moriochoradio.github.io/ai-robot-arena/)**

[한국어](README.md) | **English**

</div>

> [!IMPORTANT]
> A 3D web game where robots that learned to fight meet in tournaments on a brass tray. It is a solo personal project made with an AI coding tool (Claude); what I did and what AI did are listed [below](#work-split-with-ai). **The coins are only a number inside the game.** They have nothing to do with real money, payments or prizes, and nothing leads to a gambling site.

## At a glance

<table>
<tr><th width="130" align="left">Intent</th><td>Let AI look for efficient ways to fight, and pit robots of different styles against each other to see which is strongest</td></tr>
<tr><th align="left">Period · Team</th><td>Dec 30 – 31, 2026 · solo (8 commits before this documentation update)</td></tr>
<tr><th align="left">Stack</th><td>C (hand-written physics, WebAssembly) · JavaScript · web workers · three.js r128 · Node.js built-in test runner · GitHub Pages</td></tr>
<tr><th align="left">My role</th><td><b>Picked the game from candidates AI proposed. Decided to keep the junk robots and add an MMA-like humanoid league (my own idea). Public repository and GitHub Pages deployment</b></td></tr>
<tr><th align="left">Key results</th><td>Junk league: win rate against the same opponents (generation 60) rose from <b>10%</b> at generation 0 to <b>68%</b> at generation 200<br>Humanoid MMA: over 2,400 bouts between gyms, <b>takedowns 78%</b>, close fighting 71%, punches 49%, kicks 34%, keeping distance 18%<br>Of 30 automated tests, the <b>17 for physics, genes and odds pass</b> (run on 2026-12-31). The 13 page tests need an install and were not run for this update</td></tr>
</table>

<p align="center">
<a href="#1-why-i-built-it">Why I built it</a> ·
<a href="#2-what-it-does">What it does</a> ·
<a href="#3-how-i-built-it">How I built it</a> ·
<a href="#4-results-and-limits">Results and limits</a> ·
<a href="#5-review">Review</a> ·
<a href="#code-and-running-it">Code and running it</a>
</p>

## 1. Why I built it

It began as fights between junk robots that evolved however they liked. I added a question, "with two arms and two legs like a person, which way of fighting is strongest?", so five styles are raised separately and made to compete.

| Problem | Today | This project |
|---|---|---|
| **Scripted&nbsp;moves** | If fighting moves are built in, only the fights the maker knows appear | No attack moves are built in. A neural network decides how far to move each joint, and damage is counted from the force of impact |
| **What&nbsp;is&nbsp;strongest** | It is hard to rank styles by talking about them | Five gyms get different scoring tables, meet in 2,400 bouts, and the result is shown as a matchup table |
| **Fun&nbsp;to&nbsp;watch** | Watching someone else's fight is dull with nothing at stake | Guess the winner with pretend coins and odds. If you run out, pick up screws from the tray |

## 2. What it does

Eight robots fight a tournament from the quarter-finals. Afterwards the four semi-finalists are mixed to make the next generation. There are two leagues, junk and humanoid MMA, sharing one coin purse.

<img src="docs/readme/screens_en.jpg" width="100%" alt="Two screens of the live page (the game's text is in Korean). 1 Junk league: a four-armed jar robot and a kettle robot on tracks fight on the tray, with odds of 4.48 and 1.29 and practice wins of 3 to 9 on the right. 2 Humanoid MMA: a takedown fighter and a kicker face each other, with odds of 1.08 and 13.46 and counts of punches and kicks landed">

<p align="center"><sub>Shot from the live page on 2026-12-31. The browser had no WebGL, so this is the flat view; browsers with 3D show a three.js scene. The game's text is in Korean.</sub></p>

| User | What they can do |
|---|---|
| **Someone guessing** | Stake pretend coins after reading the odds, sparring records and habits. After the bout the game reveals the hidden condition and the win rate over many repeats |
| **Someone raising robots** | Build and train a robot or fighter and enter it in the tournament. Champions go on the wall and family trees continue |
| **Someone watching** | Set a newborn against a fully trained one, and read the matchup table between styles |

Drag the tray to rotate the view, and zoom with the wheel or two fingers.

## 3. How I built it

The physics (rigid bodies, joint motors, collisions, friction) is written from scratch in C and runs as WebAssembly. The two leagues learn in different ways. **The junk league evolves.** 641 genes hold both the body shape and small neural networks, and robots that win more leave children, over 200 generations (298,200 bouts). **The humanoids use reinforcement learning (PPO).** The networks of five gyms (hidden layers 128, 128) trained against each other on different scoring tables for about 600 million steps in total. When generations change inside the game, only the body, the gym mix and the habits change.

```mermaid
flowchart LR
    R[Game picked<br/>humanoid league added] --> A[Physics<br/>C as WebAssembly]
    A --> J[Junk league<br/>body and brain evolve]
    A --> M[Humanoid MMA<br/>five gyms, reinforcement learning]
    J --> T[Tournament<br/>eight robots]
    M --> T
    T --> G[Next generation<br/>semi-finalists mixed]
    G --> T
    T --> O[Odds<br/>from public numbers only]
    T --> V[Screen<br/>three.js · flat view]
    O --> P[Publish · deploy<br/>GitHub Pages]
    V --> P
    classDef mine fill:#FFFFFF,stroke:#C8322B,stroke-width:3px,color:#C8322B
    classDef plain fill:#FFFFFF,stroke:#9AA0A8,stroke-width:1px,color:#2B3038
    class R,P mine
    class A,J,M,T,G,O,V plain
```

<p align="center"><sub>Thick red border = steps I decided and did · gray = parts made with the AI coding tool (Claude)</sub></p>

**They did not learn entirely on their own.** Extra forces help them balance and get up, and humanoids start from a fighting stance with their hands raised. What each gym is scored on was set in advance and revised during training. In the junk league, families were kept apart so that weak kinds would not vanish, and weapon strength was balanced. The full list is in the [junk league](docs/how-it-works.md) and [humanoid MMA](docs/mma.md#도와준-것) documents.

### Work split with AI

| | Work |
|---|---|
| **AI&nbsp;coding&nbsp;tools** | Proposed the candidate games, designed the rules and scoring tables, physics and screen code, training, measurement, pictures, docs and this README update. All 8 commits carry a Claude co-author line |
| **Me** | Picked this game from the candidates AI proposed. Decided to keep the junk robots, let AI find efficient fighting as in MMA, and raise each style differently to see which is strongest. Created the public repository and deployed it to GitHub Pages |

<table>
<tr><th width="90" align="left">Situation</th><td>In the junk league, red won 58 – 62% even when identical robots fought each other.</td></tr>
<tr><th align="left">Action</th><td>The cause was that the physics always solved red first and counted red's damage first. The order now changes every time and both sides' damage is counted together (commit <code>d55c56f</code>).</td></tr>
<tr><th align="left">Result</th><td>Between identical robots, red's win rate became <b>48.6% and 50.1%</b> (two measurements).</td></tr>
</table>

## 4. Results and limits

| Item | Result |
|---|---|
| Junk&nbsp;league&nbsp;growth | Win rate of 30 robots per generation against 30 from generation 60: generation 0 **10%**, 30 31%, 120 60%, 200 **68%** |
| Unbeatable&nbsp;body | In 6,090 bouts among the 30 robots of generation 200, the strongest won **64%**. No robot beats all others (re-run on 2026-12-31 with the same values) |
| Humanoid&nbsp;styles | Average over 2,400 bouts between gyms: **takedowns 78%**, close fighting 71%, punches 49%, kicks 34%, keeping distance 18% |
| Change&nbsp;in&nbsp;ranking | Close fighting led until round five, takedowns from round six. Scoring was also revised midway, so this is not the effect of training alone |
| Odds | On bouts the odds had never seen, predicted and actual rates were within 3 percentage points in four of five bands for the junk league (4,500 bouts), and within 5 in every band for the humanoids (3,780 bouts) |
| Tests | `npm test`: **17 pass** (Node 22, 2026-12-31) |

> [!WARNING]
> **Limits** — The style ranking holds for these rules, these scoring tables and this amount of training; it is not an answer about real martial arts. When 10 generations evolved without protecting the gyms, close fighting (57%), not takedowns, was left as the largest share, and why the two differ was not worked out. The odds cannot be called perfectly fair either. The browser used for this update has no WebGL, so how smooth the 3D is was not seen, and sound and real phones were not checked either.

## 5. Review

The junk league opened first, then the humanoid league was added, and the scoring tables and odds were revised over eight rounds of training. With the first scoring table everyone just closed in and hit in the same way, and the distance gym never became strong. The [humanoid MMA document](docs/mma.md) keeps these steps and failures.

**If I did it again**, I would train longer with the scoring tables fixed, to measure separately whether training alone changes the ranking of styles.

## Code and running it

| Location | Contents |
|---|---|
| [`src/`](src) | Physics (`arena.c`, `mma.c`), evolution (`evolve.js`, `camp.js`), odds and tournaments (`house.js`), screen (`render.js`, `flat.js`, `app.js`) and more |
| [`native/ppo.c`](native/ppo.c) | Humanoid trainer |
| [`data/`](data) | Pre-raised robots and networks, odds formula, matchup table |
| [`tools/`](tools) · [`tests/`](tests) | Training, measuring and build tools · 17 physics and odds tests, 13 page tests |

```bash
git clone https://github.com/MoriochoRadio/ai-robot-arena.git
cd ai-robot-arena
start index.html     # Windows. Use open on macOS, xdg-open on Linux
npm test             # 17 physics, gene and odds tests. No install needed
npm install && npm run test:page   # 13 page tests. Needs Linux and xvfb
```

The game needs only a browser; nothing to install, build or configure. Records stay in your own browser.

## More

| Document | Contents |
|---|---|
| [How&nbsp;the&nbsp;junk&nbsp;league&nbsp;works](docs/how-it-works.md) | File by file, robot bodies and brains, evolution, odds, retraining (in Korean) |
| [Junk&nbsp;league&nbsp;measurements](docs/measurements.md) · [Humanoid&nbsp;MMA](docs/mma.md) | All the numbers, each gym's scoring table, the help given (in Korean) |
| [Project&nbsp;notes](docs/프로젝트_기록.md) | The entire previous README (in Korean) |

<sub>No external data · 3D drawing by three.js r128 (MIT) · the fonts Do Hyeon and IBM Plex Sans KR (OFL) are only loaded from Google Fonts · code [MIT License](LICENSE) · third-party items [THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES.md)</sub>
