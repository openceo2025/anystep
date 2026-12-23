/* 面積の問題②：まわりの長さと面積・よこがたてより長い・正方形のたてとよこを変える。
 *   色：たて（x）は青、よこは緑、面積はだいだい。 */
import { Q, type Rat, qadd, qdiv, qmul, qneg } from '../../core/rational.ts';
import type { El, Scene } from '../../figure/scene.ts';
import { bars, boxAt, sheet } from '../../figure/story.ts';
import { why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { Quad } from '../../kit/quad.ts';
import { Story, name } from '../../kit/story.ts';
import { rNum, rOpt, vals } from '../../kit/vals.ts';
import { fitBox, len, sq } from './land.ts';
import { approx, askAns, askE, askQ, lab, nd, num, nx, plus, r1, side, solvePick, stamp, td, whyPick, type Rt, type Word } from './word.ts';

/** 図に入れる値。√ のときは、およその小数 */
const show = (mx: string, v: number): string => (/√/.test(mx) ? `"約"${r1(v)}` : mx);

/* ---- rect：まわりの長さと面積 ---- */

interface Rect {
  L: Rat;
  S: Rat;
  long: boolean;
}
/** st：0 はじめ、1 x、2 半分、3 よこ、4 面積の式 */
function rectFig({ L, S }: Rect, st: number, r?: Rt, ok: boolean = true): Scene {
  const h = qdiv(L, Q(2)),
    y = r ? num(h) - r.v : 0,
    [W, H] = r ? fitBox(r.v, y, 176, 84) : [150, 84],
    X = 163 - W / 2,
    Y = 24,
    box = [X, Y, W, H] as const;
  const eH = r ? show(r.mx, r.v) : st >= 1 ? 'x' : '？',
    eW = r ? show(r.lin(-1, h), y) : st >= 3 ? `${nd(h)}-x` : '？';
  const els: El[] = [
    boxAt('r', ...box, { pen: 'b', fill: st === 4 ? 0.28 : 0.13, line: false, enter: 'none' }),
    /* 4つの辺を、たて（青）とよこ（緑）で色分け */
    boxAt('s1', X - 2, Y, 4, H, { pen: 'a', fill: 1, line: false, enter: 'none' }),
    boxAt('s2', X + W - 2, Y, 4, H, { pen: 'a', fill: 1, line: false, enter: 'none' }),
    boxAt('s3', X, Y - 2, W, 4, { pen: 'c', fill: 1, line: false, enter: 'none' }),
    boxAt('s4', X, Y + H - 2, W, 4, { pen: 'c', fill: 1, line: false, enter: 'none' }),
    side('dh', 'l', box, eH, { pen: 'a' }),
    side('dw', 't', box, eW, { pen: 'c' }),
    lab('S', X + W / 2, Y + H / 2, sq(S, 'cm'), { size: 15, pen: 'b', bold: true, enter: 'none' }),
  ];
  if (r) els.push(stamp(290, 16, ok));
  return sheet(`まわりの長さが${td(L)}cm、面積が${td(S)}cm²の長方形${['', '。たてが x', '。たてとよこを合わせると、まわりの長さの半分', '。よこも x の式で書いてある', '。たて×よこが面積'][st]}${r ? (ok ? '。解を入れると合う' : '。解を入れると合わない') : ''}`, [
    () => ({ els, h: Y + H + 10 }),
    (yy) => {
      const two = st >= 2;
      return bars(
        'half',
        [
          {
            name: two ? '半分' : 'まわり',
            parts: two
              ? [
                  { n: r ? r.v : 38, v: eH, pen: 'a' },
                  { n: r ? y : 62, v: eW, pen: 'c' },
                ]
              : [
                  { n: 50, v: st >= 1 ? 'たて＋よこ' : '', pen: 'g', fill: 0.12 },
                  { n: 50, v: st >= 1 ? 'たて＋よこ' : '', pen: 'g', fill: 0.12 },
                ],
            down: [{ of: [0, 1], v: len(two ? h : L, 'cm') }],
          },
        ],
        { y: yy + 6, h: 24, nameW: 48 },
      );
    },
  ]);
}
export const rect: Word<Rect> = {
  kind: {
    k: 'rect',
    name: 'まわりの長さと面積',
    group: '面積と長さ',
    sub: 'ひもで作った長方形',
    form: '長さ {0} cm のひもで長方形を作ると、\n面積（$"cm"^2$）が {1} になった。\n{a}。\nたてとよこの長さは？',
    f: [
      { name: 'ひもの長さ', ops: '.', size: 'm' },
      { name: '面積', ops: '.', size: 'm' },
    ],
    o: [
      {
        name: 'どちらが長いか',
        items: [
          { v: 'long', t: 'よこのほうが長い' },
          { v: 'any', t: 'どちらが長いかは分からない' },
        ],
      },
    ],
    ex: [vals('rect', [28, 48], ['long']), vals('rect', [20, 21], ['any']), vals('rect', [24, 36], ['any'])],
  },
  make: (t) => {
    const a = t.ri(3, 11),
      b = a + t.ri(1, 8);
    return vals('rect', [2 * (a + b), a * b], [t.pick(['long', 'long', 'any'] as const)]);
  },
  read: (v) => ({ L: rNum(v.f[0], 'ひもの長さ', { pos: true, max: 100000 }), S: rNum(v.f[1], '面積', { pos: true, max: 100000000 }), long: rOpt(v, 0, ['long', 'any'] as const) === 'long' }),
  text: (p) => `まわりが${td(p.L)}cm、面積が${td(p.S)}cm²の長方形`,
  ask: ({ L, S, long }) => `長さ $${nd(L)}$ cm のひもを、ちょうど使って長方形を作ると、面積が $${sq(S, 'cm')}$ になった。${long ? 'よこのほうが、たてより長い。' : ''}この長方形の${long ? 'たてとよこ' : '2つの辺'}の長さを求めよう。`,
  start: () => '長方形の、たてとよこの長さを求める',
  solve(p) {
    const { L, S, long } = p,
      s = new Story(),
      h = qdiv(L, Q(2)),
      e = `${nd(h)}-x`,
      N = nd(S),
      F = (n: number, r?: Rt, ok?: boolean): Scene => rectFig(p, n, r, ok);
    s.draw(F(0), { desc: `ひもの長さ $${nd(L)}$ cm が、長方形のまわりの長さになる` });
    s.let('たての長さ', 'cm', {
      fig: F(1),
      ng: [
        ['まわりの長さ', `ひもの長さの $${nd(L)}$ cm と、もう分かっているよ`],
        ['長方形の面積', `$${sq(S, 'cm')}$ と、もう分かっているよ`],
        ['まわりの長さの半分', `$${nd(L)}÷2$ で、計算して出せるよ`],
      ],
    });
    s.put(name('たて＋よこ', `${nd(L)}÷2=${nd(h)}`), {
      label: 'まわりの長さを半分にする',
      goal: 'たて1つ分と、よこ1つ分の和を出す',
      desc: `まわりには、たてとよこが2つずつある。半分にすると、1つずつの和になる`,
      fig: F(2),
      quiz: askE('たてとよこを1つずつたすと、何 cm？', nd(h), [
        [nd(L), 'それは、4つの辺ぜんぶの長さだよ'],
        [nd(qdiv(L, Q(4))), '$4$ でわると、正方形の1辺の長さになってしまうよ'],
        [nd(qmul(L, Q(2))), '2倍ではなく、半分にするよ'],
      ]),
      why: why('なぜ、半分にするの？', '長方形のまわりには、**たてが2つ、よこが2つ**あるから。', [{ fig: F(1), note: '青い辺が2つ、緑の辺が2つ。青と緑を1つずつ組にすると、2組できる' }], `$${nd(L)}-x$ とするまちがいが、いちばん多い。先に半分にしよう。`),
    });
    s.put(name('よこの長さ', e), {
      label: 'よこの長さを x で表す',
      goal: 'たてとよこの和から、よこを x で書く',
      desc: `合わせて $${nd(h)}$ cm だから、$${nd(h)}$ から $x$ をひく`,
      fig: F(3),
      quiz: askE('よこの長さは、何 cm？', e, [
        [`${nd(L)}-x`, `$${nd(L)}$ cm は、4つの辺ぜんぶの長さだよ`],
        [`${nd(L)}-2x`, 'それは、よこ2つ分の長さだよ'],
        [`${nd(h)}+x`, 'たてとよこを合わせた長さが決まっているよ'],
      ]),
    });
    const LL = `x(${e})`;
    s.equate(eq(LL, N), {
      same: '長方形の面積',
      desc: `たて×よこが、$${N}$ になる`,
      fig: F(4),
      quiz: askQ(`${LL}=${N}`, [
        [`x(${nd(L)}-x)=${N}`, 'まわりの長さを半分にするのを、わすれているよ'],
        [`x+(${e})=${N}`, '面積は、たて×よこ だよ'],
        [`2x(${e})=${N}`, '面積は、たて×よこ。2倍はしないよ'],
      ]),
      why: why('まわりの長さで、式を作らないの？', 'まわりの長さは、**よこを x で書くのに使いおわった**から。のこっている「面積」で式を作る。', [{ lines: ctr(`2x+2(${e})=${nd(L)}`), note: 'これを計算すると $x$ が消えて、何も分からない' }]),
    });
    const Q0 = new Quad(LL, N);
    const good = solvePick(s, Q0, {
      what: 'たての長さ',
      judge: (r) => {
        const w = r.lin(-1, h),
          wv = num(h) - r.v,
          pos = r.v > 1e-9 && wv > 1e-9,
          ok = pos && (!long || wv > r.v - 1e-9);
        return {
          ok,
          say: ok ? `たて $${r.mx}$ cm、よこ $${w}$ cm。${long ? 'よこのほうが長い' : 'どちらも正の数'}` : `たて $${r.mx}$ cm、よこ $${w}$ cm。たてのほうが長くなってしまう`,
          hint: 'そのとき、よこは何 cm になる？ 問題には「よこのほうが長い」と書いてあるよ',
          fig: F(3, r, ok),
          ...(r.rat && ok ? { lines: [ctr(`${r.mx}×${w}=${N}`)] } : {}),
        };
      },
      why: why('解が2つとも正の数。どちらを答えるの？', long ? '問題に「**よこのほうが長い**」と書いてあるから、そちらに合うほうをえらぶ。' : 'たてとよこが**入れかわっただけ**で、同じ長方形だから、どちらでもよい。', [{ text: `$x$ が一方の解のとき、よこはもう一方の解になる。2つをたすと、ちょうど $${nd(h)}$。` }], '「正の数だから、2つとも答え」とは、かぎらない。問題の文を読みなおそう。'),
      both: 'もう1つの解でも、たてとよこを出してみよう。どんな長方形になる？',
    });
    const max = qdiv(qmul(h, h), Q(4));
    if (!good.length) return s.none(`面積が${td(S)}cm²の長方形は作れない`, { desc: `まわりの長さが $${nd(L)}$ cm では、面積がとどかない`, check: `まわりが $${nd(L)}$ cm のとき、面積がいちばん大きいのは正方形。その面積は $${nd(max)}$ cm² で、$${N}$ cm² より小さい。` });
    const g = good[0],
      w = g.lin(-1, h),
      eqS = Math.abs(num(h) - 2 * g.v) < 1e-9;
    const ans = eqS ? `どちらも $${g.mx}'cm'$（正方形）` : long ? `たて $${g.mx}'cm'$、よこ $${w}'cm'$` : `$${g.mx}'cm'$ と $${w}'cm'$`;
    s.answer(ans, {
      desc: long || eqS ? `よこは $${nd(h)}$ から $${g.mx}$ をひいて $${w}$` : 'どちらの解でも、同じ長方形になる',
      quiz: eqS
        ? undefined
        : askAns(ans, [
            [long ? `たて $${w}'cm'$、よこ $${g.mx}'cm'$` : `$${g.mx}'cm'$`, long ? '問題には「よこのほうが長い」と書いてあるよ' : '2つの辺の長さを答えよう'],
            long ? [`たて $${g.mx}'cm'$`, 'よこの長さも、きかれているよ'] : [`$${nd(h)}'cm'$`, 'それは、たてとよこの和だよ'],
            [`たて $${g.mx}'cm'$、よこ $${g.lin(-1, L)}'cm'$`, 'まわりの長さを、半分にしたかな？'],
          ]),
    });
    return s.done({ check: g.rat ? `まわりの長さで確かめる。$2×${nd(g.rat)}+2×${w}=${nd(L)}$（cm）で、ひもの長さと合う。` : `およその数で確かめる。$${r1(g.v)}×${r1(num(h) - g.v)}$ は、およそ $${N}$。面積と合う。` });
  },
};

/* ---- diff：よこが、たてより長い ---- */

interface Diff {
  d: Rat;
  S: Rat;
  dir: 'more' | 'less';
}
/** st：0 はじめ、1 x、2 よこ、3 面積の式。正方形の部分（x×x）と、のこり（x×d）に分けて見せる */
function diffFig({ d, S, dir }: Diff, st: number, r?: Rt, ok: boolean = true): Scene {
  const more = dir === 'more',
    H = 108,
    k = r && ok ? Math.min(0.9, Math.max(0.12, num(d) / r.v)) : 0.42,
    W = more ? H * (1 + k) : H * (1 - k),
    X = Math.max(50, 140 - (more ? W : H) / 2),
    Y = 26,
    box = [X, Y, W, H] as const;
  const e = plus('x', more ? d : qneg(d));
  const wv = r ? r.v + (more ? 1 : -1) * num(d) : 0;
  const els: El[] = [];
  if (more) els.push(boxAt('sq', X, Y, H, H, { pen: 'g', w: 1.4, dash: true, enter: 'none' }), side('dd', 'b', [X + H, Y, W - H, H], nd(d), { pen: 'd', off: 11 }));
  else els.push(boxAt('sq', X, Y, H, H, { pen: 'g', w: 1.4, dash: true, enter: 'none' }), side('dd', 'b', [X + W, Y, H - W, H], nd(d), { pen: 'd', off: 11 }));
  els.push(boxAt('r', ...box, { pen: r && !ok ? 'e' : 'b', fill: st === 3 ? 0.3 : 0.14, w: 2.2, enter: 'none' }));
  els.push(side('dh', 'l', box, r ? show(r.mx, r.v) : st >= 1 ? 'x' : '？', { pen: 'a' }), side('dw', 't', box, r ? show(r.lin(1, more ? d : qneg(d)), wv) : st >= 2 ? e : '？', { pen: 'c' }));
  /* 点線（正方形のはし）にかからないように、面積の数は正方形の中に書く */
  if (!(r && !ok)) els.push(lab('S', X + (more ? H : W) / 2, Y + H / 2, sq(S, 'cm'), { size: W < 70 ? 13 : 15, pen: 'b', bold: true, enter: 'none' }));
  if (r) els.push(stamp(278, Y + H / 2, ok));
  return sheet(`よこが、たてより${td(d)}cm${more ? '長い' : '短い'}長方形。面積は${td(S)}cm²${['', '。たてが x', '。よこも x の式で書いてある', '。たて×よこが面積'][st]}${r ? (ok ? '。解を入れると合う' : '。解を入れると、長さが正の数にならない') : ''}`, [() => ({ els, h: Y + H + 26 })]);
}
export const diff: Word<Diff> = {
  kind: {
    k: 'diff',
    name: 'たてとよこのちがい',
    group: '面積と長さ',
    sub: 'よこが、たてより5cm長い',
    form: 'よこが、たてより {0} cm {a}長方形。\n面積（$"cm"^2$）は {1} 。\nたてとよこの長さは？',
    f: [
      { name: '長さのちがい', ops: '.', size: 's' },
      { name: '面積', ops: '.', size: 'm' },
    ],
    o: [
      {
        name: '長いか短いか',
        items: [
          { v: 'more', t: '長い' },
          { v: 'less', t: '短い' },
        ],
      },
    ],
    ex: [vals('diff', [5, 84], ['more']), vals('diff', [3, 40], ['less']), vals('diff', [4, 16], ['more'])],
  },
  make: (t) => {
    const a = t.ri(3, 12),
      d = t.ri(2, 9);
    return t.chance(0.65) ? vals('diff', [d, a * (a + d)], ['more']) : vals('diff', [d, a * (a + d)], ['less']);
  },
  read: (v) => ({ d: rNum(v.f[0], '長さのちがい', { pos: true, max: 10000 }), S: rNum(v.f[1], '面積', { pos: true, max: 100000000 }), dir: rOpt(v, 0, ['more', 'less'] as const) }),
  text: (p) => `よこがたてより${td(p.d)}cm${p.dir === 'more' ? '長く' : '短く'}、面積が${td(p.S)}cm²の長方形`,
  ask: ({ d, S, dir }) => `よこが、たてより $${nd(d)}$ cm ${dir === 'more' ? '長い' : '短い'}長方形がある。面積は $${sq(S, 'cm')}$ である。たてとよこの長さを求めよう。`,
  start: () => '長方形の、たてとよこの長さを求める',
  solve(p) {
    const { d, S, dir } = p,
      s = new Story(),
      more = dir === 'more',
      sd = more ? d : qneg(d),
      e = plus('x', sd),
      N = nd(S),
      F = (n: number, r?: Rt, ok?: boolean): Scene => diffFig(p, n, r, ok);
    s.draw(F(0), { desc: `点線は、たてと同じ長さの正方形。よこは、それより $${nd(d)}$ cm ${more ? '長い' : '短い'}` });
    s.let('たての長さ', 'cm', {
      fig: F(1),
      ng: [
        ['たてとよこのちがい', `$${nd(d)}$ cm と、もう分かっているよ`],
        ['長方形の面積', `$${sq(S, 'cm')}$ と、もう分かっているよ`],
        ['まわりの長さ', 'たてを x にすると、よこも x で書けて、面積の式が作れるよ'],
      ],
      why: why('よこを x にしたら、だめ？', `よい。よこを $x$ とすると、たては $${plus('x', qneg(sd))}$。**同じ答え**になる。`, [{ text: '「たては」「よこは」のどちらを $x$ としたかを、さいごまで覚えておこう。' }]),
    });
    s.put(name('よこの長さ', e), {
      label: 'よこの長さを x で表す',
      goal: 'たてとのちがいから、よこを x で書く',
      desc: `たて $x$ cm より $${nd(d)}$ cm ${more ? '長い' : '短い'}`,
      fig: F(2),
      quiz: askE('よこの長さは、何 cm？', e, [
        [plus('x', qneg(sd)), `よこのほうが${more ? '長い' : '短い'}よ`],
        [nx(d), '何倍かではなく、いくつちがうかを見よう'],
        [`${nd(d)}-x`, `合わせて $${nd(d)}$ cm、ではないよ`],
      ]),
    });
    const L = `x(${e})`;
    s.equate(eq(L, N), {
      same: '長方形の面積',
      desc: `たて×よこが、$${N}$ になる`,
      fig: F(3),
      quiz: askQ(`${L}=${N}`, [
        [`x+(${e})=${N}`, '面積は、たて×よこ だよ'],
        [`x^2${more ? '+' : '-'}${nd(d)}=${N}`, `$${e}$ の**全体**をかけるから、かっこがいるよ`],
        [`2x+2(${e})=${N}`, 'それは、まわりの長さだよ'],
      ]),
      why: why('かっこをはずすと、図のどこになるの？', more ? '**正方形** $x^2$ と、のこりの細長い長方形になる。' : '大きい**正方形** $x^2$ から、細長い長方形を取った形になる。', [{ lines: ctr(`${L}=x^2${more ? '+' : '-'}${nx(d)}`), note: `$x^2$ は点線の正方形、$${nx(d)}$ は、はば $${nd(d)}$ cm の長方形` }, { fig: F(3), note: 'たては、どちらも $x$ cm' }]),
    });
    const good = solvePick(s, new Quad(L, N), {
      what: 'たての長さ',
      judge: (r) => {
        const w = r.lin(1, sd),
          wv = r.v + num(sd),
          ok = r.v > 1e-9 && wv > 1e-9;
        return {
          ok,
          say: ok ? `たて $${r.mx}$ cm、よこ $${w}$ cm。どちらも正の数で、長さとして合う` : `$${r.mx}$ は負の数。長さが負の長方形はかけない`,
          hint: 'たての長さが、その数になる長方形をかけるかな？',
          fig: F(2, r, ok),
          ...(ok && r.rat ? { lines: [ctr(`${r.mx}×${w}=${N}`)] } : {}),
        };
      },
      why: whyPick('たての長さは、**0 より大きい**数だから。', [{ text: '負の数どうしの積も正の数になる。だから、式の上では負の解も成り立ってしまう。' }]),
    });
    const g = good[0],
      w = g.lin(1, sd);
    const ans = `たて $${g.mx}'cm'$、よこ $${w}'cm'$`;
    s.answer(ans, {
      desc: `よこは、たてより $${nd(d)}$ cm ${more ? '長い' : '短い'} $${w}$ cm`,
      quiz: askAns(ans, [
        [`たて $${w}'cm'$、よこ $${g.mx}'cm'$`, `長いのは${more ? 'よこ' : 'たて'}だよ`],
        [`たて $${g.mx}'cm'$`, 'よこの長さも、きかれているよ'],
        [`たて $${g.mx}'cm'$、よこ $${nd(d)}'cm'$`, `$${nd(d)}$ cm は、長さのちがいだよ`],
      ]),
    });
    return s.done({ check: g.rat ? `図のように分けて確かめる。正方形 $${nd(g.rat)}×${nd(g.rat)}=${nd(qmul(g.rat, g.rat))}$ ${more ? 'に' : 'から'}、$${nd(g.rat)}×${nd(d)}=${nd(qmul(g.rat, d))}$ を${more ? 'たす' : 'ひく'}と $${N}$。面積と合う。` : `およその数で確かめる。$${r1(g.v)}×${r1(g.v + num(sd))}$ は、およそ $${N}$。面積と合う。` });
  },
};

/* ---- str：正方形のたてとよこを変える ---- */

interface Str {
  a: Rat;
  b: Rat;
  da: 'less' | 'more';
  db: 'less' | 'more';
  S: Rat;
  how: 'cm' | 'times';
}
/** st：0 はじめ、1 x、2 新しいたて、3 新しいよこ、4 面積の式 */
function strFig(p: Str, st: number, r?: Rt, ok: boolean = true): Scene {
  const { a, b, da, db, S, how } = p,
    sgn = (k: string): number => (k === 'more' ? 1 : -1),
    U = 92,
    big = Math.max(num(a), num(b)),
    /* 変わる長さの割合。解が分かるまでは、だいたいの形 */
    f = (v: Rat): number => (r && ok ? Math.min(0.75, Math.max(0.08, num(v) / r.v)) : 0.16 + 0.2 * (num(v) / big)),
    H = U * (1 + sgn(da) * f(a)),
    W = U * (1 + sgn(db) * f(b)),
    top = 26 + Math.max(0, H - U),
    X = 92,
    bot = top + U;
  const eA = plus('x', da === 'more' ? a : qneg(a)),
    eB = plus('x', db === 'more' ? b : qneg(b));
  const els: El[] = [boxAt('sq', X, bot - U, U, U, { pen: 'a', w: 1.8, dash: true, fill: 0.05, enter: 'none' })];
  if (r && !ok) {
    els.push(lab('m1', X + U / 2, bot - U / 2, `1辺 ${show(r.mx, r.v)}`, { size: 14, pen: 'e', bold: true }));
    if (da === 'less') els.push(lab('m2', X + U + 24, bot - U / 2 - 12, `たて ${show(r.lin(1, qneg(a)), r.v - num(a))}`, { size: 14, pen: 'e', anchor: 'l' }));
    if (db === 'less') els.push(lab('m3', X + U + 24, bot - U / 2 + 14, `よこ ${show(r.lin(1, qneg(b)), r.v - num(b))}`, { size: 14, pen: 'e', anchor: 'l' }));
  } else {
    if (st >= 2) els.push(boxAt('nw', X, bot - H, st >= 3 ? W : U, H, { pen: 'b', fill: st === 4 ? 0.32 : 0.18, w: 2.4, enter: 'fade' }));
    els.push(lab('sx', X + U / 2, bot - 11, r ? show(r.mx, r.v) : st >= 1 ? 'x' : '？', { size: 13.5, pen: 'a', bold: true }));
    if (st >= 2) els.push(side('dh', 'l', [X, bot - H, W, H], r ? show(r.lin(1, da === 'more' ? a : qneg(a)), 0) : eA, { pen: 'b' }));
    if (st >= 3) els.push(side('dw', 't', [X, bot - H, W, H], r ? show(r.lin(1, db === 'more' ? b : qneg(b)), 0) : eB, { pen: 'b' }));
  }
  const word = (v: Rat, d: string): string => `${nd(v)}'cm' ${d === 'more' ? '長く' : '短く'}`;
  if (st < 4 && !r) els.push(lab('c1', 238, bot - 62, `たて ${word(a, da)}`, { size: 13, anchor: 'l', enter: 'none', ...(st === 2 ? { bold: true, pen: 'b' } : {}) }), lab('c2', 238, bot - 40, `よこ ${word(b, db)}`, { size: 13, anchor: 'l', enter: 'none', ...(st === 3 ? { bold: true, pen: 'b' } : {}) }));
  els.push(lab('cap', 150, bot + 20, `新しい面積は ${how === 'cm' ? `#b{${sq(S, 'cm')}}` : `もとの正方形の #b{${nd(S)}倍}`}`, { size: 14, bold: true, enter: 'none' }));
  if (r) els.push(stamp(290, bot + 20, ok));
  return sheet(`正方形のたてを${td(a)}cm${da === 'more' ? '長く' : '短く'}、よこを${td(b)}cm${db === 'more' ? '長く' : '短く'}した長方形${['', '。もとの正方形の1辺が x', '。新しいたてが x の式で書いてある', '。新しいたてとよこが x の式で書いてある', '。新しい面積の式ができる'][st]}${r ? (ok ? '。解を入れると合う' : '。解を入れると、長さが正の数にならない') : ''}`, [() => ({ els, h: bot + 30 })], { min: 178 });
}
export const str: Word<Str> = {
  kind: {
    k: 'str',
    name: '正方形の辺を変える',
    group: '面積と長さ',
    sub: 'たてを短く、よこを長く',
    form: '正方形のたてを {0} cm {a}、\nよこを {1} cm {b}すると、\n面積が{c} {2} になった。\nもとの1辺は？',
    f: [
      { name: 'たての変わる長さ', ops: '.', size: 's' },
      { name: 'よこの変わる長さ', ops: '.', size: 's' },
      { name: '新しい面積', ops: '.', size: 'm' },
    ],
    o: [
      {
        name: 'たて',
        items: [
          { v: 'less', t: '短く' },
          { v: 'more', t: '長く' },
        ],
      },
      {
        name: 'よこ',
        items: [
          { v: 'more', t: '長く' },
          { v: 'less', t: '短く' },
        ],
      },
      {
        name: '面積の言い方',
        items: [
          { v: 'cm', t: '（cm² で）' },
          { v: 'times', t: 'もとの（何倍）' },
        ],
      },
    ],
    ex: [vals('str', [2, 5, 78], ['less', 'more', 'cm']), vals('str', [3, 4, 30], ['less', 'less', 'cm']), vals('str', [3, 4, 2], ['more', 'more', 'times'])],
    note: '「もとの（何倍）」をえらんだら、2 のように、倍の数を入れる',
  },
  make: (t) => {
    if (t.chance(0.25)) {
      /* もとの2倍になる：(x+a)(x+b)=2x² の答えが整数になる組 */
      const [a, b] = t.pick([
        [3, 4],
        [2, 3],
        [4, 6],
        [6, 8],
        [2, 4],
        [6, 5],
      ].filter(([p, q]) => Number.isInteger(((p + q) + Math.sqrt((p + q) ** 2 + 4 * p * q)) / 2)));
      return vals('str', [a, b, 2], ['more', 'more', 'times']);
    }
    const da = t.pick(['less', 'less', 'more'] as const),
      db = da === 'more' ? 'less' : t.pick(['more', 'more', 'less'] as const);
    const a = t.ri(2, 6),
      b = t.ri(2, 6),
      x = t.ri(Math.max(a, b) + 2, 14);
    return vals('str', [a, b, (x + (da === 'more' ? a : -a)) * (x + (db === 'more' ? b : -b))], [da, db, 'cm']);
  },
  read: (v) => {
    const how = rOpt(v, 2, ['cm', 'times'] as const);
    return { da: rOpt(v, 0, ['less', 'more'] as const), db: rOpt(v, 1, ['more', 'less'] as const), how, a: rNum(v.f[0], 'たての変わる長さ', { pos: true, max: 1000 }), b: rNum(v.f[1], 'よこの変わる長さ', { pos: true, max: 1000 }), S: rNum(v.f[2], how === 'cm' ? '新しい面積' : '何倍か', { pos: true, max: how === 'cm' ? 10000000 : 1000 }) };
  },
  text: (p) => `正方形のたてを${td(p.a)}cm${p.da === 'more' ? '長く' : '短く'}、よこを${td(p.b)}cm${p.db === 'more' ? '長く' : '短く'}：${p.how === 'cm' ? `${td(p.S)}cm²` : `${td(p.S)}倍`}`,
  ask: ({ a, b, da, db, S, how }) => `正方形のたてを $${nd(a)}$ cm ${da === 'more' ? '長く' : '短く'}し、よこを $${nd(b)}$ cm ${db === 'more' ? '長く' : '短く'}して長方形を作ると、面積が${how === 'cm' ? ` $${sq(S, 'cm')}$` : `、もとの正方形の $${nd(S)}$ 倍`}になった。もとの正方形の1辺の長さを求めよう。`,
  start: () => 'もとの正方形の1辺の長さを求める',
  solve(p) {
    const { a, b, da, db, S, how } = p,
      s = new Story(),
      sa = da === 'more' ? a : qneg(a),
      sb = db === 'more' ? b : qneg(b),
      eA = plus('x', sa),
      eB = plus('x', sb),
      R = how === 'cm' ? nd(S) : nx(S, 'x^2'),
      F = (n: number, r?: Rt, ok?: boolean): Scene => strFig(p, n, r, ok),
      w = (d: string): string => (d === 'more' ? '長く' : '短く');
    s.draw(F(0), { desc: '点線が、もとの正方形。たてとよこを、それぞれ変えて、長方形にする' });
    s.let('もとの正方形の1辺', 'cm', {
      fig: F(1),
      ng: [
        ['新しい長方形の面積', how === 'cm' ? `$${sq(S, 'cm')}$ と、もう分かっているよ` : '1辺を x にすれば、x の式で書けるよ'],
        ['たての変わる長さ', `$${nd(a)}$ cm と、もう分かっているよ`],
        ['よこの変わる長さ', `$${nd(b)}$ cm と、もう分かっているよ`],
      ],
    });
    s.put(name('新しいたて', eA), {
      label: '新しいたてを x で表す',
      goal: '変えたあとの、たての長さを書く',
      desc: `もとの $x$ cm より、$${nd(a)}$ cm ${w(da)}する`,
      fig: F(2),
      quiz: askE('新しいたての長さは、何 cm？', eA, [
        [plus('x', qneg(sa)), `たては、${w(da)}したんだったね`],
        [`${nd(a)}-x`, da === 'more' ? `もとの $x$ cm に、$${nd(a)}$ cm をつぎたすよ` : `ひく順番に気をつけよう。もとの長さから、$${nd(a)}$ cm を切るよ`],
        [nx(a), '何倍かではなく、何 cm 変わるかだよ'],
      ]),
      why: why('もとの長さが分からないのに、書けるの？', '「$x$ cm」と名前をつけたから。**変わり方**が分かれば、変えたあとも書ける。', [{ text: `たとえば、もとが $10$ cm なら、新しいたては $10${da === 'more' ? '+' : '-'}${nd(a)}=${nd(qadd(Q(10), sa))}$ cm。$10$ の所が $x$ になっただけ。` }]),
    });
    s.put([name('新しいたて', eA), name('新しいよこ', eB)], {
      label: '新しいよこを x で表す',
      goal: '変えたあとの、よこの長さを書く',
      desc: `もとの $x$ cm より、$${nd(b)}$ cm ${w(db)}する`,
      fig: F(3),
      quiz: askE('新しいよこの長さは、何 cm？', eB, [
        [plus('x', qneg(sb)), `よこは、${w(db)}したんだったね`],
        num(sa) + num(sb) === -num(sb) ? null : [plus(plus('x', sa), sb), 'よこの長さは、たての変わり方とは関係ないよ'],
        [nx(b), '何倍かではなく、何 cm 変わるかだよ'],
      ]),
    });
    const L = `(${eA})(${eB})`;
    s.equate(eq(L, R), {
      same: '新しい長方形の面積',
      desc: how === 'cm' ? `新しいたて×よこが、$${R}$ になる` : `もとの面積は $x^2$。新しい面積は、その $${nd(S)}$ 倍`,
      fig: F(4),
      quiz: askQ(`${L}=${R}`, [
        how === 'times' ? [`${L}=${nd(S)}`, `$${nd(S)}$ は面積ではなく、「もとの何倍か」だよ`] : [`x^2=${R}`, 'それは、もとの正方形の面積だよ。変えたあとの式を作ろう'],
        [`(${plus('x', qneg(sa))})(${plus('x', qneg(sb))})=${R}`, '長くするのと、短くするのが、逆になっているよ'],
        [`(${eA})+(${eB})=${R}`, '面積は、たて×よこ だよ'],
        how === 'times' ? [`${L}=${nx(S)}`, 'もとの正方形の面積は、$x×x$ だよ'] : null,
      ]),
      why: how === 'cm' ? why('もとの面積は、使わないの？', '分かっているのは、**新しい長方形**の面積。だから、新しいたてとよこで式を作る。', [{ fig: F(4), note: 'だいだいの長方形の面積を、2通りに書く' }]) : why('もとの面積が分からないのに、式になるの？', 'もとの面積も、**x で書ける**から。1辺が $x$ cm の正方形だから、$x^2$。', [{ lines: ctr(`x^2×${nd(S)}=${R}`), note: `もとの面積の $${nd(S)}$ 倍` }]),
    });
    const Qd = new Quad(L, R);
    const good = solvePick(s, Qd, {
      what: 'もとの1辺の長さ',
      judge: (r) => {
        const A = r.v + num(sa),
          B = r.v + num(sb),
          ok = r.v > 1e-9 && A > 1e-9 && B > 1e-9;
        const bad = r.v <= 1e-9 ? `$${r.mx}$ は${r.v < -1e-9 ? '負の数' : '$0$'}。正方形の1辺にはならない` : `$${r.mx}$ cm${approx(r.mx, r.v)}の正方形からは、$${nd(A <= 1e-9 ? a : b)}$ cm 短くできない`;
        return {
          ok,
          say: ok ? `新しい長方形は、たて $${r.lin(1, sa)}$ cm、よこ $${r.lin(1, sb)}$ cm。どちらも正の数` : bad,
          hint: r.v <= 0 ? 'その長さの正方形を、かけるかな？' : 'その正方形の辺を、問題のとおりに短くできるかな？',
          fig: F(3, r, ok),
          ...(ok && r.rat ? { lines: how === 'cm' ? [ctr(`${r.lin(1, sa)}×${r.lin(1, sb)}=${R}`)] : [name('新しい面積', `${r.lin(1, sa)}×${r.lin(1, sb)}=${nd(qmul(qadd(r.rat, sa), qadd(r.rat, sb)))}`), name('もとの面積', `${r.mx}×${r.mx}=${nd(qmul(r.rat, r.rat))}`)] } : {}),
        };
      },
      why: whyPick(da === 'less' || db === 'less' ? '長さは **0 より大きい**。もとの1辺も、短くしたあとの辺も、正の数でないといけない。' : 'もとの正方形の1辺は、**0 より大きい**数だから。', [{ text: da === 'less' || db === 'less' ? `$${nd(num(a) > num(b) && da === 'less' ? a : db === 'less' ? b : a)}$ cm 短くするのだから、もとの1辺は、それより長いはず。` : '長くする前の正方形が、そもそもかけるかどうかを見る。' }]),
    });
    if (!good.length) {
      const none = !Qd.roots.nums.length;
      return s.none('この数だと、あてはまる正方形は無い', { desc: none ? '方程式に、解が無い' : 'どの解も、長さにはできない', check: how === 'times' ? `$x$ をいろいろ変えても、面積がちょうど $${nd(S)}$ 倍になることはない。` : `短くしたあとも長さが正の数になる $x$ の中には、面積が $${R}$ cm² になるものが見つからない。` });
    }
    const g = good[good.length - 1];
    const ans = good.map((r) => `$${r.mx}'cm'$${approx(r.mx, r.v, 'cm')}`).join('、');
    s.answer(ans, {
      desc: '$x$ は、もとの正方形の1辺だった',
      quiz: askAns(ans, [
        [`$${g.lin(1, sa)}'cm'$`, 'それは、新しい長方形のたての長さだよ'],
        [`$${g.lin(1, sb)}'cm'$`, 'それは、新しい長方形のよこの長さだよ'],
        g.rat ? [`$${nd(qmul(g.rat, g.rat))}'cm'^2$`, 'それは、もとの正方形の面積だよ'] : null,
      ]),
    });
    const A = g.rat ? qmul(qadd(g.rat, sa), qadd(g.rat, sb)) : null,
      o = g.rat ? qmul(g.rat, g.rat) : null;
    return s.done({
      check: A && o ? (how === 'times' ? `わり算で確かめる。$${nd(A)}÷${nd(o)}=${nd(S)}$ で、ちょうど $${nd(S)}$ 倍。` : `もとの正方形から、1つずつ変えて確かめる。たてだけ変えると $${nd(qadd(g.rat!, sa))}×${nd(g.rat!)}=${nd(qmul(qadd(g.rat!, sa), g.rat!))}$。よこも変えると、$${nd(qadd(g.rat!, sa))}×${nd(b)}=${nd(qmul(qadd(g.rat!, sa), b))}$ ${db === 'more' ? 'ふえる' : 'へる'}ので $${nd(A)}$ cm²。問題と合う。`) : `およその数で確かめる。$x$ を $${r1(g.v)}$ とすると、$${r1(g.v + num(sa))}×${r1(g.v + num(sb))}$ は、およそ $${how === 'cm' ? R : r1(num(S) * g.v * g.v)}$。`,
    });
  },
};