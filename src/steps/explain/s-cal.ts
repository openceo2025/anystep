/* カレンダーや、1段の個数が決まった数の表（cal）。
 *
 * 見せ方：わくが表の上を動く → わくの中を大きくして n の式にする → 上下・左右のずれが消し合って、全部同じ数になる。 */
import { UserError } from '../../core/step.ts';
import { choose, steps, why, type Ng } from '../../kit/build.ts';
import { calc, calc0, ctr, say } from '../../kit/line.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import type { Pen, Scene } from '../../figure/scene.ts';
import { gcd } from '../../core/rational.ts';
import { bits, multi, mulNg, mxOf, pol, Shiki, sumBits, type Job, type Part } from './core.ts';
import { calFig, colOf } from './figs.ts';
import { whyExample, whySheet } from './whys.ts';

export const SHAPE = {
  row: { t: '横にならんだ3つの数', at: [[-1, 0], [0, 0], [1, 0]], pos: ['左', '真ん中', '右'] },
  col: { t: 'たてにならんだ3つの数', at: [[0, -1], [0, 0], [0, 1]], pos: ['上', '真ん中', '下'] },
  dr: { t: '右下へななめの3つの数', at: [[-1, -1], [0, 0], [1, 1]], pos: ['左上', '真ん中', '右下'] },
  dl: { t: '左下へななめの3つの数', at: [[1, -1], [0, 0], [-1, 1]], pos: ['右上', '真ん中', '左下'] },
  cross: { t: '十字の5つの数', at: [[0, -1], [-1, 0], [0, 0], [1, 0], [0, 1]], pos: ['上', '左', '真ん中', '右', '下'] },
  nine: { t: '3×3 の9つの数', at: [-1, 0, 1].flatMap((r) => [-1, 0, 1].map((c) => [c, r])), pos: ['左上', '上', '右上', '左', '真ん中', '右', '左下', '下', '右下'] },
  sq: { t: '2×2 の4つの数', at: [[0, 0], [1, 0], [0, 1], [1, 1]], pos: ['左上', '右上', '左下', '右下'] },
  x: { t: '2×2 のななめの2組', at: [[0, 0], [1, 0], [0, 1], [1, 1]], pos: ['左上', '右上', '左下', '右下'] },
} as const;
export type ShapeId = keyof typeof SHAPE;
const isSq = (id: ShapeId): boolean => id === 'sq' || id === 'x';

/** その位置に、わくがおけるか */
export function fits(w: number, id: ShapeId, c: number): boolean {
  const max = w === 7 ? 31 : 99;
  return SHAPE[id].at.every(([dx, dy]) => {
    const n = c + dy * w + dx,
      col = colOf(c, w) + dx;
    return n >= 1 && n <= max && col >= 0 && col < w;
  });
}
const PENS3: Record<string, Pen> = { '0': 'a', v: 'd', h: 'c', d1: 'b', d2: 'e' };

