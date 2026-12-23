/* 仕事の量の問題（全体を 1 と考える）。1人だと□日と□日かかる仕事を、2人ですると何日か。
 * はじめの何日かを、A さんだけでする問題も同じ形で解ける。 */
import { Q, lcm, qadd, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { LinEq } from '../../kit/algebra.ts';
import { choose, why } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { Story, asDecimal, askEq, askExp, askSame, name } from '../../kit/story.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { PW, at, bars, boxAt, sheet, wOf, type BarPart, type Block } from '../../figure/story.ts';
import { seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { nMx } from '../../math/num.ts';
import { about, bd, nd, num as val, nx, type Word } from './word.ts';

/** 名前の列の幅と、帯の幅・太さ */
const NW = 48,
  BW = PW - NW - 2,
  H = 30;

/** 仕事の全体を1本の帯で表し、1日分ずつに区切る。pre は先に1人でした日数、done はそのあとの日数。
 *  one は、はじめの1マスを目立たせて横に書く文字。v は、帯のまん中に書く文字 */
function job(id: string, y: number, who: string, pen: Pen, total: number, o: { pre?: number; done?: number; one?: string; v?: string } = {}): El[] {
  const x0 = NW + 1,
    u = BW / total,
    pre = o.pre ?? 0,
    done = o.done ?? 0;
  const els: El[] = [
    txt(`${id}-n`, at(0, y + H / 2), who, { size: 13.5, anchor: 'l', bold: true, pen, enter: 'none' }),
    boxAt(`${id}-o`, x0, y, BW, H, { pen, fill: 0.06, w: 1.8, enter: 'none' }),
    boxAt(`${id}-p`, x0, y, pre * u, H, { pen: 'b', fill: 0.42, line: false, enter: 'none', ...(pre > 0 ? {} : { o: 0 }) }),
    boxAt(`${id}-f`, x0 + pre * u, y, done * u, H, { pen, fill: 0.45, line: false, enter: 'none', ...(done > 0 ? {} : { o: 0 }) }),
  ];
  if (u > 2.4) for (let k = 1; k < total; k++) els.push(seg(`${id}-c${k}`, at(x0 + k * u, y + 1), at(x0 + k * u, y + H - 1), { pen, w: 1.2, o: 0.55, enter: 'none' }));
  if (o.one) {
    const w = wOf(o.one, 13);
    els.push(boxAt(`${id}-1`, x0, y, Math.max(3, u), H, { pen, fill: 0.45, w: 2.4, hot: true }), txt(`${id}-t`, at(Math.min(x0 + BW - w / 2 - 6, x0 + u + w / 2 + 9), y + H / 2), o.one, { size: 13, bold: true, pen, box: true }));
  } else if (o.v) els.push(txt(`${id}-t`, at(x0 + BW / 2, y + H / 2), o.v, { size: 13, bold: true, box: true, ...(o.v.includes('#') ? {} : { pen }) }));
  return els;
}

const UNIT = { day: '日', hour: '時間', min: '分' } as const;
type U = (typeof UNIT)[keyof typeof UNIT];
interface Work {
  a: number;
  b: number;
  /** はじめに A さんだけでする日数。無ければ 0 */
  t: number;
  u: U;
}
export const work: Word<Work> = {
  kind: {
    k: 'work',
    name: '仕事の量',
    group: '平均・仕事の量',
    sub: '1人だと6日と12日。2人だと？',
    form: 'ある仕事を1人ですると、\nA さんは {0}、B さんは {1}\n{a}かかる。\nはじめの {2} は A さんだけで、\nそのあとは2人でする。\n2人でするのは、どれだけ？',
    f: [
      { name: 'A さんが1人でかかる時間', ops: '', size: 's' },
      { name: 'B さんが1人でかかる時間', ops: '', size: 's' },
      { name: 'はじめに A さんだけでする時間', ops: '', size: 's' },
    ],
    o: [{ name: '単位', items: [{ v: 'day', t: '日' }, { v: 'hour', t: '時間' }, { v: 'min', t: '分' }] }],
    ex: [vals('work', [6, 12, ''], ['day']), vals('work', [10, 15, ''], ['day']), vals('work', [12, 24, 3], ['day'])],
    note: '「はじめの…」は、空けておいてもよい（はじめから2人でする問題になる）',
  },
  make: (t) =>
    until(() => {
      const [p, q] = t.pick([[3, 6], [4, 12], [6, 12], [8, 24], [10, 15], [12, 24], [9, 18], [15, 30], [20, 30], [12, 36], [18, 36], [20, 60], [30, 60], [24, 40], [30, 45]]);
      const [a, b] = t.chance(0.4) ? [q, p] : [p, q];
      const pre = t.chance(0.3) ? t.ri(1, Math.min(10, a - 1)) : 0;
      const x = ((a - pre) * b) / (a + b);
      if (x % 1 || x < 2) return null;
      const u = Math.max(a, b) > 40 ? 'min' : t.pick(['day', 'day', 'hour', 'min'] as const);
      return vals('work', [a, b, pre || ''], [u]);
    }),
  read: (v) => {
    const u = UNIT[rOpt(v, 0, ['day', 'hour', 'min'] as const)];
    const a = rInt(v.f[0], `A さんが1人でかかる${u === '日' ? '日数' : '時間'}`, { min: 1, max: 1000 }),
      b = rInt(v.f[1], `B さんが1人でかかる${u === '日' ? '日数' : '時間'}`, { min: 1, max: 1000 }),
      t = v.f[2].length ? rInt(v.f[2], `はじめに A さんだけでする${u === '日' ? '日数' : '時間'}`, { min: 0, max: 1000 }) : 0;
    if (t >= a) throw new UserError(`A さんは ${a}${u}で全部を終わらせてしまいます。はじめの${u === '日' ? '日数' : '時間'}を短くしてください`);
    return { a, b, t, u };
  },
  text: (p) => `1人だと${p.a}${p.u}と${p.b}${p.u}かかる仕事を、${p.t ? `A が${p.t}${p.u}したあと` : ''}2人でする`,
  ask: ({ a, b, t, u }) => `ある仕事を1人ですると、A さんは $${a}$ ${u}、B さんは $${b}$ ${u}かかる。${t ? `はじめの $${t}$ ${u}は A さんが1人でして、残りを2人でした。2人でしたのは何${u}？` : `この仕事を2人ですると、何${u}で終わる？`}`,
  start: ({ t, u }) => (t ? `2人でした${u === '日' ? '日数' : '時間'}を求める` : `2人ですると、何${u}で終わるかを求める`),
  solve({ a, b, t, u }) {
    const s = new Story();
    const [ra, rb] = [Q(1, a), Q(1, b)],
      rest = qsub(Q(1), Q(t, a));
    const x = qdiv(rest, qadd(ra, rb)),
      X = val(x);
    const [ga, gb] = [qmul(ra, x), qmul(rb, x)];
    const D = u === '日' ? '日数' : '時間',
      one = `1${u}分`;
    const ea = `[x/${a}]`,
      eb = `[x/${b}]`,
      /* 先に1人でした分。約分した形にそろえる（方程式でも、約分した形で出るため） */
      et = nMx(Q(t, a));
    /* 数を入れたときの分数。約分しないほうが、「12 のうちの 4」が見える */
    const part = (n: Rat, d: number, g: Rat): string => (n.d === 1 ? `[${n.n}/${d}]` : nMx(g));
    /* 表す順番。先に1人でした分があれば、1つふえる */
    const [PRE, AX, BX, EQ, NUM] = t ? [4, 5, 6, 7, 8] : [-1, 4, 5, 6, 7];

    /** 2人の帯。da・db は、A さんと B さんがした量（全体を 1 として） */
    const both = (y: number, da: number, db: number, o: { a?: string; b?: string; rest?: string; pre?: string; hot?: 'a' | 'b' | 'p' | 'all'; sum?: string; moving?: boolean }): Block => {
      const left = 1 - t / a - da - db;
      /* のびている途中のせまい部分には、文字を書かない（帯の下へ出たり入ったりして、ちらつくため） */
      const fits = (v: string | undefined, n: number): string => (!v || (o.moving && n * BW < wOf(v, 13.5) + 12) ? '' : v);
      const parts: BarPart[] = [
        ...(t ? [{ n: t / a, v: o.pre ?? '', pen: 'b' as Pen, fill: 0.42, id: 'pre', ...(o.hot === 'p' ? { hot: true } : {}) }] : []),
        { n: da, v: fits(o.a, da), pen: 'c', fill: 0.45, id: 'pa', ...(o.hot === 'a' ? { hot: true } : {}) },
        { n: db, v: fits(o.b, db), pen: 'd', fill: 0.45, id: 'pb', ...(o.hot === 'b' ? { hot: true } : {}) },
        { n: left > 1e-6 ? left : 0, v: fits(o.rest, left), pen: 'g', fill: 0.05, id: 'rest' },
      ];
      return bars('tw', [{ name: '2人で', parts, down: [{ of: [0, parts.length - 1], v: o.sum ?? '仕事の全体 = 1', ...(o.hot === 'all' ? { pen: 'b', hot: true } : {}) }] }], { y, h: H, nameW: NW, size: 13.5, max: 1 });
    };
    /** n：0 はじめ、1 x、2 A の1日分、3 B の1日分、（PRE 先に1人でした分）、AX・BX x 日分、EQ 方程式、NUM 数を入れた。k は、のびている途中（0〜1） */
    const fig = (n: number, k: number = 1): Scene => {
      const num = n === NUM;
      const xa = n >= AX ? X * (n === AX ? k : 1) : 0,
        xb = n >= BX ? X * (n === BX ? k : 1) : 0;
      return sheet(`仕事の全体を1本の帯で表した図。A さんは${a}${u}、B さんは${b}${u}で全部になる${n >= EQ ? '。2人の分を合わせると、ちょうど全体になる' : n >= 2 ? `。1マスが${one}` : ''}`, [
        (y) => ({
          els: job('ja', y, '"A さん"', 'c', a, {
            ...(n >= 4 && t ? { pre: t } : {}),
            done: xa,
            ...(n === 2 ? { one: `${one} [1/${a}]` } : n === 3 ? { one: `[1/${a}]` } : { v: n < 2 ? `${a} ${u}で全部` : n === PRE ? `先に ${t} ${u}` : num ? `${nd(x).includes('[') ? '' : `${nd(x)} ${u}で `}${part(x, a, ga)}` : `x ${u}で ${ea}` }),
          }),
          h: y + H,
        }),
        (y) => ({
          els: job('jb', y, '"B さん"', 'd', b, {
            done: xb,
            ...(n === 3 ? { one: `${one} [1/${b}]` } : n >= 4 && n < BX ? { one: `[1/${b}]` } : { v: n < 3 ? `${b} ${u}で全部` : num ? `${nd(x).includes('[') ? '' : `${nd(x)} ${u}で `}${part(x, b, gb)}` : `x ${u}で ${eb}` }),
          }),
          h: y + H,
        }),
        (y) =>
          both(y, n >= AX ? val(ga) * (n === AX ? k : 1) : 0, n >= BX ? val(gb) * (n === BX ? k : 1) : 0, {
            ...(t ? { pre: n >= PRE ? et : `先に A` } : {}),
            ...(n >= AX ? { a: num ? part(x, a, ga) : ea } : {}),
            ...(n >= BX ? { b: num ? part(x, b, gb) : eb } : {}),
            rest: n >= AX ? '？' : t ? `残りを ${n ? '#a{x} ' : '？'}${u}で` : `${n ? '#a{x} ' : '？'}${u}で全部`,
            moving: k < 1,
            ...(n === PRE ? { hot: 'p' } : n === AX ? { hot: 'a' } : n === BX ? { hot: 'b' } : n >= EQ ? { hot: 'all' } : {}),
          }),
      ]);
    };
    /** なぜ？の動く図。2人がはじめてから d 日たったところ */
    const run = (d: number, label: string): Scene =>
      sheet(d >= X - 1e-9 ? '2人の分が、全体の帯をちょうどうめた図' : '2人の分が、全体の帯をうめていく図', [
        (y) => ({ els: job('ja', y, '"A さん"', 'c', a, { ...(t ? { pre: t } : {}), done: d }), h: y + H }),
        (y) => ({ els: job('jb', y, '"B さん"', 'd', b, { done: d }), h: y + H }),
        (y) => both(y, d / a, d / b, { ...(t ? { pre: '' } : {}), sum: label }),
      ]);

    s.draw(fig(0), { desc: `仕事の全体を、1本の帯で表す。A さんは $${a}$、B さんは $${b}$ に区切った` });
    s.let(`2人でする${D}`, u, {
      fig: fig(1),
      desc: `2人で $x$ ${u}すると、${t ? '残りが' : '仕事が'}全部終わる`,
      ng: [
        [`A さんが1人でする${D}`, `$${a}$ ${u}と、もう分かっているよ`],
        ['仕事の全体の量', '全体は 1 と考えるので、x にしなくていいよ'],
        [`2人の${D}の合計`, '同時にするので、たさなくていいよ'],
      ],
    });
    s.b.group({
      label: `${one}の仕事の量`,
      goal: `全体を 1 として、1${u}にする量を分数で表す`,
      desc: `1${u}に、A さんは全体の $[1/${a}]$、B さんは全体の $[1/${b}]$`,
      quiz: askExp(`A さんが1${u}にする量は、全体のどれだけ？`, `[1/${a}]`, [
        [String(a), `$${a}$ は、全部を終えるのにかかる${D}だよ`],
        a !== b && [`[1/${b}]`, 'それは、B さんの分だよ'],
        ['1', '$1$ は、仕事の全体だよ'],
      ]),
    });
    s.b.step(name(`Aの${one}`, `1÷${a}=[1/${a}]`), {
      label: `A さんの${one}`,
      desc: `全体の $1$ を、$${a}$ ${u}で同じに分けた1つ分`,
      fig: fig(2),
      why: why('仕事の全体を、なぜ 1 にするの？', '仕事の大きさが、書いていないから。全体を 1 と考えると、**1' + u + '分を分数で表せる**。', [{ lines: ctr(`1÷${a}=[1/${a}]`), note: `$${a}$ ${u}で全部だから、1${u}分は $${a}$ 等分した1つ分` }, { text: '本を1冊読むときも、そうじをするときも、同じ式になる。' }], `1${u}分を $${a}$ としないこと。$${a}$ は、かかる${D}だよ。`),
    });
    s.b.step([name(`Aの${one}`, `[1/${a}]`), name(`Bの${one}`, `1÷${b}=[1/${b}]`)], { label: `B さんの${one}`, desc: `全体の $1$ を、$${b}$ ${u}で同じに分けた1つ分`, fig: fig(3) });
    if (t)
      s.put(name('先に A がした量', `[1/${a}]×${t}=${t > 1 && et !== `[${t}/${a}]` ? `[${t}/${a}]=` : ''}${et}`), {
        label: '先に1人でした量',
        goal: `はじめの ${t} ${u}で、どれだけ終わったか`,
        desc: `A さんが1人で $${t}$ ${u}した分。全体の $${et}$`,
        fig: fig(PRE),
        quiz: askExp(`A さんがはじめの $${t}$ ${u}でした量は？`, et, [
          [String(t), `$${t}$ は${D}。$[1/${a}]$ の $${t}$ つ分を、分数で書こう`],
          a !== b && [`[${t}/${b}]`, 'B さんは、まだ始めていないよ'],
          [`[1/${a}]`, `それは、1${u}分だけだよ`],
        ]),
        ...(t > 1 ? {} : { why: why(`先にした ${t} ${u}分も、式に入れるの？`, '入れる。**先にした分も、全体の一部**だから。', [{ text: '入れわすれると、2人の分だけで全体になり、日数が長くなってしまう。' }]) }),
      });
    s.b.group({
      label: `x ${u}でする量を表す`,
      goal: `2人が x ${u}でする量を、x の式で書く`,
      desc: `A さんは $${ea}$、B さんは $${eb}$`,
      quiz: askExp(`A さんが $x$ ${u}でする量は？`, ea, [
        [nx(a), `1${u}分は $[1/${a}]$ だよ。それに $x$ をかけよう`],
        [`x+[1/${a}]`, `毎${u}、同じ量をくり返すので、かけ算だよ`],
        a !== b && [eb, 'それは、B さんの分だよ'],
      ]),
    });
    s.b.step(name(`Aの量`, `[1/${a}]×x=${ea}`), {
      label: 'A さんの量を表す',
      desc: `1${u}に $[1/${a}]$ ずつ、$x$ ${u}分`,
      fig: fig(AX),
      tween: (k) => fig(AX, k),
      ms: 1500,
      why: why(`1${u}分に、なぜ x をかけるの？`, `1${u}に、いつも**同じ量ずつ**進むから。`, [{ lines: ctr(`[1/${a}]×2=[2/${a}]`), note: `$2$ ${u}なら、$[1/${a}]$ の $2$ つ分` }, { lines: ctr(`[1/${a}]×x=${ea}`), note: `$x$ ${u}なら、$x$ つ分` }]),
    });
    s.b.step([name('Aの量', ea), name('Bの量', `[1/${b}]×x=${eb}`)], { label: 'B さんの量を表す', desc: `1${u}に $[1/${b}]$ ずつ、$x$ ${u}分`, fig: fig(BX), tween: (k) => fig(BX, k), ms: 1500 });

    const E = new LinEq(`${t ? `${et}+` : ''}${ea}+${eb}`, '1');
    /* 数が整数で小さければ1日ずつ、そうでなければ4つに分けて見せる */
    const days = x.d === 1 && x.n <= 6 ? Array.from({ length: x.n + 1 }, (_, i) => i) : [0, 1, 2, 3, 4].map((i) => (X * i) / 4);
    const mark = (d: number, i: number): string => (i === 0 ? (t ? `先に A さんが ${t} ${u}` : 'はじめ') : x.d === 1 && x.n <= 6 ? `2人で ${d} ${u}` : i === days.length - 1 ? '全部うまった' : '2人でしている');
    s.equate(E.line(), {
      same: '仕事の量',
      desc: `${t ? '先にした分と、' : ''}2人がした量を合わせると、ちょうど全体の $1$ になる`,
      fig: fig(EQ),
      quiz: [
        ...askSame(`${t ? '先にした分と、' : ''}2人がした量を合わせたものと、仕事の全体`, [
          ['A さんがした量と、B さんがした量', a === b ? '2人の量が等しいだけでは、全体にならないよ' : `1${u}にする量がちがうので、同じにはならないよ`],
          [`2人の${D}をたした数と、x`, '2人でするのだから、1人のときより早く終わるはずだよ'],
        ]),
        ...askEq(E.text(), [
          t ? [`${ea}+${eb}=1`, `先に A さんがした分を、わすれているよ`] : [`x=${a}+${b}`, '2人でするのに、1人のときより長くかかるのはおかしいよ'],
          [`${t ? `${t}+` : ''}${nx(a)}+${nx(b)}=1`, `$${a}$ と $${b}$ は、かかる${D}。1${u}分の量は、分数だよ`],
          [`${t ? `${et}+` : ''}${ea}+${eb}=${lcm(a, b)}`, '右辺は、仕事の全体。全体は 1 と考えているよ'],
        ]),
      ],
      why: why('なぜ、右辺は 1 なの？', `2人がした量が、**ちょうど全体**になったときが、仕事の終わりだから。`, [{ play: days.map((d, i) => run(d, mark(d, i))), note: `2人の分が、いちばん下の帯にたまっていく。全部うまったら、終わり` }], `${D}どうしは、たさない。$${a}+${b}=${a + b}$ ${u}では、1人でするより長くなってしまう。`),
    });
    s.solve(E);
    const fast = Math.min(a, b);
    s.check(ctr(`${t ? `${et}+` : ''}${part(x, a, ga)}+${part(x, b, gb)}=1`), {
      desc: `${asDecimal(x)}${t ? '先にした分と合わせて' : '2人の分を合わせて'}、ちょうど全体の $1$ になる`,
      fig: fig(NUM),
      why: why('答えが合いそうか、どう見当をつけるの？', `2人でするのだから、**1人でするより早い**はず。`, [{ text: t ? `A さん1人なら、残りはあと $${a - t}$ ${u}。それより短くなっているかを見る。` : `速いほうの $${fast}$ ${u}より、短くなっているかを見る。` }, t ? { text: '長くなっていたら、どこかでまちがえている。' } : { text: `$${a}+${b}=${a + b}$ ${u}や、平均の $${nd(Q(a + b, 2))}$ ${u}は、${a === b ? '短くならない' : `$${fast}$ ${u}より長い`}ので、ちがうと分かる。` }], '計算をまちがえても、この見当をつけておくと、気づけるよ。'),
    });
    s.answer(`2人で${t ? 'したのは' : 'すると'} **${bd(x)} ${u}**${about(x, u)}`, {
      desc: `$x$ は、2人でする${D}だった`,
      quiz: choose('きかれたことに、どう答える？', `$${nd(x)}$ ${u}`, [
        t ? [`$${nd(qadd(x, Q(t)))}$ ${u}`, `それは、A さんが働いた${D}の合計だよ`] : [`$${nd(qmul(x, Q(2)))}$ ${u}`, '2人は同時に働くので、2倍しなくていいよ'],
        [`$${part(x, a, ga)}$`, `それは、A さんがした量だよ`],
        [`$${nd(Q(a + b, 2))}$ ${u}`, `それは、2人の${D}の平均だよ`],
      ]),
    });
    const l = lcm(a, b),
      [p, q] = [l / a, l / b];
    return s.done({ check: `べつの考え方：仕事の全体を $${l}$ 個とすると、1${u}に A さんは $${p}$ 個、B さんは $${q}$ 個。${t ? `先に $${p * t}$ 個終わり、残りは $${l - p * t}$ 個。` : ''}2人で1${u}に $${p + q}$ 個だから、$${l - p * t}÷${p + q}=${nd(x)}$ ${u}。` });
  },
};
