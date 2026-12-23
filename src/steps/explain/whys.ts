/* 「なぜ？」の中身。どの型でも使うものを、ここに集める。その問題の数・式をもらって書く。 */
import { why } from '../../kit/build.ts';
import { calc, calc0, ctr } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { constOf, mxOf, noConst, par } from './core.ts';
import type { Poly } from '../../math/poly.ts';
import { paper, table } from '../../figure/chart.ts';
import type { Scene } from '../../figure/scene.ts';
import { blocks, sticks } from './figs.ts';

/** 表だけの図 */
export function tab(rows: Parameters<typeof table>[1], alt: string, o: Parameters<typeof table>[2] = {}): Scene {
  const t = table('t', rows, { head: 'row', rowH: 28, ...o });
  return paper(t.els, t.h, alt);
}

/** なぜ、例を調べるだけではだめなの？ */
export function whyExample(): Why {
  const f = (n: number): number => n * (n + 1) + 11;
  const row = (ns: number[], bad = -1): Scene =>
    tab(
      [['n', 'n(n+1)+11', '素数？'], ...ns.map((n) => [`${n}`, n === bad ? { v: `${f(n)}=11×11`, pen: 'e' as const, bold: true } : `${f(n)}`, n === bad ? { v: '×', pen: 'e' as const, bold: true } : { v: '○', pen: 'c' as const }])],
      `n に ${ns.join('、')} を入れて、n(n+1)+11 が素数かどうかを調べた表`,
    );
  return why(
    'なぜ、例を調べるだけではだめなの？',
    '例は、調べた数で成り立つことしか教えてくれない。整数は、いくらでもあるから、全部は調べきれない。',
    [
      { text: 'たとえば「$n(n+1)+11$ は、いつでも素数になる」という予想。$n=1$ から順に調べると…' },
      { play: [row([1, 2, 3, 4, 5]), row([5, 6, 7, 8, 9]), row([6, 7, 8, 9, 10], 10)], note: '9回つづけて合っていたのに、10回めで、はずれた！' },
      { text: '文字を使えば、**どんな整数でも**同じ計算になる。1回の計算で、全部の場合を調べたことになるよ。' },
    ],
    '例は「予想する」ため、文字は「いつでもそうなると示す」ために使う。',
  );
}

/** なぜ、式に「×3」の形がいるの？ */
export function whyFactor(p: string, k: number, inner: string, rest: number): Why {
  if (rest)
    return why(
      `なぜ、${rest} だけ外に残すの？`,
      `${k}×(整数) は ${k} でわりきれる。だから、くくれなかった数が「${k} でわった余り」になる。`,
      [
        { lines: [calc0(p), calc(`#c{${k}}×(${inner})+#b{${rest}}`)], note: `$${k}$ のかたまりが $${inner}$ 個と、あと $${rest}$` },
        { text: `余りは、わる数 $${k}$ より小さい数。だから、$${k}$ でくくれる分は、全部くくってしまおう。` },
      ],
    );
  return why(
    `なぜ、${k}でくくるの？`,
    `${k}の倍数とは、$${k}×$（整数）と書ける数のこと。この形になおせば、${k}の倍数だと、ひと目で分かる。`,
    [
      { lines: [calc0(`12=#c{${k}}×${12 / k === Math.floor(12 / k) ? 12 / k : '□'}`), calc0(`${p}=#c{${k}}${/[+-]/.test(inner.slice(1)) ? `(${inner})` : `×${par(inner)}`}`)].slice(12 % k ? 1 : 0), note: `数のときと同じ。「$${k}×$ なにか」の形をさがす` },
      { text: `$${p}$ のままだと、${k}の倍数かどうかが、読む人に伝わらない。くくる所まで書いて、説明になるよ。` },
    ],
    /[+-]/.test(inner.slice(1)) ? `$${p}$ で止めてしまうまちがいが多い。$${k}(${inner})$ まで書こう。` : undefined,
  );
}

