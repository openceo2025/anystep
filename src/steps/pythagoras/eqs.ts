/* 方程式を使う型：3辺から高さ（tri3）・長方形の折り返し（fold）・正方形の折り返し（foldp）・3辺が x の式（xeq）。
 * わからない長さを x とおいて、三平方の定理で方程式を立てる。
 * x² が両辺にあって消える方程式は、ここで短く解く（quad.ts は、x² が残る方程式に使う）。 */
import { Q, qadd, qdiv, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { foldP } from '../../figure/anglefig.ts';
import { triSSS, type P2 } from '../../figure/geom.ts';
import type { Scene } from '../../figure/scene.ts';
import { quiz, steps, why, type Builder, type Ng } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import { powMx, rootLen, sqOf, whyHyp, type Len } from '../../kit/pythag.ts';
import { Quad } from '../../kit/quad.ts';
import { chooseVal } from '../../kit/value.ts';
import { rOpt, rPoly, vals } from '../../kit/vals.ts';
import { coefMx, nMx, qnum, sMx } from '../../math/num.ts';
import { coefOf, pMxs, type Poly } from '../../math/poly.ts';
import { Fig, M, N, T, calcG, canTri, cm, near, num, rLen, ratOf, tri, type Job, type Part1 } from './base.ts';
import { LF, tripleNote } from './basic.ts';
import { tall, type Geo, type Look } from './fig.ts';

const G = '方程式を使う';
const sq = (q: Rat): Rat => qmul(q, q);

/* ---- tri3 ---- */
function tri3Job(ab: Len, bc: Len, ca: Len): Job {
  const v = { AB: ab, BC: bc, CA: ca } as const;
  const [c, a, b] = [N(ab), N(bc), N(ca)];
  if (!canTri(a, b, c)) throw new UserError('この3辺では、三角形ができません。いちばん長い辺を、残りの2辺の和より短くしてください');
  /* 底辺。ふつうは BC。A からの垂線の足が BC の外や頂点に来るときは、いちばん長い辺を底辺にする */
  const okBC = c * c < a * a + b * b - 1e-9 && b * b < a * a + c * c - 1e-9;
  let base: 'AB' | 'BC' | 'CA' = 'BC';
  if (!okBC || !v.BC.v.every((t) => t.n === 1)) base = c >= a && c >= b ? 'AB' : b >= a ? 'CA' : 'BC';
  const top = base === 'BC' ? 'A' : base === 'CA' ? 'B' : 'C';
  const [U, V] = base === 'BC' ? ['B', 'C'] : base === 'CA' ? ['A', 'C'] : ['A', 'B'];
  const get = (p: string, q: string): Len => (v as Record<string, Len>)[p + q] ?? (v as Record<string, Len>)[q + p];
  const [p, q, d] = [get(top, U), get(top, V), get(U, V)];
  if (!d.v.every((t) => t.n === 1)) throw new UserError(`底辺にする ${U}${V} は、√ の無い数にしてください（高さが複雑な √ になってしまいます）`);
  const D = d.v[0].c,
    [Pq, Qq] = [sqOf(p), sqOf(q)];
  const x = qdiv(qadd(qsub(Pq, Qq), sq(D)), qmul(Q(2), D));
  const [cc, pp, qq] = [N(d), N(p), N(q)];
  const tpt = triSSS(cc, qq, pp)[0];
  const pt: Record<string, P2> = { [top]: tpt, [U]: [0, 0], [V]: [cc, 0], H: [tpt[0], 0] };
  if (tpt[1] / cc < 0.12) throw new UserError('三角形がつぶれすぎていて、図が見にくくなります。3辺を、もう少し近い長さにしてください');
  const g: Geo = { P: pt, segs: ['AB', 'BC', 'CA'], names: 'ABC', h: 216 + tall(d.s), box: { y0: 50 + tall(d.s) } };
  const tu = [top + U, top + V] as const;
  const bs = (): Fig => new Fig(g, { labs: { [tu[0]]: p.s, [tu[1]]: q.s, [U + V]: { v: d.s, dim: 38 } }, alt: `AB が ${T(ab)}cm、BC が ${T(bc)}cm、CA が ${T(ca)}cm の三角形` });
  const UH = U + 'H',
    HV = 'H' + V,
    TH = top + 'H',
    dx = `${nMx(D)}-x`;
  const Dm = nMx(D);
  return {
    text: `3辺が${T(ab)}cm、${T(bc)}cm、${T(ca)}cmの三角形の高さと面積`,
    ask: { text: `$AB=${ab.s}'cm'$、$BC=${bc.s}'cm'$、$CA=${ca.s}'cm'$ の $△ABC$ がある。$${U}${V}$ を底辺としたときの高さと、面積を求めよう。` },
    start: '高さを求めてから、面積を求める',
    pic: () => bs().at({}),
    solve() {
      const f = bs(),
        o = steps();
      o.start([], { label: '問題の図', desc: '3辺はわかるが、高さがわからない', goal: '高さを求めてから、面積を求める', fig: f.at({}) });
      f.look = f.mix({ help: [TH], names: 'ABCH', angs: [{ a: top + 'H' + U, right: true }], labs: { [UH]: { v: 'x', pen: 'e' }, [HV]: { v: dx, pen: 'e' } } });
      o.add([say(`$${top}$ から $${U}${V}$ に垂線 $${TH}$ をひき、$${UH}=x$ とおく`), eq(HV, dx)], {
        label: '垂線をひいてxをおく',
        goal: '直角三角形を2つ作り、わからない長さを $x$ で表す',
        desc: `$${U}${V}=${Dm}$ なので、残りの $${HV}$ は $${dx}$ と表せる`,
        quiz: chooseVal(`$${UH}=x$ とおくと、$${HV}$ は？`, M(dx), [[M(`x-${Dm}`), `$${U}${V}$ 全体から、$x$ をひこう`], [M(`${Dm}+x`), `$${HV}$ は、$${U}${V}$ より短いよ`], [M('x'), `垂線が底辺を2等分するのは、二等辺三角形のときだけ`]].filter((z) => !(near(pp, qq) && z[0] === '$x$')) as Ng[]),
        why: why('Hは、真ん中ではないの？', `垂線が底辺を**2等分する**のは、左右の辺が等しい二等辺三角形だけ。${near(pp, qq) ? 'この三角形は二等辺なので、真ん中になる。計算でも、たしかめられる。' : `ここでは $${p.s}$ と $${q.s}$ でちがうので、$x$ とおく。`}`, [{ fig: f.at({ fills: [{ p: top + U + 'H', pen: 'a', fill: 0.22 }, { p: top + V + 'H', pen: 'c', fill: 0.22 }] }), note: near(pp, qq) ? '左右の直角三角形は合同' : '左右の直角三角形は、形も大きさもちがう' }]),
        fig: f.at({}),
        fresh: true,
      });
      const L1: Look = { fills: [{ p: top + U + 'H', pen: 'a', fill: 0.25 }], more: [{ s: TH, pen: 'e', w: 3 }] },
        L2: Look = { fills: [{ p: top + V + 'H', pen: 'c', fill: 0.25 }], more: [{ s: TH, pen: 'e', w: 3 }] };
      const both: Look = { fills: [...L1.fills!, ...L2.fills!], more: L1.more };
      o.add([eq(`${TH}^2`, `#a{${powMx(p.s)}-x^2}`), eq(`${TH}^2`, `#c{${powMx(q.s)}-(${dx})^2}`)], {
        label: `${TH}の2乗を2通りに表す`,
        goal: `左右の直角三角形で、三平方の定理を使う`,
        desc: `#a{左の三角形}と#c{右の三角形}は、高さ $${TH}$ が**共通**`,
        quiz: quiz('2つの直角三角形に共通な辺は？', `$${TH}$`, [[`$${UH}$`, `$${UH}$ は、片方の三角形だけの辺だよ`], [`$${tu[1]}$`, '2つの三角形の境目にある辺をさがそう']]),
        why: why('なぜ、2通りに表すの？', `$x$ と $${TH}$ の2つがわからないので、式が1つでは決まらない。共通な $${TH}^2$ を2通りに書くと、$x$ だけの方程式になる。`, [{ play: [f.at(L1), f.at(L2)], note: 'どちらの三角形でも、赤い高さは同じ長さ' }]),
        fig: f.at(both),
        fresh: true,
      });
      const [p2, q2, d2, dd] = [nMx(Pq), nMx(Qq), nMx(sq(D)), nMx(qmul(Q(2), D))];
      const xm = nMx(x);
      const rest = qsub(Qq, sq(D));
      o.group({ label: '方程式を解く', goal: '2つの式を等しいとおいて、$x$ を求める', desc: `$x=${xm}$`, quiz: chooseVal('$x$ の値は、どれ？', M(`x=${xm}`), [[M(`x=${nMx(qdiv(D, Q(2)))}`), '垂線が底辺を2等分するのは、二等辺三角形のときだけだよ'], [M(`x=${nMx(qsub(D, x))}`), `それは $${HV}$ の長さだよ`], [M(`x=${nMx(qmul(x, Q(2)))}`), '展開したときの、真ん中の項をたしかめよう']]) });
      o.step(eq(`${p2}-x^2`, `${q2}-(${dx})^2`), { label: '等しいとおく', desc: '2乗できる数は、計算しておく', fresh: true });
      o.step(eq(`${p2}-x^2`, `${q2}-(${d2}-${dd}x+x^2)`), { label: '2乗を展開する', desc: `$(${dx})^2=${d2}-${dd}x+x^2$。前に − があるので、かっこは残しておく`, why: why('真ん中の項は、どこから？', `$(a-b)^2=a^2-2ab+b^2$。$2×${Dm}×x$ をわすれないこと。`, [{ lines: eq(`(${dx})^2`, `${d2}-${dd}x+x^2`), note: `$${d2}-x^2$ や $${d2}+x^2$ では、ない` }]) });
      o.step(eq(`${p2}-x^2`, `${q2}-${d2}+${dd}x-x^2`), { label: 'かっこをはずす', desc: '前が − なので、かっこの中の符号がぜんぶ変わる' });
      o.step(eq(p2, `${rest.n ? nMx(rest) : ''}${rest.n ? '+' : ''}${dd}x`), { label: '両辺からx²を消す', desc: `両辺に $x^2$ をたすと、$-x^2$ が消える。$${q2}-${d2}=${nMx(rest)}$` });
      if (rest.n) o.step(eq(`${dd}x`, `${p2}${sMx(qneg(rest))}=${nMx(qsub(Pq, rest))}`), { label: '移項する', desc: `$${nMx(rest)}$ を左辺へ移し、左右を入れかえる` });
      else o.step(eq(`${dd}x`, p2), { label: '左右を入れかえる', desc: '$x$ の項を左辺に書く' });
      o.step(eq('x', xm), { label: '係数でわる', desc: `両辺を $${dd}$ でわる`, fig: f.set({ labs: { [UH]: { v: xm, pen: 'e' }, [HV]: null } }) });
      const h = tri(o, f, { legs: [UH, TH], hyp: tu[0], v: { [UH]: num(x), [tu[0]]: p }, label: '高さを求める', goal: `直角三角形 $${top}${UH}$ で、高さ $${TH}$ を求める`, quiz: false });
      const S = calcG(o, `[1/2]×${d.s}×${h.s}`, { label: '面積を求める', goal: '底辺×高さ÷2 で、面積を求める', first: `底辺は $${U}${V}=${d.s}$、高さは $${TH}=${h.s}$`, q: '$△ABC$ の面積は、どれ？', ng: [[`[1/2]×${xm}×${h.s}`, 'それは、片方の直角三角形の面積だよ'], [`${d.s}×${h.s}`, '三角形なので、半分にしよう'], [`[1/2]×${d.s}×${p.s}`, '高さは、ななめの辺ではないよ']], fig: f.set({ fills: [{ p: 'ABC', pen: 'b', fill: 0.2 }] }) });
      const oh = qsub(D, x);
      return o.done({ answer: `高さ $${h.s}'cm'$、面積 $${S.s}'cm'^2$`, check: `反対がわの三角形でもたしかめる。$${HV}=${Dm}-${xm}=${nMx(oh)}$ で、$${powMx(h.s)}+${powMx(nMx(oh))}=${nMx(sqOf(h))}+${nMx(sq(oh))}=${nMx(Qq)}$。$${tu[1]}^2$ と同じになる。`, doneGoal: '高さと面積がわかった！' });
    },
  };
}
const tri3: Part1 = {
  kind: { k: 'tri3', name: '3辺から高さと面積', group: G, sub: '高さの2乗を2通りに表す', form: 'AB＝{0} cm、BC＝{1} cm、\nCA＝{2} cm の三角形の\n高さと面積は？', f: [LF('AB'), LF('BC'), LF('CA')], ex: [vals('tri3', [13, 14, 15]), vals('tri3', [7, 9, 8]), vals('tri3', [10, 21, 17])], preview: (v) => tri3.read(v).pic!() },
  read: (v) => tri3Job(rLen(v, 0, 'AB', { max: 300 }), rLen(v, 1, 'BC', { max: 300 }), rLen(v, 2, 'CA', { max: 300 })),
};

/* ---- 折り返しに共通の方程式 x² = (d−x)² + k² ---- */
function foldEq(b: Builder, d: Rat, k: Rat, o: { sides: string; ask: string }): Rat {
  const [D, K] = [sq(d), sq(k)];
  const x = qdiv(qadd(D, K), qmul(Q(2), d));
  const [ds, ks, D2, K2, dd, sm, xm] = [nMx(d), powMx(nMx(k)), nMx(D), nMx(K), nMx(qmul(Q(2), d)), nMx(qadd(D, K)), nMx(x)];
  b.group({ label: '方程式を立てて解く', goal: `直角三角形で、三平方の定理を使う`, desc: `$x=${xm}$`, quiz: chooseVal(`${o.ask}を、三平方の定理で表すと？`, M(`x^2=(${ds}-x)^2+${ks}`), [[M(`(${ds}-x)^2=x^2+${ks}`), '斜辺は、直角の向かいの辺。どれが $x$ かな'], [M(`x=(${ds}-x)+${nMx(k)}`), 'それぞれの長さを、2乗してからたそう'], [M(`x^2=(${ds}-x)^2-${ks}`), '斜辺の2乗は、残りの2辺の2乗の**和**だよ']]) });
  b.step(eq('#b{x^2}', `#a{(${ds}-x)^2}+#c{${ks}}`), { label: '式を立てる', desc: o.sides, fresh: true });
  b.step(eq('x^2', `${D2}-${dd}x+x^2+${K2}`), { label: '展開する', desc: `$(${ds}-x)^2=${D2}-${dd}x+x^2$`, why: why('展開で、よくあるまちがい', `$(${ds}-x)^2$ は $${D2}-x^2$ ではない。$2×${ds}×x$ の項が出てくる。`, [{ lines: eq(`(${ds}-x)(${ds}-x)`, `${D2}-${ds}x-${ds}x+x^2`), note: `まとめると $${D2}-${dd}x+x^2$` }]) });
  b.step(eq('0', `${sm}-${dd}x`), { label: '両辺からx²をひく', desc: `$x^2$ が消えて、一次方程式になる。$${D2}+${K2}=${sm}$` });
  b.step(eq(`${dd}x`, sm), { label: '移項する', desc: `$-${dd}x$ を左辺へ移すと、$+${dd}x$ になる` });
  b.step(eq('x', xm), { label: '係数でわる', desc: `両辺を $${dd}$ でわる` });
  return x;
}

/** 折る動き。moving は折って動く点（折った後の名前 → もとの場所） */
function foldMove(g: Geo, look: Look, mv: Record<string, P2>, p: P2, q: P2): (t: number) => Scene {
  return (t) => new Fig({ ...g, P: { ...g.P, ...Object.fromEntries(Object.entries(mv).map(([n, a]) => [n, foldP(a, p, q, t)])) } }, look).at({});
}

/* ---- fold：長方形の折り返し ---- */
function foldDia(ab: Len, bc: Len): Job {
  const [a0, b0] = [ratOf(ab, 'たて'), ratOf(bc, 'よこ')];
  if (near(N(ab), N(bc))) throw new UserError('正方形を対角線で折ると、ぴったり重なります。たてとよこを、ちがう長さにしてください');
  const [a, b] = qnum(a0) < qnum(b0) ? [a0, b0] : [b0, a0];
  const [h, w] = [qnum(a), qnum(b)];
  if (w / h > 4) throw new UserError('長方形が細長すぎて、図が見にくくなります。たてとよこを、もう少し近い長さにしてください');
  const P: Record<string, P2> = { A: [0, h], B: [0, 0], C: [w, 0], D: [w, h] };
  P.C2 = foldP(P.C, P.B, P.D, 1);
  const x = qdiv(qadd(sq(a), sq(b)), qmul(Q(2), b));
  P.E = [w - qnum(x), h];
  const [as, bs] = [nMx(a), nMx(b)];
  const g: Geo = { P, segs: ['AB', 'BC', 'CD', 'DA'], names: 'ABCD', as: { C2: 'C′' }, h: 236, box: { x0: 40, x1: 303, y0: 32, y1: 22 } };
  const base = (): Fig => new Fig(g, { labs: { AB: as, BC: bs }, more: [{ s: 'BD', pen: 'b', dash: true }], alt: `たて ${T(num(a))}cm、よこ ${T(num(b))}cm の長方形 ABCD と、折り目の対角線 BD` });
  const swap = qnum(a0) > qnum(b0);
  return {
    text: `たて${T(ab)}cm、よこ${T(bc)}cmの長方形を対角線で折った重なり`,
    ask: { text: `$AB=${as}'cm'$、$BC=${bs}'cm'$ の長方形 $ABCD$ を、対角線 $BD$ で折り返す。$BC′$ と $AD$ の交点を $E$ とするとき、重なった $△EBD$ の面積を求めよう。${swap ? '（図は、長いほうをよこにかいている）' : ''}` },
    start: '重なった部分の面積を求める',
    pic: () => base().at({}),
    solve() {
      const f = base(),
        o = steps();
      o.start([], { label: '折る前の図', desc: '#b{だいだいの点線}が、折り目', goal: '重なった部分の面積を求める', fig: f.at({}) });
      const after: Look = { ...f.look, more: [{ s: 'BD', pen: 'b', w: 2.6 }, { s: 'BC', dash: true, o: 0.4, w: 1.8 }, { s: 'CD', dash: true, o: 0.4, w: 1.8 }, { s: 'BC2' }, { s: 'C2D' }], names: 'ABCDC2E' };
      const moving: Look = { ...after, names: 'ABCDC2', fills: [{ p: 'BC2D', pen: 'c', fill: 0.25 }] };
      const mv = foldMove(g, moving, { C2: P.C }, P.B, P.D);
      f.look = after;
      const wy = { p: 'EBD', pen: 'b' as const, fill: 0.25 };
      o.add(say('$△BC′D$ は、$△BCD$ を折り返したもの'), { label: '折り返す', goal: '折り返した図をかく', desc: '折っても、長さと角の大きさは変わらない。$BC′=BC$、$C′D=CD$', fig: f.at({ fills: [{ p: 'BC2D', pen: 'c', fill: 0.25 }] }), tween: mv, ms: 1800, why: why('折ると、何が等しくなる？', '折り返す前と後の図形は**合同**。重なるはずの辺と角に、同じ印をつけよう。', [{ play: [0, 0.35, 0.7, 1].map((t) => mv(t)), note: '$C$ が、折り目の反対がわの $C′$ に移る' }]) });
      f.look = f.mix({ labs: {} });
      o.add(eq('EB', 'ED'), {
        label: '等しい辺を見つける', goal: '$△EBD$ が、どんな三角形かを調べる', desc: '底角が等しいので、$△EBD$ は二等辺三角形',
        quiz: quiz('$EB$ と長さが等しい辺は？', '$ED$', [['$AE$', '$∠EBD$ と等しい角をさがそう'], ['$AB$', '$∠EBD$ と等しい角をさがそう']]),
        why: why('なぜ、二等辺三角形になるの？', '折り返した角なので $∠EBD=∠CBD$。$AD//BC$ の錯角なので $∠CBD=∠EDB$。だから $∠EBD=∠EDB$。', [{ fig: f.at({ angs: [{ a: 'EBD', pen: 'e', n: 1 }, { a: 'CBD', pen: 'e', n: 1 }, { a: 'EDB', pen: 'e', n: 1 }], fills: [wy], names: 'ABCDE' }), note: '赤い印の3つの角が、どれも等しい' }]),
        fig: f.set({ tick: { EB: 1, ED: 1 }, fills: [wy], more: ['EB', 'ED', 'AE'] }), fresh: true,
      });
      f.look = f.mix({ labs: { ED: { v: 'x', pen: 'e' }, EB: { v: 'x', pen: 'e' }, AE: { v: `${bs}-x`, pen: 'a' } }, tick: { EB: 0, ED: 0 } });
      o.add([say('$ED=x$ とおく'), eq('EB', 'x'), eq('AE', `${bs}-x`)], {
        label: 'xを図に書きこむ', goal: 'わからない長さを、$x$ で表す', desc: `$AD=${bs}$ なので、残りの $AE$ は $${bs}-x$`,
        quiz: chooseVal('$AE$ は、どう表せる？', M(`${bs}-x`), [[M('x'), '$AE$ と $ED$ は、等しいとはかぎらないよ'], [M(`${as}-x`), '$AD$ は、長方形のよこの長さだよ'], [M(`x-${bs}`), '全体から、$x$ をひこう']]),
        why: why('なぜ、図に書きこむの？', '等しい長さを書きこむと、$△ABE$ の3辺が $x$ で表せる。三平方の定理が使える形になる。', [{ fig: f.at({ fills: [{ p: 'ABE', pen: 'a' }] }), note: '$∠A=90°$ の直角三角形' }]),
        fig: f.at({}), fresh: true,
      });
      f.look = { ...f.mix({ angs: [{ a: 'BAE', right: true }] }), fills: [] };
      o.add([], { label: '直角三角形に注目する', goal: '方程式を立てる三角形を決める', desc: '長方形の角 $∠A=90°$。直角三角形 $ABE$ を使う', quiz: quiz('方程式を立てる直角三角形は？', '$△ABE$', [['$△EBD$', 'この三角形に、直角はないよ'], ['$△ABD$', '$x$ が、辺に入っていないよ']]), fig: f.at({ tri: ['AE', 'AB', 'EB'], labs: { AB: as, AE: `${bs}-x`, EB: 'x' }, dim: true }) });
      foldEq(o, b, a, { sides: `斜辺は $EB=x$、残りの2辺は $AE=${bs}-x$ と $AB=${as}$`, ask: '$△ABE$ の3辺の関係' });
      const xm = nMx(x);
      f.look = f.mix({ labs: { ED: xm, EB: xm, AE: nMx(qsub(b, x)) }, fills: [wy] });
      const S = calcG(o, `[1/2]×${xm}×${as}`, { label: '面積を求める', goal: '重なった $△EBD$ の面積を求める', first: `$ED$ を底辺と見ると、高さは $AB=${as}$`, q: '$△EBD$ の面積は、どれ？', ng: [[`[1/2]×${bs}×${as}`, 'それは $△ABD$ の面積。底辺は $ED$ だよ'], [`${xm}×${as}`, '三角形なので、半分にしよう'], [`[1/2]×${xm}×${xm}`, '$ED$ と $EB$ は、垂直ではないよ']], fig: f.at({ more: [{ s: 'ED', pen: 'a', w: 3.4 }, { s: 'AB', pen: 'c', w: 3.4 }] }), why: why('高さは、どこ？', '底辺 $ED$ をのばした直線 $AD$ に、$B$ から垂直にひいた線が $BA$。三角形の外にある高さ。', [{ fig: f.at({ more: [{ s: 'ED', pen: 'a', w: 3.4 }, { s: 'AB', pen: 'c', w: 3.4 }] }), note: '青が底辺、緑が高さ' }]) });
      const ae = qsub(b, x);
      return o.done({ answer: `$${S.s}'cm'^2$`, check: `$AE=${nMx(ae)}$ なので、$${powMx(nMx(ae))}+${powMx(as)}=${nMx(qadd(sq(ae), sq(a)))}$。$EB^2=${powMx(xm)}=${nMx(sq(x))}$ と同じになる。`, doneGoal: '重なった面積がわかった！' });
    },
  };
}
function foldAe(ab: Len, bc: Len): Job {
  const [a, b] = [ratOf(ab, 'たて'), ratOf(bc, 'よこ')];
  if (qnum(b) <= qnum(a)) throw new UserError('頂点 D が辺 BC の上に重なるには、よこが、たてより長いことが必要です。よこを長くしてください');
  const bf = rootLen(qsub(sq(b), sq(a)));
  if (!bf.v.every((t) => t.n === 1)) throw new UserError(`この大きさだと、BF が ${T(bf)} となり、答えが複雑な √ の式になります。たて 8・よこ 10 や、たて 12・よこ 13 のような組にしてください`);
  const [h, w] = [qnum(a), qnum(b)];
  const B = bf.v[0].c,
    fc = qsub(b, B),
    x = qdiv(qadd(sq(a), sq(fc)), qmul(Q(2), a));
  if (qnum(fc) / w < 0.05) throw new UserError('点 F が C に近すぎて、図が見にくくなります。よこを、もう少し長くしてください');
  const P: Record<string, P2> = { A: [0, h], B: [0, 0], C: [w, 0], D: [w, h], F: [qnum(B), 0], E: [w, h - qnum(x)] };
  const [as, bs, xm, fs] = [nMx(a), nMx(b), nMx(x), nMx(fc)];
  const g: Geo = { P, segs: ['AB', 'BC', 'CD', 'DA'], names: 'ABCDE', h: 250, box: { x0: 44, x1: 299, y0: 34, y1: 24 } };
  const base = (): Fig => new Fig(g, { labs: { AB: as, DA: bs }, more: [{ s: 'AE', pen: 'b', dash: true }], alt: `たて ${T(ab)}cm、よこ ${T(bc)}cm の長方形 ABCD と、頂点 A を通る折り目 AE` });
  return {
    text: `たて${T(ab)}cm、よこ${T(bc)}cmの長方形を、DがBC上にくるように折る`,
    ask: { text: `$AB=${as}'cm'$、$AD=${bs}'cm'$ の長方形 $ABCD$ を、$AE$ を折り目として折り返すと、頂点 $D$ が辺 $BC$ の上の点 $F$ に重なった。$DE$ の長さを求めよう。` },
    start: '$DE$ の長さを求める',
    pic: () => base().at({}),
    solve() {
      const f = base(),
        o = steps();
      o.start([], { label: '折る前の図', desc: '#b{だいだいの点線} $AE$ が、折り目', goal: '$DE$ の長さを求める', fig: f.at({}) });
      const after: Look = { ...f.look, more: [{ s: 'AE', pen: 'b', w: 2.6 }, { s: 'DA', dash: true, o: 0.4, w: 1.8 }, { s: 'DE', dash: true, o: 0.4, w: 1.8 }, { s: 'AF' }, { s: 'EF' }, 'BF', 'FC', 'EC'], names: 'ABCDEF' };
      const mv = foldMove(g, { ...after, more: after.more!.filter((s) => s !== 'BF' && s !== 'FC'), fills: [{ p: 'AFE', pen: 'c', fill: 0.25 }] }, { F: P.D }, P.A, P.E);
      f.look = after;
      f.look = f.mix({ angs: [{ a: 'ABF', right: true }] });
      o.add([eq('AF', `AD=${bs}`), eq('EF', 'DE')], {
        label: '折って等しい長さ', goal: '折り返した図に、等しい長さを書きこむ', desc: '折り返す前と後の三角形は合同',
        quiz: quiz('$AF$ と等しい辺は？', '$AD$', [['$AB$', '$F$ は、どの頂点が移った点かな'], ['$AE$', 'それは折り目。$F$ は、どの頂点が移った点かな']]),
        why: why('折ると、何が等しくなる？', '折る前の $△ADE$ と、折った後の $△AFE$ は**合同**。対応する辺は等しい。', [{ play: [0, 0.35, 0.7, 1].map((t) => mv(t)), note: '$D$ が、辺 $BC$ の上の $F$ に移る' }], '折った辺が等しいことを、図に書きこむのをわすれない。'),
        fig: f.set({ labs: { AF: bs }, fills: [{ p: 'AFE', pen: 'c', fill: 0.22 }], tick: { DE: 2, EF: 2 } }), tween: mv, ms: 1800, fresh: true,
      });
      f.look = { ...f.look, fills: [] };
      tri(o, f, { legs: ['AB', 'BF'], hyp: 'AF', v: { AB: num(a), AF: num(b) }, label: '三平方の定理でBF', goal: '直角三角形 $ABF$ で、$BF$ を求める' });
      o.add(eq('FC', `${bs}-${nMx(B)}=${fs}`), { label: 'FCを求める', goal: '直角三角形 $ECF$ の辺をそろえる', desc: `$BC=${bs}$ から $BF$ をひく`, fig: f.set({ labs: { FC: fs }, angs: [{ a: 'ECF', right: true }] }), fresh: true });
      f.look = f.mix({ labs: { DE: { v: 'x', pen: 'e' }, EF: { v: 'x', pen: 'e' }, EC: { v: `${as}-x`, pen: 'a' }, AB: null }, tick: { DE: 0, EF: 0 } });
      o.add([say('$DE=x$ とおく'), eq('EF', 'x'), eq('EC', `${as}-x`)], {
        label: 'xを図に書きこむ', goal: '$△ECF$ の3辺を、$x$ で表す', desc: `$DC=${as}$ なので、残りの $EC$ は $${as}-x$`,
        quiz: chooseVal('$EC$ は、どう表せる？', M(`${as}-x`), [[M('x'), '$x$ と等しいのは、折り返した辺 $EF$ だよ'], [M(`${bs}-x`), '$DC$ は、長方形のたての長さだよ'], [M(`x-${as}`), '全体から、$x$ をひこう']]),
        fig: f.at({ tri: ['EC', 'FC', 'EF'], dim: true }), fresh: true,
      });
      foldEq(o, a, fc, { sides: `斜辺は $EF=x$、残りの2辺は $EC=${as}-x$ と $FC=${fs}$`, ask: '$△ECF$ の3辺の関係' });
      o.add(eq('DE', xm), { label: '図にもどす', goal: '求めた長さを、図でたしかめる', desc: `$EC=${as}-${xm}=${nMx(qsub(a, x))}$`, fig: f.set({ labs: { DE: { v: xm, hot: true, pen: 'e' }, EF: xm, EC: nMx(qsub(a, x)) } }), fresh: true });
      const ec = qsub(a, x);
      const nt = tripleNote(num(ec), num(fc), num(x));
      return o.done({ answer: `$DE=${xm}'cm'$`, check: `$${powMx(nMx(ec))}+${powMx(fs)}=${nMx(qadd(sq(ec), sq(fc)))}$、$${powMx(xm)}=${nMx(sq(x))}$。3辺が三平方の定理に合っている。${nt ? `\n${nt}。` : ''}`, doneGoal: '折った所の長さがわかった！' });
    },
  };
}

const fold: Part1 = {
  kind: { k: 'fold', name: '長方形の折り返し', group: G, sub: '重なった面積・折った所の長さ', form: 'たて {0} cm、よこ {1} cm\nの長方形を、{a}', f: [LF('たて'), LF('よこ')].map((x) => ({ ...x, keys: ['frac' as const] })), o: [{ name: '折り方', items: [{ v: 'dia', t: '対角線で折る（重なりの面積）' }, { v: 'ae', t: '頂点DがBC上にくるように折る' }] }], ex: [vals('fold', [4, 8], ['dia']), vals('fold', [8, 10], ['ae']), vals('fold', [6, 8], ['dia'])], preview: (v) => fold.read(v).pic!() },
  read: (v) => (rOpt(v, 0, ['dia', 'ae']) === 'dia' ? foldDia : foldAe)(rLen(v, 0, 'たて', { max: 200 }), rLen(v, 1, 'よこ', { max: 200 })),
};

/* ---- foldp：正方形を、A が BC 上に重なるように折る ---- */
function foldpJob(s0: Len, bf: Len): Job {
  const [s, k] = [ratOf(s0, '1辺'), ratOf(bf, 'BF')];
  const [S, K] = [qnum(s), qnum(k)];
  if (K >= S) throw new UserError('点 F は辺 BC の上にあるので、BF は、正方形の1辺より短くしてください');
  if (K / S > 0.78) throw new UserError('点 F が C に近すぎて、図が見にくくなります。BF を、もう少し短くしてください');
  if (K / S < 0.15) throw new UserError('点 F が B に近すぎて、図が見にくくなります。BF を、もう少し長くしてください');
  const x = qdiv(qadd(sq(s), sq(k)), qmul(Q(2), s));
  const X = qnum(x);
  const P: Record<string, P2> = { A: [0, S], B: [0, 0], C: [S, 0], D: [S, S], F: [K, 0], P: [0, S - X], Q: [S, S - X + K] };
  P.D2 = foldP(P.D, P.P, P.Q, 1);
  const [ss, ks, xm] = [nMx(s), nMx(k), nMx(x)];
  const g: Geo = { P, segs: ['AB', 'BC', 'CD', 'DA'], names: 'ABCDPQ', as: { D2: 'D′' }, h: 262, box: { x0: 40, x1: 303, y0: 34, y1: 24 } };
  const base = (): Fig => new Fig(g, { labs: { DA: ss, BF: ks }, more: [{ s: 'PQ', pen: 'b', dash: true }, 'BF', 'FC'], names: 'ABCDPQF', alt: `1辺 ${T(s0)}cm の正方形 ABCD。辺 BC の上に BF が ${T(bf)}cm の点 F があり、折り目 PQ で折ると A が F に重なる` });
  return {
    text: `1辺${T(s0)}cmの正方形を、AがBC上のF（BF＝${T(bf)}cm）に重なるように折る`,
    ask: { text: `1辺 ${cm(ss)} の正方形 $ABCD$ がある。辺 $BC$ の上に $BF=${ks}'cm'$ の点 $F$ をとり、頂点 $A$ が $F$ に重なるように折った。折り目を $PQ$ とするとき、$AP$ の長さを求めよう。` },
    start: '$AP$ の長さを求める',
    pic: () => base().at({}),
    solve() {
      const f = base(),
        o = steps();
      o.start([], { label: '折る前の図', desc: '#b{だいだいの点線} $PQ$ が、折り目。$A$ が $F$ に移る', goal: '$AP$ の長さを求める', fig: f.at({}) });
      const after: Look = { ...f.look, more: [{ s: 'PQ', pen: 'b', w: 2.6, dash: false }, 'BF', 'FC', { s: 'AP', dash: true, o: 0.5, w: 1.8 }, { s: 'DA', dash: true, o: 0.4, w: 1.8 }, { s: 'DQ', dash: true, o: 0.4, w: 1.8 }, 'PB', 'QC', { s: 'PF' }, { s: 'FD2' }, { s: 'D2Q' }], names: 'ABCDPQFD2' };
      /* 動く間は、折る角を F とは別の点 A2 にする（F は、辺 BC の上で動かない） */
      const g2: Geo = { ...g, P: { ...P, A2: P.F } };
      const mv = foldMove(g2, { ...after, more: after.more!.map((x) => (typeof x === 'string' ? x : { ...x, s: x.s.replace(/^PF$/, 'PA2').replace(/^FD2$/, 'A2D2') })), fills: [{ p: 'PA2D2Q', pen: 'c', fill: 0.22 }], names: 'ABCDPQF' }, { A2: P.A, D2: P.D }, P.P, P.Q);
      f.look = { ...after, more: [...after.more!, { s: 'AB', o: 0.01 }] };
      f.look.angs = [{ a: 'PBF', right: true }];
      o.add(eq('PF', 'AP'), {
        label: '折り返す', goal: '折り返した図に、等しい長さを書きこむ', desc: '$AP$ が $FP$ に重なるので、長さは等しい',
        quiz: quiz('$AP$ と長さが等しいのは？', '$PF$', [['$PB$', '折って重なるのは、どの線かな'], ['$BF$', '折って重なるのは、どの線かな']]),
        why: why('なぜ、等しいと言えるの？', '折り返しは、紙をのばしたり縮めたりしない。$A$ が $F$ に移るので、$PA$ がそのまま $PF$ になる。', [{ play: [0, 0.35, 0.7, 1].map((t) => mv(t)), note: '台形 $APQD$ が、折り目の反対がわへ移る' }], '折った辺が等しいことを使わないと、方程式が立てられない。'),
        fig: f.set({ fills: [{ p: 'PFD2Q', pen: 'c', fill: 0.18 }], tick: { AP: 1, PF: 1 } }), tween: mv, ms: 1800, fresh: true,
      });
      f.look = f.mix({ labs: { AP: { v: 'x', pen: 'e' }, PF: { v: 'x', pen: 'e' }, PB: { v: `${ss}-x`, pen: 'a' } }, tick: { AP: 0, PF: 0 } });
      o.add([say('$AP=x$ とおく'), eq('PF', 'x'), eq('PB', `${ss}-x`)], {
        label: 'xを図に書きこむ', goal: '$△PBF$ の3辺を、$x$ で表す', desc: `$AB=${ss}$ なので、残りの $PB$ は $${ss}-x$`,
        quiz: chooseVal('$PB$ は、どう表せる？', M(`${ss}-x`), [[M('x'), '$x$ と等しいのは、折り返した $PF$ だよ'], [M(`${ks}-x`), '$PB$ は、辺 $AB$ の一部だよ'], [M(`x-${ss}`), '全体から、$x$ をひこう']]),
        why: why('なぜ、APをxとおくの？', '$AP$ を $x$ とおくと、折って等しい $PF$ も、残りの $PB$ も、$x$ で表せる。', [{ fig: f.at({ tri: ['PB', 'BF', 'PF'], dim: true }), note: '3辺がそろったので、三平方の定理が使える' }]),
        fig: f.at({ tri: ['PB', 'BF', 'PF'], dim: true }), fresh: true,
      });
      foldEq(o, s, k, { sides: `斜辺は $PF=x$、残りの2辺は $PB=${ss}-x$ と $BF=${ks}$`, ask: '$△PBF$ の3辺の関係' });
      const pb = qsub(s, x);
      o.add(eq('AP', xm), { label: '図にもどす', goal: '求めた長さを、図でたしかめる', desc: `$PB=${ss}-${xm}=${nMx(pb)}$`, fig: f.set({ labs: { AP: { v: xm, hot: true, pen: 'e' }, PF: xm, PB: nMx(pb) } }), fresh: true });
      const nt = tripleNote(num(pb), num(k), num(x));
      return o.done({ answer: `$AP=${xm}'cm'$`, check: `$${powMx(nMx(pb))}+${powMx(ks)}=${nMx(qadd(sq(pb), sq(k)))}$、$${powMx(xm)}=${nMx(sq(x))}$。3辺が三平方の定理に合っている。${nt ? `\n${nt}。` : ''}`, doneGoal: '折った所の長さがわかった！' });
    },
  };
}
const foldp: Part1 = {
  kind: { k: 'foldp', name: '正方形の折り返し', group: G, sub: '頂点を辺の上の点に重ねる', form: '1辺 {0} cm の正方形 ABCD を、\nA が BC 上の F（BF＝{1} cm）\nに重なるように折るとき、AP は？', f: [LF('1辺'), LF('BF')].map((x) => ({ ...x, keys: ['frac' as const] })), ex: [vals('foldp', [8, 4]), vals('foldp', [9, 3]), vals('foldp', [6, 3])], preview: (v) => foldp.read(v).pic!() },
  read: (v) => foldpJob(rLen(v, 0, '1辺', { max: 200 }), rLen(v, 1, 'BF', { max: 200 })),
};

/* ---- xeq：3辺が x の式 ---- */
interface Lin {
  p: Poly;
  s: string;
  a: Rat;
  c: Rat;
}
const par = (l: Lin): string => (l.p.length > 1 ? `(${l.s})^2` : l.a.n === l.a.d ? 'x^2' : l.a.n ? `(${l.s})^2` : `${l.s}^2`);
function xeqJob(L: Lin[], third = false): Job {
  if (L.every((l) => !l.a.n)) throw new UserError('x が入っていません。x や x+1 のような、x の式を入れてください');
  const dom = (h: Lin): boolean => L.every((l) => l === h || (qnum(h.a) >= qnum(l.a) - 1e-12 && qnum(h.c) >= qnum(l.c) - 1e-12 && (qnum(h.a) > qnum(l.a) || qnum(h.c) > qnum(l.c))));
  const same = L.every((l) => near(qnum(l.a), qnum(L[0].a)));
  const h = third ? L[2] : L.find(dom);
  if (!h) throw new UserError(same ? '斜辺は、ほかの2辺より長くなければいけません。いちばん長い辺が1つに決まる式にしてください' : 'x の値によって、いちばん長い辺が変わってしまいます。斜辺がわかっているときは、斜辺を3つめに書いて「3つめの辺」をえらんでください');
  const [m, n] = L.filter((l) => l !== h);
  const lhs = `${par(m)}+${par(n)}`,
    rhs = par(h);
  const q0 = new Quad(lhs, rhs).roots;
  const val = (l: Lin, t: number): number => qnum(l.a) * t + qnum(l.c);
  const good = q0.nums.filter((t) => L.every((l) => val(l, t) > 1e-9));
  if (!good.length) throw new UserError('この3つの式では、直角三角形になる x がありません。x、x+1、x+2 のように、数を変えてみてください');
  if (q0.n !== 1) throw new UserError('この3つの式では、x が √ をふくむ複雑な数になります。x、x+7、x+8 のように、数を変えてみてください');
  const xs = good.map((t) => q0.xs[q0.nums.indexOf(t)]);
  const rx = good.map((t) => (near(t, Math.round(t)) ? Q(Math.round(t)) : ratFrom(q0, q0.nums.indexOf(t))));
  const at = (l: Lin, t: Rat): Rat => qadd(qmul(l.a, t), l.c);
  const [mv, nv] = [m, n].map((l) => qnum(at(l, rx[0])));
  /* 図：BC が m、CA が n、AB が h（C が直角） */
  const k = Math.min(1.3, Math.max(0.42, nv / mv));
  const g: Geo = { P: { A: [0, k], B: [1, 0], C: [0, 0] }, segs: ['AB', 'BC', 'CA'], names: '-', h: 200, box: { x0: 80, x1: 263, y0: 38, y1: 24 } };
  const base = (col = false): Fig => new Fig(g, { labs: { BC: m.s, CA: n.s, AB: h.s }, ...(col ? { tri: ['BC', 'CA', 'AB'] as const } : {}), angs: [{ a: 'ACB', right: true }], alt: `3辺が ${T(m.s)}、${T(n.s)}、${T(h.s)} の直角三角形` });
  const list = L.map((l) => `$${l.s}$`).join('、');
  /* 単位の前では、2つの項の式にかっこをつける */
  const br = (l: Lin): string => (l.a.n && l.c.n ? `(${l.s})` : l.s);
  return {
    text: `3辺が${L.map((l) => T(l.s)).join('、')}の直角三角形`,
    ask: { text: third ? `斜辺が $${br(h)}'cm'$、残りの2辺が $${br(m)}'cm'$ と $${br(n)}'cm'$ の直角三角形がある。$x$ の値と、3辺の長さを求めよう。` : `3辺の長さが ${list}（単位は $'cm'$）の直角三角形がある。$x$ の値と、3辺の長さを求めよう。` },
    start: '直角三角形になる $x$ を求める',
    pic: () => new Fig(g, { labs: { BC: m.s, CA: n.s, AB: h.s }, ...(third ? { angs: [{ a: 'ACB', right: true }] } : {}), alt: `3辺が ${T(m.s)}、${T(n.s)}、${T(h.s)} の三角形` }).at({}),
    solve() {
      const o = steps();
      o.start(ctr(L.map((l) => l.s).join('"、 "')), { label: '3つの辺', desc: third ? `斜辺は $${h.s}$ と、問題に書いてある` : 'どの辺が斜辺かは、まだ決めていない', goal: '直角三角形になる $x$ を求める', fig: new Fig(g, { labs: {}, ...(third ? { angs: [{ a: 'ACB', right: true }] } : {}), alt: '直角三角形。どの辺が、どの式かは、まだわからない' }).at({}) });
      if (third) o.add(say(`直角の向かいが、#b{斜辺}の $${h.s}$`), {
        label: '図に書きこむ', goal: '3辺の長さを、図の中に書きこむ', desc: `直角をはさむ2辺は、$${m.s}$ と $${n.s}$`,
        quiz: quiz('斜辺は、図のどこにある？', '直角の向かい', [['直角をはさむ、たての辺', '斜辺は、いちばん長い辺だよ'], ['直角をはさむ、よこの辺', '斜辺は、いちばん長い辺だよ']]),
        why: whyHyp([m.s, n.s, h.s].every((z) => z.length < 6) ? [m.s, n.s, h.s] : ['a', 'b', 'c']), fig: base(true).at({}),
      });
      else o.add(say(`いちばん長い $${h.s}$ が、#b{斜辺}`), {
        label: '斜辺を決める', goal: '3つの式をくらべて、いちばん長い辺を見つける', desc: '直角三角形では、斜辺がいちばん長い',
        quiz: chooseVal('斜辺は、どれ？', M(h.s), [[M(m.s), 'いちばん長くなる式を、さがそう'], [M(n.s), 'いちばん長くなる式を、さがそう']]),
        why: whyHyp([m.s, n.s, h.s].every((z) => z.length < 6) ? [m.s, n.s, h.s] : ['a', 'b', 'c']), fig: base(true).at({}),
      });
      o.add(eq(`#a{${par(m)}}+#c{${par(n)}}`, `#b{${par(h)}}`), {
        label: '三平方の定理で式を作る', goal: '3辺の関係を、方程式にする', desc: '斜辺の2乗が、残りの2辺の2乗の和に等しい',
        quiz: chooseVal('方程式は、どれ？', M(`${lhs}=${rhs}`), [[M(`${par(m)}+${rhs}=${par(n)}`), '右辺に1つだけ来るのは、斜辺だよ'], m.s === 'x' && qnum(n.a) === -1 ? [M(`x^2+${nMx(sq(n.c))}-x^2=${rhs}`), `$${par(n)}$ の展開は、$${nMx(sq(n.c))}-x^2$ ではないよ`] : [M(`${m.s}+${n.s}=${h.s}`), '長さではなく、**2乗**の和だよ']]),
        why: why('文字でも、三平方の定理が使える？', '$x$ がいくつでも、直角三角形なら $a^2+b^2=c^2$。数と同じようにあてはめる。', [{ fig: base(true).at({}), note: '青と緑の2乗の和が、だいだいの2乗' }], '式が2つの項でできている辺は、かっこをつけて2乗する。'),
        fig: base(true).at({}), fresh: true,
      });
      const qd = new Quad(lhs, rhs);
      const r = qd.solve(o, { fold: '方程式を解く', goal: `展開して整理し、$x$ を求める` });
      const sub = (l: Lin, t: Rat): string => nMx(at(l, t));
      const drop = r.nums.map((t, j) => ({ t, j })).filter(({ t }) => !good.some((z) => near(z, t)));
      if (r.xs.length > 1) {
        const bad = drop[0];
        const bl = bad ? L.find((l) => val(l, bad.t) <= 1e-9)! : null;
        o.add(ctr(xs.map((x) => `x=${x}`).join('"、 "')), {
          label: bad ? '合わない解を捨てる' : '解をたしかめる', goal: '辺の長さが、正の数になるかを調べる', desc: bad && bl ? `$x=${r.xs[bad.j]}$ のとき、${bl.s === 'x' ? '辺の長さ' : `$${bl.s}$ `}が${near(val(bl, bad.t), 0) ? ' $0$' : '負の数'}になってしまう。だから、あてはまらない` : 'どちらの解でも、3辺がすべて正の数になる。2つとも答え',
          quiz: bad ? quiz('問題に合う解は、どれ？', `$x=${xs[0]}$`, [[`$x=${r.xs[bad.j]}$`, '3辺の式に入れて、長さが正になるか調べよう'], ['両方とも合う', '3辺の式に入れて、長さが正になるか調べよう']]) : undefined,
          why: why(bad ? 'なぜ、捨ててよいの？' : 'なぜ、2つとも答えなの？', '方程式の解は、式を成り立たせる数。**辺の長さは正の数**なので、問題に合うかを、あとで調べる。', [{ text: r.xs.map((x, j) => `$x=${x}$ のとき：${L.map((l) => `$${nMx(at(l, Number.isInteger(r.nums[j]) ? Q(r.nums[j]) : ratFrom(q0, j)))}$`).join('、')}`).join('\n') }]),
          fig: base(true).at({}), fresh: true,
        });
      }
      const res = rx.map((t) => L.map((l) => `$${sub(l, t)}$`).join('、'));
      const f3 = base(true).at({ labs: { BC: sub(m, rx[0]), CA: sub(n, rx[0]), AB: sub(h, rx[0]) } });
      o.add(L.map((l) => eq(l.s, `${nMx(at(l, rx[0]))}`)).filter((_, j) => L[j].s !== nMx(at(L[j], rx[0])) ), {
        label: '3辺の長さを求める', goal: '$x$ の値を、3つの式に代入する', desc: `$x=${xs[0]}$ を代入する${rx.length > 1 ? `。$x=${xs[1]}$ のときは、${res[1]} になる` : ''}`, fig: f3, fresh: true,
      });
      const [a, b, c] = [m, n, h].map((l) => at(l, rx[0]));
      const nt = tripleNote(num(a), num(b), num(c));
      return o.done({ answer: rx.length > 1 ? `${rx.map((_, j) => `$x=${xs[j]}$ のとき ${res[j]}`).join('。')}（$'cm'$）` : `$x=${xs[0]}$、3辺は ${res[0]}（$'cm'$）`, check: `$${powMx(nMx(a))}+${powMx(nMx(b))}=${nMx(qadd(sq(a), sq(b)))}$、$${powMx(nMx(c))}=${nMx(sq(c))}$。三平方の定理に合っている。${nt ? `\n${nt}。` : ''}`, doneGoal: '$x$ と3辺の長さがわかった！' });
    },
  };
}
/** 有理数の解を Rat で。x = p ± c（√ が無いとき） */
const ratFrom = (r: { p: Rat; c: Rat; nums: number[] }, j: number): Rat => [r.p, qadd(r.p, r.c), qsub(r.p, r.c)].find((q) => near(qnum(q), r.nums[j])) ?? r.p;
const xeq: Part1 = {
  kind: { k: 'xeq', name: '3辺がxの式', group: G, sub: '二次方程式で x を求める', form: '3辺が {0}、{1}、{2} cm、\n斜辺が {a} の\n直角三角形の x は？', o: [{ name: '斜辺', items: [{ v: 'max', t: 'いちばん長い辺' }, { v: 'third', t: '3つめの辺' }] }], f: ['1つめの辺', '2つめの辺', '3つめの辺'].map((name) => ({ name, keys: ['x' as const], ops: '+-', size: 'm' as const })), ex: [vals('xeq', ['x', 'x+1', 'x+2'], ['max']), vals('xeq', ['x', 'x+2', 10], ['third']), vals('xeq', ['x', '14-x', 10], ['third']), vals('xeq', ['7-x', '14-x', '15-x'], ['max'])], preview: (v) => xeq.read(v).pic!() },
  read: (v) =>
    xeqJob(
      [0, 1, 2].map((i) => {
        const p = rPoly(v.f[i], `${i + 1}つめの辺`, { vars: 'x', maxDeg: 1 });
        if (!p.length) throw new UserError(`${i + 1}つめの辺が 0 になっています。長さを表す式にしてください`);
        const a = coefOf(p, 'x', 1),
          c = coefOf(p, 'x', 0);
        if (a.d !== 1 || c.d !== 1 || Math.abs(a.n) > 20 || Math.abs(c.n) > 200) throw new UserError(`${i + 1}つめの辺は、係数が整数の、x の一次式にしてください`);
        const s = a.n < 0 && c.n > 0 ? `${nMx(c)}${coefMx(a, 'x')}` : pMxs(p);
        return { p, s, a, c };
      }),
      v.o[0] === 'third',
    ),
};
export const EQS: Part1[] = [tri3, fold, foldp, xeq];
