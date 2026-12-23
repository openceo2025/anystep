/* y＝ax² STEP の、どの型でも使う道具：式の読み方・書き方、共通の手、よく使う図と「なぜ？」。
 *
 * 色の約束（この単元の、式・文・図・表のどこでも同じ）
 *   #a 青 ……… 比例定数 a と、そのグラフ（放物線）
 *   #b だいだい … x のもの（x の値・増加量・変域）
 *   #c 緑 ……… y のもの（y の値・増加量・変域）
 *   #e 赤 ……… 気をつける所（原点など） */
import { Q, Q1, qdecPlaces, qdiv, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError, type EdNode } from '../../core/step.ts';
import { at, boxAt as box, paper } from '../../figure/chart.ts';
import type { Plane } from '../../figure/graph.ts';
import { fitPlane, ptTag } from '../../figure/planefit.ts';
import { dotp, seg, txt, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { why, type Builder } from '../../kit/build.ts';
import { calc, calc0, ctr, eq, type Line } from '../../kit/line.ts';
import { quadOf, whyPM } from '../../kit/quad.ts';
import type { Ask, Kind, KitSolution, Quiz, Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { rPoly, type Vals } from '../../kit/vals.ts';
import { plain } from '../../math/m.ts';
import { coefMx, nMx, qnum, toQ } from '../../math/num.ts';
import { coefOf } from '../../math/poly.ts';

/** 1つの型。theme.ts が、これをならべて単元にする */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface Mod<P = any> {
  kind: Kind;
  read(v: Vals): P;
  text(p: P): string;
  ask(p: P): Ask;
  start(p: P): string;
  solve(p: P): KitSolution;
}

/* ---- 式 y＝ax² ---- */

/** y＝ax²。dec は「小数で打たれたので、小数のまま書く」 */
export interface Sq {
  a: Rat;
  dec: boolean;
}
export const sq = (a: Rat | number, dec: boolean = false): Sq => ({ a: toQ(a), dec });
/** 小数で打った数がまじっていて、小数で書ける数か */
export const decOf = (v: Vals, ...qs: Rat[]): boolean => v.f.some((f) => f.some((n) => 'v' in n && n.v === '.')) && qs.every((q) => qdecPlaces(q) >= 0);
export const yAt = (q: Sq, x: Rat | number): Rat => qmul(q.a, qmul(toQ(x), toQ(x)));
export const fOf = (q: Sq): ((x: number) => number) => {
  const a = qnum(q.a);
  return (x) => a * x * x;
};
/** ax² の記法 */
export const sqMx = (q: Sq): string => coefMx(q.a, 'x^2', true, q.dec);
/** 比例定数を青で書いた ax² */
export const sqPen = (q: Sq): string => (qeq(q.a, Q1) ? 'x^2' : qeq(q.a, Q(-1)) ? '#a{-}x^2' : `#a{${nMx(q.a, q.dec)}}x^2`);
/** 数を書く道具 */
export const num =
  (dec: boolean) =>
  (v: Rat | number): string =>
    nMx(v, dec);
/** x²（負の数と分数は、かっこに入れる） */
export function powMx(x: Rat | number, dec: boolean = false, pen: Pen = 'b'): string {
  const s = nMx(x, dec);
  return toQ(x).n < 0 || s.includes('[') ? `(#${pen}{${s}})^2` : `#${pen}{${s}}^2`;
}
/** 代入した式：2×3²。係数が 1 や −1 のときは 3²・−3² */
export function subMx(q: Sq, x: Rat | number, pen: Pen = 'b'): string {
  const p = powMx(x, q.dec, pen);
  if (qeq(q.a, Q1)) return p;
  if (qeq(q.a, Q(-1))) return `-${p}`;
  return `${nMx(q.a, q.dec)}×${p}`;
}
/** 2乗だけ計算したあと：2×9 */
export function midMx(q: Sq, x: Rat | number): string {
  const s = nMx(qmul(toQ(x), toQ(x)), q.dec);
  if (qeq(q.a, Q1)) return s;
  if (qeq(q.a, Q(-1))) return toQ(x).n ? `-${s}` : '0';
  return `${nMx(q.a, q.dec)}×${s}`;
}
/** 色の指定を取りのぞく（見た目として同じかをくらべるため） */
export const noPen = (s: string): string => s.replace(/#[a-gk]\{((?:[^{}]|\{[^{}]*\})*)\}/g, '$1');
/** 代入の計算を1行に：2×3²=2×9=18 */
export function subLine(q: Sq, x: Rat | number, pen: Pen = 'b', out: Pen = 'c'): string {
  const y = nMx(yAt(q, x), q.dec),
    m = midMx(q, x);
  return `${subMx(q, x, pen)}=${m === y ? '' : `${m}=`}#${out}{${y}}`;
}
/** 座標の記法。「,」のすぐあとの − に、間があかないように、空白をはさむ */
export const pair = (x: string, y: string): string => `(${x}," "${y})`;
export const ptMx = (x: Rat | number, y: Rat | number, dec: boolean = false): string => pair(nMx(x, dec), nMx(y, dec));
/** ただの文字（図の読み上げ・タイトル） */
export const alt = (s: string): string => plain(noPen(s));
export const altSq = (q: Sq): string => `y＝${alt(sqMx(q))}`;
/** かけ算の、うしろの数（負なら、かっこ） */
export const fac = (v: Rat, dec: boolean = false): string => (v.n < 0 ? `(${nMx(v, dec)})` : nMx(v, dec));

/** 数の大きさと分母が、図にできる範囲か */
export function checkSize(name: string, q: Rat, max: number = 1000, den: number = 100): void {
  if (Math.abs(qnum(q)) > max) throw new UserError(`${name}が大きすぎます。${max} までの数にしてください`);
  if (q.d > den && 1000 % q.d) throw new UserError(`${name}の分母が大きすぎます。${den} までの分母にしてください`);
}
/** 欄から y＝ax² の右辺を読む。ちがう形のときは、どこがちがうかを言って断る */
export function rSq(a: readonly EdNode[], name: string = '式'): Sq {
  const p = rPoly(a, name, { vars: 'x', maxDeg: 2 });
  const A = coefOf(p, 'x', 2);
  if (!A.n) throw new UserError(`${name}に x² の項がありません。2x² のように、x² のある式を入れてください`);
  if (coefOf(p, 'x', 1).n || coefOf(p, 'x', 0).n) throw new UserError(`${name}に、x² のほかの項があります。ここでは、y＝ax² の形（2x² など）だけが使えます`);
  checkSize('x² の前の数', A, 100, 200);
  if (Math.abs(qnum(A)) < 0.001) throw new UserError('x² の前の数が小さすぎます。0.001 より大きい数にしてください');
  return { a: A, dec: a.some((n) => 'v' in n && n.v === '.') && qdecPlaces(A) >= 0 };
}
/** 答えや途中の数が、読める大きさか */
export function okNum(...qs: Rat[]): void {
  for (const q of qs) if (Math.abs(qnum(q)) > 99999 || (q.d > 400 && 10000 % q.d)) throw new UserError('とちゅうの数が、大きすぎるか、こまかい分数になります。もう少し、きりのよい数にしてください');
}

/* ---- y＝ax² のグラフの図 ---- */

/** 1つの図の中で、曲線・点・点線を、手ごとに出していく */
export class GFig {
  readonly g: Plane;
  readonly q: Sq;
  readonly N: (v: Rat | number) => string;

  /** pts は、図に入れたい点の x */
  constructor(q: Sq, xs: readonly (Rat | number)[], o: { h?: number; extra?: readonly P2[] } = {}) {
    this.q = q;
    this.N = num(q.dec);
    const f = fOf(q);
    /* 放物線らしい形が見えるように、左右の両がわを入れる */
    const X = Math.max(...xs.map((x) => Math.abs(qnum(toQ(x)))), 0.5);
    this.g = fitPlane([[X, f(X)], [-X, f(X)], ...xs.map((x): P2 => [qnum(toQ(x)), f(qnum(toQ(x)))]), ...(o.extra ?? [])], { h: o.h ?? 236, least: 8, leastY: 7 });
  }
  p(x: Rat | number): P2 {
    const v = qnum(toQ(x));
    return [v, fOf(this.q)(v)];
  }
  curve(o: { o?: number; dash?: boolean; hot?: boolean } = {}): El {
    return this.g.parab('f', qnum(this.q.a), { pen: 'a', ...o });
  }
  /** 点と座標 */
  dot(id: string, x: Rat | number, o: { pen?: Pen; label?: string | false; hot?: boolean } = {}): El[] {
    const p = this.p(x),
      { pen = 'e', hot = false } = o;
    const v = o.label ?? ptMx(x, yAt(this.q, x), this.q.dec);
    return [dotp(id, p, { pen, hot, r: 5.5 }), ...(v ? [ptTag(this.g, `${id}n`, p, v, { avoid: [this.curve()], pen, size: 14 })] : [])];
  }
  /** x 軸から曲線まで（v）、曲線から y 軸まで（h）の点線と、軸の上の数 */
  rays(id: string, x: Rat | number, o: { v?: boolean; h?: boolean; xt?: string | false; yt?: string | false } = {}): El[] {
    const p = this.p(x),
      up = p[1] >= 0,
      out: El[] = [];
    const { v = true, h = true } = o,
      xt = o.xt ?? this.N(x),
      yt = o.yt ?? this.N(yAt(this.q, x));
    /* 下に開くグラフで、点が y 軸に近いときは、上にある軸の名前「y」をよける */
    const px = (Math.abs(p[0]) * 340) / (this.g.x1 - this.g.x0),
      need = xt ? (xt.includes('[') ? 24 : 9 + xt.length * 4) : 0,
      near = !up && px < need ? Math.sign(p[0]) * (need - px) : 0;
    if (v) out.push(seg(`${id}v`, [p[0], 0], p, { pen: 'b', dash: true, w: 1.8 }));
    if (h) out.push(seg(`${id}h`, p, [0, p[1]], { pen: 'c', dash: true, w: 1.8 }));
    /* √ と分数がいっしょの数は背が高く、図の下からはみ出すので、式のほうにだけ書く */
    if (v && xt && !(xt.includes('√') && xt.includes('['))) out.push(txt(`${id}x`, [p[0], 0], xt, { pen: 'b', dx: near, dy: up ? (xt.includes('[') ? 21 : 13) : xt.includes('[') ? -21 : -13, bold: true, size: 14, box: true }));
    if (h && yt) out.push(txt(`${id}y`, [0, p[1]], yt, { pen: 'c', dx: p[0] > 0 ? -7 : 7, anchor: p[0] > 0 ? 'r' : 'l', bold: true, size: 14, box: true }));
    return out;
  }
  scene(els: readonly (El | false | null | undefined)[], a: string): Scene {
    return this.g.scene(els, a);
  }
}

/* ---- なぜ？ ---- */

const CELL = 19;
/** 1辺が 1倍・2倍・3倍の正方形。中に、もとの正方形が 1こ・4こ・9こ入る */
export function tilesFig(show: 1 | 2 | 3, o: { labels?: boolean } = {}): Scene {
  const els: El[] = [];
  const x0 = [22, 96, 198];
  const base = 84;
  for (let k = 1; k <= show; k++) {
    const s = CELL * k + 6 * k,
      u = s / k,
      L = x0[k - 1];
    for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) els.push(box(`t${k}-${i}-${j}`, L + i * u, base - (j + 1) * u, u, u, { pen: 'a', fill: 0.16, w: 1.6 }));
    els.push(txt(`tx${k}`, at(L + s / 2, base + 13), k === 1 ? 'もとの辺' : `辺 #b{${k}"倍"}`, { size: 13 }));
    if (o.labels !== false) els.push(txt(`ty${k}`, at(L + s / 2, base + 32), k === 1 ? '面積 1こ分' : `面積 #c{${k * k}"倍"}`, { size: 13, bold: k > 1 }));
  }
  return paper(els, 124, `正方形の辺を ${show} 倍まで大きくした図。面積は、${show * show} 倍`);
}
export const whyTimes = (): Why =>
  why(
    'なぜ、2倍すると4倍になるの？',
    '$x$ を2回かけるから。$x$ が $2$ 倍なら、$2×2$ で **$4$ 倍**、$3$ 倍なら $3×3$ で **$9$ 倍**になる。',
    [{ play: [tilesFig(1), tilesFig(2), tilesFig(3)], note: '正方形の辺が2倍になると、たても横も2倍。中に、もとの正方形が4こ入る' }],
    '「$x$ が2倍だから $y$ も2倍」は、比例 $y=ax$ のとき。2乗に比例するときは、ちがうよ。',
  );
/** 負の数の2乗 */
export const whyNegSq = (x: Rat, dec: boolean): Why => {
  const n = nMx(x, dec),
    m = nMx(qneg(x), dec),
    s = nMx(qmul(x, x), dec);
  return why('負の数を2乗すると、どうなるの？', `$(${n})^2$ は、$${n}$ を**2回かける**こと。負の数どうしの積だから、正の数になる。`, [{ lines: [eq(`(${n})^2`, `(${n})×(${n})`), eq(`(${n})^2`, `#c{${s}}`)], note: `$${m}$ を2乗しても $${s}$。$x$ が $${m}$ でも $${n}$ でも、$x^2$ は同じ` }], `$(${n})^2$ を $-${s}$ としないこと。かっこの中の符号も、いっしょに2乗するよ。`);
};
/** 2乗が先：2×3² は、1辺 3 の正方形が 2 まい */
export function whyPowFirst(q: Sq, x: Rat): Why {
  const X = nMx(x, q.dec),
    A = nMx(q.a, q.dec);
  const small = (o: number): El[] => [0, 1].flatMap((i) => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => box(`s${i}-${r}-${c}`, 14 + i * 62 + c * 17, 22 + r * 17, 17, 17, { pen: 'a', fill: 0.16, o }))));
  const big = [0, 1, 2, 3, 4, 5].flatMap((r) => [0, 1, 2, 3, 4, 5].map((c) => box(`b${r}-${c}`, 190 + c * 17, 4 + r * 17, 17, 17, { pen: 'e', fill: 0.12 })));
  const f1 = paper([...small(1), txt('n1', at(70, 92), '2×3^2=2×9=18', { size: 14, pen: 'a' })], 134, '1辺が3の正方形が2まい。ますは18こ');
  const f2 = paper([...small(1), txt('n1', at(70, 92), '2×3^2=2×9=18', { size: 14, pen: 'a' }), ...big, txt('n2', at(241, 122), '(2×3)^2=6^2=36', { size: 14, pen: 'e' })], 134, '1辺が3の正方形が2まいで18こ。1辺が6の正方形は36こで、ちがう');
  return why('どうして、2乗を先に計算するの？', '右上の小さい $2$ は、すぐ左の**1つの数だけ**につく。かけ算より先に計算する。', [{ play: [f1, f2], note: '小さい数の例。$2×3^2$ は、1辺が 3 の正方形が 2 まい。$(2×3)^2$ とは、ちがう数になる' }, { text: `だから $${noPen(subMx(q, x))}$ も、先に $${noPen(powMx(x, q.dec))}$ を計算してから、$${A}$ をかける。` }], `$${A}$ と $${X}$ を先にかけてしまうまちがいが多いよ。`);
}
/** 「2乗に比例する」の意味 */
export const whyForm = (): Why =>
  why('「2乗に比例する」って、どういうこと？', '$y$ が、$x^2$ に**いつも同じ数をかけた**形になること。その同じ数を**比例定数**といい、$a$ と書く。', [
    { lines: [eq('y', '#a{a}x'), eq('y', '#a{a}x^2')], note: '上は「$x$ に比例」、下は「$x$ の2乗に比例」。$x$ の所が $x^2$ に変わるだけ' },
    { play: [tilesFig(1), tilesFig(2)], note: 'たとえば、正方形の面積は、辺の長さの2乗に比例する' },
  ], '$y=ax$ とおいてしまうまちがいが多い。「2乗」のことばを、見のがさないようにしよう。');

