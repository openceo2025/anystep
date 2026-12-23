/* 直線の式STEP のテスト。
 * 答えは、部品とは別の、ふつうの数の計算でたしかめる（傾き・切片・交点を、ここで求めなおす）。 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { lintVals } from '../../src/kit/lint.ts';
import { theme } from '../../src/steps/lineq/theme.ts';
import type { KitSolution } from '../../src/kit/theme.ts';
import type { Vals } from '../../src/kit/vals.ts';
import { nodesStr, vals } from '../../src/kit/vals.ts';
import { checkTheme, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-9;
const same = (a: readonly number[], b: readonly number[]): boolean => a.length === b.length && a.every((x, i) => near(x, b[i]));

/* ---- 入力の式を、数にする（x、y、a に数を入れて計算する） ---- */

type Env = { x?: number; y?: number; a?: number };
/** 「3x-2y」「[1/2]x+3」「2(x+1)」のような式の値 */
function val(src: string, env: Env): number {
  let i = 0;
  const s = src.replace(/−/g, '-').replace(/\s/g, '');
  const sum = (): number => {
    let v = 0,
      sg = 1;
    if (s[i] === '-' || s[i] === '+') sg = s[i++] === '-' ? -1 : 1;
    v = sg * prod();
    while (s[i] === '+' || s[i] === '-') {
      const g = s[i++] === '-' ? -1 : 1;
      v += g * prod();
    }
    return v;
  };
  const prod = (): number => {
    let v = 1,
      any = false;
    for (;;) {
      const c = s[i];
      if (c === undefined || '+-)/]='.includes(c)) break;
      any = true;
      if (c === '×') i++;
      else if (c === '(') {
        i++;
        v *= sum();
        i++;
      } else if (c === '[') {
        i++;
        const n = sum();
        i++;
        const d = sum();
        i++;
        v *= n / d;
      } else if (c in env) {
        i++;
        v *= env[c as 'x']!;
      } else {
        const m = /^\d+(\.\d+)?/.exec(s.slice(i));
        if (!m) throw new Error(`読めない式：${src}（${i}）`);
        i += m[0].length;
        v *= Number(m[0]);
      }
    }
    assert.ok(any, `読めない式：${src}`);
    return v;
  };
  const v = sum();
  assert.equal(i, s.length, `読みのこし：${src}`);
  return v;
}
/** 式 A x ＋ B y ＝ C にしたときの [A, B, C]（a には数を入れておく） */
function abc(src: string, a = 0): [number, number, number] {
  const [l, r] = src.split('=');
  const f = (x: number, y: number): number => val(l, { x, y, a }) - val(r, { x, y, a });
  const c = f(0, 0);
  return [f(1, 0) - c, f(0, 1) - c, -c];
}
const hit = (p: readonly number[], q: readonly number[]): [number, number] | null => {
  const D = p[0] * q[1] - q[0] * p[1];
  return near(D, 0) ? null : [(p[2] * q[1] - q[2] * p[1]) / D, (p[0] * q[2] - q[0] * p[2]) / D];
};
const on = (e: readonly number[], p: readonly number[]): boolean => near(e[0] * p[0] + e[1] * p[1], e[2]);
/** 答えの記法から、式・点・a の値をとりだす */
const plain = (s: string): string => s.replace(/#[a-g]\{([^{}]*)\}/g, '$1').replace(/"([^"]*)"/g, '$1').replace(/\$/g, '');
const pointsOf = (s: string): number[][] => [...plain(s).matchAll(/\(([^(),、]+), ?([^(),、]+)\)/g)].map((m) => [val(m[1], {}), val(m[2], {})]);
const valsA = (s: string): number[] =>
  plain(s)
    .replace('a=', '')
    .split('、')
    .map((x) => val(x, {}));

/** その問題の答えが、正しいか */
function right(v: Vals, answer: string): boolean {
  const f = v.f.map(nodesStr),
    n = (i: number): number => val(f[i], {}),
    ans = plain(answer);
  const lineOf = (): [number, number, number] => abc(ans);
  switch (v.k) {
    case 'sp':
      return on(lineOf(), [n(1), n(2)]) && near(-lineOf()[0] / lineOf()[1], n(0));
    case 'ip':
      return on(lineOf(), [n(1), n(2)]) && on(lineOf(), [0, n(0)]);
    case 'par': {
      const m = abc(f[0]),
        l = lineOf();
      return on(l, [n(1), n(2)]) && near(l[0] * m[1], l[1] * m[0]);
    }
    case 'axp': {
      /* 軸の上の同じ点を通り、もう1つの点も通る */
      const [A, B, C] = abc(f[0]),
        X = v.o[0] === 'x' ? [C / A, 0] : [0, C / B],
        l = lineOf();
      return on(l, X) && on(l, [n(1), n(2)]) && !on([A, B, C], [n(1), n(2)]);
    }
    case 'inc':
      return on(lineOf(), [n(2), n(3)]) && near(-lineOf()[0] / lineOf()[1], n(1) / n(0));
    case 'two':
    case 'vt':
    case 'read':
      return on(lineOf(), [n(0), n(1)]) && on(lineOf(), [n(2), n(3)]);
    case 'axis': {
      const p = pointsOf(answer)[0];
      return on(abc(f[0]), p) && near(p[v.o[0] === 'x' ? 1 : 0], 0);
    }
    case 'cross': {
      const X = hit(abc(f[0]), abc(f[1]));
      if (!X) return /ない/.test(ans);
      const got = v.o[0] === 'calc' ? pointsOf(answer)[0] : ans.split('、').map((s) => val(s.split('=')[1], {}));
      return same(got, X);
    }
    case 'figx': {
      const eqOf = (i: number): number[] => {
        const [x1, y1, x2, y2] = [0, 1, 2, 3].map((k) => n(i + k));
        return [y2 - y1, x1 - x2, (y2 - y1) * x1 + (x1 - x2) * y1];
      };
      return same(pointsOf(answer)[0], hit(eqOf(0), eqOf(4))!);
    }
    case 'pass':
      return on(abc(f[0], valsA(answer)[0]), [n(1), n(2)]);
    case 'onp': {
      const a = valsA(answer)[0];
      return on(abc(f[0]), [val(f[1], { a }), val(f[2], { a })]);
    }
    case 'three': {
      const a = valsA(answer)[0],
        [p, q, r] = f.map((s) => abc(s, a)),
        X = hit(p, q)!;
      return on(r, X) && !!hit(p, r) && !!hit(q, r);
    }
    case 'notri': {
      const got = valsA(answer),
        bad = (a: number): boolean => {
          const [p, q, r] = f.map((s) => abc(s, a)),
            X = hit(p, q);
          return !X || !hit(p, r) || !hit(q, r) || on(r, X);
        };
      /* 答えの a では三角形ができず、ほかの a ではできること（見おとしが無いこと） */
      const all = Array.from({ length: 961 }, (_, i) => (i - 480) / 24);
      return got.every(bad) && all.every((a) => bad(a) === got.some((g) => near(g, a)));
    }
    case 'col': {
      const a = valsA(answer)[0],
        p = f.map((s) => val(s, { a }));
      return near((p[2] - p[0]) * (p[5] - p[1]), (p[3] - p[1]) * (p[4] - p[0]));
    }
    case 'lat': {
      const lo = v.o[0] === 'nat' ? 1 : 0,
        e = abc(f[0]),
        want: number[][] = [];
      for (let x = lo; x <= 250; x++) for (let y = lo; y <= 250; y++) if (on(e, [x, y])) want.push([x, y]);
      const got = pointsOf(answer);
      return got.length === want.length && got.every((p, i) => same(p, want[i])) && ans.includes(`${want.length}組`);
    }
    case 'eqg': {
      const e = abc(f[0]);
      if (v.o[0] === 'cut') return pointsOf(answer).every((p) => on(e, p) && (near(p[0], 0) || near(p[1], 0)));
      /* 答えに書いた2点（軸に平行なら、答えの式）が、もとの方程式に合うか */
      if (/平行|重なる/.test(ans)) {
        const g = abc(ans.split('（')[0]);
        return near(e[0] * g[1], e[1] * g[0]) && near(e[0] * g[2], e[2] * g[0]) && near(e[1] * g[2], e[2] * g[1]);
      }
      const [p, q] = pointsOf(answer);
      return on(e, p) && on(e, q) && !same(p, q);
    }
  }
  return false;
}

/** 各レベル 200問を、1回だけ解いておく（何度も解くと時間がかかる） */
const memo = new Map<number, { v: Vals; s: KitSolution }[]>();
const solved = (lv: number): { v: Vals; s: KitSolution }[] => {
  if (!memo.has(lv)) memo.set(lv, [...problems(theme, lv, 200)].map(({ v }) => ({ v, s: theme.solve(theme.read(v)) })));
  return memo.get(lv)!;
};
for (const lv of [1, 2, 3, 4])
  test(`レベル${lv}：答えが、計算しなおしたものと同じ`, () => {
    const seen = new Set<string>();
    for (const { v, s } of solved(lv)) {
      seen.add([v.k, ...v.o].join('.'));
      assert.ok(right(v, s.answer), `${v.k} ${v.f.map(nodesStr).join(' | ')} ${v.o} → ${s.answer}`);
    }
    assert.ok(seen.size >= 4, `型が ${seen.size} しか出ていない`);
  });

test('入力の例も、答えが正しい', () => {
  for (const k of theme.kinds)
    for (const v of k.ex) {
      const s = theme.solve(theme.read(v));
      if (v.k === 'lat' && v.o[0] === 'int') {
        const e = abc(nodesStr(v.f[0])),
          got = pointsOf(s.answer);
        assert.ok(got.length > 2 && got.every((p) => on(e, p) && p.every(Number.isInteger)), s.answer);
        continue;
      }
      if (v.k === 'lat' && ( s.answer.includes('ない'))) continue;
      if ((v.k === 'cross' && !hit(abc(nodesStr(v.f[0])), abc(nodesStr(v.f[1]))))) continue;
      assert.ok(right(v, s.answer), `${v.k} ${v.f.map(nodesStr).join(' | ')} → ${s.answer}`);
    }
});

const ans = (k: string, f: (string | number)[], o: string[] = []): string => plain(solveOf(theme, k, f, o).answer);

test('教科書の例題', () => {
  assert.equal(ans('sp', [3, 2, 5], ['s']), 'y=3x-1');
  assert.equal(ans('two', [1, 2, 4, 11], ['s']), 'y=3x-1');
  assert.equal(ans('two', [1, 2, 4, 11], ['e']), 'y=3x-1');
  assert.equal(ans('par', ['y=2x+3', 1, -4]), 'y=2x-6');
  assert.equal(ans('ip', [4, 2, 0]), 'y=-2x+4');
  assert.equal(ans('read', [0, 2, 3, 0]), 'y=-[2/3]x+2');
  assert.deepEqual(pointsOf(ans('cross', ['y=x+1', 'y=-2x+7'], ['calc'])), [[2, 3]]);
  assert.deepEqual(pointsOf(ans('axis', ['y=2x-6'], ['x'])), [[3, 0]]);
});

test('たて・よこの直線', () => {
  assert.equal(ans('two', [3, 1, 3, 5], ['s']), 'x=3');
  assert.equal(ans('two', [3, 1, 3, 5], ['e']), 'x=3');
  assert.equal(ans('two', [-2, 4, 5, 4], ['s']), 'y=4');
  assert.equal(ans('read', [-2, 1, -2, 4]), 'x=-2');
  assert.match(ans('eqg', ['2y-8=0'], ['form']), /y=4/);
  assert.match(ans('eqg', ['x=3'], ['form']), /x=3|x 座標|平行/);
});

test('交わらない・重なる 2直線', () => {
  assert.match(ans('cross', ['y=2x+1', 'y=2x-3'], ['calc']), /ない/);
  assert.match(ans('cross', ['x+y=2', '2x+2y=4'], ['calc']), /無数|数えきれない|重な/);
});

test('三角形ができない a は、3つある', () => {
  assert.deepEqual(valsA(ans('notri', ['y=x+2', 'y=-x+6', 'y=ax+1'])), [-1, 1, 1.5]);
});

test('整数の組', () => {
  assert.deepEqual(pointsOf(ans('lat', ['2x+3y=18'], ['nat'])), [
    [3, 4],
    [6, 2],
  ]);
  assert.deepEqual(pointsOf(ans('lat', ['2x+3y=18'], ['non'])), [
    [0, 6],
    [3, 4],
    [6, 2],
    [9, 0],
  ]);
  assert.match(ans('lat', ['2x+4y=7'], ['nat']), /ない/);
  assert.match(ans('lat', ['x+y=1'], ['nat']), /ない/);
  assert.match(ans('lat', ['3x-2y=1'], ['nat']), /数えきれない/);
});

test('解けない入力は、わけを言う', () => {
  throwsUser(theme, 'two', ['1', '2', '1', '2'], ['s'], '同じ');
  throwsUser(theme, 'three', ['y=x+1', 'y=2x', 'y=3x-1'], [], 'a');
  throwsUser(theme, 'three', ['y=ax+1', 'y=ax', 'y=3x-1'], [], '2つ以上');
  throwsUser(theme, 'three', ['y=x+1', 'y=x+3', 'y=ax'], [], '平行');
  throwsUser(theme, 'col', ['1', '2', '3', '4', '5', '6'], [], 'a');
  throwsUser(theme, 'col', ['1', '2', '1', '2', '5', 'a'], [], '同じ場所');
  throwsUser(theme, 'notri', ['y=x+1', 'y=-x', 'y=2x+a'], [], 'x の前');
  throwsUser(theme, 'lat', ['x=3'], ['nat'], '両方');
  throwsUser(theme, 'axis', ['y=3'], ['x'], '平行');
});

test('軸の上で交わる直線', () => {
  assert.equal(ans('axp', ['y=-2x+6', 1, -4], ['x']), 'y=2x-6');
  assert.equal(ans('axp', ['y=3x-2', 4, 6], ['y']), 'y=2x-2');
  assert.equal(ans('axp', ['y=x-3', 3, 5], ['x']), 'x=3');
  assert.equal(ans('axp', ['y=x-3', 4, -3], ['y']), 'y=-3');
  throwsUser(theme, 'axp', ['y=3', '1', '2'], ['x'], '平行');
  throwsUser(theme, 'axp', ['y=x-3', '3', '0'], ['x'], '交点そのもの');
  throwsUser(theme, 'axp', ['y=x-3', '4', '1'], ['x'], '同じ直線');
});

test('変化の割合が 0 のときは、一次関数ではないと言う', () => {
  throwsUser(theme, 'sp', ['0', '3', '4'], ['r'], '一次関数');
  throwsUser(theme, 'inc', ['2', '0', '1', '5'], [], '一次関数');
  /* 「傾き 0 の直線」は、y＝k として解ける */
  assert.equal(ans('sp', [0, 3, 4], ['s']), 'y=4');
});

test('軸と重なる直線を、「軸に平行」と言わない', () => {
  assert.match(ans('eqg', ['x=0'], ['form']), /軸と重なる/);
  assert.match(ans('eqg', ['3y=0'], ['form']), /軸と重なる/);
});

test('③の傾きをそろえると重なるときも、a の値がそろう', () => {
  const s = solveOf(theme, 'notri', ['y=x+1', 'y=-x+3', 'y=ax+1']);
  assert.deepEqual(valsA(plain(s.answer)), [-1, 1]);
  assert.match(s.check!, /重なる/);
});

/* ---- 問いの「まちがい」が、本当にまちがいか（問いは、上の検算で解いたものを使いまわす） ---- */

/** 1文字の方程式の解（1つに決まらなければ null） */
const rootOf = (s: string, c: 'a' | 'b'): number | null => {
  const [l, r] = s.replaceAll(c, 'a').split('='),
    f = (a: number): number => val(l, { a }) - val(r, { a }),
    k = f(1) - f(0);
  return near(k, 0) ? null : -f(0) / k;
};
test('問いのまちがいの中に、正解と同じ値のものが無い', () => {
  const inner = (s: string): string => plain(s).replace(/&[a-z]?(@[\w-]+)?\{([^{}]*)\}/g, '$2').replace(/#k\{([^{}]*)\}/g, '$1');
  let n = 0;
  const look = (v: Vals, s: KitSolution = theme.solve(theme.read(v))): void => {
    for (const g of s.G)
      for (const q of [g.quiz ?? []].flat()) {
        const ok = inner(q.ok),
          ng = q.ng.map((c) => inner(c.a));
        const at = `${v.k} ${v.f.map(nodesStr).join(' | ')} ${q.q}：${ok}`;
        /* 「a＝−1、1」と「a＝1、−1」のような、順番だけがちがうもの */
        const key = (s: string): string => s.replace(/^a=/, '').split('、').sort().join('、');
        if (/^a=/.test(ok)) for (const w of ng) assert.notEqual(key(w), key(ok), at);
        /* 代入した式：文字が a か b の1つだけなら、解いてくらべる */
        for (const c of ['a', 'b'] as const) {
          const one = (s: string): boolean => s.split('=').length === 2 && s.includes(c) && /^[-−+×()\[\]/=.\d\s]+$/.test(s.replaceAll(c, ''));
          if (!one(ok)) continue;
          for (const w of ng)
            if (one(w)) {
              const [x, y] = [rootOf(ok, c), rootOf(w, c)];
              n++;
              assert.ok(x === null || y === null || !near(x, y), `${at} と ${w} が、同じ解になる`);
            }
        }
      }
  };
  for (const lv of [1, 2, 3, 4]) for (const { v, s } of solved(lv)) look(v, s);
  for (const k of theme.kinds) k.ex.forEach((v) => look(v));
  look(vals('par', ['y=-x+1', '-3', '9']));
  look(vals('sp', ['2', '2', '5'], ['s']));
  look(vals('two', ['0', '0', '2', '6'], ['s']));
  assert.ok(n > 300, `くらべた数が少ない：${n}`);
});

test('b の前に数が無いのに、「係数でわる」まちがいを出さない', () => {
  let n = 0;
  for (const lv of [1, 2, 3, 4])
    for (const { v, s } of solved(lv))
      for (const g of s.G)
        for (const q of [g.quiz ?? []].flat())
          if (/^\$b=/.test(q.ok)) {
            n++;
            assert.ok(q.ng.length > 0, `まちがいが1つも無い：${v.f.map(nodesStr).join(' | ')}`);
            for (const w of q.ng) assert.doesNotMatch(w.why, /係数で/);
          }
  assert.ok(n > 100, String(n));
});

/* でたらめな入力をためす道具（scripts/fuzz.ts）が見つけて、直したもの。また同じ所がこわれたら、ここで気づけるようにする */
test('lineq：でたらめな入力で見つけた不具合が、もどっていない', () => {
  const ok = (k: string, f: string[], o: string[] = []): void => assert.deepEqual(lintVals(theme, vals(k, f, o)).problems, [], `${k} ${f.join(' ; ')}`);
  ok('lat', ['3x+3y=18'], ['non']); // 名前の無い点にも、名前の置き場所をさがして、落ちていた
  ok('lat', ['3x-2y=144'], ['int']); // 点が近くて、座標の文字がかさなっていた
  ok('three', ['y=-4x+4', '4x+3y=4', 'ax+y=1']); // 代入しただけで a が出て、行の無いまとまりができていた
  ok('col', ['2', '-7', '1', '-4', '3', 'a']); // 動く点 C が、A の座標の文字とかさなっていた
});
