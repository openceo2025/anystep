/* 作図と利用：円外の1点からの接線（mk）・∠APB が決まった大きさになる点（mka）・3点を通る円（mk3）・
 * 船の位置（ship）・撮影する位置（photo）・丸太の中心（log）。コンパスの線がのびるようすを、1手ずつ見せる。 */
import { circleCircle, dist, lineCircle } from '../../figure/geom.ts';
import { fitFn } from '../../figure/anglefig.ts';
import { arc, circ, dotp, poly, txt } from '../../figure/scene.ts';
import { dirOf, figOf, lerpP, mid, polar, segOf, wedge, type AngSpec, type El, type Geo, type LineSpec, type P2, type Scene } from './ring.ts';
import { G_USE, M, UserError, cm, dg, half, mx, niceAng, num, numField, qadd, rAng, rLen, rest, twice, tx, type Pen, type Rat, type Sub } from './base.ts';
import { choose, eq, rOpt, say, steps, until, vals, why, type Why } from './kitx.ts';
import { why45, whyDia, whyHalf, whyInOut, whyPerp, whySame } from './whys.ts';

/* ================= 作図の部品 ================= */

interface Pic {
  P: Record<string, P2>;
  /** 名前を出す点（いつも出す点） */
  on: string;
  lines?: LineSpec[];
  els?: El[];
  back?: El[];
  angs?: AngSpec[];
  alt: string;
  /** 名前を、この点からはなれる向きに置く */
  from?: Record<string, P2>;
  h?: number;
}
const H = 250;
function pic(p: Pic, prev?: Scene | null): Scene {
  const g: Geo = {
    h: p.h ?? H,
    O: [0, 0],
    R: 0,
    P: p.P,
    lines: p.lines ?? [],
    names: [...p.on].map((v) => ({ p: p.P[v], v, ...(p.from?.[v] ? { from: p.from[v] } : {}) })),
    o: false,
    bare: true,
    back: p.back,
    els: [...(p.els ?? []), ...[...p.on].map((v) => dotp(`p${v}`, p.P[v], { r: 3.2 }))],
    alt: p.alt,
  };
  return figOf(g, p.angs ?? [], {}, prev);
}
/** 円。k は、かけた割合 */
const ringEl = (id: string, c: P2, r: number, k: number, pen: Pen = 'k', w = 2): El => (k >= 1 ? circ(id, c, r, { pen, w }) : arc(id, c, r, 90, 90 + 360 * Math.max(0.01, k), { pen, w }));
/** 垂直二等分線の作図：両はしからの弧（2か所で交わる）と、直線 */
function bisEls(id: string, a: P2, b: P2, k: number, pen: Pen = 'g', q = 0.6): El[] {
  const r = dist(a, b) * q,
    X = circleCircle(a, r, b, r);
  if (X.length < 2) return [];
  return [a, b].flatMap((c, i) => X.map((p, j): El => arc(`${id}${i}${j}`, c, r, dirOf(c, p) - 11, dirOf(c, p) - 11 + 22 * Math.max(0.02, k), { pen, w: 1.8 })));
}
const bisLine = (id: string, a: P2, b: P2, k: number, o: Partial<LineSpec> = {}, q = 0.6): LineSpec => {
  const r = dist(a, b) * q,
    X = circleCircle(a, r, b, r),
    [s, t] = X.length > 1 ? X : [a, b];
  return { id, a: lerpP(s, t, -0.08), b: lerpP(s, t, -0.08 + 1.16 * Math.max(0.02, k)), pen: 'b', w: 2, ...o };
};
const whyBis = (): Why => {
  const a: P2 = [80, 100],
    b: P2 = [262, 100];
  const X = circleCircle(a, 124, b, 124);
  return why('なぜ、弧をかくとまん中が決まるの？', '同じ半径の弧の交点は、**両はしから同じきょり** にある。そういう点を2つ結ぶと、垂直二等分線になる。', [
    { fig: pic({ P: { A: a, B: b }, on: 'AB', lines: [{ id: 'ab', a, b }, bisLine('bl', a, b, 1)], els: bisEls('w', a, b, 1, 'b'), back: [poly('kite', [a, X[0], b, X[1]], { pen: 'b', fill: 0.12, line: true })], alt: '線分 AB の両はしから同じ半径の弧をかき、交点を結んだ図', h: 200 }) },
  ], 'コンパスの開きは、**両がわで同じ** にする。変えてしまうと、まん中からずれる。');
};

/* ================= 円外の1点からの接線 ================= */

