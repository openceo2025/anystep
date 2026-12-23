/* 反比例STEP の、どの型でも使う道具：式の書き方・代入・比例定数の求め方・長方形の図・よく使う「なぜ？」。
 *
 * この単元の核は1つ：**x が 2倍になると、y は半分。だから、x×y はいつも同じ**。
 * 「x×y」は、よこ x・たて y の長方形の広さ。だから、表の下にも、グラフの上にも、同じ紫の長方形を出す。
 * 形は変わっても、広さ（＝比例定数）は変わらない。これを、どの型でも、くり返し目で見せる。
 *
 * 色の約束（この単元の、式・文・図・表のどこでも同じ）
 *   #b だいだい … x のもの（x の値・x の変域）
 *   #c 緑 ……… y のもの（y の値・y の変域）
 *   #d 紫 ……… 比例定数 a（＝ x×y ＝ 長方形の広さ）
 *   #a 青 ……… グラフの曲線
 *   #e 赤 ……… 気をつける所 */
import { Q, Q1, qabs, qdecPlaces, qdiv, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError, type EdNode } from '../../core/step.ts';
import { at, boxAt, paper } from '../../figure/chart.ts';
import { FuncFig, HOP, HOP2, HOP_TALL, hop, type Hop } from '../../figure/funcfig.ts';
import { Plane } from '../../figure/graph.ts';
import { fitPlane, ptTag, scaleOf } from '../../figure/planefit.ts';
import { curve, dotp, seg, txt, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { why, type Builder } from '../../kit/build.ts';
import { ctr, eq, type Line } from '../../kit/line.ts';
import type { Ask, Kind, KitSolution, Quiz, Why } from '../../kit/theme.ts';
import { nodesStr, rNum, type Vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import { nMx, pMx, qnum, toQ } from '../../math/num.ts';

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

/* ================ 反比例の式 ================ */

/** 反比例 y＝a/x。dec は、小数で打たれたので小数で書くとき */
export interface Inv {
  a: Rat;
  dec: boolean;
}
export const inv = (a: number | Rat, dec: boolean = false): Inv => ({ a: toQ(a), dec });
/** 数の書き方。小数で書けない数は分数にする */
export const nOf = (l: { dec: boolean }, v: Rat | number): string => nMx(v, l.dec && qdecPlaces(toQ(v)) >= 0);
/** 負の数なら、かっこに入れる */
export const pOf = (l: { dec: boolean }, v: Rat | number): string => pMx(v, l.dec && qdecPlaces(toQ(v)) >= 0);
export const yAt = (l: Inv, x: Rat | number): Rat => qdiv(l.a, toQ(x));
export const fOf =
  (l: Inv) =>
  (x: number): number =>
    qnum(l.a) / x;

/** y＝ のあと：[12/x]、-[12/x]、[3/2x] */
export function invMx(l: Inv, color: boolean = false): string {
  const v = qabs(l.a),
    d = l.dec || v.d === 1;
  const top = d ? nOf(l, v) : String(v.n),
    low = d ? '' : String(v.d);
  const p = (s: string): string => (color && s ? `#d{${s}}` : s);
  return `${l.a.n < 0 ? p('-') : ''}[${p(top)}/${p(low)}x]`;
}
/** 比例定数を紫で書いた形 */
export const invPen = (l: Inv): string => invMx(l, true);

/** 1行の分数。分母や分子が式のときは、かっこに入れる（12/(x+1) を 12/x+1 と書くと、別の式になる） */
const flatFrac = (_: string, n: string, d: string): string => `${/.[-+−＋]/.test(n) ? `(${n})` : n}/${/^(\d+(\.\d+)?|[a-z])$/.test(d) ? d : `(${d})`}`;
/** 画面に出すただの文字（タイトル用）。[12/x] → 12/x */
export const flat = (s: string): string =>
  s
    .replace(/#[a-g]\{([^{}]*)\}/g, '$1')
    .replace(/\^\{?2\}?/g, '²')
    .replace(/\^\{?3\}?/g, '³')
    .replace(/\[([^\][]+)\/([^\][]+)\](?=[a-z])/g, '($1/$2)')
    .replace(/\[([^\][]+)\/([^\][]+)\]/g, flatFrac)
    .replace(/[{}'"$]/g, '')
    .replace(/-/g, '−')
    .replace(/\+/g, '＋')
    .replace(/=/g, '＝');
export const flatInv = (l: Inv): string => `y＝${flat(invMx(l))}`;
/** 図の読み上げの文に使う、ただの文字 */
export const alt = (s: string): string =>
  s
    .replace(/#[a-g]\{([^{}]*)\}/g, '$1')
    .replace(/\[([^\][]+)\/([^\][]+)\]/g, '$2分の$1')
    .replace(/[{}'"$]/g, '')
    .replace(/-/g, '−')
    .replace(/\+/g, '＋');
export const altInv = (l: Inv): string => `y＝${alt(invMx(l))}`;

/** 座標の記法。「,」のすぐあとの − は、ひき算の記号とみなされて間があくので、空白をはさむ */
export const pair = (x: string, y: string): string => `(${x}," "${y})`;
export const ptMx = (x: Rat | number, y: Rat | number, dec: boolean = false, color: boolean = false): string => {
  const [X, Y] = [nOf({ dec }, x), nOf({ dec }, y)];
  return color ? pair(`#b{${X}}`, `#c{${Y}}`) : pair(X, Y);
};
/** となりにならべる数の文（$1$、$2$、$3$） */
export const listJa = (qs: readonly string[]): string => qs.map((q) => `$${q}$`).join('、');

/** 代入した式：12÷3、-12÷(-3) */
export const subMx = (l: Inv, x: Rat | number): string => `#d{${nOf(l, l.a)}}÷#b{${pOf(l, x)}}`;
/** 代入の計算を1行に書いたもの（12÷3=4）。分数でわるときは、逆数をかける形もはさむ */
export function subLine(l: Inv, x: Rat | number): string {
  const q = toQ(x),
    y = `#c{${nOf(l, yAt(l, q))}}`;
  const s = !l.dec && q.d !== 1 ? `${subMx(l, q)}=#d{${nOf(l, l.a)}}×#b{${pMx(qdiv(Q1, q))}}` : subMx(l, q);
  return `${s}=${y}`;
}

/** 数の大きさと分母が、図にできる範囲か */
export function checkSize(name: string, q: Rat, max: number = 1000, den: number = 12): void {
  if (Math.abs(qnum(q)) > max) throw new UserError(`${name}が大きすぎます。${max} までの数にしてください`);
  if (q.d > den && 100 % q.d !== 0) throw new UserError(`${name}の分母が大きすぎます。${den} までの分母にしてください`);
}
/** 欄に小数で打たれたか */
export const isDec = (...a: readonly (readonly EdNode[])[]): boolean => a.some((f) => nodesStr(f).includes('.'));
/** 欄から比例定数を読む（y＝□/x の □）。0 は断る */
export function rCoef(a: readonly EdNode[], name: string = '比例定数', max: number = 1000, den: number = 10): Inv {
  if (!a.length) throw new UserError(`${name}を入れてください。y＝1/x なら 1、y＝−1/x なら −1 です`);
  const q = rNum(a, name);
  if (!q.n) throw new UserError(`${name}が 0 だと、y はいつも 0 になり、反比例とはいえません。0 でない数にしてください`);
  checkSize(name, q, max, den);
  return { a: q, dec: isDec(a) && qdecPlaces(q) >= 0 };
}
/** 1組の値から、比例定数を読む（式を求める問題で、共通に使う） */
export function readOne(x0: Rat, y0: Rat, dec: boolean): Inv {
  if (!x0.n) throw new UserError('反比例では、x＝0 のときの y の値はありません。x の値を 0 でない数にしてください');
  if (!y0.n) throw new UserError('反比例では、y が 0 になることはありません。y の値を 0 でない数にしてください');
  checkSize('x の値', x0, 200, 6);
  checkSize('y の値', y0, 500, 6);
  const a = qmul(x0, y0);
  if (Math.abs(qnum(a)) > 3000) throw new UserError('比例定数が大きくなりすぎます。もう少し小さい数にしてください');
  if (a.d > 12 && !(dec && qdecPlaces(a) >= 0)) throw new UserError('比例定数が、こまかい分数になります。もう少しきりのよい数にしてください');
  return { a, dec: dec && qdecPlaces(a) >= 0 };
}

/* ================ 図：表の下に、同じ広さの長方形（Boxes） ================
 * 表の列の真下に、よこ x・たて y の長方形を置く。反比例なら、形は変わっても、どれも同じ広さ（同じ数のます）。
 * 「x が 2倍なら y は半分」が、読まなくても見える。 */

export interface BoxOpt {
  xs: readonly Rat[];
  ys: readonly (Rat | null)[];
  dec?: boolean;
  /** 表の上下にあける、矢印の段（0・1・2） */
  hops?: 0 | 1 | 2;
  /** y の段の矢印に、分数を書くか（たてに長いので、場所を多くあける） */
  tall?: boolean;
  /** 長方形を出すか。省くと、x も y も正の数のときだけ */
  rect?: boolean;
  /** 長方形の下に x×y の計算を書く場所をあけるか */
  prod?: boolean;
}
export interface BoxView {
  y: readonly number[] | 'all' | 'none';
  hops?: readonly Hop[];
  pick?: Readonly<Record<number, Pen>>;
  mark?: Readonly<Record<number, string>>;
  /** x×y の計算を書く列。値がほかとちがう列は bad に入れる（赤で書く） */
  prod?: readonly number[];
  bad?: readonly number[];
  /** 長方形を出す列。省くと、y が見えている列 */
  rect?: readonly number[];
  alt: string;
}
const RECT_H = 92;
const PROD_H = 38;
export class Boxes {
  readonly F: FuncFig;
  readonly o: BoxOpt;
  readonly rect: boolean;
  private readonly gap: number;
  constructor(o: BoxOpt) {
    this.o = o;
    this.rect = o.rect ?? (o.xs.every((x) => x.n > 0) && o.ys.every((y) => y && y.n > 0));
    const h = o.hops ?? 0;
    this.gap = h === 2 ? (o.tall ? 58 : HOP2) : h === 1 ? (o.tall ? HOP_TALL : HOP) : 4;
    this.F = new FuncFig({
      xs: o.xs,
      ys: o.ys,
      plane: false,
      top: h === 2 ? HOP2 : h === 1 ? HOP : 4,
      bottom: this.gap + (this.rect ? RECT_H : 0) + (o.prod ? PROD_H : 0) + 4,
      ...(o.dec ? { dec: true } : {}),
    });
  }
  scene(v: BoxView): Scene {
    const { xs, ys } = this.o,
      F = this.F,
      n = xs.length;
    const on = v.y === 'all' ? xs.map((_, i) => i) : v.y === 'none' ? [] : v.y;
    const [, y0] = F.cell(0, 0),
      [, y1] = F.cell(1, 0),
      low = y1 + (y1 - y0) / 2,
      base = low + this.gap + (this.rect ? RECT_H : 0);
    const col = n > 1 ? F.cell(0, 1)[0] - F.cell(0, 0)[0] : 70;
    const els: El[] = [];
    if (this.rect) {
      /* たてとよこの縮尺は別でよい。どの長方形も同じ縮尺なので、広さは正しくくらべられる */
      const mx = Math.max(...xs.map(qnum)),
        my = Math.max(...ys.map((y) => (y ? qnum(y) : 0))),
        kx = Math.min(col * 0.86, 62) / mx,
        ky = (RECT_H - 8) / my;
      els.push(boxAt('bz', F.cell(0, 0)[0] - col / 2, base - 0.6, col * n, 1.2, { pen: 'g', fill: 0.8, line: false, enter: 'none' }));
      for (const i of v.rect ?? on) {
        const x = qnum(xs[i]),
          y = ys[i] ? qnum(ys[i]!) : 0;
        if (!y) continue;
        const w = Math.max(x * kx, 2.4),
          h = Math.max(y * ky, 2.4),
          cx = F.cell(0, i)[0],
          pen: Pen = v.bad?.includes(i) ? 'e' : 'd';
        els.push(boxAt(`bx-${i}`, cx - w / 2, base - h, w, h, { pen, fill: 0.24, w: 1.7, enter: 'fade' }));
        /* ますの線。整数で、細かすぎないときだけ（「どれも 12 ます」と数えられる） */
        if (Number.isInteger(x) && Number.isInteger(y) && x * y <= 60 && w / x >= 3.4 && h / y >= 3.4 && x * y > 1) els.push(tiles(`bt-${i}`, cx - w / 2, base - h, w, h, x, y, pen));
      }
    }
    /* 列がせまくて、負の数もあるときは、計算の式が入らない。答えの数だけを書き、左に「x×y」と書く */
    const tight = n > 4 && xs.some((x, i) => x.n < 0 || (ys[i] && ys[i]!.n < 0));
    if (tight && v.prod?.length) els.push(txt('bl', at(F.cell(0, 0)[0] - col / 2 - 14, base + 20), '#b{x}×#c{y}', { size: 13, bold: true }));
    for (const i of v.prod ?? []) {
      const y = ys[i];
      if (!y) continue;
      const cx = F.cell(1, i)[0],
        pen: Pen = v.bad?.includes(i) ? 'e' : 'd';
      if (tight) els.push(txt(`br-${i}`, at(cx, base + 20), slash(nOf({ dec: !!this.o.dec }, qmul(xs[i], y))), { size: 16, bold: true, pen }));
      else els.push(txt(`bq-${i}`, at(cx, base + 11), slash(`#b{${F.num(xs[i])}}×#c{${pOf({ dec: !!this.o.dec }, y)}}`), { size: n > 5 ? 11 : n > 4 ? 12 : 13 }), txt(`br-${i}`, at(cx, base + 28), slash(nOf({ dec: !!this.o.dec }, qmul(xs[i], y))), { size: 16, bold: true, pen }));
    }
    return F.scene({ y: v.y, hops: v.hops, pick: v.pick, mark: v.mark, over: els, alt: v.alt });
  }
}
/** 分数を、横に長い「1/2」の形にする（せまい所に書くとき） */
export const slash = (s: string): string => s.replace(/\[([^\][]+)\/([^\][]+)\]/g, '$1"/"$2');
/** 長方形の中の、ますの線。1本の折れ線で書く（線が重なっても、こさが変わらないように、まわりのわくの上を通って進む） */
export function tiles(id: string, x: number, y: number, w: number, h: number, nx: number, ny: number, pen: Pen = 'd'): El {
  const p: P2[] = [at(x, y)];
  let up = true;
  for (let i = 1; i < nx; i++) {
    const X = x + (w * i) / nx;
    p.push(at(X, up ? y : y + h), at(X, up ? y + h : y));
    up = !up;
  }
  /* たての線が終わったら、右のふちを通って、よこの線へ */
  p.push(at(x + w, up ? y : y + h));
  let right = true;
  for (let j = 1; j < ny; j++) {
    const Y = up ? y + (h * j) / ny : y + h - (h * j) / ny;
    p.push(at(right ? x + w : x, Y), at(right ? x : x + w, Y));
    right = !right;
  }
  return curve(id, p, { pen, w: 0.9, o: 0.55, enter: 'fade' });
}

/* ================ 図：1つの長方形が、広さを変えずに形を変える（morph） ================ */

/** 左下のかどをそろえた長方形。よこ x・たて y。max は、図に入れる x・y の大きさ */
export function morph(l: Inv, x: Rat | number, max: readonly [number, number], o: { ghost?: readonly (Rat | number)[]; ask?: boolean; h?: number; note?: string } = {}): Scene {
  const H = o.h ?? 176,
    L = 46,
    B = H - 30,
    kx = (327 - L - 40) / max[0],
    ky = (B - 26) / max[1];
  const X = toQ(x),
    y = yAt(l, X),
    w = qnum(X) * kx,
    h = qnum(y) * ky;
  const els: El[] = [
    seg('mx', at(L, B), at(316, B), { pen: 'g', w: 1.4, enter: 'none' }),
    seg('my', at(L, B), at(L, 10), { pen: 'g', w: 1.4, enter: 'none' }),
  ];
  /* 前の形を、うすい点線で残しておく（形だけが変わったことが分かるように） */
  (o.ghost ?? []).forEach((g, i) => {
    const gx = qnum(toQ(g)),
      gy = qnum(yAt(l, g));
    els.push(boxAt(`mg-${i}`, L, B - gy * ky, gx * kx, gy * ky, { pen: 'g', dash: true, w: 1.3, o: 0.7, enter: 'fade' }));
  });
  els.push(boxAt('mr', L, B - h, w, h, { pen: 'd', fill: 0.24, w: 2, enter: 'fade' }));
  if (X.d === 1 && y.d === 1 && X.n * y.n <= 60 && w / X.n > 3.4 && h / y.n > 3.4 && X.n * y.n > 1) els.push(tiles('mt', L, B - h, w, h, X.n, y.n));
  els.push(txt('mX', at(L + w / 2, B + 15), nOf(l, X), { pen: 'b', bold: true, size: 17 }), txt('mY', at(L - 8, B - h / 2), o.ask ? '？' : slash(nOf(l, y)), { pen: 'c', bold: true, size: slash(nOf(l, y)).length > 6 ? 10 : slash(nOf(l, y)).length > 4 ? 12 : 17, anchor: 'r' }));
  if (w > 40 && h > 22) els.push(txt('mA', at(L + w / 2, B - h / 2), nOf(l, l.a), { pen: 'd', bold: true, size: 18, box: true }));
  else els.push(txt('mA', at(L + w + 20 + nOf(l, l.a).length * 3, B - Math.max(h / 2, 12)), nOf(l, l.a), { pen: 'd', bold: true, size: 18 }));
  return paper(els, H, `よこ ${alt(nOf(l, X))}、たて ${o.ask ? '？' : alt(nOf(l, y))} の長方形。広さは ${alt(nOf(l, l.a))}`);
}
/** morph で順に見せる x。約数から3つえらぶ（きれいに割り切れるもの） */
export function shapes(l: Inv): Rat[] {
  const a = qabs(l.a),
    n = a.n,
    ds = Array.from({ length: Math.min(n, 12) }, (_, i) => i + 1).filter((d) => n % d === 0);
  if (l.dec || a.d !== 1 || n < 4 || ds.length < 3) return [Q(1), Q(2), Q(4)];
  /* まん中あたりの3つ：形のちがいが分かり、細くなりすぎない */
  const m = ds.filter((d) => d * d <= n * 6 && d * d * 6 >= n);
  const s = m.length >= 3 ? m : ds.slice(0, 3);
  return [s[0], s[Math.floor((s.length - 1) / 2)], s[s.length - 1]].map((d) => Q(d));
}
/** 広さが変わらないまま、形が変わる動き */
export function morphPlay(l0: Inv, xs?: readonly Rat[]): Scene[] {
  const l = l0.a.n < 0 ? inv(qneg(l0.a), l0.dec) : l0,
    s = xs ?? shapes(l),
    max: [number, number] = [Math.max(...s.map(qnum)), Math.max(...s.map((x) => qnum(yAt(l, x))))];
  return s.map((x, i) => morph(l, x, max, { ghost: s.slice(0, i) }));
}

/* ================ 図：グラフ ================ */

/** 反比例のグラフの座標平面。点と、そのちょうど反対がわの点が入る。原点をまん中に */
export function invPlane(pts: readonly P2[], o: { h?: number; least?: number; leastY?: number } = {}): Plane {
  const all = pts.flatMap((p): P2[] => [p, [-p[0], -p[1]]]);
  return fitPlane(all, { h: o.h ?? 250, least: o.least ?? 12, leastY: o.leastY ?? 12 });
}
/** 原点と点 p を、向かいあうかどにする長方形（広さが |a|） */
export function rectOn(g: Plane, id: string, p: P2, o: { v?: string; fill?: number; pen?: Pen } = {}): El[] {
  const [x, y] = p;
  const out: El[] = [g.region(id, [[0, 0], [x, 0], [x, y], [0, y]], { pen: o.pen ?? 'd', fill: o.fill ?? 0.2 })];
  if (o.v) out.push(txt(`${id}-t`, [x / 2, y / 2], o.v, { pen: o.pen ?? 'd', bold: true, size: 16 }));
  return out;
}
/** 点と座標の名札 */
export function named(g: Plane, id: string, x: Rat, y: Rat, o: { avoid?: readonly El[]; pen?: Pen; dec?: boolean; v?: string } = {}): El[] {
  const p: P2 = [qnum(x), qnum(y)],
    pen = o.pen ?? 'e';
  /* 横の軸の目もりの数がならぶ所も、よける（名札の白い下地で、数がかくれてしまうため） */
  const row = -11 / scaleOf(g).ky,
    ticks = seg('tk', [g.x0, row], [g.x1, row]);
  return [dotp(id, p, { pen, r: 6.2 }), ptTag(g, `${id}-n`, p, o.v ?? ptMx(x, y, !!o.dec), { avoid: [...(o.avoid ?? []), ticks], size: 14, bold: true, pen, box: true })];
}

/* ================ 比例定数を求める（式を求める問題で、同じ手） ================ */

export interface FindOpt {
  /** 図：値を式に入れるとき・両辺にかけるとき・a が求まったとき */
  figIn?: Scene;
  figMul?: Scene;
  figOut?: Scene;
  whyIn?: Why;
  desc?: string;
}
/** 「符号をまちがえた」選択肢を、負の数が出てくるときだけ入れる。
 *  正の数だけの計算で「−」を選ぶ人はいないので、入れても問いにならない。
 *  ただし、ほかのまちがいが2つに足りないときは、数をそろえるために、おわりに足す。 */
export const withSign = (minus: boolean, ans: string, sign: [string, string], rest: ([string, string] | false)[]): ([string, string] | false)[] => {
  if (minus) return [sign, ...rest];
  const kinds = new Set(rest.flatMap((r) => (r && r[0] !== ans ? [r[0]] : [])));
  return kinds.size < 2 ? [...rest, sign] : rest;
};
/** 比例定数のまちがい：わってしまう・符号・たしてしまう */
export const wrongA = (l: Inv, x0: Rat): ([string, string] | false)[] => {
  const y0 = yAt(l, x0),
    s = (q: Rat): string => `$a=${nOf(l, q)}$`,
    ok = (q: Rat): boolean => !qeq(q, l.a) && q.d <= 60;
  const cand: [Rat, string][] = [
    [qdiv(y0, x0), 'わり算で求めるのは、比例のとき。反比例では、何がいつも同じだったかな'],
    [qneg(l.a), '符号をたしかめよう。同じ符号の積は ＋、ちがう符号の積は −'],
    [Q(x0.n * y0.d + y0.n * x0.d, x0.d * y0.d), '$x$ と $y$ をたすのではなく、かけるよ'],
    [qdiv(x0, y0), '$x÷y$ ではなく、$x$ と $y$ の積を求めよう'],
  ];
  const out = cand.map(([q, w]): [string, string] | false => ok(q) && q.n !== 0 && [s(q), w]);
  return withSign(x0.n < 0 || y0.n < 0, s(l.a), out[1] as [string, string], out.filter((_, i) => i !== 1));
};
/** x0 のとき y0 から、比例定数 a を求める2まとまり。y＝a/x に代入 → 両辺に x をかける */
export function findA(b: Builder, l: Inv, x0: Rat, o: FindOpt = {}): void {
  const y0 = yAt(l, x0),
    N = (q: Rat): string => nOf(l, q),
    P = (q: Rat): string => pOf(l, q);
  const X = `#b{${N(x0)}}`,
    Y = `#c{${N(y0)}}`;
  /* x が分数のときは、分数の中に分数が入って読みにくい。はじめから xy＝a の形で入れる */
  const whole = x0.d === 1 || l.dec;
  const one = qeq(x0, Q1);
  b.add(whole ? eq(Y, `[#d{a}/${X}]`) : eq(`#b{${P(x0)}}×#c{${P(y0)}}`, '#d{a}'), {
    label: 'x と y の値を入れる',
    goal: whole ? '$y=[a/x]$ に、分かっている1組の値を入れる' : '$xy=a$ に、分かっている1組の値を入れる',
    desc: o.desc ?? (whole ? `$x=${X}$、$y=${Y}$ を、$y=[#d{a}/x]$ に入れる` : `$y=[a/x]$ は $xy=a$ とも書ける。$x=${X}$ が分数なので、$xy=#d{a}$ に入れるほうが計算しやすい`),
    fig: o.figIn,
    why: o.whyIn ?? whyOne(l, x0),
    quiz: chooseVal(
      whole ? '$y=[a/x]$ に値を入れると、どれ？' : '$xy=a$ に値を入れると、どれ？',
      whole ? `$${N(y0)}=[a/${N(x0)}]$` : `$${P(x0)}×${P(y0)}=a$`,
      whole
        ? [
            !qeq(x0, y0) && y0.d === 1 && [`$${N(x0)}=[a/${N(y0)}]$`, '左辺は $y$、分母は $x$。どちらの値かな'],
            [`$${N(y0)}=${N(x0)}a$`, 'それは比例の式 $y=ax$ に入れた形だよ'],
            [`$${N(y0)}=[a/${N(qneg(x0))}]$`, '符号も、そのまま入れよう'],
          ]
        : [
            [`$${P(y0)}=a×${P(x0)}$`, 'それは比例の式 $y=ax$ に入れた形だよ'],
            [`$${P(x0)}+${P(y0)}=a$`, '$xy$ は「$x$ かける $y$」のことだよ'],
          ],
      whole ? '左の $y$ と、分母の $x$ に、数が入った' : undefined,
    ),
  });
  b.group({
    label: '比例定数を求める',
    goal: '$a$ の値を求める',
    desc: `$#d{a}=x×y$。$#b{${P(x0)}}×#c{${P(y0)}}=#d{${N(l.a)}}$`,
    quiz: chooseVal('$a$ の値は、どれ？', `$a=${N(l.a)}$`, wrongA(l, x0)),
  });
  if (whole && !one)
    b.step(eq(`${`#c{${P(y0)}}`}×#b{${P(x0)}}`, '#d{a}'), {
      label: '両辺に同じ数をかける',
      desc: `両辺に $${N(x0)}$ をかけると、右辺の分母がなくなって、$a$ だけになる`,
      badge: `×${P(x0)}`,
      fig: o.figMul,
      why: whyMul(l, x0),
    });
  b.step(eq('#d{a}', `#d{${N(l.a)}}`), {
    label: 'a の値',
    desc: one ? '$[a/1]$ は $a$ と同じ' : whole ? '左辺を計算する。求める $a$ を左に書く' : '左辺を計算して、$a$ を左に書く',
    fig: o.figOut,
    ...(one || !whole ? { why: whyMul(l, x0) } : {}),
  });
}
/** 式を書く（どの型でも、a が求まったあとの1まとまり） */
export function writeForm(b: Builder, l: Inv, o: { fig?: Scene; why?: Why; line?: Line; tween?: (t: number) => Scene; ms?: number } = {}): void {
  b.add(eq('y', invPen(l)), {
    label: '式に書く',
    goal: '求めた $a$ を、$y=[a/x]$ にもどす',
    desc: l.a.d !== 1 && !l.dec ? `$a=#d{${nOf(l, l.a)}}$。分子が分数になるときは、分母の $${l.a.d}$ を $x$ の前に書いて、$y=${invPen(l)}$` : `$a=#d{${nOf(l, l.a)}}$ だから、$y=${invPen(l)}$${l.a.n < 0 ? '。− は、分数の前に書く' : ''}`,
    fig: o.fig,
    ...(o.tween ? { tween: o.tween, ms: o.ms ?? 1600 } : {}),
    ...(o.why ? { why: o.why } : {}),
    quiz: formQuiz(l),
  });
}
export function formQuiz(l: Inv, q: string = '反比例の式に書くと、どれ？'): Quiz[] {
  const N = nOf(l, l.a);
  return chooseVal(q, `$y=${invMx(l)}$`, [
    [`$y=${l.a.d === 1 && Math.abs(l.a.n) === 1 ? (l.a.n < 0 ? '-x' : 'x') : `${N}x`}$`, 'それは比例の式。反比例は、$x$ が分母にくるよ'],
    l.a.n < 0 && [`$y=${invMx({ ...l, a: qneg(l.a) })}$`, '比例定数の − を、書きわすれているよ'],
    (l.dec || l.a.d === 1) && Math.abs(qnum(l.a)) !== 1 && [`$y=${l.a.n < 0 ? '-' : ''}[x/${nOf(l, qabs(l.a))}]$`, '分母と分子が逆だよ。$x$ は、わる数のほう'],
    /* 正の数のときに − をつける人は少ない。「減るから、ひき算」と考えるまちがいのほうが多い */
    l.a.n > 0 && [`$y=${N}-x$`, 'ひき算の式だと、同じ数ずつ減るよ。いつも同じなのは、$x$ と $y$ の積だったね'],
    l.a.n > 0 && [`$y=${invMx({ ...l, a: qneg(l.a) })}$`, '$x×y$ は正の数だから、− はつかないよ'],
  ]);
}

/* ================ よく使う「なぜ？」 ================ */

/** 比例定数が、かけ算で求まるわけ */
export function whyMul(l: Inv, x0: Rat): Why {
  const y0 = yAt(l, x0),
    N = (q: Rat): string => nOf(l, q),
    P = (q: Rat): string => pOf(l, q);
  const small = x0.n > 0 && y0.n > 0;
  return why(
    'なぜ、比例定数はかけ算で求まるの？',
    '$y=a÷x$ だから、逆にたどると $y×x=a$。$x$ と $y$ の**積**が、いつも $a$ になる。',
    [
      { lines: [eq('#c{y}', '[#d{a}/#b{x}]'), eq('#b{x}×#c{y}', '#d{a}')], note: '両辺に $x$ をかけると、分母の $x$ がなくなる。$6÷2=3$ のとき $2×3=6$ なのと同じ' },
      small && qnum(x0) >= 1 ? { fig: morph(l, x0, [qnum(x0), qnum(y0)], { h: 150 }), note: `よこ $#b{${N(x0)}}$、たて $#c{${N(y0)}}$ の長方形の広さが、比例定数 $#d{${N(l.a)}}$` } : { lines: ctr(`#b{${P(x0)}}×#c{${P(y0)}}=#d{${N(l.a)}}`), note: `$#d{${N(l.a)}}÷#b{${P(x0)}}$ を計算すると、たしかに $#c{${N(y0)}}$ にもどる` },
    ],
    '$y÷x$ が同じになるのは**比例**。反比例では、$x×y$ が同じになるよ。',
  );
}
/** なぜ1組の値だけで式が決まるのか */
export function whyOne(l: Inv, x0: Rat): Why {
  const y0 = yAt(l, x0),
    p: P2 = [qnum(x0), qnum(y0)],
    g = invPlane([p], { h: 216, least: 10, leastY: 10 }),
    a = qnum(l.a);
  const dot = dotp('p', p, { pen: 'e', r: 6 });
  return why(
    'なぜ、1組の値だけで式が決まるの？',
    '反比例の式 $y=[a/x]$ で、分からない数は $a$ **1つだけ**。1組の値があれば、$a$ が決まる。',
    [
      {
        play: [0.25, 0.5, 1.7, 1].map((k, i) => g.scene([...g.hyper('f', a * k, { pen: i === 3 ? 'a' : 'g' }), dot], i === 3 ? '赤い点を通る曲線' : 'a を変えると、曲線の場所が変わる')),
        note: `$a$ を変えると、曲線が動く。点 $${ptMx(x0, y0, l.dec)}$ を通るのは、**1つだけ**`,
        ms: 800,
      },
    ],
  );
}
/** 式を xy＝a の形にしてよいわけ。答えになる数は見せない（このあとの問いで聞くため）。小さい数の例は、問題の a と重ならないものにする */
export function whyTimes(l: Inv, y?: Rat): Why {
  const a = nOf(l, l.a),
    [p, q] = Math.abs(qnum(l.a)) === 6 ? [2, 5] : [2, 3];
  return why(
    'なぜ、かけ算の形にできるの？',
    '$y=a÷x$ の両辺に $x$ をかけると、$x×y=a$。わり算の式は、**かけ算の式に書きかえられる**。',
    [
      { fig: morph(inv(p * q), p, [p, q], { h: 150 }), note: `小さい数で見ると、$${p * q}÷${p}=${q}$ と $${p}×${q}=${p * q}$ は、同じ長方形のこと` },
      y ? { lines: [eq(`#c{${nOf(l, y)}}`, invPen(l)), eq(`#b{x}×#c{${pOf(l, y)}}`, `#d{${a}}`)], note: '両辺に $x$ をかけると、分母の $x$ がなくなる' } : { lines: [eq('#c{y}', '[#d{a}/#b{x}]'), eq('#b{x}×#c{y}', '#d{a}')], note: '両辺に $x$ をかけると、分母の $x$ がなくなる' },
    ],
    '$y÷x$ が同じになるのは**比例**。反比例では、$x×y$ が同じになるよ。',
  );
}
/** xy＝a を y＝a/x に書きかえるわけ（whyTimes の逆） */
export function whyOver(l: Inv): Why {
  const [p, q] = Math.abs(qnum(l.a)) === 6 ? [2, 5] : [2, 3];
  return why(
    'なぜ、xが分母にくるの？',
    '$x×y=a$ の両辺を $x$ でわると、$y=a÷x$。わり算を分数で書くと、わる数の $x$ が**分母**になる。',
    [
      { fig: morph(inv(p * q), p, [p, q], { h: 150 }), note: `小さい数で見ると、$${p}×${q}=${p * q}$ だから、$${q}=${p * q}÷${p}$。広さを、よこでわると、たてになる` },
      { lines: [eq('#b{x}×#c{y}', `#d{${nOf(l, l.a)}}`), eq('#c{y}', invPen(l))], note: '両辺を $x$ でわった形' },
    ],
    '$x$ で**わる**ので、$y=ax$ にはならないよ。',
  );
}
/** 積の符号から、a の符号が決まるわけ */
export function whySign(): Why {
  return why('なぜ、aの符号が分かるの？', '$a=x×y$ だから、$x$ と $y$ の**符号**が分かれば、$a$ の符号も決まる。', [{ lines: [ctr('"（＋）×（＋）＝（＋）　（−）×（−）＝（＋）"'), ctr('"（＋）×（−）＝（−）　（−）×（＋）＝（−）"')], note: '同じ符号なら $a$ は正の数、ちがう符号なら負の数' }]);
}
/** なぜ x が m 倍なら、y は 1/m 倍か（back は、x が 1/m 倍のとき）。
 *  shy：「x×y がいつも同じ」を、このあとの問いで聞くとき。積の式は見せずに、長方形だけで見せる */
export function whyHalf(l0: Inv, o: { m?: number; back?: boolean; shy?: boolean } = {}): Why {
  const m = o.m ?? 2,
    l = l0.a.n < 0 ? inv(qneg(l0.a), l0.dec) : l0;
  /* はじめのよこ：2回（3倍より大きいときは1回）のばしても、図が細くなりすぎない所 */
  const n = m === 2 ? 3 : 2,
    fit = Array.from({ length: 12 }, (_, i) => i + 1).filter((d) => yAt(l, d * m ** (n - 1)).d === 1),
    r = Math.sqrt(qnum(l.a) / m ** (n - 1)),
    x1 = Q(fit.sort((p, q) => Math.abs(p - r) - Math.abs(q - r))[0] ?? 1),
    s = Array.from({ length: n }, (_, i) => qmul(x1, Q(m ** i)));
  const max: [number, number] = [qnum(s[n - 1]), qnum(yAt(l, x1))],
    seq = o.back ? [...s].reverse() : s;
  const N = (q: Rat): string => nOf(l, q),
    half = m === 2 ? '半分' : `$[1/${m}]$`;
  const X = (d: Rat): string => `#b{${N(d)}}×#c{${pOf(l, yAt(l, d))}}=#d{${N(l.a)}}`;
  return why(
    o.back ? `なぜ、xが${m}分の1だとyは${m}倍なの？` : m === 2 ? 'なぜ、xが2倍だとyは半分なの？' : `なぜ、xが${m}倍だとyは${m}分の1なの？`,
    `${o.shy ? '長方形の' : `$x×y$ は、いつも $#d{${N(l.a)}}$。`}広さを変えずに、よこを${o.back ? half : `${m}倍`}にするには、たてを**${o.back ? `${m}倍` : half}**にするしかない。`,
    [
      { play: seq.map((x, i) => morph(l, x, max, { ghost: seq.slice(0, i) })), note: `よこが ${seq.map((x) => `$${N(x)}$`).join(' → ')} と${o.back ? `$[1/${m}]$ 倍` : `${m}倍`}になると、たては${o.back ? `${m}倍` : m === 2 ? '半分' : `$[1/${m}]$ 倍`}になる`, ms: 1100 },
      ...(o.shy ? [] : [{ lines: seq.slice(0, 2).map((x) => ctr(X(x))), note: l0.a.n < 0 ? '比例定数が負の数でも、符号をのぞいて同じことがいえる' : `${o.back ? `$[1/${m}]$ 倍と $${m}$ 倍` : `$${m}$ 倍と $[1/${m}]$ 倍`}をかけると $1$ 倍。だから、積は変わらない` }]),
    ],
    `「$${m}$ 増えたら $${m}$ 減る」ではない。**何倍か**で考えよう。`,
  );
}
/** 比例定数って、何？ */
export function whyConst(l: Inv): Why {
  return why(
    '比例定数って、何のこと？',
    '変わらない決まった数を**定数**という。反比例では、$x$ が変わっても、$x×y$ がいつも同じ。これが**比例定数** $a$。',
    [
      { play: morphPlay(l), note: `形は変わっても、広さ $#d{${nOf(l, qabs(l.a))}}$ は変わらない${l.a.n < 0 ? `（符号をふくめると、比例定数は $${nOf(l, l.a)}$）` : ''}`, ms: 1000 },
      { lines: [eq('y', '[#d{a}/x]'), eq('y', invPen(l))], note: `分子にある数が、比例定数${l.a.n < 0 ? '。分数の前の − もふくむ' : ''}` },
    ],
    '反比例でも、「**反**比例定数」とはいわない。比例と同じで「比例定数」という。',
  );
}
/** どんな形なら反比例か */
export function whyForm(): Why {
  return why(
    'どんな形なら、反比例なの？',
    '$y=[a/x]$（$a$ は決まった数）の形に書けたら反比例。$xy=a$ も、同じことを表す形。',
    [
      { lines: [ctr('y=[#d{12}/x]"　　"x y=#d{12}"　　"y=#d{12}÷x')], note: 'この3つは、書き方がちがうだけで、同じ反比例の式' },
      { lines: [ctr('y=[x/12]"　　"y=12-x"　　"y=12x')], note: 'この3つは、反比例ではない。$[x/12]$ は $[1/12]x$ のことで、比例の式' },
    ],
    '分数の形なら反比例、ではない。$x$ が**分母**にあるかを見よう。',
  );
}
/** x＝0 のとき */
export function whyZero(l: Inv): Why {
  const a = nOf(l, l.a);
  return why(
    'なぜ、x＝0のときの値がないの？',
    `$y=${invMx(l)}$ で $x=0$ とすると、$${a}÷0$ になる。**どんな数も、$0$ でわることはできない**。`,
    [
      { lines: ctr(`#b{0}×"□"=#d{${a}}`), note: `□ にどんな数を入れても、$0×□$ は $0$。$${a}$ にはならないので、あてはまる $y$ が無い` },
      { text: `長方形で考えると、よこが $0$ では、広さを $${nOf(l, qabs(l.a))}$ にすることはできない。` },
    ],
    '「$x=0$ のとき $y=0$」は**比例**の話。反比例では、$x=0$ の所に $0$ と書かないようにしよう。',
  );
}
/** なぜ直線でつながないのか：2つの点の間を、大きくして見る */
export function whySmooth(l: Inv): Why {
  /* 曲がり方がよく分かるように、x が 1 から 4 倍になる所を見る */
  const a = Math.abs(qnum(l.a)),
    r = Math.sqrt(a),
    x1 = Math.max(1, Math.round(r / 2)),
    x2 = x1 * 4,
    pos = inv(qabs(l.a), l.dec),
    f = fOf(pos);
  const g = new Plane({ x: [0, x2 * 1.18], y: [0, f(x1) * 1.18], h: 220 });
  const N = (x: number): string => nOf(pos, yAt(pos, x));
  const ends = [dotp('p', [x1, f(x1)], { pen: 'a', r: 5.6 }), dotp('q', [x2, f(x2)], { pen: 'a', r: 5.6 })];
  const m = x1 * 2,
    line = seg('w', [x1, f(x1)], [x2, f(x2)], { pen: 'e', dash: true, w: 2 }),
    M = dotp('m', [m, f(m)], { pen: 'a', r: 5.6 });
  const more = Array.from({ length: 11 }, (_, i) => x1 + ((x2 - x1) * (i + 1)) / 12).map((x, i) => dotp(`n${i}`, [x, f(x)], { pen: 'a', r: 3 }));
  return why(
    'なぜ、直線でつながないの？',
    '点と点の間にも、$x$ の値はある。間の点を計算すると、まっすぐな線の上には**ならばない**。',
    [
      {
        play: [
          g.scene([...ends, line], '2つの点を、赤い点線でまっすぐ結んだ'),
          g.scene([...ends, line, M], `間の x＝${m} の点は、赤い線より下にある`),
          g.scene([...ends, line, M, ...more], '間の点をもっととると、曲がってならぶ'),
          g.scene([...ends, { ...line, o: 0.3 }, M, g.fn('f', f, { from: x1, to: x2 })], '点がならぶ、なめらかな曲線'),
        ],
        note: `$x=${m}$ のとき $y=${N(m)}$。点は、赤いまっすぐな線よりも**原点に近いほう**にある。間の点を細かくとると、なめらかな曲線になる`,
        ms: 1100,
      },
    ],
    'ものさしを使わずに、手でなめらかにかこう。',
  );
}
/** なぜ軸にぶつからないのか */
export function whyAxis(l: Inv): Why {
  const N = nOf(l, l.a),
    x = [10, 100, 1000];
  const ys = x.map((k) => qdiv(l.a, Q(k)));
  const dec = l.a.d === 1 || l.dec;
  const w = (q: Rat): string => (dec ? fixedNum(q) : nMx(q));
  const s = l.a.n < 0 ? -1 : 1,
    r = Math.sqrt(Math.abs(qnum(l.a))),
    f = fOf(l);
  const wide = (k: number): Scene => {
    const X = r * 3 * k;
    const g = new Plane({ x: [0, X], y: s > 0 ? [-r * 0.5, r * 3] : [-r * 3, r * 0.5], h: 170, grid: false, nx: X * 2, ny: r * 20 });
    return g.scene([...g.hyper('f', qnum(l.a)), dotp('p', [X * 0.86, f(X * 0.86)], { pen: 'e', r: 5 })], k === 1 ? '曲線は、x 軸に近づいていく' : `${k}倍先まで見ても、曲線は x 軸にぶつからない`);
  };
  return why(
    'なぜ、軸にぶつからないの？',
    `$y=0$ になるのは、$${N}$ を何かでわって $0$ になるときだけ。でも、**どんな数でわっても $0$ にはならない**。`,
    [
      { lines: x.map((k, i) => ctr(`#d{${N}}÷#b{${k}}=#c{${w(ys[i])}}`)), note: '$x$ を大きくすると、$y$ はどんどん $0$ に近づく。でも、ぴったり $0$ にはならない' },
      { play: [wide(1), wide(2), wide(4)], note: '$x$ をもっと先まで見ても、すきまは残っている', ms: 900 },
      { text: '$y$ 軸のほうも同じ。$x=0$ のときの点が無いので、$y$ 軸にもぶつからない。' },
    ],
    '軸にくっつけたり、はしをはね上げたりして、かかないようにしよう。',
  );
}
/** 小さい数（0.006 など）を小数で書く。nMx は、けたの多い小数を分数にしてしまうことがある */
function fixedNum(q: Rat): string {
  const s = String(Number(qnum(q).toFixed(6)));
  return s.includes('e') ? nMx(q) : s;
}
/** なぜ2つの曲線になるのか */
export function whyTwo(l: Inv): Why {
  const a = qnum(l.a),
    r = Math.max(3, Math.ceil(Math.sqrt(Math.abs(a)) * 2.2)),
    g = new Plane({ x: [-r, r], y: [-r, r], h: 214 });
  const neg = a < 0;
  const at0 = txt('z', [0, neg ? -r * 0.55 : r * 0.55], '"x＝0 は無い"', { pen: 'e', bold: true, size: 13, box: true, anchor: 'r', dx: -10 });
  return why(
    'なぜ、2つの曲線に分かれるの？',
    '$x=0$ のときの点が**無い**から。グラフは $y$ 軸の所で切れて、右と左の**2つ**に分かれる。',
    [
      { play: [g.scene(g.hyper('f', a).slice(0, 1), 'x が正の数の所の曲線'), g.scene([...g.hyper('f', a).slice(0, 1), g.vert('v', 0, { pen: 'e', w: 3 })[0], at0], 'x＝0 の所には点が無い'), g.scene([...g.hyper('f', a), g.vert('v', 0, { pen: 'e', w: 3 })[0], at0], 'x が負の数の所に、もう1つの曲線')], note: '右の曲線をかく → $x=0$ の点は無い → 左にもう1つの曲線', ms: 1000 },
      { text: neg ? '$a$ が負の数のとき、$x×y$ が負の数だから、$x$ と $y$ は**ちがう符号**。だから、左上と右下にできる。' : '$a$ が正の数のとき、$x×y$ が正の数だから、$x$ と $y$ は**同じ符号**。だから、右上と左下にできる。' },
    ],
    '2つの曲線を、つないでしまわないこと。片方だけで終わらせないこと。',
  );
}
/** 減っていても反比例とはかぎらない（和が一定・差が一定との見くらべ） */
export function whyNotSum(total: number = 12): Why {
  const xs = [1, 2, 3, 4].map((x) => Q(x)),
    A = new Boxes({ xs, ys: xs.map((x) => qdiv(Q(total), x)), prod: true }),
    B = new Boxes({ xs, ys: xs.map((x) => Q(total - x.n)), prod: true });
  return why(
    '減っていれば、反比例なの？',
    '反比例は「$x$ が増えると $y$ が減る」ことではなく、**$x×y$ がいつも同じ**こと。',
    [
      { fig: A.scene({ y: 'all', prod: [0, 1, 2, 3], alt: `y＝${total}÷x の表。x×y は、いつも ${total}` }), note: `$y=[${total}/x]$ … 積がどれも $${total}$。**反比例**` },
      { fig: B.scene({ y: 'all', prod: [0, 1, 2, 3], bad: [0, 1, 2, 3], alt: `y＝${total}−x の表。x×y は、同じにならない` }), note: `$y=${total}-x$ … 減っているけれど、積はばらばら。反比例**ではない**` },
    ],
    '「増えるか減るか」だけで決めないで、積をたしかめよう。',
  );
}
export { HOP, HOP2, HOP_TALL, hop, qabs, qeq, qneg, type Hop };
