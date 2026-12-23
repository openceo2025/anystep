/* 高さが等しい三角形：底辺の比が、そのまま面積の比になる。 */
import { rNum } from '../../kit/vals.ts';
import { backCheck, chooseR, chooseVal, ctr, easyStep, fr, LEN, nt, nv, nv2, Q, qadd, qdiv, qmul, R, ratioOf, rOpt, rRatios, Rt, rVal, steps, sum, times, unitStep, UserError, vals, vt, vu, vv, why, wrongVals, type Builder, type Job, type Part, type Quiz, type Rat, type Scene, type Val, type Vals } from './base.ts';
import { AKEY, RKEY, low2, pv, pvQ } from './flat.ts';
import { centroid, fanPts, lerpP, mesh, parts, type MeshO, type P2, type Pen } from './figs.ts';
import { whyHeight } from './whys.ts';

const G2 = '高さが等しい三角形';

/* ---- 「全体の何倍」のあとの、面積 ---- */
export const optVal = (v: Vals, i: number, name: string): Val | null => (v.f[i]?.length ? rVal(v.f[i], name) : null);
export function areaStep(b: Builder, o: { whole: Val; k: Rat; wholeName: string; name: string; ng?: readonly (readonly [Rat, string])[]; fig: (g: string) => Scene }): Val {
  const got = times(o.whole, o.k),
    sp = o.wholeName.endsWith('$') ? ' ' : '';
  b.add([ctr(`${vv(o.whole)}×${nv2(o.k)}=${vu(got, 'cm2')}`)], {
    label: '面積を求める',
    goal: '全体の面積に、何倍かをかける',
    desc: `${o.wholeName}${sp}の $${vu(o.whole, 'cm2')}$ の $${nv2(o.k)}$ 倍で $${vu(got, 'cm2')}$`,
    quiz: chooseVal(`${o.name} の面積は、どれ？`, `$${vu(got, 'cm2')}$`, wrongVals(got, 'cm2', [...(o.ng ?? []), [qdiv(o.whole.q, Q(o.k.d)), `分子の $${o.k.n}$ も、わすれずにかけよう`], [qmul(o.whole.q, Q(o.k.d - o.k.n, o.k.d)), 'それは、のこりの部分の面積だよ'], [o.whole.q, `それは、${o.wholeName}${sp}の面積だよ。何倍かをかけよう`], [qmul(got.q, o.k), 'かけるのは、1回だけだよ']])),
    fig: o.fig(vu(got, 'cm2')),
    fresh: true,
  });
  return got;
}

/* ---- BC の上に D ---- */
type Tri3 = 'abd' | 'adc' | 'abc';
const T3: Record<Tri3, string> = { abd: '△ABD', adc: '△ADC', abc: '△ABC' };
const BASE3: Record<Tri3, string> = { abd: 'BD', adc: 'DC', abc: 'BC' };
const P3: Record<Tri3, Pen> = { abd: 'a', adc: 'b', abc: 'd' };
const sameHigh = (): Quiz => ({
  q: '$△ABD$ と $△ADC$ で、同じ長さなのは？',
  ok: '高さ（$A$ から直線 $BC$ まで）',
  ng: [
    { a: '底辺（$BD$ と $DC$）', why: '$BD$ と $DC$ は、同じとはかぎらないよ。頂点 $A$ から下ろした線を見よう' },
    { a: '辺 $AB$ と 辺 $AC$', why: '左右の辺の長さは、同じとはかぎらないよ' },
  ],
});
function readBd(v: Vals): Job {
  const r = rRatios(v, [0, 1], 'BD:DC の比'),
    val = rVal(v.f[2], '面積'),
    ks = ['abd', 'adc', 'abc'] as const,
    k1 = rOpt(v, 0, ks),
    k2 = rOpt(v, 1, ks);
  if (k1 === k2) throw new UserError('わかっている面積と、求める面積が同じです。ちがう三角形をえらんでください');
  const [p, q] = r.n,
    N: Record<Tri3, number> = { abd: p, adc: q, abc: p + q };
  const pts = fanPts(p, q);
  const F = (o: { hi?: boolean; tags?: boolean; hot?: Tri3; got?: string; marks?: string[]; glow?: Tri3 }): Scene =>
    mesh({
      pts,
      segs: ['AB', 'BC', 'AC', 'AD'],
      fills: (['abd', 'adc'] as const).map((k) => ({ p: k.toUpperCase(), pen: P3[k], fill: !o.hot || o.hot === k || o.hot === 'abc' ? 0.26 : 0.08, hot: o.hot === k || o.hot === 'abc' })),
      high: o.hi ? [{ from: 'A', to: 'BC' }] : [],
      glow: o.glow ? [{ s: BASE3[o.glow], pen: P3[o.glow] }] : [],
      marks: [
        { s: 'BD', v: (o.marks ?? [String(p), String(q)])[0], from: 'A', pen: 'c' },
        { s: 'DC', v: (o.marks ?? [String(p), String(q)])[1], from: 'A', pen: 'c' },
      ],
      tags: o.tags ? [{ at: 'ABD', n: p, pen: 'a' }, { at: 'ADC', n: q, pen: 'b' }] : [],
      legend: (['abd', 'adc', 'abc'] as const).map((k) => (o.tags || k === k1 || k === k2) && { id: k, name: T3[k], pen: P3[k], n: o.tags ? N[k] : undefined, ...(k === k1 ? { v: vu(val, 'cm2') } : k === k2 ? { v: o.got ?? '"?"' } : {}) }),
      h: 190,
      alt: '三角形 ABC の辺 BC の上に点 D があり、A と D を結んだ図',
    });
  return {
    text: `BD：DC＝${Rt(r.raw)}、${T3[k1]}＝${vt(val)}cm²→${T3[k2]}`,
    ask: { text: `$△ABC$ の辺 $BC$ の上に点 $D$ があり、$BD:DC=${R(r.raw)}$。\n$${T3[k1]}$ の面積が $${vu(val, 'cm2')}$ のとき、$${T3[k2]}$ の面積を求めよう。` },
    start: `${T3[k2]} の面積を求める`,
    solve() {
      const b = steps();
      b.start([ctr(`BD:DC=${R(r.raw)}`)], { label: '問題の図', desc: '線分 $AD$ で、2つの三角形に分かれている', goal: `${T3[k2]} の面積を求める`, fig: F({ marks: r.raw.map(nv) }) });
      if (!r.easy) easyStep(b, r, { L: 'BD:DC', name: 'BD:DC の比', fig: F({}) });
      b.add([ctr(`△ABD:△ADC=BD:DC=${p}:${q}`)], {
        label: '底辺の比で、面積の比',
        goal: '高さが同じことを使って、面積の比を求める',
        desc: `2つの三角形は、$BD$ と $DC$ を底辺とみると、高さが同じ。だから面積の比は、底辺の比と同じ $${p}:${q}$`,
        why: whyHeight(p, q),
        quiz: [sameHigh(), ...chooseR('$△ABD$ と $△ADC$ の面積の比は？', [p, q], [[[p * p, q * q], '2乗するのは、相似な図形のとき。この2つは、相似ではないよ'], [[q, p], '順番が逆になっているよ'], [[p, p + q], '$p+q$ にあたるのは $△ABC$ 全体だよ'.replace('$p+q$', `$${p + q}$`)]])],
        fig: F({ hi: true, tags: k1 !== 'abc' && k2 !== 'abc' }),
      });
      if (k1 === 'abc' || k2 === 'abc')
        b.add([ctr(`△ABC=${p}+${q}=${p + q}`)], {
          label: '全体の比の数を求める',
          goal: '△ABC が、比のいくつにあたるかを求める',
          desc: `$△ABD$ が $${p}$、$△ADC$ が $${q}$ だから、合わせた $△ABC$ は $${p + q}$`,
          why: why('なぜ、たすの？', `$△ABC$ は、2つの三角形を**合わせたもの**だから。底辺で見ても $BC$ は $${p}+${q}=${p + q}$。`, [{ play: [F({ hot: 'abd', glow: 'abd' }), F({ hot: 'adc', glow: 'adc' }), F({ hot: 'abc', glow: 'abc' })], note: '左、右、全体' }], `$${Math.max(p, q)}$ が全体、とかんちがいしないように。`),
          quiz: chooseVal('$△ABC$ 全体は、比のいくつにあたる？', `$${p + q}$`, [[`$${Math.max(p, q)}$`, 'それは、片方の三角形だけの数だよ'], [`$${p * q}$`, 'かけるのではなく、合わせよう'], [`$${(p + q) ** 2}$`, '2乗はしないよ。2つを合わせるだけ'], [`$${p + q + 1}$`, 'たし算を、もう一度たしかめよう']]),
          fig: F({ tags: true, hot: 'abc' }),
          fresh: true,
        });
      const got = unitStep(b, {
        from: { name: `$${T3[k1]}$ の面積`, n: N[k1], v: val },
        to: { name: `$${T3[k2]}$ の面積`, n: N[k2] },
        unit: 'cm2',
        what: '面積',
        ng: [[qmul(val.q, Q(N[k2] ** 2, N[k1] ** 2)), '2乗するのは、相似な図形のときだよ'], k1 === 'abc' && [qmul(val.q, k2 === 'abd' ? Q(p, q) : Q(q, p)), 'わかっているのは、$△ABC$ 全体の面積だよ']],
        figs: (s, _o, g) => F({ tags: true, hot: s === 'one' ? k1 : k2, ...(s === 'got' ? { got: vu(g, 'cm2') } : {}) }),
      });
      return b.done({ answer: `$${vu(got, 'cm2')}$`, check: backCheck(val, got, low2(N[k1], N[k2])), doneGoal: '面積が求められた！' });
    },
  };
}

