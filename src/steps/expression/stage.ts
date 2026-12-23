/* 式の木（tree.ts）と、タイルの図（tiles.ts）をつなぐ。画面には依存しない。
 *
 * 1つの項は、係数の数だけのタイル。タイル1枚ずつに id があり、式の1手で動くタイルは、いつも同じ id のまま動く。
 * だから「項が集まる」「配られて行がふえる」「うら返る」「重なって消える」が、式と図で同時に起こる。
 *
 * かけ算・わり算は「行」で見せる：
 *   3(2x-1) … 同じ行を3つにふやす      (6x-3)÷3 … 3つの行に分ける
 *   [2/3](3x-6) … 3つの行に分けて、2行だけ使う      [2x-1/3]×6 … 帯の3分の1を6個集めて、帯2本にする
 *
 * タイルにできない式（分数の係数・小数・大きい数）は NoFig を投げる。使う側は、ほかの図か、図なしで解きなおす。
 * 幅に入らないときは TooWide。使う側は、1つ小さいタイルで解きなおす。 */
import { ease, type Scene } from '../../figure/scene.ts';
import { termMx } from '../../kit/algebra.ts';
import type { StepOpt } from '../../kit/build.ts';
import { nMx } from '../../math/num.ts';
import { monoDeg, monoKey, monoMx, type Mono } from '../../math/poly.ts';
import { PEN, TooWide, board, boardTween, part, toScene, unease, type Blk, type Board, type Kd, type MoveOpt, type Size, type Tl, type Zone } from './tiles.ts';
import { isNum, sumMx, type FFac, type NFac, type Nd, type Prod, type Sum, type Tm } from './tree.ts';

/** タイルの図にはできない式 */
export class NoFig extends Error {}
/** 図の高さの上限（px）。これより高いと、スマホで式が下にかくれる */
const MAX_H = 206;
type Rows = Tl[][][];
type Like = { id: string; c: { n: number; d: number }; m: Mono };

export interface ShowOpt extends MoveOpt {
  /** いったんこの形を通る（重なってから消える、など） */
  via?: () => Board;
  ms?: number;
}

export class Stage {
  /** その問題の、いちばん高い図に合わせた高さ（手ごとに図の高さが変わると、画面がゆれる） */
  private H = 0;
  private last: Board | null = null;
  private readonly made: { fig: Scene; h: number }[] = [];
  private readonly tl = new Map<string, Tl[]>();
  private readonly per = new Map<string, number>();
  private readonly onto = new Map<string, readonly (readonly [Tl, string])[]>();
  private readonly lab = new Map<string, string>();
  private readonly pz = new Map<string, Zone | null>();
  /** 前の手で、もう行の形になっているタイル（1つめの項の id → 行） */
  private readonly ready = new Map<string, Rows>();
  private n = 0;
  readonly size: Size;
  readonly vars: readonly string[];

  constructor(size: Size, vars: readonly string[]) {
    this.size = size;
    this.vars = vars;
    if (vars.length > 2) throw new NoFig();
  }

  /* ---- 項とタイル ---- */

  kd(m: Mono): Kd {
    if (!monoDeg(m)) return 'c';
    const i = this.vars.findIndex((v) => monoKey(m) === v + '1');
    if (i < 0 || i > 1) throw new NoFig();
    return i ? 'y' : 'x';
  }
  private fresh(kd: Kd, n: number, neg: boolean): Tl[] {
    return Array.from({ length: n }, () => ({ id: `t${++this.n}`, kd, neg }));
  }
  tiles(t: { id: string; c: { n: number; d: number }; m: Mono }): Tl[] {
    const old = this.tl.get(t.id);
    if (old) return old;
    const kd = this.kd(t.m);
    if (t.c.d !== 1 || Math.abs(t.c.n) > 40) throw new NoFig();
    const a = this.fresh(kd, Math.abs(t.c.n), t.c.n < 0);
    this.tl.set(t.id, a);
    return a;
  }
  /** この項のタイルを決める。per は1行の枚数、lab は下の文字の id（前の図の文字とつなぐ） */
  put(id: string, ts: Tl[], o: { per?: number; lab?: string; onto?: readonly (readonly [Tl, string])[] } = {}): void {
    this.tl.set(id, ts);
    if (o.per) this.per.set(id, o.per);
    else this.per.delete(id);
    if (o.lab) this.lab.set(id, o.lab);
    if (o.onto) this.onto.set(id, o.onto);
    else this.onto.delete(id);
  }
  labOf(id: string): string {
    return this.lab.get(id) ?? id;
  }
  /** うら返したタイル（id は同じ） */
  static turn = (ts: readonly Tl[]): Tl[] => ts.map((t) => ({ ...t, neg: !t.neg }));

