/* 証明の部品（src/kit/proof.ts）の、図の印と、文の書き方のテスト。
 *   答案が正しいか（どの行も数値で成り立つか・根拠の順）は、部品を使う単元のテスト（congruent・isosceles・similar）で確かめている。
 *   ここでは、部品だけの小さな図で、見やすさと言葉づかいを確かめる：
 *   「？」と長さの数の置き場所・直角の印・動きの途中の名前・「〜である」の行・番号の順・角と辺の名前・根拠の書き分け・足りないときの言葉・図をかけないわけ */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dist } from '../src/figure/geom.ts';
import { labelOf, labelRect, sceneHeight, transform, txt, type El, type Scene } from '../src/figure/scene.ts';
import { steps } from '../src/kit/build.ts';
import { say, type Line } from '../src/kit/line.ts';
import { lintSolution } from '../src/kit/lint.ts';
import {
  BASE, CIRCLE, Dia, ISO, PARA, ProofFig, ProofWriter, Prover, RIGHT, SIM, SUM,
  anglesOf, answerOf, checkText, compTalk, condDesc, congT, degA, eqA, eqS, factMx, factText, given, hush, isA, lenS, parL, perpL, prepare, prodF, ratioF, sidesOf, simT, whyNot, writeShort,
  type Diagram, type Fact, type Given, type Mark, type Pack, type Proof,
} from '../src/kit/proof.ts';
import type { KitSolution } from '../src/kit/theme.ts';
import { richText } from '../src/math/m.ts';

/* ---- 図。辺のまん中に、ほかの点があるもの（「？」や長さの数をまん中に置くと、点をかくしてしまう）を、多めに入れてある ---- */
const WING: Diagram = { pts: { A: [4, 7], B: [0, 0], C: [8, 0], D: [2, 3.5], E: [6, 3.5], F: [4, 7 / 3] }, lines: ['ADB', 'AEC', 'BFE', 'CFD'], segs: ['AB', 'AC', 'BE', 'CD'], tris: ['ABE', 'ACD'] };
const NEST: Diagram = { pts: { A: [3, 6], B: [0, 0], C: [8, 0], D: [1.5, 3], E: [5.5, 3] }, lines: ['ADB', 'AEC'], segs: ['AB', 'AC', 'BC', 'DE'], tris: ['ADE', 'ABC'] };
const SLIM: Diagram = { pts: { A: [2, 7], B: [0.4, 0], M: [2, 0], C: [3.6, 0] }, lines: ['BMC'], segs: ['AB', 'AC', 'BC', 'AM'], tris: ['ABM', 'ACM'] };
const FAN: Diagram = { ...SLIM, pts: { A: [2, 5], B: [0, 0], M: [2, 0], C: [4, 0] } };
const TWO: Diagram = { pts: { O: [0, 0], A: [5, 3], B: [5, -3], P: [6.8, 0] }, segs: ['OA', 'OB', 'OP', 'PA', 'PB'], tris: ['OAP', 'OBP'] };
const BASES: Diagram = { pts: { A: [4, 5], B: [0, 0], D: [2.4, 0], E: [5.6, 0], C: [8, 0] }, lines: ['BDEC'], segs: ['AB', 'AC', 'BC', 'AD', 'AE'], tris: ['ABD', 'ACE'] };
const OUT: Diagram = { pts: { A: [4, 5], D: [0, 0], B: [2.4, 0], C: [5.6, 0], E: [8, 0] }, lines: ['DBCE'], segs: ['AB', 'AC', 'DE', 'AD', 'AE'], tris: ['ABD', 'ACE'] };
const THRU: Diagram = { pts: { A: [2, 4], B: [0, 0], C: [6, 0], D: [8, 4], O: [4, 2], E: [3.2, 4], F: [4.8, 0] }, lines: ['AOC', 'BOD', 'EOF', 'AED', 'BFC'], segs: ['AB', 'BC', 'CD', 'DA', 'AC', 'BD', 'EF'], tris: ['AOE', 'COF'] };
const QUAD: Diagram = { pts: { A: [2, 4], B: [0, 0], C: [6, 0], D: [8, 4], O: [4, 2] }, lines: ['AOC', 'BOD'], segs: ['AB', 'BC', 'CD', 'DA', 'AC', 'BD'], tris: ['OAB', 'OCD'] };
const FOLD: Diagram = { pts: { A: [0, 4], D: [7, 4], B: [0, 0], C: [7, 0], F: [2.6, 4] }, lines: ['AFD'], segs: ['AB', 'BC', 'CD', 'AD', 'BD', 'BF'] };
const CHAIN: Diagram = { pts: { D: [0, 0], A: [3, 0], E: [8, 0], B: [0, 5], C: [8, 3] }, lines: ['DAE'], segs: ['DE', 'AB', 'AC', 'BC', 'BD', 'CE'], tris: ['ABD', 'CAE'] };
const FOOT: Diagram = { pts: { B: [0, 0], H: [2, 0], C: [10, 0], A: [2, 4] }, lines: ['BHC'], segs: ['AB', 'AC', 'BC', 'AH'] };
const SIZES: Diagram = { pts: { A: [0, 0], B: [12, 0], C: [5, 7.483314773547883], D: [3, 0], E: [2.2222222222222223, 3.325917677132392] }, lines: ['ADB', 'AEC'], segs: ['AB', 'AC', 'BC', 'DE'], tris: ['ABC', 'AED'] };

