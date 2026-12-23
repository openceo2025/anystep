/* 「合わせて n 個」と「1つ分×個数 の合計」の、2つの式で解く問題。
 *   buy 2種類を買う   hand 大人と子どもに配る   shot シュートと得点   crane つるとかめ   sassa さっさ立て（碁石）   grp 班分け
 * どれも同じ形（x+y=n、ax+by=T）なので、図・表・流れは1つにまとめて、ことばだけを変える。
 * この単元のいちばん大事な見方「表の横の1行が、そのまま1つの式になる」を、ここで身につける。 */
import { UserError } from '../../core/step.ts';
import { StepTable, bars, sheet } from '../../figure/story.ts';
import type { Pen, Scene } from '../../figure/scene.ts';
import { why } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { Simul } from '../../kit/simul.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { Flow, Q, askAns, askE, askT, askXY, by, cramer, fitCount, isNat, lin, name, nd, nx, pd, qmul, td, units, whyPairs, whyTwo, type Kn, type Rat, type Word } from './word.ts';

/** 題材ごとのことば */
interface CW {
  A: string;
  B: string;
  /** 数え方。uT は合計のとき */
  uA: string;
  uB: string;
  uT: string;
  /** 「りんごの個数」 */
  nA: string;
  nB: string;
  /** 表の行の名前：個数・1個の値段・代金 */
  num: string;
  each: string;
  sum: string;
  /** 「りんごの代金」 */
  sA: string;
  sB: string;
  /** 代金の単位 */
  su: string;
  /** 「1個 120 円」のような、1つ分の言い方 */
  one: (v: number, u: string) => string;
  /** 札を丸（個数）でかく */
  dots?: boolean;
  /** 答えが、x・y ではなく、1つ分×個数のほう */
  amount?: boolean;
}
interface P {
  a: number;
  b: number;
  n: number;
  T: number;
  it: string;
}

/** 合わせて n 個の帯。はじめの k 個が A */
function splitBar(n: number, k: number, w: CW): Scene {
  const cut = n <= 40;
  return sheet(`${w.A}${k}${w.uA}と${w.B}${n - k}${w.uB}で、合わせて${n}${w.uT}`, [
    (y) =>
      bars(
        's',
        [
          {
            parts: [
              { n: k, v: `"${w.A}" ${k}`, pen: 'a', ...(cut ? { cut: k } : {}) },
              { n: n - k, v: `"${w.B}" ${n - k}`, pen: 'c', ...(cut ? { cut: n - k } : {}) },
            ],
            up: [{ of: [0, 1], v: `合わせて ${n}${w.uT}` }],
          },
        ],
        { y },
      ),
  ]);
}
/** 1つ・2つ・3つ…のときと、x のときの表 */
export function mulTable(a: number, head: string, row: string, v: 'x' | 'y'): Scene {
  const pen: Pen = v === 'x' ? 'a' : 'c';
  const T = new StepTable('mt', [[`"${head}"`, '1', '2', '3', '…', v].map((c) => ({ v: c })), [{ v: `"${row}"` }, ...[1, 2, 3].map((k) => ({ v: `${a * k}` })), { v: '…' }, { v: nx(a, v), pen, bold: true, fill: pen }]], { head: 'col' });
  return sheet(`${head}が 1、2、3 のときと、${v} のときの${row}の表`, [(y) => T.at(9, { y })]);
}
export const whyMul = (a: number, o: { num: string; sum: string; su: string; u: string; v: 'x' | 'y'; one: string }): Why =>
  why(`${o.sum}は、なぜかけ算なの？`, `${o.sum} ＝ ${o.one} × ${o.num}。${o.num}が $${o.v}$ でも、同じように書ける。`, [{ fig: mulTable(a, o.num, o.sum, o.v), note: `${o.num}が 1 ふえるごとに、${a} ${o.su}ずつふえる。$${o.v}$ ${o.u}なら $${a}×${o.v}=${nx(a, o.v)}$（${o.su}）` }]);

