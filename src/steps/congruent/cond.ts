/* レベル2「合同条件」。
 *   cond 等しいとわかっている3つから、合同といえるかを調べる
 *   more 2つわかっているとき、あと1つ何があれば合同といえるか
 *
 * 核は「3つのことがわかれば、三角形は1つに決まる」。だから、どの問題でも、
 *   印をつける → 印の場所を見る → **その3つだけで三角形をかいてみる** → 条件を言う → 重ねる
 * の順に進む。合同といえない組（2組の辺と間にない角・3つの角）では、同じ3つをもつ、形のちがう三角形を、目の前で作って見せる。 */
import { UserError } from '../../core/step.ts';
import { RAD, bounds, centroid, dirOf, dist, dot, lerpP, polar, sub, unit, type P2, perp } from '../../figure/geom.ts';
import { seg, txt, vtx, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, steps, type Builder } from '../../kit/build.ts';
import { left, say, type Line } from '../../kit/line.ts';
import { COND, carryTo, decide, type Cond } from '../../kit/proof.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { rOpt, vals, type Vals } from '../../kit/vals.ts';
import type { Job, Part } from './job.ts';
import { FW, ease, lay, laid, moved, placeTwo, shapeEls, sheet, triOf, triOfAngles, type AngMark, type Shape2, type SideMark, type Turn } from './two.ts';

export const G_COND = '合同条件';
export const TURNS = {
  name: '右の三角形の向き',
  items: [
    { v: 'turn', t: '回してある' },
    { v: 'flip', t: '裏返してある' },
    { v: 'same', t: 'そのまま' },
  ],
};
const TV = ['turn', 'flip', 'same'];

/** 6つの「等しい」（辺3・角3） */
export interface Six {
  v: string;
  t: string;
  /** 記法 */
  m: string;
  a: string;
  b: string;
  side: boolean;
  /** 辺 i は頂点 i と i+1 の間、角 i は頂点 i */
  i: number;
}
export const SIX: readonly Six[] = [
  { v: 'ab', t: 'AB＝DE', m: 'AB=DE', a: 'AB', b: 'DE', side: true, i: 0 },
  { v: 'bc', t: 'BC＝EF', m: 'BC=EF', a: 'BC', b: 'EF', side: true, i: 1 },
  { v: 'ca', t: 'CA＝FD', m: 'CA=FD', a: 'CA', b: 'FD', side: true, i: 2 },
  { v: 'aa', t: '∠A＝∠D', m: '∠A=∠D', a: '∠A', b: '∠D', side: false, i: 0 },
  { v: 'bb', t: '∠B＝∠E', m: '∠B=∠E', a: '∠B', b: '∠E', side: false, i: 1 },
  { v: 'cc', t: '∠C＝∠F', m: '∠C=∠F', a: '∠C', b: '∠F', side: false, i: 2 },
];
const sixOf = (v: Vals, i: number): Six => SIX.find((s) => s.v === rOpt(v, i, SIX.map((x) => x.v)))!;
const NA = ['A', 'B', 'C'],
  ND = ['D', 'E', 'F'];
const SA = ['AB', 'BC', 'CA'],
  SD = ['DE', 'EF', 'FD'];
/** 2つの頂点の間の辺の番号 */
const sideNo = (p: number, q: number): number => (q === (p + 1) % 3 ? p : q);

/** 3つが、どんな組み合わせか。V・U・X は、かいて確かめるときの頂点（V に角、V-U が底） */
export interface Judge {
  c: 'sss' | 'sas' | 'asa' | 'aas' | 'ssa' | 'aaa';
  V: number;
  U: number;
  X: number;
  /** aas：はしにない角・求める角 */
  out: number;
  miss: number;
  /** 使う合同条件（無ければ null） */
  cond: 'sss' | 'sas' | 'asa' | null;
}
export function judge(x: readonly Six[]): Judge {
  const S = x.filter((s) => s.side).map((s) => s.i),
    A = x.filter((s) => !s.side).map((s) => s.i);
  const mk = (c: Judge['c'], V: number, U: number, cond: Judge['cond'], out: number = 0, miss: number = 0): Judge => ({ c, V, U, X: 3 - V - U, out, miss, cond });
  if (S.length === 3) return mk('sss', 1, 2, 'sss');
  if (S.length === 2) {
    /* 2つの辺が出会う頂点 */
    const v = [0, 1, 2].find((k) => S.every((s) => s === k || (s + 1) % 3 === k))!;
    return A[0] === v ? mk('sas', v, (v + 1) % 3, 'sas') : mk('ssa', A[0], v, null);
  }
  if (S.length === 1) {
    const p = S[0],
      q = (p + 1) % 3,
      r = (p + 2) % 3;
    if (!A.includes(r)) return mk('asa', p, q, 'asa');
    return mk('aas', p, q, 'asa', r, A.includes(p) ? q : p);
  }
  return mk('aaa', 1, 2, null);
}
/** その組に合わせた △ABC の形。決まらない組では、同じ3つをもつ「もう1つの形」が、はっきりちがって見える形にする */
export function shapeFor(J: Judge): P2[] {
  if (J.c !== 'ssa') return triOf(5.4, 7, 6.3).ps;
  const g = [0, 0, 0];
  g[J.V] = 38;
  g[J.U] = 83.2;
  g[J.X] = 58.8;
  return triOfAngles(g[0], g[1]).ps;
}
/** 同じ3つをもつ、べつの形（決まる組では null） */
export function otherShape(ps: readonly P2[], J: Judge): P2[] | null {
  if (J.c === 'ssa') {
    const V = ps[J.V],
      d = unit(sub(ps[J.X], V)),
      k = dot(sub(ps[J.U], V), d);
    const f: P2 = [V[0] + d[0] * k, V[1] + d[1] * k];
    return ps.map((p, i) => (i === J.X ? [2 * f[0] - p[0], 2 * f[1] - p[1]] : [...p]) as P2);
  }
  if (J.c === 'aaa') {
    const g = centroid(ps);
    return ps.map((p) => lerpP(g, p, 0.6));
  }
  return null;
}
/** もう1つの形へ変わる動き。ssa では、辺 UX の長さを変えずに、U を中心に振る */
export function toOther(ps: readonly P2[], J: Judge, t: number): P2[] {
  const q = otherShape(ps, J)!;
  if (J.c === 'aaa') return ps.map((p, i) => lerpP(p, q[i], ease(t)));
  const U = ps[J.U],
    r = dist(U, ps[J.X]);
  const a0 = dirOf(U, ps[J.X]),
    d = ((((dirOf(U, q[J.X]) - a0 + 540) % 360) + 360) % 360) - 180;
  return ps.map((p, i) => (i === J.X ? polar(U, r, a0 + d * ease(t)) : ([...p] as P2)));
}

/* ---------------- 2つの三角形をならべた図 ---------------- */

