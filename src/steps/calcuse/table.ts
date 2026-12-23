/* カレンダー・数の表（four）：わくで囲んだ数の、ななめの積の差など。
 * 図は、本当の表。わくの中の数が、n・n+1・n+7 … に変わるのを見せる。 */
import { at, boxAt, paper, PW } from '../../figure/chart.ts';
import { txt, type El, type Scene } from '../../figure/scene.ts';
import { choose, why, type Ng } from '../../kit/build.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import type { FigStep, Part, Piece } from './core.ts';
import { prove, type Spec } from './prove.ts';
import { tab } from './whys.ts';

type Box = 'x2' | 'x3' | 'cross';
const NAME: Record<Box, string> = { x2: '2×2 のわくの、ななめの積の差', x3: '3×3 のわくの、四すみの積の差', cross: '十字のわくの、左右の積と上下の積の差' };

/** 表の図。n は、わくの基準の数（左上。十字は、まん中） */
function calFig(w: number, box: Box, n: number, o: { let?: boolean; hot?: 0 | 1 | 2; only?: boolean; bars?: { st: 1 | 2; same: string; v: string } }, alt: string): Scene {
  const cols = w,
    cw = Math.min(44, PW / cols),
    ch = 34;
  const r0 = Math.floor((n - 1) / w),
    c0 = (n - 1) % w;
  const cells: [number, number, string, 0 | 1][] =
    box === 'x2'
      ? [[0, 0, 'n', 0], [0, 1, 'n+1', 1], [1, 0, `n+${w}`, 1], [1, 1, `n+${w + 1}`, 0]]
      : box === 'x3'
        ? [[0, 0, 'n', 0], [0, 2, 'n+2', 1], [2, 0, `n+${2 * w}`, 1], [2, 2, `n+${2 * w + 2}`, 0]]
        : [[0, 0, 'n', 0], [0, -1, 'n-1', 1], [0, 1, 'n+1', 1], [-1, 0, `n-${w}`, 0], [1, 0, `n+${w}`, 0]];
  const top = box === 'cross' ? r0 - 1 : r0,
    rows = box === 'x2' ? 2 : 3;
  const els: (El | null)[] = [];
  if (o.let) {
    /* わくの中だけを、大きくする */
    const k = box === 'x2' ? 2 : 3,
      W = box === 'x2' ? 104 : 84,
      H = 46,
      x0 = (PW - W * k) / 2,
      y0 = 8;
    const dx = box === 'cross' ? 1 : 0;
    for (let r = 0; r < k; r++)
      for (let c = 0; c < k; c++) {
        const hit = cells.find(([a, b]) => a + dx === r && b + dx === c);
        const mid = box === 'cross' && r === 1 && c === 1;
        const on = hit && !mid;
        const p = on ? (hit[3] ? 'a' : 'b') : 'g';
        els.push(boxAt(`k${r}${c}`, x0 + c * W, y0 + r * H, W, H, { pen: p, fill: on ? 0.16 : 0.03, hot: !!o.hot && !!on && (o.hot === 1 ? hit[3] === 1 : true) }));
        if (hit) els.push(txt(`t${r}${c}`, at(x0 + (c + 0.5) * W, y0 + (r + 0.5) * H), hit[2], { size: 17, bold: true, pen: mid ? 'k' : p }));
        else if (box === 'x3') els.push(txt(`t${r}${c}`, at(x0 + (c + 0.5) * W, y0 + (r + 0.5) * H), `n+${r * w + c}`, { size: 14, pen: 'g' }));
      }
    if (!o.bars) return paper(els, y0 + H * k + 8, alt);
    /* 2つの積を、帯の長さでくらべる。同じ部分をそろえると、ちがいだけが右に残る */
    const by = y0 + H * k + 14,
      L = 176,
      bx = (PW - L - 74) / 2,
      last = o.bars.st === 2;
    els.push(boxAt('ba', bx, by, L, 26, { pen: 'a', fill: last ? 0.06 : 0.18 }), txt('bat', at(bx + L / 2, by + 13), o.bars.same, { size: 15, pen: 'a', bold: true }));
    els.push(boxAt('bx', bx + L, by, 74, 26, { pen: last ? 'e' : 'a', fill: last ? 0.24 : 0.18, hot: last }), txt('bxt', at(bx + L + 37, by + 13), last ? o.bars.v : `+${o.bars.v}`, { size: 15, pen: last ? 'e' : 'a', bold: true }));
    els.push(boxAt('bb', bx, by + 30, L, 26, { pen: 'b', fill: last ? 0.06 : 0.18 }), txt('bbt', at(bx + L / 2, by + 43), o.bars.same, { size: 15, pen: 'b', bold: true }));
    return paper(els, by + 64, alt);
  }
  const X0 = (PW - cw * cols) / 2;
  const last = w === 7 ? 31 : Infinity;
  /* わくの下に、もう1段見せる。カレンダーで、もう日が無いときは見せない */
  const nr = rows + ((top + rows) * w + 1 <= last ? 1 : 0);
  for (let r = 0; r < nr; r++)
    for (let c = 0; c < cols; c++) {
      const v = (top + r) * w + c + 1;
      if (v > last) continue;
      const hit = cells.find(([a, b]) => r0 + a === top + r && c0 + b === c && !(box === 'cross' && a === 0 && b === 0));
      els.push(boxAt(`c${r}-${c}`, X0 + c * cw, 6 + r * ch, cw, ch, { pen: hit ? (hit[3] ? 'a' : 'b') : 'g', fill: hit ? 0.2 : 0.02, w: 1.2, hot: !!hit && !!o.hot }));
      els.push(txt(`v${r}-${c}`, at(X0 + (c + 0.5) * cw, 6 + (r + 0.5) * ch), `${v}`, { size: cw < 32 ? 12.5 : 15, bold: !!hit, pen: hit ? (hit[3] ? 'a' : 'b') : 'k' }));
    }
  /* わく */
  const fx = X0 + (c0 - (box === 'cross' ? 1 : 0)) * cw,
    k = box === 'x2' ? 2 : 3;
  els.push(boxAt('fr', fx, 6, k * cw, k * ch, { pen: 'k', w: 2.8 }));

  /* わくを動かしても図の高さが変わらないように、下の1段ぶんは、いつも空けておく */
  return paper(els, 6 + (rows + 1) * ch + 6, alt);
}