function solveCnt(p: P, w: CW): KitSolution {
  const { a, b, n, T } = p;
  const r = cramer(1, 1, n, a, b, T)!;
  const [x, y] = [r.x, r.y];
  const ok = isNat(x) && isNat(y);
  const f = new Flow(new Simul('x+y=' + n, `${lin(a, b)}=${T}`));
  const [ea, eb] = [nx(a, 'x'), nx(b, 'y')];
  const tab = new StepTable(
    'w',
    [
      ['', `"${w.A}"`, `"${w.B}"`, '合計'],
      [`"${w.each}"`, `${a}`, `${b}`, null],
      [`"${w.num}"`, { v: 'x', at: 1 }, { v: 'y', at: 1 }, `${n}`],
      [`"${w.sum}"`, { v: ea, at: 3 }, { v: eb, at: 4 }, `${T}`],
    ],
    { head: 'both', rowH: 26 },
  );
  const cards = (k: number, v: Kn) => (yy: number) => {
    const fin = v.x && v.y && ok;
    const lab = (what: string, s: string, u: string, q?: Rat): string => `"${what} "${q ? nd(q) : k < 1 ? '？' : s}" ${u}"`;
    return units(
      'u',
      yy,
      { v: `${a}`, ...(w.dots && a <= 8 ? { dots: a } : {}), pen: k < 1 ? 'g' : 'a', label: lab(w.A, 'x', w.uA, v.x), ...(fin ? { n: x.n } : {}) },
      { v: `${b}`, ...(w.dots && b <= 8 ? { dots: b } : {}), pen: k < 1 ? 'g' : 'c', label: lab(w.B, 'y', w.uB, v.y), ...(fin ? { n: y.n } : {}) },
    );
  };
  const R2 = ['2-1', '2-2', '2-3'],
    R3 = ['3-1', '3-2', '3-3'];
  const alt = `${w.A}と${w.B}の札をならべた図と、${w.num}・${w.sum}の表`;
  const fig = (k: number, v: Kn = {}): Scene => {
    const set: Record<string, string> = { ...(v.x ? { '2-1': nd(v.x), '3-1': nd(qmul(Q(a), v.x)) } : {}), ...(v.y ? { '2-2': nd(v.y), '3-2': nd(qmul(Q(b), v.y)) } : {}) };
    const row = k === 2 || v.on === 0 ? 2 : k === 5 || v.on === 1 ? 3 : 0;
    const say = k === 0 ? '' : v.x && v.y ? `。${w.A}は ${td(v.x)}${w.uA}、${w.B}は ${td(v.y)}${w.uB}` : `。${w.A}は x ${w.uA}、${w.B}は y ${w.uB}`;
    return sheet(`${alt}${say}`, [
      cards(k, v),
      (yy) => tab.at(k >= 5 ? 9 : k, { y: yy, set, ask: k === 2 ? ['3-1', '3-2'] : k === 3 ? ['3-2'] : k === 0 ? ['2-1', '2-2'] : false, ...(v.both ? { hot: [...R2, ...R3] } : row ? { hot: row === 2 ? R2 : R3, signs: { row, v: ['+', '='] } } : {}) }),
    ], { gap: 4 });
  };
  f.draw({ fig: fig(0), desc: `分かっている数を、表に書きこむ。${w.num}は、合計の ${n}${w.uT ? ` ${w.uT}` : ''}しか分からない` });
  f.let(w.nA, w.uA, w.nB, w.uB, {
    fig: fig(1),
    quiz: askXY(`${w.nA} と ${w.nB}`, [
      [`${w.each} と ${w.nA}`, `${w.each}は、もう分かっているよ。分からない数は、どれとどれかな？`],
      [`${w.num}の合計 と ${w.sum}の合計`, `どちらの合計も、問題に書いてあるよ`],
      [`${w.nA} と ${w.sB}`, `${w.num}なら${w.num}、とそろえると、式がつくりやすいよ`],
    ]),
    why: whyTwo(w.nA, w.nB, `${ea}+${nd(b)}(${n}-x)=${T}`, `文字1つでも、${w.nB}を $${n}-x$ と書けば解ける（中1の方法）。文字を2つ使うと、$${n}-x$ を考えなくてよい`),
  });
  f.eq(0, {
    fig: fig(2),
    desc: `表の「${w.num}」の行を、横に見る。2つをたすと、合計の ${n} になる`,
    quiz: askE(`「${w.num}」の行からできる式は、どれ？`, `x+y=${n}`, [
      [`x+y=${T}`, `${T} は${w.sum}の合計だよ。${w.num}の合計は、いくつかな？`],
      [`${lin(a, b)}=${n}`, `左辺が${w.sum}になっているよ。${w.num}と${w.num}をたそう`],
      [`x-y=${n}`, '「合わせて」だから、ひくのではないよ'],
    ]),
    why: why('なぜ、表の1行が式になるの？', `横にならんだ2つをたすと、右はしの**合計**になるから。`, [
      { play: [1, 2, 3, 4, 5].filter((k) => k < n && (n < 6 || k !== x.n)).slice(0, 4).concat(n === 2 ? [1] : []).map((k) => splitBar(n, k, w)), note: `片方がふえた分だけ、もう片方がへる。たした数は、いつも ${n} のまま`, ms: 900 },
      { text: `だから、$x$ と $y$ が何であっても、$x+y=${n}$ と書ける。` },
    ]),
  });
  f.put2(
    {
      label: `${w.sum}を x、y で表す`,
      goal: `表の「？」を、x、y の式でうめる`,
      desc: `${w.sum} ＝ ${w.each} × ${w.num}。$${ea}$ ${w.su}と、$${eb}$ ${w.su}`,
      quiz: askE(`${w.sA}は、どれ？`, `#a{${ea}}`, [
        [`#a{${nx(b, 'x')}}`, `${b} ${w.su}は、${w.B}のほうだよ`],
        [`#a{${a}+x}`, `$x$ が 2 なら、いくつになるかな？ たし算では合わないよ`],
        [`#a{[${a}/x]}`, `${w.num}がふえると、${w.sum}もふえるよ`],
      ]),
    },
    [
      { lines: [name(w.sA, ea)], o: { label: `${w.A}のほうを表す`, desc: `${w.one(a, w.uA)}が $x$ ${w.uA}で、$${a}×x=${ea}$（${w.su}）`, fig: fig(3), why: whyMul(a, { num: w.num, sum: w.sum, su: w.su, u: w.uA, v: 'x', one: w.each }) } },
      { lines: [name(w.sA, ea), name(w.sB, eb)], o: { label: `${w.B}のほうを表す`, desc: `${w.one(b, w.uB)}が $y$ ${w.uB}で、$${b}×y=${eb}$（${w.su}）`, fig: fig(4) } },
    ],
  );
  f.eq(1, {
    fig: fig(5),
    desc: `表の「${w.sum}」の行を、横に見る。2つをたすと、合計の ${T} ${w.su}になる`,
    quiz: [
      ...askT('もう1つの等しい関係は、どれ？', `${w.sum}の合計が ${T} ${w.su}`, [
        [`${w.num}の合計が ${n}${w.uT ? ` ${w.uT}` : ''}`, 'それは、①でもう使ったよ'],
        [`${w.sA}と${w.sB}が等しい`, '2つが等しい、とは書いていないよ'],
        [`${w.num}と${w.sum}が等しい`, `${w.num}と${w.sum}は、種類のちがう量だよ。＝ ではむすべないよ`],
      ]),
      ...askE(`「${w.sum}」の行からできる式は、どれ？`, `${lin(a, b)}=${T}`, [
        [`${lin(b, a)}=${T}`, `$x$ は${w.nA}だよ。${w.A}の${w.each}は、どちらかな？`],
        [`${lin(a, b)}=${n}`, `左辺は${w.sum}。右辺も${w.sum}にそろえよう`],
        [`${a + b}(x+y)=${T}`, `${w.A}と${w.B}で、${w.each}がちがうよ。べつべつにかけよう`],
      ]),
    ],
    why: whyPairs({
      eq1: `x+y=${n}`,
      head: [w.nA, w.nB, w.sum],
      pairs: [1, 2, 3, 4, 5, 6]
        .filter((k) => k < n && k !== x.n)
        .slice(0, 3)
        .map((k) => [k, n - k, a * k + b * (n - k)] as const),
      want: `${w.sum}が ${T} ${w.su}になる`,
      unit: w.su,
    }),
  });
  f.solve((v) => fig(6, v));
  const line1 = ctr(`${nd(x)}+${pd(y)}=${n}`),
    line2 = ctr(`${a}×${pd(x)}+${b}×${pd(y)}=${T}`);
  if (!ok) {
    const bad = x.d !== 1 ? `${w.nA}が整数にならない` : x.n === 0 ? `${w.nA}が 0 になってしまう` : y.n === 0 ? `${w.nB}が 0 になってしまう` : `${x.n < 0 ? w.nA : w.nB}が負の数になる`;
    f.check([line1, line2], { ok: false, fig: fig(6, r), desc: `計算は合っている。でも、${w.A} $${nd(x)}$ ${w.uA}、${w.B} $${nd(y)}$ ${w.uB}は、おかしい`, why: fitCount(`${w.nA}と${w.nB}`) });
    const [lo, hi] = [Math.min(a, b) * n, Math.max(a, b) * n];
    return f.none(`この数だと、${bad}`, { desc: '式の解が、いつも答えになるとはかぎらない', check: `全部が${a < b ? w.A : w.B}なら ${lo} ${w.su}、全部が${a < b ? w.B : w.A}なら ${hi} ${w.su}。${w.sum}の合計は、この間の数で、しかも${w.num}が整数になるものでないといけない。` });
  }
  f.check([line1, line2], { fig: fig(6, r), desc: `どちらも自然数。${w.num}の合計も、${w.sum}の合計も、問題と合う`, why: fitCount(`${w.nA}と${w.nB}`) });
  const aX = w.amount ? a * x.n : x.n,
    aY = w.amount ? b * y.n : y.n;
  const [vA, vB] = w.amount ? [w.su, w.su] : [w.uA, w.uB];
  f.answer(`${w.A} **${aX} ${vA}**、${w.B} **${aY} ${vB}**`, {
    ...(w.amount ? { lines: [name(w.sA, `${a}×${x.n}=${aX}`), name(w.sB, `${b}×${y.n}=${aY}`)] } : {}),
    desc: w.amount ? `$x$、$y$ は${w.num}だった。きかれているのは${w.sum}なので、${w.each}をかける` : `$x$ は${w.nA}、$y$ は${w.nB}。単位をつけて答える`,
    quiz: askAns(`${w.A} ${aX} ${vA}、${w.B} ${aY} ${vB}`, [
      w.amount && [`${w.A} ${x.n} ${vA}、${w.B} ${y.n} ${vB}`, `それは${w.num}だよ。きかれているのは、何かな？`],
      aX !== aY && [`${w.A} ${aY} ${vA}、${w.B} ${aX} ${vB}`, `$x$ と $y$ が、それぞれ何を表していたか、はじめの行を見よう`],
      [`$x=${x.n}$、$y=${y.n}$`, '$x$、$y$ が何だったか、読む人には分からないよ。ことばと単位で答えよう'],
    ]),
  });
  const D = Math.abs(T - b * n),
    d = Math.abs(a - b);
  return f.done(`べつの考え方：もし全部が${w.B}なら、${b}×${n}＝${b * n}（${w.su}）。本当は、それより ${D} ${w.su}${T > b * n ? '多い' : '少ない'}。${w.B}を1${w.uB === 'ひき' ? 'ぴき' : w.uB}、${w.A}にかえるごとに ${d} ${w.su}${a > b ? 'ふえる' : 'へる'}から、${w.nA}は ${D}÷${d}＝${x.n}。`);
}

