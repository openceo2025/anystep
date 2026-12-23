/* 確率の単元で共通に使うもの：条件（以上・倍数など）、確率の式、約分、たしかめ、よく使う「なぜ？」。
 *
 * どの問題も、同じ形の式を少しずつうめていく：
 *   確率 = 当てはまる数／全部の数 → 当てはまる数／36 → 4／36 → 1／9
 * 分母は #a{青}、分子は #b{だいだい}。図のますの色と、いつも同じ。 */
import { gcd, Q, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import { choose, why, type Builder } from '../../kit/build.ts';
import { ctr, eq, say, type Line } from '../../kit/line.ts';
import type { Ask, Kind, KitSolution, Quiz, Why } from '../../kit/theme.ts';
import { rInt, type Vals } from '../../kit/vals.ts';
import { barsFig, massFig, wholeFig } from './figs.ts';

/** 1つの型ぶんの定義。theme.ts が集めて、1つの単元にする */
export interface KD<P = any> {
  kind: Kind;
  read(v: Vals): P;
  text(p: P): string;
  ask(p: P): Ask;
  start(p: P): string;
  solve(p: P): KitSolution;
}
export const kd = <P>(d: KD<P>): KD => d as KD;
export const no = (m: string): UserError => new UserError(m);
export const S = String;
export const range = (n: number, from: number = 0): number[] => Array.from({ length: n }, (_, i) => i + from);
export const D6 = range(6, 1);
type Ng = [string, string];

/* ---- 太字 ----
 * 太字の ** … ** や色ペン #a{…} の中に式（$…$）があると、記法が読めない。式の前後でいったん切る。 */
const penCut = (s: string): string =>
  s.replace(/#([abcdeg])\{([^{}$]*\$[^{}]*)\}/g, (_all, c: string, x: string) =>
    x
      .split(/(\$[^$]*\$)/)
      .map((t) => (t.startsWith('$') ? `$#${c}{${t.slice(1, -1)}}$` : t.trim() ? `#${c}{${t}}` : t))
      .join(''),
  );
export const bold = (s: string): string =>
  penCut(s).replace(/\*\*((?:[^*])+?)\*\*/g, (all, x: string) =>
    x.includes('$')
      ? x
          .split(/(\$[^$]*\$)/)
          .map((t) => {
            if (t.startsWith('$') || !t.trim()) return t;
            const [, a, m, z] = /^(\s*)([^]*?)(\s*)$/.exec(t)!;
            return `${a}**${m}**${z}`;
          })
          .join('')
      : all,
  );
const boldWhy = (w: Why): Why => ({ ...w, rule: bold(w.rule), ...(w.warn ? { warn: bold(w.warn) } : {}), blocks: w.blocks.map((b) => ('text' in b ? { text: bold(b.text) } : b.note ? { ...b, note: bold(b.note) } : b)) });
/** 解き方の文を、まとめて直す */
export const boldSol = (k: KitSolution): KitSolution => ({
  ...k,
  S: k.S.map((x) => ({ ...x, desc: bold(x.desc), ...(x.why ? { why: boldWhy(x.why) } : {}) })),
  G: k.G.map((x) => ({ ...x, desc: bold(x.desc), goal: bold(x.goal) })),
});

/* ================ 条件 ================ */

export type CondK = 'eq' | 'ge' | 'le' | 'mul' | 'div' | 'even' | 'odd' | 'prime';
export interface Cond {
  c: CondK;
  n: number;
}
export const COND_ITEMS = [
  { v: 'eq', t: 'になる' },
  { v: 'ge', t: '以上になる' },
  { v: 'le', t: '以下になる' },
  { v: 'mul', t: 'の倍数になる' },
  { v: 'div', t: 'の約数になる' },
  { v: 'even', t: '（偶数になる）' },
  { v: 'odd', t: '（奇数になる）' },
  { v: 'prime', t: '（素数になる）' },
];
export const COND_KS = COND_ITEMS.map((x) => x.v) as CondK[];
export const COND_NOTE = '偶数・奇数・素数のときは、条件の数の欄は空のままでよい';
export const needN = (c: CondK): boolean => !['even', 'odd', 'prime'].includes(c);
export function readCond(v: Vals, i: number, c: CondK, name: string = '条件の数'): Cond {
  if (!needN(c)) return { c, n: 0 };
  if (!v.f[i].length) throw no(`${name}が空です。数を入れてください`);
  return { c, n: rInt(v.f[i], name, { min: c === 'mul' || c === 'div' ? 1 : 0, max: 999 }) };
}
export const isPrime = (v: number): boolean => v > 1 && range(Math.max(0, Math.floor(Math.sqrt(v)) - 1), 2).every((d) => v % d !== 0);
export function ok({ c, n }: Cond, v: number): boolean {
  switch (c) {
    case 'eq':
      return v === n;
    case 'ge':
      return v >= n;
    case 'le':
      return v <= n;
    case 'mul':
      return v % n === 0;
    case 'div':
      return v > 0 && n % v === 0;
    case 'even':
      return v % 2 === 0;
    case 'odd':
      return v % 2 === 1;
    default:
      return isPrime(v);
  }
}
/** 「$5$ 以上」「$3$ の倍数」「素数」 */
export const condT = ({ c, n }: Cond): string => ({ eq: `$${n}$`, ge: `$${n}$ 以上`, le: `$${n}$ 以下`, mul: `$${n}$ の倍数`, div: `$${n}$ の約数`, even: '偶数', odd: '奇数', prime: '素数' })[c];
/** タイトル用（ただの文字） */
export const condP = (c: Cond): string => condT(c).replace(/\$/g, '').replace(/ /g, '');
/** その条件を、言いかえた説明 */
export function condHint({ c, n }: Cond, zero: boolean = false): string {
  switch (c) {
    case 'ge':
      return `「$${n}$ 以上」は、$${n}$ も入る`;
    case 'le':
      return `「$${n}$ 以下」は、$${n}$ も入る`;
    case 'mul':
      return `$${n}$ の倍数は、$${n}$ でわり切れる数${zero ? '（$0$ も入る）' : ''}`;
    case 'div':
      return `$${n}$ の約数は、$${n}$ をわり切れる数。$1$ と $${n}$ も約数`;
    case 'even':
      return `偶数は、$2$ でわり切れる数${zero ? '（$0$ も偶数）' : ''}`;
    case 'odd':
      return '奇数は、$2$ でわり切れない数';
    case 'prime':
      return '素数は、$1$ とその数のほかに約数がない数。$1$ は素数ではない';
    default:
      return `ちょうど $${n}$ だけを数える`;
  }
}

/* ================ 確率の式 ================ */

const word = (s: string): string => `"${s}"`;
/** 確率 = 分子／分母。まだ分からない所は、ことばのまま */
export const pEq = (n: string | null, d: string | null, L: string = '確率'): Line => eq(word(L), `[#b{${n ?? word('当てはまる数')}}/#a{${d ?? word('全部の数')}}]`);
/** 分数の記法。約分しない */
export const fr = (n: number, d: number): string => (d === 1 ? S(n) : `[${n}/${d}]`);
export const qMx = (q: Rat): string => fr(q.n, q.d);
/** 確率を %（約）で */
export const pct = (n: number, d: number): string => {
  const x = Math.round((1000 * n) / d) / 10;
  return S(x);
};

/** 確率をえらぶ問い（約分する前の形） */
export function askP(hit: number, tot: number, extra: readonly (Ng | null | false)[] = [], q: string = '確率を表す分数は、どれ？'): Quiz[] {
  const rest = tot - hit;
  return choose(q, `$[${hit}/${tot}]$`, [
    ...extra,
    rest > 0 && rest !== tot && hit > 0 ? [`$[${hit}/${rest}]$`, '分母は、残りの数ではなく「全部の数」だよ'] : null,
    hit > 0 && hit !== tot ? [`$[${tot}/${hit}]$`, '上と下が逆だよ。確率は、1 より大きくならない'] : null,
    rest !== hit && rest > 0 ? [`$[${rest}/${tot}]$`, 'それは、当てはまらないほうの確率だよ'] : null,
    [`$[1/${tot + 1}]$`, '上は「当てはまる数」、下は「全部の数」だよ'],
  ]);
}
/** 数をえらぶ問い。ng が足りないときは、1つちがいでおぎなう */
export function askN(q: string, okN: number, ng: readonly ([number, string] | null | false)[], unit: string = '通り', near: string = q.includes('全部で') ? '1つちがい。もれや重なりが無いか、見なおそう' : '図を、はしから順に数えなおしてみよう'): Quiz[] {
  const u = (n: number): string => `$${n}$ ${unit}`;
  const list: (Ng | null | false)[] = ng.map((x) => x && (x[0] >= 0 ? [u(x[0]), x[1]] : null));
  return choose(q, u(okN), [...list, [u(okN + 1), near], okN > 0 ? [u(okN - 1), near] : null]);
}

const whyP = (hit: number, tot: number): Why =>
  why(
    'なぜ、分数で確率が出せるの？',
    `$${tot}$ 通りの **どれも同じくらい起こりやすい** から。確率は「全部のうちの、どれだけか」で表せる。`,
    [{ fig: massFig(Math.min(hit, tot), tot, { foot: `"全部 "#a{${tot}}" のうち、"#b{${hit}}` }), note: `ます1つが1通り。どのますも、当たりやすさは同じ` }, ...(tot > hit && hit > 0 ? [{ text: `分母を、残りの $${tot - hit}$ にしないこと。「全部のうち」だから、分母は $${tot}$。` }] : [])],
    '起こりやすさがちがうものを、1通りずつに数えると、この式は使えない。',
  );
const whyZero = (tot: number): Why => why('確率が 0 って、どういうこと？', '当てはまる場合が1つもない。**決して起こらない** ことの確率は $0$。', [{ fig: massFig(0, tot, { foot: '"色のつくますが、1つもない"' }), note: `$${tot}$ 通りのうち $0$ 通りだから、$[0/${tot}]=0$` }]);
const whyOne = (tot: number): Why => why('確率が 1 って、どういうこと？', '全部の場合が当てはまる。**かならず起こる** ことの確率は $1$。', [{ fig: massFig(tot, tot, { foot: '"ぜんぶのますに、色がつく"' }), note: `$${tot}$ 通りのうち $${tot}$ 通りだから、$[${tot}/${tot}]=1$` }], '「かならず」は $100$ ではなく $1$。確率は $0$ 以上 $1$ 以下の数で表す。');
export const whyReduce = (hit: number, tot: number): Why => {
  const g = gcd(hit, tot);
  return why('約分しても、同じ確率なの？', '同じ。分け方の細かさがちがうだけで、**全体のうちの大きさ** は変わらない。', [{ play: [barsFig(hit, tot, hit / g, tot / g, false), barsFig(hit, tot, hit / g, tot / g, true)], note: `$[${hit}/${tot}]$ と $${fr(hit / g, tot / g)}$ は、色のついた長さが同じ`, ms: 900 }]);
};

export interface FinOpt {
  fig?: Scene;
  /** 式にするときの説明 */
  desc?: string;
  quiz?: Quiz[];
  why?: Why;
  /** 式の左がわのことば（確率） */
  name?: string;
  /** 約分したあとの図 */
  goal?: string;
}
/** 「確率の式にする → 約分する」。答え（記法）を返す */
export function finish(b: Builder, hit: number, tot: number, o: FinOpt = {}): string {
  const nm = o.name ?? '確率';
  b.add([pEq(S(hit), S(tot), nm)], {
    label: '確率の式にする',
    goal: o.goal ?? '全部のうち、どれだけかを分数にする',
    desc: o.desc ?? `全部で #a{$${tot}$ 通り}、当てはまるのは #b{$${hit}$ 通り}`,
    why: o.why ?? whyP(hit, tot),
    quiz: o.quiz ?? askP(hit, tot),
    ...(o.fig ? { fig: o.fig } : {}),
  });
  return reduce(b, hit, tot, nm);
}
/** 約分する（0・1 になるときは、その意味を説明する） */
export function reduce(b: Builder, hit: number, tot: number, nm: string = '確率'): string {
  const L = word(nm);
  if (hit === 0) {
    b.add([eq(L, '0')], { label: '0 になる', goal: '分数を、1つの数にする', desc: `$0÷${tot}=0$。決して起こらない`, why: whyZero(tot), quiz: choose('この確率は、どれ？', '$0$', [['$1$', '1 は「かならず起こる」ときの確率だよ'], [`$[1/${tot}]$`, '当てはまる場合は、1つもなかったよ']]) });
    return '0';
  }
  if (hit === tot) {
    b.add([eq(L, '1')], { label: '1 になる', goal: '分数を、1つの数にする', desc: `$${tot}÷${tot}=1$。かならず起こる`, why: whyOne(tot), quiz: choose('この確率は、どれ？', '$1$', [['$100$', '確率は 0 以上 1 以下の数で表すよ'], ['$0$', '0 は「決して起こらない」ときの確率だよ']]) });
    return '1';
  }
  const g = gcd(hit, tot);
  if (g === 1) return fr(hit, tot);
  const n = hit / g,
    d = tot / g;
  b.group({
    label: '約分する',
    goal: '分数を、いちばんかんたんな形にする',
    desc: `上と下を $${g}$ でわる`,
    quiz: choose('約分すると、どれ？', `$${fr(n, d)}$`, [n !== hit ? [`$[${n}/${tot}]$`, '下の数も、同じ数でわろう'] : null, d !== hit ? [`$[${hit}/${d}]$`, '上の数も、同じ数でわろう'] : null, [`$[${n}/${d + 1}]$`, `上と下を、どちらも $${g}$ でわってみよう`]]),
  });
  b.step([eq(L, `[#b{~{${hit}}{${n}}}/#a{~{${tot}}{${d}}}]`)], { label: `上と下を ${g} でわる`, desc: `$${hit}÷${g}=${n}$、$${tot}÷${g}=${d}$`, why: whyReduce(hit, tot) });
  b.step([eq(L, fr(n, d))], { label: '答えの形にする', desc: 'これ以上は約分できないので、これが答え' });
  return fr(n, d);
}

/** たしかめ：当てはまらないほうも数えて、合計が全部になるか */
export function chk(hit: number, tot: number, extra: string = ''): string {
  const rest = tot - hit;
  const r = hit === 0 ? '当てはまるものが1つも無いので、決して起こらない。確率は $0$。' : rest === 0 ? '当てはまらないものが1つも無いので、かならず起こる。確率は $1$。' : `当てはまらないほうを数えると $${rest}$ 通り。$${hit}+${rest}=${tot}$ で、数えもれも重なりもない。`;
  return extra ? `${extra}${extra.endsWith('\n') ? '' : '\n'}${r}` : r;
}

/* ================ 起こらない確率 ================ */

/** 1 からひく手。non は「起こらないほう」の数 */
export function fromOne(b: Builder, non: number, tot: number, o: { ev: string; not: string; fig: Scene; end: Scene }): string {
  const q = Q(non, tot),
    a = Q(tot - non, tot);
  b.group({
    label: '1 からひく',
    goal: `「${o.ev}」の確率を求める`,
    desc: `「${o.ev}」は、「${o.not}」が起こらないこと`,
    quiz: choose('求める確率の式は、どれ？', `$1-${qMx(q)}$`, [
      /* 1/2 のときは 1−1/2 と、0 のときは 1−0 と等しくなるものを、まちがいに入れない */
      2 * q.n !== q.d ? [`$${qMx(q)}$`, `それは「${o.not}」の確率だよ。1 からひこう`] : null,
      q.n > 0 ? [`$1+${qMx(q)}$`, '確率は 1 より大きくならないよ'] : null,
      q.n !== q.d && q.n > 0 ? [`$1÷${qMx(q)}$`, '全体の 1 から、いらない分をとりのぞこう'] : null,
    ]),
  });
  b.step([eq('"確率"', `1-${qMx(q)}`)], {
    label: '全体の 1 からひく',
    desc: '起こる確率と、起こらない確率をたすと $1$',
    fig: o.fig,
    fresh: true,
    why: why('なぜ、1 からひけばいいの？', '「起こる」か「起こらない」か、かならずどちらかになる。だから、2つの確率の和は $1$。', [{ fig: o.fig, note: `全体の $1$ から「${o.not}」の分をとると、「${o.ev}」の分が残る` }], '「少なくとも1つ」の反対は「1つもない」。「全部」ではないよ。'),
  });
  if (non > 0 && non < tot) b.step([eq('"確率"', `[${q.d}/${q.d}]-[${q.n}/${q.d}]`)], { label: '1 を分数にする', desc: `$1$ は $[${q.d}/${q.d}]$ と同じ` });
  b.step([eq('"確率"', `#b{${qMx(a)}}`)], { label: 'ひき算をする', desc: non > 0 && non < tot ? `$${q.d}-${q.n}=${a.n}$ だから、$${qMx(a)}$` : `答えは $${qMx(a)}$`, fig: o.end });
  return qMx(a);
}
/** 全体を「起こる」「起こらない」に分けた図 */
export const notFig = (non: number, tot: number, ev: string, not: string, st: 'names' | 'non' | 'all' = 'names'): Scene =>
  wholeFig(
    [
      { n: Math.max(tot - non, 0), name: `"${ev}"`, pen: 'b', ...(st === 'all' ? { v: qMx(Q(tot - non, tot)) } : { v: '"？"' }) },
      { n: Math.max(non, 0), name: `"${not}"`, pen: 'g', o: 0.12, ...(st === 'names' ? {} : { v: qMx(Q(non, tot)) }) },
    ],
    { alt: `全体の確率1を、${ev}と${not}に分けた帯` },
  );
export const whyAtLeast = (ev: string, not: string, cases: string, tot: number, non: number): Why =>
  why(
    'なぜ、反対のほうを数えるの？',
    `「${ev}」には **いろいろな場合がまじる** から、数えもれをしやすい。反対の「${not}」は $${non}$ 通りだけ。`,
    [{ fig: notFig(non, tot, ev, not) }, { text: cases }],
    '「少なくとも」と書いてあったら、反対を考えると速いことが多い。',
  );

/** 「反対のほうを数えて、1 からひく」の、ひとつづきの手 */
export function viaNot(b: Builder, o: { tot: number; non: number; ev: string; not: string; notNg: readonly Ng[]; figNon: Scene; cases: string; descNon: string; quizNon?: Quiz[]; linesNon?: Line[] }): string {
  b.add([ctr(`"起こる確率"+"起こらない確率"=1`)], {
    label: '反対を考える',
    goal: `「${o.ev}」の、反対のことがらを考える`,
    desc: `「${o.ev}」の反対は「**${o.not}**」`,
    fig: notFig(o.non, o.tot, o.ev, o.not),
    fresh: true,
    why: whyAtLeast(o.ev, o.not, o.cases, o.tot, o.non),
    quiz: choose(`「${o.ev}」の反対は、どれ？`, o.not, o.notNg),
  });
  b.add([...(o.linesNon ?? []), pEq(S(o.non), S(o.tot), '反対の確率')], {
    label: '反対のほうを数える',
    goal: `「${o.not}」の確率を求める`,
    desc: o.descNon,
    fig: o.figNon,
    fresh: true,
    quiz: o.quizNon ?? askN(`「${o.not}」のは、何通り？`, o.non, []),
  });
  if (o.non > 0 && o.non < o.tot) reduce(b, o.non, o.tot, '反対の確率');
  return fromOne(b, o.non, o.tot, { ev: o.ev, not: o.not, fig: notFig(o.non, o.tot, o.ev, o.not, 'non'), end: notFig(o.non, o.tot, o.ev, o.not, 'all') });
}

/* ================ 行の道具 ================ */

/** 「全部で 6×6=36 通り」の行 */
export const totLine = (f: string): Line => ctr(`${f}"（通り）"`);
export const sayT = (t: string): Line => say(t);
/** 行ごとに数えた数をたす式 */
export function sumLine(cs: readonly number[]): Line | null {
  const nz = cs.filter((x) => x > 0);
  if (nz.length < 2 || nz.length > 10) return null;
  return ctr(`${nz.join('+')}=#b{${nz.reduce((a, b) => a + b, 0)}}"（通り）"`);
}
/** 「数える」手の行：当てはまる数だけを書く（分数にするのは、次の手） */
export const cntLine = (hit: number, unit: string = '通り'): Line => ctr(`#b{${hit}}"（${unit}）"`);
/** 組をならべた文。多いときは、とちゅうを省く */
export function listT(xs: readonly string[], max: number = 8): string {
  return xs.length <= max ? xs.map((x) => `$${x}$`).join('、') : `${xs.slice(0, max - 1).map((x) => `$${x}$`).join('、')}、…（$${xs.length}$ 通り）`;
}
