/* 比例の利用STEP の、みんなで使う部品。
 *
 * 1つの入力の型を、1つの Mod（読み方・問題文・解き方）にする。
 * 図の基本は Duo：左に「場面の絵」、右に「グラフ」。同じ x で、絵と点が同時に動く。
 * 色の約束：x のもの＝b だいだい、y のもの＝c 緑、比例定数＝d 紫、グラフ＝a 青。絵・式・文で同じ色にする。 */
import { Q, qdecPlaces, qdiv, type Rat } from '../../core/rational.ts';
import type { Vals } from '../../kit/vals.ts';
import type { Ask, Kind, KitSolution } from '../../kit/theme.ts';
import { at, paper } from '../../figure/chart.ts';
import { Board, clearScale, isScaleNum } from '../../figure/funcfig.ts';
import { Plane } from '../../figure/graph.ts';
import { txt, type El, type Scene } from '../../figure/scene.ts';
import { plain } from '../../math/m.ts';
import { nMx, qnum, qround, toQ } from '../../math/num.ts';

/* 型ごとに問題の形がちがうので、ここだけは any（読む・解くが、同じファイルの中で組になっている） */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface Mod<P = any> {
  kind: Kind;
  read(v: Vals): P;
  text(p: P): string;
  ask(p: P): Ask;
  start(p: P): string;
  solve(p: P): KitSolution;
}

/** 数の書き方：小数第3位までで書ける数は小数、書けない数は分数 */
export const N = (v: Rat | number): string => {
  const q = toQ(v),
    k = qdecPlaces(q);
  return nMx(q, k >= 0 && k <= 3);
};
/** 式の中では分数のほうが見やすい単元（グラフと図形）で使う */
export const F = (v: Rat | number): string => nMx(v);
/** 記法 → 読み上げ・題に使う、ただの文字 */
export const T = (m: string): string => plain(m);
export const num = qnum;

/** 目もりの間かく。max までを、n 個くらいに区切る、きりのよい数 */
export function tick(max: number, n = 4): number {
  const r = max / n,
    p = 10 ** Math.floor(Math.log10(r));
  for (const k of [1, 2, 5, 10]) if (k * p >= r * 0.999) return Number((k * p).toPrecision(3));
  return 10 * p;
}

/** 絵に渡すもの。x・y はいまの量、mx・my は図の中でいちばん大きい量（長さを決めるもと） */
export interface PicArg {
  x: number;
  y: number;
  mx: number;
  my: number;
  /** 絵につける文字（記法）。空なら書かない */
  xt: string;
  yt: string;
  /** 分かっている組の絵か（影の絵の棒と木のように、ものが変わるとき） */
  first: boolean;
  /** 0〜1：動きの途中（歯車が回る、など） */
  turn: number;
}
/** 左の絵。紙の (0, 0)〜(148, 200) に描く */
export type Pic = (a: PicArg) => El[];

export interface DuoState {
  x: number;
  xt?: string;
  yt?: string;
  /** 軸の上の数 */
  gx?: string;
  gy?: string;
  /** グラフ：'no' まだ無い、'part' いまの点まで（先は点線）、'all' ぜんぶ */
  curve?: 'no' | 'part' | 'all';
  /** 分かっている組の点も残す（その軸の数） */
  ref?: { x: number; gx?: string; gy?: string };
  /** 反比例：原点と点でできる長方形（面積＝積） */
  rect?: string | true;
  /** グラフの式の名札 */
  eq?: string;
  /** x の変域の右の端 */
  lim?: { x: number; t: string; y?: string };
  first?: boolean;
  turn?: number;
  hot?: boolean;
  /** 点を出さない */
  noDot?: boolean;
}
export const DUO_H = 204;
/* 右は、軸の名前 x が入るだけあける */
const BX = { x: 188, y: 16, w: 126, h: 146 };