const INT = { ops: '', size: 'm' } as const;
function readCnt(a: number, b: number, n: number, T: number, it: string, each: string, num1: string): P {
  if (a === b) throw new UserError(`${each}が同じだと、${num1}が1通りに決まりません。ちがう数にしてください`);
  return { a, b, n, T, it };
}

/* ---- buy ---- */

const BUY: Record<string, { A: string; B: string; u: string; n: string; pa: [number, number]; pb: [number, number] }> = {
  fruit: { A: 'りんご', B: 'みかん', u: '個', n: '個数', pa: [110, 200], pb: [40, 90] },
  cake: { A: 'ケーキ', B: 'プリン', u: '個', n: '個数', pa: [300, 450], pb: [150, 250] },
  pen: { A: 'ボールペン', B: 'えんぴつ', u: '本', n: '本数', pa: [100, 180], pb: [50, 90] },
  book: { A: 'ノート', B: 'メモ帳', u: '冊', n: '冊数', pa: [130, 220], pb: [60, 110] },
  fee: { A: '大人', B: '子ども', u: '人', n: '人数', pa: [300, 800], pb: [100, 250] },
  coin: { A: '1つめ', B: '2つめ', u: '枚', n: '枚数', pa: [50, 500], pb: [10, 100] },
};
/** 本当にある硬貨 */
const COINS = [1, 5, 10, 50, 100, 500];
/** 品物のことば。硬貨は、値段がそのまま名前になる（50円玉） */
const itemOf = (p: P): (typeof BUY)[string] => (p.it === 'coin' ? { ...BUY.coin, A: `${p.a}円玉`, B: `${p.b}円玉` } : BUY[p.it]);
const buyW = (p: P): CW => {
  const it = p.it,
    I = itemOf(p),
    s = it === 'fee' ? '入館料' : it === 'coin' ? '金額' : '代金';
  return { A: I.A, B: I.B, uA: I.u, uB: I.u, uT: I.u, nA: `${I.A}の${I.n}`, nB: `${I.B}の${I.n}`, num: I.n, each: it === 'fee' ? '1人の入館料' : it === 'coin' ? '1枚の金額' : `1${I.u}の値段`, sum: s, sA: `${I.A}の${s}`, sB: `${I.B}の${s}`, su: '円', one: (v, u) => `1${u} ${v} 円` };
};
export const buy: Word<P> = {
  kind: {
    k: 'buy',
    name: '2種類を合わせて買う',
    group: '個数と代金',
    sub: '合わせて10個で1000円',
    form: '{a}。\n1つ {0} 円と {1} 円のものを、\n合わせて {2} だけ買うと、\n合計は {3} 円',
    f: [
      { name: '1つめの値段', ...INT },
      { name: '2つめの値段', ...INT },
      { name: '合わせた数', ops: '', size: 's' },
      { name: '合計の代金', ...INT },
    ],
    o: [{ name: '品物', items: [{ v: 'fruit', t: 'りんごとみかん' }, { v: 'cake', t: 'ケーキとプリン' }, { v: 'pen', t: 'ボールペンとえんぴつ' }, { v: 'book', t: 'ノートとメモ帳' }, { v: 'fee', t: '大人と子どもの入館料' }, { v: 'coin', t: '2種類の硬貨' }] }],
    ex: [vals('buy', [120, 80, 10, 1000], ['fruit']), vals('buy', [350, 200, 8, 2050], ['cake']), vals('buy', [500, 200, 12, 3600], ['fee']), vals('buy', [50, 10, 20, 640], ['coin'])],
    note: 'それぞれの数を求める',
  },
  make: (t) => {
    const it = t.pick(Object.keys(BUY)),
      I = BUY[it];
    if (it === 'coin') {
      const [a, b] = t.pick([[50, 10], [100, 50], [100, 10], [500, 100]] as const),
        n = t.ri(8, 24),
        x = t.ri(2, n - 2);
      return vals('buy', [a, b, n, a * x + b * (n - x)], [it]);
    }
    const s = it === 'fee' ? 50 : 10,
      a = by(t, I.pa[0], I.pa[1], s),
      b = by(t, I.pb[0], I.pb[1], s),
      n = t.ri(6, it === 'cake' ? 12 : 18),
      x = t.ri(2, n - 2);
    return vals('buy', [a, b, n, a * x + b * (n - x)], [it]);
  },
  read: (v) => {
    const it = rOpt(v, 0, ['fruit', 'cake', 'pen', 'book', 'fee', 'coin'] as const);
    if (it === 'coin') for (const f of [v.f[0], v.f[1]]) if (!COINS.includes(rInt(f, '硬貨の金額', { min: 1, max: 100000 }))) throw new UserError('硬貨は、1円・5円・10円・50円・100円・500円の6種類です。この中からえらんでください');
    return readCnt(rInt(v.f[0], '1つめの値段', { min: 1, max: 100000 }), rInt(v.f[1], '2つめの値段', { min: 1, max: 100000 }), rInt(v.f[2], '合わせた数', { min: 2, max: 1000 }), rInt(v.f[3], '合計の代金', { min: 1, max: 9999999 }), it, '2つの値段', 'それぞれの数');
  },
  text: (p) => p.it === 'coin' ? `${p.a}円玉と${p.b}円玉、合わせて${p.n}枚で${p.T}円` : `${BUY[p.it].A}${p.a}円と${BUY[p.it].B}${p.b}円、合わせて${p.n}${BUY[p.it].u}で${p.T}円`,
  ask: (p) => {
    const { A, B, u } = BUY[p.it];
    if (p.it === 'coin') return `貯金箱に、${p.a}円玉と${p.b}円玉が、合わせて ${p.n} 枚入っている。金額の合計は ${p.T} 円である。${p.a}円玉と${p.b}円玉は、それぞれ何枚？`;
    if (p.it === 'fee') return `ある資料館の入館料は、大人1人 ${p.a} 円、子ども1人 ${p.b} 円。ある日の入館者は、大人と子どもを合わせて ${p.n} 人で、入館料の合計は ${p.T} 円だった。大人と子どもは、それぞれ何人？`;
    return `1${u} ${p.a} 円の${A}と、1${u} ${p.b} 円の${B}を、合わせて ${p.n} ${u}買うと、代金の合計は ${p.T} 円になった。${A}と${B}を、それぞれ何${u}買った？`;
  },
  start: (p) => `${itemOf(p).A}と${itemOf(p).B}の${itemOf(p).n}を求める`,
  solve: (p) => solveCnt(p, buyW(p)),
};

