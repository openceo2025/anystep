/* 分数の式（文字式）の計算の、共通の手。中1の「文字式の計算」、中2の「式の計算」など、どの単元でも同じ見せ方にするために、ここにまとめる。
 * 画面には依存しない。文字は、いくつあってもよい（1つめの文字は青、2つめは緑、数は黄。algebra.ts と同じ）。
 *
 * ---- できること ----
 *
 * 1. 分数の式の和・差（fracSum）：通分 → 1つの分数 → 分子のかっこ → 集める → まとめる → 約分
 *      const its = itemsOf('[2x-y/3]-[x+3y/2]');                      // algebra.ts で読む
 *      b.start(calc0(fracCards(its)), { … });                          // はじめの行（問題の式）は、使う単元が出す
 *      const r = fracSum(b, its, { line: calc });                      // あとの行をぜんぶ足す
 *      return b.done({ answer: `$${r.mx}$`, … });                      // r.mx は '[x-11y/6]'
 *    出てくる行：
 *        [(2x-y)×2/3×2]-[(x+3y)×3/2×3]     分母と分子に、同じ数をかける
 *        [2(2x-y)/6]-[3(x+3y)/6]           分母がそろう
 *        [2(2x-y)-3(x+3y)/6]               1つの分数にまとめる（分母は残す）
 *        [4x-2y-3x-9y/6]                   分子のかっこをはずす（algebra.ts の expand）
 *        [4x-3x-2y-9y/6]                   同じ文字の項を集める（algebra.ts の collect）
 *        [x-11y/6]                         まとめる。約分できるときは、もう1まとまり
 *    ・fine: true … 分子のかっこを1つずつはずし、項も1種類ずつまとめる（はじめて習う単元で使う）。
 *    ・分数でない項がまざってもよい：'x-[x-3/2]'、'[x/2]+[y/3]-1'。前に数のついたかっこもよい：'2(x-1)-[x+3/2]'、'[1/2](3x-1)-[2/3](x+4)'。
 *    ・返り値：ts 分子の項、d 分母（1 なら分数ではない）、mx 答えの記法、split 項ごとに分けた書き方（'[1/6]x-[11/6]y'）、poly 多項式。
 *
 * 2. 係数が分数の項をまとめる（collectFrac）
 *      collectFrac(b, termsOf('[2/3]x-[1/2]x+[1/4]'), { line: calc })
 *        ([2/3]-[1/2])x+[1/4] → ([4/6]-[3/6])x+[1/4] → [1/6]x+[1/4]
 *    ・整数の係数だけのときは、algebra.ts の collect を使う（ここでは同じことをしない。渡されたら、そのまま collect にまかせる）。
 *
 * 3. 数 × 分数の式（timesFrac）：約分してから、（ ）をつける
 *      '12×[3x-1/4]' → 3(3x-1)       '[2x-y/3]×6' → 2(2x-y)       '6×[x-1/4]' → [3(x-1)/2]
 *      const g = timesFrac(b, 12, 分数のかたまり, { line: calc });    // できた 3(3x-1) を返す。あとは expand・collect で
 *    ・式の中の一部だけのときは、line で前後をつける：line: (m) => calc(`&x{5x}-${m}`)
 *
 * 4. 図（つけなくてもよい）。1手ごとに、式といっしょに動く
 *      const pic = fracPic(its);                                       // 図にできない式なら null
 *      b.start(calc0(fracCards(its)), { …, ...(pic ? { fig: pic.first } : {}) });
 *      fracSum(b, its, { line: calc, pic });                           // pic を渡すと、fine: true と同じ細かさになる
 *    ・fracPic   帯を分母の数だけに切り分けて、分子の数だけぬる。通分すると、同じ所がもっと細かく切れる（大きさは変わらない）。
 *                1つの分数にまとめると、ぬった所が分子の上に集まり、分母が1つに重なる。
 *    ・coefPic   [1/2]x+[1/3]x や 1.5x-0.3x の、係数のたし算・ひき算を、ます目の数で見せる（同じ文字の項だけ、3項まで）。
 *                collectFrac(b, ts, { line, pic: coefPic(ts) })。小数のときは first・over・end を、使う単元が手につける。
 *    ・passing(前の図, [[図, 時間の割合], …]) … 図を順に通る動き（tween）を作る。同じ図を2回続けると、その間は止まって見える。
 *
 * 5. 「なぜ？」だけを使う：whyDen なぜ分母をそろえるのか／whyNumPar なぜ分子に（ ）がいるのか／
 *    whyKeepDen なぜ分母をはらえないのか（方程式とのちがい）／whyCut なぜ全部の項を約分するのか／whyOpen うしろの項の符号。
 *    keepDenFigs は、「分母をはらえない」の図だけ。pickEnv は、たしかめで文字に入れる数をえらぶ。
 *
 * ---- 差しかえられる所 ----
 *   ・quiz: false で、やってみるの問いを出さない。look で札の色を決める（algebra.ts の CollectOpt と同じ）。
 *   ・timesFrac の fig: (k) => ({ fig, tween, ms }) で、約分した手（'cut'）と、（ ）をつけた手（'par'）に、自分の図をつけられる。
 *
 * ---- できないこと ----
 *   ・分母に文字がある式、分子に小数がある式（小数は、先に分数になおしてから渡す）、入れ子のかっこ。
 *   ・fracPic は、項や分数が3つまで、分母が24まで。coefPic は、文字の項だけ。
 *   ・図のある問題で pic を渡さないと、前の図がそのまま残る。 */
import { Q, Q0, gcd, lcm, qabs, qadd, qeq, qmul, qneg, type Rat } from '../core/rational.ts';
import { PW, at, boxAt, paper } from '../figure/chart.ts';
import { frameAt, seg, txt, type El, type Pen, type Scene } from '../figure/scene.ts';
import { mWidth, mx, type TermKind } from '../math/m.ts';
import { nMx, qnum } from '../math/num.ts';
import { monoDeg, monoKey, monoMx, norm, pval, type Mono, type Poly } from '../math/poly.ts';
import {
  card,
  cards,
  coefSum,
  collect,
  expand,
  expandAll,
  expandOne,
  gather,
  isNumT,
  lookOf,
  plainMx,
  quizExpand,
  quizSum,
  sameExpr,
  sumLike,
  term1,
  termMx,
  varsOfItems,
  whyGather,
  type CollectOpt,
  type Group,
  type Item,
  type Term,
} from './algebra.ts';
import { choose, why, type Builder, type StepOpt } from './build.ts';
import { calc, calc0, ctr, type Line } from './line.ts';
import type { Quiz, Why, WhyBlock } from './theme.ts';

type Look = (m: Mono) => TermKind;
/** 1手につける図と、その動き */
export type Shot = Pick<StepOpt, 'fig' | 'tween' | 'ms'>;

export interface FracOpt extends CollectOpt {
  /** 分子のかっこを1つずつはずし、項も1種類ずつまとめる */
  fine?: boolean;
  /** 図をつける（fracPic(its)）。渡すと、fine: true と同じ細かさになる */
  pic?: FracPic | null;
}
export interface FracRes {
  /** 分子の項 */
  ts: Term[];
  /** 分母。1 なら、分数ではない */
  d: number;
  /** 答えの記法：'[5x-10/12]' */
  mx: string;
  /** 項ごとに分けた書き方：'[5/12]x-[5/6]'（分母が 1 なら mx と同じ） */
  split: string;
  poly: Poly;
}

/** 分数の係数・分母のある項やかっこが、1つでもあるか */
export const hasDen = (its: readonly Item[]): boolean => its.some((t) => t.c.d !== 1 || (t.k === 'g' && t.ts.some((u) => u.c.d !== 1)));
/** 通分したときの分母（最小公倍数） */
export const denOf = (its: readonly Item[]): number => its.reduce((a, t) => lcm(a, t.c.d), 1);
/** 項のならび → 多項式 */
export const polyOfItems = (its: readonly Item[]): Poly => norm(expandAll(its).map((t) => ({ c: t.c, m: t.m })));

/* ---- 1つ1つの分数の書き方 ---- */

/** 札をならべた式。分数の線・分母・かけ算の数に、動きのための id をつける（algebra.ts の cards の、分数がきれいに動くもの） */
export function fracCards(its: readonly Item[], look: Look = lookOf(varsOfItems(its))): string {
  if (!its.length) return '&c{0}';
  return its
    .map((t, i) => {
      if (t.k === 't' || !t.over) return i ? restCards(t, look) : cards([t], look);
      return `${t.c.n < 0 ? '-' : i ? '+' : ''}${overMx(t, look)}`;
    })
    .join('');
}
/** 2つめからの、分数でないもの。cards は先頭あつかいになるので、＋ を自分で書く */
const restCards = (t: Item, look: Look): string => (t.k === 't' ? card(t, look) : `${t.c.n < 0 ? '' : '+'}${cards([t], look)}`);
/** [(…)/d] の形。a(…)/d なら、分子に数も書く */
const overMx = (g: Group, look: Look): string => {
  const inner = g.ts.map((u) => card(u, look)).join(''),
    a = Math.abs(g.c.n);
  return `@${g.id}B{[${a === 1 ? inner : `@${g.id}{${a}}(${inner})`}/@${g.id}D{${g.c.d}}]}`;
};

/** 通分する1つ分 */
interface Cell {
  it: Item;
  s: 1 | -1;
  /** もとの分子の数（符号なし）と分母 */
  a: number;
  d: number;
  /** 分母と分子にかける数 */
  f: number;
}
const cellsOf = (its: readonly Item[], L: number): Cell[] => its.map((it) => ({ it, s: it.c.n < 0 ? -1 : 1, a: Math.abs(it.c.n), d: it.c.d, f: L / it.c.d }));
const sg = (c: Cell, i: number): string => (c.s < 0 ? '-' : i ? '+' : '');
/** 係数 a の項（符号なし） */
const bare = (t: Term, a: number): Term => ({ ...t, c: Q(a), over: false, dec: false });
const isG = (t: Item): t is Group => t.k === 'g';
/** 負なら（ ）に入れる */
const par = (t: Term): string => (t.c.n < 0 ? `(${termMx(t)})` : termMx(t));
/** 「$x$ にも $2$」のように、項をならべた文 */
const eachOf = (ts: readonly Term[]): string => ts.map((t) => `$${termMx(t)}$`).join(' にも ');

