/* 直角三角形の合同：等しいとわかっている2つのことから合同といえるか（rt）、合同な直角三角形をさがす（rfind）。
 * どちらも「まず斜辺を見つける」から始める。斜辺が等しいかどうかで、使う条件が変わるから。 */
import { Q, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { angleScene, wedge, type AngSpec, type LineSpec } from '../../figure/anglefig.ts';
import { centroid, rot, type P2 } from '../../figure/geom.ts';
import { poly, seg, txt, vtx, type El, type Scene } from '../../figure/scene.ts';
import { choose, quiz, steps, why } from '../../kit/build.ts';
import { ctr, eq, say, type Line } from '../../kit/line.ts';
import { seeded } from '../../kit/rng.ts';
import type { Why } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { plain, type Pen } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { G_RT, M, dg, dt, niceAng, num, numField, rAng, rLen, type Ng, type Sub } from './base.ts';

/* ================= 条件の言葉 ================= */

type Cond = 'rha' | 'rhs' | 'sas' | 'asa' | 'sss';
export const COND: Record<Cond, string> = {
  rha: '直角三角形の **斜辺と1つの鋭角** がそれぞれ等しい',
  rhs: '直角三角形の **斜辺と他の1辺** がそれぞれ等しい',
  sas: '**2組の辺とその間の角** がそれぞれ等しい',
  asa: '**1組の辺とその両端の角** がそれぞれ等しい',
  sss: '**3組の辺** がそれぞれ等しい',
};

/* ================= 裏返してくっつける（条件のわけ） ================= */

/** 直角をはさむ1辺が等しい2つの直角三角形を、その辺でくっつけると、二等辺三角形になる。
 *  leg：等しい辺（'b' は AC＝DF、'a' は BC＝EF） */
export function joinFrames(leg: 'a' | 'b', small = false): Scene[] {
  const L = small ? 84 : 96,
    W = small ? 56 : 64;
  const [t, p] = leg === 'b' ? ['A', 'B'] : ['B', 'A'],
    [t2, p2] = leg === 'b' ? ['D', 'E'] : ['E', 'D'];
  const y = 34;
  /* k 0 はなれている、1 裏返した、2 くっついた、3 底角が等しい */
  const at = (k: number): Scene => {
    const c: P2 = [k === 0 ? 120 : k === 1 ? 120 : 171, y],
      c2: P2 = [k === 0 ? 268 : k === 1 ? 210 : 171, y],
      s = k === 0 ? -1 : 1;
    const T: P2 = [c[0], y + L],
      P: P2 = [c[0] - W, y],
      T2: P2 = [c2[0], y + L],
      P2_: P2 = [c2[0] + s * W, y];
    const joined = k >= 2;
    const H = { pen: 'b' as const, w: 3.6 };
    const lines: LineSpec[] = [
      { id: 'h1', a: P, b: T, ...H },
      { id: 'h2', a: P2_, b: T2, ...H },
      { id: 'l1', a: c, b: T, pen: 'c', w: 3 },
      { id: 'l2', a: c2, b: T2, pen: 'c', w: 3 },
      { id: 'm1', a: c, b: P },
      { id: 'm2', a: c2, b: P2_ },
    ];
    const angs: AngSpec[] = [
      { id: 'r1', w: wedge(T, c, P), right: true, pen: 'd' },
      { id: 'r2', w: wedge(T2, c2, P2_), right: true, pen: 'd' },
      ...(k === 3
        ? [
            { id: 'p1', w: wedge(T, P, c), v: '●', pen: 'a' as const, hot: true },
            { id: 'p2', w: wedge(T2, P2_, c2), v: '●', pen: 'a' as const, hot: true },
          ]
        : []),
    ];
    const g1 = centroid([T, P, c]),
      g2 = centroid([T2, P2_, c2]);
    const els: El[] = joined
      ? [vtx('nT', T, `"${t}(${t2})"`, [171, y]), vtx('nP', P, p, g1), vtx('nP2', P2_, p2, g2), txt('nC', c, `"C(F)"`, { dy: 15, size: 15 })]
      : [vtx('nT', T, t, g1), vtx('nP', P, p, g1), vtx('nC', c, 'C', g1), vtx('nT2', T2, t2, g2), vtx('nP2', P2_, p2, g2), vtx('nC2', c2, 'F', g2)];
    return angleScene({
      h: y + L + 26,
      lines,
      angs,
      back: [poly('f1', [T, P, c], { pen: 'a', fill: 0.07, line: false }), poly('f2', [T2, P2_, c2], { pen: 'c', fill: 0.1, line: false })],
      els,
      alt: ['2つの直角三角形。斜辺と、もう1つの辺が等しい', '右の三角形を裏返した図', '等しい辺でくっつけると、1つの大きな三角形になる', '大きな三角形は二等辺三角形で、底角が等しい'][k],
    });
  };
  return [at(0), at(1), at(2), at(3)];
}
/** 斜辺と他の1辺の条件が使えるわけ */
export const whyRhs = (leg: 'a' | 'b'): Why => {
  const [s, s2, h, h2, g, g2] = leg === 'b' ? ['AC', 'DF', 'AB', 'DE', '∠B', '∠E'] : ['BC', 'EF', 'BA', 'ED', '∠A', '∠D'];
  return why(
    'なぜ、斜辺と他の1辺でよいの？',
    '1つを裏返して、等しい辺でくっつけると、**二等辺三角形** になる。だから底角が等しい。',
    [
      { play: joinFrames(leg), ms: 1300, note: `$${s}=${s2}$ でくっつける。$90°+90°=180°$ だから、下の辺はまっすぐ` },
      { text: `$${h}=${h2}$ だから、大きな三角形は二等辺三角形。底角の $${g}$ と $${g2}$ が等しい。これで「斜辺と1つの鋭角」もそろう。` },
    ],
    '直角があるから、下の辺がまっすぐになる。直角でない角では、この条件は使えない。',
  );
};

/* ================= 2つの直角三角形 ================= */

type Itm = 'h' | 'a' | 'b' | 'p' | 'q';
type Mode = 'm' | 'r' | 's';
interface RtP {
  x: Itm;
  y: Itm;
  mode: Mode;
}
/** 等しいもの：左の三角形、右の三角形の呼び名 */
const IT: Record<Itm, readonly [string, string]> = { h: ['AB', 'DE'], a: ['BC', 'EF'], b: ['AC', 'DF'], p: ['∠A', '∠D'], q: ['∠B', '∠E'] };
const isSide = (i: Itm): boolean => i === 'h' || i === 'a' || i === 'b';
const eqOf = (i: Itm): string => IT[i].join('=');
const other = (i: 'p' | 'q'): 'p' | 'q' => (i === 'p' ? 'q' : 'p');

/** 使う条件。rest は「残りの鋭角も等しい」を先に言うかどうか */
export function judge(x: Itm, y: Itm): { c: Cond | null; rest: 'p' | 'q' | null } {
  const has = (i: Itm): boolean => x === i || y === i;
  const an = has('p') ? 'p' : has('q') ? 'q' : null;
  if (has('p') && has('q')) return { c: null, rest: null };
  if (has('h')) return { c: an ? 'rha' : 'rhs', rest: null };
  if (!an) return { c: 'sas', rest: null };
  /* 直角でない角は、その辺の、直角でないほうのはしにあるか */
  const end = has('a') ? 'q' : 'p';
  return { c: 'asa', rest: an === end ? null : other(an) };
}

const W0 = 98,
  H0 = 72;
const LOC: Record<'A' | 'B' | 'C', P2> = { A: [0, H0], B: [W0, 0], C: [0, 0] };
const G0: P2 = [W0 / 3, H0 / 3];
const C1: P2 = [40 + G0[0], 62 + G0[1]],
  C2: P2 = [251, 100];
interface PairOpt {
  /** 0 は離れている、1 は重なった */
  t?: number;
  /** 右の三角形の大きさ */
  k?: number;
  /** 印をつけるもの */
  marks?: readonly Itm[];
  /** とちゅうで分かった角 */
  got?: 'p' | 'q' | null;
  /** 斜辺を目立たせる */
  hyp?: boolean;
  /** 目立たせるもの */
  hot?: readonly (Itm | 'c')[];
  moving?: boolean;
  alt: string;
}
function pair(mode: Mode, o: PairOpt): Scene {
  const t = o.t ?? 0,
    k = o.k ?? 1,
    mix = (a: number, b: number): number => a + (b - a) * t;
  const sx = mode === 'm' ? mix(-1, 1) : 1,
    th = mode === 'r' ? mix(-118, 0) : 0,
    c: P2 = [mix(C2[0], C1[0]), mix(C2[1], C1[1])];
  const put = (p: P2): P2 => {
    const q = rot([(p[0] - G0[0]) * sx * k, (p[1] - G0[1]) * k], th, [0, 0]);
    return [c[0] + q[0], c[1] + q[1]];
  };
  const one = (p: P2): P2 => [C1[0] + p[0] - G0[0], C1[1] + p[1] - G0[1]];
  const T1 = { A: one(LOC.A), B: one(LOC.B), C: one(LOC.C) },
    T2 = { A: put(LOC.A), B: put(LOC.B), C: put(LOC.C) };
  const marks = o.marks ?? [],
    hot = o.hot ?? [];
  const nth = (i: Itm): number => marks.filter((m) => isSide(m) === isSide(i)).indexOf(i) + 1;
  const mk = (n: 1 | 2, T: typeof T1): { lines: LineSpec[]; angs: AngSpec[]; back: El; names: El[] } => {
    const side = (i: Itm, a: P2, b: P2): LineSpec => {
      const on = marks.includes(i),
        hy = i === 'h' && o.hyp;
      return { id: `${i}${n}`, a, b, ...(on ? { tick: nth(i), pen: 'c' as Pen, w: 3.4 } : {}), ...(hy ? { pen: 'b' as Pen, w: 4 } : {}), ...(hot.includes(i) ? { hot: true, w: 4.4 } : {}) };
    };
    const an = (i: 'p' | 'q', w: AngSpec['w']): AngSpec[] =>
      marks.includes(i) ? [{ id: `${i}${n}`, w, pen: 'c', n: nth(i), r: 24, ...(hot.includes(i) ? { hot: true } : {}) }] : o.got === i ? [{ id: `${i}${n}`, w, pen: 'd', n: 2, r: 24, hot: hot.includes(i) }] : [];
    const g = centroid([T.A, T.B, T.C]);
    const nm = n === 1 ? ['A', 'B', 'C'] : ['D', 'E', 'F'];
    const over = t === 1;
    return {
      lines: [side('h', T.A, T.B), side('a', T.B, T.C), side('b', T.A, T.C)],
      angs: o.moving && n === 2 ? [] : [{ id: `r${n}`, w: wedge(T.A, T.C, T.B), right: true, pen: 'd', ...(hot.includes('c') ? { hot: true } : {}) }, ...an('p', wedge(T.B, T.A, T.C)), ...an('q', wedge(T.A, T.B, T.C))],
      back: poly(`f${n}`, [T.A, T.B, T.C], { pen: n === 1 ? 'a' : 'c', fill: n === 1 ? 0.08 : 0.12, line: false }),
      names: over ? (n === 1 ? (['A', 'B', 'C'] as const).map((q, i) => vtx(`n${q}`, T[q], `"${q}(${['D', 'E', 'F'][i]})"`, g, { d: q === 'B' ? 24 : 18 })) : []) : (['A', 'B', 'C'] as const).map((q, i) => vtx(`n${nm[i]}`, T[q], nm[i], g, { d: 14 })),
    };
  };
  const a = mk(1, T1),
    b = mk(2, T2);
  return angleScene({ h: 200, lines: [...a.lines, ...b.lines], angs: [...a.angs, ...b.angs], back: [a.back, b.back], els: [...a.names, ...b.names], alt: o.alt });
}
const ALT = '直角三角形 ABC と DEF。角 C と角 F が 90 度';
const itemText = (i: Itm): string => plain(eqOf(i)).replace(/ /g, '');

export const rt: Sub<RtP> = {
  kind: {
    k: 'rt',
    name: '直角三角形の合同条件',
    group: G_RT,
    sub: '等しいもの2つで合同といえる？',
    form: '∠C＝∠F＝90° の\n直角三角形 ABC と DEF で、\n{a} と {b} がわかっている。\n合同といえる？　図の向き：{c}',
    f: [],
    o: [
      { name: '等しいもの1つめ', items: (['h', 'a', 'b', 'p', 'q'] as Itm[]).map((v) => ({ v, t: itemText(v).replace('=', '＝') })) },
      { name: '等しいもの2つめ', items: (['p', 'q', 'b', 'a', 'h'] as Itm[]).map((v) => ({ v, t: itemText(v).replace('=', '＝') })) },
      { name: '図の向き', items: [{ v: 'm', t: '裏返し' }, { v: 'r', t: '回した図' }, { v: 's', t: '同じ向き' }] },
    ],
    ex: [vals('rt', [], ['h', 'p', 'm']), vals('rt', [], ['h', 'b', 'r']), vals('rt', [], ['a', 'b', 's']), vals('rt', [], ['a', 'p', 'm']), vals('rt', [], ['p', 'q', 'r'])],
    note: '直角のほかに、等しいとわかっているものを2つえらぶ',
  },
  read(v) {
    const x = rOpt(v, 0, ['h', 'a', 'b', 'p', 'q'] as const),
      y = rOpt(v, 1, ['h', 'a', 'b', 'p', 'q'] as const);
    if (x === y) throw new UserError('等しいものが、同じものになっています。2つめは、べつのものをえらんでください');
    return { x, y, mode: rOpt(v, 2, ['m', 'r', 's'] as const) };
  },
  fig: (p) => pair(p.mode, { marks: [p.x, p.y], alt: `${ALT}。${itemText(p.x)}、${itemText(p.y)}` }),
  text: (p) => `直角三角形で ${itemText(p.x)}、${itemText(p.y)} のとき、合同？`,
  ask: (p) => ({ text: `$△ABC$ と $△DEF$ は、$∠C=∠F=90°$ の直角三角形。\n$${eqOf(p.x)}$、$${eqOf(p.y)}$ のとき、合同といえるだろうか。いえるなら、使う条件も答えよう。` }),
  start: () => '合同といえるか、条件を調べる',
  solve(p) {
    const { x, y, mode } = p,
      b = steps(),
      { c, rest } = judge(x, y),
      ms = [x, y] as const,
      hyp = x === 'h' || y === 'h';
    const T = (i: Itm): string => M(eqOf(i));
    b.start(ctr('∠C=∠F=90°'), { label: '問題の図', goal: '合同といえるか、条件を調べる', desc: 'どちらも直角三角形。だから、**直角が1組等しい** ことは、もう分かっている', fig: pair(mode, { alt: ALT, hot: ['c'] }) });
    b.add([eq(...(eqOf(x).split('=') as [string, string])), eq(...(eqOf(y).split('=') as [string, string]))], {
      label: '図に印をつける',
      goal: '等しいとわかっているものを、図で見る',
      desc: `${T(x)} と ${T(y)} に、同じ印をつける。直角と合わせて、材料は **3つ**`,
      fig: pair(mode, { marks: ms, hot: ms, alt: `${ALT}。${itemText(x)}、${itemText(y)} に印` }),
      quiz: choose('直角のほかに、等しいとわかっているのは？', `${T(x)} と ${T(y)}`, [
        ['3組の辺ぜんぶ', '図の見た目では決められないよ。問題文に書いてあるものだけを使おう'],
        ['まだ何も分からない', '問題文をもう一度読もう。等しいものが書いてあるよ'],
      ]),
    });
    b.add(eq('"斜辺"', '#b{AB}" と "#b{DE}'), {
      label: '斜辺をさがす',
      goal: '直角の向かいの辺を見つける',
      desc: `**斜辺** は、直角と **向かい合う辺**。${hyp ? `$${eqOf('h')}$ だから、斜辺が等しい` : '斜辺が等しいとは、書かれていない'}`,
      fig: pair(mode, { marks: ms, hyp: true, hot: ['h', 'c'], alt: `${ALT}。斜辺 AB と DE` }),
      quiz: choose('$△DEF$ の斜辺は、どれ？', '$DE$', [
        ['$EF$', '直角は $∠F$。$F$ を通らない辺が、直角の向かいの辺だよ'],
        ['$DF$', '直角をはさむ辺だね。斜辺は、直角の **向かい** にある辺だよ'],
        ['いちばん下の辺', '図の向きで決めないで、直角の場所から見つけよう'],
      ]),
      why: why('なぜ、斜辺を先に見るの？', '斜辺が等しいときだけ、**直角三角形だけの条件**（2つ）が使える。そうでないときは、ふつうの3つの合同条件で考える。', [
        { fig: pair(mode, { hyp: true, hot: ['c'], alt: `${ALT}。斜辺 AB と DE` }), note: '□（直角）の向かいが斜辺。いちばん長い辺でもある' },
        { lines: [say(`・${COND.rha}`), say(`・${COND.rhs}`)], note: '直角三角形だけの条件。どちらも「斜辺」から始まる' },
      ]),
    });
    if (rest) {
      const from = other(rest),
        [r1, r2] = IT[rest],
        [f1, f2] = IT[from];
      const an = (n: 1 | 2): string => (n === 1 ? f1 : f2);
      b.group({
        label: '残りの鋭角を調べる',
        goal: '辺の両はしの角を、そろえる',
        desc: `内角の和は $180°$。直角と $${f1}$ が等しいから、残りの $${r1}$ と $${r2}$ も等しい`,
        quiz: choose(`$${eqOf(from)}$ から、もう1つ分かることは？`, `$${r1}=${r2}$`, [
          [`$${eqOf('h')}$`, '角だけから、辺の長さは分からないよ。三角形の内角の和を考えよう'],
          ['ほかには分からない', '三角形の3つの角の和は、いつも $180°$ だよ。2つの角が決まると…？'],
        ]),
      });
      const wf = pair(mode, { marks: ms, got: rest, hot: [rest], alt: `${ALT}。残りの鋭角も等しい` });
      b.step([eq(r1, `180°-90°-${an(1)}`), eq(r2, `180°-90°-${an(2)}`)], { label: '残りの角を式にする', desc: '内角の和 $180°$ から、直角と、わかっている角をひく' });
      b.step(eq(`#d{${r1}}`, `#d{${r2}}`), { label: '残りの鋭角も等しい', desc: `同じ数から同じ数をひくから、答えも同じ。$${r1}=${r2}$`, fig: wf, why: why('なぜ、残りの角も等しいの？', '三角形の内角の和は、いつも $180°$。2つの角が等しければ、**残りの1つも等しい**。', [{ play: [pair(mode, { marks: ms, alt: ALT }), wf], note: `むらさきの角が、残りの鋭角` }], `これで $${isSide(x) ? eqOf(x) : eqOf(y)}$ の **両はし** の角がそろう。`) });
    }
    const fig3 = pair(mode, { marks: ms, got: rest, hyp, hot: ['c', ...ms.filter((i) => !(rest && i === other(rest))), ...(rest ? [rest] : [])], alt: `${ALT}。${itemText(x)}、${itemText(y)}` });
    const sd = ms.find(isSide),
      an = ms.find((i) => !isSide(i)) as 'p' | 'q' | undefined,
      leg = ms.find((i) => i === 'a' || i === 'b') as 'a' | 'b' | undefined;
    const NGC: Record<Cond, string> = {
      rha: hyp ? '斜辺のほかに等しいのは、辺かな、角かな？' : '斜辺が等しいとは、書かれていないよ。直角三角形だけの条件は、使えるかな？',
      rhs: hyp ? '斜辺のほかに等しいのは、辺かな、角かな？' : '斜辺が等しいとは、書かれていないよ。直角三角形だけの条件は、使えるかな？',
      sas: '等しい2つの辺と、その **間** の角がそろっているかな？ 印を見なおそう',
      asa: '等しい辺の **両はし** の角が、そろっているかな？ 印を見なおそう',
      sss: '等しいとわかっている辺は、何組あるかな？ 図の印を数えよう',
    };
    const condNg = (ok: Cond | null): Ng[] => (['rhs', 'rha', 'asa', 'sas', 'sss'] as Cond[]).filter((k) => k !== ok).map((k): Ng => [COND[k], NGC[k]]);
    if (c) {
      const sideT = sd ? T(sd) : '';
      const reason: Record<Cond, () => string> = {
        rha: () => `直角、斜辺 ${T('h')}、鋭角 ${an ? T(an) : ''} がそろった`,
        rhs: () => `直角、斜辺 ${T('h')}、他の1辺 ${leg ? T(leg) : ''} がそろった`,
        sas: () => `$∠C$ と $∠F$ は、等しい2つの辺の **間** にある。直角三角形だけの条件は使わない`,
        asa: () => `${sideT} の両はしに、直角と ${T((rest ?? an) as Itm)} がある`,
        sss: () => '',
      };
      const whys: Record<Cond, () => Why> = {
        rha: () =>
          why('なぜ、斜辺と1つの鋭角でよいの？', '直角ともう1つの角が等しいから、**残りの鋭角も等しい**。すると「1組の辺とその両端の角」になる。', [
            { play: [pair(mode, { marks: ms, hyp: true, alt: ALT }), pair(mode, { marks: ms, got: other(an!), hyp: true, hot: ['h', other(an!)], alt: `${ALT}。残りの鋭角も等しい` })], note: '斜辺の両はしの角が、どちらも等しくなる' },
          ], '「2つの角と1つの辺」ではなく、「直角三角形の斜辺と1つの鋭角」と書く。'),
        rhs: () => whyRhs(leg!),
        sas: () => why('なぜ、斜辺がないのに言えるの？', '直角 $90°$ も、りっぱな「等しい角」。2つの辺にはさまれているから、ふつうの合同条件が使える。', [{ fig: pair(mode, { marks: ms, hot: ['c', 'a', 'b'], alt: ALT }), note: '等しい2つの辺が、直角をはさんでいる' }], '「直角三角形だから、かならず直角三角形の条件を使う」わけではない。'),
        asa: () => why('なぜ、「両端の角」と言えるの？', `$${isSide(x) ? eqOf(x) : eqOf(y)}$ の片方のはしは直角、もう片方のはしは、等しい鋭角。だから、両はしの角が等しい。`, [{ fig: pair(mode, { marks: ms, got: rest, hot: ['c', ...(leg ? [leg] : [])], alt: ALT }), note: '等しい辺の両はしを見よう' }], '斜辺が等しいわけではないので、「斜辺と1つの鋭角」とは書かない。'),
        sss: () => why('', ''),
      };
      b.add(say(COND[c]), {
        label: '合同条件を言う',
        goal: 'そろった3つに合う条件をえらぶ',
        desc: reason[c](),
        fig: fig3,
        quiz: choose('使える条件は、どれ？', COND[c], condNg(c)),
        why: whys[c](),
      });
      b.add(ctr('△ABC≡△DEF'), {
        label: '重ねて確かめる',
        goal: '合同を、対応する順に書く',
        desc: `条件に当てはまるから、合同。${mode === 'm' ? '裏返すと' : mode === 'r' ? '回すと' : 'すべらせると'}、ぴったり重なる`,
        fig: pair(mode, { t: 1, marks: ms, got: rest, alt: '2つの直角三角形が、ぴったり重なった図' }),
        tween: (t) => pair(mode, { t: t >= 1 ? 1 : t * 0.999, marks: ms, moving: t < 1, alt: ALT }),
        ms: 2000,
        quiz: choose('合同を表す式は、どれ？', '$△ABC≡△DEF$', [
          ['$△ABC≡△EDF$', '$A$ と重なるのは $D$、$B$ と重なるのは $E$ だよ。順をそろえよう'],
          ['$△ABC≡△FED$', '直角の頂点どうし（$C$ と $F$）が、同じ順番に来ているかな？'],
        ]),
      });
      return b.done({
        answer: `合同といえる。条件は「${COND[c].replace(/\*\*/g, '').replace(/ /g, '')}」`,
        check: { rha: `斜辺と鋭角が決まると、残りの鋭角も $90°$ から決まる。だから、形も大きさも1つに決まる`, rhs: `裏返してくっつけると二等辺三角形になり、残りの角も等しくなる。三角形は1つに決まる`, sas: `直角の両がわの辺の長さが決まると、斜辺は、2つの点を結ぶだけ。三角形は1つに決まる`, asa: `辺を1本かいて、両はしに決まった角をかくと、2本の線が交わる所は1つだけ。三角形は1つに決まる`, sss: '' }[c],
        doneGoal: '合同といえるか、分かった',
      });
    }
    const small = pair(mode, { k: 0.66, marks: ms, alt: `${ALT}。角は同じだが、大きさがちがう` });
    b.add(say('等しいのは、**角だけ**。辺が1つも無い'), {
      label: '合同条件に合うか見る',
      goal: 'そろった3つに合う条件をさがす',
      desc: '等しい角は3組あるけれど、どの合同条件にも、**辺** が入っている',
      fig: fig3,
      quiz: choose('この3つで、合同といえる？', '角だけなので、いえない', condNg(null).slice(1, 3).concat([['3組の角がそれぞれ等しいから、いえる', 'そういう合同条件は、あったかな？ 3つの条件には、どれも辺が入っているよ']])),
      why: why('なぜ、角だけではだめなの？', '角が同じでも、**大きさ** がちがう三角形をかけるから。', [{ play: [fig3, small], ms: 1500, note: '角はそのままで、右の三角形だけを小さくできる' }], '三角定規にも、大きいものと小さいものがある。角は同じでも、合同ではない。'),
    });
    b.add(say('合同とは **いえない**'), {
      label: '大きさを変えてみる',
      goal: '合同でない例を、図で見る',
      desc: '角は同じまま、大きさを変えられる。だから、ぴったり重なるとはかぎらない',
      fig: small,
      ms: 1600,
      quiz: choose('あと1つ、何が等しければ合同といえる？', '対応する、どれか1組の辺', [
        ['もう1組の角', '角は、もう3組とも等しいよ。大きさを決めるものが足りないね'],
        ['何があっても、いえない', '大きささえ決まれば、いえるよ。大きさを決めるのは、何かな？'],
      ]),
    });
    return b.done({ answer: '合同とはいえない（辺が1つも等しいといえないから）', check: '角が同じで大きさだけちがう直角三角形が、いくつもかける。1組でも辺が等しければ、大きさが決まって、合同といえる', doneGoal: '合同といえるか、分かった' });
  },
  make(t, lv) {
    const mode = t.pick(['m', 'r', 'r', 's']);
    const all: [Itm, Itm][] = [['h', 'p'], ['h', 'q'], ['h', 'a'], ['h', 'b'], ['h', 'p'], ['h', 'b'], ['a', 'b'], ['a', 'q'], ['b', 'p'], ['a', 'p'], ['b', 'q'], ['p', 'q']];
    void lv;
    return vals('rt', [], [...t.pick(all), mode]);
  },
};

/* ================= 合同なものをさがす ================= */

type RfK = 'g' | 's';
interface RfP {
  c: Rat;
  k: RfK;
  v: Rat;
}
type CandId = 'ok' | 'leg' | 'non';
interface Cand {
  id: CandId;
  /** 斜辺・となりの辺・高さ・鋭角（底）・鋭角（上）に書く文字。無いものは書かない */
  lab: Partial<Record<'h' | 'a' | 'b' | 'q' | 'p', string>>;
  /** 図での、底の鋭角と、斜辺の長さ（px） */
  ang: number;
  size: number;
  rot: number;
  flip: boolean;
}
const cmx = (q: Rat): string => `${nMx(q, true)}'cm'`;
const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
/** 図にかくときの、底の鋭角（細すぎる形は、見やすく直す） */
const angOf = (p: RfP): number => clamp(p.k === 'g' ? num(p.v) : (Math.acos(num(p.v) / num(p.c)) * 180) / Math.PI, 26, 64);
function cands(p: RfP): Cand[] {
  const a = angOf(p);
  const list: Cand[] =
    p.k === 'g'
      ? [
          { id: 'ok', lab: { h: cmx(p.c), p: dg(Q(90 * p.v.d - p.v.n, p.v.d)) }, ang: a, size: 86, rot: 180, flip: false },
          { id: 'leg', lab: { a: cmx(p.c), q: dg(p.v) }, ang: a, size: 96, rot: 0, flip: true },
          { id: 'non', lab: { q: dg(p.v), p: dg(Q(90 * p.v.d - p.v.n, p.v.d)) }, ang: a, size: 74, rot: 0, flip: false },
        ]
      : [
          { id: 'ok', lab: { h: cmx(p.c), a: cmx(p.v) }, ang: a, size: 86, rot: 180, flip: false },
          { id: 'leg', lab: { a: cmx(p.c), b: cmx(p.v) }, ang: clamp((Math.atan2(num(p.v), num(p.c)) * 180) / Math.PI, 26, 64), size: 94, rot: 0, flip: true },
          { id: 'non', lab: { b: cmx(p.c), a: cmx(p.v) }, ang: clamp((Math.atan2(num(p.c), num(p.v)) * 180) / Math.PI, 26, 64), size: 94, rot: 0, flip: false },
        ];
  /* 斜辺のちがうものを1つ入れる（辺のとき）。「どちらかの辺が同じ」だけでは足りないことを見るため */
  if (p.k === 's') list[2] = { id: 'non', lab: { h: cmx(Q(p.c.n + p.c.d, p.c.d)), a: cmx(p.v) }, ang: a, size: 94, rot: 0, flip: false };
  const r = seeded(`${nMx(p.c, true)}/${p.k}/${nMx(p.v, true)}`);
  const n = Math.floor(r() * 3) % 3;
  return [...list.slice(n), ...list.slice(0, n)];
}
const KANA = ['ア', 'イ', 'ウ'];
function rtTri(c: Pick<Cand, 'ang' | 'size' | 'rot' | 'flip'>, at: P2, box = 200): { A: P2; B: P2; C: P2 } {
  const r = (c.ang * Math.PI) / 180,
    k = Math.min(1, box / Math.max(c.size * Math.cos(r), c.size * Math.sin(r)));
  const w = c.size * k * Math.cos(r),
    h = c.size * k * Math.sin(r);
  /* 直角三角形を囲む四角の、まん中を at に合わせる */
  const f = (p: P2): P2 => {
    const q = rot([(p[0] - w / 2) * (c.flip ? -1 : 1), p[1] - h / 2], c.rot, [0, 0]);
    return [at[0] + q[0], at[1] + q[1]];
  };
  return { A: f([0, h]), B: f([w, 0]), C: f([0, 0]) };
}
/** 辺の長さの文字を、線にかからないように、辺の外がわに置く（ななめの辺ほど、文字の幅のぶんだけ遠くへ） */
function sideLab(id: string, a: P2, b: P2, v: string, from: P2, size: number, o: { pen?: Pen; o?: number }): El {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    m: P2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let n: P2 = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  if (n[0] * (m[0] - from[0]) + n[1] * (m[1] - from[1]) < 0) n = [-n[0], -n[1]];
  const w = [...plain(v)].length * size * 0.55,
    d = 5 + (Math.abs(n[0]) * w) / 2 + Math.abs(n[1]) * size * 0.55;
  return txt(id, [m[0] + n[0] * d, m[1] + n[1] * d], v, { size, ...o });
}
interface RfFig {
  /** いまくらべているもの（番号） */
  on?: number;
  /** もとの三角形に書きたす、もう1つの鋭角 */
  rest?: string;
  /** 済んだもの：○ か × */
  mark?: Record<number, boolean>;
  hyp?: boolean;
}
function rfFig(p: RfP, o: RfFig = {}): Scene {
  const lines: LineSpec[] = [],
    angs: AngSpec[] = [],
    back: El[] = [],
    els: El[] = [];
  const draw = (id: string, T: { A: P2; B: P2; C: P2 }, lab: Cand['lab'], dim: boolean, on: boolean, size: number): void => {
    const g = centroid([T.A, T.B, T.C]),
      op = dim ? { o: 0.3 } : {};
    const S = (k: 'h' | 'a' | 'b', a: P2, b: P2): void => {
      const mark = lab[k];
      lines.push({ id: `${id}${k}`, a, b, ...op, ...(k === 'h' && (o.hyp || on) && !dim ? { pen: 'b', w: 3.8 } : {}) });
      if (mark) els.push(sideLab(`${id}t${k}`, a, b, mark, g, size, { ...(o.hyp || o.on !== undefined ? { pen: k === 'h' ? 'b' : 'c' } : {}), ...op }));
    };
    S('h', T.A, T.B);
    S('a', T.B, T.C);
    S('b', T.A, T.C);
    back.push(poly(`${id}f`, [T.A, T.B, T.C], { pen: id === 't' ? 'a' : 'c', fill: dim ? 0.03 : 0.09, line: false }));
    angs.push({ id: `${id}r`, w: wedge(T.A, T.C, T.B), right: true, pen: 'd', ...op });
    if (lab.q) angs.push({ id: `${id}q`, w: wedge(T.A, T.B, T.C), v: lab.q, pen: 'a', r: 17, size, ...op });
    if (lab.p) angs.push({ id: `${id}p`, w: wedge(T.B, T.A, T.C), v: lab.p, pen: id === 't' ? 'd' : 'a', r: 17, size, ...op });
  };
  draw('t', rtTri({ ang: angOf(p), size: 96, rot: 0, flip: false }, [171, 193]), p.k === 'g' ? { h: cmx(p.c), q: dg(p.v), ...(o.rest ? { p: o.rest } : {}) } : { h: cmx(p.c), a: cmx(p.v) }, false, false, 15);
  cands(p).forEach((c, i) => {
    const x = [62, 169, 276][i],
      dim = o.on !== undefined && o.on !== i;
    draw(`c${i}`, rtTri(c, [x, 76], 66), c.lab, dim, o.on === i, 13);
    const m = o.mark?.[i];
    els.push(txt(`k${i}`, [x, 11], `"${KANA[i]}${m === undefined ? '' : m ? ' ○' : ' ×'}"`, { size: 15, bold: true, ...(m === undefined ? {} : { pen: m ? 'e' : 'g' }) }));
  });
  els.push(seg('line', [10, 131], [333, 131], { dash: true, o: 0.35, w: 1.2 }));
  return angleScene({ h: 252, lines, angs, back, els, alt: `上に、もとの直角三角形。下に、ア、イ、ウの直角三角形${o.on !== undefined ? `。いま ${KANA[o.on]} をくらべている` : ''}` });
}
export const rfind: Sub<RfP> = {
  kind: {
    k: 'rfind',
    name: '合同な直角三角形さがし',
    group: G_RT,
    sub: 'ア〜ウからえらんで条件も答える',
    form: '斜辺が {0} cm で、\n{a} が {1} の直角三角形と\n合同なものは、ア〜ウのどれ？',
    f: [numField('斜辺'), numField('もう1つの数')],
    o: [{ name: 'もう1つ分かっているもの', items: [{ v: 'g', t: '1つの鋭角（°）' }, { v: 's', t: '他の1辺（cm）' }] }],
    ex: [vals('rfind', [8, 35], ['g']), vals('rfind', [10, 6], ['s']), vals('rfind', [12, 50], ['g'])],
    note: '図の形は、見やすく直してあることがある',
  },
  read(v) {
    const k = rOpt(v, 0, ['g', 's'] as const),
      c = rLen(v, 0, '斜辺');
    if (k === 'g') return { c, k, v: rAng(v, 1, '鋭角', 10, 80) };
    const s = rLen(v, 1, '他の1辺');
    if (num(s) >= num(c)) throw new UserError('他の1辺は、斜辺より短くしてください（斜辺は、直角三角形のいちばん長い辺です）');
    return { c, k, v: s };
  },
  fig: (p) => rfFig(p),
  text: (p) => `斜辺 ${plain(cmx(p.c))}、${p.k === 'g' ? `鋭角 ${dt(p.v)}` : `他の1辺 ${plain(cmx(p.v))}`} の直角三角形と合同なもの`,
  ask: (p) => ({ text: `点線の上の直角三角形は、斜辺が $${cmx(p.c)}$、${p.k === 'g' ? `1つの鋭角が $${dg(p.v)}$` : `他の1辺が $${cmx(p.v)}$`}。\nこれと合同な直角三角形を、ア〜ウからえらび、使った条件も答えよう。` }),
  start: () => '合同な直角三角形をさがす',
  solve(p) {
    const b = steps(),
      cs = cands(p),
      ok = cs.findIndex((c) => c.id === 'ok'),
      cm = cmx(p.c),
      rs = dg(Q(90 * p.v.d - p.v.n, p.v.d)),
      g = p.k === 'g';
    const cond: Cond = g ? 'rha' : 'rhs';
    const base: Line[] = [eq('"斜辺"', `#b{${cm}}`), g ? eq('"鋭角"', `#a{${dg(p.v)}}`) : eq('"他の1辺"', `#c{${cmx(p.v)}}`)];
    b.start(ctr('"もとの三角形"'), { label: '問題の図', goal: '合同な直角三角形をさがす', desc: '点線の上が、もとの直角三角形。下の3つとくらべる', fig: rfFig(p) });
    b.add(base, {
      label: '分かっているものを書く',
      goal: 'くらべるものを、はっきりさせる',
      desc: `直角の向かいの辺が **斜辺**。長さは $${cm}$`,
      fig: rfFig(p, { hyp: true }),
      quiz: quiz('どの三角形でも、はじめに見つける辺は？', '直角の向かいの辺（斜辺）', [['いちばん下の辺', '図の向きは、ばらばらだよ。直角を目印にしよう'], ['数字が書いてある辺', '数字が書いてあっても、斜辺とはかぎらないよ']]),
      why: why('なぜ、斜辺から見るの？', `直角三角形の条件は、2つとも **斜辺** から始まる。同じ $${cm}$ でも、斜辺でなければ使えない。`, [{ lines: [say(`・${COND.rha}`), say(`・${COND.rhs}`)] }, { fig: rfFig(p, { hyp: true }), note: 'だいだいの辺が、それぞれの斜辺' }]),
    });
    if (g)
      b.add([eq('"もう1つの鋭角"', `180°-90°-${dg(p.v)}`), eq('', `#d{${rs}}`)], {
        label: 'もう1つの鋭角を出す',
        goal: 'どちらの鋭角でも、くらべられるようにする',
        desc: `内角の和 $180°$ から、直角 $90°$ と $${dg(p.v)}$ をひくと $${rs}$`,
        fig: rfFig(p, { hyp: true, rest: rs }),
        quiz: choose('もう1つの鋭角は、何度？', M(rs), [
          [M(dg(Q(180 * p.v.d - p.v.n, p.v.d))), '直角の $90°$ も、ひいたかな？'],
          [M(dg(p.v)), '2つの鋭角が等しいのは、$45°$ のときだけだよ'],
        ]),
        why: why('なぜ、もう1つの角も調べるの？', `鋭角は2つある。図には、$${dg(p.v)}$ ではなく、もう1つの $${rs}$ のほうが書いてあるかもしれない。`, [{ lines: [eq(`${dg(p.v)}+${rs}`, '90°')], note: '直角三角形の2つの鋭角の和は、いつも $90°$' }]),
      });
    const mark: Record<number, boolean> = {};
    cs.forEach((c, i) => {
      const good = c.id === 'ok';
      mark[i] = good;
      const T: Record<CandId, { l: string; d: string; q: string; why: Why }> = {
        ok: {
          l: g ? `斜辺が $${cm}$、鋭角は $${rs}$` : `斜辺が $${cm}$、他の1辺が $${cmx(p.v)}$`,
          d: g ? `斜辺が同じ。$${rs}$ は、もとの三角形の、もう1つの鋭角と同じ` : '直角の向かいが $' + cm + '$。もう1つの辺も、もとの三角形と同じ',
          q: '斜辺ともう1つが、もとの三角形と同じだよ。もう一度くらべよう',
          why: g
            ? why('角の数字がちがうのに、いいの？', `もとの三角形の鋭角は $${dg(p.v)}$ と $${rs}$。${KANA[i]} の鋭角も、計算すると同じ2つになる。`, [{ lines: [eq(`90°-${rs}`, dg(p.v))] }])
            : why('なぜ、向きがちがっても合同なの？', '合同は「ぴったり重なる」こと。**回したり、裏返したり** して重なればよい。', [{ play: joinFrames('b', true).slice(0, 2), note: '右の三角形を裏返しても、辺や角の大きさは変わらない' }]),
        },
        leg: {
          l: `$${cm}$ は、斜辺では **ない**`,
          d: `$${cm}$ の辺は、直角をはさむ辺。斜辺は、それより長い`,
          q: '直角は、どこにあるかな？ その向かいの辺の長さを見よう',
          why: why('同じ長さの辺があるのに、だめなの？', '長さが同じでも、**場所** がちがう。斜辺は、直角三角形でいちばん長い辺。', [{ fig: rfFig(p, { on: i }), note: `${KANA[i]} の斜辺は、だいだいの辺。$${cm}$ より長い` }], '「どこかに同じ数がある」だけで、合同と決めない。'),
        },
        non: g
          ? { l: '角は同じ。でも、辺の長さが **分からない**', d: '角だけでは、大きさが決まらない。だから、合同とはいえない', q: '角が2つ書いてあるね。大きさを決める「辺」は、分かっているかな？', why: why('なぜ、角だけではだめなの？', '同じ角のまま、大きくも小さくもできるから。合同条件には、かならず **辺** が入っている。', [{ fig: rfFig(p, { on: i }), note: '角は同じでも、大きさは分からない' }]) }
          : { l: `斜辺が $${cmx(Q(p.c.n + p.c.d, p.c.d))}$ で、もとと **ちがう**`, d: `他の1辺は同じ。でも、斜辺が $${cm}$ ではないので、重ならない`, q: '他の1辺は同じだね。斜辺もくらべてみよう', why: why('1つの辺が同じなら、いいのでは？', '直角のほかに、**2つ** 等しいものが必要。1つだけだと、いろいろな形ができる。', [{ fig: rfFig(p, { on: i }), note: `${KANA[i]} は、斜辺の長さがちがう` }]) },
      };
      const q = T[c.id];
      b.add(say(`${KANA[i]}：${q.l}`), {
        label: `${KANA[i]} をくらべる`,
        goal: `${KANA[i]} が、もとの三角形と合同か調べる`,
        desc: q.d,
        fig: rfFig(p, { on: i, mark: { ...mark }, ...(g ? { rest: rs } : {}) }),
        quiz: good ? quiz(`${KANA[i]} は、もとの三角形と合同？`, '合同といえる', [['いえない', q.q]]) : quiz(`${KANA[i]} は、もとの三角形と合同？`, 'いえない', [['合同といえる', q.q]]),
        why: q.why,
      });
    });
    b.add(say(COND[cond]), {
      label: '使った条件を言う',
      goal: '合同だと言える理由を書く',
      desc: `${KANA[ok]} は、直角・斜辺・${g ? '鋭角' : '他の1辺'} の3つがそろっている`,
      fig: rfFig(p, { on: ok, mark: { ...mark }, ...(g ? { rest: rs } : {}) }),
      quiz: choose('使った条件は、どれ？', COND[cond], [
        [COND[g ? 'rhs' : 'rha'], '斜辺のほかに使ったのは、辺かな、角かな？'],
        [COND.sss, 'くらべた辺は、何組あったかな？ 直角も使ったことを思い出そう'],
        [COND.sas, 'くらべた辺と角は、いくつずつだったかな？'],
      ]),
      why: g ? why('なぜ、これで重なるの？', '2つの鋭角が両方とも等しくなるから、斜辺の **両はしの角** がそろう。', [{ text: `斜辺 $${cm}$ の両はしに $${dg(p.v)}$ と $${rs}$ の角をかくと、三角形は1つに決まる。` }]) : whyRhs('a'),
    });
    return b.done({
      answer: `${KANA[ok]}（${COND[cond].replace(/\*\*/g, '').replace(/ /g, '')}）`,
      check: cs.map((c, i) => (c.id === 'ok' ? '' : c.id === 'leg' ? `${KANA[i]} は $${cm}$ が斜辺ではない。` : g ? `${KANA[i]} は辺の長さが分からない。` : `${KANA[i]} は斜辺がちがう。`)).join('') + `残った ${KANA[ok]} だけが、斜辺も${g ? '鋭角' : '他の1辺'}も同じ`,
      doneGoal: '合同な直角三角形が見つかった',
    });
  },
  make(t) {
    if (t.chance(0.5)) return vals('rfind', [t.ri(5, 14), niceAng(t, 20, 70)], ['g']);
    const c = t.ri(6, 14);
    return vals('rfind', [c, t.ri(Math.ceil(c * 0.42), Math.floor(c * 0.86))], ['s']);
  },
};