/* ---- hand：大人と子どもに配る ---- */

const HAND: Record<string, { A: string; B: string; what: string; u: string }> = {
  orange: { A: '大人', B: '子ども', what: 'みかん', u: '個' },
  candy: { A: '中学生', B: '小学生', what: 'あめ', u: '個' },
  paper: { A: '2年生', B: '1年生', what: '画用紙', u: '枚' },
};
const handW = (it: string): CW => {
  const I = HAND[it];
  return { A: I.A, B: I.B, uA: '人', uB: '人', uT: '人', nA: `${I.A}の人数`, nB: `${I.B}の人数`, num: '人数', each: '1人分の数', sum: '配る数', sA: `${I.A}に配る数`, sB: `${I.B}に配る数`, su: I.u, one: (v) => `1人に ${v} ${I.u}`, dots: true };
};
export const hand: Word<P> = {
  kind: {
    k: 'hand',
    name: '2つのグループに配る',
    group: '個数と代金',
    sub: '大人に2個、子どもに3個ずつ',
    form: '{a}に配る。\n1人に、前の人たちは {0} ずつ、\nあとの人たちは {1} ずつ。\n合わせて {2} 人に配ると、\n全部で {3} 必要になる',
    f: [
      { name: '前の人たちの1人分', ops: '', size: 's' },
      { name: 'あとの人たちの1人分', ops: '', size: 's' },
      { name: '合わせた人数', ops: '', size: 's' },
      { name: '配る数の合計', ops: '', size: 's' },
    ],
    o: [{ name: '配るもの', items: [{ v: 'orange', t: 'みかんを、大人と子ども' }, { v: 'candy', t: 'あめを、中学生と小学生' }, { v: 'paper', t: '画用紙を、2年生と1年生' }] }],
    ex: [vals('hand', [2, 3, 20, 52], ['orange']), vals('hand', [3, 5, 24, 98], ['candy']), vals('hand', [4, 3, 30, 107], ['paper'])],
    note: 'それぞれの人数を求める',
  },
  make: (t) =>
    until(() => {
      const [a, b] = t.sample([2, 3, 4, 5], 2),
        n = t.ri(12, 36),
        x = t.ri(4, n - 4);
      return x * 2 !== n && vals('hand', [a, b, n, a * x + b * (n - x)], [t.pick(Object.keys(HAND))]);
    }),
  read: (v) => {
    const it = rOpt(v, 0, ['orange', 'candy', 'paper'] as const);
    return readCnt(rInt(v.f[0], '前の人たちの1人分', { min: 1, max: 1000 }), rInt(v.f[1], 'あとの人たちの1人分', { min: 1, max: 1000 }), rInt(v.f[2], '合わせた人数', { min: 2, max: 10000 }), rInt(v.f[3], '配る数の合計', { min: 1, max: 9999999 }), it, '1人分の数', 'それぞれの人数');
  },
  text: (p) => `${HAND[p.it].what}を${HAND[p.it].A}に${p.a}、${HAND[p.it].B}に${p.b}ずつ、${p.n}人で${p.T}${HAND[p.it].u}`,
  ask: (p) => {
    const { A, B, what, u } = HAND[p.it];
    return `${A}と${B}が、合わせて ${p.n} 人いる。${what}を、${A}に1人 ${p.a} ${u}ずつ、${B}に1人 ${p.b} ${u}ずつ配ると、全部で ${p.T} ${u}必要になる。${A}と${B}は、それぞれ何人？`;
  },
  start: (p) => `${HAND[p.it].A}と${HAND[p.it].B}の人数を求める`,
  solve: (p) => solveCnt(p, handW(p.it)),
};

