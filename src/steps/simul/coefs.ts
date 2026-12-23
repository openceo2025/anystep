/* 係数（a や b）を求める型。どれも「分かっている x と y を式に入れて、a と b の方程式に直す」。画面には依存しない。
 *   coef 解が分かっている連立方程式の、a と b
 *   same 2組の連立方程式が同じ解をもつときの、a と b
 *   cond 解が、もう1つの式も成り立たせるときの、a */
import { Q0, qadd, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError, type EdNode } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import { LinEq, cards, expandAll, itemsE, plainMx, term1, termMx, tid, type Item, type Term } from '../../kit/algebra.ts';
import { Builder, choose, steps, why, type GroupOpt, type StepOpt } from '../../kit/build.ts';
import { ctr, eq, type Line } from '../../kit/line.ts';
import { Simul, plugMx, type SimEq, type SimulView } from '../../kit/simul.ts';
import type { FnKey, KitSolution, Why } from '../../kit/theme.ts';
import { rNum, rSides, vals, type Vals } from '../../kit/vals.ts';
import { parseE } from '../../math/ast.ts';
import { mWidth, mx, type TermKind } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { monoDeg, monoKey, type Mono } from '../../math/poly.ts';
import { KEYS_AB, TAGS, eqField, numField, pt, small, type Sub } from './base.ts';
import { flowFig, type FlowOpt } from './maps.ts';
import { braceLine, srcOf, titleOf } from './sys.ts';
import { TileFig, tilesFor, type TileView } from './tiles.ts';
import { chooseVal } from '../../kit/value.ts';

/* ---- a・b のある式 ---- */

type Val = Readonly<{ x: Rat; y: Rat }>;
interface AbEq extends SimEq {
  /** a か b があるか */
  ab: boolean;
}
/** a のついた項は青、b のついた項は緑。x だけの項は、これから数になるので、数と同じ色 */
const abLook = (m: Mono): TermKind => (m.a ? 'x' : m.b ? 'y' : 'c');
const xyOf = (m: Mono): 'x' | 'y' | null => (m.x ? 'x' : m.y ? 'y' : null);
const abOf = (m: Mono): 'a' | 'b' | null => (m.a ? 'a' : m.b ? 'b' : null);
const pairMx = (k: Val): string => `$x=${nMx(k.x)}$、$y=${nMx(k.y)}$`;

function readAb(a: readonly EdNode[], tag: string, letters: string): AbEq {
  const name = `${tag}の式`;
  if (!a.length) throw new UserError(`${name}が空です`);
  const [l, r] = rSides(a, name);
  const side = (n: readonly EdNode[]): Item[] => itemsE(parseE(n, { what: name, vars: letters }));
  const e = { L: side(l), R: side(r), tag };
  const all = expandAll([...e.L, ...e.R]).filter((t) => t.c.n !== 0);
  for (const t of all) {
    const xy = (t.m.x ?? 0) + (t.m.y ?? 0),
      ab = (t.m.a ?? 0) + (t.m.b ?? 0);
    if (xy > 1) throw new UserError(`${tag}は、x と y の一次の式にしてください（2乗や、x と y のかけ算は、ここではあつかえません）`);
    if (ab > 1) throw new UserError(`${tag}で、a や b をかけ合わせたところがあります。a や b は、1つの項に1つまでにしてください`);
    small(t.c, name);
  }
  if (!all.some((t) => xyOf(t.m))) throw new UserError(`${tag}に、x も y もありません。x か y の入った式にしてください`);
  return { ...e, ab: all.some((t) => abOf(t.m)) };
}
const lineAb = (e: AbEq, look: (m: Mono) => TermKind = abLook): Line => eq(cards(e.L, look), cards(e.R, look), '=', { tag: e.tag });

/** 値を入れた形（ax → a×2）。札つきのときは、入れた数の札に id `${項の id}v` をつける */
const plugAb = (its: readonly Item[], k: Val, tag: boolean): string => (tag ? plugMx(its, k, abLook, (_v, x, _n, id) => `&c@${id}v{${nMx(x)}}`) : plugMx(its, k));
/** 値を入れて計算した項（a・b の項か、数）。id は、もとの項のまま */
function reduce(its: readonly Item[], k: Val): Term[] {
  const one = (t: Term): Term => {
    const v = xyOf(t.m),
      u = abOf(t.m);
    return term1(v ? qmul(t.c, k[v]) : t.c, u ? { [u]: 1 } : {}, !!t.dec, t.id);
  };
  return its.flatMap((t): Term[] => {
    if (t.k === 't') return [one(t)];
    const ts = expandAll([t]).map(one);
    /* a(x+1) は、かっこの中が数だけになるので、1つの項にまとめる */
    if (ts.length > 1 && ts.every((q) => monoKey(q.m) === monoKey(ts[0].m))) return [term1(ts.reduce((s, q) => qadd(s, q.c), Q0), ts[0].m, false, t.id)];
    return ts;
  });
}
/** 0 の項を消す。ぜんぶ消えたら 0 を1つ残す */
const keep = (ts: Term[]): Term[] => {
  const r = ts.filter((t) => t.c.n !== 0);
  return r.length ? r : [term1(0, {}, false, ts[0]?.id ?? tid())];
};
/** a と b に数を入れた式（x と y の式にもどる） */
const fillAb = (its: readonly Item[], r: Readonly<Record<string, Rat>>): Term[] =>
  keep(
    expandAll(its).map((t) => {
      const u = abOf(t.m),
        v = xyOf(t.m);
      return term1(u ? qmul(t.c, r[u]) : t.c, v ? { [v]: 1 } : {}, !!t.dec);
    }),
  );