/* ---- 共通の手 ---- */

/** y＝ax² に x を入れて計算したときの、よくあるまちがい */
export function yNg(q: Sq, x: Rat): [string, string][] {
  const N = num(q.dec),
    y = yAt(q, x);
  const out: [string, string][] = [];
  if (x.n < 0) out.push([`$${N(qneg(y))}$`, '負の数を2乗すると、符号はどうなるかな']);
  out.push([`$${N(qmul(q.a, x))}$`, '$x$ を2乗するのを、わすれていないかな'], [`$${N(qmul(q.a, qmul(x, Q(2))))}$`, '$x^2$ は、$x×2$ ではなく $x×x$ だよ'], [`$${N(qmul(qmul(q.a, x), qmul(q.a, x)))}$`, '2乗するのは $x$ だけ。先に $x^2$ を計算しよう']);
  if (x.n >= 0) out.push([`$${N(qneg(y))}$`, '符号を、もう一度たしかめよう']);
  return out;
}
/** x² は「x を2回かける」こと（a が 1 や −1 で、とちゅうの行が無いとき） */
const whyTwice = (q: Sq, x: Rat): Why => {
  const N = num(q.dec),
    n = N(x);
  return why('2乗は、何をかけること？', `$x^2$ は、$x$ を**2回かける**こと。$${n}^2$ は $${n}×${n}$ で、$${n}×2$ ではない。`, [{ lines: [eq(noPen(powMx(x, q.dec)), `${n}×${n}`), eq(noPen(powMx(x, q.dec)), N(qmul(x, x)))], note: q.a.n < 0 ? '式の先頭の − は、2乗してからつける' : '同じ数を2回かける' }]);
};
/** x に数を入れて y を求める手（まとまりの中で使う）。figs は「入れた所」と「求まった所」の図 */
export function putX(b: Builder, q: Sq, x: Rat, figs: { put?: Scene; end?: Scene; tween?: (t: number) => Scene; ms?: number } = {}): void {
  const N = num(q.dec),
    y = N(yAt(q, x)),
    s = subMx(q, x),
    m = midMx(q, x);
  b.step(eq('y', s), { label: 'x に数を入れる', desc: `$x$ の所に $#b{${N(x)}}$ を入れる${x.n < 0 ? '。負の数は、かっこに入れる' : ''}`, fig: figs.put, ...(x.n < 0 ? { why: whyNegSq(x, q.dec) } : {}) });
  if (m !== y && noPen(s) !== m) b.step(eq('y', m), { label: '2乗を先に計算する', desc: `先に $${noPen(powMx(x, q.dec))}=${N(qmul(x, x))}$ を計算する`, ...(x.n < 0 ? {} : { why: whyPowFirst(q, x) }) });
  b.step(eq('y', `#c{${y}}`), { label: 'y の値を出す', desc: m === y ? `$${noPen(s)}=${y}$` : `$${m}=${y}$`, fig: figs.end, ...(figs.tween ? { tween: figs.tween, ms: figs.ms } : {}), ...(x.n > 0 && (m === y || noPen(s) === m) ? { why: whyTwice(q, x) } : {}) });
}
export interface FindA {
  q: Sq;
  x: Rat;
  y: Rat;
  /** 代入した所・a が求まった所の図 */
  put?: Scene;
  end?: Scene;
  /** 点の座標として書くか */
  point?: boolean;
}
/** 1組の x・y の値から a を求める（2まとまり：代入する → a を求める） */
export function findA(b: Builder, o: FindA): void {
  const { q, x, y } = o,
    N = num(q.dec),
    x2 = qmul(x, x),
    A = N(q.a);
  const sub = `a×${powMx(x, q.dec)}`;
  b.add(eq(`#c{${N(y)}}`, sub), {
    label: 'x と y の値を入れる',
    goal: '分かっている1組の値を、式に入れる',
    desc: `$x$ の所に $#b{${N(x)}}$、$y$ の所に $#c{${N(y)}}$ を入れる`,
    fig: o.put,
    fresh: true,
    why: why(
      'なぜ、1組の値だけで式が決まるの？',
      '分からないのは $a$ **1つだけ**。1組の値を入れると、$a$ だけの方程式になるので、$a$ が求まる。',
      [{ lines: [eq('y', 'ax^2'), eq(`#c{${N(y)}}`, sub)], note: `${o.point ? 'グラフが点を通るとは、その点の $x$ と $y$ を入れると、式が成り立つこと' : '$x$ と $y$ のきまりは、どの組の値でも成り立つ'}` }],
      '$x$ と $y$ を、逆に入れないように気をつけよう。',
    ),
    quiz: chooseVal('値を入れた式は、どれ？', `$${noPen(`${N(y)}=${sub}`)}$`, [
      [`$${N(y)}=a×${fac(x, q.dec)}$`, '$y=ax^2$ だから、$x$ は2乗するよ'],
      [`$${N(x)}=a×${noPen(powMx(y, q.dec))}$`, '$x$ と $y$ に入れる数が、入れかわっているよ'],
      x.n < 0 && !qeq(x2, Q1) && [`$${N(y)}=a×(-${noPen(powMx(qneg(x), q.dec))})$`, '$x$ は負の数だね。かっこに入れて、まるごと2乗しよう'],
      !qeq(x, Q(2)) && !qeq(x, Q(-2)) && [`$${N(y)}=a×${fac(x, q.dec)}×2$`, '2乗は「2をかける」ではなく「同じ数を2回かける」だよ'],
    ]),
  });
  b.group({
    label: 'a を求める',
    goal: '方程式を解いて、$a$ を求める',
    desc: `$a=#a{${A}}$ になる`,
    quiz: chooseVal('$a$ の値は？', `$a=${A}$`, [
      [`$a=${N(qdiv(y, x))}$`, '$x$ を2乗してから、わったかな'],
      x.n < 0 && [`$a=${N(qneg(q.a))}$`, '負の数を2乗すると、正の数になるよ'],
      !qeq(x2, Q1) && [`$a=${N(qdiv(x2, y))}$`, 'わる数と、わられる数が、逆になっているよ'],
      [`$a=${N(qdiv(y, qmul(x, Q(2))))}$`, '2乗は、2をかけることではないよ'],
      [`$a=${N(qneg(q.a))}$`, '符号を、もう一度たしかめよう'],
    ]),
  });
  if (qeq(x2, Q1)) {
    b.step(eq(`#c{${N(y)}}`, 'a'), { label: '2乗を計算する', desc: `$${noPen(powMx(x, q.dec))}=1$ だから、右辺は $a$ だけになる`, ...(x.n < 0 ? { why: whyNegSq(x, q.dec) } : {}) });
    b.step(eq('a', `#a{${A}}`), { label: '左右を入れかえる', desc: '$a$ を左に書く', fig: o.end });
    return;
  }
  const side = (l: string): string => coefMx(x2, l, true, q.dec);
  b.step(eq(`#c{${N(y)}}`, side('a')), { label: '2乗を計算する', desc: `$${noPen(powMx(x, q.dec))}=${N(x2)}$。数を $a$ の前に書く`, ...(x.n < 0 ? { why: whyNegSq(x, q.dec) } : {}) });
  b.step(eq(side('a'), `#c{${N(y)}}`), { label: '左右を入れかえる', desc: '$a$ のあるほうを、左に書く' });
  const whole = x2.d === 1 && y.d === 1;
  const over = whole ? `[${N(y)}/${N(x2)}]` : `${N(y)}÷${N(x2)}`;
  if (over !== A) b.step(eq('a', over), { label: `両辺を ${alt(N(x2))} でわる`, desc: `$a$ についている $${N(x2)}$ をなくす` });
  b.step(eq('a', `#a{${A}}`), { label: over !== A ? '計算する' : `両辺を ${alt(N(x2))} でわる`, desc: over !== A ? `比例定数は $#a{${A}}$` : `$a$ についている $${N(x2)}$ をなくす`, fig: o.end });
}
/** 式を書く手 */
export function writeEq(b: Builder, q: Sq, fig?: Scene, w?: Why): void {
  b.add(eq('y', sqPen(q)), {
    label: '式を書く',
    goal: '求めた $a$ を、$y=ax^2$ にもどす',
    desc: `$a$ の所に $#a{${nMx(q.a, q.dec)}}$ を入れると、式ができる`,
    fig,
    fresh: true,
    ...(w ? { why: w } : {}),
    quiz: chooseVal('$y$ を $x$ の式で表すと？', `$y=${sqMx(q)}$`, [
      [`$y=${coefMx(q.a, 'x', true, q.dec)}$`, '$x$ の2乗に比例する式は、どんな形だったかな'],
      [`$y=${sqMx({ ...q, a: qneg(q.a) })}$`, '$a$ の符号を、もう一度見よう'],
      [`$y=x^2${q.a.n < 0 ? '' : '+'}${nMx(q.a, q.dec)}$`, '$a$ は、$x^2$ に**かける**数だよ'],
    ]),
  });
}
/** ax²＝y を解いたときの x（正のほう）の記法。√ が残ることもある */
export const rootMx = (k: Rat, dec: boolean = false): string => {
  const r = quadOf(1, 0, qneg(k));
  return r.n === 1 ? nMx(r.c, dec) : r.xs[r.xs.length - 1];
};
/** y の値から x を求める手（まとまりの中で使う）。ax²＝y → x²＝… → x＝±… */
export function putY(b: Builder, q: Sq, y: Rat, figs: { put?: Scene; end?: Scene; v?: string } = {}): string {
  const N = num(q.dec),
    v = figs.v ?? 'x',
    k = qdiv(y, q.a),
    r = rootMx(k, q.dec);
  const left = noPen(sqMx(q)).replace('x', v);
  b.step(eq(`#c{${N(y)}}`, sqPen(q).replace('x', v)), { label: 'y に数を入れる', desc: `$y$ の所に $#c{${N(y)}}$ を入れる`, fig: figs.put });
  b.step(eq(sqPen(q).replace('x', v), `#c{${N(y)}}`), { label: '左右を入れかえる', desc: `$${v}$ のあるほうを、左に書く` });
  if (left !== `${v}^2`) b.step(eq(`${v}^2`, N(k)), { label: `${v}² だけにする`, desc: qeq(q.a, Q(-1)) ? '両辺に $-1$ をかける' : q.a.d > 1 && Math.abs(q.a.n) === 1 && !q.dec ? `両辺に $${nMx(qdiv(Q1, q.a))}$ をかける` : `両辺を $${N(q.a)}$ でわる` });
  b.step(eq(v, k.n ? `±${r}` : '0'), { label: '平方根を求める', desc: k.n ? `2乗して $${N(k)}$ になる数は、正と負の**2つ**ある` : '2乗して $0$ になる数は、$0$ だけ', fig: figs.end, ...(k.n ? { why: whyPM(k, v) } : {}) });
  return r;
}
/** y＝c から x を求める問いの、選択肢 */
export function xQuiz(q: Sq, y: Rat, v: string = 'x'): Quiz[] {
  const k = qdiv(y, q.a),
    r = rootMx(k, q.dec),
    N = num(q.dec);
  if (!k.n) return [];
  return chooseVal(`$${v}$ の値は？`, `$${v}=${r}$、$${v}=-${r}$`, [
    [`$${v}=${r}$ だけ`, '2乗して同じ数になる数は、もう1つあるよ'],
    [`$${v}=${N(k)}$、$${v}=-${N(k)}$`, `それは $${v}^2$ の値。2乗する前の数を考えよう`],
    [`$${v}=${N(qdiv(k, Q(2)))}$、$${v}=-${N(qdiv(k, Q(2)))}$`, '2乗の逆は、2でわることではないよ'],
  ]);
}