/* ---- shot：シュートの本数と得点 ---- */

const shotW = (p: P): CW => ({ A: `${p.a}点シュート`, B: `${p.b}点シュート`, uA: '本', uB: '本', uT: '本', nA: `${p.a}点シュートの本数`, nB: `${p.b}点シュートの本数`, num: '本数', each: '1本の点数', sum: '得点', sA: `${p.a}点シュートの得点`, sB: `${p.b}点シュートの得点`, su: '点', one: (v) => `1本 ${v} 点`, dots: true });
export const shot: Word<P> = {
  kind: {
    k: 'shot',
    name: 'シュートの本数と得点',
    group: '個数と代金',
    sub: '2点と3点のシュート',
    form: 'バスケットボールの試合で、\n{0} 点シュートと {1} 点シュートを\n合わせて {2} 本決めて、\n得点は {3} 点',
    f: [
      { name: '1つめの点数', ops: '', size: 's' },
      { name: '2つめの点数', ops: '', size: 's' },
      { name: '合わせた本数', ops: '', size: 's' },
      { name: '得点の合計', ops: '', size: 's' },
    ],
    ex: [vals('shot', [2, 3, 15, 34]), vals('shot', [3, 2, 24, 55]), vals('shot', [1, 2, 13, 21])],
    note: 'それぞれの本数を求める',
  },
  make: (t) => {
    const [a, b] = t.pick([[2, 3], [2, 3], [3, 2], [1, 2]] as const),
      n = t.ri(9, 28),
      x = t.ri(2, n - 2);
    return vals('shot', [a, b, n, a * x + b * (n - x)]);
  },
  read: (v) => readCnt(rInt(v.f[0], '1つめの点数', { min: 1, max: 100 }), rInt(v.f[1], '2つめの点数', { min: 1, max: 100 }), rInt(v.f[2], '合わせた本数', { min: 2, max: 1000 }), rInt(v.f[3], '得点の合計', { min: 1, max: 100000 }), '', '2つの点数', 'それぞれの本数'),
  text: (p) => `${p.a}点シュートと${p.b}点シュートを合わせて${p.n}本、${p.T}点`,
  ask: (p) => `バスケットボールの試合で、あるチームが ${p.a} 点シュートと ${p.b} 点シュートを合わせて ${p.n} 本決めて、${p.T} 点をとった。それぞれ何本決めた？`,
  start: () => 'それぞれのシュートの本数を求める',
  solve: (p) => solveCnt(p, shotW(p)),
};

