/* 比例STEP の、どの型でも使う道具：式の書き方・代入・比例定数の求め方・ブロックをつんだ図・よく使う「なぜ？」。
 *
 * この単元の核は1つ：**x が 2倍、3倍になると、y も 2倍、3倍になる**。表・式・グラフは、同じことの3つの顔。
 * だから、比例定数 a は、表の「y÷x」でも、式の x の前でも、グラフの「右へ1 進んだときの高さ」でも、同じ紫で書く。
 *
 * 色の約束（この単元の、式・文・図・表のどこでも同じ）
 *   #b だいだい … x のもの（x の値・x の変域）
 *   #c 緑 ……… y のもの（y の値・y の変域）
 *   #d 紫 ……… 比例定数 a
 *   #a 青 ……… グラフの直線
 *   #e 赤 ……… 気をつける所 */
import { Q, Q1, qabs, qdecPlaces, qdiv, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError, type EdNode } from '../../core/step.ts';
import { at, boxAt } from '../../figure/chart.ts';
import { FuncFig, HOP, HOP2, type Hop } from '../../figure/funcfig.ts';
import { dotp, txt, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, why, type Builder } from '../../kit/build.ts';
import { ctr, eq, type Line } from '../../kit/line.ts';
import type { Ask, Kind, KitSolution, Quiz, Why } from '../../kit/theme.ts';
import { nodesStr, rNum, type Vals } from '../../kit/vals.ts';
import { coefMx, nMx, pMx, qnum, toQ } from '../../math/num.ts';
import { alt, altPro, fitPlane, fOf, nameLine, nOf, proMx, stairsFig, type Pro } from './fit.ts';

export { alt, altPro, fitPlane, fOf, nameLine, nOf, proMx, type Pro };
export { around, labelAt, neat, offAxis, px, scaleOf, sOf, spotAt, spotsAt, stairsFig, tallOn } from './fit.ts';

/** 1つの型。theme.ts が、これをならべて単元にする */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface Mod<P = any> {
  kind: Kind;
  read(v: Vals): P;
  text(p: P): string;
  ask(p: P): Ask;
  start(p: P): string;
  solve(p: P): KitSolution;
}

/* ---- 比例の式 ---- */