  /* ---- かたまり ---- */

  zone(id: string, z: Zone | null): void {
    this.pz.set(id, z);
  }
  /** 決めておいた形をやめて、式のとおりの形にもどす */
  drop(id: string): void {
    this.pz.delete(id);
  }
  /** かっこのまとまりに、式の名前（A、B）をつけて見せる。代入する前の図 */
  named(root: Sum, names: readonly string[]): void {
    root.a.forEach((n, i) => {
      if (n.k === 't') this.pz.set(n.id, { id: n.id, frame: 'all', top: names[i], blks: [this.blk(n)] });
      else {
        const g = n.fs.find((f) => f.k === 'g'),
          t = n.fs.find((f) => f.k === 'n' && !f.hot);
        const ts = g && g.k === 'g' ? g.a.a : t && t.k === 'n' ? [{ ...t, k: 't' as const }] : [];
        if (!ts.length || !ts.every((q): q is Tm => q.k === 't')) throw new NoFig();
        this.pz.set(n.id, { id: n.id, frame: 'all', top: names[i], blks: ts.map((q) => this.blk(q)) });
      }
    });
  }
  /** 名前をつけた図をやめて、式のとおりの形にもどす */
  unname(root: Sum): void {
    root.a.forEach((n) => this.pz.delete(n.id));
  }
  private blk(t: Tm): Blk {
    const per = this.per.get(t.id),
      onto = this.onto.get(t.id);
    return { id: this.labOf(t.id), ts: this.tiles(t), label: t.raw ?? termMx(t), ...(per ? { per } : {}), ...(onto ? { onto } : {}) };
  }
  private zonesOf(a: readonly Nd[], pre: string): Zone[] {
    const out: Zone[] = [];
    let run: Blk[] = [];
    const flush = (): void => {
      if (run.length) out.push({ id: `${pre}${out.length}`, blks: run });
      run = [];
    };
    for (const n of a) {
      const own = this.pz.get(n.id);
      /* null は「となりのまとまりに、いっしょに書いてある」印 */
      if (own === null) continue;
      if (own) {
        flush();
        out.push(own);
      } else if (n.k === 't') {
        if (n.c.n !== 0) run.push(this.blk(n));
      } else {
        flush();
        out.push(this.first(n));
      }
    }
    flush();
    return out;
  }
  /** かけ算・わり算・かっこの、はじめの形 */
  private first(n: Prod): Zone {
    const g = n.fs.find((f) => f.k === 'g'),
      ff = n.fs.find((f): f is FFac => f.k === 'f');
    const sg = n.s < 0 ? '-' : '',
      minus = sg ? { head: '-' } : {};
    const ks = n.fs.filter((f): f is NFac => f.k === 'n');
    if (ff) return this.bar(n, ff, ks);
    /* かける数・わる数の書き方。負の数には、式と同じように（ ）をつける */
    const val = (f: NFac): string => (f.c.n < 0 && (f.par || f.o !== '') ? `(${nMx(f.c, !!f.dec)})` : nMx(f.c, !!f.dec));
    /** わる数の分子、かける数の分母の数だけ、行に分けておく */
    const split = (f: NFac): number => (f.o === '/' ? Math.abs(f.c.n) : f.c.d);
    if (g && g.k === 'g') {
      if (n.fs.length > 2 || (ks[0] && !isNum(ks[0]))) throw new NoFig();
      const ts = g.a.a,
        f = ks[0];
      if (!ts.every((t): t is Tm => t.k === 't')) {
        /* かっこの中のかっこ */
        if (f && (f.o === '/' || n.fs[0] === g || f.c.d !== 1)) throw new NoFig();
        return { id: n.id, frame: 'all', ...(f ? { head: `${sg}${val(f)}×` } : minus), kids: this.zonesOf(ts, `${n.id}z`) };
      }
      if (!f) return { id: n.id, frame: 'all', ...minus, blks: ts.map((t) => this.blk(t)) };
      if (!f.c.n || (f.c.d === 1 && Math.abs(f.c.n) < 2)) throw new NoFig();
      const z = { id: n.id, frame: 'all' as const, rows: this.cut(ts, split(f)), feet: ts.map((t) => this.foot(t.id, termMx(t), t.m)) };
      if (n.fs[0] === g) return { ...z, ...minus, tail: `${f.o === '/' ? '÷' : '×'}${val(f)}` };
      return { ...z, head: `${sg}${val(f)}×` };
    }
    /* −(−3x) のように、項が1つだけのかっこ */
    if (n.fs.length === 1 && ks[0]) return { id: n.id, frame: 'all', ...minus, blks: [this.blk({ ...ks[0], k: 't' })] };
    /* 3x×(−4)、12x÷(−4)、2×(−5)、8x÷[2/3] */
    if (n.fs.length !== 2) throw new NoFig();
    const b = ks.find((f) => !f.hot)!,
      k = ks.find((f) => f.hot)!;
    if (!b || !k || b.c.d !== 1 || !b.c.n || !k.c.n || (k.c.d === 1 && Math.abs(k.c.n) < 2)) throw new NoFig();
    /* 15x÷10 のように、わり切れないとき */
    if (k.o === '/' && k.c.d === 1 && b.c.n % k.c.n) return { id: n.id, frame: 'all', ...minus, tail: `÷${val(k)}`, blks: [this.blk({ ...b, k: 't' })] };
    const z = { id: n.id, frame: 'all' as const, rows: this.cut([b], split(k)), feet: [this.foot(b.id, termMx({ ...b, k: 't' }), b.m)] };
    if (n.fs[0] === k) return { ...z, head: `${sg}${val(k)}×` };
    return { ...z, ...minus, tail: `${k.o === '/' ? '÷' : '×'}${val(k)}` };
  }

