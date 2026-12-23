/* タイルの図。多項式を「形のちがうタイル」で表す。画面には依存しない。
 *
 *   x は青い棒、y は緑の棒（少し短い）、1 はだいだいの小さい正方形、x² は1辺が x の大きい正方形、xy はたて y・よこ x の長方形。
 *   形がちがうものは、まとめられない。だから「なぜ x と x² は同類項ではないのか」が、文を読まなくても見える。
 *   負の項は、色をぬらない「うら返し」のタイル（− の印つき）。表とうらが重なると、消えて 0 になる。中1の「文字式の計算」と同じ約束。
 *
 * タイル1枚ずつに id があるので、式の項が動くと、同じタイルがいっしょに動く。
 * 幅に入らないときは TooWide、タイルにできない式（分数・小数・大きい数）は NoFig を投げる。使う側は、小さいタイルか、図なしで解きなおす。 */
import { PW, at, boxAt, paper } from '../../figure/chart.ts';
import { seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { termMx, type Term } from '../../kit/algebra.ts';
import type { StepOpt } from '../../kit/build.ts';
import { passing } from '../../kit/fracexp.ts';
import { mWidth, mx } from '../../math/m.ts';
import { monoDeg, monoKey, type Mono } from '../../math/poly.ts';

export class TooWide extends Error {}
export class NoFig extends Error {}

export interface Tl {
  id: string;
  /** 文字の部分（'' は数） */
  k: string;
  neg: boolean;
}
export interface Blk {
  id: string;
  ts: readonly Tl[];
  /** 1行の枚数。省くと、たてに積む */
  per?: number;
  label?: string;
  /** うち消し合う：[重ねるタイル, 相手の id] */
  onto?: readonly (readonly [Tl, string])[];
  /** うすく書く */
  dim?: boolean;
}
export interface Zone {
  id: string;
  rows: readonly (readonly (Blk | null)[])[];
  frame?: boolean;
  head?: string;
  tail?: string;
  /** わくの上の名前（A、B など） */
  top?: string;
  /** 行の左の文字（たての計算） */
  side?: readonly string[];
  /** 列の下の文字。省くと、1行目の Blk の label */
  feet?: readonly string[];
  /** うすくする行（番号） */
  dim?: readonly number[];
  /** 中に大きく書く文字（空の（　）など） */
  word?: string;
  /** 外がわのわく（かっこの中のかっこ）。同じ id のものが、1つのわくに入る。head は、外がわのわくの前の記号 */
  wrap?: { id: string; head?: string };
}
export interface Size {
  U: number;
  L: number;
  Y: number;
}
export const SIZES: readonly Size[] = [
  { U: 18, L: 44, Y: 29 },
  { U: 16, L: 38, Y: 26 },
  { U: 14, L: 33, Y: 23 },
  { U: 12.5, L: 28, Y: 19 },
  { U: 11, L: 24, Y: 16.5 },
];
const GAP = 3;
const MAX_H = 196;
const tw = (v: string, s: number): number => mWidth(mx(v)) * s;

export class Stage {
  private readonly s: Size;
  private readonly vars: readonly string[];
  private readonly map = new Map<string, Tl[]>();
  private readonly pers = new Map<string, number>();
  private readonly made: { s: Scene; h: number }[] = [];
  private last: Scene | null = null;
  private n = 0;

  constructor(s: Size, vars: readonly string[]) {
    this.s = s;
    this.vars = vars;
    if (vars.length > 3) throw new NoFig();
  }

  /* ---- 項とタイル ---- */

  /** 文字の部分の、形と色 */
  look(m: string): { w: number; h: number; pen: Pen; name: string } {
    const { U, L, Y } = this.s,
      [x, y, z] = this.vars;
    if (!m) return { w: U, h: U, pen: 'b', name: '' };
    if (m === `${x}1`) return { w: L, h: U, pen: 'a', name: x };
    if (y && m === `${y}1`) return { w: Y, h: U, pen: 'c', name: y };
    if (z && m === `${z}1`) return { w: (L + U) / 2, h: U, pen: 'd', name: z };
    if (m === `${x}2`) return { w: L, h: L, pen: 'e', name: `${x}^2` };
    if (y && m === `${y}2`) return { w: Y, h: Y, pen: 'c', name: `${y}^2` };
    if (y && m === `${x}1${y}1`) return { w: L, h: Y, pen: 'd', name: `${x}${y}` };
    throw new NoFig();
  }
  tiles(t: Term): Tl[] {
    const old = this.map.get(t.id);
    if (old) return old;
    if (t.c.d !== 1 || t.dec || Math.abs(t.c.n) > 40) throw new NoFig();
    const k = monoKey(t.m);
    this.look(k);
    const a = Array.from({ length: Math.abs(t.c.n) }, (): Tl => ({ id: `t${++this.n}`, k, neg: t.c.n < 0 }));
    this.map.set(t.id, a);
    return a;
  }
  put(id: string, ts: Tl[], per?: number): void {
    this.map.set(id, ts);
    if (per) this.pers.set(id, per);
    else this.pers.delete(id);
  }
  /** 写しをふやす */
  copy(ts: readonly Tl[]): Tl[] {
    return ts.map((t) => ({ ...t, id: `t${++this.n}` }));
  }
  static turn = (ts: readonly Tl[]): Tl[] => ts.map((t) => ({ ...t, neg: !t.neg }));
  /** 項1つのタイルのまとまり */
  blk(t: Term, line: boolean = false): Blk {
    const ts = this.tiles(t),
      per = line ? Math.max(1, ts.length) : this.pers.get(t.id);
    return { id: t.id, ts, label: t.c.n ? termMx(t) : '', ...(per ? { per } : {}) };
  }

  /* ---- ならべる ---- */

  private shape(b: Blk): { p: { t: Tl; x: number; y: number }[]; w: number; h: number } {
    if (!b.ts.length) return { p: [], w: b.label ? tw(b.label, 15) : 0, h: this.s.U };
    const L = this.look(b.ts[0].k),
      thin = L.h === this.s.U && !b.per,
      pw = L.w + GAP,
      ph = L.h + GAP,
      n = b.ts.length;
    const p: { t: Tl; x: number; y: number }[] = [];
    if (thin) {
      /* 5枚までは、たてに1列。それより多いときは、列をふやして、下からつめる */
      const cols = Math.ceil(n / 5),
        R = Math.ceil(n / cols);
      b.ts.forEach((t, i) => p.push({ t, x: (i % cols) * pw, y: (R - 1 - Math.floor(i / cols)) * ph }));
      return { p, w: cols * pw - GAP, h: R * ph - GAP };
    }
    const per = b.per ?? (n <= 3 ? n : Math.ceil(n / 2));
    const R = Math.ceil(n / per);
    b.ts.forEach((t, i) => p.push({ t, x: (i % per) * pw, y: (R - 1 - Math.floor(i / per)) * ph }));
    return { p, w: Math.min(per, n) * pw - GAP, h: R * ph - GAP };
  }
  private tile(t: Tl, x: number, y: number, o?: number, gone?: 'on' | 'under'): El[] {
    const L = this.look(t.k),
      op = o === undefined ? {} : { o };
    if (gone) {
      const e: El[] = [boxAt(t.id, x, y, L.w, L.h, { pen: 'g', fill: gone === 'on' ? 0.03 : 0.12, w: 1.4, dash: true })];
      if (gone === 'on') e.push(seg(`${t.id}k`, at(x + 2, y + L.h - 2), at(x + L.w - 2, y + 2), { pen: 'e', w: 2 }));
      return e;
    }
    const e: El[] = [boxAt(t.id, x, y, L.w, L.h, { pen: L.pen, fill: t.neg ? 0.03 : 0.42, w: 1.7, ...op })];
    const cx = x + L.w / 2,
      cy = y + L.h / 2;
    if (L.name) e.push(txt(`${t.id}t`, at(cx, cy), `${t.neg ? '-' : ''}${L.name}`, { size: Math.min(this.s.U * 0.8, 14), pen: L.pen, ...op }));
    else if (t.neg) e.push(seg(`${t.id}m`, at(cx - L.w * 0.24, cy), at(cx + L.w * 0.24, cy), { pen: L.pen, w: 2, enter: 'fade', ...op }));
    return e;
  }
  private board(zs: readonly Zone[], alt: string): { s: Scene; h: number } {
    const HS = 18,
      PAD = 7;
    const deep = zs.some((z) => z.wrap) ? PAD : 0;
    const top = (zs.some((z) => z.top) ? 20 : 0) + deep;
    /* 行ごとの高さ・列ごとの幅を先に出す */
    const info = zs.map((z) => {
      const sh = z.rows.map((r) => r.map((b) => (b ? this.shape(b) : null)));
      const nc = Math.max(0, ...z.rows.map((r) => r.length));
      const feet = Array.from({ length: nc }, (_, j) => z.feet?.[j] ?? z.rows.find((r) => r[j])?.[j]?.label ?? '');
      const cw = Array.from({ length: nc }, (_, j) => Math.max(...sh.map((r) => r[j]?.w ?? 0), feet[j] ? tw(feet[j], 15) : 0, 6));
      const rh = sh.map((r) => Math.max(this.s.U, ...r.map((b) => b?.h ?? 0)));
      /* たての計算では、上の式と下の式のあいだをあける */
      const rg = z.side ? 11 : GAP + 2;
      return { z, sh, feet, cw, rh, rg, h: z.word ? Math.max(36, this.s.U * 2) : rh.reduce((a, b) => a + b + rg, -rg) };
    });
    const mh = Math.max(this.s.U, ...info.map((i) => i.h)),
      y0 = top + PAD + 2,
      base = y0 + mh;
    const els: El[] = [],
      back: El[] = [];
    /* 項の名前に指数があるときは、タイルにさわらないように、少し下げる */
    const low = info.some((i) => i.feet.some((f) => f.includes('^'))) ? 4 : 0;
    let x = 0;
    let count = 0;
    let outer = 0;
    info.forEach(({ z, sh, feet, cw, rh, rg, h }, zi) => {
      if (zi) x += 11;
      if (z.wrap && zs[zi - 1]?.wrap?.id !== z.wrap.id) {
        if (z.wrap.head) {
          const w = tw(z.wrap.head, 24);
          els.push(txt(`${z.wrap.id}h`, at(x + w / 2, base - mh / 2), z.wrap.head, { size: 24, pen: 'e', bold: true }));
          x += w + 5;
        }
        outer = x;
        x += PAD + 2;
      }
      const yTop = base - h;
      const cy = yTop + h / 2;
      const word = (id: string, v: string, size: number): void => {
        const w = tw(v, size);
        els.push(txt(id, at(x + w / 2, z.frame && !z.word ? cy : base - (z.word ? h : mh) / 2), v, { size, pen: v === '=' || v === '+' ? 'k' : 'e', bold: true }));
        x += w + 5;
      };
      if (z.head) word(`${z.id}h`, z.head, z.head === '-' ? 26 : HS);
      if (z.side) {
        const w = Math.max(...z.side.map((q) => tw(q || 'A', HS)));
        let y = yTop;
        z.side.forEach((q, r) => {
          if (q) els.push(txt(`${z.id}s${r}`, at(x + w / 2, y + rh[r] / 2), q, { size: HS, bold: true, pen: q.startsWith('-') ? 'e' : 'k' }));
          y += rh[r] + rg;
        });
        x += w + 10;
      }
      const fx = x;
      if (z.frame) x += PAD;
      if (z.word) {
        const w = 58;
        els.push(txt(`${z.id}w`, at(x + w / 2, cy), z.word, { size: 24, pen: 'd', bold: true }));
        x += w;
      }
      cw.forEach((w, j) => {
        if (j) x += 10;
        let y = yTop;
        z.rows.forEach((r, ri) => {
          const b = r[j],
            s = sh[ri][j];
          if (b && s) {
            const hit = new Map((b.onto ?? []).map(([t, id]) => [id, t]));
            const dx = x + (w - s.w) / 2,
              dy = y + (rh[ri] - s.h);
            const o = z.dim?.includes(ri) || b.dim ? 0.2 : undefined;
            for (const q of s.p) {
              const on = hit.get(q.t.id);
              els.push(...this.tile(q.t, dx + q.x, dy + q.y, o, on ? 'under' : undefined));
              if (on) els.push(...this.tile(on, dx + q.x, dy + q.y, o, 'on'));
              count++;
            }
          }
          y += rh[ri] + rg;
        });
        const foot = feet[j];
        const first = z.rows.map((r) => r[j]).find((b) => b);
        if (foot) els.push(txt(`${first?.id ?? `${z.id}${j}`}l`, at(x + w / 2, base + (deep ? PAD * 2 : z.frame ? PAD : 0) + 13 + low), foot, { size: 15, pen: first?.ts.length ? this.look(first.ts[0].k).pen : 'k', bold: true }));
        x += w;
      });
      if (z.frame) {
        x += PAD;
        back.push(boxAt(`${z.id}f`, fx, yTop - PAD, x - fx, h + PAD * 2, { pen: 'd', fill: 0.06, w: 1.8 }));
      }
      if (z.top) els.push(txt(`${z.id}p`, at((fx + x) / 2, yTop - (z.frame ? PAD : 0) - 11), z.top, { size: 16, pen: 'd', bold: true }));
      if (z.tail) {
        x += 5;
        word(`${z.id}a`, z.tail, HS);
        x -= 5;
      }
      if (z.wrap && zs[zi + 1]?.wrap?.id !== z.wrap.id) {
        x += PAD + 2;
        const hh = Math.max(...info.filter((i) => i.z.wrap?.id === z.wrap!.id).map((i) => i.h));
        back.unshift(boxAt(`${z.wrap.id}f`, outer, base - hh - PAD * 2, x - outer, hh + PAD * 4, { pen: 'd', fill: 0.05, w: 1.8 }));
      }
    });
    if (x > PW) throw new TooWide();
    if (count > 80) throw new TooWide();
    const h = base + PAD + deep + 26 + low;
    if (h > MAX_H) throw new TooWide();
    const dx = (PW - x) / 2;
    const m = (q: readonly [number, number]): readonly [number, number] => [q[0] + dx, q[1]];
    const out = [...back, ...els].map((e): El => (e.k === 'txt' ? { ...e, p: m(e.p) } : e.k === 'poly' ? { ...e, p: e.p.map(m) } : e.k === 'seg' ? { ...e, a: m(e.a), b: m(e.b) } : e));
    if (!count && !zs.some((z) => z.word)) out.push(txt('zero', at(PW / 2, base - mh / 2), '0', { size: 26, bold: true, pen: 'b' }));
    return { s: paper(out, h, alt), h };
  }
  /** つぎの図。via は、とちゅうで通る形（重なってから消える、など） */
  show(zs: readonly Zone[], alt: string, via?: readonly Zone[]): Pick<StepOpt, 'fig' | 'tween' | 'ms'> {
    const b = this.board(zs, alt),
      a = this.last;
    this.made.push(b);
    this.last = b.s;
    if (!a) return { fig: b.s };
    if (!via) return { fig: b.s, tween: passing(a, [[b.s, 1]]), ms: 1200 };
    const v = this.board(via, alt);
    this.made.push(v);
    return {
      fig: b.s,
      tween: passing(a, [
        [v.s, 0.42],
        [v.s, 0.22],
        [b.s, 0.36],
      ]),
      ms: 2600,
    };
  }
  /** どの手の図も、同じ高さにそろえる（手ごとに高さが変わると、画面がゆれる）。解き終わったら1回よぶ */
  finish(): void {
    const H = Math.max(...this.made.map((m) => m.h));
    for (const { s, h } of this.made) {
      const dy = (H - h) / 2;
      s.view = { ...s.view, y0: -h - dy, y1: dy };
      s.h = H + 16;
    }
  }
}

/** 大きいタイルから順にためして、どの手も入るものを使う。どれもだめなら、図なし（null）で解く */
export function withStage<T>(vars: readonly string[], f: (s: Stage | null) => T): T {
  for (const s of SIZES) {
    try {
      const st = new Stage(s, vars),
        r = f(st);
      st.finish();
      return r;
    } catch (e) {
      if (e instanceof TooWide) continue;
      if (e instanceof NoFig) break;
      throw e;
    }
  }
  return f(null);
}

/** まとめ・「なぜ？」に使う、項をならべただけの図 */
export function tilesFig(ts: readonly Term[], vars: readonly string[], alt: string, size: number = 0): Scene {
  for (const s of SIZES.slice(size)) {
    try {
      const st = new Stage(s, vars),
        r = st.show([{ id: 'z', rows: [ts.map((t) => st.blk(t))] }], alt);
      return r.fig!;
    } catch (e) {
      if (!(e instanceof TooWide)) throw e;
    }
  }
  throw new NoFig();
}
export const hasDeg2 = (ts: readonly { m: Mono }[]): boolean => ts.some((t) => monoDeg(t.m) > 1);