/** 分母と分子に、同じ数をかけた形 */
function rowTimes(cs: readonly Cell[], look: Look): string {
  return cs
    .map((c, i) => {
      const t = c.it,
        id = t.id;
      const f = `×#e{@${t.k === 'g' ? id : id + 'F'}{${c.f}}}`;
      const den = c.f === 1 ? `@${id}D{${c.d}}` : c.d === 1 ? `#e{@${id}E{${c.f}}}` : `@${id}D{${c.d}}×#e{@${id}E{${c.f}}}`;
      let num: string;
      if (t.k === 't') num = card(bare(t, c.a), look) + (c.f === 1 ? '' : f);
      else {
        const inner = t.ts.map((u) => card(u, look)).join('');
        const a = c.a === 1 ? '' : `@${id}A{${c.a}}`;
        num = c.f === 1 ? (a ? `${a}(${inner})` : inner) : `${a}(${inner})${f}`;
      }
      return `${sg(c, i)}@${id}B{[${num}/${den}]}`;
    })
    .join('');
}
/** 分母がそろった形 */
function rowSame(cs: readonly Cell[], L: number, look: Look): string {
  return cs
    .map((c, i) => {
      const t = c.it,
        id = t.id,
        k = c.a * c.f;
      const num = t.k === 't' ? card(bare(t, k), look) : ((inner: string) => (k === 1 ? inner : `#e{@${id}{${k}}}(${inner})`))(t.ts.map((u) => card(u, look)).join(''));
      return `${sg(c, i)}@${id}B{[${num}/@${id}D{${L}}]}`;
    })
    .join('');
}
/** 選択肢や「なぜ？」に書く、ふつうの式。L が 0 なら、分母を書かない。par が false なら（ ）を忘れた形 */
function plainSame(cs: readonly Cell[], o: { L: number; k?: (c: Cell) => number; par?: boolean }): string {
  return cs
    .map((c, i) => {
      const k = o.k ? o.k(c) : c.a * c.f,
        t = c.it;
      let num: string;
      if (t.k === 't') num = termMx(bare(t, k));
      else if (k === 1) num = plainMx(t.ts);
      else if (o.par === false) num = plainMx(t.ts.map((u, j) => (j ? u : { ...u, c: qmul(u.c, Q(k)) })));
      else num = `${k}(${plainMx(t.ts)})`;
      if (!o.L) return `${sg(c, i)}${t.k === 'g' && k === 1 && (c.s < 0 || i) ? `(${num})` : num}`;
      return `${sg(c, i)}[${num}/${o.L}]`;
    })
    .join('');
}
/** 分子にのせる形（かっこの前の数をかけた、algebra.ts の項・かっこ） */
const upItems = (cs: readonly Cell[]): Item[] => cs.map((c) => (c.it.k === 't' ? { ...bare(c.it, c.a * c.f), c: Q(c.s * c.a * c.f) } : { ...c.it, c: Q(c.s * c.a * c.f), over: false, dec: false }));

/* ---- 文字に数を入れる（なぜ？・たしかめで使う） ---- */

export type Env = Record<string, Rat>;
/** 文字に入れる数をさがす。値が ok に合うもののうち、いちばん見やすい（分母が小さく、数が小さい）ものを選ぶ。
 *  0 と 1 は、まちがいに気づけないことが多いので、使わない（5x と 5x² は x=1 で同じ値になる）。
 *  負の数は、代入の計算がむずかしくなるので、あとまわし。値が 0 になる数も、なるべくさける */
export function pickEnv(vars: readonly string[], f: (env: Env) => Rat, ok: (v: Rat) => boolean = () => true): { env: Env; v: Rat; text: string } | null {
  const xs = [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, -1, -2, -3];
  let best: { env: Env; v: Rat; s: number } | null = null;
  const walk = (i: number, env: Env, cost: number): void => {
    if (i === vars.length) {
      const v = f(env);
      if (!ok(v)) return;
      const s = v.d * 40 + Math.abs(qnum(v)) + (v.n ? 0 : 15) + cost;
      if (!best || s < best.s) best = { env: { ...env }, v, s };
      return;
    }
    xs.forEach((x, j) => {
      /* ちがう文字には、ちがう数を入れる（文字を取りちがえるまちがいに気づけるように） */
      if (vars.slice(0, i).some((k) => env[k].n === x)) return;
      walk(i + 1, { ...env, [vars[i]]: Q(x) }, cost + j * 3 + (x < 0 ? 40 : 0));
    });
  };
  walk(0, {}, 0);
  if (!best) return null;
  const { env, v } = best as { env: Env; v: Rat };
  return { env, v, text: vars.map((k) => `$${k}=${nMx(env[k])}$`).join('、') };
}

/* ---- 図：動きの道具 ---- */

/** 画面から渡ってくる t は、もう ease がかかっている。何段階かに分けて動かすために、もとの時間の割合にもどす */
const unease = (u: number): number => (u < 0.5 ? Math.cbrt(u / 4) : 1 - Math.cbrt(2 * (1 - u)) / 2);
/** とちゅうの形を、1枚の図にする（線は、引かれている途中の長さにする） */
function still(a: Scene, b: Scene, t: number): Scene {
  const f = frameAt(a, b, t);
  const els = f.els.flatMap(({ e, draw }): El[] => {
    if (draw >= 1) return [e];
    if (draw < 0.02) return [];
    return e.k === 'seg' ? [{ ...e, b: [e.a[0] + (e.b[0] - e.a[0]) * draw, e.a[1] + (e.b[1] - e.a[1]) * draw] }] : [{ ...e, o: (e.o ?? 1) * draw }];
  });
  return { ...b, view: f.view, els };
}
/** 前の図から、いくつかの図を順に通る動き。[図, 時間の割合] のならび。最後の図が、その手の図になる。
 *  同じ図を2回続けると、その間は止まって見える */
export function passing(a: Scene, path: readonly (readonly [Scene, number])[]): (t: number) => Scene {
  const all = path.reduce((s, [, w]) => s + w, 0);
  return (t) => {
    const u = unease(Math.min(1, Math.max(0, t)));
    let from = a,
      t0 = 0;
    for (const [s, w] of path) {
      const t1 = t0 + w / all;
      if (u < t1) return s === from ? s : still(from, s, (u - t0) / (t1 - t0));
      from = s;
      t0 = t1;
    }
    return path[path.length - 1][0];
  };
}
const emOf = (v: string): number => mWidth(mx(v));
/** 図の文字の色（札の色と同じ） */
const KPEN: Record<TermKind, Pen> = { x: 'a', y: 'c', z: 'e', c: 'b', b: 'k' };

/* ---- 図：帯を切り分けて、通分を見せる ---- */

interface Strip {
  id: string;
  neg: boolean;
  /** 帯1本分の大きさを表す式 */
  whole: string;
  /** はじめに d 等分して a こぬる。通分すると、1ますが f こに切れる */
  a: number;
  d: number;
  f: number;
  /** はじめに書く形と、分数の線を部品に分けて書くか */
  card: string;
  stack: boolean;
  num: readonly [string, string, string];
  den: readonly [string, string];
}
/** 分子の箱。項なら1つずつ、かっこなら 4(2x−1) の形で書く */
export interface NumBox {
  id: string;
  its: readonly Item[];
}
/** 帯の左の端・幅・高さ、1段の高さ（px） */
const BX = 22,
  BW = 166,
  BH = 23,
  ROW = 54;

/** 分数の式の、和・差の図。はじめは「帯を分母の数だけに切って、分子の数だけぬる」、まとめたあとは「分子の箱と、1つの分母」 */
export class FracPic {
  /** はじめの行につける図 */
  readonly first: Scene;
  readonly L: number;
  private readonly rows: Strip[];
  private readonly wide: number;
  private readonly size: number;
  private readonly look: Look;
  private last: Scene;

  constructor(its: readonly Item[], look: Look = lookOf(varsOfItems(its))) {
    this.L = denOf(its);
    this.look = look;
    this.rows = cellsOf(its, this.L).map(stripOf);
    const em = Math.max(...this.rows.flatMap((r) => [r.card, ...r.num, ...r.den].map(emOf)));
    this.size = Math.min(15.5, (PW - BX - BW - 14) / em);
    this.wide = em * this.size;
    this.first = its.length > 1 ? this.bars(0) : this.nums([{ id: its[0].id, its: [upItems(cellsOf(its, this.L))[0]] }], this.L);
    this.last = this.first;
  }
  /** 図にできる式か（文字が小さくなりすぎないか） */
  get ok(): boolean {
    return this.size >= 11 && this.L <= 24 && this.rows.length <= 3;
  }
  private get h(): number {
    return Math.max(110, this.rows.length * ROW + 2);
  }

  /** 分母と分子に同じ数をかける：同じ所を、もっと細かく切る */
  times(): Shot {
    return this.go(this.bars(1), 1600);
  }
  /** 分母がそろった */
  same(): Shot {
    return this.go(this.bars(2), 1400);
  }
  /** 1つの分数にまとめる：ぬった所が分子に集まり、分母が1つに重なる */
  one(bs: readonly NumBox[]): Shot {
    const s = this.nums(bs, this.L),
      id0 = this.rows[0].id;
    const extra = this.rows.slice(1).flatMap((r) => ['h', 'd'].flatMap((k): El[] => s.els.filter((e) => e.id === k + id0).map((e) => ({ ...e, id: k + r.id, o: 0 }))));
    return this.join(s, extra, 1900);
  }
  /** 分子が変わった。gone は「できた項の id → 消えた項の id」（消えた項は、できた項に重なっていく） */
  to(bs: readonly NumBox[], den: number, gone: Readonly<Record<string, readonly string[]>> = {}): Shot {
    const s = this.nums(bs, den),
      old = new Map(this.last.els.map((e) => [e.id, e])),
      now = new Map(s.els.map((e) => [e.id, e]));
    const extra = Object.entries(gone).flatMap(([to, from]): El[] => {
      const n = now.get(`n${to}`);
      if (n?.k !== 'txt') return [];
      return from.flatMap((id): El[] => {
        const e = old.get(`n${id}`);
        return e?.k === 'txt' && !now.has(e.id) ? [{ ...e, p: n.p, o: 0 }] : [];
      });
    });
    return this.join(s, extra, 1400);
  }