const S3 = ['s0', 's1', 's2'] as const;
const three = (n = 3): { v: string; t: string }[] => S3.slice(0, n).map((v, i) => ({ v, t: `図${i + 1}` }));
interface MkP {
  z: number;
}
function mkGeo(z: number): { P: Record<string, P2>; r: number; m: number } {
  const [r, d, th] = [[60, 156, 4], [52, 168, -8], [68, 150, 10]][z];
  const O: P2 = [262, 125],
    Pp: P2 = [O[0] - d * Math.cos((th * Math.PI) / 180), O[1] - d * Math.sin((th * Math.PI) / 180)];
  const Mm = mid(O, Pp),
    X = circleCircle(O, r, Mm, d / 2).sort((a, b) => b[1] - a[1]);
  return { P: { O, P: Pp, M: Mm, A: X[0], B: X[1] }, r, m: d / 2 };
}
export const mk: Sub<MkP> = {
  kind: {
    k: 'mk',
    name: '円外の点からの接線',
    group: G_USE,
    sub: '直径と 90° を使う作図',
    form: '円 O の外の点 P から、円 O に接線をひく作図。\n（図は {a}）',
    f: [],
    o: [{ name: '図の形', items: three() }],
    ex: S3.map((s) => vals('mk', [], [s])),
    note: '接線は2本ひける。かき方が正しいわけも、いっしょに考える',
  },
  read: (v) => ({ z: Number(rOpt(v, 0, S3)[1]) }),
  fig: ({ z }) => {
    const g = mkGeo(z);
    return pic({ P: g.P, on: 'OP', els: [ringEl('ring', g.P.O, g.r, 1)], from: { P: g.P.O }, alt: '円 O と、円の外の点 P' });
  },
  text: ({ z }) => `円の外の点 P からの接線の作図（図${z + 1}）`,
  ask: () => ({ text: '円 $O$ と、円の外の点 $P$ がある。\n点 $P$ を通る、円 $O$ の **接線** を作図しよう。' }),
  start: () => '点 P を通る接線をひく',
  solve(p) {
    const b = steps(),
      g = mkGeo(p.z),
      { O, P, M: Mm, A, B } = g.P;
    const R0 = ringEl('ring', O, g.r, 1);
    const po: LineSpec = segOf(g.P, 'PO', { pen: 'b', w: 2.6 });
    const f0 = mk.fig(p) as Scene;
    b.start(say('接点を $A$ とすると、$∠PAO=#c{90°}$ になるはず'), { label: '問題の図', goal: '点 P を通る接線をひく', desc: '接線は、**接点を通る半径に垂直**。つまり、円の周の上で $∠PAO=90°$ になる点 $A$ をさがせばよい', fig: f0 });
    const f1 = pic({ P: g.P, on: 'OP', els: [R0], lines: [po], from: { P: O }, alt: '円 O と点 P。線分 PO をひいた図' }, f0);
    b.add(say('線分 $#b{PO}$ をひく'), {
      label: '直径にする線分',
      goal: '90° の角を作る方法を決める',
      desc: '$90°$ と言えば、**半円の弧に対する円周角**。$PO$ を **直径** とする円をかけば、その周の上の点では、いつも $90°$ になる',
      quiz: choose('$∠PAO=90°$ となる点 $A$ は、どんな円の上にある？', '$PO$ を直径とする円', [['$P$ を中心とし、$PO$ を半径とする円', 'その円の上の点では、$P$ からのきょりが等しいだけだよ'], ['円 $O$ と同じ大きさの円', '$90°$ の円周角ができるのは、どんなときだったかな？']]),
      why: whyDia(),
      fig: f1,
    });
    const f2 = (k: number): Scene => pic({ P: g.P, on: k >= 1 ? 'OPM' : 'OP', els: [R0, ...bisEls('bi', P, O, Math.min(1, k * 2), 'c')], lines: [{ ...po, ...(k >= 1 ? { w: 2 } : {}) }, ...(k > 0.5 ? [bisLine('bl', P, O, (k - 0.5) * 2, { pen: 'c', w: 1.8 })] : [])], from: { P: O }, alt: '線分 PO の垂直二等分線をひき、まん中の点を M とした図' }, k >= 1 ? f1 : null);
    b.add(say('$PO$ の **垂直二等分線** をひき、$PO$ との交点を $#c{M}$ とする'), { label: '中点を決める', goal: '円の中心にする、PO のまん中を見つける', desc: '$P$ と $O$ から、同じ半径の弧をかく。交点を結ぶと、まん中が決まる', quiz: choose('$PO$ を直径とする円の中心は、どうやって見つける？', '$PO$ の垂直二等分線をひく', [['ものさしで、まん中をはかる', '作図では、目もりは使わないよ。コンパスと定規だけで見つけよう'], ['$O$ から接線に垂線をひく', '接線は、まだひけていないね']]), why: whyBis(), fig: f2(1), tween: f2, ms: 1700 });
    const f3 = (k: number): Scene => pic({ P: g.P, on: k >= 1 ? 'OPMAB' : 'OPM', els: [R0, ringEl('r2', Mm, g.m, k, 'c', 2.4)], lines: [{ ...po, w: 2 }], from: { P: O, A: lerpP(Mm, O, 0.4), B: lerpP(Mm, O, 0.4) }, alt: '点 M を中心に、PO を直径とする円をかいた図。円 O との交点が A と B' }, k >= 1 ? f2(1) : null);
    b.add(say('$M$ を中心に、半径 $#c{MO}$ の円をかく。円 $O$ との交点が $A$、$B$'), { label: '円をかく', goal: '∠PAO＝90° になる点を見つける', desc: 'かいた円の上の点では、$∠PAO=90°$。**円 $O$ の上にもある** のは、2つの交点だけ', quiz: choose('接点は、どこになる？', '2つの円の交点', [['$PO$ と円 $O$ の交点', 'その点では、半径と線が一直線になって、垂直にならないよ'], ['かいた円の、いちばん上の点', '接点は、円 $O$ の周の上にもある点だよ']]), fig: f3(1), tween: f3, ms: 1700 });
    const tl = (k: number): LineSpec[] => (['A', 'B'] as const).map((q) => ({ id: `t${q}`, a: P, b: lerpP(P, g.P[q], 1.32 * Math.max(0.02, k)), pen: 'e', w: 3.2 }));
    const f4 = (k: number): Scene => pic({ P: g.P, on: 'OPAB', els: [R0, ringEl('r2', Mm, g.m, 1, 'g', 1.4)], lines: tl(k), from: { P: O, A: lerpP(Mm, O, 0.4), B: lerpP(Mm, O, 0.4) }, alt: '点 P から、円 O に接する2本の直線 PA、PB をひいた図' }, k >= 1 ? f3(1) : null);
    b.add(say('直線 $#e{PA}$、$#e{PB}$ をひく'), { label: '接線をひく', goal: '点 P と、2つの接点を結ぶ', desc: '交点は2つあるので、接線も **2本** ひける', quiz: choose('点 $P$ を通る接線は、何本ひける？', '2本', [['1本', '図を $PO$ で折ると、反対がわにも、同じ点があるよ'], ['何本でも', '接点になれるのは、2つの円の交点だけだよ']]), fig: f4(1), tween: f4, ms: 1300 });
    const f5 = pic({ P: g.P, on: 'OPAB', els: [R0, ringEl('r2', Mm, g.m, 1, 'g', 1.4)], lines: [...tl(1), segOf(g.P, 'OA', { pen: 'c', w: 2.4 }), segOf(g.P, 'OB', { pen: 'c', w: 2.4 }), { ...po, w: 1.8 }], angs: [{ id: 'a', w: wedge(P, A, O), right: true, pen: 'c', hot: true }, { id: 'b', w: wedge(P, B, O), right: true, pen: 'c', hot: true }], from: { P: O, A: lerpP(Mm, O, 0.4), B: lerpP(Mm, O, 0.4) }, alt: '角 PAO と角 PBO が直角になっている図' }, f4(1));
    b.add([eq('∠PAO', '∠PBO=#c{90°}'), say('→ $PA$、$PB$ は円 $O$ の **接線**')], { label: '正しいわけ', goal: 'この方法で、接線になるわけを言う', desc: '$PO$ は直径だから、半円の弧に対する円周角で $90°$。**半径 $OA$ に垂直** な直線なので、接線と言える', quiz: choose('$PA$ が接線だと言えるのは、なぜ？', '$∠PAO=90°$ で、半径に垂直だから', [['$PA=PB$ だから', '長さが等しいことは、接線だと分かったあとに言えることだよ'], ['図で、1点だけにさわって見えるから', '見た目ではなく、角の大きさで説明しよう']]), why: whyPerp(), fig: f5 });
    return b.done({ answer: '直線 $PA$、$PB$ が、点 $P$ を通る円 $O$ の接線', check: '接線の長さ $PA$ と $PB$ は等しくなる。コンパスで $PA$ の長さをとって $PB$ に合わせると、ぴったり合う。', doneGoal: '2本の接線がひけた！' });
  },
  make: (t) => vals('mk', [], [t.pick(S3)]),
};

/* ================= ∠APB が決まった大きさになる点 ================= */