export const pro = (a: number | Rat, dec: boolean = false): Pro => ({ a: toQ(a), dec });
/** x のときの y */
export const yAt = (l: Pro, x: Rat | number): Rat => qmul(l.a, toQ(x));
/** 比例定数を紫で書いた ax */
export const proPen = (l: Pro): string => (qeq(l.a, Q1) ? 'x' : qeq(l.a, Q(-1)) ? '#d{-}x' : `#d{${nOf(l, l.a)}}x`);
/** 代入した式：3×2。比例定数が 1 や −1 のときは、教科書と同じように 2・-(-3) と書く */
export function subMx(l: Pro, x: Rat | number): string {
  const q = toQ(x);
  if (qeq(l.a, Q1)) return `#b{${nOf(l, q)}}`;
  if (qeq(l.a, Q(-1))) return q.n ? `#d{-}#b{${pMx(q, l.dec)}}` : '#b{0}';
  return `#d{${nOf(l, l.a)}}×#b{${pMx(q, l.dec)}}`;
}
/** 代入の計算を1行に書いたもの（3×2=6） */
export function subLine(l: Pro, x: Rat | number): string {
  const y = nOf(l, yAt(l, x)),
    s = subMx(l, x);
  return qeq(l.a, Q1) || (qeq(l.a, Q(-1)) && toQ(x).n >= 0) ? `#c{${y}}` : `${s}=#c{${y}}`;
}
/** 座標の記法。「,」のすぐあとの − は、ひき算の記号とみなされて間があくので、空白（" "）をはさむ */
export const pair = (x: string, y: string): string => `(${x}," "${y})`;
export const ptMx = (x: Rat | number, y: Rat | number, dec: boolean = false, color: boolean = false): string => (color ? pair(`#b{${nMx(x, dec)}}`, `#c{${nMx(y, dec)}}`) : pair(nMx(x, dec), nMx(y, dec)));
/** 画面に出すただの文字（タイトル用）。[2/3]x → (2/3)x */
export const flat = (s: string): string =>
  s
    .replace(/#[a-g]\{([^{}]*)\}/g, '$1')
    .replace(/\[([^\][]+)\/([^\][]+)\](?=[a-z])/g, '($1/$2)')
    .replace(/\[([^\][]+)\/([^\][]+)\]/g, '$1/$2')
    .replace(/\^\{?2\}?/g, '²')
    .replace(/\^\{?3\}?/g, '³')
    .replace(/[{}'"$]/g, '')
    .replace(/-/g, '−')
    .replace(/\+/g, '＋')
    .replace(/=/g, '＝');
export const flatPro = (l: Pro): string => `y＝${flat(proMx(l))}`;

/** 数の大きさと分母が、図にできる範囲か */
export function checkSize(name: string, q: Rat, max: number = 1000, den: number = 12): void {
  if (Math.abs(qnum(q)) > max) throw new UserError(`${name}が大きすぎます。${max} までの数にしてください`);
  if (q.d > den && 100 % q.d !== 0) throw new UserError(`${name}の分母が大きすぎます。${den} までの分母にしてください`);
}
/** 欄に小数で打たれたか */
export const isDec = (...a: readonly (readonly EdNode[])[]): boolean => a.some((f) => nodesStr(f).includes('.'));
/** 欄から比例定数を読む（y＝□x の □）。0 は断る */
export function rCoef(a: readonly EdNode[], name: string = '比例定数', max: number = 60, den: number = 10): Pro {
  if (!a.length) throw new UserError(`${name}を入れてください。y＝x なら 1、y＝−x なら −1 です`);
  const q = rNum(a, name);
  if (!q.n) throw new UserError(`${name}が 0 だと、y はいつも 0 になり、比例とはいえません。0 でない数にしてください`);
  checkSize(name, q, max, den);
  return { a: q, dec: isDec(a) && qdecPlaces(q) >= 0 };
}

/* ---- 比例定数を求める（式を求める問題・表・グラフを読む問題で、同じ手） ---- */

export interface FindOpt {
  /** 図：値を式に入れるとき・a が求まったとき */
  figIn?: Scene;
  figOut?: Scene;
  whyIn?: Why;
  /** はじめの行の説明 */
  desc?: string;
}
/** x0 のとき y0 から、比例定数 a を求める2まとまり。式は「y＝ax に代入 → a について解く」。x0 は 0 でない */
export function findA(b: Builder, l: Pro, x0: Rat, o: FindOpt = {}): void {
  const y0 = yAt(l, x0),
    N = (q: Rat): string => nMx(q, l.dec),
    P = (q: Rat): string => pMx(q, l.dec);
  const X = `#b{${N(x0)}}`,
    PX = `#b{${P(x0)}}`,
    Y = `#c{${N(y0)}}`;
  const put = eq(Y, `#d{a}×${PX}`);
  b.add(put, {
    label: 'x と y の値を入れる',
    goal: '$y=ax$ に、分かっている1組の値を入れる',
    desc: o.desc ?? `$x=${X}$、$y=${Y}$ を、$y=#d{a}x$ に入れる`,
    fig: o.figIn,
    fresh: false,
    why: o.whyIn ?? whyOne(l, x0),
    quiz: choose(
      '$y=ax$ に値を入れると、どれ？',
      `$${N(y0)}=a×${P(x0)}$`,
      [
        /* 5 と −5 のときは、入れかえても同じ a になるので出さない */
        !qeq(qabs(x0), qabs(y0)) && [`$${N(x0)}=a×${P(y0)}$`, '左辺は $y$、$a$ にかけるのは $x$。どちらの値かな'],
        [`$${N(y0)}=a+${P(x0)}$`, '$ax$ は「$a$ かける $x$」のことだよ'],
        [`$${N(y0)}=a×${P(qneg(x0))}$`, '符号も、そのまま入れよう'],
      ],
      `左に $y$、右の $x$ に $${N(x0)}$ が入った`,
    ),
  });
  const wrong = [qdiv(x0, y0), qneg(l.a), qmul(x0, y0), Q(y0.n * x0.d - x0.n * y0.d, y0.d * x0.d), Q(1, 1)];
  const notes = ['わる向きが逆になっているよ。$y÷x$ で求めよう', '符号をたしかめよう。同じ符号なら ＋、ちがう符号なら −', 'かけるのではなく、$a$ にかかっている数でわるよ', '差ではなく、$y$ が $x$ の何倍かを求めるよ', '$a$ の値を、もう一度計算してみよう'];
  b.group({
    label: '比例定数を求める',
    goal: '$a$ の値を求める',
    desc: `$y$ が $x$ の何倍かを求める。$#d{a}=${Y}÷${PX}=#d{${N(l.a)}}$`,
    quiz: choose('$a$ の値は、どれ？', `$a=${N(l.a)}$`, wrong.map((w, i) => !qeq(w, l.a) && Math.abs(w.d) <= 60 && [`$a=${nMx(w, l.dec && qdecPlaces(w) >= 0)}$`, notes[i]] as [string, string])),
  });
  const one = qeq(qabs(x0), Q1);
  b.step(eq(x0.n < 0 && one ? '-#d{a}' : one ? '#d{a}' : `${X}#d{a}`, Y), {
    label: '左右を入れかえる',
    desc: one && x0.n > 0 ? `$a×1$ は $a$ と同じ。求める $a$ を左に書く` : `$a×${P(x0)}$ は $${x0.n < 0 && one ? '-a' : one ? 'a' : `${N(x0)}a`}$ と書ける。求める $a$ を左に書く`,
  });
  if (one && x0.n > 0) return;
  if (!one) b.step(eq('#d{a}', `${Y}÷${PX}`), { label: '両辺を、同じ数でわる', desc: `両辺を $${N(x0)}$ でわる`, why: whyDiv(l, x0) });
  /* 分数でわるときは、逆数をかける手を省かない */
  if (!one && x0.d !== 1 && !l.dec) b.step(eq('#d{a}', `${Y}×#b{${pMx(qdiv(Q1, x0))}}`), { label: '逆数をかける', desc: `$${N(x0)}$ でわることは、$${N(qdiv(Q1, x0))}$ をかけることと同じ` });
  b.step(eq('#d{a}', `#d{${N(l.a)}}`), {
    label: 'a の値',
    desc: one ? '両辺の符号を変える' : `$${N(y0)}$ は $${N(x0)}$ の $${N(l.a)}$ 倍`,
    fig: o.figOut,
    ...(one ? { why: whyDiv(l, x0) } : {}),
  });
}
/** なぜ1組の値だけで式が決まるのか：原点を通る直線をまわすと、その点を通るのは1本だけ */
export function whyOne(l: Pro, x0: Rat): Why {
  const p: P2 = [qnum(x0), qnum(yAt(l, x0))],
    s = Math.abs(p[1] / p[0]),
    g = fitPlane([p], { h: 214, least: 8, leastY: 6 });
  const turn = [-1.2, -0.4, 0.45, 0.75, 1].map((k) => k * Math.sign(p[1] / p[0]) * s);
  const pt = dotp('p', p, { pen: 'e', r: 6 }),
    o = dotp('o', [0, 0], { pen: 'k', r: 4.5 });
  return why(
    'なぜ、1組の値だけで式が決まるの？',
    '比例の式 $y=ax$ で、分からない数は $a$ **1つだけ**。1組の値があれば、$a$ が決まる。',
    [
      {
        play: turn.map((k, i) => g.scene([...g.line('f', k, 0, { pen: i === 4 ? 'a' : 'g' }), o, pt], i === 4 ? '原点と、赤い点を通る直線' : '原点を通る直線をまわす')),
        note: `グラフは、かならず原点を通る。点 $${ptMx(x0, yAt(l, x0), l.dec)}$ も通る直線は、**1本だけ**`,
        ms: 800,
      },
    ],
    '$x=0$ のとき $y=0$ という組では、決まらない。どの比例も、$x=0$ なら $y=0$ だから。',
  );
}
/** なぜ y÷x か */
function whyDiv(l: Pro, x0: Rat): Why {
  const N = (q: Rat): string => nMx(q, l.dec),
    y0 = yAt(l, x0);
  return why(
    'なぜ、yをxでわるの？',
    '比例では、$y$ はいつも $x$ の $a$ 倍。「何倍か」は、**わり算**で求める。',
    [
      { lines: [eq('#c{y}', '#d{a}×#b{x}'), eq('#d{a}', '#c{y}÷#b{x}')], note: '$6$ が $2$ の何倍かを、$6÷2=3$ で求めるのと同じ' },
      { lines: ctr(`#d{${N(l.a)}}×#b{${pMx(x0, l.dec)}}=#c{${N(y0)}}`), note: `$#b{${N(x0)}}$ に $#d{${N(l.a)}}$ をかけると、たしかに $#c{${N(y0)}}$ になる` },
    ],
    `$x÷y$ とすると、逆の数になってしまう。$y$ **が先**だよ。`,
  );
}

/* ---- ブロックをつんだ図（座標をまだ習っていないレベル1で使う） ----
 * 表の列の真上に、y の大きさの棒を立てる。比例なら、同じ大きさのブロックが x 個つみ重なる。
 * 「x が 2倍なら、ブロックも 2倍」が、読まなくても見える。 */

export interface TowerOpt {
  xs: readonly Rat[];
  ys: readonly (Rat | null)[];
  names?: readonly [string, string];
  dec?: boolean;
  /** ブロック1つの大きさ（省くと、1本の棒のまま） */
  unit?: number;
  /** はじめからある量（灰色のブロック。y＝2x＋5 の 5） */
  base?: number;
  side?: boolean;
}
export interface TowerView {
  /** y が見えている列 */
  y: readonly number[] | 'all' | 'none';
  hops?: readonly Hop[];
  pick?: Readonly<Record<number, Pen>>;
  mark?: Readonly<Record<number, string>>;
  /** 表の下に「y÷x」の計算を書く列 */
  quot?: readonly number[];
  side?: { v: string; pen?: Pen; hot?: boolean };
  alt: string;
}
const BAR_H = 84;
export class Towers {
  readonly F: FuncFig;
  readonly o: TowerOpt;
  constructor(o: TowerOpt) {
    this.o = o;
    this.F = new FuncFig({ xs: o.xs, ys: o.ys, plane: false, top: BAR_H + HOP2 + 6, bottom: HOP2 + 10, ...(o.names ? { names: o.names } : {}), ...(o.dec ? { dec: true } : {}), ...(o.side ? { side: true } : {}) });
  }
  scene(v: TowerView): Scene {
    const { xs, ys, unit, base = 0 } = this.o,
      n = xs.length,
      on = v.y === 'all' ? xs.map((_, i) => i) : v.y === 'none' ? [] : v.y;
    const val = ys.map((q) => (q ? qnum(q) : 0)),
      lo = Math.min(0, ...val),
      hi = Math.max(0, ...val),
      k = (BAR_H - 16 - (lo < 0 && hi > 0 ? 14 : 0)) / (hi - lo || 1);
    const zero = 16 + hi * k - (hi === 0 ? 12 : 0);
    const els: El[] = [];
    const w = Math.min(30, (this.F.cell(0, 1)[0] - this.F.cell(0, 0)[0] || 60) * 0.62);
    els.push(boxAt('tz', this.F.cell(0, 0)[0] - 22, zero - 0.6, this.F.cell(0, n - 1)[0] - this.F.cell(0, 0)[0] + 44, 1.2, { pen: 'g', fill: 0.8, line: false, enter: 'none' }));
    for (let i = 0; i < n; i++) {
      if (!ys[i]) continue;
      const cx = this.F.cell(0, i)[0],
        y = val[i],
        show = on.includes(i),
        pen = v.pick?.[i] ?? 'c';
      if (!show) continue;
      const block = (id: string, from: number, to: number, p: Pen, fill: number): void => {
        const a = zero - Math.max(from, to) * k,
          h = Math.abs(to - from) * k;
        if (h > 0.4) els.push(boxAt(id, cx - w / 2, a, w, h, { pen: p, fill, w: 1.5, enter: 'fade' }));
      };
      const count = unit ? (y - base) / unit : 0;
      if (unit && count > 0.99 && count < 9.01 && Math.abs(count - Math.round(count)) < 1e-9) {
        if (base) block(`tb-${i}`, 0, base, 'g', 0.35);
        for (let j = 0; j < Math.round(count); j++) block(`tw-${i}-${j}`, base + j * unit, base + (j + 1) * unit, pen, 0.26);
      } else if (y) block(`tw-${i}-0`, 0, y, pen, 0.26);
      els.push(txt(`tv-${i}`, at(cx, zero - y * k + (y < 0 || hi === 0 ? 9 : -9)), this.F.num(ys[i]!).replace(/\[([^\][]+)\/([^\][]+)\]/g, '$1"/"$2'), { size: 13, bold: true, pen }));
    }
    for (const i of v.quot ?? []) {
      const q = ys[i],
        x = xs[i];
      if (!q || !x.n) continue;
      const cx = this.F.cell(1, i)[0],
        y0 = this.F.cell(1, i)[1] + (this.F.cell(1, i)[1] - this.F.cell(0, i)[1]) / 2;
      const s = nMx(qdiv(q, x), !!this.o.dec && qdecPlaces(qdiv(q, x)) >= 0);
      els.push(txt(`tq-${i}`, at(cx, y0 + 12), `#c{${this.F.num(q)}}÷#b{${pMx(x, this.o.dec)}}`.replace(/\[([^\][]+)\/([^\][]+)\]/g, '$1"/"$2'), { size: n > 5 ? 11.5 : 13 }), txt(`tr-${i}`, at(cx, y0 + 31), `#d{${s}}`.replace(/\[([^\][]+)\/([^\][]+)\]/g, '$1"/"$2'), { size: 15, bold: true, pen: 'd' }));
    }
    return this.F.scene({ y: v.y, hops: v.hops, pick: v.pick, mark: v.mark, side: v.side, over: els, alt: v.alt });
  }
}

/** 表の横の矢印（x の段 → y の段）に書く「何倍」。場所がせまいので、負の数は「−2倍」、けたの多い数は「×a」と書く */
export function sideOf(l: Pro): { v: string; pen: Pen } {
  const s = nOf(l, l.a),
    neg = l.a.n < 0,
    frac = s.includes('['),
    len = Math.max(...s.replace(/[-[\]]/g, '').split('/').map((q) => q.length));
  return { v: len > (neg ? (frac ? 1 : 2) : frac ? 2 : 3) ? '×a' : neg ? `${s}"倍"` : `×${s}`, pen: 'd' };
}

/* ---- よく使う「なぜ？」 ---- */

/** なぜ x が 2倍なら y も 2倍か。ブロックの図と、式の両方で */
export function whyDouble(l: Pro): Why {
  const a = l.a;
  const xs = [1, 2, 3].map((k) => Q(k * a.d)),
    T = new Towers({ xs, ys: xs.map((x) => yAt(l, x)), dec: l.dec, unit: qnum(a) * a.d });
  const x1 = nMx(xs[0]),
    y1 = nMx(yAt(l, xs[0]));
  return why(
    'なぜ、yも2倍、3倍になるの？',
    `$y$ は、$x$ に**同じ数** $#d{${nOf(l, a)}}$ をかけたもの。$x$ のかたまりが 2つ分になれば、$y$ のかたまりも 2つ分になる。`,
    [
      { play: [T.scene({ y: [0], alt: `x＝${x1} のとき、ブロックが 1つ` }), T.scene({ y: [0, 1], alt: 'x が 2倍になると、ブロックも 2つ' }), T.scene({ y: 'all', alt: 'x が 3倍になると、ブロックも 3つ' })], note: `ブロック1つは、$y$ の $${y1}$ の分`, ms: 900 },
      { lines: [ctr(`#d{${nOf(l, a)}}×(#b{${x1}×2})`), ctr(`=(#d{${nOf(l, a)}}×#b{${x1}})×2`)], note: 'かける順番を変えても、答えは同じ。だから、$y$ も 2倍' },
    ],
  );
}
/** なぜ原点を通る直線になるのか */
export function whyStraight(l: Pro): Why {
  const d = l.a.d,
    f = fOf(l),
    g = fitPlane([[-2 * d, f(-2 * d)], [2 * d, f(2 * d)]], { h: 214, least: 8, leastY: 6 });
  const pts = (step: number): El[] => {
    const out: El[] = [];
    for (let i = -Math.round((2 * d) / step); i <= Math.round((2 * d) / step); i++) out.push(dotp(`q${Math.round(i * step * 1000)}`, [i * step, f(i * step)], { pen: 'a', r: step < d / 3 ? 2.6 : 4 }));
    return out;
  };
  return why(
    'なぜ、原点を通る直線になるの？',
    `$x=0$ のとき $y=${nOf(l, l.a)}×0=0$ だから、**原点を通る**。右へ同じだけ進むと、たてにも同じだけ進むから、**まっすぐ**。`,
    [
      { play: [g.scene(pts(d), '点を5つとる'), g.scene(pts(d / 2), '間の点もとる'), g.scene(pts(d / 8), 'もっと細かく点をとる'), g.scene(g.line('f', qnum(l.a), 0), `${altPro(l)} の直線`)], note: '間の点を細かくとっていくと、すきまがうまって、1本の直線になる', ms: 900 },
      { fig: stairsFig(l, { dx: d, x0: 0, n: 2 }), note: `どこから進んでも、段の形は同じ。だから、曲がらない` },
    ],
    '点と点を結ぶだけで終わらせないこと。直線は、両方の先へずっとつづいている。',
  );
}
/** なぜ a が負だと右下がり（正だと右上がり）なのか */
export function whyDown(l: Pro): Why {
  const neg = l.a.n < 0,
    d = l.a.d,
    y1 = nOf(l, yAt(l, d));
  return why(
    neg ? 'なぜ、右下がりになるの？' : 'なぜ、右上がりになるの？',
    neg ? `比例定数 $#d{${nOf(l, l.a)}}$ が**負の数**だから。$x$ が増えるたびに、$y$ は減っていく。` : `比例定数 $#d{${nOf(l, l.a)}}$ が**正の数**だから。$x$ が増えるたびに、$y$ も増えていく。`,
    [{ play: [1, 2, 3].map((k) => stairsFig(l, { dx: d, x0: 0, n: 3, show: k })), note: `右へ $${d}$ 進むたびに、$y$ は $${Math.abs(qnum(yAt(l, d)))}$ ずつ${neg ? '**下がる**' : '**上がる**'}（$x=${d}$ のとき $y=${y1}$）`, ms: 800 }],
    neg ? '$x$ が増えると $y$ が減るけれど、これも**比例**。$x$ が2倍なら、$y$ も2倍になっているよ。' : '「増えるから比例」ではない。$x$ が2倍なら $y$ も2倍、が比例の決まりだよ。',
  );
}
/** 比例定数って、何？ */
export function whyConst(l: Pro): Why {
  const xs = [1, 2, 3].map((k) => Q(k * l.a.d)),
    T = new Towers({ xs, ys: xs.map((x) => yAt(l, x)), dec: l.dec, unit: qnum(l.a) * l.a.d });
  return why(
    '比例定数って、何のこと？',
    '変わらない決まった数を**定数**という。$x$ が変わっても、$y÷x$ は、いつも同じ定数。これが**比例定数** $a$。',
    [
      { fig: T.scene({ y: 'all', quot: [0, 1, 2], alt: `y÷x は、どの列も ${alt(nOf(l, l.a))}` }), note: `どの列で計算しても、$y÷x=#d{${nOf(l, l.a)}}$` },
      { lines: [eq('y', '#d{a}x'), eq('y', proPen(l))], note: `$x$ の前にある数が、比例定数${qeq(l.a, Q1) ? '。$x$ は $1x$ のことだから、$1$' : qeq(l.a, Q(-1)) ? '。$-x$ は $-1x$ のことだから、$-1$' : l.a.n < 0 ? '。符号の − もふくむ' : ''}` },
    ],
    '比例定数は、$x×y$ でも、$x÷y$ でもないよ。',
  );
}
/** 式を書く（どの型でも、a が求まったあとの1まとまり） */
export function writeForm(b: Builder, l: Pro, o: { fig?: Scene; why?: Why; line?: Line } = {}): void {
  b.add(eq('y', proPen(l)), {
    label: '式に書く',
    goal: '求めた $a$ を、$y=ax$ にもどす',
    desc: `$a=#d{${nOf(l, l.a)}}$ だから、$y=${proPen(l)}$`,
    fig: o.fig,
    ...(o.why ? { why: o.why } : {}),
    quiz: formQuiz(l),
  });
}
export function formQuiz(l: Pro, q: string = '比例の式に書くと、どれ？'): Quiz[] {
  const N = nOf(l, l.a),
    form = proMx(l);
  return choose(q, `$y=${form}$`, [
    [`$y=${proMx({ ...l, a: qneg(l.a) })}$`, '比例定数の符号も、そのまま書くよ'],
    [`$y=${l.a.d !== 1 || Math.abs(l.a.n) !== 1 ? coefMx(Q(l.a.d, l.a.n), 'x') : `${l.a.n < 0 ? '-' : ''}[1/x]`}$`, '$y$ は、$x$ に $a$ を**かけた**数だよ'],
    [`$y=x${l.a.n < 0 ? N : `+${N}`}$`, 'たすのではなく、かける形にするよ'],
    [`$y=${N}$`, '$x$ をわすれているよ。$y=ax$ の形に書こう'],
  ]);
}
export { HOP, HOP2 };
