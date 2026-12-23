/* 平行線と線分の比：答えを、解き方とは別の方法で確かめる。
 *   ・比の式を使わずに、座標に図をかいて、交点や長さや角をはかって、画面の答えとくらべる
 *   ・平行かどうかは、ベクトルの向き（外積）で調べる
 *   ・連比は、座標の上の点の位置から出す */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Scene } from '../../src/figure/scene.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { theme } from '../../src/steps/ratioline/theme.ts';
import { checkTheme, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

type P2 = [number, number];
const num = (s: string): number => {
  const js = s
    .replace(/'[a-z]+'/g, '')
    .replace(/°/g, '')
    .replace(/−/g, '-')
    .replace(/\[([^\]/]+)\/([^\]]+)\]/g, '(($1)/($2))');
  assert.match(js, /^[\d+\-*/(). ]+$/, `数として読めない：${s}`);
  return Function(`return (${js})`)() as number;
};
const near = (a: number, b: number, m: string): void => assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), `${m}：${a} ≠ ${b}`);
const field = (v: Vals, i: number): string => nodesStr(v.f[i]);
const maths = (s: string): string[] => [...s.matchAll(/\$([^$]*)\$/g)].flatMap((m) => m[1].split('、'));
/** 答えの「x=…」の数 */
const got = (ans: string, name: string = 'x'): number => {
  const hit = maths(ans).find((x) => x.startsWith(`${name}=`));
  assert.ok(hit, `答えに ${name} が無い：${ans}`);
  return num(hit.slice(name.length + 1));
};
/** 答えの「…=2:3:4」の数 */
const ratioOf = (ans: string): number[] => {
  const hit = maths(ans).find((x) => /=\d+(:\d+)+$/.test(x));
  assert.ok(hit, `答えに比が無い：${ans}`);
  return hit.slice(hit.lastIndexOf('=') + 1).split(':').map(Number);
};
const sameRatio = (a: number[], b: number[], m: string): void => {
  assert.equal(a.length, b.length, m);
  a.forEach((x, i) => near(x * b[0], b[i] * a[0], `${m}（${a} と ${b}）`));
  const g = a.reduce(function f(x: number, y: number): number {
    return y ? f(y, x % y) : x;
  });
  assert.equal(g, 1, `${m}：いちばん簡単な比でない ${a}`);
};

/* ---- 座標の道具 ---- */
const sub = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]];
const len = (a: P2, b: P2): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
const at = (a: P2, b: P2, k: number): P2 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const mid = (a: P2, b: P2): P2 => at(a, b, 0.5);
const wedge = (u: P2, v: P2): number => u[0] * v[1] - u[1] * v[0];
/** 直線 ab と cd の交点 */
const meet = (a: P2, b: P2, c: P2, d: P2): P2 => at(a, b, wedge(sub(c, a), sub(d, c)) / wedge(sub(b, a), sub(d, c)));
/** a を通り uv に平行な直線と、cd の交点 */
const para = (a: P2, u: P2, v: P2, c: P2, d: P2): P2 => meet(a, [a[0] + v[0] - u[0], a[1] + v[1] - u[1]], c, d);
const angle = (a: P2, o: P2, b: P2): number => {
  const [u, v] = [sub(a, o), sub(b, o)];
  return (Math.acos((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v))) * 180) / Math.PI;
};
/** 3辺 AB、BC、CA から三角形 */
const tri = (ab: number, bc: number, ca: number): [P2, P2, P2] => {
  const x = (ab * ab + bc * bc - ca * ca) / (2 * bc);
  return [[x, Math.sqrt(ab * ab - x * x)], [0, 0], [bc, 0]];
};
/** 欄の数。x、y は答えの数にする。空の欄は undefined */
function known(v: Vals, ans: string, names: string[]): Record<string, number | undefined> {
  return Object.fromEntries(
    names.map((n, i) => {
      const s = field(v, i);
      return [n, !s ? undefined : s === 'x' || s === 'y' ? got(ans, ans.includes(`$${s}=`) || ans.includes(`${s}=`) ? s : n) : num(s)];
    }),
  );
}
/** 1本の線の、上・下・全体から、上 ÷ 全体。2つしか分からないときは、たし算でおぎなう。3つとも分かれば、和が合うことも調べる */
function cut(u?: number, l?: number, w?: number): number | null {
  if (u !== undefined && l !== undefined && w !== undefined) near(u + l, w, '部分の和と全体');
  if (u !== undefined && l !== undefined) return u / (u + l);
  if (u !== undefined && w !== undefined) return u / w;
  if (l !== undefined && w !== undefined) return (w - l) / w;
  return null;
}