const ANGS = ['a90', 'a45', 'a60', 'a30'] as const;
interface MkaP {
  a: 90 | 45 | 60 | 30;
  z: number;
}
function mkaGeo(p: MkaP): { P: Record<string, P2>; r: number; l: [P2, P2] } {
  const w = { 90: 160, 45: 124, 60: 142, 30: 90 }[p.a] / 2,
    r = p.a === 90 ? w : w / Math.sin((p.a * Math.PI) / 180);
  const up = p.a === 90 ? 0 : w / Math.tan((p.a * Math.PI) / 180);
  const cx = 171,
    O: P2 = [cx, 124],
    y = 124 - up;
  const A: P2 = [cx - w, y],
    B: P2 = [cx + w, y];
  const th = [0, 9, -12][p.z],
    Lm: P2 = [cx, O[1] + r * [0.62, 0.5, 0.42][p.z]];
  const L1 = polar(Lm, 150, th),
    L2 = polar(Lm, 150, 180 + th);
  const X = lineCircle(L1, L2, O, r).sort((s, t) => s[0] - t[0]);
  return { P: { A, B, O, P: X[0], Q: X[1], M: mid(A, B), C: [cx, y + w * Math.sqrt(3)] }, r, l: [L2, L1] };
}
export const mka: Sub<MkaP> = {
  kind: {
    k: 'mka',
    name: '角の大きさが決まった点',
    group: G_USE,
    sub: '円をかいて、∠APB の大きさをそろえる',
    form: '直線 l の上に、∠APB＝{a} となる点 P を\n作図する。（図は {b}）',
    f: [],
    o: [{ name: '∠APB の大きさ', items: [{ v: 'a90', t: '90°' }, { v: 'a45', t: '45°' }, { v: 'a60', t: '60°' }, { v: 'a30', t: '30°' }] }, { name: '図の形', items: three() }],
    ex: [vals('mka', [], ['a45', 's0']), vals('mka', [], ['a90', 's1']), vals('mka', [], ['a60', 's0']), vals('mka', [], ['a30', 's2'])],
    note: '直線 l は、線分 AB の上がわにある',
  },
  read: (v) => ({ a: Number(rOpt(v, 0, ANGS).slice(1)) as MkaP['a'], z: Number(rOpt(v, 1, S3)[1]) }),
  fig(p) {
    const g = mkaGeo(p);
    return pic({ P: g.P, on: 'AB', lines: [segOf(g.P, 'AB'), { id: 'l', a: g.l[0], b: g.l[1] }], els: [txt('ln', lerpP(g.l[0], g.l[1], 0.97), 'l', { dy: 11 })], from: { A: [171, g.P.A[1] + 30], B: [171, g.P.A[1] + 30] }, alt: '線分 AB と、その上がわを通る直線 l' });
  },
  text: (p) => `直線 l の上に ∠APB＝${p.a}° となる点 P の作図（図${p.z + 1}）`,
  ask: (p) => ({ text: `線分 $AB$ と、直線 $l$ がある。\n直線 $l$ の上に、$∠APB=${p.a}°$ となる点 $P$ を **作図** しよう。` }),
  start: (p) => `∠APB＝${p.a}° となる点 P をとる`,
  solve(p) {
    const b = steps(),
      g = mkaGeo(p),
      { A, B, O, C } = g.P,
      c = 2 * p.a;
    const from = { A: [171, A[1] + 30] as P2, B: [171, A[1] + 30] as P2, P: O, Q: O, C: O, O: [O[0] - 10, O[1] + 10] as P2, M: [O[0] - 10, O[1] + 12] as P2 };
    const L: LineSpec[] = [segOf(g.P, 'AB'), { id: 'l', a: g.l[0], b: g.l[1] }];
    const ln = txt('ln', lerpP(g.l[0], g.l[1], 0.97), 'l', { dy: 11 });
    let last = mka.fig(p) as Scene;
    const F = (on: string, o: { lines?: LineSpec[]; els?: El[]; angs?: AngSpec[]; back?: El[] }, alt: string): Scene => pic({ P: g.P, on, lines: [...L, ...(o.lines ?? [])], els: [ln, ...(o.els ?? [])], angs: o.angs, back: o.back, from, alt }, last);
    const put = (f: (k: number) => Scene): { fig: Scene; tween: (k: number) => Scene; ms: number } => {
      const r = { fig: f(1), tween: f, ms: 1700 };
      last = r.fig;
      return r;
    };
    b.start(say(`$∠APB=${p.a}°$ となる点は、1つの **円の上** にならぶ`), { label: '問題の図', goal: `∠APB＝${p.a}° となる点 P をとる`, desc: `同じ弧に対する円周角は等しい。だから、まず「円周角が $${p.a}°$ になる円」をかき、直線 $l$ との交点をとる`, fig: last });
    const cenQ = p.a === 90 ? choose('円周角が $90°$ になるのは、どんな弧？', '半円の弧', [['円周の $[1/4]$ の弧', '円周の $[1/4]$ なら、中心角が $90°$。円周角は、その半分になるよ'], ['どんな弧でもよい', '円周角の大きさは、弧の長さで決まるよ']]) : choose(`円周角を $${p.a}°$ にするには、中心角を何度にする？`, M(`${c}°`), [[M(`${p.a}°`), `中心角を $${p.a}°$ にすると、円周角はその半分になってしまうよ`], [M(dg(half(rest(rest(rAngQ(p.a)))))), '半分にするのは、中心角から円周角を出すとき。いまは逆だよ']]);
    b.add(eq('#c{∠AOB}', `2×${p.a}°=#c{${c}°}`), { label: '中心角を決める', goal: '円の中心 O が、どこにあればよいかを考える', desc: p.a === 90 ? '中心角は $180°$。つまり $AB$ が **直径** で、中心は $AB$ のまん中' : `中心角は、円周角の2倍。$∠AOB=${c}°$ となる点 $O$ を、中心にする`, quiz: cenQ, why: p.a === 90 ? whyDia() : whyHalf(c, 'in'), fig: last });
    let cen = O;
    const bis = (k: number, on: string, more: Partial<Parameters<typeof F>[1]> = {}): Scene => F(on, { ...more, els: [...bisEls('bi', A, B, Math.min(1, k * 2), 'c', 0.6), ...(more.els ?? [])], lines: [...(k > 0.5 ? [bisLine('bl', A, B, (k - 0.5) * 2, { pen: 'c', w: 1.8 }, 0.6)] : []), ...(more.lines ?? [])] }, '線分 AB の垂直二等分線をひいた図');
    if (p.a === 90) {
      cen = mid(A, B);
      b.add(say('$AB$ の **垂直二等分線** をひき、中点を $#c{O}$ とする'), { label: '中心を決める', goal: 'AB のまん中を見つける', desc: '$A$ と $B$ から同じ半径の弧をかき、交点を結ぶ', why: whyBis(), quiz: choose('$AB$ を直径とする円の中心は？', '$AB$ の中点', [['$A$', '$A$ を中心にすると、$AB$ は半径になるよ'], ['直線 $l$ の上の点', '中心から $A$ と $B$ までが、どちらも半径になる場所だよ']]), ...put((k) => bis(k, k >= 1 ? 'ABO' : 'AB')) });
    } else if (p.a === 45) {
      const m = mid(A, B),
        w = dist(A, m);
      b.add(say('$AB$ の **垂直二等分線** をひき、中点を $#c{M}$ とする'), { label: '垂直二等分線', goal: 'OA＝OB となる点を、ぜんぶさがす', desc: '中心 $O$ は、$A$ からも $B$ からも同じきょり。だから、**垂直二等分線の上** にある', why: whyBis(), quiz: choose('$OA=OB$ となる点は、どこにならぶ？', '$AB$ の垂直二等分線の上', [['直線 $l$ の上', '直線 $l$ は、点 $P$ がある所だよ'], ['$A$ を中心とする円の上', 'それでは、$B$ からのきょりが、ばらばらになるよ']]), ...put((k) => bis(k, k >= 1 ? 'ABM' : 'AB')) });
      b.add(say('その上に、$#d{MO=MA}$ となる点 $#c{O}$ をとる'), { label: '中心を決める', goal: '∠AOB＝90° になる点 O をとる', desc: '$MO=MA$ なら、$△OAM$ は直角二等辺三角形で $∠AOM=45°$。右がわも同じなので、$∠AOB=90°$', quiz: choose('$∠AOB=90°$ にするには、$MO$ をどの長さにする？', '$MA$ と同じ', [['$AB$ と同じ', 'それでは高すぎて、$∠AOB$ が $90°$ より小さくなるよ'], ['$MA$ の半分', 'それでは低すぎて、$∠AOB$ が $90°$ より大きくなるよ']]), why: why45(), ...put((k) => F(k >= 1 ? 'ABMO' : 'ABM', { lines: [bisLine('bl', A, B, 1, { pen: 'g', w: 1.4 }), ...(k >= 1 ? [segOf({ A, O }, 'OA', { pen: 'd' }), segOf({ B, O }, 'OB', { pen: 'd' })] : []), { id: 'MA', a: m, b: A, pen: 'd', w: 3.4, tick: 1 }, ...(k >= 1 ? [{ id: 'MO', a: m, b: O, pen: 'd' as Pen, w: 3.4, tick: 1 }] : [])], els: [arc('q', m, w, 180 - 118 * Math.max(0.02, k), 180, { pen: 'd', w: 2 })], angs: k >= 1 ? [{ id: 'aob', w: wedge(A, O, B), right: true, pen: 'c' }] : [] }, 'M を中心に、半径 MA の弧をかいて、点 O をとった図')) });
    } else {
      const eqTri = (k: number): El[] => [arc('ea', A, dist(A, B), 60 - 14, 60 - 14 + 28 * Math.max(0.02, k), { pen: 'c', w: 2 }), arc('eb', B, dist(A, B), 120 - 14, 120 - 14 + 28 * Math.max(0.02, k), { pen: 'c', w: 2 })];
      const top = p.a === 30 ? 'O' : 'C';
      const S = { A, B, [top]: C };
      const tri = (pen: Pen): LineSpec[] => [segOf(S, `A${top}`, { pen, w: 2.2 }), segOf(S, `B${top}`, { pen, w: 2.2 })];
      if (p.a === 30) g.P.O = C;
      b.add(say(`$AB$ を1辺とする **正三角形** $#c{${top}AB}$ をかく`), { label: '60° を作る', goal: p.a === 30 ? '∠AOB＝60° になる点 O をとる' : '60° の角を1つ作る', desc: p.a === 30 ? '$A$ と $B$ から、半径 $AB$ の弧をかいて交わらせる。正三角形の角は $60°$ なので、この頂点が **中心 $O$**' : '$A$ と $B$ から、半径 $AB$ の弧をかいて交わらせる。正三角形の角は、どれも $60°$', quiz: choose('コンパスで $60°$ の角を作るには？', '正三角形をかく', [['直角を2等分する', '$90°$ の半分は、$45°$ だよ'], ['二等辺三角形をかく', '3つの辺が **ぜんぶ** 等しいときに、角が $60°$ になるよ']]), why: why('なぜ、正三角形なの？', '正三角形の3つの角は等しく、和は $180°$。だから、1つは $180°÷3=60°$。', [{ text: 'コンパスの開きを、$AB$ の長さのまま変えずに、$A$ と $B$ から弧をかけばよい。' }]), ...put((k) => F(k >= 1 ? `AB${top}` : 'AB', { els: eqTri(k), lines: k >= 1 ? tri('c') : [], angs: k >= 1 ? [{ id: 'sx', w: wedge(A, C, B), v: '60°', pen: 'c' }] : [] }, 'AB を1辺とする正三角形をかいた図')) });
      if (p.a === 60) b.add(say('$AB$ と $AC$ の **垂直二等分線** の交点を $#c{O}$ とする'), { label: '中心を決める', goal: '3点 A、B、C を通る円の中心を見つける', desc: '$OA=OB$ と $OA=OC$ の **両方** に合う点。この円の上では、$⌒{AB}$ に対する円周角が $∠ACB=60°$ になる', quiz: choose('3点 $A$、$B$、$C$ を通る円の中心は？', '垂直二等分線の交点', [['角の二等分線の交点', '（正三角形では同じ点になるけれど、）3つの頂点から **同じきょり** の点は、垂直二等分線で見つけるよ'], ['辺 $AB$ の中点', '$C$ からのきょりが、ちがってしまうよ']]), why: whyBis(), ...put((k) => F(k >= 1 ? 'ABCO' : 'ABC', { els: [...bisEls('bi', A, B, Math.min(1, k * 2), 'd'), ...bisEls('bj', A, C, Math.min(1, k * 2), 'd')], lines: [...tri('g'), ...(k > 0.5 ? [bisLine('bl', A, B, (k - 0.5) * 2, { pen: 'd', w: 1.8 }), bisLine('bm', A, C, (k - 0.5) * 2, { pen: 'd', w: 1.8 })] : [])] }, '正三角形 ABC の2つの辺の垂直二等分線が、点 O で交わる図')) });
      cen = p.a === 30 ? C : O;
    }
    const at = p.a === 90 ? { ...g.P, O: cen } : g.P;
    g.P.O = at.O;
    const wAOB: AngSpec[] = p.a === 90 ? [] : [{ id: 'aob', w: wedge(A, cen, B), ...(c === 90 ? { right: true } : { v: `${c}°` }), pen: 'c' }];
    const oab: LineSpec[] = p.a === 90 ? [] : [{ id: 'OA', a: cen, b: A, pen: 'c', w: 1.8 }, { id: 'OB', a: cen, b: B, pen: 'c', w: 1.8 }];
    b.add(say('$O$ を中心に、$A$、$B$ を通る **円** をかく'), { label: '円をかく', goal: `円周角が ${p.a}° になる点を、ぜんぶならべる`, desc: `この円の、$AB$ より上がわの周の上なら、どこでも $∠APB=${p.a}°$`, why: whySame(rAngQ(p.a)), ...put((k) => F('ABO', { lines: oab, angs: wAOB, els: [ringEl('cir', cen, g.r, k, 'b', 2.6)] }, '点 O を中心に、A と B を通る円をかいた図')) });
    const f1 = (hot: boolean): Scene => F('ABOPQ', { lines: [...oab.map((l) => ({ ...l, pen: 'g' as Pen, w: 1.4 })), segOf(g.P, 'PA', { pen: 'e', w: 2.8 }), segOf(g.P, 'PB', { pen: 'e', w: 2.8 }), segOf(g.P, 'QA', { pen: 'a', w: 1.8, dash: true }), segOf(g.P, 'QB', { pen: 'a', w: 1.8, dash: true })], els: [ringEl('cir', cen, g.r, 1, 'b')], angs: [{ id: 'apb', w: wedge(A, g.P.P, B), ...(p.a === 90 ? { right: true } : { v: `${p.a}°` }), pen: 'e', hot }, { id: 'aqb', w: wedge(A, g.P.Q, B), ...(p.a === 90 ? { right: true } : { v: `${p.a}°` }), pen: 'a' }] }, `円と直線 l の交点 P と Q。どちらの点でも、AB を見る角は ${p.a} 度`);
    b.add(say('円と直線 $l$ の **交点** が、求める点（$#e{P}$ と $#a{Q}$ の2つ）'), { label: '交点をとる', goal: '直線 l の上にもある点を決める', desc: `円の上なら $∠APB=${p.a}°$、直線 $l$ の上という条件にも合う。答えは **2つ** ある`, quiz: choose('求める点は、どこ？', '円と直線 $l$ の交点', [['円のいちばん上の点', '問題は「直線 $l$ の上に」だよ'], ['$O$ から直線 $l$ にひいた垂線との交点', 'その点は、円の上にあるかな？']]), why: whyInOut(true), fig: f1(true) });
    return b.done({ answer: `円と直線 $l$ の交点（$P$ と $Q$ の **2つ**）`, check: p.a === 90 ? '三角定規の直角を $P$ に当てると、2つの辺が $A$ と $B$ を通る。' : `中心角 $∠AOB=${c}°$ の半分で、$∠APB=${p.a}°$。円の中の点では $${p.a}°$ より大きく、外の点では小さくなる。`, doneGoal: '条件に合う点が決まった！' });
  },
  make: (t) => vals('mka', [], [t.pick(['a90', 'a45', 'a45', 'a60', 'a30']), t.pick(S3)]),
};
const rAngQ = (a: number): Rat => ({ n: a, d: 1 }) as Rat;

