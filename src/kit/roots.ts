/* √ をふくむ数の計算を、1手ずつ見せる共通の手。どの単元でも、同じ言葉・同じ動き・同じ図で出すために、ここにまとめる。
 * 画面には依存しない。答えだけがほしいとき（途中式が要らないとき）は src/math/radical.ts の rmul・radd などを使う。
 *
 * ---- 使い方 ----
 *
 * 1) 式を、1手ずつ計算する（この計算そのものが目当てのとき）
 *
 *      const b = steps();
 *      const r = new RootCalc(b, '√{12}+√{27}', { quiz: true, fig: true });   // 式は、記法の文字列か、読んだ式（E）
 *      b.start(r.line(true), { label: '問題の式', desc: '…', goal: '…', fig: r.fig() });   // はじめの行は、使う単元が出す
 *      const v = r.run();                 // あとの行をぜんぶ足して、答え（Rad）を返す
 *      return b.done({ answer: `$${r.answer}$`, check: r.check(), doneGoal: '…' });
 *    r.value（答えの値）は、作ったときから読める。r.answer と r.bare()（いまの式の記法）は、run() のあとに読む（前に読むと、はじめの式が返る）。
 *    答えの形を、解く前に使いたいときは finalMx('√{12}+√{27}')（→ '5√{3}'）。
 *    r.moved は、行を1つでも足したか。もうまとめられない式（√30・√2+√3 など）では、行も問いも増えないことがあるので、
 *    問いが1つも無いままになっていないかは、使う単元で b.asked を見る。
 *
 * 2) ほかの計算の途中で、√ を1まとまりで片づける（二次方程式・三平方の定理など）
 *
 *      b.add(eq('x', '√{45}'), { … });
 *      foldRoot(b, '√{45}', { line: (m) => eq('x', m), label: '√の中を簡単にする' });         // x=√45 → x=√(3²×5) → x=3√5
 *      foldRoot(b, '[6/√3]', { line: (m) => eq('x', m), label: '分母を有理化する' });          // x=6/√3 → … → x=2√3
 *      foldRoot(b, '[1/2]×6×3√3', { line: (m) => eq('\\S', m), label: '計算する' });
 *    「ふつう」では1行、「こまかく」では1手ずつになる。1手も要らないとき（もう簡単なとき）は、行を足さない。
 *    図形の辺に、いまの長さを書いていきたいときは fig に関数を渡す（RootCalc でも同じ）：
 *      foldRoot(b, '√{45}', { line: (m) => eq('x', m), fig: (now) => triangle({ c: now }) });   // now は '√{3^2×5}' など、いまの式の記法
 *    now は長くなることがある（'[6×√{3}/√{3}×√{3}]' など）。図にそのまま書くときは、mWidth で幅を見て、長いときは x などにする。
 *    自分で開いたまとまりの続きとして計算の行を足すときは、fold: true（新しいまとまりを作らない。問いも足さない）：
 *      b.group({ label: 'xy を計算する', goal: '…', desc: '…' });
 *      const r = new RootCalc(b, '(√5+√2)(√5-√2)', { line: (m) => eq('xy', m), fold: true });
 *      b.step(r.line(true), { label: '…', desc: '…' });
 *      r.run();
 *
 * 3) 解の公式の x=(p±√n)/d を整える（√の中を簡単に → 分子の項ぜんぶと分母を約分）
 *
 *      const r = pmRoot(b, { p: -4, n: 24, d: 2 }, { line: (m) => eq('x', m) });   // (−4±√24)/2 → (−4±2√6)/2 → −2±√6
 *      r.p, r.c, r.n   →  x = p ± c√n（p・c は有理数）。√ が消えるとき（n が 2乗の数）は r.n = 1 で返るので、2つの数に分けるのは使う単元で
 *
 * 4) 外の数を √ の中へ入れる（a√b → √(a²b)）
 *
 *      b.start(ctr('@o{3}√{@i{2}}'), { …, fig: putInFig(3, 2) });                       // はじめの行は使う単元が出す
 *      putIn(b, 3, 2, { quiz: true, fig: true, from: { a: 'o', n: 'i' } });              // 3√2 → √(3²×2) → √(9×2) → √18。from は、はじめの行の部品の id（そこから数が動いて入る）
 *
 * ---- 部品だけを使う ----
 *   「なぜ？」 whyOut（外へ出るわけ）・whyTimes（√a×√b）・whyOver（√a÷√b）・whyRatio（有理化）・whyLike（まとめられるわけ）・whyNotAdd（√a+√b は √(a+b) でない）
 *   図        squareFig（面積 k²m の正方形を k×k に分ける）・lengthFig（√a+√b と √(a+b) の長さくらべ）・ladderFig（素因数分解のはしご）・productFig（展開の、かけ算の表）・putInFig（√の中へ入れる）
 *   数        primes（素因数）・surdMx（c√n の記法。1√n は √n）・finalMx（計算しおわった形の記法）・sameRoot（√ の式どうしが等しいか。choose の5つめに渡せる）・approx（およその値）
 *
 * ---- できること ----
 *   数・√数・√(分数)・√(小数)・√(計算式)、＋ − × ÷、分数、( )、2乗・3乗、展開（分配法則・乗法公式）、分母の有理化。
 *   わり算の約束は教科書と同じ：6÷2√3 は 6÷(2√3)。× を省いて続くものは、ひとまとまりのわる数。
 *   答えは、√の中がいちばん小さい自然数で、分母に √ が無い形。項の順番は、打った式に出てきた順（−1+3√5・2√3+3√2）。
 *   同じ「なぜ？」は、1つの問題で1回だけ出す。1つの問題で何回使っても、id はぶつからない。
 *   1行に入らない式は、項の切れ目で2行に分けて書く（line を渡したときは分けず、その行をとばす）。
 *
 * ---- できないこと（UserError で、やさしく断る） ----
 *   分母に項が2つある式（1/(√3+1)）、√の中の√、文字の入った式、4乗より大きい累乗。
 *
 * ---- 見た目の約束 ----
 *   項が1つの式（かけ算・わり算・有理化）：#a{青} が√の外の数、#b{だいだい} が√の中の数。図は「札」で、同じ数の2つ組が √ の外へ1つ出る。
 *   項がいくつもある式（たし算・ひき算・展開）：√ が同じ項を、同じ色の札にする（1つめ 青、2つめ 緑、3つめ 赤、数だけの項 黄）。図は「帯」か「表」。 */
import { Q, Q1, gcd, lcm, qabs, qadd, qdiv, qmul, qneg, type Rat } from '../core/rational.ts';
import { UserError } from '../core/step.ts';
import { curve, poly, seg, txt, type El, type P2, type Pen, type Scene } from '../figure/scene.ts';
import { evalE, evalQ, expOf, parseE, type E } from '../math/ast.ts';
import { mWidth, mx, plain, type TermKind } from '../math/m.ts';
import { nMx } from '../math/num.ts';
import { rMx, radd, rdiv, req, rmul, rneg, rnum, rq, rroot, rtMx, simpRoot, toRad, type RT, type Rad } from '../math/radical.ts';
import { choose, steps, why, type Builder, type GroupOpt } from './build.ts';
import { calc, calc0, ctr, lineMinWidth, type Line } from './line.ts';
import type { Quiz, Why } from './theme.ts';
import { nodesOf } from './vals.ts';

type Rec = Record<string, string[]>;

/* ==== 数の道具 ==== */

/** 素因数を、小さい順に。1 は [] */
export function primes(n: number): number[] {
  const out: number[] = [];
  let m = n;
  for (let p = 2; p * p <= m; p++)
    while (m % p === 0) {
      out.push(p);
      m /= p;
    }
  if (m > 1) out.push(m);
  return out;
}
const isSq = (n: number): boolean => Number.isInteger(Math.sqrt(n));
/** c√n（c・n は正の整数）の記法。1√n は √n、c√1 は c */
export const surdMx = (c: number, n: number): string => (n === 1 ? String(c) : `${c === 1 ? '' : c}√{${n}}`);
const readR = (s: string): E => parseE(nodesOf(s.replace(/\$/g, '')), { root: true });
/** √ をふくむ式どうしが、見た目はちがっても等しいか（正しい「まちがい」を、選択肢に出さないため） */
export function sameRoot(a: string, b: string): boolean {
  try {
    return Math.abs(evalE(readR(a)) - evalE(readR(b))) < 1e-9;
  } catch {
    return false;
  }
}
/** 計算しおわった形の記法（途中式の最後の行と同じ）。図や文に、答えの形を先に使いたいときに */
export function finalMx(src: string | E): string {
  const b = steps(),
    r = new RootCalc(b, src, {});
  b.start(r.line(true));
  r.run();
  return r.answer;
}
/** およその値（小数第3位まで。整数なら、そのまま） */
export const approx = (v: number): string => (Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : v.toFixed(3)).replace('-', '−');

/* ==== 図 ==== */

/** 図を px のまま書くときの、よこの幅（343 から、左右の余白 20 ずつを引いた長さ） */
const PX = 303;

/** 面積 k²m の正方形を、面積 m の小さい正方形 k×k 個に分けた図。√(k²m) = k√m のわけ。
 *  st：0 小さい正方形1つ、1 k×k にならべる、2 全体を1つの正方形と見る */
export function squareFig(k: number, m: number, st: 0 | 1 | 2 = 2): Scene {
  const u = Math.min(46, 138 / k),
    S = u * k,
    x0 = (PX - S) / 2,
    H = Math.max(S, 60);
  const els: El[] = [];
  const name = surdMx(1, m),
    fits = (v: string): boolean => mWidth(mx(v)) * 14 + 4 < u;
  const lab = u >= 24 && fits(String(m)),
    /* 1ますのはばに √m が入らないときは、まとめて「√m×k」と書く */
    each = u >= 24 && fits(name);
  for (let r = 0; r < k; r++)
    for (let c = 0; c < k; c++) {
      if (st === 0 && (r || c)) continue;
      const x = x0 + c * u,
        y = r * u;
      els.push(poly(`q${r}-${c}`, [[x, y], [x + u, y], [x + u, y + u], [x, y + u]], { pen: 'b', fill: 0.16, w: 1.4, enter: 'fade' }));
      if (lab && k <= 4) els.push(txt(`qt${r}-${c}`, [x + u / 2, y + u / 2], String(m), { pen: 'b', size: 14 }));
    }
  if (st === 2) els.push(poly('Q', [[x0, 0], [x0 + S, 0], [x0 + S, S], [x0, S]], { pen: 'a', w: 3.4 }));
  const cols = st === 0 ? 1 : k;
  for (let c = 0; c < cols; c++) if (each || c === 0) els.push(txt(`s${c}`, [x0 + c * u + (each || cols === 1 ? u / 2 : S / 2), 0], each || cols === 1 ? name : `${name}×${k}`, { pen: 'b', dy: 15, size: 14 }));
  if (st === 2) {
    els.push(txt('L', [x0, S / 2], `√{${k * k * m}}`, { pen: 'a', dx: -10, anchor: 'r', size: 17, bold: true }));
    els.push(txt('A', [x0 + S, S / 2], `面積${k * k * m}`, { pen: 'a', dx: 12, anchor: 'l', size: 15 }));
  }
  return {
    view: { x0: 0, x1: PX, y0: 0, y1: H },
    h: Math.round(H + 14 + 30),
    pad: [14, 20, 30, 20],
    els,
    alt:
      st === 0
        ? `面積 ${m} の正方形。1辺は ${plain(surdMx(1, m))}`
        : `面積 ${m} の正方形を、たて ${k}個、よこ ${k}個ならべた正方形。全体の面積は ${k * k * m}、1辺は ${plain(surdMx(1, m))} の ${k}つ分`,
  };
}

/** √a の帯と √b の帯をつなげた長さと、√(a+b) の帯をくらべる図 */
export function lengthFig(a: number, b: number): Scene {
  const A = Math.sqrt(a),
    B = Math.sqrt(b),
    C = Math.sqrt(a + b),
    u = 236 / (A + B);
  const bar = (id: string, x: number, w: number, y: number, v: string, pen: Pen): El[] => [
    poly(id, [[x, y], [x + w, y], [x + w, y + 26], [x, y + 26]], { pen, fill: 0.18, enter: 'fade' }),
    txt(`${id}t`, [x + w / 2, y + 13], v, { pen, size: 15, bold: true }),
  ];
  const x1 = (A + B) * u,
    x2 = C * u;
  return {
    view: { x0: 0, x1: PX, y0: 0, y1: 92 },
    h: 124,
    pad: [16, 20, 16, 20],
    els: [
      ...bar('a', 0, A * u, 60, `√{${a}}`, 'a'),
      ...bar('b', A * u, B * u, 60, `√{${b}}`, 'c'),
      ...bar('c', 0, x2, 10, `√{${a + b}}`, 'b'),
      seg('e1', [x1, 94], [x1, 0], { dash: true, w: 1.3, pen: 'g', enter: 'fade' }),
      seg('e2', [x2, 44], [x2, 0], { dash: true, w: 1.3, pen: 'g', enter: 'fade' }),
      txt('v1', [x1, 73], approx(A + B), { dx: 9, anchor: 'l', size: 14 }),
      txt('v2', [x1, 23], approx(C), { dx: 9, anchor: 'l', size: 14 }),
      seg('gap', [x2, 23], [x1, 23], { pen: 'e', w: 2, ends: '<>', enter: 'fade' }),
    ],
    alt: `√${a} と √${b} の帯をつなげた長さ（約 ${approx(A + B)}）は、√${a + b} の帯（約 ${approx(C)}）より長い`,
  };
}

/** 素因数分解の、わり算のはしご（すだれ算）。長すぎるときは null */
export function ladderFig(n: number): Scene | null {
  const ps = primes(n);
  if (ps.length < 2 || ps.length > 7) return null;
  const rh = 25,
    H = rh * ps.length,
    x = PX / 2 - 12;
  const els: El[] = [];
  let v = n;
  ps.forEach((p, i) => {
    const y = H - i * rh;
    if (i < ps.length - 1) {
      els.push(txt(`d${i}`, [x - 14, y - 12], String(p), { pen: 'b', size: 15.5, bold: true, anchor: 'r' }));
      els.push(curve(`l${i}`, [[x - 6, y - 1], [x - 6, y - rh + 1.5], [x + 40, y - rh + 1.5]], { w: 1.5, pen: 'g' }));
    }
    els.push(txt(`n${i}`, [x + 34, y - 12], String(v), { size: 15.5, anchor: 'r', ...(i === ps.length - 1 ? { pen: 'b' as Pen, bold: true } : {}) }));
    v /= p;
  });
  return { view: { x0: 0, x1: PX, y0: 0, y1: H }, h: H + 24, pad: [12, 20, 12, 20], els, alt: `${n} を、小さい素数から順にわっていくと、${ps.join('×')} になる` };
}

/* ---- 「札」の図：1つの項を、外の数と√の中の数の札で表す ---- */

/** 札1まい。v は正の整数。tw は、2つ組（v×v）になっているときの、もう1まいの id */
interface Tile {
  id: string;
  v: number;
  tw?: string;
  /** 数でないもの（4²+6² など）を札に書くときの記法 */
  t?: string;
}
/** 外の数の積 × √(中の数の積) */
interface Surd {
  k: 's';
  id: string;
  o: Tile[];
  i: Tile[];
  /** 有理化のためにかけた √（赤で目立たせる） */
  red?: boolean;
}
interface TilePos {
  x: number;
  y: number;
  w: number;
  v: string;
  pen: Pen;
  /** 約分の線を引く札。値は、わったあとの数 */
  cut?: number;
}
interface MSnap {
  k: 'm';
  tiles: Map<string, TilePos>;
  /** √ の記号。x0〜x1 をおおい、y0（下）から y1（上）まで */
  roofs: { id: string; x0: number; x1: number; y0: number; y1: number; pen: Pen }[];
  marks: { id: string; x: number; y: number; v: string }[];
  /** 負の数をかこむ、かっこ */
  pars: { id: string; x: number; y: number; open: boolean }[];
  loops: { id: string; x0: number; x1: number; y: number }[];
  /** 分数の線 */
  bars: { id: string; x0: number; x1: number }[];
  w: number;
  alt: string;
}
const GAP = 0.15,
  LEAD = 0.66,
  TAIL = 0.17,
  OPW = 0.66,
  /** 分数の、分子・分母の高さ（まん中の線から） */
  UP = 0.98;
const tileW = (t: string): number => (t.length < 3 ? 1 : t.length === 3 ? 1.36 : /^\d{4}$/.test(t) ? 1.75 : Math.max(1.7, mWidth(mx(t)) * 0.52 + 0.45));
const real = (ts: readonly Tile[]): Tile[] => ts.filter((t) => t.v !== 1);
const V = (ts: readonly Tile[]): number => ts.reduce((p, t) => p * t.v * (t.tw ? t.v : 1), 1);
/** 値が 1 だけのもの（書かなくてよい） */
const blank = (s: Surd): boolean => !real(s.o).length && !real(s.i).length;

/** 札の前に書く記号。op は × か ÷。neg は、かっこのついた負の数のときの、「−」の id */
type Sign = Map<string, { op: string; neg?: string }>;

/** 札を、左から順に置く。使った幅を返す */
function layDeck(S: readonly Surd[], y: number, key: string, out: MSnap, sign?: Sign): number {
  let x = 0;
  const list = S.filter((s) => !blank(s));
  if (!list.length) {
    out.tiles.set(`one${key}`, { x: 0.5, y, w: 1, v: '1', pen: 'g' });
    return 1;
  }
  const put = (id: string, v: string, pen: Pen): void => {
    const w = tileW(v);
    out.tiles.set(id, { x: x + w / 2, y, w, v, pen });
    x += w + GAP;
  };
  list.forEach((s, n) => {
    const g = sign?.get(s.id);
    if (n) {
      out.marks.push({ id: `${g?.op === '÷' ? 'd' : 'x'}${s.id}`, x: x - GAP + OPW / 2, y, v: g?.op ?? '×' });
      x += OPW - GAP;
    }
    if (g?.neg) {
      out.pars.push({ id: `(${s.id}`, x: x + 0.12, y, open: true });
      out.marks.push({ id: g.neg, x: x + 0.52, y, v: '-' });
      x += 0.82;
    }
    real(s.o).forEach((t) => put(t.id, t.t ?? String(t.v), 'a'));
    const i = real(s.i);
    if (i.length) {
      const x0 = x - GAP * 0.4;
      x += LEAD - GAP * 0.4;
      i.forEach((t) => {
        const l0 = x;
        put(t.id, t.t ?? String(t.v), s.red ? 'e' : t.tw ? 'a' : 'b');
        if (t.tw) {
          put(t.tw, String(t.v), 'a');
          out.loops.push({ id: `lp${t.id}`, x0: l0 - GAP * 0.42, x1: x - GAP * 0.58, y });
          x += GAP * 0.8;
        }
      });
      out.roofs.push({ id: s.id, x0, x1: x - GAP + TAIL, y0: y - 0.62, y1: y + 0.74, pen: s.red ? 'e' : 'k' });
      x += TAIL;
    }
    if (g?.neg) {
      out.pars.push({ id: `)${s.id}`, x: x + 0.1, y, open: false });
      x += 0.26 + GAP;
    }
  });
  return x - GAP;
}
const emptyM = (): MSnap => ({ k: 'm', tiles: new Map(), roofs: [], marks: [], pars: [], loops: [], bars: [], w: 0, alt: '' });
/** 図の部品を、横にずらして足す */
function shift(out: MSnap, p: MSnap, d: number): void {
  p.tiles.forEach((t, id) => out.tiles.set(id, { ...t, x: t.x + d }));
  out.roofs.push(...p.roofs.map((r) => ({ ...r, x0: r.x0 + d, x1: r.x1 + d })));
  out.marks.push(...p.marks.map((r) => ({ ...r, x: r.x + d })));
  out.pars.push(...p.pars.map((r) => ({ ...r, x: r.x + d })));
  out.loops.push(...p.loops.map((r) => ({ ...r, x0: r.x0 + d, x1: r.x1 + d })));
  out.bars.push(...p.bars.map((r) => ({ ...r, x0: r.x0 + d, x1: r.x1 + d })));
}
/** 1段（dn が無いとき）か、分数の2段。左はしを 0 にそろえて置く */
function layStack(up: readonly Surd[], dn: readonly Surd[], key: string): MSnap {
  const out = emptyM();
  const two = dn.some((s) => !blank(s));
  const parts = [up, ...(two ? [dn] : [])].map((S, i) => {
    const p = emptyM();
    p.w = layDeck(S, two ? (i ? -UP : UP) : 0, key + (i ? 'd' : 'u'), p);
    return p;
  });
  out.w = Math.max(...parts.map((p) => p.w)) + (two ? 0.3 : 0);
  for (const p of parts) shift(out, p, (out.w - p.w) / 2);
  if (two) out.bars.push({ id: key + 'bar', x0: 0, x1: out.w });
  return out;
}
/** 札のならび全体。one は √(a/b) の形（分母と分子を、1つの大きい √ でおおう） */
function machine(up: readonly Surd[], dn: readonly Surd[], neg: boolean, one: boolean = false): MSnap {
  const body = emptyM();
  if (one && up[0] && dn[0]) {
    const u = up[0],
      d = dn[0];
    const flat = (s: Surd, i: readonly Tile[]): Surd[] => [{ k: 's', id: s.id + 'n', o: [...i], i: [] }];
    let x = 0;
    if (real(u.o).length || real(d.o).length) {
      const o = layStack([{ ...u, i: [] }], real(d.o).length ? [{ ...d, i: [] }] : [], '');
      shift(body, o, 0);
      x = o.w + 0.1;
    }
    /* √ の中の数は、外の数と同じ置き方をして、色だけ √ の中の色にする */
    const i = layStack(flat(u, u.i), flat(d, d.i), real(d.o).length ? 'in' : '');
    i.tiles.forEach((t) => (t.pen = 'b'));
    shift(body, i, x + LEAD - 0.12);
    body.w = x + LEAD - 0.12 + i.w + TAIL;
    body.roofs.push({ id: u.id, x0: x, x1: body.w, y0: -UP - 0.62, y1: UP + 0.74, pen: 'k' });
  } else Object.assign(body, layStack(up, dn, ''));
  const out = emptyM(),
    sg = neg ? 0.8 : 0;
  shift(out, body, -body.w / 2 + sg / 2);
  if (neg) out.marks.push({ id: 'neg', x: -body.w / 2 - 0.28, y: 0, v: '-' });
  out.w = body.w + sg + 0.1;
  const two = dn.some((s) => !blank(s));
  const say = (S: readonly Surd[]): string => {
    const o = S.flatMap((s) => real(s.o)).map((t) => t.v),
      i = S.flatMap((s) => real(s.i)).flatMap((t) => (t.tw ? [t.v, t.v] : [t.v]));
    return [o.length ? `√の外に ${o.join('、')}` : '', i.length ? `√の中に ${i.join('、')}` : ''].filter(Boolean).join('、') || '1';
  };
  /* √ の中の式を、そのまま書いた札 */
  const raw = up.flatMap((s) => s.i).find((t) => t.t);
  out.alt = raw
    ? `√の中に ${plain(raw.t!)} が入っている`
    : `数の札。${two ? `分子は、${say(up)}。分母は、${say(dn)}` : say(up)}${out.loops.length ? '。同じ数の2つ組が、わくでかこまれている' : ''}`;
  return out;
}

/** 打ったとおりの順に、1列にならべた札（6√10÷2√5 など）。わる数は、次の手で分母へ動く */
function rowOf(S: readonly Surd[], sign: Sign, neg: boolean): MSnap {
  const body = emptyM(),
    out = emptyM(),
    sg = neg ? 0.8 : 0;
  body.w = layDeck(S, 0, '', body, sign);
  shift(out, body, -body.w / 2 + sg / 2);
  if (neg) out.marks.push({ id: 'neg', x: -body.w / 2 - 0.28, y: 0, v: '-' });
  out.w = body.w + sg + 0.1;
  out.alt = `数の札。${S.map((s, i) => {
    const g = sign.get(s.id);
    return `${i ? (g?.op === '÷' ? '÷' : '×') : neg ? '−' : ''}${g?.neg ? '（−' : ''}${plain(`${real(s.o).map((t) => t.v).join('×')}${real(s.i).length ? `√{${V(s.i)}}` : ''}`)}${g?.neg ? '）' : ''}`;
  }).join(' ')} が、横にならんでいる`;
  return out;
}

interface Shot<S> {
  scene: Scene;
  snap: S;
  /** できあがる札の id → もとの札の id（図の中で、分かれたり、まとまったりする動き） */
  link: Rec;
}
const box = (x0: number, y0: number, x1: number, y1: number): P2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** ためておいた札の図を、同じ大きさでいっぺんに仕上げる（1問の中で、札の大きさが変わらないように） */
function buildMachines(shots: readonly Shot<MSnap>[]): void {
  const w = Math.max(...shots.map((s) => s.snap.w)),
    two = shots.some((s) => s.snap.bars.length);
  const u = Math.min(34, PX / w),
    X = PX / u / 2,
    Y = two ? 1.78 : 0.86,
    size = Math.max(9.5, Math.min(17, u * 0.53));
  const tile = (id: string, t: TilePos, o?: number): El[] => [
    poly(`k${id}`, box(t.x - t.w / 2, t.y - 0.5, t.x + t.w / 2, t.y + 0.5), { pen: t.pen, fill: 0.17, w: 1.8, enter: 'fade', ...(o !== undefined ? { o } : {}) }),
    txt(`v${id}`, [t.x, t.y], t.v, { pen: t.pen, size, bold: true, ...(o !== undefined ? { o } : {}) }),
  ];
  shots.forEach(({ scene, snap, link }, n) => {
    const els: El[] = [];
    for (const r of snap.bars) els.push(seg(`g${r.id}`, [r.x0, 0], [r.x1, 0], { w: 2.4 }));
    for (const r of snap.roofs) els.push(curve(`f${r.id}`, [[r.x0, r.y0 + 0.52], [r.x0 + 0.12, r.y0 + 0.6], [r.x0 + 0.27, r.y0], [r.x0 + 0.5, r.y1], [r.x1, r.y1]], { w: 2.4, pen: r.pen }));
    for (const m of snap.marks) els.push(txt(`o${m.id}`, [m.x, m.y], m.v, { size: size + 1 }));
    for (const p of snap.pars) {
      const s = p.open ? 1 : -1;
      els.push(curve(`p${p.id}`, [0.62, 0.42, 0.16, -0.16, -0.42, -0.62].map((v): P2 => [p.x + s * (0.42 * v * v - 0.05), p.y + v]), { w: 2, enter: 'fade' }));
    }
    snap.tiles.forEach((t, id) => {
      els.push(...tile(id, t));
      if (t.cut === undefined) return;
      /* 約分：札に線を引いて、わったあとの数を外に小さく書く。
       * 小さい数の id は、次の図の札（もとの id + r）の数字と同じにする。すると、小さい数がそのまま札に入っていく */
      els.push(seg(`z${id}`, [t.x - t.w / 2 - 0.1, t.y - 0.4], [t.x + t.w / 2 + 0.1, t.y + 0.4], { pen: 'e', w: 2.4 }));
      els.push(txt(`v${id}r`, [t.x, t.y + (t.y < 0 ? -0.8 : 0.8)], String(t.cut), { pen: 'e', size: Math.max(9.5, size * 0.85), bold: true }));
    });
    for (const l of snap.loops) els.push(poly(l.id, box(l.x0, l.y - 0.62, l.x1, l.y + 0.62), { pen: 'a', w: 2.6, hot: true }));
    /* 見えない札を置いて、分かれる・まとまる動きを作る */
    const next = shots[n + 1];
    if (next)
      for (const [to, from] of Object.entries(next.link)) {
        const at = snap.tiles.get(from[0]),
          t = next.snap.tiles.get(to);
        if (from.length === 1 && at && t && !snap.tiles.has(to)) els.push(...tile(to, { ...t, x: at.x, y: at.y }, 0).filter((e) => at.cut === undefined || e.k !== 'txt'));
      }
    const prev = shots[n - 1];
    const put = new Set<string>();
    if (prev)
      for (const [to, from] of Object.entries(link)) {
        const at = snap.tiles.get(to);
        if (!at || (from.length === 1 && !prev.snap.tiles.has(to))) continue;
        for (const f of from) {
          const t = prev.snap.tiles.get(f);
          if (!t || snap.tiles.has(f) || put.has(f)) continue;
          put.add(f);
          els.push(...tile(f, { ...t, x: at.x, y: at.y }, 0));
        }
      }
    Object.assign(scene, { view: { x0: -X, x1: X, y0: -Y, y1: Y }, h: Math.round(2 * Y * u + 24), pad: [12, 20, 12, 20], els, alt: snap.alt } satisfies Scene);
  });
}

/* ---- 「帯」の図：いくつもの項を、長さで表す ---- */

interface Bar {
  id: string;
  row: number;
  x0: number;
  len: number;
  /** 帯の区切りの数（3√2 なら 3） */
  n: number;
  pen: Pen;
  neg: boolean;
  /** 左に書く文字（書かないときは ''） */
  label: string;
  /** 1区切りの中に書く文字 */
  unit: string;
  /** 読みあげるときの、この帯の大きさ（6 や 2√3） */
  say?: string;
}
interface BSnap {
  k: 'b';
  bars: Bar[];
  rows: number;
  alt: string;
}
function buildBars(shots: readonly Shot<BSnap>[]): void {
  const all = shots.flatMap((s) => s.snap.bars);
  const xm = Math.max(...all.map((b) => b.x0 + b.len), 0.01),
    rows = Math.max(...shots.map((s) => s.snap.rows)),
    tall = all.some((b) => b.label.includes('['));
  const size = (b: Bar): number => (!b.label ? 0 : mWidth(mx(b.label)) * 14 <= 96 ? 14 : mWidth(mx(b.label)) * 11 <= 96 ? 11 : 0),
    lab = Math.max(34, ...all.map((b) => (size(b) ? mWidth(mx(b.label)) * size(b) : 0))) + 23,
    rh = tall ? 38 : 31,
    w = 343 - lab - 16,
    u = w / xm;
  /* ますの中の「√3」や「1」は、同じ種類のますぜんぶに書けるときだけ書く（とちゅうのますから字が消えると、ちがう物に見えるので） */
  const many = new Set(all.filter((b) => b.n > 12).map((b) => b.unit));
  for (const { scene, snap } of shots) {
    const els: El[] = [];
    for (const b of snap.bars) {
      const y = -(b.row + 0.5),
        h = tall ? 0.32 : 0.37;
      els.push(poly(`b${b.id}`, box(b.x0, y - h, b.x0 + b.len, y + h), { pen: b.pen, fill: b.neg ? 0.03 : 0.2, dash: b.neg, w: 1.9, enter: 'fade' }));
      const cell = b.len / b.n;
      if (b.n > 1 && b.n <= 24) for (let j = 1; j < b.n; j++) els.push(seg(`c${b.id}-${j}`, [b.x0 + cell * j, y - h], [b.x0 + cell * j, y + h], { pen: b.pen, w: 1.4 }));
      if (b.unit && !many.has(b.unit) && cell * u >= mWidth(mx(b.unit)) * 12.5 + 3) for (let j = 0; j < b.n; j++) els.push(txt(`u${b.id}-${j}`, [b.x0 + cell * (j + 0.5), y], b.unit, { pen: b.pen, size: 12.5 }));
      if (size(b)) els.push(txt(`l${b.id}`, [0, y], b.label, { pen: b.pen, size: size(b), anchor: 'r', dx: -9, bold: true }));
    }
    els.push(seg('zero', [0, 0], [0, -snap.rows], { w: 1.6, pen: 'g', enter: 'none' }));
    Object.assign(scene, { view: { x0: 0, x1: xm, y0: -rows, y1: 0 }, stretch: true, h: Math.round(rows * rh + 18), pad: [9, 16, 9, lab], els, alt: snap.alt } satisfies Scene);
  }
}

