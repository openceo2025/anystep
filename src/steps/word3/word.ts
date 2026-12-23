/* 二次方程式の文章題の、どの型でも使う道具。画面には依存しない。
 *
 * 1つの型（連続する数、道のはば、箱…）は、入力・出題・読みとり・問題文・解き方を、1つの Word にまとめて書く。
 * どの型も、流れは同じ：
 *   図に整理する → x をきめる → x で表す → 方程式をつくる → 二次方程式を解く → 問題に合う解をえらぶ → 答える
 * 「問題に合う解をえらぶ」は、この単元のいちばん大事な所。solvePick が、解を1つずつ図に入れて、合うか合わないかを見せる。 */
import { Q, type Rat, qadd, qmul } from '../../core/rational.ts';
import { at } from '../../figure/chart.ts';
import type { P2 } from '../../figure/geom.ts';
import { dim, poly, txt, type DimEl, type El, type Scene, type TxtEl } from '../../figure/scene.ts';
import { choose, why, type Ng } from '../../kit/build.ts';
import { say, type Line } from '../../kit/line.ts';
import { oneMx, sameQuad, type Quad } from '../../kit/quad.ts';
import type { Tools } from '../../kit/rng.ts';
import type { Story } from '../../kit/story.ts';
import type { Kind, KitSolution, Quiz, Why, WhyBlock } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import type { Vals } from '../../kit/vals.ts';
import { plain } from '../../math/m.ts';
import { nMx, nTxt } from '../../math/num.ts';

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

export const num = (q: Rat): number => q.n / q.d;
/** 式の中の数。割り切れるものは小数で書く */
export const nd = (q: Rat | number): string => nMx(typeof q === 'number' ? Q(q) : q, true);
/** タイトルに入れる、ただの文字の数 */
export const td = (q: Rat | number): string => nTxt(typeof q === 'number' ? Q(q) : q, true);
/** 係数と文字の項（「1x」ではなく「x」） */
export const nx = (n: Rat | number, v: string = 'x'): string => (nd(n) === '1' ? v : nd(n) === '-1' ? `-${v}` : `${nd(n)}${v}`);
/** x + d の形。d が 0 なら x だけ */
export const plus = (v: string, d: Rat | number): string => {
  const s = nd(d);
  return s === '0' ? v : s.startsWith('-') ? `${v}${s}` : `${v}+${s}`;
};
/** たし算・ひき算の入った式には、かっこをつける */
export const br = (e: string): string => (/[+-]/.test(e.slice(1)) ? `(${e})` : e);
/** 小数第1位までの、だいたいの数（図や説明に）。0.1 より小さい数は「およそ 0」にならないように、もう少しくわしく書く */
export const r1 = (v: number): string => {
  const k = v !== 0 && Math.abs(v) < 0.095 ? (Math.abs(v) < 0.0095 ? (Math.abs(v) < 0.00095 ? 10000 : 1000) : 100) : 10;
  return nd(Q(Math.round(v * k), k));
};

/* ---- 二次方程式の解 ---- */

