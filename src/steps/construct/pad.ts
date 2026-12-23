/* 作図の紙（Pad）。コンパスの針と鉛筆が動いて弧がのび、定規をあてて線が引かれる。画面には依存しない。
 *
 * 紙は 幅 343 × 高さ h。左下が (0, 0)、右が +x、上が +y。1 が画面の 1px になる。
 *
 *   const pad = new Pad(200, [ln('AB', A, B), pt('A', A), pt('B', B)], '線分 AB');   // もとの図
 *   b.start(行, { …, ...pad.show() });
 *   b.add(行, { …, ...pad.act([cut('a1', A, [P, Q], 'a')], { add: [pt('P', P), pt('Q', Q)] }) });   // コンパス
 *   b.add(行, { …, ...pad.act([rule('l', P, Q, 'e', true)]) });                                      // 定規
 *   pad.finish();     // さいごに1回。点の名前や角の数を、どの線にも重ならない所に置く
 *
 * 見え方のきまり：もとの図は黒。いまの手は濃く光る。前の手でかいた線は、消さずに、うすく残す（作図の線は消さない）。
 * 色のきまり：コンパスの「同じ幅」でかいた弧は、同じ色。答えの線は赤。 */
import { through } from '../../figure/anglefig.ts';
import { dirOf, dist, lerpP, mid, perp, polar, unit, type P2 } from '../../figure/geom.ts';
import { arc, circ, dotp, ease, poly, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { mWidth, mx, type Pen } from '../../math/m.ts';

export const W = 343;
export type { P2, Pen };

type Role = 'given' | 'work' | 'line' | 'ans' | 'mark' | 'temp';
interface Cand {
  p: P2;
  cost: number;
}
/** 文字の置き場所の候補。どれにするかは finish で決める */
interface Lab {
  at: P2;
  c: Cand[];
  w: number;
  h: number;
}
export interface It {
  el: El;
  role: Role;
  n: number;
  lab?: Lab;
}
export interface Shown {
  fig: Scene;
  tween?: (t: number) => Scene;
  ms?: number;
}

/* ---- 部品 ---- */

type LnO = { pen?: Pen; w?: number; dash?: boolean; tick?: number; o?: number; role?: Role; hot?: boolean; par?: number };
const it = (el: El, role: Role, lab?: Lab): It => ({ el, role, n: 0, ...(lab ? { lab } : {}) });
/** 線分 */
export const ln = (id: string, a: P2, b: P2, o: LnO = {}): It[] => {
  const { role = 'given', ...r } = o;
  return [it(seg(id, a, b, r), role)];
};
/** 等しい長さの印をつけた線分 */
export const eqs = (id: string, a: P2, b: P2, tick: number, pen: Pen, o: LnO = {}): It[] => ln(id, a, b, { tick, pen, w: 2.4, role: 'mark', ...o });
/** 紙の中いっぱいの直線 */
export const box = (h: number, m: number = 9): { x0: number; y0: number; x1: number; y1: number } => ({ x0: m, y0: m, x1: W - m, y1: h - m });
export const full = (a: P2, b: P2, h: number, m?: number): [P2, P2] => through(a, dirOf(a, b), box(h, m));
/** o から p の向きへ、紙のはしまでの半直線 */
export const ray = (o: P2, p: P2, h: number, m?: number): [P2, P2] => [o, full(o, p, h, m)[1]];

const lab = (at: P2, v: string, size: number, c: Cand[]): Lab => ({ at, c, w: mWidth(mx(v)) * size, h: size * 0.95 });
/** 名前の置き場所の候補（点のまわり）。dir は、できればこちらがわに、という向き（度） */
function around(p: P2, w: number, dir?: number, from: number = 12): Cand[] {
  const out: Cand[] = [];
  for (const d of [0, 3, 7, 12, 18])
    for (let a = 0; a < 360; a += 22.5) {
      /* 横長の文字は、横に置くとき、そのぶんはなす */
      const c = Math.cos((a * Math.PI) / 180),
        r = from + d + Math.max(0, w / 2 - 6) * Math.abs(c);
      const away = dir === undefined ? 0 : (1 - Math.cos(((a - dir) * Math.PI) / 180)) * 7;
      out.push({ p: polar(p, r, a), cost: d * 1.5 + away });
    }
  return out;
}
interface PtO {
  /** 点（●）をかかない */
  bare?: boolean;
  dir?: number;
  pen?: Pen;
  role?: Role;
  r?: number;
  /** 図の中の id（省くと名前） */
  id?: string;
  hot?: boolean;
}
/** 点と、その名前。name が空なら、点だけ */
export function pt(name: string, p: P2, o: PtO = {}): It[] {
  const role = o.role ?? 'mark',
    id = o.id ?? name,
    out: It[] = [];
  if (!o.bare) out.push(it(dotp(`p${id}`, p, { r: o.r ?? 3.6, ...(o.pen ? { pen: o.pen } : {}), ...(o.hot ? { hot: true } : {}) }), role));
  if (name) out.push(it(txt(`v${id}`, p, name, { size: 16, ...(o.pen ? { pen: o.pen } : {}) }), role, lab(p, name, 16, around(p, mWidth(mx(name)) * 16, o.dir))));
  return out;
}
/** 直線の名前（ℓ など）。直線のはし p のそばに置く */
export const nameAt = (v: string, p: P2, o: PtO = {}): It[] => pt(v, p, { bare: true, role: 'given', ...o });
interface AnO {
  v?: string;
  pen?: Pen;
  n?: number;
  right?: boolean;
  r?: number;
  role?: Role;
  fill?: number;
  big?: boolean;
  o?: number;
}
/** 角 aob の印と、大きさの文字 */
export function an(id: string, a: P2, o: P2, b: P2, q: AnO = {}): It[] {
  let a0 = dirOf(o, a),
    a1 = dirOf(o, b);
  let d = (((a1 - a0) % 360) + 360) % 360;
  if (d > 180 !== !!q.big) {
    a0 = a1;
    d = 360 - d;
  }
  a1 = a0 + d;
  const role = q.role ?? 'mark';
  const r = q.right ? 11 : (q.r ?? (d < 35 ? 34 : d < 70 ? 26 : 21));
  const pen = q.pen ? { pen: q.pen } : {};
  const op = q.o === undefined ? {} : { o: q.o };
  const out = [it({ k: 'ang', id: `g${id}`, c: o, a0, a1, r, ...(q.n ? { n: q.n } : {}), ...(q.right ? { right: true } : { fill: q.fill ?? 0.2 }), ...pen, ...op }, role)];
  if (q.v) {
    const m = (a0 + a1) / 2,
      size = 14.5,
      w = mWidth(mx(q.v)) * size;
    const c: Cand[] = [];
    const base = r + 8 + (Math.abs(Math.cos((m * Math.PI) / 180)) * w) / 2;
    for (let e = 0; e < 46; e += 4) for (const f of [0, 0.18, -0.18, 0.34, -0.34]) c.push({ p: polar(o, base + e, m + f * d), cost: e * 0.9 + Math.abs(f) * 14 });
    /* せまい角では、辺の外にも置けるようにする */
    if (d < 50) for (const s of [a0 - 16, a1 + 16, a0 - 26, a1 + 26]) for (const e of [4, 12, 20]) c.push({ p: polar(o, base + e, s), cost: 34 + e });
    out.push(it(txt(`t${id}`, o, q.v, { size, ...pen }), role, lab(o, q.v, size, c)));
  }
  return out;
}
/** 線分 ab のそばの文字（長さなど） */
export function by(id: string, a: P2, b: P2, v: string, o: { pen?: Pen; role?: Role; dir?: number; at?: number; size?: number } = {}): It[] {
  const size = o.size ?? 14.5,
    w = mWidth(mx(v)) * size,
    u = dirOf(a, b);
  const c: Cand[] = [];
  for (const k of [o.at ?? 0.5, 0.42, 0.58, 0.34, 0.66, 0.25, 0.75])
    for (const s of [90, -90])
      for (const e of [0, 4, 9]) {
        const dir = u + s,
          r = 10.5 + e + Math.max(0, (Math.abs(Math.cos((dir * Math.PI) / 180)) * w) / 2 - 3);
        const away = o.dir === undefined ? 0 : (1 - Math.cos(((dir - o.dir) * Math.PI) / 180)) * 9;
        c.push({ p: polar(lerpP(a, b, k), r, dir), cost: Math.abs(k - (o.at ?? 0.5)) * 26 + e * 1.4 + away });
      }
  return [it(txt(`s${id}`, mid(a, b), v, { size, ...(o.pen ? { pen: o.pen } : {}) }), o.role ?? 'mark', lab(mid(a, b), v, size, c))];
}
/** ぬった多角形（ひし形・三角形など、形に目をつけさせるとき） */
export const area = (id: string, ps: readonly P2[], pen: Pen, o: { fill?: number; line?: boolean; role?: Role } = {}): It[] => [
  it(poly(id, ps, { pen, fill: o.fill ?? 0.13, line: o.line ?? false, w: 2 }), o.role ?? 'mark'),
];
/** 円 */
export const cir = (id: string, c: P2, r: number, o: { pen?: Pen; w?: number; dash?: boolean; o?: number; role?: Role; fill?: number } = {}): It[] => {
  const { role = 'given', ...q } = o;
  return [it(circ(id, c, r, q), role)];
};
export const arcIt = (id: string, c: P2, r: number, a0: number, a1: number, o: { pen?: Pen; w?: number; dash?: boolean; o?: number; role?: Role } = {}): It[] => {
  const { role = 'given', ...q } = o;
  return [it(arc(id, c, r, a0, a1, q), role)];
};

/* ---- 手 ---- */

/** コンパスの1手。針 c、幅 r で、rs の範囲（度）だけ弧をかく。tip は、うでを見せる先 */
interface ArcS {
  k: 'arc';
  id: string;
  c: P2;
  r: number;
  rs: [number, number][];
  pen: Pen;
  tip: P2;
  ans?: boolean;
}
/** 定規の1手 */
interface RuleS {
  k: 'rule';
  id: string;
  a: P2;
  b: P2;
  pen?: Pen;
  /** ans 答えの線（赤く太い）、line あとの手でも使う線（うすくしすぎない）、work ふつうの作図の線 */
  look: 'ans' | 'line' | 'work';
  dash?: boolean;
}
/** コンパスの幅を、線分 ab に合わせる（かかない） */
interface MeasS {
  k: 'meas';
  a: P2;
  b: P2;
  pen: Pen;
}
export type Stroke = ArcS | RuleS | MeasS;

/** 針 c から、点 to のそばだけに弧をかく。どの点も c から同じきょりにあること */
export function cut(id: string, c: P2, to: readonly P2[], pen: Pen, wide: number = 17): Stroke {
  const r = dist(c, to[0]),
    half = (wide / r) * (180 / Math.PI);
  /* 近い点は、1本の弧にまとめる。はじめの点から、近いほうへ順に回る */
  const as: number[] = [];
  let last = dirOf(c, to[0]);
  as.push(last);
  for (const p of to.slice(1)) {
    let a = dirOf(c, p);
    while (a - last > 180) a -= 360;
    while (a - last < -180) a += 360;
    as.push(a);
    last = a;
  }
  const rs: [number, number][] = [];
  const s = as.length > 1 && as[1] < as[0] ? -1 : 1;
  for (const a of as) {
    const q: [number, number] = [a - s * half, a + s * half],
      l = rs[rs.length - 1];
    if (l && s * (q[0] - l[1]) < 4) l[1] = q[1];
    else rs.push(q);
  }
  return { k: 'arc', id, c, r, rs, pen, tip: to[0] };
}
/** 針 c から、p1 → p2 まで、つづけて弧をかく */
export function sweep(id: string, c: P2, p1: P2, p2: P2, pen: Pen, more: number = 12): Stroke {
  const s = cut(id, c, [p1, p2], pen, more) as ArcS;
  return { ...s, rs: [[s.rs[0][0], s.rs[s.rs.length - 1][1]] as [number, number]] };
}
/** 円をぜんぶかく */
export const round = (id: string, c: P2, tip: P2, pen: Pen, ans: boolean = false): Stroke => {
  const a = dirOf(c, tip);
  return { k: 'arc', id, c, r: dist(c, tip), rs: [[a, a + 360]], pen, tip, ans };
};
export const rule = (id: string, a: P2, b: P2, pen: Pen, look: RuleS['look'] = 'work', dash?: boolean): Stroke => ({ k: 'rule', id, a, b, pen, look, ...(dash ? { dash } : {}) });
export const meas = (a: P2, b: P2, pen: Pen): Stroke => ({ k: 'meas', a, b, pen });

/** 1手でかいた弧や線の、できあがりの部品 */
function strokeEls(s: Stroke): It[] {
  if (s.k === 'meas') return [];
  if (s.k === 'rule') return [it(seg(s.id, s.a, s.b, { ...(s.pen ? { pen: s.pen } : {}), w: s.look === 'ans' ? 3 : 2, ...(s.dash ? { dash: true } : {}) }), s.look === 'ans' ? 'ans' : s.look === 'line' ? 'line' : 'work')];
  const w = s.ans ? 3 : 2.2;
  if (Math.abs(s.rs[0][1] - s.rs[0][0]) > 359) return [it(circ(`${s.id}0`, s.c, s.r, { pen: s.pen, w }), s.ans ? 'ans' : 'work')];
  return s.rs.map(([a, b], i) => it(arc(`${s.id}${i}`, s.c, s.r, Math.min(a, b), Math.max(a, b), { pen: s.pen, w }), s.ans ? 'ans' : 'work'));
}

/** 弧をかいている途中（u = 0〜1）。かけた範囲と、鉛筆の向き */
function arcAt(s: ArcS, u: number): { done: [number, number][]; a: number } {
  const parts: { a: number; b: number; on: boolean; len: number }[] = [];
  s.rs.forEach((r, i) => {
    /* 弧と弧の間は、鉛筆を浮かせて、早めに動く */
    if (i) parts.push({ a: s.rs[i - 1][1], b: r[0], on: false, len: Math.min(40, Math.abs(r[0] - s.rs[i - 1][1]) * 0.35) });
    parts.push({ a: r[0], b: r[1], on: true, len: Math.max(12, Math.abs(r[1] - r[0])) });
  });
  const all = parts.reduce((x, p) => x + p.len, 0);
  let left = u * all;
  const done: [number, number][] = [];
  for (const p of parts) {
    const k = p.len ? Math.min(1, left / p.len) : 1,
      a = p.a + (p.b - p.a) * k;
    if (p.on) done.push([p.a, a]);
    if (left <= p.len) return { done, a };
    left -= p.len;
  }
  return { done, a: s.rs[s.rs.length - 1][1] };
}

/** コンパスの絵：針の足と、鉛筆の足。side は、つまみを、うでのどちらがわに出すか（1 か −1。途中では、その間の数） */
function compass(c: P2, p: P2, pen: Pen, side: number, o: number): El[] {
  const r = dist(c, p),
    m = mid(c, p),
    q = perp(unit([p[0] - c[0], p[1] - c[1]])),
    k = Math.sqrt(14 * r + 196) * side;
  const top: P2 = [m[0] + q[0] * k, m[1] + q[1] * k],
    v = unit([top[0] - m[0] || 1e-6, top[1] - m[1]]);
  return [
    seg('zw', c, p, { pen, w: 1.2, dash: true, o: o * 0.8 }),
    seg('zn', c, top, { pen: 'g', w: 3.4, o }),
    seg('zp', lerpP(p, top, 0.24), top, { pen: 'g', w: 3.4, o }),
    seg('zt', p, lerpP(p, top, 0.24), { pen, w: 4, o }),
    seg('zk', top, [top[0] + v[0] * 9, top[1] + v[1] * 9], { pen: 'g', w: 4, o }),
    dotp('zh', top, { pen: 'g', r: 5, o }),
    dotp('zc', c, { pen, r: 4.6, o }),
  ];
}
/** つまみを出すがわ：紙の中に入って、なるべく上に来るほう */
function sideOf(c: P2, p: P2, h: number): 1 | -1 {
  const q = perp(unit([p[0] - c[0], p[1] - c[1]])),
    m = mid(c, p),
    k = Math.sqrt(14 * dist(c, p) + 196) + 9;
  const bad = (s: number): number => {
    const y = m[1] + q[1] * k * s,
      x = m[0] + q[0] * k * s;
    return Math.max(0, y - h + 4) * 3 + Math.max(0, 4 - y) + Math.max(0, x - W + 4) + Math.max(0, 4 - x) - s * q[1] * 6;
  };
  return bad(1) <= bad(-1) ? 1 : -1;
}
/** 定規の絵（目もりは無い）と、鉛筆 */
function ruler(a: P2, b: P2, k: number, pen: Pen | undefined, o: number, draw: boolean): El[] {
  const u = unit([b[0] - a[0], b[1] - a[1]]);
  /* 線の下がわに置く（たての線なら右がわ） */
  let n: P2 = [u[1], -u[0]];
  if (n[1] > 0.02 || (Math.abs(n[1]) <= 0.02 && n[0] < 0)) n = [-n[0], -n[1]];
  const q = (p: P2, s: number, d: number): P2 => [p[0] + u[0] * s + n[0] * d, p[1] + u[1] * s + n[1] * d];
  const t = lerpP(a, b, k);
  const out: El[] = [poly('zr', [q(a, -14, 1.5), q(b, 14, 1.5), q(b, 14, 21), q(a, -14, 21)], { pen: 'g', fill: 0.16, w: 1.2, o })];
  if (draw) out.push(seg('zq', t, [t[0] + 8, t[1] + 20], { pen: pen ?? 'k', w: 4.4, o }), dotp('zd', t, { pen: pen ?? 'k', r: 3, o }));
  return out;
}

export interface ActO {
  /** ふえる点・印 */
  add?: readonly It[][];
  /** この手の間だけ見せるもの */
  temp?: readonly It[][];
  /** 消すもの（id のはじめの文字で。作図の線は消さない。説明の印だけ） */
  hide?: readonly string[];
  alt?: string;
  /** コンパスの針と幅を、かいたあとも見せるか（省くと見せる） */
  arm?: boolean;
  ms?: number;
}
const clamp = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
const mixA = (a: number, b: number, t: number): number => a + ((((b - a) % 360) + 540) % 360 - 180) * t;
const LAYER = (i: It): number => (i.el.k === 'txt' ? 9 : i.el.k === 'dot' ? 8 : i.role === 'temp' ? 7 : i.el.k === 'poly' ? 0 : i.role === 'given' ? 1 : i.role === 'work' ? 2 : i.role === 'line' ? 3 : i.role === 'ans' ? 5 : 4);

export class Pad {
  private items: It[] = [];
  /** 一度でも出たもの（文字の置き場所を決めるとき、あとで出る線もよける） */
  private seen = new Map<string, It>();
  private scenes: Scene[] = [];
  private pos = new Map<string, P2>();
  private n = 0;
  private last: Scene | null = null;
  private comp: { c: P2; p: P2; s: number } | null = null;
  private avoid: P2[] = [];

  readonly h: number;
  private alt: string;

  constructor(h: number, its: readonly It[][], alt: string) {
    this.h = h;
    this.alt = alt;
    this.put(its.flat().map((x) => (x.role === 'mark' ? { ...x, role: 'given' as Role } : x)));
  }
  private put(its: readonly It[]): void {
    for (const x0 of its) {
      const x = { ...x0, n: this.n };
      this.seen.set(x.el.id, x);
      const i = this.items.findIndex((y) => y.el.id === x.el.id);
      if (i >= 0) this.items[i] = x;
      else this.items.push(x);
    }
  }
  private look(x: It): El {
    const now = x.n === this.n && this.n > 0;
    const e = { ...x.el } as El & { w?: number };
    if (now) {
      if (x.role === 'work' || x.role === 'line' || x.role === 'ans') e.hot = true;
      return e;
    }
    e.hot = false;
    if (x.role === 'work') {
      e.o = 0.5;
      e.w = 1.6;
    } else if (x.role === 'line') {
      e.o = 0.75;
      e.w = 1.8;
    }
    return e;
  }
  private scene(els: El[], alt: string): Scene {
    return { view: { x0: 0, y0: 0, x1: W, y1: this.h }, h: this.h, pad: [0, 0, 0, 0], els, alt };
  }
  private rest(): El[] {
    return this.items
      .map((x, i) => ({ x, i }))
      .sort((p, q) => LAYER(p.x) - LAYER(q.x) || p.i - q.i)
      .map(({ x }) => this.look(x));
  }
  /** もとの図・印だけがふえる手 */
  show(o: ActO = {}): Shown {
    if (this.last || o.add || o.temp) return this.act([], o);
    const s = this.scene(this.rest(), o.alt ?? this.alt);
    this.scenes.push(s);
    this.last = s;
    return { fig: s };
  }
  /** コンパス・定規の手（いくつか続けてもよい）。前の図からの動きもつくる */
  act(strokes: readonly Stroke[], o: ActO = {}): Shown {
    const prev = this.last;
    this.n++;
    const gone = (id: string): boolean => (o.hide ?? []).some((h) => id === h || (h.endsWith('*') && id.startsWith(h.slice(0, -1))));
    this.items = this.items.filter((x) => x.role !== 'temp' && !gone(x.el.id));
    const old = new Set(this.items.map((x) => x.el.id));
    const drawn = strokes.flatMap(strokeEls);
    this.put(drawn);
    const adds = (o.add ?? []).flat();
    this.put(adds);
    const temps: It[] = (o.temp ?? []).flat().map((x) => ({ ...x, role: 'temp' as Role }));
    if (o.arm !== false)
      strokes.forEach((s, i) => {
        if (s.k !== 'arc') return;
        temps.push(it(seg(`zz${i}`, s.c, s.tip, { pen: s.pen, w: 1.3, dash: true }), 'temp'), it(dotp(`zy${i}`, s.c, { pen: s.pen, r: 4.8 }), 'temp'));
      });
    this.put(temps);
    if (o.alt) this.alt = o.alt;
    const fig = this.scene(this.rest(), this.alt);
    this.scenes.push(fig);
    this.last = fig;
    if (!strokes.length || !prev) return { fig };

    /* 動き：コンパス（または定規）が動く時間を、手ごとに分ける */
    const before = this.comp;
    const segs = strokes.map((s) => (s.k === 'arc' ? { go: 0.9, draw: Math.abs(s.rs[0][1] - s.rs[0][0]) > 300 ? 2 : s.rs.length > 1 ? 1.7 : 1.1 } : s.k === 'meas' ? { go: 1.1, draw: 0.35 } : { go: 0.55, draw: 1.1 }));
    const all = segs.reduce((a, x) => a + x.go + x.draw, 0);
    const H = this.h;
    const sides = strokes.map((s) => (s.k === 'arc' ? sideOf(s.c, polar(s.c, s.r, (s.rs[0][0] + s.rs[s.rs.length - 1][1]) / 2), H) : s.k === 'meas' ? sideOf(s.a, s.b, H) : 1));
    strokes.forEach((s, i) => {
      if (s.k === 'arc') this.comp = { c: s.c, p: polar(s.c, s.r, s.rs[s.rs.length - 1][1]), s: sides[i] };
      else if (s.k === 'meas') this.comp = { c: s.a, p: s.b, s: sides[i] };
    });
    const mine = new Set(drawn.map((x) => x.el.id)),
      late = new Set([...adds, ...temps].map((x) => x.el.id).filter((id) => !old.has(id)));
    const was = new Map(prev.els.map((e) => [e.id, e]));
    const END = 0.88;
    const tween = (t: number): Scene => {
      if (t >= 1) return this.fix(this.scene(fig.els, fig.alt));
      const els: El[] = [];
      const f = clamp(t / 0.2),
        g = clamp((t - END) / (1 - END));
      for (const e of prev.els) if (!fig.els.some((x) => x.id === e.id) && f < 1) els.push({ ...e, hot: false, o: (e.o ?? 1) * (1 - f) });
      const top: El[] = [];
      for (const e of fig.els) {
        if (mine.has(e.id)) continue;
        const v = late.has(e.id) ? g : 1;
        if (v <= 0) continue;
        const w = was.get(e.id);
        const a = late.has(e.id) ? 0 : (w?.o ?? 1);
        const o1 = late.has(e.id) ? (e.o ?? 1) * v : a + ((e.o ?? 1) - a) * f;
        (e.k === 'txt' || e.k === 'dot' ? top : els).push({ ...e, hot: false, o: o1 });
      }
      let at = (clamp(t / END) * all) as number,
        from = before;
      const fade = 1 - clamp((t - END) / 0.08);
      strokes.forEach((s, i) => {
        const { go, draw } = segs[i];
        const u = clamp(at / go),
          k = clamp((at - go) / draw),
          on = at > 0 || i === 0,
          here = on && (at <= go + draw || i === strokes.length - 1);
        at -= go + draw;
        if (s.k === 'rule') {
          if (k > 0) els.push(seg(s.id, s.a, lerpP(s.a, s.b, ease(k)), { ...(s.pen ? { pen: s.pen } : {}), w: s.look === 'ans' ? 3 : 2.2, ...(s.dash ? { dash: true } : {}) }));
          if (here && fade > 0) top.push(...ruler(s.a, s.b, ease(k), s.pen, clamp(u * 1.6) * fade, u >= 1));
          return;
        }
        const c1 = s.k === 'arc' ? s.c : s.a,
          p1 = s.k === 'arc' ? polar(s.c, s.r, s.rs[0][0]) : s.b;
        if (here && u < 1) {
          /* 前の所から、針をさしかえる。幅が同じなら、開いたまま動く */
          const e = ease(u);
          if (from) {
            const c = lerpP(from.c, c1, e),
              r = dist(from.c, from.p) + (dist(c1, p1) - dist(from.c, from.p)) * e;
            top.push(...compass(c, polar(c, r, mixA(dirOf(from.c, from.p), dirOf(c1, p1), e)), s.pen, from.s + (sides[i] - from.s) * e, clamp(u * 4)));
          } else top.push(...compass(c1, p1, s.pen, sides[i], e));
        }
        if (s.k === 'arc') {
          const m = arcAt(s, ease(k));
          if (k > 0) m.done.forEach(([a, b], j) => Math.abs(b - a) > 0.2 && els.push(arc(`${s.id}${j}`, s.c, s.r, Math.min(a, b), Math.min(Math.max(a, b), Math.min(a, b) + 359.9), { pen: s.pen, w: s.ans ? 3 : 2.4 })));
          if (here && u >= 1 && fade > 0) top.push(...compass(s.c, polar(s.c, s.r, m.a), s.pen, sides[i], fade));
          from = { c: s.c, p: polar(s.c, s.r, s.rs[s.rs.length - 1][1]), s: sides[i] };
        } else {
          if (here && u >= 1 && fade > 0) top.push(...compass(s.a, s.b, s.pen, sides[i], fade));
          from = { c: s.a, p: s.b, s: sides[i] };
        }
      });
      return this.fix(this.scene([...els, ...top], fig.alt));
    };
    return { fig, tween, ms: o.ms ?? Math.round(500 + all * 620) };
  }

  /** 自分で動きを書く手（紙を折るなど）。at(t) は、図の上に足す部品。keep は、もとの部品のこさ */
  play(at: (t: number) => El[], o: ActO & { ms: number }): Shown {
    const s = this.act([], o);
    const fig = s.fig;
    const end = this.scene([...fig.els, ...at(1)], fig.alt);
    const i = this.scenes.indexOf(fig);
    this.scenes[i] = end;
    this.last = end;
    return { fig: end, tween: (t) => this.fix(this.scene([...fig.els, ...at(t)], fig.alt)), ms: o.ms };
  }

  private fix(s: Scene): Scene {
    s.els = s.els.map((e) => (e.k === 'txt' && this.pos.has(e.id) ? { ...e, p: this.pos.get(e.id)! } : e));
    return s;
  }
  /** 文字の置き場所を決めて、いままでの図ぜんぶに入れる。1つの点の名前は、はじめから終わりまで同じ所 */
  finish(): void {
    const pts: P2[] = [...this.avoid];
    const line = (a: P2, b: P2): void => {
      const n = Math.max(1, Math.round(dist(a, b) / 3));
      for (let i = 0; i <= n; i++) pts.push(lerpP(a, b, i / n));
    };
    const bow = (c: P2, r: number, a0: number, a1: number): void => {
      const n = Math.max(2, Math.round((((a1 - a0) * Math.PI) / 180) * (r / 3)));
      for (let i = 0; i <= n; i++) pts.push(polar(c, r, a0 + ((a1 - a0) * i) / n));
    };
    for (const { el: e, role } of this.seen.values()) {
      if (e.k === 'seg') line(e.a, e.b);
      else if (e.k === 'poly' && e.line !== false) e.p.forEach((p, i) => (i || !e.open) && line(e.p[(i || e.p.length) - 1], p));
      else if (e.k === 'circ') bow(e.c, e.r, 0, 360);
      else if (e.k === 'arc') bow(e.c, e.r, e.a0, e.a1);
      else if (e.k === 'ang') {
        if (!e.right) bow(e.c, e.r ?? 20, e.a0, e.a1);
        else pts.push(polar(e.c, 11, e.a0), polar(e.c, 15.5, (e.a0 + e.a1) / 2), polar(e.c, 11, e.a1));
      } else if (e.k === 'dot' && role !== 'temp') for (let a = 0; a < 360; a += 60) pts.push(polar(e.p, 3.5, a));
    }
    const put: { x: number; y: number; w: number; h: number }[] = [];
    for (const x of this.seen.values()) {
      if (!x.lab) continue;
      const { at, c, w, h } = x.lab;
      const near = pts.filter((p) => Math.abs(p[0] - at[0]) < 130 && Math.abs(p[1] - at[1]) < 130);
      let best = c[0],
        least = Infinity;
      for (const q of c) {
        const [X, Y] = q.p;
        let s = q.cost;
        if (X - w / 2 < 3 || X + w / 2 > W - 3 || Y - h / 2 < 2 || Y + h / 2 > this.h - 2) s += 900;
        for (const o of put) if (Math.abs(o.x - X) < (o.w + w) / 2 + 1 && Math.abs(o.y - Y) < (o.h + h) / 2) s += 500;
        if (s >= least) continue;
        let k = 0;
        for (const p of near) {
          const dx = Math.max(0, Math.abs(p[0] - X) - w / 2 + 1),
            dy = Math.max(0, Math.abs(p[1] - Y) - h / 2 + 2);
          if (dx > 3 || dy > 3) continue;
          k += dx === 0 && dy === 0 ? 9 : 1.2;
          if (s + k >= least) break;
        }
        s += k;
        if (s < least) {
          least = s;
          best = q;
        }
      }
      put.push({ x: best.p[0], y: best.p[1], w, h });
      this.pos.set(x.el.id, best.p);
    }
    this.scenes.forEach((s) => this.fix(s));
  }
  /** このあと何かが動いて通る所（文字を、はじめからよけて置く） */
  shun(ps: readonly P2[]): this {
    this.avoid.push(...ps);
    return this;
  }
}

/** 動かない図を1枚つくる */
export function still(h: number, its: readonly It[][], alt: string): Scene {
  const p = new Pad(h, its, alt);
  const s = p.show().fig;
  p.finish();
  return s;
}
/** 何枚かの図を、順に足していく（なぜ？の動く図）。文字の場所は、どの図でも同じ */
export function reel(h: number, first: readonly It[][], more: readonly ({ add?: readonly It[][]; hide?: readonly string[]; alt?: string })[], alt: string): Scene[] {
  const p = new Pad(h, first, alt);
  const out = [p.show().fig];
  for (const m of more) out.push(p.act([], m).fig);
  p.finish();
  return out;
}
export const rad = (d: number): number => (d * Math.PI) / 180;
