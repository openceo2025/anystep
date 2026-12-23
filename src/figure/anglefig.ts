/* 角の図の部品：色のついた角（おうぎ形）が、すべる・回る・折り返る・1か所に集まる動きと、角の大きさの文字の自動の置き場所。
 * 平行線と角・多角形の角・二等辺三角形・平行四辺形・円周角・図形の移動で使う。画面には依存しない。
 *
 * ■ 紙と座標
 *   この部品で作る図は、幅 343 × 高さ h の紙。左下が (0, 0)、右が +x、上が +y。1 が画面の 1px になる。
 *   だから「線を 30px のばす」「頂点から 20px はなして文字を置く」が、そのまま書ける。
 *   べつの大きさで作った図形は fitTo で紙に入れる（形も角の大きさも変わらない）。
 *       const [A, B, C] = fitTo(triAngles(50, 60), { x0: 40, y0: 26, x1: 300, y1: 176 });
 *   点を通る直線を、紙の中だけに切るには through(点, 向き, 四角)。
 *
 * ■ 角（Wedge）… 頂点 o と、2つの辺の向き a0 → a1（度。反時計まわり）
 *       wedge(A, O, B)            ∠AOB（180° より小さいほう。4つめを true にすると大きいほう）
 *       dirW(O, 0, 50)            向き 0° から 50° まで
 *       innerW(ps, i)  outerW(ps, i)   多角形 ps の頂点 i の内角・外角
 *       slideW(w, P)  turnW(w, 180)  turnW(w, 60, 中心)  flipW(w, P, Q)    ずらす・回す・折り返す
 *       packW(P, 180, [w1, w2, w3])    点 P に、向き 180° から順に、すきまなくならべる（角を1か所に集める）
 *
 * ■ 図をつくる
 *       const s0 = angleScene({
 *         h: 200,
 *         lines: [{ id: 'l', a: [16, 150], b: [320, 150], name: 'ℓ', par: 1 },          // par は平行の印（> の数）
 *                 { id: 'n', a: Q, b: P, ext: 40 },                                      // ext は両はしをのばす長さ
 *                 { id: 'k', a: B, b: K, help: true }],                                  // help は補助線（だいだいの点線）
 *         angs:  [{ id: 'a', w: dirW(P, 180, 250), v: '70°', pen: 'a' },                 // v は角の中の文字（記法）
 *                 { id: 'x', w: dirW(Q, 0, 70), v: 'x', pen: 'e' }],
 *         names: [{ p: P, v: 'P' }],                                                     // 点の名前
 *         alt: '平行な2直線に、1本の直線が交わる図',
 *       });
 *   2つめの引数に前の図を渡すと、前からある文字は、なるべく同じ場所に残る（手のたびに文字がとびはねない）。
 *
 * ■ 文字の場所（自動）
 *   角の大きさ・点の名前・直線の名前は、線・弧・点・ほかの文字に重ならず、どの角の大きさなのかが、ひと目で分かる所に置く。
 *   1. 弧のすぐ外。せまければ、二等分線の上を、すこしずつ外へ。
 *   2. 角の中に入らないときは、辺の外に出して、細い線で角と結ぶ。
 *   3. ほかの角の弧の近く・線の向こう・辺がつながる先の点のそばは、さける（べつの角の大きさに見えてしまうから）。
 *   4. 頂点から出る線（補助線など）が、その角を2つに分けているときは、分ける線の真上に、白い地をつけて置く。
 *      「分ける前の、全体の大きさ」だと分かる。やめるときは over: false。
 *   5. どうしても弧の上に来た文字にも、白い地をつける。
 *   自分で決めたいときは at: { d: 頂点からの長さ, off: 二等分線からのずれ（度）}。
 *
 * ■ こつ
 *   ・部分の角と、全体の角をいっしょに見せるとき：全体は span: true（外からかこむ、うすい弧。中に、ほかの角の文字を置ける）。
 *     大きさ r は、中の角それぞれの fitR(角, '文字') より大きくすると、中の文字とぶつからない。部分は r: 21〜27 くらい。
 *         angs: [{ id: 'all', w: 全体, v: '95°', span: true, r: Math.max(62, fitR(上, '40°'), fitR(下, '55°')) },
 *                { id: 'u', w: 上, v: '40°', pen: 'a', r: 21 }, { id: 'l', w: 下, v: '55°', pen: 'c', r: 21 }]
 *   ・もう使わない角は o: 0.3〜0.4 にうすくする。うすいもの（0.4 より小さい）は、文字がよける強さも半分になる。
 *   ・このあと引く線（補助線など）を avoid に渡すと、文字がはじめからよけておくので、線が引かれたときに動かない。
 *   ・つまみで動かす図（まとめの lab）には、前の図を渡せない。at で「角の大きさだけで決まる場所」にすると、文字がとびはねない。
 *         at: { d: fitR(w, v) - 12 }
 *   ・図の下に大きい弧（span）が来るときは、その外に文字が入るように、紙の下を 20px くらいあけておく。
 *
 * ■ 角を動かす（carry）
 *       const s1 = angleScene({ …, angs: [a, x, { id: 'a2', w: turnW(slideW(a.w, Q), 180), v: '70°', pen: 'a' }] }, s0);
 *       b.add(行, { …, fig: s1, tween: carry(s0, s1, [{ id: 'a2', from: 'a', via: 'slide-turn' }]), ms: 2000 });
 *   id は動いて着く角（s1 の id）、from は出発する角（s0 の id。省くと同じ id）。もとの角は残り、写しが動いていく。
 *   via： 'slide' すべる、'turn' 頂点で回る、'slide-turn' すべってから回る、'turn-slide'、'both' すべりながら回る（省くと both）。
 *         spin で回る角を決められる（対頂角なら 180 か −180。省くと近いほうへ）。about は、その点のまわりにぐるっと回す。
 *         fold: [P, Q] は、直線 PQ で紙のように折り返す。by: [dx, dy] は、線や多角形をまっすぐ動かす。
 *   角だけでなく、線・多角形・点・文字も、同じ書き方で動かせる（about と spin、fold、by）。
 *   at: [0.3, 1] で、いつ動くかをずらせる（1つずつ順に集める、など）。
 *   動いている文字は、紙の外へは出ない（はしに来たら、そこにとどまる）。紙のはしの近くで回すときは、まわりを 20px くらい
 *   あけておくと、文字が角からはなれない。
 *   線が引かれる・文字が出る・うすくなる動きは、fig を渡すだけで自動でつく（carry は要らない）。
 *
 * ■ まとめて使う（Board）… 前の図をおぼえておく。手（add / step）の引数に、そのまま広げて書ける
 *       const bd = new Board();
 *       b.start(行, { …, ...bd.show(図0) });
 *       b.add(行, { …, ...bd.show(図1) });                       // 自動の動き
 *       b.add(行, { …, ...bd.move(図2, [{ id: 'a2', from: 'a', via: 'slide' }]) });
 *
 * ■ できないこと
 *   座標平面（graph.ts）・立体（solid.ts）の図とは、まぜられない。まるい弧の上を点が動く図は、t ごとの図を自分で tween に書く
 *   （角のおうぎ形と文字は、t ごとに angleScene で作れば、正しい場所に出る）。
 *   10° よりせまい角は、おうぎ形が線のように細くなる。見やすい形に直してから渡す（softTri）。 */
import { mHeight, mWidth, mx } from '../math/m.ts';
import { RAD, bounds, dirOf, dist, foot, lerpP, polar, reflect, rot, signedArea, triAngles, type P2 } from './geom.ts';
import { frameAt, labelOf, labelRect, transform, type AngEl, type El, type Pen, type PolyEl, type Scene, type SegEl, type TxtEl } from './scene.ts';

/** 図の幅（px） */
export const FIG_W = 343;

/* ---- 角 ---- */

