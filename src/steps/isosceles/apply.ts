/* 二等分線と長さの応用。2つの二等分線の交点を通る平行線（まわりの長さ）と、直角三角形の合同でわかる「点と直線の距離」（面積）。 */
import { Q, qadd, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { angleScene, carry, wedge, type AngSpec, type LineSpec } from '../../figure/anglefig.ts';
import { dist, foot, meet, mid, polar, type P2 } from '../../figure/geom.ts';
import { dim, poly, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { nMx } from '../../math/num.ts';
import { cm } from './basic.ts';
import { ln, nms, place } from './chain.ts';
import { G_MIX, G_RT, M, half, ngv, num, numField, rLen, twice, type Sub } from './base.ts';

const cm2 = (q: Rat): string => `${nMx(q, true)}'cm²'`;

/* ---------------- 2つの二等分線の交点を通る平行線：まわりの長さ ---------------- */
interface PeriP {
  ab: Rat;
  ac: Rat;
}
function periGeo(p: PeriP): Record<string, P2> {
  /* BC の長さは、答えに関係しない。∠A を 72° にして、見やすい形にする。長さのちがいすぎる三角形は、少しだけ形を整える */
  const k = Math.min(1.6, Math.max(0.62, num(p.ac) / num(p.ab)));
  const A: P2 = [0, 0],
    B0 = polar(A, 1, 234),
    C0 = polar(A, k, 306);
  /* BC を水平にする */
  const tilt = Math.atan2(C0[1] - B0[1], C0[0] - B0[0]);
  const turn = (q: P2): P2 => [q[0] * Math.cos(tilt) + q[1] * Math.sin(tilt), -q[0] * Math.sin(tilt) + q[1] * Math.cos(tilt)];
  const B = turn(B0),
    C = turn(C0);
  const a = dist(B, C),
    s = a + k + 1;
  const I: P2 = [(a * A[0] + k * B[0] + C[0]) / s, (a * A[1] + k * B[1] + C[1]) / s],
    I2: P2 = [I[0] + 1, I[1]];
  return place('ABCIDE', [A, B, C, I, meet(A, B, I, I2)!, meet(A, C, I, I2)!], { x0: 40, y0: 30, x1: 303, y1: 192 });
}
interface PeriFig {
  /** 印をつけた数（1 二等分線、2 左の錯角、3 左の二等辺、4 右の錯角、5 右の二等辺、6 まわりを写す） */
  st: number;
  /** DI と EI を、DB と EC に重なるまで回す（0〜1） */
  k?: number;
  blank?: boolean;
}
function periFig(p: PeriP, o: PeriFig): Scene {
  const P = periGeo(p),
    { st } = o,
    blank = o.blank;
  const mark = (id: string, k: string, on: number, v: string, pen: 'a' | 'd'): AngSpec[] => (st >= on ? [{ id, w: wedge(P[k[0]], P[k[1]], P[k[2]]), v, pen, ...(st === on ? { hot: true } : {}) }] : []);
  const L = (id: string, a: string, b: string, on: boolean, pen: 'b' | 'c' | 'e'): LineSpec => ({ id, a: P[a], b: P[b], ...(on ? { pen, w: 4 } : {}) });
  const left = st >= 3,
    right = st >= 5,
    all = st >= 6;
  const els: El[] = [
    dim('dab', P.B, P.A, blank ? '①' : cm(p.ab), { off: 24, pen: 'k', size: 14 }),
    dim('dac', P.A, P.C, blank ? '②' : cm(p.ac), { off: 24, pen: 'k', size: 14 }),
  ];
  if (o.k !== undefined) {
    /* 横の線が、D・E を中心に回って、辺の上に重なる */
    const swing = (D: P2, from: P2, to: P2): P2 => {
      const a0 = Math.atan2(from[1] - D[1], from[0] - D[0]);
      let d = Math.atan2(to[1] - D[1], to[0] - D[0]) - a0;
      if (d > Math.PI) d -= 2 * Math.PI;
      if (d < -Math.PI) d += 2 * Math.PI;
      const a = a0 + d * o.k!,
        r = dist(D, from);
      return [D[0] + r * Math.cos(a), D[1] + r * Math.sin(a)];
    };
    els.push(seg('sw1', P.D, swing(P.D, P.I, P.B), { pen: 'b', w: 5 }), seg('sw2', P.E, swing(P.E, P.I, P.C), { pen: 'c', w: 5 }));
  }
  return angleScene({
    h: 218,
    back: [
      ...(st === 0 ? [poly('ade', [P.A, P.D, P.E], { pen: 'e', fill: 0.1, line: false })] : []),
      ...(left && !all ? [poly('t1', [P.D, P.B, P.I], { pen: 'b', fill: 0.14, line: false })] : []),
      ...(right && !all ? [poly('t2', [P.E, P.C, P.I], { pen: 'c', fill: 0.14, line: false })] : []),
    ],
    lines: [
      L('ad', 'A', 'D', st === 0 || all, 'e'),
      L('db', 'D', 'B', left, 'b'),
      L('ae', 'A', 'E', st === 0 || all, 'e'),
      L('ec', 'E', 'C', right, 'c'),
      ...(st === 0 ? [{ ...L('di', 'D', 'I', true, 'e'), par: 1, parAt: 0.45 }, L('ie', 'I', 'E', true, 'e')] : [{ ...L('di', 'D', 'I', left, 'b'), par: 1, parAt: 0.45 }, L('ie', 'I', 'E', right, 'c')]),
      ln(P, 'BC', { par: 1, parAt: 0.85 }),
      ln(P, 'BI'),
      ln(P, 'CI'),
    ],
    angs: [...mark('b1', 'DBI', 1, '●', 'a'), ...mark('b2', 'IBC', 1, '●', 'a'), ...mark('c1', 'ECI', 1, '○', 'd'), ...mark('c2', 'ICB', 1, '○', 'd'), ...mark('b3', 'DIB', 2, '●', 'a'), ...mark('c3', 'EIC', 4, '○', 'd')],
    names: nms(P, { A: P.I, B: P.E, C: P.D, D: P.C, E: P.B, I: [P.I[0], P.I[1] + 30] }),
    els,
    alt: `三角形 ABC の、角 B と角 C の二等分線が点 I で交わり、I を通って BC に平行な直線が、AB と D、AC と E で交わる図${left ? '。DB と DI が等しい' : ''}${right ? '。EC と EI が等しい' : ''}`,
  });
}
export const peri: Sub<PeriP> = {
  kind: {
    k: 'peri',
    name: '二等分線とまわりの長さ',
    group: G_MIX,
    sub: '平行線で切り取った三角形',
    form: '△ABC の ∠B、∠C の二等分線の交点を I とし、\nI を通り BC に平行な直線と、\nAB、AC との交点を D、E とする。\nAB＝{0} cm、AC＝{1} cm のとき、\n△ADE のまわりの長さは？',
    f: [numField('AB の長さ'), numField('AC の長さ')],
    o: [],
    ex: [vals('peri', [8, 6]), vals('peri', [9, 7]), vals('peri', ['7.5', 6])],
    note: 'BC の長さは、分からなくてよい',
  },
  read: (v) => ({ ab: rLen(v, 0, 'AB の長さ'), ac: rLen(v, 1, 'AC の長さ') }),
  fig: (p, blank) => periFig(p, { st: 0, blank }),
  text: () => '2つの二等分線と平行線：△ADE のまわりの長さ',
  ask: (p) => ({ text: `$△ABC$ で、$∠B$ と $∠C$ の二等分線の交点を $I$ とする。$I$ を通り $BC$ に平行な直線と、$AB$、$AC$ との交点を、それぞれ $D$、$E$ とする。\n$AB=${cm(p.ab)}$、$AC=${cm(p.ac)}$ のとき、$△ADE$ のまわりの長さを求めよう。` }),
  start: () => '△ADE のまわりの長さを求める',
  solve(p) {
    const b = steps(),
      sum = qadd(p.ab, p.ac),
      f = (st: number): Scene => periFig(p, { st });
    b.start(eq('#e{"まわりの長さ"}', 'AD+DE+EA'), { label: '問題の図', goal: '△ADE のまわりの長さを求める', desc: '赤い線の長さ。$DE$ の長さは分からない。**同じ長さの、べつの線**をさがそう', fig: f(0) });
    b.add([ctr('#a{∠DBI}=#a{∠IBC}'), ctr('#d{∠ECI}=#d{∠ICB}')], {
      label: '二等分線の印をつける',
      goal: '等しい角に、同じ印をつける',
      desc: '$∠B$ の半分を ●、$∠C$ の半分を ○ にする',
      fig: f(1),
      quiz: choose('$BI$ が $∠B$ の二等分線だから、等しいのは？', '$∠DBI$ と $∠IBC$', [
        ['$DI$ と $IE$', '二等分線が2つに分けるのは **角**。$I$ が $DE$ のまん中とはかぎらないよ'],
        ['$∠IBC$ と $∠ICB$', '$∠B$ と $∠C$ は、べつの角。同じ大きさとはかぎらないよ'],
      ]),
      why: why('なぜ、長さの問題で角を見るの？', '**等しい角** が2つある三角形を見つければ、**等しい辺** が見つかるから。', [{ lines: [eq('"等しい角が2つ"', '"等しい辺が2つ"', '→')], note: '長さの分からない $DI$ を、同じ長さの辺に取りかえる作戦' }], '● と ○ は、大きさがちがう。同じ印にしないこと。'),
    });
    b.add(ctr('#a{∠DIB}=#a{∠IBC}'), {
      label: '錯角に印をつける',
      goal: '平行線から、● をもう1つ見つける',
      desc: '$DE//BC$ で、錯角は等しい。3つめの ● がつく',
      fig: f(2),
      tween: carry(f(1), f(2), [{ id: 'b3', from: 'b2', via: 'slide-turn', spin: 180 }]),
      ms: 2000,
      quiz: choose('$DE//BC$ から、$∠IBC$ と等しい角は？', '$∠DIB$', [
        ['$∠EIC$', '$∠IBC$ の錯角は、線分 $BI$ をはさんだ反対がわ。$CI$ の角ではないよ'],
        ['$∠ADI$', '$∠ADI$ は、$∠B$ **ぜんたい** の同位角だよ'],
      ]),
      why: why('なぜ、錯角は等しいの？', '平行な2直線に $BI$ が交わると、$I$ と $B$ に **同じ傾きの角** ができる。', [{ fig: f(2), note: '$∠IBC$ を $BI$ にそってすべらせ、半回転させると、$∠DIB$ にぴったり重なる' }]),
    });
    b.add([ctr('∠DBI=∠DIB'), ctr('#b{DB}=#b{DI}')], {
      label: '左の二等辺三角形',
      goal: '2つの角が等しい三角形を見つける',
      desc: '$△DBI$ は ● が2つ。だから、向かいの辺が等しい**二等辺三角形**',
      fig: f(3),
      quiz: choose('$△DBI$ で、等しい2つの辺は？', '$DB$ と $DI$', [
        ['$DB$ と $BI$', '等しい角の **向かい** を見よう。$∠DIB$ の向かいは $DB$。$∠DBI$ の向かいは？'],
        ['$DI$ と $BI$', '$BI$ は、2つの ● にはさまれた辺。これが底辺だよ'],
      ]),
      why: why('なぜ、角が等しいと、辺も等しいの？', '$D$ の角を2等分する線で折ると、2つの ● が重なり、$DB$ と $DI$ も重なる。', [{ lines: [eq('∠DBI=∠DIB', 'DB=DI', '→')], note: '2つの角が等しい三角形は、二等辺三角形' }], '等しい辺は、等しい角の**向かいの辺**。'),
    });
    b.add(ctr('#d{∠EIC}=#d{∠ICB}'), {
      label: '右がわも、同じように',
      goal: '右の三角形でも、等しい角をさがす',
      desc: '$DE//BC$ で、こんどは $CI$ をはさんだ錯角。3つめの ○ がつく',
      fig: f(4),
      tween: carry(f(3), f(4), [{ id: 'c3', from: 'c2', via: 'slide-turn', spin: 180 }]),
      ms: 2000,
    });
    b.add([ctr('∠ECI=∠EIC'), ctr('#c{EC}=#c{EI}')], {
      label: '右の二等辺三角形',
      goal: '右にも、二等辺三角形を見つける',
      desc: '$△ECI$ は ○ が2つ。だから、これも二等辺三角形',
      fig: f(5),
      quiz: choose('$△ECI$ で、等しい2つの辺は？', '$EC$ と $EI$', [
        ['$EC$ と $CI$', '等しい角の **向かい** を見よう。$∠EIC$ の向かいは $EC$。$∠ECI$ の向かいは？'],
        ['$EI$ と $DI$', 'この2つは、べつの三角形の辺。同じ長さとはかぎらないよ'],
      ]),
    });
    b.add([eq('"まわりの長さ"', 'AD+#b{DI}+#c{IE}+EA'), eq('', 'AD+#b{DB}+#c{EC}+EA')], {
      label: '同じ長さに取りかえる',
      goal: 'DE の2つの部分を、辺の上に写す',
      desc: '$DI$ を $DB$ に、$IE$ を $EC$ に取りかえる',
      fig: f(6),
      tween: (t) => (t >= 1 ? f(6) : periFig(p, { st: 5, k: t })),
      ms: 2200,
      quiz: choose('$DI$ と $IE$ は、何に取りかえられる？', '$DB$ と $EC$', [
        ['$AD$ と $AE$', '等しいと分かったのは、● と ○ の三角形の辺だよ'],
        ['$BI$ と $CI$', '$BI$ と $CI$ は、2つの二等辺三角形の **底辺** だよ'],
      ]),
      why: why('なぜ、取りかえてもいいの？', '長さが **等しい** 線だから。取りかえても、合計の長さは変わらない。', [{ play: [0, 0.5, 1].map((k) => periFig(p, { st: 5, k })), note: '横の線が、$D$ と $E$ を中心に回って、辺に重なる' }]),
    });
    b.add([eq('"まわりの長さ"', '(AD+DB)+(AE+EC)'), eq('', 'AB+AC')], {
      label: '辺 AB と AC にまとめる',
      goal: '赤とだいだい、赤と緑をつなぐ',
      desc: '$AD$ と $DB$ をつなぐと $AB$。$AE$ と $EC$ をつなぐと $AC$',
      quiz: choose('$AD+DB$ は、どの長さ？', '$AB$', [
        ['$DE$', '$D$ は、辺 $AB$ の上の点。$A→D→B$ と進むと？'],
        ['$2AD$', '$AD=DB$ とは、言えていないよ。$D$ は、まん中とはかぎらない'],
      ]),
    });
    b.add([eq('"まわりの長さ"', `${nMx(p.ab, true)}+${nMx(p.ac, true)}`), eq('', `#e{${cm(sum)}}`)], {
      label: '長さを入れて計算する',
      goal: 'AB と AC の長さをたす',
      desc: '$BC$ や $DE$ の長さが分からなくても、求められる',
      quiz: choose('$△ADE$ のまわりの長さは？', M(cm(sum)), ngv(sum, [
        [cm(half(sum)), half(sum), '半分にする所は、どこにも無いよ。$AB+AC$ のままでよい'],
        [cm(twice(sum)), twice(sum), '2倍にする所は、どこにも無いよ。$AB+AC$ のままでよい'],
        [cm(qadd(sum, Q(1))), qadd(sum, Q(1)), 'たし算を、もう一度たしかめよう'],
        [cm(p.ab), p.ab, 'それは $AB$ だけ。右がわの $AC$ もたそう'],
      ])),
    });
    return b.done({ answer: M(cm(sum)), check: `$DE=DB+EC$ だから、${M('AD+DE+EA=AB+AC')}。$BC$ の長さを使わなくても求められる`, doneGoal: 'まわりの長さが分かった' });
  },
  make: (t) => {
    const ab = t.ri(6, 14);
    return vals('peri', [ab, t.ri(Math.max(5, Math.ceil(ab * 0.7)), Math.min(15, Math.floor(ab * 1.4)))]);
  },
};

/* ---------------- 角の二等分線と、点と直線の距離：三角形の面積 ---------------- */
interface AreaP {
  ab: Rat;
  cd: Rat;
  ask: 'h' | 's';
}
/** ∠B の半分の角の正接 t。直角三角形では CD÷AB＝t(1−t²)÷(1＋t²)。この値には、いちばん大きい所（約 0.3）がある */
const TOP = Math.sqrt(Math.sqrt(5) - 2);
const ratioAt = (t: number): number => (t * (1 - t * t)) / (1 + t * t);
function areaGeo(p: AreaP): { P: Record<string, P2>; exact: boolean } {
  const r = num(p.cd) / num(p.ab);
  let lo = 0,
    hi = TOP;
  for (let i = 0; i < 60; i++) {
    const m = (lo + hi) / 2;
    if (ratioAt(m) < r) lo = m;
    else hi = m;
  }
  /* 細すぎる三角形は、見やすい形にしてかく */
  const min = Math.tan((18 * Math.PI) / 180),
    t = Math.max(lo, min);
  const B: P2 = [0, 0],
    C: P2 = [1, 0],
    A: P2 = [1, (2 * t) / (1 - t * t)],
    D: P2 = [1, t];
  return { P: place('ABCDH', [A, B, C, D, foot(D, A, B)], { x0: 40, y0: 34, x1: 290, y1: 190 }), exact: lo >= min };
}
interface AreaFig {
  /** 1 二等分線、2 垂線、3 合同、4 DH の長さ、5 面積 */
  st: number;
  /** BD で折っているとちゅう（0〜1） */
  k?: number;
  blank?: boolean;
}
function areaFig(p: AreaP, o: AreaFig): Scene {
  const { P } = areaGeo(p),
    { st, blank } = o,
    on = (n: number): { hot?: boolean } => (st === n ? { hot: true } : {});
  const goalLine = p.ask === 'h' && st >= 2;
  const back: El[] = [];
  if (p.ask === 's' && (st === 0 || st >= 5)) back.push(poly('abd', [P.A, P.B, P.D], { pen: 'e', fill: 0.12, line: false }));
  if (st === 3) back.push(poly('t1', [P.D, P.B, P.C], { pen: 'c', fill: 0.14, line: false }), poly('t2', [P.D, P.B, P.H], { pen: 'c', fill: 0.14, line: false }));
  if (o.k !== undefined) {
    /* C が H に重なるまで、BD を折り目にして折る */
    const M0 = mid(P.C, P.H),
      c = Math.cos(Math.PI * o.k);
    back.push(poly('t1', [P.D, P.B, P.C], { pen: 'c', fill: 0.08, line: false }), poly('flip', [P.D, P.B, [M0[0] + (P.C[0] - M0[0]) * c, M0[1] + (P.C[1] - M0[1]) * c]], { pen: 'c', fill: 0.3 }));
  }
  const h = st >= 4,
    out = Math.atan2(P.H[1] - P.D[1], P.H[0] - P.D[0]);
  /* DH の長さは、線の下がわ（B のほう）に、文字の分だけ離して書く */
  const m = mid(P.D, P.H),
    hp: P2 = [m[0] - 20 * Math.sin(out), m[1] + 20 * Math.cos(out)];
  return angleScene({
    h: 218,
    back,
    lines: [
      ln(P, 'AB', st >= 5 ? { pen: 'e', w: 4 } : {}),
      ln(P, 'BC'),
      { id: 'ad', a: P.A, b: P.D },
      { id: 'dc', a: P.D, b: P.C, ...(st >= 3 ? { pen: 'c' as const, w: 4 } : {}) },
      ln(P, 'BD', st === 3 ? { pen: 'c', w: 4 } : {}),
      ...(st >= 2 ? [{ id: 'dh', a: P.D, b: P.H, pen: (st >= 3 && !goalLine ? 'c' : goalLine ? 'e' : 'b') as 'b' | 'c' | 'e', w: st >= 3 ? 4 : 2.5, dash: st === 2 }] : []),
    ],
    ...(st < 2 ? { avoid: [[P.D, P.H]] as const } : {}),
    angs: [
      { id: 'rc', w: wedge(P.B, P.C, P.A), right: true, pen: 'g', ...on(3) },
      ...(st >= 1 && st < 4 ? [{ id: 'a1', w: wedge(P.A, P.B, P.D), v: '●', pen: 'a' as const, at: { d: 66 }, ...on(1) }, { id: 'a2', w: wedge(P.D, P.B, P.C), v: '●', pen: 'a' as const, at: { d: 66 }, ...on(1) }] : []),
      ...(st >= 2 ? [{ id: 'rh', w: wedge(P.B, P.H, P.D), right: true, pen: 'g' as const, ...on(3) }] : []),
    ],
    names: nms(P, { A: P.B, B: P.C, C: P.B, D: [P.D[0] - 30, P.D[1]], ...(st >= 2 ? { H: P.D } : {}) }),
    els: [
      ...(st !== 3 ? [dim('dab', P.B, P.A, blank ? '①' : cm(p.ab), { off: 46, pen: st >= 5 ? 'e' : 'k', size: 14 })] : []),
      txt('tcd', mid(P.D, P.C), blank ? '②' : cm(p.cd), { dx: 24, size: 14, pen: st >= 3 ? 'c' : 'k' }),
      ...(h ? [txt('tdh', hp, cm(p.cd), { size: 14, pen: p.ask === 'h' ? 'e' : 'c', bold: true })] : []),
    ],
    alt: `角 C が直角の三角形 ABC で、角 B の二等分線が辺 AC と D で交わる図${st >= 2 ? '。D から AB に垂線 DH をひいてある' : ''}${st >= 3 ? '。三角形 DBC と三角形 DBH が合同' : ''}`,
  });
}
export const area: Sub<AreaP> = {
  kind: {
    k: 'area',
    name: '二等分線と、直線までの距離',
    group: G_RT,
    sub: '直角三角形の合同で面積',
    form: '∠C＝90° の△ABC で、\n∠B の二等分線と AC の交点を D とする。\nAB＝{0} cm、CD＝{1} cm のとき、\n{a} は？',
    f: [numField('AB の長さ'), numField('CD の長さ')],
    o: [{ name: '求めるもの', items: [{ v: 's', t: '△ABD の面積' }, { v: 'h', t: '点 D と直線 AB の距離' }] }],
    ex: [vals('area', [10, 3], ['s']), vals('area', [12, 3], ['h']), vals('area', [15, 4], ['s'])],
    note: 'AB は、いちばん長い辺（斜辺）',
  },
  read(v) {
    const ab = rLen(v, 0, 'AB の長さ'),
      cd = rLen(v, 1, 'CD の長さ'),
      ask = rOpt(v, 0, ['s', 'h'] as const);
    if (num(cd) >= num(ab)) throw new UserError('AB は、斜辺（いちばん長い辺）です。CD より長くしてください');
    if (num(cd) / num(ab) > ratioAt(TOP)) throw new UserError('CD が長すぎて、この形の直角三角形がかけません。CD を、AB の 0.3 倍までにしてください');
    return { ab, cd, ask };
  },
  fig: (p, blank) => areaFig(p, { st: 0, blank }),
  text: (p) => `角の二等分線と直角三角形：${p.ask === 's' ? '△ABD の面積' : '点 D と直線 AB の距離'}`,
  ask: (p) => ({ text: `$∠C=90°$ の直角三角形 $ABC$ で、$∠B$ の二等分線と辺 $AC$ との交点を $D$ とする。\n$AB=${cm(p.ab)}$、$CD=${cm(p.cd)}$ のとき、${p.ask === 's' ? '$△ABD$ の面積' : '点 $D$ と直線 $AB$ との距離'}を求めよう。` }),
  start: (p) => (p.ask === 's' ? '△ABD の面積を求める' : '点 D と直線 AB の距離を求める'),
  solve(p) {
    const b = steps(),
      { exact } = areaGeo(p),
      S = p.ask === 's',
      pr = qmul(p.ab, p.cd),
      s = half(pr),
      f = (st: number): Scene => areaFig(p, { st });
    b.start(eq(S ? '#e{△ABD}' : '#e{"距離"}', '"？"'), {
      label: '問題の図',
      goal: S ? '△ABD の面積を求める' : '点 D と直線 AB の距離を求める',
      desc: `${S ? '底辺を $AB$ とみる。分からないのは **高さ**' : '点から直線までの、いちばん短い長さが **距離**'}${exact ? '' : '（図は、見やすい形にしてある）'}`,
      fig: f(0),
    });
    b.add(ctr('#a{∠ABD}=#a{∠CBD}'), {
      label: '二等分線の印をつける',
      goal: '等しい角に、同じ印をつける',
      desc: '$BD$ は $∠B$ の二等分線',
      fig: f(1),
      quiz: choose('$BD$ が $∠B$ の二等分線だから、分かることは？', '$∠ABD=∠CBD$', [
        ['$AD=CD$', '二等分線が2つに分けるのは **角**。$D$ は、$AC$ のまん中とはかぎらないよ'],
        ['$BD⊥AC$', '$C$ が直角だから、$BC⊥AC$。$BD$ は、ななめの線だよ'],
      ]),
      why: why('なぜ、AD＝CD とは言えないの？', '二等分線が等しく分けるのは **角**。辺の長さは、等しく分けるとはかぎらない。', [{ fig: f(1), note: '$AD$ と $CD$ を見くらべると、長さがちがう' }]),
    });
    b.add(ctr('DH⊥AB'), {
      label: '垂線をひく',
      goal: S ? '高さになる線を、図にかき入れる' : '距離になる線を、図にかき入れる',
      desc: `$D$ から $AB$ に垂線をひき、交点を $H$ とする。$DH$ が${S ? '高さ' : '距離'}`,
      fig: f(2),
      quiz: choose(S ? '底辺を $AB$ とすると、高さは？' : '点 $D$ と直線 $AB$ の距離は、どの長さ？', '$D$ から $AB$ にひいた垂線の長さ', [
        ['$AD$ の長さ', '$AD$ は $AB$ に **垂直** かな？'],
        ['$BD$ の長さ', '$BD$ は、$AB$ にななめに交わっているよ'],
      ]),
      why: why('なぜ、垂線をひくの？', `${S ? '三角形の高さは、底辺に **垂直** にはかった長さ。' : '点から直線へは、**垂直** に進むのがいちばん近い。'}`, [{ fig: f(2), note: '$H$ で、$AB$ と直角に交わる' }], '図に無い線でも、必要なら自分でかき足してよい。'),
    });
    b.add([ctr('#c{△DBC}≡#c{△DBH}'), ctr('"（斜辺と1つの鋭角）"')], {
      label: '直角三角形の合同',
      goal: 'BD をはさんだ2つの三角形をくらべる',
      desc: '直角、共通の斜辺 $BD$、● の角。**斜辺と1つの鋭角**がそれぞれ等しい',
      fig: f(3),
      tween: (t) => (t >= 1 ? f(3) : areaFig(p, { st: 2, k: t })),
      ms: 2200,
      quiz: choose('$△DBC≡△DBH$ と言える条件は？', '直角三角形の斜辺と1つの鋭角がそれぞれ等しい', [
        ['直角三角形の斜辺と他の1辺がそれぞれ等しい', '斜辺 $BD$ のほかに分かっているのは、辺かな、角かな？'],
        ['3組の辺がそれぞれ等しい', '等しいと分かっている辺は、共通の $BD$ だけだよ'],
        ['3組の角がそれぞれ等しい', '角が3つ等しいだけでは、大きさが決まらないよ'],
      ]),
      why: why('なぜ、この2つは合同なの？', '$BD$ を折り目にして折ると、● の角が重なる。直角と斜辺も同じだから、$C$ は $H$ に重なる。', [
        { play: [0, 0.3, 0.6, 1].map((k) => areaFig(p, { st: 2, k })), note: '$△DBC$ が、$△DBH$ にぴったり重なる' },
        { lines: [ctr('∠C=∠DHB=90°'), ctr('BD="共通"'), ctr('∠CBD=∠HBD')], note: '直角・斜辺・1つの鋭角' },
      ]),
    });
    b.add(eq(S ? '#c{DH}' : '#e{DH}', `DC=${S ? '#c' : '#e'}{${cm(p.cd)}}`), {
      label: '対応する辺は等しい',
      goal: '合同から、DH の長さを出す',
      desc: '合同な三角形の、対応する辺は等しい',
      fig: f(4),
      quiz: choose('$DH$ の長さは？', M(cm(p.cd)), ngv(p.cd, [
        [cm(half(p.cd)), half(p.cd), '折って重なった辺は、同じ長さ。半分にはならないよ'],
        [cm(half(p.ab)), half(p.ab), '$DH$ に対応する辺を、$△DBC$ の中でさがそう'],
        [cm(qsub(p.ab, p.cd)), qsub(p.ab, p.cd), '$DH$ に対応する辺を、$△DBC$ の中でさがそう'],
      ])),
      why: why('なぜ、DH＝DC なの？', '角の二等分線の上の点からは、2つの辺までの **距離が等しい**。', [{ fig: f(4), note: '$DC⊥BC$、$DH⊥AB$。どちらも、$D$ から辺までの距離' }]),
    });
    if (!S) return b.done({ answer: M(cm(p.cd)), check: `$D$ から $BC$ までの距離も $${cm(p.cd)}$。二等分線の上の点だから、2辺までの距離は等しい。$AB$ の長さは、使わなくても求められる`, doneGoal: '点と直線の距離が分かった' });
    b.add(eq('△ABD', `[1/2]×${nMx(p.ab, true)}×#c{${nMx(p.cd, true)}}`), {
      label: '面積の式にする',
      goal: '底辺 AB、高さ DH で、式を立てる',
      desc: `底辺 $${cm(p.ab)}$、高さ $${cm(p.cd)}$`,
      fig: f(5),
      quiz: choose('$△ABD$ の面積の式は？', `$[1/2]×${nMx(p.ab, true)}×${nMx(p.cd, true)}$`, [
        [`$${nMx(p.ab, true)}×${nMx(p.cd, true)}$`, 'それは、長方形の面積。三角形は、その半分だよ'],
        [`$[1/2]×(${nMx(p.ab, true)}+${nMx(p.cd, true)})$`, '面積は、底辺と高さを **かけて** 求めるよ'],
      ]),
      why: why('なぜ、2分の1をかけるの？', '三角形は、同じ底辺と高さの **長方形の半分** だから。', [{ lines: [eq('"長方形"', cm2(pr)), eq('"三角形"', cm2(s))], note: `底辺 $${cm(p.ab)}$、高さ $${cm(p.cd)}$ のとき` }]),
    });
    b.add(eq('△ABD', `#e{${cm2(s)}}`), {
      label: '計算する',
      goal: '面積を計算する',
      desc: `$${nMx(p.ab, true)}×${nMx(p.cd, true)}=${nMx(pr, true)}$ の半分`,
      quiz: choose('$△ABD$ の面積は？', M(cm2(s)), ngv(s, [
        [cm2(pr), pr, '2分の1を、かけたかな？'],
        [cm2(half(s)), half(s), '2でわるのは、1回だけだよ'],
        [cm2(qadd(p.ab, p.cd)), qadd(p.ab, p.cd), '底辺と高さは、たすのではなく、かけるよ'],
      ])),
    });
    return b.done({ answer: M(cm2(s)), check: `${M(`${nMx(s, true)}×2÷${nMx(p.ab, true)}=${nMx(p.cd, true)}`)}。高さ $DH$ にもどり、$DC$ と同じ長さになる`, doneGoal: '△ABD の面積が分かった' });
  },
  make: (t) => {
    const cd = t.ri(2, 6);
    return vals('area', [t.ri(Math.ceil(cd / 0.295), Math.floor(cd / 0.2)), cd], [t.pick(['s', 's', 's', 'h'])]);
  },
};
