/* 規則性：n 番目の個数を、2とおりの数え方で式にして、同じになることを示す。
 *   odd   奇数の和は n²        frame  碁石の正方形のわく n²−(n−2)²
 *   tile  タイルのまわり (n+2)²−n²   tri  三角数2つの和   near  長方形にあと1個で正方形 */
import { at, paper, PW } from '../../figure/chart.ts';
import { circ, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, steps, why, type Ng } from '../../kit/build.ts';
import { calc, calc0, ctr } from '../../kit/line.ts';
import type { KitSolution, Quiz } from '../../kit/theme.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import { Proof, type Part, type Piece } from './core.ts';

export type PK = 'frame' | 'tile' | 'odd' | 'near' | 'tri';
export const PAT: Record<PK, string> = { frame: '正方形のわくにならべた碁石', tile: '正方形のまわりをかこむタイル', odd: '1 からの奇数の和', near: 'たてより2つ長い長方形に、1つたす', tri: 'となり合う、三角形にならべた石の和' };
/** 目あての色 */
type Mark = { p: Pen; hot?: boolean } | null;
/** n 番目の図の、1つ1つの色。group は、数え方の組 */
function cells(k: PK, n: number, group: boolean): { w: number; h: number; m: (r: number, c: number) => Mark } {
  const P4: Pen[] = ['a', 'b', 'c', 'd'];
  if (k === 'frame' || k === 'tile') {
    const s = k === 'frame' ? n + 1 : n + 2;
    return {
      w: s,
      h: s,
      m: (r, c) => {
        const edge = r === 0 || c === 0 || r === s - 1 || c === s - 1;
        if (!edge) return k === 'tile' ? { p: 'g' } : null;
        if (!group) return { p: 'a' };
        return { p: P4[r === 0 && c < s - 1 ? 0 : c === s - 1 && r < s - 1 ? 1 : r === s - 1 && c > 0 ? 2 : 3] };
      },
    };
  }
  if (k === 'odd') return { w: n, h: n, m: (r, c) => ({ p: P4[Math.max(r, c) % 4], hot: group && Math.max(r, c) === n - 1 }) };
  if (k === 'tri') return { w: n, h: n, m: (r, c) => ({ p: c <= r ? 'a' : 'b' }) };
  /* near：たて n、よこ n+2。group のとき、右の列を下へ動かした形 */
  return group ? { w: n + 1, h: n + 1, m: (r, c) => ({ p: r === n && c === n ? 'e' : r === n ? 'c' : 'a', hot: r === n && c === n }) } : { w: n + 2, h: n, m: (_, c) => ({ p: c === n + 1 ? 'c' : 'a' }) };
}
function draw(els: (El | null)[], id: string, k: PK, n: number, x: number, y: number, u: number, group: boolean): { w: number; h: number } {
  const g = cells(k, n, group);
  for (let r = 0; r < g.h; r++)
    for (let c = 0; c < g.w; c++) {
      const m = g.m(r, c);
      if (m) els.push(circ(`${id}${r}-${c}`, at(x + (c + 0.5) * u, y + (r + 0.5) * u), u * 0.4, { pen: m.p, fill: m.p === 'g' ? 0.1 : 0.55, w: 1.2, hot: m.hot }));
    }
  return { w: g.w * u, h: g.h * u };
}
/** 1・2・3番目をならべる */
function three(k: PK, v: string[] | null, alt: string): Scene {
  const els: (El | null)[] = [];
  const g = [1, 2, 3].map((n) => cells(k, n, false));
  const gap = 34,
    u = Math.min(20, (PW - 2 * gap - 8) / g.reduce((a, x) => a + x.w, 0));
  let x = (PW - gap * 2 - u * g.reduce((a, q) => a + q.w, 0)) / 2;
  const H = Math.max(...g.map((q) => q.h)) * u;
  g.forEach((q, i) => {
    draw(els, `g${i}-`, k, i + 1, x, 6 + H - q.h * u, u, false);
    const cx = x + (q.w * u) / 2;
    els.push(txt(`n${i}`, at(cx, H + 20), `"${i + 1}番目"`, { size: 13 }));
    if (v) els.push(txt(`v${i}`, at(cx, H + 41), v[i], { size: 16, bold: true, pen: 'e' }));
    x += q.w * u + gap;
  });
  return paper(els, H + (v ? 56 : 34), alt);
}
/** n 番目（4番目の大きさでかく）に、長さの文字をつける */
function gen(k: PK, st: 0 | 1 | 2, L: { t?: string; l?: string; g?: string; m?: string }, alt: string): Scene {
  const N = 4,
    u = 24;
  const els: (El | null)[] = [];
  const g = cells(k, N, st > 0);
  const W = g.w * u,
    x = (PW - W) / 2,
    y = 26;
  draw(els, 'c', k, N, x, y, u, st > 0);
  if (L.t) els.push(txt('t', at(PW / 2, 12), L.t, { size: 15, bold: true }));
  if (L.l) els.push(txt('l', at(x - 8, y + (g.h * u) / 2), L.l, { size: 15, bold: true, anchor: 'r' }));
  if (L.m) els.push(txt('m', at(PW / 2, y + (g.h * u) / 2), L.m, { size: 15, bold: true, box: true, pen: k === 'tile' ? 'g' : 'k' }));
  if (L.g) els.push(txt('g', at(x + W + 10, y + (g.h * u) / 2), L.g, { size: 14, bold: true, anchor: 'l', pen: 'b' }));
  return paper(els, y + g.h * u + 10, alt);
}

