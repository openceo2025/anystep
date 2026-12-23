/* 表・式・グラフを、1つの図の中で同時に見せる部品。比例・反比例・一次関数・y＝ax²・関数の利用で使う。画面には依存しない。
 *
 *   ほしい図                                        使うもの
 *   表の列とグラフの点が、同じ色で光る              FuncFig（1）
 *   表に「＋1」「×2」などの矢印をつける             FuncFig と hop・hopsAll（2）
 *   x の変域の帯 → グラフ → y の変域の帯            RangeFig（3）
 *   増加量の階段（段の高さが同じ・だんだん変わる）  stairsOn（4）
 *   グラフの点の下に、水の深さなどの棒を立てる      barsOn（4）
 *   絵とグラフを1つの図に入れる・グラフを2つならべる  Board（5）
 *   グラフだけでよい                                graph.ts の Plane をそのまま使う（この部品は要らない）
 *
 * 下の例は、tests/themes/linear.test.ts で、そのまま動かして確かめてある。
 *
 * ---- 1. 表とグラフをならべる（FuncFig） ----
 *
 *      const F = new FuncFig({ xs: [-1, 0, 1, 2, 3], ys: (x) => qadd(qmul(Q(2), x), Q(3)), top: HOP, bottom: HOP });
 *      F.scene({ y: 'none', alt: '…' })                         // 表の y は空らん。グラフは軸だけ
 *      F.scene({ y: [0, 1], pick: { 1: 'b' }, alt: '…' })       // 0・1 番目の列の y が入り、その点がグラフに落ちる。1 番目の列と点が、同じ色で光る
 *      F.scene({ y: [0, 1], mark: { 2: '？' }, alt: '…' })      // まだ分からないますに「？」
 *      F.scene({ hops: [hop('x', 1, 2, '+1'), hop('y', 1, 2, '+2')], on: F.g.line('f', 2, 3), eq: 'y=2x+3', alt: '…' })
 *    ・new は1回だけ。同じ F から、手ごとに scene を作る（表の列・目もり・点の場所が動かない）。
 *    ・表の x が同じ間かくで 0 をはさむときは、**表の列とグラフの x の位置が、たてにそろう**（列の真下に、その点がある）。
 *      そろえられないとき（1, 3, 4, 8 など）や align: false のときは、グラフの範囲を別に決める（F.aligned で分かる）。
 *    ・y が見えている列の点は、表のますからグラフまで飛んでいく（同じ id の点が、表の中で待っている）。何も書かなくてよい。
 *    ・y は整数・分数・小数（dec: true）。反比例の x＝0 のように値が無い所は null にすると、× と出る。
 *    ・on には、graph.ts の Plane の部品を、数学の座標のまま書ける。line・horiz・vert・hyper・pt・guide・stair は「部品のならび」なので
 *      [...F.g.line('f', 2, 3)]、fn・parab・region は「部品1つ」なので [F.g.parab('f', 1)] と書く。
 *    ・表のますの真ん中（紙の px）は F.cell(段, 列の番号)。段は 0 が x、1 が y。over に書く部品の置き場所に使う。
 *    ・式（eq）の場所は、点・軸・on の文字にかさならない所を自動でえらぶ。決めたいときは eq: { v: 'y=2x+3', at: 'br' }。
 *    ・表だけでよいときは plane: false。グラフの範囲を決めたいときは plane: { x: [-6, 6], y: [-4, 4] }（つまみで動かす図では、かならず決める）。
 *    ・まとめの図で指で動かす点は、id が fp-列の番号。動かした先は F.inv(p) で数学の座標になる。
 *
 * ---- 2. 表につける矢印 ----
 *
 *      hop('x', 0, 1, '+1')               列 0 → 列 1 の上の矢印（増加量）
 *      hop('y', 0, 3, '×3', { lift: 2 })  列 0 → 列 3 の下の矢印。長い矢印は lift: 2 にすると、短い矢印とかさならない
 *      hopsAll('y', 5, (i) => `+${2 * i + 1}`)   5列ある表の、となりどうし全部。同じ文字なら hopsAll('x', 5, '+1')
 *      side: { v: '×3' }                  表の右はしの「x の段 → y の段」の矢印（比例の y＝3x など。new のときに side: true で場所をあける）
 *    矢印の場所は、new のときの top・bottom（px）であける。1段なら HOP、2段なら HOP2、分数を書くなら HOP_TALL。
 *
 * ---- 3. 変域の図（RangeFig）：x の変域の帯を、グラフにぶつけて、y 軸へはね返す ----
 *
 *      const g = new Plane({ x: [-4, 6], y: [-6, 6] });
 *      const R = new RangeFig(g, { f: (x) => -2 * x + 3, x: [-1, 3], xt: ['-1', '3'], yt: ['5', '-3'], inc: [true, false] });
 *      g.scene([...g.line('f', -2, 3, { o: 0.4 }), ...R.at(1)], '…')
 *        at(1) x 軸の上の帯　at(2) 帯がグラフにぶつかり、その部分が太くなる　at(3) y 軸へはね返る　at(4) y 軸の上に y の変域の帯
 *    1 → 2 → 3 → 4 と順に図にすると、帯がのびる動きが自動でつく。端は inc で ●（ふくむ）と ○（ふくまない）。
 *    端の点の y を1つずつ見せたいときは R.at(2, { yt: [true, false], rays: [true, false] })（左の端だけ）。
 *      { fig: g.scene([…, ...R.walk(1)], '…'), tween: (t) => g.scene([…, ...R.walk(t)], '…'), ms: 2000 }
 *    で、点が左の端から右の端まで歩き、**通った所の y が、y 軸にぬられていく**（変域が何かが、いちばんよく分かる見せ方）。
 *    端の数を前の手で出してあるなら、R.walk(t, { yt: [true, true] })。
 *    y＝ax² のように、とちゅうで向きが変わるときは turn を書く（y の変域の端が、そこになる）：
 *      new RangeFig(g, { f: (x) => x * x, x: [-1, 2], turn: { x: 0, t: '0' } })
 *    y の変域から x の変域を求めるときは from: 'y'（帯の向きが逆になる）。R.lo・R.hi が y の変域の両はし。
 *    x ≧ 3 のように片側だけのときは x: [3, Infinity]（帯が図のふちまでのびて、矢印がつく）。
 *    数の置き場所は、帯・グラフ・ほかの数にかさならない所を、はじめに1回だけ自動で決める（手が進んでも動かない）。
 *
 * ---- 4. 階段（stairsOn）と、棒（barsOn） ----
 *
 *      stairsOn(g, 's', (x) => x * x, [0, 1, 2], { tx: () => '+1', ty: (i) => `+${2 * i + 1}` })
 *        x を区切って進んだときの、x の増加量（よこ）と y の増加量（たて）。直線なら同じ段がならび、曲線なら段の高さが変わる。
 *        段が低いときは、文字が次の段をかくさないように、自動でずれる。FuncFig の中では { …, ky: F.board!.ky } も渡す。
 *      barsOn(g, 'w', [0, 1, 2, 3], (x) => x + 2)
 *        x ごとに棒を立てる。棒の先をつないだものがグラフ、と見せたいときに。
 *
 * ---- 5. 座標平面を、紙（px）の上の好きな場所に置く（Board） ----
 *
 *      const B = new Board(new Plane({ x: [0, 5], y: [0, 20] }), { x: 30, y: 90, w: 280, h: 150 });
 *      paper([...B.base(), ...B.put(B.g.line('f', 3, 2)), ...table('t', [['x', '0', '1'], ['y', '2', '5']], { head: 'col' }).els], 260, '…', isScaleNum)
 *    絵（水そう・線香など）とグラフを、1つの図に入れたいときに。グラフを2つならべるときは、3つめに id の前につける文字を書く：
 *      new Board(g, { x: 24, y: 40, w: 126, h: 176 }, 'l') と new Board(g, { x: 184, y: 40, w: 126, h: 176 }, 'r')
 *    指で動かす点は B.inv(p) で数学の座標にもどす。paper の4つめの isScaleNum は、「かさなったら消してよいのは、目もりの数字だけ」という印。
 *
 * ---- 色の約束（どの関数の単元でも、同じにする） ----
 *    x のもの（x の増加量・x の変域）＝ b だいだい、y のもの（y の増加量・y の変域）＝ c 緑、グラフ ＝ a 青。
 *
 * ---- できないこと ----
 *    ・表は2段（x と y）だけ。段がもっとある表は chart.ts の table を、Board といっしょに使う。
 *    ・グラフが切れている変域（反比例で 0 をまたぐ -2≦x≦3 など）の RangeFig。
 *    ・Infinity（片側だけ）は、直線と放物線のためのもの。反比例の x ≧ 2 は、y が 0 に近づくだけで届かないので、使えない。
 *    ・表の列が多すぎると、数が読めない。整数なら 8 列、分数や 3けたの数なら 6 列くらいまで。 */