/** まちがい：x と y ではなく、a と b のほうに数を入れた形 */
const wrongAb = (e: AbEq, k: Val): string => `${plainMx(fillAb(e.L, { a: k.x, b: k.y }))}=${plainMx(fillAb(e.R, { a: k.x, b: k.y }))}`;
const plain = (e: { L: readonly Item[]; R: readonly Item[] }): string => `${plainMx(e.L)}=${plainMx(e.R)}`;

type Pic = Pick<StepOpt, 'fig' | 'tween' | 'ms'>;
/** 1つの式に x と y の値を入れる2手（入れる → 計算する）。
 *  はじめに、式の下へ「x＝1、y＝3」をならべる（途中の状態）。値の札が、そこから式の x と y の場所へとんでいく。
 *  also は、さいごの行で、上にならべておく式（先に計算しおわった式） */
function plugSteps(b: Builder, e: AbEq, out: SimEq, k: Val, o: { figs: readonly [Pic, Pic, Pic]; whys: readonly [Why | undefined, Why | undefined]; also?: SimEq }): void {
  const all = [...e.L, ...e.R];
  const label = `${e.tag}に値を入れる`,
    desc = `${e.tag}の $x$ に $${nMx(k.x)}$、$y$ に $${nMx(k.y)}$ を入れる`;
  b.step([lineAb(e), ctr(`x=&c@kx{${nMx(k.x)}}"、"y=&c@ky{${nMx(k.y)}}`)], { label, desc, fresh: true, mid: true, ...o.figs[0] });
  const from: Record<string, string[]> = {};
  for (const t of all.flatMap((q) => (q.k === 't' ? [q] : q.ts))) {
    const v = xyOf(t.m);
    if (v) from[`${t.id}v`] = [`k${v}`];
  }
  b.step(eq(plugAb(e.L, k, true), plugAb(e.R, k, true), '=', { tag: e.tag }), { label, desc, merge: from, ...o.figs[1], ...(o.whys[0] ? { why: o.whys[0] } : {}) });
  const merge: Record<string, string[]> = {};
  const ids = new Set([...out.L, ...out.R].map((t) => t.id));
  for (const t of all) if (ids.has(t.id)) merge[t.id] = t.k === 't' ? (xyOf(t.m) ? [`${t.id}v`] : []) : t.ts.map((u) => `${u.id}v`);
  const says = all.flatMap((t) => (t.k === 't' && xyOf(t.m) ? [`$${plugAb([t], k, false)}=${termMx(reduce([t], k)[0])}$`] : [])).filter((s) => !/^\$(.+)=\1\$$/.test(s));
  const lineOf = (q: SimEq): Line => eq(cards(q.L, abLook), cards(q.R, abLook), '=', { tag: q.tag });
  b.step(o.also ? [lineOf(o.also), lineOf(out)] : lineOf(out), {
    label: '計算して整える',
    desc: `${says.slice(0, 3).join('、')}${says.length ? '。' : ''}これを${out.tag}とする`,
    merge,
    ...o.figs[2],
    ...(o.whys[1] ? { why: o.whys[1] } : {}),
  });
}
const whyPlugAb = (e: AbEq, k: Val, letters: string): Why =>
  why(
    '解を、式に入れていいの？',
    '解は、式を**成り立たせる**値の組。だから、$x$ と $y$ の場所に入れても、等式は成り立つ。',
    [{ lines: [ctr(plain(e)), ctr(`${plugAb(e.L, k, false)}=${plugAb(e.R, k, false)}`)], note: `$x$ と $y$ が数になって、残った文字は $${letters}$ だけ` }],
    '$x$ と $y$ を、逆に入れないように。',
  );
const whyTimes = (e: AbEq, k: Val): Why | undefined => {
  const t = [...e.L, ...e.R].find((q): q is Term => q.k === 't' && !!xyOf(q.m) && !!abOf(q.m));
  if (!t) return undefined;
  const s = plugAb([t], k, false).replace(/^\+/, '');
  return why('a と数のかけ算は、どう書くの？', '文字と数の積は、$×$ をはぶいて、**数を文字の前**に書く。', [{ lines: ctr(`${s}=${termMx(reduce([t], k)[0])}`), note: '$x$ と $y$ を求める式と、同じ形になる' }]);
};

/* ==== coef：解から、a と b ==== */

