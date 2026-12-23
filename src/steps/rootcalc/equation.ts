/* √のある方程式の型（応用）：eq は1つの方程式、sim は連立方程式。
 * 解き方は、ふつうの方程式と同じ。文字の項を左、数の項を右に集めて、最後に文字の係数でわる。
 * 右辺の √ の計算は、共通部品 src/kit/roots.ts にまかせる。 */
import { Q, qabs, qadd, qneg, type Rat } from '../../core/rational.ts';
import { UserError, type EdNode } from '../../core/step.ts';
import { sceneProblems, type Scene } from '../../figure/scene.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { calc, calc0, eq, type Line } from '../../kit/line.ts';
import { until, type Tools } from '../../kit/rng.ts';
import { RootCalc, finalMx, sameRoot, surdMx } from '../../kit/roots.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { rExpr, rSides, vals } from '../../kit/vals.ts';
import { eMx, varsOf, type E } from '../../math/ast.ts';
import { leafIds, mWidth, mx, plain, type M } from '../../math/m.ts';
import { rMx, radd, req, rmul, rneg, rnum, rq, toRad, type Rad } from '../../math/radical.ts';
import { areaEqFig, crossFig } from './figs.ts';
import type { Part } from './part.ts';

/* ==== 項 ==== */

/** 1つの項。m は符号をのぞいた記法、v は符号をのぞいた値（文字の項なら、係数の値） */
interface Tm {
  id: string;
  s: 1 | -1;
  m: string;
  v: Rad;
  /** 文字（数だけの項は ''） */
  u: string;
  /** 文字の項の係数を、分子と分母に分けた記法。分母が無ければ D は ''、分子が1なら N は '' */
  N: string;
  D: string;
}
let seq = 0;
const nid = (): string => `eq${(++seq).toString(36)}`;
const valueOf = (s: string): Rad => new RootCalc(steps(), s, {}).value;
const flip = (t: Tm): Tm => ({ ...t, s: t.s > 0 ? -1 : 1 });
const signed = (t: Tm): Rad => (t.s < 0 ? rneg(t.v) : t.v);
const total = (a: readonly Tm[]): Rad => a.reduce<Rad>((s, t) => radd(s, signed(t)), []);
const fresh = (a: readonly Tm[]): Tm[] => a.map((t) => ({ ...t }));
/** 1つの項の値 → 逆数 */
const inverse = (v: Rad): Rad => [{ c: Q(v[0].c.d, v[0].c.n * v[0].n), n: v[0].n }];
const isOne = (v: Rad): boolean => v.length === 1 && v[0].n === 1 && v[0].c.n === 1 && v[0].c.d === 1;
/** 数の項を、1つの項の値から作る */
const numTm = (v: Rad, id: string = nid()): Tm => {
  const neg = v.length === 1 && v[0].c.n < 0,
    a = neg ? rneg(v) : v;
  return { id, s: neg ? -1 : 1, m: rMx(a), v: a, u: '', N: '', D: '' };
};
/** 値を、項に分ける */
const split = (v: Rad, id?: string): Tm[] => v.map((t, i) => numTm([t], i ? undefined : id));
/** 文字の項を、係数の値から作る */
const varTm = (v: Rad, u: string, id: string = nid()): Tm => {
  const neg = v[0].c.n < 0,
    a = neg ? rneg(v) : v,
    N = isOne(a) ? '' : rMx(a);
  return { id, s: neg ? -1 : 1, m: `${N}${u}`, v: a, u, N, D: '' };
};

/** 係数を読む（文字をちょうど1つふくむ式） */
function coef(e: E, name: string): { N: string; n: Rad; D: string; d: Rad } {
  const many = (): UserError => new UserError(`${name}に、文字を2回かけた項があります。x²＝8 のような方程式は、「二次方程式STEP」で解けます。ここでは √3x＝6 のように、1つの項の文字を1つにしてください`);
  switch (e.k) {
    case 'v':
      return { N: '', n: rq(1), D: '', d: rq(1) };
    case '(':
      if (e.e.k === '+') throw new UserError(`${name}は、かっこをはずした形で入れてください`);
      return coef(e.e, name);
    case '/': {
      if (varsOf(e.d).length) throw new UserError('文字が分母にある式は、まだあつかえません。分母に文字の無い式にしてください');
      if (e.n.k === '+') throw new UserError(`${name}は、分数の分子の項を1つにしてください`);
      const a = coef(e.n, name),
        d = rmul(a.d, toRad(e.d));
      if (!d.length) throw new UserError('0 でわることはできません。わる数を、0 でない数にしてください');
      return { N: a.N, n: a.n, D: a.D ? rMx(d) : eMx(e.d), d };
    }
    case '*': {
      if (e.a.some((t) => t.o === '/')) throw new UserError('わり算は、分数の形で入れてください');
      const xs = e.a.filter((t) => varsOf(t.e).length);
      if (xs.length > 1) throw many();
      const c = coef(xs[0].e, name);
      let n = c.n,
        d = c.d,
        typed = '';
      for (const t of e.a) {
        if (t === xs[0]) continue;
        if (t.e.k === '/' || (t.e.k === 'n' && t.e.f === 'f')) {
          const [a, b] = t.e.k === '/' ? [toRad(t.e.n), toRad(t.e.d)] : [rq(t.e.v.n), rq(t.e.v.d)];
          if (!b.length) throw new UserError('0 でわることはできません。わる数を、0 でない数にしてください');
          n = rmul(n, a);
          d = rmul(d, b);
          typed += '×';
        } else {
          n = rmul(n, toRad(t.e));
          typed += (t.o ? '×' : '') + eMx(t.e);
        }
      }
      /* 打ったとおりに書けるのは、2√3 のような形のとき。ほかは、計算した形で書く */
      return { N: isOne(n) ? '' : /^(\d+)?(√\{\d+\})?$/.test(typed) && !c.N ? typed : rMx(n), n, D: isOne(d) ? '' : c.D && req(d, c.d) ? c.D : rMx(d), d };
    }
    default:
      throw many();
  }
}
function termsOf(a: readonly EdNode[], name: string, letters: string): Tm[] {
  const e = rExpr(a, name, { root: true, vars: letters });
  const list = e.k === '+' ? e.a : [{ s: 1 as const, e }];
  return list
    .map((t): Tm => {
      const us = varsOf(t.e);
      if (us.length > 1) throw new UserError(`${name}に、文字どうしをかけた項があります。1つの項の文字は1つにしてください`);
      const m = eMx(t.e);
      if (!us.length) {
        if (/[()]/.test(m)) throw new UserError(`${name}は、かっこをはずした形で入れてください`);
        return { id: nid(), s: t.s, m, v: valueOf(m), u: '', N: '', D: '' };
      }
      const c = coef(t.e, name);
      if (!c.n.length) throw new UserError(`${name}の文字の係数は、0 でない数にしてください`);
      if (c.n.length > 1 || c.d.length > 1) throw new UserError(`${name}の文字の係数は、2√3 のように、項を1つにしてください`);
      return { id: nid(), s: t.s, m: c.D ? (/[×()]/.test(m) ? `[${c.N}${us[0]}/${c.D}]` : m) : `${c.N}${us[0]}`, v: rmul(c.n, inverse(c.d)), u: us[0], N: c.N, D: c.D };
    })
    .filter((t) => t.v.length);
}

/* ==== 項をならべた記法 ==== */

