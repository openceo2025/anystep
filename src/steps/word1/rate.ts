/* 割合の問題（食塩水いがい）。
 *   price 定価と値引き（原価・定価・売値・利益）   pct 去年より 8% ふえた   mixr 男子の 40% と女子の 30%
 * どれも「何の □% か（もとにする量）」がいちばんのつまずきなので、図では、もとにする量の帯をいつも見せる。 */
import { Q, qabs, qadd, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { LinEq } from '../../kit/algebra.ts';
import { choose, why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { Story, askEq, askExp, askSame, name, whyFit } from '../../kit/story.ts';
import { rInt, rNum, rOpt, vals } from '../../kit/vals.ts';
import { PW, StepTable, at, bars, brace, sheet, wOf, type BarPart, type BarRow, type Block } from '../../figure/story.ts';
import { seg, type Scene } from '../../figure/scene.ts';
import { isNat, nd, num as val, td, nx, type Word } from './word.ts';

/** 百分率 → 割合（30% → 3/10） */
const rate = (p: Rat): Rat => qdiv(p, Q(100));
/** 小数で書いた係数を整数にするのにかける数（10・100・1000…）。割り切れない数なら 0 */
export function pow10(...qs: Rat[]): number {
  for (let k = 1; k <= 1e6; k *= 10) if (qs.every((q) => (q.n * k) % q.d === 0)) return k;
  return 0;
}
/** 係数のついた x（1 倍なら x だけ） */
export const cx = (q: Rat, x: string = 'x'): string => (q.n === 1 && q.d === 1 ? x : `${nd(q)}${x}`);

/* ---- price：原価・定価・値引き・利益 ---- */

interface Price {
  up: Rat;
  cut: Rat;
  how: 'pct' | 'yen';
  res: Rat;
  end: 'gain' | 'loss';
}
export const price: Word<Price> = {
  kind: {
    k: 'price',
    name: '定価と値引き',
    group: '割合・食塩水',
    sub: '30%の利益をみて、2割引き',
    form: '原価の {0} % の利益をみこんで\n定価をつけ、定価から\n{1} {a}で売ると、\n{2} 円の{b}になった。\n原価は？',
    f: [
      { name: 'みこんだ利益（%）', ops: '.', size: 's' },
      { name: '値引き', ops: '.', size: 's' },
      { name: '利益か損の金額', ops: '', size: 's' },
    ],
    o: [
      { name: '値引きの書き方', items: [{ v: 'pct', t: '% 引き' }, { v: 'yen', t: '円引き' }] },
      { name: '売った結果', items: [{ v: 'gain', t: '利益' }, { v: 'loss', t: '損' }] },
    ],
    ex: [vals('price', [30, 20, 200], ['pct', 'gain']), vals('price', [40, 300, 100], ['yen', 'gain']), vals('price', [20, 25, 150], ['pct', 'loss'])],
    note: '% が「原価の」なのか「定価の」なのかに、気をつけよう',
  },
  make: (t) =>
    until(() => {
      const yen = t.chance(0.35),
        up = t.pick([20, 25, 30, 30, 40, 50]),
        x = t.pick([400, 500, 600, 800, 1000, 1200, 1500, 2000, 2500, 3000, 4000, 5000]);
      const list = (x * (100 + up)) / 100;
      if (yen) {
        const cut = t.pick([50, 100, 100, 150, 200, 300, 400, 500]),
          g = list - cut - x;
        if (!g || cut > list * 0.45 || g < -0.2 * x || (g < 0 && t.chance(0.6))) return null;
        return vals('price', [up, cut, Math.abs(g)], ['yen', g > 0 ? 'gain' : 'loss']);
      }
      const cut = t.pick([10, 10, 15, 20, 20, 25, 30]);
      if (((100 + up) * (100 - cut)) % 100) return null;
      const g = (list * (100 - cut)) / 100 - x;
      if (!g || g % 1 || (g < 0 && t.chance(0.5))) return null;
      return vals('price', [up, cut, Math.abs(g)], ['pct', g > 0 ? 'gain' : 'loss']);
    }),
  read: (v) => {
    const how = rOpt(v, 0, ['pct', 'yen'] as const),
      end = rOpt(v, 1, ['gain', 'loss'] as const);
    const up = rNum(v.f[0], 'みこんだ利益（%）', { pos: true, max: 1000, noFrac: true }),
      cut = rNum(v.f[1], '値引き', { pos: true, max: how === 'pct' ? 99 : 10000000, noFrac: true }),
      res = rNum(v.f[2], '利益か損の金額', { pos: true, max: 100000000, noFrac: true });
    const a = qadd(Q(1), rate(up)),
      s = how === 'pct' ? qmul(a, qsub(Q(1), rate(cut))) : a;
    if (qsub(s, Q(1)).n === 0) throw new UserError('この割合だと、売値がちょうど原価と同じになって、利益も損も出ません。数を変えてください');
    if (!pow10(s) || pow10(s) > (how === 'pct' ? 10000 : 1000)) throw new UserError('割合の数が細かすぎます。もう少し短い数にしてください');
    return { up, cut, how, res, end };
  },
  text: (p) => `原価の${td(p.up)}%増しの定価から${td(p.cut)}${p.how === 'pct' ? '%' : '円'}引きで、${td(p.res)}円の${p.end === 'gain' ? '利益' : '損'}`,
  ask: (p) => `ある品物に、原価の $${nd(p.up)}$% の利益をみこんで定価をつけた。売れなかったので、定価${p.how === 'pct' ? `の $${nd(p.cut)}$% 引き` : `から $${nd(p.cut)}$ 円引き`}で売ったら、$${nd(p.res)}$ 円の${p.end === 'gain' ? '利益' : '損'}になった。この品物の原価は何円？`,
  start: () => '品物の原価（仕入れた値段）を求める',
  solve(p) {
    const { up, cut, how, res, end } = p,
      s = new Story();
    const pct = how === 'pct',
      gain = end === 'gain';
    const u = rate(up),
      a = qadd(Q(1), u),
      r = pct ? qsub(Q(1), rate(cut)) : Q(1),
      k = qmul(a, r),
      yen = pct ? Q(0) : cut;
    /* 売値 − 原価 ＝ (k−1)x − yen。損なら、原価 − 売値 */
    const c = qsub(k, Q(1)),
      x = gain ? qdiv(qadd(res, yen), c) : qdiv(qsub(yen, res), c);
    const good = isNat(x);
    const word = gain ? '利益' : '損';
    const [L, S] = [qmul(a, x), qsub(qmul(k, x), yen)];
    const eL = cx(a),
      eS = pct ? cx(k) : `${cx(a)}-${nd(cut)}`;
    /* 図の長さ。原価を 1 とする。答えが合わない問題では、値引きの分だけ、てきとうに置く */
    const sale = good ? Math.max(0.05, val(S) / val(x)) : pct ? val(k) : val(a) * 0.8;
    const A = val(a);
    /* 値引きの帯がせまいときは、「定価の」を省く（すぐ上の中かっこが「定価」なので、それで分かる） */
    const cutW = ((PW - 40) * Math.max(0, A - sale)) / Math.max(A, sale);
    const off = !pct ? `${nd(cut)}円引き` : cutW > wOf(`定価の${nd(cut)}"%"引き`, 12.5) + 12 ? `定価の${nd(cut)}"%"引き` : `${nd(cut)}"%"引き`;
    /** n：0 はじめ、1 x、2 利益の分、3 定価、4 売値、5 方程式、6 数を入れた */
    const fig = (n: number): Scene =>
      sheet(`原価・定価・売値を、帯の長さでくらべる図${['', '。原価は x円', `。みこんだ利益は${nx(td(u))}円`, `。定価は${nx(td(a))}円`, '。売値を x で表した', `。売値と原価の差が、${td(res)}円の${word}`, `。原価は${td(x)}円`][n]}`, [
        (y) => {
          const num = n === 6;
          const cost = num ? `${nd(x)} 円` : n ? 'x 円' : '？円';
          const rows: BarRow[] = [
            { name: '原価', parts: [{ n: 1, v: cost, pen: n ? 'a' : 'g', ...(n === 1 ? { hot: true } : {}) }] },
            {
              name: '定価',
              parts: [
                { n: 1, v: n >= 3 && !num ? cost : num ? cost : '原価と同じ', pen: 'g' },
                { n: A - 1, v: num ? `${nd(qmul(u, x))} 円` : n >= 2 ? `${nx(nd(u))} 円` : `原価の ${nd(up)} %`.replace(' %', '"%"'), pen: 'c', ...(n === 2 ? { hot: true } : {}) },
              ],
              down: [{ of: [0, 1], v: num ? `定価 ${nd(L)} 円` : n >= 3 ? `定価 ${eL} 円` : '定価 ？円', pen: 'c', ...(n === 3 ? { hot: true } : {}) }],
            },
            {
              name: '売値',
              parts: [
                { n: sale, v: num ? `${nd(S)} 円` : n >= 4 ? (pct ? `${eS} 円` : `(${eS}) 円`) : '？円', pen: 'd', ...(n === 4 ? { hot: true } : {}) },
                { n: Math.max(0, A - sale), v: off, pen: 'e', dash: true },
              ],
            },
          ];
          const B = bars('p', rows, { y, size: 13.5, gap: 6, h: 27 });
          /* 原価の右の端から、たてに点線をおろす。売値の端とのちがいが、利益か損 */
          const X1 = B.X(1, 0),
            X2 = B.X(1, 2),
            y2 = B.h + 3;
          return {
            els: [
              /* 損のときは、値引きの文字の上を通らないように、売値の帯の所だけ線をぬく */
              seg('p-line', at(X1, B.top(0) + 27), at(X1, gain ? y2 + 4 : B.top(2)), { pen: 'a', w: 1.5, dash: true, enter: 'none' }),
              ...B.els,
              ...brace('p-gain', X1, X2, y2, `${word} ${nd(res)} 円`, { down: true, pen: gain ? 'b' : 'e', ...(n >= 5 ? { hot: true } : {}) }),
            ],
            h: y2 + 30,
          };
        },
      ]);
    s.draw(fig(0), { desc: '定価は、原価に利益をのせた値段。売値は、定価から値引きした値段' });
    s.let('原価', '円', {
      fig: fig(1),
      desc: 'きかれている原価を $x$ 円とする。「原価の □%」のもとになる量でもある',
      ng: [
        ['定価', '定価も分からないけれど、きかれているのは原価だよ'],
        [`${word}の金額`, `$${nd(res)}$ 円と、もう分かっているよ`],
        [pct ? '値引きの割合' : '値引きの金額', `${pct ? `$${nd(cut)}$%` : `$${nd(cut)}$ 円`}と、もう分かっているよ`],
      ],
      why: why('原価・定価・売値は、どうちがうの？', '**原価**は、お店が仕入れた値段。**定価**は、はじめにつけた値段。**売値**は、じっさいに売った値段。', [{ fig: fig(0), note: `売値が原価より高ければ、その差が利益。低ければ、その差が損` }], gain ? '利益は「売値 − **原価**」。定価との差ではないよ。' : '損は「**原価** − 売値」。定価との差ではないよ。'),
    });
    s.b.group({
      label: '定価を x で表す',
      goal: `原価の ${td(up)}% の利益をのせた値段を、x の式で書く`,
      desc: `定価は、原価の $${nd(a)}$ 倍で $${eL}$ 円`,
      quiz: askExp('定価は、どれ？', eL, [
        [cx(u), `それは、のせる利益の分だけ。原価もたそう`],
        [`x+${nd(up)}`, `$${nd(up)}$% は、$${nd(up)}$ 円ではないよ`],
        [cx(qadd(Q(1), qdiv(u, Q(10)))), `$${nd(up)}$% を小数で書くと、$${nd(u)}$ だよ`],
      ]),
    });
    s.b.step(name('みこんだ利益', cx(u)), {
      label: '利益の分を表す',
      desc: `原価 $x$ 円の $${nd(up)}$% だから、$x×${nd(u)}$`,
      fig: fig(2),
      why: why(`${td(up)}% は、なぜ ${td(u)} をかけるの？`, `$1$% は $[1/100]$ のこと。$${nd(up)}$% は $[${nd(up)}/100]=${nd(u)}$。`, [{ lines: ctr(`1000×${nd(u)}=${nd(qmul(Q(1000), u))}`), note: `原価が $1000$ 円なら、利益は $${nd(qmul(Q(1000), u))}$ 円` }, { lines: ctr(`x×${nd(u)}=${cx(u)}`), note: '原価が $x$ 円でも、同じように計算する' }]),
    });
    s.b.step([name('みこんだ利益', cx(u)), name('定価', `x+${cx(u)}=${eL}`)], { label: '定価を表す', desc: `原価の $x$ 円に、利益の $${cx(u)}$ 円をのせる`, fig: fig(3) });
    s.b.group({
      label: '売値を x で表す',
      goal: `定価から${pct ? `${td(cut)}% ` : `${td(cut)}円`}引いた値段を、x の式で書く`,
      desc: `売値は $${pct ? eS : `(${eS})`}$ 円`,
      quiz: askExp(
        '売値は、どれ？',
        pct ? `${eL}×${nd(r)}` : eS,
        pct
          ? [
              [`${eL}×${nd(rate(cut))}`, `それは、値引きした分だけだよ`],
              [`${eL}-${nd(cut)}`, `$${nd(cut)}$% は、$${nd(cut)}$ 円ではないよ`],
              [cx(qsub(a, rate(cut))), `$${nd(cut)}$% は「定価の」$${nd(cut)}$%。「原価の」$${nd(up)}$% から、そのままひけないよ`],
            ]
          : [
              [`x-${nd(cut)}`, '値引きするのは、原価からではなく、定価からだよ'],
              [`${eL}+${nd(cut)}`, '値引きすると、定価より安くなるよ'],
              [`${nd(cut)}`, 'それは、値引きした分だけだよ'],
            ],
      ),
    });
    s.b.step(name('売値', pct ? `${eL}×${nd(r)}=${cx(k)}` : eS), {
      label: '売値を表す',
      desc: pct ? `$${nd(cut)}$% 引きだから、定価の $${nd(qsub(Q(100), cut))}$%（$${nd(r)}$ 倍）で売る` : `定価の $${eL}$ 円から、$${nd(cut)}$ 円をひく`,
      fig: fig(4),
      why: pct
        ? why(`${td(up)}% から ${td(cut)}% を、ひいてはだめ？`, `$${nd(up)}$% は**原価の** $${nd(up)}$%、$${nd(cut)}$% は**定価の** $${nd(cut)}$%。もとにする量がちがうので、ひけない。`, [
            {
              fig: sheet(`原価の${td(up)}%と、定価の${td(cut)}%を、くらべる図`, [
                (y) =>
                  bars('q', [
                    { name: '原価の', parts: [{ n: val(u), v: `${nd(up)}"%"`, pen: 'c' }, { n: 1 - val(u) > 0 ? 1 - val(u) : 0, v: '', pen: 'g', fill: 0.08 }] },
                    { name: '定価の', parts: [{ n: A * val(rate(cut)), v: `${nd(cut)}"%"`, pen: 'e' }, { n: A * (1 - val(rate(cut))), v: '', pen: 'g', fill: 0.08 }] },
                  ], { y, max: Math.max(A, 1) }),
              ]),
              note: `定価のほうが長いから、同じ $1$% でも、定価の $1$% のほうが多い`,
            },
            { lines: ctr(`${nd(a)}×${nd(r)}=${nd(k)}`), note: `だから、原価の $${nd(k)}$ 倍。$${nd(qsub(a, rate(cut)))}$ 倍ではない` },
          ], '「**何の** □% か」を、いつもたしかめよう。文の中の「の」の前にある量が、もとにする量。')
        : why('値引きは、どこからひくの？', `値引きは、**定価から**。原価からではない。`, [{ fig: fig(4), note: '3本めの帯は、定価と同じ長さから始まって、値引きの分だけ短い' }], '「$x$ からひく」とまちがえやすい。$x$ は原価。定価は、もう $x$ より高くなっている。'),
    });
    const kk = pct ? pow10(k) : 0;
    const lhs = gain ? `${eS}-x` : pct ? `x-${cx(k)}` : `x-(${eS})`;
    const E0 = pct ? null : new LinEq(lhs, nd(res));
    s.equate(E0 ? E0.line() : eq(lhs, nd(res)), {
      same: word,
      desc: gain ? '売値から原価をひいた残りが、利益' : '原価から売値をひいた、足りない分が、損',
      fig: fig(5),
      quiz: askEq(`${lhs}=${nd(res)}`, [
        [`${eS}=${nd(res)}`, `左辺は売値。$${nd(res)}$ 円は${word}だから、等しくないよ`],
        [gain ? `x-${pct ? cx(k) : `(${eS})`}=${nd(res)}` : `${eS}-x=${nd(res)}`, gain ? '利益は「売値 − 原価」。ひく順番が逆だよ' : '損は、原価のほうが高いとき。「原価 − 売値」だよ'],
        [`${eL}-x=${nd(res)}`, '値引きする前の、定価で計算しているよ'],
      ]),
      why: why(`${word}は、どこを見れば分かるの？`, gain ? '**売値 − 原価 ＝ 利益**。帯の右の端の差を見る。' : '**原価 − 売値 ＝ 損**。売値の帯が、原価にとどいていない分。', [{ fig: fig(5), note: `たての点線（原価の端）と、売値の帯の端の差が、$${nd(res)}$ 円` }], '「定価 − 売値」は値引きの分。利益や損とは、ちがうものだよ。'),
    });
    if (pct && kk > 1) {
      const K = qmul(k, Q(kk));
      const T = gain ? `${cx(K)}-${nx(kk)}` : `${nx(kk)}-${cx(K)}`;
      s.times100(new LinEq(T, nd(qmul(res, Q(kk)))), {
        before: `${lhs}=${nd(res)}`,
        by: kk,
        ng: [
          [gain ? `${cx(K)}-x=${nd(qmul(res, Q(kk)))}` : `x-${cx(K)}=${nd(qmul(res, Q(kk)))}`, `$x$ の項にも、$${kk}$ をかけるよ`],
          [`${T}=${nd(res)}`, `右辺にも、$${kk}$ をかけるよ`],
          [`${gain ? `${cx(qdiv(K, Q(10)))}-${nx(kk)}` : `${nx(kk)}-${cx(qdiv(K, Q(10)))}`}=${nd(qmul(res, Q(kk)))}`, `$${nd(k)}×${kk}$ を、計算しなおそう`],
        ],
      });
      s.solve(new LinEq(T, nd(qmul(res, Q(kk)))));
    } else s.solve(E0 ?? new LinEq(lhs, nd(res)));
    if (!good) {
      const why2 = whyFit('money', '原価');
      if (x.n <= 0) {
        s.check(name('原価', nd(x)), { ok: false, desc: '値段が、$0$ 円か、負の数になってしまう', why: why2 });
        return s.none(`この数だと、${word}は出ない`, {
          desc: pct ? `売値は原価の $${nd(k)}$ 倍。かならず${gain ? '損' : '利益'}になる` : '値引きと利益の数が、合っていない',
          check: pct ? `原価を $100$ とすると、定価は $${nd(qmul(a, Q(100)))}$、売値は $${nd(qmul(k, Q(100)))}$。原価より${c.n < 0 ? '安い' : '高い'}ので、${word}にはならない。` : `定価は、いつも原価より高い。$${nd(cut)}$ 円引いて $${nd(res)}$ 円の${word}になるには、値引きがもっと${gain ? '小さく' : '大きく'}ないといけない。`,
        });
      }
      s.check(name('原価', nd(x)), { ok: false, desc: '値段が、整数の円にならない', why: why2 });
      return s.none('この数だと、ちょうどの値段にはならない', { desc: '1円より細かい値段は、つけられない', check: `計算では、原価は $${nd(x)}$ 円。${word}の金額を変えると、整数になる。` });
    }
    s.check([name('定価', `${nd(x)}×${nd(a)}=${nd(L)}`), name('売値', pct ? `${nd(L)}×${nd(r)}=${nd(S)}` : `${nd(L)}-${nd(cut)}=${nd(S)}`)], {
      desc: gain ? `$${nd(S)}-${nd(x)}=${nd(res)}$（円）の利益。問題と合う` : `$${nd(x)}-${nd(S)}=${nd(res)}$（円）の損。問題と合う`,
      fig: fig(6),
      why: whyFit('money', '原価'),
    });
    s.answer(`原価は **${td(x)} 円**`, {
      desc: '$x$ は、原価だった',
      quiz: choose('きかれたことに、どう答える？', `原価は $${nd(x)}$ 円`, [
        [`定価は $${nd(L)}$ 円`, 'それは正しい数だけれど、きかれているのは原価だよ'],
        [`原価は $${nd(S)}$ 円`, 'それは、売値だよ'],
        [`原価は $${nd(L)}$ 円`, 'それは、定価だよ'],
      ]),
    });
    const H = Q(100);
    return s.done({
      check: pct
        ? `べつの考え方：原価を $100$ とすると、定価は $${nd(qmul(a, H))}$、売値は $${nd(qmul(k, H))}$。${word}は $${nd(qmul(qabs(c), H))}$ で、これが $${nd(res)}$ 円にあたる。$${nd(res)}÷${nd(qmul(qabs(c), H))}×100=${nd(x)}$ 円。`
        : `べつの考え方：のせた利益は、値引きの $${nd(cut)}$ 円${gain ? `と、残った $${nd(res)}$ 円を合わせた` : `から、損の $${nd(res)}$ 円をひいた`} $${nd(gain ? qadd(res, cut) : qsub(cut, res))}$ 円。これが原価の $${nd(up)}$% だから、$${nd(gain ? qadd(res, cut) : qsub(cut, res))}÷${nd(u)}=${nd(x)}$ 円。`,
    });
  },
};

/* ---- pct：もとの量を求める ---- */

interface Pct {
  p: Rat;
  now: Rat;
  dir: 'up' | 'down';
  scene: 'people' | 'price';
}
const PW2 = {
  people: { x: '去年の生徒数', now: '今年の生徒数', u: '人', a: '去年', b: '今年', up: 'ふえた', down: 'へった', upN: 'ふえた分', downN: 'へった分' },
  price: { x: 'もとの値段', now: 'いまの値段', u: '円', a: 'もと', b: 'いま', up: '値上がりした', down: '安くなった', upN: '上がった分', downN: '安くなった分' },
} as const;
export const pct: Word<Pct> = {
  kind: {
    k: 'pct',
    name: '□%ふえた・へった',
    group: '割合・食塩水',
    sub: '去年より8%ふえて270人',
    form: '{a}が、\nもとの量より {0} %\n{b}、{1} になった。\nもとの量は？',
    f: [
      { name: 'ふえた・へった割合（%）', ops: '.', size: 's' },
      { name: 'いまの量', ops: '', size: 'm' },
    ],
    o: [
      { name: '何の量か', items: [{ v: 'people', t: '生徒の人数' }, { v: 'price', t: '品物の値段' }] },
      { name: 'ふえたか、へったか', items: [{ v: 'up', t: 'ふえて' }, { v: 'down', t: 'へって' }] },
    ],
    ex: [vals('pct', [8, 270], ['people', 'up']), vals('pct', [20, 1200], ['price', 'down']), vals('pct', [5, 380], ['people', 'down'])],
    note: '「□%」のもとにする量は、ふえる前・へる前の量',
  },
  make: (t) =>
    until(() => {
      const ppl = t.chance(0.6),
        up = t.chance(0.5);
      const p = ppl ? t.pick([2, 4, 5, 6, 8, 10, 12, 15]) : t.pick(up ? [5, 10, 10, 20, 25] : [10, 15, 20, 25, 30, 40]);
      const x = ppl ? t.ri(8, 30) * 25 : t.ri(4, 40) * 100;
      const now = (x * (100 + (up ? p : -p))) / 100;
      return now % 1 ? null : vals('pct', [p, now], [ppl ? 'people' : 'price', up ? 'up' : 'down']);
    }),
  read: (v) => {
    const scene = rOpt(v, 0, ['people', 'price'] as const),
      dir = rOpt(v, 1, ['up', 'down'] as const);
    const p = rNum(v.f[0], 'ふえた・へった割合（%）', { pos: true, max: dir === 'down' ? 99 : 1000, noFrac: true }),
      now = Q(rInt(v.f[1], 'いまの量', { min: 1, max: 100000000 }));
    if (pow10(rate(p)) > 10000) throw new UserError('割合の数が細かすぎます。もう少し短い数にしてください');
    return { p, now, dir, scene };
  },
  text: ({ p, now, dir, scene }) => `${PW2[scene].a}より${td(p)}%${dir === 'up' ? 'ふえて' : 'へって'}${td(now)}${PW2[scene].u}`,
  ask: ({ p, now, dir, scene }) =>
    scene === 'people'
      ? `ある中学校の今年の生徒数は、去年より $${nd(p)}$% ${dir === 'up' ? 'ふえて' : 'へって'}、$${nd(now)}$ 人になった。去年の生徒数は何人？`
      : dir === 'up'
        ? `ある品物の値段が、もとの値段より $${nd(p)}$% 上がって、$${nd(now)}$ 円になった。もとの値段は何円？`
        : `ある品物を、もとの値段の $${nd(p)}$% 引きで買うと、$${nd(now)}$ 円だった。もとの値段は何円？`,
  start: ({ scene }) => `${PW2[scene].x}を求める`,
  solve({ p, now, dir, scene }) {
    const s = new Story(),
      W = PW2[scene],
      up = dir === 'up';
    const r = rate(p),
      a = up ? qadd(Q(1), r) : qsub(Q(1), r),
      x = qdiv(now, a),
      k = pow10(a),
      diff = up ? W.upN : W.downN;
    const good = isNat(x);
    const e = cx(a);
    /** n：0 はじめ、1 x、2 ふえた分、3 いまの量、4 方程式、5 数を入れた */
    const fig = (n: number): Scene =>
      sheet(`${W.a}と${W.b}の量を、帯の長さでくらべる図${['', '。もとの量は x', `。${diff}は${nx(td(r))}`, `。いまの量は${nx(td(a))}`, `。${nx(td(a))} が${td(now)}${W.u}と等しい`, `。もとの量は${td(x)}${W.u}`][n]}`, [
        (y) => {
          const num = n === 5;
          const base = num ? `${nd(x)} ${W.u}` : n ? `x ${W.u}` : `？${W.u}`;
          const d: BarPart = { n: val(r), v: num ? `${nd(qmul(r, x))} ${W.u}` : n >= 2 ? `${nx(nd(r))} ${W.u}` : `${nd(p)}"%"`, pen: up ? 'c' : 'e', ...(up ? {} : { dash: true }), ...(n === 2 ? { hot: true } : {}) };
          const now2 = `${nd(now)} ${W.u}`;
          const B = bars('q', [
            { name: W.a, parts: [{ n: 1, v: base, pen: n ? 'a' : 'g', ...(n === 1 ? { hot: true } : {}) }], up: [{ of: [0, 0], v: '100"%"（もとにする量）', pen: 'g' }] },
            {
              name: W.b,
              parts: up ? [{ n: 1, v: n >= 1 && !num ? `x ${W.u}` : num ? base : '', pen: 'g' }, d] : [{ n: 1 - val(r), v: num ? now2 : n >= 3 ? `${e} ${W.u}` : '', pen: 'd', ...(n >= 3 && n < 5 ? { hot: true } : {}) }, d],
              down: [{ of: up ? [0, 1] : [0, 0], v: num ? now2 : n === 4 ? `${e}=${nd(now)}` : n === 3 ? `${e} ${W.u}` : `${now2}（${nd(qmul(a, Q(100)))}"%"）`, pen: n >= 4 ? 'b' : 'd', ...(n >= 3 ? { hot: true } : {}) }],
            },
          ], { y, h: 30 });
          return B;
        },
      ], { min: 128 });
    s.draw(fig(0), { desc: `${W.a}の量を $100$% とすると、${W.b}は $${nd(qmul(a, Q(100)))}$% にあたる` });
    s.let(W.x, W.u, {
      fig: fig(1),
      desc: `「□%」のもとになっている、${W.x}を $x$ ${W.u}とする`,
      ng: [
        [W.now, `$${nd(now)}$ ${W.u}と、もう分かっているよ`],
        [`${up ? 'ふえた' : 'へった'}割合`, `$${nd(p)}$% と、もう分かっているよ`],
        [diff, `それも分からないけれど、きかれているのは${W.x}だよ`],
      ],
      why: why(`${td(p)}% は、何の ${td(p)}% なの？`, `「${scene === 'people' ? '去年より' : up ? 'もとの値段より' : 'もとの値段の'}」と書いてあるので、**${W.x}**の $${nd(p)}$%。これが、もとにする量。`, [{ fig: fig(0), note: `もとにする量が $100$%。${W.b}は、それより $${nd(p)}$% ${up ? '長い' : '短い'}` }], `「${W.now}の $${nd(p)}$%」ではないよ。「**より**」「**の**」の前にある言葉を、さがそう。`),
    });
    s.b.group({
      label: `${W.now}を x で表す`,
      goal: `${W.now}を、x の式で書く`,
      desc: `${W.now}は、${W.x}の $${nd(a)}$ 倍で $${e}$ ${W.u}`,
      quiz: askExp(`${W.now}は、どれ？`, e, [
        [cx(r), `それは、${diff}だけだよ`],
        [`x${up ? '+' : '-'}${nd(p)}`, `$${nd(p)}$% は、$${nd(p)}$ ${W.u}ではないよ`],
        [cx(up ? qsub(Q(1), r) : qadd(Q(1), r)), up ? 'ふえたのだから、$x$ より大きくなるよ' : 'へったのだから、$x$ より小さくなるよ'],
        val(p) < 10 && [cx(up ? qadd(Q(1), qmul(r, Q(10))) : qsub(Q(1), qmul(r, Q(10)))), `$${nd(p)}$% を小数で書くと、$${nd(r)}$ だよ`],
      ]),
    });
    s.b.step(name(diff, cx(r)), { label: `${diff}を表す`, desc: `${W.x} $x$ ${W.u}の $${nd(p)}$% だから、$x×${nd(r)}$`, fig: fig(2), why: why(`${td(p)}% は、なぜ ${td(r)} なの？`, `$1$% は $[1/100]$ のこと。だから $${nd(p)}$% は $[${nd(p)}/100]=${nd(r)}$。`, [{ lines: ctr(`200×${nd(r)}=${nd(qmul(Q(200), r))}`), note: `もし $200$ ${W.u}なら、その $${nd(p)}$% は $${nd(qmul(Q(200), r))}$ ${W.u}` }, { lines: ctr(`x×${nd(r)}=${cx(r)}`), note: `$x$ ${W.u}でも同じ` }], val(p) < 10 ? `$${nd(p)}$% を $${nd(qmul(r, Q(10)))}$ と書くまちがいが多い。$${nd(qmul(r, Q(10)))}$ は $${nd(qmul(p, Q(10)))}$% のこと。` : undefined) });
    s.b.step([name(diff, cx(r)), name(W.now, `x${up ? '+' : '-'}${cx(r)}=${e}`)], { label: `${W.now}を表す`, desc: `${W.x} $x$ ${W.u}${up ? `に、${diff}をたす` : `から、${diff}をひく`}`, fig: fig(3) });
    s.equate(eq(e, nd(now)), {
      same: W.now,
      desc: `${W.now}は $${nd(now)}$ ${W.u}。$x$ の式と、＝ でむすぶ`,
      fig: fig(4),
      quiz: askEq(`${e}=${nd(now)}`, [
        [`x=${nd(now)}×${nd(up ? qsub(Q(1), r) : qadd(Q(1), r))}`, `$${nd(now)}$ ${W.u}の $${nd(p)}$% を考えているよ。もとにする量は、${W.x}だよ`],
        [`${cx(r)}=${nd(now)}`, `左辺は、${diff}だけだよ`],
        [`x${up ? '+' : '-'}${nd(p)}=${nd(now)}`, `$${nd(p)}$% は、$${nd(p)}$ ${W.u}ではないよ`],
      ]),
      why: why(`${td(now)}${W.u}の ${td(p)}% を${up ? 'ひけば' : 'たせば'}、もとにもどる？`, `もどらない。$${nd(p)}$% は**${W.x}の** $${nd(p)}$%。$${nd(now)}$ ${W.u}の $${nd(p)}$% とは、ちがう数になる。`, [
        { lines: ctr(`${nd(now)}×${nd(up ? qsub(Q(1), r) : qadd(Q(1), r))}=${nd(qmul(now, up ? qsub(Q(1), r) : qadd(Q(1), r)))}`), note: `$${nd(now)}$ ${W.u}から考えた数。正しい答え ${good ? `$${nd(x)}$ ` : ''}とは、ずれている` },
      ], `**${up ? 'ふやしてから同じ割合だけへらしても' : 'へらしてから同じ割合だけふやしても'}、もとにはもどらない**。もとにする量が変わるからだよ。`),
    });
    if (k > 1) {
      const K = qmul(a, Q(k)),
        N = qmul(now, Q(k));
      s.times100(new LinEq(cx(K), nd(N)), {
        before: `${e}=${nd(now)}`,
        by: k,
        ng: [
          [`${cx(K)}=${nd(now)}`, `右辺にも、$${k}$ をかけるよ`],
          [`${cx(qdiv(K, Q(10)))}=${nd(N)}`, `$${nd(a)}×${k}$ を、計算しなおそう`],
          [`${cx(a)}=${nd(N)}`, `左辺にも、$${k}$ をかけるよ`],
        ],
      });
      s.solve(new LinEq(cx(K), nd(N)));
    } else s.solve(new LinEq(e, nd(now)));
    if (!good) {
      s.check(name(W.x, nd(x)), { ok: false, desc: `${scene === 'people' ? '人数' : '値段'}が、整数にならない`, why: whyFit(scene === 'people' ? 'count' : 'money', W.x) });
      return s.none(`この数だと、ちょうどの${scene === 'people' ? '人数' : '値段'}にはならない`, { desc: `${scene === 'people' ? '人数' : '値段'}の数か、割合の数を見直そう`, check: `計算では、${W.x}は $${nd(x)}$ ${W.u}。$${nd(p)}$% は、およその割合だったのかもしれない。` });
    }
    const D = qmul(r, x);
    s.check([name(diff, `${nd(x)}×${nd(r)}=${nd(D)}`), name(W.now, `${nd(x)}${up ? '+' : '-'}${nd(D)}=${nd(now)}`)], { desc: `${W.now}が、問題の $${nd(now)}$ ${W.u}と合う`, fig: fig(5), why: whyFit(scene === 'people' ? 'count' : 'money', W.x) });
    s.answer(`${W.x}は **${td(x)} ${W.u}**`, {
      desc: `$x$ は、${W.x}だった`,
      quiz: choose('きかれたことに、どう答える？', `$${nd(x)}$ ${W.u}`, [
        [`$${nd(D)}$ ${W.u}`, `それは、${diff}だよ`],
        [`$${nd(now)}$ ${W.u}`, `それは、${W.now}だよ`],
        [`$${nd(qmul(now, up ? qsub(Q(1), r) : qadd(Q(1), r)))}$ ${W.u}`, `$${nd(now)}$ ${W.u}をもとにして計算した数だよ`],
      ]),
    });
    return s.done({ check: `べつの考え方：$${nd(now)}$ ${W.u}が $${nd(qmul(a, Q(100)))}$% にあたる。$1$% は $${nd(now)}÷${nd(qmul(a, Q(100)))}=${nd(qdiv(x, Q(100)))}$ ${W.u}だから、$100$% は $${nd(x)}$ ${W.u}。` });
  },
};

/* ---- mixr：男子の □% と女子の □% ---- */

interface MixR {
  T: number;
  p: Rat;
  q: Rat;
  N: Rat;
}
export const mixr: Word<MixR> = {
  kind: {
    k: 'mixr',
    name: '男子の□%と女子の□%',
    group: '割合・食塩水',
    sub: '自転車で通う人は142人',
    form: '全校生徒は {0} 人。\n男子の {1} % と女子の {2} % の、\n合わせて {3} 人が\n自転車で通っている。\n男子と女子の人数は？',
    f: [
      { name: '全校生徒の人数', ops: '', size: 's' },
      { name: '男子の割合（%）', ops: '.', size: 's' },
      { name: '女子の割合（%）', ops: '.', size: 's' },
      { name: '自転車で通う人数', ops: '', size: 's' },
    ],
    ex: [vals('mixr', [400, 40, 30, 142]), vals('mixr', [350, 20, 35, 94])],
  },
  make: (t) =>
    until(() => {
      const T = t.ri(8, 30) * 25,
        p = t.ri(2, 12) * 5,
        q = t.ri(2, 12) * 5;
      const x = Math.round((T * t.ri(42, 58)) / 1000) * 10;
      const a = (x * p) / 100,
        b = ((T - x) * q) / 100;
      if (p === q || x * 2 === T || a % 1 || b % 1 || Math.abs(p - q) > 35) return null;
      return vals('mixr', [T, p, q, a + b]);
    }),
  read: (v) => {
    const T = rInt(v.f[0], '全校生徒の人数', { min: 1, max: 1000000 }),
      p = rNum(v.f[1], '男子の割合（%）', { pos: true, max: 100, noFrac: true }),
      q = rNum(v.f[2], '女子の割合（%）', { pos: true, max: 100, noFrac: true }),
      N = Q(rInt(v.f[3], '自転車で通う人数', { min: 1, max: 1000000 }));
    if (p.n * q.d === q.n * p.d) throw new UserError('2つの割合が同じだと、男子と女子の人数を決められません。ちがう割合にしてください');
    if (pow10(rate(p), rate(q)) > 10000) throw new UserError('割合の数が細かすぎます。もう少し短い数にしてください');
    return { T, p, q, N };
  },
  text: (p) => `${p.T}人のうち、男子の${td(p.p)}%と女子の${td(p.q)}%で${td(p.N)}人`,
  ask: ({ T, p, q, N }) => `ある中学校の全校生徒は $${T}$ 人。男子の $${nd(p)}$% と女子の $${nd(q)}$% が自転車で通っていて、合わせて $${nd(N)}$ 人いる。男子と女子は、それぞれ何人？`,
  start: () => '男子の人数と、女子の人数を求める',
  solve({ T, p, q, N }) {
    const s = new Story();
    const [a, b] = [rate(p), rate(q)];
    const x = qdiv(qsub(N, qmul(b, Q(T))), qsub(a, b)),
      y = qsub(Q(T), x);
    const [m1, m2] = [qmul(a, x), qmul(b, y)];
    const good = isNat(x) && isNat(y) && m1.d === 1 && m2.d === 1;
    const k = pow10(a, b);
    const e1 = cx(a),
      e2 = `${nd(b)}(${T}-x)`;
    const T4 = new StepTable(
      'w',
      [
        ['', { v: '男子', pen: 'c' }, { v: '女子', pen: 'd' }, '合わせて'],
        ['人数（人）', { v: 'x', at: 1 }, { v: `${T}-x`, at: 2 }, String(T)],
        ['自転車の割合', `${nd(p)}"%"`, `${nd(q)}"%"`, null],
        ['自転車（人）', { v: e1, at: 3 }, { v: e2, at: 4 }, nd(N)],
      ],
      { head: 'both', size: 13.5, rowH: 25 },
    );
    const w = good ? val(x) / T : 0.5;
    /** n：0 はじめ、1 男子 x、2 女子、3 男子の自転車、4 女子の自転車、5 方程式、6 数を入れた */
    const band = (n: number, y0: number): Block => {
      const num = n === 6;
      const c1 = w * val(a),
        c2 = (1 - w) * val(b);
      const parts: BarPart[] = [
        { n: c1, v: num ? nd(m1) : n >= 3 ? e1 : '', pen: 'c', fill: 0.5, ...(n === 3 ? { hot: true } : {}) },
        { n: w - c1, v: '', pen: 'c', fill: 0.1 },
        { n: c2, v: num ? nd(m2) : n >= 4 ? e2 : '', pen: 'd', fill: 0.5, ...(n === 4 ? { hot: true } : {}) },
        { n: 1 - w - c2, v: '', pen: 'd', fill: 0.1 },
      ];
      return bars('m', [{ parts, up: [{ of: [0, 1], v: `男子 ${num ? nd(x) : n >= 1 ? '#a{x}' : '？'} 人`, pen: 'c' }, { of: [2, 3], v: `女子 ${num ? nd(y) : n >= 2 ? `(${T}-x)` : '？'} 人`, pen: 'd' }] }], { y: y0, h: 28, size: 13 });
    };
    const fig = (n: number): Scene =>
      sheet(`全校生徒${T}人を、男子と女子に分けた帯と表。こい色が、自転車で通う人${['', '。男子を x人とする', '。女子は残りの人数', '。男子の自転車の人数を表した', '。女子の自転車の人数を表した', `。合わせて${td(N)}人`, '。数を入れて確かめた'][n]}`, [
        (y0) => band(n, y0),
        (y0) =>
          n === 6
            ? T4.at(9, { y: y0, set: { '1-1': nd(x), '1-2': nd(y), '3-1': nd(m1), '3-2': nd(m2) }, hot: ['3-1', '3-2', '3-3'], signs: { row: 3, v: ['+', '='] } })
            : n === 5
              ? T4.at(9, { y: y0, hot: ['3-1', '3-2', '3-3'], signs: { row: 3, v: ['+', '='] } })
              : T4.at(n, { y: y0, ask: n > 0 }),
      ]);
    s.draw(fig(0), { desc: 'こい色の所が、自転車で通う人。男子と女子の人数は、まだ分からない' });
    s.let('男子の人数', '人', {
      fig: fig(1),
      ng: [
        ['全校生徒の人数', `$${T}$ 人と、もう分かっているよ`],
        ['自転車で通う男子の人数', 'それも分からないけれど、きかれているのは男子全部の人数だよ'],
        ['男子の割合', `$${nd(p)}$% と、もう分かっているよ`],
      ],
      why: why('女子を x にしてもいいの？', 'いい。そのときは、男子が $(' + T + '-x)$ 人になる。**答えは同じ**になる。', [{ lines: eq(`${nd(a)}(${T}-x)+${cx(b)}`, nd(N)), note: '女子を $x$ 人としたときの方程式' }], 'とちゅうで、$x$ が男子か女子か分からなくならないように、はじめに書いておこう。'),
    });
    s.put(name('女子の人数', `${T}-x`), {
      label: '女子の人数を表す',
      goal: '残りの、女子の人数を x の式で書く',
      desc: `全校生徒 $${T}$ 人から、男子 $x$ 人をひいた残り`,
      fig: fig(2),
      quiz: askExp('女子の人数は、どれ？', `${T}-x`, [
        [`x-${T}`, `全校生徒のほうが多いよ。順番を見直そう`],
        ['x', '男子と女子が、同じ人数とはかぎらないよ'],
        [`${nd(N)}-x`, `$${nd(N)}$ 人は、自転車で通う人の数だよ`],
      ]),
    });
    s.b.group({
      label: '自転車の人数を x で表す',
      goal: '自転車で通う人数を、男子と女子で、それぞれ表す',
      desc: `男子は $${e1}$ 人、女子は $${e2}$ 人`,
      quiz: askExp('自転車で通う女子は、何人？', e2, [
        [cx(b), `女子全部の人数は、$(${T}-x)$ 人だよ`],
        [`${nd(b)}×${T}-x`, `$${nd(b)}$ は、$(${T}-x)$ の全部にかけるよ`],
        [`${nd(a)}(${T}-x)`, `女子の割合は、$${nd(q)}$% だよ`],
      ]),
    });
    s.b.step(name('自転車の男子', e1), {
      label: '自転車の男子を表す',
      desc: `男子 $x$ 人の $${nd(p)}$% だから、$x×${nd(a)}$`,
      fig: fig(3),
      why: why('割合どうしを、たしてはだめ？', `だめ。$${nd(p)}$% は**男子の**、$${nd(q)}$% は**女子の**割合。もとにする人数がちがう。`, [
        { lines: ctr(`${nd(p)}+${nd(q)}=${nd(qadd(p, q))}`), note: `全校生徒の $${nd(qadd(p, q))}$% が自転車、という意味にはならない` },
        { fig: fig(4), note: '人数に直してから、たす' },
      ], '割合は、**人数（量）に直してから**たし算をするよ。'),
    });
    s.b.step([name('自転車の男子', e1), name('自転車の女子', e2)], { label: '自転車の女子を表す', desc: `女子 $(${T}-x)$ 人の $${nd(q)}$% だから、$(${T}-x)×${nd(b)}$`, fig: fig(4) });
    s.equate(eq(`${e1}+${e2}`, nd(N)), {
      same: '自転車で通う人数',
      desc: `男子と女子を合わせると、$${nd(N)}$ 人`,
      fig: fig(5),
      quiz: [
        ...askSame('自転車の男子と女子を合わせた人数と、$' + nd(N) + '$ 人', [
          [`男子と女子を合わせた人数と、$${nd(N)}$ 人`, `男子と女子を合わせると、$${T}$ 人だよ`],
          ['自転車の男子の人数と、自転車の女子の人数', '同じだとは、書いていないよ'],
        ]),
        ...askEq(`${e1}+${e2}=${nd(N)}`, [
          [`${e1}+${e2}=${T}`, `左辺は、自転車で通う人の数だよ`],
          [`${e1}+${cx(b)}=${nd(N)}`, `女子は、$(${T}-x)$ 人だよ`],
          [`${nx(nd(p))}+${nd(q)}(${T}-x)=${nd(N)}`, `$${nd(p)}$% は $${nd(a)}$。百分率のままでは、かけられないよ`],
        ]),
      ],
      why: why('人数の合計で、式をつくらないの？', `$x+(${T}-x)=${T}$ は、どんな $x$ でも成り立つので、$x$ が決まらない。**まだ使っていない数**の $${nd(N)}$ を使う。`, [{ fig: fig(5), note: '表のいちばん下の行が、そのまま方程式になる' }], '問題に出てくる数のうち、使っていないものが無いか、見てみよう。'),
    });
    const K1 = qmul(a, Q(k)),
      K2 = qmul(b, Q(k)),
      NN = qmul(N, Q(k));
    if (k > 1) {
      const E = new LinEq(`${cx(K1)}+${nd(K2) === '1' ? '' : nd(K2)}(${T}-x)`, nd(NN));
      s.times100(E, {
        before: `${e1}+${e2}=${nd(N)}`,
        by: k,
        ng: [
          [`${cx(K1)}+${nd(K2)}(${T}-x)=${nd(N)}`, `右辺にも、$${k}$ をかけるよ`],
          [`${cx(K1)}+${nd(K2)}(${T * k}-${nx(k)})=${nd(NN)}`, `$${nd(b)}$ とかっこの中の両方にかけると、$${k * k}$ 倍になってしまうよ`],
          [`${cx(K1)}+${e2}=${nd(NN)}`, `左辺の、どの項にも $${k}$ をかけるよ`],
        ],
      });
      s.solve(E);
    } else s.solve(new LinEq(`${e1}+${e2}`, nd(N)));
    if (!good) {
      const out = x.n < 0 || y.n < 0;
      s.check(name('男子の人数', nd(x)), { ok: false, desc: out ? `男子か女子の人数が、負の数になってしまう` : '人数が、自然数にならない', why: whyFit('count', '人数') });
      const [lo, hi] = [qmul(val(a) < val(b) ? a : b, Q(T)), qmul(val(a) < val(b) ? b : a, Q(T))];
      return s.none('この数だと、あてはまる人数は無い', {
        desc: '割合か人数の数を、見直そう',
        check: out ? `全部が女子でも男子でも、自転車で通う人は $${nd(lo)}$ 人から $${nd(hi)}$ 人の間。$${nd(N)}$ 人には、ならない。` : `計算では、男子は $${nd(x)}$ 人。割合や人数を変えると、自然数になる。`,
      });
    }
    s.check(ctr(`${nd(m1)}+${nd(m2)}=${nd(N)}`), { desc: `男子の $${nd(p)}$% は $${nd(m1)}$ 人、女子の $${nd(q)}$% は $${nd(m2)}$ 人。合計も合う`, fig: fig(6), why: whyFit('count', '人数') });
    s.answer(`男子 **${td(x)} 人**、女子 **${td(y)} 人**`, {
      desc: `女子は $${T}-${nd(x)}=${nd(y)}$（人）`,
      quiz: choose('きかれたことに、どう答える？', `男子 $${nd(x)}$ 人、女子 $${nd(y)}$ 人`, [
        nd(x) !== nd(y) && [`男子 $${nd(y)}$ 人、女子 $${nd(x)}$ 人`, '$x$ は、どちらの人数だったかな？'],
        [`$${nd(x)}$ 人`, '女子の人数も、きかれているよ'],
        [`男子 $${nd(m1)}$ 人、女子 $${nd(m2)}$ 人`, 'それは、自転車で通う人の数だよ'],
      ]),
    });
    const all = qmul(b, Q(T)),
      d = qsub(N, all),
      dv = qsub(a, b);
    return s.done({ check: `べつの考え方：もし全員が女子なら、自転車の人は $${T}×${nd(b)}=${nd(all)}$ 人で、$${nd(qabs(d))}$ 人${d.n > 0 ? '足りない' : '多い'}。$100$ 人を男子に変えるごとに $${nd(qabs(qmul(dv, Q(100))))}$ 人${dv.n > 0 ? 'ふえる' : 'へる'}ので、男子は $${nd(x)}$ 人。` });
  },
};
