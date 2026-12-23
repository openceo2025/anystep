/* 平行四辺形と面積：答えを、解き方とは別の方法で確かめる。
 *   ・角と長さ … 問題文のとおりに点を置いて、座標から角や長さをはかる（解き方の式は使わない）
 *   ・条件 … 「ならない」の反例が、2つの条件に合い、平行四辺形でないことを計算する。「なる」は、形をたくさんためして、例外が無いことを見る
 *   ・特別な形、仲間分け … 形の数（辺の比と角）を総あたりで動かして、いつも成り立つかを見る
 *   ・面積 … 図の三角形をぜんぶ数えあげて、面積の等しいものをさがす。等積変形は、前と後の面積をはかる
 *   ・証明 … 式を、形を変えた図で数値として確かめる。使った根拠の順も、機械的に調べる */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { angleAt, dist, foot, lerpP, lineCircle, meet, polar, type P2 } from '../../src/figure/geom.ts';
import { lintSolution } from '../../src/kit/lint.ts';
import { answerOf, checkProof, factKey } from '../../src/kit/proof.ts';
import type { KitSolution } from '../../src/kit/theme.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { richText } from '../../src/math/m.ts';
import { EQA, answersOf, eqGeo } from '../../src/steps/parallelogram/area.ts';
import { COUNTER, FK, counterOf, judge, quadOf, type Fk } from '../../src/steps/parallelogram/cond.ts';
import { Chase } from '../../src/steps/parallelogram/chase.ts';
import { FIGS } from '../../src/steps/parallelogram/figs.ts';
import { SHORT, exOf, setup } from '../../src/steps/parallelogram/pf.ts';
import { HAS, SN, resultOf } from '../../src/steps/parallelogram/spec.ts';
import { theme } from '../../src/steps/parallelogram/theme.ts';
import { trGeo } from '../../src/steps/parallelogram/trans.ts';
import { N, checkTheme, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

const numIn = (s: string): number => {
  const m = /-?\d+(\.\d+)?(?=°|cm| cm)/.exec(richText(s).replace(/−/g, '-'));
  assert.ok(m, `答えに数が無い：${richText(s)}`);
  return Number(m[0]);
};
const near = (a: number, b: number, msg: string): void => assert.ok(Math.abs(a - b) < 1e-6, `${msg}：答え ${a}、はかると ${b}`);
const eqn = (a: number, b: number, e: number = 1e-6): boolean => Math.abs(a - b) < e;
/** f(t) が 0 になる t を、はさみうちでさがす */
function root(f: (t: number) => number, a: number, b: number): number {
  const s = Math.sign(f(a));
  for (let i = 0; i < 200; i++) {
    const m = (a + b) / 2;
    if (Math.sign(f(m)) === s) a = m;
    else b = m;
  }
  return (a + b) / 2;
}
interface Pg {
  A: P2;
  B: P2;
  C: P2;
  D: P2;
  O: P2;
}
/** ∠B、AB、BC から平行四辺形をつくる */
const pg = (b: number, ab: number, bc: number): Pg => {
  const B: P2 = [0, 0],
    A = polar(B, ab, b),
    C: P2 = [bc, 0],
    D: P2 = [A[0] + bc, A[1]];
  return { A, B, C, D, O: meet(A, C, B, D)! };
};
const cut = (o: P2, a: P2, b: P2): P2 => {
  const u = lerpP(o, a, 1 / dist(o, a)),
    v = lerpP(o, b, 1 / dist(o, b));
  return [u[0] + v[0] - o[0], u[1] + v[1] - o[1]];
};
const area = (...p: readonly P2[]): number => Math.abs(p.reduce((s, a, i) => s + a[0] * p[(i + 1) % p.length][1] - a[1] * p[(i + 1) % p.length][0], 0)) / 2;

/* ---- 問題文のとおりに点を置いて、はかる ---- */
type Ms = (f: number[], o: string[]) => number;
const angOf = (g: Pg, k: string): number => ({ a: angleAt(g.B, g.A, g.D), b: angleAt(g.A, g.B, g.C), c: angleAt(g.B, g.C, g.D), d: angleAt(g.C, g.D, g.A), e: angleAt(g.D, g.C, lerpP(g.B, g.C, 2)) })[k]!;
const MEASURE: Record<string, Ms> = {
  /* となり合う角の関係に合う平行四辺形を、∠B を動かしてさがす */
  angr([m, n]) {
    const b = root((x) => angOf(pg(x, 3, 5), 'a') * n - angOf(pg(x, 3, 5), 'b') * m, 0.01, 179.9);
    return angOf(pg(b, 3, 5), 'a');
  },
  angx([m], [k]) {
    const b = root((x) => angOf(pg(x, 3, 5), 'a') - (k === 'x' ? m * angOf(pg(x, 3, 5), 'b') : m + angOf(pg(x, 3, 5), 'b')), 0.01, 179.9);
    return angOf(pg(b, 3, 5), 'a');
  },
  /* 面積 s の平行四辺形の中で、分かっている三角形が a になる点 P をさがし、向かいの三角形をはかる */
  ins([s, a], [k]) {
    const g = pg(70, 4, s / (4 * Math.sin((70 * Math.PI) / 180)));
    const P = (t: number): P2 => (k === 'ab' ? lerpP(lerpP(g.A, g.D, t), lerpP(g.B, g.C, t), 0.37) : lerpP(lerpP(g.A, g.B, t), lerpP(g.D, g.C, t), 0.37));
    const t = root((x) => (k === 'ab' ? area(P(x), g.A, g.B) : area(P(x), g.A, g.D)) - a, 0.0001, 0.9999);
    return k === 'ab' ? area(P(t), g.C, g.D) : area(P(t), g.B, g.C);
  },
  ang([v], [g, w]) {
    const b = root((x) => angOf(pg(x, 3, 5), g) - v, 0.01, 179.9);
    return angOf(pg(b, 3, 5), w);
  },
  adg([b, a], [k]) {
    /* ∠BAC が a になるように、BC の長さをさがす */
    const g = pg(b, 3, root((x) => angleAt(pg(b, 3, x).B, pg(b, 3, x).A, pg(b, 3, x).C) - a, 1e-6, 1e5));
    return k === 'acd' ? angleAt(g.A, g.C, g.D) : k === 'acb' ? angleAt(g.A, g.C, g.B) : angleAt(g.C, g.A, g.D);
  },
  aox([a, b], [k]) {
    /* AD を底にして、A から a、D から b の向きにひいた2本の交点が O */
    const A: P2 = [0, 0],
      D: P2 = [10, 0],
      O = meet(A, polar(A, 1, -a), D, polar(D, 1, 180 + b))!,
      C = lerpP(A, O, 2),
      B = lerpP(D, O, 2);
    near(angleAt(D, B, C), b, 'aox：∠CBD');
    return k === 'acb' ? angleAt(A, C, B) : k === 'aob' ? angleAt(A, O, B) : angleAt(B, O, C);
  },
  abi([v], [k]) {
    const b = k === 'is' || k === 'ie' ? v : 180 - v,
      g = pg(b, 3, 9);
    if (k === 'bi' || k === 'be') {
      const E = meet(g.B, cut(g.B, g.A, g.C), g.A, g.D)!;
      return k === 'bi' ? angleAt(g.A, E, g.B) : angleAt(g.B, E, g.D);
    }
    if (k === 'pe') return angleAt(g.B, g.A, foot(g.A, g.B, g.C));
    const E = lineCircle(g.B, g.C, g.A, 3).find((p) => dist(p, g.B) > 1e-6)!;
    return k === 'is' ? angleAt(g.B, g.A, E) : angleAt(E, g.A, g.D);
  },
  aec([d, e]) {
    /* AB＝AE となる E を BC の上にとり、∠EAC が e になる BC の長さをさがす */
    const mk = (x: number): { g: Pg; E: P2 } => { const g = pg(d, 3, x); return { g, E: lineCircle(g.B, g.C, g.A, 3).find((p) => dist(p, g.B) > 1e-6)! }; };
    const m = mk(root((x) => angleAt(mk(x).E, mk(x).g.A, mk(x).g.C) - e, dist([0, 0], mk(5).E) + 1e-6, 1e5));
    return angleAt(m.g.A, m.g.C, m.g.D);
  },
  len([a, b], [k]) {
    const r = [66, 104].map((t) => {
      const g = pg(t, a, b);
      if (k === 'cd') return dist(g.C, g.D);
      if (k === 'bc') return dist(g.B, g.C);
      if (k === 'per') return dist(g.A, g.B) + dist(g.B, g.C) + dist(g.C, g.D) + dist(g.D, g.A);
      if (k === 'cf') return dist(g.C, meet(g.A, cut(g.A, g.B, g.D), g.D, g.C)!);
      const E = meet(g.B, cut(g.B, g.A, g.C), g.A, g.D)!;
      return k === 'ed' ? dist(E, g.D) : dist(E, meet(g.C, cut(g.C, g.B, g.D), g.A, g.D)!);
    });
    near(r[0], r[1], `len ${k}：かたむきで長さが変わる`);
    return r[0];
  },
  dia([p, q, s], [k]) {
    /* 対角線の長さが p、q、AB が s になる平行四辺形をかいて、はかる */
    const mk = (t: number): Pg => { const O: P2 = [0, 0], A = polar(O, p / 2, 180 - t), B = polar(O, q / 2, 180), C = lerpP(A, O, 2), D = lerpP(B, O, 2); return { A, B, C, D, O }; };
    const g = mk(root((t) => dist(mk(t).A, mk(t).B) - s, 0, 180));
    near(dist(g.A, g.D), dist(g.B, g.C), 'dia：平行四辺形でない');
    return k === 'oa' ? dist(g.O, g.A) : k === 'ob' ? dist(g.O, g.B) : dist(g.O, g.A) + dist(g.O, g.B) + dist(g.A, g.B);
  },
  spa([v], [k]) {
    if (k === 'rh') { const g = pg(v, 3, 3); return angleAt(g.B, g.A, g.C); }
    if (k === 'rd') { const g = pg(root((b) => angleAt(pg(b, 3, 3).B, pg(b, 3, 3).A, pg(b, 3, 3).C) - v, 0.01, 179.9), 3, 3); return angleAt(g.C, g.B, g.D); }
    if (k === 're') { const g = pg(90, root((x) => angleAt(pg(90, x, 5).A, pg(90, x, 5).C, pg(90, x, 5).B) - v, 1e-6, 1e5), 5); return angleAt(g.A, g.O, g.B); }
    if (k === 'ro') { const g = pg(90, root((x) => angleAt(pg(90, x, 5).A, pg(90, x, 5).O, pg(90, x, 5).B) - v, 1e-6, 1e5), 5); return angleAt(g.O, g.B, g.C); }
    const g = pg(90, 4, 4),
      E = lerpP(g.B, g.D, root((t) => angleAt(g.B, g.A, lerpP(g.B, g.D, t)) - v, 1e-9, 1));
    return angleAt(g.C, E, g.D);
  },
  spl([p, a], [k]) {
    const g = pg(90, a, root((x) => dist(pg(90, a, x).A, pg(90, a, x).C) - p, 0, 1000));
    return k === 'ob' ? dist(g.O, g.B) : dist(g.O, g.A) + dist(g.O, g.B) + a;
  },
  rha: ([p, q]) => area([0, p / 2], [-q / 2, 0], [0, -p / 2], [q / 2, 0]),
  mid([s, b], [k]) {
    /* B(0,0)、C(s,0)。∠A＝90° は、B からの向きと、C からの直角な向きで決まる */
    const B: P2 = [0, 0],
      C: P2 = [s, 0],
      A = foot(C, B, polar(B, 1, b)),
      M = lerpP(B, C, 0.5);
    return k === 'am' ? dist(A, M) : k === 'amc' ? angleAt(A, M, C) : angleAt(C, A, M);
  },
  rat([s, m, n], [k]) {
    /* もとの面積が s になる大きさの図をかいて、三角形の面積をはかる */
    const bc = 10,
      r = m / (m + n);
    if (k === 'bd' || k === 'md') {
      const A: P2 = [2, (2 * s) / bc],
        B: P2 = [0, 0],
        D: P2 = [bc * r, 0];
      return k === 'bd' ? area(A, B, D) : area(lerpP(A, D, 0.5), B, D);
    }
    const A: P2 = [2, s / bc],
      B: P2 = [0, 0],
      D: P2 = [2 + bc, s / bc];
    return k === 'pg' ? area(A, B, [bc * r, 0]) : area(A, B, lerpP(B, D, r));
  },
};
const nums = (v: Vals): number[] => v.f.map((x) => Number(nodesStr(x)));
/** 割り切れない面積は、分数で答える */
const valueOf = (s: string): number => {
  const m = /＝?\s*(\d+)\/(\d+)/.exec(richText(s));
  return m ? Number(m[1]) / Number(m[2]) : numIn(s);
};
function measured(v: Vals, sol: KitSolution, code: string): boolean {
  if (!MEASURE[v.k]) return false;
  near(valueOf(sol.answer), MEASURE[v.k](nums(v), v.o), code);
  return true;
}
for (const lv of [1, 2, 3, 4])
  test(`parallelogram：レベル${lv} の角・長さ・面積が、図をはかった値と合う`, () => {
    let n = 0;
    for (const { v, sol, code } of problems(theme, lv, N)) if (measured(v, sol, code)) n++;
    if (lv === 1) assert.ok(n > N * 0.4, `はかった問題が少ない（${n}）`);
  });
test('parallelogram：いろいろな数でも、はかった値と合う', () => {
  const each: [string, (string | number)[][], string[][]][] = [
    ['angr', [[3, 2], [2, 3], [5, 4], [1, 2], [11, 7], [30, 20]], [[]]],
    ['angx', [[40], [28], [5], ['12.5'], [120]], [['p']]],
    ['angx', [[2], [3], ['1.5'], [5]], [['x']]],
    ['ins', [[48, 9], [60, 12], [35, 8], ['20.5', '6.2'], [30, 14]], [['ab'], ['ad']]],
    ['ang', [[30], [64], ['72.5'], [90], [135]], ['a', 'b', 'c', 'd'].flatMap((g) => ['a', 'b', 'c', 'd', 'e'].filter((w) => w !== g).map((w) => [g, w]))],
    ['adg', [[70, 65], [110, 40], ['62.5', 80]], [['acd'], ['acb'], ['cad']]],
    ['aox', [[40, 35], [52, 28], [80, 60]], [['acb'], ['aob'], ['boc']]],
    ['abi', [[104], [110], [140]], [['bi'], ['be'], ['pe']]],
    ['abi', [[40], [65], [78]], [['is'], ['ie']]],
    ['aec', [[70, 20], [66, 25], [58, 18]], [[]]],
    ['len', [[5, 8], ['4.5', 7], [6, 10]], [['cd'], ['bc'], ['per'], ['ed'], ['cf'], ['ef']]],
    ['dia', [[10, 14, 6], [12, 8, 7], [9, 13, 5]], [['oa'], ['ob'], ['per']]],
    ['spa', [[25], [32], [40]], [['rh'], ['rd'], ['re'], ['ro'], ['sq']]],
    ['spl', [[10, 6], [13, 5], ['7.5', 4]], [['ob'], ['per']]],
    ['rha', [[6, 8], [5, 12], ['4.5', 7]], [[]]],
    ['mid', [[10, 35], [12, 40], [9, 58]], [['am'], ['amc'], ['cam']]],
    ['rat', [[30, 2, 3], [40, 3, 1], [48, 1, 2], [25, 1, 2]], [['bd'], ['md'], ['pg'], ['dg']]],
  ];
  for (const [k, fs, os] of each)
    for (const o of os) {
      let n = 0;
      for (const f of fs) {
        try {
          theme.read(vals(k, f, o));
        } catch (e) {
          assert.equal((e as { user?: boolean }).user, true, `${k} ${f} ${o} ${(e as Error).message}`);
          continue;
        }
        assert.ok(measured(vals(k, f, o), solveOf(theme, k, f, o), `${k} ${f} ${o}`));
        n++;
      }
      assert.ok(n > 0, `${k} ${o} を1つも確かめていない`);
    }
});

/* ---- 平行四辺形になるための条件 ---- */
type Q4 = readonly [P2, P2, P2, P2];
const cross = (a: P2, b: P2, c: P2, d: P2): number => ((b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0])) / (dist(a, b) * dist(c, d));
const holds = (f: Fk, [A, B, C, D]: Q4, e: number): boolean => {
  const O = meet(A, C, B, D)!,
    a = angleAt(D, A, B),
    b = angleAt(A, B, C),
    c = angleAt(B, C, D),
    d = angleAt(C, D, A);
  return {
    p1: () => eqn(cross(A, B, D, C), 0, e), p2: () => eqn(cross(A, D, B, C), 0, e),
    s1: () => eqn(dist(A, B), dist(D, C), e), s2: () => eqn(dist(A, D), dist(B, C), e),
    a1: () => eqn(a, c, e * 60), a2: () => eqn(b, d, e * 60),
    m1: () => eqn(dist(O, A), dist(O, C), e), m2: () => eqn(dist(O, B), dist(O, D), e),
    d: () => eqn(dist(A, C), dist(B, D), e), v: () => eqn(angleAt(A, O, B), 90, e * 60), n: () => eqn(dist(A, B), dist(B, C), e),
    u1: () => eqn(a + b, 180, e * 60), u2: () => eqn(b + c, 180, e * 60),
  }[f]();
};
const convex = (q: Q4): boolean => q.every((_, i) => cross(q[i], q[(i + 1) % 4], q[(i + 1) % 4], q[(i + 2) % 4]) > 0.02);
const isPg = (q: Q4, e: number): boolean => eqn(cross(q[0], q[1], q[3], q[2]), 0, e) && eqn(cross(q[0], q[3], q[1], q[2]), 0, e);
test('parallelogram：「ならないことがある」の反例は、2つの条件に合い、平行四辺形ではない', () => {
  let n = 0;
  for (const x of FK)
    for (const y of FK) {
      if (x === y || judge(x, y).ok) continue;
      const q = counterOf(x, y);
      assert.ok(convex(q), `${x} ${y}：へこんでいる`);
      assert.ok(holds(x, q, 2e-3) && holds(y, q, 2e-3), `${x} ${y}：条件に合わない`);
      assert.ok(!isPg(q, 0.05), `${x} ${y}：平行四辺形になっている`);
      n++;
    }
  assert.ok(n > 60 && Object.keys(COUNTER).length > 30, `${n}`);
});
test('parallelogram：「いつもなる」の組は、条件に合う四角形をさがしても、例外が見つからない', () => {
  /* 2つの条件に合う四角形を、いろいろな所から山くだりでさがす。見つかったものは、ぜんぶ平行四辺形のはず */
  const err = (f: Fk, [A, B, C, D]: Q4): number => {
    const O = meet(A, C, B, D);
    if (!O) return 9;
    const an = (p: P2, o: P2, q: P2): number => angleAt(p, o, q) / 60;
    return { p1: () => cross(A, B, D, C), p2: () => cross(A, D, B, C), s1: () => dist(A, B) - dist(D, C), s2: () => dist(A, D) - dist(B, C), a1: () => an(D, A, B) - an(B, C, D), a2: () => an(A, B, C) - an(C, D, A), m1: () => dist(O, A) - dist(O, C), m2: () => dist(O, B) - dist(O, D), d: () => dist(A, C) - dist(B, D), v: () => an(A, O, B) - 1.5, n: () => dist(A, B) - dist(B, C), u1: () => an(D, A, B) + an(A, B, C) - 3, u2: () => an(A, B, C) + an(B, C, D) - 3 }[f]();
  };
  let seed = 7;
  const rnd = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [i, x] of FK.entries())
    for (const y of FK.slice(i + 1)) {
      if (!judge(x, y).ok) continue;
      let found = 0;
      for (let t = 0; t < 14; t++) {
        let p = [rnd() * 3 - 0.5, 2 + rnd() * 2, 3 + rnd() * 2, 3.5 + rnd() * 2.5, 2 + rnd() * 2];
        const Q = (v: number[]): Q4 => [[v[0], v[1]], [0, 0], [v[2], 0], [v[3], v[4]]];
        const F = (v: number[]): number => err(x, Q(v)) ** 2 + err(y, Q(v)) ** 2;
        let s = 0.4;
        for (let k = 0; k < 2500 && F(p) > 1e-16; k++) {
          const c = p.map((v) => v + (rnd() - 0.5) * s);
          if (F(c) < F(p)) (p = c), (s *= 1.25);
          else s *= 0.93;
          if (s < 1e-9) s = 1e-3 * rnd();
        }
        if (F(p) > 1e-10 || !convex(Q(p)) || area(...Q(p)) < 1) continue;
        found++;
        assert.ok(isPg(Q(p), 5e-3), `${x} ${y}：平行四辺形でない例 ${p}`);
      }
      assert.ok(found > 0, `${x} ${y}：合う四角形が見つからない`);
    }
});
test('parallelogram：答えの文が、条件の判定と合う', () => {
  for (const x of FK)
    for (const y of FK) {
      if (x === y) continue;
      const a = richText(solveOf(theme, 'cond', [], [x, y]).answer);
      assert.equal(!/かぎらない/.test(a), judge(x, y).ok, `${x} ${y} ${a}`);
    }
});
test('parallelogram：4つの数で見分ける問題は、その数の図をかいて確かめた結果と合う', () => {
  for (const [k, f] of [['s', [5, 8, 5, 8]], ['s', [4, 4, 7, 7]], ['s', [5, 6, 7, 6]], ['a', [70, 110, 70, 110]], ['a', [110, 70, 80, 100]], ['a', [80, 100, 100, 80]], ['o', [5, 6, 5, 6]], ['o', [4, 4, 6, 6]], ['o', [5, 5, 5, 5]]] as const) {
    const q = quadOf(k, f)!;
    const a = richText(solveOf(theme, 'cnum', [...f], [k]).answer);
    assert.equal(!/いえない|かぎらない/.test(a), isPg(q, 1e-6), `${k} ${f} ${a}`);
  }
});

