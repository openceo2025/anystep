/* 弧と円周角：円周の等分（div・divx）・弧の比（arc）・弧の長さ（arl・arp）。 */
import { Chase, arcN, askFig, figOf, polar, ring, wOf, type AngJob, type AngSpec, type ShowOpt } from './ring.ts';
import { dotp, type El } from '../../figure/scene.ts';
import { G_ARC, M, Q, UserError, dg, half, mx, niceAng, num, numField, qadd, qdiv, qmul, qsub, rAng, rLen, rest, twice, tx, type Rat, type Sub } from './base.ts';
import { choose, eq, rOpt, say, steps, until, vals, why, type Vals } from './kitx.ts';
import { LinEq } from '../../kit/algebra.ts';
import { rInt } from '../../kit/vals.ts';
import { GOT, X, arcQuiz, whyArcOf } from './cen.ts';
import { crossRing } from './same.ts';
import { whyArc, whyExt, whyHalf, whyWhole } from './whys.ts';

const TSU = (n: number): string => (n < 10 ? `${n}つ` : `${n}個`);

/* ================= 円周を n 等分 ================= */

interface DivP {
  n: number;
  k: number;
}
const divX = (p: DivP): Rat => Q(180 * p.k, p.n);
function divGeo(n: number, k: number): AngJob['g'] {
  const u = 360 / n,
    A = 270 - (u * k) / 2;
  /* 頂点 P は、残りの点の、まん中あたり */
  const m = k + Math.max(1, Math.round((n - k) / 2));
  const g = ring({ A, B: A + u * k, P: A + u * m }, 'PA PB', { O: true, alt: `円周を ${n} 等分した点。A と B の間には、弧が ${k} つ分ある` });
  g.els = Array.from({ length: n }, (_, i) => dotp(`d${i}`, polar(g.O, g.R, A + u * i), { r: 3.4 }));
  return g;
}
const divJob = (p: DivP): AngJob => ({ g: divGeo(p.n, p.k), x: 'APB', given: [] });
export const div: Sub<DivP> = {
  kind: {
    k: 'div',
    name: '円周を等分した点',
    group: G_ARC,
    sub: '弧がいくつ分かで決まる角',
    form: '円周を {0} 等分した点のうち、\n弧 {1} つ分をはさむ2点 A、B と、点 P。\n∠APB の大きさは？',
    f: [numField('等分する数', ''), numField('弧の数', '')],
    ex: [vals('div', [12, 3]), vals('div', [5, 1]), vals('div', [8, 3]), vals('div', [9, 2])],
    note: 'P は、A、B の反対がわの弧の上の点',
  },
  read(v) {
    const n = rInt(v.f[0], '等分する数'),
      k = rInt(v.f[1], '弧の数');
    if (n < 3 || n > 36) throw new UserError('等分する数は、3 から 36 までの整数にしてください');
    if (k < 1) throw new UserError('弧の数は、1 以上にしてください');
    if (k > n - 2) throw new UserError(`弧の数は、${n - 2} までにしてください（点 P が、残りの弧の上に、少なくとも1つ要るため）`);
    return { n, k };
  },
  fig: (p, blank) => askFig(divJob(p), steps(), blank),
  text: (p) => `円周の ${p.n} 等分点と、弧 ${p.k} つ分に対する円周角`.replace(/(\d\d) つ分/, '$1個分'),
  ask: (p) => ({ text: `円周を **${p.n} 等分** した点がある。$⌒{AB}$ は、等分した弧の **${TSU(p.k)}分**。\n$∠x=∠APB$ の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      j = divJob(p),
      g = j.g,
      c = new Chase(b, g, 'APB'),
      u = Q(360, p.n),
      ce = Q(360 * p.k, p.n),
      x = divX(p);
    c.start([], `点は、円周を同じ長さの弧 ${TSU(p.n)}に分けている。$#b{⌒{AB}}$ は、その ${TSU(p.k)}分`, { arc: 'AB' });
    const P1 = polar(g.O, g.R, num(u) + 270 - (num(u) * p.k) / 2);
    const g1 = { ...g, P: { ...g.P, Z: P1 }, lines: [...g.lines, { id: 'OA', a: g.O, b: g.P.A, help: true }, { id: 'OZ', a: g.O, b: P1, help: true }] };
    const one: AngSpec = { id: 'one', w: wOf(g1, 'AOZ'), pen: 'c', hot: true };
    const xs: AngSpec = { id: c.xId, w: c.w('APB'), v: 'x', pen: 'e', o: 0.5 };
    const f1 = figOf(g1, [xs, one], { alt: `弧1つ分に対する中心角` }, c.last);
    b.add(eq('#c{"弧1つ分の中心角"}', `360°÷${p.n}=#c{${dg(u)}}`), {
      label: '弧1つ分の中心角',
      goal: '等分した弧1つ分の中心角を求める',
      desc: `中心のまわりは1周で $360°$。それを、同じ大きさの ${TSU(p.n)}に分ける`,
      fig: f1,
      quiz: choose('弧1つ分の **中心角** を求める式は？', M(`360°÷${p.n}`), [[M(`180°÷${p.n}`), '$180°$ になるのは、円周ぜんぶの **円周角** を合わせたとき。中心のまわりは、1周で何度かな？'], [M(`360°÷${p.k === 1 ? p.n - 1 : p.k}`), '円周ぜんぶを、いくつに等分したかを見よう'], [M(`360°÷${p.n + 1}`), '点の数と、弧の数は同じだよ']]),
      why: why('なぜ、等しい弧の中心角は等しいの？', '円を中心のまわりに回すと、**同じ長さの弧はぴったり重なる**。だから、中心角も同じ大きさになる。', [{ fig: f1, note: `1周の $360°$ を、同じ大きさの ${TSU(p.n)}に分けた1つ分` }], 'ケーキを、同じ大きさに切り分けるのと同じ。'),
    });
    let g2 = g1;
    if (p.k > 1) {
      g2 = { ...g1, lines: [...g.lines, g1.lines.find((l) => l.id === 'OA')!, { id: 'OB', a: g.O, b: g.P.B, help: true }] };
    }
    const cw: AngSpec = { id: 'cen', w: p.k * 2 > p.n ? wOf(g2, 'AOB!') : wOf(g2, 'AOB'), pen: 'c', hot: true };
    if (p.k > 1)
      b.add(eq('#c{∠AOB}', `${dg(u)}×${p.k}=#c{${dg(ce)}}`), {
        label: `弧 ${TSU(p.k)}分にする`,
        goal: '弧 AB に対する中心角を求める',
        desc: `$#b{⌒{AB}}$ は弧 ${TSU(p.k)}分だから、中心角も ${p.k} 倍`,
        quiz: choose('$⌒{AB}$ に対する中心角は？', M(`${dg(u)}×${p.k}`), [[M(`${dg(u)}×${p.k + 1}`), '$A$ から $B$ までに、点は両はしを入れて数えるけれど、**弧** はいくつあるかな？'], [M(dg(u)), 'それは、弧1つ分だよ'], [M(`${dg(u)}÷${p.k}`), '弧がふえると、角は大きくなるよ']]),
        why: whyArc('弧が1つふえるたびに、角も同じ大きさだけふえる'),
        fig: figOf(g2, [xs, { ...cw, v: '●' }], { arc: 'AB', alt: '弧 AB に対する中心角' }, f1),
      });
    b.group({
      label: '中心角の半分にする',
      goal: '円周角の定理を使う',
      desc: '円周角は、同じ弧に対する中心角の半分',
      quiz: choose('$∠x$ を求める式は？', M(`[1/2]×${dg(ce)}`), [[M(`2×${dg(ce)}`), '円周角は、中心角より小さいよ'], [M(dg(ce)), 'それは、中心角の大きさだよ'], [M(`180°-${dg(ce)}`), '同じ弧に対する、円周角と中心角の関係を思い出そう']]),
    });
    b.step(eq('#e{∠x}', `[1/2]×#c{${dg(ce)}}`), { label: '式にする', desc: '$∠x$ も $∠AOB$ も、$#b{⌒{AB}}$ に対する角', why: whyHalf(Math.min(150, num(ce)), 'in'), fig: figOf(g2, [{ ...xs, o: 1, hot: true }, { ...cw, v: dg(ce) }], { arc: 'AB', alt: '弧 AB に対する円周角と中心角' }) });
    b.step(eq('#e{∠x}', `#e{${dg(x)}}`), { label: '計算する', desc: `$${dg(ce)}$ の半分`, fig: figOf(g, [{ ...xs, o: 1, hot: true, v: dg(x), bold: true }], { arc: 'AB', alt: `円周角 APB は ${tx(x)} 度` }) });
    const one2 = Q(180, p.n);
    return b.done({ answer: X(x), check: `弧1つ分に対する **円周角** は $180°÷${p.n}=${dg(one2)}$。その ${TSU(p.k)}分で $${dg(one2)}×${p.k}=${dg(x)}$。同じ答えになる。`, doneGoal: GOT });
  },
  make: (t) =>
    until(() => {
      const n = t.pick([5, 6, 8, 9, 10, 12, 12, 15, 18]),
        k = t.ri(1, Math.min(7, Math.floor(n * 0.6)));
      return vals('div', [n, k]);
    }),
};

interface DvxP {
  n: number;
  k: number;
  m: number;
}
const dvxJob = (p: DvxP): AngJob => {
  const u = 360 / p.n;
  const free = p.n - p.k - p.m;
  const cd = Math.floor(free / 2);
  const g = crossRing((u * p.k) / 2, (u * p.m) / 2, u * cd, 'AC BD');
  g.els = Array.from({ length: p.n }, (_, i) => dotp(`d${i}`, polar(g.O, g.R, 270 - (u * p.k) / 2 + u * i), { r: 3.4 }));
  g.alt = `円周を ${p.n} 等分した点のうちの4点 A、B、C、D と、点 E で交わる弦 AC、BD`;
  return { g, x: 'BEC', given: [] };
};
export const divx: Sub<DvxP> = {
  kind: {
    k: 'divx',
    name: '等分点と交わる弦',
    group: G_ARC,
    sub: '2本の弦の交点にできる角',
    form: '円周を {0} 等分した点の中に\nA、B、C、D がある。\n弦 AC と BD の交点が E。\n弧 BC は {1} つ分、弧 AD は {2} つ分。\n∠BEC は？',
    f: [numField('等分する数', ''), numField('弧 BC の弧の数', ''), numField('弧 AD の弧の数', '')],
    ex: [vals('divx', [12, 3, 2]), vals('divx', [10, 2, 3]), vals('divx', [9, 1, 3])],
  },
  read(v) {
    const n = rInt(v.f[0], '等分する数'),
      k = rInt(v.f[1], '弧 BC の弧の数'),
      m = rInt(v.f[2], '弧 AD の弧の数');
    if (n < 4 || n > 24) throw new UserError('等分する数は、4 から 24 までの整数にしてください');
    if (k < 1 || m < 1) throw new UserError('弧の数は、どちらも 1 以上にしてください');
    if (k + m > n - 2) throw new UserError(`2つの弧の数の和は、${n - 2} までにしてください（弧 AB と 弧 CD にも、弧が1つずつは要るため）`);
    return { n, k, m };
  },
  fig: (p, blank) => askFig(dvxJob(p), steps(), blank),
  text: (p) => `円周の ${p.n} 等分点で、2本の弦が交わってできる角`,
  ask: (p) => ({ text: `円周を **${p.n} 等分** した点の中に、$A$、$B$、$C$、$D$ がある。$⌒{BC}$ は弧 ${TSU(p.k)}分、$⌒{AD}$ は弧 ${TSU(p.m)}分。\n弦 $AC$ と $BD$ の交点を $E$ とするとき、$∠x=∠BEC$ の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      j = dvxJob(p),
      c = new Chase(b, j.g, 'BEC');
    const u = Q(180, p.n),
      bc = qmul(u, Q(p.k)),
      ad = qmul(u, Q(p.m));
    c.start([], '$E$ は円の周の上の点ではないので、$∠x$ は円周角ではない。**円周角のある三角形** を作ろう', { arc: [['BC', 'a'], ['DA', 'd']] });
    const L = c.draw('AB');
    c.look(say('弦 $#b{AB}$ をひくと、$∠x$ は $△ABE$ の **外角**'), {
      label: '補助線をひく',
      goal: '円周角を2つ作る',
      desc: '$A$ と $B$ を結ぶと、$∠BAC$（$#a{⌒{BC}}$ の円周角）と、$∠ABD$（$#d{⌒{AD}}$ の円周角）ができる',
      lines: L,
      tri: 'ABE',
      arc: [['BC', 'a'], ['DA', 'd']],
      quiz: choose('どこに補助線をひくと、円周角が使える？', '$A$ と $B$ を結ぶ', [['$E$ と円の中心を結ぶ', '弧の数から分かるのは、円周角か中心角。$E$ のまわりの角とは、すぐにつながらないよ'], ['$E$ を通る直径', '直径をひいても、弧の数の分かる円周角は、できないよ']]),
      why: why('なぜ、弦をひくの？', '$∠x$ の頂点 $E$ は円の **内側** にある。円の周の上に頂点をもつ角（円周角）に、おきかえるため。', [{ fig: figOf(j.g, [{ id: 'a', w: c.w('BAC'), v: '●', pen: 'a' }, { id: 'b', w: c.w('ABD'), v: '○', pen: 'd' }, { id: 'x', w: c.w('BEC'), v: '●+○', pen: 'e' }], { lines: L, arc: [['BC', 'a'], ['DA', 'd']], alt: '交点の角は、2つの円周角の和' }), note: '外角は、となりにない2つの内角の和' }], '$C$ と $D$ を結んでも、同じように解ける。'),
    }, ['BEC']);
    const cal = (k: string, ab: string, n: number, v: Rat, pen: 'a' | 'd', other: number): void => {
      c.set(k, v, pen);
      b.add(eq(`#${pen}{∠${k}}`, `180°×[${n}/${p.n}]=#${pen}{${dg(v)}}`), {
        label: `弧 ${TSU(n)}分の円周角`,
        goal: `弧 ${[...ab].sort().join('')} に対する円周角を求める`,
        desc: `円周ぜんぶの円周角は $180°$。$${arcN(ab)}$ は、その $[${n}/${p.n}]$`,
        quiz: choose(`$∠${k}$ を求める式は？`, M(`180°×[${n}/${p.n}]`), [[M(`360°×[${n}/${p.n}]`), 'それは、中心角の大きさ。円周角は、その半分だよ'], [M(`180°×[${other}/${p.n}]`), `$∠${k}$ の辺が届いている弧は、どちらかな？`], [M(`180°×[${n + 1}/${p.n}]`), '点の数ではなく、**弧の数** を数えよう']]),
        ...(pen === 'a' ? { why: whyWhole() } : { why: whyArc() }),
        ...c.show([k], { arc: [[ab, pen]] }),
      });
    };
    cal('BAC', 'BC', p.k, bc, 'a', p.m);
    cal('ABD', 'DA', p.m, ad, 'd', p.k);
    c.plus('BEC', 'BAC', 'ABD', { label: '外角を使う', goal: '△ABE の外角を求める', desc: '$∠x$ は、となりにない2つの内角の和', tri: 'ABE', why: whyExt(bc, ad, '$∠x$') });
    const x = c.q('BEC');
    return b.done({ answer: X(x), check: `2つの弧を合わせると ${TSU(p.k + p.m)}分。$180°×[${p.k + p.m}/${p.n}]=${dg(x)}$ で、いっぺんに計算しても同じになる。`, doneGoal: GOT });
  },
  make: (t) =>
    until(() => {
      const n = t.pick([9, 10, 12, 12, 15]),
        k = t.ri(1, 5),
        m = t.ri(1, 5);
      if (k + m > n - 4 || k === m || (k + m) * 2 === n || (180 * k) % n || (180 * m) % n) return null;
      return vals('divx', [n, k, m]);
    }),
};