interface PSpec {
  ask: string;
  unit: string;
  val: (n: number) => number;
  /** 例の計算 */
  row: (n: number) => string;
  /** 4番目のまちがい */
  ng4: Ng[];
  seeDesc: string;
  letters: { lines: string[]; desc: string; quiz: Quiz[] };
  head: string;
  ps: Piece[];
  setNg: Ng[];
  setDesc: string;
  ans?: string;
  /** 目あての形 */
  form?: { mx: string; label: string; desc: string; ng: Ng[]; note: string };
  end: string;
  endQuiz: Quiz[];
  answer: string;
  figs: [Scene, Scene, Scene, Scene];
}
function specOf(k: PK): PSpec {
  const A = `${PAT[k]}の図`;
  const n1 = ['$n$ と $n-1$ は、1つちがい。$n=1$ を入れて、1番目とくらべよう'];
  if (k === 'frame')
    return {
      ask: '碁石を、正方形のわくの形にならべる。1番目は1辺が2個、2番目は1辺が3個、3番目は1辺が4個…と大きくしていく。',
      unit: '個',
      val: (n) => 4 * n,
      row: (n) => (n === 1 ? '2^2=4' : `${n + 1}^2-${n - 1}^2=${4 * n}`),
      ng4: [['$32$ 個', '$4, 8$ の次が $12$。2倍ずつふえているかな？'], ['$20$ 個', 'それは5番目だよ']],
      seeDesc: '正方形ぜんたいから、中のあいている正方形をひく。4個ずつふえている',
      letters: { lines: ['$n$ 番目の外がわの1辺は $n+1$ 個、', '中のあいている所の1辺は $n-1$ 個。'], desc: '1番目は2個、2番目は3個。1辺は、番目の数より **1つ多い**', quiz: choose('$n$ 番目の、外がわの1辺は何個？', '$n+1$ 個', [['$n$ 個', '1番目の1辺は、2個だったね。$n=1$ を入れてみよう'], ['$n+2$ 個', '$n=1$ を入れて、2個になるかな？'], ['$2n$ 個', '$n=2$ を入れて、3個になるかな？']]) },
      head: '碁石の個数は、',
      ps: [{ sq: 'n+1' }, { s: -1, sq: 'n-1' }],
      setDesc: '外がわの正方形から、中の正方形をひく',
      setNg: [['$(n+1)^2-n^2$', '中のあいている所は、両がわの1個ずつがへるよ'], ['$4(n+1)$', 'かどの碁石を、2回数えていないかな？'], ['$n^2-(n-1)^2$', n1[0]]],
      form: { mx: '4×n', label: '組に分けて見る', desc: '$n$ 個の組が4つ。かどを1つずつ、べつの組に入れると、重ならない', ng: [['$4×(n+1)$', 'かどの碁石を、2回数えてしまうよ'], ['$4×(n-1)$', 'かどの碁石が、ぬけてしまうよ']], note: '色のちがう4つの組が、同じ個数になっている' },
      end: 'したがって、$n$ 番目の碁石は、$4n$ 個である。',
      endQuiz: choose('1辺が $n+1$ 個なのに、$4(n+1)$ 個ではないのは？', 'かどの碁石を、2回数えてしまうから', [['中があいているから', '4つの辺だけを数えているよ。重なっている所は、どこ？'], ['1番目が2個から始まるから', '図で、辺と辺が重なる所を見よう']]),
      answer: '$n$ 番目は $4n$ 個',
      figs: [gen(k, 0, { t: 'n+1' }, A), gen(k, 0, { t: 'n+1', m: 'n-1' }, A), gen(k, 1, { t: 'n+1' }, A), gen(k, 1, { g: '"1組が "n' }, A)],
    };
  if (k === 'tile')
    return {
      ask: '白いタイルを正方形にならべ、そのまわりを、青いタイルでひとまわりかこむ。白いタイルは、1番目が1枚、2番目は1辺2枚、3番目は1辺3枚…とする。青いタイルの枚数を調べる。',
      unit: '枚',
      val: (n) => 4 * n + 4,
      row: (n) => `${n + 2}^2-${n}^2=${4 * n + 4}`,
      ng4: [['$24$ 枚', '$8, 12, 16$ と、いくつずつふえている？'], ['$16$ 枚', 'それは3番目だよ']],
      seeDesc: '外がわの正方形から、白い正方形をひく。4枚ずつふえている',
      letters: { lines: ['$n$ 番目の白いタイルの1辺は $n$ 枚、', '外がわの正方形の1辺は $n+2$ 枚。'], desc: '青いタイルは、左にも右にも1枚ずつある。だから $+2$', quiz: choose('$n$ 番目の、外がわの1辺は何枚？', '$n+2$ 枚', [['$n+1$ 枚', '青いタイルは、左にも右にもあるよ'], ['$n$ 枚', 'それは、白い正方形の1辺だよ'], ['$2n$ 枚', '$n=1$ を入れて、3枚になるかな？']]) },
      head: '青いタイルの枚数は、',
      ps: [{ sq: 'n+2' }, { s: -1, sq: 'n' }],
      setDesc: '外がわの正方形から、白い正方形をひく',
      setNg: [['$(n+1)^2-n^2$', '青いタイルは、左にも右にもあるよ'], ['$4(n+2)$', 'かどのタイルを、2回数えていないかな？'], ['$(n+2)^2-(n+1)^2$', '白い正方形の1辺は、何枚？']],
      form: { mx: '4(n+1)', label: '4でくくる', desc: '$n+1$ 枚の組が4つ。かどを1つずつ、べつの組に入れると、重ならない', ng: [['$4(n+4)$', 'うしろの項も、$4$ でわってから書こう'], ['$4(n+2)$', '展開して、$4n+4$ にもどるかな？']], note: '色のちがう4つの組が、同じ枚数になっている' },
      end: 'したがって、$n$ 番目の青いタイルは、$4(n+1)$ 枚である。',
      endQuiz: choose('$4(n+1)$ の $n+1$ は、図のどこ？', 'かどを1つふくむ、1組の枚数', [['外がわの正方形の1辺の枚数', '外がわの1辺は $n+2$ 枚だよ'], ['白い正方形の1辺の枚数', '白い正方形の1辺は $n$ 枚だよ']]),
      answer: '$n$ 番目は $4n+4$ 枚（$4(n+1)$ 枚）',
      figs: [gen(k, 0, { t: 'n+2', m: 'n' }, A), gen(k, 0, { t: 'n+2', m: 'n' }, A), gen(k, 1, { t: 'n+2' }, A), gen(k, 1, { g: '"1組が "n+1' }, A)],
    };
  if (k === 'odd')
    return {
      ask: '1 から順に、奇数をたしていく。$1$、$1+3$、$1+3+5$…。石を L の形につけ足して、個数を調べる。',
      unit: '個',
      val: (n) => n * n,
      row: (n) => `${Array.from({ length: n }, (_, i) => 2 * i + 1).join('+')}=${n * n}`,
      ng4: [['$10$ 個', '$1, 4, 9$ の、ふえ方を見よう。$3, 5$ の次は？'], ['$14$ 個', '次にたす奇数は、いくつ？']],
      seeDesc: '石をならべると、いつも正方形になる。個数は $1^2, 2^2, 3^2$',
      letters: { lines: ['$n$ 番目が、1辺 $n$ 個の正方形なら、', '1つ前の $n-1$ 番目は、1辺 $n-1$ 個。'], desc: 'つけ足した L の形の個数が、$n$ 番目の奇数になるか、たしかめる', quiz: choose('1つ前の正方形の、1辺は何個？', '$n-1$ 個', [['$n$ 個', 'それは、$n$ 番目の1辺だよ'], ['$n+1$ 個', 'それは、1つ**あと**の1辺だよ'], ['$2n-1$ 個', 'それは、L の形の石の個数だよ']]) },
      head: 'つけ足した L の形の個数は、',
      ps: [{ sq: 'n' }, { s: -1, sq: 'n-1' }],
      setDesc: '新しい正方形から、1つ前の正方形をひく',
      setNg: [['$n^2-n-1^2$', '1つ前の1辺 $n-1$ ぜんたいを2乗しよう。かっこがいるね'], ['$(n+1)^2-n^2$', 'それは、次の番目でふえる個数だよ'], ['$(n-1)^2-n^2$', 'どちらから、どちらをひくのかな？']],
      end: 'したがって、1 から $n$ 番目の奇数までの和は、$n^2$ である。',
      endQuiz: choose('$2n-1$ は、どんな数？', '$n$ 番目の奇数', [['$n$ 番目の偶数', '$n=1, 2, 3$ を入れてみよう'], ['$n-1$ 番目の奇数', '$n=1$ を入れると、いくつになる？']]),
      answer: '1 から $n$ 番目の奇数までの和は $n^2$',
      figs: [gen(k, 0, { t: 'n', l: 'n' }, A), gen(k, 1, { t: 'n', l: 'n' }, A), gen(k, 1, { t: 'n', g: '2n-1' }, A), gen(k, 1, { t: 'n', g: '2n-1' }, A)],
    };
  if (k === 'near')
    return {
      ask: 'たて1個・よこ3個、たて2個・よこ4個、たて3個・よこ5個…と、よこがたてより2個多い長方形に石をならべ、最後に石を1個たす。',
      unit: '個',
      val: (n) => (n + 1) ** 2,
      row: (n) => `${n}×${n + 2}+1=${(n + 1) ** 2}`,
      ng4: [['$24$ 個', '最後の1個を、たしたかな？'], ['$36$ 個', 'それは5番目だよ']],
      seeDesc: '$4, 9, 16$ は、$2^2, 3^2, 4^2$。いつも2乗の数になっている',
      letters: { lines: ['$n$ 番目の長方形は、', 'たて $n$ 個、よこ $n+2$ 個と表せる。'], desc: 'よこは、いつもたてより2個多い', quiz: choose('$n$ 番目の、よこの個数は？', '$n+2$ 個', [['$2n$ 個', '$n=1$ を入れて、3個になるかな？'], ['$n+1$ 個', '1番目のよこは、3個だったね'], ['$3n$ 個', '$n=2$ を入れて、4個になるかな？']]) },
      head: '石の個数は、',
      ps: [{ f: 'n', g: 'n+2' }, { t: '1' }],
      setDesc: '長方形の個数に、1個たす',
      setNg: [['$n(n+2+1)$', '1個は、かけたあとにたすよ'], ['$n+(n+2)+1$', '長方形の個数は、かけ算で求めよう'], ['$n(n+1)+1$', 'よこは、たてより2個多いよ']],
      form: { mx: '(n+1)^2', label: '2乗の形にする', desc: '右の1列を下へ動かすと、角が1つ足りない正方形。そこに1個たすと、ぴったり', ng: [['$(n-1)^2$', 'まん中の項の符号を見よう'], ['$(n+2)^2$', '展開すると、おわりの数はいくつになる？'], ['$n^2+1$', 'まん中の $2n$ は、どこへいった？']], note: '#e{赤}が、最後にたした1個' },
      end: 'したがって、$n$ 番目の石は、1辺 $n+1$ 個の正方形にならべられる。',
      endQuiz: choose('$(n+1)^2$ から、何が分かる？', '1辺 $n+1$ 個の正方形にならぶ', [['1辺 $n$ 個の正方形にならぶ', '2乗しているのは、$n+1$ だよ'], ['たて $n$、よこ $n+1$ の長方形にならぶ', '同じ数を2回かけているね']]),
      answer: '$n$ 番目は $(n+1)^2$ 個で、正方形にならべられる',
      figs: [gen(k, 0, { t: 'n+2', l: 'n' }, A), gen(k, 0, { t: 'n+2', l: 'n' }, A), gen(k, 0, { t: 'n+2', l: 'n' }, A), gen(k, 1, { t: 'n+1', l: 'n+1' }, A)],
    };
  return {
    ask: '石を、1段目に1個、2段目に2個、3段目に3個…と、三角形にならべる。$n$ 段の三角形の石は、$[1/2]n(n+1)$ 個である。$n$ 段の三角形と、1段少ない $n-1$ 段の三角形を合わせた個数を調べる。',
    unit: '個',
    val: (n) => n * n,
    row: (n) => `${(n * (n + 1)) / 2}+${(n * (n - 1)) / 2}=${n * n}`,
    ng4: [['$14$ 個', '$1, 4, 9$ の次を、ふえ方から考えよう'], ['$12$ 個', '4段の三角形は $10$ 個、3段の三角形は $6$ 個だよ']],
    seeDesc: '三角形を2つ合わせると、正方形になる。$1^2, 2^2, 3^2$',
    letters: { lines: ['$n$ 段の三角形は $[1/2]n(n+1)$ 個、', '$n-1$ 段の三角形は $[1/2](n-1)n$ 個。'], desc: '式の $n$ を $n-1$ に変えると、$n+1$ は $n$ になる', quiz: chooseVal('$n-1$ 段の三角形の個数は？', '$[1/2](n-1)n$', [['$[1/2]n(n+1)-1$', '1個へるのではなくて、いちばん下の1段がへるよ'], ['$[1/2](n-1)(n+1)$', 'かける2つの数は、1つちがいだよ'], ['$[1/2](n-1)(n-2)$', '$n=2$ を入れて、1段の三角形（1個）になるかな？']]) },
    head: '2つの三角形を合わせると、',
    ps: [{ k: '[1/2]', f: 'n', g: 'n+1' }, { k: '[1/2]', f: 'n-1', g: 'n' }],
    setDesc: '2つの三角形の個数を、たす',
    setNg: [['$[1/2]n(n+1)-[1/2](n-1)n$', '「合わせる」は、たし算だよ'], ['$[1/2]n(n+1)+[1/2]n(n+1)$', '2つめの三角形は、1段少ないよ'], ['$n(n+1)+(n-1)n$', '三角形は、長方形の半分だよ']],
    end: 'したがって、2つを合わせると、1辺 $n$ 個の正方形になる。',
    endQuiz: choose('$n^2$ から、何が分かる？', '1辺 $n$ 個の正方形になる', [['1辺 $n+1$ 個の正方形になる', '2乗しているのは、$n$ だよ'], ['1辺 $n$ 個の三角形になる', '同じ数を2回かけているね']]),
    answer: '合わせると $n^2$ 個で、1辺 $n$ 個の正方形になる',
    figs: [gen(k, 0, { t: 'n', l: 'n' }, A), gen(k, 0, { t: 'n', l: 'n' }, A), gen(k, 1, { t: 'n', l: 'n' }, A), gen(k, 1, { t: 'n', l: 'n' }, A)],
  };
}