/* ---- 「表」の図：かっこどうしのかけ算 ---- */

interface Side {
  t: string;
  v: number;
}
interface Cell {
  t: string;
  pen: Pen;
  neg: boolean;
  dim?: boolean;
  hot?: boolean;
}
interface TSnap {
  k: 't';
  rows: Side[];
  cols: Side[];
  cell: (Cell | null)[][];
  alt: string;
}
/** 長さに合わせて分ける。せますぎると字が入らないので、いちばん小さいものにも場所をのこす */
function share(vs: readonly number[], total: number, least: number): number[] {
  const s = vs.reduce((a, b) => a + Math.abs(b), 0) || 1;
  const w = vs.map((v) => Math.max(least, (Math.abs(v) / s) * total));
  const over = w.reduce((a, b) => a + b, 0);
  return w.map((x) => (x * total) / over);
}
function buildTables(shots: readonly Shot<TSnap>[]): void {
  const nr = Math.max(...shots.map((s) => s.snap.rows.length)),
    H = nr === 1 ? 50 : nr === 2 ? 100 : 124,
    size = 14.5;
  const left = Math.max(40, ...shots.flatMap((s) => s.snap.rows.map((r) => mWidth(mx(r.t)) * 15 + 16)));
  const W = PX - left - 6;
  for (const { scene, snap } of shots) {
    const cw = share(snap.cols.map((c) => c.v), W, snap.cols.length > 2 ? 62 : 74),
      rh = share(snap.rows.map((r) => r.v), snap.rows.length === 1 ? 50 : H, 34);
    const els: El[] = [];
    let y = H;
    snap.rows.forEach((r, i) => {
      let x = left;
      snap.cols.forEach((c, j) => {
        const e = snap.cell[i]?.[j] ?? null;
        els.push(poly(`t${i}-${j}`, box(x, y - rh[i], x + cw[j], y), { pen: e ? e.pen : 'g', fill: e && !e.dim ? 0.17 : 0.03, w: 1.6, ...(e?.hot ? { hot: true } : {}), ...(e?.dim ? { o: 0.45 } : {}), enter: 'fade' }));
        /* ますに入らない長さの式は、計算して短くなるまで書かない */
        const w = e ? mWidth(mx(e.t)) : 0,
          z = w * size <= cw[j] - 6 ? size : w * 11.5 <= cw[j] - 4 ? 11.5 : 0;
        if (e && z) els.push(txt(`e${i}-${j}`, [x + cw[j] / 2, y - rh[i] / 2], e.t, { pen: e.pen, size: z, bold: true, ...(e.dim ? { o: 0.55 } : {}) }));
        if (!i) els.push(txt(`h${j}`, [x + cw[j] / 2, y], c.t, { dy: -14, size: 15 }));
        x += cw[j];
      });
      els.push(txt(`g${i}`, [left, y - rh[i] / 2], r.t, { dx: -9, anchor: 'r', size: 15 }));
      y -= rh[i];
    });
    const top = snap.cols.some((c) => c.t.includes('[')) ? 38 : 28;
    Object.assign(scene, { view: { x0: 0, x1: PX, y0: 0, y1: H }, h: H + top + 10, pad: [top, 20, 10, 20], els, alt: snap.alt } satisfies Scene);
  }
}

/* ==== 「なぜ？」 ==== */

/** 2つ組が √ の外へ1つ出るわけ（√n = k√m） */
export function whyOut(n: number): Why {
  const { k, m } = simpRoot(n);
  if (n === 1) return why('$√1$ は、いくつ？', '$1$ を2乗すると $1$。だから、$√1=1$。', [{ lines: ctr('1^2=1×1=1') }]);
  if (m === 1)
    return why(
      '√が消えるのは、どんなとき？',
      '√の中が**2乗の数**（1、4、9、16、25…）のとき、√を使わずに表せる。',
      [
        ...(k <= 6 ? [{ fig: squareFig(k, 1), note: `面積が $${n}$ の正方形の1辺は、ちょうど $${k}$` }] : []),
        { lines: ctr(`√{${n}}=√{${k}^2}=${k}`), note: `$${k}$ を2乗すると $${n}$ だから、$√{${n}}$ は $${k}$` },
      ],
      `$√{${n}}$ のままにしない。√をはずして、$${k}$ と書くよ。`,
    );
  return why(
    'なぜ、√の外に出せるの？',
    '$√{a^2×b}=a√b$。**同じ数の2つ組**は、√の外へ**1つ**出る。',
    [
      k <= 6
        ? { play: [squareFig(k, m, 0), squareFig(k, m, 1), squareFig(k, m, 2)], note: `面積 $${m}$ の正方形を $${k}×${k}$ にならべると、面積は $${n}$。1辺の $√{${n}}$ は、$√{${m}}$ の $${k}$ つ分` }
        : { lines: ctr(`√{${n}}=√{${k}^2×${m}}`), note: `$${n}=${k}×${k}×${m}$` },
      { lines: ctr(`√{${n}}=√{${k}^2}×√{${m}}=${k}√{${m}}`), note: `$√{${k}^2}$ は $${k}$ だから、√の外へ出せる` },
    ],
    `2つ組から外へ出るのは、**1つだけ**。$${k * k}√{${m}}$ にはならないよ。`,
  );
}
/** √a×√b=√(ab) のわけ */
export function whyTimes(a: number, b: number): Why {
  return why(
    'なぜ、√の中どうしをかけていいの？',
    '$a$、$b$ が正の数のとき、$√a×√b=√{a×b}$。',
    [
      a === b
        ? { lines: ctr(`√{${a}}×√{${a}}=(√{${a}})^2=${a}`), note: `$√{${a}}$ は「2乗すると $${a}$ になる数」だから` }
        : { lines: [calc0(`(√{${a}}×√{${b}})^2`), calc(`(√{${a}})^2×(√{${b}})^2`), calc(`${a}×${b}=${a * b}`)], note: `2乗すると $${a * b}$ になる正の数だから、$√{${a}}×√{${b}}$ は $√{${a * b}}$` },
      { lines: [ctr('√4×√9=2×3=6'), ctr('√{4×9}=√{36}=6')], note: '√がはずれる数で、たしかめても同じ' },
    ],
    'これは、**かけ算だから**できること。$√2+√3$ を $√5$ にすることは、できないよ。',
  );
}
/** √a÷√b=√(a/b) のわけ。split は、√(a/b) を √a/√b に分けるとき（逆向き） */
export function whyOver(a: number, b: number, split: boolean = false): Why {
  return why(
    split ? '√を、分母と分子に分けていいの？' : 'なぜ、√の中どうしでわっていいの？',
    split ? '$a$、$b$ が正の数のとき、$√{[a/b]}=[√a/√b]$。√は、**分母と分子の両方**につく。' : '$a$、$b$ が正の数のとき、$√a÷√b=[√a/√b]=√{[a/b]}$。',
    [
      { lines: [calc0(`([√{${a}}/√{${b}}])^2`), calc(`[(√{${a}})^2/(√{${b}})^2]`), calc(`[${a}/${b}]`)], note: `2乗すると $[${a}/${b}]$ になる正の数だから、$√{[${a}/${b}]}$ と同じ` },
      { lines: [ctr('√{36}÷√4=6÷2=3'), ctr('√{[36/4]}=√9=3')], note: '√がはずれる数で、たしかめても同じ' },
    ],
    split ? `$[√{${a}}/${b}]$ や $[${a}/√{${b}}]$ ではないよ。√は、両方につける。` : 'わってよいのは、**√の中どうし**と、**外の数どうし**。√の中と外をまぜてわらないこと。',
  );
}
/** 分母の √ をなくすわけ（有理化）。t は、かける √ の中の数 */
export function whyRatio(t: number, before: string, after: string): Why {
  return why(
    'なぜ、分母の√をなくすの？',
    '分母に√の無い形にすることを「**分母を有理化する**」という。分母が整数だと、**およその値**がすぐ分かる。',
    [
      { lines: ctr('[1/√2]=1÷1.414…'), note: '$1.414…$ でわるのは、たいへん' },
      { lines: ctr('[√2/2]=1.414…÷2=0.707…'), note: '$2$ でわるだけなら、すぐできる' },
      { lines: ctr(`${before}=${after}`), note: `この問題では、分母の $√{${t}}$ に $√{${t}}$ をかけて、$${t}$ にする` },
    ],
  );
}
/** 分母と分子に同じ √ をかけてよいわけ */
const whySameRoot = (t: number): Why =>
  why(
    '勝手に√をかけても、いいの？',
    '分母と分子に**同じ数**をかけても、分数の大きさは変わらない。',
    [
      { lines: ctr(`[√{${t}}/√{${t}}]=1`), note: `$[√{${t}}/√{${t}}]$ をかけるのは、$1$ をかけるのと同じ` },
      { lines: ctr(`√{${t}}×√{${t}}=(√{${t}})^2=${t}`), note: '同じ√どうしをかけると、√がとれる' },
    ],
    '分母だけにかけると、ちがう大きさの数になってしまう。**分子にも**わすれずにかけよう。',
  );
/** √が同じ項を、まとめられるわけ */
export function whyLike(n: number, cs: readonly number[]): Why {
  const r = `√{${n}}`;
  const sum = cs.reduce((a, b) => a + b, 0);
  const one = (c: number, i: number): string => (c < 0 ? '-' : i ? '+' : '') + surdMx(Math.abs(c), n);
  const pos = cs.filter((c) => c > 0);
  const ok = pos.length === cs.length && cs.length === 2 && sum <= 9;
  const bar = (st: 0 | 1): Scene => {
    const s: Shot<BSnap> = { scene: { view: { x0: 0, x1: 1, y0: 0, y1: 1 }, els: [], alt: '' }, snap: { k: 'b', rows: 2, bars: [], alt: '' }, link: {} };
    let x = 0;
    s.snap.bars = cs.map((c, i) => {
      const b: Bar = { id: `w${i}`, row: st ? 0 : i, x0: st ? x : 0, len: c, n: c, pen: 'a', neg: false, label: st ? (i ? '' : surdMx(sum, n)) : surdMx(c, n), unit: r };
      x += c;
      return b;
    });
    s.snap.alt = st ? `${plain(r)} の帯が、あわせて ${sum}個` : `${plain(r)} の帯が ${cs[0]}個と、${cs[1]}個`;
    buildBars([s, { ...s, scene: { view: s.scene.view, els: [], alt: '' }, snap: { ...s.snap, bars: [{ id: 'z', row: 1, x0: 0, len: sum, n: 1, pen: 'a', neg: false, label: surdMx(sum, n), unit: '' }] } }]);
    return s.scene;
  };
  return why(
    '√が同じ項は、なぜまとめられるの？',
    `$${r}$ を**1つのまとまり**と見る。分配法則 $a${r}+b${r}=(a+b)${r}$ で、**外の数**だけを計算する。`,
    [
      ...(ok ? [{ play: [bar(0), bar(1)], note: `$${r}$ が何個あるかを、数えている` }] : []),
      { lines: [calc0(cs.map(one).join('')), calc(`(${cs.map((c, i) => (c < 0 ? '-' : i ? '+' : '') + Math.abs(c)).join('')})${r}`), calc(sum === 0 ? '0' : (sum < 0 ? '-' : '') + surdMx(Math.abs(sum), n))], note: '文字の式で $2x+3x=5x$ とするのと、同じ考え方' },
    ],
    cs.some((c) => Math.abs(c) === 1) ? `$${r}$ は、$1${r}$ のこと。外の数は $0$ ではなく $1$ だよ。` : `√の中の数は、たさない。$${r}$ という長さは、変わらないよ。`,
  );
}
/** √a+√b が √(a+b) にならないわけ */
export function whyNotAdd(a: number, b: number): Why {
  return why(
    `√${a}＋√${b} は、√${a + b} にならないの？`,
    'たし算では、√の中どうしをたせない。**√の中がちがう項**は、まとめられずに、そのまま残る。',
    [
      { fig: lengthFig(a, b), note: `つなげた長さと $√{${a + b}}$ は、ちがう長さ` },
      { lines: [ctr('√9+√{16}=3+4=7'), ctr('√{9+16}=√{25}=5')], note: '√がはずれる数でくらべても、同じにならない' },
    ],
    '√の中をまとめてよいのは、かけ算とわり算だけ。',
  );
}

/* ==== 途中式をつくる ==== */

interface Par {
  k: '(';
  id: string;
  a: Item[];
  /** (…)^n */
  n: number;
}
type Fac = Surd | Par;
/** 1つの項：±(up の積)/(dn の積) */
interface Item {
  id: string;
  s: 1 | -1;
  up: Fac[];
  dn: Fac[];
  /** 打ったとおりの形。1手でも進めたら消す */
  src?: E;
  /** 先頭でも + を書く */
  plus?: boolean;
  /** かっこの中の − の個数。符号を決める手で 0 になる */
  neg: number;
  /** √(a/b)（1つの√の中の分数）の形で書く */
  one?: boolean;
  /** 打った式にある √(a/b) の、[a, b] */
  fr?: [number, number][];
  /** 約分の線：札の id → わったあとの数 */
  cut?: Record<string, number>;
  /** (2+3)√3 のように、外の数のたし算を見せる形 */
  bundle?: Item[];
  zero?: boolean;
  /** 展開の表の、どのますか */
  cells?: [number, number][];
}
/** 表の見出し。name は、いまの式での書き方（√12 など）。無ければ、いちばん簡単な形 */
interface Head extends RT {
  name?: string;
}
/** 計算する前の、項の形。pow は (k√n)² の [k, n]、o・i は √ の外の数と中の数のならび */
interface Shape {
  pow?: [number, number];
  o: number[];
  i: number[];
}
/** 書き方：id と色をつけるか（画面の行）、つけないか（選択肢・文章） */
interface Mode {
  id: boolean;
  tint: boolean;
}
const BARE: Mode = { id: false, tint: false };

export interface RootOpt {
  /** やってみるの問いをつける */
  quiz?: boolean;
  /** 図をつける。true なら、この部品の図（札・帯・表）。はじめの行に r.fig() をわたすこと。
   *  自分の図を出したいときは関数を渡す（図形の辺に、いまの長さを書くときなど）。now は、いまの式の記法（色も id も無い）、i は何行目か（はじめの行が 0） */
  fig?: boolean | ((now: string, i: number) => Scene);
  /** 1行の置き方。省くと、はじめの行は calc0、あとの行は calc（左に =） */
  line?: (mx: string, first: boolean) => Line;
  /** id の前につける文字（省くと、同じ問題で2回使っても、ぶつからない文字にする） */
  pre?: string;
  /** 1つの √ を簡単にするとき、素因数分解からていねいに見せる（それが目当ての問題） */
  detail?: boolean;
  /** ぜんぶの手を1まとまりにする（foldRoot が使う）。true なら、新しいまとまりを作らずに、いま開いているまとまりに続ける */
  fold?: GroupOpt | true;
}
interface PutOpt {
  why?: Why;
  merge?: Rec;
  /** 図の札の、分かれる・まとまる動き（省くと merge と同じ） */
  link?: Rec;
  /** 式が変わらなくても、行を出す */
  force?: boolean;
}

/** 符号を先に決めてよいわけ。before → after は、その問題の式 */
const whySign = (before: string, after: string): Why =>
  why(
    '√があるときの符号は？',
    '√のついた数も、かけ算・わり算の符号のきまりは同じ。**負の数が奇数個なら −、偶数個なら ＋**。',
    [{ lines: [calc0(before), calc(after)], note: '符号だけを先に決めると、あとは正の数だけの計算になる' }],
  );
/** ＋・− と ×・÷ がまじった式で、かけ算・わり算を先にするわけ */
const whyOrder: Why = why('どうして、かけ算が先なの？', '＋ や − は、**項のさかい目**。1つ1つの項の中を先に計算してから、たしたり、ひいたりする。', [
  { lines: [calc0('2+3×4'), calc('2+12=14')], note: '前から順に計算して $5×4=20$ とするのは、まちがい' },
]);
const askSign = (what: string, neg: boolean): Quiz[] => choose(`${what}の符号は、どちら？`, neg ? 'マイナス（$-$）' : 'プラス（$+$）', [[neg ? 'プラス（$+$）' : 'マイナス（$-$）', '負の数が、いくつあるかを数えよう']]);

/** 種類のちがう2つの項を、まちがえてまとめた形：√2+√3→√5、2√2+3√5→5√7、2+√3→2√3、2+3√5→5√5 */
const wrongAdd = (x: RT, y: RT): RT => {
  const one = (t: RT): boolean => t.c.n === 1 && t.c.d === 1;
  if (x.n === 1 || y.n === 1) {
    const r = x.n === 1 ? y : x,
      q = x.n === 1 ? x : y;
    return { c: one(r) ? q.c : qadd(q.c, r.c), n: r.n };
  }
  return { c: one(x) && one(y) ? Q1 : qadd(x.c, y.c), n: x.n + y.n };
};
/** 1行の幅の上限（em）。検査の上限（lint.ts の MAX_EM）より、少しせまくする */
const LIM = 23;
const two = (n: number): boolean => n > 1;
const strip = (e: E): E => (e.k === '(' ? strip(e.e) : e);
const list = (ss: readonly string[]): string => [...new Set(ss)].join('、');
const uniq = (ns: readonly number[]): number[] => [...new Set(ns)];

/** その問題で、この部品を何回使ったか。id がぶつかって、関係のない数がすべって動かないように、使うたびに id の前の文字を変える */
const uses = new WeakMap<Builder, number>();
/** 何回目に使っているか。1回目は空、2回目からは番号 */
const turn = (b: Builder): string => {
  const n = uses.get(b) ?? 0;
  uses.set(b, n + 1);
  return n ? String(n) : '';
};
/** その問題で、もう出した「なぜ？」の題。同じ話を、1つの問題の中で2回読ませないため（ほかの単元が foldRoot を何回か使うときも同じ） */
const told = new WeakMap<Builder, Set<string>>();
const tell = (b: Builder, w: Why | undefined): Why | undefined => {
  if (!w) return undefined;
  const set = told.get(b) ?? new Set<string>();
  told.set(b, set);
  if (set.has(w.title)) return undefined;
  /* 1行に入らない式の段は出さない（大きな数を打たれたとき）。中身が何も残らないなら、「なぜ？」ごと出さない */
  const blocks = w.blocks.filter((k) => !('lines' in k) || [k.lines].flat().every((l) => lineMinWidth(l) <= LIM));
  if (!blocks.length) return undefined;
  set.add(w.title);
  return { ...w, blocks };
};

/** √ をふくむ式の計算。使い方はファイルの先頭 */
export class RootCalc {
  private readonly b: Builder;
  private readonly o: RootOpt;
  private readonly pre: string;
  private items: Item[];
  /** 打った式 → √の中の計算をした式 → 小数を分数にした式。最後のものが items のもと */
  private readonly chain: { e: E; label: string; desc: string; why?: Why; link: Rec }[] = [];
  /** 答え */
  readonly value: Rad;
  /** 項が1つだけの式か（札の図・ていねいな手順をつける） */
  readonly solo: boolean;
  /** 図の種類 */
  private readonly kind: 'm' | 'b' | 't' | null;
  private readonly tint: Mode;
  private readonly ids = new WeakMap<E, string>();
  private readonly pars = new WeakMap<E, Par>();
  private readonly look = new Map<number, TermKind>();
  private readonly shots: { scene: Scene; snap: MSnap | BSnap | TSnap; link: Rec }[] = [];
  private seq = 0;
  private prev = '';
  /** はじめの式に√があるか（無ければ、「√が消えて」とは言わない） */
  private readonly rooty: boolean;
  private rows = 0;
  private pend: GroupOpt | null = null;
  private locked = false;
  private opened = false;
  /** 帯の図で、同じ√の帯をつなげて見せる */
  private joined = false;
  /** 帯の図で、まちがえてまとめた数の帯と、長さをくらべて見せる（√2＋√3 と √5） */
  private versus: RT | null = null;
  private tab: { rows: RT[]; cols: RT[]; st: number[][]; dim?: [number, number][] } | null = null;
  private carry: Rec = {};

  constructor(b: Builder, src: E | string, o: RootOpt = {}) {
    this.b = b;
    this.o = o;
    this.pre = o.pre ?? `r${turn(b)}`;
    const e0 = typeof src === 'string' ? readR(src) : src;
    this.chain.push({ e: e0, label: '', desc: '', link: {} });
    this.inner();
    this.decimals();
    const e = this.chain[this.chain.length - 1].e;
    this.items = this.conv(e);
    this.value = this.sumRad(this.items);
    const one = this.items.length === 1 ? this.items[0] : null;
    this.solo = !!one && [...one.up, ...one.dn].every((f) => f.k === 's' || (f.a.length === 1 && this.flat(f.a[0])));
    this.tint = { id: true, tint: this.solo && !!o.fig };
    this.colors();
    this.kind = o.fig === true ? this.figKind() : null;
    this.prev = plain(this.top(this.chain[0].e, BARE));
    this.rooty = this.prev.includes('√');
  }

  /* ---- 打った式を読む ---- */
  private nid(p: string = 't'): string {
    return `${this.pre}${p}${(++this.seq).toString(36)}`;
  }
  private eid(e: E): string {
    let x = this.ids.get(e);
    if (!x) this.ids.set(e, (x = this.nid('e')));
    return x;
  }
  /** 式の一部を入れかえる。変わらなかった所は同じ物を使い、変わった所の外がわには同じ id を引きつぐ（動きがつながるように） */
  private mapE(e: E, f: (x: E) => E | null): E {
    const r = f(e);
    if (r) return r;
    const keep = (n: E): E => {
      this.ids.set(n, this.eid(e));
      return n;
    };
    const go = (x: E): E => this.mapE(x, f);
    switch (e.k) {
      case 'n':
      case 'v':
        return e;
      case '+':
      case '*': {
        const a = (e.a as { e: E }[]).map((t) => ({ ...t, e: go(t.e) }));
        return a.every((t, i) => t.e === e.a[i].e) ? e : keep({ k: e.k, a } as E);
      }
      case '^': {
        const x = go(e.b);
        return x === e.b ? e : keep({ ...e, b: x });
      }
      case '/': {
        const n = go(e.n),
          d = go(e.d);
        return n === e.n && d === e.d ? e : keep({ k: '/', n, d });
      }
      case '(':
      case 'q': {
        const x = go(e.e);
        return x === e.e ? e : keep({ ...e, e: x });
      }
    }
  }
  /** 式の中の数の札の id */
  private leaves(e: E): string[] {
    switch (e.k) {
      case 'n':
        return e.f === 'f' ? [this.eid(e) + 'p', this.eid(e) + 'q'] : [this.eid(e)];
      case 'v':
        return [];
      case '+':
      case '*':
        return (e.a as { e: E }[]).flatMap((t) => this.leaves(t.e));
      case '^':
        return this.leaves(e.b);
      case '/':
        return [...this.leaves(e.n), ...this.leaves(e.d)];
      default:
        return this.leaves(e.e);
    }
  }
  /** √ の中に計算が残っていれば、先に1つの数にする */
  private inner(): void {
    const e0 = this.chain[this.chain.length - 1].e;
    const link: Rec = {},
      done: string[] = [];
    let sum = false;
    const e = this.mapE(e0, (x) => {
      if (x.k !== 'q') return null;
      const y = strip(x.e);
      if (y.k === 'n') return y === x.e ? x : null;
      if (this.hasRoot(y)) throw new UserError('√ の中に √ がある式は、まだあつかえません。√ の中には、数や文字を入れてください');
      const v = evalQ(y);
      if (v.n < 0) throw new UserError('√ の中が負の数になっています。√ の中は、0 以上の数にしてください');
      const lit: E = { k: 'n', v, f: v.d === 1 ? 'i' : 'f', s: nMx(v) };
      this.leaves(lit).forEach((id) => (link[id] = this.leaves(y)));
      if (y.k === '+') sum = true;
      done.push(`$${plainE(y)}=${nMx(v)}$`);
      const q: E = { k: 'q', e: lit };
      this.ids.set(q, this.eid(x));
      return q;
    });
    if (!done.length) return;
    this.chain.push({
      e,
      label: '√の中を計算する',
      desc: list(done),
      link,
      why: why(
        '√の中から、先に計算するの？',
        '√は、かっこと同じはたらきをする。**√の中を1つの数にしてから**、√のことを考える。',
        [{ lines: [ctr('√{9+16}=√{25}=5'), ctr('√9+√{16}=3+4=7')], note: '中を先に計算するのと、√を分けてからたすのとでは、答えがちがう' }],
        sum ? '√の中のたし算を、√ごとに分けることはできないよ。' : undefined,
      ),
    });
  }
  private hasRoot(e: E): boolean {
    switch (e.k) {
      case 'q':
        return true;
      case 'n':
      case 'v':
        return false;
      case '+':
      case '*':
        return (e.a as { e: E }[]).some((t) => this.hasRoot(t.e));
      case '^':
        return this.hasRoot(e.b);
      case '/':
        return this.hasRoot(e.n) || this.hasRoot(e.d);
      default:
        return this.hasRoot(e.e);
    }
  }
  /** 小数を分数にする。√の中の小数は、分母を 100 や 10000（2乗の数）にする */
  private decimals(): void {
    const e0 = this.chain[this.chain.length - 1].e;
    const link: Rec = {},
      done: string[] = [];
    let inRoot = 0;
    const lit = (x: E & { k: 'n' }, root: boolean): E => {
      const k = x.s.length - x.s.indexOf('.') - 1;
      let n = Number(x.s.replace('.', '')),
        d = 10 ** k;
      if (root) {
        if (k % 2) {
          n *= 10;
          d *= 10;
        }
      } else {
        const g = gcd(n, d);
        n /= g;
        d /= g;
      }
      const y: E = { k: 'n', v: Q(n, d), f: 'f', s: `[${n}/${d}]` };
      this.leaves(y).forEach((id) => (link[id] = [this.eid(x)]));
      done.push(`$${x.s}=[${n}/${d}]$`);
      return y;
    };
    const e = this.mapE(e0, (x) => {
      if (x.k === 'q') {
        const y = strip(x.e);
        if (y.k === 'n' && y.f === 'd' && y.v.d !== 1) {
          const q: E = { k: 'q', e: lit(y, true) };
          this.ids.set(q, this.eid(x));
          inRoot++;
          return q;
        }
        return x;
      }
      return x.k === 'n' && x.f === 'd' && x.v.d !== 1 ? lit(x, false) : null;
    });
    if (!done.length) return;
    this.chain.push({
      e,
      label: '小数を分数になおす',
      desc: list(done),
      link,
      why: inRoot
        ? why(
            'なぜ、分母を 100 にするの？',
            '$100=10^2$ だから、$√{100}=10$ と、√がはずせる。小数は、**分母が2乗の数**の分数にすると、うまくいく。',
            [{ lines: [calc0('√{0.03}'), calc('√{[3/100]}'), calc('[√3/√{100}]'), calc('[√3/10]')], note: '分母の√が、はずれた' }],
            '$√{0.03}$ を $[√3/100]$ としないこと。√の中の $100$ が外へ出ると、$10$ になる。',
          )
        : why('小数は、分数になおすの？', '√のついた計算では、**分数のほうが約分しやすい**。', [{ lines: ctr('0.5=[5/10]=[1/2]') }]),
    });
  }

  private conv(e: E): Item[] {
    if (e.k === '+') return e.a.map((t) => this.item(t.e, t.s, !!t.plus));
    return [this.item(e, 1, false)];
  }
  private item(e: E, s: 1 | -1, plus: boolean): Item {
    const it: Item = { id: this.nid('i'), s, up: [], dn: [], neg: 0, src: e, ...(plus ? { plus } : {}) };
    this.walk(it, e, false, false);
    if (it.dn.some((f) => f.k === 's' && [...f.o, ...f.i].some((t) => t.v === 0))) throw new UserError('0 でわることはできません。わる数を、0 でない数にしてください');
    if (it.up.some((f) => f.k === 's' && [...f.o, ...f.i].some((t) => t.v === 0))) it.zero = true;
    return it;
  }
  /** 項の中身を、かける数（up）とわる数（dn）に分ける。glue は「× を省いて、すぐ前の数につづく」 */
  private walk(it: Item, e: E, inv: boolean, glue: boolean): void {
    const side = inv ? it.dn : it.up,
      other = inv ? it.up : it.dn;
    const num = (S: Fac[], v: number, id: string): void => void S.push({ k: 's', id: id + 's', o: [{ id, v }], i: [] });
    switch (e.k) {
      case 'n': {
        if (e.f === 'f') {
          const [a, d] = ints(e.s);
          num(side, a, this.eid(e) + 'p');
          num(other, d, this.eid(e) + 'q');
        } else num(side, e.v.n, this.eid(e));
        return;
      }
      case 'q': {
        const y = strip(e.e) as E & { k: 'n' };
        const last = side[side.length - 1];
        const put = (S: Fac[], v: number, id: string, rid: string, join: boolean): void => {
          if (v > 1e6) throw new UserError('√ の中の数が大きすぎます。6けたまでにしてください');
          const l = S[S.length - 1];
          if (join && l && l.k === 's' && !l.i.length) {
            l.i = [{ id, v }];
            l.id = rid;
          } else S.push({ k: 's', id: rid, o: [], i: [{ id, v }] });
        };
        if (y.f === 'f') {
          const [a, d] = ints(y.s);
          it.one = true;
          (it.fr ??= []).push(inv ? [d, a] : [a, d]);
          put(side, a, this.eid(y) + 'p', this.eid(e), glue && last?.k === 's');
          put(other, d, this.eid(y) + 'q', this.eid(e) + 'z', false);
        } else put(side, y.v.n, this.eid(y), this.eid(e), glue);
        return;
      }
      case '(': {
        const x = strip(e);
        if (x.k === '+' && x.a.length > 1) this.push(side, e, x, 1);
        else if (x.k === '+') {
          if (x.a[0].s < 0) it.neg++;
          this.walk(it, x.a[0].e, inv, false);
        } else this.walk(it, x, inv, false);
        return;
      }
      case '+':
        /* 分数の分子などの、かっこの無い和 */
        if (e.a.length > 1) this.push(side, e, e, 1);
        else {
          if (e.a[0].s < 0) it.neg++;
          this.walk(it, e.a[0].e, inv, false);
        }
        return;
      case '*': {
        /* ÷ のあとに × を省いて続くものは、ひとまとまりのわる数（6÷2√3 は 6÷(2√3)） */
        let div = false;
        e.a.forEach((f, i) => {
          if (f.o) div = f.o === '/';
          this.walk(it, f.e, inv !== div, i > 0 && f.o === '');
        });
        return;
      }
      case '/':
        this.walk(it, e.n, inv, false);
        this.walk(it, e.d, !inv, false);
        return;
      case '^':
        this.push(side, e, strip(e.b), expOf(e.n, 4));
        return;
      case 'v':
        throw new UserError('ここには、文字の入らない式を入れてください');
    }
  }
  private push(side: Fac[], key: E, body: E, n: number): void {
    const p: Par = { k: '(', id: this.eid(key) + 'p', a: this.conv(body), n };
    if (n > 3 && p.a.length > 1) throw new UserError('かっこの累乗は、3乗までにしてください');
    this.pars.set(key, p);
    side.push(p);
  }