  private go(s: Scene, ms: number): Shot {
    this.last = s;
    return { fig: s, ms };
  }
  private join(s: Scene, extra: readonly El[], ms: number): Shot {
    const a = this.last;
    this.last = s;
    if (!extra.length) return { fig: s, ms };
    return { fig: s, tween: passing(a, [[{ ...s, els: [...s.els, ...extra] }, 0.98], [s, 0.02]]), ms };
  }
  /** 切り分けた帯。0 はじめ、1 同じ数をかけた、2 分母がそろった */
  private bars(k: 0 | 1 | 2): Scene {
    const L = this.L,
      z = this.size,
      xc = BX + BW + 10 + this.wide / 2;
    const els = this.rows.flatMap((r, i): (El | null)[] => {
      const y = i * ROW + 19,
        cy = y + BH / 2;
      const den = k ? L : r.d,
        a = k ? r.a * r.f : r.a;
      const head: (El | null)[] = [
        i || r.neg ? txt(`s${r.id}`, at(9, cy), r.neg ? '-' : '+', { size: 23, bold: true, pen: r.neg ? 'e' : 'k' }) : null,
        txt(`w${r.id}`, at(BX + BW / 2, y - 10), r.whole, { size: 13, pen: 'g' }),
        boxAt(`r${r.id}`, BX, y, BW, BH, { pen: 'g', w: 1.5, enter: 'none' }),
        boxAt(`f${r.id}`, BX, y, (BW * a) / den, BH, { pen: 'd', fill: 0.3, w: 2 }),
        ...Array.from({ length: den - 1 }, (_, j): El => {
          /* 切れ目の id は、帯の中の場所（約分した分数）で決める。通分しても、もとの切れ目はそのまま残る */
          const g = gcd(j + 1, den),
            x = BX + (BW * (j + 1)) / den;
          return seg(`k${r.id}-${(j + 1) / g}_${den / g}`, at(x, y), at(x, y + BH), { pen: j + 1 < a ? 'd' : 'g', w: 1.3 });
        }),
      ];
      if (!k && !r.stack) return [...head, txt(`n${r.id}`, at(xc, cy), r.card, { size: z })];
      const n = r.num[k],
        d = k === 2 ? String(L) : r.den[k],
        w = Math.max(emOf(n), emOf(d)) * z + 6;
      return [
        ...head,
        txt(`n${r.id}`, at(xc, cy - z * 0.68), n, { size: z }),
        seg(`h${r.id}`, at(xc - w / 2, cy), at(xc + w / 2, cy), { w: 1.6, enter: 'fade' }),
        txt(`d${r.id}`, at(xc, cy + z * 0.72), d, { size: z, ...(k === 2 ? { pen: 'd', bold: true } : {}) }),
      ];
    });
    const say = this.rows.map((r) => `${plainL(r.whole)} の帯を ${k ? L : r.d} 等分した ${k ? r.a * r.f : r.a} つ分`).join('、');
    return paper(els, this.h, `分数を帯で表した図。${say}`);
  }
  /** 分子の箱をならべて、下に分母を1つ書く */
  private nums(bs: readonly NumBox[], den: number): Scene {
    const look = this.look;
    const B = bs
      .filter((b) => b.its.length)
      .map((b, i) => {
        const g = b.its[0];
        if (g.k === 'g') {
          const k = Math.abs(g.c.n),
            inner = plainMx(g.ts);
          return { id: b.id, sign: g.c.n < 0 ? '-' : i ? '+' : '', cs: [{ id: g.id, v: k === 1 ? inner : `${k}(${inner})`, pen: 'k' as Pen }] };
        }
        const ts = b.its as readonly Term[];
        return { id: b.id, sign: i && ts[0].c.n >= 0 ? '+' : '', cs: ts.map((t, j) => ({ id: t.id, v: termMx(t, j === 0), pen: KPEN[look(t.m)] })) };
      });
    const X0 = 36,
      GAP = 24;
    const boxW = (b: (typeof B)[number], z: number): number => b.cs.reduce((s, c) => s + emOf(c.v) * z, 0) + (b.cs.length - 1) * 5 + 18;
    const need = (z: number): number => B.reduce((a, b) => a + boxW(b, z), 0) + (B.length - 1) * GAP;
    let z = 17;
    while (z > 10 && need(z) > PW - X0 - 10) z -= 0.5;
    const w = need(z),
      x0 = X0 + (PW - X0 - w) / 2,
      mid = this.h / 2,
      yb = den === 1 ? mid : mid - 21,
      id0 = this.rows[0].id;
    const els: El[] = [];
    let x = x0;
    B.forEach((b, i) => {
      if (b.sign) els.push(txt(`s${b.id}`, at(i ? x + GAP / 2 : x - 11, yb), b.sign, { size: 21, bold: true, pen: b.sign === '-' ? 'e' : 'k' }));
      if (i) x += GAP;
      els.push(boxAt(`f${b.id}`, x, yb - 14.5, boxW(b, z), 29, { pen: 'd', fill: 0.09, w: 1.8 }));
      let cx = x + 9;
      for (const c of b.cs) {
        const cw = emOf(c.v) * z;
        els.push(txt(`n${c.id}`, at(cx + cw / 2, yb), c.v, { size: z, pen: c.pen }));
        cx += cw + 5;
      }
      x += boxW(b, z);
    });
    if (den !== 1)
      els.push(
        txt('up', at(0, yb), '"分子"', { size: 14, bold: true, anchor: 'l', pen: 'g' }),
        txt('dn', at(0, mid + 21), '"分母"', { size: 14, bold: true, anchor: 'l', pen: 'g' }),
        seg(`h${id0}`, at(x0 - 6, mid + 3), at(x0 + w + 6, mid + 3), { w: 2, enter: 'fade' }),
        txt(`d${id0}`, at(x0 + w / 2, mid + 21), String(den), { size: 17, pen: 'd', bold: true }),
      );
    return paper(els, this.h, den === 1 ? '計算したあとの項を、箱でならべた図' : `分子の項を箱でならべて、下に分母の ${den} を1つ書いた図`);
  }
}
/** 1つの項や分数を、帯1本の図にするための形 */
function stripOf(c: Cell): Strip {
  const t = c.it,
    neg = c.s < 0,
    f = `×#e{${c.f}}`,
    den = [String(c.d), c.f === 1 ? String(c.d) : c.d === 1 ? `#e{${c.f}}` : c.d + f] as const,
    base = { id: t.id, neg, d: c.d, f: c.f, den, stack: !!t.over && c.d > 1 };
  if (t.k === 't') {
    const w = termMx(bare(t, c.a));
    return { ...base, whole: w, a: 1, card: termMx({ ...t, c: qabs(t.c) }), num: [w, c.f === 1 ? w : w + f, termMx(bare(t, c.a * c.f))] };
  }
  const inner = plainMx(t.ts),
    k = c.a * c.f,
    n0 = c.a === 1 ? inner : `${c.a}(${inner})`,
    big = c.a > c.d;
  return {
    ...base,
    whole: big ? n0 : inner,
    a: big ? 1 : c.a,
    card: plainMx([{ ...t, c: qabs(t.c) }]),
    num: [n0, c.f === 1 ? n0 : `${c.a === 1 ? '' : c.a}(${inner})${f}`, k === 1 ? inner : `${k}(${inner})`],
  };
}
/** 分数の式の図。図にできない式（分母が大きい・分数の中に分数や小数がある・項が多い）なら null */
export function fracPic(its: readonly Item[], look?: Look): FracPic | null {
  if (!its.length || its.length > 3 || denOf(its) === 1) return null;
  if (its.some((t) => t.dec || t.c.n === 0 || (t.k === 'g' && (monoDeg(t.m) > 0 || t.ts.some((u) => u.c.d !== 1 || u.dec))))) return null;
  const p = new FracPic(its, look);
  return p.ok ? p : null;
}

/* ---- 図：係数を、ます目の数で見せる ---- */

const CX = 4,
  CW = 236,
  CH = 22,
  CR = 37;
/** 係数が分数・小数の項のたし算・ひき算の図。1本の帯が、文字1つ分。負の項は、色をぬらないます */
export class CoefPic {
  readonly first: Scene;
  /** 1ますは、文字の L 分の1 */
  readonly L: number;
  private readonly ts: readonly Term[];
  private readonly l: string;
  private readonly pen: Pen;
  private readonly dec: boolean;
  /** 帯1本の幅（px） */
  private readonly W: number;
  private last: Scene;

