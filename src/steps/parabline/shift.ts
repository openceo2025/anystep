/* 面積の2等分と、等積変形。
 *   half △OAB を2等分する直線（O・A・B を通る／AB と y 軸の交点 C を通る）
 *   eqa △PAB＝△OAB となる点 P　twice 面積が □ 倍になる点 P
 * 2等分は「向かいの辺の中点」、等積変形は「底辺に平行な直線」。どちらも、底辺と高さの話にもどせる。 */
import { Q, Q0, Q1, qabs, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import { steps, why, type Builder } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { quadOf } from '../../kit/quad.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rOpt, vals, type Vals } from '../../kit/vals.ts';
import { nMx, qnum, sMx } from '../../math/num.ts';
import { AF, NUM, O, alt, areaQ, ask, askL, askN, askP, askW, cross, differ, lnMx, lt, midQ, nP, notO, onP, paMx, parallel, rA, rQ, rX, rootsOf, side, suN, tPa, through, tooBig, vert, yAt, type Ln, type Mod, type Pt } from './base.ts';
import { Board, type Cx, type Part } from './board.ts';
import { HALF, axisHand, lineHand, midHand, parHand, sHalf, slopeLine, stairOf } from './hands.ts';
import { abLine, cutC, oabArea, triLook, tx } from './area.ts';
import { crossHand, cxOf, finish, suP, suPt, xMarks, yHand } from './para.ts';
import { whyMedian, whySlide, whySlope } from './whys.ts';

/** 線分 a の中に、b と等しい割合があるかなどの、たしかめに使う面積 */
const S3 = (p: Pt, q: Pt, r: Pt): string => nMx(areaQ(p, q, r));

/* ---- 2等分 ---- */

interface HalfP {
  k: 'half';
  a: Rat;
  p: Rat;
  q: Rat;
  at: 'o' | 'a' | 'b' | 'c';
}
const ptsOf = (t: { a: Rat; p: Rat; q: Rat }): [Pt, Pt] => [onP(t.a, t.p), onP(t.a, t.q)];
const baseCx = (t: { a: Rat; p: Rat; q: Rat }, see: Pt[] = []): Cx => {
  const [A, B] = ptsOf(t);
  const cx = cxOf(t.a, [['A', t.p], ['B', t.q]], { see: [[Q0, through(A, B).b], ...see], later: (g) => g.line('_', through(A, B)) });
  return cx.put('tri', triLook(cx, [O, A, B])).put('dO', cx.bd.dot('O', O, { v: '' }));
};
const head = (t: { a: Rat; p: Rat; q: Rat }): string => `放物線 $${paMx(t.a)}$ の上に、2点 $A$、$B$ がある。$x$ 座標は、$A$ が $${nMx(t.p)}$、$B$ が $${nMx(t.q)}$。`;
const startLine = (t: { a: Rat; p: Rat; q: Rat }) => ctr(`${paMx(t.a)}"、A の "x"座標 "${nMx(t.p)}"、B の "x"座標 "${nMx(t.q)}`);
const goAB = (b: Builder, cx: Cx, t: { a: Rat; p: Rat; q: Rat }): Pt[] => {
  cx.put('xs', xMarks(cx, [['A', t.p], ['B', t.q]]));
  return yHand(b, cx, t.a, [{ n: 'A', x: t.p }, { n: 'B', x: t.q }]);
};
export const halfMod: Mod<HalfP> = {
  kind: {
    k: 'half',
    name: '面積を2等分する直線',
    group: '2等分・等積変形',
    sub: 'O、A、B などを通る直線',
    form: '放物線 $y=$ {0} $x^2$ の上の2点\nA（x 座標 {1}）\nB（x 座標 {2}）\n{a} を通り、\n△OAB の面積を2等分する直線',
    f: [AF, { name: 'A の x 座標', ...NUM }, { name: 'B の x 座標', ...NUM }],
    o: [
      {
        name: '通る点',
        items: [
          { v: 'o', t: '原点 O' },
          { v: 'a', t: '点 A' },
          { v: 'b', t: '点 B' },
          { v: 'c', t: 'AB と y軸の交点 C' },
        ],
      },
    ],
    ex: [vals('half', [1, -1, 3], ['o']), vals('half', ['[1/2]', -2, 4], ['a']), vals('half', [1, -1, 3], ['c'])],
  },
  read(v: Vals) {
    const a = rA(v, 0),
      [p, q] = [rX(v, 1, 'A', a), rX(v, 2, 'B', a)],
      at = rOpt(v, 0, ['o', 'a', 'b', 'c']);
    notO(p, 'A', '三角形ができません');
    notO(q, 'B', '三角形ができません');
    differ(p, q, 'A', 'B');
    if (at === 'c' && p.n > 0 === q.n > 0) throw new UserError('A と B が y 軸の同じがわにあると、点 C が辺 AB の上にありません。A と B の x 座標を、負の数と正の数にするか、通る点をほかの点にしてください');
    return { k: 'half', a, p, q, at };
  },
  text: (t) => `${tPa(t.a)}（x＝${tx(t.p)}、${tx(t.q)}）の△OABを2等分、${t.at.toUpperCase()}を通る`,
  ask: (t) => ({ text: `${head(t)}${t.at === 'c' ? '直線 $AB$ と $y$ 軸の交点を $C$ とする。点 $C$' : t.at === 'o' ? '原点 $O$' : `点 $${t.at.toUpperCase()}$`} を通り、$△OAB$ の面積を2等分する直線の式を求めよう。` }),
  start: () => '△OAB の面積を2等分する直線の式を求める',
  fig0: (t) => {
    const cx = baseCx(t);
    const l = through(...ptsOf(t));
    if (t.at === 'c') cx.put('dC', cx.bd.dot('C', [Q0, l.b], { v: 'C', pen: 'e' }));
    else if (t.at !== 'o') cx.put(`d${t.at.toUpperCase()}`, cx.bd.dot(t.at.toUpperCase(), ptsOf(t)[t.at === 'a' ? 0 : 1], { v: t.at.toUpperCase(), pen: 'e' }));
    else cx.put('dO', cx.bd.dot('O', O, { v: '', pen: 'e' }));
    return cx.fig('放物線の上の2点 A、B と原点 O の三角形', xMarks(cx, [['A', t.p], ['B', t.q]]));
  },
  solve(t): KitSolution {
    const b = steps(),
      cx = baseCx(t);
    b.start(startLine(t), { label: '図を見る', goal: this.start(t), desc: `色のついた $△OAB$ を、${t.at === 'c' ? '辺 $AB$ の上の点 $C$' : `頂点 $${t.at.toUpperCase()}$`} を通る直線で、同じ面積に分ける`, fig: this.fig0(t) });
    const [A, B] = goAB(b, cx, t);
    if (t.at === 'c') return halfC(b, cx, t, A, B);
    const [V, P, R, nV, nP1, nR]: [Pt, Pt, Pt, string, string, string] = t.at === 'o' ? [O, A, B, 'O', 'A', 'B'] : t.at === 'a' ? [A, O, B, 'A', 'O', 'B'] : [B, O, A, 'B', 'O', 'A'];
    const s = side(nP1, nR),
      M = midQ(P, R);
    b.add(ctr(`"直線は、" ${s} "の中点 "M" を通る"`), {
      label: '通る点を決める',
      goal: `${nV} のほかに、もう1つ通る点を見つける`,
      desc: `頂点 $${nV}$ を通る直線が、向かいの辺 $${s}$ の**まん中**を通れば、面積が2等分される`,
      fig: cx.fig(`頂点 ${nV} と、辺 ${s} の中点`, [cx.bd.seg('md', V, M, { pen: 'e', dash: true, w: 2.4, hot: true }), cx.bd.seg('mh1', P, M, { pen: 'b', w: 3.2, tick: 1 }), cx.bd.seg('mh2', M, R, { pen: 'b', w: 3.2, tick: 1 })], cx.bd.dot('M', M, { v: 'M', pen: 'e' })),
      fresh: true,
      why: whyMedian(V, P, R, [nV, nP1, nR]),
      quiz: askW(`点 $${nV}$ を通る直線が $△OAB$ を2等分するのは、いつ？`, `辺 $${s}$ の中点を通るとき`, [
        [`辺 $${s}$ に垂直なとき`, '垂直に交わっても、左右の底辺の長さが等しいとはかぎらないよ'],
        nV === 'O' ? ['辺 $AB$ と $y$ 軸の交点を通るとき', '$y$ 軸で分けた2つの三角形の高さは、等しいかな'] : [`辺 $${s}$ と $y$ 軸の交点を通るとき`, 'その点は、辺のまん中かな'],
        [`角 $${nV}$ を2等分するとき`, '角が同じでも、面積が同じとはかぎらないよ'],
      ].filter((x) => !(nV === 'O' && !qadd(t.p, t.q).n && x[0].includes('垂直')) && !(nV === 'O' && !qadd(t.p, t.q).n)) as [string, string][]),
    });
    midHand(b, cx, { P, Q: R, nP: nP1, nQ: nR });
    const l = lineHand(b, cx, { P: V, Q: M, nP: nV, nQ: 'M', name: `直線 ${nV === 'O' ? 'OM' : `${nV}M`}`, id: 'ans', pen: 'e', more: t.at === 'o' ? [[through(A, B), 'それは、直線 $AB$ の式だよ']] : [] });
    cx.put('u1', cx.bd.fill('u1', [V, P, M], { pen: 'a', fill: 0.3 })).put('u2', cx.bd.fill('u2', [V, M, R], { pen: 'e', fill: 0.2 }));
    return finish(b, cx, {
      answer: `$${lnMx(l)}$${l.h && !l.h.n ? '（$y$ 軸）' : ''}`,
      check: `$△${nV}${nP1}M$ の面積は $${S3(V, P, M)}$、$△${nV}${nR}M$ の面積も $${S3(V, R, M)}$。合わせると、$△OAB$ の面積 $${S3(O, A, B)}$ になる！`,
      doneGoal: '面積を2等分する直線が求められた！',
    });
  },
};
/** 辺 AB の上の点 C を通って2等分する */
function halfC(b: Builder, cx: Cx, t: HalfP, A: Pt, B: Pt): KitSolution {
  const l = abLine(b, cx, t.a, A, B),
    C: Pt = [Q0, l.b],
    [hA, hB] = [qabs(A[0]), qabs(B[0])];
  if (qeq(hA, hB)) {
    cutC(b, cx, l);
    const w = why('なぜ、y 軸で2等分になるの？', '放物線は、$y$ 軸について対称。$A$ と $B$ も左右対称なので、**$C$ は $AB$ の中点**で、向かいの頂点は $O$。', [{ fig: cx.fig('y 軸の左右は、同じ形', [cx.bd.fill('u1', [O, A, C], { pen: 'a', fill: 0.3 }), cx.bd.fill('u2', [O, B, C], { pen: 'e', fill: 0.2 })]), note: '$y$ 軸で折ると、左右の三角形がぴったり重なる' }]);
    cx.put('u1', cx.bd.fill('u1', [O, A, C], { pen: 'a', fill: 0.3 })).put('u2', cx.bd.fill('u2', [O, B, C], { pen: 'e', fill: 0.2 }));
    b.add(ctr('x=0'), { label: 'y 軸が2等分する', goal: 'C を通る直線で、左右の面積が同じになるものを見つける', desc: '$C$ は $AB$ のちょうどまん中。$C$ と $O$ を通る $y$ 軸が、面積を2等分する。$y$ 軸の式は $x=0$', fig: cx.fig('y 軸で左右に2等分', cx.bd.line('ans', vert(0), { pen: 'e', w: 3, hot: true })), why: w, fresh: true, quiz: askW('左右の面積が同じになる直線は、どれ？', '$y$ 軸', [['直線 $AB$', 'それは、三角形の辺だよ'], ['$x$ 軸', '$x$ 軸は、$C$ を通るかな'], ['直線 $OB$', '$C$ を通る直線を、さがしているよ']]) });
    return finish(b, cx, { answer: '$x=0$（$y$ 軸）', check: `$△OAC$ も $△OBC$ も、面積は $${S3(O, A, C)}$。同じ面積になっている！`, doneGoal: '面積を2等分する直線が求められた！' });
  }
  const S = oabArea(b, cx, A, B, l, { short: true, goal: 'まず、△OAB の面積と、C で分けた左右の面積を知る' }),
    big = lt(hA, hB) ? 'B' : 'A',
    [G, H] = big === 'B' ? [B, A] : [A, B],
    small = big === 'B' ? 'A' : 'B',
    Ss = areaQ(O, H, C),
    half = qmul(HALF, S),
    rest = qsub(half, Ss),
    OC = qabs(l.b),
    h = qdiv(qmul(Q(2), rest), OC),
    dx = G[0].n < 0 ? qneg(h) : h,
    og = through(O, G),
    D: Pt = [dx, yAt(og, dx)];
  cx.put('h1', []).put('h2', []);
  b.group({
    label: '足りない面積を求める',
    goal: `△OAB の半分になるには、あとどれだけ必要かを求める`,
    desc: `半分は $${nMx(half)}$。$△O${small}C$ は $${nMx(Ss)}$ なので、あと $${nMx(rest)}$`,
    quiz: askN(`$C$ を通る直線の片がわを $${nMx(half)}$ にするには、$△O${small}C$ に、あとどれだけたす？`, rest, [
      [half, `$△O${small}C$ の面積 $${nMx(Ss)}$ は、もう入っているよ`],
      [qsub(areaQ(O, G, C), half), '左右のどちらの面積を使ったか、見直そう'],
      [qsub(areaQ(O, G, C), Ss), '左右の差を、ぜんぶ動かすと、こんどは反対がわが小さくなるよ'],
    ]),
  });
  b.step(ctr(`${nMx(S)}÷2=${nMx(half)}"、"${nMx(half)}-${nMx(Ss)}=${nMx(rest)}`), { label: '半分との差', desc: `$△O${small}C$（$${nMx(Ss)}$）に、$${nMx(rest)}$ をたすと、ちょうど半分の $${nMx(half)}$`, fig: cx.fig(`△O${small}C に、少したして半分にする`, [cx.bd.fill('u1', [O, C, D], { pen: 'c', fill: 0.4, line: true, hot: true })]), fresh: true, why: why('なぜ、面積をたして考えるの？', `$y$ 軸で分けると、$△O${small}C$ のほうが小さい。だから、直線を**大きいほうへかたむけて**、足りない分をうめる。`, [{ play: [cx.fig('y 軸で分けたとき', cx.bd.line('ans', vert(0), { pen: 'e', w: 2.4 })), cx.fig('直線をかたむけて、足りない分をうめる', [cx.bd.fill('u1', [O, C, D], { pen: 'c', fill: 0.4, line: true }), cx.bd.seg('ans2', C, D, { pen: 'e', w: 3 })])], ms: 1300, note: '#c{緑}の三角形が、足りない分。$OC$ が底辺になっている' }]) });
  b.step(ctr(`[1/2]×${nMx(OC)}×h=${nMx(rest)}"、"h=${nMx(h)}`), { label: '高さを求める', desc: `$OC=${nMx(OC)}$ を底辺とみて、面積が $${nMx(rest)}$ になる高さを求める`, fig: cx.fig(`△OCD の高さは ${alt(nMx(h))}`, [cx.bd.fill('u1', [O, C, D], { pen: 'c', fill: 0.3, line: true }), ...cx.bd.bar('hd', [Q0, D[1]], D, nMx(h), { pen: 'b', w: 3.4, hot: true })]), fresh: true });
  cx.del('t1', 't2', 'vd', 'h1', 'h2');
  cx.put('og', cx.bd.seg('og', O, G, { pen: 'g', w: 2 })).put('dD', cx.bd.dot('D', D, { pen: 'e' }));
  b.group({ label: '辺の上の点 D を求める', goal: `辺 O${big} の上で、x 座標が分かる点 D を求める`, desc: `$D$ の $x$ 座標は $${nMx(dx)}$。直線 $O${big}$ の式に入れて、$y$ 座標も求める`, quiz: askP('点 $D$ の座標は、どれ？', D, [[[qneg(dx), D[1]], `$D$ は、$y$ 軸のどちらがわにあるかな`], [midQ(O, G), `それは、$O${big}$ の中点だよ。$C$ は頂点ではないので、中点を通っても2等分にはならないよ`]]) });
  b.step(ctr(`"直線 "O${big}": "${lnMx(og)}`), { label: `直線 O${big} の式`, desc: `原点と $${nP(big, G)}$ を通るので、傾きは $${nMx(G[1])}÷${G[0].n < 0 ? `(${nMx(G[0])})` : nMx(G[0])}=${nMx(og.a)}$`, fig: cx.fig(`辺 O${big} の上の点 D`, [cx.bd.seg('og', O, G, { pen: 'g', w: 3.4, hot: true })]), fresh: true });
  b.step(ctr(`x=${nMx(dx)}" → "y=${nMx(D[1])}"、"${nP('D', D)}`), { label: 'D の座標', desc: `高さが $${nMx(h)}$ なので、$x$ 座標は $${nMx(dx)}$`, fresh: true, fig: cx.fig(`点 ${alt(nP('D', D))}`, cx.bd.dot('D', D, { pen: 'e', hot: true })) });
  const ans = lineHand(b, cx, { P: C, Q: D, nP: 'C', nQ: 'D', name: '直線 CD', id: 'ans', pen: 'e' });
  return finish(b, cx, { answer: `$${lnMx(ans)}$`, check: `大きいほうの $△${big}CD$ の面積は、$△O${big}C-△OCD=${nMx(areaQ(O, G, C))}-${nMx(rest)}=${nMx(areaQ(G, C, D))}$。ちょうど、$△OAB$ の半分になっている！`, doneGoal: '面積を2等分する直線が求められた！' });
}

/* ---- 等積変形 ---- */

interface EqaP {
  k: 'eqa';
  a: Rat;
  p: Rat;
  q: Rat;
  on: 'p' | 'all' | 'y' | 'x';
}
/** O の反対がわの平行線（切片は 2倍） */
const farLn = (l: Ln, k: Rat = Q1): Ln => ({ a: l.a, b: qmul(l.b, qadd(Q1, k)) });
/** 平行線と放物線の交点（√ のときもふくむ） */
const farXs = (a: Rat, l: Ln): number[] => rootsOf(quadOf(a, qneg(l.a), qneg(l.b))).map(suN);
const eqaCx = (t: EqaP): Cx => {
  const l = through(...ptsOf(t)),
    f = farLn(l),
    A = qnum(t.a);
  const cx = baseCx(t, t.on === 'x' ? [cross(f, { a: Q0, b: Q0 })!, [Q0, f.b]] : t.on === 'y' ? [[Q0, f.b]] : [onP(t.a, qadd(t.p, t.q))]);
  if (t.on !== 'all') return cx;
  const xs = farXs(t.a, f).map((x): readonly [number, number] => [x, A * x * x]);
  const bd = cxOf(t.a, [['A', t.p], ['B', t.q]], { see: [...xs, [Q0, f.b], onP(t.a, qadd(t.p, t.q))], later: (g) => [...g.line('_', l), ...g.line('_2', f)] });
  return bd.put('tri', triLook(bd, [O, ...ptsOf(t)])).put('dO', bd.bd.dot('O', O, { v: '' }));
};
/** 「AB から O と同じだけはなれた、反対がわの線」のわけ。y 軸の上で考える */
function whyFar(l: Ln, A: Pt, B: Pt, k: Rat): Why {
  const C: Pt = [Q0, l.b],
    E: Pt = [Q0, farLn(l, k).b],
    bd = new Board([O, A, B, E], { h: 215 }),
    one = qeq(k, Q1);
  const dots = [...bd.dot('A', A, { v: 'A' }), ...bd.dot('B', B, { v: 'B' }), ...bd.dot('C', C, { v: 'C', pen: 'c' }), ...bd.dot('E', E, { v: 'E', pen: 'e' })];
  const f1 = bd.scene([bd.fill('t', [O, A, B], { pen: 'a', fill: 0.26, line: true }), bd.seg('v1', O, C, { pen: 'c', w: 4 }), ...dots], '三角形 OAB。y 軸の上の OC が底辺'),
    f2 = bd.scene([bd.fill('t', [E, A, B], { pen: 'e', fill: 0.24, line: true }), bd.seg('v1', C, E, { pen: 'c', w: 4 }), ...dots], '三角形 EAB。y 軸の上の CE が底辺');
  return why(
    one ? 'なぜ、反対がわにもあるの？' : `なぜ、y 軸の上で ${tx(k)} 倍するの？`,
    `$y$ 軸で分けて考える。$△EAB$ の底辺は $CE$、$△OAB$ の底辺は $OC$。**高さはどちらも同じ**なので、面積の比は $CE:OC$。`,
    [{ play: [f1, f2, f1, f2], ms: 1200, note: one ? '$CE=OC$ なら、底辺も高さも同じ。だから、面積も同じ' : `$CE$ を $OC$ の $${nMx(k)}$ 倍にすれば、面積も $${nMx(k)}$ 倍` }],
    '$E$ の $y$ 座標は、$CE$ の長さそのものではないよ。$C$ から進んだ先の座標を求めよう。',
  );
}
/** y 軸の上の点 E（C から、O と反対がわへ OC の k 倍）と、E を通る平行線 */
function farHand(b: Builder, cx: Cx, l: Ln, A: Pt, B: Pt, k: Rat, o: { line: boolean; nE: string }): Ln {
  const { bd } = cx,
    C: Pt = [Q0, l.b],
    f = farLn(l, k),
    E: Pt = [Q0, f.b],
    oc = qabs(l.b),
    one = qeq(k, Q1),
    ce = qmul(oc, k),
    n = o.nE;
  b.group({
    label: `y 軸の上の点 ${n} を求める`,
    goal: one ? `AB の反対がわで、面積が同じになる点を y 軸の上に見つける` : `AB の反対がわで、面積が ${tx(k)} 倍になる点を y 軸の上に見つける`,
    desc: `$C${n}=${one ? 'OC' : `${nMx(k)}×OC`}=${nMx(ce)}$ となるように、$${n}$ をとる。$${nP(n, E)}$`,
    quiz: askP(`点 $${n}$ の座標は、どれ？`, E, [
      !one && [[Q0, qmul(l.b, k)], `$C$ から $${nMx(ce)}$ だけ進んだ所だよ。$O$ から数えていないかな`],
      [[Q0, qmul(l.b, qsub(Q1, k))], '$AB$ をはさんで、$O$ と反対がわに進もう'],
      [[f.b, Q0], '$y$ 軸の上の点は、$x$ 座標が $0$ だよ'],
      one && [[Q0, l.b], 'それは $C$。$△CAB$ は、つぶれてしまうよ'],
    ]),
  });
  b.step(eq(`C${n}`, one ? `OC=#c{${nMx(ce)}}` : `${nMx(k)}×OC=${nMx(k)}×${nMx(oc)}=#c{${nMx(ce)}}`), { label: `C${n} の長さ`, desc: `$C$ は $AB$ と $y$ 軸の交点。$y$ 軸の上の底辺が${one ? '同じなら、面積も同じ' : ` $${nMx(k)}$ 倍なら、面積も $${nMx(k)}$ 倍`}`, fig: cx.fig(`OC と C${n} をくらべる`, bd.bar('v1', O, C, nMx(oc), { pen: 'c', w: 4 }), bd.bar('v2', C, E, nMx(ce), { pen: 'e', w: 4, hot: true })), fresh: true, why: whyFar(l, A, B, k) });
  cx.put(`d${n}`, bd.dot(n, E, { pen: 'e' }));
  b.step(ctr(`${nMx(l.b)}${sMx(qmul(l.b, k))}=${nMx(f.b)}"、"${nP(n, E)}`), { label: `${n} の座標`, desc: `$C$ から、$O$ と反対のほうへ $${nMx(ce)}$ 進む`, fig: cx.fig(`点 ${alt(nP(n, E))}`, [bd.fill('n1', [E, A, B], { pen: 'e', fill: 0.18, line: true, w: 1.6 })]), fresh: true });
  if (o.line) {
    cx.put('m2', bd.line('m2', f, { pen: 'e', dash: true, w: 2.2 }));
    b.add(ctr(lnMx(f)), { label: `${n} を通る平行線の式`, goal: `${n} を通り、AB に平行な直線の式をつくる`, desc: `傾きは $AB$ と同じ $${nMx(l.a)}$、切片は $${nMx(f.b)}$。この線の上なら、どこでも高さが同じ`, fig: cx.fig(`${n} を通り、AB に平行な直線`), fresh: true, quiz: askL('平行線の式は、どれ？', f, [[l, 'それは直線 $AB$ の式だよ'], l.a.n !== 0 && [{ a: qneg(l.a), b: f.b }, '平行な直線は、傾きが同じだよ']]) });
  }
  return f;
}
export const eqaMod: Mod<EqaP> = {
  kind: {
    k: 'eqa',
    name: '面積が等しくなる点',
    group: '2等分・等積変形',
    sub: '△PAB＝△OAB の点 P',
    form: '放物線 $y=$ {0} $x^2$ の上の2点\nA（x 座標 {1}）\nB（x 座標 {2}）\n△PAB＝△OAB となる\n{a} の点 P',
    f: [AF, { name: 'A の x 座標', ...NUM }, { name: 'B の x 座標', ...NUM }],
    o: [
      {
        name: '点 P のある所',
        items: [
          { v: 'p', t: '放物線の上（O と同じがわ）' },
          { v: 'all', t: '放物線の上（ぜんぶ）' },
          { v: 'y', t: 'y軸の上' },
          { v: 'x', t: 'x軸の上' },
        ],
      },
    ],
    ex: [vals('eqa', [1, -1, 3], ['p']), vals('eqa', ['[1/2]', -2, 4], ['y']), vals('eqa', [1, -2, 3], ['all'])],
    note: 'P は、原点 O とはちがう点',
  },
  read(v: Vals) {
    const a = rA(v, 0),
      [p, q] = [rX(v, 1, 'A', a), rX(v, 2, 'B', a)],
      on = rOpt(v, 0, ['p', 'all', 'y', 'x']);
    notO(p, 'A', '三角形ができません');
    notO(q, 'B', '三角形ができません');
    differ(p, q, 'A', 'B');
    const l = through(onP(a, p), onP(a, q)),
      f = farLn(l);
    if (!l.a.n && on === 'p') throw new UserError('AB が x 軸に平行なので、O を通る平行線は x 軸になります。放物線とは原点でふれるだけなので、P がありません。x 座標を変えるか、「放物線の上（ぜんぶ）」をえらんでください');
    if (!l.a.n && on === 'x') throw new UserError('AB が x 軸に平行なので、平行線と x 軸の交点が1つに決まりません。x 座標を変えるか、「y軸の上」をえらんでください');
    if (on === 'x') tooBig([cross(f, { a: Q0, b: Q0 })!], '点 P');
    if (on === 'p' || on === 'all') tooBig([onP(a, qadd(p, q))], '点 P');
    if (on === 'all') {
      const r = rootsOf(quadOf(a, qneg(f.a), qneg(f.b)));
      if (!r.length && !l.a.n) throw new UserError('条件に合う点 P がありません。A と B の x 座標を、負の数と正の数にしてください');
      if (l.a.n && r.some((x) => x.c.n)) throw new UserError('AB の反対がわの点の座標に √ が出て、とても長い計算になります。点 P のある所を「放物線の上（O と同じがわ）」にするか、y＝x² で A が −2、B が 3 のような数にしてください');
      if (r.some((x) => Math.abs(suN(x)) > 40 || x.p.d > 40 || x.c.d > 40 || Math.abs(qnum(a)) * suN(x) ** 2 > 250)) throw new UserError('点 P が、原点からとても遠くなります。もう少し小さい数にしてください');
    }
    return { k: 'eqa', a, p, q, on };
  },
  text: (t) => `${tPa(t.a)}（x＝${tx(t.p)}、${tx(t.q)}）で△PAB＝△OAB、P は${t.on === 'x' ? 'x軸' : t.on === 'y' ? 'y軸' : '放物線'}上`,
  ask: (t) => ({
    text: `${head(t)}${{ p: `直線 $AB$ について $O$ と同じがわの、放物線の上に`, all: '放物線の上に', y: '$y$ 軸の上に', x: '$x$ 軸の上に' }[t.on]}点 $P$ をとって、$△PAB$ の面積を $△OAB$ と等しくする。$P$ の座標を${t.on === 'all' ? '、ぜんぶ' : ''}求めよう。ただし、$P$ は原点 $O$ とはちがう点とする。`,
  }),
  start: () => '△OAB と面積が等しくなる点 P を求める',
  fig0: (t) => {
    const cx = eqaCx(t);
    return cx.fig('放物線の上の2点 A、B と原点 O の三角形', [cx.bd.seg('bs', ...ptsOf(t), { pen: 'b', w: 4 })], xMarks(cx, [['A', t.p], ['B', t.q]]));
  },
  solve(t): KitSolution {
    const b = steps(),
      cx = eqaCx(t),
      { bd } = cx,
      { a, on } = t;
    b.start(startLine(t), { label: '図を見る', goal: this.start(t), desc: '$△OAB$ と $△PAB$ は、底辺 $AB$（#b{だいだい}）が共通。だから、**高さが同じ**になる点をさがす', fig: this.fig0(t) });
    const [A, B] = goAB(b, cx, t);
    const l = through(A, B),
      par = parallel(l, O),
      same = on === 'p' || (on === 'all' && l.a.n !== 0);
    cx.put('bs', bd.seg('bs', A, B, { pen: 'b', w: 4 }));
    const list: string[] = [],
      nums: Pt[] = [];
    if (on === 'all') {
      abLine(b, cx, a, A, B, { goal: 'まず、底辺になる直線 AB の式を求める' });
      cx.put('dC', bd.dot('C', [Q0, l.b], { pen: 'c' }));
    }
    if (same) {
      const x = qadd(t.p, t.q),
        T = onP(a, x);
      b.add(ctr('△PAB=△OAB'), {
        label: '平行な直線をひく',
        goal: '底辺 AB からの高さが変わらない点を見つける',
        desc: '$O$ を通り、$AB$ に平行な直線をひく。頂点がこの線の上にあれば、高さが同じなので、面積も同じ',
        fig: cx.fig('O を通り、AB に平行な直線', bd.line('m1', par, { pen: 'e', dash: true, w: 2.4, hot: true })),
        why: whySlide(A, B, O, ['A', 'B', 'O'], T),
        fresh: true,
        quiz: askW('面積が $△OAB$ と同じになる点は、どんな線の上にある？', '$O$ を通り、$AB$ に平行な直線', [
          ['$O$ を通り、$AB$ に垂直な直線', '垂直に動くと、$AB$ からの高さが変わってしまうよ'],
          ['$x$ 軸', '$x$ 軸の上を動くと、$AB$ からの高さは同じままかな'],
          ['$O$ と、$AB$ の中点を通る直線', 'それは、面積を2等分するときの直線だよ'],
        ]),
      });
      if (on === 'p') b.add(slopeLine(A, B, '"AB の傾き"'), { label: 'AB の傾きを求める', goal: 'AB に平行な直線の式をつくる準備をする', desc: `$AB$ の傾きは $${nMx(l.a)}$。平行な直線も、同じ傾き`, fig: cx.fig('AB の傾き', stairOf(cx, A, B)), fresh: true, why: whySlope(A, B) });
      parHand(b, cx, { l, nl: 'AB', P: O, nP: 'O', id: 'm1', pen: 'e', goal: 'O を通り、AB に平行な直線の式を求める' });
      const s = crossHand(b, cx, { a, l: par, names: x.n > 0 ? ['', 'P'] : ['P', ''], skip: '$x=0$ は、原点 $O$ のほう', nl: '平行線', goal: '平行線と放物線の、O でないほうの交点 P を求める', label: on === 'all' ? '1つめの方程式を解く' : undefined, why: true });
      const P = suPt(s[x.n > 0 ? 1 : 0]);
      list.push(nP('', P));
      nums.push(P);
      cx.put('n1', bd.fill('n1', [A, B, P], { pen: 'e', fill: 0.22, line: true, w: 1.8 }));
      if (on === 'p') b.add(ctr('△PAB=△OAB'), { label: 'P に動かして見る', goal: 'O を P まで動かして、面積が同じかを見る', desc: '頂点が平行線の上を動いただけなので、底辺も高さも変わらない。面積は同じ', fig: cx.fig('頂点が O から P まで、平行線の上を動いた', [bd.fill('tri', [P, A, B], { fill: 0.24, line: true, w: 2 })]), fresh: true });
    }
    if (on !== 'p') {
      if (on !== 'all') cutC(b, cx, abLine(b, cx, a, A, B));
      const l1 = l;
      if (on === 'y') {
        const f = farHand(b, cx, l1, A, B, Q1, { line: false, nE: 'P' });
        list.push(nP('', [Q0, f.b]));
        nums.push([Q0, f.b]);
      } else {
        const f = farHand(b, cx, l1, A, B, Q1, { line: true, nE: 'E' });
        if (on === 'x') {
          const P = axisHand(b, cx, { l: f, tag: '平行線', ax: 'x', n: 'P', pen: 'e', goal: '平行線と x 軸の交点 P を求める' });
          list.push(nP('', P));
          nums.push(P);
          cx.put('n1', bd.fill('n1', [A, B, P], { pen: 'e', fill: 0.22, line: true, w: 1.8 }));
        } else {
          const ns = same ? ['Q', 'R'] : ['P', 'Q'];
          const s = crossHand(b, cx, { a, l: f, names: ns, nl: '平行線', goal: '平行線と放物線の交点を求める', label: same ? '2つめの方程式を解く' : undefined, quiz: !same, why: !same, pen: 'e' });
          s.forEach((z) => list.push(suP('', z)));
          b.add(ctr(list.map((x) => `P${x}`).join('"、"')), { label: '答えをまとめる', goal: '条件に合う点を、ぜんぶ答える', desc: `$P$ になる点は、${same ? '$O$ と同じがわに1つ、' : ''}反対がわに${s.length}つ`, fig: cx.fig('条件に合う点を、ぜんぶ見る'), fresh: true });
        }
      }
    }
    const S = areaQ(O, A, B);
    return finish(b, cx, {
      answer: list.map((x) => `$P${x}$`).join('、'),
      check: nums.length ? `$△OAB$ の面積は $${nMx(S)}$。$P${nP('', nums[0])}$ のときの $△PAB$ を、${on === 'y' ? '$y$ 軸で分けて' : 'たての線で分けて'}計算しても、$${S3(nums[0], A, B)}$ になる！` : `平行線は、$AB$ から $O$ と同じだけはなれている。だから、面積はどれも $△OAB$ と同じ $${nMx(S)}$ になる！`,
      doneGoal: '面積が等しくなる点が求められた！',
    });
  },
};

/* ---- 面積が □ 倍 ---- */

interface TwP {
  k: 'twice';
  a: Rat;
  p: Rat;
  q: Rat;
  n: Rat;
  on: 'ocp' | 'pab' | 'yp';
}
const twNeed = (t: TwP): { l: Ln; h: Rat; f: Ln } => {
  const l = through(...ptsOf(t));
  return { l, h: qmul(t.n, qabs(qsub(t.q, t.p))), f: farLn(l, t.n) };
};
const twCx = (t: TwP): Cx => {
  const { h, f } = twNeed(t);
  if (t.on === 'ocp') return baseCx(t, [onP(t.a, h), onP(t.a, qneg(h))]);
  if (t.on === 'yp') return baseCx(t, [[Q0, f.b]]);
  const xs = farXs(t.a, f).map((x): readonly [number, number] => [x, qnum(t.a) * x * x]);
  const cx = cxOf(t.a, [['A', t.p], ['B', t.q]], { see: [...xs, [Q0, f.b]] });
  return cx.put('tri', triLook(cx, [O, ...ptsOf(t)])).put('dO', cx.bd.dot('O', O, { v: '' }));
};
export const twiceMod: Mod<TwP> = {
  kind: {
    k: 'twice',
    name: '面積が□倍になる点',
    group: '2等分・等積変形',
    sub: '面積の条件から点 P へ',
    form: '放物線 $y=$ {0} $x^2$ の上の2点\nA（x 座標 {1}）\nB（x 座標 {2}）\n直線 AB と y軸の交点を C として\n{a}の面積が\n△OAB の {3} 倍になる点 P',
    f: [AF, { name: 'A の x 座標', ...NUM }, { name: 'B の x 座標', ...NUM }, { name: '倍', keys: ['frac'], ops: '.', size: 's' }],
    o: [
      {
        name: '面積を考える三角形',
        items: [
          { v: 'ocp', t: '△OCP（P は放物線の上）' },
          { v: 'pab', t: '△PAB（P は放物線の上）' },
          { v: 'yp', t: '△PAB（P は y軸の上）' },
        ],
      },
    ],
    ex: [vals('twice', [1, -1, 3, '[1/2]'], ['ocp']), vals('twice', [1, -1, 2, 2], ['pab']), vals('twice', ['[1/2]', -2, 4, 2], ['yp'])],
    note: '△PAB のときの P は、AB について O と反対がわにとる',
  },
  read(v: Vals) {
    const a = rA(v, 0),
      [p, q] = [rX(v, 1, 'A', a), rX(v, 2, 'B', a)],
      n = rQ(v.f[3], '倍', 50),
      on = rOpt(v, 0, ['ocp', 'pab', 'yp']);
    notO(p, 'A', '三角形ができません');
    notO(q, 'B', '三角形ができません');
    differ(p, q, 'A', 'B');
    if (n.n <= 0) throw new UserError('倍の数は、0 より大きい数にしてください');
    if (p.n > 0 === q.n > 0) throw new UserError('この型では、A と B が y 軸の両がわにある場合を解きます。A と B の x 座標を、負の数と正の数にしてください');
    const t: TwP = { k: 'twice', a, p, q, n, on },
      { h, f } = twNeed(t);
    if (on === 'ocp') tooBig([onP(a, h)], '点 P');
    if (on === 'yp') tooBig([[Q0, f.b]], '点 P');
    if (on === 'pab')
      for (const x of rootsOf(quadOf(a, qneg(f.a), qneg(f.b)))) if (Math.abs(suN(x)) > 40 || Math.abs(qnum(a)) * suN(x) ** 2 > 250 || x.p.d > 40 || x.c.d > 40) throw new UserError('点 P が、原点からとても遠くなります。倍の数か、x 座標を小さくしてください');
    return t;
  },
  text: (t) => `${tPa(t.a)}（x＝${tx(t.p)}、${tx(t.q)}）で△${t.on === 'ocp' ? 'OCP' : 'PAB'}${qeq(t.n, Q1) ? '＝△OAB' : `が△OABの${tx(t.n)}倍`}`,
  ask: (t) => ({ text: `${head(t)}直線 $AB$ と $y$ 軸の交点を $C$ とする。${t.on === 'yp' ? '$y$ 軸' : '放物線'}の上に${t.on === 'ocp' ? '' : '、直線 $AB$ について $O$ と反対がわの'}点 $P$ をとる。$△${t.on === 'ocp' ? 'OCP' : 'PAB'}$ の面積が $△OAB$ ${qeq(t.n, Q1) ? 'と等しくなる' : `の $${nMx(t.n)}$ 倍になる`}とき、$P$ の座標を${t.on === 'yp' ? '' : '、ぜんぶ'}求めよう。` }),
  start: (t) => (t.on === 'ocp' ? '△OCP の面積の条件から、点 P を求める' : '△PAB の面積の条件から、点 P を求める'),
  fig0: (t) => {
    const cx = twCx(t),
      l = twNeed(t).l;
    return cx.fig('放物線の上の2点 A、B と原点 O の三角形', cx.bd.dot('C', [Q0, l.b], { v: 'C', pen: 'c' }), xMarks(cx, [['A', t.p], ['B', t.q]]));
  },
  solve(t): KitSolution {
    const b = steps(),
      cx = twCx(t),
      { bd } = cx,
      { a, n, on } = t;
    b.start(startLine(t), { label: '図を見る', goal: this.start(t), desc: on === 'ocp' ? '$△OCP$ の底辺は、$y$ 軸の上の $OC$。どちらの三角形も、$OC$ を使って面積を考えよう' : '$△OAB$ と $△PAB$ は、底辺 $AB$ が共通。$P$ は、$AB$ をはさんで $O$ の反対がわ', fig: this.fig0(t) });
    const [A, B] = goAB(b, cx, t),
      l = abLine(b, cx, a, A, B);
    if (on !== 'ocp') {
      cutC(b, cx, l);
      const f = farHand(b, cx, l, A, B, n, { line: on === 'pab', nE: on === 'yp' ? 'P' : 'E' });
      const S = areaQ(O, A, B),
        ST = qmul(n, S);
      if (on === 'yp') return finish(b, cx, { answer: `$${nP('P', [Q0, f.b])}$`, check: `$△OAB$ は $${nMx(S)}$、$△PAB$ は $[1/2]×${nMx(qabs(qsub(f.b, l.b)))}×${nMx(qabs(qsub(t.q, t.p)))}=${nMx(ST)}$。${qeq(n, Q1) ? '同じ面積' : `たしかに $${nMx(n)}$ 倍`}になっている！`, doneGoal: '条件に合う点 P が求められた！' });
      const s = crossHand(b, cx, { a, l: f, names: ['P', 'Q'], nl: '平行線', goal: '平行線と放物線の交点を求める', pen: 'e' });
      cx.put('n1', bd.fill('n1', [A, B, [suN(s[0][0]), suN(s[0][1])] as never], { pen: 'e', fill: 0.14, line: true, w: 1.6 })).put('n2', bd.fill('n2', [A, B, [suN(s[1][0]), suN(s[1][1])] as never], { pen: 'd', fill: 0.12, line: true, w: 1.6 }));
      /* √ が入ると1行に入りきらないので、2行に分ける */
      b.add(s[0][0].n === 1 || !s[0][0].c.n ? ctr(s.map((z) => suP('P', z)).join('"、"')) : s.map((z) => ctr(suP('P', z))), { label: '答えをまとめる', goal: '条件に合う点を、ぜんぶ答える', desc: '図の $P$ と $Q$ の、どちらも条件に合う。点 $P$ になる場所は2つ', fig: cx.fig('面積が同じ、2つの三角形'), fresh: true });
      return finish(b, cx, { answer: s.map((z) => `$${suP('P', z)}$`).join('、'), check: `平行線は、$y$ 軸の上で $C$ から $${nMx(qabs(qsub(f.b, l.b)))}$ はなれている。$[1/2]×${nMx(qabs(qsub(f.b, l.b)))}×${nMx(qabs(qsub(t.q, t.p)))}=${nMx(ST)}$ で、$△OAB$ の面積 $${nMx(S)}$ ${qeq(n, Q1) ? 'と同じ' : `の $${nMx(n)}$ 倍`}！`, doneGoal: '条件に合う点 P が求められた！' });
    }
    const S = oabArea(b, cx, A, B, l, { short: true }),
      oc = qabs(l.b),
      T = qmul(n, S),
      h = qdiv(qmul(Q(2), T), oc),
      P1 = onP(a, h),
      P2 = onP(a, qneg(h));
    cx.del('t1', 't2', 'h1', 'h2');
    b.add(eq('△OCP', `${qeq(n, Q1) ? '△OAB' : `${nMx(n)}×${nMx(S)}`}=${nMx(T)}`), { label: '△OCP の面積を決める', goal: '条件から、△OCP の面積を求める', desc: qeq(n, Q1) ? `$△OAB$ と同じなので、$${nMx(T)}$` : `$△OAB$ の面積 $${nMx(S)}$ の、$${nMx(n)}$ 倍`, fig: cx.fig('底辺 OC'), fresh: true });
    b.group({
      label: 'P の x 座標を求める',
      goal: '△OCP の高さを求めて、x 座標に直す',
      desc: `高さは $${nMx(h)}$。$y$ 軸の右と左の両方にあるので、$x=${nMx(qneg(h))}$、$x=${nMx(h)}$`,
      quiz: ask('$P$ の $x$ 座標は、どれ？', `$x=${nMx(qneg(h))}$ と $x=${nMx(h)}$`, [
        [`$x=${nMx(h)}$ だけ`, '高さが同じになる点は、$y$ 軸の反対がわにもないかな'],
        [`$x=${nMx(qneg(qmul(HALF, h)))}$ と $x=${nMx(qmul(HALF, h))}$`, '三角形の面積の $[1/2]$ を、わすれていないかな'],
        !qeq(oc, h) && [`$x=${nMx(qneg(oc))}$ と $x=${nMx(oc)}$`, 'それは、底辺 $OC$ の長さだよ'],
      ]),
    });
    const strip = (x: Rat, id: string): Part[] => bd.g.vert(id, qnum(x), { pen: 'b', dash: true, w: 1.8 });
    b.step(ctr(`[1/2]×#c{${nMx(oc)}}×#b{h}=${nMx(T)}"、"#b{h}=#b{${nMx(h)}}`), {
      label: '高さを求める',
      desc: `$OC$ を底辺とみる。$[1/2]×${nMx(oc)}=${nMx(sHalf(oc, Q1))}$ なので、$${nMx(T)}÷${nMx(sHalf(oc, Q1))}=${nMx(h)}$`,
      fig: cx.fig(`y 軸から ${alt(nMx(h))} はなれた所`, strip(h, 's1')),
      fresh: true,
      why: why('高さは、なぜ y 軸からの距離なの？', '底辺 $OC$ は、**$y$ 軸の上**にある。だから、高さは $y$ 軸から $P$ まで、よこにはかった長さ。', [{ play: [onP(a, h), [h, Q0] as Pt, [h, l.b] as Pt].map((z): Scene => cx.fig('高さが同じなら、面積も同じ', [bd.fill('ex', [O, [Q0, l.b], z], { pen: 'e', fill: 0.24, line: true })], strip(h, 's1'))), ms: 1100, note: '頂点が、たての点線の上のどこにあっても、高さは同じ' }]),
    });
    b.step(ctr(`x=${nMx(qneg(h))}"、"x=${nMx(h)}`), { label: '右と左の両方を考える', desc: `$y$ 軸から $${nMx(h)}$ はなれた所は、右にも左にもある`, fig: cx.fig('y 軸の右と左に、1つずつ', strip(h, 's1'), strip(qneg(h), 's2')), fresh: true });
    yHand(b, cx, a, [{ n: 'P', x: qneg(h), pen: 'e' }, { n: 'Q', x: h, pen: 'e' }], { why: false, quiz: false, goal: '放物線の式に入れて、y 座標を求める', label: '2つの点の y 座標' });
    cx.put('n1', bd.fill('n1', [O, [Q0, l.b], P2], { pen: 'e', fill: 0.2, line: true, w: 1.6 })).put('n2', bd.fill('n2', [O, [Q0, l.b], P1], { pen: 'd', fill: 0.18, line: true, w: 1.6 }));
    b.add(ctr(`${nP('P', P2)}"、"${nP('P', P1)}`), { label: '答えをまとめる', goal: '条件に合う点を、ぜんぶ答える', desc: '図の $P$ と $Q$ の、どちらも条件に合う。点 $P$ になる場所は2つ', fig: cx.fig('面積が同じ、2つの三角形'), fresh: true });
    return finish(b, cx, { answer: `$${nP('P', P2)}$、$${nP('P', P1)}$`, check: `$△OCP$ は $[1/2]×${nMx(oc)}×${nMx(h)}=${nMx(T)}$、$△OAB$ は $${nMx(S)}$。${qeq(n, Q1) ? '同じ面積' : `たしかに $${nMx(n)}$ 倍`}になっている！`, doneGoal: '条件に合う点 P が、2つとも求められた！' });
  },
};
