/* 図形の中の面積比：台形の対角線でできる4つの三角形、平行四辺形の中の三角形。
 *
 * どれも「相似な三角形を2乗の比で」→「高さが等しい三角形を底辺の比で」と、1つずつ比の数を図に置いていく。 */
import { backCheck, chooseR, chooseVal, ctr, easyStep, fr, nv, nv2, powStep, Q, qdiv, qadd, qmul, qsub, R, rOpt, rRatios, Rt, rVal, steps, unitStep, UserError, vals, vt, vu, why, type Builder, type Job, type Part, type Ratio, type Rat, type Scene, type Vals } from './base.ts';
import { AKEY, RKEY, low2, pv, pvQ } from './flat.ts';
import { centroid, mesh, paraPts, trapPts, type Leg, type MeshO, type P2, type Pen } from './figs.ts';
import { areaStep, optVal } from './high.ts';
import { whySq } from './whys.ts';

const G4 = '図形の中の面積比';

/* ================ 台形 ================ */
type Tk = 'oad' | 'oab' | 'obc' | 'ocd' | 'all';
const TK = ['oad', 'oab', 'obc', 'ocd', 'all'] as const;
const TN: Record<Tk, string> = { oad: '△OAD', oab: '△OAB', obc: '△OBC', ocd: '△OCD', all: '台形ABCD' };
const TT: Record<Tk, string> = { oad: '$△OAD$', oab: '$△OAB$', obc: '$△OBC$', ocd: '$△OCD$', all: '台形 $ABCD$' };
const TP: Record<Tk, Pen> = { oad: 'a', oab: 'c', obc: 'b', ocd: 'd', all: 'k' };
const TF: Record<Tk, string> = { oad: 'OAD', oab: 'OAB', obc: 'OBC', ocd: 'OCD', all: 'ABCD' };
interface TrapO {
  show?: Partial<Record<Tk, number>>;
  hot?: Tk[];
  glow?: MeshO['glow'];
  high?: MeshO['high'];
  marks?: string[];
  legs?: (Leg | false)[];
  extraFill?: { p: string; pen: Pen };
  diag?: [string, string];
}
class Trap {
  readonly pts: Record<string, P2>;
  readonly N: Record<Tk, number>;
  readonly a: number;
  readonly b: number;
  constructor(a: number, b: number) {
    this.a = a;
    this.b = b;
    this.pts = trapPts(a, b);
    this.N = { oad: a * a, oab: a * b, obc: b * b, ocd: a * b, all: (a + b) ** 2 };
  }
  F(o: TrapO = {}): Scene {
    const { a, b } = this;
    return mesh({
      pts: this.pts,
      segs: ['AB', 'BC', 'CD', 'AD', 'AC', 'BD'],
      par: ['AD', 'BC'],
      fills: [...(['oad', 'oab', 'obc', 'ocd'] as const).map((k) => ({ p: TF[k], pen: TP[k], fill: o.hot ? (o.hot.includes(k) ? 0.34 : 0.05) : 0.2, hot: o.hot?.includes(k) })), o.extraFill && { ...o.extraFill, fill: 0.2, hot: true }],
      glow: o.glow,
      high: o.high,
      marks: [
        { s: 'AD', v: o.marks?.[0] ?? String(a), from: 'O', pen: 'k', d: 16 },
        { s: 'BC', v: o.marks?.[1] ?? String(b), from: 'O', pen: 'k', d: 15 },
        o.diag && { s: 'DO', v: o.diag[0], from: 'A', pen: 'e', d: 10, at: 0.5 },
        o.diag && { s: 'OB', v: o.diag[1], from: 'A', pen: 'e', d: 10, at: 0.5 },
      ],
      tags: (['oad', 'oab', 'obc', 'ocd'] as const).map((k) => o.show?.[k] !== undefined && { id: `t${k}`, at: centroid([...TF[k]].map((c) => this.pts[c])), n: o.show[k]!, pen: TP[k] }),
      nameAt: { O: [15, 0] },
      legend: o.legs,
      legX: 230,
      h: 192,
      alt: 'AD と BC が平行な台形 ABCD の対角線が、点 O で交わっている図',
    });
  }
}
/** △OAD → △OBC → △OAB → △OCD の順に、比の数を決める */
function trapSteps(b: Builder, r: Ratio, t: Trap, L: (show?: Partial<Record<Tk, number>>) => (Leg | false)[], need: { side: boolean; all: boolean }): void {
  const { a, b: c, N } = t;
  if (!r.easy) easyStep(b, r, { L: 'AD:BC', name: 'AD:BC の比', fig: t.F({ legs: L() }) });
  b.add([ctr(`△OAD∽△OCB,"  "OA:OC=${a}:${c}`)], {
    label: '相似な三角形を見つける',
    goal: '4つの三角形の中から、相似な組を見つける',
    desc: `$AD//BC$ だから、$△OAD$ と $△OCB$ は相似。相似比は $AD:CB=${a}:${c}$`,
    why: why('なぜ、上と下の三角形は相似なの？', '平行な線の**錯角が等しい**ので、2組の角がそれぞれ等しくなる。', [{ fig: t.F({ hot: ['oad', 'obc'] }) }, { lines: [ctr('∠OAD=∠OCB'), ctr('∠ODA=∠OBC')], note: '砂時計のような形をさがそう' }], '左右の $△OAB$ と $△OCD$ は、相似とはかぎらない。'),
    quiz: [{ q: '4つの三角形のうち、相似なのは？', ok: '$△OAD$ と $△OCB$', ng: [{ a: '$△OAB$ と $△OCD$', why: '左右の三角形は、形が同じとはかぎらないよ。平行な辺をもつ三角形をさがそう' }, { a: '$△OAD$ と $△OAB$', why: 'となりどうしは、形がちがうよ。平行な辺をもつ三角形をさがそう' }] }],
    fig: t.F({ hot: ['oad', 'obc'], glow: [{ s: 'AD', pen: 'a' }, { s: 'BC', pen: 'b' }], legs: L() }),
  });
  powStep(b, { L: '△OAD:△OCB', a, b: c, k: 2, what: '面積', q: '$△OAD$ と $△OCB$ の面積の比は、どれ？', goal: '上と下の三角形の、面積の比を求める', figs: [t.F({ hot: ['oad', 'obc'], legs: L() }), t.F({ hot: ['oad', 'obc'], show: { oad: N.oad, obc: N.obc }, legs: L({ oad: N.oad, obc: N.obc }) })], why: whySq(a, c) });
  if (!need.side) return;
  const s1 = { oad: N.oad, obc: N.obc, oab: N.oab },
    s2 = { ...s1, ocd: N.ocd };
  b.group({
    label: '左の三角形を求める',
    goal: '高さが等しい三角形をつかって、△OAB を求める',
    desc: `$△OAD:△OAB=OD:OB=${a}:${c}$。$△OAD$ が $${N.oad}$ だから、$△OAB$ は $${N.oab}$`,
    quiz: chooseVal(`$△OAD$ を $${N.oad}$ とみると、$△OAB$ は？`, `$${N.oab}$`, [[`$${N.obc}$`, 'それは $△OBC$ の数。左の三角形は、上の三角形と高さが同じだよ'], [`$${a + c}$`, 'たすのではなく、底辺の比を使おう'], [`$${N.oad}$`, `底辺 $OB$ は $OD$ と同じ長さかな？`], [`$${N.obc - N.oad}$`, 'ひき算ではなく、底辺の比で考えよう'], [`$${N.oab * 2}$`, `$${N.oad}$ の何倍になるか、底辺の比で見よう`]]),
  });
  b.step([ctr(`△OAD:△OAB=OD:OB=${a}:${c}`)], {
    label: '高さが同じ三角形を見る',
    desc: '底辺を直線 $BD$ の上にとると、頂点 $A$ が共通。高さが同じなので、面積の比は底辺の比',
    why: why('なぜ、ここでは2乗しないの？', '$△OAD$ と $△OAB$ は**相似ではなく**、**高さが同じ**三角形。だから、面積の比は底辺の比のまま。', [{ play: [t.F({ hot: ['oad'], high: [{ from: 'A', to: 'BD' }], glow: [{ s: 'OD', pen: 'a' }], diag: [String(a), String(c)] }), t.F({ hot: ['oab'], high: [{ from: 'A', to: 'BD' }], glow: [{ s: 'OB', pen: 'c' }], diag: [String(a), String(c)] })], note: `赤い点線が共通の高さ。底辺は $OD:OB=${a}:${c}$` }], '相似 → 2乗の比。高さが同じ → 底辺の比。どちらなのかを、いつもたしかめよう。'),
    fig: t.F({ hot: ['oad', 'oab'], high: [{ from: 'A', to: 'BD' }], show: { oad: N.oad }, diag: [String(a), String(c)], legs: L({ oad: N.oad, obc: N.obc }) }),
  });
  b.step([ctr(`△OAB=${N.oad}×${fr(c, a)}=${N.oab}`)], { label: '△OAB の数を求める', desc: `$△OAD$ の $${N.oad}$ が、$${fr(c, a)}$ 倍になって $${N.oab}$`, fig: t.F({ hot: ['oab'], show: s1, legs: L(s1) }), fresh: true });
  b.add([ctr(`△OCD=△OAB=${N.ocd}`)], {
    label: '右の三角形も求める',
    goal: '△OCD が、△OAB と等しいことを使う',
    desc: `$△ABC$ と $△DBC$ は面積が等しい。どちらからも $△OBC$ をひくと、$△OAB=△OCD$`,
    why: why('なぜ、左右の三角形は等しいの？', '$△ABC$ と $△DBC$ は、**底辺 BC が共通**で、$AD//BC$ だから**高さも同じ**。面積が等しいので、重なる $△OBC$ をひいた残りも等しい。', [{ play: [t.F({ extraFill: { p: 'ABC', pen: 'c' }, hot: [], high: [{ from: 'A', to: 'BC' }] }), t.F({ extraFill: { p: 'DBC', pen: 'd' }, hot: [], high: [{ from: 'D', to: 'BC' }] }), t.F({ hot: ['oab', 'ocd'] })], note: '左の三角形、右の三角形、そして残り' }]),
    quiz: [{ q: '$△OCD$ の面積について、正しいのは？', ok: '$△OAB$ と等しい', ng: [{ a: '$△OBC$ と等しい', why: '$△ABC$ と $△DBC$ が同じ面積になることに、目をつけよう' }, { a: '$△OAD$ と等しい', why: '$△ABC$ と $△DBC$ の、重なっている所はどこかな？' }] }],
    fig: t.F({ hot: ['oab', 'ocd'], show: s2, legs: L(s2) }),
  });
  if (need.all)
    b.add([ctr(`"台形"ABCD=${N.oad}+${N.oab}+${N.obc}+${N.ocd}=${N.all}`)], {
      label: '台形全体の数を求める',
      goal: '4つの三角形を合わせて、台形全体の数を出す',
      desc: `4つをたすと $${N.all}$。$(${a}+${c})^2$ とも同じになる`,
      why: why('4つたすと、なぜ2乗の形になるの？', `$${a}×${a}+${a}×${c}+${c}×${c}+${c}×${a}$ は、展開の公式 $(x+y)^2=x^2+2xy+y^2$ と同じ形。`, [{ lines: [ctr(`${N.oad}+2×${N.oab}+${N.obc}=(${a}+${c})^2=${N.all}`)] }]),
      quiz: chooseVal('台形全体は、いくつにあたる？', `$${N.all}$`, [[`$${N.oad + N.obc}$`, '左右の三角形も、わすれずにたそう'], [`$${N.all - N.oab}$`, '三角形は4つあるよ'], [`$${a * a + c * c + a + c}$`, '左右の三角形の数を、もう一度見よう']]),
      fig: t.F({ show: s2, legs: L({ ...s2, all: N.all }) }),
      fresh: true,
    });
}
const trapEq = (r: Ratio): void => {
  if (r.n[0] === r.n[1]) throw new UserError('AD と BC の長さが同じだと、平行四辺形になります（4つの三角形の面積は、ぜんぶ等しい）。ちがう長さにしてください');
};
const TRAP_T = '$AD//BC$ の台形 $ABCD$ があり、対角線の交点を $O$ とする。';
function readTrap(v: Vals): Job {
  const r = rRatios(v, [0, 1], 'AD:BC の比', 30);
  trapEq(r);
  const t = new Trap(r.n[0], r.n[1]),
    N = t.N;
  const L = (s: Partial<Record<Tk, number>> = {}): (Leg | false)[] => (['oad', 'oab', 'obc', 'ocd'] as const).map((k) => s[k] !== undefined && { id: k, name: TN[k], n: s[k], pen: TP[k] });
  return {
    text: `台形（AD：BC＝${Rt(r.raw)}）の4つの三角形の面積比`,
    ask: { text: `${TRAP_T}$AD:BC=${R(r.raw)}$ のとき、$△OAD$、$△OAB$、$△OBC$、$△OCD$ の面積の比を求めよう。` },
    start: '4つの三角形の面積の比を求める',
    solve() {
      const b = steps();
      b.start([ctr(`AD//BC,"  "AD:BC=${R(r.raw)}`)], { label: '問題の図', desc: '対角線で、4つの三角形に分かれている', goal: '4つの三角形の面積の比を求める', fig: t.F({ marks: r.raw.map(nv) }) });
      trapSteps(b, r, t, L, { side: true, all: false });
      const all = [N.oad, N.oab, N.obc, N.ocd];
      b.add([ctr('△OAD:△OAB:△OBC:△OCD'), ctr(`=${R(all)}`)], { label: '面積の比を答える', goal: '4つの数を、順にならべる', desc: '図に置いた数を、上・左・下・右の順にならべる', fig: t.F({ show: { oad: N.oad, oab: N.oab, obc: N.obc, ocd: N.ocd }, legs: L({ oad: N.oad, oab: N.oab, obc: N.obc, ocd: N.ocd }) }), fresh: true });
      return b.done({ answer: `$${R(all)}$（$△OAD$、$△OAB$、$△OBC$、$△OCD$ の順）`, check: `別の三角形でくらべてみる。$△OAB:△OBC$ は、底辺の比 $OA:OC=${r.n[0]}:${r.n[1]}$ のはず。$${N.oab}:${N.obc}$ も、簡単にすると $${R(low2(N.oab, N.obc))}$ で合っている！`, doneGoal: '4つの面積の比が求められた！' });
    },
  };
}
function readTrapV(v: Vals): Job {
  const r = rRatios(v, [0, 1], 'AD:BC の比', 30),
    val = rVal(v.f[2], '面積'),
    k1 = rOpt(v, 0, TK),
    k2 = rOpt(v, 1, TK);
  trapEq(r);
  if (k1 === k2) throw new UserError('わかっている面積と、求める面積が同じです。ちがう図形をえらんでください');
  const t = new Trap(r.n[0], r.n[1]),
    N = t.N;
  const [a, c] = r.n;
  const all = k1 === 'all' || k2 === 'all',
    side = all || [k1, k2].some((k) => k === 'oab' || k === 'ocd');
  const shown: Partial<Record<Tk, number>> = side ? { oad: N.oad, oab: N.oab, obc: N.obc, ocd: N.ocd, ...(all ? { all: N.all } : {}) } : { oad: N.oad, obc: N.obc };
  const L =
    (got?: string) =>
    (s: Partial<Record<Tk, number>> = {}): (Leg | false)[] =>
      TK.map((k) => (k === k1 || k === k2) && { id: k, name: TN[k], n: s[k], pen: TP[k], v: k === k1 ? vu(val, 'cm2') : (got ?? '"?"') });
  return {
    text: `台形AD：BC＝${Rt(r.raw)}、${TN[k1]}＝${vt(val)}cm²→${TN[k2]}`,
    ask: { text: `${TRAP_T}$AD:BC=${R(r.raw)}$ で、${TT[k1]} の面積が $${vu(val, 'cm2')}$ のとき、${TT[k2]} の面積を求めよう。` },
    start: `${TN[k2].replace('台形', '台形 ')} の面積を求める`,
    solve() {
      const b = steps();
      b.start([ctr(`AD//BC,"  "AD:BC=${R(r.raw)}`)], { label: '問題の図', desc: `わかっているのは ${TT[k1]}、求めるのは ${TT[k2]}`, goal: `${TN[k2].replace('台形', '台形 ')} の面積を求める`, fig: t.F({ marks: r.raw.map(nv), legs: L()() }) });
      trapSteps(b, r, t, L(), { side, all });
      const got = unitStep(b, {
        from: { name: `${TT[k1]} の面積`, n: N[k1], v: val },
        to: { name: `${TT[k2]} の面積`, n: N[k2] },
        unit: 'cm2',
        what: '面積',
        ng: [
          k1 === 'oad' && k2 !== 'oab' && k2 !== 'ocd' && [qmul(val.q, Q(k2 === 'all' ? N.oad + N.obc : c, k2 === 'all' ? N.oad : a)), k2 === 'all' ? '左右の三角形も、わすれずにたそう' : '相似な三角形の面積だから、2乗の比だよ'],
          (k2 === 'oab' || k2 === 'ocd') && k1 !== 'all' && [qmul(val.q, k1 === 'oad' ? Q(c * c, a * a) : Q(a * a, c * c)), 'それは、相似な三角形のほうの面積だよ'],
        ],
        figs: (st, _o, g) => t.F({ show: shown, hot: st === 'one' ? (k1 === 'all' ? ['oad', 'oab', 'obc', 'ocd'] : [k1]) : k2 === 'all' ? ['oad', 'oab', 'obc', 'ocd'] : [k2], legs: L(st === 'got' ? vu(g, 'cm2') : undefined)(shown) }),
      });
      return b.done({ answer: `$${vu(got, 'cm2')}$`, check: backCheck(val, got, low2(N[k1], N[k2])), doneGoal: '面積が求められた！' });
    },
  };
}