  /* ---- 値 ---- */
  private sumRad(a: readonly Item[]): Rad {
    return a.reduce<Rad>((s, t) => radd(s, this.itemRad(t)), []);
  }
  private itemRad(it: Item): Rad {
    if (it.zero) return [];
    if (it.bundle) return this.sumRad(it.bundle);
    let r: Rad = rq(1);
    for (const f of it.up) r = rmul(r, this.facRad(f));
    for (const f of it.dn) {
      const d = this.facRad(f);
      if (!d.length) throw new UserError('0 でわることはできません。わる数を、0 でない数にしてください');
      if (d.length > 1) throw new UserError('分母が √3＋1 のように2つの項の計算は、高校で習います。分母の項が1つの式を入れてください');
      r = rdiv(r, d);
    }
    return it.s * (-1) ** it.neg < 0 ? rneg(r) : r;
  }
  /** かけている数・かっこ1つの値 */
  private facRad(f: Fac): Rad {
    if (f.k === 's') return rroot(V(f.i), V(f.o));
    const x = this.sumRad(f.a);
    let y: Rad = rq(1);
    for (let i = 0; i < f.n; i++) y = rmul(y, x);
    return y;
  }
  /** まとめる前の、1つ1つの項（色を決めるために、消える項もふくめて数える） */
  private parts(it: Item): RT[] {
    if (it.zero) return [];
    if (it.bundle) return it.bundle.flatMap((x) => this.parts(x));
    const mul = (a: RT[], b: RT[]): RT[] =>
      a.flatMap((x) =>
        b.map((y) => {
          const { k, m } = simpRoot(x.n * y.n);
          return { c: qmul(qmul(x.c, y.c), Q(k)), n: m };
        }),
      );
    let r: RT[] = [{ c: Q(it.s * (-1) ** it.neg), n: 1 }];
    for (const f of it.up) {
      const x = f.k === 's' ? [...rroot(V(f.i), V(f.o))] : f.a.flatMap((t) => this.parts(t));
      for (let i = 0; i < (f.k === 's' ? 1 : f.n); i++) if (r.length * x.length < 80) r = mul(r, x);
    }
    const d = it.dn.reduce<Rad>((s, f) => rmul(s, f.k === 's' ? rroot(V(f.i), V(f.o)) : this.sumRad(f.a)), rq(1));
    return d.length === 1 ? r.flatMap((t) => [...rdiv([t], d)]) : r;
  }
  private colors(): void {
    const order: TermKind[] = ['x', 'y', 'z'];
    this.look.set(1, 'c');
    for (const t of this.items.flatMap((x) => this.parts(x))) if (!this.look.has(t.n)) this.look.set(t.n, order.shift() ?? 'b');
  }

  /* ---- 書く ---- */
  /** いまの式の行。はじめの行（問題の式）は first に true */
  line(first: boolean = false): Line {
    return this.wrap(first && !this.rows ? this.top(this.chain[0].e, this.tint) : this.mx(), first);
  }
  private wrap(m: string, first: boolean): Line {
    return this.o.line ? this.o.line(m, first) : first ? calc0(m) : calc(m);
  }
  /** いまの式（id・色つき） */
  mx(): string {
    return this.sum(this.items, this.tint, true);
  }
  /** いまの式（id も色もなし） */
  bare(): string {
    return this.sum(this.items, BARE, true);
  }
  /** 答えの記法 */
  get answer(): string {
    return this.bare();
  }
  /** 打ったままの式を書く（√の中の計算・小数がある式の、はじめの行） */
  private top(e: E, m: Mode): string {
    if (e === this.chain[this.chain.length - 1].e) return this.sum(this.items, m, true);
    const ts = e.k === '+' ? e.a : [{ s: 1 as const, e, plus: false }];
    return ts
      .map((t, i) => {
        const g = t.s < 0 ? '-' : i || t.plus ? '+' : '';
        const body = this.src(t.e, m, false);
        return m.id && !this.solo && i < this.items.length && this.items[i].up.every((f) => f.k === 's') ? `&b@${this.items[i].id}{${t.s < 0 ? '-' : t.plus ? '+' : ''}${body}}` : g + body;
      })
      .join('');
  }
  private src(e: E, m: Mode, root: boolean): string {
    const id = (s: string, x: string): string => {
      const t = m.id ? `@${x}{${s}}` : s;
      return m.tint ? `#${root ? 'b' : 'a'}{${t}}` : t;
    };
    switch (e.k) {
      case 'n': {
        if (e.f !== 'f') return id(e.s, this.eid(e));
        const [a, d] = ints(e.s);
        return `[${id(String(a), this.eid(e) + 'p')}/${id(String(d), this.eid(e) + 'q')}]`;
      }
      case 'v':
        return e.v;
      case 'q': {
        const s = `√{${this.src(strip(e.e), m, true)}}`;
        return m.id ? `@${this.eid(e)}{${s}}` : s;
      }
      case '+': {
        const p = this.pars.get(e);
        if (p) return this.sum(p.a, m, false);
        return e.a.map((t, i) => (t.s < 0 ? '-' : i || t.plus ? '+' : '') + this.src(t.e, m, root)).join('');
      }
      case '*': {
        /* かっこの中が1つの項になったら、2(5√3) ではなく 2×5√3 と書く。÷ のあとの続きだけは、わる数の範囲が変わるので、かっこを残す */
        let was = false,
          div = false;
        return e.a
          .map((t, i) => {
            const p = t.e.k === '(' ? this.pars.get(t.e) : undefined;
            const one = !!p && this.lone(p) && !(div && t.o === '');
            const op = t.o === '*' || (i > 0 && t.o === '' && !div && (one || was)) ? '×' : t.o === '/' ? '÷' : '';
            was = one;
            div = t.o === '/' || (div && t.o === '');
            return op + (p ? (one ? this.only(p, m) : `(${this.sum(p.a, m, false)})`) : this.src(t.e, m, root));
          })
          .join('');
      }
      case '(': {
        const p = this.pars.get(e);
        if (p && this.lone(p)) return this.only(p, m);
        return `(${p ? this.sum(p.a, m, false) : this.src(strip(e), m, root)})`;
      }
      case '/':
        return `[${this.src(e.n, m, root)}/${this.src(e.d, m, root)}]`;
      case '^': {
        const p = this.pars.get(e);
        if (!p || root) return `${this.src(e.b, m, root)}^{${plainE(e.n)}}`;
        return `${e.b.k === '(' ? `(${this.sum(p.a, m, false)})` : this.sum(p.a, m, false)}^{${p.n}}`;
      }
    }
  }
  private tile(t: Tile, m: Mode, cut?: Record<string, number>): string {
    const c = cut?.[t.id];
    const v = c === undefined ? String(t.v) : `~{${t.v}}{${c}}`;
    return (m.id ? `@${t.id}{${v}}` : c === undefined ? v : String(t.v)) + (t.tw ? '^2' : '');
  }
  private ins(i: readonly Tile[], m: Mode, red: boolean, cut?: Record<string, number>): string {
    if (!m.tint) return i.map((t) => this.tile(t, m, cut)).join('×');
    return i.map((t) => `#${red ? 'e' : t.tw ? 'a' : 'b'}{${this.tile(t, m, cut)}}`).join('×');
  }
  private outs(o: readonly Tile[], m: Mode, cut?: Record<string, number>): string {
    const s = o.map((t) => this.tile(t, m, cut)).join('×');
    return m.tint && s ? `#a{${s}}` : s;
  }
  private surd(s: Surd, m: Mode, cut?: Record<string, number>): string {
    const o = real(s.o),
      i = real(s.i);
    const out = this.outs(o, m, cut);
    if (!i.length) return out || (s.o[0] ? this.outs([s.o[0]], m) : s.i[0] ? this.outs([s.i[0]], m) : '1');
    const q = `√{${this.ins(i, m, !!s.red, cut)}}`;
    const r = m.id ? `@${s.id}{${q}}` : q;
    /* 有理化のためにかけた √ は、項がいくつもある式でも赤で見せる（説明の文の √ と同じ色） */
    const R = s.red && m.id ? `#e{${r}}` : r;
    return o.length > 1 ? `${out}×${R}` : out + R;
  }
  private deck(fs: readonly Fac[], m: Mode, cut?: Record<string, number>): string {
    let a = fs.filter((f) => f.k === '(' || !blank(f));
    if (!a.length) a = fs.length ? [fs[0]] : [];
    if (!a.length) return '1';
    return a
      .map((f, i) => {
        const x = f.k === 's' ? this.surd(f, m, cut) : this.parMx(f, m);
        /* 2(5√3) とは書かず、2×5√3 と書く */
        const wide = f.k === '(' && (f.a.length > 1 || (f.n === 1 && !this.lone(f)));
        return (i && !wide ? '×' : '') + x;
      })
      .join('');
  }
  /** かっこの中が1つの項だけになって、もう、かっこの要らない形か */
  private lone(p: Par): boolean {
    return p.a.length === 1 && p.a[0].s > 0 && !p.a[0].dn.length && p.a[0].up.every((f) => f.k === 's' && (p.n === 1 || !real(f.i).length));
  }
  /** かっこをとった、中の1つの項。札にすると × のあとに + が出てしまうので、札にはせず、id だけをつける（動きはつながる） */
  private only(p: Par, m: Mode): string {
    const t = p.a[0],
      s = this.body(t, m);
    return m.id ? `@${t.id}{${s}}` : s;
  }
  private parMx(p: Par, m: Mode): string {
    return `${this.lone(p) ? this.only(p, m) : `(${this.sum(p.a, m, false)})`}${p.n > 1 ? `^{${p.n}}` : ''}`;
  }
  /** 項の中身（符号なし） */
  private body(it: Item, m: Mode): string {
    if (it.zero && !it.src) return '0';
    if (it.src) return this.src(it.src, m, false);
    if (it.bundle) {
      const n = this.rt(it.bundle[0]).n;
      const L = it.bundle.reduce((l, t) => lcm(l, this.den(t)), 1);
      const cs = it.bundle.map((t, i) => (t.s < 0 ? '-' : i ? '+' : '') + String((V(this.o1(t)) * L) / this.den(t))).join('');
      const top = n === 1 ? cs : `(${cs})√{${n}}`;
      return L > 1 ? `[${top}/${L}]` : top;
    }
    if (this.isOne(it)) {
      const u = it.up[0] as Surd,
        d = it.dn[0] as Surd;
      const ou = this.outs(real(u.o), m, it.cut),
        od = this.outs(real(d.o), m, it.cut);
      const q = `√{[${this.ins(real(u.i).length ? real(u.i) : u.i, m, false, it.cut) || '1'}/${this.ins(d.i, m, false, it.cut)}]}`;
      return (od ? `[${ou || '1'}/${od}]` : ou) + (m.id ? `@${u.id}{${q}}` : q);
    }
    const dn = it.dn.filter((f) => f.k === '(' || !blank(f));
    const up = it.up.length === 1 && it.up[0].k === '(' && it.up[0].n === 1 && dn.length ? this.sum(it.up[0].a, m, false) : this.deck(it.up, m, it.cut);
    return dn.length ? `[${up}/${this.deck(dn, m, it.cut)}]` : up;
  }
  private sum(a: readonly Item[], m: Mode, top: boolean, cont: boolean = false): string {
    if (!a.length) return m.id && !this.solo ? '&c{0}' : '0';
    const lone = top && this.solo;
    return a
      .map((t, i) => {
        /* cont は、2行に分けたうしろの行。はじめの項にも + を書く */
        const sg = t.s < 0 ? '-' : i || t.plus || cont ? '+' : '';
        const body = this.body(t, m);
        /* かっこのある項は、札にしない（中の項を札にする） */
        const flat = t.bundle || [...t.up, ...t.dn].every((f) => f.k === 's' || f.a.length === 1);
        if (!m.id || lone || !flat) return sg + body;
        return `&${this.colorOf(t)}@${t.id}{${t.s < 0 ? '-' : (t.plus || cont) && !i ? '+' : ''}${body}}`;
      })
      .join('');
  }
  private colorOf(t: Item): TermKind {
    if (t.zero) return 'c';
    if (t.bundle) return this.look.get(this.rt(t.bundle[0]).n) ?? 'b';
    return this.simple(t, true) ? (this.look.get(this.rt(t).n) ?? 'b') : 'b';
  }

  /** 1つの √ の中の分数として書けるか（√(1/2)×√3 のように、ほかの √ もあるときは、ふつうの分数で書く） */
  private isOne(it: Item): boolean {
    return !!it.one && it.up.length === 1 && it.dn.length === 1;
  }

  /* ---- 項の形をしらべる ---- */
  private flat(it: Item): boolean {
    return [...it.up, ...it.dn].every((f) => f.k === 's');
  }
  private o1(it: Item): Tile[] {
    return it.up.flatMap((f) => (f.k === 's' ? f.o : []));
  }
  private den(it: Item): number {
    return it.dn.reduce((p, f) => p * (f.k === 's' ? V(f.o) : 1), 1);
  }
  private upIn(it: Item): number {
    return it.up.reduce((p, f) => p * (f.k === 's' ? V(f.i) : 1), 1);
  }
  private dnIn(it: Item): number {
    return it.dn.reduce((p, f) => p * (f.k === 's' ? V(f.i) : 1), 1);
  }
  /** これ以上なおす所の無い項か。loose なら、約分・通分のとちゅうの形もよい */
  private simple(it: Item, loose: boolean = false): boolean {
    if (it.zero || it.bundle || it.one || it.neg || !this.flat(it)) return false;
    const up = (it.up as Surd[]).filter((s) => !blank(s)),
      dn = (it.dn as Surd[]).filter((s) => !blank(s));
    if (up.length > 1 || dn.length > 1) return false;
    const u = up[0],
      d = dn[0];
    if (d && (real(d.i).length || real(d.o).length !== 1)) return false;
    if (u && (real(u.o).length > 1 || real(u.i).length > 1 || u.i.some((t) => t.tw) || simpRoot(V(u.i)).k > 1)) return false;
    if (loose) return true;
    if (d && gcd(u ? V(u.o) : 1, V(d.o)) > 1) return false;
    return !it.src || plain(this.src(it.src, BARE, false)) === plain(this.body({ ...it, src: undefined }, BARE));
  }
  private rt(it: Item): RT {
    const r = this.itemRad(it);
    return r.length === 1 ? r[0] : { c: Q(0), n: 1 };
  }
  /** 中身を1手でも変えたら、打ったままの形（src）ではなく、いまの形で書く */
  private touch(it: Item): void {
    delete it.src;
    delete it.plus;
  }

  /* ---- 図 ---- */
  private figKind(): 'm' | 'b' | 't' | null {
    if (this.solo) return primesIn(this.items[0]) <= 16 ? 'm' : null;
    if (this.items.every((t) => this.flat(t) || t.up.every((f) => f.k === 's' || f.a.length === 1))) {
      if (this.items.length > 5 || this.items.some((t) => t.zero)) return null;
      const vs = this.items.map((t) => Math.abs(rnum(this.itemRad(t))));
      return Math.max(...vs) / Math.min(...vs) <= 24 && this.items.every((t) => this.rt(t).c.d <= 12) ? 'b' : null;
    }
    return this.sides() ? 't' : null;
  }
  /** 項の、いまの書き方（√12 は、簡単にするまで √12 のまま）。1つの数でないときは null */
  private nameOf(t: Item): string | null {
    const S = (t.up as Fac[]).filter((f) => f.k === '(' || !blank(f));
    if (t.dn.length || t.bundle || t.zero || S.length !== 1 || S[0].k === '(') return null;
    return `${t.s * (-1) ** t.neg < 0 ? '-' : ''}${surdMx(V(S[0].o), V(S[0].i))}`;
  }
  /** 表にする、かっこどうしのかけ算（1つめに見つかったもの）。
   *  見出しは、いまの書き方にする（まだ簡単にしていない √12 を 2√3 と書くと、次の手の答えが先に見えてしまう） */
  private sides(): { rows: Head[]; cols: Head[] } | null {
    const merge = (a: readonly Item[]): Head[] => {
      const m = new Map<number, { c: Rat; name: string | null }>();
      for (const t of a) {
        const ps = this.parts(t);
        for (const p of ps) {
          const was = m.get(p.n);
          m.set(p.n, { c: qadd(was?.c ?? Q(0), p.c), name: was || ps.length !== 1 ? null : this.nameOf(t) });
        }
      }
      return [...m].filter(([, x]) => x.c.n).map(([n, x]) => ({ n, c: x.c, ...(x.name ? { name: x.name } : {}) }));
    };
    for (const it of this.items) {
      const ps = it.up.filter((f): f is Par => f.k === '(' && merge(f.a).length > 1);
      if (!ps.length) continue;
      const A = merge(ps[0].a);
      if (ps[0].n >= 2) return A.length <= 3 ? { rows: A, cols: A } : null;
      if (ps[1]) {
        const B = merge(ps[1].a);
        return A.length <= 3 && B.length <= 3 ? { rows: A, cols: B } : null;
      }
      const c = it.up.filter((f): f is Surd => f.k === 's' && !blank(f));
      if (!c.length || it.dn.length || A.length > 3) return null;
      const name = c.length === 1 ? `${it.s * (-1) ** it.neg < 0 ? '-' : ''}${surdMx(V(c[0].o), V(c[0].i))}` : null;
      return { rows: c.reduce<Rad>((r, s) => rmul(r, rroot(V(s.i), V(s.o))), rq(it.s * (-1) ** it.neg)).map((r) => ({ ...r, ...(name ? { name } : {}) })), cols: A };
    }
    return null;
  }
  private penOf(n: number): Pen {
    return ({ x: 'a', y: 'c', z: 'e', c: 'b', b: 'k' } as const)[this.look.get(n) ?? 'b'];
  }
  /** いまの図。はじめの行（b.start）にわたす。図の無い式では undefined */
  fig(): Scene | undefined {
    return this.shoot({}, this.rows ? this.chain.length - 1 : 0);
  }
  private shoot(link: Rec, at: number = this.chain.length - 1): Scene | undefined {
    if (typeof this.o.fig === 'function') return this.o.fig(at < this.chain.length - 1 ? this.top(this.chain[at].e, BARE) : this.bare(), this.rows);
    if (!this.kind) return undefined;
    const scene: Scene = { view: { x0: 0, x1: 1, y0: 0, y1: 1 }, els: [], alt: '' };
    this.shots.push({ scene, snap: this.kind === 'm' ? (this.snapRaw(at) ?? this.snapM()) : this.kind === 'b' ? this.snapB() : this.snapT(), link });
    return scene;
  }
  /** √0.03・√(4²+6²) の、まだ計算していない形（√ が1つだけの式のとき） */
  private snapRaw(at: number): MSnap | null {
    if (at >= this.chain.length - 1) return null;
    let e = this.chain[at].e,
      neg = false;
    if (e.k === '+' && e.a.length === 1) {
      neg = e.a[0].s < 0;
      e = e.a[0].e;
    }
    if (e.k !== 'q') return null;
    const y = strip(e.e);
    const t = plainE(y);
    if (t.includes('[')) return null;
    return machine([{ k: 's', id: this.eid(e), o: [], i: [{ id: this.leaves(y)[0], v: 0, t }] }], [], neg);
  }
  private snapM(): MSnap {
    const it = this.items[0];
    const one = (f: Fac): Surd[] => (f.k === 's' ? [f] : Array.from({ length: f.n }, (_, j) => f.a[0].up.map((s) => (j ? ghost(s as Surd, `~${j}`) : (s as Surd)))).flat());
    if (!it || it.zero) return machine([{ k: 's', id: 'z', o: [{ id: 'z0', v: 0 }], i: [] }], [], false);
    const row = this.snapRow(it);
    if (row) return row;
    const m = machine(it.up.flatMap(one), it.dn.flatMap(one), it.s < 0, this.isOne(it));
    for (const [id, v] of Object.entries(it.cut ?? {})) {
      const t = m.tiles.get(id);
      if (t) t.cut = v;
    }
    return m;
  }
  /** まだ手をつけていない、わり算や負の数のある式：札を、書いてある順に横へならべる。
   *  はじめから分数の形にすると、「わる数を分母にまわす」動きが見えないので。長すぎるものと、分数のまじるものは作らない */
  private snapRow(it: Item): MSnap | null {
    const e = it.src && strip(it.src);
    if (!e || e.k !== '*' || it.one || !(it.neg || it.dn.length)) return null;
    const all: Surd[] = [];
    for (const f of [...it.up, ...it.dn]) {
      if (f.k !== 's' || blank(f)) return null;
      all.push(f);
    }
    const S: Surd[] = [],
      sign: Sign = new Map();
    let n = 0;
    for (const f of e.a) {
      const x = strip(f.e);
      if (this.leaves(x).length === 0 || !this.flatE(x)) return null;
      const ids = new Set(this.leaves(x));
      const mine = all.filter((s) => [...s.o, ...s.i].some((t) => ids.has(t.id)) && !S.includes(s));
      const minus = x.k === '+' && x.a[0].s < 0;
      if (mine.length > 1 || (!mine.length && (minus || f.o))) return null;
      /* × を省いて続く数（2√3 の √3）は、前の札と同じかたまりに入っている */
      if (!mine.length) continue;
      if (S.length && !f.o) return null;
      sign.set(mine[0].id, { op: f.o === '/' ? '÷' : '×', ...(minus ? { neg: it.neg === 1 && it.s > 0 ? 'neg' : `neg${++n}` } : {}) });
      S.push(mine[0]);
    }
    if (S.length !== all.length) return null;
    const out = rowOf(S, sign, it.s < 0);
    return out.w <= 12.4 ? out : null;
  }
  /** 分数・累乗・2つ以上の項が入っていない、かけ算だけの式か */
  private flatE(e: E): boolean {
    if (e.k === 'n') return e.f !== 'f';
    if (e.k === 'q') return strip(e.e).k === 'n' && this.flatE(strip(e.e));
    if (e.k === '+') return e.a.length === 1 && this.flatE(strip(e.a[0].e));
    if (e.k === '*') return e.a.every((t) => t.o !== '/' && this.flatE(strip(t.e)));
    return false;
  }
  private snapB(): BSnap {
    const bars: Bar[] = [];
    let row = 0;
    const its = this.items.flatMap((t) => t.bundle ?? [t]);
    const bar = (t: Item, x0: number, r: number, label: string): Bar => {
      const v = this.rt(t),
        ok = this.simple(t, true),
        d = ok ? this.den(t) : 1,
        n = ok ? V(this.o1(t)) : 1;
      return { id: t.id, row: r, x0, len: Math.abs(rnum([v])), n: Math.max(1, n), pen: ok ? this.penOf(v.n) : 'g', neg: v.c.n < 0, label, unit: ok ? (d === 1 ? surdMx(1, v.n) : '') : '', say: plain(this.body(t, BARE)) };
    };
    if (this.versus) {
      let x = 0;
      its.forEach((t, i) => {
        const b = bar(t, x, 0, i ? '' : this.bare());
        /* 数だけの項も、帯の中に数を書く */
        bars.push({ ...b, n: 1, unit: this.body(t, BARE) });
        x += b.len;
      });
      const v = this.versus;
      bars.push({ id: 'vs', row: 1, x0: 0, len: rnum([v]), n: 1, pen: 'g', neg: false, label: rtMx(v), unit: '' });
      return { k: 'b', bars, rows: 2, alt: `${plain(this.bare())} の帯は、${plain(rtMx(v))} の帯と長さがちがう` };
    }
    if (!this.joined)
      its.forEach((t) => {
        if (this.rt(t).c.n !== 0) bars.push(bar(t, 0, row++, (t.s < 0 ? '-' : '') + this.body(t, BARE)));
      });
    else
      for (const n of uniq(its.map((t) => this.rt(t).n))) {
        const g = its.filter((t) => this.rt(t).n === n),
          pos = g.filter((t) => t.s > 0),
          neg = g.filter((t) => t.s < 0);
        const len = (a: Item[]): number => a.reduce((s, t) => s + Math.abs(rnum(this.itemRad(t))), 0);
        const P = len(pos),
          N = len(neg);
        const bun = this.items.find((t) => t.bundle && t.bundle[0] === g[0]);
        /* 集めただけで、まだ計算していない組は、式のまま「2-9」と書く（「1」や「√3」だけだと、大きさをまちがえて書いたように見える）。
         * 長くて入らないときは、√ の種類だけを書く */
        const sum = g.map((t, i) => (t.s < 0 ? '-' : i ? '+' : '') + this.body(t, BARE)).join('');
        const head = bun ? this.body(bun, BARE) : g.length < 2 || mWidth(mx(sum)) * 11 <= 84 ? sum : n > 1 ? surdMx(1, n) : '';
        let x = 0;
        pos.forEach((t, i) => {
          const b = bar(t, x, row, i ? '' : head);
          bars.push(b);
          x += b.len;
        });
        if (pos.length) row++;
        /* ひく分は、たした分の右はしにそろえて、下に置く（重なった所が消える） */
        x = N <= P ? P - N : 0;
        neg.forEach((t, i) => {
          const b = bar(t, x, row, !pos.length && !i ? head : '');
          bars.push(b);
          x += b.len;
        });
        if (neg.length) row++;
      }
    const say = bars.map((b) => `${b.neg ? '点線の' : ''}${b.say ?? plain(b.label)}の帯`);
    return { k: 'b', bars, rows: Math.max(1, row), alt: bars.length ? `長さをくらべる帯。${say.join('、')}` : '帯が全部消えて、0 になった' };
  }
  private snapT(): TSnap {
    if (!this.tab) {
      const s = this.sides();
      if (s) return this.tabSnap(s.rows, s.cols, s.rows.map((r) => (r ? s.cols.map(() => 0) : [])));
      return { k: 't', rows: [], cols: [], cell: [], alt: 'かけ算の表' };
    }
    return this.tabSnap(this.tab.rows, this.tab.cols, this.tab.st, this.tab.dim);
  }
  private tabSnap(rows: Head[], cols: Head[], st: number[][], dim: [number, number][] = []): TSnap {
    const head = (t: Head): string => t.name ?? rtMx(t);
    const side = (t: Head): Side => ({ t: head(t), v: rnum([t]) });
    const par = (t: RT): string => (t.c.n < 0 ? `(${rtMx(t)})` : rtMx(t));
    const cell = rows.map((r, i) =>
      cols.map((c, j): Cell | null => {
        const k = st[i][j];
        if (!k) return null;
        const p = rmul([r], [c])[0];
        const neg = p.c.n < 0,
          raw = r.n * c.n,
          off = dim.some(([a, b]) => a === i && b === j);
        if (k === 1) return { t: r.n === c.n && r.c.n === c.c.n && r.c.d === c.c.d ? (r.n === 1 && r.c.n > 0 ? `${rtMx(r)}^2` : `(${rtMx(r)})^2`) : `${rtMx(r)}×${par(c)}`, pen: 'k', neg };
        const flat = k === 2 && r.c.d === 1 && c.c.d === 1 && !isSq(raw) && raw !== p.n;
        const w = r.c.n * c.c.n;
        return { t: flat ? (w < 0 ? '-' : '') + surdMx(Math.abs(w), raw) : rtMx(p), pen: this.penOf(p.n), neg, ...(off ? { dim: true } : {}), ...(k === 3 && !off ? { hot: false } : {}) };
      }),
    );
    const done = cell.flat().filter((c): c is Cell => !!c);
    return {
      k: 't',
      rows: rows.map(side),
      cols: cols.map(side),
      cell,
      alt: `かけ算の表。たてに ${rows.map((r) => plain(head(r))).join('、')}、よこに ${cols.map((r) => plain(head(r))).join('、')}${done.length ? `。ますの中は ${done.map((c) => plain(c.t)).join('、')}` : ''}`,
    };
  }
  /** ためておいた図を仕上げる */
  private develop(): void {
    if (this.kind === 'm') buildMachines(this.shots as Shot<MSnap>[]);
    else if (this.kind === 'b') buildBars(this.shots as Shot<BSnap>[]);
    else if (this.kind === 't') buildTables(this.shots as Shot<TSnap>[]);
  }

