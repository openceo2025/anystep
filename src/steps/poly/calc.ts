/* 多項式の計算を、1手ずつ組み立てる。画面には依存しない。
 *
 * 式は「項（T）とかっこのまとまり（G）のならび」で持つ。手の順番は教科書と同じ：
 *   × ÷ を先に計算 → 内側のかっこ → わり算（全部の項をわる・逆数をかける） → 分数の式は通分（fracexp.ts）
 *   → かっこを1つずつはずす → 同類項を集める → 同類項をまとめる
 * 図は、形のちがうタイル（tiles.ts）。分数の式は帯の図（fracexp.ts の fracPic）。どちらにもできない数なら、式だけで進む。 */
import { Q, Q1, gcd, qabs, qdiv, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { expandOne, gather, lookOf, plainMx, sameExpr, sumLike, term1, termMx, tid, type Group, type Item, type Term } from '../../kit/algebra.ts';
import { choose, why, type Builder, type StepOpt } from '../../kit/build.ts';
import { coefPic, collectFrac, fracPic, fracSum, pickEnv, whyCut, type CoefPic, type FracPic } from '../../kit/fracexp.ts';
import { calc, calc0, ctr, lineMinWidth, type Line } from '../../kit/line.ts';
import { MAX_EM } from '../../kit/lint.ts';
import type { KitSolution, Quiz, Why } from '../../kit/theme.ts';
import { eMx, evalQ, varsOf, type E } from '../../math/ast.ts';
import { mWidth, mx, plain, type TermKind } from '../../math/m.ts';
import { nMx, pMx } from '../../math/num.ts';
import { monoDeg, monoKey, monoMx, toPoly, type Mono } from '../../math/poly.ts';
import { NoFig, Stage, type Blk, type Zone } from './tiles.ts';
import { valOf, whyCoef, whyDist, whyGather, whyInner, whyInvNum, whyMinus, whyMulFirst, whyPlus, whyShare, whySquare, whyStop } from './whys.ts';

export type T = Term & { raw?: string };
export interface G {
  k: 'g';
  id: string;
  /** かっこにかかる数（わり算なら 1/d） */
  c: Rat;
  how: 'plain' | 'head' | 'tail' | 'div' | 'over';
  in: Nd[];
  dec?: boolean;
  /** 打ったままの書き方（2(x−y)÷3 など。符号をのぞく） */
  raw?: string;
  /** とちゅうの書き方（3×2x+3×(−y) など。符号もふくむ） */
  show?: string;
}
export type Nd = T | G;
const err = (m: string): UserError => new UserError(m);

/* ---- 読む ---- */

const isSum = (e: E): boolean => {
  if (e.k === '(') return isSum(e.e);
  if (e.k === '/') return isSum(e.n);
  return e.k === '+' && (e.a.length > 1 || isSum(e.a[0].e));
};
/** [3(x−y)/2] のように、分子が「数×（式）」の分数か */
const timesSum = (e: E): boolean => (e.k === '(' ? timesSum(e.e) : e.k === '+' ? e.a.length === 1 && timesSum(e.a[0].e) : e.k === '*' && e.a.some((t) => isSum(t.e)));
const hasDec = (e: E): boolean => (e.k === 'n' ? e.f === 'd' : e.k === '+' || e.k === '*' ? (e.a as { e: E }[]).some((t) => hasDec(t.e)) : e.k === '(' ? hasDec(e.e) : e.k === '^' ? hasDec(e.b) : e.k === '/' ? hasDec(e.n) || hasDec(e.d) : false);
const numOf = (e: E): Rat => {
  const p = toPoly(e);
  if (!p.length) throw err('0 をかけたり、0 でわったりする部分は、とりのぞいて入れてください');
  if (p.length > 1) throw err('式どうしのかけ算は、中3で習う「展開」。ここでは、数×（式）の形にしてください');
  if (monoDeg(p[0].m)) throw err('かっこに文字をかける計算は、中3で習う「展開」。ここでは、かっこの前は数にしてください');
  return p[0].c;
};
export function nodes(e: E, s: 1 | -1 = 1): Nd[] {
  if (e.k === '+') return e.a.flatMap((t) => nodes(t.e, (t.s * s) as 1 | -1));
  const sg = (c: Rat): Rat => (s < 0 ? qneg(c) : c);
  if (e.k === '(') {
    const inner = nodes(e.e);
    if (inner.length === 1 && inner[0].k === 'g') return s > 0 ? inner : [{ ...inner[0], c: qneg(inner[0].c) }];
    return [{ k: 'g', id: tid(), c: sg(Q1), how: 'plain', in: inner }];
  }
  if (!isSum(e) && !(e.k === '*' && e.a.some((t) => isSum(t.e))) && !(e.k === '/' && timesSum(e.n))) return [termOf(e, s)];
  if (e.k === '/') {
    if (varsOf(e.d).length) throw err('分母に文字のある式は、ここではあつかえません。分母が数だけの式を入れてください');
    const d = numOf(e.d);
    if (d.d !== 1) throw err('分母は、整数にしてください');
    if (timesSum(e.n)) {
      /* 分子の（ ）の前の数は、分数の係数にして持つ（c = 3/2 なら、[3(x−y)/2] と書く） */
      const g = nodes(e.n)[0] as G,
        c = qdiv(g.c, d);
      const same = Math.abs(c.n) === Math.abs(g.c.n) && c.d === d.n && g.c.d === 1;
      const typed = `[${nMx(qabs(g.c), !!g.dec)}(${ndsMx(g.in, null)})/${d.n}]`;
      return [{ ...g, c: sg(c), how: c.d === 1 ? 'head' : 'over', ...(same ? { raw: undefined } : { raw: typed }) }];
    }
    return [{ k: 'g', id: tid(), c: sg(qdiv(Q1, d)), how: 'over', in: nodes(e.n) }];
  }
  if (e.k === '*') {
    const sums = e.a.filter((t) => isSum(t.e));
    if (sums.length > 1) throw err('（式）×（式）は、中3で習う「展開」の計算です。ここでは、数×（式）の形にしてください');
    const at = e.a.indexOf(sums[0]);
    if (sums[0].o === '/') throw err('多項式でわる計算は、ここではあつかえません');
    let c = Q1;
    e.a.forEach((t, i) => {
      if (i === at) return;
      const v = numOf(t.e);
      c = t.o === '/' ? qdiv(c, v) : qmul(c, v);
    });
    let x = sums[0].e;
    let over = false;
    while (x.k === '(') x = x.e;
    if (x.k === '/') {
      c = qdiv(c, numOf(x.d));
      over = true;
      x = x.n;
    }
    const others = e.a.filter((_, i) => i !== at),
      dec = others.some((t) => hasDec(t.e));
    const base = { k: 'g' as const, id: tid(), c: sg(c), in: nodes(x), ...(dec ? { dec } : {}) };
    if (others.length === 1 && !over) {
      const how = at === 0 ? (others[0].o === '/' ? 'div' : 'tail') : 'head';
      return [{ ...base, how }];
    }
    return [{ ...base, how: c.d === 1 ? 'head' : 'over', raw: eMx(e) }];
  }
  throw err('この形の式は、まだあつかえません');
}
function termOf(e: E, s: 1 | -1): T {
  const p = toPoly(e);
  if (p.length > 1 && e.k === '^') throw err('（式）の2乗は、中3で習う「展開」の計算です。ここでは、数×（式）の形にしてください');
  if (p.length > 1) throw err('この形のかっこは、まだあつかえません。かっこの前の数を1つにまとめて、数×（式）の形で入れてください');
  const over = e.k === '/' && monoDeg(p[0]?.m ?? {}) > 0,
    t: T = { ...term1(p.length ? (s < 0 ? qneg(p[0].c) : p[0].c) : 0, p[0]?.m ?? {}, hasDec(e)), ...(over ? { over } : {}) };
  const typed = eMx(e),
    norm = termMx({ ...t, c: qabs(t.c) });
  if (plain(typed) !== plain(norm)) t.raw = typed;
  return t;
}

/* ---- 書く ---- */

type Look = (m: Mono) => TermKind;
function ndMx(n: Nd, i: number, look: Look | null): string {
  if (n.k === 't') {
    if (n.raw !== undefined) {
      const s = n.c.n < 0 && !n.raw.includes('(-') && !n.raw.startsWith('-') ? '-' : i ? '+' : '';
      return look ? `&${look(n.m)}@${n.id}{${s}${n.raw}}` : s + n.raw;
    }
    return look ? `&${look(n.m)}@${n.id}{${termMx(n)}}` : termMx(n, i === 0);
  }
  const neg = n.c.n < 0,
    a = qabs(n.c),
    s = neg ? '-' : i ? '+' : '';
  if (n.show !== undefined) return (i && !n.show.startsWith('-') ? '+' : '') + n.show;
  if (n.raw !== undefined) return s + n.raw;
  const inner = ndsMx(n.in, look),
    id = (x: string): string => (look ? `@${n.id}{${x}}` : x);
  /* かっこの中が1つの項や 0 になったら、もうかっこはいらない。8(0) ではなく 8×0 と書く */
  const lone = n.in.length === 1 && n.in[0].k === 't' && n.how !== 'over' ? n.in[0] : null;
  if (lone && !(n.how === 'plain' && lone.c.n < 0)) {
    const body = lone.c.n < 0 ? `(${inner})` : inner;
    if (n.how === 'plain' || (n.how === 'head' && qeq(a, Q1))) return s + body;
    if (n.how === 'head') return `${s}${id(nMx(a, !!n.dec))}×${body}`;
    return `${i ? '+' : ''}${body}${n.how === 'tail' ? `×${id(pMx(n.c, !!n.dec))}` : `÷${id(pMx(qdiv(Q1, n.c), !!n.dec))}`}`;
  }
  switch (n.how) {
    case 'plain':
      return `${s}(${inner})`;
    case 'head':
      return `${s}${qeq(a, Q1) ? '' : id(nMx(a, !!n.dec))}(${inner})`;
    case 'tail':
      return `${neg && !i ? '' : i ? '+' : ''}(${inner})×${id(pMx(n.c, !!n.dec))}`;
    case 'div':
      return `${i ? '+' : ''}(${inner})÷${id(pMx(qdiv(Q1, n.c), !!n.dec))}`;
    case 'over':
      return `${s}[${a.n === 1 ? inner : `${a.n}(${inner})`}/${id(String(a.d))}]`;
  }
}
export const ndsMx = (a: readonly Nd[], look: Look | null): string => (a.length ? a.map((n, i) => ndMx(n, i, look)).join('') : look ? '&c{0}' : '0');
export const varsNd = (a: readonly Nd[]): string[] => [...new Set(a.flatMap((n) => (n.k === 't' ? Object.keys(n.m) : varsNd(n.in))))].sort();
/** 札の色：1つめの文字は青、2つめは緑、x² は赤、数は黄、ほかはわくだけ */
const lookFor = (vars: readonly string[]): Look => lookOf(vars);

const groupOf = (g: G): Group => ({ k: 'g', id: g.id, c: g.c, m: {}, ts: g.in as Term[], ...(g.dec ? { dec: true } : {}), ...(g.how === 'over' ? { over: true } : {}) });
const flat = (g: G): boolean => g.in.every((n) => n.k === 't');
const whole = (g: G): boolean => flat(g) && (g.in as T[]).every((t) => qmul(t.c, g.c).d === 1);
const likeIn = (a: readonly Nd[]): boolean => {
  const ks = a.filter((n): n is T => n.k === 't').map((t) => monoKey(t.m));
  return new Set(ks).size < ks.length;
};

/* ---- 計算 ---- */

export interface CalcOpt {
  stage?: Stage | null;
  vars: readonly string[];
  /** 分数の式の帯の図・係数の図を使うか */
  bars?: boolean;
  quiz?: boolean;
  /** はじめの行（番号など）を変えるとき */
  first?: (mx: string) => Line;
}
export interface Result {
  mx: string;
  /** 別の書き方（分数を、項ごとに分けた形） */
  split: string;
  ts: Term[];
}

export class Calc {
  root: Nd[];
  private readonly b: Builder;
  private readonly look: Look;
  private readonly st: Stage | null;
  private readonly quiz: boolean;
  private bars: FracPic | null = null;
  private grid: CoefPic | null = null;
  moves = 0;

  constructor(b: Builder, root: Nd[], o: CalcOpt) {
    this.b = b;
    this.root = root;
    this.look = lookFor(o.vars);
    this.st = o.stage ?? null;
    this.quiz = o.quiz !== false;
    if (!this.st && o.bars) {
      if (this.sumFrac() && this.clean()) this.bars = fracPic(this.items(), this.look);
      else if (root.every((n) => n.k === 't') && root.some((n) => n.c.d !== 1) && likeIn(root)) this.grid = coefPic(root as Term[], this.look);
    }
  }
  /** はじめから分数の式の和・差になっているか（前にすることが無いか） */
  private clean(): boolean {
    return this.root.every((n) => n.raw === undefined && (n.k === 't' || (flat(n) && !likeIn(n.in) && n.how !== 'div' && n.how !== 'tail')));
  }
  private items(): Item[] {
    return this.root.map((n) => (n.k === 't' ? n : groupOf(n)));
  }
  /** 通分のいる形か */
  private sumFrac(): boolean {
    return this.root.length > 1 && this.root.some((n) => n.k === 'g' && !n.dec && n.c.d !== 1 && !(flat(n) && (whole(n) || n.how === 'div')));
  }

  /* ---- 行と図 ---- */

  mx(): string {
    return ndsMx(this.root, this.look);
  }
  plain(): string {
    return ndsMx(this.root, null);
  }
  startFig(): Pick<StepOpt, 'fig'> {
    if (this.st) return this.draw();
    const p = this.bars ?? this.grid;
    return p ? { fig: p.first } : {};
  }
  private line(): Line {
    const l = calc(this.mx());
    if (lineMinWidth(l) > MAX_EM) throw err('とちゅうの式が長くなりすぎて、画面に入りません。式を2つに分けて入れてください');
    return l;
  }
  private step(o: StepOpt, f: Pick<StepOpt, 'fig' | 'tween' | 'ms'> = this.st ? this.draw() : {}): void {
    this.b.step(this.line(), { ...f, ...o });
  }
  private group(label: string, goal: string, desc: string, q: Quiz[] = []): void {
    this.moves++;
    this.b.group({ label, goal, desc });
    if (this.quiz) this.b.ask(q);
  }
  /** 式のとおりのタイルの図。blk で、項のタイルを変えられる */
  zones(blk: (t: Term) => Blk = (t) => this.st!.blk(t)): Zone[] {
    const out: Zone[] = [];
    let run: Blk[] = [];
    const flush = (): void => {
      if (run.length) out.push({ id: `z${out.length}`, rows: [run] });
      run = [];
    };
    for (const n of this.root) {
      if (n.k === 't') {
        if (n.c.n) run.push(blk(n));
        continue;
      }
      flush();
      if (flat(n)) out.push(this.zoneOf(n));
      else out.push(...this.nestOf(n, blk));
    }
    flush();
    return out;
  }
  /** かっこの中に、かっこがあるもの。外がわのわくの中に、項と、内がわのわくをならべる（2重まで） */
  private nestOf(g: G, blk: (t: Term) => Blk): Zone[] {
    const k = qabs(g.c),
      s = g.c.n < 0 ? '-' : '';
    if (k.d !== 1 || Math.abs(k.n) > 40 || g.how === 'tail' || g.in.some((n) => n.k === 'g' && !flat(n))) throw new NoFig();
    const wrap = { id: g.id, ...(k.n > 1 ? { head: `${s}${k.n}×` } : s ? { head: '-' } : {}) };
    const out: Zone[] = [];
    let run: Blk[] = [];
    const flush = (): void => {
      if (run.length) out.push({ id: `${g.id}n${out.length}`, rows: [run], wrap });
      run = [];
    };
    for (const n of g.in) {
      if (n.k === 't') run.push(blk(n));
      else {
        flush();
        out.push({ ...this.zoneOf(n), wrap });
      }
    }
    flush();
    return out;
  }
  private zoneOf(g: G): Zone {
    const st = this.st!;
    const done = this.pose.get(g.id);
    if (done) return done;
    const ts = g.in.map((n) => (n.k === 't' ? st.blk(n) : st.blk({ ...term1(Q(1, 2)), id: 'no' }))),
      a = qabs(g.c),
      sg = g.c.n < 0 ? '-' : '';
    if (a.d === 1) {
      const k = a.n;
      if (g.how === 'tail') return { id: g.id, rows: [ts], frame: true, tail: `×${pMx(g.c)}` };
      return { id: g.id, rows: [ts], frame: true, ...(k > 1 ? { head: `${sg}${k}×` } : sg ? { head: '-' } : {}) };
    }
    /* わり算・分数倍は、分母の数だけの行に分けて見せる */
    return { id: g.id, rows: this.cut(g, a.d), frame: true, feet: (g.in as T[]).map((t) => termMx(t)), ...(g.how === 'div' ? { tail: `÷${pMx(qdiv(Q1, g.c))}` } : g.how === 'over' ? { ...(sg ? { head: '-' } : {}), tail: `÷${a.d}` } : g.how === 'tail' ? { tail: `×${pMx(g.c)}` } : { head: `${nMx(g.c)}×` }) };
  }
  private readonly pose = new Map<string, Zone>();
  private cut(g: G, d: number): Blk[][] {
    const st = this.st!;
    return Array.from({ length: d }, (_, r) =>
      (g.in as T[]).map((t) => {
        const a = st.tiles(t),
          q = a.length / d;
        if (!Number.isInteger(q)) st.blk({ ...term1(Q(1, 2)), id: 'no' });
        return { id: r ? `${t.id}r${r}` : t.id, ts: a.slice(r * q, (r + 1) * q), per: Math.max(1, q) };
      }),
    );
  }
  private alt(): string {
    return `${plain(this.plain())} をタイルで表した図。棒や正方形の形が、文字の部分の種類`;
  }
  private draw(via?: Zone[]): Pick<StepOpt, 'fig' | 'tween' | 'ms'> {
    return this.st!.show(this.zones(), this.alt(), via);
  }

  /* ---- はじめから最後まで ---- */

  /** A に入った式が x だけのときなど、はじめから (x) ではなく x と書いているもの。もう項なので、かっこをはずす手は作らない */
  private bare(): void {
    this.root = this.root.map((n) => {
      if (n.k !== 'g' || n.raw !== undefined || n.how !== 'plain' || !qeq(qabs(n.c), Q1) || n.in.length !== 1) return n;
      const t = n.in[0];
      if (t.k !== 't' || t.raw !== undefined || t.c.n < 0) return n;
      if (n.c.n < 0 && this.st) this.st.put(t.id, Stage.turn(this.st.tiles(t)));
      return n.c.n < 0 ? { ...t, c: qneg(t.c) } : t;
    });
  }
  run(): Result {
    this.bare();
    this.tidy();
    this.inner();
    this.division();
    if (this.sumFrac()) {
      const its = this.items();
      this.moves++;
      const r = fracSum(this.b, its, { line: calc, look: this.look, quiz: this.quiz, ...(this.bars ? { pic: this.bars } : { fine: true }) });
      return { mx: r.mx, split: r.d === 1 ? r.mx : r.split, ts: r.ts.map((t) => ({ ...t, c: qmul(t.c, Q(1, r.d)) })) };
    }
    if (this.lone()) return this.end();
    for (;;) {
      const g = this.root.find((n): n is G => n.k === 'g');
      if (!g) break;
      this.open(g, this.root);
    }
    this.collect();
    return this.end();
  }
  private end(): Result {
    const m = this.plain();
    const only = this.root[0];
    const g = this.root.length === 1 && only.k === 'g' ? only : null;
    const ts = g ? expandOne(groupOf(g)) : (this.root as Term[]);
    return { mx: m, split: g ? plainMx(ts) : m, ts };
  }

  /** × ÷ のついた項を、先に計算する。書き方もととのえる */
  private tidy(): void {
    const raws: { from: string; to: string }[] = [];
    let mul = false,
      grp: G | null = null;
    const walk = (a: Nd[]): void => {
      for (const n of a) {
        if (n.k === 'g') {
          if (n.raw !== undefined) {
            const from = n.raw;
            grp ??= n;
            delete n.raw;
            raws.push({ from, to: ndMx({ ...n, c: qabs(n.c) }, 0, null) });
          }
          walk(n.in);
        } else if (n.raw !== undefined) {
          if (/[×÷]/.test(n.raw)) mul = true;
          raws.push({ from: n.raw, to: termMx({ ...n, c: n.raw.includes('(-') ? n.c : qabs(n.c) }) });
          delete n.raw;
        }
      }
    };
    walk(this.root);
    if (!raws.length) return;
    const desc = raws
      .slice(0, 3)
      .map((r) => `$${r.from}=${r.to}$`)
      .join('、');
    const label = grp ? '数を約分する' : mul ? 'かけ算を先にする' : '書き方をととのえる';
    this.group(label, grp ? 'かっこの前の数を、1つにまとめる' : mul ? '× と ÷ を先に計算して、項だけの式にする' : '見やすい書き方になおす', desc);
    this.step({
      label,
      desc,
      why: grp
        ? why('なぜ、先に約分していいの？', 'かけ算とわり算だけなら、**順番を変えても**答えは同じ。だから、数どうしを先に約分できる。', [{ lines: calc0('6×[5/3]=2×5=10') }, { lines: calc0(`${raws[0].from}=${raws[0].to}`) }], '約分しても、かっこは残しておく。分子は、ひとまとまりだから。')
        : mul
          ? whyMulFirst(raws[0].from, raws[0].to)
          : why('どうして、書き方をなおすの？', '係数の 1 は書かない、分数は約分する、などの約束にそろえると、**同類項が見つけやすく**なる。', [{ lines: calc0(`${raws[0].from}=${raws[0].to}`) }]),
    });
  }

  /** かっこの中のかっこ・かっこの中の同類項を、先にかたづける */
  private inner(): void {
    const dig = (g: G, home: Nd[]): void => {
      for (;;) {
        const c = g.in.find((n): n is G => n.k === 'g');
        if (!c) break;
        dig(c, g.in);
        /* 中が1つの項になって、かっこが消えたとき */
        if (!g.in.includes(c)) continue;
        if (c.c.d !== 1 && !whole(c)) throw err('かっこの中に分数の式がある形は、まだあつかえません。式を分けて入れてください');
        this.open(c, g.in, true);
      }
      if (likeIn(g.in)) {
        const a = g.in as T[],
          s = sumLike(gather(a));
        const g2 = gather(a);
        const big = [...new Set(g2.map((t) => monoKey(t.m)))].map((k) => g2.filter((t) => monoKey(t.m) === k)).find((x) => x.length > 1)!;
        this.group('かっこの中をまとめる', '外のかっこをはずす前に、中を簡単にする', `$${plainMx(a)}=${plainMx(s.ts)}$`, quizSum(g2, s.ts));
        if (this.st) for (const t of s.ts) if (s.merge[t.id]) this.mergeTiles(t, s.merge[t.id].map((id) => a.find((x) => x.id === id)!));
        g.in = s.ts;
        /* −(5x−2x) は、中をまとめたら −3x。符号をつければ終わりなので、かっこをはずす手は作らない */
        const lone = s.ts.length === 1 && g.how !== 'over' && qeq(qabs(g.c), Q1) && (g.c.n > 0 || s.ts[0].c.n >= 0);
        if (lone) {
          const t = s.ts[0],
            neg = g.c.n < 0;
          if (neg && this.st) this.st.put(t.id, Stage.turn(this.st.tiles(t)));
          home.splice(home.indexOf(g), 1, ...(t.c.n === 0 && home.length > 1 ? [] : [neg ? { ...t, c: qneg(t.c) } : t]));
        }
        this.step({ label: 'かっこの中をまとめる', desc: `$${plainMx(a)}=${plainMx(s.ts)}$`, merge: s.merge, why: whyCoef(big, a) });
      }
    };
    for (const n of [...this.root]) if (n.k === 'g') dig(n, this.root);
  }

  /** （式）÷数、[式/数] を計算する */
  private division(): void {
    const frac = this.sumFrac();
    for (const g of this.root) {
      if (g.k !== 'g' || !flat(g)) continue;
      if (g.how === 'div') {
        const d = qdiv(Q1, g.c);
        if (d.d !== 1 && !g.dec) {
          g.how = 'tail';
          this.group('逆数をかける', 'わり算を、かけ算になおす', `$÷${pMx(d)}$ を $×${pMx(g.c)}$ に変える`, choose(`$÷${pMx(d)}$ は、どうなおす？`, `$×${pMx(g.c)}$`, [
            [`$×${pMx(d)}$`, 'わる数を、ひっくり返そう'],
            [`$×${pMx(qneg(g.c))}$`, '逆数にしても、符号は変わらないよ'],
            [`$÷${pMx(g.c)}$`, '÷ も × に変えよう'],
          ]));
          this.step({ label: '逆数をかける', desc: `$÷${pMx(d)}$ を $×${pMx(g.c)}$ に変える`, why: whyInvNum(d) });
        } else if (g.dec || d.n < 0) {
          /* ÷(−3) も ÷0.5 も、係数にしてから、ふつうにかっこをはずす */
          if (!g.dec) this.share(g, frac);
          else g.how = 'head';
        } else if (!frac) this.share(g, frac);
        else g.how = 'over';
      } else if (g.how === 'over' && !frac && whole(g)) this.share(g, frac);
    }
  }
  /** どの項も同じ数でわる：(6x−9y)÷3 → [6x/3]−[9y/3] → 2x−3y */
  private share(g: G, _frac: boolean): void {
    const ts = g.in as T[],
      k = g.c.n < 0 ? -1 : 1,
      d = g.c.d,
      n = Math.abs(g.c.n),
      at = this.root.indexOf(g);
    if (n !== 1) return;
    const out = expandOne(groupOf(g)),
      o = plainMx(out);
    const wrong = (f: (t: Term, i: number) => Term): string => `$${plainMx(out.map(f))}$`;
    this.group(`全部の項を ${k * d} でわる`.replace('-', '−'), `わり算を、どの項にも配る`, `$${ts.map((t) => termMx(t)).join('$ も $')}$ も、$${k * d}$ でわる`, choose('計算すると、どれ？', `$${o}$`, [
      [wrong((t, i) => (i ? { ...ts[i], c: k < 0 ? qneg(ts[i].c) : ts[i].c } : t)), `$${k * d}$ は、うしろの項もわるよ`],
      [wrong((t, i) => (i ? { ...t, c: qneg(t.c) } : t)), 'うしろの項の符号を、たしかめよう'],
      [wrong((t, i) => (i ? t : { ...ts[0] })), 'はじめの項も、わすれずにわろう'],
      k < 0 && [wrong((t) => ({ ...t, c: qneg(t.c) })), '負の数でわるから、符号が変わるよ'],
    ], undefined, sameExpr));
    g.show = ts
      .map((t, i) => {
        const neg = t.c.n * k < 0;
        return `${neg ? '-' : i ? '+' : ''}[&${this.look(t.m)}@${t.id}{${termMx({ ...t, c: qabs(t.c) })}}/${d}]`;
      })
      .join('');
    if (this.st) {
      const rows = this.cut(g, d);
      this.pose.set(g.id, { id: g.id, rows, frame: true, ...(k < 0 ? { head: '-' } : {}), dim: Array.from({ length: d - 1 }, (_, i) => i + 1), feet: ts.map((t) => termMx(t)) });
    }
    this.step({ label: 'どの項もわる', desc: `分数の形にすると、$${ts.map((t) => termMx(t)).join('$ にも $')}$ にも、分母の $${d}$ がつく${k < 0 ? '。負の数でわるので、符号も変わる' : ''}`, why: whyShare(ts, d) });
    if (this.st) {
      const rows = this.cut(g, d);
      out.forEach((t, i) => this.st!.put(t.id, k < 0 ? Stage.turn(rows[0][i].ts) : [...rows[0][i].ts]));
    }
    this.pose.delete(g.id);
    this.root.splice(at, 1, ...out.map((t) => ({ ...t, over: undefined })));
    this.step({ label: '約分する', desc: ts.map((t, i) => `$${termMx({ ...t, c: qabs(t.c) })}÷${d}=${termMx({ ...out[i], c: qabs(out[i].c) })}$`).join('、') });
  }
  /** 分数が1つだけで、わりきれないとき（[6x+4y/8] → [3x+2y/4]） */
  private lone(): boolean {
    const g = this.root[0];
    if (this.root.length !== 1 || g.k !== 'g' || g.how !== 'over' || !flat(g) || g.dec) return false;
    const n = Math.abs(g.c.n),
      ts = g.in as T[],
      f = ts.reduce((a, t) => gcd(a, Math.abs(t.c.n)), 0) || 1,
      k = gcd(f, g.c.d);
    if (ts.some((t) => t.c.d !== 1)) return false;
    if (n > 1) {
      /* [2(3x−y)/3] は、分子のかっこをはずす */
      const out = ts.map((t) => ({ ...t, c: qmul(t.c, Q(n)) }));
      this.group('分子のかっこをはずす', '分子を、項だけの式にする', `$${n}(${plainMx(ts)})=${plainMx(out)}$`, quizOpen({ ...g, c: Q(n), how: 'head' }));
      g.in = out;
      g.c = Q(Math.sign(g.c.n), g.c.d);
      this.step({ label: '分子のかっこをはずす', desc: `$${n}(${plainMx(ts)})=${plainMx(out)}$`, why: whyDist({ k: 'g', id: 'w', c: Q(n), m: {}, ts }) });
      return true;
    }
    /* 数の約分だけで終わる形（[3(2x−y)/6] → [2x−y/2]） */
    if (k === 1 && this.moves) return true;
    if (k === 1) throw err('分子と分母に、いっしょにわれる数がありません。もう、これ以上計算できない形です');
    const out = ts.map((t) => ({ ...t, c: Q(t.c.n / k) }));
    const D = g.c.d / k;
    const ans = { ...g, in: out, c: Q(Math.sign(g.c.n), D) };
    this.group('約分する', '分子の全部の項と、分母を、同じ数でわる', `分子の全部の項と分母を、$${k}$ でわる`, choose('約分すると、どれ？', `$${ndsMx([ans], null)}$`, [
      [`$${ndsMx([{ ...ans, in: [out[0], ...ts.slice(1)] }], null)}$`, '分子は、全部の項をわるよ'],
      [`$${ndsMx([{ ...ans, in: ts }], null)}$`, '分母だけをわると、大きさが変わってしまうよ'],
      [`$${ndsMx([{ ...ans, c: g.c }], null)}$`, '分母も、同じ数でわろう'],
    ], undefined, sameExpr));
    this.root = [ans];
    this.step({ label: '約分する', desc: `分子の全部の項と分母を、$${k}$ でわる`, why: whyCut(ts, g.c.d, k) });
    return true;
  }

  /** かっこを1つはずす。home は、そのかっこが入っているならび */
  private open(g: G, home: Nd[], deep: boolean = false): void {
    if (!flat(g)) throw err('かっこが重なりすぎています。式を分けて入れてください');
    const ts = g.in as T[],
      gr = groupOf(g),
      out = expandOne(gr),
      a = qabs(g.c),
      neg = g.c.n < 0,
      unit = qeq(a, Q1),
      at = home.indexOf(g),
      /* 式のいちばん前のかっこ。前に ＋ は書いていない */
      lead0 = at === 0 && !neg,
      o = plainMx(out),
      st = this.st;
    if (ts.length === 1 && (!deep || ts[0].c.n === 0)) return this.single(g, ts[0], out[0], home);
    const src = ndsMx([g], null);
    const goal = deep ? '内側のかっこから、順にはずす' : unit ? (neg ? 'かっこの前の − を、中の全部の項にきかせる' : lead0 ? 'はじめのかっこを、そのままはずす' : '前が ＋ のかっこを、そのままはずす') : 'かっこの前の数を、中の全部の項にかける';
    const w: Why = deep ? whyInner() : unit ? (neg ? whyMinus(gr) : whyPlus(gr, lead0)) : whyDist({ ...gr, over: false });
    this.group(deep ? '内側のかっこをはずす' : 'かっこをはずす', goal, unit && !neg ? (lead0 ? '前に何も無いかっこは、$+$ と同じ。そのままはずせる' : '前が $+$ のかっこは、そのままはずせる') : `$${src}=${o}$`, quizOpen(g, lead0));
    if (!unit) {
      const h = g.how === 'tail' ? '' : `#e{${neg || g.c.d !== 1 ? `(${nMx(g.c, !!g.dec)})` : nMx(g.c, !!g.dec)}}×`,
        tail = g.how === 'tail' ? `×#e{${pMx(g.c, !!g.dec)}}` : '';
      const lead = neg || g.how === 'tail';
      g.show = ts.map((t, i) => `${i ? '+' : ''}${h}&${this.look(t.m)}@${t.id}{${t.c.n < 0 ? `(${termMx(t)})` : termMx(t)}}${tail}`).join('');
      if (st) {
        const k = a.n,
          d = a.d,
          rows = this.cut(g, d);
        /* 40倍より大きいときは、タイルが多すぎる（100万倍では、作るだけで止まる） */
        if (k > 40) throw new NoFig();
        for (let r = d; r < k; r++) rows.push(rows[0].map((b, i) => ({ ...b, id: `${ts[i].id}r${r}`, ts: st.copy(b.ts) })));
        this.pose.set(g.id, { id: g.id, rows, frame: true, ...(neg ? { head: '-' } : {}), feet: ts.map((t) => termMx({ ...t, c: qmul(t.c, a) })), dim: Array.from({ length: Math.max(0, d - k) }, (_, i) => k + i) });
        const used = rows.slice(0, k);
        out.forEach((t, i) => {
          const all = used.flatMap((r) => r[i].ts);
          st.put(t.id, neg ? Stage.turn(all) : all, Math.max(1, used[0][i].ts.length));
        });
      }
      if (lineMinWidth(calc(this.mx())) <= MAX_EM) {
        const fig = st ? this.draw() : {};
        this.step({ label: 'どの項にもかける', desc: `$${ts.map((t) => termMx(t)).join('$ にも $')}$ にも、$${nMx(g.c, !!g.dec)}$ をかける${lead && neg ? '。負の数だから、符号も変わる' : ''}`, why: w }, fig);
      } else if (st) this.draw();
      this.pose.delete(g.id);
    } else if (st) out.forEach((t, i) => st.put(t.id, neg ? Stage.turn(st.tiles(ts[i])) : st.tiles(ts[i])));
    delete g.show;
    home.splice(at, 1, ...out);
    this.step({
      label: unit ? (neg ? '− のかっこをはずす' : lead0 ? 'はじめのかっこをはずす' : '＋ のかっこをはずす') : 'かけ算をする',
      desc: unit ? (neg ? `中の符号が全部変わって、$${o}$ になる` : lead0 ? '前に $-$ も数も無いので、中の符号は変わらない' : '前が $+$ なので、中の符号は変わらない') : ts.map((t, i) => `$${g.how === 'tail' ? `${pMxT(t)}×${pMx(g.c, !!g.dec)}` : `${neg ? `(${nMx(g.c, !!g.dec)})` : nMx(g.c, !!g.dec)}×${pMxT(t)}`}=${termMx(out[i])}$`).join('、'),
      ...(neg && unit ? { flip: out.map((t) => t.id) } : {}),
      merge: {},
      ...(unit || deep ? { why: w } : {}),
    });
  }

  /** かっこの中が、まとめたら1つの項（または 0）になったとき。「どの項にもかける」とは言わずに、ただのかけ算にする */
  private single(g: G, t: Term, out: Term, home: Nd[]): void {
    const src = ndsMx([g], null),
      zero = t.c.n === 0,
      o = zero ? '0' : termMx(out),
      unit = qeq(qabs(g.c), Q1),
      c = (m: string): string => `$${m}$`;
    if (this.st) {
      const k = qabs(g.c),
        now = zero ? [] : this.st.tiles(t),
        n = (now.length * k.n) / k.d;
      /* 分数倍で分けられないとき・タイルが多すぎるときは、図をやめる */
      if (!Number.isInteger(n) || n > 60) throw new NoFig();
      const all = now.length ? Array.from({ length: Math.ceil(n / now.length) }, (_, i) => (i ? this.st!.copy(now) : now)).flat().slice(0, n) : [];
      this.st.put(out.id, g.c.n < 0 ? Stage.turn(all) : all);
    }
    const label = unit ? 'かっこをはずす' : 'かけ算をする',
      desc = zero ? `$0$ は、何倍しても $0$ のまま。だから、ここは $0$ になる` : `${c(`${src}=${o}`)}。計算するのは係数だけ`;
    this.group(
      label,
      zero ? '0 になる部分を、かたづける' : unit ? 'かっこの前の − を、中の項にきかせる' : '係数どうしをかけて、1つの項にする',
      desc,
      choose(`${c(src)} を計算すると、どれ？`, c(o), [
        zero && !unit && [c(nMx(g.c, !!g.dec)), '$0$ が何こあっても、$0$ のままだよ'],
        zero && unit && [c('1'), 'かっこの中は、うち消し合って $0$ になったよ'],
        !zero && [c(termMx({ ...out, c: qneg(out.c) })), '符号を、たしかめよう'],
        !zero && !unit && [c(termMx(t)), 'かっこの前の数を、わすれずにかけよう'],
      ], undefined, sameExpr),
    );
    /* 0 は、ほかの項があれば書かない */
    if (zero && home.length > 1) home.splice(home.indexOf(g), 1);
    else home.splice(home.indexOf(g), 1, out);
    const whyZero = why('なぜ、$0$ になるの？', '$0$ は「1つも無い」こと。**何倍しても、何でわっても**、1つも無いまま。', [{ lines: ctr('3×0=0+0+0=0') }, { text: 'かっこの中が $0$ になったら、かっこの前の数が何でも、その部分は $0$ だよ。' }]);
    this.step({ label, desc, merge: {}, ...(zero ? { why: whyZero } : {}) });
  }

  /** まとめたあとのタイル：うち消し合った残り */
  private mergeTiles(t: Term, from: readonly Term[]): { t: Term; onto: (readonly [Tile, string])[]; rest: Tile[] } {
    const st = this.st!,
      all = from.flatMap((x) => st.tiles(x)),
      plus = all.filter((x) => !x.neg),
      minus = all.filter((x) => x.neg);
    const n = Math.min(plus.length, minus.length),
      base = plus.length >= minus.length ? plus : minus,
      other = base === plus ? minus : plus;
    const rest = base.slice(0, base.length - n),
      onto = other.map((x, i) => [x, base[base.length - n + i].id] as const);
    st.put(t.id, rest);
    return { t, onto, rest };
  }
  /** 同類項を集めて、まとめる */
  private collect(): void {
    const ts = this.root as T[];
    if (ts.length > 1 && ts.some((t) => t.c.n === 0)) this.root = ts.filter((t) => t.c.n !== 0);
    const cur = this.root as T[];
    if (!cur.length) this.root = [term1(0)];
    if (!likeIn(cur)) {
      if (!this.moves) this.lesson(cur);
      return;
    }
    if (cur.some((t) => t.c.d !== 1 && !t.dec)) {
      this.moves++;
      this.root = collectFrac(this.b, cur, { line: calc, look: this.look, quiz: this.quiz, ...(this.grid ? { pic: this.grid } : {}) });
      return;
    }
    const g = gather(cur);
    const sq = cur.map((t) => Object.keys(t.m).find((v) => t.m[v] === 2 && monoDeg(t.m) === 2 && cur.some((u) => monoKey(u.m) === v + '1'))).find((v) => v);
    const kinds = [...new Set(g.map((t) => monoKey(t.m)))].map((k) => g.filter((t) => monoKey(t.m) === k));
    const big = kinds.filter((x) => x.length > 1);
    if (!g.every((t, i) => t.id === cur[i].id)) {
      this.group('同類項を集める', '文字の部分が同じ項どうしを、集める', big.map((x) => `$${x.map((t) => termMx(t)).join('$ と $')}$`).join('、') + ' が同類項', quizLike(cur));
      this.root = g;
      this.step({ label: '同類項を集める', desc: `${big.map((x) => `$${x.map((t) => termMx(t)).join('$ と $')}$`).join('、')} が同類項。符号といっしょに動かす`, why: sq ? whySquare(sq) : whyGather(cur, g) });
    }
    const s = sumLike(g);
    this.group('同類項をまとめる', '同類項の係数を計算して、1つの項にする', big.map((x) => `$${plainMx(x)}=${plainMx(sumLike(x).ts)}$`).join('、'), quizSum(g, s.ts));
    big.forEach((x, i) => {
      const r = sumLike(x),
        t = r.ts[0],
        now = this.root as T[],
        at = now.indexOf(x[0]);
      let f: Pick<StepOpt, 'fig' | 'tween' | 'ms'> = {};
      const last = i === big.length - 1;
      const next = now.flatMap((q) => (q === x[0] ? (t.c.n === 0 && !(last && now.length === x.length) ? [] : [t]) : x.includes(q) ? [] : [q]));
      void at;
      if (this.st) {
        const st = this.st,
          before = x.map((q) => st.tiles(q));
        const m = this.mergeTiles(t, x);
        const over: Blk = { id: t.id, label: plainMx(x), ts: before.flat().filter((q) => !m.onto.some(([o]) => o.id === q.id)), onto: m.onto };
        const via = m.onto.length ? this.zones((q) => (q === x[0] ? over : x.includes(q as T) ? { id: `${q.id}e`, ts: [] } : st.blk(q))).map((z) => ({ ...z, rows: z.rows.map((r2) => r2.filter((b) => b && b.ts.length)) })) : undefined;
        this.root = next.length ? next : [t];
        f = this.draw(via);
      } else this.root = next.length ? next : [t];
      const l = monoMx(x[0].m);
      this.step({ label: l ? `${plain(l)} の項をまとめる` : '数の項をまとめる', desc: `$${plainMx(x)}=${t.c.n ? termMx(t) : '0'}$${t.c.n ? '' : '。ちょうど 0 になって消える'}`, ...(this.root.includes(t) ? { merge: { [t.id]: x.map((q) => q.id) } } : { merge: {} }), why: whyCoef(x, g) }, f);
    });
  }
  /** 同類項が無い式：これ以上まとめられないことを見せる */
  private lesson(ts: readonly T[]): void {
    if (ts.length < 2) throw err('項が1つだけで、計算する所がありません。3x＋2y−x のように、いくつかの項を入れてください');
    this.group('同類項があるか調べる', 'まとめられる項があるか、文字の部分をくらべる', '文字の部分が同じ項は、1組も無い', choose('この式は、もっと簡単になる？', 'これ以上まとめられない', [
      ts.length === 2 && [`$${termMx({ ...ts[0], c: Q(ts[0].c.n * ts[1].c.d + ts[1].c.n * ts[0].c.d, ts[0].c.d * ts[1].c.d) })}$ になる`, '文字の部分がちがう項は、まとめられないよ'],
      ['1つの項になる', '文字の部分をくらべてみよう。同じものはあるかな'],
    ]));
    this.step({ label: '同類項は無い', desc: '文字の部分が、どれもちがう。だから、この形が答え', why: whyStop(ts) });
  }
}
type Tile = ReturnType<Stage['tiles']>[number];
const pMxT = (t: Term): string => (t.c.n < 0 ? `(${termMx(t)})` : termMx(t));

/* ---- 問い ---- */

function quizOpen(g: G, lead: boolean = false): Quiz[] {
  if (!flat(g)) return [];
  const gr = groupOf(g),
    ts = gr.ts,
    out = expandOne(gr),
    neg = g.c.n < 0,
    unit = qeq(qabs(g.c), Q1),
    src = ndsMx([{ ...g, show: undefined }], null),
    f = (h: (t: Term, i: number) => Term): string => `$${plainMx(out.map(h))}$`;
  const h = nMx(g.c, !!g.dec);
  return choose(`$${src}$ のかっこをはずすと、どれ？`, `$${plainMx(out)}$`, [
    neg && [f((t, i) => (i ? { ...t, c: qneg(t.c) } : t)), 'うしろの項の符号は、どうなる？ 前の $-$ は、全部の項にきくよ'],
    !unit && [f((t, i) => (i ? { ...t, c: neg ? qneg(ts[i].c) : ts[i].c } : t)), `$${h}$ は、うしろの項にもかけるよ`],
    neg && [f((t) => ({ ...t, c: qneg(t.c) })), 'かっこの前は $-$。符号をたしかめよう'],
    !neg && [f((t, i) => (i ? { ...t, c: qneg(t.c) } : t)), unit ? (lead ? 'かっこの前に、$-$ はあるかな' : 'かっこの前は $+$ だよ。中の符号はどうなる？') : '前が正の数のとき、中の符号はどうなる？'],
    !unit && [f((t, i) => (i ? t : { ...ts[0], c: neg ? qneg(ts[0].c) : ts[0].c })), `$${h}$ は、はじめの項にもかけるよ`],
    !neg && [f((t) => ({ ...t, c: qneg(t.c) })), '符号を、もう一度見くらべよう'],
  ], undefined, sameExpr);
}
/** 「−3x の同類項は、どれ？」 */
export function quizLike(ts: readonly Term[]): Quiz[] {
  const has = ts.find((t) => ts.some((u) => u.id !== t.id && monoKey(u.m) === monoKey(t.m)) && monoDeg(t.m)) ?? ts.find((t) => ts.some((u) => u.id !== t.id && monoKey(u.m) === monoKey(t.m)));
  if (!has) return [];
  const mate = ts.find((u) => u.id !== has.id && monoKey(u.m) === monoKey(has.m))!,
    ng = ts.filter((u) => monoKey(u.m) !== monoKey(has.m));
  const say = (u: Term): string => {
    const a = Object.keys(has.m),
      b = Object.keys(u.m);
    if (!b.length) return '文字の無い項だね。文字の部分をくらべよう';
    if (a.join() === b.join()) return '文字は同じでも、指数がちがうよ';
    return '文字がちがうよ。文字の部分をくらべよう';
  };
  return choose(`$${termMx(has)}$ の同類項は、どれ？`, `$${termMx(mate)}$`, ng.map((u) => [`$${termMx(u)}$`, say(u)]));
}
function quizSum(g: readonly Term[], r: readonly Term[]): Quiz[] {
  const ks = [...new Set(g.map((t) => monoKey(t.m)))];
  const swap = (k: string, c: Rat): string => `$${plainMx(r.filter((t) => t.c.n !== 0 || r.length === 1).flatMap((t) => (monoKey(t.m) === k ? (c.n ? [{ ...t, c }] : []) : [t])))}$`;
  const sum = (a: readonly Term[]): Rat => a.reduce((s, t) => Q(s.n * t.c.d + t.c.n * s.d, s.d * t.c.d), Q(0));
  const ng: ([string, string] | null)[] = [];
  /* x² と x、x と y までまとめてしまう */
  if (r.length === 2 && r.every((t) => t.c.n)) {
    const [a, b] = r,
      c = sum(r),
      m = Object.keys(a.m).join() === Object.keys(b.m).join() ? a.m : { ...a.m, ...b.m };
    if (c.n) ng.push([`$${termMx({ ...a, c, m, dec: a.dec || b.dec })}$`, `$${termMx(a)}$ と $${termMx(b)}$ は、文字の部分がちがう。まとめられないよ`]);
  }
  for (const k of ks) {
    const t = g.filter((x) => monoKey(x.m) === k);
    if (t.length < 2 || !r.some((x) => monoKey(x.m) === k)) continue;
    ng.push([swap(k, t.slice(1).reduce((s, x) => Q(s.n * x.c.d - x.c.n * s.d, s.d * x.c.d), t[0].c)), `$${plainMx(t)}$ を、符号もふくめて計算しよう`]);
  }
  for (const k of ks) {
    const t = g.filter((x) => monoKey(x.m) === k);
    if (t.length < 2) continue;
    const one = t.find((x) => qeq(qabs(x.c), Q1) && monoDeg(x.m));
    if (one && r.some((x) => monoKey(x.m) === k)) ng.push([swap(k, sum(t.filter((x) => x !== one))), `$${termMx(one)}$ の係数は $${nMx(one.c)}$。数え落とさないように`]);
    if (r.some((x) => monoKey(x.m) === k)) ng.push([swap(k, qneg(sum(t))), `$${plainMx(t)}$ の答えの符号を、たしかめよう`]);
  }
  if (r.length === 1 && r[0].c.n === 0) ng.push([`$${monoMx(g[0].m) || '1'}$`, '同じ大きさの $+$ と $-$ は、うち消し合うよ']);
  return choose('まとめると、どれ？', `$${plainMx(r.filter((t) => t.c.n !== 0 || r.length === 1))}$`, ng, undefined, sameExpr);
}

/* ---- はじめの説明・たしかめ ---- */

/** はじめの行で、まず何を見るか */
export function firstLook(a: readonly Nd[]): { desc: string; goal: string } {
  const gs = a.filter((n): n is G => n.k === 'g');
  const raw = (x: readonly Nd[]): boolean => x.some((n) => (n.raw !== undefined && /[×÷]/.test(n.raw)) || (n.k === 'g' && raw(n.in)));
  if (gs.some((g) => g.in.some((n) => n.k === 'g'))) return { desc: 'かっこの中に、かっこがある。**内側から**順にはずそう', goal: '内側のかっこから、順にはずす' };
  if (gs.length > 0 && a.length > 1 && gs.some((g) => g.c.d !== 1 && !whole(g))) return { desc: '分数の式のたし算・ひき算。分母はなくさずに、**通分**する', goal: '分母をそろえて、1つの分数にする' };
  if (raw(a)) return { desc: '× や ÷ でつながった部分を、先に計算しよう', goal: '× と ÷ を先に計算する' };
  if (gs.length === 1 && a.length === 1 && (gs[0].how === 'div' || gs[0].how === 'over')) return { desc: 'かっこ（分子）は、ひとまとまり。**全部の項**をわるよ', goal: 'どの項も、同じ数でわる' };
  if (gs.length) {
    const all = a.flatMap((n) => (n.k === 't' ? [n] : (n.in as T[])));
    return { desc: 'まず、**かっこの前**を見よう。$+$ か、$-$ か、数か', goal: likeIn(all) ? 'かっこをはずして、同類項をまとめる' : 'かっこをはずして、項だけの式にする' };
  }
  if (likeIn(a)) return { desc: '色が同じ項は、**同類項**。文字の部分（文字と指数）が同じ項のこと', goal: '同類項を見つけて、1つにまとめる' };
  return { desc: '文字の部分が同じ項があるか、くらべてみよう', goal: 'まとめられる項があるか調べる' };
}
/** 文字に数を入れて、もとの式と答えをくらべる文 */
export function polyCheck(e: E, vars: readonly string[], ans: string): string {
  if (!vars.length) return `順に計算して、もう一度 $${ans}$ になるか見てみよう`;
  const f = (env: Record<string, Rat>): Rat => evalQ(e, env);
  const hit = pickEnv(vars, f, (v) => v.d === 1 && v.n !== 0) ?? pickEnv(vars, f);
  if (!hit) return `答えは $${ans}$。符号を、もう一度見直そう`;
  const v = valOf(ans, hit.env);
  if (!qeq(v, hit.v)) throw new Error(`計算が合わない：${ans}`);
  return `${hit.text} を入れて、くらべよう。\nもとの式は $${nMx(hit.v)}$、答えの $${ans}$ も $${nMx(v)}$ で、同じ！`;
}
/** 「同じ文字の項」を、中2の言葉「同類項」に言いかえる（共通の部品は、中1の言葉で書いてあるので） */
export function chu2(s: KitSolution): KitSolution {
  const f = (x: unknown): unknown => {
    if (typeof x === 'string') return x.replace(/同じ文字の項/g, '同類項').replace(/文字の部分が同じ項/g, '同類項');
    if (Array.isArray(x)) return x.map(f);
    if (x && typeof x === 'object' && !('els' in x) && !('kind' in x)) return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, k === 'fig' || k === 'lines' || k === 'play' || typeof v === 'function' ? v : f(v)]));
    return x;
  };
  return f(s) as KitSolution;
}
export const widthOf = (s: string): number => mWidth(mx(s));
export { calc0 };
