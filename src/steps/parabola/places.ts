/* 場面を式に。
 *   ctx  … 図形の場面（高さなどの数は無い）。式をつくって、2乗に比例するかを見る
 *   ctxh … 高さなどの数が1つある場面
 *   law  … 落下・坂を転がる球・ふりこ（式が分かっていて、値を求める）
 *   para … 身のまわりの放物線（パラボラアンテナ・噴水）。頂点を原点にとって、式をつくる */
import { Q, qdiv, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { at, paper, table, type Cell } from '../../figure/chart.ts';
import { circ, dim, dotp, poly, seg, txt, type El, type P2, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { say } from '../../kit/line.ts';
import { chooseVal } from '../../kit/value.ts';
import { rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { coefMx, nMx, qnum } from '../../math/num.ts';
import { GFig, alt, altSq, checkSize, ctr, decOf, eq, findA, num, okNum, putX, putY, rSq, rootMx, sqMx, sqPen, tilesFig, whyTimes, writeEq, xQuiz, yAt, yNg, type Mod, type Sq } from './core.ts';
import { aOf, okY } from './form.ts';
import { MoveFig, type MoveKind } from './movefig.ts';

/* ---- 図形の場面（ctx・ctxh） ---- */

interface Place {
  v: string;
  /** えらぶ所の文字 */
  t: string;
  /** 問題文（h は高さなどの数の記法） */
  ask: (h: string) => string;
  /** y のよび方・単位 */
  y: string;
  u: string;
  /** ことばの式 と、文字をあてはめた式（右辺） */
  word: string;
  raw: (h: string) => string;
  /** ことばの式の、よくあるまちがい */
  wordNg: [string, string][];
  /** x についている数（h から）・π がつくか・何乗か */
  c: (h: Rat) => Rat;
  pi?: boolean;
  pow: 1 | 2 | 3;
  fig: (h: string, hot: boolean) => El[];
}
const X0 = 24,
  Yb = 128;
const T = (id: string, x: number, y: number, v: string, pen: 'b' | 'c' | 'k' = 'b'): El => txt(id, at(x, y), v, { pen, size: 16, bold: true });
const face = (id: string, ps: readonly [number, number][], hot: boolean, fill: number = 0.12): El => poly(id, ps.map((p) => at(...p)), { pen: 'a', fill: hot ? 0.3 : fill, hot });
const ln = (id: string, a: [number, number], b: [number, number], dash: boolean = false): El => seg(id, at(...a), at(...b), { pen: 'a', dash, w: dash ? 1.4 : 2.2 });
/** 直方体（正方形の底面）の見取図 */
const cuboid = (s: number, h: number, hot: boolean): El[] => {
  const d = s * 0.45,
    L = X0 + 6,
    R = L + s,
    t = Yb - h;
  return [face('base', [[L, Yb], [R, Yb], [R + d, Yb - d], [L + d, Yb - d]], hot), ln('e1', [L, Yb], [L, t]), ln('e2', [R, Yb], [R, t]), ln('e3', [R + d, Yb - d], [R + d, t - d]), ln('e4', [L + d, Yb - d], [L + d, t - d], true), face('top', [[L, t], [R, t], [R + d, t - d], [L + d, t - d]], false, 0.04)];
};
const cyl = (r: number, h: number, hot: boolean): El[] => {
  const cx = X0 + 50,
    t = Yb - 10 - h;
  return [circ('base', at(cx, Yb - 10), r, { ry: r * 0.32, pen: 'a', fill: hot ? 0.3 : 0.12, hot }), circ('top', at(cx, t), r, { ry: r * 0.32, pen: 'a', fill: 0.04 }), ln('e1', [cx - r, Yb - 10], [cx - r, t]), ln('e2', [cx + r, Yb - 10], [cx + r, t]), ln('rr', [cx, Yb - 10], [cx + r, Yb - 10])];
};
const PLACES: Place[] = [
  { v: 'sqr', t: '正方形の面積', ask: () => '1辺が $x$ cm の正方形の面積を $y$ cm² とする。', y: '面積', u: 'cm^2', word: '(1辺)×(1辺)', raw: () => '#b{x}×#b{x}', wordNg: [['(1辺)×4', 'それは、まわりの長さだよ'], ['(1辺)×2', '面積は、たてと横をかけるよ']], c: () => Q(1), pow: 2, fig: (_, hot) => [face('base', [[X0, Yb], [X0 + 84, Yb], [X0 + 84, Yb - 84], [X0, Yb - 84]], hot), T('x1', X0 + 42, Yb + 14, "x'cm'"), T('x2', X0 + 106, Yb - 42, "x'cm'")] },
  { v: 'cir', t: '円の面積', ask: () => '半径が $x$ cm の円の面積を $y$ cm² とする。', y: '面積', u: 'cm^2', word: '(円周率)×(半径)×(半径)', raw: () => 'π×#b{x}×#b{x}', wordNg: [['(円周率)×(直径)', 'それは、円周の長さだよ'], ['(円周率)×(半径)', '半径は、2回かけるよ']], c: () => Q(1), pi: true, pow: 2, fig: (_, hot) => [circ('base', at(X0 + 50, Yb - 50), 48, { pen: 'a', fill: hot ? 0.3 : 0.12, hot }), ln('rr', [X0 + 50, Yb - 50], [X0 + 98, Yb - 50]), dotp('ce', at(X0 + 50, Yb - 50), { pen: 'a', r: 3.5 }), T('x1', X0 + 73, Yb - 64, "x'cm'")] },
  { v: 'cub', t: '立方体の表面積', ask: () => '1辺が $x$ cm の立方体の表面積を $y$ cm² とする。', y: '表面積', u: 'cm^2', word: '(1つの面の面積)×6', raw: () => '#b{x}×#b{x}×6', wordNg: [['(1つの面の面積)×4', '面は、上と下にもあるよ'], ['(1辺)×6', '面の面積は、1辺×1辺だよ'], ['(1辺)×(1辺)×(1辺)', 'それは体積だよ']], c: () => Q(6), pow: 2, fig: (_, hot) => [...cuboid(62, 62, hot), T('x1', X0 + 37, Yb + 14, "x'cm'")] },
  { v: 'tri', t: '直角二等辺三角形の面積', ask: () => '等しい2つの辺が $x$ cm の、直角二等辺三角形の面積を $y$ cm² とする。', y: '面積', u: 'cm^2', word: '[1/2]×(底辺)×(高さ)', raw: () => '[1/2]×#b{x}×#b{x}', wordNg: [['(底辺)×(高さ)', 'それは四角形の面積。三角形は、その半分だよ'], ['[1/2]×(底辺)', '高さも、かけよう']], c: () => Q(1, 2), pow: 2, fig: (_, hot) => [face('base', [[X0, Yb], [X0 + 86, Yb], [X0, Yb - 86]], hot), seg('q1', at(X0 + 10, Yb), at(X0 + 10, Yb - 10), { pen: 'a', w: 1.5 }), seg('q2', at(X0, Yb - 10), at(X0 + 10, Yb - 10), { pen: 'a', w: 1.5 }), T('x1', X0 + 43, Yb + 14, "x'cm'"), T('x2', X0 + 68, Yb - 60, "x'cm'")].map((e) => (e.id === 'x2' ? T('x2', X0 + 26, Yb - 98, "x'cm'") : e)) },
  { v: 'per', t: '正方形のまわりの長さ', ask: () => '1辺が $x$ cm の正方形の、まわりの長さを $y$ cm とする。', y: '長さ', u: 'cm', word: '(1辺)×4', raw: () => '#b{x}×4', wordNg: [['(1辺)×(1辺)', 'それは面積。まわりの長さは、4つの辺をたすよ'], ['(1辺)×2', '辺は、いくつあるかな']], c: () => Q(4), pow: 1, fig: (_, hot) => [face('base', [[X0, Yb], [X0 + 84, Yb], [X0 + 84, Yb - 84], [X0, Yb - 84]], hot, 0), T('x1', X0 + 42, Yb + 14, "x'cm'"), T('x2', X0 + 106, Yb - 42, "x'cm'")] },
  { v: 'vol', t: '立方体の体積', ask: () => '1辺が $x$ cm の立方体の体積を $y$ cm³ とする。', y: '体積', u: 'cm^3', word: '(たて)×(横)×(高さ)', raw: () => '#b{x}×#b{x}×#b{x}', wordNg: [['(たて)×(横)', '高さも、かけよう'], ['(1つの面の面積)×6', 'それは表面積だよ']], c: () => Q(1), pow: 3, fig: (_, hot) => [...cuboid(62, 62, hot), T('x1', X0 + 37, Yb + 14, "x'cm'")] },
];
const PLACESH: Place[] = [
  { v: 'pri', t: '四角柱の体積（底面は正方形）', ask: (h) => `底面が1辺 $x$ cm の正方形で、高さが $${h}$ cm の四角柱の体積を $y$ cm³ とする。`, y: '体積', u: 'cm^3', word: '(底面積)×(高さ)', raw: (h) => `#b{x}×#b{x}×${h}`, wordNg: [['[1/3]×(底面積)×(高さ)', 'それは、角錐や円錐のときだよ'], ['(底面の1辺)×(高さ)', '底面は正方形。底面積をかけよう']], c: (h) => h, pow: 2, fig: (h, hot) => [...cuboid(52, 76, hot), T('x1', X0 + 32, Yb + 14, "x'cm'"), T('h', X0 + 108, Yb - 56, `${h}'cm'`, 'k')] },
  { v: 'tpr', t: '三角柱の体積（底面は直角二等辺三角形）', ask: (h) => `底面が、等しい2辺 $x$ cm の直角二等辺三角形で、高さが $${h}$ cm の三角柱の体積を $y$ cm³ とする。`, y: '体積', u: 'cm^3', word: '(底面積)×(高さ)', raw: (h) => `[1/2]×#b{x}×#b{x}×${h}`, wordNg: [['[1/3]×(底面積)×(高さ)', 'それは、角錐や円錐のときだよ'], ['(底面の1辺)×(高さ)', '底面は三角形。底面積をかけよう']], c: (h) => qdiv(h, Q(2)), pow: 2, fig: (h, hot) => {
    const L = X0 + 4, t = Yb - 74;
    return [face('base', [[L, Yb], [L + 66, Yb], [L + 26, Yb - 26]], hot), ln('e1', [L, Yb], [L, t]), ln('e2', [L + 66, Yb], [L + 66, t]), ln('e3', [L + 26, Yb - 26], [L + 26, t - 26], true), face('top', [[L, t], [L + 66, t], [L + 26, t - 26]], false, 0.04), T('x1', L + 33, Yb + 14, "x'cm'"), T('h', L + 92, Yb - 40, `${h}'cm'`, 'k')];
  } },
  { v: 'cyl', t: '円柱の体積', ask: (h) => `底面の半径が $x$ cm、高さが $${h}$ cm の円柱の体積を $y$ cm³ とする。`, y: '体積', u: 'cm^3', word: '(底面積)×(高さ)', raw: (h) => `π×#b{x}×#b{x}×${h}`, wordNg: [['[1/3]×(底面積)×(高さ)', 'それは、角錐や円錐のときだよ'], ['(円周)×(高さ)', 'それは、側面積だよ']], c: (h) => h, pi: true, pow: 2, fig: (h, hot) => [...cyl(38, 72, hot), T('x1', X0 + 62, Yb + 16, "x'cm'"), T('h', X0 + 114, Yb - 46, `${h}'cm'`, 'k')] },
  { v: 'pyr', t: '正四角錐の体積', ask: (h) => `底面が1辺 $x$ cm の正方形で、高さが $${h}$ cm の正四角錐の体積を $y$ cm³ とする。`, y: '体積', u: 'cm^3', word: '[1/3]×(底面積)×(高さ)', raw: (h) => `[1/3]×#b{x}×#b{x}×${h}`, wordNg: [['(底面積)×(高さ)', '先がとがった立体。角柱の何分の1だったかな'], ['[1/2]×(底面積)×(高さ)', '角錐の体積は、角柱の何分の1だったかな']], c: (h) => qdiv(h, Q(3)), pow: 2, fig: (h, hot) => {
    const L = X0, a: [number, number] = [L + 48, Yb - 98];
    return [face('base', [[L, Yb], [L + 66, Yb], [L + 94, Yb - 28], [L + 28, Yb - 28]], hot), ln('e1', [L, Yb], a), ln('e2', [L + 66, Yb], a), ln('e3', [L + 94, Yb - 28], a), ln('e4', [L + 28, Yb - 28], a, true), seg('hh', at(...a), at(L + 47, Yb - 14), { pen: 'k', dash: true, w: 1.4 }), T('x1', L + 33, Yb + 14, "x'cm'"), txt('h', at(L + 86, Yb - 80), `${h}'cm'`, { size: 16, bold: true, anchor: 'l' })];
  } },
  { v: 'con', t: '円錐の体積', ask: (h) => `底面の半径が $x$ cm、高さが $${h}$ cm の円錐の体積を $y$ cm³ とする。`, y: '体積', u: 'cm^3', word: '[1/3]×(底面積)×(高さ)', raw: (h) => `[1/3]×π×#b{x}×#b{x}×${h}`, wordNg: [['(底面積)×(高さ)', '先がとがった立体。円柱の何分の1だったかな'], ['[1/2]×(底面積)×(高さ)', '円錐の体積は、円柱の何分の1だったかな']], c: (h) => qdiv(h, Q(3)), pi: true, pow: 2, fig: (h, hot) => {
    const cx = X0 + 46, a: [number, number] = [cx, Yb - 100];
    return [circ('base', at(cx, Yb - 12), 42, { ry: 13, pen: 'a', fill: hot ? 0.3 : 0.12, hot }), ln('e1', [cx - 42, Yb - 12], a), ln('e2', [cx + 42, Yb - 12], a), seg('hh', at(...a), at(cx, Yb - 12), { pen: 'k', dash: true, w: 1.4 }), ln('rr', [cx, Yb - 12], [cx + 42, Yb - 12]), T('x1', cx + 18, Yb + 14, "x'cm'"), txt('h', at(cx + 38, Yb - 74), `${h}'cm'`, { size: 16, bold: true, anchor: 'l' })];
  } },
  { v: 'rec', t: '長方形の面積（たての長さは決まっている）', ask: (h) => `たてが $${h}$ cm、横が $x$ cm の長方形の面積を $y$ cm² とする。`, y: '面積', u: 'cm^2', word: '(たて)×(横)', raw: (h) => `${h}×#b{x}`, wordNg: [['(たて)+(横)', '面積は、かけ算で求めるよ'], ['(横)×(横)', 'たての長さは、$x$ ではないよ']], c: (h) => h, pow: 1, fig: (h, hot) => [face('base', [[X0, Yb], [X0 + 90, Yb], [X0 + 90, Yb - 56], [X0, Yb - 56]], hot), T('x1', X0 + 45, Yb + 14, "x'cm'"), T('h', X0 + 114, Yb - 28, `${h}'cm'`, 'k')] },
];
interface CtxP {
  k: 'ctx' | 'ctxh';
  pl: Place;
  h: Rat | null;
  x: Rat;
  dec: boolean;
}
const powS = (p: number): string => (p === 1 ? 'x' : `x^${p}`);
function solveCtx(p: CtxP): ReturnType<Mod<CtxP>['solve']> {
  const { pl, x } = p,
    N = num(p.dec),
    h = p.h ? N(p.h) : '',
    b = steps(),
    c = pl.c(p.h ?? Q(1));
  const val = (v: Rat): Rat => { let r = c; for (let i = 0; i < pl.pow; i++) r = qmul(r, v); return r; };
  const Y = (v: Rat): string => (pl.pi ? coefMx(val(v), 'π', true, p.dec) : N(val(v)));
  const letters = `${pl.pi ? 'π' : ''}${powS(pl.pow)}`;
  const right = coefMx(c, letters, true, p.dec),
    A = pl.pi ? coefMx(c, 'π', true, p.dec) : N(c);
  const rightPen = pl.pow === 2 && A !== '1' ? `#a{${A}}x^2` : right;
  const tb = [1, 2, 3].map((v) => Y(Q(v)));
  const tall = tb.some((s) => s.includes('['));
  const scene = (stage: 0 | 1 | 2 | 3, a: string): Scene => {
    const els = [...pl.fig(h, stage === 0)];
    if (stage >= 1) els.push(txt('f', at(238, 26), stage === 1 ? `y=${pl.raw(h)}` : `y=${rightPen}`, { size: stage === 1 && pl.raw(h).length > 26 ? 13 : 16, bold: stage > 1 }));
    if (stage >= 3) {
      const rows: (string | Cell)[][] = [['x', '1', { v: '2', pen: 'b', fill: 'b' }, { v: '3', pen: 'b' }], ['y', tb[0], { v: tb[1], pen: 'c', fill: 'c' }, { v: tb[2], pen: 'c' }]];
      els.push(...table('t', rows, { head: 'col', x: 158, y: 54, w: 160, rowH: tall ? 36 : 27 }).els);
      els.push(txt('m', at(238, tall ? 140 : 124), `"x が2倍 → y は "#c{${2 ** pl.pow}"倍"}`, { size: 13 }));
    }
    return paper(els, 152, a);
  };
  const isSq = pl.pow === 2;
  b.start(eq('y', '？'), { label: '図に x を書く', goal: `${pl.y} $y$ を、$x$ の式で表す`, desc: '変わる量に $x$ と $y$ をあてはめて、図で見る', fig: scene(0, `${pl.t}の図。長さに x と書いてある`) });
  b.add(ctr(`y=${pl.word}`), {
    label: 'ことばの式にする',
    goal: `${pl.y}を求める式を、思い出す`,
    desc: `${pl.y}は、$${pl.word}$ で求められる`,
    fresh: true,
    quiz: choose(`${pl.y}を求める式は、どれ？`, `$${pl.word}$`, pl.wordNg.map(([a, w]): [string, string] => [`$${a}$`, w])),
  });
  b.add(eq('y', pl.raw(h)), { label: '文字と数をあてはめる', goal: 'ことばの所を、$x$ と数にかえる', desc: '図に書いた $x$ と数を、そのまま入れる', fig: scene(1, `${pl.t}の図と、式`), fresh: true, why: why('$y$ と $x$ の式に、なぜするの？'.replace(/\$/g, ''), '式にすると、$x$ がどんな数でも、$y$ がすぐに求められる。変わり方の**きまり**も見える。', [{ lines: [eq('y', pl.word), eq('y', pl.raw(h))], note: '長さの所を $x$ にかえただけ' }]) });
  b.add(eq('y', rightPen), {
    label: '式を整理する',
    goal: '文字と数をまとめて、短く書く',
    desc: isSq ? '$x×x$ は $x^2$ と書ける' : pl.pow === 1 ? '数を、文字の前に書く' : '$x×x×x$ は $x^3$ と書ける',
    fig: scene(2, `${pl.t}の図と、整理した式`),
    why: pl.pow === 1 ? why('x と x の2乗は、どうちがうの？', '$x$ は1回だけ。$x^2$ は、$x$ を**2回かけた**もの。', [{ lines: [eq('5×3', '15'), eq('5×3^2', '5×9=45')], note: '$x=3$ なら、$5x$ は $15$、$5x^2$ は $45$。ちがう数になる' }], 'この問題では、$x$ をかけるのは1回だけだよ。') : why('x×x は、2x とは ちがうの？'.replace('は ちがう', 'ちがう'), '$x×x$ は $x$ を2回**かける**、$2x$ は $x$ を2回**たす**。ちがう数になる。', [{ lines: [eq('x×x', '3×3=9'), eq('x+x', '3+3=6')], note: '$x=3$ を入れて、見くらべた' }], '$x=2$ のときだけは、どちらも $4$ で同じ。ほかの数でも確かめよう。'),
    quiz: chooseVal('まとめた式は、どれ？', `$y=${right}$`, [
      isSq && [`$y=${coefMx(c, `${pl.pi ? 'π' : ''}x`, true, p.dec)}$`, '$x$ は、何回かけているかな'],
      isSq && [`$y=${coefMx(qmul(c, Q(2)), `${pl.pi ? 'π' : ''}x`, true, p.dec)}$`, '$x×x$ は、$2x$ ではないよ'],
      !isSq && [`$y=${coefMx(c, `${pl.pi ? 'π' : ''}x^2`, true, p.dec)}$`, '$x$ は、何回かけているかな'],
      pl.pow === 3 && ['$y=3x$', '$x×x×x$ は、$x+x+x$ とはちがうよ'],
      c.n !== c.d && [`$y=${letters}$`, '$x$ のほかの数も、わすれずに'],
      pl.pow === 1 && [`$y=x+${A}$`, 'たすのではなく、かけるよ'],
    ]),
  });
  b.add(say(isSq ? `$y=ax^2$ の形で、$a=#a{${A}}$。$y$ は $x$ の2乗に**比例する**` : `$y=ax^2$ の形では**ない**。$y$ は $x$ の2乗に比例**しない**`), {
    label: 'y＝ax² の形か見る',
    goal: '$y$ が $x$ の2乗に比例するかを決める',
    desc: isSq ? `$x$ が2倍になると、$y$ は $2^2=4$ 倍になっている` : pl.pow === 1 ? `これは「$x$ に比例」の形。$x$ が2倍なら、$y$ も2倍` : `$x$ の3乗の形。$x$ が2倍だと、$y$ は8倍になる`,
    fig: scene(3, `x が 1、2、3 のときの y の表`),
    fresh: true,
    why: isSq ? whyTimes() : why('2乗に比例すると、どうなるはず？', '2乗に比例するなら、$x$ が2倍のとき $y$ は**4倍**、3倍のとき**9倍**になる。', [{ play: [tilesFig(1), tilesFig(2), tilesFig(3)], note: `この問題では、$x$ が2倍のとき $y$ は $${2 ** pl.pow}$ 倍。だから、ちがう` }], '「$x$ が大きくなると $y$ も大きくなる」だけでは、2乗に比例とはいえないよ。'),
    quiz: choose('$y$ は $x$ の2乗に比例する？', isSq ? '比例する' : '比例しない', [[isSq ? '比例しない' : '比例する', '$y=ax^2$ の形になっているか、式を見くらべよう']]),
  });
  const xs = N(x),
    pw = pl.pow === 1 ? xs : xs.includes('[') ? `(${xs})^${pl.pow}` : `${xs}^${pl.pow}`;
  b.add(eq('y', `${c.n === c.d ? (pl.pi ? 'π×' : '') : `${A}×`}#b{${pw}}=#c{${Y(x)}}`), {
    label: `x＝${alt(xs)} を入れる`,
    goal: `$x=${xs}$ のときの ${pl.y}を求める`,
    desc: `$x=#b{${xs}}$ のとき、${pl.y}は $#c{${Y(x)}}'${pl.u.split('^')[0]}'${pl.u.includes('^') ? `^${pl.u.split('^')[1]}` : ''}$`,
    fresh: true,
    quiz: chooseVal(`$x=${xs}$ のとき、$y$ の値は？`, `$${Y(x)}$`, [
      pl.pow > 1 && [`$${pl.pi ? coefMx(qmul(c, x), 'π', true, p.dec) : N(qmul(c, x))}$`, `$x$ を${pl.pow}乗するのを、わすれていないかな`],
      pl.pow > 1 && [`$${pl.pi ? coefMx(qmul(qmul(c, x), Q(pl.pow)), 'π', true, p.dec) : N(qmul(qmul(c, x), Q(pl.pow)))}$`, `${pl.pow}乗は、${pl.pow}をかけることではないよ`],
      pl.pow === 1 && [`$${N(qmul(c, qmul(x, x)))}$`, '$x$ は、1回だけかけるよ'],
      [`$${pl.pi ? coefMx(val(qmul(x, Q(2))), 'π', true, p.dec) : N(val(qmul(x, Q(2))))}$`, `$x$ に $${xs}$ を入れて、もう一度計算しよう`],
    ]),
  });
  const Un = `'${pl.u.split('^')[0]}'${pl.u.includes('^') ? `^${pl.u.split('^')[1]}` : ''}`;
  return b.done({
    answer: `$y=${right}$。2乗に比例${isSq ? '**する**' : '**しない**'}。\n$x=${xs}$ のとき $${Y(x)}${Un}$`,
    check: pl.pow === 1 ? `$x=1$ のとき $y=${Y(Q(1))}$、$x=2$ のとき $y=${Y(Q(2))}$。$y$ も2倍で、4倍にはなっていない。` : `$x=1$ のとき $y=${Y(Q(1))}$、$x=2$ のとき $y=${Y(Q(2))}$。ちょうど $${2 ** pl.pow}$ 倍で、${isSq ? '「2乗に比例」のきまりどおり。' : '4倍ではない。'}`,
    doneGoal: '場面を、式で表せた！',
  });
}
function readCtx(v: Vals, k: 'ctx' | 'ctxh'): CtxP {
  const L = k === 'ctx' ? PLACES : PLACESH,
    pl = L.find((q) => q.v === rOpt(v, 0, L.map((q) => q.v)))!;
  const h = k === 'ctxh' ? rNum(v.f[0], '高さ', { pos: true, max: 1000 }) : null,
    x = rNum(v.f[k === 'ctx' ? 0 : 1], 'x の値', { pos: true, max: 100 });
  checkSize('x の値', x, 100, 10);
  if (h) checkSize('高さ', h, 1000, 10);
  const c = pl.c(h ?? Q(1));
  okNum(qmul(c, qmul(x, x)), qmul(c, qmul(x, qmul(x, x))));
  return { k, pl, h, x, dec: decOf(v, x, c, ...(h ? [h] : [])) };
}
const ctxAsk = (p: CtxP): { text: string } => ({ text: `${p.pl.ask(p.h ? nMx(p.h, p.dec) : '')}$y$ を $x$ の式で表そう。$y$ は $x$ の**2乗に比例**するといえるか。また、$x=${nMx(p.x, p.dec)}$ のときの $y$ の値も求めよう。` });
export const ctxMod: Mod<CtxP> = {
  kind: {
    k: 'ctx',
    name: '図形の場面',
    group: '場面',
    sub: '正方形・円・立方体など',
    form: '{a}\n$x=$ {0} のときの値も',
    f: [{ name: 'x の値', ops: '.', keys: ['frac'], size: 's' }],
    o: [{ name: '場面', items: PLACES.map(({ v, t }) => ({ v, t })) }],
    ex: PLACES.map((q, i) => vals('ctx', [[5, 4, 4, 6, 5, 4][i]], [q.v])),
    note: '長さを $x$ cm とする',
  },
  read: (v) => readCtx(v, 'ctx'),
  text: (p) => `${p.pl.t}は、2乗に比例するか`,
  ask: ctxAsk,
  start: () => '場面を式にして、2乗に比例するかを見る',
  solve: solveCtx,
};
export const ctxhMod: Mod<CtxP> = {
  kind: {
    k: 'ctxh',
    name: '高さのある場面',
    group: '場面',
    sub: '四角柱・円柱・円錐など',
    form: '{a}\n高さ（たて） {0} cm\n$x=$ {1} のときの値も',
    f: [{ name: '高さ', ops: '.', keys: ['frac'], size: 's' }, { name: 'x の値', ops: '.', keys: ['frac'], size: 's' }],
    o: [{ name: '場面', items: PLACESH.map(({ v, t }) => ({ v, t })) }],
    ex: PLACESH.map((q, i) => vals('ctxh', [[5, 6, 4, 9, 6, 7][i], [4, 4, 5, 4, 5, 4][i]], [q.v])),
    note: '底面の1辺や半径を $x$ cm とする',
  },
  read: (v) => readCtx(v, 'ctxh'),
  text: (p) => `${p.pl.t.replace(/（.*/, '')}（${alt(nMx(p.h!, p.dec))} cm）は、2乗に比例するか`,
  ask: ctxAsk,
  start: () => '場面を式にして、2乗に比例するかを見る',
  solve: solveCtx,
};

/* ---- 落下・坂・ふりこ（law） ---- */

interface Law {
  v: MoveKind;
  t: string;
  ask: string;
  x: string;
  y: string;
  /** 「3秒」→ 問い */
  qy: (n: string) => string;
  qx: (n: string) => string;
}
const LAWS: Law[] = [
  { v: 'fall', t: '物の落下', ask: '物が落ちはじめてから $x$ 秒間に落ちる距離を $y$ m とする。', x: '時間', y: '落ちる距離', qy: (n) => `$${n}$ 秒間に落ちる距離は、何 m か。`, qx: (n) => `$${n}$ m 落ちるのに、何秒かかるか。` },
  { v: 'slope', t: '坂を転がる球', ask: '球が坂を転がりはじめてから $x$ 秒間に進む距離を $y$ m とする。', x: '時間', y: '進む距離', qy: (n) => `$${n}$ 秒間に進む距離は、何 m か。`, qx: (n) => `$${n}$ m 進むのに、何秒かかるか。` },
  { v: 'pend', t: 'ふりこ', ask: '1往復するのに $x$ 秒かかるふりこの長さを $y$ m とする。', x: '1往復の時間', y: 'ふりこの長さ', qy: (n) => `1往復に $${n}$ 秒かかるふりこの長さは、何 m か。`, qx: (n) => `長さ $${n}$ m のふりこが1往復するのに、何秒かかるか。` },
];
interface LawP {
  k: 'law';
  l: Law;
  q: Sq;
  want: 'y' | 'x';
  v: Rat;
}
function solveLaw(p: LawP): ReturnType<Mod<LawP>['solve']> {
  const { l, q, v } = p,
    toY = p.want === 'y',
    N = num(q.dec),
    b = steps(),
    n = N(v);
  const x2 = toY ? qmul(v, v) : qdiv(v, q.a),
    X = Math.sqrt(qnum(x2)),
    r = toY ? n : rootMx(x2, q.dec),
    y = toY ? N(yAt(q, v)) : n;
  const F = new MoveFig(q, l.v, X);
  const ghosts = l.v !== 'pend';
  const ray = [seg('rv', [X, 0], [X, F.Y], { pen: 'b', dash: true, w: 1.6 }), seg('rh', [0, F.Y], [X, F.Y], { pen: 'c', dash: true, w: 1.6 })];
  const rise = { tween: (t: number): Scene => F.scene({ now: X * t, on: t === 1 ? ray : [], ghosts: ghosts && t === 1 }, '物とグラフの点が、同時に動く'), ms: 1800 };
  const unitX = `${r}"秒"`;
  b.start(eq('y', sqPen(q)), { label: '分かっている式', goal: '$x$ と $y$ が、何を表しているかを読む', desc: `$x$ は${l.x}（秒）、$y$ は${l.y}（m）`, fig: F.scene({ now: l.v === 'pend' ? X / 2 : 0, curve: 'thin', dot: l.v !== 'pend' }, `${l.t}の図と、${altSq(q)} のグラフ`) });
  b.add(ctr(toY ? `x=#b{${n}}` : `y=#c{${n}}`), {
    label: 'どちらの値かを決める',
    goal: '問題の数が、$x$ と $y$ のどちらかを決める',
    desc: toY ? `$${n}$ 秒は、${l.x}だから $x$ の値` : `$${n}$ m は、${l.y}だから $y$ の値`,
    /* グラフの上の点は、まだ出さない（もう一方の値が、先に見えてしまうため）。分かっている数を、軸の上に印だけつける */
    fig: F.scene({ now: X, curve: 'thin', dot: false, ghosts, on: [toY ? dotp('kn', [X, 0], { pen: 'b', r: 6, hot: true }) : dotp('kn', [0, F.Y], { pen: 'c', r: 6, hot: true })] }, toY ? `${l.t}の図と、x 軸の ${alt(n)} の印` : `${l.t}の図と、y 軸の ${alt(n)} の印`),
    fresh: true,
    why: l.v === 'pend' ? why('ふりこの長さと時間は、どんな関係？', '1往復の時間を**2倍**にするには、長さを**4倍**にしないといけない。長さは、時間の2乗に比例する。', [{ play: [1, 2].map((k) => { const G = new MoveFig(q, 'pend', 2); return G.scene({ marks: k === 1 ? [{ x: 1, v: '1"秒"' }] : [{ x: 1, v: '1"秒"' }, { x: 2, v: '2"秒"', pen: 'a' }] }, '1往復1秒のふりこと、2秒のふりこ。長さは4倍'); }), note: '2秒のふりこは、1秒のふりこの4倍の長さ' }], 'おもりの重さや、ふれるはばを変えても、1往復の時間はほとんど変わらないよ。') : why('なぜ、グラフが曲がっているの？', '**だんだん速くなる**から。同じ1秒でも、あとの1秒のほうが、長い距離を進む。', [{ play: [1, 2, 3].map((k) => new MoveFig(q, l.v, 3).scene({ marks: Array.from({ length: k }, (_, i) => ({ x: i + 1, v: `${i + 1}"秒"` })) }, `${k}秒後までの場所`)), note: '1秒ごとの場所。間が、だんだん広がっていく' }], '速さが一定なら、グラフはまっすぐな直線になる。'),
    quiz: choose(toY ? `「$${n}$ 秒」は、どちらの値？` : `「$${n}$ m」は、どちらの値？`, toY ? '$x$ の値' : '$y$ の値', [[toY ? '$y$ の値' : '$x$ の値', `$x$ は${l.x}、$y$ は${l.y}だったね`]]),
  });
  if (toY) {
    b.group({ label: 'y の値を求める', goal: `式に $x=${n}$ を入れて計算する`, desc: `$y=#c{${y}}$ になる`, quiz: chooseVal(`$x=${n}$ のとき、$y$ の値は？`, `$${y}$`, yNg(q, v).filter(([s]) => !s.startsWith('$-'))) });
    putX(b, q, v, { end: F.scene({ now: X, on: ray, ghosts }, `${n} 秒のとき、${y} m`.replace(/\[.*?\]/g, (s) => alt(s))), ...rise });
  } else {
    b.group({ label: 'x の値を求める', goal: `式に $y=${n}$ を入れて、$x$ を求める`, desc: `2乗して $${N(x2)}$ になる数を考える`, quiz: xQuiz(q, v) });
    putY(b, q, v);
    b.add(ctr(`x=${r}`), { label: 'あてはまる方をえらぶ', goal: '時間として、意味のある答えをえらぶ', desc: '時間は 0 より大きい数。だから、正のほうだけが答え', fig: F.scene({ now: X, on: ray, ghosts }, `高さ ${alt(n)} の所の x は、${alt(r)}`), ...rise, fresh: true, why: why('なぜ、答えが1つになるの？', '方程式の答えは2つでも、**場面に合うのは1つ**だけ。はじまる前の時間（負の数）は、考えない。', [{ fig: F.scene({ now: X, on: ray }, 'グラフは x が 0 以上の所だけ'), note: 'この場面のグラフは、$x≧0$ の右半分だけ' }]), quiz: choose('答えになるのは、どれ？', `$x=${r}$`, [[`$x=-${r}$`, '時間が負の数になることは、あるかな'], [`$x=${r}$ と $x=-${r}$ の両方`, '「何秒かかるか」に合う数は、どれかな']]) });
  }
  return b.done({
    answer: toY ? `$${y}'m'$` : `$${unitX}$`,
    check: toY ? `$1$ 秒では $${N(q.a)}$ m。${l.x}が $${n}$ 倍だと、${l.y}は $${N(x2)}$ 倍。$${N(q.a)}×${N(x2)}=${y}$ で合っている。` : `$x=${r}$ を式に入れると、$x^2=${N(x2)}$ だから $y=${n}$。問題の数と合う。`,
    doneGoal: '式を使って、答えが出せた！',
  });
}
export const lawMod: Mod<LawP> = {
  kind: {
    k: 'law',
    name: '落下・坂・ふりこ',
    group: '場面',
    sub: '式から、距離や時間を求める',
    form: '{a}：$y=$ {0}\n{b} {1} のときの、もう一方の値',
    f: [{ name: '式', keys: ['x', 'sq', 'frac'], ops: '.', size: 'l' }, { name: '入れる値', keys: ['frac'], ops: '.', size: 's' }],
    o: [{ name: '場面', items: LAWS.map(({ v }) => ({ v, t: { fall: '落下', slope: '坂', pend: 'ふりこ' }[v as 'fall' | 'slope' | 'pend'] })) }, { name: '入れる文字', items: [{ v: 'y', t: 'x（秒）＝' }, { v: 'x', t: 'y（m）＝' }] }],
    ex: [vals('law', ['5x^2', 3], ['fall', 'y']), vals('law', ['5x^2', 80], ['fall', 'x']), vals('law', ['2x^2', 4], ['slope', 'y']), vals('law', ['[1/4]x^2', 4], ['pend', 'x']), vals('law', ['4.9x^2', 2], ['fall', 'y'])],
    note: '落下は $y=4.9x^2$（およそ $5x^2$）、ふりこは $y=[1/4]x^2$ がよく使われる',
  },
  read: (v) => {
    const l = LAWS.find((x) => x.v === rOpt(v, 0, LAWS.map((z) => z.v)))!,
      q = rSq(v.f[0]),
      want = rOpt(v, 1, ['y', 'x']),
      w = rNum(v.f[1], '入れる値', { pos: true, max: want === 'y' ? 100 : 10000 });
    if (q.a.n < 0) throw new UserError('距離や長さは 0 以上なので、x² の前の数は正の数にしてください');
    q.dec = decOf(v, q.a, w);
    if (want === 'x') okY(q, w);
    else okNum(yAt(q, w));
    return { k: 'law', l, q, want, v: w };
  },
  text: (p) => `${p.l.t}（${altSq(p.q)}）${alt(nMx(p.v, p.q.dec))}${p.want === 'y' ? '秒' : 'm'} のとき`,
  ask: (p) => ({ text: `${p.l.ask}このとき、次の関係がある。${p.want === 'y' ? p.l.qy(nMx(p.v, p.q.dec)) : p.l.qx(nMx(p.v, p.q.dec))}`, lines: [eq('y', sqMx(p.q))] }),
  start: (p) => (p.want === 'y' ? `${p.l.y}を求める` : `${p.l.x}を求める`),
  solve: solveLaw,
};

/* ---- 身のまわりの放物線（para） ---- */

const PARAS = [
  { v: 'ant', t: 'パラボラアンテナ', up: true, u: 'cm', d: '深さ', ask: (w: string, d: string) => `パラボラアンテナを真横から見た形は、放物線になっている。口のはばは $${w}$ cm、深さは $${d}$ cm である。` },
  { v: 'fou', t: '噴水の水', up: false, u: 'm', d: '高さ', ask: (w: string, d: string) => `噴水の水は、放物線をえがいて落ちる。水の出る所から落ちる所までのはばは $${w}$ m、いちばん高い所の高さは $${d}$ m である。` },
  { v: 'bri', t: 'つり橋のケーブル', up: true, u: 'm', d: '深さ', ask: (w: string, d: string) => `つり橋のケーブルを、放物線とみる。2つの塔の間は $${w}$ m、ケーブルのまん中は、塔の先より $${d}$ m 低い。` },
];
interface ParaP {
  k: 'para';
  s: (typeof PARAS)[number];
  w: Rat;
  d: Rat;
  x: Rat;
  q: Sq;
}
function solvePara(p: ParaP): ReturnType<Mod<ParaP>['solve']> {
  const { s, w, d, x, q } = p,
    N = num(q.dec),
    b = steps(),
    h = qdiv(w, Q(2)),
    y = s.up ? d : qneg(d),
    H = qnum(h),
    Y = qnum(y);
  const F = new GFig(q, [h]);
  const shape = (o: { dash?: boolean } = {}): El => F.g.fn('f', (t) => (Y / (H * H)) * t * t, { pen: 'a', from: -H, to: H, ...o });
  /** 軸の無い図（まだ原点を決めていない） */
  const bare = (els: El[], a: string): Scene => {
    const full = F.scene(els, a),
      base = new Set(F.g.base().map((e) => e.id));
    return { ...full, els: full.els.filter((e) => !base.has(e.id)) };
  };
  const dims = [dim('dw', s.up ? [-H, Y] : [H, Y], s.up ? [H, Y] : [-H, Y], `${N(w)}'${s.u}'`, { off: 1, pen: 'b' }), seg('dd', [0, 0], [0, Y], { pen: 'c', dash: true, w: 2 }), txt('ddt', [0, Y / 2], `${N(d)}'${s.u}'`, { pen: 'c', dx: 8, anchor: 'l', size: 15, bold: true, box: true })];
  const edge = F.dot('p', h, { pen: 'e' }),
    v0 = dotp('o', [0, 0], { pen: 'e', r: 6, hot: true });
  const point = `点 ${alt(`(${N(h)}," "${N(y)})`)}`;
  b.start(say(`はば $#b{${N(w)}}$ ${s.u}、${s.d} $#c{${N(d)}}$ ${s.u} の放物線`), { label: '形を図にする', goal: '放物線の式をつくる', desc: `${s.t}の形を、放物線とみる`, fig: bare([shape(), ...dims], `${s.t}の形。はば ${alt(N(w))}、${s.d} ${alt(N(d))}`) });
  b.add(say(`放物線の**頂点**を、原点 $(0," "0)$ にする`), {
    label: '頂点を原点にとる',
    goal: '式がいちばんかんたんになる所に、軸をかく',
    desc: `頂点（いちばん${s.up ? '低い' : '高い'}所）を原点にすると、$y=ax^2$ の形で表せる`,
    fig: F.scene([shape(), v0], `頂点を原点にとった放物線`),
    fresh: true,
    why: why('なぜ、頂点を原点にするの？', '$y=ax^2$ のグラフは、かならず**原点が頂点**。頂点を原点に合わせれば、この式が使える。', [{ play: [bare([shape(), v0], '放物線と頂点'), F.scene([shape(), v0], '頂点に、座標の軸をかいた図')], note: '頂点に、たてと横の軸をかく。左右は、同じ形になる' }], '左のはしや、地面を原点にすると、$y=ax^2$ の形にはならないよ。'),
    quiz: choose('どこを原点にすると、$y=ax^2$ で表せる？', '放物線の頂点', [['放物線の左のはし', '$y=ax^2$ のグラフは、原点でどんな形だったかな'], ['放物線の右のはし', '$y=ax^2$ のグラフは、左右が同じ形だったね']]),
  });
  b.add(ctr(`"通る点は "(#b{${N(h)}}," "#c{${N(y)}})`), {
    label: '通る点を見つける',
    goal: `はしの点の座標を、はばと${s.d}から考える`,
    desc: `頂点がまん中だから、横は $${N(w)}$ の半分で $#b{${N(h)}}$。たては${s.up ? '上' : '下'}へ $${N(d)}$`,
    fig: F.scene([shape(), ...F.rays('r', h), ...edge], `${point} を通る放物線`),
    fresh: true,
    quiz: choose('右のはしの点の座標は？', `$(${N(h)}," "${N(y)})$`, [[`$(${N(w)}," "${N(y)})$`, '原点は、はばのまん中にあるよ'], [`$(${N(h)}," "${N(qneg(y))})$`, `はしの点は、頂点より${s.up ? '高い' : '低い'}所にあるね`], [`$(${N(y)}," "${N(h)})$`, '（ ）の中は、$x$ 座標、$y$ 座標の順だよ']]),
  });
  findA(b, { q, x: h, y, point: true, end: F.scene([shape(), ...edge], `${point} を通る放物線`) });
  writeEq(b, q, F.scene([shape(), ...edge], `${altSq(q)} の放物線`), s.v === 'ant' ? why('アンテナは、なぜ放物線の形なの？', '軸に平行に来た電波は、放物線の面ではね返ると、**1つの点に集まる**。弱い電波も、集めれば強くなる。', [{ play: antFigs(), note: 'その1点に、電波を受けとる部品がついている' }]) : undefined);
  const yy = yAt(q, x),
    Yv = N(yy);
  b.group({ label: `x＝${alt(N(x))} の所を調べる`, goal: `まん中から $${N(x)}$ ${s.u} はなれた所を、式で求める`, desc: `$y=#c{${Yv}}$ になる`, quiz: chooseVal(`$x=${N(x)}$ のとき、$y$ の値は？`, `$${Yv}$`, yNg(q, x)) });
  putX(b, q, x, { end: F.scene([shape(), ...F.rays('s', x), ...F.dot('t', x, { label: false, hot: true })], `x が ${alt(N(x))} のとき、y は ${alt(Yv)}`) });
  return b.done({ answer: `$y=${sqMx(q)}$。まん中から $${N(x)}$ ${s.u} の所は、頂点より $${N(s.up ? yy : qneg(yy))}$ ${s.u} ${s.up ? '高い' : '低い'}`, check: `左右は同じ形なので、$x=-${N(h)}$ を入れても $y=${N(y)}$。はば $${N(h)}×2=${N(w)}$ と合っている。`, doneGoal: '身のまわりの形を、式で表せた！' });
}
/** 電波が1点に集まる図 */
function antFigs(): Scene[] {
  const f = (x: number): number => (x * x) / 8,
    X = [-3, -1.8, 1.8, 3];
  const g = (x: number, y: number): P2 => [x, y];
  const dish = poly('d', Array.from({ length: 41 }, (_, i) => { const x = -3.6 + (7.2 * i) / 40; return g(x, f(x)); }), { open: true, pen: 'a', w: 4 });
  const inR = X.map((x, i) => seg(`i${i}`, g(x, 4.6), g(x, f(x)), { pen: 'b', w: 2, ends: '>' })),
    outR = X.map((x, i) => seg(`o${i}`, g(x, f(x)), g(0, 2), { pen: 'c', w: 2, ends: '>' }));
  const sc = (els: El[], a: string): Scene => ({ view: { x0: -5, y0: -0.4, x1: 5, y1: 5 }, els, alt: a, h: 180 });
  return [sc([dish, ...inR], '上から来た電波が、放物線の面に当たる'), sc([dish, ...inR.map((e) => ({ ...e, o: 0.35 })), ...outR, dotp('F', g(0, 2), { pen: 'e', r: 6, hot: true }), txt('Ft', g(0, 2), '集まる点', { dy: -16, pen: 'e', size: 14, bold: true, box: true })], 'はね返った電波が、1つの点に集まる')];
}
export const paraMod: Mod<ParaP> = {
  kind: {
    k: 'para',
    name: '身のまわりの放物線',
    group: '場面',
    sub: 'アンテナ・噴水・つり橋',
    form: '{a}\nはば {0}、深さ（高さ） {1}\nまん中から {2} の所',
    f: [{ name: 'はば', ops: '.', size: 's' }, { name: '深さ（高さ）', ops: '.', size: 's' }, { name: 'まん中からの距離', ops: '.', size: 's' }],
    o: [{ name: '場面', items: PARAS.map(({ v, t }) => ({ v, t })) }],
    ex: [vals('para', [80, 16, 20], ['ant']), vals('para', [4, 2, 1], ['fou']), vals('para', [120, 36, 30], ['bri'])],
    note: '単位は、アンテナは cm、噴水と橋は m',
  },
  read: (v) => {
    const s = PARAS.find((x) => x.v === rOpt(v, 0, PARAS.map((z) => z.v)))!,
      w = rNum(v.f[0], 'はば', { pos: true, max: 2000 }),
      d = rNum(v.f[1], '深さ（高さ）', { pos: true, max: 1000 }),
      x = rNum(v.f[2], 'まん中からの距離', { pos: true, max: 1000 }),
      h = qdiv(w, Q(2));
    if (qnum(x) >= qnum(h)) throw new UserError(`まん中からはしまでは ${alt(nMx(h, true))} です。まん中からの距離は、それより小さい数にしてください`);
    const a0 = aOf(h, s.up ? d : qneg(d), false),
      dec = decOf(v, w, d, x, h, a0.a);
    okNum(yAt(a0, x));
    return { k: 'para', s, w, d, x, q: { a: a0.a, dec } };
  },
  text: (p) => `${p.s.t}の放物線（はば ${alt(nMx(p.w, p.q.dec))}、${p.s.d} ${alt(nMx(p.d, p.q.dec))}）`,
  ask: (p) => ({ text: `${p.s.ask(nMx(p.w, p.q.dec), nMx(p.d, p.q.dec))}頂点を原点として、この放物線の式を求めよう。また、まん中から $${nMx(p.x, p.q.dec)}$ ${p.s.u} はなれた所は、頂点よりどれだけ${p.s.up ? '高い' : '低い'}か。` }),
  start: () => '頂点を原点にとって、放物線の式をつくる',
  solve: solvePara,
};