import { Q, gcd, qsub, type Rat } from '../core/rational.ts';
import { mWidth, mx } from '../math/m.ts';
import { nMx, qnum, toQ } from '../math/num.ts';
import { PW, at, paper, table, type Cell, type Table } from './chart.ts';
import { Plane, planeFor, type PlaneOpt } from './graph.ts';
import { BASE_W, curve, dotp, poly, sceneHeight, seg, transform, txt, type El, type GridEl, type P2, type Pen, type Scene } from './scene.ts';

/** 矢印を書く場所の高さ（px）：1段・2段・分数を書くとき */
export const HOP = 25;
export const HOP2 = 44;
export const HOP_TALL = 37;
/** 表の右の「x の段 → y の段」の矢印の場所（px） */
const SIDE = 46;

type Maybe<T> = T | null | undefined | false;
const real = (els: readonly Maybe<El>[]): El[] => els.filter((e): e is El => !!e);
const tall = (s: string | undefined): boolean => !!s && s.includes('[');

/* ---- 座標平面を、紙の上に置く ---- */

/** 紙の上の四角（px）。y は上から下へ数える */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
/** 座標平面（Plane）を、紙の上の四角の中に置いたもの。Plane の部品（数学の座標）を、紙の座標になおす */
export class Board {
  readonly g: Plane;
  readonly box: Box;
  /** 座標の 1 が、画面で何 px か（よこ・たて） */
  readonly kx: number;
  readonly ky: number;
  private readonly pre: string;

  /** pre は、1つの図に座標平面を2つ置くときの、id の前につける文字 */
  constructor(g: Plane, box: Box, pre: string = '') {
    this.g = g;
    this.box = box;
    this.pre = pre;
    this.kx = box.w / (g.x1 - g.x0);
    this.ky = box.h / (g.y1 - g.y0);
  }
  /** 数学の座標 → 紙の座標 */
  at(p: P2): P2 {
    return at(this.box.x + (p[0] - this.g.x0) * this.kx, this.box.y + (this.g.y1 - p[1]) * this.ky);
  }
  /** 紙の座標 → 数学の座標（まとめの図で、指で動かした先を読むとき） */
  inv(q: P2): P2 {
    return [this.g.x0 + (q[0] - this.box.x) / this.kx, this.g.y1 - (-q[1] - this.box.y) / this.ky];
  }
  /** Plane の部品を、紙の上に置く */
  put(els: readonly Maybe<El>[]): El[] {
    return real(els).map((e) => this.one(e));
  }
  /** 方眼・軸・目もり。軸の名前は、せまい所に置けるように、軸の先の内がわに書く */
  base(): El[] {
    const o0 = this.g.x0 <= 0 && this.g.x1 >= 0 && this.g.y0 <= 0 && this.g.y1 >= 0;
    return this.put(this.g.base()).flatMap((e): El[] => {
      if (e.k !== 'txt') return [e];
      const long = mWidth(mx(e.v)) > 1.6,
        id = e.id.slice(this.pre.length);
      if (id === 'axxn') return [long ? { ...e, dx: 8, dy: 27 } : { ...e, dx: 4, dy: -14, anchor: 'r' }];
      if (id === 'axyn' && !long) return [{ ...e, dx: -8, dy: 3, anchor: 'r' }];
      /* 原点のすぐ下の数字は、O とかさなるので書かない */
      const m = /^axy(-[0-9.]+)$/.exec(id);
      return m && o0 && -Number(m[1]) * this.ky < 24 ? [] : [e];
    });
  }
  private one(e: El): El {
    const id = this.pre + e.id;
    const { kx, ky } = this;
    switch (e.k) {
      case 'seg':
      case 'dim':
        return { ...e, id, a: this.at(e.a), b: this.at(e.b) };
      case 'poly':
        return { ...e, id, p: e.p.map((q) => this.at(q)) };
      case 'circ':
      case 'arc':
        return { ...e, id, c: this.at(e.c), r: e.r * kx, ry: (e.ry ?? e.r) * ky };
      case 'ang': {
        /* 角は、紙の上の見た目の向きになおす（たてとよこの縮尺がちがうので） */
        const R = Math.PI / 180,
          px = (a: number): number => Math.atan2(Math.sin(a * R) * ky, Math.cos(a * R) * kx) / R;
        const a0 = px(e.a0);
        return { ...e, id, c: this.at(e.c), a0, a1: a0 + ((((px(e.a1) - a0) % 360) + 360) % 360) };
      }
      case 'grid':
        return this.grid(e, id);
      default:
        return { ...e, id, p: this.at(e.p) };
    }
  }
  /** 方眼を1本の折れ線で書く（まわりのわくを1周してから、たての線、よこの線）。線が重なっても、こさは変わらない */
  private grid(e: GridEl, id: string): El {
    const { x0, x1, y0, y1 } = e.box;
    const p: P2[] = [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
      [x0, y0],
    ];
    let up = true;
    for (let i = Math.ceil(x0 / e.sx - 1e-6); i * e.sx <= x1 + 1e-6; i++, up = !up) p.push([i * e.sx, up ? y0 : y1], [i * e.sx, up ? y1 : y0]);
    /* よこの線のはじめ（左下か左上のかど）へ、わくの上を通ってもどる */
    if (!up) p.push([x0, y1]);
    p.push([x0, y0]);
    let right = true;
    for (let i = Math.ceil(y0 / e.sy - 1e-6); i * e.sy <= y1 + 1e-6; i++, right = !right) p.push([right ? x0 : x1, i * e.sy], [right ? x1 : x0, i * e.sy]);
    return curve(id, p.map((q) => this.at(q)), { w: 0.8, pen: e.pen ?? 'g', o: e.o ?? 0.34, enter: 'none' });
  }
}

/* ---- 表につける矢印 ---- */

export interface Hop {
  /** x の段（表の上）か、y の段（表の下）か */
  row: 'x' | 'y';
  from: number;
  to: number;
  /** 矢印につける文字（記法。'+1'・'×2' など） */
  v?: string;
  pen?: Pen;
  /** 段の高さ（1 か 2） */
  lift?: number;
  hot?: boolean;
}
/** 表の矢印。色は、x の段がだいだい、y の段が緑 */
export const hop = (row: 'x' | 'y', from: number, to: number, v?: string, o: Partial<Pick<Hop, 'pen' | 'lift' | 'hot'>> = {}): Hop => ({ row, from, to, ...(v ? { v } : {}), ...o });
/** となりあう列ぜんぶに、同じ段の矢印をつける。v は、文字か、番号から文字を作る関数 */
export const hopsAll = (row: 'x' | 'y', n: number, v: string | ((i: number) => string | undefined), o: Partial<Pick<Hop, 'pen' | 'hot'>> = {}): Hop[] =>
  Array.from({ length: Math.max(0, n - 1) }, (_, i) => hop(row, i, i + 1, typeof v === 'string' ? v : v(i), o));

