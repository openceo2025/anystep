/* 平行四辺形の角：1つの角から（ang）、対角線でできる角（adg・aox）、二等分線・二等辺三角形・垂線（abi）、2つを組み合わせた角（aec）。 */
import { Q, qadd, qsub } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { type LineSpec } from '../../figure/anglefig.ts';
import { choose, steps, why } from './kitx.ts';
import { eq, say } from '../../kit/line.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { until } from '../../kit/rng.ts';
import { BOX, CIRC, G_ANG, M, dg, fitTo, half, lerpP, mid, nameAll, ngd, ngv, niceAng, num, numField, pgram, polar, rAng, rest, sumQ, tx, evenAng, type P2, type Rat, type Sub } from './base.ts';
import { Chase, type Geo } from './chase.ts';
import { pgLines, whyAdj, whyAlt, whyOpp } from './whys.ts';

const GOT = '∠x の大きさが分かった';
const X = (s: Rat): string => `$∠x=${dg(s)}$`;

/* ================= 1つの角から、ほかの角 ================= */

interface AngP {
  k: 'a' | 'b' | 'c' | 'd';
  w: 'a' | 'b' | 'c' | 'd' | 'e';
  q: Rat;
}
const KEY = { a: 'BAD', b: 'ABC', c: 'BCD', d: 'CDA', e: 'DCE' } as const;
const NAME = { a: '∠A', b: '∠B', c: '∠C', d: '∠D', e: '∠DCE' } as const;
const same = (p: AngP['k'], q: AngP['k']): boolean => 'abcd'.indexOf(p) % 2 === 'abcd'.indexOf(q) % 2;
function angGeo(p: AngP): Geo {
  const bq = p.k === 'b' || p.k === 'd' ? num(p.q) : 180 - num(p.q);
  const ext = p.w === 'e';
  const g = pgram(bq, 3, 4.4, ext ? { ...BOX, x1: 250 } : BOX);
  const E: P2 = [Math.min(326, g.C[0] + 62), g.C[1]];
  const P: Record<string, P2> = { A: g.A, B: g.B, C: g.C, D: g.D, ...(ext ? { E } : {}) };
  return { h: 206, P, lines: [...pgLines(g), ...(ext ? [{ id: 'CE', a: g.C, b: E }] : [])], names: nameAll(P, g.O), alt: `平行四辺形 ABCD${ext ? 'と、辺 BC を C のほうへのばした直線の上の点 E' : ''}` };
}
const angName = { A: 'BAD', B: 'ABC', C: 'BCD', D: 'CDA' };
const NM: Record<string, string> = Object.fromEntries(Object.entries(angName).map(([n, k]) => [k, `∠${n}`]));

