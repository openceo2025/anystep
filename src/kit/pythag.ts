/* 三平方の定理の、共通の手。直角三角形の2辺から残りの辺を、1手ずつ求める。画面には依存しない。
 * 三平方の定理の単元のほか、立体の対角線・角錐の高さ・最短の道など、とちゅうで三平方の定理が出てくる所で使う。
 *
 * ■ 2辺から、残りの1辺（わからない辺は v を書かない。どの辺がわからなくてもよい）
 *     const x = pythag(b, {
 *       legs: [{ n: 'BH', v: 3 }, { n: 'AH' }],           // 直角をはさむ2辺。n は辺の名前（記法。'AB'・'x'・'h'）
 *       hyp: { n: 'AB', v: 5 },                           // 斜辺
 *       fold: true,                                       // 2まとまり（当てはめる・長さを求める）。省くと3まとまり（基本の問題）
 *       fig: (st, now) => F({ … }),                       // 手ごとの図（省ける）。st は下の Stage、now はいまの長さの記法
 *     });
 *     x.s   答えの記法（'4'・'3√{5}'・'[5/2]'）      x.v   答えの値（Rad）      lenNum(x)  ふつうの数
 *   行は  AH²+3²=5² → AH²=5²−3² → AH²=25−9 → AH²=16 → AH=√16 → AH=4 。斜辺なら AB²=3²+4² → … 。
 *   √の中の簡単化・分母の有理化は roots.ts にまかせるので、√45 → √(3²×5) → 3√5 も出る。
 *   v は数・Rat・Rad（√をふくむ数。項は1つ）・Len（ほかの pythag の答え）。書き方を決めたいときは s も書く（{ v: q, s: '2.5' }）。
 *   s に小数があれば、答えも小数で書ける形なら小数で書く。
 *
 * ■ 特別な直角三角形（45°45°90° は 1:1:√2、30°60°90° は 1:2:√3）の1辺から、ほかの1辺
 *     const h = special(b, { t: '30', known: { n: 'AB', part: '2', v: 8 }, want: { n: 'AH', part: '√3' }, fig: … });
 *   part は、比のどの数の辺か（45 は '1' と '√2'、30 は '1'・'√3'・'2'）。
 *   行は  8:AH=2:√3 → 2AH=8×√3 → AH=8√3/2 → AH=4√3 。
 *
 * ■ 手を出さず、値だけがほしいとき
 *     hypOf(3, 4) → Len 5      legOf(5, 3) → Len 4      sqOf(v) → 2乗した Rat      rootLen(Q(45)) → Len 3√5
 *     lenOf(v, s?)  数・Rat・Rad → Len      powMx('2√{3}') → '(2√{3})^2'（かっこが要るときだけ付ける）
 *
 * ■ 図と「なぜ？」だけを使う
 *     squaresOn({ … })   直角三角形の3辺の外に正方形がついた図。st 3 で、小さい2つの正方形が（切って）大きい正方形にぴったり入る
 *     fourFig(st)        直角三角形4枚の証明の図（0 1枚、1 正方形にならべる、2 ならべかえる）
 *     whyPyth（定理のわけ）・whyHyp（斜辺の見分け方）・whyMinus（ひき算になるわけ）・whyPlus（正の数だけのわけ）・whySpecial（比のわけ）
 *
 * ■ 色：直角をはさむ2辺は 青（a）と 緑（c）、斜辺は だいだい（b）。図・式・文で同じ。図を作る人も、この色に合わせる。
 *   変えたいときは pens: ['a','c','b']（legs[0]・legs[1]・hyp の順）。
 *
 * ■ できないこと
 *   項が2つ以上ある長さ（4+4√3 など）を2乗すること、2乗の差が 0 以下になる辺（Error を投げる。先に単元の側で断る）。
 *   文字の入った長さ（(8−x)²+4²=x²）は、式を自分で立てて quad.ts で解く。 */
import { Q, qadd, qmul, qsub, type Rat } from '../core/rational.ts';
import { seg, poly, ang, txt, type El, type Scene } from '../figure/scene.ts';
import { rmul, rnum, rMx, rq, rroot, type Rad } from '../math/radical.ts';
import { mWidth, mx, type Pen } from '../math/m.ts';
import { nMx, qnum } from '../math/num.ts';
import { why, type Builder, type Ng, type StepOpt } from './build.ts';
import { ctr, eq } from './line.ts';
import { approx, RootCalc } from './roots.ts';
import type { Quiz, Why } from './theme.ts';
import { chooseVal } from './value.ts';
import type { P2 } from '../figure/geom.ts';

/* ---- 長さ ---- */

/** 長さ。v は値、s は書き方（記法） */
export interface Len {
  v: Rad;
  s: string;
}
export type LenSrc = number | Rat | Rad | Len;
const isLen = (x: LenSrc): x is Len => typeof x === 'object' && 's' in x;
const finite = (q: Rat): boolean => 1000 % q.d === 0;
/** 数・Rat・Rad → 長さ */
export function lenOf(x: LenSrc, s?: string): Len {
  if (isLen(x)) return s ? { v: x.v, s } : x;
  const v: Rad = typeof x === 'number' ? rq(x) : Array.isArray(x) ? (x as Rad) : rq(x as Rat);
  return { v, s: s ?? rMx(v) };
}
/** 長さを、ふつうの数に */
export const lenNum = (x: LenSrc): number => rnum(lenOf(x).v);
/** 2乗した数。項が2つ以上あるときは例外 */
export function sqOf(x: LenSrc): Rat {
  const { v } = lenOf(x);
  if (v.length > 1) throw new Error('項が2つ以上ある長さは、2乗できない');
  return v.length ? qmul(qmul(v[0].c, v[0].c), Q(v[0].n)) : Q(0);
}
/** 2乗すると q になる正の長さ。dec なら、小数で書ける形は小数で書く */
export function rootLen(q: Rat, dec: boolean = false): Len {
  const v = rroot(q.n * q.d, Q(1, q.d));
  const s = v.length === 1 && v[0].n === 1 ? nMx(v[0].c, dec && finite(v[0].c)) : rMx(v);
  return { v, s };
}
export const hypOf = (a: LenSrc, b: LenSrc): Len => rootLen(qadd(sqOf(a), sqOf(b)));
export const legOf = (c: LenSrc, a: LenSrc): Len => rootLen(qsub(sqOf(c), sqOf(a)));
/** 2乗の記法。√や分数のときは、かっこをつける */
export const powMx = (s: string): string => (/^(\d+(\.\d+)?|[A-Za-z′]+)$/.test(s) ? `${s}^2` : `(${s})^2`);
const isRat = (x: Len): boolean => x.v.length === 0 || (x.v.length === 1 && x.v[0].n === 1);