  constructor(ts: readonly Term[], look: Look = lookOf(varsOfItems(ts))) {
    /* 使う側は、このあと項をまとめて、ならびを書きかえる。写しを持っておかないと、図の行の数まで変わってしまう */
    this.ts = [...ts];
    this.l = monoMx(ts[0].m);
    this.pen = KPEN[look(ts[0].m)];
    this.dec = ts.some((t) => !!t.dec);
    this.L = this.dec ? 10 : ts.reduce((a, t) => lcm(a, t.c.d), 1);
    /* いちばん長くなるのは、正の項だけ・負の項だけを集めたとき */
    this.W = CW / Math.max(1, Math.ceil(Math.max(this.total(false), this.total(true)) - 1e-9));
    this.first = this.bars(false);
    this.last = this.first;
  }
  private total(neg: boolean): number {
    return this.ts.filter((t) => t.c.n < 0 === neg).reduce((a, t) => a + Math.abs(qnum(t.c)), 0);
  }
  /** この図が、その項の図か。式のほかの所（分数の中など）の項に、同じ図を使い回さないため */
  of(ts: readonly Term[]): boolean {
    return ts.length === this.ts.length && ts.every((t) => this.ts.some((u) => u.id === t.id && qeq(u.c, t.c)));
  }
  /** 図にできるか（ますが細かすぎないか） */
  get ok(): boolean {
    return this.W / this.L >= 6;
  }
  /** 通分した：ますが細かくなって、大きさがそろう */
  same(): Shot {
    const s = this.bars(true);
    this.last = s;
    return { fig: s, ms: 1400 };
  }
  /** 1本の帯に集める。負のますは、正のますに重なって、うち消し合う */
  over(): Shot {
    const a = this.last,
      s = this.one(true);
    this.last = s;
    return { fig: s, tween: passing(a, [[this.one(false), 0.6], [s, 0.4]]), ms: 2200 };
  }
  /** 残ったますを数える。den は、1ますの大きさ（省くと、通分したまま） */
  end(r: Term, den: number = this.L): Shot {
    const a = this.last,
      s = this.rest(r, den);
    this.last = s;
    return { fig: s, tween: passing(a, [[s, 1]]), ms: 1400 };
  }
  /** over と end を、続けて1手で見せる */
  sum(r: Term): Shot {
    const a = this.last,
      g = this.one(true),
      s = this.rest(r, this.L);
    this.last = s;
    return { fig: s, tween: passing(a, [[this.one(false), 0.4], [g, 0.12], [g, 0.2], [s, 0.28]]), ms: 3000 };
  }

  private y(i: number): number {
    return 20 + i * CR;
  }
  private frame(id: string, i: number, cells: number, den: number): El[] {
    return Array.from({ length: Math.max(1, Math.ceil(cells / den)) }, (_, k) => boxAt(`${id}w${k}`, CX + k * this.W, this.y(i), this.W, CH, { pen: 'g', dash: true, w: 1.4, enter: 'none' }));
  }
  private paper(els: readonly El[], alt: string): Scene {
    return paper([txt('unit', at(CX, 9), `"点線のわくが、1つ分の "${this.l}`, { size: 12.5, pen: 'g', anchor: 'l', enter: 'none' }), ...els], this.y(this.ts.length) - 8, alt);
  }
  private box(id: string, i: number, j: number, den: number, k: 'on' | 'neg' | 'gone'): El {
    const u = this.W / den;
    return boxAt(id, CX + j * u, this.y(i), u, CH, k === 'gone' ? { pen: 'g', fill: 0.1, w: 1.2, dash: true } : { pen: this.pen, fill: k === 'neg' ? 0.05 : 0.42, w: 1.6 });
  }
  /** 1ますが 1/den のとき、何ます分か */
  private count(t: Term, den: number): number {
    return (Math.abs(t.c.n) * den) / t.c.d;
  }
  private label(t: Term, den: number): string {
    return this.dec || den === t.c.d || t.c.d === 1 || t.c.n === 0 ? termMx(t) : `${t.c.n < 0 ? '-' : ''}[${this.count(t, den)}/${den}]${this.l}`;
  }
  /** 項ごとの帯 */
  private bars(same: boolean): Scene {
    const els = this.ts.flatMap((t, i): El[] => {
      const den = same || this.dec ? this.L : t.c.d,
        n = this.count(t, den);
      return [
        ...this.frame(`r${i}`, i, n, den),
        ...Array.from({ length: n }, (_, j) => this.box(`c${i}-${den}-${j}`, i, j, den, t.c.n < 0 ? 'neg' : 'on')),
        txt(`n${i}`, at(CX + CW + 9, this.y(i) + CH / 2), this.label(t, den), { size: 15, anchor: 'l', pen: this.pen }),
      ];
    });
    return this.paper(els, `${this.ts.map((t) => plainL(nMx(t.c, this.dec)) + plainL(this.l)).join(' と ')} を、帯のますの数で表した図`);
  }
  private cells(neg: boolean): string[] {
    return this.ts.flatMap((t, i) => (t.c.n < 0 === neg ? Array.from({ length: this.count(t, this.L) }, (_, j) => `c${i}-${this.L}-${j}`) : []));
  }
  /** 1本の帯に重ねた形。gone なら、うち消し合うますに、ななめ線を引く */
  private one(gone: boolean): Scene {
    const P = this.cells(false),
      M = this.cells(true),
      big = P.length >= M.length ? P : M,
      less = big === P ? M : P,
      m = big.length - less.length,
      u = this.W / this.L,
      y = this.y(0);
    const kind = (neg: boolean, j: number): 'on' | 'neg' | 'gone' => (gone && j >= m ? 'gone' : neg ? 'neg' : 'on');
    const els: El[] = [
      ...this.frame('r0', 0, big.length, this.L),
      ...big.map((id, j) => this.box(id, 0, j, this.L, kind(big === M, j))),
      ...less.map((id, j) => this.box(id, 0, m + j, this.L, kind(less === M, m + j))),
      ...(gone ? less.map((_, j) => seg(`x${j}`, at(CX + (m + j) * u + 1.5, y + CH - 2), at(CX + (m + j + 1) * u - 1.5, y + 2), { pen: 'e', w: 1.7, enter: 'fade' })) : []),
      txt('sum', at(CX + CW / 2, this.y(1) + CH / 2), coefSum(this.ts), { size: 16, pen: this.pen }),
    ];
    return this.paper(els, '係数のますを、1本の帯に集めた図。正と負のますは、重なって打ち消し合う');
  }
  private rest(r: Term, den: number): Scene {
    const P = this.cells(false),
      M = this.cells(true),
      big = P.length >= M.length ? P : M,
      n = this.count(r, den);
    const els: El[] = [
      ...this.frame('r0', 0, n, den),
      ...Array.from({ length: n }, (_, j) => this.box(den === this.L ? big[j] : `e${den}-${j}`, 0, j, den, r.c.n < 0 ? 'neg' : 'on')),
      txt('sum', at(CX + CW / 2, this.y(1) + CH / 2), this.label(r, den), { size: 16, pen: this.pen }),
    ];
    return this.paper(els, `残ったますは ${n} こ`);
  }
}
/** 係数が分数・小数の項（同じ文字の、2〜3項）の図。図にできなければ null */
export function coefPic(ts: readonly Term[], look?: Look): CoefPic | null {
  if (ts.length < 2 || ts.length > 3 || isNumT(ts[0]) || ts.some((t) => monoKey(t.m) !== monoKey(ts[0].m) || t.c.n === 0)) return null;
  const dec = ts.some((t) => t.dec);
  if (dec ? ts.some((t) => 10 % t.c.d !== 0) : ts.every((t) => t.c.d === 1)) return null;
  const p = new CoefPic(ts, look);
  return p.ok ? p : null;
}

/* ---- なぜ？ ---- */

/** なぜ、分母をそろえるの？ fig: false なら、図をつけない（本編の図と同じになるとき） */
export function whyDen(its: readonly Item[], o: { fig?: boolean } = {}): Why {
  const L = denOf(its),
    p = o.fig === false || its.length < 2 ? null : fracPic(its);
  return why(
    'なぜ、分母をそろえるの？',
    '分数は、分母が同じになると、**分子どうし**をたしたり、ひいたりできる。',
    [
      ...(p ? [{ play: [p.first, p.times().fig!, p.same().fig!], note: '細かく切っても、ぬった所の大きさは変わらない。だから、分母と分子に同じ数をかけてよい' }] : []),
      { lines: [calc0(plainMx(its)), calc(plainSame(cellsOf(its, L), { L }))], note: `${its.length > 2 ? 'どれも' : 'どちらも'}「$${L}$ 等分したものが、いくつ分か」で数えられる` },
      ...(p ? [] : [{ text: '分母と分子に同じ数をかけても、分数の大きさは変わらない。文字があっても同じだよ。' }]),
    ],
    '分母だけを変えてはいけない。分子にも、同じ数をかける。',
  );
}
/** なぜ、分子に（ ）をつけるの？ */
export function whyNumPar(its: readonly Item[]): Why {
  const L = denOf(its);
  const gs = its.filter(isG);
  const g = gs.find((t) => t.c.n < 0 && L / t.c.d > 1) ?? gs.find((t) => L / t.c.d > 1) ?? gs[0];
  if (!g) return whyDen(its);
  const f = L / g.c.d,
    a = Math.abs(g.c.n),
    k = a * f;
  const one: Group = { ...g, c: qabs(g.c), over: true };
  const from = plainMx([one]),
    good = `[${k === 1 ? plainMx(g.ts) : `${k}(${plainMx(g.ts)})`}/${L}]`,
    bad = `[${plainMx(g.ts.map((u, j) => (j ? u : { ...u, c: qmul(u.c, Q(k)) })))}/${L}]`;
  const vs = varsOfItems([g]);
  const env = pickEnv(vs, (e) => pval(polyOfItems([one]), e), (v) => v.n > 0 && v.d <= 4) ?? pickEnv(vs, (e) => pval(polyOfItems([one]), e));
  const badV = env && qmul(pval(norm(g.ts.map((u, j) => ({ c: j ? u.c : qmul(u.c, Q(k)), m: u.m }))), env.env), Q(1, L));
  const blocks: WhyBlock[] = [
    {
      lines: f > 1 ? [calc0(from), calc(`[${a === 1 ? '' : a}#e{(#k{${plainMx(g.ts)}})}×${f}/${g.c.d}×${f}]`), calc(good)] : [calc0(from), calc(`[#e{(#k{${plainMx(g.ts)}})}/${L}]`)],
      note: f > 1 ? `分子の ${eachOf(g.ts)} にも、$${f}$ をかけることになる` : '分子は、ひとまとまりの式',
    },
  ];
  if (env && badV && k > 1 && !qeq(badV, env.v)) blocks.push({ text: `${env.text} を入れて、たしかめよう。\n$${from}$ は $${nMx(env.v)}$、$${good}$ も $${nMx(env.v)}$ で同じ。（ ）を忘れた $${bad}$ は $${nMx(badV)}$ になって、ちがう値だよ。` });
  else blocks.push({ text: `$${from}$ は $(${plainMx(g.ts)})÷${g.c.d}$ のこと。分子は、もともと（ ）に入っているのと同じだよ。` });
  return why(
    'なぜ、分子に（ ）をつけるの？',
    '分数の線は、分子を**ひとまとまり**にしている。だから、分子に数をかけるときは（ ）をつけて、全部の項にかける。',
    blocks,
    '前が $-$ の分数では、（ ）を忘れると、うしろの項の符号までまちがえてしまう。',
  );
}

