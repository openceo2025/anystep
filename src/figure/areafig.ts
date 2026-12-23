/* かけ算の面積の図：長方形を項ごとに分ける・同じ色の長方形を合わせる・欠けた長方形・動かして x²−a² にする・かけ算の表・組を結ぶ弧。
 * 式の展開・因数分解・式の計算の利用・二次方程式（平方の形）・根号をふくむ計算で使う。画面には依存しない。
 *
 * ■ 部品は3つ
 *   AreaFig   本物の長方形（長さも、だいたい数に合わせる）。(x+3)(x+5)、(x−3)²、(x+a)(x−a)、2a(3a−5b) など
 *   BoxFig    かけ算の表。項が3つ以上・負の数がまじる・わり算・筆算など、長方形にしにくいとき
 *   pairFig   (x+3)(x+5) の、どれとどれをかけるかを弧で結ぶ図（①②③④）
 *   どれも、たて（rows）とよこ（cols）を、項 { c: 係数, m: 文字の部分 } のならびで渡す（poly.ts の PT、algebra.ts の Term がそのまま使える）。
 *       const T = (s: string): PT[] => …;                         // 例では T('x+3') のように書く
 *       const A = new AreaFig(T('x+3'), T('x+5'));                // たて x+3、よこ x+5
 *
 * ■ AreaFig.view(…) … 図をつくる。1つの AreaFig の図は、どれも同じ大きさの紙・同じ場所にかくので、続けて出すと、なめらかに動く
 *       A.start()                                 分ける前の長方形。ひく長さがあれば、もとの長方形も点線で重なる（点線が要らなければ view({ cut: 'none' })）
 *       A.view({ cut: 'row' })                    たての辺だけで分ける（横の線）。中に x(x+5)、3(x+5)
 *       A.view({ show: 2, hot: 'last' })          4つに分け、はじめの2つに積を書く（2つめが光る）
 *       A.view()                                  4つとも積を書く
 *       A.view({ join: 1 })                       3x の長方形を起こして 5x の横につける（canJoin のとき。x² → x の長方形 → 数 の順にならぶ）
 *       A.view({ join: 1, sum: '8x', sumLen: '8' })   合わせて 8x
 *     動き（tween）は A.joining(終わりの図)、和と差の積は A.swinging(終わりの図)：
 *       const f = A.view({ join: 1, sum: '8x', sumLen: '8' });   b.add(行, { …, fig: f, tween: A.joining(f), ms: 1700 });
 *       const g = A.view({ swing: 1 });                          b.add(行, { …, fig: g, tween: A.swinging(g), ms: 1900 });   // (x+6)(x−6) → x²−36
 *     逆に使う（因数分解：ばらばらの長方形を、1つの長方形にする）ときは、t をひっくり返す：
 *       tween: (t) => A.view({ join: 1 - t })
 *     平方の形にする（x²+6x に、角の 9 をたす）ときは、ますを点線だけにする ghost を使う：
 *       A.view({ join: 1, ghost: (i, j) => i + j === 2 }) → A.view({ join: 0, ghost: 同じ }) → A.view()
 *     負の項は「欠けた長方形」になる：(x−3)² は、x² の正方形から、しま模様の帯 3x を2本ひき、2回ひいた角 9 をたしてもどす。
 *       peel() は、帯を1本ずつ外へ出して、角が足りないことを見せる図のならび（「なぜ？」の play に）。
 *     A（＝x+y）とおいた図は、文字の部分に大文字を使う（{ A: 1 }）。view({ join: 1, sum: …, open: T('x+y') }) で、A の中を x と y に開く。
 *     合わせた所に、あとで長い式（A をもどした 3(x−y) など）を書くときは、作るときに { sumMax: '3(x-y)' } を渡す（右の場所をあけておく）。
 *     辺の文字だけを、いま変えたいとき（A を x+y にもどす、□ が 5 と分かった）は、view({ rowT: [null, 'x+y'], colT: … })。大きさと場所は変わらない。
 *     合わせる長方形の符号がちがう（3x と −2x）ときは、重ねて打ち消し、sum を書くと、重なった所が 0、残りが答えになる。
 *     文章題：「正方形の、たてを 3 長く、よこを 2 短く」は、A.changing(0, 0) → A.changing(1, 0) → A.changing(1, 1)。動きは tween: (t) => A.changing(1, t)。
 *     角のますに (y−3)² のような長い式を書くときは、作るときに { roomy: true }（2つめの長さを長めにかく）。holds(j, 式) で、よこ j 列めに式が入るかが分かる。
 *     □ のような分からない長さの図は、{ noTiles: true } にする（うすい区切り線の数で、答えが分かってしまうため）。
 *   できること：2項×2項（はじめの項は正。2つめは負でもよい）、1項×何項か（正の項だけ、または2項で2つめが負）、正の項だけなら何項でも。
 *   できないこと：はじめの項が負、3項以上で負の項があるもの。fits(rows, cols) が false なら、BoxFig を使う。
 *
 * ■ BoxFig.view(…)
 *       const B = new BoxFig(T('x+2'), T('x-3y+1'));
 *       B.view({ show: 3, hot: 'last' })          はじめの3ますに積を書く
 *       B.view({ tray: T('x^2-3xy+3x-6y+2') })    表の下に、まとめた答えをならべる（同じ文字のますから、文字が落ちてくる：B.dropping(…)）
 *       B.view({ dim: (i, j) => … })              使わないますを、うすくする（x² の係数だけを求めるとき、など）
 *     わり算（面積と、たてが分かっていて、よこを求める）：new BoxFig(T('2x'), T('2x+3')).view({ heads: 1 }) は、よこの長さを1つめだけ書き、あとは「？」にする。
 *
 * ■ pairFig(T('x+3'), T('x+5'), 4)   弧を4本まで引いた図。下に、積が①②③④の順にならぶ
 *     弧を引く前は、{ mark: 'par' }（前のかっこ・うしろのかっこ）→ { mark: 'front' }（前のかっこの項を1つずつ囲む）の順に出すとよい。
 *
 * ■ 色：文字の部分の種類ごとに決まる（pensOf）。札の色（algebra.ts・multi.ts）と同じになる。6種類めからは黒（multi.ts では、札にしないで書く）。
 *   たての2つめは緑、よこの2つめは紫で書く（公式の a と b の色）。変えたいときは rowPen・colPen。
 *   図の外の式に、図に無い種類の項があるときは（2a(3a−5b) の 3a など）、pens に pensOf(式ぜんぶの項) を渡すと、札と図の色がそろう。
 *   A の中を開いた図（open）の色を、式の札と合わせたいときは、openPen に色の決めかたを渡す。
 * ■ 文字の大きさ：emWide(式) は、かっこの分もたした文字の幅（em）。fitSize(式, 幅px) は、その幅に入る文字の大きさ。自分で図をかくときにも使える。
 *   分数はたてに長いので、低いますに書くときは、5つめに使える高さも渡す：fitSize('[1/4]', 31, 16, 10.5, 31)。
 *   1つぶんの長さ・x 1つぶんの長さで、うすい線を入れる（5x は x の棒が5本、15 は 1 のますが 3×5、(2x)² は x² が4つ、と数えられる）。 */
import { qabs, qadd, qeq, qmul, type Rat } from '../core/rational.ts';
import { mHeight, mWidth, mx } from '../math/m.ts';
import { monoDeg, monoKey, ptMx, type Mono, type PT } from '../math/poly.ts';
import { PW, at, boxAt, paper } from './chart.ts';
import { curve, ease, poly, seg, txt, type El, type P2, type Pen, type Scene } from './scene.ts';

/* ---- 項と色 ---- */

const mulM = (a: Mono, b: Mono): Mono => {
  const o: Record<string, number> = { ...a };
  for (const k of Object.keys(b)) o[k] = (o[k] ?? 0) + b[k];
  return o;
};
/** 小数で書く項か（algebra.ts の Term の印 dec を、そのまま使う）。0.5 と打ったものを、図の中だけ [1/2] にしないため */
const decOf = (...ts: readonly PT[]): { dec?: true } => (ts.some((t) => (t as PT & { dec?: boolean }).dec) ? { dec: true } : {});
export const mulT = (a: PT, b: PT): PT => ({ c: qmul(a.c, b.c), m: mulM(a.m, b.m), ...decOf(a, b) });
/** 符号をとった項 */
const absT = (t: PT): PT => ({ c: qabs(t.c), m: t.m, ...decOf(t) });
/** 項 → 記法。A・M のような大文字の文字は、斜体（\A）で書く */
export const areaMx = (t: PT, lead: boolean = true): string => ptMx(t, lead, !!decOf(t).dec).replace(/[A-Z]/g, '\\$&');
/** 読み上げの文に使う、ただの文字 */
const say = (s: string): string =>
  s
    .replace(/\[([^/\]]+)\/([^\]]+)\]/g, '$1/$2')
    .replace(/\^\{?2\}?/g, '²')
    .replace(/\^\{?3\}?/g, '³')
    .replace(/\^\{?4\}?/g, '⁴')
    .replace(/-/g, '−')
    .replace(/[{}\\$]/g, '');

/** 文字の部分の種類ごとに、ちがう色を決める。1つめの文字の2乗は赤 e、1次の項は青 a、数はだいだい b、2つめの文字は緑 c、ほかは紫 d。
 *  (2x+3y)² のように 1次の項も数も無いときは、まん中（xy）を青、おわり（y²）をだいだいにする（どの公式でも、同じ場所が同じ色になる）。
 *  色は5つ。6種類めからは黒にして、ほかの種類と同じ色にならないようにする */
export function pensOf(ms: readonly Mono[]): (m: Mono) => Pen {
  const keys = [...new Set(ms.map(monoKey))];
  /* A とおいた式では、もとからある小文字（x）を、1つめの文字とみる。(x+A)(x−A) の x² が赤になる */
  const cap = (k: string): number => (k < 'a' ? 1 : 0);
  const vars = [...new Set(ms.flatMap((m) => Object.keys(m).filter((k) => m[k])))].sort((p, q) => cap(p) - cap(q) || (p < q ? -1 : 1));
  const [v, w] = vars;
  const vw = v && w ? monoKey({ [v]: 1, [w]: 1 }) : '';
  const map = new Map<string, Pen>();
  const free = (p: Pen): boolean => ![...map.values()].includes(p);
  const put = (k: string, p: Pen): void => {
    if (keys.includes(k) && !map.has(k) && free(p)) map.set(k, p);
  };
  put('', 'b');
  put(`${v}1`, 'a');
  put(`${v}2`, 'e');
  put(`${w}1`, 'c');
  put(vw, 'a');
  put(vw, 'd');
  put(`${w}2`, 'b');
  put(`${w}2`, 'c');
  for (const k of keys) if (!map.has(k)) map.set(k, (['d', 'c', 'e', 'a', 'b'] as const).find(free) ?? 'k');
  return (m) => map.get(monoKey(m)) ?? 'g';
}

/* ---- 長方形（回せる） ---- */

/** 中心・幅・高さ・回した角（度）で表す長方形。座標は px（上から下へ y がふえる） */
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
  a: number;
}
const boxOf = (x0: number, y0: number, w: number, h: number): Box => ({ x: x0 + w / 2, y: y0 + h / 2, w, h, a: 0 });
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const lerpB = (a: Box, b: Box, t: number): Box => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t), a: lerp(a.a, b.a, t) });
/** 長方形の中の場所（左上が 0,0、右下が 1,1）→ 図の座標 */
function inBox(b: Box, u: number, v: number): P2 {
  const r = (b.a * Math.PI) / 180,
    x = (u - 0.5) * b.w,
    y = (v - 0.5) * b.h;
  return at(b.x + x * Math.cos(r) - y * Math.sin(r), b.y + x * Math.sin(r) + y * Math.cos(r));
}
const box4 = (b: Box): P2[] => [inBox(b, 0, 0), inBox(b, 1, 0), inBox(b, 1, 1), inBox(b, 0, 1)];
const inset = (b: Box, d: number): Box => ({ ...b, w: b.w - 2 * d, h: b.h - 2 * d });
/** ひく所の、ななめのしま。1本の折れ線で、ふちの上をつたって、つぎのしまへ進む */
function hatch(b: Box, gap: number = 9): P2[] {
  const out: P2[] = [];
  const { w, h } = b;
  /* ななめの線 x+y=c が、上と右のふち・左と下のふちと交わる点 */
  const up = (c: number): [number, number] => (c <= w ? [c, 0] : [w, c - w]);
  const lo = (c: number): [number, number] => (c <= h ? [0, c] : [c - h, h]);
  let flip = false,
    last = 0;
  for (let c = gap * 0.7; c < w + h - 1; c += gap) {
    const p = up(c),
      q = lo(c);
    if (out.length) {
      /* 角をまがるときは、角の点を通る */
      if (!flip && last < h && c > h) out.push([0, h]);
      if (flip && last < w && c > w) out.push([w, 0]);
    }
    out.push(...((flip ? [p, q] : [q, p]) as P2[]));
    flip = !flip;
    last = c;
  }
  return out.map(([x, y]) => inBox(b, x / w, y / h));
}
/** 中をよこに n こ・たてに k こに分ける、うすい線（1本の折れ線） */
function ruled(b: Box, n: number, k: number): P2[] {
  const out: P2[] = [];
  let f = false;
  for (let i = 1; i < n; i++) {
    out.push(inBox(b, i / n, f ? 1 : 0), inBox(b, i / n, f ? 0 : 1));
    f = !f;
  }
  if (k > 1) {
    if (out.length) out.push(inBox(b, 1, f ? 1 : 0));
    let g = true;
    for (let j = 1; j < k; j++) {
      const v = f ? 1 - j / k : j / k;
      out.push(inBox(b, g ? 1 : 0, v), inBox(b, g ? 0 : 1, v));
      g = !g;
    }
  }
  return out;
}
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const num = (q: Rat): number => Math.abs(q.n / q.d);
/** 文字の幅（em）。m.ts の見積もりは、かっこのまわりの空きが少し足りない（はかると、1組で 0.6em ほど）ので、たしておく */
export const emWide = (s: string): number => mWidth(mx(s)) + 0.2 * (s.split('(').length - 1) + 0.12;
/** 使える幅 room（px）に入る文字の大きさ（px）。せまければ小さくする。tall は使える高さ（分数は、たてに長いので） */
export const fitSize = (s: string, room: number, max: number = 16, min: number = 10.5, tall: number = Infinity): number =>
  Math.round(clamp(Math.min((room - 6) / (emWide(s) * 1.04), (tall - 3) / mHeight(mx(s))), min, max) * 10) / 10;
/** いちばん小さい文字にしても、room（px）からはみ出すか */
const spills = (s: string, room: number): boolean => emWide(s) * 1.04 * 10.5 + 4 > room;

/* ---- 面積の図 ---- */

export interface AreaOpt {
  /** 辺に書く文字を変える（□ や A など。符号は書かない）。null の所は、そのまま */
  rowT?: readonly (string | null | undefined)[];
  colT?: readonly (string | null | undefined)[];
  /** 分ける前の長方形の、辺の文字を変える */
  whole?: readonly [string | null, string | null];
  /** ますに書く積を変える（'□x' など） */
  cellT?: (i: number, j: number) => string | null | undefined;
  /** ますの色を変える */
  cellPen?: (i: number, j: number) => Pen | null | undefined;
  /** 辺の文字の色。省くと、1つめは黒、2つめは たて 緑 c・よこ 紫 d（公式の a と b の色） */
  rowPen?: readonly Pen[];
  colPen?: readonly Pen[];
  /** 図の高さの上限（px）。省くと 212 */
  maxH?: number;
  /** 1つぶん・x 1つぶんの、うすい区切り線をひかない */
  noTiles?: boolean;
  /** 合わせる形（join）は使わない。その分の場所をあけず、大きくかく */
  noJoin?: boolean;
  /** 2つめの長さを、長めにかく（角のますに (y−3)² のような、長い式を書くとき） */
  roomy?: boolean;
  /** 種類ごとの色の決めかた（省くと、図の中のますだけを見て決める。式の札と合わせたいときに、pensOf(式ぜんぶの項) を渡す） */
  pens?: (m: Mono) => Pen;
  /** 合わせた所（view の sum）に、あとで書く、いちばん長い式（A をもどした '3(x-y)' など）。中に入らないときのために、右の場所をあけておく */
  sumMax?: string;
}
type Pick = (i: number, j: number) => boolean;
export interface AreaView {
  /** 分けた線：none 分ける前、row たての辺だけ分ける（横の線）、all ぜんぶ。省くと all */
  cut?: 'none' | 'row' | 'all';
  /** 積を書くますの数（左上から順）。省くと、ぜんぶ */
  show?: number;
  /** 光らせるます。'last' は、いま書いたます */
  hot?: 'last' | Pick;
  /** うすくするます */
  dim?: Pick;
  /** 点線のわくだけにするます（まだ無い所・欠けている所） */
  ghost?: Pick;
  /** 合わせる動き（0 分けたまま 〜 1 合わせた形）。canJoin のときだけ */
  join?: number;
  /** 合わせた所の文字（'8x' など）。書くと、2つの長方形が1つになる。ちょうど消えるときは '' */
  sum?: string;
  /** 合わせた所の長さの文字（'8' など） */
  sumLen?: string;
  /** 切って動かす（0 切る前 〜 1 はめた形）。和と差の積（isPM）のときだけ */
  swing?: number;
  /** ますの積を、いまだけ変える（'3×5' など） */
  cellT?: (i: number, j: number) => string | null | undefined;
  /** 辺の文字を、いまだけ変える（A を x+y にもどした所など。符号は書かない）。null の所は、そのまま */
  rowT?: readonly (string | null | undefined)[];
  colT?: readonly (string | null | undefined)[];
  /** A とおいた長さの中を開く（正の項2つ）。join: 1 と sum といっしょに使う */
  open?: readonly PT[];
  /** 開いた所の色（省くと、開いた所だけを見て決める。式の札の色と合わせたいときに） */
  openPen?: (m: Mono) => Pen;
  /** 分ける前の図に、もとの長方形（はじめの項どうし）を点線で重ねる。ひく長さがあるときは、もとの長さと、ひく長さも書く */
  base?: boolean;
  alt?: string;
}
interface Part {
  t: PT;
  neg: boolean;
  a: number;
  b: number;
  len: number;
  /** うすい線で分ける数 */
  n: number;
  s: string;
}

const GAP = 7;
/** 長方形の図（AreaFig）でかけるか。だめなら BoxFig を使う */
export function fits(rows: readonly PT[], cols: readonly PT[]): boolean {
  const ok = (ts: readonly PT[]): boolean => ts.length > 0 && ts.length <= 4 && ts[0].c.n > 0 && (ts.every((t) => t.c.n > 0) || ts.length === 2);
  return ok(rows) && ok(cols) && rows.length * cols.length <= 9;
}

export class AreaFig {
  readonly rows: readonly PT[];
  readonly cols: readonly PT[];
  readonly o: AreaOpt;
  /** 同じ長さどうしのかけ算で始まり（x と x）、合わせられる形か */
  readonly canJoin: boolean;
  /** 和と差の積の形か */
  readonly isPM: boolean;
  readonly h: number;
  private R: Part[];
  private C: Part[];
  /** 長方形の左上（px） */
  private readonly ox: number;
  private readonly oy: number;
  private readonly pens: (m: Mono) => Pen;
  /** 辺から、1段目・2段目の文字までのきょり */
  private readonly top1: number;
  private readonly top2: number;
  private readonly left2: number;

