/* 円周角と三角形の性質の組み合わせ：交わる2本の弦（same）・となり合う弧（add）・半径の二等辺三角形（rad1・rad2・rad3）。 */
import { Chase, askFig, mid, ring, segOf, type AngJob, type LineSpec, type P2 } from './ring.ts';
import { meet } from '../../figure/geom.ts';
import { G_CEN, M, UserError, dg, evenAng, half, ngd, niceAng, num, numField, qadd, qsub, rAng, rest, twice, tx, type Rat, type Sub } from './base.ts';
import { choose, rOpt, say, steps, until, vals } from './kitx.ts';
import { GOT, X, arcQuiz, whyArcOf } from './cen.ts';
import { whyExt, whyHalf, whyIso, whySame, whySum } from './whys.ts';

/* ================= 交わる2本の弦 ================= */

const SECOND = ['acd', 'cbd', 'bec'] as const,
  ASKS = ['bec', 'aeb', 'bcd', 'acd'] as const;
type Second = (typeof SECOND)[number];
type AskS = (typeof ASKS)[number];
interface SameP {
  p: Rat;
  s: Rat;
  w: Second;
  a: AskS;
}
const KEYS: Record<Second | AskS, string> = { acd: 'ACD', cbd: 'CBD', bec: 'BEC', aeb: 'AEB', bcd: 'BCD' };
const CAN: Record<Second, AskS[]> = { acd: ['bec', 'aeb'], cbd: ['bcd'], bec: ['acd'] };
/** 四角形 ABCD の対角線 AC、BD が E で交わる図。弧 BC は 2p、弧 AD は 2q、弧 CD は 2r（まだ決まっていないときは、見やすい大きさ） */
export function crossRing(p: number, q: number, cd: number, segs: string, o: { O?: boolean } = {}): AngJob['g'] {
  const at = { B: 270 - p, C: 270 + p, D: 270 + p + cd, A: 270 + p + cd + 2 * q };
  const g = ring(at, segs, { alt: '円の周の上の4点 A、B、C、D と、点 E で交わる2本の弦 AC、BD', O: o.O });
  const E = meet(g.P.A, g.P.C, g.P.B, g.P.D)!;
  g.P.E = E;
  g.names.push({ p: E, v: 'E' });
  return g;
}
const sameJob = (p: SameP): AngJob => {
  const a = num(p.p),
    s = num(p.s);
  let q: number, cd: number;
  if (p.w === 'cbd') {
    cd = 2 * s;
    q = (180 - a - s) * 0.52;
  } else {
    q = p.w === 'acd' ? s : s - a;
    const left = 360 - 2 * a - 2 * q;
    cd = left / 2 + Math.min(14, left * 0.12);
  }
  return { g: crossRing(a, q, cd, p.w === 'cbd' ? 'AB AC BD CD BC' : 'AB AC BD CD'), x: KEYS[p.a], given: [['BAC', p.p], [KEYS[p.w], p.s]] };
};
const T2: Record<Second, string> = { acd: '∠ACD', cbd: '∠CBD', bec: '∠BEC' };
const NG_SAME = (k: string, F: string, other: string): ReturnType<typeof choose> =>
  choose(`$∠${k}$ と等しいと言える角は？`, `$∠${F}$`, [
    [`$∠${other}$`, `$∠${k}$ と $∠${other}$ は、ちがう弧に対する角だよ。辺が届いている2点をくらべよう`],
    ['$∠AEB$', '$E$ は、円の周の上の点ではないね。円周角は、頂点が円の周の上にある角だよ'],
  ]);
