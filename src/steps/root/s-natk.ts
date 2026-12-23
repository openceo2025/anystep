/* √(45−3n) が整数（自然数）になる n：2乗の数をならべてから、n が自然数になるものだけをえらぶ。
 * √(20−n) とのちがいは、さいごに「3 でわりきれるか」を見るところ。 */
import { choose, steps, why } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { squaresFig } from './figs2.ts';
import { isqrt, listMx, listTx, wrapMx, type Part } from './part.ts';

interface P {
  k: number;
  c: number;
  zero: boolean;
}
/** k より小さい2乗の数（大きい順）。0 は「整数」のときだけ */
const squares = ({ k, zero }: P): number[] => {
  const out: number[] = [];
  for (let r = Math.ceil(Math.sqrt(k)) - 1; r >= (zero ? 0 : 1); r--) out.push(r * r);
  return out;
};
const hit = (p: P): number[] => squares(p).filter((v) => (p.k - v) % p.c === 0);

export const natk: Part<P> = {
  kind: {
    k: 'natk',
    name: 'n に数がつくとき',
    group: '√の応用',
    sub: '√(45−3n) が整数になる n',
    form: '√（ {0} − {1} n ）の値が\n{a} になる自然数 n は？',
    f: [
      { name: '前の数', ops: '', size: 's' },
      { name: 'n につく数', ops: '', size: 's' },
    ],
    o: [{ name: '数の種類', items: [{ v: 'n', t: '自然数' }, { v: 'z', t: '整数' }] }],
    ex: [vals('natk', [45, 3], ['z']), vals('natk', [50, 2], ['n']), vals('natk', [60, 5], ['z']), vals('natk', [11, 4], ['n'])],
    note: '「整数」は、0 もふくめて考える',
  },
  make: (t) =>
    until(() => {
      const p = { k: t.ri(18, 80), c: t.ri(2, 6), zero: t.chance(0.5) };
      const n = hit(p).length;
      return n >= 2 && n <= 5 && n < squares(p).length ? vals('natk', [p.k, p.c], [p.zero ? 'z' : 'n']) : null;
    }),
  read: (v) => ({ k: rInt(v.f[0], '前の数', { min: 2, max: 200 }), c: rInt(v.f[1], 'n につく数', { min: 1, max: 100 }), zero: rOpt(v, 0, ['n', 'z']) === 'z' }),
  text: (p) => `√(${p.k}−${p.c === 1 ? '' : p.c}n) が${p.zero ? '整数' : '自然数'}になる n`,
  ask: (p) => ({ text: `次の数が${p.zero ? '整数' : '自然数'}になるような自然数 $n$ を、ぜんぶ求める。`, lines: [ctr(`√{${inn(p)}}`)] }),
  start: () => '√の中が、2乗の数になればよい',
  solve(p) {
    const { k, c, zero } = p;
    const b = steps();
    const I = inn(p),
      T = c === 1 ? 'n' : `${c}n`,
      w = zero ? '整数' : '自然数';
    const vs = squares(p),
      ok = hit(p),
      ns = ok.map((v) => (k - v) / c),
      ng = vs.filter((v) => !ok.includes(v));
    /* 矢印を見せる数。k に近すぎると、矢印と字が重なるので、少しはなれたものを2つまで */
    const pk = ok.filter((v) => k - v > k * 0.18).slice(0, 2);
    const F = (o: { mark?: boolean; pick?: number[]; done?: number[] }): ReturnType<typeof squaresFig> => squaresFig(k, { to: k * 1.03, sign: -1, name: T, ...o, alt: `数直線の上の ${k} と、2乗の数` });
    b.start(ctr(`√{${I}}`), { label: '問題の式', desc: `√がはずれるのは、√の中が**2乗の数**のとき。$${I}$ が、どの2乗の数になるかを考える`, goal: '√の中が、2乗の数になればよい', fig: F({}) });
    b.add(ctr(`0≦${I}<${k}`), {
      label: '√の中の範囲を調べる',
      goal: '√の中が、どんな大きさになるかを調べる',
      desc: `正の数 $${T}$ をひくから、√の中は $${k}$ より小さい。でも、負の数にはできないから、$0$ 以上`,
      fresh: true,
      quiz: choose(`$${I}$ は、どんな大きさ？`, `$0$ 以上で、$${k}$ より小さい`, [
        [`$${k}$ より大きい`, `$${T}$ をひくから、$${k}$ より小さくなるよ`],
        ['負の数でもよい', '√の中は、負の数にできないよ'],
      ]),
      why: why('なぜ、0 以上なの？', '2乗して負になる数は無い。だから、√の中は 0 以上。', [{ lines: [ctr('√0=0'), ctr('√4=2')] }], zero ? '「整数」になればよいから、√0 = 0 も入る。わすれないように。' : '「自然数」になればよいから、√0 = 0 は入らない。'),
    });
    b.add(ctr(`${I}=${listMx(vs.map(String))}`), {
      label: '2乗の数をならべる',
      goal: 'その範囲にある2乗の数を、ぜんぶ書く',
      desc: `$${k}$ より小さい2乗の数を、大きい順に書く。${zero ? '$0$ も、$0^2$ だから入る' : '$0$ は、√0 = 0 で自然数にならないから入れない'}`,
      fresh: true,
      fig: F({ mark: true }),
      quiz: choose('√の中になれる2乗の数は？', listTx(vs), [
        zero ? (vs.length > 1 ? [listTx(vs.slice(0, -1)), '$√0=0$。0 も整数だよ'] : null) : [listTx([...vs, 0]), '$√0=0$。0 は自然数かな'],
        [listTx([(isqrt(vs[0])! + 1) ** 2, ...vs]), `$${(isqrt(vs[0])! + 1) ** 2}$ は、$${k}$ より小さいかな`],
        vs.length > 2 ? [listTx(vs.slice(1)), `$${k}$ より小さい2乗の数が、もう1つあるよ`] : null,
      ]),
      why: why('なぜ、2乗の数だけなの？', '√がはずれて整数になるのは、√の中が 0、1、4、9、16… のときだけ。', [{ fig: F({ mark: true }), note: '青い点が、2乗の数' }]),
    });
    if (c === 1) {
      const lines = vs.slice(0, 5).map((v) => ctr(`${k}-n=${v}"　→　"n=${k - v}`));
      b.add(lines, { label: 'n を求める', goal: 'それぞれの2乗の数から、n を求める', desc: `$n=${k}-$（2乗の数）${vs.length > 5 ? `。のこりは、${listTx(ns.slice(5), 12)}` : ''}`, fresh: true, fig: F({ mark: true, done: vs }) });
    } else {
      b.add(ctr(`${T}=${listMx(vs.map((v) => String(k - v)))}`), {
        label: `${c}n を求める`,
        goal: `それぞれの2乗の数から、${c}n を求める`,
        desc: `$${T}=${k}-$（2乗の数）`,
        fresh: true,
        quiz: choose(`$${I}=${vs[0]}$ のとき、$${T}$ は？`, `$${k - vs[0]}$`, [
          [`$${k + vs[0]}$`, `$${k}$ から何をひくと、$${vs[0]}$ になるかな`],
          [`$${vs[0]}$`, 'それは、√の中の数だよ'],
          [`$${k - vs[0] + 1}$`, 'ひき算を、たしかめよう'],
        ]),
        why: why(`なぜ、先に ${c}n を求めるの？`, `$${T}$ をひとまとまりと見れば、ひき算だけで求められる。`, [{ lines: [ctr(`${k}-!{${T}}=${vs[0]}`), ctr(`!{${T}}=${k}-${vs[0]}=${k - vs[0]}`)] }]),
      });
      const eg = ng[0];
      b.add(ok.length ? ok.map((v) => ctr(`${T}=${k - v}"　→　"n=${(k - v) / c}`)) : ctr(`"${c} でわりきれる数は無い"`), {
        label: 'n が自然数のものをえらぶ',
        goal: `${c} でわって、自然数になるものだけを残す`,
        desc: ng.length ? `${listTx(ng.map((v) => k - v))} は、$${c}$ でわりきれない。だから、$n$ が自然数にならない` : `どれも、$${c}$ でわりきれる`,
        fresh: true,
        fig: F({ mark: true, pick: pk, done: ok }),
        quiz: choose(`$n$ が自然数になるのは、$${T}$ がどんな数のとき？`, `$${c}$ の倍数`, [
          ['2乗の数', '2乗の数になるのは、√の中のほうだよ'],
          c === 2 ? ['奇数', `$${c}$ でわって、わりきれるかな`] : ['偶数', `$${c}$ でわって、わりきれるかな`],
          ['どんな数でもよい', `$${c}$ でわったとき、分数になることはないかな`],
        ]),
        why:
          eg !== undefined
            ? why('わりきれない数は、なぜだめなの？', '求めるのは**自然数** $n$。分数になったら、答えに入れない。', [{ lines: [ctr(`${T}=${k - eg}`), ctr(`n=[${k - eg}/${c}]`)], note: 'これは自然数ではない' }], '2乗の数をぜんぶ書いて、そのまま答えにしないように。')
            : why('いつも、ぜんぶ残るの？', `$${T}$ が $${c}$ でわりきれないときは、残らない。1つずつ、たしかめよう。`, [{ lines: ctr(`${k - ok[0]}÷${c}=${ns[0]}`) }]),
      });
    }
    if (!ns.length) return b.done({ answer: 'あてはまる自然数 n は無い', check: `$${T}$ になれる数 ${listTx(vs.map((v) => k - v))} は、どれも $${c}$ でわりきれない。`, doneGoal: 'たしかめられた！' });
    return b.done({
      answer: wrapMx(`n=${listMx(ns.map(String))}`),
      check: ok.length === 1 ? `$n=${ns[0]}$ のとき、$√{${k}-${c}×${ns[0]}}=√{${ok[0]}}=${isqrt(ok[0])!}$。${w}になっている！` : `√の値は、順に ${listTx(ok.map((v) => isqrt(v)!), 15)}。どれも${w}！`,
      doneGoal: 'n が、ぜんぶ見つかった！',
    });
  },
};
/** √ の中の式 */
const inn = ({ k, c }: P): string => `${k}-${c === 1 ? '' : c}n`;
