/* この単元の中で使う、「文章題の型」の形と、小さな道具。
 * 1つの型（代金と個数、追いつく、食塩水…）は、入力・出題・読みとり・問題文・解き方を、1つの Word にまとめて書く。 */
import { Q, type Rat } from '../../core/rational.ts';
import type { Tools } from '../../kit/rng.ts';
import type { Kind, KitSolution, Point, Quiz, Why } from '../../kit/theme.ts';
import type { Vals } from '../../kit/vals.ts';
import { nMx, nTxt } from '../../math/num.ts';

export interface Word<P> {
  kind: Kind;
  /** 出題 */
  make: (t: Tools) => Vals;
  /** 打ったもの → 問題 */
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

/** 自然数（1, 2, 3…）か */
export const isNat = (q: Rat): boolean => q.d === 1 && q.n > 0;
export const isPos = (q: Rat): boolean => q.n > 0;
/** JS の数として（図の長さに使う） */
export const num = (q: Rat): number => q.n / q.d;
/** 式の中の数。割り切れるものは小数で書く */
export const nd = (q: Rat | number): string => nMx(typeof q === 'number' ? Q(q) : q, true);
/** タイトルに入れる、ただの文字の数 */
export const td = (q: Rat | number): string => nTxt(typeof q === 'number' ? Q(q) : q, true);
/** 太字の中や、ただの文字で書く数。分数は a/b の形、マイナスは「−」 */
export const bd = (q: Rat): string => (nd(q).includes('[') ? `${q.n < 0 ? '−' : ''}${Math.abs(q.n)}/${q.d}` : nd(q).replace('-', '−'));
/** 割り切れない分数の答えにつける「（およそ 4.7 点）」。割り切れる数なら '' */
export const about = (q: Rat, unit: string): string => (nd(q).includes('[') ? `（およそ ${(Math.round((q.n / q.d) * 10) / 10).toString().replace('-', '−')} ${unit}）` : '');
/** 負の数を、かけ算の中に置くとき（かっこをつける） */
export const pd = (q: Rat): string => (q.n < 0 ? `(${nd(q)})` : nd(q));

/** 係数と文字の項。係数が 1 のときは、1 を書かない（「1x」ではなく「x」）。係数は、数でも、記法の文字（'0.3'、'[1/2]'）でもよい */
export const nx = (n: number | string, v: string = 'x'): string => (`${n}` === '1' ? v : `${n}` === '-1' ? `-${v}` : `${n}${v}`);
/** ことばの中に置く式。たし算・ひき算が入っているときだけ、かっこをつける（「$(1200+500x)$ 円」「$500x$ 円」） */
export const inP = (e: string): string => (/[+-]/.test(e.slice(1)) ? `(${e})` : e);
/** 0 でない項だけを + でつなぐ（ぜんぶ 0 なら '0'）。「0+x」「3000+0」のような書き方にしないため */
export const sumE = (...ts: (number | string | false)[]): string => ts.filter((t) => t && `${t}` !== '0').join('+') || '0';
/** 式を k 倍した形。たし算・ひき算が入っていればかっこをつけ、数で始まる項なら × を書く（「2(x+5)」「2×300x」「2x」） */
export const timesE = (k: number | string, e: string): string => (/[+-]/.test(e.slice(1)) ? `${k}(${e})` : /^[\d[]/.test(e) ? `${k}×${e}` : `${k}${e}`);

/** 文の中の単位。英字の単位のあとに、かなが続くときの空きをつける（「600 m から」「8 分から」） */
export const sp = (unit: string): string => (/[A-Za-z]$/.test(unit) ? `${unit} ` : unit);

/* ---- 数と単位を、はなさない ---- */

/** 文（rich）の「$120$ 円」を、「120 円」（行の変わらない空き）にする。
 *  式の部品（$…$）のすぐあとでは、いつでも行が変わってよいことになっているので、
 *  そのままだと、スマホで「120」と「円」が別の行に分かれて、読みにくいことがある。
 *  x の式も入っている文（「120 円が x 個で、120x 円」）は、式とのつながりが見えるように、そのままにする。
 *  「。」で区切った1文ずつに見るので、となりの文に x の式があっても、数だけの文は地の文の数字になる */
export function glue(s: string): string {
  const parts = s.match(/[^。\n]*[。\n]|[^。\n]+$/g) ?? [s];
  /* 1文の中で $ の数が合わないのは、式の中に「。」があるとき。そのときは、分けずに見る */
  return parts.some((p) => p.split('$').length % 2 === 0) ? glueOne(s) : parts.map(glueOne).join('');
}
function glueOne(s: string): string {
  const ps = s.split('$');
  /* 記法の "…" や '…' の中のことば・単位は、文字式の文字ではない */
  const letters = ps.some((p, i) => i % 2 === 1 && /[a-z]/i.test(p.replace(/"[^"]*"|'[^']*'/g, '')));
  const words = ps.filter((_, i) => i % 2 === 0).join('').trim();
  if (ps.length < 3 || !words || letters) return tieUnit(s);
  let out = ps[0];
  for (let i = 1; i < ps.length; i += 2) out += (/^-?\d+(\.\d+)?$/.test(ps[i]) ? ps[i].replace('-', '−') : `$${ps[i]}$`) + ps[i + 1];
  return tieUnit(out);
}
/** 途中で行が変わると読みにくいことば。字の間に、行を変えない印（U+2060。見えない）を入れる */
const NOUN = /正方形|正三角形|正六角形|長方形|方程式|食塩水|なぜ|はっきり/g;
/** 地の文の「5 個」「1個 80 円」「分速 60 m」「A さん」「＝ 速さ」の空きを、行の変わらない空きにする（式の中はそのまま） */
const tieUnit = (s: string): string =>
  s
    .split('$')
    .map((p, i) => (i % 2 ? p : p.replace(/(\d) (?=[^\s\d])/g, '$1\u00a0').replace(/(\d[個人本冊枚分]|[分時]速|毎分) (?=\d)/g, '$1\u00a0').replace(/([A-Z]) (?=さん)/g, '$1\u00a0').replace(/([＝＋×÷]) (?=\S)/g, '$1\u00a0').replace(NOUN, (w) => [...w].join('\u2060')).replace(/本(?=1冊)/g, '本\u2060')))
    .join('$');
/** 答えが2つあるとき（「りんご 4 個、みかん 6 個」）は、名前と数をはなさない。1行（全角 max 文字分）に入らない長さなら、「、」のあとで改行する。
 *  改行しないと、「えん／ぴつ 8 本」のように、ことばの途中で行が変わることがある */
function tiePair(s: string, max: number): string {
  const ps = s.split('、').map((p) => p.replace(/ (?=\*\*)/g, '\u00a0'));
  if (ps.length !== 2) return s;
  const w = [...ps.join('、').replace(/\*\*/g, '')].reduce((a, c) => a + (c > '\u2e80' ? 1 : 0.56), 0);
  return ps.join(w > max ? '、\n' : '、');
}
const glueWhy = (w: Why): Why => ({
  ...w,
  title: tieUnit(w.title),
  rule: glue(w.rule),
  ...(w.warn ? { warn: glue(w.warn) } : {}),
  blocks: w.blocks.map((b) => ('text' in b ? { text: glue(b.text) } : b.note ? { ...b, note: glue(b.note) } : b)),
});
const glueQuiz = (q: Quiz): Quiz => ({ ...q, ...(q.q ? { q: glue(q.q) } : {}), ok: glue(q.ok), ng: q.ng.map((n) => ({ a: glue(n.a), why: glue(n.why) })), ...(q.good ? { good: glue(q.good) } : {}) });
/** 1問の中の文を、ぜんぶ glue にとおす */
export const glueAll = (s: KitSolution): KitSolution => ({
  ...s,
  S: s.S.map((r) => ({ ...r, lines: r.lines.map((l) => (l.kind === 'text' ? { ...l, t: r.label === '答える' ? tiePair(glue(l.t), 17) : glue(l.t) } : l)), desc: glue(r.desc), ...(r.why ? { why: glueWhy(r.why) } : {}) })),
  G: s.G.map((g) => ({ ...g, goal: glue(g.goal), desc: glue(g.desc), ...(g.quiz ? { quiz: g.quiz.map(glueQuiz) } : {}) })),
  answer: tiePair(tieUnit(s.answer), 11),
  ...(s.check ? { check: glue(s.check) } : {}),
});
/** まとめの1項目の文も、同じように */
export const gluePoint = (p: Point): Point => ({
  ...p,
  text: glue(p.text),
  ...(p.warn ? { warn: glue(p.warn) } : {}),
  ...(p.lab ? { lab: { ...p.lab, say: (v) => glue(p.lab!.say(v)) } } : {}),
});

/** 分（有理数）→「21 分」「21 と 9/11 分」。記法つき。
 *  帯分数の、整数と分数の間には、細い空き（U+2009）を入れる。空きが無いと、文字だけにしたとき（読み上げなど）に「164/11」と読めてしまう */
export function mixed(q: Rat): string {
  if (q.d === 1) return `$${q.n}$`;
  const w = Math.floor(q.n / q.d);
  return w ? `$${w}"\u2009"[${q.n - w * q.d}/${q.d}]$` : `$[${q.n}/${q.d}]$`;
}
/** 0 より大きい数のならびから、刻み step のものをえらぶ */
export const steps10 = (t: Tools, a: number, b: number, step: number = 10): number => t.ri(Math.ceil(a / step), Math.floor(b / step)) * step;
