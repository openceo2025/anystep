/* 円の型：弦（chord）・接線（tan）・2つの円の共通接線（ctan）・円の中の直角三角形（semi）・弓形（bow）・内接円の半径（inc）。 */
import { Q, qadd, qdiv, qmul, qsub } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { foot, polar, type P2 } from '../../figure/geom.ts';
import { arc, circ, poly, type El } from '../../figure/scene.ts';
import { quiz, steps, why } from '../../kit/build.ts';
import { calc, calc0, ctr, eq, say } from '../../kit/line.ts';
import { hypOf, legOf, lenOf, powMx, sqOf, whySpecial, type Len } from '../../kit/pythag.ts';
import { chooseVal } from '../../kit/value.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { nMx } from '../../math/num.ts';
import { radd, rmul, rq, rsub, rMx } from '../../math/radical.ts';
import { Fig, M, N, T, ap, calcG, clamp, cm, cut, isRat, num, piMx, rLen, ratOf, ratio, tidy, tri, type Job, type Part1 } from './base.ts';
import { LF, tripleNote } from './basic.ts';
import { tall, type Geo, type Look } from './fig.ts';

const G = '円';
const half = (l: Len): Len => lenOf(rmul(l.v, rq(Q(1, 2))));
const dbl = (l: Len): Len => lenOf(rmul(l.v, rq(2)));

