/* 文章題の、解き方の流れ。どの単元の文章題でも、同じ順番・同じ言葉で出すために、ここにまとめる。画面には依存しない。
 *
 *   図に整理する → x をきめる → x で表す（いくつか）→ 方程式をつくる → 方程式を解く → 問題に合うか確かめる → 答える
 *
 *   const s = new Story();
 *   s.draw(図, { desc: 'りんごとみかんの個数は、まだ分からない' });
 *   s.let('りんごの個数', '個', { fig, why, ng: [['1個の値段', '値段は、もう分かっているよ']] });
 *   s.put(name('みかんの個数', '10-x'), { label: 'みかんの個数を x で表す', goal, desc, fig, quiz, why });
 *   const E = new LinEq('120x+80(10-x)', '960');
 *   s.equate(E.line(), { same: '代金の合計', fig, why, quiz: askEq('120x+80(10-x)=960', [['120x+80x=960', '…']]) });
 *   const x = s.solve(E);
 *   s.check([ctr('120×4+80×6=960')], { desc: '代金の合計も合う', why: whyFit('count', 'りんごの個数') });
 *   s.answer('りんご **4 個**、みかん **6 個**', { desc: 'みかんは $10-4=6$（個）', fig });
 *   return s.done({ check: '…べつの確かめ方…' });
 *
 * ■ 使い方の要点
 *   ・s.b は、ふつうの Builder。この流れに無い手は、s.b.add(…)・s.b.group(…)・s.b.step(…) で、間に好きなだけ入れられる。
 *   ・put（x で表す）は、何回でもよい。1つの手で1つの量だけを表す。「？」のマスや部分を、1つ前の図で見せておくと、
 *     やってみるの問い（「？」に入る式は？）が、図を見て答えられる。
 *   ・方程式が2つ（連立方程式）や二次方程式のときは、equate に行を2つ渡したり、solve のかわりに s.b を自分の部品に渡したりする。
 *     solve(E) は、一次方程式（LinEq）を1まとまり（「ふつう」では1行）で解く。
 *   ・百分率をふくむ方程式は、times100 で「両辺を100倍」の手をはさむ（LinEq にまかせると、約分した分母の ×20 などになるため）。
 *   ・答えが問題に合わないときは、check に ok: false を渡し、answer のかわりに s.none(わけ) で終える。
 *       s.check([ctr('120×5+80×5=1000')], { ok: false, desc: '個数が整数にならない', fig });
 *       return s.none('この数だと、りんごの個数が整数にならない', { desc: '4.5 個だけ買うことはできない', check: '…どんな数ならよいか…' });
 *   ・解が分数で、確かめを小数で書くときは、check の desc の頭に asDecimal(x) をつける（「$[15/2]=7.5$。」）。
 *   ・文字が x でないとき（連立方程式の y、二次方程式の t など）は、let の v と、askEq の4つめに、その文字を渡す。
 *
 * ■ 確かめるわけ whyFit(種類, その量のことば, 足す中身)
 *     'count'  個数・人数・枚数（自然数だけ）        'time'   時間（0 より大きい）
 *     'length' 図形の辺の長さ（0 より大きい）        'amount' 道のり・重さ・水の量など（0 より大きい）
 *     'money'  値段（0 より大きい整数）              'age'    年齢（0 以上。負の x は「何年前」）
 *     'digit'  2けたの数の、位の数（0〜9 の整数）
 *     「0 と 180 の間」のような、その問題だけの決まりは、3つめに { text: '…' } や { fig } を足す。
 *
 * ■ 問いを作る道具
 *   askX(正解, まちがい)          「何を x とする？」
 *   askExp(問い, 正解, まちがい)   式をえらぶ問い。正解と値が同じ式は、まちがいから自動で除く
 *   askSame(正解, まちがい)        「等しいのは、どれとどれ？」
 *   askEq(正解, まちがい)          「方程式は、どれ？」。正解と同じ解になる方程式は、まちがいから自動で除く。問いの文は5つめで変えられる
 *   まちがいは [選択肢, 一言]。式は $ をつけずに書く（askX・askSame は、文なのでそのまま）。 */