/* ---- 型ごとの確かめ ---- */
type Chk = (v: Vals, ans: string) => void;
/** 2本の線と平行な辺で、同じ割合になっているか。割合の分からない線は、もう片方の割合で図をかいて長さを合わせる */
const twoRows =
  (names: string[], base: 'w' | 'l' | ''): Chk =>
  (v, ans) => {
    const m = known(v, ans, names),
      a = names.map((n) => m[n]);
    const rs = [cut(a[0], a[1], a[2]), cut(a[3], a[4], a[5]), base === 'w' ? cut(a[6], undefined, a[7]) : base === 'l' ? cut(a[6], a[7]) : null].filter((x): x is number => x !== null);
    assert.ok(rs.length >= 2, `くらべる比が足りない：${ans}`);
    for (const r of rs) near(r, rs[0], `割合（${ans}）`);
  };
const CHK: Record<string, Chk> = {
  pyr: twoRows(['AD', 'DB', 'AB', 'AE', 'EC', 'AC', 'DE', 'BC'], 'w'),
  hour: twoRows(['OA', 'OD', 'AD', 'OB', 'OC', 'BC', 'AB', 'CD'], 'l'),
  ext: twoRows(['AD', 'AB', 'BD', 'AE', 'AC', 'CE', 'DE', 'BC'], 'l'),
  three: twoRows(['AB', 'BC', 'AC', 'DE', 'EF', 'DF'], ''),
  four(v, ans) {
    const m = known(v, ans, ['a', 'b', 'c', 'd', 'e', 'f']);
    near(m.a! / m.d!, m.b! / m.e!, 'four 1');
    near(m.a! / m.d!, m.c! / m.f!, 'four 2');
  },
  nest(v, ans) {
    const [ad, db] = [0, 1].map((i) => num(field(v, i)));
    const A: P2 = [0, 0],
      B: P2 = [ad + db, 0],
      C: P2 = [3, 7],
      D: P2 = [ad, 0];
    const E = para(D, B, C, A, C),
      F = para(E, D, C, A, B);
    near(got(ans), v.o[0] === 'af' ? len(A, F) : len(F, D), 'nest');
  },
  inv(v, ans) {
    const [ad, l, ae, r] = [0, 1, 2, 3].map((i) => num(field(v, i)));
    const ab = v.o[0] === 'db' ? ad + l : l,
      ac = v.o[1] === 'ec' ? ae + r : r;
    const u: P2 = [1, 0],
      w: P2 = [0.6, 0.8];
    const Pt = (d: P2, k: number): P2 => [d[0] * k, d[1] * k];
    const par = Math.abs(wedge(sub(Pt(w, ae), Pt(u, ad)), sub(Pt(w, ac), Pt(u, ab)))) < 1e-9;
    assert.equal(ans.includes('いえる'), par, `平行かどうか：${ans}`);
  },
  inv3(v, ans) {
    const [ad, db, be, ec, cf, fa] = [0, 1, 2, 3, 4, 5].map((i) => num(field(v, i)));
    const [A, B, C] = tri(ad + db, be + ec, cf + fa);
    const D = at(A, B, ad / (ad + db)),
      E = at(B, C, be / (be + ec)),
      F = at(C, A, cf / (cf + fa));
    const T: [string, P2, P2, P2, P2][] = [['DE//AC', D, E, A, C], ['EF//AB', E, F, A, B], ['FD//BC', F, D, B, C]];
    for (const [n, p, q, r, s] of T) assert.equal(ans.includes(n), Math.abs(wedge(sub(q, p), sub(s, r))) < 1e-9, `${n}：${ans}`);
  },
  trap(v, ans) {
    const m = known(v, ans, ['AD', 'BC', 'EF', 'AE', 'EB']);
    const A: P2 = [1, m.AE! + m.EB!],
      B: P2 = [0, 0],
      D: P2 = [1 + m.AD!, A[1]],
      C: P2 = [m.BC!, 0];
    const E = at(A, B, m.AE! / (m.AE! + m.EB!));
    near(len(E, para(E, B, C, D, C)), m.EF!, 'trap');
  },
  cross(v, ans) {
    const m = known(v, ans, ['AB', 'CD', 'EF']);
    const [A, B, C, D]: P2[] = [[0, m.AB!], [0, 0], [10, m.CD!], [10, 0]];
    near(meet(A, D, B, C)[1], m.EF!, 'cross');
  },
  mid(v, ans) {
    const m = known(v, ans, ['BC', 'MN', 'AC', 'AN']);
    if (m.BC !== undefined) {
      const [A, B, C]: P2[] = [[2, 9], [0, 0], [m.BC, 0]];
      near(len(mid(A, B), mid(A, C)), m.MN!, 'MN');
    }
    if (m.AC !== undefined) near(m.AC - m.AN!, m.AN!, 'AN');
  },
  midp(v, ans) {
    const [A, B, C] = tri(...([0, 1, 2].map((i) => num(field(v, i))) as [number, number, number]));
    const [D, E, F] = [mid(B, C), mid(C, A), mid(A, B)];
    near(num(maths(ans)[0]), len(D, E) + len(E, F) + len(F, D), 'midp');
  },
  midt(v, ans) {
    const m = known(v, ans, ['AD', 'BC', 'R']);
    const [A, B, C, D]: P2[] = [[2, 8], [0, 0], [m.BC!, 0], [2 + m.AD!, 8]];
    const [M, N] = [mid(A, B), mid(D, C)];
    near(v.o[0] === 'mn' ? len(M, N) : len(meet(M, N, B, D), meet(M, N, A, C)), m.R!, 'midt');
  },
  midq(v, ans) {
    const [ac, bd] = [0, 1].map((i) => num(field(v, i))),
      th = v.o[0] === 'yes' ? Math.PI / 2 : 1.1;
    const A: P2 = [-0.4 * ac, 0],
      C: P2 = [0.6 * ac, 0],
      B: P2 = [-0.5 * bd * Math.cos(th), -0.5 * bd * Math.sin(th)],
      D: P2 = [0.5 * bd * Math.cos(th), 0.5 * bd * Math.sin(th)];
    const Q = [mid(A, B), mid(B, C), mid(C, D), mid(D, A)];
    const s = Q.map((p, i) => len(p, Q[(i + 1) % 4]));
    near(got(`$${ans.split('は $')[1]}`.replace('$', '$p='), 'p'), s.reduce((a, b) => a + b), 'midq のまわり');
    const eq = Math.abs(s[0] - s[1]) < 1e-9,
      sq = Math.abs(angle(Q[0], Q[1], Q[2]) - 90) < 1e-9;
    assert.ok(ans.startsWith(`**${eq && sq ? '正方形' : eq ? 'ひし形' : sq ? '長方形' : '平行四辺形'}**`), ans);
  },
  third(v, ans) {
    const A: P2 = [1, 9],
      B: P2 = [0, 0],
      C: P2 = [8, 0];
    const [D, E, M] = [at(A, B, 1 / 3), at(A, B, 2 / 3), mid(B, C)],
      P = meet(A, M, C, D);
    const L: Record<string, number> = { em: len(E, M), cd: len(C, D), dp: len(D, P), cp: len(C, P) };
    near(got(ans), (num(field(v, 0)) * L[v.o[1]]) / L[v.o[0]], 'third');
  },
  mida(v, ans) {
    const [al, be] = [0, 1].map((i) => (num(field(v, i)) * Math.PI) / 180);
    const B: P2 = [0, 0],
      D: P2 = [3, 0],
      A: P2 = [3 - 2 * Math.cos(al), 2 * Math.sin(al)],
      C: P2 = [2 * Math.cos(be), -2 * Math.sin(be)];
    near(got(ans, '∠PMN'), angle(mid(B, D), mid(A, B), mid(C, D)), 'mida');
  },
  bis(v, ans) {
    const m = known(v, ans, ['AB', 'AC', 'BD', 'DC', 'BC']);
    /* 長さがそろったら図をかいて、2つの角が本当に等しいかをはかる。BC が分からないときは、割合だけを使う */
    const k = cut(m.BD, m.DC, m.BC)!;
    const bc = m.BC ?? (m.BD !== undefined && m.DC !== undefined ? m.BD + m.DC : 0);
    assert.ok(bc > 0, ans);
    const [A, B, C] = tri(m.AB!, bc, m.AC!);
    near(angle(B, A, at(B, C, k)), angle(C, A, at(B, C, k)), 'bis の角');
  },
  inc(v, ans) {
    const [ab, bc, ca] = [0, 1, 2].map((i) => num(field(v, i)));
    const [A, B, C] = tri(ab, bc, ca);
    const D = at(B, C, got(ans, 'BD') / bc);
    near(angle(B, A, D), angle(C, A, D), 'inc の角 A');
    const [p, q] = ratioOf(ans),
      I = at(A, D, p / (p + q));
    near(angle(A, B, I), angle(C, B, I), 'inc の角 B');
  },
  link(v, ans) {
    const [a, b, c, d] = [0, 1, 2, 3].map((i) => num(field(v, i)));
    sameRatio(ratioOf(ans), [a / b, 1, d / c], 'link');
  },
  line(v, ans) {
    const [a, b, c, d] = [0, 1, 2, 3].map((i) => num(field(v, i)));
    const [p, q] = [a / (a + b), c / (c + d)];
    sameRatio(ratioOf(ans), [p, q - p, 1 - q], 'line');
  },
  para1(v, ans) {
    const [a, c] = [0, 1].map((i) => num(field(v, i)));
    const [A, B, C, D]: P2[] = [[2, 5], [0, 0], [7, 0], [9, 5]];
    const P = meet(A, at(B, C, a / (a + c)), B, D),
      O = meet(A, C, B, D);
    sameRatio(ratioOf(ans), v.o[0] === 'pd' ? [len(B, P), len(P, D)] : [len(B, P), len(P, O), len(O, D)], 'para1');
  },
  para(v, ans) {
    const [a, c, e, f] = [0, 1, 2, 3].map((i) => num(field(v, i)));
    const [A, B, C, D]: P2[] = [[2, 5], [0, 0], [7, 0], [9, 5]];
    const P = meet(A, at(B, C, a / (a + c)), B, D),
      Q = meet(A, at(C, D, e / (e + f)), B, D);
    sameRatio(ratioOf(ans), [len(B, P), len(P, Q), len(Q, D)], 'para');
  },
  aux(v, ans) {
    const [a, b, c, d] = [0, 1, 2, 3].map((i) => num(field(v, i)));
    const [A, B, C]: P2[] = [[2, 8], [0, 0], [9, 0]];
    const D = at(A, B, a / (a + b)),
      E = at(B, C, c / (c + d)),
      F = meet(A, E, C, D);
    sameRatio(ratioOf(ans), v.o[0] === 'af' ? [len(A, F), len(F, E)] : [len(C, F), len(F, D)], 'aux');
  },
};
/** 作図・証明は、下で別に調べる */
const OTHER = ['div', 'divn', 'pf'];