/* ---- chord ---- */
/** 弦の寸法を、どれだけはなすか。弧が浅いときは、円の線にかからないように、円の外に出す（d は、半径を 1 としたときの距離） */
const chordDim = (d: number): number => ((1 - d) * 87 > 34 ? 22 : (1 - d) * 87 + 14);
function chordJob(t: 'ab' | 'oh', r: Len, x: Len): Job {
  const ab = t === 'ab';
  const lim = ab ? N(r) : 2 * N(r);
  if (N(x) >= lim - 1e-9) throw new UserError(ab ? '中心からの距離は、半径より短くしてください。長いと、弦ができません' : '弦の長さは、直径（半径の2倍）より短くしてください');
  const d = ab ? N(x) / N(r) : Math.sqrt(1 - (N(x) / 2 / N(r)) ** 2);
  const D = clamp(d, 0.24, 0.92),
    s = Math.sqrt(1 - D * D),
    /* 弦の下に分数を書くときは、その高さの分だけ、下をあける */
    up = Math.max(tall(r.s), tall(x.s));
  const g: Geo = { P: { O: [0, 0], A: [-s, -D], B: [s, -D], H: [0, -D] }, segs: ['AB'], circs: [{ c: 'O', r: 1 }], h: 224 + up, box: { y0: 22 + up, y1: 28 }, names: 'OAB' };
  const base = (): Fig => new Fig(g, { more: ab ? ['OH'] : [], names: ab ? 'OABH' : 'OAB', labs: ab ? { OH: x.s } : { AB: x.s }, angs: ab ? [{ a: 'OHA', right: true }] : [], extra: (f): El[] => [circ('dotO', f([0, 0]), 2.6, { fill: 1, w: 1 })], alt: `半径 ${T(r)}cm の円 O と弦 AB。${ab ? `中心から弦までの距離は ${T(x)}cm` : `弦の長さは ${T(x)}cm`}` });
  return {
    text: ab ? `半径${T(r)}cmの円で、中心から${T(x)}cmの弦の長さ` : `半径${T(r)}cmの円の、長さ${T(x)}cmの弦と中心の距離`,
    ask: { text: ab ? `半径 ${cm(r.s)} の円 $O$ で、中心 $O$ からの距離が ${cm(x.s)} の弦 $AB$ がある。弦 $AB$ の長さを求めよう。` : `半径 ${cm(r.s)} の円 $O$ に、長さ ${cm(x.s)} の弦 $AB$ がある。中心 $O$ から弦 $AB$ までの距離を求めよう。` },
    start: ab ? '弦 $AB$ の長さを求める' : '中心 $O$ から弦 $AB$ までの距離を求める',
    pic: () => base().at({}),
    solve() {
      const f = base(),
        b = steps();
      b.start([], { label: '問題の図', desc: '半径は、中心と円周の点を結ぶと図に出てくる', goal: ab ? '弦 $AB$ の長さを求める' : '中心 $O$ から弦 $AB$ までの距離を求める', fig: f.at({}) });
      f.look = f.mix({ names: 'OABH', help: ab ? ['OA'] : ['OA', 'OH'], labs: { OA: r.s, ...(ab ? {} : { AB: { v: x.s, dim: chordDim(D) } }) }, angs: [{ a: 'OHA', right: true }] });
      const both = (): Look => ({ more: [{ s: 'OB', pen: 'b', dash: true, w: 2 }], fills: [{ p: 'OAH', pen: 'a' }, { p: 'OBH', pen: 'c' }] });
      b.add(say(ab ? '半径 $OA$ をひく' : '半径 $OA$ と、弦への垂線 $OH$ をひく'), {
        label: ab ? '半径をひく' : '半径と垂線をひく',
        goal: '半径を斜辺とする直角三角形を作る',
        desc: `円周の点と中心を結ぶと、長さ $${r.s}$ の半径がひける。$△OAH$ は直角三角形`,
        quiz: quiz('直角三角形を作るには、どの線がいる？', ab ? '半径 $OA$' : '半径 $OA$ と、$O$ から弦への垂線', [['$A$ を通る直径', '弦と直径だけでは、中心からの距離が辺になる三角形ができないよ'], ['点 $A$ での円の接線', '弦の問題では、中心と弦のはしを結んでみよう']]),
        why: why('なぜ、半径をひくの？', '分かっている「半径」は、図にかいて、はじめて使える。円の問題では、**中心と円周の点を結ぶ**。', [{ fig: f.at({ fills: [{ p: 'OAH', pen: 'b' }] }), note: '半径 $OA$ が、直角三角形の斜辺になる' }], '直径ではなく、半径を使うこと。'),
        fig: f.at({ fills: [{ p: 'OAH', pen: 'b' }] }),
      });
      const whyMid = why('なぜ、弦のまん中になるの？', '$OA$ と $OB$ はどちらも半径なので、$△OAB$ は**二等辺三角形**。頂点からの垂線は、底辺を2等分する。', [{ fig: f.at({ ...both(), tick: { AH: 1, HB: 1 } }), note: '左右の直角三角形は合同なので、$AH=BH$' }]);
      if (ab) {
        const ah = tri(b, f, { legs: ['OH', 'AH'], hyp: 'OA', v: { OH: x, OA: r }, label: '三平方の定理でAH', goal: '直角三角形 $OAH$ で、$AH$ を求める' });
        const c = dbl(ah);
        f.look = f.mix({ tick: { AH: 1, HB: 1 } });
        b.add(eq('AB', `2×${ah.s}=${c.s}`), {
          label: '2倍して弦にする',
          goal: '弦全体の長さにする',
          desc: '$H$ は弦 $AB$ のまん中なので、$AB$ は $AH$ の2倍',
          quiz: chooseVal('弦 $AB$ の長さは、どれ？', M(c.s), [[M(ah.s), 'それは、弦の半分 $AH$ の長さだよ'], [M(lenOf(rmul(ah.v, rq(4))).s), '$AH$ の、ちょうど2つ分だよ'], [M(dbl(r).s), 'それは直径。弦は中心を通っていないよ']]),
          why: whyMid,
          fig: f.at({ names: 'OAB', more: [{ s: 'AB', pen: 'e', w: 3.6 }], labs: { AB: { v: c.s, pen: 'e', dim: chordDim(D) }, AH: null } }),
          fresh: true,
        });
        return b.done({ answer: `$AB=${c.s}'cm'$`, check: `弦は、直径より短いはず。弦は${ap(N(c), 2 * N(r))}、直径は${ap(2 * N(r), N(c))}なので、合っている。${tripleNote(x, ah, r) ? '\n' + tripleNote(x, ah, r) + '。' : ''}`, doneGoal: '弦の長さが分かった！' });
      }
      const h = half(x);
      f.look = f.mix({ tick: { AH: 1, HB: 1 }, labs: { AB: null, AH: h.s } });
      b.add(eq('AH', `[1/2]×${x.s}=${h.s}`), {
        label: '弦を半分にする',
        goal: '直角三角形の、もう1つの辺を求める',
        desc: '中心からの垂線は、弦を2等分する',
        quiz: chooseVal('$AH$ の長さは、どれ？', M(h.s), [[M(x.s), 'それは弦全体の長さだよ'], [M(r.s), 'それは半径の長さだよ'], [M(half(h).s), '弦の半分だよ']]),
        why: whyMid,
        fig: f.at(both()),
        fresh: true,
      });
      const oh = tri(b, f, { legs: ['AH', 'OH'], hyp: 'OA', v: { AH: h, OA: r }, label: '三平方の定理でOH', goal: '直角三角形 $OAH$ で、$OH$ を求める' });
      return b.done({ answer: `$${oh.s}'cm'$`, check: `中心からの距離は、半径より短いはず。距離は${ap(N(oh), N(r))}、半径は${ap(N(r), N(oh))}なので、合っている。`, doneGoal: '中心から弦までの距離が分かった！' });
    },
  };
}
/* 弦の長さと、中心からの距離から、半径を求める */
function chordR(c: Len, x: Len): Job {
  const h = half(c),
    r = hypOf(h, x);
  const D = clamp(N(x) / N(r), 0.24, 0.92),
    s = Math.sqrt(1 - D * D);
  const g: Geo = { P: { O: [0, 0], A: [-s, -D], B: [s, -D], H: [0, -D] }, segs: ['AB', 'OH'], circs: [{ c: 'O', r: 1 }], h: 224 + tall(c.s), box: { y0: 22 + tall(c.s), y1: 28 }, names: 'OABH' };
  const base = (): Fig => new Fig(g, { labs: { OH: x.s, AB: { v: c.s, dim: chordDim(D) } }, angs: [{ a: 'OHA', right: true }], extra: (f): El[] => [circ('dotO', f([0, 0]), 2.6, { fill: 1, w: 1 })], alt: `円 O と、長さ ${T(c)}cm の弦 AB。中心から弦までの距離は ${T(x)}cm` });
  return {
    text: `長さ${T(c)}cmの弦が、中心から${T(x)}cmの所にある円の半径`,
    ask: { text: `円 $O$ に、長さ ${cm(c.s)} の弦 $AB$ がある。中心 $O$ から弦 $AB$ までの距離は ${cm(x.s)}。この円の半径を求めよう。` },
    start: '円 $O$ の半径を求める',
    pic: () => base().at({}),
    solve() {
      const f = base(),
        b = steps();
      b.start([], { label: '問題の図', desc: '半径は、まだ図にかかれていない', goal: '円 $O$ の半径を求める', fig: f.at({}) });
      f.look = f.mix({ help: ['OA'] });
      b.add(say('半径 $OA$ をひく'), {
        label: '半径をひく',
        goal: '半径を斜辺とする直角三角形を作る',
        desc: '円周の点 $A$ と中心を結ぶ。$△OAH$ は、$OA$ が斜辺の直角三角形',
        quiz: quiz('半径を求めるには、どの線をひく？', '中心 $O$ と、点 $A$ を結ぶ線', [['点 $A$ での円の接線', '求めたいのは半径。半径は、中心と円周の点を結ぶ線だよ'], ['弦 $AB$ と平行な直径', '直角三角形の辺になる半径を、ひいてみよう']]),
        why: why('なぜ、$A$ と結ぶの？', '半径は、円周のどの点と結んでも同じ長さ。弦のはし $A$ と結ぶと、**弦の半分**と**中心からの距離**が、残りの2辺になる。', [{ fig: f.at({ fills: [{ p: 'OAH', pen: 'b' }] }), note: '半径 $OA$ は、直角の向かいの斜辺' }]),
        fig: f.at({ fills: [{ p: 'OAH', pen: 'b' }] }),
      });
      f.look = f.mix({ tick: { AH: 1, HB: 1 }, labs: { AB: null, AH: h.s } });
      b.add(eq('AH', `[1/2]×${c.s}=${h.s}`), {
        label: '弦を半分にする',
        goal: '直角三角形の、もう1つの辺を求める',
        desc: '中心からの垂線は、弦を2等分する',
        quiz: chooseVal('$AH$ の長さは、どれ？', M(h.s), [[M(c.s), 'それは弦全体の長さだよ'], [M(half(h).s), '弦の半分だよ'], [M(dbl(c).s), '$H$ は、弦 $AB$ のまん中にあるよ']]),
        why: why('なぜ、弦のまん中になるの？', '$OA$ と $OB$ はどちらも半径なので、$△OAB$ は**二等辺三角形**。頂点からの垂線は、底辺を2等分する。', [{ fig: f.at({ more: [{ s: 'OB', pen: 'b', dash: true, w: 2 }], fills: [{ p: 'OAH', pen: 'a' }, { p: 'OBH', pen: 'c' }] }), note: '左右の直角三角形は合同なので、$AH=BH$' }]),
        fig: f.at({ fills: [{ p: 'OAH', pen: 'b' }] }),
        fresh: true,
      });
      const oa = tri(b, f, { legs: ['AH', 'OH'], hyp: 'OA', v: { AH: h, OH: x }, label: '三平方の定理でOA', goal: '直角三角形 $OAH$ で、斜辺 $OA$ を求める' });
      const nt = tripleNote(h, x, oa);
      return b.done({ answer: `半径 $${oa.s}'cm'$`, check: `半径は斜辺なので、中心からの距離より長いはず。半径は${ap(N(oa), N(x))}、距離は${ap(N(x), N(oa))}なので、合っている。${nt ? `\n${nt}。` : ''}`, doneGoal: '円の半径が分かった！' });
    },
  };
}
const chord: Part1 = {
  kind: {
    k: 'chord', name: '弦の長さ', group: G, sub: '半径・弦・中心からの距離',
    form: '円の {a} が、\n順に {0} cm、{1} cm のとき',
    f: [LF('1つめの長さ'), LF('2つめの長さ')],
    o: [{ name: '分かっているもの', items: [{ v: 'ab', t: '半径と、中心から弦までの距離' }, { v: 'oh', t: '半径と、弦の長さ' }, { v: 'r', t: '弦の長さと、中心からの距離' }] }],
    ex: [vals('chord', [5, 3], ['ab']), vals('chord', [6, 8], ['oh']), vals('chord', [8, 3], ['r'])],
    note: '残りの1つを求める',
    preview: (v) => chord.read(v).pic!(),
  },
  read: (v) => {
    const o = rOpt(v, 0, ['ab', 'oh', 'r']);
    return o === 'r' ? chordR(rLen(v, 0, '弦の長さ', { max: 600 }), rLen(v, 1, '中心からの距離', { max: 300 })) : chordJob(o, rLen(v, 0, '半径', { max: 300 }), rLen(v, 1, o === 'ab' ? '中心からの距離' : '弦の長さ', { max: 600 }));
  },
};

