/* 平面図形の型：長方形（rect）・正方形（sq）・正三角形（eq）・二等辺三角形（iso）・台形（trap）。
 * どれも「直角三角形を見つけて、抜き出して、三平方の定理」の流れで見せる。 */
import { Q, qdiv, qsub } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { P2 } from '../../figure/geom.ts';
import type { Scene } from '../../figure/scene.ts';
import { quiz, steps, why } from '../../kit/build.ts';
import { eq, say } from '../../kit/line.ts';
import { chooseVal } from '../../kit/value.ts';
import { hypOf, legOf, lenOf, sqOf, whySpecial, type Len } from '../../kit/pythag.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { nMx } from '../../math/num.ts';
import { rmul, rq } from '../../math/radical.ts';
import { Fig, M, N, T, ap, calcG, clamp, cm, fin, near, rLen, ratOf, ratio, tri, type Job, type Part1 } from './base.ts';
import { LF, tripleNote } from './basic.ts';
import { draw, tall, type Geo } from './fig.ts';

const G = '平面図形';
const halfOf = (l: Len): Len => {
  const v = rmul(l.v, rq(Q(1, 2)));
  if (!l.s.includes('.') || v.length !== 1) return lenOf(v);
  const [{ c, n }] = v;
  return lenOf(v, n === 1 ? nMx(c, true) : `${c.n === c.d ? '' : nMx(c, true)}√{${n}}`);
};

/* ---- rect：長方形の対角線 ---- */
function rectJob(a: Len, b: Len): Job {
  const [h, w] = [N(a), N(b)];
  const k = clamp(h / w, 0.3, 1.5);
  const g: Geo = { P: { A: [0, k], B: [0, 0], C: [1, 0], D: [1, k] }, segs: ['AB', 'BC', 'CD', 'DA'], h: 206 };
  const base = (): Fig => new Fig(g, { labs: { AB: a.s, BC: b.s }, more: [{ s: 'AC', pen: 'b', w: 3 }], angs: [{ a: 'ABC', right: true }], alt: `たて ${T(a)}cm、よこ ${T(b)}cm の長方形 ABCD と、対角線 AC` });
  return {
    text: `たて${T(a)}cm、よこ${T(b)}cmの長方形の対角線`,
    ask: { text: `たて ${cm(a.s)}、よこ ${cm(b.s)} の長方形 $ABCD$ がある。対角線 $AC$ の長さを求めよう。` },
    start: '対角線 $AC$ の長さを求める',
    pic: () => base().at({}),
    solve() {
      const f = base(),
        o = steps();
      o.start([], { label: '問題の図', desc: '長方形と、対角線 #b{$AC$}', goal: '対角線 $AC$ の長さを求める', fig: f.at({}) });
      o.add(say('$△ABC$ は、$∠B=90°$ の直角三角形'), {
        label: '直角三角形を見つける',
        goal: '対角線をふくむ直角三角形をさがす',
        desc: '長方形の角は $90°$。対角線で切ると、合同な直角三角形が2つできる',
        quiz: quiz('$AC$ を求めるのに使う三角形は？', '$△ABC$', [['$△ABD$', '$AC$ が辺になっている三角形をさがそう'], ['使える三角形は無い', '長方形の角は、どれも $90°$ だよ']]),
        why: why('対角線は、なぜ斜辺になるの？', '長方形の角は $90°$。対角線 $AC$ は、その**直角の向かい**にある。', [{ fig: f.at({ tri: ['AB', 'BC', 'AC'], dim: true }), note: '直角をはさむ2辺は、長方形のたてとよこ' }], '対角線は、たてとよこをたした長さではない。まっすぐ行くほうが短い。'),
        fig: f.at({ tri: ['AB', 'BC', 'AC'], dim: true }),
      });
      const x = tri(o, f, { legs: ['AB', 'BC'], hyp: 'AC', v: { AB: a, BC: b } });
      const note = tripleNote(a, b, x);
      return o.done({ answer: `$AC=${x.s}'cm'$`, check: `対角線は、長いほうの辺（${ap(Math.max(h, w), N(x))}）より長く、たて＋よこ（${ap(h + w, N(x))}）より短いはず。${ap(N(x), h, w, h + w)} は、その間に入っている。${note ? `\n${note}。` : ''}`, doneGoal: '対角線の長さが分かった！' });
    },
  };
}
/* 対角線と1辺から、もう1辺と面積 */
function rectSide(a: Len, d: Len): Job {
  if (N(d) <= N(a) + 1e-9) throw new UserError('対角線は、たての長さより長くしてください');
  const w = legOf(d, a);
  const k = clamp(N(a) / N(w), 0.3, 1.5);
  const g: Geo = { P: { A: [0, k], B: [0, 0], C: [1, 0], D: [1, k] }, segs: ['AB', 'BC', 'CD', 'DA'], h: 206 };
  const base = (): Fig => new Fig(g, { labs: { AB: a.s, AC: d.s }, more: [{ s: 'AC', pen: 'b', w: 3 }], angs: [{ a: 'ABC', right: true }], alt: `たて ${T(a)}cm の長方形 ABCD。対角線 AC は ${T(d)}cm` });
  return {
    text: `たて${T(a)}cm、対角線${T(d)}cmの長方形のよこと面積`,
    ask: { text: `たて $AB$ が ${cm(a.s)}、対角線 $AC$ が ${cm(d.s)} の長方形 $ABCD$ がある。よこ $BC$ の長さと、面積を求めよう。` },
    start: 'よこ $BC$ の長さと、面積を求める',
    pic: () => base().at({}),
    solve() {
      const f = base(),
        o = steps();
      o.start([], { label: '問題の図', desc: '分かっているのは、たてと、対角線 #b{$AC$}', goal: 'よこ $BC$ の長さと、面積を求める', fig: f.at({}) });
      o.add(say('$△ABC$ は、対角線 $AC$ が斜辺の直角三角形'), {
        label: '直角三角形を見つける',
        goal: '対角線をふくむ直角三角形をさがす',
        desc: '長方形の角は $90°$。その向かいにある対角線が、斜辺になる',
        quiz: quiz('$△ABC$ の斜辺は、どれ？', '対角線 $AC$', [['たて $AB$', '直角の印がある角の、向かいの辺をさがそう'], ['よこ $BC$', '直角の印がある角の、向かいの辺をさがそう']]),
        why: why('対角線は、なぜ斜辺になるの？', '長方形の角は $90°$。対角線 $AC$ は、その**直角の向かい**にある。', [{ fig: f.at({ tri: ['AB', 'BC', 'AC'], dim: true }), note: '直角をはさむ2辺は、長方形のたてとよこ' }]),
        fig: f.at({ tri: ['AB', 'BC', 'AC'], dim: true }),
      });
      const x = tri(o, f, { legs: ['AB', 'BC'], hyp: 'AC', v: { AB: a, AC: d } });
      const s = calcG(o, `${a.s}×${x.s}`, { label: '面積を求める', goal: '長方形の面積を求める', first: `たて $${a.s}$、よこ $${x.s}$`, q: '長方形の面積は、どれ？', ng: [[`${a.s}×${d.s}`, '対角線ではなく、たてとよこをかけるよ'], [`[1/2]×${a.s}×${x.s}`, 'それは、対角線で切った三角形の面積だよ']], fig: f.at({ labs: { BC: x.s, AC: null }, fills: [{ p: 'ABCD', pen: 'b' }] }), why: why('対角線は、もう使わないの？', '長方形の面積は、**たて×よこ**。対角線は、よこの長さを出すために使った。', [{ fig: f.at({ labs: { BC: x.s, AC: null }, fills: [{ p: 'ABC', pen: 'a' }, { p: 'ACD', pen: 'c' }] }), note: '対角線で切った直角三角形の、ちょうど2つ分とも見られる' }]) });
      const nt = tripleNote(a, x, d);
      return o.done({ answer: `$BC=${x.s}'cm'$、面積 $${s.s}'cm'^2$`, check: `たての2乗とよこの2乗をたすと、$${nMx(sqOf(a))}+${nMx(sqOf(x))}=${nMx(sqOf(d))}$。対角線の2乗と同じになる。${nt ? `\n${nt}。` : ''}`, doneGoal: 'よこの長さと面積が分かった！' });
    },
  };
}
const rect: Part1 = {
  kind: {
    k: 'rect',
    name: '長方形の対角線',
    group: G,
    sub: '対角線・よこの長さ',
    form: 'たて {0} cm、{a} {1} cm の\n長方形の、残りの長さは？',
    f: [LF('たて'), LF('もう1つの長さ')],
    o: [{ name: 'もう1つの長さ', items: [{ v: 'side', t: 'よこ' }, { v: 'dia', t: '対角線' }] }],
    ex: [vals('rect', [6, 8], ['side']), vals('rect', [4, 6], ['side']), vals('rect', [5, 13], ['dia'])],
    preview: (v) => rect.read(v).pic!(),
  },
  read: (v) => (v.o[0] === 'dia' ? rectSide(rLen(v, 0, 'たて'), rLen(v, 1, '対角線')) : rectJob(rLen(v, 0, 'たて'), rLen(v, 1, 'よこ'))),
};

