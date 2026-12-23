/* 方程式の文章題：答えを、方程式を使わずに確かめる。
 *   ・答えの数を、問題の文のとおりに JavaScript で計算しなおして、合うかを見る（エンジンの方程式や計算は使わない）
 *   ・いす・2けたの数・年齢・棒の図形などは、順にためして、ほかに答えが無いことも見る */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { KitSolution } from '../../src/kit/theme.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { theme } from '../../src/steps/word1/theme.ts';
import { checkTheme, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/* ---- 答えと入力を、ただの数にする ---- */

/** 「12」「−3」「7.5」「15/2」「16[4/11]」→ 数。帯分数の、整数と分数の間には、細い空き（"\u2009"）がはさまっている */
function toNum(s: string): number {
  const t = s.replace(/−/g, '-').trim();
  const mix = /^(-?\d+)(?:"\u2009")?\[(\d+)\/(\d+)\]$/.exec(t);
  if (mix) return Number(mix[1]) + Number(mix[2]) / Number(mix[3]);
  const fr = /^(-?)\[?(\d+)\/(\d+)\]?$/.exec(t);
  if (fr) return ((fr[1] ? -1 : 1) * Number(fr[2])) / Number(fr[3]);
  return Number(t);
}
/** 答えの文の、太字（**5 個**）か式（$…$）の中の数 */
const numsOf = (a: string): number[] => {
  const bold = [...a.matchAll(/\*\*([^*]+)\*\*/g)].map((m) => /−?\d+(?:\.\d+)?(?:\/\d+)?/.exec(m[1])?.[0]);
  const math = [...a.matchAll(/\$([^$]+)\$/g)].map((m) => m[1]);
  return (bold.length ? bold : math).map((s) => toNum(s ?? 'なし'));
};
/** 答えの文。「5 個」の空きは、行の変わらない空き（U+00A0）なので、くらべる前に、ただの空きにもどす */
const ansOf = (s: KitSolution): string => s.answer.replace(/\u00a0/g, ' ');
const inputs = (v: Vals): number[] => v.f.map((f) => (f.length ? toNum(nodesStr(f)) : NaN));
const same = (a: number, b: number): boolean => Math.abs(a - b) < 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));
/** 方程式の解が、問題に合わなかったときの終わり方か */
const isNone = (s: KitSolution): boolean => s.doneGoal === '解が問題に合うかまで、確かめられた！';
const range = (a: number, b: number): number[] => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/* ---- 型ごとに「答えが、問題の文に合う」 ---- */

