/* 平行四辺形になる？：2つの条件から見分ける（cond）、数から見分ける（cnum）。
 * 「なる」ときは5つの条件のどれに当たるかを、「ならない」ときは反例の図を見せる。 */
import { UserError } from '../../core/step.ts';
import { angleScene, carry, wedge, type AngSpec, type LineSpec } from '../../figure/anglefig.ts';
import { angleAt, dist, meet } from '../../figure/geom.ts';
import { poly, type El, type Scene } from '../../figure/scene.ts';
import { eq, say, type Line } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rNum, rOpt, vals } from '../../kit/vals.ts';
import type { Pen } from '../../math/m.ts';
import { CIRC, G_COND, M, cm, dg, fitTo, lerpP, nameAll, num, numField, pgFig, pgram, turnFig, turnPg, tx, type P2, type Pg, type Rat, type Sub } from './base.ts';
import { choose, steps, why } from './kitx.ts';
import { lenTxt } from './len.ts';

/* ================= 事実 ================= */

export type Fk = 'p1' | 'p2' | 's1' | 's2' | 'a1' | 'a2' | 'm1' | 'm2' | 'd' | 'v' | 'n' | 'u1' | 'u2';
export const FK: Fk[] = ['p1', 's1', 'a1', 'm1', 'p2', 's2', 'a2', 'm2', 'd', 'v', 'n', 'u1', 'u2'];
export const FT: Record<Fk, string> = { p1: 'AB // DC', p2: 'AD // BC', s1: 'AB＝DC', s2: 'AD＝BC', a1: '∠A＝∠C', a2: '∠B＝∠D', m1: 'OA＝OC', m2: 'OB＝OD', d: 'AC＝BD', v: 'AC⊥BD', n: 'AB＝BC', u1: '∠A＋∠B＝180°', u2: '∠B＋∠C＝180°' };
const FM: Record<Fk, string> = { p1: 'AB//DC', p2: 'AD//BC', s1: 'AB=DC', s2: 'AD=BC', a1: '∠A=∠C', a2: '∠B=∠D', m1: 'OA=OC', m2: 'OB=OD', d: 'AC=BD', v: 'AC⊥BD', n: 'AB=BC', u1: '∠A+∠B=180°', u2: '∠B+∠C=180°' };
/** となり合う角の和が 180° → 平行、に言いかえる */
const SAME: Partial<Record<Fk, Fk>> = { u1: 'p2', u2: 'p1' };
const norm = (f: Fk): Fk => SAME[f] ?? f;
const isO = (f: Fk): boolean => f === 'm1' || f === 'm2';

export const FIVE: { k: string; t: string }[] = [
  { k: 'topp', t: '2組の向かい合う辺がそれぞれ平行' },
  { k: 'tops', t: '2組の向かい合う辺がそれぞれ等しい' },
  { k: 'topa', t: '2組の向かい合う角がそれぞれ等しい' },
  { k: 'topm', t: '対角線がそれぞれの中点で交わる' },
  { k: 'top1', t: '1組の向かい合う辺が平行でその長さが等しい' },
];
const five = (k: string): string => FIVE.find((x) => x.k === k)!.t;

/** 2つの条件から言えること。cond は当てはまる条件、via は、そのまま当てはまらず1手いるもの */
export interface Judge {
  ok: boolean;
  cond?: string;
  via?: 'pa' | 'pm' | 'am';
}
export function judge(x: Fk, y: Fk): Judge {
  const [a, b] = [norm(x), norm(y)].sort((p, q) => 'psamdvn'.indexOf(p[0]) - 'psamdvn'.indexOf(q[0]) || (p < q ? -1 : 1));
  if (a === b) return { ok: false };
  const k = a[0] + b[0];
  if (k === 'pp') return { ok: true, cond: 'topp' };
  if (k === 'ss') return { ok: true, cond: 'tops' };
  if (k === 'aa') return { ok: true, cond: 'topa' };
  if (k === 'mm') return { ok: true, cond: 'topm' };
  if (k === 'ps') return a[1] === b[1] ? { ok: true, cond: 'top1' } : { ok: false };
  if (k === 'pa') return { ok: true, cond: 'topa', via: 'pa' };
  if (k === 'pm') return { ok: true, cond: 'top1', via: 'pm' };
  if (k === 'am' && a[1] !== b[1]) return { ok: true, cond: 'topm', via: 'am' };
  return { ok: false };
}

/* ---- 反例：2つの条件に合うのに、平行四辺形ではない四角形（A, B, C, D。数値でさがして、テストでたしかめてある） ---- */
type Q4 = [P2, P2, P2, P2];
const q4 = (ax: number, ay: number, cx: number, dx: number, dy: number): Q4 => [[ax, ay], [0, 0], [cx, 0], [dx, dy]];
export const COUNTER: Record<string, Q4> = {
  p1s2: q4(-0.4293, 1.78063, 3.36092, 2.56238, 3.31219),
  p1d: q4(-0.44825, 2.03971, 3.64801, 2.86363, 3.56923),
  p1v: q4(1.63371, 3.73866, 3.44732, 4.37463, 2.12211),
  p1n: q4(-0.520945, 2.954423, 3, 2.235948, 4.333154),
  p2s1: q4(0.76094, 3.05302, 3.45292, 2.69198, 3.05302),
  p2d: q4(0.72928, 2.95427, 3.28703, 2.55775, 2.95427),
  p2v: q4(0.41346, 3.07192, 4.01286, 2.62175, 3.07192),
  p2n: q4(-0.4218, 2.58249, 2.61671, 3.88909, 2.58249),
  s1a1: q4(-1.74658, 3.85455, 3.87279, 0.62111, 2.70826),
  s1a2: q4(2.04195, 3.19848, 2.37264, 3.71701, 3.54859),
  s1m1: q4(-0.3387, 2.1541, 5.23831, 3.88, 1.70583),
  s1m2: q4(1.31567, 1.65319, 4.81635, 5.25722, 2.06632),
  s1d: q4(0.69236, 2.85748, 3.09485, 2.40248, 2.85748),
  s1v: q4(1.75303, 2.81637, 4.07039, 4.03144, 3.31715),
  s1n: q4(1.42999, 2.5299, 2.90607, 2.84583, 2.90545),
  s2a1: q4(0.11503, 2.39272, 4.67401, 4.44953, 0.64388),
  s2a2: q4(0.39889, 0.87821, 3.69197, 3.8899, 2.07966),
  s2m1: q4(0.37602, 3.36754, 0.98713, 1.0852, 2.68089),
  s2m2: q4(1.38984, 2.62609, 1.77145, 3.08803, 3.13028),
  s2d: q4(-0.38048, 1.67577, 2.96791, 2.29644, 2.95741),
  s2v: q4(0.41303, 2.42264, 3.61815, 3.38786, 4.48209),
  s2n: q4(1.34586, 2.30964, 2.67315, 3.70656, 1.05552),
  a1m1: q4(0.74733, 3.39963, 3.48081, 2.97651, 2.39326),
  a1d: q4(1.11461, 3.12554, 2.79808, 2.5705, 2.44859),
  a1v: q4(0.51836, 2.81117, 2.85856, 2.37803, 1.97962),
  a1n: q4(0.78714, 3.72012, 3.80249, 3.22826, 2.61666),
  a2m2: q4(0.4078, 1.88659, 2.76069, 2.16066, 2.69469),
  a2d: q4(0.27014, 2.95247, 2.5721, 3.43377, 1.49174),
  a2v: q4(0.52089, 2.55656, 3.6663, 2.91704, 3.58892),
  a2n: q4(0.72721, 2.82759, 2.91961, 3.96881, 1.20851),
  m1d: q4(1.13286, 2.88507, 4.01662, 3.55871, 1.99382),
  m1v: q4(1.05352, 4.43556, 4.55896, 3.99138, 3.1544),
  m1n: q4(0.64283, 3.08635, 3.15259, 2.69299, 2.18988),
  m2d: q4(-0.0938, 2.67375, 2.29332, 3.26366, 1.48184),
  m2v: q4(0.58442, 2.65618, 3.83181, 3.07196, 3.75571),
  m2n: q4(0.01217, 3.01196, 3.01198, 4.18946, 1.84193),
  vd: q4(0.61691, 3.2217, 4.52179, 3.2217, 3.90487),
  nd: q4(0.55042, 2.89772, 2.94953, 3.54598, 1.25639),
  nv: q4(0.8036, 3.72052, 3.80632, 3.282, 2.6488),
};
export function counterOf(x: Fk, y: Fk): Q4 {
  const [a, b] = [norm(x), norm(y)];
  if (a === b) return COUNTER[a === 'p1' ? 'p1s2' : 'p2s1'];
  const q = COUNTER[a + b] ?? COUNTER[b + a];
  if (!q) throw new Error(`反例が無い：${a} ${b}`);
  return q;
}
const FIT = { x0: 38, y0: 30, x1: 305, y1: 178 };
const place = (q: readonly P2[]): Pg => {
  const [A, B, C, D] = fitTo([q[0], q[1], q[2], q[3]] as const, FIT);
  return { A, B, C, D, O: meet(A, C, B, D)! };
};
/** 2つの条件に合う、平行四辺形（見た目は平行四辺形だが、それだけでは決まらないことを見せる） */
function pgFor(fs: readonly Fk[]): Pg {
  const eqs = fs.includes('n') || fs.includes('v');
  return pgram(fs.includes('d') ? 90 : 66, 1, eqs ? 1 : 1.45, FIT);
}

