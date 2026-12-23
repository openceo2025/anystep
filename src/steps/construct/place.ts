/* 条件に合う点の作図：直線の上で2点から等しい点・三角形の中の2つの条件・円の中心・3点を通る円と3辺に接する円・回転の中心。
 * どれも「1つの条件 → 1本の線」「2つの条件 → 2本の線の交点」で考える。 */
import { UserError } from '../../core/step.ts';
import { fitTo } from '../../figure/anglefig.ts';
import { dirOf, dist, foot, incenter, lineCircle, meet, mid, polar, reflect, triAngles, type P2 } from '../../figure/geom.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { Quiz } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { an, area, at, choose, cm, cut, dg, doAB, doOut, doPB, eqs, lim, ln, M, NAMES, np, num, numField, pt, room, rule, sp, square, to, Work, type NP, type Sub } from './hands.ts';
import { arcIt, cir, full, nameAt, Pad, round, type It } from './pad.ts';
import { rTri, triIts } from './shape.ts';
import * as Y from './whys.ts';


/* ---- 直線の上で、2点から等しいきょり ---- */

interface Onl {
  a: number;
  b: number;
  w: number;
}
function onlPts(p: Onl): { A: P2; B: P2; P: P2; F: P2; G: P2; s: number; h: number } {
  const h = 226,
    x = (p.w * p.w + p.b * p.b - p.a * p.a) / (2 * p.w);
  const [A, B, P, F, G] = fitTo([[0, p.a], [p.w, p.b], [x, 0], [0, 0], [p.w, 0]] as P2[], { x0: 44, y0: 46, x1: 299, y1: h - 40 });
  return { A, B, P, F, G, s: dist(F, G) / p.w, h };
}
export const onl: Sub<Onl> = {
  kind: {
    k: 'onl',
    name: '直線の上の点',
    group: '条件に合う点',
    sub: 'ℓ の上で、2点から等しい点',
    form: '直線ℓ から {0} cm の点A と、{1} cm の点B がある。\n（A と B は、横に {2} cm はなれている）\nℓ の上で、AP＝BP となる点P',
    f: [numField('A と ℓ のきょり', '-.'), numField('B と ℓ のきょり', '-.'), numField('横のきょり')],
    ex: [vals('onl', [2, 4, 5]), vals('onl', [4, 3, 6]), vals('onl', [3, -2, 6])],
    note: 'ℓ の反対がわにある点は、$-2$ のように、負の数で入れる',
  },
  read(v) {
    const a = num(v, 0, 'A と ℓ のきょり', -20, 20, 'cm', '紙に図をかける長さにするため'),
      b = num(v, 1, 'B と ℓ のきょり', -20, 20, 'cm', '紙に図をかける長さにするため'),
      w = num(v, 2, '横のきょり', 0, 40, 'cm', '紙に図をかける長さにするため');
    if (a === 0 || b === 0) throw new UserError('きょりを 0 にすると、点が ℓ の上にのってしまいます。0 でない数にしてください');
    if (w === 0) throw new UserError(a + b === 0 ? 'A と B が、ℓ をはさんでちょうど反対にあると、ℓ の上のどの点も条件に合います。横のきょりを 0 より大きくしてください' : 'A と B がたてにならぶと、垂直二等分線が ℓ と平行になって、交わる点がありません。横のきょりを 0 より大きくしてください');
    /* A を、いつも ℓ の上がわに置く */
    const p = a < 0 ? { a: -a, b: -b, w } : { a, b, w };
    const q = onlPts(p);
    if (dist(q.A, q.B) < 64) throw new UserError('この数だと、点P が遠くにはなれて、図が小さくなりすぎます。横のきょりを大きくするか、2つのきょりを近い数にしてください');
    return p;
  },
  pad(p) {
    const { A, B, F, G, h } = onlPts(p),
      [a, b] = full(F, G, h, 8);
    return new Pad(h, [ln('l', a, b), nameAt('ℓ', [b[0] - 8, b[1]]), pt('A', A, { r: 4.4 }), pt('B', B, { r: 4.4 })], p.b > 0 ? '直線ℓ と、その上がわにある2点A、B' : '直線ℓ と、その両がわにある2点A、B');
  },
  text: () => '直線ℓ の上で、2点A、B から等しいきょりの点',
  ask: () => ({ text: '直線 $ℓ$ の **上** にあって、2点 $A$、$B$ から **等しいきょり** にある点 $P$ を作図しよう。' }),
  start: () => 'ℓ の上で、AP＝BP となる点P を見つける',
  solve(p) {
    const w = new Work(this.pad(p)),
      { A, B, P } = onlPts(p);
    w.start([say('$P$ の条件は2つ'), say('① $ℓ$ の上にある'), say('② $AP=BP$')], { label: '条件を分ける', desc: '条件を1つずつ「線」になおす。①の線は、もう $ℓ$ としてかいてある', goal: this.start(p) });
    w.group('A と B を結ぶ', '「2点から等しい」を、線になおす用意をする', '線分 $AB$ をかく', choose('「$A$、$B$ から等しいきょり」の点は、どの線の上？', NAMES.pb('A', 'B'), [
      ['$A$ から $ℓ$ に下ろした垂線', 'それは「$A$ から $ℓ$ へのきょり」を考える線。$B$ が関係していないね'],
      ['直線 $AB$', '直線 $AB$ の上でも、等しいのは、まん中の1点だけだよ'],
      ['$ℓ$ の二等分線', '直線には、はしが無いから、まん中は決まらないよ'],
    ]));
    w.hand('線分 $AB$ を引く', w.act([rule('ab', A, B, 'k', 'line')]), { label: 'A と B を結ぶ', desc: 'この線分の垂直二等分線をかけばよい' });
    doPB(w, np('A', A), np('B', B), { id: 'pb', pen: 'a', avoid: P, quiz: choose('コンパスの針は、どこにさす？', '$A$ と $B$', [['$A$ と、$ℓ$ の上の点', '$A$ と $B$ の両方から、等しいきょりの点をさがしているよ'], ['$ℓ$ の両はし', '$ℓ$ のはしは、紙に合わせてかいてあるだけ。意味のある点を使おう']]) });
    w.group('交点が P', '2つの条件に、どちらも合う点を決める', '$ℓ$ と垂直二等分線の交点が $P$', choose('点 $P$ は、どこ？', '垂直二等分線と $ℓ$ の交点', [
      p.a !== -p.b && ['垂直二等分線と $AB$ の交点', 'そこは $AB$ の中点。$ℓ$ の上にあるという条件に合わないね'],
      ['弧と弧の交点', '$A$、$B$ から等しいきょりだけれど、$ℓ$ の上にはないよ'],
    ]));
    w.hand('垂直二等分線と $ℓ$ の交点を $P$ とする', w.show({ add: [pt('P', P, { pen: 'e', r: 5.2 })], alt: '垂直二等分線と直線ℓ の交点が P' }), { label: '交点が P', desc: '$ℓ$ の上にあって、しかも $A$、$B$ から等しいきょり', why: Y.bothLines() });
    w.note([eq('AP', 'BP')], w.show({ add: [eqs('e1', A, P, 1, 'b'), eqs('e2', B, P, 1, 'b')], alt: 'AP と BP は同じ長さ' }), { label: 'きょりをくらべる', desc: '垂直二等分線の上の点だから、2つの長さは等しい', why: Y.pbDist(np('A', A), np('B', B), P, reflect(P, A, B)) });
    return w.done({ answer: '線分 $AB$ の垂直二等分線と、$ℓ$ の交点 $P$', check: 'コンパスの針を $P$ にさして、$A$ に幅を合わせて回してみよう。鉛筆の先が、ぴったり $B$ を通る。', doneGoal: '点P が見つかった！' });
  },
  make: (t) =>
    until(() => {
      const a = t.ri(1, 6),
        b = t.chance(0.8) ? t.ri(1, 6) : -t.ri(1, 4),
        w = t.ri(3, 8);
      const x = (w * w + b * b - a * a) / (2 * w);
      return x < -1 || x > w + 1 || (a === b && t.chance(0.8)) ? null : vals('onl', [a, b, w]);
    }),
};

