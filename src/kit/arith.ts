/* 数だけの式を、1手ずつ計算する。正負の数の計算のほか、式の値など、いろいろな単元の数の計算で使う。画面には依存しない。
 *
 *   const a = new Arith(b, 読んだ式, { fig: true, quiz: true });
 *   b.start(a.line(), {…});      // はじめの行は、使う単元が出す
 *   const v = a.run();           // あとの行をぜんぶ作り、答えを返す
 *
 * 計算の順序は教科書と同じ：累乗・かっこの中 → かけ算・わり算 → たし算・ひき算。
 * 「ふつう」では同じ段の手を1行にまとめ、「こまかく」では1つずつ見せる。
 *
 * 式は「項のならび（Sum）」で持つ。正の数は青い札、負の数は赤い札にして、符号を目で追えるようにする。 */
import { Q, Q1, gcd, lcm, qabs, qadd, qdecPlaces, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../core/rational.ts';
import { UserError } from '../core/step.ts';
import { TALL, drop, jump, axis, lineFrame, lineRange } from '../figure/numline.ts';
import { dotp, txt, type El, type Scene } from '../figure/scene.ts';
import { expOf, qpow, unpar, type E } from '../math/ast.ts';
import { leafIds, plain } from '../math/m.ts';
import { nMx, qnum, sMx } from '../math/num.ts';
import { why, type Builder } from './build.ts';
import { calc, calc0, ctr, partsOf, type Line } from './line.ts';
import type { Quiz, Why } from './theme.ts';
/* 手ちがいをした式の値が、数のぐうぜんで正しい値と等しくなることがある（−8＋11−9＋9 と −8＋11＋9−9 など）。それは選択肢に出さない */
import { chooseVal as choose } from './value.ts';

type Fmt = 'i' | 'd' | 'f';
interface Num {
  k: 'n';
  id: string;
  v: Rat;
  f: Fmt;
  /** かっこに入っている。(+3) のように + を書くときは plus */
  par?: boolean;
  plus?: boolean;
  /** 通分したときの分母（3/6 のように、約分しないで書く） */
  den?: number;
  /** 打ったとおりの書き方（2/4 など。計算したら消える） */
  raw?: string;
}
interface Pow {
  k: '^';
  id: string;
  b: Num | Sum;
  n: number;
}
interface Prod {
  k: '*';
  id: string;
  a: { o: '' | '*' | '/'; e: Node }[];
}
interface Sum {
  k: '+';
  id: string;
  a: Term[];
  par?: boolean;
}
/** 途中の形（(−3)×(−3) など）。書いた記法のまま出す */
interface Raw {
  k: 'raw';
  id: string;
  s: string;
}
type Node = Num | Pow | Prod | Sum | Raw;
interface Term {
  s: 1 | -1;
  e: Node;
  id: string;
  plus?: boolean;
}

export interface ArithOpt {
  /** 数直線の図をつける（たし算・ひき算だけの式のとき） */
  fig?: boolean;
  /** やってみるの問いをつける */
  quiz?: boolean;
  /** 1行の置き方。省くと「= 式」 */
  line?: (mx: string, first: boolean) => Line;
  /** id の前につける文字。同じ問題で2回使うときに、ぶつからないように変える */
  pre?: string;
}

/** 約分の線をつけた、かけ算の分数。上どうし・下どうしの数のならびから作る。any は、約分する所があったか */
export function cancelFrac(nums: readonly number[], dens: readonly number[]): { mx: string; n: number; d: number; any: boolean } {
  const n = [...nums],
    d = [...dens];
  for (let i = 0; i < n.length; i++)
    for (let j = 0; j < d.length; j++) {
      const g = gcd(n[i], d[j]);
      if (g > 1) {
        n[i] /= g;
        d[j] /= g;
      }
    }
  const show = (a: readonly number[], b: readonly number[]): string => a.map((v, i) => (v === b[i] ? String(v) : `~{${v}}{${b[i]}}`)).join('×');
  const prod = (a: readonly number[]): number => a.reduce((s, v) => s * v, 1);
  return { mx: `[${show(nums, n) || '1'}/${show(dens, d) || '1'}]`, n: prod(n), d: prod(d), any: nums.some((v, i) => v !== n[i]) };
}

const isNum = (e: Node): e is Num => e.k === 'n';
/** 見せ方：小数で書けないときは分数に */
const fmtOf = (v: Rat, f: Fmt): Fmt => (v.d === 1 ? 'i' : f === 'd' && qdecPlaces(v) > 0 ? 'd' : 'f');
/** まだ約分できる形で書いてあるか。通分した分母のままでも、もう約分できないなら、同じ式をもう1行書かない */
const rough = (n: Num): boolean => !!n.raw || (n.den !== undefined && n.den !== n.v.d);
function absMx(n: Num): string {
  if (n.raw) return n.raw;
  const a = qabs(n.v);
  if (n.den) return n.den === 1 ? String(a.n) : `[${(a.n * n.den) / a.d}/${n.den}]`;
  return nMx(a, n.f === 'd');
}
const color = (neg: boolean): string => (neg ? 'z' : 'x');

/* ---- 「なぜ？」 ---- */

/** 数直線の図：矢印を順につないだもの */
export function arrowsFig(ts: readonly { id: string; v: number; t: string }[], o: { min: number; max: number; rows?: number; total?: string; alt?: string; deep?: boolean }): Scene {
  const rows = o.rows ?? ts.length;
  const els: El[] = [...axis(o)];
  let x = 0;
  ts.forEach((t, i) => {
    const y = i + 0.9;
    els.push(...jump(t.id, x, x + t.v, y, t.t, t.v < 0 ? 'e' : 'a'));
    if (i) els.push(drop(`${t.id}-d`, x, y - 1, y));
    x += t.v;
  });
  if (ts.length) els.push(drop('end-d', x, 0, ts.length - 0.1));
  if (o.total) els.push(dotp('ans', [x, 0], { pen: 'c', r: 5.5, hot: true }), txt('ans-t', [x, 0], o.total, { pen: 'c', dy: o.total.includes('[') ? 42 : 35, size: 16, bold: true }));
  else els.push(dotp('org', [0, 0], { r: 4 }));
  return { ...lineFrame(o.min, o.max, rows + (o.deep ? 0.1 : 0.35), o.deep ? 60 : 46, o.deep ? TALL : undefined), els, alt: o.alt ?? `数直線の上で、0 から順に ${ts.map((t) => plain(t.t)).join('、')} だけ動く図` };
}

function whyToAdd(a: Rat, b: Rat): Why {
  const n = qneg(b);
  return why(
    'なぜ、ひき算をたし算にしていいの？',
    'ある数をひくことは、その数の**符号を変えた数をたす**ことと同じ。',
    [
      { lines: ctr(`${nMx(a)}-(${sMx(b)})`), note: `$${sMx(b)}$ をひく` },
      { lines: ctr(`${nMx(a)}+(${sMx(n)})`), note: `符号を変えた $${sMx(n)}$ をたす` },
      {
        text: `「$${sMx(b)}$ 大きくなる」の反対は「$${sMx(n)}$ 大きくなる」。数直線で考えると、ひき算は、${b.n < 0 ? '負の向き（左）の反対、つまり右' : '正の向き（右）の反対、つまり左'}へ進むことになるよ。`,
      },
    ],
    '符号を変えるのは、**ひく数だけ**。ひかれる数（前の数）の符号は、そのまま。',
  );
}
const WHY_FLAT: Why = why(
  'なぜ、かっこと＋を省いていいの？',
  'たし算だけの式は、**かっことたし算の ＋ を省いて**、項をならべた形で書ける。',
  [
    { lines: [calc0('(+5)+(-8)+(+3)'), calc('5-8+3')], note: '$+5$、$-8$、$+3$ の和、という意味は同じ' },
    { lines: [calc0('+(-8)'), calc('-8')], note: '＋（−）は − になる' },
    { lines: [calc0('-(-3)'), calc('+3')], note: '−（−）は、反対の反対で ＋ になる' },
  ],
  '$5-8+3$ は「5 ひく 8 たす 3」とも、「$+5$ と $-8$ と $+3$ の和」とも読める。項の和とみると、順番を入れかえられるよ。',
);
const WHY_GATHER: Why = why(
  'なぜ、順番を入れかえていいの？',
  'たし算は、**順番を入れかえても**（加法の交換法則）、**どこから先にたしても**（加法の結合法則）、答えは同じ。',
  [
    { lines: [calc0('5-8+3-6'), calc('5+3-8-6'), calc('(5+3)-(8+6)')], note: '正の項どうし、負の項どうしをまとめると、計算が1回ずつですむ' },
    { text: '項を動かすときは、**符号もいっしょに**動かす。$-8$ は $-8$ のまま動くよ。' },
  ],
);
/** 0 の項を消してよいわけ（v は、残る数） */
function whyDrop0(v: Rat, dec: boolean): Why {
  const x = qnum(v);
  const f = (total: boolean): Scene => arrowsFig([{ id: 'b', v: x, t: sMx(v, dec) }], { ...lineRange([0, x]), rows: 1, deep: !dec && v.d !== 1, ...(total ? { total: nMx(v, dec) } : {}) });
  return why('0 の項は、なぜ消していいの？', '0 をたしても、0 をひいても、数直線の上では**1歩も動かない**。', [{ play: [f(false), f(true)], note: `0 から $${sMx(v, dec)}$ だけ進んだ所が、答えになる` }]);
}
function whySum(a: Rat, b: Rat, dec: boolean): Why {
  const same = a.n >= 0 === b.n >= 0;
  const x = qnum(a),
    y = qnum(b);
  const r = lineRange([0, x, x + y]);
  const t = (q: Rat, id: string): { id: string; v: number; t: string } => ({ id, v: qnum(q), t: sMx(q, dec) });
  const f = (n: number): Scene => arrowsFig([t(a, 'a'), t(b, 'b')].slice(0, n), { ...r, rows: 2, deep: !dec && (a.d !== 1 || b.d !== 1), ...(n === 3 ? { total: nMx(qadd(a, b), dec) } : {}) });
  const play = { play: [f(1), f(2), f(3)], note: `0 から $${sMx(a, dec)}$ 進み、そこから $${sMx(b, dec)}$ 進む` };
  if (same)
    return why(
      '同じ符号のたし算は、どう考えるの？',
      '**同じ符号**の2つの数の和は、**その符号**をつけて、**絶対値の和**を書く。',
      [play, { text: `どちらも${a.n < 0 ? '左' : '右'}へ進むので、進んだ長さはたし算になるよ。` }],
    );
  const big = Math.abs(x) >= Math.abs(y) ? a : b;
  return why(
    'ちがう符号のたし算は、どう考えるの？',
    '**ちがう符号**の2つの数の和は、**絶対値の大きいほうの符号**をつけて、**絶対値の差**を書く。',
    [
      play,
      {
        text:
          x + y === 0
            ? '右と左に同じ長さだけ進むので、ちょうど 0 にもどるよ。'
            : `右と左に進むので、進んだ長さは打ち消し合う。長く進んだほう（$${sMx(big, dec)}$）の向きに、差の分だけ残るよ。`,
      },
    ],
    '絶対値は、数直線の上での **0 からのきょり**。符号をとった数と同じ。',
  );
}
const WHY_RECIP: Why = why(
  'なぜ、わり算をかけ算にしていいの？',
  'ある数でわることは、その数の**逆数をかける**ことと同じ。',
  [
    { lines: [calc0('12÷(-3)'), calc('12×(-[1/3])')], note: '3 でわるのと、$[1/3]$ をかけるのは同じこと' },
    { lines: ctr('(-3)×(-[1/3])=1'), note: '逆数：かけると 1 になる数。符号は同じまま' },
  ],
  '逆数にするのは、**わる数（÷ のあとの数）だけ**。符号は変えない。',
);
const WHY_ZERO: Why = why(
  '0 をかけると、なぜ 0 になるの？',
  '0 に何をかけても、何に 0 をかけても、答えは **0**。',
  [
    {
      lines: ctr({
        k: 'g',
        align: 'rcl',
        rows: [
          ['(-3)×2', '=', '-6'],
          ['(-3)×1', '=', '-3'],
          ['(-3)×0', '=', '#a{0}'],
        ].map((r) => r.map((s) => ctrM(s))),
      }),
      note: 'かける数が 1 へるごとに、3 ずつふえて、ちょうど 0 になる。わり算 $0÷3$ も、0 個を 3人で分けるので、1人分は 0',
    },
  ],
);
const WHY_SIGN: Why = why(
  'かけ算・わり算の符号は、どう決まるの？',
  '積の符号は、**負の数の個数**で決まる。**偶数個なら ＋、奇数個なら −**。',
  [
    {
      lines: ctr({
        k: 'g',
        align: 'rcl',
        rows: [
          ['3×(-2)', '=', '-6'],
          ['2×(-2)', '=', '-4'],
          ['1×(-2)', '=', '-2'],
          ['0×(-2)', '=', '0'],
          ['#e{(-1)}×(-2)', '=', '#a{+2}'],
          ['#e{(-2)}×(-2)', '=', '#a{+4}'],
        ].map((r) => r.map((s) => ctrM(s))),
      }),
      note: 'かける数が1ずつへると、答えは2ずつふえる。だから（負の数）×（負の数）は、正の数になる',
    },
    { text: '負の数を1個かけるたびに、符号が1回ひっくり返る。2回で元にもどるから、偶数個なら ＋ になるよ。' },
  ],
  'たし算の符号の決め方（絶対値の大きいほう）とは、ちがうきまり。まざらないように。',
);
function whyPow(base: string, n: number, par: boolean): Why {
  const m = Number(base) || 3;
  return why(
    `$(-${m})^{${n}}$ と $-${m}^{${n}}$ は、どうちがうの？`,
    '**指数（右上の小さい数）がついているものだけ**を、くり返しかける。',
    [
      { lines: [calc0(`(-${m})^{${n}}`), calc(Array.from({ length: n }, () => `(-${m})`).join('×')), calc(nMx(Q((-m) ** n)))], note: 'かっこについているので、$-$ もいっしょにかける' },
      { lines: [calc0(`-${m}^{${n}}`), calc(`-(${Array.from({ length: n }, () => String(m)).join('×')})`), calc(nMx(Q(-(m ** n))))], note: `$${m}$ だけについているので、$-$ は最後につける` },
    ],
    /* 2² ＝ 2×2 のときだけは、「2×2 ではない」と言うと、まちがいになる */
    par ? (m ** n === m * n ? `指数の ${n} は「${n} をかける」ではなく、「${m} を ${n}回かける」ということ。` : `$${m}^{${n}}$ は $${m}×${n}$ ではないよ。$${m}$ を ${n}回かける。`) : '「−」が2乗されるのは、かっこの中にあるときだけ。',
  );
}
export const WHY_ORDER: Why = why(
  '計算する順番は、どう決まっているの？',
  '**累乗・かっこの中 → かけ算・わり算 → たし算・ひき算** の順に計算する。',
  [
    { lines: [calc0('4-3×2^{2}'), calc('4-3×#b{4}'), calc('4-#b{12}'), calc('-8')], note: '左からではなく、強いつながりから先に' },
    { text: 'かけ算・わり算は「ひとかたまりの項」。項がぜんぶ1つの数になってから、最後にたし算・ひき算をするよ。' },
  ],
  '左から順に計算してしまうのが、いちばん多いまちがい。まず、＋と−の所で項に分けて見よう。',
);
const WHY_TSUBUN: Why = why(
  'なぜ、分母をそろえるの？',
  '分数のたし算・ひき算は、**分母をそろえて**（通分して）から、分子どうしを計算する。',
  [
    { lines: [calc0('[1/2]-[5/6]'), calc('[3/6]-[5/6]')], note: '分母が同じなら、「$[1/6]$ がいくつ分か」で数えられる' },
    { text: '分母と分子に同じ数をかけても、分数の大きさは変わらないよ。' },
  ],
  '分母だけを変えてはいけない。**分子にも同じ数**をかける。',
);
const WHY_DEC: Why = why('なぜ、分数にそろえるの？', '小数と分数がまじっているときは、**分数にそろえる**と、いつでも正確に計算できる。', [
  { lines: ctr('0.5=[5/10]=[1/2]'), note: '小数第1位までなら分母は 10、小数第2位までなら 100' },
  { text: '$[1/3]$ のように、小数にすると終わらない分数もあるので、小数にそろえるのは うまくいかないことがあるよ。' },
]);
function ctrM(s: string): import('../math/m.ts').M {
  const l = ctr(s);
  return l.kind === 'center' ? l.R : { k: 'r', a: [] };
}

/* ---- 計算 ---- */

/** 式をかっこに入れる。中にもかっこがあるときは、外がわを中かっこにする（4×{3−(5−7)}。教科書と同じ） */
const wrap = (inner: string): string => (inner.includes('(') ? `\\{${inner}\\}` : `(${inner})`);

export class Arith {
  private readonly b: Builder;
  private readonly o: ArithOpt;
  private readonly root: Sum;
  private seq = 0;
  /** はじめから、たし算・ひき算だけの式か（数直線の図・ていねいな手順をつける） */
  readonly sumOnly: boolean;
  readonly prodOnly: boolean;
  private range: { min: number; max: number } | null = null;
  private rows = 0;
  /** 分数の答えを書く分、図の下をあける */
  private deep = false;
  /** 使ったきまり（たしかめの文に使う） */
  private readonly used: string[] = [];

  constructor(b: Builder, e: E, o: ArithOpt = {}) {
    this.b = b;
    this.o = o;
    this.root = this.top(e);
    const ts = this.root.a;
    this.sumOnly = ts.length > 1 && ts.every((t) => isNum(t.e));
    this.prodOnly = ts.length === 1 && ts[0].e.k === '*' && ts[0].e.a.every((f) => isNum(f.e));
    if (this.sumOnly && o.fig) {
      const v = ts.map((t) => t.s * qnum((t.e as Num).v));
      const ends = (a: number[]): number[] => a.reduce<number[]>((s, x) => [...s, (s[s.length - 1] ?? 0) + x], []);
      const sorted = [...v.filter((x) => x >= 0), ...v.filter((x) => x < 0)];
      this.range = lineRange([...ends(v), ...ends(sorted)]);
      this.rows = ts.length;
      this.deep = ts.some((t) => (t.e as Num).f === 'f' && (t.e as Num).v.d !== 1);
    }
  }

  /* ---- 読んだ式 → 計算用の形 ---- */
  private id(): string {
    return `${this.o.pre ?? 'n'}${++this.seq}`;
  }
  private top(e: E): Sum {
    if (e.k === '+') return { k: '+', id: this.id(), a: e.a.map((t) => ({ s: t.s, e: this.conv(t.e), id: this.id(), ...(t.plus ? { plus: true } : {}) })) };
    return { k: '+', id: this.id(), a: [{ s: 1, e: this.conv(e), id: this.id() }] };
  }
  private conv(e: E): Node {
    switch (e.k) {
      case 'n':
        return { k: 'n', id: this.id(), v: e.v, f: e.f, ...(e.f === 'f' && e.s !== nMx(e.v) ? { raw: e.s } : {}) };
      case '(': {
        const x = unpar(e);
        if (x.k === 'n') return { ...(this.conv(x) as Num), par: true };
        if (x.k === '+' && x.a.length === 1 && unpar(x.a[0].e).k === 'n' && x.a[0].e.k === 'n') {
          const n = this.conv(x.a[0].e) as Num;
          return { ...n, v: x.a[0].s < 0 ? qneg(n.v) : n.v, par: true, ...(x.a[0].plus ? { plus: true } : {}) };
        }
        return { ...this.top(x), par: true };
      }
      case '*':
        return { k: '*', id: this.id(), a: e.a.map((t, i) => ({ o: i && t.o === '' ? '*' : t.o, e: this.conv(t.e) })) };
      case '^': {
        const b = this.conv(e.b);
        if (b.k !== 'n' && b.k !== '+') throw new UserError('累乗の形を確認してください');
        return { k: '^', id: this.id(), b, n: expOf(e.n, 6) };
      }
      case '+':
        return { ...this.top(e), par: true };
      case '/':
        throw new UserError('分数の中に式があるときは、( )÷( ) の形で入れてください');
      case 'v':
        throw new UserError('ここには、文字の入らない数の式を入れてください');
      case 'q':
        throw new UserError('ここでは √ は使えません。√ の無い式を入れてください');
    }
  }

  /* ---- 書く ---- */
  /** いまの式（色つき） */
  mx(): string {
    return this.sumMx(this.root, true);
  }
  /** いまの式（色なし）。やってみるの選択肢に使う */
  private bare(r: Sum = this.root): string {
    return this.sumMx(r, false);
  }
  private chip(id: string, neg: boolean, sign: string, body: string, c: boolean): string {
    return c ? `&${color(neg)}@${id}{${sign}${body}}` : `${sign}${body}`;
  }
  private sumMx(s: Sum, c: boolean): string {
    const lone = s === this.root && s.a.length === 1;
    return s.a
      .map((t, i) => {
        const e = t.e,
          lead = i === 0;
        const opr = t.s < 0 ? '-' : lead ? '' : '+';
        if (isNum(e)) {
          if (!e.par) return this.chip(e.id, t.s < 0, t.s < 0 ? '-' : lead && !t.plus ? '' : '+', absMx(e), c);
          return `${opr}(${this.numIn(e, c)})`;
        }
        if (e.k === '+') {
          /* かっこの中が正の数1つになったら、かっこは書かない */
          const one = this.oneNum(e);
          return one ? this.chip(one.id, t.s < 0, opr, absMx(one), c) : opr + wrap(this.sumMx(e, c));
        }
        const body = this.nodeMx(e, c);
        if (e.k === 'raw' || lone || !c) return opr + body;
        return `&b@${t.id}{${opr}${body}}`;
      })
      .join('');
  }
  /** かっこの中の数 */
  private numIn(e: Num, c: boolean): string {
    const neg = e.v.n < 0;
    return this.chip(e.id, neg, neg ? '-' : e.plus ? '+' : '', absMx(e), c);
  }
  private nodeMx(e: Node, c: boolean): string {
    switch (e.k) {
      case 'raw':
        return e.s;
      case 'n': {
        if (e.par) return `(${this.numIn(e, c)})`;
        /* かけ算の先頭の −3 は、かっこなしで書く */
        if (e.v.n < 0) return this.numIn(e, c);
        return c ? `@${e.id}{${absMx(e)}}` : absMx(e);
      }
      case '^':
        return `${this.powBase(e.b, c)}^{${e.n}}`;
      case '+': {
        const one = this.oneNum(e);
        return one ? (c ? `@${one.id}{${absMx(one)}}` : absMx(one)) : wrap(this.sumMx(e, c));
      }
      case '*':
        return e.a.map((f) => (f.o === '*' ? '×' : f.o === '/' ? '÷' : '') + this.nodeMx(f.e, c)).join('');
    }
  }
  /** かっこの中が、0 以上の数1つだけか */
  private oneNum(s: Sum): Num | null {
    const t = s.a[0];
    return s.a.length === 1 && isNum(t.e) && t.s > 0 && t.e.v.n >= 0 ? t.e : null;
  }
  private powBase(b: Num | Sum, c: boolean): string {
    if (b.k === '+') {
      const one = this.oneNum(b);
      return one && (one.v.d === 1 || one.f === 'd') ? this.nodeMx(b, c) : wrap(this.sumMx(b, c));
    }
    if (b.par || (b.v.d !== 1 && b.f !== 'd')) return `(${this.numIn(b, c)})`;
    return c ? `@${b.id}{${absMx(b)}}` : absMx(b);
  }
  line(first: boolean = true): Line {
    const s = this.mx();
    return this.o.line ? this.o.line(s, first) : first ? calc0(s) : calc(s);
  }

  /* ---- 図 ---- */
  fig(n: number = this.root.a.length, total: boolean = false): Scene | undefined {
    if (!this.range) return undefined;
    const ts = this.root.a.map((t) => {
      const e = t.e as Num;
      const v = t.s < 0 ? qneg(e.v) : e.v;
      return { id: e.id, v: qnum(v), t: (v.n < 0 ? '-' : '+') + absMx(e) };
    });
    const sum = this.root.a.reduce((s, t) => qadd(s, t.s < 0 ? qneg((t.e as Num).v) : (t.e as Num).v), Q(0));
    return arrowsFig(ts.slice(0, n), { ...this.range, rows: this.rows, deep: this.deep, ...(total ? { total: nMx(sum, (ts.length > 0 && (this.root.a[0].e as Num).f === 'd') || this.hasDec()) } : {}) });
  }
  private hasDec(): boolean {
    return this.root.a.some((t) => isNum(t.e) && t.e.f === 'd');
  }

  /* ---- 1行出す ---- */
  private emit(o: { label: string; desc: string; why?: Why; merge?: Record<string, string[]>; flip?: string[]; fig?: Scene }): void {
    const line = this.line(false);
    /* かけ算や累乗の中の数は、項ぜんぶで1つの札になっている（3−2×(4−(−1)) の −(−1) など）。その数だけをひっくり返す動きは、つけられない */
    const ids = o.flip && new Set(leafIds(partsOf(line))),
      flip = o.flip?.filter((id) => ids?.has(id));
    this.b.step(line, { ...o, flip, fig: o.fig ?? (this.range && this.root.a.every((t) => isNum(t.e)) ? this.fig() : undefined) });
  }
  private group(depth: number, label: string, goal: string, desc: string): void {
    if (depth === 0) this.b.group({ label, goal, desc });
  }
  private ask(depth: number, q: Quiz[]): void {
    if (depth === 0 && this.o.quiz) this.b.ask(q);
  }

  /* ---- 解く ---- */
  run(): Rat {
    this.toFrac();
    this.solve(this.root, 0);
    const t = this.root.a[0];
    const v = (t.e as Num).v;
    return t.s < 0 ? qneg(v) : v;
  }
  /** 答えの数（run のあと） */
  get last(): { f: Fmt } | null {
    const t = this.root.a[0];
    return this.root.a.length === 1 && isNum(t.e) ? { f: t.e.f } : null;
  }
  /** 計算の順をことばにしたもの（たしかめに使う） */
  get order(): string {
    return [...new Set(this.used)].join(' → ');
  }

  /** 式の中の数をぜんぶ集める */
  private nums(n: Node = this.root): Num[] {
    switch (n.k) {
      case 'n':
        return [n];
      case '^':
        return this.nums(n.b);
      case '*':
        return n.a.flatMap((f) => this.nums(f.e));
      case '+':
        return n.a.flatMap((t) => this.nums(t.e));
      case 'raw':
        return [];
    }
  }
  /** 小数と分数がまじっていたら、小数を分数になおす */
  private toFrac(): void {
    const a = this.nums();
    const dec = a.filter((n) => n.f === 'd' && n.v.d !== 1);
    if (!dec.length || !a.some((n) => n.f === 'f')) return;
    this.group(0, '小数を分数になおす', '分数にそろえる', '小数と分数がまじっているので、分数にそろえる');
    dec.forEach((n) => {
      n.f = 'f';
    });
    this.emit({ label: '小数を分数になおす', desc: '小数と分数がまじっているので、分数にそろえる', why: WHY_DEC });
  }

  /** そのまとまりを、1つの数になるまで計算する。depth が 0 より大きければ、かっこの中 */
  private solve(s: Sum, depth: number): void {
    this.stageA(s, depth);
    this.stageB(s, depth);
    this.stageC(s, depth);
  }

  /** 計算した値を、項にもどす */
  private put(s: Sum, i: number, v: Rat, f: Fmt): Num {
    const t = s.a[i];
    const lead = i === 0;
    const neg = v.n < 0;
    /* 先頭の負の数は、かっこなしで −9 と書く。2つめからは 5+(−2) のように、かっこに入れる */
    if (lead && t.s > 0 && neg) {
      t.s = -1;
      t.e = { k: 'n', id: this.id(), v: qneg(v), f: fmtOf(v, f) };
    } else t.e = { k: 'n', id: this.id(), v, f: fmtOf(v, f), ...(neg ? { par: true } : {}) };
    delete t.plus;
    return t.e as Num;
  }

  /* ---- 1) 累乗・かっこの中 ---- */
  private stageA(s: Sum, depth: number): void {
    type Slot = { get(): Node; set(n: Node): void; term: number; lone: boolean };
    const slots: Slot[] = [];
    s.a.forEach((t, i) => {
      if (t.e.k === '*') t.e.a.forEach((f) => slots.push({ get: () => f.e, set: (n) => (f.e = n), term: i, lone: false }));
      else slots.push({ get: () => t.e, set: (n) => (t.e = n), term: i, lone: true });
    });
    const pows = slots.filter((x) => x.get().k === '^'),
      pars = slots.filter((x) => x.get().k === '+' || (x.get().k === '^' && (x.get() as Pow).b.k === '+'));
    if (!pows.length && !pars.length) return;
    const names = [pows.length ? '累乗' : '', pars.length ? 'かっこの中' : ''].filter(Boolean).join('・');
    this.group(depth, `${names}を計算`, `先に、${names}を計算する`, `${names}は、かけ算やたし算より先に計算する`);
    if (depth === 0) this.used.push(names);
    const before: Sum = structuredClone(this.root);
    const wrong: { id: string; v: Rat; why: string }[] = [];

    for (const x of slots) {
      const e0 = x.get();
      if (e0.k === '+') {
        const r = this.inner(x, e0, s, depth);
        if (r.v.n) wrong.push({ id: r.id, v: qneg(r.v), why: 'かっこの中の計算で、答えの符号を確かめよう' });
      } else if (e0.k === '^' && e0.b.k === '+') {
        const base = e0.b;
        this.solve(base, depth + 1);
        const t = base.a[0],
          v = t.s < 0 ? qneg((t.e as Num).v) : (t.e as Num).v;
        e0.b = { k: 'n', id: this.id(), v, f: (t.e as Num).f, par: v.n < 0 || (v.d !== 1 && (t.e as Num).f !== 'd') };
      }
      const e = x.get();
      if (e.k !== '^') continue;
      const base = e.b as Num,
        t = s.a[x.term];
      const neg = base.v.n < 0;
      /* 小数の累乗は、教科書と同じに、かっこをつけない（1.5² ＝ 1.5×1.5）。分数は、分子だけの2乗と見分けるためにつける */
      const one = base.par || (base.v.d !== 1 && base.f !== 'd') ? `(${this.numIn(base, false)})` : absMx(base);
      const many = Array.from({ length: e.n }, () => one).join('×');
      const outside = t.s < 0 || !x.lone || s.a.length > 1;
      const v = qpow(base.v, e.n);
      const sName = nMx(qabs(base.v), base.f === 'd');
      if (e.n > 1) {
        x.set({ k: 'raw', id: this.id(), s: outside && !(x.lone && t.s > 0) ? `(${many})` : many });
        this.emit({
          label: '累乗をかけ算で書く',
          desc: neg ? `$${one}$ を ${e.n}回かける` : t.s < 0 && x.lone ? `$${sName}$ だけを ${e.n}回かける。$-$ は外に残る` : `$${sName}$ を ${e.n}回かける`,
          why: whyPow(base.v.d === 1 && qabs(base.v).n <= 12 ? String(qabs(base.v).n) : '3', e.n <= 3 ? e.n : 2, neg),
        });
      }
      const f = base.f === 'd' ? 'd' : v.d === 1 ? 'i' : 'f';
      let nn: Num;
      if (x.lone) nn = this.put(s, x.term, v, f);
      else {
        nn = { k: 'n', id: this.id(), v, f: fmtOf(v, f), ...(v.n < 0 ? { par: true } : {}) };
        x.set(nn);
      }
      this.emit({ label: '累乗を計算', desc: `$${many}=${nMx(v, f === 'd')}$${neg ? `（負の数が ${e.n}個 → 符号は ${e.n % 2 ? '−' : '＋'}）` : ''}` });
      if (neg && e.n % 2 === 0) wrong.push({ id: nn.id, v: qneg(v), why: `$${one}$ を ${e.n}回かけるので、$-$ も ${e.n}回かかって ＋ になるよ` });
      if (!neg && t.s < 0 && x.lone && e.n % 2 === 0) wrong.push({ id: nn.id, v: qneg(v), why: `指数は $${sName}$ だけについている。$-$ は2乗されずに、そのまま残るよ` });
      if (!qeq(v, qmul(base.v, Q(e.n)))) wrong.push({ id: nn.id, v: qmul(base.v, Q(e.n)), why: `累乗は、同じ数を ${e.n}回**かける**こと。$${sName}×${e.n}$ ではないよ` });
    }
    if (depth === 0) this.ask(0, this.valueQuiz(wrong, before));
  }
  /** かっこの中の式を計算する */
  private inner(x: { set(n: Node): void; lone: boolean; term: number }, sub: Sum, s: Sum, depth: number): { id: string; v: Rat } {
    this.solve(sub, depth + 1);
    const t = sub.a[0],
      n = t.e as Num,
      v = t.s < 0 ? qneg(n.v) : n.v;
    /* 残ったかっこ：負の数なら残し、正の数なら外す */
    if (x.lone) {
      const m = this.put(s, x.term, v, n.f);
      m.id = n.id;
    } else x.set({ k: 'n', id: n.id, v, f: n.f, ...(v.n < 0 ? { par: true } : {}) });
    return { id: n.id, v };
  }
  /** 「次の行は？」：いまの式の中の数を、まちがった値に置きかえたものを選択肢にする */
  private valueQuiz(wrong: readonly { id: string; v: Rat; why: string }[], before: Sum | null): Quiz[] {
    const ok = this.bare();
    const swap = (id: string, v: Rat): string => {
      const c = structuredClone(this.root);
      const fix = (n: Node, t?: { term: Term; lead: boolean }): void => {
        if (n.k === '+') n.a.forEach((x, i) => fix(x.e, { term: x, lead: i === 0 }));
        else if (n.k === '*') n.a.forEach((x) => fix(x.e));
        else if (n.k === 'n' && n.id === id) {
          n.v = v;
          delete n.den;
          n.f = fmtOf(v, n.f);
          if (t) {
            /* 項の先頭なら −9 の形、そうでなければ (−9) の形にそろえる */
            const w = t.lead && t.term.s < 0 && !n.par ? qneg(v) : v;
            if (t.lead) {
              t.term.s = w.n < 0 ? -1 : 1;
              n.v = qabs(w);
              delete n.par;
            } else if (v.n < 0) n.par = true;
            else delete n.par;
          } else if (v.n < 0) n.par = true;
          else delete n.par;
        }
      };
      fix(c);
      return this.bare(c);
    };
    const ng = wrong.map((w): [string, string] => [`$${swap(w.id, w.v)}$`, w.why]);
    const early = before ? this.leftFirst(before) : null;
    return choose('次の行は、どれ？', `$${ok}$`, early ? [ng[0], early, ...ng.slice(1)] : ng);
  }
  /** よくあるまちがい：順序を守らず、左から計算してしまった形 */
  private leftFirst(r: Sum): [string, string] | null {
    if (r.a.length < 2) return null;
    const [t0, t1] = r.a;
    if (!isNum(t0.e) || t1.e.k !== '*' || !isNum(t1.e.a[0].e)) return null;
    const f0 = t1.e.a[0].e;
    const a = t0.s < 0 ? qneg(t0.e.v) : t0.e.v,
      b = t1.s < 0 ? qneg(f0.v) : f0.v;
    const v = qadd(a, b);
    const c = structuredClone(r);
    const p = c.a[1].e as Prod;
    p.a[0].e = { k: 'n', id: 'w', v, f: fmtOf(v, f0.f), ...(v.n < 0 ? { par: true } : {}) };
    c.a = [{ s: 1, e: p, id: 'w' }, ...c.a.slice(2)];
    return [`$${this.bare(c)}$`, 'かけ算・わり算は、たし算・ひき算より先に計算するよ'];
  }

  /* ---- 2) かけ算・わり算 ---- */
  private stageB(s: Sum, depth: number): void {
    const at = s.a.map((t, i) => (t.e.k === '*' ? i : -1)).filter((i) => i >= 0);
    if (!at.length) return;
    const only = s.a.length === 1;
    const hasDiv = at.some((i) => (s.a[i].e as Prod).a.some((f) => f.o === '/')),
      hasMul = at.some((i) => (s.a[i].e as Prod).a.some((f) => f.o === '*'));
    const name = hasDiv && hasMul ? 'かけ算・わり算' : hasDiv ? 'わり算' : 'かけ算';
    if (depth === 0) this.used.push(name);
    if (!only) this.group(depth, `${name}を計算`, `${name}を、先に計算する`, `${name}は、たし算・ひき算より先に計算する`);
    const before: Sum | null = !only && depth === 0 ? structuredClone(this.root) : null;
    const wrong: { id: string; v: Rat; why: string }[] = [];
    for (const i of at) wrong.push(...this.product(s, i, only ? depth : depth + 1, only));
    if (before) this.ask(0, this.valueQuiz(wrong, before));
  }
  /** 1つの積を計算して、数にする。よくあるまちがいの値を返す */
  private product(s: Sum, i: number, depth: number, only: boolean): { id: string; v: Rat; why: string }[] {
    const t = s.a[i],
      p = t.e as Prod;
    const F = p.a as { o: '' | '*' | '/'; e: Num }[];
    /* 式の先頭の「−3×…」は、−3 をかけるとみる */
    if (i === 0 && t.s < 0) {
      t.s = 1;
      F[0].e.v = qneg(F[0].e.v);
      delete F[0].e.par;
    }
    const allInt = F.every((f) => f.e.v.d === 1);
    const dec = F.some((f) => f.e.f === 'd');
    const divs = F.filter((f) => f.o === '/');
    if (divs.some((f) => f.e.v.n === 0)) throw new UserError('0 でわることはできません。わる数を、0 でない数にしてください');
    /* 2つの数の、整数どうし・小数どうしのわり算は、そのままわる。それいがいは逆数のかけ算にする */
    const direct = divs.length === 1 && F.length === 2 && (allInt || (dec && F.every((f) => f.e.f !== 'f' || f.e.v.d === 1)));
    if (divs.length && !direct) {
      const label = 'わり算をかけ算に',
        desc = 'わる数を逆数にして、かけ算になおす（符号は変えない）';
      this.group(depth, label, 'わり算を、かけ算になおす', desc);
      const old = structuredClone(this.root);
      divs.forEach((f) => {
        f.o = '*';
        f.e = { ...f.e, v: qdiv(Q1, f.e.v), f: 'f' };
        delete f.e.raw;
      });
      this.emit({ label, desc, why: WHY_RECIP });
      if (depth === 0) {
        const alt = (g: (x: Num) => void, keepDiv: boolean = false): string => {
          const c = structuredClone(this.root);
          const q = (c.a[i].e as Prod).a;
          const o = (old.a[i].e as Prod).a;
          q.forEach((f, j) => {
            if (o[j].o !== '/') return;
            g(f.e as Num);
            if (keepDiv) f.o = '/';
          });
          return `$${this.bare(c)}$`;
        };
        const neg = divs.some((f) => f.e.v.n < 0);
        this.ask(0, [
          ...choose('わり算をかけ算になおすと、どれ？', `$${this.bare()}$`, [
            neg && [
              alt((x) => {
                x.v = qneg(x.v);
                if (x.v.n > 0) delete x.par;
              }),
              '逆数にしても、符号は変わらないよ。かけると 1 になる数だからね',
            ],
            [
              alt((x) => {
                x.v = qdiv(Q1, x.v);
                x.f = fmtOf(x.v, 'f');
              }),
              '× に変えるときは、わる数を逆数にするよ',
            ],
            [alt(() => undefined, true), '逆数にしたら、÷ は × に変えるよ'],
          ]),
        ]);
      }
    }
    /* 符号を決める */
    const neg = F.filter((f) => f.e.v.n < 0).length;
    const sg: 1 | -1 = neg % 2 ? -1 : 1;
    const abs = F.map((f) => ({ o: f.o, v: qabs(f.e.v), f: f.e.f }));
    const absS = abs.map((f) => (f.o === '*' ? '×' : f.o === '/' ? '÷' : '') + nMx(f.v, f.f === 'd')).join('');
    const v = abs.reduce((a, f, k) => (k === 0 ? f.v : f.o === '/' ? qdiv(a, f.v) : qmul(a, f.v)), Q1);
    const fmt: Fmt = fmtOf(v, dec && !F.some((f) => f.e.f === 'f' && f.e.v.d !== 1) ? 'd' : 'f');
    const zero = v.n === 0;
    const signed = sg < 0 ? qneg(v) : v;
    const mark = sg < 0 ? '−' : '＋';
    if (only && neg && !zero) {
      const label = '符号を決める',
        desc = `負の数が ${neg}個（${neg % 2 ? '奇数個' : '偶数個'}）だから、符号は ${mark}`;
      this.group(depth, label, '答えの符号を、先に決める', desc);
      t.e = { k: 'raw', id: this.id(), s: `${sg < 0 ? '#e{-}' : '#a{+}'}(${absS})` };
      this.emit({ label, desc, why: WHY_SIGN });
      this.ask(
        depth,
        choose('答えの符号は、どうなる？', `**${mark}**（負の数が ${neg}個だから）`, [
          [`**${sg < 0 ? '＋' : '−'}**（負の数が ${neg}個だから）`, neg % 2 ? `負の数が奇数個のときは − になるよ（いまは ${neg}個）` : `負の数が偶数個のときは ＋ になるよ（いまは ${neg}個）`],
          [`**${this.bigSign(F)}**（絶対値の大きい数の符号）`, 'それは、たし算のときのきまり。かけ算・わり算の符号は、負の数の個数で決まるよ'],
        ]),
      );
    }
    /* 絶対値の計算 */
    const sName = sg < 0 ? '-' : '';
    if (only && zero) this.group(depth, `${direct ? 'わり算' : 'かけ算'}を計算`, '0 が入ったかけ算・わり算を計算する', '0 が入っているので、答えは 0');
    else if (only) this.group(depth, '数の部分を計算', '数の部分（絶対値）を計算する', `$${absS}$ を計算する`);
    const frac = !dec && abs.some((f) => f.v.d !== 1 || f.o === '/') && !(direct && v.d === 1);
    if (frac && !zero) {
      const nums: number[] = [],
        dens: number[] = [];
      abs.forEach((f) => {
        const q = f.o === '/' ? qdiv(Q1, f.v) : f.v;
        if (q.n !== 1) nums.push(q.n);
        if (q.d !== 1) dens.push(q.d);
      });
      if (!nums.length) nums.push(1);
      const c = cancelFrac(nums, dens);
      /* もう1つの分数で、約分もできないときは、次の「計算する」と同じ形になるので、行にしない */
      if (c.any || nums.length + dens.length > 2) {
        t.e = { k: 'raw', id: this.id(), s: only ? `${sName}${c.mx}` : s.a.length > 1 && i > 0 && sg < 0 ? `(-${c.mx})` : `${sName}${c.mx}` };
        this.emit({ label: '1つの分数にまとめる', desc: c.any ? '分子どうし・分母どうしをかける形にして、約分する' : '分子どうし、分母どうしをかける' });
      }
    }
    const n = this.put(s, i, signed, fmt);
    const eq = `${F.map((f) => (f.o === '*' ? '×' : f.o === '/' ? '÷' : '') + (f.e.par || f.e.v.n < 0 ? `(${nMx(f.e.v, f.e.f === 'd')})` : nMx(f.e.v, f.e.f === 'd'))).join('')}=${nMx(signed, fmt === 'd')}`;
    this.emit({
      label: only && !zero ? '数の部分を計算' : `${direct ? 'わり算' : 'かけ算'}を計算`,
      /* 0 には符号が無いので、「負の数が何個」の話はしない */
      desc: zero ? `$${eq}$。${direct ? '0 は、何でわっても 0' : '0 に何をかけても 0'}` : only ? `$${absS}=${nMx(v, fmt === 'd')}$` : neg ? `$${eq}$（負の数が ${neg}個 → 符号は ${mark}）` : `$${eq}$`,
      ...(zero ? { why: WHY_ZERO } : only ? {} : { why: neg ? WHY_SIGN : WHY_ORDER }),
      merge: only ? undefined : { [n.id]: [t.id] },
    });
    const wrong: { id: string; v: Rat; why: string }[] = [];
    if (!zero) {
      if (neg) wrong.push({ id: n.id, v: qneg(signed), why: `負の数が ${neg}個だから、符号は ${mark} になるよ` });
      if (F.length === 2 && F[1].o === '*' && allInt) {
        const w = qadd(abs[0].v, abs[1].v);
        if (!qeq(w, v)) wrong.push({ id: n.id, v: sg < 0 ? qneg(w) : w, why: '× だから、たし算ではなく、かけ算をするよ' });
      }
      if (!neg && allInt) wrong.push({ id: n.id, v: qneg(signed), why: '正の数だけのかけ算・わり算だから、答えは正の数だよ' });
      if (F.length > 2 && allInt) {
        const w = abs.slice(0, 2).reduce((a, f) => qmul(a, f.v), Q1);
        if (!qeq(w, v)) wrong.push({ id: n.id, v: sg < 0 ? qneg(w) : w, why: 'まだかけていない数が残っているよ。ぜんぶの数を計算しよう' });
      }
      if (direct && v.d === 1 && allInt) {
        const w = qadd(v, Q1);
        wrong.push({ id: n.id, v: sg < 0 ? qneg(w) : w, why: 'わり算の答えを、かけ算でたしかめてみよう' });
      }
      if (v.d !== 1 && fmt !== 'd') wrong.push({ id: n.id, v: sg < 0 ? qneg(qdiv(Q1, v)) : qdiv(Q1, v), why: '分子と分母が、逆になっているよ' });
      /* 小数のかけ算・わり算でいちばん多いのは、小数点の場所のまちがい */
      if (fmt === 'd' && F.some((f) => f.e.v.d !== 1)) {
        const w = qmul(v, Q(10));
        wrong.push({ id: n.id, v: sg < 0 ? qneg(w) : w, why: '数字のならびは合っているよ。小数点の場所を、もう一度たしかめよう' });
      }
    }
    if (only) this.ask(depth, choose('計算すると、どれ？', `$${this.bare()}$`, wrong.map((w): [string, string] => [`$${nMx(w.v, fmt === 'd')}$`, w.why])));
    return wrong;
  }
  private bigSign(F: readonly { e: Num }[]): string {
    const m = F.reduce((a, f) => (Math.abs(qnum(f.e.v)) > Math.abs(qnum(a.e.v)) ? f : a));
    return m.e.v.n < 0 ? '−' : '＋';
  }

  /* ---- 3) たし算・ひき算 ---- */
  private stageC(s: Sum, depth: number): void {
    if (s.a.length < 2) {
      this.lonely(s, depth);
      return;
    }
    if (depth === 0 && !this.sumOnly) this.used.push('たし算・ひき算');
    const val = (t: Term): Rat => (t.s < 0 ? qneg((t.e as Num).v) : (t.e as Num).v);
    const N = (t: Term): Num => t.e as Num;
    const two = s.a.length === 2;
    const teach = this.sumOnly && depth === 0;
    const a1 = s.a[1];

    /* ひき算をたし算に：(−7)−(−2) → (−7)+(+2) */
    if (teach && two && a1.s < 0 && N(a1).par) {
      const old = N(a1).v,
        first = val(s.a[0]);
      const label = 'ひき算をたし算に',
        desc = `ひく数 $${sMx(old, true)}$ の符号を変えて、たし算にする`;
      this.group(0, label, 'ひき算を、たし算になおす', desc);
      const p0 = N(s.a[0]).par ? `(${this.numIn(N(s.a[0]), false)})` : nMx(first, true);
      a1.s = 1;
      N(a1).v = qneg(old);
      N(a1).plus = true;
      this.emit({ label, desc, why: whyToAdd(first, old), flip: [N(a1).id] });
      const flipP = `(${sMx(qneg(first), true)})`;
      this.ask(
        0,
        choose('たし算になおすと、どれ？', `$${this.bare()}$`, [
          [`$${p0}+(${sMx(old, true)})$`, `＋ に変えるときは、ひく数の符号も変えるよ。$${sMx(old, true)}$ は $${sMx(qneg(old), true)}$ になる`],
          [`$${flipP}+(${sMx(qneg(old), true)})$`, '符号を変えるのは、ひく数だけ。前の数は、そのままだよ'],
          [`$${p0}-(${sMx(qneg(old), true)})$`, 'ひく数の符号を変えたら、− も ＋ に変えるよ'],
        ]),
      );
    } else if (s.a.some((t) => N(t).par) && !(teach && two)) {
      /* かっこをはずして、項をならべる */
      /* その式に出てくる形だけを、説明する（−(−) が無い式で「−(−) は ＋」と言わない） */
      const pats = new Set(s.a.slice(1).flatMap((t) => (N(t).par ? [`${t.s < 0 ? '-' : '+'}${N(t).v.n < 0 ? '-' : '+'}`] : [])));
      const signs = [...pats].map((p) => `$${p[0]}(${p[1]})$ は $${p[0] === p[1] ? '+' : '-'}$`).join('、');
      const label = 'かっこをはずす',
        desc = `たし算のかっこと＋を省いて、項をならべる${signs ? `。${signs} になる` : ''}`;
      this.group(depth, label, 'かっこのない、項をならべた式にする', desc);
      const before: Sum = structuredClone(this.root);
      if (teach && s.a.some((t) => t.s < 0 && N(t).par)) {
        const flips: string[] = [];
        s.a.forEach((t) => {
          if (t.s < 0 && N(t).par) {
            t.s = 1;
            N(t).v = qneg(N(t).v);
            N(t).plus = true;
            flips.push(N(t).id);
          }
        });
        this.emit({ label: 'ひき算をたし算に', desc: 'ひく数の符号を変えて、ぜんぶたし算にする', why: whyToAdd(Q(5), Q(-3)), flip: flips });
      }
      const flips: string[] = [];
      s.a.forEach((t, i) => {
        const n = N(t);
        if (!n.par) return;
        const v = val(t);
        if (t.s < 0 && i > 0) flips.push(n.id);
        t.s = v.n < 0 ? -1 : 1;
        n.v = qabs(v);
        delete n.par;
        delete n.plus;
      });
      this.emit({ label, desc, why: WHY_FLAT, ...(flips.length ? { flip: flips } : {}) });
      if (depth === 0) {
        const alt = (bad: (t: Term, o: Term) => boolean): string => {
          const c = structuredClone(this.root);
          c.a.forEach((t, i) => {
            if (i && bad(t, before.a[i])) t.s = t.s < 0 ? 1 : -1;
          });
          return `$${this.bare(c)}$`;
        };
        const par = (o: Term): boolean => isNum(o.e) && !!o.e.par;
        this.ask(
          0,
          choose('かっこをはずすと、どれ？', `$${this.bare()}$`, [
            [alt((_t, o) => par(o) && o.s < 0 && (o.e as Num).v.n < 0), '$-(-)$ は、反対の反対で ＋ になるよ'],
            [alt((_t, o) => par(o) && o.s > 0 && (o.e as Num).v.n < 0), '$+(-)$ は − になるよ'],
            [alt((_t, o) => par(o) && o.s < 0 && (o.e as Num).v.n >= 0), '$-(+)$ は − になるよ'],
            [alt((_t, o) => par(o)), 'かっこの前の符号と、中の符号を、1つずつ確かめよう'],
          ]),
        );
      }
    }

    /* 0 の項は、たしてもひいても変わらないので、先に消す（0−5 は、0 より 5 小さい数） */
    if (s.a.some((t) => N(t).v.n === 0) && !s.a.some((t) => N(t).par)) {
      const rest = s.a.filter((t) => N(t).v.n !== 0);
      const under = N(s.a[0]).v.n === 0 && rest.length === 1 && rest[0].s < 0;
      const label = '0 の項を消す',
        desc = under ? `0 より $${absMx(N(rest[0]))}$ 小さい数だから、$-${absMx(N(rest[0]))}$` : '0 をたしても、0 をひいても、数は変わらない';
      this.group(depth, label, '0 の項を片づける', desc);
      s.a = rest.length ? rest : [{ ...s.a[0], s: 1 }];
      if (s.a[0].plus) delete s.a[0].plus;
      this.emit({ label, desc, ...(rest.length === 1 ? { why: whyDrop0(val(rest[0]), N(rest[0]).f === 'd') } : {}) });
      if (depth === 0 && rest.length === 1) {
        const n = N(rest[0]),
          sg = rest[0].s < 0;
        this.ask(
          0,
          choose('計算すると、どれ？', `$${this.bare()}$`, [
            [`$${sg ? '' : '-'}${absMx(n)}$`, under ? '0 より小さい数だよ。符号を、もう一度見てみよう' : '0 をたしても、ひいても、もとの数のまま。符号も変わらないよ'],
            ['$0$', '0 を**かける**のとは、ちがうよ。たし算・ひき算だよ'],
          ]),
        );
      }
      if (s.a.length < 2) {
        this.lonely(s, depth);
        return;
      }
    }
    /* 通分 */
    const fr = s.a.filter((t) => N(t).v.d !== 1 && N(t).f === 'f');
    const L = fr.reduce((l, t) => lcm(l, N(t).v.d), 1);
    if (fr.length && s.a.some((t) => N(t).v.d !== L)) {
      if (L > 100_000) throw new UserError('分母が大きくなりすぎます。もう少し小さい分母にしてください');
      const label = '通分する',
        desc = `分母を $${L}$ にそろえる`;
      this.group(depth, label, '分母をそろえる', desc);
      const old = s.a.map((t) => absMx(N(t)));
      s.a.forEach((t) => {
        N(t).den = L;
        delete N(t).raw;
      });
      this.emit({ label, desc, why: WHY_TSUBUN });
      if (depth === 0) {
        const c = structuredClone(this.root);
        let changed = false;
        c.a.forEach((t, i) => {
          const m = /^\[(\d+)\//.exec(old[i]);
          if (m && isNum(t.e) && t.e.v.d !== L) {
            t.e.raw = `[${m[1]}/${L}]`;
            changed = true;
          }
        });
        const w = structuredClone(this.root);
        let whole = false;
        w.a.forEach((t) => {
          if (isNum(t.e) && t.e.v.d === 1 && t.e.v.n > 0) {
            t.e.raw = `[${t.e.v.n}/${L}]`;
            whole = true;
          }
        });
        this.ask(
          0,
          choose('通分すると、どれ？', `$${this.bare()}$`, [
            changed && [`$${this.bare(c)}$`, '分母に数をかけたら、分子にも同じ数をかけるよ'],
            whole && [`$${this.bare(w)}$`, `整数は、分母を ${L} にすると、分子が「整数×${L}」になるよ`],
          ]),
        );
      }
    }

    /* 正の項どうし・負の項どうしをまとめる */
    if (s.a.length > 2) this.gather(s, depth);
    if (s.a.length === 2) this.pair(s, depth);
    this.lonely(s, depth);
  }

  private gather(s: Sum, depth: number): void {
    const N = (t: Term): Num => t.e as Num;
    const pos = s.a.filter((t) => t.s > 0),
      neg = s.a.filter((t) => t.s < 0);
    const same = !pos.length || !neg.length;
    const old = s.a.map((t) => N(t).v);
    const label = same ? '同じ符号の数をまとめる' : '正の項・負の項をまとめる';
    this.group(depth, label, same ? '同じ符号の数を、まとめてたす' : '正の項どうし、負の項どうしをまとめる', same ? 'どれも同じ符号なので、絶対値をたして、その符号をつける' : '正の項は正の項、負の項は負の項で、先にたしておく');
    const sorted = [...pos, ...neg];
    if (!same && sorted.some((t, i) => t !== s.a[i])) {
      s.a = sorted;
      if (s.a[0].plus) delete s.a[0].plus;
      this.emit({ label: '項を入れかえる', desc: '正の項を前に、負の項をうしろに集める。符号もいっしょに動かす', why: WHY_GATHER });
    }
    const absSum = (ts: readonly Term[]): Rat => ts.reduce((a, t) => qadd(a, N(t).v), Q(0));
    const both = [pos, neg].filter((g) => g.length > 1);
    const vP = absSum(pos),
      vN = absSum(neg);
    const L = N(s.a[0]).den;
    const wantFmt = (g: readonly Term[], v: Rat): Fmt => fmtOf(v, g.some((t) => N(t).f === 'd') ? 'd' : 'f');
    for (const g of both) {
      const v = absSum(g),
        sg = g[0].s;
      const src = g.map((t) => N(t).id);
      const n: Num = { k: 'n', id: this.id(), v, f: wantFmt(g, v), ...(L ? { den: L } : {}) };
      const eq = `${sg < 0 ? '-' : ''}${g.map((t) => absMx(N(t))).join(sg < 0 ? '-' : '+')}=${sg < 0 ? '-' : ''}${absMx(n)}`;
      const at = s.a.indexOf(g[0]);
      s.a.splice(at, g.length, { s: sg, e: n, id: this.id() });
      this.emit({
        label: sg < 0 ? '負の項をまとめる' : '正の項をまとめる',
        desc: `$${eq}$`,
        merge: { [n.id]: src },
        why: whySum(sg < 0 ? qneg(N(g[0]).v) : N(g[0]).v, sg < 0 ? qneg(N(g[1]).v) : N(g[1]).v, g.some((t) => N(t).f === 'd')),
      });
    }
    if (depth) return;
    const w = (p: Rat, q: Rat): string => {
      const c = structuredClone(this.root);
      c.a.forEach((t) => {
        const n = t.e as Num;
        n.v = t.s > 0 ? qabs(p) : qabs(q);
        n.f = fmtOf(n.v, n.f);
      });
      return `$${this.bare(c)}$`;
    };
    if (same) {
      const v = s.a.length === 1 ? N(s.a[0]).v : Q(0),
        dec = N(s.a[0]).f === 'd',
        sn = s.a[0].s < 0;
      const alt = qabs(qsub(old[0], old.slice(1).reduce((a, q) => qadd(a, q), Q(0))));
      this.ask(
        0,
        choose('まとめると、どれ？', `$${this.bare()}$`, [
          [`$${sn ? '' : '-'}${nMx(v, dec)}$`, sn ? '負の数どうしの和は、負の数になるよ' : '正の数どうしの和は、正の数になるよ'],
          [`$${sn ? '-' : ''}${nMx(alt, dec)}$`, 'どれも同じ符号だから、絶対値を**たす**よ'],
        ]),
      );
      return;
    }
    const diff = neg.length > 1 ? qabs(qsub(N(neg[0]).v, neg.slice(1).reduce((a, t) => qadd(a, N(t).v), Q(0)))) : null;
    const flipN = ((): string => {
      const c = structuredClone(this.root);
      c.a.forEach((t) => {
        t.s = 1;
      });
      return `$${this.bare(c)}$`;
    })();
    this.ask(
      0,
      choose('正の項・負の項をまとめると、どれ？', `$${this.bare()}$`, [
        diff && diff.n !== 0 && [w(vP, diff), `$${neg.map((t) => '-' + absMx(N(t))).join('')}$ は同じ符号だから、絶対値を**たして** − をつけるよ`],
        [flipN, '負の項をまとめたものは、負の数。− をつけたままにするよ'],
        pos.length > 1 && [w(qabs(qsub(N(pos[0]).v, N(pos[1]).v)), vN), '正の項どうしは、たし算をするよ'],
      ]),
    );
  }

  /** 2つの数の和 */
  private pair(s: Sum, depth: number): void {
    const N = (t: Term): Num => t.e as Num;
    const [t0, t1] = s.a;
    const n0 = N(t0),
      n1 = N(t1);
    const a = t0.s < 0 ? qneg(n0.v) : n0.v,
      b = t1.s < 0 ? qneg(n1.v) : n1.v;
    const v = qadd(a, b);
    const A = absMx(n0),
      B = absMx(n1);
    const x = qabs(a),
      y = qabs(b);
    const dec = n0.f === 'd' || n1.f === 'd';
    const L = n0.den;
    const zero0 = a.n === 0 || b.n === 0;
    const same = a.n >= 0 === b.n >= 0;
    const bigFirst = qnum(x) >= qnum(y);
    const label = zero0 ? '計算する' : same ? '同じ符号の数をたす' : 'ちがう符号の数をたす';
    const sg = zero0 ? '' : same ? (a.n < 0 ? '-' : '') : v.n < 0 ? '-' : '';
    const absE = same ? `${A}+${B}` : bigFirst ? `${A}-${B}` : `${B}-${A}`;
    const desc = zero0
      ? '0 をたしても、もとの数のまま'
      : same
        ? `絶対値の和 $${absE}$ に、共通の符号 ${a.n < 0 ? '−' : '＋'} をつける`
        : v.n === 0
          ? '絶対値が同じで符号がちがう数の和は、0 になる'
          : `絶対値の差 $${absE}$ に、絶対値の大きいほうの符号 ${v.n < 0 ? '−' : '＋'} をつける`;
    this.group(depth, label, 'たし算をして、1つの数にする', desc);
    const id = this.id();
    const ids = [n0.id, n1.id];
    /* −(7−2) の行：符号と、絶対値の計算を分けて見せる。ただの 8−3 や 5+3 では要らない */
    const plain = !n0.par && !n1.par && (same ? a.n > 0 : a.n > 0 && v.n >= 0);
    const show = depth === 0 && !zero0 && !plain && v.n !== 0;
    if (show) {
      s.a = [{ s: 1, e: { k: 'raw', id: this.id(), s: sg ? `#e{-}(${absE})` : `${n0.par || n1.par ? '#a{+}' : ''}(${absE})` }, id: this.id() }];
      this.emit({ label: '符号と絶対値に分ける', desc, why: whySum(a, b, dec), fig: undefined, ...(this.range ? { fig: this.b.figure } : {}) });
    }
    const f: Fmt = fmtOf(v, dec ? 'd' : 'f');
    const red = L && L > 1 && (Math.abs(v.n) * L) / v.d !== Math.abs(v.n);
    const put = (den?: number): Num => {
      const n: Num = { k: 'n', id, v: qabs(v), f, ...(den ? { den } : {}) };
      s.a = [{ s: v.n < 0 ? -1 : 1, e: n, id: this.id() }];
      return n;
    };
    put(red ? L : undefined);
    this.emit({
      label: zero0 ? label : '計算する',
      /* 絶対値だけを計算する行（show）でなければ、答えの符号もつける（「2−7＝5」と書かないように） */
      desc: `$${show ? absE : `${nMx(a, dec)}${b.n < 0 ? '' : '+'}${nMx(b, dec)}`}=${!show && v.n < 0 ? '-' : ''}${absMx(s.a[0].e as Num)}$`,
      ...(show ? {} : { merge: { [id]: ids }, why: zero0 ? undefined : whySum(a, b, dec) }),
      ...(this.range && depth === 0 ? { fig: this.fig2(ids, a, b) } : {}),
    });
    if (red) {
      put();
      this.emit({ label: '約分する', desc: `$${nMx(v)}$ まで約分する`, ...(this.range && depth === 0 ? { fig: this.fig2(ids, a, b) } : {}) });
    }
    if (depth) return;
    const m = (q: Rat): string => `$${nMx(q, dec)}$`;
    const sumAbs = qadd(x, y),
      difAbs = qabs(qsub(x, y));
    this.ask(
      0,
      choose('計算すると、どれ？', m(v), [
        !zero0 && !same && v.n !== 0 && [m(qneg(v)), `絶対値の大きいほうは $${nMx(bigFirst ? a : b, dec)}$。その符号をつけるよ`],
        !zero0 && !same && [m(v.n < 0 ? qneg(sumAbs) : sumAbs), '符号がちがうときは、絶対値の**差**を計算するよ'],
        !zero0 && !same && [m(v.n < 0 ? sumAbs : qneg(sumAbs)), '符号がちがうときは、絶対値の差に、大きいほうの符号をつけるよ'],
        same && [m(qneg(v)), a.n < 0 ? '負の数どうしの和は、負の数になるよ' : '正の数どうしの和は、正の数になるよ'],
        same && [m(a.n < 0 ? qneg(difAbs) : difAbs), '同じ符号のときは、絶対値を**たす**よ'],
        same && a.n < 0 && [m(difAbs), '同じ符号のときは、絶対値をたして、その符号をつけるよ'],
      ]),
    );
  }
  /** 答えが出たときの図：2つの矢印と、着いた所 */
  private fig2(ids: readonly string[], a: Rat, b: Rat): Scene | undefined {
    if (!this.range) return undefined;
    const dec = this.hasDec() || !this.deep;
    return arrowsFig(
      [
        { id: ids[0], v: qnum(a), t: sMx(a, dec) },
        { id: ids[1], v: qnum(b), t: sMx(b, dec) },
      ],
      { ...this.range, rows: this.rows, deep: this.deep, total: nMx(qadd(a, b), dec) },
    );
  }

  /** 残った1つの数を、答えの形にする（かっこ・余分な ＋ をとる、約分する） */
  private lonely(s: Sum, depth: number): void {
    const t = s.a[0];
    if (!isNum(t.e)) return;
    const n = t.e,
      v = t.s < 0 ? qneg(n.v) : n.v;
    if (depth === 0) {
      const cut = rough(n);
      if (!n.par && !cut && !t.plus) return;
      this.group(0, cut ? '約分する' : 'かっこをはずす', '1つの数にする', cut ? 'これ以上約分できない形にする' : '符号とかっこを整理して、1つの数で書く');
      s.a = [{ s: v.n < 0 ? -1 : 1, e: { k: 'n', id: n.id, v: qabs(v), f: n.f }, id: this.id() }];
      this.emit({ label: cut ? '約分する' : 'かっこをはずす', desc: `$${nMx(v, n.f === 'd')}$`, why: cut ? WHY_TSUBUN : WHY_FLAT });
      if (!cut) this.ask(0, choose('かっこをはずすと、どれ？', `$${nMx(v, n.f === 'd')}$`, [[`$${nMx(qneg(v), n.f === 'd')}$`, '− が2つ重なると、反対の反対で ＋ になるよ']]));
      return;
    }
    if (rough(n)) {
      delete n.den;
      delete n.raw;
      this.emit({ label: '約分する', desc: `$${nMx(v)}$ まで約分する` });
    }
    if (n.par && t.s < 0) {
      /* かっこの中が −(−12) だけのとき。ここで1行出さないと、かっこの計算が、行の無いまとまりになる */
      const old = `-(${n.v.n < 0 ? '' : '+'}${nMx(n.v, n.f === 'd')})`;
      s.a = [{ s: v.n < 0 ? -1 : 1, e: { k: 'n', id: n.id, v: qabs(v), f: n.f }, id: this.id() }];
      this.emit({ label: 'かっこをはずす', desc: `$${old}$ は $${nMx(v, n.f === 'd')}$${v.n > 0 ? '（反対の反対は、もとの向き）' : ''}`, why: WHY_FLAT });
    }
  }
}