export interface Mk {
  six: Six;
  n: number;
  pen?: Pen;
  hot?: boolean;
}
interface Duo {
  a: P2[];
  b: P2[];
  h: number;
  turn: Turn;
}
export function duoOf(ps: P2[], turn: Turn): Duo {
  const h = 176;
  const [a, b] = placeTwo(ps, moved(ps, turn), h, { top: 32 });
  return { a, b, h, turn };
}
const marksS = (mk: readonly Mk[]): (SideMark | null)[] =>
  [0, 1, 2].map((i) => {
    const m = mk.find((x) => x.six.side && x.six.i === i);
    return m ? { tick: m.n, pen: m.pen ?? 'c', ...(m.hot ? { hot: true, line: true } : {}) } : null;
  });
const marksG = (mk: readonly Mk[]): (AngMark | null)[] =>
  [0, 1, 2].map((i) => {
    const m = mk.find((x) => !x.six.side && x.six.i === i);
    return m ? { n: m.n, pen: m.pen ?? 'c', ...(m.hot ? { hot: true } : {}) } : null;
  });
export function duoScene(D: Duo, alt: string, mk: readonly Mk[] = [], o: { b?: P2[]; extra?: El[]; pens?: boolean } = {}): Scene {
  const s = marksS(mk),
    g = marksG(mk);
  const T = (ps: readonly P2[], nm: readonly string[], pen: Pen): Shape2 => ({ ps, nm, s, g, ...(o.pens ? { pen, fill: 0.16, vp: [pen, pen, pen] } : {}) });
  const list = mk.length ? `。等しい印：${mk.map((m) => m.six.t).join('、')}` : '';
  return sheet(D.h, `${alt}${list}`, [...(o.extra ?? []), ...shapeEls('p', T(D.a, NA, 'a')), ...shapeEls('q', T(o.b ?? D.b, ND, 'b'))]);
}
/** 印の数：辺は ‖ の数、角は弧の数。出てきた順に 1、2、3 */
export function numbered(x: readonly Six[]): Mk[] {
  let s = 0,
    a = 0;
  return x.map((six) => ({ six, n: six.side ? ++s : ++a }));
}

/* ---------------- その3つだけで、三角形をかいてみる ---------------- */

/** 使う3つ（aas では、残りの角を出したあとの3つ）の、印の数 */
function drawScenes(ps: readonly P2[], J: Judge, mk: readonly Mk[], nm: readonly string[] = ND): Scene[] {
  const O = [J.V, J.U, J.X];
  const tick = (p: number, q: number): number => mk.find((m) => m.six.side && m.six.i === sideNo(p, q))?.n ?? 1,
    arcs = (p: number): number => mk.find((m) => !m.six.side && m.six.i === p)?.n ?? 1;
  const c: Cond = J.c === 'ssa' ? 'ssa' : (J.cond ?? 'sss');
  return decide({ p: O.map((i) => ps[i]), n: O.map((i) => nm[i]) }, c, 0, {
    alt: `△${nm.join('')} をかく順`,
    ticks: [tick(O[0], O[1]), tick(O[1], O[2]), tick(O[2], O[0])],
    arcs: O.map(arcs),
  });
}
/** 3つの角だけで：大きさのちがう三角形が、いくつもかける */
function sizes(ps: readonly P2[], mk: readonly Mk[]): Scene[] {
  const h = 150;
  const bb = bounds(ps),
    w = bb.x1 - bb.x0;
  const put = (cx: number, W: number): P2[] => ps.map((p) => [cx + ((p[0] - (bb.x0 + bb.x1) / 2) * W) / w, 34 + ((p[1] - bb.y0) * W) / w]);
  const T = [put(140, 78), put(42, 60), put(268, 118)];
  const a = marksG(mk);
  const one = (i: number): El[] => shapeEls(`z${i}`, { ps: T[i], nm: i ? [] : ND, g: a, pen: i ? 'e' : 'b', fill: 0.16, bare: i > 0 });
  const alt = '3つの角が同じ三角形';
  return [sheet(h, `${alt}を1つかいたところ`, one(0)), sheet(h, `${alt}。小さいのもかける`, [...one(0), ...one(1)]), sheet(h, `${alt}。大きいのもかける。大きさのちがうものが、いくつもできる`, [...one(0), ...one(1), ...one(2)])];
}
const nD = (J: Judge): { V: string; U: string; X: string } => ({ V: ND[J.V], U: ND[J.U], X: ND[J.X] });
/** かいて確かめるまとまり（group は、よぶほうで始めておく） */
function drawSteps(b: Builder, ps: readonly P2[], J: Judge, mk: readonly Mk[], w: Why): void {
  const { V, U, X } = nD(J);
  const put = (S: readonly Scene[], T: readonly [string, string, string][]): void =>
    S.forEach((fig, i) => b.step([say(T[i][1])], { label: T[i][0], desc: T[i][2], fig, ...(i === S.length - 1 ? { why: w } : {}) }));
  if (J.c === 'aaa') {
    put(sizes(ps, mk), [
      ['1つかく', '3つの角を、同じ大きさにしてかく', '長さは決まっていないので、好きな大きさでかける'],
      ['もっと小さくかく', '小さくかいても、角は同じ', '3つの角の印は、どちらも同じ'],
      ['もっと大きくかく', '大きくかいても、角は同じ', '形は同じでも、**大きさがちがう**。ぴったりとは重ならない'],
    ]);
    return;
  }
  const S = drawScenes(ps, J, mk);
  if (J.cond === 'sss')
    put(S, [
      ['1つめの辺をひく', `辺 $${V}${U}$ をひく`, 'まず、長さの決まっている辺を1本ひく'],
      ['2つめの長さをとる', `$${V}$ から、$${V}${X}$ の長さで円をかく`, `点 $${X}$ は、この円の上のどこかにある。まだ決まらない`],
      ['3つめの長さをとる', `$${U}$ から、$${U}${X}$ の長さで円をかく`, `2つの円の **交わった所** が、点 $${X}$。1か所に決まった`],
      ['結ぶ', '3つの点を結ぶ', '角は1つもはかっていないのに、角の大きさまで決まってしまう'],
    ]);
  else if (J.cond === 'sas')
    put(S, [
      ['1つめの辺をひく', `辺 $${V}${U}$ をひく`, 'まず、長さの決まっている辺を1本ひく'],
      ['間の角をとる', `$${V}$ に、$∠${V}$ の大きさをとる`, `点 $${X}$ は、この線の上のどこかにある。まだ決まらない`],
      ['2つめの辺をとる', `線の上に、$${V}${X}$ の長さをとる`, `点 $${X}$ が、**1か所** に決まった`],
      ['結ぶ', `$${X}$ と $${U}$ を結ぶ`, `残りの辺 $${X}${U}$ は、結ぶだけ。長さをえらぶことはできない`],
    ]);
  else if (J.cond === 'asa')
    put(S, [
      ['辺をひく', `辺 $${V}${U}$ をひく`, 'まず、長さの決まっている辺を1本ひく'],
      ['片方の角をとる', `$${V}$ に、$∠${V}$ の大きさをとる`, `点 $${X}$ は、この線の上のどこかにある。まだ決まらない`],
      ['もう片方の角をとる', `$${U}$ に、$∠${U}$ の大きさをとる`, `2本の線は、**1か所** で交わる`],
      ['交わった所が頂点', `交わった点が $${X}$`, '残りの辺の長さも、残りの角の大きさも、自動で決まる'],
    ]);
  else
    put(S, [
      ['辺と角をとる', `辺 $${V}${U}$ をひいて、$∠${V}$ をとる`, `点 $${X}$ は、この線の上のどこかにある`],
      ['もう1つの長さをとる', `$${U}$ から、$${U}${X}$ の長さで円をかく`, `円と線が、**2か所** で交わってしまった`],
      ['1つめの三角形', '遠いほうの点でかく', `$${V}${U}$、$${U}${X}$、$∠${V}$ の3つは、決めたとおり`],
      ['2つめの三角形', '近いほうの点でも、かける', `こちらも、3つは決めたとおり。それなのに、**形がちがう**`],
    ]);
}
const MANY = '何通りも（大きさがちがう）';
/** 「何通りかける？」の問い */
const askMany = (J: Judge): Quiz[] =>
  choose(
    'この3つだけを決めて三角形をかくと、何通りかける？',
    J.cond ? '1通りだけ' : J.c === 'aaa' ? MANY : '2通り',
    J.cond
      ? [
          ['2通り', '点が決まる所は、いくつあるかな？ 1つずつかいて、確かめてみよう'],
          [MANY, '辺の長さが1つでも決まっていると、大きさは変えられないよ'],
        ]
      : J.c === 'aaa'
        ? [
            ['1通りだけ', '角だけを決めても、辺の長さは決まっていないよ。大きくも小さくもかけないかな？'],
            ['2通り', '大きさは、いくらでも変えられないかな？'],
          ]
        : [
            ['1通りだけ', '角が、2つの辺の間にないときは、気をつけよう。円と線は、何か所で交わるかな？'],
            [MANY, '辺の長さが2つ決まっているので、大きさは自由には変えられないよ'],
          ],
  );

