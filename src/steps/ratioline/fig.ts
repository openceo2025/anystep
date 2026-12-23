/* この単元の図。幅 343 の紙に px の座標でかく（左下が (0, 0)、1 が 1px）。
 *
 *   Pic   点と線の決まった、1つの図。長さの数・比の印・点の名前を、線や文字に重ならない所へ自動で置く。
 *         いちど置いた数は、次の手でもなるべく同じ場所に残す（手のたびに、文字がとびはねないように）。
 *   Desk  いまの図のようす（分かっている長さ・色をぬった三角形）をおぼえておいて、手ごとの図を出す。
 *
 * 色の役わり：小さい三角形や上の部分＝青、大きい三角形や下の部分＝だいだい、全体＝紫、求める長さ＝赤。
 * 比の数は、長さと見分けられるように、まる（○）で囲む。2つめの比は、しかく（□）で囲む。 */
import { add, centroid, dist, dot, lerpP, mul, rot, sub, unit, type P2 } from '../../figure/geom.ts';
import { ang, circ, dim, dotp, ease, poly, seg, txt, vtxFree, type El, type Scene } from '../../figure/scene.ts';
import { UserError } from '../../core/step.ts';
import { mHeight, mWidth, mx, type Pen } from '../../math/m.ts';

export const FW = 343;
export const sheet = (h: number, alt: string, els: readonly (El | null | false | undefined)[]): Scene => ({ view: { x0: 0, y0: 0, x1: FW, y1: h }, pad: [0, 0, 0, 0], h, alt, els: els.filter((e): e is El => !!e) });
export const key = (s: string): string => [...s].sort().join('');
const wOf = (v: string, z: number): number => mWidth(mx(v)) * z;
const hOf = (v: string, z: number): number => mHeight(mx(v)) * z * 1.2;

/** 線分につける長さ v と、比の印 r（○。sq なら □） */
export interface Lab {
  s: string;
  v?: string;
  pen?: Pen;
  r?: string;
  sq?: boolean;
  rpen?: Pen;
  hot?: boolean;
  o?: number;
}
/** 太く色をつける線分 */
export interface Hi {
  s: string;
  pen: Pen;
  hot?: boolean;
  o?: number;
}
export interface Fill {
  id: string;
  t: string;
  pen: Pen;
  f?: number;
  line?: boolean;
}
/** 角の印。a は 'BAC'（まん中が頂点） */
export interface AMk {
  a: string;
  n?: number;
  pen?: Pen;
  right?: boolean;
  v?: string;
}
export interface Look {
  alt?: string;
  labs?: readonly Lab[];
  hi?: readonly Hi[];
  fill?: readonly Fill[];
  angs?: readonly AMk[];
  /** 平行の印をつける線分（印の数つき） */
  par?: readonly (readonly [string, number])[];
  /** 等しい印をつける線分 */
  tick?: readonly (readonly [string, number])[];
  /** 出しておく、はじめは無い点 */
  pts?: string;
  /** 出しておく補助線（'AH' など） */
  aux?: readonly string[];
  extra?: readonly El[];
  /** もとの線をうすくする */
  dim?: boolean;
}
interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
const rectAt = (c: P2, w: number, h: number): Rect => ({ x0: c[0] - w / 2, x1: c[0] + w / 2, y0: c[1] - h / 2, y1: c[1] + h / 2 });
const lap = (a: Rect, b: Rect): number => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
const inside = (r: Rect, p: P2): boolean => p[0] > r.x0 && p[0] < r.x1 && p[1] > r.y0 && p[1] < r.y1;