test('parallelogram：作図の図は、どの条件でも、できた四角形が平行四辺形で、かいた弧の半径も合う', () => {
  for (const k of ['side', 'par', 'one', 'dia'])
    for (const z of ['s0', 's1', 's2']) {
      const sol = solveOf(theme, 'draw', [], [k, z]);
      const figs = sol.S.flatMap((x) => (x.fig ? [x.fig] : []));
      const dots = (id: string): P2 => figs.flatMap((f) => f.els).flatMap((e) => (e.k === 'dot' && e.id === id ? [e.p] : [])).at(-1)!;
      const q: Q4 = [dots('pA'), dots('pB'), dots('pC'), dots('pD')];
      assert.ok(isPg(q, 1e-9), `${k} ${z}`);
      for (const e of figs.flatMap((f) => f.els)) if (e.k === 'arc' && (e.id === 'ba' || e.id === 'bc')) near(e.r, e.id === 'ba' ? dist(q[1], q[2]) : dist(q[0], q[1]), `${k} ${z} 弧`);
    }
});

/* ---- 特別な形 ---- */
const shapes = (): Pg[] => [40, 65, 90, 90, 118].flatMap((b, i) => [[3, 5], [3, 3], [4, 2.6]].map(([p, q]) => pg(b + (i > 3 ? 0 : 0), p, q)));
const PRED: Record<string, (g: Pg) => boolean> = {
  a90: (g) => eqn(angleAt(g.D, g.A, g.B), 90), dl: (g) => eqn(dist(g.A, g.C), dist(g.B, g.D)), ab: (g) => eqn(angleAt(g.D, g.A, g.B), angleAt(g.A, g.B, g.C)), oo: (g) => eqn(dist(g.O, g.A), dist(g.O, g.B)),
  sd: (g) => eqn(dist(g.A, g.B), dist(g.B, g.C)), dp: (g) => eqn(angleAt(g.A, g.O, g.B), 90), bi: (g) => eqn(angleAt(g.A, g.B, g.D), angleAt(g.C, g.B, g.D)), op: (g) => eqn(dist(g.A, g.B), dist(g.D, g.C)),
};
const angAll = (g: Pg): boolean => eqn(angOf(g, 'a'), angOf(g, 'b')) && eqn(angOf(g, 'c'), angOf(g, 'd')) && eqn(angOf(g, 'a'), angOf(g, 'c')),
  sideAll = (g: Pg): boolean => eqn(dist(g.A, g.B), dist(g.B, g.C)) && eqn(dist(g.C, g.D), dist(g.D, g.A));