/** 「1か月後の所持金」などの k1〜 → 何倍か */
const kOf = (s: string): number => Number(s.slice(1));
const odd = (n: number): boolean => Math.abs(n % 2) === 1;
/** 1脚に c 人ずつ、m 人をすわらせる。[使ったいすの数, 最後の1脚の人数] */
const sit = (m: number, c: number): [number, number] => {
  let used = 0,
    last = 0;
  for (let rest = m; rest > 0; rest -= last) {
    last = Math.min(c, rest);
    used++;
  }
  return [used, last];
};
type Fit = (f: number[], o: string[], a: number[], ans: string) => boolean;
const FIT: Record<string, Fit> = {
  buy1: ([a, b, T], _, [x]) => a * x + b === T && x > 0,
  buy2: ([a, b, n, T], _, [x, y]) => x + y === n && a * x + b * y === T && x >= 0 && y >= 0,
  each: ([n, b, T, c], _, [x]) => n * x + b + c === T && x > 0,
  split: ([T, k, d], [it, dir], [z, x]) => same(x + z, T) && same(z, k * x + (dir === 'up' ? d : -d)) && x > 0 && z > 0 && (it === 'tape' || Number.isInteger(x)),
  short: ([a, b, c, d], [, s, t], [x, m]) => m === a * x + (s === 'plus' ? b : -b) && m === c * x + (t === 'plus' ? d : -d) && x > 0 && m > 0,
  same: ([a, l, c, r], _, [x]) => a * x + l === c * x + r && x > 0,
  left: ([A, B, k], _, [x]) => A - x === k * (B - x) && x > 0 && B - x > 0,
  save: ([A, a, B, b], [k], [x]) => A + a * x === kOf(k) * (B + b * x) && x > 0,
  give: ([A, B], [k], [x]) => A - x === kOf(k) * (B + x) && x > 0 && x <= A,
  share: ([a, b, c, d], [, s, t], [n, m]) => m === a * n + (s === 'plus' ? b : -b) && m === c * n + (t === 'plus' ? d : -d) && n > 0 && m > 0,
  seat: ([a, b, c, d, f], _, [x, m]) => {
    const [used, last] = sit(m, c);
    return m === a * x + b && used === x - f && last === d;
  },
  num: ([m, a, n, b], [way, s, t], [x]) => {
    const p = s === 'plus' ? a : -a;
    return same(way === 'mul' ? m * x + p : m * (x + p), n * x + (t === 'plus' ? b : -b));
  },
  cons: ([S], [n, kind], a) => a.length === Number(n) && a.reduce((s, v) => s + v, 0) === S && a.every((v, i) => (i === 0 || v - a[i - 1] === (kind === 'all' ? 1 : 2)) && (kind === 'all' || odd(v) === (kind === 'odd'))),
  digit: ([s, D], [which, dir], [N]) => {
    const hit = range(10, 99).filter((w) => {
      const [t, u] = [Math.floor(w / 10), w % 10];
      return (which === 'one' ? u === s : which === 'ten' ? t === s : t + u === s) && 10 * u + t - w === (dir === 'up' ? D : -D);
    });
    return hit.length === 1 && hit[0] === N;
  },
  age: ([P, C, k], _, [x], ans) => {
    const hit = range(-C, 300).filter((y) => P + y === k * (C + y));
    return hit.length === 1 && hit[0] === (ans.includes('年前') ? -x : x);
  },
  chase: ([t, v1, v2, L], _, [x]) => same(v1 * (t + x), v2 * x) && x > 0 && !(v2 * x > L + 1e-9),
  meet: ([L, v1, v2, t], _, [x]) => same(v1 * x + v2 * (x - t), L) && x > t,
  pond: ([L, v1, v2], [dir], [x]) => same(dir === 'op' ? (v1 + v2) * x : Math.abs(v1 - v2) * x, L) && x > 0,
  trip: ([v1, v2, T], [unit, cond, tu], [D], ans) => {
    /* 距離は、速さと同じ単位（m か km）で答えている */
    assert.ok(ans.includes(unit === 'km' ? 'km**' : ' m**'), ans);
    const [t1, t2] = [D / v1, D / v2];
    const time = cond === 'sum' ? t1 + t2 : Math.abs(t1 - t2);
    return same(unit === 'km' && tu === 'min' ? time * 60 : unit === 'm' && tu === 'hour' ? time / 60 : time, T);
  },
  way: ([L, v1, v2, T], [k], [a, b]) => (k === 'dist' ? same(a + b, L) && same(a / v1 + b / v2, T) : same(a + b, T) && same(a * v1 + b * v2, L)) && a > 0 && b > 0,
  late: ([v1, a, v2, b], [s, t], [D]) => {
    /* 着くまでの時間から、おくれた分をひく（早い分はたす）と、どちらも「家を出てから、始まるまでの時間」になる */
    const p1 = D / v1 - (s === 'late' ? a : -a),
      p2 = D / v2 - (t === 'late' ? b : -b);
    return same(p1, p2) && p1 > 0 && D > 0;
  },
  tank: ([a, ra, b, rb], [s, t], [x]) => {
    const A = a + (s === 'in' ? ra : -ra) * x,
      B = b + (t === 'in' ? rb : -rb) * x;
    return same(A, B) && A >= 0 && x > 0;
  },
  clock: ([h], [mode], a, ans) => {
    const m = ans.includes('ちょうど') ? 0 : a[1],
      d = (((6 * m - (30 * h + m / 2)) % 360) + 360) % 360;
    return a[0] === h && m >= 0 && m < 60 && same(d > 359.999 ? 0 : d, mode === 'meet' ? 0 : 180);
  },
  price: ([p, q, D], [how, s], [c]) => {
    const list = c * (1 + p / 100),
      sell = how === 'pct' ? list * (1 - q / 100) : list - q;
    return same(sell - c, s === 'gain' ? D : -D) && c > 0;
  },
  pct: ([p, now], [, s], [x]) => same(x * (1 + (s === 'up' ? p : -p) / 100), now) && x > 0,
  mixr: ([T, p, q, N], _, [x, y]) => x + y === T && same((x * p + y * q) / 100, N) && x >= 0 && y >= 0,
  water: ([p, W, r], [how], [x]) => {
    const salt = (W * p) / 100 + (how === 'salt' ? x : 0),
      all = how === 'dry' ? W - x : W + x;
    return same((salt / all) * 100, r) && x > 0 && all > 0;
  },
  salt2: ([p, q, r, M], _, [x, y]) => same(x + y, M) && same((x * p + y * q) / M, r) && x > 0 && y > 0,
  salt3: ([p, W, q, r], _, [x]) => same((W * p + x * q) / (W + x), r) && x > 0,
  avg: ([n1, m1, n2, m2], [know], [x]) => {
    const all = know === 'all',
      girls = all ? n2 - n1 : n2,
      [mg, mA] = all ? [x, m2] : [m2, x];
    return same((n1 * m1 + girls * mg) / (n1 + girls), mA) && x >= 0 && x <= 100;
  },
  avgv: ([v1, v2, D], _, [x]) => {
    const d = Number.isNaN(D) ? 1 : D;
    return same((2 * d) / (d / v1 + d / v2), x);
  },
  work: ([a, b, t], _, [x]) => same((Number.isNaN(t) ? 0 : t) / a + x / a + x / b, 1) && x > 0,
  rect: ([L, d], [how], [x, y]) => same(2 * x + 2 * y, L) && same(y, how === 'plus' ? x + d : x * d) && x > 0,
  area: ([h, b, S], [dir], [x]) => same(h * (dir === 'plus' ? b + x : b - x), S) && x > 0 && x < b + S,
  dot: ([h, w, v, S], _, [x]) => {
    /* 座標から、三角形の面積を出す。A(0, h)、B(0, 0)、P(vx, 0) */
    const px = v * x;
    return same(Math.abs(0 * (0 - 0) + 0 * (0 - h) + px * (h - 0)) / 2, S) && px <= w + 1e-9 && x > 0;
  },
  pat: ([N], [s], [x]) => {
    const [first, add] = s === 'sq' ? [4, 3] : s === 'tri' ? [3, 2] : [6, 5];
    let n = 1,
      sticks = first;
    while (sticks < N) {
      n++;
      sticks += add;
    }
    return sticks === N && n === x;
  },
};

