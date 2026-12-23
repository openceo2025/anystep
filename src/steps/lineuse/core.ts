/* 一次関数の利用の、どの型でも使う道具。
 *
 *   Pc    … とちゅうで変わる関数の、1区間分（y＝ax＋b、x0≦x≦x1）
 *   Duo   … 上に絵（道・水そう・図形）、下にグラフ。同じ時刻 t で、両方をいっしょに動かす
 *   line  … 式の書き方
 *
 * 色の約束：x（時間など）＝だいだい b、y（道のり・面積など）＝緑 c、グラフ＝青 a。2人目・プランB＝紫 d。 */
import { Q, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { Board, isScaleNum } from '../../figure/funcfig.ts';
import { Plane } from '../../figure/graph.ts';
import { niceStep } from '../../figure/numline.ts';
import { PW, at, paper } from '../../figure/chart.ts';
import { declutter, dotp, seg, txt, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { wOf } from '../../figure/story.ts';
import type { StepOpt } from '../../kit/build.ts';
import type { Ask, Kind, KitSolution } from '../../kit/theme.ts';
import type { Vals } from '../../kit/vals.ts';
import { plain } from '../../math/m.ts';
import { coefMx, nMx, qnum, sMx } from '../../math/num.ts';

/** 1つの型：入力の形・読み方・問題文・解き方 */
export interface Mod<P = any> {
  kind: Kind;
  read(v: Vals): P;
  text(p: P): string;
  ask(p: P): Ask;
  start(p: P): string;
  solve(p: P): KitSolution;
}

/* ---- 数と式の書き方 ---- */

/** 小数で書けるもの（第3位まで）は小数で、だめなら分数で */
export const N = (q: Rat): string => (1000 % q.d === 0 ? nMx(q, true) : nMx(q));
export const S = (q: Rat): string => (1000 % q.d === 0 ? sMx(q, true) : sMx(q));
/** 記法を使わない、ただの文字（図の alt やタイトル） */
export const T = (q: Rat): string => plain(N(q)).replace(/\s/g, '');
/** y＝ax＋b の右辺 */
export function lin(a: Rat, b: Rat): string {
  if (a.n === 0) return N(b);
  return coefMx(a, 'x', true, 1000 % a.d === 0) + (b.n === 0 ? '' : S(b));
}
/** 分数の時間（分）を「8分20秒」のように言いかえる。整数や、秒が半ぱになるときは '' */
export function minSec(q: Rat): string {
  if (q.d === 1 || q.n < 0 || 60 % q.d !== 0) return '';
  const m = Math.floor(q.n / q.d),
    s = Math.round((q.n / q.d - m) * 60);
  return `${m ? `${m} 分 ` : ''}${s} 秒`;
}

/* ---- 区間ごとの式 ---- */

export interface Pc {
  a: Rat;
  b: Rat;
  x0: Rat;
  x1: Rat;
  /** 終わりが決まっていない（x1 は、図に入れるためのはし）。変域を x≧5 と書く */
  open?: boolean;
}
/** 2つの点を結ぶ区間 */
export function pcOf(x0: Rat, y0: Rat, x1: Rat, y1: Rat): Pc {
  const a = qdiv(qsub(y1, y0), qsub(x1, x0));
  return { a, b: qsub(y0, qmul(a, x0)), x0, x1 };
}
export const yAt = (p: Pc, x: Rat): Rat => qadd(qmul(p.a, x), p.b);
export const lt = (a: Rat, b: Rat): boolean => a.n * b.d < b.n * a.d;
export const le = (a: Rat, b: Rat): boolean => a.n * b.d <= b.n * a.d;
/** x がどの区間に入るか（さかい目なら、前の区間） */
export const pieceAt = (ps: readonly Pc[], x: Rat): number => ps.findIndex((p) => le(p.x0, x) && le(x, p.x1));
/** 変域（0≦x≦5） */
export const dom = (p: Pc): string => (p.open ? `x≧${N(p.x0)}` : `${N(p.x0)}≦x≦${N(p.x1)}`);
/** ふつうの数で、グラフの高さ */
export function valAt(ps: readonly Pc[], t: number): number {
  const p = ps.find((q) => t <= qnum(q.x1) + 1e-9) ?? ps[ps.length - 1];
  return qnum(p.a) * t + qnum(p.b);
}

/* ---- 絵とグラフ ---- */

export interface Curve {
  id: string;
  pen: Pen;
  pcs: readonly Pc[];
  /** グラフのそばに書く名前（記法） */
  name?: string;
}
export interface Mark {
  x: Rat;
  y: Rat;
  /** 軸の下・左に書く文字。省くと、点線だけ。null なら点線も書かない */
  xt?: string | null;
  yt?: string | null;
  pen?: Pen;
  hot?: boolean;
  /** 点を書かない */
  noDot?: boolean;
  id?: string;
}
export interface Look {
  /** 絵の時刻。グラフの上の「いま」の点も、ここに出る */
  t?: number;
  /** 絵のそばに出す、いまの x・y の値（図そのものには使わない）。xv: null は「？」、省くと時刻から */
  xv?: Rat | null;
  yv?: Rat | null;
  /** グラフの線を、どこまでかくか（省くと全部。0 より小さいと、かかない） */
  upto?: Record<string, number>;
  /** 目立たせる区間（'f0' は、線 f の 1つめ）と、うすくする区間 */
  hot?: readonly string[];
  dim?: readonly string[];
  /** 「いま」の点を出す線 */
  now?: readonly string[];
  marks?: readonly (Mark | null | undefined | false)[];
  /** 名前を出す線（省くと、かいてある線ぜんぶ） */
  names?: readonly string[];
  /** 階段などの文字を大きく置く図。軸の名前とぶつかったら、軸の名前のほうを消す */
  loose?: boolean;
  /** 数学の座標で書く、グラフの上の部品 */
  on?: (B: Board) => readonly (El | null | undefined | false)[];
  /** 紙の座標で書く部品（絵） */
  pic?: readonly (El | null | undefined | false)[];
  alt: string;
}
export interface DuoOpt {
  /** 絵の高さ（px） */
  H: number;
  gh?: number;
  /** グラフに入れたい、いちばん大きい x・y（ふつうの数） */
  X: number;
  Y: number;
  Y0?: number;
  xName: string;
  yName: string;
  curves: readonly Curve[];
  /** y 軸の左に書く、長い文字（場所をあけるため） */
  wide?: readonly string[];
  /** 目もりの間かくを決めたいとき */
  sx?: number;
}
const MARK = 12.5;

export class Duo {
  readonly o: DuoOpt;
  readonly B: Board;
  readonly g: Plane;
  readonly h: number;
  private readonly tags = new Map<string, El>();

  constructor(o: DuoOpt) {
    this.o = o;
    const gh = o.gh ?? 122;
    const top = Math.max(o.Y, 1e-6),
      low = Math.min(o.Y0 ?? 0, 0);
    const sy = niceStep(top - low, 7),
      sx = o.sx ?? niceStep(o.X, 12);
    const up = (v: number, s: number): number => Math.ceil((v * 1.02) / s - 1e-9) * s;
    const y1 = up(top, sy),
      x1 = up(o.X, sx),
      y0 = low < 0 ? Math.floor(low / sy) * sy : 0;
    const ny = (y1 - y0) / sy > 6 ? sy * 2 : sy,
      nx = x1 / sx > 9 ? sx * 2 : sx;
    this.g = new Plane({ x: [0, x1], y: [y0, y1], sx, sy, nx, ny, xName: o.xName, yName: o.yName });
    const nums = Array.from({ length: 8 }, (_, i) => nMx(i * ny, true)).filter((_, i) => i * ny <= y1);
    if (y0 < 0) nums.push(nMx(-ny, true));
    const L = Math.max(24, ...nums.map((v) => wOf(v, 11.5) + 9), ...(o.wide ?? []).map((v) => wOf(v, MARK) + 9));
    this.B = new Board(this.g, { x: L, y: o.H + 22, w: PW - L - 12, h: gh });
    this.h = o.H + 22 + gh + 34;
    this.placeNames();
  }
  /** 数学の座標 → 紙の px（下へ y がふえる） */
  px(x: number, y: number): [number, number] {
    const p = this.B.at([x, y]);
    return [p[0], -p[1]];
  }
  /** 線の名前を、線や点にかからない所に置く。1回だけ決めるので、手が進んでも動かない */
  private placeNames(): void {
    const segs = this.o.curves.flatMap((c) => c.pcs.map((p) => [this.px(qnum(p.x0), qnum(yAt(p, p.x0))), this.px(qnum(p.x1), qnum(yAt(p, p.x1)))] as const));
    const pts = segs.flatMap(([a, b]) => Array.from({ length: 41 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / 40, a[1] + ((b[1] - a[1]) * i) / 40] as const));
    const done: [number, number, number, number][] = [];
    const { x, y, w, h } = this.B.box;
    for (const c of this.o.curves) {
      if (!c.name) continue;
      const hw = wOf(c.name, 13) / 2 + 2,
        hh = 9;
      let best: [number, number] = [x + w / 2, y + 10],
        cost = Infinity;
      c.pcs.forEach((p, i) => {
        const [a, b] = [this.px(qnum(p.x0), qnum(yAt(p, p.x0))), this.px(qnum(p.x1), qnum(yAt(p, p.x1)))];
        for (const k of [0.75, 0.6, 0.88, 0.45, 0.3, 0.15])
          for (const [dx, dy] of [
            [0, -14],
            [0, 14],
            [-hw - 7, -5],
            [hw + 7, 5],
            [hw + 7, -5],
            [-hw - 7, 5],
            [-hw - 4, -14],
            [hw + 4, 14],
          ]) {
            const cx = a[0] + (b[0] - a[0]) * k + dx,
              cy = a[1] + (b[1] - a[1]) * k + dy;
            const r: [number, number, number, number] = [cx - hw, cy - hh, cx + hw, cy + hh];
            let q = i * 0.4 + Math.abs(k - 0.75) + (Math.abs(dx) + Math.abs(dy)) / 200;
            if (r[0] < x + 3 || r[2] > x + w + 8 || r[1] < y - 4 || r[3] > y + h - 2) q += 60;
            q += pts.filter((u) => u[0] > r[0] && u[0] < r[2] && u[1] > r[1] && u[1] < r[3]).length * 3;
            for (const d of done) if (Math.min(r[2], d[2]) > Math.max(r[0], d[0]) && Math.min(r[3], d[3]) > Math.max(r[1], d[1])) q += 80;
            if (q < cost) {
              cost = q;
              best = [cx, cy];
            }
          }
      });
      done.push([best[0] - hw, best[1] - hh, best[0] + hw, best[1] + hh]);
      this.tags.set(c.id, txt(`${c.id}n`, at(best[0], best[1]), c.name, { size: 13, pen: c.pen, bold: true, box: true }));
    }
  }

  /** 軸のそばの数がぶつかるときは、少しずつはなす */
  private spread(vs: { c: number; w: number }[], lo: number, hi: number): number[] {
    const ix = vs.map((_, i) => i).sort((a, b) => vs[a].c - vs[b].c);
    const pos = vs.map((v) => v.c);
    for (let k = 0; k < 40; k++) {
      let moved = false;
      for (let i = 1; i < ix.length; i++) {
        const a = ix[i - 1],
          b = ix[i],
          need = (vs[a].w + vs[b].w) / 2 + 2 - (pos[b] - pos[a]);
        if (need > 0.2) {
          pos[a] -= need / 2;
          pos[b] += need / 2;
          moved = true;
        }
      }
      ix.forEach((i) => (pos[i] = Math.min(hi - vs[i].w / 2, Math.max(lo + vs[i].w / 2, pos[i]))));
      if (!moved) break;
    }
    return pos;
  }

  at(l: Look): Scene {
    const { B, g } = this;
    /* 0 より下までグラフがあるときは、よこの軸の名前が線と重なる。わくの下に出す */
    const below = this.o.Y0 !== undefined && this.o.Y0 < 0;
    const els: El[] = B.base().map((e) => (below && e.id === 'axxn' && e.k === 'txt' ? { ...e, p: at(e.p[0], B.box.y + B.box.h + 14), dy: 0 } : e));
    const math: El[] = [];
    for (const c of this.o.curves) {
      const end = l.upto?.[c.id] ?? Infinity;
      c.pcs.forEach((p, i) => {
        const x0 = qnum(p.x0),
          x1 = Math.min(qnum(p.x1), end),
          id = `${c.id}${i}`;
        if (x1 < x0 || (x1 === x0 && end !== Infinity && x0 >= end)) return;
        const y = (x: number): number => qnum(p.a) * x + qnum(p.b);
        math.push(seg(id, [x0, y(x0)], [x1, y(x1)], { pen: c.pen, w: 3, ...(l.hot?.includes(id) ? { hot: true } : {}), ...(l.dim?.includes(id) ? { o: 0.28 } : {}) }));
      });
    }
    /* 点線と、軸のそばの数 */
    const ms = (l.marks ?? []).filter((m): m is Mark => !!m);
    const xs: { m: Mark; v: string; id: string }[] = [],
      ys: { m: Mark; v: string; id: string }[] = [];
    const lines: El[] = [],
      dots: El[] = [];
    ms.forEach((m, i) => {
      const id = m.id ?? `m${i}`,
        x = qnum(m.x),
        y = qnum(m.y);
      const st = { dash: true, w: 1.4, enter: 'fade' as const };
      if (m.xt !== null && y !== 0 && x !== 0) lines.push(seg(`${id}gx`, [x, y], [x, 0], { ...st, pen: 'b' }));
      if (m.yt !== null && x !== 0) lines.push(seg(`${id}gy`, [x, y], [0, y], { ...st, pen: 'c' }));
      if (m.xt && !(x === 0) && !xs.some((u) => u.v === m.xt)) xs.push({ m, v: m.xt, id });
      if (m.yt && !ys.some((u) => u.v === m.yt)) ys.push({ m, v: m.yt, id });
      if (!m.noDot) dots.push(dotp(`${id}d`, [x, y], { r: 5, pen: m.pen ?? 'k', ...(m.hot ? { hot: true } : {}) }));
    });
    const bx = B.box,
      zero = this.px(0, 0)[1];
    const xp = this.spread(xs.map((u) => ({ c: this.px(qnum(u.m.x), 0)[0], w: wOf(u.v, MARK) + 4 })), bx.x - 4, PW + 4);
    const yp = this.spread(ys.map((u) => ({ c: this.px(0, qnum(u.m.y))[1], w: u.v.includes('[') ? 27 : 15 })), bx.y - 8, bx.y + bx.h + 8);
    els.push(...B.put(lines), ...B.put(math), ...B.put(l.on?.(B) ?? []));
    if (l.t !== undefined)
      for (const id of l.now ?? []) {
        const c = this.o.curves.find((k) => k.id === id)!;
        const t = Math.min(l.t, qnum(c.pcs[c.pcs.length - 1].x1));
        if (t < qnum(c.pcs[0].x0) - 1e-9) continue;
        const y = valAt(c.pcs, t);
        els.push(...B.put([seg(`${id}nl`, [t, y], [t, 0], { pen: 'b', w: 1.6, dash: true, enter: 'fade' }), dotp(`${id}now`, [t, y], { r: 5.5, pen: c.pen, hot: true })]));
      }
    els.push(...B.put(dots));
    xs.forEach((u, i) => els.push(txt(`${u.id}xt`, at(xp[i], zero + (qnum(u.m.y) < 0 ? -12 : u.v.includes('[') ? 16 : 12)), u.v, { size: MARK, pen: 'b', bold: true, box: true })));
    ys.forEach((u, i) => els.push(txt(`${u.id}yt`, at(bx.x - 5, yp[i]), u.v, { size: MARK, pen: 'c', bold: true, anchor: 'r', box: true })));
    for (const c of this.o.curves) {
      const tag = this.tags.get(c.id);
      const on = l.names ? l.names.includes(c.id) : (l.upto?.[c.id] ?? Infinity) >= qnum(c.pcs[c.pcs.length - 1].x1) - 1e-9;
      if (tag && on) els.push(tag);
    }
    void g;
    /* 分数の目もりは背が高いので、よこの軸の名前とぶつかる。そのときは名前のほうを消す */
    const frac = xs.some((u) => u.v.includes('['));
    const soft = (id: string): boolean => isScaleNum(id) || ((l.loose || frac) && id === 'axxn') || (!!l.loose && id === 'axyn');
    if (!l.loose) return paper([...els, ...(l.pic ?? [])], this.h, l.alt, soft);
    /* 階段の「+8」と、点の値がぶつかるときは、点の値を消す。目もりの数は、そのあとで、残った文字とくらべて消す */
    const isMark = (id: string): boolean => /^[AB][xy]t$/.test(id);
    const all = paper([...els, ...(l.pic ?? [])], this.h, l.alt);
    const hard = declutter({ ...all, els: all.els.filter((e) => !soft(e.id)) }, isMark);
    const left = new Set(hard.els.map((e) => e.id));
    return declutter({ ...all, els: all.els.filter((e) => !isMark(e.id) || left.has(e.id)) }, soft);
  }
  /** 式の色を、グラフの線の色にそろえるための、線の色（式で使える a と d だけ） */
  penOf(id: string): 'a' | 'd' {
    return this.o.curves.find((c) => c.id === id)?.pen === 'd' ? 'd' : 'a';
  }
  /** 時刻 a から b まで、絵とグラフをいっしょに動かす。make は、その時刻の図 */
  run(a: number, b: number, make: (t: number) => Look, ms: number = 1700): Pick<StepOpt, 'fig' | 'tween' | 'ms'> {
    return { fig: this.at(make(b)), tween: (k) => this.at(make(a + (b - a) * k)), ms };
  }
}

/** 絵の右に出す「いまの x と y」。y が分からないときは ？ */
export function readout(x: string, y: string | null, o: { x?: number; y?: number; w?: number; nameX: string; nameY: string; hotY?: boolean }): El[] {
  const X = o.x ?? 176,
    Y = o.y ?? 24,
    w = o.w ?? 74;
  return [
    txt('rdx0', at(X, Y), o.nameX, { size: 13, pen: 'g', anchor: 'l' }),
    txt('rdx', at(X + w, Y), x, { size: 16, pen: 'b', bold: true, anchor: 'l' }),
    txt('rdy0', at(X, Y + 28), o.nameY, { size: 13, pen: 'g', anchor: 'l' }),
    txt('rdy', at(X + w, Y + 28), y ?? '？', { size: y ? Math.min(16, Math.floor((16 * (PW - 6 - X - w)) / wOf(y, 16))) : 16, pen: 'c', bold: true, anchor: 'l', ...(o.hotY ? { hot: true } : {}) }),
  ];
}
/** 動いている間の目もり：u ごとに区切った、いちばん近い（こえない）値 */
export const tick = (t: number, u0: number): Rat => {
  /* 目もりが 2 や 5 ずつでも、時間の数は 1 ずつ進める */
  const u = u0 >= 1 ? 1 : u0;
  const k = Math.floor(t / u + 1e-6);
  return Q(Math.round(k * u * 1000), 1000);
};
/** 区間のはし（13/3 秒など）にちょうど着いたときは、切りすてないで、その時刻を出す */
export const tickAt = (t: number, u0: number, pcs: readonly Pc[]): Rat => pcs.map((p) => p.x1).find((e) => Math.abs(qnum(e) - t) < 1e-9) ?? tick(t, u0);
/** 印の点。y が 0 のときは、原点の O と重なるので、たての軸に「0」を書かない */
export const mk = (x: Rat, y: Rat, o: Omit<Mark, 'x' | 'y'> = {}): Mark => ({ x, y, xt: N(x), yt: y.n === 0 ? null : N(y), ...o });
export type { P2 };
export { Q, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat };
