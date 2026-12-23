/* カレンダーの数。右へ 1、下へ 7 増えることから、かこんだ数を n で表し、和を式にする。 */
import { why, type Ng } from '../../kit/build.ts';
import { ctr, eq, type Line } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { at, boxAt as box, paper, PW } from '../../figure/chart.ts';
import { txt, type El, type Scene } from '../../figure/scene.ts';
import { chooseVal, lin, steps } from './base.ts';
import { solveRev, type Word } from './solve.ts';

export const WEEK = ['日', '月', '火', '水', '木', '金', '土'];
export const WV = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
interface Frame {
  name: string;
  /** まん中（2×2 は左上）からの、[たての段, よこの列] */
  at: [number, number][];
}
export const FR: Record<string, Frame> = {
  h3: { name: '横に3つ', at: [[0, -1], [0, 0], [0, 1]] },
  v3: { name: 'たてに3つ', at: [[-1, 0], [0, 0], [1, 0]] },
  dr: { name: 'ななめ（右下へ）に3つ', at: [[-1, -1], [0, 0], [1, 1]] },
  dl: { name: 'ななめ（左下へ）に3つ', at: [[-1, 1], [0, 0], [1, -1]] },
  x5: { name: '十字の形に5つ', at: [[-1, 0], [0, -1], [0, 0], [0, 1], [1, 0]] },
  sq4: { name: '正方形の形に4つ', at: [[0, 0], [0, 1], [1, 0], [1, 1]] },
  sq9: { name: '正方形の形に9つ', at: [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 0], [0, 1], [1, -1], [1, 0], [1, 1]] },
};
const off = (a: readonly [number, number]): number => a[0] * 7 + a[1];
const nx = (o: number): string => lin(1, o);
/** この月（31日まで）で、n をまん中にしてかこめるか */
export function fits(id: string, w: number, n: number): 'ok' | 'range' | 'edge' {
  const col = (w + n - 1) % 7;
  if (n < 1 || n > 31 || FR[id].at.some((a) => n + off(a) < 1 || n + off(a) > 31)) return 'range';
  return FR[id].at.every((a) => col + a[1] >= 0 && col + a[1] <= 6) ? 'ok' : 'edge';
}
const DAYS = 31;
/** カレンダーの図。n を書くと、その場所をかこむ */
export function calFig(w: number, id: string | null, n = 0, o: { row?: number; col?: number; bad?: boolean } = {}): Scene {
  const cw = 44,
    rh = 27,
    x0 = (PW - 7 * cw) / 2;
  const els: El[] = [];
  WEEK.forEach((t, i) => els.push(txt(`w${i}`, at(x0 + (i + 0.5) * cw, 9), t, { size: 13, pen: i === 0 ? 'e' : i === 6 ? 'a' : 'g' })));
  const pos = (d: number): [number, number] => {
    const k = w + d - 1;
    return [x0 + (k % 7) * cw, 21 + Math.floor(k / 7) * rh];
  };
  const hl = id ? FR[id].at.map((a) => n + off(a)) : [];
  hl.forEach((d, i) => {
    if (d < 1 || d > DAYS) return;
    const [x, y] = pos(d);
    els.push(box(`h${i}`, x + 2, y + 1, cw - 4, rh - 2, { pen: o.bad ? 'e' : d === n ? 'b' : 'a', fill: 0.2, w: 1.8 }));
  });
  for (let d = 1; d <= DAYS; d++) {
    const [x, y] = pos(d);
    const c = (w + d - 1) % 7,
      r = Math.floor((w + d - 1) / 7);
    const on = o.row === r || o.col === c;
    els.push(txt(`d${d}`, at(x + cw / 2, y + rh / 2), `${d}`, { size: 15, ...(hl.includes(d) ? { bold: true, pen: o.bad ? 'e' : d === n ? 'b' : 'a' } : on ? { bold: true, pen: 'c' } : hl.length || o.row !== undefined ? { o: 0.55 } : {}) }));
  }
  const last = Math.floor((w + DAYS - 1) / 7);
  return paper(els, 24 + (last + 1) * rh, `1日が${WEEK[w]}曜日のカレンダー${hl.length ? `。${hl.filter((d) => d > 0 && d <= DAYS).join('、')} をかこんである` : ''}`);
}
/** かこんだ所だけを大きくして、n の式で書いた図 */
export function exprFig(id: string, o: { sum?: boolean; ask?: boolean } = {}): Scene {
  const f = FR[id];
  const rs = f.at.map((a) => a[0]),
    cs = f.at.map((a) => a[1]);
  const r0 = Math.min(...rs),
    c0 = Math.min(...cs),
    nr = Math.max(...rs) - r0 + 1,
    nc = Math.max(...cs) - c0 + 1;
  const cw = 70,
    rh = 40,
    x0 = (PW - nc * cw) / 2,
    y0 = 12;
  const els: El[] = [];
  f.at.forEach((a, i) => {
    const x = x0 + (a[1] - c0) * cw,
      y = y0 + (a[0] - r0) * rh,
      k = off(a);
    els.push(box(`h${i}`, x + 2, y + 2, cw - 4, rh - 4, { pen: k === 0 ? 'b' : 'a', fill: 0.18, w: 1.8 }));
    els.push(txt(`e${i}`, at(x + cw / 2, y + rh / 2), k === 0 ? 'n' : o.sum ? `n#e{${k > 0 ? '+' : '-'}${Math.abs(k)}}` : nx(k), { size: 17, bold: true, pen: k === 0 ? 'b' : 'a' }));
  });
  return paper(els, Math.max(y0 * 2 + nr * rh, 100), `かこんだ数を、${id === 'sq4' ? '左上' : 'まん中'}の数 n を使って表した図`);
}
const why7 = (w: number): Why =>
  why('真下の数が、7 大きいのは、なぜ？', 'カレンダーの1段は **7 日**。1つ下は、ちょうど1週間あとの日だから、7 大きい。', [
    { fig: calFig(w, null, 0, { col: (w + 9 - 1) % 7 }), note: `#c{緑のたての列}を、上から見てみよう。$2$、$9$、$16$、$23$、$30$ と、$7$ ずつ増えている` },
    { text: '右どなりは次の日なので $1$ 大きい。だから右下は $1+7=8$ 大きく、左下は $7-1=6$ 大きい。' },
  ], '真上は、1週間前だから $7$ 小さい。');

