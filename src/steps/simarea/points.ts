/* まとめ。この単元の「大切なこと」を11個。つまみで動かす図は、倍率（面積・体積）、平行な線の位置、底辺の分け方、平行四辺形の点 E、円錐を切る高さ、水の深さ。
 * 1つの項目に、つまみの図（lab）と動く図（play）の両方は入れない（play のほうは動かず、「もう一度見る」のボタンだけが残る）。 */
import type { Point } from '../../kit/theme.ts';
import { ctr, nv, Q, vals } from './base.ts';
import { fanPts, mesh, nestFig, pairFig, trapPts, type P2 } from './figs.ts';
import { cutFig, pair3, watFig } from './figs3.ts';
import { fracFig } from './flat.ts';
import { paraFig } from './inner.ts';

/** 倍率のつまみ：1辺が1のものと、k 倍のものをならべる */
const kNum = (k: number): string => nv(Q(Math.round(k * 10), 10));
const grow = (k: number, p: number): string => nv(Q(Math.round(k * 10) ** p, 10 ** p));

function trapNums(a: number, b: number): ReturnType<typeof mesh> {
  const pts = trapPts(a, b);
  const c = (s: string): P2 => [[...s].reduce((x, k) => x + pts[k][0], 0) / 3, [...s].reduce((x, k) => x + pts[k][1], 0) / 3];
  return mesh({
    pts,
    segs: ['AB', 'BC', 'CD', 'AD', 'AC', 'BD'],
    par: ['AD', 'BC'],
    fills: [{ p: 'OAD', pen: 'a' }, { p: 'OBC', pen: 'b' }, { p: 'OAB', pen: 'c' }, { p: 'OCD', pen: 'd' }],
    marks: [{ s: 'AD', v: String(a), from: 'O', d: 16 }, { s: 'BC', v: String(b), from: 'O', d: 15 }],
    tags: [{ id: 't1', at: c('OAD'), n: a * a, pen: 'a' }, { id: 't2', at: c('OBC'), n: b * b, pen: 'b' }, { id: 't3', at: c('OAB'), n: a * b, pen: 'c' }, { id: 't4', at: c('OCD'), n: a * b, pen: 'd' }],
    nameAt: { O: [15, 0] },
    legend: [{ id: 'a', name: `上 ${a}×${a}`, pen: 'a' }, { id: 'b', name: `左 ${a}×${b}`, pen: 'c' }, { id: 'c', name: `右 ${a}×${b}`, pen: 'd' }, { id: 'd', name: `下 ${b}×${b}`, pen: 'b' }],
    legX: 238,
    h: 192,
    alt: `台形の対角線でできる4つの三角形。面積の比は、上 ${a * a}、左と右 ${a * b}、下 ${b * b}`,
  });
}

