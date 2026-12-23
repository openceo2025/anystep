/* 平行四辺形の長さ：向かい合う辺・まわりの長さ・角の二等分線でできる長さ（len）、対角線の長さ（dia）。 */
import { qadd, qsub } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { dist } from '../../figure/geom.ts';
import { angleScene, foldP, wedge, type AngSpec, type LineSpec } from '../../figure/anglefig.ts';
import { dim, poly, sideTxt, txt, type El, type Scene } from '../../figure/scene.ts';
import { choose, chooseSame, steps, why } from './kitx.ts';
import { eq, say } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import type { Pen } from '../../math/m.ts';
import { BOX, CIRC, G_ANG, M, cm, fitTo, half, lerpP, mid, ngl, ngv, num, numField, pgFig, pgram, rLen, twice, tx, type P2, type Pg, type PgFig, type Rat, type Sub } from './base.ts';
import { whyAlt, whyDia, whySide } from './whys.ts';

/** 辺の長さの文字。かたむいた辺・たての辺では、文字の幅のぶんだけ遠くに置く（線に重ならないように） */
export function lenTxt(id: string, a: P2, b: P2, v: string, from: P2, pen: Pen = 'k', d: number = 15, gap: number = 5): El {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
    w = v.replace(/['"]/g, '').length * 4.4;
  const need = (Math.abs(b[1] - a[1]) / L) * w + (Math.abs(b[0] - a[0]) / L) * 7 + gap;
  return sideTxt(id, a, b, v, from, { d: d ? Math.max(d, need) : 0, size: 15, pen, bold: true });
}
/** 対角線 BD が平たくて、辺 BC との間に数を書く場所がない図か */
export const flat = (g: { B: P2; C: P2; O: P2 }): boolean => Math.atan2(g.O[1] - g.B[1], g.O[0] - g.B[0]) < 0.62;
/** 対角線など、はしからはしまでの長さを、図の上に書く（図の中に書くと、半分の長さに見えるため） */
export const topTxt = (id: string, x: number, h: number, v: string, pen: Pen): El => txt(id, [x, h - 13], v, { size: 15, bold: true, pen });

/* ================= 辺の長さ ================= */

type Lk = 'cd' | 'bc' | 'per' | 'ed' | 'cf' | 'ef';
interface LenP {
  a: Rat;
  b: Rat;
  k: Lk;
}
const LT: Record<Lk, { t: string; w: string; s: string; intro: string }> = {
  cd: { t: 'CD の長さ', w: 'CD', s: 'CD', intro: '' },
  bc: { t: 'BC の長さ', w: 'BC', s: 'BC', intro: '' },
  per: { t: 'まわりの長さ', w: '', s: 'まわりの長さ', intro: '' },
  ed: { t: '∠B の二等分線と AD の交点 E → ED', w: 'ED', s: '∠B の二等分線で ED', intro: '$∠B$ の二等分線と辺 $AD$ の交点を $E$ とする。' },
  cf: { t: '∠A の二等分線と DC の延長の交点 F → CF', w: 'CF', s: '∠A の二等分線で CF', intro: '$∠A$ の二等分線と、辺 $DC$ を $C$ のほうへのばした直線の交点を $F$ とする。' },
  ef: { t: '∠B と ∠C の二等分線と AD の交点 E、F → EF', w: 'EF', s: '∠B・∠C の二等分線で EF', intro: '$∠B$、$∠C$ の二等分線と辺 $AD$ の交点を、それぞれ $E$、$F$ とする。' },
};
const ANG = 64;
interface Lg extends Pg {
  E: P2;
  F: P2;
}
function lenGeo(p: LenP): Lg {
  const a = num(p.a),
    b = num(p.b);
  /* 長さの比が大きすぎるときは、見やすい形にとどめる */
  const r = p.k === 'ed' ? Math.min(2.6, Math.max(1.22, b / a)) : p.k === 'ef' ? Math.min(1.84, Math.max(1.16, b / a)) : p.k === 'cf' ? Math.min(1.75, Math.max(1.2, b / a)) : Math.min(2.4, Math.max(0.6, b / a));
  const g = pgram(p.k === 'cf' ? 70 : ANG, 1, r, p.k === 'cf' ? { x0: 60, y0: 88, x1: 290, y1: 192 } : (p.k === 'ed' || p.k === 'ef') && r < 1.4 ? { ...BOX, y1: 150 } : BOX);
  if (p.k === 'cf') {
    /* のばした先の F が、紙に入るように */
    const F0 = lerpP(g.D, g.C, r);
    const k = Math.min(1, (192 - 26) / (g.D[1] - F0[1]));
    const f = (q: P2): P2 => [171 + (q[0] - 171) * k, 192 + (q[1] - g.D[1]) * k];
    const [A, B, C, D, F] = [g.A, g.B, g.C, g.D, F0].map(f);
    return { A, B, C, D, O: mid(A, C), F, E: lerpP(B, C, 1 / r) };
  }
  return { ...g, E: lerpP(g.A, g.D, 1 / r), F: lerpP(g.D, g.A, 1 / r) };
}
type V = Partial<Record<'AB' | 'AD' | 'BC' | 'CD' | 'AE' | 'ED' | 'CF' | 'DF' | 'EF', [string, Pen]>>;
/** 長さの文字をつけた図 */
function lenFig(p: LenP, v: V, o: Partial<PgFig> & { prev?: Scene | null } = {}): Scene {
  const g = lenGeo(p),
    els: El[] = [...(o.els ?? [])];
  const side = (k: keyof V, a: P2, b: P2, id: string = `t${k}`): void => {
    if (v[k]) els.push(lenTxt(id, a, b, v[k]![0], g.O, v[k]![1], 15, o.s?.[k === 'CD' ? 'DC' : k]?.tick ? 12 : 8));
  };
  side('AB', g.A, g.B);
  side('BC', g.B, g.C);
  side('CD', g.C, g.D);
  const cut = p.k === 'ed' || p.k === 'ef';
  /* AD の上に点があるときは、全体の長さは、上にはなして点線で書く。点がはしに近い（AB と AD が近い）ときは、点の名前にかからないよう、もっとはなす */
  if (v.AD) els.push(cut ? dim('tAD', g.A, g.D, v.AD[0], { off: num(p.b) / num(p.a) < 1.4 ? 56 : 36, pen: v.AD[1], size: 15 }) : lenTxt('tAD', g.A, g.D, v.AD[0], g.O, v.AD[1]));
  const low = (id: string, a: P2, b: P2, t: [string, Pen]): void => void els.push(lenTxt(id, a, b, t[0], [g.O[0], g.O[1] + 400], t[1], 14));
  /* ef：AE・DF の文字は、もう1本の二等分線にかからない所に置く（はしの三角形が広ければその中、せまければ F と E の間） */
  const f = dist(g.A, g.F) / dist(g.A, g.D),
    z = p.k !== 'ef' ? 0 : f * dist(g.A, g.D) > 44 ? f / 2 : f + 0.42 * (1 - 2 * f);
  const spot = (s: P2, t: P2): [P2, P2] => (z ? [lerpP(s, t, z - 0.05), lerpP(s, t, z + 0.05)] : [s, g.E]);
  if (v.AE) low('tAE', ...spot(g.A, g.D), v.AE);
  if (v.DF && z) low('tDF', ...spot(g.D, g.A), v.DF);
  /* ED が短いと、数が辺 DC にかかる。左へよせて、BE と DC の間に入れる */
  const s = v.ED && v.ED[0] !== 'x' && dist(g.E, g.D) < 60 ? 13 : 0;
  if (v.ED) low('tED', [g.E[0] - s, g.E[1]], [g.D[0] - s, g.D[1]], v.ED);
  if (v.EF) low('tEF', g.E, g.F, v.EF);
  if (v.CF) els.push(lenTxt('tCF', g.C, g.F, v.CF[0], g.A, v.CF[1], 17));
  if (v.DF && !z) els.push(dim('tDF', g.D, g.F, v.DF[0], { off: 34, pen: v.DF[1], size: 15 }));
  const lines: LineSpec[] = [];
  const names = [...(o.names ?? [])];
  if (cut) lines.push({ id: 'BE', a: g.B, b: g.E, pen: 'b' });
  if (p.k === 'ef') lines.push({ id: 'CFl', a: g.C, b: g.F, pen: 'b' });
  if (p.k === 'cf') lines.push({ id: 'AF', a: g.A, b: g.F, pen: 'b' }, { id: 'CFx', a: g.C, b: g.F });
  if (cut) names.push({ p: g.E, v: 'E', from: g.B });
  if (p.k === 'ef') names.push({ p: g.F, v: 'F', from: g.C });
  if (p.k === 'cf') names.push({ p: g.F, v: 'F', from: g.A });
  const over = new Set((o.lines ?? []).map((l) => l.id));
  const vs = Object.entries(v).filter(([, x]) => x).map(([k, x]) => `${k} が ${x[0].replace(/'cm'/, ' cm').replace(/"/g, '')}`);
  return pgFig(g, { h: cut ? 216 : 212, ...o, lines: [...lines.filter((l) => !over.has(l.id)), ...(o.lines ?? [])], names, els, alt: `平行四辺形 ABCD。${LT[p.k].intro.replace(/\$/g, '')}${vs.join('、')}` }, o.prev);
}
const given = (p: LenP, blank?: boolean): V => ({ AB: [blank ? CIRC[0] : cm(p.a), 'a'], AD: [blank ? CIRC[1] : cm(p.b), 'c'], ...(p.k === 'per' ? {} : { [LT[p.k].w]: [`x`, 'e'] }) });

/** 「2つの角が等しいから、二等辺三角形」のなぜ？ */
function whyIso(T: string, a: string, x: string, y: string): Why {
  const A: P2 = [171, 146],
    B: P2 = [92, 30],
    C: P2 = [250, 30],
    D: P2 = [171, 30];
  const f = (k: number): Scene => {
    const B2 = foldP(B, A, D, k);
    return pgLess(A, B2, C, D, [a, x, y], k);
  };
  return why('なぜ、2つの辺が等しいと言えるの？', '**2つの角が等しい三角形は、二等辺三角形**。等しい角の、向かいの辺が等しい。', [{ play: [f(0), f(0.5), f(1)], note: `$∠${x}=∠${y}$ なら、まん中で折ると重なる。だから $${a}${x}=${a}${y}$` }], `$△${T}$ の辺で考えよう。平行四辺形の、向かい合う辺の話とはちがう。`);
}
function pgLess(A: P2, B: P2, C: P2, D: P2, n: string[], k: number): Scene {
  return angleScene({
    h: 174,
    back: [poly('l', [A, B, D], { pen: 'b', fill: 0.2, line: false }), poly('r', [A, D, C], { pen: 'g', fill: 0.08, line: false })],
    lines: [{ id: 'ab', a: A, b: B, pen: 'b' }, { id: 'ac', a: A, b: C, pen: 'b' }, { id: 'bd', a: B, b: D }, { id: 'dc', a: D, b: C }, { id: 'ad', a: A, b: D, help: true }],
    angs: [...(k === 0.5 ? [] : [{ id: 'b', w: wedge(A, B, D), pen: 'c', ...(k ? {} : { v: '●' }) } as AngSpec]), { id: 'c', w: wedge(A, C, D), pen: 'c', v: '●' }],
    names: [{ p: A, v: n[0], from: D }, ...(k ? [] : [{ p: B, v: n[1], from: C }]), { p: C, v: n[2], from: B }],
    alt: '2つの角が等しい三角形を、まん中で折ると、ぴったり重なる図',
  });
}

function solveLen(p: LenP): KitSolution {
  const b = steps(),
    g = lenGeo(p),
    A = cm(p.a),
    B = cm(p.b),
    ca: [string, Pen] = [A, 'a'],
    cb: [string, Pen] = [B, 'c'],
    x: [string, Pen] = ['x', 'e'];
  let last: Scene | null = null;
  const fig = (v: V, o: Partial<PgFig> = {}): Scene => (last = lenFig(p, v, { ...o, prev: last }));
  const gv = given(p);
  b.start(p.k === 'per' ? say(`$#a{AB=${A}}$、$#c{AD=${B}}$`) : eq(`#e{${LT[p.k].w}}`, '"？"'), { label: '問題の図', goal: `${LT[p.k].w || 'まわり'}${p.k === 'per' ? 'の長さ' : ' の長さ'}を求める`, desc: `四角形 $ABCD$ は平行四辺形。分かっているのは、となり合う2つの辺 $AB$ と $AD$`, fig: fig(gv) });
  const W = LT[p.k].w;
  if (p.k === 'cd' || p.k === 'bc') {
    const s = p.k === 'cd' ? 'AB' : 'AD',
      v = p.k === 'cd' ? p.a : p.b,
      o = p.k === 'cd' ? p.b : p.a,
      pen: Pen = p.k === 'cd' ? 'a' : 'c',
      far = p.k === 'cd' ? 'AD' : 'AB';
    const hot = { [s]: { pen, w: 5 }, [p.k === 'cd' ? 'DC' : 'BC']: { pen: 'e' as Pen, w: 5 } };
    b.add(say(`$#e{${W}}$ と **向かい合う辺** は $#${pen}{${s}}$`), {
      label: '向かい合う辺をさがす',
      goal: `${W} と向かい合っている辺を見つける`,
      desc: `$${W}$ と、頂点を1つも共有しない辺が、向かい合う辺`,
      fig: fig(gv, { s: hot }),
      quiz: choose(`$${W}$ と **向かい合う辺** は、どれ？`, `$${s}$`, [[`$${far}$`, `$${far}$ は、$${W}$ と ${p.k === 'cd' ? '点 $D$' : '点 $B$'} でくっついている。それは、となり合う辺だよ`], ['$AC$', '$AC$ は、辺ではなく対角線だよ']]),
      why: why('なぜ、向かい合う辺をさがすの？', '平行四辺形で **いつも等しい** と言えるのは、向かい合う辺だけだから。', [{ lines: [eq('AB', 'DC'), eq('AD', 'BC')], note: 'となり合う $AB$ と $AD$ は、等しいとはかぎらない' }], '見た目で「同じくらい」と決めない。'),
    });
    b.add(eq(`#e{${W}}`, `#${pen}{${s}}=#e{${cm(v)}}`), {
      label: '向かい合う辺は等しい',
      goal: '長さを写す',
      desc: `平行四辺形の **向かい合う辺は等しい**。$#${pen}{${s}=${cm(v)}}$ がそのまま $${W}$ の長さ`,
      fig: fig({ ...gv, [W]: [cm(v), 'e'] }, { s: hot }),
      quiz: choose(`$${W}$ の長さは？`, M(cm(v)), ngl(v, [[o, `それは、$${W}$ ととなり合う辺の長さだよ`], [qadd(p.a, p.b), 'たす必要はあるかな？ 向かい合う辺の長さを見よう'], [twice(v), '向かい合う辺は「2倍」ではなく、同じ長さだよ']])),
      why: whySide(ANG),
    });
    return b.done({ answer: `$${W}=${cm(v)}$`, check: `半回転させると、$${s}$ は $${p.k === 'cd' ? 'CD' : 'CB'}$ にぴったり重なる。だから、長さは同じ ${M(cm(v))}。`, doneGoal: '長さが分かった' });
  }
  if (p.k === 'per') {
    const s = qadd(p.a, p.b),
      v = twice(s);
    b.add([say(`$#a{CD}=#a{AB}=#a{${A}}$`), say(`$#c{BC}=#c{AD}=#c{${B}}$`)], {
      label: '4つの辺をそろえる',
      goal: '残りの2つの辺の長さを出す',
      desc: '**向かい合う辺は等しい** から、$CD$ と $BC$ の長さも分かる',
      fig: fig({ ...gv, CD: ca, BC: cb }, { s: { AB: { pen: 'a', w: 4 }, DC: { pen: 'a', w: 4 }, AD: { pen: 'c', w: 4 }, BC: { pen: 'c', w: 4 } } }),
      quiz: choose('$BC$ と $CD$ の長さは？', `$BC=${B}$、$CD=${A}$`, [num(p.a) !== num(p.b) && [`$BC=${A}$、$CD=${B}$`, '**向かい合う** 辺どうしを組にしよう。$BC$ と向かい合うのは、どの辺かな？'], [`$BC=${cm(s)}$、$CD=${cm(s)}$`, 'たすのは、まだ先。向かい合う辺の長さを写そう']]),
      why: whySide(ANG),
    });
    b.group({
      label: 'まわりの長さを出す',
      goal: '4つの辺をぜんぶたす',
      desc: `$#a{${A}}$ が2本、$#c{${B}}$ が2本。$AB+AD$ の2倍になる`,
      quiz: chooseSame('まわりの長さを求める式は？', `$(${tx(p.a)}+${tx(p.b)})×2$`, ngv(v, [[`${tx(p.a)}+${tx(p.b)}`, s, 'それは2本分。辺は、ぜんぶで4本あるよ'], [`${tx(p.a)}×${tx(p.b)}`, { n: p.a.n * p.b.n, d: p.a.d * p.b.d }, 'かけ算は面積のとき。それも、平行四辺形なら「底辺×高さ」だよ'], [`${tx(p.a)}×4`, twice(twice(p.a)), '4つの辺がぜんぶ同じ長さとは、かぎらないよ']])),
    });
    b.step(eq('"まわりの長さ"', `(#a{${tx(p.a)}}+#c{${tx(p.b)}})×2`), { label: '式にする', desc: 'となり合う2辺をたして、2倍する', why: why('なぜ、2倍でいいの？', '同じ長さの辺が、**2本ずつ** あるから。', [{ lines: [eq('"まわり"', `${tx(p.a)}+${tx(p.b)}+${tx(p.a)}+${tx(p.b)}`), eq('', `(${tx(p.a)}+${tx(p.b)})×2`)], note: '4つをそのままたしても、答えは同じ' }], '「高さ」は、まわりの長さには使わない。') });
    b.step(eq('"まわりの長さ"', `${tx(s)}×2`), { label: 'かっこの中を計算', desc: M(`${tx(p.a)}+${tx(p.b)}=${tx(s)}`) });
    b.step(eq('"まわりの長さ"', `#e{${cm(v)}}`), { label: '2倍する', desc: M(`${tx(s)}×2=${tx(v)}`) });
    return b.done({ answer: `まわりの長さは ${M(cm(v))}`, check: `4つの辺を順にたすと、$${tx(p.a)}+${tx(p.b)}+${tx(p.a)}+${tx(p.b)}=${tx(v)}$。同じになる。`, doneGoal: 'まわりの長さが分かった' });
  }
  /* 角の二等分線の問題。まず等しい角、次に二等辺三角形、さいごに長さ */
  const bi = (id: string, q: P2, o: P2, r: P2, pen: Pen, n: number = 1): AngSpec => ({ id, w: wedge(q, o, r), pen, v: n === 1 ? '●' : '○', n });
  if (p.k === 'ed' || p.k === 'ef') {
    const a1 = [bi('p', g.A, g.B, g.E, 'd'), bi('q', g.E, g.B, g.C, 'd')],
      a3 = bi('r', g.A, g.E, g.B, 'd');
    b.add(eq('∠ABE', '∠EBC'), {
      label: '等しい角に印をつける',
      goal: '二等分線でできる、等しい角を見る',
      desc: '$BE$ は $∠B$ の二等分線。$∠B$ が、同じ大きさの2つに分かれる',
      fig: fig(gv, { angs: a1 }),
      quiz: choose('$∠B$ の二等分線 $BE$ から、どの角が等しいと言える？', '$∠ABE$ と $∠EBC$', [['$∠A$ と $∠B$', '$∠A$ と $∠B$ は、となり合う角。たすと $180°$ になる関係だよ'], ['$∠BAE$ と $∠ABE$', '二等分線は、**どの角** を2つに分けている線かな？']]),
    });
    b.add(eq('∠AEB', '∠EBC'), {
      label: '錯角を見つける',
      goal: '平行な AD と BC で、等しい角を写す',
      desc: '$AD//BC$ だから、**錯角** は等しい。$∠ABE$ も同じ大きさなので、●が3つになる',
      fig: fig(gv, { angs: [...a1, a3], s: { AD: { par: 1 }, BC: { par: 1 } } }),
      quiz: choose('$AD//BC$ から、$∠EBC$ と等しいと言える角は？', '$∠AEB$', [['$∠DEB$', '$∠DEB$ は、$∠AEB$ のとなり。Z の形になる角をさがそう'], ['$∠BAE$', '線 $BE$ にくっついた角を見よう']]),
      why: whyAlt('$AD//BC$', '$∠EBC$', '$∠AEB$'),
    });
    /* ED・EF の x は、AE の長さの文字と重なるので、ここでは消しておく */
    const gx: V = p.k === 'ef' ? { AB: gv.AB, AD: gv.AD } : gv;
    b.add(eq('AE', `#a{AB}=#a{${A}}`), {
      label: '二等辺三角形を見つける',
      goal: '等しい2つの角から、等しい辺を言う',
      desc: '$∠ABE=∠AEB$ だから、$△ABE$ は **二等辺三角形**。$AB=AE$ になる',
      fig: fig({ ...gx, AE: ca }, { angs: [a1[0], a3], s: { AB: { pen: 'a', w: 4, tick: 1 } }, lines: [{ id: 'AEl', a: g.A, b: g.E, pen: 'a', w: 4, tick: 1 }], back: [poly('tri', [g.A, g.B, g.E], { pen: 'b', fill: 0.14, line: false })] }),
      quiz: choose('$∠ABE=∠AEB$ から、どの辺が等しいと言える？', '$AB$ と $AE$', [['$AB$ と $BE$', '等しい角の **向かいの辺** を見よう。$∠AEB$ の向かいは $AB$ だね。もう1つは？'], ['$AE$ と $ED$', '点 $E$ は、$AD$ のまん中とはかぎらないよ']]),
      why: whyIso('ABE', 'A', 'B', 'E'),
    });
    if (p.k === 'ed') {
      const v = qsub(p.b, p.a);
      b.group({ label: '残りの長さを出す', goal: 'AD から AE をひく', desc: `$AD=#c{${B}}$ のうち、$AE$ が $#a{${A}}$。残りが $ED$`, quiz: choose('$ED$ を求める式は？', `$${tx(p.b)}-${tx(p.a)}$`, ngv(v, [[`${tx(p.b)}+${tx(p.a)}`, qadd(p.a, p.b), '$ED$ は $AD$ の一部だから、$AD$ より短いはずだよ'], [`${tx(p.b)}÷2`, half(p.b), '点 $E$ は、$AD$ のまん中とはかぎらないよ'], [tx(p.a), p.a, 'それは $AE$ の長さだよ']])) });
      b.step(eq('#e{ED}', 'AD-AE'), { label: '線分のひき算にする', desc: '点 $E$ は、$AD$ の上にある' });
      b.step(eq('#e{ED}', `#c{${tx(p.b)}}-#a{${tx(p.a)}}`), { label: '数を入れる', desc: `$AD=${B}$、$AE=${A}$` });
      b.step(eq('#e{ED}', `#e{${cm(v)}}`), { label: '計算する', desc: M(`${tx(p.b)}-${tx(p.a)}=${tx(v)}`), fig: fig({ ...gv, AE: ca, ED: [cm(v), 'e'] }) });
      return b.done({ answer: `$ED=${cm(v)}$`, check: `$AE+ED=${tx(p.a)}+${tx(v)}=${tx(p.b)}$。$AD$ の長さ ${M(B)} にもどる。`, doneGoal: '長さが分かった' });
    }
    const sum = twice(p.a),
      v = qsub(sum, p.b);
    b.add(eq('DF', `#a{DC}=#a{${A}}`), {
      label: '反対がわも同じ考え方',
      goal: '△DCF も二等辺三角形だと気づく',
      desc: '$CF$ は $∠C$ の二等分線。$∠DFC=∠FCB=∠DCF$ だから、$DF=DC$。$DC$ は $AB$ と等しい',
      fig: fig({ ...gx, DF: ca }, { angs: [bi('u', g.D, g.C, g.F, 'c', 2), bi('w', g.D, g.F, g.C, 'c', 2)], s: { DC: { pen: 'a', w: 4, tick: 1 } }, lines: [{ id: 'DFl', a: g.D, b: g.F, pen: 'a', w: 4, tick: 1 }], back: [poly('tri2', [g.D, g.C, g.F], { pen: 'c', fill: 0.14, line: false })] }),
      quiz: choose('$DF$ の長さは？', M(A), ngl(p.a, [[p.b, 'それは $AD$ ぜんぶの長さだよ'], [half(p.b), '点 $F$ は、$AD$ のまん中とはかぎらないよ'], [qsub(p.b, p.a), '$△DCF$ も、$△ABE$ と同じように二等辺三角形になるよ']])),
      why: why('なぜ、DF＝DC になるの？', '$△ABE$ と同じように、**二等分線と錯角** で、等しい角が2つできるから。', [{ lines: [eq('∠DCF', '∠FCB'), eq('∠DFC', '∠FCB')], note: '上は二等分線、下は $AD//BC$ の錯角。だから $∠DCF=∠DFC$' }], '右と左で、同じことがおきている。1回の考え方を、2回使おう。'),
    });
    b.group({ label: '重なりの長さを出す', goal: 'AE と DF の重なりが EF', desc: '$AE$ と $DF$ をたすと、$EF$ の所を **2回** 数えたことになる。だから、$AD$ をひくと $EF$ が残る', quiz: choose('$EF$ を求める式は？', `$${tx(p.a)}+${tx(p.a)}-${tx(p.b)}$`, ngv(v, [[`${tx(p.b)}-${tx(p.a)}`, qsub(p.b, p.a), 'それは $ED$ の長さ。$EF$ は、$AE$ と $DF$ が重なった所だよ'], [`${tx(p.a)}+${tx(p.a)}`, sum, '重なった所を2回数えているから、$AD$ より長くなっているよ'], [`${tx(p.a)}+${tx(p.b)}-${tx(p.a)}`, p.b, 'それでは $AD$ の長さになるよ']])) });
    b.step(eq('#e{EF}', 'AE+DF-AD'), { label: '線分の式にする', desc: '左から $AE$、右から $DF$。$EF$ の所だけが、二重になっている', fig: fig({ ...gv, AE: undefined, EF: x } as V, { lines: [{ id: 'AEl', a: [g.A[0], g.A[1] + 3], b: [g.E[0], g.E[1] + 3], pen: 'a', w: 4 }, { id: 'DFl', a: [g.D[0], g.D[1] - 3], b: [g.F[0], g.F[1] - 3], pen: 'd', w: 4 }] }), why: why('なぜ、AD をひくの？', '$AE$ と $DF$ をたすと、$AD$ に **重なりの $EF$ がもう1つ** 加わった長さになる。', [{ lines: [eq('AE+DF', 'AD+EF'), eq('EF', 'AE+DF-AD')] }], '$AF$ と $ED$ を先に出してもよい。どちらも $AD-AE$（$=AD-DF$）で出る。') });
    b.step(eq('#e{EF}', `#a{${tx(p.a)}}+#a{${tx(p.a)}}-#c{${tx(p.b)}}`), { label: '数を入れる', desc: `$AE=DF=${A}$、$AD=${B}$` });
    b.step(eq('#e{EF}', `#e{${cm(v)}}`), { label: '計算する', desc: M(`${tx(sum)}-${tx(p.b)}=${tx(v)}`), fig: fig({ ...gv, EF: [cm(v), 'e'] }) });
    const af = qsub(p.b, p.a);
    return b.done({ answer: `$EF=${cm(v)}$`, check: `$AF=AD-DF=${tx(af)}$、$ED=${tx(af)}$。$AF+FE+ED=${tx(af)}+${tx(v)}+${tx(af)}=${tx(p.b)}$ となり、$AD$ の長さに合う。`, doneGoal: '長さが分かった' });
  }
  /* cf */
  const v = qsub(p.b, p.a),
    a1 = [bi('p', g.B, g.A, g.F, 'd'), bi('q', g.F, g.A, g.D, 'd')],
    a3 = bi('r', g.D, g.F, g.A, 'd');
  b.add(eq('∠BAF', '∠DAF'), {
    label: '等しい角に印をつける',
    goal: '二等分線でできる、等しい角を見る',
    desc: '$AF$ は $∠A$ の二等分線。$∠A$ が、同じ大きさの2つに分かれる',
    fig: fig(gv, { angs: a1 }),
    quiz: choose('$∠A$ の二等分線 $AF$ から、どの角が等しいと言える？', '$∠BAF$ と $∠DAF$', [['$∠A$ と $∠B$', '$∠A$ と $∠B$ は、となり合う角。たすと $180°$ になる関係だよ'], ['$∠BAF$ と $∠ABC$', '二等分線は、**どの角** を2つに分けている線かな？']]),
  });
  b.add(eq('∠DFA', '∠BAF'), {
    label: '錯角を見つける',
    goal: '平行な AB と DF で、等しい角を写す',
    desc: '$AB//DF$ だから、**錯角** は等しい。$∠DAF$ も同じ大きさなので、●が3つになる',
    fig: fig(gv, { angs: [...a1, a3], s: { AB: { par: 1 }, DC: { par: 1 } } }),
    quiz: choose('$AB//DF$ から、$∠BAF$ と等しいと言える角は？', '$∠DFA$', [['$∠D$', '線 $AF$ にくっついた角を見よう'], ['$∠B$', '線 $AF$ にくっついた角を見よう。Z の形になるかな？']]),
    why: whyAlt('$AB//DF$', '$∠BAF$', '$∠DFA$'),
  });
  b.add(eq('DF', `#c{DA}=#c{${B}}`), {
    label: '二等辺三角形を見つける',
    goal: '等しい2つの角から、等しい辺を言う',
    desc: '$∠DAF=∠DFA$ だから、$△DAF$ は **二等辺三角形**。$DA=DF$ になる',
    fig: fig({ ...gv, DF: cb }, { angs: [a1[1], a3], s: { AD: { pen: 'c', w: 4, tick: 1 } }, lines: [{ id: 'DFl', a: g.D, b: g.F, pen: 'c', w: 4 }], back: [poly('tri', [g.D, g.A, g.F], { pen: 'b', fill: 0.12, line: false })] }),
    quiz: choose('$∠DAF=∠DFA$ から、どの辺が等しいと言える？', '$DA$ と $DF$', [['$DA$ と $AF$', '等しい角の **向かいの辺** を見よう。$∠DFA$ の向かいは $DA$ だね。もう1つは？'], ['$DC$ と $CF$', '点 $C$ は、$DF$ のまん中とはかぎらないよ']]),
    why: whyIso('DAF', 'D', 'A', 'F'),
  });
  b.group({ label: '残りの長さを出す', goal: 'DF から DC をひく', desc: `$DC=AB=#a{${A}}$（向かい合う辺）。$DF$ から $DC$ をひくと $CF$ が残る`, quiz: choose('$CF$ を求める式は？', `$${tx(p.b)}-${tx(p.a)}$`, ngv(v, [[`${tx(p.b)}+${tx(p.a)}`, qadd(p.a, p.b), '$CF$ は $DF$ の一部だから、$DF$ より短いはずだよ'], [tx(p.a), p.a, 'それは $DC$ の長さだよ'], [`${tx(p.b)}÷2`, half(p.b), '点 $C$ は、$DF$ のまん中とはかぎらないよ']])) });
  b.step(eq('#e{CF}', 'DF-DC'), { label: '線分のひき算にする', desc: '点 $C$ は、$DF$ の上にある' });
  b.step(eq('#e{CF}', `#c{${tx(p.b)}}-#a{${tx(p.a)}}`), { label: '数を入れる', desc: `$DF=${B}$、$DC=AB=${A}$`, fig: fig({ ...gv, CD: ca, DF: cb }), why: whySide(ANG) });
  b.step(eq('#e{CF}', `#e{${cm(v)}}`), { label: '計算する', desc: M(`${tx(p.b)}-${tx(p.a)}=${tx(v)}`), fig: fig({ ...gv, CD: ca, CF: [cm(v), 'e'] }) });
  return b.done({ answer: `$CF=${cm(v)}$`, check: `$DC+CF=${tx(p.a)}+${tx(v)}=${tx(p.b)}$ で、$DF=DA$ になっている。$BC$ との交点を $E$ とすると、$△CEF$ も二等辺三角形で、$CE=CF$。`, doneGoal: '長さが分かった' });
}
export const len: Sub<LenP> = {
  kind: {
    k: 'len',
    name: '辺の長さ',
    group: G_ANG,
    sub: '向かい合う辺・まわり・二等分線',
    form: '▱ABCD で、AB＝{0} cm、AD＝{1} cm。\n求めるもの：{a}',
    f: [numField('AB'), numField('AD')],
    o: [{ name: '求めるもの', items: (Object.keys(LT) as Lk[]).map((k) => ({ v: k, t: LT[k].t })) }],
    ex: [vals('len', [5, 8], ['cd']), vals('len', [6, 9], ['per']), vals('len', [5, 8], ['ed']), vals('len', [6, 10], ['cf']), vals('len', [7, 10], ['ef'])],
  },
  read(v) {
    const a = rLen(v, 0, 'AB'),
      b = rLen(v, 1, 'AD'),
      k = rOpt(v, 0, ['cd', 'bc', 'per', 'ed', 'cf', 'ef'] as const);
    if (['ed', 'ef', 'cf'].includes(k) && num(b) <= num(a)) throw new UserError(`この図では、AD を AB より長くしてください（${num(a) === num(b) ? '同じ長さだと、二等分線が頂点を通ります' : k === 'cf' ? 'AD のほうが短いと、点 F が、辺 DC の上に来ます' : 'AD のほうが短いと、二等分線が、辺 AD と交わりません'}）`);
    if (k === 'ef' && num(b) >= 2 * num(a)) throw new UserError('この図では、AD を AB の2倍より短くしてください（長いと、2本の二等分線が、四角形の中で交わらず、E と F の順が変わります）');
    return { a, b, k };
  },
  fig: (p, blank) => lenFig(p, given(p, blank)),
  text: (p) => `平行四辺形の長さ：AB＝${tx(p.a)}cm、AD＝${tx(p.b)}cm ${LT[p.k].s}`,
  ask: (p) => ({ text: `$▱ABCD$ で、$AB=${cm(p.a)}$、$AD=${cm(p.b)}$。${LT[p.k].intro}\n${LT[p.k].w ? `$${LT[p.k].w}$ の長さ` : 'まわりの長さ'}を求めよう。` }),
  start: (p) => `${LT[p.k].w ? `${LT[p.k].w} の長さ` : 'まわりの長さ'}を求める`,
  solve: solveLen,
  make: (t, lv) =>
    until(() => {
      const k = lv >= 3 ? t.pick(['cf', 'ef', 'ed'] as const) : t.pick(['cd', 'bc', 'per', 'ed', 'ed'] as const);
      const a = t.ri(3, 10),
        b = t.ri(4, 15);
      if (a === b || b > 2.3 * a || a > 1.6 * b) return null;
      if ((k === 'ed' || k === 'cf' || k === 'ef') && (b <= a || b - a === a)) return null;
      if (k === 'ef' && (b >= 2 * a || 2 * a - b === b - a)) return null;
      return vals('len', [a, b], [k]);
    }),
};

/* ================= 対角線の長さ ================= */

interface DiaP {
  p: Rat;
  q: Rat;
  s: Rat;
  k: 'oa' | 'ob' | 'per';
}
function diaGeo(p: DiaP): Pg {
  /* △OAB の3辺から、形を決める。O を原点に、A と B を置く */
  const a = num(p.p) / 2,
    b = num(p.q) / 2,
    c = num(p.s);
  let deg = (Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - c * c) / (2 * a * b)))) * 180) / Math.PI;
  deg = Math.min(140, Math.max(38, deg));
  const r = Math.min(2.1, Math.max(0.48, b / a));
  const R = Math.PI / 180;
  /* BC が水平になるように回す */
  const A: P2 = [Math.cos((180 - deg / 2) * R), Math.sin((180 - deg / 2) * R)],
    B: P2 = [r * Math.cos((180 + deg / 2) * R), r * Math.sin((180 + deg / 2) * R)];
  const C: P2 = [-A[0], -A[1]];
  const th = Math.atan2(C[1] - B[1], C[0] - B[0]);
  const f = (q: P2): P2 => [q[0] * Math.cos(-th) - q[1] * Math.sin(-th), q[0] * Math.sin(-th) + q[1] * Math.cos(-th)];
  const [A1, B1] = [f(A), f(B)];
  const ps = fitTo([A1, B1, [-A1[0], -A1[1]] as P2, [-B1[0], -B1[1]] as P2] as const, { x0: 40, y0: 32, x1: 303, y1: 178 });
  return { A: ps[0], B: ps[1], C: ps[2], D: ps[3], O: mid(ps[0], ps[2]) };
}
function diaFig(p: DiaP, v: { AO?: [string, Pen]; BO?: [string, Pen]; AB?: [string, Pen] }, o: Partial<PgFig> = {}, prev?: Scene | null, blank?: boolean): Scene {
  const g = diaGeo(p);
  const els: El[] = [];
  /* 平たい図では、AO のすぐ上を辺 AD が通るので、下がわに書く */
  if (v.AO) els.push(lenTxt('tAO', g.A, g.O, v.AO[0], (g.A[1] - g.O[1]) / 2 < 26 ? g.D : g.B, v.AO[1], 16));
  if (v.BO) els.push(lenTxt('tBO', g.B, g.O, v.BO[0], flat(g) ? g.C : g.A, v.BO[1], 16));
  if (v.AB) els.push(lenTxt('tAB', g.A, g.B, v.AB[0], g.O, v.AB[1]));
  const vs = Object.entries(v).filter(([, x]) => x).map(([k, x]) => `${k} が ${x[0].replace(/'cm'/, ' cm').replace(/"/g, '')}`);
  els.push(topTxt('tAC', 100, 232, `AC=${blank ? CIRC[0] : cm(p.p)}`, 'a'), topTxt('tBD', 243, 232, `BD=${blank ? CIRC[1] : cm(p.q)}`, 'c'));
  return pgFig(g, { h: 232, o: true, ...o, s: { AO: {}, CO: {}, BO: {}, DO: {}, ...o.s }, els, alt: `平行四辺形 ABCD の2本の対角線が、点 O で交わる図。AC が ${tx(p.p)} cm、BD が ${tx(p.q)} cm${vs.length ? `。${vs.join('、')}` : ''}` }, prev);
}
const DT = { oa: 'OA の長さ', ob: 'OB の長さ', per: '△OAB のまわりの長さ' } as const;
const diaLine = (p: DiaP): string => `$AC=#a{${cm(p.p)}}$、$BD=#c{${cm(p.q)}}$、$AB=#d{${cm(p.s)}}$`;
export const dia: Sub<DiaP> = {
  kind: {
    k: 'dia',
    name: '対角線の長さ',
    group: G_ANG,
    sub: '対角線はまん中で交わる',
    form: '▱ABCD の対角線の交点を O とする。\nAC＝{0} cm、BD＝{1} cm、AB＝{2} cm\n求めるもの：{a}',
    f: [numField('AC'), numField('BD'), numField('AB')],
    o: [{ name: '求めるもの', items: (['oa', 'ob', 'per'] as const).map((k) => ({ v: k, t: DT[k] })) }],
    ex: [vals('dia', [10, 14, 6], ['oa']), vals('dia', [12, 8, 7], ['per']), vals('dia', [9, 13, 5], ['ob'])],
  },
  read(v) {
    const p = rLen(v, 0, 'AC'),
      q = rLen(v, 1, 'BD'),
      s = rLen(v, 2, 'AB'),
      a = num(p) / 2,
      b = num(q) / 2;
    if (num(s) >= a + b - 1e-9 || num(s) <= Math.abs(a - b) + 1e-9) throw new UserError(`この長さでは、三角形 OAB がかけません。OA＝${tx(half(p))} cm、OB＝${tx(half(q))} cm なので、AB は ${tx(Math.abs(num(p) - num(q)) / 2)} cm より長く、${tx((num(p) + num(q)) / 2)} cm より短くしてください`);
    return { p, q, s, k: rOpt(v, 0, ['oa', 'ob', 'per'] as const) };
  },
  fig: (p, blank) => diaFig(p, { ...(blank ? { AB: [CIRC[2], 'd'] } : { AB: [cm(p.s), 'd'] }) }, { s: { AO: { pen: 'a', w: 3.4 }, CO: { pen: 'a', w: 3.4 }, BO: { pen: 'c', w: 3.4 }, DO: { pen: 'c', w: 3.4 } } }, null, blank),
  text: (p) => `平行四辺形の対角線：AC＝${tx(p.p)}、BD＝${tx(p.q)}、AB＝${tx(p.s)} で ${p.k === 'per' ? '△OAB' : p.k.toUpperCase()}`,
  ask: (p) => ({ text: `$▱ABCD$ の対角線の交点を $O$ とする。$AC=${cm(p.p)}$、$BD=${cm(p.q)}$、$AB=${cm(p.s)}$ のとき、${p.k === 'per' ? '$△OAB$ のまわりの長さ' : `$${p.k.toUpperCase()}$ の長さ`}を求めよう。` }),
  start: (p) => `${DT[p.k]}を求める`,
  solve(p) {
    const b = steps(),
      oa = half(p.p),
      ob = half(p.q);
    let last: Scene | null = null;
    const base = { AO: { pen: 'a' as Pen, w: 3.4 }, CO: { pen: 'a' as Pen, w: 3.4 }, BO: { pen: 'c' as Pen, w: 3.4 }, DO: { pen: 'c' as Pen, w: 3.4 } };
    const fig = (v: Parameters<typeof diaFig>[1], s: PgFig['s'] = {}, o: Partial<PgFig> = {}): Scene => (last = diaFig(p, v, { ...o, s: { ...base, ...s } }, last));
    const AB: [string, Pen] = [cm(p.s), 'd'];
    b.start(say(diaLine(p)), { label: '問題の図', goal: `${DT[p.k]}を求める`, desc: '$#a{AC}$ は点 $A$ から $C$ まで、$#c{BD}$ は点 $B$ から $D$ まで。どちらも、**対角線ぜんぶ** の長さ', fig: fig({ AB }) });
    const halfStep = (n: 'OA' | 'OB'): void => {
      const isA = n === 'OA',
        whole = isA ? p.p : p.q,
        v = isA ? oa : ob,
        other = isA ? ob : oa,
        W = isA ? 'AC' : 'BD',
        pen: Pen = isA ? 'a' : 'c',
        goal = p.k === n.toLowerCase() || (p.k === 'oa' && isA);
      const tk: NonNullable<PgFig['s']> = isA ? { AO: { ...base.AO, w: 5, tick: 1 }, CO: { ...base.CO, w: 5, tick: 1 } } : { BO: { ...base.BO, w: 5, tick: 2 }, DO: { ...base.DO, w: 5, tick: 2 } };
      const first = !b.asked;
      if (first || p.k !== 'per')
        b.add(eq(n, isA ? 'OC' : 'OD'), {
          label: 'O はまん中の点',
          goal: '対角線の交点の性質を使う',
          desc: `平行四辺形の対角線は、**それぞれのまん中** で交わる。点 $O$ は、$${W}$ のまん中`,
          fig: fig({ AB }, tk),
          quiz: choose('$▱ABCD$ の対角線について、いつも言えるのは？', `$${n}=${isA ? 'OC' : 'OD'}$`, [[`$${n}=${isA ? 'OB' : 'OA'}$`, '$AC$ と $BD$ は、同じ長さとはかぎらないよ。1本ずつ見よう'], ['$AC=BD$', '対角線の長さが等しいのは、長方形のように **特別なとき** だけだよ']]),
          why: whyDia(66),
        });
      b.group({
        label: `${n} を求める`,
        goal: `${W} の半分を計算する`,
        desc: `$${n}$ は、$#${pen}{${W}=${cm(whole)}}$ のちょうど半分`,
        quiz: choose(`$${n}$ の長さは？`, M(cm(v)), ngl(v, [[whole, `それは $${W}$ ぜんぶの長さだよ`], [other, `それは $${isA ? 'BD' : 'AC'}$ の半分。どちらの対角線の話か、図でたしかめよう`], [half(p.s), '$AB$ の半分は、対角線とは関係がないよ']])),
      });
      b.step(eq(n, `#${pen}{${tx(whole)}}÷2`), { label: '半分にする', desc: `$${W}$ を2等分した1つ分`, ...(first || p.k !== 'per' ? {} : { why: whyDia(66), fig: fig({ AB, AO: [cm(oa), 'a'] }, tk) }) });
      b.step(eq(n, `#${goal ? 'e' : pen}{${cm(v)}}`), { label: '計算する', desc: M(`${tx(whole)}÷2=${tx(v)}`), fig: fig({ AB, ...(p.k === 'per' && !isA ? { AO: [cm(oa), 'a'] as [string, Pen] } : {}), [isA ? 'AO' : 'BO']: [cm(v), goal ? 'e' : pen] }, tk) });
    };
    if (p.k !== 'per') {
      halfStep(p.k === 'oa' ? 'OA' : 'OB');
      const v = p.k === 'oa' ? oa : ob,
        W = p.k === 'oa' ? 'AC' : 'BD',
        far = p.k === 'oa' ? 'OC' : 'OD';
      return b.done({ answer: `$${p.k.toUpperCase()}=${cm(v)}$`, check: `$${far}$ も ${M(cm(v))}。たすと $${tx(v)}+${tx(v)}=${tx(twice(v))}$ で、$${W}$ の長さにもどる。$AB$ や、もう1本の対角線の長さは、使わなくてよかった。`, doneGoal: '長さが分かった' });
    }
    halfStep('OA');
    halfStep('OB');
    const s1 = qadd(oa, ob),
      v = qadd(s1, p.s),
      g = diaGeo(p);
    const all = { AB, AO: [cm(oa), 'a'] as [string, Pen], BO: [cm(ob), 'c'] as [string, Pen] };
    b.group({ label: '3つの辺をたす', goal: '△OAB のまわりの長さを出す', desc: '$△OAB$ の3つの辺 $OA$、$OB$、$AB$ が、ぜんぶ分かった', quiz: chooseSame('$△OAB$ のまわりの長さを求める式は？', `$${tx(oa)}+${tx(ob)}+${tx(p.s)}$`, ngv(v, [[`${tx(p.p)}+${tx(p.q)}+${tx(p.s)}`, qadd(qadd(p.p, p.q), p.s), '$AC$ と $BD$ は、対角線ぜんぶの長さ。三角形の辺は、その半分だよ'], [`${tx(oa)}+${tx(ob)}`, s1, '辺は3つ。$AB$ もたそう']])) });
    b.step(eq('OA+OB+AB', `#a{${tx(oa)}}+#c{${tx(ob)}}+#d{${tx(p.s)}}`), { label: '式にする', desc: '三角形のまわりの長さは、3つの辺の和', fig: fig(all, {}, { back: [poly('tri', [g.O, g.A, g.B], { pen: 'b', fill: 0.16, line: false })] }) });
    b.step(eq('OA+OB+AB', `#e{${cm(v)}}`), { label: '計算する', desc: M(`${tx(oa)}+${tx(ob)}+${tx(p.s)}=${tx(v)}`) });
    return b.done({ answer: `$△OAB$ のまわりの長さは ${M(cm(v))}`, check: `$OA+OB$ は、対角線の和 $${tx(qadd(p.p, p.q))}$ の半分で $${tx(s1)}$。それに $AB=${tx(p.s)}$ をたして $${tx(v)}$。$△OCD$ のまわりも、同じ長さになる。`, doneGoal: 'まわりの長さが分かった' });
  },
  make: (t) =>
    until(() => {
      const p = t.ri(3, 8) * 2,
        q = t.ri(3, 9) * 2,
        s = t.ri(4, 11);
      const a = p / 2,
        b = q / 2;
      return p !== q && s < a + b - 1 && s > Math.abs(a - b) + 1 && s !== a && s !== b && vals('dia', [p, q, s], [t.pick(['oa', 'ob', 'per', 'per'])]);
    }),
};