export interface PicSpec {
  P: Record<string, P2>;
  h: number;
  /** 図に引いてある線（はしの点の名前で） */
  edges: readonly string[];
  /** はじめは出さない点・補助線（名前の場所を決めるときだけ、先に見ておく） */
  later?: string;
  auxs?: readonly string[];
  /** 名前を書かない点 */
  mute?: string;
  /** いつもかく部品（平行線をのばした線など）。lines は、文字がよける線 */
  back?: readonly El[];
  lines?: readonly (readonly [P2, P2])[];
  /** 名前の向き（度）を自分で決める点 */
  dir?: Record<string, number>;
  /** 長い線分の点線を、どちらがわにふくらませるか（線分の名前 → 1 か −1。省くと自動） */
  alt: string;
}
export class Pic {
  readonly o: PicSpec;
  readonly P: Record<string, P2>;
  readonly g: P2;
  private readonly names: Record<string, El>;
  private readonly seat = new Map<string, number>();
  constructor(o: PicSpec) {
    this.o = o;
    this.P = o.P;
    const base = Object.keys(o.P).filter((p) => !(o.later ?? '').includes(p));
    this.g = centroid(base.map((p) => o.P[p]));
    const lines = [...[...o.edges, ...(o.auxs ?? [])].map((e): [P2, P2] => [o.P[e[0]], o.P[e[1]]]), ...(o.lines ?? [])];
    this.names = Object.fromEntries(
      Object.keys(o.P).map((p) => {
        const dir = o.dir?.[p];
        const q = o.P[p];
        if (dir !== undefined) return [p, txt(`v${p}`, q, p, { dx: 13 * Math.cos((dir * Math.PI) / 180), dy: -13 * Math.sin((dir * Math.PI) / 180), size: 15 })];
        return [p, vtxFree(`v${p}`, q, p, lines, 1, { from: this.g, size: 15 })];
      }),
    );
  }
  /** あいだに、ほかの点がある（長い）線分か */
  long(s: string, pts: string): boolean {
    const A = this.P[s[0]],
      B = this.P[s[1]];
    return [...pts].some((p) => !s.includes(p) && Math.abs(dist(A, this.P[p]) + dist(this.P[p], B) - dist(A, B)) < 0.05);
  }
  pts(s: string): P2[] {
    return [...s].map((x) => this.P[x]);
  }
  scene(l: Look = {}): Scene {
    const { o, P } = this;
    const shown = Object.keys(P)
      .filter((p) => !(o.later ?? '').includes(p) || (l.pts ?? '').includes(p))
      .join('');
    const els: El[] = [...(o.back ?? [])];
    for (const f of l.fill ?? []) els.push(poly(f.id, this.pts(f.t), { pen: f.pen, fill: f.f ?? 0.2, line: false, enter: 'fade' }));
    const mark = (s: string, list?: readonly (readonly [string, number])[]): number => list?.find((x) => key(x[0]) === key(s))?.[1] ?? 0;
    const segs: [P2, P2][] = [...(o.lines ?? [])].map((x) => [x[0], x[1]]);
    for (const e of o.edges) {
      els.push(seg(`s${key(e)}`, P[e[0]], P[e[1]], { enter: 'none', w: 2, ...(l.dim ? { o: 0.35 } : {}) }));
      segs.push([P[e[0]], P[e[1]]]);
    }
    for (const e of l.aux ?? []) {
      els.push(seg(`x${key(e)}`, P[e[0]], P[e[1]], { pen: 'c', dash: true, w: 2.4 }));
      segs.push([P[e[0]], P[e[1]]]);
    }
    /* 同じ線分を2回書いたときは、あとのほうだけをかく */
    const his = [...(l.hi ?? [])].filter((h, i, a) => !a.slice(i + 1).some((x) => key(x.s) === key(h.s)));
    for (const h of his) els.push(seg(`H${key(h.s)}`, P[h.s[0]], P[h.s[1]], { pen: h.pen, w: 5, enter: 'fade', ...(h.hot ? { hot: true } : {}), ...(h.o !== undefined ? { o: h.o } : {}) }));
    for (const [s, n] of [...(l.par ?? [])]) if (n) els.push(this.parMark(s, n));
    for (const [s] of l.tick ?? []) els.push(...this.tickMark(s, mark(s, l.tick)));
    for (const a of l.angs ?? []) els.push(...this.angle(a));
    const used: Rect[] = [];
    const nameEls: El[] = [];
    for (const p of shown) {
      if ((o.mute ?? '').includes(p)) continue;
      const e = this.names[p];
      if (e.k !== 'txt') continue;
      nameEls.push(e);
      used.push(rectAt([e.p[0] + (e.dx ?? 0), e.p[1] - (e.dy ?? 0)], 17, 19));
    }
    for (const e of [...els, ...(l.extra ?? [])]) if (e.k === 'txt') used.push(rectAt([e.p[0] + (e.dx ?? 0), e.p[1] - (e.dy ?? 0)], wOf(e.v, e.size ?? 15), 17));
    const tags: El[] = [];
    /* 分数の長さは、たてに長い。先に場所を決めると、ほかの数がよけてくれる */
    const ls = (l.labs ?? []).filter((m) => P[m.s[0]] && P[m.s[1]]);
    for (const far of [false, true]) for (const m of ls) if (this.long(m.s, shown) === far) this.tag(m, shown, segs, used, tags);
    return sheet(o.h, l.alt ?? o.alt, [...els, ...nameEls, ...tags, ...(l.extra ?? [])]);
  }
  /** 平行の印（>）を、線分のまん中に */
  private parMark(s: string, n: number): El {
    const [A, B] = this.pts(s);
    const u = unit(sub(B, A));
    /* たての線では、まん中の横に長さの数が来るので、印を下へずらす */
    const m = lerpP(A, B, Math.abs(u[1]) > 0.8 ? (u[1] > 0 ? 0.27 : 0.73) : 0.5);
    /* 印だけをかきたいので、短い線分を、もとの線の上に重ねる */
    return seg(`p${key(s)}`, sub(m, mul(u, 9)), add(m, mul(u, 9)), { w: 2, par: n, enter: 'fade' });
  }
  private tickMark(s: string, n: number): El[] {
    const [A, B] = this.pts(s);
    const m = lerpP(A, B, 0.5),
      u = unit(sub(B, A));
    return [seg(`k${key(s)}`, sub(m, mul(u, 6)), add(m, mul(u, 6)), { w: 2, tick: n, enter: 'fade', pen: 'c' })];
  }
  private angle(a: AMk): El[] {
    const [A, O, B] = this.pts(a.a);
    const u = unit(sub(A, O)),
      v = unit(sub(B, O));
    const w = Math.acos(Math.max(-1, Math.min(1, dot(u, v))));
    const r = Math.min(0.45 * Math.min(dist(O, A), dist(O, B)), Math.max(15, Math.min(30, 9 / Math.sin(w / 2)))) + ((a.n ?? 1) - 1) * 3;
    const out: El[] = [ang(`N${a.a}`, A, O, B, { pen: a.pen ?? 'c', r, n: a.n ?? 1, fill: 0.2, w: 2, ...(a.right ? { right: true, r: 11 } : {}) })];
    if (a.v) {
      const d = r + 6 + wOf(a.v, 13) * 0.5,
        n = unit(add(u, v));
      out.push(txt(`M${a.a}`, O, a.v, { dx: n[0] * d, dy: -n[1] * d, size: 13.5, bold: true, pen: a.pen ?? 'c', box: true }));
    }
    return out;
  }
  private tag(m: Lab, shown: string, segs: [P2, P2][], used: Rect[], tags: El[]): void {
    const { o, P } = this;
    const id = key(m.s),
      A = P[m.s[0]],
      B = P[m.s[1]],
      pen: Pen = m.pen ?? 'k',
      op = m.o !== undefined ? { o: m.o } : {},
      hot = m.hot ? { hot: true } : {};
    const u = unit(sub(B, A)),
      n: P2 = [-u[1], u[0]];
    const long = this.long(m.s, shown);
    const cost = (c: P2, w: number, h: number): number => {
      const r = rectAt(c, w, h);
      let s = 0;
      for (const q of used) s += lap(r, q) * 3;
      for (const [p, q] of segs) for (let i = 0; i <= 30; i++) if (inside(r, lerpP(p, q, i / 30))) s += 12;
      s += 60 * (Math.max(0, 3 - r.x0) + Math.max(0, r.x1 - FW + 3) + Math.max(0, 2 - r.y0) + Math.max(0, r.y1 - o.h + 2));
      return s;
    };
    /* 点線の弓なりの線が、文字の上を通るほど悪い */
    const bow = (off: number): number => {
      let s = 0;
      for (let i = 2; i <= 22; i++) {
        const t = i / 24,
          p = add(lerpP(A, B, t), mul(n, off * 4 * t * (1 - t)));
        if (used.some((q) => inside(q, p))) s += 14;
      }
      return s;
    };
    const place = (k: string, w: number, h: number): { c: P2; off?: number } => {
      const off = 4 + Math.abs(n[0]) * (w / 2) + Math.abs(n[1]) * (h / 2.2);
      const cand: { c: P2; s: number; off?: number }[] = [];
      for (const side of [1, -1]) {
        const far = dot(mul(n, side), sub(lerpP(A, B, 0.5), this.g)),
          out = far < 0;
        if (long)
          for (const z of [20, 25, 31, 38, 46]) cand.push({ c: add(lerpP(A, B, 0.5), mul(n, side * z)), off: side * z, s: (z - 20) * 1.5 + (out ? Math.min(60, -3 * far) : 0) + bow(side * z) });
        else for (const t of [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74]) cand.push({ c: add(lerpP(A, B, t), mul(n, side * off)), s: Math.abs(t - 0.5) * 30 + (out ? 8 : 0) });
      }
      const old = this.seat.get(k);
      /* 前の手と同じ場所に残す。ただし、ほかの文字と重なるときは動かす */
      const clear = (c: P2): boolean => used.every((q) => lap(rectAt(c, w, h), q) === 0);
      cand.forEach((x, i) => (x.s += cost(x.c, w, h) + (clear(x.c) ? 0 : 40) - (old === i && clear(x.c) ? (long ? 70 : 30) : 0)));
      let bi = 0;
      cand.forEach((x, i) => {
        if (x.s < cand[bi].s - 1e-9) bi = i;
      });
      this.seat.set(k, bi);
      return cand[bi];
    };
    let at: P2 | null = null,
      mine: Rect | null = null,
      tw = 0;
    if (m.v) {
      const w = wOf(m.v, 15) + 3,
        h = hOf(m.v, 15);
      const b = place(`${id}${long ? 'd' : ''}`, w, h);
      if (b.off !== undefined) tags.push(dim(`L${id}`, A, B, m.v, { off: b.off, pen, size: 15, ...op, ...hot }));
      else tags.push(txt(`T${id}`, b.c, m.v, { pen, size: 15, bold: true, box: true, ...op, ...hot }));
      mine = rectAt(b.c, w, h);
      used.push(mine);
      at = b.c;
      tw = w;
    }
    if (m.r) {
      const z = 9.5,
        rw = Math.max(z, wOf(m.r, 12.5) / 2 + 4);
      let c: P2;
      if (at) {
        /* 比の印は、その線分の長さの、すぐとなりに */
        const cs: P2[] = [
          [at[0] + tw / 2 + rw + 1, at[1]],
          [at[0] - tw / 2 - rw - 1, at[1]],
          [at[0], at[1] + 20],
          [at[0], at[1] - 20],
          /* となりがいっぱいのときは、線分の向きにそって、少しはなす */
          add(at, mul(u, tw / 2 + rw + 5)),
          add(at, mul(u, -(tw / 2 + rw + 5))),
        ];
        const out = sub(at, lerpP(A, B, 0.5));
        const near = (x: P2): number => used.reduce((s, q) => s + (q === mine ? 0 : lap(rectAt(x, 2 * rw + 13, 28), q)), 0) * 0.15;
        const sc = cs.map((x) => cost(x, 2 * rw + 1, 20) + near(x) - 0.15 * dot(sub(x, at!), unit(out)) * 3);
        c = cs[sc.indexOf(Math.min(...sc))];
      } else {
        const b = place(`${id}r${m.sq ? 'q' : ''}${long ? 'd' : ''}`, 2 * rw + 2, 21);
        c = b.c;
        if (b.off !== undefined) tags.push(dim(`D${id}${m.sq ? 'q' : ''}`, A, B, '', { off: b.off, pen: m.rpen ?? m.pen ?? 'k', ...op }));
      }
      used.push(rectAt(c, 2 * rw + 1, 20));
      tags.push(...ring(`${id}${m.sq ? 'q' : ''}`, c, m.r, m.rpen ?? m.pen ?? 'k', { sq: m.sq, hot: m.hot, o: m.o }));
    }
  }
}
/** 比の印（○ か □ で囲んだ数） */
export function ring(id: string, c: P2, v: string, pen: Pen, o: { sq?: boolean; hot?: boolean; o?: number; size?: number } = {}): El[] {
  const size = o.size ?? 12.5,
    rw = Math.max(9.5, wOf(v, size) / 2 + 4),
    op = o.o !== undefined ? { o: o.o } : {};
  const box = o.sq
    ? poly(`Q${id}`, [[c[0] - rw, c[1] - 9.5], [c[0] + rw, c[1] - 9.5], [c[0] + rw, c[1] + 9.5], [c[0] - rw, c[1] + 9.5]], { pen, w: 1.7, fill: 0.12, enter: 'fade', ...op })
    : circ(`C${id}`, c, rw, { ry: rw > 10 ? 9.5 : rw, pen, w: 1.7, fill: 0.12, enter: 'fade', ...op });
  return [box, txt(`R${id}`, c, v, { pen, size, bold: true, box: true, ...op, ...(o.hot ? { hot: true } : {}) })];
}

