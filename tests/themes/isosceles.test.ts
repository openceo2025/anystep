/* 二等辺三角形・直角三角形：答えを、解き方とは別の方法で確かめる。
 *   ・角と長さ … 問題文のとおりに点を置いて、図の座標から角や長さをはかる（解き方の式は使わない）
 *   ・証明 … 答案に出てくる式を、形を変えた図で数値として確かめる。使った根拠の順も、機械的に調べる
 *   ・直角三角形の合同 … 分かっている2つのことに合う三角形をさがして、1つに決まるかどうかを数える
 *   ・逆と反例 … 反例が、仮定に合い、結論に合わないことを計算する */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { angleAt, dist, lerpP, lineCircle, meet, polar, reflect, rot, type P2 } from '../../src/figure/geom.ts';
import { lintSolution } from '../../src/kit/lint.ts';
import { answerOf, checkProof, factKey } from '../../src/kit/proof.ts';
import type { KitSolution } from '../../src/kit/theme.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { richText } from '../../src/math/m.ts';
import { CHGS, changed, setupOf } from '../../src/steps/isosceles/chg.ts';
import { FIGS } from '../../src/steps/isosceles/figs.ts';
import { exOf, setup } from '../../src/steps/isosceles/pf.ts';
import { judge } from '../../src/steps/isosceles/right.ts';
import { theme } from '../../src/steps/isosceles/theme.ts';
import { DEFS, FACTS } from '../../src/steps/isosceles/word.ts';
import { N, checkTheme, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/** 答えの文の中の、はじめの数（° や cm の前） */
const numIn = (s: string): number => {
  const m = /-?\d+(\.\d+)?(?=°|cm| cm)/.exec(richText(s).replace(/−/g, '-'));
  assert.ok(m, `答えに数が無い：${richText(s)}`);
  return Number(m[0]);
};
const allNums = (s: string): number[] => [...richText(s).matchAll(/\d+(\.\d+)?(?=°)/g)].map((m) => Number(m[0]));
const near = (a: number, b: number, msg: string): void => assert.ok(Math.abs(a - b) < 1e-6, `${msg}：答え ${a}、はかると ${b}`);

/* ---- 問題文のとおりに点を置いて、はかる ---- */
/** AB＝AC、頂角 a の二等辺三角形（A が上） */
const iso = (a: number): { A: P2; B: P2; C: P2 } => ({ A: [0, 0], B: polar([0, 0], 10, 270 - a / 2), C: polar([0, 0], 10, 270 + a / 2) });
const eqTri = (): { A: P2; B: P2; C: P2 } => iso(60);
/** f(t) が 0 になる t を、はさみうちでさがす（条件に合う図を見つけるため） */
function root(f: (t: number) => number, a: number, b: number): number {
  const s = Math.sign(f(a));
  for (let i = 0; i < 200; i++) {
    const m = (a + b) / 2;
    if (Math.sign(f(m)) === s) a = m;
    else b = m;
  }
  return (a + b) / 2;
}
const par = (A: number): { A: P2; B: P2; C: P2; D: P2 } => {
  /* AD // BC、∠A = A の平行四辺形 */
  const a: P2 = [0, 5],
    b = polar(a, 6, -A),
    d: P2 = [30, 5];
  return { A: a, B: b, D: d, C: [b[0] + 30, b[1]] };
};
const inc = (a: P2, o: P2, b: P2): P2 => {
  /* ∠AOB の二等分線の上の点 */
  const u = lerpP(o, a, 1 / dist(o, a)),
    v = lerpP(o, b, 1 / dist(o, b));
  return [u[0] + v[0] - o[0], u[1] + v[1] - o[1]];
};
type Ms = (f: number[], o: string[]) => number;
const MEASURE: Record<string, Ms> = {
  ang([v], [g, w]) {
    const make = (a: number): { A: P2; B: P2; C: P2; D: P2; E: P2 } => {
      const t = iso(a);
      return { ...t, D: lerpP(t.B, t.C, 1.6), E: lerpP(t.B, t.A, 1.5) };
    };
    const at = (t: ReturnType<typeof make>, k: string): number => ({ a: angleAt(t.B, t.A, t.C), b: angleAt(t.A, t.B, t.C), c: angleAt(t.A, t.C, t.B), e: angleAt(t.A, t.C, t.D), f: angleAt(t.C, t.A, t.E) })[k]!;
    const a = root((x) => at(make(x), g) - v, 1e-4, 180 - 1e-4);
    return at(make(a), w);
  },
  cut([bc, h], [k]) {
    const a = root((x) => { const t = iso(x); return angleAt(t.B, t.A, lerpP(t.B, t.C, 0.5)) - h; }, 1e-4, 180 - 1e-4),
      t = iso(a),
      D = meet(t.A, inc(t.B, t.A, t.C), t.B, t.C)!;
    return k === 'l' ? (dist(t.B, D) * bc) / dist(t.B, t.C) : k === 'p' ? angleAt(t.A, D, t.B) : angleAt(t.A, t.B, t.C);
  },
  chain([v], [k]) {
    if (k === 'cir') {
      const O: P2 = [0, 0],
        A: P2 = [-1, 0],
        C: P2 = [1, 0];
      const B = polar(O, 1, root((x) => angleAt(O, A, polar(O, 1, x)) - v, 0.01, 179.9));
      return angleAt(B, O, C);
    }
    if (k === 'in') {
      const t = iso(v),
        D = lineCircle(t.C, t.A, t.B, dist(t.B, t.C)).find((p) => dist(p, t.C) > 1e-6)!;
      return angleAt(t.A, t.B, D);
    }
    if (k === 'mid') {
      const a = 180 - 2 * v,
        t = iso(a),
        s = root((x) => dist(lerpP(t.B, t.C, x), t.A) - dist(lerpP(t.B, t.C, x), t.B), 0, 1);
      return angleAt(lerpP(t.B, t.C, s), t.A, t.C);
    }
    if (k === 'out') {
      const make = (a: number): { t: ReturnType<typeof iso>; D: P2 } => {
        const t = iso(a);
        return { t, D: lerpP(t.B, t.C, 1 + dist(t.A, t.C) / dist(t.B, t.C)) };
      };
      const a = root((x) => { const m = make(x); return angleAt(m.t.A, m.D, m.t.C) - v; }, 0.01, 179.9),
        m = make(a);
      return angleAt(m.t.B, m.t.A, m.t.C);
    }
    const t = iso(v);
    if (k === 'bis') return angleAt(t.B, meet(t.B, inc(t.A, t.B, t.C), t.A, t.C)!, t.C);
    if (k === 'two') return angleAt(t.B, meet(t.B, inc(t.A, t.B, t.C), t.C, inc(t.A, t.C, t.B))!, t.C);
    /* fan：OA＝AB＝BC。A は OX、B は OY、C は OX の上 */
    const O: P2 = [0, 0],
      Y = polar(O, 100, v),
      A: P2 = [1, 0];
    const B = lineCircle(O, Y, A, 1).find((p) => dist(p, O) > 1e-6)!,
      C = lineCircle(O, [100, 0], B, 1).find((p) => dist(p, A) > 1e-6)!;
    return angleAt(C, B, Y);
  },
  gold([d], [k]) {
    /* AD＝BD となる D を AC の上にとり、∠DBC が d（または BD＝BC）になる頂角をさがす */
    const Dof = (a: number): P2 => { const t = iso(a); return lerpP(t.A, t.C, root((x) => dist(lerpP(t.A, t.C, x), t.A) - dist(lerpP(t.A, t.C, x), t.B), 0.001, 1.5)); };
    return root((a) => { const t = iso(a), D = Dof(a); return k === 'g' ? dist(t.B, D) - dist(t.B, t.C) : angleAt(D, t.B, t.C) - d; }, 1, 59.9);
  },
  equi([v], [k]) {
    const t = eqTri();
    if (k === 'in') return angleAt(t.A, lerpP(t.B, t.C, root((x) => angleAt(t.B, t.A, lerpP(t.B, t.C, x)) - v, 0, 1)), t.C);
    if (k === 'ex') return angleAt(t.C, t.A, lerpP(t.B, t.C, root((x) => angleAt(t.A, lerpP(t.B, t.C, x), t.C) - v, 1.0001, 400)));
    if (k === 'pl') return zigOf(60, v);
    if (k === 'bo') {
      /* 右の正三角形を大きくしていき、∠CBD が v になる所をさがす */
      const at = (x: number): { D: P2; E: P2 } => ({ E: lerpP(t.B, t.C, 1 + x), D: rot(lerpP(t.B, t.C, 1 + x), 60, t.C) });
      const g = at(root((x) => angleAt(t.C, t.B, at(x).D) - v, 0.001, 100));
      return angleAt(t.A, meet(t.A, g.E, t.B, g.D)!, t.B);
    }
    const D = lerpP(t.B, t.C, root((x) => angleAt(t.B, t.A, lerpP(t.B, t.C, x)) - v, 0, 1));
    if (k === 'ov') return angleAt(t.C, D, rot(D, 60, t.A));
    const E = lerpP(t.C, t.A, dist(t.B, D) / dist(t.B, t.C)),
      F = meet(t.A, D, t.B, E)!;
    return angleAt(t.A, F, E);
  },
  zig: ([A, c]) => zigOf(A, c),
  peri([ab, ac]) {
    /* ∠A の大きさを変えても、まわりの長さは同じはず。3通りの三角形で、交点をとってはかる */
    const got = [40, 75, 130].map((a) => {
      const A: P2 = [0, 0],
        B = polar(A, ab, 200),
        C = polar(A, ac, 200 + a);
      const I = meet(B, inc(A, B, C), C, inc(A, C, B))!,
        I2: P2 = [I[0] + C[0] - B[0], I[1] + C[1] - B[1]],
        D = meet(A, B, I, I2)!,
        E = meet(A, C, I, I2)!;
      return dist(A, D) + dist(D, E) + dist(E, A);
    });
    near(got[0], got[1], 'peri：∠A を変えると、長さが変わる');
    near(got[1], got[2], 'peri：∠A を変えると、長さが変わる');
    return got[0];
  },
  area([ab, cd], [k]) {
    /* ∠B の大きさを動かして、CD が合う三角形をさがす（2つあるので、両方はかる） */
    const tri = (b: number): { A: P2; B: P2; D: P2; cd: number } => {
      const B: P2 = [0, 0],
        A = polar(B, ab, b),
        C: P2 = [A[0], 0],
        D = meet(B, inc(A, B, C), A, C)!;
      return { A, B, D, cd: dist(C, D) };
    };
    const got = [root((b) => tri(b).cd - cd, 0.01, 51.8), root((b) => tri(b).cd - cd, 51.9, 89.99)].map((b) => {
      const t = tri(b),
        S = Math.abs((t.A[0] - t.B[0]) * (t.D[1] - t.B[1]) - (t.A[1] - t.B[1]) * (t.D[0] - t.B[0])) / 2;
      return k === 's' ? S : (2 * S) / ab;
    });
    near(got[0], got[1], 'area：2つの三角形で、答えがちがう');
    return got[0];
  },
  para([v], [k]) {
    if (k === 'top') return MEASURE.ang([v], ['b', 'a']);
    if (k === 'ad') { const t = iso(v); return angleAt([t.A[0] + 5, t.A[1]], t.A, t.C); }
    const p = par(v),
      bb = inc(p.A, p.B, p.C);
    if (k === 'bi') return angleAt(p.A, meet(p.B, bb, p.A, p.D)!, p.B);
    const X = meet(p.A, inc(p.B, p.A, p.D), p.B, bb)!;
    return angleAt(p.A, X, p.B);
  },
  sq(_f, [side, k]) {
    const A: P2 = [0, 1],
      B: P2 = [0, 0],
      C: P2 = [1, 0],
      D: P2 = [1, 1],
      E = rot(C, side === 'i' ? 60 : -60, B);
    return k === 'b' ? angleAt(B, A, E) : k === 'd' ? angleAt(E, A, D) : angleAt(A, E, D);
  },
  len([ab, ad], [k]) {
    /* 角はいくつでもよい：70° と 110° でためす */
    const r = [70, 110].map((a) => {
      const A: P2 = [0, 0],
        B = polar(A, ab, -a),
        D: P2 = [ad, 0],
        C: P2 = [B[0] + ad, B[1]];
      const E = meet(B, inc(A, B, C), A, D)!;
      return k === 'e' ? dist(A, E) : dist(D, E);
    });
    near(r[0], r[1], '長さが角によって変わる');
    return r[0];
  },
  tape([a]) {
    const P: P2 = [0, 0],
      S: P2 = [100, 0],
      Q = polar(P, 10, -a);
    const S2 = reflect(S, P, Q),
      R = meet(P, S2, Q, [Q[0] - 1, Q[1]])!;
    return angleAt(P, R, Q);
  },
  ori(_f, [k]) {
    const A: P2 = [0, 1],
      B: P2 = [0, 0],
      C: P2 = [1, 0],
      D: P2 = [1, 1];
    /* B を通る折り目で、A が まん中の線 x＝0.5 に来る向きをさがす */
    const P = reflect(A, B, polar(B, 1, root((x) => reflect(A, B, polar(B, 1, x))[0] - 0.5, 60, 90))),
      Qp = meet(B, inc(A, B, P), A, D)!;
    near(dist(P, C), 1, 'PBC が正三角形でない');
    return k === 'q' ? angleAt(Qp, B, P) : k === 'd' ? angleAt(P, Qp, D) : angleAt(A, P, D);
  },
};
function zigOf(a: number, c: number): number {
  /* ℓ は y＝0。A は原点。P は右。B は右がわ、C は m（C を通る水平線）の上 */
  const A: P2 = [0, 0],
    B = polar(A, 10, -c),
    C = polar(A, 10, -c - a);
  return angleAt(B, C, [C[0] + 5, C[1]]);
}
const nums = (v: Vals): number[] => v.f.map((x) => Number(nodesStr(x)));
function checkAngle(v: Vals, sol: KitSolution, code: string): boolean {
  if (!MEASURE[v.k] || (v.k === 'ori' && (v.o[0] === 'eq' || v.o[0] === 'hex'))) return false;
  near(numIn(sol.answer), MEASURE[v.k](nums(v), v.o), code);
  return true;
}
for (const lv of [1, 2, 3, 4])
  test(`isosceles：レベル${lv} の角と長さが、図をはかった値と合う`, () => {
    let n = 0;
    for (const { v, sol, code } of problems(theme, lv, N)) if (checkAngle(v, sol, code)) n++;
    if (lv < 3) assert.ok(n > N * 0.4, `はかった問題が少ない（${n}）`);
  });
test('isosceles：角の型は、いろいろな数でも、はかった値と合う', () => {
  for (const g of ['a', 'b', 'e', 'f'])
    for (const w of ['a', 'c', 'e'])
      if (g !== w)
        for (const x of [14, 37, '52.5', 61, 88, 95, 120, 171]) {
          if ((g === 'b' && Number(x) >= 90) || (g === 'e' && Number(x) <= 90)) continue;
          checkAngle(vals('ang', [x], [g, w]), solveOf(theme, 'ang', [x], [g, w]), `ang ${g}${w} ${x}`);
        }
  const each: [string, (string | number)[][], string[][]][] = [
    ['chain', [[20], [22]], [['fan']]],
    ['chain', [[30], [40], [35]], [['cir'], ['in'], ['mid'], ['out'], ['bis'], ['two']]],
    ['equi', [[12], [25], ['30.5'], [40]], [['in'], ['ex'], ['pl'], ['ov'], ['cr'], ['bo']]],
    ['peri', [[8, 6], ['7.5', 6], [3, 20], [50, 50]], [[]]],
    ['area', [[10, 3], [12, 3], ['7.5', 2], [15, 4], [100, 1]], [['s'], ['h']]],
    ['para', [[50], [66]], [['top'], ['ad']]],
    ['para', [[70], [100], [115]], [['bi'], ['pq']]],
    ['sq', [[]], ['i', 'o'].flatMap((a) => ['b', 'd', 'e'].map((b) => [a, b]))],
    ['ori', [[]], [['q'], ['d'], ['w']]],
    ['tape', [[40], [50], [65], [75]], [[]]],
    ['zig', [[40, 20], [80, 30], [100, 15]], [[]]],
    ['gold', [[36]], [['g']]],
    ['gold', [[15], [30], [45]], [['d']]],
    ['len', [[5, 8], ['4.5', 7], [3, 11]], [['d'], ['e']]],
    ['cut', [[8, 25], [9, 50]], [['l'], ['p'], ['b']]],
  ];
  for (const [k, fs, os] of each)
    for (const o of os) {
      let n = 0;
      for (const f of fs) {
        try {
          theme.read(vals(k, f, o));
        } catch (e) {
          /* 図がかけない数は、断る文が出ていればよい */
          assert.equal((e as { user?: boolean }).user, true);
          continue;
        }
        assert.ok(checkAngle(vals(k, f, o), solveOf(theme, k, f, o), `${k} ${f} ${o}`));
        n++;
      }
      assert.ok(n > 0, `${k} ${o} を1つも確かめていない`);
    }
});
test('isosceles：1つの内角だけが分かっているとき、頂角をぜんぶ答える', () => {
  for (const v of [20, 50, 60, 89, 90, 100, 150]) {
    /* 3つの角の組をぜんぶためす：頂角 t、底角 (180−t)/2 のどこかに v がある t */
    const want = new Set<number>();
    for (let t = 1; t < 180; t++) if (t === v || (180 - t) / 2 === v) want.add(t);
    assert.deepEqual([...new Set(allNums(solveOf(theme, 'kase', [v]).answer))].sort((a, b) => a - b), [...want].sort((a, b) => a - b), `kase ${v}`);
  }
});
test('isosceles：関係から求めた3つの角は、和が180°で、関係に合う', () => {
  for (const [f, big, how] of [[30, 'b', 'p'], [2, 'b', 'x'], [4, 't', 'x'], [30, 't', 'p'], [15, 'b', 'p']] as const) {
    const [t, b] = allNums(solveOf(theme, 'ratio', [f], [big, how]).answer);
    near(t + 2 * b, 180, '内角の和');
    const [l, s] = big === 'b' ? [b, t] : [t, b];
    near(l, how === 'x' ? s * f : s + f, `ratio ${f} ${big} ${how}`);
  }
});

/* ---- 直角三角形の合同 ---- */
test('isosceles：直角三角形の合同は、三角形が1つに決まるときだけ「いえる」', () => {
  /* もとの三角形：直角をはさむ辺 3 と 2 */
  const T = (a: number, b: number): Record<string, number> => ({ h: Math.hypot(a, b), a, b, p: Math.atan2(a, b), q: Math.atan2(b, a) });
  const base = T(3, 2);
  for (const x of ['h', 'a', 'b', 'p', 'q'] as const)
    for (const y of ['h', 'a', 'b', 'p', 'q'] as const) {
      if (x === y) continue;
      let n = 0;
      for (let a = 0.05; a < 8; a += 0.05) for (let b = 0.05; b < 8; b += 0.05) {
        const t = T(a, b);
        if (Math.abs(t[x] - base[x]) < 1e-7 && Math.abs(t[y] - base[y]) < 1e-7) n++;
      }
      const j = judge(x, y);
      assert.equal(!!j.c, n === 1, `${x} ${y}：合う三角形が ${n}個`);
      const ans = richText(solveOf(theme, 'rt', [], [x, y, 'm']).answer);
      assert.equal(ans.includes('いえない'), !j.c);
      /* 斜辺が等しいときだけ、直角三角形だけの条件を使う */
      assert.equal(ans.includes('斜辺'), !!j.c && (x === 'h' || y === 'h'), ans);
    }
});
test('isosceles：合同な直角三角形さがしは、もとと同じ大きさのものをえらぶ', () => {
  for (const [f, k] of [[[8, 35], 'g'], [[10, 6], 's'], [[12, 45], 'g'], [['7.5', 3], 's'], [[5, 70], 'g'], [[13, 5], 's']] as const) {
    const s = solveOf(theme, 'rfind', [...f], [k]);
    const ok = richText(s.answer)[0];
    const rows = s.S.flatMap((x) => x.lines).map((l) => (l.kind === 'text' ? richText(l.t) : '')).filter((t) => /^[アイウ]：/.test(t));
    assert.equal(rows.length, 3);
    for (const r of rows) {
      const good = r.includes(`斜辺が ${f[0]}`) && !r.includes('ちがう') && (k === 'g' ? r.includes(`${90 - Number(f[1])}°`) : r.includes(`${f[1]}`));
      assert.equal(good, r[0] === ok, r);
    }
  }
});

/* ---- 証明 ---- */
const pick = (hs: string[], n: number): string[][] => (n === 0 ? [[]] : n === 1 ? hs.map((h) => [h]) : hs.flatMap((h, i) => [[h, 'x0'], ...hs.slice(i + 1).map((g) => [h, g])]));
test('isosceles：証明は、どの図・仮定・結論の組でも、根拠の順が正しく、式が数値でも成り立つ', () => {
  let proved = 0,
    short = 0;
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
          if (!s.proof) {
            short++;
            continue;
          }
          proved++;
          assert.deepEqual(checkProof(s.proof, 5), [], where);
          /* 結論は、さいごの行にだけ出てくる */
          const key = factKey(s.d, g.f);
          const at = s.proof.moves.findIndex((m) => factKey(s.d, m.f) === key);
          assert.equal(at, s.proof.moves.length - 1, `${where}：結論が、とちゅうに出ている`);
        }
  assert.ok(proved > 80 && short > 10, `${proved} / ${short}`);
});
test('isosceles：底角が等しいことの証明に、「底角は等しい」を使っていない', () => {
  const f = FIGS.find((x) => x.k === 'pbase')!;
  for (const e of f.ex) {
    const s = solveOf(theme, 'pbase', [], exOf(f, e).o);
    assert.ok(!s.S.flatMap((x) => x.lines).some((l) => l.kind === 'text' && /底角/.test(l.t)), e);
  }
});
test('isosceles：直角三角形の条件を使う証明には、直角と斜辺が書いてある', () => {
  for (const [k, code] of [['pdist', 'x:pa>bi'], ['pdist', 'x:bi>pa'], ['phyp', 'x:md>ab'], ['pcut', 'x:>de'], ['pperp', 'x:>bd'], ['prt2', 'x:>bd']] as const) {
    const t = answerOf(setupOf(k, code).proof!).map(richText).join('\n');
    assert.match(t, /直角三角形の斜辺と(1つの鋭角|他の1辺)がそれぞれ等しい/, k);
    assert.match(t, /90°/, k);
  }
});
test('isosceles：仮定が足りないときは、足りないものを伝える', () => {
  const s = solveOf(theme, 'pbase', [], ['ab', 'x0', 'bb']);
  assert.match(richText(s.answer), /証明できない/);
  assert.match(richText(s.check!), /底角は等しい/);
  assert.deepEqual(lintSolution(s), []);
});
test('isosceles：条件を変えた証明は、書き直す行の有無が、答案のちがいと合う', () => {
  for (const c of CHGS) {
    const a = setupOf(c.fig, c.from).proof!,
      b = setupOf(c.fig, c.to).proof!;
    assert.equal(changed(a, b).length > 0, !!c.redo, c.v);
    assert.equal(richText(solveOf(theme, 'chg', [], [c.v]).answer).includes('無い'), !c.redo, c.v);
  }
});

