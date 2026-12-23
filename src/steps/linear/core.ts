/* 一次関数STEP の、どの型でも使う道具：式の読み方・書き方、共通の手、よく使う図と「なぜ？」。
 *
 * 色の約束（この単元の、式・文・図・表のどこでも同じ）
 *   #b だいだい … x のもの（x の増加量・x の変域）
 *   #c 緑 ……… y のもの（y の増加量・y の変域）。傾き a も緑（「右へ1 進んだときに上がる高さ」だから）
 *   #d 紫 ……… 切片 b（はじめの高さ）
 *   #a 青 ……… グラフの直線
 *   #e 赤 ……… 気をつける所・問題の点 */
import { Q, Q1, qabs, qadd, qdecPlaces, qdiv, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError, type EdNode } from '../../core/step.ts';
import { FuncFig, HOP, HOP_TALL, RangeFig, hop, hopsAll, stairsOn } from '../../figure/funcfig.ts';
import { Plane, planeFor } from '../../figure/graph.ts';
import { BASE_W, dotp, sceneHeight, sceneProblems, transform, txt, type El, type P2, type Pen, type Scene, type Tr } from '../../figure/scene.ts';
import { cards, collect, expand, itemsE, plainMx, type Item } from '../../kit/algebra.ts';
import { choose, why, type Builder } from '../../kit/build.ts';
import { calc, calc0, eq, lineWidth, type Line } from '../../kit/line.ts';
import type { Ask, Kind, KitSolution, Why } from '../../kit/theme.ts';
import { nodesStr, rExpr, type Vals } from '../../kit/vals.ts';
import type { E } from '../../math/ast.ts';
import { mWidth, mx } from '../../math/m.ts';
import { coefMx, nMx, pMx, qnum, sMx, toQ } from '../../math/num.ts';
import { coefOf, pdeg, toPoly } from '../../math/poly.ts';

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

/* ---- 一次関数の式 ---- */

/** 一次関数 y＝ax＋b。dec は「小数で打たれたので、小数のまま書く」 */
export interface Lin {
  a: Rat;
  b: Rat;
  dec: boolean;
}
/** 打った式。s は打ったとおりの記法、std は、はじめから y＝ax＋b の形で打たれているか */
export interface Src {
  l: Lin;
  e: E;
  s: string;
  std: boolean;
}
export const lin = (a: number | Rat, b: number | Rat = 0, dec: boolean = false): Lin => ({ a: toQ(a), b: toQ(b), dec });
/** x のときの y */
export const yAt = (l: Lin, x: Rat | number): Rat => qadd(qmul(l.a, toQ(x)), l.b);
/** 図に使う、ふつうの数の関数 */
export const fOf =
  (l: Lin): ((x: number) => number) =>
  (x) =>
    qnum(l.a) * x + qnum(l.b);
/** ax＋b の記法（1x は x、b が 0 なら書かない） */
export const linMx = (l: Lin): string => coefMx(l.a, 'x', true, l.dec) + (l.b.n ? sMx(l.b, l.dec) : '');
/** 傾きを緑、切片を紫で書いた ax＋b */
export function linPen(l: Lin): string {
  const h = qeq(l.a, Q1) ? 'x' : qeq(l.a, Q(-1)) ? '#c{-}x' : `#c{${nMx(l.a, l.dec)}}x`;
  return l.b.n ? `${h}#d{${sMx(l.b, l.dec)}}` : h;
}
/** 数の記法（その式が小数で打たれていれば、小数で） */
export const nOf = (l: Lin, v: Rat | number): string => nMx(v, l.dec);
export const sOf = (l: Lin, v: Rat | number): string => sMx(v, l.dec);
export const pOf = (l: Lin, v: Rat | number): string => pMx(v, l.dec);
/** 増えた量。+3・−2 のように符号をつけて書く。変わらないときは、+0 ではなく 0 */
export const gainMx = (q: Rat, dec: boolean = false): string => (q.n ? sMx(q, dec) : '0');
/** やってみるの「まちがい」を、値で見くらべてえらぶ。正しい答えと等しいもの（4−2 と 4/2 など）と、
 *  前のものと等しいもの（3/1 と 1×3 など）は、のぞく */
