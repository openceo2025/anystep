/* 座標平面とグラフ。比例・反比例・一次関数・y=ax²・点の移動などで使う。画面には依存しない。
 *
 *   const g = new Plane({ x: [-6, 6], y: [-6, 6] });          // 範囲を自分で決める
 *   const g = planeFor([[2, 5], [-1, -1]]);                   // 点がぜんぶ入る範囲を、自動で決める
 *   g.scene([...g.line('f', 2, 1, { pen: 'a' }), ...g.pt('A', [2, 5], 'A(2,5)')], 'y=2x+1 のグラフ')
 *
 * たてとよこの縮尺は、ふつうは別（stretch）。範囲と目もりの間かくで、見やすい形にする。
 * 方眼・軸・目もりの数字は、出てくる動きをしない（はじめから紙に印刷してあるもの、というあつかい）。 */
import { mWidth, mx } from '../math/m.ts';
import { nMx } from '../math/num.ts';
import { niceStep } from './numline.ts';
import { curve, declutter, dotp, gridEl, poly, seg, txt, type El, type P2, type Pen, type Scene } from './scene.ts';

export interface PlaneOpt {
  /** 見せる範囲 */
  x: readonly [number, number];
  y: readonly [number, number];
  /** 方眼の間かく（省くと自動） */
  sx?: number;
  sy?: number;
  /** 数字を書く間かく（省くと自動） */
  nx?: number;
  ny?: number;
  /** 方眼を描くか（省くと描く） */
  grid?: boolean;
  /** 図の高さ（px）。省くと 250 */
  h?: number;
  /** 軸の名前（mx の記法）。省くと x と y */
  xName?: string;
  yName?: string;
  /** よことたてを同じ縮尺にする（直角や円がゆがまないように） */
  same?: boolean;
  /** 原点の O を書かない */
  noO?: boolean;
}
export interface LineOpt {
  pen?: Pen;
  w?: number;
  dash?: boolean;
  hot?: boolean;
  o?: number;
  enter?: El['enter'];
  /** この範囲だけを描く（変域） */
  from?: number;
  to?: number;
}
const r6 = (v: number): number => Math.round(v * 1e6) / 1e6;

export class Plane {
  readonly x0: number;
  readonly x1: number;
  readonly y0: number;
  readonly y1: number;
  readonly sx: number;
  readonly sy: number;
  private readonly o: PlaneOpt;
  readonly h: number;

  constructor(o: PlaneOpt) {
    this.o = o;
    [this.x0, this.x1] = o.x;
    [this.y0, this.y1] = o.y;
    this.sx = o.sx ?? niceStep(this.x1 - this.x0, 14);
    this.sy = o.sy ?? niceStep(this.y1 - this.y0, 13);
    this.h = o.h ?? 250;
  }

  private get longX(): boolean {
    return mWidth(mx(this.o.xName ?? 'x')) > 1.6;
  }
  private get longY(): boolean {
    return mWidth(mx(this.o.yName ?? 'y')) > 1.6;
  }
  /** 方眼・軸・目もりの数字。数字の id は ax… で始まる（ほかの文字と重なるものは scene が消す） */
  base(): El[] {
    const { x0, x1, y0, y1, sx, sy, o } = this;
    const out: El[] = [];
    if (o.grid !== false) out.push(gridEl('grid', { x0, x1, y0, y1 }, sx, sy));
    const ax = y0 <= 0 && y1 >= 0 ? 0 : y0,
      ay = x0 <= 0 && x1 >= 0 ? 0 : x0;
    out.push(seg('axx', [x0, ax], [x1, ax], { w: 1.8, ends: '>', enter: 'none' }), seg('axy', [ay, y0], [ay, y1], { w: 1.8, ends: '>', enter: 'none' }));
    const xn = o.xName ?? 'x',
      yn = o.yName ?? 'y';
    /* x（分）のように長い名前は、軸の先ではなく、右下・左上に書く */
    out.push(
      this.longX ? txt('axxn', [x1, ax], xn, { dx: 20, dy: 27, size: 13, anchor: 'r', enter: 'none' }) : txt('axxn', [x1, ax], xn, { dx: 9, dy: 1, size: 15, anchor: 'l', enter: 'none' }),
      this.longY ? txt('axyn', [ay, y1], yn, { dx: -10, dy: -11, size: 13, anchor: 'l', enter: 'none' }) : txt('axyn', [ay, y1], yn, { dy: -10, size: 15, enter: 'none' }),
    );
    const every = (range: number, s: number, want: number): number => {
      for (const k of [1, 2, 5, 10, 20, 50]) if (range / (s * k) <= want) return s * k;
      return s * 100;
    };
    const nx = o.nx ?? every(x1 - x0, sx, 9),
      ny = o.ny ?? every(y1 - y0, sy, 7);
    for (let i = Math.ceil(x0 / nx - 1e-9); i * nx < x1 - (x1 - x0) * 0.03; i++) {
      const v = r6(i * nx);
      if (v === 0) continue;
      out.push(txt(`axx${v}`, [v, ax], nMx(v, true), { dy: 12, size: 11.5, pen: 'g', enter: 'none' }));
    }
    for (let i = Math.ceil(y0 / ny - 1e-9); i * ny < y1 - (y1 - y0) * 0.03; i++) {
      const v = r6(i * ny);
      if (v === 0) continue;
      out.push(txt(`axy${v}`, [ay, v], nMx(v, true), { dx: -5, size: 11.5, pen: 'g', anchor: 'r', enter: 'none' }));
    }
    if (!o.noO && ax === 0 && ay === 0) out.push(txt('axO', [0, 0], 'O', { dx: -8, dy: 11, size: 12.5, enter: 'none' }));
    return out;
  }

