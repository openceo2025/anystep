/* ワークによく出る、2つの型。
 *   angr・angx  となり合う角の関係（比・何倍・何度大きい）から、4つの角を求める
 *   ins         平行四辺形の中の点 P：向かい合う2つの三角形の面積の和は、いつも全体の半分 */
import { Q, qadd, qdiv, qmul, qsub } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { wedge, type AngSpec, type LineSpec } from '../../figure/anglefig.ts';
import type { Scene } from '../../figure/scene.ts';
import { eq, say } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import type { Pen } from '../../math/m.ts';
import { af, type Af, type AfOpt, type Pts } from './area.ts';
import { CIRC, G_ANG, G_AREA, M, cm2, dg, half, lerpP, mx, ngd, ngv, num, numField, pgAt, pgFig, pgram, rLen, tx, type P2, type Rat, type Sub } from './base.ts';
import { choose, steps, why } from './kitx.ts';
import { whyAdj, whyOpp } from './whys.ts';

/* ================= となり合う角の関係 ================= */

type Rel = 'r' | 'x' | 'p';
interface RelP {
  k: Rel;
  /** 比 m：n、または（何倍・何度の）m */
  m: Rat;
  n: Rat;
  A: Rat;
  B: Rat;
}
function relFig(p: RelP, o: { A?: string; B?: string; C?: string; D?: string } = {}, prev?: Scene | null): Scene {
  const g = pgram(num(p.B), 3, 4.4);
  const a = (id: 'A' | 'B' | 'C' | 'D', x: P2, y: P2): AngSpec[] => {
    const pen: Pen = id === 'A' || id === 'C' ? 'a' : 'c';
    return id === 'A' || id === 'B' || o[id] ? [{ id, w: wedge(x, g[id], y), pen, ...(o[id] ? { v: o[id] } : {}) }] : [];
  };
  const said = (['A', 'B', 'C', 'D'] as const).filter((k) => /^[0-9.]+°$/.test(o[k] ?? '')).map((k) => `角 ${k} が ${o[k]!.replace('°', ' 度')}`);
  return pgFig(g, { angs: [...a('A', g.B, g.D), ...a('B', g.A, g.C), ...a('C', g.B, g.D), ...a('D', g.C, g.A)], alt: `平行四辺形 ABCD。となり合う角 A と角 B に、色がついている${said.length ? `。${said.join('、')}` : ''}` }, prev);
}
const relTxt = (p: RelP): string => (p.k === 'r' ? `$∠A:∠B=${mx(p.m)}:${mx(p.n)}$` : p.k === 'x' ? `$∠A$ は、$∠B$ の $${mx(p.m)}$ 倍の大きさ` : `$∠A$ は、$∠B$ より $${dg(p.m)}$ 大きい`);