/* ---- 三角形の中で、2つの条件 ---- */

const COND = {
  eab: '2点A、B から等しいきょり',
  ebc: '2点B、C から等しいきょり',
  eca: '2点C、A から等しいきょり',
  ba: '辺AB、AC から等しいきょり',
  bb: '辺BA、BC から等しいきょり',
  bc: '辺CA、CB から等しいきょり',
  lab: '辺AB の上',
  lbc: '辺BC の上',
  lca: '辺CA の上',
  pa: '点A を通る、BC の垂線の上',
  pb: '点B を通る、CA の垂線の上',
  pc: '点C を通る、AB の垂線の上',
  rb: '点B からのきょりが、BA と同じ',
  rc: '点C からのきょりが、CA と同じ',
} as const;
type CK = keyof typeof COND;
const CKS = Object.keys(COND) as CK[];
interface PtP {
  B: number;
  C: number;
  c: [CK, CK];
}
const IX = { a: 0, b: 1, c: 2 } as const;
const NM = 'ABC';
/** 条件 → 図の中の線（直線は2点、円は中心と半径） */
type Loc = { k: 'l'; a: P2; b: P2; ray?: boolean; seg?: boolean } | { k: 'c'; c: P2; r: number };
function locOf(c: CK, t: readonly P2[]): Loc {
  const i = IX[c[1] as 'a' | 'b' | 'c'];
  if (c[0] === 'e' || c[0] === 'l') {
    const j = IX[c[2] as 'a' | 'b' | 'c'];
    if (c[0] === 'l') return { k: 'l', a: t[i], b: t[j], seg: true };
    const m = mid(t[i], t[j]),
      u = to(t[i], t[j]);
    return { k: 'l', a: m, b: at(m, [-u[1], u[0]], 1) };
  }
  const o = t[(i + 1) % 3],
    q = t[(i + 2) % 3];
  if (c[0] === 'b') {
    const u = to(t[i], o),
      v = to(t[i], q);
    return { k: 'l', a: t[i], b: at(t[i], to([0, 0], [u[0] + v[0], u[1] + v[1]]), 1), ray: true };
  }
  if (c[0] === 'p') return { k: 'l', a: t[i], b: foot(t[i], o, q) };
  return { k: 'c', c: t[i], r: dist(t[i], t[0]) };
}
/** 線や円の上で、使ってよい所にあるか（二等分線は、頂点から先だけ。辺は、両はしの間だけ） */
function okOn(l: Loc, p: P2): boolean {
  if (l.k === 'c' || (!l.ray && !l.seg)) return true;
  const L = dist(l.a, l.b),
    u = to(l.a, l.b),
    d = (p[0] - l.a[0]) * u[0] + (p[1] - l.a[1]) * u[1];
  return d > -1e-6 && (!l.seg || d < L + 1e-6);
}
/** 2つの条件に合う点。三角形の大きさは、底辺を 1 とする */
function crossOf(p: PtP): P2 {
  const t = triAngles(p.B, p.C, 1);
  const [x, y] = p.c.map((c) => locOf(c, t));
  let c: P2[] = [];
  if (x.k === 'l' && y.k === 'l') {
    const u = to(x.a, x.b),
      v = to(y.a, y.b);
    if (Math.abs(u[0] * v[1] - u[1] * v[0]) < 0.02) throw new UserError(Math.abs((y.a[0] - x.a[0]) * u[1] - (y.a[1] - x.a[1]) * u[0]) < 0.004 ? 'この三角形では、2つの条件の線がぴったり重なって、点が1つに決まりません。角の大きさか、条件を変えてください' : 'この三角形では、2つの条件の線が平行（または、ほとんど平行）で、紙の中では交わりません。角の大きさか、条件を変えてください');
    const m = meet(x.a, x.b, y.a, y.b);
    if (m) c = [m];
  } else if (x.k === 'c' && y.k === 'c') c = [reflect(t[0], t[1], t[2])];
  else {
    const l = (x.k === 'l' ? x : y) as Loc & { k: 'l' },
      o = (x.k === 'c' ? x : y) as Loc & { k: 'c' };
    c = lineCircle(l.a, l.b, o.c, o.r);
  }
  const good = c.filter((q) => okOn(x, q) && okOn(y, q));
  if (!good.length) throw new UserError('この三角形では、2つの条件に、どちらも合う点がありません。角の大きさか、条件を変えてください');
  const free = good.filter((q) => t.every((v) => dist(v, q) > 0.06));
  if (!free.length) throw new UserError('この条件に合う点は、三角形の頂点（または、そのすぐ近く）になります。作図がいらないので、べつの条件か角にしてください');
  /* 2つあるときは、三角形に近いほう */
  const g: P2 = [(t[0][0] + t[1][0] + t[2][0]) / 3, t[0][1] / 3];
  return free.sort((a, b) => dist(a, g) - dist(b, g))[0];
}
/** 頂点 A も、2つの条件に合ってしまうか（「BA と同じきょり」の円は、かならず A を通る） */
function atA(p: PtP): boolean {
  const t = triAngles(p.B, p.C, 1);
  return p.c.every((c) => {
    const l = locOf(c, t);
    return l.k === 'c' || (dist(t[0], foot(t[0], l.a, l.b)) < 1e-6 && okOn(l, t[0]));
  });
}
function ptPts(p: PtP): { t: [P2, P2, P2]; P: P2; h: number } {
  const h = 228,
    t = triAngles(p.B, p.C, 1),
    P = crossOf(p);
  const q = fitTo([...t, P] as P2[], { x0: 46, y0: 48, x1: 297, y1: h - 40 });
  return { t: [q[0], q[1], q[2]], P: q[3], h };
}
/** 条件を、式の形で書く（たしかめに使う） */
const condMx = (c: CK): string => {
  const i = c[1].toUpperCase(),
    j = (c[2] ?? '').toUpperCase();
  if (c[0] === 'e') return `${i}P=${j}P`;
  if (c[0] === 'r') return `${i}P=${i}A`;
  if (c[0] === 'b') return `∠${c === 'ba' ? 'BAP=∠CAP' : c === 'bb' ? 'ABP=∠CBP' : 'ACP=∠BCP'}`;
  if (c[0] === 'p') return `${i}P⊥${c === 'pa' ? 'BC' : c === 'pb' ? 'CA' : 'AB'}`;
  return `"P は辺 "${i}${j}" の上"`;
};
const lineName = (c: CK): string => {
  const i = c[1].toUpperCase(),
    j = (c[2] ?? '').toUpperCase();
  if (c[0] === 'e') return NAMES.pb(i, j);
  if (c[0] === 'b') return NAMES.ab(i);
  if (c[0] === 'p') return `$${i}$ から ${M(c === 'pa' ? 'BC' : c === 'pb' ? 'CA' : 'AB')} に下ろした垂線`;
  if (c[0] === 'r') return `$${i}$ を中心、半径 ${M(i + 'A')} の円`;
  return `辺 ${M(i + j)}`;
};
export const ptk: Sub<PtP> = {
  kind: {
    k: 'pt',
    name: '2つの条件の点',
    group: '条件に合う点',
    sub: '三角形で、2つの条件に合う点',
    form: '△ABC（∠B＝{0}°、∠C＝{1}°）で、\n{a}\nで、しかも\n{b}\nにある点P',
    f: [numField('∠B'), numField('∠C')],
    o: [
      { name: '1つめの条件', items: CKS.map((v) => ({ v, t: COND[v] })) },
      { name: '2つめの条件', items: CKS.map((v) => ({ v, t: COND[v] })) },
    ],
    ex: [vals('pt', [70, 45], ['eab', 'lca']), vals('pt', [65, 50], ['bb', 'eca']), vals('pt', [60, 50], ['bb', 'lca']), vals('pt', [65, 45], ['pa', 'bb'])],
    note: '「2つの辺から等しいきょり」は、三角形の中（角の内がわ）で考える',
  },
  read(v) {
    const [B, C] = rTri(v, 25, 120);
    const c: [CK, CK] = [rOpt(v, 0, CKS), rOpt(v, 1, CKS)];
    if (c[0] === c[1]) throw new UserError('同じ条件が2つ、えらばれています。べつの条件をえらんでください（条件が1つだけだと、合う点がたくさんあります）');
    if (c[0][0] === 'l' && c[1][0] === 'l') throw new UserError('2つの辺の上にある点は、三角形の頂点です。作図はいりません。べつの条件をえらんでください');
    const p: PtP = { B, C, c };
    const q = ptPts(p);
    if (Math.max(dist(q.t[1], q.t[2]), dist(q.t[0], q.t[1])) < 96) throw new UserError('この三角形では、点P が遠くにはなれて、図が小さくなりすぎます。角の大きさか、条件を変えてください');
    return p;
  },
  pad(p) {
    const { t, h } = ptPts(p);
    return new Pad(h, triIts(...t), `三角形ABC。角Bは ${p.B}度、角Cは ${p.C}度`);
  },
  text: (p) => `△ABC で「${COND[p.c[0]]}」と「${COND[p.c[1]]}」`,
  ask: (p) => ({ text: `$△ABC$ で、次の **2つの条件に、どちらも合う点** $P$ を作図しよう。\n① ${rich(COND[p.c[0]])}\n② ${rich(COND[p.c[1]])}${atA(p) ? '\n（$P$ は、頂点 $A$ とはべつの点）' : ''}` }),
  start: () => '2つの条件に、どちらも合う点P を見つける',
  solve(p) {
    const w = new Work(this.pad(p)),
      { t, P, h } = ptPts(p);
    const N: NP[] = t.map((q, i) => np(NM[i], q));
    w.start([say(`① ${rich(COND[p.c[0]])}`), say(`② ${rich(COND[p.c[1]])}`)], { label: '条件を分ける', desc: '条件を1つずつ「線」になおす。2本の線の **交点** が、両方の条件に合う点', goal: this.start(p) });
    /* 作図のいる条件を先に。辺の上、という条件の線は、もうかいてある */
    const cs = [...p.c].sort((a, b) => Number(a[0] === 'l') - Number(b[0] === 'l'));
    const pens = ['a', 'c'] as const;
    const works = cs.filter((c) => c[0] !== 'l');
    const has = cs.find((c) => c[0] === 'l');
    works.forEach((c, i) => {
      const pen = pens[i],
        pen2 = i ? 'd' : 'b';
      const no = p.c.indexOf(c) ? '②' : '①';
      const quiz = condQuiz(c, no, t);
      const ii = IX[c[1] as 'a' | 'b' | 'c'];
      if (c[0] === 'e') doPB(w, N[ii], N[IX[c[2] as 'a' | 'b' | 'c']], { id: `k${i}`, pen, quiz, avoid: P, label: `条件${no}の線をかく`, goal: `条件${no}に合う点の集まりをかく` });
      else if (c[0] === 'b') doAB(w, N[ii], N[(ii + 1) % 3], N[(ii + 2) % 3], { id: `k${i}`, avoid: P, pen, pen2, quiz, label: `条件${no}の線をかく`, goal: `条件${no}に合う点の集まりをかく`, r: Math.min(48, 0.6 * dist(t[ii], t[(ii + 1) % 3]), 0.6 * dist(t[ii], t[(ii + 2) % 3])), why: Y.abDist(N[ii].n) });
      else if (c[0] === 'p') {
        const a = N[(ii + 1) % 3],
          b = N[(ii + 2) % 3],
          H = foot(t[ii], a.p, b.p),
          u = to(a.p, b.p),
          da = (H[0] - a.p[0]) * u[0] + (H[1] - a.p[1]) * u[1],
          near = Math.min(da, dist(a.p, b.p) - da);
        const need = near < 18;
        doOutExt(w, N[ii], a, b, need, H, h, { id: `k${i}`, pen, pen2, quiz, no });
      } else {
        w.group(`条件${no}の線をかく`, `条件${no}に合う点の集まりをかく`, `${M(N[ii].n)} を中心、${M(N[ii].n + 'A')} の幅で弧をかく`, quiz);
        w.hand(`${M(N[ii].n)} を中心に、${M(N[ii].n + 'A')} の幅で弧をかく`, w.act([{ ...(cut(`k${i}`, t[ii], [t[0], P], pen, 14) as { k: 'arc'; rs: [number, number][] }), ...joined(cut(`k${i}`, t[ii], [t[0], P], pen, 14)) } as ReturnType<typeof cut>]), { label: `${N[ii].n} を中心に弧をかく`, desc: `この弧の上の点は、どこも ${M(N[ii].n)} から ${M(N[ii].n + 'A')} と同じきょり`, why: Y.radius(N[ii].n) });
      }
    });
    /* 「点B から BA と同じきょり」の線は、弧（円の一部）になる */
    const rs = works.filter((c) => c[0] === 'r').length;
    const where = has ? `かいた${rs ? '弧' : '線'}と、${lineName(has)} の交点` : rs === 2 ? 'かいた2つの弧の交点' : rs ? 'かいた線と、弧の交点' : 'かいた2本の線の交点';
    w.group('交点が P', '両方の条件に合う点を決める', `${where}が $P$`, choose('点 $P$ は、どこ？', where, [
      has ? ['かいた線の上なら、どこでもよい', '条件は2つあるよ。もう1つの条件は、合っているかな？'] : ['1本めの線の上なら、どこでもよい', '条件は2つあるよ。片方だけでは、点が決まらないね'],
      rs < 2 && ['線を引くためにかいた、弧と弧の交点', 'それは、線を引くための目印。両方の条件に合うとはかぎらないよ'],
      rs === 2 && ['$BC$ のまん中の点', '$B$ と $C$ から、決まった長さになっているかな？'],
    ]));
    w.hand('交点を $P$ とする', w.show({ add: [pt('P', P, { pen: 'e', r: 5.2 })], alt: '2つの条件の線の交点が P' }), { label: '交点が P', desc: '1本めの線の上だから①に合い、2本めの線の上だから②にも合う'.replace('①', p.c.indexOf(cs[0]) ? '②' : '①').replace('②にも', p.c.indexOf(cs[0]) ? '①にも' : '②にも'), why: Y.bothLines() });
    const marks: It[][] = [];
    cs.forEach((c, i) => {
      const ii = IX[c[1] as 'a' | 'b' | 'c'],
        pen = pens[i] ?? 'c';
      if (c[0] === 'e') marks.push(eqs(`m${i}a`, t[ii], P, i + 1, pen), eqs(`m${i}b`, t[IX[c[2] as 'a' | 'b' | 'c']], P, i + 1, pen));
      else if (c[0] === 'r') marks.push(eqs(`m${i}a`, t[ii], P, i + 1, pen), eqs(`m${i}b`, t[ii], t[0], i + 1, pen));
      else if (c[0] === 'b') marks.push(an(`m${i}a`, t[(ii + 1) % 3], t[ii], P, { pen, r: 26 }), an(`m${i}b`, P, t[ii], t[(ii + 2) % 3], { pen, r: 26 }));
      else if (c[0] === 'p') marks.push(square(`m${i}`, t[(ii + 1) % 3], foot(t[ii], t[(ii + 1) % 3], t[(ii + 2) % 3]), t[ii], pen));
    });
    /* 頂点と重なる線の印が2重にならないように、同じ所の印は1つにする */
    w.note(p.c.map((c, i) => ctr(condMx(c), { tag: i ? '②' : '①' })), w.show({ add: marks, alt: '点P が、2つの条件に合っていることを示す印' }), { label: '条件をたしかめる', desc: '図の印で、2つの条件に合っているか見てみよう' });
    return w.done({
      answer: `${sp(lineName(p.c[0]))}と、${sp(lineName(p.c[1]))}の交点 $P$`,
      check: p.c.some((c) => c[0] === 'e' || c[0] === 'r') ? `コンパスの針を $P$${p.c.some((c) => c[0] === 'e') ? '' : ` や ${M(p.c.find((c) => c[0] === 'r')![1].toUpperCase())}`} にさして、等しいはずの長さをくらべてみよう。同じ幅でぴったり合う。` : '印をつけた角や辺を、紙を折って重ねてみよう。2つの条件に、どちらも合っている。',
      doneGoal: '点P が見つかった！',
    });
  },
  make: (t, lv) =>
    until(() => {
      const B = t.ri(9, 17) * 5,
        C = t.ri(8, 15) * 5;
      if (B + C > 150 || B + C < 85 || B === C) return null;
      const c: [CK, CK] = lv <= 3 ? t.pick([['eab', 'lca'], ['ebc', 'lca'], ['ebc', 'lab'], ['bb', 'lca'], ['bc', 'lab'], ['ba', 'lbc'], ['eab', 'lbc'], ['pa', 'lbc']] as [CK, CK][]) : t.pick([['bb', 'eca'], ['bc', 'eab'], ['pa', 'bb'], ['pa', 'bc'], ['ebc', 'bb'], ['rb', 'bb'], ['ba', 'eab'], ['pb', 'bc']] as [CK, CK][]);
      if (c[0] === 'pa' && c[1] === 'lbc') return null;
      const v = vals('pt', [B, C], c);
      try {
        const p = ptk.read(v),
          q = ptPts(p);
        /* 出題では、P が三角形の中か、ふちの、見やすい所にあるものだけ */
        const m = meetIn(q.P, q.t);
        return m && q.t.every((s) => dist(s, q.P) > 34) ? v : null;
      } catch {
        return null;
      }
    }),
};
/** 点が、三角形の中か、ふちにあるか */
function meetIn(p: P2, t: readonly P2[]): boolean {
  let s = 0;
  for (let i = 0; i < 3; i++) {
    const a = t[i],
      b = t[(i + 1) % 3];
    const c = ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / dist(a, b);
    if (Math.abs(c) < 1e-6) continue;
    if (s && Math.sign(c) !== s) return false;
    s = Math.sign(c);
  }
  return true;
}
/** 「点A、B」「辺BC」の英字を、式の書体にする */
const rich = (s: string): string => s.replace(/[A-C]+/g, (m) => `$${m}$`);
const joined = (s: ReturnType<typeof cut>): { rs: [number, number][] } => (s.k === 'arc' ? { rs: [[s.rs[0][0], s.rs[s.rs.length - 1][1]]] } : { rs: [] });
function condQuiz(c: CK, no: string, t: readonly P2[]): Quiz[] {
  const i = c[1].toUpperCase();
  /* 頂点 v から見た左右の辺が同じ長さの三角形（二等辺三角形）では、二等分線・垂線・垂直二等分線が1本に重なる。
   * 正しい線を「まちがい」と言わないように、そのときは、べつの選択肢にする */
  const iso = (v: string): boolean => {
    const n = NM.indexOf(v);
    return Math.abs(dist(t[n], t[(n + 1) % 3]) - dist(t[n], t[(n + 2) % 3])) < 1e-6;
  };
  const q = `条件${no}に合う点は、どの線の上にある？`;
  const others = [...NM].filter((x) => x !== i);
  if (c[0] === 'e') {
    const j = c[2].toUpperCase(),
      k = [...NM].find((x) => x !== i && x !== j)!;
    return choose(q, NAMES.pb(i, j), [
      [NAMES.ab(iso(k) ? i : k), `角の二等分線の上の点は、「2つの **辺** から等しいきょり」。ここは「2つの **点**」だね`],
      !iso(k) && [`${M(k)} から ${M(i + j)} に下ろした垂線`, `その線の上の点は、${M(i)} と ${M(j)} から等しいとはかぎらないよ`],
    ]);
  }
  if (c[0] === 'b')
    return choose(q, NAMES.ab(i), [
      [iso(i) ? NAMES.pb(i, others[0]) : NAMES.pb(others[0], others[1]), `垂直二等分線の上の点は、「2つの **点** から等しいきょり」。ここは「2つの **辺**」だね`],
      !iso(i) && [`${M(i)} と ${M(others.join(''))} の中点を結ぶ線`, '向かいの辺のまん中を通るとはかぎらないよ。角を半分に分ける線は？'],
    ]);
  if (c[0] === 'p')
    return choose('垂線をかくとき、はじめに針をどこにさす？', M(i), [
      [`${M(others.join(''))} のまん中あたり`, '目分量の点は使えないよ。垂線が通る点はどれかな？'],
      [M(others[0]), `${M(i)} から左右に、同じ長さの点をとりたいね`],
    ]);
  return choose(q, `${M(i)} を中心、半径 ${M(i + 'A')} の円`, [
    [NAMES.pb('A', i), `それは ${M('A')} と ${M(i)} から等しいきょりの点。ここでは、${M(i)} からのきょりだけが決まっているよ`],
    [`$A$ を中心、半径 ${M('A' + i)} の円`, 'どの点からのきょりが決まっているか、もう一度読んでみよう'],
  ]);
}
/** 垂線を下ろす。足が辺のはしに近いか、外に出るときは、先に辺をのばす */
function doOutExt(w: Work, V: NP, a: NP, b: NP, need: boolean, H: P2, h: number, o: { id: string; pen: 'a' | 'c'; pen2: 'b' | 'd'; quiz: Quiz[]; no: string }): void {
  const side = [a.n, b.n].join('') === 'AC' ? 'CA' : a.n + b.n;
  const u = to(a.p, b.p),
    d = dist(V.p, H);
  const da = (H[0] - a.p[0]) * u[0] + (H[1] - a.p[1]) * u[1],
    near = Math.min(da, dist(a.p, b.p) - da);
  if (need) {
    const [e0, e1] = full(a.p, b.p, h, 9),
      right = da > dist(a.p, b.p) / 2;
    w.group(`${side} をのばす`, '垂線がとどくように、辺をのばす', `辺 ${M(side)} を先へのばす`);
    w.hand(`辺 ${M(side)} を、${M(right ? b.n : a.n)} の先へのばす`, w.act([rule(`${o.id}x`, right ? b.p : a.p, right ? e1 : e0, 'k', 'line', true)]), { label: '辺をのばす', desc: '弧と2か所で交わるように、のばしておく', why: Y.height(true) });
  }
  const k = need ? lim(d * 0.7, 20, Math.max(20, Math.min(50, room(H, u, h, 10), room(H, [-u[0], -u[1]], h, 10)))) : Math.min(lim(d * 0.7, 24, 54), near);
  doOut(w, V, a.p, b.p, { id: o.id, pen: o.pen, pen2: o.pen2, k, line: `${need ? '直線' : '辺'} ${M(side)}`, quiz: o.quiz, label: `条件${o.no}の線をかく`, goal: `条件${o.no}に合う点の集まりをかく`, desc: `${M(V.n)} から ${M(side)} に垂線を下ろす` });
}