const KIND: Record<string, (g: Pg) => boolean> = {
  pa: () => true, re: angAll, rh: sideAll, sq: (g) => angAll(g) && sideAll(g),
  side: sideAll, angl: angAll, dlen: PRED.dl, dper: PRED.dp, dmid: (g) => eqn(dist(g.A, g.O), dist(g.C, g.O)) && eqn(dist(g.B, g.O), dist(g.D, g.O)),
};
test('parallelogram：条件を加えた形は、いろいろな平行四辺形でためした結果と合う', () => {
  const P = shapes(),
    ks = Object.keys(PRED);
  for (const s of ['pa', 're', 'rh'] as const)
    for (const x of ks)
      for (const y of ['x0', ...ks]) {
        if (x === y) continue;
        const hit = P.filter((g) => KIND[s](g) && PRED[x](g) && (y === 'x0' || PRED[y](g)));
        assert.ok(hit.length > 0);
        const want = hit.every(KIND.sq) ? 'sq' : hit.every(angAll) ? 're' : hit.every(sideAll) ? 'rh' : 'pa';
        const cs = [x, ...(y === 'x0' ? [] : [y])] as Parameters<typeof resultOf>[1];
        assert.equal(resultOf(s, cs), want, `${s} ${x} ${y}`);
        assert.ok(richText(solveOf(theme, 'spec', [], [s, x, y]).answer).startsWith(SN[want]), `${s} ${x} ${y}`);
      }
});
test('parallelogram：仲間分けの「いつもいえる」は、いろいろな形でためした結果と合う', () => {
  const P = shapes();
  for (const s of ['pa', 're', 'rh', 'sq'] as const)
    for (const y of Object.keys(KIND)) {
      if (s === y) continue;
      const all = P.filter(KIND[s]).every(KIND[y]);
      assert.equal((HAS[s] as string[]).includes(y), all, `${s} ${y}`);
      assert.equal(!/かぎらない/.test(richText(solveOf(theme, 'kin', [], [s, y]).answer)), all, `${s} ${y}`);
    }
});
test('parallelogram：重なったテープの形は、幅と角のとおりにかいた図と合う', () => {
  for (const [a, b, t] of [[3, 3, 60], [3, 4, 65], [3, 5, 90], [4, 4, 90], ['2.5', '2.5', 48]] as const) {
    /* 高さ a、もう一方の高さ b、角 t の平行四辺形 */
    const s = Math.sin((Number(t) * Math.PI) / 180),
      g = pg(Number(t), Number(a) / s, Number(b) / s);
    const want = KIND.sq(g) ? '正方形' : angAll(g) ? '長方形' : sideAll(g) ? 'ひし形' : '平行四辺形';
    assert.ok(richText(solveOf(theme, 'tape', [a, b, t]).answer).includes(want), `${a} ${b} ${t}`);
  }
});