/** 左に絵、右にグラフ */
export class Duo {
  readonly B: Board;
  readonly g: Plane;
  readonly o: { kind: 'prop' | 'inv'; a: number; mx: number; my: number; pic: Pic };
  constructor(o: { kind: 'prop' | 'inv'; a: number; mx: number; my: number; pic: Pic }) {
    this.o = o;
    /* 式の名札（比例は左上、反比例は右上）が、点や曲線にかからないように、軸を長めにとる */
    const k = o.kind === 'inv' ? Math.max(1.16, Math.sqrt(o.a / (0.4 * o.mx * o.my))) : 1.16,
      ky = o.kind === 'inv' ? Math.max(k, 1.28) : 1.28,
      sx = tick(o.mx * k * 0.95),
      sy = tick(o.my * ky * 0.95);
    this.g = new Plane({ x: [0, o.mx * k], y: [0, o.my * ky], sx, sy, nx: sx, ny: sy });
    this.B = new Board(this.g, BX);
  }
  f(x: number): number {
    return this.o.kind === 'prop' ? this.o.a * x : this.o.a / x;
  }
  scene(s: DuoState, alt: string): Scene {
    const { g, B, o } = this,
      y = this.f(s.x),
      els: El[] = [];
    const c = s.curve ?? 'all',
      R = g.x1,
      x0 = o.kind === 'inv' ? o.a / g.y1 : 0;
    if (s.rect && o.kind === 'inv') {
      els.push(g.region('rect', [[0, 0], [s.x, 0], [s.x, y], [0, y]], { pen: 'd', fill: 0.2 }));
      if (s.rect !== true) {
        /* 長方形が細くて数が入らないときは、右の下に出す（曲線は、そこまで来ない） */
        const thin = s.x * B.kx < 9 * String(s.rect).length + 4;
        /* はじめの組の点線が、数の上を通らない場所をえらぶ（まん中が、いちばんよい） */
        const w = String(s.rect).length * 4.4 + 2,
          r = s.ref ? [s.ref.x, this.f(s.ref.x)] : null,
          free = ([u, v]: readonly number[]): boolean => !r || ((r[1] >= y || Math.abs(r[1] - y * v) * B.ky > 10) && (r[0] >= s.x || Math.abs(r[0] - s.x * u) * B.kx > w)),
          [u, v] = [[0.5, 0.5], [0.5, 0.27], [0.5, 0.73], [0.3, 0.5], [0.7, 0.5]].find((c) => free(c) && Math.min(c[0], 1 - c[0]) * s.x * B.kx > w) ?? [0.5, 0.5];
        els.push(txt('rect-t', thin ? [s.x, y * 0.24] : [s.x * u, y * v], s.rect, { pen: 'd', size: 15, bold: true, ...(thin ? { anchor: 'l' as const, dx: 6 } : {}) }));
      }
    }
    if (c !== 'no') {
      const cut = c === 'part' ? Math.max(s.x, x0) : R;
      els.push(g.fn('f', (x) => this.f(x), { from: x0, to: s.lim && c === 'all' ? s.lim.x : cut, pen: 'a' }));
      if (c === 'part') els.push(g.fn('f2', (x) => this.f(x), { from: cut, to: R, pen: 'a', dash: true, o: 0.55 }));
    }
    if (s.lim) {
      /* いまの x が変域の終わりのすぐ近くだと、数字が重なる。そのときは、いまの x だけを書く */
      const gap = Math.abs(s.lim.x - s.x) * B.kx,
        near = !!s.gx && gap >= 1 && gap < 34;
      els.push(...g.guide('lim', [s.lim.x, this.f(s.lim.x)], { x: near ? '' : s.lim.t, px: 'b', py: 'c', ...(s.lim.y ? { y: s.lim.y } : {}) }), ...g.pt('limp', [s.lim.x, this.f(s.lim.x)], undefined, { pen: 'a', r: 5 }));
    }
    const p: [number, number] = [s.x, y];
    if (s.ref) {
      const q: [number, number] = [s.ref.x, this.f(s.ref.x)],
        farX = Math.abs(q[0] - p[0]) * B.kx > 30,
        farY = Math.abs(q[1] - p[1]) * B.ky > 19;
      els.push(...g.guide('ref', q, { x: farX ? (s.ref.gx ?? '') : '', y: farY ? (s.ref.gy ?? '') : '', px: 'g', py: 'g' }), ...g.pt('refp', q, undefined, { pen: 'g', r: 4.5 }));
    }
    if (!s.noDot && !(s.lim && Math.abs(s.lim.x - s.x) * B.kx < 1)) els.push(...g.guide('now', p, { x: s.gx ?? '', y: s.gy ?? '', px: 'b', py: 'c' }), ...g.pt('nowp', p, undefined, { pen: 'e', r: 6, ...(s.hot ? { hot: true } : {}) }));
    const eq = s.eq ? [txt('eqt', o.kind === 'prop' ? at(BX.x + 7, BX.y + 13) : at(BX.x + BX.w - 2, BX.y + 12), s.eq, { pen: 'a', size: 15, bold: true, anchor: o.kind === 'prop' ? 'l' : 'r', box: true })] : [];
    const pic = o.pic({ x: s.x, y, mx: o.mx, my: o.my, xt: s.xt ?? '', yt: s.yt ?? '', first: !!s.first, turn: s.turn ?? 0 });
    return paper(clearScale([...pic, ...B.base().map((e) => (e.k === 'txt' && e.id === 'axxn' ? { ...e, dx: 6, dy: 1, anchor: 'l' as const } : e)), ...B.put(els), ...eq]), DUO_H, alt, isScaleNum);
  }
}

/** わりきれなくて分数になった答えに、およその数をそえる（場面の答えは、分数だけでは大きさが分かりにくい） */
export const about = (q: Rat, u: string): string => {
  if (!N(q).includes('[')) return '';
  const a = Math.abs(num(q));
  return `（約$${nMx(qround(q, a >= 100 ? 0 : a >= 1 ? 1 : 2), true)}${u}$）`;
};

/** 何倍か（きりのよいときだけ） */
export const times = (a: Rat, b: Rat): Rat | null => {
  const q = qdiv(a, b);
  return q.d === 1 || qdecPlaces(q) === 1 ? q : null;
};
export { Q };
