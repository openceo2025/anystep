/* 連続する数の和（sum）と、差が決まっている2つの数の和（gap）。
 *
 * 見せ方：数を棒でならべる → 同じ部分（青）と、でこぼこ（だいだい）に分ける → ならすと、同じ高さの棒になる。 */
import { gcd } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { choose, steps, why, type Ng } from '../../kit/build.ts';
import { calc, calc0, say } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { rInt, rOpt, vals, type Vals } from '../../kit/vals.ts';
import type { Scene } from '../../figure/scene.ts';
import { allGcd, bits, constOf, letGcd, mod, multi, mulNg, mxOf, pol, Shiki, sumBits, type Job, type Part } from './core.ts';
import { bars } from './figs.ts';
import { tab, whyExample } from './whys.ts';

export type ClsId = 'int' | 'even' | 'odd' | 'm3';
export const CLS: Record<ClsId, { q: number; r: number; name: string }> = {
  int: { q: 1, r: 0, name: '整数' },
  even: { q: 2, r: 0, name: '偶数' },
  odd: { q: 2, r: 1, name: '奇数' },
  m3: { q: 3, r: 0, name: '3の倍数' },
};
export const CLS_OPT = (['int', 'even', 'odd', 'm3'] as const).map((v) => ({ v, t: CLS[v].name }));

/** ならべた式の文（多いときは、まん中を「…」にする） */
export const listMx = (es: readonly string[]): string => (es.length <= 4 ? es : [es[0], es[1], null, es[es.length - 1]]).map((e) => (e === null ? '…' : `$${e}$`)).join('、');
/** 式どうしの和の、どんな数かの言い方 */
export function kindOf(p: ReturnType<typeof pol>): { k: number; rest: number; is: string } {
  const g = allGcd(p);
  if (g > 1) return { k: g, rest: 0, is: g === 2 ? '偶数' : multi(g) };
  const G = letGcd(p),
    r = G ? ((constOf(p) % G) + G) % G : 0;
  if (G === 2) return { k: 2, rest: 1, is: '奇数' };
  if (G > 2) return { k: G, rest: r, is: `${G} でわると ${r} 余る数` };
  return { k: 1, rest: 0, is: '' };
}

interface Seq {
  title: string;
  ask: string;
  /** 「連続する3つの整数の和」 */
  what: string;
  /** 「連続する3つの整数」 */
  who: string;
  c: ClsId;
  k: number;
  step: number;
  /** たす数の番号 */
  sel: number[];
  mid: boolean;
  ng: Ng[];
  whyL: Why;
}