for (const lv of [1, 2, 3, 4])
  test(`レベル${lv}の答えを、座標の図ではかって確かめる`, () => {
    const seen = new Set<string>();
    for (const { v, sol, code } of problems(theme, lv, 200, 'calc')) {
      seen.add(v.k);
      if (OTHER.includes(v.k)) continue;
      try {
        CHK[v.k](v, sol.answer);
      } catch (e) {
        throw new Error(`?q=${code} ${sol.answer}\n${(e as Error).message}`);
      }
    }
    assert.ok(seen.size >= 6, `型が少ない：${[...seen]}`);
  });
test('入力の例の答えも、座標の図ではかって確かめる', () => {
  for (const k of theme.kinds) {
    assert.ok(CHK[k.k] || OTHER.includes(k.k), `${k.k} の確かめが無い`);
    for (const v of k.ex) CHK[k.k]?.(v, theme.solve(theme.read(v)).answer);
  }
});

/* ---- 作図 ---- */
type Sol = ReturnType<typeof theme.solve>;
const lastFig = (s: Sol): Scene => {
  const f = s.S.map((x) => (x as { fig?: Scene }).fig).filter((x): x is Scene => !!x);
  return f[f.length - 1];
};
test('作図でできた点が、線分を本当にその比に分けている', () => {
  const spot = (s: Scene): number[] => {
    const AB = s.els.find((e) => e.id === 'AB') as unknown as { a: P2; b: P2; p?: P2[] };
    const [a, b] = AB.p ?? [AB.a, AB.b];
    return s.els.filter((e) => /^d\d+$/.test(e.id)).map((e) => len(a, (e as unknown as { p: P2 }).p) / len(a, b));
  };
  for (const [m, n] of [[3, 2], [1, 3], [2, 5], [4, 1]]) near(spot(lastFig(solveOf(theme, 'div', [m, n])))[0], m / (m + n), `${m}:${n}`);
  for (const n of [3, 4, 5]) spot(lastFig(solveOf(theme, 'divn', [n]))).sort().forEach((k, i) => near(k, (i + 1) / n, `${n}等分`));
});

