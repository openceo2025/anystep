/* 投影図（立面図・平面図）の図と、2つの立体をならべてくらべる図。
 *
 * 投影図は「正面から見ると立面図、真上から見ると平面図」を、立体をほんとうに回して見せる。
 * 正面を向いた立体は立面図とぴったり同じ形、真上を向いた立体は平面図とぴったり同じ形になる。 */
import { qnum, type Rat } from './base.ts';
import {
  CAM3,
  CAMR,
  FRONT,
  RAD,
  TOP,
  circ,
  clamp,
  cross,
  dim,
  dotp,
  ease,
  ensure,
  fit,
  flat,
  frameIn,
  frameOf,
  mixCam,
  mixFrame,
  movie,
  poly,
  prism,
  put,
  pyrEls,
  rimText,
  round,
  seg,
  solidEls,
  txt,
  type Cam,
  type El,
  type Frame,
  type P2,
  type Scene,
} from './figs.ts';
import type { Shot } from './fprism.ts';

export interface ProjLab {
  /** 立面図・平面図の横の長さ */
  w: string;
  h: string;
  /** 平面図のたての長さ */
  d?: string;
}
export class ProjFig {
  readonly f: 'rect' | 'tri';
  readonly t: 'circ' | 'quad' | 'tri';
  readonly w: number;
  readonly h: number;
  readonly d: number;
  readonly lab: ProjLab;
  constructor(f: 'rect' | 'tri', t: 'circ' | 'quad' | 'tri', q: { w: number; h: number; d: number }, lab: ProjLab) {
    this.f = f;
    this.t = t;
    this.w = 4;
    this.h = 4 * clamp(q.h / q.w, 0.6, 1.5);
    this.d = t === 'circ' ? 4 : 4 * clamp(q.d / q.w, 0.55, 1.15);
    this.lab = lab;
  }
  /** 平面図の形（中心が原点） */
  private get base(): P2[] {
    const { w, d, t } = this;
    if (t === 'tri') return [[-w / 2, -d / 3], [w / 2, -d / 3], [0, (d * 2) / 3]];
    return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
  }
  /** 立面図（上）と平面図（下）。基線のすぐ上に立面図、すぐ下に平面図を置く */
  private els(o: { dim?: boolean } = {}): El[] {
    const { w, h, d, f, t, lab } = this,
      g = 0.55;
    const y0 = -g - (t === 'tri' ? (d * 2) / 3 : d / 2);
    const at = (p: P2): P2 => [p[0], y0 + p[1]];
    const b = this.base.map(at);
    const X = w / 2 + 0.4;
    const top: El[] =
      t === 'circ'
        ? [circ('pc', [0, y0], w / 2, { pen: 'b', fill: 0.18, w: 2.2 }), ...(f === 'tri' ? [dotp('pd', [0, y0], { r: 3, pen: 'b' })] : [])]
        : [poly('pc', b, { pen: 'b', fill: 0.18, w: 2.2 }), ...(f === 'tri' ? b.map((p, i) => seg(`pe${i}`, p, [0, y0], { pen: 'b', w: 1.7 })) : [])];
    return flat([
      poly('ps', f === 'rect' ? [[-w / 2, g], [w / 2, g], [w / 2, g + h], [-w / 2, g + h]] : [[-w / 2, g], [w / 2, g], [0, g + h]], { pen: 'a', fill: 0.18, w: 2.2 }),
      top,
      seg('px', [-w / 2 - 1.2, 0], [w / 2 + 1.2, 0], { w: 1.4, pen: 'g' }),
      o.dim === false
        ? null
        : [
            dim('ph', [-w / 2, g], [-w / 2, g + h], lab.h, { pen: 'c', off: 17 }),
            t === 'circ' ? dim('pw', [-w / 2, y0 - w / 2], [w / 2, y0 - w / 2], lab.w, { pen: 'b', off: -15 }) : dim('pw', b[0], b[1], lab.w, { pen: 'b', off: -15 }),
            ...(t !== 'circ' && lab.d ? [dim('pp', [-w / 2, b[0][1]], [-w / 2, b[2][1]], lab.d, { pen: 'b', off: 17 })] : []),
          ],
      txt('pn', [X, g + h * 0.5], '立面図', { pen: 'a', size: 14, anchor: 'l', dx: 4 }),
      txt('pm', [X, y0], '平面図', { pen: 'b', size: 14, anchor: 'l', dx: 4 }),
    ]);
  }
  start(): Scene {
    return fit([this.els()], '投影図。上が立面図（正面から見た形）、下が平面図（真上から見た形）', { maxH: 230 });
  }
  /** 立体を、向き cam から見た部品 */
  private solid(cam: Cam, id: string = 'z'): El[] {
    const { w, h, f, t } = this;
    if (t === 'circ') return round(id, w / 2, f === 'rect' ? w / 2 : 0, h, { cam, side: { pen: 'a', fill: 0.16 }, ...(f === 'rect' ? { top: { pen: 'b', fill: 0.22 } } : {}) });
    return f === 'rect' ? solidEls(id, prism(this.base, h), { cam, fill: 0.14, faces: { 1: { pen: 'b', fill: 0.22 } } }) : pyrEls(id, this.base, [0, 0, h], { cam, fill: 0.14 });
  }
  private get cam(): Cam {
    return this.t === 'circ' ? CAMR : CAM3;
  }
  /** なぜ？用：正面 → ななめ → 真上 */
  looks(): Scene[] {
    const cams: [Cam, string][] = [
      [FRONT, '正面から見る'],
      [mixCam(FRONT, this.cam, 0.6), ''],
      [this.cam, ''],
      [mixCam(this.cam, TOP, 0.5), ''],
      [TOP, '真上から見る'],
    ];
    const f = frameOf(cams.map(([c]) => [...this.solid(c), txt('zt', [0, -this.w / 2], '正面から見る', { dy: 14 })]), { maxH: 196 });
    return cams.map(([c, s]) => put(f, [this.solid(c), s ? txt('zt', [0, -this.w / 2], s, { dy: 14, size: 15, pen: c === FRONT ? 'a' : 'b', bold: true }) : null], '立体を、正面から見た図と真上から見た図'));
  }
  /** 投影図 → 正面から見た立体 → 回して真上 → 見取図 */
  form(from: Scene, to: Scene): Shot {
    const f0 = frameIn(from);
    const fs = frameOf([this.solid(FRONT), this.solid(this.cam), this.solid(TOP)], { maxH: 210 });
    const alt = '投影図から、もとの立体を思いうかべる図';
    const at = (c: Cam, k: number): Scene => {
      const els = this.solid(c);
      return put(ensure(mixFrame(f0, fs, k), els), els, alt);
    };
    return {
      fig: to,
      tween: movie([
        [0.16, cross(from, at(FRONT, 1))],
        [0.12, () => at(FRONT, 1)],
        [0.26, (u) => at(mixCam(FRONT, TOP, ease(u)), 1)],
        [0.1, () => at(TOP, 1)],
        [0.2, (u) => at(mixCam(TOP, this.cam, ease(u)), 1)],
        [0.16, cross(at(this.cam, 1), to)],
      ]),
      ms: 4200,
    };
  }
}