/* ---- 円の中心 ---- */

interface Cen {
  r: number;
  k: 'all' | 'part';
}
function cenPts(p: Cen): { O: P2; r: number; A: P2; B: P2; C: P2; h: number } {
  if (p.k === 'all') {
    const O: P2 = [171, 112],
      r = 84;
    return { O, r, A: polar(O, r, 165), B: polar(O, r, 98), C: polar(O, r, 6), h: 224 };
  }
  const O: P2 = [171, 58],
    r = 126;
  return { O, r, A: polar(O, r, 158), B: polar(O, r, 98), C: polar(O, r, 30), h: 212 };
}
export const cen: Sub<Cen> = {
  kind: {
    k: 'cen',
    name: '円の中心',
    group: '条件に合う点',
    sub: '中心が分からない円・割れた皿',
    form: '半径 {0} cm の{a}の中心O を見つける',
    f: [numField('円の半径')],
    o: [{ name: '図形', items: [{ v: 'all', t: '円' }, { v: 'part', t: '円の一部（割れた皿）' }] }],
    ex: [vals('cen', [5], ['all']), vals('cen', [9], ['part']), vals('cen', [12], ['all'])],
    note: '半径は、たしかめに使う。作図では使わない',
  },
  read: (v) => ({ r: num(v, 0, '円の半径', 1, 100, 'cm', '紙に図をかける長さにするため'), k: rOpt(v, 0, ['all', 'part']) }),
  pad(p) {
    const q = cenPts(p);
    return new Pad(q.h, [p.k === 'all' ? cir('c', q.O, q.r) : arcIt('c', q.O, q.r, 14, 172)], p.k === 'all' ? '中心がかいていない円' : '円の一部の弧。割れた皿のふち');
  },
  text: (p) => (p.k === 'all' ? `半径 ${p.r} cm の円の、中心を見つける作図` : `半径 ${p.r} cm の皿のかけらから、中心を見つける作図`),
  ask: (p) => ({ text: p.k === 'all' ? '円がある。でも、**中心** がどこか分からない。中心 $O$ を作図で見つけよう。' : '割れた丸い皿の、ふちの一部が見つかった。もとの円の **中心** $O$ を作図で見つけよう。' }),
  start: () => '円の中心O を見つける',
  solve(p) {
    const w = new Work(this.pad(p)),
      { O, A, B, C } = cenPts(p);
    w.start('円の中心は、円の上の **どの点からも等しいきょり** にある', { label: '問題の図', desc: 'この性質を、逆に使う。「円の上の点から等しいきょり」の所をさがそう', goal: this.start(p) });
    w.group('円の上に3点をとる', '等しいきょりを考えるための点をえらぶ', '円の上に、すきな3点 $A$、$B$、$C$ をとって結ぶ', choose('中心を見つけるために、はじめに何をする？', '円の上に、点をいくつかとる', [
      ['中心に見える所に、点を打つ', '目分量では、ずれてしまう。円の上の点を手がかりにしよう'],
      ['いちばん長そうな、直径を引く', '中心が分からないと、本当に直径かどうか分からないね'],
    ]));
    w.hand('円の上に3点 $A$、$B$、$C$ をとり、$AB$、$BC$ を結ぶ', w.act([rule('ab', A, B, 'k', 'line'), rule('bc', B, C, 'k', 'line')], { add: [pt('A', A, { dir: dirOf(O, A) }), pt('B', B, { dir: dirOf(O, B) }), pt('C', C, { dir: dirOf(O, C) })] }), { label: '3点をとって結ぶ', desc: '3点は、円の上なら、どこでもよい。はなしてとると、かきやすい', why: Y.radius('O', 'なぜ、円の上に点をとるの？', 'だから、円の上の点が、中心を見つける手がかりになる。') });
    doPB(w, np('A', A), np('B', B), { id: 'k1', pen: 'a', s: 34, avoid: O, why: Y.chord(), quiz: choose('$OA=OB$ だから、中心 $O$ はどの線の上？', NAMES.pb('A', 'B'), [['直線 $AB$', '$AB$ の上に中心があるのは、$AB$ が直径のときだけだよ'], ['$∠ABC$ の二等分線', '角の二等分線は「2つの辺から等しい」とき。ここは「2つの点」だね']]) });
    doPB(w, np('B', B), np('C', C), { id: 'k2', pen: 'c', s: 34, avoid: O, quiz: choose('中心は、1本めの線の上のどこ？ 次に何をする？', 'もう1つの線分 $BC$ でも、垂直二等分線をかく', [['1本めの線の、まん中をとる', '線の長さは、紙に合わせてかいただけ。まん中に意味はないよ'], ['1本めの線と $AB$ の交点をとる', 'そこは $AB$ の中点。$C$ から同じきょりとはかぎらないね']]) });
    w.group('交点が中心', '2本の線の交点を、中心と決める', '2本の垂直二等分線の交点が $O$', choose('2本の線の交点が中心といえるのは、なぜ？', '$A$、$B$、$C$ のどれからも等しいきょりだから', [['2本の線が、垂直に交わるから', '2本の線は、いつも垂直に交わるとはかぎらないよ'], ['紙のまん中にあるから', '紙のどこにかいても、同じ考え方で見つかるよ']]));
    w.hand('2本の垂直二等分線の交点を $O$ とする', w.show({ add: [pt('O', O, { pen: 'e', r: 5.2 })], alt: '2本の垂直二等分線の交点が中心O' }), { label: '交点が中心', desc: '1本めの線から $OA=OB$、2本めの線から $OB=OC$', why: Y.cross3('A', 'B', 'C', 'O') });
    w.note([ctr('OA=OB=OC')], w.show({ add: [eqs('e1', O, A, 1, 'b'), eqs('e2', O, B, 1, 'b'), eqs('e3', O, C, 1, 'b')], alt: '中心から3点までの長さが等しい' }), { label: 'きょりをくらべる', desc: `どれも、円の半径（${M(cm(p.r))}）` });
    return w.done({ answer: '線分 $AB$、$BC$ の垂直二等分線の交点 $O$ が **円の中心**', check: `針を $O$ にさして、$A$ に幅を合わせて回してみよう。${p.k === 'all' ? 'もとの円と、ぴったり重なる。' : 'ふちとぴったり重なり、もとの皿の円がかける。'}`, doneGoal: '円の中心が見つかった！' });
  },
  make: (t) => vals('cen', [t.ri(3, 15)], [t.pick(['all', 'all', 'part'])]),
};

