/* 形が少しちがう連立方程式。どれも、①と②の2つの式に直してから、いつもの手で解く。画面には依存しない。
 *   abc   A＝B＝C の形（2つの組に分ける）
 *   ratio 比例式と、もう1つの式（外がわどうし・内がわどうしをかけて、等式に直す）
 *   recip 分母に文字がある式（1/x＝X、1/y＝Y とおく） */
import { Q0, Q1, qabs, qadd, qdiv, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError, type EdNode } from '../../core/step.ts';
import { cards, expandAll, itemsOf, plainMx, term1, tid, varsOfItems, type Item, type Term } from '../../kit/algebra.ts';
import { choose, steps, why, tsu } from '../../kit/build.ts';
import { ctr, eq, type Line } from '../../kit/line.ts';
import { Simul, plugMx } from '../../kit/simul.ts';
import type { FieldDef, WhyBlock } from '../../kit/theme.ts';
import { nodesStr, vals } from '../../kit/vals.ts';
import { parseE, type E } from '../../math/ast.ts';
import type { TermKind } from '../../math/m.ts';
import { coefMx, nMx } from '../../math/num.ts';
import { monoKey, type Mono } from '../../math/poly.ts';
import { eqField, eqOf, pt, small, type Sub } from './base.ts';
import { ratioBars, ratioFig, threeBars } from './maps.ts';
import { doneGoal, srcOf, titleOf } from './sys.ts';
import { startView, tilesFor, TileFig, type TileView } from './tiles.ts';

type Three<T> = [T, T, T];
type Four<T> = [T, T, T, T];

const sideField = (name: string, size: FieldDef['size'] = 'm'): FieldDef => ({ name, keys: ['x', 'y', 'frac', 'paren'], size });
/** 「＝」の無い、式1つだけの欄 */
function side(a: readonly EdNode[], name: string): string {
  if (!a.length) throw new UserError(`${name}が空です`);
  const s = nodesStr(a);
  if (s.includes('=')) throw new UserError(`${name}には、式を1つだけ入れてください。「＝」は、もう書いてあります`);
  return s;
}
const idsOf = (its: readonly Item[]): string[] => its.flatMap((t) => (t.k === 'g' ? [t.id, ...t.ts.map((u) => u.id)] : [t.id]));
/** 値を入れて計算した数 */
const valOf = (its: readonly Item[], k: Readonly<Record<string, Rat>>): Rat => expandAll(its).reduce((s, t) => qadd(s, monoKey(t.m) ? qmul(t.c, k[Object.keys(t.m).find((v) => t.m[v])!]) : t.c), Q0);

/* ==== abc：A＝B＝C ==== */

interface AbcP {
  S: Simul;
  three: Three<Item[]>;
  /** 2回使う式 */
  hub: 0 | 1 | 2;
  /** ①と②にする組 */
  pairs: readonly [readonly [number, number], readonly [number, number]];
}
const PAIRS: Three<readonly [readonly [number, number], readonly [number, number]]> = [
  [
    [0, 1],
    [0, 2],
  ],
  [
    [0, 1],
    [1, 2],
  ],
  [
    [0, 2],
    [1, 2],
  ],
];
const ABC = ['A', 'B', 'C'] as const;

