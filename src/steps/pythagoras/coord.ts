/* 座標の型：2点間の距離（dist）・3点の三角形の形（shape）・点と直線の距離（ptl）・放物線と正三角形（para）・回転で通る部分（spin）。 */
import { Q, qadd, qdiv, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { dist as len, foot, type P2 } from '../../figure/geom.ts';
import { circ, curve, poly, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { quiz, steps, why, type Ng } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import { hypOf, lenOf, powMx, rootLen, sqOf, whySpecial } from '../../kit/pythag.ts';
import { RootCalc } from '../../kit/roots.ts';
import type { FieldDef } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { rInt, rNum, vals, type Vals } from '../../kit/vals.ts';
import { coefMx, nMx, pMx, qnum as v2, sMx } from '../../math/num.ts';
import { rmul, rq, rroot } from '../../math/radical.ts';
import { Fig, M, N, T, ap, calcG, near, num, piMx, tri, type Job, type Part1 } from './base.ts';
import { tripleNote } from './basic.ts';
import type { Geo, Look } from './fig.ts';
import { twoWays } from './more.ts';

const G = '座標';
const xy = (p: readonly Rat[]): string => `(${nMx(p[0])}, ${p[1].n < 0 ? '""' : ''}${nMx(p[1])})`;
const plainXy = (p: readonly Rat[]): string => `(${T(num(p[0]))}, ${T(num(p[1]))})`.replace(/-/g, '−');
const CF = (name: string): FieldDef => ({ name, ops: '-', size: 's' });

/** 方眼と軸。目もりの間かくは、範囲から決める。数字の id は t_ で始める（じゃまなら消える） */
export function grid(b: { x0: number; x1: number; y0: number; y1: number }, sq = 1): NonNullable<Geo['back']> {
  const span = Math.max(b.x1 - b.x0, b.y1 - b.y0);
  const st = span <= 14 ? 1 : span <= 30 ? 2 : span <= 60 ? 5 : 10;
  const big = span <= 8 ? 1 : span <= 14 ? 2 : span <= 30 ? 4 : span <= 60 ? 10 : 20;
  return (f) => {
    const out: El[] = [];
    const run = (a: number, z: number, s: number): number[] => Array.from({ length: Math.floor(z / s) - Math.ceil(a / s) + 1 }, (_, i) => (Math.ceil(a / s) + i) * s);
    for (const x of run(b.x0, b.x1, st)) if (x) out.push(seg(`gx${x}`, f([x, b.y0]), f([x, b.y1]), { w: 1, o: 0.13, enter: 'none' }));
    for (const y of run(b.y0, b.y1, st)) if (y) out.push(seg(`gy${y}`, f([b.x0, y]), f([b.x1, y]), { w: 1, o: 0.13, enter: 'none' }));
    out.push(seg('axx', f([b.x0, 0]), f([b.x1, 0]), { w: 1.6, o: 0.7, enter: 'none' }), seg('axy', f([0, b.y0]), f([0, b.y1]), { w: 1.6, o: 0.7, enter: 'none' }));
    out.push(txt('axxn', f([b.x1, 0]), 'x', { dx: 9, size: 14, enter: 'none' }), txt('axyn', f([0, b.y1]), 'y', { dy: -9, size: 14, enter: 'none' }), txt('t_o', f([0, 0]), '"O"', { dx: -9, dy: 9, size: 13, enter: 'none' }));
    if (sq) {
      for (const x of run(b.x0, b.x1 - st * 0.5, big)) if (x) out.push(txt(`t_x${x}`, f([x, 0]), `${x}`, { dy: 10, size: 11, o: 0.75, enter: 'none' }));
      for (const y of run(b.y0, b.y1 - st * 0.5, big)) if (y) out.push(txt(`t_y${y}`, f([0, y]), `${y}`, { dx: -10, size: 11, o: 0.75, enter: 'none' }));
    }
    return out;
  };
}
/** 点と原点が入る範囲。まわりに余白をとる */
export function rangeOf(ps: readonly P2[], pad = 1): { x0: number; x1: number; y0: number; y1: number } {
  const xs = [0, ...ps.map((p) => p[0])],
    ys = [0, ...ps.map((p) => p[1])];
  const sp = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 4);
  const m = Math.max(pad, sp * 0.1);
  return { x0: Math.floor(Math.min(...xs) - m), x1: Math.ceil(Math.max(...xs) + m), y0: Math.floor(Math.min(...ys) - m), y1: Math.ceil(Math.max(...ys) + m) };
}
const geoOf = (P: Record<string, P2>, segs: Geo['segs'], names: string, r = rangeOf(Object.values(P))): Geo => ({ P, segs, names, back: grid(r), lines: [[[r.x0, 0], [r.x1, 0]], [[0, r.y0], [0, r.y1]]], fit: [[r.x0, r.y0], [r.x1, r.y1]], h: 252, box: { x0: 22, x1: 319, y0: 12, y1: 22 } });
const dots = (P: Record<string, P2>, ns: readonly string[]) => (f: (p: P2) => P2): El[] => ns.map((n) => circ(`dot${n}`, f(P[n]), 3.4, { fill: 1, w: 1, enter: 'fade' }));

type Pt = readonly [Rat, Rat];
const p2 = (p: Pt): P2 => [v2(p[0]), v2(p[1])];
function rPt(v: Vals, i: number, name: string): Pt {
  const r = [0, 1].map((k) => rNum(v.f[i + k], `点${name}の${k ? 'y' : 'x'}座標`)) as [Rat, Rat];
  for (const q of r) {
    if (Math.abs(v2(q)) > 60) throw new UserError('座標は、−60 から 60 までの数にしてください');
    if (q.d > 10) throw new UserError('座標の分母が大きすぎます。もう少し簡単な数にしてください');
  }
  return r;
}
/** 大きいほうから小さいほうをひいた差 */
const gap = (a: Rat, b: Rat): { src: string; v: Rat } => (v2(a) >= v2(b) ? { src: `${nMx(a)}-${pMx(b)}`, v: qsub(a, b) } : { src: `${nMx(b)}-${pMx(a)}`, v: qsub(b, a) });

/* ---- dist ---- */
function distJob(a: Pt, b: Pt): Job {
  const dx = gap(a[0], b[0]),
    dy = gap(a[1], b[1]);
  if (!dx.v.n && !dy.v.n) throw new UserError('2つの点が、同じ場所にあります。ちがう点にしてください');
  const c: Pt = [b[0], a[1]];
  const P: Record<string, P2> = { A: p2(a), B: p2(b), C: p2(c) };
  const flat = !dy.v.n,
    tall = !dx.v.n;
  const g = geoOf(P, ['AB'], 'AB');
  const base = (): Fig => new Fig(g, { labs: { AB: '?' }, more: [{ s: 'AB', pen: 'b', w: 3 }], extra: dots(P, ['A', 'B']), alt: `座標平面の上の、点 A${plainXy(a)} と点 B${plainXy(b)} を結んだ図` });
  return {
    text: `2点 A${plainXy(a)}、B${plainXy(b)} の間の距離`,
    ask: { text: `2点 $A${xy(a)}$、$B${xy(b)}$ の間の距離を求めよう。` },
    start: '2点 $A$、$B$ の間の距離を求める',
    pic: () => base().at({}),
    solve() {
      const f = base(),
        o = steps();
      o.start([], { label: '問題の図', desc: '距離とは、線分 $AB$ の長さのこと', goal: '2点 $A$、$B$ の間の距離を求める', fig: f.at({}) });
      const diff = (which: 'x' | 'y'): void => {
        const d = which === 'x' ? dx : dy;
        const i = which === 'x' ? 0 : 1;
        const s = flat || tall ? 'AB' : which === 'x' ? 'AC' : 'BC';
        const [p, q] = [a[i], b[i]];
        const ab = (t: Rat): Rat => (t.n < 0 ? qneg(t) : t);
        const sum = qadd(p, q);
        const ng: Ng[] = [[M(nMx(ab(sum))), p.n < 0 !== q.n < 0 ? '負の数をひくと、たし算になるよ' : 'たすのではなく、ひいて差を求めよう'], [M(nMx(ab(p))), `それは、点 $A$ の座標そのもの。差を考えよう`], [M(nMx(ab(q))), `それは、点 $B$ の座標そのもの。差を考えよう`], [M(nMx(qadd(d.v, Q(1)))), '点の数ではなく、間の長さを数えよう']];
        o.add(eq(s, `${d.src}=${nMx(d.v)}`), {
          label: `${which}座標の差`,
          goal: which === 'x' ? 'よこの長さを求める' : 'たての長さを求める',
          desc: `$${which}$座標の、大きいほうから小さいほうをひく${p.n < 0 || q.n < 0 ? '。負の数をひくときは、かっこをつける' : ''}`,
          quiz: chooseVal(`$${s}$ の長さは、どれ？`, M(nMx(d.v)), ng.filter((x) => x[0] !== '$0$').slice(0, 3)),
          why: why('なぜ、ひき算で長さが出るの？', `$${which}$軸に平行な線の長さは、${which === 'x' ? '左右' : '上下'}の座標の**差**。大きいほうからひけば、いつも正の数になる。`, [{ fig: f.at({ more: [{ s, pen: 'e', w: 4 }], labs: { [s]: { v: nMx(d.v), pen: 'e' } } }), note: `$${nMx(v2(p) < v2(q) ? p : q)}$ から $${nMx(v2(p) < v2(q) ? q : p)}$ までの長さ` }], p.n < 0 !== q.n < 0 ? '$0$ をまたぐときは、$0$ までの長さをたした数になる。' : undefined),
          fig: flat || tall ? f.set({ labs: { AB: { v: nMx(d.v), hot: true } } }) : f.set({ labs: { [s]: nMx(d.v) } }),
          fresh: true,
        });
      };
      if (flat || tall) {
        diff(flat ? 'x' : 'y');
        return o.done({ answer: `距離 $${nMx(flat ? dx.v : dy.v)}$`, check: `2点の ${flat ? '$y$' : '$x$'}座標が同じなので、線分 $AB$ は${flat ? 'よこ' : 'たて'}にまっすぐ。三平方の定理を使わなくても、座標の差だけで求められる。`, doneGoal: '2点間の距離がわかった！' });
      }
      f.look = f.mix({ help: ['AC', 'BC'], names: 'ABC', angs: [{ a: 'ACB', right: true }] });
      o.add(say(`$A$ からよこへ、$B$ からたてへ線をひき、交わる点を $C$ とする`), {
        label: '直角三角形をかく',
        goal: '$AB$ を斜辺とする直角三角形を作る',
        desc: `$C$ の座標は $${xy(c)}$。$AC$ は $x$軸に、$BC$ は $y$軸に平行`,
        quiz: quiz('$AB$ の長さを求めるために、どんな図形をかく？', '$AB$ を斜辺とする直角三角形', [['$AB$ を直径とする円', '半径がわからないので、長さは出ないよ'], ['$AB$ を1辺とする正三角形', '正三角形をかいても、$AB$ の長さはわからないよ']]),
        why: why('なぜ、直角三角形をかくの？', 'ななめの長さは、方眼では直接はかれない。よこ と たて の長さなら、座標からわかる。', [{ fig: f.at({ fills: [{ p: 'ABC', pen: 'b' }] }), note: '方眼の線にそって進むので、$C$ の角は $90°$' }], '$AB$ の長さは、よこ＋たて ではない。'),
        fig: f.at({ fills: [{ p: 'ABC', pen: 'b' }] }),
      });
      diff('x');
      diff('y');
      const x = tri(o, f, { legs: ['AC', 'BC'], hyp: 'AB', v: { AC: num(dx.v), BC: num(dy.v) }, label: '三平方の定理を使う', goal: '直角三角形 $ABC$ で、斜辺 $AB$ を求める' });
      const s = v2(dx.v) + v2(dy.v);
      const nt = tripleNote(num(dx.v), num(dy.v), x);
      return o.done({ answer: `$AB=${x.s}$`, check: `まっすぐ進むので、よこ＋たての $${nMx(qadd(dx.v, dy.v))}$ より短いはず。$AB$ は${ap(N(x), v2(dx.v) + v2(dy.v))}${s ? 'なので、合っている' : ''}。${nt ? `\n${nt}。` : ''}`, doneGoal: '2点間の距離がわかった！' });
    },
  };
}
const dist: Part1 = {
  kind: { k: 'dist', name: '2点間の距離', group: G, sub: '座標平面の2点', form: '2点 A({0}，{1}) と\nB({2}，{3}) の間の距離は？', f: ['Aのx座標', 'Aのy座標', 'Bのx座標', 'Bのy座標'].map((n): FieldDef => ({ name: n, keys: ['frac'], ops: '-.', size: 's' })), ex: [vals('dist', [1, 2, 5, 5]), vals('dist', [-2, 3, 4, -1]), vals('dist', [-3, -1, 2, 4]), vals('dist', [-4, 2, 3, 2])], preview: (v) => dist.read(v).pic!() },
  read: (v) => distJob(rPt(v, 0, 'A'), rPt(v, 2, 'B')),
};

/* ---- shape：3点でできる三角形 ---- */
function shapeJob(ps: readonly [Pt, Pt, Pt]): Job {
  const P: Record<string, P2> = { A: p2(ps[0]), B: p2(ps[1]), C: p2(ps[2]) };
  const cr = (P.B[0] - P.A[0]) * (P.C[1] - P.A[1]) - (P.B[1] - P.A[1]) * (P.C[0] - P.A[0]);
  if (near(cr, 0)) throw new UserError('3つの点が一直線にならんでいて、三角形ができません。どれかの点をずらしてください');
  const at: Record<string, Pt> = { A: ps[0], B: ps[1], C: ps[2] };
  const S = ['AB', 'BC', 'CA'];
  const dd = S.map((s) => [gap(at[s[0]][0], at[s[1]][0]), gap(at[s[0]][1], at[s[1]][1])] as const);
  const sq = dd.map(([x, y]) => qadd(qmul(x.v, x.v), qmul(y.v, y.v)));
  const L = sq.map((q) => rootLen(q));
  const n = sq.map(v2);
  /* 作図用の直角の点 */
  S.forEach((s, i) => (P[`H${i + 1}`] = [P[s[1]][0], P[s[0]][1]]));
  const r = rangeOf([P.A, P.B, P.C]);
  const g: Geo = { ...geoOf(P, S, 'ABC', r) };
  const base = (): Fig => new Fig(g, { extra: dots(P, ['A', 'B', 'C']), alt: `座標平面の上の3点 A${plainXy(ps[0])}、B${plainXy(ps[1])}、C${plainXy(ps[2])} を結んだ三角形` });
  const eqs = [[0, 1], [1, 2], [2, 0]].filter(([i, j]) => near(n[i], n[j]));
  const mx = n.indexOf(Math.max(...n)),
    ot = [0, 1, 2].filter((i) => i !== mx);
  const right = near(n[ot[0]] + n[ot[1]], n[mx]);
  const rv = S[ot[0]].split('').find((c) => S[ot[1]].includes(c))!;
  const all = eqs.length === 3;
  const iso = eqs.length > 0;
  const ab = eqs[0] ? `$${S[eqs[0][0]]}=${S[eqs[0][1]]}$` : '';
  const kind = right ? (iso ? '直角二等辺三角形' : '直角三角形') : all ? '正三角形' : iso ? '二等辺三角形' : '3辺の長さがちがう三角形';
  const ans = right ? `$∠${rv}=90°$ の${kind}` : iso ? `${ab} の${kind}` : `${kind}（直角もない）`;
  return {
    text: `3点 A${plainXy(ps[0])}、B${plainXy(ps[1])}、C${plainXy(ps[2])} を頂点とする三角形の形`,
    ask: { text: `3点 $A${xy(ps[0])}$、$B${xy(ps[1])}$、$C${xy(ps[2])}$ を頂点とする三角形は、どんな三角形か調べよう。` },
    start: '3辺の長さから、三角形の形を調べる',
    pic: () => base().at({}),
    solve() {
      const f = base(),
        o = steps();
      o.start([], { label: '問題の図', desc: '見た目だけでは決められない。3辺の長さを調べる', goal: '3辺の長さから、三角形の形を調べる', fig: f.at({}) });
      S.forEach((s, i) => {
        const [x, y] = dd[i];
        const h = `H${i + 1}`;
        const one = !x.v.n || !y.v.n;
        const only = nMx(!x.v.n ? y.v : x.v);
        const L1: Look = one ? { more: [{ s, pen: 'b', w: 3.4 }], labs: { [s]: `${only}^2` } } : { more: [{ s: s[0] + h, pen: 'a', w: 3, dash: true }, { s: s[1] + h, pen: 'c', w: 3, dash: true }, { s, pen: 'b', w: 3.4 }], angs: [{ a: s[0] + h + s[1], right: true }], fills: [{ p: s + h, pen: 'b', id: 'ftri' }], labs: { [s[0] + h]: nMx(x.v), [s[1] + h]: nMx(y.v) } };
        const sum = nMx(sq[i]);
        o.group({
          label: `${s}の2乗を求める`,
          goal: `$${s}$ を斜辺とする直角三角形で考える`,
          desc: `$${s}^2=${sum}$。くらべるだけなら、2乗のままのほうが計算が楽`,
          quiz: chooseVal(`$${s}^2$ の値は、どれ？`, M(sum), one ? [[M(only), '2乗するのを、わすれていないかな'], [M(nMx(qmul(Q(2), num(!x.v.n ? y.v : x.v).v[0].c))), '2倍と2乗は、ちがうよ']] : [[M(nMx(qmul(qadd(x.v, y.v), qadd(x.v, y.v)))), 'たしてから2乗するのではなく、2乗してからたそう'], [M(nMx(qadd(x.v, y.v))), '差をそのままたすのではなく、2乗してからたそう'], [M(nMx(v2(x.v) > v2(y.v) ? qsub(qmul(x.v, x.v), qmul(y.v, y.v)) : qsub(qmul(y.v, y.v), qmul(x.v, x.v)))), '斜辺の2乗は、たし算だよ']].filter((q) => q[0] !== '$0$') as Ng[]),
        });
        o.step(eq(`${s}^2`, one ? `${powMx(only)}` : `#a{${powMx(nMx(x.v))}}+#c{${powMx(nMx(y.v))}}`), { label: '差を2乗する', desc: one ? `${!x.v.n ? '$x$' : '$y$'}座標が同じなので、${!x.v.n ? '$y$' : '$x$'}座標の差が、そのまま長さになる` : `$x$座標の差は $#a{${nMx(x.v)}}$、$y$座標の差は $#c{${nMx(y.v)}}$`, fresh: true, fig: f.at(L1), ...(i === 0 ? { why: why('長さではなく、2乗をくらべるの？', '正の数では、2乗が等しければ、もとの数も等しい。√ のまま計算しなくてよいので、楽になる。', [{ lines: ctr(`${s}^2=${sum}` ), note: `長さそのものは $${s}=${L[i].s}$` }]) } : {}) });
        o.step(eq(`${s}^2`, `#b{${sum}}`), { label: '計算する', desc: `あとでくらべるために、$${sum}$ と書いておく`, fig: f.at({ ...L1, labs: { ...L1.labs, [s]: `${s}^2=${sum}` } }) });
        f.look = f.mix({ labs: { [s]: { v: `${s}^2=${sum}`, size: 13 } } });
      });
      const eqFig = f.set({ tick: Object.fromEntries((eqs[0] ? (all ? [0, 1, 2] : eqs[0]) : []).map((i) => [S[i], 1])) });
      o.add(iso ? ctr(all ? 'AB^2=BC^2=CA^2' : `${S[eqs[0][0]]}^2=${S[eqs[0][1]]}^2`) : say('等しい辺は、1組も無い'), {
        label: '等しい辺をさがす',
        goal: '3つの数をくらべて、等しい辺があるか調べる',
        desc: all ? '3つとも等しいので、3辺が等しい' : iso ? `2乗が等しいので、${ab}` : `$${sq.map((q) => nMx(q)).join('$、$')}$ は、どれもちがう`,
        quiz: quiz('等しい辺は、ある？', all ? '3辺とも等しい' : iso ? ab : 'ひとつも無い', (['$AB=BC$', '$BC=CA$', '$CA=AB$', 'ひとつも無い'] as const).filter((t) => (all ? t === 'ひとつも無い' || t === '$AB=BC$' : iso ? !(t === ab || (t === '$CA=AB$' && ab === '$CA=AB$')) : t !== 'ひとつも無い')).slice(0, 3).map((t): Ng => [all && t === '$AB=BC$' ? '$AB$ と $BC$ だけが等しい' : t, '求めた2乗の数を、くらべてみよう'])),
        why: why('形は、どんな順で調べるの？', 'まず**等しい辺**、つぎに**直角**。2つを合わせて答える。', [{ text: '等しい辺が2つなら二等辺三角形、3つなら正三角形。さらに直角があれば、直角二等辺三角形。' }], '「直角三角形に見える」だけでは、理由にならない。'),
        fig: eqFig,
        fresh: true,
      });
      const [i, j] = ot;
      const sumN = nMx(qadd(sq[i], sq[j]));
      o.group({ label: '直角があるか調べる', goal: 'いちばん長い辺の2乗と、残りの2乗の和をくらべる', desc: right ? `等しいので、三平方の定理の逆より $∠${rv}=90°$` : '等しくないので、直角三角形ではない', quiz: all ? quiz('この三角形に、直角はある？', '無い', [['$∠A$ が直角', '正三角形の角は、どれも $60°$ だよ'], ['$∠B$ が直角', '正三角形の角は、どれも $60°$ だよ']]) : quiz('どの角が直角になる？', right ? `$∠${rv}$` : '直角は無い', [...['A', 'B', 'C'].filter((c) => !(right && c === rv)).map((c): Ng => [`$∠${c}$`, right ? '直角は、いちばん長い辺の向かいにあるよ' : '2乗の和が、いちばん長い辺の2乗と等しいか、たしかめよう']), ...(right ? [['直角は無い', '2乗の和を、計算してみよう'] as Ng] : [])].slice(0, 3)) });
      const cp: Look = { more: [{ s: S[mx], pen: 'b', w: 3.4 }, { s: S[i], pen: 'a', w: 3.4 }, { s: S[j], pen: 'c', w: 3.4 }] };
      o.step(eq(`#a{${S[i]}^2}+#c{${S[j]}^2}`, `${nMx(sq[i])}+${nMx(sq[j])}=${sumN}`), { label: '2乗をたす', desc: right || !(near(n[mx], n[i]) || near(n[mx], n[j])) ? `いちばん長いのは $${S[mx]}$ なので、残りの2辺でたす` : `いちばん長い辺の1つ $${S[mx]}$ をのぞいて、残りの2辺でたす`, fresh: true, fig: f.at(cp), why: why('なぜ、直角とわかるの？', '**三平方の定理の逆**：2辺の2乗の和が、いちばん長い辺の2乗と等しければ、その三角形は直角三角形。', [{ fig: f.at(cp), note: `だいだいの $${S[mx]}$ が、いちばん長い辺` }], '直角は、いちばん長い辺の**向かい**の角。') });
      o.step(ctr(right ? `${S[i]}^2+${S[j]}^2=${S[mx]}^2` : `${S[i]}^2+${S[j]}^2≠${S[mx]}^2`), { label: 'くらべる', desc: right ? `$#b{${S[mx]}^2}=${nMx(sq[mx])}$ と等しい` : `$#b{${S[mx]}^2}=${nMx(sq[mx])}$ と、等しくない`, fresh: true, fig: f.at({ ...cp, ...(right ? { angs: [{ a: S[mx][0] + rv + S[mx][1], right: true, pen: 'e' }] } : {}) }) });
      return o.done({ answer: ans, check: `3辺の長さは $AB=${L[0].s}$、$BC=${L[1].s}$、$CA=${L[2].s}$。${right ? `面積は、直角をはさむ2辺を使って ${M(nMx(qmul(Q(1, 2), rootSq(sq[i], sq[j]))))} と求めることもできる。` : `いちばん長い辺は、残りの2辺の和より短いので、ちゃんと三角形になる。`}`, doneGoal: '三角形の形がわかった！' });
    },
  };
}
/** 直角三角形のときの √a×√b（面積の2倍は、座標が有理数なら有理数） */
function rootSq(a: Rat, b: Rat): Rat {
  const v = rmul(rootLen(a).v, rootLen(b).v);
  return v[0].c;
}
const shape: Part1 = {
  kind: { k: 'shape', name: '3点の三角形の形', group: G, sub: '二等辺・直角を見分ける', form: 'A({0}，{1})、B({2}，{3})、\nC({4}，{5}) を\n頂点とする三角形の形は？', f: ['Aのx座標', 'Aのy座標', 'Bのx座標', 'Bのy座標', 'Cのx座標', 'Cのy座標'].map(CF), ex: [vals('shape', [1, 4, -2, 0, 5, 1]), vals('shape', [-1, 3, -3, -1, 5, 0]), vals('shape', [0, 5, -3, 1, 3, 1])], preview: (v) => shape.read(v).pic!() },
  read: (v) => {
    for (let i = 0; i < 6; i++) rInt(v.f[i], ['Aのx座標', 'Aのy座標', 'Bのx座標', 'Bのy座標', 'Cのx座標', 'Cのy座標'][i], { min: -30, max: 30 });
    return shapeJob([rPt(v, 0, 'A'), rPt(v, 2, 'B'), rPt(v, 4, 'C')]);
  },
};

/* ---- ptl：原点と直線の距離 ---- */
function ptlJob(m: Rat, k: Rat): Job {
  if (!m.n) throw new UserError('傾きが 0 の直線は x軸に平行なので、距離は切片の大きさと同じです。傾きは 0 でない数にしてください');
  if (!k.n) throw new UserError('切片が 0 の直線は原点を通るので、距離は 0 です。切片は 0 でない数にしてください');
  const xi = qneg(qdiv(k, m));
  const abs = (q: Rat): Rat => (q.n < 0 ? qneg(q) : q);
  const oa = num(abs(xi)),
    ob = num(abs(k));
  const rt = N(oa) / N(ob);
  if (N(oa) > 60 || N(ob) > 60) throw new UserError('軸との交点が、原点から遠すぎて図にかけません。もう少し小さい数にしてください');
  if (N(oa) < 0.8 && N(ob) < 0.8) throw new UserError('軸との交点が、どちらも原点に近すぎて、図が見にくくなります。切片を、もう少し大きい数にしてください');
  if (rt > 5 || rt < 1 / 5) throw new UserError('傾きが急すぎるか、ゆるやかすぎて、図が見にくくなります。もう少しふつうの傾きにしてください');
  if (xi.d > 12) throw new UserError('x軸との交点の分母が大きすぎます。もう少し簡単な数にしてください');
  const f1 = `${coefMx(m, 'x')}${sMx(k)}`;
  const P: Record<string, P2> = { O: [0, 0], A: [v2(xi), 0], B: [0, v2(k)] };
  P.H = foot([0, 0], P.A, P.B);
  const r = rangeOf([P.A, P.B], 0.6);
  const g0 = geoOf(P, ['AB'], 'AB', r);
  const on = (t: number): P2 => [P.A[0] + (P.B[0] - P.A[0]) * t, P.A[1] + (P.B[1] - P.A[1]) * t];
  const g: Geo = { ...g0, lines: [...g0.lines!, [on(-0.14), on(1.14)]] };
  /* 直線は、軸との交点の先まで少しのばす */
  const ext = (f: (p: P2) => P2): El[] => [seg('ell', f(on(-0.14)), f(on(1.14)), { w: 2.4, enter: 'none' })];
  const base = (): Fig => new Fig(g, { labs: {}, names: '-', extra: (f) => ext(f), alt: `座標平面の上の直線 y＝${T(f1)}` });
  return {
    text: `原点から直線 y＝${T(f1)} までの距離`,
    ask: { text: `原点 $O$ から、直線 $y=${f1}$ までの距離を求めよう。` },
    start: '原点 $O$ から直線までの距離を求める',
    pic: () => base().at({}),
    solve() {
      const f = base(),
        o = steps();
      o.start([], { label: '問題の図', desc: `直線 $y=${f1}$。原点からの、いちばん短い長さを求める`, goal: '原点 $O$ から直線までの距離を求める', fig: f.at({}) });
      const f0 = f.set({ help: ['OH'], names: 'OAHB', angs: [{ a: 'OHA', right: true }] });
      o.add(say('原点 $O$ から直線に、垂線 $OH$ をひく'), {
        label: '垂線をひく',
        goal: '「距離」が、どの長さかをはっきりさせる',
        desc: '点と直線の距離は、垂線の長さ',
        quiz: quiz('原点から直線までの距離は、どの長さ？', '垂線 $OH$ の長さ', [['$OA$ の長さ', '軸との交点までの長さは、いちばん短い長さではないよ'], ['$OB$ の長さ', '軸との交点までの長さは、いちばん短い長さではないよ'], ['$AB$ の長さ', 'それは、直線の上の長さだよ']]),
        why: why('なぜ、軸との交点ではないの？', '直線までの長さで、**いちばん短い**のが垂線。ななめに進むと、斜辺になるので長くなる。', [{ fig: f.at({ more: [{ s: 'OA', pen: 'e', w: 3 }, { s: 'OB', pen: 'e', w: 3 }] }), note: '赤い $OA$ と $OB$ は、どちらも $OH$ より長い' }]),
        fig: f0,
      });
      f.look = f.mix({ more: ['OA', 'OB'] });
      o.add([eq(`y=0"  "→"  "x`, nMx(xi)), eq(`x=0"  "→"  "y`, nMx(k))], {
        label: '軸との交点を求める',
        goal: '直角三角形 $OAB$ の、2辺を求める',
        desc: `$OA=${oa.s}$、$OB=${ob.s}$。長さなので、正の数で書く`,
        quiz: chooseVal('$OA$ の長さは、どれ？', M(oa.s), [[M(ob.s), 'それは、$y$軸との交点までの長さだよ'], [M(nMx(abs(m))), 'それは、傾きだよ'], [M(nMx(xi)), '長さは、いつも正の数だよ'], [M(num(qmul(abs(k), abs(m))).s), `$${f1}=0$ を解いてみよう`]].filter((q) => q[0] !== M(oa.s)).slice(0, 3) as Ng[]),
        why: why('交点の座標は、どう求めるの？', `$x$軸の上の点は $y=0$、$y$軸の上の点は $x=0$。直線の式に代入する。`, [{ lines: [eq('0', f1), eq('x', nMx(xi))], note: `$y=0$ を代入して、$x$ について解く` }]),
        fig: f.set({ labs: { OA: oa.s, OB: ob.s }, fills: [{ p: 'OAB', pen: 'b' }] }),
        fresh: true,
      });
      const h = twoWays(o, f, { c: 'O', a: 'A', b: 'B', h: 'H', p: oa, q: ob });
      return o.done({ answer: `距離 $${h.s}$`, check: `距離は、$OA=${oa.s}$ と $OB=${ob.s}$ のどちらよりも短いはず。$OH$ は${ap(N(h), N(oa), N(ob))}なので、合っている。`, doneGoal: '原点から直線までの距離がわかった！' });
    },
  };
}
const ptl: Part1 = {
  kind: { k: 'ptl', name: '点と直線の距離', group: G, sub: '原点から直線まで', form: '直線 y ＝ {0} x ＋ {1} と\n原点の距離は？', f: [{ name: '傾き', keys: ['frac'], ops: '-.', size: 's' }, { name: '切片', keys: ['frac'], ops: '-.', size: 's' }], ex: [vals('ptl', ['-[3/4]', 3]), vals('ptl', [2, -4]), vals('ptl', [-1, 6])], note: '切片が負のときは、＋の欄に −4 のように入れる', preview: (v) => ptl.read(v).pic!() },
  read: (v) => ptlJob(rNum(v.f[0], '傾き'), rNum(v.f[1], '切片')),
};

/* ---- para：放物線の上の正三角形 ---- */
function paraJob(a: Rat): Job {
  if (a.n <= 0) throw new UserError('a は、0 より大きい数にしてください（上に開いた放物線で考えます）');
  if (a.d > 20 || a.n > 20) throw new UserError('a の数が、こまかすぎます。1/2 や 3 のような数にしてください');
  const r3 = Math.sqrt(3);
  const P: Record<string, P2> = { O: [0, 0], A: [1, r3], B: [-1, r3], H: [0, r3] };
  const cf = coefMx(a, 'x^2');
  const back: NonNullable<Geo['back']> = (f) => [seg('axx', f([-1.7, 0]), f([1.7, 0]), { w: 1.6, o: 0.7, enter: 'none' }), seg('axy', f([0, -0.25]), f([0, 2.35]), { w: 1.6, o: 0.7, enter: 'none' }), txt('axxn', f([1.7, 0]), 'x', { dx: 9, size: 14, enter: 'none' }), txt('axyn', f([0, 2.35]), 'y', { dy: -9, size: 14, enter: 'none' })];
  const g: Geo = { P, segs: ['OA', 'AB', 'BO'], names: 'OAB', back, lines: [[[-1.7, 0], [1.7, 0]], [[0, -0.25], [0, 2.35]]], fit: [[-1.7, -0.25], [1.7, 2.35]], h: 250, box: { x0: 22, x1: 319, y0: 12, y1: 22 } };
  const base = (): Fig => new Fig(g, { extra: (f): El[] => [curve('par', Array.from({ length: 41 }, (_, i) => { const x = -1.15 + (2.3 * i) / 40; return f([x, r3 * x * x]); }), { pen: 'd', w: 2.4, enter: 'none' }), circ('dotA', f(P.A), 3.4, { fill: 1, w: 1 }), circ('dotB', f(P.B), 3.4, { fill: 1, w: 1 })], alt: `放物線 y＝${T(cf)} の上に、点 A と点 B があり、三角形 OAB が正三角形になっている図` });
  const t = lenOf(rmul(rroot(3), rq(qdiv(Q(1), a))));
  const y = num(qdiv(Q(3), a));
  return {
    text: `放物線 y＝${T(cf)} の上の2点と原点でできる正三角形`,
    ask: { text: `放物線 $y=${cf}$ の上に、$△OAB$ が正三角形になるように点 $A$、$B$ をとる。点 $A$ の座標と、$△OAB$ の面積を求めよう。（$A$ の $x$座標は正）` },
    start: '正三角形になるような、点 $A$ の座標を求める',
    pic: () => base().at({}),
    solve() {
      const f = base(),
        o = steps();
      o.start([], { label: '問題の図', desc: '放物線は $y$軸について対称なので、$AB$ は $x$軸に平行', goal: '正三角形になるような、点 $A$ の座標を求める', fig: f.at({}) });
      f.look = f.mix({ help: ['AH', 'OH'], names: 'OABH', angs: [{ a: 'OHA', right: true }], labs: { AH: 't', OH: coefMx(a, 't^2') } });
      o.add(say(`$A(t, ${coefMx(a, 't^2')})$ とおく`), {
        label: '点Aをtで表す', goal: 'わからない座標を、文字で表す', desc: `$x$座標を $t$ とすると、$y$座標は、放物線の式に代入して $${coefMx(a, 't^2')}$`,
        quiz: chooseVal('$A$ の $x$座標を $t$ とすると、$y$座標は？', M(coefMx(a, 't^2')), [[M(coefMx(a, 't')), '放物線の式は、$x$ を**2乗**しているよ'], [M(coefMx(qmul(a, Q(2)), 't')), '2倍と2乗は、ちがうよ'], ...(near(v2(a), 1) ? [] : ([[M(near(v2(a), 1) ? '2t^2' : 't^2'), `$${nMx(a)}$ をかけるのを、わすれていないかな`]] as Ng[]))]),
        why: why('なぜ、文字1つでよいの？', '点 $A$ は放物線の上にあるので、$x$座標が決まれば、$y$座標も決まる。', [{ fig: f.at({}), note: `よこが $t$、たてが $${coefMx(a, 't^2')}$` }]),
        fig: f.at({}),
      });
      f.look = f.mix({ angs: [{ a: 'AOH', v: '30°' }, { a: 'OAH', v: '60°' }] });
      o.add(eq('AH:OH', '1:√{3}'), {
        label: '正三角形の半分を見る', goal: '特別な直角三角形を見つける', desc: '正三角形を $y$軸で半分にすると、$30°$・$60°$・$90°$ の三角形になる',
        quiz: quiz('$AH:OH$ は、どれ？', '$1:√{3}$', [['$1:2$', '$2$ は、斜辺 $OA$ のほうだよ'], ['$√{3}:1$', '短いのは $AH$ のほうだよ'], ['$1:√{2}$', 'それは、$45°$ の三角形の比だよ']]),
        why: whySpecial('30'), fig: f.at({ fills: [{ p: 'OAH', pen: 'b' }] }), fresh: true,
      });
      const src = coefMx(a, 't^2');
      const ts = t.s;
      o.group({ label: '方程式を解く', goal: '比の関係を式にして、$t$ を求める', desc: `$t=${ts}$`, quiz: chooseVal('$t$ の値は、どれ？', M(`t=${ts}`), [[M(`t=${lenOf(rmul(rroot(3), rq(a))).s}`), `$${nMx(a)}$ は、かけるのではなく、わるよ`], [M(`t=${y.s}`), 'それは、$y$座標のほうだよ'], [M(`t=${lenOf(rmul(rroot(3), rq(qdiv(Q(1, 2), a)))).s}`), '比をもう一度たしかめよう']]) });
      o.step(eq(src, '√{3}t'), { label: '式を立てる', desc: '$OH$ は $AH$ の $√{3}$ 倍', fresh: true });
      o.step(eq(coefMx(a, 't'), '√{3}'), { label: '両辺をtでわる', desc: '$A$ は原点ではないので、$t$ は $0$ ではない。だから、$t$ でわってよい' });
      if (!near(v2(a), 1)) o.step(eq('t', ts), { label: 'tの係数でわる', desc: a.n === 1 ? `両辺に $${nMx(qdiv(Q(1), a))}$ をかける` : `両辺を $${nMx(a)}$ でわる` });
      f.look = f.mix({ labs: { AH: ts, OH: y.s } });
      o.group({ label: 'Aの座標を求める', goal: '$y$座標も求めて、座標にする', desc: `$A(${ts}, ${y.s})$` });
      o.step(eq('y', a.n === 1 && a.d === 1 ? `${powMx(ts)}=${y.s}` : `${nMx(a)}×${powMx(ts)}=${y.s}`), { label: '式に代入する', desc: `$y=${cf}$ に、$x=${ts}$ を代入する`, fresh: true, fig: f.at({}) });
      const s = calcG(o, `[1/2]×${lenOf(rmul(t.v, rq(2))).s}×${y.s}`, { label: '面積を求める', goal: '$△OAB$ の面積を求める', first: `底辺は $AB=2t=${lenOf(rmul(t.v, rq(2))).s}$、高さは $OH=${y.s}$`, q: '$△OAB$ の面積は、どれ？', ng: [[`[1/2]×${ts}×${y.s}`, '$AB$ は、$AH$ の2つ分だよ'], [`${lenOf(rmul(t.v, rq(2))).s}×${y.s}`, '三角形なので、半分にしよう']], fig: f.at({ fills: [{ p: 'OAB', pen: 'b' }] }), why: why('底辺は、どこ？', '$AB$ は $x$軸に平行なので、底辺にすると、高さが $OH$（$y$座標）になる。', [{ fig: f.at({ more: [{ s: 'AB', pen: 'a', w: 3.6 }, { s: 'OH', pen: 'c', w: 3.6, dash: false }] }), note: '青が底辺、緑が高さ' }]) });
      return o.done({ answer: `$A(${ts}, ${y.s})$、面積 $${s.s}$`, check: `$OA^2=${powMx(ts)}+${powMx(y.s)}=${nMx(sqOf(hypOf(t, y)))}$、$AB^2=${powMx(lenOf(rmul(t.v, rq(2))).s)}=${nMx(qmul(Q(4), sqOf(t)))}$。等しいので、たしかに正三角形。`, doneGoal: '点の座標と面積がわかった！' });
    },
  };
}
const para: Part1 = {
  kind: { k: 'para', name: '放物線と正三角形', group: G, sub: '関数との融合', form: '放物線 y ＝ {0} x² の上の2点と原点で\n正三角形を作るときの座標と面積は？', f: [{ name: 'xの2乗の係数', keys: ['frac'], ops: '.', size: 's' }], ex: [vals('para', [1]), vals('para', ['[1/2]']), vals('para', ['[1/3]'])], preview: (v) => para.read(v).pic!() },
  read: (v) => paraJob(rNum(v.f[0], 'x² の係数')),
};

/* ---- spin：原点のまわりに1回転 ---- */
function spinJob(ps: readonly [Pt, Pt, Pt]): Job {
  const nm = ['A', 'B', 'C'];
  const P: Record<string, P2> = { O: [0, 0], A: p2(ps[0]), B: p2(ps[1]), C: p2(ps[2]) };
  const cr = (a: P2, b: P2): number => a[0] * b[1] - a[1] * b[0];
  const w = [0, 1, 2].map((i) => cr(P[nm[i]], P[nm[(i + 1) % 3]]));
  if (near(w[0] + w[1] + w[2], 0)) throw new UserError('3つの点が一直線にならんでいて、三角形ができません。どれかの点をずらしてください');
  const inside = w.every((x) => x >= -1e-9) || w.every((x) => x <= 1e-9);
  const d2 = ps.map((p) => qadd(qmul(p[0], p[0]), qmul(p[1], p[1])));
  const nd = d2.map(v2);
  const far = nd.indexOf(Math.max(...nd));
  const nearV = nd.indexOf(Math.min(...nd));
  /* いちばん近い点が、辺のとちゅう（垂線の足）にあるか */
  let ft: { s: string; h2: Rat; p: P2; cr: Rat; l2: Rat } | null = null;
  if (!inside)
    for (let i = 0; i < 3; i++) {
      const a = ps[i],
        b = ps[(i + 1) % 3];
      const dx = qsub(b[0], a[0]),
        dy = qsub(b[1], a[1]);
      const l2 = qadd(qmul(dx, dx), qmul(dy, dy));
      const t = -(v2(a[0]) * v2(dx) + v2(a[1]) * v2(dy)) / v2(l2);
      if (t <= 1e-9 || t >= 1 - 1e-9) continue;
      const c0 = qsub(qmul(a[0], b[1]), qmul(a[1], b[0]));
      const c = c0.n < 0 ? qneg(c0) : c0;
      const h2 = qdiv(qmul(c, c), l2);
      if (v2(h2) < nd[nearV] - 1e-9 && (!ft || v2(h2) < v2(ft.h2))) ft = { s: nm[i] + nm[(i + 1) % 3], h2, p: [v2(a[0]) + t * v2(dx), v2(a[1]) + t * v2(dy)], cr: c, l2 };
    }
  const r2 = inside ? Q(0) : ft ? ft.h2 : d2[nearV];
  if (ft) P.H = ft.p;
  const R = Math.sqrt(Math.max(...nd)),
    r = Math.sqrt(v2(r2));
  const rg = { x0: -R * 1.08, x1: R * 1.08, y0: -R * 1.08, y1: R * 1.08 };
  const g: Geo = { P, segs: ['AB', 'BC', 'CA'], names: 'ABC', back: grid(rg), lines: [[[rg.x0, 0], [rg.x1, 0]], [[0, rg.y0], [0, rg.y1]]], fit: [[rg.x0, rg.y0], [rg.x1, rg.y1]], h: 268, box: { x0: 22, x1: 319, y0: 12, y1: 20 } };
  const rot = (p: P2, d: number): P2 => {
    const c = Math.cos((d * Math.PI) / 180),
      s = Math.sin((d * Math.PI) / 180);
    return [p[0] * c - p[1] * s, p[0] * s + p[1] * c];
  };
  /** 回っている三角形の、残像 */
  const ghost = (to: number, now: boolean) => (f: (p: P2) => P2): El[] => [
    ...Array.from({ length: 24 }, (_, i) => i * 15)
      .filter((d) => d > 0 && d <= to)
      .map((d) => poly(`gh${d}`, nm.map((n) => f(rot(P[n], d))), { pen: 'b', fill: 0.09, line: false, enter: 'fade' })),
    ...(now ? [poly('now', nm.map((n) => f(rot(P[n], to))), { pen: 'b', fill: 0.3, w: 2.2 })] : []),
  ];
  const base = (): Fig => new Fig(g, { fills: [{ p: 'ABC', pen: 'b' }], alt: `座標平面の上の三角形 ABC。A${plainXy(ps[0])}、B${plainXy(ps[1])}、C${plainXy(ps[2])}` });
  const Rm = nMx(d2[far]),
    rm = nMx(r2),
    ans = qsub(d2[far], r2);
  const tie = nd.filter((x) => near(x, nd[far])).length > 1;
  return {
    text: `3点 A${plainXy(ps[0])}、B${plainXy(ps[1])}、C${plainXy(ps[2])} の三角形を原点のまわりに1回転`,
    ask: { text: `3点 $A${xy(ps[0])}$、$B${xy(ps[1])}$、$C${xy(ps[2])}$ を頂点とする $△ABC$ を、原点 $O$ を中心に1回転させる。三角形が通る部分の面積を求めよう。（座標の1目もりは $1'cm'$）` },
    start: '1回転で通る部分の面積を求める',
    pic: () => base().at({}),
    solve() {
      const f = base(),
        o = steps();
      o.start([], { label: '問題の図', desc: 'この三角形を、原点 $O$ のまわりに回す', goal: '1回転で通る部分の面積を求める', fig: f.at({}) });
      const rings = (o2: { far?: boolean; near?: boolean }): Look => ({ circs: [...(o2.far ? [{ c: 'O', r: R, pen: 'e' as const, id: 'cfar' }] : []), ...(o2.near && r > 0 ? [{ c: 'O', r, pen: 'a' as const, id: 'cnear' }] : [])] });
      const sw = f.at({ ...rings({ far: true, near: true }), extra: ghost(345, false) });
      o.add(say(inside ? '通る部分は、**円**になる' : '通る部分は、**ドーナツの形**になる'), {
        label: '1回転させてみる',
        goal: 'どんな形になるかを、図で考える',
        desc: inside ? '原点が三角形の中（または辺の上）にあるので、真ん中に穴はあかない' : 'いちばん遠い点と、いちばん近い点が、2つの円をえがく',
        quiz: quiz('どんな形を通る？', inside ? '穴のない円' : '大きい円から、小さい円をのぞいた形', [[inside ? '大きい円から、小さい円をのぞいた形' : '穴のない円', inside ? '原点は、三角形の中か、辺の上にあるよ' : '原点は、三角形の外にあるよ'], ['おうぎ形', '1回転なので、ぐるっと一周するよ']]),
        why: why('なぜ、2つの円で決まるの？', '回しても、原点からの**距離は変わらない**。だから、いちばん遠い点といちばん近い点の円が、はしになる。', [{ play: [0, 90, 180, 270, 345].map((d) => f.at({ extra: ghost(d, d > 0) })), note: '三角形が、原点のまわりを1周するところ' }]),
        fig: sw,
        tween: (t: number): Scene => (t > 0.98 ? sw : f.at({ extra: ghost(350 * t, true) })),
        ms: 2600,
      });
      const sq = (i: number): string => {
        const [x, y] = ps[i];
        return `${powMx(nMx(x))}+${powMx(nMx(y))}`;
      };
      const lnO = nm.map((n) => ({ s: `O${n}`, dash: true, pen: 'b' as const, w: 2 }));
      f.look = f.mix({ names: 'ABCO', dim: false });
      o.add(nm.map((n, i) => eq(`O${n}^2`, `${sq(i)}=${nMx(d2[i])}`)), {
        label: 'いちばん遠い点', goal: '大きい円の半径を決める', desc: `いちばん遠いのは ${tie ? nm.filter((_, i) => near(nd[i], nd[far])).map((n) => `$${n}$`).join(' と ') : `$${nm[far]}$`}。大きい円の半径の2乗は $${Rm}$`,
        quiz: tie ? undefined : quiz('原点から、いちばん遠い点は？', `$${nm[far]}$`, nm.filter((_, i) => i !== far).map((n): Ng => [`$${n}$`, '原点からの距離の2乗を、くらべてみよう'])),
        why: why('なぜ、2乗のままでいいの？', '円の面積は $π×(半径)^2$。半径の**2乗**がわかれば、√ になおさなくても計算できる。'.replace('(半径)', '"半径"'), [{ text: `$O${nm[far]}^2=${Rm}$ なので、大きい円の面積は $${piMx(d2[far])}'cm'^2$。` }]),
        fig: f.at({ more: lnO, ...rings({ far: true }) }), fresh: true,
      });
      if (inside) {
        o.add(eq('\\S', piMx(d2[far])), { label: '円の面積を求める', goal: '通る部分の面積を求める', desc: `半径の2乗が $${Rm}$ の円の面積`, quiz: chooseVal('面積は、どれ？', M(piMx(d2[far])), [[M(piMx(qmul(d2[far], Q(2)))), '円の面積の公式を、たしかめよう'], [M(piMx(qmul(d2[far], d2[far]))), `$${Rm}$ は、もう半径の2乗だよ`]]), fig: f.set({ ...rings({ far: true }), extra: (ff): El[] => [circ('ring', ff([0, 0]), R * len(ff([0, 0]), ff([1, 0])), { pen: 'b', fill: 0.18, w: 0.01, enter: 'fade' })] }), fresh: true });
        return o.done({ answer: `$${piMx(d2[far])}'cm'^2$`, check: '原点が三角形の中か辺の上にあるとき、いちばん近い距離は $0$。小さい円は無いので、ひくものが無い。', doneGoal: '通る部分の面積がわかった！' });
      }
      if (ft) {
        const [a, b] = ft.s.split('');
        const L = rootLen(ft.l2);
        const flat = near(P[a][1], P[b][1]),
          tall = near(P[a][0], P[b][0]);
        f.look = f.mix({ help: ['OH'], names: 'ABCOH', angs: [{ a: `OH${a}`, right: true }] });
        const H2 = rootLen(ft.h2);
        const q = quiz('原点から、いちばん近い点は？', `$O$ から辺 $${ft.s}$ にひいた垂線の足 $H$`, [[`頂点 $${nm[nearV]}$`, '頂点とはかぎらない。辺のとちゅうの点も、考えてみよう'], [`辺 $${ft.s}$ の真ん中`, 'いちばん短いのは、垂直にひいた線だよ']]);
        const wy = why('なぜ、頂点ではないの？', `点から線分までで、いちばん短いのは**垂線**。垂線の足 $H$ が辺 $${ft.s}$ の上にあるので、$H$ がいちばん近い。`, [{ fig: f.at({ more: [{ s: `O${nm[nearV]}`, pen: 'e', dash: true }] }), note: `赤い $O${nm[nearV]}$ より、$OH$ のほうが短い` }], '「いちばん近い点は頂点」と、決めつけないこと。');
        if (flat || tall) o.add(eq('OH', H2.s), { label: 'いちばん近い点', goal: '小さい円の半径を決める', desc: `辺 $${ft.s}$ は $${flat ? 'x' : 'y'}$軸に平行。$OH$ は、${flat ? '$y$' : '$x$'}座標からわかる`, quiz: q, why: wy, fig: f.at(rings({ far: true, near: true })), fresh: true });
        else {
          o.add([say(`$O$ から辺 $${ft.s}$ に、垂線 $OH$ をひく`), eq(`${ft.s}`, L.s)], { label: 'いちばん近い点', goal: '小さい円の半径を決める', desc: `$H$ は辺 $${ft.s}$ の上にある。$${ft.s}$ は、2点間の距離で求める`, quiz: q, why: wy, fig: f.at(rings({ far: true })), fresh: true });
          f.look = f.mix({ more: [`O${a}`, `O${b}`].map((s) => ({ s, dash: true, w: 2 })) });
          const S = num(qmul(ft.cr, Q(1, 2)));
          o.add(eq(`△O${ft.s}`.replace('△', '"△"'), S.s), { label: '三角形の面積', goal: `$△O${ft.s}$ の面積を、座標から求める`, desc: P[a][0] * P[a][1] === 0 && P[b][0] * P[b][1] === 0 ? '2辺が軸の上にあるので、直角三角形。底辺×高さ÷2' : 'まわりを長方形で囲んで、余分な三角形の面積をひく', fig: f.at({ fills: [{ p: `O${ft.s}`, pen: 'c' }] }), fresh: true });
          o.group({ label: '面積からOHを求める', goal: `$${ft.s}$ を底辺と見て、高さ $OH$ を求める`, desc: `$OH=${H2.s}$`, quiz: chooseVal('$OH$ の長さは、どれ？', M(H2.s), [[M(lenOf(rmul(H2.v, rq(Q(1, 2)))).s), '「÷2」を、もとにもどすのをわすれていないかな'], [M(rootLen(d2[nearV]).s), `それは $O${nm[nearV]}$ の長さだよ`]]) });
          o.step(eq(`[1/2]×${L.s}×OH`, S.s), { label: '式を立てる', desc: '底辺×高さ÷2 が、さっきの面積と等しい', fresh: true });
          const r1 = new RootCalc(o, `[${nMx(ft.cr)}/${L.s}]`, { fold: true, line: (m) => eq('OH', m) });
          o.step(r1.line(true), { label: 'OHについて解く', desc: `両辺を2倍して、$${L.s}$ でわる` });
          r1.run();
        }
        f.look = f.mix({ labs: { OH: H2.s } });
      } else {
        o.add(eq(`O${nm[nearV]}^2`, rm), { label: 'いちばん近い点', goal: '小さい円の半径を決める', desc: `垂線の足は、どの辺でも、辺の外に出る。だから、いちばん近いのは頂点 $${nm[nearV]}$`, quiz: quiz('原点から、いちばん近い点は？', `頂点 $${nm[nearV]}$`, nm.filter((_, i) => i !== nearV).map((n): Ng => [`頂点 $${n}$`, '原点からの距離の2乗を、くらべてみよう'])), why: why('いつも、頂点がいちばん近いの？', '辺に垂線をひいたとき、その足が**辺の上**にあれば、頂点より垂線の足のほうが近い。', [{ fig: f.at({ more: lnO }), note: 'この三角形では、足が辺の外に出るので、頂点がいちばん近い' }]), fig: f.at({ ...rings({ far: true, near: true }), more: [{ s: `O${nm[nearV]}`, pen: 'a', w: 3 }] }), fresh: true });
      }
      const ring = (ff: (p: P2) => P2): El[] => {
        const k = len(ff([0, 0]), ff([1, 0])),
          c = ff([0, 0]);
        const cp = (rr: number): P2[] => Array.from({ length: 49 }, (_, i) => [c[0] + rr * k * Math.cos((i * Math.PI) / 24), c[1] + rr * k * Math.sin((i * Math.PI) / 24)]);
        return [poly('ring', [...cp(R), ...cp(r).reverse()], { pen: 'b', fill: 0.2, line: false, enter: 'fade' })];
      };
      o.group({ label: '2つの円の差', goal: '大きい円から、小さい円をひく', desc: `面積は $${piMx(ans)}'cm'^2$`, quiz: chooseVal('通る部分の面積は、どれ？', M(piMx(ans)), [[M(piMx(d2[far])), '真ん中の穴の部分を、ひこう'], [M(piMx(qadd(d2[far], r2))), 'たすのではなく、穴の分をひこう'], [M(piMx(qmul(ans, Q(2)))), '円の面積の公式を、たしかめよう']]) });
      const bg = piMx(d2[far]),
        sm = piMx(r2);
      o.step(eq('\\S', `${bg}-${sm}`), { label: '式を立てる', desc: '円の面積は、$π×(半径の2乗)$'.replace('(半径の2乗)', '"（半径の2乗）"'), fresh: true, fig: f.set({ ...rings({ far: true, near: true }), extra: ring }) });
      o.step(eq('\\S', piMx(ans)), { label: '計算する', desc: 'π をふくむ項どうしを、まとめる' });
      return o.done({ answer: `$${piMx(ans)}'cm'^2$`, check: `大きい円の半径は${ap(R, r)}、小さい円の半径は${ap(r, R)}。三角形の3つの頂点は、どれもこの2つの円の間（か、円の上）にある。`, doneGoal: '通る部分の面積がわかった！' });
    },
  };
}
const spin: Part1 = {
  kind: { k: 'spin', name: '1回転で通る部分', group: G, sub: '三角形を原点のまわりに回す', form: 'A({0}，{1})、B({2}，{3})、\nC({4}，{5}) の三角形を、\n原点のまわりに1回転。\n通る部分の面積は？', f: ['Aのx座標', 'Aのy座標', 'Bのx座標', 'Bのy座標', 'Cのx座標', 'Cのy座標'].map(CF), ex: [vals('spin', [1, 5, -2, 3, 2, 3]), vals('spin', [4, 1, 6, 1, 5, 4]), vals('spin', [4, 0, 0, 3, 5, 5])], preview: (v) => spin.read(v).pic!() },
  read: (v) => {
    for (let i = 0; i < 6; i++) rInt(v.f[i], ['Aのx座標', 'Aのy座標', 'Bのx座標', 'Bのy座標', 'Cのx座標', 'Cのy座標'][i], { min: -20, max: 20 });
    return spinJob([rPt(v, 0, 'A'), rPt(v, 2, 'B'), rPt(v, 4, 'C')]);
  },
};
export const COORD: Part1[] = [dist, shape, ptl, para, spin];