/** なぜ、7n のままで7の倍数といえるの？（くくるものが無いとき） */
export function whyBare(k: number, v: string): Why {
  const two = v.length > 1;
  return why(
    `なぜ、${k}${v} は${k}の倍数なの？`,
    `$${k}${v}$ は「$${k}$ の $${v}$ 個分」。$${k}×${[...v].join('×')}$ の × を、省いて書いただけ。`,
    [
      {
        fig: two
          ? tab([[...v, `${k}${v}`], ...[[1, 2], [2, 2], [3, 4]].map(([a, b]) => [`${a}`, `${b}`, `${k * a * b}`])], `${[...v].join('、')} に数を入れて、${k}${v} の値を調べた表`)
          : tab([[v, '1', '2', '3', '4'], [`${k}${v}`, ...[1, 2, 3, 4].map((n) => `${k * n}`)]], `${v} に数を入れて、${k}${v} の値を調べた表`, { head: 'col' }),
        note: `どの値も、$${k}$ の何個分かになっている`,
      },
    ],
  );
}

/** なぜ、-3 を -7+4 に分けるの？ */
export const whyBorrow = (q: number, c: number, rest: number): Why =>
  why(`なぜ、−${-c} のままではだめなの？`, `余りは、0 以上で、わる数の ${q} より小さい数。負の数は、余りにならない。`, [
    { lines: [calc0(`${c}`), calc(`${c - rest}+#b{${rest}}`)], note: `$${-c}$ たりないので、${q} 個の組を${(rest - c) / q === 1 ? '1つ' : `${(rest - c) / q}つ`}くずして使う。すると $${rest}$ 残る` },
    { text: `組の数は $${(rest - c) / q}$ だけへって、余りは $${rest}$ になる。` },
  ]);

/** なぜ「整数だから」と書くの？ */
export function whyInt(k: number, inner: string, rest: number, is: string): Why {
  const one = /^[a-z]+$/.test(inner);
  return why(
    'なぜ「整数だから」がいるの？',
    `${k} に**整数**をかけた数だけが、${k}の倍数。かける数が整数でないと、${k}の倍数とはかぎらない。`,
    [
      { lines: [ctr(`${k}×4=${k * 4}`), ctr(`${k}×[1/2]=${k % 2 ? `[${k}/2]` : k / 2}`)], note: `$${k * 4}$ は${k}の倍数。でも、$[1/2]$ をかけた数は、${k}の倍数ではない` },
      { text: one && inner.length > 1 ? `$${[...inner].join('$、$')}$ は整数。整数どうしの積も整数だから、$${inner}$ も、いつも整数だよ。` : one ? `文字 $${inner}$ は、はじめに「整数」と決めた。だから $${k}×${inner}$ は${k}の倍数だよ。` : `整数どうしをたしても、ひいても、かけても、答えは整数。だから $${inner}$ も、いつも整数だよ。` },
      ...(rest ? [{ text: `その${k}の倍数より $${rest}$ 大きい数だから、${is}といえる。` }] : []),
    ],
    '「〜は整数だから」を書きわすれるまちがいが多い。テストでは、ここも見られるよ。',
  );
}

/** なぜ、先に数を入れてみるの？ */
export function whyTry(p: Poly): Why {
  const vs = [...new Set(p.flatMap((t) => Object.keys(t.m)))];
  const envs = [0, -1, 10].map((x, i) => Object.fromEntries(vs.map((v, j) => [v, j ? [5, 2, -3][i] : x])));
  const at = (e: Record<string, number>): number => p.reduce((s, t) => s + t.c.n * Object.keys(t.m).reduce((a, k) => a * e[k], 1), 0);
  return why(
    'なぜ、先に数を入れてみるの？',
    '小さい数を入れて値をならべると、どんな数になりそうか、見当がつく。',
    [
      { fig: tab([...vs.map((v) => [v, ...envs.map((e) => `${e[v]}`)]), [mxOf(p), ...envs.map((e) => `${at(e)}`)]], `0 や負の数、大きい数を入れたときの ${mxOf(p)} の値`, { head: 'col' }), note: '整数には、0 も、負の数も、大きい数もある。ここでも、きまりは合っているかな？' },
      { text: '整数は、いくらでもある。だから、数を入れるだけでは「いつでも」とはいえない。見当をつけたら、つぎは**式の形**でたしかめるよ。' },
    ],
  );
}

