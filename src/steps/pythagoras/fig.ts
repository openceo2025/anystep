/* この単元の図。図形を「点の座標」と「見せ方（Look）」で書くと、紙（幅 343px）に入れて、文字を線に重ならない所へ自動で置く。
 *
 *   const G: Geo = { P: { A: [0, 4], B: [-3, 0], C: [3, 0], H: [0, 0] }, segs: ['AB', 'BC', 'CA'] };
 *   draw(G, { labs: { AB: '5', BC: { v: '6', dim: true } }, alt: '…' })                         // 問題の図
 *   draw(G, { …, help: ['AH'], tri: ['BH', 'AH', 'AB'] })                                       // 直角三角形 ABH に色がつく（青・緑・だいだい）
 *   draw(G, { …, tri: ['BH', 'AH', 'AB'], focus: true })                                        // その三角形だけが、大きく抜き出される
 *
 * 線の id は、両はしの名前から作る。だから、同じ辺は、図が変わってもなめらかに動く（抜き出されるときも、もとの場所から大きくなる）。
 * 色は共通の部品（kit/pythag.ts）と同じ：直角をはさむ2辺が 青・緑、斜辺が だいだい。 */
import { centroid, dirOf, dist, mid, polar, type P2 } from '../../figure/geom.ts';
import { ang, arc, circ, dim, labelOf, labelRect, poly, seg, transform, txt, type El, type Scene, type Tr } from '../../figure/scene.ts';
import { fitFn } from '../../figure/anglefig.ts';
import type { Pen } from '../../math/m.ts';

export const FW = 343;
export interface LabS {
  v: string;
  pen?: Pen;
  hot?: boolean;
  o?: number;
  /** ふくらんだ点線（寸法）で、外がわに書く。数なら、ふくらみの大きさ（負なら反対がわ） */
  dim?: boolean | number;
  size?: number;
}
export interface AngL {
  /** 'ABC'：真ん中が頂点 */
  a: string;
  v?: string;
  right?: boolean;
  pen?: Pen;
  n?: number;
  o?: number;
  hot?: boolean;
}
export interface SegS {
  s: string;
  pen?: Pen;
  w?: number;
  dash?: boolean;
  o?: number;
  tick?: number;
  hot?: boolean;
}
export interface CircS {
  c: string;
  r: number;
  pen?: Pen;
  o?: number;
  fill?: number;
  dash?: boolean;
  id?: string;
}
export interface Geo {
  P: Record<string, P2>;
  segs: readonly (string | SegS)[];
  circs?: readonly CircS[];
  h?: number;
  /** 図に入れる範囲をきめる点（省くと、ぜんぶの点と円） */
  fit?: readonly P2[];
  /** 名前を書く点（省くと、見えている線のはしの点。'-' なら、どれも書かない） */
  names?: string;
  /** 点の名前のかわりに書く文字（O2 → O′ など） */
  as?: Record<string, string>;
  /** いちばん下にしく部品（方眼など） */
  back?: (f: (p: P2) => P2, k: number) => El[];
  /** 文字がよける線（軸など。back で自分でかいたもの） */
  lines?: readonly (readonly [P2, P2])[];
  /** まわりの余白 */
  box?: { x0?: number; y0?: number; x1?: number; y1?: number };
}
export interface Look {
  alt?: string;
  labs?: Record<string, string | LabS | null | undefined>;
  /** 補助線（だいだいの点線） */
  help?: readonly string[];
  /** 線の見た目を変える・線を足す */
  more?: readonly (string | SegS)[];
  /** 直角三角形：[直角をはさむ辺, もう1つ, 斜辺] */
  tri?: readonly [string, string, string];
  pens?: readonly [Pen, Pen, Pen];
  /** tri だけを抜き出して大きく見せる */
  focus?: boolean;
  /** 塗る図形（点の名前をならべる） */
  fills?: readonly { p: string; pen?: Pen; fill?: number; id?: string; line?: boolean; o?: number; hot?: boolean }[];
  angs?: readonly AngL[];
  /** 長さが等しい印 */
  tick?: Record<string, number>;
  /** かくす線・点 */
  hide?: readonly string[];
  /** 色のついていない線をうすくする */
  dim?: boolean;
  names?: string;
  extra?: (f: (p: P2) => P2, k: number) => El[];
  circs?: readonly CircS[];
  h?: number;
}
/** 分数の寸法は、たてに長いので、下の余白をふやす */
export const tall = (s: string): number => (s.includes('[') ? 16 : 0);
/** まだわからない長さの「？」 */
export const qm = (v: string): string => v.replace(/^\?/, '"？"');
/** 'AO2' → ['A', 'O2'] */
export const pts = (s: string): string[] => s.match(/[A-Z][0-9′]*/g) ?? [];
export const key = (s: string): string => pts(s).sort().join('');