  /* ---- 行とまとまりを足す ---- */
  private put(label: string, desc: string, o: PutOpt = {}): void {
    const link = { ...this.carry, ...(o.link ?? o.merge ?? {}) };
    const bare = plain(this.bare()),
      ln = this.rowsOf();
    if ((bare === this.prev && !o.force) || !ln) {
      this.carry = link;
      return;
    }
    if (this.pend) {
      this.b.group(this.pend);
      this.pend = null;
      this.opened = true;
    }
    this.prev = bare;
    this.rows++;
    this.carry = {};
    const fig = this.shoot(link),
      w = tell(this.b, o.why);
    this.b.step(ln, { label, desc, merge: o.merge ?? {}, ...(w ? { why: w } : {}), ...(fig ? { fig } : {}) });
  }
  /** いまの式の行。長くて入らないときは、項の切れ目で2行に分ける。それでも入らなければ null（その行はとばす） */
  private rowsOf(): Line | Line[] | null {
    const one = this.wrap(this.mx(), false);
    if (lineMinWidth(one) <= LIM) return one;
    if (this.o.line || this.items.length < 2) return null;
    let best: Line[] | null = null,
      w = LIM;
    for (let k = 1; k < this.items.length; k++) {
      const L = [calc(this.sum(this.items.slice(0, k), this.tint, true)), calc0(this.sum(this.items.slice(k), this.tint, true, true))];
      const x = Math.max(...L.map(lineMinWidth));
      if (x <= w) {
        w = x;
        best = L;
      }
    }
    return best;
  }
  /** 手のまとまり。中で行が1つも出なければ、まとまりも作らない */
  private group(o: GroupOpt, fn: () => void, ask?: () => Quiz[]): void {
    if (this.locked) {
      fn();
      return;
    }
    this.pend = o;
    this.locked = true;
    this.opened = false;
    fn();
    this.locked = false;
    this.pend = null;
    if (this.opened && this.o.quiz && ask) this.b.ask(ask());
  }

  /** あとの行をぜんぶ足して、答えを返す */
  run(): Rad {
    if (this.o.fold === true) {
      this.locked = true;
      this.flow();
      this.locked = false;
    } else if (this.o.fold) this.group(this.o.fold, () => this.flow());
    else this.flow();
    if (!req(this.sumRad(this.items), this.value)) throw new Error(`√の計算がおかしい：${plain(this.top(this.chain[0].e, BARE))}`);
    this.develop();
    return this.value;
  }
  /** 行を1つでも足したか */
  get moved(): boolean {
    return this.rows > 0;
  }
  private flow(): void {
    /* √の中の計算・小数 → 分数。items は、ここが終わったあとの形なので、行だけを出す */
    for (let i = 1; i < this.chain.length; i++) {
      const c = this.chain[i];
      const text = plain(this.top(c.e, BARE));
      const ln = this.wrap(this.top(c.e, this.tint), false);
      if (lineMinWidth(ln) > LIM) continue;
      this.group({ label: c.label, goal: c.label.includes('小数') ? '√のついた計算が、しやすい形にする' : '√の中を、1つの数にする', desc: c.desc }, () => {
        if (this.pend) {
          this.b.group(this.pend);
          this.pend = null;
          this.opened = true;
        }
        this.rows++;
        this.prev = text;
        const fig = this.shoot(c.link, i),
          w = tell(this.b, c.why);
        this.b.step(ln, { label: c.label, desc: c.desc, merge: c.link, ...(w ? { why: w } : {}), ...(fig ? { fig } : {}) });
      });
    }
    if (this.solo) this.flowSolo();
    else this.flowSum();
  }

  /* ==== 項が1つだけの式 ==== */
  private flowSolo(): void {
    const it = this.items[0];
    if (it.zero) {
      this.group({ label: '0 をかける', goal: '0 があることに気づく', desc: 'どんな数に 0 をかけても、0 になる' }, () => {
        this.items = [];
        this.put('0 をかける', 'どんな数に 0 をかけても、0 になる', { why: why('0 をかけると、どうなるの？', '$0$ に何をかけても $0$。', [{ lines: ctr('0×√2=0') }]) });
      });
      return;
    }
    this.sign(it);
    if (it.up.some((f) => f.k === '(') || it.dn.some((f) => f.k === '('))
      this.group({ label: '2乗を計算する', goal: '累乗を、先に計算する', desc: '√の数を2乗すると、√がとれる' }, () => this.power(it, false));
    const cut = this.openRoot(it);
    if (it.dn.some((f) => !blank(f as Surd))) this.quotient(it, cut);
    else this.product(it);
    this.settled(it);
    if (this.o.detail && !this.rows) this.noPair(it);
  }
  /** もうこれ以上小さくできない √（√30・√7）を、たしかめて見せる */
  private noPair(it: Item): void {
    const J = (it.up as Surd[]).find((s) => two(V(s.i)));
    if (!J || it.dn.some((f) => !blank(f as Surd))) return;
    const t0 = real(J.i)[0],
      n = t0.v,
      ps = primes(n);
    if (ps.length > 1) {
      const merge: Rec = {};
      J.i = ps.map((p) => {
        const t: Tile = { id: this.nid(), v: p };
        merge[t.id] = [t0.id];
        return t;
      });
      this.touch(it);
      const lad = ladderFig(n),
        d = `$${n}=${ps.join('×')}$`;
      this.group(
        { label: '素因数に分ける', goal: '√の中から、同じ数の2つ組をさがす', desc: d },
        () =>
          this.put('素因数に分ける', d, {
            merge,
            why: why('なぜ、素因数に分けるの？', 'これ以上分けられない数（素数）まで分けると、**同じ数の2つ組**があるかどうかが、はっきり分かる。', [
              ...(lad ? [{ fig: lad, note: '小さい素数から順に、わっていく' }] : []),
              { lines: ctr(d.slice(1, -1)), note: 'わった数と、最後の数をならべると、素因数分解になる' },
            ]),
          }),
        () =>
          choose('√の中に、同じ数の2つ組はある？', '1組も無い', [
            [`$${ps[0]}$ の組がある`, '同じ数が2つならんでいる所が、2つ組だよ'],
            ['ぜんぶ組になっている', '同じ数が2つならんでいる所が、2つ組だよ'],
          ]),
      );
      const m2: Rec = {},
        t: Tile = { id: this.nid(), v: n };
      m2[t.id] = J.i.map((x) => x.id);
      J.i = [t];
      this.touch(it);
      const d2 = '同じ数の2つ組が無いから、√の外へは1つも出せない';
      this.group({ label: 'このままが答え', goal: '外へ出せる数が無いので、もとにもどす', desc: d2 }, () => this.put('このままが答え', d2, { merge: m2, why: whyStay(n) }));
      return;
    }
    const d3 = `$${n}$ は素数。これ以上、分けられない`;
    this.group(
      { label: 'このままが答え', goal: '√の外へ出せる数があるかを見る', desc: d3 },
      () => this.put('このままが答え', d3, { force: true, why: whyStay(n) }),
      () =>
        choose(`$√{${n}}$ は、もっと小さくできる？`, 'できない。このままが答え', [
          [`できる。$${nMx(Q(n, 2))}$ になる`, `$${nMx(Q(n, 2))}$ を2乗しても、$${n}$ にはならないよ`],
          [`できる。$${n}$ になる`, `$${n}$ を2乗すると、$${n * n}$ だよ`],
        ]),
    );
  }
  /** √(a/b) を、分母と分子に分ける。返すのは「分けたばかりなので、もう1つの √ にまとめなおさない」の印 */
  private openRoot(it: Item): boolean {
    if (!it.one) return false;
    const alone = this.isOne(it) && !real((it.up[0] as Surd).o).length && !real((it.dn[0] as Surd).o).length;
    const D = this.dnIn(it);
    if (alone && gcd(this.upIn(it), D) > 1 && !isSq(D)) this.cancelIn(it);
    if (it.one) this.split(it);
    return alone;
  }
  /** 負の数の個数から、符号を先に決める */
  private sign(it: Item): void {
    if (!it.neg) {
      return;
    }
    const n = it.neg + (it.s < 0 ? 1 : 0),
      neg = n % 2 === 1;
    const before = this.bare();
    it.s = neg ? -1 : 1;
    it.neg = 0;
    if (it.src) it.src = this.unsign(it.src);
    delete it.plus;
    const desc = `負の数が ${n}個（${neg ? '奇数個' : '偶数個'}）だから、答えの符号は $${neg ? '-' : '+'}$`;
    this.group(
      { label: '符号を決める', goal: '答えの符号を、先に決める', desc },
      () =>
        this.put('符号を決める', desc, { why: whySign(before, this.bare()) }),
      () => askSign('答え', neg),
    );
  }
  /** (√5-2)×(-3) や (√5-2)÷(-√3)：項が2つ以上のかっこに、負の数をかけたり、負の数でわったりする項。
   *  符号を1つにまとめて、かける数をかっこの前に出す（分配法則が、そのまま使える形にする） */
  private front(L: readonly Item[]): void {
    const N = L.map((t) => t.neg + (t.s < 0 ? 1 : 0)),
      odd = N.map((n) => n % 2 === 1);
    const before = this.bare(),
      t0 = L[0],
      mono = t0.up.filter((f): f is Surd => f.k === 's' && !blank(f)),
      div = t0.dn.some((f) => f.k === '(' || !blank(f));
    const c = L.length === 1 && mono.length === 1 && !div ? `${odd[0] ? '-' : ''}${surdMx(V(mono[0].o), V(mono[0].i))}` : '';
    /* (-√3)(√5-2) は、もう前にあるので、かっこをはずすだけ */
    const lead = t0.up[0].k === 's';
    const label = c ? (lead ? 'かっこをはずす' : 'かける数を前に出す') : '項の符号を決める',
      desc = c
        ? lead
          ? `かける数 $(${c})$ の、かっこをはずす`
          : `$${N[0] - (t0.s < 0 ? 1 : 0) > 0 ? `(-${surdMx(V(mono[0].o), V(mono[0].i))})` : c}$ を、かっこの前に出す。かける順番は、入れかえてもよい`
        : L.length === 1
          ? `負の数が ${N[0]}個（${odd[0] ? '奇数個' : '偶数個'}）だから、項の符号は $${odd[0] ? '-' : '+'}$`
          : '負の数の個数から、項の符号を決める';
    this.group(
      { label, goal: '符号を、1つにまとめる', desc },
      () => {
        L.forEach((t, i) => {
          t.s = odd[i] ? -1 : 1;
          t.neg = 0;
          t.up = [...t.up.filter((f) => f.k === 's'), ...t.up.filter((f) => f.k !== 's')];
          this.touch(t);
        });
        this.put(label, desc, { why: whySign(before, this.bare()) });
      },
      () => askSign('かっこの前', odd[0]),
    );
  }
  /** かけ算の中の (−√2) を √2 にした式 */
  private unsign(e: E): E {
    return this.mapE(e, (x) => {
      if (x.k === '^' || x.k === 'q') return x;
      const y = strip(x);
      if (y.k !== '+') return null;
      return y.a.length === 1 ? this.unsign(y.a[0].e) : x;
    });
  }
  /** √(a/b) を √a/√b に分ける */
  private split(it: Item): void {
    const [a, d] = it.fr?.[0] ?? [V((it.up[0] as Surd).i), this.dnIn(it)];
    const desc = list((it.fr ?? [[a, d]]).map(([x, y]) => `$√{[${x}/${y}]}=[√{${x}}/√{${y}}]$`));
    delete it.one;
    delete it.fr;
    this.touch(it);
    this.group(
      { label: '分母と分子に分ける', goal: '分母の√を、はずせるようにする', desc },
      () => this.put('分母と分子に分ける', desc, { why: whyOver(a, d, true) }),
      () =>
        choose(`$√{[${a}/${d}]}$ と等しいのは、どれ？`, `$[√{${a}}/√{${d}}]$`, [
          [`$[√{${a}}/${d}]$`, '分母にも、√がかかっているよ'],
          [`$[${a}/√{${d}}]$`, '分子にも、√がかかっているよ'],
          [`$[${a}/${d}]$`, '分母にも分子にも、√がかかっているよ'],
        ], undefined, sameRoot),
    );
  }

  /** かけ算だけの項 */
  private product(it: Item): void {
    const S = (): Surd[] => (it.up as Surd[]).filter((s) => !blank(s));
    const root = (): Surd[] => S().filter((s) => two(V(s.i)));
    if (S().length > 1) {
      const N = this.upIn(it),
        can = root().filter((s) => simpRoot(V(s.i)).k > 1);
      /* かけるとちょうど2乗の数になるとき（√3×√12）は、先にかける。そうでなければ、先に簡単にすると数が小さくてすむ */
      if (can.length && root().length > 1 && !(isSq(N) && N <= 144)) this.simp([it], whyFirst(root().map((s) => V(s.i))));
      if (S().length > 1) this.join(it);
    }
    this.settle(it);
  }
  /** 外どうし・中どうしをかけて、1つの √ にする */
  private join(it: Item): void {
    const S = (it.up as Surd[]).filter((s) => !blank(s)),
      R = S.filter((s) => two(V(s.i)));
    const sg = it.s < 0 ? '-' : '';
    const outs = S.flatMap((s) => real(s.o)),
      ins = S.flatMap((s) => real(s.i));
    const J: Surd = { k: 's', id: (R[0] ?? S[0]).id, o: outs, i: ins };
    const merge: Rec = {};
    if (R.length > 1) for (const h of ['h', 'l']) merge[J.id + h] = R.slice(1).map((s) => s.id + h);
    const before = S.map((s) => ({ c: V(s.o), n: V(s.i) }));
    if (R.length < 2) {
      /* √は1つだけ。外の数をかけるだけでよい */
      it.up = [J];
      this.touch(it);
      const n = this.mul(J, 'o');
      if (outs.length < 2) {
        /* 21×√2 → 21√2。かける数は1つなので、× を省いて書くだけ */
        const s = surdMx(V(J.o), V(J.i)),
          d = `$${outs[0] ? `${outs[0].v}×` : ''}√{${V(J.i)}}$ は、× を省いて $${s}$ と書く`;
        this.group({ label: '× を省いて書く', goal: '√の計算の、答えの書き方にする', desc: d }, () =>
          this.put('× を省いて書く', d, {
            merge: { ...merge, ...n },
            why: why('× は、書かなくていいの？', `文字の式で $3×a=3a$ と書くのと同じ。√の前の $×$ は、**省いて書く**約束。`, [{ lines: ctr(`${outs[0]?.v ?? 1}×√{${V(J.i)}}=${s}`), note: `$√{${V(J.i)}}$ が $${outs[0]?.v ?? 1}$ こぶん、という意味` }]),
          }),
        );
        return;
      }
      const desc = `外の数どうしをかける：$${outs.map((t) => t.v).join('×')}=${V(J.o)}$`;
      this.group(
        { label: '外の数をかける', goal: '外の数を、1つにまとめる', desc },
        () => this.put('外の数をかける', desc, { merge: { ...merge, ...n }, why: whyOutside(before) }),
        () => (R.length ? choose('計算すると、どれ？', `$${sg}${surdMx(V(J.o), V(J.i))}$`, [[`$${sg}${surdMx(outs.reduce((s, t) => s + t.v, 0), V(J.i))}$`, '外の数は、たすのではなくかけるよ'], [`$${sg}${outs[0].v}√{${V(J.i) * (outs[1]?.v ?? 1)}}$`, '外の数は、√の中へは入れないよ'], V(J.i) > 1 && [`$${sg}${V(J.o)}$`, `$√{${V(J.i)}}$ を、書きわすれているよ`]], undefined, sameRoot) : []),
      );
      return;
    }
    it.up = [J];
    this.touch(it);
    const same = R.length === 2 && V(R[0].i) === V(R[1].i);
    const label = outs.length > 1 ? '外どうし・中どうし' : '1つの√にまとめる';
    const ia = ins.map((t) => t.v),
      oa = outs.map((t) => t.v);
    const desc = oa.length > 1 ? `外の数 $${oa.join('$、$')}$ と、√の中の数 $${ia.join('$、$')}$ を、それぞれかける` : `√の中の数どうしを、かける：$${ia.join('×')}$`;
    const ok = `${sg}${oa.length ? oa.join('×') + '×' : ''}√{${ia.join('×')}}`;
    this.group(
      { label, goal: outs.length > 1 ? '外の数どうし、√の中どうしを、かける' : '√を1つにまとめる', desc },
      () => this.put(label, desc, { merge, why: outs.length > 1 ? whyOutside(before) : whyTimes(V(R[0].i), V(R[1].i)) }),
      () =>
        choose('かけ算をまとめると、どれ？', `$${ok}$`, [
          [`$${sg}${oa.length ? oa.join('×') + '×' : ''}√{${ia.join('+')}}$`, '√の中の数も、かけ算だよ'],
          oa.length > 1 && [`$${sg}(${oa.join('+')})×√{${ia.join('×')}}$`, '外の数どうしも、かけ算だよ'],
          !same && [`$${sg}${[...oa, ...ia].join('×')}$`, '√の中の数は、√の中のまま。√を消してはいけないよ'],
          [`$${sg}${oa.length ? oa.join('×') + '×' : ''}√{${ia[0]}}$`, '√の中の数も、ぜんぶかけるよ'],
        ], undefined, sameRoot),
    );
  }
  /** 札をかけて1まいにする（外 o・中 i）。まとまる動きを返す */
  private mul(s: Surd, k: 'o' | 'i'): Rec {
    const ts = real(s[k]);
    if (ts.length < 2) return {};
    const t: Tile = { id: this.nid(), v: V(ts) };
    s[k] = [t];
    return { [t.id]: ts.map((x) => x.id) };
  }
  /** √が1つになった項を、いちばん簡単な形まで進める */
  private settle(it: Item): void {
    const J = (it.up as Surd[]).find((s) => two(V(s.i)));
    if (J)
      for (let g = 0; g < 8; g++) {
        const i = real(J.i);
        if (!i.length) break;
        if (i.length > 1) {
          const N = V(i);
          if (pairIn(i)) this.pull(it, J);
          else if (isSq(N)) this.times(it, J);
          else if (simpRoot(N).k > 1) this.search(it, J);
          else break;
          continue;
        }
        const n = i[0].v,
          { k, m } = simpRoot(n);
        if (k === 1) break;
        if (m === 1 || !this.o.detail) this.simp([it]);
        else this.byPrimes(it, J);
      }
    this.total(it);
  }
  /** 外の数・中の数を、それぞれ1つの数にする */
  private total(it: Item): void {
    const S = (it.up as Surd[]).filter((s) => !blank(s));
    if (!S.length) return;
    const J = S[0];
    if (S.length > 1) {
      /* √が消えて、数だけが残ったとき */
      J.o = S.flatMap((s) => real(s.o));
      J.i = S.flatMap((s) => real(s.i));
      it.up = [J];
    }
    const o = real(J.o),
      i = real(J.i);
    if (o.length < 2 && i.length < 2) return;
    const calcs = [o.length > 1 ? `$${o.map((t) => t.v).join('×')}=${V(o)}$` : '', i.length > 1 ? `$${i.map((t) => t.v).join('×')}=${V(i)}$` : ''].filter(Boolean);
    const sg = it.s < 0 ? '-' : '',
      sumO = o.reduce((s, t) => s + t.v, 0),
      sumI = i.reduce((s, t) => s + t.v, 0);
    const merge = { ...this.mul(J, 'o'), ...this.mul(J, 'i') };
    const dn = it.dn.some((f) => !blank(f as Surd));
    this.touch(it);
    const c = V(J.o),
      n = V(J.i);
    this.group(
      { label: i.length > 1 && o.length < 2 ? '√の中を計算する' : o.length > 1 && i.length < 2 ? '外の数をかける' : '計算する', goal: n === 1 ? '1つの数にする' : o.length > 1 && i.length > 1 ? '外の数と√の中の数を、それぞれ1つにする' : o.length > 1 ? '外の数を、1つの数にする' : '√の中を、1つの数にする', desc: calcs.join('、') },
      () => this.put('計算する', calcs.join('、'), { merge, ...(dn ? {} : { why: whyEnd(c, n) }) }),
      () =>
        dn
          ? []
          : choose('計算すると、どれ？', `$${sg}${surdMx(c, n)}$`, [
              o.length > 1 && [`$${sg}${surdMx(sumO, n)}$`, '外の数は、たすのではなくかけるよ'],
              i.length > 1 && [`$${sg}${surdMx(c, sumI)}$`, '√の中の数は、たすのではなくかけるよ'],
              o.length === 1 && i.length > 1 && [`$${sg}${surdMx(1, c * n)}$`, `外の $${c}$ は、√の中へは入れないよ`],
              o.length > 1 && i.length === 1 && [`$${sg}${surdMx(o[0].v, o[1].v * n)}$`, '外の数どうしを、先にかけよう'],
              o.length > 2 && [`$${sg}${surdMx(c / o[o.length - 1].v, n)}$`, 'かける数が、1つぬけているよ'],
              n === 1 && o.length > 1 && [`$${sg}${c + o[0].v}$`, `$${o.map((t) => t.v).join('×')}$ を、もう一度計算してみよう`],
              n > 1 && [`$${sg}${c > 1 ? c : n}$`, c > 1 ? `$√{${n}}$ を、書きわすれているよ` : '√を、書きわすれているよ'],
            ], undefined, sameRoot),
    );
  }
  /** √の中のかけ算が、ちょうど2乗の数になるとき */
  private times(it: Item, J: Surd): void {
    const i = real(J.i),
      N = V(i);
    const merge = this.mul(J, 'i');
    this.touch(it);
    const desc = `$${i.map((t) => t.v).join('×')}=${N}$。$${N}$ は、$${Math.sqrt(N)}$ の2乗`;
    this.group({ label: '√の中を計算する', goal: '√の中を、1つの数にする', desc }, () => this.put('√の中を計算する', desc, { merge }));
  }
  /** 同じ数の2つ組が見えているとき：組にして、外へ出す */
  private pull(it: Item, J: Surd): void {
    const m1 = pairUp(J);
    this.touch(it);
    const pr = J.i.filter((t) => t.tw),
      left = real(J.i.filter((t) => !t.tw));
    const all = !left.length;
    const names = pr.map((t) => `$${t.v}$`).join(' と ');
    const v = pr[0].v;
    const d1 = `√の中に、${names} の2つ組がある`,
      d2 = all ? `$√{${pr.map((t) => `${t.v}^2`).join('×')}}=${pr.map((t) => t.v).join('×')}$。√がとれる` : `2つ組から、${names} が1つ外へ出る。残りは√の中`;
    const o0 = real(J.o).map((t) => t.v);
    const sg = it.s < 0 ? '-' : '';
    const L = left.map((t) => t.v).join('×');
    this.group(
      { label: all ? '√をはずす' : '√の外へ出す', goal: '同じ数の2つ組を、√の外へ出す', desc: d2 },
      () => {
        this.put('2つ組をつくる', d1, { merge: m1 });
        const link = pullOut(J);
        this.put(all ? '√をはずす' : '√の外へ出す', d2, { merge: {}, link, why: whyOut(v * v * (all ? 1 : left.reduce((p, t) => p * t.v, 1))) });
      },
      () => {
        const O = [...o0, ...pr.map((t) => t.v)],
          W = [...o0, ...pr.map((t) => t.v * t.v)];
        const f = (o: number[], i: string): string => `$${sg}${o.join('×')}${i ? `${o.length > 1 ? '×' : ''}√{${i}}` : ''}$`;
        return choose('2つ組を外へ出すと、どれ？', f(O, L), [
          [f(W, L), '外へ出るのは、2つ組につき1つだけだよ'],
          !all && [f(o0.length ? o0 : [1], `${pr.map((t) => t.v).join('×')}×${L}`).replace('$1√', '$√').replace('$-1√', '$-√'), '2つ組は、√の外へ出せるよ'],
          !all && [f(O, ''), '組になっていない数は、√の中に残るよ'],
          [f([...o0, pr[0].v * 2, ...pr.slice(1).map((t) => t.v)], L), '2つ組は、かけ算の組。たした数ではないよ'],
          all && [f(o0, String(pr[0].v)), '同じ数の2つ組だから、√がとれるよ'],
        ], undefined, sameRoot);
      },
    );
  }
  /** √(6×15) のように、かける前に分けて、2つ組をさがす */
  private search(it: Item, J: Surd): void {
    const i = real(J.i),
      comp = i.filter((t) => primes(t.v).length > 1);
    const merge: Rec = {};
    const out: Tile[] = [];
    for (const t of i) {
      const ps = primes(t.v);
      if (ps.length < 2) {
        out.push(t);
        continue;
      }
      for (const p of ps) {
        const n: Tile = { id: this.nid(), v: p };
        merge[n.id] = [t.id];
        out.push(n);
      }
    }
    out.sort((a, b) => a.v - b.v);
    J.i = out;
    this.touch(it);
    const desc = comp.map((t) => `$${t.v}=${primes(t.v).join('×')}$`).join('、');
    const N = V(i);
    this.group(
      { label: '2つ組をさがす', goal: 'かける前に分けて、同じ数の2つ組をさがす', desc },
      () => this.put('素因数に分ける', desc, { merge, why: whySearch(i.map((t) => t.v), N) }),
      () => {
        const c = [...new Set(out.map((t) => t.v))].filter((v) => out.filter((t) => t.v === v).length > 1);
        const rest = [...new Set(out.map((t) => t.v))].filter((v) => !c.includes(v));
        return choose('√の中を素因数に分けると、2つ組になる数はどれ？', `$${c.join('$ と $')}$`, [
          !!rest.length && [`$${rest[rest.length - 1]}$`, 'その数は、1つしか無いよ'],
          rest.length > 1 && [`$${rest[0]}$`, 'その数は、1つしか無いよ'],
          ['2つ組は無い', '素因数に分けて、ならべてみよう'],
        ]);
      },
    );
  }
  /** 1つの √ を、素因数分解からていねいに */
  private byPrimes(it: Item, J: Surd): void {
    const t0 = real(J.i)[0],
      n = t0.v,
      ps = primes(n),
      { k, m } = simpRoot(n);
    const sg = it.s < 0 ? '-' : '';
    const o0 = real(J.o).map((t) => t.v);
    const pre = sg + (o0.length ? o0.join('×') : '');
    const wrap = (s: string): string => `$${pre}${s}$`;
    const merge: Rec = {};
    J.i = ps.map((p) => {
      const t: Tile = { id: this.nid(), v: p };
      merge[t.id] = [t0.id];
      return t;
    });
    this.touch(it);
    const lad = ladderFig(n);
    const drop = (a: number[], i: number): number[] => a.filter((_, j) => j !== i);
    const d1 = `$${n}=${ps.join('×')}$`;
    this.group(
      { label: '素因数に分ける', goal: '√の中から、同じ数の2つ組をさがす', desc: d1 },
      () =>
        this.put('素因数に分ける', d1, {
          merge,
          why: why(
            'なぜ、素因数に分けるの？',
            'これ以上分けられない数（素数）まで分けると、**同じ数の2つ組**が、もれなく見つかる。',
            [
              ...(lad ? [{ fig: lad, note: '小さい素数から順に、わっていく' }] : []),
              { lines: ctr(`${n}=${ps.join('×')}`), note: 'わった数と、最後の数をならべると、素因数分解になる' },
            ],
          ),
        }),
      () =>
        choose(`$${n}$ を素因数分解すると、どれ？`, `$${ps.join('×')}$`, [
          [`$${drop(ps, 0).join('×')}$`, `かけ算をすると、$${n}$ にもどるかな。たしかめてみよう`],
          k > 1 && m > 1 && [`$${k * k}×${m}$`, 'まだ、素数でない数があるよ。もっと分けよう'],
          [`$${[...ps.slice(0, -1), ps[ps.length - 1] === 2 ? 3 : ps[ps.length - 1] === 3 ? 5 : 3].join('×')}$`, `かけ算をすると、$${n}$ にもどるかな。たしかめてみよう`],
        ]),
    );
    /* 2つ組をつくる */
    const m2 = pairUp(J);
    const pr = J.i.filter((t) => t.tw),
      left = J.i.filter((t) => !t.tw);
    const odd = left.find((t) => pr.some((p) => p.v === t.v));
    const cnt = uniq(pr.map((t) => t.v)).map((v) => `$${v}$ の組が ${pr.filter((t) => t.v === v).length}つ`);
    const d2 = `${cnt.join('、')}。${left.length ? `${left.map((t) => `$${t.v}$`).join(' と ')} は、1つずつ残る`.replace('は、1つずつ残る', left.length > 1 ? 'は、1つずつ残る' : 'は、1つ残る') : 'ぜんぶ組になった'}`;
    const pw = (a: readonly Tile[]): string => a.map((t) => (t.tw ? `${t.v}^2` : String(t.v))).join('×');
    this.group(
      { label: '2つ組をつくる', goal: '同じ数を、2つずつ組にする', desc: d2 },
      () =>
        this.put('2つ組をつくる', d2, {
          merge: m2,
          why: odd
            ? why(
                '同じ数が3つあるときは、どうするの？',
                '外へ出られるのは**2つ組**だけ。3つあるときは、2つを組にして、**1つは√の中に残す**。',
                [{ lines: [calc0(`√{${[0, 1, 2].map(() => odd.v).join('×')}}`), calc(`√{${odd.v}^2×${odd.v}}`), calc(`${odd.v}√{${odd.v}}`)], note: '2つ組が1つと、あまりが1つ' }],
              )
            : why(
                'なぜ、2つ組にするの？',
                '√は「**2乗するとその数になる**」数。だから、同じ数が**2つ**そろうと、√がはずれる。',
                [{ lines: ctr(`√{${pr[0].v}×${pr[0].v}}=√{${pr[0].v}^2}=${pr[0].v}`), note: `$${pr[0].v}$ を2乗すると $${pr[0].v * pr[0].v}$ だから` }],
              ),
        }),
      () =>
        choose('√の外へ出せるのは、どの数？', pr.length === ps.length / 2 && pr.length === 1 ? `$${pr[0].v}$ の2つ組` : pr.map((t) => `$${t.v}$ の組`).join(' と '), [
          !!left.length && [`${left.map((t) => `1つだけの $${t.v}$`).join(' と ')}`, '1つだけでは、外へ出られないよ。2つ組をさがそう'],
          ['ぜんぶの数', '2つ組になっていない数は、√の中に残るよ'],
          ['1つも無い', '同じ数が、2つならんでいる所をさがそう'],
        ].filter((_, i) => !(i === 1 && !left.length)) as [string, string][]),
    );
    /* 外へ出す */
    const outN = pr.map((t) => t.v);
    const d3 = `1つの組につき、1つだけ外へ出る`;
    const link = pullOut(J);
    const L = left.map((t) => t.v).join('×');
    const f = (o: readonly (number | string)[]): string => `$${sg}${[...o0, ...o].join('×')}${L ? `${o0.length + o.length > 1 ? '×' : ''}√{${L}}` : ''}$`;
    this.group(
      { label: '√の外へ出す', goal: '2つ組を、√の外へ出す', desc: d3 },
      () => this.put('√の外へ出す', d3, { merge: {}, link, why: whyOut(n) }),
      () =>
        choose('外へ出すと、どれ？', f(outN), [
          [f(outN.map((v) => v * v)), '外へ出るのは、2つ組につき1つだけだよ'],
          outN.length > 1 && [`$${sg}${[...o0, outN[0]].join('×')}√{${[...outN.slice(1).map((v) => `${v}^2`), L].filter(Boolean).join('×')}}$`.replace(/(\d)√/, o0.length ? '$1×√' : '$1√'), 'まだ、√の中に2つ組が残っているよ'],
          !!L && [wrap(`√{${pw(left)}}`).replace(/(\d)√/, '$1√'), '外へ出た数を、書きわすれているよ'],
        ], undefined, sameRoot),
    );
  }