/* ---- 特別な場合 ---- */
test('x と y の両方を求める・全体から出す・小数や分数になる', () => {
  const S = (k: string, f: (string | number)[], o: string[] = []): string => solveOf(theme, k, f, o).answer;
  assert.equal(S('pyr', [6, '', 10, 'x', '', 15, 9, 'y']), '$x=9$、$y=15$');
  assert.equal(S('pyr', [3, 4, '', 'x', 5, '', '', '']), '$x=3.75$');
  assert.equal(S('pyr', [3, 4, '', 5, 'x', '', '', '']), '$x=[20/3]$');
  assert.equal(S('trap', [12, 6, 'x', 3, 6], ['par']), "$EF=10'cm'$"); /* 下の辺のほうが短い台形 */
  assert.equal(S('trap', ['x', 12, 10, 2, 1], ['dia']), "$AD=6'cm'$"); /* 上の辺を求める。(6×1+12×2)÷3=10 */
  assert.equal(S('trap', ['x', 6, 9, 4, 2], ['par']), "$AD=15'cm'$"); /* 下の辺のほうが短い。(15×2+6×4)÷6=9 */
  assert.equal(S('midt', [7, 4, 'x'], ['mn']), '$x=5.5$');
  assert.equal(S('link', [2, 3, 3, 7]), '$a:b:c=2:3:7$'); /* はじめからそろっている */
  assert.equal(S('line', [1, 4, 2, 3]), '$AP:PQ:QB=1:1:3$'); /* 合計がはじめから同じ */
  assert.equal(S('para', [1, 1, 1, 1]), '$BP:PQ:QD=1:1:1$');
  assert.equal(S('para1', [1, 1], ['po']), '$BP:PO:OD=2:1:3$');
  assert.match(S('inv3', [6, 4, 5, 6, 7, 5]), /平行なものは無い/);
  assert.match(S('midq', [12, 12], ['yes']), /正方形/);
});
test('できない図・足りない長さ・読めない数は、わけを言って断る', () => {
  throwsUser(theme, 'pyr', ['6', '3', '', '8', '', '', '', ''], [], 'x を入れて');
  throwsUser(theme, 'pyr', ['6', '3', '10', '8', 'x', '', '', ''], [], '合いません');
  throwsUser(theme, 'pyr', ['6', '3', '', '8', 'x', '', '5', '20'], [], 'DE と BC が平行になりません');
  throwsUser(theme, 'pyr', ['6', '3', 'x', '', '', '', '', '']);
  throwsUser(theme, 'pyr', ['0', '3', '', '8', 'x', '', '', '']);
  throwsUser(theme, 'pyr', ['-6', '3', '', '8', 'x', '', '', '']);
  throwsUser(theme, 'hour', ['1', '2', '', '1', '', '', '9', 'x'], [], '三角形ができません');
  throwsUser(theme, 'three', ['6', '9', '', '', 'x', ''], ['sep']);
  throwsUser(theme, 'four', ['3', 'x', '6', '4', 'y', '8'], [], '求められません');
  throwsUser(theme, 'trap', ['5', '5', 'x', '1', '2'], ['par'], '平行四辺形');
  throwsUser(theme, 'trap', ['x', '12', '5', '2', '1'], ['dia'], 'AD が 0 以下');
  throwsUser(theme, 'trap', ['x', '6', '6', '2', '1'], ['dia'], '平行四辺形');
  throwsUser(theme, 'para1', ['13', '2'], ['pd'], 'BE は');
  throwsUser(theme, 'mida', ['40', '80'], [], '入れかえても');
  throwsUser(theme, 'cross', ['6', 'x', '6'], [], '短く');
  throwsUser(theme, 'midt', ['10', '6', 'x'], ['pq'], 'BC が AD より長い');
  throwsUser(theme, 'midp', ['3', '4', '9'], [], '三角形ができません');
  throwsUser(theme, 'mida', ['40', '40'], [], '一直線');
  throwsUser(theme, 'bis', ['3', '4', 'x', '', '9'], [], '三角形ができません');
  throwsUser(theme, 'inc', ['3', '4', '8'], [], '三角形ができません');
  throwsUser(theme, 'line', ['3', '1', '1', '2'], [], 'P が Q より');
  throwsUser(theme, 'link', ['0', '3', '5', '2']);
  throwsUser(theme, 'link', ['2.5', '3', '5', '2']);
  throwsUser(theme, 'third', ['6'], ['em', 'em'], '同じ');
});

