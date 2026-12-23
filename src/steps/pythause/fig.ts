/* この単元の図の土台。立体の中の三角形を光らせ、そのまま横へ取り出して、平面の図として見せる。画面には依存しない。
 *
 * 図は「わく（Pane）」を1つか2つならべて作る。どのわくも、名前のついた点（A・B…）と、もとの絵（立体の線など）をもつ。
 *   solo  わくが1つ。まん中に大きく
 *   duo   左に立体、右に取り出した図。同じ id の三角形が、左から右へすべって動く（手前に回って出てくるように見える）
 * 座標は px と同じ大きさ（幅 343）にそろえてから置くので、文字と線がぶつからない場所を、ここで計算してえらべる。 */
import type { P2 } from '../../figure/geom.ts';
import { ang, circ, dotp, poly, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { view3, type Cam, type P3 } from '../../figure/solid.ts';
import { mHeight, mWidth, mx, plain } from '../../math/m.ts';

export const W = 343;
/** 図の高さ。手のたびに変わると、下の式がゆれるので、いつも同じにする */
export const HT = 212;
export const RAD = Math.PI / 180;
export const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));

/** 'AB′C' → ['A','B′','C'] */
export const pts = (s: string): string[] => s.match(/[A-Z]′?/g) ?? [];
/** AB と BA を同じ辺とみなすための名前 */
export const key = (s: string): string => pts(s).sort().join('');

export interface LabS {
  v: string;
  pen?: Pen;
  hot?: boolean;
  /** 図の部品としての名前。横の図で求まった長さが、立体の辺へもどる動きに使う */
  id?: string;
  size?: number;
}
export interface LineS {
  pen?: Pen;
  w?: number;
  dash?: boolean;
  hot?: boolean;
  o?: number;
  id?: string;
}
export interface FillS {
  id: string;
  p: string;
  pen?: Pen;
  fill?: number;
  line?: boolean;
  w?: number;
  hot?: boolean;
}
/** 光らせる直角三角形。legs は直角をはさむ2辺（青・緑）、hyp は斜辺（だいだい） */
export interface TriS {
  id: string;
  legs: readonly [string, string];
  hyp: string;
  hot?: boolean;
  faint?: boolean;
}
export interface Look {
  /** 名前を書く点（省くと全部） */
  names?: string;
  lines?: Record<string, LineS | null>;
  fills?: FillS[];
  labs?: Record<string, LabS | string | null>;
  /** 直角の印。'AEG' は、まん中の E が直角 */
  rights?: string[];
  angs?: { a: string; v?: string; pen?: Pen; r?: number }[];
  dots?: string;
  tri?: TriS;
  /** もとの絵を、うすくする */
  dim?: boolean;
}
/** わくの中身。p は点の場所、body はもとの絵（同じ座標） */
export interface Pane {
  id: string;
  p: Record<string, P2>;
  body?: readonly El[];
  /** 図に入れる範囲を決める点（まるい立体のはしなど） */
  ext?: readonly P2[];
  alt: string;
}
type Reg = readonly [number, number, number, number];
interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

/* ---- 立体 → わく ---- */

/** 立体の点と絵を、見る向き cam で平面になおす */
export function solidPane(p: Record<string, P3>, cam: Cam, body: readonly El[], alt: string, ext: readonly P2[] = []): Pane {
  return { id: 's', p: Object.fromEntries(Object.entries(p).map(([n, q]) => [n, view3(q, cam)])), body, ext, alt };
}

/* ---- 場所の計算 ---- */

