/* 展開STEP：筆算（たてに書いて展開する）。図が、筆算そのもの。式の行には、いま計算している所だけを書く。
 * 同じ次数の項が、たてに1列にならぶので、列ごとに同じ色にする。 */
import { qabs, qadd, Q0, type Rat } from '../../core/rational.ts';
import { at, boxAt, paper, PW } from '../../figure/chart.ts';
import { pensOf } from '../../figure/areafig.ts';
import { seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { term1, termMx, termsOf, type Term } from '../../kit/algebra.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { calc, calc0, ctr, lineMinWidth, say } from '../../kit/line.ts';
import { expandProd, multOf, sameMul, sumMx, tidy, checkBy } from '../../kit/multi.ts';
import type { KitSolution, Quiz, Why } from '../../kit/theme.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { monoDeg, monoKey, monoMx, type Mono } from '../../math/poly.ts';
import type { PCol } from './core.ts';

const px = (t: Term): string => (t.c.n < 0 ? `(${termMx(t, true)})` : termMx(t, true));
const tx = (t: Term): string => `$${termMx(t, true)}$`;
/** 列の名前（「$x^2$ の列」「数の列」） */
const colName = (m: Mono): string => (monoDeg(m) ? `$${monoMx(m)}$ の列` : '数の列');

export interface TateView {
  /** 下の式まで書く */
  low?: boolean;
  /** 何段目まで計算したか */
  rows?: number;
  /** いま計算している段（下の項から上の項へ、矢印を引く） */
  now?: number;
  /** 合計 */
  sum?: boolean;
  /** 列の色をぬる */
  cols?: boolean;
}
/** 筆算の図 */
export class Tate {
  readonly F: readonly Term[];
  readonly G: readonly Term[];
  /** 段（下の式の、うしろの項から） */
  readonly R: Term[][];
  readonly S: Term[];
  private readonly ms: Mono[];
  private readonly pens: (m: Mono) => Pen;
  private readonly v: string;
  private readonly size: number;
  private readonly cw: number;
  private readonly x1: number;
  /** 段の間かく（px） */
  private readonly step: number;
  /** 数の筆算として書く：x+2 を 12 とみて、係数の数字だけを、百・十・一の列に書く */
  private readonly num: boolean;
  /** 分数の係数がある：段を高くして、分数が線や列の名前にかからないようにする */
  private readonly tall: boolean;
  readonly h: number;
  constructor(F: readonly Term[], G: readonly Term[], v: string, num: boolean = false) {
    this.F = F;
    this.G = G;
    this.v = v;
    this.num = num;
    this.R = [...G].reverse().map((g) => F.map((f) => expandProd([f], [g])[0]));
    const all = this.R.flat();
    this.S = tidy(all);
    /* 列：目じるしの文字の次数の高い順。ぬけている次数も、場所をあけておく */
    const e = (m: Mono): number => m[v] ?? 0,
      top = Math.max(...all.map((t) => e(t.m)));
    const other = Object.keys([...F, ...G].reduce<Record<string, number>>((o, t) => ({ ...o, ...t.m }), {})).find((k) => k !== v);
    /* 2文字の式は、どの項も同じ次数なので、もう1つの文字の次数は決まる。上の式・下の式の列も、答えの列に合わせる */
    this.ms = Array.from({ length: top + 1 }, (_, i) => {
      const k = top - i,
        found = all.find((t) => e(t.m) === k);
      return found ? found.m : { ...(k ? { [v]: k } : {}), ...(other && top - k ? { [other]: top - k } : {}) };
    });
    this.pens = pensOf(this.ms);
    const need = Math.max(...[...F, ...G, ...all, ...this.S].map((t) => mWidth(mx(termMx(t, false)), false)));
    const room = (PW - 34) / this.ms.length;
    this.tall = [...F, ...G, ...all, ...this.S].some((t) => t.c.d > 1 && termMx(t, true).includes('['));
    this.size = Math.max(11, Math.min(this.tall ? 16 : 19, (room - 6) / need));
    this.cw = Math.min(room, Math.max(56, need * this.size + 12));
    this.x1 = (PW + 24 + this.cw * this.ms.length) / 2;
    this.step = this.tall ? 38 : G.length > 2 ? 27 : 30;
    this.h = this.y(2 + G.length) + (this.tall ? 22 : 18);
  }
  /** 図に書く文字 */
  private tm(t: Term, first: boolean): string {
    return this.num ? nMx(t.c) : termMx(t, first);
  }
  private x(t: { m: Mono }): number {
    const k = this.ms.length - 1 - (t.m[this.v] ?? 0);
    return this.x1 - (this.ms.length - 1 - k) * this.cw - 6;
  }
  /** 段の高さ：0 上の式、1 下の式、2〜 かけた段、さいごが合計。上の式と下の式の間は、矢印が引けるように広くあける */
  private y(row: number): number {
    if (this.tall) return row === 0 ? 44 : row === 1 ? 94 : 137 + (row - 2) * this.step + (row >= 2 + this.G.length ? 6 : 0);
    return row === 0 ? 36 : row === 1 ? 78 : 113 + (row - 2) * this.step + (row >= 2 + this.G.length ? 6 : 0);
  }
  view(o: TateView = {}): Scene {
    const els: El[] = [],
      lab: El[] = [];
    const { F, G, R, S, cw, size } = this,
      n = G.length,
      hh = this.tall ? 21 : 16,
      rows = o.rows ?? 0,
      L = this.x1 - cw * this.ms.length - 24;
    const put = (id: string, t: Term, row: number, first: boolean, op: { pen?: Pen; bold?: boolean } = {}): void => {
      lab.push(txt(id, at(this.x(t), this.y(row)), this.tm(t, first), { size, anchor: 'r', enter: 'pop', ...op }));
    };
    const key = (t: Term): number => t.m[this.v] ?? 0;
    /* 列の名前と、列のさかい。どこにそろえるかが、はじめから見えるように */
    this.ms.forEach((m, i) => {
      const r = this.x1 - (this.ms.length - 1 - i) * cw;
      lab.push(txt(`hd${i}`, at(r - 6, 11), this.num ? ['百', '十', '一'][i] : monoDeg(m) ? monoMx(m) : '数', { size: 12.5, pen: 'g', anchor: 'r', enter: 'none' }));
      if (i) els.push(seg(`cb${i}`, at(r - cw, 4), at(r - cw, this.h - 4), { pen: 'g', w: 1, o: 0.38, dash: true, enter: 'none' }));
    });
    if (o.cols)
      this.ms.forEach((m, i) => {
        const cnt = R.slice(0, rows).flat().filter((t) => monoKey(t.m) === monoKey(m)).length;
        if (cnt) els.push(boxAt(`cl${i}`, this.x1 - (this.ms.length - i) * cw + 1, this.y(2) - hh + 1, cw - 2, (o.sum ? this.y(2 + n) : this.y(1 + n)) - this.y(2) + 2 * hh - 2, { pen: this.pens(m), fill: cnt > 1 ? 0.2 : 0.08, line: false }));
      });
    F.forEach((t, i) => put(`u${key(t)}`, t, 0, i === 0, o.now !== undefined ? { bold: true } : {}));
    if (o.low) {
      lab.push(txt('mul', at(L + 8, this.y(1)), '×', { size: 19, enter: 'fade' }));
      G.forEach((t, i) => put(`l${key(t)}`, t, 1, i === 0, o.now !== undefined && n - 1 - i === o.now ? { pen: 'b', bold: true } : {}));
      els.push(seg('r1', at(L, this.y(1) + hh), at(this.x1 + 2, this.y(1) + hh), { w: 1.8, enter: 'draw' }));
    }
    R.slice(0, rows).forEach((r, k) => r.forEach((t, i) => put(`p${k}-${key(t)}`, t, 2 + k, i === 0, { pen: this.pens(t.m), bold: true })));
    if (o.now !== undefined) {
      /* 下の項から、上の項へ。どれとどれをかけるか */
      const g = G[n - 1 - o.now],
        half = (t: Term): number => (mWidth(mx(this.tm(t, true))) * size) / 2;
      const gx = this.x(g) - half(g),
        gy = this.y(1) - hh + 4;
      F.forEach((f) => els.push(seg(`a${key(f)}`, at(gx, gy), at(this.x(f) - half(f), this.y(0) + hh - 3), { pen: 'b', w: 2, ends: '>', enter: 'draw' })));
    }
    if (o.sum) {
      els.push(seg('r2', at(L, this.y(1 + n) + hh), at(this.x1 + 2, this.y(1 + n) + hh), { w: 1.8, enter: 'draw' }));
      S.forEach((t, i) => put(`s${key(t)}`, t, 2 + n, i === 0, { pen: this.pens(t.m), bold: true }));
    }
    const said = (ts: readonly Term[]): string => (this.num ? ts.map((t) => nMx(t.c)).join('') : plain(sumMx(ts)));
    const words = [`上の段は ${said(F)}`, ...(o.low ? [`下の段は ${said(G)}`] : []), ...R.slice(0, rows).map((r, k) => `${k + 1}段目は ${said(r)}`), ...(o.sum ? [`合計は ${said(S)}`] : [])];
    return paper([...els, ...lab], this.h, `筆算。${words.join('、')}`);
  }
}

/* ==== なぜ？ ==== */

/** 数の筆算 12×13 と、式の筆算 (x+2)(x+3)。同じ形・同じ色でかいて、見くらべる（x に 10 を入れると、12×13 になる） */
const demoNum = new Tate(termsOf('x+2'), termsOf('x+3'), 'x', true),
  demoX = new Tate(termsOf('x+2'), termsOf('x+3'), 'x');
const LAST: TateView = { low: true, rows: 2, sum: true, cols: true };
const whyAlign = (): Why =>
  why('なぜ、次数でそろえるの？', '同じ次数の項は**同類項**。たてにそろえておけば、さいごは**たてにたすだけ**で、まとまる。', [{ fig: demoX.view(LAST), note: '$(x+2)(x+3)$ の筆算。係数の $1$・$5$・$6$ は、$12×13=156$ の $1$・$5$・$6$ と同じ' }, { text: '数の筆算の「位」のかわりに、$x^2$・$x$・数 の**列**をつくる。$x$ に $10$ を入れると、数の筆算と同じになる。' }], '項がぬけている次数は、場所をあけておこう。つめて書くと、ちがう種類の項をたしてしまう。');
function whyShift(g: Term, f: Term, prev: Term): Why {
  const a = expandProd([f], [prev])[0],
    c = expandProd([f], [g])[0];
  return why(
    'なぜ、この段は左にずれるの？',
    `${tx(g)} をかけると、${tx(prev)} をかけたときより、**次数が上がる**から。`,
    [{ lines: [ctr(`${px(f)}×${px(prev)}=${termMx(a, true)}`), ctr(`${px(f)}×${px(g)}=${termMx(c, true)}`)], note: `上の答えは、${colName(a.m)}に。下の答えは、${colName(c.m)}に書く` }, { text: '数の筆算で、十の位をかけた段を、1けた左に書くのと同じ。' }],
    'いつも「この項は、何の列？」とたしかめながら書こう。',
  );
}

/* ==== 解き方 ==== */

export function solveCol(p: PCol): KitSolution {
  const { F, G } = p,
    T = new Tate(F, G, p.v),
    b = steps(),
    n = G.length,
    src = `(${sumMx(F)})(${sumMx(G)})`,
    ans = sumMx(T.S);
  const gaps = [F, G].flatMap((ts) => {
    const es = ts.map((t) => t.m[p.v] ?? 0),
      top = Math.max(...es);
    return Array.from({ length: top + 1 }, (_, i) => i).filter((e) => !es.includes(e));
  });
  b.start(ctr(src), {
    label: '問題の式',
    goal: '数の筆算のように、たてに書いて計算する',
    desc: `$${sumMx(F)}$ を上に、$${sumMx(G)}$ を下に書く`,
    fig: T.view(),
    why: why('どうして、筆算でできるの？', '筆算は「**下の1つずつを、上の全部にかけて、さいごにたす**」計算。展開と、まったく同じことをしている。', [{ play: [demoNum.view({ low: true }), demoNum.view({ low: true, rows: 1, now: 0 }), demoNum.view({ low: true, rows: 2, now: 1 }), demoNum.view(LAST)], note: '$12×13$ の筆算。1段ずつかけて、さいごにたす' }], 'かけもれや、同類項の見落としをふせげるのが、筆算のよい所。'),
  });
  b.add(say(`上に $${sumMx(F)}$、下に $${sumMx(G)}$ を書く`), {
    label: 'たてにそろえて書く',
    goal: '同じ次数の項を、たてにそろえる',
    desc: `数の列、$${p.v}$ の列、というように、**同じ次数の項**をたてにそろえる${gaps.length ? '。ぬけている次数は、場所をあけておく' : ''}`,
    fig: T.view({ low: true }),
    why: whyAlign(),
    quiz: choose('たてにそろえるのは、どの項どうし？', '**同じ次数**の項', [
      ['前から**同じ順番**の項', 'それだと、ちがう種類の項がならぶことがあるよ。あとで、たてにたせるかな？'],
      ['**符号**が同じ項', '符号ではなく、文字の部分を見よう'],
    ]),
  });
  for (let k = 0; k < n; k++) {
    const g = G[n - 1 - k],
      row = T.R[k];
    b.add(ctr(rowMx(F, g, row)), {
      label: `下の ${plain(termMx(g, true))} をかける`,
      goal: `${plain(termMx(g, true))} を、上の式のどの項にもかける`,
      desc: k ? `${tx(row[row.length - 1])} は、${colName(row[row.length - 1].m)}に書く。段が、左にずれる` : `上の項に、右から順に ${tx(g)} をかけて、同じ列に書く`,
      fig: T.view({ low: true, rows: k + 1, now: k }),
      why: k
        ? whyShift(g, F[F.length - 1], G[n - k])
        : why('どの順番でかけるの？', '数の筆算と同じで、**下のいちばん右の項**から。それを、上の**どの項にも**かける。', [{ lines: [...F].reverse().map((f) => ctr(`${px(f)}×${px(g)}=${termMx(expandProd([f], [g])[0], true)}`)), note: `組は $${F.length}$ つ。上の項の数と同じ` }], '符号も、つけたままかけよう。'),
      quiz: quizRow(F, g, row),
    });
  }
  const line = calc0(sumMx([...T.R].reverse().flat()));
  b.group({
    label: 'たてにたす',
    goal: '列ごとにたして、1つの式にする',
    desc: sumDesc(T),
    quiz: quizSumCol(T),
  });
  b.step(lineMinWidth(line) < 22.4 ? [line, calc(ans)] : ctr(ans), {
    label: 'たてにたす',
    fig: T.view({ low: true, rows: n, sum: true, cols: true }),
    fresh: true,
    why: why('なぜ、たてにたすだけでいいの？', '1つの列には、**同類項**だけがならんでいるから。係数をたせばよい。', sumLines(T), '符号も、いっしょにたすよ。負の数があるときは、とくに気をつけよう。'),
  });
  const whole = ctr(`${src}=${ans}`);
  b.add(lineMinWidth(whole) < 23 ? whole : [calc0(src), calc(ans)], { label: '答えを横に書く', goal: '筆算の答えを、1つの式で書く', desc: '符号も、そのまま書きうつす', fresh: true });
  return b.done({ answer: `$${ans || '0'}$`, check: checkBy(multOf(src), T.S), doneGoal: '筆算で展開できた！' });
}
const rowMx = (F: readonly Term[], g: Term, row: readonly Term[]): string => `(${sumMx(F)})×${px(g)}=${sumMx(row)}`;
const group = (T: Tate): Term[][] => {
  const all = [...T.R].reverse().flat(),
    keys = [...new Set(all.map((t) => monoKey(t.m)))];
  return keys.map((k) => all.filter((t) => monoKey(t.m) === k)).filter((g) => g.length > 1);
};
const add = (g: readonly Term[]): Rat => g.reduce((s, t) => qadd(s, t.c), Q0);
const res = (g: readonly Term[]): string => (add(g).n ? termMx(term1(add(g), g[0].m), true) : '0');
function sumDesc(T: Tate): string {
  const gs = group(T);
  return gs.length ? `${gs.map((g) => `$${sumMx(g)}=${res(g)}$`).slice(0, 3).join('、')}。ほかの列は、そのままおろす` : '同じ列に2つならぶ所は無いので、そのままおろす';
}
function sumLines(T: Tate): Why['blocks'] {
  const gs = group(T);
  return gs.length ? [{ lines: gs.slice(0, 3).map((g) => ctr(`${sumMx(g)}=${res(g)}`)), note: '列ごとに、たてにたす' }] : [{ text: 'この問題では、どの列も項が1つずつ。だから、そのままおろすだけで答えになる。' }];
}
function quizRow(F: readonly Term[], g: Term, row: readonly Term[]): Quiz[] {
  const neg = (t: Term): Term => ({ ...t, c: { n: -t.c.n, d: t.c.d } }),
    last = row.length - 1;
  const two = row.findIndex((_, i) => F[i].c.n < 0 && g.c.n < 0),
    one = row.findIndex((t) => t.c.n < 0);
  return choose(
    `$(${sumMx(F)})×${px(g)}$ は、どれ？`,
    `$${sumMx(row)}$`,
    [
      two >= 0 && [`$${sumMx(row.map((t, i) => (i === two ? neg(t) : t)))}$`, `$${px(F[two])}×${px(g)}$ の符号を、たしかめよう。負の数が2つあるよ`],
      [`$${sumMx(row.map((t, i) => (i === last ? F[last] : t)))}$`, `${tx(g)} は、${tx(F[last])} にもかけるよ`],
      one >= 0 && [`$${sumMx(row.map((t, i) => (i === one ? neg(t) : t)))}$`, `$${px(F[one])}×${px(g)}$ の符号を、たしかめよう`],
      [`$${sumMx(row.map((t, i) => (i === 0 ? F[0] : t)))}$`, `${tx(g)} は、${tx(F[0])} にもかけるよ`],
      g.c.n === 1 && g.c.d === 1 && monoDeg(g.m) > 0 && [`$${sumMx(row.map((t, i) => (i === last ? neg(t) : t)))}$`, 'さいごの項の符号を、たしかめよう'],
    ],
    undefined,
    sameMul,
  );
}
function quizSumCol(T: Tate): Quiz[] {
  const S = T.S,
    gs = group(T);
  const swap = (f: (t: Term) => Term): string => `$${sumMx(S.map(f).filter((t) => t.c.n))}$`;
  const g = gs[0],
    k = g ? monoKey(g[0].m) : '';
  const abs = g ? g.reduce((s, t) => qadd(s, qabs(t.c)), Q0) : Q0,
    neg = (t: Term): Term => ({ ...t, c: { n: -t.c.n, d: t.c.d } });
  return choose(
    'たてにたすと、どれ？',
    `$${sumMx(S) || '0'}$`,
    [
      !!g && [swap((t) => (monoKey(t.m) === k ? { ...t, c: abs } : t)), `$${sumMx(g)}$ を、符号に気をつけて計算しよう`],
      !!g && [swap((t) => (monoKey(t.m) === k ? neg(t) : t)), `$${sumMx(g)}$ は、正の数？ 負の数？`],
      [swap((t) => (t === S[S.length - 1] ? neg(t) : t)), 'いちばん右の列の符号を、たしかめよう'],
      !!g && [swap((t) => (monoKey(t.m) === k ? { ...t, c: g[0].c } : t)), 'その列には、項が2つならんでいるよ'],
    ],
    undefined,
    sameMul,
  );
}
