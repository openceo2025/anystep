/* この単元の図。数直線（NLine）、温度計と標高（Vert）。画面には依存しない。
 * 棒・表・時刻・集まりなど、紙の上に置く図は figs2.ts。 */
import { at, boxAt, paper, PW } from '../../figure/chart.ts';
import { axis, drop, jump, lineFrame, niceStep } from '../../figure/numline.ts';
import { circ, declutter, dotp, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { mWidth, mx, type Pen } from '../../math/m.ts';
import { dMx, penOf, r6 } from './base.ts';

/** 数直線の、線が引ける幅（px） */
const K = 307;
/** 文字の幅（px） */
export const wpx = (s: string, size: number): number => mWidth(mx(s)) * size;

export interface Flag {
  id: string;
  v: number;
  s: string;
}
export interface FlagOpt {
  pen?: Pen;
  hot?: boolean;
  /** 中を白くぬく（ふくまない点） */
  hollow?: boolean;
  /** 名前（数）を書くか。書かなければ点だけ */
  name?: boolean;
  o?: number;
  r?: number;
}
/** 数直線1本。はじめに「図に入る数」をぜんぶ渡しておくと、どの手でも、目もりと大きさが変わらない */
export class NLine {
  readonly min: number;
  readonly max: number;
  readonly rows: number;
  private rowPx: number;
  private below: number;
  private major: number;
  private minor: number | undefined;
  private label: ((v: number) => string | null) | undefined;
  private place = new Map<string, { f: Flag; row: number; dx: number }>();

  constructor(vs: readonly number[], o: { flags?: readonly Flag[]; rows?: number; below?: number; least?: number; pad?: number; major?: number; minor?: number; tall?: boolean; label?: (v: number) => string | null } = {}) {
    let lo = Math.min(0, ...vs),
      hi = Math.max(0, ...vs);
    /* 0.1 のような小さい数だけのときは、図の幅いっぱいに見えるように、せまい範囲にする */
    const least = o.least ?? (hi - lo > 0 && hi - lo <= 1.4 && !vs.every((v) => v >= 0) ? (o.tall ? 3 : (hi - lo) * 4) : 8);
    if (hi - lo < least) {
      /* 0 だけ・小さい数だけのときも、まわりの目もりが見えるように広げる。数のない側にも少し見せる */
      const add = least - (hi - lo);
      if (lo === 0 && hi > 0) [lo, hi] = [-add * 0.4, hi + add * 0.6];
      else if (hi === 0 && lo < 0) [lo, hi] = [lo - add * 0.6, add * 0.4];
      else [lo, hi] = [lo - add / 2, hi + add / 2];
    }
    const pad = ((hi - lo) * (o.pad ?? 16)) / (K - 2 * (o.pad ?? 16));
    this.min = r6(lo - pad);
    this.max = r6(hi + pad);
    const R = this.max - this.min;
    this.major = o.major ?? (R < 2 ? niceStep(R, 6) : R <= 14 ? 1 : R <= 27 ? 2 : niceStep(R, 9));
    this.minor = o.minor ?? (this.major >= 1 && this.major <= 2 ? 1 : undefined);
    this.label = o.label;
    const tall = o.tall ?? !!o.flags?.some((f) => f.s.includes('['));
    this.rowPx = tall ? 40 : 26;
    /* 名前の文字が重ならないように、近い点は上の段に置く */
    const right: number[] = [];
    let top = 0;
    for (const f of [...(o.flags ?? [])].sort((a, b) => a.v - b.v)) {
      const w = wpx(f.s, 15) / 2 + 4,
        x = this.px(f.v);
      let r = 0;
      while (right[r] !== undefined && right[r] > x - w) r++;
      right[r] = x + w;
      this.place.set(f.id, { f, row: r, dx: 0 });
      top = Math.max(top, r + 1);
    }
    /* 上の段の名前から点へおろす線が、下の段の名前を横切らないように、下の名前を横へよける */
    const ps = [...this.place.values()];
    for (const p of ps)
      for (const q of ps) {
        const d = this.px(q.f.v) - this.px(p.f.v),
          w = wpx(p.f.s, 15) / 2 + 4;
        if (q.row > p.row && Math.abs(d) < w) p.dx = d >= 0 ? Math.min(p.dx, d - w) : Math.max(p.dx, d + w);
      }
    this.rows = Math.max(o.rows ?? 0, top, 1);
    this.below = o.below ?? 30;
  }
  /** 画面での位置（px） */
  px(v: number): number {
    return ((v - this.min) / (this.max - this.min)) * K;
  }
  /** 1 が何 px か */
  get unit(): number {
    return K / (this.max - this.min);
  }
  /** 数の点と、その名前 */
  flag(id: string, o: FlagOpt = {}): El[] {
    const { f, row, dx } = this.place.get(id)!;
    const pen = o.pen ?? penOf(f.v),
      y = row + 0.78,
      op = o.o !== undefined ? { o: o.o } : {};
    const out: El[] = [dotp(id, [f.v, 0], { pen, r: o.r ?? 6, ...(o.hot ? { hot: true } : {}), ...(o.hollow ? { hollow: true } : {}), ...op })];
    if (o.name === false) return out;
    if (row) out.unshift(seg(`${id}-l`, [f.v, 0.15], [f.v, y - 0.42], { w: 1.1, pen: 'g', o: Math.min(0.7, o.o ?? 1), enter: 'fade' }));
    out.push(txt(`${id}-n`, [f.v, y], f.s, { pen, size: 15, bold: true, ...(dx ? { dx } : {}), ...op }));
    return out;
  }
  /** 矢印（a から b へ）。row は段（0 から） */
  arrow(id: string, a: number, b: number, row: number, label: string, pen: Pen): El[] {
    /* 矢印が短くて、ことばが図の外に出そうなときは、内がわへずらす */
    const w = wpx(label, 13.5) / 2 + 3,
      x = (this.px(a) + this.px(b)) / 2,
      dx = Math.max(0, w - x) - Math.max(0, x + w - K);
    /* kg の g のように、下にのびる字は、矢印の線にかからないように少し上げる */
    const up = /g/.test(label) ? -3 : 0;
    return jump(id, a, b, row + 0.9, label, pen).map((e) => (e.k === 'txt' && (dx || up) ? { ...e, ...(dx ? { dx } : {}), ...(up ? { dy: (e.dy ?? 0) + up } : {}) } : e));
  }
  /** 段と段をつなぐ点線 */
  drop(id: string, v: number, row: number, from: number = -0.9): El {
    return drop(id, v, from + 0.9, row + 0.9);
  }
  /** 数直線の下に書く、大きな数 */
  under(id: string, v: number, s: string, pen: Pen = 'c'): El {
    return txt(id, [v, 0], s, { pen, dy: s.includes('[') ? 42 : 35, size: 16, bold: true });
  }
  /** a から b までを、太い線でぬる */
  band(id: string, a: number, b: number, pen: Pen, o: number = 0.35): El {
    return seg(id, [Math.max(this.min, a), 0], [Math.min(this.max, b), 0], { pen, w: 9, o });
  }
  /** 右はし・左はしに書くことば（反対の性質の量など） */
  ends(neg: string, pos: string, o: { neg?: boolean; pos?: boolean; dy?: number } = {}): El[] {
    return [
      txt('end-n', [this.min, 0], neg, { pen: o.neg ? 'e' : 'g', dy: o.dy ?? 36, size: 14, anchor: 'l', bold: !!o.neg, enter: 'none' }),
      txt('end-p', [this.max, 0], pos, { pen: o.pos ? 'a' : 'g', dy: o.dy ?? 36, size: 14, anchor: 'r', bold: !!o.pos, enter: 'none' }),
    ];
  }
  /** 整数と整数の間を d 等分する目もり */
  sub(from: number, d: number): El[] {
    return Array.from({ length: d - 1 }, (_, i) => seg(`sub${i}`, [from + (i + 1) / d, 0.17], [from + (i + 1) / d, -0.17], { pen: 'c', w: 1.8 }));
  }
  scene(els: readonly (El | null | undefined | false)[], alt: string): Scene {
    const ax = axis({ min: this.min, max: this.max, major: this.major, ...(this.minor ? { minor: this.minor } : {}), ...(this.label ? { label: this.label } : {}) });
    const list = els.filter((e): e is El => !!e);
    /* 太い帯は、数直線の線や目もりのうしろに置く */
    const back = list.filter((e) => e.k === 'seg' && e.w === 9),
      front = list.filter((e) => !back.includes(e));
    return declutter({ ...lineFrame(this.min, this.max, this.rows, this.below, this.rowPx), els: [...back, ...ax, ...front], alt }, (id) => id.startsWith('tn'));
  }
}

/* ---- 温度計・標高（たての数直線） ---- */

export interface VItem {
  id: string;
  name: string;
  v: number;
  /** 値の文字（単位つき）。null なら書かない */
  s: string | null;
  hot?: boolean;
}
/** たての数直線。temp は温度計、alt は海面からの高さ */
export class Vert {
  private lo: number;
  private hi: number;
  private step: number;
  private kind: 'temp' | 'alt';
  private n: number;
  constructor(kind: 'temp' | 'alt', vs: readonly number[], n: number) {
    this.kind = kind;
    this.n = n;
    const lo = Math.min(0, ...vs),
      hi = Math.max(0, ...vs),
      r = Math.max(hi - lo, kind === 'temp' ? 10 : 5);
    this.lo = lo - r * 0.1;
    this.hi = hi + r * 0.1;
    if (hi === 0) this.hi = r * 0.25;
    if (lo === 0) this.lo = -r * 0.25;
    this.step = niceStep(this.hi - this.lo, 6);
  }
  y(v: number): number {
    return 10 + ((this.hi - v) / (this.hi - this.lo)) * 158;
  }
  x(i: number): number {
    return 52 + ((i + 0.5) * (PW - 52)) / this.n;
  }
  /** a から b への、たての矢印。x は px */
  gap(id: string, x: number, a: number, b: number, s: string, pen: Pen, both: boolean = false): El[] {
    /* 短い矢印の右には、となりの値の文字が来るので、ことばは左に書く */
    const short = both && Math.abs(this.y(a) - this.y(b)) < 42;
    return [seg(id, at(x, this.y(a)), at(x, this.y(b)), { pen, w: 3, ends: both ? '<>' : '>' }), txt(`${id}-t`, at(short ? x - 9 : x + 9, (this.y(a) + this.y(b)) / 2), s, { pen, size: 15, bold: true, anchor: short ? 'r' : 'l' })];
  }
  scene(items: readonly VItem[], alt: string, extra: readonly El[] = []): Scene {
    const els: El[] = [];
    if (this.kind === 'alt') els.push(boxAt('sea', 44, this.y(0), PW - 44, 172 - this.y(0), { pen: 'a', fill: 0.13, line: false, enter: 'none' }));
    els.push(seg('vax', at(44, 6), at(44, 172), { w: 1.6, pen: 'g', enter: 'none' }));
    for (let i = Math.ceil(this.lo / this.step); i * this.step <= this.hi; i++) {
      const v = r6(i * this.step);
      els.push(seg(`vt${i}`, at(40, this.y(v)), at(48, this.y(v)), { w: 1.4, pen: v ? 'g' : 'k', enter: 'none' }), txt(`vn${i}`, at(36, this.y(v)), dMx(v), { size: 12, anchor: 'r', pen: v ? 'g' : 'k', bold: !v, enter: 'none' }));
    }
    els.push(seg('v0', at(48, this.y(0)), at(PW, this.y(0)), { w: 1.4, dash: true, pen: 'k', o: 0.65, enter: 'none' }));
    items.forEach((t, i) => {
      const x = this.x(i),
        y = this.y(t.v),
        pen = penOf(t.v);
      if (this.kind === 'temp') {
        els.push(boxAt(`${t.id}-g`, x - 6, 4, 12, 170, { pen: 'g', fill: 0.1, w: 1.3, enter: 'none' }), circ(`${t.id}-b`, at(x, 178), 9, { pen: 'b', fill: 0.85, w: 1, enter: 'none' }), boxAt(`${t.id}-m`, x - 3.5, y, 7, 176 - y, { pen: 'b', fill: 0.85, line: false }));
        if (t.hot) els.push(dotp(`${t.id}-d`, at(x, y), { pen, r: 5, hot: true }));
      } else els.push(seg(`${t.id}-m`, at(x, this.y(0)), at(x, y), { pen, w: 4, o: 0.6 }), dotp(`${t.id}-d`, at(x, y), { pen, r: 6, ...(t.hot ? { hot: true } : {}) }));
      if (t.s) els.push(txt(`${t.id}-v`, at(x - 12, y), t.s, { pen, size: 15, bold: true, anchor: 'r', box: true }));
      els.push(txt(`${t.id}-n`, at(x, 198), t.name, { size: 13.5, enter: 'none' }));
    });
    return paper([...els, ...extra], 206, alt);
  }
}