export function calJob(w: number, id: ShapeId, c: number): Job {
  const S0 = SHAPE[id];
  const cal = w === 7;
  const offs = S0.at.map(([dx, dy]) => dy * w + dx);
  const table = cal ? 'カレンダー' : `1段に ${w} 個ずつ数をならべた表`;
  const sq = isSq(id);
  const anchor = sq ? '左上の数' : '真ん中の数';
  const m = offs.length;
  const es = offs.map((d) => mxOf(pol({ n: 1, '': d })));
  const pens: Pen[] = S0.at.map(([dx, dy]) => (id === 'x' ? (dx === dy ? 'a' : 'c') : sq ? (dx === dy ? 'a' : 'c') : dx === 0 && dy === 0 ? PENS3['0'] : dx === 0 ? PENS3.v : dy === 0 ? PENS3.h : dx === dy ? PENS3.d1 : PENS3.d2));
  /* 例を3つ：打った場所と、わくがおけるほかの2か所。和がたまたま同じ数の倍数にならないように選ぶ */
  const p = sumBits(bits(es));
  const k = p.reduce((g, t) => gcd(g, Math.abs(t.c.n)), 0);
  const sumAt = (x: number): number => offs.reduce((s, d) => s + x + d, 0);
  const all = Array.from({ length: 99 }, (_, i) => i + 1).filter((x) => x !== c && fits(w, id, x));
  const near = all.filter((x) => cal || Math.abs(x - c) <= 2 * w);
  const pick = (near.length > 1 ? near : all).flatMap((x, i, a) => a.slice(i + 1).map((y) => [x, y] as const));
  const [c2, c3] = pick.find(([x, y]) => Math.abs(x - y) > 2 && Math.abs(x - c) > 1 && [c, x, y].map(sumAt).reduce((a, b) => gcd(a, b), 0) === k) ?? pick.find(([x, y]) => [c, x, y].map(sumAt).reduce((a, b) => gcd(a, b), 0) === k) ?? [c, c];
  const cs = [...new Set([c, c2, c3])];
  const ns = (x: number): number[] => offs.map((d) => x + d);
  const fNum = (x: number): Scene => calFig({ w, offs, c: x, stage: 'num', pens: id === 'x' ? pens : undefined, alt: `${table}で、${ns(x).join('、')} を囲んだ図` });
  const fLet = calFig({ w, offs, c, stage: 'let', names: es, pens, alt: `囲んだ数を、${anchor} n を使って表した図` });
  const avg = offs.reduce((a, b) => a + b, 0) / m;
  const flatE = mxOf(pol({ n: 1, '': Number.isInteger(avg) ? avg : 0 }));
  const fFlat = Number.isInteger(avg) ? calFig({ w, offs, c, stage: 'flat', names: offs.map(() => flatE), pens, alt: `ずれが消し合って、全部 ${flatE} になった図` }) : fLet;
  const what = `囲んだ${m}つの数の和`;
  const intro = [`${anchor}を $n$ とすると、`, `${S0.pos.map((q, i) => (offs[i] ? `${q}は $${es[i]}$` : '')).filter(Boolean).join('、')} と表せる。`];
  const mainI = offs.findIndex((d) => Math.abs(d) >= w);
  const far = mainI >= 0 ? mainI : offs.findIndex((d) => d);
  const letQ = choose(`${anchor}を $n$ とすると、${S0.pos[far]}の数は？`, `$${es[far]}$`, [
    Math.abs(offs[far]) >= w ? [`$n${offs[far] < 0 ? '-' : '+'}1$`, `1段上や下に行くと、数はいくつ変わる？`] : [`$n${offs[far] < 0 ? '+' : '-'}1$`, '左へ行くと小さく、右へ行くと大きくなるよ'],
    [`$n${offs[far] < 0 ? '+' : '-'}${Math.abs(offs[far])}$`, `${S0.pos[far]}の数は、$n$ より大きい？ 小さい？`],
    cal ? null : [`$n${offs[far] < 0 ? '-' : '+'}7$`, `この表は、1段に ${w} 個だよ`],
    [`$${Math.abs(offs[far]) + 1}n$`, '図の数でたしかめよう。何倍、ではなくて、いくつちがう？'],
  ]);
  const whyL = why(`なぜ、1段下は $+${w}$ なの？`, `1段に ${w} 個ならんでいるから、同じ列の1段下は、${w} 個あとの数になる。`, [{ fig: calFig({ w, offs: [-w, 0, w].filter((d) => fits(w, 'col', c) || d === 0), c, stage: 'num', alt: '同じ列の、上下の数を囲んだ図' }), note: fits(w, 'col', c) ? `$${c}$ の上は $${c - w}$、下は $${c + w}$` : `$${c}$ の1段下は $${c + w}$` }, { text: `右どなりは $+1$、左どなりは $-1$。ななめは、段の分と、となりの分を合わせる。` }], cal ? undefined : `カレンダーは7個ずつ。この表は ${w} 個ずつ。1段の個数を、はじめにたしかめよう。`);

  return {
    text: `${cal ? 'カレンダー' : `1段${w}個の表`}で囲んだ${S0.t}の和`,
    ask: {
      text: id === 'x' ? `${table}で、図のように4つの数を囲む。\n左上と右下の和と、右上と左下の和には、どんな関係があるか。文字を使って説明しよう。` : `${table}で、図のように${S0.t}を囲む。\n${what}は、どんな数になるか。文字を使って説明しよう。`,
    },
    start: 'わくを動かしても、いつでもいえることをさがす',
    solve() {
      const b = steps(),
        S = new Shiki(b);
      const nx = ns(c);
      const st = `${table}で、${S0.t}を囲んだ`;
      b.start(id === 'x' ? [calc0(`${nx[0]}+${nx[3]}`), calc0(`${nx[1]}+${nx[2]}`)] : nx.length > 5 ? ctr(`${nx[0]}+${nx[1]}+"…"+${nx[8]}`) : calc0(nx.join('+')), { label: '問題を読む', goal: '囲んだ数の和を、予想する', desc: id === 'x' ? '青のます2つの和と、緑のます2つの和をくらべる' : st, fig: fNum(c) });
      if (id === 'x') {
        S.example(cs.map((x) => `${x}+${x + w + 1}=${2 * x + w + 1}, " "${x + 1}+${x + w}=${2 * x + w + 1}`), { desc: 'どの場所でも、2つの和は等しい', quiz: choose(`$${nx[0]}+${nx[3]}$ と $${nx[1]}+${nx[2]}$ をくらべると？`, '等しい', [['左上と右下の和のほうが大きい', '2つとも計算して、くらべよう'], ['右上と左下の和のほうが大きい', '2つとも計算して、くらべよう']]), fig: fNum(cs[cs.length - 1]), why: whyExample() });
        S.letters(intro, { desc: '右へ1つで $+1$、' + `下へ1段で $+${w}$`, quiz: letQ, fig: fLet, why: whyL });
        const A = bits([es[0], es[3]]),
          B = bits([es[1], es[2]]);
        const r = mxOf(sumBits(A));
        S.setup(A, { goal: '青のます2つの和を、計算する', desc: '左上と右下をたす', head: '左上と右下の和は、' });
        S.simplify(A, { why: null });
        S.setup(B, { goal: '緑のます2つの和を、計算する', desc: '右上と左下をたす', head: '右上と左下の和は、' });
        S.simplify(B, { why: null });
        const l = [say(`どちらも $${r}$ だから、2つの和は等しい。`)];
        S.A.push(...l);
        b.add(l, { label: '結論を書く', goal: '2つの式をくらべて、言葉で書く', desc: '同じ式になったから、$n$ がどんな数でも等しい', quiz: choose('2つの和が、いつでも等しいといえるのは？', '文字で計算して、同じ式になったから', [['3つの場所で、たしかめたから', 'ほかの場所では、どうかな？ 例だけでは、全部は言えないよ'], ['どちらも偶数になるから', '偶数どうしでも、等しいとはかぎらないよ']]), why: why('なぜ、等しくなるの？', '左上から右下へは「右1つと下1段」。右上と左下は、その「右1つ」と「下1段」を、2つの数で分けて持っているだけ。', [{ lines: [ctr(`n+(n+1+${w})`), ctr(`(n+1)+(n+${w})`)], note: `どちらにも、$n$ が2つと、$1$ と $${w}$ が1つずつある` }]), fig: fLet, fresh: true });
        b.add(S.A, { label: '答案にまとめる', goal: 'テストに書く形に、つなげて書く', desc: '「文字で表す → 計算 → 結論」の順', why: whySheet(), fresh: true });
        return b.done({ answer: 'ななめの2組の和は、いつでも等しい', check: `図の数でたしかめると、$${nx[0]}+${nx[3]}=${nx[0] + nx[3]}$、$${nx[1]}+${nx[2]}=${nx[1] + nx[2]}$。式の $${r}$ に $n=${c}$ を入れても、$${2 * c + w + 1}$。`, doneGoal: '「いつでも」といえた！' });
      }
      S.example(cs.map((x) => (m > 5 ? `${ns(x)[0]}+"…"+${ns(x)[m - 1]}=${sumAt(x)}` : `${ns(x).join('+')}=${sumAt(x)}`)), {
        desc: sq ? `$${cs.map((x) => `${sumAt(x)}=${k}×${sumAt(x) / k}`).join('$、$')}$` : `どれも、真ん中の数の $${k}$ 倍。$${cs.map((x) => `${sumAt(x)}=${k}×${x}`).join('$、$')}$`,
        quiz: choose(`和 $${cs.map(sumAt).join('$、$')}$ に、共通するのは？`, multi(k), [...mulNg(cs.map(sumAt), k, [2 * k, 7, 4, 5, 2, 3, 10]), ['共通することはない', `${k} でわってみよう`]]),
        fig: fNum(cs[cs.length - 1]),
        why: whyExample(),
      });
      S.letters(intro, { desc: sq ? `右へ1つで $+1$、下へ1段で $+${w}$` : id === 'row' ? '右へ1つで $+1$、左へ1つで $-1$' : `下へ1段で $+${w}$、上へ1段で $-${w}$${S0.at.some(([dx]) => dx) ? '。右へ1つで $+1$' : ''}`, quiz: letQ, fig: fLet, why: whyL });
      const bs = bits(es);
      S.setup(bs, { goal: `${m}つの数を、全部たす`, desc: '式の1つ1つが、図のますに対応している', head: `${what}は、` });
      S.simplify(bs, {
        fig: fFlat,
        desc: sq ? (Number.isInteger(avg) ? `でこぼこをならすと、$${flatE}$ が4つ分` : `$n$ が4つと、$1+${w}+${w + 1}=${2 * w + 2}$`) : '同じ色のますの $+$ と $-$ が、消し合う。残るのは $n$ だけ',
        why: sq ? undefined : why('なぜ、数の項が消えるの？', '真ん中をはさんで反対がわにある2つは、「同じだけ大きい数」と「同じだけ小さい数」だから。', [{ play: [fLet, fFlat], note: '同じ色のますどうしで、大きい分を小さいほうへ移すと、どれも $n$ になる' }, { lines: [calc0(`(n-${Math.abs(offs[0])})+(n+${Math.abs(offs[0])})`), calc('2n')] }]),
      });
      const ins = S.factor(p, k, { why: sq ? undefined : null });
      const mid = sq ? '' : `真ん中の数の ${k} 倍`;
      S.conclude({ inner: ins, k, is: multi(k), what, ends: `${multi(k)}になる`, ...(ins === 'n' ? { full: `${k}n` } : {}) });
      const wrong: Ng[] = sq
        ? [[`囲んだ4つの数は、どれも${multi(k)}になる`, `${k}の倍数なのは、1つ1つの数ではなくて「和」だよ`], ...(k === 2 ? [[`${what}は、4の倍数になる`, `$2(${ins})$ の、かっこの中は奇数かもしれないよ`] as Ng] : [])]
        : [[`真ん中の数は、${multi(k)}になる`, `$n$ は、どんな整数でもよかったね`], [`${what}は、真ん中の数と同じになる`, `式は $${k}n$。$n$ の何倍かな？`]];
      S.sheet({ what, ends: `${multi(k)}になる`, wrong });
      const t = all.find((x) => !cs.includes(x)) ?? c;
      return b.done({
        answer: `${multi(k)}になる${mid ? `（${mid}）` : ''}`,
        check: `わくを、${anchor}が $${t}$ の所へ動かすと、和は $${sumAt(t)}=${k}×${sumAt(t) / k}$。${mid ? '真ん中を見れば、たし算をしなくても和が分かる！' : `たしかに${multi(k)}。`}`,
        doneGoal: '「いつでも」といえた！',
      });
    },
  };
}