/* ================= 3点を通る円 ================= */

function mk3Geo(z: number): { P: Record<string, P2>; r: number } {
  const r = 82,
    O: P2 = [171, 125],
    a = [[118, 212, 330], [70, 196, 318], [150, 240, 20]][z];
  return { P: { O, A: polar(O, r, a[0]), B: polar(O, r, a[1]), C: polar(O, r, a[2]), P: polar(O, r, [40, 20, 80][z]) }, r };
}
export const mk3: Sub<MkP> = {
  kind: {
    k: 'mk3',
    name: '3点を通る円',
    group: G_USE,
    sub: '割れた皿の、もとの円をかく',
    form: '割れた皿の、ふちの一部が残っている。\nふちの上の3点 A、B、C から、\nもとの円を作図する。（図は {a}）',
    f: [],
    o: [{ name: '図の形', items: three() }],
    ex: S3.map((s) => vals('mk3', [], [s])),
  },
  read: (v) => ({ z: Number(rOpt(v, 0, S3)[1]) }),
  fig({ z }) {
    const g = mk3Geo(z);
    return pic({ P: g.P, on: 'ABC', els: [edge(g)], from: { A: g.P.O, B: g.P.O, C: g.P.O }, alt: '円の一部の弧と、その上の3点 A、B、C' });
  },
  text: ({ z }) => `3点 A、B、C を通る円の作図（図${z + 1}）`,
  ask: () => ({ text: 'まるい皿が割れて、ふちの一部だけが残っている。ふちの上に3点 $A$、$B$、$C$ をとって、\nもとの **円** を作図しよう。' }),
  start: () => 'もとの円の中心を見つける',
  solve({ z }) {
    const b = steps(),
      g = mk3Geo(z),
      { A, B, C, O } = g.P;
    let last = mk3.fig({ z }) as Scene;
    const from = { A: O, B: O, C: O, O: [O[0] - 12, O[1] - 12] as P2 };
    const F = (on: string, lines: LineSpec[], els: El[], alt: string): Scene => pic({ P: g.P, on, lines, els: [edge(g), ...els], from, alt }, last);
    const put = (f: (k: number) => Scene): { fig: Scene; tween: (k: number) => Scene; ms: number } => {
      const r = { fig: f(1), tween: f, ms: 1700 };
      last = r.fig;
      return r;
    };
    const ab = segOf(g.P, 'AB', { pen: 'a', w: 2.8 }),
      bc = segOf(g.P, 'BC', { pen: 'd', w: 2.8 });
    b.start(say('中心 $O$ は、$A$、$B$、$C$ から **同じきょり** にある'), { label: '問題の図', goal: 'もとの円の中心を見つける', desc: '中心が分かれば、コンパスで円がかける。$OA=OB=OC$ となる点をさがそう', fig: last });
    b.add(say('弦 $#a{AB}$ と弦 $#d{BC}$ をひく'), { label: '弦を2本ひく', goal: '垂直二等分線をひくための線を用意する', desc: '弦の両はしは、どちらも円の周の上。中心から同じきょりにある', fig: (last = F('ABC', [ab, bc], [], '弦 AB と弦 BC をひいた図')), quiz: choose('中心 $O$ から $A$ と $B$ までの長さは？', 'どちらも半径で、等しい', [['$A$ までのほうが長い', '円の周の上の点は、中心からのきょりが、どれも同じだよ'], ['このままでは分からない', '$A$ も $B$ も、円の周の上の点だね']]) });
    b.add(say('$#a{AB}$ の **垂直二等分線** をひく'), { label: '1本めの直線', goal: 'OA＝OB となる点を、ぜんぶさがす', desc: '$A$ と $B$ から同じきょりの点は、この直線の上にならぶ。中心も、**この上のどこか**', why: whyBis(), quiz: choose('$OA=OB$ となる点は、どこにならぶ？', '$AB$ の垂直二等分線の上', [['$AB$ の上', '$AB$ の上で同じきょりなのは、まん中の1点だけだよ'], ['$∠ABC$ の二等分線の上', 'それは、2つの **辺** から同じきょりの点だよ']]), ...put((k) => F('ABC', [ab, bc, ...(k > 0.5 ? [bisLine('b1', A, B, (k - 0.5) * 2, { pen: 'a', w: 1.8 })] : [])], bisEls('x', A, B, Math.min(1, k * 2), 'a', 0.6), '弦 AB の垂直二等分線をひいた図')) });
    const L1 = longBis('b1', A, B, O, 'a'),
      L2 = longBis('b2', B, C, O, 'd');
    b.add(say('$#d{BC}$ の **垂直二等分線** もひき、交点を $#e{O}$ とする'), { label: '2本めの直線', goal: 'OB＝OC にも合う点を決める', desc: '2本の交点は、$OA=OB$ と $OB=OC$ の **両方** に合う。だから、$OA=OB=OC$', quiz: choose('中心を1つに決めるには、あと何をすればよい？', '$BC$ の垂直二等分線もひく', [['$AB$ の上に、まん中の点をとる', 'その点から $C$ までのきょりは、同じかな？'], ['もうこれで決まっている', '直線の上には、点がたくさんあるよ']]), ...put((k) => F(k >= 1 ? 'ABCO' : 'ABC', [ab, bc, L1, ...(k > 0.5 ? [{ ...L2, b: lerpP(L2.a, L2.b, (k - 0.5) * 2) }] : [])], bisEls('y', B, C, Math.min(1, k * 2), 'd', 0.6), '2本の垂直二等分線の交点が O')) });
    b.add(say('$O$ を中心に、半径 $OA$ の **円** をかく'), { label: '円をかく', goal: 'もとの円を完成させる', desc: '$OA=OB=OC$ なので、$A$ を通る円は、$B$ も $C$ も通る', why: why('なぜ、3点を通る円は1つだけなの？', '2本の垂直二等分線の **交点は1つ**。中心が1つに決まるので、円も1つに決まる。', [{ text: '3点が **一直線** にならんでいるときだけは、2本の線が平行になって、円はかけない。' }], '2点だけでは、円はいくつもかける。3点めで1つに決まる。'), ...put((k) => F('ABCO', [segOf(g.P, 'OA', { pen: 'e', w: 2.4, tick: 1 }), segOf(g.P, 'OB', { pen: 'e', w: 2.4, tick: 1 }), segOf(g.P, 'OC', { pen: 'e', w: 2.4, tick: 1 })], [ringEl('cir', O, g.r, k, 'e', 2.6)], 'O を中心に、A、B、C を通る円をかいた図')) });
    return b.done({ answer: '2本の垂直二等分線の交点 $O$ が中心で、半径 $OA$ の円', check: 'もう1本、$CA$ の垂直二等分線をひいても、同じ点 $O$ を通る。残っているふちとも、ぴったり重なる。', doneGoal: 'もとの円がかけた！' });
  },
  make: (t) => vals('mk3', [], [t.pick(S3)]),
};
/** 残っているふち（A から C まで、B を通る弧） */
const edge = (g: { P: Record<string, P2>; r: number }): El => {
  const a0 = dirOf(g.P.O, g.P.A) - 12;
  let a1 = dirOf(g.P.O, g.P.C) + 12;
  while (a1 < a0) a1 += 360;
  return arc('edge', g.P.O, g.r, a0, a1, { w: 3 });
};
/** 弦の垂直二等分線を、中心の先まで */
const longBis = (id: string, a: P2, b: P2, O: P2, pen: Pen): LineSpec => {
  const m = mid(a, b);
  return { id, a: lerpP(m, O, -0.35), b: lerpP(m, O, 1.45), pen, w: 1.8 };
};