/* ---- 面積 ---- */
test('parallelogram：面積の等しい三角形は、図の中の三角形をぜんぶ調べた結果と、過不足なく合う', () => {
  const key = (s: string): string => [...s].sort().join('');
  for (const e of EQA)
    for (const z of [0, 1, 2]) {
      const g = eqGeo(e.g, z),
        ns = Object.keys(g.P);
      const on = (p: P2, a: P2, b: P2): boolean => dist(a, p) + dist(p, b) - dist(a, b) < 1e-6;
      /* 図の線（まっすぐつながった線もふくむ）にそった辺か */
      const drawn = (a: string, b: string): boolean => {
        const cuts = ns.filter((n) => on(g.P[n], g.P[a], g.P[b])).sort((x, y) => dist(g.P[a], g.P[x]) - dist(g.P[a], g.P[y]));
        return cuts.slice(1).every((n, i) => g.L.some((l) => on(g.P[cuts[i]], g.P[l[0]], g.P[l[1]]) && on(g.P[n], g.P[l[0]], g.P[l[1]])));
      };
      const S = area(...[...e.tri].map((n) => g.P[n])),
        got: string[] = [];
      for (const [i, a] of ns.entries())
        for (const [j, b] of ns.entries())
          for (const [k, c] of ns.entries()) if (i < j && j < k && area(g.P[a], g.P[b], g.P[c]) > 1 && eqn(area(g.P[a], g.P[b], g.P[c]), S, 1e-3) && drawn(a, b) && drawn(b, c) && drawn(a, c)) got.push(key(a + b + c));
      assert.deepEqual(answersOf(e.v).map(key).sort(), got.filter((t) => t !== key(e.tri)).sort(), `${e.v} 形${z + 1}`);
    }
});
test('parallelogram：等積変形の前と後で、面積が等しい', () => {
  for (const z of [0, 1, 2]) {
    const q = trGeo('q4', z);
    near(area(q.A, q.B, q.E), area(q.A, q.B, q.C, q.D), `q4 ${z}`);
    const h = trGeo('hq', z);
    near(area(h.A, h.B, h.M) * 2, area(h.A, h.B, h.C, h.D), `hq ${z}`);
    const f = trGeo('q5', z);
    near(area(f.A, f.F, f.G), area(f.A, f.B, f.C, f.D, f.E), `q5 ${z}`);
    /* 境界線：A と C を結ぶ線のどちらがわに、どれだけふくらんでいるか */
    const b = trGeo('bd', z);
    near(area(b.A, b.B, b.C), area(b.A, b.D, b.C), `bd ${z}`);
    assert.ok(cross(b.A, b.C, b.A, b.B) * cross(b.A, b.C, b.A, b.D) > 0, `bd ${z}：反対がわ`);
    const t = trGeo('ht', z);
    near(area(t.B, t.P, t.Q) * 2, area(t.A, t.B, t.C), `ht ${z}`);
  }
});