function job(o: Seq): Job {
  const { q, r } = CLS[o.c];
  const h = o.mid ? (o.k - 1) / 2 : 0;
  const cOf = (i: number): number => r + o.step * (i - h);
  const val = (n: number, i: number): number => q * n + cOf(i);
  const es = Array.from({ length: o.k }, (_, i) => mxOf(pol({ n: q, '': cOf(i) })));
  const used = o.sel.map((i) => es[i]);
  const p = sumBits(bits(used));
  const { k: g, rest, is } = kindOf(p);
  const sum = (n: number): number => o.sel.reduce((a, i) => a + val(n, i), 0);
  /* 例の和が、たまたま、ほかの数の倍数にならない組をさがす */
  const lows = [
    [2, 5, 10],
    [1, 4, 8],
    [1, 2, 5],
    [1, 3, 6],
    [2, 3, 7],
  ].map((a) => a.map((x) => x + h));
  const ns = lows.find((a) => a.map(sum).reduce((x, y) => gcd(x, y), 0) === (rest ? 1 : g)) ?? lows[0];
  const sums = ns.map(sum);

  const base = q === 1 ? 'n' : `${q}n`;
  const avg = (o.sel[0] + o.sel[o.sel.length - 1]) / 2;
  const flat = Number.isInteger(o.step * avg - o.step * o.sel[0]);
  const avgE = mxOf(pol({ n: q, '': cOf(avg) }));
  const ends = o.sel.length < o.k;
  const names = `${o.who}を表す棒`;
  const n0 = ns[0];
  const figEx: Scene = bars({ k: o.k, step: o.step, off: 0, base: `${val(n0, 0)}`, tops: es.map((_, i) => `${val(n0, i)}`), stage: 'up', only: o.sel, alt: `${names}。${es.map((_, i) => val(n0, i)).join('、')}` });
  const figUp: Scene = bars({ k: o.k, step: o.step, off: cOf(0), base, tops: es, stage: 'up', only: o.sel, alt: `${names}。同じ高さの青い部分と、でこぼこの部分に分かれている` });
  const pairE = mxOf(sumBits(bits([es[o.sel[0]], es[o.sel[o.sel.length - 1]]])));
  const figEnd: Scene = flat
    ? bars({ k: o.k, step: o.step, off: cOf(0), base, tops: es.map((e, i) => (o.sel.includes(i) ? avgE : e)), stage: 'level', only: o.sel, alt: `でこぼこをならして、同じ高さになった棒` })
    : bars(
        ends
          ? { k: 2, step: o.step * (o.k - 1), off: Math.max(0, cOf(0)), base, tops: [pairE], stage: 'pair', alt: '小さい数と大きい数を重ねた棒' }
          : { k: o.k, step: o.step, off: Math.max(0, cOf(0)), base, tops: es.map(() => pairE), stage: 'pair', alt: '小さい数と大きい数を組にして重ねた棒' },
      );
  const m = o.sel.length;
  const levelT = flat ? `でこぼこをならすと、$${avgE}$ が ${m} 本分になる` : m === 2 ? `2つを合わせると、$${pairE}$` : `小さい数と大きい数を組にすると、$${pairE}$ が ${m / 2} 組できる`;
  const midMul = flat && m % 2 === 1 && !ends;
  /* 「真ん中の数の 3 倍」。両はしの和なら「真ん中の数の 2 倍」 */
  const midT = midMul ? `真ん中の数の ${m} 倍` : ends && flat && o.k % 2 ? '真ん中の数の 2 倍' : '';

  return {
    text: o.title,
    ask: { text: `${o.ask}\n文字を使って説明しよう。` },
    start: '例で予想してから、文字で説明する',
    solve() {
      const b = steps(),
        S = new Shiki(b);
      const nums = (n: number): string => o.sel.map((i) => val(n, i)).join('+');
      b.start(calc0(nums(n0)), {
        label: '問題を読む',
        goal: 'どんな数になるか、予想する',
        desc: `たとえば、${ends ? `${o.who} $${es.map((_, i) => val(n0, i)).join(', ')}$ の、いちばん小さい数と大きい数` : `${o.who}`}の和。棒の高さが、数の大きさを表している`,
        fig: figEx,
      });
      const okT = rest ? is : g === 2 ? '偶数（2の倍数）' : multi(g);
      S.example(
        ns.map((n) => `${nums(n)}=${sum(n)}`),
        {
          desc: rest ? `和は $${sums.join(', ')}$。どれも${is}になっている` : `和は $${sums.join(', ')}$。${sums.map((s) => `$${g}×${s / g}$`).join('、')} だから、どれも${okT}`,
          quiz: choose(`例の和 $${sums[0]}$、$${sums[1]}$、$${sums[2]}$ に、共通するのは？`, okT, rest ? [['偶数', '2でわりきれるか、たしかめよう'], ...mulNg(sums, g, [3, 5, 4])] : [...(m !== g ? mulNg(sums, g, [m]) : []), ...mulNg(sums, g, [2 * g, 3, 4, 2, 5, 6]), ['奇数', `$${sums.find((s) => s % 2 === 0) ?? sums[0]}$ は、奇数かな？`]].filter((x, i, a) => a.findIndex((y) => y[0] === x[0]) === i && !(g % 2 && x[0] === '奇数' && sums.every((s) => s % 2))) as Ng[]),
          why: whyExample(),
        },
      );
      S.letters(
        [
          o.mid ? `真ん中の数を $${mxOf(pol({ n: q, '': r }))}$（$n$ は整数）とすると、` : q === 1 ? `${es.length === 2 ? '小さいほうの数' : 'いちばん小さい数'}を $n$ とすると（$n$ は整数）、` : '$n$ を整数とすると、',
          `${o.who}は、${listMx(es)} と表せる。`,
        ],
        {
          desc: o.step === q ? `${CLS[o.c].name}は、$${q}$ ずつ大きくなる。だから $${q}$ ずつ${o.mid ? 'ひいたり、たしたりする' : 'たしていく'}` : `大きいほうは、小さいほうより $${o.step}$ 大きい。だから $+${o.step}$ と書ける`,
          quiz: choose(`${o.who}を、文字で表すと？`, listMx(es), o.ng),
          fig: figUp,
          why: o.whyL,
        },
      );
      const bs = bits(used);
      S.setup(bs, { goal: `${ends ? 'いちばん小さい数と大きい数' : `${m}つの数`}をたす式を書く`, desc: '1つ1つの数を、かっこに入れてたす', head: ends ? 'いちばん小さい数と大きい数の和は、' : `${m === 2 ? '2つ' : `${m}つ`}の数の和は、` });
      S.simplify(bs, { fig: figEnd, desc: levelT });
      let ins = 'n';
      if (mxOf(p) !== `${g}n${rest ? `+${rest}` : ''}`) ins = S.factor(p, g, { rest });
      else if (!rest) S.factor(p, g);
      S.conclude({ inner: ins, k: g, rest, is, what: o.what, ends: `${is}になる`, ...(ins === 'n' ? { full: `${g}n${rest ? `+${rest}` : ''}` } : {}) });
      S.sheet({
        what: o.what,
        ends: `${is}になる`,
        wrong: [
          /* 1つ1つの数も同じ種類のとき（偶数の和が偶数など）は、この文も正しくなってしまうので、別のまちがいにする */
          q % g === 0 && mod(r, g) === rest ? [`${o.what}は、${g === 2 ? '奇数' : `${g} でわると 1 余る数`}になる`, `式は、$${g}×$（整数）の形になったよ`] : [`${o.who}は、どれも${is}になる`, `${is}になるのは、1つ1つの数ではなくて「和」だよ`],
          ins === 'n' ? null : [`$${ins}$ は、${is}になる`, `$${ins}$ は、ただの整数。全体がどんな数かを答えよう`],
        ],
      });
      /* できた式を読む：かっこの中が「真ん中の数」になっている。いちばん小さい数を文字にしたときだけ（真ん中を文字にすると、はじめから見えている） */
      if (midMul && !o.mid)
        b.add([calc0(`${mxOf(p)}=#c{${m}}(#a{${avgE}})`), say(`$${avgE}$ は、${o.who}の、真ん中の数。`)], {
          label: '式をもう一度読む',
          goal: 'できた式から、新しいきまりを見つける',
          desc: `だから、和はいつも「真ん中の数の $${m}$ 倍」。例でも、$${sums[0]}=${m}×${sums[0] / m}$`,
          quiz: choose(`$${m}(${avgE})$ のかっこの中は、もとの数の、どれ？`, '真ん中の数', [['いちばん小さい数', `いちばん小さい数は、$${es[0]}$ だよ`], ['いちばん大きい数', `いちばん大きい数は、$${es[o.k - 1]}$ だよ`]]),
          fresh: true,
        });
      const t = 20;
      const more = m === 4 && g === 2 ? '。4の倍数とはかぎらないことも、分かるね' : '';
      return b.done({
        answer: `${is}になる${midT ? `（${midT}）` : ''}`,
        check: `例に出ていない数でも試そう。$n=${t}$ なら、$${nums(t)}=${sum(t)}$。${rest ? `$${sum(t)}=${g}×${(sum(t) - rest) / g}+${rest}$ で、たしかに${is}` : `$${sum(t)}=${g}×${sum(t) / g}$ で、たしかに${is}`}${more}。`,
        doneGoal: '「いつでも」といえた！',
      });
    },
  };
}