/* ================= 船の位置 ================= */

interface ShipP {
  a: Rat;
  b: Rat;
  z: number;
}
interface ShipG {
  P: Record<string, P2>;
  r1: number;
  r2: number;
}
function shipGeo(p: ShipP): ShipG | null {
  const [a, b] = [num(p.a), num(p.b)].map((v) => (v * Math.PI) / 180);
  const [u, v] = [[1, 1], [1, 0.75], [0.8, 1]][p.z];
  const A: P2 = [0, 0],
    B: P2 = [u, 0],
    C: P2 = [u + v, 0];
  const X: P2 = [u / 2, u / 2 / Math.tan(a)],
    Y: P2 = [u + v / 2, v / 2 / Math.tan(b)];
  const r1 = u / 2 / Math.sin(a),
    r2 = v / 2 / Math.sin(b);
  const S = circleCircle(X, r1, Y, r2).sort((s, t) => t[1] - s[1])[0];
  if (!S || S[1] < 0.18) return null;
  const f = fitFn([A, C, [X[0] - r1, X[1]], [X[0], X[1] + r1], [X[0], X[1] - r1], [Y[0] + r2, Y[1]], [Y[0], Y[1] + r2], [Y[0], Y[1] - r2]], { x0: 26, y0: 20, x1: 317, y1: 232 }, 120);
  const P = Object.fromEntries(Object.entries({ A, B, C, X, Y, S }).map(([k, q]) => [k, f(q)]));
  return { P, r1: dist(P.A, P.X), r2: dist(P.B, P.Y) };
}
const LAND = (g: ShipG): El[] => [poly('land', [[0, g.P.A[1]], [343, g.P.A[1]], [343, Math.max(0, g.P.A[1] - 26)], [0, Math.max(0, g.P.A[1] - 26)]], { pen: 'b', fill: 0.16, line: false })];
const SHIP = '小さいと船が遠く、大きいと岸に近づきすぎて、地図に入らないため';
export const ship: Sub<ShipP> = {
  kind: {
    k: 'ship',
    name: '船の位置を決める',
    group: G_USE,
    sub: '見こむ角2つから、円を2つかく',
    form: '海岸に、目印 A、B、C がならんでいる。\n船 S から見た角は、\n∠ASB＝{0}°、∠BSC＝{1}°。\n目印は {a}\n船の位置は？',
    f: [numField('∠ASB'), numField('∠BSC')],
    o: [{ name: '目印の間かく', items: [{ v: 's0', t: 'AB と BC が同じ' }, { v: 's1', t: 'AB のほうが長い' }, { v: 's2', t: 'BC のほうが長い' }] }],
    ex: [vals('ship', [40, 50], ['s0']), vals('ship', [35, 40], ['s1']), vals('ship', [50, 45], ['s2'])],
  },
  read(v) {
    const p = { a: rAng(v, 0, '∠ASB', 25, 70, SHIP), b: rAng(v, 1, '∠BSC', 25, 70, SHIP), z: Number(rOpt(v, 0, S3)[1]) };
    if (!shipGeo(p)) throw new UserError('2つの角の和が大きすぎて、船が陸にぶつかってしまいます。角を小さくしてください');
    return p;
  },
  fig(p) {
    const g = shipGeo(p)!;
    return pic({ P: g.P, on: 'ABC', lines: [segOf(g.P, 'AB'), segOf(g.P, 'BC')], back: LAND(g), from: up(g), alt: '海岸の線の上に、目印 A、B、C がならんでいる地図。上がわが海' });
  },
  text: (p) => `船の位置：∠ASB＝${tx(p.a)}°、∠BSC＝${tx(p.b)}°`,
  ask: (p) => ({ text: `海岸に、3つの目印 $A$、$B$、$C$ がならんでいる。海の上の船 $S$ から見ると、\n$∠ASB=${dg(p.a)}$、$∠BSC=${dg(p.b)}$ だった。船の位置を、地図の上に **作図** で決めよう。` }),
  start: () => '船 S の位置を決める',
  solve(p) {
    const b = steps(),
      g = shipGeo(p)!,
      { A, B, C, X, Y } = g.P;
    let last = ship.fig(p) as Scene;
    const base = [segOf(g.P, 'AB'), segOf(g.P, 'BC')];
    const F = (on: string, o: { lines?: LineSpec[]; els?: El[]; angs?: AngSpec[] }, alt: string): Scene => pic({ P: g.P, on, lines: [...base.filter((l) => !(o.lines ?? []).some((m) => m.id === l.id)), ...(o.lines ?? [])], els: o.els, angs: o.angs, back: LAND(g), from: up(g), alt }, last);
    const put = (f: (k: number) => Scene): { fig: Scene; tween: (k: number) => Scene; ms: number } => {
      const r = { fig: f(1), tween: f, ms: 1700 };
      last = r.fig;
      return r;
    };
    const tri = (o: 'X' | 'Y', s: string, t: string, pen: Pen, q: Rat): { lines: LineSpec[]; angs: AngSpec[] } => ({ lines: [{ id: `${o}${s}`, a: g.P[o], b: g.P[s], pen, w: 2, tick: o === 'X' ? 1 : 2 }, { id: `${o}${t}`, a: g.P[o], b: g.P[t], pen, w: 2, tick: o === 'X' ? 1 : 2 }], angs: [{ id: `c${o}`, w: wedge(g.P[s], g.P[o], g.P[t]), v: dg(twice(q)), pen }, { id: `b${o}`, w: wedge(g.P[o], g.P[s], g.P[t]), v: dg(half(rest(twice(q)))), pen }] });
    const bAng = (q: Rat): Rat => half(rest(twice(q)));
    b.start(say('同じ角で見える点は、1つの **円の上** にならぶ'), { label: '問題の図', goal: '船 S の位置を決める', desc: `$∠ASB=${dg(p.a)}$ と $∠BSC=${dg(p.b)}$ を、1つずつ使う。円を **自分でかき加える** のが、この問題のこつ`, fig: last });
    b.add(say(`$S$ は、$⌒{AB}$ に対する円周角が $#a{${dg(p.a)}}$ の円の上`), { label: '円の上にある', goal: '∠ASB が分かると、何が言えるかを考える', desc: `$∠ASB=${dg(p.a)}$ となる点 $S$ は、$A$、$B$ を通る1つの円の周の上にならぶ`, quiz: choose(`$∠ASB=${dg(p.a)}$ となる点 $S$ は、どこにならぶ？`, '$A$ と $B$ を通る円の周の上', [['$AB$ に平行な直線の上', '平行な線の上を動くと、角の大きさは変わってしまうよ'], ['1点だけに決まる', '同じ弧に対する円周角は、どこでも等しいんだったね']]), why: whySame(p.a), fig: (last = F('ABC', { lines: [segOf(g.P, 'AB', { pen: 'a', w: 4.4 })] }, '目印 A と B の間の線分に目をつける')) });
    const T1 = tri('X', 'A', 'B', 'a', p.a);
    b.add([eq('#a{"中心角"}', `2×${dg(p.a)}=${dg(twice(p.a))}`), eq('"底角"', `(180°-${dg(twice(p.a))})÷2=${dg(bAng(p.a))}`)], { label: '1つめの円の中心', goal: '円の中心が、どこにあるかを決める', desc: `中心角は円周角の2倍。中心と $A$、$B$ でできる二等辺三角形の **底角** は $${dg(bAng(p.a))}$ なので、分度器でかける`, quiz: choose('$⌒{AB}$ に対する **中心角** は？', M(dg(twice(p.a))), num(p.a) === 60 ? [['$60°$', '円周角と中心角は、同じ大きさではないよ'], ['$30°$', '中心角のほうが、円周角より大きいよ']] : [[M(dg(p.a)), '円周角と中心角は、同じ大きさではないよ'], [M(dg(half(p.a))), '中心角のほうが、円周角より大きいよ']]), why: whyHalf(num(twice(p.a)), 'in'), fig: (last = F('ABC', { ...T1, els: [dotp('pX', X, { pen: 'a', r: 3.6 })] }, '目印 A と B から、同じ底角でひいた線の交点が、1つめの円の中心')) });
    b.add(say('その点を中心に、$A$、$B$ を通る $#a{"円"}$ をかく'), { label: '1つめの円', goal: '船がいるかもしれない所を、ぜんぶかく', desc: '船 $S$ は、この円の周の上（海のほう）の **どこか**', ...put((k) => F('ABC', { ...T1, els: [dotp('pX', X, { pen: 'a', r: 3.6 }), ringEl('r1', X, g.r1, k, 'a', 2.6)] }, '目印 A と B を通る、1つめの円')) });
    const T2 = tri('Y', 'B', 'C', 'd', p.b);
    const r1 = ringEl('r1', X, g.r1, 1, 'a', 2);
    b.add([eq('#d{"中心角"}', `2×${dg(p.b)}=${dg(twice(p.b))}`), eq('"底角"', `(180°-${dg(twice(p.b))})÷2=${dg(bAng(p.b))}`)], { label: '2つめの円の中心', goal: '∠BSC も使って、しぼりこむ', desc: `$∠BSC=${dg(p.b)}$ でも、同じように中心を決める。底角は $${dg(bAng(p.b))}$`, quiz: choose('船の位置を1つに決めるには？', '$B$、$C$ を通る円も、同じようにかく', [['1つめの円の、いちばん上の点をとる', '円のどこにいるかは、まだ分からないよ。もう1つの角を使おう'], ['$B$ から海に垂線をひく', '船が $B$ の正面にいるとは、かぎらないよ']]), fig: (last = F('ABC', { ...T2, els: [r1, dotp('pY', Y, { pen: 'd', r: 3.6 })] }, '目印 B と C から、同じ底角でひいた線の交点が、2つめの円の中心')) });
    b.add(say('その点を中心に、$B$、$C$ を通る $#d{"円"}$ をかく'), { label: '2つめの円', goal: '∠BSC に合う所も、ぜんぶかく', desc: '船 $S$ は、2つの円の **両方** の周の上にいる', why: whySame(p.b), ...put((k) => F('ABC', { ...T2, els: [r1, dotp('pY', Y, { pen: 'd', r: 3.6 }), ringEl('r2', Y, g.r2, k, 'd', 2.6)] }, '目印 B と C を通る、2つめの円')) });
    b.add(say('2つの円の、$B$ ではないほうの **交点** が $#e{S}$'), { label: '交点をとる', goal: '両方の角に合う点を決める', desc: '交点は、$∠ASB$ と $∠BSC$ の **両方** に合う。もう1つの交点 $B$ は、海岸の上なのでちがう', quiz: choose('船の位置は、どこ？', '2つの円の交点（$B$ ではないほう）', [['2つの円の中心の、まん中', '船は、どちらの円の周の上にもいるはずだよ'], ['点 $B$', '$B$ は目印の場所。海の上ではないね']]), why: why('なぜ、交点が1つに決まるの？', '1つめの円の上なら $∠ASB$ が合い、2つめの円の上なら $∠BSC$ が合う。**両方に合う** のは交点だけ。', [{ text: '2つの円は2点で交わる。1つは目印 $B$ なので、残りの1つが船の位置。' }], '条件が2つあるときは、1つずつ図にかいて、重なる所をさがす。'), fig: (last = F('ABCS', { lines: [segOf(g.P, 'SA', { pen: 'e' }), segOf(g.P, 'SB', { pen: 'e' }), segOf(g.P, 'SC', { pen: 'e' })], els: [r1, ringEl('r2', Y, g.r2, 1, 'd', 2)], angs: [{ id: 'asb', w: wedge(A, g.P.S, B), v: dg(p.a), pen: 'a', hot: true }, { id: 'bsc', w: wedge(B, g.P.S, C), v: dg(p.b), pen: 'd', hot: true }] }, '2つの円の交点 S が、船の位置')) });
    return b.done({ answer: '2つの円の交点（$B$ ではないほう）が、船 $S$ の位置', check: `図の $S$ から目印を見ると、$∠ASB=${dg(p.a)}$、$∠BSC=${dg(p.b)}$。合わせて $∠ASC=${dg(qadd(p.a, p.b))}$ になっている。`, doneGoal: '船の位置が決まった！' });
  },
  make: (t) =>
    until(() => {
      const [a, b] = [niceAng(t, 30, 60), niceAng(t, 30, 60)],
        z = t.ri(0, 2);
      const g = a + b <= 110 ? shipGeo({ a: rAngQ(a), b: rAngQ(b), z }) : null;
      return g && dist(g.P.S, g.P.B) > 60 ? vals('ship', [a, b], [S3[z]]) : null;
    }),
};
/** 名前を、海岸の下がわ（船は上がわ）に置く */
const up = (g: ShipG): Record<string, P2> => ({ ...Object.fromEntries(['A', 'B', 'C'].map((k) => [k, [g.P[k][0], g.P[k][1] + 30] as P2])), S: g.P.B });