export const same: Sub<SameP> = {
  kind: {
    k: 'same',
    name: '交わる2本の弦と角',
    group: G_CEN,
    sub: '同じ弧の円周角と、外角・内角の和',
    form: '円の上の4点 A、B、C、D。弦 AC と BD が E で交わる。\n∠BAC＝{0}°、{a}＝{1}° のとき、\n{b} の大きさは？',
    f: [numField('∠BAC'), numField('2つめの角')],
    o: [
      { name: '2つめの角', items: SECOND.map((v) => ({ v, t: T2[v] })) },
      { name: '求める角', items: ASKS.map((v) => ({ v, t: `∠${KEYS[v]}` })) },
    ],
    ex: [vals('same', [40, 35], ['acd', 'bec']), vals('same', [48, 30], ['acd', 'aeb']), vals('same', [50, 45], ['cbd', 'bcd']), vals('same', [35, 80], ['bec', 'acd'])],
    note: '4点は、左上から反時計まわりに A、B、C、D',
  },
  read(v) {
    const w = rOpt(v, 0, SECOND),
      a = rOpt(v, 1, ASKS);
    const p = rAng(v, 0, '∠BAC', 12, 130),
      s = rAng(v, 1, T2[w], 12, 165);
    if (w === (a as string)) throw new UserError('分かっている角と、求める角が同じです。べつの角をえらんでください');
    if (!CAN[w].includes(a)) throw new UserError(`∠BAC と ${T2[w]} だけでは、∠${KEYS[a]} は1つに決まりません。${T2[w]} が分かっているときは、${CAN[w].map((x) => `∠${KEYS[x]}`).join(' か ')} をえらんでください`);
    if (w === 'bec' ? num(s) - num(p) < 10 : num(p) + num(s) > 165) throw new UserError(w === 'bec' ? '∠BEC は、∠BAC より 10° 以上大きくしてください（外角は、内角の1つより大きくなるため）' : '2つの角の和は、165° までにしてください（三角形ができなくなるため）');
    return { p, s, w, a };
  },
  fig: (p, blank) => askFig(sameJob(p), steps(), blank),
  text: (p) => `∠BAC＝${tx(p.p)}°、${T2[p.w]}＝${tx(p.s)}° のとき ∠${KEYS[p.a]}`,
  ask: (p) => ({ text: `円の周の上に4点 $A$、$B$、$C$、$D$ があり、弦 $AC$ と $BD$ が点 $E$ で交わっている。\n$∠BAC=${dg(p.p)}$、$∠${KEYS[p.w]}=${dg(p.s)}$ のとき、$∠x=∠${KEYS[p.a]}$ の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      j = sameJob(p),
      c = new Chase(b, j.g, j.x);
    c.start(j.given, `分かっている角は2つ。$∠x$ をふくむ三角形に、角を集めていこう`);
    if (p.w === 'cbd') {
      c.same('BDC', 'BAC', 'BC', { goal: '△BCD に、分かっている角を集める', lines: [...c.hl('AB AC', 'a'), ...c.hl('BD CD', 'a')], quiz: NG_SAME('BDC', 'BAC', 'CBD'), why: whySame(p.p) });
      c.minus('BCD', ['BDC', 'CBD'], { label: '内角の和を使う', goal: '△BCD の、残りの角を求める', desc: '$△BCD$ の内角の和は $180°$。分かっている2つの角をひく', tri: 'BCD', why: whySum([dg(p.p), dg(p.s)]) });
    } else if (p.w === 'bec') {
      c.minus('ABD', ['BAC'], { label: '外角からひく', goal: '△ABE の、もう1つの角を求める', desc: '$∠BEC$ は $△ABE$ の **外角**。となりにない2つの内角の和なので、$∠BAC$ をひくと $∠ABD$', from: { ex: `#d{${dg(p.s)}}`, v: p.s, key: 'BEC' }, tri: 'ABE', why: whyExt(p.p, qsub(p.s, p.p), '$∠BEC$', true), ng: [[`180°-(${dg(p.s)}+${dg(p.p)})`, rest(p.s, p.p), '$∠BEC$ は、$△ABE$ の内角ではなく、**外角** だよ'], [`180°-${dg(p.s)}`, rest(p.s), 'それは、$∠AEB$ の大きさだね']] });
      c.same('ACD', 'ABD', 'DA', { lines: [...c.hl('AB BD', 'c'), ...c.hl('AC CD', 'e')], quiz: NG_SAME('ACD', 'ABD', 'BAC'), why: whySame(c.q('ABD')) });
    } else {
      c.same('ABD', 'ACD', 'DA', { goal: '△ABE に、分かっている角を集める', lines: [...c.hl('AC CD', 'd'), ...c.hl('AB BD', 'd')], quiz: NG_SAME('ABD', 'ACD', 'BAC'), why: whySame(p.s) });
      if (p.a === 'bec') c.plus('BEC', 'BAC', 'ABD', { label: '外角を使う', goal: '△ABE の外角を求める', desc: '$∠x$ は $△ABE$ の **外角**。となりにない2つの内角の和になる', tri: 'ABE', why: whyExt(p.p, p.s, '$∠x$') });
      else c.minus('AEB', ['BAC', 'ABD'], { label: '内角の和を使う', goal: '△ABE の、残りの角を求める', desc: '$△ABE$ の内角の和は $180°$。分かっている2つの角をひく', tri: 'ABE', why: whySum([dg(p.p), dg(p.s)]) });
    }
    const x = c.q(j.x);
    const other = p.a === 'bec' ? `$∠AEB=180°-${dg(x)}=${dg(rest(x))}$。$△ABE$ の3つの内角をたすと、$${dg(p.p)}+${dg(p.s)}+${dg(rest(x))}=180°$ になる。` : p.a === 'acd' ? `$△CDE$ で見ても、$∠BDC=${dg(p.p)}$（$⌒{BC}$ の円周角）。外角は $${dg(p.p)}+${dg(x)}=${dg(p.s)}$ で、$∠BEC$ と合う。` : `3つの内角をたすと、$${dg(p.p)}+${dg(p.s)}+${dg(x)}=180°$ になっている。`;
    return b.done({ answer: X(x), check: other, doneGoal: GOT });
  },
  make: (t) =>
    until(() => {
      const w = t.pick(['acd', 'acd', 'acd', 'cbd', 'cbd', 'bec'] as const),
        a = t.pick(CAN[w]);
      const p = niceAng(t, 25, 65),
        s = w === 'bec' ? p + niceAng(t, 20, 60) : niceAng(t, 20, 65);
      if (p === s || (w !== 'bec' && p + s === 90) || s === 90 || s === 2 * p) return null;
      return vals('same', [p, s], [w, a]);
    }),
};