export const abc: Sub<AbcP> = {
  kind: {
    k: 'abc',
    name: 'A＝B＝C の形',
    group: '連立方程式を解く',
    sub: '3つの式が等しい',
    form: '{0} ＝ {1} ＝ {2}',
    f: [sideField('1つめの式'), sideField('2つめの式'), sideField('3つめの式')],
    ex: [vals('abc', ['3x+2y', '5x-y', '13']), vals('abc', ['x+y', '3x-y', '4']), vals('abc', ['3x+2y', '5x-2y', 'x+y+5']), vals('abc', ['4x+y', '7', '3x-y'])],
    note: '数だけの式は、どこに入れてもよい。3つとも文字の式でも解けるよ。',
    preview: (v) => threeBars(v.f.map((a, i) => plainMx(itemsOf(side(a, `${i + 1}つめの式`)))) as Three<string>, { alt: '3つの式を、同じ長さの帯で表した図' }),
  },
  read: (v) => {
    const src = v.f.map((a, i) => side(a, `${i + 1}つめの式`)) as Three<string>;
    const three = src.map((s) => itemsOf(s)) as Three<Item[]>;
    const isNum = three.map((t) => !varsOfItems(t).length);
    if (isNum.filter(Boolean).length > 1) throw new UserError('数だけの式は、1つまでにしてください。文字のある式が、2つ以上いります');
    /* 2回使う式は、短いものがよい。数だけの式があれば、それ */
    const cost = (i: number): number => (isNum[i] ? 0 : three[i].reduce((s, t) => s + (t.k === 'g' ? 4 : t.c.d !== 1 ? 2 : 1), 0) + 1);
    const order = ([2, 1, 0] as const).slice().sort((a, b) => cost(a) - cost(b));
    let bad: unknown = null;
    for (const hub of order) {
      const pairs = PAIRS[hub];
      try {
        const S = new Simul([src[pairs[0][0]], src[pairs[0][1]]], [src[pairs[1][0]], src[pairs[1][1]]]);
        S.std.forEach((s) => s.forEach((q) => small(q, '式')));
        return { S, three, hub, pairs };
      } catch (e) {
        /* 同じ式が2つあると、組によっては文字が消えてしまう。ほかの組でためす */
        bad ??= e;
      }
    }
    throw bad;
  },
  text: ({ three }) => titleOf('A＝B＝C：', [three.map(plainMx).join('=')]),
  ask: ({ three }) => ({ text: '次の連立方程式を解こう。', lines: [ctr(three.map(plainMx).join('='))] }),
  start: () => '3つの式が等しくなる x と y を求める',
  solve: ({ S, three, hub, pairs }) => {
    const b = steps();
    const T = tilesFor(S);
    const v3 = three.map(plainMx) as Three<string>;
    const names = pairs.map(([i, j]) => `$${ABC[i]}=${ABC[j]}$`);
    const alt = `${v3.map(pt).join('、')} の3つの帯が、同じ長さでならんでいる図`;
    b.start(ctr(three.map((q) => cards(q, S.look)).join('=')), {
      label: '問題',
      goal: '3つの式が等しくなる x と y を求める',
      desc: '3つの式が、ぜんぶ等しい $A=B=C$ の形。**2つの式に分ける**と、いつもの形になる',
      fig: threeBars(v3, { alt }),
      why: why('A＝B＝C は、どういう意味？', '3つとも**同じ大きさ**、という意味。だから、どの2つを取り出しても「＝」で結べる。', [
        { fig: threeBars(v3, { alt }), note: `上から $A$、$B$、$C$。どの帯も、同じ長さ` },
        { text: '式は1つに見えて、じつは**2つ分**ある。だから、文字が2つでも解けるよ。' },
      ]),
    });
    const o3 = pairs.map(([i, j]) => `${v3[i]}=${v3[j]}`);
    const left = [0, 1, 2].filter((i) => !pairs[0].includes(i))[0];
    b.group({
      label: '2つの式に分ける',
      goal: '3つの式を、2つの等式に分ける',
      desc: `$${v3[hub]}$ を2回使って、${names[0]} と ${names[1]} に分けた`,
      quiz: choose('$A=B=C$ を、どんな2つの式に分ける？', o3.map((s) => `$${s}$`).join('、'), [
        [`$${o3[0]}$ だけ`, `$${v3[left]}$ を、まだ使っていないよ。式が1つだけでは、解は決まらない`],
        [`$${sumMx(three[0], three[1])}=${v3[2]}$ だけ`, '3つは「等しい」だけ。たしたものが等しい、とは書いていないよ'],
        [`$${v3[0]}=0$、$${v3[1]}=0$`, '等しい相手は、$0$ ではなく、ほかの式だよ'],
      ]),
    });
    b.step(ctr(three.map((q) => cards(q, S.look)).join('=')), {
      label: '組をきめる',
      desc: `いちばん短い $${v3[hub]}$ を、2回使うことにする`,
      fig: threeBars(v3, { pairs, hot: hub, alt: `${alt}。${pairs.map(([i, j], n) => `${S.tags[n]}は ${ABC[i]} と ${ABC[j]} の組`).join('、')}` }),
      why: why('どの2つを組にしてもいいの？', '3つとも等しいので、**どの2つを組にしても**、正しい等式になる。答えも同じ。', [
        { lines: [ctr(`A=B"　→　"${v3[0]}=${v3[1]}`), ctr(`A=C"　→　"${v3[0]}=${v3[2]}`), ctr(`B=C"　→　"${v3[1]}=${v3[2]}`)], note: 'この中から、2つをえらぶ' },
        { text: `**短い式**を2回使うと、計算がらくになる。ここでは $${v3[hub]}$ だね。` },
      ], '3つの式を、どれも1回は使うこと。使い忘れがあると、手がかりが足りなくなるよ。'),
    });
    /* 2回使う式は、写しが2つの行へ分かれていく */
    const merge: Record<string, string[]> = {};
    pairs.forEach((p, n) => p.forEach((i, s) => idsOf(s ? S.eqs[n].R : S.eqs[n].L).forEach((id, k) => (merge[id] = [idsOf(three[i])[k]]))));
    b.step(S.lines(), {
      label: '①と②に書く',
      desc: `${names[0]} を①、${names[1]} を②とする。ここからは、いつもの連立方程式`,
      fig: T.start,
      merge,
      why: why('2つの式に分けたら、もとの式と同じなの？', `${names[0]} と ${names[1]} が両方とも成り立てば、3つとも等しくなる。だから、**同じ意味**。`, [{ lines: S.lines(), note: `どちらも $${v3[hub]}$ に等しい。だから、残りの2つどうしも等しい` }]),
    });
    S.solve(b, { fig: T.fig });
    const r = S.root;
    const check = r ? `$x=${nMx(r.x)}$、$y=${nMx(r.y)}$ を入れると、${three.map((q) => (varsOfItems(q).length ? `$${plugMx(q, r)}=${nMx(valOf(q, r))}$` : `$${plainMx(q)}$`)).join('、')}。3つとも等しい。` : S.check();
    return b.done({ answer: S.answer(), check, doneGoal: r ? '3つの式が等しくなる組が分かった' : doneGoal(S) });
  },
};
/** 2つの式をたしたもの（よくあるまちがい） */
const sumMx = (p: readonly Item[], q: readonly Item[]): string => `${plainMx(p)}${/^-/.test(plainMx(q)) ? '' : '+'}${plainMx(q)}`;