test('word1：どの型にも、答えの確かめがある', () => {
  assert.deepEqual(
    theme.kinds.map((k) => k.k).filter((k) => !FIT[k]),
    [],
  );
});

test('word1：入力の文の中の欄と選択が、ちょうど用意した数だけある', () => {
  /* 用意していない選択（{b} など）が文に残っていると、その型をえらんだときに、画面が止まってしまう */
  for (const k of theme.kinds) {
    const inForm = [...k.form.replace(/\$[^$]*\$/g, '').matchAll(/\{([^{}]*)\}/g)].map((m) => m[1]).sort();
    const want = [...k.f.map((_, i) => String(i)), ...(k.o ?? []).map((_, i) => String.fromCharCode(97 + i))].sort();
    assert.deepEqual(inForm, want, k.k);
  }
});

test('word1：どのレベルの答えも、問題の文に合う', () => {
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol, code } of problems(theme, lv, 200)) {
      if (isNone(sol)) {
        /* 出題で「あり得ない」になってよいのは、追いつく前に着いてしまう問題だけ */
        assert.equal(v.k, 'chase', `?q=${code}：${ansOf(sol)}`);
        const [t, v1, v2, L] = inputs(v);
        const arrive = L / v1 - t;
        assert.ok(v2 * arrive < L, `?q=${code}：弟が着いたとき、姉はもう追いついているはず`);
        continue;
      }
      const a = numsOf(ansOf(sol));
      assert.ok(a.length && a.every(Number.isFinite), `?q=${code}：答えの数が読めない ${ansOf(sol)}`);
      assert.ok(FIT[v.k](inputs(v), v.o, a, ansOf(sol)), `?q=${code}：${v.k} [${inputs(v)}] ${v.o} の答え ${ansOf(sol)} が、問題に合わない`);
    }
});

test('word1：「例を入れる」の問題の答えも、問題の文に合う', () => {
  for (const k of theme.kinds)
    for (const v of k.ex) {
      const sol = theme.solve(theme.read(v));
      if (!isNone(sol)) assert.ok(FIT[k.k](inputs(v), v.o, numsOf(ansOf(sol)), ansOf(sol)), `${k.k} ${inputs(v)} ${v.o}：${ansOf(sol)}`);
    }
});

