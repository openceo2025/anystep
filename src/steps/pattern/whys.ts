/* 「なぜ？」の中身。図の型と、その問題の数に合わせて作る。 */
import { why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { at, boxAt as box, paper, PW } from '../../figure/chart.ts';
import { dotp, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { sMx } from '../../math/num.ts';
import { lin, th } from './base.ts';
import { apart, gen, isRow, periFig, three } from './figs.ts';
import { ringFig } from './ringfig.ts';
import { altOf, countOf, type LinShape, type Shape } from './shapes.ts';

/** なぜ「1番目の個数×n」や「an」ではないのか。重なりを、図で見せる */
export function whyNotFirst(s: LinShape): Why {
  const f = s.a + s.b;
  if (isRow(s.g)) {
    const lost = f * 3 - countOf(s.g, 3);
    return why(
      s.why.title,
      s.why.rule,
      [
        { play: [apart(s.g, s.name, 0), apart(s.g, s.name, 1), apart(s.g, s.name, 2)], note: `ばらばらなら $${f}×3=${f * 3}$ ${s.unit}。くっつけると、#e{赤い $${lost}$ ${s.unit}}の分だけ少なくなる`, ms: 1100 },
        { lines: [eq(`${f}×3-${lost}`, `${countOf(s.g, 3)}`), eq(`${lin(s.a, s.b).replace('n', '×3')}`, `${countOf(s.g, 3)}`)], note: '3番目の図で確かめると、同じ数になる' },
      ],
      `$${s.a}n$ だけだと、はじめの $${s.b}$ ${s.unit}をわすれている。$n=1$ を入れて、1番目の図と合うか確かめよう。`,
    );
  }
  if (s.g === 'gosq' || s.g === 'gotri')
    return why(
      s.why.title,
      s.why.rule,
      [
        { fig: three(s.g, s.name, { count: 3, tag: (n) => `"1辺 "${n + 1}"個"` }) },
        { text: `だから、1辺の個数は $n+1$ 個。かどを重ねないように ${s.a} つに分けると、1つのまとまりは $n$ 個になる。` },
      ],
      `「番号」と「1辺の個数」は、べつの数。問題文の $n$ が、どちらを表しているかを見よう。`,
    );
  if (s.g === 'ell')
    return why(s.why.title, s.why.rule, [
      { fig: gen(s.g, s.name, 'alt', altOf(s)) },
      { lines: [eq(th(3), '3+3-#e{1}'), eq('', '5')], note: '3番目の図は、たてに3個、横に3個、かどが1個' },
    ], '$n=1$ を入れると $2×1-1=1$。1番目の図と、ちゃんと合う。');
  if (s.g === 'peri')
    return why(s.why.title, s.why.rule, [
      { play: [three(s.g, s.name), three(s.g, s.name, { mode: 'grow', count: 3, unit: s.unit, plus: [4, 4] })], note: '右に1列つけると、#b{上・下・左・右を向いた辺}が、1つずつ増える', ms: 1100 },
      { lines: [eq(th(1), '#b{4}×1=4'), eq(th(2), '#b{4}×2=8'), eq(th(3), '#b{4}×3=12')], note: '周りを 1 cm ずつなぞって数えた長さと合う' },
    ], '正方形の個数は $1$、$3$、$6$ と、増え方が変わる。周りの長さは $4$、$8$、$12$ と、同じだけ増える。');
  if (s.g === 'tile')
    return why(s.why.title, s.why.rule, [
      { fig: three(s.g, s.name, { mode: 'main', count: 3, tag: (n) => `4+4×${n}` }), note: '#a{青}がかどの 4 枚、#b{橙}が辺にそった分' },
    ], '$n=1$ を入れると $4×1+4=8$。1番目の図で、周りの 8 枚を数えて確かめよう。');
  return why(s.why.title, s.why.rule, [
    { fig: three(s.g, s.name, { mode: 'main', count: 3, tag: (n) => `1+4×${n}` }), note: '#a{青}のまん中は、いつも 1 個。#b{橙}だけが増えていく' },
    { lines: [eq('5×3', '15'), eq('1+4×3', '13')], note: '3番目の図を数えると 13 個。$5n$ では合わない' },
  ], '$n=1$ のときだけ合っても、だめ。$n=2$、$n=3$ でも確かめよう。');
}

/** 別の数え方（正方形・三角形の周り、タイル）で、かどをどう数えているか */
export function whyAlt(s: LinShape): Why {
  const k = s.a;
  if (s.g === 'peri')
    return why('でこぼこを動かしても、長さが変わらないのは？', '1つ1つの辺を、**向きも長さも変えずに**ずらしているだけだから。集めると、1辺が $n$ cm の正方形の周りになる。', [
      { play: [periFig(4, 0, '4'), periFig(4, 1, '4')], note: '4番目の図。階段のでこぼこが、まっすぐな辺になる', ms: 1500 },
      { lines: [ctr('4×4=16')], note: '正方形の周りの長さも、階段の周りの長さも $16$ cm' },
    ]);
  if (s.g === 'tile')
    return why('4つの組に、うまく分かれるのは、なぜ？', 'かどは 4 つ、辺も 4 つ。**どの辺にも、かどを1つずつ**つけると、重なりも、数えのこしも出ない。', [
      { fig: gen('tile', s.name, 'alt', altOf(s)) },
      { lines: [eq('4×(3+1)', '16'), eq('4×3+4', '16')], note: '3番目の図で確かめると、どちらの式でも 16 枚' },
    ]);
  return why(`かどの ${k} 個をひくのは、なぜ？`, 'かどの石は、**となりあう2つの辺の、どちらにも入っている**から。1回分をひくと、ちょうどになる。', [
    { play: [ringFig(k, 4, 'plain'), ringFig(k, 4, 'both'), ringFig(k, 4, 'corner')], note: `3番目の図は、1辺が 4 個。#e{赤い $${k}$ 個}が、2つのわくに入っている`, ms: 1100 },
    { lines: [eq(`${k}×4-${k}`, `${k * 3}`)], note: `3番目の図を数えた $${k * 3}$ 個と合う` },
  ], `「1辺の個数×${k}」だけだと、かどを2回数えたままになる。`);
}

/** なぜ (n−1) 回なのか。1番目には、増える分がまだ無い */
export function whyNm1(first: string, a: number | string, unit = '', fig?: Scene, mai = false): Why {
  const lb = (n: number): string => (mai ? `${n}枚` : th(n));
  const A = String(a);
  return why(
    'なぜ、n 回ではなく (n−1) 回なの？',
    mai ? '**1枚めは、まるごとの長さ**だから。のびるのは2枚めから。2枚で1回、3枚で2回と、いつも枚数より 1 少ない。' : '**1番目には、増える分がまだ無い**から。2番目で1回、3番目で2回。たす回数は、いつも番号より 1 少ない。',
    [
      ...(fig ? [{ fig }] : [{ play: [hops(1, A), hops(2, A), hops(3, A), hops(4, A)], note: '矢印の数を数えよう。4番目まで進むのに、矢印は3本', ms: 900 }]),
      { lines: [eq(lb(1), `${first}`), eq(lb(2), `${first}+#b{${A}}`), eq(lb(3), `${first}+#b{${A}}+#b{${A}}`), eq(lb(4), `${first}+#b{${A}}+#b{${A}}+#b{${A}}`)], ...(unit ? { note: `${mai ? '4枚' : '4番目'}では、$${A}$ ${unit}${mai ? ' ' : ''}を3回たしている` } : {}) },
    ],
    '指が5本あっても、指のあいだは4つ。「あいだの数」は、1 少ない。',
  );
}
/** 1番目 → 2番目 →… の矢印 */
function hops(k: number, a: string): Scene {
  const els: El[] = [];
  const X = (i: number): number => 42 + (i - 1) * 81;
  for (let i = 1; i <= 4; i++) {
    const on = i <= k;
    els.push(box(`b${i}`, X(i) - 25, 34, 50, 30, { pen: on ? 'c' : 'g', fill: on ? 0.15 : 0, o: on ? 1 : 0.4 }));
    els.push(txt(`t${i}`, at(X(i), 49), th(i), { size: 14, o: on ? 1 : 0.4 }));
    if (i < 4 && i < k) {
      els.push(seg(`s${i}`, at(X(i) + 28, 49), at(X(i + 1) - 28, 49), { ends: '>', pen: 'b', w: 2.4, hot: i === k - 1 }));
      els.push(txt(`q${i}`, at((X(i) + X(i + 1)) / 2, 20), a.startsWith('-') || a.startsWith('+') ? a : `+${a}`, { pen: 'b', size: 15, bold: true }));
    }
  }
  return paper(els, 76, `1番目から${k}番目まで進む矢印。矢印は${k - 1}本`);
}

/** なぜ増え方を見るのか */
export function whyGrow(s: LinShape, big: number): Why {
  return why(
    '増え方を見るのは、なぜ？',
    '**毎回同じだけ増える**と分かれば、図をぜんぶかかなくても、「増える分×回数」のかけ算で数えられるから。',
    [
      { play: [three(s.g, s.name), three(s.g, s.name, { mode: 'grow', count: 3, unit: s.unit, plus: [s.a, s.a] })], note: `#b{橙}が、1つ前の図から増えた $${s.a}$ ${s.unit}` },
      { text: `たとえば $${big}$ 番目の図を${s.g === 'peri' ? 'かいて、周りをなぞる' : `、1${s.unit}ずつかく`}のはたいへん。でも、$${s.a}$ ${s.unit}ずつ増えるなら、$${s.a}×$（回数）で、まとめて数えられる。` },
    ],
    `「$${s.a}$ 増える」と「$${s.a}$ 倍になる」は、ちがう。$${countOf(s.g, 1)}$ の $${s.a}$ 倍が $${countOf(s.g, 2)}$、というわけではないよ。`,
  );
}

/** 1番目・2番目・3番目を同じ形の式に書くわけ */
export function whySplit(s: LinShape): Why {
  const c = (n: number): string => `${countOf(s.g, n)}`;
  const m = (n: number): string => (s.g === 'ell' ? `#a{1}+#b{2}×${n - 1}` : `${s.b ? `#a{${s.b}}+` : ''}#b{${s.a}}×${n}`);
  return why(
    '計算しないで、式のまま書くのは、なぜ？',
    `$${c(1)}$、$${c(2)}$、$${c(3)}$ と計算してしまうと、**番号とのつながりが見えなくなる**から。`,
    [
      { lines: [eq(th(1), m(1)), eq(th(2), m(2)), eq(th(3), m(3))], note: s.g === 'ell' ? '変わるのは、さいごの $0$、$1$、$2$ だけ。いつも、番号より 1 小さい' : '変わるのは、さいごの $1$、$2$、$3$ だけ。これが、番号と同じ' },
      { text: s.g === 'ell' ? 'だから $n$ 番目は、変わる所を $(n-1)$ にすればよい。' : 'だから $n$ 番目は、変わる所を $n$ にすればよい。' },
    ],
  );
}

/** 式の n に数を入れた形。省いてある × ももどす（2n → 2×5、n(n+1) → 5×(5+1)、n^2 → 5^2） */
const putIn = (f: string, n: number): string =>
  f
    .replace(/(\d)n/g, '$1×n')
    .replace(/n\(/g, 'n×(')
    .replace(/n\^2/g, `#b{${n}^2}`)
    .replace(/n/g, `#b{${n}}`);
/** n に数を入れるわけ */
export const whyPut = (f: string, n: number, what: string, row = false): Why =>
  why(
    `n に ${n} を入れるのは、なぜ？`,
    '$n$ は「何番目か」を入れる場所。式ができれば、**どの番号でも、入れて計算するだけ**で答えが出る。',
    [
      { lines: [eq('n番目', f), eq(th(1), putIn(f, 1)), eq(th(n), putIn(f, n))], note: '式の形は同じ。$n$ の所だけが変わる' },
      { text: row ? `$${n}$ 番目まで数を順に書いていかなくても、1回の計算でわかる。` : `図を $${n}$ 番目までかいて${what}を数えなくても、1回の計算でわかる。` },
    ],
    'かけ算の記号は、文字のときは省いてある。数を入れるときは、$×$ をもどそう。',
  );

/** 「＝全部の数」とおくわけ */
export const whyEq = (f: string, T: number, unit: string, idx = '番号', self = '$n$ 番目', whole = '全部の数'): Why =>
  why(
    `${idx}が分からないのに、式を立てられるの？`,
    `分からない${idx}を $n$ のままにしておけば、${self}は $${f}$ と書ける。それが $${T}$ になる、と言えばよい。`,
    [
      { lines: [eq('"式で書くと"', f), eq('"問題の数"', `${T}`), eq(f, `${T}`)], note: '同じものを、2通りに書いて ＝ でつなぐ' },
    ],
    `$${T}$ を $n$ に入れないように。$${T}$${unit ? ` ${unit}` : ' '}${unit === 'cm' ? ' ' : ''}は${whole}で、${idx}ではないよ。`,
  );

/** はじめの分をよけるわけ（両辺から同じ数をひく） */
export function whyTake(a: number, b: number, T: number, unit: string, baseT: string): Why {
  const add = b < 0,
    B = Math.abs(b);
  return why(
    add ? `両辺に ${B} をたすのは、なぜ？` : `両辺から ${B} をひくのは、なぜ？`,
    `**$${lin(a, 0)}$ だけを残したい**から。左右に同じことをすれば、左右は等しいままになる。`,
    [
      { play: [bandFig(a, b, T, unit, 0), bandFig(a, b, T, unit, 1)], note: add ? `左右の両方に、#c{$${B}$} をたす` : `全部の $${T}$ から、${baseT}をよける`, ms: 1200 },
      { lines: [eq(lin(a, b), `${T}`), eq(lin(a, 0), `${T}#e{${sMx(-b)}}`)] },
    ],
    add ? undefined : `片方だけからひくと、左右が等しくなくなってしまう。`,
  );
}
/** わるわけ */
export const whyDiv = (a: number, M: number, unit: string, idx = '番号'): Why =>
  why(
    `${a} でわると、${idx}が出るのは、なぜ？`,
    `$${lin(a, 0)}$ は「$${a}$ ${unit}${unit === 'cm' ? ' ' : ''}ずつのまとまりが $n$ 回分」。**$${M}$ の中に $${a}$ が何回分あるか**が、${idx}になる。`,
    [
      { fig: packs(a, M, unit) },
      { lines: [eq(`${a}×n`, `${M}`), eq('n', `${M}÷${a}`)], note: 'かけ算の逆だから、わり算で求められる' },
    ],
  );
/** 逆に求めるときの帯の図。st 0：式と全部の数をならべる、1：左右から同じ分をよける（たす）、2：右を計算したあと */
export function bandFig(a: number, b: number, T: number, unit: string, st: 0 | 1 | 2): Scene {
  const W = 280,
    x0 = 24,
    w0 = 44;
  const u = unit ? `"${unit}"` : '';
  const B = Math.abs(b),
    M = T - b;
  const els: El[] = [];
  const band = (id: string, x: number, y: number, w: number, t: string, pen?: 'a' | 'b' | 'c', o = 1): void => {
    els.push(box(`${id}0`, x, y, w, 30, { ...(pen ? { pen } : {}), fill: pen ? 0.2 : 0.08, o }), txt(`${id}t`, at(x + w / 2, y + 15), t, { ...(pen ? { pen } : {}), size: 15, bold: true, o }));
  };
  if (b > 0) {
    /* はじめの分を、上と下へよける */
    const dy = st ? 12 : 0,
      o = st === 0 ? 1 : 0.4;
    band('p', x0, 22 - dy, w0, `${B}`, 'a', o);
    band('n', x0 + w0, 22, W - w0, lin(a, 0), 'b');
    if (st) band('q', x0, 72 + dy, w0, `${B}`, 'a', o);
    band('t', st ? x0 + w0 : x0, 72, st ? W - w0 : W, st === 0 ? `${T}${u}` : st === 1 ? `${T}-${B}` : `${M}${u}`);
  } else if (b < 0) {
    band('n', x0, 22, st === 2 ? W : W - w0, st === 2 ? lin(a, 0) : lin(a, b), 'b');
    band('t', x0, 72, st === 2 ? W : W - w0, st === 2 ? `${M}${u}` : `${T}${u}`);
    if (st === 1) {
      band('p', x0 + W - w0, 22, w0, `+${B}`, 'c');
      band('q', x0 + W - w0, 72, w0, `+${B}`, 'c');
    }
  } else {
    band('n', x0, 22, W, lin(a, 0), 'b');
    band('t', x0, 72, W, `${T}${u}`);
  }
  const now = st === 0 ? '上の帯が式、下の帯が問題の数。同じ長さ' : st === 1 ? (b > 0 ? '上と下の帯から、同じ分をよけた図' : '上と下の帯に、同じ分をたした図') : `${lin(a, 0)} の帯と、${M} の帯が同じ長さ`;
  return paper(els, 124, now);
}
/** まとまりが何回分あるかの図。q が決まったら回数を、あまりがあれば、はんぱも書く */
export function packs(a: number, M: number, unit: string, q?: number, r = 0): Scene {
  const els: El[] = [];
  const u = unit ? `"${unit}"` : '';
  /* 4つまでなら、本当の個数だけならべる。それより多いときは、とちゅうを「…」にする */
  const m = Math.floor(M / a),
    few = m >= 1 && m <= 4,
    left = few ? (PW - (m * 61 - 6 + (r ? 40 : 0))) / 2 : 14;
  if (few && r) els.push(box('kr', left + m * 61, 28, 34, 32, { pen: 'e', fill: 0.14 }), txt('krt', at(left + m * 61 + 17, 44), `${r}`, { pen: 'e', size: 14, bold: true }));
  (few ? Array.from({ length: m }, (_, i) => i) : [0, 1, 2, 4]).forEach((i) => {
    const x = left + i * 61;
    els.push(box(`k${i}`, x, 28, 55, 32, { pen: 'b', fill: 0.2 }), txt(`kt${i}`, at(x + 27.5, 44), `${a}${u}`, { pen: 'b', size: 14, bold: true }));
  });
  if (!few) els.push(txt('d', at(14 + 3 * 61 + 27, 44), '"…"', { size: 20, pen: 'b' }));
  els.push(txt('n', at(PW / 2, 78), `"このまとまりが "${q ?? 'n'}"回分${r ? 'と、あまり ' : ''}"${r || ''}`, { size: 14 }), txt('m', at(PW / 2, 12), `"合わせて "${M}${u}`, { size: 14 }));
  return paper(els, 90, `${a} ずつのまとまりが n 回分で、合わせて ${M}`);
}

/* ---- 増え方が増える図 ---- */

/** 1, 3, 5, … と増えていくと n×n になる（L字の形に分けて見る） */
export function whySquare(s: Shape): Why {
  /* 長方形（横がたてより 1 多い）は、左に1列多いだけで、同じように L 字で増える */
  const rect = s.g === 'rect',
    c0 = rect ? 0 : 1;
  const f = (k: number): Scene => {
    const els: El[] = [];
    const U = 26,
      x0 = (PW - (rect ? 4 : 5) * U) / 2;
    for (let r = 1; r <= k; r++)
      for (let c = c0; c <= k; c++) {
        const L = Math.max(r, c);
        els.push(dotp(`d${r}-${c}`, at(x0 + (c - 0.5) * U, 5 * U - (r - 0.5) * U + 6), { r: 8, pen: L === k && k > 1 ? 'b' : 'a', hot: L === k && k > 1 }));
      }
    return paper(els, 5 * U + 12, `${k}番目の${rect ? '長方形' : '正方形'}。1つ前から ${rect ? 2 * k : 2 * k - 1} 個増えた`);
  };
  return why(
    '増える数が毎回ちがうのに、式にできるの？',
    '増え方だけを追うと、むずかしい。でも、**たてと横にならんだ形**と見れば、かけ算1つで数えられる。',
    [
      { play: [f(1), f(2), f(3), f(4), f(5)], note: `#b{橙}のL字は、${rect ? '4個、6個、8個、10個' : '3個、5個、7個、9個'}と増えていく。でも、いつも「たて×横」の${rect ? '長方形' : '正方形'}になっている`, ms: 800 },
      rect
        ? { lines: [ctr('2+4+6=12=3×4'), ctr('2+4+6+8=20=4×5')], note: '2からはじめて、偶数を順にたすと、1つちがいの2つの数をかけた数になる' }
        : { lines: [ctr('1+3+5=9=3×3'), ctr('1+3+5+7=16=4×4')], note: '1からはじめて、奇数を順にたすと、同じ数を2回かけた数になる' },
    ],
  );
}