/** 角：頂点 o と、辺の向き。a0 から反時計まわりに a1 まで（度。a1 − a0 が角の大きさ） */
export interface Wedge {
  o: P2;
  a0: number;
  a1: number;
}
const mod360 = (a: number): number => ((a % 360) + 360) % 360;
/** ∠AOB。小さいほうの角（big なら、180° より大きいほう） */
export function wedge(a: P2, o: P2, b: P2, big: boolean = false): Wedge {
  let a0 = dirOf(o, a),
    s = mod360(dirOf(o, b) - a0);
  if (s > 180 + 1e-9 !== big) {
    a0 = dirOf(o, b);
    s = 360 - s;
  }
  return { o, a0, a1: a0 + s };
}
/** 向き a0 から反時計まわりに a1 までの角 */
export const dirW = (o: P2, a0: number, a1: number): Wedge => ({ o, a0, a1: a0 + mod360(a1 - a0) });
/** 角の大きさ（度） */
export const sizeW = (w: Wedge): number => w.a1 - w.a0;
/** まん中（二等分線）の向き */
export const midW = (w: Wedge): number => (w.a0 + w.a1) / 2;
/** 頂点を o へずらす（向きは同じ） */
export const slideW = (w: Wedge, o: P2): Wedge => ({ ...w, o });
/** deg だけ回す。about を書くと、その点のまわりに頂点ごと回す */
export const turnW = (w: Wedge, deg: number, about: P2 = w.o): Wedge => ({ o: rot(w.o, deg, about), a0: w.a0 + deg, a1: w.a1 + deg });
/** 直線 pq で折り返す */
export const flipW = (w: Wedge, p: P2, q: P2): Wedge => {
  const k = 2 * dirOf(p, q);
  return { o: reflect(w.o, p, q), a0: k - w.a1, a1: k - w.a0 };
};
/** 角の一部（t0〜t1。0 が a0 の辺、1 が a1 の辺）。二等分した半分は partW(w, 0, 0.5) */
export const partW = (w: Wedge, t0: number, t1: number): Wedge => ({ o: w.o, a0: w.a0 + (w.a1 - w.a0) * t0, a1: w.a0 + (w.a1 - w.a0) * t1 });
/** 角をすきまなくならべる。点 o に、向き from から反時計まわりに、順に置く */
export function packW(o: P2, from: number, ws: readonly Wedge[]): Wedge[] {
  let a = from;
  return ws.map((w) => {
    const r = { o, a0: a, a1: a + sizeW(w) };
    a = r.a1;
    return r;
  });
}
/** 多角形 ps の頂点 i の内角（へこんだ頂点なら、180° より大きい角） */
export function innerW(ps: readonly P2[], i: number): Wedge {
  const n = ps.length,
    p = ps[(i + n - 1) % n],
    q = ps[(i + 1) % n];
  return signedArea(ps) > 0 ? dirW(ps[i], dirOf(ps[i], q), dirOf(ps[i], p)) : dirW(ps[i], dirOf(ps[i], p), dirOf(ps[i], q));
}
/** 多角形 ps の頂点 i の外角。前の辺（i−1 → i）を、i の先へのばしてできる角。back なら、次の辺を反対へのばしたほう */
export function outerW(ps: readonly P2[], i: number, back: boolean = false): Wedge {
  const n = ps.length,
    o = ps[i],
    p = ps[(i + n - 1) % n],
    q = ps[(i + 1) % n];
  const e = back ? dirOf(q, o) : dirOf(p, o),
    s = back ? dirOf(o, p) : dirOf(o, q);
  return signedArea(ps) > 0 !== back ? dirW(o, e, s) : dirW(o, s, e);
}

/* ---- 紙に入れる ---- */

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
/** 図形を、紙の中の四角 box に、いちばん大きく入れる（まん中に置く。形は変わらない）。max は拡大の上限 */
export function fitTo<T extends readonly P2[]>(ps: T, box: Box, max: number = Infinity): { [K in keyof T]: P2 } {
  const f = fitFn(ps, box, max);
  return ps.map(f) as { [K in keyof T]: P2 };
}
/** fitTo と同じ動かし方を、ほかの点にも使えるように関数で返す */
export function fitFn(ps: readonly P2[], box: Box, max: number = Infinity): (p: P2) => P2 {
  const b = bounds(ps),
    w = b.x1 - b.x0 || 1e-9,
    h = b.y1 - b.y0 || 1e-9;
  const k = Math.min((box.x1 - box.x0) / w, (box.y1 - box.y0) / h, max);
  const ox = (box.x0 + box.x1) / 2 - ((b.x0 + b.x1) / 2) * k,
    oy = (box.y0 + box.y1) / 2 - ((b.y0 + b.y1) / 2) * k;
  return (p) => [ox + p[0] * k, oy + p[1] * k];
}
/** 点 p を通る、向き dir（度）の直線を、四角 box の中だけに切ったもの。[うしろのはし, 先のはし] */
export function through(p: P2, dir: number, box: Box): [P2, P2] {
  const c = Math.cos(dir * RAD),
    s = Math.sin(dir * RAD);
  const reach = (k: 1 | -1): number =>
    Math.min(Math.abs(c) < 1e-9 ? Infinity : ((c * k > 0 ? box.x1 : box.x0) - p[0]) / (c * k), Math.abs(s) < 1e-9 ? Infinity : ((s * k > 0 ? box.y1 : box.y0) - p[1]) / (s * k));
  return [polar(p, -reach(-1), dir), polar(p, reach(1), dir)];
}
/** 三角形の3つの角（A, B, C。度）を、図にかける形に直す。どの角も least より小さくしない（大きい角から、そのぶんをもらう）。
 *  直したときは、exact が false になる（「図の角は正確ではない」と書きそえる） */
export function softAngles(as: readonly number[], least: number = 14): { as: number[]; exact: boolean } {
  const r = [...as];
  const total = r.reduce((s, x) => s + x, 0);
  let exact = true;
  for (let i = 0; i < r.length; i++)
    if (r[i] < least - 1e-9) {
      r[i] = least;
      exact = false;
    }
  if (!exact) {
    const over = r.reduce((s, x) => s + x, 0) - total,
      room = r.reduce((s, x) => s + Math.max(0, x - least), 0);
    for (let i = 0; i < r.length; i++) r[i] -= (Math.max(0, r[i] - least) / room) * over;
  }
  return { as: r, exact };
}
/** 角 A・B・C から三角形をつくり、紙の中の四角に入れる。B が左下、C が右下、A が上 */
export function softTri(A: number, B: number, C: number, box: Box, least: number = 14): { ps: [P2, P2, P2]; exact: boolean } {
  const { as, exact } = softAngles([A, B, C], least);
  const ps = fitTo(triAngles(as[1], as[2]), box);
  return { ps, exact };
}

/* ---- 図の中身 ---- */

export interface AngSpec {
  id: string;
  w: Wedge;
  /** 角の文字（記法）。'70°'、'x'、'#e{x}=#a{70°}' など */
  v?: string;
  pen?: Pen;
  /** おうぎ形の大きさ（px）。省くと、角の大きさから決める */
  r?: number;
  /** 塗りのこさ。省くと 0.26 */
  fill?: number;
  /** 弧の数（等しい角の印に） */
  n?: number;
  /** 直角の印（□） */
  right?: boolean;
  hot?: boolean;
  o?: number;
  /** 文字の大きさ（省くと 15、x や a などの文字1つなら 17） */
  size?: number;
  bold?: boolean;
  /** おうぎ形をかかずに、文字だけ */
  bare?: boolean;
  /** いくつかの角をまとめて外からかこむ、うすい弧（合計の 180° や、全体の角を書くとき）。文字は弧の外がわ（入らなければ、辺の外）に置く */
  span?: boolean;
  /** 文字の場所を自分で決める：頂点からの長さ（px）と、二等分線からのずれ（度） */
  at?: { d: number; off?: number };
  /** 頂点から出る線が、この角を2つに分けているとき、文字を、その線の上に白い地をつけて置く（分ける前の、全体の大きさだと分かるように）。
   *  省くと自動：分ける線があれば、そうする */
  over?: boolean;
}
export interface LineSpec {
  id: string;
  a: P2;
  b: P2;
  /** 両はしをのばす長さ（px）。[a の側, b の側] とも書ける */
  ext?: number | readonly [number, number];
  pen?: Pen;
  w?: number;
  dash?: boolean;
  o?: number;
  hot?: boolean;
  /** 長さが等しい印 */
  tick?: number;
  /** 平行の印（> の数）。parAt は場所（0 が a、1 が b。省くと 0.8） */
  par?: number;
  parAt?: number;
  /** 直線の名前（ℓ・m など）。nameAt は、どちらのはしに書くか（省くと b） */
  name?: string;
  nameAt?: 'a' | 'b';
  /** 補助線（だいだいの点線） */
  help?: boolean;
  enter?: El['enter'];
}
export interface NameSpec {
  p: P2;
  /** 点の名前（記法） */
  v: string;
  /** id（省くと 'v' と名前） */
  id?: string;
  /** この点の反対がわ（外がわ）に、なるべく置く。省くと、線の少ないほう */
  from?: P2;
  pen?: Pen;
  o?: number;
  hot?: boolean;
  /** 点（●）もかく */
  dot?: boolean;
  size?: number;
}
export interface FigSpec {
  /** 図の高さ（px）。230 くらいまで */
  h: number;
  lines: readonly LineSpec[];
  angs?: readonly AngSpec[];
  names?: readonly NameSpec[];
  /** うしろに置く部品（多角形の塗りなど） */
  back?: readonly El[];
  /** 手前に置く部品。文字（txt）と点（dotp）は、ほかの文字がよける相手になる（指で動かす点を、頂点に置いてもよい） */
  els?: readonly El[];
  /** 図にはまだ無いが、このあと引く線。文字を、はじめからよけて置く */
  avoid?: readonly (readonly [P2, P2])[];
  alt: string;
}

