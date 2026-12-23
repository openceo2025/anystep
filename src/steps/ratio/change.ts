/* 比が変わる問題：加える・移す・両方から使うと比が変わる（はじめの量を求める／動かした量を求める／何年後）と、
 * 2つの比をつなぐ問題（A:B と B:C から A:B:C） */
import { Q, gcd, lcm, qadd, qdiv, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import { bars, sheet, type BarPart, type BarSpan } from '../../figure/story.ts';
import { choose, why, type Ng } from '../../kit/build.ts';
import { ctr, eq as eqL } from '../../kit/line.ts';
import { until, type Tools } from '../../kit/rng.ts';
import { Story } from '../../kit/story.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import type { Pen } from '../../math/m.ts';
import { coefMx } from '../../math/num.ts';
import { countName, nan, tsu, K, X, askProp, bd, isCount, nd, num, propMx, rPart, rPos, rootOf, simplest, sp, td, valAt, withU, type Lin, type Prop, type Word } from './base.ts';
import { altOf } from './figs.ts';
import { solveProp } from './prop.ts';
import { splitFig } from './split.ts';

/* ==== 場面と、変え方 ==== */

type OpK = 'adda' | 'suba' | 'move' | 'both' | 'use';
/** 変え方：前の量・後ろの量に、動かした量の何倍をたすか */
const SIGN: Record<OpK, readonly [number, number]> = { adda: [1, 0], suba: [-1, 0], move: [-1, 1], both: [1, 1], use: [-1, -1] };
const OPS: { v: OpK; t: string }[] = [
  { v: 'adda', t: '前のほうに加える' },
  { v: 'suba', t: '前のほうから減らす' },
  { v: 'move', t: '前から後ろへ移す' },
  { v: 'both', t: '両方に加える' },
  { v: 'use', t: '両方から減らす' },
];
const opKeys = OPS.map((o) => o.v);
interface Scn {
  t: string;
  a: string;
  b: string;
  u: string;
  /** 「兄と弟の、持っているお金」 */
  q: string;
  /** k は「300 円」の数の所 */
  say: Record<OpK, (k: string) => string>;
  /** 動かした量が分からないときの言い方 */
  some: Record<OpK, string>;
  /** 動かした量の名前 */
  what: Record<OpK, string>;
}
const SCN: Record<'money' | 'water' | 'ball', Scn> = {
  money: {
    t: '兄と弟のお金（円）',
    a: '兄',
    b: '弟',
    u: '円',
    q: '兄と弟の、持っているお金',
    say: { adda: (k) => `兄が ${k} 円もらう`, suba: (k) => `兄が ${k} 円使う`, move: (k) => `兄が弟に ${k} 円わたす`, both: (k) => `2人とも ${k} 円ずつもらう`, use: (k) => `2人とも ${k} 円ずつ使う` },
    some: { adda: '兄が何円かもらう', suba: '兄が何円か使う', move: '兄が弟に何円かわたす', both: '2人とも同じ金額をもらう', use: '2人とも同じ金額を使う' },
    what: { adda: '兄がもらったお金', suba: '兄が使ったお金', move: '兄がわたしたお金', both: '1人がもらったお金', use: '1人が使ったお金' },
  },
  water: {
    t: '水そう A と B の水（L）',
    a: 'A',
    b: 'B',
    u: 'L',
    q: '2つの水そう A、B に入っている水の量',
    say: { adda: (k) => `A に水を ${k} L 加える`, suba: (k) => `A から水を ${k} L ぬく`, move: (k) => `A から B へ水を ${k} L 移す`, both: (k) => `両方に水を ${k} L ずつ加える`, use: (k) => `両方から水を ${k} L ずつぬく` },
    some: { adda: 'A に水を何 L か加える', suba: 'A から水を何 L かぬく', move: 'A から B へ水を何 L か移す', both: '両方に同じ量の水を加える', use: '両方から同じ量の水をぬく' },
    what: { adda: '加えた水の量', suba: 'ぬいた水の量', move: '移した水の量', both: '1つに加えた水の量', use: '1つからぬいた水の量' },
  },
  ball: {
    t: '箱 A と B の玉（個）',
    a: 'A',
    b: 'B',
    u: '個',
    q: '2つの箱 A、B に入っている玉の数',
    say: { adda: (k) => `A に玉を ${k} 個入れる`, suba: (k) => `A から玉を ${k} 個出す`, move: (k) => `A から B へ玉を ${k} 個移す`, both: (k) => `両方に玉を ${k} 個ずつ入れる`, use: (k) => `両方から玉を ${k} 個ずつ出す` },
    some: { adda: 'A に玉を何個か入れる', suba: 'A から玉を何個か出す', move: 'A から B へ玉を何個か移す', both: '両方に同じ数の玉を入れる', use: '両方から同じ数の玉を出す' },
    what: { adda: '入れた玉の数', suba: '出した玉の数', move: '移した玉の数', both: '1つの箱に入れた玉の数', use: '1つの箱から出した玉の数' },
  },
};
type ScnK = keyof typeof SCN;
const scnKeys = Object.keys(SCN) as ScnK[];
const scnItems = scnKeys.map((v) => ({ v, t: SCN[v].t }));

/** 2段の帯。len は はじめの量・動かす量の長さ、after なら、動かしたあとの形 */
interface MoveFig {
  names: readonly [string, string];
  len: { a: number; b: number; k: number };
  sg: readonly [number, number];
  after: boolean;
  /** 帯の上と下の文字 */
  va: string;
  vb: string;
  /** 動かした量の文字 */
  k: string;
  cut?: readonly [number, number];
  hot?: boolean;
}
function moveFig(o: MoveFig): Scene {
  const { a, b, k } = o.len;
  const max = Math.max(a, b, a + o.sg[0] * k, b + o.sg[1] * k);
  const row = (i: 0 | 1): { name: string; pen: Pen; parts: BarPart[]; up?: BarSpan[]; down?: BarSpan[] } => {
    const n = i ? b : a,
      g = o.sg[i],
      pen: Pen = i ? 'b' : 'a';
    const cut = o.cut && o.cut[0] + o.cut[1] <= 24 && !(o.after && g < 0) ? { cut: o.cut[i] } : {};
    const parts: BarPart[] = [{ n: o.after && g < 0 ? n - k : n, pen, id: `m${i}`, ...cut }];
    if (o.after && g > 0) parts.push({ n: k, pen: 'e', id: `k${i}`, v: o.k, fill: 0.3 });
    if (o.after && g < 0) parts.push({ n: k, pen: 'e', id: `g${i}`, v: o.k, dash: true });
    const span: BarSpan[] = [{ of: [0, o.after && g > 0 ? 1 : 0], v: i ? o.vb : o.va, pen, id: 'v', ...(o.hot ? { hot: true } : {}) }];
    return { name: o.names[i], pen, parts, ...(i ? { down: span } : { up: span }) };
  };
  const B = bars('c', [row(0), row(1)], { max, h: 32, gap: 12 });
  return sheet(`${o.names[0]} ${altOf(o.va)}、${o.names[1]} ${altOf(o.vb)} の2本の帯${o.after ? `。赤い所が、動かした ${altOf(o.k)}` : ''}`, [() => B], { min: 136 });
}
/** 動かしたあとの式（3x+300） */
const after = (l: Lin, g: number, k: Rat): Lin => (g ? X(l.a, qadd(l.b, g > 0 ? k : qneg(k))) : l);
/** 30+x・30−x */
const plusX = (n: Rat, g: number): Lin => (g ? { a: Q(g), b: n, s: `${nd(n)}${g > 0 ? '+' : '-'}x`, v: 'x', dec: true } : K(n));

/* ==== はじめの量を求める ==== */

interface ChgP {
  s: ScnK;
  op: OpK;
  r: [Rat, Rat];
  k: Rat;
  R: [Rat, Rat];
}
const chgProp = (p: ChgP): Prop => {
  const [g0, g1] = SIGN[p.op];
  return [after(X(p.r[0]), g0, p.k), after(X(p.r[1]), g1, p.k), K(p.R[0]), K(p.R[1])];
};
export const chgW: Word<ChgP> = {
  kind: {
    k: 'chg',
    name: 'はじめの量を求める',
    group: '比が変わる・つなぐ問題',
    sub: '加える・移すと、比が変わった',
    form: '{a}の\n比は {0} : {1}。\n{2} を、{b}と、\n比が {3} : {4} になった。',
    f: [{ name: 'はじめの前の比', ops: '.', size: 's' }, { name: 'はじめの後ろの比', ops: '.', size: 's' }, { name: '動かした量', ops: '.', size: 's' }, { name: 'あとの前の比', ops: '.', size: 's' }, { name: 'あとの後ろの比', ops: '.', size: 's' }],
    o: [{ name: '場面', items: scnItems }, { name: '変え方', items: OPS }],
    ex: [vals('chg', [3, 2, 10, 2, 1], ['water', 'adda']), vals('chg', [5, 3, 200, 1, 1], ['money', 'move']), vals('chg', [7, 4, 300, 2, 1], ['money', 'use']), vals('chg', [2, 3, 12, 3, 4], ['ball', 'both'])],
    note: '「前のほう」は、先に書いてあるほう（兄と弟なら、兄）',
  },
  make: (t) =>
    until(() => {
      const s = t.pick(scnKeys),
        op = t.pick(opKeys);
      const [a, b] = [t.ri(1, 7), t.ri(1, 7)];
      if (a === b || gcd(a, b) > 1) return null;
      const x = s === 'money' ? t.ri(1, 8) * 100 : t.ri(2, 9);
      const k = s === 'money' ? t.ri(1, 9) * 100 : t.ri(2, 18);
      const [g0, g1] = SIGN[op];
      const [A, B] = [a * x + g0 * k, b * x + g1 * k];
      if (A < x / 2 || B < x / 2) return null;
      const [c, d] = simplest([Q(A), Q(B)]);
      if (Math.max(c, d) > 9 || (c === a && d === b) || Math.max(a, b) * x > (s === 'money' ? 4500 : 60)) return null;
      return vals('chg', [a, b, k, c, d], [s, op]);
    }),
  read(v) {
    const p: ChgP = { s: rOpt(v, 0, scnKeys), op: rOpt(v, 1, opKeys), r: [rPart(v.f[0], 'はじめの前の比'), rPart(v.f[1], 'はじめの後ろの比')], k: rPos(v.f[2], '動かした量'), R: [rPart(v.f[3], 'あとの前の比'), rPart(v.f[4], 'あとの後ろの比')] };
    if (qeq(qdiv(p.r[0], p.r[1]), qdiv(p.R[0], p.R[1])) && !rootOf(chgProp(p))?.n) throw new UserError('はじめの比と、あとの比が同じです。比が変わる数にしてください');
    return p;
  },
  text: ({ s, op, r, k, R }) => `${SCN[s].a}：${SCN[s].b}＝${td(r[0])}：${td(r[1])}、${SCN[s].say[op](td(k))}と ${td(R[0])}：${td(R[1])}`,
  ask: ({ s, op, r, k, R }) => ({ text: `${SCN[s].q}の比は、はじめ $${nd(r[0])}:${nd(r[1])}$ だった。${SCN[s].say[op](`$${nd(k)}$`)}と、比は $${nd(R[0])}:${nd(R[1])}$ になった。はじめの ${SCN[s].a} と ${SCN[s].b} の量を、それぞれ求めよう。`.replaceAll(' 兄 と 弟 の量', '兄と弟のお金') }),
  start: ({ s }) => `はじめの${s === 'money' ? 'お金' : '量'}を、それぞれ求める`,
  fig: true,
  solve(p) {
    const S = SCN[p.s],
      sg = SIGN[p.op],
      P = chgProp(p),
      x0 = rootOf(P);
    const good = !!x0 && x0.n > 0 && valAt(P[0], x0).n > 0 && valAt(P[1], x0).n > 0;
    const names: [string, string] = [S.a, S.b];
    const u = good ? num(x0) : (num(p.k) * 1.6) / Math.max(1e-9, Math.min(...p.r.map(num)));
    const len = { a: num(p.r[0]) * u, b: num(p.r[1]) * u, k: num(p.k) };
    const cut: [number, number] | undefined = p.r.every((q) => q.d === 1) ? [p.r[0].n, p.r[1].n] : undefined;
    const F = (o: Partial<MoveFig>): Scene => moveFig({ names, len, sg, after: false, va: '', vb: '', k: withU(nd(p.k), S.u), ...(cut ? { cut } : {}), ...o });
    const [e0, e1] = [coefMx(p.r[0], 'x', true, true), coefMx(p.r[1], 'x', true, true)];
    const s = new Story();
    s.draw(F({ va: nd(p.r[0]), vb: nd(p.r[1]) }), { desc: `はじめの比は $${nd(p.r[0])}:${nd(p.r[1])}$。ほんとうの量は、まだ分からない` });
    s.let('', '', {
      line: `比の1つ分を $#e{x}$ ${sp(S.u)}とすると、\n${S.a}は $#a{${e0}}$ ${S.u}、${S.b}は $#b{${e1}}$ ${S.u}`,
      desc: '帯の1区切りを $x$ とする。比の数だけ、区切りがある',
      fig: F({ va: e0, vb: e1 }),
      quiz: choose(`比が $${nd(p.r[0])}:${nd(p.r[1])}$ の2つの量は、どう表せる？`, `$${e0}$ と $${e1}$`, [
        [`$x+${nd(p.r[0])}$ と $x+${nd(p.r[1])}$`, '同じ数をたしても、比は決まらないよ。「何つ分」はかけ算だね'],
        [`$${e1}$ と $${e0}$`, `順番が逆だよ。${S.a}のほうが ${tsu(p.r[0])}分`],
        [`$${nd(p.r[0])}$ と $${nd(p.r[1])}$`, 'それは比の数。ほんとうの量は、その何倍かだよ'],
      ]),
      why: why('なぜ、こう表せるの？', `比が $${nd(p.r[0])}:${nd(p.r[1])}$ とは、同じ大きさの区切りが ${tsu(p.r[0])}と ${tsu(p.r[1])}ある、ということ。`, [{ fig: F({ va: e0, vb: e1 }), note: '1区切りを $x$ とした図' }, { lines: ctr(`${e0}:${e1}=${nd(p.r[0])}:${nd(p.r[1])}`), note: '両方を $x$ でわると、もとの比にもどる' }]),
    });
    const ea = P[0].s,
      eb = P[1].s;
    s.put([eqL(`"${S.a}"`, ea), eqL(`"${S.b}"`, eb)], {
      label: '変わったあとの量を表す',
      goal: `${S.say[p.op](td(p.k))}と、どうなるかを式にする`.slice(0, 40),
      desc: changeSay(S, p.op, `$${nd(p.k)}$`),
      fresh: true,
      fig: F({ after: true, va: ea, vb: eb }),
      quiz: choose(`変わったあとの、${S.a}と${S.b}の量は？`, `$${ea}$ と $${eb}$`, wrongAfter(X(p.r[0]), X(p.r[1]), sg, p.k), undefined),
      why: why('どちらの式が、変わるの？', ruleOf(S, p.op), [{ play: [F({ va: e0, vb: e1 }), F({ after: true, va: ea, vb: eb })], note: '赤い所が、変わった分' }], p.op === 'move' ? '移すときは、片方がへって、もう片方がふえる。両方の式が変わるよ。' : undefined),
    });
    s.equate(ctr(propMx(P, ['a', 'b', null, null])), {
      label: '比例式をつくる',
      goal: '変わったあとの量の比を、2通りに表す',
      same: '変わったあとの比',
      desc: `変わったあとの比が $${nd(p.R[0])}:${nd(p.R[1])}$ になる`,
      quiz: askProp('比例式は、どれ？', P, [
        [[P[0], P[1], K(p.R[1]), K(p.R[0])], `右の比の順が逆だよ。「${S.a}：${S.b}」の順にそろえよう`],
        [[P[0], P[1], K(p.r[0]), K(p.r[1])], `$${nd(p.r[0])}:${nd(p.r[1])}$ は、はじめの比だよ。変わったあとの比は？`],
        [[X(p.r[0]), X(p.r[1], sg[1] ? 0 : p.k), P[2], P[3]], '動かした量が、ちがう所に入っているよ'],
        [[X(p.r[0]), X(p.r[1]), P[2], P[3]], '左の比が、変わる前の量になっているよ'],
      ]),
      why: why('なぜ、この2つの比が等しいの？', '左の比は、式で表した「変わったあとの量」。右の比は、問題に書いてある「変わったあとの比」。同じものだから、等しい。', [{ lines: ctr(propMx(P, ['a', 'b', null, null])) }, { fig: F({ after: true, va: ea, vb: eb }) }]),
    });
    const x = solveProp(s.b, P, { fold: true });
    if (!good || !x) return noFit(s, x, S, p.op, '');
    const [A, B] = p.r.map((q) => qmul(q, x));
    s.put([eqL(`"はじめの${S.a}"`, `${numTerm(p.r[0], x)}=${nd(A)}`), eqL(`"はじめの${S.b}"`, `${numTerm(p.r[1], x)}=${nd(B)}`)], {
      label: 'はじめの量にもどす',
      goal: 'x から、ほんとうの量を計算する',
      desc: `$x=${nd(x)}$ は、比の1つ分。比の数をかける`,
      fresh: true,
      fig: F({ va: withU(nd(A), S.u), vb: withU(nd(B), S.u), hot: true }),
      quiz: choose(`はじめの${S.a}と${S.b}の量は？`, `$${nd(A)}$ ${S.u} と $${nd(B)}$ ${S.u}`, [
        [`$${nd(x)}$ ${S.u} と $${nd(x)}$ ${S.u}`, '$x$ は、比の1つ分。比の数をかけよう'],
        [`$${nd(valAt(P[0], x))}$ ${S.u} と $${nd(valAt(P[1], x))}$ ${S.u}`, 'それは、変わったあとの量だよ。はじめの量をきかれているね'],
        [`$${nd(B)}$ ${S.u} と $${nd(A)}$ ${S.u}`, `${S.a}と${S.b}が、入れかわっているよ`],
      ]),
      why: why('x が、答えではないの？', '$x$ は**比の1つ分**。きかれているのは、はじめの2つの量だから、もう1回かけ算をする。', [{ lines: ctr(`#a{${e0}}:#b{${e1}}`), note: `この $x$ に $${nd(x)}$ を入れる` }], '方程式が解けたら、「$x$ は何だったか」にもどろう。'),
    });
    if (isCount(S.u) && (A.d !== 1 || B.d !== 1)) return noFit(s, x, S, p.op, `${S.a}が $${nd(A)}$ ${S.u}、${S.b}が $${nd(B)}$ ${S.u}になってしまう。${S.u}で数えるものは、整数でないとおかしい`);
    s.answer(`${S.a} **${bd(A)} ${S.u}**、${S.b} **${bd(B)} ${S.u}**`, { desc: 'はじめの量を、単位をつけて答える' });
    const [A2, B2] = [valAt(P[0], x), valAt(P[1], x)];
    return s.done({ check: `変わったあとは、${S.a}が $${nd(A2)}$ ${S.u}、${S.b}が $${nd(B2)}$ ${S.u}。$${nd(A2)}:${nd(B2)}$ を簡単にすると $${simplest(p.R).join(':')}$ で、問題と合う！` });
  },
};
const numTerm = (c: Rat, x: Rat): string => `${nd(c)}×${nd(x)}`;
/** 「A は 10 L ふえる。B は変わらない」 */
function changeSay(S: Scn, op: OpK, k: string): string {
  const one = (n: string, g: number): string => (g ? `${n}は ${k} ${sp(S.u)}${g > 0 ? 'ふえる' : 'へる'}` : `${n}は変わらない`);
  const [g0, g1] = SIGN[op];
  return g0 === g1 ? `${S.a}も${S.b}も、${k} ${sp(S.u)}${g0 > 0 ? 'ふえる' : 'へる'}` : `${one(S.a, g0)}。${one(S.b, g1)}`;
}
const ruleOf = (S: Scn, op: OpK): string =>
  op === 'move' ? `${S.a}から${S.b}へ移すと、${S.a}は**へって**、${S.b}は**同じだけふえる**。` : op === 'both' ? `${S.a}も${S.b}も、同じ量だけ**ふえる**。だから、両方の式にたす。` : op === 'use' ? `${S.a}も${S.b}も、同じ量だけ**へる**。だから、両方の式からひく。` : `変わるのは${S.a}だけ。${S.b}の式は、そのまま。`;
/** 変わったあとの式の、まちがい */
function wrongAfter(a: Lin, b: Lin, sg: readonly [number, number], k: Rat): Ng[] {
  const w = (g0: number, g1: number): string => `$${after(a, g0, k).s}$ と $${after(b, g1, k).s}$`;
  const [g0, g1] = sg;
  return wrongList(w, g0, g1);
}
function wrongList(w: (g0: number, g1: number) => string, g0: number, g1: number): Ng[] {
  if (g0 && g1 && g0 !== g1) return [[w(g0, 0), '移した分は、もう片方に入るよ。もう片方の式も変わるね'], [w(-g0, -g1), 'ふえるほうと、へるほうが逆だよ'], [w(g0, g0), '移すと、片方はへって、片方はふえるよ']];
  if (g0 === g1) return [[w(g0, 0), '変わるのは、片方だけかな。問題文をもう一度読もう'], [w(-g0, -g1), 'ふえるのか、へるのか、もう一度たしかめよう'], [w(g0, -g1), '両方とも、同じ向きに変わるよ']];
  return [[w(-g0, 0), 'ふえるのか、へるのか、もう一度たしかめよう'], [w(0, g0), '変わるのは、もう片方だよ'], [w(g0, g0), '両方が変わるのかな。問題文をもう一度読もう']];
}
/** 答えが問題に合わないとき */
function noFit(s: Story, x: Rat | null, S: Scn, op: OpK, extra: string): KitSolution {
  const say = extra || (!x ? '方程式に、あてはまる $x$ がない' : x.n <= 0 ? `$x=${nd(x)}$ になる。量は、0 より大きい数でないとおかしい` : `$x=${nd(x)}$ だと、変わったあとの量が 0 以下になってしまう`);
  return s.none(`この数だと、${S.a}と${S.b}の比は、このようには変わらない`, {
    label: '問題に合わない',
    goal: '求めた x が、問題に合うか確かめる',
    desc: say,
    check: `${S.some[op]}と、比がどちらへ動くかを考えて、数を見直してみよう`,
    why: why('比は、どう変わるはずなの？', ruleOf(S, op), [{ text: `${changeSay(S, op, 'いくらか')}。そのとき、${S.a}の割合が大きくなるか小さくなるかを、帯の図で考えてみよう。`.replace(/いくらか (円|L |個)/g, 'いくらか') }]),
  });
}

/* ==== 動かした量を求める・何年後 ==== */

interface AmtP {
  s: ScnK | 'age';
  op: OpK;
  n: [Rat, Rat];
  R: [Rat, Rat];
}
const AGE: Scn = {
  t: '',
  a: '先生',
  b: 'Aさん',
  u: '才',
  q: '先生と Aさんの年齢',
  say: SCN.money.say,
  some: SCN.money.some,
  what: SCN.money.what,
};
const amtProp = (p: AmtP): Prop => [plusX(p.n[0], SIGN[p.op][0]), plusX(p.n[1], SIGN[p.op][1]), K(p.R[0]), K(p.R[1])];

function solveAmt(p: AmtP): KitSolution {
  const age = p.s === 'age',
    S = p.s === 'age' ? AGE : SCN[p.s],
    sg = SIGN[p.op],
    P = amtProp(p),
    x0 = rootOf(P);
  const ok = !!x0 && valAt(P[0], x0).n > 0 && valAt(P[1], x0).n > 0;
  const good = ok && (age || x0.n > 0);
  const names: [string, string] = [S.a, S.b];
  const len = { a: num(p.n[0]), b: num(p.n[1]), k: good && x0.n > 0 ? num(x0) : Math.min(...p.n.map(num)) * 0.4 };
  const xu = age ? '年' : S.u;
  const F = (o: Partial<MoveFig>): Scene => moveFig({ names, len, sg, after: false, va: withU(nd(p.n[0]), S.u), vb: withU(nd(p.n[1]), S.u), k: withU('x', xu), ...o });
  const what = age ? '' : S.what[p.op];
  const s = new Story();
  s.draw(F({}), { desc: age ? `今の年齢の比は $${nd(p.n[0])}:${nd(p.n[1])}$。これが、いつ $${nd(p.R[0])}:${nd(p.R[1])}$ になるかを考える` : `はじめの量は分かっている。どれだけ動かしたかが、分からない` });
  s.let(what, xu, {
    ...(age ? { line: '$#e{x}$ 年後に、その比になるとする' } : { line: `${what}を $#e{x}$ ${sp(xu)}とする` }),
    desc: age ? '図では、2人とも、赤い所の分だけ年がふえる' : '図では、赤い所が $x$',
    fig: F({ after: true, va: `${P[0].s}`, vb: `${P[1].s}` }),
    ng: age ? undefined : [['はじめの量', 'はじめの量は、もう分かっているよ'], ['変わったあとの比', '比は、もう分かっているよ。分からないのは、動かした量だね']],
    why: why(age ? '年齢は、どう変わるの？' : 'どちらの量が、変わるの？', age ? '1年たつと、2人とも 1才ふえる。だから、$x$ 年後には、**2人とも $x$ 才ふえる**。' : ruleOf(S, p.op), [{ play: [F({}), F({ after: true, va: P[0].s, vb: P[1].s })], note: '赤い所が、変わった分' }]),
  });
  s.put([eqL(`"${S.a}"`, P[0].s), eqL(`"${S.b}"`, P[1].s)], {
    label: age ? 'x 年後の年齢を表す' : '変わったあとの量を表す',
    goal: age ? '2人の年齢を、x を使って表す' : 'どちらがふえて、どちらがへるかを式にする',
    desc: age ? '2人とも、$x$ 才ふえる' : changeSay(S, p.op, '$x$'),
    fresh: true,
    quiz: choose(age ? '$x$ 年後の、先生と Aさんの年齢は？' : `変わったあとの、${S.a}と${S.b}の量は？`, `$${P[0].s}$ と $${P[1].s}$`, wrongList((g0, g1) => `$${plusX(p.n[0], g0).s}$ と $${plusX(p.n[1], g1).s}$`, sg[0], sg[1])),
    ...(age ? {} : { why: why('なぜ、1つの x で両方が表せるの？', p.op === 'adda' || p.op === 'suba' ? `変わるのは${S.a}だけ。${S.b}は、はじめの数のまま使える。` : '動かした量は、どちらの式でも同じ。だから、同じ $x$ で書ける。', [{ lines: [eqL(`"${S.a}"`, P[0].s), eqL(`"${S.b}"`, P[1].s)] }]) }),
  });
  s.equate(ctr(propMx(P, ['a', 'b', null, null])), {
    label: '比例式をつくる',
    goal: '変わったあとの比を、2通りに表す',
    same: '変わったあとの比',
    desc: `${age ? '$x$ 年後の年齢' : '変わったあと'}の比が $${nd(p.R[0])}:${nd(p.R[1])}$ になる`,
    quiz: askProp('比例式は、どれ？', P, [
      [[P[0], P[1], P[3], P[2]], `右の比の順が逆だよ。「${S.a}：${S.b}」の順にそろえよう`],
      [[K(p.n[0]), P[1], P[2], P[3]], `${S.a}の${age ? '年齢' : '量'}も、変わっているよ`],
      [[P[0], sg[1] ? K(p.n[1]) : plusX(p.n[1], sg[0]), P[2], P[3]], sg[1] ? `${S.b}の${age ? '年齢' : '量'}も、変わっているよ` : `${S.b}の量は、変わらないよ`],
    ]),
    why: why('なぜ、かっこがいるの？', `$${P[0].a.n ? P[0].s : P[1].s}$ は、これで **1つの量**。あとで数をかけるとき、全体にかかるように、かっこに入れておく。`, [{ lines: ctr(propMx(P, ['a', 'b', null, null])), note: `左の比が、変わったあとの「${S.a}：${S.b}」` }]),
  });
  const x = solveProp(s.b, P, { fold: true });
  if (!good || !x) {
    if (age) return s.none('この年齢の比になる年はない', { label: '問題に合わない', goal: '求めた x が、問題に合うか確かめる', desc: x ? `$x=${nd(x)}$ だと、年齢が 0 才以下になってしまう` : 'あてはまる $x$ がない。2人の年齢の差は、何年たっても変わらない', check: '年がたつほど、2人の年齢の比は $1:1$ に近づいていく。ただし、差は変わらない。比の数を見直してみよう' });
    return noFit(s, x, S, p.op, x && !x.n ? '$x=0$、つまり、何も動かさなくても、はじめからその比になっている' : '');
  }
  const [A, B] = [valAt(P[0], x), valAt(P[1], x)];
  if (isCount(age ? '才' : S.u) && x.d !== 1)
    return s.none(age ? 'ちょうどその比になる年はない' : notWhole(what, S.u), { label: '問題に合わない', goal: '求めた x が、問題に合うか確かめる', desc: `$x=${nd(x)}$ になるけれど、${xu}で数えるものは、整数でないとおかしい`, check: '答えが整数になるように、数を見直してみよう' });
  const fin = age && x.n <= 0 ? F({}) : F({ after: true, va: `${P[0].s.replace('x', nd(x))}=${nd(A)}`, vb: P[1].a.n ? `${P[1].s.replace('x', nd(x))}=${nd(B)}` : nd(B), k: withU(nd(x), xu) });
  if (age) s.answer(x.n > 0 ? `**${bd(x)} 年後**` : x.n === 0 ? '**今**（ちょうど今が、その比）' : `**${td(qneg(x))} 年前**`, { desc: x.n < 0 ? `$x=${nd(x)}$ は「$${nd(x)}$ 年後」、つまり $${nd(qneg(x))}$ 年前のこと` : `そのとき、先生は $${nd(A)}$ 才、Aさんは $${nd(B)}$ 才`, fig: fin });
  else s.answer(`${what}は **${bd(x)} ${S.u}**`, { desc: `変わったあとは、${S.a}が $${nd(A)}$ ${S.u}、${S.b}が $${nd(B)}$ ${S.u}`, fig: fin });
  const g = simplest(p.R).join(':');
  return s.done({ check: `${age ? 'そのときの年齢' : '変わったあと'}の比は $${nd(A)}:${nd(B)}$。${`${nd(A)}:${nd(B)}` === g ? '問題の比と、ぴったり同じ！' : `簡単にすると $${g}$ で、問題と合う！`}${p.op === 'move' ? `合計も $${nd(qadd(A, B))}$ のまま、変わっていない` : ''}` });
}
const notWhole = (what: string, u: string): string => `この数だと、${what}が、整数の${countName(u)}にならない`;

export const amtW: Word<AmtP> = {
  kind: {
    k: 'amt',
    name: '動かした量を求める',
    group: '比が変わる・つなぐ問題',
    sub: 'いくら加える・移すと、その比？',
    form: '{a}が\n{0} と {1}。\n同じ単位で x だけ、{b}と、\n比が {2} : {3} になった。x は？',
    f: [{ name: '前の量', ops: '.', size: 's' }, { name: '後ろの量', ops: '.', size: 's' }, { name: 'あとの前の比', ops: '.', size: 's' }, { name: 'あとの後ろの比', ops: '.', size: 's' }],
    o: [{ name: '場面', items: scnItems }, { name: '変え方', items: OPS }],
    ex: [vals('amt', [1600, 800, 5, 3], ['money', 'move']), vals('amt', [30, 20, 5, 2], ['water', 'adda']), vals('amt', [18, 11, 2, 1], ['ball', 'use'])],
    note: '「前のほう」は、先に書いてあるほう（兄と弟なら、兄）',
  },
  make: (t) =>
    until(() => {
      const s = t.pick(scnKeys),
        op = t.pick(opKeys),
        m = s === 'money' ? 100 : 1;
      const [A, B] = s === 'money' ? [t.ri(3, 40), t.ri(3, 40)] : [t.ri(8, 50), t.ri(8, 50)];
      const x = s === 'money' ? t.ri(1, 15) : t.ri(2, 20);
      const [g0, g1] = SIGN[op];
      const [a, b] = [A + g0 * x, B + g1 * x];
      if (A === B || a < 2 || b < 2) return null;
      const [c, d] = simplest([Q(a), Q(b)]);
      if (Math.max(c, d) > 7 || (g0 === g1 && c === d)) return null;
      return vals('amt', [A * m, B * m, c, d], [s, op]);
    }),
  read: (v) => ({ s: rOpt(v, 0, scnKeys), op: rOpt(v, 1, opKeys), n: [rPos(v.f[0], '前の量'), rPos(v.f[1], '後ろの量')], R: [rPart(v.f[2], 'あとの前の比'), rPart(v.f[3], 'あとの後ろの比')] }),
  text: ({ s, op, n, R }) => `${td(n[0])}${SCN[s as ScnK].u}と${td(n[1])}${SCN[s as ScnK].u}、${SCN[s as ScnK].some[op]}と ${td(R[0])}：${td(R[1])}`,
  ask: ({ s, op, n, R }) => {
    const S = SCN[s as ScnK];
    return { text: `${S.q}は、${S.a} が $${nd(n[0])}$ ${S.u}、${S.b} が $${nd(n[1])}$ ${S.u}である。${S.some[op]}と、${S.a} と ${S.b} の比は $${nd(R[0])}:${nd(R[1])}$ になった。${S.what[op]}は${nan(S.u)}だろう？`.replaceAll('兄 ', '兄').replaceAll('弟 ', '弟') };
  },
  start: ({ s, op }) => `${SCN[s as ScnK].what[op]}を求める`,
  fig: true,
  solve: solveAmt,
};

export const ageW: Word<AmtP> = {
  kind: {
    k: 'age',
    name: '年齢の比',
    group: '比が変わる・つなぐ問題',
    sub: '何年後に、その比になる？',
    form: '今、先生は {0} 才、\nAさんは {1} 才。\n先生と Aさんの年齢の比が\n{2} : {3} になるのは、何年後？',
    f: [{ name: '先生の年齢', ops: '', size: 's' }, { name: 'Aさんの年齢', ops: '', size: 's' }, { name: '先生の比', ops: '.', size: 's' }, { name: 'Aさんの比', ops: '.', size: 's' }],
    ex: [vals('age', [40, 13, 5, 2]), vals('age', [36, 12, 2, 1]), vals('age', [45, 15, 4, 1])],
  },
  make: (t) =>
    until(() => {
      const [A, B, x] = [t.ri(26, 58), t.ri(8, 15), t.ri(2, 20)];
      const [c, d] = simplest([Q(A + x), Q(B + x)]);
      return c > 9 || c === d ? null : vals('age', [A, B, c, d]);
    }),
  read(v) {
    const n: [Rat, Rat] = [Q(rInt(v.f[0], '先生の年齢', { min: 1, max: 120 })), Q(rInt(v.f[1], 'Aさんの年齢', { min: 1, max: 120 }))];
    return { s: 'age', op: 'both', n, R: [rPart(v.f[2], '先生の比'), rPart(v.f[3], 'Aさんの比')] };
  },
  text: ({ n, R }) => `${td(n[0])}才と${td(n[1])}才、年齢の比が ${td(R[0])}：${td(R[1])} になるのは何年後`,
  ask: ({ n, R }) => ({ text: `今、先生は $${nd(n[0])}$ 才、Aさんは $${nd(n[1])}$ 才である。先生と Aさんの年齢の比が $${nd(R[0])}:${nd(R[1])}$ になるのは、今から何年後だろう？` }),
  start: () => '年齢の比がそうなるのは、何年後かを求める',
  fig: true,
  solve: solveAmt,
};

/* ==== 比をつなぐ ==== */

interface ChainP {
  a: number;
  b: number;
  c: number;
  d: number;
  /** 分ける全体（つなぐだけなら null） */
  T: Rat | null;
}
const partsOf = (p: ChainP): { L: number; m: number; n: number; r: [number, number, number]; g: number; e: number[] } => {
  const L = lcm(p.b, p.c),
    m = L / p.b,
    n = L / p.c;
  const r: [number, number, number] = [p.a * m, L, p.d * n];
  const e = simplest(r.map((x) => Q(x)));
  return { L, m, n, r, g: r[1] / e[1], e };
};
/** stage 0：同じ1区切りの大きさでかいた2本。1：B の長さがそろう。2：1本につながる */
export function chainFig(p: ChainP, stage: 0 | 1 | 2, v: readonly [string, string, string, string]): Scene {
  const { L, r } = partsOf(p);
  const all = r[0] + L + r[2];
  const u0 = (all * 0.92) / Math.max(p.a + p.b, p.a + p.c + p.d);
  /* 小さすぎる部分は、見える幅にする */
  const [A, B, B2, C] = (stage ? [r[0], L, L, r[2]] : [p.a * u0, p.b * u0, p.c * u0, p.d * u0]).map((n) => Math.max(n, all * 0.06));
  /* そろえ終わった B を光らせる */
  const lit = (t: string): { hot?: boolean } => (stage === 1 && t === `${L}` ? { hot: true } : {});
  const top: BarPart[] = [{ n: A, v: v[0], pen: 'a', id: 'A' }, { n: B, v: v[1], pen: 'b', id: 'B', ...lit(v[1]) }];
  const cell = (i: number, n: string, pen: Pen): BarSpan => ({ of: [i, i], v: n, pen, id: n });
  const rows =
    stage === 2
      ? [{ parts: [...top, { n: C, v: v[3], pen: 'c' as Pen, id: 'C' }], up: [cell(0, 'A', 'a'), cell(1, 'B', 'b'), cell(2, 'C', 'c')] }]
      : [
          { parts: top, up: [cell(0, 'A', 'a'), cell(1, 'B', 'b')] },
          { skip: A, parts: [{ n: B2, v: v[2], pen: 'b' as Pen, id: 'B2', ...lit(v[2]) }, { n: C, v: v[3], pen: 'c' as Pen, id: 'C' }], down: [cell(0, 'B', 'b'), cell(1, 'C', 'c')] },
        ];
  const F = bars('n', rows, { max: Math.max(all, A + Math.max(B, B2) + C), h: 32, gap: 12 });
  return sheet(stage === 2 ? `A、B、C を1本につないだ帯。${v[0]} 対 ${v[1]} 対 ${v[3]}` : `上の帯は A と B、下の帯は B と C。${stage ? 'B の長さがそろっている' : 'B の数が、上と下でちがう'}`, [() => F], { min: 136 });
}
const NAMES = ['Aさん', 'Bさん', 'Cさん'];
function solveChain(p: ChainP): KitSolution {
  const { L, m, n, r, g, e } = partsOf(p);
  const s = new Story();
  const same = p.b === p.c;
  s.draw(chainFig(p, 0, [`${p.a}`, `${p.b}`, `${p.c}`, `${p.d}`]), { desc: same ? '上の帯も下の帯も、B の数は同じ。そのまま、つなげそう' : `同じ B なのに、上では $${p.b}$、下では $${p.c}$。このままでは、つなげない`, lines: [ctr(`#a{A}:#b{B}=${p.a}:${p.b}"、　"#b{B}:#c{C}=${p.c}:${p.d}`)] });
  if (!same) {
    s.put(ctr(`"最小公倍数 "${L}`), {
      label: 'B をそろえる数を決める',
      goal: '2つの比で、B を同じ数にする',
      desc: `$${p.b}$ と $${p.c}$ の、どちらの倍数にもなる数は $${L}$`,
      fresh: true,
      quiz: chooseVal(`B の $${p.b}$ と $${p.c}$ を、いくつにそろえる？`, `$${L}$`, [
        [`$${p.b + p.c}$`, `$${p.b}$ を何倍しても、その数にはならないよ。どちらの倍数にもなる数は？`],
        L !== Math.max(p.b, p.c) && [`$${Math.max(p.b, p.c)}$`, `$${Math.min(p.b, p.c)}$ を、整数倍しても、その数にはならないよ`],
        [`$${Math.abs(p.b - p.c)}$`, '差ではなく、どちらの倍数にもなる数をさがそう'],
      ]),
      why: why('なぜ、B をそろえるの？', 'B は、どちらの比にも出てくる**同じもの**。B の数が同じになれば、A と C も、同じものさしでくらべられる。', [{ play: [chainFig(p, 0, [`${p.a}`, `${p.b}`, `${p.c}`, `${p.d}`]), chainFig(p, 1, [`${r[0]}`, `${L}`, `${L}`, `${r[2]}`])], note: 'B の長さがそろうまで、帯をのばす' }], 'B の数がちがうまま、数だけをならべてはいけない。'),
    });
    s.b.group({
      label: 'それぞれの比を、何倍かする',
      goal: `B が $${L}$ になるように、比をなおす`.replace(/\$/g, ''),
      desc: `$A:B=${r[0]}:${L}$、$B:C=${L}:${r[2]}$`,
      quiz: choose(`$${p.a}:${p.b}$ を、B が $${L}$ の比になおすと？`, `$${r[0]}:${L}$`, [
        m > 1 && [`$${p.a}:${L}$`, '片方だけでなく、A のほうも同じ倍にしよう'],
        [`$${p.a + L - p.b}:${L}$`, '同じ数をたすと、比が変わってしまうよ。かけ算を使おう'],
        [`$${p.a * L}:${L}$`, `B を $${L}$ 倍ではなく、$${L}$ に**する**よ。何倍になったかな`],
        [`$${r[0] + 1}:${L}$`, 'かけ算を、もう一度たしかめよう'],
      ], undefined, (x, y) => x === y),
    });
    if (m > 1) s.b.step(ctr(`#a{A}:#b{B}=${p.a}#e{×${m}}:${p.b}#e{×${m}}=${r[0]}:${L}`), { label: `A：B を ${m} 倍`, desc: `B を $${p.b}$ から $${L}$ にするには、$${m}$ 倍`, fresh: true, fig: chainFig(p, 1, [`${r[0]}`, `${L}`, `${p.c}`, `${p.d}`]), why: why('比を何倍かして、いいの？', '前の数と後ろの数を**同じだけ**何倍かしても、比は変わらない。', [{ lines: eqL(`[${p.a}/${p.b}]`, `[${p.a}×${m}/${p.b}×${m}]`), note: '比の値は、分数と同じ。大きさは変わらない' }]) });
    if (n > 1) s.b.step(ctr(`#b{B}:#c{C}=${p.c}#e{×${n}}:${p.d}#e{×${n}}=${L}:${r[2]}`), { label: `B：C を ${n} 倍`, desc: `B を $${p.c}$ から $${L}$ にするには、$${n}$ 倍`, fresh: true, fig: chainFig(p, 1, [`${r[0]}`, `${L}`, `${L}`, `${r[2]}`]), ...(m === 1 ? { why: why('比を何倍かして、いいの？', '前の数と後ろの数を**同じだけ**何倍かしても、比は変わらない。', [{ lines: eqL(`[${p.c}/${p.d}]`, `[${p.c}×${n}/${p.d}×${n}]`), note: '比の値は、分数と同じ。大きさは変わらない' }]) } : {}) });
  }
  s.put(ctr(`#a{A}:#b{B}:#c{C}=${r.join(':')}`), {
    label: '3つの比につなぐ',
    goal: 'B を1つにまとめて、A：B：C を作る',
    desc: `B の数が同じ $${L}$ だから、1つにつなげられる`,
    fresh: true,
    fig: chainFig(p, 2, [`${r[0]}`, `${L}`, `${L}`, `${r[2]}`]),
    quiz: choose('$A:B:C$ は、どれ？', `$${r.join(':')}$`, [
      !same && [`$${p.a}:${p.b}:${p.d}$`, 'B をそろえる前の数が、まざっているよ'],
      [`$${r[0]}:${2 * L}:${r[2]}$`, 'B は1つだけ。2つの B をたさないようにしよう'],
      [`$${r[2]}:${L}:${r[0]}$`, 'A と C の場所が、逆になっているよ'],
    ], undefined, (x, y) => x === y),
    why: why('なぜ、そのままつなげていいの？', `どちらの帯でも、B は $${L}$。同じ大きさの区切りで数えているから、1本につなげる。`, [{ play: [chainFig(p, 1, [`${r[0]}`, `${L}`, `${L}`, `${r[2]}`]), chainFig(p, 2, [`${r[0]}`, `${L}`, `${L}`, `${r[2]}`])], note: '重なる B は、1つにまとめる' }]),
  });
  if (g > 1)
    s.put(ctr(`#a{A}:#b{B}:#c{C}=${e.join(':')}`), {
      label: `3つとも ${g} でわる`,
      goal: 'いちばん簡単な整数の比にする',
      desc: `$${r.join('$、$')}$ は、どれも $${g}$ でわり切れる`,
      fig: chainFig(p, 2, [`${e[0]}`, `${e[1]}`, `${e[1]}`, `${e[2]}`]),
      quiz: choose(`$${r.join(':')}$ を、いちばん簡単にすると？`, `$${e.join(':')}$`, [[`$${e[0]}:${e[1]}:${r[2]}$`, '3つとも、同じ数でわろう'], [`$${r[0]}:${e[1]}:${e[2]}$`, '3つとも、同じ数でわろう']]),
      why: why('3つの比も、簡単にできるの？', '2つの比と同じ。**3つとも同じ数**でわれば、割合は変わらない。', [{ lines: ctr(`${r.map((x) => `${x}÷${g}`).join(':')}`) }]),
    });
  /* 「8:12=2:3」のように、はじめの比と等しいことを書く。はじめと同じ形なら、そのまま */
  const back = (x: number, y: number, a: number, b: number): string => (x === a && y === b ? `$${x}:${y}$` : `$${x}:${y}=${a}:${b}$`);
  const chk = `答えの中の A：B は ${back(e[0], e[1], p.a, p.b)}、B：C は ${back(e[1], e[2], p.c, p.d)}。どちらも、はじめの比と合う！`;
  if (!p.T) return s.done({ answer: `$A:B:C=${e.join(':')}$`, check: chk, doneGoal: '3つの比につながった！' });

  /* つないだ比で、全体を分ける */
  const T = p.T,
    all = e[0] + e[1] + e[2],
    one = qdiv(T, Q(all)),
    v = e.map((x) => qmul(Q(x), one));
  const rq = e.map((x) => Q(x));
  const F = (down: string[]): Scene => splitFig(rq, NAMES, { total: `${nd(T)}円`, stage: 1, down });
  s.put(eqL('"1つ分"', `${nd(T)}÷(${e.join('+')})=#e{${nd(one)}}`), {
    label: '比の1つ分を求める',
    goal: '全体を、比の合計でわる',
    desc: `比の合計は $${e.join('+')}=${all}$。全体の $${nd(T)}$ 円を $${all}$ 等分する`,
    fresh: true,
    fig: F(e.map(String)),
    quiz: chooseVal('比の1つ分は、どうやって求める？', `$${nd(T)}÷${all}$`, [
      [`$${nd(T)}÷3$`, '3人の分は、同じではないよ。比の合計はいくつかな'],
      [`$${nd(T)}÷${e[1]}$`, `$${e[1]}$ は、Bさんだけの比だよ`],
      [`$${nd(T)}÷${p.a + p.b + p.c + p.d}$`, 'つなぐ前の数では、B を2回数えてしまうよ'],
    ]),
    why: why('比の合計でわるのは、なぜ？', `全体の帯は、同じ大きさの区切りが ${tsu(all)}。だから、$${all}$ でわると1つ分になる。`, [{ fig: F(e.map(String)) }]),
  });
  s.put(NAMES.map((nm, i) => eqL(`"${nm}"`, `${nd(one)}×${e[i]}=${nd(v[i])}`)), {
    label: 'それぞれの分を求める',
    goal: '1つ分に、比の数をかける',
    desc: `1つ分の $${nd(one)}$ 円に、それぞれの比の数をかける`,
    fresh: true,
    fig: F(v.map((x) => `${nd(x)}円`)),
    quiz: chooseVal('Aさんの分は、いくら？', `$${nd(v[0])}$ 円`, [
      [`$${nd(one)}$ 円`, 'それは、比の1つ分だよ'],
      [`$${nd(v[1])}$ 円`, 'それは、Bさんの分だよ'],
      [`$${nd(v[2])}$ 円`, 'それは、Cさんの分だよ'],
    ]),
    why: why('比の数をかけるのは、なぜ？', `Aさんは、区切りが ${tsu(e[0])}分。1つ分が $${nd(one)}$ 円だから、$${e[0]}$ 倍になる。`, [{ lines: ctr(`${nd(one)}×${e[0]}=${nd(v[0])}`) }]),
  });
  if (v.some((x) => x.d !== 1)) return s.none('この金額だと、ぴったり分けられない', { label: 'ぴったり分けられない', goal: '求めた数が、問題に合うか確かめる', desc: `比の1つ分が $${nd(one)}$ 円になってしまう。1円より小さく分けることはできない`, check: `全体の金額が $${all}$ でわり切れる数なら、ぴったり分けられる` });
  s.answer(NAMES.map((nm, i) => `${nm} **${bd(v[i])} 円**`).join('、'), { desc: `比は $${e.join(':')}$` });
  return s.done({ check: `合わせると $${v.map(nd).join('+')}=${nd(T)}$（円）。全体の金額にもどる！` });
}
const rNat = (v: Parameters<typeof rPart>[0], name: string): number => {
  const q = rPart(v, name);
  if (q.d !== 1) throw new UserError(`${name}は、整数にしてください。小数や分数の比は、先に整数の比になおそう（$0.5:1.5$ なら 1：3）`.replace(/\$/g, ''));
  if (q.n > 200) throw new UserError(`${name}は、200 以下にしてください`);
  return q.n;
};
const makeChain = (t: Tools): number[] =>
  until(() => {
    const [a, b, c, d] = [t.ri(1, 7), t.ri(2, 8), t.ri(2, 8), t.ri(1, 9)];
    if (gcd(a, b) > 1 || gcd(c, d) > 1 || b === c) return null;
    return Math.max(...partsOf({ a, b, c, d, T: null }).r) > 45 ? null : [a, b, c, d];
  });
const cf = ['A：B の、A', 'A：B の、B', 'B：C の、B', 'B：C の、C'];
export const chainW: Word<ChainP> = {
  kind: {
    k: 'chain',
    name: '比をつなぐ',
    group: '比が変わる・つなぐ問題',
    sub: 'A：B と B：C から A：B：C',
    form: 'A : B = {0} : {1}、\nB : C = {2} : {3} のとき、\nA : B : C は？',
    f: cf.map((name) => ({ name, ops: '', size: 's' as const })),
    ex: [vals('chain', [2, 3, 4, 5]), vals('chain', [3, 4, 6, 7]), vals('chain', [5, 2, 2, 3])],
  },
  make: (t) => vals('chain', makeChain(t)),
  read: (v) => ({ a: rNat(v.f[0], cf[0]), b: rNat(v.f[1], cf[1]), c: rNat(v.f[2], cf[2]), d: rNat(v.f[3], cf[3]), T: null }),
  text: ({ a, b, c, d }) => `A：B＝${a}：${b}、B：C＝${c}：${d} のときの A：B：C`,
  ask: ({ a, b, c, d }) => ({ text: '次のとき、$A:B:C$ を、いちばん簡単な整数の比で表そう', lines: [ctr(`A:B=${a}:${b}"、　"B:C=${c}:${d}`)] }),
  start: () => 'A：B：C を求める',
  fig: true,
  solve: solveChain,
};
export const chshW: Word<ChainP> = {
  kind: {
    k: 'chsh',
    name: 'つないで分ける',
    group: '比が変わる・つなぐ問題',
    sub: '2つの比と、3人の合計から',
    form: '{4} 円を、3人で分ける。\nA : B = {0} : {1}\nB : C = {2} : {3}',
    f: [...cf.map((name) => ({ name, ops: '', size: 's' as const })), { name: '全体の金額', ops: '', size: 'm' }],
    ex: [vals('chsh', [2, 3, 4, 5, 7000]), vals('chsh', [1, 2, 3, 4, 3400]), vals('chsh', [3, 2, 2, 1, 1800])],
  },
  make: (t) =>
    until(() => {
      const r = makeChain(t);
      const all = partsOf({ a: r[0], b: r[1], c: r[2], d: r[3], T: null }).e.reduce((x, y) => x + y, 0);
      const T = all * t.pick([20, 50, 100, 100, 200]);
      return all > 40 || T > 9000 || T < 600 ? null : vals('chsh', [...r, T]);
    }),
  read: (v) => ({ a: rNat(v.f[0], cf[0]), b: rNat(v.f[1], cf[1]), c: rNat(v.f[2], cf[2]), d: rNat(v.f[3], cf[3]), T: Q(rInt(v.f[4], '全体の金額', { min: 1, max: 1e7 })) }),
  text: ({ a, b, c, d, T }) => `${td(T!)}円を A：B＝${a}：${b}、B：C＝${c}：${d} に分ける`,
  ask: ({ a, b, c, d, T }) => ({ text: `$${nd(T!)}$ 円を、Aさん、Bさん、Cさんの3人で分ける。Aさんと Bさんの金額の比は $${a}:${b}$、Bさんと Cさんの金額の比は $${c}:${d}$ にする。3人の金額を、それぞれ求めよう。` }),
  start: () => '3人の金額を、それぞれ求める',
  fig: true,
  solve: solveChain,
};