  /** わり算・分数のある項 */
  private quotient(it: Item, cut: boolean = false): void {
    const up = (): Surd[] => (it.up as Surd[]).filter((s) => !blank(s)),
      dn = (): Surd[] => (it.dn as Surd[]).filter((s) => !blank(s));
    /* √1 など、書かなくてよいものは、ここで外しておく */
    if (up().length) it.up = up();
    if (dn().length) it.dn = dn();
    const U = this.upIn(it),
      D = this.dnIn(it),
      sg = it.s < 0 ? '-' : '';
    const div = !!it.src && hasDiv(it.src);
    const pure = up().length === 1 && dn().length === 1 && !real(up()[0].o).length && !real(dn()[0].o).length;
    /* √(30/100) を √30/√100 に分けた直後は、もう1つの √ にまとめなおさない */
    const g = two(U) && two(D) && !cut ? gcd(U, D) : 1;
    if (!div && it.src && g === 1 && plain(this.src(it.src, BARE, false)) !== plain(this.body({ ...it, src: undefined }, BARE))) {
      /* 1/2×√8 のように、分数と √ がはなれている式は、先に1つの分数にする */
      const was = this.body(it, BARE);
      this.touch(it);
      const desc = `$${was}=${this.body(it, BARE)}$`;
      this.group({ label: '1つの分数にする', goal: '分母と分子を、くらべられる形にする', desc }, () => this.put('1つの分数にする', desc, { merge: {}, why: whyOneFrac(was, this.body(it, BARE)) }));
    }
    if (g > 1 && pure) {
      /* √a÷√b=√(a/b) */
      it.one = true;
      this.touch(it);
      const desc = `√の中の数どうしを、わる：$√{${U}}${div ? '÷' : ' を '}√{${D}}$`.replace('$√{' + U + '} を √{' + D + '}$', `$[√{${U}}/√{${D}}]=√{[${U}/${D}]}$`);
      this.group(
        { label: '1つの√にまとめる', goal: '√を1つにまとめて、中を約分する', desc },
        () => this.put('1つの√にまとめる', desc, { merge: {}, why: whyOver(U, D) }),
        () =>
          choose('1つの√にまとめると、どれ？', `$${sg}√{[${U}/${D}]}$`, [
            U > D && [`$${sg}√{${U - D}}$`, 'わり算だから、√の中もわり算にしよう'],
            [`$${sg}√{[${D}/${U}]}$`, 'わる数が、分母になるよ'],
            [`$${sg}[${U}/${D}]$`, '√は、消えずに残るよ'],
          ], undefined, sameRoot),
      );
      this.cancelIn(it);
    } else {
      if (div) {
        const was = this.body(it, BARE);
        this.touch(it);
        const o = dn().find((s) => real(s.o).length && real(s.i).length);
        const desc = `わる数 $${dn().map((s) => surdMx(V(s.o), V(s.i))).join('$、$')}$ を、分母に書く`;
        const N = up().map((s) => surdMx(V(s.o), V(s.i))),
          M = dn().map((s) => surdMx(V(s.o), V(s.i)));
        this.group(
          { label: '分数の形になおす', goal: 'わる数を、分母にまわす', desc },
          () => this.put('分数の形になおす', desc, { merge: {}, why: whyFrac(o ? surdMx(V(o.o), V(o.i)) : null, was, `[${N.join('×') || '1'}/${M.join('×')}]`) }),
          () =>
            choose('分数の形になおすと、どれ？', `$${sg}[${N.join('×') || '1'}/${M.join('×')}]$`, [
              N.length > 1 && [`$${sg}[${N.slice(0, -1).join('×')}/${[...M, N[N.length - 1]].join('×')}]$`, 'かける数は、分子に書くよ'],
              !!o && [`$${sg}[${[...N, `√{${V(o.i)}}`].join('×')}/${V(o.o)}]$`, `$${surdMx(V(o.o), V(o.i))}$ は、ひとまとまりのわる数。どちらも分母だよ`],
              [`$${sg}[${M.join('×')}/${N.join('×') || '1'}]$`, 'わる数が、分母になるよ'],
              N.length === 1 && N[0] !== '1' && [`$${sg}[1/${[...N, ...M].join('×')}]$`, `$${N[0]}$ は、わられる数。分子に書くよ`],
            ], undefined, sameRoot),
        );
      }
      if (g > 1) {
        /* 外どうし・中どうしに分けて、1つの √ にまとめる */
        const a = this.joinSide(it, 'up'),
          d = this.joinSide(it, 'dn');
        it.one = true;
        this.touch(it);
        const ou = real(a.o).map((t) => t.v),
          od = real(d.o).map((t) => t.v);
        const desc = `${od.length ? '外は外どうし。' : ''}√の中の数を、1つの√に集める`;
        this.group(
          { label: '1つの√にまとめる', goal: '√を1つにまとめて、中を約分する', desc },
          () => this.put('1つの√にまとめる', desc, { merge: {}, why: whyOver(U, D) }),
          () =>
            choose('√の中を1つにまとめると、どれ？', `$${this.bare()}$`, [
              [`$${sg}${ou.length ? (od.length ? `[${ou.join('×')}/${od.join('×')}]` : `${ou.join('×')}`) : ''}√{[${V(d.i)}/${real(a.i).map((t) => t.v).join('×')}]}$`, 'わる数が、分母になるよ'],
              real(a.i).length > 1 && [`$${sg}${ou.length ? `${ou.join('×')}` : ''}√{[${real(a.i)[0].v}/${[V(d.i), ...real(a.i).slice(1).map((t) => t.v)].join('×')}]}$`, 'かける数は、分子に書くよ'],
              [`$${sg}${ou.length ? (od.length ? `[${ou.join('×')}/${od.join('×')}]` : `${ou.join('×')}`) : ''}√{${U > D ? U - D : U * D}}$`, `√の中も、わり算だよ。${U > D ? 'ひき算' : 'かけ算'}ではないよ`],
            ], undefined, sameRoot),
        );
        this.cancelIn(it);
      }
    }
    if (it.one) this.split(it);
    /* √の中を簡単に */
    if ([...up(), ...dn()].some((s) => real(s.i).length === 1 && simpRoot(V(s.i)).k > 1)) this.simp([it]);
    const inside = up().find((s) => two(V(s.i)));
    if (inside && (real(inside.i).length > 1 || up().length > 1)) {
      if (up().length > 1) this.joinQuiet(it);
      this.settle(it);
    }
    this.joinDown(it);
    this.multiply(it);
    if (two(this.dnIn(it))) {
      this.reduce(it);
      this.rationalize(it);
      const u = up().find((s) => two(V(s.i)));
      if (u && simpRoot(V(u.i)).k > 1) {
        this.simp([it]);
        this.settle(it);
      }
    }
    this.finishFrac(it);
  }
  /** 分子どうし・分母どうしに残っている、外の数のかけ算をする（√3×√6/2×3 の 2×3 など） */
  private multiply(it: Item): void {
    const outs = (k: 'up' | 'dn'): Tile[] => (it[k] as Surd[]).flatMap((s) => real(s.o));
    const U = outs('up'),
      D = outs('dn');
    if (U.length < 2 && D.length < 2) return;
    const say = [U, D].filter((a) => a.length > 1).map((a) => `$${a.map((t) => t.v).join('×')}=${V(a)}$`);
    const desc = say.join('、');
    this.group({ label: '外の数をかける', goal: '分子と分母の、外の数をまとめる', desc }, () => {
      const m = { ...this.mul(this.joinSide(it, 'up'), 'o'), ...this.mul(this.joinSide(it, 'dn'), 'o') };
      this.touch(it);
      this.put('外の数をかける', desc, { merge: m });
    });
  }
  /** 分母に √ がいくつもあるときは、先に1つの √ にまとめる */
  private joinDown(it: Item): void {
    const S = (it.dn as Surd[]).filter((s) => two(V(s.i)));
    if (S.length < 2 && !(S[0] && real(S[0].i).length > 1)) return;
    const ns = S.flatMap((s) => real(s.i)).map((t) => t.v),
      N = ns.reduce((a, b) => a * b, 1);
    const desc = `$${ns.map((n) => `√{${n}}`).join('×')}=√{${N}}$`;
    this.group({ label: '分母を1つの√にする', goal: '分母の√を、1つにまとめる', desc }, () => {
      const d = this.joinSide(it, 'dn');
      this.touch(it);
      this.put('分母を1つの√にする', desc, { merge: {}, why: whyTimes(ns[0], ns[1]) });
      const m = { ...this.mul(d, 'o'), ...this.mul(d, 'i') };
      this.put('分母を計算する', `$${ns.join('×')}=${N}$`, { merge: m });
    });
    if (simpRoot(N).k > 1) this.simp([it]);
  }
  private joinSide(it: Item, k: 'up' | 'dn'): Surd {
    const S = (it[k] as Surd[]).filter((s) => !blank(s));
    const r = S.find((s) => two(V(s.i)));
    const J: Surd = { k: 's', id: (r ?? S[0])?.id ?? this.nid('q'), o: S.flatMap((s) => real(s.o)), i: S.flatMap((s) => real(s.i)) };
    it[k] = [J];
    return J;
  }
  private joinQuiet(it: Item): void {
    this.joinSide(it, 'up');
    this.touch(it);
  }
  /** √(48×2/6) の中を約分する */
  private cancelIn(it: Item): void {
    const u = it.up[0] as Surd,
      d = it.dn[0] as Surd,
      sg = it.s < 0 ? '-' : '';
    const U = V(u.i),
      D = V(d.i),
      g = gcd(U, D);
    const merge: Rec = {},
      say: string[] = [];
    for (const t of [...real(d.i)]) {
      const w = real(u.i).find((x) => x.v % t.v === 0);
      if (!w) continue;
      const n: Tile = { id: this.nid(), v: w.v / t.v };
      merge[n.id] = [w.id, t.id];
      say.push(`$${w.v}÷${t.v}=${n.v}$`);
      u.i = u.i.map((x) => (x === w ? n : x));
      d.i = d.i.filter((x) => x !== t);
    }
    if (gcd(V(u.i), V(d.i)) > 1) {
      const a: Tile = { id: this.nid(), v: V(u.i) / gcd(V(u.i), V(d.i)) },
        b: Tile = { id: this.nid(), v: V(d.i) / gcd(V(u.i), V(d.i)) };
      const h = gcd(V(u.i), V(d.i));
      merge[a.id] = real(u.i).map((t) => t.id);
      merge[b.id] = real(d.i).map((t) => t.id);
      say.push(`$[${V(u.i)}/${V(d.i)}]=${b.v === 1 ? a.v : `[${a.v}/${b.v}]`}$（$${h}$ でわった）`);
      u.i = [a];
      d.i = [b];
    }
    /* 外の数どうしも、ここで約分する（6√10÷2√5） */
    const ou = V(u.o),
      od = V(d.o),
      go = gcd(ou, od);
    if (real(d.o).length && go > 1) {
      const a: Tile = { id: this.nid(), v: ou / go };
      merge[a.id] = [...real(u.o), ...real(d.o)].map((t) => t.id);
      say.unshift(`外の数は $[${ou}/${od}]=${od === go ? ou / go : `[${ou / go}/${od / go}]`}$`);
      u.o = [a];
      d.o = od === go ? [] : [{ id: this.nid(), v: od / go }];
    }
    if (!real(d.i).length) delete it.one;
    delete it.fr;
    this.touch(it);
    const ok = this.bare();
    const desc = say.join('、');
    this.group(
      { label: '√の中を約分する', goal: '分母と分子を、同じ数でわる', desc },
      () =>
        this.put('√の中を約分する', desc, {
          merge,
          why: why(
            '√の中でも、約分していいの？',
            '√の中は、ふつうの分数。**分母と分子を同じ数でわっても**、大きさは変わらない。',
            [{ lines: ctr(`√{[${U}/${D}]}=√{${D === g ? U / g : `[${U / g}/${D / g}]`}}`), note: `$[${U}/${D}]$ の分母と分子を、$${g}$ でわった` }],
            '約分できるのは、**√の中どうし**か、**外の数どうし**。√の中の数と外の数は、約分できないよ。',
          ),
        }),
      () =>
        choose('約分すると、どれ？', `$${ok}$`, [
          D === g && U > D && [`$${sg}${surdMx(V(u.o), U - D)}$`, '約分は、ひき算ではなくわり算だよ'],
          D === g && [`$${sg}${V(u.o) * (U / g)}$`, '√を、書きわすれているよ。約分したのは、√の中の数だよ'],
          D === g && U / g > 1 && [`$${sg}${V(u.o) === 1 ? '' : V(u.o)}√{[1/${U / g}]}$`, '分母と分子が、逆になっていないかな'],
          D !== g && [`$${sg}${V(u.o) === 1 ? '' : V(u.o)}√{[${D / g}/${U / g}]}$`, '分母と分子が、逆になっていないかな'],
          D !== g && U === g && [`$${sg}${surdMx(V(u.o), D / g)}$`, '分子が 1 になっても、分数のままだよ'],
        ], undefined, sameRoot),
    );
  }
  /** 分母と分子に同じ √ をかけて、分母の √ をなくす */
  private rationalize(it: Item): void {
    const sg = it.s < 0 ? '-' : '';
    const u = this.joinSide(it, 'up'),
      d = this.joinSide(it, 'dn');
    const t = V(d.i),
      a = V(u.o),
      n = V(u.i),
      od = V(d.o);
    const dt = real(d.i)[0];
    const r1: Surd = { k: 's', id: this.nid('q'), o: [], i: [{ id: this.nid(), v: t }], red: true },
      r2: Surd = { k: 's', id: this.nid('q'), o: [], i: [{ id: this.nid(), v: t }], red: true };
    const before = this.body(it, BARE);
    it.up = [u, r1];
    it.dn = [d, r2];
    this.touch(it);
    const mid = this.bare();
    const d1 = `分母と分子に、$#e{√{${t}}}$ をかける`;
    const g = gcd(a, od * t);
    const N = n * t;
    const topMx = surdMx(a, N);
    const d2 = `$${n > 1 ? `√{${n}}×` : ''}${n > 1 ? `√{${t}}=√{${N}}` : `√{${t}}×√{${t}}=${t}`}$${n > 1 ? `、$√{${t}}×√{${t}}=${t}$` : ' で、分母の√が消える'}`;
    this.group(
      { label: '分母を有理化する', goal: '分母の√をなくす', desc: `分母と分子に $√{${t}}$ をかけると、分母の√が消える` },
      () => {
        this.put('同じ√をかける', d1, { merge: {}, why: whySameRoot(t) });
        /* 分母の √t×√t は t になって、外へ出る */
        const nt = real(r2.i)[0];
        const merge: Rec = {};
        d.o = [...real(d.o), dt];
        d.i = [];
        it.dn = [d];
        merge[dt.id] = [nt.id];
        u.i = [...real(u.i), ...r1.i];
        const red = r1.i[0];
        it.up = [u];
        const link: Rec = { ...merge };
        if (real(u.i).length > 1) {
          const m = this.mul(u, 'i');
          Object.assign(merge, m);
          Object.assign(link, m);
          merge[u.id + 'h'] = [r1.id + 'h'];
          merge[u.id + 'l'] = [r1.id + 'l'];
        } else u.id = r1.id;
        void red;
        const wide = real(d.o).length > 1;
        if (!wide) this.put('分母の√が消える', d2, { merge, link, why: whyRatio(t, before, `[${topMx}/${od * t}]`) });
        else {
          this.put('分母の√が消える', d2, { merge, link, why: whyRatio(t, before, `[${topMx}/${od}×${t}]`) });
          const m = this.mul(d, 'o');
          this.put('分母を計算する', `$${od}×${t}=${od * t}$`, { merge: m });
        }
      },
      () => [
        ...choose('分母の√をなくすには、分母と分子に何をかける？', `$√{${t}}$`, [
          [`$${t}$`, `$√{${t}}×${t}$ では、分母に√が残ってしまうよ`],
          od > 1 && [`$${od}$`, 'なくしたいのは、分母の√だよ'],
          n > 1 && [`$√{${n}}$`, '分母と同じ√をかけると、√が消えるよ'],
          [`$√{${t * 2}}$`, '分母と同じ√をかけると、√が消えるよ'],
        ]),
        ...choose('計算すると、どれ？', `$${sg}[${topMx}/${od * t}]$`, [
          [`$${sg}[${surdMx(a, n)}/${od * t}]$`, `分子にも、$√{${t}}$ をかけるよ`],
          [`$${sg}[${topMx}/${surdMx(od * t, t)}]$`, `$√{${t}}×√{${t}}$ は、√がとれるよ`],
          [`$${sg}[${topMx}/${od * t * t}]$`, `$√{${t}}$ を2乗すると、$${t}$ だよ`],
        ], undefined, sameRoot),
      ],
    );
    void mid;
    void g;
  }
  /** 外の数どうしを約分する（分母に √ が残っているときも、先に小さくしておく） */
  private reduce(it: Item): void {
    const S = (k: 'up' | 'dn'): Surd[] => (it[k] as Surd[]).filter((s) => !blank(s));
    const u = S('up').find((s) => real(s.o).length),
      d = S('dn').find((s) => real(s.o).length);
    if (!u || !d) return;
    if (real(u.o).length > 1 || real(d.o).length > 1) return;
    const a = real(u.o)[0],
      b = real(d.o)[0],
      g = gcd(a.v, b.v);
    if (g === 1) return;
    const sg = it.s < 0 ? '-' : '';
    const n = V(u.i),
      t = V(d.i);
    const desc = `${n > 1 ? '外の数の ' : ''}$${a.v}$ と $${b.v}$ を、$${g}$ でわる`;
    this.group(
      { label: '約分する', goal: n > 1 ? '外の数どうしを約分する' : '分母と分子を、同じ数でわる', desc },
      () => {
        this.touch(it);
        it.cut = { [a.id]: a.v / g, [b.id]: b.v / g };
        const na: Tile = { id: a.id + 'r', v: a.v / g },
          nb: Tile = { id: b.id + 'r', v: b.v / g };
        this.put('約分する', desc, {
          force: true,
          merge: {},
          ...(n > 1
            ? {
                why: why(
                  '√がついていても、約分できるの？',
                  `$${surdMx(a.v, n)}$ は $${a.v}×√{${n}}$ のこと。**かけ算の中の** $${a.v}$ と、分母の $${b.v}$ を、同じ数でわれる。`,
                  [{ lines: ctr(`[${surdMx(a.v, n)}/${b.v}]=[${a.v}/${b.v}]×√{${n}}`), note: `$[${a.v}/${b.v}]$ の所だけを、約分する` }],
                  `√の中の $${n}$ と、分母の $${b.v}$ は、約分できない。$√{${n}}$ は $${n}$ とは、ちがう数だよ。`,
                ),
              }
            : t === 1
              ? {
                  why: why('約分しても、同じ大きさ？', '分母と分子を**同じ数でわっても**、分数の大きさは変わらない。', [
                    { lines: ctr(`[${a.v}/${b.v}]=[${a.v}÷${g}/${b.v}÷${g}]=${g === b.v ? a.v / g : `[${a.v / g}/${b.v / g}]`}`), note: `分母も分子も、$${g}$ でわった` },
                  ]),
                }
              : {}),
        });
        delete it.cut;
        u.o = [na];
        d.o = [nb];
        const last = `$[${a.v}/${b.v}]=${g === b.v ? a.v / g : `[${a.v / g}/${b.v / g}]`}$`;
        this.put('約分した形', last, { merge: {}, link: { [na.id]: [a.id], [nb.id]: [b.id] } });
      },
      () =>
        choose('約分すると、どれ？', `$${this.bare()}$`, [
          n > 1 && t === 1 && gcd(n, b.v) > 1 && [`$${sg}${b.v / gcd(n, b.v) === 1 ? surdMx(a.v, n / gcd(n, b.v)) : `[${surdMx(a.v, n / gcd(n, b.v))}/${b.v / gcd(n, b.v)}]`}$`, '√の中の数と、分母の数は、約分できないよ'],
          n > 1 && t === 1 && b.v === g && [`$${sg}${(a.v / g) * n}$`, '√は、消えずに残るよ'],
          t === 1 && b.v !== g && [`$${sg}${surdMx(a.v / g, n)}$`, '分母にも、わったあとの数が残るよ'],
          /* 分母に√があるとき：√3 を消してしまう、分母だけをわる */
          t > 1 && [`$${sg}[${surdMx(a.v, n)}/${surdMx(b.v / g, t)}]$`, `分子の $${a.v}$ も、$${g}$ でわるよ`],
          t > 1 && n === 1 && [`$${sg}[${a.v / g}/${b.v / g === 1 ? t : (b.v / g) * t}]$`, `分母の $√{${t}}$ は、√のまま残るよ`],
          t === 1 && [`$${sg}${b.v === g ? surdMx(a.v, n) : `[${surdMx(a.v, n)}/${b.v / g}]`}$`, `分子の $${a.v}$ も、$${g}$ でわるよ`],
          t === 1 && a.v / g > 1 && [`$${sg}[${surdMx(1, n)}/${b.v / g === 1 ? a.v / g : (b.v / g) * (a.v / g)}]$`, `$${a.v}÷${g}$ の答えは、分子に残るよ`],
        ], undefined, sameRoot),
    );
  }
  private finishFrac(it: Item): void {
    this.multiply(it);
    this.reduce(it);
    /* 分母が 1 になったら、はずす */
    if (!it.dn.some((f) => f.k === '(' || !blank(f))) it.dn = [];
    if (it.src && !this.simple(it)) {
      const was = this.body(it, BARE);
      this.touch(it);
      /* √6/1 のように、分母が 1 だけなら、はぶく */
      const label = it.dn.length ? '1つの分数にする' : '分母の 1 をはぶく',
        desc = it.dn.length ? '分母を1つにして、分数の形にそろえる' : `$${was}=${this.body(it, BARE)}$`;
      this.group({ label, goal: it.dn.length ? '1つの分数の形に、そろえる' : 'いちばん短い書き方にする', desc }, () => this.put(label, desc, { merge: {} }));
    }
  }

  /** √の中を簡単にする。2乗の数を見つけて → 外へ出す */
  /** このあと、√が同じ項がまとまるか（まとまらない式では「√が同じ項を見つける」と言わない） */
  private gathers(): boolean {
    const go = (a: readonly Item[]): boolean => (a.length > 1 && this.sumRad(a).length < a.length) || a.some((t) => [...t.up, ...t.dn].some((f) => f.k === '(' && go(f.a)));
    return go(this.items);
  }
  private simp(its: readonly Item[], extra?: Why, all: boolean = false): void {
    const S: { it: Item; s: Surd }[] = [];
    for (const it of its)
      for (const f of [...it.up, ...it.dn])
        if (f.k === 's' && real(f.i).length === 1 && !real(f.i)[0].tw && simpRoot(V(f.i)).k > 1) S.push({ it, s: f });
    if (!S.length) return;
    const ns = S.map(({ s }) => V(s.i));
    const before = this.bare();
    const f = (n: number): string => {
      const { k, m } = simpRoot(n);
      return m === 1 ? `${k}^2` : `${k}^2×${m}`;
    };
    const d1 = list(ns.map((n) => `$${n}=${f(n)}$`)),
      d2 = list(ns.map((n) => `$√{${n}}=${surdMx(simpRoot(n).k, simpRoot(n).m)}$`));
    const sq = ns.every((n) => isSq(n));
    this.group(
      { label: sq ? '√をはずす' : '√の中を簡単にする', goal: all && this.gathers() ? '√の中を小さくして、√が同じ項を見つける' : sq ? '√を使わない数にする' : '√の中を、できるだけ小さい自然数にする', desc: d2 },
      () => {
        const merge: Rec = {},
          link2: Rec = {};
        for (const { it, s } of S) {
          const t = real(s.i)[0],
            { k, m } = simpRoot(t.v);
          const p: Tile = { id: this.nid(), v: k, tw: this.nid() };
          merge[p.id] = [t.id];
          merge[p.tw!] = [t.id];
          s.i = [p];
          if (m > 1) {
            const r: Tile = { id: this.nid(), v: m };
            merge[r.id] = [t.id];
            s.i.push(r);
          }
          this.touch(it);
        }
        this.put('2乗の数を見つける', d1, { merge, ...(extra ? { why: extra } : {}) });
        for (const { s } of S) Object.assign(link2, pullOut(s));
        if (this.tab) this.tab.st = this.tab.st.map((r) => r.map((v) => (v === 2 ? 3 : v)));
        this.put(sq ? '√をはずす' : '√の外へ出す', d2, { merge: {}, link: link2, why: whyOut(ns.find((n) => !isSq(n)) ?? ns[0]) });
        /* 3√8=3×2√2 のように、外にもう数があったら、かけておく */
        const m3: Rec = {},
          say: string[] = [];
        for (const { s } of S)
          if (real(s.o).length > 1) {
            say.push(`$${real(s.o).map((t) => t.v).join('×')}=${V(s.o)}$`);
            Object.assign(m3, this.mul(s, 'o'));
          }
        if (say.length) this.put('外の数をかける', list(say), { merge: m3 });
      },
      () => {
        /* まちがい：2つ組をそのまま外へ（√12=4√3）、外と中が逆（√12=3√2）、とちゅうで止まる（√72=2√18） */
        const n0 = ns.find((n) => !isSq(n)) ?? ns[0],
          { k, m } = simpRoot(n0);
        const ok = this.bare();
        const swap = (to: string): string => swapIn(before, n0, to, ns);
        const half = primes(k).length > 1 ? primes(k)[0] : 0;
        return choose(before === `√{${n0}}` ? `$√{${n0}}$ を簡単にすると、どれ？` : '√の中を簡単にすると、どれ？', `$${ok}$`, [
          m > 1 && [`$${swap(surdMx(k * k, m))}$`, '外へ出るのは、2つ組につき1つだけだよ'],
          m > 1 && m !== k && [`$${swap(surdMx(m, k))}$`, '外へ出るのは、2つ組になっている数だよ'],
          !!half && m > 1 && [`$${swap(surdMx(half, n0 / half / half))}$`, `$√{${n0 / half / half}}$ の中に、まだ2つ組が残っているよ`],
          m === 1 && (n0 % 2 ? [`$${swap(String(k + 1))}$`, `$${k + 1}^2=${(k + 1) ** 2}$ だよ。2乗すると $${n0}$ になる数をさがそう`] : [`$${swap(String(n0 / 2))}$`, `2乗すると $${n0}$ になる数をさがそう。半分ではないよ`]),
          m === 1 && before === `√{${n0}}` && [`$±${k}$`, `$√{${n0}}$ は、2乗すると $${n0}$ になる数のうち、正のほうだけだよ`],
          m === 1 && [`$${swap(String(n0))}$`, `√をはずすと、2乗する前の数になるよ`],
          m === 1 && [`$${swap(`√{${k}}`)}$`, `$${n0}=${k}^2$ だから、√がとれるよ`],
          m > 1 && [`$${swap(String(k))}$`, `2つ組にならなかった $${m}$ は、√の中に残るよ`],
        ], undefined, sameRoot);
      },
    );
  }

  /** (√5)²・(2√3)²・(√2)³ など、1つの項の累乗。brief なら1手で */
  private power(it: Item, brief: boolean): void {
    for (const k of ['up', 'dn'] as const)
      for (const f of [...it[k]]) {
        if (f.k !== '(' || f.a.length !== 1) continue;
        const x = f.a[0];
        const o = V(this.o1(x)),
          n = this.upIn(x),
          d = this.den(x),
          dn = this.dnIn(x);
        const at = it[k].indexOf(f);
        const src = surdMx(o, n);
        if ((x.s * (-1) ** x.neg < 0) && f.n % 2) it.s = it.s < 0 ? 1 : -1;
        const from = [...x.up, ...x.dn].flatMap((s) => (s as Surd).o.concat((s as Surd).i)).map((t) => t.id);
        const S = (c: number, r: number): Surd => ({ k: 's', id: this.nid('q'), o: c > 1 ? [{ id: this.nid(), v: c }] : [], i: r > 1 ? [{ id: this.nid(), v: r }] : [] });
        const neg = x.s < 0;
        if (f.n === 2) {
          const q: Surd = { k: 's', id: this.nid('q'), o: [], i: [] };
          const parts: number[] = [o * o, n].filter((v) => v > 1);
          const ts = parts.map((v) => ({ id: this.nid(), v }));
          q.o = ts.length ? ts : [{ id: this.nid(), v: 1 }];
          it[k].splice(at, 1, q);
          if (d * dn > 1) it[k === 'up' ? 'dn' : 'up'].push(S(d * d * dn, 1));
          const merge: Rec = {};
          const s0 = x.up.map((s) => s as Surd),
            twin = (a: readonly Tile[]): string[] => a.flatMap((t) => [t.id, `${t.id}~1`]);
          const io = twin(s0.flatMap((s) => real(s.o))),
            ii = twin(s0.flatMap((s) => real(s.i)));
          ts.forEach((t, j) => (merge[t.id] = ts.length > 1 ? (j ? ii : io) : [...io, ...ii]));
          this.touch(it);
          const w = parts.length > 1 ? `$(${neg ? '-' : ''}${src})^2=${o}^2×(√{${n}})^2=${o * o}×${n}$` : n > 1 ? `$(${neg ? '-' : ''}√{${n}})^2=${n}$` : `$${neg ? `(-${o})` : o}^2=${o * o}$`;
          if (brief && ts.length > 1) {
            const m2 = this.mul(q, 'o');
            Object.keys(m2).forEach((id) => (m2[id] = from));
            this.put('2乗を計算する', `${w.slice(0, -1)}=${o * o * n}$`, { merge: m2, why: whySquare(o, n) });
          } else this.put('2乗を計算する', w, { merge, why: whySquare(o, n) });
        } else {
          /* 3乗・4乗は、かけ算をならべて書く */
          const S2: Surd[] = Array.from({ length: f.n }, () => S(o, n));
          it[k].splice(at, 1, ...S2);
          if (d * dn > 1) it[k === 'up' ? 'dn' : 'up'].push(...Array.from({ length: f.n }, () => S(d, dn)));
          const merge: Rec = {};
          S2.forEach((s) => [...s.o, ...s.i].forEach((t) => (merge[t.id] = from)));
          this.touch(it);
          this.put('かけ算の形で書く', `$${src}$ を ${f.n}回かける`, { merge, why: why('3乗は、どうするの？', '同じ数を**3回かける**のが3乗。2つで√がとれて、1つ残る。', [{ lines: [calc0('(√2)^3'), calc('√2×√2×√2'), calc('2√2')] }]) });
        }
      }
  }