/* ---- 2つの立体をくらべる ---- */

export interface PairSide {
  s: 'cyl' | 'cone';
  r: Rat;
  h: Rat;
  rl: string;
  hl: string;
}
export class PairFig {
  readonly a: PairSide;
  readonly b: PairSide;
  private readonly sc: number;
  constructor(a: PairSide, b: PairSide) {
    this.a = a;
    this.b = b;
    this.sc = 2 / Math.max(qnum(a.r), qnum(b.r), Math.max(qnum(a.h), qnum(b.h)) / 2.2);
  }
  /** 図での半径と高さ（小さすぎるときは、見やすい大きさにとどめる） */
  private size(p: PairSide): { r: number; h: number } {
    return { r: Math.max(qnum(p.r) * this.sc, 0.8), h: Math.max(qnum(p.h) * this.sc, 1.1) };
  }
  private one(p: PairSide, id: 'A' | 'B', x: number, o: { v?: string; on?: boolean; name: string }): El[] {
    const { r, h } = this.size(p),
      cp = Math.cos(CAMR.pitch * RAD),
      pen = id === 'A' ? 'a' : 'd';
    const cone = p.s === 'cone';
    const top = h * cp;
    return flat([
      round(id, r, cone ? 0 : r, h, { at: [x, 0, 0], side: { pen, fill: o.on === false ? 0.06 : 0.24 }, ...(cone ? {} : { top: { pen, fill: 0.14 } }) }),
      seg(`${id}r`, [x, 0], [x + r, 0], { pen: 'b', w: 2.2 }),
      dotp(`${id}o`, [x, 0], { r: 2.8, pen: 'b' }),
      rimText(`${id}rt`, [x, 0], r, p.rl),
      id === 'A' ? dim(`${id}h`, [x - r, 0], [x - r, top], p.hl, { pen: 'c', off: 15, size: 14 }) : dim(`${id}h`, [x + r, top], [x + r, 0], p.hl, { pen: 'c', off: 15, size: 14 }),
      cone && !o.v ? seg(`${id}hl`, [x, 0], [x, top], { pen: 'c', dash: true, w: 1.5 }) : null,
      txt(`${id}n`, [x, -r * Math.sin(CAMR.pitch * RAD)], o.name, { dy: 27, size: 15, bold: true, pen }),
      o.v ? txt(`${id}v`, [x, top * (cone ? 0.24 : 0.5)], o.v, { pen, bold: true, size: 15, box: true }) : null,
    ]);
  }
  scene(o: { va?: string; vb?: string; hi?: 'A' | 'B' } = {}): Scene {
    const A = this.size(this.a),
      B = this.size(this.b);
    const xa = -A.r - 0.7,
      xb = B.r + 0.7;
    const all = [...this.one(this.a, 'A', xa, { name: 'ア' }), ...this.one(this.b, 'B', xb, { name: 'イ' })];
    const f: Frame = frameOf([all], { maxH: 224 });
    return put(f, [this.one(this.a, 'A', xa, { v: o.va, on: o.hi !== 'B', name: 'ア' }), this.one(this.b, 'B', xb, { v: o.vb, on: o.hi !== 'A', name: 'イ' })], 'くらべる2つの立体。左がア、右がイ');
  }
}