/* ---- 図の見た目 ---- */
test('図の中の長さの大小が、書いてある数の大小と合っている（ピラミッド形・二等分線）', () => {
  const seg = (s: Scene, id: string): number => {
    const e = s.els.find((x) => x.id === id) as unknown as { a: P2; b: P2; p?: P2[] };
    const [a, b] = e.p ?? [e.a, e.b];
    return len(a, b);
  };
  const f = (k: string, x: (string | number)[]): Scene => (solveOf(theme, k, x).S[0] as { fig?: Scene }).fig!;
  const p = f('pyr', [6, 3, '', 8, 'x', '', '', '']);
  near(seg(p, 'sDE') / seg(p, 'sBC'), 6 / 9, 'DE と BC');
  const q = f('bis', [9, 6, 'x', '', 10]);
  near(seg(q, 'sAB') / seg(q, 'sAC'), 1.5, 'AB と AC');
});
test('証明の答案に、補助線・根拠・番号のある行が入っている', () => {
  for (const w of ['tri', 'mid', 'para', 'rhom', 'rect', 'iso', 'bis']) {
    const s = solveOf(theme, 'pf', [], [w]);
    const t = JSON.stringify(s.S[s.S.length - 1]);
    assert.ok(t.includes('①') || w === 'mid', w);
    assert.ok(/だから|ので/.test(t), w);
  }
});