/* ==== ratio：比例式と、もう1つの式 ==== */

interface RatioP {
  S: Simul;
  r: Four<Item[]>;
  /** x：y＝m：n の形なら、その m と n */
  pure: [number, number] | null;
}
const RN = ['1つめ', '2つめ', '3つめ', '4つめ'].map((s) => `比の${s}`);
const wrap = (its: readonly Item[], s: string): string => (its.length > 1 ? `(${s})` : s);
/** 比の片方。項が2つ以上なら、かっこをつける */
const part = (its: readonly Item[], look: (m: Mono) => TermKind): string => wrap(its, cards(its, look));

/** 数 k と、式のかけ算。項が1つなら計算し、2つ以上ならかっこをつけたまま */
function times(a: readonly Item[], d: readonly Item[]): { its: Item[]; merge: Record<string, string[]> } {
  const [n, e] = varsOfItems(a).length ? [d, a] : [a, d];
  const k = expandAll(n).reduce((s, t) => qadd(s, t.c), Q0),
    ts = expandAll(e);
  if (ts.length === 1) {
    const id = tid();
    return { its: [{ ...ts[0], c: qmul(ts[0].c, k), id }], merge: { [id]: [...idsOf(e), ...idsOf(n)] } };
  }
  if (qeq(k, Q1)) return { its: ts, merge: {} };
  const id = tid();
  return { its: [{ k: 'g', id, c: k, m: {}, ts }], merge: { [id]: idsOf(n) } };
}

