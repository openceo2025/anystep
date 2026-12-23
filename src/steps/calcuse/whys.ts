/* 「なぜ？」の中身。いくつかの型で使うものを、ここに集める。その問題の数・式をもらって書く。 */
import { paper, table } from '../../figure/chart.ts';
import type { Scene } from '../../figure/scene.ts';
import { why } from '../../kit/build.ts';
import { calc, calc0, ctr } from '../../kit/line.ts';
import type { Why, WhyBlock } from '../../kit/theme.ts';
import { mWidth, mx } from '../../math/m.ts';

/** 表だけの図 */
export function tab(rows: Parameters<typeof table>[1], alt: string, o: Parameters<typeof table>[2] = {}): Scene {
  const t = table('t', rows, { head: 'row', rowH: 28, ...o });
  return paper(t.els, t.h, alt);
}

/** なぜ、例を調べるだけではだめなの？ */
export function whyExample(): Why {
  const f = (n: number): number => n * n - n + 11;
  const row = (ns: number[], bad = -1): Scene =>
    tab(
      [['n', 'n^2-n+11', '素数？'], ...ns.map((n) => [`${n}`, n === bad ? { v: `${f(n)}=11×11`, pen: 'e' as const, bold: true } : `${f(n)}`, n === bad ? { v: '×', pen: 'e' as const, bold: true } : { v: '○', pen: 'c' as const }])],
      `n に ${ns.join('、')} を入れて、n²−n+11 が素数かどうかを調べた表`,
    );
  return why(
    'なぜ、例を調べるだけではだめなの？',
    '例は、調べた数で成り立つことしか教えてくれない。整数は、いくらでもあるから、全部は調べきれない。',
    [
      { text: 'たとえば「$n^2-n+11$ は、いつでも素数になる」という予想。$n=1$ から順に調べると…' },
      { play: [row([1, 2, 3, 4, 5]), row([5, 6, 7, 8, 9]), row([7, 8, 9, 10, 11], 11)], note: '10回つづけて合っていたのに、11回めで、はずれた！' },
      { text: '文字を使えば、**どんな整数でも**同じ計算になる。1回の計算で、全部の場合を調べたことになるよ。' },
    ],
    '例は「予想する」ため、文字は「いつでもそうなると示す」ために使う。',
  );
}

/** なぜ「整数だから」がいるの？ */
export function whyInt(k: number, inner: string): Why {
  return why(
    'なぜ「整数だから」がいるの？',
    `$${k}$ に**整数**をかけた数だけが、${k}の倍数。かける数が整数でないと、${k}の倍数とはかぎらない。`,
    [
      { lines: [ctr(`${k}×3=${k * 3}`), ctr(`${k}×[1/${k}]=1`)], note: `$${k * 3}$ は${k}の倍数。でも、$[1/${k}]$ をかけた $1$ は、${k}の倍数ではない` },
      { text: `整数どうしをたしても、ひいても、かけても、答えは整数。だから $${inner}$ も、いつも整数だよ。` },
    ],
    '「〜は整数だから」を書きわすれるまちがいが多い。テストでは、ここも見られるよ。',
  );
}

/** なぜ、式だけではだめなの？ */
export function whySheet(): Why {
  return why(
    'なぜ、式だけではだめなの？',
    '証明は、読んだ人が「なるほど、いつでもそうだ」と分かるように書くもの。式だけでは、文字の意味が伝わらない。',
    [
      { text: '**1** 文字が何を表すか\n**2** 式と計算\n**3** わけ（「〜は整数だから」など）\n**4** 結論（「したがって、〜になる」）' },
      { text: 'この4つがそろっているか、書いたあとで指さして、たしかめよう。' },
    ],
    '文字の説明を書かずに、いきなり式から始めるまちがいが多い。',
  );
}