/** 「式だけを L 倍すると、大きさが変わる。方程式は、両辺を L 倍するから ＝ がくずれない」の図（2枚） */
export function keepDenFigs(L: number): Scene[] {
  const long = 236,
    u = Math.max(long / L, 9),
    x = 6;
  const one = (t: number): Scene => {
    const w = t ? long : u;
    const bar = (id: string, y: number, pen: Pen): El => boxAt(id, x, y, w, 20, { pen, fill: 0.4, w: 1.8 });
    const els: (El | null)[] = [
      txt('h1', at(x, 10), '"式の計算"', { size: 13.5, anchor: 'l', pen: 'g', bold: true, enter: 'none' }),
      bar('e', 22, 'a'),
      t ? boxAt('e0', x, 22, u, 20, { pen: 'e', dash: true, w: 2 }) : null,
      txt('et', at(x + w + 8, 32), t ? (L > 999 ? '"大きくなった！"' : `"${L}倍になった！"`) : '"もとの式"', { size: L > 99 ? 11 : 13, anchor: 'l', pen: t ? 'e' : 'k' }),
      seg('ln', at(0, 58), at(PW, 58), { pen: 'g', w: 1, o: 0.5, enter: 'none' }),
      txt('h2', at(x, 75), '"方程式（左辺 ＝ 右辺）"', { size: 13.5, anchor: 'l', pen: 'g', bold: true, enter: 'none' }),
      bar('l', 87, 'c'),
      bar('r', 113, 'c'),
      txt('lt', at(x + w + 8, 97), t ? `"左辺 ${L}倍"` : '"左辺"', { size: 13, anchor: 'l' }),
      txt('rt', at(x + w + 8, 123), t ? `"右辺 ${L}倍"` : '"右辺"', { size: 13, anchor: 'l' }),
    ];
    return paper(els, 138, t ? `式だけを ${L} 倍すると、もとより長い帯になる。方程式は、左辺と右辺の両方が ${L} 倍になり、長さは等しいまま` : '式の大きさを表す帯が1本。方程式の左辺と右辺を表す、同じ長さの帯が2本');
  };
  return [one(0), one(1)];
}
/** なぜ、分母をはらってはいけないの？（方程式とのちがい） */
export function whyKeepDen(its: readonly Item[]): Why {
  const L = denOf(its);
  const p = polyOfItems(its),
    e = pickEnv(varsOfItems(its), (x) => pval(p, x), (v) => v.n > 0);
  const text = e
    ? `${e.text} のとき、もとの式の値は $${nMx(e.v)}$。\n$${L}$ 倍して分母をなくすと、値は $${nMx(qmul(e.v, Q(L)))}$ になる。もう、もとの式とは等しくないよ。`
    : `$${L}$ 倍すると、式の値も $${L}$ 倍になる。もう、もとの式とは等しくないよ。`;
  return why(
    'なぜ、分母をはらってはいけないの？',
    `式だけを ${L} 倍すると、**値も ${L} 倍**に変わってしまう。だから、分母は最後まで残しておく。`,
    [
      { play: keepDenFigs(L), note: '方程式は、両辺を同じ数だけ倍にするので、＝ がくずれない。式の計算には、もう片方の辺が無い' },
      { text },
    ],
    '「分母をはらう」が使えるのは、**＝ のある方程式だけ**。',
  );
}
/** なぜ、うしろの項の符号はそうなるの？（−3(x+2) の +2 が −6 になる、など）。前の数が正のかっこなら、分配の説明。＋(x−3) のように数も無いときは、そのままはずせるわけ */
export function whyOpen(g: Group): Why {
  const out = expandOne(g),
    k = g.c,
    minus1 = qeq(k, Q(-1)),
    kk = `(${nMx(k)})`,
    lines = [calc0(plainMx([g])), calc(g.ts.map((t, i) => `${i ? '+' : ''}#e{${k.n < 0 ? kk : nMx(k)}}×${par(t)}`).join('')), calc(plainMx(out))];
  if (qeq(k, Q(1))) {
    const down = g.ts.some((t, i) => i > 0 && t.c.n < 0),
      op = down ? '-' : '+';
    return why(
      'なぜ、そのままはずせるの？',
      'かっこの前が $+$ のときは、中の項を**順にたしていく**だけ。だから、符号はどれも変わらない。',
      [
        { lines: [calc0(`10+(5${op}3)`), calc(`10+5${op}3`), calc(down ? '12' : '18')], note: `$5${op}3$ をたすのは、$5$ をたしてから $3$ を${down ? 'ひく' : 'たす'}のと同じ` },
        { lines: [ctr(`+${plainMx([g])}"　→　"${out.map((t) => (t.c.n < 0 ? '' : '+') + termMx(t)).join('')}`)] },
      ],
      '中の符号が全部変わるのは、前が $-$ のかっこだけ。',
    );
  }
  if (k.n > 0)
    return why(
      'かっこの前の数は、どこにかけるの？',
      `かっこの中は、ひとまとまり。前の $${nMx(k)}$ は、中の**全部の項**にかける。`,
      [{ lines, note: `${eachOf(g.ts)} にも、$${nMx(k)}$ をかける` }],
      'うしろの項に、かけ忘れないように。',
    );
  const z = g.ts[g.ts.length - 1],
    r = out[out.length - 1];
  return why(
    `なぜ、うしろの項は ${r.c.n < 0 ? '−' : '＋'} になるの？`,
    `かっこの前の $${minus1 ? '-' : nMx(k)}$ は、**うしろの項にも**かかる。負の数をかけると、符号が変わる。`,
    [
      { lines, note: minus1 ? '$-$ は「$-1$ をかける」ことと同じ' : `${eachOf(g.ts)} にも、$${nMx(k)}$ をかける` },
      { lines: [calc0(`${kk}×${par(z)}`), calc(termMx(r))], note: z.c.n < 0 ? '負の数どうしのかけ算は、正の数' : '負の数と正の数のかけ算は、負の数' },
    ],
    `$${plainMx([out[0], ...out.slice(1).map((t) => ({ ...t, c: qneg(t.c) }))])}$ とするまちがいが多い。`,
  );
}
/** なぜ、全部の項をわるの？（[6x-9/12] → [2x-3/4]） */
export function whyCut(ts: readonly Term[], d: number, g: number): Why {
  const all = `[${plainMx(ts)}/${d}]`,
    out = ts.map((t) => ({ ...t, c: qmul(t.c, Q(1, g)) })),
    res = d === g ? plainMx(out) : `[${plainMx(out)}/${d / g}]`;
  if (ts.length < 2)
    return why('なぜ、約分できるの？', '分母と分子を**同じ数でわっても**、分数の大きさは変わらない。', [{ lines: [calc0(all), calc(res)], note: `分母と分子を、$${g}$ でわった` }]);
  const parts = ts.map((t, i) => `${t.c.n < 0 ? '-' : i ? '+' : ''}[${termMx({ ...t, c: qabs(t.c) })}/${d}]`).join('');
  return why(
    'なぜ、全部の項を同じ数でわるの？',
    '分子の**すべての項**と分母を、同じ数でわる。1つでも、われない項があれば、約分できない。',
    [
      { lines: [calc0(all), calc(parts)], note: '分子の項を、1つずつの分数に分けて考える' },
      { lines: [calc0(parts), calc(res)], note: `どの分数も、$${g}$ で約分できる` },
    ],
    `$${termMx({ ...ts[0], c: qabs(ts[0].c) })}$ と $${d}$ だけを約分して、ほかの項をそのままにしないこと。`,
  );
}

/* ---- 1. 分数の式の和・差 ---- */

const resOf = (ts: Term[], d: number): FracRes => {
  const poly = norm(ts.map((t) => ({ c: qmul(t.c, Q(1, d)), m: t.m })));
  const one = ts.length === 1 && ts[0].c.n < 0;
  return {
    ts,
    d,
    mx: d === 1 ? plainMx(ts) : one ? `-[${termMx({ ...ts[0], c: qneg(ts[0].c) })}/${d}]` : `[${plainMx(ts)}/${d}]`,
    split: plainMx(ts.map((t) => ({ ...t, c: qmul(t.c, Q(1, d)) }))),
    poly,
  };
};
/** 選択肢の式を、分数の形に包む */
const wrapQuiz = (q: Quiz[], f: (mx: string) => string): Quiz[] => {
  const w = (s: string): string => s.replace(/^\$([^$]+)\$$/, (_, m: string) => `$${f(m)}$`);
  return q.map((x) => ({ ...x, ok: w(x.ok), ng: x.ng.map((n) => ({ ...n, a: w(n.a) })) }));
};
const list = (ns: readonly (number | string)[]): string => ns.map((n) => `$${n}$`).join(' と ');
/** 同じ文字の項を、となりに集める。文字の項を先に、数の項をあとに */
const order = (ts: readonly Term[]): Term[] => ((g) => [...g.filter((t) => !isNumT(t)), ...g.filter(isNumT)])(gather(ts));
/** 同じ文字の項ごとの組 */
const kinds = (ts: readonly Term[]): Term[][] => [...new Set(ts.map((t) => monoKey(t.m)))].map((k) => ts.filter((t) => monoKey(t.m) === k));
const boxesOf = (ts: readonly Term[]): NumBox[] => kinds(ts).map((k) => ({ id: k[0].id, its: k }));
const sumOfC = (ts: readonly Term[]): Rat => ts.reduce((a, t) => qadd(a, t.c), Q0);