interface CoefP {
  e: readonly [AbEq, AbEq];
  k: Val;
  S: Simul;
  out: readonly [SimEq, SimEq];
}
const start2 = '$x$ と $y$ の値は、もう分かっているよ。分からないのは、$a$ と $b$';

export const coef: Sub<CoefP> = {
  kind: {
    k: 'coef',
    name: '解から a と b',
    group: '係数を求める',
    sub: 'x＝○、y＝△ が解のとき',
    form: '① {0}\n② {1}\nの解が x＝{2}、y＝{3}',
    f: [eqField('①の式', KEYS_AB), eqField('②の式', KEYS_AB), numField('x の値'), numField('y の値')],
    ex: [vals('coef', ['ax+by=7', 'bx+ay=8', 2, 3]), vals('coef', ['ax+by=4', 'ax-by=8', 3, 1]), vals('coef', ['ax-2y=8', '3x+by=5', 2, -1]), vals('coef', ['2ax+by=1', 'ax-3by=11', 1, -1])],
    note: '分からない係数は $a$ と $b$。片方の式に $a$ だけ、もう片方に $b$ だけでもよい。',
    preview: (v) => {
      const e = readTwo(v);
      const w = abView(e);
      return new TileFig(['a', 'b'], abLook, [w]).first(w);
    },
  },
  read: (v) => {
    const e = readTwo(v);
    const k = { x: rNum(v.f[2], 'x の値'), y: rNum(v.f[3], 'y の値') };
    small(k.x, 'x の値');
    small(k.y, 'y の値');
    const out = e.map((q, i): SimEq => ({ L: keep(reduce(q.L, k)), R: keep(reduce(q.R, k)), tag: TAGS2[i] })) as [SimEq, SimEq];
    out.forEach((q, i) => {
      if (![...q.L, ...q.R].some((t) => monoDeg(t.m) && t.c.n !== 0)) throw new UserError(`${e[i].tag}は、値を入れると a も b も消えてしまいます。0 でない値にするか、式を変えてください`);
    });
    const has = (u: string): boolean => out.some((q) => [...q.L, ...q.R].some((t) => t.m[u] && t.c.n !== 0));
    for (const u of ['a', 'b']) if (!has(u)) throw new UserError(`値を入れると、${u} がどちらの式にも残りません。a と b の両方が出てくる組にしてください`);
    const S = new Simul([out[0].L, out[0].R], [out[1].L, out[1].R], { vars: ['a', 'b'], tags: ['③', '④'] });
    S.std.forEach((s, n) => s.forEach((q) => small(q, `${TAGS[n]}の式`)));
    return { e, k, S, out };
  },
  text: ({ e }) => titleOf('解から a と b：', e.map(srcOf)),
  ask: ({ e, k }) => ({ text: `次の連立方程式の解が ${pairMx(k)} のとき、$a$ と $b$ の値を求めよう。`, lines: [braceLine(e)] }),
  start: () => '解を式に入れて、a と b の値を求める',
  solve: ({ e, k, S, out }) => {
    const b = steps();
    /* 問題の形 → ①に値を入れた形（a×2）→ ③ → ②に値を入れた形 → ④ */
    const v0 = abView(e),
      [r0, r1] = v0.rows,
      s0 = { id: 'r0', tag: '③', L: out[0].L, R: out[0].R },
      s1 = { id: 'r1', tag: '④', L: out[1].L, R: out[1].R };
    const said = (i: 0 | 1): string => `${e[i].tag}に値を入れると ${pt(`${plugAb(e[i].L, k, false)}=${plugAb(e[i].R, k, false)}`)}`;
    const m1: TileView = { rows: [r0, { ...r1, o: 0.4 }], alt: `タイルの図。${e[0].tag}に値を入れるところ` },
      m3: TileView = { rows: [{ ...s0, o: 0.4 }, r1], alt: `タイルの図。${e[1].tag}に値を入れるところ` },
      v1: TileView = { rows: [{ ...r0, known: { ...k } }, { ...r1, o: 0.4 }], alt: `タイルの図。${said(0)}` },
      v2: TileView = { rows: [s0, { ...r1, o: 0.4 }], alt: `タイルの図。③は ${pt(plain(out[0]))}` },
      v3: TileView = { rows: [{ ...s0, o: 0.4 }, { ...r1, known: { ...k } }], alt: `タイルの図。${said(1)}` },
      v4: TileView = { rows: [s0, s1], alt: `タイルの図。③は ${pt(plain(out[0]))}、④は ${pt(plain(out[1]))}` };
    const T = tilesFor(S, {}, [v0, v1, v2, v3, v4], abLook);
    b.start(
      e.map((q) => lineAb(q)),
      {
        label: '問題',
        goal: 'a と b の値を求める',
        desc: `解が ${pairMx(k)} だと、もう分かっている。**分からないのは**、$a$ と $b$`,
        fig: T.start,
        why: why('a と b は、どんな文字？', '$a$ と $b$ は、**値が決まっているのに、かくれている数**。こういう文字を**定数**という。', [
          { lines: e.map((q) => lineAb(q)), note: `解の ${pairMx(k)} を手がかりにして、$a$ と $b$ の数を当てる` },
          { text: 'いつもは「式から、解の $x$ と $y$ を求める」。この問題は、その**逆**で「解から、式の $a$ と $b$ を求める」。' },
        ]),
      },
    );
    const bad = { x: k.y, y: k.x };
    const good = [`$${plain(out[0])}$`, `$${plain(out[1])}$`];
    const ask = (i: 0 | 1): ReturnType<typeof choose> =>
      chooseVal(`${e[i].tag}に ${pairMx(k)} を入れると？`, good[i], [
        [`$${plainMx(keep(reduce(e[i].L, bad)))}=${plainMx(keep(reduce(e[i].R, bad)))}$`, '$x$ と $y$ に入れる数が、逆になっていないかな'],
        [`$${wrongAb(e[i], k)}$`, '数が分かっているのは、$x$ と $y$ のほうだよ。$a$ と $b$ は、まだ分からない'],
        [`$${plainMx(keep(reduce(e[i].L, k)).map((t, n) => (n ? { ...t, c: qneg(t.c) } : t)))}=${plainMx(keep(reduce(e[i].R, k)))}$`, '後ろの項の符号を、もう一度見てみよう'],
      ]);
    b.group({
      label: '①に x と y の値を入れる',
      goal: '①を、a と b の式に変える',
      desc: `①に ${pairMx(k)} を入れると、${good[0]}`,
      quiz: [
        ...choose('$a$ と $b$ を求めたい。はじめに、何をする？', `①と②に、${pairMx(k)} を入れる`, [
          ['このまま、$x$ と $y$ を求める', start2],
          [`$a$ に $${nMx(k.x)}$、$b$ に $${nMx(k.y)}$ を入れる`, `$${nMx(k.x)}$ と $${nMx(k.y)}$ は、$x$ と $y$ の値だよ`],
        ]),
        ...ask(0),
      ],
    });
    plugSteps(b, e[0], out[0], k, { figs: [T.tiles.next(m1), T.tiles.next(v1), T.tiles.next(v2)], whys: [whyPlugAb(e[0], k, 'a$ と $b'), whyTimes(e[0], k)] });
    b.group({ label: '②に x と y の値を入れる', goal: '②も、a と b の式に変える', desc: `②に ${pairMx(k)} を入れると、${good[1]}`, quiz: ask(1) });
    plugSteps(b, e[1], out[1], k, {
      figs: [T.tiles.next(m3), T.tiles.next(v3), T.tiles.next(v4)],
      whys: [why('なぜ、②にも入れるの？', '分からない文字は $a$ と $b$ の**2つ**。だから、式も2つ用意する。', [{ lines: S.lines(), note: '文字が $a$ と $b$ の連立方程式ができた' }, { text: '文字の名前が $x$ と $y$ から $a$ と $b$ に変わっただけ。解き方は、いつもと同じだよ。' }]), undefined],
    });
    S.solve(b, { fig: T.fig });
    const r = S.root;
    if (!r) return b.done({ answer: S.kind === 'none' ? 'あてはまる $a$、$b$ はない' : '$a$、$b$ は1組に決まらない', check: S.check(), doneGoal: S.kind === 'none' ? 'a と b が無いことが分かった' : 'a と b が決まらないと分かった' });
    return b.done({ answer: S.answer(), check: `${S.answer()} とすると、${e.map((q) => backTxt(q, r, k)).join('。')}。どちらも、${pairMx(k)} で成り立つ。`, doneGoal: 'かくれていた a と b の値が分かった' });
  },
};
const TAGS2 = ['③', '④'] as const;
/** a と b に数をもどした式 */
const backTxt = (e: AbEq, r: Readonly<Record<string, Rat>>, k: Val): string => {
  const L = fillAb(e.L, r),
    R = fillAb(e.R, r);
  const v = expandAll(L).reduce((s, t) => qadd(s, xyOf(t.m) ? qmul(t.c, k[xyOf(t.m)!]) : t.c), Q0);
  return `${e.tag}は $${plainMx(L)}=${plainMx(R)}$ で、左辺は $${((s: string) => (s === nMx(v) ? s : `${s}=${nMx(v)}`))(plugMx(L, k))}$`;
};
function readTwo(v: Vals): [AbEq, AbEq] {
  const e = [0, 1].map((i) => readAb(v.f[i], TAGS[i], 'xyab')) as [AbEq, AbEq];
  e.forEach((q) => {
    if (!q.ab) throw new UserError(`${q.tag}に、a も b もありません。求めたい係数を、a か b にしてください。a が1つだけの問題は、「解が③もみたす」の型で解けます`);
  });
  return e;
}
const abView = (e: readonly AbEq[]): TileView => ({ rows: e.map((q, i) => ({ id: `r${i}`, tag: q.tag, L: q.L, R: q.R })), alt: `タイルの図。${e.map((q) => `${q.tag}は ${pt(plain(q))}`).join('、')}` });