  constructor(rows: readonly PT[], cols: readonly PT[], o: AreaOpt = {}) {
    this.rows = rows;
    this.cols = cols;
    this.o = o;
    const eqT = (a: PT, b: PT): boolean => qeq(a.c, b.c) && monoKey(a.m) === monoKey(b.m);
    const anti = (a: PT, b: PT): boolean => a.c.n === -b.c.n && a.c.d === b.c.d && monoKey(a.m) === monoKey(b.m);
    const two = rows.length === 2 && cols.length === 2;
    this.canJoin = two && !o.noJoin && eqT(rows[0], cols[0]) && monoKey(rows[1].m) === monoKey(cols[1].m);
    this.isPM = two && eqT(rows[0], cols[0]) && anti(rows[1], cols[1]);
    this.pens = o.pens ?? pensOf(rows.flatMap((r) => cols.map((c) => mulM(r.m, c.m))));

    const text = (t: PT, i: number, over?: AreaOpt['rowT']): string => over?.[i] ?? areaMx(absT(t));
    const RT = rows.map((t, i) => text(t, i, o.rowT)),
      CT = cols.map((t, i) => text(t, i, o.colT));
    const negR = rows.some((t) => t.c.n < 0),
      negC = cols.some((t) => t.c.n < 0);

    /* 文字の場所 */
    const tall = (a: readonly string[]): number => Math.max(...a.map((s) => mHeight(mx(s)))) * 15 * 1.2;
    const wide = (a: readonly string[]): number => Math.max(...a.map((s) => mWidth(mx(s)))) * 15;
    const whole = (T: readonly string[], ts: readonly PT[]): string => T.map((s, i) => (ts[i].c.n < 0 ? '-' : i ? '+' : '') + s).join('');
    const upT = this.canJoin && !this.isPM ? [...CT, ...RT] : CT;
    const h1 = tall([...upT, ...(o.whole?.[1] ? [o.whole[1]] : [])]),
      two2 = negC || (this.canJoin && !this.isPM),
      h2 = two2 ? tall([CT[0], ...(this.canJoin ? upT : [])]) : 0;
    this.top1 = h1 / 2 + 3;
    this.top2 = h1 + 4 + h2 / 2;
    const w1 = Math.max(wide(RT), wide([o.whole?.[0] ?? whole(RT, rows)])),
      w2 = negR ? wide([RT[0]]) + 4 : 0;
    this.left2 = 7 + w1 + 5 + w2 / 2;
    const ml = 7 + w1 + (w2 ? 7 + w2 : 0) + 2;
    this.oy = Math.round(h1 + 4 + h2);

    /* 長さ：文字は見やすい長さ、数は大きさに合わせた長さにしてから、紙に入る大きさにちぢめる */
    const base = new Map<string, number>();
    const raw = (ts: readonly PT[]): number[] =>
      ts.map((t, i) => {
        const k = num(t.c);
        if (!monoDeg(t.m)) return i ? clamp(k * 13, 27, 104) : 100;
        const key = monoKey(t.m);
        if (!base.has(key)) base.set(key, monoDeg(t.m) > 1 ? 118 : [100, o.roomy ? 74 : 64, 52, 44][Math.min(i, 3)]);
        return base.get(key)! * (k < 1 ? 0.8 : 1 + 0.34 * (Math.min(k, 6) - 1));
      });
    const rl = raw(rows),
      cl = raw(cols);
    const least = (s: string): number => Math.max(24, mWidth(mx(s)) * 15 + 8),
      leastR = (s: string): number => Math.max(22, mHeight(mx(s)) * 15 * 1.2 + 4);
    /* たす長さとひく長さがまじる形か（(x-6)(x+3) など）。長いほうの上に短いほうを重ねて、打ち消す */
    const mixed = this.canJoin && !this.isPM && negR !== negC;
    /* 打ち消したあとの残りがせまくて、中に式が入らないときは、右の外に書く場所をとる */
    const left = mixed ? (o.sumMax ?? `-${areaMx({ c: qabs(qadd(rows[1].c, cols[1].c)), m: mulM(rows[1].m, cols[0].m), ...decOf(rows[1], cols[1]) })}`) : '';
    /* 重ねる長さ：short 短いほう、rest 残り、long 長いほう、の下限。
       よこが短いほうになるときは、角のます（-18y^2 など）の文字が入る長さにする。その分、残りは、文字が入るだけにする */
    /* 角の積が分数のときは、たてに長い文字が入るように、角のますを大きめにする */
    const corner = two && mHeight(mx(this.product(1, 1))) > 1.5 ? 31 : 0;
    const small = (s: string): number => emWide(s) * 1.04 * 10.5,
      narrow = mixed && num(rows[1].c) > num(cols[1].c),
      short = narrow ? clamp(small(this.product(1, 1)) + 3, 24, 36) : 24,
      rest = short > 26 ? clamp(small(left) + 4, 28, 34) : 34,
      long = Math.max(60, short + rest);
    const W = PW - ml - 4,
      H0 = (o.maxH ?? 212) - this.oy - 4,
      /* たてからひくときは、x^2 の残りの帯が細くなりすぎないように（分数で、上の文字が高いとき）、紙を少し高くする */
      H = mixed && negR && !o.maxH ? Math.max(H0, long * 2 + 24 + GAP) : H0;
    const out = (r: readonly number[], c: readonly number[]): number => (left && spills(left, Math.abs(r[1] - c[1])) ? emWide(left) * 15 + 8 : 0);
    const need = (r: readonly number[], c: readonly number[]): [number, number] => {
      const span = (l: readonly number[], ts: readonly PT[]): number => l.reduce((s, v, i) => s + (ts[i].c.n < 0 ? 0 : v), 0);
      let w = span(c, cols),
        h = span(r, rows);
      if (this.canJoin && !this.isPM) {
        const same = negR === negC;
        w = Math.max(w, c[0] + (same ? r[1] + c[1] : Math.max(r[1], c[1]) + out(r, c)) + (negC || negR ? GAP : 0));
        h = Math.max(h, r[0] + r[1] + (negR || negC ? GAP : 0));
      }
      return [w, h];
    };
    /* ひく長さは、はじめの長さの半分くらいまで（残りの長方形が見えるように）。
       たす長さとひく長さがまじるときは、打ち消したあとの残りが見えるように、2つの長さの割合を、数に合わせる（残りにも、文字が入る幅をとる） */
    const tame = (): void => {
      const half = (l: number[], ts: readonly PT[]): void => l.forEach((v, i) => i && ts[i].c.n < 0 && (l[i] = Math.min(v, l[0] * (o.roomy ? 0.62 : 0.46))));
      half(rl, rows);
      half(cl, cols);
      if (!mixed) return;
      const p = num(rows[1].c),
        q = num(cols[1].c),
        L = Math.max(long, Math.min(cl[0] * 0.54, Math.max(rl[1], cl[1]))),
        S = Math.max(short, Math.min(L - rest, (L * Math.min(p, q)) / Math.max(p, q)));
      rl[1] = p > q ? L : S;
      cl[1] = p > q ? S : L;
    };
    tame();
    const fit = (): void => {
      const [w, h] = need(rl, cl),
        s = Math.min(1.3, W / w, H / h);
      rl.forEach((v, i) => (rl[i] = Math.max(i ? Math.max(corner, leastR(RT[i])) : 34, v * s)));
      cl.forEach((v, i) => (cl[i] = Math.max(i ? Math.max(corner, least(CT[i])) : 34, v * s)));
      tame();
      if (two && eqT(rows[0], cols[0])) {
        /* 正方形は正方形のまま。a と b が同じなら、同じ長さに */
        rl[0] = cl[0] = Math.min(rl[0], cl[0]);
        if (qeq(qabs(rows[1].c), qabs(cols[1].c)) && monoKey(rows[1].m) === monoKey(cols[1].m)) rl[1] = cl[1] = Math.min(rl[1], cl[1]);
      }
      /* 小さいものを大きくしたぶん、はじめの長さをちぢめて、紙に入れる */
      const [w2, h2] = need(rl, cl);
      if (w2 > W + 0.5) cl[0] -= w2 - W;
      if (h2 > H + 0.5) rl[0] -= h2 - H;
      if (two && eqT(rows[0], cols[0])) rl[0] = cl[0] = Math.min(rl[0], cl[0]);
    };
    fit();
    fit();
    const parts = (ts: readonly PT[], l: readonly number[], T: readonly string[]): Part[] => {
      let cur = 0;
      return ts.map((t, i) => {
        const neg = t.c.n < 0,
          a = neg ? cur - l[i] : cur,
          b = neg ? cur : cur + l[i];
        cur = neg ? a : b;
        const k = num(t.c),
          n = Number.isInteger(k) && k > 1 && k <= 12 && l[i] / k >= 7 && !o.noTiles ? k : 1;
        return { t, neg, a, b, len: l[i], n, s: T[i] };
      });
    };
    this.R = parts(rows, rl, RT);
    this.C = parts(cols, cl, CT);
    const [wide1, high1] = need(rl, cl);
    /* 左右の余白が同じくらいになるように、紙のまん中に置く */
    this.ox = Math.round(ml + Math.max(0, (PW - ml - wide1 - 4) / 2) * 0.85);
    this.h = Math.round(this.oy + Math.max(high1, ...this.R.map((p) => p.b)) + 5);
  }

  /** ますの色 */
  pen(i: number, j: number): Pen {
    return this.o.cellPen?.(i, j) ?? this.pens(mulM(this.rows[i].m, this.cols[j].m));
  }
  /** ますの積（符号つき） */
  product(i: number, j: number): string {
    return this.o.cellT?.(i, j) ?? areaMx(mulT(this.rows[i], this.cols[j]));
  }
  /** よこ j 列めの幅に、式 s が入るか（入らないときは、計算した形を書くとよい）。ひく帯と重なる所は、使えない幅として数える */
  holds(j: number, s: string): boolean {
    return !spills(s, this.C[j].len - (!j && this.C[1]?.neg ? this.C[1].len : 0));
  }
  /** 合わせる動き。最後の図 end は、view({ join: 1, … }) で作ったもの */
  joining(end: Scene): (t: number) => Scene {
    return (t) => (t >= 1 ? end : this.view({ join: t }));
  }
  /** 和と差の積の、切って動かす動き */
  swinging(end: Scene): (t: number) => Scene {
    return (t) => (t >= 1 ? end : this.view({ swing: t }));
  }

  /** 分ける前の長方形の、よこ・たて（px） */
  private get size(): [number, number] {
    const end = (p: readonly Part[]): number => p.reduce((_, q) => (q.neg ? q.a : q.b), 0);
    return [end(this.C), end(this.R)];
  }
  private box(i: number, j: number): Box {
    const r = this.R[i],
      c = this.C[j];
    return boxOf(this.ox + c.a, this.oy + r.a, c.len, r.len);
  }
  /** x の長方形2つが、たし合うか（どちらも正・どちらも負） */
  private get same(): boolean {
    return this.R[1].neg === this.C[1].neg;
  }
  private get gap(): number {
    return this.R[1].neg || this.C[1].neg ? GAP : 0;
  }
  /** 合わせたあとの、ますの場所。x² は左上、x の長方形はその右にならべ、数の長方形はその下 */
  private joined(i: number, j: number): Box {
    const X = this.C[0].len,
      a = this.R[1].len,
      b = this.C[1].len,
      g = this.gap,
      x0 = this.ox,
      y0 = this.oy;
    if (!i && !j) return boxOf(x0, y0, X, X);
    if (!i) return boxOf(x0 + X + g, y0, b, X);
    /* 横長の長方形を 90° 起こす。符号がちがうときは、左にそろえて重ねる（はみ出した所が、残り） */
    if (!j) return { x: x0 + X + g + (this.same ? b : 0) + a / 2, y: y0 + X / 2, w: X, h: a, a: -90 };
    return boxOf(x0 + X + g, y0 + X + g, b, a);
  }

