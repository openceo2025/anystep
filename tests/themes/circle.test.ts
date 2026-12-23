/* 円周角の定理：答えを、解き方とは別の方法で確かめる。
 *   ・角 … 円の上に点を置いて、座標から角をはかる（円周角の定理も、内角の和の式も使わない）
 *   ・長さ … 円や三角形を座標でかいて、接点や交点までのきょりをはかる
 *   ・作図 … 図の中でできた点が、もとの条件（角の大きさ・接すること）に合うかをはかる
 *   ・証明 … 形を変えた図で、使った式がぜんぶ成り立つかを確かめる */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { angleAt, circleCircle, circumcenter, dist, foot, lerpP, lineCircle, meet, polar, type P2 } from '../../src/figure/geom.ts';
import { lintSolution } from '../../src/kit/lint.ts';
import { answerOf, checkProof, factKey } from '../../src/kit/proof.ts';
import type { KitSolution } from '../../src/kit/theme.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { richText } from '../../src/math/m.ts';
import { FIGS, exOf, setup } from '../../src/steps/circle/pf.ts';
import { mka, mk } from '../../src/steps/circle/draw.ts';
import { theme } from '../../src/steps/circle/theme.ts';
import { N, checkTheme, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/** 答えの文の、さいごの「＝ のあとの数」（分数も） */
function numIn(s: string): number {
  const t = richText(s).replace(/−/g, '-').replace(/(^|[^\d])π/g, '$11π'),
    m = [...t.matchAll(/(-?\d+(?:\.\d+)?)(?:\/(\d+))?(?=\s*(?:°|cm|π))/g)].pop();
  assert.ok(m, `答えに数が無い：${t}`);
  return Number(m[1]) / Number(m[2] ?? 1);
}
const near = (a: number, b: number, msg: string): void => assert.ok(Math.abs(a - b) < 1e-5, `${msg}：答え ${a}、はかると ${b}`);
/** f(t) が 0 になる t を、はさみうちでさがす */
function root(f: (t: number) => number, a: number, b: number): number {
  const s = Math.sign(f(a));
  assert.notEqual(s, Math.sign(f(b)), '答えが、さがすはんいに無い');
  for (let i = 0; i < 100; i++) {
    const m = (a + b) / 2;
    if (Math.sign(f(m)) === s) a = m;
    else b = m;
  }
  return (a + b) / 2;
}
const O: P2 = [0, 0];
/** 円の上の点（半径1） */
const at = (d: number): P2 => polar(O, 1, d);
const PERP = (a: P2, d: P2): P2 => [a[0] - d[1], a[1] + d[0]];
/** 円 O の、周の上の点 a での接線どうしの交点 */
const tanX = (a: P2, b: P2): P2 => meet(a, PERP(a, a), b, PERP(b, b))!;
/** 3辺から三角形（B が原点、C が右） */
const tri = (ab: number, bc: number, ca: number): [P2, P2, P2] => [circleCircle([0, 0], ab, [bc, 0], ca).sort((p, q) => q[1] - p[1])[0], [0, 0], [bc, 0]];
/** 内接円の中心：2つの角の二等分線の交点 */
const cut = (p: P2, a: P2, b: P2): P2 => {
  const u = lerpP(p, a, 1 / dist(p, a)),
    v = lerpP(p, b, 1 / dist(p, b));
  return [u[0] + v[0] - p[0], u[1] + v[1] - p[1]];
};
const inc = (A: P2, B: P2, C: P2): P2 => meet(A, cut(A, B, C), B, cut(B, A, C))!;

type Ms = (f: number[], o: string[]) => number;
/** 中心角 c の弧 AB が下にある円で、P を角度 p に置いたときの円周角 */
const insc = (c: number, p: number): number => angleAt(at(270 - c / 2), at(p), at(270 + c / 2));
const MEASURE: Record<string, Ms> = {
  cen: ([v], [k]) => (k === 'p' ? insc(v, 83) : root((c) => insc(c, 83) - v, 1, 340)),
  copy: ([v], [k]) => {
    const c = root((x) => insc(x, 60) - v, 1, 295);
    return k === 'd' ? insc(c, 115) : c;
  },
  big: ([v], [k]) => {
    /* 小さい側の中心角 c を動かす。C は小さい側の弧の上、P は大きい側の弧の上 */
    const C = (c: number): number => insc(c, 272);
    if (k === 's') return C(v);
    if (k === 'l') return C(360 - v);
    if (k === 'c') return root((c) => C(c) - v, 10, 179.99);
    return 360 - root((c) => insc(c, 85) - v, 1, 345);
  },
  same([a, b], [g, w]) {
    /* A を 0°、弧 AB=p、BC=q、CD=r。∠BAC=a から q、2つめの角から r か p を決める */
    const mk4 = (p: number, q: number, r: number): Record<string, P2> => {
      const A = at(0),
        B = at(p),
        C = at(p + q),
        D = at(p + q + r);
      return { A, B, C, D, E: meet(A, C, B, D)! };
    };
    const q = root((x) => angleAt(mk4(40, x, 20).B, mk4(40, x, 20).A, mk4(40, x, 20).C) - a, 1, 299);
    const val = (G: Record<string, P2>, k: string): number => ({ acd: angleAt(G.A, G.C, G.D), cbd: angleAt(G.C, G.B, G.D), bec: angleAt(G.B, G.E, G.C), aeb: angleAt(G.A, G.E, G.B), bcd: angleAt(G.B, G.C, G.D) })[k]!;
    if (g === 'cbd') {
      const r = root((x) => val(mk4(30, q, x), 'cbd') - b, 1, 329 - q);
      const p = 30;
      assert.equal(w, 'bcd');
      return val(mk4(p, q, r), 'bcd');
    }
    /* 弧 AD は、残り。∠ACD と ∠BEC は、弧 AD の大きさで決まる */
    const G = (d: number): Record<string, P2> => mk4((360 - q - d) * 0.55, q, (360 - q - d) * 0.45);
    return val(G(root((d) => val(G(d), g) - b, 0.5, 359 - q)), w);
  },
  add([a, b], [k]) {
    const x = root((c) => angleAt(at(0), at(300), at(c)) - a, 0.5, 299),
      y = root((c) => angleAt(at(x), at(330), at(x + c)) - b, 0.5, 329 - x);
    assert.ok(x + y < 300, '弧が1周をこえる');
    return k === 'o' ? angleAt(at(0), O, at(x + y)) : angleAt(at(0), at(330), at(x + y));
  },
  rad1: ([v], [k]) => {
    const c = k === 'b' ? root((x) => angleAt(O, at(270 - x / 2), at(270 + x / 2)) - v, 1, 179) : root((x) => insc(x, 88) - v, 1, 179);
    return k === 'b' ? insc(c, 88) : angleAt(O, at(270 - c / 2), at(270 + c / 2));
  },
  rad2([a, b], [k]) {
    const x = root((t) => angleAt(O, at(90 + t), at(90)) - a, 1, 179),
      y = root((t) => angleAt(O, at(90 - t), at(90)) - b, 1, 179);
    const p = angleAt(at(90 + x), at(90), at(90 - y));
    return k === 'p' ? p : angleAt(at(90 + x), O, at(90 - y));
  },
  rad3([c, a], [w]) {
    const A = at(0),
      B = at(c);
    /* 内側：P は、∠APB の中に O が来るほう。外側：P から見て、A が O と B の間に来る */
    const f = (p: number): number => angleAt(O, A, at(p)) - a;
    const p = w === 'in' ? root(f, 180.01, 359.9) : root(f, 0.01, 179.9);
    assert.equal(w === 'in', p > 180 && p < 180 + c, `P の場所が、中心の${w} に合わない`);
    return angleAt(O, B, at(p));
  },
  outer([m, n], [w]) {
    /* 近いほうの弧 AC の半分を s、遠いほうの弧 BD の半分を t として、点を置く。角が問題の大きさになる s と t をさがす */
    const pt = (s: number, t: number): Record<string, P2> => {
      const [A, C, B, D] = [at(180 - s), at(180 + s), at(t), at(-t)];
      return { A, B, C, D, P: meet(A, B, C, D)! };
    };
    const abc = (s: number, t: number): number => angleAt(pt(s, t).A, pt(s, t).B, pt(s, t).C),
      bad = (s: number, t: number): number => angleAt(pt(s, t).B, pt(s, t).A, pt(s, t).D),
      top = (s: number, t: number): number => angleAt(pt(s, t).A, pt(s, t).P, pt(s, t).C);
    if (w === 'a') {
      const s = root((x) => abc(x, 20) - n, 0.5, 159);
      return bad(s, root((x) => top(s, x) - m, s + 0.01, 179.5 - s));
    }
    const t = root((x) => bad(5, x) - (w === 'p' ? m : n), 0.5, 174);
    if (w === 'p') return top(root((x) => abc(x, t) - n, 0.5, 179.5 - t), t);
    return abc(root((x) => top(x, t) - m, 0.5, Math.min(t - 0.01, 179.5 - t)), t);
  },
  dia1: ([v]) => {
    const p = root((t) => angleAt(at(t), at(180), at(0)) - v, 0.1, 179.9);
    return angleAt(at(p), at(0), at(180));
  },
  dia2([v], [k]) {
    const G = (c: number): number[] => [angleAt(at(0), at(180), at(c)), angleAt(at(180), at(260), at(c))];
    const i = k === 'a' ? 0 : 1;
    return G(root((c) => G(c)[i] - v, 0.1, 179.9))[1 - i];
  },
  dia3([v], [k]) {
    const A = at(180),
      B = at(0),
      C = at(75 + v / 2),
      D = at(75 - v / 2);
    if (75 - v / 2 <= 1) return NaN;
    return k === 'out' ? angleAt(C, meet(A, C, B, D)!, D) : angleAt(A, meet(A, D, B, C)!, B);
  },
  div: ([n, m]) => angleAt(at(0), at(((n + m) / 2) * (360 / n)), at(m * (360 / n))),
  divx([n, m, k]) {
    const u = 360 / n,
      A = at(0),
      B = at((n - m - k) * 0.5 * u),
      C = at(((n - m - k) * 0.5 + m) * u),
      D = at((n - k) * u);
    return angleAt(B, meet(A, C, B, D)!, C);
  },
  arc([p, q, r], [w]) {
    const s = 360 / (p + q + r),
      A = at(0),
      B = at(p * s),
      C = at((p + q) * s);
    return { a: angleAt(B, A, C), b: angleAt(A, B, C), c: angleAt(A, C, B) }[w]!;
  },
  arl([l, a, v], [k]) {
    /* 円周角が a になる弧の中心角から、円の半径を出して、もう1つの弧をはかる */
    const r = l / ((root((c) => insc(c, 90) - a, 0.1, 355) * Math.PI) / 180);
    return k === 'l' ? insc((v / r / Math.PI) * 180, 90) : r * ((root((c) => insc(c, 90) - v, 0.1, 355) * Math.PI) / 180);
  },
  arp: ([r, v], [k]) => (k === 'a' ? (r * root((c) => insc(c, 90) - v, 0.1, 355)) / 180 : insc((v / r) * 180, 90)),
  inv2([a, b], [g, w]) {
    /* B(-1,0)、C(1,0) から同じ角 a に見える点 A、D をとって、はかる */
    const B: P2 = [-1, 0],
      C: P2 = [1, 0];
    const see = (x: number): P2 => {
      /* C での角が x の直線の上で、∠BPC=a になる点 */
      const d = root((t) => angleAt(B, polar(C, t, 180 - x), C) - a, 1e-6, 1e6);
      return polar(C, d, 180 - x);
    };
    const m = (A: P2, D: P2): Record<string, number> => ({ acb: angleAt(A, C, B), abd: angleAt(A, B, D), adb: angleAt(A, D, B), adc: angleAt(A, D, C), acd: angleAt(A, C, D) });
    if (g === 'acb') {
      const A = see(b);
      return m(A, see(b + (180 - a - b) * 0.5))[w];
    }
    const A = see((180 - a - b) * 0.35);
    return m(A, see(root((x) => m(A, see(x)).abd - b, (180 - a - b) * 0.35 + 1e-4, 179.9 - a)))[w];
  },
  alt([v], [k]) {
    /* ∠A か ∠C が v になる三角形で、垂線の足 D、E をとる */
    const B: P2 = [0, 0],
      C: P2 = [2, 0];
    const A = k === 'aed' ? meet(C, polar(C, 1, 180 - v), B, polar(B, 1, Math.max(91 - v, 62)))! : meet(C, polar(C, 1, 180 - (180 - v) * 0.47), B, polar(B, 1, (180 - v) * 0.53))!;
    const D = foot(B, A, C),
      E = foot(C, A, B);
    return k === 'aed' ? angleAt(A, E, D) : angleAt(D, [1, 0], E);
  },
  quad([v], [k]) {
    /* A を上、B・D を左右、C を下に。∠A=v になる弧 BD（C をふくむほう）をさがす */
    const c = root((x) => insc(x, 95) - v, 1, 345),
      B = at(270 - c / 2),
      D = at(270 + c / 2),
      C = at(270 + c * 0.08);
    return k === 'opp' ? angleAt(B, C, D) : angleAt(D, C, lerpP(B, C, 2));
  },
  quad2([b, d]) {
    const x = root((t) => angleAt(at(0), at(200), at(t)) - b, 0.1, 199),
      y = root((t) => angleAt(at(0), at(160), at(-t)) - d, 0.1, 199);
    const B = at(-y),
      D = at(x);
    return angleAt(B, at((x + 360 - y) / 2), D);
  },
  qout([e, f]) {
    /* 円に内接する四角形 ABCD を、弧の大きさを動かして ∠E=e、∠F=f に合わせる */
    const G = (p: number, q: number, r: number): number[] => {
      const A = at(0),
        B = at(p),
        C = at(p + q),
        D = at(p + q + r);
      const E = meet(A, B, D, C)!,
        F = meet(A, D, B, C)!;
      return [angleAt(A, E, D), angleAt(A, F, B), angleAt(D, A, B)];
    };
    /* 弧 BC と CD を決めると、弧 AB・AD の差で ∠E、∠F がきまる */
    let q = 60,
      r = 60,
      p = 120;
    for (let i = 0; i < 4000; i++) {
      const [x, y] = G(p, q, r);
      if (Math.abs(x - e) + Math.abs(y - f) < 1e-9) break;
      /* ∠E は弧 AD と BC の差、∠F は弧 AB と CD の差で大きくなる */
      q -= (e - x) * 0.4;
      r -= (f - y) * 0.4;
      p += (f - y) * 0.2 + (e - x) * 0.2;
    }
    return G(p, q, r)[2];
  },
  tan([v], [k]) {
    const G = (c: number): Record<string, number> => {
      const a = at(180 - c / 2),
        b = at(180 + c / 2),
        P = tanX(a, b);
      return { aob: angleAt(a, O, b), apb: angleAt(a, P, b), pab: angleAt(P, a, b), acb: angleAt(a, at(10), b), adb: angleAt(a, at(178), b) };
    };
    const key = k === 'apb' ? 'acb' : 'apb';
    return G(root((c) => G(c)[key] - v, 0.5, 179.5))[k];
  },
  len([ab, bc, ca], [k]) {
    const [A, B, C] = tri(ab, bc, ca),
      I = inc(A, B, C);
    return k === 'a' ? dist(A, foot(I, A, B)) : k === 'b' ? dist(B, foot(I, B, C)) : dist(C, foot(I, C, A));
  },
  len4([a, b, c]) {
    /* 接線の長さ w（A）、a−w、b−a+w、c−b+a−w の4組。中心角の和が 360° になる半径をさがして、AD をはかる */
    const lo = Math.max(0, a - b),
      hi = Math.min(a, c - b + a);
    const w = (lo + hi) / 2,
      t = [w, a - w, b - a + w, c - b + a - w];
    const r = root((R) => t.reduce((s, x) => s + Math.atan(x / R), 0) - Math.PI, 1e-6, 1e3);
    const dir: number[] = [0];
    for (const x of [t[1], t[2], t[3]]) dir.push(dir.at(-1)! + (2 * Math.atan(x / r) * 180) / Math.PI);
    /* 接点 P(AB)、Q(BC)、R(CD)、S(DA) を置いて、接線の交点どうしのきょりをはかる */
    const [P, Q, R, S] = dir.map((d) => polar(O, r, d));
    const A = tanX(S, P),
      B = tanX(P, Q),
      C = tanX(Q, R),
      D = tanX(R, S);
    near(dist(A, B), a, 'AB');
    near(dist(B, C), b, 'BC');
    near(dist(C, D), c, 'CD');
    return dist(D, A);
  },
  lenr([ab, bc, ca]) {
    const [A, B, C] = tri(ab, bc, ca),
      I = inc(A, B, C);
    near(angleAt(A, C, B), 90, '直角');
    return dist(I, foot(I, A, B));
  },
  per([v], [k]) {
    const peri = (pa: number): number => {
      const a = at(120),
        b = at(240),
        c = at(170);
      const P = tanX(a, b),
        D = tanX(a, c),
        E = tanX(b, c);
      return ((dist(P, D) + dist(D, E) + dist(E, P)) / dist(P, a)) * pa;
    };
    return k === 'per' ? peri(v) : root((x) => peri(x) - v, 0.01, v);
  },
  sim([a, b, c], [k]) {
    if (k === 'pd') {
      /* P を原点に、A・B を一直線、C をななめに置いて、3点を通る円と CP の交点をとる */
      const A: P2 = [-a, 0],
        B: P2 = [b, 0],
        C = polar(O, c, 250),
        Z = circumcenter(A, B, C);
      return Math.max(...lineCircle(C, O, Z, dist(Z, A)).filter((q) => dist(q, C) > 1e-6).map((q) => dist(q, O)));
    }
    /* PA=a、PD=b、AC=c。C は PD の反対向き */
    const A: P2 = [-a, 0],
      pc = c * 0.9;
    const C = circleCircle(O, pc, A, c)[0] ?? circleCircle(O, a, A, c)[0],
      D = lerpP(O, C, -b / dist(O, C)),
      Z = circumcenter(A, C, D);
    const B = lineCircle(A, O, Z, dist(Z, A)).filter((q) => dist(q, A) > 1e-6)[0];
    return dist(D, B);
  },
  simo([a, b, c]) {
    const A: P2 = [a, 0],
      B: P2 = [b, 0],
      C = polar(O, c, 35),
      Z = circumcenter(A, B, C);
    return dist(O, lineCircle(O, C, Z, dist(Z, A)).filter((q) => dist(q, C) > 1e-6)[0] ?? C);
  },
  simh([ab, ac, h]) {
    const A: P2 = [0, h],
      B: P2 = [-Math.sqrt(ab * ab - h * h), 0],
      C: P2 = [Math.sqrt(ac * ac - h * h), 0];
    return 2 * dist(circumcenter(A, B, C), A);
  },
  simd([ah, ch]) {
    /* AB を直径とする円が (ah, ch) を通る半径をさがす */
    return 2 * root((r) => dist([r, 0], [ah, ch]) - r, ah / 2, 1e5) - ah;
  },
  simb([db, de]) {
    /* D を下に置き、DB=DC となる弦 BC と円を決め、D から上へ E を通る線をひく。BC までのきょりは自由なので、1つ選ぶ */
    const m = de * 0.9,
      B: P2 = [-Math.sqrt(db * db - m * m), m],
      C: P2 = [-B[0], m],
      D: P2 = [0, 0],
      E: P2 = [Math.sqrt(de * de - m * m), m],
      Z = circumcenter(B, C, D);
    const A = lineCircle(D, E, Z, dist(Z, D)).filter((q) => dist(q, D) > 1e-6)[0];
    near(angleAt(B, A, D), angleAt(C, A, D), '∠A の二等分');
    return dist(A, E);
  },
};
/** 問いは、選択肢がかさならず、まちがいには返事がある */
function quizOk(sol: KitSolution, code: string): void {
  for (const g of sol.G)
    for (const q of g.quiz ?? []) {
      const t = [q.ok, ...q.ng.map((x) => x.a)].map(richText);
      assert.ok(q.ng.length >= 1 && q.ng.length <= 3, `${code} まちがいの数`);
      assert.equal(new Set(t).size, t.length, `${code} 選択肢がかさなる ${t.join()}`);
      for (const x of q.ng) assert.ok(x.why.length > 6, `${code} 返事が短い ${x.why}`);
    }
}
const nums = (v: Vals): number[] => v.f.map((x) => Number(nodesStr(x)));

const seen = new Set<string>();
for (const lv of [1, 2, 3, 4])
  test(`circle：レベル${lv} の答えは、図をかいてはかったものと合う。選択肢もかさならない`, () => {
    for (const { v, sol, code } of problems(theme, lv, Math.max(200, N), 'hakaru')) {
      quizOk(sol, code);
      const m = MEASURE[v.k];
      if (!m) continue;
      seen.add(v.k);
      const w = m(nums(v), v.o as string[]);
      if (Number.isNaN(w)) continue;
      near(numIn(sol.answer), w, code);
    }
  });
test('circle：例の答えも、はかったものと合う。はかる型は、ぜんぶそろっている', () => {
  for (const k of theme.kinds)
    for (const e of k.ex) {
      const m = MEASURE[k.k];
      if (!m) continue;
      seen.add(k.k);
      const w = m(nums(e), e.o as string[]);
      if (!Number.isNaN(w)) near(numIn(theme.solve(theme.read(e)).answer), w, `${k.k} ${JSON.stringify(e)}`);
    }
  assert.deepEqual(Object.keys(MEASURE).filter((k) => !seen.has(k)), []);
  const rest = theme.kinds.map((k) => k.k).filter((k) => !MEASURE[k] && !k.startsWith('pf'));
  assert.deepEqual(rest.sort(), ['cpf', 'inv', 'log', 'mk', 'mk3', 'mka', 'photo', 'pos', 'ship']);
});

/* ---- 角のほかの答え ---- */
const ans = (k: string, f: (string | number)[], o: string[] = []): string => richText(solveOf(theme, k, f, o).answer);
test('circle：4点が同じ円の上にあるか・点が円のどこにあるか', () => {
  /** B(-1,0)、C(1,0) から a に見える点（向き dir の線の上） */
  const see = (a: number, dir: number): P2 => polar(O, root((t) => a - angleAt([-1, 0], polar(O, t, dir), [1, 0]), 1e-6, 1e6), dir);
  for (const [a, d] of [[50, 50], [45, 60], [70, 40], [90, 90], [35, 80]])
    for (const o of ['same', 'opp']) {
      const A = see(a, 75),
        D = see(d, o === 'same' ? 110 : 250),
        Z = circumcenter(A, [-1, 0], [1, 0]);
      const on = Math.abs(dist(Z, D) - dist(Z, A)) < 1e-6;
      let t: string;
      try {
        t = ans('inv', [a, d], [o]);
      } catch (e) {
        assert.equal((e as { user?: boolean }).user, true);
        continue;
      }
      assert.equal(/ある/.test(t) && !/ない/.test(t), on, `inv ${a} ${d} ${o}：${t}`);
      if (!on && o === 'same') assert.match(t, dist(Z, D) < dist(Z, A) ? /内側/ : /外側/);
    }
  for (const [a, d] of [[50, 70], [60, 40], [55, 55], [40, 90]]) {
    const A = see(a, 75),
      D = see(d, 110),
      Z = circumcenter(A, [-1, 0], [1, 0]),
      e = dist(Z, D) - dist(Z, A);
    assert.match(ans('pos', [a, d]), Math.abs(e) < 1e-6 ? /周の上/ : e < 0 ? /内側/ : /外側/);
  }
});
test('circle：丸太の直径と半径', () => {
  assert.match(ans('log', [24], ['d']), /直径は 24\s?cm/);
  assert.match(ans('log', [30], ['r']), /半径は 15\s?cm/);
  assert.match(ans('log', [25], ['r']), /半径は 12\.5\s?cm/);
});

/* ---- 作図：できあがりの図の座標が、条件に合っている ---- */
/** 最後のコマの、点の印の座標 */
const dots = (sol: KitSolution): Record<string, P2> => {
  const out: Record<string, P2> = {};
  for (const e of [...sol.S].reverse().find((l) => l.fig)!.fig!.els) if (e.k === 'dot' && /^p[A-Z]$/.test(e.id)) out[e.id[1]] = e.p;
  return out;
};
test('circle：作図でできた点が、もとの条件に合う', () => {
  for (const v of mk.kind.ex) {
    const G = dots(theme.solve(theme.read(v)));
    near(angleAt(G.P, G.A, G.O), 90, 'PA は半径に垂直');
    near(angleAt(G.P, G.B, G.O), 90, 'PB は半径に垂直');
    near(dist(G.O, G.A), dist(G.O, G.B), 'OA=OB');
  }
  for (const [o, a] of [['a90', 90], ['a60', 60], ['a45', 45], ['a30', 30]] as const)
    for (const z of ['s0', 's1', 's2']) {
      const G = dots(theme.solve(theme.read(vals(mka.kind.k, [], [o, z]))));
      near(angleAt(G.A, G.P, G.B), a, `${o} ${z} ∠APB`);
      near(angleAt(G.A, G.Q, G.B), a, `${o} ${z} ∠AQB`);
    }
  for (const [a, b, z] of [[40, 50, 's0'], [35, 40, 's1'], [50, 45, 's2']] as const) {
    const G = dots(solveOf(theme, 'ship', [a, b], [z]));
    near(angleAt(G.A, G.S, G.B), a, '∠ASB');
    near(angleAt(G.B, G.S, G.C), b, '∠BSC');
  }
  for (const w of ['par', 'per'])
    for (const q of [45, 50, 60]) {
      const G = dots(solveOf(theme, 'photo', [q], [w]));
      near(angleAt(G.A, G.P, G.B), q, `photo ${w}`);
      if (w === 'par') near(angleAt(G.A, G.Q, G.B), q, `photo ${w} Q`);
    }
  for (const z of ['s0', 's1', 's2']) {
    const G = dots(solveOf(theme, 'mk3', [], [z]));
    near(dist(G.O, G.A), dist(G.O, G.B), 'OA=OB');
    near(dist(G.O, G.B), dist(G.O, G.C), 'OB=OC');
  }
});

/* ---- 証明 ---- */
test('circle：証明は、仮定と結論のどの組み合わせでも、使った式がぜんぶ正しい', () => {
  let proved = 0;
  for (const f of FIGS)
    for (const g of f.goals) {
      const all = f.hyps.map((h) => h.v);
      for (let bits = 0; bits < 1 << all.length; bits++) {
        const hs = all.filter((_, i) => bits & (1 << i));
        if (hs.length > f.n || (f.n && !hs.length)) continue;
        const e = `${hs.join('.')}>${g.v}`,
          where = `${f.k} ${hs.join('.')}>${g.v}`;
        let sol: KitSolution;
        try {
          sol = theme.solve(theme.read(exOf(f, e)));
        } catch (e) {
          assert.equal((e as { user?: boolean }).user, true, `${where} ${(e as Error).message}`);
          continue;
        }
        assert.deepEqual(lintSolution(sol), [], where);
        const s = setup(f, hs, g.v);
        if (!s.proof) {
          assert.match(richText(sol.answer), /証明できない/, where);
          continue;
        }
        proved++;
        assert.deepEqual(checkProof(s.proof, 5), [], where);
        const key = factKey(s.d, g.f);
        assert.equal(s.proof.moves.findIndex((m, i, all) => (i > 0 || all.length === 1) && factKey(s.d, m.f) === key), s.proof.moves.length - 1, `${where}：結論が、とちゅうに出ている`);
      }
    }
  assert.ok(FIGS.length >= 8 && proved >= 20, `${proved}`);
});
test('circle：出題する証明は、ぜんぶ証明できて、弧の名前か直径が根拠に出てくる', () => {
  for (const f of FIGS)
    for (const e of f.ex) {
      const a = richText(theme.solve(theme.read(exOf(f, e))).answer);
      assert.doesNotMatch(a, /証明できない/, `${f.k} ${e}`);
      const [hs, g] = e.split('>');
      const text = answerOf(setup(f, hs ? hs.split('.') : [], g).proof!).map(richText).join('\n');
      assert.match(text, /弧|円周角|半径|接線/, `${f.k} ${e}\n${text}`);
      assert.doesNotMatch(text, /方べき|接弦/, `${f.k} ${e}`);
    }
});

/* ---- 入力の断り方 ---- */
test('circle：入れられない数は、わけを言って断る', () => {
  throwsUser(theme, 'cen', ['0'], ['p', 'in']);
  throwsUser(theme, 'cen', ['200'], ['o', 'in']);
  throwsUser(theme, 'cen', ['-30'], ['p', 'in']);
  throwsUser(theme, 'copy', ['95'], ['d']);
  throwsUser(theme, 'dia1', ['90']);
  throwsUser(theme, 'div', ['12', '12']);
  throwsUser(theme, 'div', ['2.5', '1']);
  throwsUser(theme, 'divx', ['6', '3', '3']);
  throwsUser(theme, 'len', ['3', '10', '4'], ['a']);
  throwsUser(theme, 'len4', ['3', '12', '4']);
  throwsUser(theme, 'lenr', ['10', '8', '7'], [], '90');
  throwsUser(theme, 'simh', ['8', '10', '9']);
  throwsUser(theme, 'simo', ['6', '4', '5']);
  throwsUser(theme, 'simb', ['4', '6']);
  throwsUser(theme, 'ship', ['80', '40'], ['s0']);
  throwsUser(theme, 'photo', ['120'], ['par']);
  throwsUser(theme, 'log', ['0'], ['d']);
  throwsUser(theme, 'inv2', ['120', '80'], ['acb', 'adb']);
  throwsUser(theme, 'qout', ['100', '90']);
});

/* ---- 見直しで見つかったまちがいが、もどってこないように ---- */
/** 画面に出る文（記法のまま）を、ぜんぶ集める */
const textsOf = (sol: KitSolution): string => JSON.stringify([sol.S, sol.G, sol.answer, sol.check], (k, v) => (k === 'fig' || k === 'play' || k === 'tween' ? undefined : v));
test('circle：角の名前に、同じ点が2回出てこない（∠AOO など）', () => {
  const see = (sol: KitSolution, code: string): void => {
    for (const m of textsOf(sol).matchAll(/∠([A-Z])([A-Z])([A-Z])/g)) assert.equal(new Set(m.slice(1)).size, 3, `${code} ${m[0]}`);
  };
  for (const k of theme.kinds) for (const e of k.ex) see(theme.solve(theme.read(e)), k.k);
  for (const lv of [1, 2, 3, 4]) for (const { sol, code } of problems(theme, lv, 60, 'namae')) see(sol, code);
});
test('circle：直径と二等辺三角形の証明で、本当は等しいと言える底角を、まちがいにしない', () => {
  const f = FIGS.find((x) => x.k === 'pfi')!;
  for (const e of f.ex)
    for (const g of theme.solve(theme.read(exOf(f, e))).G)
      for (const q of g.quiz ?? []) {
        for (const x of q.ng) assert.doesNotMatch(richText(x.a), /∠A?B[CD]?＝?\s?=\s?∠A?C[BD]?$/, `${e} ${q.q}`);
        assert.ok(!(q.q ?? '').startsWith(q.ok), `問いの文に答えがある：${q.q}`);
      }
});
test('circle：点の場所を問う前に、答えになる「なぜ？」を見せない', () => {
  for (const [k, f, o] of [['pos', ['50', '70'], []], ['pos', ['60', '40'], []], ['pos', ['55', '55'], []], ['inv', ['45', '60'], ['same']], ['inv', ['50', '50'], ['same']]] as const) {
    const S = solveOf(theme, k, [...f], [...o]).S,
      i = S.findIndex((l) => /くらべる/.test(l.label ?? ''));
    assert.ok(i > 0, k);
    assert.ok(!S[i].why, `${k} ${f.join()}`);
  }
});
test('circle：大きい側と小さい側の中心角を、べつの名前で呼ぶ', () => {
  const t = textsOf(solveOf(theme, 'tan', ['65'], ['adb']));
  assert.match(t, /（大）/);
  assert.match(t, /（小）/);
  near(numIn(solveOf(theme, 'tan', ['80'], ['adb']).answer), 130, 'adb');
  near(numIn(solveOf(theme, 'tan', ['40'], ['apb']).answer), 100, 'apb');
});
test('circle：型のちがう数は、どの型に入れればよいかを言って断る', () => {
  const say = (k: string, f: string[], o: string[]): string => {
    try {
      solveOf(theme, k, f, o);
    } catch (e) {
      assert.equal((e as { user?: boolean }).user, true);
      return (e as Error).message;
    }
    return assert.fail(`${k} ${f.join()} は、断るはず`);
  };
  const has = (n: string): void => assert.ok(theme.kinds.some((k) => k.name === n), `${n} という型が無い`);
  has('大きい中心角');
  has('直径と三角形');
  assert.match(say('cen', ['200'], ['p', 'in']), /大きい中心角/);
  assert.match(say('cen', ['120'], ['o', 'in']), /大きい中心角/);
  assert.match(say('cen', ['180'], ['p', 'in']), /直径と三角形/);
  assert.match(say('cen', ['90'], ['o', 'side']), /直径と三角形/);
  assert.match(say('simo', ['4', '9', '6'], []), /接線/);
  assert.match(say('simo', ['4', '9', '7'], []), /短く/);
});