export interface Rt {
  /** 解の記法 */
  mx: string;
  /** 値（ふつうの数） */
  v: number;
  /** 0 小さいほう、1 大きいほう */
  i: number;
  /** √ をふくまない解なら、その値 */
  rat: Rat | null;
  /** k × 解 ＋ d の記法（「よこ ＝ 20 − 2x」の値などを、√ のままでも書けるように） */
  lin: (k: Rat | number, d: Rat | number) => string;
}
const q1 = (v: Rat | number): Rat => (typeof v === 'number' ? Q(v) : v);
export function rootsOf(q: Quad): Rt[] {
  const R = q.roots;
  return R.nums.map((v, i) => {
    const s = R.nums.length > 1 && i === 0 ? -1 : 1;
    const lin = (k: Rat | number, d: Rat | number): string => {
      const p = qadd(qmul(R.p, q1(k)), q1(d)),
        c = qmul(R.c, q1(k));
      if (R.n === 1 || c.n === 0) return nd(qadd(p, qmul(c, Q(s))));
      /* k が負のときは、± の向きが入れかわる */
      return c.n < 0 ? oneMx(p, Q(-c.n, c.d), R.n, s === 1 ? -1 : 1) : oneMx(p, c, R.n, s as 1 | -1);
    };
    return { mx: lin(1, 0), v, i, rat: R.n === 1 || R.c.n === 0 ? qadd(R.p, qmul(R.c, Q(s))) : null, lin };
  });
}
/** √ や、割り切れない分数の値につける「（およそ 2.8）」。そのまま読める数なら '' */
export const approx = (mx: string, v: number, unit: string = ''): string => (/[√[]/.test(mx) ? `（およそ $${r1(v)}$${unit ? ` ${unit}` : ''}）` : '');
/** 整数の解か（√ のある解は、整数ではない） */
export const isInt = (r: Rt): boolean => r.rat?.d === 1;

/* ---- 解をえらぶ ---- */

export interface Judge {
  ok: boolean;
  /** 合うわけ・合わないわけ（その問題の言葉で、1文） */
  say: string;
  /** 合わない解をえらんだ人への一言（答えを言わずに、見る所を伝える） */
  hint?: string;
  /** 合う解を、問題の文に入れて確かめた式 */
  lines?: Line[];
  fig?: Scene;
  tween?: (t: number) => Scene;
  ms?: number;
}
export interface PickOpt {
  /** x が表しているもの（「道のはば」など） */
  what: string;
  judge: (r: Rt) => Judge;
  why: Why;
  v?: string;
  /** 両方とも合うのに、片方だけをえらんだ人への一言 */
  both?: string;
}
/** 二次方程式を解いて（「ふつう」では1行）、解を1つずつ、問題に合うか見る。合った解を返す。
 *  合う解が無いときは、「この数だと…」の手（Story の none）を、使う型のほうで足す */
export function solvePick(s: Story, q: Quad, o: PickOpt): Rt[] {
  const v = o.v ?? 'x',
    rs = rootsOf(q),
    sym = rs.length === 2 && q.roots.p.n === 0;
  /* x=±6 の形の答えでは、共通の部品の問いに「x=−6、x=6」という正しい選択肢がまざる。だから、ここだけ自分で作る */
  q.solve(s.b, { fold: true, ...(sym ? { quiz: false } : {}) });
  if (sym) {
    const a = rs[1],
      R = q.roots,
      sq = Q(R.n * R.c.n ** 2, R.c.d ** 2);
    s.b.ask(
      chooseVal('この方程式の解は、どれ？', `$${v}=±${a.mx}$`, [
        [`$${v}=${a.mx}$`, '2乗すると正の数になる数は、もう1つあるよ。負の数も考えよう'],
        [`$${v}=±${nd(sq)}$`, `それは $${v}^2$ の値だよ。2乗してその数になる数をさがそう`],
        [`$${v}=±${nd(qmul(sq, Q(1, 2)))}$`, '「2でわる」のではなく、「2乗してその数になる」数だよ'],
      ]),
    );
  }
  const js = rs.map((r) => ({ r, j: o.judge(r) }));
  const good = js.filter((x) => x.j.ok),
    bad = js.filter((x) => !x.j.ok);
  if (!js.length) return [];
  /* 合わない解を先に見る。最後の図が、答えの図になるように */
  const order = [...bad, ...good];
  const eqn = (r: Rt): string => `$${v}=${r.mx}$`;
  const label = (r: Rt): string => {
    const t = `${v}＝${plain(r.mx)} をためす`;
    if ([...t].length <= 16 && !r.mx.includes('√')) return t;
    return js.length < 2 ? '解をためす' : r.i ? '大きいほうの解' : '小さいほうの解';
  };
  let quiz: Quiz[] = [];
  if (js.length === 2) {
    const [a, b] = js;
    const only = (x: typeof a, y: typeof a): Ng => [`${eqn(x.r)} だけ`, !x.j.ok ? (x.j.hint ?? 'その解を、問題の文に入れてみよう') : (o.both ?? `もう1つの解 ${eqn(y.r)} も、問題の文に入れてみよう`)];
    const all: Ng = ['2つとも合う', bad[0]?.j.hint ?? '1つずつ、問題の文に入れてみよう'],
      none: Ng = ['どちらも合わない', '1つずつ、問題の文に入れてみよう'];
    const ok = good.length === 2 ? all[0] : good.length === 1 ? `${eqn(good[0].r)} だけ` : none[0];
    quiz = choose(`${o.what}として、合うのはどれ？`, ok, [only(b, a), only(a, b), all, none]);
  }
  const conc = good.length === 2 ? '2つとも、問題に合う' : good.length === 1 ? (bad.length ? `${eqn(bad[0].r)} は合わない。${eqn(good[0].r)} を答えに使う` : `${eqn(good[0].r)} は、問題に合う`) : js.length === 2 ? 'どちらの解も、問題に合わない' : 'この解は、問題に合わない';
  s.b.group({ label: '問題に合う解をえらぶ', goal: '解が、問題に合うかどうかを確かめる', desc: conc, quiz });
  const lines: Line[] = [];
  order.forEach(({ r, j }, i) => {
    lines.push(say(`${eqn(r)}${approx(r.mx, r.v)} は ${j.ok ? '#c{**合う**}' : '#e{**合わない**}'}`));
    s.b.step([...lines, ...(j.lines ?? [])], { label: label(r), desc: j.say, ...(i === 0 ? { why: o.why } : {}), ...(j.fig ? { fig: j.fig } : {}), ...(j.tween ? { tween: j.tween, ms: j.ms ?? 1200 } : {}) });
  });
  return good.map((x) => x.r);
}
/** 解をえらぶわけ。rule に、その問題の決まりを1文で */
export const whyPick = (rule: string, blocks: WhyBlock[], warn?: string): Why =>
  why('なぜ、解をそのまま答えにしないの？', rule, [...blocks, { text: '方程式に書いたのは、数の関係だけ。「自然数」「長さは正の数」のような**問題の決まり**は、式の中に入っていない。だから、最後に自分で確かめる。' }], warn ?? '「負の数は、いつも捨てる」ではない。問題の文に入れてみて、決めよう。');

/* ---- 問いを作る ---- */

const math = (s: string): string => `$${s}$`;
type NgE = readonly ([string, string] | null | undefined | false)[];
const wrap = (ng: NgE): (Ng | null)[] => ng.map((n) => (n ? [math(n[0]), n[1]] : null));
/** 式をえらぶ問い（式は $ をつけずに書く）。値が正解と等しいまちがいは、自動で除く */
export const askE = (q: string, ok: string, ng: NgE, good?: string): Quiz[] => chooseVal(q, math(ok), wrap(ng), good);
/** 2つの方程式が、同じ解をもつか（読めない式なら false） */
const same = (a: string, b: string): boolean => {
  try {
    return sameQuad(a, b);
  } catch {
    return false;
  }
};
/** 方程式をえらぶ問い。正解と同じ解をもつ方程式も、まちがいから除く */
export const askQ = (ok: string, ng: NgE, good?: string): Quiz[] => chooseVal('方程式は、どれ？', math(ok), wrap(ng.filter((n) => n && !same(ok, n[0]))), good);

/** 答えにならんだものを、ばらばらにして、順番をそろえる（「140 円 と 160 円」と「160 円 と 140 円」は同じ答え） */
export const ansSet = (s: string): string =>
  s
    .split(/、または|と|、/)
    .map((x) => x.replace(/[\s$\u00a0\u2060]/g, ''))
    .filter(Boolean)
    .sort()
    .join('|');
/** さいごの問い「きかれたことに、どう答える？」。ならべる順番だけがちがう、正しい答えは、まちがいから自動で除く */
export const askAns = (ok: string, ng: (Ng | null | undefined | false)[]): Quiz[] => choose('きかれたことに、どう答える？', ok, ng.filter((n): n is Ng => !!n && ansSet(n[0]) !== ansSet(ok)));

/* ---- 図の小さな部品（座標は px。左上が (0, 0)） ---- */

export const lab = (id: string, x: number, y: number, v: string, o: Partial<Omit<TxtEl, 'k' | 'id'>> = {}): El => txt(id, at(x, y), v, { size: 14, enter: 'fade', ...o });
export const path = (id: string, ps: readonly (readonly [number, number])[], o: Parameters<typeof poly>[2] = {}): El =>
  poly(
    id,
    ps.map((p): P2 => at(p[0], p[1])),
    { enter: 'fade', ...o },
  );
/** 四角 [左, 上, はば, 高さ] の、4つの辺のどれかに、長さをつける。t 上、b 下、l 左、r 右 */
export function side(id: string, w: 't' | 'b' | 'l' | 'r', [x, y, W, H]: readonly [number, number, number, number], v: string, o: Partial<Omit<DimEl, 'k' | 'id' | 'a' | 'b' | 'v'>> = {}): El {
  const [A, B] = w === 't' ? [at(x, y), at(x + W, y)] : w === 'b' ? [at(x + W, y + H), at(x, y + H)] : w === 'l' ? [at(x, y + H), at(x, y)] : [at(x + W, y), at(x + W, y + H)];
  /* 左右では、文字のはばの半分だけ外へ出さないと、文字が辺にかかる */
  const wide = [...v.replace(/#[a-g]\{|["'{}]/g, '')].reduce((s, c) => s + (c > '\u2e80' ? 1 : /[+\-=]/.test(c) ? 0.95 : 0.55), 0) * (o.size ?? 13.5);
  const off = Math.max(o.off ?? 13, w === 'l' || w === 'r' ? wide / 2 + 9 : 0);
  return dim(id, A, B, v, { size: 13.5, enter: 'fade', ...o, off });
}
/** 図のすみに置く「合う」「合わない」の札 */
export const stamp = (x: number, y: number, ok: boolean, o: Partial<Omit<TxtEl, 'k' | 'id'>> = {}): El => txt('stamp', at(x, y), ok ? '合う' : '合わない', { size: 15, bold: true, pen: ok ? 'c' : 'e', enter: 'pop', ...o });
/** 0〜1 を、はじめと終わりがゆっくりになるように */
export const soft = (t: number): number => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, t)))) / 2;

