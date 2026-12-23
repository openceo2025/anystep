/* 身のまわりの場面（線香・水そう・ばね…）を、一次関数で表す。
 *   ctx  … 式をつくって、一次関数かどうかを確かめる
 *   ctxr … 終わりの量も分かっているとき、x の変域と y の変域を求める
 * 図は「x の値ごとに棒を立てて、横にならべる」。棒の先をつないだものが、そのままグラフになる。 */
import { Q, gcd, qabs, qadd, qdiv, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { FuncFig, HOP, RangeFig, barsOn, hop, hopsAll, stairsOn, type FuncView, type Hop } from '../../figure/funcfig.ts';
import { Plane } from '../../figure/graph.ts';
import { dotp, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { niceStep } from '../../figure/numline.ts';
import { LinEq } from '../../kit/algebra.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { calc, calc0, ctr, eq, lineWidth, say } from '../../kit/line.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { nodesStr, rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { nMx, qnum } from '../../math/num.ts';
import { alt, fOf, linMx, linPen, nOf, sOf, scaleOf, subLine, yAt, yRows, type Lin, type Mod } from './core.ts';

/* ---- 場面 ---- */

export interface Place {
  v: string;
  /** えらぶ所の名前 */
  t: string;
  /** 減っていく場面か */
  dn: boolean;
  /** x と y の単位 */
  ux: string;
  uy: string;
  /** y は何か（「長さ」など） */
  y: string;
  /** はじめの量・変わった量の名前（ことばの式に使う） */
  b0: string;
  r0: string;
  /** x が n のときの言い方 */
  when: (n: string) => string;
  /** 場面の文（b・r は、単位のつかない数） */
  say: (b: string, r: string) => string;
  /** 終わりの量があるときの文 */
  end: (e: string) => string;
  /** その場面に合う動き方の言い方（「短くなる」など）。はじめの1行に使う */
  go: string;
  /** 欄に入れてよい数 */
  max: [b: number, r: number];
  /** 0 より小さくなってもよいか（気温） */
  neg?: boolean;
  /** はじめの量が 0 では、おかしい場面か（長さ 0 cm のばね） */
  solid?: boolean;
  /** 式が使えない x があるわけ。before は「$x<0$」につづける文、after は「$x>○$ のときは、」につづける文 */
  before: string;
  after: string;
}
const cm = "'cm'";
export const PLACES: Place[] = [
  {
    v: 'inc',
    t: '線香が燃える',
    dn: true,
    ux: '分',
    uy: cm,
    y: '長さ',
    b0: 'はじめの長さ',
    r0: '燃えた長さ',
    when: (n) => `${n} 分後`,
    say: (b, r) => `長さ ${b} cm の線香に火をつけると、1分に ${r} cm ずつ短くなる。`,
    end: (e) => (e === '$0$' ? '燃えつきるまで' : `残りが ${e} cm になるまで`),
    go: '短くなる',
    max: [100, 10],
    before: 'は、火をつける前',
    after: '線香は、もう燃えつきている',
  },
  {
    v: 'tin',
    t: '水そうに水を入れる',
    dn: false,
    ux: '分',
    uy: cm,
    y: '水の深さ',
    b0: 'はじめの深さ',
    r0: 'ふえた深さ',
    when: (n) => `${n} 分後`,
    say: (b, r) => `${b === '$0$' ? '空の' : `深さ ${b} cm まで水が入った`}水そうに水を入れると、1分に ${r} cm ずつ深くなる。`,
    end: (e) => `深さが ${e} cm になって、水そうがいっぱいになるまで`,
    go: '深くなる',
    max: [500, 50],
    before: 'は、水を入れはじめる前',
    after: '水そうがいっぱいで、もう深くならない',
  },
  {
    v: 'tout',
    t: '水そうから水をぬく',
    dn: true,
    ux: '分',
    uy: cm,
    y: '水の深さ',
    b0: 'はじめの深さ',
    r0: 'へった深さ',
    when: (n) => `${n} 分後`,
    say: (b, r) => `深さ ${b} cm まで水が入った水そうから水をぬくと、1分に ${r} cm ずつ浅くなる。`,
    end: (e) => (e === '$0$' ? '水がなくなるまで' : `深さが ${e} cm になるまで`),
    go: '浅くなる',
    max: [500, 50],
    before: 'は、水をぬきはじめる前',
    after: '水は、もう残っていない',
  },
  {
    v: 'spr',
    t: 'ばねにおもりをつるす',
    dn: false,
    ux: "'g'",
    uy: cm,
    y: 'ばねの長さ',
    b0: 'もとの長さ',
    r0: 'のびた長さ',
    when: (n) => `${n} g つるしたとき`,
    say: (b, r) => `長さ ${b} cm のばねは、おもりを 1 g つるすごとに ${r} cm ずつのびる。`,
    end: (e) => `ばねの長さが ${e} cm になるまで`,
    go: 'のびる',
    solid: true,
    max: [100, 10],
    before: 'にはならない。おもりは、0 g より軽くならないから',
    after: 'ばねがのびすぎて、こわれるかもしれない',
  },
  {
    v: 'tmp',
    t: '高さと気温',
    dn: true,
    ux: "'km'",
    uy: "'℃'",
    y: '気温',
    b0: '地上の気温',
    r0: '下がった分',
    when: (n) => `高さ ${n} km の所`,
    say: (b, r) => `地上の気温が ${b} ℃ のとき、高さが 1 km 高くなるごとに、気温は ${r} ℃ ずつ下がる。`,
    end: (e) => `気温が ${e} ℃ になる高さまで`,
    go: '下がる',
    max: [50, 10],
    neg: true,
    before: 'は、地面より下',
    after: 'ここでは考えない高さ',
  },
  {
    v: 'dst',
    t: '残りの道のり',
    dn: true,
    ux: '時間',
    uy: "'km'",
    y: '残りの道のり',
    b0: 'ぜんぶの道のり',
    r0: '進んだ道のり',
    when: (n) => `${n} 時間後`,
    say: (b, r) => `${b} km はなれた町まで、時速 ${r} km で進む。`,
    end: (e) => (e === '$0$' ? '町に着くまで' : `残りが ${e} km になるまで`),
    go: '短くなる',
    max: [2000, 300],
    before: 'は、出発する前',
    after: '町に、もう着いている',
  },
  {
    /* 学校までの道のりのような、分速と m の問題。km・時速とは数の大きさがちがうので、別の場面にする */
    v: 'wlk',
    t: '残りの道のり（分速・m）',
    dn: true,
    ux: '分',
    uy: "'m'",
    y: '残りの道のり',
    b0: 'ぜんぶの道のり',
    r0: '進んだ道のり',
    when: (n) => `${n} 分後`,
    say: (b, r) => `家から ${b} m はなれた駅まで、分速 ${r} m で進む。`,
    end: (e) => (e === '$0$' ? '駅に着くまで' : `残りが ${e} m になるまで`),
    go: '短くなる',
    max: [9000, 1000],
    before: 'は、出発する前',
    after: '駅に、もう着いている',
  },
  {
    v: 'gas',
    t: '残りのガソリン',
    dn: true,
    ux: '時間',
    uy: "'L'",
    y: '残りの量',
    b0: 'はじめの量',
    r0: '使った量',
    when: (n) => `${n} 時間後`,
    say: (b, r) => `ガソリンが ${b} L 入った車が、1時間に ${r} L ずつ使いながら走る。`,
    end: (e) => (e === '$0$' ? 'ガソリンがなくなるまで' : `残りが ${e} L になるまで`),
    go: '減る',
    max: [200, 50],
    before: 'は、走りはじめる前',
    after: 'ガソリンが、もう無い',
  },
  {
    v: 'fee',
    t: '基本料金と、使った分',
    dn: false,
    ux: '時間',
    uy: '円',
    y: '料金',
    b0: '基本料金',
    r0: '使った分の料金',
    when: (n) => `${n} 時間使ったとき`,
    say: (b, r) => `貸し自転車の料金は、基本料金が ${b} 円で、1時間使うごとに ${r} 円ずつ増える。`,
    end: (e) => `料金が ${e} 円になるまで`,
    go: '高くなる',
    max: [9999, 2000],
    before: 'にはならない。使う時間は、0時間より短くならないから',
    after: '予算をこえてしまう',
  },
];
const PV = PLACES.map((p) => p.v);
/** 単位を、文章の中の書き方に（'cm' → cm） */
const u = (s: string): string => s.replace(/'/g, '');
/** うしろに文がつづくときの単位。「8 cm ずつ」のように、アルファベットの単位のあとだけ、空白を入れる（「50 円ずつ」） */
/** 「20 ℃」の ℃ だけが、次の行へ行かないように、数といっしょに動かす（cm などは、文章の道具が自動でまとめる） */
const holdDeg = (s: string): string => s.replace(/\$ ℃/g, "'\u00a0℃'$");
const uSp = (s: string): string => (/[A-Za-z²℃]$/.test(u(s)) ? `${u(s)} ` : u(s));
/** うしろに文がつづくときの、数と単位（「1分」「2 g 」） */
const amount = (n: number, s: string): string => `${n}${/^[A-Za-z]/.test(u(s)) ? ' ' : ''}${uSp(s)}`;
const every = (s: string): string => `${amount(1, s)}ごとに`;
/** 図の中の単位。「20 cm」と、数との間をあける */
const uFig = (s: string): string => s.replace(/^'/, "'\u00a0");
const $ = (s: string): string => `$${s}$`;

interface Base {
  pl: Place;
  b: Rat;
  r: Rat;
  /** 数の記法（打ったとおり） */
  bs: string;
  rs: string;
  l: Lin;
  /** 表に出す x の数（0, 1, 2, …） */
  n: number;
}
export interface Ctx extends Base {
  k: 'ctx';
}
export interface Ctxr extends Base {
  k: 'ctxr';
  e: Rat;
  es: string;
  /** 終わりの x */
  x: Rat;
}

function readBase(v: Vals): Base {
  const pl = PLACES.find((p) => p.v === rOpt(v, 0, PV))!;
  const b = rNum(v.f[0], 'はじめの量', { max: pl.max[0], ...(pl.neg ? { min: -pl.max[0] } : { min: 0 }) }),
    r = rNum(v.f[1], '1あたりの量', { pos: true, max: pl.max[1] });
  const bs = nodesStr(v.f[0]),
    rs = nodesStr(v.f[1]);
  for (const q of [b, r]) if (q.d > 12 && 100 % q.d !== 0) throw new UserError('分母が大きすぎます。もう少し、きりのよい数にしてください');
  const dec = (bs + rs).includes('.') && [b, r].every((q) => 1000 % q.d === 0);
  if (pl.solid && !b.n) throw new UserError('長さが 0 cm のばねは、ありません。はじめの量は、0 より大きい数にしてください');
  let n = 5;
  if (pl.dn && !pl.neg) {
    if (b.n === 0) throw new UserError('はじめの量が 0 だと、減らすことができません。0 より大きい数にしてください');
    const most = Math.floor(qnum(qdiv(b, r)) + 1e-9);
    if (most < 2) throw new UserError('1あたりの量が大きすぎて、すぐに無くなってしまいます。はじめの量の半分より小さくしてください');
    n = Math.min(5, most + 1);
  }
  return { pl, b, r, bs, rs, l: { a: pl.dn ? qneg(r) : r, b, dec }, n };
}

/* ---- 図 ---- */

/** 棒の太さ（x の目もりの単位） */
const BAR = 0.44;
/** 場面の図：表と、x ごとの棒 */
class PlaceFig {
  readonly F: FuncFig;
  private readonly p: Base;
  private readonly xs: number[];
  private readonly f: (x: number) => number;

  constructor(p: Base) {
    this.p = p;
    this.xs = Array.from({ length: p.n }, (_, i) => i);
    this.f = fOf(p.l);
    this.F = new FuncFig({
      xs: this.xs,
      ys: (x) => yAt(p.l, x),
      names: [`x"（${u(p.pl.ux)}）"`, `y"（${u(p.pl.uy)}）"`],
      top: HOP,
      bottom: HOP,
      dec: p.l.dec,
      extra: [[0, 0]],
      size: 14,
    });
  }
  /** 図にする。y 軸の目もりの数字は、いちばん左の棒にかくれないように、棒の外がわへ出す */
  private scene(v: FuncView): Scene {
    const s = this.F.scene(v),
      dx = -(BAR / 2) * this.F.board!.kx - 5;
    return { ...s, els: s.els.map((e) => (e.k === 'txt' && /^axy-?[0-9.]+$/.test(e.id) ? { ...e, dx } : e)) };
  }
  /** k 番目までの棒。はじめの量（紫）と、変わった分（ふえた分は緑、減った分は点線） */
  bars(k: number): El[] {
    const { p, F } = this,
      xs = this.xs.slice(0, k),
      b = qnum(p.b);
    if (p.pl.dn)
      return [
        ...barsOn(F.g, 'lost', xs.slice(1), () => b, { from: (x) => this.f(x), w: BAR, pen: 'e', fill: 0.04, dash: true }).map((e, i) => ({ ...e, id: `lost-${i + 1}` })),
        ...barsOn(F.g, 'now', xs, this.f, { w: BAR, pen: 'c' }),
        ...(k ? [seg('b0', [-0.4, b], [Math.max(0, k - 1) + 0.4, b], { pen: 'd', w: 1.8, dash: true, enter: 'fade' })] : []),
      ];
    return [...barsOn(F.g, 'base', xs, () => b, { w: BAR, pen: 'd' }), ...barsOn(F.g, 'more', xs.slice(1), this.f, { from: () => b, w: BAR, pen: 'c' }).map((e, i) => ({ ...e, id: `more-${i + 1}` }))];
  }
  /** はじめの場面（表は空らん） */
  first(): Scene {
    const { p } = this;
    const b = qnum(p.b);
    /* 減っていく場面では、はじめの量の高さに点線がある。線とならべて書くと「−14」に見えるので、線の下（棒の横）に書く */
    const dy = p.pl.dn ? (b < 0 ? -14 : 14) : -1;
    return this.scene({
      y: 'none',
      on: [...this.bars(1), txt('b0t', [0, b], `${p.bs}${uFig(p.pl.uy)}`, { anchor: 'l', dx: 20, dy, pen: 'd', bold: true, size: 14, box: true })],
      alt: `${p.pl.y}の、はじめのようす。${p.pl.b0}は ${alt(p.bs)} ${u(p.pl.uy)}。下の表は、y がまだ空いている`,
    });
  }
  show(k: number, o: { hops?: readonly Hop[]; line?: boolean; bars?: boolean; pick?: Record<number, Pen>; eq?: string } = {}): Scene {
    const { p, F } = this;
    const all = k >= p.n;
    return this.scene({
      y: Array.from({ length: k }, (_, i) => i),
      ...(o.hops ? { hops: o.hops } : {}),
      ...(o.pick ? { pick: o.pick } : {}),
      on: [...(o.bars === false ? [] : this.bars(k)), ...(o.line ? F.g.line('f', qnum(p.l.a), qnum(p.l.b), { from: 0 }) : [])],
      ...(o.eq ? { eq: o.eq } : {}),
      alt: `x が ${all ? `0 から ${p.n - 1} まで` : k === 1 ? '0' : `0 と 1`} のときの${p.pl.y}。${this.xs.slice(0, k).map((x) => `${x} のとき ${alt(nOf(p.l, yAt(p.l, x)))}`).join('、')}${o.line ? '。棒の先が、一直線にならんでいる' : ''}`,
    });
  }
}

/** 入力の画面で、打っている間に出す図：場面の文と、はじめの量・1あたりの量の絵 */
function preview(v: Vals, withEnd: boolean): Scene | null {
  const pl = PLACES.find((p) => p.v === v.o[0]);
  if (!pl) return null;
  let b: string | null = null,
    r: string | null = null,
    e: string | null = null;
  const get = (i: number): string | null => {
    try {
      rNum(v.f[i], '');
      return nodesStr(v.f[i]);
    } catch {
      return null;
    }
  };
  b = get(0);
  r = get(1);
  if (withEnd) e = get(2);
  const q = '"□"';
  const els: El[] = [];
  const row = (id: string, y: number, name: string, val: string, unit: string, pen: Pen): void => {
    els.push(txt(`${id}n`, [0, y], `"${name}"`, { anchor: 'l', size: 14 }), txt(`${id}v`, [10, y], `#${pen}{${val}}${uFig(unit)}`, { anchor: 'r', size: 17, bold: true }));
  };
  row('b', 0, pl.b0, b ?? q, pl.uy, 'd');
  row('r', -1, `${every(pl.ux)}${pl.dn ? 'へる' : 'ふえる'}量`, r ?? q, pl.uy, 'c');
  if (withEnd) row('e', -2, '終わりの量', e ?? q, pl.uy, 'e');
  return { view: { x0: 0, x1: 10, y0: withEnd ? -2.5 : -1.5, y1: 0.5 }, stretch: true, h: withEnd ? 92 : 66, pad: [4, 24, 4, 24], els, alt: `${pl.t}：${pl.b0} ${alt(b ?? '未入力')}、${amount(1, pl.ux)}あたり ${alt(r ?? '未入力')}` };
}

/* ---- 途中式 ---- */

const signWhy = (p: Base): Why => {
  const { l, pl } = p,
    y0 = nOf(l, yAt(l, 0)),
    y1 = nOf(l, yAt(l, 1));
  return pl.dn
    ? why(
        '減るときは、なぜ − をつけるの？',
        '$y$ の増加量は「**あとの値 − 前の値**」。減ったときは、あとのほうが小さいので、**負の数**になる。',
        [
          { lines: [calc0(`(#c{yの増加量})=#c{${y1}}-${y0.startsWith('-') ? `(${y0})` : y0}`), calc(`#c{${nOf(l, l.a)}}`)], note: `はじめが $${y0}$、${amount(1, pl.ux)}${pl.ux === '分' || pl.ux === '時間' ? '後' : 'のとき'}が $${y1}$` },
          { text: `$${nOf(l, l.a)}$ 増える、と言えば「$${p.rs}$ 減る」と同じ意味になる。` },
        ],
        `$${p.rs}$ をそのまま使うと、${pl.y}がどんどん**増えて**いく式になってしまうよ。`,
      )
    : why(
        '1増えるごとの量が、なぜ大事なの？',
        `$x$ が 1 増えるごとに、いつも同じ $${p.rs}$ ずつ増える。だから、$x$ 回分なら $${p.rs}×x$ と書ける。`,
        [{ lines: [calc0(`${p.rs}×1=${nOf(l, l.a)}`), calc0(`${p.rs}×2=${nOf(l, qmul(l.a, Q(2)))}`), calc0(`${p.rs}×3=${nOf(l, qmul(l.a, Q(3)))}`)], note: `${amount(1, pl.ux).trimEnd()}・${amount(2, pl.ux).trimEnd()}・${amount(3, pl.ux)}で、増えた分` }],
      );
};
const baseWhy = (p: Base, G: PlaceFig): Why => {
  const { l, pl } = p;
  return why(
    `${pl.b0}も、式に入れるの？`,
    `$x=0$ のとき、$y$ は 0 ではなく $${p.bs}$。**はじめの量から出発**して、増えたり減ったりする。`,
    [
      { play: [G.show(1), G.show(2, { hops: [hop('x', 0, 1, '+1'), hop('y', 0, 1, sOf(l, l.a))] }), G.show(p.n)], note: pl.dn ? '紫の点線が、はじめの量。そこから、点線の分だけ減っていく' : '紫の部分が、はじめの量。その上に、緑の部分がつみ重なる' },
      { lines: [eq('y', `#d{${p.bs}}${sOf(l, l.a) === '+1' ? '+' : sOf(l, l.a) === '-1' ? '-' : `#c{${sOf(l, l.a)}}`}x`)], note: `はじめの量 $#d{${p.bs}}$ に、変わった分をあわせる` },
    ],
    `$y=${linMx({ ...l, b: Q(0) })}$ だけだと、$x=0$ のとき $y=0$ になってしまう。`,
  );
};
/** 「y を x の式で表すと、どれ？」 */
function formQuiz(p: Base): Quiz[] {
  const { l, pl } = p,
    ok = `$y=${linMx(l)}$`;
  return choose(
    '$y$ を $x$ の式で表すと、どれ？',
    ok,
    [
      [`$y=${linMx({ ...l, a: qneg(l.a) })}$`, pl.dn ? `${pl.y}は、だんだん減っていくよ` : `${pl.y}は、だんだん増えていくよ`],
      l.b.n !== 0 && [`$y=${linMx({ ...l, b: Q(0) })}$`, `$x=0$ のときの${pl.y}は、いくつかな`],
      l.b.n !== 0 && [`$y=${linMx({ ...l, a: l.b, b: l.a })}$`, `$x$ が 1 増えるごとに変わるのは、どちらの数かな`],
      l.b.n !== 0 && [`$y=${linMx({ ...l, b: qneg(l.b) })}$`, 'はじめの量は、正の数だよ'],
    ],
    'その通り。$y=ax+b$ の $a$ が「1 増えるごとの変化」、$b$ が「はじめの量」',
  );
}
/** 表をつくって、式にする手（ctx・ctxr で共通）。short なら、表の手を1まとまりにちぢめる */
function build(b: Builder, p: Base, G: PlaceFig, short: boolean): void {
  const { l, pl, n } = p,
    a = nOf(l, l.a),
    N = (x: number): string => nOf(l, yAt(l, x));
  const op = pl.dn ? '-' : '+';
  const y1 = N(1),
    wrong1 = nOf(l, qsub(l.b, l.a));
  const unit = u(pl.uy);
  const all = [...hopsAll('x', n, '+1'), ...hopsAll('y', n, sOf(l, l.a))];

  b.group({
    label: '表をつくる',
    goal: `$x$ が 0、1、2 …のときの${pl.y}を調べる`,
    desc: `$x$ が 1 増えるごとに、$y$ は $${p.rs}$ ずつ${pl.dn ? '減る' : '増える'}`,
    quiz: choose(`${pl.when('$1$')}の${pl.y}は、どれ？`, `$${y1}$ ${unit}`, [
      [`$${wrong1}$ ${unit}`, pl.dn ? `${pl.y}は、増えるかな。減るかな` : `${pl.y}は、減るかな。増えるかな`],
      [`$${p.rs}$ ${unit}`, `$${p.rs}$ は、変わった分だけ。はじめの量も考えよう`],
      [`$${p.bs}$ ${unit}`, 'それは、はじめの量だよ'],
      [`$${nOf(l, qadd(l.b, qmul(l.a, Q(2))))}$ ${unit}`, `${amount(1, pl.ux)}で変わる分だけを考えよう`],
    ]),
  });
  if (!short) {
    b.step(eq('y', `#d{${p.bs}}`), {
      label: 'はじめの量を書く',
      desc: `$x=0$ は、${pl.b0}のまま。$y=#d{${p.bs}}$`,
      fig: G.show(1, { pick: { 0: 'd' } }),
    });
    b.step(yRows([`${p.bs}${op}${p.rs}=#c{${y1}}`]), {
      label: 'x＝1 のときを求める',
      desc: `${pl.when('$1$')}は、$${p.rs}$ ${uSp(pl.uy)}だけ${pl.dn ? '減って' : '増えて'} $${y1}$ ${unit}`,
      fig: G.show(2, { hops: [hop('x', 0, 1, '+1'), hop('y', 0, 1, sOf(l, l.a))] }),
      fresh: true,
    });
  }
  const rest = Array.from({ length: Math.min(2, n - 2) }, (_, i) => i + 2);
  b.step(
    yRows((rest.length ? rest : [1]).map((x) => `${p.bs}${op}${p.rs}×#b{${x}}=#c{${N(x)}}`)),
    {
      label: 'そのあとも調べる',
      desc: rest.length > 1 ? `$x=2$ なら $${p.rs}$ の 2つ分、$x=3$ なら 3つ分だけ${pl.dn ? '減る' : '増える'}` : `$x$ が 1 増えるごとに、$${p.rs}$ ずつ${pl.dn ? '減る' : '増える'}`,
      fig: G.show(n, { hops: all }),
      why: signWhy(p),
      fresh: true,
    },
  );
  b.group({
    label: '式にする',
    goal: '$x$ を使って、$y$ を表す',
    desc: `$x$ が 1 増えるごとの変化が $#c{${a}}$、はじめの量が $#d{${p.bs}}$`,
    quiz: formQuiz(p),
  });
  /* 長いことばの式は、1行に入れると字が小さくなるので、2行に分ける */
  const words = `#d{"${pl.b0}"}${op}#c{"${pl.r0}"}`,
    one = ctr(`"${pl.y}"=${words}`);
  b.step(lineWidth(one) > 17 ? [calc0(`"${pl.y}"`), calc(words)] : one, {
    label: 'ことばの式にする',
    desc: `${pl.y}は、${pl.b0}${pl.dn ? 'から' : 'に'}${pl.r0}を${pl.dn ? 'ひいた' : 'たした'}もの`,
    fig: G.show(n, { pick: { 0: 'd' } }),
    fresh: true,
  });
  b.step(eq('y', `#d{${p.bs}}${op}#c{${p.rs}×}x`), {
    label: '数と文字を入れる',
    desc: `$x$ のときの${pl.r0}は、$${p.rs}$ の $x$ 個分で $${p.rs}×x$`,
    fresh: true,
  });
  b.step(eq('y', linPen(l)), {
    label: 'x の項を前に書く',
    desc: `$y=ax+b$ の形。$a=#c{${a}}$、$b=#d{${p.bs}}$`,
    fig: G.show(n, { hops: all, line: true, pick: { 0: 'd' } }),
    why: baseWhy(p, G),
  });
}

/** 一次関数かどうかの問い */
const judgeQuiz = (p: Base): Quiz[] =>
  choose('$y$ は $x$ の一次関数といえる？', 'いえる。$y=ax+b$ の形だから', [
    p.pl.dn && ['いえない。$y$ が減っていくから', '減っていくときは、$a$ が負の数になる。それでも $y=ax+b$ の形だよ'],
    ['いえない。$x=0$ のとき $y$ が $0$ でないから', '$x=0$ で $0$ になるのは比例。一次関数は、$b$ から始まってもよいよ'],
    ['いえない。グラフがまっすぐにならないから', '棒の先を、目でたどってみよう'],
  ]);

function solveCtx(p: Ctx): ReturnType<Mod<Ctx>['solve']> {
  const { l, pl } = p,
    G = new PlaceFig(p),
    b = steps(),
    unit = u(pl.uy);
  b.start(say(holdDeg(`${pl.b0}は $#d{${p.bs}}$ ${unit}。${every(pl.ux)}、$#c{${p.rs}}$ ${uSp(pl.uy)}ずつ${pl.go}`)), {
    label: '場面を図にする',
    goal: `$y$ を $x$ の式で表す`,
    desc: '分かっている数は、**はじめの量**と **1あたりの量** の2つ',
    fig: G.first(),
  });
  build(b, p, G, false);
  const far = l.b.n === 0 ? 10 : Math.max(1, p.n - 1);
  b.add([eq('y', '#c{a}x#d{+b}'), eq('y', l.b.n ? linPen(l) : `${linPen(l)}#d{+0}`)], {
    label: '一次関数か確かめる',
    goal: '$y=ax+b$ の形かどうかを見る',
    desc: l.b.n ? '$y=ax+b$ の形なので、一次関数。棒の先が、一直線にならんでいる' : '$b=0$ と考えると $y=ax+b$ の形。比例も、一次関数の仲間',
    fig: G.show(p.n, { line: true, bars: false, eq: `y=${linPen(l)}` }),
    why: why(
      'なぜ、棒の先が一直線になるの？',
      `$x$ が 1 増えるごとの変化が、**いつも同じ** $${nOf(l, l.a)}$。だから、棒の先は同じ階段で${pl.dn ? '下がって' : '上がって'}いく。`,
      [
        { play: [G.show(2, { hops: [hop('x', 0, 1, '+1'), hop('y', 0, 1, sOf(l, l.a))] }), G.show(p.n, { hops: [...hopsAll('x', p.n, '+1'), ...hopsAll('y', p.n, sOf(l, l.a))] }), G.show(p.n, { line: true })], note: '棒の先を結ぶと、これがグラフ' },
        { text: '1 増えるごとの変化が同じ → グラフは直線 → 一次関数。この3つは、いつもいっしょ。' },
      ],
    ),
    quiz: judgeQuiz(p),
    fresh: true,
  });
  const lim = pl.dn && !pl.neg ? qdiv(l.b, p.r) : null;
  return b.done({
    answer: `$y=${linMx(l)}$（一次関数）`,
    check: `$x=${far}$ を入れると $y=${subLine(l, far, 'k', 'k')}$。${far < p.n ? `表の $x=${far}$ の所と同じ！` : `${amount(1, pl.ux)}ごとの $${p.rs}$ が $${far}$ 個分になっている！`}${lim ? `\n$y$ が $0$ になるのは $x=${nMx(lim, l.dec)}$ のとき。この式が使えるのは $0≦x≦${nMx(lim, l.dec)}$ の間だけ。` : ''}`,
    doneGoal: '場面を式にできた！',
  });
}

const EX = {
  inc: ['14', '0.5'],
  tin: ['6', '3'],
  tout: ['30', '4'],
  spr: ['12', '0.5'],
  tmp: ['20', '6'],
  dst: ['60', '12'],
  wlk: ['1200', '60'],
  gas: ['40', '5'],
  fee: ['300', '120'],
};
export const ctxMod: Mod<Ctx> = {
  kind: {
    k: 'ctx',
    name: '場面を式にする',
    group: '一次関数の式',
    sub: '線香・水そう・ばね・料金など',
    form: '{a}\nはじめの量 {0}\n1あたりの量 {1}',
    f: [
      { name: 'はじめの量', keys: ['frac'], ops: '-.', size: 'm' },
      { name: '1あたりの量', keys: ['frac'], ops: '.', size: 'm' },
    ],
    o: [{ name: '場面', items: PLACES.map((p) => ({ v: p.v, t: p.t })) }],
    ex: Object.entries(EX).map(([k, f]) => vals('ctx', f, [k])),
    note: '減っていく場面でも、1あたりの量は正の数で入れる',
    preview: (v) => preview(v, false),
  },
  read: (v) => ({ k: 'ctx', ...readBase(v) }),
  text: (p) => `${p.pl.t}：はじめ ${alt(p.bs)}、1あたり ${alt(p.rs)}`,
  ask: (p) => ({
    text: `${holdDeg(p.pl.say($(p.bs), $(p.rs)))}\n${p.pl.when('$x$')}の${p.pl.y}を $y$ ${uSp(p.pl.uy)}として、$y$ を $x$ の式で表そう。$y$ は $x$ の一次関数といえる？`,
  }),
  start: () => '$y$ を $x$ の式で表す',
  solve: solveCtx,
};

/* ---- 場面の変域（ctxr） ---- */

function readR(v: Vals): Ctxr {
  const p = readBase(v),
    { pl, b, l } = p;
  const e = rNum(v.f[2], '終わりの量', { max: 20000, ...(pl.neg ? { min: -100 } : { min: 0 }) });
  if (pl.dn && qnum(e) >= qnum(b)) throw new UserError('減っていく場面なので、終わりの量は、はじめの量より小さくしてください');
  if (!pl.dn && qnum(e) <= qnum(b)) throw new UserError('増えていく場面なので、終わりの量は、はじめの量より大きくしてください');
  const x = qdiv(qsub(e, b), l.a);
  if (x.d > 20) throw new UserError('終わるときの x が、こまかい分数になります。もう少し、きりのよい数にしてください');
  return { k: 'ctxr', ...p, e, es: nodesStr(v.f[2]), x };
}
/** 場面のグラフの座標平面（x も y も 0 から）。目もりは、きりのよい数にする */
function planeOf(p: Ctxr): Plane {
  const X = qnum(p.x),
    ys = [qnum(p.b), qnum(p.e), 0],
    hi = Math.max(...ys),
    lo = Math.min(...ys);
  const sx = niceStep(X * 1.15, 10),
    sy = niceStep((hi - lo) * 1.15, 9);
  /* いちばん上の数が、軸の名前「y（円）」とかさならないように、上を 19px はあける */
  let n = Math.ceil(hi / sy - 1e-9);
  while ((n - hi / sy) * (212 / (n + 0.9 - Math.min(0, lo / sy))) < 19) n++;
  /* 右はしには、軸の名前「x（時間）」が来る。終わりの x が分数のときは、文字のたけが高いので、名前からはなす */
  let m = Math.ceil(X / sx + 0.4);
  while ((m - X / sx) * (300 / (m + 0.9)) < (p.x.d > 1 && !p.l.dec ? 56 : 44)) m++;
  /* 左には、始まりと終わりの数（1500 など）を書く。けたが多いほど、広くあける */
  const wide = 2 + 8.4 * Math.max(p.bs.length, p.es.length),
    c = Math.max(0.9, (wide * m) / (300 - wide));
  return new Plane({ x: [-sx * c, m * sx], y: [lo < 0 ? (Math.floor(lo / sy - 0.4) * sy) : -sy * 0.9, n * sy], sx, sy, xName: `x"（${u(p.pl.ux)}）"`, yName: `y"（${u(p.pl.uy)}）"`, h: 254 });
}
/** グラフのはじめの3歩だけを、大きくした図（1歩ずつ増える） */
function firstSteps(p: Ctxr): Scene[] {
  const { l, pl } = p,
    n = 3,
    f = fOf(l),
    a = Math.abs(qnum(l.a)),
    lo = Math.min(f(0), f(n)),
    hi = Math.max(f(0), f(n));
  /* 目もりは、階段のかどがなるべく線の上に来るように、a と b の共通のきざみにする（こまかすぎるときは a） */
  const s0 = l.b.n ? gcd(l.a.n * l.b.d, l.b.n * l.a.d) / (l.a.d * l.b.d) : a,
    s = (hi - lo + a * 1.6) / s0 <= 22 ? s0 : a;
  const g = new Plane({ x: [0, n + 0.9], y: [Math.floor((lo - a * 0.7) / s) * s, Math.ceil((hi + a * 0.8) / s) * s], sx: 1, sy: s, nx: 1, xName: `x"（${u(pl.ux)}）"`, yName: `y"（${u(pl.uy)}）"`, h: 236 });
  const b0 = txt('b0', [0, f(0)], p.bs, { anchor: 'r', dx: -9, pen: 'd', bold: true, size: 14, box: true });
  return [1, 2, 3].map((k) =>
    scene(
      g,
      [
        ...g.line('f', qnum(l.a), qnum(l.b), { from: 0 }),
        ...stairsOn(g, 's', f, Array.from({ length: k + 1 }, (_, i) => i), { tx: (i) => (i ? undefined : '+1'), ty: () => sOf(l, l.a) }),
        ...Array.from({ length: k + 1 }, (_, i) => dotp(`q${i}`, [i, f(i)], { pen: i ? 'a' : 'd', r: 5 })),
        b0,
      ],
      `はじめの所を大きくしたグラフ。右へ 1、たてへ ${alt(sOf(l, l.a))} の階段が ${k} 段`,
    ),
  );
}
/** 直線のはしが、軸の名前「x（分）」の上を通ることがある。名前に下地をつけて、いちばん上に書く */
function scene(g: Plane, els: readonly El[], a: string): Scene {
  const s = g.scene(els, a),
    name = (e: El): boolean => e.id === 'axxn';
  return { ...s, els: [...s.els.filter((e) => !name(e)), ...s.els.filter(name).map((e): El => (e.k === 'txt' ? { ...e, box: true } : e))] };
}
function solveCtxr(p: Ctxr): ReturnType<Mod<Ctxr>['solve']> {
  const { l, pl } = p,
    b = steps();
  const g = planeOf(p),
    X = nOf(l, p.x),
    f = fOf(l);
  const [lo, hi] = pl.dn ? [p.es, p.bs] : [p.bs, p.es];
  const R = new RangeFig(g, { f, x: [0, qnum(p.x)], xt: ['0', X], yt: [p.bs, p.es] });
  const A = qnum(l.a),
    B = qnum(l.b),
    W = `${alt(p.bs)} ${uSp(pl.uy)}から ${alt(p.es)} ${uSp(pl.uy)}まで`;
  const p0 = dotp('p0', [0, B], { pen: 'd', r: 6 });
  /* 高さが 0 の数は、x 軸の線とならぶと「−0」に見える。線の上に書く */
  const low = (y: number): number => (y ? 0 : -13);
  const b0t = txt('p0t', [0, B], p.bs, { anchor: 'r', dx: -9, dy: low(B), pen: 'd', bold: true, size: 14, box: true });
  const goalLine = g.horiz('end', qnum(p.e), { pen: 'e', dash: true, w: 1.6, from: 0 });
  /* 始まりと終わりの数が近くてかさなるときは、終わりの数を、赤い線の右はしに書く */
  const close = Math.abs(qnum(p.e) - B) * scaleOf(g).ky < 18;
  const endT = close ? txt('endt', [g.x1, qnum(p.e)], p.es, { anchor: 'r', dx: -4, dy: qnum(p.e) > B ? -11 : 11, pen: 'e', bold: true, size: 14, box: true }) : txt('endt', [0, qnum(p.e)], p.es, { anchor: 'r', dx: -9, dy: low(qnum(p.e)), pen: 'e', bold: true, size: 14, box: true });
  b.start(say(holdDeg(`${pl.b0} $#d{${p.bs}}$ ${uSp(pl.uy)}から始まり、${pl.end($(p.es))}`)), {
    label: '場面をグラフに書く',
    goal: '$x$ と $y$ の変域を求める',
    desc: `紫の点が始まり、赤い線の高さが終わり`,
    fig: scene(g, [p0, b0t, ...goalLine, endT], `${pl.y}のグラフの、始まりの点と終わりの高さ。${W}`),
  });
  b.add(eq('y', linPen(l)), {
    label: '式をつくる',
    goal: '$y$ を $x$ の式で表す',
    desc: `${every(pl.ux)} $${p.rs}$ ${pl.dn ? '減る' : '増える'}ので $a=#c{${nOf(l, l.a)}}$。はじめの量が $b=#d{${p.bs}}$`,
    fig: scene(g, [...g.line('f', A, B, { from: 0 }), p0, b0t, ...goalLine, endT], `y＝${alt(linMx(l))} のグラフ`),
    quiz: formQuiz(p),
    why: why(
      '「1あたりの量」が、なぜ傾きになるの？',
      `$x$ が 1 増えるごとに、$y$ がいつも同じだけ変わる。その「1 増えたときの変化」が、傾き $a$。`,
      [
        { play: firstSteps(p), note: `グラフのはじめの所を、大きくした図。右へ $1$ 進むたびに、$${nOf(l, l.a)}$ ずつ変わる` },
        { lines: [eq('y', `#c{a}x#d{+b}`), eq('y', linPen(l))], note: `はじめ（$x=0$）の量が $b$` },
      ],
      pl.dn ? `減っていくので、$a$ は負の数になるよ。` : undefined,
    ),
    fresh: true,
  });
  /* 終わりの x */
  const E = new LinEq(linMx(l), p.es, { v: 'x' });
  b.group({
    label: `終わりの x を求める`,
    goal: `$y=${p.es}$ になるときの $x$ を求める`,
    desc: `$x=${X}$ のとき、$y=${p.es}$ になる`,
    quiz: choose(`$x$ がいくつのとき、$y=${p.es}$ になる？`, `$x=${X}$`, [
      p.e.n !== 0 && l.b.n !== 0 && [`$x=${nOf(l, qdiv(p.e, p.r))}$`, `$y=${linMx(l)}$ の $y$ に $${p.es}$ を入れて、方程式を解こう`],
      [`$x=${nOf(l, qdiv(qadd(p.e, l.b), p.r))}$`, `${pl.b0}から終わりまでに、どれだけ変わったかな`],
      l.b.n !== 0 && [`$x=${nOf(l, qdiv(l.b, p.r))}$`, `そのときの $y$ を、式に入れて確かめよう`],
      [`$x=${nOf(l, qabs(qsub(p.e, l.b)))}$`, `それは、${pl.b0}から変わった分。1 増えるごとに $${p.rs}$ ずつだから、何回分かな`],
      [`$x=${nOf(l, qneg(p.x))}$`, '移項するときと、わるときの符号に気をつけよう'],
      [`$x=${nOf(l, qadd(p.x, Q(1)))}$`, `式に入れて、$y=${p.es}$ になるか確かめよう`],
    ]),
  });
  b.step([eq(p.es, linMx(l)), E.line()], {
    label: `y に終わりの量を入れる`,
    desc: `$y=${p.es}$ になるときを知りたいので、$y$ のかわりに $${p.es}$ を書く`,
    fresh: true,
  });
  foldEq(b, E, () => R, g, l, p);
  const xd = `0≦x≦${X}`,
    yd = `${lo}≦y≦${hi}`;
  b.add(ctr(`#b{0}≦x≦#b{${X}}`), {
    label: 'x の変域を書く',
    goal: '$x$ が動ける範囲を書く',
    desc: `始まりは $x=0$、終わりは $x=${X}$。その間だけ、この式が使える`,
    fig: scene(g, [...g.line('f', A, B, { o: 0.3 }), ...R.at(2, { yt: [true, true], rays: [false, false] })], `x の変域は 0 から ${alt(X)} まで。その部分のグラフだけが太い`),
    fresh: true,
    why: why(
      'なぜ、$x$ に範囲があるの？',
      '式だけなら $x$ にどんな数でも入る。でも、**本当に起きること**には、始まりと終わりがある。',
      [
        { fig: scene(g, [...g.line('f', A, B, { o: 0.3, dash: true }), ...R.at(2, { yt: [false, false], rays: [false, false] })], '変域の外がわは、うすい点線'), note: '点線の所は、計算はできても、起きないこと' },
        { text: `$x<0$ ${pl.before}。\n$x>${X}$ のときは、${pl.after}。` },
      ],
      '身のまわりの問題では、グラフも変域の中だけにする。',
    ),
    quiz: choose('$x$ の変域は、どれ？', `$${xd}$`, [
      [`$x≦${X}$`, '始まりより前の、$x$ が負の数のときはどうかな'],
      [`$${yd}$`.replace(/y/g, 'x'), `それは、$y$（${pl.y}）の範囲だよ`],
      [`$0<x<${X}$`, '始まりのときと、終わりのときも、ふくめて考えるよ'],
    ]),
  });
  b.add(ctr(`#c{${lo}}≦y≦#c{${hi}}`), {
    label: 'y の変域を書く',
    goal: '$y$ がとる値の範囲を、小さいほうから書く',
    desc: pl.dn ? `$y$ は $${p.bs}$ から $${p.es}$ へ減る。書くときは、**小さいほうから**` : `$y$ は $${p.bs}$ から $${p.es}$ まで増える`,
    fig: scene(g, [...g.line('f', A, B, { o: 0.3 }), ...R.at(4)], `y の変域は ${alt(lo)} から ${alt(hi)} まで`),
    why: whyEnds(p, R, g),
    quiz: choose('$y$ の変域は、どれ？', `$${yd}$`, [
      [`$${hi}≦y≦${lo}$`, '小さい数を左に、大きい数を右に書くよ'],
      p.e.n !== 0 && pl.dn && [`$0≦y≦${hi}$`, `終わりのときの $y$ は、$0$ かな`],
      !pl.dn && l.b.n !== 0 && [`$0≦y≦${hi}$`, `始まりのときの $y$ は、$0$ かな`],
      [`$${xd}$`.replace(/x/g, 'y'), 'それは、$x$ の変域だよ'],
      [`$${lo}<y<${hi}$`, '始まりのときと、終わりのときの $y$ も、ふくめて考えるよ'],
    ]),
    fresh: true,
  });
  return b.done({
    answer: `$y=${linMx(l)}$、$${xd}$、$${yd}$`,
    check: `終わりの $x=${X}$ を入れると $y=${subLine(l, p.x, 'k', 'k')}$。終わりの量の $${p.es}$ ${uSp(pl.uy)}と同じになった！`,
    doneGoal: '2つの変域が分かった！',
  });
}
const whyEnds = (p: Ctxr, R: RangeFig, g: Plane): Why => {
  const { l, pl } = p,
    A = qnum(l.a),
    B = qnum(l.b);
  return why(
    '$y$ の変域は、どうやって決めるの？',
    `$x$ の変域の**両はし**での $y$ を見る。直線なので、いちばん大きい所も小さい所も、はしに出る。`,
    [
      { play: [0, 0.5, 1].map((t) => scene(g, [...g.line('f', A, B, { o: 0.3 }), ...R.walk(t)], `点がグラフの上を、始まりから終わりへ動く（${Math.round(t * 100)}%）`)), note: `点が動くと、$y$ は $${p.bs}$ から $${p.es}$ へ${pl.dn ? '下がる' : '上がる'}`, ms: 1100 },
      { text: pl.dn ? '減っていくときは、始まりがいちばん大きく、終わりがいちばん小さい。' : '増えていくときは、始まりがいちばん小さく、終わりがいちばん大きい。' },
    ],
  );
};
/** 方程式を解く手を、いまのまとまりの中に足す（図は、終わりの点が決まった形にする） */
function foldEq(b: Builder, E: LinEq, R: () => RangeFig, g: Plane, l: Lin, p: Ctxr): void {
  const t = E.root!;
  const c = qsub(p.e, l.b);
  const ax = `${nOf(l, l.a) === '1' ? '' : nOf(l, l.a) === '-1' ? '-' : nOf(l, l.a)}x`;
  b.step(l.b.n ? [eq(ax, `${p.es}${sOf(l, qneg(l.b))}`), eq(ax, nOf(l, c))] : eq(ax, p.es), {
    label: '移項して計算する',
    desc: l.b.n ? `$${sOf(l, l.b)}$ を右辺へ移すと、符号が変わる` : '左辺は $x$ の項だけになっている',
    fresh: true,
  });
  b.step(eq('x', `#b{${nOf(l, t)}}`), {
    label: 'x の係数でわる',
    desc: `両辺を $${nOf(l, l.a)}$ でわると $x=${nOf(l, t)}$`,
    fig: scene(g, [...g.line('f', qnum(l.a), qnum(l.b), { from: 0, o: 0.45 }), ...R().at(1, { yt: [true, true], rays: [false, true] }), dotp('p0', [0, qnum(l.b)], { pen: 'd', r: 6 }), dotp('p1', [qnum(p.x), qnum(p.e)], { pen: 'e', r: 6 })], `終わりの点は x＝${alt(nOf(l, t))}、y＝${alt(p.es)}`),
    why: why(
      'なぜ、方程式を解くの？',
      `式の $y$ が $${p.es}$ になるときの $x$ が知りたい。$y$ に数を入れると、$x$ の**方程式**になる。`,
      [{ lines: [eq('y', linMx(l)), eq(p.es, linMx(l))], note: `$y$ のかわりに $${p.es}$ を書いただけ。あとは、いつもの方程式` }],
      `$x$ のほうに $${p.es}$ を入れないように。$${p.es}$ は、$y$（${p.pl.y}）の値だよ。`,
    ),
    fresh: true,
  });
}
export const ctxrMod: Mod<Ctxr> = {
  kind: {
    k: 'ctxr',
    name: '場面の変域',
    group: '変域',
    sub: '無くなるまで・いっぱいまで',
    form: '{a}\nはじめの量 {0}\n1あたりの量 {1}\n終わりの量 {2}',
    f: [
      { name: 'はじめの量', keys: ['frac'], ops: '-.', size: 'm' },
      { name: '1あたりの量', keys: ['frac'], ops: '.', size: 'm' },
      { name: '終わりの量', keys: ['frac'], ops: '-.', size: 'm' },
    ],
    o: [{ name: '場面', items: PLACES.map((p) => ({ v: p.v, t: p.t })) }],
    ex: [vals('ctxr', ['14', '0.5', '0'], ['inc']), vals('ctxr', ['6', '3', '30'], ['tin']), vals('ctxr', ['60', '12', '0'], ['dst']), vals('ctxr', ['300', '120', '1500'], ['fee']), vals('ctxr', ['40', '5', '10'], ['gas'])],
    note: '終わりの量は、燃えつきるなら $0$、いっぱいになるならその深さ',
    preview: (v) => preview(v, true),
  },
  read: readR,
  text: (p) => `${p.pl.t}（${alt(p.bs)} から ${alt(p.es)} まで、1あたり ${alt(p.rs)}）の変域`,
  ask: (p) => ({
    text: `${holdDeg(p.pl.say($(p.bs), $(p.rs)))}\n${p.pl.when('$x$')}の${p.pl.y}を $y$ ${uSp(p.pl.uy)}とする。${p.pl.end($(p.es))}の範囲で、$y$ を $x$ の式で表し、$x$ と $y$ の変域も求めよう。`,
  }),
  start: () => '式と、$x$・$y$ の変域を求める',
  solve: solveCtxr,
};