/* ---- 逆と反例・定義と定理 ---- */
test('isosceles：反例は、逆の仮定に合い、結論に合わない', () => {
  const tri = (a: number, b: number, c: number): boolean => a === b || b === c || c === a;
  const T: Record<string, [boolean, boolean]> = {
    pos: [-2 * -3 > 0, -2 > 0 && -3 > 0],
    even: [(3 + 5) % 2 === 0, 3 % 2 === 0 && 5 % 2 === 0],
    mul: [6 % 2 === 0, 6 % 4 === 0],
    gt: [4 > 3, 4 > 5],
    zero: [2 * 0 === 0, false],
    cong: [true, 3 === (5 as number)],
    area: [(4 * 3) / 2 === (6 * 2) / 2, false],
    equi: [tri(5, 5, 3), new Set([5, 5, 3]).size === 1],
    sq: [true, 2 === (5 as number)],
    sixty: [60 + 80 + 40 === 180, 60 === (80 as number)],
  };
  assert.ok(FACTS.length >= 10);
  for (const f of FACTS) {
    const s = solveOf(theme, 'conv', [], [f.v]);
    if (f.ok) {
      assert.ok(!f.ce && /正しい$/.test(richText(s.answer)), f.v);
      continue;
    }
    assert.deepEqual(T[f.v], [true, false], f.v);
    assert.match(richText(s.answer), /正しくない。反例/);
  }
});
test('isosceles：定義と定理が、どちらも入っている', () => {
  assert.ok(DEFS.filter((d) => d.def).length >= 4 && DEFS.filter((d) => !d.def).length >= 5);
  for (const d of DEFS) assert.equal(richText(solveOf(theme, 'def', [], [d.v]).answer), d.def ? '定義' : '定理');
});