const LOOK = (u: string): string => (u === 'y' ? 'y' : u ? 'x' : 'c');
const sgn = (t: Tm, i: number): string => (t.s < 0 ? '-' : i ? '+' : '');
/** 札なし（文章・選択肢・なぜ？） */
const bareMx = (a: readonly Tm[]): string => a.map((t, i) => sgn(t, i) + t.m).join('') || '0';
/** 札つき（途中式の行） */
const cardMx = (a: readonly Tm[], inner: (t: Tm) => string = (t) => t.m, zero: string = 'eq0'): string => a.map((t, i) => `&${LOOK(t.u)}@${t.id}{${sgn(t, i)}${inner(t)}}`).join('') || `&c@${zero}{0}`;
const eqText = (L: readonly Tm[], R: readonly Tm[]): string => `${bareMx(L)}=${bareMx(R)}`;
const lineOfText = (s: string): Line => {
  const [l, r] = s.split('=');
  return eq(l, r);
};
const rightOf = (l: Line): M => (l as { R: M }).R;

/** 式の部品（M）の中にある、項の札の id。左から順に */
function cardIds(m: M): string[] {
  if (m.k === 't') return m.id ? [m.id] : [];
  return m.k === 'r' ? m.a.flatMap(cardIds) : [];
}
/** 式の中の、いちばんはじめの分数 */
function fracOf(m: M): { n: M; d: M } | null {
  if (m.k === 'f') return m;
  if (m.k === 't') return fracOf(m.a);
  if (m.k === 'r') for (const x of m.a) if (fracOf(x)) return fracOf(x);
  return null;
}
/** 左から順に、数か√のまとまり1つずつの id（√の中の数は、数えない） */
function partIds(m: M): string[] {
  if (m.k === 'r') return m.a.flatMap(partIds);
  if (m.k === 't') return partIds(m.a);
  return (m.k === 's' || m.k === 'q') && m.id ? [m.id] : [];
}

/* ==== 文字が1つの方程式 ==== */

interface OneOpt {
  quiz: boolean;
  /** 図をつけるか */
  fig?: boolean;
  /** 連立方程式の後半など、同じ「なぜ？」をくり返さないとき */
  brief?: boolean;
}

/** 文字が1つの方程式を解く手。はじめの行は first()（使う型が出す）、あとの行は run() */
class One {
  readonly root: Rad;
  /** 図が描けるか（たてが係数、よこが x の長方形。数がぜんぶ正で、項が少ないときだけ） */
  readonly draw: boolean = false;
  private L: Tm[];
  private R: Tm[];
  /** 文字が右辺だけにあって、まだ左右を入れかえていないか */
  private swap: boolean;
  /** 移項したあとの左辺・右辺と、左辺をまとめた項 */
  private readonly nl: Tm[];
  private readonly nr: Tm[];
  private readonly ax: Tm;
  /** 右辺をまとめる計算と、係数でわる計算（要らなければ null） */
  private readonly r1: RootCalc | null = null;
  private readonly r2: RootCalc | null = null;
  /** わったあとの行（はじめの形） */
  private readonly l2: Line | null = null;
  /** わる前の、右辺の記法 */
  private readonly rh: string;
  /** 係数の記法。わったときに分母へ動くように、分母の部品と同じ id をつけたもの */
  private readonly N2: string;
  private readonly b: Builder;
  private readonly u: string;
  private readonly o: OneOpt;

  constructor(b: Builder, u: string, L: Tm[], R: Tm[], o: OneOpt) {
    [this.b, this.u, this.L, this.R, this.o] = [b, u, L, R, o];
    this.swap = !L.some((t) => t.u) && R.some((t) => t.u);
    const [l, r] = this.swap ? [R, L] : [L, R];
    this.nl = [...l.filter((t) => t.u), ...r.filter((t) => t.u).map(flip)];
    this.nr = [...r.filter((t) => !t.u), ...l.filter((t) => !t.u).map(flip)];
    const a = total(this.nl);
    if (!a.length) throw new UserError(`${u} の項が消えて、答えが1つに決まりません。係数を変えてください`);
    if (a.length > 1) throw new UserError(`${u} の係数が ${plain(rMx(a))} となって、1つの項にまとまりません。√が同じ係数にしてください`);
    const ax = this.nl.length === 1 ? this.nl[0] : varTm(a, u, this.nl[0].id);
    this.ax = ax;
    const rhs = total(this.nr);
    this.root = rmul(rhs, inverse(a));
    this.draw = !!o.fig && this.drawable();
    this.N2 = ax.N;
    /* 右辺の √ の計算。項をまとめられるときと、わり算が無いのに √ の中が簡単でないとき */
    const bare = bareMx(this.nr);
    const loose = this.nr.length > 0 && ((this.nr.length > 1 && rhs.length < this.nr.length) || (!ax.N && !ax.D && ax.s > 0 && finalMx(bare) !== bare));
    if (loose) {
      this.r1 = new RootCalc(b, bareMx(this.nr), { quiz: o.quiz, line: (m) => eq(this.left([ax]), m), ...(this.draw ? { fig: (now: string) => this.figAt('calc', now) } : {}) });
      const ids = cardIds(rightOf(this.r1.line(true)));
      /* 移項で動く札と、計算の行の札に、同じ id をつける */
      if (ids.length === this.nr.length)
        this.nr.forEach((t, i) => {
          for (const x of [...this.L, ...this.R]) if (x.id === t.id) x.id = ids[i];
          t.id = ids[i];
        });
    }
    this.rh = loose ? finalMx(bareMx(this.nr)) : bareMx(this.nr);
    if (!rhs.length || (!ax.N && !ax.D)) return;
    /* 係数でわる計算を、先に作っておく（左辺の √2 と、分母にくる √2 に、同じ id をつけるため） */
    const back = ax.s < 0 ? (rhs.length > 1 ? (this.r1 ? rMx(rneg(rhs)) : bareMx(this.nr.map(flip))) : this.rh.startsWith('-') ? this.rh.slice(1) : `-${this.rh}`) : this.rh;
    const minus = rhs.length === 1 && back.startsWith('-'),
      body = minus ? back.slice(1) : back;
    const src = ax.D ? `${minus ? '-' : ''}${rhs.length > 1 ? `(${body})` : body}×${ax.N ? `[${ax.D}/${ax.N}]` : ax.D}` : `${minus ? '-' : ''}[${body}/${ax.N}]`;
    this.r2 = new RootCalc(b, src, { quiz: o.quiz, line: (m) => eq(`&${LOOK(u)}@${ax.id}{${u}}`, m), ...(this.draw ? { fig: (now: string) => this.figAt('div', now) } : {}) });
    this.l2 = this.r2.line(true);
    if (!ax.D) {
      const f = fracOf(rightOf(this.l2)),
        ids = f ? partIds(f.d) : [],
        parts = ax.N.match(/^\d+|√\{\d+\}/g) ?? [];
      if (ids.length === parts.length) this.N2 = parts.map((p, i) => `@${ids[i]}{${p}}`).join('');
    }
  }
  /** 左辺。係数の部品にも id をつけて書く */
  private left(a: readonly Tm[]): string {
    return cardMx(a, (t) => (t.id === this.ax.id && !t.D && a.length + this.nl.length < 4 && t.m === this.ax.m ? `${this.N2}${t.u}` : t.m));
  }
  /** はじめの行 */
  first(): Line {
    return eq(this.left(this.L), this.left(this.R));
  }
  firstFig(): Scene | null {
    return this.draw ? this.figAt('start', '') : null;
  }