/* ---- 図の印 ---- */
interface Marked {
  s: Record<string, Partial<LineSpec>>;
  angs: AngSpec[];
}
const P1: Pen = 'a',
  P2n: Pen = 'c';
/** 条件を図の印にする。色は、1つめが青、2つめが緑 */
function marks(g: Pg, fs: readonly [Fk, Pen, boolean?][]): Marked {
  const s: Marked['s'] = {},
    angs: AngSpec[] = [];
  const put = (k: string, o: Partial<LineSpec>): void => void (s[k] = { ...s[k], ...o });
  const an = (id: string, a: P2, o: P2, b: P2, pen: Pen, n: number, x: Partial<AngSpec> = {}): void => void angs.push({ id, w: wedge(a, o, b), pen, n, ...x });
  fs.forEach(([f, pen, hot], i) => {
    const h = { pen, w: 4, ...(hot ? { hot: true } : {}) };
    if (f === 'p1') (put('AB', { ...h, par: 2, parAt: 0.78 }), put('DC', { ...h, par: 2, parAt: 0.78 }));
    if (f === 'p2') (put('AD', { ...h, par: 1 }), put('BC', { ...h, par: 1 }));
    if (f === 's1') (put('AB', { ...h, tick: 1 }), put('DC', { ...h, tick: 1 }));
    if (f === 's2') (put('AD', { ...h, tick: 2 }), put('BC', { ...h, tick: 2 }));
    if (f === 'n') (put('AB', { ...h, tick: 3 }), put('BC', { ...h, tick: 3 }));
    if (f === 'm1') (put('AO', { ...h, tick: 1 }), put('CO', { ...h, tick: 1 }), put('BD', {}));
    if (f === 'm2') (put('BO', { ...h, tick: 2 }), put('DO', { ...h, tick: 2 }), put('AC', {}));
    if (f === 'd') (put('AC', h), put('BD', h));
    if (f === 'v') {
      put('AC', {});
      put('BD', {});
      angs.push({ id: 'vv', w: wedge(g.C, g.O, g.D), pen, right: true });
    }
    if (f === 'a1') (an('wA', g.B, g.A, g.D, pen, 1), an('wC', g.B, g.C, g.D, pen, 1));
    if (f === 'a2') (an('wB', g.A, g.B, g.C, pen, 2), an('wD', g.A, g.D, g.C, pen, 2));
    if (f === 'u1' || f === 'u2') {
      const [p, q] = f === 'u1' ? (['A', 'B'] as const) : (['B', 'C'] as const);
      const r = { A: [g.B, g.A, g.D], B: [g.A, g.B, g.C], C: [g.B, g.C, g.D] } as const;
      an(`u${i}p`, ...r[p], pen, 1, { v: '●' });
      an(`u${i}q`, ...r[q], pen, 1, { v: '○' });
    }
  });
  /* 対角線の半分だけに印があるときは、全体の線と二重にならないように */
  if (s.AO) delete s.AC;
  if (s.BO) delete s.BD;
  return { s, angs };
}
function figOf(g: Pg, fs: readonly [Fk, Pen, boolean?][], alt: string, o: { prev?: Scene | null; fill?: Pen; els?: El[]; back?: El[] } = {}): Scene {
  const m = marks(g, fs);
  const needO = fs.some(([f]) => isO(f) || f === 'd' || f === 'v');
  return pgFig(g, { h: 208, s: m.s, angs: m.angs, o: needO, alt: `${alt}${fs.length ? `。図の印：${fs.map(([f]) => FT[f].replace('//', '平行')).join('、')}` : ''}`, fill: o.fill, els: o.els, back: o.back }, o.prev);
}

