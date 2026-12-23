/* 式で説明STEP の、共通の手。
 *
 * どの型でも、説明（答案）の組み立ては同じ：
 *   例で予想する → 文字で表す → 式をつくる → 計算する → □×(整数) の形にする → 言葉で結ぶ → 答案にまとめる
 * ここには「式をつくる」から「答案にまとめる」までの手を置く。同じ見た目・同じ言葉で出すため。
 * Shiki は、手を足しながら、答案の文（A）もいっしょにためていく。 */
import { gcd, Q, qneg } from '../../core/rational.ts';
import type { Builder } from '../../kit/build.ts';
import { choose, type Ng } from '../../kit/build.ts';
import { cards, gather, lookOf, plainMx, sumLike, termMx, termsOf, type Term } from '../../kit/algebra.ts';
import { calc, calc0, lineMinWidth, say, type Line } from '../../kit/line.ts';
import type { Ask, Kind, KitSolution, Quiz, Why } from '../../kit/theme.ts';
import type { Vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import { norm, pMxs, type Mono, type Poly } from '../../math/poly.ts';
import type { Scene } from '../../figure/scene.ts';
import { whyBare, whyFactor, whyInt, whyMinus, whyMix, whySheet } from './whys.ts';

/** 1問。題・問題文・解き方をいっしょに持つ */
export interface Job {
  text: string;
  ask: Ask;
  start: string;
  solve(): KitSolution;
}
/** 型（入力の形）と、打ったものから1問を作る関数 */
export interface Part {
  kind: Kind;
  read(v: Vals): Job;
}

/* ---- 式 ---- */

/** 係数の表から多項式を作る。鍵は 'n'・'mn'、数だけの項は '' */
export const pol = (o: Record<string, number>): Poly =>
  norm(
    Object.entries(o).map(([k, c]) => {
      const m: Record<string, number> = {};
      for (const ch of k) m[ch] = (m[ch] ?? 0) + 1;
      return { c: Q(c), m: m as Mono };
    }),
  );
/** 記法 → 多項式（かっこの無い式だけ） */
export const polOf = (s: string): Poly => norm(termsOf(s).map((t) => ({ c: t.c, m: t.m })));
export const mxOf = (p: Poly): string => (p.length ? pMxs(p) : '0');
/** × のうしろに置く式。負の数の項は、かっこに入れる（2×(-n)） */
export const par = (s: string): string => (s.startsWith('-') ? `(${s})` : s);
const isC = (m: Mono): boolean => !Object.keys(m).length;
/** 数だけの項 */
export const constOf = (p: Poly): number => p.find((t) => isC(t.m))?.c.n ?? 0;
/** 文字の項の係数の最大公約数（文字が無ければ 0） */
export const letGcd = (p: Poly): number => p.filter((t) => !isC(t.m)).reduce((g, t) => gcd(g, Math.abs(t.c.n)), 0);
/** 全部の項の係数の最大公約数 */
export const allGcd = (p: Poly): number => p.reduce((g, t) => gcd(g, Math.abs(t.c.n)), 0);
export const divBy = (p: Poly, k: number): Poly => p.map((t) => ({ c: Q(t.c.n, k), m: t.m }));
/** 数だけの項を除いた式 */
export const noConst = (p: Poly): Poly => p.filter((t) => !isC(t.m));
/** 余り（わる数より小さい、0 以上の数） */
export const mod = (a: number, q: number): number => ((a % q) + q) % q;

/** 「3の倍数」。2のときだけ「偶数（2の倍数）」とは書かず、呼ぶ側にまかせる */
export const multi = (k: number): string => `${k}の倍数`;

/* ---- 長い式を、何行かに分ける ---- */

const LIM = 19.5;
/** 項やかっこのならびを、入る長さで行に分ける。はじめの行だけ = をつけるかどうかを選べる */
export function wrap(cells: readonly string[], first: (m: string) => Line): Line[] {
  const one = first(cells.join(''));
  if (lineMinWidth(one) <= LIM) return [one];
  for (const n of [2, 3, 4]) {
    const per = Math.ceil(cells.length / n);
    const out: Line[] = [];
    for (let i = 0; i < cells.length; i += per) {
      const s = cells.slice(i, i + per).join('');
      out.push(i ? calc0(s) : first(s));
    }
    if (out.every((l) => lineMinWidth(l) <= LIM)) return out;
  }
  return cells.map((c, i) => (i ? calc0(c) : first(c)));
}

/* ---- 部品になる式（かっこつきでならべる） ---- */

export interface Bit {
  s: 1 | -1;
  ts: Term[];
}
export const bits = (es: readonly string[], sg: readonly (1 | -1)[] = []): Bit[] => es.map((e, i) => ({ s: sg[i] ?? 1, ts: termsOf(e) }));
const flipT = (t: Term): Term => ({ ...t, c: qneg(t.c) });
const lookFor = (bs: readonly Bit[]): ReturnType<typeof lookOf> => lookOf([...new Set(bs.flatMap((b) => b.ts.flatMap((t) => Object.keys(t.m))))]);
/** 'n+(n+1)+(n+2)' を、項の札で。1つの項だけなら、かっこをつけない */
function bitCells(bs: readonly Bit[], plain = false): string[] {
  const look = lookFor(bs);
  return bs.map((b, i) => {
    if (b.ts.length === 1) {
      const t = b.s < 0 ? flipT(b.ts[0]) : b.ts[0];
      return plain ? (i && t.c.n > 0 ? '+' : '') + plainMx([t]) : cards([t], look);
    }
    return `${b.s < 0 ? '-' : i ? '+' : ''}(${plain ? plainMx(b.ts) : cards(b.ts, look)})`;
  });
}
export const bitsMx = (bs: readonly Bit[]): string => bitCells(bs, true).join('');
export const sumBits = (bs: readonly Bit[]): Poly => norm(bs.flatMap((b) => b.ts.map((t) => ({ c: b.s < 0 ? qneg(t.c) : t.c, m: t.m }))));

/* ---- 説明を組み立てる ---- */

export interface CalcOpt {
  goal?: string;
  desc?: string;
  /** 計算しおわったときの図 */
  fig?: Scene;
  /** この計算でやりがちなまちがい（先に出す） */
  ng?: (Ng | null | false)[];
  why?: Why | null;
}
export interface FactorOpt {
  /** くくったあとに残る数（2(m+n)+1 の 1 など） */
  rest?: number;
  fig?: Scene;
  figs?: Scene;
  /** かけ算の形に分けたときの図 */
  figm?: Scene;
  ng?: (Ng | null | false)[];
  why?: Why | null;
  goal?: string;
}

export class Shiki {
  /** 答案の行 */
  readonly A: Line[] = [];
  readonly b: Builder;
  constructor(b: Builder) {
    this.b = b;
  }

  /** 例で予想する（1まとまり）。rows は、例の計算 */
  example(rows: readonly string[], o: { label?: string; goal?: string; desc: string; quiz: Quiz[]; fig?: Scene; why?: Why }): void {
    this.b.add(
      rows.map((r) => calc0(r)),
      { label: o.label ?? '例で予想する', goal: o.goal ?? '小さい数で計算して、きまりを見つける', desc: o.desc, quiz: o.quiz, fig: o.fig, why: o.why, fresh: true },
    );
  }

  /** 文字で表す（答案の1文め） */
  letters(ts: readonly string[], o: { label?: string; goal?: string; desc: string; quiz?: Quiz[]; fig?: Scene; why?: Why }): void {
    const ls = ts.map(say);
    this.A.push(...ls);
    this.b.add(ls, { label: o.label ?? '文字で表す', goal: o.goal ?? 'どんな数でもよいように、文字を使う', desc: o.desc, quiz: o.quiz, fig: o.fig, why: o.why, fresh: true });
  }

  /** 式をつくる（かっこのついた、はじめの式） */
  setup(bs: readonly Bit[], o: { label?: string; goal: string; desc: string; quiz?: Quiz[]; fig?: Scene; why?: Why; head?: string }): void {
    const ls = [...(o.head ? [say(o.head)] : []), ...wrap(bitCells(bs), calc0)];
    this.A.push(...(o.head ? [say(o.head)] : []), ...wrap(bitCells(bs, true), calc0));
    this.b.add(ls, { label: o.label ?? '式をつくる', goal: o.goal, desc: o.desc, quiz: o.quiz, fig: o.fig, why: o.why, fresh: true });
  }

  /** かっこをはずす → 集める → まとめる。まとめた式を返す */
  simplify(bs: readonly Bit[], o: CalcOpt = {}): Poly {
    const b = this.b,
      look = lookFor(bs);
    const open = bs.flatMap((x) => (x.s < 0 ? x.ts.map(flipT) : x.ts));
    const minus = bs.find((x) => x.s < 0 && x.ts.length > 1);
    /* 数だけの項は、文字の項のあとに集める（3m+2+1+3n → 3m+3n+2+1） */
    const g0 = gather(open);
    const ga = [...g0.filter((t) => Object.keys(t.m).length), ...g0.filter((t) => !Object.keys(t.m).length)],
      moved = ga.some((t, i) => t !== open[i]);
    const sum = sumLike(ga);
    const p = norm(open.map((t) => ({ c: t.c, m: t.m })));
    const ans = mxOf(p);
    /* 答えの項の順を、多項式の順（文字 → 数）にそろえる */
    const key = (t: Term): string => Object.entries(t.m).map(([k, n]) => k + n).join('');
    const order = p.map((t) => Object.entries(t.m).map(([k, n]) => k + n).join(''));
    /* まとめる項が無いとき（2m+(2n+1) など）は、何も変わらない行を作らない */
    const free = open.length === p.length,
      paren = bs.some((x) => x.ts.length > 1);
    const st = p.length ? [...sum.ts].sort((x, y) => order.indexOf(key(x)) - order.indexOf(key(y))) : sum.ts;
    const same = free && st.every((t, i) => key(t) === key(open[i]));
    if (same && !paren) return p;
    b.group({
      label: '計算する',
      goal: o.goal ?? (free ? 'かっこをはずして、見やすくならべる' : '同じ文字の項をまとめて、短い式にする'),
      desc: free ? `同じ文字の項はないので、これ以上まとめられない。$${ans}$` : o.desc ?? `同じ文字の項どうし、数どうしをまとめると、$${ans}$`,
      quiz: chooseVal(bs.length > 1 && bs.some((x) => x.ts.length > 1) ? 'かっこをはずして、まとめると？' : 'まとめると、どれ？', `$${ans}$`, [...(o.ng ?? []), ...calcNg(bs, p)]),
    });
    /* 2行に分かれても + が消えないように、2つめからの札には符号を入れておく */
    const cs = (ts: readonly Term[]): string[] => ts.map((t, i) => (i ? `&${look(t.m)}@${t.id}{${termMx(t, false)}}` : cards([t], look)));
    if (bs.length > 1 && bs.some((x) => x.ts.length > 1))
      b.step(wrap(cs(open), calc), {
        label: 'かっこをはずす',
        desc: minus ? '前が $-$ のかっこは、中の**どの項の符号も変えて**はずす' : '前が $+$ のかっこは、そのままはずせる',
        ...(same ? { fig: o.fig, ...(minus || o.why === null ? {} : { why: o.why ?? whyMix(p) }) } : {}),
        ...(minus ? { flip: minus.ts.map((t) => t.id), why: whyMinus(plainMx(minus.ts), plainMx(minus.ts.map(flipT))) } : {}),
      });
    if (moved && !free) b.step(wrap(cs(ga), calc), { label: '同じ文字の項を集める', desc: '文字の項は文字の項、数は数で、となりにならべる' });
    if (!same) b.step(wrap(cs(st), calc), {
      label: free ? '順をととのえる' : 'まとめる',
      desc: free ? '文字の項を前に、数の項をうしろに書く' : o.desc ?? `同じ文字の項どうし、数どうしをたして、$${ans}$`,
      merge: sum.merge,
      fig: o.fig,
      why: o.why === null ? undefined : (o.why ?? whyMix(p)),
    });
    this.A.push(calc(ans));
    return p;
  }

  /** k×(整数) の形にする。rest は、かっこの外に残す数 */
  factor(p: Poly, k: number, o: FactorOpt = {}): string {
    const b = this.b;
    const rest = o.rest ?? 0;
    const src = rest ? norm([...p, { c: Q(-rest), m: {} }]) : p;
    const inn = divBy(src, k);
    const ins = mxOf(inn);
    const tail = rest ? `+#b{${rest}}` : '',
      tailP = rest ? `+${rest}` : '';
    const one = inn.length === 1;
    const ans = one ? `${k}×${par(ins)}` : `${k}(${ins})`;
    const goal = o.goal ?? (rest ? `${k}×(整数)＋${rest} の形にする` : `${k}の倍数だと分かる形にする`);
    /* k がそのまま係数になっている 7n のような式は、くくるものが無い。「7×n の × を省いた形」と見るだけ */
    if (one && !rest && inn[0].c.n === 1) {
      const s = mxOf(p),
        nx = `${k}×${ins}`;
      b.add(calc(`#c{${k}}×${ins}`), {
        label: `${k}×(整数)と見る`,
        goal,
        desc: `$${s}$ は、$${nx}$ の × を省いた形。もう $${k}×$（整数）になっている`,
        quiz: chooseVal(`$${s}$ は、何と何のかけ算？`, `$${nx}$`, [
          [`$${k}+${ins}$`, '文字式で、数字と文字の間に省かれている記号は、何だった？'],
          ins.length === 1 ? [`$${k}0+${ins}$`, `$${ins}=1$ のとき、$${s}$ は $${k}1$ ではなくて、いくつかな？`] : [`$${k}(${[...ins].join('+')})$`, `$${ins}$ は、$${[...ins].join('×')}$ という意味だよ`],
        ]),
        fig: o.fig ?? o.figm,
        why: o.why === null ? undefined : (o.why ?? whyBare(k, ins)),
      });
      return ins;
    }
    b.group({
      label: rest ? 'くくって、残りを出す' : `${k}でくくる`,
      goal,
      desc: rest ? `$${k}$ でくくれる所だけをくくる。$${rest}$ が残る` : `どの項にも $${k}$ がかかっている。$${k}$ をかっこの外に出す`,
      quiz: chooseVal(rest ? `$${k}×(整数)+${rest}$ の形は、どれ？` : `$${k}×(整数)$ の形は、どれ？`, `$${ans}${tailP}$`, [...(o.ng ?? []), ...factorNg(p, k, rest)]),
    });
    if (rest && constOf(src))
      b.step(wrap([...noConst(p).map((t, i) => mxOf([t]).replace(/^(?!-)/, i ? '+' : '')), `${constOf(src) > 0 ? '+' : ''}${constOf(src)}`, `+#b{${rest}}`], calc), { label: '数を分ける', desc: `$${constOf(p)}$ を、$${k}$ の倍数の $${constOf(src)}$ と、残りの $${rest}$ に分ける`, fig: o.figs });
    const cells = inn.map((t, i) => {
      const a = mxOf([t]),
        neg = a.startsWith('-');
      return `${neg ? '-' : i ? '+' : ''}#c{${k}}×${neg ? a.slice(1) : a}`;
    });
    if (!one) b.step(wrap([...cells, tail], calc), { label: 'かけ算の形に分ける', desc: `それぞれの項を、$${k}×$□ の形に書きなおす`, fig: o.figm });
    b.step(calc(one ? `#c{${k}}×${par(ins)}${tail}` : `#c{${k}}(${ins})${tail}`), {
      label: one ? 'かけ算の形にする' : 'かっこの外に出す',
      desc: rest ? `共通の $${k}$ を外に出す。残りは $${rest}$` : one ? `$${k}×$（整数）の形になった` : `共通の $${k}$ を、かっこの外に出す`,
      fig: o.fig,
      why: o.why === null ? undefined : (o.why ?? whyFactor(mxOf(p), k, ins, rest)),
    });
    this.A.push(calc(ans + tailP));
    return ins;
  }

  /** 言葉で結ぶ。reason は「n+1 は整数だから」の式（1つの文字だけなら省いてよい） */
  conclude(o: { inner: string; k: number; rest?: number; is: string; what: string; ends: string; fig?: Scene; why?: Why | null; full?: string; mid?: string }): void {
    const full = o.full ?? (/^[a-z]+$/.test(o.inner) ? `${o.k}${o.inner}` : /^\d*[a-z]+$/.test(o.inner) ? `${o.k}×${o.inner}` : `${o.k}(${o.inner})`) + (o.rest ? `+${o.rest}` : '');
    const l1 = [say(`$${o.inner}$ は整数だから、`), say(`$${full}$ は、${o.is}である。`)];
    this.A.push(...l1);
    const bad = o.rest ? `$${full}$ に $${o.k}$ が入っているから、${multi(o.k)}` : null;
    this.b.add(l1, {
      label: '理由を書く',
      goal: `${o.is}といえる理由を、言葉で書く`,
      desc: o.rest ? `$${o.k}×$（整数）より $${o.rest}$ 大きい数、という意味` : /[+-]/.test(o.inner) ? `かっこの中が**整数**だから、${o.is}といえる` : `$${o.k}$ に**整数**をかけた数だから、${o.is}といえる`,
      quiz: choose(`${o.is}といえるのは、なぜ？`, `$${o.inner}$ が整数だから`, [
        ['いくつかの例で、たしかめたから', '例は、いくつ調べても「たまたま」かもしれないよ。式の形から考えよう'],
        bad ? [bad, `うしろに $+${o.rest}$ があるよ。${multi(o.k)}より、少し大きい数だね`] : [`$${o.inner}$ が${multi(o.k)}だから`, `$${o.inner}$ は、ただの整数。${o.k}の倍数なのは、${o.k} をかけた全体だよ`],
        ['式に文字が入っているから', '文字があるだけでは、理由にならないよ。何をかけた形かな？'],
      ]),
      why: o.why === null ? undefined : (o.why ?? whyInt(o.k, o.inner, o.rest ?? 0, o.is)),
      fig: o.fig,
      fresh: true,
    });
    const l2 = say(`${o.mid ?? 'したがって'}、${o.what}は、${o.ends}。`);
    this.A.push(l2);
  }

  /** 結論の文と、答案のまとめ（最後のまとまり） */
  sheet(o: { fig?: Scene; ends: string; what: string; wrong?: (Ng | null | false)[] }): void {
    const last = this.A[this.A.length - 1];
    this.b.add(last, {
      label: '結論を書く',
      goal: 'はじめの問いに、文で答える',
      desc: '問題の言葉にもどして、「〜は、〜になる」と書く',
      quiz: choose('最後に書く文は、どれ？', `${o.what}は、${o.ends}`, [
        ...(o.wrong ?? []),
        [`${o.what}は、${o.ends.replace('いつでも', '')}ことが多い`, '文字で示したから、「いつでも」といえるよ'],
      ]),
      fig: o.fig,
      fresh: true,
    });
    this.b.add(this.A, {
      label: '答案にまとめる',
      goal: 'テストに書く形に、つなげて書く',
      desc: '「文字で表す → 計算 → 理由 → 結論」の順。テストでも、この形で書ける',
      why: whySheet(),
      fresh: true,
    });
  }
}

/** 計算のまちがい（文字の項と数をまぜる・符号・数えちがい） */
function calcNg(bs: readonly Bit[], p: Poly): (Ng | null)[] {
  const c = constOf(p),
    ls = noConst(p);
  const out: (Ng | null)[] = [];
  /* かっこの前の − を、はじめの項だけにつけた */
  if (bs.some((b) => b.s < 0 && b.ts.length > 1)) {
    const w = norm(bs.flatMap((b) => b.ts.map((t, i) => ({ c: b.s < 0 && i === 0 ? qneg(t.c) : t.c, m: t.m }))));
    out.push([`$${mxOf(w)}$`, 'かっこの前が − のときは、うしろの項の符号も変えよう']);
  }
  if (ls.length === 1 && c) {
    const v = mxOf([{ c: Q(1), m: ls[0].m }]);
    const s = ls[0].c.n + c;
    if (s > 1) out.push([`$${s}${v}$`, `$${mxOf(ls)}$ と $${Math.abs(c)}$ は、種類がちがう項。1つにはまとめられないよ`]);
    out.push([`$${mxOf(norm([...ls, { c: Q(c + 1), m: {} }]))}$`, '数の項を、もう一度たしてみよう']);
    out.push([`$${mxOf(norm([{ c: Q(ls[0].c.n + 1), m: ls[0].m }, { c: Q(c), m: {} }]))}$`, `$${v}$ が何個あるか、数えなおそう`]);
  } else if (ls.length > 1) {
    const s = ls.reduce((a, t) => a + t.c.n, 0);
    const nm = ls.map((t) => mxOf([{ c: Q(1), m: t.m }])).join('');
    if (s > 1) out.push([`$${s}${nm}${c ? `+${c}` : ''}$`, '文字がちがう項は、1つにまとめられないよ']);
    out.push([`$${mxOf(norm([...ls.map((t, i) => (i ? t : { c: Q(t.c.n + 1), m: t.m })), { c: Q(c), m: {} }]))}$`, `$${Object.keys(ls[0].m).join('')}$ の項の係数を、もう一度たしかめよう`]);
    out.push([`$${mxOf(norm([...ls.map((t, i) => (i ? { c: qneg(t.c), m: t.m } : t)), { c: Q(c), m: {} }]))}$`, '項の符号を、1つずつ見なおそう']);
  } else if (ls.length === 1) {
    const v = mxOf([{ c: Q(1), m: ls[0].m }]);
    out.push([`$${ls[0].c.n}${v}+1$`, '数の項どうしを、もう一度たしてみよう'], [`$${ls[0].c.n + 1}${v}$`, `$${v}$ が何個あるか、数えなおそう`]);
  }
  return out;
}
/** くくるときのまちがい（あとの項をわりわすれる など） */
function factorNg(p: Poly, k: number, rest: number): (Ng | null)[] {
  const src = rest ? norm([...p, { c: Q(-rest), m: {} }]) : p;
  const inn = divBy(src, k);
  const t = rest ? `+${rest}` : '';
  if (inn.length === 1) {
    const c = inn[0].c.n,
      v = mxOf([{ c: Q(1), m: inn[0].m }]);
    return [
      c < 0 ? [`$${k}×${mxOf([{ c: qneg(inn[0].c), m: inn[0].m }])}${t}$`, 'もとの式の $-$ は、どこへいったかな？'] : [`$${k}×${c + 1}${v}${t}$`, 'かけ算をして、もとの式にもどるか、たしかめよう'],
      [`$${k + 1}×${par(mxOf(inn))}${t}$`, 'かけ算をして、もとの式にもどるか、たしかめよう'],
    ];
  }
  const last = [...inn.slice(0, -1), src[src.length - 1]];
  const first = [src[0], ...inn.slice(1)];
  const off = inn.map((x, i) => (i === inn.length - 1 ? { c: Q(x.c.n + (x.c.n > 0 ? 1 : -1)), m: x.m } : x));
  return [
    [`$${k}(${mxOf(last)})${t}$`, `うしろの項も、$${k}$ でわってから書こう`],
    [`$${k}(${mxOf(first)})${t}$`, `はじめの項も、$${k}$ でわってから書こう`],
    [`$${k}(${mxOf(off)})${t}$`, '分配法則でもどして、たしかめよう'],
  ];
}

/** 倍数の選択肢（正解いがいで、例にも合わないもの） */
export function mulNg(ex: readonly number[], ok: number, list: readonly number[]): Ng[] {
  return list
    .filter((q) => q !== ok && ex.some((v) => v % q))
    .map((q) => {
      const bad = ex.find((v) => v % q)!;
      return [multi(q), `$${bad}$ は、${q} でわりきれるかな？`] as Ng;
    });
}