/** 弧の矢印（紙の座標）。(x0, y) から (x1, y) へ、up なら上に、そうでなければ下に、h px ふくらむ。
 *  線と矢じりを1本の折れ線で書くので、描かれるように出てきて、長さが変わるときもなめらかに動く */
export function arcArrow(id: string, x0: number, x1: number, y: number, h: number, o: { up?: boolean; pen?: Pen; w?: number; hot?: boolean } = {}): El {
  const s = o.up === false ? 1 : -1,
    n = 14;
  const q = (t: number): [number, number] => [x0 + (x1 - x0) * t, y + s * 4 * h * t * (1 - t)];
  const p = Array.from({ length: n + 1 }, (_, i) => q(i / n));
  const [ex, ey] = q(1),
    [bx, by] = q(1 - 5.5 / Math.max(12, Math.abs(x1 - x0) + h));
  const L = Math.hypot(ex - bx, ey - by) || 1,
    ux = (ex - bx) / L,
    uy = (ey - by) / L,
    z = 6;
  const barb = (k: number): [number, number] => [ex - ux * z - k * uy * z * 0.62, ey - uy * z + k * ux * z * 0.62];
  return curve(id, [...p, barb(1), [ex, ey] as [number, number], barb(-1)].map(([a, b]) => at(a, b)), { w: 1.9, ...(o.pen ? { pen: o.pen } : {}), ...(o.w ? { w: o.w } : {}), ...(o.hot ? { hot: true } : {}) });
}

/* ---- 表とグラフ ---- */

export type Num = number | Rat;
export interface FuncFigOpt {
  /** 表の x（数か分数）。省くと、表を出さない */
  xs?: readonly Num[];
  /** 表の y。x から求める関数か、x と同じ数だけならべたもの。null は「値が無い」（反比例の x＝0 など。× と出る） */
  ys?: ((x: Rat) => Num | null) | readonly (Num | null)[];
  /** 表の段の名前（記法）。省くと x と y */
  names?: readonly [string, string];
  /** グラフの範囲や軸の名前。省くと、表の点がぜんぶ入る範囲を自動で決める。false なら、表だけの図 */
  plane?: Partial<PlaneOpt> | false;
  /** 表の点のほかに、グラフに入れたい点（数学の座標） */
  extra?: readonly P2[];
  /** 表の上・下にあける、矢印の場所（px）。HOP・HOP2・HOP_TALL。省くと 0 */
  top?: number;
  bottom?: number;
  /** 表の右に「x の段 → y の段」の矢印の場所をあける */
  side?: boolean;
  /** 表の列とグラフの x の位置をそろえるか。省くと、そろえられるときはそろえる */
  align?: boolean;
  /** 1段の高さ（省くと、分数があれば 34、無ければ 26）と、文字の大きさ */
  rowH?: number;
  size?: number;
  /** 図ぜんたいの高さ（px）。省くと、グラフがあれば 264 */
  h?: number;
  /** 数を、小数で書く（割り切れないときは分数） */
  dec?: boolean;
}
export type Corner = 'tl' | 'tr' | 'bl' | 'br';
export interface FuncView {
  /** 表の y が見えている列（番号）。省くと、ぜんぶ */
  y?: readonly number[] | 'all' | 'none';
  /** グラフに点が出ている列。省くと、y が見えている列 */
  dots?: readonly number[] | 'all' | 'none';
  /** 色をつける列（番号 → 色）。表の列とグラフの点が、同じ色で光る */
  pick?: Readonly<Record<number, Pen>>;
  /** y が見えていないますに書く文字（番号 → 記法。'？' など） */
  mark?: Readonly<Record<number, string>>;
  /** 表の矢印 */
  hops?: readonly Hop[];
  /** 表の右の「x の段 → y の段」の矢印 */
  side?: { v: string; pen?: Pen; hot?: boolean };
  /** 表の列から、グラフの点（または軸）まで下ろす点線（列の番号。列とグラフがそろっているときだけ出る） */
  drops?: readonly number[];
  /** グラフに重ねる部品（graph.ts の Plane の部品を、数学の座標のまま） */
  on?: readonly Maybe<El>[];
  /** 紙の座標で書いた部品（いちばん上に重なる） */
  over?: readonly Maybe<El>[];
  /** 図の中に出す式（記法）。at を省くと、点からいちばん遠いかどに置く */
  eq?: string | { v: string; at?: Corner; size?: number };
  alt: string;
}
const LOW = /^(?:[A-Za-z]+-)?ax(?:[xy]-?[0-9.]+|O)$/;
/** ほかの文字と重なったら消してよい文字（目もりの数字）か。paper の4つめに渡す */
export const isScaleNum = (id: string): boolean => LOW.test(id);

/** 点の下にかくれる目もりの数字を、はずす（「−1」の − だけが点にかくれて、「1」に見えることがある）。紙の座標（px）の部品に使う */
export function clearScale(els: readonly El[]): El[] {
  const dots = els.filter((e) => e.k === 'dot' && e.o !== 0);
  return els.filter((e) => {
    if (e.k !== 'txt' || !isScaleNum(e.id)) return true;
    const w = (mWidth(mx(e.v)) * (e.size ?? 11)) / 2,
      x = e.p[0] + (e.dx ?? 0) + (e.anchor === 'l' ? w : e.anchor === 'r' ? -w : 0),
      y = e.p[1] - (e.dy ?? 0);
    return !dots.some((d) => d.k === 'dot' && Math.abs(d.p[0] - x) < w + (d.r ?? 4) + 0.5 && Math.abs(d.p[1] - y) < (e.size ?? 11) * 0.36 + (d.r ?? 4) - 1.5);
  });
}

/** 有理数の「いちばん大きい、共通のきざみ」 */
const qgcd = (a: Rat, b: Rat): Rat => Q(gcd(a.n * b.d, b.n * a.d), a.d * b.d);
/** 数が何列かあるとき、同じ間かくならその間かく。ちがえば null */
export function evenStep(xs: readonly Num[]): Rat | null {
  const q = xs.map(toQ);
  if (q.length < 2) return null;
  const s = qsub(q[1], q[0]);
  if (s.n <= 0) return null;
  for (let i = 2; i < q.length; i++) {
    const d = qsub(q[i], q[i - 1]);
    if (d.n !== s.n || d.d !== s.d) return null;
  }
  return s;
}

export class FuncFig {
  /** グラフの座標平面。部品（line・fn・pt など）を作るのに使う */
  readonly g: Plane;
  /** 座標平面を紙に置いたもの（グラフが無いときは null） */
  readonly board: Board | null;
  /** 表の列とグラフの x の位置が、たてにそろっているか */
  readonly aligned: boolean;
  readonly xs: readonly Rat[];
  readonly ys: readonly (Rat | null)[];
  /** 図の高さ（px） */
  readonly h: number;
  private readonly o: FuncFigOpt;
  private readonly rowH: number;
  private readonly size: number;
  private readonly tw: number;
  private readonly cols: number[];
  private readonly t: Table | null;
  /** 表の点を結ぶ線（紙の座標）。式を書く場所をえらぶのに使う */
  private track: [number, number][] = [];

