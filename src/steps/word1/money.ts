/* 代金と個数・お金の問題。
 *   buy1 りんご何個かと箱   buy2 2種類を合わせて買う   same 2通りの買い方で代金が同じ
 *   left 買ったあとの残り   save 何か月後の貯金         give わたして同じにする */
import { Q, qadd, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { LinEq } from '../../kit/algebra.ts';
import { choose, why } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { Story, askEq, askExp, askSame, name, whyFit } from '../../kit/story.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { StepTable, at, bars, boxAt, brace, sheet, wOf, type BarPart, type Bars, type Block } from '../../figure/story.ts';
import { circ, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { inP, isNat, nd, num, nx, steps10, sumE, td, timesE, type Word } from './word.ts';

/* ---- 共通 ---- */

const yen = (n: Rat | number): string => `$${nd(n)}$ 円`;
/** 「代金＝1個の値段×個数」を、1個・2個・3個…と順にふやして見せる表 */
function priceTable(a: number, unit: string): Scene {
  const T = new StepTable('pt', [[`"${unit}数"`, '1', '2', '3', '…', 'x'].map((v) => ({ v })), [{ v: '代金' }, ...[1, 2, 3].map((k) => ({ v: `${a * k}` })), { v: '…' }, { v: nx(a), pen: 'a' as Pen, bold: true, fill: 'a' as Pen }]], { head: 'col' });
  return sheet(`${unit}数が 1、2、3 のときの代金と、x のときの代金の表`, [(y) => T.at(9, { y })]);
}
const whyPrice = (a: number, what: string, unit: string): ReturnType<typeof why> =>
  why(`${what}の代金は、なぜかけ算なの？`, `代金 ＝ 1${unit}の値段 × ${unit}数。${unit}数が $x$ でも、同じように書ける。`, [
    { fig: priceTable(a, unit), note: `1${unit}ふえるごとに、代金は $${a}$ 円ずつふえる。$x$ ${unit}なら $${a}×x=${nx(a)}$（円）` },
  ]);
/** 帯1本の下に「2つに分けて書いても、1つに書いても、同じ長さ」を見せる図 */
function sameLength(id: string, up: { n: number; v: string; pen: Pen }[], down: { v: string }, alt: string): Scene {
  const sum = up.reduce((s, p) => s + p.n, 0);
  return sheet(alt, [(y) => bars(id, [{ parts: up }, { parts: [{ n: sum, v: down.v, pen: 'b', fill: 0.16 }] }], { y, gap: 3 })]);
}

/** 「B の k 倍」を、B と同じ長さの箱を k 個ならべて見せる（k が大きいときや、せまいときは、文字を省く） */
function times(n: number, k: number, v: string, max: number, pen: Pen): BarPart[] {
  const wide = ((n / k / max) * 268 - 8) / wOf(v, 14) > 0.78;
  return Array.from({ length: k }, (_, i) => ({ n: n / k, v: wide || i === 0 ? v : '', pen, id: `k${i}` }));
}

/* ---- buy1：りんご何個かと、箱 ---- */

const ITEM1 = {
  apple: { a: 'りんご', box: '箱', pa: [90, 180], pb: [50, 200] },
  cake: { a: 'ケーキ', box: '箱', pa: [250, 420], pb: [50, 150] },
  pudding: { a: 'プリン', box: 'かご', pa: [120, 250], pb: [100, 300] },
} as const;
type Item1 = keyof typeof ITEM1;
interface Buy1 {
  a: number;
  b: number;
  T: number;
  it: Item1;
}
/** 品物の丸を n 個（分からないうちは、とちゅうを「…」）と、入れもの */
function goods(y: number, a: number, box: string, b: number, n: number | null, o: { pen: Pen; label: string }): Block {
  const r = 14,
    room = 262;
  const show = n !== null && n <= 14 ? n : null;
  const step = show ? Math.min(31, room / Math.max(1, show)) : 34;
  const R = Math.min(r, step / 2 - 0.8);
  const xs = show ? Array.from({ length: show }, (_, i) => R + 1 + i * step) : [0, 1, 2, 5].map((i) => R + 1 + i * step);
  const els: El[] = [];
  xs.forEach((x, i) => {
    const id = `g${!show && i === 3 ? 'z' : show && i === show - 1 ? 'z' : i}`;
    els.push(circ(id, at(x, y + 16), R, { pen: o.pen, fill: 0.16, w: 1.8, enter: 'fade' }));
    if (R > 9.5) els.push(txt(`${id}-t`, at(x, y + 16), String(a), { size: Math.min(11.5, (R * 2 - 4) / Math.max(1.5, wOf(String(a), 1))) }));
  });
  if (!show) els.push(txt('g-etc', at(R + 1 + 3.5 * step, y + 16), '…', { size: 18, bold: true, pen: o.pen }));
  const end = show ? xs[xs.length - 1] + R : R + 1 + 5 * step + R;
  els.push(...brace('g-n', 0, end + 1, y + 33, o.label, { down: true, pen: o.pen }));
  /* 入れもの */
  const bx = 285;
  els.push(boxAt('bx', bx, y + 6, 38, 24, { pen: 'b', fill: 0.16 }), seg('bx-l', at(bx - 3, y + 6), at(bx + 41, y + 6), { pen: 'b', w: 3 }), txt('bx-t', at(bx + 19, y + 18.5), String(b), { size: Math.min(12, 30 / wOf(String(b), 1)) }), txt('bx-n', at(bx + 19, y + 42), box, { size: 12.5, pen: 'b' }));
  els.push(txt('g-p', at((end + bx) / 2, y + 18), '+', { size: 18, bold: true, pen: 'g' }));
  return { els, h: y + 60 };
}
export const buy1: Word<Buy1> = {
  kind: {
    k: 'buy1',
    name: '何個かと、箱',
    group: '代金と個数',
    sub: '品物を何個かと、箱を1つ買う',
    form: '1個 {0} 円の{a}を何個かと、\n{1} 円の入れものを1つ買うと、\n代金の合計は {2} 円',
    f: [
      { name: '1個の値段', ops: '', size: 'm' },
      { name: '入れものの値段', ops: '', size: 'm' },
      { name: '代金の合計', ops: '', size: 'm' },
    ],
    o: [{ name: '品物', items: [{ v: 'apple', t: 'りんご' }, { v: 'cake', t: 'ケーキ' }, { v: 'pudding', t: 'プリン' }] }],
    ex: [vals('buy1', [120, 80, 800], ['apple']), vals('buy1', [350, 100, 1850], ['cake']), vals('buy1', [160, 250, 1690], ['pudding'])],
    note: '買った個数を求める',
  },
  make: (t) => {
    const it = t.pick(['apple', 'cake', 'pudding'] as const),
      I = ITEM1[it];
    const a = steps10(t, I.pa[0], I.pa[1]),
      b = steps10(t, I.pb[0], I.pb[1]),
      x = t.ri(3, 9);
    return vals('buy1', [a, b, a * x + b], [it]);
  },
  read: (v) => {
    const it = rOpt(v, 0, ['apple', 'cake', 'pudding'] as const);
    const a = rInt(v.f[0], '1個の値段', { min: 1, max: 100000 }),
      b = rInt(v.f[1], '入れものの値段', { min: 0, max: 100000 }),
      T = rInt(v.f[2], '代金の合計', { min: 1, max: 1000000 });
    if (T <= b) throw new UserError('代金の合計は、入れものの値段より大きくしてください');
    return { a, b, T, it };
  },
  text: (p) => `${p.a}円の${ITEM1[p.it].a}何個かと${p.b}円の${ITEM1[p.it].box}で${p.T}円`,
  ask: (p) => `1個 ${yen(p.a)}の${ITEM1[p.it].a}を何個かと、${yen(p.b)}の${ITEM1[p.it].box}を1つ買うと、代金の合計は ${yen(p.T)}になった。${ITEM1[p.it].a}を何個買った？`,
  start: (p) => `${ITEM1[p.it].a}の個数を求める`,
  solve(p) {
    const { a, b, T } = p,
      I = ITEM1[p.it],
      s = new Story();
    const x = qdiv(Q(T - b), Q(a));
    const fig = (k: 0 | 1 | 2 | 3 | 4 | 5): Scene => {
      const n = k === 5 && isNat(x) ? x.n : null;
      return sheet(
        `1個 ${a}円の${I.a}と、${b}円の${I.box}。代金の合計 ${T}円を表す帯。${['個数はまだ分からない', `${I.a}は x 個`, `${I.a}の代金は ${nx(a)} 円`, `${nx(a)} と ${b} を合わせて ${T}`, '', `${I.a}は ${td(x)}個`][k]}`,
        [
          (y) => goods(y, a, I.box, b, n, { pen: k ? 'a' : 'g', label: k === 0 ? '？個' : k === 5 ? `#a{${nd(x)}} 個` : '#a{x} 個' }),
          (y) =>
            bars(
              't',
              [
                {
                  parts: [
                    { n: k === 5 ? T - b : 7, v: k < 2 ? `"${I.a}の代金 ？円"` : k === 5 ? `${nd(Q(T - b))} 円` : `${nx(a)} 円`, pen: k < 2 ? 'g' : 'a', ...(k === 2 ? { hot: true } : {}) },
                    { n: k === 5 ? Math.max(b, 0) : b ? 3 : 0, v: `${b} 円`, pen: 'b' },
                  ],
                  down: [{ of: [0, 1], v: `代金の合計 ${T} 円`, ...(k === 3 ? { hot: true, pen: 'b' as Pen } : {}) }],
                },
              ],
              { y },
            ),
        ],
        { gap: 6 },
      );
    };
    s.draw(fig(0), { desc: `${I.a}が何個かは、まだ分からない。全部で ${yen(T)}になる` });
    s.let(`${I.a}の個数`, '個', {
      fig: fig(1),
      ng: [
        [`${I.a}1個の値段`, `1個の値段は ${yen(a)}と、もう分かっているよ。$x$ にするのは、分からない数だよ`],
        ['代金の合計', `代金の合計は ${yen(T)}と、もう分かっているよ`],
        [`${I.box}の値段`, `${I.box}の値段は、もう分かっているよ。きかれているのは何かな？`],
      ],
      why: why('なぜ、x を使うの？', '分からない数を $x$ と書くと、**分かっている数と同じように、式に入れられる**。', [{ text: `「${I.a}が □ 個」の □ を、$x$ と書いただけ。□ が何か分からなくても、「□ 個分の代金」は式に書ける。` }, { lines: ctr(`${a}×#a{x}`), note: `${I.a} $x$ 個分の代金` }], '何を $x$ としたかを、はじめにかならず書こう。あとで答えるときに、まよわなくなる。'),
    });
    s.put(name(`${I.a}の代金`, nx(a)), {
      label: `${I.a}の代金を x で表す`,
      goal: '代金を、x の式で書く',
      desc: `1個 $${a}$ 円が $x$ 個で、$${a}×x=${nx(a)}$（円）`,
      fig: fig(2),
      quiz: askExp(`${I.a} $x$ 個の代金は、どれ？`, nx(a), [
        [`${a}+x`, '1個の値段と個数は、たすのではないよ。$2$ 個なら、いくらになるかな？'],
        b > 0 && [nx(b), `$${b}$ 円は、${I.box}の値段だよ`],
        [`[${a}/x]`, '個数がふえると、代金もふえるよ'],
      ]),
      why: whyPrice(a, I.a, '個'),
    });
    const E = new LinEq(b ? `${nx(a)}+${b}` : nx(a), `${T}`);
    s.equate(E.line(), {
      same: '代金の合計',
      fig: fig(3),
      desc: `${I.a}の代金と${I.box}の代金をたすと、代金の合計 ${yen(T)}になる`,
      quiz: [
        ...askEq(`${b ? `${nx(a)}+${b}` : nx(a)}=${T}`, [
          b > 0 && [`${nx(a)}=${T}`, `${I.box}の代金も、合計に入っているよ`],
          b > 0 && [`${nx(a)}-${b}=${T}`, `${I.box}も買ったのだから、その代金はたすよ`],
          b > 0 && [`${a}(x+${b})=${T}`, `$${b}$ 円の${I.box}は、1つだけ。$${a}$ をかけるのは $x$ だけだよ`],
          [`x+${b || a}=${T}`, `$x$ は個数。代金にするには、$${a}$ をかけるよ`],
        ]),
      ],
      why: why('なぜ、＝ でむすべるの？', '左辺も右辺も、**同じ「代金の合計」**を表しているから。', [{ fig: sameLength('wb', [{ n: 7, v: `${nx(a)} 円`, pen: 'a' }, ...(b ? [{ n: 3, v: `${b} 円`, pen: 'b' as Pen }] : [])], { v: `合計 ${T} 円` }, '2つの代金をつないだ帯と、代金の合計の帯が、同じ長さ'), note: '上の帯は $x$ を使った書き方。下の帯は、問題に書いてある数。長さは同じ' }], '＝ の左と右には、同じ種類の量（代金と代金）を書く。個数と代金を ＝ でむすばないように。'),
    });
    s.solve(E);
    const bill = b ? `${a}×${nd(x)}+${b}=${T}` : `${a}×${nd(x)}=${T}`;
    if (!isNat(x)) {
      s.check(ctr(bill), { ok: false, desc: `計算は合っている。でも、${I.a}が $${nd(x)}$ 個は、おかしい`, fig: fig(3), why: whyFit('count', `${I.a}の個数`) });
      return s.none(`この数だと、${I.a}の個数が整数にならない`, { desc: `${I.a}を $${nd(x)}$ 個だけ買うことはできない`, check: `$${b ? `${T}-${b}=` : ''}${T - b}$ が $${a}$ でわりきれないと、個数は整数にならない。` });
    }
    s.check(ctr(bill), {
      desc: `${I.a} $${x.n}$ 個は自然数。代金の合計も ${yen(T)}で、問題と合う`,
      fig: fig(5),
      why: whyFit('count', `${I.a}の個数`),
    });
    s.answer(`${I.a} **${x.n} 個**`, {
      desc: `$x$ は${I.a}の個数だった。単位の「個」をつけて答える`,
      quiz: choose('きかれたことに、どう答える？', `${I.a} $${x.n}$ 個`, [
        [`$x=${x.n}$`, `$x$ が何だったか、読む人には分からないよ。ことばと単位で答えよう`],
        [`${I.a} $${T - b}$ 円`, 'きかれているのは、代金ではなく個数だよ'],
        [`${I.a} $${x.n + 1}$ 個`, `${I.box}は、${I.a}の個数に入れないよ`],
      ]),
    });
    return s.done({ check: b ? `${I.box}の分をのぞくと $${T}-${b}=${T - b}$（円）。$${T - b}÷${a}=${x.n}$ だから、${I.a} $${x.n}$ 個分になっている。` : `$${T}÷${a}=${x.n}$ だから、${I.a} $${x.n}$ 個分になっている。` });
  },
};

/* ---- buy2：2種類を、合わせて買う ---- */

const ITEM2 = {
  fruit: { a: 'りんご', b: 'みかん', u: '個', pa: [110, 200], pb: [40, 90], s: 10 },
  cake: { a: 'ケーキ', b: 'プリン', u: '個', pa: [300, 450], pb: [150, 250], s: 10 },
  pen: { a: 'ボールペン', b: 'えんぴつ', u: '本', pa: [100, 180], pb: [50, 90], s: 10 },
} as const;
type Item2 = keyof typeof ITEM2;
interface Buy2 {
  a: number;
  b: number;
  n: number;
  T: number;
  it: Item2;
}
/** 合わせて n 個の帯。1個ずつ区切って、はじめの k 個を青にする */
export function splitBar(n: number, k: number, A: string, B: string, u: string, alt: string): Scene {
  return sheet(alt, [
    (y) =>
      bars(
        's',
        [
          {
            parts: [
              { n: k, v: k ? `"${A}" ${k} "${u}"` : '', pen: 'a', cut: Math.max(1, k) },
              { n: n - k, v: k < n ? `"${B}" ${n - k} "${u}"` : '', pen: 'c', cut: Math.max(1, n - k) },
            ],
            up: [{ of: [0, 1], v: `合わせて ${n} "${u}"` }],
          },
        ],
        { y },
      ),
  ]);
}
export const buy2: Word<Buy2> = {
  kind: {
    k: 'buy2',
    name: '2種類を合わせて買う',
    group: '代金と個数',
    sub: '合わせて10個で1000円',
    form: '{a}を買う。\n値段は {0} 円と {1} 円。\n数は、合わせて {2}。\n代金の合計は {3} 円',
    f: [
      { name: '1つめの値段', ops: '', size: 'm' },
      { name: '2つめの値段', ops: '', size: 'm' },
      { name: '合わせた個数', ops: '', size: 's' },
      { name: '代金の合計', ops: '', size: 'm' },
    ],
    o: [{ name: '品物', items: [{ v: 'fruit', t: 'りんごとみかん' }, { v: 'cake', t: 'ケーキとプリン' }, { v: 'pen', t: 'ボールペンとえんぴつ' }] }],
    ex: [vals('buy2', [120, 80, 10, 1000], ['fruit']), vals('buy2', [350, 200, 8, 2050], ['cake']), vals('buy2', [130, 60, 15, 1320], ['pen'])],
    note: 'それぞれの個数を求める',
  },
  make: (t) => {
    const it = t.pick(['fruit', 'cake', 'pen'] as const),
      I = ITEM2[it];
    const a = steps10(t, I.pa[0], I.pa[1], I.s),
      b = steps10(t, I.pb[0], I.pb[1], I.s),
      n = t.ri(6, it === 'cake' ? 12 : 18),
      x = t.ri(2, n - 2);
    return vals('buy2', [a, b, n, a * x + b * (n - x)], [it]);
  },
  read: (v) => {
    const it = rOpt(v, 0, ['fruit', 'cake', 'pen'] as const);
    const a = rInt(v.f[0], '1つめの値段', { min: 1, max: 100000 }),
      b = rInt(v.f[1], '2つめの値段', { min: 1, max: 100000 }),
      n = rInt(v.f[2], '合わせた個数', { min: 2, max: 1000 }),
      T = rInt(v.f[3], '代金の合計', { min: 1, max: 10000000 });
    if (a === b) throw new UserError('2つの値段が同じだと、個数が1通りに決まりません。ちがう値段にしてください');
    return { a, b, n, T, it };
  },
  text: (p) => `${ITEM2[p.it].a}${p.a}円と${ITEM2[p.it].b}${p.b}円を合わせて${p.n}${ITEM2[p.it].u}で${p.T}円`,
  ask: (p) => {
    const { a: A, b: B, u } = ITEM2[p.it];
    return `1${u} ${yen(p.a)}の${A}と、1${u} ${yen(p.b)}の${B}を、合わせて $${p.n}$ ${u}買うと、代金の合計は ${yen(p.T)}になった。${A}と${B}を、それぞれ何${u}買った？`;
  },
  start: (p) => `${ITEM2[p.it].a}と${ITEM2[p.it].b}の${ITEM2[p.it].u}数を求める`,
  solve(p) {
    const { a, b, n, T } = p,
      { a: A, b: B, u } = ITEM2[p.it],
      s = new Story();
    const x = qdiv(Q(T - b * n), Q(a - b)),
      y = qsub(Q(n), x);
    const ok = isNat(x) && isNat(y);
    const tab = new StepTable(
      'w',
      [
        ['', A, B, '合計'],
        [`1${u}の値段`, `${a}`, `${b}`, null],
        [`${u}数`, { v: 'x', at: 1 }, { v: `${n}-x`, at: 2 }, `${n}`],
        ['代金', { v: nx(a), at: 3 }, { v: `${b}(${n}-x)`, at: 4 }, `${T}`],
      ],
      { head: 'both' },
    );
    const tape = (k: number) => (yy: number) =>
      bars(
        't',
        [
          {
            parts:
              k === 6
                ? [
                    { n: x.n, v: `"${A}" #a{${x.n}} "${u}"`, cut: n <= 40 ? x.n : 1 },
                    { n: y.n, v: `"${B}" ${y.n} "${u}"`, pen: 'c', cut: n <= 40 ? y.n : 1 },
                  ]
                : [
                    { n: 0.47 * n, v: k ? `"${A}" #a{x} "${u}"` : `"${A}" ？"${u}"`, pen: k ? 'a' : 'g' },
                    { n: 0.53 * n, v: k >= 2 ? `"${B}" (${n}-x) "${u}"` : `"${B}" ？"${u}"`, pen: k >= 2 ? 'c' : 'g' },
                  ],
            up: [{ of: [0, 1], v: `合わせて ${n} "${u}"`, ...(k === 1 || k === 2 ? { pen: 'b' as Pen } : {}) }],
          },
        ],
        { y: yy },
      );
    const alt = `${A}と${B}を合わせて${n}${u}買う図と、${u}数・代金の表`;
    const fig = (k: number): Scene =>
      sheet(`${alt}。${['', `${A}は x ${u}`, `${B}は ${n}−x ${u}`, `${A}の代金は ${nx(a)} 円`, `${B}の代金は ${b}（${n}−x）円`, `代金の行：${nx(a)} と ${b}（${n}−x）を合わせて ${T}円`, `${A}は ${td(x)}${u}、${B}は ${td(y)}${u}`][k]}`, [
        tape(k),
        (yy) =>
          k === 6
            ? tab.at(9, { y: yy, set: { '2-1': `${x.n}`, '2-2': `${y.n}`, '3-1': `${a * x.n}`, '3-2': `${b * y.n}` }, hot: ['2-1', '2-2'], signs: { row: 3, v: ['+', '='] } })
            : k === 5
              ? tab.at(9, { y: yy, hot: ['3-1', '3-2', '3-3'], signs: { row: 3, v: ['+', '='] } })
              : tab.at(k, { y: yy, ask: k === 0 ? false : k === 2 ? ['3-1', '3-2'] : true }),
      ]);
    s.draw(fig(0), { desc: `分かっている数を、表に書きこむ。${u}数は、合計しか分からない` });
    s.let(`${A}の${u}数`, u, {
      fig: fig(1),
      ng: [
        [`${A}1${u}の値段`, `値段は ${yen(a)}と、もう分かっているよ`],
        ['代金の合計', `代金の合計は ${yen(T)}と、もう分かっているよ`],
        [`${A}と${B}を合わせた${u}数`, `合わせて $${n}$ ${u}と、もう分かっているよ`],
      ],
      why: why(`${B}の${u}数を x にしたら、だめなの？`, `だめじゃない。$x$ にするのは**どちらでもよい**。答えは同じになる。`, [
        { lines: ctr(`${a}(${n}-x)+${nx(b)}=${T}`), note: `${B}を $x$ ${u}にすると、${A}が $(${n}-x)$ ${u}になる。方程式の形は変わるけれど、答えは同じ` },
        { text: 'まよったら、**きかれているもの**を $x$ にしよう。解いたあと、そのまま答えに使えるよ。' },
      ], `「${A}の${u}数を $x$ ${u}とする」と、$x$ が**何を表すか**を、かならず書く。`),
    });
    s.put(name(`${B}の${u}数`, `${n}-x`), {
      label: `${B}の${u}数を x で表す`,
      goal: `表の「？」を、x の式でうめる`,
      desc: `合わせて $${n}$ ${u}だから、${B}は「$${n}$ から${A}の分をひいた残り」`,
      fig: fig(2),
      quiz: askExp(`表の「？」（${B}の${u}数）は、どれ？`, `${n}-x`, [
        [`x-${n}`, `${A}が $3$ ${u}なら、${B}は $${n}-3$ ${u}。ひく順番に気をつけよう`],
        [`${n}+x`, `合わせて $${n}$ ${u}だから、${B}は $${n}$ ${u}より少ないよ`],
        ['x', `${A}と${B}が同じ${u}数とは、書いていないよ`],
      ]),
      why: why(`なぜ、${B}は $${n}-x$ ${u}なの？`, `合わせて $${n}$ ${u}と決まっているから、**${A}がふえた分だけ、${B}がへる**。`, [{ play: [1, 2, 3, Math.max(4, Math.min(n - 1, Math.round(n * 0.6)))].filter((k, i, l) => (k < n || (n === 2 && k === 2)) && l.indexOf(k) === i).map((k) => splitBar(n, k, A, B, u, `${A}${k}${u}と${B}${n - k}${u}で、合わせて${n}${u}`)), note: `${A}が $1$ ${u}なら${B}は $${n - 1}$ ${u}、$2$ ${u}なら $${n - 2}$ ${u}…。$x$ ${u}なら $(${n}-x)$ ${u}`, ms: 900 }]),
    });
    s.b.group({
      label: '代金を x で表す',
      goal: `代金の行を、x の式でうめる`,
      desc: `代金 ＝ 1${u}の値段 × ${u}数。${A}は $${nx(a)}$ 円、${B}は $${b}(${n}-x)$ 円`,
      quiz: [
        ...askExp(`${B}の代金は、どれ？`, `${b}(${n}-x)`, [
          [nx(b), `$x$ は${A}の${u}数。${B}は $(${n}-x)$ ${u}だよ`],
          [`${b}×${n}-x`, `かっこが無いと、$${b}$ が $${n}$ だけにかかってしまうよ`],
          [`${b}+${n}-x`, `代金は、1${u}の値段と${u}数をかけるよ`],
        ]),
      ],
    });
    s.b.step(name(`${A}の代金`, nx(a)), { label: `${A}の代金を表す`, desc: `1${u} $${a}$ 円が $x$ ${u}で、$${nx(a)}$ 円`, fig: fig(3), why: whyPrice(a, A, u) });
    s.b.step([name(`${A}の代金`, nx(a)), name(`${B}の代金`, `${b}(${n}-x)`)], {
      label: `${B}の代金を表す`,
      desc: `1${u} $${b}$ 円が $(${n}-x)$ ${u}で、$${b}(${n}-x)$ 円`,
      fig: fig(4),
      why: why('なぜ、かっこがいるの？', `$${b}$ 円を、**${B}の全部の${u}数** $(${n}-x)$ にかけるから。`, [
        { lines: [ctr(`${b}×(${n}-x)`)], note: `$${n}-x$ が、ひとまとまりで「${B}の${u}数」` },
        { text: `かっこをつけずに $${b}×${n}-x$ と書くと、「${B} $${n}$ ${u}分の代金から、$x$ 円をひいたもの」になってしまう。` },
      ]),
    });
    const E = new LinEq(`${nx(a)}+${b}(${n}-x)`, `${T}`);
    s.equate(E.line(), {
      same: '代金の合計',
      fig: fig(5),
      desc: `代金の行を横に見る。2つの代金をたすと、合計の ${yen(T)}になる`,
      quiz: [
        ...askSame(`2つの代金の和 と $${T}$ 円`, [
          [`${A}の代金 と ${B}の代金`, `2つの代金が同じ、とは書いていないよ`],
          [`${u}数の合計 と 代金の合計`, `${u}数と代金は、種類のちがう量。＝ ではむすべないよ`],
        ]),
        ...askEq(`${nx(a)}+${b}(${n}-x)=${T}`, [
          [`${nx(a)}+${nx(b)}=${T}`, `${B}の${u}数は $x$ ではなく、$(${n}-x)$ ${u}だよ`],
          [`${nx(a)}+${b}(${n}-x)=${n}`, `$${n}$ は${u}数。左辺は代金だから、右辺も代金にしよう`],
          [`x+(${n}-x)=${T}`, `左辺は${u}数の合計だよ。1${u}の値段をかけて、代金にしよう`],
        ]),
      ],
      why: why('なぜ、＝ でむすべるの？', '左辺も右辺も、**同じ「代金の合計」**を表しているから。', [{ fig: sameLength('wb', [{ n: 5, v: `${nx(a)} 円`, pen: 'a' }, { n: 5, v: `${b}(${n}-x) 円`, pen: 'c' }], { v: `合計 ${T} 円` }, '2つの代金をつないだ帯と、代金の合計の帯が、同じ長さ'), note: '同じ代金を、2通りに書いた。だから ＝ でむすべる' }], `$${nx(a)}+${b}(${n}-x)$ だけで終わりにしないこと。＝ でむすんで、はじめて方程式になる。`),
    });
    s.solve(E);
    if (!ok) {
      const bad = x.d !== 1 ? `${A}の${u}数が整数にならない` : x.n <= 0 ? (x.n === 0 ? `${A}が $0$ ${u}になってしまう` : `${A}の${u}数が負の数になる`) : `${B}の${u}数が ${y.n === 0 ? '$0$ になってしまう' : '負の数になる'}`;
      s.check(name(`${B}の${u}数`, `${n}-${x.n < 0 ? `(${nd(x)})` : nd(x)}=${nd(y)}`), { ok: false, desc: `${A} $${nd(x)}$ ${u}、${B} $${nd(y)}$ ${u}。買った${u}数として、おかしい`, fig: fig(5), why: whyFit('count', `${A}と${B}の${u}数`) });
      return s.none(`この数だと、${bad}`, { desc: `$x=${nd(x)}$ は方程式の解だけれど、${u}数にはならない`, check: `${B}だけを $${n}$ ${u}買うと $${b * n}$ 円、${A}だけなら $${a * n}$ 円。代金の合計は、この間の数で、しかも${u}数が整数になるものでないといけない。` });
    }
    s.check([name(`${B}の${u}数`, `${n}-${x.n}=${y.n}`), ctr(`${a}×${x.n}+${b}×${y.n}=${T}`)], {
      desc: `どちらも自然数。代金の合計も ${yen(T)}で、問題と合う`,
      fig: fig(6),
      why: whyFit('count', `${A}と${B}の${u}数`),
    });
    s.answer(`${A} **${x.n} ${u}**、${B} **${y.n} ${u}**`, {
      desc: `$x$ は${A}の${u}数。${B}の${u}数も、わすれずに答える`,
      quiz: choose('きかれたことに、どう答える？', `${A} $${x.n}$ ${u}、${B} $${y.n}$ ${u}`, [
        [`${A} $${x.n}$ ${u}`, `${B}の${u}数も、きかれているよ`],
        x.n !== y.n && [`${A} $${y.n}$ ${u}、${B} $${x.n}$ ${u}`, `$x$ は、どちらの${u}数だったかな？`],
        [`$x=${x.n}$`, '$x$ が何だったか、ことばと単位で答えよう'],
      ]),
    });
    const [hi, D, d] = a > b ? [false, T - b * n, a - b] : [true, b * n - T, b - a];
    return s.done({ check: `べつの考え方：もし全部${B}なら $${b * n}$ 円。じっさいは、それより $${D}$ 円${hi ? '安い' : '高い'}。1${u}を${A}にかえるごとに $${d}$ 円${hi ? '安く' : '高く'}なるから、${A}は $${D}÷${d}=${x.n}$ ${u}。` });
  },
};

/* ---- same：2通りの買い方で、代金が同じ ---- */

interface Same {
  a: number;
  b: number;
  c: number;
  d: number;
}
export const same: Word<Same> = {
  kind: {
    k: 'same',
    name: '2通りの買い方',
    group: '代金と個数',
    sub: '代金が同じになる1冊の値段',
    form: 'ノート {0} 冊と {1} 円の品物、\nノート {2} 冊と {3} 円の品物。\nこの2つの代金が等しい',
    f: [
      { name: '1つめの冊数', ops: '', size: 's' },
      { name: '1つめの品物の値段', ops: '', size: 'm' },
      { name: '2つめの冊数', ops: '', size: 's' },
      { name: '2つめの品物の値段', ops: '', size: 'm' },
    ],
    ex: [vals('same', [5, 60, 3, 300]), vals('same', [7, 80, 4, 500]), vals('same', [2, 450, 6, 50])],
    note: 'ノート1冊の値段を求める。品物が無いときは 0 を入れる',
  },
  make: (t) =>
    until(() => {
      const x = steps10(t, 90, 180),
        a = t.ri(3, 8),
        c = t.ri(1, a - 2),
        b = steps10(t, 40, 160),
        d = b + (a - c) * x;
      if (d > 700) return null;
      return t.chance(0.5) ? vals('same', [a, b, c, d]) : vals('same', [c, d, a, b]);
    }),
  read: (v) => {
    const a = rInt(v.f[0], '1つめの冊数', { min: 0, max: 100 }),
      b = rInt(v.f[1], '1つめの品物の値段', { min: 0, max: 100000 }),
      c = rInt(v.f[2], '2つめの冊数', { min: 0, max: 100 }),
      d = rInt(v.f[3], '2つめの品物の値段', { min: 0, max: 100000 });
    if (a === c) throw new UserError('ノートの冊数が同じだと、1冊の値段が決まりません。ちがう冊数にしてください');
    return { a, b, c, d };
  },
  text: (p) => `ノート${p.a}冊と${p.b}円、ノート${p.c}冊と${p.d}円が同じ代金`,
  ask: (p) => {
    const side = (n: number, m: number, w: string): string => [n ? `ノート $${n}$ 冊` : '', m ? `$${m}$ 円の${w}` : ''].filter(Boolean).join('と');
    return `${side(p.a, p.b, '消しゴム')}の代金と、${side(p.c, p.d, 'はさみ')}の代金が、等しくなった。ノートは、どれも同じ値段。ノート1冊の値段は何円？`;
  },
  start: () => 'ノート1冊の値段を求める',
  solve(p) {
    const { a, b, c, d } = p,
      s = new Story();
    const x = qdiv(Q(d - b), Q(a - c));
    const good = isNat(x),
      X = good ? x.n : 100;
    const side = (n: number, m: number): string => (n ? nx(n) + (m ? `+${m}` : '') : `${m}`);
    const fig = (k: number): Scene => {
      const row = (n: number, m: number, w: string, i: number) => {
        const shown = k >= 2 + i;
        return {
          name: `買い方 ${i + 1}`,
          pen: (i ? 'd' : 'c') as Pen,
          parts: [
            { n: n * X, v: k === 6 ? `${x.n}×${n}` : shown ? `${nx(n)} 円` : k >= 1 ? `#a{x} 円が ${n} 冊` : `ノート ${n} 冊`, pen: (k >= 1 ? 'a' : 'g') as Pen, cut: n, ...(k === 2 + i ? { hot: true } : {}) },
            { n: m, v: k >= 1 ? `${m} 円` : `"${w}" ${m} 円`, pen: 'b' as Pen },
          ],
          ...(i ? { down: k >= 4 ? [{ of: [0, 1] as const, v: k === 6 ? `どちらも ${nd(qadd(qmul(Q(a), x), Q(b)))} 円` : '同じ代金', pen: 'b' as Pen, hot: k === 4 }] : [] } : { up: k >= 4 ? [{ of: [0, 1] as const, v: '同じ代金', pen: 'b' as Pen, hot: k === 4 }] : [] }),
        };
      };
      return sheet(`2通りの買い方の代金を表す、同じ長さの2本の帯。1つめはノート${a}冊と${b}円、2つめはノート${c}冊と${d}円`, [(y) => bars('t', [row(a, b, '消しゴム', 0), row(c, d, 'はさみ', 1)], { y, gap: 14, h: 30, max: good ? undefined : Math.max(a * X + b, c * X + d) })]);
    };
    s.draw(fig(0), { desc: '2通りの買い方を、線分図に整理する。代金が同じなので、帯の長さも同じ' });
    s.let('ノート1冊の値段', '円', {
      fig: fig(1),
      ng: [
        ['ノートの冊数', '冊数は、もう分かっているよ。分からないものは何かな？'],
        ['代金', '代金も分からないけれど、きかれているのはノート1冊の値段だよ'],
        ['ノート全部の値段', '1冊の値段を $x$ にすれば、何冊分でも $x$ で書けるよ'],
      ],
      why: why('なぜ、代金ではなく1冊の値段を x にするの？', '**2つの買い方に共通して出てくる**、いちばん小さい量だから。', [{ text: a && c ? `1冊の値段が $x$ 円なら、$${a}$ 冊分は $${side(a, 0)}$ 円、$${c}$ 冊分は $${side(c, 0)}$ 円。どちらの買い方も、同じ $x$ で書ける。` : `1冊の値段が $x$ 円なら、$${a || c}$ 冊分は $${side(a || c, 0)}$ 円。何冊分でも、$x$ で書ける。` }]),
    });
    s.b.group({
      label: '代金を2通りに表す',
      goal: '2つの買い方の代金を、x の式で書く',
      desc: `買い方1は $${side(a, b)}$ 円、買い方2は $${side(c, d)}$ 円`,
      quiz: [
        ...askExp('買い方1の代金は、どれ？', side(a, b), [
          a > 0 && b > 0 && [nx(a + b), `$${side(a, 0)}$ と $${b}$ は種類がちがうので、まとめられないよ`],
          a > 1 && [sumE('x', a, b), `$x$ 円のノートが $${a}$ 冊だから、かけ算だよ`],
          b > 0 && [side(a, 0), `$${b}$ 円の品物も買っているよ`],
          a > 0 && b > 0 && [`${nx(b)}+${a}`, `$x$ 円のものが、何冊あるかな？`],
        ]),
      ],
    });
    s.b.step(name('買い方1の代金', side(a, b)), { label: '買い方1を表す', desc: a ? `$x$ 円が $${a}$ 冊で $${side(a, 0)}$ 円${b ? `。それに $${b}$ 円をたす` : ''}` : `$${b}$ 円の品物だけ`, fig: fig(2), ...(Math.max(a, c) > 1 ? { why: whyPrice2(a > 1 ? a : c) } : {}) });
    s.b.step([name('買い方1の代金', side(a, b)), name('買い方2の代金', side(c, d))], { label: '買い方2を表す', desc: c ? `$x$ 円が $${c}$ 冊で $${side(c, 0)}$ 円${d ? `。それに $${d}$ 円をたす` : ''}` : `$${d}$ 円の品物だけ`, fig: fig(3) });
    const E = new LinEq(side(a, b), side(c, d));
    const cm = Math.min(a, c);
    s.equate(E.line(), {
      same: '代金',
      fig: fig(4),
      desc: '2つの買い方の代金が等しい、と問題に書いてある',
      quiz: askEq(`${side(a, b)}=${side(c, d)}`, [
        b > 0 && d > 0 && [`${side(a, d)}=${side(c, b)}`, 'それぞれの買い方で、いっしょに買った品物を見直そう'],
        a > 0 && c > 0 && [`${nx(a)}+${nx(c)}=${b + d}`, '2つの代金をたすのではなく、「等しい」と書くよ'],
        [`${a ? nx(a) : b}=${c ? nx(c) : d}`, 'ノートのほかに買ったものも、代金に入れよう'],
      ]),
      /* 片方がノートを買わないときは、取りのぞく同じノートが無いので、べつの話をする */
      why: !cm ? why('なぜ、＝ でむすべるの？', '2本の帯は、**同じ代金**を、べつの書き方で表したものだから。', [{ fig: fig(4), note: '上の帯と下の帯は、同じ長さ' }]) : why('帯で見ると、方程式は何をしているの？', '同じ長さの帯から、**同じものを取りのぞいても**、残りは同じ長さ。', [
        {
          play: [
            fig(4),
            sheet('2本の帯から、同じ冊数のノートを取りのぞいた図', [
              (y) =>
                bars('t', [
                  { name: '買い方 1', pen: 'c', parts: [{ n: cm * X, v: '取りのぞく', pen: 'g', dash: true, o: 0.55, id: 'cut0' }, { n: (a - cm) * X, v: a > cm ? side(a - cm, 0) : '' }, { n: b, v: `${b}`, pen: 'b' }] },
                  { name: '買い方 2', pen: 'd', parts: [{ n: cm * X, v: '取りのぞく', pen: 'g', dash: true, o: 0.55, id: 'cut1' }, { n: (c - cm) * X, v: c > cm ? side(c - cm, 0) : '' }, { n: d, v: `${d}`, pen: 'b' }] },
                ], { y, gap: 14, h: 30 }),
            ]),
          ],
          note: `両方からノート $${cm}$ 冊分を取ると、$${side(a - cm, b)}=${side(c - cm, d)}$。これが、移項でやっていること`,
        },
      ]),
    });
    s.solve(E);
    const l = nd(qadd(qmul(Q(a), x), Q(b))),
      r = nd(qadd(qmul(Q(c), x), Q(d)));
    const px = x.n < 0 ? `(${nd(x)})` : nd(x);
    const sub = (n: number, m: number, v: string): string => (n ? `${n}×${px}${m ? `+${m}` : ''}=${v}` : `${v}`);
    if (!good) {
      s.check([name('買い方1', sub(a, b, l)), name('買い方2', sub(c, d, r))], { ok: false, desc: `計算は合う。でも、1冊の値段が $${nd(x)}$ 円になってしまう`, fig: fig(4), why: whyFit('money', 'ノート1冊の値段') });
      return s.none('この数だと、ノート1冊の値段が、あり得ない数になる', { desc: x.n <= 0 ? 'ノートが多いほうの買い方で、ほかの品物も高いと、代金は同じにならない' : '1円より細かい値段は、つけられない', check: `冊数のちがいは $${Math.abs(a - c)}$ 冊、品物の値段のちがいは $${Math.abs(b - d)}$ 円。ノートが多いほうの品物が安く、ちがいがわりきれるときだけ、答えがある。` });
    }
    s.check([name('買い方1', sub(a, b, l)), name('買い方2', sub(c, d, r))], { desc: `どちらも $${l}$ 円で、代金が等しい`, fig: fig(6), why: whyFit('money', 'ノート1冊の値段') });
    s.answer(`ノート1冊の値段は **${x.n} 円**`, {
      desc: '$x$ は、ノート1冊の値段だった',
      quiz: choose('きかれたことに、どう答える？', `ノート1冊 $${x.n}$ 円`, [
        [`$${l}$ 円`, 'それは代金の合計。きかれているのは、ノート1冊の値段だよ'],
        [`$x=${x.n}$`, '$x$ が何だったか、ことばと単位で答えよう'],
        [`ノート $${x.n}$ 冊`, '$x$ は、冊数ではなく値段だよ'],
      ]),
    });
    const [hi, lo] = a > c ? [a, c] : [c, a];
    return s.done({ check: `帯をくらべると、ノート $${hi}-${lo}=${hi - lo}$ 冊分が、品物の値段のちがい $${Math.max(b, d)}-${Math.min(b, d)}=${Math.abs(b - d)}$ 円と同じ長さ。$${Math.abs(b - d)}÷${hi - lo}=${x.n}$ で、合っている。` });
  },
};
const whyPrice2 = (n: number): ReturnType<typeof why> => why(`$x$ 円が $${n}$ 冊だと、なぜ $${nx(n)}$ なの？`, `同じ値段のものが何冊かあるときは、**1冊の値段 × 冊数**。`, [{ lines: [ctr(`${n <= 4 ? Array.from({ length: n }, () => 'x').join('+') : 'x+x+…+x'}=${nx(n)}`)], note: `$x$ を $${n}$ 回たすのと同じ` }, { text: `もし1冊 $100$ 円なら $${n}$ 冊で $${100 * n}$ 円。$100$ の所を $x$ にしたのが $${nx(n)}$ だよ。` }]);

/* ---- left：同じ物を買ったあとの、残りのお金 ---- */

interface Left {
  A: number;
  B: number;
  k: number;
}
export const left: Word<Left> = {
  kind: {
    k: 'left',
    name: '残りのお金',
    group: '代金と個数',
    sub: '同じ物を買ったあとの残り',
    form: 'A さんは {0} 円、\nB さんは {1} 円もっている。\n2人が同じ本を1冊ずつ買うと、\nA さんの残りが、B さんの残りの {2} 倍',
    f: [
      { name: 'A さんのお金', ops: '', size: 'm' },
      { name: 'B さんのお金', ops: '', size: 'm' },
      { name: '何倍か', ops: '', size: 's' },
    ],
    ex: [vals('left', [2000, 1400, 2]), vals('left', [1700, 900, 3]), vals('left', [3000, 1500, 4])],
    note: '本1冊の値段を求める',
  },
  make: (t) =>
    until(() => {
      const k = t.pick([2, 2, 3, 3, 4]),
        r = steps10(t, 100, 600, 50),
        x = steps10(t, 400, 1500, 50);
      const A = k * r + x,
        B = r + x;
      return A <= 3500 && A % 100 === 0 && B % 50 === 0 ? vals('left', [A, B, k]) : null;
    }),
  read: (v) => {
    const A = rInt(v.f[0], 'A さんのお金', { min: 1, max: 1000000 }),
      B = rInt(v.f[1], 'B さんのお金', { min: 1, max: 1000000 }),
      k = rInt(v.f[2], '何倍か', { min: 2, max: 20 });
    return { A, B, k };
  },
  text: (p) => `${p.A}円と${p.B}円から同じ本を買うと残りが${p.k}倍`,
  ask: (p) => `A さんは ${yen(p.A)}、B さんは ${yen(p.B)}もっている。2人が同じ本を1冊ずつ買うと、A さんの残りのお金は、B さんの残りのお金の $${p.k}$ 倍になった。本1冊の値段は何円？`,
  start: () => '本1冊の値段を求める',
  solve({ A, B, k }) {
    const s = new Story();
    const x = qdiv(Q(k * B - A), Q(k - 1));
    const good = isNat(x) && x.n < B;
    const X = good ? x.n : Math.min(A, B) * 0.55,
      max = Math.max(A, B);
    const fig = (n: number): Scene => {
      const v = (M: number, i: number): string => (n === 6 ? `${nd(qsub(Q(M), x))} 円` : n >= 2 + i ? `(${M}-x) 円` : '残り ？円');
      return sheet(`A さんの ${A}円と、B さんの ${B}円を、本の代金と残りに分けた帯${n >= 4 ? `。A さんの残りは B さんの残りの ${k}倍` : ''}`, [
        (y) =>
          bars(
            't',
            [
              {
                name: '"A さん"',
                parts: [{ n: X, v: n === 0 ? '本 ？円' : n === 6 ? `本 ${nd(x)} 円` : '本 #a{x} 円', pen: n ? 'a' : 'g' }, ...(n >= 4 ? times(A - X, k, n === 6 ? nd(qsub(Q(B), x)) : `${B}-x`, max, 'c') : [{ n: A - X, v: v(A, 0), pen: 'c' as Pen, ...(n === 2 ? { hot: true } : {}) }])],
                up: [{ of: [0, n >= 4 ? k : 1], v: `はじめ ${A} 円` }],
                down: n >= 4 ? [{ of: [1, k], v: n === 6 ? `残り ${nd(qsub(Q(A), x))} 円` : `"B さんの残りの" ${k} 倍`, pen: 'c', hot: n === 4 }] : [],
              },
              {
                name: '"B さん"',
                parts: [{ n: X, v: n === 0 ? '本 ？円' : n === 6 ? `本 ${nd(x)} 円` : '本 #a{x} 円', pen: n ? 'a' : 'g' }, { n: B - X, v: v(B, 1), pen: 'c', ...(n === 3 ? { hot: true } : {}) }],
                down: [{ of: [0, 1], v: `はじめ ${B} 円` }],
              },
            ],
            { y, gap: 6, h: 30, max },
          ),
      ]);
    };
    s.draw(fig(0), { desc: '本の代金は、2人とも同じ。残りのお金の長さをくらべる' });
    s.let('本1冊の値段', '円', {
      fig: fig(1),
      ng: [
        ['A さんがはじめにもっていたお金', `はじめのお金は ${yen(A)}と、もう分かっているよ`],
        ['2人の残りのお金の合計', '残りのお金も分からないけれど、本の値段が分かれば出せるよ'],
        ['何倍になったか', `$${k}$ 倍と、もう書いてあるよ`],
      ],
      why: why('なぜ、本の値段を x にするの？', '**2人に共通**する量で、しかも**きかれている**ものだから。', [{ text: '2人とも同じ本を買うので、へる金額は同じ $x$ 円。A さんの残りも、B さんの残りも、この1つの $x$ で書ける。' }]),
    });
    s.b.group({
      label: '残りのお金を x で表す',
      goal: '2人の残りのお金を、x の式で書く',
      desc: `A さんは $(${A}-x)$ 円、B さんは $(${B}-x)$ 円`,
      quiz: askExp('A さんの残りのお金は、どれ？', `${A}-x`, [
        [`x-${A}`, `$500$ 円の本を買ったら、残りは $${A}-500$ 円。順番を見直そう`],
        [`${A}+x`, '本を買うと、お金はへるよ'],
        [nx(A), '本の代金は、はじめのお金からひくよ'],
      ]),
    });
    s.b.step(name('A さんの残り', `${A}-x`), { label: 'A さんの残りを表す', desc: `$${A}$ 円から、本の代金 $x$ 円をひく`, fig: fig(2), why: why('残りは、なぜひき算なの？', '残り ＝ はじめのお金 − 使ったお金。', [{ lines: [ctr(`${A}-500=${A - 500}`), ctr(`${A}-#a{x}`)], note: `本が $500$ 円なら、残りは $${nd(A - 500)}$ 円。値段が $x$ 円なら $(${A}-x)$ 円` }]) });
    s.b.step([name('A さんの残り', `${A}-x`), name('B さんの残り', `${B}-x`)], { label: 'B さんの残りを表す', desc: `同じ本だから、B さんも $x$ 円へる`, fig: fig(3) });
    const E = new LinEq(`${A}-x`, `${k}(${B}-x)`);
    s.equate(E.line(), {
      same: 'A さんの残り',
      fig: fig(4),
      desc: `A さんの残りは、B さんの残り $(${B}-x)$ 円の${k}倍と同じ`,
      quiz: askEq(`${A}-x=${k}(${B}-x)`, [
        [`${k}(${A}-x)=${B}-x`, `多いのは A さんの残り。B さんの残りを $${k}$ 倍すると、A さんと同じになるよ`],
        [`${A}-x=${k}×${B}-x`, `$${k}$ 倍するのは、B さんの残り $(${B}-x)$ の全部だよ`],
        [`${A}-x=${B}-x`, `2人の残りが同じ、とは書いていないよ`],
        [`${A}=${k}(${B}-x)`, 'A さんも、本を買っているよ'],
      ]),
      why: why(`なぜ、B さんのほうを $${k}$ 倍するの？`, `「A は B の $${k}$ 倍」は、**B を ${k} つならべると、A と同じ**という意味。`, [{ fig: fig(4), note: `A さんの残りを $${k}$ つに分けると、1つ分が B さんの残りと同じ長さになっている` }, { lines: ctr(`"A の残り"=${k}×"B の残り"`) }], `大きいほうに $${k}$ をかけると、もっと大きくなってしまう。小さいほうに $${k}$ をかけて、つり合わせる。`),
    });
    s.solve(E);
    const ra = qsub(Q(A), x),
      rb = qsub(Q(B), x);
    const px = x.n < 0 ? `(${nd(x)})` : nd(x);
    const ls = [name('A さんの残り', `${A}-${px}=${nd(ra)}`), name('B さんの残り', `${B}-${px}=${nd(rb)}`)];
    if (!good) {
      const bad = x.d !== 1 ? '1円より細かい値段は、つけられない' : x.n <= 0 ? (x.n === 0 ? `はじめから、ちょうど $${k}$ 倍になっている` : '値段が負の数になっている') : rb.n === 0 ? 'B さんの残りが $0$ 円では、「何倍」といえない' : 'B さんのお金が足りなくて、本を買えない';
      s.check(ls, { ok: false, desc: bad, fig: fig(4), why: whyFit('money', '本1冊の値段') });
      return s.none('この数だと、あてはまる本の値段は無い', { desc: bad, check: `2人のお金の差 $${Math.abs(A - B)}$ 円は、同じ本を買っても変わらない。この差が、B さんの残りの $${k - 1}$ 倍になる値段をさがす問題だよ。` });
    }
    s.check(ls, { desc: `$${nd(ra)}÷${nd(rb)}=${k}$ だから、たしかに $${k}$ 倍になっている`, fig: fig(6), why: whyFit('money', '本1冊の値段') });
    s.answer(`本1冊の値段は **${x.n} 円**`, {
      desc: '$x$ は、本1冊の値段だった',
      quiz: choose('きかれたことに、どう答える？', `本1冊 $${x.n}$ 円`, [
        rb.n !== x.n && [`$${nd(rb)}$ 円`, 'それは B さんの残りのお金。きかれているのは、本の値段だよ'],
        [`$x=${x.n}$`, '$x$ が何だったか、ことばと単位で答えよう'],
        ra.n !== x.n && [`$${nd(ra)}$ 円`, 'それは A さんの残りのお金だよ'],
      ]),
    });
    return s.done({ check: `べつの考え方：2人のお金の差は、買う前も買ったあとも $${A - B}$ 円。A さんの残りは B さんの残りの $${k}$ 倍だから、${k === 2 ? 'この差が、そのまま B さんの残りになる' : `この差は、B さんの残りの $${k - 1}$ 倍`}。B さんの残りは $${k === 2 ? '' : `${A - B}÷${k - 1}=`}${nd(rb)}$ 円で、本は $${B}-${nd(rb)}=${x.n}$ 円。` });
  },
};

/* ---- save：何か月後の貯金 ---- */

interface Save {
  a: number;
  p: number;
  b: number;
  q: number;
  k: number;
}
export const save: Word<Save> = {
  kind: {
    k: 'save',
    name: '何か月後の貯金',
    group: '代金と個数',
    sub: '貯金が等しくなる・何倍になる',
    form: 'いま、兄は {0} 円もっていて、\n毎月 {1} 円ずつ貯金する。\n妹は {2} 円もっていて、\n毎月 {3} 円ずつ貯金する。\n兄の貯金が、妹の貯金{a}\nのは何か月後？',
    f: [
      { name: '兄のいまの貯金', ops: '', size: 'm' },
      { name: '兄が毎月貯金する額', ops: '', size: 'm' },
      { name: '妹のいまの貯金', ops: '', size: 'm' },
      { name: '妹が毎月貯金する額', ops: '', size: 'm' },
    ],
    o: [{ name: 'どうなるか', items: [{ v: 'k1', t: 'と等しくなる' }, { v: 'k2', t: 'の2倍になる' }, { v: 'k3', t: 'の3倍になる' }] }],
    ex: [vals('save', [3000, 200, 1200, 500], ['k1']), vals('save', [6000, 500, 1800, 400], ['k2']), vals('save', [900, 800, 2700, 500], ['k1'])],
  },
  make: (t) =>
    until(() => {
      const k = t.pick([1, 1, 1, 2, 2, 3]),
        p = steps10(t, 100, 900, 100),
        q = steps10(t, 100, 900, 100),
        x = t.ri(3, 12),
        b = steps10(t, 500, 4000, 100);
      const a = k * (b + q * x) - p * x;
      return p !== k * q && a >= 500 && a <= 12000 && a !== b ? vals('save', [a, p, b, q], [`k${k}`]) : null;
    }),
  read: (v) => {
    const k = Number(rOpt(v, 0, ['k1', 'k2', 'k3'] as const)[1]);
    const a = rInt(v.f[0], '兄のいまの貯金', { min: 0, max: 1000000 }),
      p = rInt(v.f[1], '兄が毎月貯金する額', { min: 0, max: 100000 }),
      b = rInt(v.f[2], '妹のいまの貯金', { min: 0, max: 1000000 }),
      q = rInt(v.f[3], '妹が毎月貯金する額', { min: 0, max: 100000 });
    if (p === k * q) throw new UserError(k === 1 ? '毎月貯金する額が同じだと、2人の差はずっと変わりません。ちがう額にしてください' : `兄の額が妹の額のちょうど${k}倍だと、何か月後かが決まりません。ちがう額にしてください`);
    return { a, p, b, q, k };
  },
  text: (p) => `貯金${p.a}円と${p.b}円が、${p.k === 1 ? '等しくなる' : `${p.k}倍になる`}のは何か月後`,
  ask: (p) => `いま、兄は ${yen(p.a)}、妹は ${yen(p.b)}の貯金がある。来月から毎月、兄は ${yen(p.p)}ずつ、妹は ${yen(p.q)}ずつ貯金する。${p.k === 1 ? '2人の貯金が等しくなる' : `兄の貯金が、妹の貯金の $${p.k}$ 倍になる`}のは、何か月後？`,
  start: (p) => (p.k === 1 ? '貯金が等しくなるのは、何か月後かを求める' : `貯金が${p.k}倍になるのは、何か月後かを求める`),
  solve({ a, p, b, q, k }) {
    const s = new Story();
    const x = qdiv(Q(k * b - a), Q(p - k * q));
    const good = isNat(x),
      X = good ? x.n : 4;
    const side = (m: number, r: number): string => sumE(m, r > 0 && nx(r));
    const max = Math.max(a + p * X, b + q * X, 1);
    /* 「なぜ？」の表に出す人。毎月 0 円の人では、ふえるようすが見えない */
    const [wa, wp, wn]: [number, number, string] = p && (a || !b || !q) ? [a, p, '兄'] : [b, q, '妹'];
    const at0 = (n: number, i: number): number => (n === 0 ? 1 : n >= 1 && n < 2 + i ? X * 0.6 : X);
    const fig = (n: number): Scene =>
      sheet(`兄と妹の貯金を表す帯。いまの貯金に、毎月の貯金がつぎたされていく${n >= 4 ? (k === 1 ? '。2本の帯が同じ長さになる' : `。兄の帯が、妹の帯の${k}倍になる`) : ''}`, [
        (y) =>
          bars(
            't',
            [
              {
                name: '兄',
                pen: 'c',
                parts: n === 4 && k > 1 ? times(a + p * X, k, '妹の貯金', max, 'd') : [{ n: a, v: `${a} 円`, pen: 'g' }, { n: p * at0(n, 0), v: n === 0 ? `毎月 ${p} 円` : n === 6 ? `${p}×${nd(x)}` : n >= 2 ? `${nx(p)} 円` : '#a{x} か月分', pen: 'a', cut: n === 6 && X <= 24 ? X : 1, ...(n === 2 ? { hot: true } : {}) }],
                up: n >= 4 ? [{ of: [0, n === 4 && k > 1 ? k - 1 : 1], v: n === 6 ? `${nd(qadd(Q(a), qmul(Q(p), x)))} 円` : k === 1 ? '同じ金額' : `妹の ${k} 倍`, pen: 'b', hot: n === 4 }] : [],
              },
              {
                name: '妹',
                pen: 'd',
                parts: [{ n: b, v: `${b} 円`, pen: 'g' }, { n: q * at0(n, 1), v: n === 0 ? `毎月 ${q} 円` : n === 6 ? `${q}×${nd(x)}` : n >= 3 ? `${nx(q)} 円` : '#a{x} か月分', pen: 'a', cut: n === 6 && X <= 24 ? X : 1, ...(n === 3 ? { hot: true } : {}) }],
                down: n >= 4 ? [{ of: [0, 1], v: n === 6 ? `${nd(qadd(Q(b), qmul(Q(q), x)))} 円` : k === 1 ? '同じ金額' : '妹の貯金', pen: 'b', hot: n === 4 }] : [],
              },
            ],
            { y, gap: 20, h: 30, max },
          ),
      ]);
    s.draw(fig(0), { desc: 'いまの貯金に、毎月の貯金がつぎたされていく' });
    s.let(k === 1 ? '貯金が等しくなるまでの月数' : `貯金が${k}倍になるまでの月数`, 'か月', {
      line: `$#a{x}$ か月後に、${k === 1 ? '2人の貯金が等しくなる' : `兄の貯金が妹の $${k}$ 倍になる`}とする`,
      fig: fig(1),
      ng: [
        ['毎月貯金する金額', `毎月の金額は $${p}$ 円と $${q}$ 円で、もう分かっているよ`],
        ['いまの貯金', 'いまの貯金は、もう分かっているよ'],
        ['等しくなったときの貯金', 'それも分からないけれど、月数が分かれば出せるよ。きかれているのは月数だね'],
      ].slice(0, k === 1 ? 3 : 2) as [string, string][],
      why: why('何か月後か分からないのに、式にできるの？', '月数を $x$ とすれば、**そのときの貯金**が、$x$ の式で書ける。', [{ fig: monthTable(wa, wp, wn), note: `1か月に $${wp}$ 円ずつふえるから、$x$ か月で $${nx(wp)}$ 円ふえる` }]),
    });
    s.b.group({
      label: 'x か月後の貯金を表す',
      goal: '2人の x か月後の貯金を、式で書く',
      desc: `兄は $${inP(side(a, p))}$ 円、妹は $${inP(side(b, q))}$ 円`,
      quiz: askExp('$x$ か月後の兄の貯金は、どれ？', side(a, p), [
        p > 0 && a > 0 && [nx(a + p), `はじめの $${a}$ 円は、毎月ふえるわけではないよ`],
        p > 0 && [side(a, 0) + `+${p}`, `$${p}$ 円は、1か月分だけ。$x$ か月分にしよう`],
        p > 0 && a > 0 && [nx(p), `いまある $${a}$ 円も、わすれずにたそう`],
        p > 0 && a > 0 && [`${nx(a)}+${p}`, '毎月ふえるのは、どちらの金額かな？'],
      ]),
    });
    const grow = (m: number, r: number): string => (r ? `$${r}$ 円が $x$ か月分で $${nx(r)}$ 円。${m ? `いまの $${m}$ 円にたす` : 'いまは $0$ 円だから、これが全部'}` : `ふえないので $${m}$ 円のまま`);
    s.b.step(name('兄の貯金', side(a, p)), { label: '兄の貯金を表す', desc: grow(a, p), fig: fig(2), ...(wa && wp ? { why: why('なぜ「いまの貯金」をたすの？', '貯金の合計 ＝ いまの貯金 ＋ これから貯金する分。', [{ fig: monthTable(wa, wp, wn), note: `はじめの $${wa}$ 円は、ずっと残っている。そこに毎月 $${wp}$ 円がつみ重なる` }]) } : {}) });
    s.b.step([name('兄の貯金', side(a, p)), name('妹の貯金', side(b, q))], { label: '妹の貯金を表す', desc: grow(b, q), fig: fig(3) });
    const R = k === 1 ? side(b, q) : `${k}(${side(b, q)})`;
    const E = new LinEq(side(a, p), k === 1 || q ? R : `${k * b}`);
    s.equate(E.line(), {
      same: k === 1 ? '貯金' : '兄の貯金',
      fig: fig(4),
      desc: k === 1 ? '$x$ か月後に、2人の貯金が等しくなる' : `兄の貯金は、妹の貯金 $${inP(side(b, q))}$ 円の${k}倍と同じ${b ? '' : `。$${nx(q)}×${k}=${k * q}x$`}`,
      quiz: askEq(E.text(), [
        k > 1 && [`${timesE(k, side(a, p))}=${side(b, q)}`, `兄が妹の $${k}$ 倍。妹の貯金を $${k}$ 倍すると、兄と同じになるよ`],
        k > 1 && q > 0 && b > 0 && [`${side(a, p)}=${k}×${b}+${nx(q)}`, `$${k}$ 倍するのは、妹の貯金の全部だよ`],
        k > 1 && [`${side(a, p)}=${side(b, q)}`, `等しくなるのではなく、$${k}$ 倍になるときだよ`],
        a > 0 && b > 0 && p > 0 && q > 0 && [`${nx(p)}=${nx(q)}`, 'いまの貯金も、式に入れよう'],
        p > 0 && q > 0 && [`${side(a, q)}=${side(b, p)}`, '毎月の金額が、兄と妹で入れかわっているよ'],
        [`${sumE(a, p)}=${sumE(b, q)}`, `${p && q ? `$${p}$ 円と $${q}$ 円` : `$${p || q}$ 円`}は、1か月分だけだよ`],
      ]),
      why:
        k === 1
          ? why('2人の貯金は、ほんとうに等しくなるの？', `毎月、2人の**差**が $${Math.abs(p - q)}$ 円ずつちぢまるから。`, [{ play: monthPlay(a, p, b, q, X), note: '月が進むごとに帯がのびて、妹と兄の差が変わっていく', ms: 800 }], '差がちぢまるのは、少ないほうがたくさん貯金するとき。')
          : why(`なぜ、妹のほうを $${k}$ 倍するの？`, `「兄は妹の $${k}$ 倍」は、**妹の貯金を ${k} つ合わせると、兄と同じ**という意味。`, [{ lines: ctr(`"兄"=${k}×"妹"`) }, { text: `大きいのは兄のほう。小さい妹のほうを $${k}$ 倍して、つり合わせる。` }], b && q ? `$${k}$ 倍するのは、妹の貯金の全部。かっこをつけて $${k}(${side(b, q)})$ と書く。` : undefined),
    });
    s.solve(E);
    const px = x.n < 0 ? `(${nd(x)})` : nd(x);
    const fa = qadd(Q(a), qmul(Q(p), x)),
      fb = qadd(Q(b), qmul(Q(q), x));
    const put = (m: number, r: number, v: Rat): string => (r ? `${m ? `${m}+` : ''}${r}×${px}=${nd(v)}` : `${m}`);
    const ls = [name('兄', put(a, p, fa)), name('妹', put(b, q, fb))];
    const goal = k === 1 ? '等しくなる' : `ちょうど ${k}倍になる`;
    if (!good) {
      const bad = x.n === 0 ? `$x=0$ は「いま」のこと。もう${k === 1 ? '等しい' : `$${k}$ 倍になっている`}` : x.n < 0 ? '月数が負の数。これから先には、そうならない' : `月数が整数でない。$${Math.floor(num(x))}$ か月後と $${Math.ceil(num(x))}$ か月後のあいだで、入れかわる`;
      s.check(ls, { ok: false, desc: bad, fig: fig(4), why: whyFit('count', '月数') });
      return s.none(x.n === 0 ? `いま、もう${k === 1 ? '等しい' : `${k}倍になっている`}` : `この数だと、これから${goal}月は無い`, { desc: bad, check: k > 1 ? `妹の貯金の $${k}$ 倍は、いま $${k * b}$ 円で、毎月 $${k * q}$ 円ずつふえる。兄は $${a}$ 円から、毎月 $${p}$ 円ずつ。この2つが、ちょうど同じになる月をさがす問題だよ。` : a === b ? `いまは、2人とも $${a}$ 円。毎月の金額がちがうので、これからは差がついていく。` : `いまの差は $${Math.abs(a - b)}$ 円、1か月ごとに変わる差は $${Math.abs(p - q)}$ 円。${a > b === p > q ? '多いほうがたくさん貯金するので、差は広がっていく。' : 'わりきれないので、ちょうど等しくなる月は無い。'}` });
    }
    s.check(ls, { desc: k === 1 ? `どちらも $${nd(fa)}$ 円で、等しくなっている` : `$${nd(fa)}÷${nd(fb)}=${k}$ だから、ちょうど $${k}$ 倍`, fig: fig(6), why: whyFit('count', '月数') });
    s.answer(`**${x.n} か月後**`, {
      desc: '$x$ は、何か月後かを表す数だった',
      quiz: choose('きかれたことに、どう答える？', `$${x.n}$ か月後`, [
        [`$${nd(fa)}$ 円`, 'それは、そのときの兄の貯金。きかれているのは、何か月後かだよ'],
        [`$x=${x.n}$`, '$x$ が何だったか、ことばと単位で答えよう'],
        [`$${x.n}$ 円`, '$x$ は月数。単位は「円」ではないよ'],
      ]),
    });
    return s.done({ check: k === 1 ? `べつの考え方：いまの差は $${Math.abs(a - b)}$ 円。1か月に $${Math.abs(p - q)}$ 円ずつちぢまるから、$${Math.abs(a - b)}÷${Math.abs(p - q)}=${x.n}$ か月で差が $0$ になる。` : `1か月前（$${x.n - 1}$ か月後）は、兄が $${a + p * (x.n - 1)}$ 円、妹の $${k}$ 倍が $${k * (b + q * (x.n - 1))}$ 円で、まだ合わない。$${x.n}$ か月後に、はじめて同じになる。` });
  },
};
/** 月が進むごとに、2本の帯がのびていく */
function monthPlay(a: number, p: number, b: number, q: number, x: number): Scene[] {
  const max = Math.max(a + p * x, b + q * x);
  const ms = [...new Set([0, 1, 2, Math.round(x * 0.6), x])].filter((m) => m <= x).sort((u, v) => u - v);
  return ms.map((m) =>
    sheet(`${m}か月後の兄と妹の貯金`, [
      (y) =>
        bars(
          'm',
          [
            { name: '兄', pen: 'c', parts: [{ n: a, v: `${a}`, pen: 'g' }, { n: p * m, v: m ? `+${p * m}` : '', cut: Math.max(1, m) }], up: [{ of: [0, 1], v: `${m ? `${m} か月後` : 'いま'} ${a + p * m} 円` }] },
            { name: '妹', pen: 'd', parts: [{ n: b, v: `${b}`, pen: 'g' }, { n: q * m, v: m ? `+${q * m}` : '', cut: Math.max(1, m) }], down: [{ of: [0, 1], v: `${b + q * m} 円` }] },
          ],
          { y, gap: 10, max },
        ),
    ]),
  );
}
function monthTable(a: number, p: number, who: string): Scene {
  const T = new StepTable('mt', [['月数', 'いま', '1', '2', '3', '…', 'x'], [`${who}の貯金`, `${a}`, ...[1, 2, 3].map((k) => `${a + p * k}`), '…', { v: `${a}+${nx(p)}`, pen: 'a', fill: 'a', bold: true }]], { head: 'col', size: 13 });
  return sheet(`${who}の貯金の表。${a}円から、毎月${p}円ずつふえる`, [(y) => T.at(9, { y })]);
}

/* ---- give：わたして、同じにする ---- */

interface Give {
  a: number;
  b: number;
  k: number;
}
export const give: Word<Give> = {
  kind: {
    k: 'give',
    name: 'わたして同じにする',
    group: '代金と個数',
    sub: '片方がへって、片方がふえる',
    form: 'カードを、A さんは {0} 枚、\nB さんは {1} 枚もっている。\nA さんが B さんに何枚かわたして、\nA さんの枚数が、B さんの枚数\n{a}ようにする',
    f: [
      { name: 'A さんの枚数', ops: '', size: 's' },
      { name: 'B さんの枚数', ops: '', size: 's' },
    ],
    o: [{ name: 'どうするか', items: [{ v: 'k1', t: 'と等しくなる' }, { v: 'k2', t: 'の2倍になる' }, { v: 'k3', t: 'の3倍になる' }] }],
    ex: [vals('give', [52, 28], ['k1']), vals('give', [70, 20], ['k2']), vals('give', [90, 14], ['k3'])],
    note: 'わたす枚数を求める',
  },
  make: (t) =>
    until(() => {
      const k = t.pick([1, 1, 2, 2, 3]),
        x = t.ri(3, 20),
        r = t.ri(12, 40),
        b = r - x,
        a = k * r + x;
      return b >= 5 && a <= 99 ? vals('give', [a, b], [`k${k}`]) : null;
    }),
  read: (v) => {
    const k = Number(rOpt(v, 0, ['k1', 'k2', 'k3'] as const)[1]);
    return { a: rInt(v.f[0], 'A さんの枚数', { min: 1, max: 100000 }), b: rInt(v.f[1], 'B さんの枚数', { min: 0, max: 100000 }), k };
  },
  text: (p) => `${p.a}枚と${p.b}枚を、わたして${p.k === 1 ? '等しく' : `${p.k}倍に`}する`,
  ask: (p) => `カードを、A さんは $${p.a}$ 枚、B さんは $${p.b}$ 枚もっている。A さんが B さんに何枚かわたして、${p.k === 1 ? '2人の枚数が等しくなる' : `A さんの枚数が、B さんの枚数の $${p.k}$ 倍になる`}ようにしたい。何枚わたせばいい？`,
  start: () => 'わたす枚数を求める',
  solve({ a, b, k }) {
    const s = new Story();
    const x = qdiv(Q(a - k * b), Q(k + 1));
    const good = isNat(x),
      X = good ? x.n : Math.max(1, Math.round(a * 0.22));
    const max = Math.max(a, b + X, a - X);
    /* わたしたあとの B さん。はじめが 0 枚なら、0+x ではなく x と書く */
    const Bx = b ? `${b}+x` : 'x';
    const fig = (n: number, moved: number = X, vals2?: [string, string, string]): Scene => {
      const M = Math.max(0, moved);
      return sheet(`A さんの${a}枚から、x 枚を B さんへわたす図${n >= 4 ? (k === 1 ? '。わたしたあとの枚数が等しい' : `。A さんが B さんの${k}倍になる`) : ''}`, [
        (y): Bars =>
          bars(
            't',
            [
              {
                name: '"A さん"',
                pen: 'c',
                parts: n === 0 ? [{ n: a, v: `${a} 枚`, pen: 'g' }] : n === 1 ? [{ n: a - M, v: '残り', pen: 'g' }, { n: M, v: '#a{x} 枚', id: 'mv', hot: true }] : [...(n >= 4 && k > 1 ? times(a - M, k, n === 6 ? nd(qadd(Q(b), x)) : Bx, max, 'c') : [{ n: a - M, v: vals2?.[0] ?? (n === 6 ? `${nd(qsub(Q(a), x))} 枚` : `(${a}-x) 枚`), pen: 'c' as Pen, ...(n === 2 ? { hot: true } : {}) }]), { n: M, v: '', pen: 'g', dash: true, o: 0.6, id: 'hole' }],
                up: [{ of: n === 0 ? [0, 0] : [0, n >= 4 && k > 1 ? k : 1], v: `はじめ ${a} 枚` }],
              },
              {
                name: '"B さん"',
                pen: 'd',
                parts: n < 2 ? [{ n: b, v: `${b} 枚`, pen: 'g' }] : [{ n: b, v: `${b} 枚`, pen: 'g' }, { n: M, v: vals2?.[2] ?? (n === 6 ? `${nd(x)} 枚` : '#a{x} 枚'), id: 'mv', ...(n === 3 ? { hot: true } : {}) }],
                down: n >= 3 ? [{ of: [0, 1], v: vals2?.[1] ?? (n === 6 ? `${nd(qadd(Q(b), x))} 枚` : `${inP(Bx)} 枚`), pen: 'd', hot: n === 4 }] : [],
              },
            ],
            { y, gap: 18, h: 30, max },
          ),
      ]);
    };
    s.draw(fig(0), { desc: '2人の枚数を、帯の長さで表す' });
    s.let('A さんが B さんにわたす枚数', '枚', {
      fig: fig(1),
      ng: [
        ['A さんがはじめにもっていた枚数', `はじめの枚数は $${a}$ 枚と、もう分かっているよ`],
        ['2人合わせた枚数', `合わせて $${a + b}$ 枚と、すぐに分かるよ`],
        ['B さんがはじめにもっていた枚数', `はじめの枚数は $${b}$ 枚と、もう分かっているよ`],
      ],
      why: why('なぜ、わたす枚数を x にするの？', 'きかれているのは、わたす枚数。それに、**A さんがへる分**も **B さんがふえる分**も、この枚数だから。', [{ text: '1つの $x$ で、2人の「わたしたあと」が、両方とも書ける。' }]),
    });
    s.b.group({
      label: 'わたしたあとを表す',
      goal: 'わたしたあとの2人の枚数を、x の式で書く',
      desc: `A さんは $(${a}-x)$ 枚、B さんは $${inP(Bx)}$ 枚`,
      quiz: askExp('わたしたあとの B さんの枚数は、どれ？', Bx, [
        [`${b}`, `$x$ 枚もらったのだから、$${b}$ 枚のままではないよ`],
        [`${b || ''}-x`, 'もらうと、枚数はふえるよ'],
        b > 0 ? [nx(b), '$x$ 枚もらうのは、たし算だよ'] : [`${a}-x`, 'それは、わたしたあとの A さんの枚数だよ'],
      ]),
    });
    s.b.step(name('A さんの枚数', `${a}-x`), {
      label: 'A さんの枚数を表す',
      desc: `$x$ 枚わたすので、$${a}$ 枚から $x$ 枚へる`,
      fig: fig(2),
      why: why('わたすと、2人の枚数はどう変わるの？', '**A さんがへった分だけ、B さんがふえる**。変わるのは、2人とも。', [
        { play: [0, 1, 2, 3].map((i) => (i === 0 ? fig(0) : fig(3, Math.max(1, Math.round((X * i) / 3)), [`${a - Math.max(1, Math.round((X * i) / 3))} 枚`, `${b + Math.max(1, Math.round((X * i) / 3))} 枚`, `+${Math.max(1, Math.round((X * i) / 3))}`]))), note: 'わたす枚数をふやすと、A さんの帯がちぢみ、B さんの帯がのびる', ms: 900 },
      ], '「A さんだけがへる」と考えて、B さんを変えわすれるのが、多いまちがい。'),
    });
    s.b.step([name('A さんの枚数', `${a}-x`), name('B さんの枚数', Bx)], { label: 'B さんの枚数を表す', desc: b ? `$x$ 枚もらうので、$${b}$ 枚から $x$ 枚ふえる` : 'はじめは $0$ 枚。$x$ 枚もらうので、$x$ 枚になる', fig: fig(3) });
    const R = k === 1 ? Bx : timesE(k, Bx);
    const E = new LinEq(`${a}-x`, R);
    s.equate(E.line(), {
      same: k === 1 ? 'わたしたあとの枚数' : 'A さんの枚数',
      fig: fig(4),
      desc: k === 1 ? 'わたしたあと、2人の枚数が等しくなる' : `A さんの枚数は、B さんの枚数 $${inP(Bx)}$ の${k}倍と同じ`,
      quiz: askEq(`${a}-x=${R}`, [
        k === 1 && [`${a}-x=${b}`, 'B さんは、$x$ 枚もらってふえているよ'],
        k > 1 && [`${k}(${a}-x)=${Bx}`, `多いのは A さん。B さんを $${k}$ 倍すると、A さんと同じになるよ`],
        k > 1 && [`${a}-x=${Bx}`, `等しくなるのではなく、$${k}$ 倍になるときだよ`],
        k > 1 && b > 0 && [`${a}-x=${k}×${b}+x`, `$${k}$ 倍するのは、B さんの枚数の全部だよ`],
        [`${a}-x=${b || ''}-x`, 'B さんは、もらうほうだよ'],
        [`${a}+x=${b || ''}-x`, 'わたすのは、どちらかな？'],
      ]),
      why:
        k === 1
          ? why('なぜ、＝ でむすべるの？', '「わたしたあとの A さん」と「わたしたあとの B さん」が、**同じ枚数**だから。', [{ fig: fig(4), note: '2本の帯が、同じ長さになっている' }], 'くらべるのは、**わたしたあと**どうし。はじめの枚数とまぜないように。')
          : why(`なぜ、B さんのほうを $${k}$ 倍するの？`, `「A は B の $${k}$ 倍」は、**B を ${k} つならべると、A と同じ**という意味。`, [{ fig: fig(4), note: `A さんの帯を $${k}$ つに分けると、1つ分が B さんの帯と同じ長さ` }], `$${k}$ 倍するのは、わたしたあとの B さんの枚数 $${inP(Bx)}$${b ? ' の全部' : ''}。`),
    });
    s.solve(E);
    const ra = qsub(Q(a), x),
      rb = qadd(Q(b), x),
      px = x.n < 0 ? `(${nd(x)})` : nd(x);
    const ls = [name('A さん', `${a}-${px}=${nd(ra)}`), name('B さん', b ? `${b}+${px}=${nd(rb)}` : nd(rb))];
    if (!good) {
      const bad = x.n === 0 ? `$x=0$ は「わたさない」こと。はじめから${k === 1 ? '等しい' : `$${k}$ 倍になっている`}` : x.d !== 1 ? 'カードを、$1$ 枚より細かく分けることはできない' : `$x$ が負の数。わたすのではなく、逆に B さんから $${-x.n}$ 枚もらう、という意味になる`;
      s.check(ls, { ok: false, desc: bad, fig: fig(4), why: whyFit('count', 'わたす枚数') });
      return s.none(x.n < 0 && x.d === 1 ? `逆に、B さんが A さんに ${-x.n} 枚わたせばよい` : x.n === 0 ? `はじめから、${k === 1 ? '2人の枚数は等しい' : `ちょうど ${k} 倍になっている`}` : `この数だと、ちょうど${k === 1 ? '等しく' : `${k}倍に`}はできない`, {
        desc: bad,
        check:
          x.d !== 1
            ? `2人合わせて $${a + b}$ 枚。これが $${k + 1}$ でわりきれないと、${k === 1 ? '同じ枚数ずつ' : `$${k}$ 対 $1$ `}には分けられない。`
            : `2人合わせて $${a + b}$ 枚。${k === 1 ? '半分ずつにすると、' : `$${k}$ 対 $1$ に分けると、`}A さんは $${nd(ra)}$ 枚、B さんは $${nd(rb)}$ 枚。${x.n === 0 ? 'はじめの枚数と同じなので、わたさなくてよい。' : `A さんははじめ $${a}$ 枚だから、もらうほうになる。`}`,
      });
    }
    s.check(ls, { desc: k === 1 ? `どちらも $${nd(ra)}$ 枚で、等しくなっている` : `$${nd(ra)}÷${nd(rb)}=${k}$ だから、ちょうど $${k}$ 倍`, fig: fig(6), why: whyFit('count', 'わたす枚数') });
    s.answer(`**${x.n} 枚**わたせばよい`, {
      desc: '$x$ は、わたす枚数だった',
      quiz: choose('きかれたことに、どう答える？', `$${x.n}$ 枚わたす`, [
        ra.n !== x.n && [`$${nd(ra)}$ 枚`, 'それは、わたしたあとの A さんの枚数だよ'],
        [`$x=${x.n}$`, '$x$ が何だったか、ことばと単位で答えよう'],
        k > 1 && rb.n !== x.n && [`$${nd(rb)}$ 枚`, 'それは、わたしたあとの B さんの枚数だよ'],
      ]),
    });
    return s.done({ check: `べつの考え方：2人合わせて $${b ? `${a}+${b}=` : ''}${a + b}$ 枚なのは、わたしても変わらない。${k === 1 ? `半分ずつにすると $${nd(ra)}$ 枚。` : `これを $${k}+1=${k + 1}$ つに分けた1つ分が B さんで、$${a + b}÷${k + 1}=${nd(rb)}$ 枚。`}${k === 1 ? `A さんは $${a}-${nd(ra)}=${x.n}$ 枚へればよい。` : `B さんは $${b ? `${nd(rb)}-${b}=` : ''}${x.n}$ 枚ふえればよい。`}` });
  },
};