/* ==== same・cond：x と y を先に求めてから、a（と b） ==== */

interface FlowP {
  es: AbEq[];
  /** a・b の無い式の番号と、ある式の番号 */
  p: readonly [number, number];
  q: readonly number[];
  S1: Simul;
  k: Val;
  /** a・b の式。q の順 */
  out: SimEq[];
}
const TAG3 = ['④', '⑤', '⑥'] as const;

function readFlow(v: Vals, n: 3 | 4): FlowP {
  const letters = n === 4 ? 'xyab' : 'xya';
  const es = Array.from({ length: n }, (_, i) => readAb(v.f[i], TAGS[i], letters));
  const what = n === 4 ? 'a も b も無い式' : 'a の無い式';
  const p = es.flatMap((e, i) => (e.ab ? [] : [i])),
    q = es.flatMap((e, i) => (e.ab ? [i] : []));
  if (p.length < 2) throw new UserError(`${what}が2つないと、x と y が求められません。${what}を、2つ入れてください`);
  if (p.length > 2) throw new UserError(n === 4 ? 'a か b のある式を、2つ入れてください' : 'a のある式を、1つ入れてください');
  const S1 = new Simul([es[p[0]].L, es[p[0]].R], [es[p[1]].L, es[p[1]].R], { tags: [TAGS[p[0]], TAGS[p[1]]] });
  S1.std.forEach((s) => s.forEach((c) => small(c, '式')));
  if (!S1.root) throw new UserError(`${TAGS[p[0]]}と${TAGS[p[1]]}の解が、1組に決まりません。${what}の数を変えてください`);
  const k = { x: S1.root.x, y: S1.root.y };
  const out = q.map((i, j): SimEq => ({ L: keep(reduce(es[i].L, k)), R: keep(reduce(es[i].R, k)), tag: n === 4 ? TAG3[j + 1] : TAG3[0] }));
  return { es, p: [p[0], p[1]], q, S1, k, out };
}
const flowEqs = (es: readonly AbEq[]): FlowOpt['eqs'] => es.map((e) => ({ tag: e.tag, v: plain(e), ab: e.ab }));
interface FlowAt {
  /** 残りの式のうち、値を入れて計算しおわった数 */
  n?: number;
  /** いま値を入れている式（残りの式の中での番号）と、その式の途中の形 */
  on?: number;
  put?: string;
  /** 「？」の箱に入れる、解いている途中の式 */
  now?: string;
}
/** 流れ図（0 問題 → 1 えらぶ → 2 左右に分ける → 3 x・y → 4 残りに代入 → 5 答え） */
function flowOf(f: FlowP, ab: string): (at: FlowOpt['at'], o?: FlowAt) => Scene {
  const xy = `x=${nMx(f.k.x)}"、"y=${nMx(f.k.y)}`;
  const [t1, t2] = f.p.map((i) => TAGS[i]);
  return (at, { n = f.q.length, on, put, now } = {}) => {
    /* 残りの式の、いまの形 */
    const then = f.q.map((i, j) => (at < 4 ? { tag: TAGS[i], v: plain(f.es[i]) } : j < n ? { tag: f.out[j].tag, v: plain(f.out[j]) } : { tag: TAGS[i], v: put && j === on ? put : plain(f.es[i]) }));
    const rest = then.map((e) => e.tag).join('と');
    const say = ['', `先に解く ${t1}と${t2}が、目立っている`, `左に ${t1}と${t2}、右に ${rest}`, `${t1}と${t2}から ${pt(xy)} が分かった`, on === undefined ? `右の ${rest}を使って、次の値を求めている` : `${pt(xy)} から、右の ${then[on].tag}へ矢印がのびている`, `${rest}から ${pt(ab)} が分かった`];
    const all = f.es.map((e, i) => (f.q.includes(i) ? then[f.q.indexOf(i)] : { tag: e.tag, v: plain(e) }));
    return flowFig({
      eqs: flowEqs(f.es),
      at,
      ...(at >= 3 ? { xy } : {}),
      ...(at >= 5 ? { ab } : {}),
      ...(at >= 4 ? { then } : {}),
      ...(on !== undefined ? { on } : {}),
      ...(now ? { now } : {}),
      alt: `式を使う順番の図。${all.map((e) => `${e.tag}は ${pt(e.v)}`).join('、')}${say[at] ? `。${say[at]}` : ''}${now ? `。いまの式は ${pt(now)}` : ''}`,
    });
  };
}
const listOf = (is: readonly number[]): string => is.map((i) => TAGS[i]).join('と');
/** 解いている途中の式。流れ図の「？」の箱に入れる（3x=9 → x=3 → x=3、y=？） */
function nowOf(v: SimulView, vars: readonly string[]): string | undefined {
  const got = vars.find((u) => v.known[u]);
  if (got && (v.at === 'meet' || v.at === 'back' || v.at === 'calc' || v.at === 'solve' || v.at === 'open')) return `${got}=${nMx(v.known[got])}"、"${vars.find((u) => u !== got)}="？"`;
  return v.work ? `${plainMx(v.work.L)}=${plainMx(v.work.R)}` : undefined;
}
const withNow = (now: string | undefined): FlowAt => (now ? { now } : {});
/** LinEq（1つの文字の方程式）の手に、図をつける受け皿。LinEq には図を渡せないので、手が出るたびに、いまの式から図を作る */
class Painted extends Builder {
  private readonly b: Builder;
  private readonly pic: () => Scene;
  constructor(b: Builder, pic: () => Scene) {
    super();
    this.b = b;
    this.pic = pic;
  }
  override group(o: GroupOpt): this {
    this.b.group(o);
    return this;
  }
  override step(lines: Line | Line[], o: StepOpt = {}): this {
    this.b.step(lines, { ...o, fig: this.pic() });
    return this;
  }
}

