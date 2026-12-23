/* 長方形・ひし形・正方形の角（spa）、長さ（spl）、ひし形の面積（rha）、直角三角形の斜辺の中点（mid）。 */
import { Q, qadd, qdiv, qmul, qsub } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { angleScene, turnW, wedge, type AngSpec, type LineSpec } from '../../figure/anglefig.ts';
import { circ, dim, poly, type El, type Scene } from '../../figure/scene.ts';
import { eq, say } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import type { Pen } from '../../math/m.ts';
import { CIRC, G_SPEC, M, cm, cm2, dg, evenAng, fitTo, half, lerpP, mid, nameAll, ngl, ngv, niceAng, num, numField, pgFig, pgram, polar, rAng, rLen, rest, rot, twice, tx, type P2, type Pg, type Rat, type Sub } from './base.ts';
import { Chase, type Geo } from './chase.ts';
import { choose, steps, why } from './kitx.ts';
import { flat, lenTxt, topTxt } from './len.ts';
import { pgLines, whyDia } from './whys.ts';

const GOT = '∠x の大きさが分かった';

/* ================= 特別な平行四辺形の角 ================= */

type Sk = 'rh' | 'rd' | 're' | 'ro' | 'sq';
interface SpaP {
  k: Sk;
  q: Rat;
}
const ST: Record<Sk, { t: string; shape: string; giv: string; key: string; x: string; xt: string; more: string }> = {
  rh: { t: 'ひし形で ①＝∠B → ∠BAC', shape: 'ひし形', giv: '∠B', key: 'ABC', x: 'BAC', xt: '∠BAC', more: '対角線 $AC$ をひく。' },
  rd: { t: 'ひし形で ①＝∠BAC → ∠CBD', shape: 'ひし形', giv: '∠BAC', key: 'BAO', x: 'OBC', xt: '∠CBD', more: '対角線の交点を $O$ とする。' },
  re: { t: '長方形で ①＝∠ACB → ∠AOB', shape: '長方形', giv: '∠ACB', key: 'OCB', x: 'AOB', xt: '∠AOB', more: '対角線の交点を $O$ とする。' },
  ro: { t: '長方形で ①＝∠AOB → ∠OBC', shape: '長方形', giv: '∠AOB', key: 'AOB', x: 'OBC', xt: '∠OBC', more: '対角線の交点を $O$ とする。' },
  sq: { t: '正方形の BD 上の点 E、①＝∠BAE → ∠CED', shape: '正方形', giv: '∠BAE', key: 'BAE', x: 'CED', xt: '∠CED', more: '対角線 $BD$ の上に点 $E$ をとり、$A$、$C$ と結ぶ。' },
};
function spaGeo(p: SpaP): Geo {
  const v = num(p.q),
    R = Math.PI / 180;
  let g: Pg;
  if (p.k === 'rh') g = pgram(v, 1, 1, { x0: 34, y0: 28, x1: 309, y1: 182 });
  else if (p.k === 'rd') g = pgram(180 - 2 * v, 1, 1, { x0: 34, y0: 28, x1: 309, y1: 182 });
  else if (p.k === 'sq') g = pgram(90, 1, 1, { x0: 80, y0: 26, x1: 263, y1: 186 });
  else {
    const a = p.k === 're' ? v : v / 2;
    g = pgram(90, Math.sin(a * R), Math.cos(a * R), { x0: 40, y0: 28, x1: 303, y1: 182 });
  }
  const P: Record<string, P2> = { A: g.A, B: g.B, C: g.C, D: g.D };
  const lines = pgLines(g);
  const names = nameAll(P, g.O);
  if (p.k === 'rh') lines.push({ id: 'AC', a: g.A, b: g.C });
  else if (p.k === 'sq') {
    /* E：BD の上で、∠BAE が v になる所。△ABE の角から BE：BD を出す */
    const t = Math.sin(v * R) / Math.sin((135 - v) * R) / Math.SQRT2;
    P.E = lerpP(g.B, g.D, t);
    lines.push({ id: 'BD', a: g.B, b: g.D }, { id: 'AE', a: g.A, b: P.E }, { id: 'CE', a: g.C, b: P.E });
    names.push({ p: P.E, v: 'E' });
  } else {
    P.O = g.O;
    lines.push({ id: 'AO', a: g.A, b: g.O }, { id: 'CO', a: g.O, b: g.C }, { id: 'BO', a: g.B, b: g.O }, { id: 'DO', a: g.O, b: g.D });
    names.push({ p: g.O, v: 'O' });
  }
  const NOTE: Record<Sk, string> = { rh: 'ひし形 ABCD と対角線 AC', rd: 'ひし形 ABCD と、点 O で交わる2本の対角線', re: '長方形 ABCD と、点 O で交わる2本の対角線', ro: '長方形 ABCD と、点 O で交わる2本の対角線', sq: '正方形 ABCD の対角線 BD の上に点 E があり、AE と CE をひいた図' };
  return { h: 210, P, lines, names, alt: NOTE[p.k] };
}
const spaNames: Record<Sk, Record<string, string>> = { rh: { ABC: '∠B' }, rd: { BAO: '∠BAC', OBC: '∠CBD' }, re: { OCB: '∠ACB', OBC: '∠DBC' }, ro: {}, sq: { EBC: '∠DBC' } };
export const spa: Sub<SpaP> = {
  kind: {
    k: 'spa',
    name: '特別な形の角',
    group: G_SPEC,
    sub: 'ひし形・長方形・正方形の角',
    form: '{a}\n分かっている角（①）は {0}°',
    f: [numField('① の角')],
    o: [{ name: '図と求める角', items: (['rh', 'rd', 're', 'ro', 'sq'] as const).map((k) => ({ v: k, t: ST[k].t })) }],
    ex: [vals('spa', [70], ['rh']), vals('spa', [35], ['rd']), vals('spa', [32], ['re']), vals('spa', [64], ['ro']), vals('spa', [25], ['sq'])],
    note: '① は、図の青い角。図をえらぶと、場所が変わる',
  },
  read(v) {
    const k = rOpt(v, 0, ['rh', 'rd', 're', 'ro', 'sq'] as const);
    const [a, b] = ({ rh: [35, 145], rd: [18, 72], re: [18, 72], ro: [35, 145], sq: [12, 78] } as const)[k];
    return { k, q: rAng(v, 0, ST[k].giv, a, b) };
  },
  fig(p, blank) {
    const c = new Chase(steps(), spaGeo(p), ST[p.k].x, spaNames[p.k]);
    c.set(ST[p.k].key, p.q, 'a', blank ? CIRC[0] : undefined);
    return c.show().fig;
  },
  text: (p) => `${ST[p.k].shape}の角：${ST[p.k].giv}＝${tx(p.q)}° のとき ${ST[p.k].xt}`,
  ask: (p) => ({ text: `${ST[p.k].shape} $ABCD$ で、${ST[p.k].more}\n$${ST[p.k].giv}=${dg(p.q)}$ のとき、$∠x=${ST[p.k].xt}$ の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      geo = spaGeo(p),
      P = geo.P,
      c = new Chase(b, geo, ST[p.k].x, spaNames[p.k]);
    const seg2 = (id: string, a: string, z: string, x: Partial<LineSpec> = {}): LineSpec => ({ id, a: P[a], b: P[z], pen: 'b', w: 4, ...x });
    c.start({ [ST[p.k].key]: p.q }, p.k === 'sq' ? '四角形 $ABCD$ は正方形。角はどれも $90°$、辺はどれも同じ長さ' : p.k[0] === 'r' && p.k !== 're' && p.k !== 'ro' ? '四角形 $ABCD$ はひし形。**4つの辺がすべて等しい**' : '四角形 $ABCD$ は長方形。**対角線の長さが等しい**');
    if (p.k === 'rh') {
      c.look(say('$BA=BC$ だから、$△BAC$ は **二等辺三角形**'), { label: '二等辺三角形を見つける', goal: '等しい2つの辺を、三角形の中でさがす', desc: 'ひし形は、4つの辺がすべて等しい。$△BAC$ の2つの辺も等しい', tri: 'BAC', lines: [seg2('AB', 'B', 'A', { tick: 1 }), seg2('BC', 'B', 'C', { tick: 1 })], quiz: choose('$△BAC$ は、どんな三角形？', '$BA=BC$ の二等辺三角形', [['正三角形', '$AC$ の長さも、辺と同じと言えるかな？ $∠B$ の大きさを見よう'], ['直角三角形', 'ひし形の角は、直角とはかぎらないよ']].filter((x) => !(num(p.q) === 60 && x[0] === '正三角形') && !(num(p.q) === 90 && x[0] === '直角三角形')) as [string, string][]), why: why('なぜ、辺が等しいと言えるの？', '**4つの辺がすべて等しい四角形** が、ひし形（定義）。', [{ lines: [eq('AB=BC', 'CD=DA', '=')], note: 'となり合う辺も等しい。ここが、ふつうの平行四辺形とちがう' }], '辺が2つ等しい三角形を見つけたら、「底角が等しい」が使える。') });
      c.bases('BAC', 'BAC', { eqs: 'BA=BC', lines: [seg2('AB', 'B', 'A', { tick: 1 }), seg2('BC', 'B', 'C', { tick: 1 })] });
    } else if (p.k === 'rd') {
      c.set('AOB', Q(90), 'd');
      c.look(eq('∠AOB', '#d{90°}'), { label: '対角線は垂直', goal: 'ひし形の対角線の性質を使う', desc: 'ひし形の対角線は、**垂直に交わる**。点 $O$ のまわりの角は、どれも $90°$', quiz: choose('ひし形の対角線について、いつも言えるのは？', '垂直に交わる', [['長さが等しい', '長さが等しいのは、長方形のほう。ひし形は、細長い形もあるよ'], ['長さが等しく、垂直に交わる', '両方が成り立つのは、正方形だよ']]), why: why('なぜ、ひし形の対角線は垂直なの？', '$△ABO$ と $△ADO$ が **合同** になるから。', [{ lines: [eq('AB', 'AD'), eq('BO', 'DO'), say('$AO$ は共通')], note: '3組の辺がそれぞれ等しい。$∠AOB=∠AOD$ で、たすと $180°$ だから $90°$ ずつ' }], '**長さが等しい** のは長方形。逆に覚えないように。') }, ['AOB']);
      c.minus('ABO', ['AOB', 'BAO'], { tri: 'ABO', pen: 'c', label: '三角形の残りの角', goal: '直角三角形 ABO の残りの角を出す', desc: '$△ABO$ の内角の和は $180°$。$90°$ と $∠BAO$ をひく' });
      c.drop('AOB');
      c.copy('OBC', 'ABO', { label: '対角線は角を2等分', goal: '∠B を、対角線が2等分していることを使う', desc: '$△ABO≡△CBO$ だから、$BD$ で折ると **ぴったり重なる**。対応する角は等しい', tri: 'CBO', quiz: choose('$∠x$ と等しい角は、どれ？', '$∠ABO$', [['$∠BAO$', '$BD$ で折り返したとき、$∠x$ に重なるのは、どの角かな？'], ['$∠AOB$', '$∠AOB$ は $90°$。$∠x$ とは、位置も大きさもちがうよ']]), why: why('なぜ、対角線が角を2等分するの？', '$△ABO$ と $△CBO$ で、**3組の辺がそれぞれ等しい** から、合同。', [{ lines: [eq('AB', 'CB'), eq('AO', 'CO'), say('$BO$ は共通')], note: 'ひし形の辺・対角線のまん中・共通な辺' }], 'ふつうの平行四辺形では、対角線は角を2等分しない。ひし形（と正方形）だけ。') }, { fold: [P.B, P.D] });
    } else if (p.k === 're' || p.k === 'ro') {
      const [T, l1, l2] = p.k === 're' ? ['OBC', 'BO', 'CO'] : ['OAB', 'AO', 'BO'];
      c.look(say(`$${T[0]}${T[1]}=${T[0]}${T[2]}$ だから、$△${T}$ は **二等辺三角形**`), { label: '二等辺三角形を見つける', goal: '長方形の対角線の性質を使う', desc: '長方形の対角線は **長さが等しく**、まん中で交わる。だから、$OA=OB=OC=OD$', tri: T, lines: [seg2(l1, l1[0], 'O', { tick: 1 }), seg2(l2, l2[0], 'O', { tick: 1 })], quiz: choose('長方形の対角線について、いつも言えるのは？', '長さが等しく、それぞれの中点で交わる', [['垂直に交わる', '垂直に交わるのは、ひし形のほう。長方形は、たてと横の長さがちがうこともあるよ'], ['角を2等分する', '角を2等分するのは、ひし形の対角線だよ']]), why: why('なぜ、OA、OB、OC、OD は等しいの？', '対角線の長さが等しくて、どちらも **まん中** で分かれるから。', [{ lines: [eq('OA=OC', '[1/2]AC'), eq('OB=OD', '[1/2]BD'), eq('AC', 'BD')], note: '$AC=BD$ は、$△ABC≡△DCB$（2組の辺とその間の直角）から言える' }], 'ふつうの平行四辺形では、$OA=OC$ は言えても、$OA=OB$ は言えない。') });
      if (p.k === 're') {
        c.base('OBC', 'OBC', 'OCB', { eqs: 'OB=OC', lines: [seg2('BO', 'B', 'O', { tick: 1 }), seg2('CO', 'C', 'O', { tick: 1 })] });
        c.plus('AOB', 'OBC', 'OCB', { tri: 'OBC', label: '外角を使う', goal: '三角形 OBC の外角として、∠x を求める', desc: '$∠x$ は、$△OBC$ の **外角**。はなれている2つの内角の和になる', quiz: choose('$∠x$ を求める式は？', M(`${dg(p.q)}+${dg(p.q)}`), ngv(twice(p.q), [[`180°-${dg(p.q)}×2`, rest(p.q, p.q), 'それは、となりの $∠BOC$ の大きさだよ'], [`180°-${dg(p.q)}`, rest(p.q), '$∠x$ は、$△OBC$ のどの角とどの角の和になるかな？'], [dg(p.q), p.q, '底角1つ分だけだよ。外角は、はなれた **2つ** の内角の和']])), why: why('なぜ、2つの角の和になるの？', '$△OBC$ の内角の和も、一直線 $AC$ の角も $180°$。どちらも $∠BOC$ をひいた残りだから、等しい。', [{ lines: [eq('∠OBC+∠OCB+∠BOC', '180°'), eq('∠x+∠BOC', '180°')], note: '2つの式をくらべると、$∠x=∠OBC+∠OCB$' }], '$∠BOC$ を先に出して、$180°$ からひいてもよい。') });
      } else {
        c.bases('OAB', 'ABO', { eqs: 'OA=OB', lines: [seg2('AO', 'A', 'O', { tick: 1 }), seg2('BO', 'B', 'O', { tick: 1 })] });
        c.minus('OBC', ['ABO'], { from: { ex: '90°', v: Q(90) }, label: '直角からひく', goal: '長方形の角 90° から、∠ABO をひく', desc: '長方形の $∠B$ は $90°$。$∠ABO$ をのぞいた残りが $∠x$', why: why('なぜ、90° からひくの？', '長方形の4つの角は、ぜんぶ $360°÷4=90°$ だから。', [{ lines: [eq('∠ABO+∠x', '90°')], note: '対角線 $BD$ が、$∠B$ を2つに分けている' }], '長方形の対角線は、角を **2等分するとはかぎらない**。$45°$ と決めつけない。'), ng: [[`180°-${dg(c.q('ABO'))}`, rest(c.q('ABO')), '$∠B$ は、一直線ではなく、長方形の角だよ'], ['45°', Q(45), '長方形の対角線は、角を2等分するとはかぎらないよ']] });
      }
    } else {
      c.copy('BCE', 'BAE', { label: '合同な三角形で写す', goal: '△ABE と △CBE をくらべる', desc: '対角線 $BD$ で折ると、$△ABE$ は $△CBE$ に **ぴったり重なる**', tri: 'CBE', quiz: choose('$∠BAE$ と等しい角は、どれ？', '$∠BCE$', [['$∠DCE$', '$BD$ で折り返したとき、$∠BAE$ が重なる所をさがそう'], ['$∠DAE$', '$AE$ は、$∠A$ を2等分するとはかぎらないよ'].filter(() => num(p.q) !== 45) as [string, string]].filter((x) => x.length) as [string, string][]), why: why('なぜ、2つの三角形は合同なの？', '正方形の辺は等しく、対角線は角を2等分するから。', [{ lines: [eq('AB', 'CB'), eq('∠ABE=∠CBE', '45°'), say('$BE$ は共通')], note: '2組の辺とその間の角がそれぞれ等しい' }], '正方形はひし形でもあるので、対角線が角を2等分する。') }, { fold: [P.B, P.D] });
      c.set('EBC', Q(45), 'd');
      c.drop('BAE');
      c.look(eq('#d{∠EBC}', '90°÷2=#d{45°}'), { label: '45° の角を見つける', goal: '正方形の対角線がつくる角を出す', desc: '正方形の対角線は、$90°$ の角を **2等分** する', quiz: choose('$∠EBC$ の大きさは？', '$45°$', [['$90°$', '$BD$ で、2つに分かれているよ'], ['$60°$', '正三角形の角ではないよ。$90°$ を2等分しよう']]) }, ['EBC']);
      c.plus('CED', 'EBC', 'BCE', { tri: 'EBC', label: '外角を使う', goal: '三角形 EBC の外角として、∠x を求める', desc: '$∠x$ は、$△EBC$ の **外角**。はなれている2つの内角の和になる', quiz: choose('$∠x$ を求める式は？', M(`45°+${dg(p.q)}`), ngv(qadd(Q(45), p.q), [[`180°-(45°+${dg(p.q)})`, rest(Q(45), p.q), 'それは、となりの $∠BEC$ の大きさだよ'], [`90°-${dg(p.q)}`, qsub(Q(90), p.q), 'それは $∠DCE$ の大きさ。$∠x$ は、点 $E$ のところの角だよ'], [`90°+${dg(p.q)}`, qadd(Q(90), p.q), '点 $B$ のところの角は、対角線で半分になっているよ']])), why: why('なぜ、外角を使うの？', '$∠x$ と $∠BEC$ は、一直線 $BD$ の上でとなり合う。$△EBC$ の **外角** になっている。', [{ lines: [eq('∠x', '∠EBC+∠BCE')], note: 'はなれている2つの内角の和' }], '$∠DCE=90°-∠BCE$ を出して、$△CDE$ の内角の和から求めても、同じになる。') });
    }
    const v = c.q(ST[p.k].x);
    const chk: Record<Sk, () => string> = {
      rh: () => `$∠BAD$ は $∠BAC$ の2つ分で ${M(dg(twice(v)))}。となりの $∠B$ とたすと $${dg(twice(v))}+${dg(p.q)}=180°$ になり、合っている。`,
      rd: () => `$∠A=${dg(p.q)}×2=${dg(twice(p.q))}$、$∠B=${dg(v)}×2=${dg(twice(v))}$。となり合う角の和は $180°$ になっている。`,
      re: () => `$∠OAB=90°-${dg(p.q)}=${dg(qsub(Q(90), p.q))}$、$∠OBA$ も同じ。$△OAB$ の内角をたすと $${dg(qsub(Q(90), p.q))}×2+${dg(v)}=180°$ になる。`,
      ro: () => `$∠BOC=180°-${dg(p.q)}=${dg(rest(p.q))}$。$△OBC$ の内角をたすと $${dg(rest(p.q))}+${dg(v)}+${dg(v)}=180°$ になる。`,
      sq: () => `$∠DCE=90°-${dg(p.q)}=${dg(qsub(Q(90), p.q))}$、$∠CDE=45°$。$△CDE$ の内角をたすと $${dg(qsub(Q(90), p.q))}+45°+${dg(v)}=180°$ になる。`,
    };
    return b.done({ answer: `$∠x=${dg(v)}$`, check: chk[p.k](), doneGoal: GOT });
  },
  make(t) {
    const k = t.pick(['rh', 'rd', 're', 'ro', 'sq'] as const);
    const q = until(() => {
      const n = k === 'rh' ? evenAng(t, 50, 130) : k === 'ro' ? evenAng(t, 50, 130) : k === 'sq' ? niceAng(t, 18, 65) : niceAng(t, 24, 64);
      return n !== 90 && n !== 45 && !(k === 'rh' && n === 60) && n;
    });
    return vals('spa', [q], [k]);
  },
};

/* ================= 長方形の対角線の長さ・ひし形の面積 ================= */

interface SplP {
  d: Rat;
  a: Rat;
  k: 'ob' | 'per';
}
const splGeo = (p: SplP): Pg => {
  /* AB : AC から、たてと横を決める。細長すぎるときは、見やすい形にとどめる */
  const r = Math.min(0.86, Math.max(0.36, num(p.a) / num(p.d)));
  return pgram(90, r, Math.sqrt(1 - r * r), { x0: 44, y0: 30, x1: 299, y1: 180 });
};
function splFig(p: SplP, v: { AC?: string; AO?: string; OB?: [string, Pen]; AB?: string }, o: { s?: Record<string, Partial<LineSpec>>; back?: El[] } = {}, prev?: Scene | null): Scene {
  const g = splGeo(p),
    els: El[] = [];
  if (v.AC) els.push(topTxt('tAC', 171, 232, `AC=${v.AC}`, 'a'));
  if (v.AO) els.push(lenTxt('tAO', g.A, g.O, v.AO, (g.A[1] - g.O[1]) / 2 < 26 ? g.D : g.B, 'a', 15));
  if (v.OB) els.push(lenTxt('tOB', g.B, g.O, v.OB[0], flat(g) ? g.C : g.A, v.OB[1], 15));
  if (v.AB) els.push(lenTxt('tAB', g.A, g.B, v.AB, g.O, 'c', 22));
  return pgFig(g, { h: 232, o: true, s: { AO: v.AC ? { pen: 'a', w: 3.4 } : {}, CO: v.AC ? { pen: 'a', w: 3.4 } : {}, BO: {}, DO: {}, ...o.s }, back: o.back, els, alt: `長方形 ABCD と、点 O で交わる2本の対角線${v.AC ? `。AC が ${tx(p.d)} cm` : ''}${v.AB ? `、AB が ${tx(p.a)} cm` : ''}` }, prev);
}
export const spl: Sub<SplP> = {
  kind: {
    k: 'spl',
    name: '長方形の対角線',
    group: G_SPEC,
    sub: '対角線の長さは等しい',
    form: '長方形 ABCD の対角線の交点を O とする。\nAC＝{0} cm、AB＝{1} cm のとき、{a} は？',
    f: [numField('AC'), numField('AB')],
    o: [{ name: '求めるもの', items: [{ v: 'ob', t: 'OB の長さ' }, { v: 'per', t: '△OAB のまわりの長さ' }] }],
    ex: [vals('spl', [10, 6], ['ob']), vals('spl', [12, 7], ['per']), vals('spl', [13, 5], ['ob'])],
  },
  read(v) {
    const d = rLen(v, 0, 'AC'),
      a = rLen(v, 1, 'AB');
    if (num(a) >= num(d)) throw new UserError('AB は、AC より短くしてください（直角三角形 ABC では、斜辺 AC がいちばん長いため）');
    return { d, a, k: rOpt(v, 0, ['ob', 'per'] as const) };
  },
  fig: (p, blank) => splFig(p, { AC: blank ? CIRC[0] : cm(p.d), AB: blank ? CIRC[1] : cm(p.a) }),
  text: (p) => `長方形の対角線：AC＝${tx(p.d)}cm、AB＝${tx(p.a)}cm で ${p.k === 'ob' ? 'OB' : '△OAB のまわり'}`,
  ask: (p) => ({ text: `長方形 $ABCD$ の対角線の交点を $O$ とする。$AC=${cm(p.d)}$、$AB=${cm(p.a)}$ のとき、${p.k === 'ob' ? '$OB$ の長さ' : '$△OAB$ のまわりの長さ'}を求めよう。` }),
  start: (p) => `${p.k === 'ob' ? 'OB の長さ' : '△OAB のまわりの長さ'}を求める`,
  solve(p) {
    const b = steps(),
      h = half(p.d);
    const AC = cm(p.d),
      AB = cm(p.a);
    let last = splFig(p, { AC, AB });
    b.start(say(`$#a{AC=${AC}}$、$#c{AB=${AB}}$`), { label: '問題の図', goal: `${p.k === 'ob' ? 'OB の長さ' : '△OAB のまわりの長さ'}を求める`, desc: '長方形も、平行四辺形の仲間。平行四辺形の性質は、ぜんぶ使える', fig: last });
    last = splFig(p, { AC, AB }, { s: { AO: { pen: 'b', w: 4 }, CO: { pen: 'b', w: 4 }, BO: { pen: 'b', w: 4 }, DO: { pen: 'b', w: 4 } } }, last);
    b.add(eq('BD', `AC=#a{${AC}}`), { label: '対角線は等しい', goal: '長方形の対角線の性質を使う', desc: '長方形の **2本の対角線は、長さが等しい**', fig: last, quiz: choose('$BD$ の長さは？', M(AC), ngl(p.d, [[p.a, 'それは、辺 $AB$ の長さだよ'], [h, 'それは、対角線の半分。まず、$BD$ ぜんぶの長さを考えよう'], [qadd(p.d, p.a), 'たす必要はないよ。長方形の2本の対角線をくらべよう']])), why: why('なぜ、対角線の長さが等しいの？', '$△ABC$ と $△DCB$ が **合同** になるから。', [{ lines: [eq('AB', 'DC'), eq('∠ABC=∠DCB', '90°'), say('$BC$ は共通')], note: '2組の辺とその間の角がそれぞれ等しい。対応する辺で、$AC=DB$' }], 'ふつうの平行四辺形では、対角線の長さは等しいとはかぎらない。') });
    last = splFig(p, { AB, AO: p.k === 'per' ? cm(h) : undefined, OB: [cm(h), p.k === 'ob' ? 'e' : 'b'] }, { s: { AO: { pen: 'a', w: 3.4, tick: 1 }, BO: { pen: p.k === 'ob' ? 'e' : 'b', w: 4, tick: 1 }, CO: { tick: 1 }, DO: { tick: 1 } } }, last);
    b.add(eq('OB', `BD÷2=${tx(p.d)}÷2=#e{${cm(h)}}`), { label: 'O はまん中の点', goal: '対角線がまん中で交わることを使う', desc: `対角線は、それぞれの **中点** で交わる。${p.k === 'per' ? '$OA$ も $OB$ も、同じ長さ' : '$OB$ は $BD$ の半分'}`, fig: last, quiz: choose('$OB$ の長さは？', M(cm(h)), ngl(h, [[p.d, 'それは $BD$ ぜんぶの長さ。$O$ は、まん中の点だよ'], [half(p.a), '$AB$ の半分は、対角線とは関係がないよ'], [p.a, '$OB$ と $AB$ が等しくなるのは、$△OAB$ が正三角形のときだけだよ']])), why: whyDia(66) });
    if (p.k === 'ob') return b.done({ answer: `$OB=${cm(h)}$`, check: `$OA$、$OB$、$OC$、$OD$ は、どれも ${M(cm(h))}。点 $O$ を中心に半径 ${M(cm(h))} の円をかくと、4つの頂点をぜんぶ通る。$AB$ の長さは、使わなくてよかった。`, doneGoal: '長さが分かった' });
    const v = qadd(p.d, p.a),
      g = splGeo(p);
    b.group({ label: '3つの辺をたす', goal: '△OAB のまわりの長さを出す', desc: '$△OAB$ は、$OA=OB$ の二等辺三角形。3つの辺をたす', quiz: choose('$△OAB$ のまわりの長さを求める式は？', `$${tx(h)}+${tx(h)}+${tx(p.a)}$`, ngv(v, [[`${tx(p.d)}+${tx(p.d)}+${tx(p.a)}`, qadd(twice(p.d), p.a), '三角形の辺は $OA$ と $OB$。対角線の **半分** だよ'], [`${tx(h)}+${tx(p.a)}`, qadd(h, p.a), '辺は3つ。$OA$ と $OB$ の両方をたそう']])) });
    b.step(eq('OA+OB+AB', `#a{${tx(h)}}+#b{${tx(h)}}+#c{${tx(p.a)}}`), { label: '式にする', desc: '三角形のまわりの長さは、3つの辺の和', fig: splFig(p, { AB, AO: cm(h), OB: [cm(h), 'b'] }, { back: [poly('tri', [g.O, g.A, g.B], { pen: 'b', fill: 0.16, line: false })] }, last) });
    b.step(eq('OA+OB+AB', `#e{${cm(v)}}`), { label: '計算する', desc: M(`${tx(h)}+${tx(h)}+${tx(p.a)}=${tx(v)}`) });
    return b.done({ answer: `$△OAB$ のまわりの長さは ${M(cm(v))}`, check: `$OA+OB$ は、対角線1本分の ${M(AC)}。それに $AB$ をたすと $${tx(p.d)}+${tx(p.a)}=${tx(v)}$ で、合っている。`, doneGoal: 'まわりの長さが分かった' });
  },
  make: (t) =>
    until(() => {
      const d = t.ri(4, 10) * 2,
        a = t.ri(3, d - 2);
      return a > d * 0.4 && a !== d / 2 && a < d * 0.85 && vals('spl', [d, a], [t.pick(['ob', 'per'])]);
    }),
};

interface RhaP {
  p: Rat;
  q: Rat;
}
function rhaFig(p: RhaP, stage: number, prev?: Scene | null, blank?: boolean): Scene {
  const r = Math.min(2.4, Math.max(0.5, num(p.q) / num(p.p)));
  const [B, D, A, C] = fitTo([[-r, 0] as P2, [r, 0] as P2, [0, 1] as P2, [0, -1] as P2] as const, { x0: 42, y0: 30, x1: 301, y1: 184 });
  const O = mid(A, C);
  const box: P2[] = [[B[0], A[1]], [D[0], A[1]], [D[0], C[1]], [B[0], C[1]]];
  return angleScene(
    {
      h: 236,
      back: [
        ...(stage >= 2 ? [poly('box', box, { pen: 'g', fill: 0.05, dash: true })] : []),
        ...(stage >= 1 ? [poly('t1', [A, B, D], { pen: 'b', fill: 0.2, line: false }), poly('t2', [C, B, D], { pen: 'd', fill: 0.16, line: false })] : []),
      ],
      lines: [{ id: 'ab', a: A, b: B, tick: 1 }, { id: 'bc', a: B, b: C, tick: 1 }, { id: 'cd', a: C, b: D, tick: 1 }, { id: 'da', a: D, b: A, tick: 1 }, { id: 'ac', a: A, b: C, pen: 'a', w: 3.4 }, { id: 'bd', a: B, b: D, pen: 'c', w: 3.4 }],
      angs: [{ id: 'o', w: wedge(D, O, A), right: true, pen: 'g' }],
      names: [...nameAll({ A, B, C, D }, O), { p: O, v: 'O' }],
      els: [topTxt('tp', 100, 236, `AC=${blank ? CIRC[0] : cm(p.p)}`, 'a'), topTxt('tq', 243, 236, `BD=${blank ? CIRC[1] : cm(p.q)}`, 'c'), ...(stage >= 1 ? [lenTxt('oa', A, O, cm(half(p.p)), D, 'a', 12)] : [])],
      alt: `ひし形 ABCD。対角線 AC が ${tx(p.p)} cm、BD が ${tx(p.q)} cm`,
    },
    prev,
  );
}
export const rha: Sub<RhaP> = {
  kind: {
    k: 'rha',
    name: 'ひし形の面積',
    group: G_SPEC,
    sub: '垂直に交わる対角線から',
    form: 'ひし形 ABCD の対角線が\nAC＝{0} cm、BD＝{1} cm のとき、面積は？',
    f: [numField('AC'), numField('BD')],
    ex: [vals('rha', [6, 8]), vals('rha', [8, 14]), vals('rha', [5, 12])],
  },
  read: (v) => ({ p: rLen(v, 0, 'AC'), q: rLen(v, 1, 'BD') }),
  fig: (p, blank) => rhaFig(p, 0, null, blank),
  text: (p) => `ひし形の面積：対角線が ${tx(p.p)}cm と ${tx(p.q)}cm`,
  ask: (p) => ({ text: `ひし形 $ABCD$ の対角線が、$AC=${cm(p.p)}$、$BD=${cm(p.q)}$ のとき、面積を求めよう。` }),
  start: () => 'ひし形の面積を求める',
  solve(p) {
    const b = steps(),
      h = half(p.p),
      one = half(qmul(p.q, h)),
      v = twice(one),
      full = qmul(p.p, p.q);
    let last = rhaFig(p, 0);
    b.start(say(`$#a{AC=${cm(p.p)}}$、$#c{BD=${cm(p.q)}}$`), { label: '問題の図', goal: 'ひし形の面積を求める', desc: 'ひし形の対角線は、**垂直** に、**まん中** で交わる', fig: last });
    last = rhaFig(p, 1, last);
    b.add(say('ひし形 ＝ $△ABD$ ＋ $△CBD$'), { label: '2つの三角形に分ける', goal: '面積が求められる形に分ける', desc: `$BD$ を **底辺** にすると、高さは $OA$ と $OC$。どちらも $AC$ の半分で ${M(cm(h))}`, fig: last, quiz: choose('$△ABD$ の底辺を $BD$ にすると、高さは？', `$OA=${cm(h)}$`, ngl(h, [[p.p, 'それは $AC$ ぜんぶの長さ。$△ABD$ の高さは、$BD$ から $A$ までだよ'], [half(p.q), 'それは $BD$ の半分。高さは、底辺に垂直な長さだよ']])), why: why('なぜ、OA が高さになるの？', 'ひし形の対角線は **垂直** に交わる。だから、$OA$ は底辺 $BD$ に垂直。', [{ fig: rhaFig(p, 1), note: '高さは、底辺に垂直にはかった長さ' }], 'ふつうの平行四辺形では、対角線が垂直ではないので、$OA$ は高さにならない。') });
    b.group({ label: '面積を計算する', goal: '三角形の面積を2つ分たす', desc: '2つの三角形は合同。1つ分を求めて、2倍する', quiz: choose('ひし形の面積を求める式は？', `$${tx(p.q)}×${tx(h)}÷2×2$`, ngv(v, [[`${tx(p.p)}×${tx(p.q)}`, full, 'それは、外がわの長方形の面積だよ。ひし形は、その半分'], [`${tx(p.q)}×${tx(h)}÷2`, one, 'それは、三角形1つ分だよ'], [`(${tx(p.p)}+${tx(p.q)})×2`, twice(qadd(p.p, p.q)), 'たすのは、まわりの長さを求めるときだよ']])) });
    b.step(eq('"面積"', `#c{${tx(p.q)}}×${tx(h)}÷2×2`), { label: '式にする', desc: '底辺×高さ÷2 が、2つ分' });
    b.step(eq('"面積"', `${tx(one)}×2`), { label: '1つ分を計算', desc: M(`${tx(p.q)}×${tx(h)}÷2=${tx(one)}`) });
    b.step(eq('"面積"', `#e{${cm2(v)}}`), { label: '2倍する', desc: M(`${tx(one)}×2=${tx(v)}`) });
    b.add(eq('"面積"', `#a{${tx(p.p)}}×#c{${tx(p.q)}}÷2=#e{${cm2(v)}}`), { label: '公式で言いかえる', goal: '外がわの長方形とくらべる', desc: 'ひし形を長方形でかこむと、ちょうど **半分**。だから、対角線×対角線÷2', fig: rhaFig(p, 2, last), why: why('なぜ、「対角線×対角線÷2」なの？', '対角線で分けると、長方形の中に、**合同な直角三角形が8つ**。ひし形は、そのうちの4つ。', [{ fig: rhaFig(p, 2), note: '8つのうち4つだから、長方形の半分' }], '「÷2」をわすれると、長方形の面積になってしまう。') });
    return b.done({ answer: `面積は ${M(cm2(v))}`, check: `直角三角形 $OAB$ の面積は、$${tx(h)}×${tx(half(p.q))}÷2=${tx(qdiv(v, Q(4)))}$。それが4つで $${tx(v)}$ となり、合っている。`, doneGoal: '面積が分かった' });
  },
  make: (t) => until(() => { const p = t.ri(2, 8) * 2, q = t.ri(3, 9) * 2; return p !== q && q < 2.4 * p && p < 2 * q && vals('rha', [p, q]); }),
};

/* ================= 直角三角形の斜辺の中点 ================= */

interface MidP {
  s: Rat;
  b: Rat;
  k: 'am' | 'amc' | 'cam';
}
function midPts(b: number): Record<'A' | 'B' | 'C' | 'D' | 'M', P2> {
  const R = 1,
    M0: P2 = [0, 0];
  /* BC を直径にする円の上に A をとると、∠A は直角になる。∠AMC は、二等辺三角形 MAB の外角なので、∠B の2倍 */
  const B0: P2 = [-R, 0],
    C0: P2 = [R, 0],
    A0 = polar(M0, R, 2 * b),
    D0: P2 = [-A0[0], -A0[1]];
  /* どの手でも、三角形を同じ場所に置く（下に、回した写しが入る） */
  const f = fitTo([B0, C0, [0, 0.98] as P2, [0, -0.98] as P2, A0, D0, M0] as const, { x0: 50, y0: 24, x1: 293, y1: 214 });
  return { A: f[4], B: f[0], C: f[1], D: f[5], M: f[6] };
}
const midNames: Record<string, string> = { ABM: '∠B', MCA: '∠C' };
const MKEY = { am: 'BAC', amc: 'AMC', cam: 'CAM' } as const;
const MTX = { am: 'AM の長さ', amc: '∠AMC の大きさ', cam: '∠CAM の大きさ' } as const;
function midGeo(p: MidP): Geo {
  const P = midPts(num(p.b));
  return { h: 236, P: { A: P.A, B: P.B, C: P.C, M: P.M }, lines: [{ id: 'AB', a: P.A, b: P.B }, { id: 'AC', a: P.A, b: P.C }, { id: 'BM', a: P.B, b: P.M, tick: 1 }, { id: 'MC', a: P.M, b: P.C, tick: 1 }, { id: 'AM', a: P.A, b: P.M }], names: [...nameAll({ A: P.A, B: P.B, C: P.C }, [P.M[0], P.M[1] + 30]), { p: P.M, v: 'M', from: P.A }], alt: '角 A が直角の直角三角形 ABC。斜辺 BC の中点が M で、A と M を結んである' };
}
/** △ABC を M のまわりに半回転させて、長方形 ABDC にする図 */
export function midTurn(b: number, t: number, done: boolean): Scene {
  const P = midPts(b),
    r = (q: P2): P2 => rot(q, 180 * t, P.M);
  const [A2, B2, C2] = [P.A, P.B, P.C].map(r);
  return angleScene({
    h: 236,
    back: [poly('face', [P.A, P.B, P.C], { pen: 'a', fill: 0.14, line: false }), poly('copy', [A2, B2, C2], { pen: 'b', fill: 0.18 })],
    lines: [{ id: 'AB', a: P.A, b: P.B }, { id: 'AC', a: P.A, b: P.C }, { id: 'BC', a: P.B, b: P.C, ...(done ? { pen: 'd' as Pen, w: 4 } : {}) }, { id: 'AM', a: P.A, b: P.M, ...(done ? { pen: 'd' as Pen, w: 4 } : {}) }, ...(t > 0 ? [{ id: 'DM', a: P.M, b: A2, ...(done ? { pen: 'd' as Pen, w: 4 } : {}) } as LineSpec] : [])],
    angs: [{ id: 'ra', w: wedge(P.B, P.A, P.C), right: true, pen: 'g' }, ...(t > 0 ? [{ id: 'rd', w: turnW(wedge(P.B, P.A, P.C), 180 * t, P.M), right: true, pen: 'g' } as AngSpec] : [])],
    names: [...nameAll({ A: P.A, B: P.B, C: P.C }, P.M), { p: P.M, v: 'M' }, ...(t === 1 ? [{ p: A2, v: 'D', from: P.M }] : [])],
    alt: t === 1 ? '直角三角形 ABC を、M のまわりに半回転させて合わせると、長方形 ABDC ができる図' : `直角三角形 ABC の写しを、M のまわりに ${Math.round(180 * t)} 度回した図`,
  });
}
export const midq: Sub<MidP> = {
  kind: {
    k: 'mid',
    name: '斜辺の中点',
    group: G_SPEC,
    sub: '直角三角形を長方形にして考える',
    form: '∠A＝90° の直角三角形 ABC で、BC の中点を M。\nBC＝{0} cm、∠B＝{1}° のとき、\n{a} は？',
    f: [numField('BC'), numField('∠B')],
    o: [{ name: '求めるもの', items: (['am', 'amc', 'cam'] as const).map((k) => ({ v: k, t: MTX[k] })) }],
    ex: [vals('mid', [10, 35], ['am']), vals('mid', [12, 40], ['amc']), vals('mid', [8, 58], ['cam'])],
  },
  read: (v) => ({ s: rLen(v, 0, 'BC'), b: rAng(v, 1, '∠B', 20, 70), k: rOpt(v, 0, ['am', 'amc', 'cam'] as const) }),
  fig(p, blank) {
    const geo = midGeo(p),
      c = new Chase(steps(), geo, MKEY[p.k], midNames);
    c.set('ABM', p.b, 'a', blank ? CIRC[1] : undefined);
    const s = c.spec();
    s.angs = [...s.angs!.filter((a) => !(p.k === 'am' && a.id === c.xId)), { id: 'ra', w: wedge(geo.P.B, geo.P.A, geo.P.C), right: true, pen: 'g' as Pen }];
    /* ∠B が小さいと、角の文字が BC の下に出るので、寸法の線をはなす */
    s.els = [dim('tBC', geo.P.B, geo.P.C, blank ? CIRC[0] : cm(p.s), { off: num(p.b) < 45 ? -42 : -26, pen: 'c', size: 15 }), ...(p.k === 'am' ? [lenTxt('tAM', geo.P.A, geo.P.M, 'x', geo.P.B, 'e', 12)] : [])];
    return angleScene(s);
  },
  text: (p) => `直角三角形の斜辺の中点：BC＝${tx(p.s)}cm、∠B＝${tx(p.b)}° で ${{ am: 'AM', amc: '∠AMC', cam: '∠CAM' }[p.k]}`,
  ask: (p) => ({ text: `$∠A=90°$ の直角三角形 $ABC$ で、斜辺 $BC$ の中点を $M$ とする。$BC=${cm(p.s)}$、$∠B=${dg(p.b)}$ のとき、$${{ am: 'AM', amc: '∠x=∠AMC', cam: '∠x=∠CAM' }[p.k]}$ の${p.k === 'am' ? '長さ' : '大きさ'}を求めよう。` }),
  start: (p) => `${MTX[p.k]}を求める`,
  solve(p) {
    const b = steps(),
      geo = midGeo(p),
      P = geo.P,
      h = half(p.s),
      bq = num(p.b);
    b.start(eq(p.k === 'am' ? '#e{AM}' : '#e{∠x}', '"？"'), { label: '問題の図', goal: `${MTX[p.k]}を求める`, desc: '点 $M$ は、斜辺 $BC$ のまん中。$BM=MC$ になっている', fig: midq.fig(p) });
    const full = midTurn(bq, 1, false);
    b.add(say('四角形 $ABDC$ は **長方形**'), {
      label: '長方形をつくる',
      goal: '直角三角形を、長方形の半分とみる',
      desc: '$△ABC$ を、$M$ のまわりに **半回転** させて合わせる。$A$ が動いた先を $D$ とする',
      fig: full,
      tween: (t) => midTurn(bq, t, false),
      ms: 2400,
      quiz: choose('$△ABC$ を、$M$ のまわりに半回転させて合わせると、どんな四角形になる？', '長方形', [['ひし形', '4つの辺が、みんな同じ長さになるとはかぎらないよ。$∠A$ の大きさに注目しよう'], ['台形', '1組だけが平行かな？ 対角線は、点 $M$ でどのように交わっている？']]),
      why: why('なぜ、長方形になるの？', '$M$ は $BC$ のまん中で、$AD$ のまん中でもある。**対角線がまん中で交わる** から、平行四辺形。', [{ play: [midTurn(bq, 0, false), midTurn(bq, 0.5, false), full], note: 'さらに $∠A=90°$ なので、長方形になる' }], '$∠A$ が直角でない三角形で同じことをすると、長方形ではなく、ふつうの平行四辺形になる。'),
    });
    b.add([eq('AD', 'BC'), eq('AM', 'BM=CM')], {
      label: '対角線をくらべる',
      goal: '長方形の対角線の性質を使う',
      desc: '長方形の対角線は **長さが等しく、まん中で交わる**。だから、$M$ から3つの頂点までは、同じ長さ',
      fig: midTurn(bq, 1, true),
      quiz: choose('長方形 $ABDC$ の対角線から、言えるのは？', '$AM=BM=CM$', [['$AM⊥BC$', '対角線が垂直に交わるのは、ひし形のとき。長方形では、そうとはかぎらないよ'], ['$AM=AB$', '$AM$ は対角線の半分。辺と同じ長さとはかぎらないよ']]),
      why: why('なぜ、AM は BC の半分なの？', '長方形の2本の対角線は、長さが等しい。その **半分どうし** も等しい。', [{ lines: [eq('AM', 'AD÷2'), eq('BM', 'BC÷2'), eq('AD', 'BC')], note: '$M$ を中心に、$A$、$B$、$C$ を通る円がかける' }], 'この性質は、**直角三角形だけ**。ほかの三角形では、$AM$ と $BM$ は等しくならない。'),
    });
    if (p.k === 'am') {
      b.add(eq('#e{AM}', `BC÷2=${tx(p.s)}÷2=#e{${cm(h)}}`), { label: '長さを計算する', goal: 'BC の半分を求める', desc: '$AM=BM$ で、$BM$ は $BC$ の半分', fig: (() => { const g = midGeo(p); /* 長さの文字は、三角形のせまいほうに置く。∠B が 45° に近いほど、M の近くへ */ const near = 0.64 - (0.18 * (Math.min(bq, 90 - bq) - 25)) / 20; return angleScene({ h: g.h, lines: g.lines.map((l) => (['AM', 'BM', 'MC'].includes(l.id) ? { ...l, tick: 1, pen: l.id === 'AM' ? 'e' : 'c', w: 4 } : l)), names: g.names, angs: [{ id: 'ra', w: wedge(P.B, P.A, P.C), right: true, pen: 'g' }], els: [circ('o', P.M, P.C[0] - P.M[0], { dash: true, pen: 'g', w: 1.6 }), lenTxt('tAM', lerpP(P.M, P.A, near - 0.1), lerpP(P.M, P.A, near + 0.1), cm(h), bq < 45 ? P.B : P.C, 'e', 24)], alt: `直角三角形 ABC。M から A、B、C までの長さが、どれも ${tx(h)} cm` }); })(), quiz: choose('$AM$ の長さは？', M(cm(h)), ngl(h, [[p.s, 'それは、斜辺 $BC$ ぜんぶの長さだよ'], [twice(p.s), '$AM$ は、$BC$ より短いはずだよ'], [qdiv(p.s, Q(3)), '3等分ではなく、まん中の点だよ']])) });
      return b.done({ answer: `$AM=${cm(h)}$`, check: `$M$ を中心に、半径 ${M(cm(h))} の円をかくと、$A$、$B$、$C$ をぜんぶ通る。$∠B$ の大きさは、使わなくてよかった。`, doneGoal: '長さが分かった' });
    }
    /* ∠A＝90° の印は、角を求める手でも残す（∠x を 90° からひくときに、図で見える） */
    const w = wedge(P.B, P.A, P.C),
      ra: El = { k: 'ang', id: 'ra', c: w.o, a0: w.a0, a1: w.a1, right: true, r: 11, pen: 'g' };
    const c = new Chase(b, { ...geo, back: [ra] }, MKEY[p.k], midNames);
    c.set('ABM', p.b, 'a');
    c.last = null;
    const L = (id: string, a: string, z: string): LineSpec => ({ id, a: P[a], b: P[z], pen: 'b', w: 4, tick: 1 });
    c.show();
    c.base('MAB', 'MAB', 'ABM', { eqs: 'MA=MB', lines: [L('AM', 'A', 'M'), L('BM', 'B', 'M')] });
    if (p.k === 'amc') c.plus('AMC', 'ABM', 'MAB', { tri: 'MAB', label: '外角を使う', goal: '三角形 MAB の外角として、∠x を求める', desc: '$∠x$ は、$△MAB$ の **外角**。はなれている2つの内角の和になる', quiz: choose('$∠x$ を求める式は？', M(`${dg(p.b)}+${dg(p.b)}`), ngv(twice(p.b), [[`180°-${dg(p.b)}×2`, rest(p.b, p.b), 'それは、となりの $∠AMB$ の大きさだよ'], [`90°-${dg(p.b)}`, qsub(Q(90), p.b), 'それは $∠C$ の大きさだよ'], [`180°-${dg(p.b)}`, rest(p.b), '$△MAB$ の、どの角とどの角の和になるかな？']])), why: why('なぜ、外角が使えるの？', '$B$、$M$、$C$ は一直線。$∠x$ は、$△MAB$ の $∠AMB$ のとなりの角だから。', [{ lines: [eq('∠x', '∠B+∠MAB')], note: 'はなれている2つの内角の和' }], '$∠AMB=180°-∠B×2$ を先に出して、$180°$ からひいてもよい。') });
    else c.minus('CAM', ['MAB'], { from: { ex: '90°', v: Q(90) }, label: '直角からひく', goal: '∠A の 90° から、∠MAB をひく', desc: '$∠A=90°$ を、$AM$ が2つに分けている', why: why('なぜ、90° からひくの？', '$∠BAC$ が直角で、$AM$ が **2つに分けている** から。', [{ lines: [eq('∠MAB+∠x', '90°')] }], '$AM$ は、$∠A$ を2等分するとはかぎらない。$45°$ と決めつけない。'), ng: [['45°', Q(45), '$AM$ は、$∠A$ を2等分するとはかぎらないよ'], [`180°-${dg(p.b)}`, rest(p.b), '$∠A$ は、直角だよ']] });
    const v = c.q(MKEY[p.k]);
    return b.done({ answer: `$∠x=${dg(v)}$`, check: p.k === 'amc' ? `$∠C=90°-${dg(p.b)}=${dg(qsub(Q(90), p.b))}$。$△MAC$ も二等辺三角形なので、$${dg(qsub(Q(90), p.b))}×2+${dg(v)}=180°$ となり、合っている。$BC$ の長さは、使わなくてよかった。` : `$∠C=90°-${dg(p.b)}=${dg(v)}$。$MA=MC$ の二等辺三角形だから、$∠CAM$ と $∠C$ は等しいはず。合っている。`, doneGoal: GOT });
  },
  make: (t) => until(() => { const b = niceAng(t, 25, 65); return b !== 45 && vals('mid', [t.ri(3, 10) * 2, b], [t.pick(['am', 'amc', 'cam'])]); }),
};
