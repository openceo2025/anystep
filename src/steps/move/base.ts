/* この単元のどの型も使うもの：型ごとの部品（Sub）の形、方眼の図をかく台（Sheet）、動かし方、ことば。
 *
 * 色のきまり（図・式・文で、いつも同じ）
 *   もとの図形：青 a　／　動かしたあとの図形：赤 e　／　2回動かすときの、とちゅうの図形：紫 d
 *   対称の軸・回転の中心：だいだい b　／　対応する点を結ぶ線・長さ・角の印：緑 c
 *
 * 座標は「ます」。中1のこの時期は、まだ座標を習っていないので、画面の言葉は「右へ 4、上へ 2」のように書く。 */
import { UserError } from '../../core/step.ts';
import { centroid, dist, dot, foot, reflect, rot, sub, unit, type P2 } from '../../figure/geom.ts';
import { ang, dotp, gridEl, poly, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, type StepOpt } from '../../kit/build.ts';
import type { Tools } from '../../kit/rng.ts';
import type { Ask, Kind, KitSolution, Quiz } from '../../kit/theme.ts';
import type { Vals } from '../../kit/vals.ts';
import { mWidth, mx } from '../../math/m.ts';

/** 1つの型（入力の型1つに、読む・図・解く、が1組） */
export interface Sub<T> {
  kind: Omit<Kind, 'preview'>;
  read: (v: Vals) => T;
  /** 問題の図（入力の画面で、打っている間に見せる） */
  fig: (p: T) => Scene;
  text: (p: T) => string;
  ask: (p: T) => Ask;
  start: (p: T) => string;
  solve: (p: T) => KitSolution;
  make: (t: Tools, lv: number) => Vals;
}

export type Seg2 = readonly [P2, P2];
export type Tw = (t: number) => Scene;
export const add2 = (a: P2, b: P2): P2 => [a[0] + b[0], a[1] + b[1]];
export const same = (a: P2, b: P2): boolean => dist(a, b) < 1e-6;
/** 小数のごみをとる（1.9999999 → 2）。ますに乗っているかを見るときに使う */
export const clean = (p: P2): P2 => [Math.round(p[0] * 1e6) / 1e6 + 0, Math.round(p[1] * 1e6) / 1e6 + 0];
export const onGrid = (p: P2): boolean => Number.isInteger(p[0]) && Number.isInteger(p[1]);
/** 多角形の辺 */
export const edges = (ps: readonly P2[]): Seg2[] => ps.map((p, i) => [p, ps[(i + 1) % ps.length]] as const);
/** 点の名前に ′ をつける */
export const pr = (n: string, k = 1): string => n + '′'.repeat(k);
/** 名前のならび → 図形の名前。3つなら △ABC、4つなら 四角形ABCD */
export const shapeN = (names: readonly string[]): string => (names.length === 3 ? `△${names.join('')}` : `四角形${names.join('')}`);

/* ---- 方眼の図をかく台 ---- */

/** 名前をつける点。from は図形のまん中（なるべく、その反対がわに名前を置く） */
export interface Nm {
  id: string;
  p: P2;
  v: string;
  from?: P2;
  /** 点の丸が大きいとき、名前をその分だけ遠ざける（px） */
  gap?: number;
}
interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
const PADX = 9,
  PADY = 7,
  MAXH = 216;
/** ますがこれより小さくなると、名前が読めない（px） */
const MIN_CELL = 14.5;

/** 線分の上の点を、4px おきにならべる（px の座標） */
const along = ([a, b]: Seg2, k: number): P2[] => {
  const n = Math.max(1, Math.ceil((dist(a, b) * k) / 4));
  return Array.from({ length: n + 1 }, (_, i): P2 => [(a[0] + ((b[0] - a[0]) * i) / n) * k, (a[1] + ((b[1] - a[1]) * i) / n) * k]);
};
/** 中心 o のまわりを q から deg だけ回る弧を、短い線分のならびにする（札や名前が弧をよけるために使う） */
export const arcSegs = (o: P2, q: P2, deg: number): Seg2[] => {
  const n = Math.max(2, Math.ceil(Math.abs(deg) / 10));
  return Array.from({ length: n }, (_, i): Seg2 => [rot(q, (deg * i) / n, o), rot(q, (deg * (i + 1)) / n, o)]);
};

export class Sheet {
  readonly box: Rect;
  /** 1ますの大きさ（px） */
  readonly k: number;
  private readonly rows: number;
  private readonly off = new Map<string, { p: P2; v: string; dx: number; dy: number; r: Rect; size: number }>();
  private readonly grid: boolean;