const G = given;
const para = (n: string): Given => ({ t: `四角形 $${n}$ は平行四辺形`, f: [isA(n, '平行四辺形')] });
interface Case {
  t: string;
  g: Diagram;
  h: (d: Dia) => Given[];
  goal: Fact;
  packs: readonly Pack[];
}
/** 答案を作る例。どのたば（習ったきまり）も、1回は使う */
const CASES: Case[] = [
  { t: '羽の形', g: WING, h: (d) => [G(d, eqS('AB', 'AC')), G(d, eqA('ABE', 'ACD'))], goal: eqS('BE', 'CD'), packs: [BASE] },
  { t: '合同で AM⊥BC を言う', g: FAN, h: (d) => [G(d, eqS('AB', 'AC')), G(d, eqS('BM', 'CM'))], goal: perpL('AM', 'BC'), packs: [BASE] },
  { t: '角の二等分線と2本の垂線', g: TWO, h: (d) => [G(d, eqA('AOP', 'BOP')), G(d, perpL('PA', 'OA')), G(d, perpL('PB', 'OB'))], goal: eqS('PA', 'PB'), packs: [BASE, RIGHT] },
  { t: '2辺までの距離が等しい', g: TWO, h: (d) => [G(d, eqS('PA', 'PB')), G(d, perpL('PA', 'OA')), G(d, perpL('PB', 'OB'))], goal: eqA('AOP', 'BOP'), packs: [BASE, RIGHT] },
  { t: '直角二等辺三角形と2本の垂線', g: CHAIN, h: (d) => [G(d, eqS('AB', 'AC')), G(d, degA('BAC', 90)), G(d, perpL('BD', 'DE')), G(d, perpL('CE', 'DE'))], goal: eqS('BD', 'AE'), packs: [BASE, RIGHT, SUM] },
  { t: '底辺の上の2点', g: BASES, h: (d) => [G(d, eqS('AB', 'AC')), G(d, eqS('BD', 'CE'))], goal: eqS('AD', 'AE'), packs: [BASE, ISO] },
  { t: '底辺をのばした所の2点', g: OUT, h: (d) => [G(d, eqS('AB', 'AC')), G(d, eqS('BD', 'CE'))], goal: isA('ADE', '二等辺三角形'), packs: [BASE, ISO] },
  { t: '折り返した長方形', g: FOLD, h: (d) => [G(d, parL('AD', 'BC')), G(d, eqA('FBD', 'CBD'))], goal: isA('FBD', '二等辺三角形'), packs: [BASE, ISO] },
  { t: '対角線の交点を通る線', g: THRU, h: () => [para('ABCD')], goal: eqS('OE', 'OF'), packs: [BASE, PARA] },
  { t: 'まん中で交わる2本の線分', g: QUAD, h: (d) => [G(d, eqS('AO', 'CO')), G(d, eqS('BO', 'DO'))], goal: isA('ABCD', '平行四辺形'), packs: [BASE, PARA] },
  { t: '辺に平行な線', g: NEST, h: (d) => [G(d, parL('DE', 'BC'))], goal: ratioF('AD', 'AB', 'AE', 'AC'), packs: [BASE, SIM] },
  { t: '直角の頂点からの垂線', g: FOOT, h: (d) => [G(d, degA('BAC', 90)), G(d, perpL('AH', 'BC'))], goal: prodF('AB', 'AB', 'BH', 'BC'), packs: [BASE, SIM] },
  { t: '直角の頂点からの垂線（残りの角）', g: FOOT, h: (d) => [G(d, degA('BAC', 90)), G(d, perpL('AH', 'BC'))], goal: prodF('AH', 'AH', 'BH', 'CH'), packs: [BASE, SIM, SUM] },
  { t: '長さが分かっている図', g: SIZES, h: (d) => [G(d, lenS('AB', 12, 'cm')), G(d, lenS('AC', 9, 'cm')), G(d, lenS('AD', 3, 'cm')), G(d, lenS('AE', 4, 'cm'))], goal: ratioF('BC', 'ED', 'AB', 'AE'), packs: [BASE, SIM] },
  { t: '円の中で交わる2本の弦', g: { pts: { A: [-3.8, 1.6], B: [3.2, 2.6], C: [-2.6, -3.2], D: [3.6, -2], P: [0, 0] }, lines: ['APD', 'BPC'], circles: [{ on: 'ABDC' }], segs: ['AD', 'BC', 'AB', 'CD'], tris: ['PAB', 'PCD'] }, h: () => [{ t: '4点 $A$、$B$、$C$、$D$ は円の上にある', f: [] }], goal: ratioF('PA', 'PC', 'PB', 'PD'), packs: [BASE, SIM, CIRCLE] },
];
const proofOf = (c: Case): Proof => {
  const q = prepare(c.g, c.h, c.goal, c.packs);
  assert.ok(q?.proof, `証明が見つからない：${c.t}`);
  return q.proof;
};
const pick = (t: string): Proof => proofOf(CASES.find((c) => c.t === t)!);
/** 途中式ぜんぶ。言えないときは、足りないものをさがす途中式 */
function solve(c: Case, cand: readonly Fact[] = []): KitSolution {
  const q = prepare(c.g, c.h, c.goal, c.packs);
  assert.ok(q, `図をかけない：${c.t}`);
  const b = steps(),
    sentence = `${q.givens.map((g) => g.t).join('、')} **ならば** ${factText(q.d, c.goal)}`;
  if (!q.proof) return b.done({ ...writeShort(b, q, { alt: '図', sentence, cand: cand.map((f) => G(q.d, f)) }), doneGoal: '何が足りないか、分かった！' });
  const w = new ProofWriter(b, q.proof, new ProofFig(q.d), { alt: '図', overlap: true });
  b.start([say(sentence)], { label: '問題を読む', goal: '何を証明するのかを、つかむ', desc: '「〜ならば…」の形の文', fig: w.F.scene(w.look([])) });
  w.all();
  return b.done({ answer: '証明できた', check: checkText(q.proof), doneGoal: '仮定から結論まで、つながった！' });
}
/** 途中式の中の、文と式ぜんぶ（図の中の文字は、のぞく） */
function words(x: unknown): string[] {
  if (typeof x === 'string') return [x];
  if (Array.isArray(x)) return x.flatMap(words);
  return x && typeof x === 'object' ? Object.entries(x).flatMap(([k, v]) => (['fig', 'tween', 'play', 'id', 'kind', 'tag'].includes(k) ? [] : words(v))) : [];
}
const read = (x: unknown): string => words(x).map(richText).join('\n');