/* ---- 5つの条件の「なぜ？」 ---- */
const tri2 = (g: Pg): El[] => [poly('t1', [g.A, g.B, g.C], { pen: 'a', fill: 0.16, line: false }), poly('t2', [g.C, g.D, g.A], { pen: 'b', fill: 0.16, line: false })];
export function whyFive(k: string): Why {
  const g = turnPg(66);
  const f = (s: Record<string, Partial<LineSpec>>, angs: AngSpec[], alt: string, back: El[] = [], o = false): Scene => pgFig(g, { h: 214, s, angs, alt, back, o });
  const w = (id: string, a: P2, c: P2, b: P2, pen: Pen, n: number = 1): AngSpec => ({ id, w: wedge(a, c, b), pen, n });
  if (k === 'top1') {
    /* BC を、向きを変えずに AD まですべらせる */
    const slide = (t: number): Scene => {
      const p = lerpP(g.B, g.A, t),
        q = lerpP(g.C, g.D, t);
      return angleScene({ h: 214, back: [poly('sw', [g.B, p, q, g.C], { pen: 'b', fill: 0.16, line: false })], lines: [{ id: 'bc', a: g.B, b: g.C, par: 1 }, { id: 'mv', a: p, b: q, pen: 'a', w: 5 }, { id: 'l', a: g.B, b: p, pen: 'c' }, { id: 'r', a: g.C, b: q, pen: 'c' }], names: nameAll({ B: g.B, C: g.C, ...(t === 1 ? { A: g.A, D: g.D } : {}) }, g.O), alt: t ? '線分 BC を、向きを変えずにすべらせた図。両はしが動いたあとは、平行な2本の線になる' : '線分 BC' });
    };
    return why('なぜ、1組だけで平行四辺形と言えるの？', '**平行で長さも等しい** 2本は、一方をまっすぐすべらせると、もう一方に重なるから。', [{ play: [slide(0), slide(0.5), slide(1)], note: '両はしの動いたあとが $AB$ と $DC$。同じ向きに動いたから、$AB//DC$ になる' }, { fig: f({ AD: { par: 1, tick: 1 }, BC: { par: 1, tick: 1 }, AC: { help: true } }, [w('x', g.D, g.A, g.C, 'd'), w('y', g.B, g.C, g.A, 'd')], '対角線 AC をひいて、合同な2つの三角形に分けた図', tri2(g)), note: '証明では、対角線をひく。錯角と、共通な $AC$ から $△ABC≡△CDA$（2組の辺とその間の角）。すると、もう1組の錯角も等しい' }], '平行なのと、長さが等しいのが、**同じ1組の辺** であることが大切。');
  }
  if (k === 'tops') return why('なぜ、辺の長さだけで言えるの？', '対角線をひくと、**3組の辺がそれぞれ等しい** 三角形が2つできるから。', [{ play: [f({ AB: { tick: 1 }, DC: { tick: 1 }, AD: { tick: 2 }, BC: { tick: 2 } }, [], '2組の向かい合う辺が等しい四角形'), f({ AB: { tick: 1 }, DC: { tick: 1 }, AD: { tick: 2 }, BC: { tick: 2 }, AC: { help: true } }, [w('p', g.B, g.A, g.C, 'c'), w('q', g.D, g.C, g.A, 'c'), w('x', g.D, g.A, g.C, 'd', 2), w('y', g.B, g.C, g.A, 'd', 2)], '対角線 AC をひくと、合同な三角形が2つでき、錯角が等しくなる', tri2(g))], note: '$△ABC≡△CDA$ だから、**錯角** が2組等しい。錯角が等しいので、2組の辺が平行になる' }], '等しいのは、**向かい合う** 辺どうし。となり合う辺が等しい「たこ形」は、平行四辺形とはかぎらない。');
  if (k === 'topa') return why('なぜ、角の大きさだけで言えるの？', '四角形の内角の和は $360°$。●も○も2つずつだから、**●＋○は半分の $180°$**。', [{ fig: f({}, [{ ...w('a', g.B, g.A, g.D, 'a'), v: '●' }, { ...w('b', g.A, g.B, g.C, 'c'), v: '○' }, { ...w('c', g.B, g.C, g.D, 'a'), v: '●' }, { ...w('d', g.A, g.D, g.C, 'c'), v: '○' }], '向かい合う角に、同じ印をつけた四角形') }, { lines: [eq('●+○+●+○', '360°'), eq('●+○', '180°')], note: 'となり合う角の和が $180°$ なら、錯角（同位角）が等しくなって、向かい合う辺が平行になる' }], '1組の角が等しいだけでは、たこ形のこともある。**2組とも** たしかめよう。');
  if (k === 'topm') return why('なぜ、対角線だけで言えるの？', '$O$ のまわりに **半回転** させると、$A$ は $C$ に、$B$ は $D$ に重なるから。', [{ play: [0, 60, 120, 180].map((d) => turnFig(turnPg(66), d, 'dia')), ms: 500, note: '四角形が、自分にぴったり重なる' }, { text: '証明では、**対頂角** と2組の辺で $△ABO≡△CDO$。錯角が等しくなって $AB//DC$、対応する辺から $AB=CD$ が言える。' }], '「対角線の長さが等しい」とは、べつのこと。$OA=OC$、$OB=OD$ の2つを見よう。');
  return why('なぜ、これだけで言えるの？', '**2組の向かい合う辺が、それぞれ平行な四角形** を、平行四辺形という。言葉の約束（定義）そのもの。', [{ fig: f({ AB: { par: 2 }, DC: { par: 2 }, AD: { par: 1 }, BC: { par: 1 } }, [], '2組の向かい合う辺が平行な四角形') }, { text: 'ほかの4つの条件は、どれも「**だから2組の辺が平行になる**」と証明できたもの。' }], '1組だけが平行な四角形は、台形。平行四辺形とはかぎらない。');
}
const whyList = (): Why => why('平行四辺形になるための条件は？', '5つのうち **どれか1つ** に当てはまれば、いつも平行四辺形になる。', [{ lines: FIVE.map((x, i): Line => say(`${i + 1}．${x.t}`)) }], '5つめは、**同じ1組の辺** が、平行で、長さも等しいこと。');

/* ================= 2つの条件から見分ける ================= */

