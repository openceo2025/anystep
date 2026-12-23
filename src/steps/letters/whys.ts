/* 「文字式の書き方」の、なぜ？。どの型でも同じ説明を使う。画面には依存しない。 */
import { at, paper, PW } from '../../figure/chart.ts';
import { poly, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { bars, sheet } from '../../figure/story.ts';
import { why } from '../../kit/build.ts';
import { calc, calc0, ctr } from './lines.ts';
import type { Why } from '../../kit/theme.ts';

/** a が n こならんだ帯。上に全体の書き方 */
export const copies = (a: string, n: number, total: string, alt: string): Scene =>
  sheet(alt, [(y) => bars('w', [{ parts: Array.from({ length: n }, () => ({ n: 1, v: a, pen: 'a' as const })), up: [{ of: [0, n - 1], v: total }] }], { y })]);

/** a×3 と 3×a。同じ長方形を、たてよこ入れかえて見る */
function turned(): Scene[] {
  const grid = (cols: number, rows: number, w: number, h: number, left: string, top: string, note: string): Scene => {
    const x = (PW - w) / 2,
      y = 30;
    const els: El[] = [poly('r', [at(x, y), at(x + w, y), at(x + w, y + h), at(x, y + h)], { pen: 'a', fill: 0.16 })];
    for (let i = 1; i < 3; i++) els.push(cols > rows ? seg(`c${i}`, at(x + (w * i) / 3, y), at(x + (w * i) / 3, y + h), { pen: 'a', w: 1.4 }) : seg(`c${i}`, at(x, y + (h * i) / 3), at(x + w, y + (h * i) / 3), { pen: 'a', w: 1.4 }));
    els.push(
      txt('l', at(x - 16, y + h / 2), left, { size: 16, bold: true, pen: left === 'a' ? 'a' : 'b' }),
      txt('t', at(x + w / 2, y - 14), top, { size: 16, bold: true, pen: top === 'a' ? 'a' : 'b' }),
      txt('n', at(PW / 2, 150), note, { size: 15 }),
    );
    return paper(els, 164, `たて ${left}、よこ ${top} の長方形`);
  };
  return [grid(3, 1, 144, 84, 'a', '3', '面積は a×3'), grid(1, 3, 84, 100, '3', 'a', '面積は 3×a（同じ長方形）')];
}
/** a×a と 2a のちがい */
export const sqVs = (a: string): Scene => {
  const s = 74,
    x = 36,
    y = 14;
  return paper(
    [
      poly('q', [at(x, y), at(x + s, y), at(x + s, y + s), at(x, y + s)], { pen: 'a', fill: 0.18 }),
      txt('q1', at(x + s / 2, y + s + 13), a, { size: 16, pen: 'a', bold: true }),
      txt('q2', at(x - 13, y + s / 2), a, { size: 16, pen: 'a', bold: true }),
      txt('q3', at(x + s / 2, y + s / 2), `${a}×${a}`, { size: 16 }),
      txt('q4', at(x + s / 2 + 8, y + s + 40), `${a}^2（面積）`, { size: 14, bold: true }),
      seg('k1', at(178, y + 40), at(178 + s, y + 40), { pen: 'b', w: 5 }),
      seg('k2', at(178 + s, y + 40), at(178 + 2 * s - 6, y + 40), { pen: 'd', w: 5 }),
      txt('k3', at(178 + s / 2, y + 22), a, { size: 16, pen: 'b', bold: true }),
      txt('k4', at(178 + s * 1.45, y + 22), a, { size: 16, pen: 'd', bold: true }),
      txt('k5', at(178 + s - 5, y + s + 40), `2${a}（${a} が 2つ分）`, { size: 14, bold: true }),
    ],
    y + s + 54,
    `${a}×${a} は正方形の面積、2${a} は長さ ${a} の2つ分`,
  );
};

export const wOmit: Why = why(
  'なぜ、× を書かないの？',
  '数と文字、文字と文字のかけ算では、× をはぶいて、くっつけて書く。',
  [
    { fig: copies('a', 3, '3×a → 3a', 'a を3つならべた帯。全部で 3a'), note: '$3a$ と書いてあれば、「$a$ が 3 つ分」と読める' },
    { lines: [ctr('3×x×y'), ctr('3xy')], note: '記号の × と文字の $x$ は、形がよくにている。× が無いほうが、読みまちがえない' },
  ],
  '数どうしの × は、はぶけない。$2×3$ を $23$ と書くと、「にじゅうさん」になってしまうよ。',
);
export const wFront: Why = why(
  'なぜ、数を前に書くの？',
  'かけ算は、順番を入れかえても答えが同じ。だから、読みやすいように、数を前に書くと決めてある。',
  [
    { play: turned(), note: '向きを変えて見ただけ。$a×3$ も $3×a$ も、同じ面積' },
    { text: '「$a$ 3」と書くと、$a^3$ と見まちがえやすい。$3a$ なら「$a$ が 3 つ分」と、すぐ読める。' },
  ],
  '数を動かすときは、**− の符号もいっしょに**動かそう。$(-3)$ で1つの数だよ。',
);
export const wAbc: Why = why('なぜ、文字の順番をそろえるの？', 'かけ算の順番は、自由に入れかえられる。ふつうは、アルファベットの順にならべる。', [
  { lines: [calc0('b×a'), calc('a×b')], note: 'たとえば $a=2$、$b=5$ なら、$5×2$ と $2×5$。どちらも $10$' },
  { text: 'みんなが同じ順番で書けば、$ba$ と $ab$ が同じものだと、すぐ分かる。円周率の $π$ は数だから、数のすぐ後ろ・文字の前に書くよ。' },
]);
export const wPow = (a: string): Why =>
  why(
    `なぜ、${a}×${a} は 2${a} ではないの？`,
    '同じ文字をかけたときは、かけた個数を、右上の小さい数（**指数**）で書く。',
    [
      { fig: sqVs(a), note: `$${a}^2$ は正方形の面積、$2${a}$ は長さ。まったくべつのもの` },
      { lines: [calc0(`${a}^2=5×5=25`), calc0(`2${a}=2×5=10`)], note: `$${a}=5$ を入れてみると、ちがいがはっきりする` },
    ],
    '指数は、**かけた個数**。たした個数ではないよ。',
  );
export const wOne = (body: string): Why =>
  why(
    'なぜ、1 を書かないの？',
    '1 をかけても、もとの数と同じ。だから、文字の前の 1 は書かない。',
    [
      { lines: [calc0('1×5'), calc('5')], note: `数のときと同じ。「$${body}$ が 1 つ分」は、$${body}$ そのもの` },
      { lines: [calc0(`(-1)×${body}`), calc(`-${body}`)], note: '$(-1)$ をかけると、符号だけが変わる。− は残して、1 だけをとる' },
    ],
    '$0.1a$ の 1 は、はぶけない。$0.1$ で1つの数だからだよ。',
  );
export const wCalc: Why = why('なぜ、数だけ先に計算していいの？', 'かけ算だけの式は、どこから計算しても答えが同じ。だから、数どうしを先にまとめてよい。', [
  { lines: [calc0('2×a×5'), calc('2×5×a'), calc('10×a')], note: '$a=3$ なら、$2×3×5=30$。$10×3=30$。同じになる' },
]);
/** 分数をかける */
export const wTop: Why = why(
  '分数をかけるときは、どこにかける？',
  '分数をかけるときは、**分子にだけ**かける。分母は、そのまま。',
  [
    { lines: [calc0('12×[2/3]'), calc('[12×2/3]'), calc('8')], note: '12 を 3 つに分けた 1 つは 4。その 2 つ分だから 8。同じになる' },
    { lines: [calc0('5×[x/100]'), calc('[5×x/100]')], note: '分子が文字のときも、同じように書ける' },
  ],
  '分母にもかけてしまうと、もとの大きさから変わらなくなるよ。',
);
/** ÷ を分数に。more は、わったあとに、かけるものがあるとき */
export const wFrac = (more: boolean): Why =>
  why(
    more ? '÷ のうしろは、どこまでが分母？' : 'なぜ、÷ を分数で書けるの？',
    more ? '分母に行くのは、**÷ のすぐ後ろにあるものだけ**。× でつながるものは、分子に残る。' : 'わり算の答えは、分数で書ける。わられるほうが上（分子）、わるほうが下（分母）。',
    more
      ? [
          { lines: [calc0('12÷2×3'), calc('6×3'), calc('18')], note: 'かけ算・わり算は、左から順に計算する' },
          { lines: [calc0('[12×3/2]'), calc('[36/2]'), calc('18')], note: '3 を分子に書くと、同じ 18 になる' },
          { lines: [calc0('[12/2×3]'), calc('[12/6]'), calc('2')], note: '3 を分母に書くと 2。ちがう数になってしまう' },
        ]
      : [
          { lines: [calc0('2÷3'), calc('[2/3]')], note: '2 m を 3 人で分けると、1人分は $[2/3]$ m' },
          { lines: [calc0('x÷3'), calc('[x/3]')], note: '数が文字に変わっても、同じように書ける' },
          { lines: [calc0('x÷3'), calc('x×[1/3]'), calc('[1/3]x')], note: '3 でわることは、$[1/3]$ をかけること。だから $[1/3]x$ と書いてもよい' },
        ],
    more ? '$a÷b×c$ は $[ac/b]$、$a÷(b×c)$ は $[a/bc]$。かっこがあるときだけ、$c$ も分母に入るよ。' : '上下を逆にしないように。$x÷3$ は $[3/x]$ ではないよ。',
  );
export const wInv: Why = why(
  'なぜ、逆数をかける形にできるの？',
  '分数や小数でわるときは、逆数をかけるかけ算になおせる。',
  [{ lines: [calc0('6÷[1/2]'), calc('6×2'), calc('12')], note: '6 の中に、$[1/2]$ は 12 こある。2 をかけたのと同じ' }],
  '逆数にするのは、÷ のうしろの数だけ。',
);
export const wSign: Why = why(
  'なぜ、− を前に出せるの？',
  'かけ算・わり算の答えの符号は、負の数の個数で決まる。1個なら、答えは負の数。',
  [
    { lines: [calc0('6÷(-3)=-2'), calc0('(-6)÷3=-2'), calc0('-(6÷3)=-2')], note: '− がどこにあっても、1つだけなら、答えは同じ負の数' },
    { lines: [calc0('5+(-2)'), calc('5-2')], note: '負の数をたすことは、ひくことと同じ' },
  ],
  '負の数が 2 個なら、答えは正の数。− は消えるよ。',
);
export const wReduce: Why = why('なぜ、約分していいの？', '分数は、分子と分母を同じ数でわっても、大きさが変わらない。', [
  { lines: [calc0('[6x/4]'), calc('[~{6}{3}x/~{4}{2}]'), calc('[3x/2]')], note: '6 と 4 を、どちらも 2 でわった。$x$ はそのまま' },
]);
export const wParen = (bottom: boolean): Why =>
  why(
    'なぜ、かっこを書かなくていいの？',
    '分数の線は、上の式と下の式を、それぞれ**1つのまとまり**にする。かっこの代わりになる。',
    bottom
      ? [{ lines: [calc0('12÷(2+4)'), calc('[12/2+4]'), calc('[12/6]')], note: '分母をぜんぶ計算してから、わる' }]
      : [
          { lines: [calc0('(6+4)÷2'), calc('[6+4/2]'), calc('5')], note: '6 と 4 をたしてから、2 でわる' },
          { lines: [calc0('6+4÷2'), calc('6+[4/2]'), calc('8')], note: 'かっこの無い式は、4 だけを 2 でわる。答えがちがう' },
        ],
    '分数の線は、分子の式の**はしからはしまで**引こう。',
  );
export const wLike = (k: string): Why =>
  k
    ? why(
        'なぜ、まとめられるの？',
        '文字の部分が同じ項は、「いくつ分」と「いくつ分」をたして、1つにまとめられる。',
        [
          {
            fig: sheet('x が3つと、x が2つで、合わせて5つ', [
              (y) => bars('w', [{ parts: Array.from({ length: 5 }, (_, i) => ({ n: 1, v: 'x', pen: i < 3 ? ('a' as const) : ('c' as const) })), up: [{ of: [0, 2], v: '3x' }, { of: [3, 4], v: '2x' }], down: [{ of: [0, 4], v: '5x' }] }], { y }),
            ]),
            note: '$x$ が 3 つと 2 つで、5 つ分',
          },
        ],
        '$3x+2$ や $3a+2b$ は、文字の部分がちがうので、これ以上まとめられないよ。',
      )
    : why(
        'なぜ、数だけまとめていいの？',
        '文字のない数どうしは、いつもの計算ができる。',
        [{ lines: [calc0('100+3a+50'), calc('3a+150')], note: '$100$ と $50$ は、$a$ が何であっても、合わせて $150$' }],
        '$3a+150$ を $153a$ としないように。$a$ のついた数と、ついていない数は、たせないよ。',
      );
export const wMore: Why = why(
  '文字のある式は、どこまで計算する？',
  '文字の部分がちがう項は、1つにまとめられない。式のままで答えにしてよい。',
  [
    {
      fig: sheet('a が3つと、b が2つ', [
        (y) => bars('w', [{ parts: [...Array.from({ length: 3 }, () => ({ n: 1.2, v: 'a', pen: 'a' as const })), ...Array.from({ length: 2 }, () => ({ n: 0.8, v: 'b', pen: 'c' as const }))], up: [{ of: [0, 2], v: '3a' }, { of: [3, 4], v: '2b' }] }], { y }),
      ]),
      note: '$a$ と $b$ は、ちがう大きさかもしれない。「5つ分」とは言えない',
    },
    { lines: [calc0('3a+2b=30+2=32'), calc0('5ab=5×10×1=50')], note: '$a=10$、$b=1$ を入れると、ちがう式だと分かる' },
  ],
  '$3a+2b$ を $5ab$ に、$3a+2$ を $5a$ にするのは、いちばん多いまちがい。＋ や − は、はぶけないよ。',
);
