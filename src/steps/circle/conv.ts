/* 円周角の定理の逆（inv・pos・inv2・alt）と、円に内接する四角形（quad・quad2・qout）。 */
import { fitFn } from '../../figure/anglefig.ts';
import { circumcenter, dist, lineCircle, meet } from '../../figure/geom.ts';
import { circ } from '../../figure/scene.ts';
import { LinEq } from '../../kit/algebra.ts';
import { Chase, askFig, figOf, mid, namesOf, polar, ring, segOf, wOf, type AngJob, type AngSpec, type Geo, type LineSpec, type P2, type Scene, type ShowOpt } from './ring.ts';
import { G_INV, M, Q, UserError, dg, half, mx, niceAng, num, numField, qadd, qdiv, qsub, rAng, rest, sumQ, twice, tx, type Pen, type Rat, type Sub } from './base.ts';
import { choose, eq, rOpt, say, steps, until, vals, why, type KitSolution, type Why } from './kitx.ts';
import { GOT, X } from './cen.ts';
import { crossRing } from './same.ts';
import { whyArc, whyExt, whyHalf, whyInOut, whyQuad, whyRight, whySame, whySum } from './whys.ts';

/* ================= 4点が1つの円の上にあるか ================= */

/** 線分 BC を見こむ角が v 度になる点。side は上（1）か下（−1）、z は左右のかたより（−1〜1） */
const seeing = (v: number, side: 1 | -1, z: number): P2 => {
  const t = (v * Math.PI) / 180;
  const c: P2 = [0, side / Math.tan(t)];
  return polar(c, 1 / Math.sin(t), side * 90 - side * z * (180 - v));
};
interface InvP {
  p: Rat;
  q: Rat;
  s: 'same' | 'opp';
}
type Pos = 'on' | 'in' | 'out';
const posOf = (p: InvP): Pos => {
  const want = p.s === 'same' ? num(p.p) : 180 - num(p.p),
    q = num(p.q);
  return Math.abs(q - want) < 1e-9 ? 'on' : q > want ? 'in' : 'out';
};
/** 点 A（円を決める）と点 D（調べる点）。names は [円の上の点, 調べる点, 線分の両はし] */
function invGeo(p: InvP, nm: readonly [string, string, string, string]): Geo {
  const same = p.s === 'same';
  const A = seeing(num(p.p), 1, -0.42),
    D = seeing(num(p.q), same ? 1 : -1, same ? 0.42 : 0.2);
  const O = circumcenter(A, [-1, 0], [1, 0]),
    R = dist(O, A);
  const box = [[O[0] - R, O[1]], [O[0] + R, O[1]], [O[0], O[1] - R], [O[0], O[1] + R], D] as P2[];
  const f = fitFn(box, { x0: 34, y0: 24, x1: 309, y1: 212 }, 96);
  const [a, d, b, c] = nm;
  const P: Record<string, P2> = { O: f(O), [a]: f(A), [d]: f(D), [b]: f([-1, 0]), [c]: f([1, 0]) };
  return { h: 236, O: f(O), R: f([O[0] + R, O[1]])[0] - f(O)[0], P, o: false, bare: true, lines: [b + c, a + b, a + c, d + b, d + c].map((s) => segOf(P, s)), names: namesOf(P, f(O), 'O'), alt: `線分 ${b}${c} の両はしと、点 ${a}、点 ${d} をそれぞれ結んだ図` };
}
const RING = (g: Geo): Geo => ({ ...g, bare: false });
/** 調べる点 D が円の上にないとき、BD（か CD）と円の交点 Q を作る */
function withQ(g: Geo, nm: readonly [string, string, string, string]): { g: Geo; from: string; to: string; lines: LineSpec[] } | null {
  const [, d, b, c] = nm;
  for (const [s, t] of [[b, c], [c, b]] as const) {
    const xs = lineCircle(g.P[s], g.P[d], g.O, g.R).filter((x) => dist(x, g.P[s]) > 2);
    if (!xs.length) continue;
    const q = xs[0];
    /* Q は、s から見て D と同じ向きで、つぶれない所にあること */
    if ((q[0] - g.P[s][0]) * (g.P[d][0] - g.P[s][0]) + (q[1] - g.P[s][1]) * (g.P[d][1] - g.P[s][1]) <= 0) continue;
    if (dist(q, g.P[d]) < 9 || dist(q, g.P[t]) < 14 || dist(q, g.P[s]) < 14) continue;
    const g2: Geo = { ...g, P: { ...g.P, Q: q }, names: [...g.names, { p: q, v: 'Q', from: g.O }] };
    return { g: g2, from: s, to: t, lines: [...(dist(g.P[s], q) > dist(g.P[s], g.P[d]) ? [{ id: 'dq', a: g.P[d], b: q, help: true }] : []), { id: 'qt', a: q, b: g.P[t], help: true }] };
  }
  return null;
}
const whySide = (): Why => {
  const t = 60;
  const mk = (side: 1 | -1): Scene => {
    const A = seeing(t, 1, -0.4),
      D = seeing(t, side, 0.4),
      O = circumcenter(A, [-1, 0], [1, 0]),
      R = dist(O, A);
    const f = fitFn([[-1.4, side > 0 ? -0.6 : -1.7], [1.4, 1.75]], { x0: 30, y0: 22, x1: 313, y1: 210 }, 90);
    const P: Record<string, P2> = { A: f(A), D: f(D), B: f([-1, 0]), C: f([1, 0]) };
    const G: Geo = { h: 232, O: f(O), R: f([O[0] + R, 0])[0] - f(O)[0], P, o: false, lines: ['BC', 'AB', 'AC', 'BD', 'CD'].map((s) => segOf(P, s)), names: namesOf(P, mid(f([-1, 0]), f([1, 0])), ''), alt: '' };
    return figOf(G, [{ id: 'a', w: wOf(G, 'BAC'), v: '60°', pen: 'a' }, { id: 'd', w: wOf(G, 'BDC'), v: '60°', pen: 'a' }], { alt: side > 0 ? '同じ側で角が等しいと、4点は1つの円の上' : '反対側だと、角が等しくても、点 D は円の上にない' });
  };
  return why('なぜ、同じ側かどうかを見るの？', '反対側の点では、角が等しくても、**同じ円の上にあるとはかぎらない**。同じ側のときだけ、「等しい」が使える。', [
    { fig: mk(1), note: '同じ側で等しい → 1つの円の上にある' },
    { fig: mk(-1), note: '反対側だと、等しくても、$D$ は円の上からずれてしまう' },
  ], '答案には「$A$ と $D$ は直線 $BC$ の **同じ側** にある」と、かならず書く。');
};
/** d は調べる点、t・s は線分の両はし */
const whyConv = (d = 'P', t = 'A', s = 'B'): Why =>
  why('なぜ、角が等しいと同じ円の上なの？', '点が円の **内側** なら角は大きくなり、**外側** なら小さくなる。だから、**ちょうど等しい** のは、円の上にあるときだけ。', [
    { fig: (whyInOut(true, { d, t, s }).blocks[0] as { fig: Scene }).fig, note: `内側の点 $${d}$：円周角 $●$ より、$○$ の分だけ大きい` },
    { fig: (whyInOut(false, { d, t, s }).blocks[0] as { fig: Scene }).fig, note: `外側の点 $${d}$：$∠${t}${d}${s}$ は、円周角 $●$ より小さい` },
  ], '「4点が円の上 → 角が等しい」が定理。「角が等しい → 4点が円の上」が **定理の逆**。使う向きに気をつけよう。');