export const ratio: Sub<RatioP> = {
  kind: {
    k: 'ratio',
    name: '比例式と連立',
    group: '連立方程式を解く',
    sub: 'x：y＝3：2 と、もう1つの式',
    form: '① {0}：{1}＝{2}：{3}\n② {4}',
    f: [sideField(RN[0], 's'), sideField(RN[1], 's'), sideField(RN[2], 's'), sideField(RN[3], 's'), eqField('②の式')],
    ex: [vals('ratio', ['x', 'y', 3, 2, '2x-y=8']), vals('ratio', ['x', 'y', 2, 5, 'x+y=21']), vals('ratio', ['x+1', 'y', 2, 1, '3x-4y=1']), vals('ratio', ['x', 3, 'y', 4, 'y-x=2'])],
    note: '$(x+1):y=2:1$ のように、式の入った比でもよい。かっこは、自動でつくよ。',
    preview: (v) => ratioFig(v.f.slice(0, 4).map((a, i) => ((s) => wrap(itemsOf(s), plainMx(itemsOf(s))))(side(a, RN[i]))) as Four<string>, { alt: '比例式の図' }),
  },
  read: (v) => {
    const r = v.f.slice(0, 4).map((a, i) => expandAll(itemsOf(side(a, RN[i])))) as Four<Item[]>;
    r.forEach((q, i) => {
      if (q.every((t) => t.c.n === 0)) throw new UserError(`比に 0 は使えません。${RN[i]}を、0 でない数か式にしてください`);
    });
    const has = r.map((q) => varsOfItems(q).length > 0);
    if ((has[0] && has[3]) || (has[1] && has[2])) throw new UserError('等式に直すと、文字どうしのかけ算が出てしまいます。外がわの2つ・内がわの2つは、それぞれ一方を数にしてください');
    const S = new Simul([times(r[0], r[3]).its, times(r[1], r[2]).its], eqOf(v.f[4], '②の式'));
    S.std.forEach((s, n) => s.forEach((q) => small(q, `${S.tags[n]}の式`)));
    if (S.root && r.some((q) => valOf(q, S.root!).n === 0)) throw new UserError('解くと、比の中に 0 が出てしまいます。式の数を変えてください');
    const one = (q: readonly Item[], w: string): boolean => q.length === 1 && monoKey(q[0].m) === `${w}1` && qeq(q[0].c, Q1);
    const int = (q: readonly Item[]): number => (q.length === 1 && !monoKey(q[0].m) && q[0].c.d === 1 && q[0].c.n > 0 ? q[0].c.n : 0);
    const [m, n] = [int(r[2]), int(r[3])];
    return { S, r, pure: one(r[0], 'x') && one(r[1], 'y') && m && n && m * n <= 40 ? [m, n] : null };
  },
  text: ({ S, r }) => titleOf('比例式と連立：', [ratioTxt(r), srcOf(S.eqs[1])]),
  ask: ({ S, r }) => ({ text: '次の2つの式を、どちらも成り立たせる $x$ と $y$ を求めよう。', lines: [ctr(ratioTxt(r), { tag: '①' }), ctr(srcOf(S.eqs[1]), { tag: '②' })] }),
  start: () => '比例式を等式に直して、x と y を求める',
  solve: ({ S: S0, r, pure }) => {
    const b = steps();
    /* 動きのために、比の札と、直した等式の札を結びつける（読んだときの S とは、札の id だけがちがう） */
    const out = times(r[0], r[3]),
      inn = times(r[1], r[2]);
    const S = new Simul([out.its, inn.its], [S0.eqs[1].L, S0.eqs[1].R]);
    const T = tilesFor(S);
    const v4 = r.map((q) => wrap(q, plainMx(q))) as Four<string>;
    const two = S.lineOf(S.eqs[1]);
    const good = srcOf(S.eqs[0]);
    const alt = `比例式 ${pt(`${v4[0]}:${v4[1]}`)}＝${pt(`${v4[2]}:${v4[3]}`)} の図`;
    b.start([eq(`${part(r[0], S.look)}:${part(r[1], S.look)}`, `${part(r[2], S.look)}:${part(r[3], S.look)}`, '=', { tag: '①' }), two], {
      label: '問題',
      goal: '比例式を等式に直して、x と y を求める',
      desc: '①は**比例式**。そのままでは計算しにくいので、先に「左辺＝右辺」の等式に直す',
      fig: ratioFig(v4, { alt }),
      why: why('比例式って、なんだっけ？', '「$a:b=c:d$」のように、**2つの比が等しい**ことを表す式。', [
        { fig: ratioFig(v4, { alt }), note: `$${v4[0]}:${v4[1]}$ と $${v4[2]}:${v4[3]}$ が、同じ比だということ` },
        { text: 'これも、$x$ と $y$ の関係を表す式の1つ。②と合わせて、式が2つあるから解けるよ。' },
      ]),
    });
    const swap = [times(r[0], r[2]), times(r[1], r[3])];
    const mixed = [r[0], r[2]].filter((q) => varsOfItems(q).length).length === 2 || [r[1], r[3]].filter((q) => varsOfItems(q).length).length === 2;
    b.group({
      label: '比例式を等式に直す',
      goal: '外がわどうし・内がわどうしをかけて、等式にする',
      desc: `外がわどうしの積と、内がわどうしの積は等しい。$${good}$`,
      quiz: choose(`$${v4[0]}:${v4[1]}=${v4[2]}:${v4[3]}$ を、等式に直すと？`, `$${good}$`, [
        !mixed && [`$${plainMx(swap[0].its)}=${plainMx(swap[1].its)}$`, `かけるのは、いちばん外がわの2つと、内がわの2つ。$${v4[0]}$ にかけるのは、どれかな`],
        [`$${sumMx(r[0], r[3])}=${sumMx(r[1], r[2])}$`, 'たすのではなく、かけるよ'],
        [`$${v4[0]}=${v4[2]}$、$${v4[1]}=${v4[3]}$`, '比が同じでも、数まで同じとは限らないよ。$6:4$ と $3:2$ は、同じ比だね'],
      ]),
    });
    b.step([eq(`${part(r[0], S.look)}×${part(r[3], S.look)}`, `${part(r[1], S.look)}×${part(r[2], S.look)}`, '=', { tag: '①' }), two], {
      label: '外と内をかける',
      desc: `外がわの $${v4[0]}$ と $${v4[3]}$、内がわの $${v4[1]}$ と $${v4[2]}$ を、それぞれかける`,
      fig: ratioFig(v4, { arcs: true, alt: `${alt}。外がわどうし、内がわどうしが、弓でむすばれている` }),
      merge: {},
      why: whyRatio(v4, pure, good),
    });
    b.step(S.lines(), {
      label: '等式を整える',
      desc: `①は $${good}$。ここからは、いつもの連立方程式`,
      fig: T.start,
      merge: { ...out.merge, ...inn.merge },
    });
    S.solve(b, { fig: T.fig });
    const k = S.root;
    const at4 = k ? r.map((q) => nMx(valOf(q, k))) : [];
    const e2 = S.eqs[1];
    const check = k ? `①は、$${at4[0]}:${at4[1]}$ と $${at4[2]}:${at4[3]}$ で、同じ比。②に入れると、${varsOfItems(e2.R).length ? `左辺も右辺も $${nMx(valOf(e2.L, k))}$` : `$${plugMx(e2.L, k)}=${nMx(valOf(e2.R, k))}$`}。どちらも成り立つ。` : S.check();
    return b.done({ answer: S.answer(), check, doneGoal: doneGoal(S) });
  },
};
const ratioTxt = (r: Four<Item[]>): string => {
  const v = r.map((q) => wrap(q, plainMx(q)));
  return `${v[0]}:${v[1]}=${v[2]}:${v[3]}`;
};
function whyRatio(v: Four<string>, pure: [number, number] | null, good: string): ReturnType<typeof why> {
  const W = pure ? `$x$ には $${v[3]}$、$y$ には $${v[2]}$ をかける。**外と外、内と内**だよ。` : 'となりどうしをかけないように。**外と外、内と内**だよ。';
  const T = '外と外、内と内をかけて、なぜいいの？',
    R = '$a:b=c:d$ のとき、いつも $ad=bc$ になる。$[a/b]=[c/d]$ の分母をはらった形と同じ。';
  if (pure) {
    const [m, n] = pure;
    return why(T, R, [
      { play: [ratioBars(m, n, { alt: `x の帯は${m}ます、y の帯は${n}ますの図` }), ratioBars(m, n, { both: true, alt: `x の帯${n}本と、y の帯${m}本が、どちらも${m * n}ますで、同じ長さの図` })], ms: 1700, note: `$x$ が${m}ます、$y$ が${n}ますの長さ。$x$ を${n}本、$y$ を${m}本ならべると、どちらも${m * n}ますで同じ長さ。だから $${good}$` },
    ], W);
  }
  return why(T, R, [
    { lines: [eq(`[${unwrap(v[0])}/${unwrap(v[1])}]`, `[${unwrap(v[2])}/${unwrap(v[3])}]`), eq(`${v[0]}×${v[3]}`, `${v[1]}×${v[2]}`)], note: `比が等しいとは、比の値（前÷後ろ）が等しいこと。両辺に $${v[1]}$ と $${v[3]}$ をかけると、分母が消える` },
  ], W);
}
const unwrap = (s: string): string => s.replace(/^\((.*)\)$/, '$1');