/* ---- 三平方の定理 ---- */

export interface Side {
  /** 辺の名前（記法） */
  n: string;
  /** 長さ。わからない辺には書かない */
  v?: LenSrc;
  /** 長さの書き方（省くと v から決める） */
  s?: string;
}
/** 図をわたすときの場面：set 式を立てた、move 移項した、square 2乗を計算した、sum x² が出た、root √ になった、done 長さが出た */
export type Stage = 'set' | 'move' | 'square' | 'sum' | 'root' | 'done';
export interface PythagOpt {
  legs: readonly [Side, Side];
  hyp: Side;
  /** 手ごとの図。now は、わからない辺の、いまの書き方（'AH'・'√{45}'・'3√{5}'）。null なら前の図のまま */
  fig?: (st: Stage, now: string) => Scene | Pick<StepOpt, 'fig' | 'tween' | 'ms'> | null | undefined;
  /** 2まとまりにする（ほかの問題のとちゅうで使うとき） */
  fold?: boolean;
  /** 「当てはめる」まとまりの、名前・目的・説明 */
  label?: string;
  goal?: string;
  desc?: string;
  /** やってみるの問い（省くと出す） */
  quiz?: boolean;
  pens?: readonly [Pen, Pen, Pen];
  /** 「当てはめる」手のなぜ？（省くと、定理のわけ）。null なら付けない */
  why?: Why | null;
}
const isScene = (x: object): x is Scene => 'els' in x;

