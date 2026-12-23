/* 座標と図形：答えを、別の計算（ふつうの小数で、靴ひもの公式・多角形の切り分け・細かい刻みでの探索）で確かめる。
 * 単元の中の計算（Rat・cross など）は使わない。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { UserError } from '../../src/core/step.ts';
import { encodeVals } from '../../src/kit/codec.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { sameValue } from '../../src/kit/value.ts';
import { theme } from '../../src/steps/coordarea/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

type P = [number, number];
/** 直線 ax＋by＝c */
type L = [number, number, number];

const js = (s: string, x = 0, y = 0): number => {
  const t = s
    .replace(/["\s]/g, '')
    .replace(/−/g, '-')
    .replace(/\[([^[\]/]+)\/([^[\]/]+)\]/g, '(($1)/($2))')
    .replace(/×/g, '*')
    .replace(/([0-9)])(?=[xy(])/g, '$1*');
  return Number(new Function('x', 'y', `return ${t}`)(x, y));
};
const lineOf = (s: string): L => {
  const [l, r] = s.replace(/["\s]/g, '').split('='),
    f = (x: number, y: number): number => js(l, x, y) - js(r, x, y),
    c = f(0, 0);
  return [f(1, 0) - c, f(0, 1) - c, -c];
};
const meet = ([a, b, c]: L, [d, e, f]: L): P => {
  const D = a * e - b * d;
  return [(c * e - b * f) / D, (a * f - c * d) / D];
};
const X: L = [0, 1, 0],
  Y: L = [1, 0, 0];
const thru = (p: P, q: P): L => [q[1] - p[1], p[0] - q[0], (q[1] - p[1]) * p[0] + (p[0] - q[0]) * p[1]];
const at = ([a, b, c]: L, p: P): number => a * p[0] + b * p[1] - c;
const shoe = (ps: readonly P[]): number => Math.abs(ps.reduce((s, p, i) => s + p[0] * ps[(i + 1) % ps.length][1] - ps[(i + 1) % ps.length][0] * p[1], 0)) / 2;
/** 多角形の、直線の一方のがわだけの面積 */
const part = (ps: readonly P[], l: L): number => {
  const out: P[] = [];
  ps.forEach((p, i) => {
    const q = ps[(i + 1) % ps.length],
      [u, v] = [at(l, p), at(l, q)];
    if (u >= 0) out.push(p);
    if (u * v < 0) out.push([p[0] + ((q[0] - p[0]) * u) / (u - v), p[1] + ((q[1] - p[1]) * u) / (u - v)]);
  });
  return out.length > 2 ? shoe(out) : 0;
};
const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
const pts = (s: string): P[] => mathIn(s).map((m) => {
  const [x, y] = m.replace(/["\s]/g, '').replace(/^[A-Z]*\(/, '').replace(/\)$/, '').split(',');
  return [js(x), js(y)];
});
const dist = (p: P, q: P): number => Math.hypot(p[0] - q[0], p[1] - q[1]);

/** 答えが正しければ true */
function good(v: Vals, answer: string): boolean {
  const f = v.f.map((n) => nodesStr(n)),
    o = v.o ?? [],
    p = (i: number): P => [js(f[i]), js(f[i + 1])],
    ps = (n: number): P[] => Array.from({ length: n }, (_, i) => p(i * 2)),
    num = (): number => js(mathIn(answer)[0]);
  switch (v.k) {
    case 'tri':
      return near(num(), shoe(ps(3)));
    case 'quad': {
      const q = ps(4);
      if (o[0] === 'area') return near(num(), shoe(q));
      const l = lineOf(mathIn(answer)[0]);
      return near(at(l, q[0]), 0) && near(part(q, l), shoe(q) / 2);
    }
    case 'ln': {
      const [l, m] = f.map(lineOf),
        a = o[0] === 'x' ? X : Y;
      return near(num(), shoe([meet(l, m), meet(l, a), meet(m, a)]));
    }
    case 'ln3': {
      const [l, m, n] = f.map(lineOf);
      return near(num(), shoe([meet(l, m), meet(m, n), meet(n, l)]));
    }
    case 'ln4': {
      /* 4本の直線（2直線と両軸）が作る四角形を、4つの交点の組から直接さがす */
      const [l, m] = f.map(lineOf),
        got = num(),
        O: P = [0, 0];
      const quads: P[][] = [
        [O, meet(l, Y), meet(l, m), meet(m, X)],
        [O, meet(m, Y), meet(l, m), meet(l, X)],
        [meet(l, X), meet(l, Y), meet(m, Y), meet(m, X)],
      ];
      return quads.some((q) => q.every((z) => z.every(Number.isFinite)) && near(shoe(q), got));
    }
    case 'half': {
      const q = ps(3),
        l = lineOf(mathIn(answer)[0]);
      return near(at(l, q['abc'.indexOf(o[0])]), 0) && near(part(q, l), shoe(q) / 2);
    }
    case 'halfp': {
      const q = ps(3),
        l = o[0] === 'line' ? lineOf(mathIn(answer)[0]) : thru(p(6), pts(answer)[0]);
      if (o[0] === 'pt' && ![0, 1, 2].some((i) => near(dist(q[i], pts(answer)[0]) + dist(pts(answer)[0], q[(i + 1) % 3]), dist(q[i], q[(i + 1) % 3])))) return false;
      return near(at(l, p(6)), 0) && near(part(q, l), shoe(q) / 2);
    }
    case 'pgh': {
      const l = lineOf(mathIn(answer)[0]);
      return near(at(l, p(8)), 0) && near(part(ps(4), l), shoe(ps(4)) / 2);
    }
    case 'eqa':
    case 'eql': {
      const [A, B, C] = ps(3),
        g = v.k === 'eql' ? lineOf(f[6]) : o[0] === 'x' ? X : Y,
        all = o[o.length - 1] === 'all',
        got = pts(answer),
        ab = thru(A, B);
      if (!got.every((q) => near(at(g, q), 0) && near(shoe([A, B, q]), shoe([A, B, C])))) return false;
      if (!all) return got.length === 1 && at(ab, got[0]) * at(ab, C) > 0;
      const own = near(at(g, C), 0);
      return own ? got.length === 1 && at(ab, got[0]) * at(ab, C) < 0 : got.length === 2 && at(ab, got[0]) * at(ab, got[1]) < 0;
    }
    case 'arp': {
      const got = pts(answer),
        l = lineOf(f[4]);
      return got.length === 2 && dist(got[0], got[1]) > 1e-6 && got.every((q) => near(at(l, q), 0) && near(shoe([p(0), p(2), q]), js(f[5])));
    }
    case 'sq': {
      const [l, m] = f.map(lineOf),
        [q] = pts(answer),
        s = meet(m, [0, 1, q[1]]),
        [tate, yoko] = [Math.abs(q[1]), Math.abs(q[0] - s[0])],
        k = { sq: 1, yoko: 2, tate: 0.5 }[o[0]]!;
      const T = [meet(l, m), meet(l, X), meet(m, X)] as P[],
        inn = near(shoe([q, T[1], T[2]]) + shoe([T[0], q, T[2]]) + shoe([T[0], T[1], q]), shoe(T));
      return near(at(l, q), 0) && near(yoko, k * tate) && tate > 0 && inn;
    }
    case 'vs': {
      const [l, m] = f.slice(0, 2).map(lineOf),
        [q] = pts(answer),
        r = meet(m, [1, 0, q[0]]),
        c = meet(l, m);
      return near(at(l, q), 0) && near(Math.abs(r[1] - q[1]), js(f[2])) && (o[0] === 'r' ? q[0] > c[0] : q[0] < c[0]);
    }
    case 'par': {
      const [A, B, C] = ps(3),
        got = pts(answer),
        same = (u: P, w: P): boolean => near(u[0], w[0]) && near(u[1], w[1]);
      const want: P[] = [
        [A[0] + C[0] - B[0], A[1] + C[1] - B[1]],
        [A[0] + B[0] - C[0], A[1] + B[1] - C[1]],
        [B[0] + C[0] - A[0], B[1] + C[1] - A[1]],
      ];
      return o[0] === 'abcd' ? got.length === 1 && same(got[0], want[0]) : got.length === 3 && want.every((w) => got.some((g) => same(g, w)));
    }
    case 'min': {
      const [A, B] = ps(2),
        [q] = pts(answer),
        i = o[0] === 'x' ? 0 : 1,
        len = (t: number): number => {
          const z: P = i === 0 ? [t, 0] : [0, t];
          return dist(A, z) + dist(z, B);
        };
      if (!near(q[1 - i], 0)) return false;
      /* まわりのどこへ動かしても、短くならない */
      for (let d = -12; d <= 12; d += 0.05) if (len(q[i] + d) < len(q[i]) - 1e-9) return false;
      return true;
    }
    default: {
      /* 範囲：a（b）を細かく動かして、交わるかどうかを直接見る */
      const c = js(f[0]),
        [A, B] = [p(1), p(3)];
      const side = (t: number, z: P): number => (v.k === 'rnga' ? z[1] - t * z[0] - c : z[1] - c * z[0] - t);
      const m = mathIn(answer)[0],
        w = v.k === 'rnga' ? 'a' : 'b';
      const inn = (t: number): boolean =>
        m.split('、').some((q) => {
          const e = q.replace(/"/g, '').split(/([≦≧<>])/);
          for (let i = 0; i + 2 < e.length; i += 2) {
            const [l, r] = [e[i], e[i + 2]].map((z) => (z.trim() === w ? t : js(z)));
            if (!(e[i + 1] === '≦' ? l <= r + 1e-9 : e[i + 1] === '≧' ? l >= r - 1e-9 : false)) return false;
          }
          return true;
        });
      const lim = v.k === 'rnga' ? 45 : 60;
      for (let t = -lim; t <= lim; t += 0.0625) {
        const hit = side(t, A) * side(t, B);
        if (Math.abs(hit) > 1e-9 && hit < 0 !== inn(t)) return false;
        if (Math.abs(hit) <= 1e-9 && !inn(t)) return false;
      }
      return true;
    }
  }
}

test('coordarea：どのレベルの答えも、別の計算と合う', () => {
  const seen = new Set<string>();
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol, code } of problems(theme, lv, 200)) {
      seen.add(v.k);
      assert.ok(good(v, sol.answer), `?q=${code}：答え ${sol.answer}`);
    }
  assert.deepEqual(theme.kinds.map((k) => k.k).filter((k) => !seen.has(k)), [], '1度も出題されない型がある');
});

test('coordarea：入力の例の答えも、別の計算と合う', () => {
  for (const k of theme.kinds) for (const v of k.ex) assert.ok(good(v, solveOfVals(v)), `${k.k} ${encodeVals(v)}`);
});
const solveOfVals = (v: Vals): string => theme.solve(theme.read(v)).answer;

/** 出題しないような、てきとうな数を入れる */
function wild(rnd: () => number): Vals {
  const r = (a: number, b: number): number => a + Math.floor(rnd() * (b - a + 1)),
    n = (): string => (rnd() < 0.12 ? `${rnd() < 0.5 ? '-' : ''}[${r(1, 9)}/${r(2, 4)}]`.replace(/\[(\d)\/\1\]/, '1') : String(r(-7, 7))),
    ln = (): string => {
      const a = r(-4, 4),
        b = r(-7, 7),
        t = rnd();
      return t < 0.1 ? `x=${r(-5, 5)}` : t < 0.25 ? `${r(1, 3)}x+${r(1, 3)}y=${r(-9, 9)}` : `y=${a ? `${a === 1 ? '' : a === -1 ? '-' : a}x` : ''}${b > 0 && a ? '+' : ''}${b || !a ? b : ''}`;
    };
  const k = theme.kinds[r(0, theme.kinds.length - 1)],
    f = (k.f ?? []).map((q, i) => (k.k === 'halfp' || k.k === 'pgh' ? n() : /直線/.test(q.name) && !/切片|傾き/.test(q.name) ? ln() : /面積|長さ/.test(q.name) ? String(r(1, 20)) : n() || String(i)));
  if (k.k === 'arp' && rnd() < 0.4) f[4] = rnd() < 0.5 ? 'x=0' : 'y=0';
  else if (k.k === 'arp' && rnd() < 0.9) f[3] = f[1];
  if (k.k === 'pgh' && f.slice(0, 4).every((z) => /^-?\d+$/.test(z))) {
    [4, 5].forEach((i) => (f[i] = String(Number(f[i - 2]) + r(1, 6))));
    if (f.slice(0, 6).every((s) => Number.isFinite(Number(s)))) [6, 7].forEach((i) => (f[i] = String(Number(f[i - 6]) + Number(f[i - 2]) - Number(f[i - 4]))));
  }
  if (k.k === 'halfp') {
    const [a, b, c, d] = f.slice(0, 4).map((z) => js(z)),
      t = r(1, 5);
    if (f.slice(0, 4).every((s) => /^-?\d+$/.test(s)))
      [a + ((c - a) * t) / 6, b + ((d - b) * t) / 6].forEach((z, i) => {
        const m = Math.round(z * 6);
        f[6 + i] = m % 6 ? `${m < 0 ? '-' : ''}[${Math.abs(m)}/6]` : String(m / 6);
      });
  }
  return vals(k.k, f, (k.o ?? []).map((q) => q.items[r(0, q.items.length - 1)].v));
}
test('coordarea：てきとうな数を入れても、正しく解けるか、文で断る', () => {
  let s = 20261223,
    solved = 0;
  const rnd = (): number => ((s = (s * 1103515245 + 12345) & 0x7fffffff) >>> 8) / 0x800000;
  for (let i = 0; i < 400; i++) {
    const v = wild(rnd);
    let a: string;
    try {
      a = solveOfVals(v);
    } catch (e) {
      assert.ok(e instanceof UserError, `${encodeVals(v)}：${(e as Error).stack}`);
      continue;
    }
    solved++;
    assert.ok(good(v, a), `?q=${encodeVals(v)}：答え ${a}`);
  }
  assert.ok(solved > 200, `解けたのは ${solved} 問だけ`);
});

test('coordarea：1つの問いの中に、同じ値の選択肢が無い', () => {
  for (const lv of [1, 2, 3, 4])
    for (const { sol, code } of problems(theme, lv, 20, 'quiz'))
      for (const g of sol.G)
        for (const q of g.quiz ?? []) {
          const c = [q.ok, ...q.ng.map((x) => x.a)];
          c.forEach((x, i) => c.slice(i + 1).forEach((y) => assert.ok(!sameValue(x, y), `?q=${code}「${q.q}」${x} と ${y}`)));
        }
});

test('coordarea：特別な場合', () => {
  const eqTo = (k: string, f: (string | number)[], o: string[], a: string): void => assert.equal(solveOf(theme, k, f, o).answer.replace(/["\s]/g, ''), a, `${k} ${f.join()}`);
  /* 高さの足が底辺の外・x 軸より下 */
  eqTo('tri', [7, -3, 0, 0, 4, 0], ['auto'], '$6$');
  /* 求め方を変えても、同じ答え */
  for (const o of ['auto', 'box', 'cut']) eqTo('tri', [1, 1, 6, 3, 3, 6], [o], '$[21/2]$');
  /* たての直線 */
  eqTo('ln', ['y=2x', 'x=3'], ['x'], '$9$');
  /* C が、はじめから軸の上にある：反対がわだけ */
  eqTo('eqa', [1, 4, 3, 2, 8, 0], ['x', 'all'], '$P(2,0)$');
  /* P がちょうど中点なら、頂点を通る */
  eqTo('halfp', [2, 6, 0, 0, 8, 0, 4, 0], ['pt'], '$Q(2,6)$');
  /* x 軸の下にできる正方形 */
  eqTo('sq', ['y=-2x', 'y=x-15'], ['sq'], '$P(3,-6)$');
  /* 反対がわにある2点の最短 */
  eqTo('min', [1, 3, 5, -1], ['x'], '$P(4,0)$');
  /* はしの点が y 軸の上にある範囲 */
  eqTo('rnga', [1, 0, 4, 3, 7], [], '$a≧2$');
  eqTo('rnga', [-1, -2, 3, 3, 5], [], '$a≦-2、2≦a$');
});

/** 1問ぶんの、すべての問いと答え・すべての文 */
const quizOf = (k: string, f: (string | number)[], o: string[] = []): { q: string; ok: string; ng: string[] }[] => solveOf(theme, k, f, o).G.flatMap((g) => (g.quiz ?? []).map((q) => ({ q: q.q ?? '', ok: q.ok, ng: q.ng.map((x) => x.a) })));
const ngOf = (k: string, f: (string | number)[], o: string[], q: RegExp): string => {
  const z = quizOf(k, f, o).filter((x) => q.test(x.q));
  assert.ok(z.length, `${k} ${f.join()}：問い ${q} が無い`);
  return z.flatMap((x) => x.ng).join('｜');
};
test('coordarea：特別な数で正しくなる文を、まちがいの選択肢に出さない', () => {
  /* 同じ高さの2点：最短のとき AP＝PB。同じたての線の上：AP は軸に垂直。交点が原点：P は原点 */
  assert.doesNotMatch(ngOf('min', [1, 3, 5, 3], ['x'], /いちばん短く/), /AP=PB/);
  assert.doesNotMatch(ngOf('min', [1, 3, 5, 3], ['x'], /どうする/), /まん中あたり/);
  assert.doesNotMatch(ngOf('min', [2, 1, 2, 5], ['x'], /いちばん短く/), /垂直/);
  assert.doesNotMatch(ngOf('min', [2, 1, 2, 5], ['x'], /どうする/), /垂直/);
  assert.doesNotMatch(ngOf('min', [-3, 2, 3, 2], ['x'], /いちばん短く/), /原点|AP=PB/);
  assert.match(ngOf('min', [1, 2, 7, 4], ['x'], /いちばん短く/), /AP=PB.*原点.*垂直/);
  /* 二等辺三角形：角の2等分線・垂直な線も、中点を通る */
  assert.doesNotMatch(ngOf('half', [0, 4, -3, 0, 3, 0], ['a'], /./), /2等分する直線|垂直な直線/);
  assert.match(ngOf('half', [1, 6, -2, 0, 6, 2], ['a'], /./), /2等分する直線/);
  /* 左右の辺の傾きの符号だけがちがうとき、角の2等分線は、たての線になる */
  assert.doesNotMatch(ngOf('tri', [0, 5, -2, 1, 3, -1], ['cut'], /どこで分ける/), /2等分/);
});
test('coordarea：行が無いまとまり・答えが先に見える文が無い', () => {
  /* PQ＝t のとき、方程式は、もう解けた形になっている */
  for (const f of [['y=x', 'y=0', 5], ['y=2x+1', 'y=x+1', 3]]) {
    const s = solveOf(theme, 'vs', f, ['r']);
    s.G.forEach((g, i) => assert.ok(s.S.some((x) => x.g === i), `vs ${f.join()}：${g.label} に行が無い`));
  }
  assert.doesNotMatch(JSON.stringify(solveOf(theme, 'par', [1, 5, -1, 1, 4, 2], ['abcd']).S[0]), /向かい合う辺になる/);
  /* 三角形の中に入らない正方形を「三角形の中に」と言わない */
  const say = (f: string[]): string => theme.ask!(theme.read(vals('sq', f, ['sq']))).text ?? '';
  assert.match(say(['y=2x', 'y=-x+15']), /三角形の中に/);
  assert.doesNotMatch(say(['y=2x', 'y=x+3']), /三角形の中に/);
  /* 0 の動きに、符号をつけない */
  assert.doesNotMatch(JSON.stringify(solveOf(theme, 'par', [0, 0, 4, 0, 4, 3], ['all']).S), /[+−-]0\}/);
});
/** 範囲の境目：間の傾きでは交わらず、外がわで交わる（両方が正の数のとき。「急なら交わる」とは言えない形） */
test('coordarea：傾きの範囲の、特別な形', () => {
  const t = JSON.stringify(solveOf(theme, 'rnga', [-1, -1, -5, 5, 1], []));
  assert.ok(good(vals('rnga', [-1, -1, -5, 5, 1], []), solveOf(theme, 'rnga', [-1, -1, -5, 5, 1], []).answer));
  assert.doesNotMatch(t, /ゆるやかな直線は/);
  const u = JSON.stringify(solveOf(theme, 'rnga', [1, 0, 4, 3, 7], []));
  assert.doesNotMatch(u, /外がわなの|両方のはしを調べよう/);
});

test('coordarea：解けない入力は、画面に出せる文で断る', () => {
  throwsUser(theme, 'tri', ['0', '0', '1', '1', '3', '3'], ['auto'], '一直線');
  throwsUser(theme, 'tri', ['0', '0', '0', '0', '3', '3'], ['auto']);
  throwsUser(theme, 'tri', ['', '0', '1', '0', '3', '3'], ['auto']);
  throwsUser(theme, 'ln', ['y=x+1', 'y=x+3'], ['x'], '平行');
  throwsUser(theme, 'ln', ['y=x+1', 'x-y=-1'], ['x'], '同じ直線');
  throwsUser(theme, 'ln3', ['y=x', 'y=2x+1', '2x-2y=0'], [], '同じ直線');
  throwsUser(theme, 'sq', ['y=x+2', 'y=x+2'], ['sq'], '同じ直線');
  throwsUser(theme, 'ln', ['y=x', 'y=-x'], ['x'], '軸の上');
  throwsUser(theme, 'ln', ['y=2', 'y=-x'], ['x'], '軸に平行');
  throwsUser(theme, 'ln3', ['y=x', 'y=-x', 'y=2x'], [], '1つの点');
  throwsUser(theme, 'quad', ['0', '0', '4', '4', '4', '0', '0', '4'], ['area'], '交わって');
  throwsUser(theme, 'quad', ['0', '4', '0', '0', '1', '1', '4', '0'], ['area']);
  throwsUser(theme, 'halfp', ['2', '6', '0', '0', '8', '0', '5', '1'], ['line'], '辺の上');
  throwsUser(theme, 'halfp', ['2', '6', '0', '0', '8', '0', '8', '0'], ['line'], '頂点');
  throwsUser(theme, 'pgh', ['0', '4', '0', '0', '6', '0', '7', '4', '0', '1'], [], '平行四辺形');
  throwsUser(theme, 'pgh', ['0', '4', '0', '0', '6', '0', '6', '4', '3', '2'], [], '対角線');
  throwsUser(theme, 'eqa', ['1', '2', '4', '2', '3', '5'], ['x', 'one'], '平行');
  throwsUser(theme, 'eqa', ['1', '4', '3', '2', '8', '0'], ['x', 'one'], 'はじめから');
  throwsUser(theme, 'arp', ['0', '0', '4', '2', 'y=x', '5'], [], 'ななめ');
  throwsUser(theme, 'arp', ['0', '0', '4', '0', 'y=3', '5'], [], '平行');
  throwsUser(theme, 'sq', ['y=x', 'y=x+2'], ['sq'], '平行');
  throwsUser(theme, 'sq', ['y=2', 'y=x+2'], ['sq'], '平行');
  throwsUser(theme, 'vs', ['y=x', 'y=x+2', '2'], ['r'], '平行');
  throwsUser(theme, 'vs', ['y=x', 'y=-x', '-2'], ['r']);
  throwsUser(theme, 'par', ['0', '0', '1', '1', '2', '2'], ['abcd'], '一直線');
  throwsUser(theme, 'min', ['1', '0', '4', '3'], ['x'], '軸の上');
  throwsUser(theme, 'rnga', ['1', '1', '2', '3', '4'], [], '一直線');
  throwsUser(theme, 'rnga', ['1', '-2', '-1', '2', '3'], [], 'どんな数でも');
  throwsUser(theme, 'rngb', ['2', '1', '1', '3', '5'], [], '重なる');
  throwsUser(theme, 'rngb', ['0', '1', '1', '3', '5'], [], '傾き');
});