/* ---- crane：つるとかめ ---- */

const CRANE: Record<string, { A: string; B: string; uA: string; uB: string; a: number; b: number }> = {
  crane: { A: 'つる', B: 'かめ', uA: '羽', uB: 'ひき', a: 2, b: 4 },
  bug: { A: 'カブトムシ', B: 'クモ', uA: 'ひき', uB: 'ひき', a: 6, b: 8 },
  octo: { A: 'タコ', B: 'イカ', uA: 'ひき', uB: 'ひき', a: 8, b: 10 },
};
const craneW = (it: string): CW => {
  const I = CRANE[it];
  return { ...I, uT: '', nA: `${I.A}の数`, nB: `${I.B}の数`, num: '頭の数', each: '頭1つ分の足', sum: '足の数', sA: `${I.A}の足の数`, sB: `${I.B}の足の数`, su: '本', one: (v, u) => `足は1${u === 'ひき' ? 'ぴき' : u}に ${v} 本。それ`, dots: true };
};
export const crane: Word<P> = {
  kind: {
    k: 'crane',
    name: 'つるとかめ（足の数）',
    group: '個数と代金',
    sub: '昔からある問題（鶴亀算）',
    form: '{a}がいる。\n頭の数は合わせて {0}、\n足の数は合わせて {1} 本',
    f: [
      { name: '頭の数の合計', ops: '', size: 's' },
      { name: '足の数の合計', ops: '', size: 's' },
    ],
    o: [{ name: '生き物', items: [{ v: 'crane', t: 'つる（足2本）とかめ（足4本）' }, { v: 'bug', t: 'カブトムシ（足6本）とクモ（足8本）' }, { v: 'octo', t: 'タコ（足8本）とイカ（足10本）' }] }],
    ex: [vals('crane', [10, 28], ['crane']), vals('crane', [14, 94], ['bug']), vals('crane', [9, 82], ['octo'])],
    note: 'それぞれの数を求める',
  },
  make: (t) => {
    const it = t.pick(['crane', 'crane', 'bug', 'octo']),
      I = CRANE[it],
      n = t.ri(7, it === 'crane' ? 20 : 12),
      x = t.ri(2, n - 2);
    return vals('crane', [n, I.a * x + I.b * (n - x)], [it]);
  },
  read: (v) => {
    const it = rOpt(v, 0, ['crane', 'bug', 'octo'] as const);
    return { a: CRANE[it].a, b: CRANE[it].b, n: rInt(v.f[0], '頭の数の合計', { min: 2, max: 10000 }), T: rInt(v.f[1], '足の数の合計', { min: 1, max: 1000000 }), it };
  },
  text: (p) => `${CRANE[p.it].A}と${CRANE[p.it].B}、頭が${p.n}、足が${p.T}本`,
  ask: (p) => {
    const { A, B, uA, uB } = CRANE[p.it];
    return `${A}（足 ${p.a} 本）と${B}（足 ${p.b} 本）がいる。頭の数を数えると、合わせて ${p.n}。足の数を数えると、合わせて ${p.T} 本。${A}は何${uA === 'ひき' ? 'びき' : uA}、${B}は何${uB === 'ひき' ? 'びき' : uB}いる？`;
  },
  start: (p) => `${CRANE[p.it].A}と${CRANE[p.it].B}の数を求める`,
  solve: (p) => solveCnt(p, craneW(p.it)),
};