interface CondP {
  x: Fk;
  y: Fk;
}
const facts = (p: CondP): [Fk, Pen][] => [
  [p.x, P1],
  [p.y, P2n],
];
/** その条件が、何についてのことか */
const WHAT: Record<Fk, string> = { p1: '辺 $AB$ と $DC$ の **平行**', p2: '辺 $AD$ と $BC$ の **平行**', s1: '辺 $AB$ と $DC$ の **長さ**', s2: '辺 $AD$ と $BC$ の **長さ**', a1: '向かい合う **角** $∠A$ と $∠C$', a2: '向かい合う **角** $∠B$ と $∠D$', m1: '対角線 $AC$ の **まん中**', m2: '対角線 $BD$ の **まん中**', d: '2本の対角線の **長さ**', v: '2本の対角線の **交わる角**', n: 'となり合う辺 $AB$ と $BC$ の **長さ**', u1: 'となり合う角 $∠A$ と $∠B$ の **和**', u2: 'となり合う角 $∠B$ と $∠C$ の **和**' };
/** 当てはまらないわけ（条件の種類ごと） */
function whyNot(x: Fk, y: Fk): string {
  const s = new Set([norm(x)[0], norm(y)[0]]),
    [a, b] = [norm(x), norm(y)];
  if (a === b) return `${M(FM[x])} と ${M(FM[y])} は、**同じこと** の言いかえ。分かっているのは、1組の辺が平行なことだけ`;
  if (s.has('p') && s.has('s')) return '平行なのは1組、長さが等しいのは **べつの組**。「同じ1組の辺」になっていない';
  if (s.has('n')) return '$AB$ と $BC$ は **となり合う辺**。5つの条件に出てくるのは、**向かい合う** 辺だけ';
  if (s.has('d')) return '対角線の **長さ** の条件は、5つの中に無い。大切なのは、まん中で交わるかどうか';
  if (s.has('v')) return '対角線が **垂直** という条件は、5つの中に無い。大切なのは、まん中で交わるかどうか';
  if (a[0] === 'a' && b[0] === 'm') return '角は1組だけ、対角線も1本だけ。**もう1組ずつ** 足りない';
  if (a[0] === 'm' && b[0] === 'a') return '角は1組だけ、対角線も1本だけ。**もう1組ずつ** 足りない';
  return '辺が1組、もう1つはべつの種類の話。5つの条件の **どれも、半分しか** そろっていない';
}
/** 反例の図で、平行四辺形でないと分かる所 */
function failOf(q: Q4): { t: string; l: Line } {
  const [A, B, C, D] = q,
    r = (x: number): number => Math.round(x * 10) / 10;
  const k = 6 / Math.max(dist(A, B), dist(B, C), dist(C, D), dist(D, A));
  const s1 = [r(dist(A, B) * k), r(dist(D, C) * k)],
    s2 = [r(dist(A, D) * k), r(dist(B, C) * k)];
  const one = Math.abs(s1[0] - s1[1]) >= Math.abs(s2[0] - s2[1]);
  const [n1, n2] = one ? ['AB', 'DC'] : ['AD', 'BC'];
  return { t: `$${n1}$ と $${n2}$ の長さがちがう`, l: eq(n1, n2, '≠') };
}
const shapeName = (x: Fk, y: Fk): string => {
  const k = [norm(x), norm(y)].sort().join('');
  if (/^p1|^p2|p[12]$/.test(k)) return '台形';
  if (['a1m1', 'a1n', 'a1v', 'm1n', 'm1v', 'nv', 'a2m2', 'a2v', 'm2v'].includes(k)) return 'たこ形';
  return '四角形';
};
function solveCond(p: CondP): KitSolution {
  const b = steps(),
    j = judge(p.x, p.y),
    F = facts(p),
    g = pgFor([norm(p.x), norm(p.y)]);
  const base = '四角形 ABCD。見た目は平行四辺形に見える';
  let last = figOf(g, [], base);
  const lines = [say(`$#a{${FM[p.x]}}$`), say(`$#c{${FM[p.y]}}$`)];
  b.start(lines, { label: '分かっていること', goal: 'いつも平行四辺形になるかを考える', desc: '図は、1つの例。見た目ではなく、**分かっている2つのことだけ** で考える', fig: last });
  last = figOf(g, F.map(([f, q]) => [f, q, true]), base, { prev: last });
  const other = FK.filter((f) => f[0] !== p.x[0] && f[0] !== p.y[0] && f !== 'u1' && f !== 'u2');
  b.add([say(`$#a{${FM[p.x]}}$：${WHAT[p.x]}`), say(`$#c{${FM[p.y]}}$：${WHAT[p.y]}`)], {
    label: '図に印をつける',
    goal: '2つのことが、図のどこの話かを見る',
    desc: '辺の話か、角の話か、対角線の話か。**向かい合う** ものか、**となり合う** ものか',
    fig: last,
    quiz: choose(`$${FM[p.y]}$ は、何の話？`, WHAT[p.y], [WHAT[p.x] !== WHAT[p.y] && [WHAT[p.x], `それは $${FM[p.x]}$ のほうだよ`], [WHAT[other[0]], '記号と、点の名前を、もう一度たしかめよう'], [WHAT[other[2] ?? other[1]], '記号と、点の名前を、もう一度たしかめよう']]),
    why: why('なぜ、印をつけるの？', '5つの条件は、**どの辺（角）の話か** で決まる。印をつけると、組がまちがえずに見える。', [{ lines: [say('$AB$ と $DC$、$AD$ と $BC$ … **向かい合う辺**'), say('$∠A$ と $∠C$、$∠B$ と $∠D$ … **向かい合う角**')], note: '頂点の名前は、まわる順に $A$、$B$、$C$、$D$' }], '図の見た目で「平行四辺形だ」と決めない。印のついていない所は、まだ分からない。'),
  });
  for (const f of [p.x, p.y])
    if (SAME[f]) {
      const to = SAME[f]!,
        [u, w] = f === 'u1' ? ['∠A', '∠B'] : ['∠B', '∠C'];
      last = figOf(g, [[f, P1], [to, 'b', true]], base, { prev: last });
      b.add(eq(FM[f], FM[to], '→'), { label: '平行に言いかえる', goal: '角の和 180° から、平行を見つける', desc: `$${u}$ と $${w}$ の和が $180°$ なら、**錯角が等しくなって** $${FM[to]}$ と言える`, fig: last, quiz: choose(`$${FM[f]}$ から言えるのは？`, M(FM[to]), [[M(FM[to === 'p1' ? 'p2' : 'p1']), `$${u}$ と $${w}$ の間にある辺を見よう。その両がわの2本が、平行になるよ`], [M(`${u}=${w}`), '和が $180°$ なだけで、等しいとはかぎらないよ']]), why: why('なぜ、和が 180° だと平行なの？', `$${w}$ を写すと、$${u}$ のとなりで **一直線** になる。だから、錯角が等しい。`, [{ lines: [eq(`${u}+${w}`, '180°'), eq(`${u}+"となりの角"`, '180°')], note: `くらべると、$${w}$ と「$${u}$ のとなりの角」が等しい。この2つは錯角の位置` }], '和が $180°$ でないときは、2つの辺は平行ではない。') });
    }
  const nx = norm(p.x),
    ny = norm(p.y);
  const NG = (ok?: string): [string, string][] => [
    ...FIVE.filter((x) => x.k !== ok && (x.k === 'top1' || x.k === ({ s: 'tops', a: 'topa', m: 'topm', p: 'topp' } as Record<string, string>)[nx[0]] || x.k === ({ s: 'tops', a: 'topa', m: 'topm', p: 'topp' } as Record<string, string>)[ny[0]])).map((x): [string, string] => [x.t, x.k === 'top1' ? '**同じ1組の辺** が、平行で、長さも等しくなっているかな？' : 'その条件には「2組」（2つ）いるよ。両方とも分かっているかな？']),
    ...FIVE.filter((x) => x.k !== ok).map((x): [string, string] => [x.t, '図の印と、くらべてみよう']),
  ];
  if (!j.ok) {
    b.add(say('5つの条件の **どれにも当てはまらない**'), {
      label: '5つの条件とくらべる',
      goal: '当てはまる条件があるかを調べる',
      desc: whyNot(p.x, p.y),
      quiz: choose('5つの条件の、どれに当てはまる？', 'どれにも当てはまらない', NG().slice(0, 3)),
      why: whyList(),
    });
    const q = counterOf(p.x, p.y),
      h = place(q),
      bad = failOf(q),
      nm = shapeName(p.x, p.y);
    const s1 = figOf(h, F, `${nm} ABCD。2つの条件には合うが、平行四辺形ではない`, { prev: last });
    const from = last;
    b.add([say(`$#a{${FM[p.x]}}$、$#c{${FM[p.y]}}$ に合う **${nm}**`), bad.l], {
      label: '反例の図をかく',
      goal: '条件に合うのに、ちがう形になる例をさがす',
      desc: `2つの印は、そのまま。でも、${bad.t}から、平行四辺形では **ない**`,
      fig: s1,
      tween: carry(from, s1, []),
      ms: 2200,
      quiz: choose('この2つだけで、いつも平行四辺形になる？', 'ならないことがある', [['いつもなる', '5つの条件には当てはまらなかったね。印を守ったまま、べつの形がかけないかな？'], ['ぜったいにならない', 'はじめの図のように、なることもあるよ。「いつも」と言えるかどうかを考えよう']]),
      why: why('なぜ、例が1つあればいいの？', '「**いつも** なる」と言うには、例外が1つもあってはいけない。ならない図（**反例**）が1つでもあれば、「いつも」とは言えない。', [{ play: [figOf(g, F, base), figOf(h, F, `${nm} ABCD`)], note: '同じ印のまま、2つの形がかける' }], '反例は、**2つの条件に合っている** 図でないといけない。'),
    });
    return b.done({ answer: `平行四辺形になるとは **かぎらない**（反例：${nm}）`, check: `反例の図は、${M(FM[p.x])} にも ${M(FM[p.y])} にも合っている。でも、${bad.t}ので、平行四辺形の性質「向かい合う辺は等しい」に合わない。`, doneGoal: '反例が見つかった' });
  }
  if (j.via === 'pa') {
    const par = nx[0] === 'p' ? nx : ny,
      an = nx[0] === 'p' ? ny : nx;
    /* p1（AB//DC）：∠A＋∠D＝180°、∠B＋∠C＝180° */
    const [e1, e2] = par === 'p1' ? [['∠A', '∠D'], ['∠C', '∠B']] : [['∠A', '∠B'], ['∠C', '∠D']];
    const got = an === 'a1' ? 'a2' : 'a1';
    const [l1, l2] = an === 'a1' ? [eq(e1[1], `180°-${e1[0]}`), eq(e2[1], `180°-${e2[0]}`)] : [eq(e1[0], `180°-${e1[1]}`), eq(e2[0], `180°-${e2[1]}`)];
    last = figOf(g, [...F, [got, 'd', true]], base, { prev: last });
    b.add([l1, l2, eq(...(FM[got].split('=') as [string, string]))], {
      label: 'もう1組の角を調べる',
      goal: '平行線から、残りの角も等しいと言う',
      desc: `$${FM[par]}$ だから、となり合う角の和は $180°$。$180°$ から **等しい角** をひくので、残りも等しい`,
      fig: last,
      quiz: choose(`$${FM[par]}$ と $${FM[an]}$ から、次に言えるのは？`, M(FM[got]), [[M(FM.d), '対角線の長さのことは、ここからは分からないよ'], [M(FM.n), 'となり合う辺が等しいとはかぎらないよ']]),
      why: why('なぜ、残りの角も等しいの？', '平行な2本にはさまれた、となり合う角の和は $180°$ だから。', [{ lines: [eq(`${e1[0]}+${e1[1]}`, '180°'), eq(`${e2[0]}+${e2[1]}`, '180°')], note: `$${FM[an]}$ なので、残りの2つも同じ大きさ` }], 'どの2つの角の和が $180°$ なのかは、**平行な辺にはさまれているか** で見分ける。'),
    });
  }
  if (j.via === 'pm') {
    const par = nx[0] === 'p' ? nx : ny,
      m = nx[0] === 'p' ? ny : nx,
      [T, U] = par === 'p1' ? ['ABO', 'CDO'] : ['ADO', 'CBO'],
      s = par === 'p1' ? 's1' : 's2';
    const back = par === 'p1' ? [poly('t1', [g.A, g.B, g.O], { pen: 'a', fill: 0.2, line: false }), poly('t2', [g.C, g.D, g.O], { pen: 'b', fill: 0.2, line: false })] : [poly('t1', [g.A, g.D, g.O], { pen: 'a', fill: 0.2, line: false }), poly('t2', [g.C, g.B, g.O], { pen: 'b', fill: 0.2, line: false })];
    last = figOf(g, [...F, [s, 'd', true]], base, { prev: last, back });
    b.add([eq(`△${T}`, `△${U}`, '≡'), eq(...(FM[s].split('=') as [string, string]))], {
      label: '合同な三角形を使う',
      goal: '対角線でできる2つの三角形をくらべる',
      desc: `$${FM[m]}$、**対頂角**、$${FM[par]}$ の **錯角** から、1組の辺とその両端の角がそれぞれ等しい`,
      fig: last,
      quiz: choose(`$${FM[par]}$ と $${FM[m]}$ から、合同と言える三角形は？`, `$△${T}$ と $△${U}$`, [[`$△${par === 'p1' ? 'ADO' : 'ABO'}$ と $△${par === 'p1' ? 'CBO' : 'CDO'}$`, `平行な $${FM[par].replace('//', '$ と $')}$ が、三角形の辺になっている組を見よう`], ['$△ABO$ と $△ADO$', 'この2つは、となりどうし。対頂角が使える組をさがそう']]),
      why: why('どうして、合同だと分かるの？', '平行線の錯角と、対頂角と、まん中で分けた長さ。**3つの材料** がそろうから。', [{ lines: [say(`$${FM[m]}$（分かっていること）`), say(`$∠${par === 'p1' ? 'AOB' : 'AOD'}=∠${par === 'p1' ? 'COD' : 'COB'}$（対頂角）`), say(`$${FM[par]}$ の錯角`)], note: `合同だから、対応する辺で $${FM[s]}$` }], '合同が言えたら、**対応する辺** がそのまま使える。'),
    });
  }
  if (j.via === 'am') {
    const [v1, v2, ax] = [nx, ny].includes('a1') ? ['A', 'C', 'BD'] : ['B', 'D', 'AC'];
    last = figOf(g, [...F, [ax === 'BD' ? 'm1' : 'm2', 'd', true]], base, { prev: last });
    b.add([say(`$${v1}$ を $O$ のまわりに半回転 → **$${v2}′$**`), eq(`∠${v2}′`, `∠${v1}=∠${v2}`), say(`だから、$${v2}′$ は $${v2}$ と **同じ点**`)], {
      label: '半回転させてみる',
      goal: '対角線のまん中 O を使う',
      desc: `$O$ は $${ax}$ のまん中。$${v1}$ を半回転させた点 $${v2}′$ をとると、対角線がまん中で交わる四角形ができる`,
      fig: last,
      quiz: choose(`$O$ のまわりに半回転させた点 $${v2}′$ について、言えるのは？`, `$∠${v2}′=∠${v1}$`, [[`$∠${v2}′=90°$`, '直角になるとはかぎらないよ。半回転させても、角の大きさはどうなる？'], [`$∠${v2}′+∠${v1}=180°$`, '半回転は、形も大きさも変えない動きだよ']]),
      why: why('なぜ、同じ点だと言えるの？', `$${v2}$ が、半直線 $O${v2}$ の上を $${v2}′$ より遠くへ行くと角は **小さく**、近くへ来ると **大きく** なるから。`, [{ text: `角の大きさがぴったり同じになるのは、$${v2}′$ の所だけ。だから、$O${v1}=O${v2}$ と言える。` }], 'これは、教科書の5つには無い組み合わせ。こういう調べ方もある、と知っておけばよい。'),
    });
  }
  const c = j.cond!;
  last = figOf(g, F, '平行四辺形 ABCD', { prev: last, fill: 'b' });
  b.add(say(`条件：**${five(c)}**`), {
    label: '5つの条件とくらべる',
    goal: '当てはまる条件を見つける',
    desc: c === 'top1' && !j.via ? `$${FM[p.x]}$ と $${FM[p.y]}$ は、**同じ1組の辺** の話。平行で、長さも等しい` : j.via ? '分かったことを合わせると、条件が1つそろった' : '2つのことを合わせると、条件が1つ、ぴったりそろう',
    fig: last,
    quiz: choose('5つの条件の、どれに当てはまる？', five(c), [...NG(c).slice(0, 2), ['どれにも当てはまらない', '分かっていることを2つ合わせて、条件とくらべてみよう']]),
    why: whyFive(c),
  });
  return b.done({ answer: `いつも平行四辺形に **なる**（${five(c)}）`, check: `平行四辺形なら、残りの性質もぜんぶ成り立つはず。図でも、$AB=DC$、$AD=BC$、$∠A=∠C$、$∠B=∠D$、対角線はまん中で交わる、がそろっている。`, doneGoal: '条件に当てはまった' });
}
/** 平行四辺形 → 反例（まとめの図） */
export function condFrames(x: Fk, y: Fk): Scene[] {
  const p: CondP = { x, y };
  return [figOf(pgFor([norm(x), norm(y)]), facts(p), '平行四辺形 ABCD'), figOf(place(counterOf(x, y)), facts(p), `${shapeName(x, y)} ABCD。平行四辺形ではない`)];
}
export const cond: Sub<CondP> = {
  kind: {
    k: 'cond',
    name: '条件で見分ける',
    group: G_COND,
    sub: '2つの条件で、いつもなる？',
    form: '四角形 ABCD（対角線の交点は O）で、\n{a} と {b} が分かっている。\nいつも平行四辺形になる？',
    f: [],
    o: [
      { name: '1つめの条件', items: FK.map((k) => ({ v: k, t: FT[k] })) },
      { name: '2つめの条件', items: [...FK.slice(1), FK[0]].map((k) => ({ v: k, t: FT[k] })) },
    ],
    ex: [vals('cond', [], ['p1', 's1']), vals('cond', [], ['p2', 's1']), vals('cond', [], ['m1', 'm2']), vals('cond', [], ['p1', 'a1']), vals('cond', [], ['n', 'v'])],
    note: '図の見た目ではなく、えらんだ2つだけで考える',
  },
  read(v) {
    const x = rOpt(v, 0, FK),
      y = rOpt(v, 1, FK);
    if (x === y) throw new UserError('同じ条件が2つあります。べつの条件をえらんでください');
    return { x, y };
  },
  fig: (p) => figOf(pgFor([norm(p.x), norm(p.y)]), facts(p), '四角形 ABCD'),
  text: (p) => `平行四辺形になる？：${FT[p.x]}、${FT[p.y]}`,
  ask: (p) => ({ text: `四角形 $ABCD$（対角線の交点は $O$）で、${M(FM[p.x])}、${M(FM[p.y])} が分かっている。\nこの四角形は、いつも平行四辺形になる？` }),
  start: () => 'いつも平行四辺形になるかを考える',
  solve: solveCond,
  make(t) {
    const ok: [Fk, Fk][] = [['p1', 'p2'], ['s1', 's2'], ['a1', 'a2'], ['m1', 'm2'], ['p1', 's1'], ['p2', 's2'], ['p1', 'a1'], ['p2', 'a2'], ['p1', 'm1'], ['p2', 'm2'], ['u1', 'u2'], ['p1', 'u1'], ['s2', 'u1'], ['s1', 'u2']];
    const no: [Fk, Fk][] = [['p1', 's2'], ['p2', 's1'], ['p1', 's2'], ['p2', 's1'], ['n', 'v'], ['d', 'v'], ['s1', 'd'], ['p2', 'd'], ['a1', 'n'], ['m1', 'v'], ['m1', 'd'], ['a1', 'm1'], ['s1', 'a1'], ['p2', 'u1'], ['s1', 'u1'], ['s2', 'n'], ['a2', 'v'], ['p1', 'v']];
    const [x, y] = t.chance(0.5) ? t.pick(ok) : t.pick(no);
    return vals('cond', [], t.chance(0.5) ? [x, y] : [y, x]);
  },
};

