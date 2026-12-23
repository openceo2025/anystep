/* 積の等式から比へ：3A＝4B のとき、A：B は？
 * 比例式の性質（外側の積＝内側の積）を、逆向きに使う。3A は「A が3つ」、4B は「B が4つ」。
 * 同じ長さの2本の帯を、A で3つ、B で4つに区切ると、A のほうが長いことが目で見える。 */
import { Q, gcd, lcm, qdiv, qmul, type Rat } from '../../core/rational.ts';
import type { Scene } from '../../figure/scene.ts';
import { bars, sheet } from '../../figure/story.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { nodesStr, vals } from '../../kit/vals.ts';
import { plain } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { rPart, simplest, toIntBy, type Word } from './base.ts';
import { chips, products } from './figs.ts';
import { ratioVal } from './prop.ts';

interface InvP {
  a: Rat;
  b: Rat;
  /** 小数で書くか（分数で打ったら、分数のまま） */
  dec: boolean;
}
/** 「3A」。係数の 1 は書かない */
const term = (q: Rat, v: string, dec: boolean): string => (q.n === q.d ? v : `${nMx(q, dec)}${v}`);
const lineOf = (p: InvP): string => `#a{${term(p.a, 'A', p.dec)}}=#b{${term(p.b, 'B', p.dec)}}`;

/** 同じ長さの2本の帯。整数なら、A が a 個・B が b 個にならぶ */
function sameLen(p: InvP): Scene {
  const row = (q: Rat, v: 'A' | 'B'): { parts: { n: number; v: string; pen: 'a' | 'b'; id: string }[] } => {
    const pen = v === 'A' ? 'a' : 'b';
    if (q.d !== 1 || q.n > 12) return { parts: [{ n: 1, v: term(q, v, p.dec), pen, id: `${v}0` }] };
    return { parts: Array.from({ length: q.n }, (_, i) => ({ n: 1 / q.n, v, pen, id: `${v}${i}` })) };
  };
  const B = bars('i', [row(p.a, 'A'), row(p.b, 'B')], { max: 1, h: 34, gap: 14, y: 16 });
  return sheet(`同じ長さの2本の帯。上は ${plain(term(p.a, 'A', p.dec))}、下は ${plain(term(p.b, 'B', p.dec))}`, [() => B], { min: 124 });
}
const val = (s: string): number => ratioVal(s.replace(/A:B=/, ''));