/* ---- 図形を紙に置く ---- */
export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
/** 点の集まりを四角に入れる。平たすぎる・細長すぎる形は、たてかよこにのばして見やすくする（平行と、線の上の比は変わらない） */
export function place<T extends Record<string, P2>>(ps: T, box: Box, least: number = 0.62): T {
  const v = Object.values(ps);
  const x0 = Math.min(...v.map((p) => p[0])),
    x1 = Math.max(...v.map((p) => p[0])),
    y0 = Math.min(...v.map((p) => p[1])),
    y1 = Math.max(...v.map((p) => p[1]));
  const W = box.x1 - box.x0,
    H = box.y1 - box.y0,
    kx = W / (x1 - x0 || 1),
    ky = H / (y1 - y0 || 1),
    s = Math.min(kx, ky),
    sx = Math.max(s, kx * least * 0.85),
    sy = Math.max(s, ky * least);
  const ox = box.x0 + (W - sx * (x1 - x0)) / 2,
    oy = box.y0 + (H - sy * (y1 - y0)) / 2;
  return Object.fromEntries(Object.entries(ps).map(([k, p]) => [k, [ox + (p[0] - x0) * sx, oy + (p[1] - y0) * sy]])) as unknown as T;
}
/** 3辺（AB、AC、BC）から三角形。分からない辺（null）は、見やすい形になる長さにする。A が上、BC が下 */
export function triOf(ab: number | null, ac: number | null, bc: number | null): { A: P2; B: P2; C: P2 } {
  const g = [ab, ac, bc].filter((x): x is number => x !== null);
  const fit = (p: number, q: number): number => Math.min((p + q) * 0.82, Math.max(Math.abs(p - q) * 1.25, Math.sqrt(p * p + q * q) * 0.95));
  const m = g.length ? g.reduce((a, b) => a * b, 1) ** (1 / g.length) : 10;
  if (g.length <= 1) {
    ab ??= 0.92 * m;
    ac ??= 1.02 * m;
    bc ??= 1.12 * m;
  }
  if (ab === null) ab = fit(ac!, bc!);
  else if (ac === null) ac = fit(ab, bc!);
  else if (bc === null) bc = fit(ab, ac);
  const x = (ab! * ab! + bc! * bc! - ac! * ac!) / (2 * bc!),
    y = Math.sqrt(Math.max(1e-4, ab! * ab! - x * x));
  return { A: [x, y], B: [0, 0], C: [bc!, 0] };
}
/** 3つの長さで、三角形ができるか */
export const triOk = (a: number, b: number, c: number): boolean => a + b > c * 1.0001 && b + c > a * 1.0001 && c + a > b * 1.0001;