/** 変化の割合・平均の速さの速い求め方 a(p+q) */
export const whyShort = (q: Sq, p: Rat, r: Rat): Why => {
  const N = num(q.dec),
    P = N(p),
    R = N(r);
  const plus = r.n < 0 ? `${P}${R}` : `${P}+${R}`;
  return why(
    'もっと速く求める方法はあるの？',
    '$x$ が $p$ から $q$ まで増加するとき、変化の割合は **$a(p+q)$** になる。',
    [
      { lines: [calc0('[aq^2-ap^2/q-p]'), calc('[a(q^2-p^2)/q-p]'), calc('[a(q+p)(q-p)/q-p]'), calc('a(p+q)')], note: '$q^2-p^2=(q+p)(q-p)$ を使うと、$q-p$ が約分できて消える' },
      { lines: ctr(`${qeq(q.a, Q1) ? '' : qeq(q.a, Q(-1)) ? '-' : `${N(q.a)}×`}(${plus})=${N(qmul(q.a, Q(p.n * r.d + r.n * p.d, p.d * r.d)))}`), note: 'この問題の数を入れると、同じ答えになる' },
    ],
    'この式が使えるのは $y=ax^2$ のときだけ。一次関数では、変化の割合はいつも傾き $a$ だよ。',
  );
};

