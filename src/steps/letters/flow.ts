/* 数量を文字の式で表す問題の、解き方の流れ。どの場面（代金・速さ・割合…）でも、同じ順番・同じ言葉で出す。画面には依存しない。
 *
 *   図に整理する →（単位や割合をなおす）→ ことばの式 → 数と文字をあてはめる → 文字式のきまりで書く → 単位をつけて答える
 *   等式・不等式は、ことばの式のかわりに「どちらがどれだけ大きいか」を先に決めて、最後に左右をつなぐ。 */
import type { Tools } from '../../kit/rng.ts';
import type { EdNode } from '../../core/step.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { calc0, ctr, eq, say, type Line } from './lines.ts';
import type { Kind, KitSolution, Quiz, Why } from '../../kit/theme.ts';
import { nodesStr, vals, type Vals } from '../../kit/vals.ts';
import { varsOf, type E } from '../../math/ast.ts';
import { nMx } from '../../math/num.ts';
import type { Scene } from './el.ts';
import { evalQ } from './evals.ts';
import { rangeFig, REL, type Rel } from './figs.ts';
import { Q, qFrom, qmul, type Rat } from './rat.ts';
import { err, PEN, readE, sumMx, treeOf, type Look } from './tree.ts';
import { explicit } from './value.ts';
import { bMul, Writer } from './write.ts';
import { wFront, wOmit } from './whys.ts';

/** 1つの型（入力の形・読み方・問題文・解き方）。theme.ts で、1つの単元にまとめる */
export interface Mod<P> {
  kind: Kind;
  make(t: Tools, lv: number): Vals;
  read(v: Vals): P;
  text(p: P): string;
  ask(p: P): string;
  start(p: P): string;
  solve(p: P): KitSolution;
  preview?: (p: P) => Scene;
}
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnyMod = Mod<any>;

/* ---- 欄：数か文字 ---- */

export type Env = Record<string, Rat>;
export interface Amt {
  /** 記法（120、x、2a） */
  mx: string;
  /** 文章の中に置く形 */
  t: string;
  /** 数ならその値、文字なら null */
  q: Rat | null;
  n: number | null;
}
/** 数か、文字1つ（2a のように、数のついた文字もよい）を読む。sample は、文字のときに、たしかめで入れてみる数 */
export function amt(a: readonly EdNode[], name: string, env: Env, sample: number, o: { int?: boolean; max?: number; min?: number; zero?: boolean } = {}): Amt {
  if (!a.length) throw err(`${name}が空です。数か文字を入れてください`);
  const s = nodesStr(a);
  if (/^[0-9.]+$/.test(s)) {
    if (!/^\d+(\.\d+)?$/.test(s)) throw err(`${name}の、小数点の位置を確認してください`);
    if (s.replace('.', '').length > 6) throw err(`${name}の数が大きすぎます。6けたまでにしてください`);
    if (/^0\d/.test(s)) throw err(`${name}が、0 で始まる数になっています。はじめの 0 を消してください`);
    const q = qFrom(s),
      n = q.n / q.d;
    if (n === 0 && !o.zero) throw err(`${name}は、0 より大きい数にしてください`);
    if (o.int && q.d !== 1) throw err(`${name}は、整数か文字で入れてください`);
    if (o.max !== undefined && n > o.max) throw err(`${name}は、${o.max} 以下の数か、文字にしてください`);
    if (o.min !== undefined && n < o.min) throw err(`${name}は、${o.min} 以上の数か、文字にしてください`);
    return { mx: s, t: `$${s}$`, q, n };
  }
  const m = /^(\d{1,4}(?:\.\d+)?)?([a-z])$/.exec(s);
  if (!m) throw err(s.includes('-') ? `${name}に、負の数や − のある式は入れられません。数か、文字1つにしてください` : `${name}には、数か、文字1つを入れてください（例：120、x、2a）`);
  if (m[1] && /^0/.test(m[1]) && Number(m[1]) === 0) throw err(`${name}は、0 より大きい数にしてください`);
  if (m[1] === '1') throw err(`${name}の「${s}」は、1 をはぶいて「${m[2]}」と入れてください`);
  if (!env[m[2]]) env[m[2]] = Q(sample);
  return { mx: s, t: `$${s}$`, q: null, n: null };
}
export function needLetter(as: readonly Amt[]): void {
  if (as.every((a) => a.q)) throw err('数だけでは、文字の式になりません。どれか1つを文字にしてください（例：x）');
}
/** 使う文字をえらぶ（同じ文字が2回出ないように） */
export const twoLetters = (t: Tools): [string, string] => t.pick([['a', 'b'], ['x', 'y'], ['a', 'b'], ['m', 'n'], ['p', 'q']] as const) as unknown as [string, string];
export const letter = (t: Tools): string => t.pick(['x', 'a', 'x', 'n', 'y', 'b']);