  /** fit に書いた点が、ぜんぶ入る大きさの方眼をつくる */
  constructor(fit: readonly P2[], o: { minW?: number; minH?: number; margin?: number; grid?: boolean } = {}) {
    const m = o.margin ?? 1;
    this.grid = o.grid !== false;
    const xs = fit.map((p) => p[0]),
      ys = fit.map((p) => p[1]);
    let x0 = Math.floor(Math.min(...xs) - m + 1e-6),
      x1 = Math.ceil(Math.max(...xs) + m - 1e-6),
      y0 = Math.floor(Math.min(...ys) - m + 1e-6),
      y1 = Math.ceil(Math.max(...ys) + m - 1e-6);
    /* たりない分を、両がわに同じくらいずつ足す */
    const grow = (a: number, b: number, n: number): [number, number] => {
      const d = Math.max(0, n - (b - a));
      return [a - Math.floor(d / 2), b + Math.ceil(d / 2)];
    };
    [x0, x1] = grow(x0, x1, o.minW ?? 12);
    [y0, y1] = grow(y0, y1, o.minH ?? 7);
    const wide = 343 - PADX * 2;
    this.k = Math.min(wide / (x1 - x0), MAXH / (y1 - y0));
    if (this.k < MIN_CELL) throw new UserError('図が大きすぎて、方眼に入りきりません。動かすますの数を、小さくしてください');
    [x0, x1] = grow(x0, x1, Math.floor(wide / this.k + 1e-6));
    this.box = { x0, y0, x1, y1 };
    this.rows = y1 - y0;
  }
  inside(p: P2, m = 0.5): boolean {
    const b = this.box;
    return p[0] >= b.x0 + m && p[0] <= b.x1 - m && p[1] >= b.y0 + m && p[1] <= b.y1 - m;
  }
  /** 点 p を通る、向き d の直線を、方眼のはしまでのばす */
  line(p: P2, d: P2, m = 0.25): Seg2 {
    const b = this.box;
    let lo = -1e9,
      hi = 1e9;
    for (const [v, u, a, c] of [
      [d[0], p[0], b.x0 + m, b.x1 - m],
      [d[1], p[1], b.y0 + m, b.y1 - m],
    ] as const) {
      if (Math.abs(v) < 1e-9) continue;
      const s = [(a - u) / v, (c - u) / v].sort((x, y) => x - y);
      lo = Math.max(lo, s[0]);
      hi = Math.min(hi, s[1]);
    }
    return [
      [p[0] + d[0] * lo, p[1] + d[1] * lo],
      [p[0] + d[0] * hi, p[1] + d[1] * hi],
    ];
  }
  /** 点の名前の置き場所を決める。線・ほかの点・ほかの名前に重ならない向きをさがす。
   *  soft は、できればよけたい線（ある手だけに出る点線の弧など）。
   *  free に書いた id の名前とは、重なってもよい（いっしょに出ることが無いもの） */
  place(items: readonly Nm[], segs: readonly Seg2[], o: { free?: readonly string[]; size?: number; dots?: readonly P2[]; soft?: readonly Seg2[] } = {}): this {
    const k = this.k,
      size = o.size ?? 15,
      free = new Set(o.free ?? []);
    const px = (p: P2): P2 => [p[0] * k, p[1] * k];
    const pts = segs.flatMap((s) => along(s, k)),
      soft = (o.soft ?? []).flatMap((s) => along(s, k));
    const dots = [...items.map((x) => x.p), ...(o.dots ?? [])].map(px);
    const b = this.box;
    for (const it of items) {
      const c = px(it.p),
        w = (mWidth(mx(it.v)) * size) / 2,
        h = size * 0.46;
      const want = it.from && !same(it.from, it.p) ? Math.atan2(it.p[1] - it.from[1], it.p[0] - it.from[0]) : Math.PI / 2;
      /* 線の上の点は、近くのものだけを調べる（名前の置き場所は、点から 60px より遠くならない） */
      const by = (q: P2): boolean => Math.abs(q[0] - c[0]) < 60 + w && Math.abs(q[1] - c[1]) < 60 + w;
      const close = pts.filter(by),
        arcs = soft.filter(by);
      let best = { s: -1e9, dx: 0, dy: 0, r: { x0: 0, y0: 0, x1: 0, y1: 0 } };
      for (const d of [6, 9, 13, 18].map((v) => v + (it.gap ?? 0)))
        for (let i = 0; i < 24; i++) {
          const a = (i * Math.PI) / 12,
            ux = Math.cos(a),
            uy = Math.sin(a);
          /* 名前の四角のはしが、点から d だけはなれる場所 */
          const reach = Math.min(Math.abs(ux) > 1e-6 ? w / Math.abs(ux) : 1e9, Math.abs(uy) > 1e-6 ? h / Math.abs(uy) : 1e9);
          const x = c[0] + ux * (d + reach),
            y = c[1] + uy * (d + reach);
          const r = { x0: x - w, y0: y - h, x1: x + w, y1: y + h };
          const gap = (q: P2): number => Math.hypot(Math.max(r.x0 - q[0], 0, q[0] - r.x1), Math.max(r.y0 - q[1], 0, q[1] - r.y1));
          let near = 6;
          for (const q of close) {
            const gx = Math.max(r.x0 - q[0], 0, q[0] - r.x1),
              gy = Math.max(r.y0 - q[1], 0, q[1] - r.y1);
            if (gx < near && gy < near) near = Math.min(near, Math.sqrt(gx * gx + gy * gy));
          }
          let s = near * 4 - (near < 1 ? 30 : 0) - (d - 6) * 0.9;
          if (arcs.some((q) => gap(q) < 1)) s -= 14;
          const off = Math.abs(((((a - want) * 180) / Math.PI + 540) % 360) - 180);
          s -= off * 0.045;
          for (const q of dots) if (dist(q, c) > 1 && gap(q) < 6) s -= 26;
          for (const [id, l] of this.off) {
            if (free.has(id)) continue;
            const ox = Math.min(r.x1, l.r.x1) - Math.max(r.x0, l.r.x0) + 3,
              oy = Math.min(r.y1, l.r.y1) - Math.max(r.y0, l.r.y0) + 2;
            if (ox > 0 && oy > 0) s -= 60 + ox * oy;
          }
          if (r.x0 < b.x0 * k - 5 || r.x1 > b.x1 * k + 5 || r.y0 < b.y0 * k - 4 || r.y1 > b.y1 * k + 4) s -= 90;
          if (s > best.s) best = { s, dx: x - c[0], dy: -(y - c[1]), r };
        }
      this.off.set(it.id, { p: it.p, v: it.v, dx: best.dx, dy: best.dy, r: best.r, size });
    }
    return this;
  }
  /** 長さや角の数の札を、点の名前にかからない所に置く。offs（px のずれ。下が正）を、前から順にためす。
   *  avoid の線には、なるべくかからないようにする */
  tag(id: string, p: P2, v: string, offs: readonly P2[], o: { pen?: Pen; size?: number; keep?: boolean; avoid?: readonly Seg2[] } = {}): El {
    const size = o.size ?? 14,
      w = (mWidth(mx(v)) * size) / 2 + 2,
      h = size * 0.5 + 1;
    const lines = (o.avoid ?? []).map((s) => along(s, this.k));
    let best = { s: 1e9, d: offs[0] };
    offs.forEach((d, i) => {
      const x = p[0] * this.k + d[0],
        y = p[1] * this.k - d[1];
      let s = i * 3;
      for (const l of this.off.values()) {
        const ox = Math.min(x + w, l.r.x1) - Math.max(x - w, l.r.x0),
          oy = Math.min(y + h, l.r.y1) - Math.max(y - h, l.r.y0);
        if (ox > 0 && oy > 0) s += 20 + ox * oy;
        if (l.v && Math.abs(l.p[0] * this.k - x) < w + 2 && Math.abs(l.p[1] * this.k - y) < h + 2) s += 25;
      }
      const b = this.box;
      if (x - w < b.x0 * this.k - 5 || x + w > b.x1 * this.k + 5 || y - h < b.y0 * this.k - 4 || y + h > b.y1 * this.k + 4) s += 500;
      for (const l of lines) if (l.some((q) => Math.abs(q[0] - x) < w && Math.abs(q[1] - y) < h)) s += 36;
      if (s < best.s) best = { s, d };
    });
    /* keep：つぎに置く札が、この札もよける（1つの図のために Sheet を作るときだけ使う） */
    if (o.keep) {
      const x = p[0] * this.k + best.d[0],
        y = p[1] * this.k - best.d[1];
      this.off.set(`#${id}`, { p: [1e6, 1e6], v: '', dx: 0, dy: 0, size, r: { x0: x - w, y0: y - h, x1: x + w, y1: y + h } });
    }
    return txt(id, p, v, { pen: o.pen ?? 'c', size, bold: true, box: true, dx: best.d[0], dy: best.d[1] });
  }
  /** 点の名前（place で場所を決めたもの） */
  lab(id: string, o: Partial<{ pen: Pen; o: number; hot: boolean; v: string }> = {}): El {
    const l = this.off.get(id);
    if (!l) throw new Error(`名前の場所が決まっていない：${id}`);
    return txt(`t${id}`, l.p, o.v ?? l.v, { dx: l.dx, dy: l.dy, size: l.size, bold: true, ...o });
  }
  labs(ids: readonly string[], o: Partial<{ pen: Pen; o: number; hot: boolean }> = {}): El[] {
    return ids.map((i) => this.lab(i, o));
  }
  /** 動いている点の名前。u = 0 で id の場所、1 で to の場所 */
  fly(id: string, to: string, p: P2, u: number, pen: Pen): El {
    const a = this.off.get(id)!,
      b = this.off.get(to)!;
    /* 回っている途中で、わくの外へ出ないようにする */
    const v = u < 0.5 ? a.v : b.v,
      w = (mWidth(mx(v)) * a.size) / 2,
      h = a.size * 0.5,
      B = this.box,
      k = this.k;
    const lim = (x: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, x));
    const dx = lim(p[0] * k + a.dx + (b.dx - a.dx) * u, B.x0 * k + w, B.x1 * k - w) - p[0] * k,
      dy = p[1] * k - lim(p[1] * k - a.dy - (b.dy - a.dy) * u, B.y0 * k + h, B.y1 * k - h);
    return txt(`m${id}`, p, v, { dx, dy, size: a.size, bold: true, pen });
  }
  scene(els: readonly (El | null | undefined | false)[], alt: string): Scene {
    const b = this.box;
    return {
      view: b,
      h: Math.round(this.rows * this.k) + PADY * 2,
      pad: [PADY, PADX, PADY, PADX],
      els: [...(this.grid ? [gridEl('grid', b, 1, 1)] : []), ...els.filter((e): e is El => !!e)],
      alt,
    };
  }
}