function solveRel(p: RelP): KitSolution {
  const b = steps(),
    bq = num(p.B);
  let last = relFig(p);
  b.start(p.k === 'r' ? say(`$#a{∠A}:#c{∠B}=${mx(p.m)}:${mx(p.n)}$`) : say(relTxt(p)), { label: '問題を読む', goal: '4つの角の大きさを求める', desc: '分かっているのは、となり合う2つの角の **関係** だけ。角の大きさは、まだ1つも分からない', fig: last });
  b.add(eq('#a{∠A}+#c{∠B}', '180°'), {
    label: 'となり合う角の和',
    goal: '2つの角を、たすと何度かを考える',
    desc: '$∠A$ と $∠B$ は、辺 $AB$ の両はしにある **となり合う角**。たすと $180°$',
    fig: last,
    quiz: choose('$∠A$ と $∠B$ の間には、どんな関係がある？', 'たすと $180°$', [
      ['等しい', '等しいのは、向かい合う角だよ。$∠A$ と $∠B$ は、となり合っているね'],
      ['たすと $360°$', '$360°$ は、4つの角全部の和だよ'],
      ['たすと $90°$', '$90°$ と決まるのは、特別な形のときだけだよ'],
    ]),
    why: whyAdj('∠A', '∠B', '∠A'),
  });
  if (p.k === 'r') {
    const sum = qadd(p.m, p.n),
      fr = `[${mx(p.m)}/${mx(sum)}]`;
    b.group({
      label: '比で分ける',
      goal: '180° を、比のとおりに分ける',
      desc: `$180°$ を $${mx(p.m)}+${mx(p.n)}=${mx(sum)}$ 等分した、$${mx(p.m)}$ ${num(p.m) < 10 ? 'つ' : '個'}分が $∠A$`,
      quiz: choose('$∠A$ を求める式は？', `$180°×${fr}$`, ngv(p.A, [
        [`180°×[${mx(p.n)}/${mx(sum)}]`, p.B, 'それは、$∠B$ のほうの式だよ。比の左と右を見直そう'],
        [`360°×${fr}`, qmul(Q(2), p.A), '$∠A$ と $∠B$ をたすと、何度だったかな？'],
        ...(num(p.n) > 1 ? ([[`180°×[${mx(p.m)}/${mx(p.n)}]`, qdiv(qmul(Q(180), p.m), p.n), '全体は、比の数を **たした** 数だよ']] as const) : []),
        [`180°÷${mx(sum)}`, qdiv(Q(180), sum), 'それは、1つ分の大きさ。$∠A$ は、いくつ分かな？'],
      ])),
    });
    b.step(eq('#a{∠A}', `180°×${fr}`), {
      label: '式にする',
      desc: `$∠A$ は、$180°$ の $${fr}$`,
      why: why('なぜ、比の数をたすの？', `$∠A$ と $∠B$ を **合わせたもの** が $180°$ だから。比の数も、合わせて考える。`, [{ lines: [eq('1"つ分"', `180°÷${mx(sum)}=${dg(qdiv(Q(180), sum))}`), eq('∠A', `${dg(qdiv(Q(180), sum))}×${mx(p.m)}`)], note: '1つ分の大きさを先に出しても、同じ答えになる' }], `$180°$ を $${mx(p.m)}$ や $${mx(p.n)}$ でわるのではない。`),
    });
    last = relFig(p, { A: dg(p.A) }, last);
    b.step(eq('#a{∠A}', dg(p.A)), { label: '計算する', desc: `$180×${fr}=${mx(p.A)}$`, fig: last });
  } else {
    /* ∠B を x° とおいて、方程式にする */
    const x = p.k === 'x',
      e = x ? `${mx(p.m)}x` : `x+${mx(p.m)}`,
      k = x ? qadd(p.m, Q(1)) : Q(2),
      r = x ? Q(180) : qsub(Q(180), p.m);
    last = relFig(p, { A: `(${e})°`, B: 'x°' }, last);
    b.add([eq('#c{∠B}', 'x°'), eq('#a{∠A}', `(${e})°`)], {
      label: '1つの角を x° とおく',
      goal: '2つの角を、x で表す',
      desc: `もとにする $∠B$ を $x°$ とおくと、$∠A$ は $(${e})°$`,
      fig: last,
      quiz: choose('$∠B=x°$ とおくと、$∠A$ は？', `$(${e})°$`, [
        [x ? `$(x+${mx(p.m)})°$` : `$(${mx(p.m)}x)°$`, x ? '「〜倍」は、たし算かな、かけ算かな？' : '「〜より大きい」は、たし算かな、かけ算かな？'],
        [x ? `$([x/${mx(p.m)}])°$` : `$(x-${mx(p.m)})°$`, '大きいのは、$∠A$ と $∠B$ のどちらだったかな？'],
      ]),
      why: why('なぜ、∠B のほうを x にするの？', `問題文は「$∠B$ ${x ? 'の' : 'より'}…」と、**$∠B$ をもと** にしているから。もとを $x$ にすると、もう1つは${x ? 'かけ算' : 'たし算'}で書ける。`, [{ lines: [eq('∠B', 'x°'), eq('∠A', `(${e})°`)], note: '文字は1つだけ。だから、方程式が1つあれば解ける' }], '$∠A$ を $x$ にしても解ける。そのときは、$∠B$ の式が、わり算やひき算になる。'),
    });
    b.group({ label: '方程式を解く', goal: '和が 180° から、x を求める', desc: `となり合う角の和が $180°$ だから、$∠A$ と $∠B$ の式をたして $180$ とおく` });
    b.step(eq(`${e}+x`, '180'), { label: '方程式をつくる', desc: '$∠A+∠B=180°$ に、$x$ の式を入れる' });
    if (!x) b.step(eq('x+x', `180-${mx(p.m)}`), { label: '移項する', desc: `$+${mx(p.m)}$ を、右の辺へ移す` });
    b.step(eq(`${mx(k)}x`, mx(r)), { label: '同類項をまとめる', desc: x ? `$${mx(p.m)}x+x=${mx(k)}x$` : `左の辺は $2x$、右の辺は $${mx(r)}$` });
    b.step(eq('x', mx(p.B)), { label: `両辺を${tx(k)}でわる`, desc: `$x$ は $∠B$ の大きさ。$∠B=${dg(p.B)}$`, fig: (last = relFig(p, { B: dg(p.B) }, last)) });
  }
  const [K, F, vK, vF] = p.k === 'r' ? (['B', 'A', p.B, p.A] as const) : (['A', 'B', p.A, p.B] as const);
  const kc = K === 'A' ? 'a' : 'c';
  last = relFig(p, { A: dg(p.A), B: dg(p.B) }, last);
  b.add(eq(`#${kc}{∠${K}}`, `180°-${dg(vF)}=${dg(vK)}`), {
    label: `∠${K} を求める`,
    goal: `180° から ∠${F} をひく`,
    desc: `$∠${K}$ は、$180°$ の残り`,
    fig: last,
    quiz: choose(`$∠${K}$ の大きさは？`, M(dg(vK)), ngd(vK, [[vF, 'となり合う角は、等しいとはかぎらないよ'], [qdiv(vF, Q(2)), '半分にする理由は、あったかな？'], [qsub(Q(360), vF), 'となり合う2つの角の和は、何度だったかな？']])),
  });
  last = relFig(p, { A: dg(p.A), B: dg(p.B), C: dg(p.A), D: dg(p.B) }, last);
  b.add([eq('#a{∠C}', `∠A=${dg(p.A)}`), eq('#c{∠D}', `∠B=${dg(p.B)}`)], {
    label: '向かい合う角を写す',
    goal: '残りの2つの角を決める',
    desc: '平行四辺形の **向かい合う角** は等しい。だから、2つ分かれば、4つとも分かる',
    fig: last,
    quiz: choose('$∠C$ と等しい角は？', '$∠A$', [['$∠B$', '$∠B$ は、$∠C$ のとなりの角だよ'], ['$∠D$', '$∠D$ も、$∠C$ のとなりの角だよ']]),
    why: whyOpp(bq),
  });
  const rel = p.k === 'r' ? `$${mx(p.A)}:${mx(p.B)}=${mx(p.m)}:${mx(p.n)}$` : p.k === 'x' ? `$${mx(p.B)}×${mx(p.m)}=${mx(p.A)}$` : `$${mx(p.A)}-${mx(p.B)}=${mx(p.m)}$`;
  return b.done({
    answer: `$∠A=∠C=${dg(p.A)}$、$∠B=∠D=${dg(p.B)}$`,
    check: `${rel} で、問題の関係と合っている。4つの角をたすと $${dg(p.A)}×2+${dg(p.B)}×2=360°$。`,
    doneGoal: '4つの角が、全部分かった',
  });
}
/** 図がつぶれる角・小数がつづく角は、断る */
function relOk(p: RelP): RelP {
  if (num(p.B) < 25 || num(p.A) < 25) throw new UserError('この数だと、角が 25° より小さくなって、図がつぶれます。2つの角の差を、もう少し小さくしてください');
  return p;
}
const relText = (p: RelP): string => (p.k === 'r' ? `平行四辺形の角：∠A：∠B＝${tx(p.m)}：${tx(p.n)}` : p.k === 'x' ? `平行四辺形の角：∠A が ∠B の${tx(p.m)}倍` : `平行四辺形の角：∠A が ∠B より ${tx(p.m)}° 大きい`);
const relBase: Pick<Sub<RelP>, 'fig' | 'text' | 'ask' | 'start' | 'solve'> = {
  fig: (p) => relFig(p),
  text: relText,
  ask: (p) => ({ text: `$▱ABCD$ で、${relTxt(p)}。\n4つの角の大きさを求めよう。` }),
  start: () => '4つの角の大きさを求める',
  solve: solveRel,
};
export const angr: Sub<RelP> = {
  kind: {
    k: 'angr',
    name: 'となり合う角の比',
    group: G_ANG,
    sub: '∠A：∠B から、4つの角を求める',
    form: '▱ABCD で、\n∠A：∠B＝{0}：{1} のとき、\n4つの角の大きさは？',
    f: [numField('比の左'), numField('比の右')],
    ex: [vals('angr', [3, 2]), vals('angr', [5, 4]), vals('angr', [1, 2])],
  },
  read(v: Vals) {
    const rd = (i: number, w: string): Rat => {
      const q = rNum(v.f[i] ?? [], w, { noFrac: true });
      if (num(q) <= 0) throw new UserError(`${w}は、0 より大きい数にしてください`);
      if (q.d !== 1 || num(q) > 180) throw new UserError(`${w}は、180 までの整数にしてください`);
      return q;
    };
    const m = rd(0, '比の左'),
      n = rd(1, '比の右'),
      A = qdiv(qmul(Q(180), m), qadd(m, n));
    return relOk({ k: 'r', m, n, A, B: qsub(Q(180), A) });
  },
  ...relBase,
  make: (t) => vals('angr', [...t.pick([[3, 2], [2, 3], [5, 4], [4, 5], [2, 1], [1, 2], [7, 5], [5, 7], [7, 3], [7, 8], [11, 7], [8, 7]] as const)]),
};
export const angx: Sub<RelP> = {
  kind: {
    k: 'angx',
    name: 'となり合う角の差・倍',
    group: G_ANG,
    sub: '「40° 大きい」「2倍」から求める',
    form: '▱ABCD で、∠A が ∠B の{0}{a}とき、\n4つの角の大きさは？',
    f: [numField('差・倍の数')],
    o: [{ name: '関係', items: [{ v: 'p', t: '° より大きい（差）' }, { v: 'x', t: '倍' }] }],
    ex: [vals('angx', [40], ['p']), vals('angx', [2], ['x']), vals('angx', [28], ['p'])],
    note: '∠B のほうが大きい問題は、A と B の名前を入れかえて考える',
  },
  read(v: Vals) {
    const k = rOpt(v, 0, ['p', 'x'] as const),
      m = rNum(v.f[0] ?? [], '数', { noFrac: true });
    if (num(m) <= 0) throw new UserError('数は、0 より大きい数にしてください');
    if (10 % m.d) throw new UserError('数は、小数第1位までにしてください');
    if (k === 'x' && num(m) <= 1) throw new UserError('「〜倍」の数は、1 より大きくしてください（∠A のほうが大きい問題です）');
    if (k === 'p' && num(m) >= 180) throw new UserError('差は、180° より小さくしてください（2つの角の和が 180° だから）');
    const B = k === 'x' ? qdiv(Q(180), qadd(m, Q(1))) : half(qsub(Q(180), m));
    return relOk({ k, m, n: Q(1), A: qsub(Q(180), B), B });
  },
  ...relBase,
  make: (t) => (t.chance(0.7) ? vals('angx', [t.ri(5, 40) * 2], ['p']) : vals('angx', [t.pick(['2', '3', '4', '5', '1.5'])], ['x'])),
};