/** なぜ、次の数は +q なの？ */
export function whyNext(c: ClsId, mid: boolean): Why {
  const { q, r, name } = CLS[c];
  const f = (n: number): number => q * n + r;
  const e = (k: number): string => mxOf(pol({ n: q, '': r + k }));
  if (mid)
    return why(
      'なぜ、真ん中の数を文字にするの？',
      `真ん中から見ると、前の数は $-${q}$、次の数は $+${q}$。たすと、ちょうど消し合って、計算が短くなる。`,
      [
        { lines: [calc0(`(${e(-q)})+${r ? `(${e(0)})` : e(0)}+(${e(q)})`), calc(mxOf(pol({ n: 3 * q, '': 3 * r })))], note: `$-${q}$ と $+${q}$ が消える` },
        { text: 'いちばん小さい数を文字にしても、同じ結論になる。どちらで書いても正しいよ。' },
      ],
    );
  return why(
    q === 1 ? 'なぜ、n、n＋1、n＋2 なの？' : `なぜ、${q} ずつたすの？`,
    `連続する${name}は、$${q}$ ずつ大きくなる。だから、はじめの数に $${q}$ ずつたせば、次の数になる。`,
    [
      {
        fig: tab([['n', e(0), e(q), e(2 * q)], ...[1, 2, 5].map((n) => [`${n}`, `${f(n)}`, `${f(n) + q}`, `${f(n) + 2 * q}`])], `n に数を入れて、連続する${name}になるかを見た表`),
        note: '$n$ に何を入れても、連続する数になっている',
      },
      ...(q > 1 ? [{ text: `$${q}n$ の次を $${2 * q}n$ とすると、$n=5$ のとき $${5 * q}$ と $${10 * q}$。となりどうしの${name}ではないね。` }] : [{ text: '$n$ の次を $2n$ とすると、$n=5$ のとき $5$ と $10$。となりどうしではないね。' }]),
    ],
  );
}
const whyGap = (c: ClsId, d: number): Why => {
  const { q, r, name } = CLS[c];
  return why('なぜ、文字は1つでいいの？', `2つの数の差が ${d} と決まっているから。小さいほうが決まれば、大きいほうも決まる。`, [
    {
      fig: tab([['n', mxOf(pol({ n: q, '': r })), mxOf(pol({ n: q, '': r + d }))], ...[1, 2, 3].map((n) => [`${n}`, `${q * n + r}`, `${q * n + r + d}`])], `差が ${d} の2つの${name}の表`),
      note: `どの組も、差は $${d}$`,
    },
    { text: 'もし2つの数に関係がなければ、$m$ と $n$ のように、別の文字がいるよ。' },
  ]);
};

