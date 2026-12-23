/* 数の問題。
 *   two 2つの数の和と差   mul 一方がもう一方の何倍と少し   div わり算の商とあまり
 *   dig 2けたの自然数     dig3 3けたの自然数               grid ます目 */
import { UserError } from '../../core/step.ts';
import { PW, at, bars, boxAt, sheet, type BarPart, type Block } from '../../figure/story.ts';
import { seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { Simul } from '../../kit/simul.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { Flow, Q, askAns, askE, askT, askXY, cramer, isNat, lin, name, nd, num, nx, pd, qadd, qmul, qsub, td, whyFit, whyPairs, whyTwo, type Kn, type Rat, type Word } from './word.ts';

/** 図の中の、大きい数と小さい数の長さ。分かるまでは 5：3、分かったら本当の比（図に入るように、少しおさえる） */
function lens(v: Kn): [number, number] {
  if (!v.x || !v.y || v.x.n <= 0 || v.y.n <= 0) return [5, 3];
  return [5, Math.min(4.6, Math.max(0.7, (5 * num(v.y)) / num(v.x)))];
}
const lab = (q: Rat | undefined, c: string, k: number): string => (q ? nd(q) : k ? c : '？');

/* ---- two ---- */

interface TwoP {
  /** 1つめ：x ± y = s、2つめ：px ± qy = N */
  s: number;
  p: number;
  q: number;
  N: number;
  g1: 1 | -1;
  g2: 1 | -1;
}
const WA = (g: 1 | -1): string => (g > 0 ? '和' : '差');
/** 「大きい数の3倍」。1倍なら「大きい数」 */
const kai = (n: number, w: string): string => (n === 1 ? w : `${w}の ${n} 倍`);
export const two: Word<TwoP> = {
  kind: {
    k: 'two',
    name: '2つの数の和と差',
    group: '数の問題',
    sub: '3倍と2倍の和が…',
    form: '大きい数と小さい数がある。\n2つの数の{a}は {0}。\n大きい数の {1} 倍と、\n小さい数の {2} 倍の{b}は {3}',
    f: [
      { name: '2つの数の和か差', ops: '-', size: 's' },
      { name: '大きい数を何倍', ops: '', size: 's' },
      { name: '小さい数を何倍', ops: '', size: 's' },
      { name: '倍にした数の和か差', ops: '-', size: 'm' },
    ],
    o: [
      { name: '2つの数の', items: [{ v: 'sum', t: '和' }, { v: 'dif', t: '差' }] },
      { name: '倍にした数の', items: [{ v: 'sum', t: '和' }, { v: 'dif', t: '差' }] },
    ],
    ex: [vals('two', [50, 2, 3, 118], ['sum', 'sum']), vals('two', [8, 3, 2, 74], ['dif', 'sum']), vals('two', [41, 1, 2, 5], ['sum', 'dif'])],
    note: '「1 倍」と入れると、そのままの数になる',
  },
  make: (t) =>
    until(() => {
      const x = t.ri(10, 45),
        y = t.ri(4, x - 2),
        g1 = t.pick([1, 1, -1]),
        g2 = t.pick([1, 1, -1]),
        p = t.ri(1, 4),
        q = t.ri(1, 4);
      const N = p * x + g2 * q * y;
      return (p > 1 || q > 1) && p * g1 !== g2 * q && N > 0 && vals('two', [x + g1 * y, p, q, N], [g1 > 0 ? 'sum' : 'dif', g2 > 0 ? 'sum' : 'dif']);
    }),
  read: (v) => {
    const g1 = rOpt(v, 0, ['sum', 'dif'] as const) === 'sum' ? 1 : -1,
      g2 = rOpt(v, 1, ['sum', 'dif'] as const) === 'sum' ? 1 : -1;
    const s = rInt(v.f[0], `2つの数の${WA(g1)}`, { min: g1 > 0 ? -99999 : 0, max: 99999 }),
      p = rInt(v.f[1], '大きい数を何倍', { min: 1, max: 99 }),
      q = rInt(v.f[2], '小さい数を何倍', { min: 1, max: 99 }),
      N = rInt(v.f[3], `倍にした数の${WA(g2)}`, { min: -999999, max: 999999 });
    if (!cramer(1, g1, s, p, g2 * q, N)) throw new UserError('2つの条件が、同じ割合の関係になっています。これでは1つに決まらないので、何倍の数か、和と差のえらび方を変えてください');
    return { s, p, q, N, g1, g2 };
  },
  text: (p) => `2つの数の${WA(p.g1)}が${td(p.s)}、${p.p}倍と${p.q}倍の${WA(p.g2)}が${td(p.N)}`,
  ask: (p) => `大きい数と小さい数がある。2つの数の${WA(p.g1)}は $${p.s}$。${kai(p.p, '大きい数')}${p.g2 > 0 ? 'と、' : 'から、'}${kai(p.q, '小さい数')}${p.g2 > 0 ? `の和は $${p.N}$` : `をひいた差は $${p.N}$`}。2つの数を求めよう。`,
  start: () => '大きい数と小さい数を求める',
  solve(P) {
    const { s, p, q, N, g1, g2 } = P,
      r = cramer(1, g1, s, p, g2 * q, N)!,
      { x, y } = r;
    const f = new Flow(new Simul(`x${g1 > 0 ? '+' : '-'}y=${s}`, `${lin(p, g2 * q)}=${N}`));
    const fig = (k: number, v: Kn = {}): Scene => {
      const [lx, ly] = lens(v);
      const [cx, cy] = [lab(v.x, 'x', k), lab(v.y, 'y', k)];
      const px: Pen = k ? 'a' : 'g',
        py: Pen = k ? 'c' : 'g';
      const many = (n: number, l: number, c: string, pen: Pen, id: string): BarPart[] => (n <= 5 ? Array.from({ length: n }, (_, i) => ({ n: l, v: c, pen, id: `${id}${i}` })) : [{ n: l * 4, v: `${c}"×"${n}`, pen, id: `${id}0`, cut: n }]);
      const show = (id: string, g: 1 | -1, a: number, b: number, T: number, max: number, hot: boolean, title: string) => (yy: number): Block => {
        const A = many(a, lx, cx, px, `${id}x`),
          B = many(b, ly, cy, py, `${id}y`);
        const LA = A.reduce((m, z) => m + z.n, 0),
          LB = B.reduce((m, z) => m + z.n, 0);
        const o = { y: yy + 18, max, h: 24, gap: 4 };
        const t = txt(`${id}-n`, at(0, yy + 8), title, { size: 13, bold: true, anchor: 'l', enter: 'none', ...(hot ? { pen: 'b' as Pen } : {}) });
        const h = hot ? { hot: true, pen: 'b' as Pen } : {};
        if (g > 0) {
          const z = bars(id, [{ parts: [...A, ...B], down: [{ of: [0, A.length + B.length - 1], v: `合わせて ${T}`, ...h }] }], o);
          return { els: [t, ...z.els], h: z.h };
        }
        /* ひくほうが長くても、図がこわれないように、差の部分は見えるだけの長さをとる */
        const gapN = Math.max(max * 0.12, LA - LB);
        const z = bars(id, [{ parts: LA >= LB ? A : [...A] }, { parts: [...B, ...(LA > LB ? [{ n: gapN, v: `差 ${T}`, pen: 'b' as Pen, dash: true, id: `${id}d`, ...(hot ? { hot: true } : {}) }] : [])] }], o);
        return { els: [t, ...(LA > LB ? [] : [txt(`${id}-dt`, at(PW, yy + 8), `差 ${T}`, { size: 13, bold: true, pen: 'b', anchor: 'r' })]), ...z.els], h: z.h };
      };
      const w1 = g1 > 0 ? lx + ly : lx,
        np = p <= 5 ? p : 4,
        nq = q <= 5 ? q : 4;
      const w2 = g2 > 0 ? np * lx + nq * ly : Math.max(np * lx, nq * ly);
      return sheet(`${k ? `大きい数 ${v.x ? td(v.x) : 'x'}、小さい数 ${v.y ? td(v.y) : 'y'}` : '大きい数と小さい数'}の帯。2つの${WA(g1)}は ${td(s)}、${p}倍と${q}倍の${WA(g2)}は ${td(N)}`, [
        show('p', g1, 1, 1, s, Math.max(w1, Math.min(w2, w1 * 1.6)), k === 2 || v.on === 0 || !!v.both, `2つの数の${WA(g1)}`),
        show('q', g2, p, q, N, w2, k === 3 || v.on === 1 || !!v.both, `${kai(p, '大きい数')}と、${kai(q, '小さい数')}の${WA(g2)}`.replace(/ /g, '')),
      ], { gap: 12, min: 176 });
    };
    f.draw({ fig: fig(0), desc: '2つの数を、長いほうと短いほうの帯で表す' });
    f.let('大きい数', '', '小さい数', '', {
      fig: fig(1),
      quiz: askXY('大きい数 と 小さい数', [
        [`大きい数 と 2つの数の${WA(g1)}`, `${WA(g1)}は $${s}$ と、もう分かっているよ`],
        [`2つの数の和 と 2つの数の差`, 'きかれているのは、2つの数そのものだよ'],
      ]),
      why: whyTwo('大きい数', '小さい数', g1 > 0 ? `${nx(p, 'x')}${g2 > 0 ? '+' : '-'}${nx(q, '(')}${s}-x)=${N}` : `${nx(p, '(')}y+${pd(s)})${g2 > 0 ? '+' : '-'}${nx(q, 'y')}=${N}`, '文字1つでも書けるけれど、かっこのある式になる。文字を2つ使うと、文のとおりに書ける'),
    });
    f.eq(0, {
      fig: fig(2),
      desc: `「2つの数の${WA(g1)}は $${s}$」を、そのまま式にする`,
      quiz: askE(`「2つの数の${WA(g1)}は $${s}$」の式は、どれ？`, `x${g1 > 0 ? '+' : '-'}y=${s}`, [
        [`x${g1 > 0 ? '-' : '+'}y=${s}`, g1 > 0 ? '「和」は、たした数だよ' : '「差」は、大きいほうから小さいほうをひいた数だよ'],
        [`xy=${s}`, `「${WA(g1)}」は、かけ算ではないよ`],
        g1 < 0 && [`y-x=${s}`, `$x$ が大きい数だよ。ひく順番を見直そう`],
      ]),
      why: g1 > 0
        ? whyPairs({ eq1: `x+y=${s}`, head: ['大きい数', '小さい数', '和'], pairs: [1, 2, 3, 4].map((d) => Math.ceil(s / 2) + d).filter((a) => a !== num(x)).slice(0, 3).map((a) => [a, s - a, s] as const), want: `もう1つの条件にも合う`, unit: '' })
        : why('「差」は、なぜ x−y なの？', '差は、**大きいほうから小さいほうをひいた数**だから。', [{ lines: ctr('8-5=3'), note: '8 と 5 の差は 3。大きい 8 が先' }, { text: 'ここでは $x$ が大きい数だから、$x-y$ と書く。' }]),
    });
    const L = kai(p, '大きい数'),
      M = kai(q, '小さい数');
    f.eq(1, {
      fig: fig(3),
      desc: `${L}は $${nx(p, 'x')}$、${M}は $${nx(q, 'y')}$。その${WA(g2)}が $${N}$`,
      quiz: askE('もう1つの条件の式は、どれ？', `${lin(p, g2 * q)}=${N}`, [
        p !== q && [`${lin(q, g2 * p)}=${N}`, '$x$ は大きい数だよ。大きい数は、何倍するのかな？'],
        [`${lin(p, -g2 * q)}=${N}`, `「${WA(g2)}」だから、たすのかな、ひくのかな？`],
        p === q ? [`${lin(1, g2)}=${N}`, `${p} 倍するのを、わすれていないかな`] : [`${p + q}(x${g2 > 0 ? '+' : '-'}y)=${N}`, '大きい数と小さい数は、べつべつの倍だよ'],
      ]),
      why: why(`「何倍」は、どう書くの？`, `「大きい数の3倍」は、$x$ を3つ分たしたもの。$3x$ と書く。`, [{ lines: ctr('x+x+x=3x'), note: '図では、同じ長さの帯が3つならぶ' }, { text: `この問題では、${L}が $${nx(p, 'x')}$、${M}が $${nx(q, 'y')}$。` }]),
    });
    f.solve((v) => fig(4, v));
    const l1 = ctr(`${nd(x)}${g1 > 0 ? '+' : '-'}${pd(y)}=${s}`),
      l2 = ctr(`${p === 1 ? '' : `${p}×`}${p === 1 ? nd(x) : pd(x)}${g2 > 0 ? '+' : '-'}${q === 1 ? '' : `${q}×`}${pd(y)}=${N}`);
    const wf = whyFit('$x$ は大きい数、$y$ は小さい数と決めた。だから、$x$ のほうが大きくないとおかしい。', '式の中には「どちらが大きいか」は書かれていない。解いたあとで、自分で確かめる。');
    if (qsub(x, y).n <= 0) {
      f.check([l1, l2], { ok: false, fig: fig(4, r), desc: `計算は合っている。でも、大きい数が $${nd(x)}$、小さい数が $${nd(y)}$ で、大小が合わない`, why: wf });
      return f.none(`この数だと、${qsub(x, y).n ? '大きい数のほうが小さくなる' : '2つの数が等しくなる'}`, { desc: '式の解が、いつも答えになるとはかぎらない', check: `$x=${nd(x)}$、$y=${nd(y)}$ は2つの式に合うけれど、「大きい数」「小さい数」という決まりに合わない。` });
    }
    f.check([l1, l2], { fig: fig(4, r), desc: `$x$ のほうが $y$ より大きい。2つの条件とも、問題と合う`, why: wf });
    f.answer(`大きい数 **${td(x)}**、小さい数 **${td(y)}**`, {
      desc: '$x$ は大きい数、$y$ は小さい数だった',
      quiz: askAns(`大きい数 $${nd(x)}$、小さい数 $${nd(y)}$`, [
        [`大きい数 $${nd(qmul(Q(p), x))}$、小さい数 $${nd(qmul(Q(q), y))}$`, '倍にしたあとの数になっているよ。きかれているのは、もとの数だね'],
        [`大きい数 $${nd(y)}$、小さい数 $${nd(x)}$`, 'どちらが大きいか、見直そう'],
      ]),
    });
    /* つるかめ算と同じ考え方で、式を使わずに片方の数を出す */
    const other = (): string => {
      const by = (m: number, what: string): string => (m === 1 ? `${what} $${s}$ ` : `${what}を ${m} 倍すると $${pd(s)}×${m}=${s * m}$。これ`);
      const last = (who: string, A: number, m: number, z: Rat): string => (m === 1 ? `残りの $${A}$ が、${who}そのもの。答えと合う` : `残りの $${A}$ が、${who}の ${m} 倍。$${A}÷${m}=${nd(z)}$ で、答えと合う`);
      if (g1 > 0) {
        const A = s * q;
        if (g2 < 0) return `${by(q, '和')}に差の $${N}$ をたすと、${M}の分が打ち消しあう。${last('大きい数', A + N, p + q, x)}`;
        return p > q ? `${by(q, '和')}を、もう1つの和 $${N}$ からひく。${last('大きい数', N - A, p - q, x)}` : `${by(q, '和')}から、もう1つの和 $${N}$ をひく。${last('大きい数', A - N, q - p, x)}`;
      }
      const A = s * p;
      if (g2 > 0) return `${by(p, '差')}を、和の $${N}$ からひくと、${L}の分が打ち消しあう。${last('小さい数', N - A, p + q, y)}`;
      return p > q ? `${by(p, '差')}を、もう1つの差 $${N}$ からひく。${last('小さい数', N - A, p - q, y)}` : `${by(p, '差')}から、もう1つの差 $${N}$ をひく。${last('小さい数', A - N, q - p, y)}`;
    };
    return f.done(`べつの考え方：${other()}。`);
  },
};

/* ---- mul と div：x = ky + d ---- */

interface MulP {
  /** 和（1）か差（−1） */
  g: 1 | -1;
  s: number;
  k: number;
  d: number;
  div: boolean;
}
function solveMul(P: MulP): KitSolution {
  const { g, s, k, d, div } = P,
    r = cramer(1, g, s, 1, -k, d)!,
    { x, y } = r;
  const rhs = `${nx(k, 'y')}${d ? (d > 0 ? `+${d}` : `${d}`) : ''}`;
  const f = new Flow(new Simul(`x${g > 0 ? '+' : '-'}y=${s}`, `x=${rhs}`));
  const fig = (n: number, v: Kn = {}): Scene => {
    const [cx, cy] = [lab(v.x, 'x', n), lab(v.y, 'y', n)];
    const px: Pen = n ? 'a' : 'g',
      py: Pen = n ? 'c' : 'g';
    /* 分かるまでは、小さい数を 3、「あと d」を 2 の長さでかく */
    const ly = 3,
      ld = !d ? 0 : v.x && v.y && y.n > 0 ? Math.max(0.6, Math.min(4, (3 * Math.abs(d)) / num(y))) : 1.8;
    const kk = Math.min(k, 6);
    const lx = d < 0 ? Math.max(1, ly * kk - ld) : ly * kk + ld;
    const max = Math.max(g > 0 ? lx + ly : lx, ly * kk);
    const hot1 = n === 2 || v.on === 0 || v.both,
      hot2 = n === 3 || v.on === 1 || v.both;
    const h1 = hot1 ? { hot: true, pen: 'b' as Pen } : {};
    const units: BarPart[] = k <= 6 ? Array.from({ length: k }, (_, i) => ({ n: ly, v: cy, pen: py, id: `u${i}` })) : [{ n: ly * kk, v: `${cy}"×"${k}`, pen: py, cut: k, id: 'u0' }];
    return sheet(`${n ? `大きい数 ${v.x ? td(v.x) : 'x'}、小さい数 ${v.y ? td(v.y) : 'y'}` : '大きい数と小さい数'}の帯。${g > 0 ? '和' : '差'}は ${s}。大きい数は、小さい数 ${k} 個分${d ? `と、${d > 0 ? `あと ${d}` : `${-d} 少ない`}` : ''}`, [
      (yy) => {
        const t = txt('t1', at(0, yy + 8), `2つの数の${g > 0 ? '和' : '差'}`, { size: 13, bold: true, anchor: 'l', enter: 'none', ...(hot1 ? { pen: 'b' as Pen } : {}) });
        const z =
          g > 0
            ? bars('s', [{ parts: [{ n: lx, v: cx, pen: px }, { n: ly, v: cy, pen: py }], down: [{ of: [0, 1], v: `合わせて ${s}`, ...h1 }] }], { y: yy + 18, h: 24, max })
            : bars('s', [{ parts: [{ n: lx, v: cx, pen: px }] }, { parts: [{ n: ly, v: cy, pen: py }, { n: lx - ly, v: `差 ${s}`, pen: 'b', dash: true, ...(hot1 ? { hot: true } : {}) }] }], { y: yy + 18, h: 24, gap: 4, max });
        return { els: [t, ...z.els], h: z.h };
      },
      (yy) => {
        const t = txt('t2', at(0, yy + 8), div ? `大きい数 ÷ 小さい数 ＝ ${k} あまり ${d}` : `大きい数は、小さい数の ${k}倍${d ? `より ${Math.abs(d)} ${d > 0 ? '大きい' : '小さい'}` : ''}`, { size: 13, bold: true, anchor: 'l', enter: 'none', ...(hot2 ? { pen: 'b' as Pen } : {}) });
        const z = bars('m', [{ parts: [{ n: lx, v: cx, pen: px, ...(hot2 ? { hot: true } : {}) }, ...(d < 0 ? [{ n: ld, v: `${-d}`, pen: 'e' as Pen, dash: true }] : [])] }, { parts: [...units, ...(d > 0 ? [{ n: ld, v: `${d}`, pen: 'b' as Pen, id: 'd' }] : [])] }], { y: yy + 18, h: 24, gap: 3, max });
        return { els: [t, ...z.els], h: z.h };
      },
    ], { gap: 12, min: 170 });
  };
  f.draw({ fig: fig(0), desc: div ? `わり算を図にする。大きい数の中に、小さい数が ${k} 個分と、あまりの ${d} が入っている` : `大きい数を、小さい数の ${k} 個分とくらべてかく` });
  f.let('大きい数', '', '小さい数', '', {
    fig: fig(1),
    quiz: askXY('大きい数 と 小さい数', [
      div ? ['商 と あまり', `商は ${k}、あまりは ${d} と、もう分かっているよ`] : [`大きい数 と 小さい数の ${k} 倍`, `小さい数が分かれば、${k} 倍も分かるよ。もとの2つの数を文字にしよう`],
      [`大きい数 と 2つの数の${g > 0 ? '和' : '差'}`, `${g > 0 ? '和' : '差'}は ${s} と、もう分かっているよ`],
    ]),
    why: whyTwo('大きい数', '小さい数', g > 0 ? `(${rhs})+y=${s}` : `(${rhs})-y=${s}`, '大きい数を小さい数で表せば、文字1つでも書ける。文字を2つ使うと、文を順に式にできる'),
  });
  f.eq(0, {
    fig: fig(2),
    desc: `2つの数の${g > 0 ? '和' : '差'}が ${s}`,
    quiz: askE(`「2つの数の${g > 0 ? '和' : '差'}は ${s}」の式は、どれ？`, `x${g > 0 ? '+' : '-'}y=${s}`, [
      [`x${g > 0 ? '-' : '+'}y=${s}`, g > 0 ? '「和」は、たした数だよ' : '「差」は、大きいほうから小さいほうをひいた数だよ'],
      [`xy=${s}`, `「${g > 0 ? '和' : '差'}」は、かけ算ではないよ`],
      g < 0 && [`y-x=${s}`, '$x$ が大きい数だよ。ひく順番を見直そう'],
    ]),
  });
  const ok2 = `x=${rhs}`;
  f.eq(1, {
    fig: fig(3),
    desc: div ? `わられる数 ＝ わる数 × 商 ＋ あまり。$x=y×${k}+${d}$ で、$y×${k}$ は $${nx(k, 'y')}$` : `小さい数の ${k} 倍は $${nx(k, 'y')}$。${d ? `それより ${Math.abs(d)} ${d > 0 ? '大きい' : '小さい'}数が、$x$` : 'それが、ちょうど $x$ と等しい'}`,
    quiz: askE(div ? `「商が ${k}、あまりが ${d}」を、式にすると？` : 'もう1つの条件の式は、どれ？', ok2, [
      div ? [`x÷y=${k}+${d}`, `あまりは、商にたすものではないよ。「わる数×商」にたすと、もとの数にもどるね`] : d !== 0 && [`x=${nx(k, 'y')}${d > 0 ? `-${d}` : `+${-d}`}`, `「より ${Math.abs(d)} ${d > 0 ? '大きい' : '小さい'}」だよ。${nx(k, 'y')} に、たすのかな、ひくのかな？`.replace(nx(k, 'y'), `$${nx(k, 'y')}$`)],
      [`y=${nx(k, 'x')}${d ? (d > 0 ? `+${d}` : `${d}`) : ''}`, '大きいのは $x$ のほうだよ。図で、どちらが長いか見よう'],
      d !== 0 && [`x=${k}(y${d > 0 ? `+${d}` : d})`, `${Math.abs(d)} は、${k} 倍しないよ。帯の図を見よう`],
    ]),
    why: div
      ? why('なぜ、わり算がかけ算の式になるの？', '**わられる数 ＝ わる数 × 商 ＋ あまり**。わり算の答えの確かめと同じ。', [{ lines: [ctr('17÷5=3 "あまり" 2'), ctr('17=5×3+2')], note: '17 の中に、5 が3個分と、あまりの 2 が入っている' }], 'あまりは、わる数より小さい。あとで確かめるときに使う。')
      : why('なぜ、小さい数のほうを何倍かするの？', '「大きい数**は**、小さい数**の** 何倍」だから。もとになるのは「の」の前の、小さい数。', [{ lines: ctr(`x=${rhs}`), note: `$x$ と、$y$ が ${k} 個分${d ? `${d > 0 ? 'と ' : 'から '}${Math.abs(d)}${d > 0 ? '' : ' をひいた長さ'}` : ''}が、同じ長さ` }], '$x$ を何倍かすると、大きいほうがもっと大きくなって、$y$ とは等しくならない。'),
  });
  f.solve((v) => fig(4, v));
  const l1 = ctr(`${nd(x)}${g > 0 ? '+' : '-'}${pd(y)}=${s}`),
    l2 = ctr(`${nd(y)}×${k}${d ? (d > 0 ? `+${d}` : `${d}`) : ''}=${nd(x)}`);
  const wf = div ? whyFit('わり算の「あまり」は、**わる数より小さい**。0 以上の整数で考えているかも見る。', 'あまりのほうが大きいときは、まだわれる、ということ。') : whyFit('$x$ は大きい数、$y$ は小さい数と決めた。だから、$x$ のほうが大きくないとおかしい。', '式の中には「どちらが大きいか」は書かれていない。解いたあとで、自分で確かめる。');
  const bad = div ? (!isNat(x) || !isNat(y) ? '2つの数が、自然数にならない' : num(y) <= d ? `あまりの ${d} が、わる数の ${td(y)} 以上になってしまう` : '') : qsub(x, y).n <= 0 ? '大きい数のほうが、大きくならない' : '';
  if (bad) {
    f.check([l1, l2], { ok: false, fig: fig(4, r), desc: `計算は合っている。でも、$x=${nd(x)}$、$y=${nd(y)}$ は、問題の決まりに合わない`, why: wf });
    return f.none(`この数だと、${bad}`, { desc: '式の解が、いつも答えになるとはかぎらない', check: div ? `わり算では、2つの数が自然数で、あまりがわる数より小さい、という決まりがある。` : `$x=${nd(x)}$、$y=${nd(y)}$ は2つの式に合うけれど、「大きい数」「小さい数」という決まりに合わない。` });
  }
  f.check([l1, l2], { fig: fig(4, r), desc: div ? `${g > 0 ? '和' : '差'}は ${s}。あまりの ${d} も、わる数の ${td(y)} より小さい` : `$x$ のほうが $y$ より大きい。2つの条件とも、問題と合う`, why: wf });
  f.answer(`大きい数 **${td(x)}**、小さい数 **${td(y)}**`, {
    desc: '$x$ は大きい数、$y$ は小さい数だった',
    quiz: askAns(`大きい数 $${nd(x)}$、小さい数 $${nd(y)}$`, [
      [`大きい数 $${nd(y)}$、小さい数 $${nd(x)}$`, 'どちらが大きいか、見直そう'],
      [`大きい数 $${nd(x)}$`, '小さい数も、きかれているよ'],
    ]),
  });
  return f.done(div ? `じっさいにわり算をすると、${td(x)}÷${td(y)}＝${k} あまり ${d}。問題の文と合う。` : `小さい数を1つ分とすると、${g > 0 ? `和は ${k + 1} つ分` : `差は ${k - 1} つ分`}${d ? `と $${d}$` : ''}。$${nd(y)}×${g > 0 ? k + 1 : k - 1}${d ? (d > 0 ? `+${d}` : `${d}`) : ''}=${s}$ で、合っている。`.replace(/1[0-9] つ分/, (m) => m.replace(' つ分', ' 個分')));
}
export const mul: Word<MulP> = {
  kind: {
    k: 'mul',
    name: '何倍と、あといくつ',
    group: '数の問題',
    sub: '3倍より5大きい',
    form: '大きい数と小さい数がある。\n2つの数の{a}は {0}。\n大きい数は、小さい数の {1} 倍より\n{2} だけ{b}',
    f: [
      { name: '2つの数の和か差', ops: '', size: 's' },
      { name: '何倍', ops: '', size: 's' },
      { name: 'あといくつ', ops: '', size: 's' },
    ],
    o: [
      { name: '2つの数の', items: [{ v: 'sum', t: '和' }, { v: 'dif', t: '差' }] },
      { name: '大きいか小さいか', items: [{ v: 'up', t: '大きい' }, { v: 'down', t: '小さい' }] },
    ],
    ex: [vals('mul', [45, 3, 5], ['sum', 'up']), vals('mul', [32, 4, 3], ['sum', 'down']), vals('mul', [25, 2, 7], ['dif', 'up'])],
    note: 'ちょうど何倍のときは、「0 だけ大きい」とする',
  },
  make: (t) =>
    until(() => {
      const k = t.ri(2, 5),
        y = t.ri(4, 20),
        d = t.nz(-9, 9),
        x = k * y + d,
        g = t.pick([1, 1, -1]);
      return x > y && x < 100 && Math.abs(d) < y && vals('mul', [x + g * y, k, Math.abs(d)], [g > 0 ? 'sum' : 'dif', d > 0 ? 'up' : 'down']);
    }),
  read: (v) => {
    const g = rOpt(v, 0, ['sum', 'dif'] as const) === 'sum' ? 1 : -1,
      up = rOpt(v, 1, ['up', 'down'] as const) === 'up';
    const s = rInt(v.f[0], `2つの数の${WA(g)}`, { min: 1, max: 99999 }),
      k = rInt(v.f[1], '何倍', { min: 1, max: 99 }),
      d = rInt(v.f[2], 'あといくつ', { min: 0, max: 99999 });
    if (g < 0 && k === 1) throw new UserError('「1 倍より大きい」は、差と同じことを言っています。1つに決まらないので、2 倍より大きい数にしてください');
    return { g, s, k, d: up ? d : -d, div: false };
  },
  text: (p) => `2つの数の${WA(p.g)}が${p.s}、大きい数は小さい数の${p.k}倍${p.d ? `より${Math.abs(p.d)}${p.d > 0 ? '大きい' : '小さい'}` : ''}`,
  ask: (p) => `大きい数と小さい数がある。2つの数の${WA(p.g)}は ${p.s}。大きい数は、小さい数の ${p.k} 倍${p.d ? `より ${Math.abs(p.d)} ${p.d > 0 ? '大きい' : '小さい'}` : 'と、ちょうど等しい'}。2つの数を求めよう。`,
  start: () => '大きい数と小さい数を求める',
  solve: solveMul,
};
export const div: Word<MulP> = {
  kind: {
    k: 'div',
    name: 'わり算の商とあまり',
    group: '数の問題',
    sub: 'わると商が3で、あまりが5',
    form: '大きい数と小さい数がある。\n2つの数の{a}は {0}。\n大きい数を小さい数でわると、\n商が {1} で、あまりが {2}',
    f: [
      { name: '2つの数の和か差', ops: '', size: 's' },
      { name: '商', ops: '', size: 's' },
      { name: 'あまり', ops: '', size: 's' },
    ],
    o: [{ name: '2つの数の', items: [{ v: 'sum', t: '和' }, { v: 'dif', t: '差' }] }],
    ex: [vals('div', [45, 3, 5], ['sum']), vals('div', [58, 4, 3], ['sum']), vals('div', [38, 3, 6], ['dif'])],
    note: '2つの自然数を求める',
  },
  make: (t) =>
    until(() => {
      const k = t.ri(2, 6),
        y = t.ri(6, 18),
        d = t.ri(1, Math.min(9, y - 1)),
        x = k * y + d,
        g = t.pick([1, 1, -1]);
      return x < 100 && vals('div', [x + g * y, k, d], [g > 0 ? 'sum' : 'dif']);
    }),
  read: (v) => {
    const g = rOpt(v, 0, ['sum', 'dif'] as const) === 'sum' ? 1 : -1;
    const s = rInt(v.f[0], `2つの数の${WA(g)}`, { min: 1, max: 99999 }),
      k = rInt(v.f[1], '商', { min: 1, max: 999 }),
      d = rInt(v.f[2], 'あまり', { min: 1, max: 9999 });
    if (g < 0 && k === 1) throw new UserError('商が 1 のとき、差はあまりと同じになります。1つに決まらないので、商を 2 以上にしてください');
    return { g, s, k, d, div: true };
  },
  text: (p) => `2つの数の${WA(p.g)}が${p.s}、わると商が${p.k}であまりが${p.d}`,
  ask: (p) => `大きい数と小さい数がある。2つの数の${WA(p.g)}は ${p.s}。大きい数を小さい数でわると、商が ${p.k} で、あまりが ${p.d} になる。2つの数を求めよう。`,
  start: () => '大きい数と小さい数を求める',
  solve: solveMul,
};

/* ---- dig・dig3：けたの数の札 ---- */

/** 位の札を横にならべて、右に「→ 10x+y」。cs は左から [位の名前, 中身, 色, 動きのための名前] */
function digits(id: string, y: number, title: string, cs: readonly (readonly [string, string, Pen, string])[], val: string | null, o: { hot?: boolean; heads?: boolean } = {}): Block {
  const W = cs.length > 2 ? 38 : 46,
    x0 = cs.length > 2 ? 84 : 92,
    els: El[] = [];
  const top = y + (o.heads ? 18 : 2);
  els.push(txt(`${id}-n`, at(0, top + 18), title, { size: 13, bold: true, anchor: 'l', enter: 'none' }));
  cs.forEach(([h, v, pen, key], i) => {
    const x = x0 + i * (W + 4);
    if (o.heads) els.push(txt(`${id}-h${i}`, at(x + W / 2, y + 7), h, { size: 12, enter: 'none', pen: 'g' }));
    els.push(boxAt(`${id}-${key}`, x, top, W, 36, { pen, fill: 0.16, w: 2 }), txt(`${id}-${key}t`, at(x + W / 2, top + 18), v, { size: 18, bold: true }));
  });
  const xe = x0 + cs.length * (W + 4);
  els.push(seg(`${id}-a`, at(xe + 2, top + 18), at(xe + 18, top + 18), { pen: 'g', w: 2.2, ends: '>', enter: 'none' }));
  els.push(txt(`${id}-v`, at((xe + 22 + PW) / 2, top + 18), val ?? '？', { size: Math.min(17, cs.length > 2 ? 13 : 17), bold: true, ...(val ? (o.hot ? { pen: 'b' as Pen, hot: true } : {}) : { pen: 'e' as Pen }) }));
  return { els, h: top + 40 };
}
/** 下にならべる、大小の関係：「もとの数 ＋ 27 ＝ 入れかえた数」 */
const relation = (y: number, l: string, r: string, D: number, up: boolean, hot: boolean): Block => ({
  els: [txt('rel', at(PW / 2, y + 9), `"${l}" ${up ? '+' : '-'} ${D} = "${r}"`, { size: 14, bold: true, pen: hot ? 'b' : 'g', ...(hot ? { hot: true } : {}) })],
  h: y + 20,
});
/** 説明に使う例の位の数。この問題の答えが 36 や 63 のときは、47 と 74 にする */
const egOf = (x: Rat, y: Rat): [number, number] => (x.d === 1 && y.d === 1 && ((x.n === 3 && y.n === 6) || (x.n === 6 && y.n === 3)) ? [4, 7] : [3, 6]);
const whyPlace = (x: string, [p, q]: [number, number]): Why =>
  why(`なぜ、${x} ではないの？`.replace(/\$/g, ''), '十の位の数は、**10 が何個あるか**を表しているから。', [
    { lines: [ctr(`${p}${q}=10×${p}+${q}`), ctr('10×#a{x}+#c{y}=10x+y')], note: `${p}${q} は、10 が${p}個と、1 が${q}個。十の位が $x$、一の位が $y$ でも同じ` },
    { text: '$xy$ と書くと $x×y$、$x+y$ と書くと、位の数をたしただけになる。' },
  ], `「十の位が ${p}、一の位が ${q}」を $${p}+${q}=${p + q}$ や $${p}×${q}=${p * q}$ としないのと同じ。`);

interface DigP {
  how: 'sum' | 'mul' | 'of';
  s: number;
  D: number;
  up: boolean;
}
export const dig: Word<DigP> = {
  kind: {
    k: 'dig',
    name: '2けたの自然数',
    group: '数の問題',
    sub: '位を入れかえると27大きい',
    form: '2けたの自然数がある。\n{a} {0}。\n十の位と一の位を入れかえた数は、\nもとの数より {1} だけ{b}',
    f: [
      { name: '1つめの条件の数', ops: '', size: 's' },
      { name: '入れかえた数とのちがい', ops: '', size: 's' },
    ],
    o: [
      { name: '1つめの条件', items: [{ v: 'sum', t: '各位の数の和は' }, { v: 'mul', t: '一の位は、十の位の何倍かというと' }, { v: 'of', t: 'もとの数は、各位の和の何倍かというと' }] },
      { name: '大きいか小さいか', items: [{ v: 'up', t: '大きい' }, { v: 'down', t: '小さい' }] },
    ],
    ex: [vals('dig', [9, 27], ['sum', 'up']), vals('dig', [13, 45], ['sum', 'down']), vals('dig', [4, 18], ['of', 'up']), vals('dig', [2, 36], ['mul', 'up'])],
    note: 'もとの、2けたの自然数を求める',
  },
  make: (t) =>
    until(() => {
      const x = t.ri(1, 9),
        y = t.ri(1, 9);
      if (x === y) return null;
      const how = t.pick(['sum', 'sum', 'sum', 'mul', 'of'] as const),
        n = 10 * x + y;
      const s = how === 'sum' ? x + y : how === 'mul' ? y / x : n / (x + y);
      return s % 1 === 0 && s > 1 && vals('dig', [s, 9 * Math.abs(y - x)], [how, y > x ? 'up' : 'down']);
    }),
  read: (v) => {
    const how = rOpt(v, 0, ['sum', 'mul', 'of'] as const),
      up = rOpt(v, 1, ['up', 'down'] as const) === 'up';
    const s = rInt(v.f[0], '1つめの条件の数', how === 'sum' ? { min: 1, max: 18 } : how === 'mul' ? { min: 1, max: 9 } : { min: 1, max: 10 }),
      D = rInt(v.f[1], '入れかえた数とのちがい', { min: 1, max: 99 });
    if (how === 'mul' && s === 1) throw new UserError('1 倍だと、十の位と一の位が同じ数になり、入れかえても変わりません。2 以上の数にしてください');
    return { how, s, D, up };
  },
  text: (p) => `2けたの自然数：${p.how === 'sum' ? `各位の和が${p.s}` : p.how === 'mul' ? `一の位は十の位の${p.s}倍` : `各位の和の${p.s}倍`}、入れかえると${p.D}${p.up ? '大きい' : '小さい'}`,
  ask: (p) => `2けたの自然数がある。${p.how === 'sum' ? `十の位の数と一の位の数の和は ${p.s}` : p.how === 'mul' ? `一の位の数は、十の位の数の ${p.s} 倍` : `この数は、十の位の数と一の位の数の和の ${p.s} 倍に等しい`}。また、十の位の数と一の位の数を入れかえてできる数は、もとの数より ${p.D} だけ${p.up ? '大きい' : '小さい'}。もとの自然数を求めよう。`,
  start: () => 'もとの2けたの自然数を求める',
  solve(p) {
    const { how, s, D, up } = p;
    const e1 = how === 'sum' ? `x+y=${s}` : how === 'mul' ? `y=${s}x` : `10x+y=${s}(x+y)`;
    const c = how === 'sum' ? [1, 1, s] : how === 'mul' ? [s, -1, 0] : [10 - s, 1 - s, 0];
    const r = cramer(c[0], c[1], c[2], -9, 9, up ? D : -D);
    if (!r) throw new UserError('この組み合わせだと、数が1つに決まりません。条件の数を変えてください');
    const { x, y } = r,
      e2 = `10y+x=10x+y${up ? '+' : '-'}${D}`;
    const f = new Flow(new Simul(e1, e2));
    const fig = (k: number, v: Kn = {}, t: number = 1): Scene => {
      const [cx, cy] = [lab(v.x, 'x', k), lab(v.y, 'y', k)];
      const both = v.x && v.y;
      const val = (a: Rat | undefined, b: Rat | undefined, m: string): string => (a && b ? nd(qadd(qmul(Q(10), a), b)) : m);
      const base = sheet(`もとの数は、十の位が ${v.x ? td(v.x) : k ? 'x' : '？'}、一の位が ${v.y ? td(v.y) : k ? 'y' : '？'}。入れかえた数は、もとの数より ${D} ${up ? '大きい' : '小さい'}`, [
        (yy) => digits('o', yy, 'もとの数', [['十の位', cx, k ? 'a' : 'g', 'x'], ['一の位', cy, k ? 'c' : 'g', 'y']], k === 0 ? '？' : k >= 2 ? val(v.x, v.y, '10x+y') : null, { heads: true, hot: k === 2 }),
        (yy) => ({ els: [txt('c1', at(PW / 2, yy + 9), how === 'sum' ? `"位の数の和 " ${v.x ? nd(v.x) : k ? 'x' : '？'}+${v.y ? pd(v.y) : k ? 'y' : '？'} = ${s}` : how === 'mul' ? `"一の位 = 十の位" ×${s}` : `"もとの数 = 位の数の和" ×${s}`, { size: 14, bold: true, pen: k === 3 || v.on === 0 ? 'b' : 'g', ...(k === 3 || v.on === 0 ? { hot: true } : {}) })], h: yy + 20 }),
        (yy) => digits('s', yy, '入れかえた数', [['', k >= 4 ? cy : '？', k >= 4 ? 'c' : 'g', 'y'], ['', k >= 4 ? cx : '？', k >= 4 ? 'a' : 'g', 'x']], k >= 5 ? val(v.y, v.x, '10y+x') : k === 4 ? null : '？', { hot: k === 5 }),
        (yy) => relation(yy, 'もとの数', '入れかえた数', D, up, k === 6 || v.on === 1),
      ], { gap: 8 });
      if (t >= 1 || both) return base;
      /* 上の札の写しが、下の、反対の位置へ動いていく */
      const u = t < 0 ? 0 : t;
      const move = (key: string): El[] => {
        const g = (id: string): El | undefined => base.els.find((e) => e.id === id);
        const [o, n] = [g(`o-${key}`), g(`s-${key}`)],
          [ot, nt] = [g(`o-${key}t`), g(`s-${key}t`)];
        if (!o || !n || !ot || !nt || o.k !== 'poly' || n.k !== 'poly' || ot.k !== 'txt' || nt.k !== 'txt') return [];
        return [{ ...n, p: n.p.map((q, i) => [o.p[i][0] + (q[0] - o.p[i][0]) * u, o.p[i][1] + (q[1] - o.p[i][1]) * u] as const) }, { ...nt, p: [ot.p[0] + (nt.p[0] - ot.p[0]) * u, ot.p[1] + (nt.p[1] - ot.p[1]) * u] }];
      };
      return { ...base, els: [...base.els.filter((e) => !['s-x', 's-y', 's-xt', 's-yt', 's-v'].includes(e.id)), ...move('x'), ...move('y')] };
    };
    const eg = egOf(x, y);
    f.draw({ fig: fig(0), desc: '十の位と一の位を、2枚の札に分けて考える' });
    f.let('十の位の数', '', '一の位の数', '', {
      fig: fig(1),
      quiz: askXY('十の位の数 と 一の位の数', [
        ['もとの数 と 入れかえた数', '2つの数の関係は分かるけれど、位を入れかえることが式に書けないよ'],
        ['もとの数 と 一の位の数', '位の数を2つとも文字にすると、入れかえた数も書けるよ'],
      ]),
      why: why('なぜ、もとの数を x としないの？', '位の数を入れかえるには、**位ごとの数**が要るから。', [{ text: 'もとの数を $x$ とすると、「十の位と一の位を入れかえた数」が $x$ では書けない。' }, { text: '位の数を1つずつ文字にすれば、もとの数も、入れかえた数も書ける。' }]),
    });
    const putO = (): void => {
      f.put(name('もとの数', '10x+y'), {
        label: 'もとの数を表す',
        goal: 'もとの数を、x、y の式で書く',
        desc: '十の位が $x$ なら、10 が $x$ 個で $10x$。それに一の位の $y$ をたす',
        fig: fig(2),
        quiz: askE('もとの数を表す式は、どれ？', '10x+y', [
          ['xy', `$xy$ は $x×y$ のことだよ。${eg.join('')} は $${eg.join('×')}$ ではないね`],
          ['x+y', `それは、位の数の和だよ。${eg.join('')} は $${eg.join('+')}$ ではないね`],
          ['10y+x', '$x$ は、十の位の数だよ'],
        ]),
        why: whyPlace('xy', eg),
      });
    };
    putO();
    f.eq(0, {
      fig: fig(3),
      desc: how === 'sum' ? `2つの位の数をたすと ${s}` : how === 'mul' ? `一の位 $y$ は、十の位 $x$ の ${s} 倍` : `もとの数 $10x+y$ が、位の数の和 $x+y$ の ${s} 倍と等しい`,
      quiz: askE('1つめの条件の式は、どれ？', e1, how === 'sum'
        ? [[`10x+y=${s}`, `${s} は「位の数の和」だよ。もとの数ではないね`], [`xy=${s}`, '「和」は、かけ算ではないよ'], [`x-y=${s}`, '「和」は、たした数だよ']]
        : how === 'mul'
          ? [[`x=${s}y`, `大きいのは、一の位のほうだよ。${s} 倍するのは、どちらかな？`], [`x+y=${s}`, `${s} は和ではなく、何倍かを表す数だよ`]]
          : [[`${s}(10x+y)=x+y`, `大きいのは、もとの数のほうだよ。${s} 倍するのは、どちらかな？`], [`x+y=${s}`, `${s} は和ではなく、何倍かを表す数だよ`], [`xy=${s}(x+y)`, 'もとの数は $10x+y$ と書くよ']]),
      ...(how === 'sum' ? { why: whyPairs({ eq1: e1, head: ['十の位', '一の位', 'もとの数'], pairs: [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((a) => s - a >= 0 && s - a <= 9 && a !== num(x)).slice(0, 3).map((a) => [a, s - a, 10 * a + s - a] as const), want: `入れかえると ${D} ${up ? '大きく' : '小さく'}なる`, unit: '' }) } : {}),
    });
    f.put(name('入れかえた数', '10y+x'), {
      label: '入れかえた数を表す',
      goal: '入れかえた数も、x、y の式で書く',
      desc: '入れかえると、十の位が $y$、一の位が $x$ になる',
      fig: fig(5),
      tween: (t) => (t < 0.85 ? fig(4, {}, t / 0.85) : fig(5)),
      ms: 1700,
      quiz: askE('入れかえた数を表す式は、どれ？', '10y+x', [
        ['10x+y', 'それは、もとの数だよ。札を入れかえてみよう'],
        ['yx', '$yx$ は $y×x$ のことだよ'],
        ['y+x', 'それは、位の数の和だよ'],
      ]),
      why: why('入れかえると、何が変わるの？', '数字は同じでも、**いる位**が変わると、表す大きさが変わる。', [{ lines: [ctr(`${eg[0]}${eg[1]}=10×${eg[0]}+${eg[1]}`), ctr(`${eg[1]}${eg[0]}=10×${eg[1]}+${eg[0]}`)], note: `${eg[0]} は、十の位では ${eg[0]}0、一の位では ${eg[0]} を表す` }]),
    });
    f.eq(1, {
      fig: fig(6),
      raw: eq('10y+x', `(10x+y)${up ? '+' : '-'}${D}`, '=', { tag: '②' }),
      desc: `入れかえた数は、もとの数より ${D} ${up ? '大きい' : '小さい'}。だから、もとの数${up ? 'に' : 'から'} ${D} を${up ? 'たす' : 'ひく'}と等しくなる`,
      quiz: askE(`「もとの数より ${D} ${up ? '大きい' : '小さい'}」の式は、どれ？`, `10y+x=(10x+y)${up ? '+' : '-'}${D}`, [
        [`10y+x=(10x+y)${up ? '-' : '+'}${D}`, `入れかえた数のほうが${up ? '大きい' : '小さい'}んだよね。もとの数に何をすると、同じになるかな？`],
        [`10y+x=${D}`, `${D} は、2つの数の「ちがい」だよ`],
        [`(10x+y)+(10y+x)=${D}`, `${D} は、2つの数の和ではないよ`],
      ]),
      why: why('なぜ、もとの数のほうに書くの？', `大きいほうと小さいほうを等しくするために、もとの数${up ? 'に' : 'から'} ${D} を**${up ? 'たして' : 'ひいて'}**そろえる。`, [{ lines: ctr(up ? `${eg[1]}${eg[0]}=${eg[0]}${eg[1]}+27` : `${eg[0]}${eg[1]}=${eg[1]}${eg[0]}-27`), note: `たとえば、${eg[0]}${eg[1]} と ${eg[1]}${eg[0]} のちがいは 27` }], up ? '大きいほうにたすと、ちがいがもっと開いてしまう。' : '小さいほうからひくと、ちがいがもっと開いてしまう。'),
    });
    f.tidy({ label: 'かっこをとる', goal: '計算しやすい形にする', desc: 'かっこの前は ＋ と同じ。そのままかっこをとれる', fig: fig(7) });
    f.solve((v) => fig(7, v));
    const O = qadd(qmul(Q(10), x), y),
      W = qadd(qmul(Q(10), y), x);
    const dOk = (q: Rat): boolean => q.d === 1 && q.n >= 0 && q.n <= 9;
    const wf = whyFit('位の数は、**0 から 9 までの整数**でないとおかしい。十の位は 0 にもならない。', '解が $12$ や $[5/2]$ になったら、そんな2けたの数は無い。');
    if (!dOk(x) || !dOk(y) || x.n === 0 || y.n === 0) {
      f.check([name('十の位', nd(x)), name('一の位', nd(y))], { ok: false, fig: fig(7, r), desc: `計算は合っている。でも、2けたの数の位の数として、おかしい`, why: wf });
      if (dOk(x) && dOk(y) && x.n + y.n > 0) {
        /* 位の数にはなるが、どちらかが 0。式には合うので、「合う数が無い」とは言わない */
        const z = x.n || y.n;
        return f.none('この数だと、位の数が 0 になり、2けたの数の入れかえにならない', { desc: '式の解が、いつも答えになるとはかぎらない', check: x.n ? `もとの数を ${z}0 とすると、入れかえた数は「0${z}」。これは、2けたの数とは言えない。` : `もとの数が「0${z}」になってしまう。これは、2けたの数とは言えない。` });
      }
      return f.none(x.n === 0 || (y.n === 0 && dOk(x)) ? 'この数だと、位の数が 0 になり、2けたの数の入れかえにならない' : 'この数だと、位の数が 1 から 9 までの整数にならない', { desc: '式の解が、いつも答えになるとはかぎらない', check: `入れかえた数とのちがいは、いつも「位の数の差」の 9 倍になる。${D % 9 ? `${D} は 9 の倍数ではないので、こうなる数は無い` : `${D}÷9＝${D / 9} だから、位の数の差は ${D / 9} のはず。1つめの条件と合う組が無い`}。` });
    }
    f.check([name('もとの数', `${nd(O)}`), name('入れかえた数', `${nd(W)}=${nd(O)}${up ? '+' : '-'}${D}`)], { fig: fig(7, r), desc: `${how === 'sum' ? `位の数の和は ${x.n}＋${y.n}＝${s}` : how === 'mul' ? `一の位 ${y.n} は、十の位 ${x.n} の ${s} 倍` : `${x.n + y.n}×${s}＝${O.n}`}。入れかえると ${D} ${up ? '大きい' : '小さい'}`, why: wf });
    f.answer(`**${O.n}**`, {
      desc: `十の位が ${x.n}、一の位が ${y.n} だから、もとの数は ${O.n}`,
      quiz: askAns(`${O.n}`, [
        [`${W.n}`, 'それは、入れかえた数だよ'],
        [`$x=${x.n}$、$y=${y.n}$`, 'きかれているのは、2けたの自然数だよ。位の数から、もとの数をつくろう'],
        [`${x.n + y.n}`, 'それは、位の数の和だよ'],
      ]),
    });
    return f.done(`べつの見方：入れかえた数とのちがいは、いつも「位の数の差」の 9 倍になる。${D}÷9＝${D / 9} で、位の数の差 ${Math.max(x.n, y.n)}−${Math.min(x.n, y.n)}＝${Math.abs(x.n - y.n)} と合う。`);
  },
};

interface Dig3P {
  m: number;
  s: number;
  D: number;
  up: boolean;
}
export const dig3: Word<Dig3P> = {
  kind: {
    k: 'dig3',
    name: '3けたの自然数',
    group: '数の問題',
    sub: '百の位と一の位を入れかえる',
    form: '十の位が {0} の、3けたの自然数がある。\n各位の数の和は {1}。\n百の位と一の位を入れかえた数は、\nもとの数より {2} だけ{a}',
    f: [
      { name: '十の位の数', ops: '', size: 's' },
      { name: '各位の数の和', ops: '', size: 's' },
      { name: '入れかえた数とのちがい', ops: '', size: 's' },
    ],
    o: [{ name: '大きいか小さいか', items: [{ v: 'up', t: '大きい' }, { v: 'down', t: '小さい' }] }],
    ex: [vals('dig3', [5, 14, 297], ['up']), vals('dig3', [0, 11, 495], ['down']), vals('dig3', [7, 16, 99], ['up'])],
    note: 'もとの、3けたの自然数を求める',
  },
  make: (t) =>
    until(() => {
      const x = t.ri(1, 9),
        y = t.ri(1, 9),
        m = t.ri(0, 9);
      return x !== y && vals('dig3', [m, x + m + y, 99 * Math.abs(x - y)], [y > x ? 'up' : 'down']);
    }),
  read: (v) => ({ m: rInt(v.f[0], '十の位の数', { min: 0, max: 9 }), s: rInt(v.f[1], '各位の数の和', { min: 1, max: 27 }), D: rInt(v.f[2], '入れかえた数とのちがい', { min: 1, max: 999 }), up: rOpt(v, 0, ['up', 'down'] as const) === 'up' }),
  text: (p) => `十の位が${p.m}の3けたの数、各位の和${p.s}、入れかえると${p.D}${p.up ? '大きい' : '小さい'}`,
  ask: (p) => `十の位の数が ${p.m} である3けたの自然数がある。各位の数の和は ${p.s} で、百の位の数と一の位の数を入れかえてできる数は、もとの数より ${p.D} だけ${p.up ? '大きい' : '小さい'}。もとの自然数を求めよう。`,
  start: () => 'もとの3けたの自然数を求める',
  solve(p) {
    const { m, s, D, up } = p,
      r = cramer(1, 1, s - m, -99, 99, up ? D : -D)!,
      { x, y } = r;
    const M = m ? `+${10 * m}` : '';
    /* 説明に使う例の、百の位と一の位。この問題の答え（と、入れかえた数）と同じにはしない */
    const hit = (a: number, b: number): boolean => (num(x) === a && num(y) === b) || (num(x) === b && num(y) === a);
    const [p1, q1] = hit(3, 2) ? [4, 1] : [3, 2],
      [p2, q2] = hit(1, 4) ? [2, 5] : [1, 4],
      e1 = `${p1}${m}${q1}`,
      e2 = `${p2}${m}${q2}`,
      e3 = `${q2}${m}${p2}`;
    const f = new Flow(new Simul(`x${m ? `+${m}` : ''}+y=${s}`, `100y${M}+x=100x${M}+y${up ? '+' : '-'}${D}`));
    const fig = (k: number, v: Kn = {}): Scene => {
      const [cx, cy] = [lab(v.x, 'x', k), lab(v.y, 'y', k)];
      const val = (a?: Rat, b?: Rat): string | null => (a && b ? nd(qadd(qmul(Q(100), a), qadd(Q(10 * m), b))) : null);
      return sheet(`もとの数は、百の位が ${v.x ? td(v.x) : k ? 'x' : '？'}、十の位が ${m}、一の位が ${v.y ? td(v.y) : k ? 'y' : '？'}。入れかえた数は、もとの数より ${D} ${up ? '大きい' : '小さい'}`, [
        (yy) => digits('o', yy, 'もとの数', [['百の位', cx, k ? 'a' : 'g', 'x'], ['十の位', `${m}`, 'b', 'm'], ['一の位', cy, k ? 'c' : 'g', 'y']], k >= 3 ? (val(v.x, v.y) ?? `100x${M}+y`) : k === 2 ? null : '？', { heads: true, hot: k === 3 }),
        (yy) => ({ els: [txt('c1', at(PW / 2, yy + 9), `"各位の数の和 " ${v.x ? nd(v.x) : k ? 'x' : '？'}+${m}+${v.y ? pd(v.y) : k ? 'y' : '？'} = ${s}`, { size: 14, bold: true, pen: k === 2 || v.on === 0 ? 'b' : 'g', ...(k === 2 || v.on === 0 ? { hot: true } : {}) })], h: yy + 20 }),
        (yy) => digits('s', yy, '入れかえた数', [['', k >= 4 ? cy : '？', k >= 4 ? 'c' : 'g', 'y'], ['', `${m}`, 'b', 'm'], ['', k >= 4 ? cx : '？', k >= 4 ? 'a' : 'g', 'x']], k >= 4 ? (val(v.y, v.x) ?? `100y${M}+x`) : k === 3 ? null : '？', { hot: k === 4 }),
        (yy) => relation(yy, 'もとの数', '入れかえた数', D, up, k === 5 || v.on === 1),
      ], { gap: 8 });
    };
    f.draw({ fig: fig(0), desc: `百の位と一の位が分からない。十の位は ${m} と分かっている` });
    f.let('百の位の数', '', '一の位の数', '', {
      fig: fig(1),
      quiz: askXY('百の位の数 と 一の位の数', [
        ['百の位の数 と 十の位の数', `十の位は ${m} と、もう分かっているよ`],
        ['もとの数 と 入れかえた数', '位ごとの数を文字にすると、入れかえた数も書けるよ'],
      ]),
      why: why('3けたなのに、文字は2つでいいの？', `十の位は ${m} と分かっているので、**分からない数は2つ**だけ。`, [{ text: '位の数を1つずつ文字にすれば、もとの数も、入れかえた数も書ける。' }]),
    });
    f.eq(0, {
      fig: fig(2),
      desc: `3つの位の数をたすと ${s}`,
      quiz: askE('「各位の数の和」の式は、どれ？', `x+${m}+y=${s}`, [
        m > 0 && [`x+y=${s}`, `十の位の ${m} も、わすれずにたそう`],
        [`100x+${10 * m}+y=${s}`, `${s} は「位の数の和」だよ。もとの数ではないね`],
        [`x+${m}-y=${s}`, '「和」は、たした数だよ'],
      ]),
    });
    f.put(name('もとの数', `100x${M}+y`), {
      label: 'もとの数を表す',
      goal: 'もとの数を、x、y の式で書く',
      desc: `100 が $x$ 個、10 が ${m} 個、1 が $y$ 個`,
      fig: fig(3),
      quiz: askE('もとの数を表す式は、どれ？', `100x+${10 * m}+y`, [
        m > 0 && [`100x+${m}+y`, `十の位の ${m} は、10 が ${m} 個という意味だよ`],
        [`x+${m}+y`, 'それは、各位の数の和だよ'],
        [`100y+${10 * m}+x`, '$x$ は、百の位の数だよ'],
      ]),
      why: why('なぜ、100x と書くの？', '百の位の数は、**100 が何個あるか**を表しているから。', [{ lines: [ctr(`${e1}=100×${p1}+10×${m}+${q1}`), ctr(`100×x+10×${m}+y=100x${M}+y`)], note: `${e1} は、100 が ${p1} 個、10 が ${m} 個、1 が ${q1} 個` }]),
    });
    f.put(name('入れかえた数', `100y${M}+x`), {
      label: '入れかえた数を表す',
      goal: '入れかえた数も、x、y の式で書く',
      desc: '百の位が $y$、一の位が $x$ になる。十の位はそのまま',
      fig: fig(4),
      why: why('入れかえると、何が変わるの？', '数字は同じでも、**いる位**が変わると、表す大きさが変わる。', [{ lines: [ctr(`${e1}=100×${p1}+10×${m}+${q1}`), ctr(`${q1}${m}${p1}=100×${q1}+10×${m}+${p1}`)], note: `十の位の ${m} は、動かない` }]),
    });
    f.eq(1, {
      fig: fig(5),
      desc: `入れかえた数は、もとの数より ${D} ${up ? '大きい' : '小さい'}`,
      quiz: askE(`「もとの数より ${D} ${up ? '大きい' : '小さい'}」の式は、どれ？`, `100y${M}+x=100x${M}+y${up ? '+' : '-'}${D}`, [
        [`100y${M}+x=100x${M}+y${up ? '-' : '+'}${D}`, `入れかえた数のほうが${up ? '大きい' : '小さい'}んだよね。もとの数に何をすると、同じになるかな？`],
        [`100y${M}+x=${D}`, `${D} は、2つの数の「ちがい」だよ`],
      ]),
      why: why('なぜ、もとの数のほうに書くの？', `大きいほうと小さいほうを等しくするために、もとの数${up ? 'に' : 'から'} ${D} を**${up ? 'たして' : 'ひいて'}**そろえる。`, [{ lines: ctr(up ? `${e3}=${e2}+297` : `${e2}=${e3}-297`), note: `たとえば、${e2} と ${e3} のちがいは 297` }]),
    });
    f.solve((v) => fig(6, v));
    const O = 100 * num(x) + 10 * m + num(y),
      W = 100 * num(y) + 10 * m + num(x);
    const dOk = (q: Rat): boolean => q.d === 1 && q.n >= 1 && q.n <= 9;
    const wf = whyFit('百の位と一の位は、**1 から 9 までの整数**でないと、3けたの数の入れかえにならない。', '解が $12$ や $[5/2]$ になったら、そんな数は無い。');
    if (!dOk(x) || !dOk(y)) {
      f.check([name('百の位', nd(x)), name('一の位', nd(y))], { ok: false, fig: fig(6, r), desc: '計算は合っている。でも、位の数として、おかしい', why: wf });
      if ([x, y].every((n) => n.d === 1 && n.n >= 0 && n.n <= 9)) return f.none(`この数だと、${x.n ? '一' : '百'}の位の数が 0 になり、3けたの数の入れかえにならない`, { desc: '式の解が、いつも答えになるとはかぎらない', check: x.n ? `もとの数を ${x.n}${m}0 とすると、入れかえた数は「0${m}${x.n}」。これは、3けたの数とは言えない。` : `もとの数が「0${m}${y.n}」になってしまう。これは、3けたの数とは言えない。` });
      return f.none('この数だと、位の数が 1 から 9 までの整数にならない', { desc: '式の解が、いつも答えになるとはかぎらない', check: `入れかえた数とのちがいは、いつも「百の位と一の位の差」の 99 倍になる。${D % 99 ? `${D} は 99 の倍数ではないので、こうなる数は無い` : `${D}÷99＝${D / 99} だから、差は ${D / 99} のはず。和の条件と合う組が無い`}。` });
    }
    f.check([name('もとの数', `${O}`), name('入れかえた数', `${W}=${O}${up ? '+' : '-'}${D}`)], { fig: fig(6, r), desc: `各位の数の和は ${x.n}＋${m}＋${y.n}＝${s}。入れかえると ${D} ${up ? '大きい' : '小さい'}`, why: wf });
    f.answer(`**${O}**`, {
      desc: `百の位が ${x.n}、十の位が ${m}、一の位が ${y.n}`,
      quiz: askAns(`${O}`, [
        [`${W}`, 'それは、入れかえた数だよ'],
        [`${10 * x.n + y.n}`, `十の位の ${m} も入れて、3けたの数にしよう`],
        [`$x=${x.n}$、$y=${y.n}$`, 'きかれているのは、3けたの自然数だよ'],
      ]),
    });
    return f.done(`べつの見方：入れかえた数とのちがいは、いつも「百の位と一の位の差」の 99 倍になる。${D}÷99＝${D / 99} で、${Math.max(x.n, y.n)}−${Math.min(x.n, y.n)}＝${Math.abs(x.n - y.n)} と合う。`);
  },
};

/* ---- grid：ます目 ---- */

interface GridP {
  a: number;
  c: number;
  f: number;
  d: number;
}
const sgn = (n: number): string => (n < 0 ? `(${n})` : `${n}`);
const addAll = (...ts: (string | number)[]): string => ts.map((t, i) => (typeof t === 'number' ? (i ? (t < 0 ? `+(${t})` : `+${t}`) : `${t}`) : i ? `+${t}` : t)).join('');
export const grid: Word<GridP> = {
  kind: {
    k: 'grid',
    name: 'ます目に数を入れる',
    group: '数の問題',
    sub: 'たして同じになるます目',
    form: 'たて3、よこ3のます目がある。\n上の行は、左から x、{0}、y。\n下の行は、左から {1}、{2}、{3}。\n上の行・下の行・ななめ2本の\n3つの数の和が、どれも等しい',
    f: ['上の行のまん中', '下の行の左', '下の行のまん中', '下の行の右'].map((n) => ({ name: n, ops: '-', size: 's' as const })),
    ex: [vals('grid', [9, 2, 1, 6]), vals('grid', [-2, 3, 4, -5]), vals('grid', [7, 8, 3, 4])],
    note: 'x、y にあてはまる数を求める',
  },
  make: (t) =>
    until(() => {
      const x = t.ri(-6, 12),
        y = t.ri(-6, 12),
        d = t.ri(-6, 12);
      const c = d + x - y,
        f = t.ri(-6, 12),
        a = c + f + d - x - y;
      const all = [x, y, a, c, f, d];
      return x !== y && all.every((n) => n >= -9 && n <= 15) && new Set(all).size === 6 && vals('grid', [a, c, f, d]);
    }),
  read: (v) => {
    const [a, c, f, d] = v.f.map((x, i) => rInt(x, grid.kind.f[i].name, { min: -999, max: 999 }));
    return { a, c, f, d };
  },
  text: (p) => `ます目：上の行 x、${td(p.a)}、y、下の行 ${td(p.c)}、${td(p.f)}、${td(p.d)}`,
  ask: (p) => `図のようなます目に、数を1つずつ入れる。**上の行・下の行・ななめの2本**の、3つの数の和がどれも等しくなるようにする。上の行は左から $x$、$${p.a}$、$y$、下の行は左から $${p.c}$、$${p.f}$、$${p.d}$。$x$ と $y$ を求めよう。`,
  start: () => 'x と y にあてはまる数を求める',
  solve(p) {
    const { a, c, f: b, d } = p,
      S = c + b + d;
    const r = cramer(1, 1, S - a, 1, -1, c - d)!,
      { x, y } = r;
    const f = new Flow(new Simul(`x+y=${S - a}`, `x-y=${c - d}`));
    const C = 46,
      X0 = 42;
    const fig = (k: number, v: Kn = {}): Scene => {
      const els: El[] = [];
      const line1 = k === 2 || k === 3 || v.on === 0,
        line2 = k === 4 || k === 5 || v.on === 1;
      const fill = (i: number, j: number): Pen | null => {
        if (line1 && i === 0) return 'b';
        if (line1 && i === 2) return 'd';
        if (line2 && i === j && i !== 1) return 'b';
        if (line2 && i + j === 2 && i !== 1) return 'd';
        if (line2 && i === 1 && j === 1) return 'g';
        return null;
      };
      const mid = v.x && v.y ? nd(qsub(Q(S - d), v.x)) : null;
      const cell = [[v.x ? nd(v.x) : 'x', `${a}`, v.y ? nd(v.y) : 'y'], [null, mid ?? (k >= 4 ? 'm' : null), null], [`${c}`, `${b}`, `${d}`]];
      cell.forEach((row, i) =>
        row.forEach((s, j) => {
          const p1 = fill(i, j);
          els.push(boxAt(`g${i}${j}`, X0 + j * C, 8 + i * C, C, C, { pen: p1 ?? 'g', w: 1.8, fill: p1 ? 0.22 : 0.02, enter: 'none' }));
          if (s) els.push(txt(`g${i}${j}t`, at(X0 + (j + 0.5) * C, 8 + (i + 0.5) * C), s, { size: 17, bold: true, ...(s === mid && !(k >= 4 && !mid) && i === 1 ? { pen: 'g' as Pen } : i === 0 && j === 0 ? { pen: 'a' as Pen } : i === 0 && j === 2 ? { pen: 'c' as Pen } : {}) }));
        }),
      );
      const T = v.x && v.y ? nd(Q(S)) : null;
      const say: [string, string, Pen][] = line2 || (k >= 6 && !line1 && !T)
        ? [['左上からのななめ', `x${k >= 5 ? '' : '+m'}+${sgn(d)}`, 'b'], ['右上からのななめ', `y${k >= 5 ? '' : '+m'}+${sgn(c)}`, 'd']]
        : [['上の行', T ?? `x+${sgn(a)}+y`, 'b'], ['下の行', k >= 3 ? `${S}` : `${sgn(c)}+${sgn(b)}+${sgn(d)}`, 'd']];
      if (k < 2) els.push(...['上の行', '下の行', 'ななめの2本', '和が、どれも等しい'].map((t, i) => txt(`w${i}`, at(262, 30 + i * 30), t, { size: i < 3 ? 14 : 13.5, bold: true, ...(i < 3 ? { pen: 'g' as Pen } : {}) })));
      else say.forEach(([t, e, pen], i) => els.push(txt(`s${i}`, at(262, 24 + i * 72), t, { size: 13, bold: true, pen }), txt(`s${i}e`, at(262, 46 + i * 72), e, { size: 15, bold: true })));
      if (k >= 2) els.push(txt('se', at(262, 71), '"＝"', { size: 16, bold: true, pen: 'g' }));
      return sheet(`3×3のます目。上の行 ${v.x ? td(v.x) : 'x'}、${td(a)}、${v.y ? td(v.y) : 'y'}。下の行 ${td(c)}、${td(b)}、${td(d)}`, [() => ({ els, h: 154 })]);
    };
    f.draw({ fig: fig(0), desc: '和が等しいのは、上の行・下の行・ななめの2本' });
    f.put(ctr(`#a{x}+${sgn(a)}+#c{y}=${addAll(c, b, d)}`), {
      label: '行の和をくらべる',
      goal: '上の行と下の行から、等しい関係を見つける',
      desc: '上の行の和と、下の行の和が等しい。下の行は、数がぜんぶ分かっている',
      fig: fig(2),
      quiz: askT('$x$ と $y$ が両方入った上の行を、どことくらべる？', '数がぜんぶ分かっている、下の行', [
        ['まん中の行', 'まん中の行の和は、等しいとは書いていないよ'],
        ['まん中の、たての列', 'たての列の和は、等しいとは書いていないよ'],
      ]),
      why: why('なぜ、下の行とくらべるの？', '下の行は、3つの数が**ぜんぶ分かっている**。だから、和が何になるかが分かる。', [{ lines: ctr(`${addAll(c, b, d)}=${S}`), note: `上の行も、ななめの2本も、和は $${S}$ になる` }]),
    });
    f.put(ctr(a ? `#a{x}+${sgn(a)}+#c{y}=${S}` : `#a{x}+0+#c{y}=${S}`), {
      label: '下の行の和を計算する',
      goal: '右辺を、1つの数にする',
      desc: `$${addAll(c, b, d)}=${S}$。4つの和は、どれも $${S}$ になる`,
      fig: fig(3),
    });
    f.eq(0, {
      label: '1つめの式を整理する',
      goal: '文字の項を左辺、数を右辺にする',
      fig: fig(3),
      desc: a ? `上の行のまん中の $${a}$ を、右辺へ移項する。$${S}${a > 0 ? `-${a}` : `+${-a}`}=${S - a}$` : '上の行のまん中は 0。たしても変わらないので、書かなくてよい',
      quiz: askE('整理すると、どうなる？', `x+y=${S - a}`, [
        a !== 0 && [`x+y=${S + a}`, '移項すると、符号が変わるよ'],
        a !== 0 && [`x+y=${S}`, `上の行のまん中にある数も、和に入っているよ`],
        a === 0 && [`x-y=${S}`, '3つの数を「たした」和だよ'],
      ]),
      ...(a ? { why: why('まん中の数は、なぜ右辺へ動かせるの？', `両辺に同じ計算をしても、**等しいまま**。左辺の $${a}$ が消えるように、両辺に $${a > 0 ? `-${a}` : `+${-a}`}$ を書きたす。`, [{ lines: [ctr(`x+${sgn(a)}+y=${S}`), ctr(`x+${sgn(a)}+y${a > 0 ? `-${a}` : `+${-a}`}=${S}${a > 0 ? `-${a}` : `+${-a}`}`)], note: `左辺の数は、合わせて 0 になって消える` }]) } : {}),
    });
    f.put(ctr(`#a{x}+m+${sgn(d)}=#c{y}+m+${sgn(c)}`), {
      label: 'ななめの和をくらべる',
      goal: 'ななめの2本から、もう1つ等しい関係を見つける',
      desc: 'まん中の数は分からないので、$m$ としておく。どちらのななめにも入っている',
      fig: fig(4),
      quiz: askT('もう1つの等しい関係は、どこにある？', 'ななめの2本の和', [
        ['上の行と、まん中の行の和', 'まん中の行は、数が1つも分かっていないよ'],
        ['上の行のまん中と、下の行のまん中', 'たての列の和は、等しいとは書いていないよ'],
      ]),
      why: why('まん中の数が分からないのに、いいの？', 'まん中の数は、**両方のななめに同じように入っている**。だから、両辺からひいて消せる。', [{ lines: [ctr(`x+m+${sgn(d)}=y+m+${sgn(c)}`), ctr(`x+${sgn(d)}=y+${sgn(c)}`)], note: '等しいものから、同じ $m$ をひいても、等しいまま' }]),
    });
    f.put(ctr(`#a{x}+${sgn(d)}=#c{y}+${sgn(c)}`), {
      label: 'まん中の数を消す',
      goal: '分からない m を、式からなくす',
      desc: '両辺に同じ $m$ があるので、両辺からひくと消える',
      fig: fig(5),
      quiz: askT('$m$ を消すには、どうする？', '両辺から $m$ をひく', [
        ['左辺だけから $m$ をひく', '片方だけからひくと、等しくなくなるよ'],
        ['$m$ を 0 とする', 'まん中の数が 0 とは、どこにも書いていないよ'],
      ]),
      why: why('m がいくつか分からなくても、消えるの？', '**同じ数**を両辺からひくので、$m$ がどんな数でも、等しいまま。', [{ lines: [ctr('3+m+1=2+m+2'), ctr('3+1=2+2')], note: 'たとえば $m=5$ なら、上は 9 ＝ 9、下は 4 ＝ 4。$m=100$ でも、同じように成り立つ' }]),
    });
    f.eq(1, {
      label: '2つめの式を整理する',
      goal: '文字の項を左辺、数を右辺にする',
      fig: fig(5),
      desc: `$y$ を左辺へ、$${d}$ を右辺へ移項する。右辺は $${c}${d < 0 ? `+${-d}` : `-${d}`}=${c - d}$`,
      quiz: askE('整理すると、どうなる？', `x-y=${c - d}`, [
        [`x-y=${c + d}`, '数の項も、移項すると符号が変わるよ'],
        [`x+y=${c - d}`, '$y$ も、移項すると符号が変わるよ'],
        [`x-y=${d - c}`, '右辺に来るのは、どちらの数で、符号はどうなるかな？'],
      ]),
    });
    f.solve((v) => fig(6, v));
    const mid = qsub(Q(S - d), x);
    f.check([name('上の行', `${nd(x)}+${sgn(a)}+${pd(y)}=${S}`), name('左上からのななめ', `${nd(x)}+${pd(mid)}+${sgn(d)}=${S}`), name('右上からのななめ', `${nd(y)}+${pd(mid)}+${sgn(c)}=${S}`)], {
      fig: fig(6, r),
      desc: `まん中の数は $${nd(mid)}$ になる。上の行もななめの2本も、和は下の行と同じ $${S}$`,
      why: whyFit('この問題の数は、負の数や分数でもよい。だから、**和がぜんぶ等しくなるか**を確かめる。', '上の行だけでなく、ななめの2本も計算しておくと、写しまちがいに気づける。'),
    });
    f.answer(`$x=${nd(x)}$、$y=${nd(y)}$`, {
      goal: 'x と y にあてはまる数を答える',
      desc: '$x$、$y$ にあてはまる数がきかれているので、このまま答える',
      quiz: askAns(`$x=${nd(x)}$、$y=${nd(y)}$`, [
        !(x.n === y.n && x.d === y.d) && [`$x=${nd(y)}$、$y=${nd(x)}$`, '$x$ は、左上のますの数だよ'],
        [`$x+y=${S - a}$`, '$x$ と $y$ を、1つずつ答えよう'],
      ]),
    });
    return f.done(`べつの見方：「上の行と下の行」の和も、「ななめの2本」の和も $${sgn(S)}×2=${2 * S}$。四すみの数はどちらにも入るので、まん中の列の上と下の和は、まん中の数の2つ分になるはず。$${a}+${sgn(b)}=${a + b}$、$${pd(mid)}×2=${nd(qmul(mid, Q(2)))}$ で合う。`);
  },
};
