/* 平方根の範囲：a＜√n＜b となる自然数 n（btw）・2つの数の間の整数（mid）・√6 より小さい自然数（low）。 */
import { Q } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { Why } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { plain } from '../../math/m.ts';
import { nMx, qnum } from '../../math/num.ts';
import { intsFig, rootsFig, twoLineFig, type Mark } from './figs.ts';
import { between, decS, finite, flo, listTx, spanTx, wrapMx, readReal, sqOf, type Part, type Real } from './part.ts';
import { absS } from './s-cmp.ts';

const REL = { lt: '<', le: '≦' } as const;
type Rel = keyof typeof REL;
const relOpt = (name: string): { name: string; items: { v: string; t: string }[] } => ({ name, items: [{ v: 'lt', t: '＜' }, { v: 'le', t: '≦' }] });
/** 2乗した数の書き方 */
const sqN = (r: Real): string => (finite(r.sq!) ? decS(r.sq!, 4) : nMx(r.sq!));
const range = (a: number, b: number): number[] => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i);

/* ---- btw ---- */

interface BtwP {
  a: Real;
  b: Real;
  ra: Rel;
  rb: Rel;
  /** あてはまる n のはじめと終わり */
  from: number;
  to: number;
}
export const btw: Part<BtwP> = {
  kind: {
    k: 'btw',
    name: '√n の範囲',
    group: '大小',
    sub: '3＜√n＜4 となる自然数 n',
    form: '{0} {a} √n {b} {1}\nとなる自然数 n は？',
    f: [
      { name: '左の数', keys: ['root', 'frac'], ops: '-.', size: 's' },
      { name: '右の数', keys: ['root', 'frac'], ops: '-.', size: 's' },
    ],
    o: [relOpt('左の不等号'), relOpt('右の不等号')],
    ex: [vals('btw', [3, 4], ['lt', 'lt']), vals('btw', [2, 3], ['le', 'le']), vals('btw', ['2.5', 3], ['lt', 'lt']), vals('btw', [5, 6], ['lt', 'le']), vals('btw', ['√5', 3], ['lt', 'lt'])],
  },
  make(t, lv) {
    if (lv >= 4) {
      const a = t.ri(1, 7);
      return t.chance(0.5) ? vals('btw', [`${a}.5`, a + 1], ['lt', t.pick(['lt', 'le'])]) : t.chance(0.5) ? vals('btw', [a, `${a}.5`], [t.pick(['lt', 'le']), 'lt']) : vals('btw', [t.ri(5, 9), 10], ['lt', 'lt']);
    }
    const a = t.ri(1, 8);
    return vals('btw', [a, a + (a < 4 && t.chance(0.25) ? 2 : 1)], [t.pick(['lt', 'lt', 'le']), t.pick(['lt', 'lt', 'le'])]);
  },
  read(v) {
    const a = readReal(v.f[0], '左の数'),
      b = readReal(v.f[1], '右の数');
    const ra = rOpt(v, 0, ['lt', 'le']),
      rb = rOpt(v, 1, ['lt', 'le']);
    if (b.sg <= 0) throw new UserError('右の数は、0 より大きい数にしてください（√n は 0 以上の数です）');
    if (a.v >= b.v) throw new UserError('左の数は、右の数より小さい数にしてください');
    if (b.v > 40) throw new UserError('右の数は、40 以下にしてください');
    const A = a.sg < 0 ? Q(0) : a.sq!,
      B = b.sq!;
    const lo = Math.floor(qnum(A)),
      from = Math.max(1, a.sg < 0 ? 1 : A.d === 1 ? (ra === 'le' ? lo : lo + 1) : lo + 1);
    const hi = Math.floor(qnum(B)),
      to = B.d === 1 && rb === 'lt' ? hi - 1 : hi;
    return { a, b, ra, rb, from, to };
  },
  text: (p) => `${plain(p.a.s)}${p.ra === 'lt' ? '＜' : '≦'}√n${p.rb === 'lt' ? '＜' : '≦'}${plain(p.b.s)} となる自然数 n`,
  ask: (p) => ({ text: '次の式にあてはまる自然数 $n$ を、ぜんぶ求める。', lines: [ctr(`${p.a.s}${REL[p.ra]}√n${REL[p.rb]}${p.b.s}`)] }),
  start: () => '2乗して、n の範囲を求める',
  solve(p) {
    const { a, b: c, ra, rb, from, to } = p;
    const b = steps();
    const neg = a.sg <= 0;
    const A = neg ? '0' : sqN(a),
      B = sqN(c),
      r1 = REL[ra],
      r2 = REL[rb];
    const ns = range(from, to),
      cnt = ns.length;
    const e = (sq: boolean): [Parameters<typeof twoLineFig>[0], Parameters<typeof twoLineFig>[1]] => [
      { v: Math.max(0, a.v), t: neg ? '0' : a.s, eq: ra === 'le' && !neg, ...(sq ? { sq: A } : {}) },
      { v: c.v, t: c.s, eq: rb === 'le', ...(sq ? { sq: B } : {}) },
    ];
    const f = (st: 0 | 1 | 2): ReturnType<typeof twoLineFig> => twoLineFig(...e(st > 0), { ints: st === 2 ? ns : [], alt: st ? `上の線は √n、下の線は n。n は ${A} から ${B} まで` : `√n が ${plain(a.s)} と ${plain(c.s)} の間にある数直線` });
    b.start(ctr(`#a{${a.s}}${r1}#c{√n}${r2}#b{${c.s}}`), { label: '問題の式', desc: `$√n$ が、$${a.s}$ と $${c.s}$ の間にある。√ がついたままだと、$n$ が分からない`, goal: '2乗して、n の範囲を求める', fig: f(0) });
    if (neg) b.add(ctr(`#a{0}${a.sg < 0 || ra === 'le' ? '≦' : '<'}#c{√n}${r2}#b{${c.s}}`), { label: '左の数を 0 にする', goal: '√n が 0 以上であることを使う', desc: `$√n$ は、いつも 0 以上。だから、$${a.s}$ より大きいという条件は、かならず成り立つ`, why: why('なぜ、0 にしていいの？', '√ は正のほう（か 0）を表す記号。負になることは無い。', [{ lines: [ctr('√4=2'), ctr('√1=1'), ctr('√0=0')] }], '$-3$ を2乗して $9<n$ とすると、まちがい。負の数があるときは、気をつけよう。') });
    const l1 = neg ? '' : `#a{${sqOf(a.s)}}${r1}`,
      l2 = neg ? '' : `#a{${A}}${r1}`;
    b.group({
      label: 'ぜんぶ2乗する',
      goal: '√ を消して、n だけの式にする',
      desc: `どれも 0 以上の数だから、2乗しても大小は変わらない`,
      quiz: choose('2乗すると、どれ？', `$${neg ? '' : `${A}${r1}`}n${r2}${B}$`, [
        [`$${neg ? '' : `${a.s}${r1}`}n${r2}${c.s}$`, '両はしの数も、2乗しよう'],
        !neg && a.sq!.d === 1 ? [`$${decS(Q(Math.round(a.v * 20), 10), 2)}${r1}n${r2}${decS(Q(Math.round(c.v * 20), 10), 2)}$`, '2乗は、2倍ではないよ'] : null,
        [`$${neg ? '' : `${A}${r1}`}n^2${r2}${B}$`, '$√n$ を2乗すると、$n$ にもどるよ'],
      ]),
    });
    b.step(ctr(`${l1}(#c{√n})^2${r2}#b{${sqOf(c.s)}}`), { label: '2乗する', desc: neg ? '$√n$ と右の数を、どちらも2乗する' : '3つの数を、どれも2乗する', fig: f(0) });
    b.step(ctr(`${l2}#c{n}${r2}#b{${B}}`), {
      label: '2乗を計算する',
      desc: `$(√n)^2=n$。${neg ? '' : `$${sqOf(a.s)}=${A}$、`}$${sqOf(c.s)}=${B}$`,
      fig: f(1),
      why: why(
        'なぜ、2乗しても不等号の向きは同じなの？',
        '1辺が長い正方形ほど、面積も大きい。**0 以上の数**なら、2乗しても大小の順は変わらない。',
        [{ lines: [ctr(neg ? '1<2<3' : `${absS(a)}<${c.s}`), ctr(neg ? '1^2<2^2<3^2' : `${A}<${B}`)] }, { play: [f(0), f(1)], note: '上の線（$√n$）の両はしを、2乗して下の線（$n$）へうつす' }],
        `$${neg ? '0' : a.s}$ と $${c.s}$ の間にあるのは $√n$。$n$ ではないよ。`,
      ),
    });
    /* はしの数をふくむか */
    const aInt = !neg && a.sq!.d === 1,
      bInt = c.sq!.d === 1;
    const ends = aInt && bInt && ra === rb ? `$${A}$ も $${B}$ も${ra === 'le' ? 'ふくむ' : 'ふくまない'}` : [aInt ? `$${A}$ は${ra === 'le' ? 'ふくむ' : 'ふくまない'}` : '', bInt ? `$${B}$ は${rb === 'le' ? 'ふくむ' : 'ふくまない'}` : ''].filter((x) => x).join('、');
    if (!cnt) {
      b.add(ctr(`${l2}#c{n}${r2}#b{${B}}`), { label: '自然数をさがす', goal: 'この範囲に入る自然数を、ぜんぶ書く', desc: 'この間に、自然数は1つも無い', fig: f(1), why: why('なぜ、1つも無いの？', '自然数は 1、2、3… と、とびとびの数。せまい範囲には、入らないことがある。', [{ fig: f(1), note: `$${A}$ と $${B}$ の間` }]), quiz: choose('あてはまる自然数は？', '1つも無い', [[`$${Math.max(1, Math.floor(c.v))}$`, `$${A}$ より大きく、$${B}$ より小さいかな`]]) });
      return b.done({ answer: 'あてはまる自然数は無い', check: `$${A}$ と $${B}$ の間に、自然数は無い。`, doneGoal: 'たしかめられた！' });
    }
    const show = cnt <= 8 ? ns.map(String).join('"、"') : `${from}"、"${from + 1}"、…、"${to}`;
    b.add(ctr(`n=${show}`), {
      label: '自然数を書き出す',
      goal: 'この範囲に入る自然数を、ぜんぶ書く',
      desc: `$${neg ? '' : `${A}${r1}`}n${r2}${B}$ にあてはまる自然数。${ends || '小数の間にある自然数をさがす'}`,
      fig: f(2),
      quiz: choose('あてはまる自然数は？', spanTx(from, to), [
        ra === 'lt' && aInt ? [spanTx(from - 1, to), `$<$ は、$${A}$ をふくまないよ`] : aInt ? [spanTx(from + 1, to), `$≦$ は、$${A}$ もふくむよ`] : [spanTx(from - 1, to), from === 1 ? '自然数は、1 から始まるよ' : `$${from - 1}$ は、$${A}$ より大きいかな`],
        rb === 'lt' && bInt ? [spanTx(from, to + 1), `$<$ は、$${B}$ をふくまないよ`] : bInt ? [spanTx(from, to - 1), `$≦$ は、$${B}$ もふくむよ`] : [spanTx(from, to + 1), `$${to + 1}$ は、$${B}$ より小さいかな`],
      ]),
      why: why('はしの数は、入るの？ 入らないの？', '**＜ は、その数をふくまない**。**≦ は、その数をふくむ**。', [{ fig: f(2), note: '白い丸はふくまない、ぬった丸はふくむ' }, { lines: bInt ? ctr(`√{${B}}=${c.s}`) : ctr(`√{${to}}${r2}${c.s}`), note: bInt ? (rb === 'lt' ? `$n=${B}$ だと、$√n$ がちょうど $${c.s}$ になって、$${c.s}$ より小さくならない` : `$n=${B}$ だと、$√n$ はちょうど $${c.s}$。$≦$ だから、入る`) : `$n=${to}$ は、あてはまる` }]),
    });
    if (cnt > 2)
      b.add(ctr(from === 1 ? `${to}"（個）"` : `${to}-${from}+1=${cnt}"（個）"`), {
        label: '個数を数える',
        goal: 'n は、いくつあるかを数える',
        desc: from === 1 ? `$1$ から $${to}$ までだから、$${cnt}$ 個` : `おわり − はじめ ＋ 1 で、$${cnt}$ 個`,
        fresh: true,
        why: why('なぜ、1 をたすの？', 'ひき算だけだと、**はじめの1個**が数に入らない。', [{ lines: [ctr('3"、"4"、"5'), ctr('5-3=2'), ctr('5-3+1=3')], note: '3、4、5 は3個。5 − 3 = 2 では、1つたりない' }]),
        quiz: choose('n は、何個ある？', `$${cnt}$ 個`, [[`$${cnt - 1}$ 個`, 'はじめの数も、数に入れよう'], [`$${cnt + 1}$ 個`, 'はしの数を、数えすぎていないかな']]),
      });
    return b.done({ answer: `${wrapMx(`n=${show}`)}（$${cnt}$ 個）`, check: `$√{${from}}${isInt(from) ? '=' : '≒'}${flo(Math.sqrt(from), 2)}$${cnt > 1 ? `、$√{${to}}${isInt(to) ? '=' : '≒'}${flo(Math.sqrt(to), 2)}$。どちらも、` : '。ちゃんと、'}$${a.s}$ と $${c.s}$ の${ra === 'le' || rb === 'le' ? '範囲に入っている' : '間にある'}！`, doneGoal: 'n が、ぜんぶ見つかった！' });
  },
};
const isInt = (n: number): boolean => Number.isInteger(Math.sqrt(n));