  /** 図にする。els の文字と重なる目もりの数字は、自動で消す */
  scene(els: readonly (El | null | undefined | false)[], alt: string): Scene {
    const all = [...this.base(), ...els.filter((e): e is El => !!e)];
    /* 左に数字がならぶときは、いちばん長い数字が入るだけあける */
    const wide = Math.max(0, ...all.map((e) => (e.k === 'txt' && e.anchor === 'r' && e.p[0] === 0 ? mWidth(mx(e.v)) * (e.size ?? 15) : 0)));
    const s: Scene = {
      view: { x0: this.x0, x1: this.x1, y0: this.y0, y1: this.y1 },
      stretch: !this.o.same,
      h: this.h,
      pad: [22, 26, this.longX ? 38 : this.y0 >= 0 ? 24 : 14, this.x0 >= 0 ? Math.max(26, wide + 11) : 16],
      els: all,
      alt,
    };
    return declutter(s, (id) => /^ax[xy]-?[0-9.]+$/.test(id) || id === 'axO');
  }

  /** 見える範囲で切った、2点を通る直線の両はし */
  private clip(p: P2, q: P2, from: number, to: number): [P2, P2] | null {
    let t0 = -Infinity,
      t1 = Infinity;
    const d: P2 = [q[0] - p[0], q[1] - p[1]];
    const cut = (a: number, da: number, lo: number, hi: number): boolean => {
      if (Math.abs(da) < 1e-12) return a >= lo - 1e-9 && a <= hi + 1e-9;
      const u = (lo - a) / da,
        v = (hi - a) / da;
      t0 = Math.max(t0, Math.min(u, v));
      t1 = Math.min(t1, Math.max(u, v));
      return t0 <= t1;
    };
    if (!cut(p[0], d[0], Math.max(this.x0, from), Math.min(this.x1, to)) || !cut(p[1], d[1], this.y0, this.y1)) return null;
    return [
      [p[0] + d[0] * t0, p[1] + d[1] * t0],
      [p[0] + d[0] * t1, p[1] + d[1] * t1],
    ];
  }
  /** 直線 y = ax + b（from〜to で変域をしぼれる。変域の外は、薄い点線で出したければ、もう1本ひく） */
  line(id: string, a: number, b: number, o: LineOpt = {}): El[] {
    const { from = -Infinity, to = Infinity, ...st } = o;
    const c = this.clip([0, b], [1, a + b], from, to);
    return c ? [seg(id, c[0], c[1], { w: 2.4, pen: 'a', ...st })] : [];
  }
  /** たての直線 x = k */
  vert(id: string, k: number, o: LineOpt = {}): El[] {
    const { from = -Infinity, to = Infinity, ...st } = o;
    return [seg(id, [k, Math.max(this.y0, from)], [k, Math.min(this.y1, to)], { w: 2.4, pen: 'a', ...st })];
  }
  /** よこの直線 y = k */
  horiz(id: string, k: number, o: LineOpt = {}): El[] {
    const { from = -Infinity, to = Infinity, ...st } = o;
    return [seg(id, [Math.max(this.x0, from), k], [Math.min(this.x1, to), k], { w: 2.4, pen: 'a', ...st })];
  }
  /** 曲線 y = f(x)。見える範囲の外に出た所で切る。n は点の数（前後の図で同じ数にすると、なめらかに変わる） */
  fn(id: string, f: (x: number) => number, o: LineOpt & { n?: number } = {}): El {
    const { from = this.x0, to = this.x1, n = 72, ...st } = o;
    let a = Math.max(this.x0, from),
      b = Math.min(this.x1, to);
    const inside = (x: number): boolean => {
      const y = f(x);
      return y >= this.y0 - 1e-9 && y <= this.y1 + 1e-9;
    };
    /* はしが図の外にあるときは、図のふちまでちぢめる（二分法） */
    const m = 400,
      at = (i: number): number => a + ((b - a) * i) / m;
    let i0 = 0,
      i1 = m;
    while (i0 < m && !inside(at(i0))) i0++;
    while (i1 > i0 && !inside(at(i1))) i1--;
    const edge = (out: number, inn: number): number => {
      let p = out,
        q = inn;
      for (let k = 0; k < 30; k++) {
        const c = (p + q) / 2;
        if (inside(c)) q = c;
        else p = c;
      }
      return q;
    };
    const na = i0 > 0 ? edge(at(i0 - 1), at(i0)) : at(i0),
      nb = i1 < m ? edge(at(i1 + 1), at(i1)) : at(i1);
    a = na;
    b = nb;
    const p: P2[] = Array.from({ length: n + 1 }, (_, i) => {
      const x = a + ((b - a) * i) / n;
      return [x, Math.min(this.y1, Math.max(this.y0, f(x)))];
    });
    return curve(id, p, { w: 2.4, pen: 'a', ...st });
  }
  /** 放物線 y = ax² */
  parab(id: string, a: number, o: LineOpt & { n?: number } = {}): El {
    return this.fn(id, (x) => a * x * x, o);
  }
  /** 反比例 y = k/x（2つの曲線。id は id-p が x>0、id-n が x<0） */
  hyper(id: string, k: number, o: LineOpt & { n?: number } = {}): El[] {
    const { from = -Infinity, to = Infinity, ...st } = o;
    const out: El[] = [];
    const f = (x: number): number => k / x;
    const e = (this.x1 - this.x0) * 1e-4;
    if (this.x1 > 0 && to > 0) out.push(this.fn(`${id}-p`, f, { ...st, from: Math.max(e, from), to: Math.min(this.x1, to) }));
    if (this.x0 < 0 && from < 0) out.push(this.fn(`${id}-n`, f, { ...st, from: Math.max(this.x0, from), to: Math.min(-e, to) }));
    return out;
  }