/** 直角三角形の2辺から、残りの辺を求める */
export function pythag(b: Builder, o: PythagOpt): Len {
  const [pa, pc, ph] = o.pens ?? ['a', 'c', 'b'];
  const all = [o.legs[0], o.legs[1], o.hyp];
  if (all.filter((s) => s.v === undefined).length !== 1) throw new Error('わからない辺は、ちょうど1つにする');
  const L = all.map((s) => (s.v === undefined ? null : lenOf(s.v, s.s)));
  const dec = L.some((l) => !!l && /\d\.\d/.test(l.s));
  const pens: Pen[] = [pa, pc, ph];
  const iu = L.indexOf(null),
    U = all[iu].n,
    hypo = iu === 2;
  const S = L.map((l) => (l ? sqOf(l) : Q(0)));
  const x2 = hypo ? qadd(S[0], S[1]) : qsub(S[2], S[1 - iu]);
  if (x2.n <= 0) throw new Error('2乗の差が 0 以下。直角三角形にならない');
  const x = rootLen(x2, dec);
  const num = (q: Rat): string => nMx(q, dec && finite(q));
  const c = (i: number, m: string): string => `#${pens[i]}{${m}}`;
  const p2 = (i: number): string => c(i, powMx(L[i]!.s));
  const un = c(iu, U),
    un2 = c(iu, `${powMx(U)}`);
  const F = (st: Stage, now: string): Pick<StepOpt, 'fig' | 'tween' | 'ms'> => {
    const f = o.fig?.(st, now);
    return !f ? {} : isScene(f) ? { fig: f } : f;
  };
  const Q1 = o.quiz !== false;

  /* 1. 当てはめる */
  const know = 1 - iu; /* 斜辺でない辺を求めるときの、もう1つの辺 */
  const set = hypo ? eq(un2, `${p2(0)}+${p2(1)}`) : iu === 0 ? eq(`${un2}&b@pt{+${p2(1)}}`, p2(2)) : eq(`&b@pt{${p2(0)}}+${un2}`, p2(2));
  const M = (s: string): string => `$${s}$`;
  const s0 = L[hypo ? 0 : know]!.s,
    s1 = L[hypo ? 1 : 2]!.s;
  const u2 = powMx(U);
  const setQ = hypo
    ? chooseVal(
        `$${U}$ を求める式は、どれ？`,
        M(`${u2}=${powMx(s0)}+${powMx(s1)}`),
        [
          [M(`${U}=${s0}+${s1}`), '辺の長さを、そのままたしていないかな。2乗した数どうしの関係だよ'],
          lenNum(L[1]!) > lenNum(L[0]!)
            ? [M(`${u2}=${powMx(s1)}-${powMx(s0)}`), `$${U}$ は直角の向かいの辺。どの辺が斜辺かを、図でたしかめよう`]
            : lenNum(L[1]!) < lenNum(L[0]!)
              ? [M(`${u2}=${powMx(s0)}-${powMx(s1)}`), `$${U}$ は直角の向かいの辺。どの辺が斜辺かを、図でたしかめよう`]
              : null,
          [M(`${u2}=(${s0}+${s1})^2`), 'たしてから2乗すると、大きくなりすぎるよ。1つずつ2乗しよう'],
        ],
        '斜辺の2乗＝ほかの2辺の2乗の和',
      )
    : chooseVal(
        `$${U}$ を求める式は、どれ？`,
        M(iu === 0 ? `${u2}+${powMx(s0)}=${powMx(s1)}` : `${powMx(s0)}+${u2}=${powMx(s1)}`),
        [
          [M(`${u2}=${powMx(s0)}+${powMx(s1)}`), `これは $${U}$ が斜辺のときの式。直角の向かいの辺は、どれかな`],
          [M(iu === 0 ? `${U}+${s0}=${s1}` : `${s0}+${U}=${s1}`), '辺の長さそのままではなく、2乗した数どうしの関係だよ'],
          [M(`${powMx(s1)}+${u2}=${powMx(s0)}`), '右辺に来るのは、いちばん長い斜辺の2乗だよ'],
        ],
        '斜辺の2乗だけを、右辺に書く',
      );
  b.add(set, {
    label: o.label ?? '三平方の定理を使う',
    goal: o.goal ?? '三平方の定理に、辺の長さを当てはめる',
    desc: o.desc ?? (hypo ? `直角をはさむ2辺は ${c(0, M(s0))} と ${c(1, M(s1))}。2乗してたすと、斜辺の2乗になる` : `斜辺は ${c(2, M(s1))}。直角をはさむ2辺の2乗をたすと、${c(2, M(powMx(s1)))} になる`),
    ...(o.why === null ? {} : { why: o.why ?? whyPyth({ la: s0, lb: hypo ? s1 : U, lc: hypo ? U : s1 }) }),
    ...(Q1 ? { quiz: setQ } : {}),
    ...F('set', U),
  });

  /* 2. 2乗を計算して、x² を出す */
  const ansNg: (Ng | null)[] = [];
  const root = qnum(x2);
  ansNg.push([M(`${U}=${num(x2)}`), `$${num(x2)}$ は、2乗したほうの数。長さになおそう`]);
  if (hypo) {
    ansNg.push([M(`${U}=${isRat(L[0]!) && isRat(L[1]!) ? num(qadd(L[0]!.v[0].c, L[1]!.v[0].c)) : `${s0}+${s1}`}`), '2辺をそのままたした長さより、斜辺は短くなるよ']);
    const d = qsub(S[1], S[0]);
    if (d.n !== 0) ansNg.push([M(`${U}=${rootLen(d.n < 0 ? qsub(S[0], S[1]) : d, dec).s}`), '斜辺を求めるときは、2乗の和。ひき算ではないよ']);
  } else {
    ansNg.push([M(`${U}=${rootLen(qadd(S[2], S[know]), dec).s}`), `斜辺より長くなってしまうよ。$${powMx(U)}$ は、2乗の差になる`]);
    if (isRat(L[2]!) && isRat(L[know]!)) ansNg.push([M(`${U}=${num(qsub(L[2]!.v[0].c, L[know]!.v[0].c))}`), '辺の長さを、そのままひいていないかな。2乗してからひこう']);
  }
  const half = Q(x2.n, x2.d * 2);
  ansNg.push([M(`${U}=${num(half)}`), '√ は半分にすることではないよ。2乗してその数になる、正の数をさがそう']);
  const ansQ = chooseVal(`$${U}$ の長さは、どれ？`, M(`${U}=${x.s}`), ansNg);

  const g2 = {
    label: hypo ? `${plainName(U)}の2乗を計算する` : `${plainName(U)}の2乗を求める`,
    goal: `$${powMx(U)}$ が、いくつになるかを計算する`,
    desc: `$${powMx(U)}=${num(x2)}$ になる`,
  };
  if (o.fold) b.group({ label: '長さを求める', goal: `$${U}$ の長さを計算する`, desc: `計算すると、$${U}=${x.s}$`, ...(Q1 ? { quiz: ansQ } : {}) });
  else
    b.group({
      ...g2,
      ...(Q1
        ? {
            quiz: chooseVal(`$${powMx(U)}$ は、いくつになる？`, M(num(x2)), [
              hypo ? [M(num(abs(qsub(S[0], S[1])))), '斜辺の2乗は、2つの2乗の「和」だよ'] : [M(num(qadd(S[2], S[know]))), `$${powMx(U)}$ は、斜辺の2乗からひいた残りだよ`],
              dbl(L[hypo ? 0 : 2]!, L[hypo ? 1 : know]!, hypo, num),
              [M(num(qmul(x2, Q(2)))), 'もう一度、2乗を1つずつ計算してみよう'],
            ]),
          }
        : {}),
    });
  if (!hypo)
    b.step(eq(un2, `${p2(2)}&b@pt{-${p2(know)}}`), {
      label: '移項する',
      desc: `${c(know, M(powMx(s0)))} を右辺へ。大きい正方形から、わかっている正方形をひいた残りになる`,
      over: ['pt'],
      why: whyMinus({ known: s0, hyp: s1, x: U }),
      ...F('move', U),
    });
  const sq = (i: number): string => c(i, num(S[i]));
  b.step(eq(un2, hypo ? `${sq(0)}+${sq(1)}` : `${sq(2)}-${sq(know)}`), {
      label: '2乗を計算する',
      desc: [hypo ? 0 : 2, hypo ? 1 : know].map((i) => `$${powMx(L[i]!.s)}=${num(S[i])}$`).join('、'),
      ...F('square', U),
    });
  b.step(eq(un2, num(x2)), { label: hypo ? 'たす' : 'ひく', desc: hypo ? `$${num(S[0])}+${num(S[1])}=${num(x2)}$` : `$${num(S[2])}-${num(S[know])}=${num(x2)}$`, ...F('sum', U) });

  /* 3. 正の平方根 */
  if (!o.fold)
    b.group({
      label: '正の平方根をとる',
      goal: `2乗して $${num(x2)}$ になる、正の数を求める`,
      desc: `$${U}$ は長さなので正の数。$${U}=${x.s}$`,
      ...(Q1 ? { quiz: ansQ } : {}),
    });
  const line = (m: string): ReturnType<typeof eq> => eq(un, m);
  b.step(line(`√{${num(x2)}}`), {
    label: '平方根になおす',
    desc: `$${U}$ は長さだから正の数。2乗して $${num(x2)}$ になる正の数は $√{${num(x2)}}$`,
    why: whyPlus(U, num(x2), x.s),
    ...F('root', `√{${num(x2)}}`),
  });
  if (isRat(x)) {
    b.step(line(x.s), { label: '√をはずす', desc: `$${powMx(x.s)}=${num(x2)}$ だから、$√{${num(x2)}}=${x.s}$`, ...F('done', x.s) });
  } else {
    const r = new RootCalc(b, `√{${nMx(x2)}}`, {
      line,
      fold: true,
      ...(o.fig ? { fig: (now: string): Scene => (F(now === x.s ? 'done' : 'root', now).fig ?? b.figure)! } : {}),
    });
    r.run();
    if (!r.moved) {
      /* √30 のように、もう簡単にならないとき：図だけを「求まった」にする */
      const d = F('done', x.s);
      if (d.fig) b.step(line(x.s), { label: 'これ以上は直せない', desc: `$${nMx(x2)}$ は、2乗の数でわれない。$√{${nMx(x2)}}$ が、いちばん簡単な形（およそ $${approx(Math.sqrt(root))}$）`, ...d });
    }
  }
  return x;
}
const abs = (q: Rat): Rat => (q.n < 0 ? Q(-q.n, q.d) : q);
/** 「2乗」を「2倍」とまちがえた値 */
function dbl(p: Len, q: Len, plus: boolean, num: (q: Rat) => string): Ng | null {
  if (!isRat(p) || !isRat(q)) return null;
  const v = (plus ? qadd : qsub)(qmul(p.v[0].c, Q(2)), qmul(q.v[0].c, Q(2)));
  return v.n > 0 ? [`$${num(v)}$`, '2乗は「2倍」ではなく、同じ数を2回かけること'] : null;
}
/** 手の名前に入れる、辺の名前（ただの文字） */
const plainName = (n: string): string => n.replace(/[^A-Za-z′]/g, '');