/* ---- 式に数を入れてみる ---- */

const dcm = (env: Env): Look['sub'] => Object.fromEntries(Object.entries(env).map(([k, v]) => [k, { v, dec: v.d !== 1 }]));
export const exprE = (s: string): E => readE(vals('x', [s]).f[0], '式');
/** 式に数を入れた形（× はぜんぶ書く） */
export const subst = (s: string, env: Env): string => sumMx(explicit(treeOf(exprE(s)), [bMul]), { pen: false, sub: dcm(env) });
export const evalAt = (s: string, env: Env): Rat => evalQ(exprE(s), env);
export const envText = (env: Env): string =>
  Object.entries(env)
    .map(([k, v]) => `$${k}=${nMx(v, true)}$`)
    .join('、');
/** 式に出てくる文字だけの env */
const only = (s: string, env: Env): Env => Object.fromEntries([...varsOf(exprE(s))].sort().filter((v) => env[v]).map((v) => [v, env[v]]));

/** 「なぜ、文字を使うの？」：1、2、3… と数を入れた式をならべて、同じ形だと気づかせる */
export function wLetter(expr: string, unit: string = ''): Why {
  const v = varsOf(exprE(expr)).filter((x) => x !== 'π')[0] ?? 'x';
  const tail = unit ? `${unit}` : '';
  return why(
    'なぜ、文字を使うの？',
    `$${v}$ は、まだ決まっていない数を入れる箱。どんな数でも、1つの式でまとめて表せる。`,
    [{ lines: [1, 2, 3].map((k) => calc0(`${subst(expr, { [v]: Q(k) })}`)).concat(calc0(expr)), note: `$${v}$ が 1、2、3 のときの式。変わるのは、数を入れる所だけ。だから、そこを $${v}$ と書いておく${tail ? `（単位は $${tail}$）` : ''}` }],
    '文字は、1つの決まった数の名前ではないよ。いろいろな数を入れてよい。',
  );
}

/** 太字。式（$…$）の所は太字にできないので、ことばの所だけに分けてつける */
export const bold = (s: string): string =>
  s
    .split('$')
    .map((p, i) => (i % 2 ? `$${p}$` : p.trim() ? p.replace(/^(\s*)(.*?)(\s*)$/s, '$1**$2**$3') : p))
    .join('');

/* ---- 数量を表す ---- */

export interface Pre {
  lines: Line | Line[];
  label: string;
  goal: string;
  desc: string;
  why?: Why;
  quiz?: Quiz[];
}
export interface Qty {
  /** 求める量の名前（代金） */
  what: string;
  /** 図。0 はじめ、1 ことばの式、2 あてはめた、3 答え */
  fig: (stage: number) => Scene;
  look: string;
  /** 単位や割合を、先になおす手 */
  pre?: Pre[];
  words: string;
  wordsDesc: string;
  wordsNg: [string, string][];
  wordsWhy?: Why;
  wordsQ?: string;
  /** × ÷ を使った式 */
  expr: string;
  exprDesc: string;
  exprNg: [string, string][];
  exprWhy?: Why;
  unit: string;
  env: Env;
  /** たしかめの文に、足すこと */
  note?: string;
  /** 答えの前につけることば */
  lead?: string;
  collect?: boolean;
}
const name = (s: string): string => `"${s}"`;
const dollar = (a: [string, string][]): [string, string][] => a.map(([x, w]) => [`$${x}$`, w]);

/** 同じ値の式を、まちがいに入れない */
export const sameVal =
  (env: Env) =>
  (a: string, b: string): boolean => {
    const f = (s: string, k: number): number => {
      try {
        const e = exprE(s.replace(/\$/g, ''));
        /* 文字の順をそろえてから数を決める。出てきた順のままだと、x+y と y+x で、ちがう数が入ってしまう */
        const q = evalQ(e, Object.fromEntries([...varsOf(e)].sort().map((v, i) => [v, qmul(env[v] ?? Q(7, 3), Q(k + i, 3))])));
        return q.n / q.d;
      } catch {
        return NaN;
      }
    };
    return [4, 7].every((k) => Math.abs(f(a, k) - f(b, k)) < 1e-9);
  };