/** 分子の計算（かっこをはずす → 集める → まとめる）で使うもの */
interface Num {
  b: Builder;
  line: (mx: string) => Line;
  wrap: (mx: string) => string;
  look: Look;
  ask: boolean;
  fine: boolean;
  pic: FracPic | null;
  L: number;
}
function openAll(N: Num, its: readonly Item[]): Term[] {
  const gs = its.filter(isG);
  if (!gs.length) return its as Term[];
  const neg = gs.find((g) => g.c.n < 0) ?? gs[0],
    q = N.ask ? wrapQuiz(quizExpand(its, neg), N.wrap) : [];
  if (!N.fine) {
    const r = expand(N.b, its, { line: N.line, look: N.look, quiz: false });
    N.b.ask(q);
    return r;
  }
  N.b.group({
    label: 'かっこをはずす',
    goal: `${N.L > 1 ? '分子の' : ''}かっこをはずして、項だけの式にする`,
    desc: gs.every((g) => qeq(g.c, Q(1))) ? '前が $+$ のかっこは、中の符号を変えないで、そのままはずす' : gs.map((g) => `$${plainMx([g])}=${plainMx(expandOne(g))}$`).join('、'),
    quiz: q,
  });
  let cur: Item[] = [...its];
  const box: NumBox[] = its.map((t) => ({ id: t.id, its: [t] }));
  for (const g of gs) {
    const out = expandOne(g),
      unit = qeq(qabs(g.c), Q(1)),
      minus = g.c.n < 0;
    cur = cur.flatMap((t) => (t === g ? out : [t]));
    box[its.indexOf(g)] = { id: g.id, its: out };
    N.b.step(N.line(cards(cur, N.look)), {
      label: unit ? (minus ? '−のかっこをはずす' : '＋のかっこをはずす') : `${plainL(nMx(g.c))} をかけてはずす`,
      desc: unit ? (minus ? `前が $-$ なので、符号を全部変えて $${plainMx(out)}$` : '前に $-$ も数も無いかっこは、そのままはずせる') : `$${plainMx([g])}=${plainMx(out)}$`,
      merge: unit ? {} : Object.fromEntries(out.map((t) => [t.id, [g.id]])),
      ...(unit && minus ? { flip: out.map((t) => t.id) } : {}),
      ...(g === neg ? { why: whyOpen(g) } : {}),
      ...(N.pic ? N.pic.to(box, N.L) : {}),
    });
  }
  return cur as Term[];
}
function uniteAll(N: Num, ts: readonly Term[]): Term[] {
  if (!N.fine) {
    const r = collect(N.b, ts, { line: N.line, look: N.look, quiz: false });
    if (N.ask && r.length !== ts.length) N.b.ask(wrapQuiz(quizSum(gather(ts), r), N.wrap));
    return r;
  }
  const g = order(ts),
    like = kinds(g).filter((k) => k.length > 1);
  if (!like.length) return [...ts];
  if (g.some((t, i) => t.id !== ts[i].id))
    N.b.add(N.line(cards(g, N.look)), {
      label: '同じ文字の項を集める',
      goal: '文字の部分が同じ項を、となりに集める',
      desc: '項は、前の符号といっしょに動かす',
      why: whyGather(ts, g),
      ...(N.pic ? N.pic.to(boxesOf(g), N.L) : {}),
    });
  N.b.group({
    label: N.L > 1 ? '分子をまとめる' : '1つにまとめる',
    goal: `${N.L > 1 ? '分子の、' : ''}同じ文字の項を、1つの項にする`,
    desc: like.map((k) => `$${plainMx(k)}=${termMx({ ...k[0], c: sumOfC(k) })}$`).join('、'),
    ...(N.ask ? { quiz: wrapQuiz(quizSum(g, sumLike(g).ts), N.wrap) } : {}),
  });
  let cur: Term[] = g;
  for (const k of like) {
    const n = term1(sumOfC(k), k[0].m),
      l = monoMx(k[0].m),
      i = cur.indexOf(k[0]),
      gone = n.c.n === 0 && cur.length > k.length;
    cur = [...cur.slice(0, i), ...(gone ? [] : [n]), ...cur.slice(i + k.length)];
    N.b.step(N.line(cards(cur, N.look)), {
      label: gone ? '0 になって消える' : l ? `${plainL(l)} の項をまとめる` : '数の項をまとめる',
      desc: `$${plainMx(k)}=${termMx(n)}$${l && !gone ? `。計算するのは係数だけ` : ''}`,
      merge: gone ? {} : { [n.id]: k.map((t) => t.id) },
      ...(k === like[0] ? { why: whyUnite(k, n) } : {}),
      ...(N.pic ? N.pic.to(boxesOf(cur), N.L, { [n.id]: k.map((t) => t.id) }) : {}),
    });
  }
  return cur;
}
const whyUnite = (k: readonly Term[], n: Term): Why => {
  const l = monoMx(k[0].m);
  if (!l) return why('数の項は、どうまとめるの？', '数だけの項は、ふつうの**正負の数の計算**と同じ。', [{ lines: [calc0(plainMx(k)), calc(termMx(n))] }]);
  return why(
    'なぜ、係数だけを計算するの？',
    `$${l}$ が**いくつ分あるか**を数えている。だから、計算するのは係数だけで、$${l}$ はそのまま残る。`,
    [{ lines: [calc0(plainMx(k)), calc(coefSum(k)), calc(termMx(n))] }],
    '文字の項と数の項は種類がちがう。分子の中でも、まとめられない。',
  );
};

