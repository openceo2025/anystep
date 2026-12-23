/* 連立方程式の文章題の、どの型でも使う道具。画面には依存しない。
 *
 * 1つの型（代金と個数、列車、食塩水…）は、入力・出題・読みとり・問題文・解き方を、1つの Word にまとめて書く。
 * 解き方の流れは、どの型も同じ（Flow が、言葉と順番をそろえる）：
 *   図に整理する → x、y をきめる →（x、y で表す）→ 1つめの式 → 2つめの式 → 連立方程式を解く → 問題に合うか確かめる → 答える */
import { Q, Q0, qadd, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { PW, StepTable, at, boxAt, brace, sheet, wOf, type Block } from '../../figure/story.ts';
import { circ, dotp, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, steps, why, type Ng } from '../../kit/build.ts';
import { calc, calc0, ctr, eq, lineMinWidth, say, type Line } from '../../kit/line.ts';
import type { Tools } from '../../kit/rng.ts';
import type { Simul } from '../../kit/simul.ts';
import type { Kind, KitSolution, Point, Quiz, Why, WhyBlock } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import type { Vals } from '../../kit/vals.ts';
import { coefMx, nMx, nTxt } from '../../math/num.ts';

export interface Word<P> {
  kind: Kind;
  make: (t: Tools) => Vals;
  read: (v: Vals) => P;
  /** タイトル（ただの文字） */
  text: (p: P) => string;
  /** 問題文（rich） */
  ask: (p: P) => string;
  /** はじめの目的 */
  start: (p: P) => string;
  solve: (p: P) => KitSolution;
}
/** 中の問題の形（P）を忘れて、同じ形でならべられるようにする */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyWord = Word<any>;

/* ---- 数の書き方 ---- */

const q1 = (v: Rat | number): Rat => (typeof v === 'number' ? Q(v) : v);
export const num = (q: Rat): number => q.n / q.d;
/** 式の中の数。割り切れるものは小数で書く */
export const nd = (q: Rat | number): string => nMx(q1(q), true);
/** かけ算の中に置く数。負の数には、かっこをつける */
export const pd = (q: Rat | number): string => (q1(q).n < 0 ? `(${nd(q)})` : nd(q));
/** ただの文字の数（題・図の読み上げ・太字の答え） */
export const td = (q: Rat | number): string => nTxt(q1(q), true);
export const isNat = (q: Rat): boolean => q.d === 1 && q.n > 0;
/** 分数のまま書く数か（たての分数は、背が高い） */
export const isFrac = (q: Rat): boolean => nd(q).includes('/');
export const isPos = (q: Rat): boolean => q.n > 0;
/** 係数と文字（1x ではなく x） */
export const nx = (n: Rat | number, v: string): string => coefMx(q1(n), v, true, true);
/** ax+by の形。係数の 1 は書かない。係数が 0 の項（水にふくまれる食塩など）も書かない（「0＋12y」のままだと、「両辺を 0 でわる」になってしまう） */
export const lin = (a: Rat | number, b: Rat | number, x: string = 'x', y: string = 'y'): string => q1(a).n === 0 ? nx(b, y) : q1(b).n === 0 ? nx(a, x) : `${coefMx(q1(a), x, true, true)}${coefMx(q1(b), y, false, true)}`;
/** 百分率 → 分数の記法（約分しない） */
export const pc = (n: Rat | number, v: string = ''): string => `[${nd(n)}/100]${v}`;
/** 「y は」のあとに、A や B で始まることばが来るときの空き */
export const sp = (s: string): string => (/^[A-Za-z]/.test(s) ? ` ${s}` : s);
/** 割り切れない分数の答えにつける「（およそ 4.7 km）」。1 より小さい数は、「およそ 0」にならないように、けたをふやす */
export const about = (q: Rat, unit: string): string => {
  if (!nd(q).includes('[')) return '';
  let d = 10;
  while (Math.abs(num(q)) * d < 10 && d < 10000) d *= 10;
  return `（およそ ${td(Q(Math.round(num(q) * d), d))} ${unit}）`;
};

/** 連立方程式 ax+by=c、dx+ey=f の解。1組に決まらなければ null */
export function cramer(a: Rat | number, b: Rat | number, c: Rat | number, d: Rat | number, e: Rat | number, f: Rat | number): { x: Rat; y: Rat } | null {
  const [A, B, C, D, E, F] = [a, b, c, d, e, f].map(q1);
  const t = qsub(qmul(A, E), qmul(B, D));
  if (t.n === 0) return null;
  return { x: qdiv(qsub(qmul(C, E), qmul(B, F)), t), y: qdiv(qsub(qmul(A, F), qmul(C, D)), t) };
}
export { Q, Q0, qadd, qdiv, qmul, qsub, type Rat };

/* ---- 数と単位を、はなさない ---- */

/** 「120 円」「$120x$ 円」の空きを、行の変わらない空きにする（行の終わりで、数と単位が分かれないように） */
export const tie = (s: string): string =>
  s
    .split('$')
    .map((p, i) => (i % 2 ? p : (i ? p.replace(/^ (?=\S)/, '\u00a0') : p).replace(/(\d) (?=[^\s\d])/g, '$1\u00a0').replace(/(\d[個人本冊枚分回班脚]|[分時秒]速|毎分) (?=\d|$)/g, '$1\u00a0').replace(/([A-Z]) (?=さん|町|地)/g, '$1\u00a0')))
    .join('$');
const tieWhy = (w: Why): Why => ({ ...w, title: tie(w.title), rule: tie(w.rule), ...(w.warn ? { warn: tie(w.warn) } : {}), blocks: w.blocks.map((b) => ('text' in b ? { text: tie(b.text) } : b.note ? { ...b, note: tie(b.note) } : b)) });
const tieQuiz = (q: Quiz): Quiz => ({ ...q, ...(q.q ? { q: tie(q.q) } : {}), ok: tie(q.ok), ng: q.ng.map((n) => ({ a: tie(n.a), why: tie(n.why) })), ...(q.good ? { good: tie(q.good) } : {}) });
/** 答えが2つあって1行に入らないときは、「、」の所で行を変える */
function tieAns(s: string): string {
  const w = [...s.replace(/[$*'"]/g, '')].reduce((a, c) => a + (c > '\u2e80' ? 1 : 0.56), 0);
  return tie(w > 10 && !s.includes('\n') && s.split('、').length === 2 ? s.replace('、', '、\n') : s).replace(/ (?=\*\*)/g, '\u00a0');
}
export const tieAll = (s: KitSolution): KitSolution => ({
  ...s,
  S: s.S.map((r) => ({ ...r, lines: r.lines.map((l) => (l.kind === 'text' ? { ...l, t: tie(l.t) } : l)), desc: tie(r.desc), ...(r.why ? { why: tieWhy(r.why) } : {}) })),
  G: s.G.map((g) => ({ ...g, goal: tie(g.goal), desc: tie(g.desc), ...(g.quiz ? { quiz: g.quiz.map(tieQuiz) } : {}) })),
  answer: tieAns(s.answer),
  ...(s.check ? { check: tie(s.check) } : {}),
});
export const tiePoint = (p: Point): Point => ({ ...p, text: tie(p.text), ...(p.warn ? { warn: tie(p.warn) } : {}), ...(p.lab ? { lab: { ...p.lab, say: (v) => tie(p.lab!.say(v)) } } : {}) });

/* ---- 問い ---- */

const wrap = (ng: readonly (Ng | null | undefined | false)[]): (Ng | null)[] => ng.map((n) => (n ? [`$${n[0]}$`, n[1]] : null));
export type NgE = readonly (Ng | null | undefined | false)[];
/** 式をえらぶ問い（式は $ をつけずに書く）。値が等しいまちがい・同じ意味の等式は、自動で除く */
export const askE = (q: string, ok: string, ng: NgE, good?: string): Quiz[] => chooseVal(q, `$${ok}$`, wrap(ng), good);
/** ことばをえらぶ問い */
export const askT = (q: string, ok: string, ng: NgE, good?: string): Quiz[] => choose(q, ok, ng, good);
/** 「何と何を x、y とする？」 */
export const askXY = (ok: string, ng: NgE): Quiz[] => choose('何を $x$、$y$ とする？', ok, ng);
/** さいごの「きかれたことに、どう答える？」 */
export const askAns = (ok: string, ng: NgE): Quiz[] => choose('きかれたことに、どう答える？', ok, ng);

/** 「みかんの代金 ＝ 80y」の行。左は、ことば */
export const name = (what: string, expr: string): Line => eq(`"${what}"`, expr);

/* ---- なぜ？ ---- */

/** なぜ、文字を2つ使うのか。one は、文字1つで書いた式（中1の方法） */
export const whyTwo = (A: string, B: string, one: string, note: string): Why =>
  why('なぜ、文字を2つ使うの？', `分からない数が、${A}と${B}の**2つ**あるから。`, [
    { lines: ctr(one), note },
    { text: '分からない数に、1つずつ文字をつけると、文に書いてあることを**そのままの順で**式にできる。' },
  ], '$x$ と $y$ が**何を表すか**を、はじめにかならず書こう。あとで答えるときに、まよわなくなる。');

/** 式が2つ要るわけ。1つめの式に合う組をならべた表（答えの組は入れない）を見せる */
export function whyPairs(o: { eq1: string; head: [string, string, string]; pairs: readonly (readonly [number, number, number])[]; want: string; unit: string }): Why {
  const T = new StepTable('wp', [[...o.head].map((v) => ({ v: `"${v}"` })), ...o.pairs.map((p) => p.map((v) => ({ v: td(v).replace('−', '-') })))], { head: 'row' });
  return why('なぜ、式が2つも要るの？', '式が1つだけだと、合う数の組が**いくつもあって**、1つに決まらないから。', [
    { lines: ctr(o.eq1), note: 'この式だけなら、合う組はたくさんある' },
    { fig: sheet(`1つめの式に合う組をならべた表`, [(y) => T.at(9, { y })]), note: `どの組も、1つめの式には合う。でも、${o.want}とはかぎらない。2つめの式にも合う組は、**1つだけ**` },
  ]);
}
/** 解いたあと、なぜ問題の文にもどって確かめるのか */
export const whyFit = (rule: string, bad: string, more: WhyBlock[] = []): Why =>
  why('解けたのに、なぜ確かめるの？', '式に書いたのは、数の関係だけ。**問題の決まり**は、書かれていない。', [{ text: rule }, { text: bad }, ...more], '計算が合っているかも、いっしょに見よう。**もとの問題の文**に入れると、式の立てまちがいにも気づける。');
export const fitCount = (what: string): Why => whyFit(`${what}は、**自然数**（1、2、3…）でないとおかしい。`, '解が $[7/2]$ や $-3$ になったら、計算が合っていても、答えにはできない。');
export const fitPos = (what: string): Why => whyFit(`${what}は、**0 より大きい**数でないとおかしい。`, '解が負の数になったら、「この数では、そうならない」という意味になる。');
export const fitMoney = (what: string): Why => whyFit(`${what}は、**0 より大きい整数**でないとおかしい。`, '解が $-50$ や $[100/3]$ になったら、そんな値段はつけられない。');

/* ---- 流れ ---- */

/** 連立方程式を解いているとちゅうの、分かった値と、いま見ている式 */
export interface Kn {
  x?: Rat;
  y?: Rat;
  on?: 0 | 1;
  /** ①と②をたてにならべて、計算している所 */
  both?: boolean;
}
export interface StepO {
  desc: string;
  fig?: Scene;
  tween?: (t: number) => Scene;
  ms?: number;
  why?: Why;
  quiz?: Quiz[];
  goal?: string;
  label?: string;
}
const rest = (o: StepO): Pick<StepO, 'fig' | 'tween' | 'ms' | 'why'> => ({ ...(o.fig ? { fig: o.fig } : {}), ...(o.tween ? { tween: o.tween, ms: o.ms ?? 1800 } : {}), ...(o.why ? { why: o.why } : {}) });
const qz = (o: StepO): { quiz?: Quiz[] } => (o.quiz?.length ? { quiz: o.quiz } : {});

/** 「答えを組で書く」の、2本の直線のグラフ。解が (2000, 3000) のような大きい数だと、点の横の文字が、ほかの文字に重なったり、
 *  わくから出たりする。そのときは、点だけを残す（答えの組は、すぐ上の行に書いてある） */
const LONG_PAIR = 8;
/** 1行の幅の上限（em。kit/lint.ts の MAX_EM と同じ） */
const WIDE = 23.5;
/** 「(500x+300y)−(…)＝1700−1100」のような長い行は、＝ の前で2行に分ける */
const fold = (l: Line): Line[] => (l.kind === 'eq' && lineMinWidth(l) > WIDE ? [calc0(l.L), calc(l.R)] : [l]);
/** 「y−y」「＝0」のように、短いのに2行に分かれている計算は、「y−y＝0」の1行にして、まん中に置く */
const join = (ls: Line[]): Line[] => {
  const [a, b] = ls;
  if (ls.length !== 2 || a.kind !== 'calc0' || b.kind !== 'calc') return ls;
  const l = eq(a.R, b.R);
  return lineMinWidth(l) < 12 ? [l] : ls;
};
const trim = (s: KitSolution): KitSolution => {
  const cut = (f: Scene): Scene => {
    const X = f.els.find((e) => e.id === 'X-t');
    /* 点の名前が長いか、直線の番号の札にかさなるとき。札は、点の左上（よこ 60px・たて 30px まで）にあると、かさなる */
    const px = 343 / Math.abs(f.view.x1 - f.view.x0),
      py = (f.h ?? 230) / Math.abs(f.view.y1 - f.view.y0);
    const bad = X?.k === 'txt' && (X.v.replace(/ /g, '').length > LONG_PAIR || f.els.some((e) => e.k === 'txt' && /^l\dt$/.test(e.id) && Math.abs((X.p[0] - e.p[0]) * px - 34) < 44 && Math.abs((e.p[1] - X.p[1]) * py - 11) < 20));
    /* 「−14000」のような長い目もりは、左のはしから出る */
    const long = (e: (typeof f.els)[number]): boolean => e.k === 'txt' && /^ax[xy]/.test(e.id) && e.v.startsWith('-') && e.v.length > 5;
    return bad || f.els.some(long) ? { ...f, els: f.els.filter((e) => !(bad && e.id === 'X-t') && !long(e)) } : f;
  };
  return { ...s, S: s.S.map((r) => (r.why ? { ...r, why: { ...r.why, blocks: r.why.blocks.map((b) => ('lines' in b && b.lines ? { ...b, lines: join([b.lines].flat()).flatMap(fold) } : 'play' in b && b.play ? { ...b, play: b.play.map(cut) } : 'fig' in b && b.fig ? { ...b, fig: cut(b.fig) } : b)) } } : r)) };
};

/** 「この連立方程式の解は、どれ？」のまちがいを、文章題に合う数にする。
 *  共通の部品のまちがいは (−x, y) のような負の数なので、「個数が負」と見るだけで、解かずに消せてしまう。
 *  ここでは、片方の式にだけ合う、正の数の組にする（代入して確かめないと、選べない） */
function pairQuiz(S: Simul): Quiz[] | null {
  const root = S.root;
  if (!root) return null;
  const { x, y } = root;
  if (!isPos(x) || !isPos(y)) return null;
  const p = (a: Rat, b: Rat): string => `$x=${nMx(a)}$、$y=${nMx(b)}$`;
  /* その式に合う、となりの組。動かす向きは (b, −a)。数の大きさに合った、きりのよい幅だけ動かす */
  const near = (i: 0 | 1, sign: 1 | -1): string | null => {
    const [a, b] = S.std[i];
    if (a.d !== 1 || b.d !== 1) return null;
    let [g, h] = [Math.abs(a.n), Math.abs(b.n)];
    while (h) [g, h] = [h, g % h];
    const [u, v] = [b.n / g, -a.n / g];
    for (const k of [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1]) {
      const big = Math.abs(u * k) > 0.45 * num(x) || Math.abs(v * k) > 0.45 * num(y);
      if (big && k > 1) continue;
      for (const s of [sign, -sign]) {
        const [X, Y] = [qadd(x, Q(u * k * s)), qadd(y, Q(v * k * s))];
        if (isPos(X) && isPos(Y)) return p(X, Y);
      }
    }
    return null;
  };
  const [t1, t2] = S.tags;
  const [n1, n2] = [near(0, 1), near(1, 1)];
  const ng: (Ng | null)[] = [
    n1 ? [n1, `${t1}には合うよ。では、${t2}に入れると、どうかな？`] : null,
    n2 ? [n2, `${t2}には合うよ。では、${t1}に入れると、どうかな？`] : null,
    p(x, y) !== p(y, x) ? [p(y, x), '$x$ と $y$ の値が、逆になっていないかな'] : null,
    num(y) > 1 ? [p(qadd(x, Q(1)), qsub(y, Q(1))), '2つの式の**どちらも**、成り立つかな'] : null,
  ];
  const use = ng.filter((n): n is Ng => !!n).slice(0, 3);
  return use.length >= 2 ? choose('この連立方程式の解は、どれ？', p(x, y), use) : null;
}

export class Flow {
  readonly b = steps();
  readonly S: Simul;
  /** いままでにできた式（つぎの手でも、上に出しておく） */
  private cur: Line[] = [];
  private ans = '';
  /** x、y に単位があるか（「大きい数」などには無い） */
  private unit = true;
  constructor(S: Simul) {
    this.S = S;
  }
  /** 1. 図に整理する（図だけの行） */
  draw(o: StepO): this {
    this.b.start([], { label: '図に整理する', goal: o.goal ?? '分かっていることを、図に整理する', desc: o.desc, ...rest(o) });
    return this;
  }
  /** 2. x、y をきめる。x、y は「りんごの個数」のようなことば、ux、uy は単位 */
  let(x: string, ux: string, y: string, uy: string, o: Omit<StepO, 'desc'> & { desc?: string }): this {
    this.unit = !!(ux || uy);
    const sp = (u: string): string => (u ? ` ${u}${/[A-Za-z]$/.test(u) ? ' ' : ''}` : '');
    this.b.add([say(`${x}を $#a{x}$${sp(ux)}、`), say(`${y}を $#c{y}$${sp(uy)}${uy ? '' : ' '}とする`)], {
      label: 'x、y をきめる',
      goal: '分からない2つの数を、x、y とおく',
      desc: o.desc ?? '分からない数が2つなので、文字も2つ使う。図では、$x$ が青、$y$ が緑',
      ...qz(o as StepO),
      ...rest(o as StepO),
    });
    return this;
  }
  /** 3. ほかの量を、x、y で表す。できた式は、上に残す */
  put(lines: Line | Line[], o: StepO & { label: string; goal: string }): this {
    this.b.add([...this.cur, ...[lines].flat()], { label: o.label, goal: o.goal, desc: o.desc, ...qz(o), ...rest(o) });
    return this;
  }
  /** 2つの手で1まとまり（A の代金 → B の代金） */
  put2(o: { label: string; goal: string; desc: string; quiz?: Quiz[] }, list: { lines: Line[]; o: StepO & { label: string } }[]): this {
    this.b.group({ label: o.label, goal: o.goal, desc: o.desc, ...(o.quiz?.length ? { quiz: o.quiz } : {}) });
    for (const s of list) this.b.step([...this.cur, ...s.lines], { label: s.o.label, desc: s.o.desc, ...rest(s.o) });
    return this;
  }
  /** 4・5. 式をつくる。raw は、整理する前の形で見せたいとき（省くと、連立方程式の部品の形） */
  eq(i: 0 | 1, o: StepO & { raw?: Line }): this {
    const l = o.raw ?? this.S.lines()[i];
    this.cur = i ? [this.cur[0], l] : [l];
    this.b.add(this.cur, { label: o.label ?? (i ? '2つめの式をつくる' : '1つめの式をつくる'), goal: o.goal ?? (i ? 'もう1つ、等しい関係を見つける' : '等しい関係を、1つ見つける'), desc: o.desc, ...qz(o), ...rest(o) });
    return this;
  }
  /** 式の形を、計算しやすくする（両辺を100倍・10倍、かっこをはずす など）。このあとは、連立方程式の部品の形になる */
  tidy(o: StepO & { label: string; badge?: string; line?: Line[] }): this {
    this.cur = o.line ?? this.S.lines();
    this.b.add(this.cur, { label: o.label, goal: o.goal ?? '計算しやすい形にする', desc: o.desc, ...(o.badge ? { badge: o.badge } : {}), ...qz(o), ...rest(o) });
    return this;
  }
  /** 6. 連立方程式を解く（「ふつう」では1行）。fig は、いまの様子から図をつくる */
  solve(fig: (k: Kn) => Scene): this {
    this.S.solve(this.b, { fold: true, fig: (v) => ({ fig: fig({ ...(v.known.x ? { x: v.known.x } : {}), ...(v.known.y ? { y: v.known.y } : {}), ...(v.on !== undefined && v.at !== 'done' ? { on: v.on } : {}), ...(['stack', 'flip', 'zero', 'sum'].includes(v.at) && !v.known.x && !v.known.y ? { both: true } : {}) }) }) });
    return this;
  }
  /** 7. 問題に合うか確かめる */
  check(lines: Line | Line[], o: StepO & { ok?: boolean }): this {
    const ok = o.ok !== false;
    this.b.add(lines, { label: o.label ?? (ok ? '問題に合うか確かめる' : '問題に合わない'), goal: o.goal ?? (ok ? 'x と y の値が、問題に合うか確かめる' : 'この x と y で、よいかを確かめる'), desc: o.desc, ...qz(o), ...rest(o) });
    return this;
  }
  /** 8. 答える */
  answer(t: string, o: StepO & { lines?: Line[] }): this {
    this.ans = t;
    this.b.add([...(o.lines ?? []), say(t)], { label: '答える', goal: o.goal ?? (this.unit ? 'きかれたことに、単位をつけて答える' : 'きかれたことに、ことばで答える'), desc: o.desc, ...qz(o), ...rest(o) });
    return this;
  }
  /** 共通の部品が作った問い・「なぜ？」を、文章題の数に合わせる */
  private fit(s: KitSolution): KitSolution {
    const q = pairQuiz(this.S);
    const t = trim(s);
    return q ? { ...t, G: t.G.map((g) => (g.quiz?.some((z) => z.q === 'この連立方程式の解は、どれ？') ? { ...g, quiz: q } : g)) } : t;
  }
  /** 答えが、問題に合わなかったとき */
  none(t: string, o: { desc: string; check: string }): KitSolution {
    this.b.add(say(t), { label: 'この数だと、あり得ない', goal: '解が、答えとして使えるかを考える', desc: o.desc });
    return this.fit(this.b.done({ answer: t, check: o.check, doneGoal: '解が問題に合うかまで、確かめられた！' }));
  }
  done(check: string): KitSolution {
    return this.fit(this.b.done({ answer: this.ans, check, doneGoal: 'きかれたことに答えられた！' }));
  }
}

/** 札のついた式の行。x の項は青、y の項は緑、数は黄（連立方程式の部品と同じ見た目）。
 *  tidy で部品の形に変わるときに、項がその場で変わって見えるように、同じ順でならべる */
export const cardEq = (x: string, y: string, r: string, tag: string): Line => eq(`&x{${x}}&y{${y}}`, `&c{${r}}`, '=', { tag });

/* ---- 図：1つ分の札を、x 個と y 個ならべる ---- */

export interface Side {
  /** 1つ分の中身。値段などの文字か、数だけならべる丸 */
  v: string;
  dots?: number;
  pen: Pen;
  /** 下に書くことば */
  label: string;
  /** 分かったあとの個数 */
  n?: number;
}
const UW = (s: Side): number => (s.dots ? 9 + 9 * (s.dots > 3 ? Math.ceil(s.dots / 2) : s.dots) : Math.max(29, Math.min(44, wOf(s.v, 12) + 9)));
function unit(id: string, x: number, y: number, w: number, k: number, s: Side): El[] {
  const h = 27 * k;
  if (!s.dots)
    return [circ(id, at(x + w / 2, y + h / 2), Math.min(w, h) / 2 - 0.5, { pen: s.pen, fill: 0.16, w: 1.7, enter: 'fade', ...(w > h * 1.15 ? { r: w / 2 - 0.5, ry: h / 2 - 0.5 } : {}) }), ...(k > 0.62 ? [txt(`${id}-t`, at(x + w / 2, y + h / 2), s.v, { size: Math.min(12, (12 * (w - 5)) / wOf(s.v, 12)) })] : [])];
  const cols = s.dots > 3 ? Math.ceil(s.dots / 2) : s.dots;
  const els: El[] = [boxAt(id, x, y, w, h, { pen: s.pen, fill: 0.12, w: 1.6, enter: 'fade' })];
  for (let i = 0; i < s.dots; i++) {
    const r = Math.floor(i / cols);
    els.push(dotp(`${id}-${i}`, at(x + w / 2 + ((i % cols) - (cols - 1) / 2) * 9 * k, y + h / 2 + (s.dots > 3 ? (r - 0.5) * 11 * k : 0)), { r: 3.4 * k, pen: s.pen, enter: 'fade' }));
  }
  return els;
}
/** 左に A の札、右に B の札。個数が分かるまでは、とちゅうを「…」にする。分かったら、ほんとうの数だけならべる。高さはいつも同じ */
export function units(id: string, y: number, A: Side, B: Side): Block {
  const els: El[] = [];
  const both = [A, B];
  const w = both.map(UW);
  const known = both.every((s) => s.n !== undefined && s.n >= 0 && Number.isInteger(s.n));
  /* 2段に入る大きさをさがす */
  let k = 0;
  if (known)
    for (const c of [1, 0.9, 0.8, 0.7, 0.6, 0.5]) {
      const [a, b] = both.map((s, i) => s.n! * (w[i] * c + 3));
      const cut = PW * 2 - 2 * Math.max(...w) * c;
      if (a + b <= PW || a + b <= cut) {
        k = c;
        break;
      }
    }
  if (k) {
    const total = both.reduce((s, q, i) => s + q.n! * (w[i] * k + 3), 0);
    const one = total <= PW;
    let x = one ? (PW - total) / 2 : 0,
      row = 0;
    const y0 = one ? y + 15 : y;
    both.forEach((s, i) => {
      for (let j = 0; j < s.n!; j++) {
        if (x + w[i] * k > PW + 0.5) {
          x = 0;
          row++;
        }
        els.push(...unit(`${id}${i}-${j}`, x, y0 + row * 30 * Math.max(k, 0.9), w[i] * k, k, s));
        x += w[i] * k + 3;
      }
    });
    both.forEach((s, i) => els.push(txt(`${id}${i}-b-t`, at(i ? 245 : 82, y + 74), s.label, { size: 13.5, bold: true, pen: s.pen })));
    return { els, h: y + 84 };
  }
  both.forEach((s, i) => {
    const x0 = i ? 172 : 0,
      W = 155,
      m = Math.max(1, Math.min(3, Math.floor((W - 24 - w[i]) / (w[i] + 3))));
    const all = m * (w[i] + 3) + 24 + w[i],
      off = x0 + (W - all) / 2;
    for (let j = 0; j < m; j++) els.push(...unit(`${id}${i}-${j}`, off + j * (w[i] + 3), y + 15, w[i], 1, s));
    els.push(txt(`${id}${i}-e`, at(off + m * (w[i] + 3) + 10.5, y + 29), '…', { size: 17, bold: true, pen: s.pen }));
    els.push(...unit(`${id}${i}-${m}`, off + all - w[i], y + 15, w[i], 1, s));
    els.push(...brace(`${id}${i}-b`, off, off + all, y + 47, s.label, { down: true, pen: s.pen, bold: true }));
  });
  return { els, h: y + 84 };
}
/** 10 ずつなどの刻みの乱数 */
export const by = (t: Tools, a: number, b: number, step: number): number => t.ri(Math.ceil(a / step), Math.floor(b / step)) * step;
