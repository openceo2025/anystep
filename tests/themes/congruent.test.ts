/* 合同と証明：答えを、解き方とは別の方法で確かめる。
 *   ・証明 … 答案に出てくる式を1つずつ読んで、仮定に合う、ほかの形の図でも、数値として成り立つかを調べる（証明を見つける部品の計算は使わない）
 *   ・「証明できない」 … くずれた図で、仮定は守られていて、結論だけが成り立たないことを調べる
 *   ・合同条件・三角形の決まり方 … 当てはまる三角形をぜんぶさがして、1つかどうかを数える
 * 証明の部品（src/kit/proof.ts）そのものの確かめも、後ろに入れてある。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { UserError } from '../../src/core/step.ts';
import type { Scene } from '../../src/figure/scene.ts';
import { steps } from '../../src/kit/build.ts';
import { left, say } from '../../src/kit/line.ts';
import { lintSolution, lintVals } from '../../src/kit/lint.ts';
import {
  BASE,
  CIRCLE,
  Dia,
  ISO,
  PARA,
  ProofFig,
  ProofWriter,
  Prover,
  RIGHT,
  SIM,
  SUM,
  answerOf,
  askMissing,
  checkProof,
  checkText,
  defineFact,
  defineRule,
  degA,
  eqA,
  eqS,
  factMx,
  given,
  isA,
  lenS,
  names,
  parL,
  perpL,
  prepare,
  prodF,
  ratioF,
  writeShort,
  type By,
  type Diagram,
  type Fact,
  type Given,
  type Pack,
  type Rule,
} from '../../src/kit/proof.ts';
import type { KitSolution } from '../../src/kit/theme.ts';
import { nodesStr, vals } from '../../src/kit/vals.ts';
import { FIGS, figOf } from '../../src/steps/congruent/figs.ts';
import { ITEMS } from '../../src/steps/congruent/find.ts';
import { setup, type Setup } from '../../src/steps/congruent/pf.ts';
import { theme } from '../../src/steps/congruent/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/* ================================================================
 * 1. 点の場所だけを見て、式が成り立つかを調べる道具
 * ================================================================ */

type Pt = readonly [number, number];
type Pts = Readonly<Record<string, Pt>>;
/** 図の線（1文字の角 ∠B が、どの角かを決めるため） */
interface Net {
  segs: readonly string[];
  lines?: readonly string[];
}
const nm = (s: string): string[] => s.match(/[A-Z]′*/g) ?? [];
const minus = (p: Pt, q: Pt): Pt => [p[0] - q[0], p[1] - q[1]];
const far = (p: Pt, q: Pt): number => Math.hypot(p[0] - q[0], p[1] - q[1]);
const crs = (u: Pt, v: Pt): number => u[0] * v[1] - u[1] * v[0];
const inner = (u: Pt, v: Pt): number => u[0] * v[0] + u[1] * v[1];
const angle = (a: Pt, o: Pt, b: Pt): number => Math.abs(Math.atan2(crs(minus(a, o), minus(b, o)), inner(minus(a, o), minus(b, o)))) * (180 / Math.PI);
const wide = (P: Pts): number => {
  const v = Object.values(P);
  return Math.max(...v.map((p) => far(p, v[0]))) || 1;
};