/* ---- 証明 ---- */
const pick = (hs: string[], n: number): string[][] => (n === 0 ? [[]] : n === 1 ? hs.map((h) => [h]) : hs.flatMap((h, i) => [[h, 'x0'], ...hs.slice(i + 1).map((g) => [h, g])]));
test('parallelogram：証明は、どの図・仮定・結論の組でも、根拠の順が正しく、式が数値でも成り立つ', () => {
  let proved = 0;
  for (const f of FIGS)
    for (const sh of f.shapes)
      for (const hs of pick(f.hyps.map((h) => h.v), f.n))
        for (const g of f.goals) {
          const where = `${f.k} ${sh.v}:${hs.join('.')}>${g.v}`;
          let s;
          try {
            s = setup(f, sh.v, hs, g.v);
          } catch (e) {
            assert.equal((e as { user?: boolean }).user, true, `${where} ${(e as Error).message}`);
            continue;
          }
          const sol = solveOf(theme, f.k, [], [...(f.shapes.length > 1 ? [sh.v] : []), ...hs, g.v]);
          assert.deepEqual(lintSolution(sol), [], where);
          assert.doesNotMatch(JSON.stringify(sol), /である("[^{]*\{[^}]*"v":")?(ではない| ではなくなる| に見える| は証明|、[①-⑳])/, `${where}：つなぎの言葉がおかしい`);
          if (!s.proof) {
            assert.match(richText(sol.answer), /証明できない/, where);
            continue;
          }
          proved++;
          assert.deepEqual(checkProof(s.proof, 5), [], where);
          const key = factKey(s.d, g.f);
          assert.equal(s.proof.moves.findIndex((m) => factKey(s.d, m.f) === key), s.proof.moves.length - 1, `${where}：結論が、とちゅうに出ている`);
        }
  assert.ok(FIGS.length >= 10 && proved > 60, `${proved}`);
});
test('parallelogram：出題する証明は、足りない例のほかは、ぜんぶ証明できる', () => {
  for (const f of FIGS)
    for (const e of f.ex) {
      const a = richText(theme.solve(theme.read(exOf(f, e))).answer);
      assert.equal(/証明できない/.test(a), SHORT.has(`${f.k} ${e}`), `${f.k} ${e} ${a}`);
    }
});
test('parallelogram：性質や条件の証明に、証明したいことそのものを使っていない', () => {
  const text = (k: string, e: string): string => {
    const f = FIGS.find((x) => x.k === k)!,
      m = /^([\w.]*)>(\w+)$/.exec(e)!;
    return answerOf(setup(f, f.shapes[0].v, m[1] ? m[1].split('.') : [], m[2]).proof!).map(richText).join('\n');
  };
  for (const e of ['>ab', '>bd', '>bc']) assert.doesNotMatch(text('pfp', e), /平行四辺形の(向かい合う|対角線)/);
  for (const e of ['>oa', '>ob']) assert.doesNotMatch(text('pfg', e), /平行四辺形の対角線/);
  for (const e of ['s1.s2>pg', 's2.p2>pg', 's1.p1>pg']) assert.match(text('pfc', e), /2組の向かい合う辺がそれぞれ平行だから/);
  assert.doesNotMatch(text('pfm', 'm1.m2>pg'), /中点で交わるから/);
});