  /** 点と、その名前。名前は、原点と反対がわに置く（dx・dy で変えられる） */
  pt(id: string, p: P2, name: string = '', o: { pen?: Pen; r?: number; hollow?: boolean; hot?: boolean; dx?: number; dy?: number; size?: number; box?: boolean; anchor?: 'c' | 'l' | 'r' } = {}): El[] {
    const { pen, r = 4.5, hollow, hot, dx, dy, size = 14, box = true, anchor } = o;
    const out: El[] = [dotp(id, p, { r, ...(pen ? { pen } : {}), ...(hollow ? { hollow } : {}), ...(hot ? { hot } : {}) })];
    if (name) {
      const right = p[0] >= 0 ? p[0] < this.x1 - (this.x1 - this.x0) * 0.16 : p[0] < this.x0 + (this.x1 - this.x0) * 0.16;
      const up = p[1] >= 0 ? p[1] < this.y1 - (this.y1 - this.y0) * 0.1 : p[1] < this.y0 + (this.y1 - this.y0) * 0.1;
      out.push(txt(`${id}-t`, p, name, { size, box, anchor: anchor ?? (right ? 'l' : 'r'), dx: dx ?? (right ? 8 : -8), dy: dy ?? (up ? -11 : 12), ...(pen ? { pen } : {}) }));
    }
    return out;
  }
  /** 点から軸へ下ろした点線と、軸の上の値 */
  guide(id: string, p: P2, o: { x?: string; y?: string; pen?: Pen; px?: Pen; py?: Pen } = {}): El[] {
    const out: El[] = [];
    const line = { dash: true, w: 1.4, enter: 'fade' as const };
    if (o.x !== undefined) {
      if (p[1] !== 0) out.push(seg(`${id}-gx`, p, [p[0], 0], { ...line, pen: o.px ?? o.pen ?? 'g' }));
      if (o.x) out.push(txt(`${id}-gxt`, [p[0], 0], o.x, { dy: p[1] >= 0 ? 13 : -12, size: 13.5, bold: true, box: true, pen: o.px ?? o.pen ?? 'k' }));
    }
    if (o.y !== undefined) {
      if (p[0] !== 0) out.push(seg(`${id}-gy`, p, [0, p[1]], { ...line, pen: o.py ?? o.pen ?? 'g' }));
      if (o.y) out.push(txt(`${id}-gyt`, [0, p[1]], o.y, { dx: p[0] >= 0 ? -6 : 6, size: 13.5, bold: true, box: true, anchor: p[0] >= 0 ? 'r' : 'l', pen: o.py ?? o.pen ?? 'k' }));
    }
    return out;
  }
  /** 傾きの階段：p から右へ dx、上へ dy。文字は mx（省くと書かない） */
  stair(id: string, p: P2, dx: number, dy: number, o: { tx?: string; ty?: string; px?: Pen; py?: Pen } = {}): El[] {
    const q: P2 = [p[0] + dx, p[1]],
      r: P2 = [p[0] + dx, p[1] + dy];
    const px = o.px ?? 'b',
      py = o.py ?? 'c';
    const out: El[] = [seg(`${id}-x`, p, q, { pen: px, w: 2.6, ends: '>' })];
    if (dy) out.push(seg(`${id}-y`, q, r, { pen: py, w: 2.6, ends: '>' }));
    if (o.tx) out.push(txt(`${id}-xt`, [p[0] + dx / 2, p[1]], o.tx, { pen: px, dy: dy >= 0 ? 12 : -12, size: 13.5, bold: true, box: true }));
    if (o.ty && dy) out.push(txt(`${id}-yt`, [q[0], p[1] + dy / 2], o.ty, { pen: py, dx: dx >= 0 ? 7 : -7, anchor: dx >= 0 ? 'l' : 'r', size: 13.5, bold: true, box: true }));
    return out;
  }
  /** 塗った多角形（面積） */
  region(id: string, ps: readonly P2[], o: { pen?: Pen; fill?: number; line?: boolean } = {}): El {
    return poly(id, ps, { pen: 'b', fill: 0.18, line: false, enter: 'fade', ...o });
  }
  /** グラフにつける式の名札 */
  tag(id: string, p: P2, v: string, o: { pen?: Pen; dx?: number; dy?: number; anchor?: 'c' | 'l' | 'r'; size?: number } = {}): El {
    mx(v);
    return txt(id, p, v, { size: 14, box: true, pen: 'a', ...o });
  }
}