/* ---- 問いの「まちがい」が、本当にまちがいか ---- */
/** 2本の線と平行な辺の、分かる長さをぜんぶ出す（教材の closure は使わない） */
const ROWS: Record<string, [string, string, string][]> = {
  pyr: [['AD', 'DB', 'AB'], ['AE', 'EC', 'AC'], ['DE', '', 'BC']],
  hour: [['OA', 'OD', 'AD'], ['OB', 'OC', 'BC'], ['AB', 'CD', '']],
  ext: [['AD', 'AB', 'BD'], ['AE', 'AC', 'CE'], ['DE', 'BC', '']],
  three: [['AB', 'BC', 'AC'], ['DE', 'EF', 'DF']],
  bis: [['AB', 'AC', ''], ['BD', 'DC', 'BC']],
};
function lengths(v: Vals, ans: string): Map<string, number> {
  const rows = ROWS[v.k],
    names = theme.kinds.find((k) => k.k === v.k)!.f.map((f) => f.name);
  const m = known(v, ans, names);
  const r = rows.map(([u, l, w]) => cut(m[u], m[l], m[w])).find((x) => x !== null)!;
  const out = new Map<string, number>();
  for (const row of rows) {
    const k = [r, 1 - r, 1],
      i = row.findIndex((n) => n && m[n] !== undefined);
    if (i >= 0) row.forEach((n, j) => n && out.set(n, (m[n] ?? (m[row[i]]! / k[i]) * k[j])));
  }
  return out;
}
const EQ_RE = /^\$([A-Z]{2}):([A-Z]{2})=([A-Z]{2}):([A-Z]{2})\$$/;
const plain = (s: string): string => s.replace(/#[a-z]\{([^{}]*)\}/g, '$1');
/** 問いを1つずつ見て、値を入れると成り立ってしまう「まちがい」と、AB:AB のような形をさがす */
function falseNg(v: Vals): string[] {
  const s = theme.solve(theme.read(v)),
    L = ROWS[v.k] ? lengths(v, s.answer) : null,
    bad: string[] = [];
  for (const g of s.G)
    for (const q of g.quiz ?? [])
      for (const { a } of q.ng) {
        const t = plain(a);
        if (/\b([A-Z]{2}):\1\b/.test(t)) bad.push(`同じ線分どうしの比：${t}`);
        const e = EQ_RE.exec(t);
        const x = e && L ? e.slice(1).map((n) => L.get(n)) : [];
        if (x.length && x.every((y) => y !== undefined) && Math.abs(x[0]! * x[3]! - x[1]! * x[2]!) < 1e-9) bad.push(`成り立つ式：${t}`);
      }
  return bad;
}
test('比の式をえらぶ問いの「まちがい」に、成り立つ式や、AB:AB のような形が無い', () => {
  for (const lv of [1, 2, 3, 4]) for (const { v, code } of problems(theme, lv, 100, 'ng')) assert.deepEqual(falseNg(v), [], code);
  /* 2つの部分が同じ長さのとき（順を入れかえても成り立つ）と、全体との比を使うとき */
  const V2 = (k: string, f: (string | number)[], o: string[] = []): Vals => vals(k, f, o);
  for (const v of [
    V2('pyr', [4, 4, '', 5, 'x', '', '', '']), V2('pyr', ['', 3, 9, '', 'x', 12, '', '']), V2('pyr', ['', 'x', 9, '', 4, 12, '', '']), V2('pyr', [4, 4, '', '', '', '', 5, 'x']),
    V2('hour', [6, 6, '', 5, 'x', '', '', '']), V2('ext', [6, 6, '', 5, 'x', '', '', '']),
    V2('three', [5, 5, '', 4, 'x', ''], ['sep']), V2('three', ['', 6, 15, '', 'x', 20], ['sep']), V2('three', ['', 'x', 15, '', 8, 20], ['x']),
    V2('bis', [7, 7, 3, 'x', '']), V2('bis', [7, 7, 'x', '', 10]), V2('bis', [8, 6, 'x', '', 6]),
  ])
    assert.deepEqual(falseNg(v), [], JSON.stringify(v));
});
test('3等分点と中点：どの組でも答えが合い、いらない手で遠回りをしない', () => {
  const U: Record<string, number> = { dp: 1, em: 2, cp: 3, cd: 4 };
  for (const a of Object.keys(U))
    for (const b of Object.keys(U)) {
      if (a === b) continue;
      const v = vals('third', [6], [a, b]),
        s = theme.solve(theme.read(v));
      CHK.third(v, s.answer);
      const cp = a === 'cp' || b === 'cp';
      assert.equal(JSON.stringify(s.S).includes('比でまとめる'), cp, `${a}→${b}`);
      if (!cp && !(a === 'dp' || b === 'dp')) assert.ok(s.S.length <= 3, `${a}→${b} は、定理1回で終わる`);
    }
});
/** 問いの答えとまちがいを、ぜんぶ1つの文字列に */
const allText = (s: Sol): string => plain(JSON.stringify([s.S, s.G, s.check]));
test('同じ比を2回書かない・問題に無い図の点を使わない', () => {
  for (const [k, f] of [['link', [2, 3, 3, 7]], ['line', [2, 3, 5, 2]], ['line', [1, 4, 2, 3]], ['para', [2, 1, 1, 1]], ['para', [1, 1, 1, 1]]] as [string, number[]][]) {
    const c = theme.solve(theme.read(vals(k, f))).check ?? '';
    assert.doesNotMatch(c, /=(\d+:\d+)(=\1(?!\d)|\$ は \$\1\$)/, `${k} ${f}`);
  }
  /* nest には、もう点 F がある。わけの図で、別の場所の点を F とよばない */
  const nest = theme.solve(theme.read(theme.kinds.find((x) => x.k === 'nest')!.ex[0]));
  assert.doesNotMatch(allText(nest), /△DBF/);
  assert.match(allText(nest), /△DBG/);
  /* inv3 の、はじめのわけは、DE と AC の話 */
  const i3 = theme.solve(theme.read(vals('inv3', [6, 4, 6, 9, 8, 12])));
  assert.match(allText(i3), /DE:AC\$ が同じなら/);
});
test('補助線の問題：○と□の印が、はじめから終わりまで同じ比を指している', () => {
  /** 図の中で、□（poly）の印がついた線分 */
  const sq = (s: Scene): string[] => s.els.filter((e) => /^Q[A-Z]{2}q$/.test(e.id)).map((e) => e.id.slice(1, 3));
  for (const [o, first, brought] of [['af', ['BE', 'CE'], ['BG', 'DG']], ['cf', ['AD', 'BD'], ['BG', 'EG']]] as const) {
    const s = solveOf(theme, 'aux', [2, 3, 2, 1], [o]);
    const figs = s.S.map((x) => (x as { fig?: Scene }).fig).filter((x): x is Scene => !!x);
    assert.deepEqual(sq(figs[0]).sort(), [...first], o);
    assert.ok(figs.some((f) => brought.every((n) => sq(f).includes(n))), `${o}：補助線で渡した比が□でない`);
    for (const f of figs) for (const n of sq(f)) assert.ok([...first, ...brought].includes(n as never), `${o}：${n} が□になっている`);
  }
});