/* ---- 入力の断り方 ---- */
test('parallelogram：図がかけない数は、分かる文で断る', () => {
  throwsUser(theme, 'angr', ['1', '9'], [], '25°');
  throwsUser(theme, 'angr', ['0', '2'], [], '0 より大きい');
  throwsUser(theme, 'angx', ['180'], ['p'], '180°');
  throwsUser(theme, 'angx', ['1'], ['x'], '1 より大きく');
  throwsUser(theme, 'ins', ['48', '24'], ['ab'], '半分より小さく');
  throwsUser(theme, 'ang', ['200'], ['a', 'c'], '180°');
  throwsUser(theme, 'ang', ['70'], ['a', 'a'], '同じ');
  throwsUser(theme, 'adg', ['120', '60'], ['acb'], '165°');
  throwsUser(theme, 'len', ['8', '5'], ['ed'], '長く');
  throwsUser(theme, 'dia', ['4', '6', '20'], ['per'], 'かけません');
  throwsUser(theme, 'spl', ['5', '6'], ['ob'], '短く');
  throwsUser(theme, 'cond', [], ['p1', 'p1'], '同じ条件');
  throwsUser(theme, 'cnum', ['80', '80', '80', '80'], ['a'], '360°');
  throwsUser(theme, 'spec', [], ['pa', 'dl', 'dl'], '同じ条件');
  throwsUser(theme, 'rat', ['30', '0', '3'], ['bd'], '0 より大きい');
  throwsUser(theme, 'pfr', [], ['ae', 'ae', 'pg'], '同じ仮定');
});