/* ---------------- 言葉とわけ ---------------- */

const facts = (x: readonly Six[]): string => x.map((s) => `$${s.m}$`).join('、');
/** 6つの「等しい」のうち、辺・角の数を聞く */
const askCount = (J: Judge): Quiz[] => {
  const T: Record<string, string> = { sss: '辺が 3組', sas: '辺が 2組と、角が 1組', ssa: '辺が 2組と、角が 1組', asa: '辺が 1組と、角が 2組', aas: '辺が 1組と、角が 2組', aaa: '角が 3組' };
  const ok = T[J.c];
  return choose('等しいとわかっているのは、どれ？', ok, ['辺が 2組と、角が 1組', '辺が 1組と、角が 2組', '辺が 3組', '角が 3組'].filter((t) => t !== ok).map((t): [string, string] => [t, '図の印を数えよう。辺の印は「‖」、角の印は弧だよ']));
};
/** 「間の角」「両はしの角」の場所を聞く */
function askPlace(J: Judge, x: readonly Six[]): Quiz[] {
  if (J.c === 'sss' || J.c === 'aaa') return askCount(J);
  if (J.c === 'sas' || J.c === 'ssa') {
    const [p, q] = x.filter((s) => s.side).map((s) => s.a),
      g = NA[J.V];
    const yes = `$${p}$ と $${q}$ の間にある`,
      no = `$${p}$ と $${q}$ の間にはない`;
    const [up, dn] = [NA[J.U], g];
    return J.c === 'sas'
      ? choose(`$∠${g}$ は、2つの辺 $${p}$、$${q}$ の間にある？`, yes, [
          [no, `$${p}$ と $${q}$ は、どの頂点で出会うかな？`],
          ['図を見ただけでは、分からない', '頂点の名前を見れば分かるよ。両方の辺に出てくる文字は、どれかな？'],
        ])
      : choose(`$∠${g}$ は、2つの辺 $${p}$、$${q}$ の間にある？`, no, [
          [yes, `$${p}$ と $${q}$ が出会うのは、点 $${up}$。$∠${dn}$ は、そこにあるかな？`],
          ['図を見ただけでは、分からない', '頂点の名前を見れば分かるよ。両方の辺に出てくる文字は、どれかな？'],
        ]);
  }
  const s = SA[sideNo(J.V, J.U)],
    [g1, g2] = x.filter((y) => !y.side).map((y) => NA[y.i]);
  const both = `どちらも、$${s}$ の両はしにある`,
    one = `片方は、$${s}$ のはしにない`;
  return J.c === 'asa'
    ? choose(`$∠${g1}$ と $∠${g2}$ は、辺 $${s}$ のどこにある？`, both, [
        [one, `辺 $${s}$ のはしは、点 $${s[0]}$ と点 $${s[1]}$ だよ`],
        [`どちらも、$${s}$ のはしにない`, `辺 $${s}$ のはしは、点 $${s[0]}$ と点 $${s[1]}$ だよ`],
      ])
    : choose(`$∠${g1}$ と $∠${g2}$ は、辺 $${s}$ のどこにある？`, one, [
        [both, `辺 $${s}$ のはしは、点 $${s[0]}$ と点 $${s[1]}$。$∠${NA[J.out]}$ は、そこにあるかな？`],
        [`どちらも、$${s}$ のはしにない`, `辺 $${s}$ のはしは、点 $${s[0]}$ と点 $${s[1]}$ だよ`],
      ]);
}
/** 条件の言葉をえらぶ問い */
export function askWords(J: Judge, q: string = '使える合同条件は、どれ？'): Quiz[] {
  const none = 'どれにも当てはまらない';
  const S = J.c === 'sss' ? 3 : J.c === 'sas' || J.c === 'ssa' ? 2 : J.c === 'aaa' ? 0 : 1;
  const cnt = `等しい辺は ${S}組だよ。言葉と合っているかな？`;
  const ok = J.cond ? COND[J.cond] : none;
  const ng: [string, string][] =
    J.c === 'ssa'
      ? [
          [COND.sas, `「その間の角」は、2つの辺にはさまれた角のこと。$∠${NA[J.V]}$ は、はさまれているかな？`],
          ['2組の辺と1組の角がそれぞれ等しい', '角の場所を言っていないね。そういう合同条件は無いよ'],
          [COND.asa, cnt],
        ]
      : J.c === 'aaa'
        ? [
            ['3組の角がそれぞれ等しい', '角だけだと、大きさのちがう三角形ができてしまうよ。そういう合同条件は無いよ'],
            [COND.asa, cnt],
            [COND.sss, cnt],
          ]
        : J.cond === 'sas'
          ? [
              ['2組の辺と1組の角がそれぞれ等しい', '角の **場所** まで言おう。「間の」角かどうかが大事だよ'],
              ['1組の辺とその間の角がそれぞれ等しい', '言葉がまざっているよ。「間」ができるのは、辺が2組のとき'],
              [COND.asa, cnt],
            ]
          : J.cond === 'asa'
            ? [
                ['1組の辺とその間の角がそれぞれ等しい', '言葉がまざっているよ。角は2つで、辺の **両はし** にあるね'],
                ['2組の角がそれぞれ等しい', '辺も使っているよ。角だけでは、大きさが決まらない'],
                [COND.sas, cnt],
              ]
            : [
                ['3組の角がそれぞれ等しい', '印がついているのは、辺かな、角かな？'],
                ['3つの辺がぜんぶ同じ長さ', 'それは、1つの三角形の3辺が等しいという意味になってしまう。「それぞれ」が大事だよ'],
                [COND.sas, cnt],
              ];
  return choose(q, ok, [...ng, ...(J.cond ? [[none, 'もう一度、印の数と場所を見よう。3つの条件の、どれかに当てはまるよ'] as [string, string]] : [])]);
}
const whyMark = (fig: Scene): Why => ({
  title: 'なぜ、同じ印をつけるの？',
  rule: '印を見れば、**どことどこが等しいか** が、式を読みなおさなくても分かるから。',
  blocks: [{ fig, note: '辺は「‖」の本数、角は弧の数が同じ所どうしが、等しい' }],
  warn: '印をつけてよいのは、等しいと **分かっている** 所だけ。等しそうに見える所には、つけない。',
});
function whyPlace(J: Judge, x: readonly Six[], fig: Scene, D: Duo, mk: readonly Mk[]): Why {
  if (J.c === 'sas' || J.c === 'ssa') {
    const [p, q] = x.filter((s) => s.side).map((s) => s.a);
    const U = J.c === 'sas' ? NA[J.V] : NA[J.U];
    const two = mk.filter((m) => m.six.side).map((m) => ({ ...m, hot: true }));
    const mid = SIX.find((s) => !s.side && s.i === (J.c === 'sas' ? J.V : J.U))!;
    return {
      title: '「間の角」って、どこの角？',
      rule: `**2つの辺が出会う頂点** の角。$${p}$ と $${q}$ の、どちらにも入っている文字は $${U}$ だから、間の角は $∠${U}$。`,
      blocks: [
        { fig: duoScene(D, '間の角の場所', [...two, { six: mid, n: J.c === 'sas' ? 1 : 2, pen: J.c === 'sas' ? 'c' : 'e', hot: true }]), note: J.c === 'sas' ? `$∠${U}$ が、2つの辺にはさまれている` : `間の角は、赤い $∠${U}$。わかっているのは $∠${NA[J.V]}$ なので、間の角ではない` },
      ],
      warn: '図の見た目ではなく、頂点の **文字** でたしかめると、まちがえない。',
    };
  }
  if (J.c === 'asa' || J.c === 'aas') {
    const s = SA[sideNo(J.V, J.U)];
    return {
      title: '「両端の角」って、どこの角？',
      rule: `**その辺の、はしとはし** にある角。辺 $${s}$ のはしは $${s[0]}$ と $${s[1]}$ だから、両端の角は $∠${s[0]}$ と $∠${s[1]}$。`,
      blocks: [{ fig, note: J.c === 'asa' ? `$∠${s[0]}$ も $∠${s[1]}$ も、辺 $${s}$ のはしにある` : `$∠${NA[J.out]}$ は、辺 $${s}$ の向かいにある。はしの角ではない` }],
      warn: '「両端」は「りょうたん」と読む。はしとはし、という意味。',
    };
  }
  return {
    title: 'なぜ、6つぜんぶ調べなくていいの？',
    rule: '三角形には、辺が3つ、角が3つある。でも、**うまくえらんだ3つ** が決まると、残りの3つも、ひとりでに決まる。',
    blocks: [{ fig, note: J.c === 'sss' ? '3つの辺が決まると、3つの角も決まる' : 'では、3つの角だけを決めたら、どうだろう？ 次で、かいて確かめよう' }],
    warn: '3つなら何でもよい、というわけではない。使える組み合わせは、決まっている。',
  };
}
function whyDraw(J: Judge, mk: readonly Mk[], ps: readonly P2[]): Why {
  if (J.c === 'ssa')
    return {
      title: 'なぜ「間にない角」では、だめなの？',
      rule: `角が間にないと、辺 $${nD(J).U}${nD(J).X}$ が、**ドアのように動ける**。止まる所が2か所あるので、形が1つに決まらない。`,
      blocks: [{ play: drawScenes(ps, J, mk).slice(1), note: '線と円が、2か所で交わる。どちらの三角形も、3つの印は同じ' }],
      warn: '2組の辺と1組の角が等しいときは、角が **間にあるか** を、かならず確かめよう。',
    };
  if (J.c === 'aaa')
    return {
      title: 'なぜ、3つの角では、だめなの？',
      rule: '角は「開きぐあい」だけを決める。**長さが1つも決まっていない** ので、大きくも小さくもかける。',
      blocks: [{ play: sizes(ps, mk), note: 'コピー機で大きくしたり小さくしたりしたのと同じ。形は同じでも、合同ではない' }],
      warn: '合同を言うには、辺が **少なくとも1組** いる。',
    };
  const { V, U, X } = nD(J);
  const rest = J.cond === 'sss' ? '3つの角' : J.cond === 'sas' ? `辺 $${X}${U}$ と、残りの2つの角` : '残りの2つの辺と、残りの角';
  return {
    title: 'なぜ、3つで決まるの？',
    rule: `この3つを決めると、点 $${X}$ の場所が **1か所** に決まる。だから、${rest}は、もう変えられない。`,
    blocks: [
      { play: drawScenes(ps, J, mk), note: 'だれがかいても、同じ三角形になる' },
      { text: `$△ABC$ も $△DEF$ も、この同じ3つをもっている。だから、2つは同じ形・同じ大きさになる。` },
    ],
    warn: J.cond === 'asa' ? `$${V}$ と $${U}$ の **両方** で角をとるから、線が1か所で交わる。` : J.cond === 'sas' ? '角が2つの辺の間にないときは、1つに決まらないことがある。' : '3つの **角** では、1つに決まらない。',
  };
}
const whyEach = (J: Judge, fig: Scene): Why => ({
  title: 'なぜ「それぞれ」と言うの？',
  rule: '「それぞれ」は、**対応するものどうし** が等しい、という意味。1つの三角形の中の辺が、みんな等しいという意味ではない。',
  blocks: [{ fig, note: '同じ印どうしを見くらべる。ちがう印どうしは、等しくなくてよい' }, ...(J.c === 'aas' ? [{ text: '残りの角を出したことで、「両端の角」がそろった。もとの3つのままでは、この条件の形になっていない。' }] : [])],
  warn: `「${COND[J.cond ?? 'sss']}」を、言葉をぬかさずに言えるようにしよう。`,
});