test('word1：小さな数を順に入れても、解けるか、文で断るかのどちらか。答えは問題の文に合う', () => {
  /* いろいろな数の組み合わせ（0 も、合わない数も入る）で、答えが出たものは、ぜんぶ確かめる */
  const pool = [0, 1, 2, 3, 5, 8, 10, 12, 30, 60, 75, 100, 240, 600, 1200];
  let solved = 0,
    none = 0;
  for (const k of theme.kinds)
    for (let i = 0; i < 40; i++) {
      const f = k.f.map((_, j) => pool[(i * (3 + 2 * j) + j * 5 + k.k.length) % pool.length]);
      const o = (k.o ?? []).map((q, j) => q.items[(i + j) % q.items.length].v);
      let sol: KitSolution;
      try {
        sol = solveOf(theme, k.k, f, o);
      } catch (e) {
        assert.equal((e as Error).constructor.name, 'UserError', `${k.k} [${f}] ${o}：${(e as Error).message}`);
        continue;
      }
      if (isNone(sol)) none++;
      else {
        solved++;
        assert.ok(FIT[k.k](f, o, numsOf(ansOf(sol)), ansOf(sol)), `${k.k} [${f}] ${o}：${ansOf(sol)}`);
      }
    }
  assert.ok(solved > 200 && none > 50, `解けた ${solved}、あり得ない ${none}`);
});

/* ---- 特別な場合 ---- */

test('word1：答えが問題に合わないときは、「あり得ない」とその理由で終わる', () => {
  for (const [k, f, o, part] of [
    ['buy1', [120, 80, 850], ['apple'], '整数にならない'],
    ['buy2', [120, 80, 10, 990], ['fruit'], 'この数だと'],
    ['buy2', [120, 80, 10, 1300], ['fruit'], 'この数だと'],
    ['same', [5, 300, 3, 60], [], 'あり得ない'],
    ['each', [7, 100, 1000, 0], ['note'], '整数にならない'],
    ['each', [7, 0, 1000, 280], ['pen'], '整数にならない'],
    ['split', [101, 1, 20], ['card', 'up'], '整数にならない'],
    ['split', [10, 1, 9], ['yen', 'down'], '整数にならない'],
    ['short', [6, 100, 4, 145], ['note', 'minus', 'plus'], '整数にならない'],
    ['short', [6, 100, 4, 145], ['note', 'plus', 'minus'], '負の数'],
    ['left', [1000, 400, 2], [], '無い'],
    ['give', [20, 50], ['k1'], '逆に'],
    ['give', [30, 30], ['k1'], 'はじめから'],
    ['give', [40, 20], ['k2'], 'はじめから'],
    ['share', [4, 6, 6, 3], ['ame', 'plus', 'minus', 'hito'], 'この数だと'],
    ['seat', [4, 9, 6, 2, 1], [], '無い'],
    ['cons', [100], ['3', 'all'], '無い'],
    ['digit', [5, 26], ['one', 'up'], '無い'],
    ['age', [40, 15, 3], [], '無い'],
    ['chase', [10, 60, 80, 1800], [], '追いつけない'],
    ['chase', [10, 80, 60, ''], [], '追いつくことはない'],
    ['tank', [40, 5, 10, 3], ['in', 'in'], '同じ量になることはない'],
    ['tank', [20, 5, 90, 1], ['out', 'out'], '同じ量になることはない'],
    ['tank', [20, 5, 50, 10], ['out', 'out'], '水が無くなる'],
    ['meet', [1000, 50, 60, 30], [], '着いてしまう'],
    ['clock', [11], ['meet'], '重なることはない'],
    ['water', [5, 300, 8], ['add'], 'ならない'],
    ['salt2', [5, 10, 12, 500], [], 'ならない'],
    ['salt3', [5, 200, 10, 12], [], 'ならない'],
    ['rect', [10, 7], ['plus'], 'かけない'],
    ['area', [8, 5, 20], ['plus'], 'ならない'],
    ['dot', [6, 12, 2, 60], [], 'ならない'],
    ['pat', [99], ['sq'], '作れない'],
    ['avg', [20, 65, 40, 90], ['all'], 'あり得ない平均点'],
    ['avg', [7, 60, 16, 25], ['all'], 'あり得ない平均点'],
  ] as const) {
    const sol = solveOf(theme, k, [...f], [...o]);
    assert.ok(isNone(sol), `${k} ${f}：${ansOf(sol)}`);
    assert.ok(ansOf(sol).includes(part), `${k} ${f}：${ansOf(sol)}`);
  }
});