/* ---- 3点を通る円・3辺に接する円 ---- */

interface C3 {
  B: number;
  C: number;
  k: 'out' | 'in';
}
function c3Pts(p: C3): { t: [P2, P2, P2]; O: P2; r: number; h: number } {
  if (p.k === 'out') {
    const O: P2 = [171, 112],
      r = 84,
      A = 180 - p.B - p.C;
    /* 円周の上に、角の大きさのとおりに3点を置く（中心から見た角は、それぞれの角の2倍） */
    const b = 270 - A,
      c = 270 + A;
    return { t: [polar(O, r, c + 2 * p.B), polar(O, r, b), polar(O, r, c)], O, r, h: 224 };
  }
  const h = 226,
    q = fitTo(triAngles(p.B, p.C, 1), { x0: 34, y0: 52, x1: 309, y1: h - 24 }) as [P2, P2, P2];
  const I = incenter(...q);
  return { t: q, O: I, r: dist(I, foot(I, q[1], q[2])), h };
}
export const c3: Sub<C3> = {
  kind: {
    k: 'c3',
    name: '3点・3辺と円',
    group: '条件に合う点',
    sub: '3点を通る円・3辺に接する円',
    form: '△ABC（∠B＝{0}°、∠C＝{1}°）で、\n{a}を作図する',
    f: [numField('∠B'), numField('∠C')],
    o: [{ name: '円', items: [{ v: 'out', t: '3点A、B、C を通る円' }, { v: 'in', t: '3辺に接する円' }] }],
    ex: [vals('c3', [70, 55], ['out']), vals('c3', [60, 70], ['in']), vals('c3', [40, 110], ['out'])],
    note: '「3点から等しいきょりの点」は、3点を通る円の中心のこと',
  },
  read(v) {
    const [B, C] = rTri(v, 25, 125);
    return { B, C, k: rOpt(v, 0, ['out', 'in']) };
  },
  pad(p) {
    const { t, h } = c3Pts(p);
    return new Pad(h, triIts(...t), `三角形ABC。角Bは ${p.B}度、角Cは ${p.C}度`);
  },
  text: (p) => (p.k === 'out' ? `△ABC の3点を通る円（${p.B}°、${p.C}°）` : `△ABC の3辺に接する円（${p.B}°、${p.C}°）`),
  ask: (p) => ({ text: p.k === 'out' ? '$△ABC$ の3つの頂点 $A$、$B$、$C$ を **すべて通る円** を作図しよう。' : '$△ABC$ の **3つの辺すべてに接する円** を作図しよう。' }),
  start: (p) => (p.k === 'out' ? '3点A、B、C を通る円をかく' : '3つの辺に、ちょうど接する円をかく'),
  solve(p) {
    const w = new Work(this.pad(p)),
      { t, O, r } = c3Pts(p);
    const [A, B, C] = t.map((q, i) => np(NM[i], q));
    if (p.k === 'out') {
      w.start('円の中心は、3点 $A$、$B$、$C$ から **等しいきょり** にある', { label: '問題の図', desc: '中心が見つかれば、円はかける。まず、3点から等しいきょりの点をさがす', goal: this.start(p) });
      doPB(w, A, B, { id: 'k1', pen: 'a', s: 30, avoid: O, quiz: choose('$A$ と $B$ から等しいきょりの点は、どの線の上？', NAMES.pb('A', 'B'), [[NAMES.ab(p.B + p.C / 2 === 90 ? 'A' : 'C'), '角の二等分線は「2つの **辺** から等しい」とき。ここは「2つの **点**」だね'], p.B + p.C / 2 !== 90 && ['$C$ から $AB$ に下ろした垂線', '垂線は、$AB$ のまん中を通るとはかぎらないよ']]) });
      doPB(w, B, C, { id: 'k2', pen: 'c', s: 30, avoid: O, quiz: choose('次に、どの線をかけば中心が決まる？', NAMES.pb('B', 'C'), [[NAMES.ab('B'), '「3つの点から等しい」をさがしているよ。点どうしで考えよう'], ['もう線はいらない', '1本の線の上には、点がいくらでもある。$C$ からのきょりも、そろえたいね']]) });
      w.group('円をかく', '中心と半径を決めて、円をかく', '交点 $O$ を中心に、$OA$ を半径とする円をかく', choose('円の半径は、どの長さ？', '$OA$', p.C === 90 ? [['$AB$', '$AB$ は、円の上の2点を結ぶ線。中心から始まる長さは？'], ['$BC$ の半分', 'それは、$B$ から $BC$ のまん中までの長さ。中心から始まる長さは？']] : [['$O$ から辺 $AB$ までのきょり', 'それだと、円が $A$ や $B$ までとどかないよ'], ['$AB$ の半分', '$AB$ が直径とはかぎらないね。$O$ から頂点までの長さは？']]));
      w.hand('2本の線の交点を $O$ とする', w.show({ add: [pt('O', O, { pen: 'e', r: 5 }), eqs('e1', O, A.p, 1, 'b'), eqs('e2', O, B.p, 1, 'b'), eqs('e3', O, C.p, 1, 'b')], alt: '交点O から、3点までの長さが等しい' }), { label: '中心を決める', desc: '$OA=OB$ と $OB=OC$ だから、3つとも等しい', why: Y.cross3('A', 'B', 'C', 'O') });
      w.hand('$O$ を中心、半径 $OA$ の円をかく', w.act([round('ans', O, A.p, 'e', true)]), { label: '円をかく', desc: '$A$ を通るようにかくと、$B$ と $C$ も通る', why: Y.radius('O', 'なぜ、B と C も通るの？', '$OB$ も $OC$ も $OA$ と同じ長さだから、同じ円の上にある。') });
      return w.done({ answer: '線分 $AB$、$BC$ の垂直二等分線の交点 $O$ を中心とする、半径 $OA$ の円', check: `線分 $CA$ の垂直二等分線もかいてみよう。同じ点 $O$ を通る。${p.B > 90 || p.C > 90 || p.B + p.C < 90 ? '$90°$ より大きい角がある三角形では、中心は三角形の外に出る。' : p.B === 90 || p.C === 90 || p.B + p.C === 90 ? '直角三角形では、中心は、直角と向かい合う辺のまん中になる。' : ''}`, doneGoal: '3点を通る円がかけた！' });
    }
    const I = np('I', O);
    const rr = (o: P2, a: P2, b: P2): number => lim(0.36 * Math.min(dist(o, a), dist(o, b)), 26, 46);
    w.start('円の中心は、3つの辺から **等しいきょり** にある', { label: '問題の図', desc: '「点」ではなく、「辺」から等しいきょり。使う作図を見分けよう', goal: this.start(p) });
    doAB(w, B, C, A, { id: 'k1', avoid: O, pen: 'a', pen2: 'a', r: rr(B.p, A.p, C.p), quiz: choose('辺 $BA$ と $BC$ から等しいきょりの点は、どの線の上？', NAMES.ab('B'), [[p.C + p.B / 2 === 90 ? NAMES.pb('A', 'B') : NAMES.pb('C', 'A'), '垂直二等分線は「2つの **点** から等しい」とき。ここは「2つの **辺**」だね'], p.C + p.B / 2 !== 90 && ['$B$ から $CA$ に下ろした垂線', '垂線は、角を半分に分けるとはかぎらないよ']]), why: Y.abDist('B') });
    doAB(w, C, A, B, { id: 'k2', avoid: O, pen: 'c', pen2: 'c', r: rr(C.p, A.p, B.p), quiz: choose('次に、どの線をかけば中心が決まる？', NAMES.ab('C'), [[NAMES.pb('B', 'C'), '「3つの辺から等しい」をさがしているよ。角で考えよう'], ['もう線はいらない', '1本の線の上には、点がいくらでもある。残りの辺からのきょりも、そろえたいね']]), add: [pt('I', O, { pen: 'e', r: 5, dir: 350 })], tail: '。1本めとの交点を $I$ とする', why: Y.in3('I') });
    const H = foot(O, B.p, C.p);
    doOut(w, I, B.p, C.p, { id: 'v', pen: 'b', pen2: 'd', line: '辺 $BC$', k: Math.min(lim(r * 0.8, 20, 40), dist(H, B.p) - 4, dist(H, C.p) - 4), label: '半径を決める', goal: 'I から辺までのきょりを、垂線で決める', desc: '$I$ から辺 $BC$ に垂線を下ろす', quiz: choose('中心 $I$ が決まった。半径は、どうやって決める？', '$I$ から $BC$ に垂線を下ろす', [['$I$ から頂点 $B$ までの長さにする', 'それだと、円が三角形からはみ出してしまうよ'], ['円が辺にさわるように、目で見て決める', '目分量ではずれてしまう。点と直線のきょりは、どうはかるかな？']]), add: [pt('H', H, { r: 4.2 }), square('sq', C.p, H, O, 'b')], tail: '。$BC$ との交点を $H$ とする', why: Y.reach() });
    w.group('円をかく', '3つの辺に接する円をかく', '$I$ を中心に、$IH$ を半径とする円をかく', choose('円の半径は、どの長さ？', '$IH$', [['$IB$', '$IB$ は、頂点までの長さ。辺までのきょりを使おう'], ['$BH$', '$BH$ は、辺の一部の長さ。円の中心から始まる長さは？']]));
    w.hand('$I$ を中心、半径 $IH$ の円をかく', w.act([round('ans', O, H, 'e', true)]), { label: '円をかく', desc: '3つの辺までのきょりが等しいから、3辺に、ちょうど接する', why: Y.tangent() });
    return w.done({ answer: '$∠B$、$∠C$ の二等分線の交点 $I$ を中心とする、半径 $IH$ の円', check: '$∠A$ の二等分線もかいてみよう。同じ点 $I$ を通る。円は、どの辺も通りこさず、ちょうどさわっている。', doneGoal: '3辺に接する円がかけた！' });
  },
  make: (t, lv) =>
    until(() => {
      const B = t.ri(8, 17) * 5,
        C = t.ri(8, 17) * 5,
        A = 180 - B - C;
      return A < 35 || A > 95 || B === 90 || C === 90 || A === 90 ? null : vals('c3', [B, C], [lv >= 4 ? 'in' : 'out']);
    }),
};