/** 円の内側・外側の点の角を、外角で説明する手 */
function inOutStep(b: ReturnType<typeof steps>, g: Geo, nm: readonly [string, string, string, string], pos: Pos, pv: Rat, qv: Rat, last: Scene | null, dv: string): void {
  const w = withQ(RING(g), nm);
  const [a, d, bb, cc] = nm;
  const inn = pos === 'in';
  const PLACE = inn ? '内側' : '外側';
  const q = choose(`$∠${bb}${d}${cc}$ が円周角より${inn ? '大きい' : '小さい'}とき、点 $${d}$ は？`, `円の${PLACE}`, [[`円の${inn ? '外側' : '内側'}`, '近づくと大きく見え、はなれると小さく見えるよ'], ['円の周の上', '円の周の上なら、円周角と **ちょうど等しい** はずだね']]);
  const A = (G: Geo, k: string, v: string, pen: Pen): AngSpec => ({ id: k, w: wOf(G, k), v, pen });
  const text = say(`$${dg(qv)}${inn ? '>' : '<'}${dg(pv)}$ だから、点 $${d}$ は円の **${PLACE}**`);
  if (!w) {
    b.add(text, { label: `円の${PLACE}と分かる`, goal: `点 ${d} が、円のどこにあるかを決める`, desc: `円の${PLACE}の点の角は、円周角より${inn ? '大きい' : '小さい'}`, quiz: q, why: whyInOut(inn, { d, t: bb, s: cc }), fig: figOf(RING(g), [A(g, `${bb}${a}${cc}`, dv, 'a'), A(g, `${bb}${d}${cc}`, dg(qv), 'd')], { alt: `3点 ${a}、${bb}、${cc} を通る円と、円の${PLACE}の点 ${d}` }, last) });
    return;
  }
  const s = w.from,
    t = w.to;
  const qk = `${s}Q${t}`,
    dk = `${s}${d}${t}`,
    ek = `${d}${t}Q`;
  b.add([text, inn ? eq(`∠${bb}${d}${cc}`, `∠${bb}Q${cc}+∠${ek}`) : eq(`∠${bb}Q${cc}`, `∠${bb}${d}${cc}+∠${ek}`)], {
    label: `円の${PLACE}と分かる`,
    goal: `点 ${d} が、円のどこにあるかを決める`,
    desc: inn ? `円との交点を $Q$ とすると、$∠${bb}${d}${cc}$ は三角形の **外角**。$∠${ek}$ の分だけ、円周角より大きい` : `円との交点を $Q$ とすると、円周角 $∠${bb}Q${cc}$ のほうが **外角**。$∠${ek}$ の分だけ、$∠${bb}${d}${cc}$ は小さい`,
    quiz: q,
    why: whyInOut(inn, { d, t, s, flip: t === cc }),
    fig: figOf(w.g, [A(w.g, qk, dv, 'a'), A(w.g, dk, dg(qv), 'd'), { ...A(w.g, ek, '', 'c'), r: 30 }], { lines: w.lines, tri: `${d}${t}Q`, alt: `3点 ${a}、${bb}、${cc} を通る円と、円の${PLACE}の点 ${d}。円との交点が Q` }, last),
  });
}
const NM = ['A', 'D', 'B', 'C'] as const;
const invFig = (p: InvP, blank?: boolean): Scene => {
  const g = invGeo(p, NM);
  return figOf(g, [{ id: 'a', w: wOf(g, 'BAC'), v: blank ? '"①"' : dg(p.p), pen: 'a' }, { id: 'd', w: wOf(g, 'BDC'), v: blank ? '"②"' : dg(p.q), pen: 'd' }], {});
};
export const inv: Sub<InvP> = {
  kind: {
    k: 'inv',
    name: '同じ円周上の4点',
    group: G_INV,
    sub: '4点が1つの円の上にあるか',
    form: '∠BAC＝{0}°、∠BDC＝{1}°。\n点 A と D は、直線 BC の {a} にある。\n4点 A、B、C、D は、1つの円周上にある？',
    f: [numField('∠BAC'), numField('∠BDC')],
    o: [{ name: 'A と D の位置', items: [{ v: 'same', t: '同じ側' }, { v: 'opp', t: '反対側' }] }],
    ex: [vals('inv', [50, 50], ['same']), vals('inv', [45, 60], ['same']), vals('inv', [70, 55], ['same']), vals('inv', [110, 70], ['opp'])],
  },
  read: (v) => ({ p: rAng(v, 0, '∠BAC', 25, 145), q: rAng(v, 1, '∠BDC', 25, 145), s: rOpt(v, 0, ['same', 'opp'] as const) }),
  fig: invFig,
  text: (p) => `∠BAC＝${tx(p.p)}°、∠BDC＝${tx(p.q)}°（${p.s === 'same' ? '同じ側' : '反対側'}）：4点は同じ円周上？`,
  ask: (p) => ({ text: `点 $A$ と点 $D$ は、直線 $BC$ の **${p.s === 'same' ? '同じ側' : '反対側'}** にある。\n$∠BAC=${dg(p.p)}$、$∠BDC=${dg(p.q)}$ のとき、4点 $A$、$B$、$C$、$D$ は、1つの円周上にあるだろうか。` }),
  start: () => '4点が1つの円周上にあるかを調べる',
  solve: (p) => solveInv(p),
  make: (t) =>
    until(() => {
      const s = t.pick(['same', 'same', 'same', 'opp'] as const),
        p = niceAng(t, 35, s === 'same' ? 80 : 115),
        r = t.rng();
      const on = s === 'same' ? p : 180 - p;
      const q = r < 0.5 ? on : on + t.pick([-20, -15, -10, 10, 15, 20]);
      if (q < 30 || q > 130 || (s === 'opp' && p === q)) return null;
      return vals('inv', [p, q], [s]);
    }),
};
function solveInv(p: InvP): KitSolution {
  const b = steps(),
    g = invGeo(p, NM),
    same = p.s === 'same',
    pos = posOf(p);
  let last = invFig(p);
  const A = (k: string, v: string, pen: Pen, hot = false): AngSpec => ({ id: k === 'BAC' ? 'a' : 'd', w: wOf(g, k), v, pen, ...(hot ? { hot: true } : {}) });
  const show = (o: ShowOpt = {}, ring = false, hot = false): { fig: Scene } => {
    last = figOf(ring ? RING(g) : g, [A('BAC', dg(p.p), 'a', hot), A('BDC', dg(p.q), 'd', hot)], o, last);
    return { fig: last };
  };
  b.start(say('4点を通る円が、かけるかどうかを考える'), { label: '問題の図', goal: '4点が1つの円周上にあるかを調べる', desc: '3点 $A$、$B$、$C$ を通る円は、いつでも1つかける。その円が、点 $D$ も通るかを調べる', fig: last });
  b.add(say('$∠BAC$ も $∠BDC$ も、線分 $#b{BC}$ の両はしに届く角'), {
    label: '同じ線分を見る角か',
    goal: '2つの角が、くらべられる角かを見る',
    desc: '$A$ からも $D$ からも、線分 $BC$ を見ている。円ができれば、どちらも **$BC$ を弦とする円周角**',
    quiz: choose('$∠BAC$ と $∠BDC$ は、どの線分を見ている角？', '線分 $BC$', [['線分 $AB$', '角の2つの辺の、頂点ではないほうのはしを見よう'], ['線分 $AD$', '$A$ と $D$ は、角の頂点だよ']]),
    ...show({ lines: [segOf(g.P, 'BC', { pen: 'b', w: 5 })] }, false, true),
    why: why('なぜ、同じ線分を見る角をくらべるの？', '円周角は、**同じ弧（同じ弦）** に対する角どうしが等しくなる。見ている線分がちがう角では、くらべても何も言えない。', [{ text: `$∠BAC$ の辺は $B$ と $C$ に、$∠BDC$ の辺も $B$ と $C$ に届いている。だから、くらべてよい。` }]),
  });
  const side = segOf(g.P, 'BC', { pen: 'b', w: 3.4, ext: [30, 30] });
  b.add(say(`$A$ と $D$ は、直線 $#b{BC}$ の **${same ? '同じ側' : '反対側'}** にある`), {
    label: '同じ側かを見る',
    goal: 'A と D が、直線 BC のどちら側かを見る',
    desc: same ? '直線 $BC$ をのばして見ると、$A$ も $D$ も上がわ。だから、**円周角の定理の逆** が使える' : '直線 $BC$ をはさんで、上と下に分かれている。だから、「角が等しいか」では決められない',
    quiz: choose('円周角の定理の逆を使う前に、かならずたしかめることは？', '$A$ と $D$ が、直線 $BC$ の同じ側にあるか', [['$AB$ と $CD$ の長さが等しいか', '辺の長さは、関係ないよ。点の **位置** に目をつけよう'], ['$BC$ が直径か', '直径でなくても、使えるきまりだよ']]),
    ...show({ lines: [side] }),
    why: whySide(),
  });
  const want = same ? p.p : rest(p.p);
  if (!same)
    b.add(eq('#a{180°}-#a{∠BAC}', `180°-${dg(p.p)}=#b{${dg(want)}}`), {
      label: '反対側の円周角',
      goal: 'D が円の上なら、何度になるかを出す',
      desc: `$D$ が円の上にあれば、四角形 $ABDC$ は円に内接する。**向かい合う角の和は $180°$** なので、$∠BDC=${dg(want)}$ になるはず`,
      quiz: choose('$D$ が円の上にあるとき、$∠BDC$ は何度？', M(dg(want)), num(p.p) === 90 ? [['$45°$', '大きい側の弧の中心角から、考えてみよう'], ['$180°$', '向かい合う2つの角の **和** が $180°$ だよ']] : [[M(dg(p.p)), '等しくなるのは、**同じ側** にある点。反対側の点は、反対がわの弧を見ているよ'], [M(`[1/2]×${dg(p.p)}`), 'どちらも、頂点が円の周の上にある角だよ']]),
      why: whyQuad(num(p.p)),
      ...show({}, false, true),
    });
  const eqv = pos === 'on';
  b.add(eq('#d{∠BDC}', same ? (eqv ? `${dg(p.q)}=#a{∠BAC}` : `${dg(p.q)}"、"#a{∠BAC}=${dg(p.p)}`) : eqv ? `${dg(p.q)}=#b{${dg(want)}}` : `${dg(p.q)}"、円の上なら"#b{${dg(want)}}`), {
    label: '角の大きさをくらべる',
    goal: '2つの角が、ちょうど等しいかを見る',
    desc: eqv ? '2つの角は **ちょうど等しい**' : `$${dg(p.q)}$ のほうが、$${dg(want)}$ より${pos === 'in' ? '**大きい**' : '**小さい**'}。等しくないので、$D$ は円の上にはない`,
    ...show({}, false, true),
  });
  if (eqv)
    b.add(say(`4点 $A$、$B$、$C$、$D$ は、**1つの円周上にある**`), {
      label: same ? '定理の逆を使う' : '同じ円の上と分かる',
      goal: '分かったことから、結論を言う',
      desc: same ? '$A$、$D$ が直線 $BC$ の同じ側にあって、$∠BAC=∠BDC$。だから、**円周角の定理の逆** で、4点は1つの円の上' : '向かい合う角の和が $180°$ になっている。だから、$D$ も同じ円の上',
      quiz: choose('「角が等しい → 4点が1つの円周上」と言うときの根拠は？', same ? '円周角の定理の逆' : '向かい合う角の和が $180°$', [[same ? '円周角の定理' : '円周角の定理の逆', same ? '円周角の定理は、「円の上にある → 角が等しい」。いまは、向きが逆だね' : '定理の逆が使えるのは、$A$ と $D$ が **同じ側** にあるときだよ'], ['三角形の内角の和', '角の和ではなく、点と円の関係を言いたいね']]).map((x) => (same ? x : { ...x, q: '4点が1つの円周上にあると言える根拠は？' })),
      why: whyConv('D', 'B', 'C'),
      ...show({}, true, true),
    });
  else inOutStep(b, g, NM, pos, want, p.q, last, same ? dg(p.p) : dg(want));
  return b.done({
    answer: eqv ? '4点は、1つの円周上に **ある**' : `4点は、1つの円周上に **ない**（$D$ は、3点 $A$、$B$、$C$ を通る円の${pos === 'in' ? '内側' : '外側'}）`,
    check: eqv ? (same ? `2つの角がどちらも $${dg(p.p)}$ なら、$⌒{BC}$ の中心角はどちらも $${dg(twice(p.p))}$。同じ円になることが、図でも分かる。` : `$∠BAC+∠BDC=${dg(p.p)}+${dg(p.q)}=180°$。円周角の合計が $180°$ なら、中心角の合計は $360°$ で、ちょうど円1周になる。`) : `もし $D$ が円の上にあれば、$∠BDC$ は $${dg(want)}$ のはず。じっさいは $${dg(p.q)}$ なので、円の上にはない。`,
    doneGoal: '4点が同じ円の上にあるか、分かった！',
  });
}