/* ---- sq：正方形の対角線・1辺 ---- */
function sqJob(t: 'diag' | 'side', a: Len): Job {
  const toD = t === 'diag';
  const g: Geo = { P: { A: [0, 1], B: [0, 0], C: [1, 0], D: [1, 1] }, segs: ['AB', 'BC', 'CD', 'DA'], h: 206 };
  const base = (): Fig => new Fig(g, { labs: toD ? { BC: a.s } : { AC: a.s }, more: [{ s: 'AC', pen: 'b', w: 3 }], angs: [{ a: 'ABC', right: true }], alt: `正方形 ABCD と、対角線 AC。${toD ? '1辺' : '対角線'}は ${T(a)}cm` });
  const w = toD ? 'AC' : 'BC';
  return {
    text: toD ? `1辺${T(a)}cmの正方形の対角線` : `対角線が${T(a)}cmの正方形の1辺`,
    ask: { text: toD ? `1辺 ${cm(a.s)} の正方形 $ABCD$ の、対角線 $AC$ の長さを求めよう。` : `対角線 $AC$ の長さが ${cm(a.s)} の正方形 $ABCD$ がある。1辺 $BC$ の長さと、面積を求めよう。` },
    start: toD ? '対角線 $AC$ の長さを求める' : '正方形の1辺 $BC$ の長さを求める',
    pic: () => base().at({}),
    solve() {
      const f = base(),
        o = steps();
      o.start([], { label: '問題の図', desc: '正方形と、対角線 #b{$AC$}', goal: toD ? '対角線 $AC$ の長さを求める' : '正方形の1辺 $BC$ の長さを求める', fig: f.at({}) });
      f.look = f.mix({ angs: [{ a: 'BAC', v: '45°' }, { a: 'ACB', v: '45°' }] });
      o.add(say('$△ABC$ は、角が $45°$・$45°$・$90°$'), {
        label: '半分の三角形を見る',
        goal: '対角線で切った、半分の三角形を調べる',
        desc: '$AB=BC$ で $∠B=90°$ なので、残りの角は $45°$ ずつ',
        quiz: quiz('$△ABC$ は、どんな三角形？', '$45°$・$45°$・$90°$ の三角形', [['$30°$・$60°$・$90°$ の三角形', '$AB$ と $BC$ は、同じ長さだよ'], ['正三角形', '$∠B$ は $90°$ だよ']]),
        why: why('なぜ、45°になるの？', '$AB=BC$ の二等辺三角形なので、残りの2つの角は等しい。', [{ fig: f.at({ tick: { AB: 1, BC: 1 }, fills: [{ p: 'ABC', pen: 'b' }] }), note: '$(180°-90°)÷2=45°$' }]),
        fig: f.at({ fills: [{ p: 'ABC', pen: 'b' }] }),
      });
      const x = ratio(o, f, { t: '45', sides: ['BC', 'AB', 'AC'], known: toD ? 'BC' : 'AC', v: a, want: w });
      if (toD) return o.done({ answer: `$AC=${x.s}'cm'$`, check: `三平方の定理でも、$AB^2+BC^2=${nMx(sqOf(a))}+${nMx(sqOf(a))}=${nMx(sqOf(x))}$。$${x.s}$ を2乗した数と同じになる。`, doneGoal: '対角線の長さが分かった！' });
      const s = calcG(o, `${/^\d+$/.test(x.s) ? x.s : `(${x.s})`}^2`, { label: '面積を求める', goal: '1辺×1辺で、面積を求める', first: '正方形の面積は、1辺の2乗', fig: f.set({ fills: [{ p: 'ABCD', pen: 'a', fill: 0.2 }] }), q: '面積は、どれ？', ng: [[`${a.s}×${a.s}`, 'それは、対角線を2乗した数。1辺を2乗しよう'], [`4×${x.s}`, 'それは、まわりの長さだよ'], [`${x.s}×2`, '2倍ではなく、2乗だよ']], why: why('対角線からも、面積が出るの？', '正方形はひし形でもあるので、面積は**対角線×対角線÷2** でも求められる。', [{ text: `$${a.s}×${a.s}÷2=${fin(`${a.s}×${a.s}÷2`).s}$ となり、1辺の2乗と同じになる。` }]) });
      return o.done({ answer: `$BC=${x.s}'cm'$、面積 $${s.s}'cm'^2$`, check: `対角線×対角線÷2 でも、$${nMx(sqOf(a))}÷2=${s.s}$ で、同じ面積になる。`, doneGoal: '1辺と面積が分かった！' });
    },
  };
}
const sq: Part1 = {
  kind: {
    k: 'sq',
    name: '正方形の対角線',
    group: G,
    sub: '1辺から対角線・対角線から1辺',
    form: '正方形の {a} が {0} cm のとき',
    f: [LF('長さ')],
    o: [{ name: '分かっている長さ', items: [{ v: 'diag', t: '1辺（対角線を求める）' }, { v: 'side', t: '対角線（1辺を求める）' }] }],
    ex: [vals('sq', [5], ['diag']), vals('sq', [8], ['side']), vals('sq', ['3√{2}'], ['diag'])],
    preview: (v) => sq.read(v).pic!(),
  },
  read: (v) => sqJob(rOpt(v, 0, ['diag', 'side']), rLen(v, 0, '長さ', { max: 300 })),
};