/* ================ 平行四辺形 ABCD、BC の上に E、AE と BD の交点 F ================ */
type Pk = 'abe' | 'bef' | 'abf' | 'afd' | 'fecd';
const PK = ['bef', 'abf', 'afd', 'fecd', 'abe'] as const;
const PN: Record<Pk, string> = { abe: '△ABE', bef: '△BEF', abf: '△ABF', afd: '△AFD', fecd: '四角形FECD' };
const PT: Record<Pk, string> = { abe: '$△ABE$', bef: '$△BEF$', abf: '$△ABF$', afd: '$△AFD$', fecd: '四角形 $FECD$' };
const PM = (k: Pk): string => (k === 'fecd' ? '"四角形"FECD' : PN[k]);
const WH = '"平行四辺形"ABCD';
interface ParaO {
  k: Pk;
  show?: Partial<Record<'bef' | 'abf' | 'afd' | 'fecd', number>>;
  hot?: string[];
  glow?: MeshO['glow'];
  high?: MeshO['high'];
  marks?: [string, string, string?];
  legs?: (Leg | false | null)[];
  diag?: boolean;
  noF?: boolean;
}
export function paraFig(p: number, q: number, o: ParaO): Scene {
  const pts = paraPts(p, q);
  const E = pts.E,
    { A, B, C, D } = pts;
  /* F は AE と BD の交点。BE:DA で分かれる（図の中の本当の比で置く） */
  const k = (E[0] - B[0]) / (C[0] - B[0]),
    t = k / (1 + k);
  const F: P2 = [B[0] + (D[0] - B[0]) * t, B[1] + (D[1] - B[1]) * t];
  const P: Record<string, P2> = o.noF ? { A, B, C, D, E } : { A, B, C, D, E, F };
  const REG: Record<Pk, string> = { abe: 'ABE', bef: 'BEF', abf: 'ABF', afd: 'AFD', fecd: 'FECD' };
  const pens: Record<string, Pen> = { BEF: 'a', ABF: 'c', AFD: 'b', FECD: 'd', ABE: 'a', ABC: 'b', ABD: 'c', BCD: 'd', ABCD: 'd' };
  const hot = o.hot ?? [REG[o.k]];
  return mesh({
    pts: P,
    segs: ['AB', 'BC', 'CD', 'AD', 'AE', ...(o.noF ? [] : ['BD']), ...(o.diag ? ["AC'"] : [])],
    par: ['AD', 'BC'],
    fills: [...hot.map((h) => ({ p: h, pen: pens[h], fill: 0.26, hot: !!o.hot })), ...(o.hot && !hot.includes(REG[o.k]) && !o.show ? [{ p: REG[o.k], pen: pens[REG[o.k]], fill: 0.12 }] : [])],
    glow: o.glow,
    high: o.high,
    marks: [
      { s: 'BE', v: o.marks?.[0] ?? String(p), from: 'A', pen: 'k' },
      { s: 'EC', v: o.marks?.[1] ?? String(q), from: 'A', pen: 'k' },
      !!o.marks?.[2] && { s: 'AD', v: o.marks[2], from: 'B', pen: 'k', d: 15 },
    ],
    tags: (['bef', 'abf', 'afd', 'fecd'] as const).map((x) => o.show?.[x] !== undefined && { id: `t${x}`, at: centroid([...REG[x]].map((c) => P[c])), n: o.show[x]!, pen: pens[REG[x]] }),
    nameAt: { F: [13, 3] },
    legend: (o.legs ?? []).filter((l): l is Leg => !!l),
    legX: 240,
    h: 192,
    alt: `平行四辺形 ABCD の辺 BC の上に点 E があり、${o.noF ? 'A と E を結んだ図' : 'AE と対角線 BD が点 F で交わっている図'}`,
  });
}
const whyHalf = (p: number, q: number, k: Pk): ReturnType<typeof why> =>
  why('なぜ、対角線で半分になるの？', '平行四辺形は、1本の対角線で**合同な2つの三角形**に分かれる。だから、三角形は全体のちょうど半分。', [
    { fig: paraFig(p, q, { k, hot: ['ABC'], diag: true, noF: true }) },
    { lines: [ctr('AB=CD,"  "BC=DA,"  "AC"は共通"')], note: '3組の辺がそれぞれ等しい' },
  ]);