/* ==== recip：分母に x・y がある ==== */

/** k/x・k/y・数の項 */
interface RTerm {
  c: Rat;
  v: 'x' | 'y' | '';
  id: string;
  dec: boolean;
}
interface REq {
  L: RTerm[];
  R: RTerm[];
  tag: string;
}
interface RecipP {
  S: Simul;
  e: readonly [REq, REq];
}
const BIG = { x: '\\X', y: '\\Y' } as const;
const NOT = 'k/x、k/y の形の項を、+ か − でつないだ式にしてください。x と y は、分母に入れます';

/** 1つの項の読み取り。分母が 3x のようなときは 1/3 × 1/x と読む */
function rterm(e: E, s: 1 | -1): { c: Rat; x: number; y: number } {
  const bad = (): never => {
    throw new UserError(NOT);
  };
  const go = (q: E): { c: Rat; x: number; y: number } => {
    switch (q.k) {
      case 'n':
        return { c: q.v, x: 0, y: 0 };
      case 'v':
        return q.v === 'x' ? { c: Q1, x: 1, y: 0 } : q.v === 'y' ? { c: Q1, x: 0, y: 1 } : bad();
      case '(':
        return go(q.e);
      case '+':
        return q.a.length === 1 ? ((r) => ({ ...r, c: q.a[0].s < 0 ? qneg(r.c) : r.c }))(go(q.a[0].e)) : bad();
      case '/': {
        const n = go(q.n),
          d = go(q.d);
        if (d.c.n === 0) throw new UserError('分母が 0 になっています');
        return { c: qdiv(n.c, d.c), x: n.x - d.x, y: n.y - d.y };
      }
      case '*':
        return q.a.reduce(
          (r, t) => {
            const g = go(t.e);
            if (t.o === '/' && g.c.n === 0) throw new UserError('0 でわることはできません。わる数を、0 でない数にしてください');
            return t.o === '/' ? { c: qdiv(r.c, g.c), x: r.x - g.x, y: r.y - g.y } : { c: qmul(r.c, g.c), x: r.x + g.x, y: r.y + g.y };
          },
          { c: Q1, x: 0, y: 0 },
        );
      default:
        return bad();
    }
  };
  const r = go(e);
  return s < 0 ? { ...r, c: qneg(r.c) } : r;
}
function rside(nodes: readonly EdNode[], name: string): RTerm[] {
  const e = parseE(nodes, { what: name, vars: 'xy' });
  const parts = e.k === '+' ? e.a.map((t) => ({ e: t.e, s: t.s })) : [{ e, s: 1 as const }];
  return parts.map((q) => {
    const t = rterm(q.e, q.s);
    const v = t.x === -1 && t.y === 0 ? 'x' : t.x === 0 && t.y === -1 ? 'y' : t.x === 0 && t.y === 0 ? '' : null;
    if (v === null) throw new UserError(t.x > 0 || t.y > 0 ? 'x と y は、分母に入れてください。分母に文字が無い式は、「連立方程式」の型で解けます' : NOT);
    /* 0/y は、y が何でも 0。タイルにも書けないので、とって入れてもらう */
    if (v && !t.c.n) throw new UserError(`${name}に、分子が 0 の分数があります。0 をどんな数でわっても 0 なので、その項をとってから入れてください`);
    return { c: t.c, v, id: tid(), dec: q.e.k === 'n' && q.e.f === 'd' };
  });
}
/** [2/x] のように、分子に数をのせた形 */
const rMx = (t: RTerm, lead: boolean): string => {
  if (!t.v) return coefMx(t.c, '', lead, t.dec);
  const n = Math.abs(t.c.n);
  return `${t.c.n < 0 ? '-' : lead ? '' : '+'}[${n}/${t.c.d === 1 ? '' : t.c.d}${t.v}]`;
};
const KIND: Record<RTerm['v'], TermKind> = { x: 'x', y: 'y', '': 'c' };
const rCards = (ts: readonly RTerm[]): string => ts.map((t, i) => `&${KIND[t.v]}@${t.id}{${rMx(t, i === 0)}}`).join('');
const rPlain = (ts: readonly RTerm[]): string => ts.map((t, i) => rMx(t, i === 0)).join('');
const rSrc = (e: REq): string => `${rPlain(e.L)}=${rPlain(e.R)}`;
const rLine = (e: REq): Line => eq(rCards(e.L), rCards(e.R), '=', { tag: e.tag });
/** 図では、1/x を1枚のタイルにする。2/x なら2枚 */
const rItems = (ts: readonly RTerm[]): Item[] => ts.map((t) => (t.v ? term1({ n: t.c.n, d: 1 }, { [`[1/${t.c.d === 1 ? '' : t.c.d}${t.v}]`]: 1 }, false, t.id) : term1(t.c, {}, t.dec, t.id)));
const rView = (e: readonly [REq, REq]): TileView => ({ rows: e.map((q, i) => ({ id: `r${i}`, tag: q.tag, L: rItems(q.L), R: rItems(q.R) })), alt: `タイルの図。${e.map((q) => `${q.tag}は ${pt(rSrc(q))}`).join('、')}` });
const rLook = (m: Mono): TermKind => {
  const k = Object.keys(m)[0] ?? '';
  return !k ? 'c' : /[xX]/.test(k) ? 'x' : 'y';
};
const letters = (ts: readonly RTerm[]): Term[] => ts.map((t) => term1(t.c, t.v ? { [BIG[t.v]]: 1 } : {}, t.dec, t.id));
const invMx = (q: Rat): string => nMx(qdiv(Q1, q));