  /* ==== 項がいくつもある式 ==== */
  private flowSum(): void {
    for (let g = 0; g < 24; g++) {
      if (this.tidy() || this.simpAll() || this.powMix() || this.calcAll() || this.closeAll() || this.expandAll()) continue;
      break;
    }
    this.collect();
  }
  /** すべての深さの、かっこの無い項 */
  private monos(a: Item[] = this.items): Item[] {
    return a.flatMap((t) => (this.flat(t) ? [t] : [...t.up, ...t.dn].flatMap((f) => (f.k === '(' ? this.monos(f.a) : [])).concat(this.powOnly(t) ? [t] : [])));
  }
  private powOnly(t: Item): boolean {
    return !this.flat(t) && [...t.up, ...t.dn].every((f) => f.k === 's' || (f.a.length === 1 && f.n > 1 && this.flat(f.a[0])));
  }
  /** すべての深さの項 */
  private every(a: readonly Item[]): Item[] {
    return a.flatMap((t) => [t, ...[...t.up, ...t.dn].flatMap((f) => (f.k === '(' ? this.every(f.a) : []))]);
  }
  /** −(−√2) などの符号、0 の項 */
  private tidy(): boolean {
    const M = this.monos();
    const all = M.filter((t) => t.neg && t.up.length + t.dn.length === 1);
    const deep = M.filter((t) => t.neg && t.up.length + t.dn.length > 1);
    const far = this.every(this.items).filter((t) => t.neg && !t.zero && !M.includes(t));
    const z = this.items.filter((t) => t.zero);
    if (z.length) {
      this.group({ label: '0 の項を消す', goal: '0 になる項を消す', desc: '0 をかけた項は、0 になる' }, () => {
        this.items = this.items.filter((t) => !t.zero);
        this.put('0 の項を消す', '0 をかけた項は、0 になる');
      });
      return true;
    }
    if (!all.length && !deep.length) {
      if (far.length) this.front(far);
      return far.length > 0;
    }
    const L = [...all, ...deep];
    const desc = all.length ? '前の符号と、かっこの中の符号を合わせる' : '負の数の個数から、項の符号を決める';
    this.group({ label: all.length ? 'かっこをはずす' : '項の符号を決める', goal: '符号を、1つにまとめる', desc }, () => {
      for (const t of L) {
        t.s = (t.s * (-1) ** t.neg) as 1 | -1;
        t.neg = 0;
        this.touch(t);
      }
      this.put(all.length ? 'かっこをはずす' : '項の符号を決める', desc, {
        why: why('符号は、どうまとめるの？', '$-(-a)=+a$、$+(-a)=-a$。**− が2つで ＋**、1つなら −。', [{ lines: [ctr('√8-(-√2)=√8+√2'), ctr('√8+(-√2)=√8-√2')], note: '√があっても、正負の数のときと同じ' }]),
      });
    });
    return true;
  }
  private simpAll(): boolean {
    const its = this.monos().filter((t) => {
      if (!this.flat(t) || two(this.dnIn(t)) || t.one) return false;
      const S = (t.up as Surd[]).filter((s) => two(V(s.i)));
      if (!S.some((s) => simpRoot(V(s.i)).k > 1)) return false;
      const N = this.upIn(t);
      return S.length < 2 || !(isSq(N) && N <= 144);
    });
    its.push(...this.lead());
    if (!its.length) return false;
    this.simp(this.every(this.items).filter((t) => its.includes(t)), undefined, true);
    return true;
  }
  /** √8(√18+1) の √8 のように、かっこの前にある、まだ簡単にできる √。
   *  √8(√2+√18)=4+12 のように、かけると √ がぜんぶ消えるときは、そのままのほうが早いので、さわらない */
  private lead(): Item[] {
    return this.every(this.items).filter((t) => {
      if (this.flat(t) || t.dn.length || t.zero || t.bundle) return false;
      const S = t.up.filter((f): f is Surd => f.k === 's' && two(V(f.i))),
        P = t.up.filter((f): f is Par => f.k === '(');
      if (S.length !== 1 || P.length !== 1 || P[0].n !== 1 || P[0].a.length < 2 || simpRoot(V(S[0].i)).k < 2) return false;
      return P[0].a.every((x) => this.flat(x) && !x.dn.length) && P[0].a.some((x) => simpRoot(V(S[0].i) * this.upIn(x)).m > 1);
    });
  }
  /** (1-√15)(√2)² のように、項が2つ以上のかっこと、1つの数の2乗がまじった項。2乗だけを、先に計算する */
  private powMix(): boolean {
    const one = (f: Fac): f is Par => f.k === '(' && f.a.length === 1 && f.n > 1 && this.flat(f.a[0]);
    const its = this.every(this.items).filter((t) => !t.zero && !this.flat(t) && !this.powOnly(t) && [...t.up, ...t.dn].some(one));
    if (!its.length) return false;
    const desc = list(its.flatMap((t) => [...t.up, ...t.dn].filter(one).map((f) => `$${this.parMx(f, BARE)}=${rMx(this.facRad(f))}$`)));
    const label = its.some((t) => [...t.up, ...t.dn].some((f) => one(f) && f.n > 2)) ? '累乗を計算する' : '2乗を計算する';
    this.group({ label, goal: '累乗を、先に計算する', desc }, () => its.forEach((t) => this.power(t, true)));
    return true;
  }
  /** かけ算・わり算・2乗を、項ごとに計算する */
  private calcAll(): boolean {
    const its = this.monos().filter((t) => t.bundle || this.powOnly(t) || (this.flat(t) && !this.simple(t)));
    if (!its.length) return false;
    const rat = its.filter((t) => this.flat(t) && (two(this.dnIn(t)) || t.one)),
      pw = its.filter((t) => this.powOnly(t) || t.bundle);
    /* 約分しても、分母に √ が残るか */
    const need = rat.filter((t) => simpRoot(this.dnIn(t) / gcd(this.upIn(t), this.dnIn(t))).m > 1);
    const label =
      its.length === 1 && this.powOnly(its[0]) && [...its[0].up, ...its[0].dn].every((f) => f.k === 's' || f.n === 2)
        ? '2乗を計算する'
        : pw.length || (this.tab && its.length > 1)
          ? 'それぞれを計算する'
        : need.length === its.length
          ? '分母を有理化する'
          : rat.length === its.length
            ? 'わり算をする'
            : rat.length
              ? 'かけ算・わり算をする'
              : its.every((t) => t.dn.length && (t.up as Surd[]).filter((s) => !blank(s)).length < 2)
                ? '約分する'
                : its.every((t) => this.upIn(t) === 1 && t.up.length === 1)
                  ? '√をはずす'
                  : 'かけ算をする';
    this.askDen = need.length && need[0] === its[0] ? this.dnIn(need[0]) : null;
    /* 項が1つだけの式では、「項」や「たし算より先に」と言わない */
    const alone = this.items.length === 1;
    const goal = alone && label === '分母を有理化する' ? '分母に√が無い形にする' : alone && (label === 'かけ算をする' || label === 'わり算をする' || label === 'かけ算・わり算をする') ? `${label.replace('する', 'して')}、短い形にする` : alone && label === '約分する' ? '分母と分子を、同じ数でわる' : alone && label === '√をはずす' ? '√を使わない数にする' : label === '分母を有理化する' ? (this.gathers() ? '分母の√をなくして、√が同じ項を見つける' : '1つ1つの項の、分母の√をなくす') : label === 'それぞれを計算する' ? '1つ1つの項を、計算する' : label === '2乗を計算する' ? '√の数の2乗を、計算する' : 'たし算・ひき算より先に、項の中を計算する';
    const desc = list(its.map((t) => `$${this.body(t, BARE)}=${this.after(t)}$`));
    const sq = its.some((t) => this.powOnly(t));
    this.was = new Map(its.map((t) => [t.id, this.shape(t)]));
    this.group(
      { label, goal, desc },
      () => its.forEach((t) => this.calcOne(t)),
      () => this.askCalc(its, sq),
    );
    return true;
  }
  /** 計算する前の、項の形。まちがいの選択肢は、ここから作る */
  private was = new Map<string, Shape | null>();
  private shape(t: Item): Shape | null {
    const S = (t.up as Fac[]).filter((f): f is Surd => f.k === 's' && !blank(f));
    const p = t.up.find((f): f is Par => f.k === '(');
    if (p) {
      const x = p.a[0];
      return p.a.length === 1 && p.n === 2 && !S.length && !t.dn.length && this.flat(x) && !x.dn.length ? { pow: [V(this.o1(x)), this.upIn(x)], o: [], i: [] } : null;
    }
    if (t.dn.length || t.one) return null;
    return { o: S.flatMap((s) => real(s.o).map((x) => x.v)), i: S.flatMap((s) => real(s.i).map((x) => x.v)) };
  }
  /** その項だけを、本当に中学生がするまちがいの形に入れかえた式と、一言 */
  private traps(t: Item, sq: boolean): [string, string][] {
    const w = this.was.get(t.id);
    if (!w || !this.flat(t)) return [];
    const r = this.rt(t),
      s = r.c.n < 0 ? -1 : 1;
    const f = (c: number, n: number): string => `$${this.swapItem(t, this.fromRT({ c: Q(c * s), n }))}$`;
    const out: ([string, string] | false)[] = [];
    if (w.pow) {
      const [k, n] = w.pow;
      out.push(
        k > 1 && n > 1 && [f(k * n, 1), `外の $${k}$ も、2乗するよ`],
        n > 1 && [f(2 * k, n), '2乗は、2をかけることではないよ'],
        n > 1 && [f(k * k * n * n, 1), '√の数を2乗すると、√がとれるだけだよ'],
        n === 1 && k > 2 && [f(2 * k, 1), '2乗は、2をかけることではないよ'],
      );
    } else {
      const c = w.o.reduce((a, b) => a * b, 1),
        n = w.i.reduce((a, b) => a * b, 1);
      out.push(
        sq && w.o[0] === 2 && w.o.length + w.i.length > 1 && r.c.d === 1 && [f(Math.abs(r.c.n) / 2, r.n), '前の $2$ を、かけわすれているよ'],
        w.i.length > 1 && w.i.some((v) => v !== w.i[0]) && [f(c, w.i.reduce((a, b) => a + b, 0)), '√の中の数は、たすのではなく、かけるよ'],
        w.i.length === 2 && w.i[0] === w.i[1] && [f(c * n, 1), '√の数を2乗すると、√がとれるだけだよ'],
        w.o.length > 1 && [f(w.o.reduce((a, b) => a + b, 0), r.n), '外の数は、たすのではなく、かけるよ'],
        w.o.length > 1 && w.i.length === 1 && [f(c, n * w.o[0]), '√の中の数には、外の数をかけないよ'],
        c > 1 && n > 1 && [f(1, c * n), '外の数と√の中の数は、かけないよ'],
      );
    }
    return out.filter((x): x is [string, string] => !!x);
  }
  /** calcOne のあとの、項の中身（符号なし） */
  private after(t: Item): string {
    if (t.bundle) return rMx(this.sumRad(t.bundle)) || '0';
    if (this.flat(t) && !t.dn.length && !t.one) {
      const N = this.upIn(t),
        c = V(this.o1(t));
      return isSq(N) ? String(c * Math.sqrt(N)) : surdMx(c, N);
    }
    return rMx(this.itemRad({ ...t, s: 1, neg: 0 }));
  }
  private calcOne(t: Item): void {
    const done = (): void => {
      if (this.tab && t.cells) for (const [i, j] of t.cells) this.tab.st[i][j] = this.simple(t, true) ? 3 : 2;
    };
    if (t.bundle) {
      const s = this.sumOf(t.bundle);
      const a = this.body(t, BARE);
      delete t.bundle;
      Object.assign(t, { s: s.s, up: s.up, dn: s.dn });
      if (s.zero) t.zero = true;
      done();
      this.put('外の数を計算する', `$${a}=${s.s < 0 ? '-' : ''}${this.body(t, BARE)}$`, { merge: {} });
      return;
    }
    if (this.powOnly(t)) {
      if (t.cells && this.tab) for (const [i, j] of t.cells) this.tab.st[i][j] = 3;
      this.power(t, true);
      if (this.flat(t) && !this.simple(t)) this.calcOne(t);
      return;
    }
    if (two(this.dnIn(t)) || t.one) {
      this.quotient(t, this.openRoot(t));
      return;
    }
    const S = (t.up as Surd[]).filter((s) => !blank(s));
    if (S.length > 1 || S.some((s) => real(s.o).length > 1 || real(s.i).length > 1)) {
      const a = this.body({ ...t, src: undefined, dn: [] }, BARE);
      const R = S.filter((s) => two(V(s.i)));
      const was = S.map((s) => ({ c: V(s.o), n: V(s.i) }));
      const J: Surd = { k: 's', id: (R[0] ?? S[0]).id, o: S.flatMap((s) => real(s.o)), i: S.flatMap((s) => real(s.i)) };
      const ids = [...J.o, ...J.i].map((x) => x.id);
      const N = V(J.i),
        c = V(J.o);
      const q = isSq(N) ? Math.sqrt(N) : 1;
      const merge: Rec = {};
      J.o = c * q > 1 ? [{ id: this.nid(), v: c * q }] : [];
      J.i = q > 1 || N === 1 ? [] : [{ id: this.nid(), v: N }];
      for (const x of [...J.o, ...J.i]) merge[x.id] = ids;
      t.up = [J];
      this.touch(t);
      done();
      this.put('かけ算をする', `$${a}=${this.body({ ...t, dn: [] }, BARE)}$`, { merge, why: R.length > 1 ? whyTimes(V(R[0].i), V(R[1].i)) : R.length ? whyOutside(was) : whyOrder });
    }
    if (t.dn.length && !(R0(t) > 1)) this.finishFrac(t);
    this.settled(t);
    done();
  }
  /** 打ったままの形が残っていたら（√1・2√1・1×2√3 など）、ふつうの書き方にする */
  private settled(t: Item): void {
    if (!t.src || this.simple(t)) return;
    const was = this.body(t, BARE);
    this.touch(t);
    const desc = `$${was}=${this.body(t, BARE)}$`;
    if (!was.includes('√{1}')) {
      const d2 = `${desc}。$1$ ${/÷1$/.test(was) ? 'でわって' : 'をかけて'}も、大きさは変わらない`;
      this.group({ label: '1 をはぶく', goal: 'いちばん短い書き方にする', desc: d2 }, () =>
        this.put('1 をはぶく', d2, { merge: {}, why: why('どうして、1 は書かないの？', '$1$ をかけても、$1$ でわっても、**大きさは変わらない**。だから、書かずにすませる。', [{ lines: ctr('1×a=a'), note: '文字の式で、$1a$ を $a$ と書くのと同じ' }]) }),
      );
      return;
    }
    this.group({ label: '√をはずす', goal: '√を使わない数にする', desc }, () => this.put('√をはずす', desc, { merge: {}, why: whyOut(1) }));
  }
  /** いま計算した項の、もとの分母の √ の中（有理化した項のとき） */
  private askDen: number | null = null;
  private askCalc(its: readonly Item[], sq: boolean): Quiz[] {
    const ok = this.bare();
    const t = its.find((x) => this.flat(x)) ?? its[0];
    if (!t) return [];
    const r = this.rt(t);
    if (r.c.n === 0) return [];
    /* その項だけを、まちがえた形に入れかえる */
    const alt = (x: RT, s: 1 | -1 = 1): string => {
      const y: Item = this.fromRT({ c: qmul(x.c, Q(s)), n: x.n });
      return this.swapItem(t, y);
    };
    const c = r.c;
    /* 分母に √ がある項だったとき。分子にかけわすれる・分母に残った数をわすれる、が多い */
    const dn = this.askDen;
    this.askDen = null;
    const bad = (x: Rad): string => (x.length === 1 ? `$${alt(x[0])}$` : `$${ok}$`);
    /* どの項のまちがいも出るように、項から1つずつ取る。同じ一言は、1回だけ */
    const T = its.map((x) => this.traps(x, sq)),
      said = new Set<string>(),
      mix: [string, string][] = [];
    for (let j = 0; j < Math.max(0, ...T.map((a) => a.length)); j++)
      for (const a of T)
        if (a[j] && !said.has(a[j][1])) {
          said.add(a[j][1]);
          mix.push(a[j]);
        }
    return choose('計算すると、どれ？', `$${ok}$`, [
      !!dn && [bad(rmul(rdiv([r], rroot(dn))!, rq(1))), `分子にも、$√{${dn}}$ をかけるよ`],
      !!dn && [bad(rmul([r], rq(dn))), `$√{${dn}}×√{${dn}}=${dn}$ が、分母に残るよ`],
      ...mix,
      r.n > 1 && [`$${alt({ c, n: r.n * 2 })}$`, '√の中の数が、2倍になってしまっているよ'],
      [`$${alt(r, -1)}$`, '符号が、反対になっているよ'],
      c.d === 1 && [`$${alt({ c: qmul(c, Q(2)), n: r.n })}$`, r.n > 1 ? '外の数が、2倍になってしまっているよ' : 'もう一度、計算してみよう'],
    ], undefined, sameRoot);
  }
  private fromRT(t: RT): Item {
    const a = qabs(t.c);
    return {
      id: this.nid('i'),
      s: t.c.n < 0 ? -1 : 1,
      neg: 0,
      up: [{ k: 's', id: this.nid('q'), o: [{ id: this.nid(), v: a.n }], i: t.n > 1 ? [{ id: this.nid(), v: t.n }] : [] }],
      dn: a.d > 1 ? [{ k: 's', id: this.nid('q'), o: [{ id: this.nid(), v: a.d }], i: [] }] : [],
    };
  }
  /** 項 t を y に入れかえたときの式（選択肢に使う） */
  private swapItem(t: Item, y: Item): string {
    const go = (a: Item[]): Item[] => a.map((x) => (x === t ? y : this.flat(x) ? x : { ...x, up: x.up.map((f) => (f.k === '(' ? { ...f, a: go(f.a) } : f)) }));
    return this.sum(go(this.items), BARE, true);
  }

  /** かっこの中を、まとめられるだけまとめる。項が1つになったら、かっこをはずす */
  private closeAll(): boolean {
    const P: { it: Item; f: Par; k: 'up' | 'dn' }[] = [];
    const walk = (a: Item[]): void =>
      a.forEach((t) =>
        (['up', 'dn'] as const).forEach((k) =>
          t[k].forEach((f) => {
            if (f.k !== '(') return;
            walk(f.a);
            P.push({ it: t, f, k });
          }),
        ),
      );
    walk(this.items);
    const like = P.filter(({ f }) => f.a.every((t) => this.simple(t)) && uniq(f.a.map((t) => this.rt(t).n)).length < f.a.length);
    if (like.length) {
      const L = like.map(({ f }) => {
        const a = this.sum(f.a, BARE, false),
          g = this.gatherSum(f.a);
        return { f, ...g, why: this.whyInner(a, g.items), desc: `$${a}=${this.sum(g.items, BARE, false)}$` };
      });
      this.group({ label: 'かっこの中をまとめる', goal: 'かっこの中を、先に計算する', desc: list(L.map((x) => x.desc)) }, () => {
        for (const x of L) {
          x.f.a = x.items;
          this.put('かっこの中をまとめる', x.desc, { merge: x.merge, why: x.why });
        }
      });
      return true;
    }
    /* 項が1つだけ・何も無いかっこ */
    const one = P.find(({ f }) => f.a.length < 2 && !(f.n > 1 && f.a.length === 1));
    if (one) {
      const { it, f, k } = one;
      const at = it[k].indexOf(f);
      if (!f.a.length) {
        if (k === 'dn') throw new UserError('0 でわることはできません。わる数を、0 でない数にしてください');
        it.zero = true;
        it.up = [];
        it.dn = [];
        this.touch(it);
        return true;
      }
      const x = f.a[0];
      it.s = (it.s * x.s * (-1) ** x.neg) as 1 | -1;
      it[k].splice(at, 1, ...x.up);
      it[k === 'up' ? 'dn' : 'up'].push(...x.dn);
      this.touch(it);
      return true;
    }
    return false;
  }
  private whyInner(a: string, r: readonly Item[]): Why {
    const l = ctr(`${a}=${this.sum(r, BARE, false)}`);
    return why(
      'かっこの中を、先に計算するの？',
      'まとめられる項があれば、**かっこの中を先に計算**する。あとのかけ算が少なくてすむ。',
      [lineMinWidth(l) <= LIM ? { lines: l, note: '項の数がへった' } : { lines: [calc0('√2(3+5)'), calc('√2×8'), calc('8√2')], note: '小さい例。先に $3+5$ を計算すると、かけ算は1回ですむ' }],
    );
  }

  /* ---- 展開 ---- */
  private expandAll(): boolean {
    /* いちばん内がわのかっこから */
    const find = (a: Item[], up: Item[] | null): { a: Item[]; t: Item }[] =>
      a.flatMap((t) => {
        void up;
        const ps = [...t.up, ...t.dn].filter((f): f is Par => f.k === '(');
        const inner = ps.flatMap((p) => find(p.a, a));
        if (inner.length) return inner;
        return ps.some((p) => p.a.length > 1) ? [{ a, t }] : [];
      });
    const T = find(this.items, null);
    if (!T.length) return false;
    if (T.some(({ t }) => t.dn.some((f) => f.k === '('))) throw new UserError('分母が √3＋1 のように2つの項の計算は、高校で習います。分母の項が1つの式を入れてください');
    let info: Expand | null = null;
    const G: GroupOpt = { label: '', goal: '', desc: '' };
    const before = this.bare();
    this.group(
      G,
      () => {
        for (const { a, t } of T) {
          const x = this.expandOne(t);
          for (const y of x.items) if (this.tab && this.simple(y, true)) for (const [i, j] of y.cells ?? []) this.tab.st[i][j] = 3;
          if (!info) {
            info = x;
            Object.assign(G, { label: x.label, goal: x.goal, desc: x.desc });
          }
          const at = a.indexOf(t);
          if (x.keep) {
            t.up = x.keep;
            this.touch(t);
          } else a.splice(at, 1, ...x.items);
          this.put(x.label, x.desc, { merge: x.merge, why: x.why });
        }
      },
      () => (info ? [...info.quiz(this.bare(), before)] : []),
    );
    return true;
  }
  private copy(s: Surd, link: Rec): Surd {
    const c = (t: Tile): Tile => {
      const n = { id: this.nid(), v: t.v };
      link[n.id] = [t.id];
      return n;
    };
    const r: Surd = { k: 's', id: this.nid('q'), o: s.o.map(c), i: s.i.map(c) };
    if (s.i.length) for (const h of ['h', 'l']) link[r.id + h] = [s.id + h];
    return r;
  }
  private copyItem(t: Item, link: Rec): Item {
    return { id: this.nid('i'), s: t.s, neg: 0, up: (t.up as Surd[]).map((s) => this.copy(s, link)), dn: (t.dn as Surd[]).map((s) => this.copy(s, link)) };
  }
  private expandOne(t: Item): Expand {
    const ps = t.up.filter((f): f is Par => f.k === '(' && f.a.length > 1),
      C = t.up.filter((f): f is Surd => f.k === 's' && !blank(f));
    const merge: Rec = {};
    const big = ps.find((p) => p.n > 1);
    const alone = (rest: Fac[]): boolean => !rest.some((f) => f.k === '(' || !blank(f)) && !t.dn.length && t.s > 0;
    const pow = (x: Item, link: Rec): Item => ({ id: this.nid('i'), s: 1, neg: 0, up: [{ k: '(', id: this.nid('p'), a: [{ ...this.copyItem(x, link), s: 1 }], n: 2 }], dn: [] });
    const val = (x: Item): string => this.sum([{ ...x, plus: false }], BARE, false);
    /** 展開したものを、もとの場所にもどす */
    const back = (items: Item[], used: Par[], rest: Fac[], e: Omit<Expand, 'items' | 'keep' | 'merge'>): Expand => {
      if (alone(rest)) return { ...e, items, merge };
      const p: Par = { k: '(', id: this.nid('p'), a: items, n: 1 };
      const at = t.up.indexOf(used[0]);
      const keep = t.up.filter((f) => !used.includes(f as Par));
      keep.splice(Math.min(at, keep.length), 0, p);
      const extra = rest.filter((f) => !keep.includes(f));
      return { ...e, items, keep: [...keep, ...extra], merge };
    };
    /* (a+b)² */
    if (big) {
      const [A, B] = big.a;
      const rest: Fac[] = t.up.filter((f) => f !== big);
      if (big.n > 2) {
        const again: Par = { k: '(', id: this.nid('p'), a: big.a.map((x) => this.copyItem(x, merge)), n: big.n - 2 };
        rest.push(again);
      }
      const items: Item[] = [];
      const L = big.a;
      const set = !this.tab && this.kind === 't';
      if (set) this.tab = { rows: L.map((x) => this.rt(x)), cols: L.map((x) => this.rt(x)), st: L.map(() => L.map(() => 1)) };
      const cell = (x: Item, c: [number, number][]): Item => (set ? { ...x, cells: c } : x);
      L.forEach((x, i) => {
        items.push(cell(pow(x, merge), [[i, i]]));
        for (let j = i + 1; j < L.length; j++) {
          const y = L[j];
          const m: Item = { id: this.nid('i'), s: (x.s * y.s) as 1 | -1, neg: 0, up: [{ k: 's', id: this.nid('q'), o: [{ id: this.nid(), v: 2 }], i: [] }, ...this.copyItem(x, merge).up, ...this.copyItem(y, merge).up], dn: [...this.copyItem(x, merge).dn, ...this.copyItem(y, merge).dn] };
          items.push(cell(m, [[i, j], [j, i]]));
        }
      });
      const minus = L.length === 2 && A.s > 0 && B.s < 0;
      const fml = L.length === 2 ? (minus ? '(a-b)^2=a^2-2ab+b^2' : '(a+b)^2=a^2+2ab+b^2') : '(a+b+c)^2=a^2+b^2+c^2+2ab+2bc+2ca';
      const a = val({ ...A, s: 1 }),
        b = val({ ...B, s: 1 });
      return back(items, [big], rest, {
        label: '乗法公式で展開する',
        goal: '乗法公式を使って、かっこをはずす',
        desc: `$${fml}$ の $a$ が $${a}$、$b$ が $${b}$`,
        why: whySquareSum(this.rt(A), this.rt(B), minus),
        quiz: (ok) => [
          ...choose('どの公式が使える？', `$${fml}$`, [
            [`$${minus ? '(a-b)^2=a^2-b^2' : '(a+b)^2=a^2+b^2'}$`, 'まん中の項が、ぬけているよ。表のますは4つあるね'],
            [`$(a+b)(a-b)=a^2-b^2$`, '同じかっこの2乗だよ'],
            minus && ['$(a-b)^2=a^2-2ab-b^2$', '最後は、$-b$ を2乗するから ＋ になるよ'],
          ]),
          ...choose('展開すると、どれ？', `$${ok}$`, [
            alone(rest) && [`$(${a})^2${minus ? '-' : '+'}(${b})^2$`.replace(/\((\d+)\)\^2/g, '$1^2'), `まん中の $2ab$ を、わすれているよ`],
            alone(rest) && [`$(${a})^2${minus ? '-' : '+'}${a}×${b}+(${b})^2$`.replace(/\((\d+)\)\^2/g, '$1^2'), 'まん中の項は、$2$ 倍だよ。同じますが2つあるからね'],
            alone(rest) && [`$(${a})^2${minus ? '+' : '-'}2×${a}×${b}+(${b})^2$`.replace(/\((\d+)\)\^2/g, '$1^2'), minus ? '$(a-b)^2$ だから、まん中の項は $-$ だよ' : '$(a+b)^2$ だから、まん中の項は $+$ だよ'],
          ], undefined, sameRoot),
        ],
      });
    }
    /* (…)(…) */
    if (ps.length > 1) {
      const [p, q] = ps;
      const rest: Fac[] = t.up.filter((f) => f !== p && f !== q);
      const eqv = (x: Item, y: Item, s: 1 | -1): boolean => {
        const a = this.rt(x),
          b = this.rt(y);
        return a.n === b.n && a.c.d === b.c.d && a.c.n === s * b.c.n;
      };
      const set = !this.tab && this.kind === 't';
      const st = (v: number): number[][] => p.a.map(() => q.a.map(() => v));
      const cell = (x: Item, c: [number, number][]): Item => (set ? { ...x, cells: c } : x);
      const table = (): void => {
        if (set) this.tab = { rows: p.a.map((x) => this.rt(x)), cols: q.a.map((x) => this.rt(x)), st: st(1) };
      };
      if (p.a.length === 2 && q.a.length === 2)
        for (const i of [0, 1])
          for (const j of [0, 1]) {
            const X = p.a[i],
              X2 = q.a[j],
              Y = p.a[1 - i],
              Y2 = q.a[1 - j];
            if (!eqv(X, X2, 1)) continue;
            const x = val({ ...X, s: 1 });
            if (eqv(Y, Y2, -1)) {
              table();
              if (set)
                this.tab!.dim = [
                  [i, 1 - j],
                  [1 - i, j],
                ];
              const y = val({ ...Y, s: 1 });
              const a: Item = cell(pow(X, merge), [[i, j]]),
                b: Item = { ...cell(pow(Y, merge), [[1 - i, 1 - j]]), s: -1 };
              if (set) this.tab!.st = this.tab!.st.map((r, ii) => r.map((v, jj) => ((ii === i) !== (jj === j) ? 3 : v)));
              return back([a, b], [p, q], rest, {
                label: '乗法公式で展開する',
                goal: '乗法公式を使って、かっこをはずす',
                desc: `$(a+b)(a-b)=a^2-b^2$ の $a$ が $${x}$、$b$ が $${y}$`,
                why: whyConj(this.rt(X), this.rt(Y)),
                quiz: (ok) => [
                  ...choose('どの公式が使える？', '$(a+b)(a-b)=a^2-b^2$', [
                    ['$(a+b)(a-b)=a^2+b^2$', '$b×(-b)$ の符号を、たしかめよう'],
                    ['$(a+b)^2=a^2+2ab+b^2$', '2つのかっこは、符号が1か所ちがうよ'],
                    ['$(a-b)^2=a^2-2ab+b^2$', '2つのかっこは、符号が1か所ちがうよ'],
                  ]),
                  ...choose('展開すると、どれ？', `$${ok}$`, [
                    alone(rest) && [`$(${x})^2+(${y})^2$`.replace(/\((\d+)\)\^2/g, '$1^2'), '2つめは、ひき算になるよ'],
                    alone(rest) && [`$(${x}-${y})^2$`, 'それぞれを2乗してから、ひくよ'],
                  ], undefined, sameRoot),
                ],
              });
            }
            const nx = this.rt(X).n,
              ny = this.rt(Y).n,
              ny2 = this.rt(Y2).n;
            if (nx > 1 && ny === 1 && ny2 === 1 && V(this.o1(X)) === 1 && this.den(X) === 1 && X.s > 0 && !Y.dn.length && !Y2.dn.length) {
              table();
              const mk = (k: Item): Item => ({ id: this.nid('i'), s: k.s, neg: 0, up: [{ k: 's', id: this.nid('q'), o: [{ id: this.nid(), v: V(this.o1(k)) }], i: [{ id: this.nid(), v: nx }] }], dn: [] });
              const a: Item = cell(pow(X, merge), [[i, j]]);
              const mid: Item = cell({ id: this.nid('i'), s: 1, neg: 0, up: [], dn: [], bundle: [mk(Y), mk(Y2)] }, [
                [i, 1 - j],
                [1 - i, j],
              ]);
              const c: Item = cell({ id: this.nid('i'), s: (Y.s * Y2.s) as 1 | -1, neg: 0, up: [...this.copyItem(Y, merge).up, ...this.copyItem(Y2, merge).up], dn: [] }, [[1 - i, 1 - j]]);
              const y = val(Y),
                y2 = val(Y2);
              return back([a, mid, c], [p, q], rest, {
                label: '乗法公式で展開する',
                goal: '乗法公式を使って、かっこをはずす',
                desc: `$(x+a)(x+b)=x^2+(a+b)x+ab$ の $x$ が $${x}$、$a$ が $${y}$、$b$ が $${y2}$`,
                why: whyCommon(nx, this.rt(Y).c.n, this.rt(Y2).c.n),
                quiz: (ok) => [
                  ...choose('どの公式が使える？', '$(x+a)(x+b)=x^2+(a+b)x+ab$', [
                    ['$(a+b)(a-b)=a^2-b^2$', `$${y}$ と $${y2}$ は、符号だけがちがう数ではないよ`],
                    ['$(a+b)^2=a^2+2ab+b^2$', '2つのかっこは、同じではないよ'],
                  ]),
                  ...choose('展開すると、どれ？', `$${ok}$`, [
                    alone(rest) && [`$(${x})^2${this.sum([{ ...c, plus: true }], BARE, false)}$`, 'まん中の項を、わすれているよ'],
                    alone(rest) && [this.badMid(a, Y, Y2, c, nx), 'まん中は、$a$ と $b$ の和だよ'],
                  ], undefined, sameRoot),
                ],
              });
            }
          }
      /* 公式の形でないときは、1つずつかける */
      table();
      const items: Item[] = [];
      p.a.forEach((x, i) =>
        q.a.forEach((y, j) => {
          const a = this.copyItem(x, merge),
            b = this.copyItem(y, merge);
          items.push(cell({ id: this.nid('i'), s: (x.s * y.s) as 1 | -1, neg: 0, up: [...a.up, ...b.up], dn: [...a.dn, ...b.dn] }, [[i, j]]));
        }),
      );
      return back(items, [p, q], rest, {
        label: '1つずつかける',
        goal: '分配法則で、かっこをはずす',
        desc: '前のかっこの項を、後ろのかっこの項に、1つずつかける',
        why: whyFour(p.a.map((x) => this.rt(x)), q.a.map((x) => this.rt(x))),
        quiz: (ok) =>
          choose('展開すると、どれ？', `$${ok}$`, [
            alone(rest) && items.length === 4 && [`$${this.sum([items[0], items[3]], BARE, false)}$`, '表のますは4つ。かけ算も4つあるよ'],
            alone(rest) && [`$${this.sum(items.map((x, i) => (i === items.length - 1 ? { ...x, s: -x.s as 1 | -1 } : x)), BARE, false)}$`, p.a[p.a.length - 1].s === q.a[q.a.length - 1].s ? (p.a[p.a.length - 1].s < 0 ? '$-$ と $-$ をかけると、$+$ になるよ' : '$+$ どうしのかけ算は、$+$ になるよ') : '$+$ と $-$ をかけると、$-$ になるよ'],
            alone(rest) && items.length > 2 && [`$${this.sum(items.slice(0, -1), BARE, false)}$`, '最後の項どうしのかけ算が、ぬけているよ'],
          ], undefined, sameRoot),
      });
    }
    /* m(…)・(…)/d・−(…) */
    const p = ps[0];
    const only = !C.length && !t.dn.length;
    const cTxt = C.map((s) => surdMx(V(s.o), V(s.i))).join('×');
    const sgn = t.s < 0 ? '-' : '';
    if (!only && !t.dn.length && !this.tab && this.kind === 't') {
      const r = C.reduce<Rad>((x, s) => rmul(x, rroot(V(s.i), V(s.o))), rq(t.s));
      if (r.length === 1) this.tab = { rows: [...r], cols: p.a.map((x) => this.rt(x)), st: [p.a.map(() => 1)] };
    }
    const mark = !!this.tab && this.tab.rows.length === 1 && this.tab.cols.length === p.a.length;
    const items = p.a.map((x, i): Item => {
      const up = i ? C.map((s) => this.copy(s, merge)) : C,
        dn = i ? (t.dn as Surd[]).map((s) => this.copy(s, merge)) : (t.dn as Surd[]);
      return { ...x, src: undefined, id: x.id, s: (t.s * x.s) as 1 | -1, neg: 0, up: [...up, ...x.up], dn: [...dn, ...x.dn], ...(mark ? { cells: [[0, i]] as [number, number][] } : {}) };
    });
    const label = only ? 'かっこをはずす' : t.dn.length && !C.length ? '1つずつわる' : '分配法則を使う';
    const terms = p.a.map((x) => `$${val(x)}$`);
    return {
      items,
      merge,
      label,
      goal: only ? 'かっこをはずして、項をならべる' : t.dn.length && !C.length ? '分子の項を、1つずつわる' : 'かっこの前の数を、中のすべての項にかける',
      desc: only ? (t.s < 0 ? 'かっこの前が $-$ なので、中の符号がすべて変わる' : 'かっこの前が $+$ なので、そのままはずせる') : t.dn.length && !C.length ? `${terms.join('も、')}も、分母でわる` : `$${sgn}${cTxt}$ を、${terms.join('にも、')}にもかける`,
      why: only ? whyMinus(t.s, this.sum([{ ...t, plus: true }], BARE, false), this.sum(items.map((x) => ({ ...x, plus: true })), BARE, false)) : t.dn.length && !C.length ? whyEach(this.body(t, BARE), this.sum(items.map((x) => ({ ...x, s: (x.s * t.s) as 1 | -1 })), BARE, false)) : whyDist(sgn + cTxt, p.a.map((x) => val(x)), p.a.map((x) => this.rt(x)), C.reduce<Rad>((x, s) => rmul(x, rroot(V(s.i), V(s.o))), rq(1))[0]),
      quiz: (ok) =>
        choose(t.dn.length && !C.length ? '分子の項を、1つずつわると？' : 'かっこをはずすと、どれ？', `$${ok}$`, [
          !only && !t.dn.length && [`$${this.spliced(t, items, [items[0], ...p.a.slice(1).map((x) => ({ ...x, src: undefined, s: (t.s * x.s) as 1 | -1 }))])}$`, `$${cTxt}$ は、うしろの項にもかけるよ`],
          !only && !!t.dn.length && [`$${this.spliced(t, items, [items[0], ...p.a.slice(1).map((x) => ({ ...x, src: undefined }))])}$`, 'うしろの項も、分母でわるよ'],
          [`$${this.spliced(t, items, items.map((x, i) => (i ? { ...x, s: -x.s as 1 | -1 } : x)))}$`, t.s < 0 ? (p.a[1]?.s < 0 ? '$-$ と $-$ をかけると、$+$ になるよ' : 'うしろの項の符号も、変わるよ') : p.a[1]?.s < 0 ? 'うしろの $-$ は、そのまま残るよ' : 'うしろの項は $+$。符号は変わらないよ'],
          only && t.s < 0 && [`$${this.spliced(t, items, items.map((x) => ({ ...x, s: -x.s as 1 | -1 })))}$`, 'かっこの前が $-$ だから、中の符号は、ぜんぶ変わるよ'],
        ], undefined, sameRoot),
    };
  }
  private badMid(a: Item, Y: Item, Y2: Item, c: Item, n: number): string {
    const d = Y.s * V(this.o1(Y)) * Y2.s * V(this.o1(Y2));
    return `$${this.sum([a], BARE, false)}${d < 0 ? '-' : '+'}${surdMx(Math.abs(d), n)}${this.sum([{ ...c, plus: true }], BARE, false)}$`;
  }
  /** items の所を、alt に入れかえた式（まちがいの選択肢に使う） */
  private spliced(t: Item, items: readonly Item[], alt: readonly Item[]): string {
    void t;
    const at = this.items.indexOf(items[0]);
    if (at < 0) return this.sum(alt, BARE, false);
    return this.sum([...this.items.slice(0, at), ...alt, ...this.items.slice(at + items.length)], BARE, true);
  }

