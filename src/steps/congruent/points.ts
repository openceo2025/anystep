/* まとめ：この単元の大切なこと9つ。
 * 動かせる図（lab）は4つ。「決めた3つで、三角形が1つに決まるか」と「形が変わっても証明は使えるか」を、自分の指で確かめられる。 */
import { RAD, dirOf, dist, lerpP, polar, sub, add, type P2 } from '../../figure/geom.ts';
import { ang, angTxt, circ, dotp, poly, seg, txt, vtx, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { left, say } from '../../kit/line.ts';
import { ProofFig, altOf, answerOf, marksOf, type Mark, type Move, type Proof } from '../../kit/proof.ts';
import type { Point } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { figOf } from './figs.ts';
import { exOf, plainText, setup, type Setup } from './pf.ts';
import { lay, moved, placeTwo, shapeEls, sheet, sideLab, triOf, type AngMark, type Shape2, type SideMark } from './two.ts';

const cm = (x: number): string => `${Math.round(x * 10) / 10}`;

/* ---- 1 合同と、対応する順 ---- */
const PEN3: Pen[] = ['a', 'b', 'c'];
const H1 = 196;
function pairFig(): [Shape2, Shape2] {
  const t = triOf(5.2, 7, 6).ps;
  const [a, b] = placeTwo(t, moved(t, 'turn', 150), H1);
  return [
    { ps: a, nm: ['A', 'B', 'C'], vp: PEN3, pen: 'a', fill: 0.16 },
    { ps: b, nm: ['D', 'E', 'F'], vp: PEN3, pen: 'b', fill: 0.2 },
  ];
}
const LAY1 = lay(H1, '△ABC と、向きのちがう △DEF', ...pairFig());

/* ---- 2 三角形の合同条件（3つの絵） ---- */
function condCards(): Scene {
  const el: El[] = [];
  const mk = (n: number): SideMark => ({ tick: n, pen: 'c', line: true });
  const an = (n: number): AngMark => ({ n, pen: 'c' });
  const C: { s: (SideMark | null)[]; g: (AngMark | null)[]; t: string[] }[] = [
    { s: [mk(1), mk(2), mk(3)], g: [], t: ['3組の辺'] },
    { s: [mk(1), mk(2), null], g: [null, an(1), null], t: ['2組の辺と', 'その間の角'] },
    { s: [null, mk(1), null], g: [null, an(1), an(2)], t: ['1組の辺と', 'その両端の角'] },
  ];
  const T = triOf(5.4, 7, 6).ps;
  const k = 78 / dist(T[1], T[2]),
    mx0 = (T[1][0] + T[2][0]) / 2;
  C.forEach((c, i) => {
    const cx = 58 + i * 113.5;
    if (i) el.push(seg(`sp${i}`, [cx - 56.7, 14], [cx - 56.7, 204], { pen: 'g', w: 1, dash: true, enter: 'none' }));
    [132, 58].forEach((y, j) => {
      const ps = T.map((p): P2 => [cx + (p[0] - mx0) * k, y + (p[1] - T[1][1]) * k]);
      el.push(...shapeEls(`c${i}${j}`, { ps, nm: ['A', 'B', 'C'], bare: true, pen: j ? 'b' : 'a', fill: 0.16, s: c.s, g: c.g }));
    });
    c.t.forEach((x, j) => el.push(txt(`t${i}${j}`, [cx, c.t.length > 1 ? 30 - 17 * j : 21], x, { size: 13, enter: 'none' })));
  });
  return sheet(206, '3つの合同条件の図。3組の辺。2組の辺とその間の角。1組の辺とその両端の角', el);
}

/* ---- 3 3辺の長さを決めると ---- */
const BC3 = 7,
  U3 = 20,
  B3: P2 = [101, 36],
  C3: P2 = [241, 36];
const NAME_AT: P2 = [171, 90];
function base(b: P2, c: P2, len: number): El[] {
  return [seg('bc', b, c, { pen: 'c', w: 3, enter: 'none' }), sideLab('bcl', b, c, `${len}'cm'`, NAME_AT, { pen: 'c', enter: 'none' }), vtx('B', b, 'B', NAME_AT, { size: 15, d: 15 }), vtx('C', c, 'C', NAME_AT, { size: 15, d: 15 })];
}
function threeSides(a: number, c: number): Scene {
  /* a＝AB、c＝CA。B と C から、コンパスで円をかく */
  const x = (a * a + BC3 * BC3 - c * c) / (2 * BC3),
    y2 = a * a - x * x,
    ok = y2 > 1e-9;
  const el: El[] = [
    { k: 'arc', id: 'cb', c: B3, r: a * U3, a0: -8, a1: 112, pen: 'a', w: 1.8, o: 0.75 },
    { k: 'arc', id: 'cc', c: C3, r: c * U3, a0: 68, a1: 188, pen: 'd', w: 1.8, o: 0.75 },
  ];
  /* 長さは、三角形の外がわに書く。三角形ができないときと、とても低いときは、線の上がわに（底の辺の長さと重ならないように） */
  const lab = (id: string, p: P2, q: P2, v: number, pen: Pen): El => sideLab(id, p, q, `${v}'cm'`, ok && y2 * U3 * U3 > 3600 ? NAME_AT : [171, -90], { pen, size: 14, box: true, enter: 'none' });
  if (ok) {
    const A: P2 = [B3[0] + x * U3, B3[1] + Math.sqrt(y2) * U3];
    el.push(poly('f', [A, B3, C3], { pen: 'b', fill: 0.18, line: false }), ...base(B3, C3, BC3), seg('ab', B3, A, { pen: 'a', w: 3 }), seg('ca', C3, A, { pen: 'd', w: 3 }), lab('abl', B3, A, a, 'a'), lab('cal', C3, A, c, 'd'));
    el.push(dotp('x', A, { pen: 'e', r: 5 }), vtx('A', A, 'A', [171, 36], { size: 15, d: 16, box: true }));
  } else {
    /* 円が届かない。コンパスの開きを、おたがいに向けて見せる */
    const P: P2 = polar(B3, a * U3, 24),
      Q: P2 = polar(C3, c * U3, 156);
    el.push(...base(B3, C3, BC3), seg('ab', B3, P, { pen: 'a', w: 2.4, dash: true }), seg('ca', C3, Q, { pen: 'd', w: 2.4, dash: true }), lab('abl', B3, P, a, 'a'), lab('cal', C3, Q, c, 'd'));
  }
  return sheet(212, `BC が ${BC3} cm、AB が ${a} cm、CA が ${c} cm。${ok ? '2つの円が交わって、三角形が1つできる' : '2つの円が交わらず、三角形ができない'}`, el);
}
function threeSay(a: number, c: number): string {
  const v = `$#a{AB=${a}'cm'}$、$#d{CA=${c}'cm'}$。`;
  if (a + c > BC3) return `${v}円の交わる所が、頂点 $A$。三角形は **1つに決まる**`;
  return `${v}$${a}+${c}$ は、$BC$ の $${BC3}'cm'$ ${a + c === BC3 ? 'と同じ。まっすぐに重なって' : 'より短い。円が届かず'}、三角形が **できない**`;
}

/* ---- 4 間の角でないと ---- */
const U4 = 19,
  BC4 = 8,
  G4 = 40,
  B4: P2 = [98, 36],
  C4: P2 = [250, 36];
/** 線 CA の上で、B から r cm の所（C からの長さ） */
function onRay(r: number): number[] {
  const f = BC4 * Math.cos(G4 * RAD),
    h = BC4 * Math.sin(G4 * RAD);
  if (r < h) return [];
  const m = Math.sqrt(r * r - h * h);
  return [f - m, f + m].filter((x) => x > 0.05);
}
function twoSides(ab: number, w: number): Scene {
  const el: El[] = [];
  const names = (id: string, p: P2, v: string, pen?: Pen): El => vtx(id, p, v, [164, 40], { size: 15, d: 16, box: true, ...(pen ? { pen } : {}) });
  const deg = (o: P2, to: P2, end: P2): El[] => [ang('g', to, o, end, { pen: 'c', r: 24, fill: 0.2 }), angTxt('gt', to, o, end, `${G4}°`, { pen: 'c', size: 13, d: 40 })];
  if (w === 0) {
    const A = polar(B4, ab * U4, G4),
      E = polar(B4, 9.6 * U4, G4);
    el.push(poly('f1', [A, B4, C4], { pen: 'b', fill: 0.18, line: false }), seg('ray', B4, E, { pen: 'g', dash: true, w: 1.8 }), ...base(B4, C4, BC4), ...deg(B4, C4, E));
    el.push(seg('ab1', B4, A, { pen: 'a', w: 3 }), seg('ca1', C4, A, { w: 2.4 }), sideLab('abl', B4, A, `${ab}'cm'`, C4, { pen: 'a', size: 14, box: true }), dotp('x1', A, { pen: 'e', r: 5 }), names('A1', A, 'A'));
    return sheet(210, `BC が ${BC4} cm、AB が ${ab} cm、その間の ∠B が ${G4}°。三角形は1つに決まる`, el);
  }
  const L = onRay(ab),
    E = polar(C4, 12.9 * U4, 180 - G4);
  const P = L.map((x) => polar(C4, x * U4, 180 - G4));
  /* 円は、交わる所のまわりだけかく */
  const foot = polar(C4, BC4 * Math.cos(G4 * RAD) * U4, 180 - G4);
  const ds = P.length ? P.map((p) => dirOf(B4, p)) : [dirOf(B4, foot)];
  el.push({ k: 'arc', id: 'cb', c: B4, r: ab * U4, a0: Math.min(...ds) - (P.length ? 5 : 40), a1: Math.max(...ds) + (P.length ? 16 : 34), pen: 'a', w: 1.8, o: 0.8 });
  P.forEach((p, i) => el.push(poly(`f${i + 1}`, [p, B4, C4], { pen: i ? 'e' : 'b', fill: 0.16, line: false })));
  /* 小さいほうの三角形がつぶれて見えるときは、角の大きさを辺の下に書く（線に重なって読めなくなるため） */
  const tiny = L.length > 1 && L[0] < 2;
  const [arc, num] = deg(C4, B4, E);
  el.push(seg('ray', C4, E, { pen: 'g', dash: true, w: 1.8 }), ...base(B4, C4, BC4), arc, tiny ? txt('gt', C4, `${G4}°`, { pen: 'c', size: 13, dx: -20, dy: 15 }) : num);
  P.forEach((p, i) => {
    el.push(seg(`ab${i + 1}`, B4, p, { pen: 'a', w: 3 }), seg(`ca${i + 1}`, C4, p, { pen: i ? 'e' : 'b', w: 2 }));
  });
  if (P.length) el.push(sideLab('abl', B4, P[P.length - 1], `${ab}'cm'`, C4, { pen: 'a', size: 14, box: true }));
  else {
    const e = polar(B4, ab * U4, dirOf(B4, foot));
    el.push(seg('ab1', B4, e, { pen: 'a', w: 2.4, dash: true }), sideLab('abl', B4, e, `${ab}'cm'`, C4, { pen: 'a', size: 14, box: true }));
  }
  P.forEach((p, i) => el.push(dotp(`x${i + 1}`, p, { pen: 'e', r: 5 }), names(`A${i + 1}`, p, P.length > 1 ? (i ? 'A′' : 'A') : 'A')));
  return sheet(210, `BC が ${BC4} cm、AB が ${ab} cm、間にない ∠C が ${G4}°。できる三角形は ${P.length}個`, el);
}
function twoSay(ab: number, w: number): string {
  if (w === 0) return `$∠B$ は、$AB$ と $BC$ の **間の角**。点 $A$ の場所は1か所だから、三角形は **1つに決まる**`;
  const n = onRay(ab).length;
  if (n === 0) return `$∠C$ は、間の角ではない。$AB$ が短くて線に届かず、三角形が **できない**`;
  if (n === 2) return '$∠C$ は、間の角ではない。円と線が2か所で交わって、形のちがう三角形が **2つ** できる';
  return '$∠C$ は、間の角ではない。この長さなら1つだけれど、$AB$ を短くすると…';
}

/* ---- 5・6・8 証明の図 ---- */
const mustP = (s: Setup): Proof => {
  if (!s.proof) throw new Error('まとめの例は、証明できるものにする');
  return s.proof;
};
interface Ex {
  s: Setup;
  p: Proof;
  F: ProofFig;
  /** i 番目のまとまりまで進んだ図 */
  at: (i: number, tri?: boolean) => Scene;
  show: (marks: Mark[], tri?: boolean) => Scene;
}
function exProof(fig: string, hs: string[], goal: string): Ex {
  const s = setup(figOf(fig), '', hs, goal),
    p = mustP(s);
  const F = new ProofFig(s.d);
  const T = p.moves.find((m) => m.k === 'cong')!.f;
  const show = (marks: Mark[], tri = false): Scene => F.scene({ alt: altOf(s.d, plainText(s.shape.intro), marks), marks, ...(tri ? { tri: [T.a, T.b!] as const } : {}) });
  return { s, p, F, show, at: (i, tri) => show(marksOf(p, i), tri) };
}
const E1 = exProof('cross', ['ao', 'co'], 'sd');
const E2 = exProof('trap', ['mi'], 'ad');
/** 証明が1行ずつできていくようす */
const writePlay = (): Scene[] => E1.p.moves.map((_m: Move, i) => E1.at(i, i > 0)).slice(1);
/** 結論からさかのぼるようす */
function planPlay(): Scene[] {
  const { p, show } = E2;
  const goal: Mark = { f: p.goal, role: 'goal', hot: true, ask: true },
    G = marksOf(p);
  const all = marksOf(p, p.moves.findIndex((m) => m.k === 'cong') - 1, { hot: false });
  return [show([goal]), show([goal], true), show([...G, { ...goal, hot: false }], true), show([...all.map((m) => (m.role === 'found' ? { ...m, hot: true } : m)), { ...goal, hot: false }], true)];
}

/* ---- 7 かくれた材料 ---- */
function hidden(): Scene {
  const el: El[] = [];
  const cell = (i: number): P2 => [57 + 114.5 * (i % 3), i < 3 ? 176 : 58];
  const line = (id: string, a: P2, b: P2, o: Partial<Parameters<typeof seg>[3]> = {}): El => seg(id, a, b, { w: 2, enter: 'none', ...o });
  const cap = (i: number, t: string): void => {
    const c = cell(i);
    el.push(txt(`t${i}`, [c[0], c[1] - 47], t, { size: 13, enter: 'none' }));
  };
  const at = (i: number, p: P2): P2 => add(cell(i), p);
  /* 共通な辺 */
  {
    const [a, b, c, d] = ([[0, 42], [-38, 2], [0, -30], [38, 2]] as P2[]).map((p) => at(0, p));
    el.push(poly('k1', [a, b, c], { pen: 'a', fill: 0.18, w: 1.8 }), poly('k2', [a, d, c], { pen: 'b', fill: 0.18, w: 1.8 }), seg('k3', a, c, { pen: 'd', w: 4.6, enter: 'none' }));
    cap(0, '共通な辺');
  }
  /* 共通な角 */
  {
    const [a, b, c, d, e] = ([[0, 42], [-38, -28], [38, -28], [-20.6, 4], [20.6, 4]] as P2[]).map((p) => at(1, p));
    el.push(poly('w1', [a, b, e], { pen: 'a', fill: 0.18, w: 1.8 }), poly('w2', [a, c, d], { pen: 'b', fill: 0.18, w: 1.8 }), ang('w3', b, a, c, { pen: 'd', r: 22, fill: 0.4, w: 2.6, enter: 'none' }));
    cap(1, '共通な角');
  }
  /* 対頂角 */
  {
    const [a, b, c, d, o] = ([[-40, 32], [40, -26], [-40, -26], [40, 32], [0, 3]] as P2[]).map((p) => at(2, p));
    el.push(line('x1', a, b), line('x2', c, d), line('x3', a, c), line('x4', d, b), ang('x5', a, o, c, { pen: 'd', r: 19, fill: 0.4, w: 2.6, enter: 'none' }), ang('x6', d, o, b, { pen: 'd', r: 19, fill: 0.4, w: 2.6, enter: 'none' }));
    cap(2, '対頂角');
  }
  /* 平行線の錯角 */
  {
    const [a, b, c, d] = ([[-42, 32], [30, 32], [-30, -26], [42, -26]] as P2[]).map((p) => at(3, p));
    el.push(seg('z1', a, b, { par: 1, w: 2, enter: 'none' }), seg('z2', c, d, { par: 1, w: 2, enter: 'none' }), line('z3', b, c), ang('z4', a, b, c, { pen: 'd', r: 21, fill: 0.4, w: 2.6, enter: 'none' }), ang('z5', d, c, b, { pen: 'd', r: 21, fill: 0.4, w: 2.6, enter: 'none' }));
    cap(3, '平行線の錯角');
  }
  /* 平行線の同位角 */
  {
    const p1 = at(4, [-42, 14]),
      p2 = at(4, [38, 14]),
      q1 = at(4, [-42, -24]),
      q2 = at(4, [38, -24]),
      s = at(4, [-28, -36]),
      e = at(4, [16, 40]);
    const x = (y: number): P2 => at(4, [-28 + ((y + 36) * 44) / 76, y]);
    el.push(seg('f1', p1, p2, { par: 1, w: 2, enter: 'none' }), seg('f2', q1, q2, { par: 1, w: 2, enter: 'none' }), line('f3', s, e), ang('f4', p2, x(14), e, { pen: 'd', r: 19, fill: 0.4, w: 2.6, enter: 'none' }), ang('f5', q2, x(-24), e, { pen: 'd', r: 19, fill: 0.4, w: 2.6, enter: 'none' }));
    cap(4, '平行線の同位角');
  }
  /* 円の半径 */
  {
    const o = at(5, [0, 3]),
      r = 34;
    el.push(circ('o1', o, r, { w: 1.8, enter: 'none' }));
    [20, 78, 200, 262].forEach((a, i) => el.push(seg(`o${i + 2}`, o, polar(o, r, a), { pen: 'd', w: 3.4, enter: 'none' })));
    el.push(dotp('o9', o, { r: 3.5, enter: 'none' }));
    cap(5, '同じ円の半径');
  }
  return sheet(228, '文に書いていなくても使える材料の図。共通な辺、共通な角、対頂角、平行線の錯角、平行線の同位角、同じ円の半径', el);
}

/* ---- 9 形を変えても ---- */
const O9: P2 = [171, 110],
  U9 = 14,
  A9 = 152;
function crossFig(a: number, c: number, w: number): { A: P2; B: P2; C: P2; D: P2 } {
  const A = polar(O9, a * U9, A9),
    C = polar(O9, c * U9, A9 + w);
  const op = (p: P2): P2 => sub([2 * O9[0], 2 * O9[1]], p);
  return { A, B: op(A), C, D: op(C) };
}
function anyFig(a: number, c: number, w: number): Scene {
  const { A, B, C, D } = crossFig(a, c, w);
  const el: El[] = [poly('t1', [A, O9, C], { pen: 'a', fill: 0.16, w: 2.4 }), poly('t2', [B, O9, D], { pen: 'b', fill: 0.18, w: 2.4 })];
  const half = (id: string, p: P2, n: number): El => {
    const e = Math.min(0.3, (3 + 2.3 * n) / dist(O9, p));
    return seg(id, lerpP(O9, p, 0.5 - e), lerpP(O9, p, 0.5 + e), { pen: 'c', tick: n, w: 2.6 });
  };
  el.push(half('a', A, 1), half('b', B, 1), half('c', C, 2), half('d', D, 2), ang('g1', A, O9, C, { pen: 'd', r: 20, fill: 0.16 }), ang('g2', B, O9, D, { pen: 'd', r: 20, fill: 0.16 }));
  el.push(seg('ac', A, C, { pen: 'e', w: 4.4 }), seg('bd', B, D, { pen: 'e', w: 4.4 }));
  const L = `${cm(dist(A, C) / U9)}'cm'`;
  el.push(sideLab('acl', A, C, L, O9, { pen: 'e', size: 14, box: true }), sideLab('bdl', B, D, L, O9, { pen: 'e', size: 14, box: true }));
  for (const [n, p] of [['A', A], ['B', B], ['C', C], ['D', D]] as const) el.push(vtx(`v${n}`, p, n, O9, { size: 15, d: n === 'A' || n === 'C' ? 21 : 16 }));
  /* O は、線の無い向き（2つの三角形の間）に書く */
  const m = (A9 + (A9 + w - 180)) / 2;
  el.push(txt('vO', O9, 'O', { dx: 15 * Math.cos(m * RAD), dy: -15 * Math.sin(m * RAD), size: 15 }));
  el.push(dotp('pa', A, { pen: 'k', r: 7 }), dotp('pc', C, { pen: 'k', r: 7 }));
  return sheet(220, `AB と CD が O で交わる図。AO と BO、CO と DO は等しい。AC と BD は、どちらも ${cm(dist(A, C) / U9)} cm`, el);
}

/* ---- 証明の型（早見表） ---- */
const FORM = answerOf(E1.p).map((x) => say(x));

export const points: Point[] = [
  {
    title: '合同は「ぴったり重なる」',
    text: 'ずらす・回す・裏返すで、ぴったり重なる図形を **合同** という。\n合同な図形は、**対応する辺の長さ** も **対応する角の大きさ** も等しい。\n「≡」を使うときは、**対応する頂点を同じ順** に書く。',
    lines: [left('△#a{A}#b{B}#c{C}≡△#a{D}#b{E}#c{F}')],
    lab: {
      params: [{ id: 't', name: '動かす', min: 0, max: 100, step: 1, init: 0, fmt: (v) => (v === 0 ? 'はじめ' : v === 100 ? '重なった' : '') }],
      scene: ({ t }) => LAY1(t / 100),
      say: ({ t }) => (t === 100 ? '**ぴったり重なった**。$#a{A}$ と $#a{D}$、$#b{B}$ と $#b{E}$、$#c{C}$ と $#c{F}$ が同じ場所にある' : t === 0 ? '2つの三角形は、向きがちがう。重なるかな？' : '回しながらずらしても、辺の長さと角の大きさは変わらない'),
      hint: 'つまみを右へ動かして、右の三角形を左の三角形に重ねてみよう',
    },
    warn: '頂点の順がちがうと、「ちがう辺が等しい」という意味になってしまう。',
    ex: vals('corr', [4, 5, 6], ['efd', 'de', 'turn']),
  },
  {
    title: '三角形の合同条件は3つ',
    text: '6つの辺と角を、ぜんぶ調べなくてもよい。次の **どれか1つ** が言えれば、2つの三角形は合同。',
    lines: [say('1．**3組の辺** が、それぞれ等しい'), say('2．**2組の辺とその間の角** が、それぞれ等しい'), say('3．**1組の辺とその両端の角** が、それぞれ等しい')],
    fig: condCards(),
    warn: '「それぞれ」「その間の」「その両端の」も、条件の大切な一部。言葉をぬかさずに書こう。',
    ex: vals('cond', [], ['ab', 'bc', 'bb', 'turn']),
  },
  {
    title: '3辺を決めると、1つに決まる',
    text: '$B$ と $C$ から、コンパスで円をかくと、交わる所が頂点 $A$ になる。\nだから、3辺の長さが同じ三角形は、だれがかいても **同じ形・同じ大きさ**。\n下がわにも交わる点があるけれど、裏返せば重なる。',
    lab: {
      params: [
        { id: 'a', name: '$AB$', min: 2, max: 8, step: 1, init: 5, fmt: (v) => `${v} cm` },
        { id: 'c', name: '$CA$', min: 2, max: 8, step: 1, init: 6, fmt: (v) => `${v} cm` },
      ],
      scene: ({ a, c }) => threeSides(a, c),
      say: ({ a, c }) => threeSay(a, c),
      hint: '長さを変えてみよう。三角形が **できない** のは、どんなときかな',
    },
    warn: '2つの辺の和が、残りの1辺より長くないと、三角形はできない。',
    ex: vals('one', [7, 5, 6], ['ab', 'ca']),
  },
  {
    title: '2組の辺と角は、「間の角」だけ',
    text: '角が2つの辺の **間** にあれば、三角形は1つに決まる。\n角が間に **ない** ときは、形のちがう三角形が2つできることがある。だから、合同条件に入っていない。',
    lab: {
      params: [
        { id: 'w', name: '$40°$ の角', min: 0, max: 1, step: 1, init: 1, fmt: (v) => (v === 0 ? '∠B' : '∠C') },
        { id: 'r', name: '$AB$', min: 3, max: 8, step: 1, init: 6, fmt: (v) => `${v} cm` },
      ],
      scene: ({ w, r }) => twoSides(r, w),
      say: ({ w, r }) => twoSay(r, w),
      hint: '$AB$ の長さを変えて、できる三角形の数を数えよう。角を $∠B$ にすると、どうなるかな',
    },
    warn: '3組の **角** が等しいだけでも、合同とはいえない。形が同じで、大きさのちがう三角形がある。',
    ex: vals('one', [8, 6, 40], ['ab', 'cc']),
  },
  {
    title: '仮定と結論',
    text: '「○○ ならば □□」という文の、「ならば」の前を **仮定**、後ろを **結論** という。\n**証明** は、仮定から出発して、すでに正しいと分かっていることだけを使い、結論を導くこと。',
    lines: [say('$#c{AO=BO}$、$#c{CO=DO}$ ならば $#e{AC=BD}$'), say('緑が **仮定**、赤が **結論**')],
    fig: E1.show([...marksOf(E1.p), { f: E1.p.goal, role: 'goal', hot: true, ask: true }]),
    warn: '図で「等しそうに見える」だけでは、理由にならない。結論を、証明のとちゅうで使うのも、いけない。',
    ex: vals('hyp', [], ['if1']),
  },
  {
    title: '合同を使った証明の書き方',
    text: '**①** 2つの三角形を書く\n**②** 等しい辺や角を3つ、理由をつけて書く\n**③** 合同条件を書く\n**④** 合同を ≡ で書く\n**⑤** 「対応する辺（角）は等しい」と書いて、結論',
    lines: FORM,
    play: writePlay(),
    warn: '等しい式も、≡ の式も、**対応する順** に書く。左がわはいつも同じ三角形、とそろえると、まちがえにくい。',
    ex: exOf(figOf('cross'), 'ao.co>sd'),
  },
  {
    title: '図にかくれた「等しい」',
    text: '問題の文に書いていなくても、理由をつけて使えるものがある。3つめの材料が足りないときは、ここをさがそう。',
    fig: hidden(),
    warn: '平行線の錯角と同位角は、2つの直線が **平行** と分かっているときだけ使える。',
    ex: exOf(figOf('kite'), 'ab.cb>bd'),
  },
  {
    title: '方針は、結論からさかのぼる',
    text: '**①** 結論の辺や角が入っている、2つの三角形をさがす。\n**②** 仮定から分かる「等しい」を、図に書きこむ。\n**③** 合同条件に **あと何が足りないか** を考えて、図にかくれた「等しい」をさがす。',
    play: planPlay(),
    warn: '三角形が重なって見にくいときは、取り出して、同じ向きにならべてかいてみよう。',
    ex: exOf(figOf('trap'), 'mi>ad'),
  },
  {
    title: '証明は、どんな形でも使える',
    text: '証明で使うのは、仮定だけ。だから、仮定さえ合っていれば、**形や大きさを変えても** 成り立つ。\n長さをはかって確かめるだけでは、かいた図のことしか分からない。',
    lab: {
      params: [
        { id: 'a', name: '$AO$', min: 3, max: 8, step: 0.5, init: 7, fmt: (v) => `${v} cm` },
        { id: 'c', name: '$CO$', min: 3, max: 5.5, step: 0.5, init: 5, fmt: (v) => `${v} cm` },
        { id: 'w', name: '$∠AOC$', min: 40, max: 110, step: 1, init: 64, fmt: (v) => `${v}°` },
      ],
      scene: ({ a, c, w }) => anyFig(a, c, w),
      say: ({ a, c, w }) => {
        const { A, C } = crossFig(a, c, w);
        return `$AC=BD=#e{${cm(dist(A, C) / U9)}'cm'}$。形が変わっても、**いつも等しい**`;
      },
      drag: [
        { id: 'pa', move: (q) => ({ a: dist(O9, q) / U9 }) },
        {
          id: 'pc',
          move: (q) => ({ c: dist(O9, q) / U9, w: (dirOf(O9, q) - A9 + 720) % 360 }),
        },
      ],
      hint: '黒い点を動かしてみよう。$AO=BO$、$CO=DO$ のままで、形だけが変わる',
    },
    warn: 'この考え方で、はかれない長さを求めたり、作図が正しいわけを説明したりできる。',
    ex: vals('gen', [], ['c', 'len']),
  },
];