/* ---- mid・low で使う：√の数を、整数ではさむ ---- */

export function whyBracket(r: Real, lo: number): Why {
  const v = Math.abs(r.v);
  return why('なぜ、2乗の数ではさむの？', '√の中の数を、**2乗の数**（1、4、9、16…）ではさむと、どの整数の間か分かる。', [
    { fig: rootsFig({ s: v, nb: true, r: { side: absS(r), area: sqN(r) }, alt: `1辺が ${plain(absS(r))} の正方形` }), note: `面積が $${lo * lo}$ と $${(lo + 1) ** 2}$ の間だから、1辺は $${lo}$ と $${lo + 1}$ の間` },
    { lines: [ctr(`${lo * lo}<${sqN(r)}<${(lo + 1) ** 2}`), ctr(`${lo}<${absS(r)}<${lo + 1}`)] },
  ]);
}

/* ---- mid ---- */

interface MidP {
  a: Real;
  b: Real;
  ns: number[];
}
/** 小数や分数が、どの整数の間にあるか */
const whyPlace = (r: Real, lo: number): Why =>
  r.v < 0
    ? why('負の数は、どうならぶの？', `負の数は、$0$ から遠いほど**小さい**。だから $${r.s}$ は、$${nMx(lo)}$ より大きくて、$${nMx(lo + 1)}$ より小さい。`, [{ lines: [ctr(`${-lo - 1}<${r.s.replace(/^-/, '')}<${-lo}`), ctr(`${nMx(lo)}<${r.s}<${nMx(lo + 1)}`)], note: '負の数にすると、ならぶ順が反対になる' }])
    : why('どの整数の間か、どう見つけるの？', r.dec ? '小数の、**小数点より左の数**を見る。それが、すぐ左にある整数になる。' : '分数は、**小数になおす**と、数直線のどこにあるかが分かる。', [{ lines: [ctr(`${lo}<${r.s}<${lo + 1}`)], note: `$${r.s}$ は、$${lo}$ より大きくて、$${lo + 1}$ より小さい` }]);
