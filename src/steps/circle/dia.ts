/* 直径と円周角：半円の三角形（dia1）・直径と4点（dia2）・直径と2本の弦の交点（dia3）。 */
import { fitFn } from '../../figure/anglefig.ts';
import { meet } from '../../figure/geom.ts';
import { Chase, askFig, namesOf, polar, ring, segOf, type AngJob, type Geo, type P2 } from './ring.ts';
import { G_DIA, M, Q, UserError, dg, evenAng, half, niceAng, num, numField, qsub, rAng, rest, tx, type Rat, type Sub } from './base.ts';
import { choose, rOpt, steps, until, vals } from './kitx.ts';
import { GOT, X } from './cen.ts';
import { whyDia, whyExt, whyHalf, whySame, whySum } from './whys.ts';

const rightQ = (k: string, ng: [string, string][]): ReturnType<typeof choose> =>
  choose(`$∠${k}$ の大きさは？`, '$90°$', [...ng, ['このままでは分からない', '$AB$ は **直径**。直径の両はしと、円の周の上の点を結んでいるね'], ['$180°$', '$180°$ なのは、中心角のほう。円周角は、その半分だよ']]);

interface D1 {
  q: Rat;
}
const d1Job = (p: D1): AngJob => ({ g: ring({ A: 180, B: 0, P: 2 * num(p.q) }, 'AB PA PB', { O: true, alt: 'AB を直径とする円 O と、円の周の上の点 P' }), x: 'PBA', given: [['PAB', p.q]] });
export const dia1: Sub<D1> = {
  kind: {
    k: 'dia1',
    name: '直径と三角形',
    group: G_DIA,
    sub: '半円の弧に対する円周角は 90°',
    form: 'AB は円 O の直径。円の上の点 P で、\n∠PAB＝{0}° のとき、∠PBA は？',
    f: [numField('∠PAB')],
    ex: [vals('dia1', [35]), vals('dia1', [52]), vals('dia1', [28])],
  },
  read: (v) => ({ q: rAng(v, 0, '∠PAB', 8, 82, '△PAB ができなくなるため。直角が1つあるので、残りの角は 90° より小さい') }),
  fig: (p, blank) => askFig(d1Job(p), steps(), blank),
  text: (p) => `直径 AB と ∠PAB＝${tx(p.q)}° のときの ∠PBA`,
  ask: (p) => ({ text: `$AB$ は円 $O$ の直径で、点 $P$ は円の周の上にある。$∠PAB=${dg(p.q)}$ のとき、\n$∠x=∠PBA$ の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      j = d1Job(p),
      c = new Chase(b, j.g, j.x);
    c.start(j.given, '分かっている角は1つだけ。もう1つ、図の中にかくれている角をさがそう');
    c.right('APB', 'AB', { why: whyDia(), arc: 'AB', quiz: rightQ('APB', [[M(dg(p.q)), '$∠PAB$ と等しくなる理由は、見つかるかな？']]) });
    c.minus('PBA', ['APB', 'PAB'], { label: '内角の和を使う', goal: '△PAB の、残りの角を求める', desc: '$△PAB$ の内角の和は $180°$。直角と $∠PAB$ をひく', tri: 'PAB', why: whySum(['90°', dg(p.q)]) });
    const x = c.q(j.x);
    return b.done({ answer: X(x), check: `直角いがいの2つの角をたすと、$${dg(p.q)}+${dg(x)}=90°$。直角三角形の内角の和に合っている。`, doneGoal: GOT });
  },
  make: (t) => vals('dia1', [niceAng(t, 20, 70)]),
};

interface D2 {
  q: Rat;
  w: 'a' | 'd' | 'b';
}
const d2Job = (p: D2): AngJob => {
  const a = p.w === 'a' ? num(p.q) : p.w === 'b' ? 90 - num(p.q) : 90 - num(p.q);
  const g = ring({ A: 180, B: 0, C: 2 * a, D: 180 + Math.min(110, Math.max(70, 60 + a)) }, p.w === 'b' ? 'AB AC BC CD AD' : 'AB AC CD AD', { O: true, alt: 'AB を直径とする円 O。点 C は AB の上がわ、点 D は下がわの円の周の上にある' });
  return p.w === 'd' ? { g, x: 'BAC', given: [['ADC', p.q]] } : { g, x: 'ADC', given: [[p.w === 'a' ? 'BAC' : 'ABC', p.q]] };
};
export const dia2: Sub<D2> = {
  kind: {
    k: 'dia2',
    name: '直径と4つの点',
    group: G_DIA,
    sub: '補助線をひいて 90° を作る',
    form: 'AB は円 O の直径。C は上がわ、D は下がわの\n円の上の点。{0}°（{a}）',
    f: [numField('角の大きさ')],
    o: [{ name: '分かっている角 → 求める角', items: [{ v: 'a', t: '∠BAC から ∠ADC' }, { v: 'd', t: '∠ADC から ∠BAC' }] }],
    ex: [vals('dia2', [35], ['a']), vals('dia2', [62], ['d']), vals('dia2', [24], ['a'])],
  },
  read: (v) => {
    const w = rOpt(v, 0, ['a', 'd'] as const);
    return { w, q: rAng(v, 0, w === 'a' ? '∠BAC' : '∠ADC', 12, 78, 'C が、A か B とくっついてしまうため') };
  },
  fig: (p, blank) => askFig(d2Job(p), steps(), blank),
  text: (p) => (p.w === 'a' ? `直径 AB と ∠BAC＝${tx(p.q)}° のときの ∠ADC` : `直径 AB と ∠ADC＝${tx(p.q)}° のときの ∠BAC`),
  ask: (p) => ({ text: `$AB$ は円 $O$ の直径で、点 $C$、$D$ は円の周の上にある。$∠${p.w === 'a' ? 'BAC' : 'ADC'}=${dg(p.q)}$ のとき、\n$∠x=∠${p.w === 'a' ? 'ADC' : 'BAC'}$ の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      j = d2Job(p),
      c = new Chase(b, j.g, j.x);
    c.start(j.given, '**直径** があるのに、直角がまだ見えていない。直角を作る線をさがそう');
    c.draw('BC');
    const q = choose('直径を生かすには、どこに線をひく？', '$B$ と $C$ を結ぶ', [['$O$ と $D$ を結ぶ', '直径の **両はし** $A$、$B$ と、円の周の上の点を結ぶと、直角ができるよ'], ['$C$ から $AB$ に垂線をひく', '直角はできるけれど、$∠ADC$ とつながらないね。円の周の上の点と、直径の両はしに目をつけよう']]);
    c.right('ACB', 'AB', { label: '補助線で直角を作る', goal: '直径の両はしと、C を結ぶ', desc: '弦 $#b{BC}$ をひく。$AB$ は直径だから、**半円の弧に対する円周角** $∠ACB$ は $90°$', quiz: q, why: whyDia(), tri: 'ABC', lines: c.aux });
    if (p.w === 'a') {
      c.minus('ABC', ['ACB', 'BAC'], { label: '内角の和を使う', goal: '△ABC の、残りの角を求める', desc: '$△ABC$ の内角の和は $180°$', tri: 'ABC', why: whySum(['90°', dg(p.q)]) });
      c.same('ADC', 'ABC', 'CA', { lines: [...c.hl('AB BC', 'c'), ...c.hl('AD CD', 'e')], why: whySame(c.q('ABC')), quiz: choose('$∠x$ と等しい角は？', '$∠ABC$', [['$∠BAC$', '$∠x$ の辺は、$A$ と $C$ に届いているね。$⌒{AC}$ に対する円周角をさがそう'], ['$∠ACB$', '$∠ACB$ は、半円の弧に対する角だよ']]) });
    } else {
      c.same('ABC', 'ADC', 'CA', { goal: '△ABC に、分かっている角を集める', lines: [...c.hl('AD CD', 'a'), ...c.hl('AB BC', 'a')], why: whySame(p.q), quiz: choose('$∠ADC$ と等しい角は？', '$∠ABC$', [['$∠BAC$', '$∠ADC$ の辺は、$A$ と $C$ に届いているね。$⌒{AC}$ に対する円周角をさがそう'], ['$∠ACB$', '$∠ACB$ は、半円の弧に対する角だよ']]) });
      c.minus('BAC', ['ACB', 'ABC'], { label: '内角の和を使う', goal: '△ABC の、残りの角を求める', desc: '$△ABC$ の内角の和は $180°$', tri: 'ABC', why: whySum(['90°', dg(p.q)]) });
    }
    const x = c.q(j.x);
    return b.done({ answer: X(x), check: `中心角で見ると、$⌒{AC}$ は $2×${dg(p.w === 'a' ? x : p.q)}$、$⌒{BC}$ は $2×${dg(p.w === 'a' ? p.q : x)}$。たすと $180°$ で、ちょうど半円になる。`, doneGoal: GOT });
  },
  make: (t) => vals('dia2', [niceAng(t, 20, 70)], [t.pick(['a', 'a', 'd'])]),
};

/** AB が直径。弦 AC と BD（外で交わる）か、AD と BC（内で交わる） */
interface D3 {
  c: Rat;
  w: 'out' | 'in';
}
function d3Geo(p: D3): Geo {
  const c = num(p.c),
    m = p.w === 'out' ? 96 : 84;
  const at = { A: 180, B: 0, C: m + c / 2, D: m - c / 2 };
  const pt = (a: number): P2 => polar([0, 0], 1, a);
  const e = p.w === 'out' ? meet(pt(at.A), pt(at.C), pt(at.B), pt(at.D))! : meet(pt(at.A), pt(at.D), pt(at.B), pt(at.C))!;
  const f = fitFn([[-1, 0], [1, 0], [0, 1], [e[0], Math.max(1, e[1])]], { x0: 40, y0: 46, x1: 303, y1: 214 }, 132);
  const O = f([0, 0]),
    R = f([1, 0])[0] - O[0];
  const g = ring(at, p.w === 'out' ? 'AB AC BD OC OD' : 'AB AD BC OC OD', { O: true, c: O, R, h: 236, more: { E: f(e) }, alt: p.w === 'out' ? 'AB を直径とする半円 O。AC と BD をのばした交点が E' : 'AB を直径とする半円 O。弦 AD と BC の交点が E' });
  /* 下の半分はかかず、半円にする */
  g.bare = true;
  g.back = [{ k: 'arc', id: 'ring', c: O, r: R, a0: 0, a1: 180, w: 2 }];
  if (p.w === 'out') g.lines.push(segOf(g.P, 'CE'), segOf(g.P, 'DE'));
  g.names = namesOf(g.P, O, '', ['A', 'B', 'C', 'D']);
  return g;
}
const d3Job = (p: D3): AngJob => ({ g: d3Geo(p), x: p.w === 'out' ? 'CED' : 'AEB', given: [['COD', p.c]] });
export const dia3: Sub<D3> = {
  kind: {
    k: 'dia3',
    name: '半円と2本の弦',
    group: G_DIA,
    sub: '弦の交点にできる角',
    form: 'AB を直径とする半円 O の弧の上に、点 C、D がある。\n∠COD＝{0}°。{a}',
    f: [numField('∠COD')],
    o: [{ name: '求める角', items: [{ v: 'out', t: 'AC と BD をのばした交点 E の ∠CED' }, { v: 'in', t: 'AD と BC の交点 E の ∠AEB' }] }],
    ex: [vals('dia3', [40], ['out']), vals('dia3', [50], ['in']), vals('dia3', [64], ['out'])],
  },
  read(v) {
    const w = rOpt(v, 0, ['out', 'in'] as const);
    return { w, c: rAng(v, 0, '∠COD', 16, w === 'out' ? 90 : 130, w === 'out' ? '交点 E が、図に入らないほど遠くなるため' : 'C と D が、A と B とくっついてしまうため') };
  },
  fig: (p, blank) => askFig(d3Job(p), steps(), blank),
  text: (p) => `半円と ∠COD＝${tx(p.c)}° のときの ${p.w === 'out' ? '∠CED（外の交点）' : '∠AEB（中の交点）'}`,
  ask: (p) => ({ text: `$AB$ を直径とする半円 $O$ の弧の上に、点 $C$、$D$ がある。${p.w === 'out' ? '$AC$ と $BD$ をのばした直線の交点' : '弦 $AD$ と $BC$ の交点'}を $E$ とする。\n$∠COD=${dg(p.c)}$ のとき、$∠x=∠${p.w === 'out' ? 'CED' : 'AEB'}$ の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      j = d3Job(p),
      c = new Chase(b, j.g, j.x),
      hc = half(p.c);
    c.start(j.given, '手がかりは2つ。中心角 $#a{∠COD}$ と、**直径** $AB$');
    if (p.w === 'out') {
      c.draw('BC');
      c.right('ACB', 'AB', { label: '補助線で直角を作る', goal: '直径の両はしと、C を結ぶ', desc: '弦 $#b{BC}$ をひく。$AB$ は直径だから、$∠ACB=90°$', tri: 'ABC', lines: c.aux, why: whyDia(), quiz: choose('直径を生かすには、どこに線をひく？', '$B$ と $C$ を結ぶ', [['$C$ と $D$ を結ぶ', '直径の **両はし** $A$、$B$ と、円の周の上の点を結ぶと、直角ができるよ'], ['$O$ と $E$ を結ぶ', '$OE$ をひいても、大きさの分かる角はふえないよ']]) });
      c.half('CBD', 'COD', 'DC', { goal: '弧 CD に対する円周角を出す', why: whyHalf(num(p.c), 'out') });
      c.minus('CED', ['ACB', 'CBD'].slice(1), { label: '外角からひく', goal: '△BCE の、残りの角を求める', desc: '$∠ACB$ は、$△BCE$ の **外角**。$∠x$ と $∠CBD$ の和なので、$∠CBD$ をひく', from: { ex: '#c{90°}', v: Q(90), key: 'ACB' }, tri: 'BCE', why: whyExt(hc, rest(Q(90), hc), '$∠ACB$', true), ng: [[`90°-${dg(p.c)}`, qsub(Q(90), p.c), '$△BCE$ の中にある角は、中心角ではなく、円周角 $∠CBD$ だよ']] });
    } else {
      c.draw('BD');
      c.right('ADB', 'AB', { label: '補助線で直角を作る', goal: '直径の両はしと、D を結ぶ', desc: '弦 $#b{BD}$ をひく。$AB$ は直径だから、$∠ADB=90°$', tri: 'ABD', lines: c.aux, why: whyDia(), quiz: choose('直径を生かすには、どこに線をひく？', '$B$ と $D$ を結ぶ', [['$C$ と $D$ を結ぶ', '直径の **両はし** $A$、$B$ と、円の周の上の点を結ぶと、直角ができるよ'], ['$O$ と $E$ を結ぶ', '$OE$ をひいても、大きさの分かる角はふえないよ']]) });
      c.half('CBD', 'COD', 'DC', { goal: '弧 CD に対する円周角を出す', why: whyHalf(num(p.c), 'out') });
      c.plus('AEB', 'ADB', 'CBD', { label: '外角を使う', goal: '△BDE の外角を求める', desc: '$∠x$ は、$△BDE$ の **外角**。となりにない2つの内角の和', tri: 'BDE', why: whyExt(Q(90), hc, '$∠x$'), ng: [[`90°+${dg(p.c)}`, qsub(Q(90), qsub(Q(0), p.c)), '$△BDE$ の中にある角は、中心角ではなく、円周角 $∠CBD$ だよ']] });
    }
    const x = c.q(j.x);
    return b.done({ answer: X(x), check: p.w === 'out' ? `$△BCE$ の内角をたすと、$90°+${dg(hc)}+${dg(x)}=180°$（$∠BCE$ は、$180°-90°=90°$）になる。` : `$△BDE$ の残りの角 $∠BED$ は $180°-90°-${dg(hc)}=${dg(rest(Q(90), hc))}$。$∠x$ とたすと $180°$ で、一直線になっている。`, doneGoal: GOT });
  },
  make: (t) =>
    until(() => {
      const w = t.pick(['out', 'in'] as const);
      return vals('dia3', [evenAng(t, 30, w === 'out' ? 76 : 100)], [w]);
    }),
};
export { UserError };
