/* 組み合わせた図形：正方形・おうぎ形・半円を、たす・ひく・移すで求める。
 *
 * 図は、どんな長さを打たれても同じ形（正方形の1辺が 150px）。長さは文字で書く。
 * ひく部分は灰色、残る所は緑。「移す」ときは、ピースが本当に動いて、らくな形になるのを見せる。 */
import { Q, qadd, qdiv, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { polar, rot, triSSS, type P2 } from '../../figure/geom.ts';
import { arc, dotp, poly, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { steps, why, type Builder } from '../../kit/build.ts';
import { eq, say } from '../../kit/line.ts';
import type { KitSolution, Quiz, Why } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { about, ask, askT, CM, CM2, dbl, decOf, Fm, half, LEN, no, qp, qpMx, qpNum, rLen, rOpt, sq, type Def, type Qp } from './base.ts';
import { pic, W } from './figs.ts';
import { whyArea, whyKeep, whyLen, whyPi } from './whys.ts';

export type M = 'area' | 'per';
export const MO = { name: '求めるもの', items: [{ v: 'area', t: '面積' }, { v: 'per', t: '周の長さ' }] };

/** 式を書く → 計算する、の2手で1まとまり */
export interface Two {
  L: string;
  /** 1行めの左がわが、2行めとちがう量のとき（残りの長さ → 面積 など） */
  L1?: string;
  ex: string;
  val: string;
  label: string;
  goal: string;
  desc: string;
  /** 式を書いた手・計算した手の説明 */
  d1: string;
  d2: string;
  /** 式を書いた手の名前（省くと「式をつくる」） */
  l1?: string;
  fig?: Scene;
  fig2?: Scene;
  why?: Why;
  quiz?: Quiz[];
}
export function two(b: Builder, o: Two): void {
  b.group({ label: o.label, goal: o.goal, desc: o.desc, quiz: o.quiz });
  b.step(eq(o.L1 ?? o.L, o.ex), { label: o.l1 ?? '式をつくる', desc: o.d1, fig: o.fig, why: o.why, fresh: true });
  b.step(eq(o.L, o.val), { label: '計算する', desc: o.d2, fig: o.fig2, fresh: !!o.L1 });
}
/** 弧の上の点（中心 c、半径 r、a0 から a1）。塗る形をつくるのに使う */
export const pts = (c: P2, r: number, a0: number, a1: number, n = 24): P2[] => Array.from({ length: n + 1 }, (_, i) => polar(c, r, a0 + ((a1 - a0) * i) / n));

/* ---- fig：長さが1つで決まる図形 ---- */

type Shape = 'leaf' | 'four' | 'corner' | 'segm' | 'diag' | 'wave' | 'reul' | 'qsemi';
interface FigD {
  s: Shape;
  a: Rat;
  m: M;
  f: Fm;
}
const SHAPES: { v: Shape; t: string }[] = [
  { v: 'leaf', t: '正方形の中の葉の形' },
  { v: 'corner', t: '正方形から4分の1の円をとる' },
  { v: 'four', t: '正方形の4すみから、おうぎ形をとる' },
  { v: 'segm', t: '4分の1の円から三角形をとる' },
  { v: 'diag', t: '正方形の対角線と半円' },
  { v: 'wave', t: '半円3つの波の形' },
  { v: 'reul', t: 'ルーローの三角形' },
  { v: 'qsemi', t: '4分の1の円から半円をとる' },
];
const LN: Record<Shape, string> = { leaf: '正方形の1辺', corner: '正方形の1辺', four: '正方形の1辺', segm: '半径', diag: '正方形の1辺', wave: '大きい半円の直径', reul: '正三角形の1辺', qsemi: 'おうぎ形の半径' };

const S = 150,
  X = (W - S) / 2,
  Y = 40;
const A: P2 = [X, Y + S],
  B: P2 = [X, Y],
  C: P2 = [X + S, Y],
  D: P2 = [X + S, Y + S],
  E: P2 = [X + S / 2, Y + S / 2];
const SQ = [A, B, C, D];
const H = 220;
const G = 0.32;
/** 辺の長さの文字（下の辺の下） */
const low = (t: string, x = W / 2, id = 'i0'): El => txt(id, [x, Y], t, { pen: 'a', dy: t.includes('[') ? 21 : 15, size: 15 });
const nm4 = (): El[] => [txt('An', A, 'A', { dx: -12, dy: -4 }), txt('Bn', B, 'B', { dx: -12, dy: 8 }), txt('Cn', C, 'C', { dx: 12, dy: 8 }), txt('Dn', D, 'D', { dx: 12, dy: -4 })];

/* 葉の形 */
const arcB = pts(B, S, 0, 90),
  arcD = pts(D, S, 180, 270);
const leafFig = (d: FigD, st: number): Scene => {
  const L = d.f.n(d.a) + CM;
  const two2 = st >= 1 && st !== 6;
  return pic(H, [
    poly('sq', SQ, { w: 1.8, pen: st >= 2 && st < 5 ? 'g' : 'k' }),
    /* 2: おうぎ形 ABC と三角形 ABC */
    st === 2 || st === 3 ? arc('sec', B, S, 0, 90, { pie: true, pen: 'd', fill: st === 3 ? 0.26 : 0.14, w: 2.6, hot: st === 3 }) : null,
    st === 2 || st === 4 ? poly('tri', [A, B, C], { pen: 'g', fill: 0.34, w: 2, hot: st === 4 }) : null,
    poly('h1', [...arcB], { pen: 'c', fill: st >= 2 && st < 5 ? 0.45 : G, line: st === 1 || st === 5, w: 2, hot: st === 1 || st === 5 }),
    poly('h2', [...arcD], { pen: 'c', fill: two2 && st < 5 ? (st === 1 ? G : 0.08) : G, line: false }),
    arc('a1', B, S, 0, 90, { pen: d.m === 'per' && st === 0 ? 'b' : 'k', w: 2.2 }),
    arc('a2', D, S, 180, 270, { pen: d.m === 'per' && st === 0 ? 'b' : 'k', w: 2.2, o: st >= 2 && st < 5 ? 0.35 : 1 }),
    st >= 1 && seg('ac', A, C, { pen: 'e', w: 2.4 }),
    ...nm4(),
    low(L),
  ], `1辺${d.f.t(d.a)}cmの正方形ABCDの中の、葉の形`);
};
/** まわりだけの図（葉） */
const leafPer = (d: FigD, k: 1 | 2, hot = true): Scene => pic(H, [
  poly('sq', SQ, { w: 1.6, pen: 'g' }),
  poly('h1', arcB, { pen: 'c', fill: 0.14, line: false }),
  poly('h2', arcD, { pen: 'c', fill: 0.14, line: false }),
  k === 1 && arc('sec', B, S, 0, 90, { pie: true, pen: 'd', fill: 0.14, w: 1.8 }),
  arc('a1', B, S, 0, 90, { pen: 'b', w: 4.2, hot }),
  arc('a2', D, S, 180, 270, { pen: 'b', w: k === 2 ? 4.2 : 2, hot: k === 2 && hot, o: k === 2 ? 1 : 0.5 }),
  ...nm4(),
  low(d.f.n(d.a) + CM),
], '葉の形のまわり。4分の1の円の弧が2本');

const quarterWhy = (): Why =>
  why('なぜ、4分の1の円だとわかるの？', '正方形の1つの角は $90°$。その頂点を中心にかいた弧は、中心角 $90°$ のおうぎ形になる。', [{ fig: pic(H, [poly('sq', SQ, { w: 1.8 }), arc('sec', B, S, 0, 90, { pie: true, pen: 'd', fill: 0.2, w: 2.6 }), { k: 'ang', id: 'g', c: B, a0: 0, a1: 90, right: true, pen: 'e', r: 14 }, ...nm4()], '正方形の頂点Bを中心にした、4分の1の円'), note: '$[90/360]=[1/4]$ だから、円の $[1/4]$' }], 'コンパスのはりを、どこに置いた弧なのかを見つけよう。');

/** 4分の1の円の面積・弧 */
const q4 = (a: Rat): Rat => qdiv(sq(a), Q(4));

function solveLeaf(d: FigD, b: Builder): KitSolution {
  const { a, f } = d,
    n = f.n(a);
  if (d.m === 'per') {
    const l = half(a);
    b.start([], { label: '問題の図', desc: '求めるのは、#c{葉の形}のまわりを**1周した長さ**。どんな線でできているか、指でなぞってみよう', goal: '葉の形の周の長さを求める', fig: leafFig(d, 0) });
    b.add(say('まわり = **弧 2本**'), { label: 'まわりをなぞる', goal: 'まわりが、どんな線でできているか調べる', desc: '葉のまわりをなぞると、同じ大きさの弧が2本。まっすぐな所はない', fig: leafPer(d, 2), quiz: askT('葉の形のまわりは、何でできている？', '弧2本', [['弧2本と、正方形の辺2本', '正方形の辺は、葉のまわりには入っていないよ'], ['弧1本', '葉には、上がわと下がわがあるよ'], ['円1つ分', '弧は、それぞれ円の何分のいくつかな？']]) });
    two(b, { L: '"弧1本"', ex: `2π×#a{${n}}×[1/4]`, val: `#b{${f.pi(l)}}`, label: '弧1本の長さを求める', goal: '4分の1の円の、弧の長さを求める', desc: `B を中心にした、半径 $${n}$ cm、中心角 $90°$ の弧。$${f.pi(l)}$ cm`, d1: '中心は B、半径は正方形の1辺。円の $[1/4]$', d2: `$2×${n}÷4=${f.n(l)}$ だから、$#b{${f.pi(l)}}$ cm`, fig: leafPer(d, 1), why: quarterWhy(), quiz: ask('弧1本の長さを求める式は？', `2π×${n}×[1/4]`, [[`2π×${f.n(half(a))}×[1/4]`, '弧の中心は B。半径は、正方形の1辺そのものだよ'], [`π×${f.sq(a)}×[1/4]`, 'それは面積の式だよ'], [`2π×${n}×[1/2]`, '正方形の角は 90°。円の何分のいくつかな？']]) });
    b.add(eq('"周の長さ"', `#b{${f.pi(l)}}×2=#b{${f.pi(a)}}`), { label: '2本分にする', goal: '弧2本の長さを合わせる', desc: `同じ弧が2本だから、2倍して $${f.pi(a)}$ cm`, fresh: true, fig: leafPer(d, 2), why: whyPi(a, f), quiz: ask('周の長さは、どれ？', f.pi(a), [[f.pi(l), 'それは弧1本分だよ'], [qpMx(qp(a, dbl(a)), f), '正方形の辺は、葉のまわりに入っていないよ'], [f.pi(dbl(a)), '4分の1の円の弧が、2本分だよ']]) });
    return b.done({ answer: `$${f.pi(a)}${CM}$`, check: `4分の1の円の弧が2本で、半円の弧と同じ長さ。直径 $${f.n(dbl(a))}$ cm の円周の半分は $${f.pi(a)}$ cm で、同じになる！`, doneGoal: '周の長さが求められた！' });
  }
  const qa = q4(a),
    t = half(sq(a)),
    h = f.pi(qa),
    T = f.n(t),
    one = qpMx(qp(qa, qneg(t)), f),
    ans: Qp = { p: dbl(qa), k: qneg(sq(a)) },
    s = qpMx(ans, f);
  b.start([], { label: '問題の図', desc: '正方形の中に、B と D を中心にした弧が2本。重なった所が、#c{葉の形}', goal: '葉の形の面積を求める', fig: leafFig(d, 0) });
  b.add(say('葉の形 = 同じ形が **2つ**'), { label: '葉を半分に分ける', goal: '知っている図形で表せるように、切り分ける', desc: '対角線 AC をひくと、葉は同じ形の2つに分かれる。まず、半分だけ求める', fig: leafFig(d, 1), why: why('なぜ、半分に分けるの？', '葉の形の面積には、公式がない。半分にすると、**おうぎ形から三角形をとった残り**になるので、公式が使える。', [{ play: [leafFig(d, 0), leafFig(d, 1), leafFig(d, 2)], note: '見たことのある形が出てくるまで、線をひいてみるのがこつ', ms: 1200 }]), quiz: askT('まず、どこに線をひく？', '対角線 AC', [['対角線 BD', 'BD で分けても、おうぎ形や三角形で表しにくいよ'], ['正方形のまん中を通る、たての線', '分けた形を、知っている図形で表せるかな？']]) });
  b.add(eq('"葉の半分"', '#d{"おうぎ形"}-#g{"三角形"}'), { label: 'ひき算で表す', goal: '葉の半分を、公式のある形で表す', desc: 'おうぎ形 BCA から、三角形 ABC をとりのぞくと、葉の半分が残る', fresh: true, fig: leafFig(d, 2), why: quarterWhy(), quiz: askT('葉の半分は、どうやって表せる？', 'おうぎ形 − 三角形', [['正方形 − おうぎ形', '残るのは、葉の外がわの部分だよ'], ['正方形 − 三角形', '残るのは、もう1つの三角形だよ'], ['おうぎ形 + 三角形', '三角形は、おうぎ形の中に入っているよ']]) });
  two(b, { L: '"おうぎ形"', ex: `π×#a{${f.sq(a)}}×[1/4]`, val: `#d{${h}}`, label: 'おうぎ形の面積を求める', goal: '4分の1の円の面積を求める', desc: `半径 $${n}$ cm、中心角 $90°$。$${h}$`, d1: '半径は正方形の1辺。円の $[1/4]$', d2: `$${f.n(sq(a))}÷4=${f.n(qa)}$ だから、$#d{${h}}$`, fig: leafFig(d, 3), why: whyArea(a, f), quiz: ask('おうぎ形の面積を求める式は？', `π×${f.sq(a)}×[1/4]`, [[`2π×${n}×[1/4]`, 'それは弧の長さだよ'], [`π×${f.sq(half(a))}×[1/4]`, '中心は B。半径は、正方形の1辺そのものだよ'], [`π×${f.sq(a)}×[1/2]`, '中心角は 90° だよ']]) });
  b.add(eq('"三角形"', `#a{${n}}×#a{${n}}÷2=#g{${T}}`), { label: '三角形の面積を求める', goal: '直角三角形 ABC の面積を求める', desc: `底辺も高さも、正方形の1辺。$${n}×${n}÷2=${T}$`, fresh: true, fig: leafFig(d, 4), quiz: ask('三角形 ABC の面積は？', T, [[f.n(sq(a)), 'それは正方形の面積。三角形は、その半分だよ'], [f.n(half(t)), '2でわるのは、1回だけだよ']]) });
  b.add(eq('"葉の半分"', `#d{${h}}-#g{${T}}`), { label: 'ひいて半分を求める', goal: 'おうぎ形から、三角形をひく', desc: `$${h}$ と $${T}$ は、これ以上まとめられない`, fresh: true, fig: leafFig(d, 5), why: whyKeep(h, T, one, qpNum(qp(qa, qneg(t)))) });
  b.group({ label: '2つ分にする', goal: '葉の形の全体にする', desc: '同じ形が2つだから、**2倍**する', quiz: ask('葉の形の面積は、どれ？', s, [[one, 'それは葉の半分だよ'], [qpMx(qp(dbl(qa), qneg(t)), f), '三角形のほうも、2倍しよう'], [qpMx(qp(qa, qneg(sq(a))), f), 'おうぎ形のほうも、2倍しよう']]) });
  b.step(eq('"葉の形"', `(#d{${h}}-#g{${T}})×2`), { label: '2倍する', desc: 'かっこをつけて、全体に2をかける', fresh: true, fig: leafFig(d, 6) });
  b.step(eq('"葉の形"', `#c{${s}}`), { label: '計算する', desc: `$${h}×2=${f.pi(dbl(qa))}$、$${T}×2=${f.n(sq(a))}$` });
  return b.done({ answer: `$(${s})${CM2}$`, check: `別の見方をしてみる。おうぎ形2つ（$${f.pi(dbl(qa))}$）をたすと、重なった葉の分だけ、正方形（$${f.n(sq(a))}$）より大きい。だから $${s}$。およそ $${about(qpNum(ans))}${CM2}$ で、正方形より小さい！`, doneGoal: '葉の形の面積が求められた！' });
}

/* 正方形から4分の1の円をとる */
const cornerPts = [D, A, ...pts(B, S, 90, 0)];
const cornerFig = (d: FigD, st: number): Scene => pic(H, [
  st === 1 ? poly('sq0', SQ, { pen: 'd', fill: 0.16, line: false, hot: true }) : null,
  poly('sq', SQ, { w: 2 }),
  arc('sec', B, S, 0, 90, { pie: true, pen: 'g', fill: st === 2 || st === 3 ? 0.36 : 0.1, w: 2, hot: st === 2 }),
  poly('R', cornerPts, { pen: 'c', fill: st === 3 ? 0.46 : G, line: false }),
  arc('a1', B, S, 0, 90, { pen: d.m === 'per' ? 'b' : 'k', w: st >= 10 && st !== 12 ? 4.2 : 2.4, hot: st === 11 }),
  st >= 10 && seg('e1', A, D, { pen: 'a', w: 4.2, hot: st === 12 }),
  st >= 10 && seg('e2', D, C, { pen: 'a', w: 4.2, hot: st === 12 }),
  ...nm4(),
  low(d.f.n(d.a) + CM),
], `1辺${d.f.t(d.a)}cmの正方形から、4分の1の円をとった形`);
function solveCorner(d: FigD, b: Builder): KitSolution {
  const { a, f } = d,
    n = f.n(a);
  if (d.m === 'per') {
    const l = half(a),
      v = qp(l, dbl(a)),
      s = qpMx(v, f);
    b.start([], { label: '問題の図', desc: '求めるのは、#c{色の部分}のまわりを**1周した長さ**。どんな線でできているか、指でなぞってみよう', goal: '色の部分の周の長さを求める', fig: cornerFig(d, 0) });
    b.add(eq('"周の長さ"', '#b{"弧"}+#a{"辺 AD"}+#a{"辺 DC"}'), { label: 'まわりをなぞる', goal: 'まわりが、どんな線でできているか調べる', desc: '色の部分を1周なぞると、弧が1本、正方形の辺が2本', fig: cornerFig(d, 10), why: why('なぜ、辺は2本だけなの？', '**まわり**は、色のついた所のふち。辺 AB と BC は、とりのぞいた形のふちで、色の部分にはふれていない。', [{ fig: cornerFig(d, 10), note: '指でなぞった線だけを、たす' }], '「正方形だから4本」と、図を見ないで決めないこと。'), quiz: askT('まわりは、何でできている？', '弧1本と、辺2本', [['弧1本と、辺4本', '色のついた所のふちだけを、なぞってみよう'], ['弧1本だけ', 'まっすぐな所も、まわりに入るよ'], ['辺2本だけ', '曲がった所も、まわりに入るよ']]) });
    two(b, { L: '"弧"', ex: `2π×#a{${n}}×[1/4]`, val: `#b{${f.pi(l)}}`, label: '弧の長さを求める', goal: '4分の1の円の、弧の長さを求める', desc: `半径 $${n}$ cm、中心角 $90°$ の弧。$${f.pi(l)}$ cm`, d1: 'B を中心にした、半径が正方形の1辺の弧。円の $[1/4]$', d2: `$2×${n}÷4=${f.n(l)}$ だから、$#b{${f.pi(l)}}$ cm`, fig: cornerFig(d, 11), why: quarterWhy(), quiz: ask('弧の長さを求める式は？', `2π×${n}×[1/4]`, [[`π×${f.sq(a)}×[1/4]`, 'それは面積の式だよ'], [`2π×${n}×[1/2]`, '中心角は 90° だよ'], [`2π×${n}`, 'それは円1周分だよ']]) });
    b.group({ label: '辺をたす', goal: '曲がった所と、まっすぐな所を合わせる', desc: `弧 $${f.pi(l)}$ と、辺2本 $${n}×2=${f.n(dbl(a))}$ をたす`, quiz: ask('周の長さは、どれ？', s, [[f.pi(l), 'まっすぐな辺も、まわりに入っているよ'], [qpMx(qp(l, a), f), '辺は、2本あるよ'], [f.pi(qadd(l, dbl(a))), 'π のつく数と、つかない数は、まとめられないよ']]) });
    b.step(eq('"周の長さ"', `#b{${f.pi(l)}}+#a{${n}×2}`), { label: 'たし算の式にする', desc: '弧1本と、辺2本をたす', fresh: true, fig: cornerFig(d, 12), why: whyKeep(f.pi(l), f.n(dbl(a)), s, qpNum(v)) });
    b.step(eq('"周の長さ"', `#b{${f.pi(l)}}+#a{${f.n(dbl(a))}}`), { label: '計算する', desc: `これ以上はまとめられない。$${s}$ cm`, fig: cornerFig(d, 10) });
    return b.done({ answer: `$(${s})${CM}$`, check: `およそ $${about(qpNum(v))}$ cm。正方形のまわり $${f.n(qmul(a, Q(4)))}$ cm より短い。弧は、辺 AB と BC を通るより近道だから、合っている！`, doneGoal: '周の長さが求められた！' });
  }
  const v: Qp = { p: qneg(q4(a)), k: sq(a) },
    s = qpMx(v, f, true),
    c = f.pi(q4(a)),
    all = f.n(sq(a));
  b.start([], { label: '問題の図', desc: '#c{色の部分}は、正方形から、4分の1の円をとった残り', goal: '色の部分の面積を求める', fig: cornerFig(d, 0) });
  b.add(eq('#c{"色の部分"}', '#d{"正方形"}-#g{"おうぎ形"}'), { label: 'ひき算で表す', goal: '公式のある図形だけで表す', desc: '全体の正方形から、いらない部分をひく', fig: cornerFig(d, 3), why: why('なぜ、ひき算を使うの？', '色の部分には、面積の公式がない。**全体**と**いらない部分**なら、どちらも公式で求められる。', [{ play: [cornerFig(d, 1), cornerFig(d, 2), cornerFig(d, 0)], note: '正方形 → おうぎ形をとる → 残り', ms: 900 }]), quiz: askT('色の部分は、どうやって表せる？', '正方形 − おうぎ形', [['おうぎ形 − 三角形', '図に、三角形はあるかな？'], ['正方形 + おうぎ形', 'おうぎ形は、正方形の中に入っているよ'], ['正方形 ÷ 4', '4つに等しく分けた形ではないよ']]) });
  b.add(eq('"正方形"', `#a{${n}}×#a{${n}}=#d{${all}}`), { label: '正方形の面積を求める', goal: '全体の面積を求める', desc: `1辺 $${n}$ cm の正方形`, fresh: true, fig: cornerFig(d, 1), quiz: ask('正方形の面積は？', all, [[f.n(qmul(a, Q(4))), 'それは、まわりの長さだよ'], [f.n(dbl(a)), '1辺 × 1辺 だよ'], [f.pi(sq(a)), '正方形は、まっすぐな辺だけの形。π は出てこないよ']]) });
  two(b, { L: '"おうぎ形"', ex: `π×#a{${f.sq(a)}}×[1/4]`, val: `#g{${c}}`, label: 'おうぎ形の面積を求める', goal: 'いらない部分の面積を求める', desc: `半径 $${n}$ cm、中心角 $90°$。$${c}$`, d1: '半径は正方形の1辺。円の $[1/4]$', d2: `$${all}÷4=${f.n(q4(a))}$ だから、$${c}$`, fig: cornerFig(d, 2), why: quarterWhy(), quiz: ask('おうぎ形の面積を求める式は？', `π×${f.sq(a)}×[1/4]`, [[`2π×${n}×[1/4]`, 'それは弧の長さだよ'], [`π×${f.sq(a)}`, 'それは円1つ分だよ'], [`π×${f.sq(half(a))}×[1/4]`, '中心は B。半径は、正方形の1辺そのものだよ']]) });
  b.add(eq('"色の部分"', `#d{${all}}-#g{${c}}`), { label: 'ひいて求める', goal: '全体から、いらない部分をひく', desc: `$${all}$ と $${c}$ は、これ以上まとめられない。このまま答えになる`, fresh: true, fig: cornerFig(d, 3), why: whyKeep(c, all, s, qpNum(v)), quiz: ask('色の部分の面積は、どれ？', s, [[qpMx(qp(q4(a), qneg(sq(a))), f), 'ひく順番が反対。大きい正方形から、おうぎ形をひくよ'], [f.pi(qsub(sq(a), q4(a))), 'π のつく数と、つかない数は、まとめられないよ'], [qpMx(qp(q4(a), sq(a)), f), 'おうぎ形は、とりのぞく部分だよ']]) });
  return b.done({ answer: `$(${s})${CM2}$`, check: `およそ $${about(qpNum(v))}${CM2}$。正方形 $${all}${CM2}$ の、4分の1より少し小さいくらい。図の見た目と合っている！`, doneGoal: '色の部分の面積が求められた！' });
}

/* 正方形の4すみから、おうぎ形をとる */
const fourPts = [...pts(B, S / 2, 0, 90, 12), ...pts(A, S / 2, 270, 360, 12), ...pts(D, S / 2, 180, 270, 12), ...pts(C, S / 2, 90, 180, 12)];
/** u = 0 で4すみ、1 でまん中に集まって円になる */
const fourFig = (d: FigD, u: number, st = 0): Scene => {
  const q = S / 2;
  /* すみのおうぎ形は、向きを変えずに、まん中へすべらせると、円の4分の1になる */
  const to = (c: P2, k: number): P2 => [c[0] + (E[0] - c[0]) * k, c[1] + (E[1] - c[1]) * k];
  const cs: [string, P2, number][] = [['a', A, 270], ['b', B, 0], ['c', C, 90], ['d', D, 180]];
  return pic(H, [
    poly('sq', SQ, { w: 2, pen: st === 1 ? 'd' : 'k', fill: st === 1 ? 0.16 : 0, hot: st === 1 }),
    u < 0.01 && poly('R', fourPts, { pen: 'c', fill: st === 3 ? 0.46 : G, line: false }),
    u > 0.99 && st !== 1 && d.m === 'area' && poly('R2', SQ, { pen: 'c', fill: 0.2, line: false }),
    ...cs.map(([k, c, a0]) => arc(`s${k}`, to(c, u), q, a0, a0 + 90, { pie: true, pen: 'g', fill: d.m === 'area' ? 0.34 : 0.1, w: 1.4 })),
    ...cs.map(([k, c, a0]) => arc(`r${k}`, to(c, u), q, a0, a0 + 90, { pen: 'b', w: d.m === 'per' ? 4 : 2.2, hot: d.m === 'per' && st === 2 })),
    u > 0.99 && st === 2 && [seg('rad', E, [E[0] + q, E[1]], { pen: 'a', w: 3 }), txt('radt', [E[0] + q / 2, E[1]], d.f.n(half(d.a)) + CM, { pen: 'a', dy: 14, size: 14, box: true })],
    low(d.f.n(d.a) + CM),
  ], `1辺${d.f.t(d.a)}cmの正方形と、4つの4分の1の円${u > 0.99 ? '。まん中に集めると、円が1つできる' : ''}`);
};
const fourWhy = (d: FigD): Why =>
  why('なぜ、ちょうど円1つになるの？', '4つのおうぎ形は、どれも中心角が $90°$ で、半径も同じ。$90°×4=360°$ だから、**円1つ分**。', [{ play: [fourFig(d, 0), fourFig(d, 1)], note: '向きを変えずに、まん中へ動かすだけで、円になる', ms: 1600 }]);
function solveFour(d: FigD, b: Builder): KitSolution {
  const { a, f } = d,
    r = half(a),
    n = f.n(a),
    R = f.n(r);
  const area = d.m === 'area';
  b.start([], { label: '問題の図', desc: area ? '正方形の4つのすみから、同じ大きさのおうぎ形を1つずつとった。残りが#c{色の部分}' : '求めるのは、#c{色の部分}のまわりの長さ。4すみの弧を、合わせる方法を考えよう', goal: `色の部分の${area ? '面積' : '周の長さ'}を求める`, fig: fourFig(d, 0) });
  b.add(area ? eq('"おうぎ形4つ"', '"円1つ"') : eq('"弧4本"', '"円周1つ分"'), { label: '4つを集める', goal: 'ばらばらの形を、1つにまとめる', desc: `4すみの${area ? 'おうぎ形' : '弧'}を、まん中に集めると、ちょうど**円1つ分**になる`, fig: fourFig(d, 1), tween: (t) => fourFig(d, t), ms: 1900, why: fourWhy(d), quiz: askT(`4つの${area ? 'おうぎ形' : '弧'}を集めると、何になる？`, area ? '円1つ' : '円周1つ分', [['半円1つ', '90° が4つで、何度になるかな？'], ['円2つ', '90° が4つで、何度になるかな？'], ['円4つ', 'おうぎ形1つは、円の何分のいくつかな？']]) });
  b.add(eq('"半径"', `#a{${n}}÷2=#a{${R}}`), { label: '円の半径を求める', goal: '集めてできた円の、半径を求める', desc: `おうぎ形の半径は、正方形の1辺の半分。$${n}÷2=${R}$`, fresh: true, fig: fourFig(d, 1, 2), quiz: ask('円の半径は、何 cm？', R, [[n, 'おうぎ形2つの半径が、1辺にならんでいるよ'], [f.n(half(r)), '1辺は、半径のいくつ分かな？']]) });
  if (!area) {
    two(b, { L: '"周の長さ"', ex: `2π×#a{${R}}`, val: `#b{${f.pi(a)}}`, label: '円周を求める', goal: '円1つ分の、まわりの長さを求める', desc: `半径 $${R}$ cm の円周。$${f.pi(a)}$ cm`, d1: '円周の公式 $2πr$ に、半径を入れる', d2: `$2×${R}=${n}$ だから、$${f.pi(a)}$ cm`, why: whyLen(r, f), quiz: ask('周の長さを求める式は？', `2π×${R}`, [[`π×${f.sq(r)}`, 'それは面積の式だよ'], [`2π×${n}`, '半径は、1辺の半分だよ'], [`2π×${R}+${f.n(qmul(a, Q(4)))}`, '正方形の辺は、色の部分のまわりに入っていないよ']]) });
    return b.done({ answer: `$${f.pi(a)}${CM}$`, check: `弧1本は、$2π×${R}×[1/4]=${f.pi(qdiv(a, Q(4)))}$。4本で $${f.pi(a)}$ cm。同じになる！`, doneGoal: '周の長さが求められた！' });
  }
  const v: Qp = { p: qneg(sq(r)), k: sq(a) },
    s = qpMx(v, f, true),
    all = f.n(sq(a)),
    c = f.pi(sq(r));
  b.add(eq('"正方形"', `#a{${n}}×#a{${n}}=#d{${all}}`), { label: '正方形の面積を求める', goal: '全体の面積を求める', desc: `1辺 $${n}$ cm の正方形`, fresh: true, fig: fourFig(d, 1, 1) });
  two(b, { L: '"円"', ex: `π×#a{${f.sq(r)}}`, val: `#g{${c}}`, label: '円の面積を求める', goal: 'とりのぞいた部分の面積を求める', desc: `半径 $${R}$ cm の円。$${c}$`, d1: '円の面積の公式 $πr^2$ に、半径を入れる', d2: `$${R}×${R}=${f.n(sq(r))}$ だから、$${c}$`, fig: fourFig(d, 1, 2), why: whyArea(r, f), quiz: ask('円の面積を求める式は？', `π×${f.sq(r)}`, [[`π×${f.sq(a)}`, '半径は、1辺の半分だよ'], [`2π×${R}`, 'それは円周の長さだよ'], [`π×${f.sq(r)}×4`, '4つ合わせて、円1つ分だよ']]) });
  b.add(eq('"色の部分"', `#d{${all}}-#g{${c}}`), { label: 'ひいて求める', goal: '正方形から、円1つ分をひく', desc: `$${all}$ と $${c}$ は、これ以上まとめられない`, fresh: true, fig: fourFig(d, 0, 3), tween: (t) => fourFig(d, 1 - t, t > 0.99 ? 3 : 0), ms: 1500, why: whyKeep(c, all, s, qpNum(v)), quiz: ask('色の部分の面積は、どれ？', s, [[qpMx(qp(sq(r), qneg(sq(a))), f), 'ひく順番が反対。大きい正方形から、円をひくよ'], [f.pi(qsub(sq(a), sq(r))), 'π のつく数と、つかない数は、まとめられないよ'], [c, 'それは、とりのぞいた部分の面積だよ']]) });
  return b.done({ answer: `$(${s})${CM2}$`, check: `およそ $${about(qpNum(v))}${CM2}$。正方形 $${all}${CM2}$ の、5分の1より少し大きいくらい。図の見た目と合っている！`, doneGoal: '色の部分の面積が求められた！' });
}

/* 4分の1の円から、三角形をとる */
const segFig = (d: FigD, st: number): Scene => pic(H, [
  arc('sec', B, S, 0, 90, { pie: true, pen: st === 1 || st === 3 ? 'd' : 'k', fill: st === 1 || st === 3 ? 0.16 : 0, w: 2.2, hot: st === 1 }),
  poly('tri', [A, B, C], { pen: 'g', fill: st >= 2 ? 0.36 : 0.08, w: 2, hot: st === 2 }),
  poly('R', arcB, { pen: 'c', fill: st === 1 ? 0.1 : st === 3 ? 0.46 : G, line: false }),
  { k: 'ang', id: 'q', c: B, a0: 0, a1: 90, right: true, pen: 'e', r: 13 },
  txt('An', A, 'A', { dx: -12, dy: -4 }),
  txt('On', B, 'O', { dx: -12, dy: 8 }),
  txt('Bn', C, 'B', { dx: 13, dy: 6 }),
  low(d.f.n(d.a) + CM, X + S / 2),
], `半径${d.f.t(d.a)}cm、中心角90°のおうぎ形から、直角三角形をとった形`);
function solveSegm(d: FigD, b: Builder): KitSolution {
  const { a, f } = d,
    n = f.n(a),
    c = f.pi(q4(a)),
    t = half(sq(a)),
    T = f.n(t),
    v: Qp = { p: q4(a), k: qneg(t) },
    s = qpMx(v, f);
  b.start([], { label: '問題の図', desc: '中心角 $90°$ のおうぎ形から、三角形 OAB をとった残りが、#c{色の部分}', goal: '色の部分の面積を求める', fig: segFig(d, 0) });
  b.add(eq('#c{"色の部分"}', '#d{"おうぎ形"}-#g{"三角形"}'), { label: 'ひき算で表す', goal: '公式のある図形だけで表す', desc: 'おうぎ形 OAB から、三角形 OAB をひく', fig: segFig(d, 3), why: why('なぜ、ひき算を使うの？', '弧と弦でかこまれた形には、面積の公式がない。**おうぎ形**と**三角形**なら、どちらも公式で求められる。', [{ play: [segFig(d, 1), segFig(d, 2), segFig(d, 0)], note: 'おうぎ形 → 三角形をとる → 残り', ms: 900 }]), quiz: askT('色の部分は、どうやって表せる？', 'おうぎ形 − 三角形', [['円 − 三角形', '円全体ではなく、4分の1だよ'], ['おうぎ形 + 三角形', '三角形は、おうぎ形の中に入っているよ'], ['おうぎ形 ÷ 2', '半分とは、かぎらないよ']]) });
  two(b, { L: '"おうぎ形"', ex: `π×#a{${f.sq(a)}}×[1/4]`, val: `#d{${c}}`, label: 'おうぎ形の面積を求める', goal: '全体の、おうぎ形の面積を求める', desc: `半径 $${n}$ cm、中心角 $90°$。$${c}$`, d1: '$[90/360]=[1/4]$ だから、円の $[1/4]$', d2: `$${f.n(sq(a))}÷4=${f.n(q4(a))}$ だから、$${c}$`, fig: segFig(d, 1), why: whyArea(a, f), quiz: ask('おうぎ形の面積を求める式は？', `π×${f.sq(a)}×[1/4]`, [[`2π×${n}×[1/4]`, 'それは弧の長さだよ'], [`π×${f.sq(a)}×[1/2]`, '中心角は 90° だよ'], [`π×${f.sq(a)}`, 'それは円1つ分だよ']]) });
  b.add(eq('"三角形"', `#a{${n}}×#a{${n}}÷2=#g{${T}}`), { label: '三角形の面積を求める', goal: '直角三角形の面積を求める', desc: `OA と OB は、どちらも半径。底辺も高さも $${n}$ cm`, fresh: true, fig: segFig(d, 2), why: why('なぜ、底辺も高さも半径なの？', 'O の角が $90°$ だから、OB を底辺とみると、OA がそのまま**高さ**になる。', [{ fig: segFig(d, 2), note: 'OA も OB も、おうぎ形の半径' }]), quiz: ask('三角形 OAB の面積は？', T, [[f.n(sq(a)), '三角形は「底辺 × 高さ ÷ 2」だよ'], [f.n(half(t)), '2でわるのは、1回だけだよ']]) });
  b.add(eq('"色の部分"', `#d{${c}}-#g{${T}}`), { label: 'ひいて求める', goal: 'おうぎ形から、三角形をひく', desc: `$${c}$ と $${T}$ は、これ以上まとめられない`, fresh: true, fig: segFig(d, 3), why: whyKeep(c, T, s, qpNum(v)), quiz: ask('色の部分の面積は、どれ？', s, [[f.pi(qsub(q4(a), t).n > 0 ? qsub(q4(a), t) : qadd(q4(a), t)), 'π のつく数と、つかない数は、まとめられないよ'], [qpMx(qp(q4(a), qneg(sq(a))), f), '三角形の面積を、もう一度見てみよう'], [qpMx(qp(q4(a), t), f), '三角形は、とりのぞく部分だよ']]) });
  return b.done({ answer: `$(${s})${CM2}$`, check: `おうぎ形はおよそ $${about(qpNum(qp(q4(a))))}$、三角形は $${T}$。残りはおよそ $${about(qpNum(v))}${CM2}$ で、三角形より小さい。図の見た目と合っている！`, doneGoal: '色の部分の面積が求められた！' });
}

/* 正方形の対角線と半円：ピースを移すと三角形になる */
const Mq: P2 = [X + S / 2, Y];
/** u = 0：もとの場所（E と C のあいだ）、1：移した場所（B と E のあいだ） */
const diagFig = (d: FigD, u: number, st = 0): Scene => {
  const q = S / 2;
  return pic(H, [
    st === 2 && poly('T', [A, B, E], { pen: 'c', fill: 0.2, w: 3, hot: true }),
    poly('L', [A, B, ...pts(Mq, q, 180, 90, 20)], { pen: 'c', fill: G, line: false }),
    u > 0.01 && poly('hole', pts(Mq, q, 0, 90, 20), { pen: 'g', fill: 0.06, w: 1.4, dash: true }),
    poly('P', pts(Mq, q, 90 * u, 90 + 90 * u, 20), { pen: st >= 1 ? 'b' : 'c', fill: st === 1 ? 0.45 : G, line: st >= 1 && st < 2, w: 2.4, hot: st === 1 }),
    poly('sq', SQ, { w: 2 }),
    arc('hc', Mq, q, 0, 180, { w: 2 }),
    seg('ac', A, C, { w: 2 }),
    st >= 1 && seg('be', B, E, { pen: 'e', w: 2.2, dash: st < 2 }),
    st >= 1 && dotp('E', E, { r: 4, pen: 'e' }),
    st >= 1 && txt('En', E, 'E', { dx: 6, dy: -15, pen: 'e' }),
    ...nm4(),
    low(d.f.n(d.a) + CM),
  ], `1辺${d.f.t(d.a)}cmの正方形ABCDに、対角線ACと、BCを直径とする半円をかいた図`);
};
function solveDiag(d: FigD, b: Builder): KitSolution {
  const { a, f } = d,
    n = f.n(a),
    all = sq(a),
    v = qdiv(all, Q(4));
  b.start([], { label: '問題の図', desc: '正方形に、対角線 AC と、BC を直径とする半円がかいてある。#c{色の部分}は、2か所に分かれている', goal: '色の部分の面積を求める', fig: diagFig(d, 0) });
  b.add(say('E は、正方形の**まん中**の点'), { label: '点Eに注目する', goal: '同じ形をさがす手がかりを見つける', desc: '対角線と半円が交わる点を E とする。E は正方形のまん中で、B と結ぶともう1本の対角線の半分', fig: diagFig(d, 0, 1), why: why('なぜ、E は正方形のまん中なの？', '半円のいちばん高い所は、BC のまん中の真上で、高さは**半径（1辺の半分）**。そこは正方形のまん中で、対角線も通る。', [{ fig: diagFig(d, 0, 1), note: 'BE も CE も、対角線の半分。同じ長さになる' }]), quiz: askT('BE と CE の長さは？', '等しい', [['BE のほうが長い', 'E は、正方形のまん中の点だよ'], ['CE のほうが長い', 'E は、正方形のまん中の点だよ']]) });
  b.add(say('#b{ピース}を、CE の上から **BE の上へ**移す'), { label: 'ピースを移す', goal: '2か所の色を、1つにまとめる', desc: '弦 CE と弧でかこまれた #b{ピース} は、BE の所のすきまと同じ形。ぴったりはまる', fig: diagFig(d, 1, 1), tween: (t) => diagFig(d, t, 1), ms: 2000, why: why('なぜ、ぴったりはまるの？', 'BE と CE は長さが等しく、どちらも**同じ半円の弦**。同じ円の、等しい弦が切り取る形は、同じ大きさになる。', [{ play: [diagFig(d, 0, 1), diagFig(d, 1, 1)], note: '半円の中心のまわりに、90° まわした形', ms: 1500 }], '移しても、面積は変わらない。'), quiz: askT('#b{ピース}を移すと、ぴったりはまるのは？', '弦 BE と弧のあいだ', [['辺 AB の左がわ', '正方形の外に出てしまうよ'], ['辺 AD の下', '同じ曲がり方の弧がある所をさがそう']]) });
  b.add(eq('#c{"色の部分"}', '"三角形 "ABE'), { label: '三角形になった', goal: 'まとまった形を、言葉で表す', desc: '色の部分が、**三角形 ABE** 1つになった。π を使わなくてよい', fresh: true, fig: diagFig(d, 1, 2), quiz: askT('まとめると、どんな形になった？', '三角形 ABE', [['4分の1の円', 'まわりに、曲がった線はのこっているかな？'], ['三角形 ABC', 'A、B と、正方形のまん中 E を結んだ形だよ']]) });
  two(b, { L: '"面積"', ex: `#a{${n}}×#a{${n}}×[1/4]`, val: `#c{${f.n(v)}}`, label: '面積を求める', goal: '正方形の何分のいくつかで求める', desc: `三角形 ABE は、正方形を対角線で4つに分けた1つ分`, d1: '2本の対角線で、正方形は同じ三角形4つに分かれる。その1つ分', d2: `$${f.n(all)}÷4=${f.n(v)}$`, fig: diagFig(d, 1, 2), why: why('なぜ、4分の1なの？', '正方形に対角線を2本ひくと、同じ大きさの三角形が **4つ** できる。', [{ fig: pic(H, [poly('sq', SQ, { w: 2 }), poly('T', [A, B, E], { pen: 'c', fill: G, w: 2 }), seg('ac', A, C, { w: 1.8 }), seg('bd', B, D, { w: 1.8 }), ...nm4()], '正方形を2本の対角線で4つに分けた図'), note: '重ねると、ぴったり同じ形' }]), quiz: ask('面積は、どれ？', f.n(v), [[f.n(half(all)), 'それは三角形 ABC の面積。その半分だよ'], [f.pi(v), '曲がった線がなくなったので、π は出てこないよ'], [f.n(all), 'それは正方形全体の面積だよ']]) });
  return b.done({ answer: `$${f.n(v)}${CM2}$`, check: `底辺 AB が $${n}$ cm、高さが $${f.n(half(a))}$ cm の三角形とみても、$${n}×${f.n(half(a))}÷2=${f.n(v)}$。同じ答え！`, doneGoal: '色の部分の面積が求められた！' });
}

/* 半円3つの波の形 */
const wC: P2 = [W / 2, 88],
  wR = 116;
const waveFig = (d: FigD, u: number, st = 0): Scene => {
  const q = wR / 2,
    cl: P2 = [wC[0] - q, wC[1]],
    cr: P2 = [wC[0] + q, wC[1]];
  const big = [...pts(wC, wR, 0, 180, 40), ...pts(cl, q, 180, 0, 24)];
  const mv = pts(cr, q, 180, 360, 24).map((p) => rot(p, 180 * u, wC));
  const per = d.m === 'per';
  return pic(214, [
    poly('B', [...big], { pen: 'c', fill: G, line: false }),
    poly('P', mv, { pen: st === 1 ? 'b' : 'c', fill: st === 1 ? 0.45 : G, line: st === 1, w: 2.2, hot: st === 1 }),
    arc('a1', wC, wR, 0, 180, { pen: per ? 'b' : 'k', w: per ? 3.6 : 2.2, hot: st === 11 }),
    st !== 2 && arc('a2', cl, q, 0, 180, { pen: per ? 'd' : 'k', w: per ? 3.6 : 2.2, hot: st === 12 }),
    st !== 2 && arc('a3', cr, q, 180, 360, { pen: per ? 'd' : 'k', w: per ? 3.6 : 2.2, hot: st === 12, o: u > 0.01 ? 0.25 : 1 }),
    seg('ab', [wC[0] - wR, wC[1]], [wC[0] + wR, wC[1]], { pen: st === 2 ? 'k' : 'g', w: st === 2 ? 2.2 : 1.4, dash: st !== 2 }),
    dotp('A', [wC[0] - wR, wC[1]]),
    dotp('Bp', [wC[0] + wR, wC[1]]),
    dotp('C', wC),
    txt('An', [wC[0] - wR, wC[1]], 'A', { dx: -13 }),
    txt('Bn', [wC[0] + wR, wC[1]], 'B', { dx: 13 }),
    txt('Cn', wC, 'C', { dx: -9, dy: 14 }),
    txt('i0', [wC[0] - 56, 22], `AB=${d.f.n(d.a)}${CM}`, { pen: 'a', size: 15 }),
    st === 2 && seg('rad', wC, polar(wC, wR, 60), { pen: 'a', w: 2.6 }),
    st === 2 && txt('radt', polar(wC, wR * 0.55, 60), d.f.n(half(d.a)) + CM, { pen: 'a', anchor: 'l', dx: 9, size: 14 }),
  ], `直径AB ${d.f.t(d.a)}cmの半円と、ACとCBを直径とする小さい半円2つ`);
};
function solveWave(d: FigD, b: Builder): KitSolution {
  const { a, f } = d,
    n = f.n(a),
    r = half(a),
    R = f.n(r),
    q = half(r),
    Qr = f.n(q);
  if (d.m === 'per') {
    const l1 = half(a),
      l2 = half(r);
    b.start([], { label: '問題の図', desc: '求めるのは、#c{色の部分}のまわりを**1周した長さ**。どんな線でできているか、指でなぞってみよう', goal: '色の部分の周の長さを求める', fig: waveFig(d, 0) });
    b.add(eq('"周の長さ"', '#b{"大きい弧"}+#d{"小さい弧"}×2'), { label: 'まわりをなぞる', goal: 'まわりが、どんな線でできているか調べる', desc: 'まわりを1周なぞると、半円の弧が3本。まっすぐな所はない', fig: waveFig(d, 0), why: why('なぜ、AB は入らないの？', '線分 AB は、図形の**中**を通っている。まわりをなぞる指は、AB の上を通らない。', [{ fig: waveFig(d, 0), note: '#b{大きい弧}と #d{小さい弧2本}で、ちょうど1周' }]), quiz: askT('まわりは、何でできている？', '半円の弧が3本', [['半円の弧が3本と、線分 AB', 'AB は、図形の中を通っているよ'], ['大きい半円の弧1本と、線分 AB', '下にふくらんだ所や、へこんだ所も、まわりだよ']]) });
    two(b, { L: '"大きい弧"', ex: `2π×#a{${R}}×[1/2]`, val: `#b{${f.pi(l1)}}`, label: '大きい弧を求める', goal: '直径 AB の半円の、弧の長さを求める', desc: `直径 $${n}$ cm だから、半径 $${R}$ cm。その円周の半分で $${f.pi(l1)}$ cm`, d1: `半径は $${n}÷2=${R}$。半円だから $[1/2]$`, d2: `$2×${R}÷2=${f.n(l1)}$`, fig: waveFig(d, 0, 11), why: whyLen(r, f), quiz: ask('大きい弧の長さを求める式は？', `2π×${R}×[1/2]`, [[`2π×${n}×[1/2]`, 'AB は直径。半径は、その半分だよ'], [`2π×${R}`, 'それは円1周分。半円だよ'], [`π×${f.sq(r)}×[1/2]`, 'それは面積の式だよ']]) });
    two(b, { L: '"小さい弧"', ex: `2π×#a{${Qr}}×[1/2]`, val: `#d{${f.pi(l2)}}`, label: '小さい弧を求める', goal: '直径 AC の半円の、弧の長さを求める', desc: `直径 AC は $${R}$ cm、半径は $${Qr}$ cm。弧は $${f.pi(l2)}$ cm`, d1: `AC は AB の半分の $${R}$ cm。半径は、そのまた半分`, d2: `$2×${Qr}÷2=${f.n(l2)}$`, fig: waveFig(d, 0, 12), quiz: ask('小さい弧1本の長さは？', f.pi(l2), [[f.pi(l1), '小さい円の半径を、もう一度見てみよう'], [f.pi(half(l2)), '半円だから、2でわるのは1回だよ']]) });
    b.add(eq('"周の長さ"', `#b{${f.pi(l1)}}+#d{${f.pi(l2)}}×2=${f.pi(a)}`), { label: '3本をたす', goal: '大きい弧と、小さい弧2本を合わせる', desc: `どれも π がついているので、まとめられる。$${f.pi(a)}$ cm`, fresh: true, fig: waveFig(d, 0), why: why('なぜ、今度はまとめられるの？', 'どの項にも **π がついている**から。$3x+2x=5x$ と同じように、π の前の数をたせる。', [{ lines: [eq(`${f.pi(l1)}+${f.pi(l1)}`, `(${f.n(l1)}+${f.n(l1)})π`), eq('', f.pi(a))], note: `小さい弧2本で $${f.pi(l1)}$` }]), quiz: ask('周の長さは、どれ？', f.pi(a), [[f.pi(qadd(l1, l2)), '小さい弧は、2本あるよ'], [f.pi(l1), '小さい弧も、まわりに入るよ'], [qpMx(qp(a, a), f), 'AB は、まわりに入っていないよ']]) });
    return b.done({ answer: `$${f.pi(a)}${CM}$`, check: `直径 $${n}$ cm の円の円周と同じ長さ。小さい弧2本を合わせると、大きい弧1本と同じになるから！`, doneGoal: '周の長さが求められた！' });
  }
  const v = half(sq(r));
  b.start([], { label: '問題の図', desc: 'C は AB のまん中。左の小さい半円はへこんでいて、右の小さい半円は下にふくらんでいる', goal: '色の部分の面積を求める', fig: waveFig(d, 0) });
  b.add(say('ふくらみと、へこみは**同じ大きさ**'), { label: '同じ形をさがす', goal: 'ふくらみと、へこみをくらべる', desc: `AC も CB も、AB の半分。だから、2つの小さい半円は同じ大きさ`, fig: waveFig(d, 0, 1), quiz: askT('下にふくらんだ半円と、同じ大きさなのは？', '左のへこんだ半円', [['大きい半円', '大きい半円の直径は AB。小さい半円の直径は、その半分だよ'], ['同じ大きさの形はない', 'AC と CB の長さを、くらべてみよう']]) });
  b.add(say('#b{ふくらみ}を、へこみに**移す**'), { label: 'ピースを移す', goal: 'らくに求められる形に変える', desc: '#b{下の半円}を C のまわりに半回転させると、へこみにぴったりはまる', fig: waveFig(d, 1, 1), tween: (t) => waveFig(d, t, 1), ms: 2100, why: why('移しても、面積は変わらないの？', '形を切ってならべかえても、**広さは同じ**。へこんだ分と、ふくらんだ分が、ちょうど打ち消し合う。', [{ play: [waveFig(d, 0, 1), waveFig(d, 0.5, 1), waveFig(d, 1, 1)], note: 'C を中心に 180° まわしている', ms: 900 }]) });
  b.add(eq('#c{"色の部分"}', '"半径 "#a{'.concat(R, '}', "'cm'", '" の半円"')), { label: '大きい半円になった', goal: '求める形を、言葉で表す', desc: `色の部分は、直径 $${n}$ cm の半円1つと同じ広さ。半径は $${n}÷2=${R}$ cm`, fresh: true, fig: waveFig(d, 1, 2), quiz: askT('移したあとの形は？', '大きい半円1つ', [['円1つ', '下がわには、何ものこっていないよ'], ['小さい半円3つ', '大きい半円の中は、すきまなくうまったよ']]) });
  two(b, { L: '"面積"', ex: `π×#a{${f.sq(r)}}×[1/2]`, val: `#c{${f.pi(v)}}`, label: '半円の面積を求める', goal: '円の面積の半分を求める', desc: `半径 $${R}$ cm の円の半分。$${f.pi(v)}$`, d1: '円の面積 $πr^2$ の $[1/2]$', d2: `$${f.n(sq(r))}÷2=${f.n(v)}$`, why: whyArea(r, f), quiz: ask('面積を求める式は？', `π×${f.sq(r)}×[1/2]`, [[`π×${f.sq(a)}×[1/2]`, 'AB は直径。半径は、その半分だよ'], [`π×${f.sq(r)}`, 'それは円1つ分。半円だよ'], [`2π×${R}×[1/2]`, 'それは弧の長さだよ']]) });
  return b.done({ answer: `$${f.pi(v)}${CM2}$`, check: `移さないで計算しても、大きい半円 − 小さい半円 + 小さい半円 = 大きい半円。$${f.pi(v)}$ になる！`, doneGoal: '色の部分の面積が求められた！' });
}

/* ルーローの三角形 */
const reulP = ((): [P2, P2, P2] => {
  const s = 158;
  const [p, q, r] = triSSS(s, s, s);
  const o: P2 = [W / 2 - s / 2, 38];
  return [p, q, r].map((x) => [x[0] + o[0], x[1] + o[1]] as const) as unknown as [P2, P2, P2];
})();
const reulFig = (d: FigD, st: number): Scene => {
  const [a, b1, c] = reulP,
    s = 158;
  const f = st === 1;
  return pic(212, [
    poly('R', [...pts(a, s, 240, 300, 16), ...pts(b1, s, 0, 60, 16), ...pts(c, s, 120, 180, 16)], { pen: 'c', fill: 0.18, line: false }),
    f && arc('sec', a, s, 240, 300, { pie: true, pen: 'd', fill: 0.22, w: 2 }),
    poly('T', [a, b1, c], { pen: 'g', w: 1.8, dash: !f }),
    arc('a1', a, s, 240, 300, { pen: 'b', w: st >= 1 ? 4.2 : 2.8, hot: st >= 1 }),
    arc('a2', b1, s, 0, 60, { pen: 'b', w: st >= 2 ? 4.2 : 2.8, hot: st >= 2 }),
    arc('a3', c, s, 120, 180, { pen: 'b', w: st >= 2 ? 4.2 : 2.8, hot: st >= 2 }),
    f && { k: 'ang' as const, id: 'g', c: a, a0: 240, a1: 300, r: 24, pen: 'e' as const, fill: 0.2 },
    f && txt('gt', [a[0], a[1] - 44], '60°', { pen: 'e', size: 15 }),
    dotp('A', a),
    dotp('B', b1),
    dotp('Cp', c),
    txt('An', a, 'A', { dy: -13 }),
    txt('Bn', b1, 'B', { dx: -13, dy: 6 }),
    txt('Cn', c, 'C', { dx: 13, dy: 6 }),
    txt('i0', [(a[0] + b1[0]) / 2, (a[1] + b1[1]) / 2], d.f.n(d.a) + CM, { pen: 'a', dx: 25, dy: 4, size: 15 }),
  ], `1辺${d.f.t(d.a)}cmの正三角形ABCの、3つの頂点を中心にした弧でかこまれた形`);
};
function solveReul(d: FigD, b: Builder): KitSolution {
  const { a, f } = d,
    n = f.n(a),
    l = qdiv(a, Q(3));
  b.start([], { label: '問題の図', desc: '正三角形の3つの頂点を中心に、1辺を半径とする弧をかいた形。**ルーローの三角形**という', goal: 'まわりの長さを求める', fig: reulFig(d, 0) });
  b.add(say('まわり = **同じ弧が 3本**'), { label: 'まわりをなぞる', goal: 'まわりが、どんな線でできているか調べる', desc: 'まわりは、弧 AB・弧 BC・弧 CA の3本。どれも同じ長さ', fig: reulFig(d, 2), quiz: askT('まわりは、何でできている？', '同じ長さの弧が3本', [['正三角形の辺が3本', '正三角形の辺は、図形の中にあるよ'], ['円1つ分', '1本の弧の中心角を、調べてみよう']]) });
  b.add(eq('"中心角"', '#e{60°}'), { label: '弧の中心角を調べる', goal: '弧1本の、中心と中心角を見つける', desc: '弧 BC の中心は、向かいの頂点 A。中心角は、正三角形の1つの角で $60°$', fresh: true, fig: reulFig(d, 1), why: why('なぜ、60° なの？', '正三角形の3つの角は、どれも等しい。$180°÷3=60°$。', [{ fig: reulFig(d, 1), note: 'A にコンパスのはりを置いて、B から C まで弧をかいている' }], '中心角を 120° としないように。弧の両はしと、**はりを置いた頂点**を結んだ角を見る。'), quiz: ask('弧 BC の中心角は、何度？', '60°', [['120°', '中心は、向かいの頂点 A。∠BAC の大きさだよ'], ['90°', '正三角形の1つの角は、何度かな？'], ['180°', '半円ではないよ']]) });
  two(b, { L: '"弧1本"', ex: `2π×#a{${n}}×[1/6]`, val: `#b{${f.pi(l)}}`, label: '弧1本の長さを求める', goal: '半径と中心角から、弧の長さを求める', desc: `半径は正三角形の1辺 $${n}$ cm、中心角 $60°$。$${f.pi(l)}$ cm`, d1: '$[60/360]=[1/6]$ だから、円周の $[1/6]$', d2: `$2×${n}÷6=${f.n(l)}$`, why: whyLen(a, f), quiz: ask('弧1本の長さを求める式は？', `2π×${n}×[1/6]`, [[`2π×${n}×[1/3]`, 'それは中心角が 120° のとき。もう一度、図を見よう'], [`2π×${f.n(half(a))}×[1/6]`, '半径は、頂点 A から B まで。正三角形の1辺だよ'], [`π×${f.sq(a)}×[1/6]`, 'それは面積の式だよ']]) });
  b.add(eq('"まわりの長さ"', `#b{${f.pi(l)}}×3=${f.pi(a)}`), { label: '3本分にする', goal: '弧3本の長さを合わせる', desc: `同じ弧が3本だから、3倍して $${f.pi(a)}$ cm`, fresh: true, fig: reulFig(d, 2), why: why('円のまわりと、くらべると？', `はばが $${n}$ cm の円（直径 $${n}$ cm）の円周も $${f.pi(a)}$ cm。**同じはばなら、まわりの長さも同じ**になる。`, [{ lines: [eq('"円"', `π×${n}=${f.pi(a)}`), eq('"ルーロー"', `${f.pi(l)}×3=${f.pi(a)}`)], note: 'この形は、どの向きではかっても、はばが同じ。ころがしても、上の高さが変わらない' }]), quiz: ask('まわりの長さは、どれ？', f.pi(a), [[f.pi(l), 'それは弧1本分だよ'], [f.pi(dbl(a)), '弧1本は、円の6分の1。3本で、円の何分のいくつかな？']]) });
  return b.done({ answer: `$${f.pi(a)}${CM}$`, check: `弧3本の中心角を合わせると $60°×3=180°$。半径 $${n}$ cm の円周の半分は $${f.pi(a)}$ cm で、同じになる！`, doneGoal: 'まわりの長さが求められた！' });
}

/* 4分の1の円から、半径を直径とする半円をとる。
 * 大きいほうは「半径」、小さいほうは「直径」が図の長さになるので、読みちがいがいちばん多い形 */
const M0: P2 = [X + S / 2, Y];
const qsemiFig = (d: FigD, st: number): Scene => {
  const per = d.m === 'per';
  const semi = pts(M0, S / 2, 0, 180);
  return pic(H, [
    arc('sec', B, S, 0, 90, { pie: true, pen: st === 1 ? 'd' : 'k', fill: st === 1 ? 0.2 : 0, w: st === 1 ? 2.6 : 1.6 }),
    poly('R', [...arcB, B, ...[...semi].reverse()], { pen: 'c', fill: st === 1 || st === 2 ? 0.1 : st === 3 ? 0.46 : G, line: false }),
    arc('sm', M0, S / 2, 0, 180, { pie: true, pen: 'g', fill: st === 2 || st === 3 ? 0.4 : 0.08, w: 1.6, hot: st === 2 }),
    { k: 'ang', id: 'q', c: B, a0: 0, a1: 90, right: true, pen: 'e', r: 13 },
    per && arc('p1', B, S, 0, 90, { pen: 'b', w: st === 12 || st === 13 ? 2.4 : 4, hot: st === 11 }),
    per && arc('p2', M0, S / 2, 0, 180, { pen: 'd', w: st === 11 || st === 13 ? 2.4 : 4, hot: st === 12 }),
    per && seg('p3', B, A, { pen: 'a', w: st === 11 || st === 12 ? 2.4 : 4, hot: st === 13 }),
    (st === 2 || st === 12) && dotp('Md', M0, { r: 3.2 }),
    txt('An', A, 'B', { dx: -12, dy: -4 }),
    txt('On', B, 'O', { dx: -12, dy: 8 }),
    txt('Bn', C, 'A', { dx: 13, dy: 6 }),
    low(d.f.n(d.a) + CM, X + S / 2),
  ], `半径${d.f.t(d.a)}cm、中心角90°のおうぎ形から、半径を直径とする半円をとった形`);
};
function solveQsemi(d: FigD, b: Builder): KitSolution {
  const { a, f } = d,
    n = f.n(a),
    r = half(a),
    R = f.n(r);
  const halfWhy = why('なぜ、半径が半分になるの？', `半円の**直径**が OA。直径が $${n}$ cm だから、半径はその半分の $${R}$ cm。`, [{ fig: qsemiFig(d, 2), note: '半円の中心は、OA のまん中の点。中心から O までも、A までも同じ長さ' }], '同じ OA でも、大きいおうぎ形にとっては**半径**、小さい半円にとっては**直径**。');
  if (d.m === 'per') {
    const l = half(a),
      v: Qp = { p: a, k: a },
      s = qpMx(v, f);
    b.start([], { label: '問題の図', desc: '求めるのは、#c{色の部分}のまわりを**1周した長さ**。どんな線でできているか、指でなぞってみよう', goal: '色の部分の周の長さを求める', fig: qsemiFig(d, 0) });
    b.add(say('まわり = #b{弧 AB} + #d{半円の弧} + #a{OB}'), { label: 'まわりをなぞる', goal: 'まわりが、どんな線でできているか調べる', desc: '色の部分のふちは、曲がった線が2本と、まっすぐな線が1本', fig: qsemiFig(d, 0), quiz: askT('まっすぐな線で、まわりに入るのは、どれ？', 'OB だけ', [['OA と OB', 'OA は、とりのぞいた半円のふち。色の部分には、ふれていないよ'], ['入らない', '左がわのふちも、なぞってみよう']]) });
    two(b, { L: '"弧 AB"', ex: `2π×#a{${n}}×[1/4]`, val: `#b{${f.pi(l)}}`, label: '弧 AB の長さを求める', goal: '外がわの、大きい弧の長さを求める', desc: `半径 $${n}$ cm、中心角 $90°$ の弧。$${f.pi(l)}$ cm`, d1: '中心は O、半径は OA。円の $[1/4]$', d2: `$2×${n}÷4=${f.n(l)}$ だから、$#b{${f.pi(l)}}$ cm`, fig: qsemiFig(d, 11), why: whyLen(a, f), quiz: ask('弧 AB の長さを求める式は？', `2π×${n}×[1/4]`, [[`2π×${R}×[1/4]`, '弧 AB の中心は O。半径は OA そのものだよ'], [`π×${f.sq(a)}×[1/4]`, 'それは面積の式だよ'], [`2π×${n}×[1/2]`, '中心角は 90° だよ']]) });
    two(b, { L: '"半円の弧"', ex: `π×#a{${n}}×[1/2]`, val: `#d{${f.pi(l)}}`, label: '半円の弧の長さを求める', goal: '内がわの、半円の弧の長さを求める', desc: `直径 $${n}$ cm の円周の半分。$${f.pi(l)}$ cm`, d1: 'OA は、半円の**直径**。円周は「直径 × π」', d2: `$${n}÷2=${f.n(l)}$ だから、$#d{${f.pi(l)}}$ cm`, fig: qsemiFig(d, 12), why: halfWhy, quiz: ask('半円の弧の長さを求める式は？', `π×${n}×[1/2]`, [[`2π×${n}×[1/2]`, `OA は、半円の直径だよ。半径ではないよ`], [`π×${n}`, '円の半分だよ'], [`π×${f.sq(r)}×[1/2]`, 'それは面積の式だよ']]) });
    b.add(eq('"周の長さ"', `#b{${f.pi(l)}}+#d{${f.pi(l)}}+#a{${n}}=${s}`), { label: '全部をたす', goal: '弧2本と、まっすぐな線を合わせる', desc: `π のつく数どうしを、まとめる。$${s}$ cm`, fresh: true, fig: qsemiFig(d, 13), why: whyKeep(f.pi(a), n, s, qpNum(v)), quiz: ask('周の長さは、どれ？', s, [[f.pi(a), 'まっすぐな OB も、まわりに入るよ'], [qpMx(qp(a, dbl(a)), f), 'OA は、色の部分のふちではないよ'], [qpMx(qp(l, a), f), '曲がった線は、2本あるよ']]) });
    return b.done({ answer: `$(${s})${CM}$`, check: `およそ ${about(qpNum(v))} cm。まわりを指でなぞると、A → 弧 → B → まっすぐ → O → 半円の弧 → A で1周。3つとも入っている！`, doneGoal: '周の長さが求められた！' });
  }
  const c1 = q4(a),
    c2 = half(sq(r)),
    v = qsub(c1, c2);
  b.start([], { label: '問題の図', desc: '中心角 $90°$ のおうぎ形から、OA を直径とする半円をとった残りが、#c{色の部分}', goal: '色の部分の面積を求める', fig: qsemiFig(d, 0) });
  b.add(eq('#c{"色の部分"}', '#d{"おうぎ形"}-#g{"半円"}'), { label: 'ひき算で表す', goal: '公式のある図形だけで表す', desc: 'おうぎ形 OAB から、半円をひく', fig: qsemiFig(d, 3), why: why('なぜ、ひき算を使うの？', '色の部分には、そのまま使える公式がない。**おうぎ形**と**半円**なら、どちらも円の公式で求められる。', [{ play: [qsemiFig(d, 1), qsemiFig(d, 2), qsemiFig(d, 3)], note: 'おうぎ形 → 半円をとる → 残り', ms: 900 }]), quiz: askT('色の部分は、どうやって表せる？', 'おうぎ形 − 半円', [['おうぎ形 − 円', 'とりのぞいたのは、円の半分だよ'], ['おうぎ形 + 半円', '半円は、おうぎ形の中に入っているよ'], ['おうぎ形 − 三角形', 'とりのぞいた形のふちは、曲がっているよ']]) });
  two(b, { L: '"おうぎ形"', ex: `π×#a{${f.sq(a)}}×[1/4]`, val: `#d{${f.pi(c1)}}`, label: 'おうぎ形の面積を求める', goal: '全体の、おうぎ形の面積を求める', desc: `半径 $${n}$ cm、中心角 $90°$。$${f.pi(c1)}$`, d1: '$[90/360]=[1/4]$ だから、円の $[1/4]$', d2: `$${f.n(sq(a))}÷4=${f.n(c1)}$ だから、$${f.pi(c1)}$`, fig: qsemiFig(d, 1), why: whyArea(a, f), quiz: ask('おうぎ形の面積を求める式は？', `π×${f.sq(a)}×[1/4]`, [[`2π×${n}×[1/4]`, 'それは弧の長さだよ'], [`π×${f.sq(a)}×[1/2]`, '中心角は 90° だよ'], [`π×${f.sq(a)}`, 'それは円1つ分だよ']]) });
  two(b, { L: '"半円"', ex: `π×#a{${f.sq(r)}}×[1/2]`, val: `#g{${f.pi(c2)}}`, label: '半円の面積を求める', goal: 'とりのぞいた、半円の面積を求める', desc: `直径 $${n}$ cm だから、半径 $${R}$ cm の円の半分。$${f.pi(c2)}$`, d1: `OA は、半円の**直径**。半径は $${n}÷2=${R}$ cm`, d2: `$${f.n(sq(r))}÷2=${f.n(c2)}$ だから、$${f.pi(c2)}$`, fig: qsemiFig(d, 2), why: halfWhy, quiz: ask('半円の面積を求める式は？', `π×${f.sq(r)}×[1/2]`, [[`π×${f.sq(a)}×[1/2]`, `OA は、半円の直径だよ。半径は何 cm？`], [`π×${f.sq(r)}`, '円の半分だよ'], [`2π×${R}×[1/2]`, 'それは弧の長さだよ']]) });
  b.add(eq('"色の部分"', `#d{${f.pi(c1)}}-#g{${f.pi(c2)}}=#c{${f.pi(v)}}`), { label: 'ひいて求める', goal: 'おうぎ形から、半円をひく', desc: `どちらも π がついているので、まとめて $${f.pi(v)}$`, fresh: true, fig: qsemiFig(d, 3), why: why('π のついた数は、ひけるの？', 'ひける。$π$ を文字と同じに考えて、前の数どうしをひけばよい。', [{ lines: [eq(`${f.pi(c1)}-${f.pi(c2)}`, `(${f.n(c1)}-${f.n(c2)})π`), eq('', f.pi(v))], note: '$5x-2x=3x$ と、同じしくみ' }]), quiz: ask('色の部分の面積は、どれ？', f.pi(v), [[f.pi(qadd(c1, c2)), '半円は、とりのぞく部分だよ'], [f.n(v), 'π をつけ忘れているよ'], [f.pi(qsub(c1, qdiv(c2, Q(2)))), 'ひくのは、半円の面積だよ']]) });
  return b.done({ answer: `$${f.pi(v)}${CM2}$`, check: `色の部分と半円は、どちらも $${f.pi(v)}${CM2}$。たすと $${f.pi(dbl(v))}$ で、おうぎ形の面積にもどる！`, doneGoal: '色の部分の面積が求められた！' });
}

const FIGS: Record<Shape, (d: FigD) => Scene> = { leaf: (d) => leafFig(d, 0), corner: (d) => cornerFig(d, 0), four: (d) => fourFig(d, 0), segm: (d) => segFig(d, 0), diag: (d) => diagFig(d, 0), wave: (d) => waveFig(d, 0), reul: (d) => reulFig(d, 0), qsemi: (d) => qsemiFig(d, 0) };
const SOL: Record<Shape, (d: FigD, b: Builder) => KitSolution> = { leaf: solveLeaf, corner: solveCorner, four: solveFour, segm: solveSegm, diag: solveDiag, wave: solveWave, reul: solveReul, qsemi: solveQsemi };
const FT: Record<Shape, (n: string, m: string) => string> = {
  leaf: (n, m) => `1辺 $${n}$ cm の正方形 ABCD の中に、B と D を中心とする弧を1本ずつかいた。**葉の形**の部分の**${m}**を求めよう。`,
  corner: (n, m) => `1辺 $${n}$ cm の正方形 ABCD から、B を中心とする4分の1の円をとりのぞいた。残った部分の**${m}**を求めよう。`,
  four: (n, m) => `1辺 $${n}$ cm の正方形の4つのすみから、1辺の半分を半径とするおうぎ形をとりのぞいた。残った部分の**${m}**を求めよう。`,
  segm: (n, m) => `半径 $${n}$ cm、中心角 $90°$ のおうぎ形 OAB から、三角形 OAB をとりのぞいた。残った部分の**${m}**を求めよう。`,
  diag: (n, m) => `1辺 $${n}$ cm の正方形 ABCD に、対角線 AC と、BC を直径とする半円をかいた。**色の部分**の**${m}**を求めよう。`,
  wave: (n, m) => `線分 AB の長さは $${n}$ cm、C は AB のまん中の点。AB、AC、CB を直径とする半円でかこまれた、**色の部分**の**${m}**を求めよう。`,
  reul: (n, m) => `1辺 $${n}$ cm の正三角形 ABC の、3つの頂点を中心に、1辺を半径とする弧をかいた。3本の弧でかこまれた形の**${m}**を求めよう。`,
  qsemi: (n, m) => `半径 $${n}$ cm、中心角 $90°$ のおうぎ形 OAB から、OA を直径とする半円をとりのぞいた。残った部分の**${m}**を求めよう。`,
};
export const figK: Def<FigD> = {
  kind: {
    k: 'fig',
    name: '色の部分（基本）',
    group: '組み合わせた図形',
    sub: '葉の形・正方形とおうぎ形など',
    form: '{a}\n図の長さが {0} cm のとき、\n色の部分の{b}',
    f: [LEN('図の長さ')],
    o: [{ name: '図', items: SHAPES }, MO],
    ex: [vals('fig', [10], ['leaf', 'area']), vals('fig', [8], ['corner', 'per']), vals('fig', [6], ['four', 'area']), vals('fig', [4], ['segm', 'area']), vals('fig', [8], ['diag', 'area']), vals('fig', [12], ['wave', 'area']), vals('fig', [6], ['reul', 'per']), vals('fig', [8], ['qsemi', 'area'])],
    note: '長さは、図の青い字の所。図をえらぶと、下に出る',
  },
  read: (v) => {
    const s = rOpt(v, 0, SHAPES.map((x) => x.v)),
      m = rOpt(v, 1, ['area', 'per']),
      a = rLen(v, 0, LN[s]);
    if (m === 'per' && s === 'segm') throw no('この図の周の長さには、弦 AB の長さがいります。中3の三平方の定理で求めるので、ここでは「面積」をえらんでください');
    if (m === 'per' && s === 'diag') throw no('この図の周の長さには、対角線の長さがいります。中3の三平方の定理で求めるので、ここでは「面積」をえらんでください');
    if (m === 'area' && s === 'reul') throw no('この図の面積には、正三角形の高さがいります。中3の三平方の定理で求めるので、ここでは「周の長さ」をえらんでください');
    return { s, m, a, f: new Fm(decOf(v)) };
  },
  text: (d) => `${{ leaf: '葉の形', corner: '正方形−4分の1の円', four: '正方形−おうぎ形4つ', segm: 'おうぎ形−三角形', diag: '正方形の対角線と半円', wave: '半円3つの形', reul: 'ルーローの三角形', qsemi: 'おうぎ形−半円' }[d.s]}（${d.f.t(d.a)}cm）の${d.m === 'area' ? '面積' : '周の長さ'}`,
  ask: (d) => ({ text: FT[d.s](d.f.n(d.a), d.m === 'area' ? '面積' : '周の長さ') }),
  start: (d) => `色の部分の${d.m === 'area' ? '面積' : '周の長さ'}を求める`,
  fig: (d) => FIGS[d.s](d),
  solve: (d) => SOL[d.s](d, steps()),
};
export const COMBO: Def[] = [figK];