export function solveCal(id: string, w: number, T: number): KitSolution {
  const f = FR[id];
  const m = f.at.length;
  const c = f.at.reduce((s, a) => s + off(a), 0);
  const mid = id === 'sq4' ? '左上の数' : 'まん中の数';
  const b = steps();
  const tn = (T - c) / m;
  /* 説明に使う例（答えとはちがう場所） */
  const ex = [10, 16, 9, 17, 11, 12, 15, 18, 13, 14].find((n) => fits(id, w, n) === 'ok' && n !== tn)!;
  const eg = f.at.map((a) => ex + off(a));
  b.start([], { label: '問題のカレンダー', desc: `${f.name}かこむ。たとえば、$${eg.join('$、$')}$`, goal: `数の和が ${T} になる場所をさがす`, fig: calFig(w, id, ex) });
  /* 1) 文字で表す */
  const others = f.at.filter((a) => off(a) !== 0);
  const pickA = id === 'x5' || id === 'sq9' ? ([1, 0] as [number, number]) : others[others.length - 1];
  const dirN = (a: [number, number]): string => (a[0] === 0 ? 'すぐ右' : a[1] === 0 ? 'すぐ下' : a[1] > 0 ? '右下' : '左下');
  const pk = off(pickA);
  const ngN: Ng[] = [
    pk !== 1 ? ['$n+1$', 'それは、次の日。右どなりの数だよ'] : ['$n+7$', 'それは、1週間あと。真下の数だよ'],
    pk === 7 ? ['$7n$', '7 倍ではなく、7 日あとだよ'] : ['$n+7$', 'それは、真下の数だよ'],
    pk > 0 ? [`$${nx(-pk)}$`, '下や右へ行くと、数は大きくなるかな、小さくなるかな'] : null!,
  ];
  b.add(rowsOf(id), {
    label: `${mid}を n とする`,
    goal: 'かこんだ数を、ぜんぶ n で表す',
    desc: `右へ行くと $1$、下へ行くと $7$ 大きくなる。${mid}を #b{$n$} として、ほかの数を表す`,
    fig: exprFig(id),
    why: why7(w),
    quiz: chooseVal(`${mid}が $n$ のとき、その${dirN(pickA)}の数は？`, `$${nx(pk)}$`, ngN),
  });
  /* 2) 和 */
  const S = lin(m, c);
  const pairs = [...new Set(others.map((a) => Math.abs(off(a))))].sort((x, y) => x - y);
  b.group({
    label: '和を式にする',
    goal: 'かこんだ数をぜんぶたして、短い式にする',
    desc: c === 0 ? `和は $${S}$。いつも、${mid}の $${m}$ 倍` : `和は $${S}$`,
    quiz: chooseVal('かこんだ数の和を、計算すると？', `$${S}$`, [
      c === 0 ? [`$${m}n+${pairs.reduce((x, y) => x + y, 0)}$`, `ひく数と、たす数を見くらべよう。たすと、いくつになるかな`] : [`$${m}n$`, 'のこった数を、たしわすれていないかな'],
      [`$n+${c || m}$`, `$n$ は、いくつあるかな`],
      c !== 0 && [`$${m}n+${c - 7}$`, 'たす数を、もう一度ぜんぶ計算しよう'],
      m > 3 && [`$3n${c ? `+${c}` : ''}$`, '$n$ は、いくつあるかな。1つずつ数えよう'],
      c === 0 && [`$${m}n-${pairs[pairs.length - 1]}$`, 'ひく数と、同じ大きさのたす数があるよ'],
    ]),
  });
  b.step(sumLines(id), { label: 'ぜんぶたす', desc: `${m} つの数を、たし算の式にする`, fig: exprFig(id, { sum: true }), fresh: true });
  b.step([eq('"和"', S)], {
    label: '短くまとめる',
    desc: c === 0 ? `${pairs.map((k) => `$-${k}$ と $+${k}$`).join('、')} で $0$ になる。のこるのは、$n$ が $${m}$ つ` : `$n$ が $${m}$ つで $${m}n$。数は $${others.map((a) => off(a)).join('+')}=${c}$`,
    fresh: true,
    why: c === 0
      ? why(`和が、いつもまん中の ${m} 倍になるのは？`, `まん中より小さい分と、大きい分が、**ちょうど同じ**だから。ならすと、ぜんぶまん中の数になる。`, [
          { fig: calFig(w, id, ex) },
          { lines: [eq('"たすと"', `${eg.reduce((x, y) => x + y, 0)}`), eq(`"まん中の "${m}"倍"`, `${ex}×${m}=${ex * m}`)], note: `$${eg.join('$、$')}$ で確かめると、ぴったり同じ` },
        ])
      : why('まん中が無いときは、どうするの？', '4つの数には、まん中の数が無い。だから **いちばん小さい左上の数を $n$** にすると、ほかの数を ＋ だけで書けて、分かりやすい。', [
          { fig: calFig(w, id, ex) },
          { lines: [eq('"たすと"', `${eg.reduce((x, y) => x + y, 0)}`), eq(`${m}×${ex}+${c}`, `${m * ex + c}`)], note: `$${eg.join('$、$')}$ で確かめると、ぴったり同じ` },
        ]),
  });
  /* 3) 解く */
  const W: Word = { idx: mid, self: 'かこんだ数の和', whole: 'かこんだ数の和', nm: (n) => `${mid}が $${n}$ のとき`, lb: (n) => `n=${n}"のとき"` };
  const r = solveRev(b, { a: m, b: c, T, unit: '', baseT: `数の部分の $${c}$ `, word: W });
  if (r.n === null) return b.done({ answer: `和が $${T}$ になる場所は、ない`, check: `和は $${S}$ だから、${c ? `$${c}$ をひくと、` : ''}いつも $${m}$ でわり切れる。$${T}$ では、わり切れない`, doneGoal: 'かこめないことがわかった！' });
  const n = r.n;
  const st = fits(id, w, n);
  const ds = f.at.map((a) => n + off(a));
  const sample = f.at.map((a) => nx(off(a)));
  if (st === 'ok') {
    b.add([ctr(ds.map((d) => (d === n ? `#b{${d}}` : `${d}`)).join('+')), ctr(`"= "${T}`)], {
      label: 'カレンダーで確かめる',
      goal: 'n の数を入れて、かこんだ数を書き出す',
      desc: `$n=${n}$ を入れると、$${ds.join('$、$')}$。カレンダーの中に、ちゃんとある`,
      fresh: true,
      fig: calFig(w, id, n),
      quiz: chooseVal(`$n=${n}$ のとき、かこんだ数のうち、いちばん大きい数は？`, `$${Math.max(...ds)}$`, [
        [`$${n}$`, `$${sample.join('$、$')}$ に入れて、ぜんぶの数を出してみよう`],
        [`$${n + 1}$`, `$${sample.join('$、$')}$ に入れて、ぜんぶの数を出してみよう`],
        [`$${n + 7}$`, `$${sample.join('$、$')}$ に入れて、ぜんぶの数を出してみよう`],
        [`$${Math.max(...ds) + 1}$`, `$${sample.join('$、$')}$ に入れて、ぜんぶの数を出してみよう`],
      ]),
    });
    return b.done({ answer: `$${ds.join('$、$')}$（${mid}は $${n}$）`, check: `ぜんぶたすと、$${ds.join('+')}=${T}$。問題と合う！`, doneGoal: 'かこむ場所がわかった！' });
  }
  const bad = ds.filter((d) => d < 1 || d > DAYS);
  const t = st === 'edge' ? `$${n}$ は、カレンダーのはしにある。${f.name}かこむと、はみ出してしまう` : `$${bad.length ? bad.join('$、$') : n}$ 日は、このカレンダーに無い`;
  b.add([ctr(ds.join(', '))], {
    label: 'カレンダーで確かめる',
    goal: '求めた数で、本当にかこめるかを見る',
    desc: t,
    fresh: true,
    fig: calFig(w, st === 'edge' ? id : null, n, { bad: true }),
    quiz: [{ q: `$n=${n}$ のとき、このカレンダーで、かこめる？`, ok: 'かこめない', ng: [{ a: 'かこめる', why: `${mid}が $${n}$ のとき、ほかの数がカレンダーのどこにあるか、見てみよう` }] }],
    why: why('計算できたのに、答えにならないの？', '式は「数の和」だけを表している。**カレンダーの形**（1段は7日、1日から31日まで）は、自分で確かめないといけない。', [{ fig: calFig(w, st === 'edge' ? id : null, n, { bad: true }), note: st === 'edge' ? 'はしの数のとなりは、ちがう段に行ってしまう' : `このカレンダーは、$1$ 日から $31$ 日まで` }], '文章題では、さいごに「その答えは、本当にありえるか」を確かめよう。'),
  });
  return b.done({ answer: `和が $${T}$ になるようには、かこめない`, check: `式では $n=${n}$ になる。でも、${t}`, doneGoal: 'かこめないことがわかった！' });
}
/** 段ごとに分けて書いた、n の式 */
function rowsOf(id: string): Line[] {
  const f = FR[id];
  if (f.at.length <= 5) return [ctr(f.at.map((a) => (off(a) === 0 ? '#b{n}' : `#a{${nx(off(a))}}`)).join(', '))];
  return [-1, 0, 1].map((r) => ctr(f.at.filter((a) => a[0] === r).map((a) => (off(a) === 0 ? '#b{n}' : `#a{${nx(off(a))}}`)).join(', ')));
}
function sumLines(id: string): Line[] {
  const f = FR[id];
  const one = (a: [number, number]): string => (off(a) === 0 ? 'n' : `(${nx(off(a))})`);
  if (f.at.length <= 4) return [ctr(f.at.map(one).join('+'))];
  const rs = [...new Set(f.at.map((a) => a[0]))];
  return rs.map((r, i) => ctr((i ? '+' : '') + f.at.filter((a) => a[0] === r).map(one).join('+')));
}
