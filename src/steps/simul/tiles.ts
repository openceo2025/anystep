/* この単元の図「タイルの図」。式を、文字のタイル（1つめの文字は青、2つめは緑）と、数の箱（だいだい）で表す。画面には依存しない。
 *
 *   3x+2y=16  →  [x][x][x] [y][y] = [16]
 *
 * 文を読まなくても、式の計算の意味が、図の動きだけで伝わるようにするための図。
 *   ・何倍かする …… タイルのまとまりが、同じ形のまま写しでふえる
 *   ・ひく       …… 下の式のタイルが1枚ずつ裏返って（点線の、負のタイルになって）、上の式と重なり、同じ文字が消える
 *   ・代入する   …… y のタイル1枚1枚が、つつみ（2x−3 など）に変わる。y が2枚なら、つつみも2つ
 *   ・係数でわる …… 数の箱が同じ数に分かれて、1組だけが残る
 *   ・値が分かる …… もとの式のタイルが数に変わり、さいごは2つの式とも数だけになって、たしかめになる
 *
 * 書く人は「この手のあと、どの行に、どの項があるか」（TileView）を渡すだけでよい。前の図の同じ id の項から、動きを自動で作る。
 * タイルが多くて入らない問題では、字を1枚ずつ書かずに帯にし、それでも入らなければ、1つの項を1枚の札にする。 */
import type { Rat } from '../../core/rational.ts';
import { PW, at, boxAt, paper } from '../../figure/chart.ts';
import { curve, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { plainMx, term1, termMx, type Item, type Term } from '../../kit/algebra.ts';
import { steps, type StepOpt } from '../../kit/build.ts';
import { plugMx, type SimEq, type Simul, type SimulFig, type SimulSolveOpt, type SimulView } from '../../kit/simul.ts';
import { mWidth, mx, plain, type TermKind } from '../../math/m.ts';
import { nMx, qnum } from '../../math/num.ts';
import { monoDeg, monoKey, type Mono } from '../../math/poly.ts';

/* ---- 渡すもの ---- */

type Known = Readonly<Record<string, Rat>>;
/** 1つの行（1つの式） */
export interface TileRow {
  id: string;
  /** 式の番号（①、①×2） */
  tag?: string;
  L: readonly Item[];
  R: readonly Item[];
  /** こさ（いま使っていない式は、うすくする） */
  o?: number;
  /** 値を入れたら成り立ったか（✓ と ×） */
  ok?: boolean;
  /** 値の分かった文字は、数に変える */
  known?: Known;
  /** 上から何番目に置くか（省くと、ならべた順）。ex は「＝」の場所 */
  line?: number;
  ex?: number;
  /** 「＝」のかわりに書くもの */
  eq?: string;
}
export interface TileView {
  rows: readonly TileRow[];
  /** x の列・y の列・数の列をそろえる（加減法） */
  cols?: boolean;
  /** 光らせる項の id */
  hot?: readonly string[];
  /** わくで囲む項の id */
  ring?: readonly string[];
  /** たての計算の線と符号 */
  op?: '+' | '-';
  /** まとまった項（できあがり → もと） */
  merge?: Readonly<Record<string, readonly string[]>>;
  /** 打ち消し合う組（上の行の項と、下の行の項）。w は消える文字、v は残る文字 */
  pairs?: readonly { a: string; b: string; keep?: string }[];
  /** 動き方 */
  move?: 'flip' | 'fall' | 'plug' | 'put' | 'vanish';
  /** 動かす時間（ミリ秒） */
  ms?: number;
  alt: string;
}

/* ---- 大きさ ---- */

interface Size {
  mode: 'cell' | 'bar' | 'chip';
  /** タイル1枚の幅 */
  u: number;
  /** 字の大きさ */
  fs: number;
  /** 3(x−1) を、1つの札で書く（つつみ3つにすると、字が小さくなりすぎるとき） */
  fold?: boolean;
}
const cells = (us: readonly number[], fold: boolean = false): Size[] => us.map((u): Size => ({ mode: 'cell', u, fs: u > 21 ? 14 : 12.5, ...(fold ? { fold } : {}) }));
const bars = (us: readonly number[], fold: boolean = false): Size[] => us.map((u): Size => ({ mode: 'bar', u, fs: 12.5, ...(fold ? { fold } : {}) }));
/** 大きい順にためす。代入の手（つつみが主役）がある問題では、小さくなってもつつみのまま見せる */
const sizes = (plug: boolean): Size[] => [
  ...cells([27, 26, 25, 24, 23, 22, 21]),
  ...(plug ? [] : cells([27, 26, 25, 24, 23, 22, 21], true)),
  ...cells([20, 19, 18]),
  ...(plug ? cells([22, 21, 20, 19, 18], true) : []),
  ...bars([17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7.4, 6.8, 6.2, 5.6, 5]),
  ...bars([13, 12, 11, 10, 9, 8, 7.4, 6.8, 6.2, 5.6, 5], true),
  ...[13.5, 12.5, 11.5, 10.5, 9.5].map((fs): Size => ({ mode: 'chip', u: 0, fs })),
];
/** 行の高さ、行の間かく、「＝」の幅、まとまりのすき間、右の ✓ の幅 */
const BH = 27,
  PITCH = 39,
  TOP = 5,
  EQW = 20,
  GAP = 7,
  RIGHT = 20;

/* ---- 部品 ---- */

type Kind = 'tile' | 'pack' | 'ring' | 'bare' | 'ok' | 'ng' | 'line';
interface Cell {
  key: string;
  k: Kind;
  x: number;
  y: number;
  w: number;
  h: number;
  pen: Pen;
  /** 負（点線で、中が白い） */
  neg?: boolean;
  v?: string;
  fs?: number;
  o: number;
  /** 字のこさ */
  lo?: number;
  hot?: boolean;
}
interface Pic {
  cells: Cell[];
  at: Map<string, Cell>;
  /** 「行:項の id」→ その項のタイル */
  blocks: Map<string, string[]>;
  h: number;
  alt: string;
}
/** 1つの項のタイルのならび（x は、まとまりの左はしから） */
interface Block {
  id: string;
  w: number;
  cells: Cell[];
  /** つつみの中の項の id → そのタイル */
  inner?: Map<string, string[]>;
  it: Item;
}

const PEN: Record<TermKind, Pen> = { x: 'a', y: 'c', c: 'b', z: 'e', b: 'g' };
const tw = (v: string, fs: number): number => mWidth(mx(v)) * fs;
const clamp = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
const soft = (t: number): number => t * t * (3 - 2 * t);
const tagMx = (tag: string): string => {
  const [a, b] = tag.split('×');
  return `"${a}"${b ? `×${b}` : ''}`;
};

function draw(c: Cell): El[] {
  if (c.o < 0.02) return [];
  const o = c.o < 1 ? { o: c.o } : {},
    hot = c.hot ? { hot: true } : {};
  const mid = at(c.x + c.w / 2, c.y + c.h / 2);
  switch (c.k) {
    case 'tile': {
      const lo = c.o * (c.lo ?? 1);
      return [
        boxAt(`b:${c.key}`, c.x, c.y, c.w, c.h, { pen: c.pen, fill: c.neg ? 0.05 : 0.24, w: 1.6, ...(c.neg ? { dash: true } : {}), ...o, ...hot }),
        ...(c.v && lo > 0.02 ? [txt(`t:${c.key}`, mid, c.v, { size: c.fs ?? 13, pen: c.pen, ...(lo < 1 ? { o: lo } : {}) })] : []),
      ];
    }
    case 'pack':
      return [boxAt(`p:${c.key}`, c.x, c.y, c.w, c.h, { pen: 'd', fill: 0.1, w: 1.7, ...o })];
    case 'ring':
      return [boxAt(`r:${c.key}`, c.x, c.y, c.w, c.h, { pen: 'e', w: 2.4, ...o, ...hot })];
    case 'bare':
      return c.v ? [txt(`t:${c.key}`, mid, c.v, { size: c.fs ?? 13, pen: c.pen, ...(c.lo ?? 1) * c.o < 1 ? { o: (c.lo ?? 1) * c.o } : {}, ...(c.neg ? { box: true } : {}) })] : [];
    case 'ok':
      return [curve(`k:${c.key}`, [at(c.x, c.y + c.h * 0.55), at(c.x + c.w * 0.38, c.y + c.h * 0.9), at(c.x + c.w, c.y + c.h * 0.12)], { pen: 'c', w: 3.2, ...o })];
    case 'ng':
      return [seg(`k:${c.key}a`, at(c.x, c.y), at(c.x + c.w, c.y + c.h), { pen: 'e', w: 3, ...o }), seg(`k:${c.key}b`, at(c.x + c.w, c.y), at(c.x, c.y + c.h), { pen: 'e', w: 3, ...o })];
    case 'line':
      return [seg(`l:${c.key}`, at(c.x, c.y), at(c.x + c.w, c.y), { w: 1.6, enter: 'fade', ...o })];
  }
}

/** a から b への途中（s = 0〜1）。色や符号が変わるタイルは、くるっと裏返る */
function mix(a: Cell, b: Cell, s: number): Cell {
  const g = (p: number, q: number): number => p + (q - p) * s;
  const turn = a.k !== b.k || a.pen !== b.pen || !!a.neg !== !!b.neg,
    f = turn ? Math.max(0.05, Math.abs(1 - 2 * s)) : 1;
  const w = g(a.w, b.w);
  const word = turn || a.v !== b.v ? Math.max(0, Math.abs(1 - 2 * s) * 1.4 - 0.4) : 1;
  return { ...(s < 0.5 ? a : b), key: b.key, x: g(a.x, b.x) + (w * (1 - f)) / 2, y: g(a.y, b.y), w: w * f, h: g(a.h, b.h), o: g(a.o, b.o), lo: word };
}

interface Move {
  /** はじめ・おわりの形。a が無ければ新しく出る、b が無ければ消える */
  a?: Cell;
  b?: Cell;
  /** 消えるときに向かう所、とちゅうで寄る所 */
  dest?: Cell;
  via?: Cell;
  /** 動く時間（0〜1 の中の、どこからどこまで） */
  t: readonly [number, number];
  /** うすれる（出る）時間 */
  f?: readonly [number, number];
  /** 動き出すまで見せない（写しが、もとのタイルの上にかさならないように） */
  hide?: boolean;
  /** 字が消える時間（重なって 0 になるタイルは、重なるまで字を見せておく） */
  word?: readonly [number, number];
}
function step(m: Move, t: number): Cell | null {
  const s = soft(clamp((t - m.t[0]) / Math.max(1e-6, m.t[1] - m.t[0]))),
    f = m.f ? soft(clamp((t - m.f[0]) / Math.max(1e-6, m.f[1] - m.f[0]))) : 0;
  if (m.hide && t < m.t[0]) return null;
  if (m.a && m.b) {
    const c = mix(m.a, m.b, s);
    return m.word ? { ...c, v: m.a.v, fs: m.a.fs, lo: 1 - clamp((t - m.word[0]) / (m.word[1] - m.word[0])) } : c;
  }
  if (m.b) return { ...m.b, o: m.b.o * f };
  if (!m.a) return null;
  const e = m.via ? (s < 0.5 ? mix(m.a, m.via, s * 2) : m.dest ? mix(m.via, m.dest, s * 2 - 1) : m.via) : m.dest ? { ...m.a, x: m.a.x + (m.dest.x - m.a.x) * s, y: m.a.y + (m.dest.y - m.a.y) * s } : m.a;
  return { ...e, key: m.a.key, o: m.a.o * (1 - f) };
}

/* ---- タイルの図 ---- */

export class TileFig {
  private readonly vars: readonly string[];
  private readonly look: (m: Mono) => TermKind;
  readonly size: Size;
  /** 左の、番号と符号の幅。図ぜんたいを真ん中に寄せるための、よこのずれ */
  private readonly left: number;
  private readonly dx: number;
  private last: Pic | null = null;

  /** views は、この問題で出てくる図のぜんぶ。どれも入る大きさを、はじめに決める（途中で大きさが変わらないように） */
  constructor(vars: readonly string[], look: (m: Mono) => TermKind, views: readonly TileView[]) {
    this.vars = vars;
    this.look = look;
    this.left = (views.some((v) => v.rows.some((r) => (r.tag ?? '').includes('×'))) ? 38 : 22) + (views.some((v) => v.op) ? 14 : 0);
    const all = sizes(views.some((v) => v.move === 'plug'));
    this.size = all.find((z) => views.every((v) => this.fits(v, z))) ?? all[all.length - 1];
    const right = Math.max(...views.map((v) => this.measure(v, this.size).right));
    this.dx = Math.max(0, (PW - right) / 2);
  }

  /** 動かさずに出す（はじめの図） */
  first(v: TileView): Scene {
    this.last = this.lay(v, this.size);
    return this.scene(this.last.cells, this.last);
  }
  /** 前の図から、次の図へ */
  next(v: TileView): Pick<StepOpt, 'fig' | 'tween' | 'ms'> {
    const p = this.last,
      n = this.lay(v, this.size);
    this.last = n;
    const fig = this.scene(n.cells, n);
    if (!p) return { fig };
    const ms = this.moves(p, n, v);
    /* 動かないものを先に、動くものを後（上）に描く */
    const still = (m: Move): boolean => !!m.a && !!m.b && Math.abs(m.a.x - m.b.x) + Math.abs(m.a.y - m.b.y) < 0.5;
    const list = [...ms.filter(still), ...ms.filter((m) => !still(m))];
    return {
      fig,
      tween: (t) =>
        this.scene(
          list.flatMap((m) => {
            const c = step(m, t);
            return c ? [c] : [];
          }),
          /* 行が減るときは、消える行がわくの外に出ないように、高さも少しずつ変える */
          { ...n, h: p.h + (n.h - p.h) * t },
        ),
      ms: v.ms ?? 1500,
    };
  }
  private scene(cs: readonly Cell[], p: Pic): Scene {
    return paper(cs.flatMap(draw), p.h, p.alt);
  }

  /* ---- ならべる ---- */

  private tile(key: string, x: number, w: number, pen: Pen, neg: boolean, v: string, z: Size): Cell {
    const room = w - 4,
      need = v ? tw(v, z.fs) : 0;
    return { key, k: 'tile', x, y: 0, w, h: BH, pen, neg, ...(v ? { v, fs: need > room ? Math.max(8, (z.fs * room) / need) : z.fs } : {}), o: 1 };
  }
  private term(key: string, t: Term, known: Known, z: Size): { w: number; cells: Cell[] } {
    const name = Object.keys(t.m).filter((k) => t.m[k]);
    if (!name.length) {
      const v = nMx(t.c, !!t.dec);
      const w = Math.max(26, tw(v, z.fs) + 10);
      return { w, cells: [this.tile(`${key}.0`, 0, w, t.c.n === 0 ? 'g' : 'b', t.c.n < 0, v, z)] };
    }
    const one = name.length === 1 && monoDeg(t.m) === 1,
      val = one ? known[name[0]] : undefined,
      pen: Pen = val ? 'b' : PEN[this.look(t.m)],
      neg = val ? t.c.n * val.n < 0 : t.c.n < 0;
    const n = Math.abs(t.c.n);
    if (one && t.c.d === 1 && !t.dec && (z.mode === 'cell' || (z.mode === 'bar' && !val))) {
      if (z.mode === 'cell') {
        const v = val ? nMx(t.c.n < 0 ? { n: -val.n, d: val.d } : val) : t.c.n < 0 ? `-${name[0]}` : name[0];
        return { w: n * z.u - 2, cells: Array.from({ length: n }, (_, i) => this.tile(`${key}.${i}`, i * z.u, z.u - 2, pen, neg, v, z)) };
      }
      /* 帯：字は真ん中に1つ（1枚だけなら、しきりの線が無いので、字の下を白くしない）。符号のちがう帯でも同じ長さになるように、−をつけた字の幅を見ておく */
      const v = termMx(t),
        need = tw(`-${termMx({ ...t, c: { n, d: 1 } })}`, z.fs) + 8,
        u = Math.max(z.u, need / n),
        w = n * u;
      /* 1枚の幅がせますぎると、しきりの線がしま模様になって数えられない。長さだけで見せる */
      if (z.u < 7) return { w, cells: [this.tile(`${key}.0`, 0, w, pen, neg, v, z)] };
      const fs = Math.min(z.fs, (z.fs * (w - 4)) / tw(v, z.fs));
      return {
        w,
        cells: [...Array.from({ length: n }, (_, i) => this.tile(`${key}.${i}`, i * u, u, pen, neg, '', z)), { key: `${key}.L`, k: 'bare', x: 0, y: 0, w, h: BH, pen, v, fs, neg: n > 1, o: 1 }],
      };
    }
    /* ax のように文字が2つある項は、値の分かった文字だけが数に変わる（a×2）。色は、残った文字の色 */
    const hit = name.length > 1 ? name.find((k) => known[k]) : undefined;
    const v = val || hit ? plugMx([t], known) : termMx(t);
    const w = tw(v, z.fs) + 12;
    return { w, cells: [this.tile(`${key}.0`, 0, w, hit ? PEN[this.look(Object.fromEntries(Object.entries(t.m).filter(([k]) => k !== hit)))] : pen, neg, v, z)] };
  }
  private block(row: TileRow, it: Item, z: Size): Block {
    const known = row.known ?? {},
      key = `${row.id}:${it.id}`;
    if (it.k === 't') return { id: it.id, it, ...this.term(key, it, known, z) };
    const k = Math.abs(it.c.n);
    const has = it.ts.some((t) => Object.keys(t.m).some((v) => known[v]));
    if (z.mode === 'chip' || (z.fold && k > 1) || it.over || it.c.d !== 1 || k > 4 || monoDeg(it.m) || has) {
      const v = has ? plugMx([it], known) : plainMx([it]);
      const w = tw(v, z.fs) + 12;
      return { id: it.id, it, w, cells: [this.tile(`${key}.0`, 0, w, has && !it.ts.some((t) => Object.keys(t.m).some((u) => !known[u])) ? 'b' : 'd', false, v, z)], inner: new Map() };
    }
    /* つつみ：同じ中身のものが k こ。前が − なら、「−」を前に書く */
    const cells: Cell[] = [],
      inner = new Map<string, string[]>();
    let x = 0;
    for (let i = 0; i < k; i++) {
      if (it.c.n < 0) {
        cells.push({ key: `${key}.s${i}`, k: 'bare', x, y: 0, w: 10, h: BH, pen: 'k', v: '"−"', fs: 15, o: 1 });
        x += 11;
      }
      const x0 = x,
        ins: Cell[] = [];
      x += 3.5;
      it.ts.forEach((t, j) => {
        const b = this.term(`${key}/${i}/${t.id}`, t, known, z);
        ins.push(...b.cells.map((c) => ({ ...c, x: c.x + x, ...(c.k === 'tile' ? { y: 3, h: BH - 6 } : {}) })));
        inner.set(t.id, [...(inner.get(t.id) ?? []), ...b.cells.filter((c) => c.k === 'tile').map((c) => c.key)]);
        x += b.w + (j < it.ts.length - 1 ? 3 : 0);
      });
      x += 3.5;
      cells.push({ key: `${key}.f${i}`, k: 'pack', x: x0, y: 0, w: x - x0, h: BH, pen: 'd', o: 1 }, ...ins);
      x += 5;
    }
    return { id: it.id, it, w: x - 5, cells, inner };
  }
  /** 列をそろえるとき、その項を置く列（0 は1つめの文字、1 は2つめの文字） */
  private slots(L: readonly Item[]): (0 | 1)[] | null {
    const own = L.map((t) => (t.k === 't' ? this.vars.findIndex((v) => monoKey(t.m) === `${v}1`) : -2));
    if (!L.length) return [];
    if (own.includes(-2) || L.length > 2) return null;
    if (L.length === 1) return [own[0] === 1 ? 1 : 0];
    const r = own.map((n, i) => (n >= 0 ? n : own[i ? 0 : 1] === 0 ? 1 : 0)) as (0 | 1)[];
    return r[0] !== r[1] ? r : null;
  }
  /** 行ごとに、項のタイルと「＝」の場所（ex）を決める */
  private measure(v: TileView, z: Size): { rows: { r: TileRow; L: Block[]; R: Block[]; s: (0 | 1)[] | null; ex: number }[]; cols: boolean; c0: number; c1: number; right: number } {
    const wide = (bs: readonly Block[]): number => bs.reduce((s, b) => s + b.w, 0) + GAP * Math.max(0, bs.length - 1);
    const rows = v.rows.map((r) => {
      const L = r.L.map((t) => this.block(r, t, z)),
        R = r.R.map((t) => this.block(r, t, z));
      return { r, L, R, s: v.cols ? this.slots(r.L) : null, lw: wide(L), rw: wide(R), ex: r.ex ?? 0 };
    });
    const cols = !!v.cols && rows.every((q) => q.s || q.r.ex !== undefined);
    const free = rows.filter((q) => q.r.ex === undefined),
      { left } = this;
    let c0 = 0,
      c1 = 0;
    if (cols) for (const q of free) q.L.forEach((b, i) => (q.s![i] ? (c1 = Math.max(c1, b.w)) : (c0 = Math.max(c0, b.w))));
    const base = left + (cols ? c0 + (c0 && c1 ? GAP + 3 : 0) + c1 : Math.max(0, ...free.filter((q) => q.r.id !== 'w' || free.length === 1).map((q) => q.lw))) + 3;
    /* 「＝」は、①と②でそろえる。計算している行も、入れば同じ所に、入らなければ、その行だけずらす */
    for (const q of free) q.ex = cols ? base : Math.max(left + q.lw + 3, Math.min(base, PW - RIGHT - EQW + 3 - q.rw));
    const right = Math.max(0, ...free.map((q) => q.ex + EQW - 3 + q.rw + RIGHT - 2));
    return { rows, cols, c0, c1, right };
  }
  private fits(v: TileView, z: Size): boolean {
    const m = this.measure(v, z);
    if (m.right > PW) return false;
    /* 1枚に1字ずつ書くときは、−12 のような値も読めること */
    return z.mode !== 'cell' || m.rows.every((q) => [...q.L, ...q.R].every((b) => b.cells.every((c) => !c.v || c.k !== 'tile' || (c.fs ?? 13) >= 9.5)));
  }
  private lay(v: TileView, z: Size): Pic {
    const m = this.measure(v, z);
    const cells: Cell[] = [],
      rings: Cell[] = [],
      blocks = new Map<string, string[]>();
    const hot = new Set(v.hot ?? []),
      ring = new Set(v.ring ?? []);
    let bottom = 0;
    m.rows.forEach((q, n) => {
      const { r } = q,
        y = TOP + (r.line ?? n) * PITCH,
        dx = r.ex === undefined ? this.dx : 0,
        ex = q.ex + dx,
        o = r.o ?? 1;
      bottom = Math.max(bottom, y + BH);
      /** 項を置く。わくで囲む項がとなりあっていたら、1つのわくにする */
      let last: Cell | null = null;
      const put = (b: Block, x: number): void => {
        cells.push(...b.cells.map((c) => ({ ...c, x: c.x + x, y: c.y + y, o: c.o * o, ...(hot.has(b.id) && c.k !== 'bare' ? { hot: true } : {}) })));
        blocks.set(`${r.id}:${b.id}`, b.cells.filter((c) => c.k === (b.inner?.size ? 'pack' : 'tile')).map((c) => c.key));
        b.inner?.forEach((ks, id) => blocks.set(`${r.id}:${id}`, ks));
        if (!ring.has(b.id)) last = null;
        else if (last) last.w = x + b.w + 3 - last.x;
        else rings.push((last = { key: `${r.id}:${b.id}`, k: 'ring', x: x - 3, y: y - 3, w: b.w + 6, h: BH + 6, pen: 'e', o, hot: true }));
      };
      if (m.cols && r.ex === undefined) {
        const xs = [this.left + dx, this.left + dx + m.c0 + (m.c0 && m.c1 ? GAP + 3 : 0)];
        q.L.forEach((b, i) => {
          last = null;
          put(b, xs[q.s![i]]);
        });
      } else {
        let x = ex - 3 - q.L.reduce((s, b) => s + b.w, 0) - GAP * Math.max(0, q.L.length - 1);
        for (const b of q.L) {
          put(b, x);
          x += b.w + GAP;
        }
      }
      last = null;
      let x = ex + EQW - 3;
      for (const b of q.R) {
        put(b, x);
        x += b.w + GAP;
      }
      if (r.tag) cells.push({ key: `${r.id}.tag`, k: 'bare', x: this.left + this.dx - (r.tag.length > 1 ? 37 : 21), y, w: r.tag.length > 1 ? 33 : 17, h: BH, pen: 'g', v: tagMx(r.tag), fs: r.tag.length > 1 ? 11 : 14, o });
      cells.push({ key: `${r.id}.eq`, k: 'bare', x: ex - 3, y, w: EQW, h: BH, pen: 'k', v: r.eq ?? '=', fs: 16, o });
      if (r.ok !== undefined) cells.push({ key: `${r.id}.ok`, k: r.ok ? 'ok' : 'ng', x: Math.min(PW - 15, x + 2), y: y + 7, w: r.ok ? 14 : 12, h: r.ok ? 13 : 12, pen: 'c', o });
    });
    /* たての計算の線と符号 */
    if (v.op) {
      cells.push({ key: 'op', k: 'bare', x: this.dx, y: TOP + PITCH, w: 13, h: BH, pen: 'k', v: v.op === '-' ? '"−"' : '"+"', fs: 18, o: 1 });
      cells.push({ key: 'ln', k: 'line', x: 2, y: TOP + 2 * PITCH - (PITCH - BH) / 2, w: PW - 4, h: 0, pen: 'k', o: 1 });
    }
    const get = new Map(cells.map((c) => [c.key, c]));
    /* 打ち消し合う組：下の行で、重ねて見せる */
    for (const p of v.pairs ?? []) {
      const own = (id: string): Cell[] => (['r0', 'r1'].flatMap((r) => blocks.get(`${r}:${id}`) ?? [])).map((k) => get.get(k)!);
      const A = own(p.a),
        B = own(p.b),
        left = p.keep ? (blocks.get(`w:${p.keep}`)?.length ?? 0) : 0;
      if (!A.length || !B.length) continue;
      const [big, small] = A.length >= B.length ? [A, B] : [B, A];
      const y = TOP + 2 * PITCH;
      const units = big.length > 1 || small.length > 1 || z.mode !== 'chip';
      if (p.keep && (!units || big[0].neg === small[0].neg)) continue;
      const from = p.keep ? big.slice(left, left + small.length) : big;
      small.forEach((c, i) => {
        const e = from[i] ?? big[i];
        for (const [d, q] of [
          [-1.5, c],
          [1.5, e],
        ] as const) {
          const g: Cell = { ...q, key: `g:${q.key}`, x: e.x + d, y: y + d, o: 0.9, hot: false, v: undefined };
          cells.push(g);
          get.set(g.key, g);
        }
        if (z.mode === 'cell') cells.push({ key: `g0:${c.key}`, k: 'bare', x: e.x, y, w: e.w, h: BH, pen: 'g', v: '0', fs: z.fs, o: 1 });
      });
      if (z.mode !== 'cell' && !p.keep) cells.push({ key: `g0:${p.a}`, k: 'bare', x: from[0].x, y, w: from[from.length - 1].x + from[from.length - 1].w - from[0].x, h: BH, pen: 'g', v: '0', fs: z.fs, neg: true, o: 1 });
    }
    cells.unshift(...rings);
    return { cells, at: new Map(cells.map((c) => [c.key, c])), blocks, h: Math.max(bottom, v.op ? TOP + 2 * PITCH - 4 : 0) + 6, alt: v.alt };
  }

  /* ---- 動きを作る ---- */

  private moves(p: Pic, n: Pic, v: TileView): Move[] {
    const from = new Map<string, Cell>(),
      to = new Map<string, Cell>(),
      extra: Move[] = [];
    const P = (k: string): Cell => p.at.get(k)!,
      N = (k: string): Cell => n.at.get(k)!;
    /** 前の図の、もとになったタイル。同じ行 → まとめる前の項 → ほかの行（写し）の順にさがす */
    const source = (row: string, id: string): string[] => {
      const own = p.blocks.get(`${row}:${id}`);
      if (own) return own;
      for (const r of ['r0', 'r1', 'w', 'p']) {
        const b = p.blocks.get(`${r}:${id}`);
        if (b) return b;
      }
      return [];
    };
    const claimed = new Set<string>();
    /** 符号だけが変わった項：新しいタイル → もとのタイル（その場で裏返る） */
    const turned = new Map<string, Cell>();
    n.blocks.forEach((ks, name) => {
      const [row, id] = [name.slice(0, name.indexOf(':')), name.slice(name.indexOf(':') + 1)];
      const olds = v.merge?.[id];
      if (olds && v.move !== 'plug' && !p.blocks.has(name)) {
        const tiles = olds.flatMap((o) => (p.blocks.get(`${row}:${o}`) ?? source(row, o)).map(P));
        if (!tiles.length) return;
        if (olds.length === 1 && tiles.length === ks.length && N(ks[0]).pen === tiles[0].pen && !!N(ks[0]).neg !== !!tiles[0].neg) {
          ks.forEach((k, i) => turned.set(k, tiles[i]));
          const name1 = p.at.get(`${row}:${olds[0]}.L`);
          if (name1) turned.set(`${name}.L`, name1);
          return;
        }
        const unit = ks.length > 1 || tiles.length > olds.length || (this.size.mode !== 'chip' && tiles.every((c) => c.pen === tiles[0].pen) && tiles[0].pen !== 'b');
        if (unit && N(ks[0]).pen === tiles[0].pen) {
          const neg = !!N(ks[0]).neg,
            same = tiles.filter((c) => !!c.neg === neg),
            anti = tiles.filter((c) => !!c.neg !== neg);
          ks.forEach((k, i) => same[i] && from.set(k, same[i]));
          /* 符号が反対のタイルは、同じ文字のタイルの上に重なって、いっしょに消える */
          anti.forEach((c, i) => {
            const e = same[ks.length + i];
            if (e) {
              to.set(c.key, e);
              to.set(e.key, e);
            }
          });
        } else {
          from.set(ks[0], tiles[0]);
          tiles.slice(1).forEach((c) => {
            if (n.at.has(c.key)) extra.push({ a: { ...c, key: `x:${c.key}` }, dest: N(ks[0]), t: v.move === 'fall' ? [0.44, 0.92] : [0, 0.82], f: [0.86, 1], hide: true });
            else to.set(c.key, N(ks[0]));
          });
        }
        tiles.forEach((c) => claimed.add(c.key));
        return;
      }
      /* 代入した項は、もとの式の項の写し */
      const src = source(row, olds && v.move === 'plug' ? olds[0] : id);
      if (!src.length) return;
      ks.forEach((k, i) => {
        if (!p.at.has(k)) from.set(k, P(src[i % src.length]));
      });
      if (p.blocks.has(name)) {
        const used = new Set(ks.flatMap((k) => from.get(k)?.key ?? []));
        src.forEach((k, i) => {
          if (!n.at.has(k) && !used.has(k)) to.set(k, N(ks[i % ks.length]));
        });
        src.forEach((k) => claimed.add(k));
      }
    });
    /* 係数が 1 の文字に入れた値（計算が要らない）：id が変わっても、同じ数のタイルのまま */
    n.blocks.forEach((ks, name) => {
      const k = ks[0];
      if (ks.length !== 1 || p.at.has(k) || from.has(k)) return;
      const row = name.slice(0, name.indexOf(':'));
      const c = p.cells.find((q) => q.k === 'tile' && q.key.startsWith(`${row}:`) && !n.at.has(q.key) && !claimed.has(q.key) && !to.has(q.key) && q.v === N(k).v);
      if (c) {
        from.set(k, c);
        claimed.add(c.key);
      }
    });
    /* たての計算：上の2行の写しが、下の行へ降りる */
    if (v.move === 'fall')
      for (const c of n.cells) {
        if (!c.key.startsWith('g:')) continue;
        const o = p.at.get(c.key.slice(2));
        if (o) from.set(c.key, o);
      }

    if (v.move === 'put')
      for (const c of n.cells) {
        if (!c.key.startsWith('w:') || c.k !== 'tile') continue;
        const o = ['r0', 'r1'].map((r) => n.at.get(r + c.key.slice(1))).find((q) => q && q.o > 0.9);
        if (o) from.set(c.key, o);
      }
    /* 数の箱が分かれて、1組だけ残る（係数でわる）。タイルの数が 1/k にへっていたら、箱も k こに分ける */
    let split = 1;
    n.blocks.forEach((ks, name) => {
      const old = p.blocks.get(name);
      if (name.startsWith('w:') && old && old.length > ks.length && ks.length && N(ks[0]).pen !== 'b' && old.length % ks.length === 0) split = old.length / ks.length;
    });
    const box = [...n.blocks].find(([name, ks]) => name.startsWith('w:') && ks.length === 1 && N(ks[0]).pen === 'b' && !!v.merge?.[name.slice(2)]);
    const gapW = box ? N(box[1][0]).w + 4 : 0;
    if (split > 1 && split <= 6 && box && this.size.mode !== 'chip') {
      const b = N(box[1][0]),
        a = from.get(b.key);
      if (a && b.x + gapW * split < PW - 2)
        for (let i = 1; i < split; i++) {
          const via: Cell = { ...b, x: b.x + gapW * i };
          extra.push({ a: { ...b, key: `split${i}`, x: a.x, w: a.w }, via, dest: b, t: [0.2, 1], f: [0.68, 0.95], hide: true });
        }
    } else split = 1;

    /* 時間の割りふり */
    const order = (c: Cell): number => {
      /* 左から右へ（式の動きと同じ順）。同じまとまりのタイルは、いっしょに動く */
      const xs = [...new Set(n.cells.filter((q) => q.k === 'tile' && q.key.startsWith(c.key.slice(0, 3))).map((q) => q.key.split('.')[0].split('/')[0]))];
      return Math.max(0, xs.indexOf(c.key.split('.')[0].split('/')[0]));
    };
    const span = (c: Cell, has: boolean): readonly [number, number] => {
      if (v.move === 'flip' && has && c.k !== 'line') {
        const i = order(c);
        return [i / 3 + 0.02, (i + 1) / 3 - 0.02];
      }
      if (v.move === 'fall' && (c.key.startsWith('w:') || c.key.startsWith('g'))) {
        const col = c.pen === 'a' ? 0 : c.pen === 'c' ? 1 : 2;
        return [col * 0.22, 0.5 + col * 0.24];
      }
      if (v.move === 'plug' && c.key.startsWith('w:')) return c.key.includes('/') ? [0.42, 0.98] : [0, 0.45];
      if (v.move === 'put') return c.key.startsWith('w:') ? [0.52, 0.98] : [0.22, 0.5];
      return split > 1 && has ? [0.55, 0.98] : [0, 0.82];
    };
    const out: Move[] = [];
    for (const c of n.cells) {
      const old = p.at.get(c.key) ?? turned.get(c.key),
        a = old ?? from.get(c.key);
      if (a) {
        /* 分かれる箱は、先に数が変わる */
        const t: readonly [number, number] = split > 1 && box && c.key === box[1][0] ? [0, 0.3] : span(c, !!old);
        out.push({ a: { ...a, key: c.key }, b: c, t, ...(old ? {} : { hide: true }), ...(c.key.startsWith('g:') ? { word: [0.86, 0.96] as const } : {}) });
      } else {
        const late = v.move === 'fall' || v.move === 'plug' || v.move === 'put' ? 0.8 : 0.5;
        out.push({ b: c, t: [0, 0], f: c.key.startsWith('g0:') ? [0.86, 1] : [late, 1] });
      }
    }
    for (const c of p.cells) {
      if (n.at.has(c.key)) continue;
      const d = to.get(c.key);
      /* 写しのもとになったタイルは、はじめから新しいタイルが受けつぐ */
      const heir = [...from, ...turned].some(([k, a]) => a.key === c.key && k.slice(0, 2) === c.key.slice(0, 2));
      if (d) out.push({ a: c, dest: d, t: span(d, true), f: [0.72, 1] });
      else if (v.move === 'put' && c.key.startsWith('w:') && c.k === 'tile' && c.pen === 'b') {
        /* 求めた値の箱が、上の式の文字の場所へとんでいく */
        const goal = n.cells.find((q) => q.k === 'tile' && q.pen === 'b' && q.key.startsWith('r') && q.o > 0.9 && p.at.get(q.key)?.pen !== 'b');
        out.push({ a: c, ...(goal ? { dest: goal } : {}), t: [0, 0.4], f: [0.3, 0.44] });
      } else if (!heir) out.push({ a: c, t: [0, 0], f: v.move === 'vanish' && c.key.startsWith('g') ? [0.1, 0.7] : [0, 0.35] });
    }
    return [...out, ...extra];
  }
}

/* ---- 連立方程式を解く手（src/kit/simul.ts）に合わせる ---- */

const say = (e: { L: readonly Item[]; R: readonly Item[] }): string => plain(mx(`${plainMx(e.L)}=${plainMx(e.R)}`));
/** ax+by=c の形か（文字の順番も） */
const isStd = (e: SimEq, vars: readonly string[]): boolean => {
  const ks = e.L.map((t) => (t.k === 't' ? vars.findIndex((v) => monoKey(t.m) === `${v}1`) : -1));
  return ks.length > 0 && !ks.includes(-1) && (ks.length === 1 || (ks.length === 2 && ks[0] < ks[1])) && e.R.length === 1 && e.R[0].k === 't' && !monoDeg(e.R[0].m);
};

/** SimulView を、タイルの図の1枚にする。前の計算の行をおぼえておくので、順番に呼ぶ */
class Conv {
  private readonly S: Simul;
  private work: { L: readonly Item[]; R: readonly Item[] } | null = null;
  /** たてに計算したときの①と② */
  private pile: { rows: TileRow[]; cols: boolean } | null = null;
  constructor(S: Simul) {
    this.S = S;
  }
  to(v: SimulView): TileView {
    const { S } = this,
      [e0, e1] = v.eqs;
    const std = isStd(e0, S.vars) && isStd(e1, S.vars);
    const down = v.at === 'zero' || v.at === 'sum',
      stacked = v.at === 'stack' || v.at === 'flip' || (down && v.top !== undefined);
    const known: Known = v.at === 'meet' ? {} : v.known,
      done = v.at === 'done',
      solving = !stacked && (!!v.work || v.at === 'meet');
    const dim = (i: 0 | 1): number => {
      if (done || stacked || v.at === 'pick') return 1;
      if (v.at === 'plug' || v.at === 'back' || v.at === 'meet' || v.at === 'scale') return v.at === 'plug' || v.at === 'scale' || v.on === i ? 1 : 0.36;
      if (solving) return 0.36;
      return v.on === undefined || v.on === i ? 1 : 0.36;
    };
    const top = v.top ?? 0;
    const row = (i: 0 | 1): TileRow => {
      const e = v.eqs[i];
      return { id: `r${i}`, tag: e.tag, L: e.L, R: e.R, o: dim(i), known, line: stacked ? (i === top ? 0 : 1) : i, ...(done ? { ok: true } : {}) };
    };
    let rows: TileRow[] = [row(0), row(1)],
      cols = std;
    if (stacked) this.pile = { rows: [...rows], cols };
    else if (this.pile && !Object.keys(v.known).length && (v.at === 'solve' || (v.at === 'only' && v.work))) {
      rows = this.pile.rows.map((r) => ({ ...r, o: 0.36 }));
      cols = this.pile.cols;
    }
    const w = v.work ?? (v.at === 'meet' ? this.value(v) : null);
    /* 文字が2つとも消えるときは、「0」の札は、重なった 0 が消えてから出す */
    const gone = v.at === 'zero' && w?.L.length === 1 && w.L[0].k === 't' && w.L[0].c.n === 0;
    if (w && !done) rows.push({ id: 'w', L: gone ? [] : w.L, R: w.R, line: 2, ...(v.at === 'back' ? { known } : {}), ...(v.at === 'zero' ? { eq: '=' } : {}) });
    const alt0 = `タイルの図。${e0.tag}は ${say(e0)}、${e1.tag}は ${say(e1)}`;
    if (done) {
      /* さいごは、求めた2つの値を、下の行にならべる */
      const xs = [92, 232],
        [p, q] = S.vars;
      const last = this.work ?? { L: [], R: [] };
      const cur = last.L.length === 1 && last.L[0].k === 't' ? Object.keys(last.L[0].m)[0] : '';
      S.vars.forEach((u, i) => {
        /* 「x＝2」「y＝3」が、はじめから2つとも打たれているときは、計算の行が無い。2つの行の id が重ならないようにする */
        const mine = cur ? u === cur : i === 0;
        rows.push({ id: mine ? 'w' : 'p', L: mine && cur ? last.L : [term1(1, { [u]: 1 })], R: mine && cur ? last.R : [term1(S.root![u])], line: 2, ex: xs[i] });
      });
      return { rows, cols: std, ms: 1500, alt: `${alt0}。${name(p)} と ${name(q)} のタイルに値を入れると、どちらの式も、左と右が等しくなった` };
    }
    if (w) this.work = w;
    const ids = v.hot;
    return {
      rows,
      cols,
      ...(v.at === 'pick' || v.at === 'stack' ? { ring: ids } : {}),
      ...(v.at === 'meet' ? { hot: ids } : {}),
      ...(stacked && v.op ? { op: v.at === 'stack' ? v.op : '+' } : {}),
      merge: v.merge,
      ...(v.at === 'zero' ? { pairs: this.pairs(v), move: 'fall' as const, ms: 2600 } : {}),
      ...(v.at === 'sum' && stacked ? { move: 'vanish' as const, ms: 1300 } : {}),
      ...(v.at === 'flip' ? { move: 'flip' as const, ms: 2100 } : {}),
      ...(v.at === 'only' ? { ms: 900 } : {}),
      ...(v.at === 'plug' ? { move: 'plug' as const, ms: 2600 } : {}),
      ...(v.at === 'back' ? { move: 'put' as const, ms: 2600 } : {}),
      ...(v.at === 'scale' ? { ms: 1900 } : {}),
      ...(v.at === 'solve' ? { ms: 1900 } : {}),
      alt: `${alt0}${w ? `。計算している式は ${v.at === 'back' ? plain(mx(`${plugMx(w.L, known)}=${plugMx(w.R, known)}`)) : say(w)}` : ''}`,
    };
  }
  /** 「x＝4」の行。いま解き終わった式があれば、それを使う */
  private value(v: SimulView): { L: readonly Item[]; R: readonly Item[] } {
    const u = Object.keys(v.known)[0],
      w = this.work;
    if (w && w.L.length === 1 && w.L[0].k === 't' && monoKey(w.L[0].m) === `${u}1` && w.L[0].c.n === w.L[0].c.d) return w;
    return { L: [term1(1, { [u]: 1 })], R: [term1(v.known[u])] };
  }
  /** たての計算で、重なる項の組 */
  private pairs(v: SimulView): { a: string; b: string; keep?: string }[] {
    const L = v.work!.L;
    return Object.entries(v.merge).flatMap(([id, two]) => {
      if (two.length !== 2) return [];
      const left = L.find((t) => t.id === id);
      const t = [...v.eqs[0].L, ...v.eqs[1].L].some((q) => q.id === two[0]);
      return t ? [{ a: two[0], b: two[1], ...(left ? { keep: id } : {}) }] : [];
    });
  }
}
const name = (v: string): string => v.replace(/\\/g, '');

export interface SimulTiles {
  /** はじめの図（①と②） */
  start: Scene;
  /** S.solve に渡す */
  fig: SimulFig;
  tiles: TileFig;
}
/** 1つの連立方程式の、手ごとのタイルの図。o は S.solve に渡すものと同じにする。
 *  before は、解く前（や解いたあと）に出す図。大きさを決めるのに使い、before[0] が、はじめの図になる。look は、before に S に無い文字があるときの色 */
export function tilesFor(S: Simul, o: SimulSolveOpt = {}, before: readonly TileView[] = [], look: (m: Mono) => TermKind = S.look): SimulTiles {
  /* 1回、図なしで解いてみて、出てくる形をぜんぶ集める（タイルの大きさを、はじめに決めるため） */
  const seen: SimulView[] = [];
  const dry = steps().start(S.lines(), { label: '問題', goal: '解く', desc: '' });
  S.solve(dry, {
    ...o,
    fig: (v) => {
      seen.push(v);
      return null;
    },
  });
  const c1 = new Conv(S);
  const flat = seen.filter((v) => v.at !== 'none' && v.at !== 'many').map((v) => c1.to(v));
  const head: TileView = startView(S);
  const tiles = new TileFig(S.vars, look, [...before, head, ...flat]);
  const start = tiles.first(before[0] ?? head);
  const c2 = new Conv(S);
  return {
    start,
    tiles,
    fig: (v) => {
      /* 解が1組に決まらないときは、さいごに2直線のグラフを出す */
      if (v.at === 'none' || v.at === 'many') return { fig: S.graph(), ms: 1500 };
      return tiles.next(c2.to(v));
    },
  };
}
/** ①と②をならべただけの図 */
export function startView(S: Simul): TileView {
  const [a, b] = S.eqs;
  return {
    rows: S.eqs.map((e, i) => ({ id: `r${i}`, tag: e.tag, L: e.L, R: e.R })),
    cols: isStd(a, S.vars) && isStd(b, S.vars),
    alt: `タイルの図。${a.tag}は ${say(a)}、${b.tag}は ${say(b)}`,
  };
}
/** タイル1枚の値（たしかめに使う） */
export const rowSum = (its: readonly Item[], known: Known): number =>
  its.reduce((s, t) => s + (t.k === 't' ? qnum(t.c) * Object.keys(t.m).reduce((m, k) => m * qnum(known[k]), 1) : qnum(t.c) * rowSum(t.ts, known)), 0);