/* ---- 見直しで見つかったまちがいを、もう出さないためのテスト ---- */

/** 図にかいた角が、書いてある大きさと合っているか。Chase の spec は、図を1つ作るたびに通る */
test('parallelogram：図の角の大きさが、書いてある数と合う', () => {
  type Known = { key: string; q?: { n: number; d: number } };
  const C = Chase.prototype as unknown as { spec: (...a: unknown[]) => unknown; known: Map<string, Known>; g: { P: Record<string, P2> } };
  const org = C.spec;
  let code = '',
    n = 0;
  C.spec = function (this: typeof C, ...a: unknown[]): unknown {
    for (const { key, q } of this.known.values()) {
      if (!q) continue;
      const [x, o, y] = [...key].map((c) => this.g.P[c]);
      assert.ok(Math.abs(angleAt(x, o, y) - q.n / q.d) < 1.5, `${code} の ∠${key}：図 ${angleAt(x, o, y).toFixed(1)}°、書いてある数 ${q.n / q.d}°`);
      n++;
    }
    return org.apply(this, a);
  };
  try {
    const A = [25, 35, 48, 60, 62, 70, 80, 104, 125, 150];
    const run = (k: string, f: number[], o: string[]): void => {
      code = `${k} ${f} ${o}`;
      try {
        theme.read(vals(k, f, o));
      } catch {
        return;
      }
      solveOf(theme, k, f, o);
    };
    for (const a of A) {
      for (const g of 'abcd') for (const w of 'abcde') if (g !== w) run('ang', [a], [g, w]);
      for (const o of ['bi', 'be', 'is', 'ie', 'pe']) run('abi', [a], [o]);
      for (const o of ['rh', 'rd', 're', 'ro', 'sq']) run('spa', [a], [o]);
      for (const o of ['am', 'amc', 'cam']) run('mid', [10, a], [o]);
      for (const b of A) {
        for (const o of ['acd', 'acb', 'cad']) run('adg', [a, b], [o]);
        for (const o of ['acb', 'aob', 'boc']) run('aox', [a, b], [o]);
        run('aec', [a, b], []);
      }
    }
  } finally {
    C.spec = org;
  }
  assert.ok(n > 1500, `確かめた角が少ない（${n}）`);
});