  constructor(o: FuncFigOpt) {
    this.o = o;
    const xs = (o.xs ?? []).map(toQ);
    const src = o.ys;
    const ys = xs.map((x, i): Rat | null => {
      const y = typeof src === 'function' ? src(x) : (src?.[i] ?? null);
      return y === null || y === undefined ? null : toQ(y);
    });
    this.xs = xs;
    this.ys = ys;
    const n = xs.length,
      top = o.top ?? 0,
      bottom = o.bottom ?? 0;
    const mxs = [...xs, ...ys].map((q) => (q ? this.num(q) : ''));
    this.size = o.size ?? (mxs.some(tall) ? 13.5 : 15);
    this.rowH = o.rowH ?? (mxs.some(tall) ? 34 : 26);
    this.tw = PW - (o.side ? SIDE : 0);
    const [xn, yn] = o.names ?? ['x', 'y'];
    const head = Math.max(26, Math.max(mWidth(mx(xn)), mWidth(mx(yn))) * this.size + 12);
    this.cols = [head, ...xs.map(() => (this.tw - head) / Math.max(1, n))];
    this.t = n ? this.table({ y: 'none', alt: '' }) : null;
    const tb = n ? top + this.rowH * 2 + bottom : 0;

    const pts: P2[] = [...xs.flatMap((x, i): P2[] => (ys[i] ? [[qnum(x), qnum(ys[i]!)]] : [])), ...(o.extra ?? [])];
    if (o.plane === false) {
      this.g = planeFor(pts);
      this.board = null;
      this.aligned = false;
      this.h = o.h ?? tb;
      return;
    }
    const po = o.plane ?? {};
    const H = (this.h = o.h ?? 264);
    const st = evenStep(xs);
    const span = st ? [qnum(xs[0]) - qnum(st) / 2, qnum(xs[n - 1]) + qnum(st) / 2] : null;
    const can = !!span && !po.x && span[0] < 0 && span[1] > 0;
    this.aligned = o.align ?? can;
    const longX = mWidth(mx(po.xName ?? 'x')) > 1.6,
      longY = mWidth(mx(po.yName ?? 'y')) > 1.6;
    const hh = H - tb;
    /* y の範囲は、点がぜんぶ入るように自動で決める。よこは、表とそろえるなら表の列から決める */
    const auto0 = planeFor(pts.length ? pts : [[0, 0]], { least: 4, cx: 12, cy: Math.max(6, Math.round(hh / 17)), ...po });
    /* 数字は、たてに 24px より近づかないように、とばして書く */
    const [Y0, Y1] = po.y ?? [auto0.y0, auto0.y1];
    let ny = po.ny ?? auto0.sy;
    for (const k of [1, 2, 4, 5, 10, 20, 50, 100]) {
      ny = po.ny ?? auto0.sy * k;
      if (((Y1 - Y0) / ny) * 24 <= hh - 20) break;
    }
    const auto = new Plane({ sx: auto0.sx, sy: auto0.sy, ...po, x: [auto0.x0, auto0.x1], y: [auto0.y0, auto0.y1], ny });
    let g = auto;
    if (this.aligned && span && st) {
      const gs = qnum(qgcd(st, xs[0].n ? xs[0] : st)),
        s = (span[1] - span[0]) / gs <= 26 ? gs : qnum(st);
      const nx = (span[1] - span[0]) / s <= 12 ? s : qnum(st);
      g = new Plane({ sy: auto.sy, ny, ...po, x: [span[0], span[1]], y: po.y ?? [auto.y0, auto.y1], sx: po.sx ?? s, nx: po.nx ?? nx });
    }
    this.g = g;
    const gt = longY ? 22 : n ? 9 : 7,
      gb = longX ? 36 : g.y0 >= 0 ? 19 : 7;
    const wide = g.x0 >= 0 ? Math.max(24, Math.max(...[g.y0, g.y1].map((v) => mWidth(mx(nMx(Math.round(v * 100) / 100, true))))) * 11.5 + 9) : 4;
    const box: Box = this.aligned ? { x: head, y: tb + gt, w: this.tw - head, h: hh - gt - gb } : { x: wide, y: tb + gt, w: PW - wide - 8, h: hh - gt - gb };
    this.board = new Board(g, box);
    this.track = this.trackOf(pts.filter((_, i) => i < xs.length));
  }
  /** 数の書き方（表と同じ） */
  num(q: Num): string {
    return nMx(toQ(q), !!this.o.dec);
  }
  /** 表の、その列の真ん中（紙の px）。row は 0 が x の段、1 が y の段 */
  cell(row: 0 | 1, i: number): [number, number] {
    return this.t!.mid(row, i + 1);
  }
  /** 紙の座標 → 数学の座標（指で動かす点の行き先を読む） */
  inv(q: P2): P2 {
    return this.board ? this.board.inv(q) : q;
  }
  private table(v: FuncView): Table {
    const show = this.set(v.y ?? 'all');
    const { names } = this.o;
    const cell = (s: string, i: number, on: boolean): Cell | null => {
      if (!on && !v.mark?.[i]) return v.pick?.[i] ? { v: '', fill: v.pick[i] } : null;
      const p = v.pick?.[i];
      if (!on) return { v: v.mark![i], pen: p ?? 'g', bold: true, ...(p ? { fill: p } : {}) };
      return { v: s, ...(p ? { pen: p, fill: p, bold: true } : {}) };
    };
    const rows = [
      [names?.[0] ?? 'x', ...this.xs.map((x, i) => cell(this.num(x), i, true))],
      [names?.[1] ?? 'y', ...this.ys.map((y, i) => cell(y ? this.num(y) : '×', i, show.has(i)))],
    ];
    return table('ft', rows, { head: 'col', rowH: this.rowH, size: this.size, cols: this.cols, x: 0, y: this.o.top ?? 0, w: this.tw });
  }
  private set(v: readonly number[] | 'all' | 'none'): Set<number> {
    return new Set(v === 'all' ? this.xs.map((_, i) => i) : v === 'none' ? [] : v);
  }