/** 分数の式の和・差を、最後まで計算する（はじめの行は、呼ぶ前に出しておく） */
export function fracSum(b: Builder, src: readonly Item[], o: FracOpt): FracRes {
  const look = o.look ?? lookOf(varsOfItems(src)),
    ask = o.quiz !== false,
    pic = o.pic ?? null,
    fine = !!o.fine || !!pic;
  const flat: Num = { b, line: o.line, wrap: (m) => m, look, ask, fine, pic: null, L: 1 };

  /* かっこの中に分数があるもの（[1/2]([1/3]x-1) など）は、先にはずしておく */
  let its: readonly Item[] = src;
  if (its.some((t) => t.k === 'g' && t.ts.some((u) => u.c.d !== 1))) its = openAll(flat, its);
  const L = denOf(its);
  if (L === 1) return resOf(uniteAll(flat, openAll(flat, its)), 1);

  const B = `${its[0].id}B`,
    D = `${its[0].id}D`,
    cs = cellsOf(its, L),
    nums = upItems(cs);
  if (its.length > 1) {
    /* 通分する */
    if (cs.some((c) => c.f > 1)) {
      const wrapped = cs.some((c) => c.it.k === 'g' && c.f > 1),
        ds = [...new Set(cs.map((c) => c.d).filter((d) => d > 1))],
        whole = cs.find((c) => c.d === 1),
        nd = whole ? plainMx([{ ...whole.it, c: qabs(whole.it.c) }]) : '';
      b.group({
        label: `分母を${L}にそろえる`,
        goal: `分母を ${L} にそろえて、分子どうしを計算する`,
        desc: [ds.length > 1 ? `${list(ds)} の最小公倍数は $${L}$` : '', whole ? `分母の無い $${nd}$ は、$[${nd}/1]$ と考える` : '分母と分子に、同じ数をかける'].filter(Boolean).join('。'),
        ...(ask ? { quiz: quizCommon(cs, L) } : {}),
      });
      b.step(o.line(rowTimes(cs, look)), {
        label: '同じ数をかける',
        desc: `${whole ? `$${nd}$ は $[${nd}/1]$ と考える。` : ''}分母と分子に、同じ数をかける${wrapped ? '。分子は（ ）で、ひとまとめ' : ''}`,
        why: wrapped ? whyNumPar(its) : whyDen(its, { fig: !pic }),
        ...(pic ? pic.times() : {}),
      });
      const merge: Record<string, string[]> = {};
      for (const c of cs) {
        if (c.f === 1) continue;
        merge[c.it.id + 'D'] = [c.it.id + 'E'];
        if (c.it.k === 't') merge[c.it.id] = [c.it.id + 'F'];
        else if (c.a !== 1) merge[c.it.id] = [c.it.id + 'A'];
      }
      b.step(o.line(rowSame(cs, L, look)), {
        label: '分母がそろった',
        desc: `どの分数も、分母が $${L}$ になった`,
        merge,
        ...(wrapped ? { why: whyDen(its, { fig: !pic }) } : {}),
        ...(pic ? pic.same() : {}),
      });
    }
    /* 1つの分数にまとめる */
    const ids = its.slice(1).map((t) => t.id);
    b.add(o.line(`@${B}{[${cards(nums, look)}/@${D}{${L}}]}`), {
      label: '1つの分数にまとめる',
      goal: '分母はそのまま残して、分子を1つの式にする',
      desc: '分母が同じだから、分子どうしを、たす・ひく。分母は、そのまま',
      merge: { [B]: ids.map((i) => i + 'B'), [D]: ids.map((i) => i + 'D') },
      why: whyKeepDen(its),
      ...(ask ? { quiz: quizOne(cs, L) } : {}),
      ...(pic ? pic.one(nums.map((t) => ({ id: t.id, its: [t] }))) : {}),
    });
  }
  const N: Num = { b, line: (m) => o.line(`@${B}{[${m}/@${D}{${L}}]}`), wrap: (m) => `[${m}/${L}]`, look, ask, fine, pic, L };
  /* 分数が1つだけのとき（[2x-4/6]）は、はずす（ ）が見えていない。そのまま、分子の計算に進む */
  const one = nums.length === 1 ? nums[0] : null;
  const top: readonly Item[] = one?.k === 'g' && qeq(one.c, Q(1)) ? one.ts : nums;
  return finish(N, uniteAll(N, openAll(N, top)), B, D, o);
}
/** 分子がまとまったあと：0 になった・約分できる・− を前に出す */
function finish(N: Num, ts0: Term[], B: string, D: string, o: FracOpt): FracRes {
  const { b, look, L, pic } = N;
  let ts = ts0,
    d = L;
  if (ts.every((t) => t.c.n === 0)) {
    const z = [term1(0)];
    b.add(o.line(cards(z, look)), {
      label: '0 になる',
      goal: '分子が 0 になったので、答えは 0',
      desc: `$0÷${L}=0$。分子が $0$ の分数は、$0$ になる`,
      why: why('なぜ、分母がなくなるの？', '$0$ を何等分しても、1つ分は $0$。だから、分母が何でも、分数の大きさは $0$。', [{ lines: [calc0(`[0/${L}]`), calc(`0÷${L}`), calc('0')] }]),
      ...(pic ? pic.to(boxesOf(z), 1) : {}),
    });
    return resOf(z, 1);
  }
  const g = ts.reduce((a, t) => gcd(a, Math.abs(t.c.n)), L);
  if (g > 1) {
    const cut = (n: number): string => `~{${n}}{${n / g}}`;
    const mark = ts.map((t, i) => `&${look(t.m)}@${t.id}{${t.c.n < 0 ? '-' : i ? '+' : ''}${cut(Math.abs(t.c.n))}${monoMx(t.m)}}`).join('');
    const ns = [...new Set([...ts.map((t) => Math.abs(t.c.n)), L])];
    b.group({
      label: '約分する',
      goal: '分子の全部の項と分母を、同じ数でわる',
      desc: ns.length > 1 ? `${ns.map((n) => `$${n}$`).join('、')} は、どれも $${g}$ でわれる` : `分子の項も分母も、$${g}$ でわれる`,
      ...(N.ask ? { quiz: quizCut(ts, L, g) } : {}),
    });
    b.step(o.line(`@${B}{[${mark}/@${D}{${cut(L)}}]}`), { label: `どれも ${g} でわる`, desc: `分子の全部の項と、分母を、$${g}$ でわる`, why: whyCut(ts, L, g) });
    ts = ts.map((t) => ({ ...t, c: qmul(t.c, Q(1, g)) }));
    d = L / g;
    b.step(o.line(d === 1 ? cards(ts, look) : `@${B}{[${cards(ts, look)}/@${D}{${d}}]}`), {
      label: '約分した形にする',
      desc: d === 1 ? '分母が $1$ になったので、分数ではなくなった' : 'もう、同じ数ではわれない',
      merge: {},
      ...(pic ? pic.to(boxesOf(ts), d) : {}),
    });
  }
  if (d > 1 && ts.length === 1 && ts[0].c.n < 0) {
    const t = { ...ts[0], c: qneg(ts[0].c) };
    b.add(o.line(`-@${B}{[${card(t, look)}/@${D}{${d}}]}`), {
      label: '− を分数の前に出す',
      goal: '見やすい形にする',
      desc: '分子の $-$ は、分数の前に書いてもよい',
      why: why('なぜ、− を前に出していいの？', '負の数を正の数でわると、答えは負の数。だから、**分数ぜんたいが負**になる。', [{ lines: [calc0(`[${termMx(ts[0])}/${d}]`), calc(`(${termMx(ts[0])})÷${d}`), calc(`-[${termMx(t)}/${d}]`)] }]),
    });
  }
  return resOf(ts, d);
}
function quizCommon(cs: readonly Cell[], L: number): Quiz[] {
  const g = cs.some((c) => c.it.k === 'g' && c.f > 1);
  return choose(`分母を ${L} にそろえると、どれ？`, `$${plainSame(cs, { L })}$`, [
    g && [`$${plainSame(cs, { L, par: false })}$`, '分子は、ひとまとまり。（ ）をつけて、全部の項にかけよう'],
    [`$${plainSame(cs, { L, k: (c) => c.a })}$`, '分母だけを変えると、分数の大きさが変わるよ。分子にも同じ数をかけよう'],
    [`$${plainSame(cs, { L: 0 })}$`, '分母を消すと、式の値が変わってしまうよ。式の計算では、分母を残そう'],
  ], undefined, sameExpr);
}
function quizOne(cs: readonly Cell[], L: number): Quiz[] {
  const up = upItems(cs),
    ok = `[${plainMx(up)}/${L}]`;
  /* 2つめからの（ ）を忘れる */
  const noPar = up.map((t, i): Item[] => (i && t.k === 'g' ? t.ts.map((u, j) => (j ? u : { ...u, c: qmul(u.c, t.c) })) : [t])).flat();
  const flip = up.map((t, i) => (i === up.length - 1 ? { ...t, c: qneg(t.c) } : t));
  return choose('1つの分数にまとめると、どれ？', `$${ok}$`, [
    [`$${plainMx(up)}$`, '分母をなくせるのは、方程式のとき。式の計算では、分母を残すよ'],
    up.some((t, i) => i > 0 && t.k === 'g') && [`$[${plainMx(noPar)}/${L}]$`, 'うしろの分子にも、（ ）をつけたままにしよう'],
    [`$[${plainMx(up)}/${L * 2}]$`, '分母どうしは、たさないよ。同じ分母のまま、分子だけを計算しよう'],
    [`$[${plainMx(flip)}/${L}]$`, '分数の前の符号を、そのまま分子にもっていこう'],
  ], undefined, sameExpr);
}
function quizCut(ts: readonly Term[], d: number, g: number): Quiz[] {
  const small = ts.map((t) => ({ ...t, c: qmul(t.c, Q(1, g)) }));
  const show = (x: readonly Term[], k: number): string => (k === 1 ? plainMx(x) : `[${plainMx(x)}/${k}]`);
  return choose('約分すると、どれ？', `$${show(small, d / g)}$`, [
    ts.length > 1 && [`$${show(ts.map((t, i) => (i ? t : small[0])), d / g)}$`, '約分するときは、分子の**全部の項**をわるよ'],
    ts.length > 1 && [`$${show(ts.map((t, i) => (i === ts.length - 1 ? small[i] : t)), d / g)}$`, 'はじめの項も、同じ数でわろう'],
    [`$${show(small, d)}$`, '分子をわったら、分母も同じ数でわるよ'],
    [`$${show(ts, d / g)}$`, '分母をわったら、分子も同じ数でわるよ'],
  ], undefined, sameExpr);
}

/* ---- 2. 係数が分数の項をまとめる ---- */

/** 係数が分数の項は、どうまとめるの？ fig: false なら、図をつけない（本編の図と同じになるとき） */
export function whyCoef(g: readonly Term[], o: { fig?: boolean } = {}): Why {
  const l = monoMx(g[0].m),
    L = g.reduce((a, t) => lcm(a, t.c.d), 1),
    r: Term = { ...g[0], c: sumOfC(g), over: false },
    p = o.fig === false ? null : coefPic(g);
  const top = (f: (t: Term) => string): string => g.map((t, i) => `${t.c.n < 0 ? '-' : i ? '+' : ''}${f(t)}`).join(''),
    up = top((t) => `[${(Math.abs(t.c.n) * L) / t.c.d}/${L}]`);
  const lines: WhyBlock = { lines: [calc0(plainMx(g)), ...(l ? [calc(`(${top((t) => nMx(qabs(t.c)))})${l}`), calc(`(${up})${l}`)] : [calc(up)]), calc(termMx(r))] };
  return why(
    l ? '係数が分数のときは、どうまとめるの？' : '分数の項は、どうまとめるの？',
    l ? '文字の部分はそのままにして、**係数どうし**を計算する。分母がちがえば、通分する。' : '分母をそろえて（通分して）、分子どうしを計算する。',
    p ? [{ play: [p.first, p.same().fig!, p.over().fig!, p.end(r).fig!], note: '同じ大きさに切り分けると、いくつ分かを数えられる' }, lines] : [lines],
    l ? `$${l}$ を書き忘れないこと。計算したのは、係数だけ。` : '分母だけを変えてはいけない。分子にも、同じ数をかける。',
  );
}