/* ---- iso・eq：二等辺三角形・正三角形の高さと面積 ---- */
function isoJob(a: Len, b: Len, eqt: boolean): Job {
  const [x, y] = [N(a), N(b)];
  if (y >= 2 * x - 1e-9) throw new UserError('底辺が長すぎて、三角形ができません。底辺を、等しい2辺の和より短くしてください');
  const k = clamp(Math.sqrt(x * x - (y * y) / 4) / y, 0.28, 1.7);
  const P: Record<string, P2> = { A: [0, k], B: [-0.5, 0], C: [0.5, 0], H: [0, 0] };
  const g: Geo = { P, segs: ['AB', 'BC', 'CA'], names: 'ABC', h: 216 + tall(b.s), box: { y0: 50 + tall(b.s) } };
  const base = (): Fig => new Fig(g, { labs: { AB: a.s, CA: a.s, BC: { v: b.s, dim: 38 } }, alt: eqt ? `1辺が ${T(a)}cm の正三角形 ABC` : `AB と AC が ${T(a)}cm、BC が ${T(b)}cm の二等辺三角形 ABC` });
  return {
    text: eqt ? `1辺${T(a)}cmの正三角形の高さと面積` : `AB＝AC＝${T(a)}cm、BC＝${T(b)}cmの二等辺三角形の高さと面積`,
    ask: { text: eqt ? `1辺 ${cm(a.s)} の正三角形 $ABC$ の、高さと面積を求めよう。` : `$AB=AC=${a.s}'cm'$、$BC=${b.s}'cm'$ の二等辺三角形 $ABC$ の、高さと面積を求めよう。` },
    start: '高さを求めてから、面積を求める',
    pic: () => base().at({}),
    solve() {
      const f = base(),
        o = steps();
      o.start([], { label: '問題の図', desc: '底辺を $BC$ とすると、高さがまだ分からない', goal: '高さを求めてから、面積を求める', fig: f.at({}) });
      f.look = f.mix({ help: ['AH'], names: 'ABCH', angs: [{ a: 'AHB', right: true }] });
      o.add(say('頂点 $A$ から $BC$ に、垂線 $AH$ をひく'), {
        label: '高さをひく',
        goal: '直角三角形を作る',
        desc: '#b{$AH$} が高さ。左右に、合同な直角三角形ができる',
        quiz: quiz('直角三角形を作るには、どうする？', '頂点 $A$ から $BC$ に垂線をひく', [['$∠B$ の二等分線をひく', '直角ができるとはかぎらないよ'], [eqt ? '$AB$ を1辺とする正方形をかく' : '辺 $AB$ をのばす', '高さは、底辺に垂直な線だよ']]),
        why: why('なぜ、高さをひくの？', 'もとの三角形には直角が無い。高さをひくと直角ができて、三平方の定理が使える。', [{ fig: f.at({ fills: [{ p: 'ABH', pen: 'a', fill: 0.22 }, { p: 'ACH', pen: 'c', fill: 0.22 }] }), note: '斜辺が等しく、$AH$ が共通なので、左右の直角三角形は合同' }], '$AB$ は高さではない。高さは、底辺に垂直な長さ。'),
        fig: f.at({}),
      });
      const half = halfOf(b);
      f.look = f.mix({ tick: { BH: 1, HC: 1 }, labs: { BH: half.s } });
      o.add(eq('BH', `[1/2]×${b.s}=${half.s}`), {
        label: '底辺を半分にする',
        goal: '直角三角形 $ABH$ の、底辺の長さを求める',
        desc: '$H$ は $BC$ のまん中。$BH$ は $BC$ の半分',
        quiz: quiz('$BH$ の長さは、どれ？', `$${half.s}$`, near(N(half), x) ? [[`$${b.s}$`, 'それは $BC$ 全体。$H$ は、$BC$ のまん中だよ']] : [[`$${b.s}$`, 'それは $BC$ 全体の長さ。$H$ は、$BC$ のまん中だよ'], ...(eqt ? [] : ([[`$${a.s}$`, 'それは斜辺の長さだよ']] as [string, string][]))]),
        why: why('なぜ、ちょうど半分になるの？', '二等辺三角形では、頂点からの垂線は**底辺を2等分**する。', [{ fig: f.at({ fills: [{ p: 'ABH', pen: 'a', fill: 0.22 }, { p: 'ACH', pen: 'c', fill: 0.22 }] }), note: '左右がぴったり重なるので、$BH=CH$' }], '半分にするのをわすれて、$BC$ の長さのまま使わないこと。2等分できるのは、$AB=AC$ のときだけ。'),
        fig: f.at({ fills: [{ p: 'ABH', pen: 'b' }] }),
        fresh: true,
      });
      const h = tri(o, f, { legs: ['BH', 'AH'], hyp: 'AB', v: { BH: half, AB: a }, label: '三平方の定理で高さ', goal: '直角三角形 $ABH$ で、高さ $AH$ を求める', ...(eqt ? { why: { ...whySpecial('30'), title: '$1:2:√{3}$ の比でも、求められる？', rule: `求められる。正三角形の半分は $30°$・$60°$・$90°$ の三角形なので、$BH=${half.s}$ の $√{3}$ 倍が高さになる。どちらのやり方でもよい。` } } : {}) });
      const s = calcG(o, `[1/2]×${b.s}×${h.s}`, {
        label: '面積を求める',
        goal: '底辺×高さ÷2 で、面積を求める',
        first: `底辺は $BC=${b.s}$（半分ではなく、全体）、高さは $${h.s}$`,
        q: '面積を求める式は、どれ？',
        asForm: true,
        fig: f.set({ fills: [{ p: 'ABC', pen: 'b', fill: 0.2 }] }),
        ng: [near(N(half), 1) ? null : [`[1/2]×${half.s}×${h.s}`, 'それは、半分の三角形の面積。底辺は $BC$ 全体だよ'], [`[1/2]×${b.s}×${a.s}`, '高さは、ななめの辺 $AB$ ではなく、$AH$ だよ'], [`${b.s}×${h.s}`, '三角形なので、「÷2」がいるよ']],
        why: why('高さで止まっていないかな？', '高さは、面積を求めるための**途中の長さ**。問題で聞かれているものに、もどって考えよう。', [{ fig: f.at({ more: [{ s: 'BC', pen: 'a', w: 3.6 }, { s: 'AH', pen: 'c', w: 3.6, dash: false }] }), note: '青が底辺、緑が高さ' }]),
      });
      return o.done({ answer: `高さ $${h.s}'cm'$、面積 $${s.s}'cm'^2$`, check: eqt ? `正三角形の半分は、辺の比が $1:√{3}:2$ の三角形。$BH=${half.s}$ の $√{3}$ 倍で、高さは $${h.s}$。同じになった。` : `高さ $AH$ を2乗すると $${nMx(sqOf(h))}$、$BH$ の2乗は $${nMx(sqOf(half))}$。たすと $${nMx(sqOf(a))}$ で、$AB$ の2乗と同じになる。`, doneGoal: '高さと面積が分かった！' });
    },
  };
}
const eqt: Part1 = {
  kind: { k: 'eq', name: '正三角形', group: G, sub: '高さと面積', form: '1辺 {0} cm の正三角形の\n高さと面積は？', f: [LF('1辺')], ex: [vals('eq', [6]), vals('eq', [4]), vals('eq', [5]), vals('eq', ['2√{3}'])], preview: (v) => eqt.read(v).pic!() },
  read: (v) => {
    const a = rLen(v, 0, '1辺', { max: 300 });
    return isoJob(a, a, true);
  },
};
const iso: Part1 = {
  kind: { k: 'iso', name: '二等辺三角形', group: G, sub: '高さと面積', form: 'AB＝AC＝{0} cm、BC＝{1} cm の\n二等辺三角形の高さと面積は？', f: [LF('等しい辺'), LF('底辺')], ex: [vals('iso', [5, 6]), vals('iso', [7, 4]), vals('iso', [9, 12]), vals('iso', [6, 5])], preview: (v) => iso.read(v).pic!() },
  read: (v) => {
    const a = rLen(v, 0, '等しい辺', { max: 300 }),
      b = rLen(v, 1, '底辺', { max: 300 });
    return isoJob(a, b, near(N(a), N(b)));
  },
};