/* ================= 弧の比 ================= */

interface ArcP {
  r: [number, number, number];
  w: 'a' | 'b' | 'c';
}
const ARC_OF = { a: 'BC', b: 'CA', c: 'AB' } as const;
const partOf = (p: ArcP): number => p.r[{ c: 0, a: 1, b: 2 }[p.w]];
const arcJob = (p: ArcP): AngJob => {
  const s = p.r[0] + p.r[1] + p.r[2],
    u = 360 / s;
  const B = 270 - (u * p.r[1]) / 2;
  const g = ring({ B, C: B + u * p.r[1], A: B + u * (p.r[1] + p.r[2]) }, 'AB BC CA', { O: false, alt: `円の周の上の3点 A、B、C。弧 AB、BC、CA の長さの比は ${p.r.join('対')}` });
  return { g, x: { a: 'BAC', b: 'ABC', c: 'ACB' }[p.w], given: [] };
};
export const arcr: Sub<ArcP> = {
  kind: {
    k: 'arc',
    name: '弧の比と角',
    group: G_ARC,
    sub: '3つの弧の長さの比から角へ',
    form: '弧 AB、弧 BC、弧 CA の長さの比が\n{0}：{1}：{2} のとき、△ABC の {a} は？',
    f: [numField('弧 AB の比', ''), numField('弧 BC の比', ''), numField('弧 CA の比', '')],
    o: [{ name: '求める角', items: [{ v: 'a', t: '∠A' }, { v: 'b', t: '∠B' }, { v: 'c', t: '∠C' }] }],
    ex: [vals('arc', [3, 4, 5], ['a']), vals('arc', [2, 3, 4], ['c']), vals('arc', [1, 2, 3], ['b'])],
  },
  read(v) {
    const r = [0, 1, 2].map((i) => {
      const n = rInt(v.f[i], ['弧 AB', '弧 BC', '弧 CA'][i] + ' の比');
      if (n < 1 || n > 60) throw new UserError('弧の比は、1 から 60 までの整数で入れてください');
      return n;
    }) as ArcP['r'];
    const s = r[0] + r[1] + r[2];
    if (Math.min(...r) / s < 0.04) throw new UserError('いちばん小さい弧が短すぎて、図がつぶれてしまいます。比の大きさを、もう少し近づけてください');
    return { r, w: rOpt(v, 0, ['a', 'b', 'c'] as const) };
  },
  fig: (p, blank) => askFig(arcJob(p), steps(), blank),
  text: (p) => `弧の比 ${p.r.join('：')} のときの ∠${p.w.toUpperCase()}`,
  ask: (p) => ({ text: `円の周の上に3点 $A$、$B$、$C$ がある。\n$⌒{AB}:⌒{BC}:⌒{CA}=${p.r.join(':')}$ のとき、$∠x=∠${p.w.toUpperCase()}$ の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      j = arcJob(p),
      c = new Chase(b, j.g, j.x),
      s = p.r[0] + p.r[1] + p.r[2],
      ab = ARC_OF[p.w],
      n = partOf(p),
      x = Q(180 * n, s);
    const all: ShowOpt['arc'] = [['AB', 'a'], ['BC', 'c'], ['CA', 'd']];
    c.start([], `弧の長さの比が分かっている。円周角は、**弧の長さに比例する**`, { arc: all });
    c.look(say(`$∠x$ は、$#b{${arcN(ab)}}$ に対する円周角`), { label: 'どの弧に対する角か', goal: '∠x に対する弧をさがす', desc: `$∠x$ の2つの辺は、$${ab[0]}$ と $${ab[1]}$ に届いている`, arc: ab, lines: c.hl(j.x === 'BAC' ? 'AB CA' : j.x === 'ABC' ? 'AB BC' : 'BC CA', 'e'), quiz: arcQuiz(j.x, [...ab].sort().join('')), why: whyArcOf(j.g, j.x, ab) }, [j.x]);
    b.add(eq('"比の合計"', `${p.r.join('+')}=${s}`), {
      label: '比の合計を出す',
      goal: '円周ぜんぶが、いくつ分かを調べる',
      desc: `円周ぜんぶを ${s} とすると、$${arcN(ab)}$ は、その中の ${n}`,
      why: whyWhole(),
      quiz: choose('円周ぜんぶの弧に対する **円周角** を合わせると、何度？', '$180°$', [['$360°$', '$360°$ は、**中心角** の合計。円周角は、その半分だよ'], ['$90°$', '$90°$ は、半円の弧に対する円周角だよ']]),
      ...c.show([j.x], { arc: all }),
    });
    b.group({
      label: '割合をかける',
      goal: '180° のうちの、⌒' + [...ab].sort().join('') + ' の分を求める',
      desc: `円周ぜんぶで $180°$。その $[${n}/${s}]$ が $∠x$`,
      quiz: choose('$∠x$ を求める式は？', M(`180°×[${n}/${s}]`), [[M(`360°×[${n}/${s}]`), '$360°$ で計算すると、**中心角** になるよ'], ...p.r.filter((r) => r !== n).slice(0, 1).map((r): [string, string] => [M(`180°×[${r}/${s}]`), '$∠x$ の辺が届いている弧の比を使おう']), [M(`180°×[${n}/${s - n}]`), 'わるのは、円周ぜんぶの分だよ']]),
    });
    b.step(eq('#e{∠x}', `180°×[${n}/${s}]`), { label: '式にする', desc: `円周ぜんぶの $180°$ のうち、${s} つに分けた ${n} つ分`.replace(/(\d\d) つ/g, '$1個'), why: whyArc(), ...c.show([j.x], { arc: ab }) });
    c.set(j.x, x, 'e');
    b.step(eq('#e{∠x}', `#e{${dg(x)}}`), { label: '計算する', desc: `$180÷${s}×${n}=${mx(x)}$`, ...c.show([j.x], { arc: ab }) });
    const v = p.r.map((r) => Q(180 * r, s));
    return b.done({ answer: X(x), check: `3つの角は、$∠C=${dg(v[0])}$、$∠A=${dg(v[1])}$、$∠B=${dg(v[2])}$。たすと $180°$ で、三角形の内角の和に合う。`, doneGoal: GOT });
  },
  make: (t) =>
    until(() => {
      const r = [t.ri(1, 7), t.ri(1, 7), t.ri(1, 7)],
        s = r[0] + r[1] + r[2];
      if (180 % s || new Set(r).size < 3 || Math.min(...r) / s < 0.1 || Math.max(...r) * 2 > s * 1.3) return null;
      return vals('arc', r, [t.pick(['a', 'b', 'c'])]);
    }),
};

/* ================= 弧の長さと円周角（同じ円） ================= */

interface ArlP {
  l: Rat;
  p: Rat;
  s: Rat;
  w: 'l' | 'a';
}
const arlAng = (p: ArlP): Rat => (p.w === 'l' ? qdiv(qmul(p.p, p.s), p.l) : p.s);
const arlLen = (p: ArlP): Rat => (p.w === 'l' ? p.s : qdiv(qmul(p.l, p.s), p.p));
function arlFig(p: ArlP, st: { x?: boolean; hot?: string; blank?: boolean }, prev?: ReturnType<typeof figOf> | null): ReturnType<typeof figOf> {
  const a = num(p.p),
    q = num(arlAng(p));
  const gap = (360 - 2 * a - 2 * q) / 2;
  const A = 200 - a;
  /* AB は左下、CD は右下。頂点 P・Q は上 */
  const at = { A, B: A + 2 * a, C: A + 2 * a + gap * 0.5, D: A + 2 * a + gap * 0.5 + 2 * q, P: A + 2 * a + gap * 0.5 + 2 * q + gap * 0.75 };
  const g = ring(at, 'PA PB PC PD', { alt: `円の周の上の弧 AB と弧 CD。弧 AB に対する円周角 APB、弧 CD に対する円周角 CPD がある`, R: 78 });
  const lab = (id: string, m: number, v: string, pen: 'a' | 'c' | 'e'): El => ({ k: 'txt', id, p: polar(g.O, g.R + 24, m), v, pen, size: 14.5, bold: true });
  const cm = (v: Rat): string => `${mx(v)}'cm'`;
  const L2 = p.w === 'l' ? (st.blank ? '"③"' : cm(p.s)) : st.x ? cm(arlLen(p)) : "x'cm'";
  const A2 = p.w === 'a' ? (st.blank ? '"③"' : dg(p.s)) : st.x ? dg(arlAng(p)) : 'x';
  return figOf(
    g,
    [
      { id: 'p', w: wOf(g, 'APB'), v: st.blank ? '"②"' : dg(p.p), pen: 'a', ...(st.hot?.includes('p') ? { hot: true } : {}) },
      { id: 'q', w: wOf(g, 'CPD'), v: A2, pen: p.w === 'l' ? 'e' : 'c', ...(st.hot?.includes('q') ? { hot: true } : {}) },
    ],
    { arc: [['AB', 'a'], ['CD', p.w === 'l' ? 'c' : 'e']], els: [lab('l1', at.A + a, st.blank ? '"①"' : cm(p.l), 'a'), lab('l2', at.C + q, L2, p.w === 'l' ? 'c' : 'e')], alt: g.alt },
    prev,
  );
}
export const arl: Sub<ArlP> = {
  kind: {
    k: 'arl',
    name: '弧の長さと円周角',
    group: G_ARC,
    sub: '長さと角の比例を使う',
    form: '弧 AB の長さ {0} cm、円周角 {1}°。\n同じ円の\n{a}＝{2}\nもう一方は？',
    f: [numField('弧 AB の長さ'), numField('弧 AB に対する円周角'), numField('3つめの数')],
    o: [{ name: '分かっているもの', items: [{ v: 'l', t: '弧 CD の長さ（cm）' }, { v: 'a', t: '弧 CD に対する円周角（°）' }] }],
    ex: [vals('arl', [4, 30, 6], ['l']), vals('arl', [5, 25, 40], ['a']), vals('arl', [6, 40, 9], ['l'])],
  },
  read(v) {
    const w = rOpt(v, 0, ['l', 'a'] as const),
      l = rLen(v, 0, '弧 AB の長さ'),
      p = rAng(v, 1, '弧 AB に対する円周角', 8, 140),
      s = w === 'l' ? rLen(v, 2, '弧 CD の長さ') : rAng(v, 2, '弧 CD に対する円周角', 8, 140);
    const r: ArlP = { l, p, s, w };
    const q = num(arlAng(r));
    if (q < 8) throw new UserError(`弧 CD に対する円周角が ${tx(arlAng(r))}° になり、せますぎて図にかけません。弧 CD を、もっと長くしてください`);
    if (q + num(p) > 160) throw new UserError('2つの円周角の和が 160° をこえて、2つの弧が円に入りきりません。角か長さを、小さくしてください');
    return r;
  },
  fig: (p, blank) => arlFig(p, { blank }),
  text: (p) => (p.w === 'l' ? `弧 ${tx(p.l)}cm で円周角 ${tx(p.p)}°、弧 ${tx(p.s)}cm なら？` : `弧 ${tx(p.l)}cm で円周角 ${tx(p.p)}°、円周角 ${tx(p.s)}° なら？`),
  ask: (p) => ({ text: `1つの円で、長さ $${mx(p.l)}'cm'$ の $⌒{AB}$ に対する円周角が $${dg(p.p)}$ である。\n${p.w === 'l' ? `長さ $${mx(p.s)}'cm'$ の $⌒{CD}$ に対する **円周角** $∠x$ の大きさを求めよう。` : `円周角が $${dg(p.s)}$ になる $⌒{CD}$ の **長さ** $x'cm'$ を求めよう。`}` }),
  start: (p) => (p.w === 'l' ? '弧 CD に対する円周角を求める' : '弧 CD の長さを求める'),
  solve(p) {
    const b = steps(),
      toA = p.w === 'l',
      ang = arlAng(p),
      l2 = arlLen(p),
      ans = toA ? ang : l2;
    let f = arlFig(p, {});
    const up = (st: Parameters<typeof arlFig>[1]): { fig: typeof f } => ({ fig: (f = arlFig(p, st, f)) });
    b.start(say('1つの円で、弧の長さと円周角をくらべる'), { label: '問題の図', goal: toA ? '弧 CD に対する円周角を求める' : '弧 CD の長さを求める', desc: '#a{青} の弧は、長さも円周角も分かっている。もう1つの弧とくらべよう', fig: f });
    const [L1, A1, V2] = [mx(p.l), mx(p.p), mx(p.s)];
    b.add(eq('"弧の長さの比"', '"円周角の比"', '='), {
      label: '使うきまりを決める',
      goal: '弧の長さと円周角の関係を思い出す',
      desc: '1つの円では、**円周角の大きさは、弧の長さに比例する**。弧が2倍、3倍になると、円周角も2倍、3倍',
      quiz: choose('1つの円で、弧の長さが2倍になると、円周角は？', '2倍になる', [['変わらない', '変わらないのは、**同じ弧** で、頂点だけが動くとき。いまは、弧の長さがちがうよ'], ['半分になる', '弧が長いほど、角は大きく開くよ'], ['4倍になる', '同じ弧を2つならべた図を、思いうかべよう。角も、2つならぶよ']]),
      why: whyArc(),
      ...up({ hot: 'pq' }),
    });
    const E = toA ? new LinEq(`${L1}x`, mx(qmul(p.s, p.p))) : new LinEq(`${A1}x`, mx(qmul(p.l, p.s)));
    b.add(eq(`${L1}:${toA ? V2 : 'x'}`, `${A1}:${toA ? 'x' : V2}`), {
      label: '比例式を作る',
      goal: '分かっている数を、比の式に入れる',
      desc: `左は弧の長さの比、右は円周角の比。どちらも **$⌒{AB}$：$⌒{CD}$** の順`,
      quiz: choose('正しい比例式は？', M(`${L1}:${toA ? V2 : 'x'}=${A1}:${toA ? 'x' : V2}`), [[M(`${L1}:${toA ? V2 : 'x'}=${toA ? 'x' : V2}:${A1}`), '左が $⌒{AB}$：$⌒{CD}$ の順なら、右も同じ順にしよう'], num(p.l) !== num(p.p) && [M(`${L1}:${A1}=${toA ? 'x' : V2}:${toA ? V2 : 'x'}`), '「長さ：角」の比なら、右も「長さ：角」の順にそろえよう']]),
      why: why('比の順は、どう決めるの？', '**同じ弧のものを、同じ場所** に書く。左の1つめが $⌒{AB}$ なら、右の1つめも $⌒{AB}$。', [{ lines: [eq(`"長さ" #a{${L1}}:${toA ? `#c{${V2}}` : '#e{x}'}`, `"角" #a{${A1}}:${toA ? '#e{x}' : `#c{${V2}}`}`)], note: '同じ色が、同じ弧' }], '順番が逆になると、答えもちがってしまう。'),
      ...up({ hot: 'p' }),
    });
    b.add(eq(toA ? `${L1}×x` : `x×${A1}`, toA ? `${V2}×${A1}` : `${L1}×${V2}`), { label: '比の性質を使う', goal: '比例式を、方程式にする', desc: '$a:b=c:d$ のとき、**外側の積と内側の積は等しい**', why: why('なぜ、かけ算の式になるの？', '比が等しいとき、$a×d=b×c$ が成り立つ（中1で学んだ性質）。', [{ lines: [eq('2:3', '4:6'), eq('2×6', '3×4')], note: 'どちらも $12$' }]), ...up({ hot: 'q' }) });
    E.solve(b, { fold: true, goal: '方程式を解いて、x を求める', quiz: false, fig: (d) => up({ x: d, hot: 'q' }) });
    return b.done({
      answer: toA ? X(ans) : `$x=${mx(ans)}$ だから、$${mx(ans)}'cm'$`,
      check: toA ? `弧の長さは $${mx(qdiv(p.s, p.l))}$ 倍。円周角も $${dg(p.p)}×${mx(qdiv(p.s, p.l))}=${dg(ans)}$ で、同じ倍率になっている。` : `円周角は $${mx(qdiv(p.s, p.p))}$ 倍。弧の長さも $${L1}×${mx(qdiv(p.s, p.p))}=${mx(ans)}$ で、同じ倍率になっている。`,
      doneGoal: toA ? GOT : '弧の長さが分かった！',
    });
  },
  make: (t) =>
    until(() => {
      const w = t.pick(['l', 'a'] as const),
        l = t.ri(2, 9),
        p = niceAng(t, 15, 50),
        s = w === 'l' ? t.ri(2, 14) : niceAng(t, 15, 75);
      const r: ArlP = { l: Q(l), p: Q(p), s: Q(s), w };
      const [a, m] = [arlAng(r), arlLen(r)];
      if (a.d !== 1 || (m.d !== 1 && m.d !== 2) || num(a) < 14 || num(a) + p > 130 || num(m) === l) return null;
      return vals('arl', [l, p, s], [w]);
    }),
};

/* ================= 半径と円周角から弧の長さ ================= */

interface ArpP {
  r: Rat;
  s: Rat;
  w: 'a' | 'l';
}
/** 円周角 */
const arpAng = (p: ArpP): Rat => (p.w === 'a' ? p.s : qdiv(qmul(p.s, Q(90)), p.r));
/** 弧の長さ（π の何倍か） */
const arpLen = (p: ArpP): Rat => (p.w === 'l' ? p.s : qdiv(qmul(p.r, p.s), Q(90)));
const piMx = (q: Rat): string => (q.d === 1 ? `${q.n === 1 ? '' : q.n}π` : `[${q.n}/${q.d}]π`);
function arpFig(p: ArpP, st: { c?: boolean; x?: boolean; hot?: string; blank?: boolean }, prev?: ReturnType<typeof figOf> | null): ReturnType<typeof figOf> {
  const a = num(arpAng(p)),
    c = 2 * a;
  const g = ring({ A: 270 - a, B: 270 + a, P: 90 + Math.min(16, c / 5) }, 'PA PB OA OB', { O: true, R: 80, alt: `半径 ${tx(p.r)} cm の円 O と、弧 AB、円周角 APB` });
  const big = c > 180;
  return figOf(
    g,
    [
      { id: 'p', w: wOf(g, 'APB'), v: p.w === 'a' ? (st.blank ? '"②"' : dg(p.s)) : st.x ? dg(arpAng(p)) : 'x', pen: p.w === 'a' ? 'a' : 'e', ...(st.hot?.includes('p') ? { hot: true } : {}) },
      ...(st.c ? [{ id: 'c', w: wOf(g, big ? 'AOB!' : 'AOB'), v: dg(twice(arpAng(p))), pen: 'c' as const, ...(st.hot?.includes('c') ? { hot: true } : {}) }] : []),
    ],
    {
      arc: [['AB', p.w === 'a' ? 'e' : 'b']],
      els: [
        { k: 'txt', id: 'len', p: polar(g.O, g.R + 22, 270), v: p.w === 'l' ? (st.blank ? '"②"π\'cm\'' : `${piMx(p.s)}'cm'`) : st.x ? `${piMx(arpLen(p))}'cm'` : '？', pen: p.w === 'a' ? 'e' : 'b', size: 14.5, bold: true },
        { k: 'txt', id: 'rad', p: [g.O[0] + 122, g.O[1] + 74], v: st.blank ? "\"半径\"\"①\"'cm'" : `"半径 "${mx(p.r)}'cm'`, size: 13.5, pen: 'd' },
      ],
      alt: g.alt,
    },
    prev,
  );
}
export const arp: Sub<ArpP> = {
  kind: {
    k: 'arp',
    name: '半径と弧の長さ',
    group: G_ARC,
    sub: '円周角から弧の長さ・その逆',
    form: '半径 {0} cm の円の 弧 AB で、\n{a}＝{1}\nもう一方は？',
    f: [numField('半径'), numField('角か、弧の長さ')],
    o: [{ name: '分かっているもの', items: [{ v: 'a', t: '円周角（°）' }, { v: 'l', t: '弧の長さ（×π cm）' }] }],
    ex: [vals('arp', [6, 45], ['a']), vals('arp', [9, 4], ['l']), vals('arp', [10, 36], ['a'])],
    note: '弧の長さが $4π'.concat("'cm'$", ' なら、4 と入れる'),
  },
  read(v) {
    const w = rOpt(v, 0, ['a', 'l'] as const),
      r = rLen(v, 0, '半径');
    if (w === 'a') return { w, r, s: rAng(v, 1, '円周角', 10, 88, '弧 AB が、円の半分より小さい図にするため') };
    const s = rLen(v, 1, '弧の長さ', 300),
      a = num(qdiv(qmul(s, Q(90)), r));
    if (a > 88) throw new UserError(`半径 ${tx(r)} cm の円の半周は ${tx(r)}π cm です。弧の長さは、それより短くしてください`);
    if (a < 10) throw new UserError('弧が短すぎて、図にかけません。弧の長さを、もっと長くしてください');
    return { w, r, s };
  },
  fig: (p, blank) => arpFig(p, { blank }),
  text: (p) => (p.w === 'a' ? `半径 ${tx(p.r)}cm、円周角 ${tx(p.s)}° のときの弧の長さ` : `半径 ${tx(p.r)}cm、弧 ${tx(p.s)}π cm のときの円周角`),
  ask: (p) => ({ text: `半径 $${mx(p.r)}'cm'$ の円 $O$ の周の上に、点 $A$、$B$、$P$ がある。\n${p.w === 'a' ? `$∠APB=${dg(p.s)}$ のとき、$⌒{AB}$ の **長さ** を求めよう。（円周率は $π$）` : `$⌒{AB}$ の長さが $${piMx(p.s)}'cm'$ のとき、$∠x=∠APB$ の大きさを求めよう。`}` }),
  start: (p) => (p.w === 'a' ? '弧 AB の長さを求める' : '∠x の大きさを求める'),
  solve(p) {
    const b = steps(),
      a = arpAng(p),
      c = twice(a),
      L = arpLen(p),
      R = mx(p.r);
    let f = arpFig(p, {});
    const up = (st: Parameters<typeof arpFig>[1]): { fig: typeof f } => ({ fig: (f = arpFig(p, st, f)) });
    const why1 = why('なぜ、円周全体とくらべるの？', '弧の長さは、**中心角に比例** する。1周 $360°$ のとき、弧は円周ぜんぶの $2πr$ になる。', [{ text: `中心角が $90°$ なら、1周の $[1/4]$。だから、弧の長さも、円周の $[1/4]$ になる。` }], '割合に使うのは **中心角**。円周角のまま $360°$ でわらないように。');
    const G = p.w === 'a' ? '弧 AB の長さを求める' : '∠x の大きさを求める';
    b.start(say(p.w === 'a' ? '**円周角** $→$ **中心角** $→$ **弧の長さ** の順に求める' : '**弧の長さ** $→$ **中心角** $→$ **円周角** の順に求める'), { label: '問題の図', goal: G, desc: '弧の長さと直接つながるのは、**中心角**。円周角とは、中心角を通してつながる', fig: f });
    if (p.w === 'a') {
      b.add(eq('#c{∠AOB}', `2×#a{${dg(a)}}=#c{${dg(c)}}`), { label: '中心角を求める', goal: '弧の長さとつながる、中心角を出す', desc: '中心角は、同じ弧に対する円周角の **2倍**', why: whyHalf(num(c), 'in'), quiz: choose('弧の長さを出すために、先に求めるのは？', '中心角 $∠AOB$', [['弦 $AB$ の長さ', '弦の長さと弧の長さは、比例しないよ'], ['$∠OAB$ の大きさ', '弧の長さは、おうぎ形の **中心の角** で決まるよ']]), ...up({ c: true, hot: 'pc' }) });
      b.group({ label: '弧の長さの式', goal: '円周のうちの、割合を考える', desc: `円周は $2π×${R}$。そのうち、中心角 $${dg(c)}$ の分だけ`, quiz: choose('$⌒{AB}$ の長さを求める式は？', M(`2π×${R}×[${mx(c)}/360]`), [[M(`2π×${R}×[${mx(a)}/360]`), '$360°$ とくらべるのは、円周角ではなく、中心角だよ'], [M(`π×${R}^2×[${mx(c)}/360]`), 'それは、おうぎ形の **面積** の式だよ'], [M(`2π×${R}×[${mx(c)}/180]`), '1周の中心角は、何度かな？']]) });
      b.step(eq("#e{⌒{AB}}", `2π×${R}×[${mx(c)}/360]`), { label: '式にする', desc: `$360°$ のうちの $${dg(c)}$ の分`, why: why1, ...up({ c: true, hot: 'c' }) });
      const k = qdiv(c, Q(360));
      b.step(eq("#e{⌒{AB}}", `${piMx(twice(p.r))}×${mx0(k)}`), { label: '約分する', desc: `$[${mx(c)}/360]=${mx0(k)}$、$2π×${R}=${piMx(twice(p.r))}$`, ...up({ c: true, hot: 'c' }) });
      b.step(eq("#e{⌒{AB}}", `#e{${piMx(L)}}`), { label: '計算する', desc: `弧の長さは $${piMx(L)}'cm'$`, ...up({ c: true, x: true }) });
      return b.done({ answer: `$${piMx(L)}'cm'$`, check: `円周は $${piMx(twice(p.r))}'cm'$。その ${num(c) < 180 ? '半分' : '全部'}より短くなっている。円周角の割合で見ても、$[${mx(a)}/180]$ と $[${mx(c)}/360]$ は同じ大きさ。`, doneGoal: '弧の長さが分かった！' });
    }
    const k = qdiv(p.s, twice(p.r));
    b.add(eq('"円周"', `2π×${R}=${piMx(twice(p.r))}`), { label: '円周を求める', goal: '弧が、円周のどれだけにあたるか調べる', desc: `半径 $${R}'cm'$ の円の、1周の長さ`, quiz: choose(`弧の長さ $${piMx(p.s)}'cm'$ を、何とくらべる？`, '円周の長さ', [['円の面積', '長さは、長さとくらべよう'], ['直径の長さ', '弧は、円周の一部だよ']]), why: why1, ...up({}) });
    b.group({ label: '中心角を求める', goal: '弧 AB に対する中心角を求める', desc: `弧は、円周の $${mx0(k)}$。中心角も、$360°$ の $${mx0(k)}$`, quiz: choose('$∠AOB$ を求める式は？', M(`360°×[${mx(p.s)}π/${piMx(twice(p.r))}]`), [[M(`180°×[${mx(p.s)}π/${piMx(twice(p.r))}]`), 'それは、円周角の大きさ。1周の中心角は、何度かな？'], [M(`360°×[${mx(p.s)}π/${piMx(p.r)}]`), '円周は、直径 × $π$。半径の2倍にしよう']]) });
    b.step(eq('#c{∠AOB}', `360°×${mx0(k)}`), { label: '割合をかける', desc: `$[${mx(p.s)}π/${piMx(twice(p.r))}]=${mx0(k)}$`, why: why('なぜ、同じ割合をかけるの？', '弧の長さと中心角は比例する。弧が円周の $'.concat(mx0(k), '$ なら、角も1周の $', mx0(k), '$。'), [{ lines: [eq('"弧÷円周"', mx0(k)), eq('"中心角÷360°"', mx0(k))] }]), ...up({}) });
    b.step(eq('#c{∠AOB}', `#c{${dg(c)}}`), { label: '計算する', desc: `$360×${mx0(k)}=${mx(c)}$`, ...up({ c: true, hot: 'c' }) });
    b.add(eq('#e{∠x}', `[1/2]×#c{${dg(c)}}=#e{${dg(a)}}`), { label: '円周角にする', goal: '円周角の定理を使う', desc: '円周角は、中心角の **半分**', why: whyHalf(num(c), 'in'), quiz: choose('$∠x$ は、どうやって求める？', '中心角を半分にする', [['中心角を2倍する', '円周角は、中心角より小さいよ'], ['$180°$ から中心角をひく', '同じ弧に対する、円周角と中心角の関係を思い出そう']]), ...up({ c: true, x: true, hot: 'pc' }) });
    return b.done({ answer: X(a), check: `逆にたしかめる。中心角 $${dg(c)}$ の弧の長さは $2π×${R}×[${mx(c)}/360]=${piMx(L)}$ で、もとの長さにもどる。`, doneGoal: GOT });
  },
  make: (t) =>
    until(() => {
      const r = t.pick([3, 4, 5, 6, 8, 9, 10, 12, 15, 18]);
      if (t.chance(0.6)) {
        const a = t.pick([15, 18, 20, 30, 36, 40, 45, 50, 60, 72, 75]);
        const q = Q(r * a, 90);
        return q.d <= 2 ? vals('arp', [r, a], ['a']) : null;
      }
      const l = t.ri(1, r - 1);
      return (90 * l) % r === 0 && (90 * l) / r >= 15 && (90 * l) / r <= 80 ? vals('arp', [r, l], ['l']) : null;
    }),
};
/** 小数でなく、分数で書く */
const mx0 = (q: Rat): string => (q.d === 1 ? String(q.n) : `[${q.n}/${q.d}]`);
export { half, qadd, qsub, rest };
export type { Vals };