type Rect = { x0: number; y0: number; x1: number; y1: number };
/** 線分が四角の中を通る長さ（px） */
function cut(a: P2, b: P2, r: Rect): number {
  /* はなれている線は、すぐに 0 とわかる */
  if (Math.max(a[0], b[0]) < r.x0 || Math.min(a[0], b[0]) > r.x1 || Math.max(a[1], b[1]) < r.y0 || Math.min(a[1], b[1]) > r.y1) return 0;
  let t0 = 0,
    t1 = 1;
  const d = [b[0] - a[0], b[1] - a[1]];
  for (const [p, q] of [
    [-d[0], a[0] - r.x0],
    [d[0], r.x1 - a[0]],
    [-d[1], a[1] - r.y0],
    [d[1], r.y1 - a[1]],
  ]) {
    if (Math.abs(p) < 1e-9) {
      if (q < 0) return 0;
    } else if (p < 0) t0 = Math.max(t0, q / p);
    else t1 = Math.min(t1, q / p);
  }
  return t1 > t0 ? (t1 - t0) * Math.hypot(d[0], d[1]) : 0;
}
const over = (a: Rect, b: Rect): number => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

/** 文字の置き場所をえらぶ道具。いちばんじゃまにならない候補に置く */
class Placer {
  rects: Rect[] = [];
  lines: [P2, P2][] = [];
  T: Tr;
  h: number;
  constructor(h: number) {
    this.h = h;
    this.T = transform({ view: { x0: 0, y0: 0, x1: FW, y1: h }, pad: [0, 0, 0, 0], h, els: [], alt: '' }, FW, h);
  }
  line(a: P2, b: P2): void {
    this.lines.push([[a[0], this.h - a[1]], [b[0], this.h - b[1]]]);
  }
  /* 同じ文字の大きさは、1回だけ計算して使い回す（候補が多いので、毎回計算すると、スマホで重くなる） */
  sizes = new Map<string, Rect>();
  rect(e: El): Rect {
    if (e.k !== 'txt') return labelRect(labelOf(e, this.T)!);
    const id = `${e.v}|${e.size ?? 15}|${e.anchor ?? 'c'}`;
    let r = this.sizes.get(id);
    if (!r) this.sizes.set(id, (r = labelRect(labelOf({ ...e, p: [0, 0], dx: 0, dy: 0 }, this.T)!)));
    const x = e.p[0] + (e.dx ?? 0),
      y = (e.dy ?? 0) - e.p[1];
    return { x0: r.x0 + x, y0: r.y0 + y, x1: r.x1 + x, y1: r.y1 + y };
  }
  /** 点 p と q の間に、線があるか */
  crosses(p: P2, q: P2): boolean {
    const sd = (a: P2, b: P2, c: P2): number => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const [u, v]: P2[] = [[p[0], this.h - p[1]], [q[0], this.h - q[1]]];
    return this.lines.some(([a, b]) => sd(a, b, u) * sd(a, b, v) < 0 && sd(u, v, a) * sd(u, v, b) < 0);
  }
  put(cands: readonly { e: El; c: number }[]): El {
    let best = cands[0].e,
      bc = Infinity;
    for (const { e, c } of cands) {
      const r = this.rect(e);
      const g: Rect = { x0: r.x0 - 1.5, y0: r.y0 + 1, x1: r.x1 + 1.5, y1: r.y1 - 1 };
      let s = c + 40 * (Math.max(0, 3 - r.x0) + Math.max(0, r.x1 - FW + 3) + Math.max(0, 1 - r.y0) + Math.max(0, r.y1 - this.h + 1));
      for (const q of this.rects) s += 2 * over(g, q);
      for (const [a, b] of this.lines) {
        const l = cut(a, b, g);
        if (l) s += 14 + 3 * l;
      }
      if (s < bc) [bc, best] = [s, e];
    }
    this.rects.push(this.rect(best));
    return best;
  }
}