  /* ---- 図 ---- */

  private drawable(): boolean {
    const { ax } = this;
    if (ax.D || this.nl.length > 1 || ax.s < 0) return false;
    const x = rnum(this.root),
      a = rnum(ax.v);
    if (x <= 0.2 || a < 0.9 || a / x > 14 || x / a > 14) return false;
    const [l, r] = this.swap ? [this.R, this.L] : [this.L, this.R];
    const k = l.filter((t) => !t.u);
    if (r.length !== 1 || r[0].u || r[0].s < 0 || r[0].v.length > 1 || k.length > 1) return false;
    const share = k.length ? rnum(k[0].v) / (a * x) : 0.5;
    return k.every((t) => t.v.length === 1) && share > 0.06 && share < 3;
  }
  /** いまの場面の図。start はじめ、move 移項したあと、calc 右辺の計算、div わったあと */
  private figAt(st: 'start' | 'move' | 'calc' | 'div', now: string): Scene {
    const [l, r] = this.swap ? [this.R, this.L] : [this.L, this.R];
    const k = [...l, ...r.slice(1)].find((t) => !t.u),
      base = { a: rnum(this.ax.v), x: rnum(this.root), A: this.ax.N, X: this.u, ax: this.ax.m };
    /* 長い式や、分数の中に分数がある式は、図には書かない */
    if (st === 'div') return areaEqFig({ ...base, X: mWidth(mx(now)) < 7 && !/\[[^\]]*\[/.test(now) ? now : this.u, B: this.rh });
    if (!k) return areaEqFig({ ...base, B: st === 'calc' ? now : r[0].m });
    const v = rnum(k.v);
    /* k は、はじめは左辺に、移項したあとは右辺に、反対の符号である */
    if (st === 'start') return areaEqFig({ ...base, B: r[0].m, s: { v, t: k.m, how: k.s < 0 ? 'in' : 'out' } });
    const [p, q] = this.nr;
    if (st === 'move') return areaEqFig({ ...base, B: q.s > 0 ? p.m : bareMx(this.nr), s: { v, t: q.m, how: q.s > 0 ? 'join' : 'gone' } });
    /* 右辺がまだ2つの項なら、図も2つに分けておく */
    const two = /^([^()+\-]+)\+([^()+\-]+)$/.exec(now);
    return q.s > 0 && two ? areaEqFig({ ...base, B: two[1], s: { v, t: two[2], how: 'join' } }) : areaEqFig({ ...base, B: now });
  }

  /* ---- 解く ---- */

  run(): Rad {
    const { b, u, ax } = this;
    if (this.swap) {
      const p = eqText(this.L, this.R);
      [this.L, this.R] = [this.R, this.L];
      this.swap = false;
      b.add(this.first(), {
        label: '左右を入れかえる',
        goal: `${u} のある辺を、左にする`,
        desc: '等式は、左右を入れかえても成り立つ',
        why: why('左右を入れかえてもいいの？', '$A=B$ ならば $B=A$。等しいものは、どちらから見ても等しい。', [{ lines: [lineOfText(p), lineOfText(eqText(this.L, this.R))] }]),
      });
    }
    this.move();
    if (this.nl.length > 1) this.gather();
    this.r1?.run();
    if (ax.N || ax.D) this.divide();
    else if (ax.s < 0)
      b.add(eq(`&${LOOK(u)}@${ax.id}{${u}}`, cardMx(split(this.root))), {
        label: '両辺の符号を変える',
        goal: `${u} の係数を 1 にする`,
        desc: '両辺に $-1$ をかける',
        why: why('符号を変えても、いいの？', '両辺に同じ数をかけても、**等しいまま**。$-1$ をかけると、両辺の符号が変わる。', [{ lines: [lineOfText(`-${u}=${this.rh}`), eq(u, rMx(this.root))] }]),
      });
    return this.root;
  }
  /** 移項する */
  private move(): void {
    const { b, u, o } = this;
    const cL = this.L.filter((t) => !t.u),
      xR = this.R.filter((t) => t.u),
      go = [...cL, ...xR];
    if (!go.length) return;
    const t0 = go[0],
      f0 = flip(t0),
      add = `${f0.s < 0 ? '-' : '+'}${f0.m}`,
      own = `${t0.s < 0 ? '-' : ''}${t0.m}`,
      from = t0.u ? '右辺' : '左辺';
    const stay = this.R.filter((t) => !t.u);
    const roots = this.nr.map((t) => /^√\{(\d+)\}$/.exec(t.m)?.[1]);
    b.add(eq(this.left(this.nl), this.r1 ? rightOf(this.r1.line(true)) : cardMx(this.nr)), {
      label: '移項する',
      goal: `${u} の項を左辺に、数の項を右辺に集める`,
      desc: `${go.map((t) => `$${t.s < 0 ? '-' : ''}${t.m}$ を${t.u ? '左辺' : '右辺'}へ`).join('、')}。＝ をこえると、符号が変わる`,
      over: go.map((t) => t.id),
      merge: {},
      ...(this.draw ? { fig: this.figAt('move', '') } : {}),
      ...(o.brief
        ? {}
        : {
            why: why('√のある項も、移項できるの？', '√の数も、ふつうの数と同じ。両辺に**同じ数をたしても**、等式は成り立つ。', [
              { lines: eq(`${bareMx(this.L)}#e{${add}}`, `${bareMx(this.R)}#e{${add}}`), note: `両辺に $${add}$ をたすと、${from}の $${own}$ が消える` },
              { text: `だから、$${own}$ が ＝ をこえて、$${add}$ になったように見える。` },
            ]),
          }),
      ...(o.quiz
        ? {
            quiz: choose(
              '移項すると、どれ？',
              `$${eqText(this.nl, this.nr)}$`,
              [
                [`$${eqText([...this.L.filter((t) => t.u), ...xR], [...stay, ...cL])}$`, '＝ をこえた項は、符号が変わるよ'],
                this.nr.length > 1 && roots.every(Boolean) ? [`$${bareMx(this.nl)}=√{${roots.reduce((s, n) => s + Number(n), 0)}}$`, '√の中の数を、たしてはいけないよ'] : null,
                /* 右辺にもとからあった項の符号まで、変えてしまう（10+y=8 → y=10−8） */
                stay.length && cL.length ? [`$${eqText(this.nl, this.nr.map(flip))}$`, '右辺にはじめからある項の符号は、そのままだよ'] : null,
                this.ax.N && cL.length && !xR.length ? [`$${u}=${bareMx(this.nr)}-${this.ax.N}$`, `$${this.ax.N}$ は、$${u}$ にかけ算でついている。移項では動かせないよ`] : null,
              ],
              undefined,
              sameEq,
            ),
          }
        : {}),
    });
    [this.L, this.R] = [this.nl, this.nr];
  }
  /** 文字の項を1つにまとめる */
  private gather(): void {
    const { b, u, ax } = this;
    const src = bareMx(this.nl),
      cs = this.nl.map((t, i) => `${sgn(t, i)}${t.N || '1'}`).join('');
    b.add(eq(this.left([ax]), this.r1 ? rightOf(this.r1.line(true)) : cardMx(this.nr)), {
      label: `${u} の項をまとめる`,
      goal: `${u} の項を、1つにまとめる`,
      desc: `$${src}=${bareMx([ax])}$`,
      merge: { [ax.id]: this.nl.map((t) => t.id) },
      why: why(`$${u}$ の項は、どうまとめるの？`, `$${u}$ の前の数（係数）どうしを計算する。**√が同じなら、まとめられる**。`, [{ lines: [calc0(src), calc(`(${cs})${u}`), calc(bareMx([ax]))], note: '√が同じ項をまとめるときと、同じやり方' }]),
      ...(this.o.quiz
        ? {
            quiz: choose(`$${src}$ をまとめると？`, `$${bareMx([ax])}$`, [
              [`$${this.nl.reduce((s, t) => s + t.s * (Number(/^\d+/.exec(t.N)?.[0] ?? 1) || 1), 0)}${u}$`, '√も、係数の一部。√は消えないよ'],
              ...this.mixUp(ax),
              [`$${bareMx([varTm(rneg(signed(ax)), u)])}$`, '符号が、反対になっているよ'],
            ]),
          }
        : {}),
    });
  }
  /** 項をまとめるときの、よくあるまちがい：− を見おとす、√2x を 1√2x と見ない */
  private mixUp(ax: Tm): [string, string][] {
    const vs = this.nl.map(signed),
      n = ax.v[0].n;
    if (vs.some((v) => v.length !== 1 || v[0].n !== n)) return [];
    const cs = vs.map((v) => v[0].c),
      one = cs.find((c) => Math.abs(c.n) === 1 && c.d === 1);
    const put = (c: Rat): string => `$${bareMx([varTm([{ c, n }], this.u)])}$`;
    const out: [string, string][] = [];
    if (cs.some((c) => c.n < 0) && cs.some((c) => c.n > 0)) out.push([put(cs.reduce((s, c) => qadd(s, qabs(c)), Q(0))), '$-$ の項は、ひき算だよ']);
    const k = one ? qadd(signed(ax)[0].c, qneg(one)) : null;
    if (k && k.n) out.push([put(k), `$${surdMx(1, n) === '1' ? '' : surdMx(1, n)}${this.u}$ の、外の数は $1$ だよ`]);
    return out;
  }
  /** 係数でわる（係数が分数なら、逆数をかける） */
  private divide(): void {
    const { b, u, o, ax, r2, l2, rh } = this;
    const at = `${ax.s < 0 ? '-' : ''}${ax.N}`,
      paren = at.startsWith('-') ? `(${at})` : at;
    if (!r2 || !l2) {
      /* 右辺が 0 */
      b.add(eq(`&${LOOK(u)}@${ax.id}{${u}}`, '&c@eq0{0}'), {
        label: '両辺を係数でわる',
        goal: `${u} の係数を 1 にする`,
        desc: '0 を、0 でない数でわっても 0',
        why: why('0 をわると、どうなるの？', '0 を、0 でない数でわると、**答えは 0**。', [{ lines: calc0(`0÷${paren || ax.D}=0`) }]),
        ...(o.quiz && ax.N ? { quiz: choose(`$${bareMx([ax])}=0$ のとき、$${u}$ はいくつ？`, `$${u}=0$`, [[`$${u}=${at}$`, `$${paren}×${ax.s < 0 ? `(${at})` : at}$ は、$0$ にはならないよ`], ['答えは無い', '0 を、0 でない数でわることはできるよ'], [`$${u}=${at.startsWith('-') ? at.slice(1) : `-${at}`}$`, 'かけ算の答えが 0 になるのは、どんなときかな']]) } : {}),
      });
      return;
    }
    const inv = `${ax.s < 0 ? '-' : ''}${ax.N ? `[${ax.D}/${ax.N}]` : ax.D}`,
      inv2 = inv.startsWith('-') ? `(${inv})` : inv;
    const f = fracOf(rightOf(l2));
    /* 右辺の数は分子へ、左辺の係数は ＝ の下をくぐって分母へ動く */
    const right = leafIds([this.r1 ? mx(this.r1.mx()) : mx(cardMx(this.nr))]);
    const top = f && !ax.D ? leafIds([f.n]) : [];
    b.add(l2, {
      label: ax.D ? '逆数をかける' : `両辺を ${plain(at)} でわる`,
      goal: `${u} の係数を 1 にする`,
      desc: ax.D ? `両辺に $${inv}$ をかけると、左辺は $${u}$ だけになる` : `$${bareMx([ax])}$ は $${paren}×${u}$ だから、$${at}$ でわると $${u}$ だけになる`,
      ...(f && !ax.D && this.N2 !== ax.N ? { under: leafIds([f.d]) } : {}),
      merge: top.length && right.length ? { [top[0]]: right } : {},
      ...(this.draw ? { fig: this.figAt('div', `[${rh}/${ax.N}]`) } : {}),
      why: ax.D
        ? why('どうして、逆数をかけるの？', '**かけると 1 になる数**を、逆数という。係数が 1 になれば、文字だけが残る。', [
            { lines: calc0(`${ax.N ? `[${ax.N}/${ax.D}]×[${ax.D}/${ax.N}]` : `[1/${ax.D}]×${ax.D}`}=1`), note: '約分すると、1 になる' },
            { lines: eq(`${bareMx([ax])}#e{×${inv2}}`, `${rh}#e{×${inv2}}`), note: '両辺に同じ数をかけても、等しいまま' },
          ])
        : why(
            /√/.test(ax.N) ? '√の数で、わってもいいの？' : 'なぜ、係数でわるの？',
            `${/√/.test(ax.N) ? '√の数も、ふつうの数と同じ。' : ''}両辺を**同じ数でわっても、等しいまま**。`,
            [{ lines: eq(`[${bareMx([ax])}/${at}]`, `[${rh}/${at}]`), note: `左辺は約分されて、$${u}$ だけになる` }, ...(this.draw ? [{ text: '図では、**面積 ÷ たて ＝ よこ**。よこの長さが、求める数。' }] : [])],
            /√/.test(ax.N) ? `$${ax.m}$ は、$${ax.N}+${u}$ ではない。$${ax.N}$ をひいても、$${u}$ だけにはならないよ。` : undefined,
          ),
      ...(o.quiz && ax.D
        ? {
            quiz: choose(`$${u}$ だけにするには、どうする？`, `両辺に $${inv}$ をかける`, [
              ax.N ? [`両辺に $${ax.s < 0 ? '-' : ''}[${ax.N}/${ax.D}]$ をかける`, `同じ数をかけても、係数は 1 にならないよ`] : [`両辺を $${ax.D}$ でわる`, `$${ax.D}$ でわると、分母がもっと大きくなってしまうよ`],
              [`両辺から $${ax.N || ax.D}$ をひく`, 'かけ算やわり算でついている数は、ひいても消えないよ'],
              ax.N ? [`両辺に $${ax.D}$ だけをかける`, `$${ax.N}${u}$ が残って、$${u}$ だけにはならないよ`] : [`左辺だけに $${ax.D}$ をかける`, '両辺に、同じことをするよ'],
            ]),
          }
        : {}),
      ...(o.quiz && !ax.D
        ? {
            quiz: choose(`$${u}$ だけにするには、どうする？`, `両辺を $${at}$ でわる`, [
              [`両辺から $${at}$ をひく`, `$${bareMx([ax])}$ は、かけ算。ひいても、$${ax.N}$ は消えないよ`],
              /√/.test(ax.N) ? [`両辺に $${at}$ をかける`, `かけると、$${u}$ の係数は $${rMx(rmul(ax.v, ax.v))}$ になってしまうよ`] : null,
              /^√/.test(ax.N) ? [`両辺を $${ax.N.slice(2, -1)}$ でわる`, `$${u}$ の係数は $${ax.N}$。$${ax.N.slice(2, -1)}$ とは、ちがう数だよ`] : [`右辺だけを $${at}$ でわる`, '両辺に、同じことをするよ'],
            ]),
          }
        : {}),
    });
    r2.run();
  }
}
/** 方程式の選択肢どうしが、同じ式か（左辺が同じで、右辺の値も同じか） */
const sameEq = (a: string, b: string): boolean => {
  const [p, q] = [a, b].map((s) => s.replace(/\$/g, '').split('='));
  return p.length === 2 && q.length === 2 && p[0] === q[0] && sameRoot(p[1], q[1]);
};

/** 答えを、もとの式に入れて確かめる文 */
function checkOf(L: readonly Tm[], R: readonly Tm[], at: Record<string, Rad>, name: string = 'もとの式'): string {
  const show = (a: readonly Tm[]): string => {
    const s = a
      .map((t, i) => {
        if (!t.u) return sgn(t, i) + t.m;
        const xs = rMx(at[t.u]),
          c = t.D ? `[${t.N || '1'}/${t.D}]` : t.N,
          w = at[t.u].length > 1 || (xs.startsWith('-') && (c || i || t.s < 0)) ? `(${xs})` : xs;
        return sgn(t, i) + (c ? `${c}×${w}` : w);
      })
      .join('');
    const v = rMx(a.reduce<Rad>((q, t) => radd(q, t.u ? rmul(signed(t), at[t.u]) : signed(t)), []));
    return !s || s === v ? `$${v}$` : `$${s}=${v}$`;
  };
  return `${name}に入れると、左辺は ${show(L)}、右辺は ${show(R)}。等しい！`;
}

/* ==== eq：√のある方程式 ==== */

interface Eq {
  L: Tm[];
  R: Tm[];
}
const sizeOk = (v: Rad, c: number = 999, n: number = 2000): boolean => v.every((t) => Math.abs(t.c.n) <= c && t.c.d <= 200 && t.n <= n);

export const eqn: Part<Eq> = {
  kind: {
    k: 'eq',
    name: '√のある方程式',
    group: '式の値・方程式',
    sub: '√3x＝6',
    form: '方程式を解く\n{0}',
    f: [{ name: '方程式', keys: ['x', 'root', '='], ops: '+-', size: 'full' }],
    ex: [vals('eq', ['√3x=6']), vals('eq', ['√2x-√6=√{24}']), vals('eq', ['2√3x+3=15']), vals('eq', ['x-√8=√{50}']), vals('eq', ['3√2x-4=√2x'])],
  },
  make: (t, lv) => makeEq(t, lv),
  read(v) {
    const [a, b] = rSides(v.f[0], '方程式');
    const L = termsOf(a, '左辺', 'x'),
      R = termsOf(b, '右辺', 'x');
    if (![...L, ...R].some((t) => t.u)) throw new UserError('方程式に、文字 x を入れてください');
    if (L.length > 3 || R.length > 3) throw new UserError('方程式の項が多すぎます。左辺も右辺も、3つまでにしてください');
    if (Math.max(mWidth(mx(bareMx(L))), mWidth(mx(bareMx(R)))) > 9.5) throw new UserError('方程式が長すぎます。もう少し短い式にしてください');
    if (![...L, ...R].every((t) => sizeOk(t.v))) throw new UserError('方程式の数が大きすぎます。もう少し小さい数にしてください');
    const bareX = (a: Tm[], c: Tm[]): boolean => a.length === 1 && a[0].m === 'x' && a[0].s > 0 && c.length <= 1 && c.every((t) => !t.u && rMx(t.v) === t.m);
    if (bareX(L, R) || bareX(R, L)) throw new UserError('もう解けている式です。√3x＝6 のような式を入れてください');
    /* 読めるだけでなく、最後まで解けるかも、ここで確かめる */
    const b2 = steps(),
      one = new One(b2, 'x', fresh(L), fresh(R), { quiz: false });
    b2.start(one.first());
    const x = one.run();
    if (!sizeOk(x, 300)) throw new UserError('答えの数が大きくなりすぎます。もう少し小さい数にしてください');
    if (b2.done({ answer: '' }).S.length > 26) throw new UserError('途中の式が長くなりすぎます。もう少し短い式にしてください');
    return { L, R };
  },
  text: (p) => `方程式 ${plain(bareMx(p.L))}＝${plain(bareMx(p.R))} を解く`,
  ask: (p) => ({ text: '次の方程式を解く。', lines: [eq(bareMx(p.L), bareMx(p.R))] }),
  start: () => 'x だけを左に残して、x の値を求める',
  solve(p) {
    const b = steps();
    const one = new One(b, 'x', fresh(p.L), fresh(p.R), { quiz: true, fig: true });
    const f = one.firstFig(),
      x = [...p.L, ...p.R].find((t) => t.u)!;
    b.start(one.first(), {
      label: '問題の式',
      desc: !p.L.some((t) => t.u) && p.R.length === 1 && !x.N && !x.D && x.s > 0 ? '$x$ を左にして、反対がわの数を計算する' : x.D ? '$x$ に、どんな数がかかっているかを見る' : x.N ? `$x$ の前の $${x.N}$ が、$x$ にかかっている数（係数）` : p.L.length + p.R.length > 2 || p.L.every((t) => !t.u) ? '数の項を右辺に集めると、$x$ だけが残る' : '右辺の√を、もっと簡単な形にできる',
      goal: this.start(p),
      ...(f ? { fig: f } : {}),
    });
    const v = one.run();
    /* 数だけの、とても短い方程式（x＝−9/9 など）でも、「やってみる」の問いを1つは出す */
    if (!b.asked) b.ask(choose('$x$ の値は、どれ？', `$x=${rMx(v)}$`, [[`$x=${rMx(rneg(v)) || '1'}$`, '符号が、反対になっているよ'], [`$x=${rMx(rmul(v, rq(2))) || '2'}$`, 'もう一度、計算してみよう']], undefined, sameEq));
    return b.done({ answer: `$x=${rMx(v)}$`, check: checkOf(p.L, p.R, { x: v }), doneGoal: '方程式が解けた！' });
  },
};

function makeEq(t: Tools, lv: number): ReturnType<typeof vals> {
  return until(() => {
    const n = t.pick([2, 3, 5, 6, 7]),
      f = t.rng();
    if (lv <= 2) {
      /* √3x＝6、2√3x＝12、√3x＝√15 */
      if (f < 0.5) return vals('eq', [`√{${n}}x=${n * t.ri(1, 6)}`]);
      if (f < 0.72) {
        const c = t.ri(2, 4);
        return vals('eq', [`${c}√{${n}}x=${c * n * t.ri(1, 3)}`]);
      }
      const m = t.pick([10, 12, 14, 15, 18, 20, 21, 24, 27, 28, 30, 32, 40, 45, 50]);
      return m % n ? null : vals('eq', [`√{${n}}x=√{${m}}`]);
    }
    if (f < 0.3) {
      /* x−√8＝√50 */
      const m = t.pick([2, 3, 5]),
        a = t.ri(1, 4),
        c = t.ri(2, 5);
      return a === c ? null : vals('eq', [`x${t.chance(0.6) ? '-' : '+'}√{${a * a * m}}=√{${c * c * m}}`]);
    }
    if (f < 0.62) {
      /* √2x−√6＝√24（x は k√3） */
      const n2 = t.pick([2, 3, 5]),
        m = t.pick([2, 3, 5].filter((k) => k !== n2)),
        k = t.ri(2, 4),
        a = t.ri(1, 2),
        plus = t.chance(0.4),
        c = plus ? k + a : k - a;
      return c <= 0 || c * c * n2 * m > 200 ? null : vals('eq', [`√{${n2}}x${plus ? '+' : '-'}√{${a * a * n2 * m}}=√{${c * c * n2 * m}}`]);
    }
    /* √3x＋2＝8 */
    const k = t.ri(1, 4),
      c = t.nz(-7, 9),
      q = n * k + c;
    return q <= 0 ? null : vals('eq', [`√{${n}}x${c < 0 ? '-' : '+'}${Math.abs(c)}=${q}`]);
  });
}

/* ==== sim：√のある連立方程式 ==== */

/** 1つの式。x の項、y の項、右辺の数の項 */
interface Row {
  x: Tm;
  y: Tm;
  c: Tm[];
}
interface Sim {
  E: Row[];
}
const TAG = ['①', '②'];
/** 右辺が 0 の式が2つならぶこともあるので、0 の札の id は、x の項の id から作る */
const rowLine = (r: Row, tag: string): Line => eq(cardMx([r.x, r.y]), cardMx(r.c, undefined, `${r.x.id}z`), '=', { tag });
const rowText = (r: Row): string => eqText([r.x, r.y], r.c);
/** 項を m 倍する（計算した形で書く） */
const times = (t: Tm, m: Rad): Tm => (t.u ? varTm(rmul(signed(t), m), t.u, t.id) : numTm(rmul(signed(t), m), t.id));
/** 1つの項どうしの、大きさの比 a/b */
const ratio = (a: Rad, b: Rad): Rad => {
  const q = rmul(a, inverse(b));
  return q[0].c.n < 0 ? rneg(q) : q;
};

/** 消す文字と、それぞれの式にかける数 */
interface Way {
  out: 'x' | 'y';
  m: [Rad, Rad];
  cost: number;
}
/** いちばん手の少ない消し方。√がまとまらなくて消したあとの式が作れないときは null */
function wayOf(E: readonly Row[]): Way | null {
  const one = rq(1),
    ways: Way[] = [];
  for (const out of ['y', 'x'] as const) {
    const p = E[0][out].v,
      q = E[1][out].v,
      r = ratio(q, p),
      s = ratio(p, q);
    const w: Way = isOne(r) ? { out, m: [one, one], cost: 0 } : r[0].c.d === 1 ? { out, m: [r, one], cost: r[0].n === 1 ? 1 : 1.4 } : s[0].c.d === 1 ? { out, m: [one, s], cost: s[0].n === 1 ? 1 : 1.4 } : { out, m: [q, p], cost: 3 };
    const keep = out === 'x' ? 'y' : 'x',
      same = E[0][out].s === E[1][out].s;
    const [a, b] = E.map((e, i) => rmul(signed(e[keep]), w.m[i]));
    if (radd(a, same ? rneg(b) : b).length === 1) ways.push({ ...w, cost: w.cost + (same ? 0.5 : 0) });
  }
  return ways.sort((a, b) => a.cost - b.cost)[0] ?? null;
}

export const sim: Part<Sim> = {
  kind: {
    k: 'sim',
    name: '√のある連立方程式',
    group: '式の値・方程式',
    sub: '√2x＋y＝5、x−√2y＝√2',
    form: '連立方程式を解く\n① {0}\n② {1}',
    f: [
      { name: '①の式', keys: ['x', 'y', 'root', '='], ops: '+-', size: 'full' },
      { name: '②の式', keys: ['x', 'y', 'root', '='], ops: '+-', size: 'full' },
    ],
    ex: [vals('sim', ['√2x+y=5', 'x-√2y=√2']), vals('sim', ['√3x+y=7', '√3x-y=5']), vals('sim', ['x+√5y=4√5', '√5x-y=8']), vals('sim', ['√2x+√3y=12', '√3x-√2y=√6'])],
  },
  make: (t) => makeSim(t),
  read(v) {
    const E = v.f.map((a, i): Row => {
      const [l, r] = rSides(a, `${TAG[i]}の式`);
      const L = termsOf(l, `${TAG[i]}の左辺`, 'xy'),
        R = termsOf(r, `${TAG[i]}の右辺`, 'xy');
      const x = L.filter((t) => t.u === 'x'),
        y = L.filter((t) => t.u === 'y');
      if (x.length !== 1 || y.length !== 1 || L.length !== 2 || R.some((t) => t.u)) throw new UserError(`${TAG[i]}は、√2x＋y＝5 のように、左辺を x の項と y の項、右辺を数にしてください`);
      if (L.some((t) => t.D)) throw new UserError('係数が分数の連立方程式は、まだあつかえません。両辺を何倍かして、分数をなくした形で入れてください');
      if (R.length > 2) throw new UserError(`${TAG[i]}の右辺の項は、2つまでにしてください`);
      if (![...L, ...R].every((t) => sizeOk(t.v, 60, 200))) throw new UserError(`${TAG[i]}の数が大きすぎます。もう少し小さい数にしてください`);
      if (Math.max(mWidth(mx(bareMx(L))), mWidth(mx(bareMx(R)))) > 8) throw new UserError(`${TAG[i]}の式が長すぎます。もう少し短い式にしてください`);
      return { x: x[0], y: y[0], c: R };
    });
    const det = radd(rmul(signed(E[0].x), signed(E[1].y)), rneg(rmul(signed(E[1].x), signed(E[0].y))));
    if (!det.length) throw new UserError('この2つの式では、答えが1組に決まりません。係数を変えてください');
    if (!wayOf(E)) throw new UserError('この組の係数は、√がまとまらないので、まだあつかえません。√2x＋y＝5 と x−√2y＝√2 のような組にしてください');
    const p = { E },
      s = simSolve(p, false);
    if (s.sol.S.length > 30 || !Object.values(s.at).every((q) => sizeOk(q, 200) && q.length <= 2)) throw new UserError('途中の計算が長くなりすぎます。もう少し小さい数にしてください');
    return p;
  },
  text: (p) => `連立方程式 ${p.E.map((e) => plain(rowText(e)).replace(' = ', '＝')).join('、')}`,
  ask: (p) => ({ text: '次の連立方程式を解く。', lines: p.E.map((e, i) => eq(bareMx([e.x, e.y]), bareMx(e.c), '=', { tag: TAG[i] })) }),
  start: () => '文字を1つ消して、1つの文字だけの式にする',
  /* 図は、答えが分からないと描けない。先に1度解いて、図を作ってから、もう1度解く */
  solve(p) {
    const r = simSolve(p, false);
    return simSolve(p, true, crossOf(p, r.at, r.keep)).sol;
  },
};

function simSolve(p: Sim, quiz: boolean, figs: readonly [Scene, Scene, Scene] | null = null): { sol: KitSolution; at: Record<string, Rad>; keep: 'x' | 'y' } {
  const b = steps();
  const E = p.E.map((e): Row => ({ x: { ...e.x }, y: { ...e.y }, c: fresh(e.c) }));
  const { out, m } = wayOf(E)!,
    keep = out === 'x' ? 'y' : 'x';
  const tags = [...TAG];
  const both = (a: readonly Row[]): Line[] => a.map((r, i) => rowLine(r, tags[i]));
  b.start(both(E), {
    label: '問題の式',
    desc: `$${out}$ の係数に注目。大きさがそろえば、$${out}$ を消せる`,
    goal: '文字を1つ消して、1つの文字だけの式にする',
    ...(figs
      ? {
          fig: figs[0],
          why: why('図の2本の直線は、何？', '①に合う $x$ と $y$ の組を、点にしてならべると、直線になる。**2本の交わる点**が、①にも②にも合う答え。', [
            { text: '「？」の点の $x$ と $y$ が、この連立方程式の答え。' },
            { text: '√のつく値は、目もりからは、ぴったり読みとれない。だから、**計算で求める**。' },
          ]),
        }
      : {}),
  });
  /* 1) 係数の大きさをそろえる */
  let now = E;
  m.forEach((k, i) => {
    if (isOne(k)) return;
    const ks = rMx(k),
      r = now[i],
      tag = tags[i];
    const mark = (t: Tm, z: number): string => `&${LOOK(t.u)}@${t.id}{${sgn(t, z)}${t.m}#e{×${ks}}}`;
    const next: Row = { x: times(r.x, k), y: times(r.y, k), c: r.c.map((t) => times(t, k)) };
    const label = `${tag}を ${plain(ks)} 倍する`,
      desc = `${tag}の、どの項にも $${ks}$ をかける`;
    b.group({
      label,
      goal: `${out} の係数の大きさを、そろえる`,
      desc,
      ...(quiz
        ? {
            quiz: [
              ...choose(`$${out}$ の係数をそろえるには、どうする？`, `${tag}の両辺を $${ks}$ 倍する`, [
                ['そのまま、2つの式をたす', `$${bareMx([now[0][out]])}$ と $${bareMx([now[1][out]])}$ は、大きさがちがう。たしても消えないよ`],
                k[0].n > 1 ? [`${tag}の両辺を $${k[0].n}$ 倍する`, `$${out}$ の係数が $${rMx(rmul(r[out].v, rq(k[0].n)))}$ になって、そろわないよ`] : null,
                [`${tag}の $${out}$ の項だけを $${ks}$ 倍する`, '1つの項だけを変えると、式の意味が変わってしまうよ'],
              ]),
              ...choose(`${tag}を $${ks}$ 倍すると、どれ？`, `$${rowText(next)}$`, [
                [`$${eqText([next.x, next.y], r.c)}$`, '右辺にも、かけるのを忘れないように'],
                [`$${eqText([next.x, r.y], next.c)}$`, '$y$ の項にも、かけるよ'],
                [`$${eqText([r.x, next.y], next.c)}$`, '$x$ の項にも、かけるよ'],
              ]),
            ],
          }
        : {}),
    });
    b.step(
      now.map((q, j) => (j === i ? eq(mark(r.x, 0) + mark(r.y, 1), r.c.map(mark).join('') || `&c@${r.x.id}z{0}`, '=', { tag: tags[j] }) : rowLine(q, tags[j]))),
      { label, desc, merge: {} },
    );
    now = now.map((q, j) => (j === i ? next : q));
    tags[i] = `${tag}′`;
    b.step(both(now), {
      label: '1つずつ、かけ算をする',
      desc: [r.x, r.y, ...r.c].map((t) => `$${t.u ? t.N || '1' : t.m}×${ks}=${rMx(rmul(t.v, k))}$`).join('、'),
      merge: {},
      why: why('どうして、全部の項にかけるの？', '両辺を**まるごと**何倍かしても、等しいまま。かっこの前の数は、中のすべての項にかかる。', [{ lines: [eq(`(${bareMx([r.x, r.y])})×${ks}`, r.c.length > 1 ? `(${bareMx(r.c)})×${ks}` : `${bareMx(r.c)}×${ks}`), lineOfText(rowText(next))] }, ...(figs ? [{ text: '図の直線は、動かない。何倍しても、**同じ直線を表す式**だから。' }] : [])], `$${bareMx([r[keep]])}$ や、右辺の $${bareMx(r.c)}$ に、かけ忘れないように。`),
    });
  });
  /* 2) たす・ひく */
  const [p1, p2] = now,
    same = p1[out].s === p2[out].s,
    op = same ? '-' : '+',
    word = same ? 'ひく' : 'たす';
  const comb = (a: Rad, c: Rad): Rad => radd(a, same ? rneg(c) : c);
  const cv = comb(total(p1.c), total(p2.c));
  const kt = varTm(comb(signed(p1[keep]), signed(p2[keep])), keep),
    ct = split(cv),
    cId = nid();
  const wrap = (a: readonly Tm[]): string => (a.length > 1 || a[0]?.s < 0 ? `(${bareMx(a)})` : bareMx(a));
  const outs = `${bareMx([p1[out]])}${op}${wrap([p2[out]])}`,
    ks2 = `${bareMx([p1[keep]])}${op}${wrap([p2[keep]])}`,
    cs2 = `${bareMx(p1.c)}${op}${wrap(p2.c)}`;
  const o1 = new One(b, keep, [kt], ct, { quiz });
  const wrongC = same ? radd(total(p1.c), total(p2.c)) : radd(total(p1.c), rneg(total(p2.c)));
  b.group({
    label: `2つの式を${word}`,
    goal: `${out} を消して、${keep} だけの式にする`,
    desc: `$${out}$ の項は、${same ? '符号も大きさも同じ。ひくと消える' : '符号が反対で、大きさが同じ。たすと消える'}`,
    ...(quiz
      ? {
          quiz: choose(`左辺どうし、右辺どうしを${word}と？`, `$${eqText([kt], ct)}$`, [
            wrongC.length ? [`$${bareMx([kt])}=${rMx(wrongC)}$`, `右辺どうしも、${word}よ`] : null,
            cv.length === 1 && cv[0].n > 1 && cv[0].c.d === 1 ? [`$${bareMx([kt])}=${cv[0].c.n < 0 ? '-' : ''}${surdMx(Math.abs(cv[0].c.n), cv[0].n * 2)}$`, '√の中の数は、たさないよ'] : null,
            [`$${eqText(keep === 'x' ? [kt, times(p1[out], rq(2))] : [times(p1[out], rq(2)), kt], ct)}$`, `$${out}$ の項は、${word}と $0$ になるよ`],
          ]),
        }
      : {}),
  });
  b.step([...both(now), eq(`&${LOOK(keep)}@${kt.id}{${ks2}}`, `&c@${cId}{${cs2}}`)], {
    label: `左辺どうし、右辺どうしを${word}`,
    desc: `$${outs}=0$ で、$${out}$ が消える`,
    merge: { [kt.id]: [p1[keep].id, p2[keep].id], [cId]: [...p1.c, ...p2.c].map((t) => t.id) },
    why: why(`どうして、$${out}$ が消えるの？`, same ? '同じ項どうしは、**ひくと 0** になる。' : '符号だけがちがう項は、**たすと 0** になる。', [
      { lines: calc0(`${outs}=0`), note: `$${out}$ がどんな数でも、かならず $0$ になる` },
      { text: `${tags[0]}も${tags[1]}も、「左辺＝右辺」。だから、左辺どうし・右辺どうしを${word}と、また等しくなる。` },
    ]),
  });
  const last = o1.first();
  b.step([...both(now), last], {
    label: '計算する',
    desc: `$${ks2}=${bareMx([kt])}$、$${cs2}=${bareMx(ct)}$`,
    merge: { [leafIds([rightOf(last)])[0]]: [cId] },
  });
  /* 3) 1つめの文字の値 */
  const kv = o1.run();
  /** はじめに求めた値が出た行の番号 */
  const n1 = b.done({ answer: '' }).S.length - 1;
  if (kv.length > 1) throw new UserError('途中の値の項が2つになる組は、まだあつかえません。右辺の数を変えてください');
  /* 4) もう1つの文字の値 */
  const load = (t: Tm): number => (t.N ? (t.N.includes('√') ? 2 : 1) : 0);
  const j = load(E[1][out]) < load(E[0][out]) ? 1 : 0;
  const { [keep]: kt2, [out]: rest, c } = E[j],
    tag = TAG[j],
    xs = kv.length ? rMx(kv) : '0',
    K = kt2.id,
    lead = keep === 'x';
  const src = `${kt2.s < 0 ? '-' : ''}${kt2.N ? `${kt2.N}×` : ''}${xs.startsWith('-') && (kt2.N || kt2.s < 0) ? `(${xs})` : xs}`;
  const pv = rmul(signed(kt2), kv);
  /** 入れた数の項を札にして、残りの文字の項とならべる */
  const join = (s: string): string => {
    const g = /^(?:@\w+\{-\}|-)(.*)$/.exec(s),
      card = `&c@${K}{${g ? '-' : lead ? '' : '+'}${g ? g[1] : s}}`,
      other = `&${LOOK(out)}@${rest.id}{${rest.s < 0 ? '-' : lead ? '+' : ''}${rest.m}}`;
    return lead ? card + other : other + card;
  };
  const bare = (v: Rad): string => (v.length ? bareMx(lead ? [numTm(v), rest] : [rest, numTm(v)]) : bareMx([rest]));
  const R = cardMx(c);
  const label = `${tag}に ${keep} の値を入れる`,
    desc = `${tag}の $${keep}$ を、$${xs}$ に入れかえる`;
  b.group({
    label,
    goal: `もう1つの文字 ${out} も、求める`,
    desc,
    ...(quiz
      ? {
          quiz: choose(`$${keep}=${xs}$ がわかった。次は、どうする？`, `${tag}の $${keep}$ に $${xs}$ を入れる`, [
            [`答えは $${keep}=${xs}$。これで終わり`, `$${out}$ の値が、まだ分からないよ`],
            [`${tag}の $${out}$ に $${xs}$ を入れる`, `$${xs}$ は、どちらの文字の値だったかな`],
          ]),
        }
      : {}),
  });
  b.step([eq(keep, `&c@eqV{${xs}}`), rowLine(E[j], tag)], { mid: true, label, desc, fresh: true });
  const rc = kt2.N && pv.length ? new RootCalc(b, src, { line: (s) => eq(join(s), R), fold: { label: 'かけ算を計算する', goal: '入れた数との、かけ算を計算する', desc: `$${src}=${rMx(pv)}$` } }) : null;
  b.step(rc ? rc.line(true) : eq(pv.length ? join(src) : cardMx([rest]), R), {
    label,
    desc,
    merge: pv.length ? { [K]: ['eqV'] } : {},
    why: why('どちらの式に入れてもいいの？', '①でも②でも、**同じ答え**になる。計算の少なくてすむほうをえらぶ。', [{ text: `ここでは${tag}に入れた。もう片方の${TAG[1 - j]}は、最後のたしかめに使える。` }]),
  });
  if (rc) {
    rc.run();
    if (quiz && rc.moved)
      b.ask(
        choose('計算すると、どれ？', `$${bare(pv)}=${bareMx(c)}$`, [
          kt2.v[0].n === kv[0].n && kv[0].n > 2 ? [`$${bare(rmul(pv, [{ c: Q(1, kv[0].n), n: 2 * kv[0].n }]))}=${bareMx(c)}$`, '√の中の数は、たすのではなく、かけるよ'] : null,
          kt2.v[0].n === kv[0].n && kv[0].n > 1 ? [`$${bare(rmul(pv, [{ c: Q(1, kv[0].n), n: kv[0].n }]))}=${bareMx(c)}$`, `$√{${kv[0].n}}×√{${kv[0].n}}$ は、いくつだったかな`] : null,
          [`$${bare(rmul(pv, rq(2)))}=${bareMx(c)}$`, 'かけ算を、もう一度たしかめよう'],
          [`$${bare(rneg(pv))}=${bareMx(c)}$`, '符号が、反対になっているよ'],
        ]),
      );
  }
  const o2 = new One(b, out, pv.length ? (lead ? [numTm(pv, K), { ...rest }] : [{ ...rest }, numTm(pv, K)]) : [{ ...rest }], fresh(c), { quiz, brief: true });
  const ov = o2.run();
  const at = { [keep]: kv, [out]: ov } as Record<string, Rad>,
    e = p.E[1 - j];
  const sol = b.done({
    answer: `$x=${rMx(at.x)}$、$y=${rMx(at.y)}$`,
    check: checkOf([e.x, e.y], e.c, at, `使わなかった${TAG[1 - j]}`),
    doneGoal: '2つの文字の値が求められた！',
  });
  /* 両辺を何倍しても直線は変わらないので、1つめの値が出るまでは、はじめと同じ図。値が出た行で、交点から軸へ点線が下りる */
  if (figs) sol.S.forEach((s, i) => (s.fig = i === sol.S.length - 1 ? figs[2] : i >= n1 ? figs[1] : figs[0]));
  return { at, sol, keep };
}

/** 2本の直線の図、3枚（はじめ・片方の値が出たとき・両方の値が出たとき）。数が大きくて見にくいときは null */
function crossOf(p: Sim, at: Record<string, Rad>, first: 'x' | 'y'): [Scene, Scene, Scene] | null {
  const n = (a: Rad): number => (a.length ? rnum(a) : 0),
    m = (a: Rad): string => (a.length ? rMx(a) : '0');
  const base = { rows: p.E.map((e) => [n(signed(e.x)), n(signed(e.y)), n(total(e.c))] as const), at: [n(at.x), n(at.y)] as [number, number], x: m(at.x), y: m(at.y), first };
  if (Math.max(Math.abs(base.at[0]), Math.abs(base.at[1])) > 40) return null;
  const figs = [0, 1, 2].map((st) => crossFig({ ...base, st: st as 0 | 1 | 2 })) as [Scene, Scene, Scene];
  return figs.some((f) => sceneProblems(f).length) ? null : figs;
}

function makeSim(t: Tools): ReturnType<typeof vals> {
  return until(() => {
    const n = t.pick([2, 3, 5]),
      k = t.ri(1, 3),
      m = t.nz(-3, 4),
      r = `√{${n}}`,
      f = t.rng();
    /** c√n の記法（c は 0 でない） */
    const cr = (c: number): string => `${c < 0 ? '-' : ''}${surdMx(Math.abs(c), n)}`;
    /* 答えは x＝k√n、y＝m */
    if (f < 0.5) return k === m ? null : vals('sim', [`${r}x+y=${k * n + m}`, `x-${r}y=${cr(k - m)}`]);
    if (f < 0.72) return vals('sim', [`${r}x+y=${k * n + m}`, `${r}x-y=${k * n - m}`]);
    return k + m === 0 ? null : vals('sim', [`x+${r}y=${cr(k + m)}`, `${r}x-y=${k * n - m}`]);
  });
}