export const invW: Word<InvP> = {
  kind: {
    k: 'inv',
    name: '積の等式から比へ',
    group: '比が変わる・つなぐ問題',
    sub: '3A＝4B のとき、A：B は？',
    form: '{0} A = {1} B のとき、\nA : B は？',
    f: ['A の係数', 'B の係数'].map((name) => ({ name, keys: ['frac'], ops: '/.', size: 's' as const })),
    ex: [vals('inv', [3, 4]), vals('inv', [6, 4]), vals('inv', ['[1/2]', '[1/3]'])],
  },
  make: (t) =>
    until(() => {
      if (t.chance(0.35)) {
        const [p, q] = t.sample([2, 3, 4, 5, 6], 2);
        const [c, d] = [t.ri(1, p - 1), t.ri(1, q - 1)];
        return gcd(c, p) > 1 || gcd(d, q) > 1 || c * q === d * p ? null : vals('inv', [`[${c}/${p}]`, `[${d}/${q}]`]);
      }
      const [a, b] = t.sample([2, 3, 4, 5, 6, 7, 8, 9], 2);
      return vals('inv', [a, b]);
    }),
  read: (v) => ({ a: rPart(v.f[0], 'A の係数'), b: rPart(v.f[1], 'B の係数'), dec: !v.f.some((f) => nodesStr(f).includes('[')) }),
  text: (p) => `${plain(term(p.a, 'A', p.dec))}＝${plain(term(p.b, 'B', p.dec))} のときの A：B`,
  ask: (p) => ({ text: '次の等式が成り立つとき、$A:B$ を、いちばん簡単な整数の比で表そう', lines: [ctr(`${term(p.a, 'A', p.dec)}=${term(p.b, 'B', p.dec)}`)] }),
  start: () => 'A：B を求める',
  fig: true,
  solve(p0) {
    const b = steps();
    b.start(ctr(lineOf(p0)), { label: '問題の等式', goal: 'A：B を求める', desc: `上の帯が $${term(p0.a, 'A', p0.dec)}$、下の帯が $${term(p0.b, 'B', p0.dec)}$。2本は同じ長さ`, fig: sameLen(p0) });
    const k = toIntBy([p0.a, p0.b], !p0.dec);
    const p: InvP = { a: qmul(p0.a, Q(k)), b: qmul(p0.b, Q(k)), dec: true };
    if (k > 1) {
      const [ta, tb] = [term(p0.a, 'A', p0.dec), term(p0.b, 'B', p0.dec)];
      b.add(ctr(lineOf(p)), {
        label: `両辺を${k}倍`,
        goal: p0.dec ? '小数をなくして、整数の係数にする' : '分母をはらって、整数の係数にする',
        desc: `$${ta}×${k}=${term(p.a, 'A', true)}$、$${tb}×${k}=${term(p.b, 'B', true)}$`,
        badge: `×${k}`,
        fig: sameLen(p),
        quiz: choose('両辺に、何をかける？', `$${k}$`, [
          !p0.dec && p0.a.d !== k && p0.a.d > 1 && [`$${p0.a.d}$`, `$${tb}$ の分母が、まだ残るよ`],
          !p0.dec && p0.b.d !== k && p0.b.d > 1 && [`$${p0.b.d}$`, `$${ta}$ の分母が、まだ残るよ`],
          !p0.dec && lcm(p0.a.d, p0.b.d) !== p0.a.d + p0.b.d && [`$${p0.a.d + p0.b.d}$`, '分母をたすのではないよ。どちらの分母でもわり切れる数は？'],
          p0.dec && [`$${k * 10}$`, '小数点以下の数は、いくつならんでいるかな'],
          p0.dec && k !== 10 && ['$10$', 'まだ小数が残るよ'],
          p0.dec && ['$2$', '小数がなくなるか、たしかめよう'],
        ]),
        why: why(`なぜ両辺に ${k} をかけていいの？`, '等しいもの（$A=B$）に同じ数をかけても、**等しいまま**（$A×C=B×C$）。', [{ lines: ctr(lineOf(p0)) }, { lines: ctr(lineOf(p)), note: `両辺に $${k}$ をかけると、係数が整数になる` }], '左辺だけ、右辺だけにかけてはいけないよ。'),
      });
    }
    const [a, c] = [p.a.n, p.b.n];
    const vs = ['A', 'B', `${c}`, `${a}`];
    b.group({
      label: '比例式にもどす',
      goal: '比例式の性質を、逆向きに使う',
      desc: `$${a}$ は $A$ の相手だから外側、$${c}$ は $B$ の相手だから内側`,
      quiz: choose('$A:B$ は、どの比と等しい？', `$A:B=${c}:${a}$`, [
        [`$A:B=${a}:${c}$`, `外側どうしをかけると $A×${c}$ になるよ。$A×${a}$ になる置き方は？`],
        c !== 1 && [`$A:B=1:${c}$`, `$A$ の係数 $${a}$ が、どこにもないよ`],
        a !== 1 && [`$A:B=${a}:1$`, `$B$ の係数 $${c}$ が、どこにもないよ`],
        [`$A:B=${a + c}:${a}$`, '係数をたすのではないよ。外側の積と、内側の積を見よう'],
      ], undefined, (x, y) => val(x) === val(y)),
    });
    b.step(eq(`#d{A}×#d{${a}}`, `#c{B}×#c{${c}}`), { label: '2つの積とみる', desc: `$${term(p.a, 'A', true)}$ は $A×${a}$、$${term(p.b, 'B', true)}$ は $B×${c}$ のこと`, fresh: true, fig: products(vs, [0, 3, 1, 2]) });
    const long = a === c ? null : a < c ? 'A' : 'B';
    b.step(ctr(`#d{A}:#c{B}=#c{${c}}:#d{${a}}`), {
      label: '外側と内側に置く',
      desc: `#d{外側}に $A$ と $${a}$、#c{内側}に $B$ と $${c}$ を置く`,
      fresh: true,
      fig: chips(vs, { pair: true }),
      why: why('係数の順が、逆になるのは、なぜ？', long ? `同じ長さを、$A$ では $${a}$ 個、$B$ では $${c}$ 個でうめている。**少ない個数でうまるほうが、1つが長い**。` : '同じ長さを、同じ個数でうめている。だから、$A$ と $B$ は同じ長さ。', [{ fig: sameLen(p), note: long ? `1つの長さは、$${long}$ のほうが長い` : '1つの長さは、どちらも同じ' }, { lines: ctr(`A:B=${c}:${a}`), note: long ? `だから、比の数も $${long}$ のほうが大きい` : '比の数も、同じになる' }], long ? `$A:B=${a}:${c}$ とすると、長いほうと短いほうが、逆になってしまう。` : undefined),
    });
    const [ea, eb] = simplest([p.b, p.a]);
    const g = gcd(a, c);
    if (g > 1)
      b.add(ctr(`#a{A}:#b{B}=${ea}:${eb}`), {
        label: `両方を ${g} でわる`,
        goal: 'いちばん簡単な整数の比にする',
        desc: `$${c}$ と $${a}$ の最大公約数 $${g}$ で、両方をわる`,
        fig: sameLen(p),
        quiz: choose(`$${c}:${a}$ を、いちばん簡単にすると？`, `$${ea}:${eb}$`, [
          [`$${eb}:${ea}$`, '比は、順番も大切。前の数は前のままにしよう'],
          [`$${ea}:${a}$`, '片方だけでなく、両方を同じ数でわろう'],
          [`$${c}:${eb}$`, '片方だけでなく、両方を同じ数でわろう'],
        ], undefined, (x, y) => val(x) === val(y)),
        why: why('同じ数でわっても、いいの？', '比は、前の数と後ろの数を**同じ数でわっても**、変わらない。', [{ lines: eq(`[${c}/${a}]`, `[${c}÷${g}/${a}÷${g}]`), note: '比の値は、分数と同じ。約分しても、大きさは変わらない' }]),
      });
    /* A、B に比の数を入れて、もとの等式が成り立つかを見る */
    const f = (q: Rat, n: number): string => `${nMx(q, p0.dec)}×${n}=${nMx(qmul(q, Q(n)), p0.dec)}`;
    const same = qdiv(qmul(p0.a, Q(ea)), qmul(p0.b, Q(eb)));
    if (same.n !== same.d) throw new Error('inv: 合わない');
    return b.done({ answer: `$A:B=${ea}:${eb}$`, check: `$A=${ea}$、$B=${eb}$ を入れると、左辺は $${f(p0.a, ea)}$、右辺は $${f(p0.b, eb)}$。ちゃんと等しい！`, doneGoal: 'A：B が求められた！' });
  },
};