/* ================= 平行四辺形の中の点 ================= */

interface InsP {
  k: 'ab' | 'ad';
  s: Rat;
  a: Rat;
}
const IN = {
  /** g：分かっている三角形、w：求める三角形、辺・切った線のはし・2つの平行四辺形 */
  ab: { g: 'PAB', w: 'PCD', e1: 'AB', e2: 'DC', q1: 'ABFE', q2: 'EFCD', on: ['AD', 'BC'], o1: 'PBC', o2: 'PAD' },
  ad: { g: 'PAD', w: 'PBC', e1: 'AD', e2: 'BC', q1: 'AEFD', q2: 'EBCF', on: ['AB', 'DC'], o1: 'PAB', o2: 'PCD' },
} as const;
function insGeo(p: InsP): Af {
  const g = pgAt(66, 142, 200, 38);
  /* P から辺までの長さの割合を、面積のとおりにする（はしに近すぎるときだけ、見やすい所にとどめる） */
  const t = Math.min(0.82, Math.max(0.18, (2 * num(p.a)) / num(p.s)));
  const [x, y] = p.k === 'ab' ? [t, 0.42] : [0.44, t];
  const at = (u: number, v: number): P2 => lerpP(lerpP(g.A, g.D, u), lerpP(g.B, g.C, u), v);
  const P: Pts = { A: g.A, B: g.B, C: g.C, D: g.D, P: at(x, y) };
  return { h: 206, P, L: ['AB', 'BC', 'DC', 'AD', 'AP', 'BP', 'CP', 'DP'], alt: '平行四辺形 ABCD の中の点 P と、4つの頂点を結んだ図', from: { P: p.k === 'ab' ? at(x, 1) : at(1, y) } };
}
function insFig(p: InsP, o: AfOpt & { cut?: boolean } = {}, prev?: Scene | null): Scene {
  const g = insGeo(p),
    R = IN[p.k];
  const G = g.P;
  const q = pgAt(66, 142, 200, 38);
  const t = Math.min(0.82, Math.max(0.18, (2 * num(p.a)) / num(p.s)));
  const E = p.k === 'ab' ? lerpP(q.A, q.D, t) : lerpP(q.A, q.B, t),
    F = p.k === 'ab' ? lerpP(q.B, q.C, t) : lerpP(q.D, q.C, t);
  const cut: LineSpec[] = o.cut ? [{ id: 'EF', a: E, b: F, pen: 'b', w: 3 }] : [];
  return af(o.cut ? { ...g, P: { ...G, E, F } } : g, { ...o, T: o.T ?? [[R.g, 'a', 0.26, 'x1'], [R.w, 'e', 0.18, 'x2']], add: [...cut, ...(o.add ?? [])] }, prev);
}
/** 点 P を、平行四辺形の中のいろいろな所へ動かした図（「なぜ？」で使う） */
function insMove(p: InsP, x: number, y: number): Scene {
  const g = insGeo(p),
    { A, B, C, D } = g.P;
  return af({ h: g.h, L: g.L, alt: g.alt, P: { A, B, C, D, P: lerpP(lerpP(A, D, x), lerpP(B, C, x), y) } }, { T: [[IN[p.k].g, 'a', 0.28, 'x1'], [IN[p.k].w, 'e', 0.24, 'x2']] });
}
export const ins: Sub<InsP> = {
  kind: {
    k: 'ins',
    name: '中の点と面積',
    group: G_AREA,
    sub: '向かい合う三角形の和は、半分',
    form: '▱ABCD の中に点 P がある。\n▱ABCD の面積：{0} cm²\n{a}\n分かっている面積：{1} cm²',
    f: [numField('▱ABCD の面積'), numField('分かっている三角形の面積')],
    o: [{ name: '三角形', items: [{ v: 'ab', t: '△PAB から △PCD を求める' }, { v: 'ad', t: '△PAD から △PBC を求める' }] }],
    ex: [vals('ins', [48, 9], ['ab']), vals('ins', [60, 12], ['ad']), vals('ins', [35, 8], ['ab'])],
  },
  read(v) {
    const k = rOpt(v, 0, ['ab', 'ad'] as const),
      s = rLen(v, 0, '▱ABCD の面積', 1000, 'cm²'),
      a = rLen(v, 1, `△${IN[k].g} の面積`, 1000, 'cm²');
    if (2 * num(a) >= num(s)) throw new UserError(`△${IN[k].g} の面積は、▱ABCD の面積の半分より小さくしてください（点 P が、平行四辺形の外に出てしまいます）`);
    return { k, s, a };
  },
  fig: (p, blank) => insFig(p, blank ? { alt: `色のついた三角形が、${CIRC[1].replace(/"/g, '')} と、求める三角形` } : {}),
  text: (p) => `平行四辺形の中の点：${tx(p.s)}cm²、△${IN[p.k].g}＝${tx(p.a)}cm² で △${IN[p.k].w}`,
  ask: (p) => ({ text: `$▱ABCD$ の中に点 $P$ をとり、4つの頂点と結ぶ。\n$▱ABCD$ の面積が $${cm2(p.s)}$、$△${IN[p.k].g}$ の面積が $${cm2(p.a)}$ のとき、$△${IN[p.k].w}$ の面積を求めよう。` }),
  start: (p) => `△${IN[p.k].w} の面積を求める`,
  solve(p) {
    const R = IN[p.k],
      b = steps(),
      H = half(p.s),
      v = qsub(H, p.a);
    let last = insFig(p);
    b.start(eq(`#e{△${R.w}}`, '？'), { label: '問題の図', goal: `△${R.w} の面積を求める`, desc: `分かっているのは、全体の $${cm2(p.s)}$ と、$#a{△${R.g}}=${cm2(p.a)}$。高さは分からない`, fig: last });
    last = insFig(p, { cut: true, T: [], alt: `P を通り ${R.e1} に平行な線 EF をひいてある` }, last);
    b.add(say(`$P$ を通り、$${R.e1}$ に **平行な線** $#b{EF}$ をひく`), {
      label: '平行な線をひく',
      goal: '点 P の所で、平行四辺形を2つに切る',
      desc: `$#b{EF}//${R.e1}//${R.e2}$ だから、$▱${R.q1}$ と $▱${R.q2}$ の2つに分かれる`,
      fig: last,
      quiz: choose('面積をくらべるには、$P$ を通る、どんな線をひくとよい？', `$${R.e1}$ に平行な線`, [
        ['対角線 $AC$ に平行な線', 'それだと、平行四辺形が2つに分かれないよ'],
        [`$${R.e1}$ に垂直な線`, 'その線で切った形は、平行四辺形になるかな？'],
      ]),
      why: why('なぜ、平行な線をひくの？', `$△${R.g}$ と、底辺も高さも同じ平行四辺形が **できる** から。長さが分からなくても、面積がくらべられる。`, [{ fig: insFig(p, { cut: true, T: [[R.g, 'a', 0.3, 'x1'], [R.q1, 'b', 0.12, 'q1']] }), note: `$▱${R.q1}$ の中に、$△${R.g}$ がぴったり入っている` }], '図に1本たすだけの線（補助線）。たしたら、点線や色で区別しておく。'),
    });
    last = insFig(p, { cut: true, T: [[R.q1, 'a', 0.1, 'q1'], [R.g, 'a', 0.3, 'x1']] }, last);
    b.add(eq(`#a{△${R.g}}`, `▱${R.q1}÷2`), {
      label: '1つめは半分',
      goal: `△${R.g} と ▱${R.q1} をくらべる`,
      desc: `底辺 $${R.e1}$ が共通で、高さも同じ。三角形は、平行四辺形の **半分**`,
      fig: last,
      quiz: choose(`$△${R.g}$ は、$▱${R.q1}$ のどれだけ？`, '半分', [['3分の1', '三角形の面積の式には、$÷2$ があったね'], ['同じ面積', '底辺と高さが同じでも、三角形の式には $÷2$ がつくよ']]),
      why: why('なぜ、半分になるの？', '平行四辺形は「底辺×高さ」、三角形は「底辺×高さ÷2」。**底辺と高さが同じ** なら、三角形は半分。', [{ lines: [eq(`▱${R.q1}`, `${R.e1}×"高さ"`), eq(`△${R.g}`, `${R.e1}×"高さ"÷2`)] }], '$P$ が $EF$ の上のどこにあっても、高さは変わらない。'),
    });
    last = insFig(p, { cut: true, T: [[R.q2, 'e', 0.08, 'q2'], [R.w, 'e', 0.26, 'x2'], [R.g, 'a', 0.16, 'x1']] }, last);
    b.add(eq(`#e{△${R.w}}`, `▱${R.q2}÷2`), { label: '2つめも半分', goal: `△${R.w} と ▱${R.q2} をくらべる`, desc: `こちらも、底辺 $${R.e2}$ が共通で、高さが同じ。だから **半分**`, fig: last });
    last = insFig(p, { T: [[R.g, 'a', 0.28, 'x1'], [R.w, 'e', 0.24, 'x2']] }, last);
    b.add([eq(`#a{△${R.g}}+#e{△${R.w}}`, '▱ABCD÷2'), eq('', `${mx(p.s)}÷2=${cm2(H)}`)], {
      label: '合わせると全体の半分',
      goal: '2つの三角形の和を求める',
      desc: `半分と半分を合わせると、**全体の半分** になる。$P$ がどこにあっても同じ`,
      fig: last,
      quiz: choose(`$△${R.g}$ と $△${R.w}$ を合わせた面積は？`, M(cm2(H)), ngv(H, [[cm2(p.s), p.s, 'それは、平行四辺形全部の面積だよ'], [cm2(qdiv(p.s, Q(4))), qdiv(p.s, Q(4)), '4つの三角形は、同じ大きさとはかぎらないよ'], [cm2(qmul(Q(2), p.a)), qmul(Q(2), p.a), '2つの三角形は、同じ面積とはかぎらないよ']])),
      why: why('P が動いても、和は変わらないの？', '片方の三角形がふえた分だけ、もう片方が **へる**。だから、和はいつも全体の半分。', [{ play: ([[0.28, 0.3], [0.45, 0.62], [0.7, 0.4], [0.58, 0.72]] as const).map(([x, y]) => insMove(p, x, y)), ms: 700, note: `$P$ を動かしても、2つの色の部分を合わせた面積は $${cm2(H)}$` }], `組になるのは、**向かい合う** 三角形。となりどうしの $△${R.g}$ と $△${R.o1}$ では、和は決まらない。`),
    });
    b.add(eq(`#e{△${R.w}}`, `${mx(H)}-${mx(p.a)}=#e{${cm2(v)}}`), {
      label: '残りを求める',
      goal: `半分から △${R.g} をひく`,
      desc: `和が $${cm2(H)}$ で、$△${R.g}=${cm2(p.a)}$。残りが $△${R.w}$`,
      fig: insFig(p, { T: [[R.w, 'e', 0.34, 'x2'], [R.g, 'a', 0.12, 'x1']], alt: `三角形 ${R.w} は ${tx(v)} 平方センチ` }, last),
      quiz: choose(`$△${R.w}$ の面積は？`, M(cm2(v)), ngv(v, [[cm2(p.a), p.a, `2つが同じ面積になるのは、$P$ から $${R.e1}$ と $${R.e2}$ までが、同じ長さのときだけだよ`], [cm2(qsub(p.s, p.a)), qsub(p.s, p.a), 'ひかれる数は、全体かな、半分かな？'], [cm2(qadd(H, p.a)), qadd(H, p.a), '2つの **和** が分かっているよ。残りを出すには？']])),
    });
    return b.done({ answer: `$△${R.w}=${cm2(v)}$`, check: `$${mx(p.a)}+${mx(v)}=${mx(H)}$ で、全体 $${mx(p.s)}$ の半分。残りの $△${R.o1}$ と $△${R.o2}$ の和も、$${mx(p.s)}-${mx(H)}=${mx(H)}$ で同じになっている。`, doneGoal: '面積が分かった' });
  },
  make: (t) =>
    until(() => {
      const s = t.ri(10, 40) * 2,
        a = t.ri(4, 30);
      return a / s > 0.12 && a / s < 0.4 && Math.abs(a / s - 0.25) > 0.01 && vals('ins', [s, a], [t.pick(['ab', 'ad'])]);
    }),
};