/* ---- 図の部品 ---- */

export const shape = (id: string, ps: readonly P2[], pen: Pen, o: { o?: number; hot?: boolean; fill?: number; dash?: boolean } = {}): El => poly(id, ps, { pen, fill: 0.2, w: 2.2, ...o });
/** 点線（対応する点を結ぶ線など） */
export const link = (id: string, a: P2, b: P2, o: Partial<{ pen: Pen; tick: number; par: number; hot: boolean; o: number; dash: boolean; w: number }> = {}): El => seg(id, a, b, { pen: 'c', w: 1.8, ...o });
/** 直角の印。頂点 o、2つの辺の向きの点 a・b */
export const square = (id: string, a: P2, o: P2, b: P2, pen: Pen = 'c'): El => ang(id, a, o, b, { right: true, r: 9, pen, w: 1.7 });
export const spot = (id: string, p: P2, pen: Pen = 'k', o: Partial<{ r: number; hot: boolean; hollow: boolean; o: number }> = {}): El => dotp(id, p, { pen, r: 4, ...o });

/* ---- 動かし方（t = 0〜1） ---- */

export type Path = (p: P2, t: number) => P2;
export const slideBy =
  (v: P2): Path =>
  (p, t) => [p[0] + v[0] * t, p[1] + v[1] * t];