/* ================= 円の内側・外側 ================= */

const NP = ['C', 'P', 'A', 'B'] as const;
export const pos: Sub<InvP> = {
  kind: {
    k: 'pos',
    name: '円の内側・外側の点',
    group: G_INV,
    sub: '角の大きさから、点の場所を決める',
    form: '弧 AB に対する円周角が {0}° の円。\n直線 AB の、円周角の頂点と同じ側に\n点 P があって、∠APB＝{1}°。\nP は円のどこ？',
    f: [numField('円周角'), numField('∠APB')],
    ex: [vals('pos', [50, 70]), vals('pos', [60, 40]), vals('pos', [55, 55])],
  },
  read: (v) => ({ p: rAng(v, 0, '円周角', 25, 130), q: rAng(v, 1, '∠APB', 25, 145), s: 'same' }),
  fig(p, blank) {
    const g = invGeo(p, NP);
    const g2: Geo = { ...RING(g), lines: g.lines.filter((l) => !l.id.includes('P')), names: g.names.filter((n) => n.v !== 'P'), alt: '円と、弧 AB に対する円周角 ACB' };
    return figOf(g2, [{ id: 'AQB', w: wOf(g, 'ACB'), v: blank ? '"①"' : dg(p.p), pen: 'a' }], {});
  },
  text: (p) => `円周角 ${tx(p.p)}° の円と、∠APB＝${tx(p.q)}° の点 P の場所`,
  ask: (p) => ({ text: `$⌒{AB}$ に対する円周角 $∠ACB$ が $${dg(p.p)}$ の円がある。点 $P$ は、直線 $AB$ について $C$ と同じ側にある。\n$∠APB=${dg(p.q)}$ のとき、$P$ は円の **内側・周の上・外側** のどこにあるだろうか。` }),
  start: () => '点 P が円のどこにあるかを決める',
  solve(p) {
    const b = steps(),
      g = invGeo(p, NP),
      f0 = pos.fig(p),
      ps = posOf(p);
    b.start(say('$P$ が円の周の上にあるとき、$∠APB$ は何度になるだろう'), { label: '問題の図', goal: '点 P が円のどこにあるかを決める', desc: '$P$ の場所は、まだ分からない。**円の周の上にある場合** を、くらべるもとにする', fig: f0 });
    const g1: Geo = { ...RING(g), lines: g.lines.filter((l) => !l.id.includes('P')), names: g.names.filter((n) => n.v !== 'P') };
    const f1 = figOf(g1, [{ id: 'AQB', w: wOf(g, 'ACB'), v: dg(p.p), pen: 'a', hot: true }], { arc: 'AB', alt: '弧 AB に対する円周角は、円の周の上のどこでも同じ' }, f0);
    b.add(eq('"円の周の上なら" ∠APB', `#a{${dg(p.p)}}`), { label: '円周角をもとにする', goal: '円の周の上での、角の大きさを決める', desc: `円の周の上なら、どこでも $⌒{AB}$ に対する円周角で、$${dg(p.p)}$`, quiz: choose('$P$ が円の周の上（$C$ と同じ側）なら、$∠APB$ は？', M(dg(p.p)), [[M(dg(twice(p.p))), '2倍になるのは、中心角だよ'], [M(dg(half(p.p))), '$C$ も $P$ も、円の周の上の点だよ'], ['場所によって変わる', '同じ弧に対する円周角の性質を、思い出そう']]), why: whySame(p.p), fig: f1 });
    const cmp = ps === 'on' ? '=' : ps === 'in' ? '>' : '<';
    b.add(eq('#d{∠APB}', ps === 'on' ? `${dg(p.q)}=#a{∠ACB}` : `${dg(p.q)}${cmp}#a{${dg(p.p)}}`), { label: '大きさをくらべる', goal: '円周角より大きいか、小さいかを見る', desc: `$∠APB$ は、円周角${ps === 'on' ? 'と **ちょうど等しい**' : ps === 'in' ? 'より **大きい**' : 'より **小さい**'}`, fig: figOf(g1, [{ id: 'AQB', w: wOf(g, 'ACB'), v: dg(p.p), pen: 'a', hot: true }], { alt: g1.alt }, f1) });
    if (ps === 'on') b.add(say('点 $P$ は、円の **周の上** にある'), { label: '定理の逆を使う', goal: '分かったことから、結論を言う', desc: '$C$ と $P$ は直線 $AB$ の同じ側にあって、$∠ACB=∠APB$。**円周角の定理の逆** で、$P$ は同じ円の上', quiz: choose('$∠APB$ が円周角と等しいとき、点 $P$ は？', '円の周の上', [['円の内側', '内側の点なら、角は円周角より大きくなるよ'], ['円の外側', '外側の点なら、角は円周角より小さくなるよ']]), why: whyConv(), fig: figOf(RING(g), [{ id: 'AQB', w: wOf(g, 'ACB'), v: dg(p.p), pen: 'a' }, { id: 'APB', w: wOf(g, 'APB'), v: dg(p.q), pen: 'd', hot: true }], { alt: '点 P は、円の周の上にある' }, f1) });
    else inOutStep(b, g, NP, ps, p.p, p.q, f1, dg(p.p));
    const w = { on: '周の上', in: '内側', out: '外側' }[ps];
    return b.done({ answer: `点 $P$ は、円の **${w}** にある`, check: ps === 'on' ? '内側の点なら円周角より大きく、外側の点なら小さい。ちょうど等しいのは、円の周の上だけ。' : `弧に近づくほど、角は大きくなる。$${dg(p.q)}$ は、円の周の上の $${dg(p.p)}$ より${ps === 'in' ? '大きいので、円の中まで近づいている' : '小さいので、円の外まではなれている'}。`, doneGoal: '点 P の場所が分かった！' });
  },
  make: (t) =>
    until(() => {
      const p = niceAng(t, 35, 80),
        q = t.chance(0.25) ? p : p + t.pick([-25, -20, -15, -10, 10, 15, 20, 25]);
      return q >= 28 && q <= 110 ? vals('pos', [p, q]) : null;
    }),
};