/* ---- BC の上に D、E ---- */
const T5 = { abd: 'ABD', ade: 'ADE', aec: 'AEC', abe: 'ABE', adc: 'ADC' } as const;
function readBc3(v: Vals): Job {
  const r = rRatios(v, [0, 1, 2], 'BD:DE:EC の比', 30),
    val = rVal(v.f[3], '△ABC の面積'),
    k = rOpt(v, 0, ['abd', 'ade', 'aec', 'abe', 'adc'] as const);
  const [p, q, s] = r.n,
    n = p + q + s,
    N = { abd: p, ade: q, aec: s, abe: p + q, adc: q + s }[k],
    T = T5[k];
  const base = { abd: 'BD', ade: 'DE', aec: 'EC', abe: 'BE', adc: 'DC' }[k];
  const A: P2 = [92, 168],
    B: P2 = [16, 40],
    C: P2 = [210, 40],
    f = parts([p, q, s], 0.18);
  const pts = { A, B, C, D: lerpP(B, C, f[0]), E: lerpP(B, C, f[0] + f[1]) };
  const F = (o: { hi?: boolean; tags?: boolean; hot?: boolean; all?: boolean; got?: string; marks?: string[]; glow?: string }): Scene =>
    mesh({
      pts,
      segs: ['AB', 'BC', 'AC', 'AD', 'AE'],
      fills: o.all ? [{ p: 'ABC', pen: 'd', hot: true }] : [{ p: T, pen: 'a', fill: 0.3, hot: o.hot }],
      high: o.hi ? [{ from: 'A', to: 'BC' }] : [],
      glow: o.glow ? [{ s: o.glow, pen: 'a' }] : [],
      /* 小数や分数は横に長いので、点の名前の下までさげる */
      marks: ['BD', 'DE', 'EC'].map((x, i) => ({ s: x, v: (o.marks ?? r.n.map(String))[i], from: 'A', pen: 'c' as const, d: o.marks?.some((t) => t.length > 2) ? 29 : 13 })),
      tags: o.tags ? ['ABD', 'ADE', 'AEC'].map((x, i) => ({ at: ((g: P2): P2 => [g[0], g[1] - 14])(centroid([...x].map((c) => pts[c as keyof typeof pts]))), id: `t${x}`, n: r.n[i] })) : [],
      legend: [
        { id: 'w', name: '△ABC', pen: 'd', v: vu(val, 'cm2'), n: o.tags ? n : undefined },
        { id: 'x', name: `△${T}`, pen: 'a', v: o.got ?? '"?"', n: o.tags ? N : undefined },
      ],
      h: 190,
      alt: '三角形 ABC の辺 BC の上に点 D、E があり、頂点 A と結んだ図',
    });
  return {
    text: `BD：DE：EC＝${Rt(r.raw)}、△ABC＝${vt(val)}→△${T}`,
    ask: { text: `$△ABC$ の辺 $BC$ の上に、$B$ に近いほうから点 $D$、$E$ があり、$BD:DE:EC=${R(r.raw)}$。\n$△ABC$ の面積が $${vu(val, 'cm2')}$ のとき、$△${T}$ の面積を求めよう。` },
    start: `△${T} の面積を求める`,
    solve() {
      const b = steps();
      b.start([ctr(`BD:DE:EC=${R(r.raw)}`)], { label: '問題の図', desc: 'どの三角形も、頂点が $A$、底辺が直線 $BC$ の上にある', goal: `△${T} の面積を求める`, fig: F({ marks: r.raw.map(nv) }) });
      if (!r.easy) easyStep(b, r, { L: 'BD:DE:EC', name: 'BD:DE:EC の比', fig: F({}) });
      b.add([ctr(`△ABD:△ADE:△AEC=${R(r.n)}`)], {
        label: '底辺の比で、面積の比',
        goal: '高さが同じことを使って、面積の比を求める',
        desc: `頂点 $A$ からの高さが、3つとも同じ。だから面積の比は、底辺の比と同じ $${R(r.n)}$`,
        why: whyHeight(p, q, [F({ hi: true }), F({ hi: true, glow: 'BD' }), F({ hi: true, glow: 'DE' }), F({ hi: true, glow: 'EC' })], '赤い点線が、3つの三角形に共通の高さ'),
        quiz: [{ q: '3つの三角形の面積の比は、何の比と同じ？', ok: '底辺の比 $BD:DE:EC$', ng: [{ a: '$BD$、$DE$、$EC$ を、それぞれ2乗した比', why: '2乗するのは、相似な図形のとき。この3つは、形がちがうよ' }, { a: '$AB:AD:AE$', why: '面積は「底辺 × 高さ ÷ 2」。高さが同じだから…？' }] }],
        fig: F({ hi: true }),
      });
      const want = N === n ? '' : k === 'abe' ? `${p}+${q}=${N}` : k === 'adc' ? `${q}+${s}=${N}` : '';
      b.group({
        label: '比の数を、図に書きこむ',
        goal: '全体と、求める三角形の、比の数を求める',
        desc: `全体は $${r.n.join('+')}=${n}$、$△${T}$ は $${N}$`,
        quiz: chooseR(`図の比の数のまま書くと、$△${T}$ と $△ABC$ の面積の比は？`, [N, n], [[[N, n - N], 'あとの数は、のこりの部分だよ。くらべるのは $△ABC$ 全体'], [[N * N, n * n], '2乗するのは、相似な図形のときだよ'], [[n - N, n], `底辺 $${base}$ は、比のいくつ分かな？`], [[1, 3], '3つに分かれていても、同じ大きさとはかぎらないよ'], [[N, n + 1], '全体の数を、もう一度たしてみよう']]),
      });
      b.step([ctr(`△ABC=${r.n.join('+')}=${n}`)], { label: '全体の比の数を求める', desc: `底辺 $BC$ は、$${r.n.join('+')}=${n}$`, why: why('なぜ、全体を '.concat(`${n} とみるの？`), `底辺 $BC$ を、同じ長さの $${n}$ 個に分けたとみる。$A$ と結ぶと、**同じ面積の小さい三角形が $${n}$ 個**できる。`, [{ fig: slices(n, r.n) }]), fig: F({ tags: true, all: true }), fresh: true });
      b.step([ctr(want ? `△${T}=${want}` : `△${T}=${N}`)], { label: '求める部分の比の数', desc: `$△${T}$ の底辺は $${base}$ で、比の $${N}$`, fig: F({ tags: true, hot: true, glow: base }), fresh: true });
      const got = unitStep(b, {
        from: { name: '$△ABC$ の面積', n, v: val },
        to: { name: `$△${T}$ の面積`, n: N },
        unit: 'cm2',
        what: '面積',
        ng: [[qmul(val.q, Q(N * N, n * n)), '2乗するのは、相似な図形のときだよ'], [qdiv(val.q, Q(3)), '3つに分かれていても、同じ大きさとはかぎらないよ'], [qmul(val.q, Q(n - N, n)), 'それは、のこりの部分の面積だよ']],
        figs: (st, _o, g) => F({ tags: true, all: st === 'one', hot: st === 'got', ...(st === 'got' ? { got: vu(g, 'cm2') } : {}) }),
      });
      return b.done({ answer: `$${vu(got, 'cm2')}$`, check: `のこりの部分は比の $${n - N}$ で $${vu(times(val, Q(n - N, n)), 'cm2')}$。合わせると $${vu(val, 'cm2')}$ にもどる！`, doneGoal: '面積が求められた！' });
    },
  };
}
/** 底辺を同じ長さに分けて、頂点と結んだ図 */
export function slices(n: number, cut: readonly number[]): Scene {
  const A: P2 = [140, 158],
    B: P2 = [40, 30],
    C: P2 = [287, 30],
    m = Math.min(n, 24);
  const pts: Record<string, P2> = { A, B, C };
  const pens: Pen[] = ['a', 'b', 'c'];
  let at = 0;
  const fills = n <= 24 ? cut.map((c, i): { p: string; pen: Pen } => {
    pts[String(i * 2)] = lerpP(B, C, at / n);
    at += c;
    pts[String(i * 2 + 1)] = lerpP(B, C, at / n);
    return { p: `A${i * 2}${i * 2 + 1}`, pen: pens[i] };
  }) : [];
  return mesh({ pts, names: 'ABC', segs: ['AB', 'BC', 'AC'], fills, extra: Array.from({ length: m - 1 }, (_, i) => ({ k: 'seg' as const, id: `z${i}`, a: A, b: lerpP(B, C, (i + 1) / m), w: 1.1, pen: 'g' as const })), h: 176, alt: `三角形の底辺を等しい長さに分けて、頂点と結んだ図` });
}