function spec(w: number, box: Box): Spec {
  /* 基準の数：わくが表に入る所 */
  const col = Math.min(w >= 7 ? 3 : 2, w - (box === 'x2' ? 1 : box === 'x3' ? 2 : 1));
  /* カレンダー（1段7個）は、31 までの日で考える。33日や 39日は無い */
  const cal = w === 7;
  const starts = cal ? { x2: [10, 1, 17], x3: [10, 1, 15], cross: [10, 16, 24] }[box] : w === 3 && box === 'x3' ? [4, 1, 10] : box === 'cross' ? [w + col, 2 * w + 2, 3 * w + col] : [w > 4 ? w + col : col, 1, 2 * w + col];
  const C: Record<Box, { ps: Piece[]; v: number; head: string; say: string; ng: Ng[] }> = {
    x2: {
      ps: [{ f: 'n+1', g: `n+${w}` }, { s: -1, f: 'n', g: `n+${w + 1}` }],
      v: w,
      head: '右上と左下の積から、左上と右下の積をひくと、',
      say: 'わくの中の、右上の数と左下の数の積から、左上の数と右下の数の積をひく',
      ng: [[`$n(n+${w + 1})-(n+1)(n+${w})$`, 'どちらから、どちらをひくのかな？'], [`$(n+1)(n+${w + 1})-n(n+${w})$`, '図のななめの組を、指でなぞってみよう'], [`$(n+1)+(n+${w})-n-(n+${w + 1})$`, '「積」は、かけ算の答えのことだよ']],
    },
    x3: {
      ps: [{ f: 'n+2', g: `n+${2 * w}` }, { s: -1, f: 'n', g: `n+${2 * w + 2}` }],
      v: 4 * w,
      head: '右上と左下の積から、左上と右下の積をひくと、',
      say: '四すみの数で、右上の数と左下の数の積から、左上の数と右下の数の積をひく',
      ng: [[`$n(n+${2 * w + 2})-(n+2)(n+${2 * w})$`, 'どちらから、どちらをひくのかな？'], [`$(n+2)(n+${2 * w + 2})-n(n+${2 * w})$`, '図のななめの組を、指でなぞってみよう'], [`$(n+2)+(n+${2 * w})-n-(n+${2 * w + 2})$`, '「積」は、かけ算の答えのことだよ']],
    },
    cross: {
      ps: [{ f: 'n-1', g: 'n+1' }, { s: -1, f: `n-${w}`, g: `n+${w}` }],
      v: w * w - 1,
      head: '左右の数の積から、上下の数の積をひくと、',
      say: 'まん中の数の、左右の数の積から、上下の数の積をひく',
      ng: [[`$(n-${w})(n+${w})-(n-1)(n+1)$`, 'どちらから、どちらをひくのかな？'], [`$(n-1)(n+1)-(n-${w})^2$`, '上の数と下の数を、かけよう'], [`$(n-1)+(n+1)-(n-${w})-(n+${w})$`, '「積」は、かけ算の答えのことだよ']],
    },
  };
  const c = C[box];
  const val = (e: string, n: number): number => {
    const m = /^n(?:([+-])(\d+))?$/.exec(e)!;
    return n + (m[1] ? (m[1] === '-' ? -1 : 1) * Number(m[2]) : 0);
  };
  const ex = starts.map((n) => {
    const [p, q] = c.ps;
    const a = [val(p.f!, n), val(p.g!, n)],
      b = [val(q.f!, n), val(q.g!, n)];
    const v = a[0] * a[1] - b[0] * b[1];
    return { row: `${a.join('×')}-${b.join('×')}=${a[0] * a[1]}-${b[0] * b[1]}=${v}`, v };
  });
  const n0 = starts[0];
  const what = `この差`;
  const alt = `1段に ${w} 個ずつならべた数の表。${NAME[box]}を調べる`;
  const f = (l: boolean, hot: 0 | 1 | 2 = 0, n = n0): FigStep => ({ fig: calFig(w, box, n, { let: l, hot }, alt) });
  const same = box === 'x2' ? `n^2+${w + 1}n` : box === 'x3' ? `n^2+${2 * w + 2}n` : `n^2-${w * w}`;
  const bars = (st: 1 | 2): FigStep => ({ fig: calFig(w, box, n0, { let: true, bars: { st, same, v: `${c.v}` } }, `${alt}。2つの積を帯の長さでくらべると、ちがいは ${c.v}`) });
  const far = cal ? { x2: 23, x3: 4, cross: 20 }[box] : 5 * w + col;
  const fv = c.ps.map((p) => [val(p.f!, far), val(p.g!, far)]);
  const names = box === 'x2' ? [`$n$、$n+1$、$n+${w}$、$n+${w + 1}$`] : box === 'x3' ? [`四すみの数は、$n$、$n+2$、`, `$n+${2 * w}$、$n+${2 * w + 2}$ と表せる。`] : [`左右の数は $n-1$、$n+1$、`, `上下の数は $n-${w}$、$n+${w}$ と表せる。`];
  return {
    what,
    ends: `いつも ${c.v} になる`,
    is: `いつも ${c.v}`,
    ex,
    see: { q: 'わくの場所を変えたとき、答えはどうなった？', ok: `いつも $${c.v}$ になった`, ng: [['わくが下に行くほど、大きくなった', '3つの例の答えを、くらべてみよう'], [`いつも $${c.v + 1}$ になった`, 'もう一度、例の答えを見よう'], ['わくの場所で、ばらばらになった', '3つの例の答えを、くらべてみよう']], desc: `わくを3か所でためすと、どこも $${c.v}$` },
    letters: {
      lines: box === 'x2' ? [`左上の数を $n$ とすると、`, `4つの数は、${names[0]} と表せる。`] : [box === 'x3' ? '左上の数を $n$ とすると、' : 'まん中の数を $n$ とすると、', ...names],
      desc: `右へ1つ進むと $1$ ふえ、下へ1段進むと $${w}$ ふえる`,
      quiz: chooseVal(box === 'cross' ? '$n$ のすぐ下の数は、どう表せる？' : '$n$ のすぐ下の数は、どう表せる？', `$n+${w}$`, [['$n+1$', 'それは、右どなりの数だよ'], [`$n+${w + 1}$`, 'それは、ななめ右下の数だよ'], [`$${w}n$`, `表で、上の数と下の数の**差**を見てみよう`]]),
      why: why(`下の数が、${w} 大きいのは、なぜ？`, `1段に $${w}$ 個ならんでいる。下の段の同じ場所に行くには、$${w}$ 個進む。`, [{ fig: calFig(w, box, n0, {}, alt), note: `$${n0}$ の1つ下は $${n0 + w}$。ちがいは $${w}$` }], w === 7 ? 'カレンダーでは、1つ下は「1週間あと」。だから $7$ 大きい。' : '表が変わると、たす数も変わる。1段の個数を、かならず見よう。'),
    },
    set: { head: c.head, ps: c.ps, desc: box === 'cross' ? '図の左右の組と、上下の組を、かけ算の式にする' : '図のななめの組を、かけ算の式にする', quiz: chooseVal('問題の言葉を、式にすると？', `$${box === 'x2' ? `(n+1)(n+${w})-n(n+${w + 1})` : box === 'x3' ? `(n+2)(n+${2 * w})-n(n+${2 * w + 2})` : `(n-1)(n+1)-(n-${w})(n+${w})`}$`, c.ng) },
    goal: { t: 'const', v: `${c.v}` },
    reason: [`$n$ がどんな数でも、差は $${c.v}$ である。`],
    reasonQuiz: choose('$n$ が消えたことから、何がいえる？', `わくをどこに動かしても、差は $${c.v}$ のまま`, [['わくが下に行くほど、差が大きくなる', '最後の式に、$n$ は残っているかな？'], ['このわくの場所でだけ、成り立つ', '$n$ には、どんな数を入れてもよかったね'], [`差は、いつも $n$ と等しい`, '最後の式に、$n$ は残っているかな？']]),
    reasonWhy: why('n が消えたのは、どういう意味？', `$n$ は、わくの場所を決める数。答えに $n$ が残っていないので、わくをどこに動かしても同じになる。`, [{ play: starts.map((n) => calFig(w, box, n, { hot: 2 }, alt)), note: `どの場所でも、差は $${c.v}$` }, { fig: tab([['1段の個数', '差'], ...[5, 6, 7].map((k) => [`${k}`, `${box === 'x2' ? k : box === 'x3' ? 4 * k : k * k - 1}`])], '1段の個数を 5、6、7 と変えたときの差の表', { w: 200, x: 63 }), note: '1段の個数を変えると、差も変わる' }]),
    answer: `いつも $${c.v}$ になる`,
    startDesc: `まず、わくの中の数を見る。${box === 'cross' ? '#a{青}が左右、#b{だいだい}が上下' : '#a{青}の組と、#b{だいだい}の組をかける'}`,
    ask: `${cal ? `カレンダーのように、1段に $7$ 個ずつ、$1$ から $31$ までの数をならべた表がある` : `1段に $${w}$ 個ずつ、$1$ から順に数をならべた表がある`}。\n${c.say}。\nわくをどこに動かしても、この差はどうなるか。文字を使って証明しよう。`,
    check: `${cal ? '例に出ていない' : 'ずっと下の'} $n=${far}$ でも試すと、$${fv[0].join('×')}-${fv[1].join('×')}=${fv[0][0] * fv[0][1]}-${fv[1][0] * fv[1][1]}=${c.v}$`,
    figs: { start: f(false), ex: f(false, 2, starts[2]), let: f(true), set: f(true, 2), exp: bars(1), sum: bars(2), end: f(false, 2, starts[1]) },
  };
}


export const TABLE: Part[] = [
  {
    kind: {
      k: 'four',
      name: 'カレンダー・数の表',
      group: '数の性質の証明',
      sub: 'わくで囲んだ数の積の差',
      form: '1段に {0} 個ずつならべた表で、\n{a} は？',
      f: [{ name: '1段の個数', ops: '', size: 's' }],
      o: [{ name: 'わくの形', items: (['x2', 'x3', 'cross'] as const).map((v) => ({ v, t: NAME[v] })) }],
      ex: [vals('four', [7], ['x2']), vals('four', [6], ['x2']), vals('four', [7], ['cross']), vals('four', [7], ['x3'])],
      note: 'カレンダーは、1段に 7 個',
    },
    read(v) {
      const w = rInt(v.f[0], '1段の個数', { min: 3, max: 12 }),
        b = rOpt(v, 0, ['x2', 'x3', 'cross'] as const);
      const s = spec(w, b);
      return { text: `${w === 7 ? 'カレンダー' : `1段${w}個の表`}：${NAME[b].replace(' ', '')}`, ask: { text: s.ask }, start: 'どこでも同じになることを、証明する', solve: () => prove(s), data: { w, b } };
    },
  },
];
