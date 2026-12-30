// 중계: 캐스터와 해설. 경기에서 실제로 일어난 일에만 말을 붙입니다.
(function (root) {
  'use strict';
  const AR = root.AR, E = AR.EV, J = AR.josa, pick = a => a[(Math.random() * a.length) | 0];
  const WEAR = ['고무장갑', '망치', '포크', '선풍기', '프라이팬', '뚫어뻥'];
  AR.makeCast = function (show) { // show(누가, 말, 중요도)
    let A, B, last = -9, t = 0, hits = [0, 0], quiet = 0, used = {}, lead = -1, blinded = [0, 0], ended = false;
    const n = i => (i ? B : A).name, sub = i => J(n(i), '이', '가'), obj = i => J(n(i), '을', '를'), top = i => J(n(i), '은', '는');
    const say = (who, s, w) => { if (w < 2 && t - last < (w ? 1.1 : 2.4)) return; if (w < 3 && t - last < 0.5) return; last = t; show(who, s, w); };
    const once = (k, f) => { if (!used[k]) { used[k] = 1; f(); } }, alt = a => { let s = pick(a), i = 0; while (used['s' + s] && i++ < 6) s = pick(a); used['s' + s] = 1; return s; };
    return {
      start(a, b, m) { A = a; B = b; last = -9; t = 0; hits = [0, 0]; quiet = 0; used = {}; lead = -1; blinded = [0, 0]; ended = false; const heavy = a.d.mass > b.d.mass + 1.5 ? 0 : b.d.mass > a.d.mass + 1.5 ? 1 : -1;
        show(0, alt([`${m}, 시작합니다! ${top(0)} 빨강, ${top(1)} 파랑!`, `땡! ${m} 시작! ${n(0)} 대 ${n(1)}!`]) + (heavy >= 0 ? ` ${top(heavy)} 묵직하네요.` : ''), 3); },
      frame(S, evs, dt) { t += dt; quiet += dt; if (ended) return; const R = AR.SNAP.ROBOT;
        for (const e of evs) { const v = e.who, w = 1 - v;
          if (e.type === E.HIT) { quiet = 0; hits[w] += e.s; const wp = WEAR[e.w];
            if (e.s > 16) say(0, alt(e.part === 1 ? [`머리에 정통으로! ${n(v)}, 별이 보일 겁니다!`, `${sub(w)} 머리를 제대로 때렸어요!`] : wp ? [`${wp} 작렬! ${n(v)}, 휘청합니다!`, `어우, ${wp} 소리 들으셨어요?`, `${n(w)}의 ${wp}, 아주 제대로 들어갔습니다!`, `${sub(v)} 맞고 찌그러졌어요!`] : [`온몸으로 들이받습니다! ${n(w)}!`, `쿵! 이건 거의 교통사고예요!`]), 2);
            else if (e.s > 8) say(1, alt([`${n(w)}, 리듬을 탔습니다.`, `${sub(v)} 저러다 부품 다 떨어지겠어요.`, wp ? `저 ${wp}, 주방에선 얌전했을 텐데요.` : `몸통 박치기도 기술이죠.`, `${n(v)}, 막는 법을 아직 못 배웠나 봐요.`, `방금 건 아팠어요. 로봇이지만요.`]), 1);
            else if (e.w === 3 && Math.random() < 0.06) say(1, `선풍기 바람이 매섭네요. 시원하진 않겠어요.`, 1); }
          else if (e.type === E.ARMOFF) say(0, alt([`팔이 빠졌습니다! ${n(v)}, 팔이 저기 굴러가요!`, `${n(v)}, 팔 하나를 두고 왔어요!`, `어어, ${n(v)} 팔이 날아갑니다!`]), 3);
          else if (e.type === E.HEADOFF) { blinded[v] = t; say(0, alt([`머리가 날아갔습니다! ${n(v)}, 이제 앞이 안 보여요!`, `${n(v)} 머리가 쟁반 위를 구릅니다! 몸은 계속 싸워요!`]), 3); }
          else if (e.type === E.DOWN) say(0, alt([`${n(v)}, 꽈당!`, `${sub(v)} 뒤집혔어요!`, `넘어졌습니다! ${n(v)}!`]), 2);
          else if (e.type === E.COUNT && e.part >= 2) say(0, `${['', '하나', '둘', '셋', '넷!'][e.part]}... ${n(v)}, 일어나야 해요!`, 2);
          else if (e.type === E.UP && e.s > 1.4) say(1, alt([`일어났어요! 오뚝이가 따로 없네요.`, `${n(v)}, 다시 섰습니다. 근성 하나는 진짜예요.`]), 2);
          else if (e.type === E.STICK) say(1, alt([`뽁! 뚫어뻥이 붙었어요!`, `${n(v)}, 붙잡고 안 놔줍니다.`, `저걸 저렇게 쓰는군요.`]), 1);
        }
        const ha = S[8], hb = S[R + 8], ra = S[AR.SNAP.MISC], cx = i => Math.hypot(S[i * R], S[i * R + 2]); void ra;
        if (t > 4) { const l = ha > hb + 0.22 ? 0 : hb > ha + 0.22 ? 1 : -1; if (l >= 0 && l !== lead) { if (lead >= 0) once('rev' + l, () => say(0, `분위기가 뒤집혔어요! 이제 ${sub(l)} 앞섭니다!`, 2)); else say(1, alt([`${n(l)} 쪽으로 기울고 있어요.`, `지금까지는 ${sub(l)} 낫습니다.`]), 1); lead = l; } }
        for (const i of [0, 1]) { if (cx(i) > 4.3 && S[i * R + 1] > 0) once('edge' + i, () => say(0, `${n(i)}, 쟁반 끝이에요! 위험합니다!`, 2)); if ((i ? hb : ha) < 0.2) once('low' + i, () => say(0, `${n(i)}, 거의 고철이 됐어요!`, 2)); if (blinded[i] && t - blinded[i] > 2.5) once('bl' + i, () => say(1, alt([`${n(i)}, 머리가 없어서 어디로 가는지 본인도 모를 거예요.`, `원래 머리를 많이 쓰는 편은 아니었어요.`]), 2)); }
        if (quiet > 4) { quiet = 0; say(1, alt([`서로 눈치만 보고 있어요.`, `관중석 요구르트가 상하겠어요.`, `탐색전이 기네요.`, `누가 먼저 밟을까요?`]), 1); }
        if (S[2 * R] > 14) once('hot', () => say(0, `과열입니다! 이제부터 두 배로 아파요!`, 3)); if (S[2 * R] > 20) once('late', () => say(0, `5초 남았습니다! 이대로면 판정이에요!`, 2)); },
      end(win, how, up) { ended = true; const w = n(win), l = n(1 - win); show(0, how === 2 ? alt([`장외! ${sub(1 - win)} 쟁반 밖으로 떨어졌어요! ${w} 승!`, `떨어졌습니다! ${w} 승리!`]) : how === 3 ? `시간 끝! 덜 찌그러진 ${sub(win)} 판정승!` : how === 4 ? `다섯까지 셌습니다! ${l}, 못 일어났어요! ${w} 승!` : alt([`KO! ${sub(1 - win)} 고철이 됐습니다! ${w} 승!`, `끝났습니다! ${w}, KO승!`]), 4); if (up) setTimeout(() => show(1, alt([`이걸 이기네요. 배당표가 민망하겠어요.`, `이변입니다! 이래서 붙어 봐야 알아요.`]), 4), 1700); }
    };
  };
})(typeof globalThis !== 'undefined' ? globalThis : self);
