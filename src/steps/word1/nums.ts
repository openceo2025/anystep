/* 数と年齢の問題。
 *   num   ある数の3倍に5をたす…        cons  連続する整数・偶数・奇数の和
 *   digit 2けたの数の、位を入れかえる   age   親の年齢が、子の年齢の何倍になるのは何年後 */
import { Q, qadd, qdiv, qmul, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { LinEq } from '../../kit/algebra.ts';
import { choose, why } from '../../kit/build.ts';
import { ctr, say, type Line } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { Story, askEq, askExp, askSame, name, whyFit } from '../../kit/story.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { PW, at, bars, boxAt, brace, chain, sheet, wOf, type BarPart, type Block, type ChainCell } from '../../figure/story.ts';
import { seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { inP, nd, num as val, nx, pd, sumE, td, type Word } from './word.ts';

/** 「+5」「-3」。0 なら空 */
const tail = (b: number): string => (b > 0 ? `+${b}` : b < 0 ? `-${-b}` : '');
/** 「3x+5」「x-2」 */
const lin = (a: number, b: number): string => `${nx(a)}${tail(b)}`;

/* ---- num：ある数 ---- */

interface Num {
  a: number;
  b: number;
  c: number;
  d: number;
  /** 'add' なら、たす・ひくを先にしてから a 倍する */
  first: 'mul' | 'add';
}
/** 「ある数を 3 倍して 5 をたした数」。w は「ある数」か「もとの数」 */
function phrase(w: string, a: number, b: number, first: 'mul' | 'add'): string {
  const n = `$${Math.abs(b)}$`;
  if (!b) return a === 1 ? w : `${w}の $${a}$ 倍`;
  if (a === 1) return b > 0 ? `${w}に ${n} をたした数` : `${w}から ${n} をひいた数`;
  if (first === 'add') return b > 0 ? `${w}に ${n} をたしてから $${a}$ 倍した数` : `${w}から ${n} をひいてから $${a}$ 倍した数`;
  return b > 0 ? `${w}を $${a}$ 倍して ${n} をたした数` : `${w}を $${a}$ 倍して ${n} をひいた数`;
}
const flat = (s: string): string => s.replace(/\$/g, '').replace(/ /g, '');
/** 「3(x+5)」と「3x+5」のちがいを、箱をならべて見せる */
function copies(a: number, b: number): Scene | null {
  if (a > 5 || !b) return null;
  const B = String(Math.abs(b));
  /* けた数が大きくて、帯の中に数が入らないときは、図を出さない */
  if (wOf(b > 0 ? B : `x-${B}`, 10.5) + 8 > ((b > 0 ? 1.3 : 1.7) / (b > 0 ? 4.3 : 3)) * (325 / a)) return null;
  const one = (i: number): BarPart[] =>
    b > 0
      ? [
          { n: 3, v: 'x', pen: 'a', id: `p${i}` },
          { n: 1.3, v: B, pen: 'b', id: `q${i}` },
        ]
      : [
          { n: 1.7, v: `x-${B}`, pen: 'a', id: `p${i}` },
          { n: 1.3, v: B, pen: 'g', dash: true, id: `q${i}` },
        ];
  const add: BarPart[] = Array.from({ length: a }, (_, i) => one(i)).flat();
  const mul: BarPart[] = [...Array.from({ length: b > 0 ? a : a - 1 }, (_, i): BarPart => ({ n: 3, v: 'x', pen: 'a', id: `r${i}` })), ...(b > 0 ? [{ n: 1.3, v: B, pen: 'b' as Pen, id: 'rb' }] : [{ n: 1.7, v: '', pen: 'a' as Pen, id: 'rl' }, { n: 1.3, v: B, pen: 'g' as Pen, dash: true, id: 'rb' }])];
  return sheet(`${b > 0 ? 'たして' : 'ひいて'}から${a}倍すると、${B}も${a}つ分。${a}倍してから${b > 0 ? 'たす' : 'ひく'}と、${B}は1つ分`, [
    (y) =>
      bars(
        'cp',
        [
          { parts: add, up: [{ of: [0, add.length - 1], v: `${a}(x${tail(b)})` }] },
          { parts: mul, up: [{ of: [0, mul.length - 1], v: lin(a, b) }] },
        ],
        { y, gap: 4, h: 26 },
      ),
  ]);
}
export const num: Word<Num> = {
  kind: {
    k: 'num',
    name: 'ある数',
    group: '数の問題',
    sub: '3倍して5をたすと…',
    form: 'ある数から、2つの数をつくる。\n1つめ：ある数を {0} 倍、{1} を\n{b}（{a}）\n2つめ：ある数を {2} 倍、{3} を\n{c}\nこの2つの数が等しい',
    f: [
      { name: '1つめの、何倍', ops: '', size: 's' },
      { name: '1つめの、たす・ひく数', ops: '', size: 's' },
      { name: '2つめの、何倍', ops: '', size: 's' },
      { name: '2つめの、たす・ひく数', ops: '', size: 's' },
    ],
    o: [
      { name: '1つめの順番', items: [{ v: 'mul', t: '倍が先' }, { v: 'add', t: '倍があと' }] },
      { name: '1つめは、たすかひくか', items: [{ v: 'plus', t: 'たす' }, { v: 'minus', t: 'ひく' }] },
      { name: '2つめは、たすかひくか', items: [{ v: 'plus', t: 'たす' }, { v: 'minus', t: 'ひく' }] },
    ],
    ex: [vals('num', [3, 5, 5, 7], ['mul', 'plus', 'minus']), vals('num', [3, 4, 5, 2], ['add', 'plus', 'minus']), vals('num', [4, 3, 0, 25], ['mul', 'minus', 'plus'])],
    note: '2つめを「0 倍して 20 をたす」とすると、「20 になる」という問題になる',
  },
  make: (t) =>
    until(() => {
      const a = t.ri(2, 6),
        x = t.nz(-6, 12),
        b = t.pick([1, 1, 1, -1]) * t.ri(1, 12),
        add = t.chance(0.4),
        zero = t.chance(0.15),
        c = zero ? 0 : t.ri(1, 7);
      if (a === c) return null;
      const m = add ? a * (x + b) : a * x + b,
        d = m - c * x;
      if (Math.abs(d) > 40 || (zero && d < 5) || (!d && t.chance(0.7))) return null;
      return vals('num', [a, Math.abs(b), c, Math.abs(d)], [add ? 'add' : 'mul', b > 0 ? 'plus' : 'minus', d >= 0 ? 'plus' : 'minus']);
    }),
  read: (v) => {
    const first = rOpt(v, 0, ['mul', 'add'] as const),
      s1 = rOpt(v, 1, ['plus', 'minus'] as const),
      s2 = rOpt(v, 2, ['plus', 'minus'] as const);
    const a = rInt(v.f[0], '1つめの、何倍', { min: 1, max: 1000 }),
      b = rInt(v.f[1], '1つめの、たす・ひく数', { min: 0, max: 10000 }),
      c = rInt(v.f[2], '2つめの、何倍', { min: 0, max: 1000 }),
      d = rInt(v.f[3], '2つめの、たす・ひく数', { min: 0, max: 10000 });
    if (a === c) throw new UserError('2つとも同じ倍だと、ある数が1つに決まりません。ちがう倍にしてください');
    if (a === 1 && !b && !c) throw new UserError('計算が1つも無いので、答えがもう出ています。何倍かするか、たす・ひく数を入れてください');
    return { a, b: s1 === 'plus' ? b : -b, c, d: s2 === 'plus' ? d : -d, first: a === 1 || !b ? 'mul' : first };
  },
  text: (p) => `${flat(phrase('ある数', p.a, p.b, p.first))}が、${p.c ? `${flat(phrase('もとの数', p.c, p.d, 'mul'))}と等しい` : `${td(p.d)}になる`}`,
  ask: (p) => `${phrase('ある数', p.a, p.b, p.first)}は、${p.c ? `${phrase('もとの数', p.c, p.d, 'mul')}と等しい` : `$${p.d}$ になる`}。ある数を求めよう。`,
  start: () => 'ある数を求める',
  solve(p) {
    const { a, b, c, d, first } = p,
      s = new Story();
    const B = first === 'add' ? a * b : b;
    const x = qdiv(Q(d - B), Q(a - c)),
      m = qadd(qmul(Q(a), x), Q(B));
    /* 1つめ・2つめの数を、1つずつ計算していく流れ */
    const L: { op: string; e: string; val: Rat }[] = [];
    if (first === 'add') L.push({ op: tail(b), e: lin(1, b), val: qadd(x, Q(b)) }, { op: `×${a}`, e: `${a}(${lin(1, b)})`, val: m });
    else {
      if (a !== 1) L.push({ op: `×${a}`, e: nx(a), val: qmul(Q(a), x) });
      if (b) L.push({ op: tail(b), e: lin(a, b), val: m });
    }
    const R: typeof L = [];
    if (c > 1) R.push({ op: `×${c}`, e: nx(c), val: qmul(Q(c), x) });
    if (c && d) R.push({ op: tail(d), e: lin(c, d), val: m });
    const left = L.length ? L[L.length - 1].e : 'x',
      right = c ? (R.length ? R[R.length - 1].e : 'x') : nd(d);
    const W = 78;
    /** left は、1つめの流れで、いくつめまで開いたか */
    const fig = (o: { x: number; l: number; r: number; eq?: boolean; done?: boolean }): Scene => {
      const first1 = (nm: string): ChainCell => (o.done ? { v: nd(x), pen: 'a' } : o.x ? { v: 'x', pen: 'a', ...(o.x === 1 ? { hot: true } : {}) } : { v: `"${nm}"`, pen: 'g' });
      const row = (id: string, list: typeof L, open: number, y: number, nm: string, tag: string): Block => {
        if (!list.length && !(id === 'q' && !c)) return chain(id, [first1(nm)], [], { y, name: tag, w: W });
        const cells: ChainCell[] = [first1(nm), ...list.map((q, i): ChainCell => (o.done ? { v: nd(q.val), pen: 'c', ...(i === list.length - 1 ? { hot: true, pen: 'b' as Pen } : {}) } : i < open ? { v: q.e, pen: 'c', ...(i === open - 1 && o.x === 2 ? { hot: true } : {}), ...(o.eq && i === list.length - 1 ? { hot: true, pen: 'b' as Pen } : {}) } : { v: null }))];
        return chain(id, cells, list.map((q) => q.op), { y, name: tag, w: W, gap: list.length === 1 ? PW - 4 - 2 * W : (PW - 4 - 3 * W) / 2, size: 16 });
      };
      return sheet(
        `ある数から、${flat(phrase('ある数', a, b, first))}と、${c ? flat(phrase('もとの数', c, d, 'mul')) : `${d}`}をつくる流れ。2つは等しい`,
        [
          (y) => row('p', L, o.l, y, 'ある数', '1つめの数'),
          (y) => {
            const X = PW - 2 - W / 2,
              hot = !!(o.eq || o.done);
            return {
              els: [seg('eq-1', at(X, y - 6), at(X, y + 1), { pen: 'b', w: 2.4, enter: 'none', ...(hot ? { hot: true } : {}) }), txt('eq-t', at(X, y + 10), '等しい', { size: 13.5, pen: 'b', bold: true, enter: 'none' }), seg('eq-2', at(X, y + 19), at(X, y + 26), { pen: 'b', w: 2.4, enter: 'none', ...(hot ? { hot: true } : {}) })],
              h: y + 6,
            };
          },
          (y) => {
            if (c) return row('q', R, o.r, y, 'もとの数', '2つめの数');
            /* 「20 になる」のように、2つめが数のとき */
            const X = PW - 2 - W,
              top = y + 18;
            return { els: [txt('q-name', at(X - 8 - wOf('できる数', 12.5), top + 17), 'できる数', { size: 12.5, anchor: 'l', bold: true, pen: 'g', enter: 'none' }), boxAt('q-b9', X, top, W, 34, { pen: hot9(o), fill: 0.16, enter: 'none' }), txt('q-t9', at(X + W / 2, top + 17), nd(d), { size: 17 })], h: top + 36 };
          },
        ],
        { gap: 4 },
      );
    };
    const hot9 = (o: { eq?: boolean; done?: boolean }): Pen => (o.eq || o.done ? 'b' : 'g');
    s.draw(fig({ x: 0, l: 0, r: 0 }), { desc: c ? '「ある数」から、2つの数ができる。その2つが等しい' : `「ある数」を順に計算すると、$${nd(d)}$ になる` });
    s.let('ある数', '', {
      fig: fig({ x: 1, l: 0, r: 0 }),
      ng: [
        ['1つめの数', '1つめの数は、「ある数」が分かれば計算できるよ'],
        (a > 1 || c > 1) && ['何倍するか', `${[a > 1 && `$${a}$ 倍`, c > 1 && `$${c}$ 倍`].filter(Boolean).join('と ')}と、もう分かっているよ`],
        (b !== 0 || (c > 0 && d !== 0)) && [(b || d) > 0 ? 'たす数' : 'ひく数', '問題に書いてある数は、もう分かっているよ'],
      ],
      why: why('「ある数」は、どうして x でいいの？', '**分からない数の代わり**に、文字を置いただけ。文字があれば、計算の順番を式に書ける。', [{ text: `「ある数」と毎回書くかわりに、$x$ と書く。「ある数の $${Math.max(a, 2)}$ 倍」は $${Math.max(a, 2)}x$。` }]),
    });
    const cp = first === 'add' || (b && a > 1) ? copies(a, b) : null;
    const whyOrder = why(
      first === 'add' ? 'なぜ、かっこがいるの？' : '計算の順番は、式のどこに出るの？',
      first === 'add' ? `$${lin(1, b)}$ の**全部**を $${a}$ 倍するから。かっこが無いと、$x$ だけが $${a}$ 倍になる。` : a > 1 && b ? `先に $${a}$ 倍するのは、$x$ だけ。$${Math.abs(b)}$ は、**あとから1回**${b > 0 ? 'たす' : 'ひく'}。` : '1つの計算だけなら、そのまま書けばよい。',
      [cp ? { fig: cp, note: first === 'add' ? `上は、$${lin(1, b)}$ が $${a}$ つ分。下は、$${Math.abs(b)}$ が1つ分しか無い。いまは上の形` : `上は ${b > 0 ? 'たして' : 'ひいて'}から $${a}$ 倍した形。下は、先に $${a}$ 倍した形。いまは下の形` } : { lines: [ctr(first === 'add' ? `${a}(${lin(1, b)})=${nx(a)}${tail(a * b)}` : left)], note: first === 'add' ? `$${Math.abs(b)}$ も $${a}$ 倍になる` : `$x$ に、順に計算をしていく` }],
      /* 計算が1つだけなら、順番の話は要らない */
      a > 1 && b ? `「${first === 'add' ? '〜してから' : '〜して'}」の文は、**書いてある順番**に計算する。` : undefined,
    );
    const q1 = askExp(`「${phrase('ある数', a, b, first)}」は、どれ？`, left, [
      first === 'add' && [lin(a, b), `${b > 0 ? 'たして' : 'ひいて'}から $${a}$ 倍するので、$${Math.abs(b)}$ のほうも $${a}$ 倍になるよ`],
      first === 'mul' && a > 1 && b !== 0 && [`${a}(${lin(1, b)})`, `$${a}$ 倍するのは、ある数だけ。$${Math.abs(b)}$ は、あとから${b > 0 ? 'たす' : 'ひく'}よ`],
      b !== 0 && a > 1 && [first === 'add' ? `${Math.abs(b)}(x${b > 0 ? '+' : '-'}${a})` : `${nx(Math.abs(b))}${b > 0 ? '+' : '-'}${a}`, `何倍するのが $${a}$ で、${b > 0 ? 'たす' : 'ひく'}のが $${Math.abs(b)}$ だよ`],
      b !== 0 && [first === 'add' ? `${a}(${lin(1, -b)})` : lin(a, -b), b > 0 ? '「たした」だから、符号は + だよ' : '「ひいた」だから、符号は − だよ'],
      a > 1 && !b && [`x+${a}`, `$${a}$ 倍は、かけ算だよ`],
      a === 1 && b !== 0 && [nx(Math.abs(b)), b > 0 ? '「たした」は、たし算だよ' : '「ひいた」は、ひき算だよ'],
    ]);
    if (L.length > 1) {
      s.b.group({ label: '1つめの数を x で表す', goal: '1つめの数を、x の式で書く', desc: `文に書いてある順に計算して $${left}$`, quiz: q1 });
      s.b.step(name('1つめの数', L[0].e), { label: first === 'add' ? (b > 0 ? `${b} をたす` : `${-b} をひく`) : `${a} 倍する`, desc: first === 'add' ? `まず、ある数${b > 0 ? 'に' : 'から'} $${Math.abs(b)}$ を${b > 0 ? 'たす' : 'ひく'}` : `まず、ある数を $${a}$ 倍する。$x×${a}=${nx(a)}$`, fig: fig({ x: 2, l: 1, r: 0 }) });
      s.b.step(name('1つめの数', left), { label: first === 'add' ? `全部を ${a} 倍する` : b > 0 ? `${b} をたす` : `${-b} をひく`, desc: first === 'add' ? `$${lin(1, b)}$ の全部を $${a}$ 倍するので、かっこをつける` : `その答え${b > 0 ? 'に' : 'から'} $${Math.abs(b)}$ を${b > 0 ? 'たす' : 'ひく'}`, fig: fig({ x: 2, l: 2, r: 0 }), why: whyOrder });
    } else s.put(name('1つめの数', left), { label: '1つめの数を x で表す', goal: '1つめの数を、x の式で書く', desc: `${phrase('ある数', a, b, first)}は $${left}$`, fig: fig({ x: 2, l: 1, r: 0 }), quiz: q1, why: whyOrder });
    if (c)
      s.put([name('1つめの数', left), name('2つめの数', right)], {
        label: '2つめの数を x で表す',
        goal: '2つめの数も、同じ x の式で書く',
        desc: `${phrase('もとの数', c, d, 'mul')}は $${right}$`,
        fig: fig({ x: 3, l: L.length, r: R.length }),
        quiz: askExp(`「${phrase('もとの数', c, d, 'mul')}」は、どれ？`, right, [
          c > 1 && d !== 0 && [`${c}(${lin(1, d)})`, `$${c}$ 倍するのは、もとの数だけだよ`],
          d !== 0 && [lin(c, -d), d > 0 ? '「たした」だから、符号は + だよ' : '「ひいた」だから、符号は − だよ'],
          c > 1 && [`x+${c}${tail(d)}`, `$${c}$ 倍は、かけ算だよ`],
          c === 1 && Math.abs(d) > 1 && [nx(Math.abs(d)), `${d > 0 ? 'たし算' : 'ひき算'}だよ。何倍かではないよ`],
          c === 1 && !d && [left, '「もとの数」は、ある数そのものだよ'],
          c === 1 && !d && ['2x', '「もとの数」は、ある数そのものだよ'],
        ]),
        why: why('「もとの数」って、何のこと？', '「ある数」と**同じ数**のこと。だから、こちらも $x$ で書く。', [{ text: 'べつの数に見えても、同じ数なら、同じ文字を使う。文字が1つだけなら、方程式が解ける。' }]),
      });
    const E = new LinEq(left, right);
    s.equate(E.line(), {
      same: c ? '1つめの数と、2つめの数' : 'つくった数',
      desc: c ? '「等しい」と書いてある2つの数を、＝ でむすぶ' : `$${left}$ が $${nd(d)}$ になるので、＝ でむすぶ`,
      fig: fig({ x: 3, l: L.length, r: R.length, eq: true }),
      quiz: askEq(`${left}=${right}`, [
        first === 'add' && [`${lin(a, b)}=${right}`, `かっこをわすれているよ。$${Math.abs(b)}$ も $${a}$ 倍になる`],
        b !== 0 && [`${first === 'add' ? `${a}(${lin(1, -b)})` : lin(a, -b)}=${right}`, `1つめの数の、${b > 0 ? 'たす' : 'ひく'}の符号を見直そう`],
        c > 0 && d !== 0 && [`${left}=${lin(c, -d)}`, `2つめの数の、${d > 0 ? 'たす' : 'ひく'}の符号を見直そう`],
        c > 0 && [`${left}+${right}=0`, '「等しい」は、2つを ＝ でむすぶことだよ'],
        !c && [`${left}=${nx(nd(d))}`, `$${nd(d)}$ は、できた数そのものだよ`],
        !c && first === 'mul' && a > 1 && b !== 0 && [`${a}(${lin(1, b)})=${nd(d)}`, `$${a}$ 倍するのは、ある数だけだよ`],
      ]),
      why: why('文の中の、どの言葉が ＝ になるの？', '「〜と**等しい**」「〜**になる**」「〜と**同じ**」が、＝ の目印。', [{ lines: ctr(`${left}=${right}`), note: `「1つめの数」＝「${c ? '2つめの数' : nd(d).replace('-', '−')}」` }], '文を前から読んで、「1つめの数は」「2つめの数と」「等しい」と、3つに区切ってみよう。'),
    });
    s.solve(E);
    const X = pd(x),
      calc = (k: number, e: number, add: boolean): string => (add ? `${k}×(${nd(x)}${tail(e)})=${nd(m)}` : k === 1 ? `${nd(x)}${tail(e)}${e ? `=${nd(m)}` : ''}` : `${k}×${X}${tail(e)}=${nd(m)}`);
    const okLines: Line[] = [name('1つめの数', calc(a, b, first === 'add')), ...(c ? [name('2つめの数', calc(c, d, false))] : [])];
    s.check(okLines, {
      desc: c ? `どちらも $${nd(m)}$ で、等しくなっている` : `ちゃんと $${nd(m)}$ になっている`,
      fig: fig({ x: 3, l: L.length, r: R.length, done: true }),
      why: why('負の数や分数が、答えになってもいいの？', '「ある数」には、決まりが無い。**負の数でも、分数でもいい**。', [{ text: '人数や個数なら、自然数でないとおかしい。でも「ある数」は、どんな数でもよい。' }, { text: 'もとの文に入れて、書いてあるとおりになれば、それが答え。' }], '答えの形より、**もとの文に合うか**で確かめよう。'),
    });
    s.answer(`ある数は $${nd(x)}$`, {
      desc: '$x$ は「ある数」だった',
      quiz: choose('きかれたことに、どう答える？', `ある数は $${nd(x)}$`, [
        [`ある数は $${nd(m)}$`, 'それは、つくった数のほう。きかれているのは「ある数」だよ'],
        L.length > 1 && [`ある数は $${nd(L[0].val)}$`, 'それは、計算のとちゅうの数だよ'],
        [`ある数は $x$`, '方程式を解いて、$x$ がいくつか分かったね。その数で答えよう'],
      ]),
    });
    if (!c) return s.done({ check: first === 'add' ? `べつの考え方：逆にたどると、$${nd(d)}÷${a}=${nd(L[0].val)}$、$${nd(L[0].val)}${tail(-b)}=${nd(x)}$。` : `べつの考え方：逆にたどると、${b ? `$${nd(d)}${tail(-b)}=${d - b}$${a > 1 ? '、' : '。'}` : ''}${a > 1 ? `$${pd(Q(d - b))}÷${a}=${nd(x)}$。` : ''}` });
    const [hi, lo] = a > c ? [a, c] : [c, a],
      g = hi - lo,
      D = a > c ? d - B : B - d,
      [e1, e2] = a > c ? [d, B] : [B, d];
    return s.done({ check: `べつの考え方：${lo === 1 ? 'もとの数' : `$${lo}$ 倍`}と $${hi}$ 倍のちがいは、ある数の${g === 1 ? '1つ分' : ` $${g}$ つ分`}。それが $${e2 ? `${e1 < 0 ? `(${e1})` : e1}-${e2 < 0 ? `(${e2})` : e2}=` : ''}${D}$ にあたるので、${g === 1 ? `ある数は $${nd(x)}$` : `$${D < 0 ? `(${D})` : D}÷${g}=${nd(x)}$`}。` });
  },
};

/* ---- cons：連続する整数 ---- */

const KIND = { all: '整数', even: '偶数', odd: '奇数' } as const;
type KindC = keyof typeof KIND;
interface Cons {
  n: 2 | 3 | 4 | 5;
  S: number;
  by: KindC;
}
/** 階段のようにならんだ棒。k は、x とのちがい */
function stairs(ks: readonly number[], o: { labels: readonly string[]; x: boolean; step: number; total: string; flat?: boolean; hot?: number[]; totalHot?: boolean }, alt: string): Scene {
  const n = ks.length,
    cw = 42,
    gap = n > 4 ? 20 : 28,
    x0 = (PW - (n * cw + (n - 1) * gap)) / 2;
  const top = Math.max(...ks),
    u = Math.min(17, 40 / Math.max(top, -Math.min(...ks)));
  const base = 58,
    zero = top * u + 6,
    foot = zero + base;
  const X = (i: number): number => x0 + i * (cw + gap);
  const els: El[] = [];
  ks.forEach((k, i) => {
    const hot = o.hot?.includes(i) ? { hot: true } : {};
    const low = k < 0 ? k : 0;
    els.push(boxAt(`c${i}`, X(i), zero - low * u, cw, base + low * u, { pen: 'a', fill: 0.2, ...hot }));
    if (k < 0) {
      if (!o.flat) els.push(boxAt(`h${i}`, X(i), zero, cw, -k * u, { pen: 'g', fill: 0.03, dash: true, w: 1.4 }));
      if (o.x && !o.flat) els.push(txt(`h${i}-t`, at(X(i) + cw / 2, zero - (k * u) / 2), `-${-k}`, { size: Math.min(13, -k * u), pen: 'e' }));
    }
    if (k > 0) {
      /* まとめるとき：とび出した分が、反対がわのへこみに入る */
      const j = n - 1 - i,
        go = o.flat && ks[j] === -k;
      const bx = go ? X(j) : X(i),
        by = go ? zero : zero - k * u;
      els.push(boxAt(`b${i}`, bx, by, cw, k * u, { pen: 'b', fill: 0.3, ...hot }));
      if (o.x) els.push(txt(`b${i}-t`, at(bx + cw / 2, by + (k * u) / 2), `+${k}`, { size: Math.min(13, k * u), pen: 'b', bold: true }));
    }
    els.push(txt(`l${i}`, at(X(i) + cw / 2, foot + 12), o.labels[i], { size: 15.5, bold: true, ...(o.labels[i] === '？' ? { pen: 'g' as Pen } : o.hot?.includes(i) ? { pen: 'a' as Pen } : {}) }));
    /* となりとの差の矢印。全部が x にそろった図や、式が長くてせまいときは出さない */
    if (i < n - 1 && !o.flat && gap + cw - Math.max(wOf(o.labels[i], 15.5), wOf(o.labels[i + 1], 15.5)) > 27) els.push(txt(`s${i}`, at(X(i) + cw + gap / 2, foot + 8), `+${o.step}`, { size: 11.5, pen: 'g', enter: 'none' }), seg(`sa${i}`, at(X(i) + cw + gap / 2 - 10, foot + 19), at(X(i) + cw + gap / 2 + 10, foot + 19), { pen: 'g', w: 1.3, ends: '>', enter: 'none' }));
  });
  /* x の高さの線。棒が5本だと左があまらないので、短くして、文字がカードの端に近づきすぎないようにする */
  const lx = n > 4 ? 6 : 10;
  if (o.x) els.push(seg('lv', at(x0 - lx, zero), at(X(n - 1) + cw + lx, zero), { pen: 'a', w: 1.4, dash: true, enter: 'fade' }), txt('lv-t', at(x0 - lx - 9, zero), 'x', { size: 15, pen: 'a', bold: true }));
  els.push(...brace('tot', X(0), X(n - 1) + cw, foot + 27, o.total, { down: true, pen: o.totalHot ? 'b' : 'g', ...(o.totalHot ? { hot: true } : {}) }));
  return sheet(alt, [() => ({ els, h: foot + 54 })]);
}
export const cons: Word<Cons> = {
  kind: {
    k: 'cons',
    name: '連続する整数',
    group: '数の問題',
    sub: '3つの整数の和が99',
    form: '連続する{a}の{b}の\n和が {0} になる',
    f: [{ name: '和', ops: '-', size: 'm' }],
    o: [
      { name: 'いくつの数か', items: [{ v: '2', t: '2つ' }, { v: '3', t: '3つ' }, { v: '4', t: '4つ' }, { v: '5', t: '5つ' }] },
      { name: '数の種類', items: [{ v: 'all', t: '整数' }, { v: 'even', t: '偶数' }, { v: 'odd', t: '奇数' }] },
    ],
    ex: [vals('cons', [99], ['3', 'all']), vals('cons', [54], ['2', 'even']), vals('cons', [75], ['5', 'odd'])],
    note: '連続する整数は「7、8、9」、連続する偶数は「6、8、10」のような数',
  },
  make: (t) => {
    const n = t.pick([3, 3, 3, 2, 2, 4, 5]),
      by = t.pick(['all', 'all', 'even', 'odd'] as const),
      st = by === 'all' ? 1 : 2;
    let x = n % 2 && by === 'all' && t.chance(0.12) ? -t.ri(3, 15) : t.ri(8, 60);
    if (by === 'even') x -= x % 2;
    if (by === 'odd') x += 1 - (x % 2);
    const S = n % 2 ? n * x : n * x + (st * n * (n - 1)) / 2;
    return vals('cons', [S], [String(n), by]);
  },
  read: (v) => {
    const n = Number(rOpt(v, 0, ['3', '2', '4', '5'] as const)) as Cons['n'],
      by = rOpt(v, 1, ['all', 'even', 'odd'] as const);
    return { n, by, S: rInt(v.f[0], '和', { min: -100000, max: 100000 }) };
  },
  text: (p) => `連続する${p.n}つの${KIND[p.by]}の和が${td(p.S)}`,
  ask: (p) => `連続する${p.n}つの${KIND[p.by]}がある。その和が $${p.S}$ のとき、この${p.n}つの${KIND[p.by]}を求めよう。`,
  start: (p) => `連続する${p.n}つの${KIND[p.by]}を求める`,
  solve(p) {
    const { n, S, by } = p,
      K = KIND[by],
      st = by === 'all' ? 1 : 2,
      s = new Story();
    const mid = n % 2 === 1;
    const ks = Array.from({ length: n }, (_, i) => (mid ? i - (n - 1) / 2 : i) * st);
    const c = ks.reduce((q, k) => q + k, 0);
    const x = qdiv(Q(S - c), Q(n));
    const fit = x.d === 1 && (by === 'all' || Math.abs(x.n % 2) === (by === 'odd' ? 1 : 0));
    const e = (k: number): string => lin(1, k);
    const alt = `連続する${n}つの${K}を、階段のようにならべた棒。となりとの差は${st}`;
    const q = (o: Partial<Parameters<typeof stairs>[1]>, more: string = ''): Scene => stairs(ks, { labels: ks.map(() => '？'), x: false, step: st, total: `合わせて ${S}`, ...o }, alt + more);
    const lab = (open: (k: number) => boolean): string[] => ks.map((k) => (open(k) ? e(k) : '？'));
    const X = mid ? '真ん中の数' : n === 2 ? '小さいほうの数' : 'いちばん小さい数';
    s.draw(q({}), { desc: `となりの数との差は、いつも $${st}$。分かっているのは、和が $${S}$ ということだけ` });
    s.let(X, '', {
      fig: q({ labels: lab((k) => k === 0), x: true, hot: [ks.indexOf(0)] }, `。${X}が x`),
      desc: `${X}を $x$ とする。ほかの数は、$x$ とのちがいで表せる`,
      ng: [
        [`${n}つの数の和`, `和は $${S}$ と、もう分かっているよ`],
        ['となりの数との差', `連続する${K}だから、差は $${st}$ と分かっているよ`],
        ['数の個数', `$${n}$ つと、もう分かっているよ`],
      ],
      why: mid
        ? why('なぜ、真ん中の数を x にするの？', '前の数とあとの数が、**同じ数だけ小さい・大きい**ので、たすと打ち消し合うから。', [{ play: [q({ labels: lab(() => true), x: true }), q({ labels: ks.map(() => 'x'), x: true, flat: true })], note: `とび出した分が、へこんだ所にぴったり入る。全部が $x$ の高さにそろう` }], 'いちばん小さい数を $x$ にしても解ける。どれを $x$ としたかを、わすれないように。')
        : why('なぜ、いちばん小さい数を x にするの？', 'ほかの数が、**x に何をたした数か**で、すぐに書けるから。', [{ lines: [ctr(ks.map((k) => e(k)).join('"、"'))], note: `$${st}$ ずつふえる` }], 'どの数を $x$ としたかを、わすれないように。答えるときに要る。'),
    });
    /* ほかの数 */
    const nm = (k: number): string => {
      const j = Math.abs(k) / st;
      if (n === 2) return '大きいほうの数';
      if (n === 3) return k < 0 ? 'いちばん小さい数' : 'いちばん大きい数';
      return `${j}つ${k < 0 ? '前' : 'あと'}の数`;
    };
    const before = ks.filter((k) => k < 0),
      after = ks.filter((k) => k > 0);
    const qz = askExp(`${n === 2 ? 'もう1つの' : mid ? '1つあとの' : 'つぎの'}${K}は、どれ？`, e(st), [
      st === 2 ? ['x+1', `$x$ に $1$ をたすと、${by === 'even' ? '奇数' : '偶数'}になってしまうよ`] : ['x+2', '連続する整数は、$1$ ずつふえるよ'],
      ['2x', '$x$ を $2$ 倍すると、となりの数ではなくなるよ'],
      [e(-st), 'それは、$x$ より小さい数だよ'],
    ]);
    if (before.length) {
      s.b.group({ label: 'ほかの数を x で表す', goal: `残りの${n - 1}つの数を、x の式で書く`, desc: `前の数は $x$ より小さく、あとの数は $x$ より大きい`, quiz: qz });
      s.b.step(before.map((k) => name(nm(k), e(k))), { label: '前の数を表す', desc: `前へ1つもどるごとに、$${st}$ ずつ小さくなる`, fig: q({ labels: lab((k) => k <= 0), x: true, hot: before.map((k) => ks.indexOf(k)) }) });
      s.b.step(
        ks.filter((k) => k).map((k) => name(nm(k), e(k))),
        {
          label: 'あとの数を表す',
          desc: `あとへ1つ進むごとに、$${st}$ ずつ大きくなる`,
          fig: q({ labels: lab(() => true), x: true, hot: after.map((k) => ks.indexOf(k)) }),
          why: why(`連続する${K}って、どんな数？`, by === 'all' ? '連続する整数は、**1 ずつ**ふえる。' : `${K}は、**1つおき**にならんでいる。だから、となりの${K}とは $2$ ちがう。`, [{ lines: [ctr(by === 'all' ? '7"、"8"、"9' : by === 'even' ? '#b{6}"、"7"、"#b{8}"、"9"、"#b{10}' : '#b{7}"、"8"、"#b{9}"、"10"、"#b{11}')], note: by === 'all' ? '$7$ のつぎは $8$、そのつぎは $9$' : `だいだいの数が${K}。となりの${K}までは、$2$ ふえる` }], by === 'all' ? undefined : `「連続する」と聞いて、いつも $1$ ずつにしないように。${K}なら $2$ ずつ。`),
        },
      );
    } else
      s.put(after.map((k) => name(nm(k), e(k))), {
        label: 'ほかの数を x で表す',
        goal: `残りの${n - 1}つの数を、x の式で書く`,
        desc: `あとへ1つ進むごとに、$${st}$ ずつ大きくなる`,
        fig: q({ labels: lab(() => true), x: true, hot: after.map((k) => ks.indexOf(k)) }),
        quiz: qz,
        why: why(`連続する${K}って、どんな数？`, by === 'all' ? '連続する整数は、**1 ずつ**ふえる。' : `${K}は、**1つおき**にならんでいる。だから、となりの${K}とは $2$ ちがう。`, [{ lines: [ctr(by === 'all' ? '7"、"8"、"9' : by === 'even' ? '#b{6}"、"7"、"#b{8}"、"9"、"#b{10}' : '#b{7}"、"8"、"#b{9}"、"10"、"#b{11}')], note: by === 'all' ? '$7$ のつぎは $8$、そのつぎは $9$' : `だいだいの数が${K}。となりの${K}までは、$2$ ふえる` }], by === 'all' ? undefined : `「連続する」と聞いて、いつも $1$ ずつにしないように。${K}なら $2$ ずつ。`),
      });
    /* 方程式 */
    const sum = ks.map((k) => (k ? `(${e(k)})` : 'x')).join('+'),
      low = Array.from({ length: n }, (_, i) => (i ? `(${e(i * st)})` : 'x')).join('+');
    const E0 = new LinEq(sum, String(S));
    /* 5つの和は長いので、項の色分けをやめて、1行に入れる */
    s.equate(n > 4 ? ctr(`${sum}=${S}`) : E0.line(), {
      same: `${n}つの数の和`,
      desc: `${n}つの数を全部たすと、和の $${S}$ になる`,
      fig: q({ labels: lab(() => true), x: true, totalHot: true }),
      quiz: askEq(`${sum}=${S}`, [
        mid && [`${low}=${S}`, 'それは、いちばん小さい数を $x$ としたときの式。いまは、真ん中の数が $x$ だよ'],
        mid && [`${ks.filter((k) => k).map((k) => `(${e(k)})`).join('+')}=${S}`, '真ん中の数 $x$ も、たしわすれないようにしよう'],
        !mid && [`x+${st}=${S}`, 'それは、となりの数だけ。全部の数をたそう'],
        st === 2 && [`${ks.map((k) => (k ? `(${e(k / 2)})` : 'x')).join('+')}=${S}`, `${K}は $2$ ずつふえるよ`],
        [`${nx(n)}=${S}${mid ? `+${n}` : ''}`, '全部が同じ $x$ ではないよ。となりとの差を、式に入れよう'],
      ]),
      why: why('なぜ、かっこをつけて書くの？', '**1つの数が、式のまとまり**になっているから。', [{ text: `$(${e(ks[n - 1])})$ で、1つの数。かっこをつけておくと、どこからどこまでが1つの数か、すぐ分かる。` }], 'たし算だけなら、かっこはそのままはずせる。ひき算やかけ算のときは、符号に気をつけよう。'),
    });
    /* まとめる */
    const E = new LinEq(lin(n, c), String(S));
    s.put(E.line(), {
      label: '左辺をまとめる',
      goal: 'x どうし、数どうしをまとめる',
      desc: mid ? `$x$ が $${n}$ つで $${nx(n)}$。${n === 3 ? `$-${st}$ と $+${st}$ ` : '前の分とあとの分'}は、合わせて $0$ になる` : `$x$ が $${n}$ つで $${nx(n)}$。${n === 2 ? `残りは $${c}$` : `$${ks.slice(1).join('+')}=${c}$`}`,
      fig: mid ? q({ labels: ks.map(() => 'x'), x: true, flat: true }) : q({ labels: lab(() => true), x: true, hot: after.map((k) => ks.indexOf(k)) }),
      quiz: askEq(`${lin(n, c)}=${S}`, [
        [`${mid ? `${nx(n)}+${n - 1}` : lin(n, st)}=${S}`, mid ? '前の数とあとの数の、たす・ひくは打ち消し合うよ' : 'とび出した分は、全部でいくつかな？'],
        [`${lin(n - 1, c)}=${S}`, `$x$ は、全部でいくつあるかな？`],
        [`${lin(n, c + st)}=${S}`, '数のほうを、もう一度たしてみよう'],
      ], undefined, 'x', '左辺をまとめると、どれ？'),
      why: why('図では、どうなっているの？', mid ? 'とび出した分を、へこんだ所にうつすと、**全部が同じ高さ**になる。' : 'どの棒も、**下は同じ x**。とび出した分だけが、よぶんにある。', [mid ? { play: [q({ labels: lab(() => true), x: true }), q({ labels: ks.map(() => 'x'), x: true, flat: true })], note: `$x$ の棒が $${n}$ 本。だから $${nx(n)}$` } : { fig: q({ labels: lab(() => true), x: true, hot: after.map((k) => ks.indexOf(k)) }), note: `青い $x$ が $${n}$ つと、だいだいの $${c}$` }]),
    });
    s.solve(E);
    const vs = ks.map((k) => qadd(x, Q(k)));
    if (!fit) {
      const bad = x.d !== 1 ? `$${nd(x)}$ は整数ではない` : `$${nd(x)}$ は${by === 'even' ? '奇数' : '偶数'}で、${K}ではない`;
      s.check(name(X, nd(x)), { ok: false, desc: bad, why: why('方程式が解けたのに、なぜ答えにできないの？', `方程式には、「**${K}である**」という決まりが書かれていないから。`, [{ text: `問題は「連続する${n}つの${K}」。$x$ が${K}にならないなら、そんな数の組は無い。` }], '解いたあとに、**問題の文にもどって**見直そう。') });
      return s.none(`和が ${td(S)} になる、連続する${n}つの${K}は無い`, { desc: bad, check: mid ? `連続する${n}つの${K}の和は、いつも「真ん中の数の $${n}$ 倍」になる。$${S}÷${n}$ が${K}にならないと、答えは無い。` : `連続する${n}つの${K}の和から $${c}$ をひくと、「いちばん小さい数の $${n}$ 倍」になる。$${S - c}÷${n}$ が${K}にならないと、答えは無い。` });
    }
    const list = vs.map((r) => nd(r));
    s.check(ctr(`${vs.map((r) => pd(r)).join('+')}=${S}`), {
      desc: `和は $${S}$。どれも${K}で、$${st}$ ずつふえている`,
      fig: q({ labels: list, x: false, totalHot: true }, `。${list.join('、')}`),
      why: why('方程式が解けたのに、なぜ確かめるの？', `$x$ が**${K}**でないと、答えにできないから。`, [{ text: `方程式に書いたのは、「和が $${S}$」ということだけ。「${K}である」ことは書かれていない。` }, { text: `$x=${nd(x)}$ は${K}だから、答えにしてよい。` }], 'たし算もして、式の立てまちがいがないかを見よう。'),
    });
    s.answer(list.map((r) => `$${r}$`).join('、'), {
      desc: `$x$ は${X}だった。ほかの数も、全部答える`,
      quiz: choose('きかれたことに、どう答える？', list.map((r) => `$${r}$`).join('、'), [
        [`$${nd(x)}$`, `それは${X}だけ。${n}つの数を、全部答えよう`],
        [ks.map((k) => `$${nd(qadd(x, Q(mid ? k - ks[0] : k - ks[n - 1])))}$`).join('、'), `$x$ は、${X}だったよ`],
        st === 2 ? [Array.from({ length: n }, (_, i) => `$${nd(qadd(x, Q(ks[0] / 2 + i)))}$`).join('、'), `連続する${K}だから、$2$ ずつふえるよ`] : [ks.map((k) => `$${nd(qadd(x, Q(k * 2)))}$`).join('、'), '連続する整数だから、$1$ ずつふえるよ'],
      ]),
    });
    const ave = qdiv(Q(S), Q(n));
    return s.done({ check: mid ? `べつの考え方：真ん中の数は、${n}つの数の平均になっている。$${S < 0 ? `(${S})` : S}÷${n}=${nd(x)}$ が真ん中。` : `べつの考え方：平均は $${S < 0 ? `(${S})` : S}÷${n}=${nd(ave)}$ で、${n === 2 ? '2つの数' : '真ん中の2つの数'}は、この前後に $${st === 1 ? '0.5' : '1'}$ ずつはなれた $${nd(vs[n / 2 - 1])}$ と $${nd(vs[n / 2])}$。` });
  },
};

/* ---- digit：位の入れかえ ---- */

interface Digit {
  by: 'one' | 'ten' | 'sum';
  k: number;
  /** 入れかえた数 − もとの数 */
  d: number;
}
/** 10 のたばと、1 がいくつ、の図 */
function tens(t: string, o: string, n: number, alt: string): Scene {
  const els: El[] = [];
  const rod = (id: string, x: number, pen: Pen): void => {
    els.push(boxAt(id, x, 4, 13, 60, { pen, fill: 0.2, w: 1.5 }));
    for (let i = 1; i < 10; i++) els.push(seg(`${id}-${i}`, at(x + 1, 4 + i * 6), at(x + 12, 4 + i * 6), { pen, w: 0.9, o: 0.6 }));
  };
  [0, 1, 2].forEach((i) => rod(`r${i}`, 24 + i * 20, 'a'));
  els.push(txt('etc', at(96, 34), '…', { size: 18, bold: true, pen: 'a' }));
  rod('rz', 112, 'a');
  els.push(...brace('bt', 22, 127, 67, `10 が #a{${t}} 個`, { down: true, pen: 'a' }));
  for (let i = 0; i < n; i++) els.push(boxAt(`o${i}`, 200 + (i % 5) * 16, 46 - Math.floor(i / 5) * 9, 13, 6, { pen: 'c', fill: 0.35, w: 1.3 }));
  if (!n) els.push(boxAt('o0', 200, 46, 13, 6, { pen: 'c', fill: 0.35, w: 1.3 }), txt('oetc', at(228, 48), '…', { size: 16, bold: true, pen: 'c' }), boxAt('oz', 246, 46, 13, 6, { pen: 'c', fill: 0.35, w: 1.3 }));
  els.push(...brace('bo', 198, 277, 67, `1 が ${o} 個`, { down: true, pen: 'c' }));
  return sheet(alt, [() => ({ els, h: 96 })]);
}
export const digit: Word<Digit> = {
  kind: {
    k: 'digit',
    name: '位の数の入れかえ',
    group: '数の問題',
    sub: '入れかえると27大きい',
    form: '2けたの自然数がある。\n{a}は {0}。\n十の位の数と一の位の数を入れかえると、\nもとの数より {1} {b}',
    f: [
      { name: '位の数（または、その和）', ops: '', size: 's' },
      { name: 'もとの数とのちがい', ops: '', size: 's' },
    ],
    o: [
      { name: '分かっていること', items: [{ v: 'one', t: '一の位の数' }, { v: 'ten', t: '十の位の数' }, { v: 'sum', t: '2つの位の数の和' }] },
      { name: '入れかえると', items: [{ v: 'up', t: '大きい' }, { v: 'down', t: '小さい' }] },
    ],
    ex: [vals('digit', [5, 27], ['one', 'up']), vals('digit', [7, 36], ['ten', 'down']), vals('digit', [10, 18], ['sum', 'up'])],
    note: 'もとの2けたの自然数を求める',
  },
  make: (t) =>
    until(() => {
      const T = t.ri(1, 9),
        O = t.ri(1, 9),
        by = t.pick(['one', 'one', 'ten', 'sum'] as const);
      if (T === O) return null;
      return vals('digit', [by === 'one' ? O : by === 'ten' ? T : T + O, 9 * Math.abs(O - T)], [by, O > T ? 'up' : 'down']);
    }),
  read: (v) => {
    const by = rOpt(v, 0, ['one', 'ten', 'sum'] as const),
      g = rOpt(v, 1, ['up', 'down'] as const);
    const k = rInt(v.f[0], by === 'sum' ? '位の数の和' : '位の数', { min: by === 'one' ? 0 : 1, max: by === 'sum' ? 18 : 9 }),
      d = rInt(v.f[1], 'もとの数とのちがい', { min: 0, max: 99 });
    return { by, k, d: g === 'up' ? d : -d };
  },
  text: (p) => `2けたの数：${{ one: '一の位が', ten: '十の位が', sum: '位の数の和が' }[p.by]}${p.k}、入れかえると${p.d ? `${Math.abs(p.d)}${p.d > 0 ? '大きい' : '小さい'}` : 'もとと同じ'}`,
  ask: (p) => `2けたの自然数がある。${{ one: '一の位の数', ten: '十の位の数', sum: '十の位の数と一の位の数の和' }[p.by]}は $${p.k}$。十の位の数と一の位の数を入れかえた数は、もとの数${p.d ? `より $${Math.abs(p.d)}$ ${p.d > 0 ? '大きい' : '小さい'}` : 'と同じ'}。もとの自然数を求めよう。`,
  start: () => 'もとの2けたの自然数を求める',
  solve(p) {
    const { by, k, d } = p,
      s = new Story();
    /* 十の位・一の位の数を表す式 */
    const T = by === 'ten' ? String(k) : 'x',
      O = by === 'one' ? String(k) : by === 'ten' ? 'x' : `${k}-x`;
    const x = by === 'one' ? qadd(Q(k), qdiv(Q(-d), Q(9))) : by === 'ten' ? qadd(Q(k), qdiv(Q(d), Q(9))) : qdiv(Q(9 * k - d), Q(18));
    const tv = by === 'ten' ? Q(k) : x,
      ov = by === 'one' ? Q(k) : by === 'ten' ? x : qadd(Q(k), qmul(Q(-1), x));
    const isDigit = (q: Rat, lo: number): boolean => q.d === 1 && q.n >= lo && q.n <= 9;
    const good = isDigit(tv, 1) && isDigit(ov, 0);
    const orig = by === 'one' ? `10x${k ? `+${k}` : ''}` : by === 'ten' ? `${10 * k}+x` : `10x+(${k}-x)`,
      swap = by === 'one' ? (k ? `${10 * k}+x` : 'x') : by === 'ten' ? `10x+${k}` : `10(${k}-x)+x`,
      /* 「もとの数より 27 大きい」を書くときの、もとの数。ひとまとまりに見えるように、かっこをつける */
      origP = by === 'sum' ? orig : inP(orig);
    const N = good ? 10 * tv.n + ov.n : 40,
      M = good ? 10 * ov.n + tv.n : 40 + d;
    const pt: Pen = by === 'ten' ? 'c' : 'a',
      po: Pen = by === 'ten' ? 'a' : 'c';
    const CW = 42,
      CH = 34,
      CX = 108;
    /** open：0 はじめ、1 x、2 もとの数、3 入れかえた数、4 方程式、5 数を入れた */
    const fig = (n: number): Scene => {
      const t = n === 5 ? nd(tv) : n || by === 'ten' ? T : '？',
        o = n === 5 ? nd(ov) : by === 'one' ? String(k) : n ? O : '？';
      const cards: Block = (() => {
        const els: El[] = [];
        const card = (id: string, i: number, y: number, v: string, pen: Pen): void => {
          const X = CX + i * (CW + 5),
            w = wOf(v, 19);
          els.push(boxAt(id, X, y, CW, CH, { pen: v === '？' ? 'g' : pen, fill: 0.17 }), txt(`${id}-t`, at(X + CW / 2, y + CH / 2), v, { size: w > CW - 6 ? (19 * (CW - 6)) / w : 19, bold: true, ...(v === '？' ? { pen: 'g' as Pen } : {}) }));
        };
        els.push(txt('h0', at(CX + CW / 2, 7), '十の位', { size: 11.5, pen: 'g', enter: 'none' }), txt('h1', at(CX + CW * 1.5 + 5, 7), '一の位', { size: 11.5, pen: 'g', enter: 'none' }));
        const y1 = 16,
          y2 = y1 + CH + 20;
        els.push(txt('n1', at(0, y1 + CH / 2), 'もとの数', { size: 13, anchor: 'l', bold: true, enter: 'none' }), txt('n2', at(0, y2 + CH / 2), '入れかえた数', { size: 13, anchor: 'l', bold: true, enter: 'none' }));
        card('t1', 0, y1, t, pt);
        card('o1', 1, y1, o, po);
        card('o2', 0, y2, o, po);
        card('t2', 1, y2, t, pt);
        const mx = (i: number): number => CX + CW / 2 + i * (CW + 5);
        els.push(seg('w1', at(mx(0) + 4, y1 + CH + 3), at(mx(1) - 4, y2 - 3), { pen: pt, w: 2, ends: '>', enter: 'none' }), seg('w2', at(mx(1) - 4, y1 + CH + 3), at(mx(0) + 4, y2 - 3), { pen: po, w: 2, ends: '>', enter: 'none' }));
        const ex = (id: string, y: number, v: string, hot: boolean): void => {
          const s1 = Math.min(17, (17 * 100) / wOf(v, 17));
          els.push(txt(`${id}-e`, at(CX + 2 * CW + 16, y + CH / 2), '=', { size: 16, enter: 'none' }), txt(`${id}-v`, at(CX + 2 * CW + 28, y + CH / 2), v, { size: s1, anchor: 'l', ...(v === '？' ? { pen: 'e' as Pen, bold: true } : {}), ...(hot ? { bold: true } : {}) }));
        };
        ex('e1', y1, n === 5 ? String(N) : n >= 2 ? orig : '？', n === 2);
        ex('e2', y2, n === 5 ? String(M) : n >= 3 ? swap : '？', n === 3);
        return { els, h: y2 + CH };
      })();
      const D = Math.abs(d);
      const hot = n === 4;
      const row = (id: string, v: string, big: boolean, L: number): { name: string; parts: BarPart[] } => ({
        name: id === 'p' ? 'もと' : '入れかえ',
        parts: [{ n: L, v, pen: id === 'p' ? 'g' : 'b', fill: 0.18, id }, ...(D ? [{ n: D, v: big ? '' : `${D}`, pen: 'e' as Pen, dash: true, id: `${id}d`, ...(big ? { o: 0 } : hot ? { hot: true } : {}) }] : [])],
      });
      const up = d >= 0;
      return sheet(
        `もとの数の十の位が ${t}、一の位が ${o.replace('-', '−')}。入れかえた数は、もとの数${D ? `より${D}${up ? '大きい' : '小さい'}` : 'と同じ'}`,
        [
          () => cards,
          (y) =>
            bars('b', [row('p', n === 5 ? String(N) : n >= 2 ? orig : '？', !up, N), row('q', n === 5 ? String(M) : n >= 3 ? swap : '？', up, M)].map((r) => ({ ...r, parts: r.parts.filter((c) => c.o !== 0) })), { y, h: 22, gap: 4, size: 13, max: Math.max(N + (up ? D : 0), M + (up ? 0 : D)) }),
        ],
        { gap: 12 },
      );
    };
    s.draw(fig(0), { desc: d ? `位の数のカードを入れかえる。すると、数は $${Math.abs(d)}$ ${d > 0 ? '大きく' : '小さく'}なる` : '位の数のカードを入れかえる。それでも、数は変わらない' });
    const X = by === 'ten' ? '一の位の数' : '十の位の数';
    s.let(X, '', {
      fig: fig(1),
      desc: by === 'sum' ? `${X}を $x$ とすると、一の位の数は、和からひいて $(${k}-x)$` : `分からない数を $x$ と書く。図では、青いカード`,
      ng: [
        by === 'sum' ? ['位の数の和', `和は $${k}$ と、もう分かっているよ`] : [by === 'one' ? '一の位の数' : '十の位の数', `$${k}$ と、もう分かっているよ`],
        ['もとの2けたの数', `それを $x$ にすると、入れかえた数を式に書けないよ。位の数を $x$ にしよう`],
        d !== 0 && ['入れかえた数との差', `差は $${Math.abs(d)}$ と、もう分かっているよ`],
      ],
      why: why('なぜ、もとの数を x にしないの？', '入れかえるのは**位の数**だから。位の数を $x$ にすれば、入れかえたあとも式に書ける。', [{ text: 'もとの数を $x$ にすると、「十の位と一の位を入れかえた数」を、$x$ で書く方法が無い。' }], '**何を x としたか**をわすれずに。最後に答えるのは、$x$ ではなく、2けたの数のほう。'),
    });
    s.put(name('もとの数', orig), {
      label: 'もとの数を x で表す',
      goal: 'もとの数を、x の式で書く',
      desc: by === 'ten' ? `十の位が $${k}$ だから、$10×${k}=${10 * k}$。それに、一の位の $x$ をたす` : `十の位の $x$ は、$10$ が $x$ 個で $10x$。それに、一の位の $${by === 'sum' ? `(${k}-x)` : k}$ をたす`,
      fig: fig(2),
      quiz: askExp('もとの数を表す式は、どれ？', orig, [
        [by === 'ten' ? `${k}+x` : by === 'sum' ? `x+(${k}-x)` : sumE('x', k), `それは、位の数をたしただけ。$25$ は $2+5$ ではないね`],
        [by === 'ten' ? nx(k) : by === 'sum' ? `x(${k}-x)` : nx(k || 2), `$25$ は $2×5$ ではないよ。$10$ が $2$ つと、$1$ が $5$ つだよ`],
        [by === 'ten' ? `10x+${k}` : by === 'sum' ? `10(${k}-x)+x` : sumE(10 * k, 'x'), 'それは、入れかえたあとの数だよ'],
      ]),
      why: why('なぜ、十の位の数を 10 倍するの？', '十の位の数は、「**10 が何個あるか**」を表しているから。', [
        { lines: [ctr('25=10×2+5')], note: '$25$ は、$10$ が $2$ つと、$1$ が $5$ つ' },
        { fig: by === 'ten' ? tens(String(k), '#a{x}', 0, '10 のたばと、1 の集まり') : tens('x', by === 'sum' ? `(${k}-x)` : String(k), by === 'one' ? k : 0, '10 のたばが x 個と、1 の集まり'), note: `合わせて $${orig}$` },
      ], '文字を使うときは、$x5$ のようにはならべられない。$10x+5$ と、たし算で書く。'),
    });
    s.put([name('もとの数', orig), name('入れかえた数', swap)], {
      label: '入れかえた数を表す',
      goal: '入れかえた数も、x の式で書く',
      desc: by === 'ten' ? `こんどは、十の位が $x$、一の位が $${k}$` : `こんどは、十の位が $${by === 'sum' ? `(${k}-x)` : k}$、一の位が $x$${k ? '' : '。だから、$x$ だけになる'}`,
      fig: fig(3),
      quiz: askExp('入れかえた数を表す式は、どれ？', swap, [
        [orig, 'それは、もとの数だよ。十の位は、どちらになった？'],
        [by === 'ten' ? `x+${k}` : by === 'sum' ? `(${k}-x)+x` : sumE(k, 'x'), '十の位の数は、$10$ 倍するよ'],
        [by === 'ten' ? `10x+${10 * k}` : by === 'sum' ? `${10 * k}-x+x` : sumE(10 * k, '10x'), by === 'sum' ? '$10$ 倍するのは、$(8-x)$ の全部だよ'.replace('8', String(k)) : '$10$ 倍するのは、十の位の数だけだよ'],
      ]),
      why: why('入れかえると、何が変わるの？', '$10$ 倍される数が、**入れかわる**。', [{ play: [fig(2), fig(3)], note: 'カードの色を見ると、青と緑の場所が入れかわっている' }]),
    });
    const right = d ? `${origP}${tail(d)}` : orig;
    const E = new LinEq(swap, right);
    s.equate(E.line(), {
      same: '入れかえた数',
      desc: d ? `入れかえた数は、もとの数より $${Math.abs(d)}$ ${d > 0 ? '大きい' : '小さい'}` : '入れかえた数と、もとの数が等しい',
      fig: fig(4),
      quiz: askEq(`${swap}=${right}`, [
        d !== 0 && [`${swap}=${origP}${tail(-d)}`, `大きいのは、どちらの数かな？ 図の長さを見てみよう`],
        d !== 0 && [`${swap}=${orig}`, `2つの数は、$${Math.abs(d)}$ ちがうよ`],
        [by === 'one' ? `${sumE(k, 'x')}=${inP(sumE('x', k))}${tail(d) || '+1'}` : `${swap}=${Math.abs(d) || 1}`, by === 'one' ? '十の位の数は、$10$ 倍しよう' : `$${Math.abs(d)}$ は、入れかえた数そのものではなく、もとの数との差だよ`],
        d !== 0 && [`${swap}${tail(d)}=${origP}`, `$${Math.abs(d)}$ を${d > 0 ? 'たす' : 'ひく'}のは、もとの数のほうだよ`],
      ]),
      why: !d ? why('なぜ、＝ でむすべるの？', '入れかえた数と、もとの数が**同じ**だと、問題に書いてあるから。', [{ fig: fig(4), note: '2本の帯は、同じ長さ' }]) : why('27 は、どちらにたすの？'.replace('27', String(Math.abs(d))), `「A は、B より $${Math.abs(d) || 1}$ ${d >= 0 ? '大きい' : '小さい'}」は、**A ＝ B ${d >= 0 ? '＋' : '−'} ${Math.abs(d) || 1}**。`, [{ fig: fig(4), note: d >= 0 ? `もとの数に $${Math.abs(d)}$ をつぎたすと、入れかえた数と同じ長さになる` : `もとの数から $${Math.abs(d)}$ をとると、入れかえた数と同じ長さになる` }], '**小さいほうにたす**か、**大きいほうからひく**と、等しくなる。'),
    });
    s.solve(E);
    if (!good) {
      const bad = x.d !== 1 ? `位の数が $${nd(x)}$ には、ならない` : `位の数は $0$ から $9$ まで。$${nd(tv)}$ と $${nd(ov)}$ では、2けたの数にならない`;
      s.check(name(X, nd(x)), { ok: false, desc: bad, why: whyFit('digit', X) });
      return s.none('この数だと、あてはまる2けたの数は無い', { desc: bad, check: `位を入れかえたときの差は、いつも「2つの位の数の差」の $9$ 倍になる。${d % 9 ? `$${Math.abs(d)}$ は $9$ でわりきれないので、そんな数は無い。` : `$${Math.abs(d)}÷9=${Math.abs(d) / 9}$ だから、位の数の差は $${Math.abs(d) / 9}$。${by === 'sum' ? `でも、和が $${k}$ で差が $${Math.abs(d) / 9}$ の、2つの位の数は無い。` : 'でも、もう1つの位の数が、あてはまらない（十の位は $1$〜$9$、一の位は $0$〜$9$）。'}`}` });
    }
    s.check([name('もとの数', String(N)), name('入れかえた数', `${N}${tail(d)}=${M}`)], {
      desc: `$${N}$ の位を入れかえると $${ov.n === 0 ? `0${tv.n}` : M}$${ov.n === 0 ? `、つまり $${M}$` : ''}。差は $${Math.abs(d)}$ で、問題と合う`,
      fig: fig(5),
      why: whyFit('digit', X),
    });
    s.answer(`もとの数は **${N}**`, {
      desc: `$x$ は${X}。きかれているのは、2けたの数のほう`,
      quiz: choose('きかれたことに、どう答える？', `$${N}$`, [
        [`$${nd(x)}$`, `それは${X}だけ。2けたの数で答えよう`],
        M !== N && [`$${M}$`, 'それは、入れかえたあとの数だよ'],
        [`$${tv.n + ov.n}$`, '位の数をたすのではなく、2けたの数にならべるよ'],
      ]),
    });
    const g = Math.abs(d) / 9;
    return s.done({
      check: `べつの考え方：位を入れかえたときの差は、いつも「2つの位の数の差」の $9$ 倍。$${Math.abs(d)}÷9=${g}$ だから、2つの位の数の差は $${g}$。${by === 'sum' ? `和が $${k}$ で差が $${g}$ なのは、$${Math.max(tv.n, ov.n)}$ と $${Math.min(tv.n, ov.n)}$。` : `${by === 'one' ? '一' : '十'}の位が $${k}$ だから、もう1つは $${by === 'one' ? tv.n : ov.n}$。`}`,
    });
  },
};

/* ---- age：年齢 ---- */

interface Age {
  a: number;
  b: number;
  k: number;
}
export const age: Word<Age> = {
  kind: {
    k: 'age',
    name: '年齢が何倍になるとき',
    group: '数の問題',
    sub: '何年後・何年前',
    form: 'いま、親は {0} 歳、子は {1} 歳。\n親の年齢が、子の年齢の {2} 倍に\nなるのは何年後？',
    f: [
      { name: '親の年齢', ops: '', size: 's' },
      { name: '子の年齢', ops: '', size: 's' },
      { name: '何倍', ops: '', size: 's' },
    ],
    ex: [vals('age', [40, 14, 2]), vals('age', [38, 8, 3]), vals('age', [43, 17, 3])],
    note: '答えが「何年前」になることもある',
  },
  make: (t) =>
    until(() => {
      const k = t.pick([2, 2, 3, 3, 4]),
        c = t.ri(6, 30),
        x = t.chance(0.76) ? t.ri(2, 18) : -t.ri(2, 10);
      const a = k * c - x,
        b = c - x;
      if (b < 2 || b > 30 || a < 26 || a > 62 || a - b < 22 || a - b > 42 || k * b === a) return null;
      return vals('age', [a, b, k]);
    }),
  read: (v) => {
    const a = rInt(v.f[0], '親の年齢', { min: 1, max: 130 }),
      b = rInt(v.f[1], '子の年齢', { min: 0, max: 130 }),
      k = rInt(v.f[2], '何倍', { min: 1, max: 100 });
    if (a <= b) throw new UserError('親の年齢は、子の年齢より大きくしてください');
    if (k === 1) throw new UserError('年齢の差はいつも同じなので、1倍（同じ年齢）にはなりません。2 以上にしてください');
    return { a, b, k };
  },
  text: (p) => `親${p.a}歳と子${p.b}歳で、${p.k}倍になるのは何年後`,
  ask: (p) => `いま、親は $${p.a}$ 歳、子は $${p.b}$ 歳。親の年齢が、子の年齢の $${p.k}$ 倍になるのは、何年後？`,
  start: () => '何年後かを求める',
  solve(p) {
    const { a, b, k } = p,
      s = new Story();
    /* a+x = k(b+x) → x = (a−kb)/(k−1) */
    const x = qdiv(Q(a - k * b), Q(k - 1));
    const X = val(x),
      past = X < 0;
    const D = X > 0 ? X : 9,
      max = a + D;
    const A = (t: number): number => a + t,
      B = (t: number): number => b + t;
    const alt = `いま${a}歳の親と、${b}歳の子の年齢を表す2本の帯`;
    /* 子の x 年後の年齢。いま 0 歳なら、0+x ではなく x と書く。kidP は、ことばの中や、何倍かするときの形（かっこつき） */
    const kid = b ? `${b}+x` : 'x',
      kidP = b ? `(${b}+x)` : 'x';
    /** n：0 いま、1 x 年、2 親、3 子、4 方程式、5 数を入れた */
    const fig = (n: number): Scene =>
      sheet(`${alt}${n >= 1 ? '。2人とも同じだけのびる' : ''}${n >= 4 ? `。親は子の${k}倍` : ''}`, [
        (y) => {
          const xs = (id: string): BarPart => ({ n: D, v: n === 5 ? `${nd(x)} 年` : '#a{x} 年', pen: 'a', id });
          const two = n >= 4 && !past;
          const one = n === 5 ? nd(qadd(Q(b), x)) : kid;
          const wide = ((A(D) / k / max) * 280) / wOf(one, 14) > 1.05;
          if (n === 5 && past) {
            const g = -X;
            return bars(
              'a',
              [
                { name: '親', pen: 'c', parts: [...Array.from({ length: k }, (_, i): BarPart => ({ n: (a - g) / k, v: one, pen: 'd', id: `k${i}` })), { n: g, v: `${nd(g)} 年前`, pen: 'g', dash: true, id: 'xa' }], up: [{ of: [0, k], v: `いま ${a} 歳` }] },
                { name: '子', pen: 'd', parts: [{ n: b - g, v: `${nd(qadd(Q(b), x))} 歳`, pen: 'd', id: 'pb' }, { n: g, v: `${nd(g)} 年前`, pen: 'g', dash: true, id: 'xb' }], down: [{ of: [0, 1], v: `いま ${b} 歳` }] },
              ],
              { y, max, gap: 12, h: 30 },
            );
          }
          const pa: BarPart[] = two ? Array.from({ length: k }, (_, i): BarPart => ({ n: A(D) / k, v: wide || !i ? one : '', pen: 'd', id: `k${i}` })) : [{ n: a, v: `${a} 歳`, pen: 'c', id: 'pa' }, ...(n ? [xs('xa')] : [])];
          return bars(
            'a',
            [
              { name: '親', pen: 'c', parts: pa, up: n >= 2 ? [{ of: [0, pa.length - 1], v: n === 5 ? `${nd(qadd(Q(a), x))} 歳` : n === 4 ? `"子の" ${k} 倍` : `(${a}+x) 歳`, pen: n === 4 ? 'b' : 'c', ...(n === 2 || n === 4 ? { hot: true } : {}) }] : [] },
              { name: '子', pen: 'd', parts: [{ n: b || 0.01, v: b ? `${b} 歳` : '', pen: 'd', id: 'pb' }, ...(n ? [xs('xb')] : [])], down: n >= 3 ? [{ of: [0, 1], v: n === 5 ? `${nd(qadd(Q(b), x))} 歳` : `${kidP} 歳`, pen: 'd', ...(n === 3 ? { hot: true } : {}) }] : [] },
            ],
            { y, max, gap: 12, h: 30 },
          );
        },
      ]);
    /** t 年後の2本の帯（なぜ？の動く図） */
    const year = (t: number): Scene =>
      sheet(`${t}年後の、親と子の年齢`, [
        (y) => ({ els: [txt('yr', at(PW / 2, y + 8), t ? `${nd(t)} 年後` : 'いま', { size: 14, bold: true, pen: 'a' })], h: y + 18 }),
        (y) =>
          bars(
            'a',
            [
              { name: '親', pen: 'c', parts: [{ n: a, v: `${A(t)} 歳`, pen: 'c' }, { n: t, v: '', pen: 'a' }] },
              { name: '子', pen: 'd', parts: [{ n: b || 0.01, v: `${B(t)} 歳`, pen: 'd' }, { n: t, v: '', pen: 'a' }, { n: a - b, v: `差 ${a - b} 歳`, pen: 'g', dash: true }] },
            ],
            { y, max: a + Math.max(D, 9), gap: 6 },
          ),
      ]);
    s.draw(fig(0), { desc: b && a % b === 0 ? `いまの2人の年齢を、帯の長さで表す。いまは $${a}÷${b}=${a / b}$ 倍` : 'いまの2人の年齢を、帯の長さで表す' });
    s.let('何年後か', '', {
      line: '$#a{x}$ 年後に、親が子の年齢の' + ` $${k}$ 倍になるとする`,
      fig: fig(1),
      desc: `$x$ 年たつと、2人とも $x$ 歳ふえる。図では、青い所`,
      ng: [
        ['いまの親の年齢', `$${a}$ 歳と、もう分かっているよ`],
        ['いまの子の年齢', `$${b}$ 歳と、もう分かっているよ`],
        ['2人の年齢の差', `$${a}-${b}=${a - b}$（歳）と、すぐに分かるよ`],
      ],
      why: why('x 年たつと、2人の年齢はどうなるの？', '1年で、**2人とも 1 歳**ふえる。だから、$x$ 年では2人とも $x$ 歳ふえる。', [{ play: [0, 1, 2, 3].map((i) => year(Math.round((Math.max(3, D) * i) / 3))), note: `青い所が、のびた分。2人とも同じだけのびて、差はいつも $${a - b}$ 歳` }], '子だけ・親だけに $x$ をたすまちがいが多い。年は、2人とも同じだけとる。'),
    });
    s.b.group({
      label: 'x 年後の年齢を表す',
      goal: '2人の x 年後の年齢を、x の式で書く',
      desc: `親は $(${a}+x)$ 歳、子は $${kidP}$ 歳`,
      quiz: askExp('$x$ 年後の子の年齢は、どれ？', kid, [
        [String(b), 'それは、いまの年齢。$x$ 年たつと、子も年をとるよ'],
        b > 1 && [nx(b), '1年で $1$ 歳ずつふえるのは、たし算だよ'],
        [`${k}${kidP}`, `それは、子の年齢を $${k}$ 倍した数だよ`],
        b > 0 && [`x-${b}`, 'いまの年齢に、たった年数をたそう'],
        b < 2 && [`${a}+x`, 'それは、$x$ 年後の親の年齢だよ'],
      ]),
    });
    s.b.step(name('親の年齢', `${a}+x`), { label: '親の年齢を表す', desc: `いまの $${a}$ 歳に、$x$ 年分をたす`, fig: fig(2) });
    s.b.step([name('親の年齢', `${a}+x`), name('子の年齢', kid)], {
      label: '子の年齢を表す',
      desc: b ? `いまの $${b}$ 歳に、$x$ 年分をたす` : 'いま $0$ 歳だから、$x$ 年後は $x$ 歳',
      fig: fig(3),
      why: why('なぜ、子にも x をたすの？', '年は、**2人いっしょに**とるから。', [{ lines: [name('3年後の親', `${a}+3=${a + 3}`), name('3年後の子', `${b}+3=${b + 3}`)], note: '$3$ 年後なら、2人とも $3$ 歳ふえる' }], '「$x$ 年後の親」と「いまの子」をくらべないように。くらべるのは、**同じ年の2人**。'),
    });
    const E = new LinEq(`${a}+x`, `${k}${kidP}`);
    s.equate(E.line(), {
      same: `親の年齢と、子の年齢の ${k} 倍`,
      desc: `親の年齢は、子の年齢 $${kidP}$ 歳の${k}倍と同じ`,
      fig: fig(4),
      quiz: [
        ...askSame(`$x$ 年後の親の年齢と、$x$ 年後の子の年齢の $${k}$ 倍`, [
          [`$x$ 年後の親の年齢と、いまの子の年齢の $${k}$ 倍`, `くらべるのは、同じ年の2人。子も、$x$ 年分ふえるよ`],
          ['親の年齢と、子の年齢', `同じ年齢になるのではなく、$${k}$ 倍になるときだよ`],
        ]),
        ...askEq(`${a}+x=${k}${kidP}`, [
          [`${a}+x=${k}×${b}`, '子にも、$x$ 年分をたそう'],
          b > 0 && [`${a}+x=${k}×${b}+x`, `$${k}$ 倍するのは、子の年齢 $(${kid})$ の全部だよ`],
          [`${k}(${a}+x)=${kid}`, `大きいのは親の年齢。子の年齢を $${k}$ 倍すると、親と同じになるよ`],
        ]),
      ],
      why: why(`なぜ、子のほうを ${k} 倍するの？`, `「親は子の ${k} 倍」は、**子の年齢を ${k} つならべると、親と同じ**という意味。`, [past ? { lines: [name('親の年齢', `${k}×"子の年齢"`)], note: `小さいほうを $${k}$ 倍して、大きいほうにそろえる` } : { fig: fig(4), note: `上の親の帯は、子の帯 $${k}$ つ分` }], `$${k}$ 倍するのは、$x$ 年後の子の年齢 $${kidP}$${b ? ' の**全部**' : ''}。`),
    });
    s.solve(E);
    if (x.d !== 1) {
      s.check(name('x', nd(x)), { ok: false, desc: `年齢は整数だから、$${nd(x)}$ 年後は、ちょうどの答えにならない`, why: whyFit('age', '年齢') });
      return s.none(`親の年齢が、子の年齢のちょうど ${k} 倍になる年は無い`, { desc: `$${nd(x)}$ は整数ではない`, check: `年齢の差はいつも $${a - b}$ 歳。$${k}$ 倍になるとき、差は子の年齢の $${k - 1}$ 倍だから、$${a - b}$ が $${k - 1}$ でわりきれないといけない。` });
    }
    if (past)
      s.put(say(`$${nd(x)}$ 年後 ＝ **${-X} 年前**`), {
        label: '負の数の意味を考える',
        goal: '負の数の答えが、何を表すかを読む',
        desc: `「$${nd(x)}$ 年後」は、反対の向きに $${-X}$ 年。つまり $${-X}$ 年前`,
        fig: fig(5),
        quiz: choose(`$x=${nd(x)}$ は、どういう意味？`, `$${-X}$ 年前`, [
          [`$${-X}$ 年後`, '符号が − のときは、反対の向きになるよ'],
          ['答えは無い', '負の数にも、意味があるよ。「〜年後」の反対は、何かな？'],
          [`子が $${-X}$ 歳のとき`, '$x$ は年齢ではなく、いまから何年たつかだよ'],
        ]),
        why: why('「−3 年後」って、おかしくない？'.replace('3', String(-X)), '**負の数は、反対の向き**を表す。「後」の反対は「前」。', [{ lines: [name('2年後の子', `${b}+2=${b + 2}`), name('いまの子', String(b)), name(`${-X}年前の子`, `${b}-${-X}=${b + X}`)], note: '年を反対にもどるだけで、同じ式で計算できる' }], '負の数が出たら、まず「反対の向き」として意味があるかを考える。年齢の問題では、意味がある。'),
      });
    const pa = a + X,
      pb = b + X;
    s.check([name(past ? `${-X}年前の親` : `${X}年後の親`, `${a}${tail(X)}=${pa}`), name(past ? `${-X}年前の子` : `${X}年後の子`, `${b}${tail(X)}=${pb}`)], {
      desc: `$${pa}÷${pb}=${k}$ だから、ちょうど $${k}$ 倍になっている`,
      fig: fig(5),
      why: whyFit('age', '年齢'),
    });
    const ansT = past ? `**${-X} 年前**` : X === 0 ? '**いま**が、ちょうどそのとき' : `**${X} 年後**`;
    s.answer(ansT, {
      desc: past ? '「何年後」ときかれていても、あてはまるのは前の年だった' : '$x$ は、何年後かを表す数だった',
      quiz: choose('きかれたことに、どう答える？', past ? `$${-X}$ 年前` : X === 0 ? 'いま' : `$${X}$ 年後`, [
        [`$${pb}$ 年後`, 'それは、そのときの子の年齢だよ'],
        [`$${pa}$ 歳`, 'それは、そのときの親の年齢だよ'],
        past ? [`$${-X}$ 年後`, '負の数だから、反対の向きだよ'] : [`$${X || 1}$ 歳`, '$x$ は年齢ではなく、何年たつかだよ'],
      ]),
    });
    return s.done({ check: `べつの考え方：2人の年齢の差は、いつも $${a - b}$ 歳。$${k}$ 倍になるのは、差が子の年齢の${k === 2 ? 'ちょうど1つ分' : ` $${k - 1}$ つ分`}のとき。子は $${k === 2 ? '' : `${a - b}÷${k - 1}=`}${pb}$ 歳で、${X ? `いまから $${Math.abs(X)}$ 年${past ? '前' : '後'}` : 'いまの年齢と同じ'}。` });
  },
};