  /** 図にする */
  scene(v: FuncView): Scene {
    const B = this.board;
    const show = this.set(v.y ?? 'all'),
      dots = v.dots === undefined ? show : this.set(v.dots);
    const els: El[] = B ? [...B.base(), ...B.put(v.on ?? [])] : [];
    const { top = 0 } = this.o;
    if (this.t) {
      const y1 = top + this.rowH * 2;
      if (B && this.aligned)
        for (const i of v.drops ?? []) {
          const [cx] = this.cell(1, i),
            y = this.ys[i],
            p = B.at([qnum(this.xs[i]), y && dots.has(i) ? qnum(y) : B.g.y0 <= 0 && B.g.y1 >= 0 ? 0 : B.g.y0]);
          els.push(seg(`fd-${i}`, at(cx, y1), [cx, p[1]], { dash: true, w: 1.3, pen: v.pick?.[i] ?? 'g', enter: 'fade' }));
        }
      els.push(...this.table(v).els.filter((e) => e.k !== 'txt' || e.v));
      /* 線をぜんぶ引いてから、文字を書く（長い矢印が、短い矢印の文字の上を通らないように） */
      const hs = (v.hops ?? []).map((h) => this.hop(h, top, y1));
      els.push(...hs.flatMap((h) => h.slice(0, 1)), ...hs.flatMap((h) => h.slice(1)));
      if (v.side) {
        const x = this.tw + 3,
          a = top + this.rowH * 0.5,
          b = top + this.rowH * 1.5,
          k = 11,
          pen = v.side.pen ?? 'd';
        const q = (t: number): [number, number] => [x + 4 * k * t * (1 - t), a + (b - a) * t];
        const line = Array.from({ length: 13 }, (_, i) => q(i / 12));
        els.push(curve('fs', [...line, [x + 7.5, b - 2.2] as [number, number], [x, b] as [number, number], [x + 3.4, b - 7.4] as [number, number]].map(([X, Y]) => at(X, Y)), { w: 1.9, pen, ...(v.side.hot ? { hot: true } : {}) }));
        els.push(txt('fs-t', at(x + k + 4, (a + b) / 2), v.side.v, { anchor: 'l', size: 14, bold: true, pen }));
      }
    }
    if (v.eq && B) els.push(this.eq(typeof v.eq === 'string' ? { v: v.eq } : v.eq, B, B.put(v.on ?? [])));
    /* 点：グラフにまだ出ていない点は、表の y のますの中で、見えないまま待っている。出すときは、そこから飛んでいく */
    if (B && this.t)
      this.xs.forEach((x, i) => {
        const y = this.ys[i];
        if (!y) return;
        const p: P2 = [qnum(x), qnum(y)];
        if (p[1] > B.g.y1 + 1e-9 || p[1] < B.g.y0 - 1e-9 || p[0] > B.g.x1 + 1e-9 || p[0] < B.g.x0 - 1e-9) return;
        const on = dots.has(i),
          pen = v.pick?.[i] ?? 'a';
        const [cx, cy] = this.cell(1, i);
        els.push(on ? dotp(`fp-${i}`, B.at(p), { pen, r: v.pick?.[i] ? 5.6 : 4.4, ...(v.pick?.[i] ? { hot: true } : {}) }) : dotp(`fp-${i}`, at(cx, cy), { pen, r: 4.4, o: 0, enter: 'none' }));
      });
    els.push(...real(v.over ?? []));
    return paper(clearScale(els), this.h, v.alt, isScaleNum);
  }

  private hop(h: Hop, top: number, y1: number): El[] {
    const up = h.row === 'x',
      id = `fh-${h.row}-${h.from}-${h.to}`,
      pen = h.pen ?? (up ? 'b' : 'c'),
      lift = h.lift ?? 1;
    const s = h.to > h.from ? 1 : -1;
    const x0 = this.cell(0, h.from)[0] + 4 * s,
      x1 = this.cell(0, h.to)[0] - 4 * s,
      y = up ? top - 2.5 : y1 + 2.5;
    /* 2段目の矢印は、1段目の文字の外がわを通る */
    const H = 8 + (lift - 1) * 19;
    const out: El[] = [arcArrow(id, x0, x1, y, H, { up, pen, ...(h.hot ? { hot: true } : {}) })];
    if (h.v) {
      const d = H + (tall(h.v) ? 14.5 : 8.5);
      out.push(txt(`${id}-t`, at((x0 + x1) / 2, up ? y - d : y + d), h.v, { pen, size: tall(h.v) ? 12.5 : 13.5, bold: true, ...(lift > 1 || (h.to - h.from) ** 2 > 1 ? {} : { box: true }) }));
    }
    return out;
  }
  /** グラフの式。線・点・軸・グラフの上の文字（on）にかさならない所をさがして置く。
   *  じゃまなものが無ければ、同じ長さの式は、いつも同じ場所になる */
  private eq(e: { v: string; at?: Corner; size?: number }, B: Board, on: readonly El[]): El {
    const { x, y, w, h } = B.box,
      size = e.size ?? 16,
      half = tall(e.v) ? size * 1.15 : size * 0.7,
      W = mWidth(mx(e.v)) * size + 4;
    const [ax, ay0] = B.at([0, 0]),
      ay = -ay0;
    const xs = [x + 7, x + w - 9 - W, ...(ax + 10 + W < x + w && ax > x ? [ax + 10] : []), ...(ax - 22 - W > x ? [ax - 22 - W] : [])],
      ys = [y + half + 3, y + h - half - 3, ...(ay - half - 5 > y + half && ay < y + h ? [ay - half - 5] : [])];
    /* on の文字（階段の「＋2」など）が、紙の上でしめる四角 */
    const words = on.flatMap((t): [number, number, number, number][] => {
      if (t.k !== 'txt' || !t.v) return [];
      const z = t.size ?? 15,
        tw = mWidth(mx(t.v)) * z,
        th = z * (tall(t.v) ? 1.1 : 0.6),
        X = t.p[0] + (t.dx ?? 0),
        Y = (t.dy ?? 0) - t.p[1],
        x0 = t.anchor === 'l' ? X : t.anchor === 'r' ? X - tw : X - tw / 2;
      return [[x0, Y - th, x0 + tw, Y + th]];
    });
    let best: [number, number] = [xs[0], ys[0]];
    if (e.at) best = [e.at.endsWith('l') ? xs[0] : xs[1], e.at.startsWith('t') ? ys[0] : ys[1]];
    else {
      let m = Infinity;
      for (const Y of ys)
        for (const X of xs) {
          const hit = (px: number, py: number, d: number): boolean => px > X - d && px < X + W + d && py > Y - half - d && py < Y + half + d;
          let s = 0;
          for (const [px, py] of this.track) s += hit(px, py, 4) ? 6 : hit(px, py, 14) ? 0.6 : 0;
          for (const [a, b, c, d] of words) if (a < X + W + 3 && c > X - 3 && b < Y + half + 2 && d > Y - half - 2) s += 20;
          if (ax > X - 2 && ax < X + W + 2) s += 9;
          if (ay > Y - half - 1 && ay < Y + half + 1) s += 9;
          if (hit(ax - 12, y + 6, 6)) s += 12;
          if (hit(x + w - 4, ay - 11, 5)) s += 6;
          if (s < m - 1e-9) {
            m = s;
            best = [X, Y];
          }
        }
    }
    return txt('feq', at(best[0], best[1]), e.v, { anchor: 'l', size, bold: true, box: true, pen: 'a' });
  }
  /** 表の点を順に結んだ線を、細かく区切った点。両はしは、グラフのふちまでのばす */
  private trackOf(pts: readonly P2[]): [number, number][] {
    const B = this.board!,
      { x, y, w, h } = B.box;
    const q = pts.map((p): [number, number] => [B.at(p)[0], -B.at(p)[1]]).sort((a, b) => a[0] - b[0]);
    if (q.length < 2) return q;
    const ext = (a: [number, number], b: [number, number]): [number, number] => [a[0] + (a[0] - b[0]) * 6, a[1] + (a[1] - b[1]) * 6];
    const all = [ext(q[0], q[1]), ...q, ext(q[q.length - 1], q[q.length - 2])];
    const out: [number, number][] = [];
    for (let i = 1; i < all.length; i++) {
      const [a, b] = [all[i - 1], all[i]],
        n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 7));
      for (let k = 0; k <= n; k++) {
        const X = a[0] + ((b[0] - a[0]) * k) / n,
          Y = a[1] + ((b[1] - a[1]) * k) / n;
        if (X >= x && X <= x + w && Y >= y && Y <= y + h) out.push([X, Y]);
      }
    }
    return out;
  }
}

/* ---- 変域の図 ---- */