/* ---- 特別な直角三角形 ---- */

export type Part = '1' | '√2' | '√3' | '2';
export interface SpecialOpt {
  /** '45' は 45°・45°・90°、'30' は 30°・60°・90° */
  t: '45' | '30';
  known: { n: string; part: Part; v: LenSrc; s?: string };
  want: { n: string; part: Part };
  fig?: (st: 'set' | 'mid' | 'done', now: string) => Scene | null | undefined;
  label?: string;
  goal?: string;
  desc?: string;
  quiz?: boolean;
  why?: Why | null;
}
const partMx = (p: Part): string => (p === '√2' ? '√{2}' : p === '√3' ? '√{3}' : p);
const partRad = (p: Part): Rad => (p === '√2' ? rroot(2) : p === '√3' ? rroot(3) : rq(Number(p)));
/** 辺の色：45°は 等しい2辺 青・斜辺 だいだい、30°は いちばん短い辺 青・√3 の辺 緑・斜辺 だいだい */
export const partPen = (t: '45' | '30', p: Part): Pen => (p === '√3' ? 'c' : p === '1' ? 'a' : t === '45' ? 'b' : 'b');
const invRad = (p: Part): Rad => (p === '√2' ? rroot(2, Q(1, 2)) : p === '√3' ? rroot(3, Q(1, 3)) : rq(Q(1, Number(p))));