import { Q, qmul, type Rat } from '../core/rational.ts';
import type { Scene } from '../figure/scene.ts';
import { LinEq, isNumT, plainMx, sameExpr, type Item } from './algebra.ts';
import { choose, steps, why, type Builder, type StepOpt } from './build.ts';
import { eq, say, type Line } from './line.ts';
import type { KitSolution, Quiz, Why, WhyBlock } from './theme.ts';
import { nMx } from '../math/num.ts';

type Ng = readonly ([a: string, why: string] | null | undefined | false)[];

/** 方程式の解は [15/2] のような分数で出る。そのあとを小数で書くときに、つなぎの文「$[15/2]=7.5$。」を作る。整数や、割り切れない分数なら '' */
export const asDecimal = (q: Rat): string => (q.d === 1 || nMx(q, true).includes('[') ? '' : `$${nMx(q)}=${nMx(q, true)}$。`);

/** 「みかんの個数 ＝ 10−x」の行。左は、ことば */
export const name = (what: string, expr: string): Line => eq(`"${what}"`, expr);

/* ---- 問い ---- */

const math = (s: string): string => `$${s}$`;
const wrap = (ng: Ng): Ng => ng.map((n) => (n ? [math(n[0]), n[1]] : n));

export const askX = (ok: string, ng: Ng, good?: string): Quiz[] => choose('何を $x$ とする？', ok, ng, good);
/** 式をえらぶ。ok・ng の式は $ をつけない */
export const askExp = (q: string, ok: string, ng: Ng, good?: string): Quiz[] => choose(q, math(ok), wrap(ng), good, sameExpr);
export const askSame = (ok: string, ng: Ng, good?: string): Quiz[] => choose('等しいのは、どれとどれ？', ok, ng, good);
/** 方程式をえらぶ。同じ解になるもの（移項しただけの式など）は、正しいので、まちがいに入れない */
export const askEq = (ok: string, ng: Ng, good?: string, v: string = 'x', q: string = '方程式は、どれ？'): Quiz[] => choose(q, math(ok), wrap(ng), good, sameRoot(v));

/** 選択肢の方程式どうしが、同じ解をもつか */
export function sameRoot(v: string = 'x'): (a: string, b: string) => boolean {
  const root = (c: string): string => {
    const p = c.replace(/\$/g, '').split('=');
    if (p.length !== 2) return `?${c}`;
    const r = new LinEq(p[0], p[1], { v }).root;
    return r ? `${r.n}/${r.d}` : `?${c}`;
  };
  return (a, b) => {
    try {
      return root(a) === root(b);
    } catch {
      return false;
    }
  };
}

/* ---- よく使う「なぜ？」 ---- */

/** x の値が問題に合うか、を確かめるわけ。kind は、その量の決まり */
export function whyFit(kind: 'count' | 'time' | 'length' | 'amount' | 'money' | 'age' | 'digit', what: string, more: WhyBlock[] = []): Why {
  const T = {
    count: [`${what}は、**自然数**（1、2、3…）でないとおかしい。`, '解が $[7/2]$ や $-3$ になったら、計算が合っていても、答えにはできない。'],
    time: [`${what}は、**0 より大きい**数でないとおかしい。`, '解が負の数になったら、「それは起こらない」という意味になる。'],
    length: [`${what}は、**0 より大きい**数でないとおかしい。`, '長さが負の数になったら、その図形はかけない。'],
    amount: [`${what}は、**0 より大きい**数でないとおかしい。`, '解が負の数になったら、「この数では、できない」という意味になる。'],
    money: [`${what}は、**0 より大きい整数**でないとおかしい。`, '解が $-50$ や $[100/3]$ になったら、そんな値段はつけられない。'],
    age: ['年齢は、**0 以上の整数**でないとおかしい。', '$x$ が負の数なら「何年前」という意味になる。生まれる前まで、もどっていないかも見る。'],
    digit: ['位の数は、**0 から 9 までの整数**でないとおかしい。', '解が $12$ や $[5/2]$ になったら、そんな2けたの数は無い。'],
  }[kind];
  return why('方程式が解けたのに、なぜ確かめるの？', '方程式に書いたのは、数の関係だけ。**問題の決まり**は、書かれていない。', [{ text: T[0] }, { text: T[1] }, ...more], '計算が合っているかも、いっしょに見よう。もとの**問題の文**に入れて確かめると、式の立てまちがいにも気づける。');
}