const segsOf = (e: El): [P2, P2][] => {
  if (e.k === 'seg') return [[e.a, e.b]];
  if (e.k === 'poly') {
    if (e.line === false) return [];
    const n = e.p.length;
    return e.p.slice(0, e.open ? n - 1 : n).map((a, i) => [a, e.p[(i + 1) % n]]);
  }
  if ((e.k === 'circ' || e.k === 'arc') && e.line !== false) {
    const [a0, a1] = e.k === 'arc' ? [e.a0, e.a1] : [0, 360];
    const n = Math.max(6, Math.round(Math.abs(a1 - a0) / 12));
    const at = (i: number): P2 => {
      const a = (a0 + ((a1 - a0) * i) / n) * RAD;
      return [e.c[0] + e.r * Math.cos(a), e.c[1] + (e.ry ?? e.r) * Math.sin(a)];
    };
    return Array.from({ length: n }, (_, i) => [at(i), at(i + 1)]);
  }
  return [];
};
const moveEl = (e: El, T: (p: P2) => P2, k: number): El => {
  switch (e.k) {
    case 'seg':
    case 'dim':
      return { ...e, a: T(e.a), b: T(e.b) };
    case 'poly':
      return { ...e, p: e.p.map(T) };
    case 'circ':
    case 'arc':
      return { ...e, c: T(e.c), r: e.r * k, ...(e.ry !== undefined ? { ry: e.ry * k } : {}) };
    case 'ang':
      return { ...e, c: T(e.c) };
    case 'dot':
    case 'txt':
      return { ...e, p: T(e.p) };
    default:
      return e;
  }
};
/** 線分が、四角の中を通る長さ（通らなければ 0） */
function through(a: P2, b: P2, r: Rect): number {
  /* ほとんどの線は、四角から遠い。先に、かんたんにはじく */
  if ((a[0] < r.x0 && b[0] < r.x0) || (a[0] > r.x1 && b[0] > r.x1) || (a[1] < r.y0 && b[1] < r.y0) || (a[1] > r.y1 && b[1] > r.y1)) return 0;
  let t0 = 0,
    t1 = 1;
  const d: P2 = [b[0] - a[0], b[1] - a[1]];
  for (const [p, q] of [
    [-d[0], a[0] - r.x0],
    [d[0], r.x1 - a[0]],
    [-d[1], a[1] - r.y0],
    [d[1], r.y1 - a[1]],
  ]) {
    if (Math.abs(p) < 1e-9) {
      if (q < 0) return 0;
    } else {
      const t = q / p;
      if (p < 0) t0 = Math.max(t0, t);
      else t1 = Math.min(t1, t);
    }
  }
  return t1 > t0 ? (t1 - t0) * Math.hypot(d[0], d[1]) : 0;
}
/** m から c へ行くあいだに、線 pq をまたぐか（m のすぐ近くは、自分の線なので数えない） */
function crossing(m: P2, c: P2, p: P2, q: P2): boolean {
  const d: P2 = [c[0] - m[0], c[1] - m[1]],
    e: P2 = [q[0] - p[0], q[1] - p[1]];
  const D = d[0] * e[1] - d[1] * e[0];
  if (Math.abs(D) < 1e-6) return false;
  const t = ((p[0] - m[0]) * e[1] - (p[1] - m[1]) * e[0]) / D,
    u = ((p[0] - m[0]) * d[1] - (p[1] - m[1]) * d[0]) / D;
  return t * Math.hypot(d[0], d[1]) > 1.5 && t < 1 && u > 0 && u < 1;
}
const hit = (a: Rect, b: Rect): number => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));

/** 1枚の図の中の、文字の置き場所をさがす人。線と、先に置いた文字をさける */
class Placer {
  readonly lines: [P2, P2][] = [];
  readonly used: Rect[] = [];
  readonly h: number;
  constructor(h: number) {
    this.h = h;
  }
  /** cands は [まん中の点, このみの重さ, 線のはしの点（あれば、そこから線をまたぐ所をさける）]。いちばんぶつからない所をえらぶ */
  pick(cands: readonly (readonly [P2, number, P2?])[], w: number, h: number): P2 {
    let best: P2 = cands[0][0],
      low = Infinity;
    /* このみの軽い順にためす。このみだけで負けたら、残りは調べなくてよい（図は1問に何十枚もかくので、速さも大事） */
    for (const [c, base, from] of [...cands].sort((p, q) => p[1] - q[1])) {
      if (base >= low) break;
      const r: Rect = { x0: c[0] - w / 2, x1: c[0] + w / 2, y0: c[1] - h / 2, y1: c[1] + h / 2 };
      let s = base;
      for (const u of this.used) {
        const x = hit(r, u);
        if (x > 0) s += 30 + (90 * x) / Math.min(w * h, (u.x1 - u.x0) * (u.y1 - u.y0));
      }
      if (s < low && from && this.lines.some(([p, q]) => crossing(from, c, p, q))) s += 16;
      if (s < low) for (const [a, b] of this.lines) {
        const x = through(a, b, r);
        if (x > 0) s += 7 + x * 0.6;
      }
      const out = Math.max(0, 3 - r.x0) + Math.max(0, r.x1 - W + 3) + Math.max(0, 2 - r.y0) + Math.max(0, r.y1 - this.h + 2);
      s += out * 40;
      if (s < low - 1e-9) {
        low = s;
        best = c;
      }
    }
    this.used.push({ x0: best[0] - w / 2 - 1, x1: best[0] + w / 2 + 1, y0: best[1] - h / 2, y1: best[1] + h / 2 });
    return best;
  }
}
/** 文字がぶつかる図だけ、文字を小さくしてかきなおす（theme.ts の solve が切りかえる） */
export const tight = { on: false };
export const wideOf = (v: string, size: number): number => mWidth(mx(v)) * size + 2;
const tallOf = (v: string, size: number): number => (mHeight(mx(v)) > 1.6 ? 2.1 : 1.12) * size;