function solvePat(k: PK, N: number): KitSolution {
  const s = specOf(k),
    b = steps(),
    P = new Proof(b);
  const v = [1, 2, 3].map(s.val),
    alt = `${PAT[k]}の、1番目から3番目までの図`;
  b.start(ctr('1"番目、"2"番目、"3"番目…"'), { label: '問題を読む', goal: 'n 番目の個数を、式で表す', desc: '図がどう大きくなっていくか、見くらべよう', fig: three(k, null, alt) });
  P.example([1, 2, 3].map(s.row), {
    label: '3番目まで数える',
    goal: '小さいほうから数えて、きまりを見つける',
    desc: s.seeDesc,
    quiz: choose(`$${v.join(', ')}$ と続くとき、4番目は？`, `$${s.val(4)}$ ${s.unit}`, s.ng4),
    why: why('なぜ、2つだけで決めてはいけないの？', `1番目と2番目だけなら、合うきまりがいくつもある。**3つ以上**でたしかめて、図でわけも考える。`, [{ text: k === 'frame' || k === 'tile' ? `$${v[0]}$ と $${v[1]}$ だけだと、「$${v[1] - v[0]}$ ずつふえる」とも「ふえ方が大きくなる」とも考えられる。3番目の $${v[2]}$ で、はじめて区別できる。` : `$${v[0]}$ と $${v[1]}$ だけだと、「$${v[1] - v[0]}$ ずつふえる」とも考えられる。でも、3番目は $${v[1] + (v[1] - v[0])}$ ではなくて $${v[2]}$。` }, { fig: three(k, v.map(String), alt) }]),
    fig: three(k, v.map(String), alt),
  });
  P.letters(s.letters.lines, { goal: 'n 番目の図の、辺の個数を文字で表す', desc: s.letters.desc, quiz: s.letters.quiz, fig: s.figs[0], why: why('n と n−1 を、まちがえないコツは？', '文字の式ができたら、$n=1$ と $n=2$ を入れてみる。1番目・2番目の図と合えば、だいじょうぶ。', [{ fig: three(k, null, alt) }], '$n$ 番目だから1辺も $n$、とはかぎらない。図をかならず見よう。') });
  P.setup(s.ps, { head: s.head, goal: '図を見て、個数を式にする', desc: s.setDesc, quiz: chooseVal('個数を表す式は、どれ？', `$${s.ps.map((p, i) => (p.s === -1 ? '-' : i ? '+' : '') + (p.t ?? (p.k ?? '') + (p.sq ? (p.sq.length > 1 ? `(${p.sq})^2` : `${p.sq}^2`) : `${p.f!.length > 1 ? `(${p.f})` : p.f}${p.g!.length > 1 ? `(${p.g})` : p.g}`))).join('')}$`, s.setNg), fig: s.figs[1] });
  P.expand(s.ps, { ans: s.ans, figS: { fig: s.figs[2] } });
  if (s.form) {
    const f = s.form;
    b.add(calc(f.mx), { label: f.label, goal: '図のならび方が見える形にする', desc: f.desc, quiz: chooseVal('同じ式で、図に合う形はどれ？', `$${f.mx}$`, f.ng), fig: s.figs[3], why: why('式の形は、図のどこを表しているの？', f.desc.replace(/。$/, '') + '。', [{ fig: s.figs[3], note: f.note }]) });
    if (!f.mx.includes('×')) P.A.push(calc(f.mx));
  }
  P.conclude({ reason: k === 'odd' ? ['これは $n$ 番目の奇数である。', '正方形に奇数を順につけ足すと、いつも正方形になる。'] : [], end: s.end, quiz: s.endQuiz, why: why('図の数え方がちがっても、いいの？', '数え方がちがうと、はじめの式の形はちがう。でも、計算すると**同じ式**になる。', [{ fig: s.figs[3] }, { text: k === 'frame' ? '$4(n+1)-4$（4つの辺から、重なる4つのかどをひく）と数えても、$4n$ になる。' : k === 'tile' ? '$4n+4$（4つの辺に $n$ 枚ずつと、かどの4枚）と数えても、同じになる。' : '自分の数え方で式をつくって、最後の形が同じになるか、たしかめてみよう。' }]) });
  /* 数を入れて使う */
  const val = s.val(N);
  const use = { frame: `4×${N}=${val}`, tile: `4×(${N}+1)=${val}`, odd: `${N}^2=${val}`, near: `(${N}+1)^2=${val}`, tri: `${N}^2=${val}` }[k];
  const w = [s.val(N - 1), s.val(N + 1), N].filter((x) => x !== val);
  b.add(calc0(use), {
    label: `${N}番目を求める`,
    goal: '式に数を入れて、大きい番目も求める',
    desc: `$n$ に $${N}$ を入れる。図をかかなくても、計算で求められる`,
    quiz: choose(`${N}番目は、何${s.unit}？`, `$${val}$ ${s.unit}`, w.slice(0, 3).filter((x, i, a) => a.indexOf(x) === i).map((x): Ng => [`$${x}$ ${s.unit}`, x === N ? `$${N}$ は番目の数。式に入れて計算しよう` : `$n$ に入れる数は、$${N}$ だよ`])),
    fresh: true,
  });
  P.sheet();
  return b.done({ answer: `${s.answer}\n${N}番目は $${val}$ ${s.unit}`, check: `$n=3$ を入れると $${s.val(3)}$ ${s.unit}で、図を数えた${s.unit === '枚' ? '枚数' : '個数'}と同じ`, doneGoal: 'どの番目でも求められる！' });
}
export const PATS: Part[] = [
  {
    kind: {
      k: 'pat',
      name: 'n番目の個数',
      group: '図形・規則性',
      sub: '碁石のわく・タイル・奇数の和',
      form: '{a}\nn 番目の個数と、{0} 番目の個数',
      f: [{ name: '何番目', ops: '', size: 's' }],
      o: [{ name: 'ならべ方', items: (['frame', 'tile', 'odd', 'near', 'tri'] as const).map((v) => ({ v, t: PAT[v] })) }],
      ex: [vals('pat', [20], ['frame']), vals('pat', [10], ['tile']), vals('pat', [15], ['odd']), vals('pat', [12], ['near']), vals('pat', [30], ['tri'])],
    },
    read(v) {
      const N = rInt(v.f[0], '何番目', { min: 4, max: 200 }),
        k = rOpt(v, 0, ['frame', 'tile', 'odd', 'near', 'tri'] as const);
      const s = specOf(k);
      return { text: `${PAT[k]}：n番目と${N}番目`, ask: { text: `${s.ask}\n$n$ 番目の個数を、$n$ の式で表そう。また、$${N}$ 番目の個数を求めよう。`, fig: three(k, null, `${PAT[k]}の、1番目から3番目までの図`) }, start: 'n 番目の個数を、式で表す', solve: () => solvePat(k, N), data: { k, N } };
    },
  },
];
/** まとめの動かす図で使う */
export function patScene(k: PK, n: number, group: boolean, alt: string): Scene {
  const els: (El | null)[] = [];
  const g = cells(k, n, group),
    u = Math.min(24, 190 / g.h);
  draw(els, 'c', k, n, (PW - g.w * u) / 2, 6, u, group);
  return paper(els, g.h * u + 14, alt);
}