  /** 辺の文字だけを変えた写し（大きさと場所は、そのまま） */
  private named(rowT: AreaView['rowT'], colT: AreaView['colT']): AreaFig {
    const f = Object.assign(Object.create(AreaFig.prototype) as AreaFig, this);
    f.R = this.R.map((p, i) => ({ ...p, s: rowT?.[i] ?? p.s }));
    f.C = this.C.map((p, i) => ({ ...p, s: colT?.[i] ?? p.s }));
    return f;
  }

  /** 分ける前の図。ひく長さがあれば、もとの長方形を点線で重ねて、どこをひいたかを見せる */
  start(): Scene {
    return this.view({ cut: 'none', ...([...this.R, ...this.C].some((p) => p.neg) ? { base: true } : {}) });
  }

  /** もとの長方形（はじめの項どうし）の、たて・よこを変えていく図。「1辺 x cm の正方形の、たてを 3 cm 長く、よこを 2 cm 短く」のような文章題に使う。
   *  r・c は、たて・よこの変わり具合（0 もとのまま 〜 1 変えたあと。とちゅうの数は、動きに）。変え終わった辺には、変えたあとの長さ（x+3）を書く。
   *  大きさと場所は view(…) と同じなので、つづけて出せる。項は、たてもよこも2つまで */
  changing(r: number, c: number): Scene {
    const { R, C, ox, oy, o } = this,
      X = C[0].len,
      Y = R[0].len,
      negR = !!R[1]?.neg,
      negC = !!C[1]?.neg,
      dr = (R[1]?.len ?? 0) * ease(clamp(r, 0, 1)),
      dc = (C[1]?.len ?? 0) * ease(clamp(c, 0, 1)),
      w = X + (negC ? -dc : dc),
      h = Y + (negR ? -dr : dr);
    const els: El[] = [poly('all', box4(boxOf(ox, oy, w, h)), { pen: 'g', fill: 0.14, w: 2.4, enter: 'fade' })],
      lab: El[] = [];
    /* 長くした帯は色をぬり、短くした帯は、点線としま模様にする */
    const strip = (id: string, b: Box, p: Part, pen: Pen, x: number, y: number, done: boolean): void => {
      els.push(poly(`${id}s`, box4(b), { pen, fill: p.neg ? 0.05 : 0.22, w: 1.7, enter: 'fade', ...(p.neg ? { dash: true } : {}) }));
      if (p.neg) els.push(poly(`${id}h`, hatch(b), { open: true, pen, w: 1, o: 0.5, enter: 'fade' }));
      const s = `${p.neg ? '-' : '+'}${p.s}`;
      if (done && !spills(s, b.w)) lab.push(txt(`${id}t`, at(x, y), s, { pen, bold: true, size: Math.min(15, fitSize(s, b.w)), enter: 'pop', ...(p.neg ? { box: true } : {}) }));
    };
    if (dr > 1) strip('cr', negR ? boxOf(ox, oy + Y - dr, X, dr) : boxOf(ox, oy + Y, w, dr), R[1], o.rowPen?.[1] ?? 'c', ox + Math.min(w, X) / 2, oy + Y + (negR ? -dr : dr) / 2, r >= 1);
    if (dc > 1) strip('cc', negC ? boxOf(ox + X - dc, oy, dc, Y) : boxOf(ox + X, oy, dc, h), C[1], o.colPen?.[1] ?? 'd', ox + X + (negC ? -dc : dc) / 2, oy + Math.min(h, Y) / 2, c >= 1);
    els.push(poly('base', box4(boxOf(ox, oy, X, Y)), { pen: this.pen(0, 0), w: 2.2, dash: true, fill: 0.03, enter: 'fade' }));
    lab.push(txt(c >= 1 ? 'kw' : 'k0', at(ox + (c >= 1 ? w : X) / 2, oy - this.top1), c >= 1 ? this.wholeS(C) : C[0].s, { size: 15, enter: 'fade' }));
    lab.push(txt(r >= 1 ? 'rw' : 'r0', at(ox - 7, oy + (r >= 1 ? h : Y) / 2), r >= 1 ? this.wholeS(R) : R[0].s, { size: 15, anchor: 'r', enter: 'fade' }));
    const now = (d: number, p: readonly Part[]): string => (d >= 1 ? this.words(p) : say(p[0].s));
    return this.paper([...els, ...lab], `もとの、たて ${say(R[0].s)}、よこ ${say(C[0].s)} の長方形を点線でかき、たて ${now(r, R)}、よこ ${now(c, C)} の長方形にした図`);
  }

  /** 図をつくる */
  view(v: AreaView = {}): Scene {
    if (v.rowT || v.colT) return this.named(v.rowT, v.colT).view({ ...v, rowT: undefined, colT: undefined });
    const { R, C, ox, oy } = this;
    if (this.isPM && v.swing !== undefined) return this.swingView(v.swing, v);
    const nr = R.length,
      nc = C.length;
    const cut = v.cut ?? 'all',
      join = this.canJoin ? (v.join ?? 0) : 0;
    const els: El[] = [],
      glow: El[] = [],
      lab: El[] = [];
    const [w, h] = this.size;
    const show = v.show ?? nr * nc;
    const text = (id: string, p: P2, s: string, room: number, o: { pen?: Pen; o?: number; box?: boolean } = {}, tall?: number): void => {
      if (s) lab.push(txt(id, p, s, { size: fitSize(s, room, 16, 10.5, tall), bold: true, enter: 'pop', ...o }));
    };
    if (cut === 'none') {
      /* 分ける前：求める長方形1つと、辺の長さ */
      els.push(poly('all', box4(boxOf(ox, oy, w, h)), { pen: 'g', fill: 0.14, w: 2.4, enter: 'fade' }));
      if (v.base) {
        const X = C[0].len,
          Y = R[0].len;
        els.push(poly('base', box4(boxOf(ox, oy, X, Y)), { pen: this.pen(0, 0), w: 2.2, dash: true, fill: 0.04, enter: 'fade' }));
      }
      return this.paper([...els, ...this.edges('whole', 0, undefined, undefined, v.base)], v.alt ?? `たて ${this.o.whole?.[0] ? say(this.o.whole[0]) : this.words(R)}、よこ ${this.o.whole?.[1] ? say(this.o.whole[1]) : this.words(C)} の長方形${v.base ? `と、もとの、たて ${say(R[0].s)}、よこ ${say(C[0].s)} の長方形` : ''}`);
    }
    /* ますを、たす所・ひく所の順にかく（ひく所が上にくるように） */
    const order = [...Array(nr * nc).keys()].sort((p, q) => {
      const s = (k: number): number => (R[Math.floor(k / nc)].neg ? 1 : 0) + (C[k % nc].neg ? 1 : 0);
      return s(p) - s(q) || p - q;
    });
    const joinedSum = v.sum !== undefined && join >= 1;
    for (const k of order) {
      const i = Math.floor(k / nc),
        j = k % nc;
      if (cut === 'row' && j) continue;
      const neg = R[i].neg !== C[j].neg,
        both = R[i].neg && C[j].neg;
      let b = this.box(i, j);
      if (cut === 'row') b = boxOf(ox, oy + R[i].a, w, R[i].len);
      if (join > 0) b = lerpB(b, this.joined(i, j), ease(join));
      const on = k < show,
        hot = on && (v.hot === 'last' ? k === show - 1 : !!v.hot?.(i, j)),
        faint = !!v.dim?.(i, j),
        ghost = !!v.ghost?.(i, j);
      /* まだ積を書いていない「ひく帯」は、かかない（先に、もとの正方形だけを見せる） */
      if (!on && cut === 'all' && (R[i].neg || C[j].neg)) continue;
      const pen: Pen = cut === 'row' ? 'g' : on ? this.pen(i, j) : 'g',
        O = faint ? 0.25 : on || cut === 'row' ? 1 : 0.55;
      const part = joinedSum && i + j === 1 && this.same;
      /* 打ち消した図・A の中を開いた図は、あとで、できあがりの形をかく */
      if (joinedSum && i + j === 1 && (!this.same || v.open)) continue;
      if (joinedSum && v.open && i + j === 0) continue;
      els.push(
        poly(`c${i}${j}`, box4(b), {
          pen,
          fill: ghost ? 0.02 : neg ? 0.05 : both && !join ? 0.42 : on ? 0.22 : 0.07,
          w: 1.9,
          enter: 'fade',
          ...(O < 1 ? { o: O } : {}),
          ...(neg || ghost ? { dash: true } : {}),
          ...(part ? { line: false } : {}),
        }),
      );
      if (hot && !ghost) glow.push(poly(`H${i}${j}`, box4(inset(b, 1.2)), { pen, fill: 0, w: 3.4, hot: true, enter: 'fade', ...(neg ? { dash: true } : {}) }));
      if (ghost) continue;
      if (neg && on) els.push(poly(`h${i}${j}`, hatch(b), { open: true, pen, w: 1, o: 0.5 * O, enter: 'fade' }));
      else if (on && cut === 'all' && (R[i].n > 1 || C[j].n > 1) && !(v.open && join >= 1)) els.push(poly(`g${i}${j}`, ruled(b, C[j].n, R[i].n), { open: true, pen, w: 0.9, o: 0.32 * O, enter: 'fade' }));
      if (cut === 'row') text(`t${i}0`, inBox(b, 0.5, 0.5), nc > 1 ? `${R[i].neg ? '-' : ''}${R[i].s}(${this.wholeS(C)})` : '', w, { pen: 'k' }, R[i].len);
      else if (on && !(joinedSum && i + j === 1) && !(v.open && i + j === 0)) {
        const [p, room] = this.spot(i, j, b, join);
        /* 帯が2本ともまわっている間は、文字どうしが重なるので、書かない */
        if (join > 0 && join < 0.72 && R[1]?.neg && C[1]?.neg && i + j > 0) continue;
        /* 分数は、たてに長い。下の段のますは低いので、高さにも合わせる。帯が起き上がるにつれて、ふつうの大きさにもどす */
        const tall = !i ? undefined : j ? b.h : R[i].len + join * 60;
        text(`t${i}${j}`, p, v.cellT?.(i, j) ?? this.product(i, j), room, { pen, ...(faint ? { o: 0.35 } : {}), ...(neg || (both && join < 1) ? { box: true } : {}) }, tall);
      }
    }
    if (joinedSum) this.sumEls(v, els, text);
    if (v.open && joinedSum) this.openEls(v.open, els, text, v.openPen);
    els.push(...glow);
    lab.push(...(cut === 'row' ? this.edges('row') : join > 0 ? this.edges('join', join, v.sumLen, v.open) : this.edges('part')));
    return this.paper([...els, ...lab], v.alt ?? this.altOf(v, [...els, ...lab]));
  }

