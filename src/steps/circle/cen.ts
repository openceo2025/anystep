/* 円周角と中心角：基本（cen）・同じ弧の円周角（copy）・180° より大きい中心角（big）・定理の証明の穴うめ（cpf）。 */
import { Chase, arcN, askFig, dirW, dotp, figOf, polar, ring, segOf, wOf, type AngJob, type AngSpec, type Geo, type LineSpec, type ShowOpt } from './ring.ts';
import { G_CEN, M, Q, UserError, dg, evenAng, half, ngd, niceAng, num, numField, qsub, rAng, rest, twice, tx, type Pen, type Rat, type Sub } from './base.ts';
import { choose, eq, rOpt, say, steps, vals, why, type KitSolution, type Quiz, type Vals, type Why } from './kitx.ts';
import { cenGeo, cenPts, whyHalf, whySame, type Where } from './whys.ts';

export const GOT = '∠x の大きさが分かった';
export const X = (q: Rat): string => `$∠x=${dg(q)}$`;

/** どの弧に対する円周角か、を聞く問い */
export const arcQuiz = (k: string, ab: string, ng: [string, string][] = []): Quiz[] =>
  choose(`$∠${k}$ は、どの弧に対する円周角？`, `$⌒{${ab}}$`, [
    ...ng,
    [`$⌒{${[k[0], k[1]].sort().join('')}}$`, `$${k[1]}$ は、角の頂点。角の2つの辺の、頂点ではないほうのはしを見よう`],
    [`$⌒{${[k[1], k[2]].sort().join('')}}$`, `$${k[1]}$ は、角の頂点。角の2つの辺の、頂点ではないほうのはしを見よう`],
  ]);
export const whyArcOf = (g: Geo, k: string, ab: string): Why =>
  why('「弧に対する角」って、どういうこと？', '角の **2つの辺が届いている所** の間の弧を、その角に対する弧という。', [
    { fig: figOf(g, [{ id: 'z', w: wOf(g, k), pen: 'a' }], { arc: ab, lines: [segOf(g.P, k[1] + k[0], { pen: 'a', w: 4 }), segOf(g.P, k[1] + k[2], { pen: 'a', w: 4 })], alt: `角 ${k} の2つの辺が、弧 ${ab} の両はしに届いている図` }), note: `頂点 $${k[1]}$ から、辺を指でなぞると、$${k[0]}$ と $${k[2]}$ に着く。だから、$${k[1]}$ の反対がわの $#b{${arcN(ab)}}$` },
  ], `弧 $${[...ab].sort().join('')}$ は2つある。**頂点をふくまない** ほうの弧を見る。`);

/* ================= 円周角と中心角 ================= */