export interface RangeSpec {
  /** 関数（図の座標なので、ふつうの数でよい） */
  f: (x: number) => number;
  /** x の変域の、左の端と右の端。x ≧ 3 のように片側だけのときは、もう一方を Infinity・-Infinity にする（図のふちまでのびて、矢印がつく） */
  x: readonly [number, number];
  /** 端をふくむか（≦ なら true、＜ なら false）。省くと、どちらもふくむ */
  inc?: readonly [boolean, boolean];
  /** 端の x の書き方（記法）。省くと、そのままの数 */
  xt?: readonly [string, string];
  /** 左の端・右の端での y の書き方（記法）。省くと、そのままの数 */
  yt?: readonly [string, string];
  /** とちゅうで増え方の向きが変わる所（y＝ax² なら { x: 0, t: '0' }） */
  turn?: { x: number; t: string };
  /** どちらから求めるか。省くと x の変域から */
  from?: 'x' | 'y';
  /** 帯・端の点の色（省くと、x がだいだい、y が緑） */
  px?: Pen;
  py?: Pen;
}
/** y の変域の端 */
export interface RangeEnd {
  y: number;
  /** 書き方（記法） */
  t: string;
  /** ふくむか */
  inc: boolean;
  /** そのときの x */
  x: number;
  /** 端が無い（どこまでも続く）側か。このとき y・x は、図のふちの値 */
  inf?: boolean;
}
export interface RangeShow {
  /** y の端の数を、y 軸に書くか（左の端の分・右の端の分）。省くと、k = 4 のときに両方 */
  yt?: readonly [boolean, boolean];
  /** 端の点から y 軸への点線を書くか。省くと、yt と同じ */
  rays?: readonly [boolean, boolean];
  /** x の端の数を、x 軸に書くか。省くと書く（from: 'y' のときは k = 4 から） */
  xt?: boolean;
}
type Flat = 'axis' | 'full' | 'curve' | null;
const SAMPLES = 24;
/** 端の数を書く場所：軸の上の点からのずれ（px） */
interface Spot {
  dx: number;
  dy: number;
  anchor: 'c' | 'l' | 'r';
}
type Rect = readonly [x0: number, y0: number, x1: number, y1: number];
const hit = (a: Rect, b: Rect): boolean => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

export class RangeFig {
  readonly lo: RangeEnd;
  readonly hi: RangeEnd;
  private readonly g: Plane;
  private readonly r: RangeSpec;
  /** 左・右の端が無い（どこまでも続く）か */
  private readonly inf: readonly [boolean, boolean];
  /** x の帯の両はし。どこまでも続く側は、軸の矢印のすぐ手前までのばす */
  private readonly xe: readonly [number, number];
  private readonly kx: number;
  private readonly ky: number;
  /** 軸のある所（原点が図の外にあるときは、図のふち） */
  private readonly ax: number;
  private readonly ay: number;
  /** 曲線の上の点（帯をぶつける所） */
  private readonly c: P2[];
  private readonly px: Pen;
  private readonly py: Pen;
  /** y 軸に書く数：左の端・右の端・折り返し点（要らないものは null） */
  private readonly ye: readonly (RangeEnd | null)[];
  /** 左の端と右の端が同じ高さか（数を1つだけ書く） */
  private readonly oneY: boolean;
  private readonly xt: readonly [string, string];
  /** 数の置き場所。どの手の図でも同じ所に出るように、はじめに1回だけ決める */
  private readonly spots: ReadonlyMap<string, Spot>;

  /** scale は、座標の 1 が何 px か。Plane.scene で図にするなら省ける。Board に置くなら { kx: B.kx, ky: B.ky } */
  constructor(g: Plane, r: RangeSpec, scale?: { kx: number; ky: number }) {
    this.g = g;
    this.r = r;
    const s = g.scene([], '');
    const T = scale ? null : transform(s, BASE_W, sceneHeight(s, BASE_W));
    this.kx = scale?.kx ?? T!.sx;
    this.ky = scale?.ky ?? T!.sy;
    this.ax = g.y0 <= 0 && g.y1 >= 0 ? 0 : g.y0;
    this.ay = g.x0 <= 0 && g.x1 >= 0 ? 0 : g.x0;
    this.px = r.px ?? 'b';
    this.py = r.py ?? 'c';
    const inf = (this.inf = [!Number.isFinite(r.x[0]), !Number.isFinite(r.x[1])] as const);
    /* 端が無い側は、グラフが図の外へ出る所まで */
    const edge = (from: number, to: number): number => {
      const n = 600;
      let last = from;
      for (let i = 1; i <= n; i++) {
        const x = from + ((to - from) * i) / n,
          y = r.f(x);
        if (y < g.y0 - 1e-9 || y > g.y1 + 1e-9) break;
        last = x;
      }
      return last;
    };
    const p = inf[0] ? edge(inf[1] ? 0 : r.x[1], g.x0) : r.x[0],
      q = inf[1] ? edge(inf[0] ? 0 : r.x[0], g.x1) : r.x[1],
      inc = r.inc ?? [true, true];
    this.r = r = { ...r, x: [p, q] };
    this.xe = [inf[0] ? g.x0 + 12 / this.kx : p, inf[1] ? g.x1 - 14 / this.kx : q];
    /* とちゅうの折り返し点がぬけないように、点のならびに入れておく */
    const xs = Array.from({ length: SAMPLES + 1 }, (_, i) => p + ((q - p) * i) / SAMPLES);
    if (r.turn && r.turn.x > p && r.turn.x < q) {
      const k = Math.min(SAMPLES - 1, Math.max(1, Math.round(((r.turn.x - p) / (q - p)) * SAMPLES)));
      xs[k] = r.turn.x;
    }
    this.c = xs.map((x) => [x, r.f(x)]);
    const t = (v: number, s?: string): string => s ?? nMx(Math.round(v * 1e4) / 1e4, true);
    const ends: RangeEnd[] = [
      { x: p, y: r.f(p), t: t(r.f(p), r.yt?.[0]), inc: inc[0], inf: inf[0] },
      { x: q, y: r.f(q), t: t(r.f(q), r.yt?.[1]), inc: inc[1], inf: inf[1] },
    ];
    if (r.turn && r.turn.x > p && r.turn.x < q) ends.push({ x: r.turn.x, y: r.f(r.turn.x), t: r.turn.t, inc: true });
    /* 同じ高さの端が2つあるときは、ふくむほうを使う */
    /* どこまでも続く側は、図のふちより先まで行く。ほかの端より、かならず外にあるとみなす */
    const deep = (e: RangeEnd): number => (e.inf ? e.y + Math.sign(e.y - r.f(e.x + (e.x === p ? 1 : -1) * 0.01)) * 1e6 : e.y);
    const pick = (s: 1 | -1): RangeEnd => ends.reduce((a, b) => (s * (deep(b) - deep(a)) > 1e-9 || (Math.abs(deep(b) - deep(a)) < 1e-9 && b.inc && !a.inc) ? b : a));
    this.lo = pick(-1);
    this.hi = pick(1);
    this.xt = r.xt ?? [nMx(p, true), nMx(q, true)];
    const same = !inf[0] && !inf[1] && Math.abs(ends[0].y - ends[1].y) < 1e-9,
      turn = ends[2];
    this.ye = [inf[0] ? null : ends[0], same || inf[1] ? null : ends[1], turn && (this.lo === turn || this.hi === turn) ? turn : null];
    this.oneY = same;
    this.spots = this.place();
  }