/** 図をつくる */
export function draw(g: Geo, o: Look): Scene {
  const h = o.h ?? g.h ?? 220;
  const tp = o.tri ? [...new Set(o.tri.flatMap(pts))] : [];
  const focus = !!o.focus && tp.length === 3;
  const circs = focus ? [] : [...(g.circs ?? []), ...(o.circs ?? [])];
  const all = focus ? tp.map((n) => g.P[n]) : (g.fit ?? [...Object.values(g.P), ...circs.flatMap((c) => [0, 90, 180, 270].map((d) => polar(g.P[c.c], c.r, d)))]);
  const bx = focus ? { x0: 74, y0: 50, x1: 269, y1: h - 30 } : { x0: g.box?.x0 ?? 34, y0: g.box?.y0 ?? 28, x1: g.box?.x1 ?? 309, y1: h - (g.box?.y1 ?? 26) };
  const f = fitFn(all, bx);
  const k = dist(f([0, 0]), f([1, 0]));
  const P = Object.fromEntries(Object.entries(g.P).map(([n, p]) => [n, f(p)])) as Record<string, P2>;
  const els: El[] = [],
    top: El[] = [];
  const pl = new Placer(h);
  const hide = new Set((o.hide ?? []).map(key));
  const pens = o.pens ?? ['a', 'c', 'b'];
  const triKey = new Map((o.tri ?? []).map((s, i) => [key(s), pens[i]]));

  if (g.back && !focus) {
    els.push(...g.back(f, k));
    for (const e of els) if (e.k === 'txt' && !e.id.startsWith('t_')) pl.rects.push(pl.rect(e));
  }
  if (!focus) for (const [a, b] of g.lines ?? []) pl.line(f(a), f(b));
  for (const x of o.fills ?? []) {
    if (focus) continue;
    els.push(poly(x.id ?? `f${key(x.p)}`, pts(x.p).map((n) => P[n]), { pen: x.pen ?? 'b', fill: x.fill ?? 0.16, line: x.line ?? false, ...(x.o ? { o: x.o } : {}), ...(x.hot ? { hot: true } : {}), enter: 'fade' }));
  }
  if (o.tri) els.push(poly('ftri', tp.sort().map((n) => P[n]), { pen: 'b', fill: focus ? 0.1 : 0.16, line: false, enter: 'fade' }));
  circs.forEach((c, i) => {
    els.push(circ(c.id ?? `c${c.c}${i}`, P[c.c], c.r * k, { w: 2, ...(c.pen ? { pen: c.pen } : {}), ...(c.fill ? { fill: c.fill } : {}), ...(c.dash ? { dash: true } : {}), o: c.o ?? (o.dim ? 0.45 : 1), enter: 'fade' }));
    for (let d = 0; d < 360; d += 10) pl.line(polar(P[c.c], c.r * k, d), polar(P[c.c], c.r * k, d + 10));
  });
  /* 線。あとから書いたもの（more）が、同じ線の見た目を上書きする */
  const axes = pl.lines.length;
  const segs = new Map<string, SegS>();
  for (const s of [...g.segs, ...(o.help ?? []).map((s): SegS => ({ s, pen: 'b', dash: true, w: 2.2 })), ...(o.more ?? [])]) {
    const x = typeof s === 'string' ? { s } : s;
    segs.set(key(x.s), { ...segs.get(key(x.s)), ...x });
  }
  for (const s of o.tri ?? []) segs.set(key(s), { ...segs.get(key(s)), s, pen: triKey.get(key(s)), w: 3.4, dash: false, o: 1 });
  const shown = new Set<string>();
  for (const [id, s] of segs) {
    if (hide.has(id) || (focus && !triKey.has(id))) continue;
    const [a, b] = pts(s.s);
    /* 抜き出した三角形では、等しい印は意味が無く、長さの字にかかるので消す */
    const t = focus ? 0 : (o.tick?.[s.s] ?? o.tick?.[id] ?? s.tick);
    const dimmed = o.dim && !triKey.has(id) && !s.pen;
    (triKey.has(id) ? top : els).push(seg(`s${id}`, P[a], P[b], { w: s.w ?? 2.4, ...(s.pen ? { pen: s.pen } : {}), ...(s.dash ? { dash: true } : {}), ...(s.hot ? { hot: true } : {}), ...(t ? { tick: t } : {}), o: s.o ?? (dimmed ? 0.35 : 1) }));
    pl.line(P[a], P[b]);
    shown.add(a);
    shown.add(b);
  }
  els.push(...top);
  /* 角 */
  const angs = [...(o.angs ?? [])];
  if (o.tri) {
    const c = pts(o.tri[0]).find((n) => pts(o.tri![1]).includes(n))!;
    const u = pts(o.tri[0]).find((n) => n !== c)!,
      v = pts(o.tri[1]).find((n) => n !== c)!;
    if (!angs.some((x) => x.right && pts(x.a)[1] === c && key(x.a) === key(u + c + v))) angs.push({ a: u + c + v, right: true });
  }
  const lateAng: El[] = [];
  for (const x of angs) {
    const [a, c, b] = pts(x.a);
    if (focus && ![a, c, b].every((n) => tp.includes(n))) continue;
    const id = `g${c}${key(a + b)}`;
    const short = Math.min(dist(P[a], P[c]), dist(P[b], P[c]));
    const look = { ...(x.pen ? { pen: x.pen } : {}), ...(x.o ? { o: x.o } : {}), ...(x.hot ? { hot: true } : {}), enter: 'fade' as const };
    if (x.right) {
      const r = Math.min(11, short * 0.35);
      els.push(ang(id, P[a], P[c], P[b], { right: true, r, w: 1.8, ...look }));
      const m = polar(P[c], r * 0.75, dirOf(P[c], mid(polar(P[c], 9, dirOf(P[c], P[a])), polar(P[c], 9, dirOf(P[c], P[b])))));
      pl.rects.push({ x0: m[0] - 6, x1: m[0] + 6, y0: h - m[1] - 6, y1: h - m[1] + 6 });
    } else {
      const d = Math.abs(((dirOf(P[c], P[a]) - dirOf(P[c], P[b]) + 540) % 360) - 180);
      const r = Math.min(short * 0.5, d < 40 ? 24 : 17);
      els.push(ang(id, P[a], P[c], P[b], { r, n: x.n ?? 1, w: 1.8, fill: 0.14, ...look }));
      if (x.v) {
        const da = dirOf(P[c], P[a]),
          db = dirOf(P[c], P[b]);
        const bis = da + (((db - da + 540) % 360) - 180) / 2;
        lateAng.push(
          pl.put(
            [0, 5, 10, 18, 26].flatMap((q) => [0, -8, 8].map((t) => ({ e: txt(`${id}t`, polar(P[c], r + (d < 40 ? 16 : 13) + q, bis + t), x.v!, { size: 13, ...(x.pen ? { pen: x.pen } : {}), ...(x.o ? { o: x.o } : {}), enter: 'fade' }), c: q * 0.8 + Math.abs(t) * 0.5 }))),
          ),
        );
      }
    }
  }
  els.push(...lateAng);
  /* 辺の長さ。図形の真ん中から見て、外がわを先にためす */
  const used = focus ? tp.map((n) => P[n]) : [...shown].map((n) => P[n]);
  const G = centroid(used);
  const labs = Object.entries(o.labs ?? {}).flatMap(([s, l]) => (l ? [[s, typeof l === 'string' ? { v: qm(l) } : { ...l, v: qm(l.v) }] as [string, LabS]] : [])).filter((x) => x[1].v);
  labs.sort((x, y) => Number(!!y[1].dim) - Number(!!x[1].dim));
  for (const [s, l] of labs) {
    const [a, b] = pts(s).map((n) => P[n]);
    if (focus && !(pts(s).every((n) => tp.includes(n)))) continue;
    const pen = l.pen ?? triKey.get(key(s)) ?? segs.get(key(s))?.pen;
    const lk = { ...(pen ? { pen } : {}), ...(l.hot ? { hot: true } : {}), ...(l.o ? { o: l.o } : {}) };
    const left = (b[0] - a[0]) * (G[1] - a[1]) - (b[1] - a[1]) * (G[0] - a[0]) > 0;
    if (l.dim && !focus) {
      const off = (typeof l.dim === 'number' ? l.dim : 24) * (left ? -1 : 1);
      const e = dim(`l${key(s)}`, a, b, l.v, { off, size: l.size ?? 15, ...lk });
      els.push(e);
      pl.rects.push(pl.rect(e));
      continue;
    }
    const size = l.size ?? (focus ? 18 : 16);
    const L = dist(a, b) || 1,
      n: P2 = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
    const r0 = pl.rect(txt('x', [100, 100], l.v, { size }));
    const w = (r0.x1 - r0.x0) / 2,
      hh = (r0.y1 - r0.y0) / 2;
    const base = Math.abs(n[0]) * w + Math.abs(n[1]) * hh * 0.82 + 5.5;
    const cands: { e: El; c: number }[] = [];
    for (const side of left ? [-1, 1] : [1, -1])
      for (const [t, ct] of [
        [0.5, 0],
        [0.42, 3],
        [0.58, 3],
        [0.34, 7],
        [0.66, 7],
        [0.26, 12],
        [0.74, 12],
      ])
        for (const q of [0, -1.5, 4, 10]) {
          const at = (r: number): P2 => [a[0] + (b[0] - a[0]) * t + n[0] * side * r, a[1] + (b[1] - a[1]) * t + n[1] * side * r];
          /* 自分の線との間に、ほかの線があると、その線の長さに見えてしまう */
          const far = pl.crosses(at(2), at(base + q)) ? 60 : 0;
          cands.push({ e: txt(`l${key(s)}`, at(base + q), l.v, { size, bold: true, ...lk }), c: ct + Math.abs(q) * 0.9 + (side === (left ? -1 : 1) ? 0 : 9) + far });
        }
    els.push(pl.put(cands));
  }
  /* 点の名前 */
  const nm = o.names ?? g.names;
  for (const n of nm === '-' ? [] : focus ? tp : nm ? pts(nm) : [...shown]) {
    if (!P[n] || hide.has(n)) continue;
    const away = dirOf(G, P[n]);
    const cands: { e: El; c: number }[] = [];
    /* 真ん中の点（対角線の交点など）は、まわりに線が多いので、少しはなす */
    const q0 = dist(G, P[n]) < 1 ? 17 : 12;
    for (let i = 0; i < 16; i++) {
      const d = i * 22.5,
        df = Math.abs(((d - away + 540) % 360) - 180);
      for (const q of [q0, q0 + 4]) cands.push({ e: txt(`n${n}`, polar(P[n], q, d), g.as?.[n] ?? n, { size: 15, enter: 'fade' }), c: df * 0.09 + (q - q0) });
    }
    els.push(pl.put(cands));
  }
  if (o.extra && !focus) els.push(...o.extra(f, k));
  /* 目もりの数字（id が t_ で始まる）は、ほかの文字と重なるものを消す */
  const keep = els.filter((e) => {
    if (e.k !== 'txt' || !e.id.startsWith('t_')) return true;
    if (e.id === 't_o' && els.some((x) => x.id === 'nO')) return false;
    const r = pl.rect(e);
    return !pl.rects.some((q) => over(r, q) > 0) && !pl.lines.slice(axes).some(([a, b]) => cut(a, b, r) > 3);
  });
  return { view: { x0: 0, y0: 0, x1: FW, y1: h }, pad: [0, 0, 0, 0], h, alt: o.alt ?? '', els: keep };
}

/** 弧の点線（作図のコンパスなど） */
export const arcEl = (id: string, c: P2, r: number, a0: number, a1: number, pen: Pen = 'b'): El => arc(id, c, r, a0, a1, { pen, w: 2, dash: true });