/** 点どうしが近すぎて、図がつぶれていないか */
export function roomy(p: Pic, least: number = 17): Pic {
  const v = Object.values(p.P);
  v.forEach((a, i) =>
    v.slice(i + 1).forEach((b) => {
      if (dist(a, b) < least) throw new UserError('この長さでは、図がつぶれてしまいます。長さのちがいを、もっと小さくしてください');
    }),
  );
  return p;
}

/* ---- 動き ---- */
export interface Mv {
  tween: (t: number) => Scene;
  ms: number;
}
const withGhost = (s: Scene, e: El | El[]): Scene => ({ ...s, els: [...s.els.filter((x) => x.k !== 'txt'), ...(Array.isArray(e) ? e : [e]), ...s.els.filter((x) => x.k === 'txt')] });
/** 三角形の写しが、from から to へ大きさを変えながら動いて、ぴったり重なる。spin を書くと、その点のまわりに回りながら動く */
export function ghost(to: Scene, from: readonly P2[], goal: readonly P2[], pen: Pen, o: { spin?: { c: P2; deg: number }; ms?: number } = {}): Mv {
  return {
    ms: o.ms ?? 2200,
    tween: (t) => {
      if (t >= 1) return to;
      const k = ease(Math.min(1, t / 0.75)),
        fade = t < 0.82 ? 1 : (1 - t) / 0.18;
      const p = from.map((a, i): P2 => {
        if (!o.spin) return lerpP(a, goal[i], k);
        const c = o.spin.c,
          r0 = dist(a, c),
          r1 = dist(goal[i], c),
          f = r0 > 1e-6 ? (r0 + (r1 - r0) * k) / r0 : 1;
        return add(c, mul(sub(rot(a, o.spin.deg * k, c), c), f));
      });
      return withGhost(to, poly('ghost', p, { pen, fill: 0.34, w: 3, enter: 'none', o: fade }));
    },
  };
}
/** 線（と、その上の点）の写しが、by だけ平行にずれる */
export function slideLine(to: Scene, ps: readonly P2[], by: P2, pen: Pen, ms: number = 2000): Mv {
  return {
    ms,
    tween: (t) => {
      if (t >= 1) return to;
      const k = ease(Math.min(1, t / 0.85));
      const q = ps.map((p) => add(p, mul(by, k)));
      const hide = /^(x|v[GH]|f[0-9]|T|H|C|R)/;
      const s: Scene = { ...to, els: to.els.filter((e) => !(t < 0.85 && hide.test(e.id))) };
      return withGhost(s, [seg('gl', q[0], q[q.length - 1], { pen, w: 3.4, enter: 'none' }), ...q.map((p, i) => dotp(`gd${i}`, p, { pen, r: 3.6, enter: 'none' }))]);
    },
  };
}