function solveAng(p: AngP): KitSolution {
  const b = steps(),
    geo = angGeo(p),
    P = geo.P,
    O = mid(P.A, P.C),
    c = new Chase(b, geo, KEY[p.w], NM);
  const g = KEY[p.k],
    gn = NAME[p.k];
  const bq = p.k === 'b' || p.k === 'd' ? num(p.q) : 180 - num(p.q);
  c.start({ [g]: p.q }, `四角形 $ABCD$ は平行四辺形。分かっているのは $#a{${gn}}=${dg(p.q)}$`);
  const adj = (K: string, F: string): void =>
    c.minus(K, [F], {
      label: 'となり合う角をたす',
      goal: 'となり合う角の和 180° を使う',
      desc: `${M(c.t(F))} と ${M(c.t(K))} は、となり合う角。たすと $180°$`,
      why: whyAdj(c.t(F), '∠x', dg(p.q)),
      ng: [[dg(p.q), p.q, '等しいのは、向かい合う角だよ。この2つは、となり合っているね'], [`360°-${dg(p.q)}`, qsub(Q(360), p.q), '$360°$ は、4つの角ぜんぶの和だよ']],
    });
  if (p.w === 'e') {
    const parAB = c.hl(['AB', 'DC'], 'b', { par: 1 }),
      parAD = c.hl(['AD', 'BC', 'CE'], 'b');
    if (p.k === 'b' || p.k === 'd') {
      const cor = p.k === 'b';
      c.look(say(cor ? '$AB//DC$ に注目する' : '$AD//BC$ に注目する'), {
        label: '平行な線を見つける',
        goal: 'どの平行線を使うかを決める',
        desc: `${M(gn)} と $∠x$ を作っている線のうち、**平行な2本** をさがす`,
        lines: cor ? parAB : parAD,
        quiz: choose('$∠x$ とつながる平行線は、どれとどれ？', cor ? '$AB$ と $DC$' : '$AD$ と $BC$', [[cor ? '$AD$ と $BC$' : '$AB$ と $DC$', `${M(gn)} と $∠x$ の **両方** が、平行な2本に1つずつくっついているかな？`], ['$AB$ と $AD$', '$AB$ と $AD$ は、となり合う辺。平行ではないよ']]),
        why: why('なぜ、平行と言えるの？', '**2組の向かい合う辺が、それぞれ平行な四角形** を、平行四辺形という。', [{ lines: [say('$AB//DC$'), say('$AD//BC$')], note: '言葉の約束（定義）だから、証明しなくても使ってよい' }], '「長さが等しい」は、定義ではなく、あとから証明する **性質**。'),
      }, [g]);
      c.copy('DCE', g, {
        label: cor ? '同位角は等しい' : '錯角は等しい',
        goal: '平行線の角のきまりで、角を写す',
        desc: cor ? '$AB//DC$ だから、**同位角** は等しい。$∠B$ をそのまま横へすべらせると、$∠x$ に重なる' : '$AD//BC$ だから、**錯角** は等しい。$∠D$ と $∠x$ は、Z の形の位置にある',
        quiz: choose(`${M(gn)} と $∠x$ は、どんな位置の角？`, cor ? '同位角' : '錯角', [[cor ? '錯角' : '同位角', cor ? '同じ向きにならんでいるね。すべらせるだけで重なるよ' : 'Z の形になっているかを、たしかめよう'], ['対頂角', '対頂角は、2本の直線が交わった所の、向かい合う角だよ']]),
        why: cor ? why('なぜ、同位角は等しいの？', '平行な線は、**同じだけかたむいている** から。', [{ text: `$AB$ を右へすべらせると、$DC$ に重なる。だから $∠B$ も $∠DCE$ に重なり、どちらも ${M(dg(p.q))}。` }], '同位角が等しいのは、2直線が **平行なときだけ**。') : whyAlt('$AD//BC$', '$∠D$', '$∠x$'),
      }, cor ? { via: 'slide' } : { about: mid(P.C, P.D), spin: 180 });
    } else {
      if (p.k === 'a')
        c.copy('BCD', 'BAD', {
          label: '向かい合う角は等しい',
          goal: '∠x のとなりの ∠C を出す',
          desc: '平行四辺形の **向かい合う角** は等しい。$∠A$ と $∠C$ は向かい合っている',
          quiz: choose('$∠A$ と等しい、平行四辺形の角は？', '$∠C$', [['$∠B$', '$∠B$ は、$∠A$ のとなりの角。たすと $180°$ になる関係だよ'], ['$∠D$', '$∠D$ も、$∠A$ のとなりの角だよ']]),
          why: whyOpp(bq),
        }, { about: O, spin: 180 });
      c.minus('DCE', ['BCD'], {
        label: '一直線からひく',
        goal: '一直線の角 180° を使う',
        desc: '$∠C$ と $∠x$ は、一直線 $BE$ の上でとなり合う。たすと $180°$',
        why: why('なぜ、180° からひくの？', '点 $C$ は、まっすぐな線 $BE$ の上にある。一直線の角は $180°$。', [{ lines: [eq(`${dg(p.q)}+∠x`, '180°'), eq('∠x', `180°-${dg(p.q)}`)] }], '$∠x$ は $∠B$ と同位角。だから、$∠B$ を出してから写してもよい。'),
      });
    }
  } else if (same(p.k, p.w)) {
    c.look(say(`${M(gn)} と $#e{∠x}$ は、**向かい合う角**`), {
      label: '角の位置を見る',
      goal: '向かい合う角か、となり合う角かを見る',
      desc: '平行四辺形の角は、まず位置をたしかめる。間に頂点が1つはさまっているのが、向かい合う角',
      quiz: choose(`${M(gn)} と $∠x$ は、どんな位置にある？`, '向かい合う角', [['となり合う角', 'となり合う角は、1つの辺の両はしにある2つの角だよ']]),
      why: why('なぜ、はじめに位置を見るの？', '使うきまりが、**位置で決まる** から。', [{ lines: [say('向かい合う角 → **等しい**'), say('となり合う角 → **たすと** $180°$')] }], '見た目の大きさで決めない。とがっているか、開いているかだけでも、大きなまちがいに気づける。'),
    }, [g, KEY[p.w]]);
    c.copy(KEY[p.w], g, { label: '向かい合う角は等しい', goal: '同じ大きさの角を写す', desc: `半回転させると、${M(gn)} は $∠x$ に **ぴったり重なる**`, why: whyOpp(bq), quiz: choose('$∠x$ の大きさは？', M(dg(p.q)), ngd(p.q, [[rest(p.q), '$180°$ からひくのは、となり合う角のときだよ'], [half(p.q), '半分にする理由は、図の中にあるかな？'], [qsub(Q(360), p.q), '$360°$ は、4つの角ぜんぶの和だよ']])) }, { about: O, spin: 180 });
  } else {
    c.look(say(`${M(gn)} と $#e{∠x}$ は、**となり合う角**`), {
      label: '角の位置を見る',
      goal: '向かい合う角か、となり合う角かを見る',
      desc: `1つの辺の両はしに、${M(gn)} と $∠x$ がある`,
      quiz: choose(`${M(gn)} と $∠x$ は、どんな位置にある？`, 'となり合う角', [['向かい合う角', '向かい合う角は、対角線の両はしにある2つの角だよ']]),
    }, [g, KEY[p.w]]);
    adj(KEY[p.w], g);
  }
  const v = c.q(KEY[p.w]);
  const four = p.w === 'e' ? [] : same(p.k, 'a') ? [p.q, rest(p.q)] : [rest(p.q), p.q];
  return b.done({
    answer: X(v),
    check: p.w === 'e' ? `$∠B$ は、$∠x$ の同位角で ${M(dg(v))}。となりの $∠A$ とたすと、$${dg(v)}+${dg(rest(v))}=180°$ になっている。` : `4つの角は、順に $${dg(four[0])}$、$${dg(four[1])}$、$${dg(four[0])}$、$${dg(four[1])}$。ぜんぶたすと $360°$ で、四角形の内角の和に合う。`,
    doneGoal: GOT,
  });
}
export const ang: Sub<AngP> = {
  kind: {
    k: 'ang',
    name: '4つの角',
    group: G_ANG,
    sub: '1つの角から、ほかの角・外側の角',
    form: '▱ABCD で、{a}＝{0}° のとき、\n{b} の大きさは？',
    f: [numField('角の大きさ')],
    o: [
      { name: '分かっている角', items: (['a', 'b', 'c', 'd'] as const).map((k) => ({ v: k, t: NAME[k] })) },
      { name: '求める角', items: [...(['c', 'd', 'a', 'b'] as const).map((k) => ({ v: k as string, t: NAME[k] as string })), { v: 'e', t: '∠DCE（E は BC の延長上）' }] },
    ],
    ex: [vals('ang', [110], ['a', 'c']), vals('ang', [65], ['b', 'c']), vals('ang', [70], ['b', 'e']), vals('ang', [118], ['a', 'e'])],
    note: '頂点は、左上から反時計まわりに A、B、C、D',
  },
  read(v) {
    const k = rOpt(v, 0, ['a', 'b', 'c', 'd'] as const),
      w = rOpt(v, 1, ['a', 'b', 'c', 'd', 'e'] as const);
    if (k === w) throw new UserError('分かっている角と、求める角が同じです。べつの角をえらんでください');
    return { k, w, q: rAng(v, 0, NAME[k], 25, 155) };
  },
  fig(p, blank) {
    const c = new Chase(steps(), angGeo(p), KEY[p.w], NM);
    c.set(KEY[p.k], p.q, 'a', blank ? CIRC[0] : undefined);
    return c.show().fig;
  },
  text: (p) => `平行四辺形の角：${NAME[p.k]}＝${tx(p.q)}° のとき ${NAME[p.w]}`,
  ask: (p) => ({ text: `$▱ABCD$ で、$${NAME[p.k]}=${dg(p.q)}$。${p.w === 'e' ? '点 $E$ は、辺 $BC$ を $C$ のほうへのばした直線の上にある。' : ''}\n$∠x=${NAME[p.w]}$ の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve: solveAng,
  make(t) {
    const k = t.pick(['a', 'b', 'c', 'd'] as const),
      w = t.pick((['a', 'b', 'c', 'd', 'e', 'e'] as const).filter((x) => x !== k));
    const q = until(() => {
      const n = niceAng(t, 50, 130);
      return Math.abs(n - 90) > 5 && n;
    });
    return vals('ang', [q], [k, w]);
  },
};

/* ================= 対角線でできる角 ================= */

interface AdgP {
  b: Rat;
  a: Rat;
  w: 'acd' | 'acb' | 'cad';
}
const AK = { acd: 'ACD', acb: 'ACB', cad: 'CAD' } as const;
function adgGeo(p: AdgP): Geo {
  const B = num(p.b),
    A = num(p.a),
    bc = Math.sin((A * Math.PI) / 180) / Math.sin(((A + B) * Math.PI) / 180);
  const g = pgram(B, 1, bc);
  return { h: 206, P: { A: g.A, B: g.B, C: g.C, D: g.D }, lines: [...pgLines(g), { id: 'AC', a: g.A, b: g.C }], names: nameAll({ A: g.A, B: g.B, C: g.C, D: g.D }, g.O), alt: '平行四辺形 ABCD に、対角線 AC をひいた図' };
}
export const adg: Sub<AdgP> = {
  kind: {
    k: 'adg',
    name: '対角線と角',
    group: G_ANG,
    sub: '対角線をひいた図・錯角を使う',
    form: '▱ABCD に対角線 AC をひく。\n∠B＝{0}°、∠BAC＝{1}° のとき、{a} の大きさは？',
    f: [numField('∠B'), numField('∠BAC')],
    o: [{ name: '求める角', items: [{ v: 'acd', t: '∠ACD' }, { v: 'acb', t: '∠ACB' }, { v: 'cad', t: '∠CAD' }] }],
    ex: [vals('adg', [70, 65], ['cad']), vals('adg', [110, 40], ['acd']), vals('adg', [62, 80], ['acb'])],
  },
  read(v) {
    const b = rAng(v, 0, '∠B', 25, 150),
      a = rAng(v, 1, '∠BAC', 15, 140);
    if (num(rest(a, b)) < 15) throw new UserError('∠B と ∠BAC の和は、165° までにしてください（それより大きいと、三角形 ABC がかけません）');
    return { b, a, w: rOpt(v, 0, ['acd', 'acb', 'cad'] as const) };
  },
  fig(p, blank) {
    const c = new Chase(steps(), adgGeo(p), AK[p.w], { ABC: '∠B' });
    c.set('ABC', p.b, 'a', blank ? CIRC[0] : undefined);
    c.set('BAC', p.a, 'd', blank ? CIRC[1] : undefined);
    return c.show().fig;
  },
  text: (p) => `平行四辺形と対角線：∠B＝${tx(p.b)}°、∠BAC＝${tx(p.a)}° で ∠${AK[p.w]}`,
  ask: (p) => ({ text: `$▱ABCD$ に対角線 $AC$ をひく。$∠B=${dg(p.b)}$、$∠BAC=${dg(p.a)}$ のとき、$∠x=∠${AK[p.w]}$ の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      geo = adgGeo(p),
      O = mid(geo.P.A, geo.P.C),
      c = new Chase(b, geo, AK[p.w], { ABC: '∠B' });
    c.start({ ABC: p.b, BAC: p.a }, '分かっている2つの角に、色をつけた。向かい合う辺は平行');
    const alt = (K: string, F: string, par: [string, string], other: [string, string]): void =>
      c.copy(K, F, {
        label: '錯角は等しい',
        goal: '平行な辺を使って、角を写す',
        desc: `$${par[0]}//${par[1]}$ だから、**錯角** は等しい。${M(c.t(F))} を半回転させると、${M(c.t(K))} に重なる`,
        lines: c.hl([par[0] === 'AB' ? 'AB' : 'AD', par[0] === 'AB' ? 'DC' : 'BC'], 'b', { par: 1 }),
        quiz: choose(`$${par[0]}//${par[1]}$ から、${M(c.t(F))} と等しいと言える角は？`, `$∠${K}$`, [[`$∠${other[0]}$`, `$∠${other[0]}$ と ${M(c.t(F))} は、対角線をはさんで Z の形になっているかな？`], [`$∠${other[1]}$`, `平行な $${par[0]}$ と $${par[1]}$ の **両方** に、角がくっついているかを見よう`]]),
        why: whyAlt(`$${par[0]}//${par[1]}$`, M(c.t(F)), M(c.t(K))),
      }, { about: O, spin: 180 });
    if (p.w === 'acd') {
      c.look(say('$AC$ は、平行な $AB$ と $DC$ に交わる直線'), {
        label: '平行な線を見つける',
        goal: '∠x と、平行線でつながる角をさがす',
        desc: '$∠x$ は、$DC$ と $AC$ の間の角。$DC$ と平行な辺は $AB$',
        lines: c.hl(['AB', 'DC'], 'b', { par: 1 }),
        quiz: choose('$∠x$ を求めるのに使う平行線は？', '$AB//DC$', [['$AD//BC$', '$∠x$ は、$DC$ と $AC$ の間の角。$AD$ や $BC$ は、$∠x$ の辺になっていないよ'], ['$AC//BC$', '$AC$ と $BC$ は、点 $C$ で交わっているよ']]),
      }, ['BAC', 'ACD']);
      alt('ACD', 'BAC', ['AB', 'DC'], ['CAD', 'ACB']);
    } else {
      c.minus('ACB', ['ABC', 'BAC'], { tri: 'ABC', label: '三角形の残りの角', goal: '三角形 ABC の内角の和 180° を使う', desc: '$△ABC$ の内角の和は $180°$。分かっている2つをひく', pen: 'c', ng: [[`360°-(${dg(p.b)}+${dg(p.a)})`, qsub(Q(360), qadd(p.b, p.a)), '$360°$ は四角形の内角の和。いま見ているのは、三角形だよ']], why: why('なぜ、三角形を見るの？', '対角線をひくと、平行四辺形は **2つの三角形** に分かれる。$△ABC$ なら、2つの角が分かっている。', [{ lines: [eq('∠B+∠BAC+∠ACB', '180°')], note: '3つのうち2つが分かれば、残りの1つが決まる' }], '$∠B$ と $∠BAC$ は、同じ $△ABC$ の角。となりの $△CDA$ の角とまぜない。') });
      if (p.w === 'cad') alt('CAD', 'ACB', ['AD', 'BC'], ['ACD', 'BAC']);
    }
    const v = c.q(AK[p.w]),
      A = p.w === 'cad' ? qadd(p.a, v) : null;
    return b.done({
      answer: X(v),
      check: A ? `$∠A$ ぜんぶは $${dg(p.a)}+${dg(v)}=${dg(A)}$。となりの $∠B$ とたすと $${dg(A)}+${dg(p.b)}=180°$ になり、合っている。` : p.w === 'acb' ? `$∠C$ ぜんぶは $${dg(v)}+${dg(p.a)}=${dg(qadd(v, p.a))}$（$∠ACD=∠BAC$）。$∠B$ とたすと $180°$ になり、合っている。` : `$∠ACB=180°-(${dg(p.b)}+${dg(p.a)})=${dg(rest(p.a, p.b))}$ だから、$∠C=${dg(qadd(rest(p.a, p.b), v))}$。$∠B$ とたすと $180°$ になり、合っている。`,
      doneGoal: GOT,
    });
  },
  make: (t) =>
    until(() => {
      const b = niceAng(t, 55, 120),
        a = niceAng(t, 28, 85);
      return 180 - a - b >= 28 && a !== b && a !== 180 - a - b && vals('adg', [b, a], [t.pick(['acd', 'acb', 'cad', 'cad'])]);
    }),
};

/* ================= 対角線の交点のまわりの角 ================= */

interface AoxP {
  a: Rat;
  b: Rat;
  w: 'acb' | 'aob' | 'boc';
}
const OK = { acb: 'BCO', aob: 'AOB', boc: 'BOC' } as const;
const OT = { acb: '∠ACB', aob: '∠AOB', boc: '∠BOC' } as const;
function aoxGeo(p: AoxP): Geo {
  /* △OBC：∠OBC＝b、∠OCB＝a（∠CAD の錯角） */
  const a = num(p.a),
    b = num(p.b),
    R = Math.PI / 180;
  const O0 = polar([0, 0], Math.sin(a * R) / Math.sin((a + b) * R), b);
  const C0: P2 = [1, 0];
  const f = fitTo([[2 * O0[0] - C0[0], 2 * O0[1]] as P2, [0, 0] as P2, C0, [2 * O0[0], 2 * O0[1]] as P2, O0] as const, BOX);
  const P = { A: f[0], B: f[1], C: f[2], D: f[3], O: f[4] };
  return { h: 206, P, lines: [...pgLines(P), { id: 'AC', a: P.A, b: P.C }, { id: 'BD', a: P.B, b: P.D }], names: [...nameAll({ A: P.A, B: P.B, C: P.C, D: P.D }, P.O), { p: P.O, v: 'O' }], alt: '平行四辺形 ABCD の2本の対角線が、点 O で交わる図' };
}
export const aox: Sub<AoxP> = {
  kind: {
    k: 'aox',
    name: '2本の対角線と角',
    group: G_ANG,
    sub: '対角線の交点のまわりの角',
    form: '▱ABCD の対角線の交点を O とする。\n∠CAD＝{0}°、∠CBD＝{1}° のとき、{a} の大きさは？',
    f: [numField('∠CAD'), numField('∠CBD')],
    o: [{ name: '求める角', items: [{ v: 'acb', t: '∠ACB' }, { v: 'aob', t: '∠AOB' }, { v: 'boc', t: '∠BOC' }] }],
    ex: [vals('aox', [40, 35], ['aob']), vals('aox', [52, 28], ['boc']), vals('aox', [38, 30], ['acb'])],
  },
  read(v) {
    const a = rAng(v, 0, '∠CAD', 18, 90),
      b = rAng(v, 1, '∠CBD', 18, 90);
    if (num(a) + num(b) > 150) throw new UserError('∠CAD と ∠CBD の和は、150° までにしてください（それより大きいと、図が細長くなって見えません）');
    return { a, b, w: rOpt(v, 0, ['acb', 'aob', 'boc'] as const) };
  },
  fig(p, blank) {
    const c = new Chase(steps(), aoxGeo(p), OK[p.w], { BCO: '∠ACB', OBC: '∠CBD', OAD: '∠CAD' });
    c.set('OAD', p.a, 'a', blank ? CIRC[0] : undefined);
    c.set('OBC', p.b, 'd', blank ? CIRC[1] : undefined);
    return c.show().fig;
  },
  text: (p) => `平行四辺形の対角線：∠CAD＝${tx(p.a)}°、∠CBD＝${tx(p.b)}° で ${OT[p.w]}`,
  ask: (p) => ({ text: `$▱ABCD$ の対角線の交点を $O$ とする。$∠CAD=${dg(p.a)}$、$∠CBD=${dg(p.b)}$ のとき、$∠x=${OT[p.w]}$ の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      geo = aoxGeo(p),
      c = new Chase(b, geo, OK[p.w], { BCO: '∠ACB', OBC: '∠CBD', OAD: '∠CAD' });
    c.start({ OAD: p.a, OBC: p.b }, '2つの角は、べつの三角形にある。**1つの三角形に集める** ことを考えよう');
    if (p.w === 'acb') c.look(say('$AC$ は、平行な $AD$ と $BC$ に交わる直線'), { label: '平行な線を見つける', goal: '∠x と、平行線でつながる角をさがす', desc: '$∠x$ は、$BC$ と $AC$ の間の角。$BC$ と平行な辺は $AD$', lines: c.hl(['AD', 'BC'], 'b', { par: 1 }), quiz: choose('$∠x$ を求めるのに使う平行線は？', '$AD//BC$', [['$AB//DC$', '$∠x$ は、$BC$ と $AC$ の間の角。$AB$ や $DC$ は、$∠x$ の辺になっていないよ'], ['$AC//BD$', '$AC$ と $BD$ は、点 $O$ で交わっているよ']]) }, ['OAD', 'BCO']);
    c.copy('BCO', 'OAD', {
      label: '錯角は等しい',
      goal: '∠CAD を、三角形 OBC の中へ写す',
      desc: '$AD//BC$ だから、**錯角** は等しい。$∠CAD$ は、$∠ACB$ に重なる',
      lines: c.hl(['AD', 'BC'], 'b', { par: 1 }),
      quiz: choose('$AD//BC$ から、$∠CAD$ と等しいと言える角は？', '$∠ACB$', [['$∠CBD$', '$∠CBD$ と等しいのは、$∠ADB$ だよ。$AC$ にくっついた角をさがそう'], ['$∠ACD$', '$∠ACD$ は、$AB//DC$ の錯角で $∠BAC$ と等しくなる角だよ']]),
      why: whyAlt('$AD//BC$', '$∠CAD$', '$∠ACB$'),
    }, { about: geo.P.O, spin: 180 });
    if (p.w === 'boc') c.minus('BOC', ['OBC', 'BCO'], { tri: 'OBC', label: '三角形の残りの角', goal: '三角形 OBC の内角の和を使う', desc: '$△OBC$ の2つの角が分かった。$180°$ からひく', why: why('なぜ、角を写したの？', '$∠CAD$ と $∠CBD$ は、べつの三角形の角だから、そのままでは使えない。写すと、**$△OBC$ の2つの角** がそろう。', [{ lines: [eq(`${dg(p.b)}+${dg(p.a)}+∠x`, '180°')], note: '$△OBC$ の内角の和' }], '「1つの三角形に、角を2つ集める」が、角の問題の合い言葉。') });
    if (p.w === 'aob') {
      const v = qadd(p.a, p.b);
      c.plus('AOB', 'OBC', 'BCO', { tri: 'OBC', label: '外角を使う', goal: '三角形 OBC の外角として、∠x を求める', desc: '$∠x$ は、$△OBC$ の **外角**。はなれている2つの内角の和になる', quiz: choose('$∠x$ を求める式は？', M(`${dg(p.b)}+${dg(p.a)}`), ngv(v, [[`180°-(${dg(p.b)}+${dg(p.a)})`, rest(p.b, p.a), 'それは $∠BOC$ の大きさ。$∠x$ は、そのとなりの角だよ'], [`${dg(num(p.a) > num(p.b) ? p.a : p.b)}-${dg(num(p.a) > num(p.b) ? p.b : p.a)}`, num(p.a) > num(p.b) ? qsub(p.a, p.b) : qsub(p.b, p.a), '外角は、2つの内角の **和** だよ'], [`180°-${dg(p.b)}`, rest(p.b), '$∠x$ は、$△OBC$ の **外角**。どの角とどの角の和になるかな？'], [dg(p.b), p.b, 'それは、内角1つ分だけ。はなれた **2つ** の内角をたそう']])), why: why('なぜ、2つの角の和になるの？', '$△OBC$ の内角の和も、一直線 $AC$ の角も $180°$。どちらも $∠BOC$ をひいた残りだから、等しい。', [{ lines: [eq('∠OBC+∠OCB+∠BOC', '180°'), eq('∠x+∠BOC', '180°')], note: '2つの式をくらべると、$∠x=∠OBC+∠OCB$' }], '外角と、すぐとなりの内角 $∠BOC$ は、等しいわけではない。') });
    }
    const v = c.q(OK[p.w]);
    return b.done({ answer: X(v), check: p.w === 'acb' ? `$BD$ も平行線に交わるので、$∠ADB=∠CBD=${dg(p.b)}$。$△OAD$ と $△OCB$ の角が、2つずつ同じになっている。` : p.w === 'aob' ? `$∠BOC=180°-${dg(v)}=${dg(rest(v))}$。$△OBC$ の3つの角をたすと、$${dg(p.b)}+${dg(p.a)}+${dg(rest(v))}=180°$ になる。` : `3つの角をたすと、$${dg(p.b)}+${dg(p.a)}+${dg(v)}=180°$。$△OAD$ のほうも、同じ大きさの3つの角になる。`, doneGoal: GOT });
  },
  make: (t) =>
    until(() => {
      const a = niceAng(t, 28, 62),
        b = niceAng(t, 24, 50);
      return a !== b && a + b < 105 && a + b !== 90 && vals('aox', [a, b], [t.pick(['aob', 'aob', 'boc', 'acb'])]);
    }),
};

/* ================= 二等分線・二等辺三角形・垂線 ================= */

type Abi = 'bi' | 'be' | 'is' | 'ie' | 'pe';
interface AbiP {
  k: Abi;
  q: Rat;
}
const AT: Record<Abi, { t: string; intro: string; giv: string; key: string; xk: string; xt: string }> = {
  bi: { t: '∠B の二等分線と AD の交点が E → ∠AEB', intro: '$∠B$ の二等分線と辺 $AD$ の交点を $E$ とする。', giv: '∠A', key: 'BAD', xk: 'AEB', xt: '∠AEB' },
  be: { t: '∠B の二等分線と AD の交点が E → ∠BED', intro: '$∠B$ の二等分線と辺 $AD$ の交点を $E$ とする。', giv: '∠A', key: 'BAD', xk: 'BED', xt: '∠BED' },
  is: { t: 'BC 上に AB＝AE となる点 E → ∠BAE', intro: '辺 $BC$ の上に、$AB=AE$ となる点 $E$ をとる。', giv: '∠D', key: 'CDA', xk: 'BAE', xt: '∠BAE' },
  ie: { t: 'BC 上に AB＝AE となる点 E → ∠EAD', intro: '辺 $BC$ の上に、$AB=AE$ となる点 $E$ をとる。', giv: '∠D', key: 'CDA', xk: 'EAD', xt: '∠EAD' },
  pe: { t: 'A から BC へ垂線 AE → ∠BAE', intro: '頂点 $A$ から辺 $BC$ に垂線 $AE$ をひく。', giv: '∠C', key: 'BCD', xk: 'BAE', xt: '∠BAE' },
};
function abiGeo(p: AbiP): Geo {
  const b = p.k === 'is' || p.k === 'ie' ? num(p.q) : 180 - num(p.q);
  const cos = Math.cos((b * Math.PI) / 180);
  const g = pgram(b, 1, p.k[0] === 'b' ? 1.55 : Math.max(1.45, 2 * cos + 0.45));
  const E: P2 = p.k[0] === 'b' ? lerpP(g.A, g.D, 1 / 1.55) : p.k === 'pe' ? [g.A[0], g.B[1]] : [2 * g.A[0] - g.B[0], g.B[1]];
  const P = { A: g.A, B: g.B, C: g.C, D: g.D, E };
  const on = p.k[0] === 'b' ? 'AD' : 'BC';
  /* E のある辺は、E の所で2つに分けておく（底角の三角形の辺を、べつに光らせられるように） */
  const lines: LineSpec[] = pgLines(g).flatMap((l) => (l.id === on ? [{ id: on, a: l.a, b: l.b }] : [l]));
  lines.push(p.k[0] === 'b' ? { id: 'BE', a: g.B, b: E } : { id: 'AE', a: g.A, b: E });
  if (p.k === 'is' || p.k === 'ie') for (const l of lines) if (l.id === 'AB' || l.id === 'AE') l.tick = 1;
  return { h: 206, P, lines, names: nameAll(P, g.O), alt: `平行四辺形 ABCD。${AT[p.k].intro.replace(/\$|。$/g, '')}` };
}
export const abi: Sub<AbiP> = {
  kind: {
    k: 'abi',
    name: '二等分線・二等辺',
    group: G_ANG,
    sub: '二等分線・等しい線・垂線と角',
    form: '▱ABCD で、{a}\n分かっている角（①）は {0}°',
    f: [numField('① の角')],
    o: [{ name: '図と求める角', items: (Object.keys(AT) as Abi[]).map((k) => ({ v: k, t: AT[k].t })) }],
    ex: [vals('abi', [110], ['bi']), vals('abi', [70], ['is']), vals('abi', [115], ['pe']), vals('abi', [104], ['be']), vals('abi', [65], ['ie'])],
    note: '① は、図の青い角。図をえらぶと、場所が変わる',
  },
  read(v) {
    const k = rOpt(v, 0, ['bi', 'be', 'is', 'ie', 'pe'] as const);
    const q = k === 'is' || k === 'ie' ? rAng(v, 0, '∠D', 35, 80, '∠D が大きいと、AB＝AE となる点 E が、辺 BC の上にとれないため') : k === 'pe' ? rAng(v, 0, '∠C', 100, 150, '∠C が 90° 以下だと、垂線の足 E が、辺 BC の上に来ないため') : rAng(v, 0, '∠A', 40, 145);
    return { k, q };
  },
  fig(p, blank) {
    const c = new Chase(steps(), abiGeo(p), AT[p.k].xk, NM);
    c.set(AT[p.k].key, p.q, 'a', blank ? CIRC[0] : undefined);
    if (p.k === 'pe') c.set('AEC', Q(90), 'g');
    return c.show().fig;
  },
  text: (p) => `平行四辺形と${p.k[0] === 'b' ? '角の二等分線' : p.k === 'pe' ? '垂線' : '二等辺三角形'}：${AT[p.k].giv}＝${tx(p.q)}° で ${AT[p.k].xt}`,
  ask: (p) => ({ text: `$▱ABCD$ で、${AT[p.k].intro}\n$${AT[p.k].giv}=${dg(p.q)}$ のとき、$∠x=${AT[p.k].xt}$ の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      geo = abiGeo(p),
      P = geo.P,
      O = mid(P.A, P.C),
      c = new Chase(b, geo, AT[p.k].xk, NM);
    if (p.k === 'pe') c.set('AEC', Q(90), 'g');
    c.start({ [AT[p.k].key]: p.q }, p.k[0] === 'b' ? '$BE$ は、$∠B$ を同じ大きさの2つに分けている' : p.k === 'pe' ? '$AE⊥BC$ だから、$∠AEB=90°$' : '印のついた $AB$ と $AE$ は、同じ長さ');
    if (p.k[0] === 'b') {
      c.minus('ABC', ['BAD'], { label: 'となり合う角をたす', goal: '∠B の大きさを出す', desc: '$∠A$ と $∠B$ は、となり合う角。たすと $180°$', pen: 'c', why: whyAdj('∠A', '∠B', dg(p.q)), ng: [[dg(p.q), p.q, '等しいのは、向かい合う角。$∠A$ と $∠B$ は、となり合っているよ']] });
      c.halfOf('EBC', 'ABC', { label: '角を2等分する', goal: '∠B の半分を求める', desc: '$BE$ は $∠B$ の二等分線。$∠EBC$ は、$∠B$ の半分', pen: 'd', why: why('なぜ、半分にするの？', '角の二等分線は、角を **同じ大きさの2つ** に分ける線。', [{ lines: [eq('∠ABE', '∠EBC'), eq('∠ABE+∠EBC', '∠B')], note: '同じものが2つで $∠B$。だから、1つは $∠B$ の半分' }], '「辺を2等分する線」とはちがう。$E$ は、$AD$ のまん中とはかぎらない。') });
      const alt = (K: string): void =>
        c.copy(K, 'EBC', {
          label: '錯角は等しい',
          goal: '平行な AD と BC で、角を写す',
          desc: `$AD//BC$ だから、**錯角** は等しい。$∠EBC$ と ${M(c.t(K))} は、Z の形の位置にある`,
          lines: c.hl(['AD', 'BC'], 'b', { par: 1 }),
          quiz: choose('$AD//BC$ から、$∠EBC$ と等しいと言える角は？', '$∠AEB$', [['$∠BED$', '$∠BED$ は、$∠AEB$ のとなり。Z の形になる角をさがそう'], ['$∠A$', '平行線に交わる線 $BE$ に、くっついた角を見よう']]),
          why: whyAlt('$AD//BC$', '$∠EBC$', M(c.t(K))),
        }, { about: mid(P.B, P.E), spin: 180 });
      alt('AEB');
      if (p.k === 'be') c.minus('BED', ['AEB'], { label: '一直線からひく', goal: '一直線の角 180° から、∠AEB をひく', desc: '点 $E$ は、$AD$ の上にある。$∠AEB$ と $∠x$ をたすと $180°$', ng: [[dg(c.q('AEB')), c.q('AEB'), 'それは、となりの $∠AEB$ の大きさだよ']] });
    } else if (p.k === 'pe') {
      c.minus('ABC', ['BCD'], { label: 'となり合う角をたす', goal: '∠B の大きさを出す', desc: '$∠B$ と $∠C$ は、となり合う角。たすと $180°$', pen: 'c', why: whyAdj('∠C', '∠B', dg(p.q)), ng: [[dg(p.q), p.q, '等しいのは、向かい合う角。$∠B$ と $∠C$ は、となり合っているよ']] });
      c.set('AEB', Q(90), 'd');
      c.minus('BAE', ['AEB', 'ABC'], { tri: 'ABE', label: '三角形の残りの角', goal: '直角三角形 ABE の残りの角を出す', desc: '$△ABE$ の内角の和は $180°$。$90°$ と $∠B$ をひく', why: why('なぜ、∠AEB は 90° なの？', '「垂線をひく」は、**直角に交わる線をひく** ということ。', [{ lines: [eq('AE⊥BC', '∠AEB=90°', '→')], note: '記号 $⊥$ を見たら、図に $90°$ を書きこもう' }], '$∠x$ と $∠B$ をたすと、いつも $90°$ になる。') });
    } else {
      c.copy('ABC', 'CDA', { label: '向かい合う角は等しい', goal: '∠D を、三角形 ABE の中へ写す', desc: '平行四辺形の **向かい合う角** は等しい。$∠D$ と $∠B$', quiz: choose('$∠D$ と等しい、平行四辺形の角は？', '$∠B$', [['$∠A$', '$∠A$ は、$∠D$ のとなりの角。たすと $180°$ になる関係だよ'], ['$∠C$', '$∠C$ も、$∠D$ のとなりの角だよ']]), why: whyOpp(num(p.q)) }, { about: O, spin: 180 });
      c.base('ABE', 'AEB', 'ABC', { eqs: 'AB=AE', lines: [{ id: 'AB', a: P.B, b: P.A, pen: 'b', w: 4, tick: 1 }, { id: 'AE', a: P.A, b: P.E, pen: 'b', w: 4, tick: 1 }] });
      if (p.k === 'is') c.apex('ABE', 'ABC');
      else c.copy('EAD', 'AEB', { label: '錯角は等しい', goal: '平行な AD と BC で、角を写す', desc: '$AD//BC$ だから、**錯角** は等しい。$∠AEB$ を半回転させると、$∠x$ に重なる', lines: c.hl(['AD', 'BC'], 'b', { par: 1 }), quiz: choose('$∠x$ と、錯角になっている角は？', '$∠AEB$', [['$∠B$', '大きさは同じだけれど、位置は錯角ではないよ。線 $AE$ にくっついた角を見よう'], ['$∠AEC$', '$∠AEC$ は、$∠AEB$ のとなり。Z の形になっているかな？']]), why: whyAlt('$AD//BC$', '$∠AEB$', '$∠x$') }, { about: mid(P.A, P.E), spin: 180 });
    }
    const v = c.q(AT[p.k].xk);
    const chk: Record<Abi, () => string> = {
      bi: () => `$∠ABE$ も ${M(dg(v))}。$△ABE$ の内角をたすと $${dg(p.q)}+${dg(v)}+${dg(v)}=180°$ になる。底角が等しいから、$AB=AE$ の二等辺三角形でもある。`,
      be: () => `四角形 $BCDE$ の内角をたすと、$${dg(half(rest(p.q)))}+${dg(p.q)}+${dg(rest(p.q))}+${dg(v)}=360°$ になり、合っている。`,
      is: () => `$∠EAD$ は、錯角で ${M(dg(p.q))}。$∠A=${dg(v)}+${dg(p.q)}=${dg(qadd(v, p.q))}$ となり、$∠D$ とたすと $180°$ になる。`,
      ie: () => `$∠BAE=180°-${dg(p.q)}×2=${dg(rest(p.q, p.q))}$。$∠A=${dg(rest(p.q, p.q))}+${dg(v)}=${dg(rest(p.q))}$ となり、$∠D$ とたすと $180°$ になる。`,
      pe: () => `$∠A$ は $∠C$ と等しくて ${M(dg(p.q))}。$∠EAD$ は錯角で $90°$ だから、$∠x=${dg(p.q)}-90°=${dg(v)}$ としても、同じ答え。`,
    };
    return b.done({ answer: X(v), check: chk[p.k](), doneGoal: GOT });
  },
  make(t) {
    const k = t.pick(['bi', 'be', 'is', 'ie', 'pe'] as const);
    return vals('abi', [k === 'pe' ? niceAng(t, 105, 140) : k[0] === 'b' ? evenAng(t, 70, 134) : niceAng(t, 50, 76)], [k]);
  },
};

/* ================= 二等辺三角形と対角線（2つの角） ================= */

interface AecP {
  d: Rat;
  e: Rat;
}
function aecGeo(p: AecP): Geo {
  const b = num(p.d),
    R = Math.PI / 180,
    tot = 180 - 2 * b + num(p.e);
  const bc = Math.sin(tot * R) / Math.sin((180 - b - tot) * R);
  const g = pgram(b, 1, bc);
  const E: P2 = [2 * g.A[0] - g.B[0], g.B[1]],
    P = { A: g.A, B: g.B, C: g.C, D: g.D, E };
  return { h: 206, P, lines: [...pgLines(g).map((l) => (l.id === 'AB' ? { ...l, tick: 1 } : l)), { id: 'AE', a: g.A, b: E, tick: 1 }, { id: 'AC', a: g.A, b: g.C }], names: nameAll(P, g.O), alt: '平行四辺形 ABCD の辺 BC の上に、AB＝AE となる点 E がある。対角線 AC もひいてある' };
}
export const aec: Sub<AecP> = {
  kind: {
    k: 'aec',
    name: '二等辺と対角線',
    group: G_ANG,
    sub: '角を順に写していく問題',
    form: '▱ABCD の辺 BC 上に AB＝AE となる点 E。\n∠D＝{0}°、∠EAC＝{1}° のとき、∠ACD は？',
    f: [numField('∠D'), numField('∠EAC')],
    ex: [vals('aec', [70, 20]), vals('aec', [66, 25]), vals('aec', [58, 18])],
  },
  read(v) {
    const d = rAng(v, 0, '∠D', 45, 80, '点 E が、辺 BC の上にとれる大きさにするため'),
      e = rAng(v, 1, '∠EAC', 10, 60);
    if (num(d) - num(e) < 14) throw new UserError('∠EAC は、∠D より 14° 以上小さい角にしてください（大きいと、点 C がとても遠くになります）');
    return { d, e };
  },
  fig(p, blank) {
    const c = new Chase(steps(), aecGeo(p), 'ACD', NM);
    c.set('CDA', p.d, 'a', blank ? CIRC[0] : undefined);
    c.set('EAC', p.e, 'd', blank ? CIRC[1] : undefined);
    return c.show().fig;
  },
  text: (p) => `平行四辺形と二等辺：∠D＝${tx(p.d)}°、∠EAC＝${tx(p.e)}° で ∠ACD`,
  ask: (p) => ({ text: `$▱ABCD$ の辺 $BC$ の上に、$AB=AE$ となる点 $E$ をとる。$∠D=${dg(p.d)}$、$∠EAC=${dg(p.e)}$ のとき、$∠x=∠ACD$ の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      geo = aecGeo(p),
      P = geo.P,
      O = mid(P.A, P.C),
      c = new Chase(b, geo, 'ACD', NM);
    c.start({ CDA: p.d, EAC: p.e }, '印のついた $AB$ と $AE$ は同じ長さ。分かる角から、順に書きこんでいこう');
    c.look(say('$AB//DC$ だから、$#e{∠x}=∠BAC$'), {
      label: '方針を立てる',
      goal: '∠x と等しい角を、先に見つけておく',
      desc: '$∠x$ は、$∠BAC$ の **錯角**。だから、$∠BAC$ が分かればよい',
      lines: c.hl(['AB', 'DC'], 'b', { par: 1, tick: 0 }),
      quiz: choose('$∠x$ と等しい角は、どれ？', '$∠BAC$', [['$∠EAC$', '$AE$ と $DC$ は、平行ではないよ。$DC$ と平行な辺は？'], ['$∠CAD$', '$∠CAD$ と等しいのは、$AD//BC$ の錯角 $∠ACB$ だよ']]),
      why: whyAlt('$AB//DC$', '$∠BAC$', '$∠x$'),
    }, ['ACD']);
    c.copy('ABC', 'CDA', { label: '向かい合う角は等しい', goal: '∠D を、三角形 ABE の中へ写す', desc: '平行四辺形の **向かい合う角** は等しい。$∠D$ と $∠B$', quiz: choose('$∠D$ と等しい、平行四辺形の角は？', '$∠B$', [['$∠A$', '$∠A$ は、$∠D$ のとなりの角。たすと $180°$ になる関係だよ'], ['$∠C$', '$∠C$ も、$∠D$ のとなりの角だよ']]), why: whyOpp(num(p.d)) }, { about: O, spin: 180 });
    c.base('ABE', 'AEB', 'ABC', { eqs: 'AB=AE', lines: [{ id: 'AB', a: P.B, b: P.A, pen: 'b', w: 4, tick: 1 }, { id: 'AE', a: P.A, b: P.E, pen: 'b', w: 4, tick: 1 }] });
    c.apex('ABE', 'ABC', { pen: 'c' });
    c.drop('CDA', 'ABC', 'AEB');
    c.plus('BAC', 'BAE', 'EAC', { label: '2つの角をたす', goal: '∠BAC の大きさを出す', desc: '$∠BAC$ は、$∠BAE$ と $∠EAC$ を合わせた角', pen: 'b', quiz: choose('$∠BAC$ を求める式は？', M(`${dg(rest(p.d, p.d))}+${dg(p.e)}`), ngv(qadd(rest(p.d, p.d), p.e), [[`${dg(p.d)}+${dg(p.e)}`, qadd(p.d, p.e), `${M(dg(p.d))} は $∠B$ の大きさ。いまほしいのは、点 $A$ のところの角だよ`], [`180°-(${dg(rest(p.d, p.d))}+${dg(p.e)})`, rest(rest(p.d, p.d), p.e), '$∠BAC$ は、2つの角を **合わせた** ものだよ'], [`180°-${dg(p.d)}×2`, rest(p.d, p.d), 'それは $∠BAE$ だけの大きさ。$∠EAC$ も合わせよう'], [`180°-${dg(p.d)}`, rest(p.d), 'それは $∠A$ ぜんぶの大きさ。$∠CAD$ は、いらないよ']])) });
    c.drop('BAE', 'EAC');
    c.copy('ACD', 'BAC', { label: '錯角は等しい', goal: '∠BAC を、∠x へ写す', desc: '$AB//DC$ の **錯角** だから等しい。方針のとおり、$∠x$ が出た', lines: c.hl(['AB', 'DC'], 'b', { par: 1, tick: 0 }), quiz: choose('$∠x$ の大きさは？', M(dg(sumQ(rest(p.d, p.d), p.e))), ngd(sumQ(rest(p.d, p.d), p.e), [[rest(p.d, sumQ(rest(p.d, p.d), p.e)), 'それは $∠ACB$ の大きさ。$∠x$ は $∠BAC$ の錯角だよ'], [rest(sumQ(rest(p.d, p.d), p.e)), '錯角は、たして $180°$ ではなく、等しいよ'], [p.d, '$∠D$ の大きさと同じかな？ 錯角になる角を見よう']])) }, { about: O, spin: 180 });
    const v = c.q('ACD'),
      r = rest(p.d, v);
    return b.done({ answer: X(v), check: `$△ABE$ の外角から、$∠ACB=${dg(p.d)}-${dg(p.e)}=${dg(r)}$。$△ABC$ の内角をたすと $${dg(v)}+${dg(p.d)}+${dg(r)}=180°$ になり、合っている。`, doneGoal: GOT });
  },
  make: (t) =>
    until(() => {
      const d = niceAng(t, 56, 74),
        e = niceAng(t, 15, 35);
      return d - e >= 28 && vals('aec', [d, e]);
    }),
};