  /** x の長方形2つを、1つにした所の、わくと文字 */
  private sumEls(v: AreaView, els: El[], text: (id: string, p: P2, s: string, room: number, o?: { pen?: Pen; box?: boolean }) => void): void {
    const X = this.C[0].len,
      { x0, w, lo, neg } = this.rest(),
      pen = this.pen(0, 1),
      l = this.ox + X + this.gap,
      r = boxOf(x0, this.oy, w, X);
    if (!this.same) {
      /* 重なった所は、たして 0。はみ出した所だけが残る */
      const z = boxOf(l, this.oy, lo, X);
      els.push(poly('zero', box4(z), { pen: 'g', fill: 0.05, w: 1.4, dash: true, enter: 'fade' }), poly('zeroh', hatch(z), { open: true, pen: 'g', w: 1, o: 0.4, enter: 'fade' }));
      text('tzero', at(z.x, z.y), '0', lo, { pen: 'g', box: true });
    }
    if (w > 1 && v.sum !== '') {
      els.push(poly('sum', box4(r), { pen, w: 2.4, fill: this.same ? 0 : v.open || neg ? 0.05 : 0.22, enter: 'fade', ...(neg ? { dash: true } : {}) }));
      if (neg && !this.same) els.push(poly('sumh', hatch(r), { open: true, pen, w: 1, o: 0.5, enter: 'fade' }));
    }
    if (!v.sum || v.open) return;
    /* 残りの幅がせまくて入らないときは、右の外に書く。外でも、11px より小さくしないと入らなければ、書かない（辺の長さから、面積は分かる） */
    if (spills(v.sum, w)) {
      const size = Math.round(Math.min(14.5, (PW - x0 - w - 9) / (emWide(v.sum) * 1.04)) * 10) / 10;
      if (size >= 11) els.push(txt('t01', at(x0 + w + 7, r.y), v.sum, { size, bold: true, pen, anchor: 'l', enter: 'pop' }));
    } else text('t01', at(r.x, r.y), v.sum, w, { pen, ...(neg ? { box: true } : {}) });
  }
  /** 合わせたあとに残る所：左の端 x0・幅 w・打ち消した幅 lo・ひく所か */
  private rest(): { x0: number; w: number; lo: number; neg: boolean } {
    const a = this.R[1].len,
      b = this.C[1].len,
      l = this.ox + this.C[0].len + this.gap;
    if (this.same) return { x0: l, w: a + b, lo: 0, neg: this.R[1].neg };
    const lo = Math.min(a, b);
    return { x0: l + lo, w: Math.abs(b - a), lo, neg: (b >= a ? this.C[1] : this.R[1]).neg };
  }
  /** A（＝x+y）の中を開く：A² を x²・xy・xy・y² に、A の長方形を x と y に分ける */
  private openEls(ts: readonly PT[], els: El[], text: (id: string, p: P2, s: string, room: number, o?: { pen?: Pen }) => void, openPen?: (m: Mono) => Pen): void {
    const cs = this.openCuts(ts),
      { x0, w } = this.rest(),
      /* となりの長方形の、もう1つの辺。文字（c など）なら、積にもその文字がつく */
      side = this.rows[1];
    const k: Rat = { n: this.rows[1].c.n * this.cols[1].c.d + this.cols[1].c.n * this.rows[1].c.d, d: this.rows[1].c.d * this.cols[1].c.d };
    const all = ts.flatMap((p) => ts.map((q) => mulM(p.m, q.m))),
      pens = openPen ?? pensOf([...all, ...ts.map((t) => mulM(t.m, side.m))]);
    ts.forEach((p, i) => {
      ts.forEach((q, j) => {
        const b2 = boxOf(this.ox + cs[j], this.oy + cs[i], cs[j + 1] - cs[j], cs[i + 1] - cs[i]);
        els.push(poly(`o${i}${j}`, box4(b2), { pen: pens(mulM(p.m, q.m)), fill: 0.2, w: 1.7, enter: 'fade' }));
        text(`ot${i}${j}`, inBox(b2, 0.5, 0.5), areaMx(mulT(p, q)), b2.w, { pen: pens(mulM(p.m, q.m)) });
      });
      if (k.n !== 0) {
        const b3 = boxOf(x0, this.oy + cs[i], w, cs[i + 1] - cs[i]),
          m = mulM(p.m, side.m);
        els.push(poly(`q${i}`, box4(b3), { pen: pens(m), fill: k.n > 0 ? 0.2 : 0.04, w: 1.7, enter: 'fade', ...(k.n < 0 ? { dash: true } : {}) }));
        const g = gcd2(k.n, k.d);
        text(`qt${i}`, inBox(b3, 0.5, 0.5), areaMx({ c: qmul(p.c, { n: k.n / g, d: k.d / g }), m, ...decOf(p, side, this.cols[1]) }), Math.max(24, w), { pen: pens(m) });
      }
    });
  }
  private openCuts(ts: readonly PT[]): number[] {
    const L = ts.map((t, i) => [100, 66][Math.min(i, 1)] * (1 + 0.3 * (Math.min(num(t.c), 4) - 1))),
      s = this.C[0].len / L.reduce((a, b) => a + b, 0);
    const out = [0];
    L.forEach((v) => out.push(out[out.length - 1] + v * s));
    return out;
  }

  /** 和と差の積：長方形の下（右）の部分を切って、横（下）にはめる。x² から、角の a² が欠けた形になる */
  private swingView(t: number, v: AreaView): Scene {
    const { ox, oy } = this;
    const X = this.R[0].len,
      a = this.R[1].len,
      flip = this.R[1].neg;
    const e = ease(clamp(t, 0, 1)),
      done = t >= 1;
    /* 動かす前：たて X+a・よこ X−a（flip のときは、たてとよこが逆）*/
    const main = flip ? boxOf(ox, oy, X, X - a) : boxOf(ox, oy, X - a, X);
    const from: Box = flip ? { x: ox + X + a / 2, y: oy + (X - a) / 2, w: X - a, h: a, a: 90 } : { x: ox + (X - a) / 2, y: oy + X + a / 2, w: X - a, h: a, a: 0 };
    const to: Box = flip ? { x: ox + (X - a) / 2, y: oy + X - a / 2, w: X - a, h: a, a: 0 } : { x: ox + X - a / 2, y: oy + (X - a) / 2, w: X - a, h: a, a: -90 };
    /* 切ったものは、いちど外へ浮かせてから、はめる（ほかの部分の上を通らないように） */
    const b = lerpB(from, to, e),
      up = Math.sin(Math.PI * e) * Math.min(26, a * 0.7);
    b.x += up;
    b.y += up;
    const hole = boxOf(ox + X - a, oy + X - a, a, a);
    /* 色は、ますの種類の色（(5+x)(5−x) では、25 が数の色、x² が2乗の色） */
    const pA = this.pen(0, 0),
      pB = this.pen(1, 1);
    const els: El[] = [poly('c00', box4(main), { pen: pA, fill: 0.22, w: 1.9, enter: 'fade' }), poly('c10', box4(b), { pen: done ? pA : 'a', fill: done ? 0.22 : 0.34, w: done ? 1.9 : 2.4, enter: 'fade' })];
    const s0 = v.cellT?.(0, 0) ?? this.product(0, 0);
    if (done) {
      const s = v.cellT?.(1, 1) ?? this.product(1, 1),
        ps: Pen = this.o.rowPen?.[1] ?? 'c';
      els.push(poly('c11', box4(hole), { pen: pB, fill: 0.05, w: 2.2, dash: true, enter: 'fade', hot: true }), poly('h11', hatch(hole), { open: true, pen: pB, w: 1, o: 0.55, enter: 'fade' }));
      els.push(txt('t00', at(ox + (flip ? X / 2 : (X - a) / 2), oy + (flip ? (X - a) / 2 : X / 2)), s0, { pen: pA, bold: true, size: fitSize(s0, X - a), enter: 'pop' }), txt('t11', inBox(hole, 0.5, 0.5), s, { pen: pB, bold: true, box: true, size: fitSize(s, a, 16, 10.5, a - 5), enter: 'pop' }));
      /* 欠けた角の、辺の長さ */
      els.push(txt('e1', at(ox + X + 6, oy + X - a / 2), this.R[1].s, { size: 15, pen: ps, anchor: 'l', enter: 'fade' }));
      const th = (mHeight(mx(this.R[1].s)) * 15 * 1.15) / 2;
      if (this.h - this.oy - X > th * 2 + 2) els.push(txt('e2', at(ox + X - a / 2, oy + X + th + 3), this.R[1].s, { size: 15, pen: ps, enter: 'fade' }));
    }
    els.push(...this.edges(done ? 'swung' : t > 0 ? 'swing' : 'cut'));
    return this.paper(els, v.alt ?? (done ? `1辺 ${say(this.R[0].s)} の正方形から、角の1辺 ${say(this.R[1].s)} の正方形が欠けた形` : `たて ${this.words(this.R)}、よこ ${this.words(this.C)} の長方形を、2つに切った図`));
  }