/* ---- わくを描く ---- */

const TPEN: readonly [Pen, Pen, Pen] = ['a', 'c', 'b'];
function drawPane(pane: Pane, look: Look, reg: Reg, pl: Placer, maxK: number): { shapes: El[]; marks: (() => El[])[] } {
  const all = [...Object.values(pane.p), ...(pane.ext ?? [])];
  const xs = all.map((p) => p[0]),
    ys = all.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const k = Math.min((reg[2] - reg[0]) / (x1 - x0 || 1), (reg[3] - reg[1]) / (y1 - y0 || 1), maxK);
  const ox = (reg[0] + reg[2]) / 2 - (k * (x0 + x1)) / 2,
    oy = (reg[1] + reg[3]) / 2 - (k * (y0 + y1)) / 2;
  const T = (p: P2): P2 => [ox + k * p[0], oy + k * p[1]];
  const at = (n: string): P2 => {
    const q = pane.p[n];
    if (!q) throw new Error(`図に点 ${n} が無い`);
    return T(q);
  };
  const id = pane.id;
  const shapes: El[] = (pane.body ?? []).map((e) => {
    const m = moveEl(e, T, k);
    return look.dim ? { ...m, o: (m.o ?? 1) * 0.5 } : m;
  });
  for (const e of shapes) pl.lines.push(...segsOf(e));
  const line = (nm: string, o: LineS, lid: string): void => {
    const [a, b] = pts(nm).map(at);
    shapes.push(seg(lid, a, b, { w: o.w ?? 2.2, ...(o.pen ? { pen: o.pen } : {}), ...(o.dash ? { dash: true } : {}), ...(o.hot ? { hot: true } : {}), ...(o.o ? { o: o.o } : {}) }));
    pl.lines.push([a, b]);
  };
  for (const f of look.fills ?? []) {
    const p = pts(f.p).map(at);
    shapes.push(poly(f.id, p, { pen: f.pen ?? 'e', fill: f.fill ?? 0.22, w: f.w ?? 2.4, ...(f.line === false ? { line: false } : {}), ...(f.hot ? { hot: true } : {}), enter: 'fade' }));
    if (f.line !== false) p.forEach((a, i) => pl.lines.push([a, p[(i + 1) % p.length]]));
  }
  for (const [n, o] of Object.entries(look.lines ?? {})) if (o) line(n, o, o.id ?? `${id}-g${key(n)}`);
  const rights = [...(look.rights ?? [])];
  const rightEl = (nm: string, rid: string, pen?: Pen): El => {
    const [a, o, b] = pts(nm).map(at);
    return ang(rid, a, o, b, { right: true, r: 9, w: 1.6, ...(pen ? { pen } : {}) });
  };
  if (look.tri) {
    const t = look.tri;
    const [l0, l1] = t.legs.map(pts);
    const o = l0.find((x) => l1.includes(x))!,
      a = l0.find((x) => x !== o)!,
      b = l1.find((x) => x !== o)!;
    shapes.push(poly(t.id, [at(o), at(a), at(b)], { pen: 'd', fill: t.faint ? 0.14 : 0.24, line: false, enter: 'fade' }));
    [...t.legs, t.hyp].forEach((s, i) => line(s, { pen: TPEN[i], w: t.faint ? 2.2 : 3.4, ...(t.hot ? { hot: true } : {}) }, `${t.id}-${'acb'[i]}`));
    shapes.push(rightEl(a + o + b, `${t.id}-r`));
  }
  rights.forEach((r) => shapes.push(rightEl(r, `${id}-r${r}`)));
  for (const a of look.angs ?? []) {
    const [p, o, q] = pts(a.a).map(at);
    shapes.push(ang(`${id}-a${a.a}`, p, o, q, { r: a.r ?? 15, ...(a.pen ? { pen: a.pen } : {}) }));
  }
  for (const d of pts(look.dots ?? '')) shapes.push(dotp(`${id}-d${d}`, at(d), { r: 3.6 }));

  /* 文字は、線をぜんぶ引いてから置く */
  const cen: P2 = [(reg[0] + reg[2]) / 2, oy + (k * (y0 + y1)) / 2];
  /* 直角三角形では、わくのまん中が斜辺の上に来てしまう。「内がわ・外がわ」は、三角形の重心から見て決める */
  const tp = look.tri && !look.tri.faint ? [...new Set([...look.tri.legs, look.tri.hyp].flatMap(pts))].map(at) : [];
  const mid0: P2 = tp.length === 3 ? [(tp[0][0] + tp[1][0] + tp[2][0]) / 3, (tp[0][1] + tp[1][1] + tp[2][1]) / 3] : cen;
  const marks: (() => El[])[] = [];
  const nameIds = look.names === undefined ? Object.keys(pane.p) : pts(look.names);
  marks.push(() =>
    nameIds.map((n) => {
      const p = at(n);
      const out = Math.atan2(p[1] - cen[1], p[0] - cen[0]);
      const cands: [P2, number][] = [];
      for (const d of [12, 15, 19])
        for (let a = 0; a < 360; a += 15) {
          const off = Math.abs(((a - out / RAD + 540) % 360) - 180);
          cands.push([[p[0] + d * Math.cos(a * RAD), p[1] + d * Math.sin(a * RAD)], off * 0.03 + (d - 12) * 0.5]);
        }
      const size = tight.on ? 11.5 : 14;
      const c = pl.pick(cands, size - 1, size);
      return txt(`${id}-n${n}`, p, n, { dx: c[0] - p[0], dy: -(c[1] - p[1]), size });
    }),
  );
  marks.push(() =>
    (look.angs ?? [])
      .filter((a) => a.v)
      .map((a) => {
        const [p, o, q] = pts(a.a).map(at);
        const u = (z: P2): P2 => {
          const l = Math.hypot(z[0] - o[0], z[1] - o[1]) || 1;
          return [(z[0] - o[0]) / l, (z[1] - o[1]) / l];
        };
        const [m, n] = [u(p), u(q)];
        const dir = Math.atan2(m[1] + n[1], m[0] + n[0]);
        const w = wideOf(a.v!, 13);
        const cands: [P2, number][] = [24, 28, 32, 37, 43, 50].flatMap((d, i) => [0, 12, -12].map((s): [P2, number] => [[o[0] + (d + w / 6) * Math.cos(dir + s * RAD), o[1] + (d + w / 6) * Math.sin(dir + s * RAD)], i + Math.abs(s) / 6]));
        const c = pl.pick(cands, w, 14);
        return txt(`${id}-t${a.a}`, o, a.v!, { dx: c[0] - o[0], dy: -(c[1] - o[1]), size: 13, ...(a.pen ? { pen: a.pen } : {}) });
      }),
  );
  marks.push(() =>
    Object.entries(look.labs ?? {}).flatMap(([n, l0]) => {
      if (!l0) return [];
      const l1: LabS = typeof l0 === 'string' ? { v: l0 } : l0;
      const l: LabS = { ...l1, v: l1.v.replace(/^\?/, '"?"') };
      const [a, b] = pts(n).map(at);
      /* 分数は、せが高い。少し小さくして、ほかの文字とぶつからないようにする */
      const size = (l.size ?? (mHeight(mx(l.v)) > 1.6 ? 12.5 : 15)) * (tight.on ? 0.8 : 1);
      const w = wideOf(l.v, size),
        h = tallOf(l.v, size);
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = -(b[1] - a[1]) / L,
        ny = (b[0] - a[0]) / L;
      const base = (Math.abs(nx) * w) / 2 + (Math.abs(ny) * h) / 2 + 4;
      const cands: [P2, number, P2][] = [];
      for (const t of [0.5, 0.42, 0.58, 0.32, 0.68, 0.22, 0.78])
        for (const s of [1, -1])
          for (const e of [0, 5, 11, 18]) {
            const m: P2 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
            const c: P2 = [m[0] + s * nx * (base + e), m[1] + s * ny * (base + e)];
            const inner = Math.hypot(c[0] - mid0[0], c[1] - mid0[1]) < Math.hypot(m[0] - mid0[0], m[1] - mid0[1]);
            /* 自分の線とのあいだに、ほかの線がはさまると、どの線の長さか分からなくなる（m をわたして、さけてもらう） */
            cands.push([c, (inner ? (pane.id === 's' ? 3 : 24) : 0) + Math.abs(t - 0.5) * 14 + e * 0.35, m]);
          }
      const c = pl.pick(cands, w, h);
      const pen = l.pen ?? triPen(look.tri, n);
      return [txt(l.id ?? `${id}-l${key(n)}`, c, l.v, { size, bold: true, halo: true, ...(pen ? { pen } : {}), ...(l.hot ? { hot: true } : {}) })];
    }),
  );
  return { shapes, marks };
}
/** 取り出した三角形の辺につく数は、辺と同じ色にする */
function triPen(t: TriS | undefined, n: string): Pen | undefined {
  if (!t || t.faint) return undefined;
  const i = [...t.legs, t.hyp].findIndex((s) => key(s) === key(n));
  return i < 0 ? undefined : TPEN[i];
}
/** 2枚のわくを描いて、1つの図にする。文字は、どちらのわくの線もさける */
function scene(ps: readonly [Pane, Look, Reg, number][], alt: string, h: number, over: readonly El[] = []): Scene {
  const pl = new Placer(h);
  const r = ps.map(([p, l, g, k]) => drawPane(p, l, g, pl, k));
  const shapes = r.flatMap((x) => x.shapes);
  /* 角の文字 → 辺の長さ → 点の名前 の順に置く。点の名前は、まわりのどこにでも置けるので、最後でよい */
  const rest = [1, 2].flatMap((i) => r.flatMap((x) => x.marks[i]())),
    names = r.flatMap((x) => x.marks[0]());
  return { view: { x0: 0, y0: 0, x1: W, y1: h }, pad: [0, 0, 0, 0], h, alt, els: [...shapes, ...over, ...names, ...rest] };
}
/** 図の中の数を、読み上げの文にする */
export function sayLabs(look: Look): string {
  const a = Object.entries(look.labs ?? {}).flatMap(([n, l]) => {
    const v = !l ? '' : typeof l === 'string' ? l : l.v;
    return /^[\d√π[]/.test(v) ? [`${n}＝${plain(v)}`] : [];
  });
  return a.length ? `。${a.join('、')}` : '';
}

export function mixLook(a: Look, b: Look): Look {
  const over = <T>(x: Record<string, T> = {}, y: Record<string, T> = {}): Record<string, T> => {
    const now = new Set(Object.keys(y).map(key));
    return { ...Object.fromEntries(Object.entries(x).filter(([n]) => !now.has(key(n)))), ...y };
  };
  return { ...a, ...b, lines: over(a.lines, b.lines), labs: over(a.labs, b.labs) };
}

/** 1つの問題の図。set で、これからずっと残る変化を書く。solo・duo の引数は、その1枚だけの変化 */
export class Fig {
  pane: Pane;
  look: Look;
  readonly h: number;
  /** 取り出した回数（部品の id をかぶらせないため） */
  n = 0;
  /** 1つだけで見せるときの、いちばん大きい倍率の余白 */
  mar: readonly [number, number, number, number];
  constructor(pane: Pane, look: Look = {}, o: { h?: number; mar?: readonly [number, number, number, number] } = {}) {
    this.pane = pane;
    this.look = look;
    this.h = o.h ?? HT;
    this.mar = o.mar ?? [42, 22, 42, 22];
  }
  set(p: Look): this {
    this.look = mixLook(this.look, p);
    return this;
  }
  solo(p: Look = {}): Scene {
    const l = mixLook(this.look, p);
    const m = this.mar;
    return scene([[this.pane, l, [m[0], m[3], W - m[2], this.h - m[1]], 1e9]], `${this.pane.alt}${sayLabs(l)}`, this.h);
  }
  duo(p: Look, flat: Pane, fl: Look): Scene {
    const l = mixLook(this.look, p);
    return scene(
      [
        [this.pane, l, [20, 22, 146, this.h - 24], 1e9],
        [flat, fl, [194, 32, 300, this.h - 32], 1e9],
      ],
      `${this.pane.alt}${sayLabs(l)}。右に、${flat.alt}${sayLabs(fl)}`,
      this.h,
    );
  }
}

/** 平面の図のわく。out は、ふちの多角形（書かなければ線は look で引く） */
export function planePane(id: string, p: Record<string, P2>, alt: string, o: { out?: string; body?: readonly El[]; ext?: readonly P2[] } = {}): Pane {
  return { id, p, alt, ext: o.ext, body: [...(o.body ?? []), ...(o.out ? [poly(`${id}-out`, pts(o.out).map((n) => p[n]), { w: 2.2 })] : [])] };
}
export { circ, dotp, poly, seg, txt };
export type { El, P2, P3, Pen, Scene };
