/* 組み合わせの型：直角の頂点からの垂線（alt）・相似のあとに三平方（simp）・3辺の上の図形と月（moon）・正四面体（tetra）。
 * twoWays は「面積を2通りに表して、高さを求める」手。点と直線の距離でも使う。 */
import { Q, qadd, qdiv, qmul, qsub } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { dirOf, dist, mid, polar, type P2 } from '../../figure/geom.ts';
import { poly, txt, type El, type Scene } from '../../figure/scene.ts';
import { view3, type P3 } from '../../figure/solid.ts';
import { quiz, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import { lenOf, powMx, sqOf, whyPyth, whySpecial, type Len } from '../../kit/pythag.ts';
import { RootCalc } from '../../kit/roots.ts';
import { chooseVal } from '../../kit/value.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import type { Pen } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { rmul } from '../../math/radical.ts';
import { Fig, M, N, T, ap, calcG, cm, fin, num, piMx, rLen, ratOf, ratio, tri, type Job, type Part1 } from './base.ts';
import { LF } from './basic.ts';
import { tall, type Geo, type Look } from './fig.ts';

const G = '組み合わせ';
const times = (a: Len, b: Len): Len => lenOf(rmul(a.v, b.v));
const frac = (a: string, b: string): string => `[${a}/${b}]`;

/** 直角三角形 cab（c が直角。ca = p、cb = q）で、c から斜辺にひいた垂線 ch の長さ。
 *  斜辺を三平方で求める → 面積を2通りに表す → 解く */
export function twoWays(b: Builder, f: Fig, o: { c: string; a: string; b: string; h: string; p: Len; q: Len }): Len {
  const { c, a, h } = o,
    B = o.b;
  const ca = c + a,
    cb = c + B,
    ab = a + B,
    ch = c + h;
  const hy = tri(b, f, { legs: [ca, cb], hyp: ab, v: { [ca]: o.p, [cb]: o.q }, label: `斜辺${ab}を求める`, goal: `直角三角形 $${c}${ab}$ で、$${ab}$ を求める`, name: { [ab]: ab } });
  const pq = times(o.p, o.q);
  const f1 = f.at({ more: [{ s: ca, pen: 'a', w: 3.4 }, { s: cb, pen: 'c', w: 3.4 }], fills: [{ p: c + ab, pen: 'c', fill: 0.18 }] }),
    f2 = f.at({ more: [{ s: ab, pen: 'b', w: 3.4 }, { s: ch, pen: 'e', w: 3.4, dash: false }], fills: [{ p: c + ab, pen: 'b', fill: 0.18 }] });
  b.add([eq('\\S', `[1/2]×#a{${o.p.s}}×#c{${o.q.s}}`), eq('\\S', `[1/2]×#b{${hy.s}}×#e{${ch}}`)], {
    label: '面積を2通りに表す',
    goal: `同じ三角形の面積を、底辺を変えて2通りに書く`,
    desc: `底辺を $${ca}$ と見ると高さは $${cb}$、底辺を $${ab}$ と見ると高さは $${ch}$`,
    quiz: quiz(`$${ch}$ を高さと見るとき、底辺はどれ？`, `$${ab}$`, [[`$${ca}$`, `$${ch}$ と垂直に交わっている辺をさがそう`], [`$${cb}$`, `$${ch}$ と垂直に交わっている辺をさがそう`]]),
    why: why('なぜ、2通りに表すの？', '底辺をどこにとっても、三角形の面積は同じ。だから、2つの式を**等号**で結べる。', [{ play: [f1, f2], note: `底辺を変えても、三角形は同じ。2つめの式に、求めたい $${ch}$ が入っている` }]),
    fig: f2,
    fresh: true,
  });
  const src = frac(pq.s, hy.s);
  const x = fin(src);
  b.group({ label: '等しいとおいて解く', goal: `2つの式を等しいとおいて、$${ch}$ を求める`, desc: `$${ch}=${x.s}$`, quiz: chooseVal(`$${ch}$ の長さは、どれ？`, M(x.s), [[M(fin(frac(pq.s, `2×${hy.s}`)).s), `「$[1/2]$」は、両方の式についているよ`], [M(fin(`${hy.s}÷2`).s), '斜辺の半分とは、かぎらないよ'], [M(pq.s), `$${hy.s}$ でわるのを、わすれていないかな`]]) });
  b.step(eq(`[1/2]×${hy.s}×${ch}`, `[1/2]×${o.p.s}×${o.q.s}`), { label: '等号で結ぶ', desc: 'どちらも、同じ三角形の面積', fresh: true, fig: f.at({ more: [{ s: ch, pen: 'e', w: 3 }] }) });
  b.step(eq(`${hy.s}×${ch}`, pq.s), { label: '両辺を2倍する', desc: `$${o.p.s}×${o.q.s}=${pq.s}$` });
  const last = f.at({ labs: { [ca]: null, [cb]: null, [ch]: { v: x.s, hot: true, pen: 'e' } }, more: [{ s: ch, pen: 'e', w: 3 }] });
  const r = new RootCalc(b, src, { fold: true, line: (m) => eq(ch, m), fig: (now) => (now === x.s ? last : f.at({ more: [{ s: ch, pen: 'e', w: 3 }] })) });
  b.step(r.line(true), { label: `${ab}の長さでわる`, desc: `両辺を $${hy.s}$ でわる`, ...(x.s === src ? { fig: last } : {}) });
  r.run();
  f.look = f.mix({ labs: { [ch]: x.s } });
  return x;
}

/* ---- alt ---- */
function altJob(p: Len, q: Len): Job {
  const k = N(p) / N(q);
  if (k > 5 || k < 1 / 5) throw new UserError('2辺の長さがちがいすぎて、図が見にくくなります。もう少し近い長さにしてください');
  const c2 = N(p) ** 2 + N(q) ** 2;
  const hx = N(p) ** 2 / c2;
  const P: Record<string, P2> = { A: [0, 0], B: [1, 0], H: [hx, 0], C: [hx, Math.sqrt(hx * (1 - hx))] };
  const g: Geo = { P, segs: ['AB', 'BC', 'CA'], names: 'ABC', h: 206, box: { x0: 40, x1: 303, y0: 34 } };
  const base = (): Fig => new Fig(g, { labs: { CA: p.s, BC: q.s }, help: ['CH'], names: 'ABCH', angs: [{ a: 'ACB', right: true }, { a: 'CHB', right: true }], alt: `角 C が直角の三角形 ABC。CA は ${T(p)}cm、BC は ${T(q)}cm。C から斜辺 AB に垂線 CH をひいた図` });
  return {
    text: `直角をはさむ2辺が${T(p)}cm、${T(q)}cmのとき、直角の頂点から斜辺への垂線`,
    ask: { text: `$∠C=90°$、$CA=${p.s}'cm'$、$BC=${q.s}'cm'$ の直角三角形 $ABC$ がある。頂点 $C$ から斜辺 $AB$ にひいた垂線 $CH$ の長さを求めよう。` },
    start: '垂線 $CH$ の長さを求める',
    pic: () => base().at({}),
    solve() {
      const f = base(),
        o = steps();
      o.start([], { label: '問題の図', desc: '$CH$ をふくむ小さい三角形では、分かる辺が1つしかない。大きい三角形から考える', goal: '垂線 $CH$ の長さを求める', fig: f.at({}) });
      const h = twoWays(o, f, { c: 'C', a: 'A', b: 'B', h: 'H', p, q });
      return o.done({ answer: `$CH=${h.s}'cm'$`, check: `垂線は、$CA$ と $BC$ のどちらよりも短いはず。$CH$ は${ap(N(h), N(p), N(q))}、$CA$ は${ap(N(p), N(h))}、$BC$ は${ap(N(q), N(h))}なので、合っている。`, doneGoal: '垂線の長さが分かった！' });
    },
  };
}
const alt: Part1 = {
  kind: { k: 'alt', name: '斜辺への垂線', group: G, sub: '面積を2通りに表す', form: '直角をはさむ2辺が\n{0} cm、{1} cm の直角三角形。\n直角の頂点から斜辺への\n垂線の長さは？', f: [LF('1つめの辺'), LF('2つめの辺')], ex: [vals('alt', [3, 4]), vals('alt', [6, 8]), vals('alt', [2, 4])], preview: (v) => alt.read(v).pic!() },
  read: (v) => altJob(rLen(v, 0, '1つめの辺', { max: 300 }), rLen(v, 1, '2つめの辺', { max: 300 })),
};

/* ---- simp ---- */
function simpJob(ab: Len, bc: Len, ad: Len): Job {
  const [A, B, D] = [ratOf(ab, 'AB'), ratOf(bc, 'BC'), ratOf(ad, 'AD')];
  if (N(ad) >= N(ab)) throw new UserError('点 D は辺 AB の上にあるので、AD は AB より短くしてください');
  const [x, y, z] = [N(ab), N(bc), N(ad)];
  if (x / y > 4 || y / x > 4) throw new UserError('AB と BC の長さがちがいすぎて、図が見にくくなります。もう少し近い長さにしてください');
  if (z / x < 0.12 || z / x > 0.88) throw new UserError('点 D が、辺のはしに近すぎます。AD を、AB のまん中に近い長さにしてください');
  const de = num(qdiv(qmul(B, D), A)),
    db = num(qsub(A, D));
  const P: Record<string, P2> = { A: [0, x], B: [0, 0], C: [y, 0], D: [0, x - z], E: [N(de), x - z] };
  const g: Geo = { P, segs: ['AB', 'BC', 'CA', 'DE', 'BE'], names: 'ABCDE', h: 226, box: { x0: 50, x1: 293, y0: 34, y1: 24 } };
  const base = (): Fig => new Fig(g, { labs: { AD: ad.s, BC: bc.s, AB: { v: ab.s, dim: 32 }, BE: '?' }, more: ['AD', 'DB'], angs: [{ a: 'ABC', right: true }], alt: `角 B が直角の三角形 ABC。AB は ${T(ab)}cm、BC は ${T(bc)}cm。辺 AB の上に AD が ${T(ad)}cm の点 D、辺 AC の上に点 E があり、DE と BC は平行` });
  return {
    text: `AB＝${T(ab)}cm、BC＝${T(bc)}cm、AD＝${T(ad)}cm、DE//BC のときのBE`,
    ask: { text: `$∠B=90°$、$AB=${ab.s}'cm'$、$BC=${bc.s}'cm'$ の直角三角形 $ABC$ がある。辺 $AB$ の上に $AD=${ad.s}'cm'$ の点 $D$ をとり、$DE//BC$ となる点 $E$ を辺 $AC$ の上にとる。$BE$ の長さを求めよう。` },
    start: '$BE$ の長さを求める',
    pic: () => base().at({}),
    solve() {
      const f = base(),
        o = steps();
      o.start([], { label: '問題の図', desc: '$BE$ をふくむ直角三角形は $△DBE$。まず $DE$ が必要', goal: '$BE$ の長さを求める', fig: f.at({}) });
      o.add(ctr('"△ADE∽△ABC"'), {
        label: '相似な三角形を見つける', goal: '使う定理の順を決める', desc: 'まず相似で $DE$ を求め、そのあと三平方の定理で $BE$ を求める',
        quiz: quiz('はじめに求めるのは、どの長さ？', '$DE$', [['$AC$', '$BE$ をふくむ直角三角形 $DBE$ に、必要な辺を考えよう'], ['$EC$', '$BE$ をふくむ直角三角形 $DBE$ に、必要な辺を考えよう']]),
        why: why('なぜ、相似になるの？', '$DE//BC$ なので、同位角が等しい。$∠A$ は共通。**2組の角**がそれぞれ等しい。', [{ fig: f.at({ fills: [{ p: 'ADE', pen: 'c', fill: 0.3 }, { p: 'ABC', pen: 'a', fill: 0.12 }], angs: [{ a: 'ADE', right: true }] }), note: '小さい三角形 $ADE$ と、大きい三角形 $ABC$' }]),
        fig: f.set({ angs: [{ a: 'ADE', right: true }] }) && f.at({ fills: [{ p: 'ADE', pen: 'c', fill: 0.3 }, { p: 'ABC', pen: 'a', fill: 0.12 }] }), fresh: true,
      });
      const r = qdiv(D, A);
      const f2 = f.at({ fills: [{ p: 'ADE', pen: 'c', fill: 0.3 }], labs: { DE: { v: de.s, hot: true } } });
      o.group({ label: '相似でDEを求める', goal: '相似比を使って、$DE$ を求める', desc: `$DE=${de.s}$`, quiz: chooseVal('$DE$ の長さは、どれ？', M(de.s), [[M(num(qmul(B, qdiv(qsub(A, D), A))).s), '$DB$ ではなく、$AD$ と $AB$ の比を使おう'], [M(num(qdiv(qmul(A, D), B)).s), '対応する辺の組を、確かめよう'], [M(num(qdiv(B, Q(2))).s), '$D$ は、まん中とはかぎらないよ'], [M(bc.s), '$DE$ は、$BC$ より短いよ']].slice(0, 4) as [string, string][]) });
      o.step(eq('DE:BC', `AD:AB=${ad.s}:${ab.s}`), { label: '比の式を立てる', desc: '対応する辺の比は等しい', fresh: true });
      o.step(eq('DE', `${bc.s}×${frac(ad.s, ab.s)}`), { label: 'BCの何倍かで表す', desc: `$DE$ は、$BC$ の $${nMx(r)}$ 倍` });
      o.step(eq('DE', de.s), { label: '計算する', desc: 'この長さを、つぎの三平方の定理で使う', fig: f2 });
      f.look = f.mix({ labs: { DE: de.s } });
      o.add(eq('DB', `${ab.s}-${ad.s}=${db.s}`), { label: 'DBを求める', goal: '直角三角形 $DBE$ の、もう1つの辺を求める', desc: '$AB$ から $AD$ をひく', fig: f.set({ labs: { DB: db.s } }), fresh: true });
      f.look = f.mix({ angs: [{ a: 'BDE', right: true }] });
      const be = tri(o, f, { legs: ['DB', 'DE'], hyp: 'BE', v: { DB: db, DE: de }, label: '三平方の定理でBE', goal: '直角三角形 $DBE$ で、$BE$ を求める', desc: '$DE//BC$ なので、$∠BDE$ も $90°$' });
      return o.done({ answer: `$BE=${be.s}'cm'$`, check: `$BE$ は、$DB=${db.s}$ や $DE=${de.s}$ より長く、2つの和 $${num(qadd(ratOf(db, ''), ratOf(de, ''))).s}$ より短いはず。$BE$ は${ap(N(be), N(db), N(de), N(db) + N(de))}なので、合っている。`, doneGoal: '$BE$ の長さが分かった！' });
    },
  };
}
const simp: Part1 = {
  kind: { k: 'simp', name: '相似のあとに三平方', group: G, sub: '前に求めた長さを使う', form: '∠B＝90°、AB＝{0} cm、\nBC＝{1} cm、AD＝{2} cm、\nDE // BC のとき、BE は？', f: [LF('AB'), LF('BC'), LF('AD')].map((x) => ({ ...x, keys: ['frac' as const] })), ex: [vals('simp', [9, 6, 6]), vals('simp', [8, 12, 2]), vals('simp', [6, 8, 3])], preview: (v) => simp.read(v).pic!() },
  read: (v) => simpJob(rLen(v, 0, 'AB', { max: 300 }), rLen(v, 1, 'BC', { max: 300 }), rLen(v, 2, 'AD', { max: 300 })),
};

/* ---- moon：3辺の上の半円・正三角形・ヒポクラテスの月 ---- */
type Shape3 = 'circ' | 'tri' | 'moon';
function moonJob(t: Shape3, a: Len, b0: Len): Job {
  const k = N(a) / N(b0);
  if (Math.max(k, 1 / k) > (t === 'tri' ? 3.5 : 4)) throw new UserError('2辺の長さがちがいすぎて、図が見にくくなります。もう少し近い長さにしてください');
  const [A2, B2] = [sqOf(a), sqOf(b0)],
    C2 = qadd(A2, B2);
  const c2 = C2.n / C2.d;
  const hx = N(b0) ** 2 / c2;
  /* 斜辺 AB をよこに置く。CA = b0、CB = a */
  const P: Record<string, P2> = { A: [0, 0], B: [1, 0], C: [hx, Math.sqrt(hx * (1 - hx))] };
  const half = (p: P2, q: P2, n = 24): P2[] => {
    const m = mid(p, q),
      r = dist(p, q) / 2,
      d0 = dirOf(m, p);
    return Array.from({ length: n + 1 }, (_, i) => polar(m, r, d0 - (180 * i) / n));
  };
  const eqt = (p: P2, q: P2): P2[] => [p, polar(p, dist(p, q), dirOf(p, q) + 60), q];
  /* 外側：A→C、C→B は上、B→A は下。A→C の進む向きの左が外 */
  const on = (p: P2, q: P2): P2[] => (t === 'tri' ? eqt(p, q) : half(p, q));
  const arcs = { a: on(P.C, P.B), b: on(P.A, P.C), c: on(P.B, P.A) };
  const up = half(P.A, P.B); // 斜辺の上側の半円（月の内側の線）
  /* 円周上の C で、内側の弧を2つに切る */
  const cutAt = (p: P2, q: P2): P2[] => {
    const m: P2 = [0.5, 0];
    const d0 = dirOf(m, p),
      d1 = dirOf(m, q);
    return Array.from({ length: 25 }, (_, i) => polar(m, 0.5, d0 + ((d1 - d0) * i) / 24));
  };
  const all = [...arcs.a, ...arcs.b, ...(t === 'moon' ? up : arcs.c)];
  const g: Geo = { P, segs: ['AB', 'BC', 'CA'], names: 'ABC', fit: [...all, P.A, P.B], lines: t === 'moon' ? [arcs.a, arcs.b, up].flatMap((ps) => ps.slice(1).map((q, i): [P2, P2] => [ps[i], q])) : [], h: t === 'moon' ? 210 : 268, box: { x0: 24, x1: 319, y0: t === 'moon' ? 30 : 12, y1: 14 } };
  type Show = { a?: number; b?: number; c?: number; tri?: number; tag?: [string, string, string]; moons?: boolean };
  const ex = (s: Show) => (f: (p: P2) => P2): El[] => {
    const one = (id: string, ps: P2[], pen: Pen, fill: number | undefined): El => poly(id, ps.map(f), { pen, ...(fill ? { fill } : {}), w: 2.2, enter: 'fade' });
    const out: El[] = [];
    if (s.moons) {
      out.push(poly('ma', [...arcs.a, ...cutAt(P.B, P.C)].map(f), { pen: 'a', fill: s.a ?? 0.35, w: 2, enter: 'fade' }), poly('mb', [...arcs.b, ...cutAt(P.C, P.A)].map(f), { pen: 'c', fill: s.b ?? 0.35, w: 2, enter: 'fade' }));
    } else out.push(one('ha', arcs.a, 'a', s.a), one('hb', arcs.b, 'c', s.b), one('hc', t === 'moon' ? up : arcs.c, 'b', s.c));
    if (s.tag) {
      /* 半円の中の、どこに面積を書くか（まん中からの割合）。月の図では、斜辺の上の半円の線をさけて、広いほうのすきまに置く */
      const where = (ps: P2[]): number => {
        if (t !== 'moon') return 0.55;
        const r = dist(ps[0], ps[24]) / 2,
          sag = (0.5 - Math.sqrt(0.25 - r * r)) / r;
        return sag > 0.5 ? sag / 2 : (sag + 1) / 2;
      };
      const at = (ps: P2[], u = where(ps)): P2 => (t === 'tri' ? [(ps[0][0] + ps[1][0] + ps[2][0]) / 3, (ps[0][1] + ps[1][1] + ps[2][1]) / 3] : [ps[12][0] * u + mid(ps[0], ps[24])[0] * (1 - u), ps[12][1] * u + mid(ps[0], ps[24])[1] * (1 - u)]);
      if (s.tag[0]) out.push(txt('ta', f(at(arcs.a)), s.tag[0], { pen: 'a', bold: true, size: 15, enter: 'fade' }));
      if (s.tag[1]) out.push(txt('tb', f(at(arcs.b)), s.tag[1], { pen: 'c', bold: true, size: 15, enter: 'fade' }));
      if (s.tag[2] && t !== 'moon') out.push(txt('tc', f(at(arcs.c)), s.tag[2], { pen: 'b', bold: true, size: 15, enter: 'fade' }));
    }
    return out;
  };
  const what = t === 'tri' ? '正三角形' : '半円';
  const base = (): Fig => new Fig(g, { labs: t === 'moon' ? { BC: a.s, CA: b0.s } : { BC: { v: a.s, size: 13 }, CA: { v: b0.s, size: 13 } }, names: 'ABC', angs: [{ a: 'ACB', right: true }], extra: ex(t === 'moon' ? { moons: true } : { a: 0.2, b: 0.2, c: 0.2 }), alt: `角 C が直角で、BC が ${T(a)}cm、CA が ${T(b0)}cm の三角形。${t === 'moon' ? '3辺を直径とする半円でできた、2つの三日月の形に色がついている' : `3辺の外側に${what}がついている`}` });
  /** 2乗 q の辺の上の図形の面積 */
  const ar = (q: typeof A2): string => (t === 'tri' ? fin(`[√{3}/4]×${nMx(q)}`).s : piMx(qmul(q, Q(1, 8))));
  const [Sa, Sb, Sc] = [ar(A2), ar(B2), ar(C2)];
  const T1 = times(a, b0),
    S = fin(`[1/2]×${a.s}×${b0.s}`);
  return {
    text: t === 'moon' ? `2辺が${T(a)}cm、${T(b0)}cmの直角三角形と、三日月2つの面積` : `2辺が${T(a)}cm、${T(b0)}cmの直角三角形の、3辺の上の${what}`,
    ask: { text: t === 'moon' ? `$∠C=90°$、$BC=${a.s}'cm'$、$CA=${b0.s}'cm'$ の直角三角形 $ABC$ の3辺を直径とする半円をかいた。色のついた、2つの三日月の形の面積の和を求めよう。` : `$∠C=90°$、$BC=${a.s}'cm'$、$CA=${b0.s}'cm'$ の直角三角形 $ABC$ の3辺${t === 'tri' ? 'を1辺とする正三角形' : 'を直径とする半円'}を、外側にかいた。$BC$、$CA$、$AB$ の上の面積を、順に $P$、$Q$、$R$ とする。$P$、$Q$、$R$ の関係を調べよう。` },
    start: t === 'moon' ? '2つの三日月の面積の和を求める' : `3つの${what}の面積の関係を調べる`,
    pic: () => base().at({}),
    solve() {
      const f = base(),
        o = steps();
      o.start([], { label: '問題の図', desc: t === 'moon' ? 'この形は「ヒポクラテスの月」と呼ばれている' : `正方形ではなく、${what}がついている`, goal: t === 'moon' ? '2つの三日月の面積の和を求める' : `3つの${what}の面積の関係を調べる`, fig: f.at({}) });
      o.add(eq('#b{AB^2}', `#a{${powMx(a.s)}}+#c{${powMx(b0.s)}}=${nMx(C2)}`), {
        label: '斜辺の2乗を求める', goal: '面積には、辺の2乗を使う', desc: `面積を求めるのに必要なのは $AB^2$。$AB$ の長さまで求めなくてよい`,
        quiz: chooseVal('$AB^2$ の値は、どれ？', M(nMx(C2)), [[M(nMx(qadd(C2, qmul(Q(2), T1.v[0].n === 1 ? T1.v[0].c : Q(1))))), 'たしてから2乗するのではなく、2乗してからたそう'], [M(nMx(A2.n * B2.d > B2.n * A2.d ? qsub(A2, B2) : qsub(B2, A2))), '$AB$ は斜辺だよ'], [M(nMx(qmul(C2, Q(2)))), '2乗の和だけでよいよ']].filter((q) => q[0] !== '$0$') as [string, string][]),
        why: whyPyth({ la: a.s, lb: b0.s, lc: 'AB' }),
        fig: f.at({ tri: ['BC', 'CA', 'AB'], extra: ex({}) }), fresh: true,
      });
      const area1 = (tag: [string, string, string]): Scene => f.at({ labs: { BC: null, CA: null }, extra: ex({ a: tag[0] ? 0.32 : 0.08, b: tag[1] ? 0.32 : 0.08, c: tag[2] ? (t === 'moon' ? 0.12 : 0.32) : 0.04, tag }) });
      const areaF = area1([Sa, Sb, Sc]);
      const rule = t === 'tri' ? '1辺 $a$ の正三角形の面積は $[√{3}/4]a^2$' : '直径 $a$ の半円の面積は $[1/2]×π×([1/2]a)^2=[1/8]πa^2$';
      const cf = t === 'tri' ? '[√{3}/4]' : '[1/8]π';
      const PQR = [eq('#a{P}', `${cf}×${nMx(A2)}=${Sa}`), eq('#c{Q}', `${cf}×${nMx(B2)}=${Sb}`), eq('#b{R}', `${cf}×${nMx(C2)}=${Sc}`)];
      o.group({
        label: `${what}の面積を求める`, goal: `$BC$、$CA$、$AB$ の上の面積 $P$、$Q$、$R$ を求める`, desc: rule,
        quiz: t === 'tri' ? chooseVal('$BC$ の上の正三角形の面積は、どれ？', M(Sa), [[M(fin(`[√{3}/2]×${nMx(A2)}`).s), '$[√{3}/2]a$ は、高さ。面積にするには、まだ計算があるよ'], [M(fin(`[1/2]×${nMx(A2)}`).s), '高さは、1辺より短いよ']]) : chooseVal('$BC$ を直径とする半円の面積は、どれ？', M(Sa), [[M(piMx(qmul(A2, Q(1, 2)))), `$BC$ は**直径**。半径は、その半分だよ`], [M(piMx(qmul(A2, Q(1, 4)))), 'それは、円全体の面積だよ']]),
      });
      o.step(PQR.slice(0, 1), { label: 'BCの上の面積P', desc: `${rule}。$BC^2=${nMx(A2)}$ をかける`, fig: area1([Sa, '', '']), fresh: true,
        why: t === 'tri' ? why('なぜ、√3/4 がつくの？', '1辺 $a$ の正三角形の高さは $[√{3}/2]a$。底辺×高さ÷2 で、面積になる。', [{ lines: eq('[1/2]×a×[√{3}/2]a', '[√{3}/4]a^2'), note: 'どの大きさの正三角形でも、$a^2$ の $[√{3}/4]$ 倍' }]) : why('なぜ、直径の2乗で表せるの？', '半径は直径 $a$ の半分。だから、半径の2乗は $[1/4]a^2$ になる。', [{ lines: eq('[1/2]×π×[1/4]a^2', '[1/8]πa^2'), note: 'どの大きさの半円でも、$a^2$ の $[1/8]π$ 倍' }], '直径を、そのまま半径として計算しないこと。'),
      });
      o.step(PQR.slice(0, 2), { label: 'CAの上の面積Q', desc: `同じように、$CA^2=${nMx(B2)}$ をかける`, fig: area1([Sa, Sb, '']) });
      o.step(PQR, { label: 'ABの上の面積R', desc: `$AB^2=${nMx(C2)}$ をかける`, fig: areaF });
      const same = `${Sa}+${Sb}`;
      o.add(eq('#a{P}+#c{Q}', `${same}=${Sc}`), {
        label: '面積の関係', goal: '小さい2つの和と、大きい1つをくらべる', desc: '$#b{R}$ と同じになった。つまり $#a{P}+#c{Q}=#b{R}$',
        quiz: quiz('$P$、$Q$、$R$ の関係は？', '$P+Q=R$', [['$P+Q>R$', '$P$ と $Q$ を、たしてみよう'], ['$P+Q<R$', '$P$ と $Q$ を、たしてみよう']]),
        why: why('正方形でなくても、成り立つの？', `形が同じなら、面積は**辺の2乗**に比例する。だから、$a^2+b^2=c^2$ の両辺に同じ数をかけた式になる。`, [{ lines: eq(t === 'tri' ? '[√{3}/4]a^2+[√{3}/4]b^2' : '[1/8]πa^2+[1/8]πb^2', t === 'tri' ? '[√{3}/4]c^2' : '[1/8]πc^2'), note: '3辺の上の形が相似なら、どんな形でも成り立つ' }]),
        fig: areaF, fresh: true,
      });
      if (t !== 'moon') return o.done({ answer: `${what}の面積は $${Sa}'cm'^2$、$${Sb}'cm'^2$、$${Sc}'cm'^2$。小さい2つの和が、斜辺の上の${what}と等しい`, check: `$${Sa}$、$${Sb}$、$${Sc}$ をそれぞれ $${t === 'tri' ? '[√{3}/4]' : '[1/8]π'}$ でわると、$${nMx(A2)}$、$${nMx(B2)}$、$${nMx(C2)}$。3辺の2乗にもどり、$${nMx(A2)}+${nMx(B2)}=${nMx(C2)}$ が成り立つ。`, doneGoal: '3つの面積の関係が分かった！' });
      o.add(say('三日月の和 ＝ $P+Q+△ABC-R$'), {
        label: '三日月を式で表す', goal: '面積の求められる形の、たし算とひき算で表す', desc: '小さい半円2つと三角形を合わせた形から、大きい半円をのぞくと、三日月が2つ残る',
        quiz: quiz('三日月2つは、どう表せる？', '$P+Q+△ABC-R$', [['$P+Q-R$', '小さい半円2つに、三角形も合わせてから考えよう'], ['$R-△ABC$', 'それは、大きい半円の中の、白い部分だよ']]),
        why: why('なぜ、大きい半円をひくの？', '$C$ は $AB$ を直径とする円の上にある。だから、三角形は大きい半円の中にぴったり入る。', [{ play: [f.at({ fills: [{ p: 'ABC', pen: 'd', fill: 0.3 }], extra: ex({ a: 0.32, b: 0.32 }) }), f.at({ extra: ex({ c: 0.32 }) }), f.at({ extra: ex({ moons: true }) })], note: '小さい半円2つ＋三角形 → 大きい半円 → 残りが三日月' }]),
        fig: f.at({ fills: [{ p: 'ABC', pen: 'd', fill: 0.3 }], extra: ex({ a: 0.32, b: 0.32 }) }), fresh: true,
      });
      o.group({ label: '面積の和を求める', goal: '$P+Q=R$ を使って、計算を楽にする', desc: `三日月2つの和は $${S.s}'cm'^2$`, quiz: quiz('$P+Q+△ABC-R$ を簡単にすると？', '$△ABC$', [['$2R$', '$P+Q$ と $R$ は、等しかったね'], ['$0$', '$△ABC$ は、残っているよ']]) });
      o.step(ctr('#a{P}+#c{Q}+"△ABC"-#b{R}="△ABC"'), { label: 'P＋QとRが消える', desc: '$P+Q=R$ なので、ひくと $0$。三角形の面積だけが残る', fresh: true, fig: f.at({ fills: [{ p: 'ABC', pen: 'd', fill: 0.35 }], extra: ex({ moons: true }) }) });
      o.step(eq('[1/2]×BC×CA', `[1/2]×${a.s}×${b0.s}`), { label: '三角形の面積', desc: '直角をはさむ2辺が、底辺と高さ', fresh: true });
      o.step(eq('[1/2]×BC×CA', S.s), { label: '計算する', desc: '丸い形なのに、答えに π がつかない' });
      const nv = (Math.PI * (A2.n / A2.d)) / 8 + (Math.PI * (B2.n / B2.d)) / 8;
      return o.done({ answer: `$${S.s}'cm'^2$（直角三角形の面積と同じ）`, check: `およその数でも計算すると、小さい半円2つの和も、大きい半円も${ap(nv)}。三角形の分だけが残る。`, doneGoal: '三日月の面積の和が分かった！' });
    },
  };
}
const moon: Part1 = {
  kind: { k: 'moon', name: '3辺の上の図形', group: G, sub: '半円・正三角形・三日月の形', form: '直角をはさむ2辺が\n{0} cm、{1} cm の直角三角形で、\n{a}', f: [LF('1つめの辺'), LF('2つめの辺')], o: [{ name: '調べるもの', items: [{ v: 'moon', t: '三日月2つの面積（ヒポクラテスの月）' }, { v: 'circ', t: '3辺の上の半円の面積' }, { v: 'tri', t: '3辺の上の正三角形の面積' }] }], ex: [vals('moon', [6, 8], ['moon']), vals('moon', [6, 8], ['circ']), vals('moon', [2, 4], ['tri'])], preview: (v) => moon.read(v).pic!() },
  read: (v) => moonJob(rOpt(v, 0, ['moon', 'circ', 'tri']), rLen(v, 0, '1つめの辺', { max: 200 }), rLen(v, 1, '2つめの辺', { max: 200 })),
};

/* ---- tetra：正四面体 ---- */
function tetraJob(s: Len): Job {
  const cam = { yaw: 0, pitch: 20 };
  const r = 1 / Math.sqrt(3);
  const at = (d: number, rr = r): P3 => [rr * Math.cos((d * Math.PI) / 180), rr * Math.sin((d * Math.PI) / 180), 0];
  const V: Record<string, P3> = { B: at(180), C: at(300), D: at(60), H: [0, 0, 0], A: [0, 0, Math.sqrt(2 / 3)] };
  V.N = [(V.B[0] + V.C[0]) / 2, (V.B[1] + V.C[1]) / 2, 0];
  const P = Object.fromEntries(Object.entries(V).map(([n, p]) => [n, view3(p, cam)])) as Record<string, P2>;
  const g: Geo = { P, segs: ['AB', 'AC', 'AD', 'BC', 'CD', { s: 'BD', dash: true, w: 1.8 }], names: 'ABCD', h: 236, box: { x0: 60, x1: 283, y0: 24, y1: 24 } };
  const solid = (): Fig => new Fig(g, { labs: { AB: s.s }, alt: `1辺が ${T(s)}cm の正四面体 ABCD` });
  /* 底面を真上から見た図 */
  const BP: Record<string, P2> = { B: [0, 0], C: [1, 0], D: [0.5, Math.sqrt(3) / 2], N: [0.5, 0], H: [0.5, Math.sqrt(3) / 6] };
  const flat = (): Fig => new Fig({ P: BP, segs: ['BC', 'CD', 'DB'], names: 'BCD', h: 236 + tall(s.s), box: { y0: 44 + tall(s.s), y1: 26 } }, { labs: { BC: { v: s.s, dim: 30 }, DB: s.s, CD: s.s }, alt: '底面の正三角形 BCD を、真上から見た図' });
  const hf = fin(`${s.s}÷2`);
  return {
    text: `1辺${T(s)}cmの正四面体の高さと体積`,
    ask: { text: `1辺 ${cm(s.s)} の正四面体 $ABCD$ の、高さと体積を求めよう。` },
    start: '正四面体の高さと、体積を求める',
    pic: () => solid().at({}),
    solve() {
      const f = solid(),
        o = steps();
      o.start([], { label: '問題の図', desc: '4つの面が、どれも1辺が等しい正三角形', goal: '正四面体の高さと、体積を求める', fig: f.at({}) });
      f.look = f.mix({ help: ['AH', 'BH'], names: 'ABCDH', angs: [{ a: 'AHB', right: true }] });
      const inTri: Look = { fills: [{ p: 'ABH', pen: 'b' }] };
      o.add(say('$A$ から底面に、垂線 $AH$ をひく'), {
        label: '高さをひく', goal: '高さをふくむ直角三角形を見つける', desc: '$△ABH$ は $∠H=90°$。斜辺 $AB$ は分かっているので、$BH$ が必要',
        quiz: quiz('正四面体の高さは、どれ？', '頂点 $A$ から底面にひいた垂線 $AH$', [['辺 $AB$', '辺は、底面に対してななめだよ'], ['側面の三角形の高さ', '側面はかたむいているので、立体の高さより長いよ']]),
        why: why('側面の高さでは、だめなの？', '立体の高さは、底面に**垂直**な長さ。側面はななめなので、側面の高さは立体の高さより長い。', [{ fig: f.at({ more: [{ s: 'AN', pen: 'e', w: 3 }], names: 'ABCDHN' }), note: '赤い $AN$ が側面の高さ。まっすぐ立つ $AH$ のほうが短い' }]),
        fig: f.at(inTri),
      });
      const b = flat();
      b.look = b.mix({ help: ['DN', 'BH'], names: 'BCDNH', angs: [{ a: 'BNH', right: true }, { a: 'HBN', v: '30°' }], labs: { BN: hf.s } });
      o.add(eq('BN', `${s.s}÷2=${hf.s}`), {
        label: '底面を真上から見る', goal: '$BH$ をふくむ直角三角形を見つける', desc: '$H$ は底面の正三角形のまん中。$BC$ のまん中を $N$ とすると、$△BNH$ は $30°$・$60°$・$90°$',
        quiz: quiz('$∠HBN$ の大きさは？', '$30°$', [['$60°$', '$BH$ は、正三角形の角を半分に分けているよ'], ['$45°$', '正三角形の角は $60°$。その半分だよ']]),
        why: why('なぜ、Hはまん中なの？', '$AB=AC=AD$ なので、3つの直角三角形 $ABH$、$ACH$、$ADH$ は合同。だから $HB=HC=HD$ になる。', [{ fig: b.at({ help: ['CH', 'DH'], tick: { BH: 1, CH: 1, DH: 1 } }), note: '$H$ から3つの頂点までの長さが等しい。$60°$ の角も、半分ずつに分かれる' }]),
        fig: b.at({ fills: [{ p: 'BNH', pen: 'b' }] }), fresh: true,
      });
      b.look.labs = { ...b.look.labs, BC: null, DB: null, CD: null };
      const bh = ratio(o, b, { t: '30', sides: ['HN', 'BN', 'BH'], name: { HN: 'NH' }, known: 'BN', v: hf, want: 'BH', label: '比でBHを求める', goal: '直角三角形 $BNH$ で、$BH$ を求める', why: whySpecial('30') });
      const h = tri(o, f, { legs: ['BH', 'AH'], hyp: 'AB', v: { BH: bh, AB: s }, label: '三平方の定理で高さ', goal: '直角三角形 $ABH$ で、高さ $AH$ を求める', why: why('なぜ、ABが斜辺なの？', '$AH$ は底面に垂直なので、直角は $H$ の所。その向かいの $AB$ が斜辺。', [{ fig: f.at(inTri), note: 'ななめに見えても、$∠AHB=90°$' }]) });
      const c = flat();
      c.look = c.mix({ help: ['DN'], names: 'BCDN', angs: [{ a: 'BND', right: true }] });
      const dn = fin(`[√{3}/2]×${s.s}`);
      o.add(eq('DN', `${hf.s}×√{3}=${dn.s}`), { label: '底面の高さを求める', goal: '底面の正三角形の、高さを求める', desc: '$△BND$ も $30°$・$60°$・$90°$。$DN$ は $BN$ の $√{3}$ 倍', fig: c.set({ labs: { DN: { v: dn.s, hot: true } }, fills: [{ p: 'BCD', pen: 'b' }] }), fresh: true });
      const S = fin(`[1/2]×${s.s}×${dn.s}`);
      o.add(eq('\\S', `[1/2]×${s.s}×${dn.s}=${S.s}`), { label: '底面積を求める', goal: '底面の正三角形の、面積を求める', desc: '底辺×高さ÷2', quiz: chooseVal('底面積は、どれ？', M(S.s), [[M(fin(`${s.s}×${dn.s}`).s), '三角形なので、半分にしよう'], [M(fin(`[1/2]×${s.s}×${s.s}`).s), '高さは、1辺より短いよ']]), fresh: true });
      /* 分数や小数の1辺では、途中の行が長くなりすぎるので、体積は1行で書く */
      const long = /[.[]/.test(s.s) || hf.s.includes('[');
      const Vv = long ? fin(`[1/3]×${S.s}×${h.s}`) : calcG(o, `[1/3]×${S.s}×${h.s}`, { label: '体積を求める', goal: '角錐の体積の公式を使う', first: '角錐の体積は、底面積×高さの $[1/3]$', fig: f.set({ fills: [{ p: 'BCD', pen: 'c' }], more: [{ s: 'AH', pen: 'b', w: 3 }] }), q: '体積は、どれ？', ng: [[`${S.s}×${h.s}`, '角錐なので、$[1/3]$ がいるよ'], [`[1/2]×${S.s}×${h.s}`, '平面の三角形は $[1/2]$、角錐は $[1/3]$ だよ']], why: why('なぜ、3でわるの？', '底面と高さが同じ角柱の、ちょうど3分の1になる。', [{ text: `底面積 $${S.s}$、高さ $${h.s}$ の三角柱の体積は $${fin(`${S.s}×${h.s}`).s}'cm'^3$。その $[1/3]$。` }]) });
      if (long) o.add(eq('"V"', `[1/3]×${S.s}×${h.s}=${Vv.s}`), { label: '体積を求める', goal: '角錐の体積の公式を使う', desc: '角錐の体積は、底面積×高さの $[1/3]$', quiz: chooseVal('体積は、どれ？', M(Vv.s), [[M(fin(`${S.s}×${h.s}`).s), '角錐なので、$[1/3]$ がいるよ'], [M(fin(`[1/2]×${S.s}×${h.s}`).s), '平面の三角形は $[1/2]$、角錐は $[1/3]$ だよ']]), fig: f.set({ fills: [{ p: 'BCD', pen: 'c' }], more: [{ s: 'AH', pen: 'b', w: 3 }] }), fresh: true });
      return o.done({ answer: `高さ $${h.s}'cm'$、体積 $${Vv.s}'cm'^3$`, check: `側面の三角形の高さは $DN$ と同じで${ap(N(dn), N(h))}。立体の高さは${ap(N(h), N(dn))}で、それより短いので、合っている。`, doneGoal: '高さと体積が分かった！' });
    },
  };
}
const tetra: Part1 = {
  kind: { k: 'tetra', name: '正四面体', group: G, sub: '高さと体積', form: '1辺 {0} cm の正四面体の\n高さと体積は？', f: [LF('1辺')], ex: [vals('tetra', [6]), vals('tetra', [3]), vals('tetra', ['2√{3}'])], preview: (v) => tetra.read(v).pic!() },
  read: (v) => tetraJob(rLen(v, 0, '1辺', { max: 100 })),
};
export const MORE: Part1[] = [alt, simp, moon, tetra];