/* ================= 撮影する位置 ================= */

interface PhoP {
  q: Rat;
  w: 'par' | 'per';
}
function phoGeo(p: PhoP): { P: Record<string, P2>; r: number; l: [P2, P2] } {
  const a = (num(p.q) * Math.PI) / 180,
    r1 = 1 / Math.sin(a),
    h = 1 / Math.tan(a);
  const A: P2 = [-1, 0],
    B: P2 = [1, 0],
    O: P2 = [0, h];
  const y = h + r1 * 0.55,
    x = 0.45;
  const top = h + Math.sqrt(r1 * r1 - x * x);
  const L: [P2, P2] = p.w === 'par' ? [[-r1 * 1.18, y], [r1 * 1.18, y]] : [[x, 0.12], [x, h + r1 * 1.14]];
  const X: P2[] = p.w === 'par' ? lineCircle(L[0], L[1], O, r1).sort((s, t) => s[0] - t[0]) : [[x, top]];
  const f = fitFn([[-1, -0.35], [1, -0.35], L[0], L[1], [0, h + r1], [-r1, h], [r1, h], [0, h - r1]], { x0: 26, y0: 18, x1: 317, y1: 234 }, 90);
  const pts: Record<string, P2> = { A, B, O, P: X[0], ...(X[1] ? { Q: X[1] } : {}) };
  const P = Object.fromEntries(Object.entries(pts).map(([k, v]) => [k, f(v)]));
  return { P, r: dist(P.O, P.A), l: [f(L[0]), f(L[1])] };
}
export const photo: Sub<PhoP> = {
  kind: {
    k: 'photo',
    name: '写真をとる位置',
    group: G_USE,
    sub: '見こむ角がちょうどになる所',
    form: 'カメラに写る角の広さは {0}°。\n建物 AB がちょうど写る位置を、\n道の上で決める。\n道は {a}',
    f: [numField('写る角の広さ')],
    o: [{ name: '道の向き', items: [{ v: 'par', t: '建物に平行' }, { v: 'per', t: '建物に垂直' }] }],
    ex: [vals('photo', [50], ['par']), vals('photo', [60], ['per']), vals('photo', [45], ['par'])],
  },
  read: (v) => ({ w: rOpt(v, 0, ['par', 'per'] as const), q: rAng(v, 0, '写る角の広さ', 30, 80, '小さいと建物から遠く、大きいと近くなりすぎて、道の図に入らないため') }),
  fig(p) {
    const g = phoGeo(p);
    return pic({ P: g.P, on: 'AB', ...phoBase(g), from: phoFrom(g), alt: `上から見た図。建物 AB と、建物に${p.w === 'par' ? '平行' : '垂直'}な道` });
  },
  text: (p) => `写る角 ${tx(p.q)}° のカメラで、建物がちょうど写る位置（道は${p.w === 'par' ? '平行' : '垂直'}）`,
  ask: (p) => ({ text: `あるカメラに写る角の広さは $${dg(p.q)}$ である。上から見た図で、建物 $AB$ の左右のはしが、ちょうど写真に入るのは、\n道の上のどの位置からとったときか。**作図** で決めよう。` }),
  start: () => 'ちょうど写る位置を決める',
  solve(p) {
    const b = steps(),
      g = phoGeo(p),
      { A, B, O } = g.P,
      q = p.q,
      base = half(rest(twice(q)));
    const two = p.w === 'par';
    let last = photo.fig(p) as Scene;
    const B0 = phoBase(g);
    const F = (on: string, o: { lines?: LineSpec[]; els?: El[]; angs?: AngSpec[] }, alt: string): Scene => pic({ P: g.P, on, lines: [...B0.lines.filter((l) => !(o.lines ?? []).some((m) => m.id === l.id)), ...(o.lines ?? [])], els: [...B0.els, ...(o.els ?? [])], back: B0.back, angs: o.angs, from: phoFrom(g), alt }, last);
    b.start(say(`写真をとる位置を $P$ とすると、$∠APB=${dg(q)}$ ならばよい`), { label: '問題の図', goal: 'ちょうど写る位置を決める', desc: `$∠APB$ が $${dg(q)}$ より大きいと、建物がはみ出す。小さいと、左右があまる。**ちょうど $${dg(q)}$** になる所をさがそう`, fig: last });
    b.add(eq('#a{"中心角"}', `2×${dg(q)}=${dg(twice(q))}`), { label: '円を思いうかべる', goal: `∠APB＝${tx(q)}° となる点の場所を考える`, desc: `$∠APB=${dg(q)}$ となる点は、$A$、$B$ を通る **円の周の上** にならぶ。その円の中心角は、円周角の2倍`, quiz: choose(`$∠APB=${dg(q)}$ となる点 $P$ は、どこにならぶ？`, '$A$、$B$ を通る円の周の上', [['$AB$ に平行な直線の上', '平行に動くと、見える角の大きさは変わってしまうよ'], ['$A$ を中心とする円の周の上', 'それでは、$A$ からのきょりが同じなだけだよ']]), why: whySame(q), fig: (last = F('AB', { lines: [segOf(g.P, 'AB', { pen: 'a', w: 5 })] }, '建物 AB に目をつける')) });
    const tri: { lines: LineSpec[]; angs: AngSpec[] } = { lines: [segOf(g.P, 'OA', { pen: 'c', w: 2.2, tick: 1 }), segOf(g.P, 'OB', { pen: 'c', w: 2.2, tick: 1 })], angs: [{ id: 'o', w: wedge(A, O, B), ...(num(q) === 45 ? { right: true } : { v: dg(twice(q)) }), pen: 'c' }] };
    b.add(eq('"底角"', `(180°-${dg(twice(q))})÷2=#c{${dg(base)}}`), { label: '中心を決める', goal: '円の中心 O の場所を決める', desc: `$OA=OB$（半径）の二等辺三角形。底角が $${dg(base)}$ になるように、分度器で $A$ と $B$ から線をひくと、**交点が中心 $O$**`, quiz: choose('$∠OAB$ の大きさを求める式は？', M(`(180°-${dg(twice(q))})÷2`), [[M(`180°-${dg(twice(q))}`), 'それは、2つの底角の **和** だよ'], [M(`(180°-${dg(q)})÷2`), `$∠AOB$ は、円周角 $${dg(q)}$ の2倍だったね`]]), why: whyHalf(num(twice(q)), 'in'), fig: (last = F('ABO', { ...tri, angs: [...tri.angs, { id: 'oa', w: wedge(O, A, B), v: dg(base), pen: 'c' }] }, '底角をはかって、円の中心 O を決めた図')) });
    const cr = (k: number): Scene => F('ABO', { ...tri, els: [ringEl('cir', O, g.r, k, 'b', 2.6)] }, 'O を中心に、A と B を通る円をかいた図');
    b.add(say('$O$ を中心に、$A$、$B$ を通る $#b{"円"}$ をかく'), { label: '円をかく', goal: `${tx(q)}° に見える所を、ぜんぶならべる`, desc: 'この円の周の上なら、どこからとっても、建物がちょうど写る', why: whyInOut(true), fig: cr(1), tween: cr, ms: 1700 });
    last = cr(1);
    const on = two ? 'ABPQ' : 'ABP';
    b.add(say(two ? '円と道の **交点** $#e{P}$、$#a{Q}$ が、とる位置' : '円と道の **交点** $#e{P}$ が、とる位置'), { label: '道との交点', goal: '道の上にある点を決める', desc: two ? '交点は2つ。どちらの位置からでも、ちょうど写る' : `道の上で、$∠APB$ が $${dg(q)}$ になるのは、この1か所だけ`, quiz: choose('写真をとる位置は？', '円と道の交点', [['中心 $O$', `$O$ から見える角は、$${dg(twice(q))}$ だよ`], [two ? '道のまん中' : '道の、いちばん建物に近い所', '近すぎると、建物がはみ出してしまうよ']]), fig: F(on, { lines: [segOf(g.P, 'PA', { pen: 'e', w: 2.8 }), segOf(g.P, 'PB', { pen: 'e', w: 2.8 }), ...(two ? [segOf(g.P, 'QA', { pen: 'a', dash: true, w: 1.8 }), segOf(g.P, 'QB', { pen: 'a', dash: true, w: 1.8 })] : [])], els: [ringEl('cir', O, g.r, 1, 'b')], angs: [{ id: 'p', w: wedge(A, g.P.P, B), v: dg(q), pen: 'e', hot: true }, ...(two ? [{ id: 'q', w: wedge(A, g.P.Q, B), v: dg(q), pen: 'a' as Pen }] : [])] }, '円と道の交点からは、建物がちょうど写る') });
    return b.done({ answer: two ? '円と道の交点（$P$ と $Q$ の **2か所**）' : '円と道の交点 $P$（**1か所**）', check: `円の内側に入ると、見える角は $${dg(q)}$ より大きくなって、建物がはみ出す。外側に出ると小さくなって、左右があまる。`, doneGoal: 'とる位置が決まった！' });
  },
  make: (t) => vals('photo', [niceAng(t, 40, 70)], [t.pick(['par', 'per'])]),
};
const phoFrom = (g: { P: Record<string, P2> }): Record<string, P2> => ({ A: [g.P.A[0] + 14, g.P.A[1] + 20], B: [g.P.B[0] - 14, g.P.B[1] + 20], P: g.P.O, Q: g.P.O, O: [g.P.O[0], g.P.O[1] - 20] });
const phoBase = (g: { P: Record<string, P2>; l: [P2, P2] }): { lines: LineSpec[]; els: El[]; back: El[] } => {
  const { A, B } = g.P,
    d = Math.max(10, dist(A, B) * 0.16);
  const par = Math.abs(g.l[0][1] - g.l[1][1]) < 1;
  return {
    lines: [segOf(g.P, 'AB', { w: 3 }), { id: 'road', a: g.l[0], b: g.l[1], pen: 'g', w: 5 }],
    els: [txt('rd', par ? lerpP(g.l[0], g.l[1], 0.5) : lerpP(g.l[0], g.l[1], 0.97), '"道"', { size: 13, pen: 'g', ...(par ? { dy: 12 } : { dx: 14 }) })],
    back: [poly('bld', [A, B, [B[0], B[1] - d], [A[0], A[1] - d]], { pen: 'a', fill: 0.24 })],
  };
};