  /* ---- √が同じ項をまとめる ---- */
  private sumOf(g: readonly Item[]): Item {
    const r = this.sumRad(g);
    if (!r.length) return { id: this.nid('i'), s: 1, neg: 0, up: [], dn: [], zero: true };
    return this.fromRT(r[0]);
  }
  private gatherSum(a: readonly Item[]): { items: Item[]; merge: Rec } {
    const items: Item[] = [],
      merge: Rec = {};
    for (const n of uniq(a.map((t) => this.rt(t).n))) {
      const g = a.filter((t) => this.rt(t).n === n);
      if (g.length === 1) {
        items.push(g[0]);
        continue;
      }
      const s = this.sumOf(g);
      if (s.zero) continue;
      items.push(s);
      merge[s.id] = g.map((t) => t.id);
    }
    return { items, merge };
  }
  private collect(): void {
    const a = this.items;
    const ns = uniq(a.map((t) => this.rt(t).n));
    const like = ns.map((n) => a.filter((t) => this.rt(t).n === n)).filter((g) => g.length > 1);
    if (!like.length) {
      if (!this.rows && a.length > 1) this.cannot();
      return;
    }
    const root = like.find((g) => this.rt(g[0]).n > 1);
    const sorted = ns.flatMap((n) => a.filter((t) => this.rt(t).n === n));
    const say = like.map((g) => `$${this.sum(g, BARE, false)}=${rMx(this.sumRad(g))}$`);
    const label = root ? '√が同じ項をまとめる' : '数の項をまとめる';
    const before = [...sorted];
    this.group(
      { label, goal: root ? '√が同じ項を、1つにまとめる' : '数だけの項を、1つにまとめる', desc: say.join('、') },
      () => {
        /* 集める */
        const moved = sorted.some((t, i) => t !== a[i]);
        if (moved) {
          this.items = sorted;
          this.joined = true;
          this.put(root ? '√が同じ項を集める' : '数の項を集める', root ? '色が同じ項を、となりに集める' : '数だけの項を、となりに集める', { why: whyGather(this.sum(a, BARE, false), this.sum(sorted, BARE, false)) });
        }
        /* 通分 */
        const need = like.filter((g) => uniq(g.map((t) => this.den(t))).length > 1);
        if (need.length) {
          const merge: Rec = {},
            text: string[] = [];
          const was = this.sum(need[0], BARE, false);
          for (const g of need) {
            const L = g.reduce((l, t) => lcm(l, this.den(t)), 1);
            for (const t of g) {
              const d = this.den(t);
              if (d === L) continue;
              const u = t.up.find((f): f is Surd => f.k === 's' && !blank(f)) ?? (t.up[0] as Surd);
              const was = this.body(t, BARE);
              const c: Tile = { id: this.nid(), v: (V(u.o) * L) / d },
                D: Tile = { id: this.nid(), v: L };
              merge[c.id] = u.o.map((x) => x.id);
              u.o = [c];
              t.up = [u];
              t.dn = [{ k: 's', id: this.nid('q'), o: [D], i: [] }];
              this.touch(t);
              text.push(`$${was}=${this.body(t, BARE)}$`);
            }
          }
          this.put('通分する', text.join('、'), { merge, why: whyDen(this.rt(need[0][0]).n, this.den(need[0][0]), was, this.sum(need[0], BARE, false)) });
        }
        /* 外の数のたし算を見せる */
        this.joined = true;
        const m1: Rec = {};
        const roots = like.filter((g) => this.rt(g[0]).n > 1);
        if (roots.length) {
          this.items = ns.flatMap((n) => {
            const g = this.items.filter((t) => this.rt(t).n === n);
            if (n === 1 || g.length < 2) return g;
            const b: Item = { id: this.nid('i'), s: 1, neg: 0, up: [], dn: [], bundle: g };
            m1[b.id] = g.map((t) => t.id);
            return [b];
          });
          const g = roots[0],
            cs = g.map((t) => this.rt(t).c);
          this.put('外の数だけを計算する', `$√{${this.rt(g[0]).n}}$ は、そのまま。外の数だけを計算する`, {
            merge: m1,
            why: cs.every((c) => c.d === 1) ? whyLike(this.rt(g[0]).n, cs.map((c) => c.n)) : whyLikeFrac(this.rt(g[0]).n, g.map((t) => t.s * V(this.o1(t))), this.den(g[0])),
          });
        }
        /* まとめる */
        const m2: Rec = {};
        const out: Item[] = [];
        let raw = false;
        for (const t of ns.flatMap((n) => {
          const b = this.items.find((x) => x.bundle && this.rt(x.bundle[0]).n === n);
          return b ? [{ g: b.bundle!, from: [b.id] }] : [{ g: this.items.filter((x) => !x.bundle && this.rt(x).n === n), from: this.items.filter((x) => !x.bundle && this.rt(x).n === n).map((x) => x.id) }];
        })) {
          if (t.g.length === 1) {
            out.push(t.g[0]);
            continue;
          }
          const L = t.g.reduce((l, x) => lcm(l, this.den(x)), 1),
            c = t.g.reduce((s, x) => s + (x.s * V(this.o1(x)) * L) / this.den(x), 0),
            n = this.rt(t.g[0]).n;
          if (c === 0) continue;
          const s = this.fromRT({ c: Q(c), n });
          if (L > 1) {
            s.dn = [{ k: 's', id: this.nid('q'), o: [{ id: this.nid(), v: L }], i: [] }];
            if (gcd(c, L) > 1) raw = true;
          }
          m2[s.id] = t.from;
          out.push(s);
        }
        this.items = out;
        this.joined = false;
        const rest = out.map((t) => this.rt(t));
        this.put('まとめる', say.join('、'), {
          merge: m2,
          ...(roots.length || !this.rooty ? {} : { why: whyNumbers(rest.find((t) => t.n > 1), rest.find((t) => t.n === 1), this.sum(before, BARE, false), this.sum(out, BARE, false) || '0') }),
        });
        if (raw)
          for (const t of out)
            if (t.dn.length) {
              this.finishFrac(t);
            }
        for (const t of out) if (!t.dn.some((f) => f.k === '(' || !blank(f))) t.dn = [];
      },
      () => this.askCollect(before, like),
    );
  }
  private askCollect(a: readonly Item[], like: readonly Item[][]): Quiz[] {
    const ok = this.bare();
    const out: Quiz[] = [];
    const T = (t: Item): string => `$${this.sum([{ ...t, plus: false }], BARE, false)}$`;
    const ns = uniq(a.map((t) => this.rt(t).n));
    if (ns.length > 1 && a.length > 2) {
      const g = like.find((x) => this.rt(x[0]).n > 1) ?? like[0];
      const other = a.find((t) => this.rt(t).n !== this.rt(g[0]).n)!;
      out.push(
        ...choose('まとめられるのは、どれとどれ？', g.map(T).join(' と '), [
          [`${T(g[0])} と ${T(other)}`, '√の中の数が、ちがっているよ'],
          ['ぜんぶの項', '√の中がちがう項は、まとめられないよ'],
        ]),
      );
    }
    const fin = this.value;
    const show = (r: readonly RT[]): string => `$${r.length ? r.map((t, i) => rtMx(t, i === 0)).join('') : '0'}$`;
    const cur = this.items.map((t) => this.rt(t));
    const ng: ([string, string] | null | false)[] = [];
    const g = like.find((x) => this.rt(x[0]).n > 1);
    if (g) {
      const n = this.rt(g[0]).n,
        cs = g.map((t) => this.rt(t).c),
        c = cs.reduce((s, x) => qadd(s, x), Q(0));
      const w = (x: RT): RT[] => cur.map((t) => (t.n === n ? x : t));
      if (c.n !== 0) ng.push([show(w({ c, n: n * 2 })), `√の中は、たさないよ。$√{${n}}$ が何個あるかを数えよう`]);
      if (cs.some((x) => Math.abs(x.n) === 1 && x.d === 1) && c.n !== 0) {
        const k = qadd(c, qneg(cs.find((x) => Math.abs(x.n) === 1 && x.d === 1)!));
        if (k.n !== 0) ng.push([show(w({ c: k, n })), `$√{${n}}$ は、$1√{${n}}$ のこと。外の数は $1$ だよ`]);
      }
      if (cs.some((x) => x.n < 0)) {
        const k = cs.reduce((s, x) => qadd(s, qabs(x)), Q(0));
        ng.push([show(w({ c: k, n })), '$-$ の項は、ひき算だよ']);
      }
      if (c.n !== 0) ng.push([show(w({ c: qmul(c, Q(1)), n: 1 })), `$√{${n}}$ は、消えずに残るよ`]);
    }
    /* 種類のちがう項まで、まとめてしまう */
    if (cur.length === 2 && cur.every((t) => t.c.d === 1)) {
      const [x, y] = cur,
        bad = wrongAdd(x, y);
      if (bad.c.n !== 0) ng.unshift([show([bad]), x.n === 1 || y.n === 1 ? '数だけの項と、√のついた項は、まとめられないよ' : `$√{${x.n}}$ と $√{${y.n}}$ は、ちがう種類。まとめられないよ`]);
    }
    if (!g) {
      const c = cur.find((t) => t.n === 1),
        r = cur.find((t) => t.n > 1);
      const nums = like[0].map((t) => this.rt(t).c),
        last = nums[nums.length - 1];
      const minus = nums.some((x) => x.n < 0),
        plus = nums.some((x) => x.n > 0);
      const put = (k: Rat, more: RT[] = cur): string => show((c ? more.map((t) => (t.n === 1 ? { ...t, c: k } : t)) : [{ c: k, n: 1 }, ...more]).filter((t) => t.c.n));
      if (minus && plus) ng.push([put(nums.reduce((s, x) => qadd(s, qabs(x)), Q(0))), '$-$ の項は、ひき算だよ']);
      /* 数を、√が何個あるかの数に入れてしまう：5+2√10+2 → 5+4√10 */
      if (r && nums.length === 2 && last.d === 1 && r.c.d === 1) ng.push([put(nums[0], cur.map((t) => (t === r ? { ...t, c: qadd(t.c, last) } : t))), `$${nMx(qabs(last))}$ は、√のついていない数。$√{${r.n}}$ の個数ではないよ`]);
      if (c && c.c.n < 0) ng.push([put(qabs(c.c)), plus ? 'ひく数のほうが大きいから、$0$ より小さい数になるよ' : '$-$ の項だけだから、$0$ より小さい数になるよ']);
      if (c && c.c.n > 0 && minus) ng.push([put(qneg(c.c)), '$+$ の項のほうが大きいから、$0$ より大きい数になるよ']);
      if (!minus && !r) ng.push([put(nums[0]), `うしろの $${nMx(last)}$ も、たすよ`]);
      if (!minus) ng.push([put(nums.slice(1).reduce((s, x) => qadd(s, qneg(x)), nums[0])), 'どれも $+$ の項だから、たし算だよ']);
      if (minus && !plus) ng.push([put(nums.slice(1).reduce((s, x) => qadd(s, qneg(x)), nums[0])), '$-$ の項は、さらにひくよ']);
    }
    void fin;
    out.push(...choose('まとめると、どれ？', `$${ok}$`, ng, undefined, sameRoot));
    return out;
  }
  /** はじめから、まとめられる項が無いとき（√2+√3 など） */
  private cannot(): void {
    const ts = this.items.map((t) => this.rt(t));
    const irr = ts.filter((t) => t.n > 1);
    const n = irr[0]?.n ?? 2,
      other = ts.find((t) => t.n !== n)!;
    const num = other.n === 1;
    if (ts.length === 2 && ts.every((t) => t.c.n > 0)) this.versus = wrongAdd(ts[0], ts[1]);
    const desc = num ? '数だけの項と、√のついた項は、種類がちがう' : '√の中の数がちがう項は、種類がちがう';
    this.group(
      { label: 'まとめられるか見る', goal: '√が同じ項が、あるかどうかを見る', desc },
      () =>
        this.put('このままが答え', desc, {
          force: true,
          why: num
            ? why(
                '数と√は、まとめられないの？',
                `$${rtMx(other)}$ と $√{${n}}$ は、**種類がちがう**項。文字の式で $2+x$ を $2x$ とできないのと同じ。`,
                [{ lines: ctr(`2+√3≒2+1.732=3.732`), note: '$2√3≒3.464$ とは、ちがう数' }],
              )
            : whyNotAdd(irr[0].n, irr[1]?.n ?? 3),
        }),
      () =>
        choose('この式は、もっとまとめられる？', 'まとめられない。このままが答え', [
          ts.length === 2 && [`まとめられる。$${rtMx(wrongAdd(ts[0], ts[1]))}$ になる`, num ? '数だけの項と、√のついた項は、まとめられないよ' : '√の中がちがう項は、たせないよ'],
          ts.length > 2 && ['ぜんぶ、1つにまとめられる', '√の中の数を、くらべてみよう'],
        ], undefined, sameRoot),
    );
  }

  /** たしかめの文：小数で、もとの式と答えの大きさをくらべる */
  check(): string {
    return this.checked();
  }
  /** 答えの項の分母が、どれも同じとき：1つの分数にまとめた書き方もある（√6/3+√3/3 と (√6+√3)/3） */
  private oneFrac(): string {
    if (this.value.length < 2 || this.items.some((t) => !this.flat(t))) return '';
    const r = this.items.filter((t) => !t.zero).map((t) => this.rt(t)),
      d = r[0].c.d;
    if (d === 1 || r.some((t) => t.c.d !== d)) return '';
    return ` 1つの分数にまとめて、$[${r.map((t, i) => rtMx({ c: Q(t.c.n), n: t.n }, i === 0)).join('')}/${d}]$ と書いてもよい。`;
  }
  private checked(): string {
    const e = this.chain[0].e,
      v = rnum(this.value),
      ans = this.answer;
    const cut = (x: number, k: number): string => (Math.abs(x - Math.round(x)) < 1e-9 ? String(Math.round(x)) : x.toFixed(Math.abs(x) >= 100 ? 1 : k));
    const ts = e.k === '+' ? e.a : e.k === '*' ? e.a : [];
    const small = (x: E): boolean => {
      const y = strip(x);
      return y.k === 'n' || y.k === 'q' || (y.k === '*' && y.a.length === 2 && y.a.every((t) => t.o === '' && (t.e.k === 'n' || t.e.k === 'q')));
    };
    /* まとめられない式：まちがえた形とは、ちがう大きさになることをたしかめる */
    if (plainE(e) === ans && e.k === '+' && e.a.length === 2 && e.a.every((t) => t.s > 0)) {
      const [x, y] = this.value;
      const bad = wrongAdd(x, y);
      return `小数で見ると、$${ans}≒${cut(v, 3)}$、$${rtMx(bad)}≒${cut(rnum([bad]), 3)}$。大きさがちがうから、$${rtMx(bad)}$ にはできない！`;
    }
    if (plainE(e) === ans && e.k === '+') return `√の中の数は、${uniq(this.value.map((t) => t.n)).filter((n) => n > 1).map((n) => `$${n}$`).join('、')}。同じ数が1組も無いから、これ以上まとめられない！`;
    const same = (Math.abs(v - Math.round(v)) < 1e-9 ? `答えの $${ans}$ と合っている！` : `答えの $${ans}$ も約 $${cut(v, 2)}$ で、同じ大きさ！`) + this.oneFrac();
    if (ts.length > 1 && ts.length <= 3 && ts.every((t) => small(t.e)) && ts.some((t) => strip(t.e).k !== 'n')) {
      const each = ts.filter((t) => strip(t.e).k !== 'n').map((t) => `$${plainE(strip(t.e))}≒${cut(evalE(t.e), 3)}$`.replace(/≒(\d+)\$$/, '=$1$'));
      return `小数で見ると、${[...new Set(each)].join('、')} だから、もとの式は約 $${cut(v, 2)}$。${same}`;
    }
    return `√を小数になおして計算すると、もとの式は約 $${cut(v, 2)}$。${same}`;
  }
}
interface Expand {
  items: Item[];
  /** 前後に、かける数や − が残るとき：かっこのまま、もとの項の中に置く */
  keep?: Fac[];
  merge: Rec;
  label: string;
  goal: string;
  desc: string;
  why: Why;
  quiz: (ok: string, before: string) => Quiz[];
}

/* ---- 小さな道具 ---- */
const ints = (s: string): [number, number] => {
  const m = /^\[(\d+)\/(\d+)\]$/.exec(s)!;
  return [Number(m[1]), Number(m[2])];
};
/** 打った式の記法（1けたの √ も √{…} にそろえる） */
function plainE(e: E): string {
  switch (e.k) {
    case 'n':
      return e.s;
    case 'v':
      return e.v;
    case '+':
      return e.a.map((t, i) => (t.s < 0 ? '-' : i || t.plus ? '+' : '') + plainE(t.e)).join('');
    case '*':
      return e.a.map((t) => (t.o === '*' ? '×' : t.o === '/' ? '÷' : '') + plainE(t.e)).join('');
    case '^':
      return `${plainE(e.b)}^{${plainE(e.n)}}`;
    case '(':
      return `(${plainE(e.e)})`;
    case '/':
      return `[${plainE(e.n)}/${plainE(e.d)}]`;
    case 'q':
      return `√{${plainE(e.e)}}`;
  }
}
function hasDiv(e: E): boolean {
  switch (e.k) {
    case '*':
      return e.a.some((t) => t.o === '/' || hasDiv(t.e));
    case '(':
      return hasDiv(e.e);
    case '+':
      return e.a.length === 1 && hasDiv(e.a[0].e);
    default:
      return false;
  }
}
/** 札の図に、いくつの札がならぶか（多すぎると、小さくて読めない） */
const primesIn = (it: Item): number =>
  Math.max(
    ...[it.up, it.dn].map((fs) =>
      fs.reduce((n, f) => n + (f.k === 's' ? f.i.reduce((s, t) => s + Math.max(1, primes(t.v || 1).length), 0) + f.o.length : f.n * 2), 0),
    ),
  );
const ghost = (s: Surd, x: string): Surd => ({ ...s, id: s.id + x, o: s.o.map((t) => ({ ...t, id: t.id + x })), i: s.i.map((t) => ({ ...t, id: t.id + x })) });
const pairIn = (ts: readonly Tile[]): boolean => ts.some((t, i) => ts.some((u, j) => j > i && u.v === t.v));
/** 同じ数の札を2まいずつ組にして、前に集める。まとまる動き（式）を返す */
function pairUp(s: Surd): Rec {
  const ts = real(s.i),
    pr: Tile[] = [],
    left: Tile[] = [],
    link: Rec = {};
  for (const v of uniq(ts.map((t) => t.v))) {
    const g = ts.filter((t) => t.v === v);
    while (g.length > 1) {
      const a = g.shift()!,
        b = g.shift()!;
      pr.push({ id: a.id, v, tw: b.id });
      link[a.id] = [b.id];
    }
    left.push(...g);
  }
  s.i = [...pr, ...left];
  return link;
}
/** 2つ組の1まいを外へ出す（もう1まいは、重なって消える）。図の動きを返す */
function pullOut(s: Surd): Rec {
  const link: Rec = {};
  const pr = s.i.filter((t) => t.tw);
  for (const t of pr) {
    link[t.id] = [t.tw!];
    s.o.push({ id: t.id, v: t.v });
  }
  s.i = s.i.filter((t) => !t.tw);
  return link;
}
const R0 = (t: Item): number => t.dn.reduce((p, f) => p * (f.k === 's' ? V(f.i) : 1), 1);
/** 式の中の √n を to に入れかえ、ほかの √ は簡単な形にする（まちがいの選択肢に使う） */
function swapIn(s: string, n: number, to: string, all: readonly number[]): string {
  let used = false;
  const glue = (c: string, t: string): string => (c && /^\d/.test(t) ? `${c}×${t}` : c + t);
  return s.replace(/(\d*)√\{(\d+)\}/g, (_m, c: string, x: string) => {
    const v = Number(x);
    if (v === n && !used) {
      used = true;
      return glue(c, to);
    }
    const { k, m } = simpRoot(v);
    return all.includes(v) && k > 1 ? glue(c, surdMx(k, m)) : `${c}√{${x}}`;
  });
}

/* ---- まわりの「なぜ？」 ---- */

const whyFirst = (ns: readonly number[]): Why => {
  const N = ns.reduce((a, b) => a * b, 1);
  return why(
    'なぜ、先に簡単にするの？',
    '先に簡単にしておくと、**かける数が小さくてすむ**。',
    [
      { lines: ctr(`${ns.map((n) => `√{${n}}`).join('×')}=√{${N}}`), note: `そのままかけると、$${N}$ の中から2つ組をさがすことになって、たいへん` },
      { lines: ctr(`${ns.map((n) => surdMx(simpRoot(n).k, simpRoot(n).m)).join('×')}`), note: '先に簡単にすると、小さい数のかけ算になる' },
    ],
  );
};
const whySearch = (ns: readonly number[], N: number): Why =>
  why(
    'なぜ、かけてしまわないの？',
    '√の中は、あとで2つ組をさがす。**かける前のほうが、組を見つけやすい**。',
    [
      { lines: ctr(`√{${ns.join('×')}}=√{${N}}`), note: `かけてしまうと、$${N}$ をもう一度分けなおすことになる` },
      { lines: ctr(`√{${ns.map((n) => primes(n).join('×')).join('×')}}`), note: '分けてならべると、同じ数がすぐ見つかる' },
    ],
  );