/* ---- tan ---- */
function tanJob(t: 'pa' | 'op', r: Len, x: Len): Job {
  const pa = t === 'pa';
  if (pa && N(x) <= N(r) + 1e-9) throw new UserError('中心から点 P までの距離は、半径より長くしてください。点 P が円の外にないと、接線がひけません');
  const op = pa ? N(x) : Math.hypot(N(r), N(x));
  const k = clamp(N(r) / op, 0.3, 0.8);
  const d = 1 / k,
    ph = (Math.acos(k) * 180) / Math.PI;
  const A = polar([0, 0], 1, ph);
  const g: Geo = { P: { O: [0, 0], P: [d, 0], A }, segs: ['PA', 'OP'], circs: [{ c: 'O', r: 1 }], h: 212, box: { y0: 16, y1: 20 }, names: 'OPA' };
  const base = (): Fig => new Fig(g, { labs: pa ? { OP: x.s, PA: '?' } : { PA: x.s, OP: '?' }, extra: (f): El[] => [circ('dotO', f([0, 0]), 2.6, { fill: 1, w: 1 })], alt: `半径 ${T(r)}cm の円 O と、円の外の点 P からひいた接線 PA。A は接点。${pa ? 'OP' : 'PA'} は ${T(x)}cm` });
  return {
    text: pa ? `半径${T(r)}cmの円に、OP＝${T(x)}cmの点Pからひいた接線` : `半径${T(r)}cm、接線の長さ${T(x)}cmのときのOP`,
    ask: { text: pa ? `半径 ${cm(r.s)} の円 $O$ がある。中心から ${cm(x.s)} はなれた点 $P$ から、円に接線 $PA$ をひいた（$A$ は接点）。接線 $PA$ の長さを求めよう。` : `半径 ${cm(r.s)} の円 $O$ に、円の外の点 $P$ から接線 $PA$ をひくと、$PA=${x.s}'cm'$ だった（$A$ は接点）。$OP$ の長さを求めよう。` },
    start: pa ? '接線 $PA$ の長さを求める' : '$OP$ の長さを求める',
    pic: () => base().at({}),
    solve() {
      const f = base(),
        b = steps();
      b.start([], { label: '問題の図', desc: '$PA$ は、点 $A$ で円に接している', goal: pa ? '接線 $PA$ の長さを求める' : '$OP$ の長さを求める', fig: f.at({}) });
      f.look = f.mix({ help: ['OA'], labs: { OA: r.s }, angs: [{ a: 'OAP', right: true }] });
      b.add(say('接点 $A$ を通る半径 $OA$ をひくと、$∠OAP=90°$'), {
        label: '接点に半径をひく',
        goal: '直角三角形を作る',
        desc: '円の接線は、接点を通る半径に**垂直**',
        quiz: quiz('半径 $OA$ をひくと、どの角が $90°$ になる？', '$∠OAP$', [['$∠AOP$', '接線と半径が出会うのは、どの点かな'], ['$∠OPA$', '点 $P$ は、円の外の点だよ']]),
        why: why('なぜ、接線と半径は垂直なの？', '接線は、円に**1点だけ**でふれる直線。中心からその直線までで、いちばん近い点が接点になる。', [{ fig: f.at({ fills: [{ p: 'OAP', pen: 'b' }], more: [{ s: 'OP', w: 2.4 }] }), note: '点から直線までのいちばん短い線は、垂線。だから $OA⊥PA$' }], '直角は接点 $A$ の所。だから、斜辺は**向かいの** $OP$ で、$PA$ ではない。'),
        fig: f.at({ fills: [{ p: 'OAP', pen: 'b' }] }),
      });
      const z = tri(b, f, { legs: ['OA', 'PA'], hyp: 'OP', v: pa ? { OA: r, OP: x } : { OA: r, PA: x }, label: `三平方の定理で${pa ? 'PA' : 'OP'}`, goal: `直角三角形 $OAP$ で、$${pa ? 'PA' : 'OP'}$ を求める`, desc: pa ? '斜辺は、直角の向かいの $OP$' : '求める $OP$ が斜辺' });
      const P2n: P2 = [A[0], -A[1]];
      b.add(eq(pa ? 'PA' : 'OP', z.s), { label: '図にもどす', goal: '求めた長さを、もとの図で確かめる', desc: pa ? '反対側にひいた接線 $PB$ も、同じ長さになる' : '$OP$ は、中心から点 $P$ までの距離', why: why('接線は、もう1本ひけるの？', '円の外の点からは、接線が**2本**ひける。長さは等しい。', [{ fig: new Fig({ ...g, P: { ...g.P, B: P2n }, segs: ['PA', 'PB', 'OP'], names: 'OPAB' }, { ...f.look, more: [{ s: 'OB', pen: 'b', dash: true }], tick: { PA: 2, PB: 2 }, labs: {}, angs: [{ a: 'OAP', right: true }, { a: 'OBP', right: true }] }).at({}), note: '斜辺 $OP$ が共通で、半径が等しいので、2つの直角三角形は合同' }]), fig: f.at({ more: [{ s: pa ? 'PA' : 'OP', pen: 'e', w: 3.6 }] }), fresh: true });
      return b.done({ answer: `$${pa ? 'PA' : 'OP'}=${z.s}'cm'$`, check: `斜辺 $OP$ がいちばん長いはず。$OP$ は${ap(op, N(r), pa ? N(z) : N(x))}で、半径の${ap(N(r), op)}と、接線の${ap(pa ? N(z) : N(x), op)}の、どちらよりも長い。${tripleNote(r, pa ? z : x, pa ? x : z) ? '\n' + tripleNote(r, pa ? z : x, pa ? x : z) + '。' : ''}`, doneGoal: '長さが分かった！' });
    },
  };
}
const tan: Part1 = {
  kind: {
    k: 'tan', name: '接線の長さ', group: G, sub: '円の外の点からひいた接線',
    form: '半径 {0} cm の円 O と、円の外の点 P。\n{a} が\n{1} cm のとき',
    f: [LF('半径'), LF('長さ')],
    o: [{ name: '分かっているもの', items: [{ v: 'pa', t: 'OP（接線を求める）' }, { v: 'op', t: '接線PA（OPを求める）' }] }],
    ex: [vals('tan', [5, 13], ['pa']), vals('tan', [3, 6], ['pa']), vals('tan', [6, 8], ['op'])],
    preview: (v) => tan.read(v).pic!(),
  },
  read: (v) => tanJob(rOpt(v, 0, ['pa', 'op']), rLen(v, 0, '半径', { max: 300 }), rLen(v, 1, '長さ', { max: 600 })),
};