/* ---- 図の中の文字 ---- */
const W = 343;
interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
const trOf = (s: Scene): ReturnType<typeof transform> => transform(s, W, sceneHeight(s, W));
/** 見えている文字と、画面の上の場所 */
const tagsOf = (s: Scene): { e: El; r: Box }[] => {
  const T = trOf(s);
  return s.els.flatMap((e) => {
    const l = labelOf(e, T);
    return l && l.o > 0.2 ? [{ e, r: labelRect(l) }] : [];
  });
};
/** 2つの四角のすき間（px）。重なっていれば、マイナス */
const gap = (a: Box, b: Box): number => {
  const x = Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1),
    y = Math.max(a.y0, b.y0) - Math.min(a.y1, b.y1);
  return x > 0 && y > 0 ? Math.hypot(x, y) : Math.max(x, y);
};
const isAsk = (e: El): boolean => e.k === 'txt' && e.v === '？';
const isLen = (e: El): boolean => (e.k === 'txt' || e.k === 'dim') && /len/.test(e.id) && !!e.v;
/** 「？」と長さの数が、ほかの文字や点をかくしている所 */
function hides(s: Scene): string[] {
  const T = trOf(s),
    L = tagsOf(s);
  const P = s.els.flatMap((e) => (e.k === 'txt' && /^(v[A-Z]|[ab]v\d)/.test(e.id) ? [{ id: e.id, x: T.x(e.p), y: T.y(e.p) }] : []));
  return L.filter((m) => isAsk(m.e) || isLen(m.e)).flatMap((m) => [
    ...L.filter((x) => x.e.id !== m.e.id && gap(m.r, x.r) < 0).map((x) => `${m.e.id} と文字 ${x.e.id}`),
    ...P.filter((p) => p.x > m.r.x0 && p.x < m.r.x1 && p.y > m.r.y0 && p.y < m.r.y1).map((p) => `${m.e.id} と点 ${p.id}`),
  ]);
}
const SHAPES: [string, Diagram][] = [['羽の形', WING], ['平行な線', NEST], ['せまい三角形', SLIM], ['2本の垂線', TWO], ['底辺の上の2点', BASES], ['底辺をのばした2点', OUT], ['交点を通る線', THRU], ['対角線', QUAD]];