/** same と cond に共通の、はじめから「残りの式に代入する」まで */
function flowHead(b: Builder, f: FlowP, fig: ReturnType<typeof flowOf>, o: { letters: string; desc: string; whyStart: Why; whyPick: Why }): void {
  const { es, p, q, S1, k, out } = f;
  b.start(
    /* a・b のある式は、色をつけない（色のついた式が、先に使う2つ） */
    es.map((e) => lineAb(e, e.ab ? () => 'b' : S1.look)),
    { label: '問題', goal: `${o.letters.replace(/\$/g, '')} の値を求める`, desc: o.desc, fig: fig(0), why: o.whyStart },
  );
  const [t1, t2] = [TAGS[p[0]], TAGS[p[1]]],
    pick = `${t1}と${t2}`;
  const near = [p[0], q[0]].sort((x, y) => x - y);
  b.add(S1.lines(), {
    label: '先に解く2つをえらぶ',
    goal: 'x と y だけの式を、2つ見つける',
    desc: `${pick}には、${o.letters} が無い。だから、この2つで $x$ と $y$ が求められる`,
    fig: fig(1),
    fresh: true,
    quiz: choose('はじめに、どの2つの式を使う？', pick, [
      [listOf(near), `${TAGS[q[0]]}には、まだ分からない $${/a/.test(plain(es[q[0]])) ? 'a' : 'b'}$ があるよ。文字が2つだけの式をえらぼう`],
      q.length > 1 && [listOf(q), '$a$ と $b$ の入った式どうしだと、分からない文字が4つ。まだ解けないよ'],
      q.length === 1 && [listOf([p[1], q[0]].sort((x, y) => x - y)), `${TAGS[q[0]]}には、まだ分からない $a$ があるよ`],
    ]),
    why: o.whyPick,
  });
  S1.solve(b, { fold: `${pick}を解く`, goal: '共通の解の x と y を求める', fig: (v) => ({ fig: v.at === 'done' ? fig(3) : fig(2, withNow(nowOf(v, S1.vars))) }) });
  const bad = { x: k.y, y: k.x };
  b.group({
    label: `${q.length > 1 ? '残りの式' : TAGS[q[0]]}に代入する`,
    goal: `${o.letters.replace(/\$/g, '')} だけの式にする`,
    desc: `${q.map((i, j) => `${TAGS[i]}は $${plain(out[j])}$`).join('、')} になる`,
    quiz: chooseVal(`${TAGS[q[0]]}に ${pairMx(k)} を入れると？`, `$${plain(out[0])}$`, [
      [`$${plainMx(keep(reduce(es[q[0]].L, bad)))}=${plainMx(keep(reduce(es[q[0]].R, bad)))}$`, '$x$ と $y$ に入れる数が、逆になっていないかな'],
      [`$${wrongAb(es[q[0]], k)}$`, '数が分かったのは、$x$ と $y$ のほうだよ'],
      [`$${plainMx(keep(reduce(es[q[0]].L, k)).map((t, n) => (n ? { ...t, c: qneg(t.c) } : t)))}=${plainMx(keep(reduce(es[q[0]].R, k)))}$`, '後ろの項の符号を、もう一度見てみよう'],
    ]),
  });
  q.forEach((i, j) => {
    /* 箱に入りきらない長い式は、箱の中では、もとの形のまま */
    const put = `${plugAb(es[i].L, k, false)}=${plugAb(es[i].R, k, false)}`;
    plugSteps(b, es[i], out[j], k, {
      figs: [{ fig: fig(4, { n: j, on: j }) }, { fig: fig(4, { n: j, on: j, ...(mWidth(mx(put)) <= 10 ? { put } : {}) }) }, { fig: fig(4, { n: j + 1, on: j }) }],
      whys: j ? [undefined, undefined] : [whyPlugAb(es[i], k, o.letters.replace(/^\$|\$$/g, '')), whyTimes(es[i], k)],
      ...(j ? { also: out[0] } : {}),
    });
  });
}
/** さいごに、もとの式で確かめる手 */
function flowTail(b: Builder, f: FlowP, r: Readonly<Record<string, Rat>>, scene: Scene, ans: string): void {
  const rows = f.q.map((i) => {
    const L = fillAb(f.es[i].L, r),
      R = fillAb(f.es[i].R, r);
    return { tag: f.es[i].tag, L, R };
  });
  b.add(
    rows.map((e) => eq(plugMx(e.L, f.k), plugMx(e.R, f.k), '=', { tag: e.tag })),
    {
      label: 'もとの式で確かめる',
      goal: 'もとの式に、ぜんぶの値を入れて確かめる',
      desc: `${ans} なら、${rows.map((e) => `${e.tag}は $${plainMx(e.L)}=${plainMx(e.R)}$`).join('、')}。${pairMx(f.k)} で成り立つ`,
      fig: scene,
      fresh: true,
      why: why('なぜ、もとの式で確かめるの？', '計算のとちゅうの式で確かめると、**式をつくったときのまちがい**に気づけない。', [{ lines: rows.map((e) => ctr(plain(e))), note: `${ans} にもどした式。ここに ${pairMx(f.k)} を入れて、左辺と右辺が等しければよい` }]),
    },
  );
}
const askLines = (es: readonly AbEq[]): Line[] => (es.length === 4 ? [braceLine(es.slice(0, 2)), braceLine(es.slice(2))] : [braceLine(es.slice(0, 2)), braceLine(es.slice(2), false)]);
const AB: FnKey[] = KEYS_AB,
  A1: FnKey[] = ['x', 'y', 'a', '=', 'frac', 'paren'];