/* ---- ctan：2つの円の共通接線 ---- */
function ctanJob(t: 'ext' | 'int', a: Len, b0: Len, d: Len): Job {
  const [R, r] = N(a) >= N(b0) ? [a, b0] : [b0, a];
  const A = ratOf(R, '半径'),
    B = ratOf(r, '半径');
  const ext = t === 'ext';
  const e = ext ? qsub(A, B) : qadd(A, B);
  if (N(d) <= N(lenOf(e)) + 1e-9) throw new UserError(ext ? '中心の距離が短すぎて、小さい円が大きい円の中に入ってしまいます。もっと長くしてください' : `この接線は、2つの円がはなれているときだけひけます。中心の距離を、半径の和 ${T(lenOf(e))} より長くしてください`);
  const E = lenOf(e);
  const same = e.n === 0;
  const L = same ? d : legOf(d, E);
  const D = N(d),
    c = N(E) / D;
  const ph = (Math.acos(c) * 180) / Math.PI;
  const O2: P2 = [D, 0];
  const PA = polar([0, 0], N(R), ph),
    PB = ext ? polar(O2, N(r), ph) : polar(O2, N(r), ph + 180);
  const g: Geo = { P: { O: [0, 0], O2, A: PA, B: PB, H: polar([0, 0], N(E), ph) }, segs: ['AB', { s: 'OO2', w: 2 }], circs: [{ c: 'O', r: N(R) }, { c: 'O2', r: N(r) }], h: 214, names: 'OABO2', as: { O2: 'O′' }, box: { x0: 14, x1: 329, y0: 16, y1: 20 } };
  const base = (): Fig => new Fig(g, { labs: { OO2: d.s, AB: '?' }, alt: `半径 ${T(R)}cm の円 O と、半径 ${T(r)}cm の円 O′ に、共通な接線 AB をひいた図。中心の距離は ${T(d)}cm` });
  const nm = { O2H: 'O′H', OO2: 'OO′' };
  return {
    text: `半径${T(R)}cmと${T(r)}cm、中心の距離${T(d)}cmの共通接線`,
    ask: { text: `半径 ${cm(R.s)} の円 $O$ と、半径 ${cm(r.s)} の円 $O′$ がある。中心の距離は ${cm(d.s)}。${ext ? '2つの円が同じがわにある接線' : '2つの円の間を通る接線'} $AB$ をひいたとき（$A$、$B$ は接点）、$AB$ の長さを求めよう。` },
    start: '共通な接線 $AB$ の長さを求める',
    pic: () => base().at({}),
    solve() {
      const f = base(),
        b = steps();
      b.start([], { label: '問題の図', desc: '$AB$ は、両方の円に接している', goal: '共通な接線 $AB$ の長さを求める', fig: f.at({}) });
      f.look = f.mix({ help: ['OA', 'O2B'], labs: { OA: R.s, O2B: r.s }, angs: [{ a: 'OAB', right: true }, { a: 'O2BA', right: true }] });
      b.add(say('接点へ、半径 $OA$ と $O′B$ をひく'), {
        label: '接点に半径をひく',
        goal: '直角を図に書きこむ',
        desc: '接線は、接点を通る半径に垂直。だから $OA⊥AB$、$O′B⊥AB$',
        quiz: quiz('$OA$ と $O′B$ は、どんな関係？', '平行', [['垂直', 'どちらも、$AB$ と $90°$ で交わっているよ'], ['長さが等しい', '2つの円の半径を、確かめよう']].filter((x) => !(same && x[0] === '長さが等しい')) as [string, string][]),
        why: why('なぜ、平行になるの？', '同じ直線 $AB$ に、どちらも垂直だから。同位角（または錯角）が $90°$ で等しい。', [{ fig: f.at({}), note: '台形のような形が、かくれている' }]),
        fig: f.at({}),
      });
      if (same) {
        b.add(eq('AB', `OO′=${d.s}`), { label: '長方形になっている', goal: '四角形 $OABO′$ の形を調べる', desc: '半径が等しいので、四角形 $OABO′$ は長方形。向かい合う辺は等しい', why: why('なぜ、長方形と言えるの？', '$OA$ と $O′B$ は、平行で長さも等しい。しかも、角が $90°$。', [{ fig: f.at({ tick: { OA: 1, O2B: 1 }, fills: [{ p: 'OABO2', pen: 'b' }] }), note: '向かい合う1組の辺が、平行で等しい四角形' }]), quiz: quiz('四角形 $OABO′$ は、どんな形？', '長方形', [['ひし形', '角は $90°$ だよ'], ['正三角形', '頂点の数を、数えてみよう']]), fig: f.set({ labs: { AB: d.s }, fills: [{ p: 'OABO2', pen: 'b' }] }), fresh: true });
        return b.done({ answer: `$AB=${d.s}'cm'$`, check: '半径の差が $0$ なので、直角三角形は、つぶれて1本の線になる。中心の距離と、接線の長さが同じになる。', doneGoal: '接線の長さが分かった！' });
      }
      f.look = f.mix({ help: ext ? ['O2H'] : ['O2H', 'AH'], names: 'OABHO2', angs: [{ a: 'O2HO', right: true }] });
      const fl = [{ p: ext ? 'HABO2' : 'AHO2B', pen: 'g' as const }, { p: 'OHO2', pen: 'b' as const }];
      b.add([say(ext ? '$O′$ から $OA$ に、垂線 $O′H$ をひく' : '$O′$ から、$OA$ をのばした線に垂線 $O′H$ をひく'), eq('OH', `${ext ? `${R.s}-${r.s}` : `${R.s}+${r.s}`}=${E.s}`)], {
        label: '長方形と直角三角形',
        goal: '$AB$ と同じ長さの辺をもつ直角三角形を作る',
        desc: ext ? `四角形 $HABO′$ は長方形。$HA=O′B=${r.s}$ なので、$OH$ は半径の**差**` : `四角形 $AHO′B$ は長方形。$AH=O′B=${r.s}$ なので、$OH$ は半径の**和**`,
        quiz: chooseVal('$OH$ の長さは、どれ？', M(E.s), [[M(ext ? nMx(qadd(A, B)) : nMx(qsub(A, B))), ext ? '点 $H$ は、$OA$ の上にあるよ' : '点 $H$ は、$OA$ をのばした先にあるよ'], [M(R.s), 'それは $OA$ の長さだよ'], [M(r.s), 'それは、小さい円の半径だよ']].filter((q) => q[0] !== '$0$') as [string, string][]),
        why: why('なぜ、垂線をひくの？', '長方形ができるので、$O′H$ は $AB$ と**同じ長さ**。$AB$ のかわりに、$O′H$ を求めればよい。', [{ fig: f.at({ fills: fl }), note: '灰色が長方形、だいだいが直角三角形 $OHO′$' }], '$AB$ は、中心の距離 $OO′$ と同じ長さではない。'),
        fig: f.set({ fills: fl, labs: { OH: { v: E.s, pen: 'e' }, OA: R.s } }),
        fresh: true,
      });
      f.look.fills = [];
      f.look = f.mix({ labs: { OH: E.s } });
      const x = tri(b, f, { legs: ['OH', 'O2H'], hyp: 'OO2', v: { OH: E, OO2: d }, name: nm, label: '三平方の定理を使う', goal: '直角三角形 $OHO′$ で、$O′H$ を求める' });
      b.add(eq('AB', `O′H=${x.s}`), { label: '長方形にもどす', goal: '求めた長さを、$AB$ に写す', desc: '長方形の向かい合う辺は等しい', fig: f.at({ labs: { AB: { v: x.s, pen: 'e' }, OH: null, OA: null, O2B: null }, more: [{ s: 'AB', pen: 'e', w: 3.6 }], fills: fl }), fresh: true, why: why('なぜ、同じ長さなの？', '$HABO′$ は、4つの角が $90°$ の長方形。長方形の向かい合う辺は等しい。', [{ fig: f.at({ labs: { AB: { v: x.s, pen: 'e' }, OH: null, OA: null, O2B: null }, more: [{ s: 'AB', pen: 'e', w: 3.6 }], fills: fl }), note: '$AB$ と、向かい合う $O′H$ が同じ長さ' }]) });
      return b.done({ answer: `$AB=${x.s}'cm'$`, check: `$AB$ は、中心の距離より短いはず。$AB$ は${ap(N(L), N(d))}、中心の距離は${ap(N(d), N(L))}なので、合っている。`, doneGoal: '共通な接線の長さが分かった！' });
    },
  };
}
const ctan: Part1 = {
  kind: {
    k: 'ctan', name: '共通接線', group: G, sub: '2つの円の両方に接する線',
    form: '半径 {0} cm と {1} cm の円。\n中心の距離が {2} cm のとき、\n{a} の長さは？',
    f: [{ ...LF('1つめの半径'), keys: ['frac'] }, { ...LF('2つめの半径'), keys: ['frac'] }, LF('中心の距離')],
    o: [{ name: '接線の種類', items: [{ v: 'ext', t: '外側の共通接線' }, { v: 'int', t: '間を通る共通接線' }] }],
    ex: [vals('ctan', [8, 3, 13], ['ext']), vals('ctan', [5, 2, 9], ['ext']), vals('ctan', [4, 2, 10], ['int']), vals('ctan', [3, 3, 8], ['ext'])],
    preview: (v) => ctan.read(v).pic!(),
  },
  read: (v) => {
    const f = [0, 1, 2].map((i) => rLen(v, i, ['1つめの半径', '2つめの半径', '中心の距離'][i], { max: 300 }));
    const m = Math.min(N(f[0]), N(f[1]));
    if (Math.max(N(f[0]), N(f[1]), N(f[2])) / m > 14) throw new UserError('大きさがちがいすぎて、図にかけません。もう少し近い数にしてください');
    return ctanJob(rOpt(v, 0, ['ext', 'int']), f[0], f[1], f[2]);
  },
};