/* ---- trap：台形の高さと面積 ---- */
function trapJob(t: 'iso' | 'right', p: Len, q: Len, l: Len): Job {
  /* 長いほうを下に置く */
  const [u, d] = N(p) < N(q) ? [p, q] : [q, p];
  const ur = ratOf(u, 'AD'),
    dr = ratOf(d, 'BC');
  const dif = qsub(dr, ur);
  if (dif.n === 0) throw new UserError('AD と BC が同じ長さだと、台形になりません。ちがう長さにしてください');
  const isI = t === 'iso';
  const e = isI ? qdiv(dif, Q(2)) : dif;
  const dec = [p, q, l].some((z) => z.s.includes('.'));
  const E = lenOf(e, dec ? nMx(e, true) : undefined);
  if (N(l) <= N(E) + 1e-9) throw new UserError(`${isI ? 'AB と CD' : 'CD'} が短すぎて、台形ができません。${T(E)} より長くしてください`);
  const hh = Math.sqrt(N(l) ** 2 - N(E) ** 2);
  /* 形：つぶれないように、高さと、はみ出しの長さをおさえる */
  const D = N(d),
    ex = clamp(N(E) / D, 0.12, isI ? 0.4 : 0.7),
    ht = clamp(hh / D, 0.28, 0.75);
  const P: Record<string, P2> = isI ? { A: [ex, ht], B: [0, 0], C: [1, 0], D: [1 - ex, ht], H: [ex, 0], K: [1 - ex, 0] } : { A: [0, ht], B: [0, 0], C: [1, 0], D: [1 - ex, ht], H: [1 - ex, 0] };
  const g: Geo = { P, segs: ['AB', 'BC', 'CD', 'DA'], names: 'ABCD', h: 210 + tall(d.s), box: { y0: 50 + tall(d.s) } };
  const swap = N(p) > N(q);
  const base = (): Fig => new Fig(g, { labs: { DA: u.s, BC: { v: d.s, dim: 36 }, ...(isI ? { AB: l.s, CD: l.s } : { CD: l.s }) }, angs: isI ? [] : [{ a: 'DAB', right: true }, { a: 'ABC', right: true }], alt: `AD と BC が平行な台形 ABCD。AD は ${T(u)}cm、BC は ${T(d)}cm、${isI ? `AB と CD は ${T(l)}cm` : `CD は ${T(l)}cm で、角 A と角 B が直角`}` });
  const top = isI ? 'A' : 'D';
  const hs = isI ? 'AH' : 'DH';
  const foot3 = isI ? 'BH' : 'HC';
  return {
    text: `AD＝${T(u)}cm、BC＝${T(d)}cm、${isI ? `AB＝CD＝${T(l)}` : `CD＝${T(l)}`}cmの台形の高さと面積`,
    ask: { text: `$AD//BC$、$AD=${u.s}'cm'$、$BC=${d.s}'cm'$、${isI ? `$AB=CD=${l.s}'cm'$` : `$CD=${l.s}'cm'$、$∠A=∠B=90°$`} の台形 $ABCD$ の、高さと面積を求めよう。${swap ? '（図は、長いほうを下にかいている）' : ''}` },
    start: '台形の高さを求めてから、面積を求める',
    pic: () => base().at({}),
    solve() {
      const f = base(),
        o = steps();
      o.start([], { label: '問題の図', desc: isI ? '左右の辺が等しい台形。高さが分からない' : '左側に直角が2つある台形。高さは $AB$ と同じ', goal: '台形の高さを求めてから、面積を求める', fig: f.at({}) });
      f.look = f.mix({ help: isI ? ['AH', 'DK'] : ['DH'], names: isI ? 'ABCDHK' : 'ABCDH', angs: isI ? [{ a: 'AHB', right: true }, { a: 'DKC', right: true }] : [{ a: 'DHC', right: true }] });
      const cutFills = isI ? [{ p: 'ABH', pen: 'a' as const }, { p: 'AHKD', pen: 'g' as const }, { p: 'DKC', pen: 'c' as const }] : [{ p: 'ABHD', pen: 'g' as const }, { p: 'DHC', pen: 'c' as const }];
      o.add(say(isI ? '$A$ と $D$ から $BC$ に、垂線 $AH$、$DK$ をひく' : '$D$ から $BC$ に、垂線 $DH$ をひく'), {
        label: '垂線をひいて分ける',
        goal: '台形を、長方形と直角三角形に分ける',
        desc: isI ? 'まん中が長方形、両はしが合同な直角三角形' : '左が長方形、右が直角三角形',
        quiz: quiz('台形の中に直角三角形を作るには？', `頂点 $${top}$ から $BC$ に垂線をひく`, [['対角線 $AC$ をひく', isI ? '直角ができないので、三平方の定理が使えないよ' : 'その直角三角形では、$AB$ も $AC$ も分からないままだよ'], ['$AB$ と $CD$ のまん中を結ぶ', '$BC$ と平行になるだけで、直角はできないよ']]),
        why: why('なぜ、垂線で分けるの？', '高さが、直角三角形の辺になるから。残りは長方形なので、向かい合う辺が等しい。', [{ fig: f.at({ fills: cutFills }), note: isI ? '$HK=AD$。両はしの三角形は、斜辺と高さが等しいので合同' : '$BH=AD$ になる' }], '台形のななめの辺は、高さではない。'),
        fig: f.at({ fills: cutFills }),
      });
      f.look = f.mix({ labs: { [foot3]: E.s, [isI ? 'HK' : 'BH']: { v: u.s, pen: 'g' } } });
      o.add(eq(isI ? 'BH' : 'HC', isI ? `(${d.s}-${u.s})÷2=${E.s}` : `${d.s}-${u.s}=${E.s}`), {
        label: '底辺の長さを求める',
        goal: '直角三角形の、底辺の長さを求める',
        desc: isI ? `$BC$ から長方形の分 $${u.s}$ をひくと、両はしの合計。それを2つに分ける` : `$BC$ から、長方形の分 $BH=AD=${u.s}$ をひく`,
        quiz: quiz(`$${isI ? 'BH' : 'HC'}$ の長さは、どれ？`, `$${E.s}$`, isI ? [[`$${lenOf(dif).s}$`, 'それは、両はしを合わせた長さ。左右に2つあるよ'], ...(near(N(d) / 2, N(E)) || near(N(d) / 2, N(lenOf(dif))) ? [] : ([[`$${halfOf(d).s}$`, 'まず、長方形の分をひこう']] as [string, string][]))] : [[`$${lenOf(qdiv(dif, Q(2))).s}$`, '直角三角形は、右に1つだけだよ'], ...(near(N(u), N(E)) || near(N(u), N(E) / 2) ? [] : ([[`$${u.s}$`, 'それは、長方形のよこの長さだよ']] as [string, string][]))]),
        why: why('長方形の分をひくのは、なぜ？', '垂線で囲まれた四角形は、4つの角が $90°$ の長方形。向かい合う辺は等しい。', [{ fig: f.at({ fills: cutFills }), note: isI ? `$BC$ は、$${E.s}$ と $${u.s}$ と $${E.s}$ に分かれる` : `$BC$ は、$${u.s}$ と $${E.s}$ に分かれる` }]),
        fig: f.at({ fills: cutFills }),
        fresh: true,
      });
      const h = tri(o, f, { legs: [foot3, hs], hyp: isI ? 'AB' : 'CD', v: { [foot3]: E, [isI ? 'AB' : 'CD']: l }, label: '三平方の定理で高さ', goal: `直角三角形で、高さ $${hs}$ を求める` });
      const s = calcG(o, `[1/2]×(${u.s}+${d.s})×${h.s}`, {
        label: '面積を求める',
        goal: '（上底＋下底）×高さ÷2 で求める',
        first: `上底 $${u.s}$、下底 $${d.s}$、高さ $${h.s}$`,
        q: '面積を求める式は、どれ？',
        asForm: true,
        fig: f.set({ fills: [{ p: 'ABCD', pen: 'b', fill: 0.2 }] }),
        ng: [[`(${u.s}+${d.s})×${h.s}`, '台形の面積は、最後に2でわるよ'], [`[1/2]×(${u.s}+${d.s})×${l.s}`, 'ななめの辺ではなく、高さを使おう'], [`[1/2]×${d.s}×${h.s}`, '上底もたしてから、計算しよう']],
        why: why('なぜ、上底と下底をたすの？', '同じ台形をさかさまにしてくっつけると、平行四辺形になる。その底辺が、上底＋下底。', [{ text: `底辺 $${u.s}+${d.s}$、高さ $${h.s}$ の平行四辺形の、ちょうど半分が台形の面積。` }]),
      });
      const rc = lenOf(rmul(u.v, h.v)).s,
        tc = lenOf(rmul(rmul(E.v, h.v), rq(isI ? 1 : Q(1, 2)))).s;
      return o.done({ answer: `高さ $${h.s}'cm'$、面積 $${s.s}'cm'^2$`, check: `分けて計算しても、長方形が $${rc}$、三角形が${isI ? '2つで' : ''} $${tc}$。合わせると $${s.s}$ で、求めた面積と同じになる。`, doneGoal: '台形の高さと面積が分かった！' });
    },
  };
}
const trap: Part1 = {
  kind: {
    k: 'trap',
    name: '台形',
    group: G,
    sub: '高さと面積',
    form: 'AD＝{0} cm、BC＝{1} cm（AD // BC）、\n{a} ＝ {2} cm の台形の高さと面積は？',
    f: [{ ...LF('AD'), keys: ['frac'] }, { ...LF('BC'), keys: ['frac'] }, LF('ななめの辺')],
    o: [{ name: '台形の形', items: [{ v: 'iso', t: 'AB＝CD' }, { v: 'right', t: '∠A＝∠B＝90°で、CD' }] }],
    ex: [vals('trap', [4, 10, 5], ['iso']), vals('trap', [5, 9, 6], ['right']), vals('trap', [3, 7, 4], ['iso'])],
    preview: (v) => trap.read(v).pic!(),
  },
  read: (v) => trapJob(rOpt(v, 0, ['iso', 'right']), rLen(v, 0, 'AD', { max: 300 }), rLen(v, 1, 'BC', { max: 300 }), rLen(v, 2, 'ななめの辺', { max: 300 })),
};