/* ================= となり合う弧 ================= */

interface AddP {
  p: Rat;
  q: Rat;
  a: 'o' | 'p';
}
const addJob = (p: AddP): AngJob => {
  const [a, c] = [num(p.p), num(p.q)];
  const s = a + c,
    A = 270 - s;
  const free = 360 - 2 * s;
  const at = { A, B: A + 2 * a, C: A + 2 * s, Q: A + 2 * s + free * 0.33, P: A + 2 * s + free * 0.68 };
  /* ∠APB はせまいので、文字が入るはばの所まで、下げて書く */
  const d = 14 / Math.tan((a * Math.PI) / 360);
  return { g: { ...(p.a === 'p' && d < 96 ? { at: { APB: Math.max(70, d) } } : {}), wide: [p.a === 'o' ? 'AOC' : 'APC'], ...ring(at, p.a === 'o' ? 'PA PB QB QC OA OC' : 'PA PB QB QC PC', { O: p.a === 'o', alt: '円の周の上に、点 A、B、C、Q、P がこの順にならぶ図' }) }, x: p.a === 'o' ? 'AOC' : 'APC', given: [['APB', p.p], ['BQC', p.q]] };
};
export const add: Sub<AddP> = {
  kind: {
    k: 'add',
    name: 'となり合う弧の角',
    group: G_CEN,
    sub: '2つの弧を合わせた弧の角',
    form: '円の上に A、B、C、Q、P がこの順にある。\n∠APB＝{0}°、∠BQC＝{1}° のとき、\n{a} の大きさは？',
    f: [numField('∠APB'), numField('∠BQC')],
    o: [{ name: '求める角', items: [{ v: 'o', t: '中心角 ∠AOC' }, { v: 'p', t: '円周角 ∠APC' }] }],
    ex: [vals('add', [25, 30], ['o']), vals('add', [20, 35], ['p']), vals('add', [32, 28], ['o'])],
  },
  read(v) {
    const p = rAng(v, 0, '∠APB', 10, 75),
      q = rAng(v, 1, '∠BQC', 10, 75);
    const a = rOpt(v, 0, ['o', 'p'] as const);
    if (num(p) + num(q) > 88) throw new UserError('2つの角の和は、88° までにしてください（合わせた弧が、円の半分より大きくなるため）');
    return { p, q, a };
  },
  fig: (p, blank) => askFig(addJob(p), steps(), blank),
  text: (p) => `∠APB＝${tx(p.p)}°、∠BQC＝${tx(p.q)}° のとき ${p.a === 'o' ? '中心角 ∠AOC' : '∠APC'}`,
  ask: (p) => ({ text: `円の周の上に、点 $A$、$B$、$C$、$Q$、$P$ がある。${p.a === 'o' ? '$O$ は円の中心。' : ''}\n$∠APB=${dg(p.p)}$、$∠BQC=${dg(p.q)}$ のとき、$∠x=∠A${p.a === 'o' ? 'O' : 'P'}C$ の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      j = addJob(p),
      c = new Chase(b, j.g, j.x);
    c.start(j.given, '分かっているのは、$⌒{AB}$ に対する円周角と、$⌒{BC}$ に対する円周角');
    c.look(say('$⌒{AC}$ は、$#a{⌒{AB}}$ と $#d{⌒{BC}}$ を合わせた弧'), {
      label: '弧を2つに分ける',
      goal: '∠x の弧と、分かっている角の弧をくらべる',
      desc: '$∠x$ は $⌒{AC}$ に対する角。その弧は、点 $B$ で **2つに分けられる**',
      arc: [['AB', 'a'], ['BC', 'd']],
      quiz: arcQuiz(p.a === 'o' ? 'AOC' : 'APC', 'AC', [['$⌒{AB}$', '角の辺は、$A$ とどこに届いているかな？'], ['$⌒{BC}$', '角の辺は、$C$ とどこに届いているかな？']]).map((q) => (p.a === 'o' ? { ...q, q: '$∠AOC$ は、どの弧に対する中心角？' } : q)),
      why: whyArcOf(j.g, p.a === 'o' ? 'AOC' : 'APC', 'AC'),
    }, [j.x, 'APB', 'BQC']);
    const s = qadd(p.p, p.q);
    if (p.a === 'o') {
      c.draw('OB');
      c.dbl('AOB', 'APB', 'AB', { goal: '弧 AB に対する中心角を求める', desc: '半径 $OB$ をひく。$⌒{AB}$ に対する中心角は、円周角の **2倍**', why: whyHalf(num(twice(p.p)), 'in') });
      c.dbl('BOC', 'BQC', 'BC', { goal: '弧 BC に対する中心角を求める', desc: '$⌒{BC}$ でも同じように、中心角は円周角の **2倍**', pen: 'd' });
      c.plus('AOC', 'AOB', 'BOC', { label: '中心角をたす', goal: '2つの中心角を合わせる', desc: '$∠AOC$ は、$∠AOB$ と $∠BOC$ を合わせた角', arc: [['AB', 'a'], ['BC', 'd']], why: whyAdd() });
    } else {
      c.same('BPC', 'BQC', 'BC', { goal: '∠x の中に、角を集める', desc: '$∠BQC$ の頂点を、円の上で $P$ まですべらせる。$⌒{BC}$ に対する円周角だから、**大きさは同じ**', lines: [...c.hl('QB QC', 'd'), ...c.hl('PB PC', 'd')], quiz: choose('$∠BPC$ の大きさは？', M(dg(p.q)), ngd(p.q, [[p.p, '$∠APB$ とは、ちがう弧に対する角だよ'], [half(p.q), '半分にするのは、中心角から円周角を出すとき'], [twice(p.q), '$P$ は中心ではなく、円の周の上の点だよ']])), why: whySame(p.q) });
      c.plus('APC', 'APB', 'BPC', { label: '2つの角をたす', goal: 'となり合う2つの角を合わせる', desc: '$∠x$ は、$∠APB$ と $∠BPC$ を合わせた角', arc: [['AB', 'a'], ['BC', 'd']], why: whyAdd() });
    }
    const x = c.q(j.x);
    return b.done({ answer: X(x), check: p.a === 'o' ? `$⌒{AC}$ に対する円周角は $${dg(p.p)}+${dg(p.q)}=${dg(s)}$。中心角はその2倍で $${dg(x)}$。べつの順で計算しても、同じになる。` : `中心角で見ると、$2×${dg(p.p)}+2×${dg(p.q)}=${dg(twice(s))}$。その半分は $${dg(x)}$ で、合っている。`, doneGoal: GOT });
  },
  make: (t) =>
    until(() => {
      const p = niceAng(t, 15, 45),
        q = niceAng(t, 15, 45);
      return p !== q && p + q <= 80 && p + q >= 40 ? vals('add', [p, q], [t.pick(['o', 'p'])]) : null;
    }),
};
const whyAdd = (): ReturnType<typeof whySum> => ({
  title: 'なぜ、たしてよいの？',
  rule: '弧をつなぐと、その弧に対する角も、**となり合ってつながる**。だから、合わせた弧に対する角は、2つの角の和になる。',
  blocks: [{ lines: [say('$⌒{AC}$ ＝ $#a{⌒{AB}}$ ＋ $#d{⌒{BC}}$')], note: '円周角どうし、中心角どうしなら、どちらでもたせる' }, { text: '円周角と中心角を、まぜてたすことはできない。先に、どちらかにそろえる。' }],
  warn: '**中心角どうし**、または **円周角どうし** にそろえてから、たそう。',
});

/* ================= 半径の二等辺三角形（1つの角） ================= */

interface Rad1P {
  q: Rat;
  w: 'b' | 'p';
}
const tick = (g: AngJob['g'], ...ks: string[]): LineSpec[] => ks.map((k) => segOf(g.P, k, { tick: 1, pen: 'b', w: 3.6 }));
const rad1Job = (p: Rad1P): AngJob => {
  const base = p.w === 'b' ? num(p.q) : 90 - num(p.q),
    c = 180 - 2 * base;
  return { g: ring({ A: 270 - c / 2, B: 270 + c / 2, P: 90 + Math.min(18, c / 5) }, 'OA OB AB PA PB', { O: true, alt: '円 O の周の上の3点 A、B、P と、半径 OA、OB、弦 AB' }), x: p.w === 'b' ? 'APB' : 'OAB', given: [[p.w === 'b' ? 'OAB' : 'APB', p.q]] };
};
export const rad1: Sub<Rad1P> = {
  kind: {
    k: 'rad1',
    name: '半径と弦の三角形',
    group: G_CEN,
    sub: '底角から円周角・円周角から底角',
    form: '円 O の周の上に、点 A、B、P がある。\n{a}＝{0}° のとき、もう一方の角は？',
    f: [numField('角の大きさ')],
    o: [{ name: '分かっている角', items: [{ v: 'b', t: '∠OAB' }, { v: 'p', t: '∠APB' }] }],
    ex: [vals('rad1', [35], ['b']), vals('rad1', [58], ['p']), vals('rad1', [20], ['b'])],
    note: '∠OAB から ∠APB、または、∠APB から ∠OAB を求める',
  },
  read: (v) => ({ w: rOpt(v, 0, ['b', 'p'] as const), q: rAng(v, 0, v.o[0] === 'p' ? '∠APB' : '∠OAB', v.o[0] === 'p' ? 15 : 6, v.o[0] === 'p' ? 84 : 75) }),
  fig: (p, blank) => askFig(rad1Job(p), steps(), blank),
  text: (p) => (p.w === 'b' ? `∠OAB＝${tx(p.q)}° のときの円周角 ∠APB` : `円周角 ∠APB＝${tx(p.q)}° のときの ∠OAB`),
  ask: (p) => ({ text: `円 $O$ の周の上に、点 $A$、$B$、$P$ がある。$∠${p.w === 'b' ? 'OAB' : 'APB'}=${dg(p.q)}$ のとき、\n$∠x=∠${p.w === 'b' ? 'APB' : 'OAB'}$ の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      j = rad1Job(p),
      c = new Chase(b, j.g, j.x);
    const apex = p.w === 'b' ? num(rest(twice(p.q))) : num(twice(p.q));
    c.start(j.given, '図の中に、**半径が2本** ある。どんな三角形ができているかな');
    const eqs = tick(j.g, 'OA', 'OB');
    const isoQ = choose('$△OAB$ は、どんな三角形？', '二等辺三角形', [['正三角形', '$OA=OB$ は言えるけれど、$AB$ も同じ長さとは、言えないよ'], ['直角三角形', '$90°$ だと分かっている角は、ないよ']]);
    if (p.w === 'b') {
      c.look(say('$OA=OB$ だから、$△OAB$ は **二等辺三角形**'), { label: '半径に目をつける', goal: '図の中の二等辺三角形を見つける', desc: '$OA$ と $OB$ は、どちらも円の半径だから等しい', quiz: isoQ, why: whyIso(apex), lines: eqs, tri: 'OAB' }, ['OAB']);
      c.apex('OAB', 'OAB', { label: '中心角を求める', goal: '底角から、中心角 ∠AOB を出す', lines: eqs, why: whySum([dg(p.q), dg(p.q)]) });
      c.half('APB', 'AOB', 'AB', { why: whyHalf(apex, 'in') });
    } else {
      c.dbl('AOB', 'APB', 'AB', { goal: '同じ弧の中心角 ∠AOB を出す', why: whyHalf(apex, 'in') });
      c.look(say('$OA=OB$ だから、$△OAB$ は **二等辺三角形**'), { label: '半径に目をつける', goal: '図の中の二等辺三角形を見つける', desc: '$OA$ と $OB$ は、どちらも円の半径だから等しい', quiz: isoQ, why: whyIso(apex), lines: eqs, tri: 'OAB' }, ['AOB', 'OAB']);
      c.bases('OAB', 'OAB', { eqs: 'OA=OB', lines: eqs, why: whySum([dg(c.q('AOB'))]) });
    }
    const x = c.q(j.x),
      ce = c.q('AOB');
    return b.done({ answer: X(x), check: p.w === 'b' ? `$△OAB$ の内角をたすと $${dg(p.q)}+${dg(p.q)}+${dg(ce)}=180°$。円周角 $${dg(x)}$ は、中心角 $${dg(ce)}$ のちょうど半分になっている。` : `$△OAB$ の内角をたすと $${dg(x)}+${dg(x)}+${dg(ce)}=180°$ になっている。`, doneGoal: GOT });
  },
  make: (t) => (t.chance(0.5) ? vals('rad1', [niceAng(t, 15, 55)], ['b']) : vals('rad1', [niceAng(t, 35, 75)], ['p'])),
};

/* ================= 半径の二等辺三角形（2つの角） ================= */

interface Rad2P {
  p: Rat;
  q: Rat;
  a: 'p' | 'o';
}
const rad2Job = (p: Rad2P): AngJob => {
  const a = num(p.p),
    b = num(p.q),
    c = 2 * (a + b);
  return { g: { wide: ['APB'], ...ring({ A: 270 - c / 2, B: 270 + c / 2, P: 90 + a - b }, 'OA OB PA PB', { O: true, alt: '円 O の周の上の3点 A、B、P を、OA、OB、PA、PB で結んだ、くさび形の図' }) }, x: p.a === 'p' ? 'APB' : 'AOB', given: [['OAP', p.p], ['OBP', p.q]] };
};
export const rad2: Sub<Rad2P> = {
  kind: {
    k: 'rad2',
    name: 'くさび形の角',
    group: G_CEN,
    sub: '半径 OP をひいて考える',
    form: '円 O の周の上に、点 A、B、P がある。\n∠OAP＝{0}°、∠OBP＝{1}° のとき、\n{a} の大きさは？',
    f: [numField('∠OAP'), numField('∠OBP')],
    o: [{ name: '求める角', items: [{ v: 'p', t: '円周角 ∠APB' }, { v: 'o', t: '中心角 ∠AOB' }] }],
    ex: [vals('rad2', [20, 35], ['p']), vals('rad2', [30, 25], ['o']), vals('rad2', [18, 40], ['p'])],
  },
  read(v) {
    const p = rAng(v, 0, '∠OAP', 8, 75),
      q = rAng(v, 1, '∠OBP', 8, 75);
    if (num(p) + num(q) > 85) throw new UserError('2つの角の和は、85° までにしてください（中心 O が、∠APB の内側に入らなくなるため）');
    return { p, q, a: rOpt(v, 0, ['p', 'o'] as const) };
  },
  fig: (p, blank) => askFig(rad2Job(p), steps(), blank),
  text: (p) => `∠OAP＝${tx(p.p)}°、∠OBP＝${tx(p.q)}° のとき ${p.a === 'p' ? '∠APB' : '中心角 ∠AOB'}`,
  ask: (p) => ({ text: `円 $O$ の周の上に、点 $A$、$B$、$P$ がある。$∠OAP=${dg(p.p)}$、$∠OBP=${dg(p.q)}$ のとき、\n$∠x=∠A${p.a === 'p' ? 'P' : 'O'}B$ の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      j = rad2Job(p),
      c = new Chase(b, j.g, j.x),
      g = j.g;
    c.start(j.given, 'このままでは、使える三角形がない。**補助線** をひいて、三角形を作ろう');
    const L = c.draw('OP');
    c.look(say('半径 $#b{OP}$ をひくと、**二等辺三角形が2つ** できる'), { label: '半径をひく', goal: '二等辺三角形を作る', desc: '$OA$、$OB$、$OP$ は、どれも円の半径。だから $△OAP$ も $△OBP$ も二等辺三角形', quiz: choose('どこに補助線をひくと、よい？', '$O$ と $P$ を結ぶ', [['$A$ と $B$ を結ぶ', '$∠OAP$ や $∠OBP$ と等しい角が、すぐには見つからないよ。半径がもう1本あると…？'], ['$P$ から $AB$ に垂線をひく', '分かっている角と、つながらないね。円では、半径をひくのが基本だよ']]), why: whyIso(120, ['A', 'P']), lines: [...L.map((l) => ({ ...l, tick: 1 })), ...tick(g, 'OA', 'OB')] }, ['OAP', 'OBP']);
    const Q = (k: string, o: string): ReturnType<typeof choose> => choose(`$∠${k}$ と等しい角は？`, `$∠${o}$`, [[`$∠${k[0]}O${k[1]}$`, 'それは頂角。等しいのは、2つの底角だよ'], [`$∠${o === 'OAP' ? 'OBP' : 'OAP'}$`, 'それは、べつの三角形の角だね']]);
    c.base('OAP', 'APO', 'OAP', { eqs: 'OA=OP', label: '左の底角', goal: '∠APB の左がわの角を出す', lines: tick(g, 'OA', 'OP'), quiz: Q('APO', 'OAP'), why: whyIso(num(rest(twice(p.p))), ['A', 'P']) });
    c.base('OBP', 'BPO', 'OBP', { eqs: 'OB=OP', label: '右の底角', goal: '∠APB の右がわの角を出す', lines: tick(g, 'OB', 'OP'), quiz: Q('BPO', 'OBP') });
    c.plus('APB', 'APO', 'BPO', { label: '2つの角をたす', goal: '円周角 ∠APB を求める', desc: `$∠APB$ は、$∠APO$ と $∠BPO$ を合わせた角`, why: { title: 'ほかの2つの角の和になるのは、なぜ？', rule: '二等辺三角形の底角が、$A$ と $B$ から、頂点 $P$ に **1つずつ集まる** から。', blocks: [{ lines: [say(`$∠APB=∠APO+∠BPO=∠OAP+∠OBP$`)], note: 'くさび形の図では、いつも、この式が成り立つ' }], warn: '中心 $O$ が $∠APB$ の **内側** にあるときの式。外側のときは、ひき算になる。' } });
    if (p.a === 'o') c.dbl('AOB', 'APB', 'AB', { why: whyHalf(num(twice(c.q('APB'))), 'in') });
    const x = c.q(j.x);
    return b.done({ answer: X(x), check: p.a === 'p' ? `中心角で見る。$∠AOP=180°-2×${dg(p.p)}=${dg(rest(twice(p.p)))}$、$∠BOP=${dg(rest(twice(p.q)))}$ なので、$∠AOB=360°-${dg(qadd(rest(twice(p.p)), rest(twice(p.q))))}=${dg(twice(x))}$。その半分は $${dg(x)}$。` : `$∠AOP=${dg(rest(twice(p.p)))}$、$∠BOP=${dg(rest(twice(p.q)))}$。中心のまわりの3つの角をたすと、$${dg(rest(twice(p.p)))}+${dg(rest(twice(p.q)))}+${dg(x)}=360°$ になる。`, doneGoal: GOT });
  },
  make: (t) =>
    until(() => {
      const p = niceAng(t, 15, 45),
        q = niceAng(t, 15, 45);
      return p !== q && p + q <= 75 && p + q >= 35 ? vals('rad2', [p, q], [t.pick(['p', 'p', 'o'])]) : null;
    }),
};

/* ================= 中心角と底角から、もう1つの角 ================= */

interface Rad3P {
  c: Rat;
  a: Rat;
  at: 'in' | 'out';
}
const rad3X = (p: Rad3P): Rat => (p.at === 'in' ? qsub(half(p.c), p.a) : qadd(half(p.c), p.a));
const rad3Job = (p: Rad3P): AngJob => {
  const c = num(p.c),
    a = num(p.a),
    A = 270 - c / 2;
  const at = { A, B: 270 + c / 2, P: p.at === 'in' ? A - (180 - 2 * a) : A + 180 - 2 * a };
  const g = ring(at, 'OA OB PA PB', { O: true, alt: `円 O の周の上の3点 A、B、P を、OA、OB、PA、PB で結んだ図${p.at === 'out' ? '。PA と OB は、点 Q で交わる' : ''}` });
  if (p.at === 'in') g.wide = ['APB'];
  if (p.at === 'out') {
    const Q: P2 = meet(g.P.A, g.P.P, g.P.O, g.P.B)!;
    g.P.Q = Q;
    g.names.push({ p: Q, v: 'Q' });
  }
  return { g, x: 'OBP', given: [['AOB', p.c], ['OAP', p.a]] };
};
export const rad3: Sub<Rad3P> = {
  kind: {
    k: 'rad3',
    name: '中心角と半径の角',
    group: G_CEN,
    sub: '円周角を出してから、もう1つの角へ',
    form: '円 O の周の上に、点 A、B、P がある。\n∠AOB＝{0}°、∠OAP＝{1}° のとき、\n∠OBP は？（中心 O は ∠APB の {a}）',
    f: [numField('∠AOB'), numField('∠OAP')],
    o: [{ name: '中心の場所', items: [{ v: 'in', t: '内側' }, { v: 'out', t: '外側' }] }],
    ex: [vals('rad3', [110, 25], ['in']), vals('rad3', [70, 20], ['out']), vals('rad3', [130, 30], ['in'])],
  },
  read(v) {
    const at = rOpt(v, 0, ['in', 'out'] as const),
      c = rAng(v, 0, '∠AOB', 30, 170),
      a = rAng(v, 1, '∠OAP', 6, 70);
    if (at === 'in' && num(half(c)) - num(a) < 6) throw new UserError(`中心 O が内側にあるときは、∠OAP を、∠AOB の半分（${tx(half(c))}°）より 6° 以上小さくしてください`);
    if (at === 'out' && num(c) + 2 * num(a) > 160) throw new UserError('中心 O が外側にあるときは、∠AOB と、∠OAP の2倍との和を、160° までにしてください（P が B とくっついてしまうため）');
    return { c, a, at };
  },
  fig: (p, blank) => askFig(rad3Job(p), steps(), blank),
  text: (p) => `中心角 ${tx(p.c)}°、∠OAP＝${tx(p.a)}° のとき ∠OBP（O が${p.at === 'in' ? '内側' : '外側'}）`,
  ask: (p) => ({ text: `円 $O$ の周の上に、点 $A$、$B$、$P$ がある。$∠AOB=${dg(p.c)}$、$∠OAP=${dg(p.a)}$ のとき、\n$∠x=∠OBP$ の大きさを求めよう。${p.at === 'out' ? '（$PA$ と $OB$ の交点を $Q$ とする）' : ''}` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      j = rad3Job(p),
      c = new Chase(b, j.g, j.x),
      g = j.g,
      x = rad3X(p);
    c.start(j.given, '中心角 $#a{∠AOB}$ が分かっている。まず、同じ弧に対する円周角を出そう');
    c.half('APB', 'AOB', 'AB', { goal: '同じ弧に対する円周角 ∠APB を出す', why: whyHalf(num(p.c), p.at) });
    if (p.at === 'in') {
      const L = c.draw('OP');
      c.base('OAP', 'APO', 'OAP', { eqs: 'OA=OP', label: '半径をひく', goal: '二等辺三角形を作る', desc: '半径 $OP$ をひくと、$OA=OP$ の二等辺三角形ができる。2つの底角は等しい', lines: [...L.map((l) => ({ ...l, tick: 1 })), ...tick(g, 'OA')], quiz: choose('$O$ と $P$ を結ぶと、$∠OAP$ と等しい角は？', '$∠APO$', [['$∠AOP$', 'それは頂角。等しいのは、2つの底角だよ'], ['$∠BPO$', '$∠BPO$ は、$△OBP$ の角だね']]), why: whyIso(num(rest(twice(p.a))), ['A', 'P']) });
      c.minus('BPO', ['APO'], { label: '残りの角を求める', goal: '∠APB の、右がわの角を出す', desc: '$∠APB$ から $∠APO$ をひくと、残りが $∠BPO$', from: { ex: c.v('APB'), v: c.q('APB'), key: 'APB' }, pen: 'c', why: { title: 'なぜ、分けて考えるの？', rule: '$OP$ をひくと、$∠APB$ は **2つの底角** に分かれる。片方が分かれば、もう片方はひき算で出る。', blocks: [{ lines: [say(`$∠APB=∠APO+∠BPO$`), say(`$${dg(half(p.c))}=${dg(p.a)}+∠BPO$`)] }], warn: 'どの角から、どの角をひくのかを、図で指さしてたしかめよう。' } });
      c.base('OBP', 'OBP', 'BPO', { eqs: 'OB=OP', lines: tick(g, 'OB', 'OP'), quiz: choose('$∠x$ と等しい角は？', '$∠BPO$', [['$∠APO$', 'それは、となりの $△OAP$ の角だよ'], ['$∠BOP$', 'それは頂角。等しいのは、2つの底角だよ']]), why: whyIso(num(rest(twice(x))), ['B', 'P']) });
    } else {
      c.plus('BQA', 'AOB', 'OAP', { label: '△OAQ の外角', goal: '2つの三角形に共通な角を出す', desc: '$∠BQA$ は、$△OAQ$ の **外角**。となりにない2つの内角の和', tri: 'OAQ', why: whyExt(p.c, p.a, '$∠BQA$'), quiz: undefined });
      c.minus('OBP', ['APB'], { label: '△BPQ の外角', goal: '△BPQ の、残りの角を求める', desc: '$∠BQA$ は、$△BPQ$ の外角でもある。$∠APB$ と $∠x$ の和なので、$∠APB$ をひく', from: { ex: c.v('BQA'), v: c.q('BQA'), key: 'BQA' }, tri: 'BPQ', why: { title: 'なぜ、1つの角が2回使えるの？', rule: '$∠BQA$ は、$△OAQ$ と $△BPQ$ の **両方の外角** になっている。だから、2つの三角形の角をつなぐ橋になる。', blocks: [{ lines: [say('$∠BQA=∠AOB+∠OAP$'), say('$∠BQA=∠APB+∠x$')], note: 'どちらも同じ大きさなので、つなげられる' }], warn: '2本の線が交わってできる図では、交点のまわりの角に目をつけよう。' } });
    }
    return b.done({ answer: X(x), check: p.at === 'in' ? `くさび形の図では、$∠OAP+∠OBP=∠APB$。$${dg(p.a)}+${dg(x)}=${dg(half(p.c))}$ で、合っている。` : `$△OAQ$ と $△BPQ$ の角をくらべると、$${dg(p.c)}+${dg(p.a)}=${dg(half(p.c))}+${dg(x)}$。どちらも $${dg(qadd(p.c, p.a))}$ になる。`, doneGoal: GOT });
  },
  make: (t) =>
    until(() => {
      const at = t.pick(['in', 'in', 'out'] as const),
        c = evenAng(t, at === 'in' ? 90 : 50, at === 'in' ? 150 : 90),
        a = niceAng(t, 15, 45);
      if (at === 'in' ? c / 2 - a < 14 || c / 2 === 2 * a : c + 2 * a > 135) return null;
      return vals('rad3', [c, a], [at]);
    }),
};
export { mid };