/* ---- semi：直径と円周角 ---- */
function semiJob(d: Len, a: Len): Job {
  if (N(a) >= N(d) - 1e-9) throw new UserError('AC は、直径 AB より短くしてください。円の中でいちばん長い弦は、直径です');
  const cosA = clamp(N(a) / N(d), 0.3, 0.92);
  const C: P2 = polar([-1, 0], 2 * cosA, (Math.acos(cosA) * 180) / Math.PI);
  const F = foot(C, [-1, 0], [1, 0]);
  const g: Geo = { P: { A: [-1, 0], B: [1, 0], C, O: [0, 0], H: F }, segs: ['AB', 'AC', 'BC'], circs: [{ c: 'O', r: 1 }], h: 220, names: 'ABC', box: { y0: 14, y1: 20 } };
  const base = (): Fig => new Fig(g, { labs: { AB: d.s, AC: a.s, BC: '?' }, extra: (f): El[] => [circ('dotO', f([0, 0]), 2.6, { fill: 1, w: 1 })], alt: `直径 AB が ${T(d)}cm の円と、円周上の点 C。AC は ${T(a)}cm` });
  return {
    text: `直径AB＝${T(d)}cmの円周上の点Cで、AC＝${T(a)}cmのときのBC`,
    ask: { text: `$AB=${d.s}'cm'$ を直径とする円の周上に、$AC=${a.s}'cm'$ となる点 $C$ をとる。$BC$ の長さと、$△ABC$ の面積を求めよう。` },
    start: '$BC$ の長さと、三角形の面積を求める',
    pic: () => base().at({}),
    solve() {
      const f = base(),
        b = steps();
      b.start([], { label: '問題の図', desc: '図に直角の印は無い。円の性質から、直角をさがそう', goal: '$BC$ の長さと、三角形の面積を求める', fig: f.at({}) });
      f.look = f.mix({ angs: [{ a: 'ACB', right: true }] });
      b.add(say('$AB$ は直径だから、$∠ACB=90°$'), {
        label: '円周角の定理を使う',
        goal: '直角の場所を見つける',
        desc: '半円の弧に対する円周角は $90°$',
        quiz: quiz('$90°$ になるのは、どの角？', '$∠ACB$', [['$∠BAC$', '直径の両はしと、円周上の点を結んだ角をさがそう'], ['$∠ABC$', '直径の両はしと、円周上の点を結んだ角をさがそう'], ['直角は無い', '$AB$ が直径であることに注目しよう']]),
        why: why('なぜ、直角になるの？', '直径に対する中心角は $180°$。円周角はその半分なので $90°$。', [{ fig: f.at({ more: [{ s: 'OC', pen: 'b', dash: true }], tick: { OC: 1 }, names: 'ABCO' }), note: '$OA=OC=OB$ なので、2つの二等辺三角形に分けて考えても分かる' }], '円の中の三角形が、どれも直角三角形というわけではない。1辺が**直径**のときだけ。'),
        fig: f.at({ fills: [{ p: 'ABC', pen: 'b' }] }),
      });
      const x = tri(b, f, { legs: ['AC', 'BC'], hyp: 'AB', v: { AC: a, AB: d }, label: '三平方の定理でBC', goal: '直角三角形 $ABC$ で、$BC$ を求める', desc: '斜辺は、直径 $AB$' });
      const s = calcG(b, `[1/2]×${a.s}×${x.s}`, {
        label: '面積を求める', goal: '直角をはさむ2辺から、面積を求める', first: '$AC⊥BC$ なので、片方を底辺、もう片方を高さと見る',
        q: '面積を求める式は、どれ？', asForm: true,
        fig: f.set({ fills: [{ p: 'ABC', pen: 'b', fill: 0.2 }] }),
        ng: [[`[1/2]×${d.s}×${x.s}`, '$AB$ と $BC$ は、垂直ではないよ'], [`${a.s}×${x.s}`, '三角形なので、半分にしよう']],
        why: why('底辺が下でなくてもいいの？', '底辺は、どの辺でもよい。**垂直な2辺**が、底辺と高さになる。', [{ fig: f.at({ more: [{ s: 'AC', pen: 'a', w: 3.6 }, { s: 'BC', pen: 'c', w: 3.6 }] }), note: '$AC$ と $BC$ が、直角で交わっている' }]),
      });
      const hh = (2 * N(s)) / N(d);
      return b.done({ answer: `$BC=${x.s}'cm'$、面積 $${s.s}'cm'^2$`, check: `$AB$ を底辺と見ると、高さは${ap(hh, N(d) / 2)}。半径の${ap(N(d) / 2, hh)}をこえないので、円の中に入っている。`, doneGoal: '長さと面積が分かった！' });
    },
  };
}
const semi: Part1 = {
  kind: { k: 'semi', name: '直径と三角形', group: G, sub: '円の中の直角三角形（円周角）', form: '直径 AB が {0} cm の円の周上に点 C。\nAC＝{1} cm のとき、BC と面積は？', f: [LF('直径'), LF('AC')], ex: [vals('semi', [10, 6]), vals('semi', [8, 4]), vals('semi', [9, 3])], preview: (v) => semi.read(v).pic!() },
  read: (v) => semiJob(rLen(v, 0, '直径', { max: 300 }), rLen(v, 1, 'AC', { max: 300 })),
};