/* ================= 丸太の中心 ================= */

interface LogP {
  d: Rat;
  w: 'd' | 'r';
}
const LG = { O: [171, 125] as P2, r: 92 };
function logGeo(): Record<string, P2> {
  const p = (a: number): P2 => polar(LG.O, LG.r, a);
  return { O: LG.O, P: p(100), A: p(205), B: p(25), Q: p(350), C: p(130), D: p(310) };
}
/** 直角の定規（かど c、2つの辺が a と b のほうへのびる） */
const ruler = (id: string, c: P2, a: P2, b: P2): El[] => {
  const A2 = lerpP(c, a, 1.13),
    B2 = lerpP(c, b, 1.13),
    da = dist(c, a),
    db = dist(c, b),
    w = 15;
  const ua: P2 = [(a[0] - c[0]) / da, (a[1] - c[1]) / da],
    ub: P2 = [(b[0] - c[0]) / db, (b[1] - c[1]) / db];
  const o: P2 = [c[0] - (ua[0] + ub[0]) * w, c[1] - (ua[1] + ub[1]) * w];
  return [poly(id, [c, A2, [A2[0] - ub[0] * w, A2[1] - ub[1] * w], o, [B2[0] - ua[0] * w, B2[1] - ua[1] * w], B2], { pen: 'd', fill: 0.22, line: true })];
};
export const log: Sub<LogP> = {
  kind: {
    k: 'log',
    name: '丸太の中心と直径',
    group: G_USE,
    sub: '直角の定規だけで、中心を見つける',
    form: '丸太の切り口に、直角の定規をあてる。\nかど P をふちに合わせると、\n2つの辺が、ふちと A、B で交わる。\nAB＝{0} cm のとき、\n{a} は？',
    f: [numField('AB の長さ')],
    o: [{ name: '求めるもの', items: [{ v: 'd', t: '丸太の直径と、中心の位置' }, { v: 'r', t: '丸太の半径と、中心の位置' }] }],
    ex: [vals('log', [24], ['d']), vals('log', [30], ['r']), vals('log', [18], ['r'])],
  },
  read: (v) => ({ d: rLen(v, 0, 'AB の長さ', 300), w: rOpt(v, 0, ['d', 'r'] as const) }),
  fig: (p, blank) => logFig(p, { ru: 1, blank }),
  text: (p) => `直角の定規と丸太：AB＝${tx(p.d)}cm のときの${p.w === 'd' ? '直径' : '半径'}と中心`,
  ask: (p) => ({ text: `丸太の切り口（円）に、**直角の定規** をあてた。かど $P$ をふちに合わせると、定規の2つの辺が、ふちと点 $A$、$B$ で交わり、\n$AB=${cm(p.d)}$ だった。丸太の **${p.w === 'd' ? '直径' : '半径'}** と、中心の位置を求めよう。` }),
  start: (p) => `丸太の${p.w === 'd' ? '直径' : '半径'}と、中心を求める`,
  solve(p) {
    const b = steps(),
      goal = log.start(p);
    let last = logFig(p, { ru: 1 });
    const up2 = (st: Parameters<typeof logFig>[1]): { fig: Scene } => ({ fig: (last = logFig(p, st, last)) });
    b.start(eq('∠APB', '#d{90°}'), { label: '問題の図', goal, desc: '定規のかどは直角。$P$ は円の周の上にあるので、$∠APB$ は **円周角**', fig: last });
    b.add(eq('#c{"中心角"}', '2×90°=#c{180°}'), { label: '中心角を考える', goal: '弧 AB が、どんな弧かを調べる', desc: '円周角が $90°$ なら、中心角は $180°$。つまり $⌒{AB}$ は **半円**', quiz: choose('円周角が $90°$ のとき、その弧の中心角は？', '$180°$', [['$90°$', '中心角は、円周角と同じ大きさではないよ'], ['$45°$', '中心角のほうが、円周角より大きいよ']]), why: whyDia(), ...up2({ ru: 1, arc: true }) });
    b.add(eq('#b{AB}', `"直径"=${cm(p.d)}`), { label: 'AB は直径', goal: '丸太の直径を求める', desc: '半円の両はしを結ぶ線分は、**直径**。だから、$AB$ は中心を通る', quiz: choose('線分 $AB$ は、円の何になる？', '直径', [['半径', '両はしが、どちらも円の周の上にあるよ'], ['直径より短い弦', '円周角が $90°$ になる弧は、半円だけだよ']]), why: why('なぜ、直径だと言えるの？', '円周角が $90°$ なら中心角は $180°$。$A$、$O$、$B$ が **一直線** にならぶので、$AB$ は中心を通る。', [{ lines: [eq('∠AOB', '2×90°=180°')] }], '「直径 → 円周角は $90°$」の **逆** を使っている。'), ...up2({ ru: 1, ab: true }) });
    if (p.w === 'r') b.add(eq('#e{"半径"}', `${mx(p.d)}÷2=#e{${mx(half(p.d))}}`), { label: '半径にする', goal: '直径から、半径を求める', desc: '半径は、直径の **半分**', ...up2({ ab: true }) });
    b.add(say('定規を **べつの場所** にあてて、もう1本の直径 $#a{CD}$ をひく'), { label: 'もう1本の直径', goal: '中心を通る線を、もう1本ひく', desc: '$AB$ の上のどこかに、中心がある。もう1本ひけば、場所が決まる', quiz: choose('中心の位置を決めるには、どうする？', '直径をもう1本ひいて、交点をとる', [['定規のかど $P$ を中心にする', '$P$ は、円のふちの上の点だよ'], ['$P$ から $AB$ に垂線をひく', 'その交点は、$AB$ のまん中とは、かぎらないよ']]), ...up2({ ru: 2, ab: true, cd: true }) });
    b.add(say('$AB$ と $CD$ の **交点** が、中心 $#e{O}$'), { label: '交点をとる', goal: '2本の直径の、両方の上にある点を決める', desc: '直径は、どれも中心を通る。だから、2本の交点が中心', why: why('なぜ、2本でいいの？', '直径は **ぜんぶ、中心を通る**。1本だけでは、中心がどこかは分からないけれど、2本の交点は1つしかない。', [{ text: 'ものさしで $AB$ のまん中をはかってもよい。でも、直径を2本ひけば、はからなくても決まる。' }], '定規のかどが、ふちにぴったり合っていないと、直径にならない。'), ...up2({ ab: true, cd: true, o: true }) });
    return b.done({ answer: p.w === 'd' ? `直径は $${cm(p.d)}$。中心は、直径 $AB$、$CD$ の交点` : `半径は $${cm(half(p.d))}$。中心は、直径 $AB$、$CD$ の交点`, check: `中心 $O$ から $A$、$B$、$C$、$D$ までの長さをはかると、どれも $${cm(half(p.d))}$ になっている。`, doneGoal: '丸太の中心が分かった！' });
  },
  make: (t) => {
    const w = t.pick(['d', 'r'] as const);
    return vals('log', [t.ri(8, 25) * (w === 'r' ? 2 : 1)], [w]);
  },
};
function logFig(p: LogP, st: { ru?: 1 | 2; arc?: boolean; ab?: boolean; cd?: boolean; o?: boolean; blank?: boolean }, prev?: Scene | null): Scene {
  const P = logGeo(),
    two = st.ru === 2;
  const lines: LineSpec[] = [
    ...(st.ab ? [segOf(P, 'AB', { pen: 'b', w: 3.4 })] : [segOf(P, 'AB', { dash: true, w: 1.6 })]),
    ...(st.cd ? [segOf(P, 'CD', { pen: 'a', w: 3.4 })] : []),
  ];
  const lenAt = lerpP(P.A, P.B, 0.27);
  return pic({
    P,
    on: `AB${st.cd ? 'CD' : ''}${two ? 'Q' : st.o ? 'O' : st.ru ? 'P' : ''}`,
    lines,
    els: [...(st.arc ? [arc('hf', LG.O, LG.r, 205, 385, { pen: 'c', w: 5.5 })] : []), ...(st.ru ? (two ? ruler('ru', P.Q, P.C, P.D) : ruler('ru', P.P, P.A, P.B)) : []), txt('ab', lenAt, st.blank ? "\"①\"'cm'" : cm(p.d), { pen: 'b', size: 14.5, bold: true, dx: 9, dy: 18 })],
    back: [circ('ring', LG.O, LG.r, { w: 3, pen: 'b', fill: 0.1 }), circ('n1', LG.O, 62, { w: 1, pen: 'g' }), circ('n2', LG.O, 34, { w: 1, pen: 'g' })],
    from: { A: LG.O, B: LG.O, C: LG.O, D: LG.O, P: [P.P[0], P.P[1] + 40], Q: [P.Q[0] - 40, P.Q[1] - 30], O: [LG.O[0] - 4, LG.O[1] + 16] },
    alt: `丸太の切り口の円${st.ru ? 'に、直角の定規をあてた図' : ''}。${st.o ? '2本の直径の交点が中心 O' : st.ab ? 'AB は直径' : '定規の2つの辺が、ふちと A、B で交わる'}`,
  }, prev);
}
