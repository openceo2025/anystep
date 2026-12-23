/* 「3個と4個で620円、5個と2個で…」のように、2通りの場合から、1つ分の数を求める問題。
 *   set 2通りの買い方   fee 大人と子どもの入場料   swap 個数を反対にして買った   food 食品の成分・合金 */
import { UserError } from '../../core/step.ts';
import { PW, StepTable, at, boxAt, sheet, wOf, type Block } from '../../figure/story.ts';
import { circ, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { why } from '../../kit/build.ts';
import { ctr, eq, type Line } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { Simul } from '../../kit/simul.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { rInt, rNum, rOpt, vals } from '../../kit/vals.ts';
import { Flow, Q, about, askAns, askE, askT, askXY, by, cardEq, cramer, fitCount, fitMoney, fitPos, isNat, isPos, lin, name, nd, num, nx, pc, pd, qdiv, qmul, td, type Kn, type Rat, type Word } from './word.ts';
import { whyMul } from './count.ts';

/* ---- 1つの買い方を、丸をならべて見せる ---- */

interface Shelf {
  a: number;
  b: number;
  /** 丸の中の文字 */
  va: string;
  vb: string;
  T: string;
  on: boolean;
  hot?: boolean;
  title: string;
}
/** 青い丸 a 個と緑の丸 b 個、右に「＝ 620円」。この1行が、そのまま1つの式に見える */
export function shelf(id: string, y: number, s: Shelf): Block {
  const els: El[] = [];
  const pa: Pen = s.on ? 'a' : 'g',
    pb: Pen = s.on ? 'c' : 'g';
  if (s.hot) els.push(boxAt(`${id}-bg`, 0, y + 17, PW, 38, { pen: 'b', fill: 0.14, line: false }));
  els.push(txt(`${id}-n`, at(0, y + 8), s.title, { size: 13, bold: true, anchor: 'l', enter: 'none' }));
  const right = wOf(s.T, 15) + 26,
    room = PW - right - 26;
  const n = s.a + s.b,
    d = Math.min(29, room / n);
  const cy = y + 36;
  let x = 4;
  const small = d < 17;
  if (small) {
    /* 数が多いときは、1つの丸と「×13」で書く */
    for (const [k, v, m, pen] of [['a', s.va, s.a, pa], ['b', s.vb, s.b, pb]] as const) {
      els.push(circ(`${id}-${k}0`, at(x + 15, cy), 14, { pen, fill: 0.16, w: 1.7, enter: 'fade' }), txt(`${id}-${k}0t`, at(x + 15, cy), v, { size: Math.min(13, (13 * 25) / wOf(v, 13)), bold: true }));
      const t = `×${m}`;
      els.push(txt(`${id}-${k}m`, at(x + 32, cy), t, { size: 14, anchor: 'l', bold: true, pen }));
      x += 38 + wOf(t, 14);
      if (k === 'a') els.push(txt(`${id}-p`, at(x + 4, cy), '+', { size: 17, bold: true, pen: 'g' }));
      x += 14;
    }
  } else
    for (const [k, v, m, pen] of [['a', s.va, s.a, pa], ['b', s.vb, s.b, pb]] as const) {
      for (let i = 0; i < m; i++) {
        els.push(circ(`${id}-${k}${i}`, at(x + d / 2, cy), d / 2 - 1, { pen, fill: 0.16, w: 1.7, enter: 'fade' }), txt(`${id}-${k}${i}t`, at(x + d / 2, cy), v, { size: Math.min(13, (13 * (d - 5)) / wOf(v, 13)), bold: true }));
        x += d;
      }
      if (k === 'a') els.push(txt(`${id}-p`, at(x + 9, cy), '+', { size: 17, bold: true, pen: s.hot ? 'b' : 'g' }));
      x += 18;
    }
  els.push(txt(`${id}-e`, at(PW - right + 4, cy), '=', { size: 17, bold: true, pen: s.hot ? 'b' : 'g' }), txt(`${id}-T`, at(PW - 4, cy), s.T, { size: 15, bold: true, anchor: 'r' }));
  return { els, h: y + 58 };
}

interface SetP {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
  it: string;
}
interface SW {
  A: string;
  B: string;
  /** 数え方（A と B でちがってよい） */
  uA: string;
  uB: string;
  /** 「個数」「人数」 */
  num: string;
  what: string;
  nA: string;
  nB: string;
  t1: string;
  t2: string;
  sum: string;
}
const cnt = (n: number, A: string, u: string): string => `${A} ${n} ${u}`;
function solveSet(p: SetP, w: SW): KitSolution {
  const { a, b, c, d, e, f: F } = p;
  const r = cramer(a, b, c, d, e, F)!,
    { x, y } = r;
  const ok = isNat(x) && isNat(y);
  const f = new Flow(new Simul(`${lin(a, b)}=${c}`, `${lin(d, e)}=${F}`));
  const fig = (k: number, v: Kn = {}): Scene => {
    const [va, vb] = [v.x ? nd(v.x) : k ? 'x' : '？', v.y ? nd(v.y) : k ? 'y' : '？'];
    return sheet(
      `${w.t1}：${w.A}${a}${w.uA}と${w.B}${b}${w.uB}で${c}円。${w.t2}：${w.A}${d}${w.uA}と${w.B}${e}${w.uB}で${F}円${k ? `。${w.nA}は ${v.x ? td(v.x) : 'x'} 円、${w.nB}は ${v.y ? td(v.y) : 'y'} 円` : ''}`,
      [
        (yy) => shelf('p', yy, { a, b, va, vb, T: `${c} 円`, on: k > 0, title: w.t1, hot: k === 2 || v.on === 0 || !!v.both }),
        (yy) => shelf('q', yy, { a: d, b: e, va, vb, T: `${F} 円`, on: k > 0, title: w.t2, hot: k === 3 || v.on === 1 || !!v.both }),
        (yy) => ({
          els: [txt('la', at(82, yy + 8), `"${w.A}1${w.uA} "${v.x ? nd(v.x) : k ? 'x' : '？'}" 円"`, { size: 14, bold: true, pen: k ? 'a' : 'g' }), txt('lb', at(245, yy + 8), `"${w.B}1${w.uB} "${v.y ? nd(v.y) : k ? 'y' : '？'}" 円"`, { size: 14, bold: true, pen: k ? 'c' : 'g' })],
          h: yy + 18,
        }),
      ],
      { gap: 8 },
    );
  };
  f.draw({ fig: fig(0), desc: `2通りの場合を、上下にならべてかく。${w.nA}と${w.nB}が分からない` });
  f.let(w.nA, '円', w.nB, '円', {
    fig: fig(1),
    quiz: askXY(`${w.nA} と ${w.nB}`, [
      [`${w.A}の${w.num} と ${w.B}の${w.num}`, `${w.num}は、もう分かっているよ。分からない数は、どれとどれかな？`],
      [`${w.t1}の${w.sum} と ${w.t2}の${w.sum}`, `どちらも、問題に書いてあるよ`],
      [`${w.nA} と ${w.sum}の合計`, `合計は分かっているよ。分からない数を2つさがそう`],
    ]),
    why: why('なぜ、上と下で同じ x なの？', `${w.t1}も${w.t2}も、**1つ分の${w.what}は変わらない**から。`, [{ fig: fig(1), note: `青い丸は、どれも同じ $x$ 円。緑の丸は、どれも同じ $y$ 円` }, { text: '同じ数には、同じ文字を使う。ちがう数には、ちがう文字を使う。' }], '$x$ と $y$ が**何を表すか**を、はじめにかならず書こう。'),
  });
  const T1 = `${cnt(a, w.A, w.uA)}と、${cnt(b, w.B, w.uB)}`,
    T2 = `${cnt(d, w.A, w.uA)}と、${cnt(e, w.B, w.uB)}`;
  f.eq(0, {
    fig: fig(2),
    desc: `${T1}。青い丸が ${a} 個で $${nx(a, 'x')}$、緑の丸が ${b} 個で $${nx(b, 'y')}$`,
    quiz: askE(`${w.t1}からできる式は、どれ？`, `${lin(a, b)}=${c}`, [
      [`${lin(b, a)}=${c}`, `$x$ は${w.A}のほうだよ。${w.A}は、いくつ分かな？`],
      [`${a + b}(x+y)=${c}`, `${w.A}と${w.B}は、べつべつの${w.num}だよ。べつべつにかけよう`],
      [`${lin(a, b)}=${F}`, `それは、${w.t2}の${w.sum}だよ`],
    ]),
    why: why(`なぜ、${w.A}の分は ${nx(a, 'x')} 円なの？`, `1${w.uA} $x$ 円のものが ${a} ${w.uA}あるから、$x$ を ${a} 回たした数になる。`, [
      { lines: ctr(a > 1 && a <= 5 ? `${Array(a).fill('x').join('+')}=${nx(a, 'x')}` : `x×${a}=${nx(a, 'x')}`), note: `たとえば1${w.uA} 50 円なら、$50×${a}=${50 * a}$（円）。$x$ 円でも、同じように書ける` },
    ]),
  });
  f.eq(1, {
    fig: fig(3),
    desc: `${T2}。もう1つの場合からも、同じように式ができる`,
    quiz: askE(`${w.t2}からできる式は、どれ？`, `${lin(d, e)}=${F}`, [
      [`${lin(e, d)}=${F}`, `$x$ は${w.A}、$y$ は${w.B}のほう。${w.num}を、図で見直そう`],
      [`${lin(a, b)}=${F}`, `それは、${w.t1}の${w.num}だよ`],
      [`${lin(d, e)}=${c}`, `それは、${w.t1}の${w.sum}だよ`],
    ]),
    why: why('なぜ、式が2つも要るの？', '式が1つだけだと、合う値段の組が**いくつもあって**、1つに決まらないから。', [
      { lines: ctr(`${lin(a, b)}=${c}`), note: `${w.nA}を高くすれば、${w.nB}は安くなる。合計が ${c} 円になる組は、1つではない` },
      { text: `もう1つの式にも合う組をさがすと、**1つだけ**にしぼれる。` },
    ]),
  });
  f.solve((v) => fig(4, v));
  const l1 = ctr(`${nd(x)}×${a}+${pd(y)}×${b}=${c}`),
    l2 = ctr(`${nd(x)}×${d}+${pd(y)}×${e}=${F}`);
  if (!ok) {
    const [q, n] = isNat(x) ? [y, w.nB] : [x, w.nA];
    const bad = q.d !== 1 ? `${n}が、整数にならない` : q.n === 0 ? `${n}が 0 円になってしまう` : `${n}が、負の数になる`;
    f.check([l1, l2], { ok: false, fig: fig(4, r), desc: `計算は合っている。でも、$${nd(q)}$ 円という${w.what}は、おかしい`, why: fitMoney(`${w.nA}と${w.nB}`) });
    return f.none(`この数だと、${bad}`, { desc: '式の解が、いつも答えになるとはかぎらない', check: '代金を2つとも代入して、計算は合っていることを確かめた。値段が 0 より大きい整数になる代金でないと、本当の買い物にはならない。' });
  }
  f.check([l1, l2], { fig: fig(4, r), desc: `どちらも 0 より大きい整数。2つの${w.sum}も、問題と合う`, why: fitMoney(`${w.nA}と${w.nB}`) });
  f.answer(`${w.A}1${w.uA} **${x.n} 円**、${w.B}1${w.uB} **${y.n} 円**`, {
    desc: `$x$ は${w.nA}、$y$ は${w.nB}。単位をつけて答える`,
    quiz: askAns(`${w.A}1${w.uA} ${x.n} 円、${w.B}1${w.uB} ${y.n} 円`, [
      x.n !== y.n && [`${w.A}1${w.uA} ${y.n} 円、${w.B}1${w.uB} ${x.n} 円`, '$x$ と $y$ が、それぞれ何を表していたか、はじめの行を見よう'],
      a > 1 && [`${w.A}1${w.uA} ${a * x.n} 円、${w.B}1${w.uB} ${y.n} 円`, `それは、${w.A} ${a} ${w.uA}分だよ。きかれているのは1${w.uA}分だね`],
      [`$x=${x.n}$、$y=${y.n}$`, '$x$、$y$ が何だったか、読む人には分からないよ。ことばと単位で答えよう'],
    ]),
  });
  const da = d - a,
    db = e - b;
  return f.done(`べつの見方：${w.t1}から${w.t2}へ、${[moved(da, w.A, w.uA, x.n), moved(db, w.B, w.uB, y.n)].filter(Boolean).join('。')}。${!da || !db ? '' : F === c ? 'ちょうど打ち消しあって、代金は同じ。' : `合わせて ${Math.abs(F - c)} 円${F > c ? '高く' : '安く'}なる。`}${c} 円と ${F} 円のちがいと合う。`);
}
/** 「りんごが 2 個ふえて、240 円高くなる」 */
const moved = (d: number, name: string, u: string, price: number): string => (d ? `${name}が ${Math.abs(d)} ${u}${d > 0 ? 'ふえて' : 'へって'}、${Math.abs(d) * price} 円${d > 0 ? '高く' : '安く'}なる` : '');
const SETF = (A: string): { name: string; ops: string; size: 's' | 'm' }[] =>
  [
    [`1回目の1つめの${A}`, 's'],
    [`1回目の2つめの${A}`, 's'],
    ['1回目の代金', 'm'],
    [`2回目の1つめの${A}`, 's'],
    [`2回目の2つめの${A}`, 's'],
    ['2回目の代金', 'm'],
  ].map(([name, size]) => ({ name, ops: '', size: size as 's' | 'm' }));
function readSet(v: Parameters<Word<SetP>['read']>[0], u: string, it: string): SetP {
  const n = SETF(u);
  const [a, b, c, d, e, f] = v.f.map((x, i) => rInt(x, n[i].name, i % 3 === 2 ? { min: 1, max: 999999 } : { min: 1, max: 99 }));
  if (a * e === b * d) throw new UserError(`${a}と${b}、${d}と${e}は、同じ割合の組なので、1つに決まりません。片方の${u}を変えてください`);
  return { a, b, c, d, e, f, it };
}
/** 2通りの個数の組。かけ算して消しやすい、小さい数にする */
const pairs = (t: Parameters<Word<SetP>['make']>[0]): [number, number, number, number] =>
  until(() => {
    const [a, b, d, e] = [t.ri(1, 6), t.ri(1, 6), t.ri(1, 6), t.ri(1, 6)];
    return a * e !== b * d && a + b > 2 && d + e > 2 && !(a === d && b === e) && a + b <= 9 && d + e <= 9 && ([a, b, d, e] as [number, number, number, number]);
  });

const SET: Record<string, { A: string; B: string; uA: string; uB: string; pa: [number, number]; pb: [number, number] }> = {
  fruit: { A: 'りんご', B: 'みかん', uA: '個', uB: '個', pa: [110, 200], pb: [40, 90] },
  note: { A: 'ノート', B: 'ペン', uA: '冊', uB: '本', pa: [120, 200], pb: [70, 150] },
  bread: { A: 'パン', B: 'ジュース', uA: '個', uB: '本', pa: [120, 220], pb: [90, 160] },
  cake: { A: 'ケーキ', B: 'プリン', uA: '個', uB: '個', pa: [300, 450], pb: [150, 250] },
};
export const set: Word<SetP> = {
  kind: {
    k: 'set',
    name: '2通りの買い方',
    group: '個数と代金',
    sub: '3個と4個で620円、5個と2個で…',
    form: '{a}を買う。\n1回目は {0} と {1} で {2} 円、\n2回目は {3} と {4} で {5} 円',
    f: SETF('個数'),
    o: [{ name: '品物', items: [{ v: 'fruit', t: 'りんごとみかん' }, { v: 'note', t: 'ノートとペン' }, { v: 'bread', t: 'パンとジュース' }, { v: 'cake', t: 'ケーキとプリン' }] }],
    ex: [vals('set', [3, 4, 680, 5, 2, 760], ['fruit']), vals('set', [2, 5, 800, 3, 1, 550], ['note']), vals('set', [1, 3, 950, 2, 1, 900], ['cake'])],
    note: '1個の値段を、それぞれ求める',
  },
  make: (t) => {
    const it = t.pick(Object.keys(SET)),
      I = SET[it],
      [a, b, d, e] = pairs(t),
      x = by(t, I.pa[0], I.pa[1], 10),
      y = by(t, I.pb[0], I.pb[1], 10);
    return vals('set', [a, b, a * x + b * y, d, e, d * x + e * y], [it]);
  },
  read: (v) => readSet(v, '個数', rOpt(v, 0, ['fruit', 'note', 'bread', 'cake'] as const)),
  text: (p) => `${SET[p.it].A}${p.a}と${SET[p.it].B}${p.b}で${p.c}円、${p.d}と${p.e}で${p.f}円`,
  ask: (p) => {
    const { A, B, uA, uB } = SET[p.it];
    return `${A} ${p.a} ${uA}と${B} ${p.b} ${uB}を買うと、代金は ${p.c} 円。${A} ${p.d} ${uA}と${B} ${p.e} ${uB}を買うと、代金は ${p.f} 円。${A}1${uA}と${B}1${uB}の値段は、それぞれ何円？`;
  },
  start: (p) => `${SET[p.it].A}と${SET[p.it].B}の、1つの値段を求める`,
  solve: (p) => {
    const { A, B, uA, uB } = SET[p.it];
    return solveSet(p, { A, B, uA, uB, num: uA === uB ? '個数' : '数', what: '値段', nA: `${A}1${uA}の値段`, nB: `${B}1${uB}の値段`, t1: '1つめの買い方', t2: '2つめの買い方', sum: '代金' });
  },
};

const FEE: Record<string, { place: string; what: string; pa: [number, number]; pb: [number, number] }> = {
  zoo: { place: '動物園', what: '入園料', pa: [400, 900], pb: [150, 350] },
  museum: { place: '博物館', what: '入館料', pa: [300, 800], pb: [100, 250] },
  bus: { place: '観光バス', what: '運賃', pa: [250, 600], pb: [100, 240] },
};
export const fee: Word<SetP> = {
  kind: {
    k: 'fee',
    name: '大人と子どもの入場料',
    group: '個数と代金',
    sub: '大人2人と子ども3人で…',
    form: '{a}は、\n大人 {0} 人と子ども {1} 人で {2} 円、\n大人 {3} 人と子ども {4} 人で {5} 円',
    f: SETF('人数').map((x) => ({ ...x, name: x.name.replace('1つめの人数', '大人の人数').replace('2つめの人数', '子どもの人数').replace('代金', '料金') })),
    o: [{ name: '場所', items: [{ v: 'zoo', t: '動物園の入園料' }, { v: 'museum', t: '博物館の入館料' }, { v: 'bus', t: '観光バスの運賃' }] }],
    ex: [vals('fee', [2, 3, 2100, 1, 5, 1750], ['zoo']), vals('fee', [3, 2, 1900, 2, 4, 1800], ['museum']), vals('fee', [1, 2, 700, 3, 1, 1350], ['bus'])],
    note: '大人1人・子ども1人の料金を求める',
  },
  make: (t) => {
    const it = t.pick(Object.keys(FEE)),
      I = FEE[it],
      [a, b, d, e] = pairs(t),
      x = by(t, I.pa[0], I.pa[1], 50),
      y = by(t, I.pb[0], I.pb[1], it === 'bus' ? 10 : 50);
    return vals('fee', [a, b, a * x + b * y, d, e, d * x + e * y], [it]);
  },
  read: (v) => readSet(v, '人数', rOpt(v, 0, ['zoo', 'museum', 'bus'] as const)),
  text: (p) => `大人${p.a}人子ども${p.b}人で${p.c}円、大人${p.d}人子ども${p.e}人で${p.f}円`,
  ask: (p) => `ある${FEE[p.it].place}の${FEE[p.it].what}は、大人 ${p.a} 人と子ども ${p.b} 人で ${p.c} 円、大人 ${p.d} 人と子ども ${p.e} 人で ${p.f} 円になる。大人1人、子ども1人の${FEE[p.it].what}は、それぞれ何円？`,
  start: (p) => `大人1人と子ども1人の${FEE[p.it].what}を求める`,
  solve: (p) => solveSet(p, { A: '大人', B: '子ども', uA: '人', uB: '人', num: '人数', what: FEE[p.it].what, nA: `大人1人の${FEE[p.it].what}`, nB: `子ども1人の${FEE[p.it].what}`, t1: '1つめの場合', t2: '2つめの場合', sum: '料金' }),
};

/* ---- swap：個数を反対にして買った ---- */

interface SwapP {
  a: number;
  b: number;
  T: number;
  D: number;
  up: boolean;
}
export const swap: Word<SwapP> = {
  kind: {
    k: 'swap',
    name: '個数を反対にして買った',
    group: '個数と代金',
    sub: '予定より60円高くなった',
    form: '1個 {0} 円のりんごと、\n1個 {1} 円のみかんを何個かずつ買うと、\n{2} 円になる予定だった。\n個数を反対にして買ったので、\n予定より {3} 円{a}なった',
    f: [
      { name: 'りんごの値段', ops: '', size: 'm' },
      { name: 'みかんの値段', ops: '', size: 'm' },
      { name: '予定の代金', ops: '', size: 'm' },
      { name: '代金のちがい', ops: '', size: 's' },
    ],
    o: [{ name: '高いか安いか', items: [{ v: 'down', t: '安く' }, { v: 'up', t: '高く' }] }],
    ex: [vals('swap', [120, 80, 1040, 80], ['down']), vals('swap', [150, 60, 1080, 360], ['up']), vals('swap', [140, 70, 1190, 280], ['down'])],
    note: '予定の、りんごとみかんの個数を求める',
  },
  make: (t) =>
    until(() => {
      /* 値段の比が小さい組にする。あとで両辺をわると 3x+2y のような小さい数になり、レベル1で解ける */
      const [a, b] = t.pick([[120, 80], [150, 100], [180, 120], [150, 50], [180, 60], [140, 70], [160, 80], [120, 60], [150, 90]] as const),
        x = t.ri(2, 9),
        y = t.ri(2, 9);
      if (x === y) return null;
      const T = a * x + b * y,
        U = b * x + a * y;
      return vals('swap', [a, b, T, Math.abs(U - T)], [U > T ? 'up' : 'down']);
    }),
  read: (v) => {
    const up = rOpt(v, 0, ['down', 'up'] as const) === 'up';
    const a = rInt(v.f[0], 'りんごの値段', { min: 1, max: 9999 }),
      b = rInt(v.f[1], 'みかんの値段', { min: 1, max: 9999 }),
      T = rInt(v.f[2], '予定の代金', { min: 1, max: 999999 }),
      D = rInt(v.f[3], '代金のちがい', { min: 1, max: 999999 });
    if (a === b) throw new UserError('2つの値段が同じだと、個数を反対にしても代金が変わりません。ちがう値段にしてください');
    if (!up && D >= T) throw new UserError('安くなった金額は、予定の代金より小さくしてください');
    return { a, b, T, D, up };
  },
  text: (p) => `${p.a}円と${p.b}円で${p.T}円の予定、個数を反対にして${p.D}円${p.up ? '高い' : '安い'}`,
  ask: (p) => `1個 ${p.a} 円のりんごと、1個 ${p.b} 円のみかんを何個かずつ買うと、代金は ${p.T} 円になる予定だった。ところが、りんごとみかんの個数を反対にして買ったので、代金は予定より ${p.D} 円${p.up ? '高く' : '安く'}なった。はじめに買う予定だった、りんごとみかんの個数は？`,
  start: () => '買う予定だった、りんごとみかんの個数を求める',
  solve(p) {
    const { a, b, T, D, up } = p,
      U = up ? T + D : T - D;
    const r = cramer(a, b, T, b, a, U)!,
      { x, y } = r,
      ok = isNat(x) && isNat(y);
    const f = new Flow(new Simul(`${lin(a, b)}=${T}`, `${lin(b, a)}=${U}`));
    const tab = new StepTable(
      'w',
      [
        ['', 'りんご', 'みかん', '代金'],
        ['1個の値段', `${a}`, `${b}`, null],
        ['予定の個数', { v: 'x', at: 1, pen: 'a' }, { v: 'y', at: 1, pen: 'c' }, null],
        ['予定の代金', { v: nx(a, 'x'), at: 2 }, { v: nx(b, 'y'), at: 2 }, `${T}`],
        ['じっさいの個数', { v: 'y', at: 3, pen: 'c' }, { v: 'x', at: 3, pen: 'a' }, null],
        ['じっさいの代金', { v: nx(a, 'y'), at: 5 }, { v: nx(b, 'x'), at: 5 }, { v: `${U}`, at: 4 }],
      ],
      { head: 'both', rowH: 28 },
    );
    const row = (i: number): string[] => [1, 2, 3].map((j) => `${i}-${j}`);
    const fig = (k: number, v: Kn = {}): Scene => {
      const X = v.x,
        Y = v.y;
      const set: Record<string, string> = {
        ...(X ? { '2-1': nd(X), '3-1': nd(qmul(Q(a), X)), '4-2': nd(X), '5-2': nd(qmul(Q(b), X)) } : {}),
        ...(Y ? { '2-2': nd(Y), '3-2': nd(qmul(Q(b), Y)), '4-1': nd(Y), '5-1': nd(qmul(Q(a), Y)) } : {}),
      };
      const h = k === 2 || v.on === 0 ? 3 : k === 5 || v.on === 1 ? 5 : 0;
      return sheet(`予定とじっさいの、個数と代金の表${k ? (X && Y ? `。予定は、りんご ${td(X)}個、みかん ${td(Y)}個` : '。予定は、りんご x 個、みかん y 個') : ''}`, [
        (yy) => tab.at(k > 5 ? 9 : k, { y: yy, set, ask: k === 0 ? ['2-1', '2-2'] : k === 2 ? ['4-1', '4-2'] : k === 3 ? ['5-3'] : false, ...(v.both ? { hot: [...row(3), ...row(5)] } : h ? { hot: row(h), signs: { row: h, v: ['+', '='] } } : {}) }),
      ]);
    };
    f.draw({ fig: fig(0), desc: '「予定」と「じっさい」を、表の上と下に分けて書く' });
    f.let('予定のりんごの個数', '個', '予定のみかんの個数', '個', {
      fig: fig(1),
      quiz: askXY('予定のりんごの個数 と 予定のみかんの個数', [
        ['予定のりんごの個数 と じっさいのりんごの個数', 'じっさいの個数は、予定を反対にしたもの。予定の2つが分かれば、出せるよ'],
        ['りんごの値段 と みかんの値段', '値段は、もう分かっているよ'],
        ['予定の代金 と じっさいの代金', 'どちらも、問題の数から分かるよ'],
      ]),
      why: why('じっさいの個数にも、文字が要るの？', 'いらない。じっさいの個数は、**予定の $x$ と $y$ を入れかえたもの**だから。', [{ lines: [name('じっさいのりんご', 'y'), name('じっさいのみかん', 'x')], note: 'りんごを $y$ 個、みかんを $x$ 個買ってしまった' }], '文字はできるだけ少なく。分からない数を、$x$、$y$ で表せないか考えよう。'),
    });
    f.eq(0, {
      fig: fig(2),
      label: '予定の式をつくる',
      desc: `予定では、りんごが $${nx(a, 'x')}$ 円、みかんが $${nx(b, 'y')}$ 円で、合わせて ${T} 円`,
      quiz: askE('「予定の代金」の行からできる式は？', `${lin(a, b)}=${T}`, [
        [`${lin(b, a)}=${T}`, 'それは、個数を反対にしたときの代金だよ'],
        [`${lin(a, b)}=${U}`, `${U} 円は、じっさいの代金だよ`],
        [`x+y=${T}`, '$x$ と $y$ は個数。代金にするには、値段をかけるよ'],
      ]),
      why: whyMul(a, { num: '個数', sum: 'りんごの代金', su: '円', u: '個', v: 'x', one: '1個の値段' }),
    });
    f.put([name('じっさいのりんご', 'y "個"'), name('じっさいのみかん', 'x "個"')], {
      label: '個数を反対にする',
      goal: 'じっさいに買った個数を、x、y で表す',
      desc: '反対にして買ったから、りんごが $y$ 個、みかんが $x$ 個',
      fig: fig(3),
      quiz: askT('じっさいに買ったりんごの個数は？', '$y$ 個', [
        ['$x$ 個', 'それは、予定の個数だよ。反対にして買ったんだよね'],
        ['$x+y$ 個', 'それは、りんごとみかんを合わせた個数だよ'],
      ]),
    });
    f.put(name('じっさいの代金', `${T}${up ? '+' : '-'}${D}=${U}`), {
      label: 'じっさいの代金を出す',
      goal: 'じっさいにはらった代金を求める',
      desc: `予定の ${T} 円より ${D} 円${up ? '高い' : '安い'}`,
      fig: fig(4),
      quiz: askE('じっさいの代金は、何円？', `${T}${up ? '+' : '-'}${D}`, [
        [`${T}${up ? '-' : '+'}${D}`, `予定より${up ? '高く' : '安く'}なったんだよね。ふえたのかな、へったのかな？`],
        [`${D}`, 'それは、代金のちがいだよ'],
      ]),
      why: why('なぜ、ちがいのままではだめなの？', '表の行を式にするには、右はしに**合計**が要るから。', [{ lines: ctr(`${T}${up ? '+' : '-'}${D}=${U}`), note: `予定の代金 ${T} 円を、${D} 円だけ${up ? 'ふやす' : 'へらす'}` }]),
    });
    f.eq(1, {
      fig: fig(5),
      label: 'じっさいの式をつくる',
      desc: `りんご $y$ 個で $${nx(a, 'y')}$ 円、みかん $x$ 個で $${nx(b, 'x')}$ 円。$x$ を先に書くと、①とならべやすい`,
      quiz: askE('「じっさいの代金」の行からできる式は？', `${lin(b, a)}=${U}`, [
        [`${lin(a, b)}=${U}`, 'それは、予定の個数のままだよ。りんごは $y$ 個だね'],
        [`${lin(b, a)}=${T}`, `${T} 円は、予定の代金だよ`],
        [`${lin(b, a)}=${D}`, `${D} 円は「ちがい」。右辺には、じっさいの代金を書くよ`],
      ]),
      why: why('なぜ、順番を変えて書いていいの？', 'たし算は、**順番を変えても、答えが同じ**だから。', [{ lines: ctr(`${nx(a, 'y')}+${nx(b, 'x')}=${lin(b, a)}`), note: '$x$ の項を上下でそろえると、あとの計算がしやすい' }]),
    });
    f.solve((v) => fig(6, v));
    const l1 = ctr(`${a}×${pd(x)}+${b}×${pd(y)}=${T}`),
      l2 = ctr(`${a}×${pd(y)}+${b}×${pd(x)}=${U}`);
    if (!ok) {
      f.check([l1, l2], { ok: false, fig: fig(6, r), desc: `計算は合っている。でも、りんご $${nd(x)}$ 個、みかん $${nd(y)}$ 個は、おかしい`, why: fitCount('買う個数') });
      return f.none(`この数だと、個数が${x.d !== 1 || y.d !== 1 ? '整数にならない' : '自然数にならない'}`, { desc: '式の解が、いつも答えになるとはかぎらない', check: `2つの代金をたすと $${T}+${U}=${T + U}$。これは、りんご1個とみかん1個の組（${a + b} 円）の何組分かになるはず。${(T + U) % (a + b) ? 'でも、わりきれない' : '組の数は合うけれど、ちがいのほうが合わない'}。` });
    }
    f.check([l1, l2], { fig: fig(6, r), desc: 'どちらも自然数。予定の代金も、じっさいの代金も、問題と合う', why: fitCount('買う個数') });
    f.answer(`りんご **${x.n} 個**、みかん **${y.n} 個**`, {
      desc: 'きかれているのは、予定の個数。$x$ と $y$ が、そのまま答えになる',
      quiz: askAns(`りんご ${x.n} 個、みかん ${y.n} 個`, [
        [`りんご ${y.n} 個、みかん ${x.n} 個`, 'それは、じっさいに買った個数だよ。きかれているのは予定のほうだね'],
        [`$x=${x.n}$、$y=${y.n}$`, 'ことばと単位をつけて答えよう'],
      ]),
    });
    const d = Math.abs(a - b);
    return f.done(`べつの見方：りんごをみかんに1個かえるごとに、代金は ${d} 円変わる。${D}÷${d}＝${D / d} だから、2つの個数の差は ${Math.abs(x.n - y.n)} 個。${Math.max(x.n, y.n)}−${Math.min(x.n, y.n)}＝${Math.abs(x.n - y.n)} と合う。`);
  },
};

/* ---- food：成分の割合 ---- */

interface FoodP {
  a: Rat;
  b: Rat;
  c: Rat;
  d: Rat;
  S: Rat;
  U: Rat;
  it: string;
}
const FOOD: Record<string, { K: string; p: string; q: string; ask: string; head: string }> = {
  food: { K: '食品', p: 'たんぱく質', q: '炭水化物', ask: '食べると', head: 'とる' },
  metal: { K: '合金', p: '銅', q: '亜鉛', ask: 'まぜると', head: '使う' },
};
export const food: Word<FoodP> = {
  kind: {
    k: 'food',
    name: '食品の成分・合金',
    group: '食塩水・成分',
    sub: '2種類の成分から、量を求める',
    form: '{a}。\nA 100 g の中に、{0} g と {1} g。\nB 100 g の中に、{2} g と {3} g。\nA と B を合わせて、\nちょうど {4} g と {5} g にする',
    f: ['A の1つめの成分', 'A の2つめの成分', 'B の1つめの成分', 'B の2つめの成分', '1つめの成分の合計', '2つめの成分の合計'].map((n) => ({ name: n, ops: '.', size: 's' as const })),
    o: [{ name: '何の問題か', items: [{ v: 'food', t: '食品のたんぱく質と炭水化物' }, { v: 'metal', t: '合金の銅と亜鉛' }] }],
    ex: [vals('food', [20, 50, 10, 60, 50, 195], ['food']), vals('food', [80, 20, 60, 40, 340, 160], ['metal']), vals('food', [12, 30, 8, 70, 40, 220], ['food'])],
    note: 'A と B の重さを、それぞれ求める',
  },
  make: (t) =>
    until(() => {
      const metal = t.chance(0.4);
      const a = metal ? t.pick([90, 80, 70]) : t.pick([10, 15, 20, 25, 30]),
        b = metal ? 100 - a : t.pick([20, 30, 40, 50]),
        c = metal ? t.pick([60, 50, 40]) : t.pick([5, 8, 10, 12, 15]),
        d = metal ? 100 - c : t.pick([30, 45, 50, 60, 70]);
      const x = t.ri(1, metal ? 8 : 6) * (metal ? 50 : 50),
        y = t.ri(1, metal ? 8 : 6) * 50;
      const S = (a * x + c * y) / 100,
        U = (b * x + d * y) / 100;
      return a * d !== b * c && a !== c && x !== y && S % 1 === 0 && U % 1 === 0 && vals('food', [a, b, c, d, S, U], [metal ? 'metal' : 'food']);
    }),
  read: (v) => {
    const it = rOpt(v, 0, ['food', 'metal'] as const);
    const [a, b, c, d] = v.f.slice(0, 4).map((x, i) => rNum(x, food.kind.f[i].name, { min: 0, max: 100, noFrac: true }));
    const [S, U] = v.f.slice(4).map((x, i) => rNum(x, food.kind.f[i + 4].name, { min: 0, max: 100000, noFrac: true }));
    if (num(a) + num(b) > 100 || num(c) + num(d) > 100) throw new UserError('100 g の中の2つの成分を合わせて、100 g より重くなっています。小さい数にしてください');
    if (!cramer(a, c, S, b, d, U) || !(a.n + b.n) || !(c.n + d.n) || !(a.n + c.n) || !(b.n + d.n)) throw new UserError('A と B の成分の割合が同じなので、重さが1つに決まりません。成分の数を変えてください');
    if (S.n === 0 || U.n === 0) throw new UserError('成分の合計は、0 より大きい数にしてください');
    return { a, b, c, d, S, U, it };
  },
  text: (p) => `100gに${td(p.a)}gと${td(p.b)}g、${td(p.c)}gと${td(p.d)}gの2つの${FOOD[p.it].K}`,
  ask: (p) => {
    const w = FOOD[p.it];
    return `${w.K} A は 100 g の中に、${w.p}が ${td(p.a)} g、${w.q}が ${td(p.b)} g 入っている。${w.K} B は 100 g の中に、${w.p}が ${td(p.c)} g、${w.q}が ${td(p.d)} g 入っている。A と B を合わせて、${w.p}をちょうど ${td(p.S)} g、${w.q}をちょうど ${td(p.U)} g にするには、A と B を、それぞれ何 g ${w.head === 'とる' ? '食べれば' : 'まぜれば'}よい？`;
  },
  start: (p) => `${FOOD[p.it].K} A と B の重さを求める`,
  solve(p) {
    const w = FOOD[p.it],
      { a, b, c, d, S, U } = p;
    const r = cramer(a, c, qmul(S, Q(100)), b, d, qmul(U, Q(100)))!,
      { x, y } = r;
    const f = new Flow(new Simul(`${lin(a, c)}=${nd(qmul(S, Q(100)))}`, `${lin(b, d)}=${nd(qmul(U, Q(100)))}`));
    const cellv = (q: Rat, v: string): string => (q.n ? pc(q, v) : '0');
    const tab = new StepTable(
      'w',
      [
        ['', '"A"', '"B"', '合計'],
        [`"重さ（g）"`, { v: 'x', at: 1 }, { v: 'y', at: 1 }, null],
        [`"${w.p}（g）"`, { v: cellv(a, 'x'), at: 2 }, { v: cellv(c, 'y'), at: 2 }, nd(S)],
        [`"${w.q}（g）"`, { v: cellv(b, 'x'), at: 4 }, { v: cellv(d, 'y'), at: 4 }, nd(U)],
      ],
      { head: 'both' },
    );
    /* 100 g の中身を、2色の帯で見せる */
    const pack = (yy: number, k: number): Block => {
      const els: El[] = [];
      ([['"A" 100 \'g\'', a, b, k ? 'a' : 'g'], ['"B" 100 \'g\'', c, d, k ? 'c' : 'g']] as const).forEach(([t, u, q, pen], i) => {
        const x0 = i * 170,
          W = 155;
        els.push(txt(`k${i}`, at(x0 + W / 2, yy + 8), t, { size: 13.5, bold: true, pen: pen as Pen, enter: 'none' }), boxAt(`k${i}b`, x0 + 1, yy + 18, W - 2, 22, { pen: 'g', w: 1.6, fill: 0.03 }));
        const wu = ((W - 2) * num(u)) / 100,
          wq = ((W - 2) * num(q)) / 100;
        if (wu) els.push(boxAt(`k${i}p`, x0 + 1, yy + 18, wu, 22, { pen: 'd', fill: 0.35, w: 1.4 }));
        if (wq) els.push(boxAt(`k${i}q`, x0 + 1 + wu, yy + 18, wq, 22, { pen: 'b', fill: 0.3, w: 1.4 }));
        els.push(txt(`k${i}pt`, at(x0 + 1, yy + 50), `"${w.p} "${nd(u)} 'g'`, { size: 11.5, pen: 'd', anchor: 'l', enter: 'none' }), txt(`k${i}qt`, at(x0 + W - 1, yy + 50), `"${w.q} "${nd(q)} 'g'`, { size: 11.5, pen: 'b', anchor: 'r', enter: 'none' }));
      });
      return { els, h: yy + 60 };
    };
    const row = (i: number): string[] => [1, 2, 3].map((j) => `${i}-${j}`);
    const fig = (k: number, v: Kn = {}): Scene => {
      const part = (q: Rat, z: Rat): string => nd(qdiv(qmul(q, z), Q(100)));
      const set: Record<string, string> = { ...(v.x ? { '1-1': nd(v.x), '2-1': part(a, v.x), '3-1': part(b, v.x) } : {}), ...(v.y ? { '1-2': nd(v.y), '2-2': part(c, v.y), '3-2': part(d, v.y) } : {}) };
      const h = k === 3 || v.on === 0 ? 2 : k === 5 || v.on === 1 ? 3 : 0;
      return sheet(`A と B の 100 g の中の成分の帯と、重さ・${w.p}・${w.q}の表${k ? (v.x && v.y ? `。A は ${td(v.x)} g、B は ${td(v.y)} g` : '。A は x g、B は y g') : ''}`, [
        (yy) => pack(yy, k),
        (yy) => tab.at(k === 3 ? 3 : k > 5 ? 9 : k, { y: yy, set, ask: k === 0 ? ['1-1', '1-2'] : k === 1 ? ['2-1', '2-2'] : k === 3 ? ['3-1', '3-2'] : false, ...(v.both ? { hot: [...row(2), ...row(3)] } : h ? { hot: row(h), signs: { row: h, v: ['+', '='] } } : {}) }),
      ], { gap: 6 });
    };
    f.draw({ fig: fig(0), desc: `100 g の中身を帯に、求めたい合計を表に書きこむ` });
    f.let(`A の重さ`, 'g', `B の重さ`, 'g', {
      fig: fig(1),
      quiz: askXY('A の重さ と B の重さ', [
        [`A の${w.p}の量 と B の${w.p}の量`, 'きかれているのは、A と B の重さだよ'],
        [`${w.p}の合計 と ${w.q}の合計`, 'どちらの合計も、問題に書いてあるよ'],
        [`A の重さ と A の${w.p}の量`, `A の重さが分かれば、${w.p}の量は計算できるよ`],
      ]),
      why: why('なぜ、重さを x、y とおくの？', `**きかれている数**を文字にすると、解いたあと、そのまま答えに使えるから。`, [{ text: `A の重さ $x$ g が決まれば、${w.p}の量も、${w.q}の量も、$x$ の式で書ける。` }]),
    });
    f.put([name(`A の${w.p}`, cellv(a, 'x')), name(`B の${w.p}`, cellv(c, 'y'))], {
      label: `${w.p}の量を表す`,
      goal: `${w.p}の量を、x、y の式で書く`,
      desc: `A は 100 g の中に ${td(a)} g だから、重さの $[${nd(a)}/100]$ が${w.p}`,
      fig: fig(2),
      quiz: a.n && num(a) !== 100 ? askE(`A $x$ g にふくまれる${w.p}は、何 g？`, pc(a, 'x'), [
        [nx(a, 'x'), `$x$ が 100 のとき、${td(a)} g になるかな？`],
        [pc(c, 'x'), `${td(c)} g は、B のほうの数だよ`],
        [`[100/${nd(a)}]x`, '$x$ が 100 のとき、いくつになるか、確かめてみよう'],
      ]) : [],
      why: why('なぜ、100 分のいくつをかけるの？', `100 g の中に ${td(a)} g なら、1 g の中には $[${nd(a)}/100]$ g。それが $x$ g 分ある。`, [{ lines: ctr(`[${nd(a)}/100]×x=${cellv(a, 'x')}`), note: `$x=200$ なら $${nd(qmul(a, Q(2)))}$ g。100 g の2倍で、${w.p}も2倍` }]),
    });
    /* 2つの量の和。0 g しか入っていないほうの項は、書かない */
    const Z = (m: Rat, n: Rat): string => (!m.n ? pc(n, 'y') : !n.n ? pc(m, 'x') : `${pc(m, 'x')}+${pc(n, 'y')}`);
    const sumLine = (m: Rat, n: Rat, T: Rat, tag: string): Line => (m.n && n.n ? cardEq(pc(m, 'x'), `+${pc(n, 'y')}`, nd(T), tag) : eq(m.n ? `&x{${pc(m, 'x')}}` : `&y{${pc(n, 'y')}}`, `&c{${nd(T)}}`, '=', { tag }));
    f.eq(0, {
      raw: sumLine(a, c, S, '①'),
      label: `${w.p}の式をつくる`,
      fig: fig(3),
      desc: `表の「${w.p}」の行を、横に見る。合わせて ${td(S)} g`,
      quiz: askE(`「${w.p}」の行からできる式は？`, `${Z(a, c)}=${nd(S)}`, [
        [`x+y=${nd(S)}`, `$x+y$ は、A と B の重さの合計だよ。${w.p}だけの重さではないね`],
        [`${Z(a, c)}=${nd(U)}`, `${td(U)} g は、${w.q}の合計だよ`],
        [`${lin(a, c)}=${nd(S)}`, `100 g の中に ${td(a)} g だから、100 分のいくつ、にしよう`],
      ]),
      why: why('等しい関係は、どこにある？', `A にふくまれる${w.p}と、B にふくまれる${w.p}を合わせると、**全体の${w.p}**になる。`, [{ text: `同じ種類の成分どうしをたす。${w.p}と${w.q}をまぜてたさないようにしよう。` }]),
    });
    f.put([name(`A の${w.q}`, cellv(b, 'x')), name(`B の${w.q}`, cellv(d, 'y'))], {
      label: `${w.q}の量を表す`,
      goal: `${w.q}の量も、x、y の式で書く`,
      desc: `${w.q}は、A に $[${nd(b)}/100]$、B に $[${nd(d)}/100]$ の割合で入っている`,
      fig: fig(4),
    });
    f.eq(1, {
      raw: sumLine(b, d, U, '②'),
      label: `${w.q}の式をつくる`,
      fig: fig(5),
      desc: `「${w.q}」の行も、横に見る。合わせて ${td(U)} g`,
      quiz: askE(`「${w.q}」の行からできる式は？`, `${Z(b, d)}=${nd(U)}`, [
        [`${Z(a, c)}=${nd(U)}`, `左辺が、${w.p}のままだよ`],
        [`${Z(d, b)}=${nd(U)}`, 'A の割合には $x$、B の割合には $y$ をかけるよ'],
        [`${Z(b, d)}=${nd(S)}`, `${td(S)} g は、${w.p}の合計だよ`],
      ]),
    });
    f.tidy({
      label: '両辺を100倍する',
      badge: '×100',
      goal: '分数をなくして、整数だけの式にする',
      desc: '①も②も、両辺に 100 をかける。分母の 100 が消える',
      fig: fig(6),
      quiz: askE('①の両辺を 100 倍すると？', `${lin(a, c)}=${nd(qmul(S, Q(100)))}`, [
        [`${lin(a, c)}=${nd(S)}`, '右辺にも、わすれずに 100 をかけよう'],
        [`${lin(qmul(a, Q(100)), qmul(c, Q(100)))}=${nd(qmul(S, Q(100)))}`, '分数に 100 をかけると、分母の 100 が消えるよ'],
      ]),
      why: why('なぜ、100 をかけていいの？', '等しいものに同じ数をかけても、**等しいまま**だから。', [{ lines: ctr(`[${nd(a)}/100]x×100=${nx(a, 'x')}`), note: '分母の 100 と、かけた 100 が約分される' }], '右辺にも 100 をかける。かけわすれが、いちばん多いまちがい。'),
    });
    f.solve((v) => fig(6, v));
    const part = (q: Rat, z: Rat): string => (nd(z).includes('[') ? `${nd(z)}×[${nd(q)}/100]` : nd(qdiv(qmul(q, z), Q(100))));
    const lines = [name(w.p, `${part(a, x)}+${part(c, y).startsWith('-') ? `(${part(c, y)})` : part(c, y)}=${nd(S)}`), name(w.q, `${part(b, x)}+${part(d, y).startsWith('-') ? `(${part(d, y)})` : part(d, y)}=${nd(U)}`)];
    if (!isPos(x) || !isPos(y)) {
      const z = isPos(x) ? 'B' : 'A',
        q = isPos(x) ? y : x;
      f.check(lines, { ok: false, fig: fig(6, r), desc: `計算は合っている。でも、${z} が $${nd(q)}$ g は、おかしい`, why: fitPos('重さ') });
      return f.none(`この数だと、${z} の重さが${q.n ? '負の数になる' : ' 0 g になってしまう'}`, { desc: `A と B の${w.K}だけでは、この割合にできない`, check: `合計の割合が、A の割合と B の割合の間に入っていないと、2つをまぜてつくることはできない。` });
    }
    f.check(lines, { fig: fig(6, r), desc: `どちらも 0 より大きい。${w.p}も${w.q}も、問題と合う`, why: fitPos('重さ') });
    f.answer(`A **${td(x)} g**${about(x, 'g')}、B **${td(y)} g**${about(y, 'g')}`, {
      desc: '$x$ は A の重さ、$y$ は B の重さ。単位の g をつけて答える',
      quiz: askAns(`A $${nd(x)}$ g、B $${nd(y)}$ g`, [
        nd(x) !== nd(y) && [`A $${nd(y)}$ g、B $${nd(x)}$ g`, '$x$ は、どちらの重さだったかな？'],
        [`A $${nd(qdiv(qmul(a, x), Q(100)))}$ g、B $${nd(qdiv(qmul(c, y), Q(100)))}$ g`, `それは、${w.p}の量だよ。きかれているのは、全体の重さだね`],
      ]),
    });
    return f.done(`2つの成分を合わせた量でも確かめる。A からは 100 g ごとに $${nd(num(a) + num(b))}$ g、B からは $${nd(num(c) + num(d))}$ g。合計は $${nd(S)}+${nd(U)}=${nd(num(S) + num(U))}$（g）で、$x$、$y$ から計算した量と合う。`);
  },
};