/* ---- 断る入力 ---- */
test('isosceles：解けない入力は、やさしい文で断る', () => {
  throwsUser(theme, 'ang', ['90'], ['b', 'a'], '底角');
  throwsUser(theme, 'ang', ['200'], ['a', 'c'], '180°');
  throwsUser(theme, 'ang', ['0'], ['a', 'c'], '0°');
  throwsUser(theme, 'ang', ['50'], ['a', 'a'], '同じ');
  throwsUser(theme, 'ang', ['80'], ['e', 'a'], '90°');
  throwsUser(theme, 'ang', [''], ['a', 'c']);
  throwsUser(theme, 'cut', ['0', '30'], ['l'], '0 cm');
  throwsUser(theme, 'chain', ['80'], ['fan']);
  throwsUser(theme, 'zig', ['100', '60'], [], '底角');
  throwsUser(theme, 'len', ['8', '5'], ['d']);
  throwsUser(theme, 'tape', ['20']);
  /* 「〜のほうが大きい」なのに、1倍以下では、答えが問題文と合わない */
  throwsUser(theme, 'ratio', ['0.5'], ['b', 'x'], '底角のほうが大きい');
  throwsUser(theme, 'ratio', ['0.5'], ['t', 'x'], '頂角のほうが大きい');
  throwsUser(theme, 'ratio', ['1'], ['b', 'x'], '正三角形');
  throwsUser(theme, 'area', ['8', '3'], ['s'], 'CD が長すぎて');
  throwsUser(theme, 'area', ['3', '8'], ['s'], '斜辺');
  throwsUser(theme, 'peri', ['0', '8'], [], '0 cm');
  throwsUser(theme, 'rt', [], ['h', 'h', 'm'], '同じ');
  throwsUser(theme, 'rfind', ['5', '7'], ['s'], '斜辺');
  throwsUser(theme, 'rfind', ['5', '95'], ['g']);
  throwsUser(theme, 'pbase', [], ['ab', 'ab', 'bb'], '同じ仮定');
  throwsUser(theme, 'pbase', [], ['ab', 'bb', 'ab'], '結論');
  throwsUser(theme, 'conv', [], ['zzz']);
});