/* ---- sassa：さっさ立て ---- */

const sassaW = (): CW => ({ A: '左', B: '右', uA: '回', uB: '回', uT: '回', nA: '左に置いた回数', nB: '右に置いた回数', num: '回数', each: '1回の個数', sum: '碁石の数', sA: '左の碁石の数', sB: '右の碁石の数', su: '個', one: (v) => `1回 ${v} 個`, dots: true, amount: true });
export const sassa: Word<P> = {
  kind: {
    k: 'sassa',
    name: 'さっさ立て（碁石）',
    group: '個数と代金',
    sub: '回数から個数を当てる、昔の遊び',
    form: '碁石が {0} 個ある。\n1回ごとに、左へ {1} 個か、\n右へ {2} 個の、どちらかを置くと、\n{3} 回でちょうどなくなった',
    f: [
      { name: '碁石の数', ops: '', size: 's' },
      { name: '左へ置く個数', ops: '', size: 's' },
      { name: '右へ置く個数', ops: '', size: 's' },
      { name: '置いた回数', ops: '', size: 's' },
    ],
    ex: [vals('sassa', [30, 1, 2, 18]), vals('sassa', [40, 2, 3, 17]), vals('sassa', [34, 1, 3, 20])],
    note: '左と右の碁石の数を求める',
  },
  make: (t) => {
    const [a, b] = t.pick([[1, 2], [1, 2], [2, 3], [1, 3]] as const),
      n = t.ri(10, 22),
      x = t.ri(3, n - 3);
    return vals('sassa', [a * x + b * (n - x), a, b, n]);
  },
  read: (v) => {
    const T = rInt(v.f[0], '碁石の数', { min: 1, max: 100000 });
    return readCnt(rInt(v.f[1], '左へ置く個数', { min: 1, max: 100 }), rInt(v.f[2], '右へ置く個数', { min: 1, max: 100 }), rInt(v.f[3], '置いた回数', { min: 2, max: 10000 }), T, '', '1回に置く個数', '左と右の回数');
  },
  text: (p) => `碁石${p.T}個を、左へ${p.a}個か右へ${p.b}個ずつ、${p.n}回で置く`,
  ask: (p) => `碁石が ${p.T} 個ある。1回ごとに「左へ ${p.a} 個」か「右へ ${p.b} 個」の、どちらかを置いていくと、${p.n} 回でちょうどなくなった。左と右に置いた碁石は、それぞれ何個？`,
  start: () => '左と右の碁石の数を求める',
  solve: (p) => solveCnt(p, sassaW()),
};