/* ---- 面積 → 底辺の比 ---- */
function readBdInv(v: Vals): Job {
  const x = rVal(v.f[0], '△ABD の面積'),
    y = rVal(v.f[1], '△ADC の面積'),
    l = rNum(v.f[2], 'BC の長さ', LEN);
  if (x.pi || y.pi) throw new UserError('三角形の面積には、π をつけないでください');
  const r = ratioOf([x.q, y.q], '面積の比'),
    [p, q] = r.n,
    n = p + q,
    pts = fanPts(p, q);
  const F = (o: { hi?: boolean; tags?: boolean; marks?: [string, string]; glow?: string; got?: string }): Scene =>
    mesh({
      pts,
      segs: ['AB', 'BC', 'AC', 'AD'],
      fills: [
        { p: 'ABD', pen: 'a' },
        { p: 'ADC', pen: 'b' },
      ],
      high: o.hi ? [{ from: 'A', to: 'BC' }] : [],
      glow: o.glow ? [{ s: o.glow, pen: 'c' }] : [],
      marks: o.marks ? [{ s: 'BD', v: o.marks[0], from: 'A', pen: 'c' }, { s: 'DC', v: o.marks[1], from: 'A', pen: 'c' }] : [],
      tags: o.tags ? [{ at: 'ABD', n: p, pen: 'a' }, { at: 'ADC', n: q, pen: 'b' }] : [],
      legend: [
        { id: 'a', name: '△ABD', v: vu(x, 'cm2'), pen: 'a' },
        { id: 'b', name: '△ADC', v: vu(y, 'cm2'), pen: 'b' },
        { id: 'c', name: `BC=${nv(l)}'cm'`, pen: 'c' },
        { id: 'd', name: `BD=${o.got ?? '"?"'}`, pen: 'c' },
      ],
      h: 190,
      alt: '三角形 ABC の辺 BC の上に点 D があり、三角形 ABD と ADC に分かれた図',
    });
  return {
    text: `△ABD${nt(x.q)}、△ADC${nt(y.q)}cm²、BC${nt(l)}cm→BD`,
    ask: { text: `$△ABC$ の辺 $BC$ の上に点 $D$ がある。$△ABD$ の面積は $${vu(x, 'cm2')}$、$△ADC$ の面積は $${vu(y, 'cm2')}$、$BC=${nv(l)}'cm'$。\n$BD:DC$ と、$BD$ の長さを求めよう。` },
    start: 'BD:DC と、BD の長さを求める',
    solve() {
      const b = steps();
      b.start([ctr(`△ABD=${vu(x, 'cm2')},"  "△ADC=${vu(y, 'cm2')}`)], { label: '問題の図', desc: 'わかっているのは面積。求めるのは、底辺の比と長さ', goal: 'BD:DC と、BD の長さを求める', fig: F({}) });
      b.add([ctr(`BD:DC=△ABD:△ADC=${vv(x)}:${vv(y)}`)], {
        label: '底辺の比は、面積の比',
        goal: '高さが同じことを使って、底辺の比を求める',
        desc: '頂点 $A$ からの高さが同じ。だから、底辺の比は、面積の比と同じ',
        why: whyHeight(p, q),
        quiz: [sameHigh()],
        fig: F({ hi: true }),
      });
      if (!r.easy) easyStep(b, r, { L: 'BD:DC', name: 'BD:DC の比', fig: F({ tags: true, marks: [String(p), String(q)] }) });
      const got = times({ q: l, pi: false }, Q(p, n));
      b.group({
        label: 'BD の長さを求める',
        goal: 'BC の長さを、比で分ける',
        desc: `$BC$ は比の $${p}+${q}=${n}$。$BD$ はそのうちの $${p}$ で $${vu(got, 'cm')}$`,
        quiz: chooseVal('$BD$ の長さは、どれ？', `$${vu(got, 'cm')}$`, wrongVals(got, 'cm', [[qmul(l, Q(p, q)), `$BC$ は、比の $${q}$ ではなく、全体だよ`], [qmul(l, Q(q, n)), 'それは $DC$ の長さだよ'], [qdiv(l, Q(2)), '半分とはかぎらないよ。比を使おう'], [qdiv(l, Q(n)), 'それは、比の $1$ にあたる長さだよ'], [qadd(got.q, Q(1)), '計算を、もう一度たしかめよう']])),
      });
      b.step([ctr(`BC=${p}+${q}=${n}`)], { label: 'BC の比の数を求める', desc: `$BC$ 全体は、比の $${n}$ にあたる`, why: why('なぜ、合わせた数でわるの？', `$BC$ は、比の $${p}$ の部分と $${q}$ の部分を合わせたもの。同じ長さの $${n}$ 個に分けたうちの、$${p}$ 個分が $BD$。`, [{ fig: slices(n, r.n) }]), fig: F({ tags: true, marks: [String(p), String(q)], glow: 'BC' }), fresh: true });
      b.step([ctr(`BD=${nv(l)}×[${p}/${n}]=${vu(got, 'cm')}`)], { label: 'BD の長さを計算する', desc: `$BD$ は、$BC$ の $[${p}/${n}]$ 倍`, fig: F({ tags: true, marks: [String(p), String(q)], glow: 'BD', got: vu(got, 'cm') }), fresh: true });
      const dc = times({ q: l, pi: false }, Q(q, n));
      return b.done({ answer: `$BD:DC=${p}:${q}$、$BD=${vu(got, 'cm')}$`, check: `$DC$ は $${nv(l)}-${nv(got.q)}=${vu(dc, 'cm')}$。$${nv(got.q)}:${nv(dc.q)}$ は、面積の比 $${vv(x)}:${vv(y)}$ と同じ比になっている！`, doneGoal: 'BD:DC と BD が求められた！' });
    },
  };
}