test('部品：「？」は、点の名前や点、ほかの印の文字をかくさない', () => {
  for (const [t, g] of SHAPES) {
    const d = new Dia(g),
      [a, b] = g.tris!,
      S = [...sidesOf(a, b), ...anglesOf(a, b)];
    for (const goal of S)
      for (const f of S) {
        const marks: Mark[] = [...(f === goal ? [] : [{ f, role: 'given' as const }]), { f: goal, role: 'goal', ask: true }];
        const F = new ProofFig(d);
        assert.deepEqual(hides(F.scene({ alt: '図', marks })), [], `${t}：${factMx(d, goal)}`);
        assert.deepEqual(hides(F.apart(a, b, { alt: '図', marks })), [], `${t}（取り出した図）：${factMx(d, goal)}`);
      }
  }
});
test('部品：長さの数は、点の名前やほかの数をかくさない', () => {
  const V = [12, 8, 'x', 10, 'x+2', 6];
  for (const [t, g] of SHAPES) {
    const d = new Dia(g),
      [a, b] = g.tris!;
    const sides = [...new Map(sidesOf(a, b).flatMap((f) => [f.a, f.b!]).map((s) => [d.segKey(s), s])).values()];
    const marks = sides.map((s, i): Mark => ({ f: lenS(s, V[i % V.length]), role: 'given' }));
    const F = new ProofFig(d);
    /* 1つずつのときも、ぜんぶ書いたときも */
    for (const ms of [...marks.map((m) => [m]), marks])
      for (const [s, u] of [[F.scene({ alt: '図', marks: ms }), t], [F.apart(a, b, { alt: '図', marks: ms }), `${t}（取り出した図）`]] as const) {
        assert.ok(s.els.filter(isLen).length >= ms.length, `${u}：数が出ていない`);
        assert.deepEqual(hides(s), [], u);
      }
  }
});
test('部品：長さに x や x+2 と書ける。図の辺にそのまま出て、比をつくるのには使わない', () => {
  const d = new Dia(NEST),
    F = new ProofFig(d);
  assert.equal(factMx(d, lenS('DE', 'x')), 'DE=x');
  assert.equal(factMx(d, lenS('DE', 'x+2', 'cm')), "DE=(x+2)'cm'");
  assert.equal(factMx(d, lenS('AB', 12, 'cm')), "AB=12'cm'");
  const marks = [lenS('DE', 'x'), lenS('BC', 'x+2'), lenS('AD', 4)].map((f): Mark => ({ f, role: 'given' }));
  for (const s of [F.scene({ alt: '図', marks }), F.apart('ADE', 'ABC', { alt: '図', marks })]) assert.deepEqual(s.els.filter(isLen).map((e) => (e.k === 'txt' ? e.v : '')).sort(), ['4', 'x', 'x+2']);
  const q = prepare(NEST, [lenS('AB', 8), lenS('AD', 4), lenS('AC', 'x'), lenS('AE', 4), parL('DE', 'BC')].map((f) => G(d, f)), simT('ADE', 'ABC'), [BASE, SIM])!;
  const rates = new Prover(q.d, q.givens, { packs: [BASE, SIM] }).everything().filter((f) => f.k === 'rate');
  assert.ok(rates.length > 0);
  assert.ok(!rates.some((f) => [f.a, f.b!].some((s) => q.d.segKey(s) === q.d.segKey('AC'))));
});
test('部品：形が変わる動きでは、「？」が、はじめの場所から終わりの場所へ、なめらかに動く', () => {
  const d = new Dia(WING),
    e = d.at({ ...d.P, D: [1, 1.75], E: [7, 1.75], F: [4, 1] });
  const F = new ProofFig(d, { also: [e] }),
    look = { alt: '図', marks: [{ f: eqS('AB', 'AC'), role: 'goal' as const, ask: true }] };
  const at = (s: Scene): [number, number][] => tagsOf(s).filter((x) => isAsk(x.e)).map(({ r }) => [(r.x0 + r.x1) / 2, (r.y0 + r.y1) / 2]);
  const film = Array.from({ length: 41 }, (_, i) => at(F.morph([d, e], () => look)(i / 40)));
  for (const [s, x] of [[F.scene({ ...look, d }), film[0]], [F.scene({ ...look, d: e }), film[40]]] as const) at(s).forEach((p, i) => assert.ok(dist(p, x[i]) < 0.5, '動きのはしが、止まった図とちがう'));
  film.slice(1).forEach((p, i) => p.forEach((q, j) => assert.ok(dist(q, film[i][j]) < 6, `「？」が、とんだ（${i + 1}枚め）`)));
});
test('部品：同じ角の直角の印は1つだけで、あとの印の色になる', () => {
  const d = new Dia(TWO),
    F = new ProofFig(d),
    g = (f: Fact): Mark => ({ f, role: 'given' }),
    u = (f: Fact): Mark => ({ f, role: 'found', hot: true });
  const perp = perpL('PA', 'OA'),
    same = eqA('PAO', 'PBO'),
    deg = degA('OAP', 90);
  const at = (...marks: Mark[]): { id: string; pen?: string }[] => F.scene({ alt: '図', marks }).els.flatMap((e) => (e.k === 'ang' && e.right && dist(e.c, d.P.A) < 1e-9 ? [{ id: e.id, pen: e.pen }] : []));
  const [one] = at(g(perp));
  assert.equal(one.pen, 'c');
  /* id が同じなので、画面では、消えたり出たりせず、色だけが変わる */
  for (const m of [same, deg]) {
    assert.deepEqual(at(g(perp), u(m)), [{ id: one.id, pen: 'd' }]);
    assert.deepEqual(at(u(m), g(perp)), [{ id: one.id, pen: 'c' }]);
  }
  /* 答案のどの行の図でも、同じ角に2つならばない */
  for (const c of CASES)
    for (const s of solve(c).S) {
      const sq = (s.fig?.els ?? []).flatMap((e) => (e.k === 'ang' && e.right ? [`${e.c.map((x) => x.toFixed(4))} ${e.a0.toFixed(2)} ${e.a1.toFixed(2)}`] : []));
      assert.equal(new Set(sq).size, sq.length, `${c.t}：${s.label}`);
    }
});
test('部品：取り出す動き・重ねる動きの途中で、名前どうしが重ならない', () => {
  for (const [t, g] of SHAPES) {
    const [a, b] = g.tris!,
      F = new ProofFig(new Dia(g)),
      S = sidesOf(a, b);
    const look = { alt: '図', marks: [{ f: S[0], role: 'given' as const }, { f: S[1], role: 'goal' as const, ask: true }, { f: lenS(S[2].a, 'x+2'), role: 'given' as const }] };
    for (const [way, film] of [['取り出す', F.pull(a, b, look)], ['もどす', F.pull(a, b, look, true)], ['重ねる', F.join(a, b, look)]] as const) {
      for (let i = 0; i <= 50; i++) {
        const L = tagsOf(film(i / 50));
        for (const x of L) for (const y of L) if (x.e.id < y.e.id) assert.ok(gap(x.r, y.r) >= -1, `${t}：${way}動きの ${i / 50} で、${x.e.id} と ${y.e.id} が重なる`);
      }
    }
    /* 取り出したあとは、2つの三角形の名前が、ぜんぶ見える */
    assert.equal(tagsOf(F.pull(a, b, look)(1)).filter((x) => /^[ab]v\d/.test(x.e.id)).length, 6, t);
  }
});
test('部品：hush は、ぶつかった名前の片方だけをかくし、はなれていれば、何も変えない', () => {
  const two = (x: number): Scene => ({ view: { x0: 0, y0: 0, x1: 10, y1: 5 }, alt: '図', els: [txt('av0', [3, 2], 'A'), txt('bv0', [3 + x, 2], 'D'), txt('gvC', [8, 2], 'C')] });
  const o = (s: Scene): number[] => s.els.map((e) => e.o ?? 1);
  assert.deepEqual(o(hush(two(0.1))), [1, 0, 1]);
  /* もとの図の名前（g）は、いちばんあとまで残す */
  assert.deepEqual(o(hush(two(4.9))), [1, 0, 1]);
  assert.deepEqual(hush(two(2.5)), two(2.5));
});