/** 係数が分数の項をまとめる。1手も要らなければ、何もしない */
export function collectFrac(b: Builder, src: readonly Term[], o: CollectOpt & { pic?: CoefPic | null }): Term[] {
  if (!hasDen(src)) return collect(b, src, o);
  const look = o.look ?? lookOf(varsOfItems(src)),
    ask = o.quiz !== false,
    pics = o.pic ?? null,
    ts = order(src);
  if (!sumLikeAny(ts)) return [...src];
  if (ts.some((t, i) => t.id !== src[i].id)) {
    /* 動かした項の符号を、置いてきてしまうまちがい */
    const moved = ts.find((t, i) => i > 0 && src[i].id !== t.id && t.c.n < 0) ?? ts.find((t, i) => i > 0 && src[i].id !== t.id);
    b.add(o.line(cards(ts, look)), {
      label: '同じ文字の項を集める',
      goal: '文字の部分が同じ項を、となりに集める',
      desc: '項は、前の符号といっしょに動かす',
      why: whyGather(src, ts),
      ...(ask && moved ? { quiz: choose('項をならべかえると、どれ？', `$${plainMx(ts)}$`, [[`$${plainMx(ts.map((t) => (t.id === moved.id ? { ...t, c: qneg(t.c) } : t)))}$`, `$${termMx(moved)}$ の符号は、動かしても変わらないよ`]], undefined, sameExpr) } : {}),
    });
  }
  let cur: Term[] = ts;
  for (const g of kinds(ts)) {
    if (g.length < 2) continue;
    const pic = pics?.of(g) ? pics : null;
    const l = monoMx(g[0].m),
      L = g.reduce((a, t) => lcm(a, t.c.d), 1),
      n = term1(sumOfC(g), g[0].m),
      sum = n.c,
      minus = sum.n < 0 ? '-' : '',
      kd = look(g[0].m),
      i0 = cur.indexOf(g[0]),
      before = cur.slice(0, i0),
      after = cur.slice(i0 + g.length);
    /** その種類の項の所だけを、mx に入れかえた行 */
    const put = (s: string, plus: boolean): Line => o.line(`${before.length ? cards(before, look) : ''}${before.length && plus ? '+' : ''}${s}${after.map((t) => card(t, look)).join('')}`);
    const inner = (f: (t: Term) => string): string => g.map((t, i) => `${t.c.n < 0 ? '-' : i ? '+' : ''}${f(t)}`).join('');
    const top = (t: Term): string => String((Math.abs(t.c.n) * L) / t.c.d),
      over = (t: Term): string => (L === 1 ? top(t) : `[${top(t)}/${L}]`);
    const den = g.some((t) => t.c.d !== L),
      raw = (Math.abs(sum.n) * L) / sum.d,
      m0 = l ? {} : { [n.id]: g.map((t) => t.id) },
      w = whyCoef(g, { fig: !pic });
    b.group({
      label: l ? `${plainL(l)} の項をまとめる` : '数の項をまとめる',
      goal: l ? '係数どうしを計算して、1つの項にする' : '数の項どうしを計算して、1つの数にする',
      desc: `$${plainMx(g)}=${termMx(n)}$`,
      ...(ask ? { quiz: quizCoef(g, n) } : {}),
    });
    if (l) b.step(put(`&${kd}@${n.id}{(${inner((t) => nMx(qabs(t.c)))})${l}}`, true), { label: '係数をまとめる', desc: `$${l}$ の前の数（係数）だけを、（ ）に集める`, merge: { [n.id]: g.map((t) => t.id) }, why: w });
    if (den) {
      if (l) b.step(put(`&${kd}@${n.id}{(${inner(over)})${l}}`, true), { label: '係数を通分する', desc: `分母を $${L}$ にそろえる`, merge: {}, ...(pic ? pic.same() : {}) });
      else b.step(put(g.map((t, i) => `&${kd}@${t.id}{${t.c.n < 0 ? '-' : i || before.length ? '+' : ''}${over(t)}}`).join(''), false), { label: '通分する', desc: `分母を $${L}$ にそろえる`, merge: {}, why: w });
    }
    cur = [...before, ...(sum.n === 0 ? [] : [n]), ...after];
    if (sum.n !== 0 && L > 1) {
      /* 分子だけを計算する。約分できるときは、もう1手 */
      const cut = sum.d !== L;
      b.step(cut ? put(`&${kd}@${n.id}{${minus}[${raw}/${L}]${l}}`, !minus) : o.line(cards(cur, look)), { label: '分子どうしを計算する', desc: `$${inner(top)}=${minus}${raw}$。分母は、そのまま`, merge: m0, ...(l || den ? {} : { why: w }), ...(pic ? pic.sum(n) : {}) });
      if (cut) b.step(o.line(cards(cur, look)), { label: '約分する', desc: `分母と分子を、$${L / sum.d}$ でわる${l && sum.d === 1 && Math.abs(sum.n) === 1 ? `。$1${l}$ の $1$ は書かない` : ''}`, merge: {}, ...(pic ? pic.end(n, sum.d) : {}) });
      continue;
    }
    b.step(o.line(cards(cur, look)), { label: sum.n === 0 ? '0 になって消える' : '計算する', desc: `$${plainMx(g)}=${termMx(n)}$`, merge: sum.n === 0 ? {} : m0, ...(l || den ? {} : { why: w }), ...(pic ? pic.sum(n) : {}) });
  }
  return cur.length ? cur : [term1(0)];
}
const sumLikeAny = (ts: readonly Term[]): boolean => sumLike(ts).ts.length !== ts.length || ts.some((t) => t.c.n === 0);
/** 記法 → ただの文字（名前や読み上げの文に使う） */
const plainL = (s: string): string => s.replace(/\^\{?2\}?/g, '²').replace(/\^\{?3\}?/g, '³').replace(/\[([^/\]]+)\/([^\]]+)\]/g, '$1/$2').replace(/#[a-z]\{|[{}^]/g, '').replace(/-/g, '−');
function quizCoef(g: readonly Term[], n: Term): Quiz[] {
  const l = monoMx(g[0].m),
    show = (c: Rat, letters: boolean = true): string => `$${letters ? termMx({ ...n, c, over: false }) : nMx(c)}$`;
  /* 分母どうし・分子どうしを、そのまま計算してしまう */
  const nn = g.reduce((a, t) => a + t.c.n, 0),
    dd = g.reduce((a, t, i) => (i ? a + (t.c.n < 0 ? -t.c.d : t.c.d) : t.c.d), 0);
  const w = g.slice(1).reduce((a, t) => qadd(a, qneg(t.c)), g[0].c);
  /* 項が多いときは、問いの文に式ぜんぶを書かない */
  return choose(g.length > 4 || emOf(plainMx(g)) > 18 ? '係数をまとめると、どれ？' : `$${plainMx(g)}$ は、どれ？`, show(n.c), [
    dd !== 0 && nn !== 0 && [show(Q(nn, dd)), '分母どうし・分子どうしを、そのまま計算しないよ。先に通分しよう'],
    w.n !== 0 && [show(w), '符号も、係数といっしょに計算しよう'],
    l !== '' && n.c.n !== 0 && [show(n.c, false), `計算したのは係数だけ。$${l}$ は、そのまま残るよ`],
    n.c.n !== 0 && [show(qneg(n.c)), '通分したあとの分子の符号を、たしかめよう'],
    l !== '' && [show(qadd(n.c, Q(1))), '通分して、分子どうしを計算しよう'],
  ], undefined, sameExpr);
}

/* ---- 3. 数 × 分数の式 ---- */

export interface TimesOpt extends CollectOpt {
  /** 数が、分数のうしろにあるとき（[2x-1/3]×6） */
  after?: boolean;
  /** 手ごとの図。cut は約分した手、par は（ ）をつけて書いた手 */
  fig?: (k: 'cut' | 'par') => Shot;
}
/** n×[(…)/d] を、約分して k(…) の形にする。前の行（n×[…/d] か [...]×n）は、呼ぶ前に出しておく */
export function timesFrac(b: Builder, n: Rat | number, g: Group, o: TimesOpt): Group {
  const m = typeof n === 'number' ? Q(n) : n,
    look = o.look ?? lookOf(varsOfItems([g]));
  const a = Math.abs(g.c.n),
    d = g.c.d,
    N = Math.abs(m.n),
    h = gcd(N, d * m.d);
  const neg = m.n < 0 !== g.c.n < 0;
  const inner = g.ts.map((u) => card(u, look)).join('');
  const c = Q((neg ? -1 : 1) * a * N, d * m.d);
  const out: Group = { ...g, c, over: c.d !== 1 };
  const num = a === 1 ? inner : `@${g.id}A{${a}}(${inner})`;
  const cut = (v: number): string => (h > 1 ? `~{${v}}{${v / h}}` : String(v));
  const nMark = (minus: boolean): string => (minus ? `(-@${g.id}{${cut(N)}})` : `@${g.id}{${cut(N)}}`);
  const frac = `@${g.id}B{[${num}/@${g.id}D{${cut(d)}}]}`;
  const p0 = plainMx([{ ...g, over: true }]);
  b.group({
    label: h > 1 ? '分母と約分する' : '分子にかける',
    goal: c.d === 1 ? 'かける数と分母を約分して、分数をなくす' : '分子にかけて、1つの分数にする',
    desc: h > 1 ? `$${N}$ と $${d}$ を、$${h}$ で約分する。分子には（ ）をつける` : `分子の全部の項に $${N}$ をかけるので、（ ）をつける`,
    ...(o.quiz === false ? {} : { quiz: quizTimes(m, g, out) }),
  });
  const w = why(
    'なぜ、約分したあとに（ ）がつくの？',
    '分子は**ひとまとまり**。数をかけるときは、（ ）をつけて、全部の項にかける。',
    [
      { lines: [calc0(o.after ? `${p0}×${nMx(m)}` : `${m.n < 0 ? `(${nMx(m)})` : nMx(m)}×${p0}`), calc(`${neg ? '-' : ''}[${N}×${a === 1 ? '' : a}(${plainMx(g.ts)})/${d}]`), calc(plainMx([out]))], note: h > 1 ? `$${N}÷${d}$ は、先に約分しておくと、あとの計算が小さい数ですむ` : '分母は、そのまま残る' },
      { text: '分数の線には、（ ）と同じはたらきがある。分数の線が消えたら、かわりに（ ）を書くよ。' },
    ],
    'はじめの項だけにかけて、うしろの項にかけ忘れないこと。',
  );
  if (h > 1)
    b.step(o.line(o.after ? `${g.c.n < 0 ? '-' : ''}${frac}×${nMark(m.n < 0)}` : `${nMark(m.n < 0)}×${g.c.n < 0 ? `(-${frac})` : frac}`), {
      label: `${h} で約分する`,
      desc: `$${N}÷${h}=${N / h}$、$${d}÷${h}=${d / h}$`,
      why: w,
      ...(o.fig?.('cut') ?? {}),
    });
  b.step(o.line(c.d === 1 ? cards([out], look) : `${c.n < 0 ? '-' : ''}@${g.id}B{[${c.n === 1 || c.n === -1 ? inner : `@${g.id}{${Math.abs(c.n)}}(${inner})`}/@${g.id}D{${c.d}}]}`), {
    label: '（ ）をつけて書く',
    desc: '分数の線のかわりに、（ ）で分子をまとめる',
    merge: a === 1 ? {} : { [g.id]: [g.id + 'A'] },
    ...(h > 1 ? {} : { why: w }),
    ...(o.fig?.('par') ?? {}),
  });
  return out;
}
function quizTimes(m: Rat, g: Group, out: Group): Quiz[] {
  const k = qabs(out.c),
    s = out.c.n < 0 ? '-' : '';
  const first = g.ts.map((t, i) => (i ? t : { ...t, c: qmul(t.c, k) }));
  return choose(k.d === 1 ? '約分すると、どれ？' : '計算すると、どれ？', `$${plainMx([out])}$`, [
    k.d === 1 && !qeq(k, Q(1)) && [`$${s}${s ? `(${plainMx(first)})` : plainMx(first)}$`, '分子は、ひとまとまり。（ ）をつけて、全部の項にかけよう'],
    [`$${s}${Math.abs(m.n)}(${plainMx(g.ts)})$`, `分母の $${g.c.d}$ でわるのを、忘れずに`],
    [`$${plainMx([{ ...out, c: qneg(out.c) }])}$`, '前の符号を、もう一度たしかめよう'],
  ], undefined, sameExpr);
}