  /** 15x÷10：x を10等分した1つ分が、15個。g こずつまとめると、約分した形（2等分した1つ分が3個）になる */
  pieces(id: string, b: Like, d: number, g: number, o: { neg: boolean; foot: string }): Zone {
    const D = d / g,
      a = this.tiles(b).filter((_, i) => i % g === 0),
      n = Math.ceil(a.length / D),
      /* 約分しても、帯1本（x）の長さは変えない */
      w = Math.min(230, Math.max(110, d * 13)),
      cells = a.map((t): Tl => ({ ...t, w: w / D }));
    return { id, ...(o.neg ? { head: '-' } : {}), top: monoMx(b.m), bars: { w, d: D, rows: Array.from({ length: n }, (_, r) => cells.slice(r * D, (r + 1) * D)) }, feet: [this.foot(b.id, o.foot, b.m)] };
  }

  /* ---- 分数の帯：[2x−1/3]×6 ---- */

  private cells(id: string, n: number, w: number): Tl[] {
    return Array.from({ length: n }, (_, i): Tl => ({ id: `${id}-${i}`, kd: 'f', neg: false, w }));
  }
  /** 帯1本の幅。中のタイルをならべた長さに合わせる（帯が、そのままタイルの行に変わるように） */
  private barW(ts: readonly Tm[]): number {
    const s = this.size,
      one = { x: s.L, y: s.Y, c: s.U, f: 0 };
    const w = ts.reduce((a, t) => a + this.tiles(t).length * (one[this.kd(t.m)] + s.g), 0) + (ts.length - 1) * (s.cg ?? 12) + (s.pad ?? 7) * 2;
    return Math.min(210, Math.max(96, w));
  }
  private bar(n: Prod, ff: FFac, ks: readonly NFac[]): Zone {
    const ts = ff.a.a,
      sg = n.s < 0 ? '-' : '';
    if (!ts.every((t): t is Tm => t.k === 't')) throw new NoFig();
    /* [6x−9/3] は、わり算と同じ */
    if (!ks.length) return { id: n.id, frame: 'all', ...(sg ? { head: '-' } : {}), tail: `÷${ff.d}`, rows: this.cut(ts, ff.d), feet: ts.map((t) => this.foot(t.id, termMx(t), t.m)) };
    const k = ks[0];
    if (ks.length > 1 || k.o === '/' || !isNum(k) || k.c.d !== 1 || !k.c.n || k.c.n % ff.d) throw new NoFig();
    const w = this.barW(ts),
      v = k.c.n < 0 && (k.par || k.o !== '') ? `(${nMx(k.c)})` : nMx(k.c);
    return { id: n.id, ...(n.fs[0] === ff ? { ...(sg ? { head: '-' } : {}), tail: `×${v}` } : { head: `${sg}${v}×` }), top: sumMx(ff.a, null), bars: { w, d: ff.d, rows: [this.cells(ff.id, 1, w / ff.d)] } };
  }
  /** 帯のます1つを k こにふやす。d こ集まると、帯1本（分子の式1つ分）になる */
  fill(n: Prod, ff: FFac, k: number, neg: boolean): ShowOpt {
    const ts = ff.a.a as Tm[],
      w = this.barW(ts),
      a = this.cells(ff.id, k, w / ff.d);
    this.zone(n.id, { id: n.id, ...(neg ? { head: '-' } : {}), top: sumMx(ff.a, null), bars: { w, d: ff.d, rows: Array.from({ length: k / ff.d }, (_, r) => a.slice(r * ff.d, (r + 1) * ff.d)) } });
    return { from: new Map(a.slice(1).map((t) => [t.id, a[0].id])) };
  }
  /** 帯を、中身のタイルの行に変える。できた行は、つぎに（ ）をはずすときも使う */
  unpack(ff: FFac, m: number, neg: boolean): Zone {
    const ts = ff.a.a as Tm[],
      { rows } = this.take(ts, m, 1);
    this.ready.set(ts[0].id, rows);
    return { id: '', frame: 'each', ...(neg ? { head: '-' } : {}), top: sumMx(ff.a, null), rows };
  }
  foot(id: string, v: string, m: Mono): { id: string; v: string; pen: 'a' | 'b' | 'c' | 'd' | 'e' | 'g' | 'k' } {
    return { id: `${this.labOf(id)}-l`, v, pen: PEN[this.kd(m)] };
  }
  /** タイルを k 行に分けてならべる。rows[行][項] */
  cut(ts: readonly Like[], k: number): Rows {
    if (ts.some((t) => t.c.d !== 1 || t.c.n % k !== 0)) throw new NoFig();
    return Array.from({ length: k }, (_, r) =>
      ts.map((t) => {
        const a = this.tiles(t),
          q = a.length / k;
        return a.slice(r * q, (r + 1) * q);
      }),
    );
  }
  /** n/d 倍：d 行に分けて、n 行をとる（整数倍なら d は 1）。行が足りなければ、1行目の写しをふやす。
   *  from は、ふえたタイルがどのタイルから分かれて出たか。off は、使わない行の数（うしろの off 行） */
  take(ts: readonly Like[], n: number, d: number): { rows: Rows; from: Map<string, string>; off: number } {
    const from = new Map<string, string>(),
      made = d === 1 ? this.ready.get(ts[0].id) : undefined;
    if (made && made.length === n) return { rows: made, from, off: 0 };
    const rows = this.cut(ts, d);
    for (let r = d; r < n; r++)
      rows.push(
        rows[0].map((a) =>
          a.map((t) => {
            const id = `t${++this.n}`;
            from.set(id, t.id);
            return { ...t, id };
          }),
        ),
      );
    return { rows, from, off: Math.max(0, d - n) };
  }