/* ---- AD の上に E（2回使う） ---- */
const EK = ['abe', 'bde', 'ace', 'dce', 'bce'] as const;
type Ek = (typeof EK)[number];
const EN: Record<Ek, string> = { abe: 'ABE', bde: 'BDE', ace: 'ACE', dce: 'DCE', bce: 'BCE' };
function readBase(v: Vals): Job {
  const r = rRatios(v, [0, 1], 'BD:DC の比', 20),
    u = rRatios(v, [2, 3], 'AE:ED の比', 20),
    k = rOpt(v, 0, EK),
    val = optVal(v, 4, '△ABC の面積');
  const [p, q] = r.n,
    [m, n] = u.n,
    T = EN[k];
  const pts = fanPts(p, q, m, n);
  const left = k === 'abe' || k === 'bde',
    big = left ? 'ABD' : 'ADC',
    vtxOf = left ? 'B' : 'C';
  const k1 = k === 'bce' ? Q(1) : left ? Q(p, p + q) : Q(q, p + q),
    top = k === 'abe' || k === 'ace',
    k2 = k === 'bce' ? Q(n, m + n) : top ? Q(m, m + n) : Q(n, m + n),
    K = qmul(k1, k2);
  const other: Ek = left ? (top ? 'bde' : 'abe') : top ? 'dce' : 'ace';
  const F = (o: { big?: boolean; hot?: boolean; high?: { from: string; to: string }[]; glow?: MeshO['glow']; raw?: boolean; got?: string; n?: string; both?: boolean }): Scene =>
    mesh({
      pts,
      segs: ['AB', 'BC', 'AC', 'AD', 'BE', 'CE'],
      fills: [o.big && { p: big, pen: 'b', fill: 0.18, hot: true }, o.both && { p: 'ABC', pen: 'd', fill: 0.12, hot: true }, { p: T, pen: 'a', fill: 0.3, hot: o.hot }],
      high: o.high ?? [],
      glow: o.glow ?? [],
      marks: [
        { s: 'BD', v: o.raw ? nv(r.raw[0]) : String(p), from: 'A', pen: 'c' },
        { s: 'DC', v: o.raw ? nv(r.raw[1]) : String(q), from: 'A', pen: 'c' },
        /* AE のまわりは、頂点 A に近くてせまい。BD と DC の広いほうに、少し E へよせて書く */
        { s: 'AE', v: o.raw ? nv(u.raw[0]) : String(m), from: p >= q ? 'C' : 'B', pen: 'e', d: 12, at: 0.62 },
        { s: 'ED', v: o.raw ? nv(u.raw[1]) : String(n), from: 'C', pen: 'e', d: 13 },
      ],
      legend: [val && { id: 'w', name: '△ABC', pen: 'd', v: vu(val, 'cm2') }, { id: 'x', name: `△${T}`, pen: 'a', v: o.got ?? o.n ?? '"?"' }],
      nameAt: { E: [left ? 11 : 11, -6] },
      h: 190,
      alt: '三角形 ABC の辺 BC の上に点 D、線分 AD の上に点 E があり、B と E、C と E を結んだ図',
    });
  const eg = `"△ABC の "${nv2(K)}"倍"`;
  return {
    text: `BD：DC＝${Rt(r.raw)}、AE：ED＝${Rt(u.raw)}→△${T}`,
    ask: { text: `$△ABC$ の辺 $BC$ の上に点 $D$、線分 $AD$ の上に点 $E$ がある。$BD:DC=${R(r.raw)}$、$AE:ED=${R(u.raw)}$。\n${val ? `$△ABC$ の面積が $${vu(val, 'cm2')}$ のとき、$△${T}$ の面積を求めよう。` : `$△${T}$ の面積は、$△ABC$ の何倍？`}` },
    start: `△${T} が、△ABC の何倍かを求める`,
    solve() {
      const b = steps();
      b.start([ctr(`BD:DC=${R(r.raw)},"  "AE:ED=${R(u.raw)}`)], { label: '問題の図', desc: `青い $△${T}$ が、全体のどれだけかを考える`, goal: `△${T} が、△ABC の何倍かを求める`, fig: F({ raw: true }) });
      if (!r.easy) easyStep(b, r, { L: 'BD:DC', name: 'BD:DC の比', fig: F({}) });
      if (!u.easy) easyStep(b, u, { L: 'AE:ED', name: 'AE:ED の比', fig: F({}) });
      if (k === 'bce') {
        b.add([ctr(`△BCE=${nv2(k2)}△ABC`)], {
          label: '底辺が同じ三角形でくらべる',
          goal: '底辺 BC が共通なことを使う',
          desc: `$△ABC$ と $△BCE$ は、底辺 $BC$ が同じ。高さの比は $AD:ED=${m + n}:${n}$ だから、$[${n}/${m + n}]$ 倍`,
          why: why('なぜ、高さの比が AD:ED になるの？', '$A$ と $E$ から $BC$ に垂線を下ろすと、**相似な直角三角形**ができる。だから、高さの比は $AD:ED$ と同じ。', [{ play: [F({ high: [{ from: 'A', to: 'BC' }] }), F({ hot: true, high: [{ from: 'A', to: 'BC' }, { from: 'E', to: 'BC' }] })], note: '赤い2本が、2つの三角形の高さ' }, { lines: [ctr(`△BDE+△DCE=[${n}/${m + n}]△ABD+[${n}/${m + n}]△ADC`), ctr(`=[${n}/${m + n}]△ABC`)], note: '左右に分けて考えても、同じになる' }], '$BD:DC$ の比は、この問題では使わなくてよい。'),
          quiz: chooseVal('$△BCE$ は、$△ABC$ の何倍？', `$${nv2(k2)}$`, [[`$[${m}/${m + n}]$`, '$BC$ から遠いほうの $AE$ ではなく、近いほうの $ED$ が高さにあたるよ'], [`$${fr(n, m)}$`, `$AD$ 全体は $${m}+${n}=${m + n}$ だよ`], [`$[${n * n}/${(m + n) ** 2}]$`, '2乗するのは、相似な図形のときだよ']]),
          fig: F({ hot: true, high: [{ from: 'A', to: 'BC' }, { from: 'E', to: 'BC' }], n: eg }),
        });
      } else {
        const [bs, ot] = left ? [p, q] : [q, p];
        b.add([ctr(`△${big}=${nv2(k1)}△ABC`)], {
          label: `△ABC と △${big}`,
          goal: '全体を1とみて、まず大きく分ける',
          desc: `底辺の比は $${left ? 'BD' : 'DC'}:BC=${bs}:${p + q}$。高さが同じなので、$△${big}$ は $△ABC$ の $${nv2(k1)}$ 倍`,
          why: whyHeight(p, q),
          quiz: chooseVal(`$△${big}$ は、$△ABC$ の何倍？`, `$${nv2(k1)}$`, [[`$${fr(bs, ot)}$`, `$${ot}$ は、もう一方の部分。$BC$ 全体は、いくつかな？`], [`$[${ot}/${p + q}]$`, `$△${big}$ の底辺は、どこからどこまで？`], [`$[${bs * bs}/${(p + q) ** 2}]$`, '2乗するのは、相似な図形のときだよ']]),
          fig: F({ big: true, high: [{ from: 'A', to: 'BC' }], glow: [{ s: left ? 'BD' : 'DC', pen: 'b' }] }),
        });
        const [ws, wo] = top ? [m, n] : [n, m];
        b.add([ctr(`△${T}=${nv2(k2)}△${big}`)], {
          label: `△${big} と △${T}`,
          goal: '向きを変えて、AD を底辺とみる',
          desc: `今度は、底辺を直線 $AD$ の上にとる。$${top ? 'AE' : 'ED'}:AD=${ws}:${m + n}$ だから、$△${T}$ は $△${big}$ の $${nv2(k2)}$ 倍`,
          why: why('なぜ、AD を底辺にするの？', `$△${T}$ と $△${EN[other]}$ は、底辺が直線 $AD$ の上にあって、**頂点 $${vtxOf}$ が共通**。だから高さが同じになる。`, [{ play: [F({}), F({ high: [{ from: vtxOf, to: 'AD' }] }), F({ hot: true, high: [{ from: vtxOf, to: 'AD' }], glow: [{ s: top ? 'AE' : 'ED', pen: 'a' }] })], note: `赤い点線が、$${vtxOf}$ からの共通の高さ` }], '底辺は、下にある辺とはかぎらない。どの辺を底辺にしてもよい。'),
          quiz: chooseVal(`$△${T}$ は、$△${big}$ の何倍？`, `$${nv2(k2)}$`, [[`$${fr(ws, wo)}$`, `$${wo}$ は、もう一方の部分。$AD$ 全体は、いくつかな？`], [`$[${wo}/${m + n}]$`, `$△${T}$ の底辺は、$AE$ と $ED$ のどちらかな？`], [`$[${bs}/${p + q}]$`, `それは $△${big}$ が全体の何倍か、の数だよ`]]),
          fig: F({ big: true, hot: true, high: [{ from: vtxOf, to: 'AD' }], glow: [{ s: top ? 'AE' : 'ED', pen: 'a' }] }),
        });
        b.group({
          label: '2つの倍率をかける',
          goal: `△${T} が、△ABC の何倍かを求める`,
          desc: `$${nv2(k1)}$ 倍の、そのまた $${nv2(k2)}$ 倍で $${nv2(K)}$ 倍`,
          quiz: chooseVal(`$△${T}$ は、$△ABC$ の何倍？`, `$${nv2(K)}$`, [[`$${nv2(qadd(k1, k2))}$`, 'たすと、大きくなってしまうよ。「何倍の、そのまた何倍」はかけ算'], [`$[${k1.n + k2.n}/${k1.d + k2.d}]$`, '分子どうし、分母どうしは、たさずにかけよう'], [`$${nv2(k1)}$`, `それは $△${big}$ の大きさだよ`], [`$${nv2(k2)}$`, `それは $△${big}$ の何倍か、の数だよ`]]),
        });
        b.step([ctr(`△${T}=${nv2(k2)}×${nv2(k1)}△ABC`)], { label: '式をつなげる', desc: `$△${big}$ を、$${nv2(k1)}△ABC$ におきかえる`, why: why('なぜ、かけ算になるの？', `「全体の $${nv2(k1)}$」の中の、「さらに $${nv2(k2)}$」だから、**かけ算**になる。`, [{ play: [F({ both: true }), F({ big: true }), F({ big: true, hot: true })], note: `全体 → $${nv2(k1)}$ 倍 → そのまた $${nv2(k2)}$ 倍` }]), fig: F({ both: true, hot: true }) });
        b.step([ctr(`△${T}=${nv2(K)}△ABC`)], { label: 'かけ算をする', desc: `$${nv2(k2)}×${nv2(k1)}=${nv2(K)}$`, fig: F({ hot: true, n: eg }) });
      }
      const got = val && areaStep(b, { whole: val, k: K, wholeName: '$△ABC$', name: `$△${T}$`, ng: k === 'bce' ? [] : [[qmul(val.q, k1), `それは $△${big}$ の面積だよ。さらに $${nv2(k2)}$ 倍しよう`]], fig: (g) => F({ hot: true, got: g }) });
      /* たしかめ：ほかの部分もぜんぶ合わせると、1 になる */
      const D = (p + q) * (m + n),
        ns = [p * m, p * n, q * m, q * n];
      return b.done({
        answer: `${got ? `$${vu(got, 'cm2')}$（$△ABC$ の $${nv2(K)}$ 倍）` : `$${nv2(K)}$ 倍（$△${T}:△ABC=${K.n}:${K.d}$）`}`,
        check: `$△ABC$ を $${D}$ とみると、4つの三角形 $ABE$、$BDE$、$ACE$、$DCE$ は $${ns.join('、')}$。たすと $${sum(ns)}$ で、全体と合っている！`,
        doneGoal: val ? '面積が求められた！' : '何倍かが求められた！',
      });
    },
  };
}