export const same: Sub<FlowP & { S2: Simul }> = {
  kind: {
    k: 'same',
    name: '同じ解をもつ2組',
    group: '係数を求める',
    sub: '①②の解と、③④の解が同じ',
    form: '① {0}\n② {1}\n③ {2}\n④ {3}\n①②の解と③④の解が同じ',
    f: [eqField('①の式', AB), eqField('②の式', AB), eqField('③の式', AB), eqField('④の式', AB)],
    ex: [vals('same', ['2x+y=7', 'ax+by=5', 'x-y=2', 'bx+ay=7']), vals('same', ['x+2y=4', 'ax-by=8', 'ax+by=4', '3x-y=5']), vals('same', ['3x+2y=4', 'ax+y=5', 'x+by=8', 'x-y=3'])],
    note: '$a$ も $b$ も無い式を2つ、$a$ か $b$ のある式を2つ入れる。順番は、どれでもよい。',
    preview: (v) => flowFig({ eqs: flowEqs(v.f.map((a, i) => readAb(a, TAGS[i], 'xyab'))), at: 0, alt: '4つの式がならんだ図' }),
  },
  read: (v) => {
    const f = readFlow(v, 4);
    const [p, q] = f.out;
    for (const u of ['a', 'b']) if (![p, q].some((e) => [...e.L, ...e.R].some((t) => t.m[u] && t.c.n !== 0))) throw new UserError(`値を入れると、${u} がどちらの式にも残りません。a と b の両方が出てくる式にしてください`);
    f.out.forEach((e, i) => {
      if (![...e.L, ...e.R].some((t) => monoDeg(t.m) && t.c.n !== 0)) throw new UserError(`${TAGS[f.q[i]]}は、値を入れると a も b も消えてしまいます。式を変えてください`);
    });
    const S2 = new Simul([p.L, p.R], [q.L, q.R], { vars: ['a', 'b'], tags: [p.tag, q.tag] });
    if (!S2.root) throw new UserError('a と b が、1組に決まりません。式の数を変えてください');
    S2.std.forEach((s) => s.forEach((c) => small(c, '式')));
    return { ...f, S2 };
  },
  text: ({ es }) => titleOf('同じ解をもつ2組：', es.map(srcOf)),
  ask: ({ es }) => ({ text: '①と②の連立方程式と、③と④の連立方程式の**解が同じ**とき、$a$ と $b$ の値を求めよう。', lines: askLines(es) }),
  start: () => '先に共通の解を求めてから、a と b を求める',
  solve: ({ S2, ...f }): KitSolution => {
    const b = steps(),
      r = S2.root!;
    const fig = flowOf(f, `a=${nMx(r.a)}"、"b=${nMx(r.b)}`);
    flowHead(b, f, fig, {
      letters: '$a$ と $b$',
      desc: '2組の解は**同じ**。その $x$ と $y$ は、①〜④の**どの式も**成り立たせる',
      whyStart: why('「解が同じ」は、どんな手がかりになるの？', '共通の解は、①と②も、③と④も成り立たせる。つまり、**4つの式の全部**に合う。', [
        { fig: fig(0), note: '青は $x$ と $y$ だけの式。だいだいは $a$ や $b$ のある式' },
        { text: 'だから、①と②、③と④という組のままで解かなくてもよい。**解きやすい2つ**を、先に使おう。' },
      ]),
      whyPick: why('組を入れかえて解いていいの？', '共通の解は、4つの式の**どれにも**合う。だから、どの2つを取り出しても、その解は同じ。', [
        { play: [fig(0), fig(1), fig(2)], note: '$x$ と $y$ だけの2つを組にすると、いつもの形になる' },
      ], '①と②の組のままだと、文字が多すぎて、とちゅうで止まってしまうよ。'),
    });
    S2.solve(b, { fold: 'a と b を求める', goal: `${S2.tags[0]}と${S2.tags[1]}を解いて、a と b を求める`, fig: (v) => ({ fig: v.at === 'done' ? fig(5) : fig(4, withNow(nowOf(v, S2.vars))) }) });
    flowTail(b, f, r, fig(5), S2.answer());
    return b.done({ answer: S2.answer(), check: `${S2.answer()} のとき、①〜④のどの式も、${pairMx(f.k)} で成り立つ。`, doneGoal: 'かくれていた a と b の値が分かった' });
  },
};