/** なぜ、3n+3 を 6n にできないの？ */
export function whyMix(p: Poly): Why | undefined {
  const c = constOf(p),
    ls = noConst(p);
  if (ls.length > 1) {
    const [a, b] = ls.map((t) => mxOf([t]).replace(/^-/, ''));
    return why('なぜ、これ以上まとめられないの？', '文字がちがう項は、別の数を表している。1つの項にはまとめられない。', [
      { lines: [ctr(`&x{${a}}`), ctr(`&y{${b}}`)], note: `文字に入る数は、それぞれ別に決まる。だから、$${a}$ と $${b}$ は、分けたままにしておく` },
      { text: '足りないのは、計算ではない。このあと「共通な数でくくる」と、どんな数かが見えてくるよ。' },
    ]);
  }
  if (!ls.length) return undefined;
  const k = ls[0].c.n,
    v = mxOf([{ c: { n: 1, d: 1 }, m: ls[0].m }]);
  if (!c || c < 0 || k < 2) {
    const [a, b] = [mxOf([ls[0]]), Math.abs(c)];
    return why('なぜ、同じ文字の項だけをまとめるの？', `$${v}$ の項は「$${v}$ が何個あるか」、数の項は「1 が何個あるか」。種類が同じものどうしなら、個数をたしたり、ひいたりできる。`, [
      { lines: [ctr(`${v}+${v}=2${v}`), ctr(`3${v}-${v}=2${v}`)], note: `$${v}$ が何個あるかを数えている` },
      { text: c ? `$${a}$ と、数の $${b}$ は種類がちがう。だから、$${mxOf(p)}$ で止める。` : `この式では、数の項は打ち消し合って 0 になり、$${a}$ だけが残った。` },
    ]);
  }
  return why(
    `なぜ、${`$${k}${v}+${c}$`} で止まるの？`,
    `$${k}${v}$ は「$${v}$ が $${k}$ 個」、$${c}$ は「1 が $${c}$ 個」。種類がちがうので、1つにはまとめられない。`,
    [
      {
        fig: tab([[v, `${k}${v}+${c}`, `${k + c}${v}`], ...[1, 2, 3].map((n) => [`${n}`, `${k * n + c}`, { v: `${(k + c) * n}`, ...(k * n + c === (k + c) * n ? {} : { pen: 'e' as const }) }])], `${k}${v}+${c} と ${k + c}${v} の値をくらべた表`),
        note: `$${v}=2$ のとき、もう値がちがう。$${k}${v}+${c}$ と $${k + c}${v}$ は、別の式`,
      },
    ],
    `$${k}${v}+${c}$ を $${k + c}${v}$ とまとめてしまわないようにしよう。`,
  );
}

/** なぜ、うしろの項の符号も変わるの？ */
export const whyMinus = (inside: string, out: string): Why =>
  why(
    'なぜ、うしろの項の符号も変わるの？',
    'かっこの中の**全部**をひくから。どの項も、ひくことになる。',
    [
      { lines: [calc0('10-(3+2)'), calc('10-5'), calc('5')], note: '$3+2$ を、まとめてひく' },
      { lines: [calc0('10-3-2'), calc('5')], note: '3 も 2 もひくと、同じ答え。$10-3+2$ だと $9$ になってしまう' },
      { lines: [ctr(`-(${inside})`), ctr(`${out.startsWith('-') ? '' : '+'}${out}`)], note: 'この問題でも、かっこの中の項を、全部ひく' },
    ],
    '式どうしのひき算では、うしろの式に、かならずかっこをつけよう。',
  );

