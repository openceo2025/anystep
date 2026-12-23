/* 連立方程式（文字が2つの一次式が2つ）を、1手ずつ解く共通の手。画面には依存しない。
 * 連立方程式の単元のほか、文章題・直線の交点・座標と図形・放物線と直線など、「途中で連立方程式を解く」単元で使う。
 *
 * ---- 使い方 ----
 *
 *   const S = new Simul('3x+2y=16', 'x+2y=8');          // 文字は x と y。式の番号は ① ②
 *   b.start(S.lines(), { … });                           // はじめの2行は、使う単元が出す
 *   const r = S.solve(b);                                // 解く手をぜんぶ足す → { x: 4, y: 2 }（1組に決まらなければ null）
 *   return b.done({ answer: S.answer(), check: S.check() });   // '$x=4$、$y=2$'、もとの式に入れて確かめる文
 *
 *   文章題などで「連立方程式を解く」を1まとまりにする（「ふつう」では1行、「こまかく」では1手ずつ）
 *     b.add(S.lines(), { label: '式を2つつくる', … });
 *     const r = S.solve(b, { fold: true });              // まとまりの名前は「連立方程式を解く」
 *     const r = S.solve(b, { fold: '交点を求める', goal: '2つの式を連立方程式として解く' });
 *     fold のまとまりには「なぜ？」と、「解はどれ？」の問いが1つ入る。さいごの行は、中かっこでまとめた答えの組（S.pair()）。
 *
 *   文字を変える・式の番号を変える
 *     new Simul('2a+3b=8', '3a-2b=-1', { vars: ['a', 'b'] })
 *     new Simul('…', '…', { tags: ['③', '④'] })
 *   式は「左辺=右辺」の文字列のほか、[左辺, 右辺] でもよい（どちらも、文字列か algebra.ts の Item[]）
 *     new Simul(['120x+80y', '1000'], ['x+y', '10'])
 *
 *   解き方をえらぶ
 *     S.solve(b, { method: 'add' })   加減法      { method: 'sub' }  代入法      省くと、おまかせ
 *     S.solve(b, { method: 'add', kill: 'x' })   x のほうを消す
 *     S.how()                          おまかせのとき、どちらになるか（'add' / 'sub'）
 *
 *   図をいっしょに動かす（省くと、前の図のまま）
 *     S.solve(b, { fig: (v) => ({ fig: …, tween: …, ms: … }) })   手ごとに、いまの様子（SimulView）を渡して呼ぶ
 *     手の途中（mid の状態）でも呼ぶ。項の id は式の札と同じなので、「どの項が動いたか」を図にうつせる。
 *
 *   式がまだ文字でふくらんでいるときは、計算の前の形をそのまま渡してよい（S.std に ax+by=c の a・b・c が入る）。
 *
 * ---- できること ----
 *   ・かっこ・分数・小数・左右の両方に文字がある式も、はじめに ax+by=c の形に整えてから解く。
 *     小数は 10倍・100倍、分数は分母の最小公倍数。係数が大きくて公約数があれば、両辺をわって小さくする。
 *   ・おまかせ：y＝… や x＝… の形（2y＝4x−1 のように、まとめて入れられる形も）があれば代入法。
 *     なければ加減法で、かける数が小さくてすむ文字を消す。係数の符号を見て、たすか・ひくかを決める。
 *   ・ひき算は「下の式の符号を、右辺もふくめて全部変えて、たす」と見せる。
 *     残る文字の係数が正になるように、①−② と ②−① のどちらにするかを決める（−2x＝−8 より 2x＝8 のほうが、まちがえにくい）。
 *   ・求めた値は、もとの式のうち計算しやすいほうに入れる（代入法なら、y＝… の形の式）。
 *   ・片方の式に文字が1つしか無いとき（x＝3 など）は、それを先に解いて、もう一方に入れる。
 *   ・解が1組に決まらないとき（S.kind が 'none' か 'many'）は、0＝5 や 0＝0 になるところまで見せて、null を返す。
 *     グラフの図は S.graph()（交わる・平行・重なるの、どれでも）。
 *   ・手ごとの「なぜ？」と、やってみるの問い（fold のときは「解はどれ？」の1つだけ）がつく。quiz: false で問いを出さない。
 *   ・x・y を求める1文字の方程式は、algebra.ts の LinEq の手をそのまま使う。
 *     y＝12/11−1 のように、もう「文字＝数の計算」の形になったときは、両辺を何倍かせずに、通分してそのまま計算する。
 *   ・動き：代入するときは、もとの式の「2x−1」の写しが、入れる場所まで飛んでいく。値を入れるときも同じ。
 *     2行やたての計算から1つの式に変わる所では、計算する前に、その式を1行だけで一度見せる（at が 'only' の、途中だけの状態）。
 *     いきなり計算した形に変えると、消える行と動く項が重なって、何が起きたか分からないため。fold のときは、この途中の状態は出さない。
 *
 * ---- できないこと ----
 *   ・次の式は、new のときに UserError（やさしい文）になる。
 *       「左辺＝右辺」の形でない／x² や xy がある／ほかの文字がある／整理すると x も y も消える（2x+y=2x+y など）／
 *       どちらの式にも同じ文字が無い（x=3 と 2x=6 など。もう1つの文字が決めようがない）
 *   ・文字が3つ以上の連立方程式。
 *   ・1/x のある式。使う単元で 1/x＝X とおいてから渡す。大文字は文字列では書けないので、Item[] で渡す（斜体の X になる）。
 *       const X = (n) => term1(Q(n), { '\\X': 1 }),  Y = (n) => term1(Q(n), { '\\Y': 1 });
 *       new Simul([[X(1), Y(1)], [term1(5)]], [[X(1), Y(-1)], [term1(1)]], { vars: ['\\X', '\\Y'] })
 *   ・かっこの中のかっこを1つずつはずすこと（いっぺんに計算した形で読む）。
 *   ・出題。きれいな解になる数は、使う単元で決める。
 *   ・はじめの2行（S.lines()）と、手ごとの図は出さない。使う単元が出す。
 *
 * 札の色は、vars をアルファベット順にならべた1つめが青、2つめが緑、数がだいだい（algebra.ts の lookOf と同じ）。
 * ほかに書き出しているもの：plugMx（値を入れた式の記法 3×4+2×(−1)）、ptMx（組 (3, −2) の記法）、balance（てんびんの図）、twoLines（2直線のグラフ）。 */