/* ---- 回転の中心 ---- */

interface Rot {
  deg: number;
  s: 'l' | 'r';
}
function rotPts(p: Rot): { O: P2; a: [P2, P2, P2]; b: [P2, P2, P2]; h: number } {
  const o: P2 = [0, 0],
    k = p.s === 'l' ? 1 : -1,
    base = 90 - (k * p.deg) / 2;
  const f = (d: number): [P2, P2, P2] => [polar(o, 104, d - k * 6), polar(o, 60, d + k * 24), polar(o, 60, d - k * 32)];
  const a = f(base),
    b = f(base + k * p.deg),
    h = 228;
  const q = fitTo([o, ...a, ...b] as P2[], { x0: 34, y0: 34, x1: 309, y1: h - 30 }, 1.7);
  return { O: q[0], a: [q[1], q[2], q[3]], b: [q[4], q[5], q[6]], h };
}
export const rotc: Sub<Rot> = {
  kind: {
    k: 'rotc',
    name: '回転の中心',
    group: '条件に合う点',
    sub: '回転移動の中心を見つける',
    form: '△ABC を、{a}に {0}° 回転させたら\n△A′B′C′ になった。回転の中心O は？',
    f: [numField('回転の角')],
    o: [{ name: '回る向き', items: [{ v: 'l', t: '反時計回り' }, { v: 'r', t: '時計回り' }] }],
    ex: [vals('rotc', [90], ['l']), vals('rotc', [120], ['r']), vals('rotc', [180], ['l'])],
  },
  read: (v) => ({ deg: num(v, 0, '回転の角', 40, 180, '°', '2つの三角形を、はっきり分けて図にかくため'), s: rOpt(v, 0, ['l', 'r']) }),
  pad(p) {
    const { a, b, h } = rotPts(p);
    const g = (t: P2[]): P2 => [(t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3];
    const ga = g(a),
      gb = g(b);
    return new Pad(h, [area('t1', a, 'a', { line: true, fill: 0.16 }), area('t2', b, 'c', { line: true, fill: 0.16 }), ...a.map((q, i) => pt(NM[i], q, { bare: true, dir: dirOf(ga, q) })), ...b.map((q, i) => pt(`${NM[i]}′`, q, { id: `${NM[i]}2`, bare: true, dir: dirOf(gb, q) }))], '三角形ABC と、それを回転させた三角形A′B′C′');
  },
  text: (p) => `${p.deg}° 回転させた図形から、回転の中心を見つける`,
  ask: (p) => ({ text: `$△A′B′C′$ は、$△ABC$ を、ある点 $O$ を中心に${p.s === 'l' ? '反時計' : '時計'}回りに ${M(dg(p.deg))} 回転させたもの。**回転の中心** $O$ を作図しよう。` }),
  start: () => '回転の中心O を見つける',
  solve(p) {
    const w = new Work(this.pad(p)),
      { O, a, b } = rotPts(p);
    w.start('回転しても、**中心からのきょり** は変わらない', { label: '問題の図', desc: 'この性質を使って、$O$ の場所をさがす。まず、$O$ から同じきょりにある点を見つけよう', goal: this.start(p) });
    w.group('対応する点を結ぶ', '回る前と後の点を、組にする', '$A$ と $A′$、$B$ と $B′$ を結ぶ', choose('$O$ から同じきょりにあるのは、どの2点？', '$A$ と $A′$', [['$A$ と $B$', '同じ三角形の頂点どうしは、中心からのきょりが同じとはかぎらないよ'], ['$A$ と $B′$', '$A$ が移った先の点は、どれかな？']]));
    w.hand('$A$ と $A′$、$B$ と $B′$ を結ぶ', w.act([rule('l1', a[0], b[0], 'g', 'line'), rule('l2', a[1], b[1], 'g', 'line')]), { label: '対応する点を結ぶ', desc: '回っただけだから $OA=OA′$、$OB=OB′$。$O$ は、どちらの組の2点からも、等しいきょりにある' });
    doPB(w, np('A', a[0]), np('A′', b[0]), { id: 'k1', pen: 'b', s: 30, avoid: O, why: Y.spin(), label: 'AA′ の垂直二等分線', quiz: choose('$A$ と $A′$ から等しいきょりの点は、どの線の上？', NAMES.pb('A', 'A′'), [['$∠A$ の二等分線', '$A$ と $A′$ という「2つの点」から等しい所をさがしているよ'], ['直線 $AA′$', '直線 $AA′$ の上で等しいのは、まん中の1点だけだね']]) });
    doPB(w, np('B', a[1]), np('B′', b[1]), { id: 'k2', pen: 'd', s: 26, avoid: O, label: 'BB′ の垂直二等分線', quiz: choose('中心を1つに決めるには、次に何をする？', '$BB′$ の垂直二等分線もかく', [p.deg === 180 ? ['1本めの線の、まん中をとる', '線の長さは、紙に合わせてかいただけ。まん中に意味はないよ'] : ['1本めの線と $AA′$ の交点を中心にする', 'そこを中心にすると、$A$ は $A′$ に重なっても、向きや、ほかの点が合わないよ'], ['$AB′$ の垂直二等分線をかく', '$A$ と $B′$ は、対応する点ではないね']]) });
    w.group('交点が中心', '2本の線の交点を、中心と決める', '2本の垂直二等分線の交点が $O$', choose('交点 $O$ について、正しいのは？', '$OA=OA′$ で、$OB=OB′$', [['$OA=OB$', '$A$ と $B$ は、対応する点ではないよ'], ['$O$ は、三角形の中にある', '回転の中心は、図形の外にあってもよいよ']]));
    w.hand('2本の線の交点を $O$ とする', w.show({ add: [pt('O', O, { pen: 'e', r: 5.2 })], alt: '2本の垂直二等分線の交点が回転の中心O' }), { label: '交点が中心', desc: '$A$ の組にも、$B$ の組にも合う点は、ここだけ', why: Y.bothLines() });
    w.note([eq('∠AOA′', dg(p.deg)), ctr('OA=OA′')], w.show({ add: [eqs('e1', O, a[0], 1, 'e'), eqs('e2', O, b[0], 1, 'e'), ...(p.deg < 180 ? [an('k', a[0], O, b[0], { pen: 'e', r: 24, v: dg(p.deg) })] : [])], alt: `OA と OA′ は同じ長さで、その間の角は ${p.deg}度` }), { label: '回転をたしかめる', desc: `$O$ のまわりに ${M(dg(p.deg))} 回すと、$A$ が $A′$ に重なる` });
    return w.done({ answer: '線分 $AA′$、$BB′$ の垂直二等分線の交点 $O$ が **回転の中心**', check: `線分 $CC′$ の垂直二等分線もかいてみよう。同じ点 $O$ を通る。`, doneGoal: '回転の中心が見つかった！' });
  },
  make: (t) => vals('rotc', [t.pick([60, 70, 75, 80, 90, 90, 100, 110, 120, 130, 135])], [t.pick(['l', 'r'])]),
};

/* ---- 対称の軸 ---- */

interface Axis {
  tilt: number;
}
function axisPts(p: Axis): { a: [P2, P2, P2]; b: [P2, P2, P2]; X: P2; Y: P2; h: number } {
  const h = 228,
    u = polar([0, 0], 1, p.tilt),
    n = polar([0, 0], 1, p.tilt + 90);
  const f = (side: number, along: number): P2 => [u[0] * along + n[0] * side, u[1] * along + n[1] * side];
  const t: [number, number][] = [
    [46, 34],
    [102, 10],
    [38, -40],
  ];
  const q = fitTo([...t.map(([s, l]) => f(s, l)), ...t.map(([s, l]) => f(-s, l)), [0, 0], u] as P2[], { x0: 40, y0: 32, x1: 303, y1: h - 32 }, 1.35);
  return { a: [q[0], q[1], q[2]], b: [q[3], q[4], q[5]], X: q[6], Y: q[7], h };
}
export const axis: Sub<Axis> = {
  kind: {
    k: 'axis',
    name: '対称の軸',
    group: '条件に合う点',
    sub: '線対称な2つの図形から、軸を見つける',
    form: '△ABC と △A′B′C′ は、線対称。\n対称の軸を作図する\n（軸のかたむき {0}°）',
    f: [numField('軸のかたむき')],
    ex: [vals('axis', [90]), vals('axis', [60]), vals('axis', [110])],
    note: 'かたむきは、図をかくために使う。$90°$ で、軸はたてになる',
  },
  read: (v) => ({ tilt: num(v, 0, '軸のかたむき', 0, 180, '°', '180° で、もとの向きにもどるため') }),
  pad(p) {
    const { a, b, h } = axisPts(p);
    const g = (t: P2[]): P2 => [(t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3];
    const ga = g(a),
      gb = g(b);
    return new Pad(h, [area('t1', a, 'a', { line: true, fill: 0.16 }), area('t2', b, 'c', { line: true, fill: 0.16 }), ...a.map((q, i) => pt(NM[i], q, { bare: true, dir: dirOf(ga, q) })), ...b.map((q, i) => pt(`${NM[i]}′`, q, { id: `${NM[i]}2`, bare: true, dir: dirOf(gb, q) }))], '三角形ABC と、それを折り返した三角形A′B′C′');
  },
  text: (p) => `線対称な2つの三角形の、対称の軸（かたむき ${p.tilt}°）`,
  ask: () => ({ text: '$△ABC$ と $△A′B′C′$ は、ある直線で折ると、ぴったり重なる。\nその直線（**対称の軸**）を作図しよう。' }),
  start: () => '折ると重なる線（対称の軸）をかく',
  solve(p) {
    const w = new Work(this.pad(p)),
      { a, b } = axisPts(p),
      m = mid(a[1], b[1]);
    w.start('折ると、2つの三角形が **ぴったり重なる** 線をさがす', { label: '問題の図', desc: '三角形ぜんぶを見なくてもよい。折って重なる「点の組」が1つあれば、軸は決まる', goal: this.start(p) });
    w.group('対応する点を結ぶ', '折ると重なる2点を、組にする', '$A$ と $A′$ を結ぶ', choose('軸を見つけるために、どの2点を使う？', '$A$ と $A′$', [
      ['$A$ と $B$', '同じ三角形の頂点どうしは、折っても重ならないよ'],
      ['$A$ と $B′$', '折ったとき、$A$ が重なる点は、どれかな？'],
    ]));
    w.hand('$A$ と $A′$ を結ぶ', w.act([rule('l1', a[0], b[0], 'g', 'line')]), { label: '対応する点を結ぶ', desc: '$A$ と $A′$ は、折ると重なる点。対称の軸から、同じきょりにある' });
    doPB(w, np('A', a[0]), np('A′', b[0]), {
      id: 'ans',
      pen: 'b',
      look: 'ans',
      label: 'AA′ の垂直二等分線',
      quiz: choose('$A$ と $A′$ が重なるのは、どの線で折ったとき？', NAMES.pb('A', 'A′'), [
        ['直線 $AA′$', 'その線で折っても、$A$ は動かないよ'],
        ['$A$ を通る、$AA′$ の垂線', '折り目が $A$ の所にあると、$A$ は動かない。$A$ と $A′$ の、どこで折ればよいかな？'],
      ]),
      why: { ...Y.fold('A', 'A′'), title: 'なぜ、対称の軸が垂直二等分線なの？' },
    });
    w.group('ほかの点でたしかめる', '$B$ と $B′$ も重なるか、たしかめる'.replace(/\$/g, ''), '$B$ と $B′$ を結んで、軸との関係を見る', choose('$BB′$ は、対称の軸とどう交わる？', '垂直に交わって、軸の所で2等分される', [
      ['垂直に交わるが、2等分はされない', '$B$ と $B′$ も、折ると重なる2点だよ。軸までの長さは、どうなる？'],
      ['軸と平行で、交わらない', '$B$ と $B′$ は、軸をはさんで反対がわにあるよ'],
    ]));
    w.note([ctr('BB′⊥"対称の軸"')], w.show({ add: [eqs('e1', a[1], m, 2, 'c'), eqs('e2', m, b[1], 2, 'c'), square('sq', b[1], m, at(m, to(axisPts(p).X, axisPts(p).Y), 20))], alt: 'BB′ は、対称の軸と垂直に交わり、軸で2等分される' }), { label: 'ほかの点でたしかめる', desc: '軸から $B$ までと、$B′$ までの長さも等しい。だから、折ると重なる', why: Y.oneAxis() });
    return w.done({ answer: '線分 $AA′$ の垂直二等分線が **対称の軸**', check: '線分 $CC′$ の垂直二等分線もかいてみよう。同じ直線になる。', doneGoal: '対称の軸がかけた！' });
  },
  make: (t) => vals('axis', [t.pick([90, 90, 60, 65, 70, 75, 80, 100, 105, 110, 115, 120])]),
};