/* ---- 角を1つ共有する三角形 ---- */
function readTwo(v: Vals): Job {
  const r = rRatios(v, [0, 1], 'AD:DB の比', 20),
    u = rRatios(v, [2, 3], 'AE:EC の比', 20),
    k = rOpt(v, 0, ['ade', 'dbce'] as const),
    val = optVal(v, 4, '△ABC の面積');
  const [p, q] = r.n,
    [m, n] = u.n,
    k1 = Q(m, m + n),
    k2 = Q(p, p + q),
    K = qmul(k1, k2),
    rest = Q(K.d - K.n, K.d),
    want = k === 'ade' ? K : rest;
  const A: P2 = [98, 166],
    B: P2 = [20, 24],
    C: P2 = [204, 24];
  const f1 = parts([p, q], 0.25)[0],
    f2 = parts([m, n], 0.25)[0];
  const pts = { A, B, C, D: lerpP(A, B, f1), E: lerpP(A, C, f2) };
  const T = k === 'ade' ? '$△ADE$' : '四角形 $DBCE$',
    Tm = k === 'ade' ? '△ADE' : '"四角形"DBCE';
  const F = (o: { be?: boolean; f?: 'abe' | 'ade' | 'rest' | 'abc'; hot?: boolean; high?: { from: string; to: string }[]; glow?: MeshO['glow']; raw?: boolean; got?: string }): Scene =>
    mesh({
      pts,
      segs: ['AB', 'BC', 'AC', 'DE', ...(o.be ? ["BE'"] : [])],
      fills: [
        (o.f === 'abe' || (o.f === 'ade' && o.be)) && { p: 'ABE', pen: 'b', fill: 0.18, hot: o.f === 'abe' },
        o.f === 'abc' && { p: 'ABC', pen: 'd', fill: 0.14, hot: true },
        o.f === 'rest' || (!o.f && k === 'dbce') ? { p: 'DBCE', pen: 'c', fill: 0.26, hot: o.f === 'rest' } : (o.f === 'ade' || o.f === 'abc' || !o.f) && { p: 'ADE', pen: 'a', fill: 0.28, hot: o.f === 'ade' },
      ],
      high: o.high ?? [],
      glow: o.glow ?? [],
      marks: [
        { s: 'AD', v: o.raw ? nv(r.raw[0]) : String(p), from: 'C', pen: 'c', d: 15 },
        { s: 'DB', v: o.raw ? nv(r.raw[1]) : String(q), from: 'C', pen: 'c', d: 15 },
        { s: 'AE', v: o.raw ? nv(u.raw[0]) : String(m), from: 'B', pen: 'e', d: 15 },
        { s: 'EC', v: o.raw ? nv(u.raw[1]) : String(n), from: 'B', pen: 'e', d: 15 },
      ],
      legend: [val && { id: 'w', name: '△ABC', pen: 'd', v: vu(val, 'cm2') }, { id: 'x', name: Tm, pen: k === 'ade' ? 'a' : 'c', v: o.got ?? '"?"' }],
      legX: 222,
      h: 190,
      alt: `三角形 ABC の辺 AB の上に点 D、辺 AC の上に点 E があり、D と E を結んだ図${o.be ? '。B と E も結んである' : ''}`,
    });
  const par = p * n === q * m;
  return {
    text: `AD：DB＝${Rt(r.raw)}、AE：EC＝${Rt(u.raw)}→${k === 'ade' ? '△ADE' : '四角形DBCE'}`,
    ask: { text: `$△ABC$ の辺 $AB$ の上に点 $D$、辺 $AC$ の上に点 $E$ がある。$AD:DB=${R(r.raw)}$、$AE:EC=${R(u.raw)}$。\n${val ? `$△ABC$ の面積が $${vu(val, 'cm2')}$ のとき、${T} の面積を求めよう。` : `${T} の面積は、$△ABC$ の何倍？`}` },
    start: `${k === 'ade' ? '△ADE' : '四角形 DBCE'} が、△ABC の何倍かを求める`,
    solve() {
      const b = steps();
      b.start([ctr(`AD:DB=${R(r.raw)},"  "AE:EC=${R(u.raw)}`)], { label: '問題の図', desc: par ? '$∠A$ が共通の、大小2つの三角形がある' : '$DE$ と $BC$ は平行ではない。だから、相似は使えない', goal: `${k === 'ade' ? '△ADE' : '四角形 DBCE'} が、△ABC の何倍かを求める`, fig: F({ raw: true }) });
      if (!r.easy) easyStep(b, r, { L: 'AD:DB', name: 'AD:DB の比', fig: F({}) });
      if (!u.easy) easyStep(b, u, { L: 'AE:EC', name: 'AE:EC の比', fig: F({}) });
      b.group({
        label: '線を1本ひいて、くらべる',
        goal: 'B と E を結んで、高さが等しい三角形をつくる',
        desc: `$△ABE$ と $△ABC$ は、頂点 $B$ からの高さが同じ。$△ABE$ は $△ABC$ の $${nv2(k1)}$ 倍`,
        quiz: chooseVal('$△ABE$ は、$△ABC$ の何倍？', `$${nv2(k1)}$`, [[`$${fr(m, n)}$`, `$AC$ 全体は、$${m}$ と $${n}$ を合わせた長さだよ`], [`$[${n}/${m + n}]$`, '$△ABE$ の底辺は $AE$ だよ'], [`$[${m * m}/${(m + n) ** 2}]$`, '2乗するのは、相似な図形のときだよ']]),
      });
      b.step([ctr('"B と E を結ぶ"')], { label: 'B と E を結ぶ', desc: `$△ADE$ と $△ABC$ のあいだに、$△ABE$ をはさんで考える`, why: why('なぜ、線をひくの？', '$△ADE$ と $△ABC$ は、底辺も高さもちがうので、すぐにはくらべられない。**間に1つ三角形をはさむ**と、高さが等しい三角形どうしになる。', [{ play: [F({ f: 'abc' }), F({ f: 'abe', be: true }), F({ f: 'ade', be: true })], note: '$△ABC$ → $△ABE$ → $△ADE$ と、1つずつくらべる' }]), fig: F({ be: true }), fresh: true });
      b.step([ctr(`△ABE=${nv2(k1)}△ABC`)], { label: '△ABE と △ABC', desc: `底辺を直線 $AC$ の上にとると、高さは $B$ からで同じ。$AE:AC=${m}:${m + n}$`, fig: F({ be: true, f: 'abe', high: [{ from: 'B', to: 'AC' }], glow: [{ s: 'AE', pen: 'b' }] }), fresh: true });
      b.add([ctr(`△ADE=${nv2(k2)}△ABE`)], {
        label: '△ADE と △ABE',
        goal: '今度は、AB を底辺とみる',
        desc: `底辺を直線 $AB$ の上にとると、高さは $E$ からで同じ。$AD:AB=${p}:${p + q}$`,
        why: whyHeight(p, q, [F({ be: true, f: 'ade', high: [{ from: 'E', to: 'AB' }], glow: [{ s: 'AD', pen: 'a' }] }), F({ be: true, f: 'abe', high: [{ from: 'E', to: 'AB' }], glow: [{ s: 'DB', pen: 'b' }] })], '赤い点線が、$△ADE$ と $△DBE$ に共通の高さ'),
        quiz: chooseVal('$△ADE$ は、$△ABE$ の何倍？', `$${nv2(k2)}$`, [[`$${fr(p, q)}$`, `$AB$ 全体は、$${p}$ と $${q}$ を合わせた長さだよ`], [`$[${q}/${p + q}]$`, '$△ADE$ の底辺は $AD$ だよ'], [`$${nv2(k1)}$`, 'それは、辺 $AC$ のほうの比だよ']]),
        fig: F({ be: true, f: 'ade', high: [{ from: 'E', to: 'AB' }], glow: [{ s: 'AD', pen: 'a' }] }),
      });
      b.group({
        label: '2つの倍率をかける',
        goal: '△ADE が、△ABC の何倍かを求める',
        desc: `$${nv2(k2)}×${nv2(k1)}=${nv2(K)}$ だから、$△ADE$ は $△ABC$ の $${nv2(K)}$ 倍`,
        quiz: chooseVal('$△ADE$ は、$△ABC$ の何倍？', `$${nv2(K)}$`, [[`$${nv2(qadd(k1, k2))}$`, 'たすと、大きくなってしまうよ。「何倍の、そのまた何倍」はかけ算'], [`$[${k1.n + k2.n}/${k1.d + k2.d}]$`, '分子どうし、分母どうしは、たさずにかけよう'], [`$${nv2(rest)}$`, 'それは、のこりの四角形の大きさだよ']]),
      });
      b.step([ctr(`△ADE=${nv2(k2)}×${nv2(k1)}△ABC`)], { label: '式をつなげる', desc: `$△ABE$ を、$${nv2(k1)}△ABC$ におきかえる`, why: why('このやり方は、いつ使えるの？', '**角を1つ共有**する2つの三角形なら、いつでも使える。共有する角をはさむ**2つの辺の比をかけ合わせる**と、面積の比になる。', [{ lines: [ctr(`[△ADE/△ABC]=[AD/AB]×[AE/AC]=${nv2(k2)}×${nv2(k1)}`)], note: par ? `$DE//BC$ のときは2つの比が同じなので、「相似比の2乗」と同じになる` : '$DE//BC$ のときは2つの比が同じになり、「相似比の2乗」と同じ' }]), fig: F({ f: 'abc' }) });
      b.step([ctr(`△ADE=${nv2(K)}△ABC`)], { label: 'かけ算をする', desc: `$${nv2(k2)}×${nv2(k1)}=${nv2(K)}$`, fig: F({ f: 'ade', ...(k === 'ade' ? { got: `"△ABC の "${nv2(K)}"倍"` } : {}) }) });
      if (k === 'dbce')
        b.add([ctr(`"四角形"DBCE=(1-${nv2(K)})△ABC=${nv2(rest)}△ABC`)], {
          label: '全体からひく',
          goal: '四角形 DBCE が、△ABC の何倍かを求める',
          desc: `全体を $1$ とみて、$△ADE$ の分をひくと $1-${nv2(K)}=${nv2(rest)}$`,
          why: why('全体を1とみるって、どういうこと？', '全体を $1$ とおくと、部分の大きさを「全体の何倍か」の分数で表せる。だから、**のこりは「1 − 部分」**。', [{ play: [F({ f: 'abc' }), F({ f: 'ade' }), F({ f: 'rest' })], note: `$1$ → $${nv2(K)}$ → のこりの $${nv2(rest)}$` }]),
          quiz: chooseVal('四角形 $DBCE$ は、$△ABC$ の何倍？', `$${nv2(rest)}$`, [[`$${nv2(K)}$`, 'それは $△ADE$ のほうだよ'], [`$[${q * n}/${(p + q) * (m + n)}]$`, '四角形のほうは、辺の比をかけても出ないよ。全体からひこう'], [`$[${rest.n}/${rest.n + K.d}]$`, '全体を $1$ とみて、ひき算をしよう']]),
          fig: F({ f: 'rest', got: `"△ABC の "${nv2(rest)}"倍"` }),
        });
      const got = val && areaStep(b, { whole: val, k: want, wholeName: '$△ABC$', name: T, ng: k === 'ade' ? [[qmul(val.q, k1), `それは $△ABE$ の面積だよ。さらに $${nv2(k2)}$ 倍しよう`]] : [[qmul(val.q, K), 'それは $△ADE$ の面積だよ。求めるのは、のこりの四角形']], fig: (g) => F({ f: k === 'ade' ? 'ade' : 'rest', got: g }) });
      const X = (p + q) * (m + n);
      return b.done({
        answer: got ? `$${vu(got, 'cm2')}$（$△ABC$ の $${nv2(want)}$ 倍）` : `$${nv2(want)}$ 倍（${T} と $△ABC$ の面積の比は $${want.n}:${want.d}$）`,
        check: par
          ? `$AD:DB=AE:EC$ だから $DE//BC$。相似比 $${p}:${p + q}$ を2乗しても $${p * p}:${(p + q) ** 2}$ で、$△ADE$ は同じ $${nv2(K)}$ 倍になる！`
          : `先に $C$ と $D$ を結んでも、$△ADC$ は $${nv2(k2)}$ 倍、$△ADE$ はその $${nv2(k1)}$ 倍で $[${p * m}/${X}]$${qmul(k1, k2).d === X ? '' : `$=${nv2(K)}$`}。同じになる！`,
        doneGoal: val ? '面積が求められた！' : '何倍かが求められた！',
      });
    },
  };
}