export const points: Point[] = [
  {
    title: '長さが k 倍なら、面積は k² 倍',
    text: '相似な図形では、**周の長さの比は相似比と同じ**、**面積の比は相似比の2乗の比**。\n相似比が $m:n$ なら、面積の比（面積比）は $m^2:n^2$。\n相似比が $2:3$ で、小さいほうの面積が $20\'cm\'^2$ なら、面積の比は $2^2:3^2=4:9$。比の $4$ が $20\'cm\'^2$ だから、比の $1$ は $5\'cm\'^2$、大きいほうは $5×9=45\'cm\'^2$。',
    lab: {
      params: [{ id: 'k', name: '倍率', min: 1, max: 4, step: 0.5, init: 2, fmt: (v) => `${v}倍` }],
      scene: ({ k }) => pairFig({ a: 1, b: k, shape: 'tri', tile: Number.isInteger(k), side: ['1', kNum(k)], tags: [1, Number.isInteger(k) ? k * k : grow(k, 2)], names: ['"もと"', '"大きくした図"'] }),
      say: ({ k }) => `辺を $${kNum(k)}$ 倍にすると、周の長さは $${kNum(k)}$ 倍、面積は $${kNum(k)}×${kNum(k)}=${grow(k, 2)}$ 倍`,
      hint: 'つまみを2倍、3倍と動かして、中の小さい三角形の数を数えてみよう',
    },
    warn: '面積の比を、相似比のままにしない。相似比が $2:3$ なら、面積の比は $4:9$。',
    ex: vals('area', [2, 3, 12], ['tri', 'p']),
  },
  {
    title: '面積の比から、相似比にもどす',
    text: '面積の比は2乗の比だから、もどすときは**平方根**をとる。はじめに、比を簡単にしておくと、らくになる。',
    lines: [ctr('"面積の比 "18:50=9:25'), ctr('"相似比 "√9:√{25}=3:5')],
    warn: '面積の比を、そのまま長さに使わない。長さを求めるときは、かならず相似比にもどす。',
    ex: vals('revlen', [12, 27, 8]),
  },
  {
    title: '台形の部分は、全体からひく',
    text: '$DE//BC$ のとき、$△ADE$ と $△ABC$ は相似。**台形は相似ではない**ので、全体から上の三角形をひいて求める。',
    lab: {
      params: [
        { id: 'a', name: 'AD', min: 1, max: 3, step: 1, init: 1 },
        { id: 'c', name: 'DB', min: 1, max: 3, step: 1, init: 1 },
      ],
      scene: ({ a, c }) => nestFig({ cuts: [a, c], tile: true, tags: [a * a, (a + c) ** 2 - a * a], legend: [{ id: 'a', name: '△ADE', n: a * a, pen: 'a' }, { id: 'c', name: '△ABC', n: (a + c) ** 2, pen: 'd' }, { id: 'b', name: '台形DBCE', n: (a + c) ** 2 - a * a, pen: 'b' }] }),
      say: ({ a, c }) => `相似比は $${a}:${a + c}$、面積の比は $${a * a}:${(a + c) ** 2}$。台形は $${(a + c) ** 2}-${a * a}=${(a + c) ** 2 - a * a}$`,
      hint: '$AD$ と $DB$ を動かして、小さい三角形の数を数えてみよう',
    },
    warn: '$AD:DB$ は相似比ではない。相似比は $AD:AB$。$DE:BC$ は、そのまま相似比になる。',
    ex: vals('cut', [2, 3], ['db']),
  },
  {
    title: '高さが等しい三角形は、底辺の比',
    text: '高さが同じ三角形では、**底辺の比が、そのまま面積の比**になる。2乗はしない。\n全体を $1$ とみれば、1つの図の中の面積を、「全体の何倍か」だけで表せる。',
    lab: {
      params: [
        { id: 'p', name: 'BD', min: 1, max: 5, step: 1, init: 2 },
        { id: 'q', name: 'DC', min: 1, max: 5, step: 1, init: 3 },
      ],
      scene: ({ p, q }) =>
        mesh({
          pts: fanPts(p, q),
          segs: ['AB', 'BC', 'AC', 'AD'],
          fills: [{ p: 'ABD', pen: 'a' }, { p: 'ADC', pen: 'b' }],
          high: [{ from: 'A', to: 'BC' }],
          marks: [{ s: 'BD', v: String(p), from: 'A', pen: 'c' }, { s: 'DC', v: String(q), from: 'A', pen: 'c' }],
          legend: [{ id: 'a', name: '△ABD', n: p, pen: 'a' }, { id: 'b', name: '△ADC', n: q, pen: 'b' }, { id: 'c', name: '△ABC', n: p + q, pen: 'd' }],
          h: 190,
          alt: `BD と DC の比が ${p}：${q} の三角形 ABC`,
        }),
      say: ({ p, q }) => `$BD:DC=${p}:${q}$ だから、面積の比も $${p}:${q}$。$△ABD$ は、全体の $[${p}/${p + q}]$ 倍`,
      hint: '点 $D$ を動かしても、赤い高さは変わらないことを見よう',
    },
    warn: '相似なら2乗の比、高さが同じなら底辺の比。**どちらなのか**を、先に決めよう。',
    ex: vals('base', [2, 3, 1, 2, ''], ['abe']),
  },
  {
    title: '台形の対角線でできる4つの三角形',
    text: '$AD:BC=a:b$ のとき、4つの面積の比は、**上** $a×a$、**左と右** $a×b$、**下** $b×b$。左と右は、いつも等しい。\n台形全体は $(a+b)^2$ にあたる。',
    fig: trapNums(2, 3),
    warn: '左右の三角形は、相似ではなく「高さが同じ」で求める。',
    ex: vals('trap', [2, 3]),
  },
  {
    title: '平行四辺形の中の面積',
    text: '**対角線で半分**、**平行な辺で砂時計の形（相似）**、**高さが同じ**の3つを組み合わせる。求めにくい部分は、全体から**まわりをひく**。',
    lab: {
      params: [
        { id: 'p', name: 'BE', min: 1, max: 3, step: 1, init: 1 },
        { id: 'q', name: 'EC', min: 1, max: 3, step: 1, init: 1 },
      ],
      scene: ({ p, q }) => paraFig(p, q, { k: 'bef', hot: ['BEF', 'ABF', 'AFD', 'FECD'], show: { bef: p * p, abf: p * (p + q), afd: (p + q) ** 2, fecd: (p + q) * (2 * p + q) - p * p } }),
      say: ({ p, q }) => `$△BEF$ と $△DAF$ は相似で、相似比は $${p}:${p + q}$。全体は $${2 * (p + q) * (2 * p + q)}$ だから、$△BEF$ は、全体の $[${p * p}/${2 * (p + q) * (2 * p + q)}]$ 倍`,
      hint: '点 $E$ を動かして、$△ABF$ と $△AFD$ をたすと、いつも全体の半分になることを見よう',
    },
    warn: '$AD$ と等しいのは $EC$ ではなく、$BC$ 全体。',
    ex: vals('para', [1, 1, ''], ['bef']),
  },
  {
    title: '立体：表面積は2乗、体積は3乗',
    text: '形が同じで、大きさだけちがう立体が**相似な立体**。相似比が $m:n$ なら、**表面積の比は** $m^2:n^2$、**体積の比（体積比）は** $m^3:n^3$。',
    lab: {
      params: [{ id: 'k', name: '倍率', min: 1, max: 3, step: 1, init: 2, fmt: (v) => `${v}倍` }],
      scene: ({ k }) => pair3({ a: 1, b: k, shape: 'cube', tile: true, side: ['1', String(k)], names: ['"もと"', '"大きくした立体"'], tags: [undefined, k ** 3] }),
      say: ({ k }) => `1辺を $${k}$ 倍にすると、表面積は $${k}^2=${k * k}$ 倍、体積は $${k}^3=${k ** 3}$ 倍`,
      hint: '小さい立方体が、何個入るかを数えてみよう',
    },
    warn: '円柱や円錐は、**半径の比と高さの比が同じ**ときだけ相似。高さだけで決めない。',
    ex: vals('vol', [2, 3, 40], ['cyl', 'p', 'vol']),
  },
  {
    title: '円錐や角錐を、底面に平行に切る',
    text: '底面に平行に切ると、上の部分は、もとの立体と**相似**。**下の部分は、全体からひく**。\n体積は3乗、側面積は2乗の比で考える。',
    lab: {
      params: [
        { id: 'a', name: '上の高さ', min: 1, max: 3, step: 1, init: 1 },
        { id: 'c', name: '下の高さ', min: 1, max: 3, step: 1, init: 1 },
      ],
      scene: ({ a, c }) => cutFig({ kind: 'cone', cuts: [a, c], gap: 1, tags: [a ** 3, (a + c) ** 3 - a ** 3], legend: [{ id: 'a', name: '上の円錐', n: a ** 3, pen: 'a' }, { id: 'c', name: 'もとの立体', n: (a + c) ** 3, pen: 'd' }, { id: 'b', name: '下の立体', n: (a + c) ** 3 - a ** 3, pen: 'b' }] }),
      say: ({ a, c }) => `相似比は $${a}:${a + c}$、体積の比は $${a ** 3}:${(a + c) ** 3}$。下の立体は $${(a + c) ** 3}-${a ** 3}=${(a + c) ** 3 - a ** 3}$`,
      hint: 'まん中で切ると（上と下が $1:1$）、下の体積は、上の何倍になるかな？',
    },
    warn: '下の立体は、相似ではない。まん中で切ったとき、$8$ は、もとの立体**全体**の数で、下の立体は $7$。',
    ex: vals('conev', [1, 1, '96π'], ['cone', 'all', 'bot']),
  },
  {
    title: '円錐の容器に入れた水',
    text: '水の形は、容器と**相似**な円錐。だから、深さの比の**3乗**が、水の量の比になる。「あとどれだけ入るか」は、いっぱいの量からひく。',
    lab: {
      params: [{ id: 'd', name: '水の深さ', min: 3, max: 9, step: 1, init: 5, fmt: (v) => `${v} cm` }],
      scene: ({ d }) => watFig({ full: 10, deep: d, marks: ["10'cm'", `${d}'cm'`] }),
      say: ({ d }) => `深さは、容器の $[${d}/10]$ 倍。水の量は $([${d}/10])^3=${nv(Q(d ** 3, 1000))}$ 倍`,
      hint: '水の量が半分をこえるのは、深さが何 cm のときかな？',
    },
    warn: '深さが半分でも、水の量は半分ではない。いっぱいの $[1/8]$ しかない。',
    ex: vals('wat', [12, 20, 6], ['cm3', 'rest']),
  },
  {
    title: '量とねだんを、くらべる',
    text: '形が同じ物の量は、長さの比からすぐに分かる。**厚さが同じピザは面積（2乗）**、**すいかや容器は体積（3乗）**。量の比とねだんの比をくらべれば、どちらが得かが分かる。',
    lines: [ctr('"直径 "2:3" のピザ → 量は "4:9'), ctr('"ねだんが "4:9" より安ければ、大が得"')],
    warn: '長さの比と、ねだんの比をくらべてはいけない。',
    ex: vals('shop', [20, 1200, 30, 2400], ['pizza']),
  },
  {
    title: '自分と似た形がくり返す図形',
    text: '正三角形の真ん中をぬくことを、何度もくり返すと、**自分と似た形**がどこまでも続く図形になる。このような図形を **フラクタル** という。1回ごとに、面積は $[3/4]$ 倍、三角形の数は3倍。',
    play: [fracFig(0), fracFig(1), fracFig(2), fracFig(3), fracFig(4)],
    warn: '辺が $[1/2]$ でも、面積は $[1/2]$ ではなく $[1/4]$。',
    ex: vals('frac', [3]),
  },
];
