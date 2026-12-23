/* 座標平面の図をつくる板（Board）。点の名前・長さ・直線の番号を、線や、ほかの文字に重ならない所へ、自動で置く。
 *
 * この単元の図には、点・底辺・高さ・平行線・式が、いっぺんに出てくる。1つずつ場所を決めて書くと、数が変わったときに
 * かならずどこかで重なる。そこで、文字は「置きたい場所の候補」（Req）だけを書き、図にするとき（scene）に、
 * その図の線・点・ほかの文字を見て、いちばん空いている候補をえらぶ。
 * 前の手でえらんだ場所は、できるだけそのまま使う（手が進むたびに、名前が飛びまわらないように）。 */
import type { Plane } from '../../figure/graph.ts';
import { AROUND, fitPlane, px } from '../../figure/planefit.ts';
import { ang, dotp, labelOf, labelRect, poly, seg, txt, type El, type P2, type Pen, type Scene, type Tr } from '../../figure/scene.ts';
import { qnum } from '../../math/num.ts';
import type { Rat } from '../../core/rational.ts';
import { pMxy, type Ln, type Pt } from './base.ts';

interface Cand {
  p: P2;
  dx: number;
  dy: number;
  anchor: 'c' | 'l' | 'r';
}
/** 置く場所を、図にするときに決める文字 */
export interface Req {
  k: 'req';
  id: string;
  v: string;
  c: Cand[];
  pen?: Pen;
  size: number;
  bold?: boolean;
  o?: number;
}
export type Part = El | Req | null | false | undefined;
export type AnyP = Pt | P2;
export const n2 = (p: AnyP): P2 => (typeof p[0] === 'number' ? (p as P2) : [qnum(p[0] as Rat), qnum((p as Pt)[1])]);

const FAR: Cand['anchor'][] = ['l', 'r'];
const pointCands = (p: P2): Cand[] => [
  ...AROUND.map((s) => ({ p, ...s })),
  /* こみあっているときは、少しはなれた所も使う */
  ...FAR.flatMap((anchor) => [-26, 26, -12, 12].map((dy) => ({ p, dx: anchor === 'l' ? 12 : -12, dy, anchor }))),
  ...[-30, 30].map((dy) => ({ p, dx: 0, dy, anchor: 'c' as const })),
];

export interface DotO {
  /** 名札（省くと、名前と座標）。'' なら書かない */
  v?: string;
  pen?: Pen;
  hot?: boolean;
  hollow?: boolean;
  o?: number;
  r?: number;
}
export interface LineO {
  pen?: Pen;
  w?: number;
  dash?: boolean;
  hot?: boolean;
  o?: number;
  /** 直線のそばに書く名前（① など） */
  name?: string;
  enter?: El['enter'];
}

export class Board {
  readonly g: Plane;
  private readonly T: Tr;
  private readonly last = new Map<string, number>();
  /** あとの手で出てくる線。はじめから、ここに名前を置かないようにする */
  private readonly later: El[];

  constructor(see: readonly AnyP[], o: { h?: number; least?: number; leastY?: number; later?: (b: Board) => Part[] } = {}) {
    this.g = fitPlane(see.map(n2), { h: o.h ?? 240, least: o.least ?? 9, leastY: o.leastY ?? 7 });
    this.T = px(this.g);
    this.later = (o.later?.(this) ?? []).filter((e): e is El => !!e && e.k !== 'req');
  }

  /* ---- 部品 ---- */