interface CenP {
  q: Rat;
  w: 'p' | 'o';
  at: Where;
}
const cenJob = (p: CenP): AngJob => {
  const c = p.w === 'p' ? num(p.q) : num(twice(p.q));
  return { g: cenGeo(c, p.at), x: p.w === 'p' ? 'APB' : 'AOB', given: [[p.w === 'p' ? 'AOB' : 'APB', p.q]] };
};
const POS = { in: '角の内側', side: '辺 PA の上', out: '角の外側' };
export const cen: Sub<CenP> = {
  kind: {
    k: 'cen',
    name: '円周角と中心角',
    group: G_CEN,
    sub: '片方から、もう片方を求める',
    form: '弧 AB に対する {a} が {0}° のとき、\nもう一方の角は？\n中心 O の場所：{b}',
    f: [numField('角の大きさ')],
    o: [
      { name: '分かっている角', items: [{ v: 'p', t: '中心角 ∠AOB' }, { v: 'o', t: '円周角 ∠APB' }] },
      { name: '中心の場所', items: (['in', 'side', 'out'] as const).map((v) => ({ v, t: POS[v] })) },
    ],
    ex: [vals('cen', [100], ['p', 'in']), vals('cen', [35], ['o', 'in']), vals('cen', [80], ['p', 'out']), vals('cen', [62], ['o', 'side'])],
    note: '中心 O が、角のどこにあっても、同じきまりが使える',
  },
  read(v) {
    const w = rOpt(v, 0, ['p', 'o'] as const),
      at = rOpt(v, 1, ['in', 'side', 'out'] as const);
    /* 180°・90° を境に、使う型が変わる。まず、どの型に入れればよいかを言う */
    const n = num(rAng(v, 0, w === 'p' ? '中心角' : '円周角', 0, 360)),
      lim = w === 'p' ? 180 : 90;
    if (n === lim) throw new UserError(`${w === 'p' ? '中心角が 180°' : '円周角が 90°'} のとき、AB は円の直径になります。「直径と三角形」の型を使ってください`);
    if (n > lim) throw new UserError(`${lim}° より大きい${w === 'p' ? '中心角' : '円周角'}は、「大きい中心角」の型で入れてください`);
    const how = at === 'in' ? '図がつぶれて、見えなくなるため' : `中心 O が${POS[at]}にある図が、かけなくなるため`;
    const q = w === 'p' ? rAng(v, 0, '中心角', 20, at === 'in' ? 176 : 150, how) : rAng(v, 0, '円周角', 10, at === 'in' ? 88 : 75, how);
    return { q, w, at };
  },
  fig: (p, blank) => askFig(cenJob(p), steps(), blank),
  text: (p) => (p.w === 'p' ? `中心角 ${tx(p.q)}° に対する円周角（O が${POS[p.at]}）` : `円周角 ${tx(p.q)}° のときの中心角（O が${POS[p.at]}）`),
  ask: (p) => ({ text: `円 $O$ の周の上に、点 $A$、$B$、$P$ がある。$∠${p.w === 'p' ? 'AOB' : 'APB'}=${dg(p.q)}$ のとき、\n$∠x=∠${p.w === 'p' ? 'APB' : 'AOB'}$ の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      j = cenJob(p),
      c = new Chase(b, j.g, j.x),
      toP = p.w === 'p',
      cq = toP ? num(p.q) : num(twice(p.q));
    c.start(j.given, toP ? `分かっているのは、中心 $O$ にある角 $#a{∠AOB}=${dg(p.q)}$。頂点が中心にあるので **中心角**` : `分かっているのは、円の周の上の点 $P$ にある角 $#a{∠APB}=${dg(p.q)}$`);
    c.look(say(toP ? '$#e{∠x}$ も $#a{∠AOB}$ も、$#b{⌒{AB}}$ に対する角' : '$#a{∠APB}$ も $#e{∠x}$ も、$#b{⌒{AB}}$ に対する角'), {
      label: '同じ弧を見つける',
      goal: '2つの角が、同じ弧に対する角かを見る',
      desc: '頂点が **中心** にあるのが中心角。頂点が **円の周の上** にあるのが円周角。どちらの辺も、$A$ と $B$ に届いている',
      quiz: arcQuiz('APB', 'AB'),
      arc: 'AB',
      lines: [...c.hl('PA PB', toP ? 'e' : 'a'), ...c.hl('OA OB', toP ? 'a' : 'e')],
      why: whyArcOf(j.g, 'APB', 'AB'),
    }, ['APB', 'AOB']);
    if (toP) c.half('APB', 'AOB', 'AB', { why: whyHalf(cq, p.at) });
    else c.dbl('AOB', 'APB', 'AB', { why: whyHalf(cq, p.at, '2倍になるのは **中心角** のほう。求めた角が、もとの角より大きくなっているかを見よう。') });
    const x = c.q(j.x);
    return b.done({
      answer: X(x),
      check: toP ? `逆に、円周角を2倍すると $2×${dg(x)}=${dg(p.q)}$。もとの中心角にもどる。円周角のほうが小さいことも、図と合っている。` : `逆に、中心角を半分にすると $[1/2]×${dg(x)}=${dg(p.q)}$。もとの円周角にもどる。中心角のほうが大きいことも、図と合っている。`,
      doneGoal: GOT,
    });
  },
  make(t) {
    const w = t.pick(['p', 'p', 'o'] as const),
      at = t.pick(['in', 'in', 'in', 'side', 'out'] as const);
    return vals('cen', [w === 'p' ? evenAng(t, 40, at === 'in' ? 170 : 130) : niceAng(t, 20, at === 'in' ? 85 : 65)], [w, at]);
  },
};

/* ================= 同じ弧に対する円周角 ================= */

interface CopyP {
  q: Rat;
  w: 'd' | 'o';
}
const copyJob = (p: CopyP): AngJob => {
  const q = num(p.q);
  const lo = q - 90;
  const span = 360 - 2 * q;
  const at = { A: 270 - q, B: 270 + q, P: lo + span * 0.66, Q: lo + span * 0.3 };
  return { g: ring(at, p.w === 'd' ? 'PA PB QA QB' : 'PA PB QA QB OA OB', { O: p.w === 'o', alt: `円の周の上に、4点 A、B、Q、P がある図${p.w === 'o' ? '。O は中心' : ''}` }), x: p.w === 'd' ? 'AQB' : 'AOB', given: [['APB', p.q]] };
};
export const copy: Sub<CopyP> = {
  kind: {
    k: 'copy',
    name: '同じ弧の円周角',
    group: G_CEN,
    sub: '頂点が動いても同じ大きさ',
    form: '円の上の点 P、Q が、弧 AB の反対がわにある。\n∠APB＝{0}° のとき、{a} は？',
    f: [numField('∠APB')],
    o: [{ name: '求める角', items: [{ v: 'd', t: '∠AQB' }, { v: 'o', t: '中心角 ∠AOB' }] }],
    ex: [vals('copy', [40], ['d']), vals('copy', [55], ['o']), vals('copy', [28], ['d'])],
  },
  read: (v) => ({ w: rOpt(v, 0, ['d', 'o'] as const), q: rAng(v, 0, '∠APB', 12, 80, 'P と Q が、AB とくっついてしまうため') }),
  fig: (p, blank) => askFig(copyJob(p), steps(), blank),
  text: (p) => `∠APB＝${tx(p.q)}° のとき、同じ弧の${p.w === 'd' ? '円周角 ∠AQB' : '中心角 ∠AOB'}`,
  ask: (p) => ({ text: `円の周の上に、点 $A$、$B$、$P$、$Q$ がある。$∠APB=${dg(p.q)}$ のとき、\n$∠x=∠${p.w === 'd' ? 'AQB' : 'AOB'}$ の大きさを求めよう。${p.w === 'o' ? '（$O$ は円の中心）' : ''}` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      j = copyJob(p),
      c = new Chase(b, j.g, j.x);
    c.start(j.given, `$P$ も $Q$ も、円の周の上の点。分かっているのは $#a{∠APB}=${dg(p.q)}$`);
    c.look(say(`$#a{∠APB}$ と $#e{∠x}$ は、どちらも $#b{⌒{AB}}$ に対する角`), {
      label: 'どの弧に対する角か',
      goal: '2つの角が、同じ弧に対する角かを見る',
      desc: 'それぞれの角の辺をなぞると、どちらも $A$ と $B$ に届く。だから、**同じ弧** に対する角',
      quiz: arcQuiz(p.w === 'd' ? 'AQB' : 'APB', 'AB'),
      arc: 'AB',
      lines: [...c.hl('PA PB', 'a'), ...c.hl(p.w === 'd' ? 'QA QB' : 'OA OB', 'e')],
      why: whyArcOf(j.g, p.w === 'd' ? 'AQB' : 'APB', 'AB'),
    }, [j.x, 'APB']);
    if (p.w === 'd')
      c.same('AQB', 'APB', 'AB', {
        desc: '点 $P$ を、円の上で $Q$ まですべらせる。角の大きさは、**ずっと変わらない**',
        why: whySame(p.q),
        quiz: choose('$∠x$ の大きさは？', M(dg(p.q)), ngd(p.q, [[half(p.q), '半分になるのは、中心角と円周角の関係。$Q$ は、円の周の上にあるよ'], [twice(p.q), '2倍になるのは、頂点が **中心** にあるとき。$Q$ は、どこにあるかな？'], [rest(p.q), 'たして $180°$ になる理由は、あるかな？ 同じ弧に対する角どうしだよ']])),
      });
    else c.dbl('AOB', 'APB', 'AB', { why: whyHalf(num(twice(p.q)), 'in') });
    const x = c.q(j.x);
    return b.done({ answer: X(x), check: p.w === 'd' ? `$⌒{AB}$ の中心角は $2×${dg(p.q)}=${dg(twice(p.q))}$。その半分が $∠AQB$ なので、$${dg(p.q)}$ で合っている。` : `$[1/2]×${dg(x)}=${dg(p.q)}$ で、もとの円周角にもどる。$∠AQB$ も、同じ弧なので $${dg(p.q)}$ になる。`, doneGoal: GOT });
  },
  make: (t) => vals('copy', [niceAng(t, 20, 70)], [t.pick(['d', 'd', 'o'])]),
};

/* ================= 180° より大きい中心角 ================= */

const BIG = ['s', 'l', 'c', 'p'] as const;
interface BigP {
  q: Rat;
  w: (typeof BIG)[number];
}
/** 小さいほうの中心角 */
const smallC = (p: BigP): Rat => (p.w === 's' ? p.q : p.w === 'l' ? qsub(Q(360), p.q) : p.w === 'c' ? qsub(Q(360), twice(p.q)) : twice(p.q));
const bigJob = (p: BigP): AngJob => {
  const c = num(smallC(p));
  const at: Record<string, number> = { A: 270 - c / 2, B: 270 + c / 2, ...(p.w === 'p' ? { P: 98 } : { C: 270 + c * 0.08 }) };
  const g = ring(at, `OA OB ${p.w === 'p' ? 'PA PB' : 'CA CB'}`, { O: true, alt: `円 O の周の上に、3点 A、B、${p.w === 'p' ? 'P' : 'C'} がある図` });
  const GIV = { s: 'AOB', l: 'AOB!', c: 'ACB', p: 'APB' } as const,
    ASK = { s: 'ACB', l: 'ACB', c: 'AOB', p: 'AOB!' } as const;
  return { g, x: ASK[p.w], given: [[GIV[p.w], p.q]] };
};
export const big: Sub<BigP> = {
  kind: {
    k: 'big',
    name: '大きい中心角',
    group: G_CEN,
    sub: '180° より大きい中心角と円周角',
    form: '{a}\n分かっている角の大きさ：{0}°',
    f: [numField('角の大きさ')],
    o: [
      {
        name: '分かっている角 → 求める角',
        items: [
          { v: 's', t: '小さい側の中心角 → ∠ACB' },
          { v: 'l', t: '大きい側の中心角 → ∠ACB' },
          { v: 'c', t: '円周角 ∠ACB → 小さい側の中心角' },
          { v: 'p', t: '円周角 ∠APB → 大きい側の中心角' },
        ],
      },
    ],
    ex: [vals('big', [130], ['s']), vals('big', [70], ['p']), vals('big', [110], ['c']), vals('big', [230], ['l'])],
    note: 'C は、小さいほうの弧 AB の上の点。P は、大きいほうの弧 AB の上の点',
  },
  read(v) {
    const w = rOpt(v, 0, BIG);
    const q = w === 's' ? rAng(v, 0, '小さい側の中心角', 60, 176, 'C が A と B の間に入らなくなるため') : w === 'l' ? rAng(v, 0, '大きい側の中心角', 184, 300, '180° より大きいほうの角なので') : w === 'c' ? rAng(v, 0, '∠ACB', 92, 150, 'C が小さいほうの弧の上にあるので、90° より大きくなる') : rAng(v, 0, '∠APB', 20, 88, 'P が大きいほうの弧の上にあるので、90° より小さくなる');
    return { q, w };
  },
  fig: (p, blank) => askFig(bigJob(p), steps(), blank),
  text: (p) => ({ s: `中心角 ${tx(p.q)}° の側にある点 C の円周角`, l: `大きい側の中心角 ${tx(p.q)}° に対する円周角`, c: `円周角 ${tx(p.q)}° から、小さい側の中心角`, p: `円周角 ${tx(p.q)}° から、大きい側の中心角` })[p.w],
  ask: (p) => ({
    text: `円 $O$ の周の上に、点 $A$、$B$、$${p.w === 'p' ? 'P' : 'C'}$ がある。${{ s: `$∠AOB=${dg(p.q)}$`, l: `$∠AOB$ の **大きいほう** の角が $${dg(p.q)}$`, c: `$∠ACB=${dg(p.q)}$`, p: `$∠APB=${dg(p.q)}$` }[p.w]} のとき、\n${{ s: '$∠x=∠ACB$', l: '$∠x=∠ACB$', c: '$∠x=∠AOB$（小さいほうの角）', p: '図の $∠x$（$∠AOB$ の大きいほうの角）' }[p.w]} の大きさを求めよう。`,
  }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      j = bigJob(p),
      c = new Chase(b, j.g, j.x, { 'AOB!': '∠AOB"（大）"', AOB: '∠AOB"（小）"' }),
      g = j.g;
    c.start(j.given, p.w === 'p' ? `$∠x$ は、中心のまわりの **大きい側** の角。$180°$ をこえている。小さい側は、$∠AOB$（小）と書こう` : '$O$ のまわりの角は2つある。小さい側を **$∠AOB$（小）**、大きい側を **$∠AOB$（大）** と書こう');
    const around = (big: boolean): Why =>
      why('なぜ、360° からひくの？', '中心 $O$ のまわりを1周すると $360°$。**小さい側と大きい側** の角を合わせると、ちょうど1周になる。', [
        { fig: figOf(g, [{ id: 's', w: wOf(g, 'AOB'), v: '●', pen: 'a' }, { id: 'l', w: wOf(g, 'AOB!'), v: '○', pen: 'c', r: 20 }], { alt: '中心のまわりの、小さい側の角と大きい側の角。合わせて1周' }), note: '$●+○=360°$' },
      ], big ? '図に「180°」の線を思いうかべて、答えがそれより大きいかを、たしかめよう。' : '$180°$ からひくのは、一直線のとき。中心のまわりは1周だから $360°$。');
    if (p.w === 'p') {
      c.dbl('AOB', 'APB', 'AB', { goal: '同じ弧に対する中心角を、先に出す', desc: '$∠APB$ に対する弧は、下の小さいほうの $#b{⌒{AB}}$。その中心角は、**小さい側** の $∠AOB$', why: whyHalf(num(twice(p.q)), 'in') });
      c.minus('AOB!', ['AOB'], { label: '1周からひく', goal: '中心のまわりの、残りの角を求める', desc: '求めるのは **大きい側** の角。1周の $360°$ から、小さい側をひく', from: { ex: '360°', v: Q(360) }, why: around(true), ng: [[dg(c.q('AOB')), c.q('AOB'), 'それは、小さい側の中心角。図の $∠x$ は、どちら側かな？'], [`180°-${dg(p.q)}`, rest(p.q), '$∠x$ は、中心のまわりの角。1周は何度かな？']] });
    } else {
      c.look(say('$∠ACB$ は、**大きいほうの弧** $#b{AB}$ に対する円周角'), {
        label: '見ている弧を決める',
        goal: '∠ACB が、どちらの弧に対する角かを見る',
        desc: '$C$ から辺をなぞって $A$、$B$ へ。$C$ をふくまないのは、**上をぐるっと回る、大きいほうの弧**',
        arc: 'BA',
        lines: c.hl('CA CB', p.w === 'c' ? 'a' : 'e'),
        quiz: choose('$∠ACB$ は、どちらの弧に対する円周角？', '$C$ をふくまない、大きいほうの弧', [['$C$ をふくむ、小さいほうの弧', '頂点の $C$ が乗っている弧は、その角に対する弧ではないよ。反対がわを見よう']]),
        why: whyArcOf(g, 'ACB', 'BA'),
      }, ['ACB', ...(p.w === 'l' ? ['AOB!'] : [])]);
      if (p.w === 's') c.minus('AOB!', ['AOB'], { label: '大きい側の中心角', goal: '大きいほうの弧に対する中心角を出す', desc: '大きいほうの弧に対する中心角は、中心のまわり $360°$ の残り', from: { ex: '360°', v: Q(360) }, why: around(false), arc: 'BA', ng: [[`180°-${dg(p.q)}`, rest(p.q), '中心のまわりは、1周で何度かな？']] });
      if (p.w !== 'c') c.half('ACB', 'AOB!', 'BA', { desc: '大きいほうの弧でも、**円周角は中心角の半分**', why: whyBig(g, num(p.w === 's' ? qsub(Q(360), p.q) : p.q)), quiz: choose('$∠x$ を求める式は？', M(`[1/2]×${dg(c.q('AOB!'))}`), [[M(`[1/2]×${dg(qsub(Q(360), c.q('AOB!')))}`), '小さい側の中心角に対する弧には、$C$ が乗っているね。見る弧は、反対がわだよ'], [M(`${dg(c.q('AOB!'))}-90°`), '同じ弧に対する、円周角と中心角の関係を思い出そう'], [M(dg(qsub(Q(360), c.q('AOB!')))), 'それは、小さい側の中心角だよ']]) });
      else {
        c.dbl('AOB!', 'ACB', 'BA', { goal: '大きいほうの弧に対する中心角を出す', desc: `$∠ACB$ は大きいほうの弧に対する円周角。その中心角は、**大きい側** の角`, why: whyBig(g, num(twice(p.q))) });
        c.minus('AOB', ['AOB!'], { label: '1周からひく', goal: '小さい側の中心角を求める', desc: '求めるのは **小さい側** の角。1周の $360°$ から、大きい側をひく', from: { ex: '360°', v: Q(360) }, why: around(false), ng: [[dg(c.q('AOB!')), c.q('AOB!'), 'それは、大きい側の中心角。求めるのは、小さい側だよ']] });
      }
    }
    const x = c.q(j.x),
      sm = smallC(p);
    return b.done({
      answer: X(x),
      check: p.w === 'p' ? `小さい側 $${dg(sm)}$ と、大きい側 $${dg(x)}$ をたすと $360°$。小さい側の半分は $${dg(half(sm))}$ で、もとの円周角と合う。` : `大きい側の中心角 $${dg(qsub(Q(360), sm))}$ の半分が $∠ACB=${dg(half(qsub(Q(360), sm)))}$。$∠ACB$ は $90°$ より大きく、図でも開いた角になっている。`,
      doneGoal: GOT,
    });
  },
  make(t) {
    const w = t.pick(BIG);
    return vals('big', [w === 's' ? evenAng(t, 90, 160) : w === 'l' ? evenAng(t, 200, 280) : w === 'c' ? niceAng(t, 100, 140) : niceAng(t, 35, 80)], [w]);
  },
};
/** 大きいほうの弧でも、半分になるわけ */
/** v は、小さいほうの弧の上にある頂点の名前。A、B は下、O は中心の図 g を渡す */
export function whyBig(g: Geo, c: number, v = 'C'): Why {
  const e = v === 'D' ? 'Q' : 'D';
  const T = polar(g.O, g.R, 90);
  const C = polar(g.O, g.R, 270);
  const G2: Geo = { ...g, P: { ...g.P, [v]: C, [e]: T }, names: [...g.names.filter((n) => n.v !== v), { p: C, v, from: g.O }, { p: T, v: e, from: g.O }], lines: [{ id: 'OA', a: g.P.O, b: g.P.A }, { id: 'OB', a: g.P.O, b: g.P.B }, { id: 'CA', a: C, b: g.P.A }, { id: 'CB', a: C, b: g.P.B }] };
  const d: LineSpec = segOf(G2.P, v + e, { help: true });
  const m = (k: string, v: string, pen: Pen): AngSpec => ({ id: k, w: wOf(G2, k), v, pen });
  void c;
  return why('大きいほうの弧でも、半分なの？', `$${v}$ を通る直径をひくと、左右に **二等辺三角形** が1つずつできる。どちらの中心角も、円周角の2倍になっている。`, [
    { play: [figOf(G2, [m(`A${v}${e}`, '●', 'a'), m(`AO${e}`, '●●', 'a')], { lines: [d], tri: 'OA' + v, alt: `左の二等辺三角形。外角の AO${e} は、角 A${v}${e} の2倍` }), figOf(G2, [m(`A${v}${e}`, '●', 'a'), m(`AO${e}`, '●●', 'a'), m(`B${v}${e}`, '○', 'c'), m(`BO${e}`, '○○', 'c')], { lines: [d], tri: 'OB' + v, alt: `右の二等辺三角形も同じ。外角の BO${e} は、角 B${v}${e} の2倍` })], note: '左の $●●$ と右の $○○$ をたしたものが、大きい側の中心角。円周角は $●$ と $○$ の和で、ちょうど半分' },
  ], '見る弧が大きいほうなら、中心角も **大きい側** を使う。');
}

/* ================= 円周角の定理の証明（穴うめ） ================= */

interface CpfP {
  at: Where;
}
export const cpf: Sub<CpfP> = {
  kind: {
    k: 'cpf',
    name: '定理の証明',
    group: G_CEN,
    sub: '中心の場所で3つに分ける',
    form: '「円周角は、中心角の半分」を証明する。\n中心 O の場所：{a}',
    f: [],
    o: [{ name: '中心の場所', items: (['side', 'in', 'out'] as const).map((v) => ({ v, t: POS[v] })) }],
    ex: [vals('cpf', [], ['side']), vals('cpf', [], ['in']), vals('cpf', [], ['out'])],
    note: 'どの場合も「半径でできる二等辺三角形」と「外角」を使う',
  },
  read: (v) => ({ at: rOpt(v, 0, ['side', 'in', 'out'] as const) }),
  fig: (p) => figOf(cenGeo(CPF_C[p.at], p.at), [], { arc: 'AB', alt: cenGeo(100, p.at).alt }),
  text: (p) => `円周角の定理の証明（中心 O が${POS[p.at]}のとき）`,
  ask: (p) => ({ text: `中心 $O$ が、$∠APB$ の${{ in: '**内側**', side: '**辺 $PA$ の上**', out: '**外側**' }[p.at]}にあるとき、\n$∠APB=[1/2]∠AOB$ となることを証明しよう。` }),
  start: () => '円周角が中心角の半分であることを示す',
  solve: (p) => solveCpf(p.at),
  make: (t) => vals('cpf', [], [t.pick(['side', 'side', 'in', 'out'])]),
};
const CPF_C: Record<Where, number> = { side: 110, in: 120, out: 70 };
function solveCpf(at: Where): KitSolution {
  const b = steps(),
    pts = cenPts(CPF_C[at], at),
    side = at === 'side';
  const g = side ? ring(pts, 'PA PB OB', { O: true, alt: cenGeo(110, at).alt }) : ring({ ...pts, Q: pts.P + 180 }, 'PA PB OA OB', { O: true, alt: cenGeo(110, at).alt });
  const g0: Geo = side ? g : { ...g, names: g.names.filter((n) => n.v !== 'Q') };
  let last = figOf(g0, [], { arc: 'AB' });
  const D = side ? [] : [segOf(g.P, 'PQ', { help: true })];
  const show = (angs: AngSpec[], o: ShowOpt = {}): { fig: typeof last } => {
    last = figOf(g, angs, { ...o, lines: [...D, ...(o.lines ?? [])] }, last);
    return { fig: last };
  };
  const A = (k: string, v: string, pen: Pen, o: Partial<AngSpec> = {}): AngSpec => ({ id: k, w: wOf(g, k), v, pen, ...o });
  const R = (s: string): LineSpec[] => s.split(' ').map((k) => segOf(g.P, k, { tick: 1, pen: 'c', w: 3.4 }));
  const isoWhy = why('なぜ、二等辺三角形なの？', '中心から円周までの長さは、どこでも同じ。だから、**半径を2辺にもつ三角形は、いつも二等辺三角形**。', [{ fig: figOf(g, [], { lines: [...D, ...R(side ? 'OP OB' : 'OP OA')], tri: side ? 'OPB' : 'OPA', alt: '半径を2つの辺にもつ二等辺三角形' }), note: '等しい2つの辺は、どちらも円 $O$ の半径' }], '図の中に「半径の2本組」をさがすのが、円の証明のコツ。');
  const extWhy = why('なぜ、2倍になるの？', '三角形の **外角は、となりにない2つの内角の和**。二等辺三角形では、その2つが同じ大きさだから、2倍になる。', [{ lines: [eq('"外角"', '#a{a}+#a{a}'), eq('', '2#a{a}')], note: 'たとえば、底角が $30°$ なら、外角は $30°+30°=60°$' }], '「となりの内角」ではなく、はなれた所にある2つの内角をたす。');
  const lookQ = choose('はじめに、どんな三角形に目をつける？', '半径を2つの辺にもつ三角形', [['$△PAB$', '$△PAB$ の辺の長さや角については、まだ何も分かっていないよ'], ['直角三角形', '図の中に、直角だと分かっている角は、あるかな？']]);
  b.start([say(`中心 $O$ が、${{ in: '$∠APB$ の内側', side: '辺 $PA$ の上', out: '$∠APB$ の外側' }[at]}にある場合を考える`)], { label: '図を見る', goal: '円周角が中心角の半分であることを示す', desc: '$∠APB$ は円周角、$∠AOB$ は中心角。どちらも $#b{⌒{AB}}$ に対する角', fig: last });
  if (side) {
    b.add(eq('OP', 'OB'), { label: '半径に目をつける', goal: '二等辺三角形を見つける', desc: '$OP$ と $OB$ は、どちらも円 $O$ の半径。だから、$△OPB$ は **二等辺三角形**', quiz: lookQ, why: isoWhy, ...show([], { lines: R('OP OB'), tri: 'OPB' }) });
    b.add(eq('#a{∠OPB}', '#a{∠OBP}=#a{a}'), { label: '底角を文字でおく', goal: '等しい2つの角を、同じ文字で表す', desc: '二等辺三角形の底角は等しい。その大きさを $#a{a}$ とおく', why: why('なぜ、文字でおくの？', '$30°$ のような1つの数でためすだけでは、ほかの角度でも成り立つとは言えない。**文字なら、どんな大きさでも** いっぺんに言える。', [{ text: '$a$ には、$20°$ でも $43°$ でも、何を入れてもよい。' }]), ...show([A('OPB', 'a', 'a'), A('OBP', 'a', 'a')], { lines: R('OP OB'), tri: 'OPB' }), quiz: choose('$△OPB$ で、等しいと言える角は？', '$∠OPB$ と $∠OBP$', [['$∠OPB$ と $∠POB$', '$∠POB$ は、等しい2つの辺にはさまれた頂角だよ'], ['$∠POB$ と $∠OBP$', '二等辺三角形で等しいのは、底角どうしだよ']]) });
    b.add(eq('#e{∠AOB}', '#a{a}+#a{a}=2#a{a}'), { label: '外角を使う', goal: '中心角を、a で表す', desc: '$∠AOB$ は、$△OPB$ の **外角**。となりにない2つの内角 $#a{a}$ と $#a{a}$ の和', why: extWhy, quiz: choose('$∠AOB$ は、$a$ を使うと？', '$2a$', [['$a$', '$∠AOB$ は、$△OPB$ の外角。2つの内角の和になるよ'], ['$180°-2a$', 'それは、$△OPB$ の頂角 $∠POB$ のほうだね'], ['$90°-a$', '直角は、出てきていないよ']]), ...show([A('OPB', 'a', 'a'), A('OBP', 'a', 'a'), A('AOB', '2a', 'e', { hot: true })], { arc: 'AB', tri: 'OPB' }) });
    b.add(eq('#a{∠APB}', '[1/2]#e{∠AOB}'), { label: '2つの角をくらべる', goal: '円周角と中心角の関係を書く', desc: '$∠APB$ は $#a{a}$、$∠AOB$ は $#e{2a}$。だから、円周角は中心角の半分', why: why('これで、証明できたの？', '$a$ が **どんな大きさでも**、同じ式になるから。', [{ lines: [eq('∠APB', '#a{a}'), eq('∠AOB', '#e{2a}'), eq('∠APB', '[1/2]∠AOB')] }], 'ただし、これは中心が **辺の上** にある場合。内側・外側の場合も、直径を1本ひくと、この形にもどせる。'), ...show([A('APB', 'a', 'a', { hot: true }), A('AOB', '2a', 'e', { hot: true })], { arc: 'AB' }) });
  } else {
    const plus = at === 'in';
    b.add(say('点 $P$ を通る **直径** $#b{PQ}$ をひく'), { label: '補助線をひく', goal: '中心が辺の上にある形を作る', desc: `$P$ から中心 $O$ を通る線をひくと、「中心が辺の上にある形」が2つできる`, quiz: choose('どんな補助線をひくと、うまくいく？', '$P$ と $O$ を通る直径', [['弦 $AB$', '$AB$ をひいても、半径でできる新しい二等辺三角形は、$P$ とつながらないよ'], ['$P$ での円の接線', '接線では、$O$ のまわりの角とつながらないね']]), why: why('なぜ、直径をひくの？', '**もう分かっている形** にもどすため。中心が辺の上にある場合は、二等辺三角形1つで説明できる。', [{ fig: figOf(ring(cenPts(110, 'side'), 'PA PB OB', { O: true, alt: '中心が辺の上にある図' }), [], { arc: 'AB', alt: '中心が辺の上にある図' }), note: '中心 $O$ が辺の上にあれば、$∠AOB=2∠APB$ と言えた' }], '補助線は、点線でひいて、「直径 $PQ$ をひく」と言葉でも書く。'), ...show([]) });
    b.group({ label: '片方の三角形を見る', goal: '∠AOQ を、a で表す', desc: '$OP=OA$ だから、$△OPA$ は二等辺三角形。外角の $∠AOQ$ は、底角の2倍', quiz: choose('$∠APO=a$ とすると、$∠AOQ$ は？', '$2a$', [['$a$', '$∠AOQ$ は、$△OPA$ の外角。底角が2つ分だよ'], ['$180°-2a$', 'それは、頂角 $∠POA$ のほうだね']]) });
    b.step(eq('#a{∠APO}', '#a{∠OAP}=#a{a}'), { label: '底角を a とおく', desc: '半径だから $OP=OA$。$△OPA$ は二等辺三角形で、底角は等しい', why: isoWhy, ...show([A('APO', 'a', 'a'), A('OAP', 'a', 'a')], { lines: [segOf(g.P, 'OA', { tick: 1, pen: 'c', w: 3.4 }), segOf(g.P, 'OP', { tick: 1, pen: 'c', w: 3.4 })], tri: 'OPA' }) });
    b.step(eq('#a{∠AOQ}', '2#a{a}'), { label: '外角を使う', desc: '$∠AOQ$ は $△OPA$ の外角。$#a{a}+#a{a}$ になる', why: extWhy, ...show([A('APO', 'a', 'a'), A('OAP', 'a', 'a'), A('AOQ', '2a', 'a', { hot: true })], { tri: 'OPA' }) });
    b.add(eq('#c{∠BOQ}', '2#c{b}'), { label: 'もう片方も同じ', goal: '∠BOQ を、b で表す', desc: '$OP=OB$ だから、$△OPB$ も二等辺三角形。$∠BPO=#c{b}$ とおくと、外角の $∠BOQ$ は $#c{2b}$', why: why('なぜ、ちがう文字を使うの？', '左と右の二等辺三角形は、**べつの三角形**。底角の大きさは、同じとはかぎらない。', [{ text: '$a$ と $b$ がたまたま同じ大きさのこともあるが、文字を分けておけば、どちらの場合も説明できる。' }]), quiz: choose('$∠BPO=b$ とすると、$∠BOQ$ は？', '$2b$', [['$b$', '$∠BOQ$ は、$△OPB$ の外角だよ'], ['$2a$', '$△OPB$ の底角は、$b$ とおいたよ'], ['$a+b$', '使うのは、$△OPB$ の2つの底角だよ']]), ...show([A('BPO', 'b', 'c'), A('OBP', 'b', 'c'), A('BOQ', '2b', 'c', { hot: true })], { tri: 'OPB', lines: R('OB') }) });
    const op = plus ? '+' : '-';
    const [f, s] = plus ? ['#a{2a}', '#c{2b}'] : ['#c{2b}', '#a{2a}'];
    b.group({ label: plus ? '2つをたす' : '2つの差をとる', goal: '中心角 ∠AOB を、a と b で表す', desc: plus ? '$∠AOB$ は、$∠AOQ$ と $∠BOQ$ を合わせた角' : '$∠AOB$ は、大きい $∠BOQ$ から $∠AOQ$ をひいた角', quiz: choose('$∠AOB$ を、$a$ と $b$ で表すと？', plus ? '$2a+2b$' : '$2b-2a$', [[plus ? '$2b-2a$' : '$2a+2b$', plus ? '$∠AOB$ の中に、直径の線が通っているね。2つを合わせた角だよ' : '$∠AOB$ は、直径の線の **片がわ** にあるね'], [plus ? '$a+b$' : '$b-a$', 'それは、円周角 $∠APB$ のほうだよ']]) });
    const mk = (hot: string): AngSpec[] => [A('AOB', '', 'e', { hot: hot === 'o', r: 30 }), A('APB', '', 'e', { hot: hot === 'p', r: 30 })];
    b.step(eq('#e{∠AOB}', `${f}${op}${s}`), { label: '式にする', desc: plus ? '$∠AOQ$ と $∠BOQ$ をたす' : '$∠BOQ$ から $∠AOQ$ をひく', ...show([A('AOQ', '2a', 'a'), A('BOQ', '2b', 'c', { r: 18 }), mk('o')[0]], { arc: 'AB' }) });
    b.step(eq('#e{∠AOB}', `2(${plus ? 'a+b' : 'b-a'})`), { label: '2でくくる', desc: '$2$ が共通なので、かっこの外に出す', why: why('なぜ、2でくくるの？', 'かっこの中が、**円周角と同じ形** になるから。くらべやすくなる。', [{ lines: [eq('2a+2b', '2(a+b)'), eq('2b-2a', '2(b-a)')], note: '分配法則を、逆向きに使っている' }]), ...show([A('AOB', '', 'e', { hot: true, r: 30 })], { arc: 'AB' }) });
    b.add(eq('#e{∠APB}', plus ? '#a{a}+#c{b}' : '#c{b}-#a{a}'), { label: '円周角も表す', goal: '円周角 ∠APB も、a と b で表す', desc: plus ? '$∠APB$ は、$∠APO$ と $∠BPO$ を合わせた角' : '$∠APB$ は、$∠BPO$ から $∠APO$ をひいた角', why: why('なぜ、円周角も同じ文字で表すの？', '**同じ文字で書くと、2つの角をくらべられる** から。', [{ lines: [eq('∠AOB', plus ? '2(a+b)' : '2(b-a)'), eq('∠APB', plus ? 'a+b' : 'b-a')] }]), ...show([A('APO', 'a', 'a'), A('BPO', 'b', 'c', { r: 44 }), mk('p')[1]].slice(0, 2), { arc: 'AB' }) });
    b.add(eq('#e{∠APB}', '[1/2]#e{∠AOB}'), { label: '2つの角をくらべる', goal: '円周角と中心角の関係を書く', desc: `$∠AOB$ は、$${plus ? 'a+b' : 'b-a'}$ の2倍。だから、円周角は中心角の半分`, quiz: choose('2つの式から、言えることは？', '$∠APB=[1/2]∠AOB$', [['$∠APB=2∠AOB$', '2倍になっているのは、どちらの角かな？'], ['$∠APB=∠AOB$', '$∠AOB$ のほうには、$2$ がついているよ']]), why: whyHalf(CPF_C[at], at), ...show([A('APB', '', 'e', { hot: true }), A('AOB', '', 'e', { hot: true })], { arc: 'AB' }) });
  }
  return b.done({ answer: '$∠APB=[1/2]∠AOB$ が証明できた', check: side ? 'たとえば $a=30°$ なら、円周角は $30°$、中心角は $60°$。ちょうど半分になっている。' : at === 'in' ? 'たとえば $a=20°$、$b=35°$ なら、円周角は $55°$、中心角は $40°+70°=110°$。ちょうど半分になっている。' : 'たとえば $a=20°$、$b=50°$ なら、円周角は $30°$、中心角は $100°-40°=60°$。ちょうど半分になっている。', doneGoal: 'どんな大きさでも成り立つと言えた！' });
}
export { dirW, dotp, UserError };
export type { Vals };