/** 「180° − (72° + 18°)」のような選択肢を、値にする。数や式でないものは null */
const optVal = (s: string): number | null => {
  const e = richText(s).replace(/[°\s]|cm²?|倍/g, '').replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/');
  return /^[\d.+\-*/()]+$/.test(e) && /\d/.test(e) ? (new Function(`return ${e}`)() as number) : null;
};
test('parallelogram：特別な角や長さでも、問いのまちがいが正解と等しくならない', () => {
  const D = [20, 30, 36, 40, 45, 50, 54, 60, 65, 70, 72, 75, 80, 90, 100, 108, 120, 135, 144];
  const E = [15, 18, 20, 30, 36, 40, 45, 50, 60, 72, 90];
  let n = 0;
  const run = (k: string, f: (string | number)[], o: string[]): void => {
    try {
      theme.read(vals(k, f, o));
    } catch {
      return;
    }
    for (const g of solveOf(theme, k, f, o).G)
      for (const z of [g.quiz ?? []].flat()) {
        const op = [z.ok, ...z.ng.map((x) => x.a)],
          vs = op.map(optVal);
        for (let i = 0; i < vs.length; i++)
          for (let j = i + 1; j < vs.length; j++) if (vs[i] !== null && vs[j] !== null) {
            n++;
            assert.ok(Math.abs(vs[i]! - vs[j]!) > 1e-6, `${k} ${f} ${o}「${richText(z.q ?? '')}」：${richText(op[i])} と ${richText(op[j])} が等しい`);
          }
      }
  };
  for (const d of D) {
    for (const o of ['bi', 'be', 'is', 'ie', 'pe']) run('abi', [d], [o]);
    for (const o of ['rh', 'rd', 're', 'ro', 'sq']) run('spa', [d], [o]);
    for (const o of ['am', 'amc', 'cam']) run('mid', [10, d], [o]);
    for (const e of E) {
      run('aec', [d, e], []);
      for (const o of ['acb', 'aob', 'boc']) run('aox', [d, e], [o]);
      for (const o of ['acd', 'acb', 'cad']) run('adg', [d, e], [o]);
    }
  }
  for (const o of ['cd', 'bc', 'per', 'ed', 'cf', 'ef']) for (const f of [[5, 10], [6, 9], [4, 4], [5, 7.5], [2, 3], [8, 10]]) run('len', f, [o]);
  for (const o of ['bd', 'md', 'pg', 'dg']) for (const f of [[24, 4, 5], [54, 5, 2], [30, 1, 1], [12.5, 1, 2], [36, 3, 1], [40, 2, 4]]) run('rat', f, [o]);
  assert.ok(n > 3000, `くらべた組が少ない（${n}）`);
});

test('parallelogram：面積が割り切れないときも、分数で最後まで解ける', () => {
  for (const o of ['bd', 'md', 'pg', 'dg'])
    for (const [s, m, n] of [[24, 4, 5], [54, 5, 2], [10, 1, 2], [25, 3, 4]]) {
      const v = vals('rat', [s, m, n], [o]),
        sol = solveOf(theme, 'rat', [s, m, n], [o]);
      near(valueOf(sol.answer), MEASURE.rat([s, m, n], [o]), `rat ${s} ${m}:${n} ${o}`);
      assert.deepEqual(lintSolution(sol), [], `rat ${v.f.map(nodesStr)} ${o}`);
    }
});

test('parallelogram：図の読み上げの文が、「どんな四角形になった？」の答えを先に言わない', () => {
  let n = 0;
  for (const s of ['pa', 're', 'rh'])
    for (const c of theme.kinds.find((k) => k.k === 'spec')!.o![1].items) {
      let sol: KitSolution;
      try {
        sol = solveOf(theme, 'spec', [], [s, c.v, 'x0']);
      } catch {
        continue;
      }
      const alts = sol.S.map((x) => x.fig?.alt ?? '');
      for (const a of alts.slice(1, -1)) assert.ok(!/長方形|ひし形|正方形|平行四辺形/.test(a), `${s} ${c.v}：${a}`);
      n++;
    }
  assert.ok(n > 12, `見た問題が少ない（${n}）`);
});

test('parallelogram：断る文に、よぶんな空きが無い', () => {
  for (const [k, f, o] of [['rat', [0, 1, 2], ['bd']], ['tape', [500, 4, 60], []], ['tape', [5, 4, 200], []]] as [string, number[], string[]][])
    try {
      theme.read(vals(k, f, o));
      assert.fail(`${k} ${f} を断っていない`);
    } catch (e) {
      if ((e as { user?: boolean }).user !== true) throw e;
      assert.ok(!/[ぁ-ん一-龥] は、/.test((e as Error).message), (e as Error).message);
    }
});