/** 線の両はし（ext でのばしたあと） */
export function endsOf(l: Pick<LineSpec, 'a' | 'b' | 'ext'>): [P2, P2] {
  const [ea, eb] = typeof l.ext === 'number' ? [l.ext, l.ext] : (l.ext ?? [0, 0]);
  if (!ea && !eb) return [l.a, l.b];
  const d = dirOf(l.a, l.b);
  return [polar(l.a, -ea, d), polar(l.b, eb, d)];
}
/** おうぎ形の大きさ（px）：せまい角ほど大きくして、見えるようにする */
export const wedgeR = (deg: number): number => (deg <= 20 ? 40 : deg <= 35 ? 33 : deg <= 60 ? 27 : deg <= 115 ? 23 : deg < 179.5 ? 20 : 30);
const defR = (a: AngSpec): number => a.r ?? (a.right ? 11 : a.span ? 60 : wedgeR(sizeW(a.w)));

/* ---- 文字の置き場所をさがす ---- */

interface Rect {
  x: number;
  y: number;
  /** はばの半分・高さの半分 */
  hw: number;
  hh: number;
}
/** 線分 ab のうち、四角 r（まわりを g だけ広げたもの）の中にある長さ */
function inside(a: P2, b: P2, r: Rect, g: number): number {
  let t0 = 0,
    t1 = 1;
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  for (const [p, q] of [
    [-dx, a[0] - (r.x - r.hw - g)],
    [dx, r.x + r.hw + g - a[0]],
    [-dy, a[1] - (r.y - r.hh - g)],
    [dy, r.y + r.hh + g - a[1]],
  ]) {
    if (Math.abs(p) < 1e-12) {
      if (q < 0) return 0;
      continue;
    }
    const t = q / p;
    if (p < 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
    if (t0 > t1) return 0;
  }
  return (t1 - t0) * Math.hypot(dx, dy);
}
/** 四角 r の、点 o にいちばん近い所までの長さ */
const gapTo = (r: Rect, o: P2): number => Math.hypot(Math.max(0, Math.abs(r.x - o[0]) - r.hw), Math.max(0, Math.abs(r.y - o[1]) - r.hh));
/** 線分 ab と pq が、途中で交わるか（はしがふれるだけのものは、数えない） */
const meets = (a: P2, b: P2, p: P2, q: P2): boolean => {
  const side = (u: P2, v: P2, w: P2): number => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]);
  return side(a, b, p) * side(a, b, q) < 0 && side(p, q, a) * side(p, q, b) < 0;
};
/** 向き d（度）が、角 w の中にあるか。g は、両はしから内がわへ入る幅（負なら、外へ広げる） */
const within = (d: number, w: Wedge, g: number = 0): boolean => {
  const x = mod360(d - w.a0 - g);
  return x > 0 && x < sizeW(w) - 2 * g;
};
/** 点 a から b へ引いた線が、とちゅうで、角 w のおうぎ形（半径 r）に入るか。はじめから中にあるときは、数えない */
const enters = (a: P2, b: P2, w: Wedge, r: number): boolean => {
  const has = (p: P2): boolean => dist(w.o, p) < r && within(dirOf(w.o, p), w);
  if (has(a)) return false;
  const n = Math.ceil(dist(a, b) / 2);
  for (let i = 1; i <= n; i++) if (has(lerpP(a, b, i / n))) return true;
  return false;
};
/** 角の文字を、外に出して線で結ぶときの、線のはじめ（弧の中の、文字に近い側。いくつかの角をかこむ弧（span）なら、弧の上） */
const leadAt = (w: Wedge, r: number, c: P2, span: boolean = false): P2 => {
  const s = sizeW(w),
    lim = s / 2 - Math.min(14, s * 0.3),
    off = ((dirOf(w.o, c) - midW(w) + 540) % 360) - 180;
  return polar(w.o, span ? r : r * 0.8, midW(w) + Math.max(-lim, Math.min(lim, off)));
};
/** 文字がついている角 */
interface Own {
  id: string;
  w: Wedge;
  r: number;
  /** 角の2つの辺（a0・a1）の長さ */
  side: [number, number];
  /** いくつかの角を外からかこむ弧 */
  span: boolean;
}
/** 紙の上で、文字を置くとじゃまになるもの */
class Room {
  private readonly segs: { a: P2; b: P2; w: number; soon: boolean }[] = [];
  /** pts は、弧の上の点（12° おき。何度も使うので、はじめに計算しておく） */
  private readonly arcs: { id: string; w: Wedge; r: number; k: number; open: boolean; pts: P2[] }[] = [];
  private readonly boxes = new Map<string, Rect>();
  /** 文字と角を結ぶ線 */
  private readonly leads = new Map<string, [P2, P2]>();
  private readonly h: number;
  constructor(h: number) {
    this.h = h;
  }
  /** soon は、まだ引いていない線（これから引く） */
  seg(a: P2, b: P2, w: number = 1, soon: boolean = false): void {
    this.segs.push({ a, b, w, soon });
  }
  /** 線が、点 o を通っているか */
  private onLine(s: { a: P2; b: P2 }, o: P2): boolean {
    return inside(s.a, s.b, { x: o[0], y: o[1], hw: 0, hh: 0 }, 0.7) > 0;
  }
  /** 線が、角 w の頂点から出て、角の中を通っているか */
  private splits(s: { a: P2; b: P2; soon: boolean }, w: Wedge, r: number): boolean {
    return !s.soon && this.onLine(s, w.o) && [s.a, s.b].some((e) => dist(w.o, e) > r && within(dirOf(w.o, e), w, 4));
  }
  /** 角 w を2つに分ける線の向き（いくつもあれば、まん中に近いもの。無ければ null）。長さ r より短い線は、数えない */
  cut(w: Wedge, r: number): number | null {
    let best: number | null = null;
    const off = (d: number): number => Math.abs(((d - midW(w) + 540) % 360) - 180);
    for (const s of this.segs)
      if (this.splits(s, w, r))
        for (const e of [s.a, s.b]) {
          const d = dirOf(w.o, e);
          if (dist(w.o, e) > r && within(d, w, 4) && (best === null || off(d) < off(best))) best = d;
        }
    return best;
  }
  /** open なら、中に文字を置いてもよい（いくつかの角をかこむ弧） */
  arc(id: string, w: Wedge, r: number, k: number = 1, open: boolean = false): void {
    const n = Math.max(2, Math.ceil(sizeW(w) / 12));
    this.arcs.push({ id, w, r, k, open, pts: Array.from({ length: n + 1 }, (_, i) => polar(w.o, r, w.a0 + (sizeW(w) * i) / n)) });
  }
  put(id: string, r: Rect): void {
    this.boxes.set(id, r);
  }
  /** 置いた文字を、結ぶ線ごと取りのぞく（置きなおすとき） */
  drop(id: string): void {
    this.boxes.delete(id);
    this.leads.delete(id);
  }
  /** 角 w の2つの辺の、頂点からの長さ。その先で、べつの線とつながっている辺だけを見る（無ければ Infinity） */
  side(w: Wedge): [number, number] {
    const same = (a: number, b: number): boolean => Math.abs(((a - b + 540) % 360) - 180) < 1.5;
    const along = (d: number): number => {
      let L = 0;
      for (const s of this.segs)
        if (!s.soon && this.onLine(s, w.o))
          for (const e of [s.a, s.b]) {
            const joint = this.segs.some((q) => q !== s && !q.soon && this.onLine(q, e) && !same(dirOf(q.a, q.b), d) && !same(dirOf(q.b, q.a), d));
            if (dist(w.o, e) > 1 && same(dirOf(w.o, e), d) && joint) L = Math.max(L, dist(w.o, e));
          }
      return L || Infinity;
    };
    return [along(w.a0), along(w.a1)];
  }
  /** 弧だけが、文字の上を通っているか（はしにふれるだけのものは、数えない）。線もあるときは、白い地で線をかくさないように false */
  struck(r: Rect): boolean {
    if (this.segs.some((s) => !s.soon && inside(s.a, s.b, { ...r, hw: r.hw + 3 }, 0) > 0)) return false;
    const [w, h] = [r.hw - 2, r.hh - 3.5];
    return this.arcs.some((a) => {
      if (a.k < 1 || Math.abs(dist(a.w.o, [r.x, r.y]) - a.r) > r.hw + r.hh) return false;
      const n = Math.max(2, Math.ceil((sizeW(a.w) * RAD * a.r) / 3));
      for (let i = 0; i <= n; i++) {
        const p = polar(a.w.o, a.r, a.w.a0 + (sizeW(a.w) * i) / n);
        if (Math.abs(p[0] - r.x) < w && Math.abs(p[1] - r.y) < h) return true;
      }
      return false;
    });
  }
  /** 文字 id と角を結ぶ線（無くなったら null） */
  lead(id: string, l: [P2, P2] | null): void {
    if (l) this.leads.set(id, l);
    else this.leads.delete(id);
  }
  /** 点 a から b までの間に、線があるか（点 o を通る線は、数えない） */
  blocked(a: P2, b: P2, o: P2): boolean {
    return this.segs.some((s) => !s.soon && !this.onLine(s, o) && meets(a, b, s.a, s.b));
  }
  /** 角の文字を、そこに置いたときの、まぎらわしさ（0 なら、その角の大きさだとすぐ分かる） */
  stray(id: string, r: Rect, own: Own, out: boolean): number {
    const { o } = own.w,
      c: P2 = [r.x, r.y];
    let k = 0;
    /* 弧と文字の間に線があると、線の向こうにある、べつの角の大きさに見える */
    const from = out ? leadAt(own.w, own.r, c, own.span) : polar(o, own.r * 0.4, dirOf(o, c));
    for (const s of this.segs) if (!this.onLine(s, o) && meets(from, c, s.a, s.b)) k += 9 * s.w;
    if (out) {
      for (const [i, l] of this.leads) if (i !== id && meets(from, c, l[0], l[1])) k += 7;
      for (const [i, b] of this.boxes) if (i !== id && inside(from, c, b, 1) > 0) k += 7;
      /* 結ぶ線が、となりの角のおうぎ形を横切ると、そっちの大きさに見える（うすく書いた角なら、見まちがえない） */
      for (const a of this.arcs) if (a.id !== own.id && !a.open && a.k === 1 && enters(from, c, a.w, a.r)) k += 9;
      return k;
    }
    /* ほかの角の弧のほうに近いと、そっちの大きさに見える */
    const mine = gapTo(r, o) - own.r;
    for (const a of this.arcs) {
      if (a.id === own.id || a.open || dist(a.w.o, o) < 1 || !within(dirOf(a.w.o, c), a.w, -10)) continue;
      const g = gapTo(r, a.w.o) - a.r;
      if (g < 24 && g < mine + 3) k += (7 + Math.min(8, (mine + 3 - g) * 0.3)) * a.k;
    }
    /* 角の辺が終わった先まで出ると、どの角の大きさか、分からなくなる */
    let past = 0;
    [own.w.a0, own.w.a1].forEach((a, i) => {
      const g = Math.abs(((dirOf(o, c) - a + 540) % 360) - 180);
      if (g < 45) past = Math.max(past, dist(o, c) * Math.cos(g * RAD) - own.side[i]);
    });
    if (past > 0) k += 8 + Math.min(8, past * 0.25);
    /* 頂点から遠くはなれて、辺のもう一方のはし（べつの頂点）のほうに近いと、そっちの角の大きさに見える */
    const near = gapTo(r, o);
    if (near > 60 && !own.span)
      [own.w.a0, own.w.a1].forEach((a, i) => {
        if (own.side[i] === Infinity) return;
        const g = gapTo(r, polar(o, own.side[i], a));
        if (g < near) k += 4 + Math.min(6, (near - g) * 0.2);
      });
    return k;
  }
  /** そこに置いたときの、じゃまさ（0 なら何にも当たらない）。own は、その文字がついている角。lim をこえたら、とちゅうでやめる */
  cost(id: string, r: Rect, own?: Own, out: boolean = false, box: boolean = false, lim: number = Infinity): number {
    let c = 0;
    const over = Math.max(0, 3 - (r.x - r.hw)) + Math.max(0, r.x + r.hw - (FIG_W - 3)) + Math.max(0, 2 - (r.y - r.hh)) + Math.max(0, r.y + r.hh - (this.h - 2));
    if (over) c += 12 + over * 6;
    if (c > lim) return c;
    const [x0, x1, y0, y1] = [r.x - r.hw - 2.5, r.x + r.hw + 2.5, r.y - r.hh - 2.5, r.y + r.hh + 2.5];
    for (const s of this.segs) {
      /* はなれた線は、計算しない */
      if (Math.min(s.a[0], s.b[0]) > x1 || Math.max(s.a[0], s.b[0]) < x0 || Math.min(s.a[1], s.b[1]) > y1 || Math.max(s.a[1], s.b[1]) < y0) continue;
      /* 角を2つに分ける線の上には、白い地をつけて置く */
      if (box && own && this.splits(s, own.w, own.r)) continue;
      const L = inside(s.a, s.b, r, 0);
      if (L > 0) c += (9 + L * 0.9) * s.w;
      else if (inside(s.a, s.b, r, 2.5) > 0) c += 1.6 * s.w;
    }
    if (c > lim) return c;
    for (const [k, b] of this.boxes) {
      if (k === id) continue;
      const ox = Math.min(r.x + r.hw, b.x + b.hw) - Math.max(r.x - r.hw, b.x - b.hw) + 2,
        oy = Math.min(r.y + r.hh, b.y + b.hh) - Math.max(r.y - r.hh, b.y - b.hh) + 1;
      if (ox > 0 && oy > 0) c += 14 + ox * oy * 0.5;
      /* 横にくっつくと、1つの言葉に見える（「70°C」など） */
      else if (ox > -5 && oy > 3) c += 4;
    }
    /* 文字と角を結ぶ線は、ほかの文字の上を通らず、ほかの結ぶ線と交わらないように */
    for (const [k, l] of this.leads) if (k !== id && inside(l[0], l[1], r, 1) > 0) c += 7;
    for (const a of this.arcs) {
      const d = dist(a.w.o, [r.x, r.y]);
      const facing = mod360(dirOf(a.w.o, [r.x, r.y]) - a.w.a0) < sizeW(a.w);
      /* 外に出した文字が、となりの角の正面に来ると、その角の大きさに見えてしまう */
      if (out && a.id !== own?.id && facing && d < a.r + 45) {
        const same = !!own && dist(a.w.o, own.w.o) < 1;
        if (same) c += 14 * a.k;
        else if (!a.open) c += 5 * a.k;
      }
      if (d > a.r + r.hw + r.hh || d < a.r - r.hw - r.hh - 1) {
        if (d < a.r && facing && a.id !== own?.id && !a.open) c += 12 * a.k;
        continue;
      }
      if (a.pts.some((p) => Math.abs(p[0] - r.x) < r.hw + 0.5 && Math.abs(p[1] - r.y) < r.hh + 0.5)) c += (a.id === own?.id ? 6 : 14) * a.k;
      /* ほかの角のおうぎ形の中に入ると、その角の大きさに見えてしまう */
      if (a.id !== own?.id && !a.open && d < a.r && facing) c += 12 * a.k;
    }
    return c;
  }
}
/** 文字の四角（はばと高さの半分）。図の文字は、線にくっつくと読みにくいので、画面で測った分を少したす
 *  （かっこ1組で 0.2em、∠ で 0.18em、●などの印で 0.12em。たさないと、(3x − 10)° のような式が線にくっつく） */