export function pres(b: Builder, pre: Pre[] | undefined, fig: Scene): void {
  for (const p of pre ?? []) b.add(p.lines, { label: p.label, goal: p.goal, desc: p.desc, quiz: p.quiz, why: p.why, fig, fresh: true });
}
/** 式をあてはめて、文字式のきまりで書く所まで。できた式の木を返す */
export function writeOut(b: Builder, q: { what: string; expr: string; env: Env; exprDesc: string; exprNg: [string, string][]; exprWhy?: Why; collect?: boolean; again?: boolean }, f2: Scene, f3: Scene): string {
  const tree = treeOf(exprE(q.expr));
  const L = name(q.what);
  b.add(eq(L, sumMx(tree, PEN)), {
    label: '数と文字をあてはめる',
    goal: 'ことばの所に、数や文字を入れる',
    desc: q.exprDesc,
    quiz: choose(`${q.what}を表す式は、どれ？`, `$${q.expr}$`, dollar(q.exprNg), undefined, sameVal(q.env)),
    why: q.again ? undefined : (q.exprWhy ?? wLetter(q.expr)),
    fig: f2,
  });
  const w = new Writer(b, tree, { line: (m) => eq(L, m), collect: q.collect !== false, ...(q.again ? { seen: new Set([wOmit.title, wFront.title]) } : {}), fold: { goal: '文字式のきまりどおりに、すっきり書く', desc: '× や ÷ を使わない形になおす' } });
  const from = b.done({ answer: '' }).S.length;
  w.run();
  b.done({ answer: '' })
    .S.slice(from)
    .forEach((s) => (s.fig = f3));
  return w.text;
}
/** 単位をつけた答え。項が2つ以上なら、（ ）でまとめる */
export const withUnit = (ans: string, unit: string): string => (!unit ? ans : `${treeOf(exprE(ans)).length > 1 ? `(${ans})` : ans}${unit}`);
const wUnit = (ans: string, unit: string): Why =>
  why(
    'なぜ、単位の前にかっこをつけるの？',
    '＋ や − のある式は、（ ）で1つのまとまりにしてから、単位をつける。',
    [{ lines: [ctr(`(${ans})${unit}`)], note: '（ ）が無いと、うしろの項だけに、単位がついているように見える' }],
    'かけ算やわり算だけの式なら、（ ）は要らない。単位を書きわすれないようにしよう。',
  );

export function solveQty(q: Qty): KitSolution {
  const b = steps();
  b.start([], { label: '図に整理する', desc: q.look, goal: `${q.what}の求め方を考える`, fig: q.fig(0) });
  pres(b, q.pre, q.fig(0));
  b.add(eq(name(q.what), q.words), {
    label: 'ことばの式をつくる',
    goal: '計算のしかたを、ことばで考える',
    desc: q.wordsDesc,
    quiz: choose(q.wordsQ ?? `${q.what}は、どう計算する？`, `$${q.words}$`, dollar(q.wordsNg)),
    why: q.wordsWhy,
    fig: q.fig(1),
    fresh: true,
  });
  const ans = writeOut(b, q, q.fig(2), q.fig(3));
  const many = treeOf(exprE(ans)).length > 1;
  const full = withUnit(ans, q.unit);
  if (q.unit)
    b.add(ctr(`${sumMxOf(ans, many)}${q.unit}`), {
      label: '単位をつけて答える',
      goal: '単位をつけて、答えの形にする',
      desc: many ? '＋ や − のある式だから、（ ）でまとめて単位をつける' : '式に単位をつけて、答えにする',
      why: many ? wUnit(ans, q.unit) : undefined,
      quiz: many ? choose('単位のつけ方で、正しいのは？', `$${full}$`, [[`$${ans}${q.unit}$`, 'これでは、うしろの項だけに単位がついて見えるよ'], [`$${ans}$`, '何の数かが分かるように、単位もつけよう']]) : [],
      fig: q.fig(3),
    });
  const env = only(q.expr, q.env),
    v = evalAt(q.expr, env);
  const dec = nMx(v, true);
  return b.done({
    answer: `${q.lead ?? ''}$${full}$`,
    check: `数を入れてみよう。${envText(env)} なら、もとの式は $${subst(q.expr, env)}=${dec}$。答えの式に入れても $${nMx(evalAt(ans, env), true)}$ で、同じになる。${q.note ?? ''}`,
    doneGoal: '文字の式で表せた！',
  });
}
/** できた式を、色つきで（新しい id は自動でつく） */
const sumMxOf = (s: string, par: boolean): string => {
  const m = sumMx(treeOf(exprE(s)), PEN);
  return par ? `(${m})` : m;
};