/* ---------------- cond：合同といえる？ ---------------- */

const cond: Part = {
  kind: {
    k: 'cond',
    name: '合同といえる？',
    group: G_COND,
    sub: '等しいもの3つから見分ける',
    form: '△ABC と △DEF で、\n{a}\n{b}\n{c}\nこの2つは、合同といえる？\n（右の三角形は {d}）',
    f: [],
    o: [0, 1, 2].map((i) => ({ name: `わかっていること${i + 1}`, items: [...SIX.slice(i), ...SIX.slice(0, i)].map(({ v, t }) => ({ v, t })) })).concat([TURNS]),
    ex: [vals('cond', [], ['ab', 'bc', 'bb', 'turn']), vals('cond', [], ['ab', 'bc', 'cc', 'flip']), vals('cond', [], ['bc', 'bb', 'cc', 'turn']), vals('cond', [], ['aa', 'bb', 'cc', 'same']), vals('cond', [], ['ab', 'aa', 'cc', 'flip'])],
    note: '辺と角を、好きに3つえらんでみよう',
    preview: (v) => {
      const { D, mk } = condOf(v);
      return duoScene(D, '△ABC と △DEF', mk);
    },
  },
  read(v) {
    v.f = [];
    return condJob(v);
  },
};
function condOf(v: Vals): { x: Six[]; J: Judge; ps: P2[]; D: Duo; mk: Mk[] } {
  const x = [0, 1, 2].map((i) => sixOf(v, i));
  if (new Set(x).size < 3) throw new UserError('同じものが2つ入っています。3つとも、ちがうものをえらんでください');
  const J = judge(x),
    ps = shapeFor(J);
  return { x, J, ps, D: duoOf(ps, rOpt(v, 3, TV) as Turn), mk: numbered(x) };
}
const BASE_ALT = '△ABC と △DEF';