/** 外の数どうし・√の中どうしをかけてよいわけ。その問題の数で：3×2√5 → 3×2×√5 → 6√5 */
const whyOutside = (a: readonly { c: number; n: number }[]): Why => {
  const T = a.filter((t) => t.c > 1 || t.n > 1).slice(0, 3);
  const outs = T.map((t) => t.c).filter((c) => c > 1),
    ins = T.map((t) => t.n).filter((n) => n > 1);
  const raw = T.map((t) => [t.c > 1 ? `#a{${t.c}}` : '', t.n > 1 ? `#b{√{${t.n}}}` : ''].join('')).join('×'),
    apart = [...outs.map((c) => `#a{${c}}`), ...ins.map((n) => `#b{√{${n}}}`)].join('×');
  const out = outs.reduce((p, c) => p * c, 1);
  return why(
    ins.length > 1 ? 'どうして、外は外、中は中でかけるの？' : 'なぜ、外の数だけをかけるの？',
    `$${T.find((t) => t.c > 1 && t.n > 1) ? `${surdMx(T.find((t) => t.c > 1 && t.n > 1)!.c, T.find((t) => t.c > 1 && t.n > 1)!.n)}$ は $${T.find((t) => t.c > 1 && t.n > 1)!.c}×√{${T.find((t) => t.c > 1 && t.n > 1)!.n}}` : `2√3$ は $2×√3`}$ のこと。かけ算だけの式は、**順番を入れかえてもよい**。`,
    [{ lines: [calc0(raw), ...(apart === raw ? [] : [calc(apart)]), calc(`${out > 1 || !ins.length ? out : ''}${ins.length ? `√{${ins.join('×')}}` : ''}`)], note: '#a{外の数}と #b{√の数}に分けて、ならべなおした' }],
    '外の数と√の中の数を、かけないこと。$2×√3$ は $√6$ ではないよ。',
  );
};
const whyEnd = (c: number, n: number): Why | undefined =>
  n === 1
    ? undefined
    : why(
        'これで、答えになったの？',
        '√の中が、**2つ組の無い自然数**になったら終わり。',
        [
          { lines: ctr(primes(n).length > 1 ? `${n}=${primes(n).join('×')}` : String(n)), note: primes(n).length > 1 ? '同じ数の2つ組が、もう無い' : `$${n}$ は素数。これ以上、分けられない` },
          ...(c > 1 ? [{ text: `$${surdMx(c, n)}$ は「$√{${n}}$ の $${c}$ 倍」という意味だよ。` }] : []),
        ],
      );
/** √n が、もう小さくできないわけ */
const whyStay = (n: number): Why => {
  const r = Math.floor(Math.sqrt(n));
  return why(
    'どんな数なら、小さくできるの？',
    '√の中に、$2^2=4$、$3^2=9$、$5^2=25$ のような**2乗の数がかくれている**とき、小さくできる。',
    [
      { lines: ctr(primes(n).length > 1 ? `${n}=${primes(n).join('×')}` : String(n)), note: primes(n).length > 1 ? '同じ数の2つ組が無いので、2乗の数はかくれていない' : `$${n}$ は、$1$ と $${n}$ でしかわれない` },
      { lines: ctr(`${r}^2=${r * r}、${r + 1}^2=${(r + 1) ** 2}`), note: `$${n}$ は、この間の数。だから、$√{${n}}$ は $${r}$ と $${r + 1}$ の間の、きりのよくない数` },
    ],
  );
};
const whyFrac = (o: string | null, was: string, now: string): Why =>
  why(
    'なぜ、分数の形にするの？',
    '$a÷b=[a/b]$。分数にすると、**何と何を約分できるか**が見やすくなる。',
    [
      { lines: [calc0(was), calc(now)], note: '$÷$ のうしろの数が分母。ほかの数は、分子に書く' },
      { lines: ctr('6÷2×5=[6×5/2]=15'), note: 'ふつうの数でも、同じようにできる' },
    ],
    o ? `$÷${o}$ は、$${o}$ の**ひとまとまり**でわること。$${o.replace(/√.*/, '')}$ も √ も、分母に入る。` : '分母に入るのは、$÷$ のすぐうしろの数だけ。',
  );
const whyOneFrac = (was: string, now: string): Why =>
  why(
    '分数と√のかけ算は？',
    '分数のかけ算と同じ。整数や√のついた数は、**分子**にかける。',
    [
      { lines: [calc0(was), calc(now)], note: '分子どうし、分母どうしをかけて、1つの分数にした' },
      { lines: ctr('[1/2]×6=[1×6/2]=3'), note: '$6$ の半分は $3$。分子にかけるから、正しい答えになる' },
    ],
    '分母にかけないこと。',
  );
const whySquare = (o: number, n: number): Why | undefined => (n > 1 ? whySquareOf(o, n) : undefined);
const whySquareOf = (o: number, n: number): Why =>
  why(
    '√の数を2乗すると、どうなるの？',
    `$√a$ は「2乗すると $a$ になる数」。だから、$(√a)^2=a$。`,
    [{ lines: o > 1 ? [calc0(`(${surdMx(o, n)})^2`), calc(`${surdMx(o, n)}×${surdMx(o, n)}`), calc(`${o}×${o}×√{${n}}×√{${n}}`), calc(`${o * o}×${n}=${o * o * n}`)] : [calc0(`(√{${n}})^2`), calc(`√{${n}}×√{${n}}`), calc(String(n))], note: o > 1 ? '外の数も、2乗する' : '√がとれるだけ' }],
    o > 1 ? `外の $${o}$ を2乗しわすれないこと。` : `$${n}$ を2乗した $${n * n}$ にはならないよ。`,
  );
const whyGather = (was: string, now: string): Why =>
  why(
    '項をならべかえても、いいの？',
    '式は「項」のたし算。**ならべる順番を変えても**、答えは同じ。',
    [
      { lines: [calc0(was), calc(now)], note: '前の符号も、項といっしょに動かす' },
      { lines: ctr('3-1+4=3+4-1=6'), note: 'ふつうの数でも、順番を変えて計算できる' },
    ],
    '動かすときに、前の符号を置いていかないこと。',
  );
const whyDen = (n: number, L: number, was: string, now: string): Why =>
  why('なぜ、通分するの？', '分母をそろえると、**同じ大きさの√がいくつ分か**で数えられる。', [{ lines: [calc0(was), calc(now)], note: `どれも、$[√{${n}}/${L}]$ の何個分かで表せた` }]);
/** 分母がそろった項をまとめるわけ。cs は外の数の分子、L は分母 */
const whyLikeFrac = (n: number, cs: readonly number[], L: number): Why => {
  const r = `√{${n}}`,
    sum = cs.reduce((a, b) => a + b, 0);
  return why(
    '√が同じ項は、なぜまとめられるの？',
    `$[${r}/${L}]$ を**1つのまとまり**と見て、それが何個あるかを計算する。`,
    [
      {
        lines: [calc0(cs.map((c, i) => `${c < 0 ? '-' : i ? '+' : ''}[${surdMx(Math.abs(c), n)}/${L}]`).join('')), calc(`[(${cs.map((c, i) => `${c < 0 ? '-' : i ? '+' : ''}${Math.abs(c)}`).join('')})${r}/${L}]`), calc(sum ? `${sum < 0 ? '-' : ''}[${surdMx(Math.abs(sum), n)}/${L}]` : '0')],
        note: '分数のたし算と、同じ考え方。分母は、そのまま',
      },
    ],
    `√の中の数も、分母の $${L}$ も、たさないこと。`,
  );
};
const whyNumbers = (rest: RT | undefined, num: RT | undefined, was: string, now: string): Why =>
  rest
    ? why(
        '√の項は、なぜ残るの？',
        `数だけの項どうしは、ふつうにたせる。$√{${rest.n}}$ のついた項は**種類がちがう**ので、そのまま残す。`,
        [{ lines: [calc0(was), calc(now)], note: '文字の式で $5+2x+2=7+2x$ とするのと同じ' }],
        num ? `数と√を、1つにまとめることはできない。$${rtMx(wrongAdd(num, rest))}$ としないこと。` : undefined,
      )
    : why('ここは、何をしているの？', '√が消えて、**ふつうの数の計算**になった。', [{ lines: ctr(`${was}=${now}`), note: '√どうしのかけ算で、√がとれたから' }]);
const whyMinus = (s: 1 | -1, was: string, now: string): Why =>
  s < 0
    ? why(
        'かっこの前の − は、どうするの？',
        'かっこの前の $-$ は「$-1$ をかける」こと。中の**すべての項の符号が変わる**。',
        [
          { lines: [calc0(was), calc(now)], note: '中の項の符号が、ぜんぶ変わった' },
          { lines: [calc0('10-(5-2)=10-3=7'), calc0('10-5+2=7')], note: 'ふつうの数で、たしかめても同じ' },
        ],
        'うしろの項の符号を、変えわすれないように。',
      )
    : why('かっこを、そのままはずせるの？', 'かっこの前が $+$ のときは、**そのまま**はずせる。', [{ lines: [calc0(was), calc(now)], note: 'どの項の符号も、変わらない' }]);
const whyEach = (was: string, now: string): Why =>
  why(
    '分子に項が2つあるときは？',
    '分数の線は、かっこと同じはたらき。分子の**どの項も**、分母でわる。',
    [
      { lines: [calc0(was), calc(now)], note: '分子の項を、1つずつ分母でわった' },
      { lines: [ctr('[6+4/2]=[10/2]=5'), ctr('[6/2]+[4/2]=3+2=5')], note: 'ふつうの数で、たしかめても同じ' },
    ],
    '片方の項だけを、約分してはいけない。',
  );
function whyDist(c: string, ts: readonly string[], rs: readonly RT[], cr: RT | undefined): Why {
  const h = c.replace('-', '');
  const ok = !!cr && cr.c.n > 0 && ts.length === 2 && rs.every((r) => r.c.n > 0);
  const blocks: Why['blocks'] = [];
  if (ok) {
    const s: Shot<TSnap> = { scene: { view: { x0: 0, x1: 1, y0: 0, y1: 1 }, els: [], alt: '' }, link: {}, snap: { k: 't', rows: [{ t: h, v: 1 }], cols: rs.map((r, i) => ({ t: ts[i], v: rnum([r]) })), cell: [ts.map((t, i): Cell => ({ t: `${h}×${t}`, pen: i ? 'c' : 'a', neg: false }))], alt: `たて ${plain(h)}、よこ ${ts.map((t) => plain(t)).join('＋')} の長方形を、2つに分けた図` } };
    buildTables([s]);
    blocks.push({ fig: s.scene, note: `長方形の面積で見ると、$${h}$ は両方の部分にかかっている` });
  }
  const L = [calc0(`${c}(${ts.map((t, i) => (i && !t.startsWith('-') ? '+' : '') + t).join('')})`), calc(ts.map((t, i) => `${i ? '+' : ''}#e{${i && c.startsWith('-') ? `(${c})` : c}}×${t.startsWith('-') ? `(${t})` : t}`).join(''))];
  /* この問題の式が長くて1行に入らないときは、小さい例で見せる */
  blocks.push(L.every((l) => lineMinWidth(l) < LIM) ? { lines: L, note: `$${c}$ を、${ts.length > 2 ? 'どの項にも' : 'どちらの項にも'}かける` } : { lines: [calc0('√2(√5+√3-1)'), calc('#e{√2}×√5+#e{√2}×√3-#e{√2}×1')], note: '小さい例。前の数を、どの項にもかける' });
  return why(h.includes('√') ? 'かっこの前の√は、どこにかけるの？' : 'かっこの前の数は、どこにかけるの？', '分配法則：$a(b+c)=ab+ac$。√があっても、中の**すべての項**にかける。', blocks, 'うしろの項に、かけわすれないように。');
}
/** かけ算の表。(rows の和)×(cols の和) の展開で、かけ算が何組あるかを見せる。dim は、うすくするます（たすと消える組）の番号 */
export function productFig(rows: readonly RT[], cols: readonly RT[], dim: readonly [number, number][] = []): Scene {
  const s: Shot<TSnap> = {
    scene: { view: { x0: 0, x1: 1, y0: 0, y1: 1 }, els: [], alt: '' },
    link: {},
    snap: {
      k: 't',
      rows: rows.map((r) => ({ t: rtMx(r), v: rnum([r]) })),
      cols: cols.map((r) => ({ t: rtMx(r), v: rnum([r]) })),
      cell: rows.map((r, i) =>
        cols.map((c, j): Cell => {
          const p = rmul([r], [c])[0];
          return { t: rtMx(p), pen: p.n === 1 ? 'b' : 'a', neg: p.c.n < 0, ...(dim.some(([a, b]) => a === i && b === j) ? { dim: true } : {}) };
        }),
      ),
      alt: `たてに ${rows.map((r) => plain(rtMx(r))).join('、')}、よこに ${cols.map((r) => plain(rtMx(r))).join('、')} をならべた、かけ算の表`,
    },
  };
  buildTables([s]);
  return s.scene;
}
/** かけ算の表の図つきの、乗法公式のわけ */
const whyTable = (title: string, rule: string, rows: readonly RT[], cols: readonly RT[], note: string, dim: readonly [number, number][] = [], warn?: string): Why => why(title, rule, [{ fig: productFig(rows, cols, dim), note }], warn);
const whySquareSum = (A: RT, B: RT, minus: boolean): Why => {
  const m = rmul(rmul([A], [B]), rq(2));
  return whyTable(
    'まん中の項は、どこから出てくるの？',
    minus ? '$(a-b)^2=a^2-2ab+b^2$。同じかけ算が**2つ**あるので、$2ab$ になる。' : '$(a+b)^2=a^2+2ab+b^2$。同じかけ算が**2つ**あるので、$2ab$ になる。',
    [A, B],
    [A, B],
    `かけ算は、ぜんぶで4つ。ななめの2つが同じなので、合わせて $${rMx(m)}$`,
    [],
    `$${rMx(rmul([A], [A]))}$ と $${rMx(rmul([B], [B]))}$ だけをたして終わりにしないこと。`,
  );
};
const whyConj = (A: RT, B: RT): Why =>
  whyTable('なぜ、まん中の項が消えるの？', '$(a+b)(a-b)=a^2-b^2$。$-ab$ と $+ab$ で、たすと $0$。**まん中が消える**。', [A, { c: qabs(B.c), n: B.n }], [A, { c: qneg(qabs(B.c)), n: B.n }], 'うすい2つのますは、符号だけがちがうので、たすと $0$', [
    [0, 1],
    [1, 0],
  ]);
const whyCommon = (n: number, a: number, b: number): Why =>
  whyTable(
    'まん中の項は、どうして和になるの？',
    'まん中の項は、$a$ 個分と $b$ 個分が**集まったもの**。だから、外の数は、和の $a+b$ になる。',
    [{ c: Q1, n }, { c: Q(a), n: 1 }],
    [{ c: Q1, n }, { c: Q(b), n: 1 }],
    `青いますの2つが、$√{${n}}$ の項。外の数をたすと、まん中の項になる`,
  );
const whyFour = (p: readonly RT[], q: readonly RT[]): Why =>
  whyTable('かけ算は、いくつあるの？', '前のかっこの**どの項も**、後ろのかっこの**どの項にも**かける。', p.slice(0, 3), q.slice(0, 3), `ますの数だけ、かけ算がある。${p.length}×${q.length} で ${p.length * q.length}つ`, [], 'かけわすれが無いか、ますの数でたしかめよう。');

/* ==== ほかの単元から、1まとまりで使う ==== */

export interface FoldOpt {
  /** まとまりの名前・目的・説明（省くと、式の形から決める） */
  label?: string;
  goal?: string;
  desc?: string;
  /** 1行の置き方。例：(m) => eq('x', m) */
  line?: (mx: string, first: boolean) => Line;
  /** やってみるの問いを出すか（省くと出す）。自分の問いを渡してもよい */
  quiz?: boolean | Quiz[];
  pre?: string;
  /** 行ごとの図。RootOpt の fig と同じ */
  fig?: (now: string, i: number) => Scene;
}
/** 1まとまりにするときの、名前・目的・問い。式の形と、そこでよくあるまちがいから決める */
function foldInfo(e: E, src: string, v: Rad): GroupOpt & { quiz: Quiz[] } {
  const ok = `$${rMx(v)}$`,
    y = strip(e),
    t1 = v.length === 1 ? v[0] : null;
  const f = (c: Rat, n: number): string => `$${rMx(rmul([{ c, n: 1 }], rroot(n)))}$`,
    raw = (c: Rat, n: number): string => `$${rMx([{ c, n }])}$`;
  const desc = src === rMx(v) ? 'これ以上、小さくできない' : `$${src}=${rMx(v)}$`;
  if (y.k === 'q') {
    const x = strip(y.e);
    if (x.k === 'n' && x.v.d === 1) {
      const n = x.v.n,
        { k, m } = simpRoot(n);
      return {
        label: m === 1 ? '√をはずす' : '√の中を簡単にする',
        goal: m === 1 ? '√を使わない数にする' : '√の中を、できるだけ小さい自然数にする',
        desc,
        quiz: choose(`$√{${n}}$ を簡単にすると、どれ？`, ok, [
          m > 1 && [raw(Q(k * k), m), '外へ出るのは、2つ組につき1つだけだよ'],
          m > 1 && [raw(Q(m), k), '外へ出るのは、2つ組になっている数だよ'],
          m > 1 && primes(k).length > 1 && [raw(Q(primes(k)[0]), n / primes(k)[0] ** 2), '√の中に、まだ2つ組が残っているよ'],
          m > 1 && [raw(Q(k), 1), `2つ組にならなかった $${m}$ は、√の中に残るよ`],
          m === 1 && [`$${nMx(Q(n, 2))}$`, `2乗すると $${n}$ になる数をさがそう。半分ではないよ`],
          m === 1 && [`$±${k}$`, `$√{${n}}$ は、2乗すると $${n}$ になる数のうち、正のほうだけだよ`],
        ], undefined, sameRoot),
      };
    }
    if (x.k === '+' && x.a.length === 2) {
      const a = x.a.map((t) => {
        const z = strip(t.e);
        return { s: t.s, v: evalQ(t.e), r: z.k === '^' ? evalQ(z.b) : null };
      });
      const N = evalQ(x);
      return {
        label: '√の中を計算する',
        goal: '√の中を1つの数にして、できるだけ小さくする',
        desc,
        quiz: choose('計算すると、どれ？', ok, [
          !!a[0].r && !!a[1].r && a[0].r.d === 1 && a[1].r.d === 1 && [`$${a[0].r.n + a[1].s * a[1].r.n}$`, '√の中を、先に1つの数にしよう。√ごとに分けることはできないよ'],
          N.d === 1 && !(t1 && t1.n === N.n) && [`$${N.n}$`, '√が、まだついているよ'],
          N.d === 1 && !!t1 && t1.n > 1 && t1.c.n > 1 && [raw(Q(t1.c.n ** 2), t1.n), '外へ出るのは、2つ組につき1つだけだよ'],
          !!t1 && [f(qmul(t1.c, Q(2)), t1.n), '√の中の計算を、もう一度たしかめよう'],
        ], undefined, sameRoot),
      };
    }
  }
  if (y.k === '/' && t1) {
    const N = toRad(y.n),
      D = toRad(y.d);
    if (N.length === 1 && D.length === 1 && D[0].n > 1) {
      const c = qdiv(N[0].c, D[0].c),
        t = D[0].n;
      return {
        label: '分母を有理化する',
        goal: '分母の√をなくす',
        desc: `分母と分子に $√{${t}}$ をかけて、分母の√をなくす`,
        quiz: choose('分母の√をなくすと、どれ？', ok, [
          [f(qdiv(c, Q(t)), N[0].n), `分子にも、$√{${t}}$ をかけるよ`],
          [f(c, N[0].n * t), `$√{${t}}×√{${t}}=${t}$ が、分母に残るよ`],
          [f(qdiv(c, Q(t * t)), N[0].n * t), `$√{${t}}×√{${t}}$ は $${t}$ だよ`],
        ], undefined, sameRoot),
      };
    }
  }
  const two = y.k === '+' && y.a.length === 2 ? y.a.map((t) => ({ s: t.s, v: evalE(t.e) })) : null;
  const sq = two ? Math.round(two[0].v ** 2) + Math.round(two[1].v ** 2) * two[1].s : 0;
  return {
    label: '√の計算をする',
    goal: '√のついた式を、1つの数にまとめる',
    desc,
    quiz: choose('計算すると、どれ？', ok, [
      !!two && two[0].s > 0 && sq > 1 && [f(Q1, sq), '√の中どうしは、たしたりひいたりできないよ'],
      !!t1 && t1.n > 1 && [raw(t1.c, t1.n * 2), '√の中の数を、もう一度たしかめよう'],
      !!t1 && [raw(qmul(t1.c, Q(2)), t1.n), '外の数を、もう一度たしかめよう'],
      !!t1 && t1.n > 1 && [raw(t1.c, 1), '√は、消えずに残るよ'],
    ], undefined, sameRoot),
  };
}
/** √ をふくむ式を、1まとまりで計算する。答えを返す。1手も要らなければ、行を足さない */
export function foldRoot(b: Builder, src: E | string, o: FoldOpt = {}): Rad {
  const e = typeof src === 'string' ? readR(src) : src;
  const v = new RootCalc(b, e, {}).value;
  const { quiz, ...I } = foldInfo(e, plainE(e), v);
  const G: GroupOpt = { label: o.label ?? I.label, goal: o.goal ?? I.goal, desc: o.desc ?? I.desc };
  const q = Array.isArray(o.quiz) ? o.quiz : o.quiz === false ? [] : quiz;
  if (q.length) G.quiz = q;
  return new RootCalc(b, e, { fold: G, ...(o.line ? { line: o.line } : {}), ...(o.pre ? { pre: o.pre } : {}), ...(o.fig ? { fig: o.fig } : {}) }).run();
}

/** 解の公式の x=(p±√n)/d を整える。√の中を簡単に → 分子の項ぜんぶと分母を約分。返すのは x = p ± c√n */
export function pmRoot(b: Builder, q: { p: number; n: number; d: number }, o: { line: (mx: string) => Line; quiz?: boolean; pre?: string }): { p: Rat; c: Rat; n: number } {
  const pre = o.pre ?? `pm${turn(b)}`;
  const { k, m } = simpRoot(q.n);
  const sd = q.d < 0 ? -1 : 1;
  const show = (p: number, c: string, d: number): string => {
    const top = `${p ? nMx(Q(p)) : ''}±${c}`;
    return d === 1 ? top : `[${top}/${d}]`;
  };
  const p = q.p * sd,
    d = q.d * sd;
  if (k > 1) {
    const ok = show(p, surdMx(k, m), d);
    b.group({
      label: m === 1 ? '√をはずす' : '√の中を簡単にする',
      goal: '√の中を、できるだけ小さい自然数にする',
      desc: `$√{${q.n}}=${surdMx(k, m)}$`,
      ...(o.quiz === false
        ? {}
        : {
            quiz: choose('√の中を簡単にすると、どれ？', `$${ok}$`, [
              m > 1 && [`$${show(p, surdMx(k * k, m), d)}$`, '外へ出るのは、2つ組につき1つだけだよ'],
              m > 1 && m !== k && [`$${show(p, surdMx(m, k), d)}$`, '外へ出るのは、2つ組になっている数だよ'],
              m === 1 && [`$${show(p, String(q.n), d)}$`, `2乗すると $${q.n}$ になる数を、さがそう`],
            ]),
          }),
    });
    b.step(o.line(show(p, `√{@${pre}k{${k}}^2${m > 1 ? `×@${pre}m{${m}}` : ''}}`, d)), { label: '2乗の数を見つける', desc: `$${q.n}=${k}^2${m > 1 ? `×${m}` : ''}$` });
    b.step(o.line(show(p, `@${pre}k{${k}}${m > 1 ? `√{@${pre}m{${m}}}` : ''}`, d)), { label: m === 1 ? '√をはずす' : '√の外へ出す', desc: `$√{${q.n}}=${surdMx(k, m)}$`, why: tell(b, whyOut(q.n)) });
  }
  const g = [p, k, d].reduce((a, x) => (x ? gcd(a, x) : a), d);
  if (g > 1 && q.n > 0) {
    const P = p / g,
      K = k / g,
      D = d / g;
    const ok = show(P, surdMx(K, m), D);
    b.group({
      label: '約分する',
      goal: '分子の項ぜんぶと分母を、同じ数でわる',
      desc: `${p ? `$${nMx(Q(p))}$ と ` : ''}$${k}$ と $${d}$ を、どれも $${g}$ でわる`,
      ...(o.quiz === false
        ? {}
        : {
            quiz: choose('約分すると、どれ？', `$${ok}$`, [
              !!p && [`$${show(P, surdMx(k, m), D)}$`, '√のついた項も、同じ数でわるよ'],
              !!p && [`$${show(p, surdMx(K, m), D)}$`, '前の項も、同じ数でわるよ'],
              [`$${show(P, surdMx(K, m), D === 1 ? 2 : 1)}$`, D === 1 ? '分母も、約分されるよ' : '分母が、まだ残るよ'],
            ], undefined, () => false),
          }),
    });
    const cutP = p ? `${p < 0 ? '-' : ''}@${pre}p{~{${Math.abs(p)}}{${Math.abs(P)}}}` : '';
    b.step(o.line(`[${cutP}±@${pre}c{~{${k}}{${K}}}${m > 1 ? `√{${m}}` : ''}/@${pre}d{~{${d}}{${D}}}]`), {
      label: '約分する',
      desc: `どれも $${g}$ でわる`,
      why: why(
        'なぜ、ぜんぶの項をわるの？',
        '分数の線は、かっこと同じはたらき。分子の**どの項も**、分母でわることになる。',
        [{ lines: ctr(`[${p ? nMx(Q(p)) : ''}±${surdMx(k, m)}/${d}]=${p ? `[${nMx(Q(p))}/${d}]` : ''}±[${surdMx(k, m)}/${d}]`), note: '分けて書くと、両方とも分母でわることが分かる' }],
        p ? '片方の項だけを約分すると、ちがう数になってしまう。' : undefined,
      ),
    });
    b.step(o.line(show(P, surdMx(K, m), D)), { label: '約分した形', desc: `$${ok}$` });
  }
  return { p: Q(p, d), c: Q(k, d), n: m };
}

/** 外の数を √ の中へ入れる図のはじめ（putIn の前の行に使う） */
export const putInFig = (a: number, n: number): Scene => putInScenes(a, n)[0];
function putInScenes(a: number, n: number): Scene[] {
  const mk = (o: Tile[], i: Tile[], link: Rec = {}): Shot<MSnap> => ({ scene: { view: { x0: 0, x1: 1, y0: 0, y1: 1 }, els: [], alt: '' }, link, snap: machine([{ k: 's', id: 'r', o, i }], [], false) });
  const t: Tile = { id: 'n', v: n };
  const L = [
    mk([{ id: 'a', v: a }], [t]),
    mk([], [{ id: 'a', v: a, tw: 'a2' }, t], { a2: ['a'] }),
    mk([], [{ id: 's', v: a * a }, t], { s: ['a', 'a2'] }),
    mk([], [{ id: 'z', v: a * a * n }], { z: ['s', 'n'] }),
  ];
  buildMachines(L);
  return L.map((x) => x.scene);
}
/** a√n → √(a²n)。はじめの行（a√n）は、使う単元が出す。√の中の数を返す。
 *  neg は、前に − がつくとき（−2√7）。from は、はじめの行の a と n の id（渡すと、そこから数が動いて √ の中へ入る） */
export function putIn(b: Builder, a: number, n: number, o: { line?: (mx: string) => Line; quiz?: boolean; fig?: boolean; neg?: boolean; from?: { a: string; n: string } } = {}): number {
  const F = o.fig ? putInScenes(a, n) : null;
  const id = `pi${turn(b)}`;
  const sg = o.neg ? '-' : '';
  const line = o.line ?? ((m: string) => calc(m));
  const f = (i: number): { fig?: Scene } => (F ? { fig: F[i] } : {});
  const c = (p: Pen, s: string): string => (o.fig ? `#${p}{${s}}` : s);
  const N = a * a * n;
  b.add(line(`${sg}√{${c('a', `@${id}a{${a}}^2`)}×${c('b', `@${id}n{${n}}`)}}`), {
    ...(o.from ? { merge: { [`${id}a`]: [o.from.a], [`${id}n`]: [o.from.n] } } : {}),
    label: '外の数を中へ入れる',
    goal: '外の数を、√の中へ入れる',
    desc: `外の $${a}$ は、$${a}^2$ になって中へ入る`,
    ...f(1),
    why: why(
      'なぜ、2乗してから入れるの？',
      '√の外へは、2つ組が1つになって出た。中へもどすときは、反対に**1つが2つ組**になる。',
      [
        { lines: ctr(`${a}=√{${a}^2}=√{${a * a}}`), note: `$${a}$ を√で表すと、$√{${a * a}}$` },
        { lines: ctr(`${a}√{${n}}=√{${a * a}}×√{${n}}`), note: '√どうしのかけ算にすれば、1つの√にまとめられる' },
      ],
      `$${a}$ のまま入れて $√{${a * n}}$ としないこと。`,
    ),
    ...(o.quiz ? { quiz: choose('外の数を中へ入れると、どれ？', `$${sg}√{${a}^2×${n}}$`, [[`$${sg}√{${a}×${n}}$`, '外の数は、2つ組になって中へ入るよ'], [`$${sg}√{${a}^2+${n}}$`, 'かけ算のまま、中へ入るよ'], [`$${sg}√{${a}×${n}^2}$`, '2乗するのは、外の数だよ']], undefined, sameRoot) } : {}),
  });
  b.add(line(`${sg}√{${c('b', `@${id}s{${a * a}}`)}×${c('b', `@${id}n{${n}}`)}}`), { label: '2乗を計算する', goal: '√の中を、1つの数にする', desc: `$${a}^2=${a * a}$`, merge: { [`${id}s`]: [`${id}a`] }, ...f(2) });
  b.add(line(`${sg}√{${c('b', `@${id}z{${N}}`)}}`), {
    label: '√の中をかける',
    goal: '√の中を、1つの数にする',
    desc: `$${a * a}×${n}=${N}$`,
    merge: { [`${id}z`]: [`${id}s`, `${id}n`] },
    ...f(3),
    why: why('ほんとうに、同じ数なの？', '正の数どうしは、**2乗した数が同じなら、等しい**。', [{ lines: [calc0(`(${surdMx(a, n)})^2=${a * a}×${n}=${N}`), calc0(`(√{${N}})^2=${N}`)], note: `どちらも、2乗すると $${N}$` }]),
    ...(o.quiz ? { quiz: choose('計算すると、どれ？', `$${sg}√{${N}}$`, [[`$${sg}√{${a * n}}$`, `$${a}$ は、2乗してからかけるよ`], [`$${sg}√{${a * a + n}}$`, '√の中は、かけ算だよ'], [`$${sg}${N}$`, '√は、残るよ']], undefined, sameRoot) } : {}),
  });
  return N;
}