/* ---- 行の変わり方 ---- */

const NOUN = /正方形|長方形|方程式|対角線|自然数|なぜ/g;
/** 地の文の「5 個」「秒速 3 cm」の空きと、よく出ることばの途中では、行を変えない。見えない印（U+00A0・U+2060）を入れるだけ */
const tieText = (p: string): string => p.replace(/(\d) (?=[^\s\d])/g, '$1\u00a0').replace(NOUN, (m) => [...m].join('\u2060'));
/** 1文の中に文字式が無ければ、数だけの $…$ を、ただの数字にする。
 *  $…$ のすぐあとでは、いつも行が変わりうるので、「10／円値上げ」のように、数と単位がはなれてしまう */
function tieOne(s: string): string {
  const ps = s.split('$');
  const letters = ps.some((p, i) => i % 2 === 1 && /[a-z]/i.test(p.replace(/"[^"]*"|'[^']*'/g, '')));
  if (ps.length < 3 || letters) return ps.map((p, i) => (i % 2 ? p : tieText(p))).join('$');
  let out = ps[0];
  for (let i = 1; i < ps.length; i += 2) out += (/^-?\d+(\.\d+)?$/.test(ps[i]) ? ps[i].replace('-', '−') : `$${ps[i]}$`) + ps[i + 1];
  return out
    .split('$')
    .map((p, i) => (i % 2 ? p : tieText(p)))
    .join('$');
}
const tie = (s: string): string => {
  const parts = s.match(/[^。\n]*[。\n]|[^。\n]+$/g) ?? [s];
  return parts.some((p) => p.split('$').length % 2 === 0) ? tieOne(s) : parts.map(tieOne).join('');
};
/** 答えの欄は字が大きい。1行に入らないときは、「、」か「（およそ」の所で行を変える */
function tieAns(s: string): string {
  if (s.includes('\n')) return s;
  const wide = [...s.replace(/[$*'"]/g, '')].reduce((a, c) => a + (c > '\u2e80' ? 1 : 0.56), 0);
  if (s.includes('（およそ')) return s.replace('（およそ', '\n（およそ');
  return wide > 9 && s.split('、').length === 2 ? s.replace('、', '、\n') : s;
}
const tieWhy = (w: Why): Why => ({ ...w, title: tie(w.title), rule: tie(w.rule), ...(w.warn ? { warn: tie(w.warn) } : {}), blocks: w.blocks.map((b) => ('text' in b ? { text: tie(b.text) } : b.note ? { ...b, note: tie(b.note) } : b)) });
/** 1問の中の文を、ぜんぶ tie にとおす */
export const tieAll = (s: KitSolution): KitSolution => ({
  ...s,
  S: s.S.map((r) => ({ ...r, desc: tie(r.desc), ...(r.why ? { why: tieWhy(r.why) } : {}) })),
  G: s.G.map((g) => ({ ...g, goal: tie(g.goal), desc: tie(g.desc) })),
  answer: tieAns(s.answer),
  ...(s.check ? { check: tie(s.check) } : {}),
});
export const tieAsk = tie;