/** 点（と原点）がぜんぶ入る座標平面。least は、いちばんせまいときの幅。まわりに1目もりほど余白をとる */
export function planeFor(pts: readonly P2[], o: Partial<PlaneOpt> & { least?: number; origin?: boolean; cx?: number; cy?: number } = {}): Plane {
  const { least = 6, origin = true, cx = 12, cy = 11, ...rest } = o;
  const side = (vs: number[], want: number, s0?: number): { r: [number, number]; s: number } => {
    let lo = Math.min(...vs, ...(origin ? [0] : [])),
      hi = Math.max(...vs, ...(origin ? [0] : []));
    if (hi - lo < least) {
      const k = (least - (hi - lo)) / 2;
      lo -= k;
      hi += k;
    }
    const s = s0 ?? niceStep((hi - lo) * 1.12, want);
    const pad = s * 0.6;
    /* 軸のすぐ外まで：少しだけ反対がわも見せる（原点の左下が切れないように） */
    let a = Math.floor((lo - pad) / s) * s,
      b = Math.ceil((hi + pad) / s) * s;
    if (origin) {
      a = Math.min(a, -s);
      b = Math.max(b, s);
    }
    return { r: [r6(a), r6(b)], s };
  };
  const X = side(pts.map((p) => p[0]), cx, rest.sx),
    Y = side(pts.map((p) => p[1]), cy, rest.sy);
  return new Plane({ x: X.r, y: Y.r, sx: X.s, sy: Y.s, ...rest });
}