function readPara(v: Vals): Job {
  const r = rRatios(v, [0, 1], 'BE:EC の比', 20),
    k = rOpt(v, 0, PK),
    val = optVal(v, 2, '平行四辺形の面積');
  const [p, q] = r.n,
    s = p + q;
  const N = { bef: p * p, abf: p * s, afd: s * s, fecd: s * (p + s) - p * p, abe: p * (p + s) },
    half = s * (p + s),
    whole = 2 * half,
    K = Q(N[k], whole);
  const leg = (got?: string, n?: number, w?: number): (Leg | null)[] => [
    { id: 'w', name: '全体', pen: 'k', n: w, ...(val ? { v: vu(val, 'cm2') } : {}) },
    { id: 'x', name: k === 'fecd' ? 'FECD' : PN[k], pen: k === 'abe' || k === 'bef' ? 'a' : k === 'abf' ? 'c' : k === 'afd' ? 'b' : 'd', n, v: got ?? (n === undefined ? '"?"' : undefined) },
  ];
  const F = (o: Omit<ParaO, 'k'>): Scene => paraFig(p, q, { k, noF: k === 'abe', legs: leg(), ...o });
  return {
    text: `平行四辺形でBE：EC＝${Rt(r.raw)}→${PN[k]}は全体の何倍`,
    ask: {
      text: `平行四辺形 $ABCD$ の辺 $BC$ の上に点 $E$ があり、$BE:EC=${R(r.raw)}$。${k === 'abe' ? '' : '$AE$ と対角線 $BD$ の交点を $F$ とする。'}\n${val ? `平行四辺形の面積が $${vu(val, 'cm2')}$ のとき、${PT[k]} の面積を求めよう。` : `${PT[k]} の面積は、平行四辺形 $ABCD$ の何倍？`}`,
    },
    start: `${PN[k].replace('四角形', '四角形 ')} が、全体の何倍かを求める`,
    solve() {
      const b = steps();
      b.start([ctr(`BE:EC=${R(r.raw)}`)], { label: '問題の図', desc: `色のついた ${PT[k]} が、平行四辺形のどれだけかを考える`, goal: `${PN[k].replace('四角形', '四角形 ')} が、全体の何倍かを求める`, fig: F({ marks: [nv(r.raw[0]), nv(r.raw[1])] }) });
      if (!r.easy) easyStep(b, r, { L: 'BE:EC', name: 'BE:EC の比', fig: F({}) });
      if (k === 'abe') {
        b.add([ctr(`△ABC=[1/2]×${WH}`)], {
          label: '対角線をひいて、半分にする',
          goal: '平行四辺形を、三角形に分けて考える',
          desc: '対角線 $AC$ をひくと、$△ABC$ は平行四辺形のちょうど半分',
          why: whyHalf(p, q, k),
          quiz: [{ q: '$△ABC$ は、平行四辺形の何倍？', ok: '$[1/2]$', ng: [{ a: '$[1/3]$', why: '対角線は、平行四辺形をいくつに分けるかな？' }, { a: '$[1/4]$', why: '4つに分かれるのは、対角線を2本ひいたときだよ' }] }],
          fig: F({ hot: ['ABC'], diag: true }),
        });
        const k1 = Q(p, s);
        b.add([ctr(`△ABE=[${p}/${s}]△ABC`)], {
          label: '△ABE と △ABC をくらべる',
          goal: '高さが同じことを使って、底辺の比で考える',
          desc: `頂点 $A$ からの高さが同じ。底辺の比は $BE:BC=${p}:${s}$`,
          why: why('なぜ、底辺の比でいいの？', '$△ABE$ と $△ABC$ は、頂点 $A$ が共通で、底辺が同じ直線の上にある。**高さが同じ**だから、面積の比は底辺の比になる。', [{ play: [F({ hot: ['ABC'], diag: true, high: [{ from: 'A', to: 'BC' }], glow: [{ s: 'BC', pen: 'b' }] }), F({ hot: ['ABE'], diag: true, high: [{ from: 'A', to: 'BC' }], glow: [{ s: 'BE', pen: 'a' }] })], note: '赤い点線が、共通の高さ' }]),
          quiz: chooseVal('$△ABE$ は、$△ABC$ の何倍？', `$[${p}/${s}]$`, [[`$${fr(p, q)}$`, `$BC$ 全体は、$${p}$ と $${q}$ を合わせた長さだよ`], [`$[${q}/${s}]$`, '$△ABE$ の底辺は $BE$ だよ'], [`$[${p * p}/${s * s}]$`, '2乗するのは、相似な図形のときだよ']]),
          fig: F({ hot: ['ABE'], diag: true, high: [{ from: 'A', to: 'BC' }], glow: [{ s: 'BE', pen: 'a' }] }),
        });
        b.add([ctr(`△ABE=[${p}/${s}]×[1/2]×${WH}`), ctr(`=${nv2(K)}×${WH}`)], {
          label: '2つの倍率をかける',
          goal: '全体の何倍かを求める',
          desc: `$[1/2]$ 倍の、そのまた $[${p}/${s}]$ 倍で $${nv2(K)}$ 倍`,
          quiz: chooseVal('$△ABE$ は、平行四辺形の何倍？', `$${nv2(K)}$`, [[`$${nv2(k1)}$`, 'それは、$△ABC$ の何倍か、の数だよ'], [`$${nv2(qadd(k1, Q(1, 2)))}$`, 'たすのではなく、かけよう'], [`$[${p}/${2 * q}]$`, `$BC$ 全体は、いくつかな？`]]),
          fig: F({ legs: leg(`${nv2(K)}"倍"`) }),
        });
      } else {
        b.add([ctr(`△FBE∽△FDA,"  "BE:DA=${p}:${s}`)], {
          label: '相似な三角形を見つける',
          goal: '相似な三角形と、相似比を見つける',
          desc: `$BE//AD$ だから相似。$AD=BC$ なので、$AD$ は $${p}+${q}=${s}$ にあたる`,
          why: why(`なぜ、AD は ${s} になるの？`, `平行四辺形の**向かい合う辺は等しい**ので、$AD=BC$。$BC$ は $${p}+${q}=${s}$ だから、$AD$ も $${s}$。`, [{ play: [F({ glow: [{ s: 'BC', pen: 'b' }], hot: [] }), F({ glow: [{ s: 'AD', pen: 'b' }], hot: [], marks: [String(p), String(q), String(s)] }), F({ hot: ['BEF', 'AFD'], marks: [String(p), String(q), String(s)] })], note: '平行な $BE$ と $AD$ で、砂時計の形になる' }], `$AD$ を $${q}$ としてしまうまちがいに注意。`),
          quiz: chooseR('$△FBE$ と $△FDA$ の相似比は？', [p, s], [[[p, q], '$AD$ と等しいのは $EC$ ではなく、$BC$ 全体だよ'], [[p * p, s * s], 'それは面積の比だよ'], [[s, p], '順番が逆になっているよ'], [[q, s], '$△FBE$ の辺は $BE$ だよ']]),
          fig: F({ hot: ['BEF', 'AFD'], glow: [{ s: 'BE', pen: 'a' }, { s: 'AD', pen: 'b' }], marks: [String(p), String(q), String(s)] }),
        });
        powStep(b, { L: '△FBE:△FDA', a: p, b: s, k: 2, what: '面積', q: '$△FBE$ と $△FDA$ の面積の比は、どれ？', goal: '相似な2つの三角形の、面積の比を求める', figs: [F({ hot: ['BEF', 'AFD'], marks: [String(p), String(q), String(s)] }), F({ hot: ['BEF', 'AFD'], show: { bef: N.bef, afd: N.afd } })], why: whySq(p, s) });
        const s1 = { bef: N.bef, afd: N.afd, abf: N.abf };
        b.group({
          label: '△ABF を求める',
          goal: '高さが等しい三角形をつかって、△ABF を求める',
          desc: `$△FBE:△ABF=FE:FA=${p}:${s}$。$△FBE$ が $${N.bef}$ だから、$△ABF$ は $${N.abf}$`,
          quiz: chooseVal(`$△FBE$ を $${N.bef}$ とみると、$△ABF$ は？`, `$${N.abf}$`, [[`$${N.afd}$`, 'それは $△FDA$ の数。$△ABF$ は、$△FBE$ と高さが同じだよ'], [`$${N.bef}$`, '底辺 $FA$ は、$FE$ と同じ長さかな？'], [`$${p + s}$`, 'たすのではなく、底辺の比を使おう'], [`$${p * q}$`, `底辺の比は $${p}:${s}$ だよ`]]),
        });
        b.step([ctr(`△FBE:△ABF=FE:FA=${p}:${s}`)], {
          label: '高さが同じ三角形を見る',
          desc: '底辺を直線 $AE$ の上にとると、頂点 $B$ が共通。高さが同じなので、面積の比は底辺の比',
          why: why('なぜ、ここでは2乗しないの？', '$△FBE$ と $△ABF$ は**相似ではなく**、**高さが同じ**三角形だから。', [{ play: [F({ hot: ['BEF'], high: [{ from: 'B', to: 'AE' }], glow: [{ s: 'EF', pen: 'a' }] }), F({ hot: ['ABF'], high: [{ from: 'B', to: 'AE' }], glow: [{ s: 'AF', pen: 'c' }] })], note: `赤い点線が共通の高さ。底辺は $FE:FA=${p}:${s}$` }]),
          fig: F({ hot: ['BEF', 'ABF'], show: { bef: N.bef, afd: N.afd }, high: [{ from: 'B', to: 'AE' }] }),
        });
        b.step([ctr(`△ABF=${N.bef}×${fr(s, p)}=${N.abf}`)], { label: '△ABF の数を求める', desc: `$△FBE$ の $${N.bef}$ が、$${fr(s, p)}$ 倍になって $${N.abf}$`, fig: F({ hot: ['ABF'], show: s1 }), fresh: true });
        b.group({
          label: '全体の数を求める',
          goal: '平行四辺形全体が、いくつにあたるかを求める',
          desc: `$△ABD$ は $${N.abf}+${N.afd}=${half}$。平行四辺形は、その2倍で $${whole}$`,
          quiz: chooseVal('平行四辺形全体は、いくつにあたる？', `$${whole}$`, [[`$${half}$`, 'それは $△ABD$。平行四辺形の半分だよ'], [`$${N.abf + N.afd + N.bef}$`, 'まだ右下の四角形が残っているよ'], [`$${2 * (N.afd + N.bef)}$`, '$△ABD$ は、どの2つの三角形でできているかな？']]),
        });
        b.step([ctr(`△ABD=${N.abf}+${N.afd}=${half}`)], { label: '△ABD の数を求める', desc: '$△ABF$ と $△AFD$ を合わせると $△ABD$', fig: F({ hot: ['ABD'], show: s1 }), fresh: true });
        b.step([ctr(`${WH}=${half}×2=${whole}`)], { label: '2倍して、全体にする', desc: '対角線 $BD$ で、平行四辺形は半分に分かれる', why: why('なぜ、2倍すると全体になるの？', '平行四辺形は、1本の対角線で**合同な2つの三角形**に分かれる。だから、$△ABD$ の2倍が全体。', [{ play: [F({ hot: ['ABD'] }), F({ hot: ['ABD', 'BCD'] })] }]), fig: F({ hot: ['ABD', 'BCD'], show: s1, legs: leg(undefined, undefined, whole) }), fresh: true });
        const s2 = k === 'fecd' ? { ...s1, fecd: N.fecd } : s1;
        if (k === 'fecd')
          b.add([ctr(`"四角形"FECD=${half}-${N.bef}=${N.fecd}`)], {
            label: '四角形の数を求める',
            goal: '△BCD から、△BEF をひく',
            desc: `$△BCD$ も半分の $${half}$。そこから $△BEF$ の $${N.bef}$ をひく`,
            why: why('なぜ、ひき算で求めるの？', '四角形 $FECD$ は、相似な相手も、高さが同じ相手もない。**知っている三角形からひいて**求める。', [{ play: [F({ hot: ['BCD'] }), F({ hot: ['BCD', 'BEF'] }), F({ hot: ['FECD'] })], note: '$△BCD$ から、$△BEF$ をとりのぞく' }]),
            quiz: chooseVal('四角形 $FECD$ は、いくつにあたる？', `$${N.fecd}$`, [[`$${half}$`, 'それは $△BCD$ ぜんぶ。$△BEF$ をのぞこう'], [`$${whole - N.afd - N.bef}$`, '$△ABF$ も、のぞかないといけないよ'], [`$${N.afd}$`, 'それは $△AFD$ の数だよ']]),
            fig: F({ hot: ['FECD'], show: s2, legs: leg(undefined, N.fecd, whole) }),
            fresh: true,
          });
        const raw = `[${N[k]}/${whole}]`;
        b.add([ctr(`${PM(k)}=${raw}×${WH}`), ...(K.d === whole ? [] : [ctr(`=${nv2(K)}×${WH}`)])], {
          label: '全体の何倍かを答える',
          goal: '比の数を、全体の数でわる',
          desc: `${PT[k]} は $${N[k]}$、全体は $${whole}$。だから $${nv2(K)}$ 倍`,
          quiz: chooseVal(`${PT[k]} は、平行四辺形の何倍？`, `$${nv2(K)}$`, [[`$${nv2(Q(N[k], half))}$`, 'それは、半分の三角形とくらべた数だよ。全体は、その2倍'], [`$${nv2(Q(whole - N[k], whole))}$`, 'それは、のこりの部分のほうだよ'], [`$[1/${whole}]$`, `${PT[k]} は、いくつにあたるかな？`]]),
          fig: F({ show: s2, legs: leg(`${nv2(K)}"倍"`, undefined, whole) }),
        });
      }
      const got = val && areaStep(b, { whole: val, k: K, wholeName: '平行四辺形', name: PT[k], ng: [[qdiv(val.q, Q(2)), 'それは、対角線で分けた半分の面積だよ']], fig: (g) => F({ legs: leg(g) }) });
      return b.done({
        answer: got ? `$${vu(got, 'cm2')}$（全体の $${nv2(K)}$ 倍）` : `$${nv2(K)}$ 倍`,
        check:
          k === 'abe'
            ? `底辺 $BE$ は $BC$ の $[${p}/${s}]$、高さは平行四辺形と同じ。「底辺 × 高さ ÷ 2」だから $[${p}/${s}]×[1/2]=${nv2(K)}$ 倍で、合っている！`
            : `$△ABF$ と $△BEF$ を合わせた $△ABE$ は $${N.abf}+${N.bef}=${N.abe}$ で、全体の $[${N.abe}/${whole}]=${nv2(Q(N.abe, whole))}$。底辺 $BE$ から直接求めた $[${p}/${s}]×[1/2]=${nv2(Q(p, 2 * s))}$ とも合っている！`,
        doneGoal: val ? '面積が求められた！' : '何倍かが求められた！',
      });
    },
  };
}