export const turnBy =
  (o: P2, deg: number): Path =>
  (p, t) =>
    rot(p, deg * t, o);
/** 紙を折るように、軸 ab のまわりに半回転して見える動き。折り目からはなれた所ほど、手前にうき上がって少し大きく見える */
export const foldOver =
  (a: P2, b: P2, mid?: P2): Path =>
  (p, t) => {
    const f = foot(p, a, b),
      c = Math.cos(Math.PI * t),
      u = unit(sub(b, a)),
      d = dist(p, f);
    const s = mid ? dot(sub(f, foot(mid, a, b)), u) * Math.min(0.14, d * 0.03) * Math.sin(Math.PI * t) : 0;
    return [f[0] + (p[0] - f[0]) * c + u[0] * s, f[1] + (p[1] - f[1]) * c + u[1] * s];
  };
/** 図形が、道すじにそって動く図。もとの図形は base の中に残しておき、写しが動いていく */
export function moving(sh: Sheet, base: readonly El[], ps: readonly P2[], path: Path, from: readonly string[], to: readonly string[], alt: string, o: { pen?: Pen; id?: string; extra?: (t: number) => readonly El[] } = {}): Tw {
  const pen = o.pen ?? 'e';
  return (t) =>
    sh.scene(
      [
        ...base,
        ...(o.extra?.(t) ?? []),
        shape(o.id ?? 'img', ps.map((p) => path(p, t)), pen),
        ...ps.map((p, i) => sh.fly(from[i], to[i], path(p, t), t, pen)),
      ],
      alt,
    );
}
export const tw = (tween: Tw, ms = 1900): Pick<StepOpt, 'tween' | 'ms'> => ({ tween, ms });