/* ---- bow：弓形 ---- */
function bowJob(r: Len, deg: 60 | 90 | 120): Job {
  const R2 = sqOf(r);
  const h2 = deg / 2;
  const A = polar([0, 0], 1, 270 - h2),
    B = polar([0, 0], 1, 270 + h2),
    H: P2 = [0, A[1]];
  const arcP = (f: (p: P2) => P2): P2[] => Array.from({ length: 25 }, (_, i) => f(polar([0, 0], 1, 270 - h2 + (deg * i) / 24)));
  const g: Geo = { P: { O: [0, 0], A, B, H }, segs: ['OA', 'OB', 'AB'], names: 'OAB', h: 214, fit: [[0, 0], A, B, [0, -1]], box: { y0: 28 } };
  const ex = (st: 'bow' | 'pie' | 'tri') => (f: (p: P2) => P2, k: number): El[] => [arc('arcAB', f([0, 0]), k, 270 - h2, 270 + h2, { w: 2.6 }), ...(st === 'bow' ? [poly('shade', arcP(f), { pen: 'e', fill: 0.26, line: false, enter: 'fade' })] : st === 'pie' ? [poly('shade', [f([0, 0]), ...arcP(f)], { pen: 'c', fill: 0.26, line: false, enter: 'fade' })] : [])];
  const base = (): Fig => new Fig(g, { labs: { OA: r.s }, angs: [deg === 90 ? { a: 'AOB', right: true } : { a: 'AOB', v: `${deg}°` }], extra: ex('bow'), alt: `半径 ${T(r)}cm、中心角 ${deg}度のおうぎ形 OAB から、三角形 OAB をのぞいた、弓の形の部分に色がついた図` });
  const c = qmul(R2, Q(deg, 360));
  const sec = piMx(c);
  return {
    text: `半径${T(r)}cm、中心角${deg}°のおうぎ形から三角形をひいた形`,
    ask: { text: `半径 ${cm(r.s)}、中心角 $${deg}°$ のおうぎ形 $OAB$ から、$△OAB$ をとりのぞいた#e{赤い部分}の面積を求めよう。` },
    start: '#e{赤い部分}の面積を求める',
    pic: () => base().at({}),
    solve() {
      const f = base(),
        b = steps();
      b.start([], { label: '問題の図', desc: '弧と弦に囲まれた、弓のような形', goal: '#e{赤い部分}の面積を求める', fig: f.at({}) });
      b.add(say('#e{赤い部分} ＝ #c{おうぎ形} − 三角形'), { label: '求め方を決める', goal: '面積の求められる形に、分けて考える', desc: 'おうぎ形から、三角形をひいた残りが、赤い部分', quiz: quiz('赤い部分の面積は、どう求める？', 'おうぎ形から $△OAB$ をひく', [['円の面積から $△OAB$ をひく', '円全体ではなく、中心角のある所だけだよ'], ['おうぎ形と $△OAB$ をたす', '赤い部分は、おうぎ形より小さいよ']]), why: why('なぜ、ひき算で求めるの？', '赤い部分を、直接求める公式は無い。**公式のある形**の差で表す。', [{ play: [f.at({ extra: ex('pie') }), f.at({ extra: ex('bow') })], note: 'おうぎ形から、三角形をとりのぞく' }]), fig: f.at({ extra: ex('pie') }) });
      b.group({ label: 'おうぎ形の面積', goal: '円の面積の、何分のいくつかを考える', desc: `おうぎ形の面積は $${sec}'cm'^2$`, quiz: chooseVal('おうぎ形の面積は、どれ？', M(sec), [[M(piMx(R2)), 'それは、円全体の面積だよ'], [M(piMx(qmul(c, Q(2)))), `中心角は、$360°$ のうちの $${deg}°$ だよ`], [M(piMx(qdiv(c, Q(2)))), `中心角は、$360°$ のうちの $${deg}°$ だよ`]]) });
      b.step(calc0(`π×${powMx(r.s)}×[${deg}/360]`), { label: '式を立てる', desc: `円の面積の $[${deg}/360]$`, fresh: true });
      b.step(calc(`π×${nMx(R2)}×[1/${360 / deg}]`), { label: '2乗と約分をする', desc: `$${powMx(r.s)}=${nMx(R2)}$、$[${deg}/360]=[1/${360 / deg}]$` });
      b.step(calc(`#c{${sec}}`), { label: 'かける', desc: `$${nMx(R2)}×[1/${360 / deg}]=${nMx(c)}$。π をつけて書く` });
      let S: Len;
      f.look = f.mix({ extra: ex('tri') });
      if (deg === 90) {
        S = calcG(b, `[1/2]×${r.s}×${r.s}`, { label: '三角形の面積', goal: '$△OAB$ の面積を求める', first: '$∠O=90°$ なので、$OA$ と $OB$ が底辺と高さ', q: '$△OAB$ の面積は、どれ？', ng: [[`${r.s}×${r.s}`, '三角形なので、半分にしよう'], [`[1/2]×${r.s}`, '底辺と高さの、両方をかけよう'], [`2×${r.s}`, 'たし算ではなく、底辺×高さ÷2 だよ']], fig: f.at({ labs: { OB: r.s }, fills: [{ p: 'OAB', pen: 'b' }] }), why: why('高さは、どこ？', '半径 $OA$ と $OB$ が垂直なので、片方が底辺、もう片方が高さになる。', [{ fig: f.at({ labs: { OB: r.s }, more: [{ s: 'OA', pen: 'a', w: 3.6 }, { s: 'OB', pen: 'c', w: 3.6 }] }), note: 'どちらも半径なので、長さが等しい' }]) });
      } else {
        f.look = f.mix({ help: ['OH'], names: 'OABH', angs: [{ a: 'OHA', right: true }, { a: 'AOB' }, { a: 'AOH', v: `${deg / 2}°` }] });
        f.look.angs = (f.look.angs ?? []).filter((x) => x.a !== 'AOB');
        b.add(say('$O$ から弦 $AB$ に、垂線 $OH$ をひく'), { label: '三角形を半分に分ける', goal: '特別な直角三角形を作る', desc: `二等辺三角形なので、中心角も半分の $${deg / 2}°$ になる。$H$ は $AB$ のまん中`, why: why('なぜ、角も半分になるの？', '$OA=OB$ の二等辺三角形では、頂点からの垂線が、角も底辺も2等分する。', [{ fig: f.at({ tick: { AH: 1, HB: 1 }, fills: [{ p: 'OAH', pen: 'a' }, { p: 'OBH', pen: 'c' }] }), note: '左右の直角三角形は合同' }]), fig: f.at({ fills: [{ p: 'OAH', pen: 'b' }] }) });
        const sides: [string, string, string] = deg === 60 ? ['AH', 'OH', 'OA'] : ['OH', 'AH', 'OA'];
        const oh = ratio(b, f, { t: '30', sides, known: 'OA', v: r, want: 'OH', label: '高さOHを求める', goal: '$△OAH$ の比を使って、$OH$ を求める', why: whySpecial('30') });
        const ah = ratio(b, f, { t: '30', sides, known: 'OA', v: r, want: 'AH', label: '底辺の半分AHを求める', goal: '$△OAH$ の比を使って、$AH$ を求める', why: null });
        S = calcG(b, `[1/2]×${dbl(ah).s}×${oh.s}`, { label: '三角形の面積', goal: '$△OAB$ の面積を求める', first: `底辺は $AB=2×${ah.s}=${dbl(ah).s}$、高さは $OH=${oh.s}$`, q: '$△OAB$ の面積は、どれ？', ng: [[`[1/2]×${ah.s}×${oh.s}`, 'それは、半分の三角形の面積だよ'], [`${dbl(ah).s}×${oh.s}`, '三角形なので、「÷2」がいるよ'], [`[1/2]×${r.s}×${r.s}`, '$OA$ と $OB$ は、垂直ではないよ']], fig: f.at({ labs: { AH: null }, fills: [{ p: 'OAB', pen: 'b' }] }), why: why('正しい底辺は？', '$AH$ は、底辺 $AB$ の半分。面積を求めるときは、全体の $AB$ にもどす。', [{ fig: f.at({ tick: { AH: 1, HB: 1 } }), note: '$AB=2×AH$' }]) });
      }
      const sM = (x: Len): string => x.s;
      b.add(ctr(`#c{${sec}}-${sM(S)}`), { label: 'おうぎ形からひく', goal: '赤い部分の面積を求める', desc: 'π のついた数と、ついていない数は、まとめられない。この形が答え', why: why('これ以上、計算できないの？', 'π は、文字と同じようにあつかう。$2x-3$ が1つにまとまらないのと同じ。', [{ text: `およその数にすると、$${cut(Math.PI * (c.n / c.d))}-${cut(N(S))}$ で、およそ $${tidy(cut(Math.PI * (c.n / c.d)) - cut(N(S)))}'cm'^2$。` }]), fig: base().at({}), fresh: true });
      const v = Math.PI * (c.n / c.d) - N(S);
      return b.done({ answer: `$(${sec}-${sM(S)})'cm'^2$`, check: `およその数にすると、おうぎ形が $${cut(v + N(S))}'cm'^2$、三角形が $${cut(N(S))}'cm'^2$。赤い部分は、その差になる。図でも、赤い部分は${v < N(S) ? '三角形より小さい' : '三角形より大きい'}。`, doneGoal: '弓の形の面積が分かった！' });
    },
  };
}
const bow: Part1 = {
  kind: { k: 'bow', name: '弓形の面積', group: G, sub: 'おうぎ形から三角形をひく', form: '半径 {0} cm、中心角 {a} の\nおうぎ形から三角形をひいた形の面積は？', f: [LF('半径')], o: [{ name: '中心角', items: [{ v: '60', t: '60°' }, { v: '90', t: '90°' }, { v: '120', t: '120°' }] }], ex: [vals('bow', [6], ['60']), vals('bow', [4], ['90']), vals('bow', [6], ['120'])], preview: (v) => bow.read(v).pic!() },
  read: (v) => bowJob(rLen(v, 0, '半径', { max: 200 }), Number(rOpt(v, 0, ['60', '90', '120'])) as 60),
};