/* ---- 等式・不等式 ---- */

export interface RelQ {
  /** 比べる量（左辺） */
  what: string;
  /** 左辺の × ÷ の式 */
  expr: string;
  exprDesc: string;
  exprNg: [string, string][];
  exprWhy?: Why;
  /** 右辺（記法）と、ことば */
  right: string;
  rightT: string;
  /** 右辺も、きまりどおりに書く必要があるときの、もとの式と名前 */
  rightExpr?: { what: string; expr: string; desc: string; ng?: [string, string][] };
  rel: Rel;
  /** 問題の文の中の、大小を表すことば（「以下」「買えた」など） */
  cue: string;
  cueWhy?: Why;
  look: string;
  fig: (stage: number) => Scene;
  pre?: Pre[];
  env: Env;
  /** たしかめで入れてみる数の、上の限り（点数なら 100） */
  cap?: number;
  /** たしかめ：ほかの書き方や、読み返し */
  note: string;
}
/** ことばで読むとき */
export const relWord = (r: Rel, right: string): string => (r === 'eq' ? `${right}と等しい` : r === 'ge' ? `${right}以上` : r === 'le' ? `${right}以下` : r === 'gt' ? `${right}より大きい` : `${right}未満`);

export const wRel = (r: Rel): Why =>
  r === 'eq'
    ? why(
        '＝ は、「答えは」のしるし？',
        '等号 ＝ は、左と右が**等しい**ことを表す。＝ を使った式を**等式**という。',
        [
          { lines: [ctr('3+4=7'), ctr('7=3+4'), ctr('3+4=9-2')], note: 'どれも正しい等式。左と右が、同じ大きさなら使える' },
          { text: '＝ の左がわの式を**左辺**、右がわの式を**右辺**、合わせて**両辺**という。左辺と右辺を入れかえても、等式は正しい。' },
        ],
        '両辺の単位は、そろえておこう。',
      )
    : why(
        r === 'ge' || r === 'gt' ? '「以上」と「より大きい」は、どうちがう？' : '「以下」と「未満」は、どうちがう？',
        r === 'ge' || r === 'gt' ? '「以上」は、その数を**ふくむ**。「より大きい」は、**ふくまない**。' : '「以下」は、その数を**ふくむ**。「未満」と「より小さい」は、**ふくまない**。',
        r === 'ge' || r === 'gt'
          ? [
              { fig: rangeFig('ge', '10', '10 以上（10 も入る）'), note: '$x≧10$。● は、その数をふくむしるし。10、11、12.5 など' },
              { fig: rangeFig('gt', '10', '10 より大きい'), note: '$x>10$。○ は、その数をふくまないしるし。10 は入らない' },
            ]
          : [
              { fig: rangeFig('le', '10', '10 以下（10 も入る）'), note: '$x≦10$。● は、その数をふくむしるし。10、9、3.5 など' },
              { fig: rangeFig('lt', '10', '10 未満'), note: '$x<10$。○ は、その数をふくまないしるし。10 は入らない' },
            ],
        '記号は、**大きいほうへ口を開く**。$x≧10$ なら、大きいのは $x$ のほう。',
      );