/* ---- ことば ---- */

/** 数の書き方：1.5 のような半分もある */
export const n1 = (v: number): string => String(Math.round(v * 100) / 100).replace('-', '−');
/** 「右へ 4ます、上へ 2ます」。動かないほうは書かない。数と「ます」が行の終わりで分かれないように、1つの式にまとめる */
export function wayT(v: P2, pen?: Pen): string {
  const one = (n: number, a: string, b: string): string => (n === 0 ? '' : `${n > 0 ? a : b}へ ${pen ? `#${pen}{$${n1(Math.abs(n))}"ます"$}` : `$${n1(Math.abs(n))}"ます"$`}`);
  return [one(v[0], '右', '左'), one(v[1], '上', '下')].filter(Boolean).join('、');
}
/** ただの文字（題・読み上げに） */
export const wayP = (v: P2): string => wayT(v).replace(/[$"]/g, '').replace(/へ /g, 'へ');
export const dirT = (cw: boolean): string => (cw ? '時計回り' : '反時計回り');

/** 図の中の点からえらぶ問い。はじめの1つが正解。図に置く点（ア・イ・ウ…）と、問いを返す。
 *  点の記号は、左上から順につける（正解がいつもアにならないように、場所だけで決める） */
const KANA = ['ア', 'イ', 'ウ', 'エ'];
export interface Pick4 {
  nm: Nm[];
  els: (sh: Sheet) => El[];
  quiz: Quiz[];
}
export function pickPoint(sh: Sheet, q: string, ok: P2, ng: readonly (readonly [P2 | null | false, string])[], avoid: readonly P2[], segs: readonly Seg2[], free: readonly string[], good?: string): Pick4 {
  const far = Math.max(1.4, 30 / sh.k);
  const use: { p: P2; why: string }[] = [{ p: ok, why: '' }];
  for (const [p, w] of ng) {
    if (use.length > 3) break;
    if (!p || !sh.inside(p, 0.4) || use.some((u) => dist(u.p, p) < far) || avoid.some((u) => dist(u, p) < 0.3)) continue;
    use.push({ p, why: w });
  }
  const sorted = [...use].sort((a, b) => a.p[0] - b.p[0] || b.p[1] - a.p[1]);
  const kana = (u: { p: P2 }): string => KANA[sorted.findIndex((x) => x === u)];
  const nm = use.map((u): Nm => ({ id: `q${kana(u)}`, p: u.p, v: kana(u) }));
  if (use.length > 1) sh.place(nm, segs, { free, size: 14, dots: avoid });
  return {
    nm,
    els: (s) => (use.length > 1 ? nm.flatMap((x) => [spot(`d${x.id}`, x.p, 'g', { hollow: true }), s.lab(x.id, { pen: 'k' })]) : []),
    quiz: use.length > 1 ? choose(q, `図の ${kana(use[0])}`, use.slice(1).map((u) => [`図の ${kana(u)}`, u.why] as [string, string]), good) : [],
  };
}

/* ---- えらべる図形 ---- */

export const SHAPES: Record<string, { t: string; ps: P2[] }> = {
  r: { t: '直角三角形', ps: [[0, 3], [0, 0], [2, 0]] },
  s: { t: 'とがった三角形', ps: [[1, 3], [0, 0], [3, 1]] },
  o: { t: '横に広い三角形', ps: [[1, 2], [0, 0], [4, 0]] },
  q: { t: '四角形', ps: [[0, 3], [0, 0], [3, 0], [2, 2]] },
  t: { t: '台形', ps: [[1, 2], [0, 0], [4, 0], [2, 2]] },
};
export const SHAPE_OPT = { name: '図形', items: Object.entries(SHAPES).map(([v, s]) => ({ v, t: s.t })) };
export const shapeOf = (k: string): P2[] => {
  const s = SHAPES[k];
  if (!s) throw new UserError('図形をえらんでください');
  return s.ps;
};
export const NAMES = ['A', 'B', 'C', 'D'];
export const mids = centroid;
export const mirror = reflect;