/** 特別な直角三角形の1辺から、ほかの1辺を求める（2まとまり：比を書く・計算する） */
export function special(b: Builder, o: SpecialOpt): Len {
  const K = lenOf(o.known.v, o.known.s),
    k = o.known.part,
    w = o.want.part,
    W = o.want.n;
  const v = rmul(rmul(K.v, partRad(w)), invRad(k));
  const ans = lenOf(v);
  const pk = partPen(o.t, k),
    pw = k === w ? 'c' : partPen(o.t, w);
  const F = (st: 'set' | 'mid' | 'done', now: string): { fig?: Scene } => {
    const f = o.fig?.(st, now);
    return f ? { fig: f } : {};
  };
  const ratio = o.t === '45' ? '1:1:√{2}' : '1:√{3}:2';
  const M = (s: string): string => `$${s}$`;
  if (k === w) {
    b.add(eq(`#c{${W}}`, `#a{${K.s}}`), {
      label: o.label ?? '等しい辺を使う',
      goal: o.goal ?? `$${W}$ の長さを求める`,
      desc: o.desc ?? `$45°$・$45°$・$90°$ の三角形は、直角をはさむ2辺が等しい`,
      why: o.why === undefined ? whySpecial('45') : (o.why ?? undefined),
      ...F('done', K.s),
    });
    return lenOf(v, K.s);
  }
  const parts: Part[] = o.t === '45' ? ['1', '√2'] : ['1', '√3', '2'];
  const others = parts.filter((p) => p !== w && p !== k);
  const rat = (x: Part, y: Part): string => M(`${o.known.n}:${W}=${partMx(x)}:${partMx(y)}`);
  b.add(eq(`#${pk}{${K.s}}:#${pw}{${W}}`, `#${pk}{${partMx(k)}}:#${pw}{${partMx(w)}}`), {
    label: o.label ?? '3辺の比を使う',
    goal: o.goal ?? '特別な直角三角形の、3辺の比に当てはめる',
    desc: o.desc ?? `角が $${o.t === '45' ? '45°' : '30°'}$・$${o.t === '45' ? '45°' : '60°'}$・$90°$ なので、3辺の比は $${ratio}$`,
    ...(o.why === null ? {} : { why: o.why ?? whySpecial(o.t) }),
    ...(o.quiz === false
      ? {}
      : {
          quiz: chooseVal(
            `$${o.known.n}:${W}$ は、どの比になる？`,
            rat(k, w),
            [
              [rat(w, k), '比の順番が逆だよ。長いほうの辺が、大きい数になる'],
              ...others.map((p): Ng => [rat(k, p), o.t === '45' ? '$45°$ の三角形の比を、もう一度思い出そう' : `$${W}$ は、どの角の向かいの辺かな。$√{3}$ と $2$ では、$2$ のほうが大きい`]),
              ...others.map((p): Ng => [rat(p, w), `$${o.known.n}$ は、どの角の向かいの辺かな。いちばん長いのが斜辺だよ`]),
              o.t === '45' ? [rat(k === '√2' ? '2' : k, w === '√2' ? '2' : w), '$1:2$ は、$30°$・$60°$ の三角形に出てくる比だよ'] : [rat(k === '2' ? '√2' : k, w === '2' ? '√2' : w), '$√{2}$ が出てくるのは、$45°$ の三角形だよ'],
            ],
            'いちばん長い辺が斜辺。角と辺を、向かいどうしで見る',
          ),
        }),
    ...F('set', W),
  });
  const cW = `#${pw}{${W}}`;
  const right = w === '1' ? K.s : `${K.s}×${partMx(w)}`;
  const wrong: Ng[] = [];
  const flip = lenOf(rmul(rmul(K.v, partRad(k)), invRad(w)));
  wrong.push([M(`${W}=${flip.s}`), `$${o.known.n}$ と $${W}$ の、どちらが長いかな。図と見くらべよう`]);
  for (const p of others) wrong.push([M(`${W}=${lenOf(rmul(rmul(K.v, partRad(p)), invRad(k))).s}`), '$√{3}$ と $2$ を、とりちがえていないかな']);
  if (o.t === '45') wrong.push([M(`${W}=${lenOf(rmul(rmul(K.v, w === '√2' ? rq(2) : rq(1)), k === '√2' ? rq(Q(1, 2)) : rq(1))).s}`), '$√{2}$ は $2$ ではないよ。およそ $1.41$']);
  wrong.push([M(`${W}=${lenOf(rmul(K.v, rmul(partRad(w), partRad(w)))).s}`), '比の数を、もう一度見てみよう']);
  b.group({
    label: '比の式を計算する',
    goal: `$${W}$ の長さを求める`,
    desc: `比の外側どうし・内側どうしの積は等しい。$${W}=${ans.s}$`,
    ...(o.quiz === false ? {} : { quiz: chooseVal(`$${W}$ の長さは、どれ？`, M(`${W}=${ans.s}`), wrong) }),
  });
  if (k !== '1')
    b.step(eq(k === '2' ? `2${cW}` : `√{${k === '√2' ? 2 : 3}}${cW}`, right), {
      label: '比の積を等しくする',
      desc: `外側の積 $${K.s}×${partMx(w)}$ と、内側の積 $${W}×${partMx(k)}$ が等しい`,
      ...F('mid', W),
    });
  const src = k === '1' ? right : /^\[/.test(K.s) ? `${right}÷${partMx(k)}` : `[${right}/${partMx(k)}]`;
  const r = new RootCalc(b, src, { line: (m) => eq(cW, m), fold: true, ...(o.fig ? { fig: (now: string): Scene => (F(now === ans.s ? 'done' : 'mid', now === ans.s ? now : W).fig ?? b.figure)! } : {}) });
  b.step(r.line(true), {
    label: k === '1' ? '比の積を等しくする' : `${W}＝の形にする`.replace(/[^A-Za-z′＝のをにする形]/g, ''),
    desc: k === '1' ? `内側の積 $${W}×1$ と、外側の積 $${K.s}×${partMx(w)}$ が等しい` : `両辺を $${partMx(k)}$ でわる`,
    ...(ans.s === src ? F('done', ans.s) : F('mid', W)),
  });
  r.run();
  return ans;
}

/* ---- 図：3辺の上の正方形 ---- */

export interface SquaresOpt {
  /** 直角をはさむ2辺の長さ（形を決める数。極端に細いときは、見やすい形にとめる） */
  a: number;
  b: number;
  /** 0 三角形だけ、1 正方形がつく、2 切る線を入れる、3 小さい2つが、大きい正方形に入る */
  st: 0 | 1 | 2 | 3;
  /** 辺につける文字（a・b・斜辺）。st 0 のときだけ見える */
  sides?: readonly [string, string, string];
  /** 正方形のまん中の文字（a の上・b の上・斜辺の上） */
  areas?: readonly [string, string, string];
  /** 目立たせる辺（'a' 'b' 'c'） */
  hot?: string;
  /** 色をつけない（斜辺がどれかを、まだ聞いていないとき） */
  plain?: boolean;
  h?: number;
  alt: string;
}
/** 直角三角形の3辺の外に、正方形がついた図。色は a 青・b 緑・斜辺 だいだい。
 *  切って動かすしかたは、ペリガルの方法（長いほうの正方形を、まん中を通る2本の線で4つに切る。どれも、ずらすだけで入る） */
export function squaresOn(o: SquaresOpt): Scene {
  const flip = o.a > o.b;
  const lo = Math.max(Math.min(o.a, o.b), 0.5 * Math.max(o.a, o.b)),
    hi = Math.max(o.a, o.b);
  const h = o.h ?? (o.st ? 236 : 190);
  const k = o.st ? Math.min((h - 16) / (lo + 2 * hi), 330 / (2 * lo + hi)) : Math.min((h - 62) / lo, 215 / hi);
  const ox = o.st ? (343 - k * (2 * lo + hi)) / 2 + k * lo : (343 - k * hi) / 2,
    oy = o.st ? 8 + k * hi : 34;
  const T = (p: P2): P2 => [ox + k * p[0], oy + k * p[1]];
  const s = lo,
    l = hi;
  const pS: Pen = o.plain ? 'k' : flip ? 'c' : 'a',
    pL: Pen = o.plain ? 'k' : flip ? 'a' : 'c',
    pH: Pen = o.plain ? 'k' : 'b';
  const iS = flip ? 1 : 0,
    iL = 1 - iS;
  const A: P2 = [0, s],
    B: P2 = [l, 0],
    C: P2 = [0, 0];
  const els: El[] = [];
  const m: P2 = [l / 2, -l / 2];
  const at3 = (q: P2, v: P2): P2 => (o.st === 3 ? [q[0] + v[0], q[1] + v[1]] : q);
  const pc = (id: string, ps: readonly P2[], v: P2, pen: Pen, line: boolean): void => {
    els.push(poly(id, ps.map((p) => T(at3(p, v))), { pen, fill: 0.3, line, w: 1.6, enter: 'fade' }));
  };
  if (o.st) {
    /* 斜辺の正方形 */
    els.push(poly('sqh', [T(A), T(B), T([l + s, l]), T([s, l + s])], { pen: 'b', fill: o.st === 3 ? 0.06 : 0.2, w: 2.2, enter: 'fade' }));
    /* もとの場所のわく（動いたあとも、うすく残す） */
    if (o.st === 3) {
      els.push(poly('sqs0', [T(C), T(A), T([-s, s]), T([-s, 0])], { pen: pS, w: 1.4, dash: true, o: 0.5, enter: 'fade' }));
      els.push(poly('sql0', [T(C), T(B), T([l, -l]), T([0, -l])], { pen: pL, w: 1.4, dash: true, o: 0.5, enter: 'fade' }));
    }
    pc('sqs', [C, A, [-s, s], [-s, 0]], [l / 2 + s, l / 2], pS, true);
    if (o.st === 1) els.push(poly('sql', [T(C), T(B), T([l, -l]), T([0, -l])], { pen: pL, fill: 0.3, w: 1.6, enter: 'fade' }));
    else {
      const n: P2 = [(l + s) / 2, 0],
        w: P2 = [0, (s - l) / 2],
        e: P2 = [l, -(l + s) / 2],
        z: P2 = [(l - s) / 2, -l];
      const to = (c: P2): P2 => [c[0] - m[0], c[1] - m[1]];
      pc('p1', [C, n, m, w], to(B), pL, true);
      pc('p2', [n, B, e, m], to(A), pL, true);
      pc('p3', [e, [l, -l], z, m], to([s, l + s]), pL, true);
      pc('p4', [z, [0, -l], w, m], to([l + s, l]), pL, true);
    }
  }
  els.push(poly('tri', [T(C), T(B), T(A)], { fill: 0.06, line: false, enter: 'none' }));
  els.push(ang('rt', T(B), T(C), T(A), { right: true, r: 11, w: 1.8, enter: 'none' }));
  const hot = (c: string): { hot?: boolean; w: number } => (o.hot?.includes(c) ? { hot: true, w: 4.5 } : { w: 3.2 });
  els.push(seg('sS', T(C), T(A), { pen: pS, ...hot(flip ? 'b' : 'a'), enter: 'none' }), seg('sL', T(C), T(B), { pen: pL, ...hot(flip ? 'a' : 'b'), enter: 'none' }), seg('sH', T(A), T(B), { pen: pH, ...hot('c'), enter: 'none' }));
  if (o.st === 0 && o.sides) {
    const wd = (v: string): number => (mWidth(mx(v)) * 17) / 2;
    const v0 = o.sides[iS],
      v1 = o.sides[iL],
      v2 = o.sides[2];
    const n: P2 = [s / Math.hypot(s, l), l / Math.hypot(s, l)];
    const mh = T([l / 2, s / 2]),
      d = 10 + n[0] * wd(v2) + n[1] * 9;
    if (v0) els.push(txt('tS', T([0, s / 2]), v0, { pen: pS, dx: -9 - wd(v0), size: 17, bold: true }));
    if (v1) els.push(txt('tL', T([l / 2, 0]), v1, { pen: pL, dy: /\[/.test(v1) ? 23 : 17, size: 17, bold: true }));
    if (v2) els.push(txt('tH', [mh[0] + n[0] * d, mh[1] + n[1] * d], v2, { pen: pH, size: 17, bold: true }));
  }
  if (o.st && o.areas) {
    const put = (id: string, p: P2, v: string, pen: Pen, side: number): void => {
      if (!v) return;
      const w = mWidth(mx(v));
      els.push(txt(id, T(p), v, { pen, size: Math.min(18, Math.max(11.5, (side * k * 0.94) / w)), bold: true, ...(o.st >= 2 ? { box: true } : {}) }));
    };
    put('tS', [-s / 2, s / 2], o.areas[iS], pS, s);
    put('tL', [l / 2, -l / 2], o.areas[iL], pL, l);
    put('tH', [(l + s) / 2, (l + s) / 2], o.areas[2], 'b', Math.hypot(l, s));
  }
  return { view: { x0: 0, y0: 0, x1: 343, y1: h }, pad: [0, 0, 0, 0], h, alt: o.alt, els };
}

/* ---- 図：4枚の直角三角形 ---- */

/** 直角三角形4枚の証明の図。0 1枚だけ、1 正方形にならべる（中に、斜辺を1辺とする正方形ができる）、2 ならべかえる（a² と b² の正方形ができる） */
export function fourFig(st: 0 | 1 | 2, o: { h?: number; names?: readonly [string, string, string]; hot?: boolean } = {}): Scene {
  const [na, nb, nc] = o.names ?? ['a', 'b', 'c'];
  const h = o.h ?? 226,
    S = h - 40,
    a = S * 0.36,
    b = S - a;
  const x0 = (343 - S) / 2,
    y0 = 18;
  const T = (p: P2): P2 => [x0 + p[0], y0 + p[1]];
  const tri = (id: string, ps: readonly P2[], v: P2): El => poly(id, ps.map((p) => T(st === 2 ? [p[0] + v[0], p[1] + v[1]] : p)), { pen: 'd', fill: 0.22, w: 1.8, enter: 'fade' });
  const els: El[] = [];
  const t1 = tri('t1', [[0, 0], [a, 0], [0, b]], [b, a]);
  const lab = (id: string, p: P2, v: string, pen: Pen, size: number = 16): El => txt(id, T(p), v, { pen, size, bold: true });
  if (st === 0) {
    els.push(t1, ang('rt', T([a, 0]), T([0, 0]), T([0, b]), { right: true, r: 10, w: 1.8, enter: 'none' }));
    els.push(lab('la', [a / 2, -10], na, 'a'), lab('lb', [-11, b / 2], nb, 'c'), lab('lc', [a / 2 + 13, b / 2 + 8], nc, 'b'));
    return { view: { x0: 0, y0: 0, x1: 343, y1: h }, pad: [0, 0, 0, 0], h, alt: `直角をはさむ2辺が ${na} と ${nb}、斜辺が ${nc} の直角三角形`, els };
  }
  els.push(poly('out', [T([0, 0]), T([S, 0]), T([S, S]), T([0, S])], { w: 2.4, enter: 'fade' }));
  if (st === 1) els.push(poly('in', [T([a, 0]), T([S, a]), T([b, S]), T([0, b])], { pen: 'b', fill: 0.22, w: 2.4, enter: 'fade', ...(o.hot ? { hot: true } : {}) }));
  else {
    els.push(poly('qa', [T([b, 0]), T([S, 0]), T([S, a]), T([b, a])], { pen: 'a', fill: 0.28, w: 2.2, enter: 'fade', ...(o.hot ? { hot: true } : {}) }));
    els.push(poly('qb', [T([0, a]), T([b, a]), T([b, S]), T([0, S])], { pen: 'c', fill: 0.28, w: 2.2, enter: 'fade', ...(o.hot ? { hot: true } : {}) }));
  }
  els.push(t1, tri('t2', [[S, 0], [S, a], [a, 0]], [-a, 0]), tri('t3', [[S, S], [b, S], [S, a]], [0, 0]), tri('t4', [[0, S], [0, b], [b, S]], [0, -b]));
  if (st === 1) {
    els.push(lab('la', [a / 2, -10], na, 'a'), lab('lb', [a + b / 2, -10], nb, 'c'), lab('la2', [S + 11, a / 2], na, 'a'), lab('lb2', [S + 11, a + b / 2], nb, 'c'));
    els.push(lab('qc', [S / 2, S / 2], `${nc}^2`, 'b', 20));
  } else {
    els.push(lab('la', [b + a / 2, -10], na, 'a'), lab('lb', [b / 2, -10], nb, 'c'), lab('la2', [S + 11, a / 2], na, 'a'), lab('lb2', [S + 11, a + b / 2], nb, 'c'));
    els.push(lab('ta', [b + a / 2, a / 2], `${na}^2`, 'a', 18), lab('tb', [b / 2, a + b / 2], `${nb}^2`, 'c', 20));
  }
  return {
    view: { x0: 0, y0: 0, x1: 343, y1: h },
    pad: [0, 0, 0, 0],
    h,
    els,
    alt: st === 1 ? `1辺が ${na}＋${nb} の正方形の四すみに直角三角形が4枚あり、中に1辺 ${nc} の正方形ができている図` : `同じ大きさの正方形の中で4枚の直角三角形をならべかえ、1辺 ${na} の正方形と1辺 ${nb} の正方形ができている図`,
  };
}

/* ---- なぜ？ ---- */

const letter = (s: string): boolean => /^[A-Za-z′]+$/.test(s);
/** 三平方の定理のわけ（4枚の三角形をならべかえる）。la・lb・lc は、その問題の辺（直角をはさむ2辺・斜辺） */
export function whyPyth(o?: { la: string; lb: string; lc: string }): Why {
  return why(
    'なぜ、2乗の和が等しくなるの？',
    '同じ直角三角形4枚をならべかえると、すきまの面積は変わらない。だから $#b{c^2}=#a{a^2}+#c{b^2}$ になる。',
    [
      { play: [fourFig(0), fourFig(1), fourFig(2)], note: '4枚の置き方を変えただけ。すきまは、#b{大きい正方形1つ}から、#a{小}と#c{中}の正方形2つに変わる', ms: 1500 },
      ...(o ? [{ lines: ctr(`#a{${powMx(o.la)}}+#c{${powMx(o.lb)}}=#b{${powMx(o.lc)}}`), note: 'この問題では、こうなる' }] : []),
    ],
    'たすのは、辺の長さではなく、**2乗した数**（正方形の面積）。',
  );
}
/** 斜辺の見分け方 */
export function whyHyp(sides: readonly [string, string, string], shape: readonly [number, number] = [3, 4]): Why {
  const f = (hot: string): Scene => squaresOn({ a: shape[0], b: shape[1], st: 0, sides, hot, h: 170, alt: hot === 'c' ? '直角の向かいの辺が光っている直角三角形' : '直角をはさむ2辺が光っている直角三角形' });
  return why(
    'どれが斜辺か、どうやって見分けるの？',
    '**直角の向かい**にある辺が斜辺。直角の印から、いちばんはなれている。',
    [{ play: [f('ab'), f('c')], note: '直角の印に**さわっている**2本が、直角をはさむ辺。さわっていない1本が#b{斜辺}', ms: 1300 }, { text: '三角形では、大きい角の向かいの辺ほど長い。直角三角形で、いちばん大きい角は $90°$。だから、斜辺がいちばん長い。' }],
    '図の向きが変わっても、下や、ななめの辺が斜辺とはかぎらない。直角の印をさがそう。',
  );
}
/** 斜辺でない辺を求めるとき、ひき算になるわけ */
export function whyMinus(o: { known: string; hyp: string; x: string }): Why {
  const f = (st: 1 | 3, areas: readonly [string, string, string], alt: string): Scene => squaresOn({ a: 3, b: 4, st, areas, alt, h: 214 });
  const k2 = powMx(o.known),
    h2 = powMx(o.hyp);
  return why(
    'なぜ、ひき算になるの？',
    '#b{斜辺の正方形}は、ほかの2つの正方形を合わせた大きさ。1つをとりのぞくと、残りの1つになる。',
    [
      { play: [f(3, ['', '', h2], '斜辺の上の正方形に、ほかの2つの正方形がぴったり入っている図'), f(1, [k2, powMx(o.x), h2], '3つの正方形が、それぞれの辺の外についている図')], note: `$${h2}$ から $${k2}$ をとると、残りが $${powMx(o.x)}$（図の形は、見本）`, ms: 1500 },
      { lines: ctr(`#c{${powMx(o.x)}}=#b{${h2}}-#a{${k2}}`) },
    ],
    '斜辺でない辺を求めるのに2乗をたすと、斜辺より長くなってしまう。',
  );
}
/** 長さなので、正の平方根だけを使うわけ */
export function whyPlus(x: string, n: string, s: string): Why {
  return why(
    'なぜ、正の数だけなの？',
    `2乗して $${n}$ になる数は、正と負の2つある。でも $${x}$ は**辺の長さ**なので、正のほうだけを使う。`,
    [{ lines: ctr(`${powMx(x)}=${n}`) }, { lines: letter(x) ? ctr(`${x}=±√{${n}}`) : ctr(`±√{${n}}`), note: `負の数の長さは無いから、$${x}=${s === `√{${n}}` ? s : `√{${n}}=${s}`}$` }],
    `$${n}$ のままでは「2乗した数」。√ をつけて、長さにもどすのをわすれないで。`,
  );
}
const paper = (els: El[], h: number, alt: string): Scene => ({ view: { x0: 0, y0: 0, x1: 343, y1: h }, pad: [0, 0, 0, 0], h, alt, els });
/** 特別な直角三角形の比のわけ。45 は正方形の半分、30 は正三角形の半分 */
export function whySpecial(t: '45' | '30'): Why {
  if (t === '45') {
    const s = 116,
      x = 114,
      y = 28;
    const [P, R, U, V]: P2[] = [[x, y], [x + s, y], [x + s, y + s], [x, y + s]];
    const f = (cut: boolean): Scene =>
      paper(
        [
          poly('sq', [P, R, U, V], { w: 2, o: cut ? 0.35 : 1, enter: 'fade' }),
          ...(cut ? [poly('half', [P, R, U], { pen: 'b', fill: 0.16, line: false, enter: 'fade' }), seg('d', P, U, { pen: 'b', w: 3 }), txt('td', [x + s / 2 - 12, y + s / 2 + 12], '√{2}', { pen: 'b', bold: true, size: 17 })] : []),
          seg('s1', P, R, { pen: 'a', w: 3, enter: 'none' }),
          seg('s2', R, U, { pen: 'a', w: 3, enter: 'none' }),
          ang('r', P, R, U, { right: true, r: 11, enter: 'none' }),
          txt('t1', [x + s / 2, y - 14], '1', { pen: 'a', bold: true, size: 17 }),
          txt('t2', [x + s + 13, y + s / 2], '1', { pen: 'a', bold: true, size: 17 }),
          ...(cut ? [txt('a1', [x + 34, y + 13], '45°', { size: 13 })] : []),
        ],
        168,
        cut ? '1辺1の正方形を対角線で半分に切った、45度の直角三角形。斜辺は √2' : '1辺1の正方形',
      );
    return why('なぜ、1：1：√2 になるの？', '$45°$・$45°$・$90°$ の三角形は、**正方形を対角線で半分**にした形。', [{ play: [f(false), f(true)], note: '1辺 1 の正方形を、対角線で切る', ms: 1200 }, { lines: ctr('#b{x^2}=#a{1^2}+#a{1^2}=2'), note: 'だから、斜辺は $√{2}$。大きさが変わっても、形が同じ（相似）なので、比は同じ' }], '$√{2}$ は $2$ ではなく、およそ $1.41$。斜辺がいちばん長い。');
  }
  const s = 132,
    H = (s * Math.sqrt(3)) / 2,
    x = 106,
    y = 28;
  const [B, C, A, M]: P2[] = [[x, y], [x + s, y], [x + s / 2, y + H], [x + s / 2, y]];
  const f = (st: 0 | 1): Scene =>
    paper(
      [
        poly('tr', [A, B, C], { w: 2, o: st ? 0.35 : 1, enter: 'fade' }),
        ...(st
          ? [poly('half', [A, B, M], { pen: 'b', fill: 0.16, line: false, enter: 'fade' }), seg('h', A, M, { pen: 'c', w: 3 }), seg('ab', A, B, { pen: 'b', w: 3, enter: 'fade' }), seg('bm', B, M, { pen: 'a', w: 3, enter: 'fade' }), ang('r', A, M, B, { right: true, r: 10 }), txt('th', [x + s / 2 + 17, y + H * 0.42], '√{3}', { pen: 'c', bold: true, size: 17 }), txt('tb', [x + s / 4, y - 14], '1', { pen: 'a', bold: true, size: 17 }), txt('a2', [x + s / 2 - 10, y + H - 40], '30°', { size: 12 })]
          : [txt('tb', [x + s / 2, y - 14], '2', { bold: true, size: 17 })]),
        txt('ta', [x + s / 4 - 15, y + H / 2 + 8], '2', { pen: st ? 'b' : 'k', bold: true, size: 17 }),
        txt('a1', [x + 25, y + 11], '60°', { size: 12 }),
      ],
      176,
      st ? '1辺2の正三角形を、高さで半分に切った直角三角形。辺は1と√3と2' : '1辺2の正三角形',
    );
  return why('なぜ、1：2：√3 になるの？', '$30°$・$60°$・$90°$ の三角形は、**正三角形を半分**にした形。いちばん短い辺は、斜辺のちょうど半分。', [{ play: [f(0), f(1)], note: '1辺 2 の正三角形を、高さで半分に切る。底辺は 1', ms: 1200 }, { lines: ctr('#c{x^2}=#b{2^2}-#a{1^2}=3'), note: 'だから、高さは $√{3}$（およそ $1.73$）' }], 'いちばん長い斜辺が $2$。$√{3}$ は、$60°$ の角の向かいの辺。');
}
export type { Quiz };