/** グラフを2つに折ると重なる図 */
export function foldFigs(q: Sq, k: number): Scene[] {
  const F = new GFig(q, [k * 2]);
  const xs = [k, k * 2];
  const pts = (n: number): El[] => xs.slice(0, n).flatMap((x, i) => [dotp(`r${i}`, F.p(x), { pen: 'b' }), dotp(`l${i}`, F.p(-x), { pen: 'b' }), seg(`s${i}`, F.p(-x), F.p(x), { pen: 'c', dash: true, w: 1.6 })]);
  const ax = seg('ax', [0, F.g.y0], [0, F.g.y1], { pen: 'e', w: 3, o: 0.5 });
  return [1, 2].map((n) => F.scene([F.curve(), ax, ...pts(n)], `${altSq(q)} のグラフ。y 軸から左右に同じだけはなれた点は、同じ高さ`));
}
export const whySym = (q: Sq, k: number = 1): Why => {
  const N = num(q.dec),
    y = N(yAt(q, k));
  return why(
    'なぜ、左右が同じ形になるの？',
    '$x$ が $1$ と $-1$ のように、**符号だけちがう**とき、$x^2$ は同じ数。だから $y$ も同じ高さになる。',
    [{ lines: [eq('y', `${noPen(subMx(q, k))}=${y}`), eq('y', `${noPen(subMx(q, -k))}=${y}`)] }, { play: foldFigs(q, k), note: '$y$ 軸で2つに折ると、ぴったり重なる。これを「$y$ 軸について対称」という' }],
    '$x$ が負の数だからといって、$y$ も反対の符号にはならないよ。',
  );
};

export { calc, calc0, ctr, eq, type Line };