/* ---- inc：内接円の半径・円錐に入る球 ---- */
function incJob(a: Len, b0: Len): Job {
  const c = hypOf(a, b0);
  const [x, y, z] = [N(a), N(b0), N(c)];
  if (Math.max(x, y) / Math.min(x, y) > 4.5) throw new UserError('2辺の長さがちがいすぎて、円が小さくなりすぎます。もう少し近い長さにしてください');
  const r = (x + y - z) / 2;
  const P: Record<string, P2> = { C: [0, 0], B: [x, 0], A: [0, y], I: [r, r], D: [r, 0], E: [0, r] };
  P.F = foot([r, r], P.A, P.B);
  const g: Geo = { P, segs: ['AB', 'BC', 'CA'], circs: [{ c: 'I', r }], h: 224, fit: [P.A, P.B, P.C], names: 'ABC', box: { y0: 30 + tall(a.s), y1: 22 } };
  const base = (): Fig => new Fig(g, { labs: { BC: a.s, CA: b0.s }, angs: [{ a: 'ACB', right: true }], alt: `角 C が直角で、BC が ${T(a)}cm、CA が ${T(b0)}cm の直角三角形と、3辺に内側で接する円` });
  const rv = rmul(rsub(radd(a.v, b0.v), c.v), rq(Q(1, 2)));
  const ans = lenOf(rv);
  return {
    text: `直角をはさむ2辺が${T(a)}cm、${T(b0)}cmの直角三角形の内接円の半径`,
    ask: { text: `$∠C=90°$、$BC=${a.s}'cm'$、$CA=${b0.s}'cm'$ の直角三角形 $ABC$ の3辺に、内側で接する円がある。この円の半径 $r'cm'$ を求めよう。` },
    start: '内側で接する円の、半径 $r$ を求める',
    pic: () => base().at({}),
    solve() {
      const f = base(),
        b = steps();
      b.start([], { label: '問題の図', desc: 'まず、残りの辺 $AB$ から求める', goal: '内側で接する円の、半径 $r$ を求める', fig: f.at({}) });
      tri(b, f, { legs: ['BC', 'CA'], hyp: 'AB', v: { BC: a, CA: b0 }, label: '斜辺ABを求める', goal: '3辺の長さを、全部そろえる' });
      f.look = f.mix({ help: ['ID', 'IE'], names: 'ABCDEI', angs: [{ a: 'IDB', right: true }, { a: 'IEA', right: true }], labs: { BC: null, CA: null } });
      b.add(say('接点への半径をひくと、$C$ の角に**正方形**ができる'), {
        label: '接点に半径をひく', goal: '半径 $r$ を、図の中に書きこむ', desc: '接線と半径は垂直。3つの角が $90°$ で、となり合う辺がどちらも $r$ なので、1辺 $r$ の正方形',
        quiz: quiz('四角形 $IDCE$ は、どんな形？', '1辺が $r$ の正方形', [['ただの長方形で、辺の長さは決まらない', '$ID$ と $IE$ は、どちらも円の半径だよ'], ['ひし形で、角は $90°$ ではない', '接線と半径は、垂直に交わるよ']]),
        why: why('なぜ、正方形になるの？', '円の接線は、接点を通る半径に垂直。だから、$C$・$D$・$E$ の角は、どれも $90°$。', [{ fig: f.at({ fills: [{ p: 'IDCE', pen: 'd', fill: 0.3 }], labs: { CD: { v: 'r', pen: 'd' }, CE: { v: 'r', pen: 'd' } } }), note: '$ID=IE=r$ なので、4辺とも $r$' }], '半径は、いちばん短い辺の半分ではない。'),
        fig: f.set({ fills: [{ p: 'IDCE', pen: 'd', fill: 0.3 }], labs: { CD: { v: 'r', pen: 'd' }, CE: { v: 'r', pen: 'd' } } }),
      });
      /* 細長いときは、せまい CD の r を消す（CE の r は残る） */
      f.look = f.mix({ names: 'ABCDEFI', labs: { ...(x / y > 2.2 || y / x > 2.2 ? { CD: null } : {}), DB: { v: `${a.s}-r`, pen: 'a' }, EA: { v: `${b0.s}-r`, pen: 'c' }, AF: { v: `${b0.s}-r`, pen: 'c' }, FB: { v: `${a.s}-r`, pen: 'a' }, AB: null }, more: [{ s: 'DB', pen: 'a', w: 3 }, { s: 'FB', pen: 'a', w: 3 }, { s: 'EA', pen: 'c', w: 3 }, { s: 'AF', pen: 'c', w: 3 }] });
      b.add([eq('BF=BD', `${a.s}-r`), eq('AF=AE', `${b0.s}-r`)], {
        label: '等しい接線を使う', goal: '斜辺 $AB$ を、$r$ を使って表す', desc: '円の外の点からひいた2本の接線の長さは等しい',
        quiz: chooseVal('$BF$ の長さを表す式は、どれ？', M(`${a.s}-r`), [[M(`${a.s}+r`), '点 $D$ は、$BC$ の上にあるよ'], [M(`${b0.s}-r`), 'それは、$A$ からひいた接線の長さだよ'], [M(`${a.s}-2r`), '$CD$ は、半径1つ分だよ']]),
        why: why('なぜ、2本の接線は等しいの？', '$B$ から見ると、$BD$ と $BF$ は同じ円への接線。直角三角形 $BDI$ と $BFI$ が合同だから、等しい。', [{ fig: f.at({ help: ['IB', 'IF'] }), note: '$BI$ が共通で、$ID=IF$（半径）' }]),
        fig: f.at({}), fresh: true,
      });
      const sum = lenOf(radd(a.v, b0.v));
      b.group({ label: '方程式を解く', goal: '$AF+BF=AB$ から、$r$ を求める', desc: `$r=${ans.s}$`, quiz: chooseVal('$r$ の値は、どれ？', M(`r=${ans.s}`), [[M(`r=${lenOf(rmul(ans.v, rq(2))).s}`), '$2r$ のままではないかな。最後に2でわろう'], [M(`r=${half(x < y ? a : b0).s}`), '短いほうの辺の半分とは、かぎらないよ'], [M(`r=${half(c).s}`), 'それは、斜辺の半分。3つの頂点を通る円の半径だよ']]) });
      b.step(eq(`(${b0.s}-r)+(${a.s}-r)`, `#b{${c.s}}`), { label: '式を立てる', desc: '$AF$ と $BF$ を合わせると、斜辺 $AB$', fresh: true });
      b.step(eq(`${sum.s}-2r`, c.s), { label: '左辺をまとめる', desc: `$r$ は2つある` });
      b.step(eq('2r', `${sum.s}-${c.s}`), { label: '移項する', desc: `$-2r$ を右辺へ、$${c.s}$ を左辺へ移して、左右を入れかえる` });
      const two = rMx(rsub(sum.v, c.v));
      if (two !== `${sum.s}-${c.s}`) b.step(eq('2r', two), { label: '計算する', desc: `$${sum.s}-${c.s}=${two}$` });
      b.step(eq('r', ans.s), { label: '両辺を2でわる', desc: '半径が分かった', fig: f.set({ labs: { CD: { v: 'r', pen: 'e' } } }) });
          return b.done({ answer: `$r=${ans.s}$（$'cm'$）`, check: `円の中心と3つの頂点を結ぶと、高さが $r$ の三角形3つに分かれる。面積の合計は $[1/2]×r×(${b0.s}+${a.s}+${c.s})$ で、${ap((r * (x + y + z)) / 2)}。もとの三角形の面積 $[1/2]×${a.s}×${b0.s}$ と同じになる。`, doneGoal: '内側の円の半径が分かった！' });
    },
  };
}
function coneJob(a: Len, h: Len): Job {
  const A = ratOf(a, '底面の半径'),
    H0 = ratOf(h, '高さ');
  const l = hypOf(a, h);
  if (!isRat(l)) throw new UserError(`この数だと、母線の長さが ${T(l)} となり、中学で習う形の答えになりません。3 と 4、5 と 12、6 と 8 のような組にしてください`);
  const L = l.v[0].c;
  const [x, y, z] = [N(a), N(h), N(l)];
  if (y / x > 4 || x / y > 4) throw new UserError('底面の半径と高さがちがいすぎて、図にかけません。もう少し近い長さにしてください');
  const rq0 = qdiv(qmul(A, H0), qadd(A, L)),
    r = (x * y) / (x + z);
  const S = qmul(A, H0),
    per = qmul(Q(2), qadd(A, L));
  const P: Record<string, P2> = { A: [0, y], B: [-x, 0], C: [x, 0], H: [0, 0], I: [0, r] };
  const g: Geo = { P, segs: ['AB', 'BC', 'CA'], names: 'ABC', h: 224, box: { y0: 34, y1: 22 } };
  const base = (): Fig => new Fig(g, { circs: [{ c: 'I', r }], help: ['AH'], names: 'ABCH', labs: { HC: a.s, AH: h.s }, angs: [{ a: 'AHC', right: true }], alt: `底面の半径 ${T(a)}cm、高さ ${T(h)}cm の円錐を、頂点と底面の中心を通る平面で切った切り口。二等辺三角形 ABC に、円がちょうど入っている` });
  const Sm = nMx(S),
    ans = num(rq0);
  return {
    text: `底面の半径${T(a)}cm、高さ${T(h)}cmの円錐にちょうど入る球の半径`,
    ask: { text: `底面の半径 ${cm(a.s)}、高さ ${cm(h.s)} の円錐に、球がちょうど入っている（底面と側面に接する）。球の半径 $r'cm'$ を求めよう。図は、頂点を通るまん中の切り口。` },
    start: '切り口の図で、球の半径 $r$ を求める',
    pic: () => base().at({}),
    solve() {
      const f = base(),
        b = steps();
      b.start([], { label: 'まん中の切り口', desc: '円錐の切り口は二等辺三角形、球の切り口は円になる', goal: '切り口の図で、球の半径 $r$ を求める', fig: f.at({}) });
      tri(b, f, { legs: ['HC', 'AH'], hyp: 'CA', v: { HC: a, AH: h }, name: { CA: 'AC' }, label: '母線ACを求める', goal: '切り口の三角形の、3辺をそろえる' });
      f.look = f.mix({ labs: { AB: l.s, AH: null, HC: null, BC: { v: nMx(qmul(A, Q(2))), dim: 22 } }, hide: ['AH'], names: 'ABC' });
      b.add(eq('\\S', `[1/2]×${nMx(qmul(A, Q(2)))}×${h.s}=${Sm}`), {
        label: '三角形の面積', goal: '切り口の三角形の面積を求める', desc: '底辺は、底面の直径。高さは、円錐の高さ', fig: f.at({ fills: [{ p: 'ABC', pen: 'b' }] }), fresh: true,
        quiz: chooseVal('$△ABC$ の面積は、どれ？', M(Sm), [[M(nMx(qdiv(S, Q(2)))), '底辺は、半径ではなく直径だよ'], [M(nMx(qmul(S, Q(2)))), '三角形なので、半分にしよう']]),
        why: why('なぜ、面積を使うの？', '円の中心と3つの頂点を結ぶと、どの三角形も**高さが $r$** になる。だから、面積から $r$ が出る。', [{ fig: f.at({ more: [{ s: 'IA', pen: 'b', dash: true }, { s: 'IB', pen: 'b', dash: true }, { s: 'IC', pen: 'b', dash: true }], fills: [{ p: 'IAB', pen: 'a' }, { p: 'IBC', pen: 'c' }, { p: 'ICA', pen: 'd' }] }), note: '3つの三角形の底辺は、もとの三角形の3辺' }]),
      });
      const cutF = f.set({ more: [{ s: 'IA', pen: 'b', dash: true }, { s: 'IB', pen: 'b', dash: true }, { s: 'IC', pen: 'b', dash: true }], fills: [{ p: 'IAB', pen: 'a' }, { p: 'IBC', pen: 'c' }, { p: 'ICA', pen: 'd' }], names: 'ABCI' });
      b.add(eq('\\S', `[1/2]×(${l.s}+${l.s}+${nMx(qmul(A, Q(2)))})×r`), { label: '3つに分けて表す', goal: '同じ面積を、$r$ を使って表す', desc: '高さが $r$ の三角形3つ分。底辺をまとめて、周の長さにする', fig: cutF, fresh: true, why: why('底辺を、まとめてたしていいの？', '高さが同じ三角形は、底辺をつなげて1つの三角形と見ても、面積が変わらない。', [{ lines: ctr(`[1/2]×${l.s}×r+[1/2]×${l.s}×r+[1/2]×${nMx(qmul(A, Q(2)))}×r`), note: '$[1/2]×r$ でくくると、上の式になる' }]), quiz: quiz('3つの三角形に共通な長さは？', '高さ $r$', [['底辺の長さ', '底辺は、もとの三角形の3辺だよ'], ['まわりの長さ', '円の中心から、3つの辺までの距離に注目しよう']]) });
      b.group({ label: '方程式を解く', goal: '2通りの面積を等しいとおいて、$r$ を求める', desc: `$r=${ans.s}$`, quiz: chooseVal('$r$ の値は、どれ？', M(`r=${ans.s}`), [[M(`r=${nMx(qdiv(S, per))}`), '$[1/2]$ をかけるのを、わすれていないかな'], [M(`r=${nMx(qdiv(H0, Q(2)))}`), '高さの半分とは、かぎらないよ'], [M(`r=${nMx(qdiv(A, Q(2)))}`), '底面の半径の半分とは、かぎらないよ']]) });
      b.step(eq(`[1/2]×${nMx(per)}×r`, Sm), { label: '等しいとおく', desc: `周の長さは $${nMx(per)}$`, fresh: true });
      b.step(eq(`${nMx(qdiv(per, Q(2)))}r`, Sm), { label: '左辺を計算する', desc: `$[1/2]×${nMx(per)}=${nMx(qdiv(per, Q(2)))}$` });
      b.step(eq('r', ans.s), { label: '係数でわる', desc: `両辺を $${nMx(qdiv(per, Q(2)))}$ でわる`, fig: f.at({}) });
      return b.done({ answer: `$r=${ans.s}$（$'cm'$）`, check: `球の直径 $${nMx(qmul(rq0, Q(2)))}$ は、円錐の高さ $${h.s}$ より短い。半径も、底面の半径 $${a.s}$ より短いので、ちゃんと中に入る。`, doneGoal: 'ちょうど入る球の半径が分かった！' });
    },
  };
}
const inc: Part1 = {
  kind: { k: 'inc', name: '内側で接する円', group: G, sub: '直角三角形・円錐に入る球', form: '{a} が\n{0} cm と {1} cm のとき、\nちょうど入る円（球）の半径は？', f: [LF('1つめの長さ'), LF('2つめの長さ')], o: [{ name: '図の形', items: [{ v: 'tri', t: '直角三角形の、直角をはさむ2辺' }, { v: 'cone', t: '円錐の、底面の半径と高さ' }] }], ex: [vals('inc', [5, 12], ['tri']), vals('inc', [3, 4], ['cone']), vals('inc', [4, 4], ['tri'])], preview: (v) => inc.read(v).pic!() },
  read: (v) => {
    const a = rLen(v, 0, '1つめの長さ', { max: 300 }),
      b = rLen(v, 1, '2つめの長さ', { max: 300 });
    return rOpt(v, 0, ['tri', 'cone']) === 'tri' ? incJob(a, b) : coneJob(a, b);
  },
};

export const CIRCLE: Part1[] = [chord, tan, ctan, semi, bow, inc];