/** 記号のまちがいのならび。ふくむ・ふくまないの取りちがえ → 向き → ＝ */
const REL_SAY: Record<Rel, string> = { eq: '', ge: 'その数と同じか、それより大きい（同じ数もふくむ）', le: 'その数と同じか、それより小さい（同じ数もふくむ）', gt: 'その数より大きい（同じ数はふくまない）', lt: 'その数より小さい（同じ数はふくまない）' };
export function relNg(r: Rel, L: string, R: string): [string, string][] {
  const w = (x: Rel, m: string): [string, string] => [`$${L}${REL[x].s}${R}$`, m];
  const inc = 'その数をふくむかどうかを、もう一度見よう';
  const dir = '大きいほうへ、口が開くよ。どちらが大きいかな';
  const e = '等しいとはかぎらないよ。大小の関係だから、不等号を使おう';
  switch (r) {
    case 'ge':
      return [w('gt', inc), w('le', dir), w('eq', e)];
    case 'gt':
      return [w('ge', inc), w('lt', dir), w('eq', e)];
    case 'le':
      return [w('lt', inc), w('ge', dir), w('eq', e)];
    case 'lt':
      return [w('le', inc), w('gt', dir), w('eq', e)];
    default:
      return [w('ge', '「ちょうど同じ」だから、不等号ではないよ'), w('lt', '「ちょうど同じ」だから、不等号ではないよ')];
  }
}
/** たしかめで入れてみる数の候補。きりのよい数だけ */
const NICE: number[] = [...Array(50).keys()].map((i) => i + 1).concat([...Array(45).keys()].map((i) => 60 + i * 10), [...Array(90).keys()].map((i) => 550 + i * 50));
const holds = (r: Rel, d: number): boolean => (r === 'eq' ? d === 0 : r === 'ge' ? d >= 0 : r === 'le' ? d <= 0 : r === 'gt' ? d > 0 : d < 0);
/** 「たとえば」の文。左辺と右辺に数を入れて、関係が成り立つ例を見せる。きりのよい例が無いときは、出さない */
function example(q: RelQ, L: string, R: string): string {
  const vs = [...varsOf(exprE(q.expr))].sort(),
    base = { ...only(q.expr, q.env) };
  const s = REL[q.rel].s;
  /* 右辺が文字1つだけのとき（代金は y 円以下、など）は、その文字がどんな数になるかを言う */
  if (/^[a-z]$/.test(R) && !vs.includes(R)) {
    const v = evalAt(q.expr, base),
      back = { eq: '$', ge: '$ 以下の数', le: '$ 以上の数', gt: '$ より小さい数', lt: '$ より大きい数' }[q.rel];
    return `たとえば ${envText(base)} なら、${q.what}は $${subst(q.expr, base)}=${nMx(v, true)}$。このとき $${R}$ は、$${nMx(v, true)}${back}${q.rel === 'eq' ? ' になる' : 'になる'}。`;
  }
  /* 式に、はじめに出てくる文字（1個の値段など）を動かす */
  const v0 = /[a-z]/.exec(q.expr)?.[0];
  if (!v0) return '';
  let best: { env: Env; d: number; l: Rat; r: Rat } | null = null;
  /* ちょうど同じになる数より、少しだけはなれた数のほうが、大小が分かりやすい。小数になる例は、なるべくさける */
  const costOf = (d: number, l: Rat): number => (Math.abs(d) || (q.rel === 'eq' ? 0 : 1e6)) + (l.d === 1 ? 0 : 1e5);
  for (const n of q.cap ? Array.from({ length: q.cap }, (_, i) => i + 1) : NICE) {
    const env: Env = { ...q.env, [v0]: Q(n) };
    try {
      const l = evalAt(q.expr, env),
        r = evalAt(R, env),
        d = l.n / l.d - r.n / r.d;
      /* 0 以下の代金や、長い小数になる例は、見せない */
      if (l.n <= 0 || 10 % l.d || !holds(q.rel, d)) continue;
      if (!best || costOf(d, l) < costOf(best.d, best.l)) best = { env, d, l, r };
    } catch {
      /* わり算ができない数は、とばす */
    }
  }
  if (!best) return '';
  const { env, l, r } = best,
    both = Object.fromEntries([...new Set([...vs, ...varsOf(exprE(R))])].sort().filter((x) => env[x]).map((x) => [x, env[x]]));
  const right = q.rightExpr ? `、${q.rightExpr.what}は $${subst(q.rightExpr.expr, only(q.rightExpr.expr, env))}=${nMx(r, true)}$` : '';
  void L;
  return `たとえば ${envText(both)} なら、${q.what}は $${subst(q.expr, only(q.expr, env))}=${nMx(l, true)}$${right}。$${nMx(l, true)}${s}${nMx(r, true)}$ だから、たしかに成り立つ。`;
}
export function solveRel(q: RelQ): KitSolution {
  const b = steps(),
    s = REL[q.rel].s;
  b.start([], { label: '図に整理する', desc: q.look, goal: 'どの量と、どの量をくらべるかを見つける', fig: q.fig(0) });
  pres(b, q.pre, q.fig(0));
  b.add(eq(name(q.what), q.rightT, s), {
    label: q.rel === 'eq' ? '等しい2つを見つける' : '大小の関係をつかむ',
    goal: q.rel === 'eq' ? '等しい2つの量を、＝ でむすぶ' : 'どちらが大きいかを、不等号で表す',
    desc: q.rel === 'eq' ? `${q.cue}から、左と右は等しい。＝ でむすぶ` : `${q.cue}ことを表すのは、$${s}$。${REL_SAY[q.rel]}`.replace('」こと', '」'),
    quiz: choose(q.rel === 'eq' ? '関係を表すのは、どれ？' : `${q.cue}を表すのは、どれ？`, `$${name(q.what)}${s}${q.rightT}$`, relNg(q.rel, name(q.what), q.rightT)),
    why: q.cueWhy ?? wRel(q.rel),
    fig: q.fig(1),
    fresh: true,
  });
  const L = writeOut(b, q, q.fig(2), q.fig(3));
  let R = q.right;
  if (q.rightExpr) {
    const r = q.rightExpr;
    R = writeOut(b, { what: r.what, expr: r.expr, env: q.env, exprDesc: r.desc, exprNg: r.ng ?? [], again: true }, q.fig(3), q.fig(3));
  }
  const paint = (x: string): string => sumMx(treeOf(exprE(x)), PEN);
  const mash = L.replace(/([0-9]+)([a-z])([+-])([0-9]+)$/, (_, p: string, v: string, o: string, r: string) => `${o === '+' ? Number(p) + Number(r) : Math.abs(Number(p) - Number(r))}${v}`);
  b.add(eq(paint(L), paint(R), s), {
    label: q.rel === 'eq' ? '等式にする' : '不等式にする',
    goal: '左と右の式を、記号でつなぐ',
    desc: `左がわ（左辺）は${q.what}、右がわ（右辺）は $${q.rightExpr ? q.rightExpr.what : q.rightT}$。${q.rel === 'eq' ? '＝' : '不等号'}でつなぐ。単位は書かない`,
    quiz: choose(q.rel === 'eq' ? '等式で表すと、どれ？' : '不等式で表すと、どれ？', `$${L}${s}${R}$`, [...(mash !== L ? ([[`$${mash}${s}${R}$`, '文字のある項と、数だけの項は、まとめられないよ']] as [string, string][]) : []), ...relNg(q.rel, L, R)]),
    why: whyRead(q),
    fig: q.fig(4),
  });
  return b.done({
    answer: `$${L}${s}${R}$`,
    check: `式を読みかえすと、「${q.what}は、$${q.rightExpr ? q.rightExpr.what : q.rightT}$ ${tailWord(q.rel, q.what)}」。問題の文と合っている。\n${example(q, L, R)}${q.note}`,
    doneGoal: q.rel === 'eq' ? '関係を、等式で表せた！' : '関係を、不等式で表せた！',
  });
}
/** 読みかえすときのことば。代金なら「高い・安い」、時間や道のりなら「長い・短い」 */
function tailWord(r: Rel, what: string): string {
  const [up, low] = /代金|平均/.test(what) ? ['高い', what === '平均点' ? '低い' : '安い'] : /時間|道のり/.test(what) ? ['長い', '短い'] : /重さ/.test(what) ? ['重い', '軽い'] : ['大きい', '小さい'];
  return { eq: 'と等しい', ge: '以上', le: '以下', gt: `より${up}`, lt: `より${low}` }[r];
}
function whyRead(q: RelQ): Why {
  if (q.rel === 'eq')
    return why(
      '等式は、1通りだけ？',
      '同じ関係を、べつの形の等式で書くこともできる。どれも正しい。',
      [
        { lines: [ctr('1000-3a=b'), ctr('3a+b=1000'), ctr('1000=3a+b')], note: '「出したお金 − 代金 ＝ おつり」「代金 ＋ おつり ＝ 出したお金」。同じことを言っている' },
      ],
      '等式や不等式には、単位を書かない。そのかわり、両辺の単位をそろえておくよ。',
    );
  return why(
    'このあと、文字の値を求めるの？',
    '不等式は、**関係を表す**のが目的。ここでは、式がつくれたら、それが答え。',
    [
      { lines: [ctr(`x${REL[q.rel].s}10`), ctr(`10${REL[flipRel(q.rel)].s}x`)], note: '左右を入れかえるときは、記号の向きも変える。大きいほうへ口が開いているのは同じ' },
    ],
    '不等号の向きは、「大きいほうに口を開く」でたしかめよう。',
  );
}
export const flipRel = (r: Rel): Rel => ({ eq: 'eq', ge: 'le', le: 'ge', gt: 'lt', lt: 'gt' })[r] as Rel;
export { ctr, eq, say, choose, why, steps };