  /** ひく帯を1本ずつ外へ出す図のならび（たてもよこも x−○ のとき）。x² と、角の ab をたしたものから、帯がちょうど2本とれて、(x−a)(x−b) が残る */
  peel(): Scene[] {
    const { ox, oy, R, C } = this;
    if (!(this.canJoin && R[1].neg && C[1].neg)) return [this.view()];
    const X = C[0].len,
      a = R[1].len,
      b = C[1].len;
    const right = this.joined(0, 1),
      bot = this.joined(1, 0);
    const t = (id: string, bx: Box, s: string, pen: Pen, room: number): El => txt(id, at(bx.x, bx.y), s, { pen, bold: true, size: fitSize(s, room), enter: 'pop' });
    const strip = (id: string, bx: Box, s: string): El[] => [poly(`c${id}`, box4(bx), { pen: 'a', fill: 0.3, w: 1.9, enter: 'fade' }), t(`t${id}`, bx, s, 'a', Math.abs(bx.a) > 45 ? bx.h : bx.w)];
    const sq = (w: number, h: number): El => poly('c00', box4(boxOf(ox, oy, w, h)), { pen: 'e', fill: 0.22, w: 1.9, enter: 'fade' });
    const frame = poly('fr', box4(boxOf(ox, oy, X, X)), { pen: 'g', w: 1.4, dash: true, enter: 'none' });
    const corner = boxOf(ox + X - b, oy + X - a, b, a);
    const s = [this.C[1].s + this.C[0].s, this.R[1].s + this.R[0].s].map((_, i) => this.product(i, 1 - i).replace(/^-/, ''));
    const k = this.product(1, 1);
    const e = [txt('k0', at(ox + X / 2, oy - this.top1), C[0].s, { size: 15, enter: 'none' }), txt('r0', at(ox - 7, oy + X / 2), R[0].s, { size: 15, anchor: 'r', enter: 'none' })];
    const mk = (els: El[], alt: string): Scene => this.paper([frame, ...els, ...e], alt);
    const c11 = poly('c11', box4(corner), { pen: 'b', fill: 0.4, w: 2, enter: 'pop' });
    return [
      mk([sq(X, X), t('t00', boxOf(ox, oy, X, X), this.product(0, 0), 'e', X)], `1辺 ${say(C[0].s)} の正方形`),
      mk([sq(X - b, X), ...strip('01', boxOf(ox + X - b, oy, b, X), s[0])], `右の帯 ${say(s[0])} をとる`),
      mk([sq(X - b, X), ...strip('01', right, s[0])], `右の帯をとったあと`),
      mk([sq(X - b, X), ...strip('01', right, s[0]), poly('c11', box4(corner), { pen: 'b', w: 2.2, dash: true, enter: 'fade', hot: true }), txt('t11', at(corner.x, corner.y), '？', { pen: 'b', bold: true, size: 16, enter: 'pop' })], `下の帯をとりたいが、角の ${say(k)} が足りない`),
      mk([sq(X - b, X), ...strip('01', right, s[0]), c11, t('t11', corner, k, 'b', b)], `角に ${say(k)} をたす`),
      mk([sq(X - b, X - a), ...strip('01', right, s[0]), poly('c10', box4(boxOf(ox, oy + X - a, X, a)), { pen: 'a', fill: 0.3, w: 1.9, enter: 'none' }), t('t10', boxOf(ox, oy + X - a, X, a), s[1], 'a', X)], `下の帯 ${say(s[1])} が、ちょうどとれる`),
      mk([sq(X - b, X - a), ...strip('01', right, s[0]), ...strip('10', bot, s[1]), t('t00', boxOf(ox, oy, X - b, X - a), '残り', 'e', X - b)], `帯を2本とると、たて ${this.words(R)}、よこ ${this.words(C)} の長方形が残る`),
    ];
  }

  /** ますの文字を書く場所と、使える幅。ひく帯と重なる所は、さけて書く */
  private spot(i: number, j: number, b: Box, join: number): [P2, number] {
    if (join > 0.5) {
      /* 重ねて打ち消すときは、長いほうの文字を、重なっていない所（右がわ）に書く */
      const lo = Math.min(this.R[1].len, this.C[1].len),
        long = !this.same && i + j === 1 && (this.C[1].len >= this.R[1].len ? j === 1 : j === 0),
        w = Math.abs(b.a) > 45 ? b.h : b.w;
      return [at(b.x + (long ? lo / 2 : 0), b.y), long ? w - lo : w];
    }
    const cutR = i === 0 && this.R.length === 2 && this.R[1].neg ? this.R[1].len : 0,
      cutC = j === 0 && this.C.length === 2 && this.C[1].neg ? this.C[1].len : 0;
    const k = 1 - join * 2;
    return [at(b.x - (cutC / 2) * k, b.y - (cutR / 2) * k), b.w - cutC];
  }

  /* ---- 辺の長さ ---- */
  private wholeS(p: readonly Part[]): string {
    return p.map((q, i) => (q.neg ? '-' : i ? '+' : '') + q.s).join('');
  }
  private words(p: readonly Part[]): string {
    return p.map((q, i) => (q.neg ? ' − ' : i ? ' + ' : '') + say(q.s)).join('');
  }
  /** 上の辺にならぶ2つの文字（残りの長さ a と、ひく長さ b）が重なるときは、少し小さくして、左右へはなす */
  private apart2(out: El[], a: string, b: string): El[] {
    const A = out.find((e) => e.id === a),
      B = out.find((e) => e.id === b);
    if (A?.k !== 'txt' || B?.k !== 'txt') return out;
    const x = (e: { p: P2 }): number => e.p[0],
      gap = x(B) - x(A),
      half = (s: string, z: number): number => (emWide(s) * z) / 2,
      need = (z: number): number => half(A.v, z) + half(B.v, z) + 6;
    if (gap >= need(15)) return out;
    const size = clamp((15 * gap) / need(15), 12.5, 15),
      over = Math.max(0, need(size) - gap),
      right = clamp(PW - 4 - half(B.v, size) - x(B), 0, over / 2);
    return out.map((e) => (e === A ? { ...A, size, dx: right - over } : e === B ? { ...B, size, dx: right } : e));
  }
  private edges(kind: 'whole' | 'row' | 'part' | 'join' | 'cut' | 'swing' | 'swung', join: number = 0, sumLen?: string, open?: readonly PT[], base: boolean = false): El[] {
    const { R, C, ox, oy, top1, top2, left2, o } = this;
    const [w, h] = this.size;
    const out: El[] = [];
    const rp = (i: number): Pen => o.rowPen?.[i] ?? (i ? 'c' : 'k'),
      cp = (j: number): Pen => o.colPen?.[j] ?? (j ? 'd' : 'k');
    const topT = (id: string, x: number, s: string, pen: Pen = 'k'): El => txt(id, at(x, oy - top1), s, { size: 15, pen, enter: 'fade' });
    const leftT = (id: string, y: number, s: string, pen: Pen = 'k'): El => txt(id, at(ox - 7, y), s, { size: 15, pen, anchor: 'r', enter: 'fade' });
    /** 2段目の長さ（矢印つき） */
    const topL = (id: string, x0: number, x1: number, s: string, pen: Pen = 'k'): El[] => [seg(`${id}l`, at(x0, oy - top2), at(x1, oy - top2), { ends: '<>', w: 1.2, pen: 'g', enter: 'fade' }), txt(id, at((x0 + x1) / 2, oy - top2), s, { size: 15, box: true, pen, enter: 'fade' })];
    const leftL = (id: string, y0: number, y1: number, s: string, pen: Pen = 'k'): El[] => [seg(`${id}l`, at(ox - left2, y0), at(ox - left2, y1), { ends: '<>', w: 1.2, pen: 'g', enter: 'fade' }), txt(id, at(ox - left2, (y0 + y1) / 2), s, { size: 15, box: true, pen, enter: 'fade' })];

    const negC = C.length === 2 && C[1].neg,
      negR = R.length === 2 && R[1].neg;
    if (kind === 'whole') {
      out.push(topT('kw', ox + w / 2, o.whole?.[1] ?? this.wholeS(C)), leftT('rw', oy + h / 2, o.whole?.[0] ?? this.wholeS(R)));
      if (base && negC) out.push(topT('k1', ox + (C[1].a + C[1].b) / 2, C[1].s, cp(1)), ...topL('kx', ox, ox + C[0].len, C[0].s, cp(0)));
      if (base && negR) out.push(leftT('r1', oy + (R[1].a + R[1].b) / 2, R[1].s, rp(1)), ...leftL('rx', oy, oy + R[0].len, R[0].s, rp(0)));
      return base && negC ? this.apart2(out, 'kw', 'k1') : out;
    }
    if (kind === 'cut' || kind === 'swing') {
      /* 切って動かす前の、2つの部分の長さ */
      const X = R[0].len,
        a = R[1].len;
      if (negR) out.push(topT('k0', ox + X / 2, C[0].s, cp(0)), leftT('r0', oy + (X - a) / 2, this.wholeS(R)));
      else out.push(topT('k0', ox + (X - a) / 2, this.wholeS(C)), leftT('r0', oy + X / 2, R[0].s, rp(0)));
      if (kind === 'cut') out.push(negR ? topT('k1', ox + X + a / 2, C[1].s, cp(1)) : leftT('r1', oy + X + a / 2, R[1].s, rp(1)));
      return out;
    }
    if (kind === 'swung') return [topT('k0', ox + R[0].len / 2, C[0].s, cp(0)), leftT('r0', oy + R[0].len / 2, R[0].s, rp(0))];
    /* よこ（上） */
    if (kind === 'row') out.push(topT('kw', ox + w / 2, o.whole?.[1] ?? this.wholeS(C)));
    else if (kind === 'join') {
      const X = C[0].len,
        a = R[1].len,
        b = C[1].len,
        l = ox + X + this.gap;
      if (open) {
        const cs = this.openCuts(open);
        open.forEach((t, i) => out.push(topT(`k0${i || ''}`, ox + (cs[i] + cs[i + 1]) / 2, areaMx(t)), leftT(`r0${i || ''}`, oy + (cs[i] + cs[i + 1]) / 2, areaMx(t))));
      } else out.push(topT('k0', ox + X / 2, C[0].s, cp(0)), leftT('r0', oy + X / 2, R[0].s, rp(0)));
      if (join >= 1) {
        if (this.same) {
          out.push(topT('k1', l + b / 2, C[1].s, cp(1)), topT('k2', l + b + a / 2, R[1].s, rp(1)));
          if (sumLen) out.push(...topL('ks', l, l + a + b, sumLen, 'a'));
        } else {
          const { x0, w: d, lo } = this.rest(),
            colLong = b >= a;
          out.push(...topL(colLong ? 'k1' : 'k2', l, l + Math.max(a, b), colLong ? C[1].s : R[1].s, colLong ? cp(1) : rp(1)), topT(colLong ? 'k2' : 'k1', l + lo / 2, colLong ? R[1].s : C[1].s, colLong ? rp(1) : cp(1)));
          if (sumLen && d > 12) out.push(topT('ks', x0 + d / 2, sumLen, 'a'));
        }
      }
      return out;
    } else if (negC) out.push(topT('k0', ox + C[1].a / 2, this.wholeS(C)), topT('k1', ox + (C[1].a + C[1].b) / 2, C[1].s, cp(1)), ...topL('kx', ox, ox + C[0].len, C[0].s, cp(0)));
    else C.forEach((p, j) => out.push(topT(`k${j}`, ox + (p.a + p.b) / 2, p.s, cp(j))));
    /* たて（左） */
    if (negR) out.push(leftT('r0', oy + R[1].a / 2, this.wholeS(R)), leftT('r1', oy + (R[1].a + R[1].b) / 2, R[1].s, rp(1)), ...leftL('rx', oy, oy + R[0].len, R[0].s, rp(0)));
    else R.forEach((p, i) => out.push(leftT(`r${i}`, oy + (p.a + p.b) / 2, p.s, rp(i))));
    return negC && kind !== 'row' ? this.apart2(out, 'k0', 'k1') : out;
  }
  private altOf(v: AreaView, els: readonly El[]): string {
    const nc = this.C.length,
      n = Math.min(v.show ?? this.R.length * nc, this.R.length * nc);
    if (v.cut === 'row') return `長方形を、たての辺 ${this.words(this.R)} で分けた図`;
    /* A を x+y にもどした図・A の中を開いた図は、いま書いてある式を、そのまま読む */
    if ((v.join ?? 0) >= 1 && (v.open || v.cellT)) {
      const seen = els
        .flatMap((e) => (e.k === 'txt' && /^(o?t\d\d|qt\d)$/.test(e.id) ? [{ id: e.id, s: say(e.v) }] : []))
        .sort((a, b) => (a.id < b.id ? -1 : 1))
        .map((x) => x.s)
        .join('、');
      return `たて ${this.words(this.R)}、よこ ${this.words(this.C)} の長方形を分けて、同じ文字の所を合わせた図。面積は ${seen}`;
    }
    const all = [...Array(n).keys()].map((k) => say(v.cellT?.(Math.floor(k / nc), k % nc) ?? this.product(Math.floor(k / nc), k % nc))).join('、');
    return `たて ${this.words(this.R)}、よこ ${this.words(this.C)} の長方形を分けた図。面積は ${all || 'まだ書いていない'}${v.sum ? `。同じ文字の長方形を合わせて ${say(v.sum)}` : ''}`;
  }
  private paper(els: El[], alt: string): Scene {
    return paper(els, this.h, alt);
  }
}
const gcd2 = (a: number, b: number): number => (b ? gcd2(b, a % b) : Math.abs(a) || 1);

