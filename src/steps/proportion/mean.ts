/* 関数の意味と、比例の式の見分け方。
 *   fun … 身のまわりの2つの量をえらんで、「y は x の関数か」を考える
 *   isp … 式を見て、比例かどうかと、比例定数を答える
 *   ieq … 2x＝3y・y/x＝5・xy＝12 のような等式を「y＝」の形になおしてから、isp と同じように見分ける
 * fun の図は「x のカードから、y のカードへ矢印が何本出るか」。1本なら関数、2本以上なら関数ではない。 */
import { lcm, Q, Q1, qdecPlaces, qeq, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { at, boxAt, paper } from '../../figure/chart.ts';
import { hop, type Hop } from '../../figure/funcfig.ts';
import { seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq, say, type Line } from '../../kit/line.ts';
import { nodesStr, rExpr, rOpt, vals } from '../../kit/vals.ts';
import type { E } from '../../math/ast.ts';
import { mWidth, mx } from '../../math/m.ts';
import { coefMx, nMx, pMx, qnum, sMx } from '../../math/num.ts';
import { coefOf, pdeg, toPoly, type Poly } from '../../math/poly.ts';
import { alt, checkSize, flat, formQuiz, nOf, proMx, proPen, Towers, whyConst, whyDouble, type Mod, type Pro } from './core.ts';

/* ================ fun：y は x の関数か ================ */

export interface Fn {
  v: string;
  /** えらぶ所の名前 */
  t: string;
  /** 場面の文 */
  say: string;
  /** x・y が何か */
  X: string;
  Y: string;
  /** x の値と、そのときの y の値（1つに決まらないときは、いくつか） */
  xs: string[];
  ys: string[][];
  /** 比例・比例でない関数・関数でない */
  type: 'prop' | 'func' | 'no';
  /** 式（式に表せないものは無し） */
  eq?: string;
  /** 1つに決まる（決まらない）わけ */
  one: string;
  /** x の値を決めたときの言い方 */
  when: (x: string, y: string[]) => string;
}
export const FNS: Fn[] = [
  { v: 'sq', t: '正方形の1辺と、まわりの長さ', say: '1辺の長さが $x$ cm の正方形の、まわりの長さを $y$ cm とする。', X: '1辺の長さ', Y: 'まわりの長さ', xs: ['1', '2', '5'], ys: [['4'], ['8'], ['20']], type: 'prop', eq: '4x', one: '正方形の辺は4本とも同じ長さ。1辺が決まれば、まわりの長さは計算で $1$ つに決まる。', when: (x, y) => `1辺が $${x}$ cm なら、まわりは $${x}×4=${y[0]}$（cm）` },
  { v: 'walk', t: '歩いた時間と、進んだ道のり', say: '分速 $60$ m で $x$ 分間歩いたときに進む道のりを $y$ m とする。', X: '歩いた時間', Y: '進んだ道のり', xs: ['5', '10', '15'], ys: [['300'], ['600'], ['900']], type: 'prop', eq: '60x', one: '速さが決まっているので、時間が決まれば、道のりも $1$ つに決まる。', when: (x, y) => `$${x}$ 分歩くと、$60×${x}=${y[0]}$（m）進む` },
  { v: 'para', t: '長方形の横の長さと、面積', say: 'たてが $5$ cm、横が $x$ cm の長方形の面積を $y$ cm² とする。', X: '横の長さ', Y: '面積', xs: ['2', '3', '6'], ys: [['10'], ['15'], ['30']], type: 'prop', eq: '5x', one: 'たての長さは $5$ cm と決まっている。横が決まれば、面積も $1$ つに決まる。', when: (x, y) => `横が $${x}$ cm なら、面積は $5×${x}=${y[0]}$（cm²）` },
  { v: 'area', t: '正方形の1辺と、面積', say: '1辺の長さが $x$ cm の正方形の面積を $y$ cm² とする。', X: '1辺の長さ', Y: '面積', xs: ['1', '2', '3'], ys: [['1'], ['4'], ['9']], type: 'func', eq: 'x^2', one: '正方形の面積は「1辺×1辺」。1辺が決まれば、面積も $1$ つに決まる。', when: (x, y) => `1辺が $${x}$ cm なら、面積は $${x}×${x}=${y[0]}$（cm²）` },
  { v: 'chg', t: '品物の代金と、おつり', say: '$1000$ 円を出して $x$ 円の品物を買ったときの、おつりを $y$ 円とする。', X: '品物の代金', Y: 'おつり', xs: ['200', '350', '600'], ys: [['800'], ['650'], ['400']], type: 'func', eq: '1000-x', one: '代金が決まれば、おつりは「$1000$ 円 − 代金」で $1$ つに決まる。', when: (x, y) => `代金が $${x}$ 円なら、おつりは $1000-${x}=${y[0]}$（円）` },
  { v: 'sum', t: '和が10になる2つの数', say: '$x$ と $y$ をたすと $10$ になる。', X: '1つめの数', Y: '2つめの数', xs: ['3', '8', '12'], ys: [['7'], ['2'], ['-2']], type: 'func', eq: '10-x', one: '和が $10$ と決まっているので、$x$ が決まれば、のこりの $y$ も $1$ つに決まる。', when: (x, y) => `$x=${x}$ なら、$y=10-${x}=${y[0]}$` },
  { v: 'rect', t: '面積が同じ長方形のたてと横', say: '面積が $12$ cm² の長方形の、たてを $x$ cm、横を $y$ cm とする。', X: 'たての長さ', Y: '横の長さ', xs: ['2', '3', '4'], ys: [['6'], ['4'], ['3']], type: 'func', eq: '[12/x]', one: '面積が $12$ cm² と決まっているので、たてが決まれば、横も $1$ つに決まる。', when: (x, y) => `たてが $${x}$ cm なら、横は $12÷${x}=${y[0]}$（cm）` },
  { v: 'div', t: '自然数と、その約数の個数', say: '自然数 $x$ の約数の個数を $y$ 個とする。', X: '自然数', Y: '約数の個数', xs: ['4', '5', '6'], ys: [['3'], ['2'], ['4']], type: 'func', one: '数を1つ決めれば、約数は数えられる。だから、個数は $1$ つに決まる。', when: (x, y) => `$${x}$ の約数は ${({ 4: '$1$、$2$、$4$', 5: '$1$、$5$', 6: '$1$、$2$、$3$、$6$' } as Record<string, string>)[x]} の $${y[0]}$ 個` },
  { v: 'temp', t: 'ある日の時刻と、気温', say: 'ある日の $x$ 時の気温を $y$ ℃とする。', X: '時刻', Y: '気温', xs: ['9', '12', '15'], ys: [['12'], ['17'], ['19']], type: 'func', one: 'ある日の、ある時刻の気温は、温度計で測れば $1$ つに決まる。', when: (x, y) => `$${x}$ 時の気温を測ると、$${y[0]}$ ℃` },
  { v: 'park', t: 'とめた時間と、駐車料金', say: '駐車場の料金は、30分までが $200$ 円。そのあとは30分ごとに $200$ 円ふえる。$x$ 分とめたときの料金を $y$ 円とする。', X: 'とめた時間', Y: '料金', xs: ['20', '40', '50'], ys: [['200'], ['400'], ['400']], type: 'func', one: 'とめた時間が決まれば、料金は決まりのとおりに $1$ つに決まる。', when: (x, y) => `$${x}$ 分とめると、料金は $${y[0]}$ 円` },
  { v: 'body', t: '身長と、体重', say: '身長が $x$ cm の人の体重を $y$ kg とする。', X: '身長', Y: '体重', xs: ['150', '160'], ys: [['42', '50'], ['48', '55', '61']], type: 'no', one: '身長が同じでも、体重は人によってちがう。だから、$1$ つに決まらない。', when: (x, y) => `身長が $${x}$ cm の人でも、体重は ${y.map((s) => `$${s}$ kg`).join('、')} など、いろいろ` },
  { v: 'peri', t: '長方形のまわりの長さと、面積', say: 'まわりの長さが $x$ cm の長方形の面積を $y$ cm² とする。', X: 'まわりの長さ', Y: '面積', xs: ['16', '20'], ys: [['12', '15'], ['9', '21', '25']], type: 'no', one: 'まわりの長さが同じでも、細長い長方形と、正方形に近い長方形では、面積がちがう。', when: (x, y) => (x === '16' ? `まわりが $16$ cm でも、$2×6=${y[0]}$（cm²）や $3×5=${y[1]}$（cm²）がある` : `まわりが $20$ cm でも、$1×9=${y[0]}$、$3×7=${y[1]}$、$5×5=${y[2]}$（cm²）がある`) },
  { v: 'mult', t: '自然数と、その倍数', say: '自然数 $x$ の倍数を $y$ とする。', X: '自然数', Y: 'その倍数', xs: ['3', '5'], ys: [['3', '6', '9'], ['5', '10']], type: 'no', one: '1つの自然数に、倍数はいくつもある。だから、$1$ つに決まらない。', when: (x, y) => `$${x}$ の倍数は ${y.map((s) => `$${s}$`).join('、')}、… と、いくつもある` },
  { v: 'abs', t: '絶対値と、もとの数', say: '絶対値が $x$ である数を $y$ とする。', X: '絶対値', Y: 'もとの数', xs: ['3', '5'], ys: [['3', '-3'], ['5', '-5']], type: 'no', one: '絶対値が同じ数は、正の数と負の数の2つある。だから、$1$ つに決まらない。', when: (x, y) => `絶対値が $${x}$ の数は、$${y[0]}$ と $${y[1]}$ の2つ` },
  { v: 'book', t: '本のページ数と、ねだん', say: 'ページ数が $x$ ページの本のねだんを $y$ 円とする。', X: 'ページ数', Y: 'ねだん', xs: ['100', '200'], ys: [['600', '900'], ['700', '1200', '1500']], type: 'no', one: 'ページ数が同じでも、本によってねだんはちがう。だから、$1$ つに決まらない。', when: (x, y) => `$${x}$ ページの本でも、${y.map((s) => `$${s}$ 円`).join('、')} など、いろいろ` },
];
/** 対応の図。k 番目までの x から、矢印を出す */
export function mapFig(s: Fn, k: number): Scene {
  const right = [...new Set(s.ys.flat())];
  const H = 196,
    top = 42,
    yL = (i: number): number => top + ((H - top - 10) * (i + 0.5)) / s.xs.length,
    yR = (v: string): number => top + ((H - top - 10) * (right.indexOf(v) + 0.5)) / right.length;
  const many = s.type === 'no';
  const els: El[] = [
    txt('hx', at(66, 18), `x"　${s.X}"`, { size: 14, bold: true, pen: 'b' }),
    txt('hy', at(262, 18), `y"　${s.Y}"`, { size: 14, bold: true, pen: 'c' }),
    ...s.xs.flatMap((x, i): El[] => [boxAt(`bx${i}`, 34, yL(i) - 15, 64, 30, { pen: 'b', fill: i < k ? 0.2 : 0.06, w: i < k ? 2 : 1.2 }), txt(`tx${i}`, at(66, yL(i)), x, { size: 16, bold: true, pen: i < k ? 'b' : 'g' })]),
  ];
  const seen = new Set(s.ys.slice(0, k).flat());
  for (const v of right) {
    const on = seen.has(v),
      h = right.length > 4 ? 25 : 28;
    els.push(boxAt(`by${v}`, 230, yR(v) - h / 2, 64, h, { pen: on ? 'c' : 'g', fill: on ? 0.2 : 0.05, w: on ? 2 : 1, o: on ? 1 : 0.4 }));
    if (on) els.push(txt(`ty${v}`, at(262, yR(v)), v, { size: 15, bold: true, pen: 'c' }));
  }
  s.xs.slice(0, k).forEach((_, i) => s.ys[i].forEach((v, j) => els.push(seg(`ar${i}-${j}`, at(102, yL(i)), at(225, yR(v)), { ends: '>', w: 2.2, pen: many ? 'e' : 'a' }))));
  const shown = s.xs.slice(0, k).map((x, i) => `${alt(x)} から ${s.ys[i].map(alt).join('・')}`);
  return paper(els, H, k ? `${s.X}の ${shown.join('、')} へ矢印。${many ? '1つの x から、矢印が何本も出ている' : 'どの x からも、矢印は1本ずつ'}` : `左に${s.X}、右に${s.Y}のカード`);
}
interface Fun {
  k: 'fun';
  s: Fn;
}
const whyFunc = (s: Fn): ReturnType<typeof why> =>
  why(
    '関数って、何のこと？',
    '$x$ の値を $1$ つ決めると、$y$ の値が**ただ** $1$ **つに決まる**とき、$y$ は $x$ の**関数**であるという。',
    [
      { play: [0, ...s.xs.map((_, i) => i + 1)].map((k) => mapFig(s, k)), note: s.type === 'no' ? '1つの $x$ から矢印が**2本以上**出たら、関数ではない' : 'どの $x$ からも、矢印は**1本だけ**出る', ms: 900 },
      { text: 'いろいろな値をとる $x$ や $y$ のような文字を、**変数**という。' },
    ],
    s.type === 'no' ? '$x$ が決まると $y$ が**だいたい**分かる、では関数とはいえない。ただ1つに決まることが大切だよ。' : 'ちがう $x$ から、同じ $y$ に矢印がとどくのは、かまわない。',
  );
export const funMod: Mod<Fun> = {
  kind: {
    k: 'fun',
    name: '関数かどうか',
    group: '関数と比例の式',
    sub: '2つの量をえらんで考える',
    form: '{a}\ny は x の関数かな？',
    f: [],
    o: [{ name: '2つの量', items: FNS.map((s) => ({ v: s.v, t: s.t })) }],
    ex: ['sq', 'body', 'chg', 'div', 'abs'].map((v) => vals('fun', [], [v])),
    note: '前の量が $x$、うしろの量が $y$',
    preview: (v) => mapFig(FNS.find((s) => s.v === v.o[0]) ?? FNS[0], 0),
  },
  read: (v) => ({ k: 'fun', s: FNS.find((s) => s.v === rOpt(v, 0, FNS.map((x) => x.v)))! }),
  text: (p) => `${p.s.t}は、関数？`,
  ask: (p) => ({ text: `${p.s.say}\n$y$ は $x$ の関数といえるかな。` }),
  start: () => '$y$ が $x$ の関数かどうかを決める',
  solve({ s }) {
    const b = steps(),
      no = s.type === 'no';
    b.start([say(`$#b{x}$ … #b{${s.X}}`), say(`$#c{y}$ … #c{${s.Y}}`)], {
      label: '2つの量を見つける',
      goal: '$y$ が $x$ の関数かどうかを決める',
      desc: '$x$ を1つ決めたとき、$y$ がどうなるかを調べる',
      fig: mapFig(s, 0),
    });
    b.add(say(s.when(s.xs[0], s.ys[0])), {
      label: 'x を1つ決めてみる',
      goal: '$x$ を1つ決めると、$y$ がどうなるかを見る',
      desc: no ? `矢印が何本も出た。$x=${s.xs[0]}$ と決めても、$y$ は1つに決まらない` : `$x=${s.xs[0]}$ と決めると、矢印は1本。$y$ は $${s.ys[0][0]}$ だけ`,
      fig: mapFig(s, 1),
      why: why(no ? 'なぜ、1つに決まらないの？' : 'なぜ、1つに決まるの？', s.one, [{ fig: mapFig(s, 1), note: no ? `$x=${s.xs[0]}$ から出る矢印は、1本ではない` : `$x=${s.xs[0]}$ から出る矢印は、1本だけ` }, { text: s.xs[1] ? `ほかの値でも見てみよう。${s.when(s.xs[1], s.ys[1])}。` : s.one }]),
      quiz: choose(`$x=${s.xs[0]}$ と決めると、$y$ の値は？`, no ? '1つに決まらない' : 'ただ1つに決まる', [
        [no ? 'ただ1つに決まる' : '1つに決まらない', no ? '同じ $x$ でも、ちがう $y$ になることはないかな' : '場面の文にもどって、$y$ を求めてみよう。ほかの値になることは、あるかな'],
        s.eq ? ['$y$ は無い', '具体的な数で考えてみよう'] : ['式が無いので、調べられない', '計算の式が無くても、数えたり測ったりすれば分かることがあるよ'],
      ]),
    });
    b.add(no ? say('$1$ つの $x$ に、$y$ が**いくつも**ある') : s.xs.slice(1).map((x, i) => say(s.when(x, s.ys[i + 1]))), {
      label: 'ほかの x でも、たしかめる',
      goal: 'どの $x$ でも同じことがいえるかを見る',
      desc: no ? 'ほかの $x$ でも、矢印は何本も出る' : 'どの $x$ からも、矢印は1本ずつ',
      fig: mapFig(s, s.xs.length),
      fresh: true,
    });
    b.add(say(no ? '$y$ は $x$ の**関数ではない**' : '$y$ は $x$ の**関数である**'), {
      label: '関数かどうかを決める',
      goal: '「ただ1つに決まる」かどうかで決める',
      desc: no ? '$x$ を決めても $y$ がただ1つに決まらないので、関数ではない' : '$x$ を決めると $y$ がただ1つに決まるので、関数である',
      fresh: true,
      why: whyFunc(s),
      quiz: choose('だから、$y$ は $x$ の関数といえる？', no ? '関数ではない' : '関数である', [
        [no ? '関数である' : '関数ではない', '$x$ から出る矢印は、1本だけだったかな'],
        !no && !s.eq && ['式に表せないので、関数ではない', '関数かどうかは、式があるかどうかでは決まらないよ'],
        !no && s.type === 'func' && !!s.eq && ['比例していないので、関数ではない', '比例のほかにも、関数はたくさんあるよ'],
        no && ['$x$ が増えると $y$ も増えそうなので、関数である', '増えるかどうかではなく、1つに決まるかどうかを見よう'],
      ]),
    });
    if (!no) {
      b.add([say(`**${s.Y}**は、**${s.X}**の関数である`), ...(s.eq ? [eq('#c{y}', s.eq)] : [])], {
        label: '「…は…の関数」と書く',
        goal: '言葉と式で表す',
        desc: s.eq ? (s.type === 'prop' ? '式は $y=ax$ の形。関数の中でも、**比例**のなかま' : '式に表せる。ただし $y=ax$ の形ではないので、比例ではない') : '式には表しにくいけれど、関数である',
        fresh: true,
        why: s.eq
          ? why('関数と比例は、どうちがうの？', '比例は、**関数の中の1つ**。$x$ が2倍、3倍になると $y$ も2倍、3倍になる、とくべつな関数。', [{ lines: s.type === 'prop' ? [eq('y', s.eq)] : [eq('y', s.eq), eq('y', 'ax')], note: s.type === 'prop' ? '$y=ax$ の形をしているので、比例' : '上の式は、$y=ax$ の形ではない。比例ではない関数' }, { text: s.type === 'prop' ? '比例でない関数もある。たとえば、おつり $y=1000-x$ など。' : 'でも、$x$ を決めれば $y$ がただ1つに決まる。だから、関数。' }])
          : why('式に表せなくても、関数なの？', '関数かどうかを決めるのは、式ではなく、$x$ **を決めると** $y$ **がただ1つに決まるか**どうか。', [{ fig: mapFig(s, s.xs.length), note: '式は無くても、どの $x$ からも矢印は1本ずつ' }], '「式に書けないから、関数ではない」としないこと。'),
        quiz: choose('「$x$ を決めると $y$ が決まる」を表す言い方は？', `**${s.Y}**は、**${s.X}**の関数である`, [
          [`**${s.X}**は、**${s.Y}**の関数である`, '先に決めるほう（$x$）が「…の関数」の前に来るよ'],
          s.type === 'func' && [`**${s.Y}**は、**${s.X}**に比例する`, '$x$ が2倍になると、$y$ も2倍になっているかな'],
        ]),
      });
    }
    return b.done({
      answer: no ? '$y$ は $x$ の**関数ではない**' : `$y$ は $x$ の**関数である**${s.eq ? `（式は $y=${s.eq}$）` : '（式には表しにくい）'}`,
      check: no ? `$x=${s.xs[1]}$ でもためしてみると、$y$ は ${s.ys[1].map((q) => `$${q}$`).join('、')}${s.v === 'abs' ? ' の2つ' : ' など'}。やはり1つに決まらない！` : `$x=${s.xs[s.xs.length - 1]}$ でもためしてみると、$y$ は $${s.ys[s.ys.length - 1][0]}$ だけ。ちゃんと1つに決まる！`,
      doneGoal: '関数かどうかが分かった！',
    });
  },
};

/* ================ isp：式を見て、比例かどうか ================ */

type Shape = 'prop' | 'plus' | 'inv' | 'sq' | 'num';
interface Isp {
  k: 'isp';
  s: string;
  shape: Shape;
  l?: Pro;
  /** x のときの y */
  f: (x: Rat) => Rat;
  b: Rat;
}
const has = (e: E): boolean => JSON.stringify(e).includes('"k":"v"');
/** 分母に x がある、いちばんかんたんな形（k/x・k÷x）なら、k を返す */
function overX(e: E): Rat | null {
  const one = (n: E, d: E): Rat | null => {
    if (has(n) || !has(d)) return null;
    const p = toPoly(d);
    if (pdeg(p) !== 1 || coefOf(p, 'x', 0).n) return null;
    const c = coefOf(p, 'x', 1),
      k = coefOf(toPoly(n), 'x', 0);
    return Q(k.n * c.d, k.d * c.n);
  };
  if (e.k === '(') return overX(e.e);
  if (e.k === '/') return one(e.n, e.d);
  if (e.k === '+' && e.a.length === 1) {
    const q = overX(e.a[0].e);
    return q && (e.a[0].s < 0 ? qneg(q) : q);
  }
  if (e.k === '*' && e.a.length === 2 && e.a[1].o === '/') return one(e.a[0].e, e.a[1].e);
  return null;
}
const FACE: Record<Exclude<Shape, 'prop'>, (p: Isp) => { no: string; ng: string }> = {
  plus: (p) => ({ no: `うしろに $${sMx(p.b, p.s.includes('.'))}$ がついている`, ng: 'うしろに、数がたされて（ひかれて）いないかな' }),
  inv: () => ({ no: '$x$ をかけるのではなく、$x$ で**わっている**', ng: '$x$ は、分母にあるよ' }),
  sq: () => ({ no: '$x$ が2回かけられている（$x^2$ がある）', ng: '$x$ の右上に、指数がついているよ' }),
  num: () => ({ no: '式の中に $x$ が無い', ng: '$x$ が2倍になったとき、$y$ は変わるかな' }),
};
/** pre は「y＝」の形になおす前の行（ieq の型）。なおしたあとは、isp と同じ手で見分ける */
function solveIsp(p: Isp, pre?: Ieq): ReturnType<Mod<Isp>['solve']> {
  const b = steps(),
    { l, shape } = p;
  const dec = p.s.includes('.');
  const step = l ? l.a.d : 1;
  const xs = (dec ? [1, 2, 3] : [1, 2, 3].map((k) => k * step)).map((x) => Q(x)),
    ys = xs.map(p.f);
  const T = new Towers({ xs, ys, dec, side: false, ...(l ? { unit: qnum(ys[0]) } : shape === 'plus' ? { unit: qnum(ys[1]) - qnum(ys[0]), base: qnum(p.b) } : {}) });
  const N = (q: Rat): string => nMx(q, dec && qdecPlaces(q) >= 0);
  const hx: Hop[] = [hop('x', 0, 1, '×2'), hop('x', 0, 2, '×3', { lift: 2 })];
  const at0 = ys[0].n;
  const ratio = (i: number): Rat | null => (at0 ? Q(ys[i].n * ys[0].d, ys[i].d * ys[0].n) : null);
  /* きりの悪い分数は読みにくいので、「2倍でない」とことばで書く */
  const times = (i: number): string => {
    const q = ratio(i);
    return !q ? '？' : q.d > 4 || Math.abs(q.n) > 20 ? `"${i + 1}倍でない"` : `×${pMx(q)}`;
  };
  const fig0 = T.scene({ y: 'none', alt: '表の x に数を入れた。y はまだ空らん' });
  b.start(pre ? eq(pre.L, pre.R) : eq('y', p.s), {
    label: '問題の式',
    goal: '比例の式 $y=ax$ の形かどうかを見分ける',
    desc: pre?.rows.length ? 'このままでは分かりにくいので、「$y=$」の形になおして見分ける' : '$x$ がいくつのときも $y=ax$ の形なら、$y$ は $x$ に比例する',
    fig: fig0,
  });
  pre?.rows.forEach((r) => b.add(eq(r.l, r.r), { label: r.label, goal: '「$y=$」の形にする', desc: r.desc, fresh: true, why: r.why, quiz: r.quiz }));
  const std = l && (proMx(l) === p.s || !!pre?.rows.length);
  if (l && !std)
    b.add(eq('y', proPen(l)), {
      label: '「数×x」の形になおす',
      goal: '$x$ の前の数が、はっきり見える形にする',
      desc: l.a.d !== 1 && !dec ? `$x$ をかける形に書くと、かける数は $#d{${nOf(l, l.a)}}$` : `まとめると、$x$ の前の数は $#d{${nOf(l, l.a)}}$`,
      why: why('なぜ、同じ式といえるの？', l.a.d !== 1 && !dec ? `$${l.a.d}$ でわることは、$[1/${l.a.d}]$ をかけることと同じ。` : '文字の部分が同じ項は、前の数を計算して1つにまとめられる。', [{ lines: [eq('y', p.s), eq('y', proPen(l))], note: `たとえば $x=${nMx(xs[0])}$ のとき、どちらも $y=${N(ys[0])}$` }]),
      quiz: formQuiz(l, '「数×$x$」の形に書くと、どれ？'),
    });
  b.add([eq('y', '#d{a}x'), eq('y', l ? proPen(l) : p.s)] satisfies Line[], {
    label: '比例の式とくらべる',
    goal: '$y=ax$ の形と見くらべる',
    desc: l ? `上と下をくらべると、$a$ の所に $#d{${nOf(l, l.a)}}$ がある${Math.abs(l.a.n) === l.a.d ? `。$${proMx(l)}$ は $${nOf(l, l.a)}×x$ のこと` : ''}` : `${FACE[shape as Exclude<Shape, 'prop'>](p).no}ので、$y=ax$ の形ではない`,
    fresh: true,
    why: l
      ? whyConst(l)
      : why('「比例の式の形」って、何のこと？', '$y=ax$ は「$x$ に**決まった数を1つかけるだけ**」という形。ほかに何もしない。', [
          { lines: [eq('y', '3x'), eq('y', '-3x'), eq('y', '[1/3]x')], note: 'これは、どれも比例' },
          { lines: [eq('y', 'x+3'), eq('y', '[3/x]'), eq('y', 'x^2')], note: 'これは、どれも比例ではない' },
        ]),
    quiz: choose('$y=ax$ の形になっている？', l ? '$y=ax$ の形になっている' : `${FACE[shape as Exclude<Shape, 'prop'>](p).no}ので、ちがう`, l ? [['$y=ax$ の形ではない', '「決まった数 × $x$」になっていないか、もう一度見よう'], ...(l.a.n < 0 ? [['− がついているので、ちがう', '$a$ は、負の数でもよいよ'] as [string, string]] : l.a.d !== 1 ? [['分数があるので、ちがう', '$a$ は、分数でもよいよ'] as [string, string]] : [])] : [['$y=ax$ の形になっている', FACE[shape as Exclude<Shape, 'prop'>](p).ng], ...(shape === 'plus' ? [['$x$ が増えると $y$ が増えるので、比例の形', '増えるかどうかではなく、式の形を見よう'] as [string, string]] : [])]),
  });
  b.group({
    label: '表で、たしかめる',
    goal: '$x$ を2倍、3倍にして、$y$ がどうなるかを見る',
    desc: l ? '$x$ が2倍、3倍になると、$y$ も2倍、3倍になっている' : '$x$ が2倍、3倍になっても、$y$ は2倍、3倍になっていない',
    quiz: choose('$x$ が2倍、3倍になると、$y$ はどうなる？', l ? '$y$ も2倍、3倍になる' : '$y$ は2倍、3倍にならない', [
      [l ? '$y$ は2倍、3倍にならない' : '$y$ も2倍、3倍になる', '$x$ に数を入れて、$y$ を計算してみよう'],
      /* 表の y が本当に 2ずつ増えるときは、まちがいと言えないので、3ずつにする */
      l ? [`$y$ は${Math.abs(qnum(ys[1]) - qnum(ys[0]) - 2) < 1e-9 ? 3 : 2}ずつ増える`, '「何倍か」で見てみよう'] : null,
    ]),
  });
  b.step(say(`$x=${nMx(xs[0])}$、$${nMx(xs[1])}$、$${nMx(xs[2])}$ のとき、$y=${N(ys[0])}$、$${N(ys[1])}$、$${N(ys[2])}$`), { label: '表をうめる', desc: `$x$ に $${nMx(xs[0])}$、$${nMx(xs[1])}$、$${nMx(xs[2])}$ を入れて、$y$ を計算する`, fig: T.scene({ y: 'all', alt: `y は ${ys.map((y) => alt(N(y))).join('、')}` }), fresh: true });
  b.step(say(l ? '$x$ が2倍、3倍 → $y$ も **2倍、3倍**' : at0 ? '$x$ が2倍、3倍でも、$y$ は**2倍、3倍にならない**' : '$x$ が2倍でも、$y$ は**2倍にならない**'), {
    label: '何倍になったかを見る',
    desc: l ? 'だいだいの矢印と、緑の矢印が、同じ「何倍」になっている' : 'だいだいの矢印と、緑の矢印が、同じにならない',
    fig: T.scene({ y: 'all', hops: [...hx, hop('y', 0, 1, times(1), { pen: l ? 'c' : 'e' }), hop('y', 0, 2, times(2), { lift: 2, pen: l ? 'c' : 'e' })], alt: l ? 'x が2倍、3倍になると、y も2倍、3倍' : 'x が2倍、3倍になっても、y は2倍、3倍にならない' }),
    fresh: true,
    why: l ? whyDouble(l) : why('増えれば比例、ではないの？', '比例かどうかは、「増えるか減るか」ではなく、**「何倍」がそろうか**で決める。', [{ fig: T.scene({ y: 'all', hops: hx, alt: '棒の高さは、2倍、3倍になっていない' }), note: shape === 'plus' ? '灰色の部分は、$x$ が増えても変わらない。だから、全体は2倍にならない' : 'ブロックの高さが、2倍、3倍になっていない' }], '「増えるから比例」「減るから比例ではない」と決めないようにしよう。'),
  });
  if (l) {
    const A = nOf(l, l.a);
    b.add(eq('"比例定数"', `#d{${A}}`), {
      label: '比例定数を答える',
      goal: '$x$ の前にある数を読む',
      desc: `$y=${proPen(l)}$ の、$x$ の前の数。$x$ が変わっても変わらない`,
      fresh: true,
      quiz: choose('比例定数は、どれ？', `$${A}$`, [
        l.a.n < 0 && [`$${nOf(l, qneg(l.a))}$`, '符号も、比例定数のうちだよ'],
        [`$${qeq(l.a, Q1) || qeq(l.a, Q(-1)) ? '0' : `${A}x`}$`, qeq(l.a, Q1) || qeq(l.a, Q(-1)) ? '$x$ の前に数が無いときは、1 が省かれているよ' : '$x$ は、いろいろな値をとる変数。変わらない数だけを答えよう'],
        l.a.d !== 1 && [`$${nMx(Q(l.a.d, l.a.n))}$`, '分母と分子が、逆になっていないかな'],
        l.a.d === 1 && Math.abs(l.a.n) > 1 && [`$${nMx(Q(1, l.a.n))}$`, '$x$ に**かけている**数を答えよう'],
      ]),
    });
  }
  return b.done({
    answer: l ? `$y$ は $x$ に**比例する**。比例定数は $${nOf(l, l.a)}$` : '$y$ は $x$ に**比例しない**',
    check: l
      ? `どの列でも $y÷x$ を計算すると、$${N(ys[0])}÷${nMx(xs[0])}=${nOf(l, l.a)}$、$${N(ys[1])}÷${nMx(xs[1])}=${nOf(l, l.a)}$。いつも同じ数！`
      : `$y÷x$ を計算すると、$${N(ys[0])}÷${nMx(xs[0])}=${N(Q(ys[0].n * xs[0].d, ys[0].d * xs[0].n))}$、$${N(ys[1])}÷${nMx(xs[1])}=${N(Q(ys[1].n * xs[1].d, ys[1].d * xs[1].n))}$。同じ数にならないので、比例ではない！`,
    doneGoal: l ? '比例の式だと分かった！' : '比例ではないと分かった！',
  });
}
export const ispMod: Mod<Isp> = {
  kind: {
    k: 'isp',
    name: '式を見て比例か',
    group: '関数と比例の式',
    sub: '比例かどうかと、比例定数',
    form: '$y=$ {0}\ny は x に比例する？',
    f: [{ name: '式', keys: ['x', 'frac', 'sq', 'paren'], size: 'l' }],
    ex: [vals('isp', ['-3x']), vals('isp', ['x+3']), vals('isp', ['[x/4]']), vals('isp', ['[12/x]']), vals('isp', ['-x'])],
    note: '$[x/4]$ や $x÷4$ の形で入れてもよい',
  },
  read(v) {
    const e = rExpr(v.f[0], '式', { vars: 'x' }),
      s = nodesStr(v.f[0]);
    if (mWidth(mx(s)) > 9) throw new UserError('式が長すぎます。もう少し短い式にしてください');
    const k = overX(e);
    if (k) {
      checkSize('式の数', k, 1000, 1);
      if (k.d !== 1) throw new UserError('式の中の数が、こまかすぎます。整数にしてください');
      return { k: 'isp', s, shape: 'inv', f: (x) => Q(k.n * x.d, k.d * x.n), b: Q(0) };
    }
    let P: Poly;
    try {
      P = toPoly(e);
    } catch {
      throw new UserError('この形の式は、調べられません。3x や x＋3、6/x のような式にしてください');
    }
    if (pdeg(P) > 2) throw new UserError('x の3乗より大きい式は、調べられません。もう少しかんたんな式にしてください');
    const a2 = coefOf(P, 'x', 2),
      a = coefOf(P, 'x', 1),
      c = coefOf(P, 'x', 0);
    [a2, a, c].forEach((q) => checkSize('式の数', q, 1000, 10));
    const f = (x: Rat): Rat => {
      const t = [
        [a2.n * x.n * x.n, a2.d * x.d * x.d],
        [a.n * x.n, a.d * x.d],
        [c.n, c.d],
      ];
      return t.reduce((s, [n, d]) => Q(s.n * d + n * s.d, s.d * d), Q(0));
    };
    if (a2.n) return { k: 'isp', s, shape: 'sq', f, b: c };
    if (!a.n) return { k: 'isp', s, shape: 'num', f, b: c };
    if (c.n) return { k: 'isp', s, shape: 'plus', f, b: c };
    return { k: 'isp', s, shape: 'prop', f, b: c, l: { a, dec: s.includes('.') && qdecPlaces(a) >= 0 } };
  },
  text: (p) => `y＝${flat(p.s)} は、比例？`,
  ask: (p) => ({ text: '次の式で、$y$ は $x$ に比例するといえるかな。比例するときは、比例定数も答えよう。', lines: [ctr(`y=${p.s}`)] }),
  start: () => '比例かどうかと、比例定数を答える',
  solve: solveIsp,
};

/* ================ ieq：等式を「y＝」の形になおして、比例かどうか ================ */

interface Row {
  l: string;
  r: string;
  label: string;
  desc: string;
  why?: ReturnType<typeof why>;
  quiz?: ReturnType<typeof choose>;
}
interface Ieq {
  k: 'ieq';
  L: string;
  R: string;
  rows: Row[];
  /** 「y＝」の形にしたあとの式 */
  p: Isp;
}
/** ax＋by＋c を、書く順（x・y・数）にならべる */
const lin = (x: Rat, y: Rat, c: Rat): string => {
  let s = '';
  for (const [q, v] of [[x, 'x'], [y, 'y'], [c, '']] as const) if (q.n) s += v ? coefMx(q, v, !s) : s ? sMx(q) : nMx(q);
  return s || '0';
};
const mulQ = (a: Rat, b: Rat): Rat => Q(a.n * b.n, a.d * b.d);
/** 分母に文字がある辺（y/x、12/x など）を、分子と分母に分ける。無ければ分母は 1 */
function split(e: E): { n: Poly; d: Poly | null } {
  if (e.k === '(') return split(e.e);
  if (e.k === '+' && e.a.length === 1 && e.a[0].s > 0) return split(e.a[0].e);
  const two = (a: E, b: E): { n: Poly; d: Poly | null } | null => (/"k":"v"/.test(JSON.stringify(b)) ? { n: toPoly(a), d: toPoly(b) } : null);
  return (e.k === '/' && two(e.n, e.d)) || (e.k === '*' && e.a.length === 2 && e.a[1].o === '/' && two(e.a[0].e, e.a[1].e)) || { n: toPoly(e), d: null };
}
/** 1次式の x・y・数と、xy の係数。ほかの項があれば null */
function parts(P: Poly): { x: Rat; y: Rat; c: Rat; xy: Rat } | null {
  const o = { x: Q(0), y: Q(0), c: Q(0), xy: Q(0) };
  for (const t of P) {
    const [i, j] = [t.m.x ?? 0, t.m.y ?? 0];
    if (i > 1 || j > 1) return null;
    o[i ? (j ? 'xy' : 'x') : j ? 'y' : 'c'] = t.c;
  }
  return o;
}
const NOFORM = 'この形の式は、調べられません。2x＝3y や y/x＝5、xy＝12 のような式にしてください';
function readIeq(ln: E, rn: E, L: string, R: string): Ieq {
  let a: ReturnType<typeof parts>, b: ReturnType<typeof parts>, den: string;
  try {
    const [l, r] = [split(ln), split(rn)];
    if (l.d && r.d) throw 0;
    /* 分母に文字があるときは、その文字を両辺にかけた形にして考える */
    const D = l.d ?? r.d,
      other = parts(l.d ? r.n : l.n),
      top = parts(l.d ? l.n : r.n);
    den = '';
    if (D) {
      const d = parts(D);
      if (!d || !other || !top || d.c.n || d.xy.n || (d.x.n && d.y.n) || top.xy.n) throw 0;
      const v = d.x.n ? 'x' : 'y',
        c = d.x.n ? d.x : d.y;
      den = coefMx(c, v);
      if (!other[v].n && !other.xy.n && !other[v === 'x' ? 'y' : 'x'].n) {
        const o = { x: Q(0), y: Q(0), c: Q(0), xy: Q(0), [v]: mulQ(other.c, c) };
        [a, b] = l.d ? [top, o] : [o, top];
      } else if (!other[v].n && !other.xy.n && !other.c.n) {
        const o = { x: Q(0), y: Q(0), c: Q(0), xy: mulQ(other[v === 'x' ? 'y' : 'x'], c) };
        [a, b] = l.d ? [top, o] : [o, top];
      } else throw 0;
    } else [a, b] = [other && parts(l.n), parts(r.n)];
    if (!a || !b) throw 0;
  } catch {
    throw new UserError(NOFORM);
  }
  const sub = (p: Rat, q: Rat): Rat => Q(p.n * q.d - q.n * p.d, p.d * q.d);
  const d = { x: sub(a.x, b.x), y: sub(a.y, b.y), c: sub(a.c, b.c), xy: sub(a.xy, b.xy) };
  Object.values(d).forEach((q) => checkSize('式の数', q, 1000, 10));
  if (!d.y.n && !d.xy.n) throw new UserError('式の中に y がありません。x と y の両方が入った式にしてください');
  if (!d.x.n && !d.xy.n) throw new UserError('式の中に x がありません。x と y の両方が入った式にしてください');
  if (d.xy.n && (d.x.n || d.y.n || !d.c.n)) throw new UserError(NOFORM);
  const rows: Row[] = [];
  /* はじめから y＝12/x なら、何もなおさない */
  if (L === 'y' && den === 'x' && d.xy.n) {
    const k = Q(-d.c.n * d.xy.d, d.c.d * d.xy.n);
    return { k: 'ieq', L, R, rows, p: { k: 'isp', s: R, shape: 'inv', f: (x) => Q(k.n * x.d, k.d * x.n), b: Q(0) } };
  }
  const show = (t: { x: Rat; y: Rat; c: Rat; xy: Rat }): string => (t.xy.n ? coefMx(t.xy, 'xy') : lin(t.x, t.y, t.c));
  let l0 = L,
    r0 = R;
  const push = (r: Row): void => {
    if (r.l === l0 && r.r === r0) return;
    rows.push(r);
    [l0, r0] = [r.l, r.r];
  };
  if (den) push({ l: show(a), r: show(b), label: `両辺に ${den.replace('-', '−')} をかける`, desc: `分母の $${den}$ をなくすために、両辺に $${den}$ をかける`, why: why('なぜ、かけると分母がなくなるの？', '同じ数でわってから、同じ数をかけると、もとにもどる。両辺に同じ数をかけても、等しいまま。', [{ lines: [eq('[6/2]×2', '6')], note: '$2$ でわって $2$ をかけると、もとの $6$' }, { lines: [eq(L, R), eq(show(a), show(b))] }]) });
  if (d.xy.n) {
    /* xy＝k：x でわると、反比例の式になる */
    const k = Q(-d.c.n * d.xy.d, d.c.d * d.xy.n);
    checkSize('式の数', k, 1000, 1);
    if (k.d !== 1) throw new UserError('「y＝」の形にすると、分子が分数になります。数を見直してください');
    if (a.c.n && !a.xy.n && b.xy.n) push({ l: show(b), r: show(a), label: '左右を入れかえる', desc: '$y$ のある辺を左に書く' });
    if (l0 !== 'xy') push({ l: 'xy', r: nMx(k), label: 'xy だけにする', desc: '$xy$ の前の数で、両辺をわる' });
    const form = `${k.n < 0 ? '-' : ''}[${Math.abs(k.n)}/x]`;
    push({
      l: 'y',
      r: form,
      label: '両辺を x でわる',
      desc: `$xy$ は $x×y$ のこと。両辺を $x$ でわると、$y$ だけが左に残る`,
      quiz: choose('「$y=$」の形になおすと、どれ？', `$y=${form}$`, [
        [`$y=${coefMx(k, 'x')}$`, '$y$ には $x$ がかかっているよ。両辺を $x$ で**わろう**'],
        [`$y=${nMx(k)}-x$`, '$xy$ は、たし算ではなく、かけ算だよ'],
      ]),
    });
    return { k: 'ieq', L, R, rows, p: { k: 'isp', s: form, shape: 'inv', f: (x) => Q(k.n * x.d, k.d * x.n), b: Q(0) } };
  }
  const m1 = (q: Rat): Rat => mulQ(q, Q(-1));
  const sx = Q(-d.x.n * d.y.d, d.x.d * d.y.n),
    sc = Q(-d.c.n * d.y.d, d.c.d * d.y.n);
  [sx, sc].forEach((q) => checkSize('「y＝」の形にしたときの数', q, 1000, 60));
  /* もう「y＝」の形なら、そのまま見分ける（打ったままの順で見せる） */
  const ready = L === 'y' && !b.y.n;
  const goal = lin(sx, Q(0), sc);
  if (!ready) {
    /* y の前が分数のときは、先に分母をはらう */
    const big = [a, b].flatMap((t) => [t.x, t.y, t.c]).reduce((n, q) => lcm(n, q.d), 1);
    if (big > 1 && d.y.d > 1) {
      const M = Q(big),
        up = (t: NonNullable<typeof a>): NonNullable<typeof a> => ({ x: mulQ(t.x, M), y: mulQ(t.y, M), c: mulQ(t.c, M), xy: Q(0) });
      [a, b] = [up(a), up(b)];
      d.x = mulQ(d.x, M);
      d.y = mulQ(d.y, M);
      d.c = mulQ(d.c, M);
      push({ l: show(a), r: show(b), label: `両辺に ${big} をかける`, desc: `分母をなくすために、両辺に $${big}$ をかける` });
    }
    const pure = (t: NonNullable<typeof a>): boolean => !!t.y.n && !t.x.n && !t.c.n;
    if (pure(b) && !a.y.n) push({ l: show(b), r: show(a), label: '左右を入れかえる', desc: '$y$ のある辺を左に書く。左右を入れかえても、等しいまま' });
    else if (!(pure(a) && !b.y.n)) {
      const rx = m1(d.x),
        rc = m1(d.c);
      push({
        l: lin(Q(0), d.y, Q(0)),
        r: lin(rx, Q(0), rc),
        label: 'y の項だけを左にする',
        desc: '$y$ の項は左辺へ、ほかの項は右辺へ**移項**する。符号が変わる',
        why: why('なぜ、符号が変わるの？', '両辺から同じものをひいたり、両辺に同じものをたしたりしているから。', [{ lines: [eq('y-3x', '0'), eq('y-3x+3x', '0+3x'), eq('y', '3x')], note: '両辺に $3x$ をたすと、左の $-3x$ が消えて、右に $+3x$ が出る' }]),
      });
    }
    const yq = pure(a) || l0 === lin(Q(0), d.y, Q(0)) ? (l0 === show(b) && pure(b) ? b.y : l0 === show(a) && pure(a) ? a.y : d.y) : pure(b) ? b.y : d.y;
    if (!qeq(yq, Q1)) push({ l: 'y', r: goal, label: qeq(yq, Q(-1)) ? '両辺の符号を変える' : `両辺を ${nMx(yq).replace('-', '−')} でわる`, desc: qeq(yq, Q(-1)) ? '両辺に $-1$ をかけて、$y$ の前の − をなくす' : `$y$ の前の数 $${nMx(yq)}$ で、両辺をわる`, why: why('なぜ、「y＝」の形にするの？', `「$y=$」の形にすると、$y=ax$ と見くらべられる。両辺を $${nMx(yq)}$ でわれば、左は $y$ だけになる。`, [{ lines: [eq(l0, r0), eq('y', goal)], note: '同じ数で両辺をわっても、等しいまま' }]) });
    /* 問いは、「y＝」の形になった、最後の行につける */
    const last = rows[rows.length - 1];
    if (last)
      last.quiz = choose('「$y=$」の形になおすと、どれ？', `$y=${goal}$`, [
        !sc.n && Math.abs(sx.n) !== sx.d && [`$y=${coefMx(Q(sx.d, sx.n), 'x')}$`, 'わる数と、わられる数が逆になっていないかな'],
        [`$y=${lin(m1(sx), Q(0), sc)}$`, '$x$ の項の符号を、たしかめよう'],
        sc.n ? [`$y=${lin(sx, Q(0), m1(sc))}$`, '数の項の符号を、たしかめよう'] : null,
        !sc.n && [`$y=${qeq(sx, Q1) ? '[1/x]' : `x${sMx(sx)}`}$`, 'たし算ではなく、かけ算の形だよ'],
      ]);
  }
  const s = ready ? R : goal;
  const f = (x: Rat): Rat => {
    const t = mulQ(sx, x);
    return Q(t.n * sc.d + sc.n * t.d, t.d * sc.d);
  };
  return { k: 'ieq', L, R, rows, p: sc.n ? { k: 'isp', s, shape: 'plus', f, b: sc } : { k: 'isp', s, shape: 'prop', f, b: sc, l: { a: sx, dec: ready && s.includes('.') && qdecPlaces(sx) >= 0 } } };
}
export const ieqMod: Mod<Ieq> = {
  kind: {
    k: 'ieq',
    name: '等式を見て比例か',
    group: '関数と比例の式',
    sub: '2x＝3y・y/x＝5・xy＝12 など',
    form: '{0} $=$ {1}\ny は x に比例する？',
    f: [
      { name: '左の式', keys: ['x', 'y', 'frac', 'paren'], size: 'm' },
      { name: '右の式', keys: ['x', 'y', 'frac', 'paren'], size: 'm' },
    ],
    ex: [vals('ieq', ['[y/x]', '5']), vals('ieq', ['2x', '3y']), vals('ieq', ['xy', '12']), vals('ieq', ['4x-y', '0']), vals('ieq', ['x+y', '10'])],
    note: '「$y=$」の形でない式は、ここに入れよう',
  },
  read(v) {
    const [l, r] = [0, 1].map((i) => rExpr(v.f[i], ['左の式', '右の式'][i], { vars: 'xy' })),
      [L, R] = [0, 1].map((i) => nodesStr(v.f[i]));
    if (mWidth(mx(`${L}=${R}`)) > 11) throw new UserError('式が長すぎます。もう少し短い式にしてください');
    return readIeq(l, r, L, R);
  },
  text: (p) => `${flat(p.L)}＝${flat(p.R)} は、比例？`,
  ask: (p) => ({ text: '次の式で、$y$ は $x$ に比例するといえるかな。比例するときは、比例定数も答えよう。', lines: [ctr(`${p.L}=${p.R}`)] }),
  start: () => '比例かどうかと、比例定数を答える',
  solve: (p) => solveIsp(p.p, p),
};
