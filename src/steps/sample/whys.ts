/* 標本調査の「なぜ？」。どれも、その問題の数で図をかく。 */
import { boxAt, at, bell, em, paper, pot, PW, sheet, share, spread, type Shape, mixOrder } from './figs.ts';
import { txt, type El, type Scene } from '../../figure/scene.ts';
import { why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { wd } from './base.ts';

/** 母集団の中で、目あてのものが上にかたまっているならび → まぜたならび */
function known(shape: Shape, f: number, o: { mix: string | null; out?: 'top' | 'any'; tray: string; bag: string }): El[] {
  const D = 40,
    m = 10,
    hit = share(D, f);
  /* 番号 0〜m−1 が標本。かたまっているときに上から取ると、目あてのものばかりになる */
  const inS = o.out === 'top' ? Math.min(m, hit) : share(m, f);
  const pen = (i: number): 'e' | null => (i < m ? (i < inS ? 'e' : null) : i - m < hit - inS ? 'e' : null);
  let order: number[] | undefined;
  if (o.mix === null) {
    /* 目あてのものから順に、上の段へならべる */
    const ids = Array.from({ length: D }, (_, i) => i).sort((a, b) => (pen(a) ? 0 : 1) - (pen(b) ? 0 : 1) || a - b);
    order = [];
    ids.forEach((id, at2) => (order![id] = at2));
  } else order = mixOrder(D, o.mix);
  return pot({ shape, D, m, bag: o.bag, tray: o.tray, out: !!o.out, pen, order });
}

/** 比（割合）が等しいとみてよいわけ */
export const whyRatio = (shape: Shape, f: number, hit: string): Why =>
  why(
    '標本と全体の割合が、同じでいいの？',
    '**無作為に取り出した標本は、全体を小さくしたもの**とみてよい。だから、割合もだいたい同じになる。',
    [
      {
        play: [
          sheet(known(shape, f, { mix: null, bag: '全体', tray: '標本' }), `${hit}が、箱の上のほうに かたまっている図`, 108),
          sheet(known(shape, f, { mix: 'w1', bag: '全体', tray: '標本' }), `よくまざって、${hit}が 全体にちらばった図`, 108),
          sheet(known(shape, f, { mix: 'w1', out: 'any', bag: '全体', tray: '標本' }), `まざった中から取り出した標本にも、${hit}が だいたい同じ割合で入っている図`, 108),
        ],
        note: `よくまざっていれば、どこから取っても、${hit}の割合はだいたい同じ`,
      },
      { text: 'スープの味見と同じ。よくかきまぜれば、スプーン1杯で、なべ全体の味が分かる。' },
    ],
    'ぴったり同じになるわけではない。だから、答えには「およそ」をつける。',
  );

/** 無作為に選ぶわけ */
export const whyRandom = (shape: Shape, f: number, hit: string): Why =>
  why(
    'なぜ、無作為に取り出すの？',
    '**無作為に取り出す**とは、どれも同じように選ばれるようにすること。そうしないと、標本がかたよって、全体のようすが分からない。',
    [
      { fig: sheet(known(shape, f, { mix: null, out: 'top', bag: '全体', tray: '上から取った標本' }), `上にかたまったまま、上から取ると、標本が${hit}ばかりになる図`, 108), note: `まざっていないまま上から取ると、標本は${hit}ばかり。全体の割合と、まるでちがう` },
      { fig: sheet(known(shape, f, { mix: 'w1', out: 'any', bag: '全体', tray: '無作為な標本' }), `よくまぜてから取ると、標本の割合が全体とにている図`, 108), note: 'どれも同じように選ばれるようにすると、全体とにた標本になる' },
    ],
    '「無作為」は「てきとうに、好きなものを取る」ことではないよ。',
  );

/** 何本かの帯をならべた図（標本を取りなおすと、少しずつちがう） */
export function trials(rows: readonly { f: number; l: string; r: string }[], alt: string): Scene {
  const els: El[] = [];
  rows.forEach((q, i) => {
    const y = 20 + i * 46;
    const x = PW * Math.min(1, Math.max(0, q.f));
    els.push(boxAt(`z${i}`, 0.8, y, PW - 1.6, 18, { pen: 'c', fill: 0.1, w: 1.5 }));
    if (x > 1) els.push(boxAt(`y${i}`, 0.8, y, Math.max(3, x - 1.6), 18, { pen: 'e', fill: 0.42, w: 1.5 }));
    const s = Math.min(13, (PW - 12) / (em(wd(q.l)) + em(wd(q.r))));
    els.push(txt(`l${i}`, at(1, y - 10), wd(q.l), { anchor: 'l', size: s, pen: 'e', bold: true }), txt(`r${i}`, at(PW - 1, y - 10), wd(q.r), { anchor: 'r', size: s, bold: true }));
  });
  return paper(els, 12 + rows.length * 46, alt);
}
/** 答えに「およそ」をつけるわけ。est は、標本の中の数 → 推定した数 */
export function whyAbout(o: { n: number; k: number; hit: string; u: string; est: (k: number) => number; what: string }): Why {
  const p = o.k / o.n;
  const d = Math.max(1, Math.round(Math.sqrt(o.n * p * (1 - p)) * 0.8));
  const ks = [o.k, o.k - d, o.k + d].filter((v) => v >= 1 && v <= o.n);
  return why(
    'なぜ、答えに「およそ」をつけるの？',
    '標本を取りなおすと、中身は少し変わる。だから、推定した数は**ぴったりではなく、およその数**。',
    [
      {
        fig: trials(
          ks.map((k, i) => ({ f: k / o.n, l: `${i + 1}回目 ${o.hit} ${k}${o.u}`, r: `→ およそ ${Math.round(o.est(k))}${o.u}` })),
          `標本を取りなおすと、${o.hit}の数が ${ks.join('、')} と変わり、推定も変わることを表す帯`,
        ),
        note: `もし取りなおして、${o.hit}が ${ks.slice(1).join('・')} ${o.u}になったら、${o.what}の推定も変わる（2回目からは、例の数）`,
      },
      { text: 'でも、大きくは外れない。ようすを知るには、じゅうぶん役に立つ。' },
    ],
    '「ちょうど」と言い切らないようにしよう。',
  );
}

/** 標本を大きくするとよいわけ */
export function whyBig(p: number, n: number): Why {
  const se = (m: number): number => 100 * Math.sqrt((p * (1 - p)) / m);
  const wide = Math.min(48, Math.max(6, 2.3 * se(n)));
  const c = 100 * p;
  /* 標本の中の数は整数。だから、割合は 1/m ずつの、とびとびの値になる */
  const dots = (m: number): number[] => bell(c, se(m)).map((v) => (Math.round((v * m) / 100) * 100) / m).filter((v) => v >= 0 && v <= 100);
  const step = wide > 25 ? 20 : wide > 12 ? 10 : wide > 5 ? 5 : 2;
  return why(
    '標本を大きくすると、何がよいの？',
    '標本が**大きいほど**、標本の割合は全体の割合の近くに集まる。だから、推定が外れにくい。',
    [
      {
        fig: spread({
          min: Math.max(0, c - wide),
          max: Math.min(100, c + wide),
          step,
          axis: wd('標本での割合（％）'),
          mu: { v: c, t: wd('全体の割合') },
          rows: [
            { id: 'a', name: `${n} ずつ取る`, v: dots(n), pen: 'b', range: true },
            { id: 'b', name: `${n * 4} ずつ取る`, v: dots(n * 4), pen: 'c', range: true },
          ],
          alt: `標本を何回も取ったときの割合を点で表した図。${n * 4} ずつ取ったほうが、はばがせまい`,
        }),
        note: '点1つが、標本1回分（計算で作った例）。大きい標本のほうが、はばがせまい',
      },
    ],
    'ただし、選び方がかたよっていたら、いくら大きくしても正しくならない。',
  );
}

/** 全部は調べないわけ */
export const whyAll = (N: string, u: string): Why => {
  const m = Number(N);
  /* 分だけだと、どれくらい大変か分からないので、時間や日になおす */
  const long = m >= 2880 ? `休まずに続けて、およそ ${Math.round(m / 1440)} 日` : m >= 300 ? `休まずに続けて、およそ ${Math.round(m / 60)} 時間` : '数がふえるほど、もっと長くなる';
  return why(
    'なぜ、全部を調べないの？',
    '全部を調べると、**時間・手間・お金**がかかりすぎることがある。調べると**こわれて、なくなる**ものもある。',
    [
      { lines: ctr(`1'分'×${N}=${N}'分'`), note: `1つに 1分かかるとすると、$${N}$ ${u}を全部調べるのに $${N}$ 分。${long}` },
      { text: '一部を無作為に選んで調べれば、少ない手間で、全体のようすが だいたい分かる。' },
    ],
    '「めんどうだから」ではなく、「何が、どうたいへんか」を言えるようにしよう。',
  );
};

/** 外側の積と内側の積が等しいわけ（数だけの例） */
export const WHY_CROSS: Why = why(
  'なぜ、外側と内側の積が等しいの？',
  '等しい比は、**比の値も等しい**。その等式の両辺に、2つの分母をかけると、かけ算の形になる。',
  [
    { text: '数だけの比例式で見てみよう。' },
    { lines: ctr('2:3=8:12') },
    { lines: eq('[2/3]', '[8/12]'), note: '比の値（前の数 ÷ 後ろの数）で書く' },
    { lines: ctr('[2/~{3}{1}]×~{3}{1}×12=[8/~{12}{1}]×3×~{12}{1}'), note: '両辺に $3$ と $12$ をかけると、分母が消える' },
    { lines: eq('#d{2}×#d{12}', '#b{3}×#b{8}'), note: '左辺は**外側**の2つ、右辺は**内側**の2つの積になる' },
  ],
  'かける相手は、外側どうし・内側どうし。となりどうしではないよ。',
);

/** がい数にするわけ */
export const whyRound = (x: string, r: number, s: number): Why =>
  why(
    'なぜ、がい数で答えるの？',
    '標本から出した数は、もともと**ぴったりではない**。細かい位まで書いても、その位は当てにならない。',
    [
      { lines: eq(x, String(r), '≒'), note: s === 1 ? '個数や人数は整数。小数の部分は、四捨五入する' : `$${s}$ ごとの、きりのよい数にする。きりのよい数のほうが、「およそ」が伝わる` },
      { text: s === 1 ? '「小数第一位」の数字が 0〜4 なら切り捨て、5〜9 なら切り上げ。' : '求めたい位の、1つ下の位を四捨五入する。0〜4 なら切り捨て、5〜9 なら切り上げ。' },
    ],
  );