  dot(name: string, p: AnyP, o: DotO = {}): Part[] {
    const q = n2(p),
      v = o.v ?? (typeof p[0] === 'number' ? name : `${name}${pMxy(p as Pt)}`),
      st = { ...(o.pen ? { pen: o.pen } : {}), ...(o.o === undefined ? {} : { o: o.o }) };
    return [dotp(`p${name}`, q, { r: o.r ?? 4.5, ...st, ...(o.hot ? { hot: true } : {}), ...(o.hollow ? { hollow: true } : {}) }), v ? { k: 'req', id: `p${name}-t`, v, c: pointCands(q), size: 14, ...st } : null];
  }
  /** 直線（図のはしからはしまで） */
  line(id: string, l: Ln, o: LineO = {}): Part[] {
    const { name, ...st } = o,
      { g } = this;
    const h = l.h ? qnum(l.h) : 0;
    const els = l.h ? (h < g.x0 || h > g.x1 ? [] : g.vert(id, h, st)) : g.line(id, qnum(l.a), qnum(l.b), st);
    const s = els[0];
    if (!s || s.k !== 'seg' || !name) return els;
    /* 名前の候補：両はしの近くから、直線の右左に */
    const dx = this.T.x(s.b) - this.T.x(s.a),
      dy = this.T.y(s.b) - this.T.y(s.a),
      L = Math.hypot(dx, dy) || 1;
    const c = [0.93, 0.07, 0.85, 0.15, 0.76, 0.24].flatMap((t) =>
      [1, -1].map((k): Cand => ({ p: [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t], dx: (k * -dy * 13) / L, dy: (k * dx * 13) / L, anchor: 'c' })),
    );
    return [s, { k: 'req', id: `${id}-n`, v: name, c, size: 15, bold: true, pen: st.pen ?? 'a', ...(st.o === undefined ? {} : { o: st.o }) }];
  }
  seg(id: string, a: AnyP, b: AnyP, o: Omit<LineO, 'name'> & { tick?: number; par?: number; ends?: '>' | '<' | '<>' } = {}): El {
    return seg(id, n2(a), n2(b), { w: 2.2, ...o });
  }
  /** 線分のそばの文字 */
  on(id: string, a: AnyP, b: AnyP, v: string, pen?: Pen, o?: number): Req {
    const [p, q] = [n2(a), n2(b)];
    const dx = this.T.x(q) - this.T.x(p),
      dy = this.T.y(q) - this.T.y(p),
      L = Math.hypot(dx, dy) || 1,
      flat = Math.abs(dy) < Math.abs(dx) * 0.4,
      up = Math.abs(dx) < Math.abs(dy) * 0.4;
    const c = [0.5, 0.36, 0.64, 0.22, 0.78].flatMap((t) =>
      [1, -1].map((k): Cand => {
        const at: P2 = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
        if (flat) return { p: at, dx: 0, dy: 14 * k, anchor: 'c' };
        if (up) return { p: at, dx: 7 * k, dy: 0, anchor: k > 0 ? 'l' : 'r' };
        return { p: at, dx: (k * -dy * 15) / L, dy: (k * dx * 15) / L, anchor: 'c' };
      }),
    );
    return { k: 'req', id, v, c, pen, size: 15, bold: true, ...(o === undefined ? {} : { o }) };
  }
  /** 太い線分と、その長さ */
  bar(id: string, a: AnyP, b: AnyP, v: string | null, o: { pen: Pen; hot?: boolean; dash?: boolean; o?: number; w?: number; tick?: number }): Part[] {
    const { pen, dash, hot, w, tick } = o;
    return [
      this.seg(id, a, b, { pen, w: w ?? (dash ? 2.2 : 4), ...(dash ? { dash } : {}), ...(hot ? { hot } : {}), ...(o.o === undefined ? {} : { o: o.o }), ...(tick ? { tick } : {}) }),
      v ? this.on(`${id}-t`, a, b, v, pen, o.o) : null,
    ];
  }
  /** 直角の印。よこの線と、たての線の角に（o から a、o から b の向き） */
  right(id: string, a: AnyP, o: AnyP, b: AnyP): El {
    return ang(id, n2(a), n2(o), n2(b), { right: true, r: 9, pen: 'g' });
  }
  fill(id: string, ps: readonly AnyP[], o: { pen?: Pen; fill?: number; line?: boolean; w?: number; o?: number; hot?: boolean; dash?: boolean } = {}): El {
    return poly(id, ps.map(n2), { pen: 'a', fill: 0.14, line: false, enter: 'fade', ...o });
  }
  /** 図の中の、面積などの文字 */
  note(id: string, p: AnyP, v: string, pen?: Pen, size: number = 14.5): Req {
    const q = n2(p);
    const c = [0, -13, 13, -26, 26].flatMap((dy) => [0, -14, 14].map((dx): Cand => ({ p: q, dx, dy, anchor: 'c' })));
    return { k: 'req', id, v, c, pen, size, bold: true };
  }