function condJob(v: Vals): Job {
  const { x, J, ps, D, mk } = condOf(v);
  const ok = J.cond !== null;
  const { V, U, X } = nD(J);
  return {
    text: `${x.map((s) => s.t).join('、')} のとき、合同といえる？`,
    ask: { text: `$△ABC$ と $△DEF$ で、${facts(x)}。\nこの2つの三角形は、合同といえるか調べよう。` },
    start: '2つの三角形が、合同といえるか調べる',
    solve() {
      const b = steps();
      const hot = (f: (m: Mk) => boolean): Mk[] => mk.map((m) => ({ ...m, hot: f(m) }));
      b.start(x.map((s) => left(s.m)), { label: '問題を読む', goal: '2つの三角形が、合同といえるか調べる', desc: 'わかっているのは、この3つ。見た目は同じに見えるけれど、**理由** を言えるかな？', fig: duoScene(D, BASE_ALT) });
      markSteps(b, D, mk);
      placeSteps(b, D, J, x, mk);
      if (J.c === 'aas') restSteps(b, D, J, mk);
      const use = useOf(J, mk);
      b.group({
        label: 'かいて確かめる',
        goal: 'この3つだけで、三角形が1つに決まるか見る',
        desc: ok ? `この3つを決めると、三角形は **1通り** しかかけない` : J.c === 'aaa' ? '角が同じでも、**大きさのちがう** 三角形が、いくつもかける' : `同じ3つをもつ、**形のちがう三角形が2つ** かけてしまった`,
        quiz: askMany(J),
      });
      drawSteps(b, ps, J, use, whyDraw(J, use, ps));
      const three = duoScene(D, BASE_ALT, use.map((m) => ({ ...m, hot: true })));
      if (ok) {
        b.add([say(`**${COND[J.cond!]}**`)], {
          label: '合同条件を言う',
          goal: '使える合同条件を、言葉で言う',
          desc: J.cond === 'sss' ? '3組とも辺。この条件が使える' : J.cond === 'sas' ? `$∠${NA[J.V]}$ は、2つの辺の **間の角**。だから、この条件が使える` : `$∠${NA[J.V]}$ と $∠${NA[J.U]}$ は、辺 $${SA[sideNo(J.V, J.U)]}$ の **両はしの角**。だから、この条件が使える`,
          fig: three,
          quiz: askWords(J),
          why: whyEach(J, duoScene(D, BASE_ALT, use)),
        });
        congStep(b, D);
        const rest = SIX.filter((s) => !use.some((m) => m.six === s));
        return b.done({
          answer: `合同といえる（${COND[J.cond!]}）`,
          check: `使ったのは ${facts(use.map((m) => m.six))} の3つ。残りの ${facts(rest)} は、合同だから分かること。`,
          doneGoal: '合同だと、理由まで言えた！',
        });
      }
      b.add([say('3つの合同条件の、\n**どれにも当てはまらない**')], {
        label: '合同条件に当てはめる',
        goal: '使える合同条件があるか見る',
        desc: J.c === 'aaa' ? '合同条件には、どれも **辺** が入っている。角だけの条件は無い' : `$∠${NA[J.V]}$ は、2つの辺の間の角ではない。「2組の辺と **その間の** 角」にならない`,
        fig: duoScene(D, BASE_ALT, hot(() => true)),
        quiz: askWords(J),
        why: whyNone(J, D, mk),
      });
      clashSteps(b, D, J, mk);
      return b.done({
        answer: '合同とはいえない',
        check: J.c === 'aaa' ? '3つの角が等しくても、大きさのちがう三角形があった。1つでも例があれば「合同」とは言い切れない。' : `$${V}${U}$、$${U}${X}$、$∠${V}$ が同じでも、重ならない三角形があった。1つでも例があれば「合同」とは言い切れない。`,
        doneGoal: '合同といえないわけが、分かった！',
      });
    },
  };
}
/** 使う3つの印（aas では、はしにない角のかわりに、求めた角を使う） */
function useOf(J: Judge, mk: readonly Mk[]): Mk[] {
  if (J.c !== 'aas') return [...mk];
  return [...mk.filter((m) => m.six.side || m.six.i !== J.out), { six: SIX[3 + J.miss], n: 3, pen: 'd' }];
}
/** 図に印をつける（1つずつ） */
function markSteps(b: Builder, D: Duo, mk: readonly Mk[]): void {
  b.group({ label: '図に印をつける', goal: '分かっていることを、図で見えるようにする', desc: '等しい所に、同じ印をつけた。辺は「‖」の本数、角は弧の数で見分ける' });
  mk.forEach((m, i) =>
    b.step([left(`#c{${m.six.m}}`)], {
      label: `${i + 1}つめの印`,
      desc: m.six.side ? `辺 $${m.six.a}$ と辺 $${m.six.b}$ に、同じ印を ${m.n}本ずつつける` : `$${m.six.a}$ と $${m.six.b}$ に、弧を ${m.n}本ずつかく`,
      fig: duoScene(D, BASE_ALT, mk.slice(0, i + 1).map((y, j) => ({ ...y, hot: j === i }))),
      ...(i === mk.length - 1 ? { why: whyMark(duoScene(D, BASE_ALT, mk)) } : {}),
    }),
  );
}
/** 印の場所を見る */
function placeSteps(b: Builder, D: Duo, J: Judge, x: readonly Six[], mk: readonly Mk[]): void {
  const hot = (f: (m: Mk) => boolean): Scene => duoScene(D, BASE_ALT, mk.map((m) => ({ ...m, hot: f(m) })));
  const o = { label: '印の場所を見る', goal: '等しい辺と角が、どこにあるか確かめる' };
  if (J.c === 'sss' || J.c === 'aaa') {
    const fig = hot(() => true);
    b.add([say(J.c === 'sss' ? '等しいのは、**3組の辺**' : '等しいのは、**3組の角**。\n辺は、1つも分かっていない')], { ...o, desc: J.c === 'sss' ? '印がついているのは、3つとも辺。角は1つもついていない' : '印がついているのは、3つとも角。長さのことは、何も分かっていない', fig, quiz: askPlace(J, x), why: whyPlace(J, x, fig, D, mk) });
    return;
  }
  const two = J.c === 'sas' || J.c === 'ssa';
  const [p, q] = x.filter((s) => s.side === two).map((s) => s.a);
  const g = NA[J.V],
    s = SA[sideNo(J.V, J.U)];
  const say2 = J.c === 'sas' ? `$∠${g}$ は、$${p}$ と $${q}$ の **間の角**` : J.c === 'ssa' ? `$∠${g}$ は、$${p}$ と $${q}$ の **間の角ではない**` : J.c === 'asa' ? `$${p}$ と $${q}$ は、$${s}$ の **両はしの角**` : `$∠${NA[J.out]}$ は、$${s}$ の **はしにない**`;
  b.group({ ...o, desc: say2, quiz: askPlace(J, x) });
  b.step([say(two ? '等しいのは、**2組の辺** と **1組の角**' : '等しいのは、**1組の辺** と **2組の角**')], { label: '辺と角を数える', desc: '3つがそろったので、合同条件に当てはまるかもしれない。角の場所をたしかめよう', fig: hot((m) => m.six.side) });
  const fig = hot((m) => !m.six.side || J.c === 'sas');
  b.step([say(say2)], {
    label: '角の場所を見る',
    desc:
      J.c === 'sas'
        ? `$${p}$ と $${q}$ は、点 $${g}$ で出会う。$∠${g}$ は、ちょうどその間にある`
        : J.c === 'ssa'
          ? `$${p}$ と $${q}$ が出会うのは、点 $${NA[J.U]}$。$∠${g}$ は、そこから **はなれた所** にある`
          : J.c === 'asa'
            ? `辺 $${s}$ のはしは、点 $${s[0]}$ と点 $${s[1]}$。角の印は、ちょうどその2つにある`
            : `辺 $${s}$ のはしは、点 $${s[0]}$ と点 $${s[1]}$。$∠${NA[J.out]}$ は、向かいの角なので、このままでは使えない`,
    fig,
    why: whyPlace(J, x, fig, D, mk),
  });
}
/** aas：残りの角を出す */
function restSteps(b: Builder, D: Duo, J: Judge, mk: readonly Mk[]): void {
  const [m, o] = [J.miss, J.out],
    k = 3 - m - o;
  const [a, d] = [NA[m], ND[m]];
  const A2 = [Math.min(o, k), Math.max(o, k)].map((i) => NA[i]),
    D2 = [Math.min(o, k), Math.max(o, k)].map((i) => ND[i]);
  const found: Mk = { six: SIX[3 + m], n: 3, pen: 'd', hot: true };
  b.group({
    label: '残りの角を出す',
    goal: '辺の両はしの角を、そろえる',
    desc: `三角形の内角の和は $180°$。2つの角が等しいから、残りの $∠${a}$ と $∠${d}$ も等しい`,
    quiz: choose(`$∠${a}$ と $∠${d}$ は、等しいと言える？`, '言える（内角の和から）', [
      ['言えない（印がないから）', '三角形の3つの角の和は、いつも 180° だよ。2つが等しいとき、残りはどうなるかな？'],
      ['言える（図で同じに見えるから）', '図の見た目は、理由にならないよ。計算で言えないかな？'],
    ]),
  });
  b.step([left(`∠${a}=180°-(∠${A2[0]}+∠${A2[1]})`), left(`∠${d}=180°-(∠${D2[0]}+∠${D2[1]})`)], {
    label: '内角の和を使う',
    desc: `かっこの中は、どちらも等しい角どうし。だから、$180°$ からひいた残りも等しい`,
    fig: duoScene(D, BASE_ALT, mk.map((y) => ({ ...y, hot: !y.six.side }))),
  });
  b.step([left(`#d{∠${a}=∠${d}}`)], {
    label: '残りの角も等しい',
    desc: `これで、辺 $${SA[sideNo(J.V, J.U)]}$ の **両はしの角** が、どちらもそろった`,
    fig: duoScene(D, BASE_ALT, [...mk.map((y) => ({ ...y, hot: false })), found]),
    why: {
      title: 'なぜ、残りの角も等しいの？',
      rule: 'どんな三角形でも、内角の和は $180°$。2つの角が同じなら、$180°$ からひいた残りも同じ。',
      blocks: [{ lines: [left(`180°-70°-50°=60°`), left(`180°-70°-50°=60°`)], note: `たとえば、2つの角がどちらも $70°$ と $50°$ なら、残りは、どちらも $60°$` }],
      warn: '角が2つ等しいときは、残りの1つも等しい。このことは、証明でもよく使う。',
    },
  });
}
/** ≡ で書いて、重ねる */
function congStep(b: Builder, D: Duo): void {
  const A: Shape2 = { ps: D.a, nm: NA, pen: 'a', fill: 0.16, vp: ['a', 'b', 'c'] },
    B: Shape2 = { ps: D.b, nm: ND, pen: 'b', fill: 0.2, vp: ['a', 'b', 'c'] };
  b.add([left('△#a{A}#b{B}#c{C}≡△#a{D}#b{E}#c{F}')], {
    label: '≡ を使って書く',
    goal: '合同を、式で表す',
    desc: `重ねると、$A$ と $D$、$B$ と $E$、$C$ と $F$ が重なる。この順にそろえて書く`,
    fig: laid(D.h, '△DEF を △ABC に重ねたところ', A, B),
    tween: lay(D.h, '△DEF を △ABC に重ねていくところ', A, B),
    ms: 2200,
    quiz: choose('合同を表す式は、どれ？', '$△ABC≡△DEF$', [
      ['$△ABC≡△EFD$', '$A$ に重なるのは、どの頂点かな？ 等しい角や辺から考えよう'],
      ['$△ABC≡△DFE$', '$B$ に重なるのは、どの頂点かな？ 等しい角や辺から考えよう'],
      ['$△ABC=△DEF$', '「＝」は、面積が等しいという意味になるよ。ぴったり重なるときは「≡」'],
    ]),
  });
}
/** 合同といえない組：同じ印のまま、形を変えて、重ねてみる */
function clashSteps(b: Builder, D: Duo, J: Judge, mk: readonly Mk[]): void {
  const q = otherShape(D.b, J)!;
  const ray: El[] = J.c === 'ssa' ? [seg('ry', D.b[J.V], stretch(D.b[J.V], D.b[J.X], 16), { pen: 'g', dash: true, w: 1.6 })] : [];
  const { U, X } = nD(J);
  b.group({
    label: '重ねてみる',
    goal: '3つが等しいのに、重ならない例を見る',
    desc: '3つの印は同じなのに、重ならない。だから、合同とは **いえない**',
    quiz: choose('この3つが等しければ、かならず合同になる？', '合同にならないことがある', [
      ['かならず合同になる', 'さっき、同じ3つで、ちがう三角形がかけたね'],
      ['ぜったいに合同にならない', 'たまたま同じ形になることもある。「かならず」とは言えない、というのが答えだよ'],
    ]),
  });
  b.step([say(J.c === 'aaa' ? '角はそのままで、小さくする' : `$${U}${X}$ の長さはそのままで、動かす`)], {
    label: '印はそのままで動かす',
    desc: J.c === 'aaa' ? '$△DEF$ を小さくしても、3つの角の印は同じ' : `点 $${U}$ を中心に、辺 $${U}${X}$ を振ると、点 $${X}$ が、もう1か所で線の上にもどる`,
    fig: duoScene(D, '印は同じまま、△DEF の形を変えたところ', mk, { b: q, extra: ray }),
    tween: (t) => duoScene(D, '△DEF の形を変えていくところ', mk, { b: toOther(D.b, J, t), extra: ray }),
    ms: 2000,
  });
  /* 重ねる：同じ印の角（ssa は V、aaa は B）をそろえる */
  const at = J.c === 'aaa' ? 1 : J.V;
  const goal = J.c === 'aaa' ? D.a.map((p) => lerpP(D.a[at], p, 0.6)) : otherShape(D.a, J)!;
  const go = carryTo(q, goal);
  /** done：重ね終わったところ。重なった頂点は「C・F」、重ならなかった頂点は別々に名前を書く */
  const pic = (ps: readonly P2[], done: boolean): Scene => {
    const A: Shape2 = { ps: D.a, nm: NA, pen: 'a', fill: 0.16, vp: ['a', 'a', 'a'], bare: done },
      B: Shape2 = { ps, nm: ND, pen: 'b', fill: 0.2, vp: ['b', 'b', 'b'], bare: done, keep: D.h };
    const ga = centroid(D.a);
    const tags = !done
      ? []
      : [0, 1, 2].flatMap((i): El[] => {
          const p = D.a[i],
            q2 = ps[i],
            r = dirOf(ga, p) * RAD;
          if (dist(p, q2) < 1) {
            const x = Math.min(FW - 27, Math.max(27, p[0] + 26 * Math.cos(r)));
            return [txt(`n${i}`, p, `#a{${NA[i]}}・#b{${ND[i]}}`, { dx: x - p[0], dy: Math.sin(r) >= 0 ? -18 : 18, size: 15, enter: 'none' })];
          }
          /* 重ならない頂点：D は、△ABC の外がわに向けて書く */
          const n = perp(unit(sub(p, D.a[at])));
          const s = dot(n, sub(ga, q2)) > 0 ? -14 : 14;
          return [vtx(`n${i}`, p, NA[i], ga, { pen: 'a', size: 15, d: 15, enter: 'none' }), txt(`m${i}`, q2, ND[i], { dx: s * n[0], dy: -s * n[1], pen: 'b', size: 15, enter: 'none' })];
        });
    return sheet(D.h, '△DEF を △ABC に重ねても、ぴったりは重ならないところ', [...shapeEls('p', A), ...shapeEls('q', B), ...tags]);
  };
  b.step([say(`$${NA[at]}$ と $${ND[at]}$ をそろえても、**重ならない**`)], {
    label: '重ねてみる',
    desc: J.c === 'aaa' ? '角はぴったり合うのに、辺の長さが足りない' : `等しい3つを合わせても、$${SA[sideNo(J.V, J.X)]}$ と $${SD[sideNo(J.V, J.X)]}$ の長さがちがう`,
    fig: pic(goal, true),
    tween: (t) => (t > 0.985 ? pic(goal, true) : pic(go(ease(t)), false)),
    ms: 2000,
    why: {
      title: '1つの例だけで「いえない」と決めていいの？',
      rule: '「合同といえる」は、**どんなときも** 重なるということ。重ならない例が1つでもあれば、もう言えない。',
      blocks: [{ play: [duoScene(D, BASE_ALT, mk), duoScene(D, '印は同じまま、形を変えたところ', mk, { b: q }), pic(goal, true)], note: '3つの印は、ずっと同じ。それでも、形を変えられた' }],
      warn: 'たまたま合同なこともある。だから「合同ではない」ではなく「合同と **はいえない**」と答える。',
    },
  });
}
const stretch = (a: P2, b: P2, m: number): P2 => {
  const d = unit(sub(b, a));
  return [b[0] + d[0] * m, b[1] + d[1] * m];
};
function whyNone(J: Judge, D: Duo, mk: readonly Mk[]): Why {
  return {
    title: '合同条件は、なぜこの3つなの？',
    rule: '三角形が **かならず1つに決まる** 組み合わせだから。3つそろっていても、1つに決まらない組は、条件に入っていない。',
    blocks: [
      { lines: (['sss', 'sas', 'asa'] as const).map((c, i): Line => say(`${i + 1}．${COND[c]}`)), note: 'この3つは、そのまま言えるようにしておこう' },
      { fig: duoScene(D, BASE_ALT, mk), note: J.c === 'aaa' ? 'いまの印は、角だけ。どの条件にも、辺が入っている' : `いまの角の印は、間の角ではない` },
    ],
    warn: J.c === 'aaa' ? '「3組の角がそれぞれ等しい」という合同条件は無い。' : '「2組の辺と1組の角がそれぞれ等しい」という合同条件は無い。',
  };
}