/** まとめに出す、流れ図のコマ（問題 → えらぶ → 分ける → x・y → 残りに入れる → a・b） */
export function flowDemo(): Scene[] {
  const { S2, ...f } = same.read(vals('same', ['2x+y=7', 'ax+by=5', 'x-y=2', 'bx+ay=7']));
  const r = S2.root!,
    fig = flowOf(f, `a=${nMx(r.a)}"、"b=${nMx(r.b)}`);
  return ([0, 1, 2, 3, 4, 5] as const).map((at) => fig(at));
}

export const cond: Sub<FlowP & { a: Rat }> = {
  kind: {
    k: 'cond',
    name: '解が③もみたす',
    group: '係数を求める',
    sub: '条件の式から a を求める',
    form: '① {0}\n② {1}\nの解が、次の③も成り立たせる\n③ {2}',
    f: [eqField('①の式', A1), eqField('②の式', A1), eqField('③の式', A1)],
    ex: [vals('cond', ['x+y=5', '2x-y=1', 'ax+y=9']), vals('cond', ['3x+y=9', 'ax-2y=4', 'x=y+3']), vals('cond', ['2x+ay=2', 'x-y=5', 'x+2y=-1']), vals('cond', ['ax+y=7', 'x-y=1', 'x=3'])],
    note: '$a$ の無い式を2つ、$a$ のある式を1つ入れる。$a$ の式は、①や②でもよい。「解の $x$ が 3」なら $x=3$ と、「比が $x:y=2:1$」なら $x=2y$ と打つ。',
    preview: (v) => flowFig({ eqs: flowEqs(v.f.map((a, i) => readAb(a, TAGS[i], 'xya'))), at: 0, alt: '3つの式がならんだ図' }),
  },
  read: (v) => {
    const f = readFlow(v, 3);
    const E = new LinEq(f.out[0].L, f.out[0].R, { v: 'a' });
    const a = E.root;
    if (!a) throw new UserError(`${TAGS[f.q[0]]}に値を入れると、a が1つに決まりません。式を変えてください`);
    small(a, 'a');
    return { ...f, a };
  },
  text: ({ es }) => titleOf('解が③もみたす：', es.map(srcOf)),
  ask: ({ es }) => ({ text: '①と②の連立方程式の解が、③も**成り立たせる**とき、$a$ の値を求めよう。', lines: askLines(es) }),
  start: () => '先に x と y を求めてから、a を求める',
  solve: ({ a, ...f }): KitSolution => {
    const b = steps();
    const fig = flowOf(f, `a=${nMx(a)}`);
    flowHead(b, f, fig, {
      letters: '$a$',
      desc: '①と②の解は、③も成り立たせる。その $x$ と $y$ は、3つの式の**どれにも**合う',
      whyStart: why('「③も成り立たせる」は、どんな手がかりになるの？', '①と②の解を③に入れても成り立つ、ということ。だから、その $x$ と $y$ は**3つの式の全部**に合う。', [
        { fig: fig(0), note: '青は $x$ と $y$ だけの式。だいだいは $a$ のある式' },
        { text: '分からない文字は $x$、$y$、$a$ の3つ。式も3つあるから、順番に求められるよ。' },
      ]),
      whyPick: why('①と②から解かなくてもいいの？', '求める $x$ と $y$ は、3つの式の**どれにも**合う。だから、どの2つから求めてもよい。', [
        { play: [fig(0), fig(1), fig(2)], note: '$a$ の無い2つを組にすると、いつもの形になる' },
      ], '$a$ のある式から始めると、文字が3つあって、とちゅうで止まってしまうよ。'),
    });
    const E = new LinEq(f.out[0].L, f.out[0].R, { v: 'a' });
    /* 最後の「a＝3」で、箱がうまる */
    const now = (): string => `${plainMx(E.L)}=${plainMx(E.R)}`;
    E.solve(new Painted(b, () => (now() === `a=${nMx(a)}` ? fig(5) : fig(4, withNow(now())))), { fold: 'a を求める', goal: `${f.out[0].tag}を解いて、a の値を求める` });
    const ans = `$a=${nMx(a)}$`;
    flowTail(b, f, { a }, fig(5), ans);
    return b.done({ answer: ans, check: `${ans} のとき、①〜③のどの式も、${pairMx(f.k)} で成り立つ。`, doneGoal: 'かくれていた a の値が分かった' });
  },
};