  /* ---- 図にする ---- */

  private samples(e: El, w: number): [number, number, number][] {
    const { T } = this,
      out: [number, number, number][] = [];
    const run = (a: P2, b: P2): void => {
      const [x0, y0, x1, y1] = [T.x(a), T.y(a), T.x(b), T.y(b)],
        n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 4));
      for (let i = 0; i <= n; i++) out.push([x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, w]);
    };
    if (e.k === 'seg') run(e.a, e.b);
    /* 直角の印は小さいので、文字が乗ると見えなくなる */
    else if (e.k === 'ang' && e.right) {
      const m = ((e.a0 + e.a1) / 2) * (Math.PI / 180);
      for (const d of [5, 9, 13]) out.push([T.x(e.c) + d * Math.cos(m), T.y(e.c) - d * Math.sin(m), w * 6]);
    }
    else if (e.k === 'poly' && e.line !== false) e.p.forEach((p, i) => (i || !e.open) && run(e.p[(i + e.p.length - 1) % e.p.length], p));
    else if (e.k === 'dot') for (const [dx, dy] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) out.push([T.x(e.p) + dx, T.y(e.p) + dy, w * 9]);
    return out;
  }
  scene(parts: readonly Part[], alt: string): Scene {
    const { T } = this;
    const els = parts.filter((e): e is El => !!e && e.k !== 'req'),
      reqs = parts.filter((e): e is Req => !!e && e.k === 'req');
    const obs = [
      ...els.filter((e) => (e.o ?? 1) > 0.05).flatMap((e) => this.samples(e, 4)),
      ...this.later.flatMap((e) => this.samples(e, 1.2)),
      ...this.g.base().flatMap((e) => (e.k === 'seg' ? this.samples(e, 2.4) : [])),
    ];
    const rectOf = (e: El): ReturnType<typeof labelRect> | null => {
      const l = labelOf(e, T);
      return l && labelRect(l);
    };
    const fixed = [...els, ...this.g.base().filter((e) => e.id === 'axxn' || e.id === 'axyn')].map(rectOf).filter((q) => !!q);
    /* 先に置いた文字のせいで、あとの文字の場所が無くなることがある。重なったら、その文字を先に置いて、やりなおす */
    let order = reqs,
      done: { put: El[]; cost: number; pick: [string, number][] } | null = null;
    for (let turn = 0; turn < 5; turn++) {
      const r = this.place(order, obs, fixed);
      if (!done || r.cost < done.cost) done = r;
      if (!r.bad.length) break;
      order = [...r.bad, ...order.filter((q) => !r.bad.includes(q))];
    }
    for (const [k, v] of done!.pick) this.last.set(k, v);
    return this.clear(this.g.scene([...els, ...done!.put], alt), els, done!.put);
  }
  /** 線・点・名前が乗って読めなくなる目もりの数は、書かない（半分だけ見える数は、まちがって読まれる） */
  private clear(s: Scene, els: readonly El[], names: readonly El[]): Scene {
    const { T } = this,
      hits = els.filter((e) => (e.o ?? 1) > 0.45).flatMap((e) => this.samples(e, 1)),
      boxes = [...els, ...names].map((e) => labelOf(e, T)).filter((l) => !!l).map((l) => labelRect(l!));
    const bad = (e: El): boolean => {
      const l = /^ax[xy]-?\d/.test(e.id) ? labelOf(e, T) : null;
      if (!l) return false;
      const q = labelRect(l);
      return hits.some(([u, v]) => u > q.x0 && u < q.x1 && v > q.y0 + 2 && v < q.y1 - 2) || boxes.some((m) => Math.min(q.x1, m.x1) - Math.max(q.x0, m.x0) > 1 && Math.min(q.y1, m.y1) - Math.max(q.y0, m.y0) > 3);
    };
    return { ...s, els: s.els.filter((e) => !bad(e)) };
  }
  /** 文字を順に、いちばん空いている候補へ置く。cost は、文字どうしの重なりと、はみ出しの大きさ */
  private place(reqs: readonly Req[], obs: readonly [number, number, number][], fixed: readonly ReturnType<typeof labelRect>[]): { put: El[]; cost: number; bad: Req[]; pick: [string, number][] } {
    const { T } = this,
      boxes = [...fixed],
      put: El[] = [],
      bad: Req[] = [],
      pick: [string, number][] = [];
    let cost = 0;
    for (const r of reqs) {
      const key = `${r.id}|${r.v}`,
        old = this.last.get(key) ?? this.last.get(r.id);
      let best = Infinity,
        k = 0,
        to: El | null = null,
        hit = 0,
        rect: ReturnType<typeof labelRect> | null = null,
        size: ReturnType<typeof labelOf> = null;
      r.c.forEach((c, i) => {
        let s = i * 1.3 - (i === old ? 12 : 0),
          x = 0;
        if (s >= best) return;
        const t = txt(r.id, c.p, r.v, { dx: c.dx, dy: c.dy, anchor: c.anchor, size: r.size, box: true, ...(r.bold ? { bold: true } : {}), ...(r.pen ? { pen: r.pen } : {}), ...(r.o === undefined ? {} : { o: r.o }) });
        /* 文字の大きさを測るのは重いので、1つの文字につき1回だけ。候補ごとには、場所だけを変える */
        size ??= labelOf(t, T)!;
        const q = labelRect({ ...size, x: T.x(c.p) + c.dx, y: T.y(c.p) + c.dy, anchor: c.anchor });
        for (const d of [3 - q.x0, 1 - q.y0, q.x1 - (T.W - 3), q.y1 - (T.H - 1)]) if (d > 0) x += 60 + d * 30;
        for (const m of boxes) {
          const ox = Math.min(q.x1, m.x1) - Math.max(q.x0, m.x0),
            oy = Math.min(q.y1, m.y1) - Math.max(q.y0, m.y0);
          if (ox > 0 && oy > 0) x += 90 + ox * oy;
          /* となりの文字とくっつくと、1つの言葉に見えてしまう */
          else if (ox > -6 && oy > 0) s += 26;
        }
        s += x;
        for (const [u, v, w] of obs) if (u > q.x0 - 1 && u < q.x1 + 1 && v > q.y0 && v < q.y1) s += w;
        if (s < best) [best, k, to, rect, hit] = [s, i, t, q, x];
      });
      pick.push([key, k], [r.id, k]);
      if (hit) bad.push(r);
      cost += hit;
      if (to) put.push(to);
      if (rect) boxes.push(rect);
    }
    return { put, cost, bad, pick };
  }
}