/** 連続する数を文字で表すときの、まちがい */
export function seqNg(c: ClsId, k: number): Ng[] {
  const { q, r, name } = CLS[c];
  const L = (f: (i: number) => string): string => listMx(Array.from({ length: k }, (_, i) => f(i)));
  const lin = (a: number, d: number): string => mxOf(pol({ n: a, '': d }));
  const out: Ng[] = [];
  out.push([L((i) => lin(q * (i + 1), r)), `$n=5$ を入れて、連続する${name}になるか見てみよう`]);
  if (q > 1) {
    out.push([L((i) => lin(q, r + i)), `連続する${name}は、いくつずつ大きくなるかな？`]);
    out.push([L((i) => lin(1, r + q * i)), `$n=${c === 'even' ? 3 : 4}$ を入れると、${name}になるかな？`]);
  } else {
    out.push([L((i) => lin(1, 2 * i)), '連続する整数は、いくつずつ大きくなるかな？']);
    out.push([L(() => 'n'), '同じ文字は、同じ数を表すよ。全部同じ数になってしまうね']);
  }
  return out;
}

export function sumJob(k: number, c: ClsId, part: 'all' | 'ends', from: 'lo' | 'mid'): Job {
  if (from === 'mid' && k % 2 === 0) throw new UserError(`${k}つの数には、真ん中の数がありません。「いちばん小さい数」を文字にするか、個数を奇数にしてください`);
  if (part === 'ends' && k < 3) throw new UserError('最小と最大の和は、3つ以上の数のときに使ってください。2つのときは「全部の和」をえらんでください');
  const who = `連続する${k}つの${CLS[c].name}`;
  const what = part === 'ends' ? `${who}の、いちばん小さい数と大きい数の和` : `${who}の和`;
  return job({
    title: part === 'ends' ? `${who}の最小と最大の和` : `${who}の和${from === 'mid' ? '（真ん中を文字に）' : ''}`,
    ask: `${what}は、どんな数になるか。`,
    what,
    who,
    c,
    k,
    step: CLS[c].q,
    sel: part === 'ends' ? [0, k - 1] : Array.from({ length: k }, (_, i) => i),
    mid: from === 'mid',
    ng: seqNg(c, k),
    whyL: whyNext(c, from === 'mid'),
  });
}
function gapJob(d: number, c: ClsId): Job {
  const { q, r, name } = CLS[c];
  if (q === 2 && d % 2) throw new UserError(`2つの${name}の差は、かならず偶数です。差を偶数にしてください`);
  const who = `差が ${d} の2つの${name}`;
  const e = (a: number, b: number): string => mxOf(pol({ n: a, '': b }));
  return job({
    title: `差が${d}の2つの${name}の和`,
    ask: `${who}がある。この2つの数の和は、どんな数になるか。`,
    what: `${who}の和`,
    who,
    c,
    k: 2,
    step: d,
    sel: [0, 1],
    mid: false,
    ng: [
      [`$${e(q, r)}$、$${e(q + d, r)}$`, '$n=5$ を入れて、差がいくつになるか、たしかめよう'],
      [`$${mxOf(pol({ m: q, '': r }))}$、$${e(q, r)}$`, `2つの数には「差が ${d}」という関係があるよ。それが式に出ているかな？`],
      q > 1 ? [`$n$、$n+${d}$`, `$n=${c === 'even' ? 3 : 4}$ を入れると、${name}になるかな？`] : [`$n$、$${d}n$`, '$n=5$ を入れて、差がいくつになるか、たしかめよう'],
    ],
    whyL: whyGap(c, d),
  });
}