const textSize = (v: string, size: number): { hw: number; hh: number } => {
  const m = mx(v),
    n = (re: RegExp): number => (v.match(re) ?? []).length;
  const more = 0.2 * n(/\(/g) + 0.18 * n(/∠/g) + 0.12 * n(/[●○▲△■□①-⑳]/g);
  return { hw: ((mWidth(m) + more) * size) / 2, hh: (mHeight(m) * size * 1.08) / 2 };
};
/** 角 w の中に文字 v がすっかり入る所の、頂点からの長さ（文字の、頂点から遠いほうのはしまで）。
 *  いくつかの角を外からかこむ弧（span）を、この長さより大きくすると、中の文字とぶつからない */
export function fitR(w: Wedge, v: string, size: number = 15): number {
  const t = textSize(v, size),
    m = midW(w) * RAD;
  const thick = (d: number): number => t.hw * Math.abs(Math.sin(d * RAD)) + t.hh * Math.abs(Math.cos(d * RAD));
  const near = (Math.max(thick(w.a0), thick(w.a1)) + 2.5) / Math.sin(Math.min(90, sizeW(w) / 2) * RAD);
  const half = t.hw * Math.abs(Math.cos(m)) + t.hh * Math.abs(Math.sin(m));
  return Math.max(near, wedgeR(sizeW(w)) + 2 + half) + half + 4;
}
interface Spot {
  x: number;
  y: number;
  /** 置き場所そのもののよしあし（小さいほどよい） */
  base: number;
  /** 角の外に出した（細い線で結ぶ） */
  out?: boolean;
  /** 角を2つに分ける線の上に、白い地をつけて置く */
  box?: boolean;
}
function best(room: Room, id: string, size: { hw: number; hh: number }, spots: readonly Spot[], own?: Own): { s: Spot; c: number } {
  let r: { s: Spot; c: number } | null = null;
  /* spots は、よい場所から順にならんでいる。それより悪い場所しか残っていなければ、そこでやめる */
  for (const s of spots) {
    if (r && s.base >= r.c) break;
    const at: Rect = { x: s.x, y: s.y, ...size };
    let c: number = s.base + room.cost(id, at, own, s.out, s.box, r ? r.c - s.base : Infinity);
    if (own && (!r || c < r.c)) c += room.stray(id, at, own, !!s.out);
    if (!r || c < r.c - 1e-9) r = { s, c };
  }
  return r!;
}
/** 角の文字の、置き場所の候補。split は、角を2つに分ける線の向き（その線の上に置くと、分ける前の大きさだと分かる） */
function angSpots(a: AngSpec, r: number, t: { hw: number; hh: number }, split: number | null): Spot[] {
  const { o } = a.w,
    w = sizeW(a.w),
    m = midW(a.w);
  const out: Spot[] = [];
  const reach = (dir: number): number => t.hw * Math.abs(Math.cos(dir * RAD)) + t.hh * Math.abs(Math.sin(dir * RAD));
  const at = (d: number, dir: number, base: number, ex: boolean = false): void => {
    const p = polar(o, d, dir);
    out.push({ x: p[0], y: p[1], base, ...(ex ? { out: true } : {}) });
  };
  /** 辺の外がわ。細い線で結ぶ */
  const beside = (base: number): void => {
    if (w >= 150) return;
    for (const [side, s] of [
      [a.w.a0, -1],
      [a.w.a1, 1],
    ] as const)
      for (let g = 10; g <= 70; g += 6) for (let d = r * 0.7 + 10; d < r + 34; d += 5) at(d + reach(side + s * g) * 0.6, side + s * g, base + g * 0.05 + (d - r) * 0.04, true);
  };
  if (a.at) {
    at(a.at.d, m + (a.at.off ?? 0), -1000);
    return out;
  }
  if (a.right) return [];
  if (a.span) {
    /* 弧にそって、どこでもよい（まん中が、いちばんよい） */
    const n = Math.max(4, Math.round((w - 16) / 6));
    for (let i = 0; i <= n; i++) {
      const dir = a.w.a0 + 8 + ((w - 16) * i) / n;
      for (const g of [0, 4, 9, 15, 22]) at(r + 2.5 + g + reach(dir), dir, Math.abs(dir - m) * 0.045 + g * 0.35);
    }
    beside(9);
    return out;
  }
  if (split !== null)
    for (let i = 0; i < 12; i++) {
      /* 白い地は、文字より横に 3px ずつ広い。弧をかくさないように、そのぶんだけ はなす */
      const p = polar(o, r + 2 + reach(split) + 3.5 * Math.abs(Math.cos(split * RAD)) + i * 3, split);
      out.push({ x: p[0], y: p[1], base: i * 0.62, box: true });
    }
  const big = r >= 46,
    late = split === null ? 0 : 4;
  for (const k of [0, 0.12, -0.12, 0.24, -0.24, 0.34, -0.34]) {
    const dir = m + k * Math.min(w, 200);
    const d0 = a.bare ? Math.max(11, 6 + reach(dir)) : big ? r * 0.62 : r + 1.5 + reach(dir);
    for (let i = 0; i < 26; i++) at(d0 + i * 3, dir, i * 0.62 + Math.abs(k) * 9 + late);
  }
  /* 中に、よい場所が無いときは、辺の外がわに出して、細い線で結ぶ。せまい角ほど、外に出しやすくする */
  beside(w < 34 ? 7.5 : 9.5);
  return out;
}

/* ---- 図をつくる ---- */

const isLetter = (v: string): boolean => /^(?:#[a-gk]\{)?\\?[a-zA-Z]\}?$/.test(v);
const labelId = (id: string): string => `${id}-t`;

/** 図をつくる。文字は、重ならない所を自動でさがして置く。prev は前の図（同じ文字は、なるべく同じ場所に残す） */
export function angleScene(s: FigSpec, prev?: Scene | null): Scene {
  const room = new Room(s.h);
  const back: El[] = [],
    marks: El[] = [],
    lines: El[] = [],
    labels = new Map<string, TxtEl>(),
    leads: SegEl[] = [];
  const was = new Map((prev?.els ?? []).filter((e): e is TxtEl => e.k === 'txt').map((e) => [e.id, e]));
  const dimmed = (o: number | undefined): number => ((o ?? 1) < 0.4 ? 0.5 : 1);

  /* 線 */
  for (const l of s.lines) {
    const [a, b] = endsOf(l);
    const pen = l.pen ?? (l.help ? 'b' : undefined);
    const base = { ...(pen ? { pen } : {}), ...(l.o !== undefined ? { o: l.o } : {}), ...(l.hot ? { hot: true } : {}), ...(l.enter ? { enter: l.enter } : {}) };
    lines.push({ k: 'seg', id: l.id, a, b, w: l.w ?? 2, ...(l.dash || l.help ? { dash: true } : {}), ...base });
    room.seg(a, b, dimmed(l.o));
    const mark = (id: string, at: number, m: { par?: number; tick?: number }): void => {
      const p = lerpP(a, b, at),
        q = polar(p, 0.5, dirOf(a, b));
      marks.push({ k: 'seg', id, a: p, b: q, w: l.w ?? 2, ...m, ...base, enter: 'fade' });
      room.put(id, { x: p[0], y: p[1], hw: 9, hh: 8 });
    };
    if (l.par) mark(`${l.id}-p`, l.parAt ?? 0.8, { par: l.par });
    if (l.tick) mark(`${l.id}-k`, 0.5, { tick: l.tick });
  }
  for (const [a, b] of s.avoid ?? []) room.seg(a, b, 0.7, true);
  /* 自分で置いた文字は、動かさない */
  const T = transform({ view: { x0: 0, y0: 0, x1: FIG_W, y1: s.h }, els: [], alt: '', pad: [0, 0, 0, 0], h: s.h }, FIG_W, s.h);
  for (const e of [...(s.back ?? []), ...(s.els ?? [])]) {
    const l = labelOf(e, T);
    if (l) {
      const r = labelRect(l);
      room.put(e.id, { x: (r.x0 + r.x1) / 2, y: s.h - (r.y0 + r.y1) / 2, hw: (r.x1 - r.x0) / 2, hh: (r.y1 - r.y0) / 2 });
    }
    if (e.k === 'dot') room.put(e.id, { x: e.p[0], y: e.p[1], hw: e.r ?? 4, hh: e.r ?? 4 });
    if (e.k === 'seg') room.seg(e.a, e.b, dimmed(e.o));
    if (e.k === 'poly' && e.line !== false) e.p.forEach((p, i) => (i || !e.open) && room.seg(e.p[(i + e.p.length - 1) % e.p.length], p, dimmed(e.o)));
    if ((e.k === 'circ' || (e.k === 'arc' && !e.pie)) && e.line !== false) {
      const [a0, a1] = e.k === 'arc' ? [e.a0, e.a1] : [0, 360];
      const n = Math.ceil(Math.abs(a1 - a0) / 12);
      for (let i = 0; i < n; i++) room.seg(polar(e.c, e.r, a0 + ((a1 - a0) * i) / n), polar(e.c, e.r, a0 + ((a1 - a0) * (i + 1)) / n), dimmed(e.o));
    }
  }
  /* 角（大きいおうぎ形を先に。小さいものが上になるように） */
  const angs = [...(s.angs ?? [])];
  for (const a of [...angs].sort((x, y) => defR(y) - defR(x))) {
    if (a.bare) continue;
    const r = defR(a),
      flat = sizeW(a.w) > 179.5;
    back.push({
      k: 'ang',
      id: a.id,
      c: a.w.o,
      a0: a.w.a0,
      a1: a.w.a1,
      r,
      fill: a.fill ?? (a.right || (flat && !a.pen) ? 0 : a.span ? 0.07 : 0.26),
      pen: a.pen ?? (flat ? 'g' : 'k'),
      right: !!a.right,
      ...(a.n ? { n: a.n } : {}),
      ...(a.hot ? { hot: true } : {}),
      ...(a.o !== undefined ? { o: a.o } : {}),
    });
    room.arc(a.id, a.w, r, dimmed(a.o), a.span);
  }

  /* ---- 文字：点の名前 → 直線の名前 → 角の大きさ（せまい角から） ---- */
  interface Job {
    id: string;
    v: string;
    p: P2;
    size: number;
    spots: Spot[];
    own?: Own;
    st: Partial<TxtEl>;
    /** 外に出したときに、線で結ぶ角 */
    lead?: AngSpec;
  }
  const jobs: Job[] = [];
  const keep = (id: string, v: string, p: P2, spots: Spot[]): Spot[] => {
    const e = was.get(id);
    /* 前の図と同じ点についている文字は、同じ場所を先にためす。文字が変わったとき（x → 70°）は、
     * はばも変わるので、弧にかかるようなら、すこしずらす */
    if (e && dist(e.p, p) < 0.01) {
      const q: P2 = [p[0] + (e.dx ?? 0), p[1] - (e.dy ?? 0)];
      /* 前の図で、混んでいて遠くに置いた文字は、すいたらもどってくるように、その場所のよしあしも数える */
      let near: Spot | null = null,
        gap = 12;
      for (const x of spots) {
        const g = Math.hypot(x.x - q[0], x.y - q[1]);
        if (g < gap) [near, gap] = [x, g];
      }
      /* 線の上に置くようになったときは、弧から少しはなした、新しい場所をつかう */
      if (near?.box && !e.box) return spots;
      /* 外に出した文字は、ほかの角が増えると見まちがえやすいので、居すわらせない */
      const stay = near?.out ? 1.5 : 5,
        base = (near ? near.base : 9) - (e.v === v ? stay : 1);
      /* じゃまなものがあって、はなれた所に置いていた文字は、いちばんよい場所がすっかり空いたら、角のそばにもどす */
      spots.push({ x: q[0], y: q[1], base: near && !near.out && near.base > 2 ? Math.max(0.5, base) : base, ...(near?.out ? { out: true } : {}), ...(near?.box ? { box: true } : {}) });
    }
    return spots;
  };
  /* 角が動いたり回ったりしたときは、文字の場所も選びなおす */
  const wasAng = new Map((prev?.els ?? []).filter((e): e is AngEl => e.k === 'ang').map((e) => [e.id, e]));
  const stays = (a: AngSpec): boolean => {
    const e = wasAng.get(a.id);
    return a.bare || (!!e && dist(e.c, a.w.o) < 0.01 && Math.abs(e.a0 - a.w.a0) < 0.01 && Math.abs(e.a1 - a.w.a1) < 0.01 && Math.abs((e.r ?? 0) - defR(a)) < 0.5);
  };
  for (const n of s.names ?? []) {
    const id = n.id ?? `v${n.v}`,
      size = n.size ?? 15.5;
    const want = n.from && dist(n.p, n.from) > 1e-6 ? dirOf(n.from, n.p) : null;
    const t = textSize(n.v, size);
    const spots: Spot[] = [];
    for (let a = 0; a < 360; a += 15) {
      const off = want === null ? 0 : Math.abs(((a - want + 540) % 360) - 180);
      const need = 4 + t.hw * Math.abs(Math.cos(a * RAD)) + t.hh * 0.8 * Math.abs(Math.sin(a * RAD));
      for (const d of [0, 3, 6, 10]) {
        const p = polar(n.p, need + d, a);
        spots.push({ x: p[0], y: p[1], base: off * 0.045 + d * 0.5 });
      }
    }
    jobs.push({ id, v: n.v, p: n.p, size, spots: keep(id, n.v, n.p, spots), st: { ...(n.pen ? { pen: n.pen } : {}), ...(n.o !== undefined ? { o: n.o } : {}), ...(n.hot ? { hot: true, bold: true } : {}) } });
    if (n.dot) lines.push({ k: 'dot', id: `${id}-d`, p: n.p, r: 3.4, ...(n.pen ? { pen: n.pen } : {}), ...(n.o !== undefined ? { o: n.o } : {}) });
  }
  for (const l of s.lines) {
    if (!l.name) continue;
    const [a, b] = endsOf(l);
    const [e, f] = l.nameAt === 'a' ? [a, b] : [b, a];
    const dir = dirOf(f, e),
      id = `${l.id}-n`,
      size = 16,
      t = textSize(l.name, size);
    const spots: Spot[] = [];
    for (const [g, base] of [
      [0, 0],
      [35, 1.5],
      [-35, 1.5],
      [70, 3],
      [-70, 3],
      [100, 4],
      [-100, 4],
      [130, 5],
      [-130, 5],
    ])
      for (const d of [0, 3, 6]) {
        const q = polar(e, 4 + d + t.hw * Math.abs(Math.cos((dir + g) * RAD)) + t.hh * Math.abs(Math.sin((dir + g) * RAD)), dir + g);
        spots.push({ x: q[0], y: q[1], base: base + d * 0.5 });
      }
    const pen = l.pen ?? (l.help ? 'b' : undefined);
    jobs.push({ id, v: l.name, p: e, size, spots: keep(id, l.name, e, spots), st: { ...(pen ? { pen } : {}), ...(l.o !== undefined ? { o: l.o } : {}) } });
  }
  for (const a of angs.filter((x) => x.v).sort((x, y) => Number(!!y.at) - Number(!!x.at) || sizeW(x.w) - sizeW(y.w))) {
    const id = labelId(a.id),
      size = a.size ?? (isLetter(a.v!) ? 17 : 15);
    const r = defR(a),
      split = a.at || a.right || a.span || a.bare || a.over === false ? null : (room.cut(a.w, r + 8) ?? (a.over ? midW(a.w) : null));
    const spots = angSpots(a, r, textSize(a.v!, size), split);
    jobs.push({
      id,
      v: a.v!,
      p: a.w.o,
      size,
      own: { id: a.id, w: a.w, r, side: room.side(a.w), span: !!a.span },
      lead: a,
      spots: a.at || !stays(a) ? spots : keep(id, a.v!, a.w.o, spots),
      st: { pen: a.pen ?? 'k', ...(a.o !== undefined ? { o: a.o } : {}), ...(a.hot || a.bold ? { bold: true } : {}) },
    });
  }
  const pos = new Map<string, Spot>();
  const sizes = new Map(jobs.map((j) => [j.id, textSize(j.v, j.size)]));
  const setAt = (j: Job, at: Spot): void => {
    const c: P2 = [at.x, at.y];
    pos.set(j.id, at);
    room.put(j.id, { x: at.x, y: at.y, ...sizes.get(j.id)! });
    if (j.own) room.lead(j.id, at.out ? [leadAt(j.own.w, j.own.r, c, j.own.span), c] : null);
  };
  const place = (j: Job): void => {
    const { s: at } = best(room, j.id, sizes.get(j.id)!, j.spots, j.own);
    /* 線の向こうに置くしかなかった文字も、角と線で結ぶ */
    const tied = !!j.own && !!j.lead && !j.lead.at && !j.lead.span && !at.out && room.blocked(polar(j.own.w.o, j.own.r * 0.4, dirOf(j.own.w.o, [at.x, at.y])), [at.x, at.y], j.own.w.o);
    setAt(j, tied ? { ...at, out: true } : at);
  };
  const costOf = (j: Job): number => {
    const at = pos.get(j.id)!,
      r: Rect = { x: at.x, y: at.y, ...sizes.get(j.id)! };
    return at.base + room.cost(j.id, r, j.own, at.out, at.box) + (j.own ? room.stray(j.id, r, j.own, !!at.out) : 0);
  };
  const live = jobs.filter((j) => j.spots.length);
  for (const j of live) j.spots.sort((a, b) => a.base - b.base);
  /* 3回まわす：1回めに置いた文字を見ながら、あとの文字と重なったものを置きなおす */
  for (let round = 0; round < 3; round++) {
    const old = live.map((j) => pos.get(j.id));
    for (const j of live) place(j);
    if (live.every((j, i) => old[i]?.x === pos.get(j.id)!.x && old[i]?.y === pos.get(j.id)!.y)) break;
  }
  /* それでも、よい場所が無い文字は、近くの文字に1つどいてもらう。2つ合わせてよくなるなら、入れかえる */
  for (const j of live)
    for (const k of live) {
      if (k === j || k.lead?.at || costOf(j) < 5) continue;
      const [a, b] = [pos.get(j.id)!, pos.get(k.id)!];
      if (Math.hypot(a.x - b.x, a.y - b.y) > 80) continue;
      const now = costOf(j) + costOf(k);
      room.drop(k.id);
      place(j);
      place(k);
      if (costOf(j) + costOf(k) > now - 1) {
        setAt(j, a);
        setAt(k, b);
      }
    }
  for (const j of jobs) {
    const q = pos.get(j.id);
    if (!q) continue;
    /* 混んでいて、弧の上に来てしまった文字は、白い地で読めるようにする */
    const box = q.box || (!!j.own && !j.lead?.at && room.struck({ x: q.x, y: q.y, ...sizes.get(j.id)! }));
    labels.set(j.id, { k: 'txt', id: j.id, p: j.p, v: j.v, dx: q.x - j.p[0], dy: j.p[1] - q.y, size: j.size, ...j.st, ...(box ? { box: true } : {}) });
    if (q.out && j.lead) {
      const w = j.lead.w,
        from = leadAt(w, defR(j.lead), [q.x, q.y], !!j.lead.span),
        t = textSize(j.v, j.size);
      /* 文字の四角のふちまで */
      const dx = from[0] - q.x,
        dy = from[1] - q.y,
        k = Math.min(1, (t.hw + 1) / (Math.abs(dx) || 1e-9), (t.hh + 0.5) / (Math.abs(dy) || 1e-9));
      leads.push({ k: 'seg', id: `${j.lead.id}-l`, a: from, b: [q.x + dx * k, q.y + dy * k], w: 1.2, pen: j.lead.pen ?? 'k', o: 0.75 * (j.lead.o ?? 1) });
    }
  }
  return {
    view: { x0: 0, y0: 0, x1: FIG_W, y1: s.h },
    pad: [0, 0, 0, 0],
    h: s.h,
    els: [...(s.back ?? []), ...back, ...lines, ...marks, ...leads, ...(s.els ?? []), ...labels.values()],
    alt: s.alt,
  };
}

/* ---- 動かす ---- */

export interface Move {
  /** 動いて着く部品（あとの図の id） */
  id: string;
  /** 出発する部品（前の図の id）。省くと同じ id。もとの部品は、あとの図にもあれば、そのまま残る */
  from?: string;
  /** 角の動き方。省くと both */
  via?: 'slide' | 'turn' | 'slide-turn' | 'turn-slide' | 'both';
  /** 回る角（度。反時計まわりが正）。省くと、近いほうへ */
  spin?: number;
  /** この点のまわりに、ぐるっと回す（spin といっしょに） */
  about?: P2;
  /** 直線 pq で、紙のように折り返す */
  fold?: readonly [P2, P2];
  /** まっすぐ動かす（線・多角形・点に） */
  by?: P2;
  /** 動く時間の区間（0〜1） */
  at?: readonly [number, number];
}
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const clamp01 = (t: number): number => (t < 0 ? 0 : t > 1 ? 1 : t);
/** なめらかに始まり、なめらかに止まる（中でくぎった動きに） */
const smooth = (t: number): number => t * t * (3 - 2 * t);
/** 紙を折る途中の点の場所。t = 0 はもとの場所、1 は折り返した場所。まん中では、折り目の上に来る */
export const foldP = (x: P2, p: P2, q: P2, t: number): P2 => {
  const f = foot(x, p, q),
    k = Math.cos(Math.PI * t);
  return [f[0] + (x[0] - f[0]) * k, f[1] + (x[1] - f[1]) * k];
};
/** おうぎ形を、点のならびにする（折り返す途中など、形がゆがむときに） */
export function sectorPts(w: Wedge, r: number): P2[] {
  const n = Math.max(3, Math.ceil(sizeW(w) / 8));
  return [w.o, ...Array.from({ length: n + 1 }, (_, i) => polar(w.o, r, w.a0 + (sizeW(w) * i) / n))];
}
/** frameAt の中のなめらかさ（ease）を打ち消す。carry の t は、もうなめらかにしてあるため */
const unease = (u: number): number => (u < 0.5 ? Math.cbrt(u / 4) : 1 - Math.cbrt(2 * (1 - u)) / 2);

/** 角の、途中の形 */
function wedgeAt(a: AngEl, b: AngEl, m: Move, t: number): Wedge {
  const spin = m.spin ?? ((b.a0 - a.a0 + 540) % 360) - 180;
  const w1 = b.a1 - b.a0,
    w0 = a.a1 - a.a0;
  const turnOnly = dist(a.c, b.c) < 0.01,
    slideOnly = Math.abs(spin) < 0.01;
  if (m.about) {
    const o = rot(a.c, spin * t, m.about);
    return { o, a0: a.a0 + spin * t, a1: a.a0 + spin * t + lerp(w0, w1, t) };
  }
  let ts = t,
    tt = t;
  if (!turnOnly && !slideOnly && (m.via === 'slide-turn' || m.via === 'turn-slide')) {
    const cut = 0.56,
      first = smooth(clamp01(t / cut)),
      last = smooth(clamp01((t - cut) / (1 - cut)));
    [ts, tt] = m.via === 'slide-turn' ? [first, last] : [last, first];
  }
  const a0 = a.a0 + spin * tt;
  return { o: lerpP(a.c, b.c, ts), a0, a1: a0 + lerp(w0, w1, tt) };
}
/** 動いている文字を、わく（はば w・高さ h）の中にとどめる。角が図のはしで回ると、文字だけが外へ出てしまうため */
function stayIn(e: TxtEl, w: number, h: number): TxtEl {
  const { hw, hh } = textSize(e.v, e.size ?? 15);
  const c = (x: number, r: number, m: number): number => (2 * r + 6 > m ? m / 2 : Math.min(m - r - 3, Math.max(r + 3, x)));
  return { ...e, p: [c(e.p[0], hw, w), c(e.p[1], hh, h)] };
}
/** 前の図 from から、次の図 to への動き。moves に書いた部品は、道すじにそって動く。
 *  ほかの部品は、どちらの図にもあればなめらかに変わり、新しいものは終わりのほうで出て、無くなるものは終わりのほうで消える */
export function carry(from: Scene, to: Scene, moves: readonly Move[]): (t: number) => Scene {
  const F = new Map(from.els.map((e) => [e.id, e])),
    G = new Map(to.els.map((e) => [e.id, e]));
  const mv = new Map<string, Move>();
  for (const m of moves) {
    if (!G.has(m.id)) throw new Error(`carry：あとの図に ${m.id} が無い`);
    if (!F.has(m.from ?? m.id)) throw new Error(`carry：前の図に ${m.from ?? m.id} が無い`);
    mv.set(m.id, m);
  }
  /* 角の文字と、文字を結ぶ線も、角といっしょに動く */
  const owner = (id: string): Move | undefined => mv.get(id) ?? mv.get(id.replace(/-[tl]$/, ''));
  const still = (s: Scene, other: Map<string, El>): Scene => ({ ...s, els: s.els.filter((e) => !owner(e.id) && other.has(e.id)) });
  const f0 = still(from, G),
    g0 = still(to, F);
  return (t) => {
    if (t <= 0) return { ...from, alt: to.alt };
    if (t >= 1) return to;
    const inTime = (m: Move): number => {
      const [a, b] = m.at ?? [0, 1];
      return m.at ? smooth(clamp01((t - a) / (b - a))) : t;
    };
    const stay = new Map(frameAt(f0, g0, unease(t)).els.map((x) => [x.e.id, x.e]));
    const late = clamp01((t - 0.72) / 0.28),
      gone = 1 - clamp01((t - 0.62) / 0.3);
    const w = lerp(from.view.x1, to.view.x1, t),
      h = lerp(from.view.y1, to.view.y1, t);
    const els: El[] = [];
    /* 無くなる部品 */
    for (const e of from.els) if (!G.has(e.id) && gone > 0) els.push({ ...e, id: `${e.id}~`, hot: false, o: (e.o ?? 1) * gone } as El);
    for (const e of to.els) {
      const m = owner(e.id);
      if (!m) {
        const s = stay.get(e.id);
        if (s) els.push(s);
        else if (late > 0) els.push({ ...e, o: (e.o ?? 1) * late } as El);
        continue;
      }
      if (e.id !== m.id) continue;
      const u = inTime(m),
        src = F.get(m.from ?? m.id)!;
      els.push(...travel(src, e, m, u).map((x) => (x.k === 'txt' ? stayIn(x, w, h) : x)));
      if (e.k === 'ang' && src.k === 'ang') {
        const tag = rideText(src, e, m, u, F.get(labelId(src.id)) as TxtEl | undefined, G.get(labelId(e.id)) as TxtEl | undefined);
        if (tag) els.push(stayIn(tag, w, h));
        const lead = G.get(`${e.id}-l`);
        if (lead && late > 0) els.push({ ...lead, o: (lead.o ?? 1) * late } as El);
      }
    }
    return { view: { x0: 0, y0: 0, x1: w, y1: h }, pad: to.pad, h: lerp(from.h ?? 200, to.h ?? 200, t), els, alt: to.alt };
  };
}
/** 動いている部品の、途中の形 */
function travel(a: El, b: El, m: Move, t: number): El[] {
  const o = lerp(a.o ?? 1, b.o ?? 1, t);
  const look = { ...(o < 1 ? { o } : {}), ...(b.pen ? { pen: b.pen } : {}) };
  if (a.k === 'ang' && b.k === 'ang') {
    if (m.fold) {
      const r = lerp(a.r ?? 20, b.r ?? 20, t);
      const p: PolyEl = { k: 'poly', id: b.id, p: sectorPts({ o: a.c, a0: a.a0, a1: a.a1 }, r).map((x) => foldP(x, m.fold![0], m.fold![1], t)), fill: b.fill ?? 0.26, w: 1.6, ...look };
      return [p];
    }
    const w = wedgeAt(a, b, m, t);
    return [{ ...b, ...look, c: w.o, a0: w.a0, a1: w.a1, r: lerp(a.r ?? 20, b.r ?? 20, t), fill: lerp(a.fill ?? 0, b.fill ?? 0, t) }];
  }
  const f = (p: P2): P2 => {
    if (m.fold) return foldP(p, m.fold[0], m.fold[1], t);
    if (m.about) return rot(p, (m.spin ?? 180) * t, m.about);
    if (m.by) return [p[0] + m.by[0] * t, p[1] + m.by[1] * t];
    return p;
  };
  if (a.k === 'seg' && b.k === 'seg') return [{ ...b, ...look, a: f(a.a), b: f(a.b) }];
  if (a.k === 'poly' && b.k === 'poly') return [{ ...b, ...look, p: a.p.map(f), fill: lerp(a.fill ?? 0, b.fill ?? 0, t) }];
  if (a.k === 'dot' && b.k === 'dot') return [{ ...b, ...look, p: f(a.p) }];
  if (a.k === 'circ' && b.k === 'circ') return [{ ...b, ...look, c: f(a.c) }];
  if (a.k === 'txt' && b.k === 'txt') {
    /* 文字は、うら返さない。場所だけを動かす */
    const p0: P2 = [a.p[0] + (a.dx ?? 0), a.p[1] - (a.dy ?? 0)],
      p1: P2 = [b.p[0] + (b.dx ?? 0), b.p[1] - (b.dy ?? 0)],
      q = f(p0),
      end = m.fold ? foldP(p0, m.fold[0], m.fold[1], 1) : m.about ? rot(p0, m.spin ?? 180, m.about) : m.by ? [p0[0] + m.by[0], p0[1] + m.by[1]] : p1;
    return [{ ...b, ...look, p: [q[0] + (p1[0] - end[0]) * t, q[1] + (p1[1] - end[1]) * t], dx: 0, dy: 0 }];
  }
  return [b];
}
/** 動いている角の文字：角の中の同じ場所にのったまま運ばれる（文字の向きは、いつもまっすぐ） */
function rideText(a: AngEl, b: AngEl, m: Move, t: number, ta: TxtEl | undefined, tb: TxtEl | undefined): TxtEl | null {
  const src = ta ?? tb;
  if (!src) return null;
  const loc = (w: Wedge, x: TxtEl): { d: number; off: number } => {
    const q: P2 = [x.p[0] + (x.dx ?? 0), x.p[1] - (x.dy ?? 0)];
    return { d: dist(w.o, q), off: ((dirOf(w.o, q) - midW(w) + 540) % 360) - 180 };
  };
  const wa: Wedge = { o: a.c, a0: a.a0, a1: a.a1 },
    wb: Wedge = { o: b.c, a0: b.a0, a1: b.a1 };
  const la = loc(wa, ta ?? tb!),
    lb = loc(wb, tb ?? ta!);
  if (!ta) Object.assign(la, lb);
  if (!tb) Object.assign(lb, la);
  if (m.fold) {
    const p0 = polar(wa.o, la.d, midW(wa) + la.off),
      p1 = polar(wb.o, lb.d, midW(wb) + lb.off);
    const q = foldP(p0, m.fold[0], m.fold[1], t),
      e = foldP(p0, m.fold[0], m.fold[1], 1);
    return { ...src, id: labelId(b.id), p: [q[0] + (p1[0] - e[0]) * t, q[1] + (p1[1] - e[1]) * t], dx: 0, dy: 0 };
  }
  const w = wedgeAt(a, b, m, t),
    q = polar(w.o, lerp(la.d, lb.d, t), midW(w) + lerp(la.off, lb.off, t));
  const op = !ta ? clamp01((t - 0.7) / 0.3) : !tb ? 1 - clamp01((t - 0.7) / 0.3) : 1;
  /* 着いてから、着いた先の文字に変わる（70° → x = 70° など） */
  const shown = ta && tb && t > 0.9 ? tb : src;
  return { ...shown, id: labelId(b.id), p: q, dx: 0, dy: 0, ...(op < 1 ? { o: op * (shown.o ?? 1) } : {}) };
}
/** いくつかの動きを、順につなげる。part は [動き, 時間のわりあい] */
export function chain(...parts: readonly (readonly [(t: number) => Scene, number])[]): (t: number) => Scene {
  const total = parts.reduce((s, p) => s + p[1], 0);
  return (t) => {
    let a = 0;
    for (let i = 0; i < parts.length; i++) {
      const w = parts[i][1] / total;
      if (t <= a + w || i === parts.length - 1) return parts[i][0](smooth(clamp01((t - a) / w)));
      a += w;
    }
    return parts[parts.length - 1][0](1);
  };
}
/** 図 a から図 b への、自動の動き（線は引かれ、文字は浮き出る）を、tween の形にしたもの。chain の中で使う */
export function auto(a: Scene, b: Scene): (t: number) => Scene {
  return (t) => {
    if (t <= 0) return { ...a, alt: b.alt };
    if (t >= 1) return b;
    const f = frameAt(a, b, t);
    return { ...b, view: f.view, h: lerp(a.h ?? 200, b.h ?? 200, t), els: f.els.map(({ e, draw }) => (draw >= 1 ? e : drawn(e, draw))) };
  };
}
/** 途中まで描いた形 */
function drawn(e: El, k: number): El {
  if (e.k === 'seg') return { ...e, b: lerpP(e.a, e.b, k), ends: k > 0.9 ? e.ends : undefined };
  if (e.k === 'ang') return e.right ? { ...e, o: (e.o ?? 1) * k } : { ...e, a1: e.a0 + (e.a1 - e.a0) * k };
  if (e.k === 'dot') return { ...e, r: (e.r ?? 4) * k };
  return { ...e, o: (e.o ?? 1) * k } as El;
}

/* ---- 前の図をおぼえておく ---- */

export interface Shown {
  fig: Scene;
  tween?: (t: number) => Scene;
  ms?: number;
}
/** 図を順に出していくときの道具。返すものは、手（start / add / step）の引数に、そのまま広げて書ける */
export class Board {
  /** いまの図 */
  last: Scene | null = null;
  /** 次の図。動きは自動 */
  show(s: FigSpec): Shown {
    this.last = angleScene(s, this.last);
    return { fig: this.last };
  }
  /** 次の図。moves の部品は、道すじにそって動く */
  move(s: FigSpec, moves: readonly Move[], ms: number = moves.some((m) => m.via?.includes('-')) ? 2300 : 1700): Shown {
    const a = this.last;
    if (!a) throw new Error('move の前に show を呼ぶ');
    this.last = angleScene(s, a);
    return { fig: this.last, tween: carry(a, this.last, moves), ms };
  }
}