/* ---- grp：班分け ---- */

const grpW = (p: P): CW => ({ A: `${p.a}人の班`, B: `${p.b}人の班`, uA: '班', uB: '班', uT: '班', nA: `${p.a}人の班の数`, nB: `${p.b}人の班の数`, num: '班の数', each: '1班の人数', sum: '人数', sA: `${p.a}人の班の人数`, sB: `${p.b}人の班の人数`, su: '人', one: (v) => `1班 ${v} 人`, dots: true });
export const grp: Word<P> = {
  kind: {
    k: 'grp',
    name: '班分け',
    group: '班分け・過不足',
    sub: '4人の班と3人の班で9班',
    form: '{0} 人のクラスを、\n{1} 人の班と {2} 人の班に分けると、\n合わせて {3} 班できた',
    f: [
      { name: 'クラスの人数', ops: '', size: 's' },
      { name: '1つめの班の人数', ops: '', size: 's' },
      { name: '2つめの班の人数', ops: '', size: 's' },
      { name: '班の数の合計', ops: '', size: 's' },
    ],
    ex: [vals('grp', [32, 4, 3, 9]), vals('grp', [38, 5, 4, 8]), vals('grp', [35, 6, 5, 6])],
    note: 'それぞれの班の数を求める',
  },
  make: (t) =>
    until(() => {
      const [a, b] = t.pick([[4, 3], [3, 4], [5, 4], [4, 5], [6, 5], [5, 3], [6, 4]] as const),
        x = t.ri(2, 8),
        y = t.ri(2, 8),
        T = a * x + b * y;
      return T >= 27 && T <= 40 && vals('grp', [T, a, b, x + y]);
    }),
  read: (v) => {
    const T = rInt(v.f[0], 'クラスの人数', { min: 1, max: 100000 });
    return readCnt(rInt(v.f[1], '1つめの班の人数', { min: 1, max: 1000 }), rInt(v.f[2], '2つめの班の人数', { min: 1, max: 1000 }), rInt(v.f[3], '班の数の合計', { min: 2, max: 10000 }), T, '', '1班の人数', 'それぞれの班の数');
  },
  text: (p) => `${p.T}人を、${p.a}人の班と${p.b}人の班に分けて${p.n}班`,
  ask: (p) => `${p.T} 人のクラスを、${p.a} 人の班と ${p.b} 人の班に分けると、合わせて ${p.n} 班できた。${p.a} 人の班と ${p.b} 人の班は、それぞれいくつ？`,
  start: (p) => `${p.a}人の班と${p.b}人の班の数を求める`,
  solve: (p) => solveCnt(p, grpW(p)),
};