/* ================ 平行四辺形の △AEF（E は BC 上、F は CD 上） ================ */
function readParaF(v: Vals): Job {
  const r = rRatios(v, [0, 1], 'BE:EC の比', 12),
    u = rRatios(v, [2, 3], 'CF:FD の比', 12),
    val = optVal(v, 4, '平行四辺形の面積');
  const [p, q] = r.n,
    [m, n] = u.n,
    s = p + q,
    w = m + n;
  const kA = Q(p, 2 * s),
    kD = Q(n, 2 * w),
    kC = Q(q * m, 2 * s * w),
    K = qsub(qsub(qsub(Q(1), kA), kD), kC);
  const pts = paraPts(p, q, m, n);
  type Rg = 'ABE' | 'AFD' | 'ECF' | 'AEF' | 'ABC' | 'ACD' | 'BCD' | 'BCF';
  const pens: Record<Rg, Pen> = { ABE: 'b', AFD: 'c', ECF: 'd', AEF: 'a', ABC: 'g', ACD: 'g', BCD: 'g', BCF: 'g' };
  const F = (o: { on?: Rg[]; hot?: Rg; bg?: Rg; seg?: string[]; high?: MeshO['high']; glow?: MeshO['glow']; raw?: boolean; got?: string; ks?: ('ABE' | 'AFD' | 'ECF')[] }): Scene =>
    mesh({
      pts,
      segs: ['AB', 'BC', 'CD', 'AD', 'AE', 'AF', 'EF', ...(o.seg ?? []).map((x) => `${x}'`)],
      fills: [o.bg && { p: o.bg, pen: pens[o.bg], fill: 0.2, hot: true }, ...(o.on ?? ['AEF']).map((x) => ({ p: x, pen: pens[x], fill: 0.26, hot: o.hot === x })), o.hot && !(o.on ?? ['AEF']).includes(o.hot) && { p: o.hot, pen: pens[o.hot], fill: 0.3, hot: true }],
      high: o.high,
      glow: o.glow,
      marks: [
        { s: 'BE', v: o.raw ? nv(r.raw[0]) : String(p), from: 'A' },
        { s: 'EC', v: o.raw ? nv(r.raw[1]) : String(q), from: 'A' },
        /* 小数や分数は横に長いので、点の名前から少しはなす */
        { s: 'CF', v: o.raw ? nv(u.raw[0]) : String(m), from: 'A', ...(o.raw && !u.easy ? { d: 22, size: 13 } : {}) },
        { s: 'FD', v: o.raw ? nv(u.raw[1]) : String(n), from: 'A', ...(o.raw && !u.easy ? { d: 22, size: 13 } : {}) },
      ],
      /* 求めおわった三角形は、全体の何倍かを、右に書きためていく */
      legend: [val && { id: 'w', name: '全体', pen: 'k', v: vu(val, 'cm2') }, ...(o.ks ?? []).map((k) => ({ id: k, name: `△${k}=${nv2({ ABE: kA, AFD: kD, ECF: kC }[k])}`, pen: pens[k] })), { id: 'x', name: '△AEF', pen: 'a', v: o.got ?? '"?"' }],
      legX: 246,
      h: val ? 208 : 192,
      alt: '平行四辺形 ABCD の辺 BC の上に点 E、辺 CD の上に点 F があり、A、E、F を結んだ図',
    });
  const D = [kA, kD, kC].reduce((x, y) => (x * y.d) / g2(x, y.d), 1),
    num = (x: Rat): number => (x.n * D) / x.d;
  return {
    text: `平行四辺形でBE：EC＝${Rt(r.raw)}、CF：FD＝${Rt(u.raw)}→△AEF`,
    ask: { text: `平行四辺形 $ABCD$ の辺 $BC$ の上に点 $E$、辺 $CD$ の上に点 $F$ があり、$BE:EC=${R(r.raw)}$、$CF:FD=${R(u.raw)}$。\n${val ? `平行四辺形の面積が $${vu(val, 'cm2')}$ のとき、$△AEF$ の面積を求めよう。` : '$△AEF$ の面積は、平行四辺形 $ABCD$ の何倍？'}` },
    start: '△AEF が、全体の何倍かを求める',
    solve() {
      const b = steps();
      b.start([ctr(`BE:EC=${R(r.raw)},"  "CF:FD=${R(u.raw)}`)], { label: '問題の図', desc: '$△AEF$ は、すぐには求められない。まわりの3つの三角形に目をつけよう', goal: '△AEF が、全体の何倍かを求める', fig: F({ raw: true }) });
      if (!r.easy) easyStep(b, r, { L: 'BE:EC', name: 'BE:EC の比', fig: F({}) });
      if (!u.easy) easyStep(b, u, { L: 'CF:FD', name: 'CF:FD の比', fig: F({}) });
      const side = (o: { t: 'ABE' | 'AFD'; half: 'ABC' | 'ACD'; a: number; tot: number; base: string; whole: string; K: Rat; line: string }): void => {
        b.group({
          label: `△${o.t} を求める`,
          goal: '平行四辺形の半分と、底辺の比から求める',
          desc: `$△${o.half}$ は全体の $[1/2]$。底辺の比は $${o.base}:${o.whole}=${o.a}:${o.tot}$ だから、$[${o.a}/${o.tot}]×[1/2]=${nv2(o.K)}$`,
          quiz: chooseVal(`$△${o.t}$ は、全体の何倍？`, `$${nv2(o.K)}$`, [[`$[${o.a}/${o.tot}]$`, `それは $△${o.half}$ の何倍か、の数だよ。全体とくらべよう`], o.a < 2 * (o.tot - o.a) && [`$[${o.a}/${2 * (o.tot - o.a)}]$`, `$${o.whole}$ 全体は、$${o.tot}$ だよ`], [`$[${o.tot - o.a}/${2 * o.tot}]$`, `底辺は $${o.base}$ だよ`], 2 * o.a <= o.tot && [`$${nv2(qadd(Q(o.a, o.tot), Q(1, 2)))}$`, 'たすのではなく、「半分の、そのまた何倍」だから、かけよう']]),
        });
        b.step([ctr(`△${o.half}=[1/2]×${WH}`)], {
          label: '対角線で半分にする',
          desc: '対角線 $AC$ をひいて考える',
          ...(o.t === 'ABE' ? { why: why('なぜ、まわりから求めるの？', '$△AEF$ は、底辺も高さも、もとの平行四辺形とそろっていない。**まわりの3つの三角形**なら、どれも底辺の比で求められる。', [{ play: [F({}), F({ on: ['ABE'] }), F({ on: ['ABE', 'AFD'] }), F({ on: ['ABE', 'AFD', 'ECF'] })], note: '全体から、まわりの3つをひけば $△AEF$' }]) } : {}),
          fig: F({ on: o.t === 'ABE' ? [] : ['ABE'], ks: o.t === 'ABE' ? [] : ['ABE'], bg: o.half, seg: ['AC'] }),
          fresh: true,
        });
        b.step([ctr(`△${o.t}=[${o.a}/${o.tot}]×[1/2]=${nv2(o.K)}"（倍）"`)], { label: '底辺の比をかける', desc: `頂点 $A$ が共通で高さが同じ。底辺の比は $${o.base}:${o.whole}=${o.a}:${o.tot}$`, fig: F({ on: o.t === 'ABE' ? [] : ['ABE'], ks: o.t === 'ABE' ? ['ABE'] : ['ABE', 'AFD'], hot: o.t, seg: ['AC'], high: [{ from: 'A', to: o.line }], glow: [{ s: o.base, pen: pens[o.t] }] }), fresh: true });
      };
      side({ t: 'ABE', half: 'ABC', a: p, tot: s, base: 'BE', whole: 'BC', K: kA, line: 'BC' });
      side({ t: 'AFD', half: 'ACD', a: n, tot: w, base: 'FD', whole: 'CD', K: kD, line: 'CD' });
      b.add([ctr(`△ECF=[${q}/${s}]×[${m}/${w}]×[1/2]=${nv2(kC)}"（倍）"`)], {
        label: '△ECF を求める',
        goal: '角 C を共有する △BCD とくらべる',
        desc: `$△BCD$ は全体の $[1/2]$。$EC$ は $BC$ の $[${q}/${s}]$、$CF$ は $CD$ の $[${m}/${w}]$`,
        why: why('なぜ、2つの辺の比をかけるの？', '$△ECF$ と $△BCD$ は、**角 C が共通**。底辺の比で1回、もう1つの辺の比で1回、合わせて2回かける。', [{ play: [F({ on: [], bg: 'BCD', seg: ['BD'] }), F({ on: [], bg: 'BCF', seg: ['BD', 'BF'] }), F({ on: ['ECF'], seg: ['BD', 'BF'] })], note: `$△BCD$ → $△BCF$（$[${m}/${w}]$ 倍）→ $△ECF$（さらに $[${q}/${s}]$ 倍）` }]),
        quiz: chooseVal('$△ECF$ は、全体の何倍？', `$${nv2(kC)}$`, [[`$${nv2(qmul(kC, Q(2)))}$`, 'それは $△BCD$ の何倍か、の数。$△BCD$ は全体の半分だよ'], [`$${nv2(Q(q, 2 * s))}$`, '辺 $CF$ も、$CD$ の一部だよ。もう1つの比もかけよう'], [`$${nv2(Q(p * n, 2 * s * w))}$`, `$△ECF$ の辺は、$EC$ と $CF$ だよ`]]),
        fig: F({ on: ['ABE', 'AFD'], ks: ['ABE', 'AFD', 'ECF'], hot: 'ECF', glow: [{ s: 'EC', pen: 'd' }, { s: 'CF', pen: 'd' }] }),
        fresh: true,
      });
      b.group({
        label: '全体から3つをひく',
        goal: '△AEF が、全体の何倍かを求める',
        desc: `全体を $1$ とみて、まわりの3つをひくと $${nv2(K)}$`,
        quiz: chooseVal('$△AEF$ は、全体の何倍？', `$${nv2(K)}$`, [[`$${nv2(qsub(Q(1), K))}$`, 'それは、まわりの3つを合わせた大きさだよ'], [`$${nv2(qadd(K, kC))}$`, 'まわりの三角形は、3つあるよ'], [`$[1/3]$`, '3つに分かれていても、同じ大きさとはかぎらないよ'], [`$[1/2]$`, 'ひき算を、もう一度たしかめよう']]),
      });
      b.step([ctr(`△AEF=1-${nv2(kA)}-${nv2(kD)}-${nv2(kC)}`)], { label: 'ひき算の式にする', desc: '全体を $1$ とおくと、のこりは「1 − まわり」', why: why('全体を1とみるって、どういうこと？', 'どの部分も「全体の何倍か」の分数で表したので、**全体は $1$**。だから、のこりは「1 − 部分」で求められる。', [{ play: [F({ on: ['ABE', 'AFD', 'ECF', 'AEF'] }), F({ on: ['AEF'] })], note: '4つを合わせると、ちょうど全体（$1$）' }]), fig: F({ ks: ['ABE', 'AFD', 'ECF'], on: ['ABE', 'AFD', 'ECF'] }), fresh: true });
      b.step([ctr(`△AEF=[${D}/${D}]-[${num(kA)}/${D}]-[${num(kD)}/${D}]-[${num(kC)}/${D}]`)], { label: '分母をそろえる', desc: `分母を $${D}$ にそろえる（通分）`, fig: F({ ks: ['ABE', 'AFD', 'ECF'], on: ['ABE', 'AFD', 'ECF', 'AEF'] }) });
      const raw = D - num(kA) - num(kD) - num(kC);
      b.step([ctr(`△AEF=[${raw}/${D}]${K.d === D ? '' : `=${nv2(K)}`}"（倍）"`)], { label: 'ひき算をする', desc: `$${D}-${num(kA)}-${num(kD)}-${num(kC)}=${raw}$`, fig: F({ ks: ['ABE', 'AFD', 'ECF'], hot: 'AEF', got: `${nv2(K)}"倍"` }) });
      const got = val && areaStep(b, { whole: val, k: K, wholeName: '平行四辺形', name: '$△AEF$', ng: [[qdiv(val.q, Q(2)), '$△AEF$ は、ちょうど半分とはかぎらないよ。求めた倍率を使おう']], fig: (g) => F({ hot: 'AEF', got: g }) });
      return b.done({
        answer: got ? `$${vu(got, 'cm2')}$（全体の $${nv2(K)}$ 倍）` : `$${nv2(K)}$ 倍`,
        check: `数を決めてたしかめる。$AB=${w}'cm'$、$BC=${s}'cm'$ の長方形なら、全体は $${s * w}'cm'^2$。まわりは $${nv(Q(p * w, 2))}$、$${nv(Q(n * s, 2))}$、$${nv(Q(q * m, 2))}$ で、のこりは $${nv(qmul(K, Q(s * w)))}'cm'^2$。$${s * w}×${nv2(K)}$ と同じ！`,
        doneGoal: val ? '面積が求められた！' : '何倍かが求められた！',
      });
    },
  };
}
const g2 = (a: number, b: number): number => (b ? g2(b, a % b) : a);