/* ---- かけ算の表 ---- */

export interface BoxOpt {
  rowT?: readonly (string | null | undefined)[];
  colT?: readonly (string | null | undefined)[];
  cellT?: (i: number, j: number) => string | null | undefined;
  cellPen?: (i: number, j: number) => Pen | null | undefined;
  rowPen?: readonly Pen[];
  colPen?: readonly Pen[];
  /** ますの高さ（px）。省くと 40 */
  rowH?: number;
  /** 表の下に、答えをならべる場所をあける */
  tray?: boolean;
  /** 左上のますの記号（省くと ×。わり算の図では '÷' など） */
  mark?: string;
  /** 種類ごとの色の決めかた（省くと、表の中のますだけを見て決める） */
  pens?: (m: Mono) => Pen;
}
export interface BoxView {
  /** 積を書くますの数（左上から順）。省くと、ぜんぶ */
  show?: number;
  /** ますごとに、書くかを決める（show より先に見る） */
  on?: Pick;
  hot?: 'last' | Pick;
  dim?: Pick;
  /** 上の見出しを書く数（わり算のとき。あとは「？」）。省くと、ぜんぶ */
  heads?: number;
  /** 見出しを光らせる */
  hotHead?: { row?: number; col?: number };
  /** まとめた答えの項 */
  tray?: readonly PT[];
  /** 答えが落ちてくる動き（0〜1）。dropping から使う */
  t?: number;
  cellT?: (i: number, j: number) => string | null | undefined;
  alt?: string;
}
/** かけ算の表。左の見出しが前のかっこの項、上の見出しがうしろのかっこの項 */
export class BoxFig {
  readonly rows: readonly PT[];
  readonly cols: readonly PT[];
  readonly o: BoxOpt;
  readonly h: number;
  private readonly pens: (m: Mono) => Pen;
  private readonly hw: number;
  private readonly hh: number;
  private readonly rh: number;
  private readonly cw: number;
  private readonly x0: number;

  constructor(rows: readonly PT[], cols: readonly PT[], o: BoxOpt = {}) {
    this.rows = rows;
    this.cols = cols;
    this.o = o;
    this.pens = o.pens ?? pensOf(rows.flatMap((r) => cols.map((c) => mulM(r.m, c.m))));
    const RT = rows.map((_, i) => this.rowS(i)),
      CT = cols.map((_, j) => this.colS(j)),
      cells = rows.flatMap((_, i) => cols.map((_, j) => this.product(i, j)));
    const wd = (s: string): number => mWidth(mx(s)) * 16,
      ht = (s: string): number => mHeight(mx(s)) * 16 * 1.15;
    this.hw = Math.round(clamp(Math.max(...RT.map(wd)) + 16, 44, 92));
    this.hh = Math.round(Math.max(30, Math.max(...CT.map(ht)) + 8));
    this.rh = Math.round(Math.max(o.rowH ?? (rows.length > 2 ? 36 : 42), Math.max(...cells.map(ht), ...RT.map(ht)) + 8));
    this.cw = Math.round(Math.min((PW - this.hw - 4) / cols.length, 118));
    this.x0 = Math.round((PW - this.hw - this.cw * cols.length) / 2);
    this.h = 4 + this.hh + this.rh * rows.length + (o.tray ? 46 : 0) + 4;
  }
  private rowS(i: number): string {
    return this.o.rowT?.[i] ?? areaMx(this.rows[i], i === 0);
  }
  private colS(j: number): string {
    return this.o.colT?.[j] ?? areaMx(this.cols[j], j === 0);
  }
  pen(i: number, j: number): Pen {
    return this.o.cellPen?.(i, j) ?? this.pens(mulM(this.rows[i].m, this.cols[j].m));
  }
  product(i: number, j: number): string {
    return this.o.cellT?.(i, j) ?? areaMx(mulT(this.rows[i], this.cols[j]));
  }
  private mid(i: number, j: number): [number, number] {
    return [this.x0 + this.hw + (j + 0.5) * this.cw, 4 + this.hh + (i + 0.5) * this.rh];
  }
  /** 答えが、ますから落ちてくる動き。end は view({ tray: … }) で作ったもの */
  dropping(end: Scene, v: BoxView): (t: number) => Scene {
    return (t) => (t >= 1 ? end : this.view({ ...v, t }));
  }

  view(v: BoxView = {}): Scene {
    const { rows, cols, x0, hw, hh, rh, cw, o } = this;
    const nc = cols.length,
      W = hw + cw * nc,
      top = 4;
    const show = v.show ?? rows.length * nc;
    const els: El[] = [boxAt('hr', x0, top, W, hh, { pen: 'g', fill: 0.13, line: false, enter: 'none' }), boxAt('hc', x0, top + hh, hw, rh * rows.length, { pen: 'g', fill: 0.13, line: false, enter: 'none' })];
    const lab: El[] = [],
      glow: El[] = [];
    const isOn = (i: number, j: number): boolean => (v.on ? v.on(i, j) : i * nc + j < show);
    rows.forEach((_, i) =>
      cols.forEach((_, j) => {
        const on = isOn(i, j),
          hot = on && (v.hot === 'last' ? i * nc + j === show - 1 : !!v.hot?.(i, j)),
          faint = !!v.dim?.(i, j);
        if (!on) return;
        const pen = this.pen(i, j),
          s = v.cellT?.(i, j) ?? this.product(i, j),
          [mx0, my] = this.mid(i, j);
        els.push(boxAt(`c${i}${j}`, x0 + hw + j * cw, top + hh + i * rh, cw, rh, { pen, fill: faint ? 0.05 : 0.2, line: false }));
        if (hot) glow.push(boxAt(`H${i}${j}`, x0 + hw + j * cw + 2, top + hh + i * rh + 2, cw - 4, rh - 4, { pen, fill: 0, w: 2.8, hot: true }));
        lab.push(txt(`t${i}${j}`, at(mx0, my), s, { pen: faint ? 'g' : pen, bold: !faint, size: fitSize(s, cw), enter: 'pop', ...(faint ? { o: 0.55 } : {}) }));
      }),
    );
    for (let i = 0; i <= rows.length + 1; i++) els.push(seg(`lh${i}`, at(x0, i ? top + hh + (i - 1) * rh : top), at(x0 + W, i ? top + hh + (i - 1) * rh : top), { pen: 'g', w: i === 0 || i === rows.length + 1 ? 1.5 : 1, enter: 'none' }));
    for (let j = 0; j <= nc + 1; j++) els.push(seg(`lv${j}`, at(j ? x0 + hw + (j - 1) * cw : x0, top), at(j ? x0 + hw + (j - 1) * cw : x0, top + hh + rh * rows.length), { pen: 'g', w: j === 0 || j === nc + 1 ? 1.5 : 1, enter: 'none' }));
    lab.push(txt('mk', at(x0 + hw / 2, top + hh / 2), o.mark ?? '×', { size: 14, pen: 'g', enter: 'none' }));
    const hotH = (id: string, x: number, y: number, w: number, h: number): void => {
      glow.push(boxAt(id, x + 2, y + 2, w - 4, h - 4, { pen: 'b', w: 2.8, hot: true, fill: 0 }));
    };
    if (v.hotHead?.row !== undefined) hotH('hhr', x0, top + hh + v.hotHead.row * rh, hw, rh);
    if (v.hotHead?.col !== undefined) hotH('hhc', x0 + hw + v.hotHead.col * cw, top, cw, hh);
    rows.forEach((_, i) => lab.push(txt(`r${i}`, at(x0 + hw / 2, top + hh + (i + 0.5) * rh), this.rowS(i), { size: fitSize(this.rowS(i), hw), pen: o.rowPen?.[i] ?? 'k', enter: 'none' })));
    const heads = v.heads ?? nc;
    cols.forEach((_, j) => {
      const s = j < heads ? this.colS(j) : '？';
      lab.push(txt(`k${j}`, at(x0 + hw + (j + 0.5) * cw, top + hh / 2), s, { size: fitSize(s, cw), pen: j < heads ? (o.colPen?.[j] ?? 'k') : 'g', enter: 'pop' }));
    });
    els.push(...glow);
    if (v.tray?.length) this.trayEls(v.tray, v.t ?? 1, isOn, els, lab, v);
    /* まだまとめていないときは、答えが入る場所だけを、点線で見せておく */ else if (o.tray) els.push(boxAt('tr', PW / 2 - 60, this.h - 42, 120, 36, { pen: 'g', w: 1.4, dash: true, fill: 0.02, o: 0.6 }));
    return paper([...els, ...lab], this.h, v.alt ?? this.altOf(v, isOn));
  }
  /** 答えの項の場所（px） */
  private slots(ts: readonly PT[]): { x: number; w: number; s: string }[] {
    const ws = ts.map((t, i) => mWidth(mx(areaMx(t, i === 0)), i === 0) * 17 + 14),
      sum = ws.reduce((a, b) => a + b, 0),
      k = Math.min(1, (PW - 6) / sum);
    let x = (PW - sum * k) / 2;
    return ts.map((t, i) => {
      const w = ws[i] * k;
      x += w;
      return { x: x - w / 2, w, s: areaMx(t, i === 0) };
    });
  }
  private trayEls(ts: readonly PT[], t: number, isOn: Pick, els: El[], lab: El[], v: BoxView): void {
    const y = this.h - 24;
    const S = this.slots(ts);
    els.push(boxAt('tr', S[0].x - S[0].w / 2 - 4, y - 18, S.reduce((a, s) => a + s.w, 0) + 8, 36, { pen: 'g', w: 1.4, fill: 0.05 }));
    const e = ease(clamp(t / 0.72, 0, 1));
    ts.forEach((p, k) => {
      const key = monoKey(p.m);
      let pen: Pen = 'g';
      this.rows.forEach((r, i) =>
        this.cols.forEach((c, j) => {
          if (monoKey(mulM(r.m, c.m)) !== key || !isOn(i, j)) return;
          pen = this.pen(i, j);
          if (t >= 0.72) return;
          /* ますの文字の写しが、答えの場所へ落ちる */
          const [x, y0] = this.mid(i, j),
            s = v.cellT?.(i, j) ?? this.product(i, j);
          lab.push(txt(`m${i}${j}`, at(lerp(x, S[k].x, e), lerp(y0, y, e)), s, { pen, bold: true, size: fitSize(s, this.cw), enter: 'none' }));
        }),
      );
      if (t >= 0.72) lab.push(txt(`s${k}`, at(S[k].x, y), S[k].s, { pen, bold: true, size: fitSize(S[k].s, S[k].w + 4, 17), enter: 'pop', o: clamp((t - 0.72) / 0.2, 0, 1) }));
    });
  }
  private altOf(v: BoxView, isOn: Pick): string {
    const all: string[] = [];
    this.rows.forEach((_, i) => this.cols.forEach((_, j) => isOn(i, j) && !v.dim?.(i, j) && all.push(say(v.cellT?.(i, j) ?? this.product(i, j)))));
    const R = this.rows.map((_, i) => say(this.rowS(i))).join(''),
      C = this.cols
        .map((_, j) => (j < (v.heads ?? this.cols.length) ? say(this.colS(j)) : '？'))
        .join(v.heads !== undefined && v.heads < this.cols.length ? '、' : '');
    return `かけ算の表。左が ${R}、上が ${C}。ますは ${all.join('、') || 'まだ空'}${v.tray ? `。まとめると ${say(v.tray.map((t, i) => areaMx(t, i === 0)).join(''))}` : ''}`;
  }
}