/** 1つの問題の図。手が進むごとに、部品のまとまり（層）を足したり消したりして、いまの図をつくる。
 *  fig の 2つめから渡すものは、その手だけで見せるもの（目立たせる・仮に置く）。同じ id の部品は、そちらに置きかわる */
export class Cx {
  readonly bd: Board;
  private readonly lay = new Map<string, Part[]>();
  constructor(bd: Board) {
    this.bd = bd;
  }
  put(k: string, ps: Part[] | Part): this {
    this.lay.set(k, Array.isArray(ps) ? ps : [ps]);
    return this;
  }
  del(...ks: string[]): this {
    ks.forEach((k) => this.lay.delete(k));
    return this;
  }
  /** いま図にある点の色（名前を目立たせるときも、同じ色のままにする） */
  penOf(name: string): Pen | undefined {
    for (const e of this.parts()) if (e && e.id === `p${name}`) return e.pen;
    return undefined;
  }
  has(k: string): boolean {
    return this.lay.has(k);
  }
  parts(...extra: Part[][]): Part[] {
    const m = new Map<string, NonNullable<Exclude<Part, false>>>();
    for (const e of [...[...this.lay.values()].flat(), ...extra.flat()]) if (e) m.set(e.id, e);
    return [...m.values()];
  }
  fig(alt: string, ...extra: Part[][]): Scene {
    return this.bd.scene(this.parts(...extra), alt);
  }
}