/** いまの図のようす。手ごとに look を少し変えて、図を出す */
export class Desk {
  readonly pic: Pic;
  /** 図に書いてある長さ（線分 → 文字） */
  readonly labs = new Map<string, Lab>();
  fill: Fill[] = [];
  aux: string[] = [];
  pts = '';
  angs: AMk[] = [];
  par: (readonly [string, number])[] = [];
  tick: (readonly [string, number])[] = [];
  /** 消さずに残す比の印 */
  rings: Lab[] = [];
  extra: El[] = [];
  constructor(pic: Pic) {
    this.pic = pic;
  }
  put(s: string, v: string, pen?: Pen): void {
    this.labs.set(key(s), { s, v, ...(pen ? { pen } : {}) });
  }
  /** 図。labs に書いた線分だけ、色や印をさしかえる */
  look(l: Look = {}): Scene {
    const over = new Map((l.labs ?? []).map((x) => [`${key(x.s)}${x.sq ? 'q' : ''}`, x]));
    const labs: Lab[] = [];
    const ringOf = new Map(this.rings.map((x) => [`${key(x.s)}${x.sq ? 'q' : ''}`, x]));
    for (const [k, b] of this.labs) {
      labs.push({ ...b, ...(ringOf.get(k) ?? {}), ...(b.pen ? { pen: b.pen } : {}), ...(over.get(k) ?? {}) });
      over.delete(k);
      ringOf.delete(k);
    }
    for (const [k, r] of ringOf) {
      labs.push({ ...r, ...(over.get(k) ?? {}) });
      over.delete(k);
    }
    labs.push(...over.values());
    return this.pic.scene({ fill: this.fill, aux: this.aux, pts: this.pts, angs: this.angs, par: this.par, tick: this.tick, ...l, extra: [...this.extra, ...(l.extra ?? [])], labs });
  }
}
