/* 「ほしい文字 ＝ …」の形にするまでの手を、1つずつ組み立てる。
 *
 *   左右の入れかえ → 分母をはらう → かっこ → 移項 → まとめる → くくる → 係数でわる → 約分
 * の順は、一次方程式と同じ。ほかの文字は、ぜんぶ「ただの数」としてあつかう。
 * 図は、手のたびに今の両辺（Stage）をわたして、描く側（strip.ts・shapes.ts）が決める。 */
import { Q, Q1, qeq } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { Builder, Ng, StepOpt } from '../../kit/build.ts';
import { eq, type Line } from '../../kit/line.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { cardsS, copyS, eqMx, hasIn, hasS, hasT, inGroup, isOne, lcdOf, lettersOf, let1, mulMx, mulTm, negTm, nm, openTm, pick, plainTs, reduce, sideMx, splitS, struck, sumTs, tm, tmMx, type Fac, type Grp, type Mul, type Side, type Tm } from './core.ts';
import { whyDivAll, whyDivMono, whyFactor, whyKeep, whyMove, whyMul, whyNeg, whyOpen, whyReduce, whyRole, whySum, whySwap } from './whys.ts';

/** 手の種類。図は、これを見て決める */
export type Phase = 'start' | 'role' | 'swap' | 'mulA' | 'mul' | 'open' | 'cutA' | 'cut' | 'move' | 'sum' | 'factor' | 'neg' | 'order' | 'divA' | 'div' | 'red' | 'put' | 'end';
export interface Stage {
  ph: Phase;
  L: Side;
  R: Side;
  /** 両辺にかけた・両辺をわったもの */
  by?: Mul;
  /** 帯の図の、2本の帯の名前と説明（式をつくる前の、代金の図で使う） */
  names?: { l: string; r: string; say: string; alt: string };
}
export type Shot = Pick<StepOpt, 'fig' | 'tween' | 'ms'>;
export interface SolveOpt {
  /** 手のたびの図 */
  fig?: (s: Stage) => Shot | null | undefined;
  /** 問いを出すか（省くと出す） */
  quiz?: boolean;
  /** 「求める文字を決める」の手を出すか（省くと出す） */
  role?: boolean;
  /** 分母をはらうより先に移項する（F＝9/5 C＋32 のように、そのほうが意味の分かる式） */
  moveFirst?: boolean;
  /** 「たとえば」の例に使う数 */
  eg?: Record<string, number>;
  /** 式の番号（2つの等式をくらべるとき） */
  tag?: string;
}

export class Lit {
  L: Side;
  R: Side;
  readonly v: string;
  /** 通ってきた形（たしかめ・図の大きさ決めに使う） */
  readonly log: Stage[] = [];
  private b!: Builder;
  private o: SolveOpt = {};

  constructor(L: Side, R: Side, v: string) {
    this.L = copyS(L);
    this.R = copyS(R);
    this.v = v;
  }
  line(): Line {
    return eq(cardsS(this.L, this.v), cardsS(this.R, this.v), '=', this.o.tag ? { tag: this.o.tag } : {});
  }
  private snap(): [Side, Side] {
    return [copyS(this.L), copyS(this.R)];
  }
  private shot(ph: Phase, by?: Mul): Shot {
    const s: Stage = { ph, L: copyS(this.L), R: copyS(this.R), ...(by ? { by } : {}) };
    this.log.push(s);
    return this.o.fig?.(s) ?? {};
  }
  private group(label: string, goal: string, desc: string, quiz: Quiz[] = []): void {
    this.b.group({ label, goal, desc, ...(this.o.quiz !== false && quiz.length ? { quiz } : {}) });
  }
  private get bad(): UserError {
    return new UserError(`この式は、${nm(this.v)} について解く形にできません。式の打ちまちがいがないか、たしかめてください`);
  }

  /** さいごまで解く。右辺（v＝ のあと）を返す */
  run(b: Builder, o: SolveOpt = {}): Side {
    this.b = b;
    this.o = o;
    const v = this.v,
      V = nm(v);
    if (!hasS(this.L, v) && !hasS(this.R, v)) throw new UserError(`式の中に、文字 ${V} がありません。解く文字をえらびなおしてください`);
    if (o.role !== false) this.role();
    /* もう解けている形（右辺に v が無い）なら、することがない */
    if (!hasS(this.L, v)) this.swap();
    if (this.inner()) this.open(true);
    if (o.moveFirst) this.move();
    this.clear();
    for (let i = 0; i < 4 && [...this.L.ts, ...this.R.ts].some((t) => t.up.some((f) => f.k === 'g')); i++) if (!this.group1()) break;
    this.move();
    this.sum();
    /* 右辺が − の項だけのとき：くくる前に符号を変えておくと、(−a)/(b−y) のような形にならない */
    if (this.L.ts.length > 1 && this.R.ts.length && this.R.ts.every((t) => t.c.n < 0)) this.neg(true);
    this.factor();
    this.neg();
    this.div();
    if (hasS(this.R, v) || this.L.ts.length !== 1 || tmMx(this.L.ts[0]) !== v) throw this.bad;
    return this.R;
  }