export function byValue(good: Rat, list: readonly (false | readonly [value: Rat, a: string, why: string])[]): [string, string][] {
  const seen = [good];
  return list.flatMap((c): [string, string][] => {
    if (!c || seen.some((q) => qeq(q, c[0]))) return [];
    seen.push(c[0]);
    return [[c[1], c[2]]];
  });
}
/** 代入した式：2×3+1。係数が 1 や −1 のときは、教科書と同じように 3+1・-3+1・-(-3)+1 と書く */
export function subMx(l: Lin, x: Rat | number, pen: Pen = 'b'): string {
  const b = l.b.n ? sOf(l, l.b) : '';
  /* −0 とは書かない */
  if (qeq(l.a, Q(-1)) && !toQ(x).n) return `#${pen}{0}${b}`;
  if (qeq(l.a, Q1)) return `#${pen}{${nOf(l, x)}}${b}`;
  if (qeq(l.a, Q(-1))) return `-#${pen}{${pOf(l, x)}}${b}`;
  return `${nOf(l, l.a)}×#${pen}{${pOf(l, x)}}${b}`;
}
/** 代入の、かけ算をしたあと：6+1 */
export const midMx = (l: Lin, x: Rat | number): string => `${nOf(l, qmul(l.a, toQ(x)))}${l.b.n ? sOf(l, l.b) : ''}`;
/** 色の指定を取りのぞく（2つの式が、見た目として同じかをくらべるため） */
export const noPen = (s: string): string => s.replace(/#[a-gk]\{((?:[^{}]|\{[^{}]*\})*)\}/g, '$1');
/** 代入の計算を1行に書いたもの（2×3+1=6+1=7）。とちゅうの式が、前と同じ見た目になるときは省く */
export function subLine(l: Lin, x: Rat | number, pen: Pen = 'b', out: Pen = 'c'): string {
  const a = subMx(l, x, pen),
    m = midMx(l, x),
    y = nOf(l, yAt(l, x));
  /* y = x のように、入れた数がそのまま答えになるときは、「= 11 = 11」と2回書かない */
  if (noPen(a) === y) return `#${out}{${y}}`;
  return `${a}=${l.b.n && noPen(a) !== m ? `${m}=` : ''}#${out}{${y}}`;
}

/** 「y＝…」の行。長い式は、＝ をまん中にそろえると字が小さくなるので、左からつづけて書く */
export function yRows(rights: readonly string[]): Line[] {
  const rows = rights.map((r) => eq('y', r));
  return rows.some((r) => lineWidth(r) > 14) ? rights.map((r) => calc0(`y=${r}`)) : rows;
}
/** 代入の計算の行（x の数だけ） */
export function subRows(l: Lin, xs: readonly (Rat | number)[]): Line[] {
  const rows = yRows(xs.map((x) => subLine(l, x)));
  if (rows[0].kind === 'eq') return rows;
  return xs.flatMap((x, i) => {
    const one = rows[i];
    /* けたの多い小数などで、1行に入りきらないときは、とちゅうで改行する */
    return lineWidth(one) <= 23 ? [one] : [calc0(`y=${subMx(l, x)}`), calc(`${midMx(l, x)}=#c{${nOf(l, yAt(l, x))}}`)];
  });
}

/** 座標の記法。「,」のすぐあとの − は、ひき算の記号とみなされて間があくので、空白（" "）をはさむ */
export const pair = (x: string, y: string): string => `(${x}," "${y})`;
/** 点の座標。pen は y 座標の色 */
export const ptMx = (x: Rat | number, y: Rat | number, dec: boolean = false, pen?: Pen): string => pair(nMx(x, dec), pen ? `#${pen}{${nMx(y, dec)}}` : nMx(y, dec));

/** 分母に x があるか */
export function xBelow(e: E): boolean {
  const has = (x: E): boolean => JSON.stringify(x).includes('"k":"v"');
  switch (e.k) {
    case '+':
      return e.a.some((t) => xBelow(t.e));
    case '*':
      return e.a.some((t) => (t.o === '/' ? has(t.e) : xBelow(t.e)));
    case '/':
      return has(e.d) || xBelow(e.n);
    case '(':
      return xBelow(e.e);
    case '^':
      return xBelow(e.b);
    default:
      return false;
  }
}
const ZEN = (s: string): string => s.replace(/=/g, '＝');
/** 数の大きさと分母が、図にできる範囲か */
export function checkSize(name: string, q: Rat, max: number = 1000, den: number = 12): void {
  if (Math.abs(qnum(q)) > max) throw new UserError(`${name}が大きすぎます。${max} までの数にしてください`);
  if (q.d > den && !(den >= 10 && 1000 % q.d === 0)) throw new UserError(`${name}の分母が大きすぎます。${den} までの分母にしてください`);
}
/** 打った点や表から出てくる傾きが、使える大きさか。傾きは打った数ではないので、どの数を直せばよいかを言う */
export function checkSlope(a: Rat): void {
  if (Math.abs(qnum(a)) > 200) throw new UserError('傾きが大きくなりすぎます。2つの y の数を、もう少し近い数にしてください');
  if (a.d > 12 && 1000 % a.d) throw new UserError('傾きが、こまかい分数になります。もう少し、きりのよい数にしてください');
}
/** 欄から一次関数を読む。一次関数でないときは、どこがちがうかを言って断る */
export function rLin(a: readonly EdNode[], name: string = '式'): Src {
  const e = rExpr(a, name, { vars: 'x' });
  if (xBelow(e)) throw new UserError(`${name}の分母に x があります。ここには、y＝2x＋3 のような一次関数の式を入れてください`);
  const p = toPoly(e);
  if (pdeg(p) > 1) throw new UserError(`${name}に x の2乗などがあります。ここには、y＝2x＋3 のような一次関数の式を入れてください`);
  const A = coefOf(p, 'x', 1),
    B = coefOf(p, 'x', 0);
  if (!A.n) throw new UserError(`${name}に x の項がありません。y＝2x＋3 のように、x のある式を入れてください`);
  checkSize('x の前の数', A);
  checkSize('うしろの数', B, 10000);
  const s = nodesStr(a);
  const dec = s.includes('.') && qdecPlaces(A) >= 0 && qdecPlaces(B) >= 0;
  const l: Lin = { a: A, b: B, dec };
  if (mWidth(mx(s)) > 15) throw new UserError(`${name}が長すぎます。もう少し短い式にしてください`);
  return { l, e, s, std: ZEN(s) === ZEN(linMx(l)) };
}

/** 問題の式を出し、y＝ax＋b の形でなければ、その形になおす手を足す */
export class Given {
  readonly p: Src;
  private readonly its: Item[];

  constructor(p: Src) {
    this.p = p;
    this.its = itemsE(p.e);
  }
  /** はじめの行 */
  line(): Line {
    return eq('y', this.p.std ? linPen(this.p.l) : cards(this.its));
  }
  /** なおす手（要らなければ何もしない）。このあと、式は y＝ax＋b の形になっている */
  tidy(b: Builder): void {
    const { l, std } = this.p;
    if (std) return;
    const line = (m: string): Line => eq('y', m);
    let ts = expand(b, this.its, { line });
    ts = collect(b, ts, { line });
    if (plainMx(ts) === linMx(l)) return;
    const turned = ts.length > 1 && ts[0].c.n !== 0 && Object.keys(ts[0].m).length === 0;
    b.add(eq('y', linPen(l)), {
      label: turned ? '項をならべかえる' : '係数を見やすく書く',
      goal: '$y=ax+b$ の形にそろえる',
      desc: turned ? `$x$ の項を前に書く。$x$ についている数は $#c{${nOf(l, l.a)}}$` : `$x$ についている数が、はっきり見える形にする`,
      why: turned
        ? why('項の順番を変えてもいいの？', '式は「項」のたし算。**ならべる順番を変えても**、値は同じ。', [{ lines: [eq('y', plainMx(ts)), eq('y', linMx(l))], note: '前の符号も、項といっしょに動かす' }], '$x$ の前の符号を置いていかないこと。符号も、傾きの一部だよ。')
        : why('なぜ、形をそろえるの？', '$y=ax+b$ の形にすると、**傾き** $a$ と **切片** $b$ が、そのまま読める。', [{ lines: [eq('y', plainMx(ts)), eq('y', linMx(l))], note: '同じ値のまま、書き方だけを変えた' }]),
      quiz: choose(
        '$y=ax+b$ の形に書くと、どれ？',
        `$y=${linMx(l)}$`,
        [
          l.b.n !== 0 && [`$y=${linMx({ ...l, a: l.b, b: l.a })}$`, '$x$ についている数は、どれかな'],
          [`$y=${linMx({ ...l, a: qneg(l.a) })}$`, '$x$ の前の符号も、いっしょに動かすよ'],
          l.b.n !== 0 && [`$y=${linMx({ ...l, b: qneg(l.b) })}$`, '数の項の符号は、変わらないよ'],
          l.a.d !== 1 && [`$y=${linMx({ ...l, a: Q(l.a.d, l.a.n) })}$`, `$x$ を $${l.a.d}$ でわっている。かけるのとは、ちがうよ`],
        ],
      ),
    });
  }
}

/* ---- 座標平面 ---- */

/** 点がぜんぶ入る座標平面。小さい数のときは、方眼が正方形に近くなるようにする（傾きが、見た目どおりになるように）。
 *  tall は、分数の数（たてに長い）を下に書く点。図の下のふちで切れないように、その下をあける */
export function fitPlane(pts: readonly P2[], o: { h?: number; least?: number; leastY?: number; tall?: readonly P2[] } = {}): Plane {
  let g = planeOf(pts, o);
  const { h } = g;
  for (let i = 0; i < 6 && (o.tall ?? []).some((p) => px(g).y(p) + 40 > h); i++) g = new Plane({ x: [g.x0, g.x1], y: [g.y0 - g.sy, g.y1], sx: g.sx, sy: g.sy, h });
  return g;
}
/** x の変域の端 xs と、y の変域の端 ys のうち、分数で書くものの、軸の上の場所（fitPlane の tall に渡す） */
export const tallOn = (N: (q: Rat) => string, xs: readonly Rat[], ys: readonly Rat[]): P2[] => [...xs.filter((q) => N(q).includes('[')).map((): P2 => [0, 0]), ...ys.filter((q) => N(q).includes('[')).map((q): P2 => [0, qnum(q)])];
function planeOf(pts: readonly P2[], o: { h?: number; least?: number; leastY?: number }): Plane {
  const h = o.h ?? 250,
    W = 301,
    H = h - 36;
  const lo = (i: 0 | 1): number => Math.floor(Math.min(0, ...pts.map((p) => p[i])) + 1e-9) - 1,
    hi = (i: 0 | 1): number => Math.ceil(Math.max(0, ...pts.map((p) => p[i])) - 1e-9) + 1;
  let [x0, x1, y0, y1] = [lo(0), hi(0), lo(1), hi(1)];
  if (y1 - y0 <= 17 && x1 - x0 <= 24) {
    const u = Math.min(W / Math.max(o.least ?? 10, x1 - x0), H / Math.max(o.leastY ?? 8, y1 - y0));
    const grow = (a: number, b: number, n: number): [number, number] => {
      /* 足りない分を、せまいほうの側から1つずつ広げる */
      while (b - a < n) {
        if (-a < b) a--;
        else b++;
      }
      return [a, b];
    };
    [x0, x1] = grow(x0, x1, Math.floor(W / u + 1e-9));
    [y0, y1] = grow(y0, y1, Math.floor(H / u + 1e-9));
    return new Plane({ x: [x0, x1], y: [y0, y1], sx: 1, sy: 1, h });
  }
  return planeFor(pts, { h, least: 6, cx: 11, cy: 10 });
}
const TR = new WeakMap<Plane, Tr>();
/** 座標 → 図の px（文字の置き場所を決めるのに使う） */
export function px(g: Plane): Tr {
  let t = TR.get(g);
  if (!t) {
    const s = g.scene([], '');
    t = transform(s, BASE_W, sceneHeight(s, BASE_W));
    TR.set(g, t);
  }
  return t;
}
/** 図の中の文字・点・線が、画面のどこに出るか（px の四角のならび）。線は、こまかく区切った点で表す */
function boxesOf(g: Plane, e: El): [number, number, number, number][] {
  const T = px(g);
  if (e.k === 'dot') return [[T.x(e.p) - 7, T.y(e.p) - 7, T.x(e.p) + 7, T.y(e.p) + 7]];
  if (e.k === 'seg') {
    const n = 40;
    return Array.from({ length: n + 1 }, (_, i) => {
      const q: P2 = [e.a[0] + ((e.b[0] - e.a[0]) * i) / n, e.a[1] + ((e.b[1] - e.a[1]) * i) / n];
      return [T.x(q) - 2, T.y(q) - 2, T.x(q) + 2, T.y(q) + 2];
    });
  }
  if (e.k !== 'txt' || !e.v) return [];
  const z = e.size ?? 15,
    w = mWidth(mx(e.v)) * z,
    h = z * (e.v.includes('[') ? 2.2 : 1.2),
    X = T.x(e.p) + (e.dx ?? 0),
    Y = T.y(e.p) + (e.dy ?? 0);
  const x0 = e.anchor === 'l' ? X : e.anchor === 'r' ? X - w : X - w / 2;
  return [[x0 - 3, Y - h / 2, x0 + w + 3, Y + h / 2]];
}
/** 点のそばの、文字の置き場所（点からのずれ） */
export interface Spot {
  dx: number;
  dy: number;
  anchor: 'c' | 'l' | 'r';
}
/** 1つの名札：点・文字・置き場所の候補（使いたい順）・よけるもの */
export interface Tag {
  p: P2;
  v: string;
  cands: readonly Spot[];
  avoid?: readonly El[];
  size?: number;
}
type Box = [number, number, number, number];
const meet = (a: Box, b: Box): boolean => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
/** 候補ごとの「置きにくさ」。図のふち・ほかの部品・軸にかかるほど、大きくなる */
function costs(g: Plane, t: Tag): { c: Spot; box: Box; cost: number }[] {
  const T = px(g),
    { avoid = [], size = 14 } = t,
    base = g.scene([], ''),
    /* 軸の名前も、よける */
    all = [...avoid, ...base.els.filter((e) => e.id === 'axxn' || e.id === 'axyn')],
    ng = all.map((e) => boxesOf(g, e)),
    H = sceneHeight(base, BASE_W),
    ox = T.x([0, 0]),
    oy = T.y([0, 0]);
  return t.cands.map((c, i) => {
    const box = boxesOf(g, txt('_', t.p, t.v, { ...c, size }))[0],
      [x0, y0, x1, y1] = box;
    let cost = i * 0.6;
    if (x0 < 3 || x1 > BASE_W - 3 || y0 < 3 || y1 > H - 3) cost += 100;
    /* 文字や点にかさなるのが、いちばん読みにくい。線の上なら、文字の下地で読める */
    ng.forEach((bs, j) => {
      if (bs.some((b) => meet(box, b))) cost += all[j].k === 'seg' ? 6 : 20;
    });
    if ((x0 < ox && x1 > ox) || (y0 < oy && y1 > oy)) cost += 1.5;
    return { c, box, cost };
  });
}
/** 候補の中から、図のふち・ほかの部品（avoid）・軸に、いちばんかからない置き場所をえらぶ。候補は、使いたい順にならべる */
export const spotAt = (g: Plane, p: P2, v: string, cands: readonly Spot[], avoid: readonly El[] = [], size: number = 14): Spot => costs(g, { p, v, cands, avoid, size }).reduce((a, b) => (b.cost < a.cost - 1e-9 ? b : a)).c;
/** いくつかの名札の置き場所を、まとめて決める。1つずつ順に決めると、あとのものの場所が無くなることがあるので、
 *  ぜんぶの組み合わせの中から、たがいにもかさならないものをえらぶ */
export function spotsAt(g: Plane, tags: readonly Tag[]): Spot[] {
  const all = tags.map((t) => costs(g, t));
  let best = all.map((a) => a[0].c),
    m = Infinity;
  const go = (i: number, sum: number, got: { c: Spot; box: Box }[]): void => {
    if (sum >= m - 1e-9) return;
    if (i === all.length) {
      m = sum;
      best = got.map((q) => q.c);
      return;
    }
    for (const a of all[i]) go(i + 1, sum + a.cost + got.filter((q) => meet(q.box, a.box)).length * 20, [...got, a]);
  };
  go(0, 0, []);
  return best;
}
/** 直線の上の点の名札の、置き場所の候補（使いたい順）。右上がりなら左上か右下、右下がりなら右上か左下が、直線からいちばんはなれる */
export function around(l: Lin): Spot[] {
  const far: Spot[] = l.a.n > 0 ? [{ dx: -8, dy: -11, anchor: 'r' }, { dx: 8, dy: 14, anchor: 'l' }] : [{ dx: 8, dy: -11, anchor: 'l' }, { dx: -8, dy: 13, anchor: 'r' }];
  const near: Spot[] = l.a.n > 0 ? [{ dx: 13, dy: 4, anchor: 'l' }, { dx: -13, dy: -3, anchor: 'r' }] : [{ dx: 13, dy: -4, anchor: 'l' }, { dx: -13, dy: 4, anchor: 'r' }];
  const rest: Spot[] = [{ dx: 0, dy: -18, anchor: 'c' }, { dx: 0, dy: 19, anchor: 'c' }, { dx: 10, dy: 15, anchor: 'l' }, { dx: -10, dy: 15, anchor: 'r' }, { dx: 10, dy: -14, anchor: 'l' }, { dx: -10, dy: -14, anchor: 'r' }];
  return [...far, ...near, ...rest];
}
/** 直線の上の点の名札の置き場所。直線と、avoid のものをよける */
export const labelAt = (g: Plane, l: Lin, p: P2, v: string, avoid: readonly El[] = []): Spot => spotAt(g, p, v, around(l), [...g.line('_', qnum(l.a), qnum(l.b)), ...avoid]);
/** 座標の 1 が、画面で何 px か（よこ・たて） */
export const scaleOf = (g: Plane): { kx: number; ky: number } => ({ kx: px(g).sx, ky: px(g).sy });
/** 階段の「＋○」が軸の上に来ると、軸の線や名前にかかって読みにくい。そのときは、矢印にそって、軸からはなれるほうへずらす。
 *  k は、座標の 1 が何 px か */
export const offAxis = (els: readonly El[], k: { kx: number; ky: number }): El[] =>
  els.map((e) => {
    if (e.k !== 'txt' || !/-[xy]t$/.test(e.id)) return e;
    const s = els.find((q) => q.id === e.id.slice(0, -1));
    if (!s || s.k !== 'seg') return e;
    if (e.id.endsWith('-yt')) {
      if (Math.abs(e.p[1]) * k.ky > 17) return e;
      const at = (t: number): P2 => [s.a[0], s.a[1] + (s.b[1] - s.a[1]) * t];
      /* 上と下が同じくらいなら、目もりの数字が無い、上のほうにする */
      const far = (q: P2): number => Math.round(Math.abs(q[1]) * 1e4) + (q[1] > 0 ? 0.5 : 0);
      return { ...e, p: [0.24, 0.76].map(at).sort((u, v) => far(v) - far(u))[0] };
    }
    /* よこの矢印が y 軸をまたぐとき：軸で分けた2つのうち、長いほうのまん中へ */
    const half = (mWidth(mx(e.v)) * (e.size ?? 15)) / 2 + 4;
    if (s.a[0] * s.b[0] >= -1e-9 || Math.abs(e.p[0]) * k.kx > half) return e;
    const end = Math.abs(s.b[0]) >= Math.abs(s.a[0]) ? s.b[0] : s.a[0];
    return { ...e, p: [Math.sign(end) * Math.min(Math.abs(end), Math.max(Math.abs(end) / 2, (half + 1) / k.kx)), e.p[1]] };
  });
/** 階段の「＋○」が、軸の名前や点の名前にかさなるときは、矢印の反対がわや、矢印にそった別の所へ動かす。
 *  make は、階段から図を作る関数。かさなりの無い置き方が見つかるまで、順にためす */
export function neat(els: readonly El[], make: (els: El[]) => Scene): El[] {
  const hits = (q: readonly El[]): number => sceneProblems(make([...q])).filter((m) => /-[xy]t「/.test(m)).length;
  let best = [...els],
    m = hits(els);
  if (!m) return best;
  /** 1つの文字の置き方：side は矢印の反対がわ、t は矢印にそった場所（0 が始まり、1 が先） */
  const put = (e: El, side: boolean, t: number | null): El => {
    const s = els.find((q) => q.id === e.id.slice(0, -1));
    if (e.k !== 'txt' || !s || s.k !== 'seg') return e;
    const f = side ? { ...e, dx: -(e.dx ?? 0), dy: -(e.dy ?? 0), ...(e.anchor === 'l' ? { anchor: 'r' as const } : e.anchor === 'r' ? { anchor: 'l' as const } : {}) } : e;
    return t === null ? f : { ...f, p: [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t] };
  };
  const ways = [null, 0.24, 0.76].flatMap((t) => [false, true].map((side) => [side, t] as const));
  for (const x of ways)
    for (const y of ways) {
      const q = els.map((e) => (e.id.endsWith('-xt') ? put(e, ...x) : e.id.endsWith('-yt') ? put(e, ...y) : e)),
        n = hits(q);
      if (!n) return q;
      if (n < m) {
        m = n;
        best = q;
      }
    }
  return best;
}
/** 直線の名前（式）を、直線のそばの、ほかの文字（avoid）や軸にかさならない所に書く。
 *  ふつうは上のはしの近く、low なら下のはしの近くから、場所をさがす */
export function nameLine(g: Plane, id: string, l: Lin, v: string, o: { pen?: Pen; low?: boolean; size?: number; avoid?: readonly El[] } = {}): El[] {
  const s = g.line('_', qnum(l.a), qnum(l.b))[0];
  if (!s || s.k !== 'seg') return [];
  const T = px(g),
    size = o.size ?? 15,
    w = mWidth(mx(v)) * size + 6,
    tall = v.includes('[') ? 19 : 11;
  const L = 18,
    R = T.x([g.x1, 0]) + 18,
    top = Math.max(T.y([0, g.y1]), Math.min(T.y(s.a), T.y(s.b))) + tall,
    bot = Math.min(T.y([0, g.y0]), Math.max(T.y(s.a), T.y(s.b))) - tall;
  const sl = (T.y(s.b) - T.y(s.a)) / (T.x(s.b) - T.x(s.a) || 1);
  /** その高さ Y のときの、直線の x（px） */
  const xAt = (Y: number): number => T.x(s.a) + (Y - T.y(s.a)) / (sl || 1e-6);
  /* 文字や点にかさなると読めないが、線の上なら下地で読めるので、少しだけゆるす */
  const ng = (o.avoid ?? []).map((e) => ({ bs: boxesOf(g, e), cost: e.k === 'seg' ? 14 : 40 }));
  /* 目もりの数字も、できるだけかくさない */
  for (const e of g.scene([], '').els) if (e.k === 'txt') ng.push({ bs: boxesOf(g, e), cost: /^ax.n$/.test(e.id) ? 40 : 2.5 });
  const ox = T.x([0, 0]),
    oy = T.y([0, 0]);
  const N = 9;
  /** 置き場所の候補（左上の x、まん中の y、えらびにくさ） */
  const cand: [number, number, number][] = [];
  /* 急な直線：線の左どなり・右どなり。文字の上と下の両方で、線から 7px はなす */
  for (let i = 0; i <= N; i++) {
    const Y = o.low ? bot - ((bot - top) * i) / N : top + ((bot - top) * i) / N,
      xs = [xAt(Y - tall), xAt(Y + tall)];
    /* 図のすみに少しだけ見える直線では、すぐ横に点の名前があることも多い。そのときは、もう少し横へはなす */
    for (const far of [0, 36, 72]) for (const X of [Math.min(...xs) - 7 - far - w, Math.max(...xs) + 7 + far]) cand.push([X, Y, i * 0.5 + far / 6]);
  }
  /* ゆるやかな直線：線の上・下。文字の左はしと右はしの両方で、線からはなす */
  const [xl, xr] = [Math.min(T.x(s.a), T.x(s.b)), Math.max(T.x(s.a), T.x(s.b))];
  if (xr - xl > w)
    for (let i = 0; i <= N; i++) {
      const X = xl + ((xr - xl - w) * i) / N,
        ys = [X, X + w].map((t) => T.y(s.a) + (t - T.x(s.a)) * sl),
        far = (sl < 0) === !o.low ? N - i : i;
      for (const gap of [4, 20, 36])
        for (const Y of [Math.min(...ys) - tall - gap, Math.max(...ys) + tall + gap]) if (Y - tall > T.y([0, g.y1]) - 8 && Y + tall < T.y([0, g.y0]) + 8) cand.push([X, Y, far * 0.5 + 0.4 + Math.abs(ys[0] - ys[1]) / 40 + (gap - 4) / 6]);
    }
  let best: [number, number] = [Math.min(R - w, Math.max(L, xAt(top) + 10)), top],
    m = Infinity;
  for (const [X, Y, cost] of cand) {
    if (X < L || X + w > R) continue;
    let c = cost;
    for (const { bs, cost } of ng) if (bs.some((b) => X < b[2] && X + w > b[0] && Y - tall < b[3] && Y + tall > b[1])) c += cost;
    /* 軸をまたぐと、軸が切れて見える。軸の先の矢印には、とくにかからないようにする */
    if (X < ox + 2 && X + w > ox - 2) c += Y - tall < T.y([0, g.y1]) + 14 ? 12 : 5;
    if (Y - tall < oy + 2 && Y + tall > oy - 2) c += X + w > T.x([g.x1, 0]) - 14 ? 12 : 5;
    if (c < m - 1e-9) {
      m = c;
      best = [X, Y];
    }
  }
  return [txt(id, T.inv(best[0], best[1]), v, { anchor: 'l', size, bold: true, box: true, pen: o.pen ?? 'a' })];
}

/* ---- 共通の図 ---- */

/** 直線の上に、よこ dx の階段を show 段つけた図（全部で n 段）。変化の割合が、どこでも同じことを見せる */
export function stairsFig(l: Lin, o: { x0?: number; n?: number; show?: number; dx?: number; tx?: string; ty?: string; alt?: string; h?: number } = {}): Scene {
  const { x0 = 0, n = 3, dx = 1 } = o,
    show = o.show ?? n,
    f = fOf(l);
  const xs = Array.from({ length: n + 1 }, (_, i) => x0 + i * dx);
  /* 下りの階段は、はじめの「+1」を線の上に書くので、その分だけ上をあける */
  const lift = l.a.n < 0 ? Math.max(1, Math.abs(f(xs[n]) - f(xs[0])) * 0.14) : 0;
  const g = fitPlane([...xs.map((x): P2 => [x, f(x)]), [x0, f(x0) + lift]], { h: o.h ?? 218, least: 8, leastY: 7 });
  const tx = o.tx ?? `+${nMx(dx)}`,
    ty = o.ty ?? sOf(l, qmul(l.a, toQ(dx)));
  /* 段がせまくて、はじめと終わりの「−0.125」のような長い数がぶつかるときは、終わりだけに書く */
  const apart = (show - 1) * dx * scaleOf(g).kx > mWidth(mx(ty)) * 15 + 12;
  return g.scene(
    [
      ...g.line('f', qnum(l.a), qnum(l.b)),
      ...stairsOn(g, 's', f, xs.slice(0, show + 1), { tx: (i) => (i === 0 ? tx : undefined), ty: (i) => (i === show - 1 || (i === 0 && show > 2 && apart) ? ty : undefined) }),
      ...xs.slice(0, show + 1).map((x, i) => dotp(`p${i}`, [x, f(x)], { pen: 'a', r: 4.6 })),
    ],
    o.alt ?? `y＝${ZEN(alt(linMx(l)))} の直線の上に、右へ ${alt(nMx(dx))}、たてへ ${alt(ty)} の階段が ${show} 段`,
  );
}
/** 記法を、読み上げの文に使えるただの文字に（− と分数だけ） */
export const alt = (s: string): string =>
  s
    .replace(/\[([^\][]+)\/([^\][]+)\]/g, '$2分の$1')
    .replace(/#[a-g]\{([^{}]*)\}/g, '$1')
    .replace(/[{}'"$]/g, '')
    .replace(/-/g, '−')
    .replace(/\+/g, '＋');
export const altLin = (l: Lin): string => `y＝${alt(linMx(l))}`;

/** a と b のある、正の整数の表（b のかたまり＋ a が x 個） */
export const smallInt = (l: Lin): boolean => l.a.d === 1 && l.b.d === 1 && l.a.n > 0 && l.b.n >= 0 && l.a.n <= 6 && l.b.n <= 9;

/* ---- 共通の「なぜ？」 ---- */

/** 変化の割合が、いつも a と同じになるわけ。x1 → x2 は、その問題の区間 */
export function whyRate(l: Lin, x1: Rat = Q(0), x2: Rat = Q(3)): Why {
  const d = qadd(x2, qneg(x1));
  const lines: Line[] = [
    calc0(`(${subMx(l, x2)})-(${subMx(l, x1)})`),
    calc(`${nOf(l, l.a)}×(#b{${nOf(l, x2)}}-#b{${pOf(l, x1)}})`),
    calc(`${nOf(l, l.a)}×#b{${nOf(l, d)}}`),
  ];
  return why(
    'なぜ、いつも a と同じになるの？',
    `$x$ が 1 増えると、$y$ は**いつも** $${nOf(l, l.a)}$ ${l.a.n < 0 ? '変わる（減る）' : '増える'}。この「1 増えたときの分」が、変化の割合。`,
    [
      { play: [stairsFig(l, { show: 1 }), stairsFig(l, { show: 2 }), stairsFig(l)], note: '同じ形の階段が、どこまでも続く' },
      { lines, note: `$y$ の増加量を計算すると、${l.b.n ? `$${sOf(l, l.b)}$ が消えて、` : ''}$${nOf(l, l.a)}×(xの増加量)$ だけが残る。だから、$x$ の増加量でわると $${nOf(l, l.a)}$` },
    ],
    '反比例など、一次関数でないものは、変化の割合が場所によってちがう。',
  );
}
/** 切片が y 軸の上に出るわけ */
export const whyB = (l: Lin): Why =>
  why(
    l.b.n ? `なぜ $${nOf(l, l.b)}$ が、$y$ 軸の上に出るの？` : 'なぜ、原点を通るの？',
    '$y$ 軸の上は、$x=0$ の所。$x$ に $0$ を入れると、$ax$ の部分が $0$ になって、$b$ だけが残る。',
    [
      { lines: [eq('y', subMx(l, 0)), eq('y', `#d{${nOf(l, l.b)}}`)], note: `だから、直線は点 $${ptMx(0, l.b, l.dec)}$ を通る` },
      { text: `$x$ が $0$ からスタートするときの、$y$ の**出発点の高さ**が $b$。これを **切片** という。` },
    ],
    `$x$ 軸と交わる所の数は、切片ではないよ。`,
  );
/** 同じ割合で増えるから、直線になる */
export function whyStraight(l: Lin): Why {
  const f = fOf(l),
    d = Math.max(1, l.a.d);
  const g = fitPlane([[0, f(0)], [2 * d, f(2 * d)], [-d, f(-d)]], { h: 218, least: 8, leastY: 7 });
  const dots = (k: number): Scene => {
    const xs: number[] = [];
    for (let i = Math.ceil((g.x0 + 0.01) * k); i <= (g.x1 - 0.01) * k; i++) xs.push(i / k);
    const ps = xs.filter((x) => f(x) >= g.y0 && f(x) <= g.y1);
    return g.scene(ps.map((x) => dotp(`d${Math.round(x * 100)}`, [x, f(x)], { pen: 'a', r: k === 1 ? 4.6 : 3.6 })), `${altLin(l)} の点を、x が ${k === 1 ? '1' : `${k}分の1`} ごとにとった図`);
  };
  return why(
    'なぜ、まっすぐな線になるの？',
    '$x$ を同じだけ増やすと、$y$ も**いつも同じだけ**変わる。だから、点が一直線にならぶ。',
    [
      { play: [dots(1), dots(2), dots(4), g.scene(g.line('f', qnum(l.a), qnum(l.b)), `${altLin(l)} の直線`)], note: '点を細かくとっていくと、すきまがうまって、1本の直線になる', ms: 900 },
      { text: 'グラフは、式に合う点を**ぜんぶ**集めたもの。点と点の間にも、式に合う点がびっしりならんでいる。' },
    ],
    '点のところだけを残したり、とちゅうで線を止めたりしないこと。直線は、両方へ続く。',
  );
}
/** 傾きが分数のとき、分母だけ右へ・分子だけ上（下）へ進むわけ */
export function whyFrac(l: Lin): Why {
  const d = l.a.d,
    n = l.a.n,
    a = nMx(l.a),
    big = qmul(l.a, Q(d));
  const blocks: Why['blocks'] = [];
  if (d <= 5) {
    const F = new FuncFig({ xs: Array.from({ length: d + 1 }, (_, i) => i), ys: (x) => yAt({ ...l, b: Q(0) }, x), top: HOP, bottom: HOP_TALL, h: 250, align: true });
    const line = F.g.line('f', qnum(l.a), 0, { o: 0.5 });
    blocks.push({
      play: [
        F.scene({ hops: [...hopsAll('x', d + 1, '+1'), ...hopsAll('y', d + 1, sMx(l.a))], on: line, alt: `x が 1 増えるごとに、y は ${alt(a)} 増える表とグラフ` }),
        F.scene({ hops: [hop('x', 0, d, `+${d}`), hop('y', 0, d, sMx(big))], on: [...line, ...F.g.stair('s', [0, 0], d, n, { tx: `+${d}`, ty: sMx(big) })], pick: { 0: 'a', [d]: 'a' }, alt: `x が ${d} 増えると、y は ${alt(sMx(big))} 増える` }),
      ],
      note: `1 ずつだと目もりの間に来るけれど、${d} 進むと、ちょうど目もりの上に来る`,
    });
  }
  blocks.push({ lines: [calc0(`#c{${a}}×#b{${d}}`), calc(`#c{${nMx(big)}}`)], note: `$x$ が $${d}$ 増えると、$y$ は $${nMx(big)}$ ${n < 0 ? '変わる' : '増える'}` });
  return why(
    `なぜ、右へ ${d}、${n < 0 ? '下' : '上'}へ ${Math.abs(n)} なの？`,
    `傾き $${a}$ は「$x$ が $1$ 増えると $y$ が $${a}$ 増える」こと。$${d}$ 倍すると、**分数でなくなる**。`,
    blocks,
    `分母と分子を逆にしないこと。**分母が右**（$x$）、**分子が上下**（$y$）。`,
  );
}
/** a が負のとき、変域の大小が入れかわるわけ（a が正なら、入れかわらないわけ） */
export function whyFlip(g: Plane, R: RangeFig, l: Lin, x: readonly [string, string], y: readonly [string, string]): Why {
  const neg = l.a.n < 0;
  const base = g.line('f', qnum(l.a), qnum(l.b), { o: 0.35 });
  return why(
    neg ? 'なぜ、大小が入れかわるの？' : 'なぜ、左の端がいちばん小さいの？',
    neg ? `$a=${nOf(l, l.a)}$ は負の数。グラフは**右下がり**なので、$x$ が大きくなるほど、$y$ は**小さく**なる。` : `$a=${nOf(l, l.a)}$ は正の数。グラフは**右上がり**なので、$x$ が大きくなるほど、$y$ も**大きく**なる。`,
    [
      { play: [0, 0.5, 1].map((t) => g.scene([...base, ...R.walk(t)], `点が、グラフの上を左から右へ動く（${Math.round(t * 100)}%）`)), note: `点が左の端から右の端まで動くと、$y$ は $${y[0]}$ から $${y[1]}$ へ${neg ? '下がる' : '上がる'}`, ms: 1100 },
      { text: neg ? `だから、$x=${x[0]}$ のときの $y=${y[0]}$ が**いちばん大きく**、$x=${x[1]}$ のときの $y=${y[1]}$ が**いちばん小さい**。` : `だから、$x=${x[0]}$ のときの $y=${y[0]}$ が**いちばん小さく**、$x=${x[1]}$ のときの $y=${y[1]}$ が**いちばん大きい**。` },
    ],
    neg ? `$${y[0]}≦y≦${y[1]}$ と書くと、「$${y[0]}$ より大きくて $${y[1]}$ より小さい数」になってしまう。そんな数は無いよ。` : '$a$ が負の数のときは、大小が入れかわるので注意。いつもグラフで見ておくと安心。',
  );
}

/** y の増加量を x の増加量でわる分数（ことば） */
export const RATE_WORDS = '[#c{yの増加量}/#b{xの増加量}]';
/** 逆数・わり算のまちがいを作るときに使う */
export { qabs, qdiv, qneg };
