/* 比を使う問題（その1）：材料を混ぜる・重さから数を求める・影と高さ・地図と縮尺 */
import { Q, qdiv, qeq, qmul, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { bars, sheet, type BarPart } from '../../figure/story.ts';
import type { Scene } from '../../figure/scene.ts';
import { why } from '../../kit/build.ts';
import { ctr, eq as eqL } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { Story } from '../../kit/story.ts';
import { chooseVal } from '../../kit/value.ts';
import { nodesStr, rOpt, vals } from '../../kit/vals.ts';
import { plain } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { nan, K, X, about, askProp, bd, nd, num, propMx, rPart, rPos, rootOf, sp, td, withU, type Prop, type Word } from './base.ts';
import { dual, mapFig, shadeFig } from './figs.ts';
import { solveProp } from './prop.ts';

const x1 = X(1);
/** 「×4」。きりのよい倍のときだけ、図に書く */
const timesTag = (k: Rat): string | undefined => (k.d === 1 && k.n > 1 ? `×${k.n}` : k.n === 1 && k.d > 1 ? `÷${k.d}` : [2, 4, 5].includes(k.d) ? `×${nd(k)}` : undefined);

/* ==== 材料を混ぜる ==== */

const MIX = {
  dress: { t: '酢と油', a: '酢', b: '油', make: 'ドレッシング', unit: 'mL', same: '同じ味' },
  latte: { t: 'コーヒーと牛乳', a: 'コーヒー', b: '牛乳', make: 'コーヒー牛乳', unit: 'mL', same: '同じ味' },
  soup: { t: 'つゆと水', a: 'つゆ', b: '水', make: 'めんつゆ', unit: 'mL', same: '同じ味' },
  cake: { t: '小麦粉と砂糖', a: '小麦粉', b: '砂糖', make: 'クッキー', unit: 'g', same: '同じ味' },
  paint: { t: '赤と白の絵の具', a: '赤の絵の具', b: '白の絵の具', make: 'ピンク色', unit: 'g', same: '同じ色' },
} as const;
type MixK = keyof typeof MIX;
interface MixP {
  m: MixK;
  a: Rat;
  b: Rat;
  c: Rat;
  /** 分かっているのは、前の材料か、後ろの材料か */
  given: 'a' | 'b';
  /** 割合を小数で書くか（分数で打ったら、分数のまま） */
  dec: boolean;
}
/** 割合の数を、打った形で書く */
const rate = (p: MixP, k: 'a' | 'b'): string => nMx(p[k], p.dec);
const short = (s: string): string => s.replace('の絵の具', '');
/** 上の段が決まった割合、下の段が作る量。stage 0 は上だけ、1 は下が同じ割合でのびる、2 は答え入り */
function mixFig(p: MixP, stage: 0 | 1 | 2, x?: Rat): Scene {
  const M = MIX[p.m];
  const k = Math.max(0.36, Math.min(2.8, num(qdiv(p.c, p.given === 'a' ? p.a : p.b))));
  const f = Math.max(0.12, Math.min(0.88, num(p.a) / (num(p.a) + num(p.b))));
  const v = x ? nd(x) : 'x';
  /* はじめの図では、分からないほうを点線と「？」にする */
  const cell = (me: 'a' | 'b'): Partial<BarPart> => (p.given === me ? { v: withU(nd(p.c), M.unit) } : stage ? { v: withU(v, M.unit), ...(stage === 2 ? { hot: true } : {}) } : { v: '？', dash: true });
  const B = bars(
    'm',
    [
      { name: '割合', parts: [{ n: f, v: rate(p, 'a'), pen: 'a' }, { n: 1 - f, v: rate(p, 'b'), pen: 'b' }], up: [{ of: [0, 0], v: short(M.a), pen: 'a' }, { of: [1, 1], v: short(M.b), pen: 'b' }] },
      {
        name: '作る',
        parts: [
          { n: f * k, pen: 'a', ...cell('a') },
          { n: (1 - f) * k, pen: 'b', ...cell('b') },
        ],
      },
    ],
    { max: Math.max(1, k), h: 32, gap: 22 },
  );
  return sheet(`${short(M.a)}と${short(M.b)}の帯。割合は ${plain(rate(p, 'a'))} 対 ${plain(rate(p, 'b'))}。作るほうの帯は、${p.given === 'a' ? short(M.a) : short(M.b)}が ${td(p.c)} ${M.unit}、もう一方が ${stage ? `${x ? td(x) : 'x'} ${M.unit}` : '？'}`, [() => B], { min: 136 });
}
export const mixW: Word<MixP> = {
  kind: {
    k: 'mix',
    name: '材料を混ぜる',
    group: '比を使う問題',
    sub: '料理・飲み物・絵の具',
    form: '{a}を\n{0} : {1} の割合で混ぜる。\n{b}を {2} 使うとき、\nもう一方は？',
    f: [{ name: '前の材料の割合', keys: ['frac'], ops: './', size: 's' }, { name: '後ろの材料の割合', keys: ['frac'], ops: './', size: 's' }, { name: '使う量', ops: '.', size: 's' }],
    o: [
      { name: '材料', items: Object.entries(MIX).map(([v, m]) => ({ v, t: m.t })) },
      { name: '量が分かっているもの', items: [{ v: 'a', t: '前の材料' }, { v: 'b', t: '後ろの材料' }] },
    ],
    ex: [vals('mix', [60, 90, 100], ['dress', 'a']), vals('mix', [2, 3, 450], ['latte', 'b']), vals('mix', [1, 4, 80], ['soup', 'a']), vals('mix', [5, 2, 150], ['cake', 'a'])],
    note: '「前の材料」は、先に書いてあるほう（酢と油なら、酢）',
  },
  make: (t) =>
    until(() => {
      const m = t.pick(Object.keys(MIX) as MixK[]);
      const [a, b] = m === 'dress' ? t.pick([[2, 3], [60, 90], [40, 60], [3, 5], [30, 50]]) : m === 'latte' ? t.pick([[1, 2], [2, 3], [3, 2], [3, 5]]) : m === 'soup' ? t.pick([[1, 3], [1, 4], [2, 5], [2, 7]]) : m === 'cake' ? t.pick([[5, 2], [3, 1], [5, 3], [100, 40]]) : t.pick([[1, 4], [2, 5], [3, 7], [2, 3]]);
      const given = t.pick(['a', 'b'] as const);
      const c = t.ri(3, 45) * 10;
      const g = given === 'a' ? a : b,
        o = given === 'a' ? b : a;
      const x = (c * o) / g;
      if (x % 5 || x > 900 || c === g || x < 20 || (m === 'paint' && c > 100)) return null;
      return vals('mix', [a, b, c], [m, given]);
    }),
  read: (v) => ({ m: rOpt(v, 0, Object.keys(MIX) as MixK[]), given: rOpt(v, 1, ['a', 'b']), a: rPart(v.f[0], '前の材料の割合'), b: rPart(v.f[1], '後ろの材料の割合'), c: rPos(v.f[2], '使う量', 100000), dec: !v.f.some((f) => nodesStr(f).includes('[')) }),
  text: (p) => `${MIX[p.m].t}を ${plain(rate(p, 'a'))}：${plain(rate(p, 'b'))} で混ぜる（${p.given === 'a' ? MIX[p.m].a : MIX[p.m].b} ${td(p.c)} ${MIX[p.m].unit}）`,
  ask: (p) => {
    const { m, c, given } = p;
    const M = MIX[m];
    const [g, o] = given === 'a' ? [M.a, M.b] : [M.b, M.a];
    return { text: `${M.t}を $${rate(p, 'a')}:${rate(p, 'b')}$ の割合で混ぜて、${M.make}を作る。${M.same}にするには、${g} $${nd(c)}$ ${sp(M.unit)}に、${o}を${nan(M.unit)}混ぜればよいだろう？` };
  },
  start: (p) => `${p.given === 'a' ? MIX[p.m].b : MIX[p.m].a}の量を求める`,
  fig: true,
  solve(p) {
    const M = MIX[p.m],
      [g, o] = p.given === 'a' ? [M.a, M.b] : [M.b, M.a];
    const A = K(p.a, p.dec),
      B = K(p.b, p.dec),
      C = K(p.c);
    const P: Prop = p.given === 'a' ? [A, B, C, x1] : [A, B, x1, C];
    const x = rootOf(P)!;
    const s = new Story();
    s.draw(mixFig(p, 0), { desc: `上の帯は、決まっている割合。#a{青}が${M.a}、#b{だいだい}が${M.b}` });
    s.let(`${o}の量`, M.unit, {
      fig: mixFig(p, 1),
      desc: `作るほうの帯も、同じ所で分かれる。${g}は $${nd(p.c)}$ ${sp(M.unit)}と分かっている`,
      ng: [[`${g}の量`, `${g}は $${nd(p.c)}$ ${sp(M.unit)}と、もう分かっているよ`], ['合わせた量', 'きかれているのは、合わせた量ではないよ']],
      why: why(`なぜ、割合が同じなら${M.same}なの？`, `${M.same}になるのは、${M.a}と${M.b}の**比**が同じとき。量は、ちがってもよい。`, [{ play: [mixFig(p, 0), mixFig(p, 1)], note: '帯が、同じ割合のまま、大きさだけ変わる' }], '同じ量ずつ**ふやす**と、割合が変わって、味や色がちがうものになる。'),
    });
    s.equate(ctr(propMx(P, ['a', 'b', 'a', 'b'])), {
      label: '比例式をつくる',
      goal: '同じ順の比を2つ作って、＝ でむすぶ',
      same: '材料の比',
      desc: `どちらの比も「#a{${short(M.a)}}：#b{${short(M.b)}}」の順にそろえる`,
      quiz: askProp(`${short(M.a)}：${short(M.b)} の比で、比例式を作ると？`, P, [
        [[A, B, P[3], P[2]], `右の比の順が逆だよ。左が「${short(M.a)}：${short(M.b)}」なら、右も同じ順にしよう`],
        [p.given === 'a' ? [A, K(Q(p.a.n * p.b.d + p.b.n * p.a.d, p.a.d * p.b.d)), C, x1] : [K(Q(p.a.n * p.b.d + p.b.n * p.a.d, p.a.d * p.b.d)), B, x1, C], `それは、合わせた量との比になっているよ。${short(M.a)}と${short(M.b)}の比にしよう`],
        [p.given === 'a' ? [A, C, x1, B] : [B, C, x1, A], `${g}と${o}が、ごちゃまぜになっているよ。左の比は $${rate(p, 'a')}:${rate(p, 'b')}$ にしよう`],
      ]),
      why: why('比の順は、なぜそろえるの？', '比は「前：後ろ」の順に意味がある。順が変わると、ちがう割合になってしまう。', [{ lines: ctr(propMx(P, ['a', 'b', 'a', 'b'])), note: `前が#a{${short(M.a)}}、後ろが#b{${short(M.b)}}。同じものが、同じ場所にある` }, { text: `たとえば、$${rate(p, 'a')}:${rate(p, 'b')}$ と $${rate(p, 'b')}:${rate(p, 'a')}$ は、多いほうが入れかわる。` }], '比例式を作ったら、同じ場所に同じものがあるか、見直そう。'),
    });
    solveProp(s.b, P, { fold: true });
    s.answer(`${o}は **${bd(x)} ${M.unit}**${about(x, M.unit)}`, { desc: `$x$ は${o}の量`, fig: mixFig(p, 2, x) });
    const k = qdiv(p.c, p.given === 'a' ? p.a : p.b);
    const [from, to] = p.given === 'a' ? [p.a, p.b] : [p.b, p.a];
    return s.done({ check: qeq(k, Q(1)) ? `${g}の量が、割合の数と同じ。だから、${o}も割合の数のまま $${nd(to)}$ ${sp(M.unit)}で合う！` : `${g}は、割合の数の $${nd(p.c)}÷${nMx(from, p.dec)}=${nMx(k, p.dec)}$ 倍。${o}も同じだけ倍にすると、$${nMx(to, p.dec)}×${nMx(k, p.dec)}=${nd(qmul(to, k))}$。ちゃんと合う！` });
  },
};

/* ==== 重さから数を求める ==== */

const THING = {
  kugi: { n: 'くぎ', u: '本' },
  neji: { n: 'ねじ', u: '個' },
  clip: { n: 'クリップ', u: '個' },
  paper: { n: '画用紙', u: '枚' },
} as const;
type ThingK = keyof typeof THING;
interface GuessP {
  t: ThingK;
  n: Rat;
  g: Rat;
  G: Rat;
}
const guessFig = (p: GuessP, x: Rat | null, all: boolean, k?: string): Scene => {
  const T = THING[p.t];
  return dual([`数(${T.u})`, `重さ('g')`], [{ p: num(p.g), top: nd(p.n), bot: nd(p.g) }, ...(all ? [{ p: num(p.G), top: x ? (x.d === 1 ? nd(x) : `"約"${Math.round(num(x))}`) : 'x', bot: nd(p.G), tPen: 'a' as const, hot: true }] : [])], k ? { k } : {});
};
export const guessW: Word<GuessP> = {
  kind: {
    k: 'guess',
    name: '重さから数を求める',
    group: '比を使う問題',
    sub: '数えずに、くぎの本数を知る',
    form: '{a}\nはかった数 {0}、その重さ {1} g。\n全部で {2} g のとき、全部の数は？',
    f: [{ name: 'はかった数', ops: '', size: 's' }, { name: 'その重さ', ops: '.', size: 's' }, { name: '全部の重さ', ops: '.', size: 's' }],
    o: [{ name: '数えるもの', items: Object.entries(THING).map(([v, x]) => ({ v, t: `${x.n}（${x.u}）` })) }],
    ex: [vals('guess', [20, 50, 1200], ['kugi']), vals('guess', [15, 24, 400], ['clip']), vals('guess', [10, 85, 1700], ['paper'])],
  },
  make: (t) =>
    until(() => {
      const k = t.pick(Object.keys(THING) as ThingK[]);
      const n = t.pick([10, 12, 15, 20, 25, 30]);
      const g = k === 'clip' ? t.ri(4, 15) : k === 'paper' ? n * t.pick([6, 7, 8]) : t.ri(3, 18) * 5;
      const G = t.ri(3, 40) * (k === 'clip' ? 10 : 50);
      const x = (n * G) / g;
      /* 1つがちょうど 1 g だと、比例式を使うまでもない */
      return n !== g && Number.isInteger(x) && x >= 60 && x <= 900 && x % 5 === 0 ? vals('guess', [n, g, G], [k]) : null;
    }),
  read(v) {
    const p = { t: rOpt(v, 0, Object.keys(THING) as ThingK[]), n: rPos(v.f[0], 'はかった数', 100000), g: rPos(v.f[1], 'その重さ', 1e6), G: rPos(v.f[2], '全部の重さ', 1e7) };
    if (p.n.d !== 1) throw new UserError('はかった数は、整数で入れてください');
    if (num(p.G) <= num(p.g)) throw new UserError('全部の重さは、はかった分の重さより大きくしてください');
    return p;
  },
  text: ({ t, n, g, G }) => `${THING[t].n} ${td(n)}${THING[t].u}で ${td(g)} g、全部で ${td(G)} g`,
  ask: ({ t, n, g, G }) => ({ text: `箱に、同じ${THING[t].n}がたくさん入っている。${THING[t].n} $${nd(n)}$ ${THING[t].u}の重さをはかると、$${nd(g)}$ g だった。全部の重さは $${nd(G)}$ g。${THING[t].n}は、全部で何${THING[t].u}あるだろう？` }),
  start: ({ t }) => `${THING[t].n}の数を、数えずに求める`,
  fig: true,
  solve(p) {
    const T = THING[p.t];
    const P: Prop = [K(p.n), K(p.g), x1, K(p.G)];
    const x = rootOf(P)!;
    const s = new Story();
    s.draw(guessFig(p, null, false), { desc: `上の数直線が数、下が重さ。$${nd(p.n)}$ ${T.u}と $${nd(p.g)}$ g が、同じ場所にならぶ` });
    s.let(`全部の${T.n}の数`, T.u, {
      fig: guessFig(p, null, true),
      desc: `$${nd(p.G)}$ g の真上が、求める数`,
      ng: [['全部の重さ', `重さは $${nd(p.G)}$ g と、もう分かっているよ`], [`${T.n} 1${T.u}の重さ`, 'それでも解けるけれど、きかれているのは数のほうだね']],
      why: why('数えないで、なぜ分かるの？', '同じものなら、数が2倍になると、重さも2倍。**数と重さの比は、いつも同じ**。', [{ play: [guessFig(p, null, false), guessFig(p, null, true)], note: '上と下は、いっしょに同じだけのびる' }, { text: `$${nd(p.n)}$ ${T.u}で $${nd(p.g)}$ g なら、$${nd(qmul(p.n, Q(2)))}$ ${T.u}で $${nd(qmul(p.g, Q(2)))}$ g。` }]),
    });
    s.equate(ctr(propMx(P, ['a', 'b', 'a', 'b'])), {
      label: '比例式をつくる',
      goal: '「数：重さ」の比を2つ作って、＝ でむすぶ',
      same: '数と重さの比',
      desc: 'どちらの比も「#a{数}：#b{重さ}」の順にそろえる',
      quiz: askProp('「数：重さ」の比で、比例式を作ると？', P, [
        [[P[0], P[1], P[3], P[2]], '右の比の順が逆だよ。左が「数：重さ」なら、右も「数：重さ」'],
        [[P[0], P[3], x1, P[1]], `はかった分の重さは $${nd(p.g)}$ g。左の比は、はかった分だけで作ろう`],
      ]),
      why: why('この式は、どこから来たの？', '数直線の**たてにならんだ組**が、そのまま1つの比になる。', [{ fig: guessFig(p, null, true), note: `左の組が $${nd(p.n)}:${nd(p.g)}$、右の組が $x:${nd(p.G)}$` }], '「数：重さ」と「重さ：数」をまぜないように。'),
    });
    solveProp(s.b, P, { fold: true });
    const k = qdiv(p.G, p.g),
      tag = timesTag(k),
      r = Math.round(num(x));
    s.answer(x.d === 1 ? `全部で **${td(x)} ${T.u}**` : `全部で**およそ ${r} ${T.u}**`, { desc: x.d === 1 ? `$x$ は、全部の${T.n}の数` : `計算すると $x=${nd(x)}$。数は整数だから、いちばん近い $${r}$ と考える`, fig: guessFig(p, x, true, tag) });
    return s.done({ check: x.d === 1 ? `1${T.u}の重さは $${nd(p.g)}÷${nd(p.n)}=${nd(qdiv(p.g, p.n))}$（g）。$${nd(qdiv(p.g, p.n))}×${nd(x)}=${nd(p.G)}$（g）で、全部の重さと合う！` : `$${r}$ ${T.u}の重さは $${nd(p.g)}÷${nd(p.n)}×${r}≒${nd(Q(Math.round((num(p.g) / num(p.n)) * r * 10), 10))}$（g）。全部の重さ $${nd(p.G)}$ g に近い！` });
  },
};

/* ==== 影と高さ ==== */

const TALL = { tree: '木', bldg: '建物', tower: '鉄塔' } as const;
interface ShadeP {
  k: keyof typeof TALL;
  h: Rat;
  s: Rat;
  S: Rat;
}
export const shadeW: Word<ShadeP> = {
  kind: {
    k: 'shade',
    name: '影と高さ',
    group: '比を使う問題',
    sub: '影の長さから、木の高さを知る',
    form: '高さ {0} m の棒の影が {1} m。\n同じ時こくに、影が {2} m の\n{a}の高さは？',
    f: [{ name: '棒の高さ', ops: '.', size: 's' }, { name: '棒の影', ops: '.', size: 's' }, { name: '求めるものの影', ops: '.', size: 's' }],
    o: [{ name: '求めるもの', items: Object.entries(TALL).map(([v, t]) => ({ v, t })) }],
    ex: [vals('shade', ['1.5', '1.2', 8], ['tree']), vals('shade', [1, '0.8', 20], ['bldg']), vals('shade', [2, 3, 45], ['tower'])],
  },
  make: (t) =>
    until(() => {
      const k = t.pick(['tree', 'bldg', 'tower'] as const);
      const h = t.pick([1, 1.5, 2]),
        s = t.ri(4, 28) / 10,
        S = t.ri(4, 60);
      const x = Q(Math.round(h * S * 100), Math.round(s * 100));
      const hi = { tree: [4, 18], bldg: [9, 45], tower: [20, 60] }[k];
      if (h === s || s / h < 0.5 || s / h > 1.5 || 2 % x.d || num(x) < hi[0] || num(x) > hi[1]) return null;
      return vals('shade', [nd(Q(Math.round(h * 10), 10)), nd(Q(Math.round(s * 10), 10)), S], [k]);
    }),
  read: (v) => ({ k: rOpt(v, 0, ['tree', 'bldg', 'tower']), h: rPos(v.f[0], '棒の高さ', 1000), s: rPos(v.f[1], '棒の影', 1000), S: rPos(v.f[2], '求めるものの影', 10000) }),
  text: ({ k, h, s, S }) => `棒 ${td(h)} m の影が ${td(s)} m、${TALL[k]}の影が ${td(S)} m`,
  ask: ({ k, h, s, S }) => ({ text: `晴れた日に、高さ $${nd(h)}$ m の棒を地面にまっすぐ立てると、影の長さは $${nd(s)}$ m だった。同じ時こくに、${TALL[k]}の影の長さは $${nd(S)}$ m だった。${TALL[k]}の高さは何 m だろう？` }),
  start: ({ k }) => `${TALL[k]}の高さを、影の長さから求める`,
  fig: true,
  solve(p) {
    const T = TALL[p.k],
      m = (q: Rat | null): string => `${q ? nd(q) : 'x'}'m'`;
    const P: Prop = [K(p.h), K(p.s), x1, K(p.S)];
    const x = rootOf(P)!,
      r = num(qdiv(p.s, p.h));
    const F = (H: string, hot = false): Scene => shadeFig(p.k, T, { h: m(p.h), s: m(p.s), H, S: m(p.S) }, r, { hot });
    const s = new Story();
    s.draw(F('？'), { desc: '太陽の光は、棒にも、大きいものにも、同じかたむきで当たる' });
    s.let(`${T}の高さ`, 'm', {
      fig: F(m(null)),
      desc: `${T}の影は $${nd(p.S)}$ m。高さだけが分からない`,
      ng: [[`${T}の影の長さ`, `影の長さは $${nd(p.S)}$ m と、もう分かっているよ`], ['棒の高さ', `棒の高さは $${nd(p.h)}$ m と、もう分かっているよ`]],
      why: why('影の長さで、なぜ高さが分かるの？', '同じ時こくなら、太陽の光のかたむきは同じ。だから、**高さと影の比**は、どれも同じになる。', [{ fig: F(m(null)), note: '2つの三角形は、大きさがちがうだけで、同じ形' }, { text: `棒が2倍の高さ（$${nd(qmul(p.h, Q(2)))}$ m）なら、影も2倍の $${nd(qmul(p.s, Q(2)))}$ m になる。` }]),
    });
    s.equate(ctr(propMx(P, ['a', 'b', 'a', 'b'])), {
      label: '比例式をつくる',
      goal: '「高さ：影」の比を2つ作って、＝ でむすぶ',
      same: '高さと影の比',
      desc: 'どちらの比も「#a{高さ}：#b{影}」の順にそろえる',
      quiz: askProp('「高さ：影」の比で、比例式を作ると？', P, [
        [[P[0], P[1], P[3], P[2]], '右の比の順が逆だよ。左が「高さ：影」なら、右も「高さ：影」'],
        [[P[0], P[3], x1, P[1]], `棒の影は $${nd(p.s)}$ m。左の比は、棒だけで作ろう`],
      ]),
      why: why('なぜ、「高さ：影」の順にするの？', 'どちらの順でもよいけれど、**左の比と右の比で、同じ順**にする。', [{ lines: ctr(propMx(P, ['a', 'b', 'a', 'b'])), note: '「#a{高さ}：#b{影}」でそろえた式' }, { lines: ctr(propMx([P[1], P[0], P[3], P[2]], ['b', 'a', 'b', 'a'])), note: '「#b{影}：#a{高さ}」でそろえても、同じ答えになる' }], '左は「高さ：影」、右は「影：高さ」のように、まざるとまちがい。'),
    });
    solveProp(s.b, P, { fold: true });
    s.answer(`${T}の高さは **${bd(x)} m**${about(x, 'm')}`, { desc: `$x$ は${T}の高さ`, fig: F(m(x), true) });
    const more = num(p.h) > num(p.s),
      eq0 = qeq(p.h, p.s);
    const k = qdiv(p.S, p.s);
    return s.done({ check: `${T}の影は、棒の影の $${nd(p.S)}÷${nd(p.s)}=${nd(k)}$ 倍。高さも同じ倍にすると、$${nd(p.h)}×${nd(k)}=${nd(x)}$（m）で合う。${eq0 ? '棒も' + T + 'も、高さと影が同じ長さ！' : `棒も${T}も、高さのほうが影より${more ? '長い' : '短い'}！`}` });
  },
};

/* ==== 地図と縮尺 ==== */

type U = 'cm' | 'm' | 'km';
const TO: Record<U, number> = { cm: 1, m: 100, km: 100000 };
/** cm の長さを、読みやすい単位になおす */
const nice = (cm: Rat): { q: Rat; u: U } => {
  const u: U = num(cm) >= 100000 ? 'km' : num(cm) >= 100 ? 'm' : 'cm';
  return { q: qdiv(cm, Q(TO[u])), u };
};
const lenMx = (q: Rat, u: string): string => `${nd(q)}'${u}'`;
/** cm → m → km と、順になおした式 */
const chainUnit = (cm: Rat): string => {
  const { q, u } = nice(cm);
  return u === 'km' ? `${lenMx(cm, 'cm')}=${lenMx(qdiv(cm, Q(100)), 'm')}=${lenMx(q, 'km')}` : `${lenMx(cm, 'cm')}=${lenMx(q, u)}`;
};
const UNIT_WHY = (from: U): ReturnType<typeof why> =>
  why('単位は、なぜ cm にそろえるの？', '縮尺の比は、**同じ単位どうし**の比。地図が cm なら、実際の長さも cm にしないと、比べられない。', [{ lines: eqL("1'm'", "100'cm'") }, ...(from === 'm' ? [] : [{ lines: eqL("1'km'", "1000'm'=100000'cm'") }])], '「4 cm：2 km」を、そのまま $4:2$ と書いてはいけない。');

interface MapP {
  n: Rat;
  dir: 'm' | 'r';
  len: Rat;
  u: U;
}
export const mapW: Word<MapP> = {
  kind: {
    k: 'map',
    name: '地図の長さ',
    group: '比を使う問題',
    sub: '縮尺から、実際の長さを求める',
    form: '縮尺 1 : {0} の地図。\n{a}が\n{1} {b} のとき、\nもう一方の長さは？',
    f: [{ name: '縮尺の後ろの数', ops: '', size: 'm' }, { name: '長さ', ops: '.', size: 's' }],
    o: [
      { name: '分かっている長さ', items: [{ v: 'm', t: '地図の上の長さ' }, { v: 'r', t: '実際の長さ' }] },
      { name: '長さの単位', items: [{ v: 'cm', t: 'cm' }, { v: 'm', t: 'm' }, { v: 'km', t: 'km' }] },
    ],
    ex: [vals('map', [25000, 4], ['m', 'cm']), vals('map', [50000, 3], ['r', 'km']), vals('map', [200, 9], ['r', 'm'])],
    note: '地図の上の長さは cm で入れる',
  },
  make: (t) =>
    until(() => {
      const n = t.pick([500, 1000, 2500, 5000, 10000, 20000, 25000, 25000, 50000, 50000, 100000]);
      const c = t.ri(2, 24) / t.pick([1, 1, 2]);
      if (c > 14 || c < 2) return null;
      if (t.chance(0.5)) return vals('map', [n, nd(Q(c * 2, 2))], ['m', 'cm']);
      const { q, u } = nice(Q(n * c * 2, 2));
      return u === 'cm' || nd(q).length > 5 ? null : vals('map', [n, nd(q)], ['r', u]);
    }),
  read(v) {
    const p = { n: rPos(v.f[0], '縮尺の後ろの数', 1e8), len: rPos(v.f[1], '長さ', 1e6), dir: rOpt(v, 0, ['m', 'r']), u: rOpt(v, 1, ['cm', 'm', 'km']) } as MapP;
    if (p.n.d !== 1 || p.n.n < 2) throw new UserError('縮尺の後ろの数は、2 以上の整数にしてください（1：25000 なら 25000）');
    if (p.dir === 'm' && p.u !== 'cm') throw new UserError('地図の上の長さは、単位を cm にしてください');
    if (num(p.n) * num(p.len) * (p.dir === 'm' ? 1 : TO[p.u] / num(p.n)) > 1e10) throw new UserError('長さが、地球よりも大きくなります。縮尺か長さを小さくしてください');
    return p;
  },
  text: ({ n, dir, len, u }) => `縮尺 1：${td(n)}、${dir === 'm' ? '地図の上' : '実際'}で ${td(len)} ${u}`,
  ask: ({ n, dir, len, u }) => ({ text: dir === 'm' ? `縮尺が $1:${nd(n)}$ の地図がある。この地図の上で $${nd(len)}$ cm の長さは、実際には何 ${nice(qmul(n, len)).u} だろう？` : `縮尺が $1:${nd(n)}$ の地図がある。実際に $${nd(len)}$ ${u} ある長さは、この地図の上では何 cm だろう？` }),
  start: ({ dir }) => (dir === 'm' ? '実際の長さを求める' : '地図の上の長さを求める'),
  fig: true,
  solve(p) {
    const s = new Story();
    const k = `1:${nd(p.n)}`,
      given = lenMx(p.len, p.u);
    const c = (q: Rat): string => lenMx(q, 'cm');
    const real = p.dir === 'r';
    s.draw(real ? mapFig('？', given, k) : mapFig(given, '？', k), { desc: `縮尺 $${k}$ は、「地図の $1$ cm が、実際の $${nd(p.n)}$ cm」という意味` });
    const cm = qmul(p.len, Q(TO[p.u]));
    if (real && p.u !== 'cm')
      s.put(ctr(p.u === 'km' ? `${given}=${lenMx(qmul(p.len, Q(1000)), 'm')}=${c(cm)}` : `${given}=${c(cm)}`), {
        label: '単位を cm にそろえる',
        goal: '地図の長さと同じ cm になおす',
        desc: `$${given}$ を cm になおすと、$${c(cm)}$`,
        fig: mapFig('？', c(cm), k, { rPen: 'b' }),
        quiz: chooseVal(`$${given}$ は、何 cm？`, `$${c(cm)}$`, [
          [`$${c(qmul(p.len, Q(p.u === 'km' ? 1000 : 1000)))}$`, p.u === 'km' ? '$1000$ をかけると m になる。cm には、あと $100$ 倍だよ' : "$1'm'$ は $100'cm'$ だよ"],
          [`$${c(qmul(p.len, Q(p.u === 'km' ? 10000 : 10)))}$`, p.u === 'km' ? "$1'km'=1000'm'$、$1'm'=100'cm'$。0 の数をたしかめよう" : "$1'm'$ は $100'cm'$ だよ"],
        ]),
        why: UNIT_WHY(p.u),
      });
    const P: Prop = real ? [K(1), K(p.n), x1, K(cm)] : [K(1), K(p.n), K(p.len), x1];
    const x = rootOf(P)!;
    s.let(real ? '地図の上の長さ' : '実際の長さ', 'cm', {
      fig: real ? mapFig("x'cm'", c(cm), k, { mPen: 'a', rPen: 'b' }) : mapFig(given, "x'cm'", k, { mPen: 'a', rPen: 'b' }),
      desc: real ? '実際の長さを cm になおしたので、地図の長さも cm で求まる' : '地図の長さが cm だから、実際の長さも、まず cm で考える',
      ng: real ? [['実際の長さ', '実際の長さは、もう分かっているよ'], ['縮尺', `縮尺は $${k}$ と、もう分かっているよ`]] : [['地図の上の長さ', '地図の上の長さは、もう分かっているよ'], ['縮尺', `縮尺は $${k}$ と、もう分かっているよ`]],
      why: real ? undefined : why('なぜ、はじめは cm で考えるの？', '縮尺の比は、**同じ単位どうし**の比。地図が cm なら、実際も cm。', [{ text: `$${k}$ は、地図の $1$ cm が、実際の $${nd(p.n)}$ cm ということ。$${nd(p.n)}$ m や $${nd(p.n)}$ km ではない。` }, { text: '長さが求まってから、読みやすい単位になおせばよい。' }]),
    });
    s.equate(ctr(propMx(P, ['a', 'b', 'a', 'b'])), {
      label: '比例式をつくる',
      goal: '「地図：実際」の比を2つ作って、＝ でむすぶ',
      same: '地図と実際の比',
      desc: 'どちらの比も「#a{地図}：#b{実際}」の順にそろえる',
      quiz: askProp('「地図：実際」の比で、比例式を作ると？', P, [
        [[P[0], P[1], P[3], P[2]], '右の比の順が逆だよ。左が「地図：実際」なら、右も同じ順'],
        real && p.u !== 'cm' && [[P[0], P[1], x1, K(p.len)], '単位がそろっていないよ。実際の長さも cm の数を使おう'],
        [[P[0], real ? P[3] : P[2], real ? P[2] : P[3], P[1]], `縮尺は $${k}$。これが、左の比になるよ`],
      ]),
      why: why('縮尺は、何の比なの？', '縮尺は「**地図の上の長さ：実際の長さ**」。どの道でも、この比は同じ。', [
        { fig: dual(['地図(cm)', '実際(cm)'], [{ p: 1, top: '1', bot: nd(p.n) }, { p: 2, top: '2', bot: nd(qmul(p.n, Q(2))) }]), note: '地図の上で2倍の長さなら、実際も2倍' },
      ]),
    });
    solveProp(s.b, P, { fold: true, raw: true });
    if (!real) {
      const { q, u } = nice(x);
      if (u !== 'cm')
        s.b.add(ctr(chainUnit(x)), {
          label: `${u} になおす`,
          goal: '長さを、読みやすい単位にする',
          desc: u === 'km' ? "$100'cm'=1'm'$、$1000'm'=1'km'$" : "$100'cm'=1'm'$",
          fresh: true,
          fig: mapFig(given, lenMx(q, u), k, { mPen: 'a', rPen: 'b' }),
          quiz: chooseVal(`$${c(x)}$ は、何 ${u}？`, `$${lenMx(q, u)}$`, [
            [`$${lenMx(qmul(q, Q(10)), u)}$`, '0 の数を、もう一度数えよう'],
            [`$${lenMx(qmul(q, Q(u === 'km' ? 100 : 1, u === 'km' ? 1 : 10)), u)}$`, u === 'km' ? '$1000$ でわっただけでは km にならないよ。まず m になおそう' : "$1'm'$ は、何 cm だったかな"],
          ]),
          why: why('単位は、どうやってなおすの？', 'cm → m は $÷100$、m → km は $÷1000$。1つずつなおすと、まちがえにくい。', [{ lines: ctr(chainUnit(x)) }], '0 をいくつ消したか、たしかめよう。'),
        });
      s.answer(`実際の長さは **${bd(q)} ${u}**`, { desc: `地図の $${given}$ が、実際の $${lenMx(q, u)}$`, fig: mapFig(given, lenMx(q, u), k, { mPen: 'a', rPen: 'b', hot: 'r' }) });
      const one = nice(p.n);
      return s.done({ check: `地図の $1$ cm は、実際の $${c(p.n)}$${one.u === 'cm' ? '' : `、つまり $${lenMx(one.q, one.u)}$`}。その $${nd(p.len)}$ 倍だから、$${nd(one.q)}×${nd(p.len)}=${nd(qmul(one.q, p.len))}$（${one.u}）で合う！` });
    }
    s.answer(`地図の上では **${bd(x)} cm**${about(x, 'cm')}`, { desc: `実際の $${given}$ が、地図の $${c(x)}$`, fig: mapFig(c(x), given, k, { mPen: 'a', rPen: 'b', hot: 'm' }) });
    return s.done({ check: `$${nd(x)}×${nd(p.n)}=${nd(cm)}$（cm）${p.u === 'cm' ? '' : `、つまり $${given}$`}。実際の長さにもどる！` });
  },
};

interface ScaleP {
  m: Rat;
  r: Rat;
  u: 'm' | 'km';
}
export const scaleW: Word<ScaleP> = {
  kind: {
    k: 'scale',
    name: '縮尺を求める',
    group: '比を使う問題',
    sub: '地図と実際の長さから',
    form: '実際に {0} {a} ある長さが、\n地図の上で {1} cm。縮尺は？',
    f: [{ name: '実際の長さ', ops: '.', size: 's' }, { name: '地図の上の長さ', ops: '.', size: 's' }],
    o: [{ name: '実際の長さの単位', items: [{ v: 'km', t: 'km' }, { v: 'm', t: 'm' }] }],
    ex: [vals('scale', [2, 8], ['km']), vals('scale', [150, 6], ['m']), vals('scale', ['1.5', 3], ['km'])],
  },
  make: (t) =>
    until(() => {
      const n = t.pick([500, 1000, 2500, 5000, 10000, 20000, 25000, 50000, 100000]),
        m = t.ri(2, 14);
      const { q, u } = nice(Q(n * m));
      return u === 'cm' || nd(q).length > 4 ? null : vals('scale', [nd(q), m], [u]);
    }),
  read(v) {
    const p: ScaleP = { r: rPos(v.f[0], '実際の長さ', 1e5), m: rPos(v.f[1], '地図の上の長さ', 1000), u: rOpt(v, 0, ['m', 'km']) };
    if (num(p.r) * TO[p.u] <= num(p.m)) throw new UserError('実際の長さは、地図の上の長さより大きくしてください');
    return p;
  },
  text: ({ m, r, u }) => `実際の ${td(r)} ${u} が、地図の上で ${td(m)} cm`,
  ask: ({ m, r, u }) => ({ text: `実際に $${nd(r)}$ ${sp(u)}ある長さが、ある地図の上では $${nd(m)}$ cm だった。この地図の縮尺を、$1:x$ の形で求めよう。` }),
  start: () => '地図の縮尺を、1：x の形で求める',
  fig: true,
  solve(p) {
    const s = new Story();
    const cm = qmul(p.r, Q(TO[p.u])),
      m = lenMx(p.m, 'cm'),
      given = lenMx(p.r, p.u);
    s.draw(mapFig(m, given, '？'), { desc: `地図の $${m}$ が、実際の $${given}$。このままでは、単位がちがう` });
    s.put(ctr(p.u === 'km' ? `${given}=${lenMx(qmul(p.r, Q(1000)), 'm')}=${lenMx(cm, 'cm')}` : `${given}=${lenMx(cm, 'cm')}`), {
      label: '単位を cm にそろえる',
      goal: '地図の長さと同じ cm になおす',
      desc: `$${given}$ を cm になおすと、$${lenMx(cm, 'cm')}$`,
      fig: mapFig(m, lenMx(cm, 'cm'), '？', { rPen: 'b' }),
      quiz: chooseVal(`$${given}$ は、何 cm？`, `$${lenMx(cm, 'cm')}$`, [
        [`$${lenMx(qmul(p.r, Q(1000)), 'cm')}$`, p.u === 'km' ? '$1000$ をかけると m になる。cm には、あと $100$ 倍だよ' : "$1'm'$ は $100'cm'$ だよ"],
        [`$${lenMx(qmul(p.r, Q(p.u === 'km' ? 10000 : 10)), 'cm')}$`, '0 の数を、たしかめよう'],
      ]),
      why: UNIT_WHY(p.u),
    });
    const P: Prop = [K(1), x1, K(p.m), K(cm)];
    const x = rootOf(P)!;
    s.let('縮尺', '', { line: '縮尺を $1:#a{x}$ とする', fig: mapFig(m, lenMx(cm, 'cm'), '1:x', { mPen: 'a', rPen: 'b' }), desc: '縮尺は、前の数を 1 にした「地図：実際」の比',  why: why('縮尺は、なぜ「1：」で書くの？', '前の数を 1 にすると、「地図の 1 cm が、実際の何 cm か」がすぐ分かる。', [{ lines: ctr('1:25000'), note: '地図の 1 cm が、実際の 25000 cm（250 m）' }]) });
    s.equate(ctr(propMx(P, ['a', 'b', 'a', 'b'])), {
      label: '比例式をつくる',
      goal: '「地図：実際」の比を2つ作って、＝ でむすぶ',
      same: '地図と実際の比',
      desc: 'どちらの比も「#a{地図}：#b{実際}」の順にそろえる',
      quiz: askProp('「地図：実際」の比で、比例式を作ると？', P, [
        [[P[0], P[1], P[3], P[2]], '右の比の順が逆だよ。左が「地図：実際」なら、右も同じ順'],
        [[P[0], P[1], P[2], K(p.r)], '単位がそろっていないよ。実際の長さも cm の数を使おう'],
      ]),
      why: why('なぜ、この2つの比が等しいの？', '縮尺は、地図のどこでも同じ。だから、この長さの比も、縮尺と等しい。', [{ text: `地図の $${m}$ と、実際の $${lenMx(cm, 'cm')}$ の比が、そのまま縮尺になる。` }]),
    });
    solveProp(s.b, P, { fold: true, raw: true });
    s.answer(`縮尺は $1:${nd(x)}$${x.d === 1 ? '' : `（およそ $1:${Math.round(num(x))}$）`}`, { desc: '$1:x$ の $x$ に、求めた数を入れる', fig: mapFig(m, given, `1:${nd(x)}`, { mPen: 'a', rPen: 'b' }) });
    return s.done({ check: `$1:${nd(x)}$ の地図なら、$${m}$ は実際の $${nd(p.m)}×${nd(x)}=${nd(cm)}$（cm）。つまり $${given}$ で、ちゃんと合う！` });
  },
};