import { Q, Q0, Q1, gcd, lcm, qabs, qadd, qdecPlaces, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../core/rational.ts';
import { UserError } from '../core/step.ts';
import { PW, at, boxAt, paper } from '../figure/chart.ts';
import { planeFor } from '../figure/graph.ts';
import { poly, sceneProblems, seg, txt, type El, type P2, type Pen, type Scene } from '../figure/scene.ts';
import { grid, mWidth, mx, row, sym, type M, type TermKind } from '../math/m.ts';
import { coefMx, nMx, nTxt, pMx, qnum } from '../math/num.ts';
import { monoDeg, monoKey, monoMx, type Mono } from '../math/poly.ts';
import { LinEq, card, cards, expandAll, itemsOf, lookOf, plainMx, quizExpand, sumLike, term1, termMx, tid, whyExpand, type Group, type Item, type Term } from './algebra.ts';
import { Builder, choose, why, type GroupOpt, type StepOpt, tsu } from './build.ts';
import { calc, calc0, ctr, eq, type Line } from './line.ts';
import type { Quiz, Why } from './theme.ts';

/* ---- 型 ---- */

/** 1つの式。tag は式の番号 */
export interface SimEq {
  L: Item[];
  R: Item[];
  tag: string;
}
export type SideSrc = string | readonly Item[];
/** 式の書き方：'3x+2y=16' か、[左辺, 右辺] */
export type EqSrc = string | readonly [SideSrc, SideSrc];
export interface SimulOpt {
  /** 2つの文字。省くと x と y */
  vars?: readonly [string, string];
  /** 式の番号。省くと ① と ② */
  tags?: readonly [string, string];
}
export type SimulMethod = 'auto' | 'add' | 'sub';
/** 手の種類。図をつくる側が、どこを見せるかを決めるのに使う
 *    times ○倍（分母・小数をなくす）  open かっこをはずす  move 移項  gather まとめる・順番をそろえる  swap 左右を入れかえる  cut 両辺をわる
 *    pick 消す文字（代入する式）を決める  scale 係数をそろえる  stack たてにならべる  flip ひく式の符号を変える  zero たてに計算している途中  sum 文字が1つ消えた
 *    form y＝… の形にする  plug 式を代入した  solve 1つの文字の方程式を解いている  meet 値を入れる式がならぶ  back 値を代入した  calc かけ算をした
 *    only これから計算する1つの式だけを残した（計算の前にはさむ、途中の状態。on か work が、その式）
 *    done 2つとも分かった  none 解がない  many 解が無数にある */
export type SimulAt = 'only' | 'times' | 'open' | 'move' | 'gather' | 'swap' | 'cut' | 'pick' | 'scale' | 'stack' | 'flip' | 'zero' | 'sum' | 'form' | 'plug' | 'solve' | 'meet' | 'back' | 'calc' | 'done' | 'none' | 'many';
/** 手のあとの、いまの様子 */
export interface SimulView {
  at: SimulAt;
  /** ①と②の、いまの形（何倍かしたあとなら、その形） */
  eqs: readonly [SimEq, SimEq];
  /** いま手を加えている式（0 が①、1 が②） */
  on?: 0 | 1;
  /** 文字が1つになったあとの、計算している式 */
  work?: { L: readonly Item[]; R: readonly Item[] };
  /** 目立たせる項の id */
  hot: readonly string[];
  /** たすか、ひくか */
  op?: '+' | '-';
  /** たてにならべるとき、上に置く式（ひくときは、上から下をひく） */
  top?: 0 | 1;
  /** 値の分かった文字 */
  known: Readonly<Record<string, Rat>>;
  /** まとまった項（できあがった id → もとの id） */
  merge: Readonly<Record<string, readonly string[]>>;
}
export type SimulFig = (v: SimulView) => Pick<StepOpt, 'fig' | 'tween' | 'ms'> | null | undefined;
export interface SimulSolveOpt {
  /** 解き方。省くと auto（おまかせ） */
  method?: SimulMethod;
  /** 加減法で消す文字を決めておくとき */
  kill?: string;
  /** 「ふつう」では1行にまとめる。文字を書くと、まとまりの名前になる */
  fold?: boolean | string;
  /** fold のときの「いまの目的」 */
  goal?: string;
  /** やってみるの問い（省くと出す） */
  quiz?: boolean;
  /** 手ごとの図 */
  fig?: SimulFig;
  /** 値の分かったあと「答えを組で書く」の手を出すか（省くと出す） */
  pair?: boolean;
}

/* ---- 小さな道具 ---- */

const isV = (t: Term): boolean => monoDeg(t.m) > 0;
const flatOnly = (its: readonly Item[]): its is Term[] => its.every((t) => t.k === 't');
const groupsOf = (its: readonly Item[]): Group[] => its.filter((t): t is Group => t.k === 'g');
/** 文字 v の係数の和 */
const coefIn = (its: readonly Item[], v: string): Rat => expandAll(its).reduce((s, t) => (monoKey(t.m) === `${v}1` ? qadd(s, t.c) : s), Q0);
const numIn = (its: readonly Item[]): Rat => expandAll(its).reduce((s, t) => (isV(t) ? s : qadd(s, t.c)), Q0);
/** 0 の項を消す（ぜんぶ消えたら 0 を1つ残す） */
const drop0 = <T extends Item>(ts: readonly T[]): T[] => {
  const r = ts.filter((t) => t.c.n !== 0);
  return r.length ? r : ts.length ? [ts[0]] : [term1(0) as T];
};
const neg = (t: Term): Term => ({ ...t, c: qneg(t.c) });
/** 符号を変えた、新しい札にする（0 はそのまま）。式の全部の項の符号を変えるときに使う。
 *  その場でひっくり返す動き（flip）を何枚もいっしょに使うと、「符号が反転！」の札どうしが重なって読めないので、もとの札が新しい札に変わる動きにする */
const turnAll = (ts: readonly Term[]): { ts: Term[]; merge: Record<string, string[]> } => {
  const merge: Record<string, string[]> = {};
  return {
    ts: ts.map((t) => {
      if (t.c.n === 0) return t;
      const id = tid();
      merge[id] = [t.id];
      return { ...t, id, c: qneg(t.c) };
    }),
    merge,
  };
};
/** 文字を画面の文に書くとき（\X → X） */
const vt = (v: string): string => v.replace(/\\/g, '');
const eqMx = (l: readonly Item[], r: readonly Item[]): string => `${plainMx(l)}=${plainMx(r)}`;
const other = (i: 0 | 1): 0 | 1 => (i ? 0 : 1);
/** この辺は、文字 v だけか（y＝… の形の、左辺） */
const isAlone = (s: readonly Item[], v: string): boolean => s.length === 1 && s[0].k === 't' && monoKey(s[0].m) === `${v}1` && qeq(s[0].c, Q1);
/** 札 1枚に、わく（hl）や打ち消し線（cx）をつける */
function deco(m: M, ids: ReadonlySet<string>, f: 'hl' | 'cx'): M {
  const walk = (x: M): void => {
    switch (x.k) {
      case 't':
        if (x.id && ids.has(x.id)) x[f] = true;
        walk(x.a);
        break;
      case 'r':
        x.a.forEach(walk);
        break;
      case 'f':
        walk(x.n);
        walk(x.d);
        break;
      case '^':
      case '_':
        walk(x.b);
        walk(x.e);
        break;
      case 'g':
        x.rows.forEach((r) => r.forEach((c) => c && walk(c)));
        break;
      case 's':
        break;
      default:
        walk(x.a);
    }
  };
  walk(m);
  return m;
}
/** 札の中身に + も書く（たてよこに並べた式では、2つめの列の + が、読み上げから落ちるため） */
const plusCard = (t: Term, look: (m: Mono) => TermKind): string => card(t, look).replace(/\{(?![-−+])/, '{+');

/** たてよこに並べた式のますの中で、札を「先頭」にする（そのままだと +5 のように、+ がついて出る） */
const first = (m: M): M => row([sym('', 'u'), m]);

/** LinEq（1つの文字の方程式）の手を、いまのまとまりの中へ流しこむための受け皿。
 *  LinEq は自分でまとまりを作るので、そのまま使うと、図や札の色をそろえられない。 */
class Tap extends Builder {
  private readonly on: (o: StepOpt) => void;
  /** LinEq が作った問い */
  quiz: Quiz[] = [];
  constructor(on: (o: StepOpt) => void) {
    super();
    this.on = on;
  }
  override group(o: GroupOpt): this {
    this.quiz = !o.quiz ? [] : Array.isArray(o.quiz) ? o.quiz : [o.quiz];
    return this;
  }
  override step(_lines: Line | Line[], o: StepOpt = {}): this {
    this.on(o);
    return this;
  }
}

/* ---- てんびんの図（「なぜ？」に使う） ---- */

export interface Weight {
  id: string;
  /** 書くもの（記法） */
  v: string;
  pen?: Pen;
  /** うすくする・目立たせる */
  o?: number;
  hot?: boolean;
}
/** てんびん。左と右の皿に、下から順に箱を積む。tilt は、左が下がる量（px。0 でつり合い、負なら右が下がる） */
export function balance(l: readonly Weight[], r: readonly Weight[], o: { tilt?: number; h?: number; alt: string }): Scene {
  const H = o.h ?? 158,
    BH = 27,
    d = o.tilt ?? 0;
  const base = H - 14,
    beam = base - 26,
    cx = PW / 2,
    arm = 86;
  const els: El[] = [
    poly('bt', [at(cx, beam), at(cx - 17, base), at(cx + 17, base)], { pen: 'g', fill: 0.3, w: 1.6, enter: 'none' }),
    seg('bg', at(cx - 60, base), at(cx + 60, base), { pen: 'g', w: 2, enter: 'none' }),
    seg('bb', at(cx - arm, beam + d), at(cx + arm, beam - d), { w: 3.4, enter: 'none' }),
  ];
  const pan = (id: string, x: number, y: number, ws: readonly Weight[]): void => {
    els.push(seg(`${id}s`, at(x, y), at(x, y - 8), { w: 2.4, enter: 'none' }), seg(id, at(x - 66, y - 8), at(x + 66, y - 8), { w: 3, enter: 'none' }));
    ws.forEach((w, i) => {
      const bw = Math.max(34, Math.min(140, mWidth(mx(w.v)) * 14.5 + 16)),
        top = y - 11 - BH - i * (BH + 2);
      els.push(
        boxAt(`w-${w.id}`, x - bw / 2, top, bw, BH, { pen: w.pen ?? 'a', fill: 0.2, w: 1.8, ...(w.o !== undefined ? { o: w.o } : {}), ...(w.hot ? { hot: true } : {}) }),
        txt(`w-${w.id}t`, at(x, top + BH / 2), w.v, { size: 14.5, ...(w.o !== undefined ? { o: w.o } : {}) }),
      );
    });
  };
  pan('pl', cx - arm, beam + d, l);
  pan('pr', cx + arm, beam - d, r);
  return paper(els, H, o.alt);
}

/* ---- 「なぜ？」 ---- */

/** ①と②の色。x の青・y の緑・数のだいだいと、まぎれない色にする */
export const EQ_PEN: readonly [Pen, Pen] = ['d', 'e'];

/** 組 (x, y) の記法。y が負のときは、「,」のすぐ後ろの − が「ひく」と読まれて、前後に間があいてしまう。
 *  空のことば "" をはさんで、数の符号として書く */
export const ptMx = (x: Rat, y: Rat): string => `(${nMx(x)}, ${y.n < 0 ? '""' : ''}${nMx(y)})`;

/** 2直線のグラフ。解が1組（交点）・ない（平行）・無数（重なる）を見せる。e は [a, b, c]（ax+by=c）。
 *  show: 1 で、①の直線だけ（②と交点を、次の図で出すとき） */
export function twoLines(e1: readonly [Rat, Rat, Rat], e2: readonly [Rat, Rat, Rat], o: { tags?: readonly [string, string]; root?: readonly [Rat, Rat] | null; vars?: readonly [string, string]; alt?: string; h?: number; show?: 1 | 2; mark?: boolean } = {}): Scene {
  const tags = o.tags ?? ['①', '②'];
  const pts: P2[] = [];
  const r = o.root ? ([qnum(o.root[0]), qnum(o.root[1])] as const) : null;
  if (r) pts.push([r[0], r[1]]);
  /* 軸との交点が、近くにあれば見えるようにする */
  for (const [a, b, c] of [e1, e2]) {
    for (const p of [a.n ? ([qnum(c) / qnum(a), 0] as P2) : null, b.n ? ([0, qnum(c) / qnum(b)] as P2) : null]) if (p && Math.abs(p[0]) <= 14 && Math.abs(p[1]) <= 14) pts.push(p);
  }
  const g = planeFor(pts.length ? pts : [[0, 0]], { least: 8, h: o.h ?? 230, ...(o.vars ? { xName: o.vars[0], yName: o.vars[1] } : {}) });
  /* 重なる2直線は、太い線の上に細い線を重ねて、2本あることが分かるようにする */
  const over = o.root === undefined;
  const line = (id: string, [a, b, c]: readonly [Rat, Rat, Rat], pen: Pen, w: number): El[] => (b.n === 0 ? g.vert(id, qnum(c) / qnum(a), { pen, w }) : g.line(id, -qnum(a) / qnum(b), qnum(c) / qnum(b), { pen, w }));
  const l1 = line('l1', e1, EQ_PEN[0], over ? 6 : 2.6),
    l2 = line('l2', e2, EQ_PEN[1], 2.4);
  const tag = (l: readonly El[], v: string, pen: Pen, t: number): El[] => {
    const s = l[0];
    return s?.k === 'seg' ? [g.tag(`${s.id}t`, [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t], v, { pen, dy: 0 })] : [];
  };
  const name = r ? ptMx(o.root![0], o.root![1]) : '';
  const alt = o.alt ?? (r ? `2つの直線が、点（${nTxt(o.root![0])}, ${nTxt(o.root![1])}）で交わるグラフ` : '2つの直線のグラフ');
  const make = (t1: number, t2: number, at1: { dx?: number; dy?: number; anchor?: 'l' | 'r' }): Scene =>
    g.scene([...l1, ...l2, ...tag(l1, tags[0], EQ_PEN[0], t1), ...tag(l2, tags[1], EQ_PEN[1], t2), ...(r && o.mark !== false ? g.pt('X', [r[0], r[1]], name, { pen: 'k', r: 5.5, hot: true, ...at1 }) : [])], alt);
  /* 番号が軸の上にのると、軸や矢印が切れて見える。交点の上にのると、点がかくれる。図の大きさから、およその長さ（px）を出して、近すぎる所をさける */
  const bad = (l: readonly El[], t: number, strict: boolean): boolean => {
    const s = l[0];
    if (s?.k !== 'seg') return false;
    const at = (i: 0 | 1, from: number): number => (Math.abs(s.a[i] + (s.b[i] - s.a[i]) * t - from) * (i ? g.h - 40 : 280)) / (i ? g.y1 - g.y0 : g.x1 - g.x0);
    return (r !== null && o.mark !== false && Math.hypot(at(0, r[0]), at(1, r[1])) < 24) || (strict && Math.min(at(0, 0), at(1, 0)) < 14);
  };
  /* 番号と点の名前が、ぶつからない置き方をさがす */
  const place = (): Scene => {
    for (const strict of [true, false])
      for (const at1 of [{}, { dx: 9, dy: -13, anchor: 'l' }, { dx: -9, dy: -13, anchor: 'r' }, { dx: 9, dy: 14, anchor: 'l' }, { dx: -9, dy: 14, anchor: 'r' }] as const)
        for (const [t1, t2] of [[0.93, 0.07], [0.93, 0.93], [0.07, 0.07], [0.07, 0.93], [0.82, 0.18], [0.18, 0.82], [0.82, 0.82], [0.18, 0.18], [0.93, 0.18], [0.82, 0.07], [0.07, 0.82], [0.18, 0.93]] as const) {
          if (bad(l1, t1, strict) || bad(l2, t2, strict)) continue;
          const s = make(t1, t2, at1);
          if (!sceneProblems(s).length) return s;
        }
    return make(0.93, 0.07, {});
  };
  const s = place();
  return o.show === 1 ? { ...s, els: s.els.filter((e) => !['l2', 'l2t', 'X', 'X-t'].includes(e.id)) } : s;
}

const whyKill = ([v, w]: readonly [string, string], kill: string, e: SimEq): Why => {
  /* その式だけでは値が決まらないことを、いくつかの組で見せる */
  const a = coefIn(e.L, v),
    b = coefIn(e.L, w),
    c = numIn(e.R);
  const list: string[] = [];
  /* 子どもが見なれている 0 以上の組を先に。足りなければ、負の数の組も使う */
  for (const plus of [true, false])
    for (let x = 0; x <= 12; x++)
      for (const s of x ? [x, -x] : [0]) {
        const y = qdiv(qsub(c, qmul(a, Q(s))), b);
        if (y.d === 1 && list.length < 3 && (s >= 0 && y.n >= 0) === plus) list.push(`$${ptMx(Q(s), y)}$`);
      }
  return why('なぜ、文字を1つ消すの？', '文字が2つある式は、1つだけでは答えが決まらない。**文字が1つの方程式にすれば、解ける**。', [
    { lines: ctr(eqMx(e.L, e.R)), note: list.length > 1 ? `合う $(${v}, ${w})$ は ${list.join('、')} など。まだ1つに決まらない` : `$${v}$ を変えると $${w}$ も変わる。まだ1つに決まらない` },
    { text: `2つの式を組み合わせて $${kill}$ を消すと、$${kill === v ? w : v}$ だけの式になる。それなら、1年生のときと同じように解ける。文字を1つ消すことを、**消去する**というよ。` },
  ]);
};
/** 等しいものに等しいものをたす（ひく）。a と b は①と②、r は計算したあと */
function whyCombine(op: '+' | '-', a: SimEq, b: SimEq, r: { L: readonly Term[]; R: readonly Term[] }): Why {
  const L1 = plainMx(a.L),
    R1 = plainMx(a.R),
    L2 = plainMx(b.L),
    R2 = plainMx(b.R);
  const pos = [...a.L, ...a.R, ...b.L, ...b.R, ...r.L, ...r.R].every((t) => t.c.n > 0);
  const way = 'このように、たしたりひいたりして文字を消すのが、**加減法**だよ。';
  if (op === '+') {
    const s = (n: number): Scene =>
      balance([{ id: 'a', v: L1 }, ...(n > 1 ? [{ id: 'c', v: L2, pen: 'e' as const, hot: n === 2 }] : [])], [{ id: 'b', v: R1 }, ...(n > 1 ? [{ id: 'd', v: R2, pen: 'e' as const, hot: n === 2 }] : [])], {
        alt: n > 1 ? `つり合っているてんびんの左に${b.tag}の左辺、右に${b.tag}の右辺をのせても、つり合っている図` : `${a.tag}の左辺と右辺がつり合っている、てんびんの図`,
      });
    return why('なぜ、2つの式をたしていいの？', '等しいものに、等しいものをたしても、**等しいまま**。$A=B$、$C=D$ ならば $A+C=B+D$。', [
      { play: [s(1), s(2)], note: `$${L2}$ と $${R2}$ は等しい。左右に同じ重さをのせるので、つり合ったまま` },
      { text: `左辺どうし、右辺どうしをたすと、$${eqMx(r.L, r.R)}$。${way}` },
    ]);
  }
  if (pos) {
    /* ①を「②」と「残り」に分けて積み、②の分を両方から取りのぞく */
    const s = (n: number): Scene =>
      balance([{ id: 'r', v: plainMx(r.L), pen: 'c' }, ...(n < 3 ? [{ id: 'c', v: L2, pen: 'e' as const, hot: n === 2 }] : [])], [{ id: 's', v: plainMx(r.R), pen: 'c' }, ...(n < 3 ? [{ id: 'd', v: R2, pen: 'e' as const, hot: n === 2 }] : [])], {
        alt: n < 3 ? `左に ${b.tag}の左辺と残り、右に ${b.tag}の右辺と残りがのって、つり合っているてんびんの図` : 'てんびんの両がわから、等しいものを取りのぞいても、つり合っている図',
      });
    return why('なぜ、2つの式をひいていいの？', '等しいものから、等しいものをひいても、**等しいまま**。$A=B$、$C=D$ ならば $A-C=B-D$。', [
      { play: [s(1), s(2), s(3)], ms: 1500, note: `$${L1}$ は $${L2}$ と $${plainMx(r.L)}$、$${R1}$ は $${R2}$ と $${plainMx(r.R)}$。両方から、等しい $${L2}$ と $${R2}$ を取りのぞく` },
      { text: `残った $${eqMx(r.L, r.R)}$ も、つり合っている。${way}` },
    ]);
  }
  return why('なぜ、2つの式をひいていいの？', '等しいものから、等しいものをひいても、**等しいまま**。$A=B$、$C=D$ ならば $A-C=B-D$。', [
    { lines: [eq(L1, R1, '=', { tag: a.tag }), eq(L2, R2, '=', { tag: b.tag })], note: `$${L2}$ と $${R2}$ は同じ数。だから、${a.tag}の左辺と右辺から、同じ数をひくことになる` },
    { lines: eq(`(${L1})-(${L2})`, `${R1}-${pMx(numIn(b.R))}`), note: `左辺どうし、右辺どうしをひく。${way}` },
  ]);
}
const whyFlip = (e: SimEq): Why => {
  const f = { L: (e.L as Term[]).map(neg), R: (e.R as Term[]).map(neg) };
  return why(
    'ひくとき、なぜ符号が全部変わるの？',
    'ひくことは、**符号を変えてたす**ことと同じ。ひくのは式の全体なので、**すべての項の符号が変わる**。',
    [
      { lines: [calc0(`-(${plainMx(e.L)})`), calc(plainMx(f.L))], note: 'かっこの前が $-$ のときと同じ。中の符号は全部変わる' },
      numIn(e.R).n < 0
        ? { lines: [calc0(`-${pMx(numIn(e.R))}`), calc(`+${plainMx(f.R)}`)], note: '右辺も同じ。負の数をひくと、たすことになる' }
        : { text: `右辺も同じ。$${plainMx(e.R)}$ をひくことは、$${plainMx(f.R)}$ をたすことと同じ。` },
    ],
    '**後ろの項**と**右辺**の符号を変えわすれるのが、いちばん多いまちがい。',
  );
};
function whyScale(e: SimEq, k: number, w: string): Why {
  const L = plainMx(e.L),
    R = plainMx(e.R),
    up = (t: Term): Term => ({ ...t, c: qmul(t.c, Q(k)) });
  const n = Math.min(k, 3);
  const s = (m: number): Scene =>
    balance(
      Array.from({ length: m }, (_, i) => ({ id: `a${i}`, v: L })),
      Array.from({ length: m }, (_, i) => ({ id: `b${i}`, v: R, pen: 'b' as const })),
      { alt: `左の皿に ${e.tag}の左辺が${m}つ、右の皿に ${e.tag}の右辺が${m}つのって、つり合っている図`, h: n > 2 ? 176 : 158 },
    );
  return why(
    'なぜ、式を何倍かしていいの？',
    '両辺を**同じだけ倍**にしても、等しいまま。だから、答えになる値の組も変わらない。',
    [
      { play: [s(1), s(n)], note: `左も右も${n}つずつにふやす。どちらも同じだけ重くなるので、つり合ったまま${n < k ? `（$${k}$ 倍でも同じ）` : ''}` },
      { lines: [ctr(eqMx(e.L, e.R)), ctr(eqMx((e.L as Term[]).map(up), (e.R as Term[]).map(up)))], note: `両辺を $${k}$ 倍すると、$${w}$ の係数が $${nMx(qmul(coefIn(e.L, w), Q(k)))}$ になる` },
    ],
    `**右辺にも** $${k}$ をかけること。左辺だけだと、つり合わなくなるよ。`,
  );
}
const whyTimes = (before: SimEq, after: SimEq, M: number, dec: boolean): Why => {
  const ds = [...new Set([...before.L, ...before.R].flatMap((t) => (t.k === 't' ? [t.c.d] : [t.c.d, ...t.ts.map((u) => qmul(u.c, t.c).d)])).filter((d) => d > 1))].sort((a, b) => a - b);
  const two = groupsOf([...before.L, ...before.R]).find((g) => g.over);
  return why(
    `なぜ、両辺を${M}倍していいの？`,
    '等しいものを、どちらも同じだけ倍にしても、**等しいまま**。整数だけの式になって、計算しやすくなる。',
    [
      { lines: [ctr(eqMx(before.L, before.R)), ctr(eqMx(after.L, after.R))], note: dec ? `$${M}$ 倍すると、小数点が${String(M).length - 1}つ右に動いて、小数がなくなる` : ds.length > 1 ? `$${M}$ は、分母 ${ds.map((d) => `$${d}$`).join('、')} の最小公倍数。かけると、分母が約分で消える` : `分母が $${ds[0] ?? M}$ なので、$${M}$ をかけると約分で消える` },
      ...(two ? [{ text: `分子に項が2つあるときは、分子にかっこがついていると考えよう。$${plainMx([two])}$ の分母が消えると、$${plainMx([{ ...two, c: qmul(two.c, Q(M)), over: false }])}$ になるよ。` }] : []),
    ],
    `かけるのは**すべての項**。整数の項や右辺に、$${M}$ をかけわすれないように。`,
  );
};
function whyMove(L: readonly Term[], R: readonly Term[], t: Term): Why {
  const f = coefMx(qneg(t.c), monoMx(t.m), false, !!t.dec),
    left = L.includes(t);
  return why('移項すると、なぜ符号が変わるの？', '両辺に**同じものをたしても**、等式は成り立つ。', [
    { lines: ctr(eqMx(L, R)), note: `$${termMx(t)}$ を、${left ? '左辺' : '右辺'}から消したい` },
    { lines: ctr(`${plainMx(L)}#e{${f}}=${plainMx(R)}#e{${f}}`), note: `両辺に $${f}$ をたすと、${left ? '左辺' : '右辺'}の $${termMx(t)}$ が消える` },
    { text: `$${termMx(t)}$ が ＝ をこえて、$${f}$ に変わったように見える。これが**移項**。` },
  ]);
}
/** scaled は、係数をそろえるために何倍かした式があるか。solved は、w＝… の形になっている式の番号（①など） */
const whyEither = (v: string, w: string, x: Rat, y: Rat, e: readonly [SimEq, SimEq], scaled: boolean, solved: string | null): Why =>
  why(
    'どちらの式に代入してもいいの？',
    `2つの式は、どちらも成り立つ式。だから、**どちらに入れても**、$${w}$ は同じ値になる。`,
    [
      { lines: e.map((q) => eq(plugMx(q.L, { [v]: x }), plugMx(q.R, { [v]: x }), '=', { tag: q.tag })), note: `どちらも、解くと $${w}=${nMx(y)}$ になる` },
      { text: solved ? `${solved}は、もう $${w}=$… の形。数を入れて計算するだけで、$${w}$ の値が出るよ。` : `係数が小さい式や、$${w}$ の係数が $1$ の式をえらぶと、計算がらくになるよ。` },
    ],
    scaled ? '何倍かしたあとの式ではなく、**もとの式**に入れると、数が小さくてすむ。' : undefined,
  );
const whyPair = (S: Simul): Why => {
  const { vars, tags } = S,
    [v, w] = vars,
    r = S.root!,
    root = [r[v], r[w]] as const;
  const g = (n: 1 | 2): Scene => twoLines(S.std[0], S.std[1], { root, tags, vars, show: n, alt: n === 1 ? `${tags[0]}の解を点でとって結んだ直線のグラフ` : `${tags[0]}と${tags[1]}の直線が、1つの点で交わるグラフ` });
  return why(
    'なぜ、2つの値を組で答えるの？',
    `連立方程式の解は、2つの式を**どちらも成り立たせる**、$${v}$ と $${w}$ の値の**組**。`,
    [
      { play: [g(1), g(2)], note: `${tags[0]}を成り立たせる組を点でとると、まっすぐにならぶ。${tags[1]}も同じ。両方にのっている点は、1つだけ` },
      { text: `$${v}=${nMx(r[v])}$ だけでは、点の場所が決まらない。$${w}=${nMx(r[w])}$ と組になって、はじめて1つの点に決まるよ。` },
    ],
    `$${v}$ と $${w}$ の値を、逆に書かないように。`,
  );
};
/** 同じ重さの箱に取りかえても、てんびんはつり合ったまま。dst は代入される式 */
function whySame(c: Rat, w: string, body: readonly Item[], dst: SimEq): Why {
  const cw = coefMx(c, w),
    s = plainMx(body);
  const own = (t: Item): boolean => t.k === 't' && monoKey(t.m) === `${w}1`;
  const all = [...dst.L, ...dst.R],
    n = all.filter(own).reduce((m, t) => m + qnum(qdiv(t.c, c)), 0);
  const blocks: Why['blocks'] = [];
  /* 箱の数で見せられるとき（どの項も正で、入れる場所が3つまで）だけ、てんびんの図にする */
  if (all.every((t) => t.k === 't' && t.c.n > 0) && Number.isInteger(n) && n <= 3) {
    const pan = (its: readonly Item[], id: string, on: boolean): Weight[] =>
      its.flatMap((t, i) => (own(t) ? Array.from({ length: qnum(qdiv(t.c, c)) }, (_, j) => ({ id: `${id}${i}-${j}`, v: on ? s : cw, pen: (on ? 'd' : 'c') as Pen, hot: on })) : [{ id: `${id}${i}`, v: plainMx([t]), pen: 'b' as Pen }]));
    const f = (on: boolean): Scene => balance(pan(dst.L, 'l', on), pan(dst.R, 'r', on), { h: 48 + 11 + 29 * Math.max(3, ...[dst.L, dst.R].map((p) => pan(p, '', on).length)), alt: on ? `${dst.tag}のてんびんで、${vt(cw)} の箱を、同じ重さの箱に取りかえても、つり合っている図` : `${dst.tag}の左辺と右辺がつり合っている、てんびんの図` });
    blocks.push({ play: [f(false), f(true)], note: `${dst.tag}のてんびん。$${cw}$ の箱を、同じ重さの $${s}$ の箱に取りかえても、つり合ったまま` });
  }
  blocks.push({ text: `$${cw}$ のかわりに $${s}$ を入れると、$${w}$ が消えて、文字が1つになる。このように、式を入れて文字を消すのが、**代入法**だよ。` });
  return why(`なぜ、$${cw}$ を置きかえていいの？`, `$${cw}=${s}$ は「$${cw}$ と $${s}$ は**同じ数**」という意味。同じ数なら、置きかえても式は成り立つ。`, blocks, `置きかえるのは、$${s}$ **全体**。一部だけを入れないように。`);
}
/** 札の色 → 図の色 */
const PEN_OF: Record<TermKind, Pen> = { x: 'a', y: 'c', c: 'b', z: 'e', b: 'g' };
/** u（y や 2x）の箱 n つが、それぞれ body の箱に変わる図（2枚）。w は、u の中の文字 */
function swapFigs(u: string, w: string, body: readonly Term[], n: number, look: (m: Mono) => TermKind): Scene[] {
  const bw = Math.min(104, (PW - 20) / n - 8);
  const s = plainMx(body).replace(/-/g, '−').replace(/[[\]]/g, '');
  const fig = (m: 1 | 2): Scene => {
    const els: El[] = [];
    for (let i = 0; i < n; i++) {
      const x = i * (bw + 8) + (PW - n * (bw + 8) + 8) / 2;
      els.push(boxAt(`y${i}`, x + bw / 2 - 17, 6, 34, 28, { pen: PEN_OF[look({ [w]: 1 })], fill: 0.22 }), txt(`y${i}t`, at(x + bw / 2, 20), u, { size: 15 }));
      if (m < 2) continue;
      els.push(seg(`y${i}a`, at(x + bw / 2, 38), at(x + bw / 2, 54), { pen: 'g', w: 1.8, ends: '>' }));
      if (body.length > 1) els.push(boxAt(`b${i}`, x, 60, bw, 30, { pen: 'd', fill: 0.14, dash: true }));
      const ws = body.map((t) => mWidth(mx(termMx(t))) * 14 + 12),
        sum = ws.reduce((a, b) => a + b, 0) + 4 * (ws.length - 1),
        z = Math.min(1, (bw - 8) / sum);
      let px = x + bw / 2 - (sum * z) / 2;
      body.forEach((t, j) => {
        const bx = ws[j] * z;
        els.push(boxAt(`b${i}-${j}`, px, 63.5, bx, 23, { pen: PEN_OF[look(t.m)], fill: 0.2, w: 1.5 }), txt(`b${i}-${j}t`, at(px + bx / 2, 75), termMx(t), { size: 14 * Math.max(0.72, z) }));
        px += bx + 4 * z;
      });
    }
    return paper(els, 96, m > 1 ? `${vt(u)} の箱 ${n}つが、それぞれ ${s} の箱に変わった図` : `${vt(u)} の箱が ${n}つならんでいる図`);
  };
  return [fig(1), fig(2)];
}
/** 代入で、なぜかっこがいるのか。y が2つなら、2x−3 も2つ、を箱の数で見せる。u は置きかえるもの（y や 2y）、c は u がいくつ分あるか */
function whyParen(c: Rat, u: string, w: string, body: readonly Term[], look: (m: Mono) => TermKind): Why {
  const s = plainMx(body),
    k = Math.abs(c.n),
    n = Math.min(k, 3),
    a1 = qeq(qabs(c), Q1),
    sg = c.n < 0 ? '-' : '';
  const good = plainMx(body.map((t) => ({ ...t, c: qmul(t.c, c) })));
  const blocks: Why['blocks'] = [];
  if (c.d === 1 && k > 1) blocks.push({ play: swapFigs(u, w, body, n, look), note: `$${u}$ が${n}つあれば、$${s}$ も${n}つ。中の項も、それぞれ${n}つ${n < k ? `（${tsu(k)}でも同じ）` : ''}` });
  blocks.push({ lines: [calc0(`${a1 ? sg : nMx(c)}(${s})`), calc(good)], note: qeq(c, Q1) ? 'この問題では、（ ）の前に数も $-$ も無い。だから、このままはずせる' : 'かっこがあると、すべての項にかかる' });
  /* 前に何も無いと、この問題の式だけでは（ ）のはたらきが見えない。「2つ分だったら」で見せる */
  if (qeq(c, Q1)) blocks.push({ lines: [calc0(`2(${s})`), calc(plainMx(body.map((t) => ({ ...t, c: qmul(t.c, Q(2)) }))))], note: `もし $2${u}$ に入れるなら、2 は後ろの項にもかかる。かっこがあると、かけわすれない` });
  if (!qeq(c, Q1)) blocks.push({ lines: [calc0(`${a1 ? sg : `${nMx(c)}×`}${s}`), calc(plainMx([{ ...body[0], c: qmul(body[0].c, c) }, ...body.slice(1)]))], note: 'かっこが無いと、はじめの項にしかかからない。答えが変わってしまう' });
  return why('代入するとき、なぜ（ ）がいるの？', `$${u}$ の場所に入るのは、$${s}$ という**ひとまとまり**。前の数や符号は、その**全体**にかかる。`, blocks, '式を代入するときは、いつも（ ）をつけて入れよう。');
}
/** y＝2x のように、1つの項を代入するとき。u は置きかえるもの（y や 2x）、whole は代入される項（3y や 4x）、c は u がいくつ分あるか */
function whySolo(c: Rat, u: string, w: string, whole: string, t: Term, look: (m: Mono) => TermKind): Why {
  const k = Math.abs(c.n),
    n = Math.min(k, 3),
    s = termMx(t);
  const p = t.c.n < 0 ? `(${s})` : s;
  if (qeq(qabs(c), Q1))
    return why(
      'なぜ、（ ）をつけて入れるの？',
      `$${s}$ は**負の項**。${c.n < 0 ? '前にも $-$ があるので、そのまま入れると $-$ が2つ続いてしまう。' : ''}（ ）をつけて、**ひとまとまり**で入れよう。`,
      [{ lines: [calc0(`${c.n < 0 ? '-' : ''}${u}`), calc(`${c.n < 0 ? '-' : ''}(${s})`)], note: `$${u}$ の場所に、$${s}$ をまるごと入れた` }],
      '負の項や、項が2つ以上の式を入れるときは、いつも（ ）をつけよう。',
    );
  return why(
    `$${whole}$ の $${u}$ を置きかえると、なぜ × が出てくるの？`,
    `$${whole}$ は $${nMx(c)}×${u}$ のこと。$×$ は、はぶいて書いてあるだけ。**入れるときは、もどして書く**。`,
    [
      ...(c.d === 1 && k > 1 ? [{ play: swapFigs(u, w, [t], n, look), note: `$${u}$ が${n}つあれば、$${s}$ も${n}つ${n < k ? `（${tsu(k)}でも同じ）` : ''}` }] : []),
      { lines: [calc0(`${nMx(c)}×${u}`), calc(`${nMx(c)}×${p}`), calc(termMx({ ...t, c: qmul(t.c, c) }))] },
    ],
    t.c.n < 0 ? `$${s}$ は負の項。**（ ）をつけて**入れよう。` : `$×$ をわすれて、数字をそのままならべないように。`,
  );
}
/** 2x を 3y に、のように、まるごと置きかえるとき（前に残る数が無い） */
const whyPut = (cw: string, body: string, w: string, v: string, before: string, after: string): Why =>
  why('「代入する」って、何をすること？', '**代入する**とは、文字の項を、それと**等しいもの**に置きかえること。', [
    { lines: [ctr(before), ctr(after)], note: `$${cw}$ があった場所に、$${body}$ が入った。ほかの項は、そのまま` },
    { text: `$${w}$ が消えて、文字が $${v}$ だけになった。これなら、1年生の方程式と同じように解ける。` },
  ]);
const whyNone = (S: Simul, k: Rat): Why =>
  why(
    'なぜ、解がないと言えるの？',
    `$0=${nMx(k)}$ は、どんな数を入れても成り立たない。**2つの式を同時に成り立たせる組は、1つもない**。`,
    [
      { fig: S.graph(), note: `${S.tags[0]}と${S.tags[1]}の解を点でとると、平行な2つの直線になる。どこまでのばしても、交わらない` },
      { text: `左辺が同じ形なのに、右辺の数がちがう。同じものが、ちがう2つの数に等しくなることはないよ。` },
    ],
  );
const whyMany = (S: Simul): Why =>
  why(
    'なぜ、解が無数にあるの？',
    '$0=0$ は、いつでも成り立つ。2つの式は、**書き方がちがうだけで、同じ式**だった。',
    [
      { fig: S.graph(), note: `${S.tags[0]}と${S.tags[1]}の直線は、ぴったり重なる。直線の上の点は、どれも解` },
      { text: '式は2つあるように見えて、じつは**1つ分**しかない。だから、1組には決まらないよ。' },
    ],
    `$0=0$ は「$${S.vars[0]}=0$、$${S.vars[1]}=0$」という意味ではないよ。`,
  );

/* ---- 値を入れた式 ---- */

/** 分かった値を入れた式の記法。3x に 4 を入れると 3×4、−x に −2 を入れると −(−2)、ax の x に 4 を入れると a×4。
 *  look を渡すと、項を札にする。put を渡すと、入れた数の札（id つき）を自分で書ける（n は何番目に入れた数か、id はもとの項の id） */
export function plugMx(its: readonly Item[], known: Readonly<Record<string, Rat>>, look?: (m: Mono) => TermKind, put?: (v: string, x: Rat, n: number, id: string) => string): string {
  let n = 0;
  const one = (t: Term, lead: boolean): string => {
    const v = Object.keys(t.m).find((k) => t.m[k] && known[k] !== undefined),
      rest = v ? Object.keys(t.m).filter((k) => k !== v && t.m[k]) : [];
    if (!v || t.m[v] !== 1 || rest.length > 1) return look ? `&${look(t.m)}@${t.id}{${termMx(t, lead)}}` : termMx(t, lead);
    const x = known[v],
      s = t.c.n < 0 ? '-' : lead ? '' : '+',
      a = qabs(t.c);
    const val = put ? put(v, x, n++, t.id) : nMx(x);
    const p = x.n < 0 ? `(${val})` : val;
    if (rest.length) {
      const m = { [rest[0]]: t.m[rest[0]] },
        h = coefMx(a, monoMx(m), true, !!t.dec);
      return `${s}${look ? `&${look(m)}@${t.id}{${h}}` : h}×${p}`;
    }
    if (t.over && a.d !== 1) return `${s}[${a.n === 1 ? val : `${a.n}×${p}`}/${a.d}]`;
    if (qeq(a, Q1)) return s && x.n < 0 ? `${s}(${val})` : `${s}${val}`;
    const k = nMx(a, !!t.dec);
    return `${s}${look ? `@${t.id}{${k}}` : k}×${p}`;
  };
  if (!its.length) return '0';
  return its
    .map((t, i) => {
      if (t.k === 't') return one(t, i === 0);
      const inner = t.ts.map((u, j) => one(u, j === 0)).join(''),
        a = qabs(t.c),
        s = t.c.n < 0 ? '-' : i ? '+' : '';
      if (t.over) return `${s}[${a.n === 1 ? inner : `${a.n}(${inner})`}/${a.d}]`;
      return `${s}${qeq(a, Q1) && !monoDeg(t.m) ? '' : coefMx(a, monoMx(t.m), true, !!t.dec)}(${inner})`;
    })
    .join('');
}
/** 値を入れて計算した数 */
const valOf = (its: readonly Item[], known: Readonly<Record<string, Rat>>): Rat =>
  expandAll(its).reduce((s, t) => {
    const v = Object.keys(t.m).find((k) => t.m[k]);
    return qadd(s, v ? qmul(t.c, known[v]) : t.c);
  }, Q0);

/* ---- 連立方程式 ---- */

/** 0x のような、0 の項は書かない（残しておくと、「両辺を 0 でわる」という、してはいけない手が出てしまう） */
const no0 = (its: readonly Item[]): Item[] => {
  const a = its.filter((t) => t.k !== 't' || t.c.n !== 0);
  return a.length || !its.length ? a : itemsOf('0');
};
const readSide = (s: SideSrc): Item[] => no0(typeof s === 'string' ? itemsOf(s) : s);
interface SubPlan {
  /** 代入する（もとになる）式 */
  i: 0 | 1;
  /** 消える文字と、その前の数（2y なら 2） */
  w: string;
  c: Rat;
  /** はじめから w＝… の形か */
  direct: boolean;
}

export class Simul {
  readonly vars: readonly [string, string];
  readonly tags: readonly [string, string];
  /** はじめの2つの式 */
  readonly eqs: readonly [SimEq, SimEq];
  /** 札の色 */
  readonly look: (m: Mono) => TermKind;
  /** ax+by=c に直したときの [a, b, c] */
  readonly std: readonly [readonly [Rat, Rat, Rat], readonly [Rat, Rat, Rat]];
  /** 解が1組・ない・無数にある */
  readonly kind: 'one' | 'none' | 'many';
  /** 解（1組に決まらなければ null） */
  readonly root: Record<string, Rat> | null;

  constructor(e1: EqSrc, e2: EqSrc, o: SimulOpt = {}) {
    this.vars = o.vars ?? ['x', 'y'];
    this.tags = o.tags ?? ['①', '②'];
    this.look = lookOf(this.vars);
    const [v, w] = this.vars;
    const read = (s: EqSrc, i: 0 | 1): SimEq => {
      if (typeof s !== 'string') return { L: readSide(s[0]), R: readSide(s[1]), tag: this.tags[i] };
      const p = s.split(/[=＝]/);
      if (p.length !== 2 || !p[0].trim() || !p[1].trim()) throw new UserError(`${this.tags[i]}は「左辺＝右辺」の形にしてください`);
      return { L: readSide(p[0]), R: readSide(p[1]), tag: this.tags[i] };
    };
    this.eqs = [read(e1, 0), read(e2, 1)];
    const std = this.eqs.map((e): [Rat, Rat, Rat] => {
      for (const t of expandAll([...e.L, ...e.R])) {
        const k = monoKey(t.m);
        if (k !== '' && k !== `${v}1` && k !== `${w}1` && t.c.n !== 0) throw new UserError(monoDeg(t.m) > 1 ? `${e.tag}は、${vt(v)} と ${vt(w)} の一次の式にしてください（2乗や、文字どうしのかけ算は、ここではあつかえません）` : `${e.tag}に、${vt(v)} と ${vt(w)} のほかの文字があります。${vt(v)} と ${vt(w)} だけの式にしてください`);
      }
      const a = qsub(coefIn(e.L, v), coefIn(e.R, v)),
        b = qsub(coefIn(e.L, w), coefIn(e.R, w)),
        c = qsub(numIn(e.R), numIn(e.L));
      if (a.n === 0 && b.n === 0) throw new UserError(`${e.tag}は、整理すると ${vt(v)} も ${vt(w)} も消えてしまいます。式を確認してください`);
      return [a, b, c];
    });
    this.std = [std[0], std[1]];
    for (const n of [0, 1] as const)
      if (std[0][n].n === 0 && std[1][n].n === 0) throw new UserError(`どちらの式にも ${vt(this.vars[n])} がありません。${vt(v)} と ${vt(w)} の両方が出てくる組にしてください`);
    const [[a, b, c], [p, q, r]] = std;
    const det = qsub(qmul(a, q), qmul(b, p));
    if (det.n !== 0) {
      this.kind = 'one';
      this.root = { [v]: qdiv(qsub(qmul(c, q), qmul(b, r)), det), [w]: qdiv(qsub(qmul(a, r), qmul(c, p)), det) };
    } else {
      this.kind = qeq(qmul(a, r), qmul(c, p)) && qeq(qmul(b, r), qmul(c, q)) ? 'many' : 'none';
      this.root = null;
    }
  }

  /** ①と②の2行。hot に項の id を入れると、その札をわくで目立たせる */
  lines(hot: readonly string[] = []): Line[] {
    return this.eqs.map((e) => this.lineOf(e, hot));
  }
  /** 1つの式を、札の行にする */
  lineOf(e: Pick<SimEq, 'L' | 'R'> & { tag?: string }, hot: readonly string[] = []): Line {
    const ids = new Set(hot);
    const side = (its: readonly Item[]): M => deco(mx(cards(its, this.look)), ids, 'hl');
    return eq(side(e.L), side(e.R), '=', e.tag ? { tag: e.tag } : {});
  }
  /** 答えの文（rich） */
  answer(): string {
    const [v, w] = this.vars;
    if (!this.root) return this.kind === 'none' ? '解はない' : '解は無数にある';
    return `$${v}=${nMx(this.root[v])}$、$${w}=${nMx(this.root[w])}$`;
  }
  /** もとの2つの式に入れて確かめる文（rich） */
  check(): string {
    if (!this.root) return this.kind === 'none' ? `${this.tags[0]}と${this.tags[1]}の左辺を同じ形にそろえると、右辺の数だけがちがう。両方を成り立たせる組はない。` : `${this.tags[0]}と${this.tags[1]}は、同じ形にそろえると、まったく同じ式になる。`;
    const r = this.root;
    const one = (e: SimEq): string => {
      /* はじめから x＝3 の形なら、入れて計算するまでもない */
      const alone = (s: readonly Item[]): boolean => s.length === 1 && s[0].k === 't' && isV(s[0]) && qeq(s[0].c, Q1);
      if ((alone(e.L) && !e.R.some((t) => t.k === 'g' || isV(t))) || (alone(e.R) && !e.L.some((t) => t.k === 'g' || isV(t)))) return `${e.tag}は、$${eqMx(e.L, e.R)}$ のまま`;
      /* 小数の式は、確かめも小数で書く（1/3 のように、小数で書ききれない数は分数） */
      const dec = [...e.L, ...e.R].some((t) => t.dec || (t.k === 'g' && t.ts.some((u) => u.dec)));
      const num = (q: Rat): string => nMx(q, dec && qdecPlaces(q) >= 0);
      const l = plugMx(e.L, r),
        rr = plugMx(e.R, r),
        a = num(valOf(e.L, r)),
        b = num(valOf(e.R, r));
      const L = l === a ? l : `${l}=${a}`;
      if (mWidth(mx(L)) + mWidth(mx(rr)) > 17) return `${e.tag}に入れると、左辺も右辺も $${a}$`;
      return rr === b ? `${e.tag}に入れると、$${L}$` : `${e.tag}に入れると、左辺は $${L}$、右辺は $${rr}=${b}$`;
    };
    return `${one(this.eqs[0])}。${one(this.eqs[1])}。どちらも成り立つ。`;
  }
  /** 答えの組を、中かっこでまとめた行。ids を渡すと、数の札の id（動きのため） */
  pair(ids: Readonly<Record<string, string>> = {}): Line {
    const r = this.root;
    if (!r) throw new Error('解が1組に決まらない');
    return ctr(grid(this.vars.map((a) => [a, '=', first(mx(ids[a] ? `&c@${ids[a]}{${nMx(r[a])}}` : `&c{${nMx(r[a])}}`))]), { brace: true, align: 'rcl' }));
  }
  /** 2つの式を、直線のグラフにした図（交点が解。平行なら解がない） */
  graph(o: { h?: number; alt?: string } = {}): Scene {
    const [v, w] = this.vars;
    const alt = o.alt ?? (this.kind === 'none' ? '平行で、交わらない2つの直線のグラフ' : this.kind === 'many' ? 'ぴったり重なった2つの直線のグラフ' : undefined);
    return twoLines(this.std[0], this.std[1], { tags: this.tags, vars: this.vars, ...(this.root ? { root: [this.root[v], this.root[w]] } : this.kind === 'none' ? { root: null } : {}), ...(alt ? { alt } : {}), ...(o.h ? { h: o.h } : {}) });
  }

  /** おまかせのとき、どちらで解くか */
  how(method: SimulMethod = 'auto'): 'add' | 'sub' {
    if (method !== 'auto') return method;
    return this.direct() ? 'sub' : 'add';
  }
  /** はじめから y＝… の形（2y＝… のように、まとめて入れられる形も）の式があるか */
  direct(): SubPlan | null {
    for (const i of [0, 1] as const) {
      const e = this.eqs[i],
        f = this.eqs[other(i)];
      for (const [s, t] of [
        [e.L, e.R],
        [e.R, e.L],
      ] as const) {
        if (s.length !== 1 || s[0].k !== 't' || !isV(s[0]) || !expandAll(t).some((u) => isV(u) && u.c.n !== 0)) continue;
        const w = Object.keys(s[0].m)[0],
          c = s[0].c;
        if (coefIn(t, w).n !== 0) continue;
        const k = qsub(coefIn(f.L, w), coefIn(f.R, w));
        if (k.n === 0) continue;
        if (qeq(c, Q1)) return { i, w, c, direct: true };
        /* 2y＝… を、まとめて入れられるか：もう一方の y の項が1つだけで、その何倍かになっている */
        const at1 = expandAll([...f.L, ...f.R]).filter((u) => monoKey(u.m) === `${w}1`);
        if (c.n > 0 && at1.length === 1 && qdiv(at1[0].c, c).d === 1) return { i, w, c, direct: true };
      }
    }
    return null;
  }

  /** 解く手を足す。解を返す（1組に決まらなければ null） */
  solve(b: Builder, o: SimulSolveOpt = {}): Record<string, Rat> | null {
    new Run(this, b, o).go();
    return this.root;
  }
}

/** 解いている途中の様子をもって、手を1つずつ足す */
class Run {
  private readonly S: Simul;
  private readonly b: Builder;
  private readonly o: SimulSolveOpt;
  private readonly fold: boolean;
  private readonly ask: boolean;
  private E: [SimEq, SimEq];
  private known: Record<string, Rat> = {};
  /** まだ始めていないまとまり（はじめの手が来たときに始める。手が無いまとまりを作らないため） */
  private pend: GroupOpt | null = null;
  /** いま1行だけで出ている式（0 が①、1 が②、'w' が文字1つの式）。2行以上のときは null */
  private alone: 0 | 1 | 'w' | null = null;
  /** 係数をそろえるために、何倍かした式があるか */
  private scaled = false;

  constructor(S: Simul, b: Builder, o: SimulSolveOpt) {
    this.S = S;
    this.b = b;
    this.o = o;
    this.fold = !!o.fold;
    this.ask = o.quiz !== false && !this.fold;
    this.E = [{ ...S.eqs[0] }, { ...S.eqs[1] }];
  }

  go(): void {
    const { S, o } = this;
    if (this.fold)
      this.b.group({
        label: typeof o.fold === 'string' ? o.fold : '連立方程式を解く',
        goal: o.goal ?? `連立方程式を解いて、${vt(S.vars[0])} と ${vt(S.vars[1])} の値を求める`,
        desc: S.answer(),
        ...(o.quiz !== false && S.root ? { quiz: this.quizPair() } : {}),
      });
    /* 文字が1つしかない式があれば、そこから先に解ける */
    const one = ([0, 1] as const).find((i) => S.std[i][0].n === 0 || S.std[i][1].n === 0);
    if (S.root && one !== undefined) this.single(one, S.std[one][0].n === 0 ? S.vars[1] : S.vars[0]);
    else if (S.how(o.method) === 'sub') this.bySub();
    else this.byAdd();
  }

  /* ---- 手を足す道具 ---- */

  private open(g: GroupOpt): void {
    if (this.fold) return;
    const { quiz, ...rest } = g;
    this.pend = { ...rest, ...(this.ask && quiz && (!Array.isArray(quiz) || quiz.length) ? { quiz } : {}) };
  }
  private put(lines: Line | Line[], s: StepOpt & { label: string; desc: string }, v: Omit<Partial<SimulView>, 'at'> & { at: SimulAt }): void {
    /* fold では、途中だけの状態を省く。「ふつう」の表示では、まとまりの中の動きを続けて全部見せるので、長くなりすぎるため */
    if (this.fold && s.mid) return;
    if (this.pend) this.b.group(this.pend);
    this.pend = null;
    /* eqs は写しを渡す（このあと書きかわるので、図をつくる側がとっておけるように） */
    const f = this.o.fig?.({ eqs: [this.E[0], this.E[1]], hot: [], known: { ...this.known }, merge: {}, ...v });
    this.b.step(lines, { ...s, ...(f ?? {}) });
    /* top があるのは、たての計算（①と②がならんでいる） */
    this.alone = Array.isArray(lines) || v.top !== undefined ? null : v.work ? 'w' : (v.on ?? null);
  }
  /** これから計算する式だけを、1行で出す（途中の状態）。①と②の2行やたての計算から、いきなり計算した形に変えると、
   *  消える行と動く項が重なって、何が起きたか分からないため。その式がもう1行で出ているときは、何もしない */
  private focus(on: 0 | 1 | 'w', e: { L: readonly Item[]; R: readonly Item[]; tag?: string }, s: { label: string; desc: string }): void {
    if (this.alone === on) return;
    this.put(this.S.lineOf({ ...e, L: [...e.L], R: [...e.R] }), { ...s, mid: true, merge: {} }, { at: 'only', ...(on === 'w' ? { work: { L: e.L, R: e.R } } : { on }) });
  }
  private both(hot: readonly string[] = []): Line[] {
    return this.E.map((e) => this.S.lineOf(e, hot));
  }
  private quizPair(): Quiz[] {
    const S = this.S,
      [v, w] = S.vars,
      r = S.root!,
      x = r[v],
      y = r[w];
    const p = (a: Rat, b: Rat): string => `$${v}=${nMx(a)}$、$${w}=${nMx(b)}$`;
    return choose('この連立方程式の解は、どれ？', p(x, y), [
      !qeq(x, y) && [p(y, x), `$${v}$ と $${w}$ の値が、逆になっていないかな`],
      y.n !== 0 && [p(x, qneg(y)), `${S.tags[0]}に入れると、成り立つかな`],
      x.n !== 0 && [p(qneg(x), y), `${S.tags[0]}に入れると、成り立つかな`],
      [p(qadd(x, Q1), qsub(y, Q1)), `2つの式の**どちらも**、成り立つかな`],
    ]);
  }

  /* ---- 式を整える ---- */

  /** 分母・小数をなくし、かっこをはずす */
  private flat(i: 0 | 1): void {
    const e = this.E[i],
      its = [...e.L, ...e.R],
      tag = e.tag;
    const all = its.flatMap((t) => (t.k === 't' ? [{ c: t.c, dec: !!t.dec }] : [{ c: t.c, dec: !!t.dec }, ...t.ts.map((u) => ({ c: qmul(u.c, t.c), dec: !!t.dec || !!u.dec }))]));
    const dec = all.some((t) => t.dec);
    /* 小数は、10倍・100倍（小数点を右へ動かす）。分数は、分母の最小公倍数 */
    const M = all.reduce((m, t) => lcm(m, t.dec && qdecPlaces(t.c) > 0 ? Math.pow(10, qdecPlaces(t.c)) : t.c.d), 1);
    if (M > 1) {
      const up = (t: Item): Item => ({ ...t, c: qmul(t.c, Q(M)), dec: false, over: false }) as Item;
      const n: SimEq = { L: e.L.map(up), R: e.R.map(up), tag };
      /* かけわすれ：右辺だけ・整数の項だけ、もとのまま */
      const keepInt = (t: Item): Item => (t.k === 't' && t.c.d === 1 ? t : up(t));
      const loose = its.find((t): t is Group => t.k === 'g' && !!t.over && t.c.n < 0 && t.ts.length > 1);
      const bare = (t: Item): Item[] => (t === loose ? loose.ts.map((u, j) => ({ ...u, c: qmul(u.c, j ? qabs(qmul(loose.c, Q(M))) : qmul(loose.c, Q(M))) })) : [up(t)]);
      const desc = `${tag}の両辺の、すべての項に $${M}$ をかける`;
      /* 片方が 0 の式は、もう片方をかけ忘れても、もとと同じ意味の正しい式になる。まちがいの選択肢には入れない */
      const zero = (ts: readonly Item[]): boolean => ts.every((t) => t.c.n === 0);
      this.open({
        label: `${tag}の両辺を${M}倍する`,
        goal: dec ? '小数をなくして、整数だけの式にする' : '分母をはらって、整数だけの式にする',
        desc,
        quiz: choose(`${tag}の両辺に $${M}$ をかけると、どれ？`, `$${eqMx(n.L, n.R)}$`, [
          loose && [`$${eqMx(e.L.flatMap(bare), e.R.flatMap(bare))}$`, '分子の式は、ひとまとまり。かっこをつけて考えよう'],
          !zero(e.L) && [`$${eqMx(n.L, e.R)}$`, `右辺にも $${M}$ をかけよう`],
          [`$${eqMx(e.L.map(keepInt), e.R.map(keepInt))}$`, `整数の項にも、$${M}$ をかけるよ`],
          !zero(e.R) && [`$${eqMx(e.L, n.R)}$`, `左辺の項にも、$${M}$ をかけよう`],
          e.L.length > 1 && [`$${eqMx([n.L[0], ...e.L.slice(1)], n.R)}$`, `後ろの項にも、$${M}$ をかけよう`],
        ]),
      });
      this.focus(i, e, { label: `${tag}の両辺を${M}倍する`, desc });
      this.E[i] = n;
      this.put(this.S.lineOf(n), { label: `${tag}の両辺を${M}倍する`, desc, badge: `×${M}`, merge: {}, why: whyTimes(e, n, M, dec) }, { at: 'times', on: i });
    }
    const f = this.E[i],
      gs = groupsOf([...f.L, ...f.R]);
    if (gs.length) {
      const main = gs.find((g) => g.c.n < 0) ?? gs.find((g) => !qeq(g.c, Q1)) ?? gs[0];
      const n: SimEq = { L: expandAll(f.L), R: expandAll(f.R), tag };
      const desc = descOpen(gs);
      this.open({ label: `${tag}のかっこをはずす`, goal: '分配法則で、かっこをはずす', desc, quiz: quizExpand(f.L.includes(main) ? f.L : f.R, main).map((q) => (groupsOf(f.L).length && groupsOf(f.R).length ? { ...q, q: `${f.L.includes(main) ? '左辺' : '右辺'}のかっこをはずすと、どれ？` } : q)) });
      this.focus(i, f, { label: `${tag}のかっこをはずす`, desc });
      this.E[i] = n;
      this.put(this.S.lineOf(n), { label: `${tag}のかっこをはずす`, desc, merge: {}, why: whyExpand(main) }, { at: 'open', on: i });
    }
  }

  /** ax+by=c の形にする（文字は左辺、数は右辺。文字の順番もそろえる） */
  private arrange(i: 0 | 1): void {
    this.flat(i);
    const [v, w] = this.S.vars,
      tag = this.E[i].tag;
    const rank = (t: Term): number => (monoKey(t.m) === `${v}1` ? 0 : monoKey(t.m) === `${w}1` ? 1 : 2);
    const e = this.E[i];
    let L = drop0(e.L as Term[]),
      R = drop0(e.R as Term[]);
    const done = (): boolean => L.every(isV) && !R.some(isV) && R.length === 1 && new Set(L.map(rank)).size === L.length && L.every((t, j) => !j || rank(L[j - 1]) < rank(t));
    if (!done()) {
      const nums = (s: readonly Term[]): Term[] => s.filter((t) => !isV(t) && t.c.n !== 0),
        lets = (s: readonly Term[]): Term[] => s.filter((t) => isV(t) && t.c.n !== 0);
      const fin = (l: readonly Term[], r: readonly Term[]): { L: Term[]; R: Term[]; merge: Record<string, string[]> } => {
        const a = sumLike(l),
          c = sumLike(r);
        return { L: drop0(a.ts).sort((s, t) => rank(s) - rank(t)), R: c.ts, merge: { ...a.merge, ...c.merge } };
      };
      /** 文字を左に、数を右に集める。fl は文字、fn は数の、＝ をこえるときの変え方 */
      const mv = (l: readonly Term[], r: readonly Term[], fl: (t: Term) => Term, fn: (t: Term) => Term): [Term[], Term[]] => [[...lets(l), ...lets(r).map(fl)], drop0([...nums(r), ...nums(l).map(fn)])];
      /* 動かす項が少なくなるなら、先に左右を入れかえる（7−2y＝3x は、3x＝7−2y にすると1つ動かすだけ） */
      const cost = (l: readonly Term[], r: readonly Term[]): number => nums(l).length + lets(r).length;
      const swap = cost(R, L) < cost(L, R);
      const [l0, r0] = swap ? [R, L] : [L, R];
      const same = (t: Term): Term => t;
      const ok = fin(...mv(l0, r0, neg, neg)),
        bad = fin(...mv(l0, r0, same, same)),
        half = fin(...mv(l0, r0, neg, same)),
        half2 = fin(...mv(l0, r0, same, neg));
      this.open({
        label: `${tag}を整理する`,
        goal: '文字を左辺、数を右辺に集めて、順番をそろえる',
        desc: `$${eqMx(ok.L, ok.R)}$ の形になる`,
        quiz: choose(`${tag}を整理すると、どれ？`, `$${eqMx(ok.L, ok.R)}$`, [
          [`$${eqMx(bad.L, bad.R)}$`, '＝ をこえて動かした項は、符号が変わるよ'],
          [`$${eqMx(half.L, half.R)}$`, '数の項を移項したら、符号はどうなるかな'],
          [`$${eqMx(half2.L, half2.R)}$`, '文字の項を移項したら、符号はどうなるかな'],
          [`$${eqMx(ok.L, ok.R.map(neg))}$`, '右辺の符号を、もう一度見てみよう'],
        ]),
      });
      if (swap) {
        const p = eqMx(L, R);
        this.focus(i, e, { label: '左右を入れかえる', desc: '等式は、左辺と右辺を入れかえても成り立つ' });
        [L, R] = [R, L];
        this.E[i] = { L, R, tag };
        this.put(this.S.lineOf(this.E[i]), { label: '左右を入れかえる', desc: '等式は、左辺と右辺を入れかえても成り立つ', merge: {}, why: whySwap(p, eqMx(L, R)) }, { at: 'swap', on: i });
      }
      const go = [...nums(L), ...lets(R)];
      if (go.length) {
        const p: [Term[], Term[]] = [L, R];
        const say = go.map((t) => `$${termMx(t)}$ を${p[0].includes(t) ? '右辺' : '左辺'}へ`).join('、'),
          desc = `${say}。＝ をこえると、符号が変わる`;
        this.focus(i, this.E[i], { label: '移項する', desc });
        [L, R] = mv(L, R, neg, neg);
        this.E[i] = { L, R, tag };
        this.put(this.S.lineOf(this.E[i]), { label: '移項する', desc, over: go.map((t) => t.id), merge: {}, why: whyMove(p[0], p[1], go[0]) }, { at: 'move', on: i });
      }
      if (!done()) {
        const f = fin(L, R),
          sums = Object.keys(f.merge).length > 0;
        const p: [Term[], Term[]] = [L, R];
        const label = sums ? '計算してまとめる' : '順番をそろえる',
          desc = sums ? '文字の部分が同じ項・数の項を、それぞれまとめる' : `$${v}$ の項、$${w}$ の項の順にならべる`;
        this.focus(i, this.E[i], { label, desc });
        [L, R] = [f.L, f.R];
        this.E[i] = { L, R, tag };
        this.put(
          this.S.lineOf(this.E[i]),
          {
            label,
            desc,
            merge: f.merge,
            why: sums
              ? why('ここは、何をしているの？', '左辺の中、右辺の中だけの**ふつうの計算**。文字の部分が同じ項は、係数をたしてまとめる。', [{ lines: [ctr(eqMx(p[0], p[1])), ctr(eqMx(L, R))] }])
              : why('なぜ、順番をそろえるの？', `たてにならべて計算するとき、**同じ文字がたてにそろう**ようにするため。`, [{ lines: [ctr(eqMx(p[0], p[1])), ctr(eqMx(L, R))], note: '項は、前の符号といっしょに動かす' }], `$${v}$ の下に $${w}$ があるままたすと、まちがえてしまうよ。`),
          },
          { at: 'gather', on: i, merge: f.merge },
        );
      }
    } else if (L.length !== e.L.length || R.length !== e.R.length) this.E[i] = { L, R, tag };
    /* 数が大きいときは、両辺を同じ数でわって小さくする */
    const cs = [...L, ...R].map((t) => Math.abs(t.c.n)).filter((n) => n),
      g = cs.reduce((m, n) => gcd(m, n), cs[0] ?? 1);
    if (g > 1 && Math.max(...L.map((t) => Math.abs(t.c.n))) >= 10 && L.length > 1) {
      const dn = (t: Term): Term => ({ ...t, c: qdiv(t.c, Q(g)) });
      const n: SimEq = { L: L.map(dn), R: R.map(dn), tag };
      const desc = `すべての項が $${g}$ でわり切れる。両辺を $${g}$ でわる`;
      this.open({
        label: `${tag}の両辺を${g}でわる`,
        goal: '数を小さくして、計算しやすくする',
        desc,
        quiz: choose(`${tag}の両辺を $${g}$ でわると、どれ？`, `$${eqMx(n.L, n.R)}$`, [
          [`$${eqMx(n.L, R)}$`, `右辺も $${g}$ でわろう`],
          [`$${eqMx([n.L[0], ...L.slice(1)], n.R)}$`, `$${termMx(L[L.length - 1])}$ も $${g}$ でわろう`],
        ]),
      });
      this.focus(i, this.E[i], { label: `${tag}の両辺を${g}でわる`, desc });
      this.E[i] = n;
      this.put(this.S.lineOf(n), { label: `${tag}の両辺を${g}でわる`, desc, badge: `÷${g}`, merge: {}, why: why('両辺をわってもいいの？', '等しいものを、同じ数でわっても、**等しいまま**。', [{ lines: [ctr(eqMx(L, R)), ctr(eqMx(n.L, n.R))], note: `$${g}$ は、すべての係数の公約数` }], '答えは変わらない。数が小さくなって、計算まちがいがへるよ。') }, { at: 'cut', on: i });
    }
  }

  /* ---- 加減法 ---- */

  private byAdd(): void {
    this.arrange(0);
    this.arrange(1);
    const { S } = this,
      vars = S.vars,
      none = !S.root;
    const T = (i: 0 | 1, v: string): Term => (this.E[i].L as Term[]).find((t) => monoKey(t.m) === `${v}1`)!;
    const C = (i: 0 | 1): Term => this.E[i].R[0] as Term;
    /* どの文字を消すか：8倍以上がいらない文字（①を15倍、より、①を2倍・②を3倍）→ 倍にする式が少なくてすむ文字 → そろえた数が小さい文字 → たせば消える文字 → 2つめの文字 */
    const plan = vars.map((w, n) => {
      const p = Math.abs(T(0, w).c.n),
        q = Math.abs(T(1, w).c.n),
        L = lcm(p, q);
      const k: [number, number] = [L / p, L / q];
      return { w, v: vars[n ? 0 : 1], L, k, big: Math.max(...k) > 7, sc: (k[0] > 1 ? 1 : 0) + (k[1] > 1 ? 1 : 0), same: T(0, w).c.n > 0 === T(1, w).c.n > 0, n };
    });
    const best = plan.find((p) => p.w === this.o.kill) ?? [...plan].sort((a, b) => Number(a.big) - Number(b.big) || a.sc - b.sc || a.L - b.L || Number(a.same) - Number(b.same) || b.n - a.n)[0];
    const { w, v, k, L, same } = best;
    const op: '+' | '-' = same ? '-' : '+';
    const base: [SimEq, SimEq] = [this.E[0], this.E[1]];
    /* ひくときは、残る文字の係数が正になるように、上に置く式を決める（−2x＝−8 より 2x＝8 のほうが、まちがえにくい） */
    const up: 0 | 1 = same && T(0, v).c.n * k[0] < T(1, v).c.n * k[1] ? 1 : 0,
      dn = other(up);
    const [t1, t2] = [base[up].tag, base[dn].tag];
    const verb = same ? `${t1}から${t2}をひいて` : `${t1}と${t2}をたして`;
    /* 1) 消す文字を決める */
    if (!this.fold) {
      const hot = [T(0, w).id, T(1, w).id];
      const cw = [T(0, w), T(1, w)].map((t) => `$${termMx(t)}$`);
      const a = [T(up, w).c.n, T(dn, w).c.n],
        x = [T(0, v).c.n, T(1, v).c.n];
      const plain = k[0] === 1 && k[1] === 1;
      const is = ([0, 1] as const).filter((i) => k[i] > 1);
      const times = is.map((i) => `${base[i].tag}を $${k[i]}$ 倍`);
      const desc = none
        ? `$${w}$ の係数をそろえて、${same ? 'ひく' : 'たす'}`
        : plain
          ? same
            ? `$${w}$ の項は、どちらも ${cw[0]}。${verb}、$${w}$ を消す`
            : `$${w}$ の項は ${cw[0]} と ${cw[1]}。${verb}、$${w}$ を消す`
          : `$${w}$ の係数を、どちらも $${L}$ にそろえてから消す。${times.join('、')}する`;
      const sumTxt = (s: 1 | -1): string => {
        const l = vars.map((u) => ({ ...T(0, u), c: qadd(T(s > 0 ? 0 : up, u).c, qmul(Q(s), T(s > 0 ? 1 : dn, u).c)) }));
        return plainMx(l.filter((t) => t.c.n !== 0));
      };
      const q = plain
        ? choose('どうすれば、文字が1つ消える？', `${verb}、$${w}$ を消す`, [
            same ? [`${t1}と${t2}をたして、$${w}$ を消す`, `たすと、$${w}$ の項は $${coefMx(Q(a[0] + a[1]), w)}$。消えずに残るよ`] : [`${t1}から${t2}をひいて、$${w}$ を消す`, `ひくと、$${w}$ の項は $${coefMx(Q(a[0] - a[1]), w)}$。消えずに残るよ`],
            Math.abs(x[0]) !== Math.abs(x[1]) && [`${t1}から${t2}をひいて、$${v}$ を消す`, `$${v}$ の係数は $${x[0]}$ と $${x[1]}$。そろっていないので、消えないよ`],
            Math.abs(x[0]) !== Math.abs(x[1]) && [`${t1}と${t2}をたして、$${v}$ を消す`, `$${v}$ の係数は $${x[0]}$ と $${x[1]}$。たしても、消えないよ`],
          ])
        : choose('文字を1つ消すために、まず何をする？', `${times.join('、')}して、$${w}$ の係数をそろえる`, [
            [`このまま、${S.tags[0]}と${S.tags[1]}をたす`, `たすと $${sumTxt(1)}$。文字が2つとも残るよ`],
            is.length > 1 && [`${base[0].tag}だけを $${k[0]}$ 倍する`, `$${w}$ の係数は、${base[0].tag}が $${L}$、${base[1].tag}が $${Math.abs(T(1, w).c.n)}$ のまま。まだそろわないよ`],
            is.length > 1 && k[0] !== k[1] && [`${base[0].tag}を $${k[1]}$ 倍、${base[1].tag}を $${k[0]}$ 倍して、$${w}$ の係数をそろえる`, `$${w}$ の係数は $${Math.abs(T(0, w).c.n) * k[1]}$ と $${Math.abs(T(1, w).c.n) * k[0]}$。そろわないよ`],
            is.length === 1 && [`${base[other(is[0])].tag}を $${k[is[0]]}$ 倍して、$${w}$ の係数をそろえる`, '倍にするのは、係数が**小さい**ほうの式だよ'],
            is.length === 1 && [`このまま、${t1}から${t2}をひく`, `ひくと $${sumTxt(-1)}$。文字が2つとも残るよ`],
          ]);
      this.open({ label: '消す文字を決める', goal: '加減法で、文字を1つ消す', desc, quiz: none ? [] : q });
      this.put(this.both(hot), { label: '消す文字を決める', desc, merge: {}, why: whyKill(S.vars, w, base[0]) }, { at: 'pick', hot, op });
    }
    /* 2) 係数をそろえる */
    if (k[0] > 1 || k[1] > 1) {
      const is = ([0, 1] as const).filter((i) => k[i] > 1);
      const times = (i: 0 | 1): SimEq => {
        const f = (t: Item): Item => ({ ...t, c: qmul(t.c, Q(k[i])) }) as Item;
        return { L: base[i].L.map(f), R: base[i].R.map(f), tag: `${base[i].tag}×${k[i]}` };
      };
      this.open({
        label: '係数をそろえる',
        goal: `${vt(w)} の係数を、どちらも ${L} にする`,
        desc: is.map((i) => `${base[i].tag}の両辺を $${k[i]}$ 倍`).join('、') + `して、$${w}$ の係数を $${L}$ にそろえる`,
        quiz: is.flatMap((i) => {
          const e = base[i],
            n = times(i),
            l = e.L as Term[],
            nl = n.L as Term[];
          return choose(`${e.tag}の両辺を $${k[i]}$ 倍すると、どれ？`, `$${eqMx(n.L, n.R)}$`, [
            [`$${eqMx(n.L, e.R)}$`, `右辺にも $${k[i]}$ をかけよう`],
            [`$${eqMx([nl[0], ...l.slice(1)], n.R)}$`, `$${termMx(l[l.length - 1], l.length === 1)}$ にも $${k[i]}$ をかけよう`],
            [`$${eqMx(l.map((t, j) => (monoKey(t.m) === `${w}1` ? nl[j] : t)), e.R)}$`, '両辺の、すべての項にかけるよ'],
          ]);
        }),
      });
      for (const i of is) {
        const e = base[i],
          n = times(i);
        /* かける前に、式がまるごと（ ）に入って ×k がつく形を見せる（右辺もいっしょに倍になる、が目で分かる） */
        const mid = (x: SimEq, s: 0 | 1): Line => {
          if (s !== i) return S.lineOf(x);
          const r = cards(e.R, S.look);
          return eq(`(${cards(e.L, S.look)})#e{×${k[i]}}`, `${(e.R[0] as Term).c.n < 0 ? `(${r})` : r}#e{×${k[i]}}`, '=', { tag: e.tag });
        };
        const label = `${e.tag}の両辺を${k[i]}倍する`,
          desc = `${e.tag}の両辺に $${k[i]}$ をかける。$${w}$ の係数が $${nMx(T(i, w).c)}$ から $${k[i] * T(i, w).c.n}$ になる`;
        this.put([mid(this.E[0], 0), mid(this.E[1], 1)], { label, desc, mid: true, merge: {} }, { at: 'pick', op, on: i });
        this.E[i] = n;
        this.scaled = true;
        this.put(this.both(), { label, desc, merge: {}, why: i === is[0] ? whyScale(e, k[i], w) : whyLcm(w, base, k, L) }, { at: 'scale', on: i });
      }
    }
    /* 3) たす・ひく。上に up の式、下に dn の式をならべる */
    const [a1, b1] = vars.map((u) => T(up, u)),
      [a2, b2] = vars.map((u) => T(dn, u)),
      c1 = C(up),
      c2 = C(dn);
    const add = (p: Term, q: Term): Rat => (same ? qsub(p.c, q.c) : qadd(p.c, q.c)),
      sub = (p: Term, q: Term): Rat => (same ? qadd(p.c, q.c) : qsub(p.c, q.c));
    const vr = v === vars[0] ? term1(add(a1, a2), a1.m) : term1(add(b1, b2), b1.m),
      cr = term1(add(c1, c2));
    const wLeft = w === vars[0];
    const cell = (t: Term, lead: boolean, cut: boolean = false): M => {
      const m = deco(mx(lead ? card(t, S.look) : plusCard(t, S.look)), new Set(cut ? [t.id] : []), 'cx');
      /* 2列めからは「+ も書く」あつかいになるので、先頭の項の前に、何も書かない記号を置く */
      return lead ? first(m) : m;
    };
    const tg1 = this.E[up].tag,
      tg2 = this.E[dn].tag;
    const table = (e2: readonly Term[], sign: string, cut: boolean, res?: (M | null)[]): Line => {
      const ln = (tag: string, sg: M | null, x: readonly Term[], id: string): (M | null)[] => [mx(tagMx(tag)), sg, cell(x[0], true, cut && (wLeft || none)), cell(x[1], false, cut && (!wLeft || none)), mx(`@${id}{=}`), cell(x[2], true)];
      return ctr(grid([ln(tg1, null, [a1, b1, c1], 'EQ'), ln(tg2, mx(`@OP{"${sign}"}`), e2, 'EQ1'), ...(res ? [[null, ...res]] : [])], { align: 'lcrrcr', ...(res ? { rules: [2] } : {}) }));
    };
    /* 下の式の項。ひくときは、符号を変えた札（新しい id）になる */
    const turned = turnAll([a2, b2, c2]),
      f2: Term[] = same ? turned.ts : [a2, b2, c2];
    const [wf, vf] = wLeft ? [f2[0], f2[1]] : [f2[1], f2[0]],
      cf = f2[2];
    const [w1, w2] = [T(up, w), T(dn, w)],
      [v1, v2] = [T(up, v), T(dn, v)];
    const res = `$${eqMx([vr], [cr])}$`,
      line = (p: Term, q: Term, r: string): string => `$${termMx(p)}${termMx(same ? neg(q) : q, false)}=${r}$`;
    const who = `${tg1}${same ? 'から' : 'と'}${tg2}を${same ? 'ひく' : 'たす'}`;
    const wrongs = ((): ([string, string] | false)[] => {
      if (none) return [[`$${coefMx(qmul(a1.c, Q(2)), vars[0])}=${nMx(cr.c)}$`, `$${vars[0]}$ の項も、いっしょに消えるよ`]];
      const mk = (x: Rat, y: Rat): string => `$${eqMx([{ ...vr, c: x }], [{ ...cr, c: y }])}$`;
      /* 見た目がちがっても、解が同じになる式は、まちがいに入れない */
      const alike = (x: Rat, y: Rat): boolean => x.n === 0 || qeq(qdiv(y, x), qdiv(cr.c, vr.c));
      const y1 = sub(c1, c2),
        x1 = sub(v1, v2);
      return [
        !alike(vr.c, y1) && [mk(vr.c, y1), same ? `右辺も、${tg2}の符号を変えてからたそう` : '右辺も、そのままたそう'],
        !alike(x1, cr.c) && [mk(x1, cr.c), `$${v}$ の項を、もう一度計算してみよう`],
        !alike(vr.c, qneg(cr.c)) && [mk(vr.c, qneg(cr.c)), '右辺の符号を、もう一度見てみよう'],
        !alike(x1, y1) && [mk(x1, y1), same ? 'ひくときは、符号を全部変えてからたすよ' : 'ひかないで、たそう'],
      ];
    })();
    const flipQ = same
      ? choose(`ひくために、${tg2}の符号を全部変えると？`, `$${eqMx([f2[0], f2[1]], [f2[2]])}$`, [
          c2.c.n !== 0 && [`$${eqMx([f2[0], f2[1]], [c2])}$`, '右辺の符号も変えよう'],
          [`$${eqMx([f2[0], b2], [f2[2]])}$`, `後ろの項 $${termMx(b2, false)}$ の符号も変えよう`],
          [`$${eqMx([f2[0], b2], [c2])}$`, '後ろの項と右辺の符号も、変えよう'],
        ])
      : [];
    this.open({
      label: none ? `${vt(w)} を消す` : same ? `ひいて、${vt(w)} を消す` : `たして、${vt(w)} を消す`,
      goal: none ? `${vt(w)} を消して、文字が1つの式にする` : `${vt(w)} を消して、${vt(v)} だけの式にする`,
      desc: none ? `${who}と、文字が2つとも消える` : `${who}と、${res}`,
      quiz: [...flipQ, ...choose(`${same ? 'ひくと' : 'たすと'}、どの式になる？`, none ? `$0=${nMx(cr.c)}$` : res, wrongs)],
    });
    this.put(
      table([a2, b2, c2], same ? '−)' : '+)', false),
      {
        label: 'たてにならべる',
        desc: same ? `${up ? `残る $${v}$ の係数が正になるように、${tg1}を上に書く。` : ''}$${w}$ の項は、どちらも $${termMx(w1)}$。${who}と、消える` : `$${w}$ の項は $${termMx(w1, false)}$ と $${termMx(w2, false)}$。たせば $0$ になって、消える`,
        merge: {},
        why: whyCombine(op, this.E[up], this.E[dn], { L: [vr], R: [cr] }),
      },
      { at: 'stack', op, top: up, hot: [w1.id, w2.id] },
    );
    let eqs = this.E;
    if (same) {
      const E2: SimEq = { L: [f2[0], f2[1]], R: [f2[2]], tag: tg2 };
      const old = this.E[dn];
      eqs = up ? [E2, this.E[1]] : [this.E[0], E2];
      this.put(table(f2, '+)', false), { label: 'ひく式の符号を変える', desc: `ひくことは、符号を変えてたすこと。${tg2}の符号を、右辺もふくめて全部変える`, merge: turned.merge, why: whyFlip(old) }, { at: 'flip', op, top: up, eqs, hot: Object.keys(turned.merge), merge: turned.merge });
    }
    const z = tid(),
      z2 = tid();
    const merge: Record<string, string[]> = { [cr.id]: [c1.id, cf.id], [z]: [w1.id, wf.id], [none ? z2 : vr.id]: [v1.id, vf.id] };
    const zero = (id: string, lead: boolean): M => (lead ? first(mx(`@${id}{#g{0}}`)) : mx(`@${id}{#g{+0}}`));
    const EQ2 = mx('@EQ2{=}');
    const midRow: (M | null)[] = none ? [null, zero(wLeft ? z : z2, true), zero(wLeft ? z2 : z, false), EQ2, cell(cr, true)] : wLeft ? [null, zero(z, true), cell(vr, false), EQ2, cell(cr, true)] : [null, cell(vr, true), zero(z, false), EQ2, cell(cr, true)];
    const endRow: (M | null)[] = none ? [null, null, first(mx('&c@zz{0}')), EQ2, cell(cr, true)] : wLeft ? [null, null, cell(vr, true), EQ2, cell(cr, true)] : [null, cell(vr, true), null, EQ2, cell(cr, true)];
    const say = [line(v1, v2, none ? '0' : termMx(vr)), line(w1, w2, '0'), line(c1, c2, nMx(cr.c))];
    const desc = (wLeft ? [say[1], say[0], say[2]] : say).join('、');
    const work = { L: none ? [term1(0)] : [vr], R: [cr] };
    this.put(table(f2, '+)', false, midRow), { label: 'たてに計算する', desc, mid: true, merge }, { at: 'zero', op, top: up, eqs, hot: [w1.id, wf.id], work, merge });
    this.put(
      table(f2, '+)', true, endRow),
      {
        label: 'たてに計算する',
        desc,
        merge: this.fold ? { [cr.id]: [c1.id, cf.id], ...(none ? { zz: [w1.id, wf.id] } : { [vr.id]: [v1.id, vf.id] }) } : none ? { zz: [z, z2] } : {},
        why: why(none ? 'なぜ、文字が2つとも消えたの？' : `なぜ、$${w}$ が消えるの？`, `$${termMx(w1)}$ と $${termMx(wf)}$ は、**符号が反対で、同じ大きさ**。たすと $0$ になる。`, [
          { lines: [calc0(`${termMx(w1)}${termMx(wf, false)}`), calc('0')], note: `$${w}$ がどんな数でも、かならず $0$ になる` },
          { text: none ? '2つの式は、係数の比が同じ。だから、片方の文字を消すと、もう片方の文字も消えてしまう。' : `$${v}$ の項は $0$ にならずに残る。だから、$${v}$ だけの式になるよ。` },
        ]),
      },
      { at: 'sum', op, top: up, eqs, work, merge },
    );
    /* 消したあとは、何倍かする前の式にもどす（代入するときは、もとの式のほうが数が小さい） */
    this.E = base;
    if (none) {
      this.end(cr.c);
      return;
    }
    const x = this.solveOne([vr], [cr], v);
    this.back(v, w, x);
  }

  /* ---- 1つの文字の方程式 ---- */

  /** L = R を v について解く。求めた値の項（数の札）を返す。
   *  head は、この中で先に出す手（かけ算など）。show は、問いに出す式（省くと L = R）。slips は、問いに足すまちがい */
  private solveOne(L: readonly Item[], R: readonly Item[], v: string, o: { head?: () => void; show?: string; slips?: readonly [string, string][] } = {}): Term {
    const nums = isAlone(L, v) ? R : isAlone(R, v) ? L : [];
    /* もう y＝… の形で、右辺が分数や小数のたし算・ひき算だけなら、両辺を何倍かするより、そのまま計算するほうが早い */
    if (nums.length > 1 && nums.every((t) => t.k === 't' && !isV(t)) && nums.some((t) => t.c.d > 1)) return this.sumNums(L, R, v, o);
    const E = new LinEq(L, R, { v });
    const root = E.root!;
    const paren = groupsOf([...L, ...R]).length > 0;
    /** 1つ前の式 */
    let p: [Item[], Item[]] = [[...L], [...R]];
    let mode = '';
    const enter = (m: 'main' | 'clear' | 'open', desc: string, text: string = eqMx(p[0], p[1])): void => {
      if (m === mode) return;
      mode = m;
      if (m === 'main') {
        /* 問いは LinEq が作る。空で1回動かして、問いだけをもらう */
        const dry = new Tap(() => undefined);
        new LinEq(p[0], p[1], { v }).solve(dry, { fold: true });
        /* もう y＝… の形なら、「解く」ではなく「計算する」 */
        const calcOnly = isAlone(p[0], v) || isAlone(p[1], v);
        /* 4x＝12 のように、あとはわるだけのとき。4x を「4 と x をたしたもの」と見て、4 をひいてしまうまちがい */
        const [xt, nt] = ([...p[0], ...p[1]] as Term[]).sort((a, b) => Number(!isV(a)) - Number(!isV(b)));
        const minus = p[0].length === 1 && p[1].length === 1 && xt.k === 't' && nt.k === 't' && !isV(nt) && !qeq(xt.c, Q1) && xt.c.d === 1;
        this.open({
          label: `${vt(v)} を求める`,
          goal: `${vt(v)} の値を求める`,
          desc: `$${v}=${nMx(root)}$`,
          quiz: dry.quiz.flatMap((q) =>
            calcOnly
              ? choose(`$${text}$ を計算すると、どれ？`, q.ok, [...(o.slips ?? []), [`$${v}=${nMx(qneg(root))}$`, '符号を、もう一度見てみよう']])
              : choose(`$${text}$ を解くと、どれ？`, q.ok, [
                  ...q.ng.map((n): [string, string] => [n.a, n.why.replace('もう一度たしかめよう', 'もう一度見てみよう')]),
                  minus && [`$${v}=${nMx(qsub(nt.c, xt.c))}$`, `$${termMx(xt)}$ は $${nMx(xt.c)}×${v}$ のこと。ひくのではなく、わるよ`],
                ]),
          ),
        });
      } else if (m === 'open') {
        /* 代入したかっこをはずす手は、まちがいがいちばん多い所。まとまりと問いを分ける */
        const g = groupsOf([...p[0], ...p[1]]).sort((a, b) => a.c.n - b.c.n)[0];
        this.open({ label: 'かっこをはずす', goal: '分配法則で、かっこをはずす', desc, quiz: quizExpand(p[0].includes(g) ? p[0] : p[1], g) });
      } else {
        this.open({
          label: '分母をはらう',
          goal: '分母をはらって、整数だけの式にする',
          desc,
          quiz: choose('分母をはらうと、どれ？', `$${eqMx(E.L, E.R)}$`, [
            [`$${eqMx(E.L, p[1])}$`, '右辺にも、同じ数をかけよう'],
            [`$${eqMx(E.L.map((t, i) => (t.k === 't' && p[0][i]?.k === 't' && p[0][i].c.d === 1 ? p[0][i] : t)), E.R)}$`, '整数の項にも、同じ数をかけるよ'],
          ]),
        });
      }
    };
    if (o.head) {
      enter('main', '', o.show);
      o.head();
    }
    const tap = new Tap((s) => {
      const { label = '計算する', desc = '', ...rest } = s;
      const times = /^両辺を.*倍$/.test(label);
      enter(label === 'かっこをはずす' ? 'open' : paren && times ? 'clear' : 'main', desc, mode ? undefined : o.show);
      this.focus('w', { L: p[0], R: p[1] }, { label: times ? `${label}する` : label, desc });
      this.put(this.S.lineOf({ L: E.L, R: E.R }), { label: times ? `${label}する` : label, desc, ...rest }, { at: label === 'かっこをはずす' ? 'open' : 'solve', work: { L: E.L, R: E.R }, merge: rest.merge ?? {} });
      p = [[...E.L], [...E.R]];
    });
    E.solve(tap, { fold: true });
    /* 1手も要らなかった（もう x＝4 の形だった）ときは、まとまりを作らない */
    this.pend = null;
    return E.R[0] as Term;
  }

  /** y＝−[8/3]+4 のように、右辺が分数や小数のたし算・ひき算だけになったとき。分数は、通分して分子どうしを計算する */
  private sumNums(L: readonly Item[], R: readonly Item[], v: string, o: { head?: () => void; show?: string; slips?: readonly [string, string][] }): Term {
    const { S } = this,
      left = isAlone(L, v),
      one = (left ? L : R) as Term[],
      ns = (left ? R : L) as Term[];
    const D = ns.reduce((d, t) => lcm(d, t.c.d), 1),
      tops = ns.map((t) => (t.c.n * D) / t.c.d),
      top = tops.reduce((s, n) => s + n, 0),
      sum = term1(Q(top, D)),
      ans = `$${v}=${nMx(sum.c)}$`;
    const line = (m: string): Line => (left ? eq(cards(one, S.look), m) : eq(m, cards(one, S.look)));
    /* 約分しないで書く分数 */
    const frac = (n: number, first: boolean): string => `${n < 0 ? '-' : first ? '' : '+'}[${Math.abs(n)}/${D}]`;
    this.open({
      label: `${vt(v)} を求める`,
      goal: `${vt(v)} の値を求める`,
      desc: ans,
      quiz: choose(`$${o.show ?? eqMx(L, R)}$ を計算すると、どれ？`, ans, [...(o.slips ?? []), [`$${v}=${nMx(qneg(sum.c))}$`, '符号を、もう一度見てみよう']]),
    });
    o.head?.();
    /* 小数と整数だけなら、通分は要らない */
    const dec = ns.every((t) => t.dec || t.c.d === 1);
    if (!dec && ns.some((t) => t.c.d !== D)) {
      const ch = ns.map((t, i) => (t.c.d === D ? '' : `$${nMx(t.c, !!t.dec)}=${frac(tops[i], true)}$`)).filter(Boolean);
      this.put(
        line(ns.map((t, i) => `&c@${t.id}{${frac(tops[i], i === 0)}}`).join('')),
        {
          label: '通分する',
          desc: `分母を $${D}$ にそろえる。${ch.join('、')}`,
          merge: {},
          why: why('なぜ、分母をそろえるの？', '分母が同じ分数は、**分子どうし**をたしたり、ひいたりできる。', [{ lines: [calc0(plainMx(ns)), calc(tops.map((n, i) => frac(n, i === 0)).join(''))], note: '分母と分子に同じ数をかけても、大きさは変わらない' }]),
        },
        { at: 'solve', work: { L: [...L], R: [...R] } },
      );
    }
    const terms = tops.map((n, i) => `${i && n >= 0 ? '+' : ''}${n}`).join('');
    this.put(
      line(cards([sum], S.look)),
      {
        label: '計算してまとめる',
        desc: dec ? `$${plainMx(ns)}=${nMx(sum.c, true)}$${sum.c.d === 1 ? '' : `。分数で書くと $${nMx(sum.c)}$`}` : `分子どうしを計算する。$${terms}=${top}$${sum.c.d === D ? '' : `、$${frac(top, true)}=${nMx(sum.c)}$`}`,
        merge: { [sum.id]: ns.map((t) => t.id) },
      },
      { at: 'solve', work: { L: left ? [...L] : [sum], R: left ? [sum] : [...R] }, merge: { [sum.id]: ns.map((t) => t.id) } },
    );
    return sum;
  }

  /** 分かった値 x を、もう一方の式に入れて、残りの文字 w を求める。use を書くと、その式に入れる */
  private back(v: string, w: string, x: Term, use?: 0 | 1): void {
    const { S } = this,
      val = x.c,
      y = S.root![w];
    this.known[v] = val;
    const vals = { [v]: val };
    /* 計算しやすい式：w＝… の形のもの → もう一方の文字の係数が 1 のもの → 係数が小さいもの */
    const isSolved = (i: 0 | 1): boolean => isAlone(this.E[i].L, w) || isAlone(this.E[i].R, w);
    const score = (i: 0 | 1): number => {
      const e = this.E[i],
        cw = qabs(qsub(coefIn(e.L, w), coefIn(e.R, w))),
        cv = qsub(coefIn(e.L, v), coefIn(e.R, v));
      if (cw.n === 0) return 1e9;
      const alone = isSolved(i);
      const frac = [...e.L, ...e.R].some((t) => t.k === 'g' || t.c.d !== 1) ? 60 : 0;
      return (alone ? -20 : 0) + frac + (qeq(cw, Q1) ? 0 : 12) + qnum(cw) + Math.abs(qnum(cv)) + (qmul(cv, val).d !== 1 ? 25 : 0);
    };
    const j = use ?? (score(0) <= score(1) ? 0 : 1);
    /* 代入した式の数が、そのまま値になったとき（x−1＝0 → x＝1）は、札の id がぶつかる。これから入れる式のほうを、新しい id にする */
    const ren = <T extends Item>(its: readonly T[]): T[] => its.map((t) => ({ ...t, ...(t.id === x.id ? { id: tid() } : {}), ...(t.k === 'g' ? { ts: ren(t.ts) } : {}) }));
    const e: SimEq = { ...this.E[j], L: ren(this.E[j].L), R: ren(this.E[j].R) };
    const xs = nMx(val);
    const hot = [...expandAll(e.L), ...expandAll(e.R)].filter((t) => monoKey(t.m) === `${v}1`).map((t) => t.id);
    let n1 = 0;
    const put = (_: string, q: Rat): string => {
      const n = n1++;
      return `&c@${n ? `${x.id}-${n}` : x.id}{${nMx(q)}}`;
    };
    const after = eq(plugMx(e.L, vals, S.look, put), plugMx(e.R, vals, S.look, put), '=', { tag: e.tag });
    const label = `${vt(v)} の値を代入する`,
      desc = `${e.tag}の $${v}$ に $${xs}$ を入れる`;
    this.open({
      label,
      goal: `もう1つの文字 ${vt(w)} も求める`,
      desc,
      quiz: choose(`$${v}=${xs}$ がわかった。次は、どうする？`, `${e.tag}の $${v}$ に $${xs}$ を入れて、$${w}$ を求める`, [
        [`答えは $${v}=${xs}$。これで終わり`, `$${w}$ の値が、まだ分からないよ。答えは $${S.vars[0]}$ と $${S.vars[1]}$ の組`],
        [`${e.tag}の $${w}$ に $${xs}$ を入れる`, `$${xs}$ は、どちらの文字の値だったかな`],
        [`$${w}$ も $${xs}$ にする`, `$${S.vars[0]}$ と $${S.vars[1]}$ は、ちがう文字。同じ値とは限らないよ`],
      ]),
    });
    /* 途中：入れる式の下に、x＝4 がならぶ → 4 の札が、上の式の x の場所へとんでいく（上の式は動かないので、どこが変わったか分かる） */
    this.put([S.lineOf(e, hot), eq(`&${S.look({ [v]: 1 })}{${v}}`, `&c@${x.id}{${xs}}`)], { label, desc, mid: true, merge: {} }, { at: 'meet', on: j, hot });
    this.put(after, { label, desc, merge: {}, why: whyEither(v, w, val, y, this.E, this.scaled, isSolved(j) ? e.tag : null) }, { at: 'back', on: j, hot, work: { L: e.L, R: e.R } });
    /* 入れた数のかけ算を計算して、w だけの方程式にする */
    const merge: Record<string, string[]> = {},
      says: string[] = [];
    let n2 = 0,
      times = false,
      zero = false;
    /** 0 になった項は書かない（−3×0+y → y） */
    const slim = <T extends Item>(its: readonly T[]): T[] => {
      const r = drop0(its);
      if (r.length < its.length) zero = true;
      return r;
    };
    const calcd = (its: readonly Item[]): Item[] =>
      slim(its.map((t): Item => {
        if (t.k === 'g') return { ...t, ts: calcd(t.ts) as Term[] };
        if (monoKey(t.m) !== `${v}1`) return t;
        const id = n2 ? `${x.id}-${n2}` : x.id;
        n2++;
        const r = term1(qmul(t.c, val), {}, !!t.dec);
        /* 1倍なら計算は要らない。同じ札のまま */
        if (qeq(t.c, Q1) || (qeq(t.c, Q(-1)) && val.n >= 0)) return { ...r, id };
        merge[r.id] = [t.id, id];
        if (qeq(t.c, Q(-1))) merge[r.id] = [id];
        if (!qeq(t.c, Q(-1))) times = true;
        says.push(`$${plugMx([t], vals)}=${qeq(t.c, Q(-1)) ? sPlus(r.c) : nMx(r.c, !!t.dec)}$`);
        return r;
      }));
    const L = calcd(e.L),
      R = calcd(e.R);
    const left = new Set([...L, ...R].flatMap((t) => (t.k === 'g' ? [t.id, ...t.ts.map((u) => u.id)] : [t.id])));
    for (const id of Object.keys(merge)) if (!left.has(id)) delete merge[id];
    const show = `${plugMx(e.L, vals)}=${plugMx(e.R, vals)}`;
    const head = says.length || zero
      ? (): void =>
          this.put(
            S.lineOf({ L, R }),
            {
              label: !says.length ? '0 をはぶく' : times ? 'かけ算をする' : 'かっこをはずす',
              desc: `${says.join('、')}${says.length && zero ? '。' : ''}${zero ? '$0$ は、たしてもひいても値が変わらないので、書かない' : ''}`,
              merge,
              why: !says.length
                ? why('0 は、書かなくていいの？', '$0$ をたしても、ひいても、数は**変わらない**。だから、$0$ の項ははぶいてよい。', [{ lines: [ctr(show), ctr(eqMx(L, R))], note: '残った文字は1つだけになった' }])
                : times
                ? why('ここは、何をしているの？', `$${v}$ の場所に数が入ったので、**先にかけ算**を計算して、数の項にする。`, [{ lines: [ctr(show), ctr(eqMx(L, R))], note: '残った文字は1つだけ。1年生の方程式と同じ形になった' }])
                : why('かっこをはずすと、符号はどうなるの？', '負の数を**ひく**ことは、正の数を**たす**ことと同じ。', [{ lines: [ctr(show), ctr(eqMx(L, R))], note: '残った文字は1つだけ。1年生の方程式と同じ形になった' }]),
            },
            { at: 'calc', on: j, work: { L, R }, merge },
          )
      : undefined;
    const g = R.length === 1 && R[0].k === 'g' && R[0].over && L.length === 1 ? R[0] : null;
    /* y＝3×2−5 のような形で多いまちがい：たし算・ひき算を先にする、数の符号を見おとす */
    const slips: [string, string][] = [];
    const side = isAlone(e.L, w) ? e.R : isAlone(e.R, w) ? e.L : [];
    if (side.length === 2 && side.every((t) => t.k === 't')) {
      const [p, q] = side as Term[],
        first = monoDeg(p.m) > 0;
      const a = (first ? p : q).c,
        k = (first ? q : p).c;
      if (qabs(a).n !== qabs(a).d) slips.push([`$${w}=${nMx(first ? qmul(a, qadd(val, k)) : qmul(qadd(k, a), val))}$`, 'かけ算を、先に計算しよう']);
      const tail = first ? nMx(qabs(k)) : plugMx([term1(qabs(a), { [v]: 1 })], vals);
      slips.push([`$${w}=${nMx(first ? qsub(qmul(a, val), k) : qsub(k, qmul(a, val)))}$`, `$${tail}$ を、${(first ? k : a).n < 0 ? 'たして' : 'ひいて'}いないかな`]);
    }
    const yt = g ? this.numFrac(w, L[0] as Term, g, show, head) : this.solveOne(L, R, w, { ...(head ? { head } : {}), show, slips });
    this.known[w] = yt.c;
    this.finish(v, x, w, yt);
  }

  /** x＝(7−3)/2 のように、右辺が数だけの分数になったとき。分子を計算してから、わる */
  private numFrac(w: string, wt: Term, g: Group, show: string, head?: () => void): Term {
    const S = this.S,
      top = g.ts.reduce((s, t) => qadd(s, t.c), Q0),
      num = term1(top),
      ans = term1(qmul(top, g.c)),
      left = cards([wt], S.look);
    this.open({
      label: `${vt(w)} を求める`,
      goal: `${vt(w)} の値を求める`,
      desc: `$${w}=${nMx(ans.c)}$`,
      quiz: choose(`$${show}$ を計算すると、どれ？`, `$${w}=${nMx(ans.c)}$`, [
        [`$${w}=${nMx(top)}$`, `分母の $${g.c.d}$ で、わるのをわすれていないかな`],
        ans.c.n !== 0 && [`$${w}=${nMx(qneg(ans.c))}$`, '分子の符号を、もう一度見てみよう'],
      ]),
    });
    head?.();
    if (g.ts.length > 1) this.put(eq(left, `[${card(num, S.look)}/${g.c.d}]`), { label: '分子を計算する', desc: `$${plainMx(g.ts)}=${nMx(top)}$`, merge: { [num.id]: g.ts.map((t) => t.id) } }, { at: 'solve', work: { L: [wt], R: [ans] } });
    this.put(eq(left, cards([ans], S.look)), { label: ans.c.d === 1 ? 'わり算をする' : '約分する', desc: `$[${nMx(top)}/${g.c.d}]=${nMx(ans.c)}$`, merge: { [ans.id]: [num.id] } }, { at: 'solve', work: { L: [wt], R: [ans] } });
    return ans;
  }

  /** 答えを組で書く */
  private finish(v: string, x: Term, w: string, y: Term): void {
    if (this.o.pair === false) return;
    const { S } = this,
      [p, q] = S.vars,
      r = S.root!;
    const desc = `$${p}=${nMx(r[p])}$ と $${q}=${nMx(r[q])}$ の組は、${S.tags[0]}も${S.tags[1]}も成り立たせる`;
    this.open({ label: '答えを組で書く', goal: `${vt(p)} と ${vt(q)} の値を、組にして答える`, desc, quiz: this.quizPair() });
    this.put(S.pair({ [v]: x.id === y.id ? tid() : x.id, [w]: y.id }), { label: '答えを組で書く', desc, merge: {}, why: whyPair(S) }, { at: 'done' });
  }
  /** 0＝k になったとき */
  private end(k: Rat): void {
    const S = this.S,
      no = k.n !== 0,
      [v, w] = S.vars,
      ks = nMx(k);
    const label = no ? '解はない' : '解は無数にある';
    const desc = no ? `$0=${ks}$ は成り立たない。だから、2つの式を両方とも成り立たせる組はない` : `$0=0$ は、いつでも成り立つ。2つの式は同じ式なので、解は無数にある`;
    this.open({
      label,
      goal: `0＝${ks.replace('-', '−')} の意味を考える`,
      desc,
      quiz: choose(`$0=${ks}$ になった。どういうこと？`, no ? '両方の式を成り立たせる組は、1つもない' : '2つの式は同じ式。合う組は、いくらでもある', [
        no ? [`$${v}=0$、$${w}=${ks}$ という意味`, `文字は、もう消えているよ。$0$ と $${ks}$ は等しいかな`] : [`$${v}=0$、$${w}=0$ という意味`, '文字は、もう消えているよ。$0=0$ は、いつでも正しい式'],
        no ? ['成り立つ組が、いくらでもある', `$0$ と $${ks}$ は等しくないよ`] : ['成り立つ組は、1つもない', '$0=0$ は、正しい式だよ'],
        ['計算を、どこかでまちがえた', 'まちがいではないよ。こうなる組み合わせもあるんだ'],
      ]),
    });
    this.put(eq('&c@zz{0}', `&c@${tid()}{${ks}}`), { label, desc, why: no ? whyNone(S, k) : whyMany(S) }, { at: no ? 'none' : 'many' });
  }

  /* ---- 文字が1つしかない式があるとき ---- */

  private single(i: 0 | 1, v: string): void {
    const S = this.S,
      w = S.vars[S.vars[0] === v ? 1 : 0],
      j = other(i);
    const only = (n: 0 | 1, u: string, other1: string): Term => {
      this.flat(n);
      /* 整理すると消える文字がまじっているとき（x+2y=2y+3 など） */
      if ([...this.E[n].L, ...this.E[n].R].some((t) => t.k === 't' && monoKey(t.m) === `${other1}1`)) this.arrange(n);
      const f = this.E[n];
      const num = [f.L, f.R].find((s) => s.length === 1 && s[0].k === 't' && !isV(s[0])),
        let1 = [f.L, f.R].find((s) => s.length === 1 && s[0].k === 't' && monoKey(s[0].m) === `${u}1` && qeq(s[0].c, Q1));
      if (num && let1) return num[0] as Term;
      /* その式がもう1行で出ていれば、そのまま解く手に入る */
      this.alone = this.alone === n ? 'w' : null;
      return this.solveOne(f.L, f.R, u);
    };
    const x = only(i, v, w);
    /* もう一方の式にも v が無ければ（x＝3 と y＝2x+1 ではなく、x＝3 と 2y＝8 のとき）、代入せずに、そのまま解く */
    if (S.std[j][S.vars[0] === v ? 0 : 1].n === 0) {
      this.known[v] = x.c;
      const y = only(j, w, v);
      this.known[w] = y.c;
      this.finish(v, x, w, y);
      return;
    }
    this.flat(j);
    this.back(v, w, x, j);
  }

  /* ---- 代入法 ---- */

  private bySub(): void {
    const S = this.S;
    let plan = S.direct();
    if (!plan) {
      /* 係数が 1 の文字があれば、それを「＝」の形にする。なければ、いちばん小さい係数の文字 */
      this.flat(0);
      this.flat(1);
      const cand = ([0, 1] as const).flatMap((i) =>
        S.vars.map((w) => {
          const c = qsub(coefIn(this.E[i].L, w), coefIn(this.E[i].R, w));
          return { i, w, c, sc: qeq(c, Q1) ? 0 : qeq(c, Q(-1)) ? 1 : 2 + Math.abs(qnum(c)) };
        }),
      );
      const m = cand.filter((x) => x.c.n !== 0).sort((a, b) => a.sc - b.sc)[0];
      plan = { i: m.i, w: m.w, c: Q1, direct: false };
    } else {
      /* 代入する式の右がわ・代入される式を、先に整えておく（y＝0.5x+1 のような形は、そのままでよい） */
      if (groupsOf([...this.E[plan.i].L, ...this.E[plan.i].R]).length) this.flat(plan.i);
      const f = this.E[other(plan.i)];
      if ([...f.L, ...f.R].some((t) => t.k === 'g' || t.c.d !== 1)) this.flat(other(plan.i));
    }
    const { i, w } = plan,
      j = other(i),
      v = S.vars[S.vars[0] === w ? 1 : 0];
    if (!plan.direct) this.isolate(i, w);
    const src = this.E[i],
      dst = this.E[j];
    const isW = (s: readonly Item[]): boolean => s.length === 1 && s[0].k === 't' && monoKey(s[0].m) === `${w}1`;
    const wt = (isW(src.L) ? src.L[0] : src.R[0]) as Term,
      body = isW(src.L) ? src.R : src.L;
    const c = wt.c,
      cw = coefMx(c, w),
      side = isW(src.L) ? '右辺' : '左辺';
    const inDst = [...dst.L, ...dst.R].filter((t): t is Term => t.k === 't' && monoKey(t.m) === `${w}1`);
    const terms: Term[] = flatOnly(body) ? body : (body[0] as Group).ts;
    const bodyTxt = plainMx(body);
    /* 1) どの式を、どこに入れるか */
    if (!this.fold) {
      const hot = [...terms.map((t) => t.id), ...inDst.map((t) => t.id)];
      const desc = `${src.tag}から、$${cw}$ と $${bodyTxt}$ は同じ数。${dst.tag}の $${cw}$ を、$${bodyTxt}$ に置きかえる`;
      this.open({
        label: '代入する式を決める',
        goal: `代入法で、${vt(w)} を消す`,
        desc,
        quiz: choose(`${dst.tag}の $${cw}$ を、何に置きかえる？`, `$${bodyTxt}$`, [
          terms.length > 1 && [`$${termMx(terms[0])}$`, `$${cw}$ と等しいのは、${src.tag}の${side}**全体**だよ`],
          terms.length > 1 && [`$${termMx(terms[1])}$`, `$${cw}$ と等しいのは、${src.tag}の${side}**全体**だよ`],
          [`$${coefMx(qneg(c), w)}$`, `${src.tag}を見て、$${cw}$ と等しいものをさがそう`],
        ]),
      });
      this.put(this.both(hot), { label: '代入する式を決める', desc, merge: {}, why: whySame(c, w, body, dst) }, { at: 'pick', hot, on: i });
    }
    /* 2) 代入する */
    const alone = inDst.length === 1 && qeq(inDst[0].c, c) && (isW(dst.L) || isW(dst.R));
    /* y＝2x のように、入れる式が1つの項だけのとき（かっこではなく、× で書く） */
    const solo = !alone && flatOnly(body) && terms.length === 1;
    /** 入れた項（写し） → もとの項。もとの式は残って、その写しが、文字の場所へとんでいく */
    const copy: Record<string, string[]> = {};
    const swapIn = (its: readonly Item[]): Item[] =>
      its.flatMap((t): Item[] => {
        if (t.k !== 't' || monoKey(t.m) !== `${w}1`) return [t];
        const k = qdiv(t.c, c);
        const ts = terms.map((u) => {
          const id = tid();
          copy[id] = [u.id];
          return { ...u, id };
        });
        if (alone) return flatOnly(body) ? ts : [{ ...(body[0] as Group), id: tid(), ts }];
        if (solo && qeq(qabs(k), Q1) && ts[0].c.n > 0) return [{ ...ts[0], c: qmul(k, ts[0].c) }];
        const over = !flatOnly(body);
        return [{ k: 'g', id: t.id, c: over ? qmul(k, (body[0] as Group).c) : k, m: {}, ts, ...(over ? { over: true } : {}) }];
      });
    let work = { L: swapIn(dst.L), R: swapIn(dst.R) };
    const main = groupsOf([...work.L, ...work.R])[0];
    /** 2×2x や −(−2x) の書き方。look を渡すと札にする */
    const times = (g: Group, lead: boolean, look?: (m: Mono) => TermKind): string => {
      const u = g.ts[0],
        a = qabs(g.c),
        s = g.c.n < 0 ? '-' : lead ? '' : '+',
        t = look ? card(u, look) : termMx(u),
        p = u.c.n < 0 ? `(${t})` : t;
      return qeq(a, Q1) ? s + p : `${s}${look ? `@${g.id}{${nMx(a)}}` : nMx(a)}×${p}`;
    };
    const one = (t: Item, n: number, look?: (m: Mono) => TermKind): string => (t.k === 't' ? (look ? `&${look(t.m)}@${t.id}{${termMx(t, n === 0)}}` : termMx(t, n === 0)) : solo ? times(t, n === 0, look) : '');
    const write = (its: readonly Item[], look?: (m: Mono) => TermKind): string => (solo ? its.map((t, n) => one(t, n, look)).join('') : look ? cards(its, look) : plainMx(its));
    const text = `${write(work.L)}=${write(work.R)}`;
    const where = `${dst.tag}の $${cw}$ の場所に、$${bodyTxt}$ を`;
    const desc = main && !solo ? `${where}**かっこをつけて**入れる` : `${where}入れる`;
    /* まちがいの形：かっこが無い／文字が残っている／式の一部だけを入れた */
    const bad = (f: (g: Group, lead: boolean) => string): string => {
      const s = (its: readonly Item[]): string => its.map((t, n) => (t === main ? f(main, n === 0) : t.k === 't' ? termMx(t, n === 0) : plainMx([t]))).join('');
      return `$${s(work.L)}=${s(work.R)}$`;
    };
    const k1 = main ? main.c : Q1,
      ks = qeq(qabs(k1), Q1) ? '' : nMx(qabs(k1)),
      hd = (lead: boolean): string => (k1.n < 0 ? '-' : lead ? '' : '+') + ks;
    /** 代入される式の項を、1つずつ書きかえた形（まちがいの選択肢に） */
    const redo = (f: (t: Term, lead: boolean) => string | null): string => {
      const s = (its: readonly Item[]): string => its.map((t, n) => (t.k === 't' ? (f(t, n === 0) ?? termMx(t, n === 0)) : plainMx([t]))).join('');
      return `$${s(dst.L)}=${s(dst.R)}$`;
    };
    const mine = (t: Term): boolean => monoKey(t.m) === `${w}1`,
      sgn = (t: Term, lead: boolean): string => (t.c.n < 0 ? '-' : lead ? '' : '+');
    const ng: [string, string][] = !main
      ? alone
        ? [
            [`$${text.replace('=', '+')}=0$`, `$${cw}$ の場所を、式に置きかえるだけだよ`],
            [`$${cw}=${text.split('=')[1]}$`, `$${cw}$ が消えるように、置きかえよう`],
          ]
        : [
            ...(qeq(c, Q1) ? [] : ([[redo((t, lead) => (mine(t) ? `${sgn(t, lead)}${nMx(qabs(t.c))}×${termMx(terms[0])}` : null)), `$${cw}$ **まるごと**が、$${bodyTxt}$ と等しい。$${nMx(c)}$ は、もう残らないよ`]] as [string, string][])),
            [redo((t, lead) => (isV(t) && !mine(t) ? termMx({ ...terms[0], c: qmul(terms[0].c, t.c) }, lead) : null)), `置きかえるのは、$${cw}$ のほうだよ`],
            [`$${cw}=${text.split('=')[1]}$`, `$${cw}$ が消えるように、置きかえよう`],
          ]
      : solo
        ? [
            ...(ks ? ([[bad((g, lead) => (lead ? termMx(g.ts[0]) : `+${terms[0].c.n < 0 ? `(${termMx(g.ts[0])})` : termMx(g.ts[0])}`)), `$${coefMx(qmul(k1, c), w)}$ は、$${cw}$ の $${nMx(k1)}$ 倍だよ`]] as [string, string][]) : []),
            ...(terms[0].c.n < 0 ? ([[bad((g, lead) => `${hd(lead)}${ks ? '×' : ''}${termMx(neg(g.ts[0]))}`), `入れるのは $${termMx(terms[0])}$。符号を落としていないかな`]] as [string, string][]) : []),
            [bad((g, lead) => `${termMx({ ...inDst[0], c: qmul(k1, c) }, lead)}×${g.ts[0].c.n < 0 ? `(${termMx(g.ts[0])})` : termMx(g.ts[0])}`), `$${w}$ は消えて、その場所に式が入るよ`],
            ...(ks && terms[0].c.n > 0 && terms[0].c.d === 1 ? ([[bad((g, lead) => `${hd(lead)}${nMx(g.ts[0].c)}${v}`), `$${ks}$ と $${termMx(terms[0])}$ のあいだには、$×$ があるよ`]] as [string, string][]) : []),
          ]
        : [
            ...(!qeq(k1, Q1) && terms.length > 1 && !main.over ? ([[bad((g, lead) => `${hd(lead)}${ks ? '×' : ''}${plainMx(g.ts)}`), `かっこが無いと、後ろの $${termMx(terms[1])}$ に $${ks ? nMx(k1) : '-'}$ がかからないよ`]] as [string, string][]) : []),
            [bad((g, lead) => `${hd(lead)}${w}(${plainMx(g.ts)})`), `$${cw}$ は消えて、その場所に式が入るよ`],
            ...(terms.length > 1 ? ([[bad((g, lead) => (ks ? `${hd(lead)}×${termMx(g.ts[0])}` : termMx({ ...g.ts[0], c: qmul(g.ts[0].c, k1) }, lead))), `$${bodyTxt}$ を、**まるごと**入れよう`]] as [string, string][]) : []),
          ];
    this.open({
      label: `${vt(cw)} に代入する`,
      goal: `${vt(w)} を消して、${vt(v)} だけの式にする`,
      desc,
      quiz: choose(`${dst.tag}の $${cw}$ に $${bodyTxt}$ を代入すると、どれ？`, `$${text}$`, ng),
    });
    /** ＝ をそろえずに、まん中に置いた行。n は、何行めか（＝ の id を、行ごとに変える） */
    const free = (n: number, L: string, R: string, hot: ReadonlySet<string> = new Set()): Line => ctr(deco(mx(`${L}@EQ${n || ''}{=}${R}`), hot, 'hl'));
    const [wl, wr] = [write(work.L, S.look), write(work.R, S.look)];
    /* 片方の辺が長いと、＝ をまん中にそろえたとき、長い辺が半分の幅に入るまで字が小さくなる。この行の次は、目印（×6 など）も移項も無いので、そろえなくてよい */
    const line = Math.max(mWidth(mx(wl)), mWidth(mx(wr))) > 6.6 ? free(0, wl, wr) : eq(wl, wr);
    const reason = alone ? whyChain(cw, bodyTxt, plainMx(isW(dst.L) ? dst.R : dst.L), src.tag, dst.tag) : solo ? (main ? whySolo(k1, cw, w, coefMx(qmul(k1, c), w), terms[0], S.look) : whyPut(cw, bodyTxt, w, v, eqMx(dst.L, dst.R), text)) : whyParen(k1, cw, w, terms, S.look);
    const view = { on: j, work, hot: inDst.map((t) => t.id), merge: copy };
    if (this.fold) this.put(line, { label: '代入する', desc, merge: copy, why: reason }, { at: 'plug', ...view });
    else {
      /* 途中：もとの式を残したまま、その写しが、もう一方の式の文字の場所に入る（わくは、入ったばかりの項）→ 代入した式だけを残す */
      const into = new Set(Object.keys(copy));
      this.put(
        [0, 1].map((n) => (n === i ? free(n, cards(src.L, S.look), cards(src.R, S.look)) : free(n, wl, wr, into))),
        { label: '代入する', desc, mid: true, merge: copy },
        { at: 'plug', ...view },
      );
      this.put(line, { label: '代入する', desc, merge: {}, why: reason }, { at: 'only', work });
    }
    /* 2×2x を 4x にする */
    if (solo && main) {
      const merge: Record<string, string[]> = {},
        says: string[] = [];
      const f = (its: readonly Item[]): Item[] =>
        its.map((t) => {
          if (t.k !== 'g') return t;
          const n = term1(qmul(t.c, t.ts[0].c), t.ts[0].m);
          merge[n.id] = qeq(qabs(t.c), Q1) ? [t.ts[0].id] : [t.id, t.ts[0].id];
          says.push(`$${times(t, true)}=${termMx(n)}$`);
          return n;
        });
      work = { L: f(work.L), R: f(work.R) };
      const d = says.join('、');
      const rows = says.map((x) => ctr(x.replace(/\$/g, '')));
      if (qeq(qabs(k1), Q1)) {
        /* −(−2y) は、かけ算ではなく、かっこをはずすだけ */
        this.open({ label: 'かっこをはずす', goal: 'かっこをはずして、1つの項にする', desc: d });
        this.put(S.lineOf(work), { label: 'かっこをはずす', desc: d, merge, why: why('かっこをはずすと、符号はどうなるの？', k1.n < 0 ? 'かっこの前が $-$ のときは、中の符号が**反対**になる。' : 'かっこの前に何も無いか $+$ のときは、中の符号は**そのまま**。', [{ lines: rows, note: k1.n < 0 ? '負の数をひくことは、正の数をたすことと同じ' : 'かっこが無くても、意味は変わらない' }]) }, { at: 'open', work, merge });
      } else {
        this.open({ label: 'かけ算をする', goal: '数どうしをかけて、1つの項にする', desc: d });
        this.put(S.lineOf(work), { label: 'かけ算をする', desc: d, merge, why: why('ここは、何をしているの？', '文字の前の数どうしをかけて、**1つの項**にする。', [{ lines: rows, note: '文字は、そのまま残る' }]) }, { at: 'open', work, merge });
      }
    }
    if (!S.root) {
      this.vanish(work, v);
      return;
    }
    const x = this.solveOne(work.L, work.R, v);
    this.back(v, w, x, qeq(c, Q1) ? i : undefined);
  }

  /** w＝… の形にする */
  private isolate(i: 0 | 1, w: string): void {
    const tag = this.E[i].tag;
    let L = drop0(this.E[i].L as Term[]),
      R = drop0(this.E[i].R as Term[]);
    const isW = (t: Term): boolean => monoKey(t.m) === `${w}1`,
      isNum = (t: Term): boolean => !isV(t) && t.c.n !== 0,
      isO = (t: Term): boolean => isV(t) && !isW(t) && t.c.n !== 0;
    /* w が右辺だけにあれば、先に左右を入れかえる */
    const right = !L.some(isW) && R.some(isW);
    const [l0, r0] = right ? [R, L] : [L, R];
    /** 右辺は、文字の項を先に、数を後に（x＝3y−5 の形） */
    const mv = (f: (t: Term) => Term): [Term[], Term[]] => [[...l0.filter(isW), ...r0.filter(isW).map(f)], drop0([...r0.filter(isO), ...l0.filter(isO).map(f), ...r0.filter(isNum), ...l0.filter(isNum).map(f)])];
    /** 最後に w の係数でわった形 */
    const fin = ([l, r]: [Term[], Term[]]): Item[] => {
      const c = sumLike(l).ts[0].c,
        ts = sumLike(r).ts;
      if (c.n === 0) return ts;
      const all = ts.map((t) => ({ ...t, c: qdiv(t.c, c) }));
      return all.every((t) => t.c.d === 1) ? all : [{ k: 'g', id: tid(), c: Q(1, Math.abs(c.n)), m: {}, ts: c.n < 0 ? ts.map(neg) : ts, over: true }];
    };
    const good = fin(mv(neg)),
      bad = fin(mv((t) => t));
    this.open({
      label: `${vt(w)}＝… の形にする`,
      goal: `代入できるように、${tag}を ${vt(w)}＝… の形に変える`,
      desc: `$${w}=${plainMx(good)}$`,
      quiz: choose(`${tag}を、$${w}$＝… の形にすると、どれ？`, `$${w}=${plainMx(good)}$`, [
        [`$${w}=${plainMx(bad)}$`, '＝ をこえて動かした項は、符号が変わるよ'],
        [`$${w}=${plainMx(good.map((t) => ({ ...t, c: qneg(t.c) }) as Item))}$`, '右辺の符号を、もう一度見てみよう'],
      ]),
    });
    const put = (label: string, desc: string, s: StepOpt, at1: SimulAt): void => {
      this.focus(i, this.E[i], { label, desc });
      this.E[i] = { L, R, tag };
      this.put(this.S.lineOf(this.E[i]), { label, desc, merge: {}, ...s }, { at: at1, on: i, ...(s.merge ? { merge: s.merge } : {}) });
    };
    if (right) {
      const p = eqMx(L, R);
      [L, R] = [R, L];
      put('左右を入れかえる', '等式は、左辺と右辺を入れかえても成り立つ', { why: whySwap(p, eqMx(L, R)) }, 'swap');
    }
    const go = [...L.filter((t) => isO(t) || isNum(t)), ...R.filter(isW)];
    if (go.length) {
      const p: [Term[], Term[]] = [L, R];
      [L, R] = mv(neg);
      put('移項する', `${go.map((t) => `$${termMx(t)}$`).join('、')} を移項して、左辺を $${w}$ の項だけにする`, { over: go.map((t) => t.id), why: whyMove(p[0], p[1], go[0]) }, 'form');
    }
    const a = sumLike(L),
      d = sumLike(R);
    if (Object.keys({ ...a.merge, ...d.merge }).length) {
      const p = eqMx(L, R);
      [L, R] = [a.ts, d.ts];
      put('計算してまとめる', '同じ文字の項・数の項を、それぞれまとめる', { merge: { ...a.merge, ...d.merge }, why: why('ここは、何をしているの？', '左辺の中、右辺の中だけの**ふつうの計算**。文字の部分が同じ項は、係数をたしてまとめる。', [{ lines: [ctr(p), ctr(eqMx(L, R))] }]) }, 'gather');
    }
    if (L[0].c.n < 0) {
      const p = eqMx(L, R);
      const [l2, r2] = [turnAll(L), turnAll(R)];
      [L, R] = [l2.ts, r2.ts];
      put('両辺の符号を変える', `両辺に $-1$ をかけて、$${w}$ の前の $-$ をなくす`, { badge: '×(−1)', merge: { ...l2.merge, ...r2.merge }, why: why('なぜ、符号を全部変えていいの？', '両辺に**同じ数**をかけても、等しいまま。$-1$ をかけると、すべての項の符号が変わる。', [{ lines: [ctr(p), ctr(eqMx(L, R))] }], '変えるのは、**両辺のすべての項**。右辺の後ろの項も、わすれずに。') }, 'form');
    }
    if (!qeq(L[0].c, Q1)) {
      const k = L[0].c,
        p = eqMx(L, R),
        all = R.map((t) => ({ ...t, c: qdiv(t.c, k) }));
      const nx: Item[] = all.every((t) => t.c.d === 1) ? all : [{ k: 'g', id: tid(), c: qdiv(Q1, k), m: {}, ts: R, over: true }];
      const l: Term[] = [{ ...L[0], c: Q1 }];
      this.focus(i, this.E[i], { label: `両辺を${nMx(k)}でわる`, desc: `$${w}$ の係数を $1$ にする。右辺は、全体を $${nMx(k)}$ でわる` });
      this.E[i] = { L: l, R: nx, tag };
      this.put(this.S.lineOf(this.E[i]), { label: `両辺を${nMx(k)}でわる`, desc: `$${w}$ の係数を $1$ にする。右辺は、全体を $${nMx(k)}$ でわる`, badge: `÷${nMx(k)}`, merge: {}, why: why('両辺をわってもいいの？', '等しいものを、同じ数でわっても、**等しいまま**。', [{ lines: [ctr(p), ctr(eqMx(l, nx))] }], '右辺は、**全体**をわる。前の項だけをわらないように。') }, { at: 'form', on: i });
    } else this.E[i] = { L, R, tag };
  }

  /** 代入したら、文字が2つとも消える（解が1組に決まらない）とき */
  private vanish(work: { L: Item[]; R: Item[] }, v: string): void {
    const S = this.S;
    let { L, R } = work;
    const line = (): Line => S.lineOf({ L, R });
    const gs = groupsOf([...L, ...R]);
    /* 分数の形で入れたときは、先に分母をはらう */
    const M = [...L, ...R].reduce((m, t) => lcm(m, t.c.d), 1);
    if (M > 1) {
      const up = (t: Item): Item => ({ ...t, c: qmul(t.c, Q(M)), dec: false, over: false }) as Item;
      L = L.map(up);
      R = R.map(up);
      const desc = `両辺のすべての項に $${M}$ をかける`;
      this.open({ label: '分母をはらう', goal: '分母をはらって、整数だけの式にする', desc });
      this.put(line(), { label: `両辺を${M}倍する`, desc, badge: `×${M}`, merge: {} }, { at: 'solve', work: { L, R } });
    }
    if (gs.length) {
      const now = groupsOf([...L, ...R]),
        main = now.find((g) => g.c.n < 0) ?? now[0];
      const q = quizExpand(L.includes(main) ? L : R, main),
        desc = descOpen(now);
      L = expandAll(L);
      R = expandAll(R);
      this.open({ label: 'かっこをはずす', goal: '分配法則で、かっこをはずす', desc, quiz: q });
      this.put(line(), { label: 'かっこをはずす', desc, merge: {}, why: whyExpand(main) }, { at: 'open', work: { L, R } });
    }
    const l = L as Term[],
      r = R as Term[];
    const mvR = r.filter((t) => isV(t) && t.c.n !== 0),
      mvL = l.filter((t) => !isV(t) && t.c.n !== 0);
    const nl = [...l.filter(isV), ...mvR.map(neg)],
      nr = drop0([...r.filter((t) => !isV(t) && t.c.n !== 0), ...mvL.map(neg)]);
    const k = numIn(nr);
    this.open({
      label: `${vt(v)} の項を集める`,
      goal: `${vt(v)} の項を左辺に、数の項を右辺に集める`,
      desc: `$${v}$ の項も消えて、$0=${nMx(k)}$ になる`,
      quiz: choose(`$${v}$ の項を左辺に集めると、どうなる？`, `$${v}$ も消えて、$0=${nMx(k)}$`, [
        [`$${v}=${nMx(k)}$`, `$${v}$ の係数を計算してみよう。いくつになるかな`],
        [`$${v}=0$`, `$${v}$ の項どうしを計算すると、何が残るかな`],
      ]),
    });
    if (mvR.length || mvL.length) {
      [L, R] = [nl, nr];
      const go = [...mvL, ...mvR];
      this.put(line(), { label: '移項する', desc: `${go.map((t) => `$${termMx(t)}$`).join('、')} を移項する。＝ をこえると、符号が変わる`, over: go.map((t) => t.id), merge: {}, why: whyMove(l, r, go[0]) }, { at: 'solve', work: { L, R } });
    }
    const a = sumLike(L as Term[]),
      d = sumLike(R as Term[]);
    const p = eqMx(L, R);
    [L, R] = [a.ts, d.ts];
    const merge = { ...a.merge, ...d.merge };
    this.put(line(), { label: 'まとめる', desc: `$${v}$ の係数が $0$ になって、$${v}$ も消える`, merge, why: why(`なぜ、$${v}$ も消えたの？`, `$${v}$ の係数が、たしてちょうど $0$ になったから。$0$ にどんな数をかけても $0$ なので、$${v}$ は残らない。`, [{ lines: [ctr(p), ctr(eqMx(L, R))] }]) }, { at: 'sum', work: { L, R }, merge });
    this.end(k);
  }
}

/* ---- Run で使う、文と「なぜ？」 ---- */

/** かっこをはずす手の説明 */
function descOpen(gs: readonly Group[]): string {
  const heads = [...new Set(gs.filter((g) => !qeq(qabs(g.c), Q1)).map((g) => `$${nMx(g.c, !!g.dec)}$`))],
    minus = gs.some((g) => qeq(g.c, Q(-1)));
  return [heads.length ? `${heads.join(' と ')} を、${heads.length > 1 ? 'それぞれの' : ''}かっこの中のすべての項にかける` : '', minus ? '前が $-$ のかっこは、中の符号がすべて変わる' : ''].filter(Boolean).join('。') || '前が $+$ のかっこは、そのままはずせる';
}
/** 式の番号を、式の中に書く（①×2 の ①は、ことばの字。2 は数の字） */
const tagMx = (tag: string): string => {
  const [a, b] = tag.split('×');
  return `#g{"${a}"${b ? `×${b}` : ''}}`;
};
const sPlus = (q: Rat): string => `${q.n >= 0 ? '+' : ''}${nMx(q)}`;
const whySwap = (p: string, q: string): Why => why('左右を入れかえてもいいの？', '$A=B$ ならば $B=A$。等しいものは、どちらから見ても等しい。', [{ lines: [ctr(p), ctr(q)] }]);
/** 最小公倍数にそろえるわけ */
function whyLcm(w: string, e: readonly [SimEq, SimEq], k: readonly [number, number], L: number): Why {
  const c = e.map((q) => Math.abs(coefIn(q.L, w).n));
  return why('どの数にそろえればいいの？', '消したい文字の係数の**最小公倍数**にそろえると、いちばん小さい数で計算できる。', [
    { lines: [ctr(`${c[0]}×${k[0]}=#e{${L}}`), ctr(`${c[1]}×${k[1]}=#e{${L}}`)], note: `$${w}$ の係数は $${c[0]}$ と $${c[1]}$。最小公倍数は $${L}$` },
    { text: `だから、${e[0].tag}を $${k[0]}$ 倍、${e[1].tag}を $${k[1]}$ 倍する。片方だけ倍にしても、そろわないよ。` },
  ]);
}
/** y＝A と y＝B から A＝B としていいわけ */
const whyChain = (y: string, a: string, b: string, ta: string, tb: string): Why =>
  why('なぜ、2つの式を ＝ で結べるの？', `どちらも $${y}$ と**等しい**。だから、2つの式どうしも等しい。`, [
    { lines: [eq(y, a, '=', { tag: ta }), eq(y, b, '=', { tag: tb }), eq(a, b)], note: `$${y}$ が同じ数だから、$${a}$ と $${b}$ も同じ数` },
    { text: `${ta}の $${a}$ を、${tb}の $${y}$ の場所に入れた、と考えても同じ。これも**代入法**だよ。` },
  ]);