  /* ---- 1つずつの手 ---- */

  /** 求める文字を決める：ほかの文字は、数と思う */
  private role(): void {
    const v = this.v,
      others = lettersOf([this.L, this.R]).filter((x) => x !== v);
    const lone = this.L.ts.length === 1 && !this.L.dn && others.includes(sideMx(this.L)) ? sideMx(this.L) : null;
    const o1 = lone ?? others.find((x) => x !== 'π') ?? null;
    const list = others.filter((x) => x !== 'π');
    this.group(
      '求める文字を決める',
      `${nm(v)}＝… の形にする`,
      `求めたいのは #a{**$${v}$**}。${list.length ? `$${list.slice(0, 4).join('$、$')}$ は、#b{**ただの数**}だと思おう` : 'あとは、ただの数'}`,
      pick(`$${v}$ について解くと、どんな形になる？`, `$${v}=$（$${v}$ をふくまない式）`, [
        !!o1 && [`$${o1}=$（$${v}$ をふくむ式）`, `それは「$${o1}$ について解く」。左辺に、ひとりで残したい文字はどれかな`],
        [`$${v}=$（$${v}$ をふくむ式）`, `右辺にも $${v}$ があると、$${v}$ がいくつか分からないままだよ`],
        [`（$${v}$ をふくむ式）$=0$`, `$${v}$ が、ひとりで左辺に残る形にしよう`],
      ]),
    );
    this.b.step(this.line(), { label: '求める文字を決める', desc: `#a{青}が求める文字の項。#b{黄色}は、数と同じにあつかう`, why: whyRole(this.L, this.R, v, others, this.o.eg), ...this.shot('role') });
  }
  private swap(): void {
    const [a, c] = this.snap();
    const l = plainTs(this.R.ts.map(negTm));
    this.L = c;
    this.R = a;
    const ok = eqMx(this.L, this.R);
    this.group('左辺と右辺を入れかえる', `${nm(this.v)} のある辺を、左にする`, `$${this.v}$ が右辺にあるので、左右をまるごと入れかえる。符号は変わらない`, pick('左辺と右辺を入れかえると、どれ？', `$${ok}$`, [
      [`$${sideMx(c)}=${plainTs(a.ts.map(negTm))}$`, '項を動かす「移項」ではなく、辺をまるごと入れかえるだけ。符号はどうなるかな'],
      [`$${l}=${sideMx(a)}$`, '辺をまるごと入れかえるときは、符号はそのままだよ'],
    ]));
    this.b.step(this.line(), { label: '左辺と右辺を入れかえる', desc: `$${eqMx(a, c)}$ と、同じ意味の式`, merge: {}, why: whySwap(a, c), ...this.shot('swap') });
  }
  /** かっこの中に分数がある式は、先にかっこをはずす */
  private inner(): boolean {
    return [...this.L.ts, ...this.R.ts].some((t) => t.up.some((f) => f.k === 'g' && f.ts.some((x) => x.c.d !== 1 || x.dn.length)));
  }
  /** 両辺に、同じものをかける。before は、分母をはらう前 */
  private clear(): void {
    const v = this.v,
      all = [...this.L.ts, ...this.R.ts];
    const mine = all.filter((t) => hasT(t, v));
    const M = lcdOf(all);
    if (isOne(M)) return;
    /* v の項に分母が無く、係数が ±1 なら、分数のままでよい（移項だけで解ける） */
    const plainV = mine.every((t) => t.c.d === 1 && !t.dn.length && Math.abs(t.c.n) === 1 && t.up.length === 1 && !inGroup(t, v)) && mine.length === 1;
    if (plainV) return;
    const [l0, r0] = this.snap();
    const m = mulMx(M),
      dec = all.some((t) => t.dec);
    const up = (s: Side): Side => ({
      ts: s.ts.flatMap((t) => {
        const x: Tm = { ...mulTm(t, Q(M.n), M.up), dec: false, over: false };
        /* [a+b/2]×2 は、かっこが要らなくなる */
        const g = x.up[0];
        if (qeq(x.c, Q1) && x.up.length === 1 && g.k === 'g' && !x.dn.length && s.ts.length === 1) return g.ts;
        return [x];
      }),
    });
    const keep = this.o.moveFirst && r0.ts.length > 1;
    this.L = up(l0);
    this.R = keep ? { ts: [tm(M.n, [...M.up, { k: 'g', ts: r0.ts }])] } : up(r0);
    const ok = eqMx(this.L, this.R);
    const L1 = this.L,
      R1 = this.R;
    /* 分数でない項に、かけわすれた式 */
    const half = (s: Side): Side => ({ ts: s.ts.flatMap((t) => (t.c.d === 1 && !t.dn.length ? [t] : up({ ts: [t] }).ts)) });
    const what = dec ? '小数' : '分数';
    this.group(`両辺に${nm(m)}をかける`, dec ? '小数をなくして、整数だけの式にする' : '分母をなくして、分数のない式にする', `両辺の**すべて**に $${m}$ をかけて、${what}をなくす`, [
      ...(M.up.length || M.n > 2
        ? pick(`${what}をなくすには、両辺にどうする？`, `$${m}$ をかける`, [
            [`$${m}$ でわる`, `分母を消すには、わる・かける、どちらかな`],
            !M.up.length && all.filter((t) => t.c.d > 1).length > 1 && [`$${Math.min(...all.filter((t) => t.c.d > 1).map((t) => t.c.d))}$ をかける`, 'それだけだと、まだ分母が残る項があるよ'],
            M.up.length > 0 && [`$${v}$ をひく`, '分母にある文字は、ひいても消えないよ'],
            !M.up.length && [`$${m}$ をひく`, 'ひいても、分母は消えないよ'],
          ])
        : []),
      ...pick(`両辺に $${m}$ をかけると、どれ？`, `$${ok}$`, [
        /* 1/a＋1/b＝1/c から a＋b＝c とするまちがい */
        all.every((t) => t.c.d === 1 && Math.abs(t.c.n) === 1 && !t.up.length && t.dn.length === 1) && [`$${eqMx({ ts: l0.ts.map((t) => ({ ...t, up: t.dn, dn: [] })) }, { ts: r0.ts.map((t) => ({ ...t, up: t.dn, dn: [] })) })}$`, '分母だけを取り出すと、等しくなくなるよ。$[1/2]+[1/2]=1$ だけれど、$2+2$ は $1$ ではないね'],
        [`$${eqMx(L1, r0)}$`, '右辺にも、同じものをかけたかな'],
        half(l0).ts.length > 1 && [`$${eqMx(half(l0), R1)}$`, '分数でない項にも、かけるよ'],
        half(r0).ts.length > 1 && !keep && [`$${eqMx(L1, half(r0))}$`, '分数でない項にも、かけるよ'],
        !M.up.length && [`$${eqMx(L1, { ts: r0.ts.map((t) => mulTm(t, Q(1, M.n), [], M.up)) })}$`, '左辺にはかけて、右辺はわってしまっていないかな'],
        [`$${eqMx(l0, R1)}$`, '左辺にも、同じものをかけたかな'],
      ]),
    ]);
    const w = whyMul(l0, r0, L1, R1, M, v);
    const wrap = (s: Side): string => (s.ts.length > 1 ? `(${cardsS(s, v)})` : cardsS(s, v)) + `#e{×${m}}`;
    const mid = eq(wrap(l0), wrap(r0));
    if (mWidth(mx(wrap(l0))) + mWidth(mx(wrap(r0))) < 20) {
      this.L = l0;
      this.R = r0;
      const s = this.shot('mulA', M);
      this.b.step(mid, { label: `両辺に「×${nm(m)}」を書く`, desc: `左辺にも右辺にも、同じ $${m}$ をかける。片方だけでは、等しくなくなる`, why: w, ...s });
      this.L = L1;
      this.R = R1;
      this.b.step(this.line(), { label: '約分して、かける', desc: `分母がなくなって、$${ok}$ になった`, ...this.shot('mul', M) });
    } else this.b.step(this.line(), { label: `両辺に${nm(m)}をかける`, desc: `両辺のすべての項に $${m}$ をかけると、分母がなくなる`, badge: `×${nm(m)}`, why: w, ...this.shot('mul', M) });
  }
  /** かっこの始末を1つする。することが無ければ false */
  private group1(): boolean {
    const v = this.v,
      L = this.L.ts,
      R = this.R.ts;
    const mine = [...L, ...R].filter((t) => inGroup(t, v));
    if (mine.length === 1 && L.length === 1 && L[0] === mine[0] && !hasS(this.R, v)) {
      const t = L[0],
        g = t.up.find((f): f is Grp => f.k === 'g' && hasIn([f], v))!;
      const K: Mul = { n: Math.abs(t.c.n), up: t.up.filter((f) => f !== g) };
      if (isOne(K) && t.c.n > 0) {
        /* (a+b)=… は、そのままかっこをはずす */
        this.L = { ts: g.ts };
        return true;
      }
      const single = R.length === 1 || (!K.up.length && R.every((x) => x.c.n % K.n === 0));
      if (single && t.c.n > 0) {
        this.cutK(t, g, K);
        return true;
      }
    }
    /* v の項が、かっこの外で v×(…) の形 1つだけなら、かっこは係数なので、そのまま残す */
    const lone = [...L, ...R].filter((t) => hasT(t, v));
    const coefOnly = lone.length === 1 && !inGroup(lone[0], v) && lone[0].up.some((f) => f.k === 'g');
    const rest = [...L, ...R].filter((t) => t.up.some((f) => f.k === 'g') && !(coefOnly && t === lone[0]));
    if (!rest.length || (rest.length === 1 && R.length === 1 && rest[0] === R[0] && this.o.moveFirst)) return false;
    this.open(false, coefOnly ? lone[0] : undefined);
    return true;
  }
  /** かっこの前の数や文字で、両辺をわる：2(a+b)=c → a+b=[c/2] */
  private cutK(t: Tm, g: Grp, K: Mul): void {
    const v = this.v,
      k = mulMx(K),
      r0 = copyS(this.R);
    const div: Side = { ts: r0.ts, dn: K };
    const rd = reduce(div);
    const after = rd.s.dn ? splitS(rd.s).map((x) => ({ ...x, over: x.c.d !== 1 || x.dn.length > 0 })) : rd.s.ts;
    const okS: Side = { ts: after };
    const inner: Side = { ts: g.ts };
    const r = sideMx(r0);
    this.group(`両辺を${nm(k)}でわる`, 'かっこの前にあるものを、なくす', `かっこごと1つの数と思って、両辺を $${k}$ でわる`, [
      ...pick('つぎは、どうする？', `両辺を $${k}$ でわる`, [
        [`$${k}$ を右辺へ移項する`, `$${k}$ は、かっこに**かかって**いる。たし算の項ではないので、移項できないよ`],
        g.ts.length > 1 && [`$${tmMx(g.ts.find((x) => !hasT(x, v)) ?? g.ts[1])}$ だけを右辺へ移項する`, 'かっこの中の一部だけは、動かせないよ。先に、かっこの前をなくそう'],
        [`両辺に $${k}$ をかける`, 'かけると、もっとふえてしまうよ'],
      ]),
      ...pick(`両辺を $${k}$ でわると、どれ？`, `$${eqMx(inner, okS)}$`, [
        [`$${sideMx(inner)}=${plainTs(r0.ts.map((x) => mulTm(x, Q(K.n), K.up)))}$`, '右辺は、わっているかな。かけていないかな'],
        [`$${sideMx(inner)}=${r}-${k}$`, `$${k}$ は、かっこにかかっている。ひくのではないよ`],
        [`$${sideMx(inner)}=${r}$`, '右辺も、同じものでわるよ'],
        r0.ts.length === 1 && [`$${sideMx(inner)}=[${mulMx(K, true)}/${r}]$`, '分母にくるのは、わるほうの数や文字だよ'],
      ]),
    ]);
    const s = this.shot('cutA', K);
    this.b.step(eq(struck(t, v, K), cardsS(div, v)), { label: `両辺を${nm(k)}でわる`, desc: `わり算は、分数の形で書く。左辺の $${k}$ は約分されて消える`, why: whyKeep(r0, K, v), ...s });
    this.L = inner;
    this.R = okS;
    this.b.step(this.line(), { label: '左辺を約分する', desc: `左辺には、かっこの中の $${sideMx(inner)}$ だけが残る`, ...this.shot('cut', K) });
  }
  /** かっこをはずす */
  private open(inner: boolean, skip?: Tm): void {
    const [l0, r0] = this.snap();
    const gs = [...l0.ts, ...r0.ts].filter((t) => t !== skip && t.up.some((f) => f.k === 'g') && t !== skip);
    const targets = gs.filter((t) => !skip || t.id !== skip.id);
    const go = (s: Side, f: (t: Tm) => Tm[]): Side => ({ ts: s.ts.flatMap((t) => (targets.includes(t) ? f(t) : [t])) });
    this.L = go(l0, openTm);
    this.R = go(r0, openTm);
    const ok = eqMx(this.L, this.R);
    const g0 = targets[0];
    /* うしろの項に、かけわすれた式・符号を変えわすれた式 */
    const forget = (t: Tm): Tm[] => openTm(t).map((x, i) => (i ? { ...(t.up.find((f): f is Grp => f.k === 'g')!.ts[i] ?? x) } : x));
    const sign = (t: Tm): Tm[] => openTm(t).map((x, i) => (i ? negTm(x) : x));
    const merge: Record<string, string[]> = {};
    this.group('かっこをはずす', inner ? 'かっこの中の分数を、外に出す' : `${nm(this.v)} の項を、かっこの外に出す`, targets.map((t) => `$${tmMx(t)}=${plainTs(openTm(t))}$`).join('、'), pick('かっこをはずすと、どれ？', `$${ok}$`, [
      [`$${eqMx(go(l0, forget), go(r0, forget))}$`, 'かっこの前の数は、うしろの項にもかけるよ'],
      [`$${eqMx(go(l0, sign), go(r0, sign))}$`, 'うしろの項の符号を、たしかめよう'],
    ]));
    this.b.step(this.line(), { label: 'かっこをはずす', desc: `かっこの前の数や文字を、中の**どの項にも**かける`, merge, why: whyOpen(g0, openTm(g0)), ...this.shot('open') });
  }
  /** 移項：v の項を左辺へ、ほかを右辺へ */
  private move(): void {
    const v = this.v,
      [l0, r0] = this.snap();
    const goR = l0.ts.filter((t) => !hasT(t, v)),
      goL = r0.ts.filter((t) => hasT(t, v));
    if (!goR.length && !goL.length) return;
    const stayL = l0.ts.filter((t) => hasT(t, v)),
      stayR = r0.ts.filter((t) => !hasT(t, v));
    this.L = { ts: [...stayL, ...goL.map(negTm)] };
    this.R = { ts: [...stayR, ...goR.map(negTm)] };
    if (!this.L.ts.length) throw this.bad;
    const L1 = this.L,
      R1 = this.R;
    const both = goR.length > 0 && goL.length > 0;
    const t0 = goR[0] ?? goL[0];
    /* 右辺を、むりに1つの項にまとめた式 */
    const [p, q] = R1.ts;
    const glued = R1.ts.length === 2 && !p.dn.length && !q.dn.length && p.c.d === 1 && q.c.d === 1 && p.up.length !== q.up.length ? { ...(p.up.length ? p : q), c: { n: p.c.n + q.c.n, d: 1 } } : null;
    const say = [goR.length ? `$${goR.map((t) => tmMx(t)).join('$ と $')}$ を右辺へ` : '', goL.length ? `$${goL.map((t) => tmMx(t)).join('$ と $')}$ を左辺へ` : ''].filter(Boolean).join('、');
    this.group('移項する', both || goL.length ? `${nm(v)} の項を左辺に、ほかを右辺に集める` : `左辺を、${nm(v)} の項だけにする`, `${say}。＝ をこえると、符号が変わる`, [
      ...(goL.length || goR.length > 1
        ? []
        : pick(`左辺を $${v}$ の項だけにしたい。どうする？`, `$${tmMx(t0)}$ を右辺へ移項する`, [
            stayL.length === 1 && [`$${tmMx(stayL[0])}$ を右辺へ移項する`, `$${v}$ の項は、左辺に残しておきたいよ`],
            !isBare(stayL[0], v) && !inGroup(stayL[0], v) && [`左辺の $${tmMx(stayL[0])}$ だけを、$${coefOf(stayL[0], v)}$ でわる`, 'わるときは、両辺の全部をわるよ。先に、じゃまな項を動かそう'],
          ])),
      ...pick('移項すると、どれ？', `$${eqMx(L1, R1)}$`, [
        both && [`$${eqMx({ ts: [...stayL, ...goL] }, R1)}$`, '左辺へ動かした項の符号も、変わるよ'],
        both && [`$${eqMx(L1, { ts: [...stayR, ...goR] })}$`, '右辺へ動かした項の符号も、変わるよ'],
        !both && [`$${eqMx({ ts: [...stayL, ...goL] }, { ts: [...stayR, ...goR] })}$`, '＝ をこえた項は、符号が変わるよ'],
        glued && glued.c.n !== 0 && [`$${eqMx(L1, { ts: [glued] })}$`, `$${tmMx(p)}$ と $${tmMx({ ...q, c: { n: Math.abs(q.c.n), d: 1 } })}$ は、文字の部分がちがう。1つにまとめられないよ`],
        !both && goR.length > 0 && [`$${eqMx({ ts: stayL.map(negTm) }, R1)}$`, `動かしていない $${v}$ の項は、そのままだよ`],
      ]),
    ]);
    const ov = [...goR, ...goL].map((t) => t.id);
    this.b.step(this.line(), { label: '移項する', desc: ov.length > 1 && ov.length < 4 ? `＝ をこえて、${[...goR, ...goL].map((t) => `$${tmMx(t)}$ は $${tmMx(negTm(t), false)}$`).join('、')} になる` : `$${tmMx(t0)}$ が ＝ をこえて、$${tmMx(negTm(t0), false)}$ になる`, over: ov, merge: {}, why: whyMove(l0, r0, t0, goR.length > 0, L1, R1, v), ...this.shot('move') });
  }
  /** 文字の部分が同じ項をまとめる */
  private sum(): void {
    const [l0, r0] = this.snap();
    const l = sumTs(l0.ts),
      r = sumTs(r0.ts);
    if (!Object.keys(l.merge).length && !Object.keys(r.merge).length && l.ts.length === l0.ts.length && r.ts.length === r0.ts.length) return;
    this.L = { ts: l.ts };
    this.R = { ts: r.ts };
    if (!l.ts.length) throw new UserError(`${nm(this.v)} の項が、打ち消し合って消えてしまいます。この式は ${nm(this.v)} について解けません`);
    const flip = (a: Side, b: Side): Side | null => {
      const i = b.ts.findIndex((t) => !a.ts.some((x) => x.id === t.id));
      return i < 0 ? null : { ts: b.ts.map((t, j) => (j === i ? { ...t, c: a.ts.filter((x) => tmKey(x) === tmKey(t)).reduce((s, x, n) => (n ? { n: s.n * x.c.d - x.c.n * s.d, d: s.d * x.c.d } : x.c), Q(0)) } : t)).filter((t) => t.c.n !== 0) };
    };
    const badR = flip(r0, this.R),
      badL = flip(l0, this.L);
    const parts = [sideMx(l0) !== sideMx(this.L) ? `$${sideMx(l0)}=${sideMx(this.L)}$` : '', sideMx(r0) !== sideMx(this.R) ? `$${sideMx(r0)}=${sideMx(this.R)}$` : ''].filter(Boolean);
    const did = sideMx(l0) !== sideMx(this.L);
    this.group('同じ文字の項をまとめる', '文字の部分が同じ項を、1つにする', parts.join('、'), pick('まとめると、どれ？', `$${eqMx(this.L, this.R)}$`, [
      !!badL?.ts.length && [`$${eqMx(badL, this.R)}$`, '左辺の、係数の計算をたしかめよう'],
      !!badR?.ts.length && [`$${eqMx(this.L, badR)}$`, '右辺の、係数の計算をたしかめよう'],
    ]));
    this.b.step(this.line(), { label: '同じ文字の項をまとめる', desc: parts.join('、'), merge: { ...l.merge, ...r.merge }, why: did ? whySum(l0.ts, l.ts) : whySum(r0.ts, r.ts), ...this.shot('sum') });
  }
  /** v の項が2つ以上あれば、v でくくる */
  private factor(): void {
    const v = this.v,
      l0 = copyS(this.L);
    if (l0.ts.length < 2) return;
    const ts: Tm[] = l0.ts.map((t) => {
      const f = t.up.find((x) => x.k === 'v' && x.v === v);
      if (!f || f.k !== 'v' || f.n !== 1 || t.up.some((x) => x.k === 'g') || t.dn.length) throw this.bad;
      return { ...t, up: t.up.filter((x) => x !== f) };
    });
    if (ts.every((t) => t.c.n > 0)) ts.sort((a, b) => (plain(tmMx({ ...a, c: Q1 })) < plain(tmMx({ ...b, c: Q1 })) ? -1 : 1));
    this.L = { ts: [tm(1, [{ k: 'g', ts }, let1(v)])] };
    const wrong: Side = { ts: [tm(1, [{ k: 'g', ts: ts.map((t, i) => (i ? negTm(t) : t)) }, let1(v)])] };
    const merge = { [this.L.ts[0].id]: l0.ts.map((t) => t.id) };
    this.group(`${nm(v)}でくくる`, `${nm(v)} を、1か所だけにする`, `どの項にも $${v}$ がかかっているので、$${v}$ をかっこの外に出す`, pick(`左辺の $${v}$ を1つにするには、どうする？`, `$${sideMx(l0)}=${sideMx(this.L)}$ とする`, [
      [`$${sideMx(l0)}=${sideMx(wrong)}$ とする`, 'かっこをはずして、もとの式にもどるか、たしかめよう'],
      [`$${sideMx(l0)}=${plainTs([{ ...tm(1, [...ts.flatMap((t) => t.up), let1(v)]) }])}$ とする`, 'ひき算・たし算でつながった項だよ。かけ算にはならないよ'],
      [`片方の $${v}$ を右辺へ移項する`, `それだと、右辺にも $${v}$ が残って、$${v}$ について解けないよ`],
    ]));
    this.b.step(this.line(), { label: `${nm(v)}でくくる`, desc: `$${v}$ が1か所だけになった。$${sideMx({ ts })}$ は、ひとまとまりの数と思おう`, merge, why: whyFactor(l0, this.L, v), ...this.shot('factor') });
  }
  /** 左辺の係数が負なら、両辺に −1 をかける */
  private neg(force: boolean = false): void {
    const t = this.L.ts[0];
    if (t.c.n > 0 && !force) return;
    const [l0, r0] = this.snap();
    this.L = { ts: l0.ts.map(negTm) };
    this.R = { ts: r0.ts.map(negTm) };
    const R1 = this.R;
    const half: Side = { ts: r0.ts.map((x, i) => (i ? x : negTm(x))) };
    this.group('両辺に−1をかける', force ? '右辺の − をなくす' : '左辺の − をなくす', '両辺の**すべての項**の符号が、反対になる', pick('両辺に $-1$ をかけると、どれ？', `$${eqMx(this.L, R1)}$`, [
      r0.ts.length > 1 && [`$${eqMx(this.L, half)}$`, '右辺の、うしろの項の符号も変わるよ'],
      [`$${eqMx(this.L, r0)}$`, '右辺にも、$-1$ をかけるよ'],
      [`$${eqMx(l0, R1)}$`, '左辺の符号も、変わるよ'],
    ]));
    this.b.step(this.line(), { label: '両辺に−1をかける', desc: force ? '左辺も右辺も、**全部の項**の符号を変える' : `左辺の $${tmMx(l0.ts[0])}$ が $${tmMx(this.L.ts[0])}$ になる。右辺も、全部の符号を変える`, badge: '×(−1)', flip: [...l0.ts, ...r0.ts].filter((x) => !inGroup(x, this.v)).map((x) => x.id), merge: {}, why: whyNeg(l0, r0, this.L, R1), ...this.shot('neg') });
    /* −10＋5x は、5x−10 と書くほうが読みやすい */
    const front = (s: Side): Side => {
      const i = s.ts.findIndex((x) => x.c.n > 0);
      return i > 0 ? { ts: [s.ts[i], ...s.ts.filter((_, j) => j !== i)] } : s;
    };
    const [L1, L2, R2] = [this.L, front(this.L), front(R1)];
    const same = ([[L1, L2], [R1, R2]] as const).filter(([a, b]) => a !== b).map(([a, b]) => `$${sideMx(a)}$ と $${sideMx(b)}$`);
    if (same.length) {
      this.L = L2;
      this.R = R2;
      this.b.step(this.line(), { label: '項の順をかえる', desc: `$+$ の項を先に書くと、読みやすい。${same.join('、')} は同じ`, merge: {}, ...this.shot('order') });
    }
  }
  /** v の係数で、両辺をわる */
  private div(): void {
    const v = this.v,
      t = this.L.ts[0];
    const f = t.up.find((x) => x.k === 'v' && x.v === v);
    if (this.L.ts.length !== 1 || !f || f.k !== 'v' || t.dn.length || t.c.d !== 1) throw this.bad;
    if (f.n !== 1) throw new UserError(`${nm(v)} が2乗${f.n > 2 ? 'や3乗' : ''}になっている式は、${f.n > 2 ? '中学校では習わない方法で解きます' : '平方根（中3）を習うと解けます'}。ここでは、${nm(v)} に指数がつかない式を入れてください`);
    const K: Mul = { n: t.c.n, up: t.up.filter((x) => x !== f) };
    const [l0, r0] = this.snap();
    if (isOne(K)) return;
    if (!r0.ts.length) {
      this.L = { ts: [{ ...t, c: Q1, up: [f] }] };
      this.group(`両辺を${nm(mulMx(K))}でわる`, `${nm(v)} だけにする`, '$0$ は、何でわっても $0$', pick(`$${v}$ は、どれ？`, `$${v}=0$`, [[`$${v}=${mulMx(K)}$`, '右辺は $0$ だよ']]));
      this.b.step(this.line(), { label: `両辺を${nm(mulMx(K))}でわる`, desc: '$0$ は、何でわっても $0$', badge: `÷${nm(mulMx(K))}`, why: whyDivMono(t, r0, K, v), ...this.shot('div', K) });
      return;
    }
    const k = mulMx(K),
      r = sideMx(r0),
      many = r0.ts.length > 1;
    /* 右辺の項に、もう分母があるときは、項ごとにわる */
    const frac = r0.ts.some((x) => x.c.d !== 1 || x.dn.length);
    const D: Side = frac ? { ts: r0.ts.map((x) => ({ ...mulTm(x, Q(1, K.n), [], K.up) })) } : { ts: r0.ts, dn: K };
    const rd = reduce(D),
      fin = rd.s;
    const V: Side = { ts: [{ ...t, c: Q1, up: [f] }] };
    /* まちがい：1つの項だけをわる */
    const each = splitS({ ts: r0.ts, dn: K });
    const only = (i: number): string => r0.ts.map((x, j) => tmMx(j === i ? each[j] : x, j === 0)).join('');
    const fs: Fac[] = K.up;
    const lostN = K.n !== 1 && fs.length ? sideMx({ ts: r0.ts, dn: { n: 1, up: fs } }) : null,
      lostL = K.n !== 1 && fs.length ? sideMx({ ts: r0.ts, dn: { n: K.n, up: [] } }) : null;
    this.group(`両辺を${nm(k)}でわる`, `${nm(v)} だけにする`, many ? `右辺は、**全部の項**を $${k}$ でわる` : `$${v}$ にかかっている $${k}$ で、両辺をわる`, [
      ...(fs.length + (K.n > 1 ? 1 : 0) > 1
        ? pick(`$${v}$ だけを残すには、両辺をどうする？`, `$${k}$ でわる`, [
            [`$${k}$ をかける`, `$${v}$ にかかっているものを、なくしたいよ`],
            [`$${k}$ をひく`, `$${sideMx(l0)}$ は、$${k}×${v}$ のこと。ひいても消えないよ`],
            K.n > 1 && [`$${K.n}$ でわる`, 'それだけだと、まだ文字が残るよ'],
            [`$${mulMx({ n: 1, up: [fs[0]] })}$ でわる`, `まだ、$${v}$ にかかっているものが残るよ`],
          ])
        : []),
      ...pick(`両辺を $${k}$ でわると、どれ？`, `$${v}=${sideMx(fin)}$`, [
        many && [`$${v}=${only(0)}$`, `$${tmMx(r0.ts[1])}$ のほうも、$${k}$ でわるよ`],
        many && [`$${v}=${only(r0.ts.length - 1)}$`, `はじめの $${tmMx(r0.ts[0])}$ も、$${k}$ でわるよ`],
        !many && r0.ts[0].c.d === 1 && !r0.ts[0].dn.length && [`$${v}=[${mulMx(K, true)}/${r}]$`, '分母にくるのは、わるほうだよ'],
        [`$${v}=${many || !K.up.length ? r : r}-${/[-+]/.test(k) && !/^\(/.test(k) ? `(${k})` : k}$`, `$${sideMx(l0)}$ は $${k}×${v}$ のこと。ひくのではなく、わるよ`],
        !!lostN && [`$${v}=${lostN}$`, `$${K.n}$ でも、わるよ`],
        !!lostL && [`$${v}=${lostL}$`, '数だけでなく、文字でもわるよ'],
        [`$${v}=${plainTs(r0.ts.map((x) => mulTm(x, Q(K.n), K.up)))}$`, '右辺は、わっているかな。かけていないかな'],
      ]),
    ]);
    const w: Why = many ? whyDivAll(r0, frac ? fin : rd.s.dn ? fin : { ts: r0.ts, dn: K }, K, v) : whyDivMono(t, r0, K, v);
    const midR = frac ? `${many ? `(${cardsS(r0, v)})` : cardsS(r0, v)}#e{÷${/[-+]/.test(k) && !/^\(/.test(k) ? `(${k})` : k}}` : cardsS(D, v);
    this.L = l0;
    this.R = r0;
    const s = this.shot('divA', K);
    this.b.step(eq(struck(t, v, K), midR, '=', this.o.tag ? { tag: this.o.tag } : {}), { label: `両辺を${nm(k)}でわる`, desc: many ? `右辺は、長い分数の線を引いて、全部を $${k}$ でわる` : `左辺の $${k}$ は、約分されて消える`, badge: `÷${/[-+]/.test(k) && !/^\(/.test(k) ? `(${nm(k)})` : nm(k)}`, why: w, ...s });
    this.L = V;
    this.R = D;
    const same = sideMx(D) === sideMx(fin);
    this.b.step(this.line(), { label: `${nm(v)} だけが残る`, desc: `$${eqMx(V, D)}$ となって、$${v}$ について解けた${same ? '' : '。右辺は、まだ約分できる'}`, ...this.shot('div', K) });
    if (!same) {
      this.R = fin;
      const c = rd.cut!;
      this.b.step(this.line(), { label: '約分する', desc: many ? `分母と、分子の**全部の項**を $${mulMx(c)}$ でわる` : `分母と分子を $${mulMx(c)}$ で約分する`, why: whyReduce(D, fin, c), ...this.shot('red', c) });
    }
  }
}
const tmKey = (t: Tm): string => [...t.up, ...t.dn].map((f) => (f.k === 'v' ? f.v + f.n : plainTs(f.ts))).sort().join() + '/' + t.dn.length;
const isBare = (t: Tm | undefined, v: string): boolean => !!t && t.up.length === 1 && t.up[0].k === 'v' && t.up[0].v === v && Math.abs(t.c.n) === 1 && t.c.d === 1 && !t.dn.length;
/** v の前にかかっているもの（文章の中で言うとき） */
const coefOf = (t: Tm, v: string): string => {
  const s = tmMx({ ...t, up: t.up.filter((f) => !(f.k === 'v' && f.v === v)) });
  return s;
};
/** 図も問いもつけずに解いて、通ってきた形と答えを返す */
export function trial(L: Side, R: Side, v: string, o: SolveOpt = {}): { log: Stage[]; R: Side } {
  const E = new Lit(L, R, v);
  const nul = { group: () => nul, step: () => nul } as unknown as Builder;
  const r = E.run(nul, { ...o, quiz: false, fig: undefined });
  return { log: E.log, R: r };
}
export type { Ng };