const pr2 = (v: Vals, i: number): { n: number[]; raw: Rat[] } => rRatios(v, [i, i + 1], '比', 60);
const tri3 = (['abc', 'abd', 'adc'] as const).map((x) => ({ v: x, t: T3[x] }));
export const HIGH: Part[] = [
  {
    kind: {
      k: 'bd',
      name: '底辺の比と面積',
      group: G2,
      sub: 'BD:DC から面積を求める',
      form: '△ABC の辺 BC 上に点 D\nBD : DC = {0} : {1}\n{a} の面積が {2} cm² のとき、\n{b} の面積は？',
      f: [{ name: 'BD', ...RKEY }, { name: 'DC', ...RKEY }, { name: '面積', ...AKEY, keys: ['frac'] }],
      o: [{ name: 'わかっている三角形', items: tri3 }, { name: '求める三角形', items: [tri3[1], tri3[2], tri3[0]] }],
      ex: [vals('bd', [2, 3, 30], ['abc', 'abd']), vals('bd', [3, 4, 12], ['abd', 'adc']), vals('bd', [1, 2, 14], ['adc', 'abc'])],
      preview: (v) => pv(() => fan2(pr2(v, 0).n, pr2(v, 0).raw.map(nv))),
    },
    read: readBd,
  },
  {
    kind: {
      k: 'bc3',
      name: '底辺を3つに分ける',
      group: G2,
      sub: 'BD:DE:EC から面積を求める',
      form: '△ABC の辺 BC 上に点 D、E\nBD : DE : EC\n= {0} : {1} : {2}\n△ABC の面積が {3} cm² のとき、\n{a} の面積は？',
      f: [{ name: 'BD', ...RKEY }, { name: 'DE', ...RKEY }, { name: 'EC', ...RKEY }, { name: '△ABC の面積', ...AKEY, keys: ['frac'] }],
      o: [{ name: '求める三角形', items: (['ade', 'abd', 'aec', 'abe', 'adc'] as const).map((x) => ({ v: x, t: `△${T5[x]}` })) }],
      ex: [vals('bc3', [1, 1, 1, 24], ['ade']), vals('bc3', [2, 3, 1, 36], ['ade']), vals('bc3', [1, 2, 2, 40], ['abe'])],
      preview: pvQ(readBc3),
    },
    read: readBc3,
  },
  {
    kind: {
      k: 'bdinv',
      name: '面積から底辺の比',
      group: G2,
      sub: '2つの面積と BC から BD の長さ',
      form: '△ABC の辺 BC 上に点 D\n△ABD = {0} cm²\n△ADC = {1} cm²\nBC = {2} cm のとき、\nBD : DC と BD は？',
      f: [{ name: '△ABD の面積', ...AKEY, keys: ['frac'] }, { name: '△ADC の面積', ...AKEY, keys: ['frac'] }, { name: 'BC の長さ', ...RKEY }],
      ex: [vals('bdinv', [12, 20, 16]), vals('bdinv', [15, 10, 10]), vals('bdinv', [9, 27, 12])],
      preview: (v) => pv(() => fan2(ratioOf([rVal(v.f[0], 'x').q, rVal(v.f[1], 'y').q], '比').n, ['', ''])),
    },
    read: readBdInv,
  },
  {
    kind: {
      k: 'base',
      name: '底辺の比を2回使う',
      group: G2,
      sub: 'AD の上にも点 E があるとき',
      form: '△ABC の辺 BC 上に点 D、\nAD 上に点 E\nBD : DC = {0} : {1}\nAE : ED = {2} : {3}\n{a} は △ABC の何倍？\n△ABC の面積 {4} cm²',
      f: [{ name: 'BD', ...RKEY }, { name: 'DC', ...RKEY }, { name: 'AE', ...RKEY }, { name: 'ED', ...RKEY }, { name: '△ABC の面積', ...AKEY, keys: ['frac'] }],
      o: [{ name: '求める三角形', items: EK.map((x) => ({ v: x, t: `△${EN[x]}` })) }],
      ex: [vals('base', [2, 3, 1, 2, ''], ['abe']), vals('base', [1, 2, 3, 1, 48], ['dce']), vals('base', [3, 4, 2, 1, ''], ['bce'])],
      note: '△ABC の面積がわからないときは、空のままでよい（何倍かを答える）',
      preview: pvQ(readBase),
    },
    read: readBase,
  },
  {
    kind: {
      k: 'two',
      name: '角を共有する三角形',
      group: G2,
      sub: 'DE と BC が平行でないとき',
      form: '△ABC の辺 AB 上に D、\n辺 AC 上に E\nAD : DB = {0} : {1}\nAE : EC = {2} : {3}\n{a} は △ABC の何倍？\n△ABC の面積 {4} cm²',
      f: [{ name: 'AD', ...RKEY }, { name: 'DB', ...RKEY }, { name: 'AE', ...RKEY }, { name: 'EC', ...RKEY }, { name: '△ABC の面積', ...AKEY, keys: ['frac'] }],
      o: [{ name: '求める図形', items: [{ v: 'ade', t: '△ADE' }, { v: 'dbce', t: '四角形DBCE' }] }],
      ex: [vals('two', [1, 2, 3, 1, ''], ['ade']), vals('two', [2, 1, 3, 2, 60], ['dbce']), vals('two', [1, 1, 2, 3, ''], ['dbce'])],
      note: '△ABC の面積がわからないときは、空のままでよい（何倍かを答える）',
      preview: pvQ(readTwo),
    },
    read: readTwo,
  },
];
function fan2(n: readonly number[], marks: readonly string[]): Scene {
  return mesh({ pts: fanPts(n[0], n[1]), segs: ['AB', 'BC', 'AC', 'AD'], fills: [{ p: 'ABD', pen: 'a' }, { p: 'ADC', pen: 'b' }], marks: marks[0] ? [{ s: 'BD', v: marks[0], from: 'A', pen: 'c' }, { s: 'DC', v: marks[1], from: 'A', pen: 'c' }] : [], h: 190, alt: '三角形 ABC の辺 BC の上に点 D がある図' });
}