/* ---- 見直しで見つかった、図と文のまちがい ---- */
interface Wedge {
  id: string;
  a0?: number;
  a1?: number;
}
test('isosceles：外角の図では、2つの内角の写しが、外角をすきまなくうめる', () => {
  let n = 0;
  const mod = (x: number): number => {
    const d = ((x % 360) + 360) % 360;
    return Math.min(d, 360 - d);
  };
  for (const [k, f, o] of [['chain', 30, 'cir'], ['chain', 35, 'bis'], ['chain', 20, 'fan'], ['chain', 30, 'mid'], ['chain', 30, 'out'], ['equi', 25, 'in'], ['equi', 25, 'ov'], ['equi', 25, 'cr'], ['equi', 25, 'bo']] as const) {
    const m0 = n;
    const { S } = solveOf(theme, k, [f], [o]);
    /* 外角の印は、写しが入る手では消えている。ほかの手の図からさがす */
    const marks = S.flatMap((g) => (g.fig?.els ?? []) as readonly Wedge[]).filter((e) => e.id !== 'mp' && e.id !== 'mq');
    for (const g of S) {
      const els = (g.fig?.els ?? []) as readonly Wedge[];
      const p = els.find((e) => e.id === 'mp'),
        q = els.find((e) => e.id === 'mq');
      if (!p || !q) continue;
      n++;
      /* 2つのおうぎ形は、となり合っている（片方の終わりが、もう片方の始まり） */
      assert.ok(Math.min(mod(p.a1! - q.a0!), mod(q.a1! - p.a0!)) < 0.6, `${k} ${o}：2つの角がはなれている`);
      /* 合わせた形が、外角の印と重なる */
      const size = p.a1! - p.a0! + q.a1! - q.a0!;
      const whole = marks.some((e) => e.a0 !== undefined && e.a1 !== undefined && Math.abs(e.a1 - e.a0 - size) < 0.6 && Math.min(mod(e.a0 - p.a0!), mod(e.a0 - q.a0!)) < 0.6);
      assert.ok(whole, `${k} ${o}：写した角が、外角の中に入っていない`);
    }
    assert.ok(n > m0, `${k} ${o}：外角の手が無い`);
  }
});
test('isosceles：「90° − 同じ角」の証明には、一直線と内角の和の理由がある', () => {
  let n = 0;
  for (const v of theme.kinds.find((q) => q.k === 'prt2')!.ex) {
    n++;
    assert.match(JSON.stringify(theme.solve(theme.read(v)).S), /一直線の角と、三角形の内角の和は/);
  }
  assert.ok(n >= 2);
});
test('isosceles：合同を使わない証明の問いに、仮定と合わない一言が無い', () => {
  for (const k of theme.kinds.filter((q) => q.k.startsWith('p')))
    for (const v of k.ex) {
      if (!JSON.stringify(theme.solve(theme.read(v))).includes('等しい辺が、仮定に1つも無い')) continue;
      assert.ok(!/AB ?= ?AC/.test(JSON.stringify(theme.ask!(theme.read(v)))), `${k.k} ${v.o.join('.')}`);
    }
});
test('isosceles：「〜は二等辺三角形である」の説明が、せまい画面で折り返せる', () => {
  for (const { sol, code } of problems(theme, 4, N)) for (const s of [...sol.S, ...sol.G]) assert.ok(!/\$△[A-Z]{3}"は/.test(s.desc ?? ''), `${code}：${s.desc}`);
});