test('word1：出題で「追いつけない」が答えになるときは、「数を見直そう」ではなく、答えとして書く', () => {
  const s = solveOf(theme, 'chase', [10, 60, 80, 1800], []);
  assert.equal(s.S[s.S.length - 1].label, '答える');
  assert.doesNotMatch(s.doneGoal ?? '', /見直/);
  /* 追いつく所と駅が、解く前の図にいっしょに出ると、答えが見えてしまう。図に駅を出すのは、はじめと、最後の2手だけ */
  const has = (k: number): boolean => JSON.stringify(s.S[k].fig?.els ?? []).includes('駅');
  for (let k = 1; k < s.S.length - 2; k++) assert.ok(!has(k), `${k + 1}行目の図に、もう駅がある`);
  assert.ok(has(s.S.length - 2));
  /* 行き先が書いてある問題では、追いつけるかどうかも、問題文できく */
  assert.match(theme.ask(theme.read(vals('chase', [10, 60, 80, 1800], []))).text ?? '', /追いつける？/);
});

test('word1：たしかめの文の中の計算（a÷b=c など）が、ぜんぶ正しい', () => {
  /* 「9−5=9」のようなまちがいを見つける。数だけの等式を、JavaScript の計算で確かめる */
  const calc = (e: string): number => {
    const t = e.replace(/\[(-?[\d.]+)\/([\d.]+)\]/g, '($1/$2)').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
    return /^[\d.+\-*/() ]+$/.test(t) ? (Function(`return (${t})`)() as number) : NaN;
  };
  let n = 0;
  const look = (sol: KitSolution, at: string): void => {
    for (const [, m] of (sol.check ?? '').matchAll(/\$([^$]*)\$/g)) {
      const v = m.split('=').map(calc);
      if (v.length < 2 || v.some(Number.isNaN)) continue;
      n++;
      assert.ok(v.every((x) => same(x, v[0])), `${at}：${m}`);
    }
  };
  for (const lv of [1, 2, 3, 4] as const) for (const { sol, code } of problems(theme, lv, 200)) look(sol, `?q=${code}`);
  for (const [f, o] of [
    [[1, 5, 0, 9], ['mul', 'plus', 'plus']],
    [[1, 5, 0, 9], ['mul', 'minus', 'plus']],
    [[4, 3, 0, 25], ['mul', 'plus', 'plus']],
    [[3, 5, 0, 9], ['add', 'minus', 'minus']],
    [[4, 9, 0, 1], ['mul', 'plus', 'plus']],
  ] as const)
    look(solveOf(theme, 'num', [...f], [...o]), `num ${f} ${o}`);
  assert.ok(n > 200, `確かめた式 ${n}`);
});

test('word1：年齢の問題で x が負の数になったら、「何年前」と答える', () => {
  assert.match(ansOf(solveOf(theme, 'age', [43, 17, 3])), /4 年前/);
  assert.match(ansOf(solveOf(theme, 'age', [40, 14, 2])), /12 年後/);
});

test('word1：6時に長針と短針が一直線になるのは、ちょうど6時', () => {
  assert.match(ansOf(solveOf(theme, 'clock', [6], ['line'])), /6 時ちょうど/);
});

test('word1：単位がちがっても、そろえてから解く', () => {
  /* 時速 4 km と 6 km で往復して 50分 → 片道 2 km */
  assert.match(ansOf(solveOf(theme, 'trip', [4, 6, 50], ['km', 'sum', 'min'])), /2 km/);
  /* 時速 4 km と 6 km で往復して 5時間 → 片道 12 km */
  assert.match(ansOf(solveOf(theme, 'trip', [4, 6, 5], ['km', 'sum', 'hour'])), /12 km/);
  assert.match(ansOf(solveOf(theme, 'trip', [60, 40, 1], ['m', 'sum', 'hour'])), /1440 m/);
});

test('word1：平均は、たして2でわるのではなく、合計から出す', () => {
  /* 男子 20 人の平均 65 点、全体 40 人の平均 68 点 → 女子 71 点 */
  assert.match(ansOf(solveOf(theme, 'avg', [20, 65, 40, 68], ['all'])), /71 点/);
  /* 行き 時速 4 km、帰り 時速 6 km → 時速 4.8 km（5 km ではない）。片道の道のりを書いても、同じ */
  assert.match(ansOf(solveOf(theme, 'avgv', [4, 6, ''], ['km'])), /4\.8 km/);
  assert.match(ansOf(solveOf(theme, 'avgv', [4, 6, 7], ['km'])), /4\.8 km/);
  /* 1人だと 6 日と 12 日 → 2人で 4 日 */
  assert.match(ansOf(solveOf(theme, 'work', [6, 12, ''], ['day'])), /4 日/);
});