const pr = (v: Vals, i: number): Ratio => rRatios(v, [i, i + 1], '比', 60);
const trapItems = TK.map((k) => ({ v: k, t: TN[k] }));
export const INNER: Part[] = [
  {
    kind: {
      k: 'trap',
      name: '台形の4つの三角形',
      group: G4,
      sub: '対角線でできる三角形の面積の比',
      form: 'AD // BC の台形 ABCD の\n対角線の交点を O とする\nAD : BC = {0} : {1}\n4つの三角形の面積の比は？',
      f: [{ name: 'AD', ...RKEY }, { name: 'BC', ...RKEY }],
      ex: [vals('trap', [1, 2]), vals('trap', [2, 3]), vals('trap', [6, 9])],
      preview: (v) => pv(() => new Trap(pr(v, 0).n[0], pr(v, 0).n[1]).F({ marks: pr(v, 0).raw.map(nv) })),
    },
    read: readTrap,
  },
  {
    kind: {
      k: 'trapv',
      name: '台形の中の面積',
      group: G4,
      sub: '1つの三角形の面積から',
      form: 'AD // BC の台形 ABCD の\n対角線の交点を O とする\nAD : BC = {0} : {1}\n{a} の面積が {2} cm² のとき、\n{b} の面積は？',
      f: [{ name: 'AD', ...RKEY }, { name: 'BC', ...RKEY }, { name: '面積', ...AKEY, keys: ['frac'] }],
      o: [{ name: 'わかっている図形', items: trapItems }, { name: '求める図形', items: [...trapItems].reverse() }],
      ex: [vals('trapv', [2, 3, 8], ['oad', 'all']), vals('trapv', [1, 2, 6], ['oad', 'oab']), vals('trapv', [3, 5, 128], ['all', 'obc'])],
      preview: (v) => pv(() => new Trap(pr(v, 0).n[0], pr(v, 0).n[1]).F({ marks: pr(v, 0).raw.map(nv) })),
    },
    read: readTrapV,
  },
  {
    kind: {
      k: 'para',
      name: '平行四辺形と対角線',
      group: G4,
      sub: '色の部分は、全体の何倍',
      form: '平行四辺形 ABCD の辺 BC 上に E\nBE : EC = {0} : {1}\nAE と BD の交点が F\n{a} は全体の何倍？\n全体の面積 {2} cm²',
      f: [{ name: 'BE', ...RKEY }, { name: 'EC', ...RKEY }, { name: '平行四辺形の面積', ...AKEY, keys: ['frac'] }],
      o: [{ name: '求める図形', items: PK.map((k) => ({ v: k, t: PN[k] })) }],
      ex: [vals('para', [1, 1, ''], ['bef']), vals('para', [1, 2, 48], ['fecd']), vals('para', [2, 1, ''], ['abe'])],
      note: '全体の面積がわからないときは、空のままでよい（何倍かを答える）',
      preview: (v) => pv(() => paraFig(pr(v, 0).n[0], pr(v, 0).n[1], { k: rOpt(v, 0, PK), marks: [nv(pr(v, 0).raw[0]), nv(pr(v, 0).raw[1])] })),
    },
    read: readPara,
  },
  {
    kind: {
      k: 'paraf',
      name: '平行四辺形と三角形',
      group: G4,
      sub: '辺の上の2点と A を結ぶ三角形',
      form: '平行四辺形 ABCD の\n辺 BC 上に E、辺 CD 上に F\nBE : EC = {0} : {1}\nCF : FD = {2} : {3}\n△AEF は全体の何倍？\n全体の面積 {4} cm²',
      f: [{ name: 'BE', ...RKEY }, { name: 'EC', ...RKEY }, { name: 'CF', ...RKEY }, { name: 'FD', ...RKEY }, { name: '平行四辺形の面積', ...AKEY, keys: ['frac'] }],
      ex: [vals('paraf', [1, 1, 1, 1, '']), vals('paraf', [2, 1, 1, 1, 36]), vals('paraf', [1, 2, 1, 2, ''])],
      note: '全体の面積がわからないときは、空のままでよい（何倍かを答える）',
      preview: pvQ(readParaF),
    },
    read: readParaF,
  },
];