  /* ---- 図 ---- */

  private build(root: Sum, alt: string): Board {
    return this.lay(this.zonesOf(root.a, 'z'), alt);
  }
  /** まとまりのならびを、板にする（木を使わない図のとき） */
  lay(zs: readonly Zone[], alt: string): Board {
    const b = board(zs, this.size, { alt });
    if (b.h > MAX_H || b.puts.length > 84) throw new TooWide();
    return b;
  }
  /** いまの木の図。前の図からの動きもつける */
  show(root: Sum, alt: string, o: ShowOpt = {}): Pick<StepOpt, 'fig' | 'tween' | 'ms'> {
    return this.film(this.build(root, alt), o);
  }
  /** 板を、つぎの図にする。前の板からの動きもつける */
  film(b: Board, o: ShowOpt = {}): Pick<StepOpt, 'fig' | 'tween' | 'ms'> {
    const a = this.last;
    this.last = b;
    this.H = Math.max(this.H, b.h);
    const via = o.via?.();
    if (via) this.H = Math.max(this.H, via.h);
    const fig = toScene(b, this.size, this.vars, b.h);
    this.made.push({ fig, h: b.h });
    if (!a) return { fig };
    let f: ((t: number) => Scene) | null = null;
    const make = (): ((t: number) => Scene) => {
      if (!via) return boardTween(a, b, this.size, this.vars, this.H, o);
      const p = boardTween(a, via, this.size, this.vars, this.H, o),
        q = boardTween(via, b, this.size, this.vars, this.H, {});
      /* 重なる → 少し止まって、うち消し合うのを見せる → 残りだけになる */
      return (t) => {
        const s = unease(Math.min(1, Math.max(0, t)));
        return s < 0.7 ? p(ease(part(s, 0, 0.42))) : q(ease(part(s, 0.7, 1)));
      };
    };
    return { fig, tween: (t) => (f ??= make())(t), ms: o.ms ?? (o.flip?.size ? 4000 : via ? 2800 : 1400) };
  }
  /** とちゅうの形だけを作る（via に渡す） */
  peek(root: Sum, alt: string): Board {
    return this.build(root, alt);
  }
  /** どの手の図も、同じ高さにそろえる。解き終わったあとに1回よぶ */
  finish(): void {
    for (const { fig, h } of this.made) {
      const dy = (this.H - h) / 2;
      fig.view = { ...fig.view, y0: -this.H + dy, y1: dy };
      fig.h = this.H + 16;
    }
  }
}
export { TooWide };