/* ================= 数から見分ける ================= */

type Nk = 's' | 'a' | 'o';
interface NumP {
  k: Nk;
  n: Rat[];
}
const NN: Record<Nk, string[]> = { s: ['AB', 'BC', 'CD', 'DA'], a: ['∠A', '∠B', '∠C', '∠D'], o: ['OA', 'OB', 'OC', 'OD'] };
const NT: Record<Nk, string> = { s: '辺 AB、BC、CD、DA の長さ（cm）', a: '角 ∠A、∠B、∠C、∠D の大きさ（°）', o: 'OA、OB、OC、OD の長さ（cm）' };
const val = (p: NumP, i: number): string => (p.k === 'a' ? dg(p.n[i]) : cm(p.n[i]));
const convex = (q: readonly P2[]): boolean => q.every((_, i) => angTurn(q[i], q[(i + 1) % 4], q[(i + 2) % 4]) > 0.02);
const angTurn = (a: P2, b: P2, c: P2): number => ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) / (dist(a, b) * dist(b, c));
/** 数に合う四角形をつくる（A, B, C, D） */
export function quadOf(k: Nk, n: readonly number[]): Q4 | null {
  const R = Math.PI / 180;
  const same = Math.abs(n[0] - n[2]) < 1e-9 && Math.abs(n[1] - n[3]) < 1e-9;
  if (k === 's') {
    const [ab, bc, cd, da] = n;
    let best: Q4 | null = null,
      bs = 0;
    for (let d = 30; d <= 150; d++) {
      if (same && d !== 66) continue;
      const B: P2 = [0, 0],
        C: P2 = [bc, 0],
        A: P2 = [ab * Math.cos(d * R), ab * Math.sin(d * R)],
        e = dist(A, C);
      if (e >= cd + da || e <= Math.abs(cd - da)) continue;
      /* D：A から da、C から cd の点（B の反対がわ） */
      const u = (e * e + da * da - cd * cd) / (2 * e),
        h = Math.sqrt(Math.max(0, da * da - u * u));
      const ex: P2 = [(C[0] - A[0]) / e, (C[1] - A[1]) / e];
      const D: P2 = [A[0] + ex[0] * u - ex[1] * h, A[1] + ex[1] * u + ex[0] * h];
      const q: Q4 = [A, B, C, D];
      if (!convex(q)) continue;
      const s = Math.min(angleAt(D, A, B), angleAt(A, B, C), angleAt(B, C, D), angleAt(C, D, A));
      if (s > bs) (bs = s), (best = q);
    }
    return bs > 24 ? best : null;
  }
  if (k === 'a') {
    const [a, b, c] = n;
    let best: Q4 | null = null,
      bs = 0;
    for (let l = 0.3; l <= 3; l += 0.05) {
      const B: P2 = [0, 0],
        C: P2 = [1.6, 0],
        A: P2 = [l * Math.cos(b * R), l * Math.sin(b * R)];
      /* AD の向き：AB の向き（b+180°）から、A の内角だけ回す */
      const dir = (b + 180 + a) * R,
        dc = (180 - c) * R;
      const D = meet(A, [A[0] + Math.cos(dir), A[1] + Math.sin(dir)], C, [C[0] + Math.cos(dc), C[1] + Math.sin(dc)]);
      if (!D) continue;
      const q: Q4 = [A, B, C, D];
      if (!convex(q)) continue;
      const L = [dist(A, B), dist(B, C), dist(C, D), dist(D, A)];
      let s = Math.min(...L) / Math.max(...L);
      if (same) s = 1 - Math.abs(l - 1.1);
      if (s > bs) (bs = s), (best = q);
    }
    return bs > 0.12 ? best : null;
  }
  const at = (r: number, d: number): P2 => [r * Math.cos(d * R), r * Math.sin(d * R)];
  /* BC が水平になるように、O のまわりに回す */
  const q = [at(n[0], 128), at(n[1], 206), at(n[2], 308), at(n[3], 26)];
  const th = -Math.atan2(q[2][1] - q[1][1], q[2][0] - q[1][0]);
  const r = q.map((v): P2 => [v[0] * Math.cos(th) - v[1] * Math.sin(th), v[0] * Math.sin(th) + v[1] * Math.cos(th)]) as unknown as Q4;
  return convex(r) ? r : null;
}
function numFig(p: NumP, stage: 0 | 1 | 2, prev?: Scene | null, blank?: boolean): Scene {
  const g = place(quadOf(p.k, p.n.map(num))!);
  const pens: Pen[] = stage ? ['a', 'c', 'a', 'c'] : ['k', 'k', 'k', 'k'];
  const t = (i: number): string => (blank ? CIRC[i] : val(p, i));
  const els: El[] = [],
    s: Record<string, Partial<LineSpec>> = {};
  let angs: AngSpec[] = [];
  if (p.k === 's') {
    const E: [P2, P2, string][] = [[g.A, g.B, 'AB'], [g.B, g.C, 'BC'], [g.C, g.D, 'DC'], [g.D, g.A, 'AD']];
    E.forEach(([a, b, k], i) => {
      els.push(lenTxt(`t${i}`, a, b, t(i), g.O, pens[i]));
      if (stage) s[k] = { pen: pens[i], w: 4 };
    });
  } else if (p.k === 'o') {
    (['A', 'B', 'C', 'D'] as const).forEach((n, i) => {
      s[`${n}O`] = stage ? { pen: pens[i], w: 4 } : {};
      const nx = (['B', 'C', 'D', 'A'] as const)[i];
      /* 数は、上下の三角形のがわに置く（横の三角形は、せまいことが多い） */
      els.push(lenTxt(`t${i}`, g[n], g.O, t(i), g[i % 2 ? (['A', 'D'] as const)[i >> 1 ? 0 : 1] : nx], pens[i], 15));
    });
  } else angs = (['A', 'B', 'C', 'D'] as const).map((n, i): AngSpec => ({ id: `w${n}`, w: wedge(g[(['D', 'A', 'B', 'C'] as const)[i]], g[n], g[(['B', 'C', 'D', 'A'] as const)[i]]), v: t(i), pen: stage ? pens[i] : 'g' }));
  return pgFig(g, { h: 210, s, els, angs, o: p.k === 'o', ...(stage === 2 ? { fill: 'b' as Pen } : {}), alt: `四角形 ABCD。${p.n.map((v, i) => `${NN[p.k][i].replace('∠', '角 ')} が ${tx(v)}${p.k === 'a' ? ' 度' : ' cm'}`).join('、')}` }, prev);
}
const numOk = (p: NumP): [boolean, boolean] => [num(p.n[0]) === num(p.n[2]), num(p.n[1]) === num(p.n[3])];
export const cnum: Sub<NumP> = {
  kind: {
    k: 'cnum',
    name: '数で見分ける',
    group: G_COND,
    sub: '4つの長さ・角の大きさから',
    form: '四角形 ABCD（対角線の交点は O）で、\n{a} が、順に\n{0}、{1}、{2}、{3}\n平行四辺形といえる？',
    f: ['1つめ', '2つめ', '3つめ', '4つめ'].map(numField),
    o: [{ name: '分かっているもの', items: (['s', 'a', 'o'] as const).map((k) => ({ v: k, t: NT[k] })) }],
    ex: [vals('cnum', [5, 8, 5, 8], ['s']), vals('cnum', [70, 110, 70, 110], ['a']), vals('cnum', [4, 4, 7, 7], ['s']), vals('cnum', [5, 6, 5, 6], ['o']), vals('cnum', [110, 70, 80, 100], ['a'])],
    note: 'ならぶ順に気をつけよう。頂点は、まわる順に A、B、C、D',
  },
  read(v) {
    const k = rOpt(v, 0, ['s', 'a', 'o'] as const),
      w = NN[k];
    const n = v.f.map((f, i) => {
      const q = rNum(f, w[i], { noFrac: true });
      if (num(q) <= 0) throw new UserError(`${w[i]} は、0 より大きい数にしてください`);
      if (10 % q.d) throw new UserError(`${w[i]} は、小数第1位までにしてください`);
      if (k === 'a' ? num(q) >= 180 : num(q) > 100) throw new UserError(k === 'a' ? `${w[i]} は、180° より小さい角にしてください` : `${w[i]} は、100 cm までにしてください`);
      return q;
    });
    const N = n.map(num);
    if (k === 'a') {
      const s = N.reduce((a, b) => a + b, 0);
      if (Math.abs(s - 360) > 1e-9) throw new UserError(`四角形の内角の和は 360° です。いまの4つの和は ${Math.round(s * 10) / 10}° なので、数を見直してください`);
    } else {
      const mx = Math.max(...N);
      if (k === 's' && mx >= N.reduce((a, b) => a + b, 0) - mx) throw new UserError('この長さでは、四角形がかけません。いちばん長い辺は、残りの3つの辺の和より短くしてください');
      if (mx > 4 * Math.min(...N)) throw new UserError('長さのちがいが大きすぎて、図が細長くなります。いちばん長いものを、いちばん短いものの4倍までにしてください');
    }
    if (!quadOf(k, N)) throw new UserError('この数だと、図がつぶれて見えなくなります。もう少し、ちがいの小さい数にしてください');
    return { k, n };
  },
  fig: (p, blank) => numFig(p, 0, null, blank),
  text: (p) => `平行四辺形？：${NN[p.k].map((x, i) => `${x}＝${tx(p.n[i])}`).join('、')}`,
  ask: (p) => ({ text: `四角形 $ABCD$${p.k === 'o' ? '（対角線の交点は $O$）' : ''}で、${NN[p.k].map((x, i) => M(`${x}=${val(p, i)}`)).join('、')} のとき、この四角形は平行四辺形といえる？` }),
  start: () => '平行四辺形といえるかを調べる',
  solve(p) {
    const b = steps(),
      w = NN[p.k],
      ok = numOk(p),
      yes = ok[0] && ok[1],
      what = p.k === 's' ? '辺' : p.k === 'a' ? '角' : '対角線を分けた長さ';
    let last = numFig(p, 0);
    b.start([say(`$${w[0]}=${val(p, 0)}$、$${w[1]}=${val(p, 1)}$`), say(`$${w[2]}=${val(p, 2)}$、$${w[3]}=${val(p, 3)}$`)], { label: '分かっている数', goal: '平行四辺形といえるかを調べる', desc: '4つの数が、図のどこの大きさかをたしかめる', fig: last });
    last = numFig(p, 1, last);
    const pairT = p.k === 'o' ? '1本の対角線' : `向かい合う${what}`;
    b.add([say(`$#a{${w[0]}}$ と $#a{${w[2]}}$`), say(`$#c{${w[1]}}$ と $#c{${w[3]}}$`)], {
      label: 'くらべる組を決める',
      goal: `${pairT}どうしを、組にする`,
      desc: p.k === 'o' ? '$OA$ と $OC$ で、1本の対角線 $AC$。$OB$ と $OD$ で、もう1本の対角線 $BD$' : `図で **向かい合っている** もの どうしに、同じ色をつけた`.replace('もの どうし', 'ものどうし'),
      fig: last,
      quiz: choose('どの組をくらべればよい？', `$${w[0]}$ と $${w[2]}$、$${w[1]}$ と $${w[3]}$`, [[`$${w[0]}$ と $${w[1]}$、$${w[2]}$ と $${w[3]}$`, p.k === 'o' ? '$O$ は、どの線のまん中かを見たいのかな？ 1本の対角線の上で考えよう' : 'それは、**となり合う** ものどうし。平行四辺形の条件は、どんな位置の話だったかな？'], [`$${w[0]}$ と $${w[3]}$、$${w[1]}$ と $${w[2]}$`, p.k === 'o' ? '$OA$ と $OD$ は、べつの対角線だよ' : `図で、$${w[0]}$ のとなりにあるのは？ 向かいにあるのは？`]]),
      why: why('なぜ、この組をくらべるの？', `平行四辺形になるための条件は、**${p.k === 'o' ? '対角線がそれぞれの中点で交わる' : `向かい合う${what}`}** の話だから。`, [{ lines: [say(p.k === 's' ? five('tops') : p.k === 'a' ? five('topa') : five('topm'))], note: 'この条件に当てはまるかを、数で調べる' }], '数のならぶ順に注意。同じ数が2つずつあっても、**となりどうし** なら、平行四辺形にはならない。'),
    });
    const cmp = (i: number): Line => (ok[i] ? eq(`#${i ? 'c' : 'a'}{${w[i]}}`, `#${i ? 'c' : 'a'}{${w[i + 2]}}`) : eq(`#${i ? 'c' : 'a'}{${w[i]}}`, `#${i ? 'c' : 'a'}{${w[i + 2]}}`, '≠'));
    b.add([cmp(0), cmp(1)], {
      label: '数をくらべる',
      goal: '2組とも等しいかを調べる',
      desc: [0, 1].map((i) => `${M(val(p, i))} と ${M(val(p, i + 2))} は${ok[i] ? '等しい' : 'ちがう'}`).join('。'),
      quiz: choose('等しくなっている組は？', yes ? '2組とも等しい' : ok[0] || ok[1] ? '1組だけ等しい' : 'どちらの組も等しくない', [['2組とも等しい', '数を、組ごとにもう一度見くらべよう'], ['1組だけ等しい', '数を、組ごとにもう一度見くらべよう'], ['どちらの組も等しくない', '数を、組ごとにもう一度見くらべよう']]),
    });
    const c = p.k === 's' ? 'tops' : p.k === 'a' ? 'topa' : 'topm';
    const i = ok[0] ? 1 : 0;
    if (yes) last = numFig(p, 2, last);
    b.add(yes ? say(`条件：**${five(c)}**`) : say(`$${w[i]}≠${w[i + 2]}$ だから、平行四辺形では **ない**`), {
      label: yes ? '条件に当てはまる' : '性質に合わない',
      goal: '平行四辺形といえるかを決める',
      desc: yes ? '2組とも等しいので、条件に当てはまる。だから、いつも平行四辺形になる' : p.k === 'o' ? '平行四辺形なら、対角線はまん中で交わるはず。合わないので、平行四辺形ではない' : `平行四辺形なら、向かい合う${what}は等しいはず。合わないので、平行四辺形ではない`,
      fig: last,
      quiz: choose('この四角形は、平行四辺形といえる？', yes ? 'いえる' : 'いえない', [yes ? ['いえない', '2組とも等しかったね。5つの条件に、当てはまるものはないかな？'] : ['いえる', '「2組とも」等しくなっていたかな？'], ['これだけでは決まらない', yes ? 'この条件に当てはまれば、いつでも平行四辺形になるよ' : '平行四辺形なら、いつも成り立つ性質があったね。それに合っているかな？']]),
      why: yes ? whyFive(c) : why('なぜ、「ない」と言い切れるの？', `平行四辺形なら、**いつも** ${p.k === 'o' ? '対角線はまん中で交わる' : `向かい合う${what}は等しい`}。そうなっていなければ、平行四辺形ではない。`, [{ lines: [eq('"平行四辺形"', p.k === 'o' ? '"まん中で交わる"' : `"向かい合う${what}は等しい"`, '→')], note: `$${w[i]}=${val(p, i)}$、$${w[i + 2]}=${val(p, i + 2)}$ なので、合わない` }], '数が2つずつ同じでも、**位置** がちがえば、平行四辺形ではない。'),
    });
    return b.done({
      answer: yes ? `平行四辺形と **いえる**（${five(c)}）` : `平行四辺形とは **いえない**（$${w[i]}$ と $${w[i + 2]}$ がちがう）`,
      check: yes ? (p.k === 'a' ? `となり合う角の和は $${val(p, 0)}+${val(p, 1)}=180°$。だから、向かい合う辺が平行になっている。` : p.k === 's' ? '図でも、向かい合う辺が平行になっている。対角線をひくと、3組の辺が等しい三角形が2つできる。' : '図でも、向かい合う辺が平行で、長さも等しくなっている。') : `もし平行四辺形なら、$${w[i + 2]}$ は $${w[i]}$ と同じ ${M(val(p, i))} のはず。ところが ${M(val(p, i + 2))} なので、合わない。`,
      doneGoal: '見分けられた',
    });
  },
  make: (t) =>
    until(() => {
      const k = t.pick(['s', 'a', 'o'] as const),
        how = t.pick(['y', 'y', 'near', 'one'] as const);
      let a: number, b: number, n: number[];
      if (k === 'a') {
        a = t.ri(11, 25) * 5;
        b = 180 - a;
        if (a === 90) return null;
        n = how === 'y' ? [a, b, a, b] : how === 'near' ? [a, a, b, b] : [a, b - 10, a, b + 10];
      } else {
        a = t.ri(3, 9);
        b = t.ri(3, 10);
        if (a === b) return null;
        n = how === 'y' ? [a, b, a, b] : how === 'near' ? [a, a, b, b] : [a, b, a, b + t.pick([1, 2])];
      }
      if (n.some((x) => x < 3) || !quadOf(k, n) || Math.max(...n) > 4 * Math.min(...n)) return null;
      return vals('cnum', n, [k]);
    }),
};