export const CAL: Part[] = [
  {
    kind: {
      k: 'cal',
      name: 'カレンダー・数の表',
      group: '表・図形',
      sub: '囲んだ数の和のきまり',
      form: '1段に {0} 個ずつならぶ数の表で、\n{a}を囲む。\n和は、どんな数？\n（図の、真ん中か左上の数 {1}）',
      f: [{ name: '1段の個数', ops: '', size: 's' }, { name: '真ん中か左上の数', ops: '', size: 's' }],
      o: [{ name: '囲み方', items: (Object.keys(SHAPE) as ShapeId[]).map((v) => ({ v, t: SHAPE[v].t })) }],
      ex: [vals('cal', [7, 15], ['col']), vals('cal', [7, 17], ['cross']), vals('cal', [6, 8], ['sq']), vals('cal', [7, 13], ['x']), vals('cal', [10, 25], ['dr']), vals('cal', [7, 16], ['nine'])],
      note: 'カレンダーは 7 個。2×2 のときは左上の数、ほかは真ん中の数を入れる',
      preview: (v) => {
        try {
          const w = rInt(v.f[0], '1段の個数', { min: 4, max: 10 }),
            id = rOpt(v, 0, Object.keys(SHAPE) as ShapeId[]),
            c = rInt(v.f[1], '数', { min: 1, max: 99 });
          return fits(w, id, c) ? calFig({ w, offs: SHAPE[id].at.map(([dx, dy]) => dy * w + dx), c, stage: 'num', alt: '囲んだ数の図' }) : null;
        } catch {
          return null;
        }
      },
    },
    read(v) {
      const w = rInt(v.f[0], '1段の個数', { min: 4, max: 10 });
      const id = rOpt(v, 0, Object.keys(SHAPE) as ShapeId[]);
      const c = rInt(v.f[1], isSq(id) ? '左上の数' : '真ん中の数', { min: 1, max: w === 7 ? 31 : 99 });
      if (!fits(w, id, c)) {
        const list = Array.from({ length: 99 }, (_, i) => i + 1).filter((x) => fits(w, id, x));
        const good = list.reduce((a, x) => (Math.abs(x - c) < Math.abs(a - c) ? x : a), list[0]);
        throw new UserError(`${isSq(id) ? '左上' : '真ん中'}を ${c} にすると、わくが${w === 7 ? 'カレンダー' : '表'}からはみ出します。たとえば ${good} にしてください`);
      }
      return calJob(w, id, c);
    },
  },
];