/* ---------------- more：あと1つ、何があれば ---------------- */

const more: Part = {
  kind: {
    k: 'more',
    name: 'あと1つ、何があれば？',
    group: G_COND,
    sub: '2つ分かっているとき',
    form: '△ABC と △DEF で、\n{a}\n{b}\nあと1つ、何が分かれば、\n合同といえる？\n（右の三角形は {c}）',
    f: [],
    o: [0, 1].map((i) => ({ name: `わかっていること${i + 1}`, items: [...SIX.slice(i), ...SIX.slice(0, i)].map(({ v, t }) => ({ v, t })) })).concat([TURNS]),
    ex: [vals('more', [], ['ab', 'bc', 'turn']), vals('more', [], ['bc', 'bb', 'flip']), vals('more', [], ['aa', 'bb', 'turn']), vals('more', [], ['bc', 'aa', 'turn'])],
    note: '答えは、1つとはかぎらない',
    preview: (v) => {
      const M = moreOf(v);
      return duoScene(M.D, BASE_ALT, M.mk);
    },
  },
  read(v) {
    v.f = [];
    return moreJob(v);
  },
};
function moreOf(v: Vals): { x: Six[]; mk: Mk[]; D: Duo; ps: P2[]; cand: { six: Six; J: Judge }[]; bad: { six: Six; J: Judge } } {
  const x = [0, 1].map((i) => sixOf(v, i));
  if (x[0] === x[1]) throw new UserError('同じものが2つ入っています。ちがうものをえらんでください');
  const cand = SIX.filter((s) => !x.includes(s)).map((six) => ({ six, J: judge([...x, six]) }));
  const bad = cand.find((c) => !c.J.cond)!;
  const ps = shapeFor(bad.J);
  return { x, mk: numbered(x), D: duoOf(ps, rOpt(v, 2, TV) as Turn), ps, cand, bad };
}
/** 加えたものの印：数は、前からの続き */
const nextMk = (mk: readonly Mk[], six: Six): Mk => ({ six, n: mk.filter((m) => m.six.side === six.side).length + 1, pen: 'd', hot: true });
function moreJob(v: Vals): Job {
  const { x, mk, D, ps, cand, bad } = moreOf(v);
  const good = cand.filter((c) => c.J.cond),
    ng = cand.filter((c) => !c.J.cond);
  const one = good.length === 2 ? 'どちらか1つ' : 'どれか1つ';
  const word = (J: Judge): string => (J.cond ? COND[J.cond].replace('がそれぞれ等しい', '') : J.c === 'aaa' ? '角ばかりになる' : '間の角でない');
  return {
    text: `${x.map((s) => s.t).join('、')} のとき、あと1つ何があれば合同？`,
    ask: { text: `$△ABC$ と $△DEF$ で、${facts(x)} が分かっている。\n合同といえるには、あと1つ、何が分かればよい？ ぜんぶ答えよう。` },
    start: 'あと1つ、何が分かればよいか調べる',
    solve() {
      const b = steps();
      b.start(x.map((s) => left(s.m)), { label: '問題を読む', goal: 'あと1つ、何が分かればよいか調べる', desc: '合同条件には、**3つ** いる。いまは2つなので、あと1つ足りない', fig: duoScene(D, BASE_ALT) });
      markSteps(b, D, mk);
      b.group({
        label: '残りの4つを調べる',
        goal: '1つずつ加えて、合同条件になるか見る',
        desc: `$○$ は、加えると合同条件に当てはまるもの。$"×"$ は、当てはまらないもの`,
        quiz: choose(
          'これを加えても、合同とは **いえない** ものは、どれ？',
          `$${bad.six.m}$`,
          good.map((c): [string, string] => [`$${c.six.m}$`, c.J.c === 'aas' ? '残りの角も等しくなることを使うと、合同条件に当てはまるよ' : `それを加えると、「${COND[c.J.cond!].replace('がそれぞれ等しい', '')}」がそろうよ`]),
        ),
      });
      const lines: Line[] = [];
      cand.forEach((c, i) => {
        const yes = !!c.J.cond;
        lines.push(left(`${c.six.m} …#${yes ? 'c' : 'e'}{"${yes ? '○' : '×'}　${word(c.J)}"}`));
        const J = c.J;
        b.step([...lines], {
          label: `${c.six.t.replace('＝', ' と ')} を加える`,
          desc: yes
            ? J.c === 'aas'
              ? `$${c.six.m}$ を加えると、残りの角も等しくなる。「${COND[J.cond!]}」が使える`
              : `$${c.six.m}$ を加えると、「${COND[J.cond!]}」に当てはまる`
            : J.c === 'aaa'
              ? '角が3つになるだけ。辺が1つも無いので、大きさが決まらない'
              : `$∠${NA[J.V]}$ は、2つの辺の間の角ではない。形のちがう三角形ができてしまう`,
          fig: duoScene(D, `${BASE_ALT}。${c.six.t} を加えたところ`, [...mk, nextMk(mk, c.six)]),
          ...(i === cand.length - 1
            ? {
                why: {
                  title: 'どうやって、もれなく見つけるの？',
                  rule: '等しくできるものは、辺3つと角3つの **6つだけ**。わかっている2つをのぞいた、残りの4つを、順に調べればよい。',
                  blocks: [{ lines: [...lines] }, { text: '「辺が1つも無い」か「間にない角」になるものは、合同条件に当てはまらない。' }],
                  warn: '角を加えるときは、**どこの角か** で答えが変わる。',
                },
              }
            : {}),
        });
      });
      /* だめなものを1つ、図で見る */
      const J = bad.J,
        all = [...mk, { ...nextMk(mk, bad.six), hot: false }];
      const q = otherShape(D.b, J)!;
      const ray: El[] = J.c === 'ssa' ? [seg('ry', D.b[J.V], stretch(D.b[J.V], D.b[J.X], 16), { pen: 'g', dash: true, w: 1.6 })] : [];
      const { U, X } = nD(J);
      b.add([say(`$${bad.six.m}$ を加えても、\n**形を変えられる**`)], {
        label: '図を動かしてみる',
        goal: 'だめなわけを、図で見る',
        desc: J.c === 'aaa' ? '3つの角の印は同じまま、小さくできた。だから、合同とはいえない' : `3つの印は同じまま、辺 $${U}${X}$ を動かせた。だから、合同とはいえない`,
        fig: duoScene(D, `印は同じまま、△DEF の形を変えたところ`, all, { b: q, extra: ray }),
        tween: (t) => duoScene(D, '△DEF の形を変えていくところ', all, { b: toOther(D.b, J, t), extra: ray }),
        ms: 2200,
        why: whyDraw(J, all, ps),
      });
      const g0 = good[0];
      b.add([say(`${good.map((c) => `$#c{${c.six.m}}$`).join('、')}\nの、**${one}**`)], {
        label: '答えをまとめる',
        goal: '当てはまるものを、ぜんぶ書く',
        desc: `$○$ がついたのは ${good.length}つ。このうちの${one}が分かれば、合同といえる`,
        fig: duoScene(D, `${BASE_ALT}。加えればよい所を紫にしたところ`, [...mk, ...good.map((c) => nextMk(mk, c.six))]),
        quiz: choose(`$${g0.six.m}$ を加えると、どの合同条件が使える？`, COND[g0.J.cond!], (['sas', 'asa', 'sss'] as const).map((c): [string, string] => [COND[c], '3つの印を見て、辺がいくつ、角がいくつ、どこにあるかを、たしかめよう'])),
      });
      return b.done({
        answer: `${good.map((c) => `$${c.six.m}$`).join('、')} の${one}`,
        check: `答えに入らないのは ${ng.map((c) => `$${c.six.m}$`).join('、')}。加えても、${J.c === 'aaa' ? '大きさが決まらない' : '間の角でないので、形が決まらない'}。`,
        doneGoal: '足りない1つを、ぜんぶ見つけた！',
      });
    },
  };
}

export const COND_PARTS: Part[] = [cond, more];
