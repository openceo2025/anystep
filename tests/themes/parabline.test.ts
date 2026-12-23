/* 放物線と直線：答えを、別の計算（ふつうの小数で、靴ひもの公式・多角形の切り分け・細かい刻みでの探索・数値積分）で確かめる。
 * 単元の中の計算（Rat・cross など）は使わない。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { UserError } from '../../src/core/step.ts';
import { encodeVals } from '../../src/kit/codec.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { sameValue } from '../../src/kit/value.ts';
import { theme } from '../../src/steps/parabline/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

type P = [number, number];

const js = (s: string, x = 0, y = 0): number => {
  const t = s
    .replace(/["\s]/g, '')
    .replace(/#[a-g]\{([^{}]*)\}/g, '$1')
    .replace(/−/g, '-')
    .replace(/\[([^[\]/]+)\/([^[\]/]+)\]/g, '(($1)/($2))')
    .replace(/√\{?(\d+)\}?/g, 'sqrt($1)')
    .replace(/([0-9)])(?=[xy(s])/g, '$1*')
    .replace(/×/g, '*')
    .replace(/sqrt/g, 'Math.sqrt');
  return Number(new Function('x', 'y', `return ${t}`)(x, y));
};
/** y＝… の右辺の値 */
const rhs = (s: string): ((x: number) => number) => (x) => js(s.replace(/["\s]/g, '').replace(/^y=/, ''), x);
/** 直線の式（y＝ax＋b）の傾きと切片 */
const line = (s: string): P => [rhs(s)(1) - rhs(s)(0), rhs(s)(0)];
const near = (a: number, b: number, e = 1e-6): boolean => Math.abs(a - b) < e * Math.max(1, Math.abs(a), Math.abs(b));
const shoe = (ps: readonly P[]): number => Math.abs(ps.reduce((s, p, i) => s + p[0] * ps[(i + 1) % ps.length][1] - ps[(i + 1) % ps.length][0] * p[1], 0)) / 2;
/** 答えの中の、点の座標 */
const pts = (s: string): P[] =>
  mathIn(s).flatMap((m) => {
    const t = m.replace(/["\s]/g, '');
    const k = /^[A-Z]?\((.*),(.*)\)$/.exec(t);
    return k ? [[js(k[1]), js(k[2])] as P] : [];
  });
/** 答えの中の、t＝… や a＝… の数 */
const nums = (s: string): number[] => mathIn(s).map((m) => js(m.replace(/^["\s]*[a-z]["\s]*=/, '')));
const dist = (p: P, q: P): number => Math.hypot(p[0] - q[0], p[1] - q[1]);
/** 多角形の、直線 ax＋by＝c の一方のがわだけの面積 */
const part = (ps: readonly P[], [a, b, c]: [number, number, number]): number => {
  const at = (p: P): number => a * p[0] + b * p[1] - c,
    out: P[] = [];
  ps.forEach((p, i) => {
    const q = ps[(i + 1) % ps.length],
      [u, v] = [at(p), at(q)];
    if (u >= 0) out.push(p);
    if (u * v < 0) out.push([p[0] + ((q[0] - p[0]) * u) / (u - v), p[1] + ((q[1] - p[1]) * u) / (u - v)]);
  });
  return out.length > 2 ? shoe(out) : 0;
};
/** 三角形を軸のまわりに回した体積（パップス・ギュルダンの定理。三角形が軸をまたがないとき） */
const spin = (ps: readonly P[], ax: 'x' | 'y'): number => 2 * Math.PI * Math.abs(ps.reduce((s, p) => s + p[ax === 'y' ? 0 : 1], 0) / 3) * shoe(ps);
const same = (u: P, w: P): boolean => near(u[0], w[0]) && near(u[1], w[1]);

/** 答えが正しければ true */
function good(v: Vals, answer: string): boolean {
  const f = v.f.map((n) => nodesStr(n)),
    o = v.o ?? [],
    n = (i: number): number => js(f[i]),
    O: P = [0, 0],
    [a, p, q] = [f[0], f[1], f[2]].map((s) => (s === undefined || /[xy]/.test(s) ? 0 : js(s))),
    on = (x: number): P => [x, a * x * x],
    [A, B] = [on(p), on(q)],
    m = (B[1] - A[1]) / (B[0] - A[0]),
    c = A[1] - m * A[0],
    C: P = [0, c],
    ans = mathIn(answer);
  const num = (): number => js(ans[0]);
  const isLine = (s: string, u: P, w: P): boolean => near(rhs(s)(u[0]), u[1]) && near(rhs(s)(w[0]), w[1]);
  switch (v.k) {
    case 'two':
      return isLine(ans[0], A, B);
    case 'cross': {
      const g = rhs(f[1]),
        got = pts(answer);
      /* 交点の数は、判別式を小数で見る */
      const [s, t] = line(f[1]),
        D = s * s + 4 * a * t,
        want = Math.abs(D) < 1e-9 ? 1 : D < 0 ? 0 : 2;
      return got.length === want && got.every((z) => near(z[1], a * z[0] ** 2) && near(z[1], g(z[0]))) && (want < 2 || dist(got[0], got[1]) > 1e-6);
    }
    case 'a': {
      const k = n(1) / n(0) ** 2;
      return near(js(ans[0].replace(/^a=/, '')), k) && isLine(ans.find((z) => /^y=/.test(z) && !/\^/.test(z))!, [n(0), n(1)], [n(2), k * n(2) ** 2]);
    }
    case 'ax': {
      const g = rhs(f[0]),
        k = g(n(1)) / n(1) ** 2,
        [z] = pts(answer);
      return near(js(ans[0].replace(/^a=/, '')), k) && near(z[1], g(z[0])) && near(z[1], k * z[0] ** 2) && Math.abs(z[0] - n(1)) > 1e-6;
    }
    case 'sl': {
      const [z] = pts(answer),
        l = ans.find((w) => /^y=/.test(w))!;
      return near(line(l)[0], q) && near(rhs(l)(p), A[1]) && near(z[1], a * z[0] ** 2) && near(rhs(l)(z[0]), z[1]) && Math.abs(z[0] - p) > 1e-6;
    }
    case 'rate':
      return near(num(), m);
    case 'rng': {
      /* y の変域を、細かい刻みで調べる */
      let [lo, hi] = [Infinity, -Infinity];
      for (let i = 0; i <= 6000; i++) {
        const y = a * (p + ((q - p) * i) / 6000) ** 2;
        [lo, hi] = [Math.min(lo, y), Math.max(hi, y)];
      }
      const z = nums(answer),
        k = Array.from({ length: z.length / 2 }, (_, i) => [z[i * 2], z[i * 2 + 1]]);
      if (k.length !== (o[0] === 'both' ? 2 : 1)) return false;
      if (o[0] === 'both' && !(k[0][0] > 0 && k[1][0] < 0)) return false;
      return k.every(([s, t]) => (o[0] === 'pos' ? s > 0 : o[0] === 'neg' ? s < 0 : true) && near(Math.min(s * p + t, s * q + t), lo, 1e-5) && near(Math.max(s * p + t, s * q + t), hi, 1e-5));
    }
    case 'oab':
      return near(num(), shoe([O, A, B]));
    case 'oabl': {
      const [s, t] = line(f[1]),
        r = Math.sqrt(s * s + 4 * a * t),
        [u, w] = [on((s - r) / 2 / a), on((s + r) / 2 / a)];
      return near(num(), shoe([O, u, w]));
    }
    case 'oac':
      return near(num(), shoe([O, o[0] === 'a' ? A : B, o[1] === 'y' ? C : [-c / m, 0]]));
    case 'pab':
      return near(num(), shoe([A, B, on(n(3))]));
    case 'ars': {
      const k = nums(answer)[0],
        [u, w]: P[] = [[n(0), k * n(0) ** 2], [n(1), k * n(1) ** 2]];
      return k > 0 && near(shoe([O, u, w]), n(2));
    }
    case 'arp': {
      const got = pts(answer),
        c: P = o[0] === 'y' ? [0, n(1)] : [n(1), 0];
      return got.length === 2 && dist(got[0], got[1]) > 1e-6 && got.every((z) => near(z[1], a * z[0] ** 2) && near(shoe([O, c, z]), n(2)));
    }
    case 'two2': {
      const [u, w]: P[] = [[n(1), n(0) * n(1) ** 2], [n(3), n(2) * n(3) ** 2]];
      return o[0] === 'line' ? isLine(ans[0], u, w) : near(num(), shoe([O, u, w]));
    }
    case 'half': {
      const V = { o: O, a: A, b: B, c: C }[o[0] as 'o']!,
        l: [number, number, number] = /^x=/.test(ans[0]) ? [1, 0, js(ans[0].slice(2))] : [line(ans[0])[0], -1, -line(ans[0])[1]];
      return near(l[0] * V[0] + l[1] * V[1], l[2]) && near(part([O, A, B], l), shoe([O, A, B]) / 2);
    }
    case 'eqa':
    case 'twice': {
      const got = pts(answer),
        k = v.k === 'eqa' ? 1 : n(3),
        want = shoe([O, A, B]) * k,
        sideOf = (z: P): number => Math.sign(z[1] - m * z[0] - c);
      const where = o[0],
        curve = where === 'p' || where === 'all' || where === 'ocp' || where === 'pab';
      if (!got.length || !got.every((z) => (curve ? near(z[1], a * z[0] ** 2) : near(z[where === 'x' ? 1 : 0], 0)) && dist(z, O) > 1e-6)) return false;
      if (got.some((z, i) => got.slice(i + 1).some((w) => dist(z, w) < 1e-6))) return false;
      if (!got.every((z) => near(shoe(where === 'ocp' ? [O, C, z] : [A, B, z]), want))) return false;
      if (where === 'ocp') return got.length === 2;
      if (where === 'p') return got.length === 1 && sideOf(got[0]) === sideOf(O);
      if (where === 'all') return got.length === (Math.abs(p + q) < 1e-9 ? 2 : 3) || p * q > 0;
      return got.every((z) => sideOf(z) === -sideOf(O)) && got.length === (where === 'pab' ? 2 : 1);
    }
    case 'sq':
    case 'sq2': {
      const [z] = pts(answer),
        k = v.k === 'sq' ? 0 : n(1),
        tate = Math.abs(a - k) * z[0] ** 2,
        yoko = 2 * z[0];
      return z[0] > 0 && near(z[1], a * z[0] ** 2) && near(tate, { s: 1, w: 0.5, h: 2 }[o[0] as 's']! * yoko);
    }
    case 'peri': {
      const [z] = pts(answer);
      return z[0] > 0 && near(z[1], a * z[0] ** 2) && near(2 * (2 * z[0] + Math.abs(z[1])), n(1));
    }
    case 'sql': {
      const [z] = pts(answer);
      return z[0] > 0 && near(z[1], rhs(f[1])(z[0])) && near(z[1] - a * z[0] ** 2, z[0]);
    }
    case 'vs': {
      const g = rhs(f[1]),
        gap = (x: number): number => g(x) - a * x * x,
        L = n(2),
        got = nums(answer);
      const [s, t] = line(f[1]),
        r = Math.sqrt(s * s + 4 * a * t),
        ends = [(s - r) / 2 / a, (s + r) / 2 / a].sort((x, y) => x - y),
        inn = (x: number): boolean => x > ends[0] && x < ends[1];
      /* 長さが L になる場所の数を、刻んで数える */
      let cnt = 0;
      const [x0, x1] = o[0] === 'in' ? ends : [ends[0] - 60, ends[1] + 60];
      for (let i = 0; i < 24000; i++) {
        const [u, w] = [x0 + ((x1 - x0) * (i + 0.137)) / 24000, x0 + ((x1 - x0) * (i + 1.137)) / 24000];
        if (inn((u + w) / 2) === (o[0] === 'in') && (Math.abs(gap(u)) - L) * (Math.abs(gap(w)) - L) < 0) cnt++;
      }
      return got.every((x) => near(Math.abs(gap(x)), L) && inn(x) === (o[0] === 'in')) && (cnt === got.length || (cnt === 0 && got.length === 1));
    }
    case 'vs2': {
      const [z] = pts(answer);
      return z[0] > 0 && near(z[1], a * z[0] ** 2) && near(Math.abs(a - n(1)) * z[0] ** 2, n(2));
    }
    case 'pgq': {
      const [z] = pts(answer),
        g = rhs(f[1]);
      /* O→C と P→Q が同じ動き */
      return Math.abs(z[0]) > 1e-9 && near(z[1], a * z[0] ** 2) && near(g(z[0]) - z[1], g(0));
    }
    case 'par': {
      const [z] = pts(answer);
      return same(z, o[0] === 'oadb' ? [A[0] + B[0], A[1] + B[1]] : [B[0] - A[0], B[1] - A[1]]);
    }
    case 'rat': {
      const z: P = o[0] === 'y' ? C : [-c / m, 0],
        [u, w] = ans[0].replace(/["\s]/g, '').replace(/^.*=/, '').split(':').map(Number);
      return Number.isInteger(u) && Number.isInteger(w) && near(dist(A, z) * w, dist(z, B) * u);
    }
    case 'ratb': {
      const [s, t] = line(ans[0]),
        r = Math.sqrt(s * s + 4 * a * t),
        x = [(s - r) / 2 / a, (s + r) / 2 / a].find((z) => Math.abs(z - p) > 1e-6)!;
      return near(rhs(ans[0])(p), A[1]) && x * p < 0 && near(Math.abs(p) * n(3), Math.abs(x) * n(2));
    }
    case 'min': {
      const [z] = pts(answer),
        i = o[0] === 'x' ? 0 : 1,
        len = (t: number): number => dist(A, i ? [0, t] : [t, 0]) + dist(i ? [0, t] : [t, 0], B);
      if (!near(z[1 - i], 0)) return false;
      for (let d = -20; d <= 20; d += 0.05) if (len(z[i] + d) < len(z[i]) - 1e-9) return false;
      return true;
    }
    case 'rev': {
      const k = js(ans[0].replace(/π/g, '×1').replace(/^×/, '')) * Math.PI;
      return near(k, o[0] === 'oab' ? spin([O, A, B], 'x') : spin([O, o[0] === 'oac' ? A : B, C], 'y'));
    }
  }
  return false;
}
const solveOfVals = (v: Vals): string => theme.solve(theme.read(v)).answer;

test('parabline：どのレベルの答えも、別の計算と合う', () => {
  const seen = new Set<string>();
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol, code } of problems(theme, lv, process.env.FULL ? 600 : 200)) {
      seen.add(v.k);
      assert.ok(good(v, sol.answer), `?q=${code}：答え ${sol.answer}`);
    }
  assert.deepEqual(theme.kinds.map((k) => k.k).filter((k) => !seen.has(k)), [], '1度も出題されない型がある');
});

test('parabline：入力の例の答えも、別の計算と合う', () => {
  for (const k of theme.kinds) for (const v of k.ex) assert.ok(good(v, solveOfVals(v)), `${k.k} ${encodeVals(v)}：${solveOfVals(v)}`);
});

/** 出題しないような、てきとうな数を入れる */
function wild(rnd: () => number): Vals {
  const r = (a: number, b: number): number => a + Math.floor(rnd() * (b - a + 1)),
    fr = (): string => (rnd() < 0.15 ? `${rnd() < 0.5 ? '-' : ''}[${r(1, 9)}/${r(2, 4)}]` : String(r(-6, 6))),
    ln = (): string => {
      const a = r(-3, 3),
        b = r(-6, 8);
      return `y=${a ? `${a === 1 ? '' : a === -1 ? '-' : a}x` : ''}${b > 0 && a ? '+' : ''}${b || !a ? b : ''}`;
    };
  const k = theme.kinds[r(0, theme.kinds.length - 1)];
  const f = (k.f ?? []).map((q) => (/直線/.test(q.name) ? ln() : /a の値|係数/.test(q.name) ? (['1', '1', '2', '[1/2]', '-1', '-[1/2]', '[1/3]', '3', '[2/3]'] as const)[r(0, 8)] : /面積|長さ|倍|比/.test(q.name) ? String(r(1, 12)) : fr()));
  return vals(k.k, f, (k.o ?? []).map((q) => q.items[r(0, q.items.length - 1)].v));
}
test('parabline：てきとうな数を入れても、正しく解けるか、文で断る', () => {
  let s = 20261224,
    solved = 0;
  const rnd = (): number => ((s = (s * 1103515245 + 12345) & 0x7fffffff) >>> 8) / 0x800000;
  for (let i = 0; i < 300; i++) {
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
  assert.ok(solved > 120, `解けたのは ${solved} 問だけ`);
});

test('parabline：1つの問いの中に、同じ値の選択肢が無い', () => {
  for (const lv of [1, 2, 3, 4])
    for (const { sol, code } of problems(theme, lv, 25, 'quiz'))
      for (const g of sol.G)
        for (const q of g.quiz ?? []) {
          const c = [q.ok, ...q.ng.map((x) => x.a)];
          c.forEach((x, i) => c.slice(i + 1).forEach((y) => assert.ok(!sameValue(x, y), `?q=${code}「${q.q}」${x} と ${y}`)));
        }
});

test('parabline：特別な場合', () => {
  const eqTo = (k: string, f: (string | number)[], o: string[], a: string): void => assert.equal(solveOf(theme, k, f, o).answer.replace(/["\s]/g, ''), a, `${k} ${f.join()}`);
  /* 左右対称：AB は x 軸に平行 */
  eqTo('two', [1, -2, 2], [], '$y=4$');
  eqTo('oab', [1, -2, 2], [], '$8$');
  eqTo('oabl', [1, 'y=4'], [], '$8$');
  eqTo('half', [1, -2, 2], ['c'], '$x=0$（$y$軸）');
  eqTo('rat', [1, -2, 2], ['y'], '$AC:CB=1:1$');
  /* y 軸の同じがわ：ひいて求める */
  eqTo('oab', [1, 1, 3], [], '$3$');
  /* 教科書によく出る、変域の問題 */
  eqTo('rng', ['[1/2]', -2, 4], ['both'], '$a=[4/3]$、$b=[8/3]$と、$a=-[4/3]$、$b=[16/3]$');
  /* x²＝−14：計算する行が無いので、空のまとまりを作らずに「交点はない」へ進む */
  const none = solveOf(theme, 'cross', [1, 'y=-14'], []);
  assert.match(none.answer, /交点はない/);
  for (const [i, g] of none.G.entries()) assert.ok(none.S.some((s) => s.g === i), `行の無いまとまり：${g.label}`);
  /* √ の入る点が2つある答えは、2行に分けて書く（1行だと、画面からはみ出す） */
  assert.match(solveOf(theme, 'twice', [1, -2, 4, 12], ['pab']).answer, /105/);
  /* 面積から点：答えは2つ。√ が出ることもある */
  eqTo('arp', ['[1/2]', 6, 12], ['y'], '$P(-4,8)$、$P(4,8)$');
  eqTo('arp', [-1, 6, 27], ['x'], '$P(-3,-9)$、$P(3,-9)$');
  assert.match(solveOf(theme, 'arp', [1, 4, 6], ['x']).answer, /√\{?3/);
  /* 0 が変域のはし：頂点は、はしの点 */
  eqTo('rng', [1, 0, 3], ['pos'], '$a=3$、$b=0$');
  /* 接する・交わらない */
  assert.match(solveOf(theme, 'cross', [1, 'y=2x-1'], []).answer, /1.*1/);
  /* a が負の数 */
  eqTo('sq', [-1], ['s'], '$A(2,-4)$');
  eqTo('oab', [-1, -1, 2], [], '$3$');
  /* 折り返さなくてもよい最短 */
  eqTo('min', [1, -1, 2], ['y'], '$P(0,2)$');
});

test('parabline：解けない入力は、わけを言って断る', () => {
  const no = (k: string, f: (string | number)[], o: string[], re: RegExp): void => throwsUser(theme, k, f.map(String), o, re);
  no('oab', [1, 2, 2], [], /x 座標が同じ/);
  no('oab', [1, 0, 2], [], /原点/);
  no('oab', [0, 1, 2], [], /放物線になりません/);
  no('arp', [1, 0, 6], ['y'], /原点/);
  no('arp', [1, 4, 0], ['x'], /面積/);
  no('oabl', [1, 'y=x-6'], [], /交わりません/);
  no('oabl', [1, 'y=2x'], [], /原点 O を通/);
  no('half', [1, 1, 3], ['c'], /同じがわ/);
  no('eqa', [1, -2, 2], ['p'], /平行/);
  no('eqa', [1, -1, 3], ['all'], /√/);
  no('vs', [1, 'y=x+6', 20], ['in'], /長さになる所がありません/);
  no('vs2', [1, 1, 3], [], /同じ/);
  no('pgq', [1, 'y=2x'], [], /原点/);
  no('rng', [1, 3, 1], ['pos'], /小さく/);
  no('two2', [1, 2, 2, 2], ['line'], /平行/);
});

test('parabline：図の読み上げ文に、記法の記号が残らない', () => {
  for (const lv of [1, 2, 3, 4])
    for (const { sol, code } of problems(theme, lv, 25, 'alt')) for (const s of sol.S) if (s.fig && 'alt' in s.fig) assert.doesNotMatch(String(s.fig.alt), /[\^{}[\]#$]/, `?q=${code}：${String(s.fig.alt)}`);
});
