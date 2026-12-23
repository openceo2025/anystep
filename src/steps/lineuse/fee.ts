/* 料金をくらべる。
 *   fee   … 2つのプラン。同じになる所・何回から得か
 *   feeat … 決まった量を使うとき、どちらが安いか
 *   free  … 決まった量までは定額、それをこえると増える料金
 *   cap   … 「こえると増える」プランと、「使い放題」をくらべる
 * 核：料金が同じになるのは、グラフの交点。それより左と右で、安いほうが入れかわる。 */
import { UserError } from '../../core/step.ts';
import { PW, at, boxAt } from '../../figure/chart.ts';
import { seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { wOf } from '../../figure/story.ts';
import { LinEq } from '../../kit/algebra.ts';
import { choose, steps, why, type Builder, type Ng } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { rNum, rOpt, vals } from '../../kit/vals.ts';
import { qnum } from '../../math/num.ts';
import { Duo, N, Q, T, le, lin, lt, mk, qadd, qdiv, qeq, qmul, qneg, qsub, tick, yAt, type Look, type Mod, type Pc, type Rat } from './core.ts';
import { checkFrom, lineThrough, solveX, useAt, useWhen, whySlope, type Ctx } from './moves.ts';

/* ---- 場面 ---- */

interface Shop {
  v: string;
  t: string;
  /** 使った量と、その単位 */
  xn: string;
  u: string;
  /** 1ずつしか数えられないか */
  int: boolean;
  a: string;
  b: string;
  base: string;
  /** 1あたりの代金の言い方 */
  per: string;
  /** 「x 分通話するとき」 */
  use: (n: string) => string;
  /** y の名前 */
  yn: string;
}
const SHOPS: Shop[] = [
  { v: 'call', t: '電話の料金', xn: '通話時間', u: '分', int: false, a: 'A プラン', b: 'B プラン', base: '基本料金', per: '1分につき', use: (n) => `${n} 分通話するとき`, yn: '料金' },
  { v: 'gym', t: '体育館の利用', xn: '回数', u: '回', int: true, a: 'A コース', b: 'B コース', base: '年会費', per: '1回につき', use: (n) => `${n} 回使うとき`, yn: '代金' },
  { v: 'print', t: 'Tシャツの注文', xn: '枚数', u: '枚', int: true, a: 'A 店', b: 'B 店', base: 'はじめの代金', per: '1枚につき', use: (n) => `${n} 枚たのむとき`, yn: '代金' },
  { v: 'lamp', t: '電球の値段と電気代', xn: '年数', u: '年', int: false, a: 'A の電球', b: 'B の電球', base: '値段', per: '電気代は1年に', use: (n) => `${n} 年使うとき`, yn: '費用' },
  { v: 'fridge', t: '冷蔵庫と電気代', xn: '年数', u: '年', int: false, a: 'A の冷蔵庫', b: 'B の冷蔵庫', base: '値段', per: '電気代は1年に', use: (n) => `${n} 年使うとき`, yn: '費用' },
];
const shopOf = (v: string): Shop => SHOPS.find((s) => s.v === v)!;
const shopOpt = { name: '場面', items: SHOPS.map((s) => ({ v: s.v, t: s.t })) };
const yen = (q: Rat): string => `$${N(q)}$ 円`;

interface Plan {
  /** 1あたり・はじめ */
  a: Rat;
  b: Rat;
}
const planText = (s: Shop, name: string, p: Plan): string => `${name}：${p.b.n === 0 ? `${s.base}なし` : `${s.base} ${yen(p.b)}`}、${s.per} ${p.a.n === 0 ? '0 円' : yen(p.a)}`;

/* ---- 絵：料金の帯を2本 ---- */

function bar(id: string, y: number, name: string, base: number, more: number, max: number, pen: Pen, o: { baseT?: string; hot?: boolean } = {}): El[] {
  const L = 28,
    W = PW - L - 6,
    k = W / max;
  const w0 = base * k,
    w1 = Math.max(0.01, more * k);
  return [
    txt(`${id}n`, at(13, y + 12), name, { size: 14, pen, bold: true, enter: 'none' }),
    boxAt(`${id}b0`, L, y, Math.max(0.01, w0), 24, { pen, fill: 0.5, w: 1.4, enter: 'none' }),
    boxAt(`${id}b1`, L + w0, y, w1, 24, { pen, fill: 0.16, w: 1.4, enter: 'none', ...(o.hot ? { hot: true } : {}) }),
    ...(o.baseT && wOf(o.baseT, 12.5) < w0 - 4 ? [txt(`${id}bt`, at(L + w0 / 2, y + 12), o.baseT, { size: 12.5, enter: 'none' })] : []),
  ];
}
const FEE_H = 82;

interface TwoFig {
  D: Duo;
  look(t: number, o?: Partial<Look>): Look;
  A: Pc[];
  B: Pc[];
  X: number;
  u: number;
}
/** 2つのプランの、帯とグラフ。交点 c があれば、そこで線を2つに分けておく（安いほうだけを光らせるため） */
function twoFig(s: { xn: string; u: string; yn: string }, A: Plan, B: Plan, xs: Rat[], c: Rat | null, names: [string, string]): TwoFig {
  const far = Math.max(...xs.map(qnum));
  const end = Q(Math.max(2, Math.ceil(far * 1.45)));
  const cut = (p: Plan): Pc[] => (c && c.n > 0 && lt(c, end) ? [{ ...p, x0: Q(0), x1: c }, { ...p, x0: c, x1: end }] : [{ ...p, x0: Q(0), x1: end }]);
  const pa = cut(A),
    pb = cut(B),
    X = qnum(end);
  const top = Math.max(qnum(A.a) * X + qnum(A.b), qnum(B.a) * X + qnum(B.b));
  const D = new Duo({ H: FEE_H, X, Y: top, xName: `${s.xn}"（${s.u}）"`, yName: `${s.yn}"（円）"`, curves: [{ id: 'A', pen: 'a', pcs: pa, name: names[0] }, { id: 'B', pen: 'd', pcs: pb, name: names[1] }], wide: [N(Q(Math.round(top))), ...xs.flatMap((x) => [N(qadd(qmul(A.a, x), A.b)), N(qadd(qmul(B.a, x), B.b))])] });
  const u = D.g.sx;
  const look = (t: number, l: Partial<Look> = {}): Look => {
    const x = l.xv === undefined ? tick(t, u) : l.xv;
    const on = (id: string): boolean => (l.upto?.[id] ?? 0) >= 0;
    return {
      t,
      alt: `2つの${s.yn}を帯の長さでくらべた図と、グラフ`,
      ...l,
      pic: [
        txt('usx', at(28, 9), x === null ? `"？ ${s.u}"` : `"${T(x)} ${s.u}"`, { size: 14, pen: 'b', bold: true, anchor: 'l', enter: 'none' }),
        ...bar('ba', 20, names[0], qnum(A.b), on('A') ? qnum(A.a) * t : 0, top * 1.02, 'a', { baseT: N(A.b) }),
        ...bar('bb', 52, names[1], qnum(B.b), on('B') ? qnum(B.a) * t : 0, top * 1.02, 'd', { baseT: N(B.b) }),
        ...(l.pic ?? []),
      ],
    };
  };
  return { D, look, A: pa, B: pb, X, u };
}

/** プラン1つの式をつくる手 */
function planStep(b: Builder, F: TwoFig, s: Shop, which: 'A' | 'B', p: Plan, name: string): void {
  const f = lin(p.a, p.b);
  const other: Record<string, number> = which === 'A' ? { B: -1 } : {};
  const c: Ctx = { b, D: F.D, id: which, pcs: which === 'A' ? F.A : F.B, names: [''], when: s.use, yn: s.yn, uy: '円', look: (t, o = {}) => F.look(t, { ...o, upto: { ...other, ...o.upto } }) };
  b.add([ctr(`y=#${which === 'A' ? 'a' : 'd'}{${f}}`)], {
    label: `${which} の${s.yn}を式にする`,
    goal: `${s.xn}を $x$ ${s.u}、${s.yn}を $y$ 円として、${name}の式をつくる`.replace('、' + name, `、${which} `),
    desc: p.a.n === 0 ? `いくら使っても ${yen(p.b)}` : `${s.per} ${yen(p.a)}だから、$x$ ${s.u}で $${lin(p.a, Q(0))}$ 円。${p.b.n ? `${s.base}の ${yen(p.b)}をたす` : `${s.base}は無い`}`,
    quiz: chooseVal(`${which} の${s.yn} $y$ を表す式は、どれ？`, `$y=${f}$`, [
      p.b.n && p.a.n ? [`$y=${lin(p.a, Q(0))}$`, `${s.base}の ${yen(p.b)}が、入っていないよ`] : null,
      p.a.n && p.b.n ? [`$y=${lin(p.b, p.a)}$`, `$x$ にかけるのは、「1${s.u}ごと」の代金だよ`] : null,
      p.b.n ? [`$y=${lin(qadd(p.a, p.b), Q(0))}$`, `${s.base}をはらうのは、1回だけだよ`] : null,
      p.b.n === 0 ? [`$y=${lin(Q(1), p.a)}$`, `1${s.u}ごとに同じ額ずつ増えるから、かけ算になるよ`] : null,
      p.b.n === 0 ? [`$y=${N(p.a)}$`, `使った分だけ、${s.yn}は増えていくよ`] : null,
      p.a.n === 0 ? [`$y=${lin(p.b, Q(0))}$`, `使った量にかかわらず、同じ${s.yn}だよ`] : null,
      [`$y=${lin(p.a, qadd(p.b, p.a))}$`, p.b.n ? `$x=0$ のときに、${s.base}だけになるか確かめよう` : `$x=0$（まだ使わないとき）は、0 円になるはずだよ`],
      [`$y=${lin(p.a, qmul(p.b, Q(2)))}$`, `${s.base}を、もう一度見よう`],
    ]),
    why:
      p.a.n === 0
        ? why('なぜ、水平な線になるの？', `いくら使っても、${s.yn}が変わらないから。グラフの高さが、同じままになる。`, [{ play: [0, 0.5, 1].map((k) => F.D.at(F.look(F.X * k, { now: [which], upto: { ...other } }))), ms: 900, note: `$x$ が増えても、いつも ${yen(p.b)}` }])
        : whySlope({ ...c, pcs: c.pcs.length > 1 ? [{ ...p, x0: Q(0), x1: c.pcs[1].x1 }] : c.pcs }, 0, {
            title: `${s.base}と1${s.u}の代金は、どこに出る？`,
            rule: `${s.base}が**切片**（線のはじまりの高さ）、1${s.u}ごとの代金が**傾き**になる。`,
            note: (u, d) => `よこに $${u}$ ${s.u}進むと、${s.yn}は $${d}$ 円。1${s.u}あたり $${N(p.a)}$ 円`,
            ...(p.b.n ? { warn: `${s.base}をわすれると、線が原点から始まってしまうよ。` } : {}),
          }),
    ...F.D.run(0, F.X, (t) => F.look(t, { upto: { ...other, [which]: t }, now: [which], marks: [mk(Q(0), p.b)] }), 1900),
  });
}
/** 交点で同じになるわけ。たての線を動かして、2つの点が重なるところを見せる */
function whyCross(F: TwoFig, x: Rat, y: Rat, yn: string): Why {
  const X = qnum(x);
  return why('同じになる時が、なぜ交点なの？', `交点は、どちらの線の上にもある点。$x$ も $y$（${yn}）も、両方で同じになる。`, [
    { play: [X * 0.4, X * 0.75, X].map((t) => F.D.at(F.look(t, { xv: t === X ? x : undefined, now: ['A', 'B'], marks: t === X ? [mk(x, y, { yt: null, hot: true })] : [], alt: '同じ x での2つの高さを見くらべる' }))), ms: 1100, note: '同じ $x$ での高さの差が、だんだんちぢまって、交点で $0$ になる' },
  ], '交点の $x$ 座標と $y$ 座標の、どちらをきかれているかに気をつけよう。');
}
const crossOf = (A: Plan, B: Plan): Rat | null => (qeq(A.a, B.a) ? null : qdiv(qsub(B.b, A.b), qsub(A.a, B.a)));

/** 交点を求める手（方程式をつくる → 解く → 料金を求める） */
function crossSteps(b: Builder, F: TwoFig, s: { xn: string; u: string; yn: string }, A: Plan, B: Plan, x: Rat, o: { na: string; nb: string; label?: string }): Rat {
  const y = qadd(qmul(A.a, x), A.b);
  const E = new LinEq(lin(A.a, A.b), lin(B.a, B.b));
  const flatB = B.a.n === 0;
  const f1 = F.D.at(F.look(qnum(x), { xv: null, marks: [mk(x, y, { xt: '"？"', yt: null, hot: true })] }));
  b.add([eq(`#a{${lin(A.a, A.b)}}`, `#d{${lin(B.a, B.b)}}`)], {
    label: '同じになる時を式に',
    goal: `2つの${s.yn}が等しくなる $x$ を、方程式にする`,
    desc: `${o.na}の${s.yn}と、${o.nb}の${s.yn}を ＝ でむすぶ`,
    quiz: [
      ...choose(`2つの${s.yn}が同じになるのは、グラフのどこ？`, '2本の線が交わる点', [
        ['2本の線が、$y$ 軸とぶつかる点', `そこは、まだ使っていない時（$x=0$）の${s.yn}だよ`],
        ['線の右のはし', `同じ $x$ で、高さが同じになる所をさがそう`],
        ['$x$ 軸の上の点', `$x$ 軸の上は、${s.yn}が 0 円の所だよ`],
      ]),
      ...chooseVal('方程式は、どれ？', `$${lin(A.a, A.b)}=${lin(B.a, B.b)}$`, [
        A.b.n || B.b.n ? [`$${lin(A.a, Q(0))}=${flatB ? N(B.b) + '+' + N(A.b) : lin(B.a, Q(0))}$`, 'はじめにかかる代金も、式に入れよう'] : null,
        flatB ? null : [`$${lin(A.a, B.b)}=${lin(B.a, A.b)}$`, 'はじめにかかる代金が、入れかわっているよ'],
        [`$${lin(qadd(A.a, B.a), qadd(A.b, B.b))}=0$`, 'たすのではなく、2つが「等しい」という式にしよう'],
        [`$${lin(A.a, A.b)}=0$`, `それは、${s.yn}が 0 円になる時の式だよ`],
      ]),
    ],
    why: whyCross(F, x, y, s.yn),
    ...F.D.run(0, qnum(x), (t) => F.look(t, { xv: t === qnum(x) ? null : tick(t, F.u), now: ['A', 'B'], marks: t === qnum(x) ? [mk(x, y, { xt: '"？"', yt: null, noDot: true })] : [] })),
    fresh: true,
  });
  void f1;
  solveX(b, E, { label: o.label ?? '交点の x を求める', goal: '方程式を解いて、同じになる時を求める', done: F.D.at(F.look(qnum(x), { xv: x, marks: [mk(x, y, { yt: '"？"', hot: true })] })) });
  if (!flatB) {
    /* 計算しやすいほう（はじめの代金が無い、数が小さい）に入れる */
    const P = B.b.n === 0 || (A.b.n !== 0 && qnum(B.a) < qnum(A.a)) ? B : A,
      nm = P === A ? o.na : o.nb;
    const m = qmul(P.a, x);
    b.group({
      label: `その時の${s.yn}を求める`,
      goal: `$x=${N(x)}$ を、どちらかの式に入れる`,
      desc: `$x=${N(x)}$ のとき、どちらも $${N(y)}$ 円`,
      quiz: chooseVal(`$x=${N(x)}$ のときの${s.yn}は、いくら？`, `$${N(y)}$ 円`, [
        P.b.n ? [`$${N(m)}$ 円`, 'はじめにかかる代金も、たそう'] : null,
        [`$${N(qadd(y, P.a))}$ 円`, '1つ分多いよ。かけ算を見なおそう'],
        [`$${N(qmul(y, Q(2)))}$ 円`, '片方の式だけで計算すればいいよ'],
      ]),
    });
    b.step([ctr(`y=${N(P.a)}×#b{${N(x)}}${P.b.n ? `+${N(P.b)}` : ''}`)], { label: '式に入れる', desc: `${nm}の式 $y=${lin(P.a, P.b)}$ に入れる`, fresh: true, why: why('どちらの式に入れてもいいの？', '交点は、両方の線の上にある点。だから、どちらに入れても同じ値になる。', [{ lines: [ctr(`${N(A.a)}×${N(x)}${A.b.n ? `+${N(A.b)}` : ''}=${N(y)}`), ctr(`${N(B.a)}×${N(x)}${B.b.n ? `+${N(B.b)}` : ''}=${N(y)}`)], note: '計算しやすいほうに入れよう。もう一方は、たしかめに使える' }]) });
    b.step([ctr(`y=#c{${N(y)}}`)], { label: `${s.yn}が出た`, desc: P.b.n ? `$${N(m)}+${N(P.b)}=${N(y)}$` : `交点の $y$ 座標は $${N(y)}$`, fig: F.D.at(F.look(qnum(x), { xv: x, marks: [mk(x, y, { hot: true })] })) });
  }
  return y;
}
/** 左と右で、安いほうを読む手。low は x が大きいときに安いほう */
function sideSteps(b: Builder, F: TwoFig, s: { xn: string; u: string; yn: string }, x: Rat, y: Rat, low: 'A' | 'B', names: [string, string]): void {
  const hi = low === 'A' ? 'B' : 'A';
  const nm = (k: 'A' | 'B'): string => names[k === 'A' ? 0 : 1];
  const M = mk(x, y, { id: 'cr' });
  const band = (side: 0 | 1): Scene => {
    const x0 = side ? qnum(x) : 0,
      x1 = side ? F.X : qnum(x),
      m = (x0 + x1) / 2;
    const win = side ? low : hi;
    return F.D.at({ ...F.look(m, { xv: Q(Math.round(m * 10), 10), marks: [M], hot: [`${win}${side}`], dim: [`A${1 - side}`, `B${1 - side}`], alt: `交点の${side ? '右' : '左'}では、${nm(win)}の線のほうが下にある` }) });
  };
  b.group({
    label: 'どちらが安いかを読む',
    goal: '交点の左と右で、下にある線をくらべる',
    desc: `$x<${N(x)}$ なら ${nm(hi)}、$x>${N(x)}$ なら ${nm(low)}が安い`,
    quiz: choose(`$x$ が $${N(x)}$ より大きいとき、安いのはどちら？`, nm(low), [
      [nm(hi), `交点より右で、線が下にあるのはどちらかな`],
      ['どちらも同じ', `同じになるのは、$x=${N(x)}$ のときだけだよ`],
    ]),
  });
  b.step([ctr(`x<${N(x)}\u3000"→ ${nm(hi)}が安い"`)], {
    label: '交点より左',
    desc: `左では、${nm(hi)}の線が下。下にあるほうが、${s.yn}が安い`,
    fig: band(0),
    fresh: true,
    why: why('なぜ、交点で入れかわるの？', `1${s.u}ごとの代金（傾き）がちがうから。傾きの大きいほうが、だんだん追いこしていく。`, [{ play: [band(0), F.D.at(F.look(qnum(x), { xv: x, marks: [M] })), band(1)], ms: 1200, note: `はじめは ${nm(hi)}が下。交点のあとは、傾きの小さい ${nm(low)}が下になる` }], '下にある線のほうが「安い」。左と右を、逆にしないように。'),
  });
  b.step([ctr(`x>${N(x)}\u3000"→ ${nm(low)}が安い"`)], { label: '交点より右', desc: `右では、${nm(low)}の線が下`, fig: band(1) });
}

/* ---- fee ---- */

export interface Fee {
  s: Shop;
  A: Plan;
  B: Plan;
  from: boolean;
}
const planOf = (v: { f: any[] }, i: number, n: string, s: Shop): Plan => ({
  b: rNum(v.f[i], `${n} の${s.base}`, { min: 0, max: 200000 }),
  a: rNum(v.f[i + 1], `${n} の1${s.u}ごとの代金`, { min: 0, max: 100000 }),
});
const readPlans = (v: { f: any[] }, s: Shop): [Plan, Plan] => {
  const A = planOf(v, 0, 'A', s),
    B = planOf(v, 2, 'B', s);
  if (qeq(A.a, B.a) && qeq(A.b, B.b)) throw new UserError(`A と B が、まったく同じです。どちらかの数を変えてください`);
  const c = crossOf(A, B);
  if (c && qnum(c) > 5000) throw new UserError(`同じになるのが ${s.u === '年' ? '何千年もあと' : 'とても大きい数'}になって、グラフに入りません。数を見直してください`);
  if (c && c.n > 0 && qnum(c) < 0.05) throw new UserError('同じになる所が 0 に近すぎて、グラフで見分けられません。数を見直してください');
  return [A, B];
};
const planF = [
  { name: 'A のはじめの代金', ops: '', size: 'm' as const },
  { name: 'A の1つ分の代金', ops: '.', size: 's' as const },
  { name: 'B のはじめの代金', ops: '', size: 'm' as const },
  { name: 'B の1つ分の代金', ops: '.', size: 's' as const },
];
/** 交わらない（いつも片方が安い）とき */
function never(b: Builder, F: TwoFig, s: Shop, A: Plan, B: Plan, names: [string, string]): { win: string; same0: boolean } {
  const c = crossOf(A, B);
  const same0 = qeq(A.b, B.b);
  const lowA = same0 ? lt(A.a, B.a) : lt(A.b, B.b);
  const win = names[lowA ? 0 : 1],
    lose = names[lowA ? 1 : 0];
  const para = c === null;
  b.add([ctr(same0 ? `x=0\u3000"のときだけ同じ"` : para ? `"傾きが同じ → 交わらない"` : `"$x>0$ では交わらない"`.replace(/\$/g, ''))], {
    label: '2本の線をくらべる',
    goal: '交わる所があるかを、グラフで見る',
    desc: same0 ? `はじめの代金は同じ。1${s.u}でも使うと、${win}のほうが安い` : para ? `1${s.u}ごとの代金が同じだから、2本は平行。差は、ずっとちぢまらない` : `はじめも、1${s.u}ごとの代金も、${win}のほうが安い。差はひらくいっぽう`,
    quiz: choose('グラフから、何が分かる？', `いつも ${win}のほうが安い`, [
      ['使う量が多いと、入れかわる', '右へ行くと、2本の線は近づいているかな'],
      [`いつも ${lose}のほうが安い`, '下にある線のほうが、安いんだよ'],
    ]),
    why: why('なぜ、同じにならないの？', para ? '傾きが同じ直線は、平行。どこまで行っても交わらない。' : '高いほうが、もっと速く高くなっていくから。差はひらいていく。', [{ play: [0.1, 0.5, 1].map((k) => F.D.at(F.look(F.X * k, { now: ['A', 'B'] }))), ms: 1000, note: '2つの点の高さの差を、左から順に見てみよう' }]),
    ...F.D.run(0, F.X, (t) => F.look(t, { now: ['A', 'B'] })),
    fresh: true,
  });
  return { win, same0 };
}
export const feeMod: Mod<Fee> = {
  kind: {
    k: 'fee',
    name: '同じになる所',
    group: '料金をくらべる',
    sub: '2つのプラン・何回から得か',
    form: '場面：{a}\nA：はじめに {0} 円、1つ分 {1} 円\nB：はじめに {2} 円、1つ分 {3} 円\n{b}',
    f: planF,
    o: [shopOpt, { name: '求めるもの', items: [{ v: 'same', t: '同じになるのはいつ？' }, { v: 'from', t: '何回（何年）から安い？（整数）' }] }],
    ex: [vals('fee', [1000, 20, 2000, 10], ['call', 'same']), vals('fee', [0, 300, 1500, 100], ['gym', 'from']), vals('fee', [200, 1500, 1700, 1000], ['lamp', 'same']), vals('fee', [3000, 500, 5000, 200], ['print', 'from']), vals('fee', [80000, 12000, 110000, 6000], ['fridge', 'from']), vals('fee', [500, 20, 1000, 20], ['call', 'same'])],
    note: 'はじめの代金は、基本料金・年会費・値段など。使わなくてもかかるお金',
  },
  read(v) {
    const s = shopOf(rOpt(v, 0, SHOPS.map((x) => x.v))),
      from = rOpt(v, 1, ['same', 'from'] as const) === 'from';
    const [A, B] = readPlans(v, s);
    return { s, A, B, from };
  },
  text: ({ s, A, B }) => `${s.t}：A ${T(A.b)}円＋${T(A.a)}円ずつ、B ${T(B.b)}円＋${T(B.a)}円ずつ`,
  ask({ s, A, B, from }) {
    const c = crossOf(A, B),
      low = c && c.n > 0 ? (lt(A.a, B.a) ? s.a : s.b) : s.b;
    return { text: `${planText(s, s.a, A)}\n${planText(s, s.b, B)}\n${from ? `${low}のほうが安くなるのは、何${s.u}から？` : `${s.yn}が同じになるのは何${s.u}のとき？ また、どちらが安い？`}` };
  },
  start: ({ s }) => `2つの${s.yn}を、グラフでくらべる`,
  solve({ s, A, B, from }) {
    const x = crossOf(A, B),
      ok = !!x && x.n > 0;
    const F = twoFig(s, A, B, [ok ? x! : Q(10)], ok ? x : null, ['A', 'B']);
    const b = steps();
    b.start([], { label: 'かかるお金の図', goal: 'A と B の、お金のかかり方を見る', desc: `帯のこい所は、使わなくてもかかる${s.base}`, fig: F.D.at(F.look(0, { upto: { A: -1, B: -1 }, xv: Q(0) })) });
    planStep(b, F, s, 'A', A, s.a);
    planStep(b, F, s, 'B', B, s.b);
    const names: [string, string] = [s.a, s.b];
    if (!ok) {
      const r = never(b, F, s, A, B, names);
      return b.done({
        answer: r.same0 ? `同じなのは 0 ${s.u}のときだけ。使うなら、いつも **${r.win}** が安い` : `同じになることはない。いつも **${r.win}** が安い`,
        check: `たとえば $x=10$ なら、A は $${N(qadd(qmul(A.a, Q(10)), A.b))}$ 円、B は $${N(qadd(qmul(B.a, Q(10)), B.b))}$ 円。`,
        doneGoal: '2つの料金をくらべられた！',
      });
    }
    const y = crossSteps(b, F, s, A, B, x!, { na: 'A ', nb: 'B ' });
    const low = lt(A.a, B.a) ? 'A' : 'B',
      nLow = low === 'A' ? s.a : s.b,
      nHi = low === 'A' ? s.b : s.a;
    sideSteps(b, F, s, x!, y, low, names);
    if (!from) {
      const other = (p: Plan): string => `$${N(p.a)}×${N(x!)}${p.b.n ? `+${N(p.b)}` : ''}=${N(y)}$`;
      return b.done({
        answer: `**$${N(x!)}$ ${s.u}**のとき、どちらも $${N(y)}$ 円。それより少なければ **${nHi}**、多ければ **${nLow}**が安い`,
        check: `A は ${other(A)}、B は ${other(B)}。同じになる！`,
        doneGoal: '2つの料金をくらべられた！',
      });
    }
    /* 何回から：交点より大きい、いちばん小さい整数 */
    const n = Math.floor(qnum(x!) + 1e-9) + 1,
      whole = x!.d === 1;
    const at2 = (p: Plan, k: number): Rat => qadd(qmul(p.a, Q(k)), p.b);
    const L = low === 'A' ? A : B,
      H = low === 'A' ? B : A;
    b.add([ctr(`x>${whole ? N(x!) : `${N(x!)}`}\u3000"→"\u3000${n}"${s.u}から"`)], {
      label: '整数になおす',
      goal: `$x>${N(x!)}$ に合う、いちばん小さい整数をさがす`,
      desc: whole ? `$${N(x!)}$ ${s.u}では、まだ同じ。安くなるのは、その次の $${n}$ ${s.u}から` : `$${N(x!)}$ は、$${n - 1}$ と $${n}$ の間。$${n - 1}$ ${s.u}ではまだ高いので、$${n}$ ${s.u}から`,
      quiz: choose(`${nLow}のほうが安くなるのは、何${s.u}から？`, `$${n}$ ${s.u}から`, [
        n - 1 > 0 ? [`$${n - 1}$ ${s.u}から`, whole ? `$${n - 1}$ ${s.u}では、どちらも同じ${s.yn}だよ` : `$${n - 1}$ ${s.u}は、まだ交点の左だよ`] : null,
        [`$${n + 1}$ ${s.u}から`, `その1つ前でも、もう安くなっていないかな`],
      ]),
      why: why('整数には、どうなおすの？', `交点の前と後の整数で、ほんとうに${s.yn}をくらべてみればよい。`, [
        { lines: [ctr(`"${n - 1}${s.u}：A "${N(at2(A, n - 1))}"円、B "${N(at2(B, n - 1))}"円"`), ctr(`"${n}${s.u}：A "${N(at2(A, n))}"円、B "${N(at2(B, n))}"円"`)], note: `$${n}$ ${s.u}で、はじめて ${nLow}のほうが安くなる` },
      ], '四捨五入ではないよ。「安くなる」のは、交点より右の整数から。'),
      fig: F.D.at(F.look(n, { xv: Q(n), marks: [mk(x!, y, { id: 'cr' }), mk(Q(n), at2(L, n), { yt: null, hot: true })], hot: [`${low}1`] })),
      fresh: true,
    });
    return b.done({
      answer: `**$${n}$ ${s.u}から**、${nLow}のほうが安い`,
      check: `$${n}$ ${s.u}のとき、${nLow}は $${N(at2(L, n))}$ 円、${nHi}は $${N(at2(H, n))}$ 円。たしかに ${nLow}が安い！`,
      doneGoal: '何回から得かが分かった！'.replace('何回', `何${s.u}`),
    });
  },
};

/* ---- feeat ---- */

export interface FeeAt {
  s: Shop;
  A: Plan;
  B: Plan;
  x: Rat;
}
export const feeatMod: Mod<FeeAt> = {
  kind: {
    k: 'feeat',
    name: '使う量がきまっている',
    group: '料金をくらべる',
    sub: 'どちらが何円安いか',
    form: '場面：{a}\nA：はじめに {0} 円、1つ分 {1} 円\nB：はじめに {2} 円、1つ分 {3} 円\n{4} だけ使うと、どちらが何円安い？',
    f: [...planF, { name: '使う量', ops: '.', size: 's' }],
    o: [shopOpt],
    ex: [vals('feeat', [1000, 20, 2000, 10, 150], ['call']), vals('feeat', [0, 300, 1500, 100, 5], ['gym']), vals('feeat', [3000, 500, 5000, 200, 20], ['print'])],
  },
  read(v) {
    const s = shopOf(rOpt(v, 0, SHOPS.map((x) => x.v)));
    const [A, B] = readPlans(v, s);
    const x = rNum(v.f[4], '使う量', { pos: true, max: 5000, int: s.int });
    return { s, A, B, x };
  },
  text: ({ s, A, B, x }) => `${s.t}（${T(x)}${s.u}）：A ${T(A.b)}円＋${T(A.a)}円、B ${T(B.b)}円＋${T(B.a)}円`,
  ask: ({ s, A, B, x }) => ({ text: `${planText(s, s.a, A)}\n${planText(s, s.b, B)}\n${s.use(`$${N(x)}$`)}、どちらが何円安い？` }),
  start: ({ s }) => `どちらの${s.yn}が安いかを調べる`,
  solve({ s, A, B, x }) {
    const c = crossOf(A, B);
    const near = c && c.n > 0 && qnum(c) < qnum(x) * 3 ? c : null;
    const F = twoFig(s, A, B, [x, ...(near ? [near] : [])], near, ['A', 'B']);
    const b = steps();
    b.start([], { label: 'かかるお金の図', goal: 'A と B の、お金のかかり方を見る', desc: `帯のこい所は、使わなくてもかかる${s.base}`, fig: F.D.at(F.look(0, { upto: { A: -1, B: -1 }, xv: Q(0) })) });
    planStep(b, F, s, 'A', A, s.a);
    planStep(b, F, s, 'B', B, s.b);
    const ya = qadd(qmul(A.a, x), A.b),
      yb = qadd(qmul(B.a, x), B.b);
    const calcs: ['A' | 'B', Plan, Rat, string][] = [
      ['A', A, ya, s.a],
      ['B', B, yb, s.b],
    ];
    calcs.forEach(([k, p, y], i) => {
      const m = qmul(p.a, x);
      b.group({
        label: `${k} の${s.yn}を計算する`,
        goal: `${k} の式に、$x=${N(x)}$ を入れる`,
        desc: `${k} は $${N(y)}$ 円`,
        ...(i === 0
          ? {
              quiz: chooseVal(`${s.use(`$${N(x)}$`)}の、${k} の${s.yn}は？`, `$${N(y)}$ 円`, [
                p.b.n && p.a.n ? [`$${N(m)}$ 円`, `${s.base}も、たそう`] : null,
                [`$${N(qadd(y, qadd(p.a, Q(p.a.n ? 0 : 100))))}$ 円`, 'かけ算を、もう一度たしかめよう'],
                p.b.n ? [`$${N(qmul(qadd(p.a, p.b), x))}$ 円`, `${s.base}は、1回だけだよ`] : null,
              ]),
            }
          : {}),
      });
      b.step([ctr(`y=${N(p.a)}×#b{${N(x)}}${p.b.n ? `+${N(p.b)}` : ''}`)], { label: '式に入れる', desc: `$x$ に $${N(x)}$ を入れる`, fresh: true, ...(i === 0 ? { why: why('グラフでは、どこを見ているの？', `$x=${N(x)}$ のたての線の上で、それぞれの高さをくらべている。`, [{ fig: F.D.at(F.look(qnum(x), { xv: x, marks: [mk(x, ya, { yt: null }), mk(x, yb, { yt: null })] })), note: '2つの点の高さが、それぞれの代金' }]) } : { why: why('A と同じようにしていいの？', 'くらべるときは、同じ $x$ を入れる。使う量をそろえるから、くらべられる。', [{ text: `どちらも $x=${N(x)}$ を入れて、$y$ の大きさをくらべる。` }]) }) });
      b.step([ctr(`y=#c{${N(y)}}`)], { label: `${s.yn}が出た`, desc: p.b.n ? `$${N(m)}+${N(p.b)}=${N(y)}$` : `${k} の${s.yn}は ${yen(y)}`, fig: F.D.at(F.look(qnum(x), { xv: x, marks: calcs.slice(0, i + 1).map(([q, , z]) => mk(x, z, { id: `at${q}`, pen: q === 'A' ? 'a' : 'd', hot: q === k })) })) });
    });
    const d = qsub(ya, yb),
      win = d.n < 0 ? s.a : s.b,
      ad = Q(Math.abs(d.n), d.d);
    const big = d.n < 0 ? yb : ya,
      sml = d.n < 0 ? ya : yb;
    if (d.n === 0) {
      b.add([ctr(`${N(ya)}=${N(yb)}`)], { label: '2つをくらべる', goal: 'どちらが安いかを読む', desc: `ちょうど交点。どちらも同じ${s.yn}`, quiz: choose('どちらが安い？', '同じ', [[s.a, '2つの数を、見くらべよう'], [s.b, '2つの数を、見くらべよう']]), why: whyCross(F, x, ya, s.yn), fresh: true });
      return b.done({ answer: `**どちらも同じ**（$${N(ya)}$ 円）`, check: `$x=${N(x)}$ は、2本の線の交点。`, doneGoal: '2つの料金をくらべられた！' });
    }
    b.add([ctr(`${N(big)}-${N(sml)}=${N(ad)}`)], {
      label: '差を求める',
      goal: 'どちらが、何円安いかを答える',
      desc: `安いのは ${win}。差は $${N(ad)}$ 円`,
      quiz: choose(`$x=${N(x)}$ で、安いのはどちら？`, win, [[d.n < 0 ? s.b : s.a, '線が下にあるのは、どちらかな'], ['どちらも同じ', '2つの点の高さは、ちがっているよ']]),
      why: why('いつも、こちらが安いの？', c && c.n > 0 ? `使う量で変わる。$x=${N(c)}$ をさかいに、安いほうが入れかわる。` : 'この2つは、使う量が変わっても入れかわらない。', [{ play: [0.15, 0.55, 1].map((k) => F.D.at(F.look(F.X * k, { now: ['A', 'B'] }))), ms: 1000, note: '下にある線のほうが安い' }]),
      fresh: true,
    });
    const u = lt(A.a, B.a) ? s.a : s.b;
    return b.done({
      answer: `**${win}**のほうが **$${N(ad)}$ 円**安い`,
      check: c && c.n > 0 ? `同じになるのは $x=${N(c)}$。$x=${N(x)}$ はその${lt(x, c) ? `左だから、${u === s.a ? s.b : s.a}` : `右だから、${u}`}が安い。合っている！` : `はじめの代金の差は $${N(Q(Math.abs(qsub(A.b, B.b).n)))}$ 円、1${s.u}ごとの差は $${N(qsub(lt(A.a, B.a) ? B.a : A.a, lt(A.a, B.a) ? A.a : B.a))}$ 円。向きも合っている。`,
      doneGoal: '2つの料金をくらべられた！',
    });
  },
};

/* ---- free ---- */

/** 使った量の帯：定額の分と、こえた分 */
function freePic(t: number, k: number, X: number, x: Rat | null, base: Rat, over: boolean): El[] {
  const L = 14,
    W = PW - 28,
    z = W / X;
  const a = Math.min(t, k),
    m = Math.max(0, t - k);
  return [
    txt('usx', at(L, 10), x === null ? `"？ GB"` : `"使った量 ${T(x)} GB"`, { size: 14, pen: 'b', bold: true, anchor: 'l', enter: 'none' }),
    boxAt('ub0', L, 22, W, 24, { pen: 'g', w: 1.2, fill: 0.04, enter: 'none' }),
    boxAt('ub1', L, 22, Math.max(0.01, a * z), 24, { pen: 'a', fill: 0.35, w: 1.4, enter: 'none' }),
    boxAt('ub2', L + k * z, 22, Math.max(0.01, m * z), 24, { pen: 'e', fill: 0.3, w: 1.4, enter: 'none', ...(m > 0 ? {} : { o: 0 }) }),
    seg('ubk', at(L + k * z, 18), at(L + k * z, 50), { pen: 'k', w: 2, enter: 'none' }),
    txt('ubt', at(L + (k * z) / 2, 60), `"ここまで ${T(base)}円"`, { size: 12, pen: 'a', enter: 'none' }),
    ...(over && k * z < W - 60 ? [txt('ubo', at(L + (k * z + W) / 2, 60), '"こえた分"', { size: 12, pen: 'e', enter: 'none' })] : []),
  ].map((e) => {
    if (e.id !== 'ubt') return e;
    /* 左や右のはしから、はみ出さないように寄せる */
    const w = wOf(`"ここまで ${T(base)}円"`, 12) / 2 + 2;
    return { ...e, p: at(Math.min(PW - w, Math.max(w, L + (k * z) / 2)), 60) } as El;
  });
}
interface FreeP {
  base: Rat;
  k: Rat;
  p: Rat;
}
function freeCtx(b: Builder, { base, k, p }: FreeP, end: Rat, top: Rat, flat: Rat | null): { c: Ctx; F: TwoFig } {
  const pcs: Pc[] = [
    { a: Q(0), b: base, x0: Q(0), x1: k },
    { a: p, b: qsub(base, qmul(p, k)), x0: k, x1: end, open: true },
  ];
  const X = qnum(end);
  const B: Pc[] = flat ? [{ a: Q(0), b: flat, x0: Q(0), x1: end }] : [];
  const D = new Duo({ H: 68, X, Y: Math.max(qnum(top), qnum(yAt(pcs[1], end))), xName: '使った量"（GB）"', yName: '料金"（円）"', curves: [{ id: 'A', pen: 'a', pcs, ...(flat ? { name: 'A' } : {}) }, ...(flat ? [{ id: 'B', pen: 'd' as const, pcs: B, name: 'B' }] : [])], wide: [N(base), N(top)] });
  const u = D.g.sx;
  const look = (t: number, l: Partial<Look> = {}): Look => ({ t, alt: '使った量の帯と、料金のグラフ', ...l, pic: freePic(t, qnum(k), X, l.xv === undefined ? tick(t, u) : l.xv, base, (l.upto?.A ?? Infinity) > qnum(k)) });
  const c: Ctx = { b, D, id: 'A', pcs, names: ['定額の間', 'こえたあと'], when: (n) => `${n} GB 使ったとき`, yn: '料金', uy: '円', look };
  return { c, F: { D, look, A: pcs, B, X, u } };
}
/** 定額の間 → こえたあと、の2つの式をつくる */
function freeLines(c: Ctx, { base, k, p }: FreeP, keep: Partial<Look> = {}): void {
  const { b, D, look } = c;
  const kk = qnum(k),
    off = keep.upto ?? {};
  b.add([ctr(`y=${N(base)}\u3000(0≦x≦${N(k)})`)], {
    label: '定額の間の式',
    goal: `$${N(k)}$ GB までの料金を、式にする`,
    desc: `$${N(k)}$ GB までは、いくら使っても ${yen(base)}。グラフは水平になる`,
    quiz: chooseVal(`$x$ が $0$ から $${N(k)}$ までの間、$y$ を表す式は？`, `$y=${N(base)}$`, [
      [`$y=${lin(base, Q(0))}$`, '使った量が増えても、料金は変わらないよ'],
      [`$y=${lin(p, base)}$`, `1 GB ごとに ${yen(p)}ずつ増えるのは、こえたあとだよ`],
      [`$y=${lin(p, Q(0))}$`, `こえるまでは、${yen(base)}だけですむよ`],
    ]),
    why: why('なぜ、水平な線になるの？', '使った量 $x$ が増えても、料金 $y$ が変わらないから。', [{ play: [0, 0.5, 1].map((j) => D.at(look(kk * j, { now: ['A'], upto: { ...off, A: kk } }))), ms: 900, note: `点は右へ動くけれど、高さは $${N(base)}$ のまま` }]),
    ...D.run(0, kk, (t) => look(t, { upto: { ...off, A: t }, now: ['A'], marks: [mk(Q(0), base)] })),
  });
  lineThrough(c, 1, {
    label: 'こえたあとの式',
    goal: `$${N(k)}$ GB をこえたあとの料金を、式にする`,
    aDesc: `こえた分は、1 GB ごとに ${yen(p)}。だから傾きは $${N(p)}$`,
    pDesc: `ちょうど $${N(k)}$ GB のときは、まだ ${yen(base)}。点 $(${N(k)}, ${N(base)})$ を通る`,
    q: 'こえたあとの式は、どれ？',
    ng: [[`$y=${lin(p, base)}$`, `それだと、はじめの 1 GB からお金が増えてしまうよ`]],
    why: why('なぜ、ここで式が変わるの？', `$${N(k)}$ GB のさかい目で、お金の増え方が変わるから。折れ目は「変わり方が変わる所」。`, [
      { play: [0.5, 1, 1.4].map((j) => D.at(look(Math.min(kk * j, qnum(c.pcs[1].x1)), { now: ['A'], upto: { ...off }, marks: [mk(k, base, { id: 'fd' })] }))), ms: 1000, note: `$${N(k)}$ GB までは水平。こえると、1 GB で $${N(p)}$ 円ずつ上がる` },
    ]),
    keep,
  });
}
export interface Free extends FreeP {
  v: Rat;
  askX: boolean;
}
const freeF = [
  { name: '定額の量', ops: '.', size: 's' as const },
  { name: '定額の料金', ops: '', size: 'm' as const },
  { name: 'こえた 1 GB の料金', ops: '.', size: 's' as const },
];
const readFree = (v: { f: any[] }): FreeP => ({
  k: rNum(v.f[0], '定額の量', { pos: true, max: 1000 }),
  base: rNum(v.f[1], '定額の料金', { min: 0, max: 100000 }),
  p: rNum(v.f[2], 'こえた 1 GB の料金', { pos: true, max: 20000 }),
});
export const freeMod: Mod<Free> = {
  kind: {
    k: 'free',
    name: '定額をこえると増える',
    group: '料金をくらべる',
    sub: 'とちゅうから増える料金',
    form: '{0} GB まで {1} 円。\nこえると、1 GB ごとに {2} 円ずつ増える。\n{a}\n使った量（GB）か料金（円）：{3}',
    f: [...freeF, { name: '使った量か料金', ops: '.', size: 'm' }],
    o: [{ name: '求めるもの', items: [{ v: 'y', t: 'その量を使ったときの料金' }, { v: 'x', t: 'その料金になるのは何 GB' }] }],
    ex: [vals('free', [5, 2000, 300, 8], ['y']), vals('free', [3, 1500, 500, 4000], ['x']), vals('free', [10, 3000, 200, 6], ['y']), vals('free', [5, 2000, 300, 2000], ['x'])],
  },
  read(v) {
    const f = readFree(v),
      askX = rOpt(v, 0, ['y', 'x'] as const) === 'x';
    const q = rNum(v.f[3], askX ? '料金' : '使った量', { min: 0, max: 1000000 });
    if (askX && lt(q, f.base)) throw new UserError(`使わなくても ${T(f.base)} 円かかります。それ以上の料金にしてください`);
    const x = askX ? qadd(f.k, qdiv(qsub(q, f.base), f.p)) : q;
    if (qnum(x) > qnum(f.k) * 40) throw new UserError('使った量が大きすぎて、図に入りません。小さい数にしてください');
    return { ...f, v: q, askX };
  },
  text: ({ k, base, p }) => `${T(k)}GBまで${T(base)}円、こえると1GBごとに${T(p)}円`,
  ask: ({ k, base, p, v, askX }) => ({ text: `データを使う料金は、$${N(k)}$ GB まで ${yen(base)}。それをこえると、1 GB ごとに ${yen(p)}ずつ増える。\n${askX ? `料金が ${yen(v)}になるのは、何 GB 使ったとき？` : `$${N(v)}$ GB 使ったときの料金は？`}` }),
  start: () => 'とちゅうで増え方が変わる料金を、式とグラフにする',
  solve(P) {
    const { k, base, p, v, askX } = P;
    const x = askX ? qadd(k, qdiv(qsub(v, base), p)) : v;
    const y = askX ? v : le(x, k) ? base : qadd(base, qmul(p, qsub(x, k)));
    const b = steps();
    const far = Math.max(qnum(x) * 1.15, qnum(k) * 1.6);
    const { c } = freeCtx(b, P, far < 5 ? Q(Math.ceil(far * 10), 10) : Q(Math.ceil(far)), y, null);
    b.start([], { label: '料金のしくみ', goal: '使った量と料金の、しくみを見る', desc: `$${N(k)}$ GB までは定額。こえた分だけ、お金が増える`, fig: c.D.at(c.look(0, { upto: { A: -1 }, xv: Q(0) })) });
    freeLines(c, P);
    if (askX) {
      const h = useWhen(c, y, { goal: `$y=${N(y)}$ を入れて、$x$ を求める` });
      if (h.flat) return b.done({ answer: `**$0$ GB から $${N(k)}$ GB まで**の間、ずっと ${yen(y)}`, check: `$${N(k)}$ GB を少しでもこえると、$${N(base)}$ 円より高くなる。`, doneGoal: '料金のしくみが読めた！' });
      return b.done({ answer: `**$${N(x)}$ GB**（$x=${N(x)}$）`, check: checkFrom(c, x), doneGoal: '料金のしくみが読めた！' });
    }
    useAt(c, x, { goal: `$x=${N(x)}$ を入れて、料金を求める` });
    return b.done({ answer: `**$${N(y)}$ 円**（$y=${N(y)}$）`, check: checkFrom(c, x), doneGoal: '料金のしくみが読めた！' });
  },
};

/* ---- cap ---- */

export interface Cap extends FreeP {
  m: Rat;
}
export const capMod: Mod<Cap> = {
  kind: {
    k: 'cap',
    name: '使い放題とくらべる',
    group: '料金をくらべる',
    sub: 'こえると増える・いつでも同じ',
    form: 'A：{0} GB まで {1} 円。\nこえると、1 GB ごとに {2} 円ずつ増える。\nB：いくら使っても {3} 円。\n同じ料金になるのは何 GB のとき？',
    f: [...freeF, { name: '使い放題の料金', ops: '', size: 'm' }],
    ex: [vals('cap', [5, 2000, 300, 3500]), vals('cap', [3, 1500, 500, 4000]), vals('cap', [10, 3000, 250, 2500])],
  },
  read(v) {
    const f = readFree(v),
      m = rNum(v.f[3], '使い放題の料金', { pos: true, max: 200000 });
    const x = qadd(f.k, qdiv(qsub(m, f.base), f.p));
    if (qnum(x) > qnum(f.k) * 40) throw new UserError('同じになる量が大きすぎて、図に入りません。数を見直してください');
    return { ...f, m };
  },
  text: ({ k, base, p, m }) => `${T(k)}GBまで${T(base)}円（こえると${T(p)}円ずつ）と、使い放題${T(m)}円`,
  ask: ({ k, base, p, m }) => ({ text: `A プラン：$${N(k)}$ GB まで ${yen(base)}。こえると、1 GB ごとに ${yen(p)}ずつ増える。\nB プラン：いくら使っても ${yen(m)}。\n料金が同じになるのは何 GB のとき？ また、どちらが安い？` }),
  start: () => '2つの料金を、グラフでくらべる',
  solve(P) {
    const { k, base, p, m } = P;
    const cross = lt(base, m);
    const x = cross ? qadd(k, qdiv(qsub(m, base), p)) : k;
    const b = steps();
    const far = Math.max(qnum(x) * 1.4, qnum(k) * 1.6);
    const { c, F } = freeCtx(b, P, far < 5 ? Q(Math.ceil(far * 10), 10) : Q(Math.ceil(far)), m, m);
    const { D, look } = c;
    b.start([], { label: '料金のしくみ', goal: '2つのプランの、しくみを見る', desc: `A は、$${N(k)}$ GB をこえた分だけ増える。B は、いつも同じ`, fig: D.at(look(0, { upto: { A: -1, B: -1 }, xv: Q(0) })) });
    freeLines(c, P, { upto: { B: -1 } });
    b.add([ctr(`y=#d{${N(m)}}`)], {
      label: 'B の式',
      goal: 'B の料金を、式とグラフにする',
      desc: `いくら使っても ${yen(m)}。水平な線になる`,
      quiz: chooseVal('B の料金を表す式は、どれ？', `$y=${N(m)}$`, [
        [`$y=${lin(m, Q(0))}$`, '使った量に、かけ算はしないよ'],
        [`$y=${lin(p, m)}$`, 'B は、使っても増えないよ'],
        [`$x=${N(m)}$`, '料金は $y$ のほうだよ'],
      ]),
      why: why('使い放題は、どんなグラフ？', '$x$ がどんな値でも、$y$ は同じ。だから、水平な線になる。', [{ play: [0, 0.5, 1].map((j) => D.at(look(F.X * j, { now: ['B'] }))), ms: 900, note: `点は右へ動くけれど、高さは $${N(m)}$ のまま` }]),
      ...D.run(0, F.X, (t) => look(t, { upto: { B: t }, now: ['B'], marks: [mk(Q(0), m)] })),
      fresh: true,
    });
    if (!cross) {
      const same = qeq(base, m);
      b.add([ctr(same ? `0≦x≦${N(k)}\u3000"で同じ"` : `${N(m)}<${N(base)}`)], {
        label: '2本の線をくらべる',
        goal: '交わる所があるかを、グラフで見る',
        desc: same ? `$${N(k)}$ GB までは、2本の線が重なっている。こえると、A のほうが高い` : `A は、使わなくても ${yen(base)}。B のほうが、はじめからずっと安い`,
        quiz: choose('グラフから、何が分かる？', same ? `$${N(k)}$ GB までは同じで、こえると B が安い` : 'いつも B のほうが安い', [
          ['いつも A のほうが安い', '下にある線のほうが、安いんだよ'],
          ['たくさん使うと、A が安くなる', 'こえると、A の線は上がっていくよ'],
        ]),
        why: why('線のどこを見ればいいの？', '同じ $x$ で、下にある線のほうが安い。', [{ play: [0.2, 0.6, 1].map((j) => D.at(look(F.X * j, { now: ['A', 'B'] }))), ms: 1000, note: '2つの点の高さを、左から順に見くらべよう' }]),
        ...D.run(0, F.X, (t) => look(t, { now: ['A', 'B'] })),
        fresh: true,
      });
      return b.done({ answer: same ? `**$${N(k)}$ GB まで**は、ずっと同じ。それより多いと **B プラン**が安い` : '同じになることはない。いつも **B プラン**が安い', check: `$${N(qadd(k, Q(1)))}$ GB なら、A は $${N(qadd(base, p))}$ 円、B は $${N(m)}$ 円。`, doneGoal: '2つの料金をくらべられた！' });
    }
    const A2: Plan = { a: p, b: c.pcs[1].b };
    crossSteps(b, F, { xn: '使った量', u: 'GB', yn: '料金' }, A2, { a: Q(0), b: m }, x, { na: 'A の「こえたあと」', nb: 'B ' });
    const M = mk(x, m, { id: 'cr' });
    const side = (r: 0 | 1): Scene => {
      /* 帯の数字と点の場所が合うように、なるべくきりのよい量で止める */
      const mid = r ? (qnum(x) + F.X) / 2 : qnum(x) / 2,
        rd = r ? Math.floor(mid) : Math.ceil(mid),
        t = r ? (rd > qnum(x) ? rd : mid) : rd < qnum(x) ? rd : mid;
      return D.at(look(t, { xv: Q(Math.round(t * 100), 100), marks: [M], hot: r ? ['B0'] : ['A0', 'A1'], now: ['A', 'B'] }));
    };
    b.group({
      label: 'どちらが安いかを読む',
      goal: '交点の左と右で、下にある線をくらべる',
      desc: `$x<${N(x)}$ なら A プラン、$x>${N(x)}$ なら B プランが安い`,
      quiz: choose(`$${N(x)}$ GB より多く使う人は、どちらを選ぶと安い？`, 'B プラン', [['A プラン', '交点より右で、下にある線はどちらかな'], ['どちらも同じ', `同じなのは $${N(x)}$ GB のときだけだよ`]]),
    });
    b.step([ctr(`x<${N(x)}\u3000"→ A プランが安い"`)], { label: '交点より左', desc: '左では、A の線が下', fig: side(0), fresh: true, why: why('どうして、右では B が安いの？', '右へ行くほど、A の線は上がっていく。B は、ずっと同じ高さのまま。', [{ play: [side(0), D.at(look(qnum(x), { xv: x, marks: [M] })), side(1)], ms: 1100, note: '交点をさかいに、下にある線が入れかわる' }]) });
    b.step([ctr(`x>${N(x)}\u3000"→ B プランが安い"`)], { label: '交点より右', desc: '右では、B の線が下', fig: side(1) });
    return b.done({
      answer: `**$${N(x)}$ GB**のとき同じ。それより少なければ **A**、多ければ **B** が安い`,
      check: `A は、こえた $${N(qsub(x, k))}$ GB 分で $${N(p)}×${N(qsub(x, k))}=${N(qsub(m, base))}$ 円ふえて、$${N(base)}+${N(qsub(m, base))}=${N(m)}$ 円。B と同じ！`,
      doneGoal: '2つの料金をくらべられた！',
    });
  },
};
void qneg;
void say;
export type { Ng };

/* ---- まとめの動かす図 ---- */

/** 2つのプランのグラフ。基本料金（切片）と、1分の代金（傾き）を変えられる */
export function feeLab(A: [base: number, per: number], B: [base: number, per: number]): { scene: Scene; say: string } {
  const pc = (p: [number, number]): Pc[] => [{ a: Q(p[1]), b: Q(p[0]), x0: Q(0), x1: Q(200) }];
  const D = new Duo({ H: 2, gh: 170, X: 200, Y: 8000, xName: '通話時間"（分）"', yName: '料金"（円）"', curves: [{ id: 'A', pen: 'a', pcs: pc(A), name: 'A' }, { id: 'B', pen: 'd', pcs: pc(B), name: 'B' }], wide: ['8000'] });
  const c = crossOf({ a: Q(A[1]), b: Q(A[0]) }, { a: Q(B[1]), b: Q(B[0]) });
  const inside = !!c && c.n > 0 && qnum(c) <= 200;
  const y = c ? qadd(qmul(Q(A[1]), c), Q(A[0])) : Q(0);
  const f = (p: [number, number]): string => `$y=${lin(Q(p[1]), Q(p[0]))}$`;
  const low = (p: [number, number], q: [number, number]): string => (p[1] > q[1] ? 'A' : 'B');
  return {
    scene: D.at({ alt: '2つの料金プランのグラフ', marks: inside ? [mk(c!, y, { hot: true })] : [] }),
    say: `A：${f(A)}、B：${f(B)}。${
      A[0] === B[0] && A[1] === B[1]
        ? '2つは、まったく同じプラン'
        : inside
          ? `$${N(c!)}$ 分で同じ料金。それより長いと、${low(A, B) === 'A' ? 'B' : 'A'} が安い`
          : A[1] === B[1]
            ? '傾きが同じだから、2本の線は平行。交わらない'
            : c && c.n === 0
              ? `はじめの料金が同じ。少しでも使うと、${A[1] < B[1] ? 'A' : 'B'} が安い`
              : 'この図の中では、2本の線は交わらない'
    }`,
  };
}