/** ∠B のように1文字で書いた角：B から出ている線が、ちょうど2本のときだけ、使ってよい */
function twoSides(o: string, N: Net): [string, string] {
  const to = new Set<string>();
  for (const s of N.segs) {
    const [p, q] = nm(s);
    const L = (N.lines ?? []).map(nm).find((l) => l.includes(p) && l.includes(q));
    const [i, j] = L ? [L.indexOf(p), L.indexOf(q)].sort((x, y) => x - y) : [0, 1];
    const on = L ? L.slice(i, j + 1) : [p, q];
    const k = on.indexOf(o);
    if (k > 0) to.add(on[k - 1]);
    if (k >= 0 && k < on.length - 1) to.add(on[k + 1]);
  }
  assert.equal(to.size, 2, `∠${o} と1文字で書いてあるのに、角が1つに決まらない（${[...to].join()}）`);
  return [...to] as [string, string];
}
type Val = (P: Pts) => number;
/** 式の片がわ（AB、∠ABC、∠B、60°+∠CAD、BC-BE、[1/2]BC など）の値 */
function valueOf(s: string, N: Net): Val {
  const atom = (x: string): Val => {
    const half = /^\[1\/2\](.+)$/.exec(x);
    if (half) {
      const v = atom(half[1]);
      return (P) => v(P) / 2;
    }
    const num = /^(\d+(?:\.\d+)?)°?$/.exec(x);
    if (num) return () => Number(num[1]);
    const n = nm(x);
    if (x.startsWith('∠') && `∠${n.join('')}` === x) {
      const [a, o, b] = n.length === 3 ? n : [twoSides(n[0], N)[0], n[0], twoSides(n[0], N)[1]];
      return (P) => angle(P[a], P[o], P[b]);
    }
    assert.ok(n.length === 2 && n.join('') === x, `読めない式：${x}（${s}）`);
    return (P) => far(P[n[0]], P[n[1]]);
  };
  const part = s.split(/(?=[+\-−])/).map((x) => ({ sg: /^[-−]/.test(x) ? -1 : 1, v: atom(x.replace(/^[+\-−]/, '')) }));
  return (P) => part.reduce((sum, x) => sum + x.sg * x.v(P), 0);
}
type Gap = (P: Pts) => number[];
const way = (P: Pts, s: readonly string[]): Pt => {
  const v = minus(P[s[1]], P[s[0]]),
    r = Math.hypot(...v);
  return [v[0] / r, v[1] / r];
};
/** 1つの式（AC=BD、∠A=∠B、AC//DB、PM⊥AB、△AOC≡△BOD、AB:AC=DE:DF、AB^2=BH×BC…）の、成り立たなさ（ぜんぶ 0 なら成り立つ）。式でなければ null */
function gapOf(text: string, N: Net): Gap | null {
  const m = text.replace(/#[a-z]\{([^{}]*)\}/g, '$1').replace(/[\s、。「」…①-⑳]|'[a-z]+'/g, '');
  const is = /^(?:△|"四角形")([A-Z′]+)"?は(.+)である"?$/.exec(m);
  if (is) {
    const n = nm(is[1]);
    if (is[2] === '二等辺三角形') return (P) => [Math.min(...[0, 1, 2].map((i) => Math.abs(far(P[n[i]], P[n[(i + 1) % 3]]) - far(P[n[i]], P[n[(i + 2) % 3]])))) / wide(P)];
    assert.equal(is[2], '平行四辺形', `読めない図形の名前：${m}`);
    return (P) => [crs(way(P, [n[0], n[1]]), way(P, [n[3], n[2]])), crs(way(P, [n[0], n[3]]), way(P, [n[1], n[2]]))];
  }
  if (m.includes('//')) {
    const [a, b] = m.split('//').map(nm);
    return (P) => [crs(way(P, a), way(P, b))];
  }
  if (m.includes('⊥')) {
    const [a, b] = m.split('⊥').map(nm);
    return (P) => [inner(way(P, a), way(P, b))];
  }
  for (const [mark, sim] of [['≡', false], ['∽', true]] as const)
    if (m.includes(mark)) {
      const [a, b] = m.split(mark).map(nm);
      assert.equal(a.length, b.length);
      const len = (P: Pts, t: string[]): number[] => t.map((x, i) => far(P[x], P[t[(i + 1) % t.length]]));
      return (P) => {
        const [x, y] = [len(P, a), len(P, b)];
        return sim ? x.map((v, i) => Math.log(v / y[i]) - Math.log(x[0] / y[0])) : x.map((v, i) => (v - y[i]) / wide(P));
      };
    }
  const side = m.split('=');
  if (side.length < 2) return null;
  if (m.includes(':') || m.includes('×') || m.includes('^2')) {
    /* 比とかけ算は、対数にしてくらべる */
    const log = side.map((x): Val => {
      const ratio = x.split(':').map((y) => y.split('×').map((z) => ({ v: valueOf(z.replace('^2', ''), N), k: z.endsWith('^2') ? 2 : 1 })));
      return (P) => ratio.reduce((s, f, i) => s + (i ? -1 : 1) * f.reduce((t, g) => t + g.k * Math.log(g.v(P)), 0), 0);
    });
    return (P) => log.slice(1).map((v) => v(P) - log[0](P));
  }
  const v = side.map((x) => valueOf(x, N)),
    deg = m.includes('∠');
  return (P) => v.slice(1).map((f) => (f(P) - v[0](P)) / (deg ? 60 : wide(P)));
}
const worst = (g: Gap, P: Pts): number => Math.max(...g(P).map(Math.abs));

/** 点を少しずつ動かして、ずれをぜんぶ 0 にする（いちばん小さい動きで。だめなら null） */
function fit(P0: Pts, gaps: readonly Gap[]): Pts | null {
  const K = Object.keys(P0),
    n = K.length * 2;
  const at = (x: readonly number[]): Pts => Object.fromEntries(K.map((k, i) => [k, [x[2 * i], x[2 * i + 1]] as Pt]));
  const off = (x: readonly number[]): number[] => gaps.flatMap((g) => g(at(x)));
  let x = K.flatMap((k) => [...P0[k]]);
  const size = wide(P0);
  for (let it = 0; it < 60; it++) {
    const r = off(x);
    if (!r.length || Math.max(...r.map(Math.abs)) < 1e-10) return at(x);
    const J = r.map(() => new Array<number>(n).fill(0));
    for (let j = 0; j < n; j++) {
      const y = x.slice();
      y[j] += 1e-6 * size;
      off(y).forEach((v, i) => (J[i][j] = (v - r[i]) / 1e-6));
    }
    const m = r.length,
      A = J.map((a, i) => [...J.map((b, k) => inner2(a, b) + (i === k ? 1e-9 : 0)), r[i]]);
    for (let i = 0; i < m; i++) {
      let p = i;
      for (let k = i + 1; k < m; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k;
      [A[i], A[p]] = [A[p], A[i]];
      for (let k = 0; k < m; k++) {
        if (k === i || !A[k][i]) continue;
        const f = A[k][i] / A[i][i];
        for (let c = i; c <= m; c++) A[k][c] -= f * A[i][c];
      }
    }
    const w = A.map((row, i) => row[m] / row[i]);
    const dx = x.map((_, j) => -J.reduce((s, a, i) => s + a[j] * w[i], 0) * size);
    const big = Math.max(...dx.map(Math.abs)) / size;
    if (!Number.isFinite(big)) return null;
    x = x.map((v, j) => v + dx[j] * Math.min(1, 0.3 / (big || 1)));
  }
  return null;
}
const inner2 = (a: readonly number[], b: readonly number[]): number => a.reduce((s, v, i) => s + v * b[i], 0);
/** いつも同じならびの、でたらめな数（0〜1） */
function dice(seed: number): () => number {
  let s = seed + 1;
  return () => {
    s = (s * 48271) % 2147483647;
    return s / 2147483647;
  };
}
/** 図の見え方（どの3点も、まわる向きがはじめの図と同じ。つぶれてもいない） */
function sameLook(P: Pts, Q: Pts): boolean {
  const K = Object.keys(Q);
  const [a, b] = [wide(P) ** 2, wide(Q) ** 2];
  for (let i = 0; i < K.length; i++)
    for (let j = i + 1; j < K.length; j++)
      for (let k = j + 1; k < K.length; k++) {
        const area = (X: Pts): number => crs(minus(X[K[j]], X[K[i]]), minus(X[K[k]], X[K[i]]));
        const [x, y] = [area(P) / a, area(Q) / b];
        if (Math.abs(y) > 0.02 && (x * y <= 0 || Math.abs(x) < 0.012)) return false;
      }
  return true;
}
/** 一直線にならぶ点は、一直線のまま */
const straight = (N: Net): Gap[] =>
  (N.lines ?? []).flatMap((l) => {
    const n = nm(l);
    return n.slice(1, -1).map((x): Gap => (P) => [crs(minus(P[n[n.length - 1]], P[n[0]]), minus(P[x], P[n[0]])) / wide(P) ** 2]);
  });
/** 仮定に合う、いろいろな形の図を n 個 */
function sample(P: Pts, N: Net, facts: readonly string[], n: number, seed: number, more: readonly Gap[] = []): Pts[] {
  const g = [...straight(N), ...facts.map((f) => gapOf(f, N)!), ...more];
  const rnd = dice(seed),
    size = wide(P),
    out: Pts[] = [];
  for (let i = 0; i < 40 && out.length < n; i++) {
    const w = 0.05 + 0.13 * rnd();
    const Q = fit(Object.fromEntries(Object.entries(P).map(([k, p]) => [k, [p[0] + (rnd() - 0.5) * 2 * w * size, p[1] + (rnd() - 0.5) * 2 * w * size] as Pt])), g);
    if (Q && sameLook(Q, P)) out.push(Q);
  }
  return out;
}
/** 図から、点の場所を読む（点の名前の文字が置いてある所） */
const pointsOf = (s: Scene): Pts => Object.fromEntries(s.els.flatMap((e) => (e.k === 'txt' && /^v[A-Z]′*$/.test(e.id) ? [[e.id.slice(1), e.p] as const] : [])));
/** 答案の式ぜんぶ（数の式になっているものだけ） */
const formulas = (L: readonly string[], N: Net): { m: string; g: Gap }[] =>
  L.flatMap(mathIn).flatMap((m) => {
    const g = gapOf(m, N);
    return g ? [{ m, g }] : [];
  });

test('（道具）式を読んで、図で成り立つかを正しく言える', () => {
  const P: Pts = { A: [0, 3], B: [-4, 0], C: [4, 0], M: [0, 0], D: [0, -3] };
  const N: Net = { segs: ['AB', 'AC', 'BC', 'AM', 'DB', 'DC'], lines: ['BMC'] };
  for (const [m, ok] of [
    ['AB=AC', true],
    ['AB=BC', false],
    ['∠BAM=∠CAM', true],
    ['∠ABC=∠ACB', true],
    ['∠BAM=∠ABM', false],
    ['∠AMB=∠AMC=90°', true],
    ['∠AMB=∠AMC=80°', false],
    ['AM⊥BC', true],
    ['AB⊥AC', false],
    ['AB//DC', true],
    ['AB//AC', false],
    ['△ABM≡△ACM', true],
    ['△ABM≡△CAM', false],
    ['△ABM∽△ACM', true],
    ['BM=BC-CM', true],
    ['∠BAC=∠BAM+∠CAM', true],
    ['BM:BC=AM:AD', true],
    ['BM:BC=AM:AB', false],
    ['BM=[1/2]BC', true],
    ['△ABC"は二等辺三角形である"', true],
    ['"四角形"ABDC"は平行四辺形である"', true],
  ] as const)
    assert.equal(worst(gapOf(m, N)!, P) < 1e-9, ok, m);
  assert.throws(() => gapOf('∠B=∠C', N), /1つに決まらない/);
});

/* ================================================================
 * 2. 証明の問題（図 × 仮定 × 結論を、ぜんぶ）
 * ================================================================ */

const subsets = <T,>(a: readonly T[], n: number): T[][] => (n === 0 ? [[]] : a.flatMap((x, i) => subsets(a.slice(i + 1), n - 1).map((r) => [x, ...r])));
interface Combo {
  code: string;
  s: Setup;
  net: Net;
  /** 仮定の事実（式） */
  hyp: string[];
}
/** えらべる組み合わせを、ぜんぶ作る。図がかけないもの（UserError）はとばす */
const COMBOS: Combo[] = [];
let refused = 0;
for (const f of FIGS)
  for (const sh of f.shapes)
    for (const hs of subsets(f.hyps, f.n))
      for (const g of f.goals) {
        try {
          const s = setup(f, sh.v, hs.map((h) => h.v), g.v);
          COMBOS.push({ code: `${f.k}.${[...(f.shapes.length > 1 ? [sh.v] : []), ...hs.map((h) => h.v), g.v].join('.')}`, s, net: sh.src, hyp: s.givens.flatMap((x) => x.f).map((x) => factMx(s.d, x)) });
        } catch (e) {
          if (!(e instanceof UserError)) throw e;
          refused++;
        }
      }

test('証明：答案に出てくるどの式も、仮定に合う、ほかの形の図で成り立つ', () => {
  const cache = new Map<string, Pts[]>();
  let rows = 0,
    proofs = 0;
  for (const c of COMBOS) {
    if (!c.s.proof) continue;
    const key = `${c.s.f.k}|${c.s.shape.v}|${c.hyp.join()}`;
    /* 円の上の点は、円の上のまま */
    const ring: Gap[] = (c.s.shape.src.circles ?? []).filter((r) => r.o).map((r) => (P) => nm(r.on).slice(1).map((x) => (far(P[x], P[r.o!]) - far(P[nm(r.on)[0]], P[r.o!])) / wide(P)));
    let S = cache.get(key);
    if (!S) cache.set(key, (S = sample(c.s.d.P, c.net, c.hyp, 3, cache.size, ring)));
    assert.ok(S.length >= 2, `${c.code}：仮定に合う形を作れない`);
    const F = formulas(answerOf(c.s.proof), c.net);
    assert.ok(F.length >= 2, c.code);
    for (const { m, g } of F) for (const P of S) assert.ok(worst(g, P) < 1e-6, `${c.code}：${m} が、いつも成り立つとはかぎらない`);
    /* さいごの式が、結論そのもの */
    assert.equal(F[F.length - 1].m.replace(/#[a-z]\{([^{}]*)\}/g, '$1'), factMx(c.s.d, c.s.proof.goal), c.code);
    rows += F.length;
    proofs++;
  }
  assert.ok(proofs > 340 && rows > 1900, `調べた証明 ${proofs}、式 ${rows}`);
});

test('証明：数値で成り立たないことを、1つも導いていない', () => {
  const seen = new Set<string>();
  for (const c of COMBOS) {
    const key = `${c.s.f.k}|${c.s.shape.v}|${c.hyp.join()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const pr = new Prover(c.s.d, c.s.givens);
    pr.everything();
    assert.deepEqual(pr.odd, [], c.code);
  }
  assert.ok(seen.size > 120, String(seen.size));
});

test('証明：「証明できない」と言うときは、仮定を守ったまま、結論だけがくずれる図を見せている', () => {
  const L = COMBOS.filter((c) => !c.s.proof);
  let shown = 0,
    quiet = 0;
  /* 時間がかかるので、ふだんは、とびとびに調べる */
  const step = process.env.FULL ? 1 : 5;
  for (let i = 0; i < L.length; i += step) {
    const c = L[i];
    const [k, ...o] = c.code.split('.');
    const sol = solveOf(theme, k, [], o);
    assert.deepEqual(lintSolution(sol), [], c.code);
    const row = sol.S.find((s) => s.label === '図を動かしてみる');
    if (!row) {
      /* くずれる形が無いときは、「この仮定だけでは」と言い切らない（あとの単元のきまりで、言えることがある） */
      assert.match(sol.answer, /^3つの合同条件だけでは、/, c.code);
      quiet++;
      continue;
    }
    assert.match(sol.answer, /^この仮定だけでは、/, c.code);
    const P = pointsOf(row.fig!);
    for (const h of c.hyp) assert.ok(worst(gapOf(h, c.net)!, P) < 1e-6, `${c.code}：くずした図で、仮定の ${h} まで変わっている`);
    assert.ok(worst(gapOf(factMx(c.s.d, c.s.goal.f), c.net)!, P) > 0.02, `${c.code}：くずした図でも、結論が成り立って見える`);
    shown++;
  }
  assert.ok(shown >= 12, `調べた数 ${shown}（言い切らないもの ${quiet}）`);
});

test('証明：画面の答案は、部品が作った答案と同じ。図でも、仮定がぴったり成り立っている', () => {
  const step = process.env.FULL ? 1 : 11;
  let n = 0;
  const L = COMBOS.filter((c) => c.s.proof);
  for (let i = 0; i < L.length; i += step) {
    const c = L[i];
    const [k, ...o] = c.code.split('.');
    const sol = solveOf(theme, k, [], o);
    assert.deepEqual(lintSolution(sol), [], c.code);
    const last = sol.S[sol.S.length - 1];
    const flat = (s: string): string => s.replace(/[\s　$]/g, '');
    assert.equal(last.lines.map((l) => flat(l.kind === 'text' ? l.t : '')).join(''), flat(answerOf(c.s.proof!).join('')), c.code);
    const P = pointsOf(last.fig!);
    for (const h of c.hyp) assert.ok(worst(gapOf(h, c.net)!, P) < 1e-6, `${c.code}：図で ${h} が成り立っていない`);
    n++;
  }
  assert.ok(n > 30, String(n));
});

test('証明：「あと1つ、何を使えば？」のまちがいの候補は、ほんとうに、まだ言えないもの', () => {
  let n = 0;
  for (const c of COMBOS.filter((x, i) => x.s.proof && i % 5 === 0)) {
    const p = c.s.proof!;
    p.moves.forEach((m) => {
      if (m.k !== 'fact' || m.g >= 0) return;
      for (const q of askMissing(p, m)) {
        for (const x of q.ng) {
          const t = mathIn(x.a)[0];
          const f = t && gapOf(t, c.net);
          assert.ok(f, `${c.code}：${x.a}`);
          assert.notEqual(t, factMx(p.d, m.f), c.code);
          n++;
        }
      }
    });
  }
  assert.ok(n > 100, String(n));
});

/* ================================================================
 * 3. 対応する辺と角（レベル1）
 * ================================================================ */

const num = (s: string): number => Number(s);
const lenOf = (sol: KitSolution): number => num(/=(\d+(?:\.\d+)?)/.exec(mathIn(sol.answer)[0])![1]);

test('レベル1：対応する頂点を1つずつ重ねて、同じ長さ・大きさになる', () => {
  let n = 0;
  for (const seed of ['test', 'more'])
    for (const { v, sol, code } of problems(theme, 1, 100, seed)) {
      const F = v.f.map((x) => num(nodesStr(x))),
        [a, b] = v.o;
      const at = (s: string): number[] => [...s.toUpperCase()].map((x) => [...a.toUpperCase()].indexOf(x));
      if (v.k === 'corr') {
        /* 右の三角形の i 番目の頂点は、左の i 番目（A・B・C）に重なる */
        const [i, j] = at(b).sort((x, y) => x - y);
        assert.equal(lenOf(sol), F[i === 0 ? (j === 1 ? 0 : 2) : 1], code);
      } else if (v.k === 'corra') {
        assert.equal(lenOf(sol), [F[0], F[1], 180 - F[0] - F[1]][at(b[0])[0]], code);
      } else if (v.k === 'quad') {
        const [ab, A, B, fg, G] = F;
        assert.equal(lenOf(sol), { ef: ab, bc: fg, ee: A, ff: B, cc: G, hh: 360 - A - B - G }[a], code);
      } else if (v.k === 'name') {
        /* A は、AB と CA の両方のはし。だから、それと等しい2つの辺の、両方のはしにある頂点に重なる */
        const S = v.o.slice(0, 3).map((x) => x.toUpperCase());
        const both = (x: string, y: string): string => [...x].find((c) => y.includes(c))!;
        assert.equal(mathIn(sol.answer)[0], `△ABC≡△${both(S[2], S[0])}${both(S[0], S[1])}${both(S[1], S[2])}`, code);
      } else {
        assert.equal(v.k, 'same');
        const same = [F[0], F[1]].sort().join() === [F[2], F[3]].sort().join();
        assert.equal(sol.answer, same ? 'アとイは、合同' : 'アとイは、合同ではない', code);
      }
      n++;
    }
  assert.equal(n, 200);
});

/* ================================================================
 * 4. 合同条件（レベル2）
 * ================================================================ */

/** 三角形を、3辺 [AB, BC, CA] で表して、6つの大きさ（AB・BC・CA・∠A・∠B・∠C）を出す */
function six(s: readonly number[]): number[] | null {
  const [c, a, b] = s;
  if (Math.min(a, b, c) <= 0.02 || a + b <= c * 1.0005 || b + c <= a * 1.0005 || c + a <= b * 1.0005) return null;
  const an = (x: number, y: number, z: number): number => (Math.acos((y * y + z * z - x * x) / (2 * y * z)) * 180) / Math.PI;
  return [c, a, b, an(a, b, c), an(b, c, a), an(c, a, b)];
}
/** use（6つのうちの番号）が T と同じ三角形を、いろいろな形から始めてさがす。T と重ならないものが見つかれば true */
function another(T: readonly number[], use: readonly number[], rnd: () => number): boolean {
  const want = six(T)!;
  for (let i = 0; i < 30; i++) {
    let x = T.map((v) => v * (0.35 + 1.5 * rnd()));
    for (let it = 0; it < 40; it++) {
      const v = six(x);
      if (!v) break;
      const r = use.map((k) => (k < 3 ? v[k] - want[k] : (v[k] - want[k]) / 20));
      if (Math.max(...r.map(Math.abs)) < 1e-9) {
        if (Math.max(...x.map((y, k) => Math.abs(y - T[k]))) > 0.05) return true;
        break;
      }
      /* 3つの式を、3辺について解く（ニュートン法。角3つのように1つに決まらないときは、いちばん小さい動きで） */
      const J = use.map((k) => [0, 1, 2].map((j) => {
        const y = x.slice();
        y[j] += 1e-6;
        const w = six(y);
        return w ? ((w[k] - v[k]) / 1e-6) * (k < 3 ? 1 : 1 / 20) : 0;
      }));
      const A = J.map((a, p) => [...J.map((b, q) => inner2(a, b) + (p === q ? 1e-9 : 0)), r[p]]);
      for (let p = 0; p < A.length; p++)
        for (let q = 0; q < A.length; q++) {
          if (p === q) continue;
          const f = A[q][p] / A[p][p];
          for (let c = p; c <= A.length; c++) A[q][c] -= f * A[p][c];
        }
      const w = A.map((row, p) => row[A.length] / row[p]);
      const dx = [0, 1, 2].map((j) => -J.reduce((s, a, p) => s + a[j] * w[p], 0));
      const big = Math.max(...dx.map(Math.abs));
      if (!Number.isFinite(big)) break;
      x = x.map((y, j) => y + dx[j] * Math.min(1, 1.2 / (big || 1)));
    }
  }
  return false;
}
const KEY = ['ab', 'bc', 'ca', 'aa', 'bb', 'cc'];
const uniq = new Map<string, boolean>();
/** その組み合わせが等しければ、いつも合同になるか（いくつかの三角形で、べつの形ができないかをためす） */
function decides(use: readonly number[]): boolean {
  const key = [...use].sort().join();
  const old = uniq.get(key);
  if (old !== undefined) return old;
  const rnd = dice(7);
  const v = ![[4, 5, 6], [6, 4, 5], [5, 6, 4], [4, 6, 5], [6, 5, 4], [5, 4, 6]].some((T) => another(T, use, rnd));
  uniq.set(key, v);
  return v;
}

test('合同条件：3つの組み合わせ20通りを、べつの形ができるかどうかで確かめる', () => {
  let yes = 0;
  for (const u of subsets([0, 1, 2, 3, 4, 5], 3)) {
    const sol = solveOf(theme, 'cond', [], [...u.map((i) => KEY[i]), 'turn']);
    assert.equal(sol.answer.startsWith('合同といえる'), decides(u), u.map((i) => KEY[i]).join());
    if (decides(u)) {
      yes++;
      const s = u.filter((i) => i < 3).length;
      assert.ok(sol.answer.includes(s === 3 ? '3組の辺が' : s === 2 ? '2組の辺とその間の角が' : '1組の辺とその両端の角が'), sol.answer);
    }
  }
  assert.equal(yes, 13);
});

test('合同条件：「あと1つ、何があれば？」の答えも、べつの形ができるかどうかで確かめる', () => {
  const T = ['AB=DE', 'BC=EF', 'CA=FD', '∠A=∠D', '∠B=∠E', '∠C=∠F'];
  for (const u of subsets([0, 1, 2, 3, 4, 5], 2)) {
    const sol = solveOf(theme, 'more', [], [...u.map((i) => KEY[i]), 'flip']);
    const got = mathIn(sol.answer).map((m) => T.indexOf(m.replace(/、/g, ''))).sort();
    const want = [0, 1, 2, 3, 4, 5].filter((i) => !u.includes(i) && decides([...u, i]));
    assert.deepEqual(got, want, u.map((i) => KEY[i]).join());
  }
});

/** BC を底辺にして、2つの条件に合う頂点 A（上がわ）が、いくつあるか */
function countTops(bc: number, c: readonly { k: string; v: number }[]): number {
  const B: Pt = [0, 0],
    C: Pt = [bc, 0],
    R = Math.PI / 180;
  const size = (k: string, A: Pt): number => (k === 'ab' ? far(A, B) : k === 'ca' ? far(A, C) : k === 'bb' ? angle(A, B, C) : k === 'cc' ? angle(A, C, B) : angle(B, A, C));
  /* 1つめの条件に合う A の通り道（u は 0〜1） */
  const path = ({ k, v }: { k: string; v: number }, u: number): Pt => {
    const t = Math.PI * u;
    if (k === 'ab') return [v * Math.cos(t), v * Math.sin(t)];
    if (k === 'ca') return [bc + v * Math.cos(t), v * Math.sin(t)];
    const r = bc * Math.tan((Math.PI / 2) * u) * 2;
    if (k === 'bb') return [r * Math.cos(v * R), r * Math.sin(v * R)];
    if (k === 'cc') return [bc - r * Math.cos(v * R), r * Math.sin(v * R)];
    /* ∠A が決まっているとき：∠B を 0 から 180−A まで動かす（正弦定理） */
    const b = (180 - v) * u * R,
      ab = (bc * Math.sin(Math.PI - v * R - b)) / Math.sin(v * R);
    return [ab * Math.cos(b), ab * Math.sin(b)];
  };
  const n = 6000;
  const g = (i: number): number => size(c[1].k, path(c[0], (i + 0.37) / n)) - c[1].v;
  let cnt = 0;
  for (let i = 1; i < n - 1; i++) {
    const [x, y, z] = [g(i - 1), g(i), g(i + 1)];
    if (y * z < 0 && Math.abs(y - z) < 0.5 * c[1].v) cnt++;
    /* ちょうど接しているとき（円と直線が1点でふれる） */
    else if (Math.abs(y) < Math.abs(x) && Math.abs(y) <= Math.abs(z) && x * y > 0 && y * z > 0 && Math.abs(y) < 3e-5 * c[1].v) cnt++;
  }
  return cnt;
}
test('1つに決まる？：頂点の置ける場所を数えて確かめる', () => {
  const TXT = ['三角形ができない', '1つに決まる', '1つに決まらない（2つできる）'];
  let n = 0;
  const seen = new Set<string>();
  const check = (f: string[], o: string[]): void => {
    let sol: KitSolution;
    try {
      sol = solveOf(theme, 'one', f, o);
    } catch (e) {
      assert.ok(e instanceof UserError, String(e));
      return;
    }
    const want = countTops(Number(f[0]), [
      { k: o[0], v: Number(f[1]) },
      { k: o[1], v: Number(f[2]) },
    ]);
    assert.ok(sol.answer.startsWith(TXT[want]), `one.${o.join('.')} ${f.join()}：${sol.answer}（数えると ${want}）`);
    seen.add(TXT[want]);
    n++;
  };
  const rnd = dice(3),
    pick = (a: number, b: number): string => String(a + Math.floor(rnd() * (b - a + 1)));
  for (let i = 0; i < 420; i++) {
    const [p, q] = [Math.floor(rnd() * 5), Math.floor(rnd() * 5)];
    if (p === q) continue;
    const o = ['ab', 'ca', 'bb', 'cc', 'aa'],
      val = (k: string): string => (k.length === 2 && k[0] === k[1] ? pick(3, 28) + (rnd() < 0.5 ? '0' : '5') : pick(3, 10));
    check([pick(4, 9), val(o[p]), val(o[q])], [o[p], o[q]]);
  }
  /* 円と直線が、ちょうど1点でふれる場合 */
  check(['10', '5', '30'], ['ab', 'cc']);
  check(['8', '4', '30'], ['ca', 'bb']);
  assert.ok(n > 120, String(n));
  assert.equal(seen.size, 3);
});

test('数字で見分ける：残りの角と辺の長さを計算して、重なる順があるかを調べる', () => {
  const R = Math.PI / 180;
  let yes = 0,
    no = 0;
  const check = (v: { f: string[]; o: string[] }): void => {
    const [bc, b, c, ef, x, y] = v.f.map(Number),
      sol = solveOf(theme, 'pair', v.f, v.o);
    const T1 = { A: 180 - b - c, B: b, C: c },
      A2: Record<string, number> = { [v.o[0][0].toUpperCase()]: x, [v.o[1][0].toUpperCase()]: y };
    for (const k of ['D', 'E', 'F']) if (!(k in A2)) A2[k] = 180 - x - y;
    /* 角の大きさ → 向かいの辺の長さ（正弦定理） */
    const k1 = bc / Math.sin(T1.A * R),
      k2 = ef / Math.sin(A2.D * R);
    const fits = ['DEF', 'DFE', 'EDF', 'EFD', 'FDE', 'FED'].filter((t) => Math.abs(k1 - k2) < 1e-9 && [...t].every((z, i) => Math.abs([T1.A, T1.B, T1.C][i] - A2[z]) < 1e-9));
    if (fits.length) {
      const got = /^\$△ABC≡△([DEF]{3})\$/.exec(sol.answer);
      assert.ok(got && fits.includes(got[1]), `${v.o.join()} ${v.f.join()}：${sol.answer}（${fits.join()}）`);
      yes++;
    } else {
      assert.equal(sol.answer, '合同ではない', `${v.o.join()} ${v.f.join()}`);
      no++;
    }
  };
  for (const { v } of problems(theme, 2, 400, 'pair')) if (v.k === 'pair') check({ f: v.f.map(nodesStr), o: v.o });
  assert.ok(yes > 15 && no > 8, `${yes} / ${no}`);
});

test('数字で見分ける（辺が2つ・3つ）：できる三角形をぜんぶ計算して、答えとくらべる', () => {
  const R = Math.PI / 180;
  /** できる三角形の3辺（AB・BC・CA の順）。角が間にないときは、半直線の上をさがす */
  const all = (x: number, y: number, k: string, z: number): number[][] => {
    if (k === 'ca' || k === 'fd') return [[x, y, z]];
    if (k === 'bb' || k === 'ee') return [[x, y, Math.hypot(x * Math.cos(z * R) - y, x * Math.sin(z * R))]];
    const [n, o] = k === 'aa' || k === 'dd' ? [x, y] : [y, x],
      out: number[][] = [];
    const f = (t: number): number => Math.hypot(t * Math.cos(z * R) - n, t * Math.sin(z * R)) - o;
    const step = (2 * (n + o)) / 4000;
    for (let i = 0; i < 4000; i++) {
      let p = i * step + 1e-7,
        q = p + step;
      if (f(p) * f(q) > 0) continue;
      for (let j = 0; j < 60; j++) {
        const c = (p + q) / 2;
        if (f(p) * f(c) <= 0) q = c;
        else p = c;
      }
      out.push([x, y, p]);
    }
    return out;
  };
  const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-6;
  /** △DEF の辺 pq の長さ */
  const S = (t: number[], p: string, q: string): number => t[['DE', 'EF', 'FD'].findIndex((s) => s.includes(p) && s.includes(q))];
  const fits = (a: number[], b: number[], m: string): boolean => near(a[0], S(b, m[0], m[1])) && near(a[1], S(b, m[1], m[2])) && near(a[2], S(b, m[2], m[0]));
  const some = (a: number[], b: number[]): boolean => ['DEF', 'DFE', 'EDF', 'EFD', 'FDE', 'FED'].some((m) => fits(a, b, m));
  const seen: Record<string, number> = {};
  for (const { v } of problems(theme, 2, 600, 'pairs')) {
    if (v.k !== 'pairs') continue;
    const n = v.f.map((x) => Number(nodesStr(x))),
      ans = solveOf(theme, 'pairs', v.f.map(nodesStr), v.o).answer;
    const A = all(n[0], n[1], v.o[0], n[2]),
      B = all(n[3], n[4], v.o[1], n[5]);
    const got = /≡△([DEF]{3})/.exec(ans);
    const id = `${v.o.join()} ${n.join()}：${ans}`;
    assert.ok(A.length && B.length, id);
    if (got) assert.ok(A.every((a) => B.every((b) => fits(a, b, got[1]))), id);
    else {
      assert.ok(A.some((a) => B.some((b) => !some(a, b))), id);
      if (ans === '合同ではない') assert.ok(A.every((a) => B.every((b) => !some(a, b))), id);
    }
    const kind = got ? (ans.includes('3組') ? 'sss' : 'sas') : ans;
    seen[kind] = (seen[kind] ?? 0) + 1;
  }
  for (const k of ['sss', 'sas', '合同ではない']) assert.ok(seen[k] > 5, `${k} ${seen[k]}`);
  assert.equal(solveOf(theme, 'pairs', ['7', '5', '40', '7', '5', '40'], ['aa', 'dd', 'same']).answer, '合同とはいえない');
  throwsUser(theme, 'pairs', ['5', '7', '60', '5', '7', '8'], ['bb', 'fd', 'turn'], 'そろえて');
  throwsUser(theme, 'pairs', ['5', '7', '13', '5', '7', '8'], ['ca', 'fd', 'turn'], '三角形になりません');
  throwsUser(theme, 'pairs', ['9', '4', '60', '9', '4', '60'], ['aa', 'dd', 'turn'], 'かけません');
  throwsUser(theme, 'pairs', ['5', '7', '60', '5', '7', '60'], ['aa', 'dd', 'turn'], 'たまたま');
});

test('けた数の多い小数・直角・細長い図でも、字がはみ出したり、題が長くなりすぎたりしない', () => {
  const V: [string, string[], string[]][] = [
    ['corr', ['2.35', '3.14', '4'], ['efd', 'de', 'turn']],
    ['corr', ['12.34', '12.34', '15.5'], ['fde', 'ef', 'flip']],
    ['quad', ['12.5', '110', '75.5', '15.25', '80.5'], ['ef', 'turn']],
    ['quad', ['3.25', '90', '100', '4.75', '70'], ['bc', 'turn']],
    ['quad', ['5', '90', '90', '6', '90'], ['hh', 'flip']],
    ['pair', ['12.75', '60.5', '70.5', '12.75', '60.5', '70.5'], ['ee', 'ff', 'turn']],
    ['far', ['19', '28'], ['pond']],
    ['pairs', ['12.75', '10.5', '60.5', '10.5', '12.75', '60.5'], ['bb', 'ee', 'turn']],
    ['pairs', ['6', '6', '6', '6', '6', '6'], ['ca', 'fd', 'turn']],
    ['pairs', ['6', '6', '40', '6', '6', '40'], ['bb', 'ee', 'flip']],
  ];
  for (const [k, f, o] of V) assert.deepEqual(lintVals(theme, vals(k, f, o)).problems, [], `${k}.${o.join('.')} ${f.join()}`);
  /* 答えを数えるところの字が、問題文に、はじめから書いていない */
  assert.ok(!/[0-9] と/.test(theme.ask(theme.read(vals('same', [6, 3, 6, 4], ['quarter']))).text!));
  /* 2段の証明では、なぜ先にべつの三角形を見るのかを言う */
  assert.ok(theme.solve(theme.read(vals('wing', [], ['bb', 'bd', 'ab']))).S.some((s) => s.desc?.includes('まだ材料が足りない')));
});

test('合同な三角形さがし：見つけた組は、仮定に合うどの形でも重なる。言い切れない図には、重ならない形がある', () => {
  let not = 0;
  for (const [i, it] of ITEMS.entries()) {
    const f = figOf(it.f),
      src = f.shapes[0].src;
    const sol = solveOf(theme, 'find', [], [it.v]);
    const d = new Dia(src);
    const hyp = [...(f.base?.(d) ?? []).flatMap((g) => g.f), ...it.h.flatMap((h) => f.hyps.find((x) => x.v === h)!.f)].map((x) => factMx(d, x));
    const ring: Gap[] = (src.circles ?? []).filter((r) => r.o).map((r) => (P) => nm(r.on).slice(1).map((x) => (far(P[x], P[r.o!]) - far(P[nm(r.on)[0]], P[r.o!])) / wide(P)));
    const S = sample(src.pts, src, hyp, 6, 100 + i, ring);
    assert.ok(S.length >= 2, it.v);
    const m = mathIn(sol.answer)[0];
    if (m) for (const P of S) assert.ok(worst(gapOf(m, src)!, P) < 1e-6, `${it.v}：${m}`);
    else {
      assert.equal(sol.answer, '合同とは言い切れない');
      const [a, b] = src.tris!;
      const wild = [0, 1, 2, 3, 4, 5].flatMap((k) => sample(sol.S.map((s) => (s.fig ? pointsOf(s.fig) : {})).find((P) => Object.keys(P).length === Object.keys(src.pts).length) ?? src.pts, src, hyp, 6, 200 + 10 * i + k, ring));
      const move = sol.S.flatMap((s) => (s.tween ? [pointsOf(s.tween(1))] : [])).filter((P) => Object.keys(P).length === Object.keys(src.pts).length);
      assert.ok([...S, ...wild, ...move].some((P) => worst(gapOf(`△${a}≡△${b}`, src)!, P) > 0.01), `${it.v}：重ならない形が見つからない`);
      not++;
    }
  }
  assert.equal(not, 4);
});

/* ================================================================
 * 5. 証明のしくみ・作図・きょり（レベル3・4）
 * ================================================================ */

/** 項目の名前の1文字めと、図 */
const FIG: Record<string, string> = { c: 'cross', k: 'kite', s: 'share', b: 'bis', p: 'perp', d: 'diag', w: 'wing', t: 'trap', q: 'sqin' };
const srcOf = (v: string): Diagram => figOf(FIG[v[0]]).shapes[0].src;
/** その型の選択肢を、ぜんぶ組み合わせる */
function choices(k: string): string[][] {
  const O = theme.kinds.find((x) => x.k === k)!.o ?? [];
  return O.reduce<string[][]>((A, o) => A.flatMap((a) => o.items.map((x) => [...a, x.v])), [[]]);
}
test('仮定と結論・まちがい直し・証明から分かること・作図・図を変えても：どの項目も、共通の約束を守っている', () => {
  for (const k of ['hyp', 'fix', 'ext', 'con', 'gen', 'find'])
    for (const o of choices(k)) assert.deepEqual(lintSolution(solveOf(theme, k, [], o)), [], `${k}.${o.join('.')}`);
});

test('証明から分かること：答えの式は、もとの証明の図の、どの形でも成り立つ', () => {
  for (const [i, [v]] of choices('ext').entries()) {
    const sol = solveOf(theme, 'ext', [], [v]),
      src = srcOf(v);
    const P = pointsOf(sol.S.map((s) => s.fig).find((f) => f)!);
    /* はじめの行（合同の証明）に出てくる式を、ぜんぶ仮定として、ほかの形をつくる */
    const known = formulas(sol.S[0].lines.map((l) => (l.kind === 'text' ? l.t : '')), src).map((x) => x.m);
    const S = [P, ...sample(P, src, known, 3, i)];
    assert.ok(known.length >= 4 && S.length >= 3, `${v}：${known.length} ${S.length}`);
    const got = formulas([sol.answer], src);
    assert.ok(got.length >= 3, v);
    for (const { m, g } of got) {
      for (const Q of S) assert.ok(worst(g, Q) < 1e-6, `${v}：${m}`);
      /* 証明の材料に使ったものを、「新しく分かること」に入れていない */
      assert.ok(!known.includes(m.replace(/、/g, '')), `${v}：${m} は、もう分かっている`);
    }
  }
});

test('図を変えても使える？：仮定をくずしたときだけ、結論がくずれる', () => {
  for (const [b, w] of choices('gen')) {
    const sol = solveOf(theme, 'gen', [], [b, w]);
    assert.match(sol.answer, w === 'off' ? /^使えない。/ : w === 'mea' ? /^証明したことにはならない/ : /^そのまま使える。/, `${b}.${w}`);
    if (w === 'mea') continue;
    const goal = mathIn(sol.answer)[0].replace(/[。、]/g, '');
    const figs = sol.S.flatMap((s) => (s.fig ? [pointsOf(s.fig)] : [])).filter((P) => Object.keys(P).length > 3);
    const src = srcOf(b);
    const err = figs.map((P) => worst(gapOf(goal, src)!, P));
    if (w === 'off') assert.ok(Math.max(...err) > 0.02, `${b}.${w}：くずれた図が無い`);
    else assert.ok(Math.max(...err) < 1e-6, `${b}.${w}`);
    /* はじめと終わりで、本当に形が変わっている */
    const [P, Q] = [figs[0], figs[figs.length - 1]];
    assert.ok(w === 'off' || Object.keys(P).some((k) => figs.some((R) => far(P[k], R[k]) > 0.05 * wide(P))) || far(Q[Object.keys(Q)[0]], P[Object.keys(P)[0]]) > 0, `${b}.${w}：図が変わっていない`);
  }
});

test('作図のわけ：コンパスの跡のとおりの図で、結論が数値でも成り立つ', () => {
  for (const [v] of choices('con')) {
    const sol = solveOf(theme, 'con', [], [v]);
    const goal = mathIn(sol.answer)[0];
    const fig = sol.S[sol.S.length - 1].fig!;
    assert.ok(worst(gapOf(goal, { segs: [] })!, pointsOf(fig)) < 1e-6, `${v}：${goal}`);
  }
});

test('はかれないきょり：答えは、図のほんとうの長さの比とも合う', () => {
  for (const [f, o] of [
    [['30', '20'], 'pond'],
    [['18', '15'], 'river'],
    [['120', '150'], 'ship'],
    [['7', '6'], 'river'],
  ] as const) {
    const sol = solveOf(theme, 'far', [...f], [o]);
    assert.equal(sol.answer, `${f[0]} m`, o);
    /* 図の中で、はかる所と、知りたい所が同じ長さになっている（△の式を読んで、その頂点で確かめる） */
    const ans = sol.S.flatMap((s) => s.lines.flatMap((l) => (l.kind === 'eq' ? [] : l.kind === 'text' ? mathIn(l.t) : []))).find((m) => m.includes('≡'));
    const P = sol.S.map((s) => (s.fig ? pointsOf(s.fig) : {})).filter((x) => Object.keys(x).length >= 5).pop();
    if (ans && P && nm(ans).every((x) => P[x])) assert.ok(worst(gapOf(ans, { segs: [] })!, P) < 1e-6, `${o}：${ans}`);
  }
});

/* ================================================================
 * 6. 入力の画面
 * ================================================================ */

test('数の欄が無い型は、はじめに出ている選択のままで解ける', () => {
  for (const k of theme.kinds) {
    if (k.f.length) continue;
    /* 画面からは、空の欄が1つ来ることがある */
    for (const f of [[], ['']]) {
      const sol = solveOf(theme, k.k, f, (k.o ?? []).map((o) => o.items[0].v));
      assert.deepEqual(lintSolution(sol), [], k.k);
    }
  }
});

test('解けない入力は、画面に出せる文で断る', () => {
  throwsUser(theme, 'cross', [], ['ao', 'ao', 'sd'], '同じ仮定が2つ');
  throwsUser(theme, 'cross', [], ['ao', 'co', 'ao'], '結論の');
  throwsUser(theme, 'cond', [], ['ab', 'ab', 'bc', 'turn'], '同じものが2つ');
  throwsUser(theme, 'more', [], ['ab', 'ab', 'turn'], '同じものが2つ');
  throwsUser(theme, 'name', [], ['de', 'de', 'ef', 'turn'], '同じ辺が2回');
  throwsUser(theme, 'corr', ['1', '2', '3'], ['efd', 'de', 'turn'], '三角形ができません');
  throwsUser(theme, 'corr', ['', '5', '6'], ['efd', 'de', 'turn']);
  throwsUser(theme, 'corr', ['0', '5', '6'], ['efd', 'de', 'turn']);
  throwsUser(theme, 'corra', ['100', '80'], ['efd', 'ee', 'turn'], '180°');
  throwsUser(theme, 'quad', ['4', '170', '170', '6', '80'], ['bc', 'turn']);
  throwsUser(theme, 'one', ['7', '5', '200'], ['ab', 'bb'], '160°');
  throwsUser(theme, 'one', ['7', '5', '6'], ['ab', 'ab'], '同じものが2つ');
  throwsUser(theme, 'pair', ['6', '100', '90', '6', '60', '70'], ['dd', 'ee', 'turn'], '180°');
  throwsUser(theme, 'far', ['30', '2'], ['pond'], '近い長さ');
  throwsUser(theme, 'far', ['0', '20'], ['pond']);
  throwsUser(theme, 'zzz', [], []);
});

test('画面に触れる文字・ほかの単元の部品を使っていない', async () => {
  const { readFileSync, readdirSync } = await import('node:fs');
  const dir = new URL('../../src/steps/congruent/', import.meta.url);
  for (const f of [...readdirSync(dir).map((x) => new URL(x, dir)), new URL('../../src/kit/proof.ts', import.meta.url)]) {
    const s = readFileSync(f, 'utf8');
    assert.doesNotMatch(s, /\bdocument\.|\bwindow\.|innerHTML/, f.pathname);
    if (!f.pathname.endsWith('main.ts')) assert.doesNotMatch(s, /from '[^']*(?:\/shell\/|core\/(?:dom|anim|nav|share|icons|metrics)|steps\/)/, f.pathname);
  }
});

/* ================================================================
 * 7. 証明の部品（src/kit/proof.ts）
 * ================================================================ */

const WING: Diagram = {
  pts: { A: [3, 6], B: [0, 0], C: [6, 0], D: [1.2, 2.4], E: [4.8, 2.4] },
  lines: ['ADB', 'AEC'],
  segs: ['AB', 'AC', 'BE', 'CD'],
  tris: ['ABE', 'ACD'],
};
/** 先頭の説明にある「いちばん短い使い方」 */
function solveProof(src: Diagram, giv: (d: Dia) => Given[], goal: Fact, packs: readonly Pack[] = [BASE], cand: (d: Dia) => Given[] = () => []): KitSolution {
  const q = prepare(src, giv, goal, packs);
  assert.ok(q, '図がかけない');
  const b = steps(),
    alt = '図',
    text = `${q.givens.map((g) => g.t).join('、')} **ならば** $${factMx(q.d, goal)}$`;
  if (!q.proof) return b.done({ ...writeShort(b, q, { alt, sentence: text, cand: cand(q.d) }), doneGoal: '何が足りないか、分かった！' });
  const w = new ProofWriter(b, q.proof, new ProofFig(q.d), { alt });
  b.start([say(text)], { label: '問題を読む', goal: '何を証明するのかを、つかむ', desc: '「〜ならば…」の形の文', fig: w.F.scene(w.look([])) });
  w.all();
  return b.done({ answer: '証明できた', check: checkText(q.proof), doneGoal: '仮定から結論まで、つながった！' });
}

test('部品：先頭の説明の例が、そのとおりに動く', () => {
  const hy = (d: Dia): Given[] => [given(d, eqS('AB', 'AC')), given(d, eqS('AE', 'AD'))];
  assert.deepEqual(answerOf(prepare(WING, hy, eqS('BE', 'CD'))!.proof!), [
    '$△ABE$ と $△ACD$ において、',
    '仮定より、',
    '　　$AB=AC$ …①',
    '　　$AE=AD$ …②',
    '共通な角だから、',
    '　　$∠BAE=∠CAD$ …③',
    '①、②、③より、2組の辺とその間の角がそれぞれ等しいから、',
    '　　$△ABE≡△ACD$',
    '合同な図形の対応する辺は等しいから、',
    '　　$BE=CD$',
  ]);
  assert.deepEqual(lintSolution(solveProof(WING, hy, eqS('BE', 'CD'))), []);
  const short = solveProof(WING, (d) => [given(d, eqS('AB', 'AC'))], eqS('BE', 'CD'), [BASE], (d) => [given(d, eqS('AE', 'AD')), given(d, eqS('BE', 'CD'))]);
  assert.deepEqual(lintSolution(short), []);
  assert.equal(short.answer, 'この仮定だけでは、$BE=CD$ は証明できない');
  assert.match(short.check!, /\$AE=AD\$/);
  /* 仮定どうしが合わないと、図がかけない */
  assert.equal(prepare(WING, (d) => [given(d, degA('BAE', 90)), given(d, degA('ABE', 95))], eqS('BE', 'CD')), null);
});

/* ---- 先頭の説明にある「あとから足す」の例（中点連結定理） ---- */
const halfS = (a: string, b: string): Fact => ({ k: 'halfS', a, b });
defineFact('halfS', {
  key: (d, f) => `${d.segKey(f.a)} ${d.segKey(f.b!)}`,
  mx: (_, f) => `${f.a}=[1/2]${f.b}`,
  err: (d, f) => [(d.len(f.a) - d.len(f.b!) / 2) / d.size],
});
const midline: Rule = ({ d, know, say: tell }) => {
  for (const t of d.allTris())
    for (const i of [0, 1, 2]) {
      const [a, b, c] = [0, 1, 2].map((k) => names(t)[(i + k) % 3]);
      for (const m of d.between(a, b))
        for (const n of d.between(a, c)) {
          const from = [eqS(a + m, b + m), eqS(a + n, c + n)];
          if (!d.drawn(m, n) || !from.every(know)) continue;
          const by: By = { r: 'midline', t: '{*}、中点連結定理から、', from };
          tell(parL(m + n, b + c), by);
          tell(halfS(m + n, b + c), by);
        }
    }
};
defineRule('midline', {
  word: '中点連結定理',
  src: '中点連結定理',
  label: '中点連結定理を使う',
  desc: (_p, m) => `2つの辺のまん中を結んだ線分だから、$${m.f.b}$ と平行で、長さは半分`,
  ng: ['given', 'alt', 'look'],
  reply: '2つの辺の、まん中の点を結んだ線分があるときに使うきまりだよ',
  why: (_w, _m, now) => ({ title: 'なぜ、平行で半分になるの？', rule: '小さい三角形と、全体の三角形は **相似** で、相似比は $1:2$ だから。', blocks: [{ fig: now }, { lines: [left('1:2')] }], warn: 'まん中の点でないときは、使えない。' }),
});
const MID: Pack = { rules: [midline] };

test('部品：きまり・事実・言葉を、あとから足せる', () => {
  const src: Diagram = {
    pts: { A: [2, 5], B: [0, 0], C: [6, 0], D: [7, 4], E: [1, 2.5], F: [3, 0], G: [6.5, 2], H: [4.5, 4.5] },
    lines: ['AEB', 'BFC', 'CGD', 'DHA'],
    segs: ['AB', 'BC', 'CD', 'DA', 'AC', 'EF', 'HG', 'EH', 'FG'],
  };
  const hy = (d: Dia): Given[] => [['AE', 'BE'], ['BF', 'CF'], ['CG', 'DG'], ['DH', 'AH']].map(([a, b]) => given(d, eqS(a, b)));
  /* BASE だけでは言えない。足せば言える */
  assert.equal(prepare(src, hy, parL('EF', 'AC'))!.proof, null);
  const q = prepare(src, hy, halfS('EF', 'AC'), [BASE, MID])!;
  assert.deepEqual(answerOf(q.proof!), ['仮定より、', '　　$AE=BE$ …①', '　　$BF=CF$ …②', '①、②より、中点連結定理から、', '　　$EF=[1/2]AC$']);
  assert.deepEqual(q.proof!.unused, [2, 3]);
  assert.deepEqual(lintSolution(solveProof(src, hy, halfS('EF', 'AC'), [BASE, MID])), []);
  /* 四角形の各辺の中点を結ぶと、平行四辺形（補助線になる対角線は、はじめから図に入れておく） */
  const p = prepare({ ...src, segs: [...src.segs, 'BD'] }, hy, isA('EFGH', '平行四辺形'), [BASE, PARA, MID])!.proof!;
  assert.equal(p.moves[p.moves.length - 1].math, '"四角形"EFGH"は平行四辺形である"');
  assert.deepEqual(checkProof(p, 4), []);
});

/* ---- ほかの単元で使うきまりのたば。教科書によく出る証明を、ひと通り ---- */
interface Case {
  t: string;
  packs: Pack[];
  g: Diagram;
  h: (d: Dia) => Given[];
  goal: Fact;
  /** 答案の、さいごの条件や根拠（ここに、そのたばの言葉が出てくる） */
  has: string[];
  /** 答案ぜんぶ（見本として、いくつかだけ） */
  all?: string[];
}
const G = given;
const para = (n: string): Given => ({ t: `四角形 $${n}$ は平行四辺形`, f: [isA(n, '平行四辺形')] });
const TWO: Diagram = { pts: { O: [0, 0], A: [5, 3], B: [5, -3], P: [6.4, 0] }, segs: ['OA', 'OB', 'OP', 'PA', 'PB'], tris: ['OAP', 'OBP'] };
const CASES: Case[] = [
  {
    t: '角の二等分線の上の点から、2辺にひいた垂線',
    packs: [BASE, RIGHT],
    g: TWO,
    h: (d) => [G(d, eqA('AOP', 'BOP')), G(d, perpL('PA', 'OA')), G(d, perpL('PB', 'OB'))],
    goal: eqS('PA', 'PB'),
    has: ['直角三角形の斜辺と1つの鋭角がそれぞれ等しい'],
    all: [
      '$△OAP$ と $△OBP$ において、',
      '仮定より、',
      '　　$∠AOP=∠BOP$ …①',
      '共通な辺だから、',
      '　　$OP=OP$ …②',
      '$PA⊥OA$、$PB⊥OB$ より、',
      '　　$∠A=∠B=90°$ …③',
      '①、②、③より、直角三角形の斜辺と1つの鋭角がそれぞれ等しいから、',
      '　　$△OAP≡△OBP$',
      '合同な図形の対応する辺は等しいから、',
      '　　$PA=PB$',
    ],
  },
  { t: '2辺までの距離が等しい点', packs: [BASE, RIGHT], g: TWO, h: (d) => [G(d, eqS('PA', 'PB')), G(d, perpL('PA', 'OA')), G(d, perpL('PB', 'OB'))], goal: eqA('AOP', 'BOP'), has: ['直角三角形の斜辺と他の1辺がそれぞれ等しい'] },
  {
    t: '直角二等辺三角形の頂点を通る直線に、2本の垂線',
    packs: [BASE, RIGHT, SUM],
    g: { pts: { D: [0, 0], A: [3, 0], E: [8, 0], B: [0, 5], C: [8, 3] }, lines: ['DAE'], segs: ['DE', 'AB', 'AC', 'BC', 'BD', 'CE'], tris: ['ABD', 'CAE'] },
    h: (d) => [G(d, eqS('AB', 'AC')), G(d, degA('BAC', 90)), G(d, perpL('BD', 'DE')), G(d, perpL('CE', 'DE'))],
    goal: eqS('BD', 'AE'),
    has: ['$∠BAD=90°-∠CAE$', '$∠ACE=90°-∠CAE$', '直角三角形の斜辺と1つの鋭角がそれぞれ等しい'],
  },
  {
    t: '二等辺三角形の頂点から、向かいの辺へひいた2本の垂線',
    packs: [BASE, RIGHT],
    g: { pts: { A: [3, 6], B: [0, 0], C: [6, 0], D: [4.8, 2.4], E: [1.2, 2.4] }, lines: ['AEB', 'ADC'], segs: ['AB', 'AC', 'BC', 'BD', 'CE'], tris: ['ABD', 'ACE'] },
    h: (d) => [G(d, eqS('AB', 'AC')), G(d, perpL('BD', 'AC')), G(d, perpL('CE', 'AB'))],
    goal: eqS('BD', 'CE'),
    has: ['直角三角形の斜辺と1つの鋭角がそれぞれ等しい'],
  },
  {
    t: '底辺の上の等しい線分',
    packs: [BASE, ISO],
    g: { pts: { A: [4, 5], B: [0, 0], D: [2.4, 0], E: [5.6, 0], C: [8, 0] }, lines: ['BDEC'], segs: ['AB', 'AC', 'BC', 'AD', 'AE'], tris: ['ABD', 'ACE'] },
    h: (d) => [G(d, eqS('AB', 'AC')), G(d, eqS('BD', 'CE'))],
    goal: eqS('AD', 'AE'),
    has: ['①より、二等辺三角形の底角は等しいから、', '2組の辺とその間の角がそれぞれ等しい'],
  },
  { t: '角の二等分線と平行線', packs: [BASE, ISO], g: { pts: { A: [1.5, 4], D: [6, 4], B: [0, 0], C: [7, 0] }, segs: ['AB', 'BC', 'AD', 'BD'] }, h: (d) => [G(d, parL('AD', 'BC')), G(d, eqA('ABD', 'CBD'))], goal: eqS('AB', 'AD'), has: ['平行線の錯角は等しい', '2つの角が等しい三角形は二等辺三角形だから'] },
  {
    t: '折り返した長方形の重なる部分',
    packs: [BASE, ISO],
    g: { pts: { A: [0, 4], D: [7, 4], B: [0, 0], C: [7, 0], F: [2.6, 4] }, lines: ['AFD'], segs: ['AB', 'BC', 'CD', 'AD', 'BD', 'BF'] },
    h: (d) => [G(d, parL('AD', 'BC')), G(d, eqA('FBD', 'CBD'))],
    goal: isA('FBD', '二等辺三角形'),
    has: ['2つの辺が等しいから、'],
  },
  { t: '頂角の二等分線', packs: [BASE, ISO], g: { pts: { A: [3, 6], B: [0, 0], M: [3, 0], C: [6, 0] }, lines: ['BMC'], segs: ['AB', 'AC', 'BC', 'AM'] }, h: (d) => [G(d, eqS('AB', 'AC')), G(d, eqA('BAM', 'CAM'))], goal: perpL('AM', 'BC'), has: ['二等辺三角形の頂角の二等分線は、底辺を垂直に2等分する'] },
  {
    t: '対角線の交点を通る直線',
    packs: [BASE, PARA],
    g: { pts: { A: [2, 4], B: [0, 0], C: [6, 0], D: [8, 4], O: [4, 2], E: [3.2, 4], F: [4.8, 0] }, lines: ['AOC', 'BOD', 'EOF', 'AED', 'BFC'], segs: ['AB', 'BC', 'CD', 'DA', 'AC', 'BD', 'EF'], tris: ['AOE', 'COF'] },
    h: () => [para('ABCD')],
    goal: eqS('OE', 'OF'),
    has: ['平行四辺形の対角線は、それぞれの中点で交わるから、', '1組の辺とその両端の角がそれぞれ等しい'],
  },
  {
    t: '対角線に下ろした2本の垂線',
    packs: [BASE, RIGHT, PARA],
    g: { pts: { A: [2, 4], B: [0, 0], C: [6, 0], D: [8, 4], E: [2.6, 1.3], F: [5.4, 2.7] }, lines: ['BEFD'], segs: ['AB', 'BC', 'CD', 'DA', 'BD', 'AE', 'CF'], tris: ['ABE', 'CDF'] },
    h: (d) => [para('ABCD'), G(d, perpL('AE', 'BD')), G(d, perpL('CF', 'BD'))],
    goal: eqS('AE', 'CF'),
    has: ['平行四辺形の向かい合う辺は等しいから、', '直角三角形の斜辺と1つの鋭角がそれぞれ等しい'],
  },
  {
    t: '辺の上に等しい長さ',
    packs: [BASE, PARA],
    g: { pts: { A: [2, 4], B: [0, 0], C: [6, 0], D: [8, 4], E: [2, 0], F: [6, 4] }, lines: ['BEC', 'AFD'], segs: ['AB', 'BC', 'CD', 'DA', 'AE', 'CF'] },
    h: (d) => [para('ABCD'), G(d, eqS('BE', 'DF'))],
    goal: isA('AECF', '平行四辺形'),
    has: ['1組の向かい合う辺が平行でその長さが等しい'],
  },
  {
    t: '対角線の上に等しい長さ',
    packs: [BASE, PARA],
    g: { pts: { A: [2, 4], B: [0, 0], C: [6, 0], D: [8, 4], O: [4, 2], E: [2, 1], F: [6, 3] }, lines: ['AOC', 'BEOFD'], segs: ['AB', 'BC', 'CD', 'DA', 'AC', 'BD', 'AE', 'EC', 'CF', 'FA'] },
    h: (d) => [para('ABCD'), G(d, eqS('BE', 'DF'))],
    goal: isA('AECF', '平行四辺形'),
    has: ['対角線がそれぞれの中点で交わる'],
  },
  {
    t: 'まん中で交わる2つの線分',
    packs: [BASE, PARA],
    g: { pts: { A: [2, 4], B: [0, 0], C: [6, 0], D: [8, 4], O: [4, 2] }, lines: ['AOC', 'BOD'], segs: ['AB', 'BC', 'CD', 'DA', 'AC', 'BD'] },
    h: (d) => [G(d, eqS('AO', 'CO')), G(d, eqS('BO', 'DO'))],
    goal: isA('ABCD', '平行四辺形'),
    has: ['対角線がそれぞれの中点で交わる'],
  },
  {
    t: '辺に平行な線',
    packs: [BASE, SIM],
    g: { pts: { A: [3, 6], B: [0, 0], C: [8, 0], D: [1.5, 3], E: [5.5, 3] }, lines: ['ADB', 'AEC'], segs: ['AB', 'AC', 'BC', 'DE'], tris: ['ADE', 'ABC'] },
    h: (d) => [G(d, parL('DE', 'BC'))],
    goal: ratioF('AD', 'AB', 'AE', 'AC'),
    has: ['2組の角がそれぞれ等しい', '相似な図形の対応する辺の比は等しいから、'],
  },
  {
    t: '直角の頂点からひいた垂線',
    packs: [BASE, SIM],
    g: { pts: { B: [0, 0], H: [2, 0], C: [10, 0], A: [2, 4] }, lines: ['BHC'], segs: ['AB', 'AC', 'BC', 'AH'] },
    h: (d) => [G(d, degA('BAC', 90)), G(d, perpL('AH', 'BC'))],
    goal: prodF('AB', 'AB', 'BH', 'BC'),
    has: ['2組の角がそれぞれ等しい'],
    all: [
      '$△BHA$ と $△BAC$ において、',
      '共通な角だから、',
      '　　$∠ABH=∠CBA$ …①',
      '$∠BAC=90°$、$AH⊥BC$ より、',
      '　　$∠AHB=∠CAB=90°$ …②',
      '①、②より、2組の角がそれぞれ等しいから、',
      '　　$△BHA∽△BAC$',
      '相似な図形の対応する辺の比は等しいから、',
      '　　$AB:CB=BH:BA$ …③',
      '③より、外側の積と内側の積は等しいから、',
      '　　$AB^2=BH×BC$',
    ],
  },
  {
    t: '長さが分かっている図',
    packs: [BASE, SIM],
    g: { pts: { A: [0, 0], B: [12, 0], C: [5, 7.483314773547883], D: [3, 0], E: [2.2222222222222223, 3.325917677132392] }, lines: ['ADB', 'AEC'], segs: ['AB', 'AC', 'BC', 'DE'], tris: ['ABC', 'AED'] },
    h: (d) => [G(d, lenS('AB', 12, 'cm')), G(d, lenS('AC', 9, 'cm')), G(d, lenS('AD', 3, 'cm')), G(d, lenS('AE', 4, 'cm'))],
    goal: ratioF('BC', 'ED', 'AB', 'AE'),
    has: ['$AB:AE=12:4=3:1$ …①', '2組の辺の比とその間の角がそれぞれ等しい'],
  },
  {
    t: '正三角形の中の 60°',
    packs: [BASE, SIM, SUM],
    g: { pts: { A: [4, 6.928], B: [0, 0], P: [3, 0], C: [8, 0], D: [7.0625, 1.6238] }, lines: ['BPC', 'ADC'], segs: ['AB', 'AC', 'BC', 'AP', 'PD'], tris: ['ABP', 'PCD'] },
    h: (d) => [{ t: '$△ABC$ は正三角形', f: [eqS('AB', 'BC'), eqS('BC', 'CA'), degA('ABC', 60), degA('BCA', 60), degA('CAB', 60)], why: '正三角形の1つの角は $60°$ だから、' }, G(d, degA('APD', 60))],
    goal: ratioF('AB', 'PC', 'BP', 'CD'),
    has: ['2組の角がそれぞれ等しい'],
  },
  { t: '砂時計の形', packs: [BASE, SIM], g: { pts: { A: [0, 4], B: [5, 4], O: [2.4, 2.4], C: [-1.5, 0], D: [6, 0] }, lines: ['AOD', 'BOC'], segs: ['AB', 'CD', 'AD', 'BC'], tris: ['OAB', 'ODC'] }, h: (d) => [G(d, parL('AB', 'CD'))], goal: ratioF('OA', 'OD', 'AB', 'DC'), has: ['対頂角は等しいから、', '2組の角がそれぞれ等しい'] },
  {
    t: '円の中で交わる2つの弦',
    packs: [BASE, SIM, CIRCLE],
    g: { pts: { A: [-3.8, 1.6], B: [3.2, 2.6], C: [-2.6, -3.2], D: [3.6, -2], P: [0, 0] }, lines: ['APD', 'BPC'], circles: [{ on: 'ABDC' }], segs: ['AD', 'BC', 'AB', 'CD'], tris: ['PAB', 'PCD'] },
    h: () => [{ t: '4点 $A$、$B$、$C$、$D$ は円の上にある', f: [] }],
    goal: ratioF('PA', 'PC', 'PB', 'PD'),
    has: ['に対する円周角は等しいから、', '2組の角がそれぞれ等しい'],
  },
  {
    t: '直径と垂線',
    packs: [BASE, SIM, CIRCLE],
    g: { pts: { A: [-5, 0], O: [0, 0], B: [5, 0], C: [1.4, 4.8], H: [1.4, 0] }, lines: ['AOHB'], circles: [{ on: 'ABC', o: 'O' }], segs: ['AB', 'AC', 'BC', 'CH'], tris: ['ABC', 'ACH'] },
    h: (d) => [{ t: '$AB$ は円 $O$ の直径', f: [] }, G(d, perpL('CH', 'AB'))],
    goal: ratioF('AB', 'AC', 'AC', 'AH'),
    has: ['半円の弧に対する円周角は $90°$ だから、'],
  },
];
/** 中心をかいていない円：4つめからの点が、はじめの3点の円の上にあること（円周角が等しい、で見る） */
const onRing = (src: Diagram): Gap[] =>
  (src.circles ?? []).map((r): Gap => {
    const n = nm(r.on);
    if (r.o) return (P) => n.slice(1).map((x) => (far(P[x], P[r.o!]) - far(P[n[0]], P[r.o!])) / wide(P));
    return (P) => {
      const [a, b, c] = n.slice(0, 3).map((x) => P[x]);
      const k = 2 * crs(minus(b, a), minus(c, a)),
        [u, v] = [minus(b, a), minus(c, a)].map((q) => inner(q, q));
      const o: Pt = [a[0] + (minus(c, a)[1] * u - minus(b, a)[1] * v) / k, a[1] + (minus(b, a)[0] * v - minus(c, a)[0] * u) / k];
      return n.slice(3).map((x) => (far(P[x], o) - far(a, o)) / wide(P));
    };
  });

test('部品：直角三角形・二等辺三角形・平行四辺形・相似・円の証明を、教科書の言葉で書ける', () => {
  for (const [i, c] of CASES.entries()) {
    const q = prepare(c.g, c.h, c.goal, c.packs);
    assert.ok(q?.proof, c.t);
    const A = answerOf(q.proof);
    if (c.all) assert.deepEqual(A, c.all, c.t);
    for (const h of c.has) assert.ok(A.some((x) => x.includes(h)), `${c.t}：「${h}」が無い\n${A.join('\n')}`);
    /* 成り立たないことを導いていない・どの行も、ほかの形でも成り立つ */
    const pr = new Prover(q.d, q.givens, { packs: c.packs });
    pr.everything();
    assert.deepEqual(pr.odd, [], c.t);
    assert.deepEqual(checkProof(q.proof, 3), [], c.t);
    /* 同じことを、部品を使わない道具でも調べる */
    const hyp = q.givens.flatMap((g) => g.f).map((f) => factMx(q.d, f));
    const S = [q.d.P, ...sample(q.d.P, c.g, hyp, 3, i, onRing(c.g))];
    assert.ok(S.length >= 3, `${c.t}：仮定に合う形を作れない`);
    for (const { m, g } of formulas(A, c.g)) for (const P of S) assert.ok(worst(g, P) < 1e-6, `${c.t}：${m}`);
    /* 途中式に書き出しても、共通の約束を守っている */
    assert.deepEqual(lintSolution(solveProof(c.g, c.h, c.goal, c.packs)), [], c.t);
  }
});

test('部品：習っていないきまりは、たばをわたすまで使わない', () => {
  const c = CASES[4];
  assert.equal(prepare(c.g, c.h, c.goal)!.proof, null);
  assert.equal(prepare(CASES[13].g, CASES[13].h, CASES[13].goal)!.proof, null);
});

test('部品：見くらべる三角形が、対応する順に書いてなくても、言えることの多い組をさがす', () => {
  /* tris の順が、対応する順とちがう図 */
  const src: Diagram = { ...WING, tris: ['ABE', 'DCA'] };
  const sol = solveProof(src, (d) => [given(d, eqS('AB', 'AC'))], eqS('BE', 'CD'));
  const row = sol.S.find((s) => s.label === '材料を数える')!;
  assert.match(JSON.stringify(row.lines), /ABE.*ACD/);
});
