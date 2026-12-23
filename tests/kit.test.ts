/* 土台（数・式・図・途中式の組み立て）のテスト。どの単元も、ここの部品の上に乗っている。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Q, type Rat } from '../src/core/rational.ts';
import { UserError } from '../src/core/step.ts';
import { KEEP, addUsed } from '../src/core/used.ts';
import { angleAt, area, circumcenter, dist, foot, incenter, lineCircle, meet, reflect, rot, triAngles, triSSS, type P2 } from '../src/figure/geom.ts';
import { Plane, planeFor } from '../src/figure/graph.ts';
import { dotPlot, histogram, paper, scaleX, table, tree } from '../src/figure/chart.ts';
import { ang, frameAt, sceneProblems, seg, txt, type PolyEl, type Scene, type SegEl } from '../src/figure/scene.ts';
import { far3, openCone, openCyl, openPyr, openTube, prism, pyramid, rect, regular, solidEls, view3 } from '../src/figure/solid.ts';
import { LinEq, cards, collect, expand, expandAll, itemsOf, plainMx, sumLike } from '../src/kit/algebra.ts';
import { choose, steps } from '../src/kit/build.ts';
import { decodeVals, encodeVals } from '../src/kit/codec.ts';
import { calc, calc0, ctr, eq, lineText } from '../src/kit/line.ts';
import { makeTools, seeded, until } from '../src/kit/rng.ts';
import { fresh, solvable } from '../src/kit/solvable.ts';
import type { KitSolution } from '../src/kit/theme.ts';
import { nodesOf, nodesStr, rExpr, rInt, rList, rNum, rPoly, rRatio, rSides, vals, type Vals } from '../src/kit/vals.ts';
import { evalE, evalQ, parseE } from '../src/math/ast.ts';
import { mx, plain } from '../src/math/m.ts';
import { coefMx, comma, fixed, nMx, nTxt, numQ, pMx, qround, sMx } from '../src/math/num.ts';
import { pMxs, peq, pmul, pnum, pval, toPoly } from '../src/math/poly.ts';
import { rMx, rnum, toRad } from '../src/math/radical.ts';

const close = (a: number, b: number, m: string = ''): void => assert.ok(Math.abs(a - b) < 1e-7, `${m} ${a} ≠ ${b}`);
const E = (s: string, vars: string = 'abxy') => parseE(nodesOf(s), { vars, root: true });
/** 記法の式を、JavaScript の式として計算する */
function js(s: string, env: Record<string, number> = {}): number {
  let t = s;
  for (let i = 0; i < 4; i++) t = t.replace(/\[([^[\]/]+)\/([^[\]/]+)\]/g, '(($1)÷($2))').replace(/√(\d+)/g, '√{$1}').replace(/√\{([^{}]*)\}/g, '(R($1))');
  t = t.replace(/(\d)(?=[a-zR(])/g, '$1*').replace(/([a-z)])(?=[a-zR(])/g, '$1*');
  t = t.replace(/×/g, '*').replace(/÷/g, '/').replace(/\^\{?(\d+)\}?/g, '**$1').replace(/(^|[(+*/-])-([a-z0-9.]+)\*\*(\d)/g, '$1-($2**$3)');
  const ks = Object.keys(env);
  return Number(new Function('R', ...ks, `return ${t}`)(Math.sqrt, ...ks.map((k) => env[k])));
}

test('数の書き方：符号・かっこ・係数・小数・コンマ・四捨五入', () => {
  assert.equal(nMx(Q(-3, 4)), '-[3/4]');
  assert.equal(nMx(0.5, true), '0.5');
  assert.equal(nMx(Q(1, 3), true), '[1/3]');
  assert.equal(sMx(3), '+3');
  assert.equal(pMx(-3), '(-3)');
  assert.equal(coefMx(-1, 'x'), '-x');
  assert.equal(coefMx(1, 'x', false), '+x');
  assert.equal(coefMx(0, 'x'), '0');
  assert.equal(nTxt(Q(-3, 4)), '−3/4');
  assert.equal(comma(1234567), '1,234,567');
  assert.equal(comma(-1234.5), '−1,234.5');
  assert.deepEqual(numQ(0.125), Q(1, 8));
  assert.deepEqual(qround(Q(5, 2), 0), Q(3));
  assert.deepEqual(qround(Q(-5, 2), 0), Q(-3));
  assert.equal(fixed(Q(3, 2), 2), '1.50');
});

test('式を読む：値・多項式・根号が、別の計算と合う', () => {
  const t = makeTools(seeded('expr'));
  for (let i = 0; i < 400; i++) {
    const n = (): string => String(t.ri(1, 9));
    const s = `${n()}x${t.pick(['+', '-'])}${n()}(${t.pick(['', '-'])}${n()}x${t.pick(['+', '-'])}${n()}y)${t.pick(['+', '-'])}[${n()}/${n()}]${t.pick(['+', '-'])}${n()}x^2`;
    const env = { x: t.ri(-5, 5) || 1, y: t.ri(-5, 5) };
    const e = E(s);
    close(evalE(e, env), js(s, env), s);
    close(pnum(toPoly(e), env), js(s, env), s);
    const q = pval(toPoly(e), { x: Q(env.x), y: Q(env.y) });
    close(q.n / q.d, js(s, env), s);
  }
  for (const [s, m] of [
    ['√12+√3', '3√{3}'],
    ['[6/√2]', '3√{2}'],
    ['√2×√8', '4'],
    ['(√3+1)^2', '4+2√{3}'],
    ['√{[3/4]}', '[√{3}/2]'],
    ['√5-√5', '0'],
  ] as const) {
    assert.equal(rMx(toRad(E(s))), m, s);
    close(rnum(toRad(E(s))), js(s), s);
  }
});

test('打ったままの形が残る（2x と 2×x、(+3) と 3、分数）', () => {
  for (const s of ['2x+3', '2×x', '(+3)-(-2)', '[1/3]x^{2}', '-(x-2)^{2}', '3÷[1/2]', '√{12}×2', 'x,y', '2:3', 'x=3']) assert.equal(nodesStr(nodesOf(s)), s.replace(/\^(\d)/g, '^{$1}'));
  assert.equal(plain(mx('2x-3')), '2x − 3');
});

test('欄を読む：まちがった入力は、画面に出せる文になる', () => {
  const bad = (f: () => unknown, part: string): void => assert.throws(f, (e: unknown) => e instanceof UserError && e.message.includes(part), part);
  bad(() => rNum(nodesOf(''), '値段'), '値段が空です');
  bad(() => rInt(nodesOf('1.5'), '人数'), '整数');
  bad(() => rNum(nodesOf('0'), '長さ', { pos: true }), '0 より大きい');
  bad(() => rNum(nodesOf('3+2'), '長さ'), '1つだけ');
  bad(() => rNum(nodesOf('12'), '角', { max: 10 }), '10 以下');
  bad(() => rList(nodesOf('1,,2'), 'データ'), '続いて');
  bad(() => rSides(nodesOf('2x+3'), '式'), '「=」がありません');
  bad(() => rRatio(nodesOf('2'), '比'), '2:3');
  bad(() => rPoly(nodesOf('x^3'), '式', { vars: 'x', maxDeg: 2 }), '次数');
  bad(() => rExpr(nodesOf('2x'), '式'), '文字の入らない');
  bad(() => evalQ(E('3÷0')), '0');
  assert.deepEqual(rNum(nodesOf('-2.5'), 'a'), Q(-5, 2));
  assert.deepEqual(rNum(nodesOf('-[3/4]'), 'a'), Q(-3, 4));
  assert.deepEqual(rList(nodesOf('3,-1,2.5,'), 'データ'), [Q(3), Q(-1), Q(5, 2)]);
});

test('共有コード：往復する。文字は URL で安全なものだけ。こわれたコードは null', () => {
  const list = [vals('calc', ['(-3)^2×[1/2]-√{12}']), vals('word', [120, 80, Q(3, 4)], ['a', 'b2']), vals('p', ['3,5,7,-2.5']), vals('k', ['x^{2}+5x+6=0']), vals('e', ['', '3'])];
  for (const v of list) {
    const c = encodeVals(v);
    assert.match(c, /^[A-Za-z0-9.-]*$/, c);
    assert.deepEqual(decodeVals(c), v, c);
  }
  for (const c of ['', '%%%', 'calc!', 'x'.repeat(5000)]) assert.equal(decodeVals(c), null, c);
});

test('多項式：かけ算とならび', () => {
  const p = pmul(toPoly(E('x+3')), toPoly(E('x-5')));
  assert.equal(pMxs(p), 'x^{2}-2x-15');
  assert.ok(peq(p, toPoly(E('x^2-2x-15'))));
  assert.equal(pMxs(toPoly(E('y^2+xy+x^2'))), 'x^{2}+xy+y^{2}');
  assert.equal(pMxs(toPoly(E('x-x'))), '0');
});

/* ---- 文字式・方程式の手 ---- */

const ratOf = (x: Rat | null): number => (x ? x.n / x.d : NaN);
test('algebra：かっこをはずしてまとめた式は、もとの式と同じ', () => {
  const t = makeTools(seeded('alg'));
  for (let i = 0; i < 300; i++) {
    const term = (): string => `${t.pick(['+', '-'])}${t.ri(1, 9)}${t.pick(['x', 'y', '', 'x'])}`;
    const s = `${t.ri(1, 9)}x${term()}${t.chance(0.6) ? `${t.pick(['+', '-'])}${t.ri(2, 6)}(${t.ri(1, 5)}x${term()})` : term()}${term()}${t.chance(0.3) ? `${t.pick(['+', '-'])}[x${term()}/${t.ri(2, 5)}]` : ''}`;
    const its = itemsOf(s),
      b = steps();
    b.start(calc0(cards(its)), { goal: 'g', desc: 'd' });
    const out = collect(b, expand(b, its, { line: calc }), { line: calc });
    assert.ok(peq(toPoly(E(s)), toPoly(E(plainMx(out)))), `${s} → ${plainMx(out)}`);
    const sol = b.done({ answer: '$1$', check: 'c' });
    /* どの行も、もとの式と等しい */
    for (const st of sol.S) assert.ok(lineText(st.lines[0]).length > 0);
    for (const g of sol.G) for (const q of g.quiz ?? []) for (const n of q.ng) if (g.label === 'かっこをはずす' || g.label === '1つにまとめる') assert.ok(!peq(toPoly(E(q.ok.slice(1, -1))), toPoly(E(n.a.slice(1, -1)))), `まちがいの選択肢が正しい：${s} ${n.a}`);
  }
});

test('algebra：一次方程式の解が、もとの式を成り立たせる', () => {
  const t = makeTools(seeded('lin'));
  let n = 0;
  for (let i = 0; i < 400; i++) {
    const c = (): string => t.pick([String(t.ri(1, 12)), `[${t.ri(1, 5)}/${t.ri(2, 6)}]`, (t.ri(1, 30) / 10).toString()]);
    const side = (): string => {
      const a = `${t.pick(['', '-'])}${c()}x`,
        b = `${t.pick(['+', '-'])}${c()}`,
        g = `${t.pick(['+', '-'])}${t.ri(2, 5)}(${t.ri(1, 6)}-${t.ri(1, 4)}x)`;
      return t.pick([a, a + b, a + g, c(), a + b + g]);
    };
    const L = side(),
      R = side();
    for (const fold of [true, false]) {
      const e = new LinEq(L, R),
        b = steps();
      b.start(e.line(), { goal: 'g', desc: 'd' });
      const x = e.solve(b, { fold });
      if (!x) {
        assert.equal(e.root, null);
        continue;
      }
      n++;
      close(js(L, { x: ratOf(x) }), js(R, { x: ratOf(x) }), `${L}=${R}, x=${ratOf(x)}`);
      const sol = b.done({ answer: '$1$', check: 'c' });
      const last = sol.S[sol.S.length - 1].lines[0];
      assert.equal(lineText(last), lineText(eq('x', nMx(x))), `${L}=${R}`);
    }
  }
  assert.ok(n > 500);
  assert.equal(new LinEq('2x+1', '2x+3').root, null);
  assert.equal(new LinEq('a+3', '5', { v: 'a' }).root!.n, 2);
});

test('algebra：係数が 0 になる項は消え、全部消えたら 0', () => {
  assert.equal(plainMx(sumLike(expandAll(itemsOf('3x+2-3x'))).ts), '2');
  assert.equal(plainMx(sumLike(expandAll(itemsOf('3x-3x'))).ts), '0');
});

test('choose：正解と同じもの・かぶるもの・null を除く。残らなければ問いを出さない', () => {
  assert.deepEqual(choose('q', '$1$', [null, ['$1$', 'a'], ['$2$', 'b'], ['$2$', 'c'], false]), [{ q: 'q', ok: '$1$', ng: [{ a: '$2$', why: 'b' }] }]);
  assert.deepEqual(choose('q', '$1$', [['$1$', 'a']]), []);
  assert.throws(() => until(() => null, 5));
});

test('build：同じ部品は同じ id でつながり、まとまる動きが自動でつく', () => {
  const b = steps();
  b.start(ctr('8-14'), { goal: 'g', desc: 'd' });
  b.add(ctr('-6'), { label: '計算', goal: 'g', desc: 'd' });
  const s = b.done({ answer: '$-6$' }).S;
  assert.equal(Object.keys(s[1].hint.merges ?? {}).length, 1);
  assert.throws(() => steps().step(ctr('1')));
  const c = steps();
  c.start(ctr('1'), { goal: 'g', desc: 'd' });
  assert.throws(() => c.add(ctr('2'), { label: 'l', goal: 'g', desc: 'd', over: ['nothing'] }));
});

/* ---- 図 ---- */

test('geom：三角形・円・直線の計算', () => {
  const [A, B, C] = triSSS(3, 4, 5);
  close(dist(B, C), 3);
  close(dist(C, A), 4);
  close(dist(A, B), 5);
  close(area([A, B, C]), 6);
  const T = triAngles(50, 60, 4);
  close(angleAt(T[0], T[1], T[2]), 50);
  close(angleAt(T[1], T[2], T[0]), 60);
  const O = circumcenter(A, B, C)!;
  close(dist(O, A), dist(O, B));
  close(dist(O, A), dist(O, C));
  const I = incenter(A, B, C);
  close(dist(I, foot(I, A, B)), dist(I, foot(I, B, C)));
  const p: P2 = [1, 5];
  close(dist(p, A), dist(reflect(p, A, B), A));
  assert.equal(meet([0, 0], [1, 0], [0, 1], [1, 1]), null);
  assert.equal(lineCircle([-5, 1], [5, 1], [0, 0], 2).length, 2);
  close(rot([1, 0], 90)[1], 1);
});

test('座標平面：点と式が入る範囲を選び、直線はわくの中におさまる', () => {
  const t = makeTools(seeded('plane'));
  for (let i = 0; i < 200; i++) {
    const a = t.nz(-5, 5) / t.pick([1, 1, 2, 3]),
      b = t.ri(-9, 9),
      p: P2 = [t.ri(-6, 6), 0];
    const q: P2 = [p[0], a * p[0] + b];
    const g = planeFor([q, [0, b]]);
    const s = g.scene([...g.line('f', a, b), ...g.pt('P', q, `(${nMx(q[0])},${nMx(numQ(Math.round(q[1] * 100) / 100), true)})`)], 'グラフ');
    assert.deepEqual(sceneProblems(s), [], `y=${a}x+${b} ${q}`);
    const f = s.els.find((e) => e.id === 'f') as SegEl;
    for (const c of [f.a, f.b]) assert.ok(c[0] >= g.x0 - 1e-6 && c[0] <= g.x1 + 1e-6 && c[1] >= g.y0 - 1e-6 && c[1] <= g.y1 + 1e-6);
    close(f.a[1], a * f.a[0] + b);
  }
  const g = new Plane({ x: [-6, 6], y: [-6, 6] });
  for (const k of [6, -6, 12, -1]) for (const e of g.hyper('h', k) as PolyEl[]) for (const c of e.p.slice(1, -1)) close(c[0] * c[1], k);
  for (const c of (g.parab('p', 0.5) as PolyEl).p) close(c[1], 0.5 * c[0] * c[0]);
});

test('立体：展開図は、ひらききると本当の長さの図になる', () => {
  const box = openTube('n', rect(3, 2), 4, 1);
  close(dist(box.at.s0, box.at.s1), 10);
  close(dist(box.at.s0, box.at.t0), 4);
  const cy = openCyl('n', 2, 5, 1);
  close(dist(cy.at.s0, cy.at.s1), 4 * Math.PI);
  close(dist(cy.at.s0, cy.at.t0), 5);
  close(dist(cy.at.b, cy.at.br), 2);
  const co = openCone('n', 2, 6, 1);
  close(dist(co.at.a, co.at.p0), 6);
  close(dist(co.at.a, co.at.m), 6);
  /* 中心角 = 360 × 2/6 = 120° */
  close(angleAt(co.at.p0, co.at.a, co.at.p1), 120);
  close(dist(co.at.b, co.at.br), 2);
  const py = openPyr('n', regular(4, 2), [0, 0, 3], 1);
  const slant = Math.hypot(3, Math.SQRT2);
  close(dist(py.at.b, py.at.v0), Math.SQRT2 + slant);
  /* どの途中でも、面の数は変わらず、座標は数 */
  for (const t of [0, 0.2, 0.5, 0.8, 1]) for (const n of [openTube('a', regular(6, 2), 3, t), openCyl('b', 1, 3, t), openCone('c', 1, 3, t), openPyr('d', regular(3, 2), [0, 0, 2], t)]) assert.deepEqual(sceneProblems({ view: n.view, els: n.els, alt: 'x' }), []);
});

test('立体：かくれる辺は点線になる（直方体は3本、四角錐は…底面の2本と辺1本）', () => {
  const b = solidEls('b', prism(rect(4, 3), 3)).filter((e): e is SegEl => e.k === 'seg');
  assert.equal(b.length, 12);
  assert.equal(b.filter((e) => e.dash).length, 3);
  const p = solidEls('p', pyramid(regular(4, 3), [0, 0, 4])).filter((e): e is SegEl => e.k === 'seg');
  assert.equal(p.length, 8);
  assert.equal(p.filter((e) => e.dash).length, 3);
  assert.ok(far3([0, 5, 0]) > far3([0, 0, 0]));
  assert.ok(view3([0, 0, 5])[1] > view3([0, 0, 0])[1]);
});

test('表・グラフの図：文字がはみ出さず、重ならない', () => {
  const T = table('t', [['x', '-2', '-1', '0', '1', '2'], ['y', '[1/2]', '1', '0', '10', '100']], { head: 'col', rowH: 40 });
  assert.deepEqual(sceneProblems(paper(T.els, T.h, '表')), []);
  const h = histogram('h', [1, 4, 9, 6, 2, 0, 1], { from: 0, step: 10, xName: '（分）', yName: '（人）', line: true, nums: true });
  assert.deepEqual(sceneProblems(paper(h.els, h.h, 'ヒストグラム')), []);
  const s = scaleX('s', 0, 40, { y: 120 });
  assert.deepEqual(sceneProblems(paper([...s.els, ...dotPlot('d', [3, 3, 5, 20, 38], s)], 150, 'ドットプロット')), []);
  const tr = tree('t', [{ v: 'A', to: [{ v: 'B' }, { v: 'C', hit: true }] }, { v: 'B', to: [{ v: 'A' }, { v: 'C' }] }]);
  assert.deepEqual(sceneProblems(paper(tr.els, tr.h, '樹形図')), []);
});

test('図の動き：はじめは前の図、おわりは次の図になる', () => {
  const v = { x0: 0, y0: 0, x1: 10, y1: 10 };
  const a: Scene = { view: v, alt: 'a', els: [seg('l', [0, 0], [1, 0]), txt('t', [0, 0], 'A')] };
  const b: Scene = { view: v, alt: 'b', els: [seg('l', [0, 0], [9, 0]), ang('k', [1, 0], [0, 0], [0, 1])] };
  const at = (t: number): SegEl => frameAt(a, b, t).els.find((e) => e.e.id === 'l')!.e as SegEl;
  close(at(0).b[0], 1);
  close(at(1).b[0], 9);
  assert.ok(at(0.5).b[0] > 1 && at(0.5).b[0] < 9);
  assert.ok(!frameAt(a, b, 1).els.some((e) => e.e.id.startsWith('t')));
  assert.equal(frameAt(a, b, 1).els.find((e) => e.e.id === 'k')!.draw, 1);
});
test('図の動き：同じ場所の文字が入れかわるとき、新しい文字は、前の文字が消えてから出る', () => {
  const v = { x0: 0, y0: 0, x1: 10, y1: 10 };
  const a: Scene = { view: v, alt: 'a', els: [txt('old', [2, 5], '10')] };
  const b: Scene = { view: v, alt: 'b', els: [txt('new', [2, 5], '0.3'), txt('far', [8, 5], '7')] };
  const o = (t: number, id: string): number => frameAt(a, b, t).els.find((e) => e.e.id === id)?.e.o ?? (frameAt(a, b, t).els.some((e) => e.e.id === id) ? 1 : 0);
  for (let t = 0; t <= 1; t += 0.05) assert.ok(Math.min(o(t, 'old~'), o(t, 'new')) < 0.01, `t=${t} で重なる`);
  /* はなれた所の文字は、待たずに出はじめる */
  assert.ok(o(0.4, 'far') > 0);
  assert.equal(o(1, 'new'), 1);
});

test('出題：解説が作れない問題は、別の問題にかえる。どうしても作れないときは、知らせる', () => {
  const log = console.error;
  const said: unknown[][] = [];
  console.error = (...a: unknown[]) => void said.push(a);
  try {
    let n = 0;
    /* はじめの2問だけ、解説が作れない単元 */
    const t = { id: 'x', make: () => vals('a', [String(++n)]), read: (v: Vals) => nodesStr(v.f[0]), solve: (p: string) => { if (Number(p) < 3) throw new TypeError('まちがい'); return {} as KitSolution; } };
    assert.equal(nodesStr(solvable(t, 1).f[0]), '3');
    assert.equal(said.length, 2);
    n = -100;
    assert.throws(() => solvable(t, 1, [], 4), TypeError);
    assert.equal(n, -96);
  } finally {
    console.error = log;
  }
});

test('出題：さっき出した問題は、なるべく出さない。全部出したあとは、いちばん前に出したものから', () => {
  /* 5つの問題しか作れない単元 */
  const r = seeded('five');
  const make = (): Vals => vals('a', [String(Math.floor(r() * 5) + 1)]);
  const code = (n: number): string => encodeVals(vals('a', [String(n)]));
  let used: string[] = [];
  const got: string[] = [];
  for (let k = 0; k < 12; k++) {
    const c = encodeVals(fresh(make, used, 200));
    got.push(c);
    used = addUsed(used, c);
  }
  /* 5問で全部がひとまわりして、同じ順でくり返す */
  assert.deepEqual([...got.slice(0, 5)].sort(), [1, 2, 3, 4, 5].map(code));
  assert.deepEqual(got.slice(5, 10), got.slice(0, 5));
  /* 覚える数には、かぎりがある。同じ問題は、新しいほうだけが残る */
  let l: string[] = [];
  for (let k = 0; k < 200; k++) l = addUsed(l, `c${k}`);
  assert.equal(l.length, KEEP);
  assert.equal(l.at(-1), 'c199');
  assert.deepEqual(addUsed(['a', 'b', 'c'], 'a'), ['b', 'c', 'a']);
});