/* ================= 逆を使って、角を求める ================= */

interface Inv2P {
  p: Rat;
  q: Rat;
  w: 'acb' | 'abd';
  a: 'adb' | 'adc' | 'acd';
}
const inv2Job = (p: Inv2P): AngJob => {
  const a = num(p.p),
    q = num(p.q),
    left = 360 - 2 * a - 2 * q;
  const g = p.w === 'acb' ? crossRing(a, left * 0.26, left * 0.48, 'AB BC CD DA AC BD') : crossRing(a, q, left * 0.52, 'AB BC CD DA AC BD');
  g.bare = true;
  g.alt = '四角形 ABCD と、2本の対角線 AC、BD';
  g.names = g.names.filter((n) => n.v !== 'E');
  return { g, x: { adb: 'ADB', adc: 'ADC', acd: 'ACD' }[p.a], given: [['BAC', p.p], ['BDC', p.p], [p.w === 'acb' ? 'ACB' : 'ABD', p.q]] };
};
export const inv2: Sub<Inv2P> = {
  kind: {
    k: 'inv2',
    name: '逆を使って角を求める',
    group: G_INV,
    sub: '同じ円の上と分かれば、角が移せる',
    form: '四角形 ABCD で、∠BAC＝∠BDC＝{0}°、\n{a}＝{1}° のとき、{b} は？',
    f: [numField('∠BAC と ∠BDC'), numField('もう1つの角')],
    o: [
      { name: 'もう1つの角', items: [{ v: 'acb', t: '∠ACB' }, { v: 'abd', t: '∠ABD' }] },
      { name: '求める角', items: [{ v: 'adb', t: '∠ADB' }, { v: 'adc', t: '∠ADC' }, { v: 'acd', t: '∠ACD' }] },
    ],
    ex: [vals('inv2', [50, 35], ['acb', 'adb']), vals('inv2', [55, 40], ['acb', 'adc']), vals('inv2', [60, 25], ['abd', 'acd'])],
  },
  read(v) {
    const w = rOpt(v, 0, ['acb', 'abd'] as const),
      a = rOpt(v, 1, ['adb', 'adc', 'acd'] as const);
    if (w === 'acb' && a === 'acd') throw new UserError('∠ACB からは、∠ACD は決まりません。∠ADB か ∠ADC をえらんでください');
    if (w === 'abd' && a !== 'acd') throw new UserError('∠ABD からは、この角は決まりません。∠ACD をえらんでください');
    const p = rAng(v, 0, '∠BAC と ∠BDC', 20, 110),
      q = rAng(v, 1, w === 'acb' ? '∠ACB' : '∠ABD', 15, 110);
    if (num(p) + num(q) > 145) throw new UserError('2つの角の和は、145° までにしてください（四角形がつぶれてしまうため）');
    return { p, q, w, a };
  },
  fig: (p, blank) => {
    const j = inv2Job(p),
      c = new Chase(steps(), j.g, j.x);
    c.give(j.given, blank);
    c.set('BDC', p.p, 'a', blank ? '"①"' : undefined);
    if (blank) c.set(p.w === 'acb' ? 'ACB' : 'ABD', p.q, 'd', '"②"');
    else c.set(p.w === 'acb' ? 'ACB' : 'ABD', p.q, 'd');
    return c.show().fig;
  },
  text: (p) => `∠BAC＝∠BDC＝${tx(p.p)}°、∠${p.w.toUpperCase()}＝${tx(p.q)}° のとき ∠${p.a.toUpperCase()}`,
  ask: (p) => ({ text: `四角形 $ABCD$ で、$∠BAC=∠BDC=${dg(p.p)}$、$∠${p.w.toUpperCase()}=${dg(p.q)}$ のとき、\n$∠x=∠${p.a.toUpperCase()}$ の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      j = inv2Job(p),
      c = new Chase(b, j.g, j.x),
      K2 = p.w === 'acb' ? 'ACB' : 'ABD';
    c.give(j.given);
    c.set('BDC', p.p, 'a');
    c.set(K2, p.q, 'd');
    b.start(eq('#e{∠x}', '"？"'), { label: '問題の図', goal: '∠x の大きさを求める', desc: '図に円は無い。でも、**等しい角が2つ** ある。これが手がかりになる', ...c.show() });
    j.g.bare = false;
    c.look(say('$∠BAC=∠BDC$ だから、4点 $A$、$B$、$C$、$D$ は **1つの円周上** にある'), {
      label: '定理の逆を使う',
      goal: '4点が同じ円の上にあることを言う',
      desc: '$A$ と $D$ は、直線 $BC$ の **同じ側** にあって、$BC$ を見る角が等しい。だから、円がかける',
      lines: [...c.hl('BC')],
      quiz: choose('$∠BAC=∠BDC$ から、何が言える？', '4点 $A$、$B$、$C$、$D$ は1つの円周上にある', [['$AB//DC$', '平行のときに等しくなるのは、錯角や同位角。この2つは、その位置にあるかな？'], ['$AB=DC$', '角が等しいだけでは、辺の長さは分からないよ'], ['$BC$ は円の直径', '直径なら、角は $90°$ になるはずだよ']]),
      why: whyConv('D', 'B', 'C'),
    }, ['BAC', 'BDC']);
    if (p.w === 'acb') {
      c.same('ADB', 'ACB', 'AB', { goal: '円ができたので、円周角の定理を使う', lines: [...c.hl('BC AC', 'd'), ...c.hl('DA BD', 'd')], why: whySame(p.q), quiz: choose('$∠ACB$ と等しい角は？', '$∠ADB$', [['$∠BDC$', '$∠ACB$ の辺は、$A$ と $B$ に届いているね。$⌒{AB}$ を見る角をさがそう'], ['$∠CAD$', '$BC//AD$ とは、書いていないよ']]) });
      if (p.a === 'adc') c.plus('ADC', 'ADB', 'BDC', { label: '2つの角をたす', goal: '∠ADC を求める', desc: '$∠x$ は、$∠ADB$ と $∠BDC$ を合わせた角', why: why('なぜ、分けて求めるの？', '対角線 $BD$ が、$∠ADC$ を **2つの円周角** に分けているから。', [{ lines: [say('$∠ADB$：$⌒{AB}$ に対する円周角'), say('$∠BDC$：$⌒{BC}$ に対する円周角')] }], 'べつの弧に対する角なので、1つずつ求めてからたす。') });
    } else c.same('ACD', 'ABD', 'DA', { goal: '円ができたので、円周角の定理を使う', lines: [...c.hl('AB BD', 'd'), ...c.hl('AC CD', 'e')], why: whySame(p.q), quiz: choose('$∠ABD$ と等しい角は？', '$∠ACD$', [['$∠BDC$', '$AB//DC$ とは、書いていないよ'], ['$∠CAD$', '$∠ABD$ の辺は、$A$ と $D$ に届いているね。$⌒{AD}$ を見る角をさがそう']]) });
    const x = c.q(j.x);
    const four = p.w === 'acb' ? `$△ABC$ の残りの角は $∠ABC=${dg(rest(p.p, p.q))}$。円に内接する四角形なので、$∠ABC+∠ADC=${dg(rest(p.p, p.q))}+${dg(qadd(p.p, p.q))}=180°$ になっている。` : `$AC$ と $BD$ の交点のまわりで見る。左の三角形の角の和 $${dg(p.p)}+${dg(p.q)}$ と、右の三角形の角の和 $${dg(p.p)}+${dg(x)}$ が等しいので、対頂角も合っている。`;
    return b.done({ answer: X(x), check: four, doneGoal: GOT });
  },
  make: (t) =>
    until(() => {
      const p = niceAng(t, 35, 75),
        q = niceAng(t, 20, 55);
      const [w, a] = t.pick([['acb', 'adb'], ['acb', 'adc'], ['abd', 'acd']] as const);
      return p !== q && p + q !== 90 && p + q <= 125 ? vals('inv2', [p, q], [w, a]) : null;
    }),
};

/* ================= 三角形の2本の垂線 ================= */

interface AltP {
  q: Rat;
  w: 'aed' | 'dme';
}
function altJob(p: AltP): AngJob {
  const q = num(p.q);
  const [be, al] = p.w === 'aed' ? [90 - q * 0.42, 90 - q * 0.58] : [90 - q / 2 + Math.min(8, q / 6), q];
  const ga = 180 - be - al;
  void ga;
  const rad = Math.PI / 180;
  const cc = Math.sin((180 - be - al) * rad) / Math.sin(al * rad); // AB の長さ（BC = 1）
  const B: P2 = [0, 0],
    C: P2 = [1, 0],
    A: P2 = polar(B, cc, be);
  const f = fitFn([A, B, C, [0.5, -0.02]], { x0: 40, y0: 34, x1: 303, y1: 208 }, 230);
  const P: Record<string, P2> = { A: f(A), B: f(B), C: f(C) };
  const Mm = mid(P.B, P.C),
    R = dist(P.B, P.C) / 2;
  P.D = lineCircle(P.A, P.C, Mm, R).sort((x, y) => dist(y, P.C) - dist(x, P.C))[0];
  P.E = lineCircle(P.A, P.B, Mm, R).sort((x, y) => dist(y, P.B) - dist(x, P.B))[0];
  P.M = Mm;
  const segs = p.w === 'aed' ? 'AB BC AC BD CE DE' : 'AB BC AC BD CE DM EM';
  const g: Geo = { h: 236, O: Mm, R, P, o: false, bare: true, lines: segs.split(' ').map((s) => segOf(P, s)), names: namesOf(P, [(P.A[0] + P.B[0] + P.C[0]) / 3, (P.A[1] + P.B[1] + P.C[1]) / 3], p.w === 'aed' ? 'M' : '', ['A', 'B', 'C', 'D', 'E']), alt: `三角形 ABC で、B から AC へひいた垂線 BD と、C から AB へひいた垂線 CE${p.w === 'dme' ? '。M は辺 BC の中点' : ''}`, wide: ['AEC'] };
  return { g, x: p.w === 'aed' ? 'AED' : 'DME', given: [[p.w === 'aed' ? 'ACB' : 'BAC', p.q]] };
}
export const alt: Sub<AltP> = {
  kind: {
    k: 'alt',
    name: '2本の垂線と円',
    group: G_INV,
    sub: '直角が2つあれば、円がかける',
    form: '△ABC で、BD⊥AC、CE⊥AB（D は AC、E は AB の上）。\n{a}（分かっている角：{0}°）',
    f: [numField('分かっている角')],
    o: [{ name: '分かっている角 → 求める角', items: [{ v: 'aed', t: '∠ACB から ∠AED' }, { v: 'dme', t: '∠BAC から ∠DME（M は BC の中点）' }] }],
    ex: [vals('alt', [55], ['aed']), vals('alt', [65], ['dme']), vals('alt', [70], ['aed'])],
  },
  read(v) {
    const w = rOpt(v, 0, ['aed', 'dme'] as const);
    return { w, q: rAng(v, 0, w === 'aed' ? '∠ACB' : '∠BAC', 30, w === 'aed' ? 80 : 78, '3つの角がどれも 90° より小さい、見やすい三角形にするため') };
  },
  fig: (p, blank) => askFig(altJob(p), steps(), blank),
  text: (p) => (p.w === 'aed' ? `2本の垂線と ∠ACB＝${tx(p.q)}° のときの ∠AED` : `2本の垂線と ∠BAC＝${tx(p.q)}° のときの ∠DME`),
  ask: (p) => ({ text: `$△ABC$ で、$BD⊥AC$、$CE⊥AB$ となるように、辺 $AC$、$AB$ の上に点 $D$、$E$ をとる。${p.w === 'dme' ? '$M$ は辺 $BC$ の中点。' : ''}\n$∠${p.w === 'aed' ? 'ACB' : 'BAC'}=${dg(p.q)}$ のとき、$∠x=∠${p.w === 'aed' ? 'AED' : 'DME'}$ の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      j = altJob(p),
      c = new Chase(b, j.g, j.x),
      Q90 = Q(90);
    c.start(j.given, '**直角が2つ** ある。直角を見たら、「直径」や「円」がかくれていないかを考えよう');
    c.set('BDC', Q90, 'c');
    c.set('BEC', Q90, 'c');
    c.look(eq('∠BDC', '∠BEC=90°'), { label: '2つの直角を見る', goal: '等しい角を見つける', desc: '$BD⊥AC$、$CE⊥AB$ だから、$∠BDC$ も $∠BEC$ も $90°$。どちらも、線分 $BC$ を見ている角', lines: c.hl('BC'), quiz: choose('$∠BDC$ と $∠BEC$ は、どちらも何を見ている角？', '線分 $BC$', [['線分 $DE$', '角の2つの辺が、どこに届いているかを見よう'], ['線分 $AB$', '$D$ から出る辺は、$B$ と $C$ に届いているよ']]), why: why('「BC を見ている角」って、どういうこと？', '頂点から、角の2つの辺をなぞっていくと、**$B$ と $C$ に着く** 角のこと。', [{ fig: figOf(j.g, [{ id: 'd', w: wOf(j.g, 'BDC'), pen: 'a', right: true }, { id: 'e', w: wOf(j.g, 'BEC'), pen: 'd', right: true }], { lines: [segOf(j.g.P, 'DB', { pen: 'a', w: 4 }), segOf(j.g.P, 'DC', { pen: 'a', w: 4 }), segOf(j.g.P, 'EB', { pen: 'd', w: 4 }), segOf(j.g.P, 'EC', { pen: 'd', w: 4 })], alt: '角 BDC の2つの辺も、角 BEC の2つの辺も、B と C に届いている図' }), note: '$D$ から出る辺も、$E$ から出る辺も、$B$ と $C$ に届いている' }], '直角が2つあったら、**同じ線分** を見ていないかを、たしかめよう。') }, ['BDC', 'BEC']);
    j.g.bare = false;
    c.look(say('4点 $B$、$C$、$D$、$E$ は、$#b{BC}$ を **直径** とする円の上にある'), { label: '円をかき加える', goal: '4点が同じ円の上にあることを使う', desc: `$D$ と $E$ は直線 $BC$ の同じ側にあって、角が等しい。円周角が $90°$ なので、$BC$ は直径${p.w === 'dme' ? '。中点の $M$ が、**円の中心** になる' : ''}`, lines: c.hl('BC'), quiz: choose('この円の直径は、どれ？', '$BC$', [['$DE$', '$90°$ の角が見ている線分を、さがそう'], ['$BD$', '円周角が $90°$ になるのは、直径を見ているとき。直角の頂点は $D$ だね']]), why: whyConv('D', 'B', 'C') }, ['BDC', 'BEC']);
    if (p.w === 'aed') {
      c.minus('CBD', ['BDC', 'ACB'], { label: '△BCD の角', goal: '弧 CD に対する円周角を出す', desc: '$△BCD$ の内角の和から、$∠CBD$ を求める', tri: 'BCD', why: whySum(['90°', dg(p.q)]) });
      c.same('CED', 'CBD', 'CD', { goal: '∠x のとなりの角へ移す', lines: [...c.hl('BC BD', 'c'), ...c.hl('CE DE', 'c')], why: whySame(c.q('CBD')), quiz: choose('$∠CBD$ と等しい角は？', '$∠CED$', [['$∠BDE$', '$∠CBD$ は、$⌒{CD}$ に対する円周角。同じ弧を見る角をさがそう'], ['$∠ABD$', '$BD$ が、$∠ABC$ を2等分するとは、かぎらないよ']]) });
      c.minus('AED', ['CED'], { label: '直角からひく', goal: '∠AEC＝90° の、残りの角を求める', desc: '$CE⊥AB$ だから、$∠AEC=90°$。そこから $∠CED$ をひく', from: { ex: '90°', v: Q90 }, why: why('なぜ、90° からひくの？', '$∠AED$ と $∠CED$ を合わせると、垂線の角 $∠AEC=90°$ になるから。', [{ lines: [eq(`∠x+${dg(c.q('CED'))}`, '90°')] }], '$180°$ からひくと、$∠BED$ のほうが出てしまう。') });
    } else {
      c.minus('ABD', ['BAC'], { label: '△ABD の角', goal: '弧 DE に対する円周角を出す', desc: '$BD⊥AC$ なので、$△ABD$ は直角三角形。直角いがいの2つの角の和は $90°$', from: { ex: '90°', v: Q90 }, tri: 'ABD', why: whyRight(dg(p.q)) });
      c.dbl('DME', 'ABD', 'DE', { goal: 'M は中心なので、中心角を求める', desc: '$∠ABD$（$∠EBD$）は $⌒{DE}$ に対する円周角、$∠DME$ は中心角。だから **2倍**', why: whyHalf(num(twice(c.q('ABD'))), 'out') });
    }
    const x = c.q(j.x);
    return b.done({ answer: X(x), check: p.w === 'aed' ? `$∠AED$ と $∠ACB$ は、どちらも $${dg(x)}$。四角形 $BCDE$ は円に内接するので、外角 $∠AED$ は、向かい合う内角 $∠ACB$ と等しくなっている。` : `$MD=ME$（半径）なので、$△MDE$ は二等辺三角形。底角は $(180°-${dg(x)})÷2=${dg(half(rest(x)))}$ で、$∠A$ と同じ大きさになっている。`, doneGoal: GOT });
  },
  make: (t) => (t.chance(0.5) ? vals('alt', [niceAng(t, 40, 75)], ['aed']) : vals('alt', [niceAng(t, 50, 75)], ['dme'])),
};

/* ================= 円に内接する四角形 ================= */

interface QuadP {
  q: Rat;
  w: 'opp' | 'ext';
}
function quadGeo(a: number, ext: boolean): Geo {
  const at: Record<string, number> = { B: 270 - a / 2, C: 270 + a / 2, D: 270 + 1.5 * a };
  at.A = at.D + (360 - 2 * a) * 0.47;
  const g = ring(at, 'AB BC CD DA', { c: [ext ? 148 : 171, 116], R: 88, O: true, alt: '円 O の周の上に4つの頂点がある四角形 ABCD' });
  if (ext) {
    const E: P2 = [Math.min(330, g.P.C[0] + 66), g.P.C[1]];
    g.P.E = E;
    g.names.push({ p: E, v: 'E' });
    g.lines.push(segOf(g.P, 'CE'));
    g.alt += 'と、辺 BC を C のほうへのばした直線の上の点 E';
    g.o = false;
    g.names = g.names.filter((n) => n.v !== 'O');
  }
  return g;
}
const quadJob = (p: QuadP): AngJob => ({ g: quadGeo(num(p.q), p.w === 'ext'), x: p.w === 'opp' ? 'BCD' : 'DCE', given: [['BAD', p.q]] });
const whyExtQuad = (a: Rat): Why => {
  const v = num(a);
  const g = quadGeo(Math.min(120, Math.max(60, v)), true);
  return why('なぜ、外角は向かい合う内角と等しいの？', '$∠C$ をあいだに入れて考える。**$∠A$ と $∠C$** も、**外角と $∠C$** も、たすと $180°$。だから、$∠A$ と外角は等しい。', [
    { fig: figOf(g, [{ id: 'a', w: wOf(g, 'BAD'), v: '●', pen: 'a' }, { id: 'c', w: wOf(g, 'BCD'), v: '○', pen: 'c' }, { id: 'e', w: wOf(g, 'DCE'), v: '●', pen: 'e' }], { alt: '円に内接する四角形の外角は、向かい合う内角と等しい' }), note: '$●+○=180°$ が、2か所にできている' },
  ], '等しいのは **向かい合う** 内角。となりの内角ではない。');
};
export const quad: Sub<QuadP> = {
  kind: {
    k: 'quad',
    name: '円に内接する四角形',
    group: G_INV,
    sub: '向かい合う角・外角',
    form: '四角形 ABCD の4つの頂点は、円の上にある。\n∠A＝{0}° のとき、{a} は？',
    f: [numField('∠A')],
    o: [{ name: '求める角', items: [{ v: 'opp', t: '向かい合う角 ∠C' }, { v: 'ext', t: '外角 ∠DCE（E は BC の延長上）' }] }],
    ex: [vals('quad', [70], ['opp']), vals('quad', [80], ['ext']), vals('quad', [105], ['opp'])],
  },
  read: (v) => ({ w: rOpt(v, 0, ['opp', 'ext'] as const), q: rAng(v, 0, '∠A', 35, 140) }),
  fig: (p, blank) => askFig(quadJob(p), steps(), blank),
  text: (p) => `円に内接する四角形：∠A＝${tx(p.q)}° のとき ${p.w === 'opp' ? '∠C' : '外角 ∠DCE'}`,
  ask: (p) => ({ text: `四角形 $ABCD$ の4つの頂点は、円の周の上にある。${p.w === 'ext' ? '点 $E$ は、辺 $BC$ を $C$ のほうへのばした直線の上にある。' : ''}\n$∠A=${dg(p.q)}$ のとき、$∠x=∠${p.w === 'opp' ? 'BCD' : 'DCE'}$ の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      j = quadJob(p),
      a = num(p.q),
      c = new Chase(b, j.g, j.x, { BAD: '∠A', BCD: '∠C', 'BOD!': '∠BOD"（大）"', BOD: '∠BOD"（小）"' });
    c.start(j.given, '4つの頂点が、ぜんぶ円の上にある。**円に内接する四角形** という');
    if (p.w === 'opp' && a !== 90) {
      const lo = a < 90 ? 'BOD' : 'BOD!',
        up = a < 90 ? 'BOD!' : 'BOD';
      c.draw('OB OD');
      c.dbl(lo, 'BAD', 'BD', { label: '下の弧の中心角', goal: '∠A と同じ弧の、中心角を出す', desc: '半径 $OB$、$OD$ をひく。$∠A$ は、**$C$ のある側** の弧に対する円周角', why: whyHalf(Math.min(170, num(twice(p.q))), 'in') });
      c.minus(up, [lo], { label: '上の弧の中心角', goal: '∠C と同じ弧の、中心角を出す', desc: '$∠C$ は、**$A$ のある側** の弧に対する円周角。その中心角は、1周の残り', from: { ex: '360°', v: Q(360) }, pen: 'd', arc: 'DB', why: why('なぜ、360° からひくの？', '2つの中心角を合わせると、中心のまわりを **ちょうど1周** するから。', [{ lines: [eq(`${dg(twice(p.q))}+"残り"`, '360°')] }], '見ている弧が、上と下のどちらなのかを、いつもたしかめよう。') });
      c.half('BCD', up, 'DB', { goal: '円周角の定理を、もう1回使う', desc: '$∠C$ は、上の弧に対する円周角。中心角の **半分**', why: whyQuad(a) });
    } else {
      c.minus('BCD', ['BAD'], { label: '向かい合う角の和', goal: '∠A と向かい合う、∠C を求める', desc: '円に内接する四角形の、**向かい合う角の和は $180°$**', why: whyQuad(a), ng: [[dg(p.q), p.q, '向かい合う角が等しいのは、平行四辺形。円に内接する四角形では、**和** に目をつけよう'], [`360°-${dg(p.q)}`, qsub(Q(360), p.q), '$360°$ は、中心角の合計だよ']] });
      if (p.w === 'ext') c.minus('DCE', ['BCD'], { label: '一直線からひく', goal: '外角を求める', desc: '$B$、$C$、$E$ は一直線。$∠C$ ととなり合う角なので、$180°$ からひく', why: whyExtQuad(p.q) });
    }
    const x = c.q(j.x);
    return b.done({ answer: X(x), check: p.w === 'opp' ? `向かい合う角をたすと、$∠A+∠C=${dg(p.q)}+${dg(x)}=180°$。円に内接する四角形では、いつもこうなる。` : `外角 $∠DCE$ は、向かい合う内角 $∠A$ と同じ $${dg(x)}$。円に内接する四角形では、いつもこうなる。`, doneGoal: GOT });
  },
  make: (t) => vals('quad', [niceAng(t, 55, 125)], [t.pick(['opp', 'opp', 'ext'])]),
};

interface Quad2P {
  p: Rat;
  q: Rat;
}
const quad2Job = (p: Quad2P): AngJob => {
  const a = num(p.p),
    c = num(p.q),
    left = 360 - 2 * a - 2 * c;
  const A = 90 + (a - c) / 2;
  const at = { A, B: A + 2 * c, C: A + 2 * c + left * 0.52, D: A + 2 * c + left };
  return { g: ring(at, 'AB BC CD DA BD', { alt: '円の周の上に4つの頂点がある四角形 ABCD と、対角線 BD' }), x: 'BCD', given: [['ABD', p.p], ['ADB', p.q]] };
};
export const quad2: Sub<Quad2P> = {
  kind: {
    k: 'quad2',
    name: '内接四角形と対角線',
    group: G_INV,
    sub: '三角形の角を出してから、向かい側へ',
    form: '四角形 ABCD の4つの頂点は、円の上にある。\n∠ABD＝{0}°、∠ADB＝{1}° のとき、∠BCD は？',
    f: [numField('∠ABD'), numField('∠ADB')],
    ex: [vals('quad2', [35, 45]), vals('quad2', [40, 28]), vals('quad2', [50, 42])],
  },
  read(v) {
    const p = rAng(v, 0, '∠ABD', 12, 110),
      q = rAng(v, 1, '∠ADB', 12, 110);
    if (num(p) + num(q) > 145) throw new UserError('2つの角の和は、145° までにしてください（四角形がつぶれてしまうため）');
    return { p, q };
  },
  fig: (p, blank) => askFig(quad2Job(p), steps(), blank),
  text: (p) => `内接四角形：∠ABD＝${tx(p.p)}°、∠ADB＝${tx(p.q)}° のとき ∠BCD`,
  ask: (p) => ({ text: `四角形 $ABCD$ の4つの頂点は、円の周の上にある。$∠ABD=${dg(p.p)}$、$∠ADB=${dg(p.q)}$ のとき、\n$∠x=∠BCD$ の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      j = quad2Job(p),
      c = new Chase(b, j.g, j.x);
    c.start(j.given, '分かっている2つの角は、どちらも $△ABD$ の中にある');
    c.minus('BAD', ['ABD', 'ADB'], { label: '△ABD の角', goal: '∠x と向かい合う角を求める', desc: '$△ABD$ の内角の和から、$∠BAD$ を求める', tri: 'ABD', why: whySum([dg(p.p), dg(p.q)]), quiz: choose('はじめに、どの角を求める？', '$∠x$ と向かい合う $∠BAD$', [['$∠BDC$', '$△BCD$ の中では、分かっている角が1つもないよ'], ['$∠ABC$', '$∠DBC$ が分からないので、まだ求められないね']]) });
    c.minus('BCD', ['BAD'], { label: '向かい合う角の和', goal: '∠BAD と向かい合う、∠x を求める', desc: '円に内接する四角形の、**向かい合う角の和は $180°$**', why: whyQuad(num(c.q('BAD'))), ng: [[dg(c.q('BAD')), c.q('BAD'), '向かい合う角は、等しいのではなく、**たすと** 何度になるかな？']] });
    const x = c.q('BCD');
    return b.done({ answer: X(x), check: `$∠x$ は、$⌒{AB}$ と $⌒{AD}$ を合わせた弧に対する円周角とも見られる。$${dg(p.q)}+${dg(p.p)}=${dg(x)}$ で、同じ答えになる。`, doneGoal: GOT });
  },
  make: (t) =>
    until(() => {
      const p = niceAng(t, 25, 60),
        q = niceAng(t, 25, 60);
      return p !== q && p + q !== 90 && p + q <= 120 ? vals('quad2', [p, q]) : null;
    }),
};

/* ================= 向かい合う辺をのばした交点 ================= */

function qoutGeo(e: number, f: number): Geo {
  const x = (180 - e - f) / 2;
  const A: P2 = [0, 0],
    d1 = -x / 2 - 8,
    d2 = x / 2 - 8;
  const B = polar(A, 1, d1),
    D = polar(A, 1 + (f - e) / 200, d2);
  /* ∠ABC = x + e、∠ADC = x + f（内角） */
  const C = meet(B, polar(B, 1, d1 + 180 - (x + e)), D, polar(D, 1, d2 + 180 + (x + f)))!;
  const E = meet(A, B, D, C)!,
    F = meet(A, D, B, C)!;
  const O = circumcenter(A, B, D),
    R = dist(O, A);
  const fit = fitFn([A, E, F, [O[0] - R, O[1]], [O[0], O[1] + R], [O[0], O[1] - R]], { x0: 34, y0: 24, x1: 309, y1: 214 }, 150);
  const P: Record<string, P2> = { A: fit(A), B: fit(B), C: fit(C), D: fit(D), E: fit(E), F: fit(F) };
  const o = fit(O);
  return { h: 238, O: o, R: dist(o, P.A), P, o: false, lines: ['AE', 'AF', 'DE', 'BF'].map((s) => segOf(P, s)), names: namesOf(P, o, ''), alt: '円に内接する四角形 ABCD。AB と DC をのばした交点が E、AD と BC をのばした交点が F' };
}
interface QoutP {
  e: Rat;
  f: Rat;
}
const qoutX = (p: QoutP): Rat => half(rest(p.e, p.f));
const qoutJob = (p: QoutP): AngJob => ({ g: qoutGeo(num(p.e), num(p.f)), x: 'BAD', given: [['BEC', p.e], ['CFD', p.f]] });
export const qout: Sub<QoutP> = {
  kind: {
    k: 'qout',
    name: '辺をのばした交点',
    group: G_INV,
    sub: 'x をおいて、方程式で解く',
    form: '円に内接する四角形 ABCD で、AB と DC を\nのばした交点が E、AD と BC をのばした交点が F。\n∠E＝{0}°、∠F＝{1}° のとき、∠A は？',
    f: [numField('∠E'), numField('∠F')],
    ex: [vals('qout', [30, 40]), vals('qout', [25, 45]), vals('qout', [34, 42])],
  },
  read(v) {
    const e = rAng(v, 0, '∠E', 15, 70),
      f = rAng(v, 1, '∠F', 15, 70);
    if (num(e) + num(f) > 125) throw new UserError('∠E と ∠F の和は、125° までにしてください（図がつぶれてしまうため）');
    if (Math.abs(num(e) - num(f)) > 35) throw new UserError('∠E と ∠F の差は、35° までにしてください（交点が、図に入らないほど遠くなるため）');
    return { e, f };
  },
  fig: (p, blank) => askFig(qoutJob(p), steps(), blank),
  text: (p) => `内接四角形の辺の延長：∠E＝${tx(p.e)}°、∠F＝${tx(p.f)}° のとき ∠A`,
  ask: (p) => ({ text: `円に内接する四角形 $ABCD$ で、$AB$ と $DC$ をのばした直線の交点を $E$、$AD$ と $BC$ をのばした直線の交点を $F$ とする。\n$∠E=${dg(p.e)}$、$∠F=${dg(p.f)}$ のとき、$∠x=∠A$ の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      j = qoutJob(p),
      c = new Chase(b, j.g, j.x, { BEC: '∠E', CFD: '∠F' }),
      x = qoutX(p),
      [e, f] = [mx(p.e), mx(p.f)];
    c.start(j.given, '分かっているのは、外にできた2つの角だけ。$∠x$ と同じ大きさの角をさがして、**方程式** を作ろう');
    c.known.set(c.xId, { key: j.x, pen: 'e', v: 'x' });
    c.known.set(c.id('DCF'), { key: 'DCF', pen: 'e', v: 'x' });
    c.look(eq('∠DCF', '#e{∠A}=#e{x}'), { label: '等しい外角を見つける', goal: '∠x と同じ大きさの角をさがす', desc: '$∠DCF$ は、四角形 $ABCD$ の $C$ での **外角**。向かい合う内角 $∠A$ と等しい', quiz: choose('$∠x$ と同じ大きさの角は？', '$∠DCF$', [['$∠BCD$', '$∠BCD$ は、$∠A$ と向かい合う角。等しいのではなく、たすと $180°$ だよ'], ['$∠ADC$', '$∠ADC$ は、$∠A$ のとなりの角だよ']]), why: whyExtQuad(x) }, [j.x, 'DCF']);
    c.known.set(c.id('ADC'), { key: 'ADC', pen: 'c', v: `x+${dg(p.f)}` });
    c.look(eq('#c{∠ADC}', `#e{x}+#d{${dg(p.f)}}`), { label: '△CDF の外角', goal: '△ADE の角を、x で表す', desc: '$∠ADC$ は、$△CDF$ の **外角**。となりにない2つの内角 $∠DCF$ と $∠F$ の和', tri: 'CDF', quiz: choose('$∠ADC$ を、$x$ を使って表すと？', M(`x+${dg(p.f)}`), [[M(`180°-x-${dg(p.f)}`), 'それは、$△CDF$ の **内角** $∠CDF$ のほうだよ'], [M(`x+${dg(p.e)}`), '$△CDF$ の中にあるのは、$∠E$ ではなく $∠F$ だね'], ['$180°-x$', '$∠A$ と $∠D$ は、向かい合っていないよ']]), why: whyExt(x, p.f, '$∠ADC$') }, ['DCF', 'CFD', 'ADC']);
    const E = new LinEq(`x+x+${f}+${e}`, '180');
    b.add(E.line(), { label: '方程式を作る', goal: '△ADE の内角の和で、式を立てる', desc: `$△ADE$ の3つの角は、$x$ と $x+${f}$ と $${e}$（単位の ° ははぶく）。たすと $180$`, quiz: choose('$△ADE$ の内角の和を表す式は？', M(`x+(x+${f})+${e}=180`), [[M(`x+(x+${f})=180`), '三角形の角は3つ。$∠E$ も入れよう'], [M(`x+(x+${f})+${e}=360`), '三角形の内角の和は、何度かな？'], num(p.e) !== num(p.f) && [M(`x+(x+${e})+${e}=180`), `$∠ADC$ は、$x+${f}$ だったね`]]), why: why('なぜ、△ADE を使うの？', '3つの角が、どれも **$x$ か、分かっている数** で表せるから。', [{ lines: [say(`$∠A=x$、$∠ADE=x+${dg(p.f)}$、$∠E=${dg(p.e)}$`)] }], '方程式を作るときは、1つの三角形に、分かることを集める。'), ...c.show([j.x, 'ADC', 'BEC'], { tri: 'ADE' }) });
    E.solve(b, { fold: true, goal: '方程式を解いて、x を求める', quiz: false, fig: (d) => (d ? (c.set(j.x, x, 'e'), c.drop('DCF', 'ADC'), { fig: c.show([j.x]).fig }) : null) });
    const y = qadd(x, p.f);
    return b.done({ answer: X(x), check: `$△ADE$ の内角は $${dg(x)}$、$${dg(y)}$、$${dg(p.e)}$ で、たすと $180°$。$△ABF$ でも $${dg(x)}+${dg(rest(y))}+${dg(p.f)}=180°$ になっている。`, doneGoal: GOT });
  },
  make: (t) =>
    until(() => {
      const e = t.ri(20, 50),
        f = t.ri(20, 50);
      return e !== f && (e + f) % 2 === 0 && Math.abs(e - f) <= 20 && e + f <= 90 ? vals('qout', [e, f]) : null;
    }),
};
export { circ, qdiv, sumQ, whyArc };