export const SUM: Part[] = [
  {
    kind: {
      k: 'sum',
      name: '連続する数の和',
      group: '連続する数',
      sub: '3つなら3の倍数？ 4つなら？',
      form: '連続する {0} つの{a}の\n{b}は、どんな数？\n文字にするのは{c}',
      f: [{ name: '個数', ops: '', size: 's' }],
      o: [
        { name: '数の種類', items: CLS_OPT },
        { name: 'たすもの', items: [{ v: 'all', t: '全部の和' }, { v: 'ends', t: '最小と最大の和' }] },
        { name: '文字にする数', items: [{ v: 'lo', t: 'いちばん小さい数' }, { v: 'mid', t: '真ん中の数' }] },
      ],
      ex: [
        vals('sum', [3], ['int', 'all', 'lo']),
        vals('sum', [5], ['int', 'all', 'mid']),
        vals('sum', [4], ['int', 'all', 'lo']),
        vals('sum', [3], ['odd', 'all', 'lo']),
        vals('sum', [7], ['even', 'all', 'lo']),
        vals('sum', [5], ['int', 'ends', 'lo']),
      ],
      note: '個数は 2 から 7 まで。どんな数の倍数になるかは、自動で見つける',
    },
    read: (v: Vals) => sumJob(rInt(v.f[0], '個数', { min: 2, max: 7 }), rOpt(v, 0, ['int', 'even', 'odd', 'm3']), rOpt(v, 1, ['all', 'ends']), rOpt(v, 2, ['lo', 'mid'])),
  },
  {
    kind: {
      k: 'gap',
      name: '差が決まった2数の和',
      group: '連続する数',
      sub: '差が 4 の2つの偶数 など',
      form: '差が {0} の2つの{a}の和は、\nどんな数？',
      f: [{ name: '差', ops: '', size: 's' }],
      o: [{ name: '数の種類', items: CLS_OPT.slice(0, 3) }],
      ex: [vals('gap', [4], ['even']), vals('gap', [2], ['odd']), vals('gap', [6], ['even']), vals('gap', [3], ['int'])],
    },
    read: (v: Vals) => gapJob(rInt(v.f[0], '差', { min: 1, max: 20 }), rOpt(v, 0, ['int', 'even', 'odd'])),
  },
];