  /** 端の数を書く場所を決める。数どうし・帯・グラフ・軸にかさならない組み合わせを、ぜんぶためしてえらぶ */
  private place(): Map<string, Spot> {
    const { g, r, kx, ky, ax, ay, lo, hi } = this;
    const X = (x: number): number => (x - g.x0) * kx,
      Y = (y: number): number => (g.y1 - y) * ky;
    const W = X(g.x1),
      H = Y(g.y0);
    type Label = { id: string; x: number; y: number; w: number; h: number; c: (Spot & { cost: number })[]; row: 'x' | 'y' };
    const size = (t: string): [number, number] => [mWidth(mx(t)) * 14.5, tall(t) ? 32 : 17];
    const list: Label[] = [];
    this.xt.forEach((t, i) => {
      if (this.inf[i]) return;
      const [w, h] = size(t),
        d = h > 20 ? 22 : 15,
        /* グラフのある側の反対がわに書く */
        s = r.f(r.x[i]) >= ax - 1e-9 ? 1 : -1,
        out = (i ? 1 : -1) * (w / 2 + 6);
      const c = [
        [0, s * d, 0],
        [out, s * d, 0.5],
        [0, -s * d, 0.8],
        [out, -s * d, 1.2],
        [-out, s * d, 1.6],
        [-out, -s * d, 2],
      ].map(([dx, dy, cost]) => ({ dx, dy, cost, anchor: 'c' as const }));
      list.push({ id: `xt${i}`, x: X(r.x[i]), y: Y(ax), w, h, c, row: 'x' });
    });
    /* y の数は、端の点の反対がわに書く（端の点から来る点線にかさならない）。
     * 端の点が軸の上にあるときは、グラフの部分が少ないほうの側 */
    const more = r.x[1] - ay >= ay - r.x[0];
    this.ye.forEach((e, i) => {
      if (!e) return;
      const [w, h] = size(e.t),
        left = Math.abs(e.x - ay) * kx < 7 ? more : e.x > ay,
        k = h / 2 + 5.5;
      const c = [true, false].flatMap((near) => [0, -k, k].map((dy) => ({ dx: near === left ? -9 : 9, dy, cost: (near ? 0 : 0.9) + (dy ? 0.4 : 0), anchor: near === left ? ('r' as const) : ('l' as const) })));
      list.push({ id: `yt${i}`, x: X(ay), y: Y(e.y), w, h, c, row: 'y' });
    });
    const curveAt = this.c.map((q): [number, number] => [X(q[0]), Y(q[1])]);
    const dots: [number, number][] = [
      ...r.x.flatMap((x): [number, number][] => [[X(x), Y(ax)], [X(x), Y(r.f(x))]]),
      ...[lo, hi].map((e): [number, number] => [X(ay), Y(e.y)]),
    ];
    const bandX: Rect = [X(r.x[0]) - 5, Y(ax) - 5, X(r.x[1]) + 5, Y(ax) + 5],
      bandY: Rect = [X(ay) - 5, Y(hi.y) - 5, X(ay) + 5, Y(lo.y) + 5];
    const rect = (l: Label, c: Spot): Rect => {
      const x = l.x + c.dx,
        x0 = c.anchor === 'l' ? x : c.anchor === 'r' ? x - l.w : x - l.w / 2;
      return [x0 - 2, l.y + c.dy - l.h / 2, x0 + l.w + 2, l.y + c.dy + l.h / 2];
    };
    /** ほかの数とは関係なく決まる分の、わるさ */
    const own = (l: Label, b: Rect): number => {
      let s = 0;
      if (hit(b, l.row === 'x' ? bandY : bandX)) s += 25;
      if (l.row === 'x' ? hit(b, [X(ay) - 1, -10, X(ay) + 1, H + 10]) : hit(b, [-10, Y(ax) - 1, W + 10, Y(ax) + 1])) s += 2;
      if (curveAt.some(([x, y]) => hit(b, [x - 3, y - 3, x + 3, y + 3]))) s += 8;
      s += dots.filter(([x, y]) => hit(b, [x - 5, y - 5, x + 5, y + 5])).length * 10;
      for (const x of r.x) if (hit(b, [Math.min(X(x), X(ay)), Y(r.f(x)) - 1, Math.max(X(x), X(ay)), Y(r.f(x)) + 1])) s += 4;
      if (b[0] < -14 || b[2] > W + 14 || b[1] < -16 || b[3] > H + 16) s += 30;
      return s;
    };
    const all = list.map((l) =>
      l.c
        .map((c) => {
          const b = rect(l, c);
          return { c, b, cost: c.cost + own(l, b) };
        })
        .sort((a, b) => a.cost - b.cost),
    );
    let best: Spot[] = all.map((a) => a[0].c),
      m = Infinity;
    const go = (i: number, sum: number, got: { c: Spot; b: Rect }[]): void => {
      if (sum >= m) return;
      if (i === all.length) {
        m = sum;
        best = got.map((q) => ({ dx: q.c.dx, dy: q.c.dy, anchor: q.c.anchor }));
        return;
      }
      for (const a of all[i]) go(i + 1, sum + a.cost + got.filter((q) => hit(q.b, [a.b[0] - 5, a.b[1], a.b[2] + 5, a.b[3]])).length * 40, [...got, a]);
    };
    go(0, 0, []);
    return new Map(list.map((l, i) => [l.id, best[i]]));
  }

  /** 順に見せる図の部品。k = 1 帯を軸に置く、2 グラフにぶつける、3 もう一方の軸へはね返す、4 答えの帯 */
  at(k: number, o: RangeShow = {}): El[] {
    const y = this.r.from === 'y';
    const first: Flat = k < 1 ? null : k < 2 ? 'axis' : 'full',
      second: Flat = k < 2 ? null : k < 3 ? 'curve' : 'full';
    const yt = o.yt ?? (y ? [k >= 1, k >= 1] : [k >= 4, k >= 4]);
    const rays = o.rays ?? (y ? [false, false] : [yt[0] && k < 4, yt[1] && k < 4]);
    return [
      ...this.region(y ? 'y' : 'x', first, k >= 4 ? 0.09 : 0.18),
      ...this.region(y ? 'x' : 'y', second, 0.18),
      ...this.rays(rays),
      ...(k >= 2 ? this.piece() : []),
      ...((y ? k >= 4 : k >= 1) ? this.band('x') : []),
      ...((y ? k >= 1 : k >= 4) ? this.band('y') : []),
      ...((o.xt ?? (y ? k >= 4 : k >= 1)) ? this.xTexts() : []),
      ...this.yTexts(yt),
    ];
  }
  /** 点が、左の端から右の端まで歩く（t = 0〜1。端が片側だけなら、その端から外へ）。通った所の y が、y 軸にぬられていく。
   *  端の数（yt）は、省くと、点がそこに来たときに出る。前の図ですでに出ているなら { yt: [true, true] } */
  walk(t: number, o: Pick<RangeShow, 'yt'> = {}): El[] {
    const out = this.inf[0] && !this.inf[1];
    const [p, q] = out ? [this.r.x[1], this.r.x[0]] : this.r.x,
      x = p + (q - p) * Math.min(1, Math.max(0, t)),
      y = this.r.f(x);
    let lo = Math.min(this.r.f(p), y),
      hi = Math.max(this.r.f(p), y);
    for (const c of this.c)
      if (out ? c[0] >= x : c[0] <= x) {
        lo = Math.min(lo, c[1]);
        hi = Math.max(hi, c[1]);
      }
    const thin = { dash: true, w: 1.5, enter: 'fade' as const };
    /* ふくまない端に着いたときは、白い丸にする */
    const inc = this.r.inc ?? [true, true];
    const [from, to] = out ? [1, 0] : [0, 1];
    const open = (t < 0.001 && !inc[from]) || (t > 0.999 && !inc[to] && !this.inf[to]) ? { hollow: true } : {};
    return [
      ...this.piece(0.55),
      ...this.band('x'),
      ...this.xTexts(),
      seg('rg-y', [this.ay, lo], [this.ay, hi], { pen: this.py, w: 8, o: 0.55, enter: 'fade' }),
      seg('rg-wx', [x, y], [x, this.ax], { ...thin, pen: this.px }),
      seg('rg-wy', [x, y], [this.ay, y], { ...thin, pen: this.py }),
      dotp('rg-wd', [x, this.ax], { pen: this.px, r: 4, ...open }),
      dotp('rg-we', [this.ay, y], { pen: this.py, r: 4, ...open }),
      dotp('rg-w', [x, y], { pen: 'a', r: 7, hot: true, ...open }),
      ...this.yTexts(o.yt ?? [t > 0.001, t > 0.999]),
    ];
  }