function readRecip(v: { f: readonly EdNode[][] }): RecipP {
  const e = [0, 1].map((i): REq => {
    const tag = ['①', '②'][i],
      name = `${tag}の式`;
    eqOf(v.f[i], name);
    const at = v.f[i].findIndex((n) => n.t === 'c' && n.v === '=');
    return { L: rside(v.f[i].slice(0, at), name), R: rside(v.f[i].slice(at + 1), name), tag };
  }) as [REq, REq];
  if (![...e[0].L, ...e[0].R, ...e[1].L, ...e[1].R].some((t) => t.v)) throw new UserError(NOT);
  let S: Simul;
  try {
    S = new Simul([letters(e[0].L), letters(e[0].R)], [letters(e[1].L), letters(e[1].R)], { vars: [BIG.x, BIG.y] });
  } catch (x) {
    if (x instanceof UserError) throw new UserError('1/x と 1/y が、両方出てくる2つの式にしてください');
    throw x;
  }
  S.std.forEach((s, n) => s.forEach((q) => small(q, `${S.tags[n]}の式`)));
  return { S, e };
}

export const recip: Sub<RecipP> = {
  kind: {
    k: 'recip',
    name: '分母に x と y',
    group: '連立方程式を解く',
    sub: '1/x を、1つの文字とみる',
    form: '① {0}\n② {1}',
    f: [eqField('①の式', ['frac', 'x', 'y', '=']), eqField('②の式', ['frac', 'x', 'y', '='])],
    ex: [vals('recip', ['[1/x]+[1/y]=[5/6]', '[1/x]-[1/y]=[1/6]']), vals('recip', ['[2/x]+[3/y]=2', '[4/x]-[3/y]=1']), vals('recip', ['[1/x]+[2/y]=5', '[3/x]-[1/y]=1'])],
    note: '「分数」のキーで、分母に $x$ や $y$ を入れる。',
    preview: (v) => {
      const { e } = readRecip(v),
        w = rView(e);
      return new TileFig(['x', 'y'], rLook, [w]).first(w);
    },
  },
  read: readRecip,
  text: ({ e }) => titleOf('分母に文字：', e.map(rSrc)),
  ask: ({ e }) => ({ text: '次の連立方程式を解こう。', lines: e.map((q) => ctr(rSrc(q), { tag: q.tag })) }),
  start: () => '分母にある x と y の値を求める',
  solve: ({ S, e }) => {
    const b = steps(),
      r = S.root;
    const [X, Y] = r ? [r[BIG.x], r[BIG.y]] : [Q0, Q0];
    const v0 = rView(e);
    const back = (inv: boolean): TileView => ({
      rows: (
        [
          ['x', X],
          ['y', Y],
        ] as const
      ).map(([w, q], i) => ({ id: `r${i}`, ex: 150, L: [term1(1, { [inv ? w : `[1/${w}]`]: 1 }, false, `bk${w}`)], R: [term1(inv ? qdiv(Q1, q) : q, {}, false, `bv${w}`)] })),
      alt: inv ? `x＝${pt(invMx(X))}、y＝${pt(invMx(Y))}` : `1/x＝${pt(nMx(X))}、1/y＝${pt(nMx(Y))}`,
    });
    const ok = !!r && X.n !== 0 && Y.n !== 0;
    const T = tilesFor(S, {}, [v0, ...(ok ? [back(false), back(true)] : [])], rLook);
    const many = [...e[0].L, ...e[1].L].find((t) => t.v && Math.abs(t.c.n) > 1 && t.c.d === 1);
    b.start(e.map(rLine), {
      label: '問題',
      goal: '分母にある x と y の値を求める',
      desc: '$x$ と $y$ が**分母**にある。$[1/x]$ と $[1/y]$ を、それぞれ**ひとまとまり**と見よう',
      fig: T.start,
      why: why('分母に文字があるときは、どう考えるの？', '$[1/x]$ を**1つの文字**とみれば、いつもの形になる。', [
        { fig: T.start, note: '$[1/x]$ のタイルと、$[1/y]$ のタイル。$x$ と $y$ のタイルのときと、ならび方は同じ' },
        ...(many ? [{ text: `$${rMx({ ...many, c: { n: Math.abs(many.c.n), d: 1 } }, true)}$ は、$[1/${many.v}]$ が${tsu(Math.abs(many.c.n))}分。$${rMx({ ...many, c: { n: Math.abs(many.c.n), d: 1 } }, true)}=${Math.abs(many.c.n)}×[1/${many.v}]$ だよ。` }] : []),
      ]),
    });
    const good = srcOf(S.eqs[0]);
    const [t1, t2] = e[0].L;
    b.add(S.lines(), {
      label: '1/x＝X、1/y＝Y とおく',
      goal: '1/x と 1/y を、1つの文字に置きかえる',
      desc: '$[1/x]=\\X$、$[1/y]=\\Y$ とおくと、$\\X$ と $\\Y$ だけの式になる',
      fig: T.tiles.next({ ...startView(S), ms: 1500 }).fig,
      quiz: choose('$[1/x]=\\X$、$[1/y]=\\Y$ とおくと、①は？', `$${good}$`, [
        many && many === t1 && [`$[1/${many.c.n}]${good.replace(/^-?\d*/, '')}$`, `$${rMx(many, true)}$ は、$[1/${many.v}]$ が $${nMx({ n: Math.abs(many.c.n), d: 1 })}$ ${Math.abs(many.c.n) < 10 ? 'つ' : '個'}分だよ`],
        [`$[1/\\X]${t2 && t2.c.n < 0 ? '-' : '+'}[1/\\Y]=${rPlain(e[0].R)}$`, '$\\X$ は、$[1/x]$ そのもの。もう分数の形にはしないよ'],
        [`$${good.replace(/=.*$/, '')}=0$`, '右辺の数は、そのまま残そう'],
      ]),
      why: why('別の文字に置きかえていいの？', '$\\X$ は、$[1/x]$ に**つけた名前**。名前を変えただけなので、式の意味は変わらない。', [
        { lines: [rLine(e[0]), S.lineOf(S.eqs[0])], note: '同じ場所にある札が、名前だけ変わった' },
        { text: '求めるのは $x$ と $y$。$\\X$ と $\\Y$ が分かったら、さいごに**もとにもどす**のを忘れないように。' },
      ]),
    });
    S.solve(b, { fig: T.fig });
    if (!r) return b.done({ answer: S.answer(), check: S.check(), doneGoal: doneGoal(S) });
    const half = [eq('[1/x]', nMx(X)), eq('[1/y]', nMx(Y))];
    if (!ok) {
      const z = X.n === 0 ? 'x' : 'y';
      b.add(half, {
        label: 'もとの文字にもどす',
        goal: 'X と Y を、x と y にもどす',
        desc: `$[1/${z}]=0$ になる $${z}$ は**ない**。だから、もとの連立方程式に解はない`,
        fig: T.tiles.next({ ...back(false), alt: `1/x＝${pt(nMx(X))}、1/y＝${pt(nMx(Y))}` }).fig,
        why: why(`$[1/${z}]=0$ になる数は、なぜないの？`, '$1$ をどんな数でわっても、$0$ にはならない。', [{ text: `$1÷${z}=0$ なら、$1=0×${z}=0$ となってしまう。$1$ は $0$ ではないので、そんな $${z}$ はない。` }]),
      });
      return b.done({ answer: '解はない', check: `$\\X$ と $\\Y$ は求められたが、$[1/${z}]=0$ となる $${z}$ がない。`, doneGoal: '成り立たせる組が無いことが分かった' });
    }
    const x = qdiv(Q1, X),
      y = qdiv(Q1, Y);
    b.group({
      label: 'もとの文字にもどす',
      goal: 'X と Y から、x と y を求める',
      desc: `$[1/x]=${nMx(X)}$ だから $x=${nMx(x)}$、$[1/y]=${nMx(Y)}$ だから $y=${nMx(y)}$`,
      quiz: choose(`$\\X=${nMx(X)}$ のとき、$x$ は？`, `$x=${nMx(x)}$`, [
        [`$x=${nMx(X)}$`, 'それは $\\X$ の値。$\\X$ は $[1/x]$ のことだったね'],
        [`$x=${nMx(qneg(X))}$`, '符号は変わらないよ。$[1/x]$ と $x$ は、どんな関係かな'],
        [`$x=${nMx(qneg(x))}$`, '符号を、もう一度見てみよう'],
      ]),
    });
    b.step(half, {
      label: 'X と Y を、もとの形に',
      desc: `$\\X$ は $[1/x]$、$\\Y$ は $[1/y]$ だった。だから、$[1/x]=${nMx(X)}$、$[1/y]=${nMx(Y)}$`,
      ...T.tiles.next(back(false)),
      fresh: true,
      why: why('まだ、答えではないの？', `問題で聞かれているのは $x$ と $y$。$\\X=${nMx(X)}$ は、**$x$ の値ではない**。`.replace('**$x$ の値ではない**', '$x$ の値**ではない**'), [{ lines: [ctr(`\\X=[1/x]`), ctr(`[1/x]=${nMx(X)}`)], note: '置きかえた文字を、もとの形にもどす' }], '$\\X$ と $\\Y$ の値を、そのまま答えに書かないように。'),
    });
    b.step(new Simul(['x', nMx(x)], ['y', nMx(y)]).pair(), {
      label: '逆数にして x と y を出す',
      desc: `$[1/x]=${nMx(X)}$ の両がわを逆数にすると、$x=${nMx(x)}$。$y$ も同じように $y=${nMx(y)}$`,
      ...T.tiles.next(back(true)),
      merge: {},
      why: why('なぜ、逆数にすると x が出るの？', '等しい数は、**逆数にしても等しい**。$[1/x]$ の逆数は $x$。', [
        { lines: [eq('[1/x]', nMx(X)), eq('x', nMx(x))], note: X.n === 1 || X.n === -1 ? '分子が 1 どうしなので、分母も等しい' : `$${nMx(X)}$ の逆数は $${nMx(x)}$` },
        { text: `入れて確かめると、$1÷${x.n < 0 ? `(${nMx(x)})` : nMx(x)}=${nMx(X)}$。合っている。` },
      ] as WhyBlock[]),
    });
    const put = (q: REq): string => {
      /* はじめに、もとの分数に入れた形を見せてから、値を書く */
      const raw = q.L.map((t, i) => {
        const sg = t.c.n < 0 ? '-' : i ? '+' : '',
          k = qabs(t.c);
        if (!t.v) return sg + nMx(k);
        const z = t.v === 'x' ? x : y,
          zt = z.n < 0 ? `(${nMx(z)})` : nMx(z);
        return sg + (z.d === 1 && k.d === 1 ? `[${nMx(k)}/${zt}]` : `${nMx(k)}÷${zt}`);
      }).join('');
      const s = (ts: readonly RTerm[]): string => ts.map((t, i) => ((c: Rat) => (i === 0 ? nMx(c) : c.n < 0 ? nMx(c) : `+${nMx(c)}`))(t.v ? qdiv(t.c, t.v === 'x' ? x : y) : t.c)).join('');
      return `${q.tag}に入れると、$${raw}=${s(q.L)}=${s(q.R)}$`;
    };
    return b.done({ answer: `$x=${nMx(x)}$、$y=${nMx(y)}$`, check: `${put(e[0])}。${put(e[1])}。どちらも成り立つ。`, doneGoal: 'もとの式を成り立たせる組が分かった' });
  },
};