/** なぜ、k でくくるの？ */
export function whyFactor(p: string, k: number, inner: string): Why {
  return why(
    `なぜ、${k}をかっこの外に出すの？`,
    `${k}の倍数とは、$${k}×$（整数）と書ける数のこと。この形になおせば、${k}の倍数だと、ひと目で分かる。`,
    [
      { lines: [calc0(`${k * 5}=#c{${k}}×5`), calc0(`${p}=#c{${k}}${/^[a-z]+(\^\d)?$/.test(inner) ? '×' + inner : `(${inner})`}`)], note: `数のときと同じ。「$${k}×$ なにか」の形をさがす` },
      { text: `$${p}$ のままだと、${k}の倍数かどうかが、読む人に伝わらない。目あての形に直す所まで書いて、証明になるよ。` },
    ],
  );
}
/** なぜ、残りの数だけ外に出すの？ */
export function whyRest(p: string, k: number, inner: string, rest: number, is: string): Why {
  return why(
    `なぜ、${rest} だけ外に残すの？`,
    `$${k}×$（整数）は ${k} でわりきれる。だから、外に残った $${rest}$ が「${k} でわった余り」になる。`,
    [
      { lines: [calc0(p), calc(`#c{${k}}${/^[a-z]+(\^\d)?$/.test(inner) ? `×${inner}` : `(${inner})`}+#b{${rest}}`)] },
      { text: k === 2 ? '2でわると1余る整数が、**奇数**。だから $2×$（整数）$+1$ の形をめざす。' : `目あてが「${is}」なので、$${k}×$（整数）$+${rest}$ の形をめざす。` },
    ],
  );
}

/** 文字のおき方：連続する数を、1つの文字で表す */
export function whyStep(names: readonly string[], step: number, kind: string, f: (n: number) => number[]): Why {
  return why(
    step === 1 ? 'なぜ、1ずつたすの？' : 'なぜ、2ずつたすの？',
    `連続する${kind}は、${step}ずつ大きくなる。だから、1つの文字で全部の数を表せる。`,
    [
      { fig: tab([['n', ...names], ...[2, 3, 10].map((n) => [`${n}`, ...f(n).map(String)])], `n に 2、3、10 を入れて、連続する${kind}になるかを見た表`), note: `$n$ に何を入れても、連続する${kind}になっている` },
      { text: '別の文字 $m$ と $n$ でおくと、「連続する」という関係が、式に入らないよ。' },
    ],
  );
}

/** 奇数を 2n−1、2n+1 とおくと楽なわけ */
export function whyOddPair(): Why {
  return why(
    'なぜ、2n−1 と 2n+1 とおくの？',
    'どちらも、まん中の偶数 $2n$ から**同じだけ**はなれている。だから、計算すると消し合う項が多くなる。',
    [
      { fig: tab([['おき方', '小さい数の2乗', '大きい数の2乗'], ['2n-1, 2n+1', '4n^2-4n+1', '4n^2+4n+1'], ['2n+1, 2n+3', '4n^2+4n+1', '4n^2+12n+9']], '2n−1、2n+1 とおいたときと、2n+1、2n+3 とおいたときの、2乗の式をくらべた表', { size: 13 }), note: '上の行は、$4n^2$ と $1$ が同じ。符号だけがちがう' },
      { text: '下のように $2n+1$、$2n+3$ とおいても、証明はできる。でも、計算が少し長くなるよ。' },
    ],
    '$2n+1$ と $2m+1$ のように別の文字にすると、「連続する」にならない。',
  );
}

/** 公式を使うと、筆算より楽なわけ（代入の前に式を変形する） */
export function whyFirst(raw: string, short: string, blocks: WhyBlock[] = []): Why {
  return why(
    'なぜ、先に式を変形するの？',
    'どちらも答えは同じ。でも、変形してからのほうが、計算する回数も、大きい数のかけ算も少ない。',
    /* そのまま代入した式が長すぎて1行に入らないときは、短いほうだけを見せる */
    [...(mWidth(mx(raw)) > 23 ? [] : [{ lines: [calc0(raw)], note: 'そのまま代入した式。2乗もかけ算も、1つずつ計算する' }]), { lines: [calc0(short)], note: '変形してから代入した式' }, ...blocks],
    '変形しないで代入しても、まちがいではない。計算まちがいをしやすいだけだよ。',
  );
}