  private region(which: 'x' | 'y', s: Flat, fill: number): El[] {
    if (!s) return [];
    const { c, ax, ay } = this;
    const axis = c.map((q): P2 => (which === 'x' ? [q[0], ax] : [ay, q[1]]));
    const a = s === 'axis' ? axis : c,
      b = s === 'curve' ? c : axis;
    return [poly(`rg-r${which}`, [...a, ...[...b].reverse()], { pen: which === 'x' ? this.px : this.py, fill, line: false, enter: 'none' })];
  }
  private piece(o?: number): El[] {
    const { r, g } = this,
      inc = r.inc ?? [true, true];
    return [
      { ...g.fn('rg-c', r.f, { from: r.x[0], to: r.x[1], w: 4.6, n: SAMPLES }), ...(o !== undefined ? { o } : {}) },
      ...([0, 1] as const).filter((i) => !this.inf[i]).map((i) => dotp(`rg-c${i}`, [r.x[i], r.f(r.x[i])], { pen: 'a', r: 5.2, ...(inc[i] ? {} : { hollow: true }) })),
    ];
  }
  private band(which: 'x' | 'y'): El[] {
    const { r, ax, ay, lo, hi } = this,
      inc = r.inc ?? [true, true];
    if (which === 'x')
      return [
        seg('rg-x', [this.xe[0], ax], [this.xe[1], ax], { pen: this.px, w: 8, o: 0.55 }),
        ...this.more('rg-x', [this.xe[0], ax], [this.xe[1], ax], this.inf, this.px),
        ...([0, 1] as const).filter((i) => !this.inf[i]).map((i) => dotp(`rg-x${i}`, [r.x[i], ax], { pen: this.px, r: 5.4, ...(inc[i] ? {} : { hollow: true }) })),
      ];
    return [
      seg('rg-y', [ay, lo.y], [ay, hi.y], { pen: this.py, w: 8, o: 0.55 }),
      ...this.more('rg-y', [ay, lo.y], [ay, hi.y], [!!lo.inf, !!hi.inf], this.py),
      ...[lo, hi].flatMap((e, i) => (e.inf ? [] : [dotp(`rg-y${i}`, [ay, e.y], { pen: this.py, r: 5.4, ...(e.inc ? {} : { hollow: true }) })])),
    ];
  }
  /** どこまでも続く側の、矢印 */
  private more(id: string, a: P2, b: P2, inf: readonly [boolean, boolean], pen: Pen): El[] {
    return inf[0] || inf[1] ? [seg(`${id}m`, a, b, { pen, w: 2.6, ends: inf[0] && inf[1] ? '<>' : inf[0] ? '<' : '>' })] : [];
  }
  private xTexts(): El[] {
    return ([0, 1] as const).filter((i) => !this.inf[i]).map((i) => txt(`rg-xt${i}`, [this.r.x[i], this.ax], this.xt[i], { pen: this.px, size: 14.5, bold: true, box: true, ...this.spots.get(`xt${i}`)! }));
  }
  private rays(on: readonly [boolean, boolean]): El[] {
    const { r } = this;
    return ([0, 1] as const).flatMap((i) => (on[i] && !this.inf[i] ? [seg(`rg-ray${i}`, [r.x[i], r.f(r.x[i])], [this.ay, r.f(r.x[i])], { dash: true, w: 1.6, pen: this.py, enter: 'draw' })] : []));
  }
  private yTexts(on: readonly [boolean, boolean]): El[] {
    const { ye, ay } = this;
    const put = (id: string, i: number): El[] => {
      const e = ye[i];
      return e ? [txt(id, [ay, e.y], e.t, { pen: this.py, size: 14.5, bold: true, box: true, ...this.spots.get(`yt${i}`)! })] : [];
    };
    return [
      ...(on[0] ? put('rg-yt0', 0) : []),
      /* 左の端と右の端が同じ高さのときは、数は1つだけ書く */
      ...(on[1] ? (this.oneY ? (on[0] ? [] : put('rg-yt1', 0)) : put('rg-yt1', 1)) : []),
      /* 折り返し点が端になるとき（0 ≦ y など） */
      ...(on[0] && on[1] ? put('rg-yt2', 2) : []),
    ];
  }
}

/* ---- 棒（場面の絵） ---- */

/** x の値ごとに、from(x) から to(x) までの棒を立てる。水の深さ・線香の長さなどを、グラフの点の下にならべると、
 *  「棒の先をつないだものがグラフ」だと分かる。w は棒の太さ（x の目もりの単位）。id は id-0・id-1… */
export function barsOn(g: Plane, id: string, xs: readonly number[], to: (x: number) => number, o: { from?: (x: number) => number; w?: number; pen?: Pen; fill?: number; dash?: boolean; line?: boolean; hot?: boolean } = {}): El[] {
  const { from = () => 0, w = 0.44, pen = 'c', fill = 0.22, ...st } = o;
  const cut = (y: number): number => Math.min(g.y1, Math.max(g.y0, y));
  return xs.map((x, i) => {
    const a = cut(from(x)),
      b = cut(to(x));
    return poly(`${id}-${i}`, [[x - w / 2, a], [x - w / 2, b], [x + w / 2, b], [x + w / 2, a]], { pen, fill, w: 1.4, enter: 'fade', ...st });
  });
}

/* ---- 階段 ---- */

export interface StairsOpt {
  /** よこ・たてに書く文字（番号 → 記法）。省くと書かない */
  tx?: (i: number) => string | undefined;
  ty?: (i: number) => string | undefined;
  px?: Pen;
  py?: Pen;
  /** 座標のたて 1 が、画面で何 px か。FuncFig や Board の中にかくときは board.ky を渡す。Plane だけの図なら、省いてよい */
  ky?: number;
}
/** グラフの上を、xs で区切って進む階段。i 番目の段は、x が xs[i] から xs[i+1] まで増えたときの、x と y の増加量。
 *  id は、よこが id-i-x、たてが id-i-y、文字が id-i-xt・id-i-yt */
export function stairsOn(g: Plane, id: string, f: (x: number) => number, xs: readonly number[], o: StairsOpt = {}): El[] {
  let { ky } = o;
  if (ky === undefined) {
    const s = g.scene([], '');
    ky = transform(s, BASE_W, sceneHeight(s, BASE_W)).sy;
  }
  return xs.slice(1).flatMap((x, i) => {
    const a = xs[i],
      up = f(x) - f(a),
      tx = o.tx?.(i),
      ty = o.ty?.(i);
    /* 段が低いと、たての矢印の横に書いた文字が、次の段やグラフをかくしてしまう。
     * はみ出す分だけ、何も無いほう（上りの階段なら下、下りの階段なら上）へずらす */
    const over = Math.max(0, (13.5 * (tall(ty) ? 2.2 : 1.2)) / 2 + 4 - (Math.abs(up) * ky!) / 2);
    return g
      .stair(`${id}-${i}`, [a, f(a)], x - a, up, { ...(tx ? { tx } : {}), ...(ty ? { ty } : {}), ...(o.px ? { px: o.px } : {}), ...(o.py ? { py: o.py } : {}) })
      .map((e) => (over && e.k === 'txt' && e.id.endsWith('-yt') ? { ...e, dy: up > 0 ? over : -over } : e));
  });
}
