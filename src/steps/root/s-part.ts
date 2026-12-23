/* √ の整数部分と小数部分（part）。小数部分は「もとの数 − 整数部分」。それを使った式の値も求める。 */
import { UserError } from '../../core/step.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { finalMx, RootCalc, sameRoot } from '../../kit/roots.ts';
import { until } from '../../kit/rng.ts';
import { nodesStr, rExpr, rOpt, vals } from '../../kit/vals.ts';
import { plain } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { toRad } from '../../math/radical.ts';
import { partFig } from './figs2.ts';
import { between, flo, type Part } from './part.ts';
import { whyBracket } from './s-btw.ts';

const TO = ['ab', 'prod', 'sqb', 'sum', 'nice'] as const;
type To = (typeof TO)[number];
/** 求める式（a 整数部分、b 小数部分） */
const EXPR: Record<Exclude<To, 'ab'>, string> = { prod: 'ab', sqb: 'b^2', sum: 'a^2+b^2', nice: 'b^2+2ab' };
interface PartP {
  /** 打った数 */
  s: string;
  /** m ± c√n */
  m: number;
  c: number;
  sg: 1 | -1;
  n: number;
  to: To;
  v: number;
  int: number;
}
export const part: Part<PartP> = {
  kind: {
    k: 'part',
    name: '整数部分と小数部分',
    group: '√の応用',
    sub: '√7 の小数部分は √7−2',
    form: '{0} の整数部分を a、小数部分を b\nとするとき、{a} は？',
    f: [{ name: '数', keys: ['root'], ops: '+-', size: 'm' }],
    o: [{ name: '求めるもの', items: [{ v: 'ab', t: 'a と b' }, { v: 'prod', t: 'ab' }, { v: 'sqb', t: 'bの2乗' }, { v: 'sum', t: 'aの2乗＋bの2乗' }, { v: 'nice', t: 'bの2乗＋2ab' }] }],
    ex: [vals('part', ['√7'], ['ab']), vals('part', ['√{10}'], ['prod']), vals('part', ['3+√2'], ['ab']), vals('part', ['2√5'], ['ab']), vals('part', ['√{13}'], ['nice']), vals('part', ['4-√3'], ['ab'])],
  },
  make(t) {
    const n = until(() => {
      const x = t.ri(2, 60);
      return Number.isInteger(Math.sqrt(x)) || [4, 9, 25].some((s) => x % s === 0) ? null : x;
    });
    const r = t.rng();
    if (r < 0.42) return vals('part', [`√{${n}}`], ['ab']);
    if (r < 0.56) return vals('part', [`${t.ri(1, 5)}+√{${n > 30 ? 7 : n}}`], ['ab']);
    if (r < 0.66) return vals('part', [`${t.ri(2, 3)}√{${t.pick([2, 3, 5, 6, 7])}}`], ['ab']);
    return vals('part', [`√{${n > 40 ? 11 : n}}`], [t.pick(['prod', 'sqb', 'sum', 'nice'])]);
  },
  read(v) {
    const s = nodesStr(v.f[0]);
    if (!v.f[0].length) throw new UserError('数が空です');
    const r = toRad(rExpr(v.f[0], '数', { root: true }));
    const roots = r.filter((x) => x.n > 1),
      ints = r.filter((x) => x.n === 1);
    if (roots.length !== 1) throw new UserError(roots.length ? '√は、1つだけにしてください（3＋√2 など）' : '√がはずれて、整数や分数になります。√7 のような、√がはずれない数を入れてください');
    const { c, n } = roots[0],
      m = ints[0]?.c ?? { n: 0, d: 1 };
    if (c.d !== 1 || m.d !== 1) throw new UserError('分数は使えません。√7、2√5、3＋√2 のような数を入れてください');
    if (Math.abs(c.n) > 30 || n > 2000 || Math.abs(m.n) > 100) throw new UserError('数が大きすぎます。もう少し小さい数にしてください');
    const val = m.n + c.n * Math.sqrt(n);
    if (val <= 0) throw new UserError('0 より大きい数にしてください');
    if (val > 200) throw new UserError('数が大きすぎます。200 以下になるようにしてください');
    if (!/^(\d+[+-])?\d*√\{\d+\}([+-]\d+)?$/.test(s)) throw new UserError('√7、2√5、3＋√2、4−√3 のような形で入れてください');
    const to = rOpt(v, 0, TO);
    return { s, m: m.n, c: Math.abs(c.n), sg: c.n > 0 ? 1 : -1, n, to, v: val, int: Math.floor(val) };
  },
  text: (p) => `${plain(p.s)} の整数部分と小数部分${p.to === 'ab' ? '' : `、${{ prod: 'ab', sqb: 'bの2乗', sum: 'aの2乗+bの2乗'.replace('+', '＋'), nice: 'bの2乗＋2ab' }[p.to]} の値`}`,
  ask: (p) => ({ text: `$${p.s}$ の整数部分を $a$、小数部分を $b$ とするとき、${p.to === 'ab' ? '$a$ と $b$ を求める' : `$${EXPR[p.to]}$ の値を求める`}。` }),
  start: (p) => `$${p.s}$ が、どの整数の間にあるかを調べる`,
  solve(p) {
    const b = steps();
    const { m, c, sg, n, int } = p;
    /* 打った √ が √12 のような形でも、打ったまま使う */
    const raw = /(\d*)√\{(\d+)\}/.exec(p.s)!;
    const c0 = Number(raw[1] || 1),
      n0 = Number(raw[2]),
      S = c0 === 1 ? `√{${n0}}` : `${c0}√{${n0}}`;
    const N = c * c * n,
      lo = Math.floor(Math.sqrt(N)),
      r = m - int;
    const plainRoot = m === 0 && sg > 0;
    const B = sg > 0 ? `${S}${r < 0 ? `-${-r}` : r > 0 ? `+${r}` : ''}` : `${r}-${S}`;
    const T = p.s;
    const F = (st: 0 | 1 | 2, near = false, hide = false): ReturnType<typeof partFig> => partFig({ v: p.v, t: T, int, st, fracT: B, near, hide, alt: hide ? '整数の目もりだけの数直線' : `数直線の上の ${plain(T)}${st ? `。整数部分は ${int}` : ''}` });
    b.start(ctr(`${T}=a+b`), { label: '整数部分と小数部分', desc: `$${T}$ を、整数の部分 $a$ と、1 より小さい残りの部分 $b$ に分ける`, goal: `$${T}$ が、どの整数の間にあるかを調べる`, fig: F(0, false, true) });
    b.group({
      label: '整数ではさむ',
      goal: `$${T}$ が、どの整数の間にあるかを調べる`,
      desc: `$${T}$ は、$${int}$ と $${int + 1}$ の間`,
      quiz: choose(`$${S}$ は、どの整数の間？`, `$${lo}$ と $${lo + 1}$ の間`, [
        [`$${lo + 1}$ と $${lo + 2}$ の間`, `$${lo + 1}^2=${(lo + 1) ** 2}$ と、$${N}$ をくらべよう`],
        lo > 1 ? [`$${lo - 1}$ と $${lo}$ の間`, `$${lo}^2=${lo * lo}$ と、$${N}$ をくらべよう`] : null,
        c0 > 1 ? [`$${Math.floor(Math.sqrt(n0))}$ と $${Math.floor(Math.sqrt(n0)) + 1}$ の間`, `それは $√{${n0}}$ の場所。$${c0}$ 倍することを、わすれていないかな`] : between(Math.sqrt(N), N - 1, N + 1, `$${N}$ は、$${S}$ を2乗した数だよ`),
      ]),
    });
    if (c0 > 1) b.step(ctr(`(${S})^2=${c0}^2×${n0}=${N}`), { label: '2乗する', desc: `√の外の数も、いっしょに2乗する。$${S}=√{${N}}$ と同じ大きさ`, fresh: true, why: why(`なぜ、$√{${n0}}$ の場所を ${c0}倍しないの？`, `$√{${n0}}$ が $${Math.floor(Math.sqrt(n0))}$ と $${Math.floor(Math.sqrt(n0)) + 1}$ の間、だけだと、${c0}倍したとき、広がりすぎて1つに決まらない。`, [{ lines: [ctr(`${Math.floor(Math.sqrt(n0))}<√{${n0}}<${Math.floor(Math.sqrt(n0)) + 1}`), ctr(`${Math.floor(Math.sqrt(n0)) * c0}<${S}<${(Math.floor(Math.sqrt(n0)) + 1) * c0}`)], note: '間が広くて、どの整数の間か分からない' }]) });
    b.step(ctr(`${lo}^2<${N}<${lo + 1}^2`), { label: '2乗の数ではさむ', desc: `$${lo}^2=${lo * lo}$、$${lo + 1}^2=${(lo + 1) ** 2}$。$${N}$ は、その間`, fresh: true, ...(plainRoot ? { fig: F(0, true, true) } : {}) });
    b.step(ctr(`${lo}<${S}<${lo + 1}`), { label: '√の場所が分かる', desc: `だから、$${S}$ は $${lo}$ と $${lo + 1}$ の間`, ...(plainRoot ? { fig: F(0, true) } : {}), why: whyBracket({ s: S, sg: 1, sq: { n: N, d: 1 }, v: Math.sqrt(N), root: true, c: { n: c0, d: 1 }, in: { n: n0, d: 1 }, q: null, dec: false }, lo) });
    if (!plainRoot) {
      if (sg < 0) b.step(ctr(`-${lo + 1}<-${S}<${lo === 0 ? '0' : `-${lo}`}`), { label: '符号を変える', desc: '$-$ をつけると、大小が逆になる', fresh: true });
      b.step(ctr(`${int}<${T}<${int + 1}`), { label: `${m > 0 ? `${m}をたす` : `${-m}をひく`}`, desc: `どこにも $${Math.abs(m)}$ を${m > 0 ? 'たす' : 'ひく'}`, fresh: true, fig: F(0, true) });
    }
    b.add(eq('#a{a}', `#a{${int}}`), {
      label: '整数部分を決める',
      goal: 'すぐ左にある整数を読む',
      desc: `$${int}$ より大きく、$${int + 1}$ より小さいから、整数部分は $${int}$`,
      fresh: true,
      fig: F(1),
      quiz: choose('整数部分 a は？', `$${int}$`, [[`$${int + 1}$`, '四捨五入ではないよ。こえない整数のうち、いちばん大きいもの'], !plainRoot && lo !== int ? [`$${lo}$`, `それは $${S}$ の整数部分だよ`] : null, [`$${n0 === int ? n0 + 2 : n0}$`, '√の中の数ではなく、数の大きさを見よう']]),
      why: why('整数部分って、なに？', '小数で表したときの、**小数点より左**の部分。', [{ lines: ctr(`${T}=#a{${int}}#b{${flo(p.v - int, 9).slice(1, 6)}…}`) }]),
    });
    b.add(eq('#b{b}', `#b{${B}}`), {
      label: '小数部分を式で表す',
      goal: 'もとの数から、整数部分をひく',
      desc: `小数部分 ＝ もとの数 − 整数部分${sg < 0 || m !== 0 ? `。$${T}-${int}=${B}$` : ''}`,
      fresh: true,
      fig: F(2),
      quiz: choose('小数部分 b は？', `$${B}$`, [
        [`$${flo(Math.floor((p.v - int) * 100) / 100, 2)}$`, '小数で書くと、とちゅうで切れてしまう。ちょうどの形で書こう'],
        [`$${sg > 0 ? `${S}${r - 1 < 0 ? `-${1 - r}` : `+${r - 1}`}` : `${r - 1}-${S}`}$`, 'この数は、負の数にならないかな。小数部分は 0 以上 1 未満'],
        [`$${int}-${sg > 0 && plainRoot ? S : `(${T})`}$`, 'ひく順番が、逆になっていないかな'],
      ]),
      why: why('なぜ、小数で書かないの？', `小数にすると終わりがないから、**ちょうどの値**は書けない。$${B}$ なら、ちょうどの値。`, [{ fig: F(2), note: '青が整数部分、だいだいが小数部分。合わせると、もとの長さ' }, { lines: [ctr(`${B}=${flo(p.v - int, 6)}…`.replace(/=(0\.\d{5})\d…/, '=$1…'))] }], `$${flo(Math.floor((p.v - int) * 10) / 10, 1)}$ と書くと、およその値になってしまうよ。`),
    });
    const check = `$${T}≒${flo(p.v, 3)}$ だから、整数部分は $${int}$、小数部分は約 $${flo(p.v - int, 3)}$。$0$ 以上 $1$ 未満になっている！`;
    if (p.to === 'ab') return b.done({ answer: `$a=${int}$、$b=${B}$`, check, doneGoal: '2つの部分に、分けられた！' });
    const to = p.to,
      L = EXPR[to];
    const src = to === 'prod' ? `${int}×(${B})` : to === 'sqb' ? `(${B})^2` : to === 'sum' ? `${int}^2+(${B})^2` : `(${B})×(${addInt(sg > 0 ? `${S}` : '', r + 2 * int, sg, S)})`;
    const ans = finalMx(src);
    const real = to === 'prod' ? int * (p.v - int) : to === 'sqb' ? (p.v - int) ** 2 : to === 'sum' ? int ** 2 + (p.v - int) ** 2 : (p.v - int) ** 2 + 2 * int * (p.v - int);
    if (to === 'nice')
      b.add(eq(L, 'b(b+2a)'), {
        label: 'くふうして変形する',
        goal: '代入する前に、式をかんたんな形にする',
        desc: '共通な $b$ でくくると、√の計算がらくになる',
        fresh: true,
        why: why('なぜ、先に変形するの？', `$b+2a$ は、$${B}$ に $${2 * int}$ をたすだけ。かけ算が、和と差の積の形になる。`, [{ lines: [ctr('(x-y)(x+y)=x^2-y^2')] }]),
        quiz: choose('$b^2+2ab$ を因数分解すると？', '$b(b+2a)$', [['$b(b+2)$', 'うしろの項を $b$ でわると、何が残るかな'], ['$(b+a)^2$', '展開すると、$a^2$ がよぶんに出てくるよ'], ['$2b(b+a)$', '展開して、もとの式にもどるか、たしかめよう']]),
      });
    b.group({
      label: '代入して計算する',
      goal: 'a と b の値を入れて、計算する',
      desc: `$${L}=${ans}$`,
      quiz: choose(`$${L}$ の値は？`, `$${ans}$`, wrongVal(p, B, ans), undefined, (x, y) => sameRoot(x.replace(/\$/g, ''), y.replace(/\$/g, ''))),
    });
    const calcR = new RootCalc(b, src, { line: (x) => eq(L, x), fold: true });
    b.step(calcR.line(true), { label: '代入する', desc: to === 'nice' ? `$b=${B}$、$b+2a=${addInt(sg > 0 ? S : '', r + 2 * int, sg, S)}$ を、かっこをつけて入れる` : `$b$ は、かっこをつけて入れる`, fresh: true, why: why('なぜ、かっこをつけるの？', `$b$ は $${B}$ という**ひとまとまり**の数。かっこが無いと、一部にしか計算がかからない。`, [{ lines: ctr(`${L}→${src}`) }]) });
    calcR.run();
    return b.done({ answer: `$${ans}$`, check: `$b≒${flo(p.v - int, 3)}$ として計算すると、約 $${flo(real, 2)}$。答えの $${ans}$ も、約 $${flo(real, 2)}$！`, doneGoal: '式の値が、求められた！' });
  },
};
/** √7 + 2 の形（整数 k をたしたもの） */
const addInt = (s: string, k: number, sg: number, S: string): string => (sg > 0 ? `${s}${k > 0 ? `+${k}` : k < 0 ? `-${-k}` : ''}` : `${k}-${S}`);
/** 式の値の、よくあるまちがい */
function wrongVal(p: PartP, B: string, ans: string): ([string, string] | null)[] {
  const { int, to } = p;
  const m = /^(.*?√\{\d+\})([+-]\d+)$/.exec(B);
  const k = m ? Number(m[2]) : 0,
    S = m?.[1] ?? '';
  const N = p.c * p.c * p.n;
  if (!m) return [[`$${nMx(p.int)}$`, '小数部分も、式に入れよう'], [`$${N}$`, '√が消えるかどうかを、たしかめよう']];
  if (to === 'prod') return [[`$${finalMx(`${int}×${S}${m[2]}`)}$`, 'かっこの中の、どちらの項にもかけよう'], [`$${finalMx(`${int}×${S}+${Math.abs(int * k)}`)}$`, 'かっこの中の符号に気をつけよう'], [`$${finalMx(`${S}${int + k ? (int + k > 0 ? `+${int + k}` : `${int + k}`) : ''}`)}$`, 'たし算ではなく、かけ算だよ']];
  if (to === 'sqb') return [[`$${N + k * k}$`, '真ん中の項（2 × 1つめ × 2つめ）を、わすれていないかな'], [`$${N - k * k}$`, '2乗の公式を、思い出そう'], [`$${finalMx(`${N + k * k}+${2 * Math.abs(k)}×${S}`)}$`, '真ん中の項の符号は、どうなるかな']];
  if (to === 'sum') return [[`$${N + k * k + int * int}$`, '$b^2$ の真ん中の項を、わすれていないかな'], [`$${N}$`, '$(a+b)^2$ とは、ちがう式だよ'], [`$${finalMx(`${N + k * k}-${2 * Math.abs(k)}×${S}`)}$`, '$a^2$ を、たしわすれていないかな']];
  return [[`$${N}$`, '和と差の積は、2乗の差になるよ'], [`$${N + int * int}$`, '符号を、もう一度見直そう'], [`$${ans.includes('√') ? N - 1 : `${ans}+${S}`}$`, '√の項は、たすと消えるよ']];
}
