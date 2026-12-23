/* 速さ・時間・道のりの問題（後半）。
 *   trip 往復（時間の和・差。分と時間をそろえる手がある）   way とちゅうで速さが変わる   late 予定よりおくれる・早い */
import { Q, lcm, qadd, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { LinEq } from '../../kit/algebra.ts';
import { choose, why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { Story, askEq, askExp, askSame, name, whyFit } from '../../kit/story.ts';
import type { Why } from '../../kit/theme.ts';
import { rInt, rNum, rOpt, vals } from '../../kit/vals.ts';
import { PW, Road, StepTable, at, bars, brace, sheet, wOf, type BarRow, type Block, type Mover } from '../../figure/story.ts';
import { seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { byM, whyDist } from './speed.ts';
import { nMx } from '../../math/num.ts';
import { bd, nd, num as val, sp, td, nx, type Word } from './word.ts';

export const byK = (v: number): Mover => (v <= 8 ? 'walk' : v <= 28 ? 'bike' : 'car');
/** 往復の図。1本の道の下に、行きと帰りの矢印を引く。いま考えているほうを、こくする */
export function bothWays(R: Road, o: { v1: number; v2: number; su: 'm' | 'km' }, where: number, back: boolean, go: boolean, bk: boolean): Block {
  const y1 = R.Y(0) + 15,
    y2 = R.Y(0) + 35,
    V = o.su === 'm' ? '分速' : '時速',
    by = o.su === 'm' ? byM : byK;
  const line = (id: string, y: number, a: number, b: number, v: string, pen: Pen, on: boolean): El[] => [
    seg(`r-${id}`, at(R.X(a) + (b > a ? 4 : -4), y), at(R.X(b) + (b > a ? -6 : 6), y), { pen, w: on ? 2.8 : 2, ends: '>', enter: 'none', ...(on ? {} : { o: 0.55 }) }),
    txt(`r-${id}-t`, at(PW / 2, y), v, { size: 13, pen, bold: true, box: true }),
  ];
  return {
    els: [
      ...R.base(),
      ...line('go', y1, 0, R.o.len, `"行き ${V}" ${o.v1} '${o.su}'`, 'c', go),
      ...line('bk', y2, R.o.len, 0, `"帰り ${V}" ${o.v2} '${o.su}'`, 'd', bk),
      ...R.walk('p', where, 0, { pen: back ? 'd' : 'c', by: by(back ? o.v2 : o.v1), dir: back ? -1 : 1 }),
    ],
    h: y2 + 9,
  };
}

/** 道のりを、1分（1時間）分ずつに区切って、時間を数える図 */
export const whyTime = (v: number, u: string, tu: string): Why =>
  why('時間は、なぜわり算なの？', `時間 ＝ 道のり ÷ 速さ。道のりの中に、**1${tu}分が何回入るか**を数えるから。`, [
    { fig: sheet(`${v * 5}${u} を、1${tu}に進む ${v}${u} ずつに区切った帯`, [(y) => bars('dv', [{ parts: Array.from({ length: 5 }, (_, i) => ({ n: 1, v: `${v}`, pen: 'c' as Pen, id: `p${i}` })), up: [{ of: [0, 4], v: `${v * 5} '${u}'` }] }], { y })]), note: `$${v * 5}$ ${u} なら、$${v * 5}÷${v}=5$ ${tu}` },
    { lines: ctr(`x÷${v}=[x/${v}]`), note: `$x$ ${u} でも、同じように $${v}$ でわる` },
  ], '速さ・時間・道のりのどれを出すかで、かけ算かわり算かが変わる。**小さい数で試して**、確かめよう。');

/* ---- trip：往復 ---- */

interface Trip {
  v1: number;
  v2: number;
  T: Rat;
  cond: 'sum' | 'diff';
  su: 'm' | 'km';
  tu: 'min' | 'hour';
}
export const trip: Word<Trip> = {
  kind: {
    k: 'trip',
    name: '往復する',
    group: '速さ・時間・道のり',
    sub: '行きと帰りで速さがちがう',
    form: '同じ道を往復する。\n速さは{a}で、\n行きは {0}、帰りは {1}。\n{b}は\n{2} {c}',
    f: [
      { name: '行きの速さ', ops: '', size: 's' },
      { name: '帰りの速さ', ops: '', size: 's' },
      { name: '時間', keys: ['frac'], ops: '.', size: 's' },
    ],
    o: [
      { name: '速さの単位', items: [{ v: 'm', t: '分速 m' }, { v: 'km', t: '時速 km' }] },
      { name: '分かっている時間', items: [{ v: 'sum', t: '往復の時間' }, { v: 'diff', t: '時間の差' }] },
      { name: '時間の単位', items: [{ v: 'min', t: '分' }, { v: 'hour', t: '時間' }] },
    ],
    ex: [vals('trip', [60, 80, 35], ['m', 'sum', 'min']), vals('trip', [4, 6, 50], ['km', 'sum', 'min']), vals('trip', [50, 75, 8], ['m', 'diff', 'min'])],
    note: '速さと時間の単位がちがうときは、そろえてから計算する',
  },
  make: (t) =>
    until(() => {
      const km = t.chance(0.42),
        diff = t.chance(0.4);
      const v1 = km ? t.pick([3, 4, 4, 5, 6, 10, 12, 30, 40]) : t.pick([50, 60, 60, 70, 75, 80, 90, 100]),
        v2 = km ? t.pick([4, 5, 6, 12, 15, 20, 40, 60]) : t.pick([60, 75, 80, 90, 100, 120, 150, 180]);
      if (v1 === v2 || (km && Math.max(v1, v2) > 4 * Math.min(v1, v2))) return null;
      /* 分母をはらうとき、大きすぎる数（900倍など）にならない速さの組だけにする */
      if (lcm(v1, v2) > 300) return null;
      const x = km ? t.ri(2, Math.max(v1, v2) >= 30 ? 60 : 15) : t.ri(6, 36) * 100;
      const t1 = (km ? 60 : 1) * x,
        a = t1 / v1,
        b = t1 / v2;
      if (a % 1 || b % 1) return null;
      const m = diff ? Math.abs(a - b) : a + b;
      if (m < 3 || m > (km ? 300 : 90)) return null;
      const hour = km && m % 30 === 0 && t.chance(0.6);
      return vals('trip', [v1, v2, hour ? (m % 60 ? String(m / 60) : m / 60) : m], [km ? 'km' : 'm', diff ? 'diff' : 'sum', hour ? 'hour' : 'min']);
    }),
  read: (v) => {
    const su = rOpt(v, 0, ['m', 'km'] as const),
      cond = rOpt(v, 1, ['sum', 'diff'] as const),
      tu = rOpt(v, 2, ['min', 'hour'] as const);
    const v1 = rInt(v.f[0], '行きの速さ', { min: 1, max: 10000 }),
      v2 = rInt(v.f[1], '帰りの速さ', { min: 1, max: 10000 }),
      T = rNum(v.f[2], '時間', { pos: true, max: v.o[2] === 'hour' ? 100 : 3000 });
    if (cond === 'diff' && v1 === v2) throw new UserError('行きと帰りの速さが同じだと、時間の差は 0 です。ちがう速さにしてください');
    return { v1, v2, T, cond, su, tu };
  },
  text: (p) => `行き${p.su === 'm' ? '分' : '時'}速${p.v1}${p.su}・帰り${p.su === 'm' ? '分' : '時'}速${p.v2}${p.su}で、${p.cond === 'sum' ? '往復' : '差が'}${td(p.T)}${p.tu === 'min' ? '分' : '時間'}`,
  ask: ({ v1, v2, T, cond, su, tu }) => {
    const V = su === 'm' ? '分速' : '時速',
      far = su === 'km' && Math.max(v1, v2) >= 25 ? '海' : '図書館',
      tt = `$${nd(T)}$ ${tu === 'min' ? '分' : '時間'}`;
    return `家と${far}の間を往復した。行きは${V} $${v1}$ ${su}、帰りは${V} $${v2}$ ${su} で進むと、${cond === 'sum' ? `往復で ${tt}かかった` : `${v1 < v2 ? '行きは帰り' : '帰りは行き'}より ${tt}多くかかった`}。家から${far}までの道のりは何 ${su}？`;
  },
  start: (p) => `家から行き先までの道のりを求める（${p.su}）`,
  solve(p) {
    const { v1, v2, T, cond, su, tu } = p,
      s = new Story();
    const sum = cond === 'sum',
      V = su === 'm' ? '分速' : '時速',
      TU = su === 'm' ? '分' : '時間',
      raw = tu === 'min' ? '分' : '時間',
      far = su === 'km' && Math.max(v1, v2) >= 25 ? '海' : '図書館';
    /* 速さの単位に合わせた時間 */
    const conv = raw !== TU,
      TT = !conv ? T : su === 'km' ? qdiv(T, Q(60)) : qmul(T, Q(60));
    const inv = sum ? qadd(Q(1, v1), Q(1, v2)) : qsub(Q(1, Math.min(v1, v2)), Q(1, Math.max(v1, v2)));
    const x = qdiv(TT, inv);
    const [t1, t2] = [qdiv(x, Q(v1)), qdiv(x, Q(v2))];
    /* 片方だけが分数だと見くらべにくいので、どちらかが割り切れなければ、両方とも分数で書く */
    const frac = [t1, t2, TT].some((q) => nd(q).includes("["));
    const tf = (q: Rat): string => (frac ? nMx(q) : nd(q));
    const e1 = `[x/${v1}]`,
      e2 = `[x/${v2}]`,
      /* 差は、おそいほうの時間 − 速いほうの時間 */
      eL = sum ? `${e1}+${e2}` : v1 < v2 ? `${e1}-${e2}` : `${e2}-${e1}`;
    const R = new Road('r', { len: 100, places: [{ name: '家', icon: 'house' }, { name: far, icon: far === '海' ? 'flag' : 'bldg' }] });
    const T3 = new StepTable(
      'w',
      [
        ['', '行き', '帰り', sum ? '合わせて' : '時間の差'],
        ['道のり', { v: `x '${su}'`, at: 1 }, { v: `x '${su}'`, at: 1 }, null],
        ['時間', { v: `${e1} ${TU}`, at: 2 }, { v: `${e2} ${TU}`, at: 3 }, conv ? `${nd(T)} ${raw}` : `${nd(T)} ${TU}`],
      ],
      { head: 'both', size: 13.5, rowH: 25 },
    );
    /** where：いまの人の場所（0 家、100 行き先）。back なら帰り道 */
    const road = (where: number, back: boolean, n: number): Block => bothWays(R, p, where, back, n >= 2, n >= 3);
    const alt = `家から${far}まで、行きは${V}${v1}${su}、帰りは${V}${v2}${su}で往復する図`;
    /** n：0 はじめ、1 x、2 行きの時間、3 帰りの時間、4 単位をそろえた、5 方程式、6 数を入れた */
    const fig = (n: number, w?: [number, boolean]): Scene => {
      const [where, back] = w ?? (n < 2 ? [0, false] : n === 2 ? [100, false] : [0, true]);
      const cT: Record<string, { v: string; fill?: Pen; bold?: boolean }> = n >= 4 && conv ? { '2-3': { v: `${nd(TT)} ${TU}`, ...(n === 4 ? { fill: 'a', bold: true } : {}) } } : {};
      /* 差の問題で、時間の長いほうが右にあるときは、式の順番（長い − 短い）と表の順番が合わないので、記号は出さない */
      const signs = sum || v1 < v2 ? { signs: { row: 2, v: [sum ? '+' : '-', '='] } } : {};
      const tab = (y: number): Block =>
        n === 6
          ? T3.at(9, { y, set: { '1-1': `${nd(x)} '${su}'`, '1-2': `${nd(x)} '${su}'`, '2-1': `${tf(t1)} ${TU}`, '2-2': `${tf(t2)} ${TU}`, ...cT }, hot: ['2-1', '2-2', '2-3'], ...signs })
          : n === 5
            ? T3.at(9, { y, set: cT, hot: ['2-1', '2-2', '2-3'], ...signs })
            : T3.at(Math.min(n, 3 + (n === 4 ? 1 : 0)), { y, ask: n > 0 && n < 3, set: cT });
      return sheet(`${alt}${['', `。道のりは、どちらも x ${su}`, '。行きにかかる時間', '。帰りにかかる時間', '。時間の単位をそろえた', sum ? '。行きと帰りの時間を合わせる' : '。行きと帰りの時間の差', `。道のりは ${td(x)}${su}`][n]}`, [() => road(where, back, n), tab]);
    };
    s.draw(fig(0), { desc: `行きも帰りも、道のりは同じ。${sum ? '往復の時間' : '時間の差'}だけが分かっている` });
    s.let(`家から${far}までの道のり`, su, {
      fig: fig(1),
      desc: `行きも帰りも同じ道だから、道のりは、どちらも $x$ ${su}`,
      ng: [
        ['行きの速さ', `${V} $${v1}$ ${su} と、もう分かっているよ`],
        [sum ? '往復にかかった時間' : '時間の差', `$${nd(T)}$ ${raw}と、もう分かっているよ`],
        ['行きにかかった時間', 'それも分からないけれど、きかれているのは道のりだよ'],
      ],
      why: why('道のりを x にすると、どうなるの？', '行きと帰りの**時間が、どちらも x の分数**で書ける。', [{ text: `時間の${sum ? '合計' : '差'}が分かっているので、2つの時間を $x$ で書けば、方程式ができる。` }], '行きと帰りで、文字を分けないこと。同じ道なら、道のりは同じ $x$。'),
    });
    s.b.group({
      label: '時間を x で表す',
      goal: '行きと帰りの時間を、x の式で書く',
      desc: `行きは $${e1}$ ${TU}、帰りは $${e2}$ ${TU}`,
      quiz: askExp('行きにかかった時間は、どれ？', e1, [
        [nx(v1), `時間 ＝ 道のり ÷ 速さ。かけ算ではないよ`],
        [`[${v1}/x]`, 'わられる数と、わる数が逆だよ'],
        [e2, 'それは、帰りにかかった時間だよ'],
      ]),
    });
    s.b.step(name('行きの時間', e1), { label: '行きの時間を表す', desc: `$x$ ${su} を${V} $${v1}$ ${su} で進むから、$x÷${v1}$`, fig: fig(2), tween: (u) => fig(2, [100 * u, false]), ms: 1500, why: whyTime(v1, su, TU) });
    s.b.step([name('行きの時間', e1), name('帰りの時間', e2)], { label: '帰りの時間を表す', desc: `同じ $x$ ${su} を${V} $${v2}$ ${su} で進むから、$x÷${v2}$`, fig: fig(3), tween: (u) => fig(3, [100 - 100 * u, true]), ms: 1500 });
    if (conv) {
      s.put(su === 'km' ? name(`${bd(T)} 分`, `[${nd(T)}/60] "時間"${qdiv(T, Q(60)).d === 60 && T.d === 1 ? '' : `=${nd(TT)} "時間"`}`) : name(`${bd(T)} 時間`, `${nd(T)}×60=${nd(TT)} "分"`), {
        label: '時間の単位をそろえる',
        goal: `「${raw}」を「${TU}」に直す`,
        desc: `${V}でわって出した時間の単位は「${TU}」。だから、$${nd(T)}$ ${raw}も「${TU}」に直す`,
        fig: fig(4),
        quiz: askExp(`$${nd(T)}$ ${raw}は、何${TU}？`, su === 'km' ? `[${nd(T)}/60]` : nd(TT), su === 'km' ? [
          [nd(T), 'それは「分」のままだよ'],
          [`[${nd(T)}/100]`, '$1$ 時間は $60$ 分。$100$ 分ではないよ'],
          [nd(qmul(T, Q(60))), '「分」を「時間」に直すと、数は小さくなるよ'],
        ] : [
          [nd(T), 'それは「時間」のままだよ'],
          [nd(qmul(T, Q(100))), '$1$ 時間は $60$ 分。$100$ 分ではないよ'],
          [nd(qdiv(T, Q(60))), '「時間」を「分」に直すと、数は大きくなるよ'],
        ]),
        why: why('分と時間がまざったままだと、だめなの？', `左辺が「${TU}」、右辺が「${raw}」では、**ちがう単位の数**を ＝ でむすぶことになる。`, [
          { lines: ctr('1 "時間"=60 "分"'), note: '$1$ と $60$ が等しいのではなく、単位がちがうから、数もちがう' },
          su === 'km' ? { fig: sheet(`60分と、${td(T)}分をくらべる帯`, [(y) => bars('h', [{ parts: [{ n: 60, v: '60 分 = 1 時間', pen: 'g' }] }, { parts: [{ n: val(T), v: `${nd(T)} 分`, pen: 'a' }] }], { y, gap: 3 })]), note: `$60$ 分を $1$ とすると、$${nd(T)}$ 分は $[${nd(T)}/60]$` } : { text: `$1$ 時間が $60$ 分だから、$${nd(T)}$ 時間は $${nd(T)}×60=${nd(TT)}$ 分。` },
        ], '時速なら「時間」、分速なら「分」。**速さの単位に合わせる**と覚えよう。'),
      });
    }
    const E = new LinEq(eL, nd(TT));
    s.equate(E.line(), {
      same: sum ? '往復の時間' : '時間の差',
      desc: sum ? `行きと帰りの時間を合わせると、$${nd(TT)}$ ${TU}` : `時間が長いのは、おそい${v1 < v2 ? '行き' : '帰り'}のほう。長いほうから短いほうをひくと、$${nd(TT)}$ ${TU}`,
      fig: fig(5),
      quiz: askEq(`${eL}=${nd(TT)}`, [
        sum ? [`[2x/${nd(qdiv(Q(v1 + v2), Q(2)))}]=${nd(TT)}`, `速さの平均では、計算できないよ。${v1 < v2 ? 'おそい行きと速い帰り' : '速い行きとおそい帰り'}で、かかる時間がちがうからね`] : [`${v1 < v2 ? `${e2}-${e1}` : `${e1}-${e2}`}=${nd(TT)}`, 'おそいほうが、時間は長くかかるよ。長いほうから短いほうをひこう'],
        conv && [`${eL}=${nd(T)}`, `$${nd(T)}$ は「${raw}」。単位を「${TU}」にそろえよう`],
        [`${sum ? `${nx(v1)}+${nx(v2)}` : `${nx(Math.max(v1, v2))}-${nx(Math.min(v1, v2))}`}=${nd(TT)}`, '時間は、道のりを速さで「わる」よ'],
        [`${sum ? (v1 < v2 ? `${e1}-${e2}` : `${e2}-${e1}`) : `${e1}+${e2}`}=${nd(TT)}`, sum ? '往復の時間は、行きと帰りをたしたものだよ' : '分かっているのは、時間の合計ではなく、差だよ'],
      ]),
      why: why(sum ? 'なぜ、道のりでなく時間で式をつくるの？' : '差は、どちらからひくの？', sum ? '問題に書いてある数 $' + nd(T) + '$ が、**時間の合計**だから。同じ種類の量で、式をつくる。' : '同じ道のりなら、**おそいほうが時間は長い**。長いほうから短いほうをひく。', [
        {
          fig: sheet('行きと帰りの時間を表す帯', [
            (y) =>
              bars('t2', sum ? [{ parts: [{ n: val(t1), v: '行きの時間', pen: 'c' }, { n: val(t2), v: '帰りの時間', pen: 'd' }], down: [{ of: [0, 1], v: `往復の時間 ${nd(TT)} ${TU}`, pen: 'b' }] }] : [
                { name: '行き', pen: 'c', parts: [{ n: val(t1), v: '', pen: 'c' }, ...(v1 > v2 ? [{ n: val(t2) - val(t1), v: '差', pen: 'b' as Pen, dash: true }] : [])] },
                { name: '帰り', pen: 'd', parts: [{ n: val(t2), v: '', pen: 'd' }, ...(v1 < v2 ? [{ n: val(t1) - val(t2), v: '差', pen: 'b' as Pen, dash: true }] : [])] },
              ], { y }),
          ]),
          note: sum ? '2つの時間をつなぐと、往復の時間になる' : `はみ出した分が、時間の差の $${nd(TT)}$ ${TU}`,
        },
      ], sum ? '「往復の道のり」は $2x$ ' + su + '。それと時間を ＝ でむすばないように。' : undefined),
    });
    s.solve(E);
    /* 単位を直した問題では、もとの単位でも確かめる（$[1/2]$ 時間 ＝ 30 分） */
    const back = (q: Rat): string => (conv ? `"${TU}"=${nd(su === 'km' ? qmul(q, Q(60)) : qdiv(q, Q(60)))}"${raw}"` : "");
    s.check([name('行きの時間', `${nd(x)}÷${v1}=${tf(t1)}${back(t1)}`), name('帰りの時間', `${nd(x)}÷${v2}=${tf(t2)}${back(t2)}`)], {
      desc: `${sum ? '合わせて' : '差は'} $${nd(T)}$ ${raw}。問題に書いてある時間と合う`,
      fig: fig(6),
      why: whyFit('amount', '道のり'),
    });
    s.answer(`家から${far}まで **${bd(x)} ${su}**`, {
      desc: '$x$ は、片道の道のりだった',
      quiz: choose('きかれたことに、どう答える？', `$${nd(x)}$ ${su}`, [
        [`$${nd(qmul(x, Q(2)))}$ ${su}`, 'それは、往復の道のり。きかれているのは、家から行き先までだよ'],
        [`$${tf(t1)}$ ${TU}`, 'それは、行きにかかった時間だよ'],
        [`$${nd(x)}$ ${su === 'm' ? 'km' : 'm'}`, `$x$ の単位は ${su} だよ`],
      ]),
    });
    const l = lcm(v1, v2),
      [a, b] = [l / v1, l / v2],
      w = sum ? a + b : Math.abs(a - b);
    return s.done({ check: `べつの考え方：もし道のりが $${l}$ ${su} なら、行き $${a}$ ${TU}、帰り $${b}$ ${TU}で、${sum ? '合わせて' : '差は'} $${w}$ ${TU}。${val(TT) === w ? `問題と同じ時間なので、道のりは $${l}$ ${su}` : `$${nd(TT)}$ ${TU}はその $${nd(qdiv(TT, Q(w)))}$ 倍だから、道のりも $${l}×${nd(qdiv(TT, Q(w)))}=${nd(x)}$ ${su}`}。` });
  },
};

/* ---- way：とちゅうで速さが変わる ---- */

interface Way {
  L: number;
  v1: number;
  v2: number;
  T: Rat;
  by: 'dist' | 'time';
}
export const way: Word<Way> = {
  kind: {
    k: 'way',
    name: 'とちゅうで速さが変わる',
    group: '速さ・時間・道のり',
    sub: '歩いて、とちゅうから走る',
    form: '家から駅までの {0} m を、\nはじめは分速 {1} m、\nとちゅうから分速 {2} m で進むと、\n全部で {3} 分かかる。\n{a}を x として解く',
    f: [
      { name: '家から駅までの道のり', ops: '', size: 'm' },
      { name: 'はじめの分速', ops: '', size: 's' },
      { name: 'とちゅうからの分速', ops: '', size: 's' },
      { name: '全部でかかった時間', ops: '.', size: 's' },
    ],
    o: [{ name: 'x とするもの', items: [{ v: 'dist', t: '道のり' }, { v: 'time', t: '時間' }] }],
    ex: [vals('way', [1800, 60, 150, 18], ['dist']), vals('way', [1800, 60, 150, 18], ['time']), vals('way', [2100, 160, 70, 21], ['time'])],
    note: '同じ問題を、道のりを x にしても、時間を x にしても解ける',
  },
  make: (t) =>
    until(() => {
      const v1 = t.pick([50, 60, 60, 70, 75, 80]),
        v2 = t.pick([120, 140, 150, 160, 180, 200]);
      const t1 = t.ri(4, 20),
        t2 = t.ri(3, 15);
      const L = v1 * t1 + v2 * t2;
      if (L % 100 || L < 1000 || L > 4000) return null;
      const by = t.chance(0.5) ? 'dist' : 'time';
      if (by === 'dist' && lcm(v1, v2) > 300) return null;
      const [p, q] = t.chance(0.8) ? [v1, v2] : [v2, v1];
      return vals('way', [L, p, q, t1 + t2], [by]);
    }),
  read: (v) => {
    const by = rOpt(v, 0, ['dist', 'time'] as const);
    const L = rInt(v.f[0], '家から駅までの道のり', { min: 1, max: 1000000 }),
      v1 = rInt(v.f[1], 'はじめの分速', { min: 1, max: 10000 }),
      v2 = rInt(v.f[2], 'とちゅうからの分速', { min: 1, max: 10000 }),
      T = rNum(v.f[3], '全部でかかった時間', { pos: true, max: 10000 });
    if (v1 === v2) throw new UserError('2つの速さが同じだと、どこで変わったかが決まりません。ちがう速さにしてください');
    return { L, v1, v2, T, by };
  },
  text: (p) => `${p.L}mを、分速${p.v1}mととちゅうから分速${p.v2}mで、全部で${td(p.T)}分`,
  ask: ({ L, v1, v2, T, by }) => {
    const [a, b] = v1 < v2 ? ['歩き', '走った'] : ['走り', '歩いた'],
      [c, d] = v1 < v2 ? ['歩いた', '走った'] : ['走った', '歩いた'];
    return `家から駅までの道のりは $${L}$ m。はじめは分速 $${v1}$ m で${a}、とちゅうから分速 $${v2}$ m で${b}ところ、全部で $${nd(T)}$ 分かかった。${c}${by === 'dist' ? '道のり' : '時間'}と、${d}${by === 'dist' ? '道のり' : '時間'}を、それぞれ求めよう。`;
  },
  start: (p) => `${p.v1 < p.v2 ? '歩いた' : '走った'}分と${p.v1 < p.v2 ? '走った' : '歩いた'}分の、${p.by === 'dist' ? '道のり' : '時間'}を求める`,
  solve(p) {
    const { L, v1, v2, T, by } = p,
      s = new Story();
    const dist = by === 'dist';
    const [n1, n2] = v1 < v2 ? ['歩いた', '走った'] : ['走った', '歩いた'],
      [w1, w2] = v1 < v2 ? ['歩く', '走る'] : ['走る', '歩く'];
    /* はじめの部分の時間 t1：v1·t1 + v2(T−t1) = L */
    const t1 = qdiv(qsub(Q(L), qmul(Q(v2), T)), Q(v1 - v2)),
      t2 = qsub(T, t1),
      d1 = qmul(Q(v1), t1),
      d2 = qsub(Q(L), d1);
    const good = t1.n > 0 && t2.n > 0;
    const x = dist ? d1 : t1;
    const Tn = nd(T);
    /* 表に入る式 */
    const eD1 = dist ? 'x' : nx(v1),
      eD2 = dist ? `${L}-x` : `${v2}(${Tn}-x)`,
      eT1 = dist ? `[x/${v1}]` : 'x',
      eT2 = dist ? `[${L}-x/${v2}]` : `${Tn}-x`;
    const T4 = new StepTable(
      'w',
      [
        ['', w1, w2, '全部'],
        ['"分速（m）"', String(v1), String(v2), null],
        ['"道のり（m）"', { v: eD1, at: dist ? 1 : 3 }, { v: eD2, at: dist ? 2 : 4 }, String(L)],
        ['時間（分）', { v: eT1, at: dist ? 3 : 1 }, { v: eT2, at: dist ? 4 : 2 }, Tn],
      ],
      { head: 'both', size: 13.5, rowH: 25 },
    );
    const R = new Road('r', { len: L, places: [{ name: '家', icon: 'house' }, { name: '駅', icon: 'bldg' }] });
    /* 速さが変わる所（合わない問題でも、図は かける所に置く） */
    const C = good ? val(d1) : L * 0.5;
    const road = (n: number, pos: number): Block => {
      const l1 = n === 6 ? (dist ? `${nd(d1)} 'm'` : `${nd(t1)} 分`) : dist ? "#a{x} 'm'" : n >= 3 ? `${eD1} 'm'` : '#a{x} 分',
        l2 = n === 6 ? (dist ? `${nd(d2)} 'm'` : `${nd(t2)} 分`) : n >= 2 ? (dist ? `(${eD2}) 'm'` : n >= 4 ? `${eD2} 'm'` : `(${eT2}) 分`) : '';
      const a = Math.min(pos, C),
        b = Math.max(0, pos - C);
      const first = pos <= C + 1e-9;
      return {
        els: [
          ...R.base(),
          ...(n >= 1 && a > 0 ? R.path('a', 0, a, 0, pos > C * 0.5 ? l1 : '', { pen: 'c' }) : []),
          ...(b > 0 ? R.path('b', C, C + b, 0, b > (L - C) * 0.5 ? l2 : '', { pen: 'd' }) : []),
          ...(n >= 1 ? [seg('r-ch', at(R.X(C), R.Y(0) - 9), at(R.X(C), R.Y(0) + 7), { pen: 'b', w: 2.2, enter: 'fade' })] : []),
          ...R.walk('p', pos, 0, { name: first ? w1 : w2, pen: first ? 'c' : 'd' }),
          ...brace('tot', R.X(0), R.X(L), R.Y(0) + 24, dist || n >= 3 || n === 0 ? `${L} 'm'` : `全部で ${Tn} 分`, { down: true, pen: n === 5 && !dist ? 'b' : 'g', ...(n === 5 && !dist ? { hot: true } : {}) }),
        ],
        h: R.Y(0) + 52,
      };
    };
    const alt = `家から駅まで${L}mを、はじめは分速${v1}m、とちゅうから分速${v2}mで進む図`;
    const fig = (n: number, pos?: number): Scene =>
      sheet(`${alt}${['', `。${n1}${dist ? '道のり' : '時間'}は x`, `。${n2}${dist ? '道のり' : '時間'}は、残り`, `。${n1}${dist ? '時間' : '道のり'}を表した`, `。${n2}${dist ? '時間' : '道のり'}を表した`, `。合わせると${dist ? `${td(T)}分` : `${L}m`}`, '。数を入れて確かめた'][n]}`, [
        () => road(n, pos ?? (n === 0 ? 0 : n === 1 ? C : L)),
        (y) => {
          const r = dist ? 3 : 2;
          return n === 6
            ? T4.at(9, { y, set: { '2-1': nd(d1), '2-2': nd(d2), '3-1': nd(t1), '3-2': nd(t2) }, hot: [`${r}-1`, `${r}-2`, `${r}-3`], signs: { row: r, v: ['+', '='] } })
            : n === 5
              ? T4.at(9, { y, hot: [`${r}-1`, `${r}-2`, `${r}-3`], signs: { row: r, v: ['+', '='] } })
              : T4.at(n, { y, ask: n === 0 ? false : n === 2 ? (dist ? ['3-1', '3-2'] : ['2-1', '2-2']) : true });
        },
      ]);
    const what = dist ? '道のり' : '時間',
      u = dist ? 'm' : '分',
      all = dist ? String(L) : Tn;
    s.draw(fig(0), { desc: '道のりの合計と、時間の合計は分かっている。どこで変わったかが分からない' });
    s.let(`${n1}${what}`, u, {
      fig: fig(1),
      tween: (k) => fig(1, Math.max(0.001, C * k)),
      ms: 1300,
      desc: `家から、だいだいの印の所までの${what}を $x$ ${sp(u)}とする`,
      ng: [
        ['家から駅までの道のり', `$${L}$ m と、もう分かっているよ`],
        ['全部でかかった時間', `$${Tn}$ 分と、もう分かっているよ`],
        [`${n1}ときの速さ`, `分速 $${v1}$ m と、もう分かっているよ`],
      ],
      why: why('道のりと時間、どちらを x にするの？', dist ? 'きかれている**道のり**を $x$ にした。時間を $x$ にしても解ける。' : '**時間**を $x$ にすると、かけ算だけで式ができて、分数が出てこない。', [
        { lines: eq(`${nx(v1)}+${v2}(${Tn}-x)`, String(L)), note: '時間を $x$ 分としたときの方程式（道のりの合計）' },
        { lines: eq(`[x/${v1}]+[${L}-x/${v2}]`, Tn), note: '道のりを $x$ m としたときの方程式（時間の合計）' },
      ], `$x$ が道のりか時間かで、式がすっかり変わる。はじめに書いた「$x$ ＝ 何」を、いつも見よう。`),
    });
    s.put(name(`${n2}${what}`, `${all}-x`), {
      label: `${n2}${what}を表す`,
      goal: `残りの${what}を、x の式で書く`,
      desc: `全部の $${all}$ ${sp(u)}から、${n1} $x$ ${sp(u)}をひく`,
      fig: fig(2),
      tween: (k) => fig(2, C + (L - C) * Math.max(0.001, k)),
      ms: 1300,
      quiz: askExp(`${n2}${what}は、どれ？`, `${all}-x`, [
        [`x-${all}`, `全部のほうが、$x$ より長いよ。順番を見直そう`],
        [`${all}+x`, `全部より長くなってしまうよ`],
        ['x', `${n1}${what}と${n2}${what}が、同じとはかぎらないよ`],
      ]),
      why: why('残りは、なぜひき算なの？', `合わせて $${all}$ ${sp(u)}だから、片方が決まれば、もう片方も決まる。`, [{ lines: [ctr(dist ? `${L}-500=${L - 500}` : `${Tn}-3=${nd(qsub(T, Q(3)))}`), ctr(`${all}-x`)], note: dist ? `$500$ m なら、残りは $${L - 500}$ m。$x$ m でも同じ` : `$3$ 分なら、残りは $${nd(qsub(T, Q(3)))}$ 分。$x$ 分でも同じ` }]),
    });
    const other = dist ? '時間' : '道のり',
      f1 = dist ? eT1 : eD1,
      f2 = dist ? eT2 : eD2;
    s.b.group({
      label: `${other}を x で表す`,
      goal: `${n1}分と${n2}分の${other}を、x の式で書く`,
      desc: `${n1}${other}は $${f1}$、${n2}${other}は $${f2}$`,
      quiz: askExp(`${n2}${other}は、どれ？`, f2, dist ? [
        [`${v2}(${L}-x)`, '時間 ＝ 道のり ÷ 速さ だよ'],
        [`[x/${v2}]`, `${n2}道のりは $(${L}-x)$ m だよ`],
        [`[${L}-x/${v1}]`, `${n2}ときの分速は $${v2}$ m だよ`],
      ] : [
        [nx(v2), `${n2}時間は $(${Tn}-x)$ 分だよ`],
        [`${v2}×${Tn}-x`, `$${v2}$ は、$(${Tn}-x)$ の全部にかけるよ`],
        [`${v1}(${Tn}-x)`, `${n2}ときの分速は $${v2}$ m だよ`],
      ]),
    });
    s.b.step(name(`${n1}${other}`, f1), { label: `${n1}${other}を表す`, desc: dist ? `$x$ m を分速 $${v1}$ m で進むから、$x÷${v1}$` : `分速 $${v1}$ m で $x$ 分だから、$${v1}×x$`, fig: fig(3), why: dist ? whyTime(v1, 'm', '分') : whyDist(v1, 'はじめ') });
    s.b.step([name(`${n1}${other}`, f1), name(`${n2}${other}`, f2)], { label: `${n2}${other}を表す`, desc: dist ? `$(${L}-x)$ m を分速 $${v2}$ m で進む` : `分速 $${v2}$ m で $(${Tn}-x)$ 分だから、$${v2}×(${Tn}-x)$`, fig: fig(4) });
    const E = new LinEq(`${f1}+${f2}`, dist ? Tn : String(L));
    const tot = dist ? `$${Tn}$ 分` : `$${L}$ m`;
    s.equate(E.line(), {
      same: `${other}の合計`,
      desc: `${n1}${other}と${n2}${other}を合わせると、${tot}`,
      fig: fig(5),
      quiz: askEq(`${f1}+${f2}=${dist ? Tn : L}`, dist ? [
        [`[x/${v1}]+[${L}-x/${v2}]=${L}`, `左辺は時間の合計。$${L}$ は道のりだよ`],
        [`${nx(v1)}+${v2}(${L}-x)=${Tn}`, '時間は、道のりを速さで「わる」よ'],
        [`[x/${v1}]-[${L}-x/${v2}]=${Tn}`, '全部の時間は、2つの時間をたしたものだよ'],
        [`[x/${v1}]+[x/${v2}]=${Tn}`, `${n2}道のりは、$x$ m ではないよ`],
      ] : [
        [`${nx(v1)}+${v2}(${Tn}-x)=${Tn}`, `左辺は道のりの合計。$${Tn}$ は時間だよ`],
        [`${nx(v1)}+${nx(v2)}=${L}`, `${n2}時間は、$x$ 分ではないよ`],
        [`[x/${v1}]+[${Tn}-x/${v2}]=${L}`, '道のりは、速さと時間を「かける」よ'],
        [`${nx(v1)}-${v2}(${Tn}-x)=${L}`, '全部の道のりは、2つの道のりをたしたものだよ'],
      ]),
      why: why('左辺と右辺は、何を表しているの？', `どちらも、**${other}の合計**。同じ種類の量どうしを、＝ でむすぶ。`, [{ fig: fig(5), note: `表の「${other}」の行を見ると、たし算と ＝ がならんでいる` }], '表の**よこの行**をたすと、方程式になる。たての列は、かけ算・わり算の関係。'),
    });
    s.solve(E);
    if (!good) {
      const slow = Math.min(v1, v2),
        fast = Math.max(v1, v2);
      s.check(name(`${n2}${what}`, `${all}-${val(x) < 0 ? `(${nd(x)})` : nd(x)}=${nd(qsub(dist ? Q(L) : T, x))}`), { ok: false, desc: `${n1}${what}か${n2}${what}が、$0$ か負の数になってしまう`, why: whyFit(dist ? 'amount' : 'time', what) });
      return s.none(`この速さと時間では、とちゅうで速さが変わったことにならない`, { desc: '問題の数の組み合わせに、むりがある', check: `全部を分速 $${slow}$ m で進むと $${nd(qdiv(Q(L), Q(slow)))}$ 分、分速 $${fast}$ m だと $${nd(qdiv(Q(L), Q(fast)))}$ 分。かかる時間は、この間でないといけない。` });
    }
    s.check(dist ? [name(`${n1}時間`, `${nd(d1)}÷${v1}=${nd(t1)}`), name(`${n2}時間`, `${nd(d2)}÷${v2}=${nd(t2)}`)] : [name(`${n1}道のり`, `${v1}×${nd(t1)}=${nd(d1)}`), name(`${n2}道のり`, `${v2}×${nd(t2)}=${nd(d2)}`)], {
      desc: dist ? `合わせて $${Tn}$ 分。道のりも、$0$ m より長く $${L}$ m より短い` : `合わせて $${L}$ m。時間も、$0$ 分より長く $${Tn}$ 分より短い`,
      fig: fig(6),
      why: whyFit(dist ? 'amount' : 'time', what),
    });
    const [r1, r2] = dist ? [d1, d2] : [t1, t2];
    s.answer(`${n1}${what} **${bd(r1)} ${u}**、${n2}${what} **${bd(r2)} ${u}**`, {
      desc: `$x$ は${n1}${what}。${n2}${what}は $${all}-${nd(r1)}=${nd(r2)}$（${u}）`,
      quiz: choose('きかれたことに、どう答える？', `${n1}ほうが $${nd(r1)}$ ${u}、${n2}ほうが $${nd(r2)}$ ${u}`, [
        nd(r1) !== nd(r2) && [`${n1}ほうが $${nd(r2)}$ ${u}、${n2}ほうが $${nd(r1)}$ ${u}`, `$x$ は、どちらの${what}だったかな？`],
        [`$${nd(r1)}$ ${u}`, `${n2}${what}も、きかれているよ`],
        [`${n1}ほうが $${nd(dist ? t1 : d1)}$ ${dist ? '分' : 'm'}、${n2}ほうが $${nd(dist ? t2 : d2)}$ ${dist ? '分' : 'm'}`, `きかれているのは、${what}だよ`],
      ]),
    });
    const base = qmul(Q(v1), T),
      lack = qsub(Q(L), base),
      dv = v2 - v1;
    return s.done({ check: `べつの考え方：$${Tn}$ 分ずっと分速 $${v1}$ m だと $${nd(base)}$ m で、$${nd(lack.n < 0 ? qmul(lack, Q(-1)) : lack)}$ m ${lack.n > 0 ? '足りない' : '行きすぎ'}。分速 $${v2}$ m に1分変えるごとに $${Math.abs(dv)}$ m ${dv > 0 ? 'ふえる' : 'へる'}ので、${n2}のは $${nd(lack.n < 0 ? qmul(lack, Q(-1)) : lack)}÷${Math.abs(dv)}=${nd(t2)}$ 分。` });
  },
};

/* ---- late：おくれる・早い ---- */

interface Late {
  v1: number;
  /** おくれる分（正）・早く着く分（負） */
  a: number;
  v2: number;
  b: number;
  by: 'time' | 'dist';
}
const lateT = (a: number): string => (a > 0 ? `$${a}$ 分おくれる` : a < 0 ? `$${-a}$ 分早く着く` : 'ちょうどに着く');
export const late: Word<Late> = {
  kind: {
    k: 'late',
    name: 'おくれる・早く着く',
    group: '速さ・時間・道のり',
    sub: '分速60mだと3分おくれる',
    form: '家から学校まで、\n分速 {0} m で進むと、\n{1} 分{a}。\n分速 {2} m で進むと、\n{3} 分{b}。\n{c}を x として解く',
    f: [
      { name: '1つめの分速', ops: '', size: 's' },
      { name: '1つめの、おくれる・早い分', ops: '', size: 's' },
      { name: '2つめの分速', ops: '', size: 's' },
      { name: '2つめの、おくれる・早い分', ops: '', size: 's' },
    ],
    o: [
      { name: '1つめの着き方', items: [{ v: 'late', t: 'おくれる' }, { v: 'early', t: '早く着く' }] },
      { name: '2つめの着き方', items: [{ v: 'early', t: '早く着く' }, { v: 'late', t: 'おくれる' }] },
      { name: 'x とするもの', items: [{ v: 'time', t: '時間' }, { v: 'dist', t: '道のり' }] },
    ],
    ex: [vals('late', [60, 3, 75, 2], ['late', 'early', 'time']), vals('late', [60, 3, 75, 2], ['late', 'early', 'dist']), vals('late', [50, 10, 70, 2], ['late', 'late', 'time'])],
    note: '「時間」は、始まる時刻にちょうど着くのにかかる時間',
  },
  make: (t) =>
    until(() => {
      const v1 = t.pick([50, 60, 60, 70, 75]),
        v2 = t.pick([70, 75, 80, 90, 100, 120]);
      const L = t.ri(8, 30) * 100;
      if (v2 <= v1 || L % v1 || L % v2) return null;
      const d = L / v1 - L / v2;
      if (d < 3 || d > 16) return null;
      const a = t.chance(0.8) ? t.ri(1, d - 1) : d + t.ri(1, 4),
        b = a - d,
        P = L / v1 - a;
      if (P < 5 || !b) return null;
      const s = (q: number): string => (q > 0 ? 'late' : 'early');
      return vals('late', [v1, Math.abs(a), v2, Math.abs(b)], [s(a), s(b), t.chance(0.5) || lcm(v1, v2) > 300 ? 'time' : 'dist']);
    }),
  read: (v) => {
    const s1 = rOpt(v, 0, ['late', 'early'] as const),
      s2 = rOpt(v, 1, ['early', 'late'] as const),
      by = rOpt(v, 2, ['time', 'dist'] as const);
    const v1 = rInt(v.f[0], '1つめの分速', { min: 1, max: 1000 }),
      a = rInt(v.f[1], '1つめの、おくれる・早い分', { min: 0, max: 300 }),
      v2 = rInt(v.f[2], '2つめの分速', { min: 1, max: 1000 }),
      b = rInt(v.f[3], '2つめの、おくれる・早い分', { min: 0, max: 300 });
    if (v1 === v2) throw new UserError('2つの速さが同じだと、着く時刻も同じになります。ちがう速さにしてください');
    return { v1, a: s1 === 'late' ? a : -a, v2, b: s2 === 'late' ? b : -b, by };
  },
  text: (p) => `分速${p.v1}mだと${lateT(p.a).replace(/\$| /g, '')}、分速${p.v2}mだと${lateT(p.b).replace(/\$| /g, '')}`,
  ask: ({ v1, a, v2, b, by }) => `家から学校へ行く。分速 $${v1}$ m で進むと、始まる時刻${a > 0 ? `に ${lateT(a)}` : a < 0 ? `より ${lateT(a)}` : 'に、ちょうど着く'}。分速 $${v2}$ m で進むと、${b ? lateT(b) : 'ちょうどに着く'}。家から学校までの道のりは何 m？${by === 'time' ? '（始まる時刻までの時間を $x$ 分として）' : ''}`,
  start: () => '家から学校までの道のりを求める',
  solve(p) {
    const { v1, a, v2, b, by } = p,
      s = new Story();
    const time = by === 'time';
    /* P：始まる時刻までの時間。v1(P+a) = v2(P+b) */
    const P = qdiv(Q(v2 * b - v1 * a), Q(v1 - v2)),
      L = qmul(Q(v1), qadd(P, Q(a)));
    const good = P.n > 0 && L.n > 0 && val(P) + b > 0;
    const sg = (n: number): string => (n > 0 ? `+${n}` : n < 0 ? `-${-n}` : '');
    const x = time ? P : L;
    const [t1, t2] = [qadd(P, Q(a)), qadd(P, Q(b))];
    /* 帯の長さ（合わない問題でも、形だけは出す） */
    const big = Math.max(Math.abs(a), Math.abs(b), 1),
      p0 = good ? Math.max(val(P), big * 1.6) : big * 3;
    const e1 = time ? `x${sg(a)}` : `[x/${v1}]`,
      e2 = time ? `x${sg(b)}` : `[x/${v2}]`,
      g1 = time ? `${v1}(x${sg(a)})` : `[x/${v1}]${sg(-a)}`,
      g2 = time ? `${v2}(x${sg(b)})` : `[x/${v2}]${sg(-b)}`;
    const w1 = a || time ? g1 : e1;
    const T3 = new StepTable(
      'w',
      time
        ? [
            ['', `"分速 ${v1}m"`, `"分速 ${v2}m"`],
            ['時間（分）', { v: e1, at: 2 }, { v: e2, at: 3 }],
            ['"道のり（m）"', { v: g1, at: 4 }, { v: g2, at: 5 }],
          ]
        : [
            ['', `"分速 ${v1}m"`, `"分速 ${v2}m"`],
            ['"道のり（m）"', { v: 'x', at: 1 }, { v: 'x', at: 1 }],
            ['かかる時間（分）', { v: e1, at: 2 }, { v: e2, at: 3 }],
            ['始まるまで（分）', { v: g1, at: 4 }, { v: g2, at: 5 }],
          ],
      { head: 'both', size: 13.5, rowH: 25 },
    );
    const alt = `始まる時刻までの時間と、分速${v1}m・分速${v2}mでかかる時間をくらべる帯`;
    /** n：0 はじめ、1 x、2・3 かかる時間、4・5 もう1つの量、6 方程式、7 数を入れた */
    const fig = (n: number): Scene =>
      sheet(`${alt}${n === 6 ? (time ? '。2つの道のりは等しい' : '。2つの「始まる時刻までの時間」は等しい') : n === 7 ? '。数を入れて確かめた' : ''}`, [
        (y) => {
          const plan = n === 7 ? `${nd(P)} 分` : time && n >= 1 ? '#a{x} 分' : '？分';
          const row = (nm: string, d: number, open: boolean, e: string, t: Rat, pen: Pen): BarRow => {
            const all = n === 7 ? `${nd(t)} 分` : open ? (time && d ? `(${e}) 分` : `${e} 分`) : '';
            if (d > 0) return { name: nm, pen, parts: [{ n: p0, v: all && time ? all : all || '', pen }, { n: d, v: `${d}分おくれ`, pen: 'e' }] };
            return { name: nm, pen, parts: [{ n: p0 + d, v: all, pen }, ...(d ? [{ n: -d, v: `${-d} "分早い"`, pen: 'b' as Pen, dash: true }] : [])] };
          };
          const rows = [{ name: '始まるまで', pen: 'a' as Pen, parts: [{ n: p0, v: plan, pen: (time && n >= 1) || n === 7 ? ('a' as Pen) : ('g' as Pen), ...(n === 6 && !time ? { hot: true } : {}) }] }, row(`"分速${v1}m"`, a, n >= 2, e1, t1, 'c'), row(`"分速${v2}m"`, b, n >= 3, e2, t2, 'd')];
          /* 上に「家を出る」「始まる時刻」と書いて、帯が時間の長さだと分かるようにする */
          const B = bars('t', rows, { y: y + 18, h: time ? 24 : 29, gap: 5, size: 13, max: p0 + Math.max(0, a, b) });
          const X = B.X(1, 0),
            X0 = B.X(0, 0);
          const lab = '始まる時刻';
          return {
            els: [
              seg('t-st', at(X0, y + 16), at(X0, B.h + 2), { pen: 'g', w: 1.4, dash: true, enter: 'none' }),
              seg('t-end', at(X, y + 16), at(X, B.h + 2), { pen: 'k', w: 1.6, dash: true, enter: 'none' }),
              txt('t-stt', at(X0, y + 7), '家を出る', { size: 12, pen: 'g', anchor: 'l', enter: 'none' }),
              txt('t-ent', at(Math.min(PW - wOf(lab, 12.5) / 2, X), y + 7), lab, { size: 12.5, bold: true, enter: 'none' }),
              ...B.els,
            ],
            h: B.h + 2,
          };
        },
        (y) => {
          const r = time ? 2 : 3;
          return n === 7
            ? T3.at(9, { y, set: time ? { '1-1': nd(t1), '1-2': nd(t2), '2-1': nd(L), '2-2': nd(L) } : { '1-1': nd(L), '1-2': nd(L), '2-1': nd(t1), '2-2': nd(t2), '3-1': nd(P), '3-2': nd(P) }, hot: [`${r}-1`, `${r}-2`], signs: { row: r, v: ['='] } })
            : n === 6
              ? T3.at(9, { y, hot: [`${r}-1`, `${r}-2`], signs: { row: r, v: ['='] } })
              : T3.at(n, { y, ask: n > 0 && n < 5 });
        },
      ]);
    const whatX = time ? '始まる時刻までの時間' : '家から学校までの道のり';
    /* 分かっている、おくれる・早く着く時間のよび方。両方ともおくれる問題では、「早く着く時間」と言わない */
    const lag = (n: number): string => (n > 0 ? 'おくれる時間' : '早く着く時間');
    const lagW = a > 0 && b > 0 ? 'おくれる' : a < 0 && b < 0 ? '早く着く' : 'おくれる・早く着く';
    const lags = !a || !b ? lag(a || b) : a > 0 === b > 0 ? `1つめと2つめの、${lag(a)}` : 'おくれる時間と、早く着く時間';
    s.draw(fig(0), { desc: 'たての点線が、始まる時刻。それより長いとおくれ、短いと早く着く' });
    s.let(whatX, time ? '分' : 'm', {
      fig: fig(1),
      desc: time ? '家を出てから、始まる時刻までの時間を $x$ 分とする。図では、青い帯' : '道のりは、どちらの速さで行っても同じ $x$ m',
      ng: [
        ['2つの速さ', `分速 $${v1}$ m と $${v2}$ m と、もう分かっているよ`],
        [lags, '問題に、何分か書いてあるよ'],
        ['家を出る時刻', 'それが分からなくても、道のりは求められるよ'],
      ],
      why: why(time ? 'きかれている道のりを、x にしないの？' : 'きかれている道のりを x にすると？', time ? '道のりを $x$ にしても解ける。でも、**時間を x** にすると、分数が出てこない。' : '答えが、そのまま $x$ になる。ただし、**時間を出すのに分数**が出てくる。', [
        { lines: eq(`${v1}(x${sg(a)})`, `${v2}(x${sg(b)})`), note: '時間を $x$ 分としたときの方程式（道のりが等しい）' },
        { lines: eq(`[x/${v1}]${sg(-a)}`, `[x/${v2}]${sg(-b)}`), note: '道のりを $x$ m としたときの方程式（時間が等しい）' },
      ], time ? '解いて出てくる $x$ は**時間**。最後に、道のりを計算するのをわすれないように。' : undefined),
    });
    if (time) {
      const say = (d: number): string => (d > 0 ? `$${d}$ 分おくれるのは、$x$ 分より $${d}$ 分長くかかったから` : d < 0 ? `$${-d}$ 分早く着くのは、$x$ 分より $${-d}$ 分短くすんだから` : 'ちょうどに着くので、$x$ 分');
      s.b.group({
        label: 'かかる時間を x で表す',
        goal: 'かかる時間を、x の式で書く',
        desc: `分速 $${v1}$ m なら $(${e1})$ 分、分速 $${v2}$ m なら $(${e2})$ 分`,
        quiz: askExp(`分速 $${v1}$ m だと、${lateT(a)}。かかる時間は？`, e1, [
          a !== 0 && [`x${sg(-a)}`, a > 0 ? 'おくれるのは、時間が長くかかったときだよ' : '早く着くのは、時間が短くすんだときだよ'],
          a !== 0 && ['x', `$x$ 分なら、始まる時刻にちょうど着くよ`],
          [nx(v1), 'それは道のり。いまは時間を考えよう'],
        ]),
      });
      s.b.step(name(`分速${v1}mの時間`, e1), { label: '1つめの時間を表す', desc: say(a), fig: fig(2) });
      s.b.step([name(`分速${v1}mの時間`, e1), name(`分速${v2}mの時間`, e2)], { label: '2つめの時間を表す', desc: say(b), fig: fig(3), why: why('おくれるときは、たすの？ひくの？', '**おくれる ＝ 長くかかった**からたす。**早く着く ＝ 短くすんだ**からひく。', [{ fig: fig(3), note: '点線より右へはみ出したら「おくれ」、点線に届かなければ「早い」' }], '「早い」と聞いて、たしてしまうまちがいが多い。早く着くと、かかった時間は短い。') });
      s.b.group({
        label: '道のりを x で表す',
        goal: '家から学校までの道のりを、2通りに表す',
        desc: `$${g1}$ m と、$${g2}$ m`,
        quiz: askExp(`分速 $${v2}$ m で進んだときの道のりは？`, g2, [
          b !== 0 && [`${nx(v2)}${sg(b)}`, `$${v2}$ は、$(${e2})$ の全部にかけるよ`],
          b !== 0 && [nx(v2), `かかった時間は、$(${e2})$ 分だよ`],
          [`[${e2}/${v2}]`, '道のり ＝ 速さ × 時間 だよ'],
          [`${v1}(${e2})`, `分速は $${v2}$ m のほうだよ`],
        ]),
      });
      s.b.step(name('道のり', g1), { label: '1つめの道のり', desc: `分速 $${v1}$ m で $(${e1})$ 分だから、$${v1}×(${e1})$`, fig: fig(4), why: whyDist(v1, '1つめ') });
      s.b.step([name('道のり', g1), name('道のり', g2)], { label: '2つめの道のり', desc: `分速 $${v2}$ m で $(${e2})$ 分だから、$${v2}×(${e2})$`, fig: fig(5) });
    } else {
      s.b.group({
        label: 'かかる時間を x で表す',
        goal: 'かかる時間を、x の式で書く',
        desc: `$${e1}$ 分と、$${e2}$ 分`,
        quiz: askExp(`$x$ m を分速 $${v1}$ m で進むと、何分かかる？`, e1, [
          [nx(v1), '時間 ＝ 道のり ÷ 速さ だよ'],
          [`[${v1}/x]`, 'わられる数と、わる数が逆だよ'],
          [e2, `分速は $${v1}$ m のほうだよ`],
        ]),
      });
      s.b.step(name(`分速${v1}mの時間`, e1), { label: '1つめの時間を表す', desc: `$x$ m を分速 $${v1}$ m で進むから、$x÷${v1}$`, fig: fig(2), why: whyTime(v1, 'm', '分') });
      s.b.step([name(`分速${v1}mの時間`, e1), name(`分速${v2}mの時間`, e2)], { label: '2つめの時間を表す', desc: `$x$ m を分速 $${v2}$ m で進むから、$x÷${v2}$`, fig: fig(3) });
      const say = (e: string, d: number): string => (d > 0 ? `$${d}$ 分おくれたので、始まる時刻までは、$${e}$ 分より $${d}$ 分短い` : d < 0 ? `$${-d}$ 分早く着いたので、始まる時刻までは、$${e}$ 分より $${-d}$ 分長い` : `ちょうどに着くので、$${e}$ 分のまま`);
      s.b.group({
        label: '始まる時刻までの時間',
        goal: '始まる時刻までの時間を、2通りに表す',
        desc: `$${w1}$ 分と、$${g2}$ 分`,
        quiz: askExp(`$${e1}$ 分かかって、${lateT(a)}。始まる時刻までは？`, w1, [
          a !== 0 && [`${e1}${sg(a)}`, a > 0 ? 'おくれたのだから、かかった時間のほうが長いよ' : '早く着いたのだから、かかった時間のほうが短いよ'],
          a !== 0 && [e1, `かかった時間と、始まる時刻までの時間は、$${Math.abs(a)}$ 分ちがうよ`],
          [`${e2}${sg(-a)}`, `分速 $${v1}$ m のほうの時間を使おう`],
        ]),
      });
      s.b.step(name('時刻までの時間', w1), { label: '1つめで表す', desc: say(e1, a), fig: fig(4) });
      s.b.step([name('時刻までの時間', w1), name('時刻までの時間', g2)], { label: '2つめで表す', desc: say(e2, b), fig: fig(5), why: why('おくれるときは、なぜひくの？', `いま表したいのは、**始まる時刻までの時間**。おくれた分は、よけいにかかった時間だから、ひく。`, [{ fig: fig(5), note: '点線までの長さを、2本の帯のそれぞれから考える' }], '「おくれる＝たす」と丸おぼえしないこと。**何を表したいか**で、たす・ひくが変わる。') });
    }
    const E = new LinEq(w1, g2);
    s.equate(E.line(), {
      same: time ? '家から学校までの道のり' : '始まる時刻までの時間',
      desc: time ? 'どちらの速さで行っても、家から学校までの道のりは同じ' : 'どちらの速さで行っても、始まる時刻までの時間は同じ',
      fig: fig(6),
      quiz: [
        ...askSame(time ? '2つの速さで表した、家から学校までの道のり' : '2通りに表した、始まる時刻までの時間', [
          ['2つの速さで、かかる時間', '速さがちがうので、かかる時間もちがうよ'],
          [lags, a && b && Math.abs(a) !== Math.abs(b) ? `$${Math.abs(a)}$ 分と $${Math.abs(b)}$ 分で、ちがうよ` : 'それは、もう分かっている数だよ'],
        ]),
        ...askEq(`${w1}=${g2}`, time ? [
          [`${v1}(x${sg(-a)})=${v2}(x${sg(-b)})`, `${lagW}分の符号が、逆になっているよ`],
          [`${nx(v1)}${sg(a)}=${nx(v2)}${sg(b)}`, '速さは、時間の全部にかけるよ。かっこをつけよう'],
          [`${nx(v1)}=${nx(v2)}`, `${lagW}時間も、式に入れよう`],
          [`${v2}(x${sg(a)})=${v1}(x${sg(b)})`, '速さと時間の組み合わせが、入れかわっているよ'],
        ] : [
          [`[x/${v1}]${sg(a)}=[x/${v2}]${sg(b)}`, `${lagW}分の符号が、逆になっているよ`],
          [`[x/${v1}]=[x/${v2}]`, `${lagW}時間も、式に入れよう`],
          [`${nx(v1)}${sg(-a)}=${nx(v2)}${sg(-b)}`, '時間は、道のりを速さで「わる」よ'],
        ]),
      ],
      why: why('何と何が等しいの？', time ? '**家から学校までの道のり**。歩く速さを変えても、道の長さは変わらない。' : '**始まる時刻までの時間**。歩く速さを変えても、始まる時刻は変わらない。', [{ fig: fig(6), note: time ? '表の「道のり」の行。2つのますは、同じ長さを表している' : 'たての点線は、1本だけ。上の段も下の段も、同じ時刻を指している' }], '「**速さを変えても、変わらないものは何か**」をさがすと、等しいものが見つかる。'),
    });
    s.solve(E);
    if (!good) {
      s.check(name(whatX, nd(x)), { ok: false, desc: `時間か道のりが、$0$ か負の数になってしまう`, why: whyFit(time ? 'time' : 'amount', time ? '時間' : '道のり') });
      return s.none('この数だと、あてはまる道のりは無い', { desc: '速いほうが早く着くように、数を見直してみよう', check: `速いほうの分速 $${Math.max(v1, v2)}$ m のほうが、早く着くはず。おくれる・早いの分を、もう一度たしかめよう。` });
    }
    if (time)
      s.put(name('家から学校まで', `${v1}×(${nd(x)}${sg(a)})=${nd(L)}`), {
        label: '道のりを計算する',
        goal: 'x は時間。きかれている道のりを計算する',
        desc: `$x=${nd(x)}$ は、始まる時刻までの時間。道のりは、分速 $${v1}$ m のほうの式に入れて求める`,
        fig: fig(7),
        quiz: choose(`$x=${nd(x)}$ は、何を表す数だった？`, '始まる時刻までの時間（分）', [
          ['家から学校までの道のり（m）', 'はじめに「$x$ は…」と決めた文を、見直そう'],
          [`分速 $${v1}$ m でかかる時間（分）`, `それは $(${e1})$ 分だよ`],
        ]),
      });
    s.check(time ? ctr(`${v2}×(${nd(x)}${sg(b)})=${nd(L)}`) : [name('1つめ', `${nd(L)}÷${v1}${sg(-a)}=${nd(P)}`), name('2つめ', `${nd(L)}÷${v2}${sg(-b)}=${nd(P)}`)], {
      desc: time ? `分速 $${v2}$ m のほうで計算しても、同じ $${nd(L)}$ m になる` : `どちらで計算しても、始まる時刻まで $${nd(P)}$ 分。合っている`,
      fig: fig(7),
      why: whyFit(time ? 'time' : 'amount', time ? '時間' : '道のり'),
    });
    s.answer(`家から学校まで **${bd(L)} m**`, {
      desc: time ? 'きかれているのは、時間ではなく道のり' : '$x$ は、家から学校までの道のりだった',
      quiz: choose('きかれたことに、どう答える？', `$${nd(L)}$ m`, [
        [`$${nd(P)}$ m`, 'それは、始まる時刻までの時間（分）の数だよ'],
        [`$${nd(t1)}$ 分`, `それは、分速 $${v1}$ m でかかる時間だよ`],
        [`$${nd(qmul(Q(v1), P))}$ m`, `かかった時間は、$${nd(P)}$ 分ちょうどではないよ`],
      ]),
    });
    const s1 = v1 * a,
      s2 = v2 * b,
      g = Math.abs(v1 - v2),
      D = Math.abs(s2 - s1),
      at0 = (v: number): string => (v > 0 ? `学校の $${v}$ m 手前` : v < 0 ? `学校の $${-v}$ m 先` : 'ちょうど学校');
    return s.done({ check: `べつの考え方：始まる時刻にいる場所は、分速 $${v1}$ m なら${at0(s1)}、分速 $${v2}$ m なら${at0(s2)}。この $${D}$ m のちがいは、1分に $${g}$ m ずつついた差だから、$${D}÷${g}=${nd(P)}$ 分。` });
  },
};
