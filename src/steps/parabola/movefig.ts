/* 動く物と、グラフを、1つの図の中で同時に見せる（左に物、右にグラフ）。落下・坂・電車・ふりこ で使う。
 * x 秒後の物の場所と、グラフの上の点が、いつも同じ時刻になる。「だんだん速くなる」が、間の広がり方で見える。 */
import { at, paper } from '../../figure/chart.ts';
import { Board, clearScale, isScaleNum } from '../../figure/funcfig.ts';
import { Plane } from '../../figure/graph.ts';
import { circ, dotp, seg, txt, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { fOf, type Sq } from './core.ts';

export type MoveKind = 'fall' | 'slope' | 'car' | 'pend';
/** きりのよい目もりの間かく（5〜6こくらいになるように） */
export function niceStep(max: number, n: number = 5): number {
  const r = max / n,
    p = 10 ** Math.floor(Math.log10(r));
  for (const k of [1, 2, 5, 10]) if (k * p >= r - 1e-12) return Math.round(k * p * 1e9) / 1e9;
  return 10 * p;
}
/** 0 から始まる座標平面（場面の問題は、x も y も 0 以上） */
export function firstQuad(X: number, Y: number, o: { xn?: number; yn?: number } = {}): Plane {
  const sx = niceStep(X, o.xn ?? 5),
    sy = niceStep(Y, o.yn ?? 5);
  return new Plane({ x: [0, X * 1.12], y: [0, Y * 1.12], sx, sy, nx: sx, ny: sy, h: 220 });
}
/** 図の中の座標平面の、方眼・軸・目もり。x 軸の名前が矢印の先にかかるので、少し上へずらす */
export const baseOf = (B: Board): El[] => B.base().map((e) => (e.k === 'txt' && e.id === 'axxn' && e.v === 'x' ? { ...e, dx: 5, dy: -15 } : e));
const H = 222;
export interface Mark {
  x: number;
  /** 物のそばに書く文字（「2秒後」など） */
  v?: string;
  pen?: Pen;
}
export class MoveFig {
  readonly B: Board;
  readonly g: Plane;
  readonly kind: MoveKind;
  readonly f: (x: number) => number;
  readonly X: number;
  readonly Y: number;
  readonly a: number;

  constructor(q: Sq, kind: MoveKind, X: number) {
    this.kind = kind;
    this.f = fOf(q);
    this.a = this.f(1);
    this.X = X;
    this.Y = this.f(X);
    this.g = firstQuad(X, this.Y);
    this.B = new Board(this.g, { x: 152, y: 14, w: 160, h: 176 });
  }
  /** 進んだ割合 u（0〜1）のときの、物の場所（紙の px） */
  spot(u: number): [number, number] {
    switch (this.kind) {
      case 'fall':
        return [44, 22 + u * 168];
      case 'slope':
        return [22 + u * 84, 24 + u * 158];
      case 'car':
        return [20 + u * 84, 108];
      default:
        return [58 + u * 34, 18 + u * 160];
    }
  }
  private ground(): El[] {
    const L = (id: string, a: [number, number], b: [number, number], w: number = 2): El => seg(id, at(...a), at(...b), { pen: 'g', w, enter: 'none' });
    switch (this.kind) {
      case 'fall':
        return [L('gr', [14, 200], [116, 200], 3), L('gt', [14, 12], [34, 12], 3), seg('gd', at(44, 22), at(44, 190), { pen: 'g', dash: true, w: 1.2, enter: 'none' })];
      case 'slope':
        return [L('gr', [10, 26], [104, 202], 3), L('gt', [10, 202], [104, 202], 1.6), L('gu', [10, 26], [10, 202], 1.6)];
      case 'car':
        return [L('gr', [8, 118], [120, 118], 3)];
      default:
        return [L('gr', [30, 14], [92, 14], 4)];
    }
  }
  private mover(id: string, x: number, m: { o?: number; v?: string; pen?: Pen; hot?: boolean; low?: boolean }): El[] {
    const [X, Y] = this.spot(this.Y ? this.f(x) / this.Y : 0),
      { o = 1, v, pen = 'b', hot = false } = m;
    const out: El[] = [];
    if (this.kind === 'pend') out.push(seg(`${id}s`, at(58, 14), at(X, Y), { pen: 'k', o, w: 1.6 }));
    out.push(circ(id, at(X, Y), 7, { pen, fill: o < 1 ? 0.12 : 0.55, o, hot, enter: 'fade' }));
    if (v) {
      /* 電車は横に進むので、文字は上に。ほかは右に */
      if (this.kind === 'car') out.push(txt(`${id}v`, at(X, Y), v, { dy: m.low ? 26 : -20, size: 13, pen, o: 1 }));
      else out.push(txt(`${id}v`, at(X, Y), v, { dx: 12, anchor: 'l', size: 13, pen, o: 1 }));
    }
    return out;
  }
  /** now は、いま動いている物の時刻。marks は、止めて見せる時刻 */
  scene(o: { now?: number; nowV?: string; marks?: readonly Mark[]; curve?: 'all' | 'none' | 'thin'; on?: readonly El[]; names?: boolean; ghosts?: boolean; dot?: boolean }, alt: string): Scene {
    const { now, marks = [], curve = 'all', on = [] } = o;
    const els: El[] = [...this.ground(), ...baseOf(this.B)];
    if (curve !== 'none') els.push(...this.B.put([this.g.fn('f', this.f, { pen: 'a', from: 0, to: this.X * 1.12, o: curve === 'thin' ? 0.35 : 1 })]));
    if (o.ghosts) {
      /* 同じ時間ごとの場所。間が、だんだん広くなる */
      const st = niceStep(this.X, 4);
      for (let i = 1, x = st; x <= this.X + 1e-9 && i < 9; i++, x += st) els.push(...this.mover(`gh${i}`, x, { o: 0.45 }));
    }
    els.push(...clearScale(this.B.put([...on, ...marks.map((m, i) => dotp(`mp${i}`, [m.x, this.f(m.x)] as P2, { pen: m.pen ?? 'b', r: 5 }))])));
    /* 2つの場所が近すぎるときは、文字が重なるので、あとのほうだけに書く */
    const pos = marks.map((m) => this.spot(this.Y ? this.f(m.x) / this.Y : 0)),
      close = (i: number): boolean => this.kind !== 'car' && i + 1 < pos.length && Math.abs(pos[i + 1][1] - pos[i][1]) < 15;
    marks.forEach((m, i) => els.push(...this.mover(`mk${i}`, m.x, { v: close(i) ? undefined : m.v, pen: m.pen, low: i % 2 === 1 })));
    if (now !== undefined) els.push(...this.mover('ball', now, { v: o.nowV, hot: true }), ...(o.dot === false ? [] : this.B.put([dotp('nowp', [now, this.f(now)] as P2, { pen: 'b', r: 5.5, hot: true })])));
    return paper(els, H, alt, isScaleNum);
  }
}
