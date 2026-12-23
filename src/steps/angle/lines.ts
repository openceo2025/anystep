/* 直線が交わってできる角：対頂角・同位角・錯角・平行線の性質・平行線になるための条件 */
import { Q, qadd, qeq, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { Board, angleScene, slideW, turnW, type AngSpec, type FigSpec, type LineSpec, type Wedge } from '../../figure/anglefig.ts';
import { RAD, dirOf, dist, polar } from '../../figure/geom.ts';
import { circ, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, quiz, steps, why } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { Why } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { GIVEN, M, MARK, X, angField, col, dg, dt, niceAng, num, rAng, rest, sumQ, type Sub } from './base.ts';
import { LET, an, crossFig, paraFig, type Para } from './figs.ts';
import { dim, flat, hot, minus, wrongs } from './hands.ts';
import { frames, whyAlt, whyCor, whyInn, whyLine, whyOpp, whyParallel } from './whys.ts';

/* ======== 2本の直線 ======== */

interface C2 {
  a: Rat;
  ask: 'opp' | 'adj' | 'all';
}
const c2fig = (p: C2, blank = false): FigSpec => {
  const f = crossFig([num(p.a), num(rest(p.a))]);
  const v = blank ? '①' : dg(p.a);
  const q: AngSpec[] = p.ask === 'opp' ? [an('x', f.w(2), 'x', 'e')] : p.ask === 'adj' ? [an('x', f.w(1), 'x', 'e')] : [an('p', f.w(1), 'a', 'e'), an('q', f.w(2), 'b', 'e'), an('s', f.w(3), 'c', 'e')];
  return {
    h: f.h,
    lines: f.lines,
    angs: [an('a', f.w(0), v, 'a'), ...q],
    alt: `2本の直線が1点で交わる図。右の角が ${dt(p.a)}。${p.ask === 'opp' ? '向かいの角が x' : p.ask === 'adj' ? 'となりの角が x' : '上の角が a、左の角が b、下の角が c'}`,
  };
};
/** 対頂角の見つけ方。to は、求める角の文字 */
function whyFindOpp(p: C2, to: string = 'x'): Why {
  const f = crossFig([num(p.a), num(rest(p.a))], 152),
    [l1, l2] = f.lines;
  const O = f.O;
  const ray = (id: string, to: P2): LineSpec => ({ id, a: O, b: to, pen: 'a', w: 3 });
  const base = { h: f.h, alt: '角をつくる2本の線を、反対がわへのばすと、向かいに同じ形の角ができる' };
  return why(
    '対頂角は、どうやって見つける？',
    '角をつくる2本の線を、どちらも**反対がわへのばした**所にできる角が、対頂角。',
    [
      {
        play: frames(
          { ...base, lines: [ray('r1', l1.b), ray('r2', l2.b)], angs: [an('a', f.w(0), dg(p.a), 'a')] },
          { ...base, lines: [{ id: 'k1', a: O, b: l1.a, pen: 'e', w: 3 }, { id: 'k2', a: O, b: l2.a, pen: 'e', w: 3 }, ray('r1', l1.b), ray('r2', l2.b)], angs: [an('a', f.w(0), dg(p.a), 'a'), an('x', f.w(2), to, 'e')] },
        ),
        note: '青い2本の線を、点の反対がわへのばすと、赤い角ができる',
      },
    ],
    '片方の線だけをのばすと、**となりの角**になる。',
  );
}
export const cross2: Sub<C2> = {
  kind: {
    k: 'cross2',
    name: '2本の直線',
    group: '交わる直線',
    sub: '対頂角と、となりの角',
    form: '2本の直線が、1点で交わっている。\n①の角が {0}° のとき、\n{a} の大きさは？',
    f: [angField('①の角')],
    o: [
      {
        name: '求める角',
        items: [
          { v: 'opp', t: '向かいの角' },
          { v: 'adj', t: 'となりの角' },
          { v: 'all', t: '3つとも' },
        ],
      },
    ],
    ex: [vals('cross2', [50], ['opp']), vals('cross2', [115], ['adj']), vals('cross2', [72], ['all'])],
    note: '角の大きさは、$10°$ から $170°$ まで',
  },
  read: (v) => ({ a: rAng(v, 0, '①の角'), ask: rOpt(v, 0, ['opp', 'adj', 'all']) }),
  fig: (p, blank) => angleScene(c2fig(p, blank)),
  text: (p) => `2本の直線が交わる角：${dt(p.a)} と x`,
  ask: (p) => ({ text: p.ask === 'all' ? '2本の直線が、1点で交わっている。\n$∠a$、$∠b$、$∠c$ の大きさを求めよう。' : '2本の直線が、1点で交わっている。\n$∠x$ の大きさを求めよう。' }),
  start: (p) => (p.ask === 'all' ? '残りの3つの角を求める' : '∠x の大きさを求める'),
  solve(p) {
    const b = steps(),
      bd = new Board(),
      f = crossFig([num(p.a), num(rest(p.a))]),
      s0 = c2fig(p),
      V = col('a', dg(p.a)),
      y = rest(p.a),
      A = s0.angs![0];
    const fig = (angs: AngSpec[], alt: string): FigSpec => ({ h: f.h, lines: f.lines, angs, alt });
    const all = `4つの角をぜんぶたすと、${M(`${dg(p.a)}+${dg(y)}+${dg(p.a)}+${dg(y)}=360°`)}。ちょうど1まわりになる`;
    if (p.ask === 'opp') {
      b.start(eq(X, '"？"'), { label: '問題の図', goal: '∠x の大きさを求める', desc: `交わる点のまわりに、角が4つできている。${M(V)} の角と ${M(X)} の位置を見よう`, ...bd.show(s0) });
      b.add(say(`${M(X)} は、${M(V)} の角の **対頂角**`), {
        label: '位置を見る',
        goal: '∠x が、どんな位置の角かを見分ける',
        desc: '2本の直線が交わったとき、**向かいあう**2つの角を **対頂角** という',
        ...bd.show(fig([hot(A), hot(an('x', f.w(2), 'x', 'e'))], '向かいあう2つの角に注目した図')),
        quiz: quiz(`$∠x$ は、$${dg(p.a)}$ の角の、どんな位置にある？`, '向かいあう位置（対頂角）', [
          ['となりあう位置', '2つの角は、交わる点だけでくっついている。線を1本いっしょに使っているのが、となりの角だよ'],
          ['同じ向きの位置（同位角）', '同位角は、交わる点が2つあるときの名前。この図の交わる点は、1つだけだよ'],
        ]),
        why: whyFindOpp(p),
      });
      b.add(eq(X, V), {
        label: '対頂角は等しい',
        goal: '等しい角から、∠x の大きさを決める',
        desc: `${M(V)} の角を、交わる点で半回転させると、${M(X)} にぴったり重なる`,
        ...bd.move(fig([A, an('a2', f.w(2), dg(p.a), 'a')], `向かいの角も ${dt(p.a)}`), [{ id: 'a2', from: 'a', via: 'turn', spin: 180 }]),
        quiz: choose('$∠x$ の大きさは？', M(dg(p.a)), [
          [M(dg(y)), `$${dg(y)}$ は、となりの角の大きさ。$∠x$ は、向かいの角だよ`],
          num(p.a) < 90 && [M(dg(qsub(Q(90), p.a))), '$90°$ からひくのは、直角があるとき。この図に、直角の印はないよ'],
          [M(dg(qsub(Q(360), p.a))), '$360°$ は、4つの角ぜんぶの和。$∠x$ 1つだけの大きさを考えよう'],
        ]),
        why: whyOpp(p.a),
      });
      return b.done({ answer: M(`∠x=${dg(p.a)}`), check: all, doneGoal: '∠x の大きさが分かった' });
    }
    if (p.ask === 'adj') {
      const x = an('x', f.w(1), 'x', 'e'),
        dir = f.w(0).a0;
      b.start(eq(X, '"？"'), { label: '問題の図', goal: '∠x の大きさを求める', desc: `交わる点のまわりに、角が4つできている。${M(V)} の角と ${M(X)} の位置を見よう`, ...bd.show(s0) });
      b.add(eq(`${X}+${V}`, '180°'), {
        label: '一直線を見つける',
        goal: '∠x と、分かっている角の関係を見つける',
        desc: `${M(X)} と ${M(V)} の角は、1本の直線の上にならんでいる。**一直線の角**は $180°$`,
        ...bd.show({ ...fig([flat('z', f.O, dir), A, x], 'となりあう2つの角で、一直線になる'), lines: [{ ...f.lines[0], hot: true }, f.lines[1]] }),
        quiz: quiz(`$∠x$ と $${dg(p.a)}$ の角は、どんな関係？`, 'たすと $180°$（一直線）', [
          ['等しい（対頂角）', '対頂角は、向かいあう角。$∠x$ は、線を1本いっしょに使う、となりの角だよ'],
          ['たすと $90°$（直角）', '図に、直角の印はないよ。2つの角を合わせた形を見よう'],
          ['たすと $360°$（1まわり）', '1まわりは、4つの角ぜんぶ。ここは2つだけだよ'],
        ]),
        why: whyLine(),
      });
      minus(b, {
        lhs: X,
        parts: [{ s: V, q: p.a }],
        goal: '式を計算して、∠x の大きさを決める',
        desc: `一直線の $180°$ から、${M(V)} をひいた残りが ${M(X)}`,
        ng: [
          [M(dg(p.a)), '等しいのは、向かいの角。となりの角とは、たすと $180°$ だよ'],
          num(p.a) < 90 && [M(dg(qsub(Q(90), p.a))), '直線の角は、$90°$ ではなくて $180°$ だよ'],
        ],
        end: bd.show(fig([A, an('x', f.w(1), dg(y), 'e', { bold: true })], `となりの角は ${dt(y)}`)),
      });
      return b.done({ answer: M(`∠x=${dg(y)}`), check: all, doneGoal: '∠x の大きさが分かった' });
    }
    /* 3つとも */
    const [, pa, qb, sc] = s0.angs!;
    const solved = (id: string, i: number, v: Rat, pen: Pen): AngSpec => an(id, f.w(i), dg(v), pen, { bold: true });
    b.start(say('$#e{∠a}$、$#e{∠b}$、$#e{∠c}$ を、順に求める'), { label: '問題の図', goal: '残りの3つの角を求める', desc: `分かっているのは ${M(V)} だけ。どの角から求められるかな`, ...bd.show(s0) });
    b.group({
      label: '∠a を求める',
      goal: 'となりの角と、一直線になることを使う',
      desc: `${M('#e{∠a}')} と ${M(V)} の角で **一直線**。$180°$ からひく`,
      quiz: choose('$∠a$ を求める式は？', M(`180°-${dg(p.a)}`), [
        [M(`90°-${dg(p.a)}`), '一直線の角は $180°$。$90°$ は、直角のときだよ'],
        [M(`360°-${dg(p.a)}`), '$360°$ は1まわり。$∠a$ と $' + dg(p.a) + '$ の角だけなら、半分の一直線だよ'],
      ]),
    });
    b.step(eq('#e{∠a}', `180°-${V}`), { label: '一直線を使う', desc: `${M('#e{∠a}')} と ${M(V)} の角は、1本の直線の上にならんでいる`, ...bd.show({ ...fig([flat('z', f.O, f.w(0).a0), A, pa, dim(qb), dim(sc)], '∠a と青い角で一直線'), lines: [{ ...f.lines[0], hot: true }, f.lines[1]] }), why: whyLine() });
    b.step(eq('#e{∠a}', dg(y)), { label: '計算する', desc: `$180°$ から ${M(V)} をひいて、${M(dg(y))}`, ...bd.show(fig([A, solved('p', 1, y, 'e'), qb, sc], `∠a は ${dt(y)}`)) });
    b.add(eq('#e{∠b}', V), {
      label: '∠b を求める',
      goal: '向かいあう角（対頂角）をさがす',
      desc: `${M('#e{∠b}')} は、${M(V)} の角の **対頂角**。半回転させると重なるから、等しい`,
      ...bd.move(fig([A, solved('p', 1, y, 'e'), an('a2', f.w(2), dg(p.a), 'a', { bold: true }), sc], `∠b は ${dt(p.a)}`), [{ id: 'a2', from: 'a', via: 'turn', spin: 180 }]),
      quiz: quiz('$∠b$ の**対頂角**は、どれ？', `$${dg(p.a)}$ の角`, [
        ['$∠a$', '$∠a$ は、$∠b$ の**となり**の角。たすと $180°$ になる角だよ'],
        ['$∠c$', '$∠c$ も、$∠b$ の**となり**の角。点の反対がわを見てみよう'],
      ]),
      why: whyOpp(p.a, 'b'),
    });
    b.add(eq('#e{∠c}', dg(y)), {
      label: '∠c を求める',
      goal: 'もう1組の対頂角を使う',
      desc: `${M('#e{∠c}')} は、$∠a$ の **対頂角**。だから、$∠a$ と同じ ${M(dg(y))}`,
      ...bd.move(fig([A, solved('p', 1, y, 'e'), an('a2', f.w(2), dg(p.a), 'a', { bold: true }), solved('p2', 3, y, 'e')], `∠c は ${dt(y)}`), [{ id: 'p2', from: 'p', via: 'turn', spin: 180 }]),
      quiz: choose('$∠c$ の大きさは？', M(dg(y)), [
        [M(dg(p.a)), '$∠c$ の向かいにあるのは、どの角かな'],
        [M('180°'), '$180°$ は一直線。$∠c$ は、その一部だよ'],
      ]),
    });
    return b.done({ answer: `$∠a=${dg(y)}$、$∠b=${dg(p.a)}$、$∠c=${dg(y)}$`, check: all, doneGoal: '3つの角が、ぜんぶ分かった' });
  },
  make(t) {
    /* 90° は出さない：4つの角がぜんぶ同じ大きさになって、対頂角と、となりの角のちがいが見えないため */
    return until(() => {
      const a = niceAng(t, 25, 155);
      return a !== 90 && vals('cross2', [a], [t.pick(['opp', 'adj', 'all', 'all'])]);
    });
  },
};

/* ======== 3本の直線 ======== */

interface C3 {
  a: Rat;
  b: Rat;
  k: 'f1' | 'f2' | 'f3';
  x: Rat;
}
/** 右から反時計まわりの、3つの角 */
const c3as = (p: C3): Rat[] => (p.k === 'f3' ? [p.b, p.x, rest(p.a)] : [p.a, p.b, p.x]);
function c3fig(p: C3, blank = false): FigSpec {
  const f = crossFig(c3as(p).map(num), 204, 10);
  const [v1, v2] = blank ? MARK : [dg(p.a), dg(p.b)];
  const alt = '3本の直線が1点で交わる図。';
  if (p.k === 'f3')
    return {
      h: f.h,
      lines: f.lines,
      angs: [an('a', f.w(0, 2), v1, 'a', { span: true, r: 62, fill: 0.12 }), an('b', f.w(3), v2, 'c'), an('x', f.w(1), 'x', 'e')],
      alt: `${alt}右がわの大きい角が ${dt(p.a)}、その中の上がわが x。下がわの対頂角が ${dt(p.b)}`,
    };
  return {
    h: f.h,
    lines: f.lines,
    angs: [an('a', f.w(0), v1, 'a'), an('b', f.w(p.k === 'f1' ? 1 : 4), v2, 'c'), an('x', f.w(2), 'x', 'e')],
    alt: alt + (p.k === 'f1' ? `となりあう角が ${dt(p.a)}、${dt(p.b)}、x` : `右の角が ${dt(p.a)}、左の角が x、下の角が ${dt(p.b)}`),
  };
}
export const cross3: Sub<C3> = {
  kind: {
    k: 'cross3',
    name: '3本の直線',
    group: '交わる直線',
    sub: '1点で交わる3本の直線の角',
    form: '3本の直線が、1点で交わっている。\n図は {a}\n①の角 {0}°、②の角 {1}°\nのとき、$∠x$ の大きさは？',
    f: [angField('①の角'), angField('②の角')],
    o: [
      {
        name: '図',
        items: [
          { v: 'f1', t: 'あ' },
          { v: 'f2', t: 'い' },
          { v: 'f3', t: 'う' },
        ],
      },
    ],
    ex: [vals('cross3', [45, 65], ['f1']), vals('cross3', [60, 50], ['f2']), vals('cross3', [110, 40], ['f3'])],
    note: '図の あ・い・う をえらんで、①②の角を入れる',
  },
  read(v) {
    const a = rAng(v, 0, '①の角', 10, 165),
      b = rAng(v, 1, '②の角', 10, 160),
      k = rOpt(v, 0, ['f1', 'f2', 'f3']);
    if (k === 'f3') {
      const x = qsub(a, b);
      if (num(x) < 8) throw new UserError('図「う」では、①の角の中に、②と同じ角が入ります。①を、②より 8° 以上大きくしてください');
      return { a, b, k, x };
    }
    const x = rest(a, b);
    if (num(x) < 8) throw new UserError('①と②と x で、一直線（180°）になります。①と②の和を、172° 以下にしてください');
    return { a, b, k, x };
  },
  fig: (p, blank) => angleScene(c3fig(p, blank)),
  text: (p) => `3本の直線が交わる角：${dt(p.a)}、${dt(p.b)} と x`,
  ask: () => ({ text: '3本の直線が、1点で交わっている。\n$∠x$ の大きさを求めよう。' }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      bd = new Board(),
      s0 = c3fig(p),
      f = crossFig(c3as(p).map(num), 204, 10),
      [A, B, xx] = s0.angs!,
      V = col('a', dg(p.a)),
      W = col('c', dg(p.b));
    const fig = (angs: AngSpec[], alt: string, h?: number): FigSpec => ({ h: f.h, lines: f.lines.map((l, i) => (i === h ? { ...l, hot: true } : l)), angs, alt });
    const done = an('x', xx.w, dg(p.x), 'e', { bold: true });
    b.start(eq(X, '"？"'), {
      label: '問題の図',
      goal: '∠x の大きさを求める',
      desc: p.k === 'f1' ? `交わる点のまわりに、角が6つできている。${M(V)}・${M(W)}・${M(X)} の位置を見よう` : `${M(W)} の角は、${M(X)} からはなれた所にある。まず、近くにうつせないか考えよう`,
      ...bd.show(s0),
    });
    let b2 = B;
    if (p.k !== 'f1') {
      const slot = p.k === 'f2' ? 1 : 0;
      b2 = an('b2', f.w(slot), dg(p.b), 'c');
      b.add(say(`${M(W)} の角を、**対頂角** にうつす`), {
        label: '対頂角にうつす',
        goal: '分かっている角を、∠x のとなりに集める',
        desc: `向かいあう角（対頂角）は等しい。${M(W)} の角を半回転させると、${M(X)} の**すぐとなり**に来る`,
        ...bd.move(fig([A, dim(B, 0.35), b2, xx], `${dt(p.b)} の角を対頂角の位置にうつした図`), [{ id: 'b2', from: 'b', via: 'turn', spin: -180 }]),
        quiz: quiz(`$${dg(p.b)}$ の角と、いつも等しい角はどれ？`, '点の反対がわで、向かいあう角', [
          ['すぐとなりの角', 'となりの角とは、大きさがちがうことが多い。直線を2本とも、反対がわへのばしてみよう'],
          ['$∠x$', '$∠x$ は、$' + dg(p.b) + '$ の角と向かいあっていないよ'],
        ]),
        why: whyOpp(p.b, '○'),
      });
    }
    if (p.k === 'f3') {
      b.add(eq(`${X}+${W}`, V), {
        label: '角の重なりを見る',
        goal: '大きい角の中が、どう分かれているかを見る',
        desc: `${M(V)} の角の中に、${M(W)} と ${M(X)} がぴったり入っている`,
        ...bd.show(fig([hot(A), b2, xx], '大きい角が、緑の角と x に分かれている')),
        quiz: quiz(
          '$∠x$ と、分かっている角の関係は？',
          `$∠x$ と $${dg(p.b)}$ をたすと、$${dg(p.a)}$`,
          wrongs(
            [`$∠x$ と $${dg(p.b)}$ をたすと、$180°$`, '$∠x$ と緑の角だけでは、一直線にならないよ。青い角の大きさを見よう'],
            [`$∠x$ は $${dg(p.b)}$ と等しい`, '緑の角と $∠x$ は、向かいあっていないよ', num(p.b) === num(p.x)],
            [`$∠x$ と $${dg(p.a)}$ をたすと、$${dg(p.b)}$`, '全体は、青い角。$∠x$ は、青い角の**中**にある一部分だよ'],
          ),
        ),
        why: why('角をひき算していいのは、なぜ？', '大きい角を1本の線で2つに分けると、**2つの角の和が、もとの大きい角**になる。', [
          { lines: [eq(V, `${W}+${X}`), eq(X, `${V}-${W}`)], note: `全体 ${M(V)} から、分かっている ${M(W)} をとりのぞいた残りが ${M(X)}` },
        ]),
      });
      b.add(eq(X, dg(p.x)), {
        label: 'ひいて求める',
        goal: '式を計算して、∠x の大きさを決める',
        desc: `${M(`${X}=${V}-${W}=${dg(p.x)}`)}`,
        ...bd.show(fig([A, b2, done], `x は ${dt(p.x)}`)),
        quiz: choose('$∠x$ の大きさは？', M(dg(p.x)), [
          [M(dg(sumQ(p.a, p.b))), '青い角の中に、緑の角と $∠x$ が入っている。たすと、青い角より大きくなってしまうよ'],
          [M(dg(rest(p.a))), 'それは、青い角のとなりの角の大きさだよ'],
        ]),
      });
      return b.done({ answer: M(`∠x=${dg(p.x)}`), check: `${M(`${dg(p.b)}+${dg(p.x)}=${dg(p.a)}`)} で、大きい角とぴったり合う`, doneGoal: '∠x の大きさが分かった' });
    }
    b.add(eq(`${V}+${W}+${X}`, '180°'), {
      label: '一直線を見つける',
      goal: '3つの角の関係を見つける',
      desc: `${M(V)}・${M(W)}・${M(X)} がならんで、**一直線**（$180°$） になっている`,
      ...bd.show(fig([flat('z', f.O, A.w.a0), A, b2, xx], '3つの角がならんで一直線', 0)),
      quiz: quiz(
        '3つの角の関係は？',
        'たすと $180°$（一直線）',
        wrongs(
          ['たすと $360°$（1まわり）', '1まわりは、点のまわりの6つの角ぜんぶ。ここは、ならんだ3つだけだよ'],
          ['3つとも等しい', '等しいのは、向かいあう角どうし。ならんだ3つの形を見よう', num(p.a) === num(p.b) && num(p.b) === num(p.x)],
        ),
      ),
      why: whyLine(),
    });
    minus(b, {
      lhs: X,
      parts: [
        { s: V, q: p.a },
        { s: W, q: p.b },
      ],
      goal: '式を計算して、∠x の大きさを決める',
      desc: '一直線の $180°$ から、分かっている2つの角の和をひく',
      ng: [
        [M(dg(rest(p.a))), `$${dg(p.b)}$ の角も、ひくのをわすれずに`],
        [M(dg(sumQ(p.a, p.b))), 'それは、分かっている2つの角の和。$180°$ からの残りを考えよう'],
        [M(dg(qsub(Q(360), qadd(p.a, p.b)))), '一直線は $180°$。1まわりの $360°$ ではないよ'],
      ],
      end: bd.show(fig([A, b2, done], `x は ${dt(p.x)}`)),
    });
    return b.done({ answer: M(`∠x=${dg(p.x)}`), check: `${M(`${dg(p.a)}+${dg(p.b)}+${dg(p.x)}=180°`)} で、一直線になる`, doneGoal: '∠x の大きさが分かった' });
  },
  make(t) {
    return until(() => {
      const k = t.pick(['f1', 'f2', 'f2', 'f3'] as const),
        a = niceAng(t, k === 'f3' ? 70 : 25, k === 'f3' ? 150 : 100),
        b = niceAng(t, 25, 90),
        x = k === 'f3' ? a - b : 180 - a - b;
      return x >= 25 && x <= 110 && x !== a && x !== b && a !== b && a !== 90 && vals('cross3', [a, b], [k]);
    });
  },
};

/* ======== 同位角・錯角の位置 ======== */

type Rel = 'cor' | 'alt' | 'opp';
interface Pos {
  i: number;
  r: Rel;
  par: boolean;
}
const REL: Record<Rel, string> = { cor: '同位角', alt: '錯角', opp: '対頂角' };
const PLACE = ['左上', '左下', '右下', '右上'] as const;
const partner = (i: number, r: Rel): number => (r === 'cor' ? (i + 4) % 8 : r === 'opp' ? (i & 4) | ((i + 2) & 3) : (((i & 4) ^ 4) | ((i + 2) & 3)) >>> 0);
/** 2本の直線の内がわにある角か（b・c・e・h） */
const inside = (k: number): boolean => [1, 2, 4, 7].includes(k);
const letters = (f: Para, but: readonly number[] = [], o: (i: number) => number = () => 1): AngSpec[] =>
  LET.map((c, i) => an(`t${i}`, f.w(i), c, 'k', { bare: true, size: 16, ...(o(i) < 1 ? { o: o(i) } : {}) })).filter((_, i) => !but.includes(i));
const posPara = (p: Pos): Para => paraFig(62, { tilt: p.par ? 0 : 13, h: 206 });
export const pos: Sub<Pos> = {
  kind: {
    k: 'pos',
    name: '角の位置の名前',
    group: '平行線',
    sub: '同位角・錯角・対頂角をさがす',
    form: '図で、$∠$ {a} の\n{b} はどれ？\n2本の直線 $ℓ$、$m$ は {c}',
    f: [],
    o: [
      { name: 'もとの角', items: LET.map((c) => ({ v: c, t: c })) },
      {
        name: '位置の名前',
        items: [
          { v: 'cor', t: '同位角' },
          { v: 'alt', t: '錯角' },
          { v: 'opp', t: '対頂角' },
        ],
      },
      {
        name: '2本の直線',
        items: [
          { v: 'par', t: '平行' },
          { v: 'non', t: '平行でない' },
        ],
      },
    ],
    ex: [vals('pos', [], ['a', 'cor', 'par']), vals('pos', [], ['c', 'alt', 'par']), vals('pos', [], ['d', 'cor', 'non'])],
    note: '角と、位置の名前をえらぶ',
  },
  read(v) {
    const i = LET.indexOf(rOpt(v, 0, LET)),
      r = rOpt(v, 1, ['cor', 'alt', 'opp']),
      par = rOpt(v, 2, ['par', 'non']) === 'par';
    if (r === 'alt' && !inside(i)) throw new UserError(`∠${LET[i]} は、2本の直線の外がわの角です。錯角は、内がわの b・c・e・h でえらんでください`);
    return { i, r, par };
  },
  fig(p) {
    const f = posPara(p);
    return angleScene({ h: f.h, lines: f.lines, angs: [...letters(f), { id: 'a', w: f.w(p.i), pen: 'a' }], alt: `直線 ℓ、m に直線 n が交わる図。8つの角に a から h の名前。∠${LET[p.i]} に色がついている` });
  },
  text: (p) => `∠${LET[p.i]} の${REL[p.r]}をさがす（${p.par ? '平行' : '平行でない'}）`,
  ask: (p) => ({ text: `直線 $ℓ$、$m$ に、直線 $n$ が交わっている。${p.par ? '$ℓ$ と $m$ は平行。' : '$ℓ$ と $m$ は平行でない。'}\n$∠${LET[p.i]}$ の **${REL[p.r]}** はどれ？ その2つの角は等しい？` }),
  start: (p) => `∠${LET[p.i]} の${REL[p.r]}を見つける`,
  solve(p) {
    const f = posPara(p),
      j = partner(p.i, p.r),
      me = LET[p.i],
      it = LET[j],
      b = steps(),
      bd = new Board(),
      up = p.i < 4;
    const here = up ? 'ℓ' : 'm',
      there = up ? 'm' : 'ℓ';
    const A: AngSpec = { id: 'a', w: f.w(p.i), pen: 'a' };
    const base = (angs: AngSpec[], alt: string, extra: LineSpec[] = []): FigSpec => ({ h: f.h, lines: [...f.lines, ...extra], angs, alt });
    b.start(say(`$#a{∠${me}}$ の **${REL[p.r]}** をさがす`), {
      label: '問題の図',
      goal: `∠${me} の${REL[p.r]}を見つける`,
      desc: '2本の直線に1本の直線が交わると、角が8つできる。角の組には、位置の名前がついている',
      ...bd.show(base([...letters(f), A], this.fig(p).alt)),
    });
    const at = (i: number): string => PLACE[i % 4];
    if (p.r !== 'opp') {
      const same = (k: number): boolean => (k < 4) === up;
      b.add(say(`$${there}$ と $n$ の交点を見る`), {
        label: 'どの交点かを見る',
        goal: `${REL[p.r]}が、どちらの交点にあるかを考える`,
        desc: `$#a{∠${me}}$ は、$${here}$ と $n$ の交点にある。${REL[p.r]}は、**もう1つの交点**（$${there}$ と $n$）にある`,
        ...bd.show({ ...base([...letters(f, [], (k) => (same(k) && k !== p.i ? 0.25 : 1)), A], `${there} と n の交点の4つの角に注目した図`), els: [circ('ring', up ? f.Q : f.P, 47, { pen: 'b', dash: true })] }),
        quiz: quiz(`$∠${me}$ の${REL[p.r]}は、どの交点にある？`, `$${there}$ と $n$ の交点`, [[`$${here}$ と $n$ の交点（$∠${me}$ と同じ）`, '同じ交点で向かいあうのは、対頂角。同位角と錯角は、**もう1つの交点**にあるよ']]),
        why: why('同位角・錯角って、何の名前？', '2本の直線に1本の直線が交わったときの、**位置**の名前。角の**大きさ**の名前ではない。', [
          {
            play: frames(
              base([...letters(f), hot({ id: 'p1', w: f.w(0), pen: 'a' }), hot({ id: 'p2', w: f.w(4), pen: 'a' })], '同位角 a と e'),
              base([...letters(f), hot({ id: 'p1', w: f.w(3), pen: 'a' }), hot({ id: 'p2', w: f.w(7), pen: 'a' })], '同位角 d と h'),
              base([...letters(f), hot({ id: 'p1', w: f.w(1), pen: 'd' }), hot({ id: 'p2', w: f.w(7), pen: 'd' })], '錯角 b と h'),
              base([...letters(f), hot({ id: 'p1', w: f.w(2), pen: 'd' }), hot({ id: 'p2', w: f.w(4), pen: 'd' })], '錯角 c と e'),
            ),
            note: '#a{青}は同位角の組、#d{紫}は錯角の組。同位角は4組、錯角は2組ある',
          },
        ]),
      });
    }
    const others = (list: readonly number[], text: (k: number) => string): [string, string][] => list.filter((k) => k !== j && k !== p.i).map((k) => [`$∠${LET[k]}$`, text(k)]);
    const altOf = partner(p.i, 'alt');
    const T: AngSpec = an('t', f.w(j), '', 'e');
    const mv = p.r === 'cor' ? ({ via: 'slide' } as const) : p.r === 'opp' ? ({ via: 'turn', spin: 180 } as const) : ({ via: 'slide-turn', spin: 180 } as const);
    const goalW: Wedge = p.r === 'cor' ? slideW(A.w, f.w(j).o) : p.r === 'opp' ? turnW(A.w, 180) : turnW(slideW(A.w, f.w(j).o), 180);
    const copy: AngSpec = { id: 'a2', w: goalW, pen: 'a', r: 34, fill: 0.2 };
    const target: AngSpec = { ...T, r: 26 };
    const placed = base([...letters(f), A, target, copy], `∠${me} を、∠${it} の位置にうつした図`);
    if (p.r === 'cor')
      b.add(say(`$#a{∠${me}}$ の同位角は $#e{∠${it}}$`), {
        label: '同じ位置をえらぶ',
        goal: '交点から見て、同じ位置にある角をえらぶ',
        desc: `$#a{∠${me}}$ は、交点の **${at(p.i)}** にある。$${there}$ との交点でも ${at(p.i)} にあるのは、$#e{∠${it}}$`,
        ...bd.move(placed, [{ id: 'a2', from: 'a', ...mv }]),
        quiz: [
          {
            q: `$∠${me}$ の同位角は、どれ？`,
            ok: `$∠${it}$`,
            ng: others([altOf, (p.i & 4) | ((p.i + 2) & 3), (j & 4) | ((j + 1) & 3)], (k) =>
              k === altOf && inside(p.i) ? '内がわで、$n$ の反対がわにあるのは **錯角** だよ' : (k < 4) === up ? '同じ交点にある角だよ。もう1つの交点で、同じ位置をさがそう' : `$∠${me}$ は、交点の${at(p.i)}。同じ${at(p.i)}にある角をさがそう`,
            ).map(([a, w]) => ({ a, why: w })),
          },
        ],
        why: whyFindCor(f, p.i),
      });
    else if (p.r === 'alt') {
      const leftSide = p.i === 1 || p.i === 4;
      b.add(say(`$#a{∠${me}}$ の錯角は $#e{∠${it}}$`), {
        label: '内がわの反対をえらぶ',
        goal: '2直線の内がわで、n の反対がわをさがす',
        desc: `$#a{∠${me}}$ は、$ℓ$ と $m$ の**内がわ**で、$n$ の${leftSide ? '左' : '右'}。内がわで、$n$ の**反対がわ（${leftSide ? '右' : '左'}）**にあるのは $#e{∠${it}}$`,
        ...bd.move(placed, [{ id: 'a2', from: 'a', ...mv }]),
        quiz: [
          {
            q: `$∠${me}$ の錯角は、どれ？`,
            ok: `$∠${it}$`,
            ng: others([(j & 4) | (3 - (j & 3)), partner(p.i, 'cor'), (j & 4) | (3 - (p.i & 3))], (k) =>
              k === partner(p.i, 'cor') ? '同じ位置にあるのは **同位角**。錯角は、$n$ をはさんで反対がわだよ' : inside(k) ? `内がわだけれど、$n$ の同じ側にある。**反対がわ**をさがそう` : '$ℓ$ と $m$ の**外がわ**にある角だよ。内がわをさがそう',
            ).map(([a, w]) => ({ a, why: w })),
          },
        ],
        why: whyFindAlt(f, p.i),
      });
    } else
      b.add(say(`$#a{∠${me}}$ の対頂角は $#e{∠${it}}$`), {
        label: '向かいの角をえらぶ',
        goal: '同じ交点で、向かいあう角をさがす',
        desc: `対頂角は、**同じ交点**で向かいあう角。${at(p.i)} の反対は ${at(j)} だから、$#e{∠${it}}$`,
        ...bd.move(placed, [{ id: 'a2', from: 'a', ...mv }]),
        quiz: [
          {
            q: `$∠${me}$ の対頂角は、どれ？`,
            ok: `$∠${it}$`,
            ng: others([partner(p.i, 'cor'), (p.i & 4) | ((p.i + 1) & 3), altOf], (k) => ((k < 4) === up ? '線を1本いっしょに使う、となりの角だよ。向かいあう角をさがそう' : '対頂角は、**同じ交点**にある。もう1つの交点の角ではないよ')).map(([a, w]) => ({ a, why: w })),
          },
        ],
        why: whyOpp(Q(62), it),
      });
    const same = p.par || p.r === 'opp';
    b.add(eq(`#a{∠${me}}`, `#e{∠${it}}`, same ? '=' : '≠'), {
      label: '大きさをくらべる',
      goal: 'その2つの角が、等しいかどうかを考える',
      desc: p.r === 'opp' ? '対頂角は、$ℓ$ と $m$ が平行かどうかに関係なく、**いつも等しい**' : same ? `$ℓ//m$ だから、${REL[p.r]}は**等しい**。うつした青い角が、ぴったり重なっている` : `$ℓ$ と $m$ は平行でないから、うつしても**重ならない**。${REL[p.r]}でも、大きさはちがう`,
      ...bd.show(base([...letters(f), hot(A), hot(target), copy], same ? '2つの角は等しい' : '2つの角は大きさがちがう')),
      quiz: quiz(`$∠${me}$ と $∠${it}$ は、等しい？`, same ? '等しい' : '等しいとはいえない', [
        same
          ? ['等しいとはいえない', p.r === 'opp' ? '対頂角は、どちらも $180°$ から同じ角をひいた大きさ。平行かどうかは関係ないよ' : '$ℓ$ と $m$ は平行。平行なら、うつした角はぴったり重なるよ']
          : ['等しい', `「${REL[p.r]}」は、位置の名前。等しくなるのは、2本の直線が**平行なとき**だけだよ`],
      ]),
      why: p.r === 'opp' ? why('平行でなくても、等しいの？', '対頂角は、**1つの交点**だけで決まる。もう1本の直線の向きは、関係ない。', [{ lines: [eq(`#a{∠${me}}`, '180°-#b{∠y}'), eq(`#e{∠${it}}`, '180°-#b{∠y}')], note: '間の角を $∠y$ とすると、どちらも $180°$ から $∠y$ をひいた大きさ' }], '同位角と錯角は、平行なときだけ等しい。') : whyTilt(p),
    });
    return b.done({
      answer: `$∠${me}$ の${REL[p.r]}は $∠${it}$。${p.r === 'opp' ? '対頂角は、いつも等しい' : same ? '$ℓ//m$ だから、大きさも等しい' : '平行でないから、大きさは等しくない'}`,
      check: p.r === 'opp' ? `$∠${me}$ のとなりの角と、$∠${it}$ のとなりの角が同じ角になっていれば、正しい組` : `$∠${me}$ と $∠${it}$ の両方に、$n$ が辺として入っている。交点は1つずつちがう`,
      doneGoal: `∠${me} の${REL[p.r]}が見つかった`,
    });
  },
  make(t) {
    const r = t.pick(['cor', 'alt', 'alt', 'cor', 'opp'] as const);
    return vals('pos', [], [r === 'alt' ? t.pick(['b', 'c', 'e', 'h']) : t.pick(LET), r, t.pick(['par', 'non'])]);
  },
};
/** 2つの角 i・j をつくっている線を、紫でなぞる。錯角なら Z の形、同位角なら F の形、同じ側の内側の角ならコの字の形になる */
function traced(f: Para, i: number, j: number, most: readonly [number, number] = [92, 92]): LineSpec[] {
  const up = Math.min(i, j),
    low = Math.max(i, j);
  const [ma, mb] = [f.lines[1].a, f.lines[1].b];
  /* 左がわの角（左上・左下）は、直線の左の部分が辺になる */
  const side = (k: number): number => (k % 4 < 2 ? -1 : 1) * Math.min(92, most[k < 4 ? 0 : 1]);
  const line = (id: string, a: P2, b: P2): LineSpec => ({ id, a, b, pen: 'd', w: 4, o: 0.75 });
  /* 2直線の外がわの角なら、n の先の部分も辺になる */
  const top = up % 4 === 0 || up % 4 === 3 ? polar(f.P, 36, f.th) : f.P,
    end = low % 4 === 1 || low % 4 === 2 ? polar(f.Q, -36, f.th) : f.Q;
  return [line('z1', polar(f.P, side(up), 0), f.P), line('z2', top, end), line('z3', f.Q, polar(f.Q, side(low), dirOf(ma, mb)))];
}
/** 同位角の見つけ方：角 i を、もう1つの交点までずらす */
function whyFindCor(f: Para, i: number): Why {
  const w = f.w(i),
    to = f.w(partner(i, 'cor')).o;
  const at = (o: P2, alt: string): FigSpec => ({ h: f.h, lines: f.lines, angs: [...letters(f), { id: 'a', w: slideW(w, o), pen: 'a' }], alt });
  return why('同位角は、どうやって見つける？', '角を $n$ に**そってずらして**、もう1つの交点まで運ぶ。そこにある角が同位角。', [
    { play: frames(at(w.o, '出発する角'), at([(w.o[0] + to[0]) / 2, (w.o[1] + to[1]) / 2], 'n にそってずらしている'), at(to, '着いた角')), note: '向きを変えずに、すべらせる' },
    { text: '「左上と左上」「右下と右下」のように、**同じ言葉で言える位置**が同位角。' },
  ]);
}
/** 錯角の見つけ方：Z の形 */
function whyFindAlt(f: Para, i: number): Why {
  const base = { h: f.h, alt: '8つの角' };
  const pair = [an('u1', f.w(i), '', 'a'), an('u2', f.w(partner(i, 'alt')), '', 'e')];
  return why(
    '錯角は、どうやって見つける？',
    '2直線の**内がわ**で、$n$ をはさんで**ななめ向かい**にある2つの角。**Z の形**の、2つのかどになる。',
    [{ play: frames({ ...base, lines: f.lines, angs: letters(f) }, { ...base, lines: [...f.lines, ...traced(f, i, partner(i, 'alt'))], angs: [...letters(f), ...pair], alt: 'Z の形の2つのかどが錯角' }), note: '紫の線が Z（または、うら返した Z）の形。へこんだ2つのかどが錯角' }],
    '同じ側にある2つの内がわの角（$∠b$ と $∠e$、$∠c$ と $∠h$）は、錯角ではない。',
  );
}
/** 平行なときと、平行でないときを、ならべて見せる */
function whyTilt(p: Pos): Why {
  const two = (tilt: number): Scene[] => {
    const f = paraFig(62, { tilt, h: 158, par: tilt === 0 }),
      j = p.r === 'cor' ? 7 : 7,
      i = p.r === 'cor' ? 3 : 1;
    const w = p.r === 'cor' ? slideW(f.w(i), f.Q) : turnW(slideW(f.w(i), f.Q), 180);
    const mid = slideW(f.w(i), f.Q);
    const base = { h: f.h, lines: f.lines, alt: tilt ? '平行でない2直線。うつした角が重ならない' : '平行な2直線。うつした角が重なる' };
    const e = an('x', f.w(j), '', 'e', { r: 26 }),
      a = (x: Wedge): AngSpec => ({ id: 'a', w: x, pen: 'a', r: 34 });
    return frames({ ...base, angs: [e, a(f.w(i))] }, ...(p.r === 'alt' ? [{ ...base, angs: [e, a(mid)] }] : []), { ...base, angs: [e, a(w)] });
  };
  return why(`${REL[p.r]}なのに、等しくないことがある？`, `${REL[p.r]}が等しいのは、2本の直線が**平行なとき**だけ。`, [
    { play: two(0), note: '平行なとき：うつした青い角が、赤い角にぴったり重なる' },
    { play: two(15), note: '平行でないとき：線の向きがちがうので、ずれる' },
  ]);
}

/* ======== 平行線と1本の直線 ======== */

interface Pa {
  a: Rat;
  i: number;
  j: number;
}
/** ℓ から n までの角（図の n のかたむき） */
const thOf = (a: Rat, i: number): number => (i % 2 ? num(a) : 180 - num(a));
export const para: Sub<Pa> = {
  kind: {
    k: 'para',
    name: '平行線と角',
    group: '平行線',
    sub: '1つの角から、ほかの角を求める',
    form: '$ℓ//m$ のとき、$∠$ {a} $=$ {0}°\n$∠$ {b} の大きさは？',
    f: [angField('分かっている角')],
    o: [
      { name: '分かっている角', items: LET.map((c) => ({ v: c, t: c })) },
      { name: '求める角', items: [...LET].reverse().map((c) => ({ v: c, t: c })) },
    ],
    ex: [vals('para', [65], ['b', 'h']), vals('para', [110], ['c', 'g']), vals('para', [70], ['b', 'e']), vals('para', [125], ['a', 'g'])],
    note: '図の $a$〜$h$ から、角をえらぶ',
  },
  read(v) {
    const a = rAng(v, 0, '分かっている角', 15, 165),
      i = LET.indexOf(rOpt(v, 0, LET)),
      j = LET.indexOf(rOpt(v, 1, LET));
    if (i === j) throw new UserError('分かっている角と、求める角が同じです。ちがう角をえらんでください');
    return { a, i, j };
  },
  fig(p, blank) {
    const f = paraFig(thOf(p.a, p.i));
    return angleScene({
      h: f.h,
      lines: f.lines,
      angs: [...letters(f, blank ? [] : [p.i, p.j]), an('a', f.w(p.i), blank ? '' : dg(p.a), 'a'), an('x', f.w(p.j), blank ? '' : LET[p.j], 'e')],
      alt: `平行な2直線 ℓ・m に直線 n が交わる図。∠${LET[p.i]} が ${dt(p.a)}、求めるのは ∠${LET[p.j]}`,
    });
  },
  text: (p) => `平行線と角：∠${LET[p.i]}＝${dt(p.a)} のときの ∠${LET[p.j]}`,
  ask: (p) => ({ text: `$ℓ//m$ で、$∠${LET[p.i]}=${dg(p.a)}$ のとき、$∠${LET[p.j]}$ の大きさを求めよう。その理由も考えよう。` }),
  start: (p) => `∠${LET[p.j]} の大きさと、その理由を見つける`,
  solve(p) {
    const f = paraFig(thOf(p.a, p.i)),
      { i, j } = p,
      me = LET[i],
      it = LET[j],
      th = f.th;
    const b = steps(),
      bd = new Board();
    const V = col('a', dg(p.a)),
      XX = `#e{∠${it}}`,
      y = rest(p.a),
      same = (i & 4) === (j & 4),
      eqv = (i - j) % 2 === 0;
    const A = an('a', f.w(i), dg(p.a), 'a'),
      x0 = an('x', f.w(j), it, 'e');
    const base = (angs: AngSpec[], but: number[], alt: string, lines = f.lines): FigSpec => ({ h: f.h, lines, angs: [...letters(f, but, () => 0.55), ...angs], alt });
    b.start(eq(XX, '"？"'), {
      label: '問題の図',
      goal: `∠${it} の大きさと、その理由を見つける`,
      desc: `分かっているのは ${M(`#a{∠${me}}=${V}`)}。$ℓ//m$ だから、角を $n$ にそって動かせる`,
      ...bd.show(base([A, x0], [i, j], `平行な2直線と1本の直線。∠${me} が ${dt(p.a)}`)),
    });
    const reasons: string[] = [];
    const at = (k: number): string => PLACE[k % 4];
    /* 1回で求められる位置（同位角・錯角・対頂角）の名前。どれでもなければ null */
    const rel: Rel | null = !same && partner(i, 'cor') === j ? 'cor' : !same && partner(i, 'alt') === j && inside(i) ? 'alt' : same && eqv ? 'opp' : null;
    if (rel) {
      const nm = REL[rel];
      reasons.push(rel === 'opp' ? '対頂角は等しい' : `平行線の${nm}は等しい`);
      /* まず、位置の名前を見る。それから、等しいことを使って大きさを決める */
      b.add(say(`${M(XX)} は、${M(`#a{∠${me}}`)} の **${nm}**`), {
        label: '位置を見る',
        goal: `∠${it} が、どんな位置の角かを見分ける`,
        desc:
          rel === 'cor'
            ? `どちらも、交点の**${at(i)}**にある。**同じ位置**だから、同位角`
            : rel === 'alt'
              ? '$ℓ$ と $m$ の**内がわ**で、$n$ をはさんで**反対がわ**にある。だから、錯角'
              : '同じ交点で、**向かいあう**2つの角。だから、対頂角',
        ...bd.show(base([hot(A), hot(x0)], [i, j], `∠${me} と、${nm}の位置にある ∠${it}`, rel === 'opp' ? f.lines : [...f.lines, ...traced(f, i, j)])),
        quiz: quiz(
          `$∠${it}$ は、$∠${me}$ の、どんな位置にある？`,
          `${nm}の位置`,
          rel === 'opp'
            ? [
                ['となりあう位置', '2つの角は、交点だけでくっついている。線を1本いっしょに使っているのが、となりの角だよ'],
                ['同位角の位置', '同位角は、ちがう交点にある2つの角。ここは、同じ交点だよ'],
              ]
            : [
                rel === 'cor' ? ['錯角の位置', '錯角は、$n$ をはさんで**反対がわ**にある2つの角。この2つは、$n$ の同じ側にあるよ'] : ['同位角の位置', `同位角は、交点から見て**同じ位置**にある2つの角。${at(i)}と${at(j)}は、同じかな`],
                ['対頂角の位置', '対頂角は、**同じ交点**で向かいあう2つの角。この2つは、ちがう交点にあるよ'],
              ],
        ),
        why: rel === 'cor' ? whyFindCor(f, i) : rel === 'alt' ? whyFindAlt(f, i) : whyFindOpp({ a: p.a, ask: 'opp' }, it),
      });
      const goal: Wedge = rel === 'cor' ? slideW(A.w, f.w(j).o) : rel === 'alt' ? turnW(slideW(A.w, f.w(j).o), 180) : turnW(A.w, 180);
      b.add(eq(XX, V), {
        label: `${nm}は等しい`,
        goal: '等しい角から、大きさを決める',
        desc:
          rel === 'cor'
            ? `$ℓ//m$ だから、**同位角は等しい**。$n$ にそってすべらせると、${M(XX)} にぴったり重なる`
            : rel === 'alt'
              ? `$ℓ//m$ だから、**錯角は等しい**。すべらせてから半回転すると、${M(XX)} にぴったり重なる`
              : `**対頂角は等しい**。交点で半回転させると、${M(XX)} にぴったり重なる`,
        ...bd.move(base([A, an('a2', goal, dg(p.a), 'a', { bold: true })], [i, j], `∠${it} も ${dt(p.a)}`), [{ id: 'a2', from: 'a', via: rel === 'cor' ? 'slide' : rel === 'alt' ? 'slide-turn' : 'turn', ...(rel === 'cor' ? {} : { spin: 180 }) }]),
        quiz: choose(`$∠${it}$ の大きさは？`, M(dg(p.a)), [
          [M(dg(y)), `$${dg(y)}$ は、**となりの角**の大きさ。${nm}どうしは、どんな関係だったかな`],
          num(p.a) < 90 && [M(dg(qsub(Q(90), p.a))), '$90°$ からひくのは、直角があるとき。この図に、直角の印はないよ'],
          ['これだけでは決まらない', rel === 'opp' ? '同じ交点の角だから、決まるよ。1本の直線の角 $180°$ をもとに考えよう' : '$ℓ//m$ だから、決まるよ。決まらないのは、平行でないとき'],
        ]),
        why: rel === 'cor' ? whyCor(th, p.a, i, it) : rel === 'alt' ? whyAlt(th, p.a, i, it) : whyOpp(p.a, it),
      });
    } else {
      /* 同位角にうつしてから、同じ交点の角どうしで考える（はじめから同じ交点なら、そのまま） */
      let cur = i;
      let last: AngSpec = A;
      if (!same) {
        const to = partner(i, 'cor'),
          L = `∠${LET[to]}`;
        const c = an('a2', slideW(A.w, f.w(to).o), dg(p.a), 'a');
        reasons.push('平行線の同位角は等しい');
        b.add(eq(`#b{${L}}`, V), {
          label: '同位角にうつす',
          goal: `∠${me} と等しい角を、${i < 4 ? 'm' : 'ℓ'} の交点のほうに作る`,
          desc: `${M(`#a{∠${me}}`)} と ${M(`#b{${L}}`)} は、どちらも交点の${at(i)}。**同位角は等しい**`,
          ...bd.move(base([A, c, x0], [i, to, j], `${L} も ${dt(p.a)}`), [{ id: 'a2', from: 'a', via: 'slide' }]),
          quiz: quiz(`$ℓ//m$ だから $∠${me}$ と等しい角は？`, `$${L}$（同位角）`, [
            [`$∠${LET[(to & 4) | ((to + 1) & 3)]}$（同位角）`, `$∠${me}$ は、交点の${at(i)}。同じ${at(i)}の角をえらぼう`],
            [`$∠${LET[(to & 4) | ((to + 3) & 3)]}$（錯角）`, '$n$ の反対がわで、2直線の内がわ…という位置になっているかな。図で確かめよう'],
            [`$∠${LET[(i & 4) | ((i + 1) & 3)]}$（対頂角）`, 'それは、となりの角。対頂角は、向かいあう角だよ'],
          ]),
          why: whyCor(th, p.a, i, LET[to]),
        });
        cur = to;
        last = c;
      }
      const L = `∠${LET[cur]}`,
        keep = same ? [A] : [dim(A, 0.4), last],
        near = same ? `#a{${L}}` : `#b{${L}}`;
      if (eqv) {
        reasons.push('対頂角は等しい');
        b.add(eq(XX, V), {
          label: '対頂角を見つける',
          goal: '等しい角を見つけて、大きさを決める',
          desc: `${M(XX)} は、${M(near)} と向かいあう角。**対頂角は等しい**`,
          ...bd.move(base([...keep, an('a3', turnW(last.w, 180), dg(p.a), 'a', { bold: true })], [i, cur, j], `∠${it} は ${dt(p.a)}`), [{ id: 'a3', from: last.id, via: 'turn', spin: 180 }]),
          quiz: quiz(`$∠${it}$ と $${L}$ は、どんな関係？`, '等しい（対頂角）', [
            ['たすと $180°$（一直線）', `一直線になるのは、となりの角。$∠${it}$ は、向かいにあるよ`],
            ['等しい（同位角）', '同位角は、ちがう交点にある2つの角。ここは、同じ交点だよ'],
          ]),
          why: whyOpp(p.a, it),
        });
      } else {
        reasons.push('一直線は $180°$');
        const dir = ((): number => {
          /* 2つの角が作る一直線の、右はしの向き */
          const u = last.w,
            v = f.w(j);
          return Math.abs(((u.a1 - v.a0) % 360) + 0) < 0.01 || Math.abs(Math.abs((u.a1 - v.a0) % 360) - 360) < 0.01 ? u.a0 : v.a0;
        })();
        b.add(eq(`${near}+${XX}`, '180°'), {
          label: '一直線を見つける',
          goal: `∠${it} と、分かった角の関係を見つける`,
          desc: `${M(XX)} は、${M(near)} の**となりの角**。2つで一直線（$180°$）になる`,
          ...bd.show(base([flat('z', last.w.o, dir, 58), ...keep, x0], [i, cur, j], `${L} と ∠${it} で一直線`)),
          quiz: quiz(`$∠${it}$ と $${L}$ は、どんな関係？`, 'たすと $180°$（一直線）', [
            ['等しい（対頂角）', '対頂角は、向かいあう角。線を1本いっしょに使っているのは、となりの角だよ'],
            ['等しい（平行線だから）', '平行線で等しいのは、同位角と錯角。この2つは、同じ交点のとなりどうしだよ'],
          ]),
          why: same ? whyLine() : whyInnPos(f, i, j, p.a),
        });
        b.add(eq(XX, dg(y)), {
          label: '180° からひく',
          goal: '式を計算して、大きさを決める',
          desc: `${M(`${XX}=180°-${V}=${dg(y)}`)}`,
          ...bd.show(base([...keep, an('x', f.w(j), dg(y), 'e', { bold: true })], [i, cur, j], `∠${it} は ${dt(y)}`)),
          quiz: choose(`$∠${it}$ の大きさは？`, M(dg(y)), [
            [M(dg(p.a)), '等しい角ではなくて、**たすと** $180°$ の角だよ'],
            num(p.a) < 90 && [M(dg(qsub(Q(90), p.a))), '一直線は $180°$。$90°$ からひかないように気をつけよう'],
            [M(dg(qsub(y, Q(10)))), 'くり下がりに気をつけて、もう一度ひいてみよう'],
          ]),
        });
      }
    }
    const ans = eqv ? p.a : y;
    return b.done({
      answer: `$∠${it}=${dg(ans)}$\n理由：${reasons.join('。')}`,
      check: eqv
        ? `$ℓ//m$ のとき、8つの角は $${dg(p.a)}$ と $${dg(y)}$ の2種類だけ。$∠${it}$ は ${num(p.a) < 90 ? 'とがったほう' : num(p.a) === 90 ? '直角' : 'ひらいたほう'}だから、合っている`
        : `$ℓ//m$ のとき、8つの角は $${dg(p.a)}$ と $${dg(y)}$ の2種類だけ。$∠${it}$ は ${num(y) < 90 ? 'とがったほう' : num(y) === 90 ? '直角' : 'ひらいたほう'}だから、合っている`,
      doneGoal: `∠${it} の大きさと理由が分かった`,
    });
  },
  make(t) {
    return until(() => {
      const i = t.ri(0, 7),
        j = t.ri(0, 7);
      if (i === j) return null;
      const same = (i & 4) === (j & 4);
      /* 平行線を使わない問題は、すくなめに */
      if (same && t.chance(0.85)) return null;
      const a = niceAng(t, 35, 145);
      return a !== 90 && vals('para', [a], [LET[i], LET[j]]);
    });
  },
};
/** 同位角へずらすと、となりどうしになる（たすと 180°）わけ */
function whyInnPos(f: Para, i: number, j: number, a: Rat): Why {
  if (inside(i) && inside(j)) return whyInn(f.th, a, i, LET[j]);
  const g = paraFig(f.th, { h: 176 });
  const base = { h: g.h, lines: g.lines, alt: '同位角へずらすと、求める角のとなりに来る' };
  const A = an('a', g.w(i), dg(a), 'a'),
    x = an('x', g.w(j), LET[j], 'e');
  return why(
    'なぜ、等しくなくて 180° なの？',
    '同位角へずらすと、求める角の**となり**に来る。となりの角とは、一直線（$180°$）になる。',
    [{ play: frames({ ...base, angs: [A, x] }, { ...base, angs: [{ ...A, w: slideW(A.w, g.w(j).o) }, x] }), note: 'ずらした青い角と、赤い角で、一直線' }],
    '平行線があっても、**どの角も等しい**わけではない。位置をよく見よう。',
  );
}

/* ======== 平行といえるか ======== */

type JK = 'cor' | 'alt' | 'int' | 'quad';
interface Ju {
  a: Rat;
  b: Rat;
  k: JK;
}
/** 図：① の場所と ② の場所（8つの角の番号） */
const JP: Record<JK, [number, number]> = { cor: [3, 7], alt: [1, 7], int: [2, 7], quad: [2, 7] };
function judgeFig(p: Ju): Para {
  const [i] = JP[p.k];
  const th = thOf(p.a, i),
    /* ② が h（右上）の角。m のかたむきは、n の向き − ② */
    tilt = th - num(p.b);
  const f = paraFig(th, { tilt, par: false, h: 206, cx: p.k === 'quad' ? 100 : 150 });
  if (p.k !== 'quad') return f;
  /* 四角形 ABCD：A が上の交点、B が下の交点 */
  /* 辺 BC が右上がりのときは、D を A に近づける（対角線 BD より BC が上に来ると、へこんだ四角形になる） */
  const far = tilt > 0 ? f.Q[0] + (f.P[1] - f.Q[1]) / Math.tan((tilt + 12) * RAD) : Infinity;
  const D: P2 = [Math.min(292, f.P[0] + 150, Math.max(f.P[0] + 44, far)), f.P[1]];
  /* 辺 BC のかたむきが大きいときは、C が紙の下や、辺 AD まで行かない長さに */
  const room = tilt < 0 ? f.Q[1] - 26 : f.P[1] - f.Q[1] - 26;
  const C = polar(f.Q, Math.min(178, (308 - f.Q[0]) / Math.cos(tilt * RAD), room / Math.max(0.001, Math.abs(Math.sin(tilt * RAD)))), tilt);
  return { ...f, lines: [{ id: 'l', a: f.P, b: D }, { id: 'm', a: f.Q, b: C }, { id: 'n', a: f.Q, b: f.P }, { id: 'cd', a: C, b: D, o: 0.5 }] };
}
const judgeNames = (p: Ju, f: Para): NonNullable<FigSpec['names']> =>
  p.k === 'quad' ? [{ p: f.P, v: 'A', from: f.Q }, { p: f.Q, v: 'B', from: f.P }, { p: f.lines[1].b, v: 'C', from: f.P }, { p: f.lines[0].b, v: 'D', from: f.Q }] : [];
const JR: Record<JK, string> = { cor: '同位角', alt: '錯角', int: '同じ側の内側の角', quad: '同じ側の内側の角' };
export const judge: Sub<Ju> = {
  kind: {
    k: 'judge',
    name: '平行といえるか',
    group: '平行線',
    sub: '2つの角から、平行かどうか決める',
    form: '図：{a}\n①の角 {0}°、②の角 {1}°\nのとき、2本の直線は平行といえる？',
    f: [angField('①の角'), angField('②の角')],
    o: [
      {
        name: '図',
        items: [
          { v: 'cor', t: '同位角の位置' },
          { v: 'alt', t: '錯角の位置' },
          { v: 'int', t: '同じ側の内側の角' },
          { v: 'quad', t: '四角形のとなりの角' },
        ],
      },
    ],
    ex: [vals('judge', [68, 68], ['cor']), vals('judge', [72, 70], ['alt']), vals('judge', [115, 65], ['int']), vals('judge', [100, 80], ['quad'])],
    note: '見た目ではなく、角の大きさで決める',
  },
  read(v) {
    const a = rAng(v, 0, '①の角', 20, 160),
      b = rAng(v, 1, '②の角', 20, 160),
      k = rOpt(v, 0, ['cor', 'alt', 'int', 'quad']);
    const gap = k === 'int' || k === 'quad' ? num(a) + num(b) - 180 : num(a) - num(b);
    if (Math.abs(gap) > 40) throw new UserError('2本の直線の向きがちがいすぎて、図がかけません。平行に近い角（ちがいが 40° まで）を入れてください');
    return { a, b, k };
  },
  fig(p, blank) {
    const f = judgeFig(p),
      [i, j] = JP[p.k];
    return angleScene({
      h: f.h,
      lines: f.lines,
      names: judgeNames(p, f),
      angs: [an('a', f.w(i), blank ? '①' : dg(p.a), 'a'), an('b', f.w(j), blank ? '②' : dg(p.b), 'c')],
      alt: p.k === 'quad' ? `四角形 ABCD。∠A が ${dt(p.a)}、∠B が ${dt(p.b)}` : `直線 ℓ、m に直線 n が交わる図。${p.k === 'int' ? '同じ側の内側' : `${JR[p.k]}の位置`}にある2つの角が、${dt(p.a)} と ${dt(p.b)}`,
    });
  },
  text: (p) => `平行といえるか：${dt(p.a)} と ${dt(p.b)}${p.k === 'quad' ? '（四角形）' : ''}`,
  ask: (p) => ({ text: p.k === 'quad' ? `四角形 $ABCD$ で、$∠A=${dg(p.a)}$、$∠B=${dg(p.b)}$。\n$AD//BC$ といえる？ 理由も考えよう。` : `直線 $ℓ$、$m$ に、直線 $n$ が交わっている。\n$ℓ//m$ といえる？ 理由も考えよう。` }),
  start: (p) => (p.k === 'quad' ? 'AD と BC が平行かどうかを決める' : 'ℓ と m が平行かどうかを決める'),
  solve(p) {
    const f = judgeFig(p),
      [i, j] = JP[p.k],
      b = steps(),
      bd = new Board(),
      V = col('a', dg(p.a)),
      W = col('c', dg(p.b));
    const [l, m] = p.k === 'quad' ? ['AD', 'BC'] : ['ℓ', 'm'],
      n = p.k === 'quad' ? 'AB' : 'n';
    const L = p.k === 'quad' ? `${l}//${m}` : 'ℓ//m';
    const A = an('a', f.w(i), dg(p.a), 'a'),
      B = an('b', f.w(j), dg(p.b), 'c');
    const both = p.k === 'int' || p.k === 'quad';
    const yes = both ? num(p.a) + num(p.b) === 180 : qeq(p.a, p.b);
    const fig = (angs: AngSpec[], alt: string, lines = f.lines): FigSpec => ({ h: f.h, lines, angs, names: judgeNames(p, f), alt });
    b.start(say(`$${L}$ といえる？`), {
      label: '問題の図',
      goal: this.start(p),
      desc: '平行かどうかは、**見た目では決められない**。角の大きさで決めよう',
      ...bd.show(fig([A, B], this.fig(p).alt)),
    });
    const NG_POS: Record<string, [string, string]> = {
      同位角: ['同位角', '同位角は、交点から見て**同じ位置**にある角。2つの角の位置をくらべよう'],
      錯角: ['錯角', '錯角は、内がわで、間の直線をはさんで**反対がわ**にある角。どちらがわにあるかな'],
      対頂角: ['対頂角', '対頂角は、**同じ交点**で向かいあう角。この2つは、ちがう交点にあるよ'],
      内: ['同じ側の内側の角', '2つの角が、間の直線の同じ側にあるか、図で確かめよう'],
    };
    const nm = JR[p.k];
    b.add(say(`2つの角は **${nm}**`), {
      label: '位置を見る',
      goal: '2つの角が、どんな位置にあるかを見分ける',
      desc:
        p.k === 'cor'
          ? `${M(V)} と ${M(W)} は、どちらも交点の**右上**。同じ位置だから、同位角`
          : p.k === 'alt'
            ? `${M(V)} と ${M(W)} は、$ℓ$ と $m$ の内がわで、$n$ の**反対がわ**どうし。だから、錯角`
            : `${M(V)} と ${M(W)} は、$${l}$ と $${m}$ の内がわで、$${n}$ の**同じ側**にある`,
      ...bd.show(fig([hot(A), hot(B)], `${nm}の位置にある2つの角`, [...f.lines, ...traced(f, i, j, p.k === 'quad' ? [dist(f.lines[0].a, f.lines[0].b), dist(f.lines[1].a, f.lines[1].b)] : undefined)])),
      quiz: quiz('2つの角は、どんな位置？', nm, [NG_POS['同位角'], NG_POS['錯角'], NG_POS['内'], NG_POS['対頂角']].filter((x) => x[0] !== nm).slice(0, 3)),
      why: why('どうして、まず位置を見るの？', '位置によって、平行になる**きまりがちがう**から。', [
        { text: '**同位角・錯角**の位置なら、2つが**等しい**とき平行。\n**同じ側の内側**の位置なら、**たして** $180°$ のとき平行。' },
      ], '同じ側の内側の2つが「等しいから平行」とは、いえない。'),
    });
    let y: Rat | null = null;
    const G = (j & 4) | 2;
    if (both) {
      y = rest(p.b);
      b.group({
        label: '同位角になおす',
        goal: `${dt(p.a)} と同じ位置の角を、${m} の交点で求める`,
        desc: `${M(W)} のとなりの角を $#b{∠y}$ とする。$#b{∠y}$ は、${M(V)} の角の**同位角**になる`,
        quiz: choose('$∠y$ の大きさは？', M(dg(y)), [
          [M(dg(p.a)), `$∠y$ は、${M(dg(p.b))} のとなりの角。まだ、平行とは決まっていないよ`],
          [M(dg(p.b)), 'となりの角とは、たすと $180°$ だよ'],
          num(p.b) < 90 && [M(dg(qsub(Q(90), p.b))), '一直線は $180°$ だよ'],
          [M(dg(qadd(y, Q(10)))), 'ひき算を、もう一度ていねいにしてみよう'],
        ]),
      });
      const ext: LineSpec[] =
        p.k === 'quad'
          ? [...f.lines, { id: 'nx', a: f.Q, b: polar(f.Q, 34, f.th + 180), help: true }]
          : f.lines;
      b.step(eq('#b{∠y}', `180°-${W}`), {
        label: 'となりの角に目をつける',
        desc: `${M(W)} と $#b{∠y}$ で一直線。だから、$180°$ からひく`,
        ...bd.show(fig([A, B, an('y', f.w(G), 'y', 'b')], '緑の角のとなりの角を y とした図', ext)),
        why: why('同じ側の内側だと、なぜ「たして180°」？', 'となりの角を使うと、**同位角の話になおせる**から。', [
          { lines: [eq(`${W}+#b{∠y}`, '180°'), eq(`${V}+${W}`, '180°')], note: `上の式は一直線だから、いつも正しい。下の式も正しければ、${M(V)} と $#b{∠y}$ は等しい（同位角が等しい）` },
        ]),
      });
      b.step(eq('#b{∠y}', dg(y)), { label: '計算する', desc: `${M(`180°-${dg(p.b)}=${dg(y)}`)} だから、${M(`#b{∠y}=${dg(y)}`)}`, ...bd.show(fig([A, dim(B, 0.4), an('y', f.w(G), dg(y), 'b')], `y は ${dt(y)}`, ext)) });
    }
    const target = both ? f.w(G) : f.w(j);
    const w2 = p.k === 'alt' ? turnW(slideW(A.w, f.Q), 180) : slideW(A.w, f.Q);
    const copy = an('a2', w2, '', 'a', { r: 38, fill: 0.18 });
    const pair = both ? '同位角' : nm,
      vb = y ?? p.b,
      cb = y ? col('b', dg(vb)) : W;
    b.add(eq(V, cb, yes ? '=' : '≠'), {
      label: '等しいかくらべる',
      goal: `${pair}が等しいかどうかを確かめる`,
      desc: yes ? `${pair}が **等しい**。${M(V)} の角をうつすと、ぴったり重なる` : `${pair}が **等しくない**。${M(V)} の角をうつしても、${num(p.a) === num(vb) ? '' : `${M(dg(Q(Math.abs(num(p.a) * 10 - num(vb) * 10), 10)))} だけ`}ずれる`,
      ...bd.move(fig([A, ...(both ? [dim(B, 0.4), an('y', target, dg(vb), 'b')] : [B]), copy], yes ? 'うつした角が重なる' : 'うつした角がずれる', bd.last!.els.some((e) => e.id === 'nx') ? [...f.lines, { id: 'nx', a: f.Q, b: polar(f.Q, 34, f.th + 180), help: true }] : f.lines), [
        { id: 'a2', from: 'a', via: p.k === 'alt' ? 'slide-turn' : 'slide', ...(p.k === 'alt' ? { spin: 180 } : {}) },
      ]),
      quiz: quiz('平行かどうかは、何で決める？', `${pair}が等しいかどうか`, wrongs(
        ['図で平行に見えるかどうか', '$1°$ ちがっても、図では平行に見える。角の大きさで決めよう'],
        /* 直角のときは「たして 180°」も「等しい」も、同じことになってしまうので、出さない */
        both ? [`$${dg(p.a)}$ と $${dg(p.b)}$ が等しいかどうか`, 'この2つは、同位角でも錯角でもない位置だよ', num(p.a) === 90 || num(p.b) === 90] : ['2つの角の和が $180°$ かどうか', `それは、同じ側の内側の角のとき。いまは${nm}だよ`, num(p.a) === 90 || num(p.b) === 90],
        p.k === 'quad' ? ['四角形の向かい合う角が等しいかどうか', '$∠A$ と $∠B$ は、となりどうし。向かい合う角が1組等しいだけでも、平行とは決まらないよ'] : ['$n$ が、$ℓ$ と $m$ の両方に交わっているかどうか', '平行でない2本の直線にも、両方に交わる直線はひける。それだけでは決まらないよ'],
      )),
      why: whyParallel(f.th, p.k === 'alt' || p.k === 'cor' ? p.a : rest(p.a)),
    });
    const why2 = both ? `内側の角の和が ${M(yes ? '180°' : dg(sumQ(p.a, p.b)))}` : pair;
    b.add(yes ? ctr(L) : say(`$${l}$ と $${m}$ は **平行でない**`), {
      label: '平行かどうか答える',
      goal: '理由をつけて、答えを書く',
      desc: yes ? `${pair}が等しいから、$${L}$` : `${pair}が等しくないから、平行ではない`,
      ...(yes ? { fresh: true } : {}),
      ...bd.show(
        fig(
          [A, B],
          yes ? '2本の直線は平行' : '2本の直線は平行でない',
          f.lines.map((x) => (x.id === 'l' || x.id === 'm' ? { ...x, hot: true, ...(yes ? { par: 1, parAt: p.k === 'quad' ? 0.55 : 0.86 } : {}) } : x)),
        ),
      ),
      quiz: yes
        ? quiz('理由の書き方で、正しいのは？', `${pair}が等しいから、$${L}$`, [
            [`$${L}$ だから、${pair}が等しい`, '逆になっているよ。いま分かっているのは**角**。角から平行をいうんだね'],
            ['平行に見えるから、平行', '見た目は理由にならない。角の大きさで説明しよう'],
          ])
        : quiz('答えは、どれ？', `${pair}が等しくないから、平行でない`, [
            ['だいたい同じだから、平行', '少しでもちがうと、のばした先で交わるよ'],
            [`$${L}$ だから、${pair}が等しい`, '平行かどうかは、まだ分かっていない。角のほうから考えよう'],
          ]),
    });
    return b.done({
      answer: yes ? `$${L}$ といえる\n理由：${both ? '同じ側の内側の角の和が $180°$（同位角が等しい）' : `${pair}が等しい`}` : `平行とはいえない\n理由：${both ? `同じ側の内側の角の和が ${M(dg(sumQ(p.a, p.b)))} で、$180°$ でない` : `${pair}が等しくない`}`,
      check: both ? `たしてみると、${M(`${dg(p.a)}+${dg(p.b)}=${dg(sumQ(p.a, p.b))}`)}。${yes ? '$180°$ だから平行' : '$180°$ でないから平行でない'}` : yes ? `${why2}どうしが、どちらも ${M(dg(p.a))}` : `${why2}のちがいは ${M(dg(Q(Math.abs(num(p.a) * 10 - num(p.b) * 10), 10)))}。のばしていくと、いつか交わる`,
      doneGoal: yes ? '平行といえる理由が書けた' : '平行といえない理由が書けた',
    });
  },
  make(t) {
    const k = t.pick(['cor', 'alt', 'int', 'int', 'quad'] as const),
      a = niceAng(t, 50, 130),
      s = k === 'int' || k === 'quad' ? 180 - a : a;
    const b = t.chance(0.6) ? s : s + t.pick([-4, -3, -2, 2, 3, 4]);
    return vals('judge', [a, b], [k]);
  },
};

/* ======== 平行な組をさがす ======== */

interface Co {
  v: Rat[];
}
/** 直線 a・b・c・d の、分かっている角の場所（0 左上・1 左下・2 右下・3 右上） */
const CP = [3, 1, 2, 0] as const;
const LN = ['a', 'b', 'c', 'd'] as const;
/** 右上の角になおした大きさ */
const topRight = (v: Rat, i: number): Rat => (CP[i] % 2 ? v : rest(v));
interface CondFig {
  h: number;
  n: LineSpec;
  ls: LineSpec[];
  o: P2[];
  w: (i: number, slot: number) => Wedge;
}
function condFig(v: readonly Rat[]): CondFig {
  const T = v.map((x, i) => num(topRight(x, i)));
  const nu = (Math.min(...T) + Math.max(...T)) / 2,
    h = 226,
    cot = 1 / Math.tan(nu * RAD);
  const gap = Math.min(49, 210 / Math.max(0.01, 3 * Math.abs(cot)));
  const o = T.map((_, i): P2 => {
    const y = h / 2 + (1.5 - i) * gap;
    return [163 + (y - h / 2) * cot, y];
  });
  const tl = T.map((x) => nu - x);
  /* となりの線と交わらない長さ */
  let half = 134;
  for (let i = 0; i < 3; i++) {
    const d = Math.abs(Math.tan(tl[i] * RAD) - Math.tan(tl[i + 1] * RAD));
    if (d > 1e-6) half = Math.min(half, (gap * 0.82) / d);
  }
  const ext = (gap * 0.62) / Math.sin(nu * RAD);
  return {
    h,
    n: { id: 'n', a: o[3], b: o[0], ext, name: 'n' },
    ls: o.map((p, i) => {
      const L = Math.min(half, p[0] - 14, 316 - p[0]);
      return { id: `l${i}`, a: polar(p, -L, tl[i]), b: polar(p, L, tl[i]), name: LN[i] };
    }),
    o,
    w: (i, s) => {
      const p = o[i],
        t = tl[i];
      return s === 0 ? { o: p, a0: nu, a1: 180 + t } : s === 1 ? { o: p, a0: 180 + t, a1: 180 + nu } : s === 2 ? { o: p, a0: 180 + nu, a1: 360 + t } : { o: p, a0: t, a1: nu };
    },
  };
}
const pairsOf = (T: readonly Rat[]): [number, number][] => {
  const r: [number, number][] = [];
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) if (qeq(T[i], T[j])) r.push([i, j]);
  return r;
};
export const cond: Sub<Co> = {
  kind: {
    k: 'cond',
    name: '平行な直線の組',
    group: '平行線',
    sub: '4本の直線から、平行な組をさがす',
    form: '直線 $n$ に、4本の直線が交わっている。\n$a$ の右上 {0}°、$b$ の左下 {1}°\n$c$ の右下 {2}°、$d$ の左上 {3}°\n平行な直線はどれとどれ？',
    f: ['a の右上の角', 'b の左下の角', 'c の右下の角', 'd の左上の角'].map(angField),
    ex: [vals('cond', [70, 68, 110, 108]), vals('cond', [75, 75, 100, 105]), vals('cond', [62, 65, 118, 112])],
    note: '交点から見た位置（右上・左下など）の角を入れる',
  },
  read(v) {
    const names = ['a の右上の角', 'b の左下の角', 'c の右下の角', 'd の左上の角'];
    const q = names.map((n, i) => rAng(v, i, n, 25, 155));
    const T = q.map((x, i) => num(topRight(x, i)));
    if (Math.max(...T) - Math.min(...T) > 36) throw new UserError('4本の直線の向きがちがいすぎて、図の中で交わってしまいます。平行に近い角にしてください（右上の角になおして、ちがいが 36° まで）');
    return { v: q };
  },
  fig(p, blank) {
    const f = condFig(p.v);
    return angleScene({
      h: f.h,
      lines: [...f.ls, f.n],
      angs: p.v.map((x, i) => an(`g${i}`, f.w(i, CP[i]), blank ? MARK[i] : dg(x), GIVEN[i])),
      alt: `直線 n に4本の直線が交わる図。a の右上が ${dt(p.v[0])}、b の左下が ${dt(p.v[1])}、c の右下が ${dt(p.v[2])}、d の左上が ${dt(p.v[3])}`,
    });
  },
  text: (p) => `平行な直線の組をさがす：${p.v.map(dt).join('、')}`,
  ask: () => ({ text: '直線 $a$、$b$、$c$、$d$ に、直線 $n$ が交わっている。\n平行な直線の組を、すべて見つけよう。' }),
  start: () => '平行な直線の組を見つける',
  solve(p) {
    const f = condFig(p.v),
      b = steps(),
      bd = new Board(),
      T = p.v.map(topRight),
      ps = pairsOf(T);
    const G = p.v.map((x, i) => an(`g${i}`, f.w(i, CP[i]), dg(x), GIVEN[i]));
    const R = T.map((x, i) => an(`r${i}`, f.w(i, 3), dg(x), GIVEN[i]));
    const lines = [...f.ls, f.n];
    const fig = (angs: AngSpec[], alt: string, ls: LineSpec[] = lines): FigSpec => ({ h: f.h, lines: ls, angs, alt });
    b.start(say('平行な直線の組を、角の大きさからさがす'), { label: '問題の図', goal: '平行な直線の組を見つける', desc: '分かっている角の**位置がばらばら**。このままでは、くらべられない', ...bd.show(fig(G, this.fig(p).alt)) });
    b.group({
      label: '右上の角にそろえる',
      goal: '4つの角を、同じ位置（同位角）にそろえる',
      desc: '対頂角と一直線を使って、ぜんぶ**交点の右上**の角になおす',
      quiz: choose(`$c$ の右上の角は、何度？（右下が $${dg(p.v[2])}$）`, M(dg(T[2])), [
        [M(dg(p.v[2])), '右下と右上は、となりどうし。たすと $180°$ だよ'],
        [M(dg(qsub(Q(360), p.v[2]))), '一直線は $180°$。$360°$ からひかないように気をつけよう'],
        [M(dg(qadd(T[2], Q(10)))), 'くり下がりに気をつけて、もう一度ひいてみよう'],
      ]),
    });
    const line = (i: number): string => `${col(GIVEN[i], LN[i])}：${col(GIVEN[i], dg(T[i]))}`;
    const list = (k: number): string => LN.slice(0, k).map((_, i) => line(i)).join('"、"');
    b.step(ctr(list(1)), {
      label: 'a は、そのまま',
      desc: `$a$ の角は、はじめから右上にある。${M(dg(T[0]))}`,
      ...bd.show(fig([hot(R[0]), dim(G[1], 0.5), dim(G[2], 0.5), dim(G[3], 0.5)], 'a の角は右上')),
      why: why('なぜ、同じ位置にそろえるの？', '同じ位置の角どうしは**同位角**。同位角が等しければ、その2本の直線は平行だといえる。', [
        { text: '左下の $70°$ と右下の $70°$ のように、**位置がちがう角**の大きさをくらべても、平行かどうかは分からない。' },
        { text: '1つの直線で4つある角は、**どれか1つ分かれば、ぜんぶ分かる**。だから、右上の角にそろえられる。' },
      ]),
    });
    b.step(ctr(list(2)), {
      label: 'b は、対頂角',
      desc: `左下と右上は、向かいあう角（**対頂角**）。だから、同じ ${M(dg(T[1]))}`,
      ...bd.move(fig([R[0], R[1], dim(G[2], 0.5), dim(G[3], 0.5)], 'b の角を右上へ'), [{ id: 'r1', from: 'g1', via: 'turn', spin: 180 }], 1500),
    });
    b.step(ctr(list(3)), {
      label: 'c は、180° からひく',
      desc: `右下と右上は、となりの角。${M(`180°-${dg(p.v[2])}=${dg(T[2])}`)}`,
      ...bd.show(fig([R[0], R[1], R[2], dim(G[2], 0.35), dim(G[3], 0.5)], 'c の右上の角')),
    });
    b.step(ctr(list(4)), {
      label: 'd も、180° からひく',
      desc: `左上と右上も、となりの角。${M(`180°-${dg(p.v[3])}=${dg(T[3])}`)}`,
      ...bd.show(fig(R, '4つの角が、ぜんぶ右上にそろった図')),
    });
    const ok = ps.map(([i, j]) => `${LN[i]}//${LN[j]}`);
    const inP = new Set(ps.flat());
    const ans = ok.length ? ok.map(M).join('、') : '平行な組はない';
    const fake: [string, string][] = [];
    for (let i = 0; i < 4; i++)
      for (let j = i + 1; j < 4; j++)
        if (!ps.some(([a, c]) => a === i && c === j)) {
          const raw = qeq(p.v[i], p.v[j]);
          fake.push([
            M(`${LN[i]}//${LN[j]}`),
            raw ? `はじめの角は同じでも、**位置がちがう**。右上にそろえると、$${dg(T[i])}$ と $${dg(T[j])}$ だよ` : `右上の角は、$${dg(T[i])}$ と $${dg(T[j])}$。少しでもちがうと、平行ではないよ`,
          ]);
        }
    fake.sort((x, y) => Number(y[1].startsWith('はじめ')) - Number(x[1].startsWith('はじめ')));
    b.add(ok.length ? ctr(ok.join('"、"')) : say('等しい角の組が、**1つもない**'), {
      label: '等しい角をさがす',
      goal: '同位角が等しい直線の組を見つける',
      desc: ok.length ? `右上の角が等しいのは、${ps.map(([i, j]) => `$${LN[i]}$ と $${LN[j]}$`).join('、')}。**同位角が等しいから、平行**` : '右上の角が、4つともちがう。だから、平行な組はない',
      ...bd.show(
        fig(
          R.map((r, i) => (inP.has(i) ? hot(r) : dim(r, 0.3))),
          ok.length ? '同位角が等しい直線に注目した図' : '等しい角が無い図',
          [...f.ls.map((l, i) => (inP.has(i) ? { ...l, hot: true, w: 3 } : { ...l, ...(ok.length ? { o: 0.35 } : {}) })), f.n],
        ),
      ),
      quiz: [{ q: '平行な直線の組は？', ok: ans, ng: (ok.length ? fake : fake).slice(0, 3).map(([a, w]) => ({ a, why: w })) }],
      why: whyParallel(num(T[ps[0]?.[0] ?? 0]), T[ps[0]?.[0] ?? 0]),
    });
    return b.done({
      answer: ok.length ? `${ans}\n理由：同位角が等しい` : '平行な直線の組はない\n理由：等しい同位角の組がない',
      check: ok.length ? `ほかの直線の右上の角は、${LN.map((c, i) => (inP.has(i) ? '' : `$${c}$ が ${M(dg(T[i]))}`)).filter(Boolean).join('、') || 'ない（4本とも平行）'}。${inP.size < 4 ? '等しくないので、平行ではない' : ''}` : `右上の角は、${T.map((x) => M(dg(x))).join('、')}。どれもちがう`,
      doneGoal: ok.length ? '平行な組が見つかった' : '平行な組がないと分かった',
    });
  },
  make(t) {
    return until(() => {
      const s = niceAng(t, 55, 125);
      const d = t.sample([-6, -5, -4, -3, 3, 4, 5, 6], 3).map((x) => s + x);
      /* 等しいのは1組（ときどき2組、または、なし） */
      const r = t.rng();
      const T = r < 0.72 ? [s, s, d[0], d[1]] : r < 0.9 ? [s, s, d[0], d[0]] : [s, d[0], d[1], d[2]];
      const U = t.shuffle(T);
      return vals(
        'cond',
        U.map((x, i) => (CP[i] % 2 ? x : 180 - x)),
      );
    });
  },
};
