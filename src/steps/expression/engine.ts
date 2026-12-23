/* 文字式の計算。木（tree.ts）を1手ずつ書きかえて、そのたびに、式全部（と、タイルの図）を書き直す。画面には依存しない。
 *
 * 手の順番は、教科書と同じ：
 *   書き方をととのえる（1x → x、[6x/3] → 2x） → 小数と分数がまざっていたら、分数にそろえる
 *   → かっこの内側から順に：項が1つのかっこ → かけ算・わり算 → 数×分数の式 → かっこをはずす（1つずつ）
 *   → 分数の式は通分（fracexp.ts） → 同じ文字の項を集める → 1つにまとめる
 *
 * ＝ でつないだ行は、どれも前の行と値が等しい（テストで、文字に数を入れて確かめている）。 */
import { Q, Q0, Q1, gcd, qabs, qadd, qdecPlaces, qdiv, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import { cancelFrac } from '../../kit/arith.ts';
import { coefSum, gather, isNumT, lookOf, plainMx, sameExpr, termMx, tid, type Group, type Item, type Term } from '../../kit/algebra.ts';
import { choose, why, type Builder, type GroupOpt, type StartOpt, type StepOpt } from '../../kit/build.ts';
import { coefPic, collectFrac, fracPic, fracSum, timesFrac, whyCut, type CoefPic, type FracPic, type Shot } from '../../kit/fracexp.ts';
import { calc, calc0, lineMinWidth, type Line } from '../../kit/line.ts';
import { MAX_EM } from '../../kit/lint.ts';
import type { Quiz } from '../../kit/theme.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { monoDeg, monoKey, monoMx, type Poly } from '../../math/poly.ts';
import { tilePairs } from './figs.ts';
import { askDist, askGather, askInv, askLike, askOne, askShare, askStop, askSum, askTerm, askTidy, askUnits } from './quiz.ts';
import { NoFig, Stage, type ShowOpt } from './stage.ts';
import type { Tl, Zone } from './tiles.ts';
import { divides, each, gfac, hasLike, isNum, itemOf, ndFrom, ndMx, negTm, nfac, prod, single, sumMx, tm, type Fac, type FFac, type GFac, type Look, type NFac, type Nd, type Prod, type Sum, type Tm } from './tree.ts';
import { parT, polyT, scale, whyDec, whyDist, whyDiv, whyDouble, whyFirst, whyGather, whyInv, whyLike, whyMinus, whyMul, whyMulAll, whyPlus, whyShare, whyShort, whyStop, whyTidy } from './whys.ts';

export interface CalcOpt {
  /** 式を行にする（省くと「= …」） */
  line?: (mx: string) => Line;
  look?: Look;
  quiz?: boolean;
  /** タイルの図。無ければ、図なし（前の図のまま） */
  stage?: Stage | null;
  vars?: readonly string[];
  /** タイルにできないときの図。sum は分数の式の帯（fracPic）、coef は係数のマス目（coefPic） */
  pic?: Opening;
}
/** はじめの手の種類。sum は分数の式の和・差、coef は分数・小数の係数の計算 */
export type Opening = 'sum' | 'coef' | null;
export interface Result {
  /** 答えの記法 */
  mx: string;
  /** 項ごとに分けた書き方（分数の式のとき、[2x−1/3] → [2/3]x−[1/3]） */
  split: string;
  /** 答えの項（1つの分数のままなら、分けた形） */
  ts: Term[];
}
const err = (m: string): UserError => new UserError(m);
const M = (s: string): string => `$${s}$`;
/** 選択肢に式全部を書いてもよい長さ（em） */
const SHORT = 15;

export class Calc {
  readonly root: Sum;
  readonly look: Look;
  /** 手のまとまりの数 */
  moves = 0;
  /** はじめの手が何だったか。1回解いてみて、どの図を使うかを決めるのに使う */
  opening: Opening = null;
  private readonly want: Opening;
  private bars: FracPic | null = null;
  private grid: CoefPic | null = null;
  private readonly b: Builder;
  private readonly line: (mx: string) => Line;
  private readonly quiz: boolean;
  private readonly st: Stage | null;
  private res: Result | null = null;

  constructor(b: Builder, root: Sum, o: CalcOpt = {}) {
    this.b = b;
    this.root = root;
    this.line = o.line ?? calc;
    this.quiz = o.quiz !== false;
    this.st = o.stage ?? null;
    this.want = o.pic ?? null;
    this.look = o.look ?? lookOf(o.vars ?? varsIn(root));
  }

  /* ---- 行と図 ---- */

  mx(): string {
    return sumMx(this.root, this.look);
  }
  plain(): string {
    return sumMx(this.root, null);
  }
  private alt(): string {
    return `${plain(this.plain())} をタイルで表した図。長いタイルが文字、小さいタイルが 1`;
  }
  /** はじめの行（問題の式） */
  start(o: StartOpt = {}): void {
    if (this.want === 'sum') this.bars = fracPic(this.root.a.map(itemOf).filter((t): t is Item => !!t), this.look);
    if (this.want === 'coef') this.grid = this.root.a.every(single) ? coefPic(this.root.a as Tm[], this.look) : null;
    const p = this.bars ?? this.grid;
    this.b.start(calc0(this.mx()), { ...(this.st ? this.st.show(this.root, this.alt()) : p ? { fig: p.first } : {}), ...o });
  }
  /** 前の行とつなげて、いまの式の行を出す（代入したあとなど） */
  put(o: StepOpt, line: (mx: string) => Line = calc0): void {
    this.b.step(line(this.mx()), { ...(this.st ? this.st.show(this.root, this.alt()) : {}), ...o });
  }
  private step(o: StepOpt, f?: ShowOpt): void {
    this.need();
    this.b.step(this.line(this.mx()), { ...(this.st ? this.st.show(this.root, this.alt(), f) : {}), ...o });
  }
  private group(o: GroupOpt): void {
    this.moves++;
    this.b.group(o);
  }
  private ask(q: Quiz[]): void {
    if (this.quiz && q.length) this.b.ask(q);
  }
  /** 省いてもよい行が、画面の幅に入るか */
  private fits(): boolean {
    return lineMinWidth(this.line(this.mx())) <= MAX_EM;
  }
  private need(): void {
    if (!this.fits()) throw err('途中の式が長くなりすぎて、画面に入りません。式を2つに分けて入れてください');
  }
  /** その部分だけを mx に入れかえた行（共通の部品 fracexp・algebra に渡す） */
  private lineOf(s: Sum): (m: string) => Line {
    return (m) => {
      const old = s.raw;
      s.raw = m;
      this.need();
      const l = this.line(this.mx());
      if (old === undefined) delete s.raw;
      else s.raw = old;
      return l;
    };
  }
  private lineOfNd(n: Prod): (m: string) => Line {
    return (m) => {
      const old = n.raw;
      n.raw = m;
      this.need();
      const l = this.line(this.mx());
      if (old === undefined) delete n.raw;
      else n.raw = old;
      return l;
    };
  }

  /* ---- はじめから最後まで ---- */

  run(): Result {
    this.tidy();
    this.decimals();
    this.level(this.root, 0);
    if (!this.moves) this.lesson();
    if (this.res) return this.res;
    /* 最後まで計算できない形（むずかしい入れ子など）は、途中の式を答えにせず、断る */
    if (!this.root.a.every(single)) throw err('この形の式は、まだあつかえません。かっこや分数を、分けて入れてください');
    const ts = this.root.a.filter(single);
    const mxs = this.plain();
    return { mx: mxs, split: mxs, ts };
  }

  private level(s: Sum, depth: number): void {
    for (let guard = 0; guard < 40; guard++) {
      const inner = this.inner(s);
      if (inner) {
        this.level(inner, depth + 1);
        continue;
      }
      if (this.cutFrac(s)) continue;
      if (this.unwrap(s)) continue;
      if (this.products(s)) continue;
      const many = depth === 0 && this.denCount(s) > 1;
      if (this.fracs(s, many)) continue;
      if (this.parens(s, depth, many)) continue;
      break;
    }
    /* かっこの中に分数の式が残るときは、かっこをはずしてから、まとめて通分する */
    if (!s.a.every(single) && depth) return;
    this.dropZero(s);
    if (!s.a.every(single) || s.a.some((t) => single(t) && t.over && t.c.d !== 1)) {
      if (this.fracSum(s)) return;
    }
    if (s.a.every(single)) this.collect(s, depth);
  }
  /** まだ計算が残っている、内側のかっこ */
  private inner(s: Sum): Sum | null {
    for (const n of s.a) {
      if (n.k === 't') continue;
      for (const f of n.fs) {
        if (f.k === 'n') continue;
        const a = f.a;
        /* 分子の中の同じ文字の項は、係数が分数でも、先にまとめておく（分子は、あとで分けられないから） */
        const busy = a.a.some((x) => x.k === 'p' && !(x.fs.length === 1 && x.fs[0].k === 'f' && !this.inner({ a: [x] }))) || (hasLike(a.a) && a.a.every((x) => single(x) && (f.k === 'f' || x.c.d === 1 || !!x.dec))) || a.a.some((x) => single(x) && x.c.n === 0 && a.a.length > 1);
        /* [2(x−1)/3] は、このままで通分できる形。[2(x+3x)/3] のように同じ文字の項があれば、先にまとめる */
        const it = f.k === 'f' && n.fs.length === 1 ? itemOf(n) : null;
        if (busy && !(it && it.k === 'g' && !hasLike(it.ts))) return a;
      }
    }
    return null;
  }
  /** 分母のある項・かたまりの数（1より多ければ、通分する） */
  private denCount(s: Sum): number {
    return s.a.filter((n) => {
      if (n.k === 't') return !!n.over && n.c.d !== 1;
      const t = itemOf(n);
      if (!t || t.k !== 'g') return false;
      return t.c.d !== 1 && !t.dec && !t.ts.every((u) => qmul(u.c, t.c).d === 1);
    }).length;
  }

  /* ---- 書き方をととのえる ---- */

  private tidy(): void {
    const items: { from: string; to: string; why: string }[] = [];
    let first: { from: string; t: Term } | null = null;
    const note = (from: string, t: Term): void => {
      const to = termMx(t);
      const l = monoMx(t.m);
      const w = t.c.n === 0 ? '$0$ に何をかけても $0$' : /(^|[^0-9.])1[a-zπ]/.test(from) ? `$1×${l}$ の $1$ は、はぶいて書く` : from.includes('[') ? '約分して、いちばん簡単な分数にする' : from.startsWith('+') ? 'はじめの $+$ は、はぶいて書く' : '数を前に、文字をうしろに書く';
      items.push({ from, to, why: w });
      first ??= { from, t };
    };
    const signs: Prod[] = [];
    each(this.root, (n) => {
      if (n.k === 't') {
        if (n.raw !== undefined) note(n.raw, n);
        delete n.raw;
        return;
      }
      for (const f of n.fs)
        if (f.k === 'n' && f.raw !== undefined) {
          note(f.raw, { k: 't', id: '', c: f.c, m: f.m, ...(f.dec ? { dec: true } : {}), ...(f.over ? { over: true } : {}) });
          delete f.raw;
        }
      /* 1(x+2)、(−1)×(x−2) */
      if (n.fs.length > 1 && n.fs.some((f) => f.k !== 'n') && n.fs.some((f) => isNum(f) && f.c.d === 1 && Math.abs(f.c.n) === 1)) signs.push(n);
    });
    if (items.length) {
      this.group({ label: '書き方をととのえる', goal: '見やすい書き方に直してから、計算する', desc: items.map((x) => `$${x.from}$ は $${x.to}$`).slice(0, 3).join('、'), ...(this.quiz && first ? { quiz: askTidy((first as { from: string; t: Term }).from, (first as { from: string; t: Term }).t) } : {}) });
      this.step({ label: '書き方をととのえる', desc: items.map((x) => `$${x.from}$ は $${x.to}$`).slice(0, 3).join('、'), why: whyTidy(items) });
    }
    /* [2a+1/1] → (2a+1) */
    const whole: string[] = [];
    each(this.root, (n) => {
      if (n.k === 't') return;
      n.fs.forEach((f, i) => {
        if (f.k !== 'f' || f.d !== 1) return;
        const m = sumMx(f.a, null);
        whole.push(`$[${m}/1]$ は $(${m})$`);
        n.fs[i] = { k: 'g', id: f.id, o: f.o, a: f.a };
      });
    });
    if (whole.length) {
      this.group({ label: '分母の 1 をはぶく', goal: '分母が 1 の分数は、分子と同じ', desc: whole.slice(0, 2).join('、') });
      this.step({ why: why('なぜ、分母の 1 をはぶいていいの？', '$1$ でわっても、**大きさは変わらない**。分子はひとまとまりなので、（ ）は残しておく。', [{ lines: [calc0('[x+2/1]'), calc('(x+2)÷1'), calc('(x+2)')] }]) });
    }
    if (signs.length) {
      const neg = signs.some((n) => n.fs.some((f) => isNum(f) && f.c.d === 1 && f.c.n === -1));
      this.group({ label: '1 をはぶく', goal: 'かけても変わらない 1 を、はぶいて書く', desc: neg ? '$-1$ をかけることは、前に $-$ をつけることと同じ' : '$1$ をかけても、式は変わらない' });
      for (const n of signs) {
        for (const f of [...n.fs])
          if (isNum(f) && f.c.d === 1 && Math.abs(f.c.n) === 1) {
            if (f.c.n < 0) n.s = -n.s as 1 | -1;
            n.fs.splice(n.fs.indexOf(f), 1);
          }
        n.fs[0].o = '';
      }
      this.step({ label: '1 をはぶく', why: why('なぜ、1 をはぶいていいの？', '$1$ をかけても、大きさは変わらない。$-1$ をかけると、符号だけが変わる。', [{ lines: [calc0('1×(x+2)'), calc('x+2')] }, { lines: [calc0('(-1)×(x+2)'), calc('-(x+2)')] }]) });
    }
  }
  /** 小数と分数がまざっているときは、分数にそろえる */
  private decimals(): void {
    let dec = false,
      fr = false,
      bad = false;
    each(this.root, (n) => {
      const see = (x: { c: Rat; dec?: boolean }): void => {
        if (x.dec) dec = true;
        else if (x.c.d !== 1) fr = true;
      };
      if (n.k === 't') see(n);
      else {
        let c = Q1,
          d = false;
        for (const f of n.fs) {
          if (f.k === 'n') {
            see(f);
            if (f.dec) d = true;
            c = f.o === '/' ? (f.c.n ? qdiv(c, f.c) : c) : qmul(c, f.c);
          } else if (f.k === 'f') {
            fr = true;
          } else if (f.a.a.some((t) => single(t) && t.dec)) d = true;
        }
        /* 小数のわり算が、わり切れない */
        if (d && c.d !== 1 && qdecPlaces(c) <= 0) bad = true;
      }
    });
    if (!dec || (!fr && !bad)) return;
    const list: { from: string; to: string }[] = [];
    const fix = (x: { c: Rat; m: Term['m']; dec?: boolean }): void => {
      if (!x.dec) return;
      if (x.c.d !== 1) list.push({ from: nMx(qabs(x.c), true), to: nMx(qabs(x.c)) });
      delete x.dec;
    };
    each(this.root, (n) => {
      if (n.k === 't') fix(n);
      else n.fs.forEach((f) => f.k === 'n' && fix(f));
    });
    if (!list.length) return;
    this.group({ label: '小数を分数に直す', goal: '小数と分数を、分数にそろえて計算する', desc: list.slice(0, 3).map((x) => `$${x.from}=${x.to}$`).join('、') });
    this.step({ why: whyDec(list) });
  }

  /* ---- 項が1つだけのかっこ ---- */

  private unwrap(s: Sum): boolean {
    const hit = (n: Nd): n is Prod => n.k === 'p' && n.fs.length === 1 && ((n.fs[0].k === 'n' && !!n.fs[0].par) || (n.fs[0].k === 'g' && n.fs[0].a.a.length === 1 && single(n.fs[0].a.a[0])));
    /* 2(3x) のように、中が1つの項になったかっこは、かけ算の相手にする */
    for (const n of s.a)
      if (n.k === 'p' && n.fs.length > 1)
        for (let i = 0; i < n.fs.length; i++) {
          const f = n.fs[i];
          if (f.k === 'g' && f.a.a.length === 1 && single(f.a.a[0])) {
            const t = f.a.a[0];
            n.fs[i] = { k: 'n', id: t.id, o: f.o, c: t.c, m: t.m, par: true, ...(t.dec ? { dec: true } : {}), ...(t.over ? { over: true } : {}) };
          }
        }
    const hs = s.a.filter(hit);
    if (!hs.length) return false;
    const before = this.short(s);
    const flip: string[] = [],
      tl = new Set<string>();
    const src = hs.map((n) => n);
    const one = (n: Prod): Term => (n.fs[0].k === 'n' ? { k: 't', id: n.fs[0].id, c: n.fs[0].c, m: n.fs[0].m, ...(n.fs[0].dec ? { dec: true } : {}), ...(n.fs[0].over ? { over: true } : {}) } : ((n.fs[0] as GFac).a.a[0] as Tm));
    const mark = src.find((n) => n.s < 0) ?? src[0];
    const mt = one(mark);
    s.a = s.a.map((n): Nd => {
      if (!hit(n)) return n;
      const t = one(n);
      if (n.s < 0 && t.c.n) {
        flip.push(t.id);
        const x: Tm = { ...t, c: qneg(t.c) };
        if (this.st) {
          const a = Stage.turn(this.st.tiles(t));
          a.forEach((v) => tl.add(v.id));
          this.st.put(t.id, a);
        }
        return x;
      }
      return { ...t };
    });
    const desc = mark.s < 0 ? `$-(${termMx(mt)})$ は、符号を変えて $${termMx({ ...mt, c: qneg(mt.c) }, false)}$` : `$+(${termMx(mt)})$ は、そのまま $${termMx(mt, false)}$`;
    const ts = s.a.filter(single);
    this.group({ label: 'かっこをはずす', goal: '項が1つだけのかっこを、はずして書く', desc, ...(this.quiz && ts.length === s.a.length && before ? { quiz: askOne(before, ts) } : {}) });
    this.step({ why: whyDouble(mt, mark.s < 0), merge: {}, flip: flip.filter((id) => s.a.some((n) => n.id === id)) }, { flip: tl });
    return true;
  }
  /** 短いときだけ、その式を文字で返す（問いの文に使う） */
  private short(s: Sum): string {
    const m = sumMx(s, null);
    return mWidth(mx(m)) <= SHORT ? m : '';
  }

  /* ---- かけ算・わり算だけのかたまり ---- */

  private products(s: Sum): boolean {
    const n = s.a.find((x): x is Prod => x.k === 'p' && x.fs.length > 1 && x.fs.every((f) => f.k === 'n'));
    if (!n) return false;
    this.product(s, n);
    return true;
  }
  private product(s: Sum, n: Prod): void {
    const F = n.fs as NFac[];
    const at = (): number => s.a.indexOf(n);
    const src = sumMx({ a: [{ ...n, s: 1 }] }, null),
      srcAll = `${n.s < 0 ? '-' : ''}${src}`;
    const L = F.find((f) => monoDeg(f.m) > 0),
      m = L?.m ?? {},
      l = monoMx(m);
    const v = F.reduce((a, f) => (f.o === '/' ? qdiv(a, f.c) : qmul(a, f.c)), Q(n.s));
    const dec = F.some((f) => f.dec),
      divs = F.filter((f) => f.o === '/');
    const over = !!l && v.d !== 1 && !dec;
    const r: Tm = tm(v, m, { ...(v.n === 0 && n.s < 0 ? { neg0: true } : {}), ...(dec ? { dec: true } : {}), ...(over && divs.length === 1 && divs[0].c.d === 1 && F.length === 2 && F[0].c.d === 1 ? { over: true } : {}) });
    const label = divs.length ? (divs.length < F.length - 1 ? 'かけ算・わり算をする' : 'わり算をする') : 'かけ算をする';
    const two = F.length === 2,
      base = F.find((f) => !f.hot) ?? F[0],
      k = F.find((f) => f !== base) ?? F[1];
    const bt: Term = { k: 't', id: base.id, c: base.c, m: base.m, ...(base.dec ? { dec: true } : {}) };
    const zero = v.n === 0;
    this.group({ label, goal: l ? '数どうしを計算して、1つの項にする' : 'かけ算・わり算は、先に計算する', desc: `$${srcAll}=${termMx(r)}$` });
    if (two && !zero) this.ask(askTerm(srcAll, r, n.s < 0 ? { ...bt, c: qneg(bt.c) } : bt, k.c, k.o === '/'));
    else this.ask(askTidy(srcAll, r));
    const end = (o: StepOpt, f?: ShowOpt): void => {
      s.a[at()] = r;
      this.step({ ...o, merge: { [r.id]: n.fs.flatMap((x) => (x.k === 'n' ? (x.up && x.dn && !x.raw ? [x.up, x.dn] : [x.id]) : [])) } }, f);
    };
    if (zero) {
      end({ label: '0 になる', desc: '$0$ に何をかけても、$0$ をいくつに分けても $0$', why: why('なぜ、0 になるの？', '$0$ 個分や、$0$ を分けたものは、**何も無い**のと同じ。', [{ lines: [calc0(srcAll), calc('0')] }]) });
      return;
    }
    /* 分数でわるときの図は、逆数に直してから決める */
    let fz = this.st && !(k.o === '/' && k.c.d !== 1) ? this.figProd(n, bt, k, r) : null;
    const hasFrac = F.some((f) => f.c.d !== 1 && !f.dec);

    /* 12x÷(−4)：分数の形にして、約分する */
    if (two && k.o === '/' && k.c.d === 1 && base === F[0] && base.c.d === 1 && !dec) {
      const a = Math.abs(base.c.n),
        d = Math.abs(k.c.n),
        g = gcd(a, d);
      const neg = v.n < 0;
      const w = l || g !== d ? whyDiv(n.s < 0 ? { ...bt, c: qneg(bt.c) } : bt, k.c) : whyFirst(srcAll, r);
      n.s = neg ? -1 : 1;
      const top = (x: string): string => `&${this.look(m)}@${base.id}{${x}${l}}`;
      if (l || g !== d) {
        n.raw = `@${n.id}B{[${top(a === 1 && l ? '' : String(a))}/#e{@${k.id}{${d}}}]}`;
        this.step({ label: '分数の形に書く', desc: neg ? '$÷$ は分数の線と同じ。符号は、分数の前に出す' : '$÷$ は、分数の線と同じ意味', why: w, merge: {} }, fz?.mid);
        if (g > 1) {
          n.raw = `@${n.id}B{[${top(`~{${a}}{${a / g}}`)}/#e{@${k.id}{~{${d}}{${d / g}}}}]}`;
          fz?.cut?.();
          this.step({ label: '約分する', desc: `$${a}$ と $${d}$ を、どちらも $${g}$ でわる`, merge: {} });
          s.a[at()] = r;
          this.step({ label: '1つの項にする', desc: v.d === 1 ? `$${a}÷${d}=${a / d}$${neg ? '。前の $-$ も書く' : ''}` : 'これ以上は、約分できない', merge: { [r.id]: [base.id] } }, fz?.end);
          return;
        }
        s.a[at()] = r;
        this.step({ label: '1つの項にする', desc: `$${termMx(r)}$ は、$${coefTimes(r)}$ のこと`, merge: { [r.id]: [base.id] } }, fz?.end);
        return;
      }
      s.a[at()] = r;
      this.step({ label: 'わり算をする', desc: `$${srcAll}=${termMx(r)}$`, why: w, merge: { [r.id]: [base.id, k.id] } }, fz?.end);
      return;
    }

    /* わる数を逆数にする */
    if (divs.length && (hasFrac || divs.length > 1 || F.length > 2) && !dec) {
      const main = divs.find((f) => f.c.d !== 1) ?? divs[0];
      const before = src,
        was = main.c;
      for (const f of divs) {
        const up = `${f.id}u`,
          dn = `${f.id}d`;
        Object.assign(f, { o: '*', c: qdiv(Q1, f.c), up: dn, dn: up });
      }
      this.step({ label: 'わる数を逆数にする', desc: `$÷${pq(was)}$ は $×${pq(main.c)}$ と同じ`, why: whyInv(was, before, sumMx({ a: [{ ...n, s: 1 }] }, null)), merge: {} });
      if (this.st) fz = this.figProd(n, bt, k, r);
      if (!two) this.ask(askInv(before, was));
    }
    /* 数どうしを集める */
    const L1 = n.fs.find((f): f is NFac => f.k === 'n' && monoDeg(f.m) > 0);
    const plainL = !L1 || (qeq(qabs(L1.c), Q1) && !L1.over);
    if (L1 && !(plainL && n.fs.length === 2)) {
      const nums: NFac[] = [];
      const merge: Record<string, string[]> = {};
      for (const f of n.fs as NFac[]) {
        if (f !== L1) {
          nums.push(f);
          continue;
        }
        if (plainL && L1.c.n > 0) continue;
        const nid = `${L1.id}n`;
        nums.push({ k: 'n', id: nid, o: '*', c: L1.c, m: {}, ...(L1.dec ? { dec: true } : {}), ...(L1.c.n < 0 ? { par: true } : {}) });
        merge[nid] = [L1.id];
      }
      const xid = `${L1.id}x`;
      merge[xid] = [L1.id];
      /* 小数のわり算は、÷ のまま残っている（0.6x÷3 → 0.6÷3×x）。÷ が先頭に来ないように、かける数を先にならべる */
      if (nums[0].o === '/') nums.sort((a, c) => Number(a.o === '/') - Number(c.o === '/'));
      if (nums[0].o === '/') nums.unshift({ k: 'n', id: `${L1.id}n`, o: '', c: Q1, m: {} });
      nums.forEach((f, i) => {
        if (!i || f.o !== '/') f.o = i ? '*' : '';
        f.hot = f.id !== `${L1.id}n`;
        if (!i && f.c.n > 0) delete f.par;
      });
      n.fs = [...nums, { k: 'n', id: xid, o: '*', c: Q1, m }];
      this.step({ label: '数どうしを集める', desc: L1.over || plainL ? 'かけ算は、順番を変えてもよい' : `$${termMx({ ...L1, k: 't', over: false })}$ は $${pq(L1.c, !!L1.dec)}×${l}$ のこと。かけ算は、順番を変えてもよい`, merge, why: divs.length ? (dec && two ? whyDiv(bt, k.c) : undefined) : two ? whyMul(bt, k.c, base === F[0]) : whyMulAll(src, sumMx({ a: [{ ...n, s: 1 }] }, null), sumMx({ a: [{ ...r, c: qmul(r.c, Q(n.s)) }] }, null)) }, fz?.mid);
    }
    /* 約分 */
    const N = (n.fs as NFac[]).filter((f) => !monoDeg(f.m));
    if (N.some((f) => f.c.d !== 1) && !dec) {
      const c = cutMarks(N.map((f) => f.c));
      if (c.any) {
        const tail = (n.fs as NFac[]).some((f) => monoDeg(f.m)) ? `×&${this.look(m)}@${(n.fs as NFac[]).find((f) => monoDeg(f.m))!.id}{${l}}` : '';
        const s0 = n.s;
        n.s = v.n < 0 ? -1 : 1;
        n.raw = c.mx + tail;
        this.step({ label: '約分する', desc: '分子と分母の数を、同じ数でわる' });
        delete n.raw;
        n.s = s0;
      }
    }
    end({ label: l ? '1つの項にする' : '計算する', desc: `$${srcAll}=${termMx(r)}$`, ...(!l ? { why: whyFirst(srcAll, r) } : plainL && two ? { why: k.o === '/' ? whyDiv(bt, k.c) : whyShort(srcAll, r) } : {}) }, fz?.end);
  }
  /** 3x×(−4) を行にふやす・12x÷(−4) を行に分ける・6x×[2/3] を3行に分けて2行とる、の図 */
  private figProd(n: Prod, b: Term, k: NFac, r: Tm): { mid: ShowOpt; end: ShowOpt; cut?: () => void } {
    const st = this.st!;
    const a = Math.abs(k.c.n),
      neg = k.c.n < 0 !== n.s < 0,
      lab = b.id;
    let rows: Tl[][][],
      from: Map<string, string> | undefined;
    if (k.o === '/' && b.c.n % a) {
      /* わり切れない：x を等分した1つ分が、何個あるか */
      const g = gcd(b.c.n, a),
        c = qabs(b.c);
      st.zone(n.id, st.pieces(n.id, b, a, 1, { neg, foot: `[${termMx({ ...b, c })}/${a}]` }));
      const z = st.pieces(n.id, b, a, g, { neg: false, foot: termMx(r) }),
        turned = (z.bars?.rows ?? []).map((x) => (neg ? Stage.turn(x) : x));
      st.zone(r.id, { ...z, bars: { ...z.bars!, rows: turned } });
      return { mid: {}, end: neg ? { flip: new Set(turned.flat().map((t) => t.id)) } : {}, cut: () => st.zone(n.id, st.pieces(n.id, b, a, g, { neg, foot: termMx({ ...r, c: qabs(r.c) }) })) };
    }
    if (k.o === '/') {
      rows = st.cut([b], a);
      st.zone(n.id, { id: n.id, frame: 'each', ...(neg ? { head: '-' } : {}), rows, feet: [st.foot(b.id, `[${termMx({ ...b, c: qabs(b.c) })}/${a}]`, b.m)] });
    } else {
      const c = st.take([b], a, k.c.d),
        kk = nMx(qabs(k.c));
      ({ rows, from } = c);
      st.zone(n.id, { id: n.id, frame: k.c.d === 1 ? 'all' : 'each', ...(neg ? { head: '-' } : {}), rows, ...(c.off ? { off: c.off } : {}), feet: [st.foot(b.id, n.fs[0] === k ? `${kk}×${parT(b)}` : `${termMx(b)}×${kk}`, b.m)] });
    }
    const all = k.o === '/' ? rows[0][0] : rows.slice(0, a).flatMap((x) => x[0]);
    const fin = neg ? Stage.turn(all) : all;
    st.put(r.id, fin, { per: Math.max(1, rows[0][0].length), lab });
    return { mid: from ? { from } : {}, end: neg ? { flip: new Set(fin.map((t) => t.id)) } : {} };
  }

  /* ---- 分子と分母の約分 ---- */

  /** 分子が「1つの項」や「数×（ ）」になった分数を、分母と約分する：[6a/3] → 2a、[4(x+1)/6] → [2(x+1)/3] */
  private cutFrac(s: Sum): boolean {
    for (const n of s.a) {
      if (n.k !== 'p') continue;
      const f = n.fs.find((x): x is FFac => x.k === 'f' && x.a.a.length === 1);
      if (!f) continue;
      const h = f.a.a[0];
      if (single(h)) {
        this.cutTerm(s, n, f, h);
        return true;
      }
      const [q, g] = h.fs;
      if (h.fs.length !== 2 || !isNum(q) || q.dec || q.c.d !== 1 || g.k !== 'g' || g.o === '/') continue;
      const c = gcd(Math.abs(q.c.n), f.d);
      if (c < 2) continue;
      this.cutTimes(n, f, h, q, g, c);
      return true;
    }
    return false;
  }
  /** [6a/3] → 2a。約分できないときは、見た目が同じなので、行をふやさない */
  private cutTerm(s: Sum, n: Prod, f: FFac, h: Tm): void {
    const v = qdiv(h.c, Q(f.d)),
      plainC = h.c.d === 1 && !h.dec,
      g = plainC && h.c.n ? gcd(Math.abs(h.c.n), f.d) : 1,
      from = `[${termMx(h)}/${f.d}]`;
    const put = (): void => {
      const over = plainC && v.d !== 1 && g === 1;
      if (n.fs.length === 1) s.a[s.a.indexOf(n)] = { ...(n.s < 0 ? negTm({ ...h, c: v }) : { ...h, c: v }), ...(over ? { over } : {}) };
      else n.fs[n.fs.indexOf(f)] = { k: 'n', id: h.id, o: f.o, c: v, m: h.m, ...(h.dec ? { dec: true } : {}), ...(over ? { over } : {}), ...(v.n < 0 ? { par: true } : {}) };
    };
    if (plainC && g === 1 && h.c.n) {
      put();
      return;
    }
    if (this.st) throw new NoFig();
    const to = termMx({ ...h, c: v, over: false });
    this.group({
      label: g > 1 ? '約分する' : '分数を計算する',
      goal: g > 1 ? '分子と分母を、同じ数でわる' : '分子を、分母の数でわる',
      desc: `$${from}=${to}$`,
      ...(this.quiz && g > 1
        ? {
            quiz: choose('約分すると、どれ？', `$${to}$`, [
              f.d !== g && [`$[${termMx({ ...h, c: qdiv(h.c, Q(g)) })}/${f.d}]$`, '分子をわったら、分母も同じ数でわるよ'],
              f.d === g && [`$[${termMx({ ...h, c: qdiv(h.c, Q(g)) })}/${f.d}]$`, '分母も、同じ数でわるよ'],
              [`$${termMx(h)}$`, '分母をわったら、分子も同じ数でわるよ'],
            ], undefined, sameExpr),
          }
        : {}),
    });
    if (g > 1) {
      const cut = (x: number): string => `~{${x}}{${x / g}}`;
      f.a.raw = `&${this.look(h.m)}@${h.id}{${h.c.n < 0 ? '-' : ''}${cut(Math.abs(h.c.n))}${monoMx(h.m)}}`;
      f.dn = cut(f.d);
      this.step({ label: `${g} で約分する`, desc: `$${Math.abs(h.c.n)}$ と $${f.d}$ を、どちらも $${g}$ でわる`, why: whyCut([h], f.d, g) });
      delete f.a.raw;
      delete f.dn;
    }
    put();
    this.step({ label: h.c.n ? '約分した形にする' : '0 になる', desc: h.c.n ? `$${from}$ は、$${to}$ と書ける` : '$0$ をいくつに分けても、1つ分は $0$', merge: { [h.id]: [h.id, `${f.id}D`] }, ...(g > 1 ? {} : { why: why('なぜ、分母でわっていいの？', '分数の線は「$÷$」と同じ意味。だから、**分子を分母でわる**。', [{ lines: [calc0(from), calc(`${h.c.n < 0 ? `(${termMx(h)})` : termMx(h)}÷${f.d}`), calc(to)] }]) }) });
  }
  /** [4(x+1)/6] → [2(x+1)/3]。分子がかけ算の形なので、かける数と分母を約分できる */
  private cutTimes(n: Prod, f: FFac, h: Prod, q: NFac, g: GFac, c: number): void {
    if (this.st) throw new NoFig();
    const k = Math.abs(q.c.n),
      inn = sumMx(g.a, null),
      neg = h.s < 0 !== q.c.n < 0,
      sg = neg ? '-' : '',
      from = `[${sg}${k}(${inn})/${f.d}]`,
      /* 分子の − は、分数の前に出して書く */
      form = (a: number, d: number): string => sg + (d === 1 ? `${a === 1 ? '' : a}(${inn})` : `[${a === 1 ? inn : `${a}(${inn})`}/${d}]`),
      to = form(k / c, f.d / c);
    this.group({
      label: '約分する',
      goal: 'かっこの前の数と分母を、同じ数でわる',
      desc: `$${k}$ と $${f.d}$ を、$${c}$ で約分する`,
      ...(this.quiz
        ? {
            quiz: choose('約分すると、どれ？', `$${to}$`, [
              [`$${form(k / c, f.d)}$`, '分子をわったら、分母も同じ数でわるよ'],
              f.d > c && [`$${form(k, f.d / c)}$`, '分母をわったら、分子の数も同じ数でわるよ'],
              [`$${form(k, 1)}$`, `分母の $${f.d}$ でわるのを、忘れずに`],
            ], undefined, sameExpr),
          }
        : {}),
    });
    const cut = (x: number): string => `~{${x}}{${x / c}}`;
    q.raw = `${q.c.n < 0 ? '-' : ''}${cut(k)}`;
    f.dn = cut(f.d);
    this.step({
      label: `${c} で約分する`,
      desc: '分子は「数 × かっこ」の、かけ算の形。だから、前の数と分母を約分できる',
      why: why('なぜ、前の数だけを約分していいの？', '分子が**かけ算の形**なので、かっこの前の数だけを、分母と約分できる。', [
        { lines: [calc0(from), calc(`${sg}[${k}/${f.d}]×(${inn})`), calc(to)], note: `$[${k}/${f.d}]$ を約分するのと同じ` },
      ], '分子がたし算・ひき算の形のときは、全部の項をわれるときだけ、約分できる。'),
    });
    delete q.raw;
    delete f.dn;
    f.d /= c;
    q.c = Q(k / c);
    delete q.par;
    h.s = 1;
    if (neg) n.s = -n.s as 1 | -1;
    if (f.d === 1) n.fs.splice(n.fs.indexOf(f), 1, ...(k === c ? [{ ...g, o: f.o }] : [{ ...q, o: f.o }, g]));
    else if (k === c) f.a = g.a;
    this.step({ label: '約分した形にする', desc: `$${from}$ は、$${to}$ と書ける`, merge: {} });
  }

  /* ---- 数 × 分数の式、分子がわり切れる分数 ---- */

  private fracs(s: Sum, many: boolean): boolean {
    for (const n of s.a) {
      if (n.k !== 'p') continue;
      const f = n.fs.find((x): x is FFac => x.k === 'f');
      if (!f) continue;
      const nums = n.fs.filter((x): x is NFac => x.k === 'n');
      if (nums.length + 1 !== n.fs.length) continue;
      const ts = f.a.a.every(single) ? (f.a.a as Tm[]) : null;
      if (!nums.length) {
        /* [6x−9/3] は、わり算と同じ */
        if (ts && ts.length > 1 && divides(f.a, f.d)) {
          this.splitFrac(s, n, f, ts);
          return true;
        }
        if (ts && ts.length === 1) {
          s.a[s.a.indexOf(n)] = tm(qdiv(n.s < 0 ? qneg(ts[0].c) : ts[0].c, Q(f.d)), ts[0].m, { over: true });
          return true;
        }
        continue;
      }
      void many;
      const it = itemOf(prod(1, [f]));
      if (!it || it.k !== 'g') throw err('分数の中の式が、むずかしい形です。分子は 2x−1 のような式にしてください');
      this.timesFrac(s, n, f, nums, it);
      return true;
    }
    return false;
  }
  private splitFrac(s: Sum, n: Prod, f: FFac, ts: Tm[]): void {
    const i = s.a.indexOf(n),
      keep = n.s < 0;
    const src = `[${plainMx(ts)}/${f.d}]`,
      k = Q(f.d);
    this.group({ label: '分子の項を全部わる', goal: `分子のどの項も、分母の ${f.d} でわり切れる`, desc: `$${src}=${plainMx(scale(ts, Q(1, f.d)))}$`, ...(this.quiz ? { quiz: askShare(src, k, ts) } : {}) });
    const parts = ts.map((t, j): Prod => prod(t.c.n < 0 ? -1 : 1, [{ k: 'f', id: `${f.id}${j}`, o: '', d: f.d, a: { a: [{ ...t, c: qabs(t.c) }] } }]));
    const g = gfac(parts),
      box = prod(-1, [g]);
    s.a.splice(i, 1, ...(keep ? [box] : parts));
    const st = this.st,
      rows = st ? st.cut(ts, f.d) : [];
    if (st) {
      const z: Zone = { id: n.id, frame: 'each', ...(keep ? { head: '-' } : {}), rows, feet: ts.map((t) => st.foot(t.id, `${t.c.n < 0 ? '-' : ''}[${termMx({ ...t, c: qabs(t.c) })}/${f.d}]`, t.m)) };
      if (keep) st.zone(box.id, z);
      else parts.forEach((p, j) => st.zone(p.id, j ? null : z));
    }
    const merge: Record<string, string[]> = {};
    ts.forEach((_, j) => {
      merge[`${f.id}${j}B`] = [`${f.id}B`];
      merge[`${f.id}${j}D`] = [`${f.id}D`];
    });
    this.step({ label: '項ごとに分ける', desc: '分子の項を、1つずつの分数に分ける', merge, why: whyShare(k, ts, { bar: true }) });
    const out = ts.map((t) => tm(qdiv(t.c, k), t.m));
    const m2 = Object.fromEntries(out.map((t, j) => [t.id, [ts[j].id, `${f.id}${j}D`]]));
    if (keep) g.a.a = out;
    else s.a.splice(i, parts.length, ...out);
    if (st) {
      out.forEach((t, j) => st.put(t.id, rows[0][j], { per: rows[0][j].length, lab: st.labOf(ts[j].id) }));
      st.drop(box.id);
    }
    this.step({ label: 'それぞれ約分する', desc: ts.map((t, j) => `$${t.c.n < 0 ? '-' : ''}[${termMx({ ...t, c: qabs(t.c) })}/${f.d}]=${termMx(out[j])}$`).join('、'), merge: m2 });
  }
  private timesFrac(s: Sum, n: Prod, f: FFac, nums: NFac[], g: Group): void {
    let k = nums.reduce((a, x) => (x.o === '/' ? qdiv(a, x.c) : qmul(a, x.c)), Q1);
    const after = n.fs[0] === f;
    if (nums.length > 1 || nums[0].o === '/' || k.d !== 1 || nums[0].dec) {
      /* わり算や、分数をかけるとき：分母・分子にそのままかける */
      const c = qmul(k, g.c),
        neg = c.n < 0 !== n.s < 0;
      const out = ndFrom({ ...g, id: f.id, c: qabs(c), over: c.d !== 1 }) as Prod;
      /* 前の − もいっしょに書く。− をはずして書くと、＝ のうしろと符号が合わなくなる */
      const src = ndMx(n, true, null);
      this.group({ label: '1つの分数にする', goal: 'かける数・わる数を、分母と分子に入れる', desc: `$${src}=${neg ? '-' : ''}${ndMx(out, true, null)}$` });
      if (nums[0].o === '/' && nums.length === 1 && k.d !== 1 && g.c.n === 1 && nums[0].c.d === 1) {
        const d = Math.abs(nums[0].c.n);
        n.s = neg ? -1 : 1;
        n.raw = `@${f.id}B{[${sumMx(f.a, this.look)}/@${f.id}D{${f.d}}×#e{@${nums[0].id}{${d}}}]}`;
        this.step({ label: 'わる数を分母にかける', desc: `$${d}$ でわることは、分母を $${d}$ 倍することと同じ`, why: why('なぜ、分母にかけるの？', `$${f.d}$ つに分けたものを、さらに $${d}$ つに分ける。合わせて **${f.d * d}つに分けた**のと同じ。`, [{ lines: [calc0(src), calc(`${neg ? '-' : ''}[${sumMx(f.a, null)}/${f.d}×${d}]`), calc(`${neg ? '-' : ''}${ndMx(out, true, null)}`)] }]) });
      }
      out.s = neg ? -1 : 1;
      s.a[s.a.indexOf(n)] = out;
      const inn = `(${sumMx(f.a, null)})`,
        [p, q] = [Math.abs(k.n), k.d * f.d];
      const mid = `[${p === 1 ? inn.slice(1, -1) : `${p}×${inn}`}/${k.d === 1 ? f.d : `${k.d}×${f.d}`}]`;
      void q;
      this.step({
        label: '1つの分数にする',
        desc: `$${ndMx(out, true, null)}$ になる`,
        why: why('なぜ、1つの分数にできるの？', '分数のかけ算は、**分子どうし・分母どうし**をかける。分子はひとまとまりなので、（ ）をつけておく。', [
          { lines: [...(nums[0].o === '/' ? [calc0(src), calc(`${neg ? '-' : ''}${after ? `[${sumMx(f.a, null)}/${f.d}]×${nMx(qabs(k))}` : mid}`)] : [calc0(src), calc(`${neg ? '-' : ''}${mid}`)]), calc(`${neg ? '-' : ''}${ndMx({ ...out, s: 1 }, true, null)}`)], note: nums[0].o === '/' ? 'わり算は、逆数をかける形に直す' : '約分できるときは、約分もしておく' },
        ]),
      });
      return;
    }
    if (n.s < 0 && k.n < 0) {
      n.s = 1;
      k = qneg(k);
    }
    this.moves++;
    /* 図：帯のマスを集めて、帯に直す → 帯を、中身のタイルに変える */
    const st = this.st,
      size = Math.abs(k.n),
      minus = (k.n < 0) !== (n.s < 0);
    let z: Zone | null = null;
    const fig = (w: 'cut' | 'par'): Shot => {
      if (!st) return {};
      if (w === 'cut') return st.show(this.root, this.alt(), st.fill(n, f, size, minus));
      z = { ...st.unpack(f, size / f.d, minus), id: n.id };
      st.zone(n.id, z);
      return st.show(this.root, this.alt());
    };
    const r = timesFrac(this.b, k, { ...g, id: f.id }, { line: this.lineOfNd(n), look: this.look, quiz: this.quiz, after, fig });
    /* 同じ id のままにすると、行のわくが、そのまま次の手のわくに変わる */
    const t = { ...(ndFrom({ ...r, c: n.s < 0 ? qneg(r.c) : r.c }) as Prod), id: n.id };
    s.a[s.a.indexOf(n)] = t;
  }

  /* ---- かっこをはずす ---- */

  private parens(s: Sum, depth: number, many: boolean): boolean {
    const isPar = (n: Nd): n is Prod => {
      if (n.k !== 'p' || !n.fs.some((f) => f.k === 'g')) return false;
      if (!many) return true;
      /* 通分するほうがよいかたまり（[1/2](3x−1) など）は、残しておく */
      const t = itemOf(n);
      return !(t && t.k === 'g' && t.c.d !== 1 && !t.dec && !t.ts.every((u) => qmul(u.c, t.c).d === 1));
    };
    const ps = s.a.filter(isPar);
    if (!ps.length) return false;
    const unit = (n: Prod): boolean => n.fs.length === 1;
    const plus = ps.filter((n) => unit(n) && n.s > 0);
    const rest = ps.filter((n) => !plus.includes(n));
    if (rest.length && !unit(rest[0])) {
      this.times(s, plus, rest[0], depth);
      return true;
    }
    const run: Prod[] = [];
    for (const n of rest) {
      if (!unit(n)) break;
      run.push(n);
    }
    this.units(s, plus, run, depth);
    return true;
  }
  /** かっこの中身を、その場に出す */
  private open(s: Sum, n: Prod): { ids: string[]; tl: Set<string> } {
    const i = s.a.indexOf(n),
      inn = (n.fs[0] as GFac).a.a;
    const ids: string[] = [],
      tl = new Set<string>();
    s.a.splice(
      i,
      1,
      ...inn.map((t): Nd => {
        if (n.s > 0) return t;
        if (t.k === 'p') return { ...t, s: -t.s as 1 | -1 };
        if (this.st) {
          const a = Stage.turn(this.st.tiles(t));
          a.forEach((v) => tl.add(v.id));
          this.st.put(t.id, a);
        }
        ids.push(t.id);
        return negTm(t);
      }),
    );
    return { ids, tl };
  }
  private plusStep(s: Sum, plus: readonly Prod[], only: boolean): void {
    if (!plus.length) return;
    const first = s.a[0] === plus[0];
    const from = flatPoly(s),
      mx0 = sumMx(s, null);
    plus.forEach((n) => this.open(s, n));
    const why1 = from ? whyPlus({ mx: mx0, p: from }, sumMx(s, null)) : whyPlus();
    this.step({ label: only ? 'かっこをはずす' : '＋のかっこをはずす', desc: first && plus.length === 1 ? 'はじめのかっこは、前に $+$ があるのと同じ。そのままはずせる' : '前が $+$ のかっこは、そのままはずせる', why: why1, merge: {} });
  }
  /** ＋( ) と −( ) */
  private units(s: Sum, plus: readonly Prod[], minus: readonly Prod[], depth: number): void {
    const whole = s.a.every((n) => single(n) || (n.k === 'p' && (plus.includes(n) || minus.includes(n)) && (n.fs[0] as GFac).a.a.every(single)));
    const parts = whole ? s.a.map((n) => (n.k === 't' ? { k: 1 as const, ts: [n], par: false } : { k: n.s, ts: (n.fs[0] as GFac).a.a as Tm[], par: true })) : [];
    const before = sumMx(s, null);
    const inn = depth ? '内側の' : '';
    this.group({
      label: `${inn}かっこをはずす`,
      goal: minus.length ? '前が − のかっこは、中の符号を全部変えてはずす' : '前が ＋ のかっこは、そのままはずす',
      desc: minus.length ? minus.map((n) => descNeg(n)).join('、') : '中の符号は、どれも変わらない',
    });
    this.plusStep(s, plus, !minus.length);
    for (const n of minus) {
      const ts = (n.fs[0] as GFac).a.a;
      const w = ts.every(single) ? whyMinus(ts as Tm[]) : whyMinus([]);
      const d = descNeg(n);
      const { ids, tl } = this.open(s, n);
      this.step({ label: '−のかっこをはずす', desc: d, why: w, flip: ids, merge: {} }, { flip: tl });
    }
    if (whole) this.ask(askUnits(before, parts));
  }

  /** 数のついたかっこ：k( )、( )×k、( )÷k */
  private times(s: Sum, plus: readonly Prod[], n: Prod, depth: number): void {
    const inn = depth ? '内側の' : '';
    /* 数が2つ以上あるときは、先に1つにする：3(x+1)×2 */
    const nums = n.fs.filter((f): f is NFac => f.k === 'n');
    const g = n.fs.find((f): f is GFac => f.k === 'g')!;
    if (n.fs.length !== nums.length + 1) throw err('かっこの使い方が、むずかしい形です。かっこを1つずつに分けて入れてください');
    if (nums.length > 1) {
      const k = nums.reduce((a, x) => (x.o === '/' ? qdiv(a, x.c) : qmul(a, x.c)), Q1),
        dec = nums.some((x) => x.dec);
      const pre = n.fs[0] !== g,
        id = tid('f');
      this.group({ label: 'かける数をまとめる', goal: 'かっこの外の数を、先に1つにする', desc: `かっこの外の数を計算すると、$${nMx(k, dec)}$` });
      n.fs = pre ? [nfac(k, '', id, { hot: true, ...(dec ? { dec } : {}) }), { ...g, o: '' }] : [{ ...g, o: '' }, nfac(k, '*', id, { hot: true, ...(dec ? { dec } : {}) })];
      this.step({ merge: { [id]: nums.map((x) => x.id) }, why: why('なぜ、先に数をまとめていいの？', 'かけ算・わり算だけのときは、**順番を変えても**答えが同じ。', [{ lines: [calc0('2×(x+1)×3'), calc('2×3×(x+1)'), calc('6(x+1)')] }]) });
      return;
    }
    const f = nums[0],
      pre = n.fs[0] === f;
    const ts = g.a.a.every(single) ? (g.a.a as Tm[]) : null;
    const src = ndMx({ ...n, s: 1 }, true, null);
    if (f.o === '/') {
      if (ts && f.c.d === 1 && !ts.some((t) => t.c.d !== 1 && !t.dec) && ts.every((t) => (t.dec || f.dec ? qdecPlaces(qdiv(t.c, f.c)) >= 0 : t.c.n % f.c.n === 0))) {
        this.share(s, plus, n, f, g, ts, src, inn);
        return;
      }
      if (f.dec && ts && ts.every((t) => qdiv(t.c, f.c).d === 1 || qdecPlaces(qdiv(t.c, f.c)) > 0)) {
        this.share(s, plus, n, f, g, ts, src, inn);
        return;
      }
      if (f.c.d === 1 && ts && ts.every((t) => t.c.d === 1)) {
        /* わり切れない：分数の形にする */
        const neg = f.c.n < 0 !== n.s < 0;
        const d = Math.abs(f.c.n);
        this.group({ label: '分数の形に書く', goal: 'わり切れない項があるので、分数の形にする', desc: `$${src}=${f.c.n < 0 ? '-' : ''}[${plainMx(ts)}/${d}]$` });
        this.plusStep(s, plus, false);
        const ff: FFac = { k: 'f', id: tid('f'), o: '', d, a: { a: ts } };
        s.a[s.a.indexOf(n)] = prod(neg ? -1 : 1, [ff]);
        this.step({
          label: '分数の形に書く',
          desc: '$÷$ は、分数の線と同じ意味。分子は、かっこの中の全部',
          merge: { [ff.id + 'D']: [f.id] },
          why: why('なぜ、分数の形にするの？', '分数の線は「$÷$」と同じ意味。わり切れないときも、**分数の形**なら、そのまま正しく書ける。', [{ lines: [calc0(src), calc(`${f.c.n < 0 ? '-' : ''}[${plainMx(ts)}/${d}]`)], note: '分数の線は、かっこのはたらきもする' }]),
        });
        this.ask(askShareFrac(src, f.c, ts));
        return;
      }
      /* ÷ 分数 → × 逆数 */
      const was = f.c;
      this.group({ label: '逆数をかける形にする', goal: 'わり算を、かけ算に直す', desc: `$÷${pq(was)}$ は、$×${pq(qdiv(Q1, was))}$ と同じ`, ...(this.quiz ? { quiz: askInv(src, was) } : {}) });
      this.plusStep(s, plus, false);
      Object.assign(f, { o: '*', c: qdiv(Q1, was), up: `${f.id}d`, dn: `${f.id}u` });
      this.step({ label: 'わる数を逆数にする', desc: '分母と分子を入れかえて、$÷$ を $×$ に変える', why: whyInv(was, src, ndMx({ ...n, s: 1 }, true, null)), merge: {} });
      return;
    }
    /* かける */
    const k = n.s < 0 ? qneg(f.c) : f.c,
      kk = nMx(k, !!f.dec),
      dec = !!f.dec;
    if (k.n === 0) {
      this.group({ label: '0 をかける', goal: '0 をかけると、全部 0 になる', desc: `$${src}=0$`, ...(this.quiz && ts ? { quiz: askTidy(src, { k: 't', id: '', c: Q0, m: {} }) } : {}) });
      const z0 = tm(Q0, {});
      s.a[s.a.indexOf(n)] = z0;
      this.step({ why: why('なぜ、0 になるの？', '$0$ 個分は、**何も無い**のと同じ。中がどんな式でも $0$ になる。', [{ lines: [calc0(src), calc('0')] }]) });
      return;
    }
    const full = n.s < 0 ? `-${src}` : src;
    this.group({
      label: `${inn}かっこをはずす`,
      goal: plus.length ? `かっこをはずす。${plain(kk)} は、中の全部の項にかける` : `かっこの${pre ? '前' : 'うしろ'}の ${plain(kk)} を、中の全部の項にかける`,
      desc: ts ? `$${full}=${plainMx(scale(ts, k))}$` : `$${kk}$ を、中のどの項にもかける`,
    });
    this.plusStep(s, plus, false);
    const i = s.a.indexOf(n);
    const mk = (j: number, o: '' | '*'): NFac => nfac(k, o, `${f.id}.${j}`, { hot: true, ...(dec ? { dec } : {}), ...(k.n < 0 ? { par: true } : {}) });
    const parts: Prod[] = g.a.a.map((t, j) => {
      if (t.k === 'p') return prod(t.s, pre ? [mk(j, ''), ...t.fs.map((x, q): Fac => (q ? x : { ...x, o: '*' }))] : [...t.fs, mk(j, '*')]);
      const u: NFac = { k: 'n', id: t.id, o: pre ? '*' : '', c: t.c, m: t.m, ...(t.dec ? { dec: true } : {}), ...(t.over ? { over: true } : {}), ...(t.c.n < 0 ? { par: true } : {}) };
      return prod(1, pre ? [mk(j, ''), u] : [u, mk(j, '*')]);
    });
    const merge = Object.fromEntries(parts.map((_, j) => [`${f.id}.${j}`, [f.id]]));
    s.a.splice(i, 1, ...parts);
    const w = ts ? whyDist(k, ts, { post: !pre, dec }) : whyDistAny(k);
    let from: Map<string, string> | undefined,
      rows: Tl[][][] = [];
    if (this.st && ts) {
      const c = this.st.take(ts, Math.abs(k.n), k.d);
      rows = c.rows.slice(0, Math.abs(k.n));
      from = c.from;
      const a = nMx(qabs(k), dec);
      const z: Zone = { id: n.id, frame: k.d === 1 ? 'all' : 'each', ...(k.n < 0 ? { head: '-' } : {}), rows: c.rows, ...(c.off ? { off: c.off } : {}), feet: ts.map((t) => this.st!.foot(t.id, pre ? `${a}×${parT(t)}` : `${parT(t)}×${a}`, t.m)) };
      parts.forEach((p, j) => this.st!.zone(p.id, j ? null : z));
    }
    const wide = !this.fits();
    if (wide && !ts) this.need();
    if (!wide) this.step({ label: `どの項にも ${plain(kk)} をかける`, desc: `${g.a.a.map((t) => `$${ndMx(t, true, null)}$`).join(' にも ')} にも、$${kk}$ をかける`, merge, why: w }, from ? { from } : undefined);
    if (!ts) return;
    /* 約分してからかける */
    if (k.d !== 1 && !dec && !wide) {
      const cs = ts.map((t) => cutPair(k, t.c, pre));
      if (cs.some((c) => c !== null)) {
        parts.forEach((p, j) => {
          const c = cs[j];
          const x = monoMx(ts[j].m),
            look = this.look(ts[j].m);
          if (!c) return;
          const kM = `#e{${k.n < 0 ? '(' : ''}@${f.id}.${j}{${k.n < 0 ? '-' : ''}${c.k}}${k.n < 0 ? ')' : ''}}`,
            tM = `${ts[j].c.n < 0 ? '(' : ''}&${look}@${ts[j].id}{${ts[j].c.n < 0 ? '-' : ''}${c.t}${x}}${ts[j].c.n < 0 ? ')' : ''}`;
          p.raw = pre ? `${kM}×${tM}` : `${tM}×${kM}`;
        });
        if (this.fits()) this.step({ label: '約分する', desc: 'かける前に約分しておくと、計算がらくになる', merge: {} });
        parts.forEach((p) => delete p.raw);
      }
    }
    const out = ts.map((t) => tm(qmul(t.c, k), t.m, dec || t.dec ? { dec: true } : {}));
    s.a.splice(i, parts.length, ...out);
    const tl = new Set<string>();
    if (this.st)
      out.forEach((t, j) => {
        let a = rows.flatMap((r) => r[j]);
        if (k.n < 0) {
          a = Stage.turn(a);
          a.forEach((v) => tl.add(v.id));
        }
        this.st!.put(t.id, a, { per: rows[0][j].length, lab: this.st!.labOf(ts[j].id) });
      });
    this.step(
      { label: 'かけ算をする', desc: ts.map((t, j) => `$${pre ? `${pq(k, dec)}×${parT(t)}` : `${parT(t)}×${pq(k, dec)}`}=${termMx(out[j])}$`).join('、'), merge: Object.fromEntries(out.map((t, j) => [t.id, wide ? [f.id, ts[j].id] : [`${f.id}.${j}`, ts[j].id]])), ...(wide ? { why: w } : {}) },
      { flip: tl },
    );
    this.ask(askDist(full, k, ts, kk));
  }
  /** (9x−6)÷3：全部の項をわる */
  private share(s: Sum, plus: readonly Prod[], n: Prod, f: NFac, g: GFac, ts: Tm[], src: string, inn: string): void {
    const k = f.c,
      dec = !!f.dec || ts.some((t) => t.dec),
      kk = nMx(k, !!f.dec),
      keep = n.s < 0;
    const out = ts.map((t) => tm(qdiv(t.c, k), t.m, dec ? { dec: true } : {}));
    this.group({ label: `${inn}かっこの中をわる`, goal: `かっこの中の全部の項を、${plain(kk)} でわる`, desc: `$${src}=${plainMx(out)}$`, ...(this.quiz ? { quiz: askShare(src, k, ts) } : {}) });
    this.plusStep(s, plus, false);
    const i = s.a.indexOf(n);
    const parts = ts.map((t, j): Prod => prod(1, [{ k: 'n', id: t.id, o: '', c: t.c, m: t.m, ...(t.dec ? { dec: true } : {}), ...(t.c.n < 0 ? { par: true } : {}) }, nfac(k, '/', `${f.id}.${j}`, { hot: true, ...(f.dec ? { dec: true } : {}) })]));
    const box = prod(-1, [{ ...g, o: '', a: { a: parts } }]);
    s.a.splice(i, 1, ...(keep ? [box] : parts));
    let rows: Tl[][][] = [];
    const st = this.st;
    if (st) {
      rows = st.cut(ts, Math.abs(k.n));
      const z = { id: n.id, frame: 'each' as const, ...(k.n < 0 !== keep ? { head: '-' } : {}), rows, feet: ts.map((t) => st.foot(t.id, `${parT(t)}÷${Math.abs(k.n)}`, t.m)) };
      if (keep) st.zone(box.id, z);
      else parts.forEach((p, j) => st.zone(p.id, j ? null : z));
    }
    const w = whyShare(k, ts);
    const wide = !this.fits();
    if (!wide) this.step({ label: `どの項も ${plain(kk)} でわる`, desc: `${ts.map((t) => `$${termMx(t)}$`).join(' も ')} も、$${kk}$ でわる`, merge: Object.fromEntries(ts.map((_, j) => [`${f.id}.${j}`, [f.id]])), why: w });
    const fin = prod(-1, [{ ...g, o: '', a: { a: out } }]);
    if (keep) s.a[i] = fin;
    else s.a.splice(i, parts.length, ...out);
    const tl = new Set<string>();
    if (st) {
      out.forEach((t, j) => {
        let a = rows[0][j];
        if (k.n < 0) {
          a = Stage.turn(a);
          a.forEach((v) => tl.add(v.id));
        }
        st.put(t.id, a, { per: a.length, lab: st.labOf(ts[j].id) });
      });
      if (keep) st.zone(fin.id, { id: n.id, frame: 'all', head: '-', blks: out.map((t) => ({ id: st.labOf(t.id), ts: st.tiles(t), per: Math.max(1, st.tiles(t).length), label: termMx(t) })) });
    }
    this.step({ label: 'わり算をする', desc: ts.map((t, j) => `$${parT(t)}÷${pq(k, !!f.dec)}=${termMx(out[j])}$`).join('、'), merge: Object.fromEntries(out.map((t, j) => [t.id, wide ? [ts[j].id, f.id] : [ts[j].id, `${f.id}.${j}`]])), ...(wide ? { why: w } : {}) }, { flip: tl });
  }

  /* ---- 分数の式（通分） ---- */

  private fracSum(s: Sum): boolean {
    const its = s.a.map(itemOf);
    if (its.some((t) => !t)) throw err('この形の分数の式は、まだあつかえません。分子を 2x−1 のような式にして、分けて入れてください');
    const items = its as NonNullable<(typeof its)[number]>[];
    /* 分数が1つだけで、約分もできなければ、もう終わり */
    if (items.length === 1) {
      const t = items[0];
      const g = t.k === 'g' ? t.ts.reduce((a, u) => gcd(a, Math.abs(u.c.n * t.c.n)), t.c.d) : 1;
      if (g < 2) {
        /* かっこの中のときは、外側の計算がまだ残っている */
        if (s !== this.root) return true;
        this.res = { mx: sumMx(s, null), split: t.k === 'g' ? plainMx(scale(t.ts, t.c)) : termMx(t), ts: t.k === 'g' ? scale(t.ts, t.c) : [t] };
        return true;
      }
    } else if (!items.some((t) => t.c.d !== 1)) return false;
    /* 文字の種類がちがう項だけなら、まとめる所が無い：[x/3]+2 */
    if (items.every((t) => t.k === 't') && !hasLike(s.a)) return false;
    if (!this.moves) this.opening = 'sum';
    if (this.st) throw new NoFig();
    this.moves++;
    const r = fracSum(this.b, items, { line: this.lineOf(s), look: this.look, quiz: this.quiz, fine: true, pic: s === this.root ? this.bars : null });
    if (s !== this.root) {
      /* かっこの中のとき：できた分数を木にもどして、外側の計算を続ける。分数の id は、中の項と重ならないように新しくする */
      const one = r.ts.length === 1 ? r.ts[0] : null;
      s.a = r.d === 1 ? r.ts.map((t): Tm => ({ ...t })) : one ? [{ ...one, c: qdiv(one.c, Q(r.d)), over: true }] : [prod(1, [{ k: 'f', id: tid('f'), o: '', d: r.d, a: { a: r.ts.map((t): Tm => ({ ...t })) } }])];
      return true;
    }
    s.raw = r.mx;
    this.res = { mx: r.mx, split: r.split, ts: scale(r.ts, Q(1, r.d)) };
    return true;
  }

  /* ---- 同じ文字の項をまとめる ---- */

  /** たしても変わらない 0 の項を消す */
  private dropZero(s: Sum): void {
    if (s.a.length > 1 && s.a.some((n) => single(n) && n.c.n === 0)) {
      const live = s.a.filter((n) => !(single(n) && n.c.n === 0));
      this.group({ label: '0 の項を消す', goal: '0 をたしても、式は変わらない', desc: '$0$ の項は、書かなくてよい' });
      s.a = live.length ? live : [s.a[0]];
      this.step({ merge: {}, why: why('なぜ、0 の項を消していいの？', '$0$ をたしても、ひいても、**大きさは変わらない**。', [{ lines: [calc0('x+0'), calc('x')] }]) });
    }
  }
  private collect(s: Sum, depth: number): void {
    const inn = depth ? 'かっこの中で、' : '';
    const ts = s.a as Tm[];
    if (!hasLike(ts)) return;
    if (ts.some((t) => t.c.d !== 1 && !t.dec)) {
      if (!this.moves) this.opening = 'coef';
      if (this.st) throw new NoFig();
      this.moves++;
      const r = collectFrac(this.b, ts, { line: this.lineOf(s), look: this.look, quiz: this.quiz, pic: this.grid });
      s.a = r.map((t): Tm => ({ ...t }));
      return;
    }
    if (!this.moves && ts.some((t) => t.dec)) this.opening = 'coef';
    const grid = this.grid?.of(ts) ? this.grid : null;
    /* 集める。文字の項を先に、数の項をあとに */
    const g0 = gather(ts);
    const g = [...g0.filter((t) => !isNumT(t)), ...g0.filter(isNumT)] as Tm[];
    if (g.some((t, i) => t.id !== ts[i].id)) {
      this.group({ label: '同じ文字の項を集める', goal: `${inn}文字の部分が同じ項を、となりに集める`, desc: '項は、前の符号といっしょに動かす' });
      /* 「どれとまとめられる？」と「ならべかえると？」を、問題によって使い分ける */
      const like = askLike(ts),
        order = askGather(ts, g);
      this.ask((Math.abs(ts[0].c.n) + ts.length) % 2 && like.length ? like : order.length ? order : like);
      s.a = g;
      this.step({ why: whyGather(ts, g), merge: {} });
    }
    const ks = [...new Set(g.map((t) => monoKey(t.m)))].filter((k) => g.filter((t) => monoKey(t.m) === k).length > 1);
    const res = (k: string): Term => {
      const x = g.filter((t) => monoKey(t.m) === k);
      return { ...x[0], c: x.reduce((a, t) => qadd(a, t.c), Q0), ...(x.some((t) => t.dec) ? { dec: true } : {}) };
    };
    const final = [...new Set(g.map((t) => monoKey(t.m)))].map((k) => (ks.includes(k) ? res(k) : g.find((t) => monoKey(t.m) === k)!)).filter((t) => t.c.n !== 0);
    this.group({
      label: `${depth ? 'かっこの中を' : '1つに'}まとめる`,
      goal: `${inn}同じ文字の項を、1つの項にする`,
      desc: ks.map((k) => `$${plainMx(g.filter((t) => monoKey(t.m) === k))}=${termMx(res(k))}$`).join('、'),
    });
    this.ask([...askSum(g, final.length ? final : [{ k: 't', id: '', c: Q0, m: {} }]), ...(depth || final.length !== 2 || g.length > 3 ? [] : askStop(final))]);
    const last = ks[ks.length - 1];
    const stop = !depth && final.length > 1 ? whyStop(final[0], final[1]) : undefined;
    for (const k of ks) {
      const like = (s.a as Tm[]).filter((t) => monoKey(t.m) === k),
        i = s.a.indexOf(like[0]);
      const l = monoMx(like[0].m);
      const c = like.reduce((a, t) => qadd(a, t.c), Q0);
      const j = tm(c, like[0].m, like.some((t) => t.dec) ? { dec: true } : {});
      const pos = like.filter((t) => t.c.n > 0),
        neg = like.filter((t) => t.c.n < 0);
      /* 図：正と負のタイルを重ねて、消える分を決める */
      const st = this.st;
      let keep: Tl[] = [],
        joined: (() => void) | null = null;
      if (st) {
        const P = pos.flatMap((t) => st.tiles(t)),
          N = neg.flatMap((t) => st.tiles(t));
        const m = Math.min(P.length, N.length),
          big = P.length >= N.length ? P : N,
          less = P.length >= N.length ? N : P;
        keep = big.slice(0, big.length - m);
        const onto = less.map((t, q) => [t, big[big.length - m + q].id] as const),
          lab = st.labOf(like[0].id);
        joined = () => st.put(j.id, big, { onto, lab });
      }
      const set = (): void => {
        if (this.st) this.st.put(j.id, keep, { lab: this.st.labOf(like[0].id) });
      };
      const ids = like.map((t) => t.id);
      const desc = l ? descCoef(like, c, l) : `$${plainMx(like)}=${nMx(c, !!j.dec)}$`;
      const wl = l ? whyLike(like, j) : undefined;
      if (l && c.n !== 0) {
        s.a.splice(i, like.length, { ...j, raw: coefSum(like) });
        joined?.();
        const ok = this.fits();
        if (ok) this.step({ label: `${plainL(l)} の係数をまとめる`, desc: `$${l}$ が、合わせて何個分あるかを数える`, merge: { [j.id]: ids }, why: wl, ...(grid ? grid.over() : {}) }, {});
        s.a[i] = j;
        set();
        this.step({ label: '係数を計算する', desc, merge: ok ? {} : { [j.id]: ids }, ...(k === last && stop ? { why: stop } : ok ? {} : { why: wl }), ...(grid ? grid.end(j) : {}) });
        continue;
      }
      /* 数の項、または、うち消し合って 0 になる項は、1行で */
      let via: ShowOpt['via'];
      if (st && pos.length && neg.length) {
        s.a.splice(i, like.length, { ...j, raw: plainMx(like) });
        joined?.();
        const b = st.peek(this.root, this.alt());
        via = () => b;
      } else s.a.splice(i, like.length, j);
      const gone = c.n === 0 && s.a.length > 1;
      if (gone) s.a.splice(i, 1);
      else s.a[i] = j;
      set();
      this.step({ label: c.n === 0 ? '0 になって消える' : '数の項をまとめる', desc, merge: gone ? {} : { [j.id]: ids }, why: k === last && stop ? stop : (wl ?? whyNums(like, c)), ...(grid ? grid.sum(j) : {}) }, via ? { via } : undefined);
    }
  }

  /* ---- はじめから、まとめられない式 ---- */

  private lesson(): void {
    const s = this.root;
    const ts = this.res?.ts ?? (s.a.filter(single) as Term[]);
    const p = this.res ? this.res.mx : this.plain();
    const frac = !!this.res;
    this.group({
      label: '同じ文字の項をさがす',
      goal: 'まとめられる項があるか、確かめる',
      desc: frac ? '分子の項は種類がちがい、約分もできない。もう、いちばん簡単な形' : `${ts.map((t) => `$${termMx(t)}$`).join(' と ')} は、種類がちがう。もう、いちばん簡単な形`,
      ...(this.quiz ? { quiz: frac ? askFracStop(p, ts) : askStop(ts) } : {}),
    });
    this.step({ why: ts.length > 1 ? whyStop(ts[0], ts[1]) : undefined, merge: {} });
  }
}

/* ---- 小さな道具 ---- */

const varsIn = (s: Sum): string[] => {
  const v = new Set<string>();
  each(s, (n) => {
    if (n.k === 't') Object.keys(n.m).forEach((k) => v.add(k));
    else n.fs.forEach((f) => f.k === 'n' && Object.keys(f.m).forEach((k) => v.add(k)));
  });
  return [...v].sort();
};
export { varsIn };
/** かっこの中に置く数。負なら（ ）つき */
const pq = (v: Rat, dec: boolean = false): string => (v.n < 0 ? `(${nMx(v, dec)})` : nMx(v, dec));
const plainL = (l: string): string => l.replace(/[{}^]/g, '');
/** ＋( )・−( ) と項だけの式なら、まとめた形（値をくらべるのに使う）。ほかの形は null */
function flatPoly(s: Sum): Poly | null {
  const ts: Term[] = [];
  for (const n of s.a) {
    if (single(n)) {
      ts.push(n);
      continue;
    }
    const f = n.k === 'p' && n.fs.length === 1 ? n.fs[0] : null;
    if (!f || f.k !== 'g' || !f.a.a.every(single)) return null;
    ts.push(...scale(f.a.a as Tm[], Q((n as Prod).s)));
  }
  return polyT(ts);
}
/** −(x−5) は −x＋5 */
function descNeg(n: Prod): string {
  const a = (n.fs[0] as GFac).a.a;
  if (!a.every(single)) return '中の符号を、全部変える';
  return `$-(${plainMx(a as Tm[])})$ は、符号を全部変えて $${plainMx(scale(a as Tm[], Q(-1)))}$`;
}
function descCoef(ts: readonly Term[], c: Rat, l: string): string {
  const dec = ts.some((t) => t.dec);
  const s = ts.map((t, i) => `${t.c.n < 0 ? '-' : i ? '+' : ''}${nMx(qabs(t.c), dec)}`).join('');
  const v = nMx(c, dec);
  if (c.n === 0) return `$${s}=0$。$${l}$ は、1個も残らない`;
  if (qeq(c, Q1)) return `$${s}=1$。$1${l}$ は、$1$ をはぶいて $${l}$ と書く`;
  if (qeq(c, Q(-1))) return `$${s}=-1$。$-1${l}$ は、$1$ をはぶいて $-${l}$ と書く`;
  return `$${s}=${v}$ だから、$${v}${l}$`;
}
const coefTimes = (t: Term): string => `${nMx(t.c)}${monoMx(t.m)}`;
const whyDistAny = (k: Rat): ReturnType<typeof why> =>
  why('なぜ、全部の項にかけるの？', `$${nMx(k)}$ は、かっこの中の**どの項にも**かかる。分数の項も、数の項も同じ。`, [{ lines: [calc0('a(b+c)'), calc('a×b+a×c')], note: '分配法則' }], 'うしろの項に、かけ忘れないように。');
const whyNums = (ts: readonly Term[], c: Rat): ReturnType<typeof why> =>
  why('なぜ、数の項もまとめるの？', '数だけの項は、「$1$ がいくつ分か」を表す。種類が同じなので、**ふつうの正負の計算**で1つにできる。', [...numTiles(ts), { lines: [calc0(plainMx(ts)), calc(nMx(c, ts.some((t) => t.dec)))] }]);
/** 整数の項が2つなら、1 のタイルで見せる */
function numTiles(ts: readonly Term[]): { play: Scene[]; note: string }[] {
  const play = ts.length === 2 && ts.every((t) => t.c.d === 1) ? tilePairs(ts[0].c.n, ts[1].c.n, null) : null;
  return play ? [{ play, note: ts[0].c.n < 0 === ts[1].c.n < 0 ? 'タイルの向きが同じなので、枚数がふえる' : '正と負のタイルは、1枚ずつ打ち消し合う' }] : [];
}
function askShareFrac(src: string, k: Rat, ts: readonly Term[]): Quiz[] {
  const d = Math.abs(k.n),
    s = k.n < 0 ? '-' : '';
  const bad = plainMx(ts.map((t, i) => (i ? t : { ...t, c: qdiv(t.c, Q(d)), over: true })));
  return [
    {
      q: `$${src}$ を分数の形にすると、どれ？`,
      ok: `$${s}[${plainMx(ts)}/${d}]$`,
      ng: [
        { a: `$${s}${s ? `(${bad})` : bad}$`, why: '分子は、かっこの中の全部だよ' },
        { a: `$${s}[${d}/${plainMx(ts)}]$`, why: 'わる数が、分母になるよ' },
      ],
    },
  ];
}
function askFracStop(p: string, ts: readonly Term[]): Quiz[] {
  void ts;
  return [
    {
      q: `$${p}$ は、もっと簡単にできる？`,
      ok: 'もう、これで終わり',
      ng: [
        { a: '分子の項を1つにまとめる', why: '種類のちがう項は、1つにできないよ' },
        { a: '分母をなくす', why: '分母をなくすと、式の値が変わってしまうよ' },
      ],
    },
  ];
}
/** 分数どうしのかけ算の、約分の線。[2/3]×6 → [2/~{3}{1}]×~{6}{2}（符号は書かない） */
function cutMarks(v: readonly Rat[]): { mx: string; any: boolean } {
  const n = v.map((x) => Math.abs(x.n)),
    d = v.map((x) => x.d);
  const n0 = [...n],
    d0 = [...d];
  for (let i = 0; i < n.length; i++)
    for (let j = 0; j < d.length; j++) {
      const g = gcd(n[i], d[j]);
      if (g > 1) {
        n[i] /= g;
        d[j] /= g;
      }
    }
  const w = (a: number, b: number): string => (a === b ? String(a) : `~{${a}}{${b}}`);
  return { mx: v.map((_, i) => (d0[i] === 1 ? w(n0[i], n[i]) : `[${w(n0[i], n[i])}/${w(d0[i], d[i])}]`)).join('×'), any: n.some((x, i) => x !== n0[i]) };
}
function cutPair(k: Rat, t: Rat, pre: boolean): { k: string; t: string } | null {
  const c = cutMarks(pre ? [k, t] : [t, k]);
  if (!c.any || cancelFrac([Math.abs(k.n), Math.abs(t.n)], [k.d, t.d]).n === 0) return null;
  const at = splitTimes(c.mx);
  return pre ? { k: at[0], t: at[1] } : { k: at[1], t: at[0] };
}
/** 「A×B」を、外側の × で2つに分ける */
function splitTimes(s: string): [string, string] {
  let dep = 0;
  for (let i = 0; i < s.length; i++) {
    if ('[{('.includes(s[i])) dep++;
    else if (']})'.includes(s[i])) dep--;
    else if (s[i] === '×' && !dep) return [s.slice(0, i), s.slice(i + 1)];
  }
  return [s, ''];
}
export { M };
