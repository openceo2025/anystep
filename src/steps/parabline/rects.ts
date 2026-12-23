/* 放物線と、文字でおく点。
 *   sq x 軸との間の正方形・長方形　sq2 2つの放物線の間　peri まわりの長さ　sql 直線と y 軸も使う正方形
 *   vs 直線と放物線の間のたての線分　vs2 2つの放物線の間の線分　pgq 平行四辺形 OCQP
 * どれも同じ流れ：**x 座標を t とおく → ほかの点と長さを t で表す → 方程式 → t の範囲をたしかめる**。
 * 図の点は、方程式ができるまで「かりの場所」に置いておき、方程式の手で、答えの場所まで動かす。 */
import { Q, Q0, Q1, qabs, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { El, P2, Scene } from '../../figure/scene.ts';
import { steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq, type Line } from '../../kit/line.ts';
import { quadOf } from '../../kit/quad.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rOpt, vals, type Vals } from '../../kit/vals.ts';
import { coefMx, nMx, qnum } from '../../math/num.ts';
import { AF, EQF, alt, abMx, ask, askW, eqMx, lt, nP, onP, paMx, pair, rA, rLn, rQ, rootsOf, suMx, suN, suSq, suLin, tLn, tPa, tooBig, yAt, yOn, type Eqn, type Ln, type Mod, type Pt, type Su } from './base.ts';
import { Board, type Cx, type Part } from './board.ts';
import { toY } from './hands.ts';
import { tx } from './area.ts';
import { cxOf, finish, solveQuad, suP, whyPlus, yHand } from './para.ts';

/** 目もりの数を消した図。方程式が解けたら、もどす（solveQuad） */
const quiet = (cx: Cx): Cx => {
  cx.bd.quiet = true;
  return cx;
};

/* ---- 文字の式 ---- */

/** c2 t²＋c1 t＋c0 */
type Po = readonly [Rat, Rat, Rat];
const poMx = (p: Po, v: string = 't'): string => {
  const out = [p[0].n ? coefMx(p[0], `${v}^2`) : '', p[1].n ? coefMx(p[1], v) : '', p[2].n ? nMx(p[2]) : ''].filter((x) => x);
  return out.length ? out.map((x, i) => (i && !x.startsWith('-') ? `+${x}` : x)).join('') : '0';
};
const poSub = (a: Po, b: Po): Po => [qsub(a[0], b[0]), qsub(a[1], b[1]), qsub(a[2], b[2])];
const mono = (p: Po): boolean => p.filter((x) => x.n).length <= 1 && !p.some((x) => x.n < 0);
/** 大きいほう−小さいほう（とちゅうの式） */
const subMx = (hi: Po, lo: Po): string => `${poMx(hi)}-${mono(lo) ? poMx(lo) : `(${poMx(lo)})`}`;
const paT = (a: Rat): Po => [a, Q0, Q0];
const lnT = (l: Ln): Po => [Q0, l.a, l.b];
const ptT = (n: string, x: string, p: Po): string => `${n}${pair(x, poMx(p))}`;

/* ---- 図を、x0 から x1 まで動かす ---- */

const midOf = (e: El): P2 | null => (e.k === 'dot' ? e.p : e.k === 'seg' ? [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2] : null);
/** f(x) は、点が x にあるときの部品。文字は、いっしょに動く点や線について行く */
export function morph(cx: Cx, text: string, f: (x: number) => Part[], x0: number, x1: number): { fig: Scene; tween: (u: number) => Scene; ms: number } {
  const els = (x: number): Map<string, El> => new Map(f(x).flatMap((e) => (e && e.k !== 'req' ? [[e.id, e] as const] : [])));
  const fig = cx.fig(text, f(x1)),
    z = els(x1);
  return {
    fig,
    ms: 1500,
    tween: (u) => {
      const m = els(x0 + (x1 - x0) * u);
      return {
        ...fig,
        els: fig.els.map((e): El => {
          const n = m.get(e.id);
          if (n && n.k === 'seg' && e.k === 'seg') return { ...e, a: n.a, b: n.b };
          if (n && n.k === 'poly' && e.k === 'poly') return { ...e, p: n.p };
          if (n && n.k === 'dot' && e.k === 'dot') return { ...e, p: n.p };
          if (e.k !== 'txt') return e;
          const id = e.id.replace(/-t$/, ''),
            [p, q] = [m.get(id), z.get(id)].map((k) => k && midOf(k));
          return p && q ? cx.bd.keepIn({ ...e, p: [e.p[0] + p[0] - q[0], e.p[1] + p[1] - q[1]] }) : e;
        }),
      };
    },
  };
}
/** 答えの前の図で、点を置いておく「かりの場所」 */
const guessOf = (t: number): number => t * 0.62;

/* ---- 共通の手 ---- */

/** x 座標を文字でおくわけ。点がどこにあっても、y は式から決まる */
function whyT(a: Rat, t: number, n: string, on: Po, line?: Ln): Why {
  const A = qnum(a),
    f = (x: number): number => qnum(on[0]) * x * x + qnum(on[1]) * x + qnum(on[2]);
  const xs = [t * 0.55, t * 0.8, t * 1.1],
    bd = new Board([[0, 0], ...xs.flatMap((x): P2[] => [[x, f(x)], [-x * 0.6, A * x * x * 0.36]])], { h: 215 });
  return why(
    'なぜ、x 座標を文字でおくの？',
    `$${n}$ は、${line ? '直線' : '放物線'}の上の点。**$x$ 座標が決まれば、$y$ 座標は式から決まる**。だから、文字は $t$ の1つだけですむ。`,
    [
      {
        play: xs.map((x) => bd.scene([...bd.para('f', a), ...(line ? bd.line('l', line, { pen: 'd' }) : []), bd.seg('v', [x, 0], [x, f(x)], { pen: 'c', w: 2.4, dash: true }), ...bd.dot('x', [x, 0], { v: 't', pen: 'b' }), ...bd.dot(n, [x, f(x)], { v: ptT(n, 't', on), pen: 'e' })], `点 ${n} が動くと、x 座標 t も y 座標も変わる`)),
        ms: 1200,
        note: `$${n}$ がどこにあっても、座標は $${pair('t', poMx(on))}$ と書ける`,
      },
    ],
    line ? '長さを文字でおくと、ほかの点の座標が書きにくい。まず、$x$ 座標をおこう。' : `$y$ 座標のほうを $t$ とおくと、$x$ を求めるときに √ が出てきて、式がむずかしくなるよ。`,
  );
}
interface TpO {
  a: Rat;
  n: string;
  on: Po;
  t: number;
  line?: Ln;
  fig: Scene;
  /** t の範囲（t>0 など） */
  range?: string;
}
/** 1点の x 座標を t とおく */
function letT(b: Builder, o: TpO): void {
  const y = poMx(o.on),
    { a } = o;
  b.add(ctr(`${ptT(o.n, 't', o.on)}${o.range ? `"（"${o.range}"）"` : ''}`), {
    label: `${o.n} の座標を t で表す`,
    goal: `${o.n} の x 座標を t とおいて、y 座標も t で表す`,
    desc: `$${o.n}$ の $x$ 座標を $t$ とする。${o.line ? '直線' : '放物線'}の式の $x$ に $t$ を入れると、$y=${y}$`,
    fig: o.fig,
    fresh: true,
    why: whyT(a, o.t, o.n, o.on, o.line),
    quiz: ask(`$${o.n}$ の $x$ 座標を $t$ とすると、$y$ 座標は？`, `$${y}$`, o.line
      ? [[`$${coefMx(a, 't^2')}$`, `$${o.n}$ は、放物線ではなく**直線**の上の点だよ`], [`$${coefMx(o.line.a, 't')}$`, '直線の式の、切片もわすれずに'], ['$t$', '$x$ 座標と $y$ 座標は、いつも同じとはかぎらないよ']]
      : [['$t$', '$x$ 座標と $y$ 座標は、いつも同じとはかぎらないよ'], [`$${coefMx(qmul(Q(2), a), 't')}$`, '2乗は、2倍とはちがうよ'], [`$${coefMx(a, 't')}$`, '放物線の式には、2乗があるよ']]),
  });
}
interface Row {
  label: string;
  line: Line;
  desc: string;
  fig: Scene;
  why?: Why;
}
const rows = (b: Builder, rs: readonly Row[]): void => rs.forEach((r) => b.step(r.line, { label: r.label, desc: r.desc, fig: r.fig, fresh: true, ...(r.why ? { why: r.why } : {}) }));
/** 解の中から、条件に合う t だけをえらぶ */
function pickT(b: Builder, cx: Cx, o: { xs: readonly Su[]; t: Su; cond: string; ng: string; what: string; fig: Scene; goal?: string }): void {
  const all = o.xs.map((x) => `t=${suMx(x)}`);
  if (o.xs.length < 2) return;
  const bad = o.xs.filter((x) => x !== o.t);
  b.add(ctr(`${o.cond}" だから、"t=${suMx(o.t)}`), {
    label: '合う t をえらぶ',
    goal: o.goal ?? '問題の条件に合う t だけを残す',
    desc: `${o.ng}`,
    fig: o.fig,
    fresh: true,
    why: bad.some((x) => !x.p.n && !x.c.n) ? whyPlus('t', o.what) : why('なぜ、答えにならない解があるの？', '方程式は、**式に合う数**をぜんぶ見つける。その中に、問題の条件に合わない数がまじることがある。', [{ lines: ctr(`${o.cond}`), note: `$t=${suMx(bad[0])}$ は、この条件に合わない` }], '解いたあとに、「$t$ はどんな範囲の数か」を、もう一度たしかめよう。'),
    quiz: ask('答えになる $t$ は、どれ？', `$t=${suMx(o.t)}$ だけ`, [[`$${all.join('$ と $')}$ の両方`, `${o.ng}`], ...bad.map((x): [string, string] => [`$t=${suMx(x)}$ だけ`, `${o.ng}`])]),
  });
  void cx;
}

/* ---- x 軸との間・2つの放物線の間の長方形 ---- */

type Shape = 's' | 'w' | 'h';
const SHAPES = { name: '形', items: [{ v: 's', t: '正方形' }, { v: 'w', t: 'よこ＝たての2倍' }, { v: 'h', t: 'たて＝よこの2倍' }] };
const shapeText = (s: Shape): string => (s === 's' ? '四角形 $ABCD$ が正方形になる' : s === 'w' ? '長方形 $ABCD$ で、よこの長さがたての長さの2倍になる' : '長方形 $ABCD$ で、たての長さがよこの長さの2倍になる');
const shapeName = (s: Shape): string => (s === 's' ? '正方形になる' : s === 'w' ? 'よこ＝たての2倍になる' : 'たて＝よこの2倍になる');

interface Box {
  /** A がのる放物線 */
  a: Rat;
  /** B がのる放物線（x 軸なら 0） */
  c: Rat;
  t: Rat;
}
/** 「なぜ？」で、点が行きすぎた図も見せるので、その分まで図に入れておく */
const OVER = Q(28, 25);
const boxCx = (o: Box): Cx => {
  const [A, B] = [onP(o.a, o.t), [o.t, yOn(o.c, o.t)] as Pt];
  const cx = quiet(cxOf(o.a, [], { see: [A, B, onP(o.a, qmul(o.t, OVER)), onP(o.c, qmul(o.t, OVER)), [qneg(o.t), Q0], [qmul(o.t, Q(5, 4)), Q0]], same: true, h: 250, name: o.c.n ? '①' : undefined }));
  if (o.c.n) cx.put('f2', cx.bd.para('f2', o.c, { pen: 'd', name: '②' }));
  return cx;
};
interface Tag {
  A?: string;
  B?: string;
  C?: string;
  D?: string;
  /** たて・よこの長さ */
  v?: string;
  h?: string;
  even?: boolean;
  hot?: string;
}
const boxParts = (cx: Cx, o: Box, x: number, g: Tag): Part[] => {
  const [ya, yb] = [qnum(o.a) * x * x, qnum(o.c) * x * x],
    P: Record<string, P2> = { A: [x, ya], B: [x, yb], C: [-x, yb], D: [-x, ya] };
  return [
    cx.bd.fill('r', [P.A, P.B, P.C, P.D], { pen: 'a', fill: 0.2, line: true, w: 2 }),
    ...(g.v ? cx.bd.bar('rv', P.A, P.B, g.v, { pen: 'c', w: 4, ...(g.even ? { tick: 1 } : {}) }) : []),
    ...(g.h ? cx.bd.bar('rh', P.B, P.C, g.h, { pen: 'b', w: 4, ...(g.even ? { tick: 1 } : {}) }) : []),
    ...['A', 'B', 'C', 'D'].flatMap((n) => cx.bd.dot(n, P[n], { v: g[n as 'A'] ?? n, ...(g.hot?.includes(n) ? { hot: true } : {}), ...(n === 'A' ? { pen: 'e' as const } : {}) })),
  ];
};
/** 頂点と、たて・よこの長さを t で表す（sq・sq2・peri に共通） */
function boxHand(b: Builder, cx: Cx, o: Box): { v: Po; h: Po; g: number } {
  const g = guessOf(qnum(o.t)),
    zero = !o.c.n,
    pa = paT(o.a),
    pc = paT(o.c),
    f = (tag: Tag, text: string): Scene => cx.fig(text, boxParts(cx, o, g, tag));
  letT(b, { a: o.a, n: 'A', on: pa, t: qnum(o.t), range: 't>0', fig: f({ A: ptT('A', 't', pa), hot: 'A' }, `点 A の座標を t で表した`) });
  b.group({
    label: 'ほかの頂点を t で表す',
    goal: 'B、C、D の座標を、t を使って表す',
    desc: `$${ptT('D', '-t', pa)}$、$${ptT('B', 't', pc)}$、$${ptT('C', '-t', pc)}$`,
    quiz: ask('$D$ の座標は、どれ？', `$${pair('-t', poMx(pa))}$`, [
      [`$${pair('t', poMx(paT(qneg(o.a))))}$`, '$y$ 軸について対称な点は、$x$ 座標の符号が変わるよ'],
      [`$${pair('-t', poMx(paT(qneg(o.a))))}$`, '$D$ は $A$ と同じ高さ。$y$ 座標は変わらないよ'],
      [`$${pair('0', poMx(pa))}$`, 'それは、$y$ 軸の上の点だよ'],
    ]),
  });
  rows(b, [
    { label: 'D の座標', line: ctr(ptT('D', '-t', pa)), desc: '$D$ は、$y$ 軸について $A$ と対称。$x$ 座標の符号だけが変わる', fig: f({ A: ptT('A', 't', pa), D: ptT('D', '-t', pa), hot: 'D' }, '点 D は、y 軸について A と対称') },
    { label: 'B、C の座標', line: ctr(`${ptT('B', 't', pc)}"、"${ptT('C', '-t', pc)}`), desc: zero ? '$B$ と $C$ は、$x$ 軸の上の点なので、$y$ 座標は $0$' : `$B$ の $x$ 座標は、$A$ と同じ $t$。②の上の点なので、$y$ 座標は $${poMx(pc)}$`, fig: f({ B: ptT('B', 't', pc), C: ptT('C', '-t', pc), hot: 'BC' }, '点 B、C の座標を t で表した') },
  ]);
  const [hi, lo] = lt(o.c, o.a) ? [pa, pc] : [pc, pa],
    v = poSub(hi, lo),
    h: Po = [Q0, Q(2), Q0],
    vs = poMx(v);
  b.group({
    label: 'たてとよこを t で表す',
    goal: '長方形の、たてとよこの長さを t で表す',
    desc: `たて $#c{${vs}}$、よこ $#b{2t}$`,
    quiz: ask('よこの長さ $BC$ は、どれ？', '$2t$', [['$t$', 'それは、$y$ 軸から $B$ までの長さ。$C$ から $B$ まで、ぜんぶの長さだよ'], ['$t^2$', '$t+t$ は、$2t$ だよ。$t×t$ とはちがうよ'], ['$0$', '$t-t$ ではなく、$t-(-t)$ だよ']]),
  });
  rows(b, [
    { label: 'たての長さ AB', line: eq('AB', `${subMx(hi, lo)}=#c{${vs}}`), desc: `上の点の $y$ 座標から、下の点の $y$ 座標をひく`, fig: f({ v: vs }, 'たての長さ AB') },
    {
      label: 'よこの長さ BC',
      line: eq('BC', 't-(-t)=#b{2t}'),
      desc: '右の点の $x$ 座標から、左の点の $x$ 座標をひく',
      fig: f({ v: vs, h: '2t' }, 'よこの長さ BC'),
      why: why('なぜ、よこの長さは 2t なの？', '長さは、**右の $x$ 座標 − 左の $x$ 座標**。左の点 $C$ の $x$ 座標は $-t$ なので、$t-(-t)=2t$。', [{ fig: cx.fig('y 軸の右に t、左に t', boxParts(cx, o, g, { even: false }), cx.bd.bar('q1', [0, qnum(o.c) * g * g], [g, qnum(o.c) * g * g], 't', { pen: 'b', w: 4, tick: 1 }), cx.bd.bar('q2', [-g, qnum(o.c) * g * g], [0, qnum(o.c) * g * g], 't', { pen: 'b', w: 4, tick: 1 })), note: '$y$ 軸の右に $t$、左にも $t$。合わせて $2t$' }]),
    },
  ]);
  return { v, h, g };
}
function boxSolve(t: Box & { s: Shape }, m: { cx: Cx; b: Builder }): KitSolution {
  const { b, cx } = m,
    { s } = t,
    { v, g } = boxHand(b, cx, t);
  const k = s === 'w' ? Q(2) : Q1,
    L = coefMx(qmul(k, v[0]), 't^2'),
    R = s === 'h' ? '4t' : '2t',
    vs = poMx(v);
  const mo = morph(cx, `点が動いて、${shapeName(s)}所で止まる`, (x) => boxParts(cx, t, x, { v: vs, h: '2t', even: s === 's' }), g, qnum(t.t));
  b.add(ctr(s === 's' ? `#c{${vs}}=#b{2t}` : s === 'w' ? `#b{2t}=2×#c{${vs}}` : `#c{${vs}}=2×#b{2t}`), {
    label: '方程式をつくる',
    goal: s === 's' ? '正方形になる条件から、方程式をつくる' : 'たてとよこの関係から、方程式をつくる',
    desc: s === 's' ? '正方形は、**たてとよこの長さが等しい**。だから、2つを ＝ でつなぐ' : s === 'w' ? 'よこの長さが、たての長さの2倍と等しい' : 'たての長さが、よこの長さの2倍と等しい',
    ...mo,
    fresh: true,
    why: why('なぜ、この式で場所が決まるの？', `$A$ が動くと、たてもよこも変わる。**${s === 's' ? 'たて＝よこ' : s === 'w' ? 'よこ＝たて×2' : 'たて＝よこ×2'}** になる所は、$O$ のほかに1つだけ。`, [{ play: [0.45, 1, qnum(OVER)].map((r) => cx.fig(r === 1 ? '条件に合う形になった' : '条件に合わない長方形', boxParts(cx, t, qnum(t.t) * r, { even: r === 1 && s === 's', v: 'たて', h: 'よこ' }))), ms: 1300, note: '$t$ が小さいと、よこに長い。$t$ が大きいと、たてに長い' }]),
    quiz: ask('方程式は、どれ？', `$${s === 's' ? `${vs}=2t` : s === 'w' ? `2t=2×${vs}` : `${vs}=2×2t`}$`, [
      [`$${vs}=t$`, 'よこの長さは、$y$ 軸の左がわもあわせて $2t$ だよ'],
      s !== 's' && [`$${s === 'w' ? `${vs}=2×2t` : `2t=2×${vs}`}$`, 'どちらが、どちらの2倍かな。長いほうは、どちらかな'],
      s !== 's' && [`$${vs}=2t$`, 'それは、正方形になるときの式だよ'],
      [`$${vs}+2t=0$`, '長さが「等しい」ことを、式にしよう'],
      [`$${vs}×2t=1$`, '面積ではなく、たてとよこの長さの関係を使おう'],
    ]),
  });
  cx.put('r', boxParts(cx, t, qnum(t.t), { v: vs, h: '2t', even: s === 's' }));
  const r = solveQuad(b, cx, L, R, { v: 't', goal: '方程式を解いて、t の値を求める' });
  const xs = rootsOf(r),
    T = xs.find((x) => suN(x) > 0)!;
  pickT(b, cx, { xs, t: T, cond: 't>0', ng: '$t=0$ のときは、点がぜんぶ原点に重なって、四角形ができないよ', what: '四角形', fig: cx.fig('条件に合う場所') });
  const A = onP(t.a, t.t),
    [H, V] = [qmul(Q(2), t.t), qmul(v[0], qmul(t.t, t.t))];
  cx.put('r', boxParts(cx, t, qnum(t.t), { v: nMx(V), h: nMx(H), even: s === 's' }).filter((e) => !e || !e.id.startsWith('pA')));
  yHand(b, cx, t.a, [{ n: 'A', x: t.t, pen: 'e' }], { goal: 't の値を入れて、A の座標を求める', label: 'A の座標を求める', why: false, quiz: false });
  const [B, C, D] = [[t.t, yOn(t.c, t.t)], [qneg(t.t), yOn(t.c, t.t)], [qneg(t.t), A[1]]] as Pt[];
  return finish(b, cx, {
    answer: `$${nP('A', A)}$`,
    check: `$${nP('B', B)}$、$${nP('C', C)}$、$${nP('D', D)}$ となる。たて $${nMx(V)}$、よこ $${nMx(H)}$ で、たしかに${s === 's' ? 'たてとよこが等しい' : s === 'w' ? 'よこがたての2倍' : 'たてがよこの2倍'}！`,
    doneGoal: `${shapeName(s)}点 A が求められた！`,
  });
}

interface SqP extends Box {
  k: 'sq';
  s: Shape;
}
const tOf = (d: Rat, s: Shape): Rat => qdiv(Q(s === 's' ? 2 : s === 'w' ? 1 : 4), qabs(d));
export const sqMod: Mod<SqP> = {
  kind: {
    k: 'sq',
    name: '放物線とx軸の間の正方形',
    group: '文字でおく問題',
    sub: '正方形になる点 A',
    form: '放物線 $y=$ {0} $x^2$ の上の\n点A（$x$ 座標は正）\n$y$ 軸について対称な点D\n$x$ 軸にひいた垂線との交点B、C\n長方形ABCD が\n{a} になる点A',
    f: [AF],
    o: [SHAPES],
    ex: [vals('sq', [1], ['s']), vals('sq', ['[1/2]'], ['s']), vals('sq', [1], ['h'])],
  },
  read(v: Vals) {
    const a = rA(v, 0),
      s = rOpt(v, 0, ['s', 'w', 'h']),
      t = tOf(a, s);
    tooBig([onP(a, t)], '点 A');
    return { k: 'sq', a, c: Q0, t, s };
  },
  text: (t) => `${tPa(t.a)} と x軸の間の長方形が、${shapeName(t.s)}点A`,
  ask: (t) => ({ text: `放物線 $${paMx(t.a)}$ の上に、$x$ 座標が正の点 $A$ と、$y$ 軸について $A$ と対称な点 $D$ がある。$A$、$D$ から $x$ 軸に垂線をひき、$x$ 軸との交点をそれぞれ $B$、$C$ とする。${shapeText(t.s)}とき、点 $A$ の座標を求めよう。` }),
  start: (t) => `${shapeName(t.s)}点 A を求める`,
  fig0: (t) => {
    const cx = boxCx(t);
    return cx.fig('放物線と x 軸の間の長方形 ABCD', boxParts(cx, t, guessOf(qnum(t.t)), {}));
  },
  solve(t): KitSolution {
    const b = steps(),
      cx = boxCx(t);
    b.start(ctr(`${paMx(t.a)}"、"${t.s === 's' ? '"正方形 "ABCD' : t.s === 'w' ? '"よこ＝たての2倍"' : '"たて＝よこの2倍"'}`), { label: '図を見る', goal: this.start(t), desc: `$A$ が動くと、長方形の形が変わる。${shapeName(t.s)}のは、どこかな`, fig: this.fig0(t) });
    return boxSolve(t, { b, cx });
  },
};

interface Sq2P extends Box {
  k: 'sq2';
  s: Shape;
}
export const sq2Mod: Mod<Sq2P> = {
  kind: {
    k: 'sq2',
    name: '2つの放物線の間の正方形',
    group: '文字でおく問題',
    sub: '①の上の A、②の上の B',
    form: '放物線① $y=$ {0} $x^2$ の上の\n点A（$x$ 座標は正）と点D\n放物線② $y=$ {1} $x^2$ の上の\n点Bと点C\n長方形ABCD が\n{a} になる点A',
    f: [{ ...AF, name: '①の a の値' }, { ...AF, name: '②の a の値' }],
    o: [SHAPES],
    ex: [vals('sq2', [1, '-1'], ['s']), vals('sq2', [1, '[1/2]'], ['w']), vals('sq2', ['[1/2]', '-[1/2]'], ['s'])],
  },
  read(v: Vals) {
    const a = rA(v, 0, '①の a の値'),
      c = rA(v, 1, '②の a の値'),
      s = rOpt(v, 0, ['s', 'w', 'h']);
    if (qeq(a, c)) throw new UserError('2つの放物線が同じなので、間に長方形ができません。ちがう数にしてください');
    const t = tOf(qsub(a, c), s);
    tooBig([onP(a, t), onP(c, t)], '長方形の頂点');
    return { k: 'sq2', a, c, t, s };
  },
  text: (t) => `${tPa(t.a)} と ${tPa(t.c)} の間の長方形が、${shapeName(t.s)}点A`,
  ask: (t) => ({ text: `放物線①の上に点 $A$、$D$、放物線②の上に点 $B$、$C$ があり、四角形 $ABCD$ は長方形。$AB$ は $y$ 軸に平行、$AD$ は $x$ 軸に平行で、$A$ の $x$ 座標は正とする。${t.s === 's' ? '$ABCD$ が正方形になる' : t.s === 'w' ? 'よこの長さがたての長さの2倍になる' : 'たての長さがよこの長さの2倍になる'}とき、点 $A$ の座標を求めよう。`, lines: [ctr(paMx(t.a), { tag: '①' }), ctr(paMx(t.c), { tag: '②' })] }),
  start: (t) => `${shapeName(t.s)}点 A を求める`,
  fig0: (t) => {
    const cx = boxCx(t);
    return cx.fig('2つの放物線の間の長方形 ABCD', boxParts(cx, t, guessOf(qnum(t.t)), {}));
  },
  solve(t): KitSolution {
    const b = steps(),
      cx = boxCx(t);
    b.start([ctr(paMx(t.a), { tag: '①' }), ctr(paMx(t.c), { tag: '②' })], { label: '図を見る', goal: this.start(t), desc: `$A$ と $D$ は①、$B$ と $C$ は②の上。$A$ が動くと、長方形の形が変わる`, fig: this.fig0(t) });
    return boxSolve(t, { b, cx });
  },
};

/* ---- まわりの長さ ---- */

interface PeriP extends Box {
  k: 'peri';
  L: Rat;
}
export const periMod: Mod<PeriP> = {
  kind: {
    k: 'peri',
    name: 'まわりの長さから求める',
    group: '文字でおく問題',
    sub: 'x 軸との間の長方形',
    form: '放物線 $y=$ {0} $x^2$ の上の\n点A（$x$ 座標は正）\nと $x$ 軸の間の長方形ABCD の\nまわりの長さが {1} になる点A',
    f: [AF, { name: 'まわりの長さ', keys: ['frac'], ops: '.', size: 's' }],
    ex: [vals('peri', [1, 16]), vals('peri', ['[1/2]', 12]), vals('peri', [1, 6])],
    note: '長方形ABCD は、$y$ 軸について対称',
  },
  read(v: Vals) {
    const a = rA(v, 0),
      L = rQ(v.f[1], 'まわりの長さ', 2000);
    if (L.n <= 0) throw new UserError('まわりの長さは、0 より大きい数にしてください');
    const x = rootsOf(quadOf(qabs(a), Q(2), qneg(qmul(Q(1, 2), L)))).find((z) => suN(z) > 0)!;
    if (x.c.n) throw new UserError('点 A の x 座標に √ が出ます。まわりの長さを、たとえば y＝x² のときは 16、y＝(1/2)x² のときは 12 のようにしてください');
    tooBig([onP(a, x.p)], '点 A');
    return { k: 'peri', a, c: Q0, t: x.p, L };
  },
  text: (t) => `${tPa(t.a)} と x軸の間の長方形の、まわりが${tx(t.L)}になる点A`,
  ask: (t) => ({ text: `放物線 $${paMx(t.a)}$ の上に、$x$ 座標が正の点 $A$ と、$y$ 軸について $A$ と対称な点 $D$ がある。$A$、$D$ から $x$ 軸に垂線をひき、$x$ 軸との交点をそれぞれ $B$、$C$ とする。長方形 $ABCD$ のまわりの長さが $${nMx(t.L)}$ になるとき、点 $A$ の座標を求めよう。` }),
  start: (t) => `まわりの長さが ${tx(t.L)} になる点 A を求める`,
  fig0: (t) => {
    const cx = boxCx(t);
    return cx.fig('放物線と x 軸の間の長方形 ABCD', boxParts(cx, t, guessOf(qnum(t.t)), {}));
  },
  solve(t): KitSolution {
    const b = steps(),
      cx = boxCx(t),
      half = qmul(Q(1, 2), t.L);
    b.start(ctr(`${paMx(t.a)}"、まわりの長さ "${nMx(t.L)}`), { label: '図を見る', goal: this.start(t), desc: '$A$ が動くと、長方形の大きさが変わる。まわりの長さを、文字の式で表そう', fig: this.fig0(t) });
    const { v, g } = boxHand(b, cx, t),
      vs = poMx(v),
      sum = poMx([v[0], Q(2), Q0]);
    b.add(ctr(`2×(#c{${vs}}+#b{2t})=${nMx(t.L)}`), {
      label: '方程式をつくる',
      goal: 'まわりの長さを t で表して、方程式をつくる',
      desc: `長方形のまわりの長さは、**（たて＋よこ）×2**。これが $${nMx(t.L)}$`,
      ...morph(cx, `まわりの長さが ${tx(t.L)} になる所で止まる`, (x) => boxParts(cx, t, x, { v: vs, h: '2t' }), g, qnum(t.t)),
      fresh: true,
      quiz: ask('方程式は、どれ？', `$2×(${vs}+2t)=${nMx(t.L)}$`, [[`$${vs}+2t=${nMx(t.L)}$`, 'それは、たて1つとよこ1つだけ。まわりには、2つずつあるよ'], [`$${vs}×2t=${nMx(t.L)}$`, 'それは面積の式だよ'], [`$2×(${vs}+t)=${nMx(t.L)}$`, 'よこの長さは、$2t$ だよ']]),
      why: why('なぜ、2倍するの？', '長方形は、**向かい合う辺の長さが等しい**。たてが2つ、よこが2つある。', [{ lines: eq('"まわり"', `#c{${vs}}+#b{2t}+#c{${vs}}+#b{2t}`), note: 'まとめて書くと、（たて＋よこ）×2' }]),
    });
    cx.put('r', boxParts(cx, t, qnum(t.t), { v: vs, h: '2t' }));
    b.add(ctr(`${sum}=${nMx(half)}`), { label: '両辺を 2 でわる', goal: '式をかんたんにする', desc: `$${nMx(t.L)}÷2=${nMx(half)}$。たてとよこの和が $${nMx(half)}$`, fresh: true });
    const xs = rootsOf(solveQuad(b, cx, sum, nMx(half), { v: 't', goal: '方程式を解いて、t の値を求める' })),
      T = xs.find((x) => suN(x) > 0)!;
    pickT(b, cx, { xs, t: T, cond: 't>0', ng: '$A$ の $x$ 座標は正の数。負の数の $t$ は、条件に合わないよ', what: '長方形', fig: cx.fig('条件に合う場所') });
    const A = onP(t.a, t.t),
      [H, V] = [qmul(Q(2), t.t), qabs(A[1])];
    cx.put('r', boxParts(cx, t, qnum(t.t), { v: nMx(V), h: nMx(H) }).filter((e) => !e || !e.id.startsWith('pA')));
    yHand(b, cx, t.a, [{ n: 'A', x: t.t, pen: 'e' }], { goal: 't の値を入れて、A の座標を求める', label: 'A の座標を求める', why: false, quiz: false });
    return finish(b, cx, { answer: `$${nP('A', A)}$`, check: `たては $${nMx(V)}$、よこは $${nMx(H)}$。$2×(${nMx(V)}+${nMx(H)})=${nMx(t.L)}$ で、まわりの長さが合っている！`, doneGoal: 'まわりの長さに合う点 A が求められた！' });
  },
};

/* ---- 直線・放物線・y 軸の間の正方形 ---- */

interface SqlP {
  k: 'sql';
  a: Rat;
  e: Eqn;
  t: Rat;
}
const sqlCx = (t: SqlP): Cx => {
  const cx = quiet(cxOf(t.a, [], { see: [[t.t, yAt(t.e.ln, t.t)], onP(t.a, t.t), [qneg(qmul(t.t, Q(1, 2))), Q0], [Q0, t.e.ln.b], [qmul(t.t, Q(3, 2)), Q0]], same: true, h: 250, name: '①' }));
  return cx.put('ab', cx.bd.line('ab', t.e.ln, { pen: 'd', name: '②' }));
};
const sqlParts = (cx: Cx, t: SqlP, x: number, g: Partial<Record<'P' | 'Q' | 'R' | 'S' | 'v' | 'h', string>> & { even?: boolean; hot?: string }): Part[] => {
  const l = t.e.ln,
    [yp, yq] = [qnum(l.a) * x + qnum(l.b), qnum(t.a) * x * x],
    P: Record<string, P2> = { P: [x, yp], Q: [x, yq], R: [0, yq], S: [0, yp] };
  return [
    cx.bd.fill('r', [P.P, P.Q, P.R, P.S], { pen: 'a', fill: 0.2, line: true, w: 2 }),
    ...(g.v ? cx.bd.bar('rv', P.P, P.Q, g.v, { pen: 'c', w: 4, ...(g.even ? { tick: 1 } : {}) }) : []),
    ...(g.h ? cx.bd.bar('rh', P.R, P.Q, g.h, { pen: 'b', w: 4, ...(g.even ? { tick: 1 } : {}) }) : []),
    ...['P', 'Q', 'R', 'S'].flatMap((n) => cx.bd.dot(n, P[n], { v: g[n as 'P'] ?? n, ...(g.hot?.includes(n) ? { hot: true } : {}), ...(n === 'P' ? { pen: 'e' as const } : {}) })),
  ];
};
export const sqlMod: Mod<SqlP> = {
  kind: {
    k: 'sql',
    name: '直線と放物線の間の正方形',
    group: '文字でおく問題',
    sub: '1つの辺が y 軸の上にある',
    form: '放物線① $y=$ {0} $x^2$\n直線② {1}\n②の上の点P、①の上の点Q、\n$y$ 軸の上の点R、S で\n正方形PQRS ができる点P',
    f: [AF, { name: '直線の式', ...EQF }],
    ex: [vals('sql', [1, 'y=x+4']), vals('sql', ['[1/2]', 'y=x+8']), vals('sql', [1, 'y=2x+2'])],
    note: '放物線の a は正の数、直線の切片も正の数にする',
  },
  read(v: Vals) {
    const a = rA(v, 0),
      e = rLn(v, 1),
      l = e.ln;
    if (a.n < 0) throw new UserError('この型では、放物線の a を正の数にしてください');
    if (l.b.n <= 0) throw new UserError('この型では、直線の切片を正の数にしてください。直線が放物線より上にある所に、正方形をつくります');
    const x = rootsOf(quadOf(a, qsub(Q1, l.a), qneg(l.b))).find((z) => suN(z) > 0)!;
    if (x.c.n) throw new UserError('点 P の x 座標に √ が出ます。y＝x² と y＝x＋4 のように、数を変えてください');
    tooBig([onP(a, x.p), [x.p, yAt(l, x.p)]], '点 P');
    return { k: 'sql', a, e, t: x.p };
  },
  text: (t) => `${tPa(t.a)} と ${tLn(t.e.ln)} と y軸の間の正方形`,
  ask: (t) => ({ text: '直線②の上に、$x$ 座標が正の点 $P$ をとる。$P$ を通り $y$ 軸に平行な直線と、放物線①の交点を $Q$ とする。$P$ は $Q$ より上にある。$P$、$Q$ から $y$ 軸に垂線をひき、$y$ 軸との交点をそれぞれ $S$、$R$ とする。四角形 $PQRS$ が正方形になるとき、点 $P$ の座標を求めよう。', lines: [ctr(paMx(t.a), { tag: '①' }), ctr(eqMx(t.e), { tag: '②' })] }),
  start: () => '正方形になる点 P を求める',
  fig0: (t) => {
    const cx = sqlCx(t);
    return cx.fig('直線②と放物線①と y 軸の間の長方形 PQRS', sqlParts(cx, t, guessOf(qnum(t.t)), {}));
  },
  solve(t): KitSolution {
    const b = steps(),
      cx = sqlCx(t),
      { a } = t,
      l = t.e.ln,
      T = qnum(t.t),
      g = guessOf(T),
      [pl, pa] = [lnT(l), paT(a)],
      v = poSub(pl, pa),
      vs = poMx(v);
    b.start([ctr(paMx(a), { tag: '①' }), ctr(eqMx(t.e), { tag: '②' })], { label: '図を見る', goal: this.start(t), desc: '$P$ は②、$Q$ は①の上。$P$ が動くと、四角形の形が変わる', fig: this.fig0(t) });
    toY(b, t.e, '②', 'ab', 'd', cx);
    const f = (tag: Parameters<typeof sqlParts>[3], text: string): Scene => cx.fig(text, sqlParts(cx, t, g, tag));
    letT(b, { a, n: 'P', on: pl, t: T, line: l, range: 't>0', fig: f({ P: ptT('P', 't', pl), hot: 'P' }, '点 P の座標を t で表した') });
    b.add(ctr(ptT('Q', 't', pa)), { label: 'Q の座標を t で表す', goal: 'P の真下にある点 Q の座標を、t で表す', desc: `$Q$ は $P$ と $x$ 座標が同じ。①の上の点なので、$y$ 座標は $${poMx(pa)}$`, fig: f({ Q: ptT('Q', 't', pa), hot: 'Q' }, '点 Q の座標を t で表した'), fresh: true });
    b.group({ label: 'たてとよこを t で表す', goal: '四角形の、たてとよこの長さを t で表す', desc: `たて $#c{${vs}}$、よこ $#b{t}$`, quiz: ask('たての長さ $PQ$ は、どれ？', `$${vs}$`, [[`$${poMx(poSub(pa, pl))}$`, '長さは、上の点の $y$ 座標から、下の点の $y$ 座標をひくよ'], [`$${poMx([a, l.a, l.b])}$`, '2つの $y$ 座標を、たしていないかな'], [`$${poMx(pl)}$`, 'それは、$x$ 軸から $P$ までの高さだよ']]) });
    rows(b, [
      { label: 'たての長さ PQ', line: eq('PQ', `${subMx(pl, pa)}=#c{${vs}}`.replace(`${subMx(pl, pa)}=#c{${subMx(pl, pa)}}`, `#c{${vs}}`)), desc: '上の点 $P$ の $y$ 座標から、下の点 $Q$ の $y$ 座標をひく', fig: f({ v: vs }, 'たての長さ PQ') },
      { label: 'よこの長さ QR', line: eq('QR', '#b{t}'), desc: '$R$ は $y$ 軸の上。$Q$ の $x$ 座標が、そのまま長さになる', fig: f({ v: vs, h: 't' }, 'よこの長さ QR') },
    ]);
    b.add(ctr(`#c{${vs}}=#b{t}`), {
      label: '方程式をつくる',
      goal: '正方形になる条件から、方程式をつくる',
      desc: '正方形は、**たてとよこの長さが等しい**。だから、2つを ＝ でつなぐ',
      ...morph(cx, '点が動いて、正方形になる所で止まる', (x) => sqlParts(cx, t, x, { v: vs, h: 't', even: true }), g, T),
      fresh: true,
      quiz: ask('方程式は、どれ？', `$${vs}=t$`, [[`$${vs}=2t$`, 'よこは、$y$ 軸から $Q$ まで。左がわには、のびていないよ'], [`$${vs}=0$`, 'それは、$P$ と $Q$ が重なるときの式だよ'], [`$${poMx(pl)}=t$`, 'たての長さは、$P$ の $y$ 座標から、$Q$ の $y$ 座標をひいたものだよ']]),
      why: why('なぜ、この式で場所が決まるの？', '$P$ が右へ動くと、よこの長さは**いつも同じ速さでのびる**。たては、交点に近づくと短くなる。だから、**同じ長さになる所**が1つある。', [{ play: [0.45, 0.75, 1].map((r) => cx.fig(r === 1 ? 'たてとよこが同じになった' : 'まだ、たてのほうが長い', sqlParts(cx, t, T * r, { even: r === 1, v: 'たて', h: 'よこ' }))), ms: 1300, note: '$t$ が小さいうちは、たてに長い。たて＝よこになった所で、正方形になる' }]),
    });
    cx.put('r', sqlParts(cx, t, T, { v: vs, h: 't', even: true }));
    const xs = rootsOf(solveQuad(b, cx, vs, 't', { v: 't', goal: '方程式を解いて、t の値を求める' })),
      X = xs.find((x) => suN(x) > 0)!;
    pickT(b, cx, { xs, t: X, cond: 't>0', ng: '$P$ の $x$ 座標は正の数。負の数の $t$ は、条件に合わないよ', what: '正方形', fig: cx.fig('条件に合う場所') });
    const P: Pt = [t.t, yAt(l, t.t)],
      Qp = onP(a, t.t);
    cx.put('r', sqlParts(cx, t, T, { v: nMx(t.t), h: nMx(t.t), even: true, P: nP('P', P) }));
    b.add(ctr(`y=${nMx(P[1])}"、"${nP('P', P)}`), { label: 'P の座標を求める', goal: 't の値を入れて、P の座標を求める', desc: `②の式 $y=${abMx(l.a, l.b)}$ の $x$ に、$${nMx(t.t)}$ を入れる`, fig: cx.fig(`点 ${alt(nP('P', P))}`), fresh: true });
    return finish(b, cx, { answer: `$${nP('P', P)}$`, check: `$${nP('Q', Qp)}$ なので、たては $${nMx(P[1])}-${Qp[1].n < 0 ? `(${nMx(Qp[1])})` : nMx(Qp[1])}=${nMx(qsub(P[1], Qp[1]))}$、よこは $${nMx(t.t)}$。たてとよこが等しい！`, doneGoal: '正方形になる点 P が求められた！' });
  },
};

/* ---- たての線分 ---- */

interface VsP {
  k: 'vs';
  a: Rat;
  e: Eqn;
  L: Rat;
  at: 'in' | 'out';
  xs: Su[];
}
/** 直線−放物線 の符号（間では正になるように、かけるもの） */
const signIn = (a: Rat, at: 'in' | 'out'): boolean => a.n > 0 === (at === 'in');
const vsPoly = (a: Rat, l: Ln, at: 'in' | 'out'): { hi: Po; lo: Po; up: 'P' | 'Q' } => (signIn(a, at) ? { hi: lnT(l), lo: paT(a), up: 'P' } : { hi: paT(a), lo: lnT(l), up: 'Q' });
const vsCx = (t: VsP): Cx => {
  const A = qnum(t.a),
    l = t.e.ln,
    y = (x: number): number => qnum(l.a) * x + qnum(l.b);
  const ends = rootsOf(quadOf(t.a, qneg(l.a), qneg(l.b))).map(suN),
    see = [...ends, ...t.xs.map(suN)].flatMap((x): P2[] => [[x, A * x * x], [x, y(x)]]);
  /* 「なぜ？」で見せる、交点の外がわの点も入れておく */
  const z = vsGuess({ a: t.a, e: t.e, at: 'out' });
  see.push([z, A * z * z]);
  const cx = quiet(cxOf(t.a, [], { see, name: '①' }));
  return cx.put('ab', cx.bd.line('ab', l, { pen: 'd', name: '②' }));
};
const vsParts = (cx: Cx, t: { a: Rat; e: Eqn }, x: number, v: string | null, g: { P?: string; Q?: string; s?: string; hot?: boolean } = {}): Part[] => {
  const l = t.e.ln,
    P: P2 = [x, qnum(l.a) * x + qnum(l.b)],
    q: P2 = [x, qnum(t.a) * x * x],
    s = g.s ?? '';
  return [...cx.bd.bar(`pq${s}`, P, q, v, { pen: 'c', w: 4.2, hot: g.hot }), ...cx.bd.dot(`P${s}`, P, { v: g.P ?? 'P', pen: 'e' }), ...cx.bd.dot(`Q${s}`, q, { v: g.Q ?? 'Q' })];
};
export const vsMod: Mod<VsP> = {
  kind: {
    k: 'vs',
    name: 'たての線分の長さ',
    group: '文字でおく問題',
    sub: '直線と放物線の間の PQ',
    form: '放物線① $y=$ {0} $x^2$\n直線② {1}\n②の上の点Pと、①の上の点Qを\n$y$ 軸に平行な線で結ぶとき\n①と②の交点の {a} で\n$PQ=$ {2} となる点Pの $x$ 座標',
    f: [AF, { name: '直線の式', ...EQF }, { name: 'PQ の長さ', keys: ['frac'], ops: '.', size: 's' }],
    o: [{ name: '点 P のある所', items: [{ v: 'in', t: '間' }, { v: 'out', t: '外がわ' }] }],
    ex: [vals('vs', [1, 'y=x+6', 4], ['in']), vals('vs', [1, 'y=2x+3', 5], ['out']), vals('vs', ['[1/2]', 'y=x+4', 4], ['in'])],
  },
  read(v: Vals) {
    const a = rA(v, 0),
      e = rLn(v, 1),
      L = rQ(v.f[2], 'PQ の長さ', 500),
      at = rOpt(v, 0, ['in', 'out']),
      l = e.ln;
    if (L.n <= 0) throw new UserError('PQ の長さは、0 より大きい数にしてください');
    if (rootsOf(quadOf(a, qneg(l.a), qneg(l.b))).length < 2) throw new UserError('この放物線と直線は、2点で交わりません。y＝x² と y＝x＋6 のように、2点で交わるようにしてください');
    const p = vsPoly(a, l, at),
      d = poSub(p.hi, p.lo),
      xs = rootsOf(quadOf(d[0], d[1], qsub(d[2], L)));
    if (!xs.length) throw new UserError(`2つの交点の間では、PQ がこの長さになる所がありません。もっと短い長さにするか、「外がわ」をえらんでください`);
    if (xs.some((x) => Math.abs(suN(x)) > 40 || x.p.d > 40 || x.c.d > 40 || Math.abs(qnum(a)) * suN(x) ** 2 > 250)) throw new UserError('点 P が、原点からとても遠くなります。もう少し小さい数にしてください');
    return { k: 'vs', a, e, L, at, xs };
  },
  text: (t) => `${tPa(t.a)} と ${tLn(t.e.ln)}、交点の${t.at === 'in' ? '間' : '外'}でPQ＝${tx(t.L)}`,
  ask: (t) => ({ text: `直線②の上に点 $P$ をとり、$P$ を通り $y$ 軸に平行な直線と、放物線①の交点を $Q$ とする。$P$ が、①と②の2つの交点の${t.at === 'in' ? '間' : '外がわ'}にあって、$PQ=${nMx(t.L)}$ になるとき、$P$ の $x$ 座標をぜんぶ求めよう。`, lines: [ctr(paMx(t.a), { tag: '①' }), ctr(eqMx(t.e), { tag: '②' })] }),
  start: (t) => `PQ＝${tx(t.L)} になる点 P の x 座標を求める`,
  fig0: (t) => {
    const cx = vsCx(t);
    return cx.fig('直線②の上の点 P と、放物線①の上の点 Q を結ぶたての線分', vsParts(cx, t, vsGuess(t), null));
  },
  solve(t): KitSolution {
    const b = steps(),
      cx = vsCx(t),
      { a, at, L } = t,
      l = t.e.ln,
      g = vsGuess(t),
      { hi, lo, up } = vsPoly(a, l, at),
      d = poSub(hi, lo),
      ds = poMx(d),
      dn = up === 'P' ? 'Q' : 'P';
    b.start([ctr(paMx(a), { tag: '①' }), ctr(eqMx(t.e), { tag: '②' })], { label: '図を見る', goal: this.start(t), desc: `$P$ と $Q$ は、$x$ 座標が同じ。交点の${at === 'in' ? '間' : '外がわ'}では、$${up}$ のほうが上にある`, fig: this.fig0(t) });
    toY(b, t.e, '②', 'ab', 'd', cx);
    const f = (v: string | null, k: { P?: string; Q?: string }, text: string): Scene => cx.fig(text, vsParts(cx, t, g, v, k));
    letT(b, { a, n: 'P', on: lnT(l), t: Math.max(1.5, ...t.xs.map((x) => Math.abs(suN(x)))), line: l, fig: f(null, { P: ptT('P', 't', lnT(l)) }, '点 P の座標を t で表した') });
    b.add(ctr(ptT('Q', 't', paT(a))), { label: 'Q の座標を t で表す', goal: 'P と x 座標が同じ点 Q の座標を、t で表す', desc: `$Q$ の $x$ 座標も $t$。①の上の点なので、$y$ 座標は $${poMx(paT(a))}$`, fig: f(null, { Q: ptT('Q', 't', paT(a)) }, '点 Q の座標を t で表した'), fresh: true });
    b.add(eq('PQ', `${subMx(hi, lo)}${subMx(hi, lo) === ds ? '' : `=#c{${ds}}`}`), {
      label: 'PQ の長さを t で表す',
      goal: '上の点と下の点の、y 座標の差を求める',
      desc: `たての長さは、**上の $y$ 座標 − 下の $y$ 座標**。上にあるのは $${up}$、下にあるのは $${dn}$`,
      fig: f(ds, {}, `PQ の長さを t で表した`),
      fresh: true,
      why: why('なぜ、上から下をひくの？', '長さは、いつも正の数。**大きいほう（上）から、小さいほう（下）をひく**と、正の数になる。', [{ play: [cx.fig('直線が上にある所', vsParts(cx, t, vsGuess({ a, e: t.e, at: 'in' }), null)), cx.fig('交点の外がわ', vsParts(cx, t, vsGuess({ a, e: t.e, at: 'out' }), null))], ms: 1400, note: '交点を通りすぎると、上と下が入れかわる。図を見て、どちらが上かをたしかめよう' }]),
      quiz: ask('$PQ$ の長さを表す式は、どれ？', `$${subMx(hi, lo)}$`, [[`$${subMx(lo, hi)}$`, `交点の${at === 'in' ? '間' : '外がわ'}で、上にあるのは $${up}$ のほうだよ`], [`$${poMx([qadd(hi[0], lo[0]), qadd(hi[1], lo[1]), qadd(hi[2], lo[2])])}$`, 'たすのではなく、ちがいを求めよう'], [`$${poMx(lnT(l))}$`, 'それは、$P$ の $y$ 座標だよ']]),
    });
    b.add(ctr(`#c{${ds}}=${nMx(L)}`), { label: '方程式をつくる', goal: `PQ が ${tx(L)} になることから、方程式をつくる`, desc: `$PQ$ の長さが $${nMx(L)}$ になる`, ...morph(cx, `PQ の長さが ${tx(L)} になる所で止まる`, (x) => vsParts(cx, t, x, nMx(L)), g, suN(t.xs[t.xs.length - 1])), fresh: true });
    const all = t.xs.flatMap((x, i) => vsParts(cx, t, suN(x), nMx(L), { s: `${i}` }));
    cx.put('pq', all);
    const r = rootsOf(solveQuad(b, cx, ds, nMx(L), { v: 't', goal: '方程式を解いて、t の値を求める', fig: () => cx.fig('PQ の長さが条件に合う所') }));
    const ans = r.map((x) => suMx(x));
    b.add(ctr(ans.map((x) => `t=${x}`).join('"、"')), { label: '範囲をたしかめる', goal: '求めた t が、問題の範囲に合うかをたしかめる', desc: `${r.length > 1 ? 'どちらも' : '$t$ は'}、2つの交点の${at === 'in' ? '間' : '外がわ'}にある。だから、${r.length > 1 ? '両方とも' : ''}答えになる`, fig: cx.fig('条件に合う点 P', cx.bd.para('f', a, { name: '①' })), fresh: true, why: why('なぜ、範囲をたしかめるの？', '方程式は、「$t$ がどこにあるか」までは知らない。**問題の条件に合うか**は、図にもどって見る。', [{ fig: cx.fig('PQ の長さが条件に合う所'), note: `$P$ が、①と②の交点の${at === 'in' ? '間' : '外がわ'}にあることを、図でたしかめる` }]) });
    const x0 = r[r.length - 1];
    const [yP, yQ] = [suLin(l.a, x0, l.b), suSq(a, x0)],
      plain = !x0.c.n;
    return finish(b, cx, {
      answer: ans.map((x) => `$x=${x}$`).join('、'),
      check: plain ? `$x=${ans[ans.length - 1]}$ のとき、$P$ の $y$ 座標は $${suMx(yP)}$、$Q$ の $y$ 座標は $${suMx(yQ)}$。ちがいは $${nMx(L)}$ で、合っている！` : `およその数でたしかめる。$x≒${(suN(x0)).toFixed(2)}$ のとき、$P$ の $y$ 座標は約 $${suN(yP).toFixed(2)}$、$Q$ は約 $${suN(yQ).toFixed(2)}$。ちがいは、ほぼ $${nMx(L)}$！`,
      doneGoal: 'PQ の長さに合う場所が求められた！',
    });
  },
};
/** はじめの図で P を置く場所（間なら、交点のまん中より少し右。外なら、右の交点の外） */
const vsGuess = (t: { a: Rat; e: Eqn; at: 'in' | 'out'; xs?: Su[] }): number => {
  const l = t.e.ln,
    [p, q] = rootsOf(quadOf(t.a, qneg(l.a), qneg(l.b))).map(suN),
    last = t.xs ? suN(t.xs[t.xs.length - 1]) : q;
  if (t.at === 'in') {
    const x = p + (q - p) * 0.62;
    return Math.abs(x - last) < (q - p) * 0.08 ? p + (q - p) * 0.4 : x;
  }
  return last > q ? q + (last - q) * 0.55 : q + (q - p) * 0.12;
};

/* ---- 2つの放物線と、たての線分 ---- */

interface Vs2P {
  k: 'vs2';
  a: Rat;
  c: Rat;
  L: Rat;
  t: Su;
}
const vs2Cx = (t: Vs2P): Cx => {
  const x = suN(t.t),
    cx = quiet(cxOf(t.a, [], { see: [[x, qnum(t.a) * x * x], [x, qnum(t.c) * x * x], [-x, 0]], name: '①' }));
  return cx.put('f2', cx.bd.para('f2', t.c, { pen: 'd', name: '②' }));
};
const vs2Parts = (cx: Cx, t: Vs2P, x: number, v: string | null, g: { P?: string; Q?: string } = {}): Part[] => {
  const [P, q]: P2[] = [[x, qnum(t.a) * x * x], [x, qnum(t.c) * x * x]];
  return [...cx.bd.bar('pq', P, q, v, { pen: 'c', w: 4.2 }), ...cx.bd.dot('P', P, { v: g.P ?? 'P', pen: 'e' }), ...cx.bd.dot('Q', q, { v: g.Q ?? 'Q' })];
};
export const vs2Mod: Mod<Vs2P> = {
  kind: {
    k: 'vs2',
    name: '2つの放物線とたての線分',
    group: '文字でおく問題',
    sub: '①の上の P、②の上の Q',
    form: '放物線① $y=$ {0} $x^2$ の\n上の点P と\n放物線② $y=$ {1} $x^2$ の\n上の点Q を\n$y$ 軸に平行な線で結ぶとき\n$PQ=$ {2} となる点P\n（$x$ 座標は正）',
    f: [{ ...AF, name: '①の a の値' }, { ...AF, name: '②の a の値' }, { name: 'PQ の長さ', keys: ['frac'], ops: '.', size: 's' }],
    ex: [vals('vs2', [1, '[1/2]', 8]), vals('vs2', ['[1/2]', '-[1/4]', 12]), vals('vs2', [2, 1, 3])],
  },
  read(v: Vals) {
    const a = rA(v, 0, '①の a の値'),
      c = rA(v, 1, '②の a の値'),
      L = rQ(v.f[2], 'PQ の長さ', 500);
    if (qeq(a, c)) throw new UserError('2つの放物線が同じなので、P と Q が重なってしまいます。ちがう数にしてください');
    if (L.n <= 0) throw new UserError('PQ の長さは、0 より大きい数にしてください');
    const x = rootsOf(quadOf(qabs(qsub(a, c)), Q0, qneg(L))).find((z) => suN(z) > 0)!;
    if (suN(x) > 40 || x.c.d > 40 || x.p.d > 40 || Math.max(Math.abs(qnum(a)), Math.abs(qnum(c))) * suN(x) ** 2 > 250) throw new UserError('点 P が、原点からとても遠くなります。もう少し小さい数にしてください');
    return { k: 'vs2', a, c, L, t: x };
  },
  text: (t) => `${tPa(t.a)} と ${tPa(t.c)} の間で PQ＝${tx(t.L)} の点P`,
  ask: (t) => ({ text: `放物線①の上に、$x$ 座標が正の点 $P$ をとる。$P$ を通り $y$ 軸に平行な直線と、放物線②の交点を $Q$ とする。$PQ=${nMx(t.L)}$ になるとき、点 $P$ の座標を求めよう。`, lines: [ctr(paMx(t.a), { tag: '①' }), ctr(paMx(t.c), { tag: '②' })] }),
  start: (t) => `PQ＝${tx(t.L)} になる点 P を求める`,
  fig0: (t) => {
    const cx = vs2Cx(t);
    return cx.fig('放物線①の上の点 P と、放物線②の上の点 Q', vs2Parts(cx, t, guessOf(suN(t.t)), null));
  },
  solve(t): KitSolution {
    const b = steps(),
      cx = vs2Cx(t),
      { a, c, L } = t,
      T = suN(t.t),
      g = guessOf(T),
      [pa, pc] = [paT(a), paT(c)],
      [hi, lo, up] = lt(c, a) ? [pa, pc, 'P'] : [pc, pa, 'Q'],
      d = poSub(hi, lo),
      ds = poMx(d);
    const f = (v: string | null, k: { P?: string; Q?: string }, text: string): Scene => cx.fig(text, vs2Parts(cx, t, g, v, k));
    b.start([ctr(paMx(a), { tag: '①' }), ctr(paMx(c), { tag: '②' })], { label: '図を見る', goal: this.start(t), desc: '$P$ は①、$Q$ は②の上。$x$ 座標は同じ。右へ行くほど、$PQ$ は長くなる', fig: this.fig0(t) });
    letT(b, { a, n: 'P', on: pa, t: T, range: 't>0', fig: f(null, { P: ptT('P', 't', pa) }, '点 P の座標を t で表した') });
    b.add(ctr(ptT('Q', 't', pc)), { label: 'Q の座標を t で表す', goal: 'P と x 座標が同じ点 Q の座標を、t で表す', desc: `$Q$ の $x$ 座標も $t$。②の上の点なので、$y$ 座標は $${poMx(pc)}$`, fig: f(null, { Q: ptT('Q', 't', pc) }, '点 Q の座標を t で表した'), fresh: true });
    b.add(eq('PQ', `${subMx(hi, lo)}=#c{${ds}}`), {
      label: 'PQ の長さを t で表す',
      goal: '上の点と下の点の、y 座標の差を求める',
      desc: `たての長さは、**上の $y$ 座標 − 下の $y$ 座標**。上にあるのは $${up}$`,
      fig: f(ds, {}, 'PQ の長さを t で表した'),
      fresh: true,
      quiz: ask('$PQ$ の長さを表す式は、どれ？', `$${ds}$`, [[`$${poMx([qadd(a, c), Q0, Q0])}$`, 'たすのではなく、ちがいを求めよう'], [`$${poMx(poSub(lo, hi))}$`, `上にあるのは $${up}$ のほう。長さは、正の数になるよ`], [`$${coefMx(d[0], 't')}$`, '$t^2$ どうしのひき算。$t^2$ は、そのまま残るよ']]),
      why: why('なぜ、上から下をひくの？', '長さは、いつも正の数。**大きいほう（上）から、小さいほう（下）をひく**と、正の数になる。', [{ play: [0.4, 0.7, 1].map((r) => cx.fig('右へ行くほど、PQ は長くなる', vs2Parts(cx, t, T * r, null))), ms: 1200, note: `右へ行っても、上にあるのは、いつも $${up}$ のほう` }], '下の点の $y$ 座標が負の数のときは、かっこをつけてひこう。'),
    });
    b.add(ctr(`#c{${ds}}=${nMx(L)}`), { label: '方程式をつくる', goal: `PQ が ${tx(L)} になることから、方程式をつくる`, desc: `$PQ$ の長さが $${nMx(L)}$ になる`, ...morph(cx, `PQ の長さが ${tx(L)} になる所で止まる`, (x) => vs2Parts(cx, t, x, nMx(L)), g, T), fresh: true });
    cx.put('pq', vs2Parts(cx, t, T, nMx(L)));
    const xs = rootsOf(solveQuad(b, cx, ds, nMx(L), { v: 't', goal: '方程式を解いて、t の値を求める' })),
      X = xs.find((x) => suN(x) > 0)!;
    pickT(b, cx, { xs, t: X, cond: 't>0', ng: '$P$ の $x$ 座標は正の数。負の数の $t$ は、条件に合わないよ', what: '線分', fig: cx.fig('条件に合う場所') });
    const P: Su[] = [X, suSq(a, X)],
      Qq: Su[] = [X, suSq(c, X)];
    cx.put('pq', vs2Parts(cx, t, T, nMx(L), { P: suP('P', P) }));
    b.add(ctr(`y=${suMx(P[1])}"、"${suP('P', P)}`), { label: 'P の座標を求める', goal: 't の値を入れて、P の座標を求める', desc: `①の式 $${paMx(a)}$ の $x$ に、$${suMx(X)}$ を入れる`, fig: cx.fig('点 P の座標'), fresh: true });
    return finish(b, cx, { answer: `$${suP('P', P)}$`, check: `$${suP('Q', Qq)}$ なので、$y$ 座標のちがいは $${up === 'P' ? `${suMx(P[1])}-${Qq[1].p.n < 0 ? `(${suMx(Qq[1])})` : suMx(Qq[1])}` : `${suMx(Qq[1])}-${P[1].p.n < 0 ? `(${suMx(P[1])})` : suMx(P[1])}`}=${nMx(L)}$。条件に合っている！`, doneGoal: 'PQ の長さに合う点 P が求められた！' });
  },
};

/* ---- 平行四辺形 OCQP ---- */

interface PgqP {
  k: 'pgq';
  a: Rat;
  e: Eqn;
  t: Rat;
}
const pgqCx = (t: PgqP): Cx => {
  const l = t.e.ln,
    cx = quiet(cxOf(t.a, [], { see: [onP(t.a, t.t), [t.t, yAt(l, t.t)], [Q0, l.b]], name: '①' }));
  return cx.put('ab', cx.bd.line('ab', l, { pen: 'd', name: '②' })).put('dC', cx.bd.dot('C', [Q0, l.b], { v: 'C' }));
};
const pgqParts = (cx: Cx, t: PgqP, x: number, v: string | null, g: { P?: string; Q?: string; even?: boolean } = {}): Part[] => {
  const l = t.e.ln,
    P: P2 = [x, qnum(t.a) * x * x],
    q: P2 = [x, qnum(l.a) * x + qnum(l.b)],
    C: P2 = [0, qnum(l.b)];
  const tick = g.even ? { tick: 1 } : {};
  return [cx.bd.fill('r', [[0, 0], C, q, P], { pen: 'a', fill: 0.18, line: true, w: 2 }), ...cx.bd.bar('oc', [0, 0], C, v ? nMx(qabs(l.b)) : null, { pen: 'c', w: 3.6, ...tick }), ...cx.bd.bar('pq', P, q, v, { pen: 'c', w: 4, ...tick }), ...cx.bd.dot('P', P, { v: g.P ?? 'P', pen: 'e' }), ...cx.bd.dot('Q', q, { v: g.Q ?? 'Q' })];
};
export const pgqMod: Mod<PgqP> = {
  kind: {
    k: 'pgq',
    name: '平行四辺形と点 P',
    group: '文字でおく問題',
    sub: 'y 軸に平行な2辺',
    form: '放物線① $y=$ {0} $x^2$\n直線② {1}\n②と $y$ 軸の交点C\n①の上の点P、②の上の点Q で\n四角形OCQP が\n平行四辺形になる点P',
    f: [AF, { name: '直線の式', ...EQF }],
    ex: [vals('pgq', [1, 'y=2x+3']), vals('pgq', ['[1/2]', 'y=x+4']), vals('pgq', [1, 'y=-3x+5'])],
    note: 'PQ は y 軸に平行',
  },
  read(v: Vals) {
    const a = rA(v, 0),
      e = rLn(v, 1),
      l = e.ln;
    if (!l.b.n) throw new UserError('直線が原点を通っていて、C と O が重なります。y＝2x＋3 のように、切片が 0 でない直線にしてください');
    if (!l.a.n) throw new UserError('直線が x 軸に平行だと、平行四辺形になる点 P がありません。傾きが 0 でない直線にしてください');
    const t = qdiv(l.a, a);
    tooBig([onP(a, t), [t, yAt(l, t)]], '点 P');
    return { k: 'pgq', a, e, t };
  },
  text: (t) => `${tPa(t.a)} と ${tLn(t.e.ln)} で、OCQPが平行四辺形`,
  ask: (t) => ({ text: '直線②と $y$ 軸の交点を $C$ とする。放物線①の上に、$O$ とはちがう点 $P$ をとり、$P$ を通り $y$ 軸に平行な直線と②の交点を $Q$ とする。四角形 $OCQP$ が平行四辺形になるとき、点 $P$ の座標を求めよう。', lines: [ctr(paMx(t.a), { tag: '①' }), ctr(eqMx(t.e), { tag: '②' })] }),
  start: () => '平行四辺形になる点 P を求める',
  fig0: (t) => {
    const cx = pgqCx(t);
    return cx.fig('直線②と y 軸の交点 C と、四角形 OCQP', pgqParts(cx, t, guessOf(qnum(t.t)), null));
  },
  solve(t): KitSolution {
    const b = steps(),
      cx = pgqCx(t),
      { a } = t,
      l = t.e.ln,
      T = qnum(t.t),
      g = guessOf(T),
      up = l.b.n > 0,
      [pl, pa] = [lnT(l), paT(a)],
      [hi, lo] = up ? [pl, pa] : [pa, pl],
      d = poSub(hi, lo),
      ds = poMx(d),
      oc = qabs(l.b);
    const f = (v: string | null, k: { P?: string; Q?: string }, text: string): Scene => cx.fig(text, pgqParts(cx, t, g, v, k));
    b.start([ctr(paMx(a), { tag: '①' }), ctr(eqMx(t.e), { tag: '②' })], { label: '図を見る', goal: this.start(t), desc: `$OC$ と $PQ$ は、どちらも $y$ 軸に平行。あとは、**長さが同じ**になればよい`, fig: this.fig0(t) });
    toY(b, t.e, '②', 'ab', 'd', cx);
    b.add(eq('OC', nMx(oc)), { label: 'OC の長さを求める', goal: '動かないほうの辺 OC の長さを求める', desc: `②の切片は $${nMx(l.b)}$ なので、$${nP('C', [Q0, l.b])}$`, fig: cx.fig('C は直線②の切片', cx.bd.bar('oc', [0, 0], [0, qnum(l.b)], nMx(oc), { pen: 'c', w: 4, hot: true })), fresh: true, why: why('なぜ、長さが同じならいいの？', '**1組の向かい合う辺が、平行で長さが等しい**四角形は、平行四辺形になる。', [{ play: [0.4, 0.7, 1].map((r) => cx.fig('PQ の長さが変わる', pgqParts(cx, t, T * r, null))), ms: 1200, note: '$PQ$ の長さが $OC$ と同じになったとき、平行四辺形になる' }], '辺 $CQ$ と $OP$ の長さを求めなくてもいいのは、このため。') });
    letT(b, { a, n: 'P', on: pa, t: Math.abs(T), fig: f(null, { P: ptT('P', 't', pa) }, '点 P の座標を t で表した') });
    b.add(ctr(ptT('Q', 't', pl)), { label: 'Q の座標を t で表す', goal: 'P と x 座標が同じ点 Q の座標を、t で表す', desc: `$Q$ の $x$ 座標も $t$。②の上の点なので、$y$ 座標は $${poMx(pl)}$`, fig: f(null, { Q: ptT('Q', 't', pl) }, '点 Q の座標を t で表した'), fresh: true });
    b.add(eq('PQ', `${subMx(hi, lo)}${subMx(hi, lo) === ds ? '' : `=#c{${ds}}`}`), { label: 'PQ の長さを t で表す', goal: '上の点と下の点の、y 座標の差を求める', desc: `上にある $${up ? 'Q' : 'P'}$ の $y$ 座標から、下にある $${up ? 'P' : 'Q'}$ の $y$ 座標をひく`, fig: f(ds, {}, 'PQ の長さを t で表した'), fresh: true, quiz: ask('$PQ$ の長さを表す式は、どれ？', `$${subMx(hi, lo)}$`, [[`$${subMx(lo, hi)}$`, `上にあるのは、$${up ? 'Q' : 'P'}$ のほうだよ`], [`$${poMx([a, l.a, l.b])}$`, 'たすのではなく、ちがいを求めよう'], [`$${poMx(pl)}$`, 'それは、$Q$ の $y$ 座標だよ']]) });
    b.add(ctr(`#c{${ds}}=${nMx(oc)}`), {
      label: '方程式をつくる',
      goal: '平行四辺形になる条件から、方程式をつくる',
      desc: '$PQ$ と $OC$ は平行。長さも等しければ、平行四辺形になる',
      ...morph(cx, '点が動いて、平行四辺形になる所で止まる', (x) => pgqParts(cx, t, x, ds, { even: true }), g, T),
      fresh: true,
      quiz: askW('平行四辺形になるのは、いつ？', '$PQ=OC$ になるとき', [['$PQ=OP$ になるとき', 'となり合う辺が等しくても、平行四辺形とはかぎらないよ'], ['$OP=OC$ になるとき', '向かい合う辺をくらべよう'], ['$PQ$ が $x$ 軸に垂直なとき', '$PQ$ は、いつでも $x$ 軸に垂直だよ。長さはどうかな']]),
    });
    cx.put('r', pgqParts(cx, t, T, ds, { even: true }));
    const xs = rootsOf(solveQuad(b, cx, ds, nMx(oc), { v: 't', goal: '方程式を解いて、t の値を求める' })),
      X = xs.find((x) => Math.abs(suN(x)) > 1e-9)!;
    pickT(b, cx, { xs, t: X, cond: 't≠0', ng: '$t=0$ のときは、$P$ が $O$ に、$Q$ が $C$ に重なって、四角形ができないよ', what: '四角形', fig: cx.fig('条件に合う場所') });
    const P = onP(a, t.t),
      Qp: Pt = [t.t, yAt(l, t.t)];
    cx.put('r', pgqParts(cx, t, T, nMx(oc), { even: true }).filter((e) => !e || !e.id.startsWith('pP')));
    yHand(b, cx, a, [{ n: 'P', x: t.t, pen: 'e' }], { goal: 't の値を入れて、P の座標を求める', label: 'P の座標を求める', why: false, quiz: false });
    return finish(b, cx, { answer: `$${nP('P', P)}$`, check: `$OP$ の傾きは $${nMx(P[1])}÷${P[0].n < 0 ? `(${nMx(P[0])})` : nMx(P[0])}=${nMx(qdiv(P[1], P[0]))}$ で、②の傾きと同じ。$${nP('Q', Qp)}$ で、$PQ=${nMx(oc)}$。向かい合う辺が平行になっている！`, doneGoal: '平行四辺形になる点 P が求められた！' });
  },
};