/* ---- 文 ---- */
const lines = (sol: KitSolution): Line[] => sol.S.flatMap((s) => s.lines);
test('部品：どの例の途中式も、文の長さ・行の幅・図の文字の重なりの決まりを守る', () => {
  for (const c of CASES) assert.deepEqual(lintSolution(solve(c)), [], c.t);
});
test('部品：「〜である」の結論は、三角形の名前だけを式にして、折り返せる文にする', () => {
  for (const [t, name] of [['折り返した長方形', '$△FBD$ は二等辺三角形である'], ['底辺をのばした所の2点', '$△ADE$ は二等辺三角形である'], ['まん中で交わる2本の線分', '四角形 $ABCD$ は平行四辺形である']]) {
    const c = CASES.find((x) => x.t === t)!,
      p = proofOf(c),
      sol = solve(c);
    assert.equal(factText(p.d, c.goal), name);
    assert.equal(answerOf(p).at(-1), `　　${name}`);
    assert.ok(lines(sol).some((l) => l.kind === 'text' && richText(l.t) === richText(name)), t);
    /* 式の行は折り返せないので、1つの式に「は…である」を入れない（せまい画面で、カードの外へ出る） */
    for (const l of lines(sol)) if (richText(JSON.stringify(l)).includes('である')) assert.equal(l.kind, 'text', t);
    assert.ok(!words(sol).some((x) => x.includes('"は')), t);
    /* これまでの口（math・factMx）の形は、そのまま */
    assert.equal(p.moves.at(-1)!.math, factMx(p.d, c.goal));
    assert.match(factMx(p.d, c.goal), /"は.+である"$/);
  }
});
test('部品：①②③は、いつも小さい順にならぶ', () => {
  const up = (s: string): boolean => [...s].every((x, i, a) => !i || a[i - 1] < x);
  for (const c of CASES) {
    const p = proofOf(c);
    for (const x of words([answerOf(p), solve(c)]).map(richText)) {
      for (const [run] of x.matchAll(/[①-⑳](?:[、・][①-⑳])+/g)) assert.ok(up(run.replace(/[、・]/g, '')), `${c.t}：${x}`);
      for (const [, a, b] of x.matchAll(/([①-⑳]) ?に ?([①-⑳]) ?をたす/g)) assert.ok(a < b, `${c.t}：${x}`);
    }
    /* 直角三角形の合同条件は、番号の順に説明する（ほかの条件は「③ は辺、②・④ は、その辺の両はしの角」のように、辺から言う） */
    for (const m of p.moves) if (m.k === 'cong' && condDesc(p, m).includes('斜辺')) assert.ok(up([...richText(condDesc(p, m)).matchAll(/[①-⑳]/g)].join('')), `${c.t}：${condDesc(p, m)}`);
  }
});
test('部品：同じ角は、さいしょに書いた名前のまま書く', () => {
  for (const [t, has] of [['底辺をのばした所の2点', '180°-∠'], ['合同で AM⊥BC を言う', '=180°']]) {
    const p = pick(t),
      seen = new Map<string, string>();
    assert.ok(answerOf(p).some((x) => x.includes(has)));
    for (const [a] of answerOf(p).join('\n').matchAll(/∠[A-Z]{3}/g)) {
      const k = p.d.angKey(a.slice(1));
      assert.equal(seen.get(k) ?? a, a, t);
      seen.set(k, a);
    }
  }
});
test('部品：比の式・かけ算の式で、辺の名前が2つとも逆順（EA:BA）にならない', () => {
  for (const c of CASES.filter((x) => x.packs.includes(SIM))) {
    /* 結論は、使う単元がわたした書き方のまま */
    for (const x of answerOf(proofOf(c)).slice(0, -1)) for (const [r, a, b, p, q] of x.matchAll(/([A-Z])([A-Z])[:×]([A-Z])([A-Z])/g)) assert.ok(a < b || p < q, `${c.t}：${r}（${x}）`);
  }
});
test('部品：たしかめの文は、根拠のある仮定なら、その根拠を出す', () => {
  const q = prepare(BASES, (d) => [{ t: '$△ABC$ は正三角形', f: [eqS('AB', 'AC')], why: '正三角形の辺は等しいから、' }, G(d, eqS('BD', 'CE'))], eqS('AD', 'AE'), [BASE, ISO])!;
  const t = checkText(q.proof!);
  assert.match(t, /\$AB=AC\$（正三角形の辺は等しいから）/);
  assert.match(t, /\$BD=CE\$（仮定）/);
});
test('部品：「90° − 同じ角」は、一直線か、三角形の内角の和かを、書き分ける', () => {
  const p = pick('直角二等辺三角形と2本の垂線'),
    A = answerOf(p),
    before = (x: string): string => A[A.indexOf(x) - 1];
  assert.equal(before('　　$∠BAD=90°-∠CAE$'), '$∠BAC=90°$ で、一直線の角は $180°$ だから、');
  assert.equal(before('　　$∠ACE=90°-∠CAE$'), '$∠E=90°$ で、三角形の内角の和は $180°$ だから、');
  const m = p.moves.find((x) => x.r === 'comp')!;
  assert.equal(compTalk(m).desc, '$∠BAD$ と $∠CAE$ は、直角をはさんで一直線にならぶ。$∠ACE$ と $∠CAE$ は、直角三角形の2つの鋭角。だから、たすとどちらも $90°$');
  /* どちらも内角の和のときは、わけを1回だけ書く */
  const B = answerOf(pick('直角の頂点からの垂線（残りの角）'));
  assert.equal(B.filter((x) => x.includes('三角形の内角の和は $180°$ だから、')).length, 1);
  assert.ok(!B.some((x) => x.includes('一直線')));
});
test('部品：足りないときの文は、わたしたきまりと結論に合わせて変わる', () => {
  const none = (...x: string[]) => x;
  const list: { c: Case; cand: Fact[]; has: string[]; no: string[] }[] = [
    { c: { t: '合同条件だけ', g: WING, h: (d) => [G(d, eqS('AB', 'AC'))], goal: eqS('BE', 'CD'), packs: [BASE] }, cand: [eqS('AE', 'AD')], has: ['3つの合同条件は「3組の辺」', 'が加わると、合同条件に当てはまる'], no: none('斜辺', '底角', '相似', '平行四辺形') },
    { c: { t: '直角三角形', g: TWO, h: (d) => [G(d, perpL('PA', 'OA')), G(d, eqS('PA', 'PB'))], goal: eqA('AOP', 'BOP'), packs: [BASE, RIGHT] }, cand: [perpL('PB', 'OB')], has: ['直角三角形なら「斜辺と1つの鋭角」「斜辺と他の1辺」も使える', 'が加わると、合同条件に当てはまる'], no: none('3つの合同条件', '相似') },
    { c: { t: '間に無い角', g: TWO, h: (d) => [G(d, eqS('PA', 'PB')), G(d, eqA('AOP', 'BOP'))], goal: eqS('OA', 'OB'), packs: [BASE, RIGHT] }, cand: [eqA('OPA', 'OPB')], has: ['間に無いし、直角 とも言えない'], no: none('3つの合同条件', '相似') },
    { c: { t: '二等辺三角形', g: BASES, h: (d) => [G(d, eqS('AB', 'AC'))], goal: isA('ADE', '二等辺三角形'), packs: [BASE, ISO] }, cand: [eqS('BD', 'CE')], has: ['底角', 'この材料だけでは、「△ADE は二等辺三角形である」は証明できない'], no: none('3つの合同条件だけでは', '相似') },
    { c: { t: '折り返し', g: FOLD, h: (d) => [G(d, parL('AD', 'BC'))], goal: isA('FBD', '二等辺三角形'), packs: [BASE, ISO] }, cand: [eqA('FBD', 'CBD')], has: ['△FBD は二等辺三角形ではない', 'この仮定だけでは、「△FBD は二等辺三角形である」は証明できない', 'が加わると、結論まで、つながる'], no: none('3つの合同条件だけでは', '相似') },
    { c: { t: '相似', g: NEST, h: (d) => [G(d, lenS('AB', 8, 'cm')), G(d, lenS('AD', 4, 'cm'))], goal: simT('ADE', 'ABC'), packs: [BASE, SIM] }, cand: [eqA('ADE', 'ABC')], has: ['3つの相似条件は「2組の角」', 'が加わると、相似条件に当てはまる'], no: none('合同') },
    { c: { t: '平行四辺形', g: QUAD, h: (d) => [G(d, parL('AB', 'DC'))], goal: isA('ABCD', '平行四辺形'), packs: [BASE, PARA] }, cand: [eqS('AB', 'DC')], has: ['平行四辺形になる条件', '四角形 ABCD は平行四辺形ではない'], no: none('合同条件', '相似') },
  ];
  for (const { c, cand, has, no } of list) {
    const sol = solve(c, cand),
      t = read(sol);
    for (const x of has) assert.ok(t.includes(x), `${c.t}：「${x}」が無い\n${t}`);
    for (const x of no) assert.ok(!t.includes(x), `${c.t}：「${x}」が出てくる\n${t}`);
    assert.deepEqual(lintSolution(sol), [], c.t);
  }
});
test('部品：相似の問いの一言は、使う条件に合わせる', () => {
  /* 2組の辺の比とその間の角で言うときは、「等しい角をさがそう」だけにしない */
  assert.ok(!read(solve(CASES.find((c) => c.t === '長さが分かっている図')!)).includes('長さがちがうよ。等しい角をさがそう'));
  /* 合同の図では、相似の言葉は出ない */
  assert.ok(!read(solve(CASES.find((c) => c.t === '羽の形')!)).includes('比'));
});
test('部品：図をかけないとき、whyNot が、わけを教える', () => {
  const g: Diagram = { pts: { A: [3, 5], B: [0, 0], M: [3, 0], C: [6, 0] }, lines: ['BMC'], segs: ['AB', 'AC', 'BC', 'AM'], tris: ['ABM', 'ACM'] },
    d = new Dia(g);
  const why = (...f: Fact[]): ReturnType<typeof whyNot> => whyNot(g, f.map((x) => G(d, x)));
  assert.equal(why(eqS('AB', 'AC')), null);
  const c = why(eqS('AB', 'AC'), degA('ABC', 60), degA('ABC', 80))!;
  assert.equal(c.k, 'clash');
  /* どれを1つはずせば合うのかも分かる */
  assert.deepEqual(c.at, [degA('ABC', 60), degA('ABC', 80)].map((f) => factText(d, f)));
  assert.deepEqual([why(eqS('BM', 'BC'))!.k, why(eqS('BM', 'BC'))!.t], ['flat', '点 $C$ と点 $M$ が重なる']);
  assert.equal(whyNot({ pts: { A: [3, 2], B: [0, 0], C: [6, 0] }, segs: ['AB', 'BC', 'CA'] }, (e) => [G(e, degA('BAC', 165))])!.t, '$△ABC$ が、細くなりすぎる');
  assert.deepEqual([why(lenS('BM', 0.3))!.k, why(lenS('BM', 0.3))!.at], ['short', ['BM']]);
  /* prepare が null のときと、ぴったり同じ */
  const pool = [eqS('AB', 'AC'), eqS('BM', 'CM'), perpL('AM', 'BC'), degA('BAC', 90), degA('ABC', 100), degA('ACB', 95), eqS('AM', 'BC'), degA('BAM', 5), lenS('BM', 0.3), eqS('BM', 'BC'), congT('ABM', 'ACM')];
  let bad = 0;
  for (const x of pool)
    for (const y of pool) {
      const gs = (x === y ? [x] : [x, y]).map((f) => G(d, f)),
        r = whyNot(g, gs);
      assert.equal(prepare(g, gs, eqS('AB', 'AC')) === null, r !== null, `${factMx(d, x)}・${factMx(d, y)}`);
      if (r) {
        bad++;
        assert.ok(r.t.length > 4 && ['clash', 'flat', 'short', 'turn'].includes(r.k));
      }
    }
  assert.ok(bad > 10);
});
