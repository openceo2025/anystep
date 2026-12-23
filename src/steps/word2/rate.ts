/* 割合の問題。
 *   pop 去年と今年の人数の増減   price 定価と割引   cost 仕入れ値と利益   rate 男子の何%と女子の何%   ave 平均点と人数
 * はじめの4つは「もとになる量 x、y の合計」と「その何%かの合計」の2つの式なので、1つの組み立てを共通で使う。 */
import { UserError } from '../../core/step.ts';
import { StepTable, at, bars, boxAt, sheet, type BarPart, type Block } from '../../figure/story.ts';
import { seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { why } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { Simul } from '../../kit/simul.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rInt, rNum, rOpt, vals } from '../../kit/vals.ts';
import { Flow, Q, askAns, askE, askT, askXY, cardEq, cramer, fitCount, fitMoney, isNat, lin, name, nd, num, nx, pc, pd, qadd, qdiv, qmul, qsub, sp, td, whyFit, type Kn, type NgE, type Rat, type Word } from './word.ts';

const H = Q(100);
/** z の q% */
const pct = (q: Rat, z: Rat): Rat => qdiv(qmul(q, z), H);
const neg = (q: Rat): Rat => Q(-q.n, q.d);
const abs = (q: Rat): Rat => (q.n < 0 ? neg(q) : q);
/** 百分率の意味。はじめて出てくる所で見せる */
const whyPct = (q: Rat, what: string): Why => why('% は、どうやって式にするの？', `**1% は、100 分の 1**。だから ${td(q)}% は、もとの数の $${pc(q)}$ 倍。`, [{ lines: ctr(`200×${pc(q)}=${nd(qmul(q, Q(2)))}`), note: `たとえば ${what}が 200 なら、その ${td(q)}% は $${nd(qmul(q, Q(2)))}$` }, { lines: ctr(`x×${pc(q)}=${pc(q, 'x')}`), note: '$x$ でも、同じように書ける' }], `$${nx(q, 'x')}$ と書くと、もとの数の $${nd(q)}$ **倍**になってしまう。`);

interface W {
  /** add…もとの量に、何%かがつけ足される（減る）。in…もとの量の中の、何%か */
  kind: 'add' | 'in';
  /** 式に使う%。減るときは負 */
  a: Rat;
  b: Rat;
  N: Rat;
  D: Rat;
  A: string;
  B: string;
  u: string;
  nA: string;
  nB: string;
  /** 表の行の名前 */
  r0: string;
  r1: string;
  r2?: string;
  tA: string;
  tB: string;
  /** 図の、何%かの部分の文字 */
  la: string;
  lb: string;
  /** 「in」のときの、残りの部分の文字 */
  ra?: string;
  rb?: string;
  sum0: string;
  draw: string;
  xy: NgE;
  whyXY: Why;
  pre?: (f: Flow, fig: (k: number) => Scene) => void;
  dPart: string;
  ngPart: NgE;
  whyPart: Why;
  dEq2: string;
  ngEq2: NgE;
  whyEq2: Why;
  qEq2: string;
  /** 数がおかしいときのわけ（なければ ''） */
  bad: (x: Rat, y: Rat) => string;
  noneWhy: string;
  fit: Why;
  /** きかれているのが、もとの量でないとき（今年の人数など） */
  after?: { nA: string; nB: string; label: string; goal: string; desc: string; q: string; ng: NgE; why: Why };
  done: (x: Rat, y: Rat) => string;
}
function solvePart(w: W): KitSolution {
  const { a, b, N, D, u } = w,
    add = w.kind === 'add';
  const r = cramer(1, 1, N, a, b, qmul(D, H))!,
    { x, y } = r;
  const f = new Flow(new Simul(`x+y=${nd(N)}`, `${lin(a, b)}=${nd(qmul(D, H))}`));
  const PA = `${a.n < 0 ? '-' : ''}${pc(abs(a), 'x')}`,
    PB = `${b.n < 0 ? '-' : ''}${pc(abs(b), 'y')}`;
  const tab = new StepTable(
    'w',
    [
      ['', w.A, w.B, '合計'],
      [`"${w.r0}（${u}）"`, { v: 'x', at: 1 }, { v: 'y', at: 1 }, nd(N)],
      [`"${w.r1}（${u}）"`, { v: PA, at: 3 }, { v: PB, at: 3 }, nd(D)],
      ...(w.r2 ? [[`"${w.r2}（${u}）"`, { v: '', at: 20 }, { v: '', at: 20 }, { v: nd(qadd(N, D)), at: 20 }]] : []),
    ],
    { head: 'both' },
  );
  const row = (i: number): string[] => [1, 2, 3].map((j) => `${i}-${j}`);
  const good = x.n > 0 && y.n > 0;
  const fig = (k: number, v: Kn = {}, end = false): Scene => {
    /* もとの量の長さ。分かるまでは、だいたいの長さ。分かったら、本当の比（短すぎないようにする） */
    const [LX, LY] = v.x && v.y && good ? (num(x) > num(y) ? [100, Math.max(30, (100 * num(y)) / num(x))] : [Math.max(30, (100 * num(x)) / num(y)), 100]) : [100, 84];
    const set: Record<string, string> = { ...(v.x ? { '1-1': nd(v.x), '2-1': nd(pct(a, v.x)) } : {}), ...(v.y ? { '1-2': nd(v.y), '2-2': nd(pct(b, v.y)) } : {}), ...(end ? { '3-1': nd(qadd(x, pct(a, x))), '3-2': nd(qadd(y, pct(b, y))) } : {}) };
    const h = end ? 3 : k === 2 || v.on === 0 ? 1 : k === 4 || v.on === 1 ? 2 : 0;
    const bar = (nm: string, L: number, q: Rat, c: string, pen: Pen, lab: string, res: string | undefined, id: string): { name: string; parts: BarPart[]; up: { of: [number, number]; v: string; pen: Pen; hot?: boolean }[] } => {
      const p = L * (add ? Math.min(0.4, Math.max(0.24, Math.abs(num(q)) / 100)) : Math.min(0.78, Math.max(0.24, num(q) / 100)));
      const hot = h === 2 ? { hot: true } : {};
      const parts: BarPart[] = add
        ? q.n < 0
          ? [{ n: L - p, v: '', pen, id: `${id}0` }, { n: p, v: lab, pen: 'e', dash: true, id: `${id}1`, ...hot }]
          : [{ n: L, v: '', pen, id: `${id}0` }, { n: p, v: lab, pen: 'b', id: `${id}1`, ...hot }]
        : [{ n: p, v: lab, pen: 'b', id: `${id}1`, ...hot }, { n: L - p, v: res ?? '', pen: res ? 'e' : pen, ...(res ? { dash: true } : {}), id: `${id}0` }];
      return { name: nm, parts, up: [{ of: add && q.n > 0 ? [0, 0] : [0, 1], v: `"${w.r0} "${c} "${u}"`, pen, ...(h === 1 ? { hot: true } : {}) }] };
    };
    const cx = v.x ? nd(v.x) : k ? 'x' : '？',
      cy = v.y ? nd(v.y) : k ? 'y' : '？';
    return sheet(`${w.A}と${w.B}の${w.r0}の帯と、${w.r0}・${w.r1}の表${k ? (v.x && v.y ? `。${w.nA}は ${td(v.x)} ${u}、${w.nB}は ${td(v.y)} ${u}` : `。${w.nA}は x ${u}、${w.nB}は y ${u}`) : ''}`, [
      (yy) => bars('b', [bar(w.A, LX, a, cx, k ? 'a' : 'g', w.la, w.ra, 'x'), bar(w.B, LY, b, cy, k ? 'c' : 'g', w.lb, w.rb, 'y')], { y: yy, h: 26, gap: 6, nameW: 44, max: add ? 142 : 100 }),
      (yy) => tab.at(end ? 20 : k > 4 ? 9 : k === 2 ? 1 : k, { y: yy, set, ask: k === 0 ? ['1-1', '1-2'] : k === 2 ? ['2-1', '2-2'] : false, ...(v.both ? { hot: [...row(1), ...row(2)] } : h ? { hot: row(h), signs: { row: h, v: [h === 2 && b.n < 0 ? null : '+', '='] } } : {}) }),
    ], { gap: 8 });
  };
  f.draw({ fig: fig(0), desc: w.draw });
  f.let(w.nA, u, w.nB, u, { fig: fig(1), quiz: askXY(`${w.nA} と ${w.nB}`, w.xy), why: w.whyXY });
  f.eq(0, {
    fig: fig(2),
    label: `${w.r0}の式をつくる`,
    desc: `表の「${w.r0}」の行を、横に見る。${w.sum0}`,
    quiz: askE(`「${w.r0}」の行からできる式は、どれ？`, `x+y=${nd(N)}`, [
      nd(N) !== nd(D) && [`x+y=${nd(D)}`, `$${nd(D)}$ は「${w.r1}」の行の数だよ`],
      [`x-y=${nd(N)}`, '合わせた数だから、たすよ'],
      [`${PA}${b.n < 0 ? '' : '+'}${PB}=${nd(N)}`, `$${nd(N)}$ ${u}は、${w.r0}そのものの合計だよ`],
    ]),
  });
  w.pre?.(f, fig);
  f.put([name(w.tA, PA), name(w.tB, PB)], { label: `${w.r1}を表す`, goal: `「${w.r1}」の行を、x、y の式でうめる`, desc: w.dPart, fig: fig(3), quiz: askE(`${w.tA}は、どう書く？`, PA, w.ngPart), why: w.whyPart });
  const PB1 = `${b.n < 0 ? '-' : '+'}${pc(abs(b), 'y')}`;
  f.eq(1, {
    raw: cardEq(PA, PB1, nd(D), '②'),
    fig: fig(4),
    label: `${w.r1}の式をつくる`,
    desc: w.dEq2,
    quiz: askE(w.qEq2, `${PA}${PB1}=${nd(D)}`, w.ngEq2),
    why: w.whyEq2,
  });
  f.tidy({
    label: '両辺を100倍する',
    badge: '×100',
    goal: '分数をなくして、整数だけの式にする',
    desc: '②の両辺に 100 をかける。分母の 100 が消える',
    fig: fig(5),
    quiz: askE('②の両辺を 100 倍すると？', `${lin(a, b)}=${nd(qmul(D, H))}`, [
      D.n !== 0 && [`${lin(a, b)}=${nd(D)}`, '右辺にも、わすれずに 100 をかけよう'],
      [`${lin(qmul(a, H), qmul(b, H))}=${nd(qmul(D, H))}`, '分数に 100 をかけると、分母の 100 が消えるよ'],
    ]),
    why: why('なぜ、100 をかけていいの？', '等しいものに同じ数をかけても、**等しいまま**だから。', [{ lines: ctr(`${pc(abs(a), 'x')}×100=${nx(abs(a), 'x')}`), note: '分母の 100 と、かけた 100 が約分される' }], '右辺にも 100 をかける。かけわすれが、いちばん多いまちがい。'),
  });
  f.solve((v) => fig(5, v));
  const [xa, yb] = [pct(a, x), pct(b, y)];
  const lines = [name(w.r0, `${nd(x)}+${pd(y)}=${nd(N)}`), name(w.r1, `${nd(xa)}${yb.n < 0 ? `-${nd(neg(yb))}` : `+${nd(yb)}`}=${nd(D)}`)];
  const bad = w.bad(x, y);
  if (bad) {
    f.check(lines, { ok: false, fig: fig(5, r), desc: `計算は合っている。でも、${w.nA}が $${nd(x)}$ ${u}、${w.nB}が $${nd(y)}$ ${u}は、おかしい`, why: w.fit });
    return f.none(`この数だと、${bad}`, { desc: '式の解が、いつも答えになるとはかぎらない', check: w.noneWhy });
  }
  f.check(lines, { fig: fig(5, r), desc: `${w.r0}の合計も、${w.r1}の合計も、問題と合う`, why: w.fit });
  const ngBase: NgE = [
    nd(x) !== nd(y) && [`${w.nA} $${nd(y)}$ ${u}、${w.nB} $${nd(x)}$ ${u}`, `$x$ は、どちらだったかな？`],
    [`${w.nA} $${nd(abs(xa))}$ ${u}、${w.nB} $${nd(abs(yb))}$ ${u}`, `それは、表の「${w.r1}」の行の数だよ`],
  ];
  if (!w.after) {
    f.answer(`${w.nA} **${td(x)} ${u}**、${w.nB} **${td(y)} ${u}**`, { desc: `$x$ は${sp(w.nA)}、$y$ は${sp(w.nB)}。きかれているのは、これだね`, quiz: askAns(`${w.nA} $${nd(x)}$ ${u}、${w.nB} $${nd(y)}$ ${u}`, ngBase) });
    return f.done(w.done(x, y));
  }
  const z = w.after,
    X2 = qadd(x, xa),
    Y2 = qadd(y, yb);
  const e = (q: Rat, d: Rat): string => `${nd(q)}${d.n < 0 ? '-' : '+'}${nd(abs(d))}`;
  f.b.add([name(z.nA, `${e(x, xa)}=${nd(X2)}`), name(z.nB, `${e(y, yb)}=${nd(Y2)}`)], { label: z.label, goal: z.goal, desc: z.desc, fig: fig(5, r, true), quiz: askT(z.q, `$${e(x, xa)}$`, z.ng), why: z.why });
  f.answer(`${z.nA} **${td(X2)} ${u}**、${z.nB} **${td(Y2)} ${u}**`, {
    desc: `$x$、$y$ は${w.r0}。きかれているのは${w.r2}なので、出しなおした数で答える`,
    quiz: askAns(`${z.nA} $${nd(X2)}$ ${u}、${z.nB} $${nd(Y2)}$ ${u}`, [[`${z.nA} $${nd(x)}$ ${u}、${z.nB} $${nd(y)}$ ${u}`, `それは${w.r0}の数だよ。きかれているのは、${w.r2}だね`], [`${z.nA} $${nd(abs(xa))}$ ${u}、${z.nB} $${nd(abs(yb))}$ ${u}`, `それは、表の「${w.r1}」の行の数だよ`]]),
  });
  return f.done(w.done(x, y));
}

/* ---- pop ---- */

interface PopP {
  N: number;
  a: Rat;
  b: Rat;
  n: number;
  how: 'more' | 'less' | 'be';
  want: 'last' | 'this';
}
const popD = (p: PopP): number => (p.how === 'be' ? p.n - p.N : p.how === 'less' ? -p.n : p.n);
const inc = (q: Rat): string => `${td(abs(q))}% ${q.n < 0 ? '減り' : '増え'}`;
export const pop: Word<PopP> = {
  kind: {
    k: 'pop',
    name: '去年と今年の人数',
    group: '割合',
    sub: '5%増えて、4%減った',
    form: '去年の生徒数は、男女合わせて {0} 人。\n今年は、男子が {1}% {a}、\n女子が {2}% {b}、\n全体では {3} 人{c}。\n{d}の人数を求める',
    f: [
      { name: '去年の合計の人数', ops: '', size: 's' },
      { name: '男子の増減の%', ops: '.', size: 's' },
      { name: '女子の増減の%', ops: '.', size: 's' },
      { name: '全体の人数', ops: '', size: 's' },
    ],
    o: [
      { name: '男子は', items: [{ v: 'inc', t: '増え' }, { v: 'dec', t: '減り' }] },
      { name: '女子は', items: [{ v: 'dec', t: '減り' }, { v: 'inc', t: '増え' }] },
      { name: '全体は', items: [{ v: 'more', t: '増えた' }, { v: 'less', t: '減った' }, { v: 'be', t: 'になった' }] },
      { name: '求めるもの', items: [{ v: 'this', t: '今年の男子と女子' }, { v: 'last', t: '去年の男子と女子' }] },
    ],
    ex: [vals('pop', [300, 5, 4, 6], ['inc', 'dec', 'more', 'this']), vals('pop', [500, 10, 5, 520], ['inc', 'dec', 'be', 'last']), vals('pop', [400, 10, 5, 13], ['dec', 'inc', 'less', 'this'])],
    note: '「増えた・減った」なら変わった人数、「になった」なら今年の合計を入れる',
  },
  make: (t) =>
    until(() => {
      const a = t.pick([4, 5, 8, 10, 15, 20]) * t.pick([1, 1, -1]),
        b = t.pick([4, 5, 8, 10, 15, 20]) * t.pick([1, -1, -1]),
        x = t.ri(4, 20) * 20,
        y = t.ri(4, 20) * 20;
      if (a === b || x === y || (a * x) % 100 || (b * y) % 100) return null;
      const D = (a * x + b * y) / 100;
      if (!D || x + y > 700) return null;
      const be = t.chance(0.3);
      return vals('pop', [x + y, Math.abs(a), Math.abs(b), be ? x + y + D : Math.abs(D)], [a > 0 ? 'inc' : 'dec', b > 0 ? 'inc' : 'dec', be ? 'be' : D > 0 ? 'more' : 'less', t.pick(['this', 'this', 'last'])]);
    }),
  read: (v) => {
    const sa = rOpt(v, 0, ['inc', 'dec'] as const) === 'inc',
      sb = rOpt(v, 1, ['inc', 'dec'] as const) === 'inc',
      how = rOpt(v, 2, ['more', 'less', 'be'] as const),
      want = rOpt(v, 3, ['this', 'last'] as const);
    const N = rInt(v.f[0], '去年の合計の人数', { min: 2, max: 1000000 }),
      a0 = rNum(v.f[1], '男子の増減の%', { pos: true, max: 100, noFrac: true }),
      b0 = rNum(v.f[2], '女子の増減の%', { pos: true, max: 100, noFrac: true }),
      n = rInt(v.f[3], '全体の人数', { min: 0, max: 2000000 });
    const a = sa ? a0 : neg(a0),
      b = sb ? b0 : neg(b0);
    if (nd(a) === nd(b)) throw new UserError('男子と女子が同じ割合で変わると、人数が1つに決まりません。ちがう割合にしてください');
    return { N, a, b, n, how, want };
  },
  text: (p) => `去年${p.N}人、男子が${inc(p.a)}、女子が${inc(p.b)}、${p.how === 'be' ? `今年${p.n}人` : `全体で${p.n}人${p.how === 'more' ? '増' : '減'}`}`.replace(/ /g, ''),
  ask: (p) => `ある中学校の去年の生徒数は、男女合わせて ${p.N} 人だった。今年は、去年とくらべて、男子が ${inc(p.a)}、女子が ${inc(p.b)}、全体では ${p.n} 人${p.how === 'be' ? 'になった' : p.how === 'more' ? '増えた' : '減った'}。${p.want === 'this' ? '今年' : '去年'}の男子と女子の生徒数は、それぞれ何人？`,
  start: (p) => `${p.want === 'this' ? '今年' : '去年'}の男子と女子の人数を求める`,
  solve(p) {
    const { N, a, b } = p,
      D = popD(p),
      A = abs(a),
      B = abs(b);
    const ch = D > 0 ? `${D} 人増えた` : D < 0 ? `${-D} 人減った` : '変わらなかった';
    const la = `${a.n < 0 ? '-' : '+'}${nd(A)}"%"`,
      lb = `${b.n < 0 ? '-' : '+'}${nd(B)}"%"`;
    const PA = `${a.n < 0 ? '-' : ''}${pc(A, 'x')}`,
      PB = `${b.n < 0 ? '-' : '+'}${pc(B, 'y')}`;
    return solvePart({
      kind: 'add', a, b, N: Q(N), D: Q(D), A: '男子', B: '女子', u: '人', nA: '去年の男子', nB: '去年の女子', r0: '去年', r1: '増減', r2: '今年', tA: '男子の増減', tB: '女子の増減', la, lb,
      sum0: `男子と女子を合わせて ${N} 人`,
      draw: `もとになるのは「去年」の人数。そこから、男子は ${td(A)}% ${a.n < 0 ? '減り' : '増え'}、女子は ${td(B)}% ${b.n < 0 ? '減った' : '増えた'}`,
      xy: [
        ['今年の男子 と 今年の女子', '「何% 増えた」は、去年の人数をもとにした割合だよ。もとになるほうを文字にしよう'],
        ['男子の増減 と 女子の増減', '増減は、去年の人数が分かれば計算できるよ'],
        ['去年の合計 と 今年の合計', '合計のことは、問題に書いてあるよ'],
      ],
      whyXY: why('きかれていなくても、なぜ去年を x、y とおくの？', `「${td(A)}% ${a.n < 0 ? '減る' : '増える'}」は、**去年の人数の** ${td(A)}% のこと。もとになる量を文字にすると、式がかんたんになる。`, [
        { lines: [ctr(`"去年を" x "とおく" → ${pc(A, 'x')}`), ctr(`"今年を" x "とおく" → x-x÷[${nd(qadd(H, a))}/100]`)], note: '男子の増減の人数。今年を $x$ とおくと、去年にもどすわり算がいる' },
      ], '今年の人数は、去年が分かってから計算すればよい。'),
      ...(p.how === 'be' || D < 0 || a.n < 0 || b.n < 0
        ? {
            pre: (f: Flow, fig: (k: number) => Scene) => {
              if (p.how === 'be')
                f.put(name('全体の増減', `${p.n}-${N}=${D}`), {
                  label: '全体の増減を出す',
                  goal: '今年の合計から、何人変わったかを出す',
                  desc: `去年 ${N} 人が、今年 ${p.n} 人になった。だから、${ch}`,
                  fig: fig(2),
                  quiz: askT('全体では、何人変わった？', D ? ch : '変わらなかった', [[`${p.n} 人${D < 0 ? '減った' : '増えた'}`, `${p.n} 人は、今年の合計だよ`], [`${p.n + N} 人増えた`, '変わった分は、ひき算で出そう']]),
                  why: why('増減を出さなくても、解けるの？', `解ける。今年の人数で式をつくってもよい。ただし、数が大きくなる。`, [{ lines: ctr(`${pc(qadd(H, a), 'x')}+${pc(qadd(H, b), 'y')}=${p.n}`), note: `①の $x+y=${N}$ をこの式からひくと、増減だけの式になる。同じことを言っている` }]),
                });
            },
          }
        : {}),
      dPart: `男子は $x$ 人の ${td(A)}%${a.n < 0 ? '減るから −' : ''}、女子は $y$ 人の ${td(B)}%${b.n < 0 ? '減るから −' : ''}。増えるのを $+$、減るのを $-$ とする`.replace(/%減るから −/g, '% で、減るから $-$'),
      ngPart: [
        [`${a.n < 0 ? '-' : ''}${nx(A, 'x')}`, `${td(A)}% は $${pc(A)}$ だよ。このままだと ${td(A)} 倍になるね`],
        [pc(qadd(H, a), 'x'), 'それは、今年の男子の人数だよ。増減の分だけを書こう'],
        [`${a.n < 0 ? '' : '-'}${pc(A, 'x')}`, `男子は${a.n < 0 ? '減った' : '増えた'}よ。符号を見直そう`],
      ],
      whyPart: whyPct(A, '去年の男子'),
      dEq2: `表の「増減」の行を、横に見る。全体では、${ch}${D < 0 ? `。減ったので $${D}$` : ''}`,
      qEq2: '「増減」の行からできる式は、どれ？',
      ngEq2: [
        [`${pc(qadd(H, a), 'x')}+${pc(qadd(H, b), 'y')}=${D}`, `左辺が「今年の人数」になっているよ。右辺の ${D} は、変わった人数だけだね`],
        [`${PA}${b.n < 0 ? '+' : '-'}${pc(B, 'y')}=${D}`, `女子は${b.n < 0 ? '減った' : '増えた'}よ。符号を見直そう`],
        [`${PA}${PB}=${N + D}`, `${N + D} 人は、今年の合計だよ。変わった人数は？`],
      ],
      whyEq2: why('増減の人数だけで、式をつくっていいの？', '**男子の増減 ＋ 女子の増減 ＝ 全体の増減**。変わらなかった人は、両方からのぞいて考えられる。', [
        { lines: [ctr(`${pc(qadd(H, a), 'x')}+${pc(qadd(H, b), 'y')}=${N + D}`), ctr(`x+y=${N}`), ctr(`${PA}${PB}=${D}`)], note: '今年の合計の式から、去年の合計の式をひくと、増減だけの式になる' },
      ], '「増減だけの式」と「今年の人数の式」を、まぜないこと。'),
      bad: (x, y) => (!isNat(x) || !isNat(y) ? (x.n <= 0 || y.n <= 0 ? '人数が自然数にならない' : '去年の人数が整数にならない') : pct(a, x).d !== 1 || pct(b, y).d !== 1 ? '増えた（減った）人数が整数にならない' : ''),
      noneWhy: `全体の増減の割合は、男子の割合と女子の割合の間になるはず。しかも、人数と増減が、どれも整数になる組でないといけない。`,
      fit: whyFit('人数は**自然数**。増えた（減った）人数も、**整数**でないとおかしい。', `たとえば、去年が 130 人で 5% 増えると、$6.5$ 人増えることになる。そんなことは、あり得ない。`),
      ...(p.want === 'this'
        ? {
            after: {
              nA: '今年の男子', nB: '今年の女子', label: '今年の人数を出す', goal: '去年の人数に、増減をたす',
              desc: `男子は $${nd(abs(pct(a, cramer(1, 1, N, a, b, D * 100)!.x)))}$ 人${a.n < 0 ? '減り' : '増え'}、女子は $${nd(abs(pct(b, cramer(1, 1, N, a, b, D * 100)!.y)))}$ 人${b.n < 0 ? '減った' : '増えた'}`,
              q: '今年の男子の人数は、どう出す？',
              ng: ((x: Rat): NgE => [[`$${nd(x)}${a.n < 0 ? '+' : '-'}${nd(abs(pct(a, x)))}$`, `男子は${a.n < 0 ? '減った' : '増えた'}よ`], [`$${nd(x)}$ のまま`, `$x$ は、去年の男子の人数だよ`]])(cramer(1, 1, N, a, b, D * 100)!.x),
              why: why('ここで終わりにしては、だめなの？', '$x$、$y$ は**去年**の人数。問題できかれているのは、**今年**の人数だから。', [{ text: '解き終わったら、もう一度、問題の最後の文と、「$x$ を何とおいたか」を読みなおそう。' }], '去年の人数を答えにしてしまうのが、いちばん多いまちがい。'),
            },
          }
        : {}),
      done: (x, y) => {
        const [X, Y] = [qadd(x, pct(a, x)), qadd(y, pct(b, y))];
        return `今年の人数でも確かめる。男子 $${nd(X)}$ 人、女子 $${nd(Y)}$ 人で、合わせて $${nd(qadd(X, Y))}$ 人。去年の ${N} 人とくらべると、${ch}。問題と合う。`;
      },
    });
  },
};

/* ---- price ---- */

const GOODS: Record<string, [string, string]> = { shirt: ['シャツ', 'ズボン'], bag: ['かばん', 'くつ'], book: ['ぼうし', '手ぶくろ'] };
interface PriceP {
  N: number;
  a: Rat;
  b: Rat;
  P: number;
  it: string;
}
export const price: Word<PriceP> = {
  kind: {
    k: 'price',
    name: '定価と割引',
    group: '割合',
    sub: '20%引きと30%引き',
    form: '{a}を1つずつ買う。\n定価で買うと、合わせて {0} 円。\n1つめが定価の {1}%引き、\n2つめが定価の {2}%引きなので、\n代金は {3} 円になった',
    f: [
      { name: '定価の合計', ops: '', size: 'm' },
      { name: '1つめの割引の%', ops: '.', size: 's' },
      { name: '2つめの割引の%', ops: '.', size: 's' },
      { name: '割引したあとの代金', ops: '', size: 'm' },
    ],
    o: [{ name: '買うもの', items: [{ v: 'shirt', t: 'シャツとズボン' }, { v: 'bag', t: 'かばんとくつ' }, { v: 'book', t: 'ぼうしと手ぶくろ' }] }],
    ex: [vals('price', [5000, 20, 30, 3700], ['shirt']), vals('price', [9000, 30, 10, 7300], ['bag']), vals('price', [3600, 25, 40, 2460], ['book'])],
    note: 'それぞれの定価を求める',
  },
  make: (t) =>
    until(() => {
      const a = t.pick([10, 15, 20, 25, 30, 40]),
        b = t.pick([10, 15, 20, 25, 30, 40]),
        x = t.ri(8, 50) * 100,
        y = t.ri(8, 50) * 100;
      return a !== b && x !== y && x + y <= 9000 && vals('price', [x + y, a, b, ((100 - a) * x + (100 - b) * y) / 100], [t.pick(Object.keys(GOODS))]);
    }),
  read: (v) => {
    const it = rOpt(v, 0, ['shirt', 'bag', 'book'] as const);
    const N = rInt(v.f[0], '定価の合計', { min: 2, max: 10000000 }),
      a = rNum(v.f[1], '1つめの割引の%', { pos: true, max: 99, noFrac: true }),
      b = rNum(v.f[2], '2つめの割引の%', { pos: true, max: 99, noFrac: true }),
      P = rInt(v.f[3], '割引したあとの代金', { min: 1, max: 10000000 });
    if (nd(a) === nd(b)) throw new UserError('割引の割合が同じだと、定価が1つに決まりません。ちがう割合にしてください');
    if (P >= N) throw new UserError('割引したあとの代金は、定価の合計より安くしてください');
    return { N, a, b, P, it };
  },
  text: (p) => `定価の合計${p.N}円、${td(p.a)}%引きと${td(p.b)}%引きで${p.P}円`,
  ask: (p) => {
    const [A, B] = GOODS[p.it];
    return `${A}と${B}を1つずつ買う。定価どおりなら、代金の合計は ${p.N} 円。ところが、${A}は定価の ${td(p.a)}%引き、${B}は定価の ${td(p.b)}%引きだったので、代金の合計は ${p.P} 円になった。${A}と${B}の定価は、それぞれ何円？`;
  },
  start: (p) => `${GOODS[p.it][0]}と${GOODS[p.it][1]}の定価を求める`,
  solve(p) {
    const { N, P } = p,
      [A, B] = GOODS[p.it],
      a = qsub(H, p.a),
      b = qsub(H, p.b);
    return solvePart({
      kind: 'in', a, b, N: Q(N), D: Q(P), A, B, u: '円', nA: `${A}の定価`, nB: `${B}の定価`, r0: '定価', r1: '代金', tA: `${A}の代金`, tB: `${B}の代金`, la: `${nd(a)}"%"`, lb: `${nd(b)}"%"`, ra: `-${nd(p.a)}"%"`, rb: `-${nd(p.b)}"%"`,
      sum0: `2つの定価を合わせて ${N} 円`,
      draw: `もとになるのは「定価」。点線が、値引きされた分。残りの分だけ、お金をはらう`,
      xy: [
        [`${A}の代金 と ${B}の代金`, 'きかれているのは、定価だよ。割引の%も、定価をもとにしているね'],
        [`${A}の値引きの割合 と ${B}の値引きの割合`, `${td(p.a)}% と ${td(p.b)}% で、もう分かっているよ`],
        ['定価の合計 と 代金の合計', 'どちらも、問題に書いてあるよ'],
      ],
      whyXY: why('なぜ、定価を x、y とおくの？', '「何%引き」は、**定価をもとにした割合**だから。しかも、きかれているのも定価。', [{ text: '定価 → 割引 → 代金、の順に決まる。いちばんはじめの量を文字にすると、あとの量がかけ算だけで書ける。' }]),
      pre: (f, fig) => {
        f.put([name(`${td(p.a)}"%引き"`.replace(/"/g, ''), `100-${nd(p.a)}=${nd(a)} "（%）"`), name(`${td(p.b)}%引き`, `100-${nd(p.b)}=${nd(b)} "（%）"`)], {
          label: 'はらう割合を出す',
          goal: '定価の何%をはらうかを考える',
          desc: `定価を 100% とすると、${td(p.a)}%引きなら ${td(a)}%、${td(p.b)}%引きなら ${td(b)}% をはらう`,
          fig: fig(2),
          quiz: askT(`${td(p.a)}%引きのとき、はらうのは定価の何%？`, `${td(a)}%`, [
            [`${td(p.a)}%`, 'それは、安くなる分だよ。はらうのは、残りの分だね'],
            [`${td(qadd(H, p.a))}%`, '「引き」だから、定価より安くなるよ'],
          ]),
          why: why('「20%引き」と「20%」は、ちがうの？', 'ちがう。「20%引き」は、**20% をひいた残り**の 80% をはらうこと。', [{ lines: [ctr('1000×[20/100]=200'), ctr('1000×[80/100]=800')], note: '1000 円の 20%引きなら、200 円安くなって、800 円はらう' }], '20%引きの代金を $0.2x$ とするのが、いちばん多いまちがい。'),
        });
      },
      dPart: `${A}の代金は、定価 $x$ 円の ${td(a)}%。${B}の代金は、定価 $y$ 円の ${td(b)}%`,
      ngPart: [
        nd(p.a) !== nd(a) && [pc(p.a, 'x'), `それは、値引きされた分だよ。はらうのは、残りの ${td(a)}% だね`],
        [`x-${nd(p.a)}`, `${td(p.a)}% は、${td(p.a)} 円のことではないよ`],
        [nx(a, 'x'), `${td(a)}% は $${pc(a)}$ だよ`],
      ],
      whyPart: whyPct(a, '定価'),
      dEq2: `表の「代金」の行を、横に見る。合わせて ${P} 円`,
      qEq2: '「代金」の行からできる式は、どれ？',
      ngEq2: [
        [`${pc(p.a, 'x')}+${pc(p.b, 'y')}=${P}`, `左辺が「値引きの分」になっているよ。${P} 円は、はらった代金だね`],
        [`${pc(a, 'x')}+${pc(b, 'y')}=${N}`, `${N} 円は、定価の合計だよ`],
        [`x+y=${P}`, '$x$、$y$ は定価。割引したあとの代金とは、合わないよ'],
      ],
      whyEq2: why('値引きの分で、式をつくってもいいの？', `いい。安くなったのは $${N}-${P}=${N - P}$（円）なので、値引きの分だけの式もつくれる。`, [{ lines: ctr(`${pc(p.a, 'x')}+${pc(p.b, 'y')}=${N - P}`), note: '左辺が値引きの分なら、右辺も値引きの分。どちらかに、そろえる' }], '左辺を代金、右辺を定価の合計、のようにまぜないこと。'),
      bad: (x, y) => (isNat(x) && isNat(y) ? (pct(a, x).d !== 1 || pct(b, y).d !== 1 ? '割引したあとの代金が、整数にならない' : '') : x.n <= 0 || y.n <= 0 ? '定価が 0 円や負の数になる' : '定価が整数にならない'),
      noneWhy: `全体で何%引きになったかは、${td(p.a)}% と ${td(p.b)}% の間になるはず。合計の金額を見直そう。`,
      fit: fitMoney('値段'),
      done: (x, y) => `値引きの分でも確かめる。${A}は $${nd(pct(p.a, x))}$ 円、${B}は $${nd(pct(p.b, y))}$ 円安くなって、合わせて $${nd(qadd(pct(p.a, x), pct(p.b, y)))}$ 円。$${N}-${P}=${N - P}$ と合う。`,
    });
  },
};

/* ---- cost ---- */

interface CostP {
  N: number;
  a: Rat;
  b: Rat;
  D: number;
  want: 'cost' | 'list';
}
export const cost: Word<CostP> = {
  kind: {
    k: 'cost',
    name: '仕入れ値と利益',
    group: '割合',
    sub: '30%と20%の利益をつける',
    form: '品物 A と B を1つずつ、\n合わせて {0} 円で仕入れた。\nA には {1}%、B には {2}% の利益を\n見こんで定価をつけて売ると、\n利益は合わせて {3} 円。\n{a}を求める',
    f: [
      { name: '仕入れ値の合計', ops: '', size: 'm' },
      { name: 'A の利益の%', ops: '.', size: 's' },
      { name: 'B の利益の%', ops: '.', size: 's' },
      { name: '利益の合計', ops: '', size: 's' },
    ],
    o: [{ name: '求めるもの', items: [{ v: 'cost', t: 'A と B の仕入れ値' }, { v: 'list', t: 'A と B の定価' }] }],
    ex: [vals('cost', [5000, 30, 20, 1300], ['cost']), vals('cost', [3000, 40, 25, 930], ['list']), vals('cost', [8000, 15, 30, 1650], ['cost'])],
    note: '仕入れ値は、店が品物を買うときの値段',
  },
  make: (t) =>
    until(() => {
      const a = t.pick([10, 15, 20, 25, 30, 40, 50]),
        b = t.pick([10, 15, 20, 25, 30, 40, 50]),
        x = t.ri(6, 45) * 100,
        y = t.ri(6, 45) * 100;
      return a !== b && x !== y && x + y <= 8000 && vals('cost', [x + y, a, b, (a * x + b * y) / 100], [t.pick(['cost', 'cost', 'list'])]);
    }),
  read: (v) => {
    const N = rInt(v.f[0], '仕入れ値の合計', { min: 2, max: 10000000 }),
      a = rNum(v.f[1], 'A の利益の%', { pos: true, max: 1000, noFrac: true }),
      b = rNum(v.f[2], 'B の利益の%', { pos: true, max: 1000, noFrac: true }),
      D = rInt(v.f[3], '利益の合計', { min: 1, max: 100000000 });
    if (nd(a) === nd(b)) throw new UserError('利益の割合が同じだと、仕入れ値が1つに決まりません。ちがう割合にしてください');
    return { N, a, b, D, want: rOpt(v, 0, ['cost', 'list'] as const) };
  },
  text: (p) => `仕入れ値の合計${p.N}円、利益が${td(p.a)}%と${td(p.b)}%で合わせて${p.D}円`,
  ask: (p) => `ある店で、品物 A と品物 B を1つずつ、合わせて ${p.N} 円で仕入れた。A には仕入れ値の ${td(p.a)}%、B には仕入れ値の ${td(p.b)}% の利益を見こんで定価をつけ、定価どおりに売ったところ、利益は合わせて ${p.D} 円だった。A と B の${p.want === 'cost' ? '仕入れ値' : '定価'}は、それぞれ何円？`,
  start: (p) => `品物 A と B の${p.want === 'cost' ? '仕入れ値' : '定価'}を求める`,
  solve(p) {
    const { N, a, b, D } = p,
      r = cramer(1, 1, N, a, b, D * 100)!;
    const xa = pct(a, r.x);
    return solvePart({
      kind: 'add', a, b, N: Q(N), D: Q(D), A: '"A"', B: '"B"', u: '円', nA: 'A の仕入れ値', nB: 'B の仕入れ値', r0: '仕入れ値', r1: '利益', r2: '定価', tA: 'A の利益', tB: 'B の利益', la: `+${nd(a)}"%"`, lb: `+${nd(b)}"%"`,
      sum0: `2つの仕入れ値を合わせて ${N} 円`,
      draw: 'もとになるのは「仕入れ値」。それに利益をのせたものが、定価になる',
      xy: [
        ['A の定価 と B の定価', '利益の%は、仕入れ値をもとにした割合だよ。もとになるほうを文字にしよう'],
        ['A の利益 と B の利益', '利益は、仕入れ値が分かれば計算できるよ'],
        ['仕入れ値の合計 と 利益の合計', 'どちらも、問題に書いてあるよ'],
      ],
      whyXY: why('なぜ、仕入れ値を x、y とおくの？', '「何% の利益」は、**仕入れ値をもとにした割合**だから。', [{ text: '仕入れ値 → 利益 → 定価、の順に決まる。いちばんはじめの量を文字にすると、あとの量がかけ算だけで書ける。' }]),
      dPart: `A の利益は、仕入れ値 $x$ 円の ${td(a)}%。B の利益は、$y$ 円の ${td(b)}%`,
      ngPart: [
        [nx(a, 'x'), `${td(a)}% は $${pc(a)}$ だよ。このままだと ${td(a)} 倍になるね`],
        [pc(qadd(H, a), 'x'), 'それは、A の定価だよ。利益の分だけを書こう'],
        [`x+${nd(a)}`, `${td(a)}% は、${td(a)} 円のことではないよ`],
      ],
      whyPart: whyPct(a, '仕入れ値'),
      dEq2: `表の「利益」の行を、横に見る。合わせて ${D} 円`,
      qEq2: '「利益」の行からできる式は、どれ？',
      ngEq2: [
        [`${pc(qadd(H, a), 'x')}+${pc(qadd(H, b), 'y')}=${D}`, `左辺が「定価」になっているよ。${D} 円は、利益だけの合計だね`],
        [`${pc(a, 'x')}+${pc(b, 'y')}=${N}`, `${N} 円は、仕入れ値の合計だよ`],
        [`${lin(a, b)}=${D}`, '% は、100 分のいくつ、にしよう'],
      ],
      whyEq2: why('利益だけで、式をつくっていいの？', '**A の利益 ＋ B の利益 ＝ 利益の合計**だから。定価で式をつくっても、同じ答えになる。', [{ lines: ctr(`${pc(qadd(H, a), 'x')}+${pc(qadd(H, b), 'y')}=${N + D}`), note: `定価で式をつくるなら、右辺も定価の合計 $${N}+${D}=${N + D}$` }], '左辺を定価、右辺を利益、のようにまぜないこと。'),
      bad: (x, y) => (isNat(x) && isNat(y) ? (pct(a, x).d !== 1 || pct(b, y).d !== 1 ? '利益が整数にならない' : '') : x.n <= 0 || y.n <= 0 ? '仕入れ値が 0 円や負の数になる' : '仕入れ値が整数にならない'),
      noneWhy: `全体の利益の割合は、${td(a)}% と ${td(b)}% の間になるはず。合計の金額を見直そう。`,
      fit: fitMoney('値段'),
      ...(p.want === 'list'
        ? {
            after: {
              nA: 'A の定価', nB: 'B の定価', label: '定価を出す', goal: '仕入れ値に、利益をたす', desc: `定価 ＝ 仕入れ値 ＋ 利益`,
              q: 'A の定価は、どう出す？',
              ng: [[`$${nd(r.x)}$ のまま`, '$x$ は、仕入れ値だよ'], [`$${nd(r.x)}-${pd(xa)}$`, '利益の分だけ、高く売るよ']] as NgE,
              why: why('ここで終わりにしては、だめなの？', '$x$、$y$ は**仕入れ値**。問題できかれているのは、**定価**だから。', [{ text: '解き終わったら、もう一度、問題の最後の文と、「$x$ を何とおいたか」を読みなおそう。' }]),
            },
          }
        : {}),
      done: (x, y) => `定価でも確かめる。A は $${nd(qadd(x, pct(a, x)))}$ 円、B は $${nd(qadd(y, pct(b, y)))}$ 円で、合わせて $${nd(qadd(qadd(x, pct(a, x)), qadd(y, pct(b, y))))}$ 円。仕入れ値と利益の合計 $${N}+${D}=${N + D}$ と合う。`,
    });
  },
};

/* ---- rate ---- */

const RATE: Record<string, { w: string; t: string; n: string }> = {
  bike: { w: '自転車で通学している', t: '自転車通学', n: '自転車通学' },
  club: { w: '運動部に入っている', t: '運動部', n: '運動部' },
  glass: { w: 'めがねをかけている', t: 'めがね', n: 'めがね' },
};
interface RateP {
  N: number;
  a: Rat;
  b: Rat;
  D: number;
  it: string;
}
export const rate: Word<RateP> = {
  kind: {
    k: 'rate',
    name: '男子の何%と女子の何%',
    group: '割合',
    sub: '合わせた人数から、男女の人数',
    form: '全校生徒は {0} 人。\n男子の {1}% と、女子の {2}% が\n{a}。\nその人数は、合わせて {3} 人',
    f: [
      { name: '全校の人数', ops: '', size: 's' },
      { name: '男子の割合の%', ops: '.', size: 's' },
      { name: '女子の割合の%', ops: '.', size: 's' },
      { name: '合わせた人数', ops: '', size: 's' },
    ],
    o: [{ name: '何の人数か', items: [{ v: 'bike', t: '自転車で通学' }, { v: 'club', t: '運動部に入部' }, { v: 'glass', t: 'めがねを使用' }] }],
    ex: [vals('rate', [400, 60, 45, 213], ['bike']), vals('rate', [350, 70, 40, 200], ['club']), vals('rate', [500, 24, 30, 135], ['glass'])],
    note: '男子と女子の、全体の人数を求める',
  },
  make: (t) =>
    until(() => {
      const a = t.pick([20, 25, 30, 40, 45, 60, 65, 70, 75]),
        b = t.pick([20, 25, 30, 40, 45, 55, 60, 70]),
        x = t.ri(4, 20) * 20,
        y = t.ri(4, 20) * 20;
      return a !== b && x !== y && x + y <= 800 && (a * x) % 100 === 0 && (b * y) % 100 === 0 && vals('rate', [x + y, a, b, (a * x + b * y) / 100], [t.pick(Object.keys(RATE))]);
    }),
  read: (v) => {
    const N = rInt(v.f[0], '全校の人数', { min: 2, max: 1000000 }),
      a = rNum(v.f[1], '男子の割合の%', { pos: true, max: 100, noFrac: true }),
      b = rNum(v.f[2], '女子の割合の%', { pos: true, max: 100, noFrac: true }),
      D = rInt(v.f[3], '合わせた人数', { min: 1, max: 1000000 });
    if (nd(a) === nd(b)) throw new UserError('男子と女子の割合が同じだと、人数が1つに決まりません。ちがう割合にしてください');
    if (D > N) throw new UserError('合わせた人数は、全校の人数までにしてください');
    return { N, a, b, D, it: rOpt(v, 0, ['bike', 'club', 'glass'] as const) };
  },
  text: (p) => `全校${p.N}人、男子の${td(p.a)}%と女子の${td(p.b)}%で${p.D}人（${RATE[p.it].t}）`,
  ask: (p) => `ある中学校の全校生徒は ${p.N} 人。このうち、男子の ${td(p.a)}% と、女子の ${td(p.b)}% が、${RATE[p.it].w}。${RATE[p.it].w}生徒は、合わせて ${p.D} 人。全校の男子と女子の人数は、それぞれ何人？`,
  start: () => '全校の男子と女子の人数を求める',
  solve(p) {
    const { N, a, b, D } = p,
      w = RATE[p.it];
    return solvePart({
      kind: 'in', a, b, N: Q(N), D: Q(D), A: '男子', B: '女子', u: '人', nA: '全校の男子', nB: '全校の女子', r0: '全校', r1: w.n, tA: `${w.n}の男子`, tB: `${w.n}の女子`, la: `${nd(a)}"%"`, lb: `${nd(b)}"%"`,
      sum0: `男子と女子を合わせて ${N} 人`,
      draw: `もとになるのは「全校の男子」と「全校の女子」。だいだいの部分が、${w.w}生徒`,
      xy: [
        [`${w.n}の男子 と ${w.n}の女子`, 'それは、全校の男子・女子の人数が分かれば、計算できるよ'],
        ['男子の割合 と 女子の割合', `${td(a)}% と ${td(b)}% で、もう分かっているよ`],
        [`全校の人数 と ${w.n}の人数`, 'どちらも、問題に書いてあるよ'],
      ],
      whyXY: why('なぜ、全校の男子・女子を x、y とおくの？', `「男子の ${td(a)}%」は、**全校の男子をもとにした割合**だから。`, [{ text: '「の」の前にあるものが、もとになる量。「男子**の**何%」なら、男子がもとになる。' }]),
      dPart: `男子は $x$ 人の ${td(a)}%、女子は $y$ 人の ${td(b)}%`,
      ngPart: [
        [nx(a, 'x'), `${td(a)}% は $${pc(a)}$ だよ。このままだと ${td(a)} 倍になるね`],
        [pc(b, 'x'), `${td(b)}% は、女子の割合だよ`],
        nd(qsub(H, a)) !== nd(b) && nd(qsub(H, a)) !== nd(a) && num(a) < 100 && [pc(qsub(H, a), 'x'), 'それは、残りの男子の人数だよ'],
      ],
      whyPart: whyPct(a, '全校の男子'),
      dEq2: `表の「${w.n}」の行を、横に見る。合わせて ${D} 人`,
      qEq2: `「${w.n}」の行からできる式は、どれ？`,
      ngEq2: [
        [`${pc(a, 'x')}+${pc(b, 'y')}=${N}`, `${N} 人は、全校の人数だよ`],
        [`${pc(qadd(a, b), '(x+y)')}=${D}`, '割合どうしは、たせないよ。もとになる人数がちがうね'],
        [`${pc(b, 'x')}+${pc(a, 'y')}=${D}`, '$x$ は男子だよ。男子の割合は、どちらかな？'],
      ],
      whyEq2: why('なぜ、割合をたしてはだめなの？', '**もとになる人数がちがう**割合どうしは、たせない。人数に直してから、たす。', [{ lines: ctr(`${pc(a, 'x')}+${pc(b, 'y')}=${D}`), note: '「男子の人数」と「女子の人数」にしてからなら、たすことができる' }]),
      bad: (x, y) => (!isNat(x) || !isNat(y) ? (x.n <= 0 || y.n <= 0 ? '人数が自然数にならない' : '全校の人数が整数にならない') : pct(a, x).d !== 1 || pct(b, y).d !== 1 ? `${w.n}の人数が整数にならない` : ''),
      noneWhy: `全体での割合は、${td(a)}% と ${td(b)}% の間になるはず。しかも、人数がどれも整数になる組でないといけない。`,
      fit: fitCount('人数'),
      done: (x, y) => {
        const [c, d] = [qsub(x, pct(a, x)), qsub(y, pct(b, y))];
        return `残りの人数でも確かめる。男子は $${nd(c)}$ 人、女子は $${nd(d)}$ 人で、合わせて $${nd(qadd(c, d))}$ 人。$${N}-${D}=${N - D}$ と合う。`;
      },
    });
  },
};

/* ---- ave ---- */

interface AveP {
  N: number;
  a: Rat;
  b: Rat;
  m: Rat;
}
export const ave: Word<AveP> = {
  kind: {
    k: 'ave',
    name: '平均点と人数',
    group: '割合',
    sub: '男子・女子・全体の平均点',
    form: '生徒 {0} 人がテストを受けた。\n平均点は、男子が {1} 点、\n女子が {2} 点、全体では {3} 点',
    f: [
      { name: '全体の人数', ops: '', size: 's' },
      { name: '男子の平均点', ops: '.', size: 's' },
      { name: '女子の平均点', ops: '.', size: 's' },
      { name: '全体の平均点', ops: '.', size: 's' },
    ],
    ex: [vals('ave', [40, 62, 70, 65]), vals('ave', [35, 58, 72, 64]), vals('ave', [150, 66, 71, 68])],
    note: '男子と女子の人数を求める',
  },
  make: (t) =>
    until(() => {
      const N = t.pick([30, 32, 35, 36, 40, 80, 100, 120, 150]),
        x = t.ri(Math.ceil(N * 0.25), Math.floor(N * 0.75)),
        a = t.ri(52, 80),
        b = t.ri(52, 80),
        m = (a * x + b * (N - x)) / N;
      return Math.abs(a - b) >= 4 && Math.abs(a - b) <= 18 && x * 2 !== N && (m * 2) % 1 === 0 && vals('ave', [N, a, b, m % 1 ? `${m}` : m]);
    }),
  read: (v) => {
    const N = rInt(v.f[0], '全体の人数', { min: 2, max: 1000000 }),
      [a, b, m] = [1, 2, 3].map((i) => rNum(v.f[i], ave.kind.f[i].name, { pos: true, max: 1000, noFrac: true }));
    if (nd(a) === nd(b)) throw new UserError('男子と女子の平均点が同じだと、人数が1つに決まりません。ちがう点にしてください');
    return { N, a, b, m };
  },
  text: (p) => `${p.N}人の平均点：男子${td(p.a)}点、女子${td(p.b)}点、全体${td(p.m)}点`,
  ask: (p) => `ある中学校で、生徒 ${p.N} 人がテストを受けた。平均点は、男子が ${td(p.a)} 点、女子が ${td(p.b)} 点、全体では ${td(p.m)} 点だった。男子と女子の人数は、それぞれ何人？`,
  start: () => 'テストを受けた男子と女子の人数を求める',
  solve(p) {
    const { N, a, b, m } = p,
      T = qmul(m, Q(N)),
      r = cramer(1, 1, N, a, b, T)!,
      { x, y } = r;
    const f = new Flow(new Simul(`x+y=${N}`, `${lin(a, b)}=${nd(T)}`));
    const tab = new StepTable('w', [['', '男子', '女子', '全体'], ['人数（人）', { v: 'x', at: 1 }, { v: 'y', at: 1 }, `${N}`], ['平均点（点）', nd(a), nd(b), nd(m)], ['合計点（点）', { v: nx(a, 'x'), at: 3 }, { v: nx(b, 'y'), at: 4 }, { v: nd(T), at: 5 }]], { head: 'both' });
    const row = (i: number): string[] => [1, 2, 3].map((j) => `${i}-${j}`);
    const good = x.n > 0 && y.n > 0;
    /** 柱の図：よこが人数、高さが平均点。面積が合計点になる。u は、でこぼこをならした割合（0〜1） */
    const area = (yy: number, k: number, v: Kn, u: number): Block => {
      const W = 250,
        X0 = 46,
        gx = v.x && v.y && good ? Math.min(0.8, Math.max(0.2, num(x) / N)) : 0.5,
        w1 = W * gx,
        base = yy + 84,
        /* 高さのちがいが見えるように、低いほうの半分から上だけをかく（下は「〜」で切ってある） */
        lo = Math.min(num(a), num(b)),
        hi = Math.max(num(a), num(b)),
        /* 全体の平均が2つの間に無い（答えが無い）ときも、図からはみ出さないように、高さをおさえる */
        ht = (s: number): number => Math.min(72, Math.max(26, 30 + (34 * (s - lo)) / (hi - lo)));
      const hA = ht(num(a)) + (ht(num(m)) - ht(num(a))) * u,
        hB = ht(num(b)) + (ht(num(m)) - ht(num(b))) * u;
      const els: El[] = [
        boxAt('ar', X0, base - hA, w1, hA, { pen: k ? 'a' : 'g', fill: 0.16, w: 1.8 }),
        boxAt('br', X0 + w1, base - hB, W - w1, hB, { pen: k ? 'c' : 'g', fill: 0.16, w: 1.8 }),
        txt('an', at(X0 + w1 / 2, base + 11), `"男子 "${v.x ? nd(v.x) : k ? 'x' : '？'}"人"`, { size: 13, bold: true, pen: k ? 'a' : 'g' }),
        txt('bn', at(X0 + w1 + (W - w1) / 2, base + 11), `"女子 "${v.y ? nd(v.y) : k ? 'y' : '？'}"人"`, { size: 13, bold: true, pen: k ? 'c' : 'g' }),
      ];
      if (u < 0.5) els.push(txt('as', at(X0 + w1 / 2, base - hA / 2), `${nd(a)}"点"`, { size: 13, bold: true }), txt('bs', at(X0 + w1 + (W - w1) / 2, base - hB / 2), `${nd(b)}"点"`, { size: 13, bold: true }));
      const mid = num(m) >= lo && num(m) <= hi;
      if (mid) els.push(seg('ml', at(X0 - 6, base - ht(num(m))), at(X0 + W + 6, base - ht(num(m))), { pen: 'b', w: 2, dash: true, enter: 'none' }), txt('mt', at(X0 - 8, base - ht(num(m))), `${nd(m)}"点"`, { size: 12.5, bold: true, pen: 'b', anchor: 'r', enter: 'none' }));
      return { els, h: base + 20 };
    };
    const fig = (k: number, v: Kn = {}, u: number = 0): Scene => {
      const set: Record<string, string> = { ...(v.x ? { '1-1': nd(v.x), '3-1': nd(qmul(a, v.x)) } : {}), ...(v.y ? { '1-2': nd(v.y), '3-2': nd(qmul(b, v.y)) } : {}) };
      const h = k === 2 || v.on === 0 ? 1 : k === 6 || v.on === 1 ? 3 : 0;
      return sheet(`男子と女子の人数と平均点の柱の図と、人数・平均点・合計点の表${k ? (v.x && v.y ? `。男子は ${td(v.x)} 人、女子は ${td(v.y)} 人` : '。男子は x 人、女子は y 人') : ''}`, [
        (yy) => area(yy, k, v, u),
        (yy) => tab.at(k === 2 ? 1 : k > 5 ? 9 : k, { y: yy, set, ask: k === 0 ? ['1-1', '1-2'] : k === 2 ? ['3-1'] : k === 3 ? ['3-2'] : k === 4 ? ['3-3'] : false, ...(v.both ? { hot: [...row(1), ...row(3)] } : h ? { hot: row(h), signs: { row: h, v: ['+', '='] } } : {}) }),
      ], { gap: 6 });
    };
    f.draw({ fig: fig(0), desc: '柱のよこが人数、高さが平均点。だいだいの点線が、全体の平均点' });
    f.let('男子の人数', '人', '女子の人数', '人', {
      fig: fig(1),
      quiz: askXY('男子の人数 と 女子の人数', [
        ['男子の平均点 と 女子の平均点', '平均点は、2つとも分かっているよ'],
        ['男子の合計点 と 女子の合計点', '合計点は、人数が分かれば計算できるよ'],
      ]),
      why: why('平均点が真ん中なら、人数は半分ずつ？', `平均点が、2つの**ちょうど真ん中**のときだけ、同じ人数になる。`, [{ lines: ctr(`(${nd(a)}+${nd(b)})÷2=${nd(qdiv(qadd(a, b), Q(2)))}`), note: `全体の平均は ${td(m)} 点。${nd(qdiv(qadd(a, b), Q(2))) === nd(m) ? 'この問題は、ちょうど真ん中になっている' : `真ん中より${num(m) > (num(a) + num(b)) / 2 ? '高い' : '低い'}ので、平均点の${num(m) > (num(a) + num(b)) / 2 === num(a) > num(b) ? '男子' : '女子'}に近い。人数のちがいが、平均点に表れる`}`.replace('平均点の男子に近い', '男子の平均点に近い').replace('平均点の女子に近い', '女子の平均点に近い') }]),
    });
    f.eq(0, {
      fig: fig(2),
      label: '人数の式をつくる',
      desc: `表の「人数」の行を、横に見る。合わせて ${N} 人`,
      quiz: askE('「人数」の行からできる式は、どれ？', `x+y=${N}`, [
        [`x+y=${nd(m)}`, `${td(m)} は、平均点だよ`],
        [`x-y=${N}`, '合わせた人数だから、たすよ'],
        [`${lin(a, b)}=${N}`, `${N} は人数だよ。点数の式とは、＝ でむすべないね`],
      ]),
    });
    f.put2({
      label: '合計点を x、y で表す',
      goal: '男子と女子の合計点を、x、y の式で書く',
      desc: `合計点 ＝ 平均点 × 人数。$${nx(a, 'x')}$ 点と、$${nx(b, 'y')}$ 点`,
      quiz: askE('男子の合計点は、どれ？', nx(a, 'x'), [[`[x/${nd(a)}]`, '合計点 ＝ 平均点 × 人数 だよ'], [`x+${nd(a)}`, '人数と点数は、たせないよ'], [nx(b, 'x'), `${td(b)} 点は、女子の平均点だよ`]]),
    }, [
      { lines: [name('男子の合計点', nx(a, 'x'))], o: { label: '男子の合計点', desc: `平均 ${td(a)} 点が $x$ 人分で、$${nx(a, 'x')}$ 点`, fig: fig(3), why: why('平均点から、なぜ合計点が分かるの？', '平均点は、合計点を人数で**等しく分けた**数。だから、人数をかけると、合計点にもどる。', [{ lines: [ctr('(50+70+90)÷3=70'), ctr('70×3=210')], note: '3人の点が 50・70・90 なら、平均は 70 点。70×3 は、合計の 210 点と同じ' }]) } },
      { lines: [name('男子の合計点', nx(a, 'x')), name('女子の合計点', nx(b, 'y'))], o: { label: '女子の合計点', desc: `平均 ${td(b)} 点が $y$ 人分で、$${nx(b, 'y')}$ 点`, fig: fig(4) } },
    ]);
    f.put(name('全体の合計点', `${nd(m)}×${N}=${nd(T)}`), {
      label: '全体の合計点を出す',
      goal: '全体の合計点も、平均点×人数で出す',
      desc: `全体では、平均 ${td(m)} 点が ${N} 人分`,
      fig: fig(5),
      quiz: askT('全体の合計点は？', `$${nd(m)}×${N}=${nd(T)}$（点）`, [
        [`$${nd(m)}$ 点`, 'それは、1人あたりの平均点だよ'],
        [`$${nd(a)}+${nd(b)}=${nd(qadd(a, b))}$（点）`, '平均点どうしをたしても、合計点にはならないよ'],
      ]),
    });
    f.eq(1, {
      fig: fig(6),
      label: '合計点の式をつくる',
      desc: `「合計点」の行を、横に見る。合わせて $${nd(T)}$ 点`,
      quiz: askE('「合計点」の行からできる式は、どれ？', `${lin(a, b)}=${nd(T)}`, [
        [`${lin(a, b)}=${nd(m)}`, `左辺は合計点。${td(m)} 点は、平均点だよ`],
        [`${lin(b, a)}=${nd(T)}`, '$x$ は男子の人数だよ。男子の平均点は、どちらかな？'],
        [`x+y=${nd(T)}`, '$x+y$ は、人数だよ'],
      ]),
      why: why('なぜ、平均点どうしをたさないの？', '人数がちがう平均点は、たしたり、2でわったりできない。**合計点に直すと、たすことができる**。', [{ play: [0, 0.25, 0.5, 0.75, 1].map((u) => fig(6, good ? r : {}, u)), note: '柱の面積が合計点。でこぼこをならすと、全体の平均点の高さで平らになる', ms: 700 }]),
    });
    f.solve((v) => fig(7, v));
    const lines = [name('人数', `${nd(x)}+${pd(y)}=${N}`), name('合計点', `${nd(a)}×${pd(x)}+${nd(b)}×${pd(y)}=${nd(T)}`)];
    if (!isNat(x) || !isNat(y)) {
      f.check(lines, { ok: false, fig: fig(7, r), desc: `計算は合っている。でも、男子が $${nd(x)}$ 人、女子が $${nd(y)}$ 人は、おかしい`, why: fitCount('人数') });
      return f.none(`この数だと、${x.n <= 0 || y.n <= 0 ? '人数が自然数にならない' : '人数が整数にならない'}`, { desc: '式の解が、いつも答えになるとはかぎらない', check: `全体の平均点は、男子の平均点と女子の平均点の間になるはず。しかも、人数が整数になる組でないといけない。` });
    }
    f.check(lines, { fig: fig(7, r), desc: '人数の合計も、合計点も、問題と合う', why: fitCount('人数') });
    f.answer(`男子 **${x.n} 人**、女子 **${y.n} 人**`, {
      desc: '$x$ は男子、$y$ は女子の人数',
      quiz: askAns(`男子 ${x.n} 人、女子 ${y.n} 人`, [x.n !== y.n && [`男子 ${y.n} 人、女子 ${x.n} 人`, '$x$ は、どちらの人数だったかな？'], [`男子 $${nd(qmul(a, x))}$ 人、女子 $${nd(qmul(b, y))}$ 人`, 'それは、合計点だよ']]),
    });
    return f.done(`べつの見方：全体の平均との差は、男子が $${nd(abs(qsub(a, m)))}$ 点、女子が $${nd(abs(qsub(b, m)))}$ 点。人数をかけると、$${nd(abs(qsub(a, m)))}×${x.n}=${nd(abs(qmul(qsub(a, m), x)))}$ と $${nd(abs(qsub(b, m)))}×${y.n}=${nd(abs(qmul(qsub(b, m), y)))}$ で、多い分と少ない分がつりあう。`);
  },
};