/** なぜ、同じ文字を使ってはいけないの？ a・b は、1つめ・2つめの形（2m と 2n+1 など） */
export function whyTwo(fa: (n: number) => number, fb: (n: number) => number, ma: string, mb: string, same: string, x: number, y: number): Why {
  const one = tab([['n', ma.replace(/m/g, 'n'), mb], ...[1, 2, 3].map((n) => [`${n}`, `${fa(n)}`, `${fb(n)}`])], '2つの数に同じ文字 n を使ったときの、数の組の表');
  const two = tab([['m', 'n', ma, mb], ...[[1, 3], [x, y], [3, 1]].filter(([p, q], i, a) => a.findIndex(([r, s]) => r === p && s === q) === i).map(([p, q]) => [`${p}`, `${q}`, { v: `${fa(p)}`, pen: 'a' as const }, { v: `${fb(q)}`, pen: 'c' as const }])], '2つの数に別の文字 m と n を使ったときの、数の組の表');
  return why(
    'なぜ、文字を2つ使うの？',
    '同じ文字には、同じ数が入る。2つとも $n$ にすると、2つの数に、かってな関係がついてしまう。',
    [
      { fig: one, note: `2つとも $n$ で表すと、${same}の組しか表せない` },
      { fig: two, note: '別の文字 $m$、$n$ なら、どんな組でも表せる' },
    ],
    '関係のない2つの数には、別の文字を使おう。「連続する」のように関係があるときは、1つの文字で表せる。',
  );
}

/** なぜ、偶数は 2n と書けるの？ */
export const whyEven = (): Why =>
  why(
    'なぜ、2n と 2n＋1 で表すの？',
    '偶数は、2個ずつの組に、ぴったり分けられる数。奇数は、組に分けると、1個余る数。',
    [
      { play: [blocks(2, [{ id: 'a', cols: 3, r: 0, t: '6' }], 'two', '6 は、2個の組が3つ'), blocks(2, [{ id: 'a', cols: 3, r: 1, t: '7' }], 'two', '7 は、2個の組が3つと、1個')], note: '$6=2×3$、$7=2×3+1$。組の数を $n$ とすると、$2n$ と $2n+1$' },
      { text: '$n$ には、0 や負の整数も入る。$n=0$ なら、$2n=0$、$2n+1=1$。0 は偶数だよ。' },
    ],
  );

/** なぜ、10a+b なの？ */
export const whyPlace = (a = 3, b = 5): Why =>
  why(
    'なぜ、ab ではなく 10a＋b なの？',
    '十の位の数字は、「10 が何個あるか」を表している。だから、10 をかけて、一の位をたす。',
    [
      { fig: sticks(a, b, 'one', { ta: `10×${a}`, tb: `${b}` }), note: `$${10 * a + b}=10×${a}+${b}$` },
      { text: `文字式で $ab$ と書くと、$a×b$ という意味。$a=${a}$、$b=${b}$ なら $${a * b}$ になってしまう。` },
    ],
    '数字をならべて書くのと、文字をならべて書くのでは、意味がちがう。',
  );

/** なぜ、言葉まで書くの？ */
export const whySheet = (): Why =>
  why(
    'なぜ、式だけではだめなの？',
    '説明は、読んだ人が「なるほど、いつでもそうだ」と分かるように書くもの。式だけでは、文字の意味も、答えも伝わらない。',
    [
      { text: '**1** 文字が何を表すか（「$n$ を整数とすると」）\n**2** 式と計算\n**3** 理由（「〜は整数だから」）\n**4** 結論（「したがって、〜になる」）' },
      { text: 'この4つがそろっているか、書いたあとで指さして、たしかめよう。' },
    ],
    '文字の説明を書かずに、いきなり式から始めるまちがいが多い。',
  );

/** なぜ、余りはもう1回わるの？ s は、余りどうしをたした（かけた）数。q 個の組が、いくつも作れることもある */
export const whyCarry = (q: number, s: number, op: 'たした' | 'かけた' = 'たした'): Why => {
  const k = Math.floor(s / q),
    r = s % q;
  return why(
    `なぜ、${s} が余りにならないの？`,
    `余りは、わる数 ${q} より小さい。${q} 以上残っていたら、まだ ${q} 個の組が作れる。`,
    [
      { lines: [calc0(`${s}`), calc(`${q}×${k}${r ? `+#b{${r}}` : ''}`)], note: `$${s}$ の中から、$${q}$ 個の組を${k}つ作れる。${r ? `余りは $${r}$` : '残りは無く、ぴったり分けられる'}` },
      { lines: [ctr(`${s}÷${q}=${k}${r ? `"  余り "${r}` : ''}`)], note: `わり算でも、「余り $${s}$」とは書かないね` },
    ],
    `余りどうしを${op}数 $${s}$ を、そのまま余りと答えるまちがいが多い。`,
  );
};