test('word1：同じ問題は、何を x としても同じ答えになる', () => {
  const by = (o: string): string => ansOf(solveOf(theme, 'share', [4, 6, 5, 3], ['ame', 'plus', 'minus', o]));
  assert.equal(by('hito'), by('ko'));
  const late = (o: string): string => ansOf(solveOf(theme, 'late', [60, 3, 75, 2], ['late', 'early', o]));
  assert.equal(late('time'), late('dist'));
});

test('word1：解けない入力は、画面に出せる文で断る', () => {
  throwsUser(theme, 'buy1', ['120', '80', '50'], ['apple'], '大きくしてください');
  throwsUser(theme, 'buy1', ['', '80', '500'], ['apple']);
  throwsUser(theme, 'buy1', ['x', '80', '500'], ['apple']);
  throwsUser(theme, 'buy2', ['100', '100', '8', '800'], ['fruit'], 'ちがう値段');
  throwsUser(theme, 'buy2', ['120', '80', '-3', '800'], ['fruit']);
  throwsUser(theme, 'each', ['5', '100', '850', '900'], ['note'], '少なくしてください');
  throwsUser(theme, 'each', ['5', '600', '1000', '500'], ['note'], '大きくしてください');
  throwsUser(theme, 'split', ['100', '1', '0'], ['card', 'up'], '同じ量');
  throwsUser(theme, 'split', ['100', '2', '100'], ['card', 'up'], '小さくしてください');
  throwsUser(theme, 'short', ['4', '100', '4', '80'], ['note', 'minus', 'plus'], 'ちがう数');
  throwsUser(theme, 'same', ['3', '60', '3', '80'], [], 'ちがう冊数');
  throwsUser(theme, 'save', ['3000', '200', '1200', '200'], ['k1'], 'ずっと変わりません');
  throwsUser(theme, 'share', ['4', '6', '4', '3'], ['ame', 'plus', 'minus', 'hito'], 'ちがう個数');
  throwsUser(theme, 'num', ['3', '5', '3', '7'], ['mul', 'plus', 'minus'], 'ちがう倍');
  throwsUser(theme, 'num', ['1', '0', '0', '9'], ['mul', 'plus', 'plus'], '計算が1つも無い');
  throwsUser(theme, 'salt3', ['10', '200', '0', '8'], [], 'ただの水');
  throwsUser(theme, 'salt3', ['10', '200', '100', '28'], [], '食塩そのもの');
  throwsUser(theme, 'age', ['30', '40', '2'], [], '大きくしてください');
  throwsUser(theme, 'age', ['40', '10', '1'], [], '2 以上');
  throwsUser(theme, 'chase', ['10', '60', '60', ''], [], 'ちがう速さ');
  throwsUser(theme, 'chase', ['10', '60', '160', '500'], [], '長くしてください');
  throwsUser(theme, 'pond', ['1200', '70', '70'], ['same'], 'ちがう速さ');
  throwsUser(theme, 'meet', ['1200', '0', '50', '0'], []);
  throwsUser(theme, 'tank', ['40', '3', '10', '3'], ['in', 'in'], 'ちがう数');
  throwsUser(theme, 'clock', ['13'], ['meet']);
  throwsUser(theme, 'price', ['25', '20', '100'], ['pct', 'gain'], '利益も損も出ません');
  throwsUser(theme, 'salt2', ['5', '5', '8', '500'], [], 'ちがう濃度');
  throwsUser(theme, 'salt2', ['5', '10', '5', '500'], [], 'ちがう濃度');
  throwsUser(theme, 'area', ['8', '5', '40'], ['plus'], 'ちがう面積');
  throwsUser(theme, 'pat', ['3'], ['sq'], '4 本');
  throwsUser(theme, 'avg', ['20', '65', '20', '68'], ['all'], '多くしてください');
  throwsUser(theme, 'avg', ['20', '120', '30', '68'], ['girl']);
  throwsUser(theme, 'avgv', ['60', '60', ''], ['m'], 'ちがう速さ');
  throwsUser(theme, 'work', ['6', '12', '6'], ['day'], '短くしてください');
});