/* ---- rho：ひし形 ---- */
function rhoJob(t: 'dd' | 'sd', a: Len, b: Len): Job {
  const dd = t === 'dd';
  if (!dd && N(b) >= 2 * N(a) - 1e-9) throw new UserError('対角線は、1辺の2倍より短くしてください。長いと、ひし形ができません');
  /* p：対角線 BD（よこ）、q：対角線 AC（たて）、s：1辺 */
  const p = dd ? a : b,
    hp = halfOf(p);
  const s0 = dd ? hypOf(halfOf(b), hp) : a,
    hq = dd ? halfOf(b) : legOf(s0, hp),
    q = dd ? b : lenOf(rmul(hq.v, rq(2)));
  const k = clamp(N(hq) / N(hp), 0.4, 1.35);
  const g: Geo = { P: { A: [0, k], B: [-1, 0], C: [0, -k], D: [1, 0], O: [0, 0] }, segs: ['AB', 'BC', 'CD', 'DA', 'AC', 'BD'], h: 224, names: 'ABCD', box: { y0: 24, y1: 24 } };
  const base = (): Fig => new Fig(g, { labs: dd ? {} : { AB: a.s }, names: 'ABCD', alt: dd ? `対角線 BD が ${T(a)}cm、AC が ${T(b)}cm のひし形 ABCD` : `1辺 ${T(a)}cm、対角線 BD が ${T(b)}cm のひし形 ABCD` });
  const goal = dd ? '1辺 $AB$ の長さを求める' : '対角線 $AC$ の長さと、面積を求める';
  return {
    text: dd ? `対角線が${T(a)}cm、${T(b)}cmのひし形の1辺` : `1辺${T(a)}cm、対角線${T(b)}cmのひし形`,
    ask: { text: dd ? `対角線 $BD$ が ${cm(a.s)}、$AC$ が ${cm(b.s)} のひし形 $ABCD$ がある。1辺の長さを求めよう。` : `1辺が ${cm(a.s)}、対角線 $BD$ が ${cm(b.s)} のひし形 $ABCD$ がある。対角線 $AC$ の長さと、面積を求めよう。` },
    start: goal,
    pic: () => base().at({}),
    solve() {
      const f = base(),
        o = steps();
      o.start([], { label: '問題の図', desc: 'ひし形は、4つの辺が等しい四角形', goal, fig: f.at({}) });
      f.look = f.mix({ names: 'ABCDO', angs: [{ a: 'AOB', right: true }] });
      o.add(say('2本の対角線は、まん中 $O$ で垂直に交わる'), {
        label: 'ひし形の性質を使う',
        goal: '直角三角形を見つける',
        desc: '$∠AOB=90°$ なので、$△ABO$ は、1辺 $AB$ が斜辺の直角三角形',
        quiz: quiz('ひし形の対角線は、どんな交わり方をする？', '垂直で、それぞれのまん中で交わる', [['まん中で交わるが、垂直とはかぎらない', 'それは、ふつうの平行四辺形の性質だよ'], ['垂直だが、まん中とはかぎらない', 'ひし形は、平行四辺形でもあるよ']]),
        why: why('なぜ、垂直に交わるの？', 'ひし形は、対角線 $AC$ で折ると**ぴったり重なる**。$B$ と $D$ が重なるので、$BD$ は $AC$ と垂直で、まん中で交わる。', [{ fig: f.at({ fills: [{ p: 'ABC', pen: 'a' }, { p: 'ADC', pen: 'c' }], tick: { BO: 1, OD: 1 } }), note: '左と右の三角形は、3組の辺が等しいので合同' }]),
        fig: f.at({ fills: [{ p: 'ABO', pen: 'b' }] }),
      });
      f.look = f.mix({ labs: dd ? { BO: hp.s, AO: hq.s } : { AB: a.s, BO: hp.s }, tick: dd ? { BO: 1, OD: 1, AO: 2, OC: 2 } : { BO: 1, OD: 1 } });
      o.add([...(dd ? [eq('BO', `[1/2]×${p.s}=${hp.s}`), eq('AO', `[1/2]×${q.s}=${hq.s}`)] : [eq('BO', `[1/2]×${p.s}=${hp.s}`)])], {
        label: '対角線を半分にする',
        goal: '直角三角形 $ABO$ の辺の長さを求める',
        desc: '$O$ は、対角線のまん中',
        quiz: chooseVal('$BO$ の長さは、どれ？', M(hp.s), [[M(p.s), 'それは、対角線全体の長さだよ'], [M(halfOf(hp).s), '対角線の、ちょうど半分だよ'], [M(lenOf(rmul(p.v, rq(2))).s), '$O$ は、対角線のまん中だよ']]),
        why: why('なぜ、半分になるの？', 'ひし形は平行四辺形でもあるので、対角線は**それぞれのまん中**で交わる。', [{ fig: f.at({}), note: '印が同じ所は、長さが等しい' }], '対角線の長さを、そのまま三平方の定理に入れないこと。'),
        fig: f.at({ fills: [{ p: 'ABO', pen: 'b' }] }),
        fresh: true,
      });
      f.look = f.mix({ tick: {} });
      const x = tri(o, f, dd ? { legs: ['BO', 'AO'], hyp: 'AB', v: { BO: hp, AO: hq }, label: '三平方の定理でAB', goal: '直角三角形 $ABO$ で、斜辺 $AB$ を求める' } : { legs: ['BO', 'AO'], hyp: 'AB', v: { BO: hp, AB: a }, label: '三平方の定理でAO', goal: '直角三角形 $ABO$ で、$AO$ を求める' });
      const nt = tripleNote(hp, hq, s0);
      const tail = nt ? `\n${nt}。` : '';
      if (dd) return o.done({ answer: `1辺 $${x.s}'cm'$`, check: `1辺は斜辺なので、対角線の半分の $${hp.s}$ や $${hq.s}$ より長いはず。1辺は${ap(N(x), N(hp), N(hq))}なので、合っている。${tail}`, doneGoal: 'ひし形の1辺が分かった！' });
      f.look = f.mix({ labs: { AO: x.s } });
      o.add(eq('AC', `2×${x.s}=${q.s}`), {
        label: '2倍して対角線に', goal: '対角線全体の長さにする', desc: '$O$ は $AC$ のまん中なので、$AC$ は $AO$ の2倍',
        quiz: chooseVal('対角線 $AC$ の長さは、どれ？', M(q.s), [[M(x.s), 'それは、対角線の半分 $AO$ の長さだよ'], [M(lenOf(rmul(x.v, rq(4))).s), '$AO$ の、ちょうど2つ分だよ']]),
        why: why('なぜ、2倍するの？', '三平方の定理で出したのは、直角三角形の辺 $AO$。**問題で聞かれている長さ**にもどす。', [{ fig: f.at({ tick: { AO: 2, OC: 2 } }), note: '$AO=OC$ なので、$AC$ は $AO$ の2つ分' }]), fig: f.at({ names: 'ABCD', labs: { AO: null, BO: null, AC: { v: q.s, pen: 'e' } }, more: [{ s: 'AC', pen: 'e', w: 3.4 }] }), fresh: true,
      });
      const ar = calcG(o, `[1/2]×${q.s}×${p.s}`, { label: '面積を求める', goal: 'ひし形の面積を求める', first: 'ひし形の面積は、対角線×対角線÷2', q: 'ひし形の面積は、どれ？', ng: [[`${q.s}×${p.s}`, 'それは、ひし形を囲む長方形の面積だよ'], [`${a.s}×${a.s}`, '1辺×1辺で求められるのは、正方形だよ']], fig: f.at({ names: 'ABCD', labs: { AO: null, BO: null, AB: null, AC: q.s, BD: p.s }, /* どの線の長さかが、色で分かるようにする */ more: [{ s: 'AC', pen: 'c', w: 3 }, { s: 'BD', pen: 'a', w: 3 }], fills: [{ p: 'ABCD', pen: 'b' }] }), why: why('なぜ、÷2 をするの？', 'ひし形は、対角線を2辺とする**長方形の、ちょうど半分**。', [{ fig: rhoBox(k) , note: '4すみの白い三角形は、中の4つの三角形と合同' }]) });
      return o.done({ answer: `$AC=${q.s}'cm'$、面積 $${ar.s}'cm'^2$`, check: `対角線の半分どうしで、$${nMx(sqOf(hp))}+${nMx(sqOf(hq))}=${nMx(sqOf(a))}$。1辺の2乗と同じになる。${tail}`, doneGoal: 'もう1本の対角線と、面積が分かった！' });
    },
  };
}
/** ひし形を、ちょうど囲む長方形 */
const rhoBox = (k: number): Scene => draw({ P: { A: [0, k], B: [-1, 0], C: [0, -k], D: [1, 0], E: [-1, k], F: [-1, -k], G: [1, -k], H: [1, k] }, segs: ['AB', 'BC', 'CD', 'DA', { s: 'AC', o: 0.5 }, { s: 'BD', o: 0.5 }], h: 200 }, { names: 'ABCD', help: ['EF', 'FG', 'GH', 'HE'], fills: [{ p: 'ABCD', pen: 'b' }], alt: 'ひし形 ABCD を、対角線と同じ長さのたてとよこの長方形で囲んだ図' });
const rho: Part1 = {
  kind: {
    k: 'rho', name: 'ひし形', group: G, sub: '1辺と対角線', form: '{a} が、\n順に {0} cm、{1} cm のひし形',
    f: [LF('1つめの長さ'), LF('2つめの長さ')],
    o: [{ name: '分かっているもの', items: [{ v: 'dd', t: '2本の対角線' }, { v: 'sd', t: '1辺と、1本の対角線' }] }],
    ex: [vals('rho', [8, 6], ['dd']), vals('rho', [6, 6], ['sd']), vals('rho', [4, 8], ['dd'])],
    note: '2本の対角線からは1辺、1辺と対角線からはもう1本の対角線と面積を求める',
    preview: (v) => rho.read(v).pic!(),
  },
  read: (v) => {
    const o = rOpt(v, 0, ['dd', 'sd']);
    return rhoJob(o, rLen(v, 0, o === 'dd' ? '1つめの対角線' : '1辺'), rLen(v, 1, o === 'dd' ? '2つめの対角線' : '対角線'));
  },
};

export const PLANE: Part1[] = [rect, sq, rho, eqt, iso, trap];