export const mid: Part<MidP> = {
  kind: {
    k: 'mid',
    name: '間にある整数',
    group: '大小',
    sub: '−√5 と √10 の間の整数',
    form: '{0} と {1} の間にある\n整数は？',
    f: [
      { name: '1つめの数', keys: ['root', 'frac'], ops: '-.', size: 'm' },
      { name: '2つめの数', keys: ['root', 'frac'], ops: '-.', size: 'm' },
    ],
    ex: [vals('mid', ['√5', '√{30}']), vals('mid', ['-√5', '√{10}']), vals('mid', ['-√{20}', '-1.5']), vals('mid', ['√3', '2√5'])],
  },
  make(t) {
    return until(() => {
      const f = (): number => t.ri(2, 60);
      let a = f(),
        b = f();
      if (isInt(a) || isInt(b)) return null;
      if (t.chance(0.5)) {
        a = t.ri(2, 20);
        b = t.ri(2, 30);
        return isInt(a) || isInt(b) ? null : vals('mid', [`-√{${a}}`, `√{${b}}`]);
      }
      if (a > b) [a, b] = [b, a];
      return Math.floor(Math.sqrt(b)) - Math.floor(Math.sqrt(a)) >= 2 ? vals('mid', [`√{${a}}`, `√{${b}}`]) : null;
    });
  },
  read(v) {
    let a = readReal(v.f[0], '1つめの数'),
      b = readReal(v.f[1], '2つめの数');
    if (a.v === b.v) throw new UserError('ちがう2つの数を入れてください');
    if (a.v > b.v) [a, b] = [b, a];
    if (Math.max(Math.abs(a.v), Math.abs(b.v)) > 40) throw new UserError('−40 から 40 までの数にしてください');
    const lo = Math.floor(a.v + 1e-9) + 1,
      hi = Math.ceil(b.v - 1e-9) - 1;
    if (hi - lo > 29) throw new UserError('間の整数が多すぎます。30個までにしてください');
    return { a, b, ns: range(lo, hi) };
  },
  text: (p) => `${plain(p.a.s)} と ${plain(p.b.s)} の間の整数`,
  ask: (p) => ({ text: `$${p.a.s}$ と $${p.b.s}$ の間にある整数を、ぜんぶ求める。` }),
  start: () => 'それぞれの数の、場所を調べる',
  solve({ a, b: c, ns }) {
    const b = steps();
    const mk = (r: Real, id: string, pen: 'a' | 'b'): Mark => ({ id, v: r.v, t: r.s, pen });
    /* √の数の点は、場所が分かってから打つ（はじめから打つと、問いの答えが見えてしまう） */
    const isI = (r: Real): boolean => !!r.q && r.q.d === 1;
    const seen = new Set<string>([...(isI(a) ? ['a'] : []), ...(isI(c) ? ['b'] : [])]);
    const F = (st: 0 | 2 | 3): ReturnType<typeof intsFig> => {
      const ms = [mk(a, 'a', 'a'), mk(c, 'b', 'b')];
      const ask = ms.filter((m) => !seen.has(m.id)).map((m) => m.t);
      return intsFig(
        ms.filter((m) => seen.has(m.id)),
        { from: 0, keep: [a.v, c.v], ...(ask.length ? { ask: `${ask.join('" と "')}" は、どこ？"` } : {}), ...(st >= 2 ? { band: [a.v, c.v] as [number, number] } : {}), ints: st === 3 ? ns : [], alt: seen.size ? `数直線の上の ${ms.filter((m) => seen.has(m.id)).map((m) => plain(m.t)).join(' と ')}` : '整数の目もりだけの数直線' },
      );
    };
    b.start(ctr(`#a{${a.s}}<"整数"<#b{${c.s}}`), { label: '問題', desc: `$${a.s}$ と $${c.s}$ が、数直線のどこにあるか分かれば、間の整数も分かる`, goal: 'それぞれの数の、場所を調べる', fig: F(0) });
    const locate = (r: Real, nth: string, pen: 'a' | 'b'): void => {
      if (r.q) {
        if (r.q.d === 1) return;
        const lo = Math.floor(r.v);
        seen.add(pen);
        b.add(ctr(`${nMx(lo)}<#${pen}{${r.s}}<${nMx(lo + 1)}`), { label: `${nth}の場所`, goal: `$${r.s}$ が、どの整数の間にあるかを調べる`, desc: `$${r.s}$ は、$${nMx(lo)}$ と $${nMx(lo + 1)}$ の間${r.dec ? '' : `（約 $${flo(r.v, 2)}$）`}`, fresh: true, fig: F(0), why: whyPlace(r, lo) });
        return;
      }
      const v = Math.abs(r.v),
        lo = Math.floor(v),
        S = sqN(r),
        A = absS(r);
      const L: [number, number] = r.sg < 0 ? [-lo - 1, -lo] : [lo, lo + 1];
      b.group({
        label: `${nth}の場所`,
        goal: `$${r.s}$ が、どの整数の間にあるかを調べる`,
        desc: `$${r.s}$ は、$${nMx(L[0])}$ と $${nMx(L[1])}$ の間`,
        quiz: choose(`$${r.s}$ は、どの整数の間？`, `$${nMx(L[0])}$ と $${nMx(L[1])}$ の間`, [
          r.sg < 0 ? [`$${lo}$ と $${lo + 1}$ の間`, '負の数だよ。0 の左がわを見よう'] : [`$${lo + 1}$ と $${lo + 2}$ の間`, `$${lo + 1}^2=${(lo + 1) ** 2}$ と、$${S}$ をくらべよう`],
          r.sg < 0 ? [`$${nMx(-lo)}$ と $${nMx(-lo + 1)}$ の間`, '負の数は、0 から遠いほど左だよ'] : lo > 0 ? [`$${lo - 1}$ と $${lo}$ の間`, `$${lo}^2=${lo * lo}$ と、$${S}$ をくらべよう`] : null,
          r.sq!.d === 1 ? between(r.v, r.sg * r.sq!.n - 1, r.sg * r.sq!.n + 1, `$${S}$ は、$${A}$ を2乗した数だよ`) : null,
        ]),
      });
      b.step(ctr(`${lo}^2<${S}<${lo + 1}^2`), { label: '2乗の数ではさむ', desc: `$(${A})^2=${S}$。$${lo * lo}$ と $${(lo + 1) ** 2}$ の間にある`, fresh: true });
      seen.add(pen);
      b.step(ctr(`${lo}<${r.sg > 0 ? `#${pen}{${A}}` : A}<${lo + 1}`), { label: '√の場所が分かる', desc: `だから、$${A}$ は $${lo}$ と $${lo + 1}$ の間`, why: whyBracket(r, lo), ...(r.sg > 0 ? { fig: F(0) } : {}) });
      if (r.sg < 0) b.step(ctr(`${nMx(L[0])}<#${pen}{${r.s}}<${nMx(L[1])}`), { label: '符号をつける', desc: '負の数にすると、大小が逆になる', fig: F(0), why: why('なぜ、大小が逆になるの？', '負の数は、0 から遠いほど小さい。', [{ lines: [ctr(`${lo}<${A}<${lo + 1}`), ctr(`-${lo + 1}<-${A}<${nMx(-lo)}`)] }, { fig: intsFig([mk(r, 'a', pen)], { from: 0, alt: `数直線の上の ${plain(r.s)}` }), note: `0 の左がわで、$${nMx(-lo)}$ と $${nMx(-lo - 1)}$ の間` }]) });
    };
    locate(a, '1つめ', 'a');
    locate(c, '2つめ', 'b');
    if (!ns.length) {
      b.add(ctr(`#a{${a.s}}<#b{${c.s}}`), { label: '間の整数をさがす', goal: '2つの数の間を、数直線で見る', desc: '2つの数の間に、整数は無い', fig: F(2), fresh: true, why: why('間に、数は無いの？', '整数は無いけれど、小数や分数は、いくらでもある。', [{ fig: F(2), note: 'みどりの所に、整数の目もりが無い' }]), quiz: choose('間にある整数は？', '1つも無い', [[`$${nMx(Math.round(a.v))}$`, '2つの数の間に、入っているかな'], [`$${nMx(Math.round(c.v) + 1)}$`, '数直線で、場所をたしかめよう']]) });
      return b.done({ answer: '間にある整数は無い', check: `およその値は $${flo(a.v, 2)}$ と $${flo(c.v, 2)}$。間に、整数は無い。`, doneGoal: 'たしかめられた！' });
    }
    seen.add('a').add('b');
    const lo = ns[0],
      hi = ns[ns.length - 1];
    const show = ns.length <= 9 ? ns.map((x) => nMx(x)).join('"、"') : `${nMx(lo)}"、"${nMx(lo + 1)}"、…、"${nMx(hi)}`;
    b.add(ctr(show), {
      label: '間の整数を書き出す',
      goal: '間にある整数を、左から順に書く',
      desc: `${spanTx(lo, hi)}。${lo <= 0 && hi >= 0 ? '$0$ も整数' : `ぜんぶで $${ns.length}$ 個`}`,
      fig: F(3),
      fresh: true,
      why: why('どこまでが「間」なの？', `$${a.s}$ より右で、$${c.s}$ より左。両はしの数そのものは、入らない。`, [{ fig: F(3), note: 'みどりの点が、間にある整数' }], lo <= 0 && hi >= 0 ? '$0$ をわすれないように。0 も整数だよ。' : '√の中の数と、√の値を、取りちがえないように。'),
      quiz: choose('間にある整数は？', spanTx(lo, hi), [
        [spanTx(lo - 1, hi), `$${nMx(lo - 1)}$ は、$${a.s}$ より大きいかな`],
        [spanTx(lo, hi + 1), `$${nMx(hi + 1)}$ は、$${c.s}$ より小さいかな`],
        lo < 0 && hi > 0 ? [spanTx(1, hi), '整数には、0 や負の数も入るよ'] : null,
      ]),
    });
    return b.done({ answer: `${wrapMx(show)}（$${ns.length}$ 個）`, check: `およその値は $${flo(a.v, 2)}$ と $${flo(c.v, 2)}$。間の整数は、${listTx(ns, 8)}。`, doneGoal: '間の整数が、ぜんぶ見つかった！' });
  },
};

/* ---- low ---- */

interface LowP {
  a: Real;
  o: 'lt' | 'le' | 'max';
  m: number;
}
export const low: Part<LowP> = {
  kind: {
    k: 'low',
    name: '√より小さい自然数',
    group: '大小',
    sub: '√6 より小さい自然数',
    form: '{0} {a} は？',
    f: [{ name: '数', keys: ['root', 'frac'], ops: '.', size: 'm' }],
    o: [
      {
        name: '求めるもの',
        items: [
          { v: 'lt', t: 'より小さい自然数' },
          { v: 'le', t: '以下の自然数' },
          { v: 'max', t: 'より小さい、最大の整数' },
        ],
      },
    ],
    ex: [vals('low', ['√6'], ['lt']), vals('low', ['√{40}'], ['max']), vals('low', ['2√7'], ['lt']), vals('low', ['√{16}'], ['le'])],
  },
  make: (t) => {
    const n = until(() => {
      const x = t.ri(3, 90);
      return isInt(x) ? null : x;
    });
    return n > 40 || t.chance(0.3) ? vals('low', [`√{${n}}`], ['max']) : vals('low', [`√{${n}}`], [t.pick(['lt', 'lt', 'le'])]);
  },
  read(v) {
    const a = readReal(v.f[0], '数');
    const o = rOpt(v, 0, ['lt', 'le', 'max']);
    if (a.sg <= 0) throw new UserError('0 より大きい数を入れてください（負の数より小さい自然数はありません）');
    if (a.v > 40) throw new UserError('40 以下の数にしてください');
    const e = a.q && a.q.d === 1;
    return { a, o, m: e && o !== 'le' ? Math.round(a.v) - 1 : Math.floor(a.v + 1e-9) };
  },
  text: (p) => `${plain(p.a.s)} ${LOWT[p.o]}`,
  ask: (p) => ({ text: `$${p.a.s}$ ${LOWT[p.o]}を${p.o === 'max' ? '' : '、ぜんぶ'}求める。` }),
  start: (p) => `$${p.a.s}$ の場所を調べる`,
  solve({ a, o, m }) {
    const b = steps();
    const S = sqN(a),
      e = !!a.q && a.q.d === 1,
      lo = Math.floor(a.v + 1e-9);
    const ns = o === 'max' ? (m >= 0 ? [m] : []) : range(1, m);
    const mk: Mark = { id: 'a', v: a.v, t: a.s, pen: 'a', hollow: o !== 'le' };
    const F = (st: 0 | 1 | 2): ReturnType<typeof intsFig> => intsFig(st ? [mk] : [], { from: 0, keep: [a.v], ...(st ? {} : { ask: `${a.s}" は、どこ？"` }), ...(st ? { band: [0, a.v] as [number, number] } : {}), ints: st === 2 ? ns : [], alt: st ? `数直線の上の ${plain(a.s)}` : '整数の目もりだけの数直線' });
    b.start(ctr(`${o === 'max' ? '"整数"' : '"自然数"'}${o === 'le' ? '≦' : '<'}#a{${a.s}}`), { label: '問題', desc: `$${a.s}$ が、数直線のどこにあるかを調べよう`, goal: `$${a.s}$ の場所を調べる`, fig: F(0) });
    if (e)
      b.add(ctr(a.root ? `${a.s}=${lo}` : `${lo}`), {
        label: '√をはずす',
        goal: `$${a.s}$ を、√を使わない数にする`,
        desc: `$${lo}^2=${lo * lo}$ だから、ちょうど $${lo}$`,
        fig: F(1),
        why: why('√がはずれるのは、いつ？', '√の中が2乗の数（1、4、9、16…）のとき。', [{ lines: ctr(`${lo}×${lo}=${lo * lo}`) }]),
        quiz: choose(`$${a.s}$ は、いくつ？`, `$${lo}$`, [[`$${lo * 2}$`, '2乗すると、いくつになるかな'], [`$±${lo}$`, '√ が表すのは、正のほうだけだよ']]),
      });
    else {
      b.group({
        label: '整数ではさむ',
        goal: `$${a.s}$ が、どの整数の間にあるかを調べる`,
        desc: `$${lo}^2=${lo * lo}$、$${lo + 1}^2=${(lo + 1) ** 2}$。$${S}$ は、その間`,
        quiz: choose(`$${a.s}$ は、どの整数の間？`, `$${lo}$ と $${lo + 1}$ の間`, [
          [`$${lo + 1}$ と $${lo + 2}$ の間`, `$${lo + 1}^2$ と $${S}$ をくらべよう`],
          lo > 0 ? [`$${lo - 1}$ と $${lo}$ の間`, `$${lo}^2$ と $${S}$ をくらべよう`] : null,
          a.sq!.d === 1 ? between(a.v, a.sq!.n - 1, a.sq!.n + 1, `$${S}$ は、$${a.s}$ を2乗した数だよ`) : null,
        ]),
      });
      b.step(ctr(`${lo}^2<${S}<${lo + 1}^2`), { label: '2乗の数ではさむ', desc: `$(${a.s})^2=${S}$。$${lo * lo}$ と $${(lo + 1) ** 2}$ の間にある` });
      b.step(ctr(`${lo}<#a{${a.s}}<${lo + 1}`), { label: '√の場所が分かる', desc: `だから、$${a.s}$ は $${lo}$ と $${lo + 1}$ の間`, fig: F(1), why: whyBracket(a, lo) });
    }
    const big = finite(a.sq!) ? Math.ceil(qnum(a.sq!)) - 1 : 5;
    const ans = ns.length ? (ns.length <= 9 ? ns.join('"、"') : `1"、"2"、…、"${m}`) : '';
    b.add(ns.length ? ctr(ans) : ctr(`"自然数は無い"`), {
      label: o === 'max' ? '最大の整数を答える' : '自然数を書き出す',
      goal: o === 'max' ? 'すぐ左にある整数を答える' : '1 から順に、あてはまる自然数を書く',
      desc: !ns.length ? '自然数は 1 から始まる。1 より小さい自然数は無い' : o === 'max' ? `$${a.s}$ のすぐ左にある整数は $${m}$` : `$${m}$ までが、あてはまる${e ? (o === 'le' ? `。「以下」だから、$${lo}$ もふくむ` : `。「より小さい」だから、$${lo}$ はふくまない`) : ''}`,
      fig: F(2),
      fresh: true,
      why: why(`なぜ、$${S}$ より小さい数ではないの？`, `くらべるのは、√の中の $${S}$ ではなく、$${a.s}$ **という数の大きさ**。`, [{ fig: F(2), note: `$${a.s}$ は約 $${flo(a.v, 2)}$` }, { lines: ns.length ? [ctr(`${m}=√{${m * m}}${e && o === 'le' ? '=' : '<'}${a.s}`), ctr(`${m + 1}=√{${(m + 1) ** 2}}${e && o !== 'le' ? '=' : '>'}${a.s}`)] : [ctr(`1>${a.s}`)] }], `$${S}$ は、2乗した数。そのまま答えに使わないように。`),
      quiz: ns.length
        ? choose(o === 'max' ? 'いちばん大きい整数は？' : 'あてはまる自然数は？', o === 'max' ? `$${m}$` : m === 1 ? '$1$ だけ' : `$1$ から $${m}$ まで`, [
            [o === 'max' ? `$${m + 1}$` : `$1$ から $${m + 1}$ まで`, `$${m + 1}$ は、$${a.s}$ より${o === 'le' ? '大きく' : '小さく'}${o === 'le' ? 'ないかな' : 'なるかな'}`],
            big > m + 1 ? [o === 'max' ? `$${big}$` : `$1$ から $${big}$ まで`, `$${S}$ は2乗した数。$${a.s}$ の大きさで考えよう`] : null,
            o !== 'max' ? [`$0$ から $${m}$ まで`, '自然数は、1 から始まるよ'] : m > 0 ? [`$${m - 1}$`, 'もっと大きい整数で、あてはまるものがあるよ'] : null,
          ])
        : choose('あてはまる自然数は？', '1つも無い', [['$1$', `1 は、$${a.s}$ より小さいかな`], ['$0$', '0 は、自然数に入らないよ']]),
    });
    return b.done({ answer: ns.length ? wrapMx(ans) : 'あてはまる自然数は無い', check: `${a.s === flo(a.v, 2) ? '' : `$${a.s}${e ? '=' : '≒'}${flo(a.v, 2)}$。`}${ns.length ? (o === 'le' ? `$${m}$ は「以下」に入り、$${m + 1}$ は入らない。` : `$${m}$ はこれより小さく、$${m + 1}$ は${e ? 'これと同じだから入らない' : 'これより大きい'}。`) : `いちばん小さい自然数の $1$ も、${e ? '「より小さい」には入らない' : 'これより大きい'}。`}`, doneGoal: '見つかった！' });
  },
};
const LOWT = { lt: 'より小さい自然数', le: '以下の自然数', max: 'より小さい、最大の整数' } as const;