/* ---- 組を結ぶ弧 ---- */

export interface PairOpt {
  /** いま引いた弧を光らせる（省くと、最後の1本） */
  hot?: boolean;
  /** 下に、積をならべない */
  noList?: boolean;
  /** 弧を引く前の目じるし。par：2つのかっこの下に「前のかっこ」「うしろのかっこ」と書く。front：前のかっこの項を1つずつわくで囲み、積を書く場所を点線で見せる */
  mark?: 'par' | 'front';
  /** 種類ごとの色の決めかた（省くと、積だけを見て決める） */
  pens?: (m: Mono) => Pen;
  alt?: string;
}
const MARU = '①②③④⑤⑥⑦⑧⑨';
/** (x+3)(x+5) の、かける組を弧で結ぶ図。n は、いくつめの組まで引くか。F は2項まで、G は3項まで */
export function pairFig(F: readonly PT[], G: readonly PT[], n: number, o: PairOpt = {}): Scene {
  const pens = o.pens ?? pensOf(F.flatMap((r) => G.map((c) => mulM(r.m, c.m))));
  const Z = 28,
    yMid = 86;
  /* 式を部品ごとに置いて、場所をおぼえる */
  const parts: { s: string; id: string; w: number }[] = [];
  const push = (s: string, id: string, w: number = mWidth(mx(s))): void => void parts.push({ s, id, w: w * Z });
  const side = (ts: readonly PT[], p: string): void => {
    push("'('", `${p}o`, 0.5);
    ts.forEach((t, i) => {
      const neg = t.c.n < 0;
      if (i || neg) push(neg ? '-' : '+', `${p}s${i}`, i ? 0.95 : 0.7);
      push(areaMx(absT(t)), `${p}${i}`);
    });
    push("')'", `${p}c`, 0.5);
  };
  side(F, 'f');
  side(G, 'g');
  const total = parts.reduce((s, p) => s + p.w, 0),
    k = Math.min(1, (PW - 16) / total);
  let x = (PW - total * k) / 2;
  const pos = new Map<string, number>(),
    span = new Map<string, [number, number]>();
  const els: El[] = [],
    lab: El[] = [];
  for (const p of parts) {
    pos.set(p.id, x + (p.w * k) / 2);
    span.set(p.id, [x, x + p.w * k]);
    lab.push(txt(p.id, at(x + (p.w * k) / 2, yMid), p.s, { size: Z * k, enter: 'none' }));
    x += p.w * k;
  }
  const list: { s: string; pen: Pen; no: string }[] = [];
  F.forEach((f, i) =>
    G.forEach((g, j) => {
      const no = i * G.length + j;
      if (no >= n) return;
      const pen = pens(mulM(f.m, g.m)),
        a = pos.get(`f${i}`)!,
        b = pos.get(`g${j}`)!,
        up = i === 0 ? -1 : 1,
        y0 = yMid + up * 20,
        hh = 20 + j * 15;
      const last = no === n - 1 && o.hot !== false;
      const pts: P2[] = [];
      for (let q = 0; q <= 20; q++) {
        const u = q / 20;
        pts.push(at(lerp(a, b, u), y0 + up * hh * 4 * u * (1 - u) * 0.92));
      }
      els.push(curve(`p${no}`, pts, { pen, w: last ? 3 : 2, ...(last ? { hot: true } : {}) }), seg(`pa${no}`, pts[18], pts[20], { pen, w: last ? 3 : 2, ends: '>', enter: 'fade' }));
      lab.push(txt(`pn${no}`, at((a + b) / 2, y0 + up * hh * 0.92), MARU[no], { pen, size: 15, bold: true, box: true, enter: 'pop' }));
      list.push({ s: areaMx(mulT(f, g), no === 0), pen, no: MARU[no] });
    }),
  );
  if (o.mark === 'par') {
    /* 2つのかっこの下に、呼び名を書く。せまいときも重ならないように、左右へ少しずらす */
    ([
      ['f', '"前のかっこ"', -8],
      ['g', '"うしろのかっこ"', 8],
    ] as const).forEach(([p, s, d]) => {
      const l = span.get(`${p}o`)![0] + 3,
        r = span.get(`${p}c`)![1] - 3,
        y = yMid + 27;
      els.push(poly(`u${p}`, [at(l, y - 6), at(l, y), at(r, y), at(r, y - 6)], { open: true, pen: 'g', w: 1.8, enter: 'draw' }));
      lab.push(txt(`un${p}`, at((l + r) / 2 + d, y + 16), s, { size: 13, enter: 'fade' }));
    });
  }
  if (o.mark === 'front')
    F.forEach((_, i) => {
      const [l] = span.get(`fs${i}`) ?? span.get(`f${i}`)!,
        r = span.get(`f${i}`)![1],
        up = i === 0 ? -1 : 1;
      els.push(boxAt(`b${i}`, l + (i ? 5 : -1), yMid - 17, r - l + (i ? -5 : 2), 34, { pen: 'b', w: 2, fill: 0.12, enter: 'pop' }));
      lab.push(txt(`bn${i}`, at((l + r) / 2 + (i ? 2 : 0), yMid + up * 29), `"${i + 1}つめ"`, { pen: 'b', bold: true, size: 13, enter: 'pop' }));
    });
  let H = 164;
  if (!o.noList) {
    /* 積を、番号の順にならべる */
    const all = F.flatMap((f, i) => G.map((g, j) => areaMx(mulT(f, g), i + j === 0)));
    const ws = all.map((s, i) => mWidth(mx(s), i === 0) * 18 + 16),
      sum = ws.reduce((a, b) => a + b, 0),
      kk = Math.min(1, (PW - 8) / sum);
    let lx = (PW - sum * kk) / 2;
    /* 分数は背が高い。上の番号（①②…）にかさならないように、少し下に書く */
    const deep = all.some((s) => s.includes('[')) ? 10 : 0;
    ws.forEach((w, i) => {
      const cx = lx + (w * kk) / 2;
      lx += w * kk;
      if (i >= list.length) {
        /* まだかけていない組は、書く場所だけを点線で見せる */
        if (n > 0 || o.mark === 'front') {
          lab.push(txt(`ln${i}`, at(cx, 176), MARU[i], { pen: 'g', size: 12, enter: 'fade' }));
          els.push(boxAt(`lb${i}`, cx - Math.min(17, w * kk * 0.4), 185 + deep, Math.min(34, w * kk * 0.8), 24, { pen: 'g', w: 1.2, dash: true, fill: 0.02, enter: 'fade' }));
        }
        return;
      }
      lab.push(txt(`ln${i}`, at(cx, 176), list[i].no, { pen: list[i].pen, size: 12, enter: 'pop' }), txt(`ls${i}`, at(cx, 197 + deep), list[i].s, { pen: list[i].pen, size: 18 * kk, bold: true, enter: 'pop' }));
    });
    H = deep ? 232 : 214;
  }
  const S = (ts: readonly PT[]): string => say(ts.map((t, i) => areaMx(t, i === 0)).join(''));
  return paper([...els, ...lab], H, o.alt ?? `(${S(F)})(${S(G)}) の、かける組を弧で結んだ図。${list.map((l) => l.no + say(l.s)).join('、')}`);
}
