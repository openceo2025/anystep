/* この単元の図。紙の大きさ（幅 343px）の座標でかく（左下が (0, 0)、1 が 1px）。
 *
 *   Twin  2つの図形を、左右にならべた図。はじめは、右の図形が回ったり裏返ったりしている（first）。
 *         向きをそろえる（even）→ 重ねる（one）→ 辺の数が、比の式へ飛ぶ（fly）。
 *   Nest  重なった図（図の中の相似）。長さの数を、線や名前に重ならない所へ自動で置く。
 *
 * 色の役わり：1つめの図形＝青、2つめ＝だいだい。くらべる辺は、組ごとに 緑・紫、求める長さは赤。
 * 部品の id は、証明の部品（ProofFig）と同じにしてある。だから、証明の図から長さの図へも、なめらかにつながる。 */
import { add, bounds, centroid, dirOf, dist, dot, lerpP, mul, rot, sub, unit, type P2 } from '../../figure/geom.ts';
import { ang, angTxt, dim, ease, poly, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { ProofFig, carryTo, names, type Dia } from '../../kit/proof.ts';
import { mHeight, mWidth, mx, type Pen } from '../../math/m.ts';

export const FW = 343;
/** 紙に px で置いた部品 → 図 */
export const sheet = (h: number, alt: string, els: readonly (El | null | false | undefined)[]): Scene => ({ view: { x0: 0, y0: 0, x1: FW, y1: h }, pad: [0, 0, 0, 0], h, alt, els: once(els.filter((e): e is El => !!e)) });
/** 同じ id が2回出たら、あとのほうを残す */
function once(els: readonly El[]): El[] {
  const at = new Map(els.map((e) => [e.id, e]));
  return els.filter((e) => at.get(e.id) === e);
}
export const key2 = (s: string): string => names(s).sort().join('');

/** 辺につける長さ。s は辺（'AB'）、v は記法 */
export interface SLab {
  s: string;
  v: string;
  pen?: Pen;
  hot?: boolean;
  o?: number;
  /** 左右に同じ名前の辺があるとき（折った紙など）、どちらの図形につけるか */
  on?: 'a' | 'b';
  /** 太い線だけ・文字だけ */
  bare?: boolean;
}
/** 角の印。a は 'BAC'（まん中が頂点） */
export interface AMk {
  a: string;
  n?: number;
  right?: boolean;
  pen?: Pen;
  v?: string;
  hot?: boolean;
  o?: number;
}
export interface Look {
  alt: string;
  labs?: readonly SLab[];
  angs?: readonly AMk[];
  /** 足す部品（紙の座標） */
  extra?: readonly El[];
}
/** 比の式の1つぶん。s があれば、その辺から飛んでくる */
export interface Tok {
  v: string;
  s?: string;
  pen?: Pen;
}
export const wOf = (v: string, size: number): number => mWidth(mx(v)) * size;
const hOf = (v: string, size: number): number => mHeight(mx(v)) * size * 1.2;

/** tight：となりの角の数と近いとき。弧も字も小さくして、頂点によせる */
const angEls = (id: string, m: AMk, P: Readonly<Record<string, P2>>, tight: boolean = false): El[] => {
  const [a, o, b] = names(m.a);
  const w = Math.abs(((dirOf(P[o], P[a]) - dirOf(P[o], P[b]) + 540) % 360) - 180);
  const op = m.o !== undefined ? { o: m.o } : {},
    hot = m.hot ? { hot: true } : {},
    pen: Pen = m.pen ?? 'c';
  const short = Math.min(dist(P[o], P[a]), dist(P[o], P[b]));
  const r = Math.min(0.42 * short, tight ? 12 : 32, Math.max(15, 8 / Math.sin((Math.min(w, 170) / 2) * (Math.PI / 180)))) + 3 * ((m.n ?? 1) - 1);
  const out: El[] = [ang(id, P[a], P[o], P[b], m.right ? { pen, right: true, r: Math.min(11, 0.3 * short), w: m.hot ? 3 : 2, ...hot, ...op, enter: 'fade' } : { pen, n: m.n ?? 1, r, fill: m.hot ? 0.32 : 0.14, w: 2, ...hot, ...op })];
  if (m.v) out.push(angTxt(`${id}t`, P[a], P[o], P[b], m.v, { pen, size: tight ? 11.5 : 13, d: tight ? r + 2 + wOf(m.v, 11.5) * 0.5 : r + 6 + Math.max(7, wOf(m.v, 13) * 0.5), box: true, ...op }));
  return out;
};

/** 1つめを回す・裏返す、の決め方。同じ問題なら、いつも同じ向きになる */
export function turnOf(s: string): { deg: number; flip: boolean } {
  let h = 7;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973;
  return [
    { deg: 180, flip: false },
    { deg: 90, flip: false },
    { deg: -90, flip: false },
    { deg: 0, flip: true },
    { deg: 90, flip: true },
    { deg: 150, flip: false },
    { deg: 180, flip: true },
  ][h % 7];
}

const PADX = 27;
const GAP = 58;

export class Twin {
  readonly na: string[];
  readonly nb: string[];
  /** 向きをそろえた場所・はじめの場所（2つめだけ）・重ねた場所 */
  readonly A: P2[];
  readonly B: P2[];
  readonly B0: P2[];
  readonly both: P2[];
  readonly h: number;
  /** 下のあき。比の式を書く図では、その分だけ広い */
  private readonly foot: number;
  /** p、q は、対応する順の頂点（向きは何でもよい）。q は p と相似でなくてもよい（大きさは、そのまま使う） */
  constructor(o: { p: readonly P2[]; q: readonly P2[]; na: string; nb: string; turn?: { deg: number; flip: boolean }; h?: number; row?: boolean; fit?: boolean }) {
    this.na = names(o.na);
    this.nb = names(o.nb);
    const foot = o.row ? 34 : 6,
      padX = o.row ? 36 : PADX; /* たての辺の左に、数が入るだけあける */
    this.foot = foot;
    const size = (x: readonly P2[]): number => {
      const b = bounds(x);
      return Math.hypot(b.x1 - b.x0, b.y1 - b.y0);
    };
    /* q を、p と同じ向きにする（辺 0→1 の向きと、回る向きを合わせる） */
    const turn = (q: readonly P2[]): P2[] => {
      const area = (x: readonly P2[]): number => x.reduce((s, a, i) => s + a[0] * x[(i + 1) % x.length][1] - a[1] * x[(i + 1) % x.length][0], 0);
      const f = area(q) * area(o.p) < 0 ? q.map((x): P2 => [-x[0], x[1]]) : q;
      const d = dirOf(o.p[0], o.p[1]) - dirOf(f[0], f[1]);
      return f.map((x) => rot(x, d));
    };
    let q = o.fit === false ? [...o.q] : turn(o.q);
    /* 大きさがちがいすぎると、小さいほうに文字が入らないので、見やすい所でとめる */
    const r = size(q) / size(o.p),
      r1 = Math.min(1.95, Math.max(0.51, r));
    q = q.map((x) => mul(x, r1 / r));
    const t = o.turn ?? { deg: 0, flip: false };
    const q0 = q.map((x): P2 => rot(t.flip ? [-x[0], x[1]] : x, t.deg));
    const box = (x: readonly P2[]): [number, number] => {
      const b = bounds(x);
      return [b.x1 - b.x0, b.y1 - b.y0];
    };
    const [wp, hp] = box(o.p),
      [wq, hq] = box(q),
      [w0, h0] = box(q0);
    const wide = FW - 2 * padX - GAP,
      maxH = o.h ? o.h - foot - 50 : 150;
    const s = Math.min(wide / (wp + Math.max(wq, w0)), maxH / Math.max(hp, hq, h0));
    const H = Math.max(hp, hq, h0) * s;
    this.h = o.h ?? Math.round(Math.max(120, H + 50) + foot);
    const cy = foot + (this.h - foot) / 2;
    const rest = Math.max(0, FW - s * (wp + Math.max(wq, w0)) - 2 * padX - GAP);
    const xa = padX + rest / 3 + (s * wp) / 2,
      xb = FW - padX - rest / 3 - (s * Math.max(wq, w0)) / 2;
    const put = (g: readonly P2[], c: P2, k: number = s): P2[] => {
      const b = bounds(g),
        m: P2 = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
      return g.map((x) => add(c, mul(sub(x, m), k)));
    };
    this.A = put(o.p, [xa, cy]);
    this.B = put(q, [xb, cy]);
    this.B0 = put(q0, [xb, cy]);
    this.both = put(o.p, [FW / 2, cy], Math.min((FW - 110) / wp, (this.h - foot - 50) / hp, 1.5 * s * Math.max(1, r1)));
  }
  /** 2つの図形の場所を決めて、図にする */
  draw(A: readonly P2[], B: readonly P2[], l: Look, join: boolean = false): El[] {
    const els: El[] = [];
    els.push(poly('f0', A, { pen: 'a', fill: 0.17, line: false, enter: 'none' }), poly('f1', B, { pen: 'b', fill: 0.17, line: false, enter: 'none' }));
    els.push(poly('t0', A, { pen: 'a', w: 2.8, enter: 'none' }), poly('t1', B, { pen: 'b', w: 2.8, enter: 'none' }));
    const sides = [
      { n: this.na, p: A, pre: 'a' },
      { n: this.nb, p: B, pre: 'b' },
    ];
    const lines: El[] = [],
      tags: El[] = [];
    for (const { n, p, pre } of sides) {
      const P = Object.fromEntries(n.map((x, i) => [x, p[i]])),
        g = centroid(p);
      const has = (s: string): boolean => names(s).every((x) => n.includes(x));
      const mine = (l.angs ?? []).filter((m) => has(m.a)),
        at = mine.filter((m) => m.v).map((m) => P[names(m.a)[1]]);
      const free: Free[] = [];
      for (const m of mine) {
        const o = P[names(m.a)[1]];
        for (const e of angEls(`A${pre}${m.a}`, m, P, at.some((q) => q !== o && dist(q, o) < 78))) {
          lines.push(e);
          if (e.k === 'txt') free.push({ e, dir: unit(sub(posOf(e), o)), near: 4 });
        }
      }
      for (const m of l.labs ?? []) {
        if (!has(m.s) || (m.on && m.on !== pre)) continue;
        const [x, y] = names(m.s),
          op = m.o !== undefined ? { o: m.o } : {},
          pen = m.pen ?? 'k';
        if (m.pen && m.pen !== 'k') lines.push(seg(`H${pre}${key2(m.s)}`, P[x], P[y], { pen, w: 5, enter: 'fade', ...(m.hot ? { hot: true } : {}), ...op }));
        if (m.v) {
          const e = this.inFrame(sideTag(`L${pre}${key2(m.s)}`, P[x], P[y], m.v, g, { pen, ...op }));
          tags.push(e);
          free.unshift({ e, dir: unit(sub(posOf(e), lerpP(P[x], P[y], 0.5))), near: 0 });
        }
      }
      if (join && pre === 'b') continue;
      const vs: El[] = [];
      p.forEach((x, i) => {
        const r = (dirOf(g, x) * Math.PI) / 180;
        const v = join ? `#a{${this.na[i]}}・#b{${this.nb[i]}}` : n[i];
        const dx = (join ? 25 : 13) * Math.cos(r),
          half = join ? 24 : 9,
          dy = (join ? 16 : 13) * Math.sin(r);
        vs.push(txt(`${pre}v${i}`, x, v, { dx: Math.min(FW - half, Math.max(half, x[0] + dx)) - x[0], dy: x[1] - Math.min(this.h - 9, Math.max(9, x[1] + dy)), pen: join ? 'k' : pre === 'a' ? 'a' : 'b', size: 15, enter: 'none' }));
      });
      tags.push(...vs);
      /* 同じ辺の長さが2回来たら（共通な辺など）、あとのほうだけを残す */
      const kept = once(tags),
        now = settle(vs, free.filter((f) => f.e.id.startsWith('A') || kept.includes(f.e)), (e) => this.inFrame(e, this.foot - 6)),
        swap = (e: El): El => now.get(e.id) ?? e;
      lines.splice(0, lines.length, ...lines.map(swap));
      tags.splice(0, tags.length, ...kept.map(swap));
    }
    return [...els, ...lines, ...tags, ...(l.extra ?? [])];
  }
  /** わくから出ないように、もどす。分数の長さは背が高く、12.75 のような長さは横に長い。
   * 横に出るときは、字を小さくして、辺に近いほうの端を、できるだけそのままにする */
  private inFrame(e0: El, low: number = 0): El {
    if (e0.k !== 'txt') return e0;
    let e = e0;
    const x = e0.p[0] + (e0.dx ?? 0),
      w = wOf(e0.v, e0.size ?? 15) / 2;
    if (x - w < 0 || x + w > FW) {
      const size = Math.min(13, e0.size ?? 15),
        w2 = wOf(e0.v, size) / 2,
        c = x < FW / 2 ? x + w - w2 : x - w + w2;
      e = { ...e0, size, dx: Math.min(FW - 1 - w2, Math.max(1 + w2, c)) - e0.p[0] };
    }
    const half = hOf(e.v, e.size ?? 15) / 2 + 2,
      y = e.p[1] - (e.dy ?? 0),
      /* low は、下に書く比の式の場所。動かした文字が、そこに入らないようにする */
      to = Math.min(this.h - half, Math.max(low + half, y));
    return to === y ? e : { ...e, dy: e.p[1] - to };
  }
  private sc(els: readonly El[], alt: string): Scene {
    return sheet(this.h, alt, els);
  }
  /** はじめの図（2つめが、回っているか、裏返っている） */
  first(l: Look): Scene {
    return this.sc(this.draw(this.A, this.B0, l), l.alt);
  }
  /** 向きをそろえた図 */
  even(l: Look): Scene {
    return this.sc(this.draw(this.A, this.B, l), l.alt);
  }
  /** 向きをそろえる動き */
  align(l: Look): (t: number) => Scene {
    const m = carryTo(this.B0, this.B);
    return (t) => this.sc(this.draw(this.A, m(ease(Math.min(1, t / 0.92))), l), l.alt);
  }
  /** 重なった図・重ねる動き */
  one(l: Look): Scene {
    return this.sc(this.draw(this.both, this.both, { ...l, labs: [], angs: [] }, true), l.alt);
  }
  join(l: Look): (t: number) => Scene {
    const m1 = carryTo(this.A, this.both),
      m2 = carryTo(this.B, this.both);
    return (t) => {
      const u = ease(Math.min(1, t / 0.88));
      return t > 0.94 ? this.one(l) : this.sc(this.draw(m1(u), m2(u), l), l.alt);
    };
  }
  /** もとの図 base の中の2つの図形（a、b の場所）が、抜き出されてならぶ動き。back なら、もどる動き */
  pull(base: Scene, a: readonly P2[], b: readonly P2[], l: Look, back: boolean = false): (t: number) => Scene {
    const m1 = carryTo(a, this.A),
      m2 = carryTo(b, this.B),
      h0 = base.h ?? this.h;
    return (t0) => {
      const t = back ? 1 - t0 : t0,
        u = ease(Math.min(1, t / 0.92));
      const ghost = base.els.filter((e) => !['f0', 'f1', 't0', 't1'].includes(e.id)).map((e): El => ({ ...e, id: `g${e.id}`, hot: false, o: (e.o ?? 1) * Math.max(0, 1 - t * 1.7) }));
      const h = Math.round(h0 + (this.h - h0) * u);
      return sheet(h, l.alt, [...ghost.filter((e) => (e.o ?? 1) > 0.02), ...this.draw(m1(u), m2(u), l)]);
    };
  }
  /** 比の式のならびの、1つずつの場所 */
  private rowAt(row: readonly Tok[]): P2[] {
    const S = 19;
    const w = row.map((k) => Math.max(wOf(k.v, S), 8));
    const gap = 7,
      all = w.reduce((s, x) => s + x, 0) + gap * (row.length - 1);
    let x = FW / 2 - all / 2;
    return w.map((q): P2 => {
      const c = x + q / 2;
      x += q + gap;
      return [c, 17];
    });
  }
  private rowEls(row: readonly Tok[], u: number, from: readonly El[]): El[] {
    return this.rowAt(row).map((p, i) => {
      const k = row[i];
      const src = k.s ? from.find((e) => e.k === 'txt' && (e.id === `La${key2(k.s!)}` || e.id === `Lb${key2(k.s!)}`)) : undefined;
      if (!src || src.k !== 'txt') return txt(`R${i}`, p, k.v, { pen: k.pen ?? 'k', size: 19, bold: true, enter: 'none', o: Math.max(0.02, (u - 0.6) / 0.4) });
      const a: P2 = [src.p[0] + (src.dx ?? 0), src.p[1] - (src.dy ?? 0)];
      return txt(`R${i}`, lerpP(a, p, u), k.v, { pen: k.pen ?? 'k', size: 15 + 4 * u, bold: true, enter: 'none' });
    });
  }
  /** 辺の数が、下の比の式へ飛んでくる */
  fly(l: Look, row: readonly Tok[]): { fig: Scene; tween: (t: number) => Scene; ms: number } {
    const base = this.draw(this.A, this.B, l);
    const at = (u: number): Scene => this.sc([...base, ...this.rowEls(row, u, base)], l.alt);
    return { fig: at(1), tween: (t) => at(ease(Math.min(1, t / 0.9))), ms: 1700 };
  }
  /** 比の式を下に書いたままの図 */
  withRow(l: Look, row: readonly Tok[]): Scene {
    const base = this.draw(this.A, this.B, l);
    return this.sc([...base, ...this.rowEls(row, 1, base)], l.alt);
  }
}

/** 辺の数。辺の外がわへ、文字の大きさに合わせてはなす */
export function sideTag(id: string, a: P2, b: P2, v: string, from: P2, o: { pen?: Pen; o?: number; size?: number; at?: number } = {}): El {
  const size = o.size ?? 15;
  const m = lerpP(a, b, o.at ?? 0.5),
    u = unit(sub(b, a));
  let n: P2 = [-u[1], u[0]];
  if (dot(n, sub(m, from)) < 0) n = mul(n, -1);
  const d = 4 + Math.abs(n[0]) * (wOf(v, size) / 2) + Math.abs(n[1]) * (hOf(v, size) / 2.3);
  return txt(id, m, v, { dx: d * n[0], dy: -d * n[1], size, box: true, bold: true, ...(o.pen ? { pen: o.pen } : {}), ...(o.o !== undefined ? { o: o.o } : {}) });
}

interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
/** 文字の部品の、紙の上のまん中・四角 */
const posOf = (e: El): P2 => (e.k === 'txt' ? [e.p[0] + (e.dx ?? 0), e.p[1] - (e.dy ?? 0)] : [0, 0]);
const boxOf = (e: El): Rect => (e.k === 'txt' ? rectAt(posOf(e), wOf(e.v, e.size ?? 15) + 2, hOf(e.v, e.size ?? 15)) : rectAt([-99, -99], 0, 0));
/** 2つの文字が、かさなっているか */
export const hit = (a: El, b: El): boolean => lap(boxOf(a), boxOf(b)) > 0;
/** 横に、わくから出ないようにもどす */
export function keepX(e: El): El {
  if (e.k !== 'txt') return e;
  const w = wOf(e.v, e.size ?? 15) / 2 + 1,
    x = e.p[0] + (e.dx ?? 0),
    to = Math.min(FW - w, Math.max(w, x));
  return to === x ? e : { ...e, dx: to - e.p[0] };
}
/** 動かしてよい文字。dir は動かす向き、near は、逆の向き（辺や頂点に近づく向き）へ動かしてよい長さ */
interface Free {
  e: El;
  dir: P2;
  near: number;
}
/** 辺が短いときや、となりの角が近いときは、長さ・角の大きさ・頂点の名前がかさなる。
 * 頂点の名前は、いちばん大切なので動かさない。長さは辺の外がわへ、角の大きさは角のまん中の線にそって、かさならない所まで動かす */
function settle(names: readonly El[], free: readonly Free[], frame: (e: El) => El): Map<string, El> {
  const used = names.map(boxOf),
    out = new Map<string, El>();
  /* はしが少しふれているだけなら、読める。いまの場所のままにする */
  const area = (r: Rect): number => (r.x1 - r.x0) * (r.y1 - r.y0),
    bad = (a: Rect, b: Rect): number => (lap(a, b) > 0.14 * Math.min(area(a), area(b)) ? lap(a, b) : 0);
  for (const { e, dir, near } of free) {
    let best = e,
      low = Infinity;
    for (const s of [0, 3, 6, -4, 9, 12, 16, 20, 25, 30, 36]) {
      if (s < -near || e.k !== 'txt') continue;
      const c = s ? frame({ ...e, dx: (e.dx ?? 0) + dir[0] * s, dy: (e.dy ?? 0) - dir[1] * s }) : e,
        r = boxOf(c),
        cost = used.reduce((a, q) => a + bad(r, q), 0);
      if (cost < low - 0.5) [best, low] = [c, cost];
      if (cost < 0.5) break;
    }
    used.push(boxOf(best));
    out.set(e.id, best);
  }
  return out;
}
const rectAt = (c: P2, w: number, h: number): Rect => ({ x0: c[0] - w / 2, x1: c[0] + w / 2, y0: c[1] - h / 2, y1: c[1] + h / 2 });
const lap = (a: Rect, b: Rect): number => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

export class Nest {
  readonly F: ProofFig;
  readonly h: number;
  readonly P: Record<string, P2>;
  readonly d: Dia;
  private readonly tag: Record<string, readonly [number, number]>;
  /** 証明の図と同じ場所になるように、図の座標 → 紙の座標 */
  readonly px: (p: P2) => P2;
  private readonly extra: readonly El[];
  constructor(d: Dia, extra: readonly El[] = [], back: readonly El[] = []) {
    this.d = d;
    this.F = new ProofFig(d, { extra, back });
    this.h = this.F.h;
    const b = this.F.box,
      k = this.F.k;
    this.px = (p) => [(p[0] - b.x0) * k, (p[1] - b.y0) * k];
    this.P = Object.fromEntries(d.pts.map((p) => [p, this.px(d.P[p])]));
    this.tag = this.F.names();
    this.extra = [...back, ...extra].map((e) => mapEl(e, this.px));
  }
  poly(s: string): P2[] {
    return names(s).map((x) => this.P[x]);
  }
  /** 図。tri の2つの三角形に色をぬる */
  scene(l: Look & { tri?: readonly [string, string]; dim?: boolean }): Scene {
    const { d, P } = this;
    const els: El[] = [...this.extra];
    const op = l.dim ? { o: 0.4 } : {};
    if (l.tri) l.tri.forEach((t, i) => els.push(poly(`f${i}`, this.poly(t), { pen: i ? 'b' : 'a', fill: 0.17, line: false, enter: 'fade' })));
    for (const [a, b] of d.edges) els.push(seg(`s${[a, b].sort().join('')}`, P[a], P[b], { enter: 'none', w: 2, ...op }));
    if (l.tri) l.tri.forEach((t, i) => els.push(poly(`t${i}`, this.poly(t), { pen: i ? 'b' : 'a', w: 2.8, enter: 'draw' })));
    const marks: El[] = [];
    for (const m of l.angs ?? []) marks.push(...angEls(`N${m.a}`, m, P));
    const lines: El[] = [],
      tags: El[] = [];
    const lineSegs: (readonly [P2, P2])[] = [...d.edges.map(([a, b]) => [P[a], P[b]] as const), ...this.extra.flatMap((e) => (e.k === 'seg' ? [[e.a, e.b] as const] : []))];
    const used: Rect[] = d.pts.map((p) => rectAt([P[p][0] + this.tag[p][0], P[p][1] - this.tag[p][1]], 14, 16));
    for (const e of marks) if (e.k === 'txt') used.push(rectAt([e.p[0] + (e.dx ?? 0), e.p[1] - (e.dy ?? 0)], wOf(e.v, 13), 16));
    for (const e of marks) if (e.k === 'ang') used.push(rectAt(add(e.c, mul(unit([Math.cos(((e.a0 + e.a1) / 2) * (Math.PI / 180)), Math.sin(((e.a0 + e.a1) / 2) * (Math.PI / 180))]), (e.r ?? 18) * 0.6)), 14, 14));
    for (const m of l.labs ?? []) {
      const [x, y] = names(m.s),
        pen = m.pen ?? 'k',
        o = m.o !== undefined ? { o: m.o } : {},
        A = P[x],
        B = P[y],
        id = key2(m.s);
      if (!A || !B) continue; /* 図に点が無い辺（折る前の辺など） */
      if (m.pen && m.pen !== 'k') lines.push(seg(`H${id}`, A, B, { pen, w: 5, enter: 'fade', ...(m.hot ? { hot: true } : {}), ...o }));
      if (!m.v) continue;
      const w = wOf(m.v, 15) + 3,
        h = hOf(m.v, 15);
      const u = unit(sub(B, A)),
        n: P2 = [-u[1], u[0]],
        off = 3 + Math.abs(n[0]) * (w / 2) + Math.abs(n[1]) * (h / 2.3);
      const L = d.lineOf(x, y),
        long = !!L && Math.abs(L.indexOf(x) - L.indexOf(y)) > 1;
      const cost = (c: P2): number => {
        const r = rectAt(c, w, h);
        let s = 0;
        for (const q of used) s += lap(r, q) * 3;
        for (const [p, q] of lineSegs) for (let i = 0; i <= 24; i++) if (inside(r, lerpP(p, q, i / 24))) s += 14;
        s += 40 * (Math.max(0, 2 - r.x0) + Math.max(0, r.x1 - FW + 2) + Math.max(0, 2 - r.y0) + Math.max(0, r.y1 - this.h + 2));
        return s;
      };
      const g = centroid(Object.values(P));
      const cand: { c: P2; s: number; dimOff?: number }[] = [];
      for (const side of [1, -1])
        if (long)
          for (const z of [22, 27, 33]) {
            const c = add(lerpP(A, B, 0.5), mul(n, side * z));
            cand.push({ c, s: cost(c) + (z - 22) * 1.5 + (dot(mul(n, side), sub(c, g)) < 0 ? 45 : 0), dimOff: side * z });
          }
        else
          for (const t of [0.5, 0.42, 0.58, 0.34, 0.66]) {
            const c = add(lerpP(A, B, t), mul(n, side * off));
            cand.push({ c, s: cost(c) + Math.abs(t - 0.5) * 30 + (dot(mul(n, side), sub(c, g)) < 0 ? 6 : 0) });
          }
      const best = cand.sort((p, q) => p.s - q.s)[0];
      used.push(rectAt(best.c, w, h));
      if (best.dimOff !== undefined) tags.push(dim(`L${id}`, A, B, m.v, { off: best.dimOff, pen, ...o }));
      else tags.push(txt(`L${id}`, best.c, m.v, { pen, size: 15, bold: true, box: true, ...o }));
    }
    els.push(...marks.filter((e) => e.k !== 'txt'), ...lines);
    /* 長さの点線（BC ぜんたいなど）の下に来る名前は、点線にかくれないように、下地をしく */
    const under = (p: string): boolean =>
      (l.labs ?? []).some((m) => {
        const [x, y] = names(m.s),
          L = m.v && P[x] && P[y] ? d.lineOf(x, y) : null;
        return !!L && (L.indexOf(p) - L.indexOf(x)) * (L.indexOf(p) - L.indexOf(y)) < 0;
      });
    for (const p of d.pts) els.push(txt(`v${p}`, P[p], p, { dx: this.tag[p][0], dy: this.tag[p][1], size: 15, enter: 'none', ...(under(p) ? { box: true } : {}) }));
    els.push(...marks.filter((e) => e.k === 'txt'), ...tags, ...(l.extra ?? []));
    return sheet(this.h, l.alt, els);
  }
}
const inside = (r: Rect, p: P2): boolean => p[0] > r.x0 && p[0] < r.x1 && p[1] > r.y0 && p[1] < r.y1;
/** 部品の場所を、べつの座標へうつす（文字のずらしは px なので、そのまま） */
export function mapEl(e: El, f: (p: P2) => P2): El {
  switch (e.k) {
    case 'seg':
    case 'dim':
      return { ...e, a: f(e.a), b: f(e.b) };
    case 'poly':
      return { ...e, p: e.p.map(f) };
    case 'txt':
    case 'dot':
      return { ...e, p: f(e.p) };
    case 'ang':
      return { ...e, c: f(e.c) };
    default:
      return e;
  }
}