/** 両辺を M 倍するときの、1項ずつの計算。分数（小数）の項を1つと、数の項を1つ */
function eachTerm(its: readonly Item[], M: number): string {
  const isN = (t: Item): boolean => t.k === 't' && isNumT(t);
  const a = its.find((t) => t.c.n > 0 && (t.c.d !== 1 || t.dec) && !isN(t)),
    b = [...its].reverse().find((t) => t.c.n > 0 && isN(t));
  const one = (t: Item): string => `$${plainMx([t])}×${M}=${plainMx([{ ...t, c: qmul(t.c, Q(M)), dec: false, over: false }])}$`;
  const list = [a, b].filter((t) => t !== undefined).map(one);
  /* 式のすぐあとの「、」は、行の頭に来ることがある。だから、行を分けて、空きでくぎる */
  return list.length ? `\n${list.join('　')}` : '';
}

/* ---- 流れ ---- */

export interface PutOpt extends StepOpt {
  goal: string;
  quiz?: Quiz | Quiz[];
}

export class Story {
  readonly b: Builder = steps();
  private last = '';

  /** 1. 図に整理する（はじめの行。式は無く、図だけ） */
  draw(fig: Scene, o: { desc: string; goal?: string; lines?: Line[]; label?: string; why?: Why; tween?: (t: number) => Scene; ms?: number }): this {
    const { desc, goal, lines, label, ...rest } = o;
    this.b.start(lines ?? [], { label: label ?? '図に整理する', goal: goal ?? '分かっていることを、図に整理する', desc, fig, ...rest });
    return this;
  }
  /** 2. x をきめる。what は「りんごの個数」、unit は「個」（単位が無ければ ''）。ng をつけると「何を x とする？」の問いが出る */
  let(what: string, unit: string, o: StepOpt & { ng?: Ng; quiz?: Quiz[]; good?: string; v?: string; line?: string }): this {
    const { ng, quiz, good, v = 'x', line, ...rest } = o;
    /* 「x m とする」のように、英字の単位のあとには空きを入れる */
    this.b.add(say(line ?? `${what}を $#a{${v}}$ ${unit}${/[A-Za-z]$/.test(unit) ? ' ' : ''}とする`), {
      label: `${v} をきめる`,
      goal: `分からない数を、${v} とおく`,
      desc: `分からない数を $${v}$ と書く。図では、青い所`,
      quiz: quiz ?? (ng ? askX(what, ng, good) : undefined),
      ...rest,
    });
    return this;
  }
  /** 3. ほかの量を x で表す。label は「みかんの個数を x で表す」のように */
  put(lines: Line | Line[], o: PutOpt & { label: string; desc: string }): this {
    this.b.add(lines, o);
    return this;
  }
  /** 4. 方程式をつくる。same は、2通りに表した量の名前（「代金の合計」など） */
  equate(lines: Line | Line[], o: StepOpt & { same: string; quiz?: Quiz[]; label?: string; goal?: string }): this {
    const { same, ...rest } = o;
    this.last = same;
    this.b.add(lines, { label: '方程式をつくる', goal: '等しい2つを、＝ でむすぶ', desc: `「${same}」を2通りに表して、＝ でむすぶ`, ...rest });
    return this;
  }
  /** 百分率のある方程式を、100倍して整数だけにする。at は、かけたあとの方程式 */
  times100(at: LinEq, o: { before: string; ng?: Ng; fig?: Scene; by?: number }): this {
    const k = o.by ?? 100;
    /* もとの式が分数（[8/100]）か小数（1.04）かで、説明を変える */
    const frac = o.before.includes('['),
      zeros = String(k).length - 1,
      dec = o.before.match(/\d+\.\d+/)?.[0] ?? '0.3';
    this.b.add(at.line(), {
      label: `両辺を${k}倍`,
      goal: `${frac ? '分数' : '小数'}をなくして、整数だけの式にする`,
      desc: `両辺のすべての項に $${k}$ をかける。${frac ? `分母の $${k}$ が消える` : '小数が、整数に変わる'}`,
      badge: `×${k}`,
      quiz: askEq(at.text(), o.ng ?? [], '右辺にも、わすれずにかけたね', at.v, `両辺を $${k}$ 倍すると？`),
      why: why(`なぜ両辺に ${k} をかけていいの？`, `等しいものに同じ数をかけても、**等しいまま**。${frac ? `分母の $${k}$ が消えて` : '小数が整数になって'}、計算しやすくなる。`, [{ lines: eq(...(o.before.split('=') as [string, string])), note: `${frac ? '分母' : '小数'}があると、計算しにくい` }, { lines: at.line(), note: frac ? `$[a/${k}]×${k}=a$ なので、分子だけが残る` : `$${k}$ をかけると、小数点が右へ ${zeros} つ動く。$${dec}$ なら $${Number((Number(dec) * k).toFixed(6))}$` }], `右辺にも $${k}$ をかける。かけわすれが、いちばん多いまちがい。`),
      ...(o.fig ? { fig: o.fig } : {}),
    });
    return this;
  }
  /** 5. 一次方程式を解く（「ふつう」では1行）。解を返す。はじめから x ＝ 数 の形なら、何もしない。
   *  分母や小数をなくす手には、1項ずつの計算（x/4 × 12 = 3x など）も書く。どうしてその式になるかが、いちばん見えにくい手だから */
  solve(E: LinEq, o: { label?: string; goal?: string; quiz?: boolean } = {}): Rat | null {
    const [l, r] = [E.L, E.R];
    if (l.length === 1 && r.length === 1 && l[0].k === 't' && r[0].k === 't' && l[0].c.n === 1 && l[0].c.d === 1 && l[0].m[E.v] === 1 && !Object.keys(r[0].m).length) return r[0].c;
    const S = this.b.done({ answer: '', check: '' }).S,
      from = S.length;
    const x = E.solve(this.b, { fold: o.label ?? true, ...(o.goal ? { goal: o.goal } : {}), ...(o.quiz === false ? { quiz: false } : {}) });
    const up = S.slice(from).find((s) => /^両辺を\d+倍$/.test(s.label));
    if (up) up.desc += eachTerm([...l, ...r], Number(up.label.replace(/\D/g, '')));
    return x;
  }
  /** 6. 問題に合うか確かめる。ok: false なら、合わなかった、という書き方にする */
  check(lines: Line | Line[], o: StepOpt & { ok?: boolean; quiz?: Quiz[] }): this {
    const { ok = true, ...rest } = o;
    this.b.add(lines, { label: ok ? '問題に合うか確かめる' : '問題に合わない', goal: ok ? 'x の値が、問題に合うか確かめる' : 'この x で、いいのだろうか', desc: ok ? `${this.last}が、問題の文と合う` : '', ...rest });
    return this;
  }
  /** 7. 答える。t は、単位をつけた、ことばの答え */
  answer(t: string, o: StepOpt & { quiz?: Quiz[]; lines?: Line[]; goal?: string } = {}): this {
    const { lines, ...rest } = o;
    this.ans = t;
    this.b.add([...(lines ?? []), say(t)], { label: '答える', goal: 'きかれたことに、単位をつけて答える', desc: '', ...rest });
    return this;
  }
  private ans = '';
  /** 答えが問題に合わなかったとき。t は「この数だと、…にならない」のように。
   *  数がおかしいのではなく、「追いつけない」のように、それがそのまま答えになる問題では、label と goal を渡して書きかえる */
  none(t: string, o: { check: string; desc: string; fig?: Scene; why?: Why; label?: string; goal?: string; doneGoal?: string }): KitSolution {
    this.b.add(say(t), { label: o.label ?? 'この数だと、あり得ない', goal: o.goal ?? '方程式の解が、いつも答えになるとはかぎらない', desc: o.desc, ...(o.fig ? { fig: o.fig } : {}), ...(o.why ? { why: o.why } : {}) });
    /* 出題された問題でも、人が打った問題でも、どちらでも合う文にする（「数を見直そう」は、出題のときにおかしい） */
    return this.b.done({ answer: t, check: o.check, doneGoal: o.doneGoal ?? '解が問題に合うかまで、確かめられた！' });
  }
  /** 答え（answer に渡した文）と、たしかめ */
  done(o: { check: string; doneGoal?: string; answer?: string }): KitSolution {
    return this.b.done({ answer: o.answer ?? this.ans, check: o.check, doneGoal: o.doneGoal ?? 'きかれたことに答えられた！' });
  }
}
