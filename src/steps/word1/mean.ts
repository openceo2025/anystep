/* 平均の問題。「平均どうしをたして、2でわる」まちがいを、合計にもどって考えることで直す。
 *   avg 平均点（男子・女子・全体のうち、分からない1つ）   avgv 往復の平均の速さ */
import { Q, lcm, qabs, qadd, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { LinEq } from '../../kit/algebra.ts';
import { choose, why } from '../../kit/build.ts';
import { ctr, say } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { Story, asDecimal, askEq, askExp, askSame, name } from '../../kit/story.ts';
import { rInt, rNum, rOpt, vals } from '../../kit/vals.ts';
import { PW, Road, StepTable, at, bars, boxAt, sheet, wOf, type BarPart, type Block } from '../../figure/story.ts';
import { dotp, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { nMx } from '../../math/num.ts';
import { cx } from './rate.ts';
import { byM } from './speed.ts';
import { bothWays, byK, whyTime } from './speed2.ts';
import { about, bd, nd, num as val, td, nx, type Word } from './word.ts';

interface Spot {
  v: Rat;
  /** 線の上（または下）に書く文字。上から順に */
  t: readonly string[];
  pen?: Pen;
}
/** 数の線の上に、両はしの2つの数と、その間の数を置く図。
 *  両はしの文字は下、間の数の文字は上に出す（近くても重ならないように） */
function between(alt: string, a: Spot, b: Spot, up: Spot, down?: Spot): Scene {
  const lo = Math.min(val(a.v), val(b.v)),
    w = Math.max(val(a.v), val(b.v)) - lo || 1;
  const X = (q: Rat): number => 46 + ((val(q) - lo) / w) * (PW - 92);
  /* 分数の行は、たてに長いので、高くとる */
  const rowH = (v: string): number => (v.includes('[') ? 35 : 16),
    all = (p: Spot): number => p.t.reduce((s, v) => s + rowH(v), 0);
  return sheet(alt, [
    (y) => {
      const y0 = y + 8 + all(up);
      const els: El[] = [seg('bt-l', at(26, y0), at(PW - 26, y0), { pen: 'g', w: 3, o: 0.6, enter: 'none' })];
      const put = (id: string, p: Spot, top: number): void => {
        els.push(dotp(`bt-${id}`, at(X(p.v), y0), { r: 5, pen: p.pen ?? 'k', enter: 'none' }));
        let c = top;
        p.t.forEach((v, i) => {
          const w = wOf(v, 13.5) / 2;
          els.push(txt(`bt-${id}${i}`, at(Math.min(PW - w, Math.max(w, X(p.v))), c + rowH(v) / 2), v, { size: 13.5, bold: i === 0, ...(p.pen ? { pen: p.pen } : {}), enter: 'none' }));
          c += rowH(v);
        });
      };
      put('a', a, y0 + 9);
      put('b', b, y0 + 9);
      if (down) put('d', down, y0 + 9);
      put('u', up, y0 - 8 - all(up));
      return { els, h: y0 + 10 + Math.max(all(a), all(b), down ? all(down) : 0) };
    },
  ]);
}

/* ---- avg：平均点 ---- */

/** 3人の点数のでこぼこを、同じ高さにならす図。k は、動かしおわった部分の数 */
function level(k: 0 | 1 | 2): Scene {
  return sheet(k === 2 ? '3人の点数をならすと、みんな70点になる図' : '50点、60点、100点の3人の点数を、たての長さで表した図', [
    (y) => {
      const w = 58,
        base = y + 118,
        X = (i: number): number => PW / 2 - 119 + i * 90;
      const col = (i: number, h: number): El => boxAt(`lv-${i}`, X(i), base - h, w, h, { pen: 'c', fill: 0.22, enter: 'none' });
      const tops = [k >= 2 ? 70 : 50, k >= 1 ? 70 : 60, k === 0 ? 100 : k === 1 ? 90 : 70];
      return {
        els: [
          col(0, 50),
          col(1, 60),
          col(2, 70),
          /* だいだいの部分が、低い人の上へうつる */
          boxAt('lv-m1', X(k >= 1 ? 1 : 2), k >= 1 ? base - 70 : base - 100, w, 10, { pen: 'b', fill: 0.5, enter: 'none' }),
          boxAt('lv-m0', X(k >= 2 ? 0 : 2), k >= 2 ? base - 70 : base - 90, w, 20, { pen: 'b', fill: 0.5, enter: 'none' }),
          ...tops.map((v, i) => txt(`lv-t${i}`, at(X(i) + w / 2, base - v - 10), `${v}点`, { size: 13.5, bold: true, enter: 'none' })),
        ],
        h: base + 2,
      };
    },
  ]);
}
/** 1人が100点、9人が50点のときの、10本の棒。平均は55点で、75点ではない */
const ten = (): Scene =>
  sheet('1人が100点、9人が50点のときの図。平均は55点', [
    (y) => {
      const base = y + 100,
        k = 0.92;
      const line = (id: string, v: number, t: string, pen: Pen): El[] => [seg(`tn-${id}`, at(0, base - v * k), at(238, base - v * k), { pen, w: 2, dash: true, enter: 'none' }), txt(`tn-${id}t`, at(243, base - v * k), t, { size: 12.5, anchor: 'l', bold: true, pen, enter: 'none' })];
      return {
        els: [...Array.from({ length: 10 }, (_, i) => boxAt(`tn-${i}`, 3 + i * 23.5, base - (i ? 50 : 100) * k, 18, (i ? 50 : 100) * k, { pen: 'c', fill: 0.25, enter: 'none' })), ...line('a', 55, '平均 55点', 'b'), ...line('b', 75, '75点ではない', 'e')],
        h: base + 2,
      };
    },
  ]);

interface Avg {
  n1: number;
  m1: Rat;
  /** 2つめの人数と平均点。know が all なら全体の、girl なら女子の */
  n2: number;
  m2: Rat;
  know: 'all' | 'girl';
}
export const avg: Word<Avg> = {
  kind: {
    k: 'avg',
    name: '平均点',
    group: '平均・仕事の量',
    sub: '男子・女子・全体の平均点',
    form: '100点満点のテストをした。\n男子 {0} 人の平均点は {1} 点。\n{a} {2} 人の\n平均点は {3} 点。\nもう1つの平均点は？',
    f: [
      { name: '男子の人数', ops: '', size: 's' },
      { name: '男子の平均点', ops: '.', size: 's' },
      { name: '2つめの人数', ops: '', size: 's' },
      { name: '2つめの平均点', ops: '.', size: 's' },
    ],
    o: [{ name: '2つめの平均点', items: [{ v: 'all', t: '全体' }, { v: 'girl', t: '女子' }] }],
    ex: [vals('avg', [20, 65, 50, 68], ['all']), vals('avg', [20, 65, 40, 68], ['all']), vals('avg', [15, 72, 10, 62], ['girl'])],
    note: '「全体」をえらぶと女子の平均点を、「女子」をえらぶと全体の平均点を求める',
  },
  make: (t) =>
    until(() => {
      const n1 = t.ri(10, 24),
        n2 = t.ri(10, 24),
        m1 = t.ri(52, 80),
        m2 = t.ri(52, 84),
        N = n1 + n2,
        S = n1 * m1 + n2 * m2;
      /* 人数がちがう問題にする。同じだと「たして2でわる」でも合ってしまい、大事な所に気づけない */
      if (n1 === n2 || Math.abs(m1 - m2) < 3 || Math.abs(m1 - m2) > 15 || S % N) return null;
      return t.chance(0.6) ? vals('avg', [n1, m1, N, S / N], ['all']) : vals('avg', [n1, m1, n2, m2], ['girl']);
    }),
  read: (v) => {
    const know = rOpt(v, 0, ['all', 'girl'] as const),
      w = know === 'all' ? '全体' : '女子';
    const n1 = rInt(v.f[0], '男子の人数', { min: 1, max: 100000 }),
      m1 = rNum(v.f[1], '男子の平均点', { min: 0, max: 100, noFrac: true }),
      n2 = rInt(v.f[2], `${w}の人数`, { min: 1, max: 100000 }),
      m2 = rNum(v.f[3], `${w}の平均点`, { min: 0, max: 100, noFrac: true });
    if (know === 'all' && n2 <= n1) throw new UserError('全体の人数は、男子の人数より多くしてください');
    return { n1, m1, n2, m2, know };
  },
  text: (p) => `男子${p.n1}人の平均${td(p.m1)}点、${p.know === 'all' ? '全体' : '女子'}${p.n2}人の平均${td(p.m2)}点`,
  ask: ({ n1, m1, n2, m2, know }) => `100 点満点のテストをした。男子 $${n1}$ 人の平均点は $${nd(m1)}$ 点、${know === 'all' ? '全体' : '女子'} $${n2}$ 人の平均点は $${nd(m2)}$ 点だった。${know === 'all' ? '女子' : '全体'}の平均点は何点？`,
  start: (p) => `${p.know === 'all' ? '女子' : '全体'}の平均点を求める`,
  solve({ n1, m1, n2, m2, know }) {
    const s = new Story();
    const all = know === 'all',
      girls = all ? n2 - n1 : n2,
      N = n1 + girls,
      who = all ? '女子' : '全体';
    /* x にかける人数と、合計点の式 */
    const cnt = all ? girls : N,
      ex = cx(Q(cnt));
    const S1 = qmul(m1, Q(n1));
    const x = all ? qdiv(qsub(qmul(m2, Q(N)), S1), Q(girls)) : qdiv(qadd(S1, qmul(m2, Q(girls))), Q(N));
    const mg = all ? x : m2,
      mA = all ? m2 : x,
      S2 = qmul(mg, Q(girls)),
      SA = qmul(mA, Q(N));
    const good = x.n >= 0 && val(x) <= 100;
    const [t2, tA] = all ? [ex, nd(SA)] : [nd(S2), ex];
    const T = new StepTable(
      'w',
      [
        ['', { v: '男子', pen: 'c' }, { v: '女子', pen: 'd' }, '全体'],
        ['人数（人）', String(n1), all ? { v: String(girls), at: 2 } : String(girls), all ? String(N) : { v: String(N), at: 2 }],
        ['平均点（点）', nd(m1), all ? { v: 'x', at: 1 } : nd(m2), all ? nd(m2) : { v: 'x', at: 1 }],
        ['合計点（点）', { v: nd(S1), at: 3 }, { v: t2, at: 4 }, { v: tA, at: 5 }],
      ],
      { head: 'both', size: 13.5, rowH: 25 },
    );
    /* 帯の長さは合計点。あり得ない点数になるときは、人数の割合で代わりにかく */
    const real = good && val(S1) + val(S2) > 0,
      [l1, l2] = real ? [val(S1), val(S2)] : [n1, girls];
    /** n：0 はじめ、1 x、2 人数、3 男子の合計、4 女子の合計、5 全体の合計、6 方程式、7 数を入れた */
    const band = (n: number, y: number): Block => {
      const mean = (q: Rat): string => `平均 ${nd(q)}点`,
        mx = n ? '平均 #a{x}点' : '平均 ？点',
        sum = (q: string): string => `合計 ${q}点`;
      const hot = (k: number): Partial<BarPart> => (n === k ? { hot: true } : {});
      return bars(
        'm',
        [
          {
            parts: [
              { n: l1, v: n >= 3 ? sum(nd(S1)) : mean(m1), pen: 'c', ...hot(3) },
              { n: l2, v: n === 7 ? sum(nd(S2)) : n >= 4 ? sum(t2) : all ? mx : mean(m2), pen: 'd', ...hot(4) },
            ],
            up: [
              { of: [0, 0], v: `男子 ${n1}人`, pen: 'c' },
              { of: [1, 1], v: `女子 ${all && n < 2 ? '？' : girls}人`, pen: 'd' },
            ],
          },
          { parts: [{ n: l1 + l2, v: n === 7 ? sum(nd(SA)) : n >= 5 ? sum(tA) : all ? mean(m2) : mx, pen: 'g', ...hot(5) }], down: [{ of: [0, 0], v: `全体 ${!all && n < 2 ? '？' : N}人` }] },
        ],
        { y, size: 13.5, gap: 5 },
      );
    };
    const last = { hot: ['3-1', '3-2', '3-3'], signs: { row: 3, v: ['+', '='] } };
    const fig = (n: number): Scene =>
      sheet(`男子と女子の合計点を、帯の長さで表した図と表${['', `。${who}の平均点を x点とする`, `。男子${n1}人、女子${girls}人、全体${N}人`, '。男子の合計点を表した', '。女子の合計点を表した', '。全体の合計点を表した', '。男子と女子の合計点をたすと、全体の合計点', `。${who}の平均点は${td(x)}点`][n]}`, [
        (y) => band(n, y),
        (y) => (n === 7 ? T.at(9, { y, set: all ? { '2-2': nd(x), '3-2': nd(S2) } : { '2-3': nd(x), '3-3': nd(SA) }, ...last }) : n === 6 ? T.at(9, { y, ...last }) : T.at(n, { y, ask: n > 0 })),
      ], { gap: 5 });

    s.draw(fig(0), { desc: `帯の長さは、点数の合計。${who}の平均点だけが、まだ分からない` });
    s.let(`${who}の平均点`, '点', {
      fig: fig(1),
      ng: [
        ['男子の平均点', `$${nd(m1)}$ 点と、もう分かっているよ`],
        all ? ['全体の平均点', `$${nd(m2)}$ 点と、もう分かっているよ`] : ['女子の平均点', `$${nd(m2)}$ 点と、もう分かっているよ`],
        all ? ['女子の人数', '全体の人数と男子の人数から、計算で出せるよ'] : ['全体の人数', '男子と女子の人数から、計算で出せるよ'],
      ],
    });
    s.put(all ? name('女子の人数', `${N}-${n1}=${girls}`) : name('全体の人数', `${n1}+${girls}=${N}`), {
      label: all ? '女子の人数を出す' : '全体の人数を出す',
      goal: `合計点を出すために、${who}の人数を求める`,
      desc: all ? `全体の $${N}$ 人から、男子の $${n1}$ 人をひく` : `男子の $${n1}$ 人と、女子の $${girls}$ 人をたす`,
      fig: fig(2),
      quiz: all
        ? choose('女子の人数は、どれ？', `$${N}-${n1}=${girls}$（人）`, [
            [`$${N}+${n1}=${N + n1}$（人）`, `$${N}$ 人の中に、男子も入っているよ`],
            [`$${N}$ 人`, 'それは、男子と女子を合わせた人数だよ'],
            girls !== n1 && [`$${n1}$ 人`, '男子と女子が、同じ人数とはかぎらないよ'],
          ])
        : choose('全体の人数は、どれ？', `$${n1}+${girls}=${N}$（人）`, [
            n1 !== girls && [`$${Math.max(n1, girls)}-${Math.min(n1, girls)}=${Math.abs(n1 - girls)}$（人）`, '全体は、男子と女子を合わせた人数だよ'],
            [`$${girls}$ 人`, 'それは、女子だけの人数だよ'],
          ]),
    });
    const line1 = name('男子の合計点', `${nd(m1)}×${n1}=${nd(S1)}`),
      line2 = name('女子の合計点', all ? (girls === 1 ? 'x' : `x×${girls}=${ex}`) : `${nd(m2)}×${girls}=${nd(S2)}`),
      line3 = name('全体の合計点', all ? `${nd(m2)}×${N}=${nd(SA)}` : `x×${N}=${ex}`);
    s.b.group({
      label: '合計点を表す',
      goal: '平均点を、合計点に直す',
      desc: `男子は $${nd(S1)}$ 点、女子は $${t2}$ 点、全体は $${tA}$ 点`,
      quiz: askExp(`${who}の合計点は、どれ？`, ex, [
        [`x+${cnt}`, '合計点 ＝ 平均点 × 人数。たし算ではないよ'],
        [`[x/${cnt}]`, '人数でわると、平均点になる。合計点は、かけ算だよ'],
        [`${all ? N : girls}x`, `$${all ? N : girls}$ 人は、${all ? '全体' : '女子だけ'}の人数だよ`],
      ]),
    });
    s.b.step(line1, {
      label: '男子の合計点を表す',
      desc: `平均 $${nd(m1)}$ 点の人が、$${n1}$ 人いると考える`,
      fig: fig(3),
      why: why('合計点は、なぜ「平均点 × 人数」なの？', '平均点は、でこぼこを**ならして、全員を同じ点にした**ときの点だから。', [{ play: [level(0), level(1), level(2)], note: '高い所を低い所へうつすと、3人とも 70 点。合計は $70×3=210$（点）' }, { lines: ctr('50+60+100=210'), note: 'ならす前の合計と、同じになる' }], 'ならしても、**合計は変わらない**。だから、合計点は、かけ算で出せる。'),
    });
    s.b.step([name('男子の合計点', nd(S1)), line2], { label: '女子の合計点を表す', desc: all ? `平均 $x$ 点の人が、$${girls}$ 人` : `平均 $${nd(m2)}$ 点の人が、$${girls}$ 人`, fig: fig(4) });
    s.b.step([name('女子の合計点', t2), line3], { label: '全体の合計点を表す', desc: all ? `平均 $${nd(m2)}$ 点の人が、$${N}$ 人` : `平均 $x$ 点の人が、$${N}$ 人`, fig: fig(5) });

    const E = all ? new LinEq(`${nd(S1)}+${ex}`, nd(SA)) : new LinEq(ex, `${nd(S1)}+${nd(S2)}`);
    const half = qdiv(qadd(m1, m2), Q(2));
    s.equate(E.line(), {
      same: '合計点',
      desc: '男子の合計点と、女子の合計点をたすと、全体の合計点になる',
      fig: fig(6),
      quiz: [
        ...askSame('男子と女子の合計点をたした数と、全体の合計点', [
          ['男子と女子の平均点をたした数と、全体の平均点', '平均点は、たしても全体の平均点にはならないよ'],
          ['男子の合計点と、女子の合計点', '同じだとは、書いていないよ'],
        ]),
        ...askEq(E.text(), [
          all ? [`[${nd(m1)}+x/2]=${nd(m2)}`, '平均点をたして 2 でわれるのは、人数が同じときだけだよ'] : [`x=[${nd(m1)}+${nd(m2)}/2]`, '平均点をたして 2 でわれるのは、人数が同じときだけだよ'],
          all ? [`${nd(S1)}+${ex}=${nd(m2)}`, '右辺が、平均点のままだよ。合計点にそろえよう'] : [`${ex}=${nd(m1)}+${nd(m2)}`, '右辺が、平均点のままだよ。合計点にそろえよう'],
          all ? [`${nd(m1)}+x=${nd(m2)}`, '平均点どうしは、たせないよ。合計点に直そう'] : [`x=${nd(S1)}+${nd(S2)}`, `左辺は平均点、右辺は合計点。そろえよう`],
        ]),
      ],
      why: why('平均点をたして、2でわってはだめ？', n1 === girls ? '人数が同じなら、それでもよい。でも、人数がちがうと使えない。**人数の多いほう**に近づくから。' : 'だめ。人数がちがうと、全体の平均点は、**人数の多いほう**に近づくから。', [{ fig: ten(), note: '1人が 100 点、9人が 50 点なら、全体の平均は 55 点' }, { lines: ctr('(100+50×9)÷10=55'), note: 'たして2でわった $75$ 点には、ならない' }], '平均どうしは、たさない。**合計にもどして**から、たすよ。'),
    });
    s.solve(E);

    if (!good) {
      s.check(name(`${who}の平均点`, nd(x)), {
        ok: false,
        desc: x.n < 0 ? '平均点が、負の数になってしまう' : '100 点満点なのに、100 点をこえてしまう',
        why: why('方程式が解けたのに、なぜ確かめるの？', '方程式に書いたのは、数の関係だけ。**100 点満点**という決まりは、書かれていない。', [{ text: '平均点は、0 点から 100 点までの数でないとおかしい。' }]),
      });
      const edge = x.n < 0 ? 0 : 100;
      return s.none('この数だと、あり得ない平均点になる', {
        desc: '平均点か人数の数を、見直そう',
        check: `女子が全員 $${edge}$ 点だったとしても、全体の平均点は $${nd(qdiv(qadd(S1, Q(edge * girls)), Q(N)))}$ 点。$${nd(m2)}$ 点には、ならない。`,
      });
    }
    const [lo, hi] = val(m1) <= val(mg) ? [m1, mg] : [mg, m1],
      flat = qsub(lo, hi).n === 0;
    s.check(all ? name('全体の平均点', `(${nd(S1)}+${nd(S2)})÷${N}=${nd(mA)}`) : [name('2つの合計点の和', `${nd(S1)}+${nd(S2)}=${nd(SA)}`), name('全体の合計点', `${nd(x)}×${N}=${nd(SA)}`)], {
      desc: flat ? `${asDecimal(x)}男子も女子も同じ平均点なので、全体も同じになる` : `${asDecimal(x)}全体の $${nd(mA)}$ 点は、$${nd(lo)}$ 点と $${nd(hi)}$ 点の間にある`,
      fig: fig(7),
      ...(flat
        ? { why: why('答えが合いそうか、どう見当をつけるの？', '全体の平均点は、かならず**男子の平均点と女子の平均点の間**になる。', [{ text: `男子も女子も $${nd(mA)}$ 点なら、全体も $${nd(mA)}$ 点。人数がちがっても、変わらない。` }]) }
        : {
            why: why('答えが合いそうか、どう見当をつけるの？', '全体の平均点は、かならず**男子の平均点と女子の平均点の間**になる。', [{ fig: between(`男子${td(m1)}点と女子${td(mg)}点の間に、全体の${td(mA)}点がある図`, { v: m1, t: ['男子', `${nd(m1)}点`, `${n1}人`], pen: 'c' }, { v: mg, t: ['女子', `${nd(mg)}点`, `${girls}人`], pen: 'd' }, { v: mA, t: ['全体', `${nd(mA)}点`], pen: 'b' }), note: n1 === girls ? '人数が同じなので、ちょうどまん中' : `人数の多い${n1 > girls ? '男子' : '女子'}のほうに近い` }], '間に入っていなければ、どこかでまちがえている。計算を見直そう。'),
          }),
    });
    s.answer(`${who}の平均点は **${bd(x)} 点**${about(x, '点')}`, {
      desc: `$x$ は、${who}の平均点だった`,
      quiz: choose('きかれたことに、どう答える？', `$${nd(x)}$ 点`, [
        [`$${nd(all ? S2 : SA)}$ 点`, `それは、${who}の合計点だよ`],
        !all && nd(half) !== nd(x) && [`$${nd(half)}$ 点`, 'それは、平均点をたして 2 でわった数だよ'],
        [`$${nd(x)}$ 人`, '$x$ は平均点。単位は「点」だよ'],
      ]),
    });
    /* 差だけで考える確かめ方 */
    const d1 = qsub(m1, mA),
      gap = qabs(qmul(d1, Q(n1)));
    const e = qsub(m2, m1);
    const other = all
      ? d1.n === 0
        ? '男子の平均点と全体の平均点が同じなので、女子の平均点も同じ。'
        : `男子は全体の平均点より $${nd(qabs(d1))}$ 点${d1.n < 0 ? '低い' : '高い'}ので、$${n1}$ 人で $${nd(gap)}$ 点${d1.n < 0 ? '足りない' : '多い'}。女子 $${girls}$ 人で同じに分けると、1人 $${nd(qdiv(gap, Q(girls)))}$ 点。$${nd(m2)}${d1.n < 0 ? '+' : '-'}${nd(qdiv(gap, Q(girls)))}=${nd(x)}$ 点。`
      : e.n === 0
        ? '男子と女子の平均点が同じなので、全体の平均点も同じ。'
        : `全員が男子と同じ $${nd(m1)}$ 点だとすると、女子は1人 $${nd(qabs(e))}$ 点${e.n > 0 ? '多い' : '少ない'}ので、$${girls}$ 人で $${nd(qabs(qmul(e, Q(girls))))}$ 点${e.n > 0 ? '多い' : '少ない'}。$${N}$ 人で同じに分けると $${nd(qdiv(qabs(qmul(e, Q(girls))), Q(N)))}$ 点なので、$${nd(m1)}${e.n > 0 ? '+' : '-'}${nd(qdiv(qabs(qmul(e, Q(girls))), Q(N)))}=${nd(x)}$ 点。`;
    return s.done({ check: `べつの考え方：${other}` });
  },
};

/* ---- avgv：往復の平均の速さ ---- */

interface AvgV {
  v1: number;
  v2: number;
  /** 片道の道のり。書いていなければ null */
  D: Rat | null;
  su: 'm' | 'km';
}
/** 道のりが書いていないときに使う数。どちらの速さでもわりきれて、ありそうな長さにする */
function easyD(a: number, b: number, su: 'm' | 'km'): number {
  const l = lcm(a, b);
  if (su === 'km') return l;
  for (let k = 1; k <= 30; k++) if (l * k >= 600 && (l * k) % 100 === 0) return l * k;
  return l;
}
export const avgv: Word<AvgV> = {
  kind: {
    k: 'avgv',
    name: '往復の平均の速さ',
    group: '速さ・時間・道のり',
    sub: '行きと帰りで速さがちがう',
    form: '同じ道を往復する。\n速さは{a}で、\n行きは {0}、帰りは {1}。\n片道の道のりは {2}\n往復の平均の速さは？',
    f: [
      { name: '行きの速さ', ops: '', size: 's' },
      { name: '帰りの速さ', ops: '', size: 's' },
      { name: '片道の道のり', ops: '.', size: 's' },
    ],
    o: [{ name: '速さの単位', items: [{ v: 'm', t: '分速 m' }, { v: 'km', t: '時速 km' }] }],
    ex: [vals('avgv', [4, 6, ''], ['km']), vals('avgv', [60, 90, 900], ['m']), vals('avgv', [40, 60, ''], ['km'])],
    note: '片道の道のりは、空けておいてもよい（m か km の、速さと同じ単位で入れる）',
  },
  make: (t) =>
    until(() => {
      const km = t.chance(0.62);
      const [p, q, D] = km
        ? t.pick([[4, 6, 12], [3, 6, 6], [4, 12, 12], [6, 12, 12], [10, 15, 30], [12, 20, 60], [30, 60, 60], [40, 60, 120], [30, 45, 90], [12, 18, 36], [6, 9, 18]])
        : t.pick([[60, 90, 900], [50, 75, 600], [60, 120, 1200], [80, 120, 1200], [70, 105, 1050], [100, 150, 1500], [60, 100, 1500], [75, 150, 1500], [90, 180, 1800]]);
      const flip = t.chance(0.5);
      return vals('avgv', [flip ? q : p, flip ? p : q, t.chance(0.6) ? '' : D], [km ? 'km' : 'm']);
    }),
  read: (v) => {
    const su = rOpt(v, 0, ['m', 'km'] as const);
    const v1 = rInt(v.f[0], '行きの速さ', { min: 1, max: 10000 }),
      v2 = rInt(v.f[1], '帰りの速さ', { min: 1, max: 10000 }),
      D = v.f[2].length ? rNum(v.f[2], '片道の道のり', { pos: true, max: 1000000, noFrac: true }) : null;
    if (v1 === v2) throw new UserError('行きと帰りの速さが同じなら、平均の速さも同じです。ちがう速さにしてください');
    return { v1, v2, D, su };
  },
  text: (p) => `行き${p.su === 'm' ? '分' : '時'}速${p.v1}${p.su}・帰り${p.su === 'm' ? '分' : '時'}速${p.v2}${p.su}の、往復の平均の速さ`,
  ask: ({ v1, v2, D, su }) => {
    const V = su === 'm' ? '分速' : '時速',
      far = su === 'km' && Math.max(v1, v2) >= 25 ? '海' : '学校';
    return `${D ? `家から${far}までの $${nd(D)}$ ${su} を` : `家と${far}の間を`}、行きは${V} $${v1}$ ${su}、帰りは${V} $${v2}$ ${su} で往復した。往復の平均の速さは、${V}何 ${su}？`;
  },
  start: () => '往復を通した、平均の速さを求める',
  solve({ v1, v2, D, su }) {
    const s = new Story();
    const V = su === 'm' ? '分速' : '時速',
      TU = su === 'm' ? '分' : '時間',
      far = su === 'km' && Math.max(v1, v2) >= 25 ? '海' : '学校';
    const free = D === null,
      d = D ?? Q(easyD(v1, v2, su)),
      g = free ? 1 : 0;
    const t1 = qdiv(d, Q(v1)),
      t2 = qdiv(d, Q(v2)),
      T = qadd(t1, t2),
      W = qmul(d, Q(2)),
      x = qdiv(W, T),
      half = qdiv(Q(v1 + v2), Q(2));
    /* 片方だけが分数だと見くらべにくいので、どれかが割り切れなければ、ぜんぶ分数で書く */
    const frac = [t1, t2, T].some((q) => nd(q).includes('[')),
      tf = (q: Rat): string => (frac ? nMx(q) : nd(q));
    const ex = T.n === T.d ? 'x' : nx(tf(T));
    const slow = v1 < v2 ? '行き' : '帰り';
    const R = new Road('r', { len: 100, places: [{ name: '家', icon: 'house' }, { name: far, icon: far === '海' ? 'flag' : 'bldg' }] });
    /* 表の、開く順番。道のりが書いてあれば、「道のりをきめる」手が無いので、1つずつ早くなる */
    const [A, B, C] = [2 + g, 3 + g, 4 + g];
    const T4 = new StepTable(
      'w',
      [
        ['', { v: '行き', pen: 'c' }, { v: '帰り', pen: 'd' }, '往復'],
        [`"道のり（${su}）"`, free ? { v: nd(d), at: 2 } : nd(d), free ? { v: nd(d), at: 2 } : nd(d), { v: nd(W), at: C }],
        [`時間（${TU}）`, { v: tf(t1), at: A }, { v: tf(t2), at: B }, { v: tf(T), at: C }],
        [`"${V}（${su}）"`, String(v1), String(v2), { v: 'x', at: 1 }],
      ],
      { head: 'both', size: 13.5, rowH: 25 },
    );
    /** n：0 はじめ、1 x、（2 道のり）、A 行きの時間、B 帰りの時間、C 合計、C+1 方程式、C+2 数を入れた */
    const fig = (n: number, w?: [number, boolean]): Scene => {
      const [where, back] = w ?? (n < A ? [0, false] : n === A ? [100, false] : [0, true]);
      const hot = { hot: ['1-3', '2-3', '3-3'] };
      return sheet(`家から${far}まで、行きは${V}${v1}${su}、帰りは${V}${v2}${su}で往復する図と表${n > C + 1 ? `。平均の速さは${V}${td(x)}${su}` : n > C ? '。往復の道のりは、平均の速さと時間の積' : n === C ? '。道のりと時間の合計を出した' : ''}`, [
        () => bothWays(R, { v1, v2, su }, where, back, n >= A, n >= B),
        (y) => (n > C + 1 ? T4.at(9, { y, set: { '3-3': nd(x) }, ...hot }) : n > C ? T4.at(9, { y, ...hot }) : T4.at(n, { y, ask: n > 0 })),
      ]);
    };
    /** なぜ？の動く図。上は本当の進み方、下はずっと同じ速さ。tm は出発してからの時間 */
    const pair = (tm: number): Scene => {
      const P = new Road('q', { len: 100, lanes: 2, places: [{ name: '家', icon: 'house' }, { name: far, icon: far === '海' ? 'flag' : 'bldg' }] });
      const [a, b, all] = [val(t1), val(t2), val(T)];
      const by = su === 'm' ? byM : byK;
      const up = tm <= a ? (100 * tm) / a : 100 - (100 * (tm - a)) / b,
        lo = 100 - 100 * Math.abs(1 - (2 * tm) / all);
      return sheet(tm >= all - 1e-9 ? '2人が同時に家に帰ってきた図' : '行きと帰りで速さがちがう人と、ずっと同じ速さの人が往復する図', [
        () =>
          P.block([
            txt('q-ta', at(PW / 2, P.Y(0) + 14), `"行きは${V}" ${v1} '${su}'"、帰りは${V}" ${v2} '${su}'`, { size: 12.5, bold: true, pen: 'c', enter: 'none' }),
            txt('q-tb', at(PW / 2, P.Y(1) + 14), `"ずっと${V}" x '${su}'`, { size: 12.5, bold: true, pen: 'a', enter: 'none' }),
            ...P.walk('a', up, 0, { pen: 'c', by: by(tm > a ? v2 : v1), dir: tm > a ? -1 : 1 }),
            ...P.walk('b', lo, 1, { pen: 'a', by: by(val(x)), dir: tm > all / 2 ? -1 : 1 }),
          ]),
      ]);
    };
    /* 折り返す時刻では、かならず1枚かく（まっすぐ動かす間に、折り返しが入らないように） */
    const turns = [0, val(T) / 4, val(t1), val(T) / 2, (val(T) * 3) / 4, val(T)].sort((a, b) => a - b).filter((v, i, l) => i === 0 || v - l[i - 1] > val(T) / 100);

    s.draw(fig(0), { desc: '行きと帰りで、速さがちがう。往復を通した「平均の速さ」を考える' });
    s.let('往復の平均の速さ', '', {
      line: `往復の平均の速さを、${V} $#a{x}$ ${su} とする`,
      fig: fig(1),
      desc: `ずっと${V} $x$ ${su} で進んでも、同じ時間で往復できる、と考える`,
      ng: [
        ['行きの速さ', `${V} $${v1}$ ${su} と、もう分かっているよ`],
        ['往復にかかった時間', '道のりと速さから、計算で出せるよ。きかれているのは速さだね'],
        ['2つの速さの差', 'それは、きかれていないよ'],
      ],
      why: why('平均の速さって、何のこと？', '**ずっと同じ速さで進んだ**と考えたときの速さ。道のりの合計を、時間の合計でわると出る。', [{ play: turns.map(pair), note: '下の人は、ずっと同じ速さ。上の人と、同時に帰ってくる' }], '「2つの速さの、まん中の数」という意味ではないよ。'),
    });
    if (free) {
      const no = [1000, 100, 10, v1 + v2, v1, v2, 1].filter((c, i, l) => l.indexOf(c) === i && (c % v1 || c % v2) && (su === 'm' ? c >= 10 : c <= 200)).slice(0, 3);
      s.put(say(`片道の道のりを $${nd(d)}$ ${su} とする`), {
        label: '道のりをきめる',
        goal: '道のりが書いていないので、数をきめて考える',
        desc: `$${v1}$ でも $${v2}$ でもわりきれる $${nd(d)}$ ${su} なら、時間が整数になる`,
        fig: fig(2),
        quiz: choose('片道を何 ' + su + ' とすると、計算しやすい？', `$${nd(d)}$ ${su}`, no.map((c) => [`$${c}$ ${su}`, `$${c % v1 ? v1 : v2}$ で、わりきれないよ`] as [string, string])),
        why: why('道のりを、勝手にきめていいの？', 'いい。**片道が何 ' + su + ' でも、平均の速さは同じ**になるから。', [
          { lines: name(`片道 ${nd(d)} ${su}`, `${nd(W)}÷${tf(T)}`), note: `往復 $${nd(W)}$ ${su} を、$${tf(T)}$ ${TU}で進む` },
          { lines: name(`片道 ${nd(qmul(d, Q(2)))} ${su}`, `${nd(qmul(W, Q(2)))}÷${tf(qmul(T, Q(2)))}`), note: '道のりが2倍なら、時間も2倍。わり算の答えは変わらない' },
        ]),
      });
    }
    s.b.group({
      label: '道のりと時間の合計を出す',
      goal: '往復の道のりと、かかった時間を求める',
      desc: `往復で $${nd(W)}$ ${su} を、$${tf(T)}$ ${TU}で進む`,
      quiz: choose('行きにかかった時間は、どれ？', `$${nd(d)}÷${v1}=${tf(t1)}$（${TU}）`, [
        [`$${nd(d)}×${v1}=${nd(qmul(d, Q(v1)))}$（${TU}）`, '時間 ＝ 道のり ÷ 速さ だよ'],
        [`$${nd(W)}÷${v1}=${tf(qdiv(W, Q(v1)))}$（${TU}）`, `行きだけなら、道のりは片道の $${nd(d)}$ ${su} だよ`],
        [`$${nd(d)}÷${v2}=${tf(t2)}$（${TU}）`, 'それは、帰りにかかった時間だよ'],
      ]),
    });
    s.b.step(name('行きの時間', `${nd(d)}÷${v1}=${tf(t1)}`), { label: '行きの時間を出す', desc: `時間 ＝ 道のり ÷ 速さ。${V} $${v1}$ ${su} で $${nd(d)}$ ${su}`, fig: fig(A), tween: (u) => fig(A, [100 * u, false]), ms: 1500, why: whyTime(v1, su, TU) });
    s.b.step([name('行きの時間', tf(t1)), name('帰りの時間', `${nd(d)}÷${v2}=${tf(t2)}`)], { label: '帰りの時間を出す', desc: `帰りも同じ道だから、$${nd(d)}$ ${su}`, fig: fig(B), tween: (u) => fig(B, [100 - 100 * u, true]), ms: 1500 });
    s.b.step([name('時間の合計', `${tf(t1)}+${tf(t2)}=${tf(T)}`), name('道のりの合計', `${nd(d)}×2=${nd(W)}`)], { label: '合計を出す', desc: `往復で $${nd(W)}$ ${su} を、$${tf(T)}$ ${TU}で進んだ`, fig: fig(C) });

    const E = new LinEq(ex, nd(W));
    /* 1時間（1分）ごとのますで見せられるのは、時間が整数で、数が少ないときだけ */
    const cells = t1.d === 1 && t2.d === 1 && T.n <= 12;
    s.equate(E.line(), {
      same: '往復の道のり',
      desc: `${V} $x$ ${su} で $${tf(T)}$ ${TU}進むと、$${nd(W)}$ ${su}。道のり ＝ 速さ × 時間`,
      fig: fig(C + 1),
      quiz: [
        ...askSame(`${V} $x$ ${su} で $${tf(T)}$ ${TU}進む道のりと、往復の道のり`, [
          ['行きの時間と、帰りの時間', `$${tf(t1)}$ ${TU}と $${tf(t2)}$ ${TU}で、ちがうよ`],
          [`${V} $x$ ${su} で $${tf(T)}$ ${TU}進む道のりと、片道の道のり`, `$${tf(T)}$ ${TU}は、往復にかかった時間だよ`],
        ]),
        ...askEq(E.text(), [
          [`x=[${v1}+${v2}/2]`, 'たして 2 でわっても、平均の速さにはならないよ。かかる時間がちがうからね'],
          [`${ex}=${nd(d)}`, `$${nd(d)}$ ${su} は片道。往復の道のりにしよう`],
          [`${nx(nd(W))}=${tf(T)}`, '速さ × 時間 ＝ 道のり だよ'],
        ]),
      ],
      why: why('速さをたして、2でわってはだめ？', 'だめ。**おそい速さで進む時間のほうが、長い**から。平均の速さは、おそいほうに近づく。', [
        cells
          ? {
              fig: sheet(`1${TU}ごとに進む道のりを、ますに書いた帯`, [
                (y) =>
                  bars('hc', [{ parts: Array.from({ length: T.n }, (_, i) => ({ n: 1, v: String(i < t1.n ? v1 : v2), pen: (i < t1.n ? 'c' : 'd') as Pen, id: `p${i}` })), up: [{ of: [0, t1.n - 1], v: `行き ${t1.n}${TU}`, pen: 'c' }, { of: [t1.n, T.n - 1], v: `帰り ${t2.n}${TU}`, pen: 'd' }], down: [{ of: [0, T.n - 1], v: `合わせて ${nd(W)} '${su}'` }] }], { y }),
              ]),
              note: `ます1つが、1${TU}に進む道のり。$${v1}$ が $${t1.n}$ つ、$${v2}$ が $${t2.n}$ つで、同じ数ではない`,
            }
          : {
              fig: sheet('行きと帰りの時間をくらべる帯', [(y) => bars('hb', [{ parts: [{ n: val(t1), v: `"${V}" ${v1} '${su}'`, pen: 'c' }, { n: val(t2), v: `"${V}" ${v2} '${su}'`, pen: 'd' }], up: [{ of: [0, 0], v: '行きの時間', pen: 'c' }, { of: [1, 1], v: '帰りの時間', pen: 'd' }] }], { y })]),
              note: `帯の長さは時間。おそい${slow}のほうが長い`,
            },
      ], '平均の速さは、いつでも **道のりの合計 ÷ 時間の合計**。'),
    });
    s.solve(E);
    s.check(name('進む道のり', `${nd(x)}×${tf(T)}=${nd(W)}`), {
      desc: `${asDecimal(x)}往復の道のり $${nd(W)}$ ${su} と、ちょうど合う`,
      fig: fig(C + 2),
      why: why('答えが合いそうか、どう見当をつけるの？', `平均の速さは、2つの速さの間で、**まん中の数より、おそいほう**になる。`, [{ fig: between(`${V}${v1}${su}と${V}${v2}${su}の間に、平均の速さがある図`, { v: Q(v1), t: ['行き', String(v1)], pen: 'c' }, { v: Q(v2), t: ['帰り', String(v2)], pen: 'd' }, { v: x, t: ['平均の速さ', nd(x)], pen: 'b' }, { v: half, t: ['まん中', nd(half)], pen: 'g' }), note: `まん中の $${nd(half)}$ より、おそい${slow}の速さに近い` }]),
    });
    s.answer(`往復の平均の速さは ${V} **${bd(x)} ${su}**${about(x, su)}`, {
      desc: `$x$ は、往復の平均の速さだった`,
      quiz: choose('きかれたことに、どう答える？', `${V} $${nd(x)}$ ${su}`, [
        [`${V} $${nd(half)}$ ${su}`, 'それは、速さをたして 2 でわった数だよ'],
        [`$${tf(T)}$ ${TU}`, 'それは、往復にかかった時間だよ'],
        [`$${nd(x)}$ ${su}`, `$x$ は速さ。「${V}」をつけよう`],
      ]),
    });
    const inv = qadd(Q(1, v1), Q(1, v2));
    return s.done({ check: `べつの考え方：片道の道のりを $1$ とすると、かかる時間は $[1/${v1}]+[1/${v2}]=${nMx(inv)}$ になる。$2÷${nMx(inv)}=${nMx(x)}${nd(x) === nMx(x) ? '' : `=${nd(x)}`}$ だから、道のりが何 ${su} でも、答えは同じ。` });
  },
};
