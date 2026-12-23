/* 連立方程式の文章題：答えを、連立方程式を使わずに確かめる。
 *   ・答えの数を、問題の文のとおりに JavaScript で計算しなおして、合うかを見る（エンジンの式や計算は使わない）
 *   ・位を入れかえる・列車が動く・バイクが往復する、などは、じっさいに動かしてみる */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { KitSolution } from '../../src/kit/theme.ts';
import { nodesStr, type Vals } from '../../src/kit/vals.ts';
import { makeTools, seeded } from '../../src/kit/rng.ts';
import { theme } from '../../src/steps/word2/theme.ts';
import { lineText } from '../../src/kit/line.ts';
import { lintSolution } from '../../src/kit/lint.ts';
import { checkTheme, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/* ---- 答えと入力を、ただの数にする ---- */

/** 「12」「−3」「7.5」「15/2」「[15/2]」「2と1/3」→ 数 */
function toNum(s: string): number {
  const t = s.replace(/−/g, '-').replace(/[\u00a0\u2009 "]/g, '');
  const fr = /^(-?)\[?(\d+)\/(\d+)\]?$/.exec(t);
  if (fr) return ((fr[1] ? -1 : 1) * Number(fr[2])) / Number(fr[3]);
  return Number(t);
}
/** 答えの文の、太字（**5 個**）の中の数。太字が無ければ、「x=5」の右辺 */
const numsOf = (a: string): number[] => {
  const bold = [...a.matchAll(/\*\*([^*]+)\*\*/g)].map((m) => m[1]);
  if (bold.length) return bold.map((s) => toNum(/[−-]?\d+(?:\.\d+)?(?:\/\d+)?/.exec(s)?.[0] ?? 'なし'));
  return [...a.matchAll(/[xy]=([^$]+)\$/g)].map((m) => toNum(m[1]));
};
const inputs = (v: Vals): number[] => v.f.map((f) => (f.length ? toNum(nodesStr(f)) : NaN));
const same = (a: number, b: number): boolean => Math.abs(a - b) < 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));
/** 解が、問題に合わなかったときの終わり方か */
const isNone = (s: KitSolution): boolean => s.doneGoal === '解が問題に合うかまで、確かめられた！';
const nat = (...a: number[]): boolean => a.every((n) => Number.isInteger(n) && n > 0);
const pos = (...a: number[]): boolean => a.every((n) => n > 0);
const pm = (s: string, plus: string): number => (s === plus ? 1 : -1);
/** 桁を逆にならべた数 */
const flip = (n: number): number => Number([...String(n)].reverse().join(''));
const digitSum = (n: number): number => [...String(n)].reduce((s, c) => s + Number(c), 0);

/* ---- 型ごとに「答えが、問題の文に合う」 ---- */

type Fit = (f: number[], o: string[], a: number[]) => boolean;
const total2: Fit = ([a, b, c, d, e, f], _, [x, y]) => same(a * x + b * y, c) && same(d * x + e * y, f) && pos(x, y);
const FIT: Record<string, Fit> = {
  buy: ([a, b, n, T], _, [x, y]) => x + y === n && a * x + b * y === T && nat(x, y),
  set: total2,
  fee: total2,
  two: ([s, p, q, N], [g1, g2], [x, y]) => same(x + pm(g1, 'sum') * y, s) && same(p * x + pm(g2, 'sum') * q * y, N) && x > y,
  mul: ([s, k, d], [g, up], [x, y]) => same(x + pm(g, 'sum') * y, s) && same(x - k * y, pm(up, 'up') * d) && x > y,
  div: ([s, k, d], [g], [x, y]) => x + pm(g, 'sum') * y === s && Math.floor(x / y) === k && x % y === d,
  dig: ([s, D], [how, up], [n]) => n >= 10 && n <= 99 && flip(n) - n === pm(up, 'up') * D && (how === 'sum' ? digitSum(n) === s : how === 'mul' ? n % 10 === s * Math.floor(n / 10) : n === s * digitSum(n)),
  dig3: ([m, s, D], [up], [n]) => n >= 100 && n <= 999 && Math.floor(n / 10) % 10 === m && digitSum(n) === s && flip(n) - n === pm(up, 'up') * D,
  age: ([s, n, k], [, g, w], [x, y]) => {
    const t = pm(w, 'after') * n;
    return x + pm(g, 'sum') * y === s && x + t === k * (y + t) && y + t > 0 && nat(x) && y >= 0;
  },
  grid: ([a, c, f, d], _, [x, y]) => {
    /* まん中の数を決めて、4つの列の和が等しいかを見る */
    const S = c + f + d,
      m = S - x - d;
    return same(x + a + y, S) && same(y + m + c, S);
  },
  jan: ([n, p, q, d, S], [up], [x, y]) => {
    let at = 0;
    for (let i = 0; i < x; i++) at += p;
    for (let i = 0; i < y; i++) at -= q;
    return x + y + d === n && at === pm(up, 'up') * S && x >= 0 && y >= 0;
  },
  rect: ([L, d], [how], [x, y]) => same(x + y + x + y, L) && same(x, how === 'times' ? d * y : y + pm(how, 'plus') * d) && pos(x, y),
  share: ([a, b, c, d], [, s, t], [n, m]) => m === a * n + pm(s, 'plus') * b && m === c * n + pm(t, 'plus') * d && nat(n, m),
  seat: ([a, b, c, e, k], _, [x, m]) => {
    /* じっさいに、c 人ずつすわらせる */
    let used = 0,
      last = 0;
    for (let rest = m; rest > 0; rest -= last) {
      last = Math.min(c, rest);
      used++;
    }
    return m === a * x + b && used === x - k && last === e;
  },
  walk: ([L, v1, v2, T, r], [how], [x, y]) => (how === 'dist' ? same(x + y, L) && same(x / v1 + r + y / v2, T) : same(x + r + y, T) && same(v1 * x + v2 * y, L)) && pos(x, y),
  drive: ([L, v1, v2, h, m], _, [x, y]) => same(x + y, L) && same((x / v1 + y / v2) * 60, h * 60 + m) && pos(x, y),
  pass: ([u, d, T1, T2], _, [x, y]) => same(x / u + y / d, T1) && same(y / u + x / d, T2) && pos(x, y),
  pond: ([L, t1, t2], _, [x, y]) => same(x * t1 + y * t1, L) && same(x * t2 - y * t2, L) && pos(x, y),
  meet: ([L, t1, t2], _, [x, y]) => same(x * t1, L - y * t1) && same(x * t2, L + y * t2) && pos(x, y),
  train: ([A, s, B, t], [how], [x, y]) => {
    /* 先頭の位置が y×秒。鉄橋・トンネルの入り口を 0 とする */
    const tail = y * s - x;
    return same(tail, A) && (how === 'out' ? same(y * t - x, B) : same(B / y - x / y, t)) && pos(x, y);
  },
  river: ([D, t1, t2], _, [x, y]) => same(D / (x - y), t1) && same(D / (x + y), t2) && pos(x, y),
  over: ([L, t1, t2], _, [x, y]) => same(x * t1 - y * t1, L) && same(x * t2 + y * t2, L) && pos(x, y),
  ride: ([D, w, v], _, [X, Y]) => {
    /* バイクが X に着く → 引き返して、歩いている Q に会う → 駅へ。P は X から歩く */
    const a = X / v,
      gap = X - w * a,
      b = a + gap / (v + w),
      yy = w * b;
    return same(yy, Y) && same(b + (D - yy) / v, a + (D - X) / w) && 0 < Y && Y < X && X < D;
  },
  pop: ([N, a, b, n], [sa, sb, how, want], [p, q]) => {
    const [ra, rb] = [1 + (pm(sa, 'inc') * a) / 100, 1 + (pm(sb, 'inc') * b) / 100];
    const [x, y] = want === 'last' ? [p, q] : [p / ra, q / rb];
    const now = x * ra + y * rb;
    return same(x + y, N) && same(now, how === 'be' ? n : how === 'more' ? N + n : N - n) && x > 0 && y > 0;
  },
  price: ([N, a, b, P], _, [x, y]) => same(x + y, N) && same(x - (x * a) / 100 + y - (y * b) / 100, P) && nat(x, y),
  cost: ([N, a, b, D], [want], [p, q]) => {
    const [x, y] = want === 'cost' ? [p, q] : [p / (1 + a / 100), q / (1 + b / 100)];
    return same(x + y, N) && same((x * a) / 100 + (y * b) / 100, D) && pos(x, y);
  },
  /* 1つめは2つめより d 円だけ高い（安い） */
  more: ([d, a, b, T], [, up], [x, y]) => x - y === pm(up, 'up') * d && a * x + b * y === T && nat(x, y),
  rate: ([N, a, b, D], _, [x, y]) => x + y === N && same((x * a) / 100 + (y * b) / 100, D) && nat(x, y),
  ave: ([N, a, b, m], _, [x, y]) => x + y === N && same((a * x + b * y) / N, m) && nat(x, y),
  salt: ([a, b, c, W], _, [x, y]) => same(x + y, W) && same((100 * ((x * a) / 100 + (y * b) / 100)) / (x + y), c) && pos(x, y),
  salt2: ([p, q, c, r, s, d], _, [x, y]) => same((p * x + q * y) / (p + q), c) && same((r * x + s * y) / (r + s), d),
  food: ([a, b, c, d, S, U], _, [x, y]) => same((a * x) / 100 + (c * y) / 100, S) && same((b * x) / 100 + (d * y) / 100, U) && pos(x, y),
};

/** 「合わせて n、合計 T」の仲間。入力の順番が型ごとにちがう */
const LEGS: Record<string, [number, number]> = { crane: [2, 4], bug: [6, 8], octo: [8, 10] };
Object.assign(FIT, {
  hand: ([a, b, n, T], _, [x, y]) => x + y === n && a * x + b * y === T && nat(x, y),
  shot: ([a, b, n, T], _, [x, y]) => x + y === n && a * x + b * y === T && nat(x, y),
  crane: ([n, T], [it], [x, y]) => x + y === n && LEGS[it][0] * x + LEGS[it][1] * y === T && nat(x, y),
  grp: ([T, a, b, n], _, [x, y]) => x + y === n && a * x + b * y === T && nat(x, y),
  /* 答えは碁石の数。左は a 個ずつ、右は b 個ずつ置いた回数にもどす */
  sassa: ([T, a, b, n], _, [x, y]) => x + y === T && x % a === 0 && y % b === 0 && x / a + y / b === n && nat(x, y),
  swap: ([a, b, T, D], [d], [x, y]) => a * x + b * y === T && a * y + b * x === T + pm(d, 'up') * D && nat(x, y),
} satisfies Record<string, Fit>);

test('どのレベルの問題も、答えが問題の文に合う', () => {
  const seen = new Set<string>();
  for (let lv = 1; lv <= 4; lv++)
    for (const { v, sol, code } of problems(theme, lv, 300)) {
      const where = `レベル${lv} ?q=${code}`;
      seen.add(v.k);
      assert.ok(!isNone(sol), `${where}：つくった問題に、答えが無い（${sol.answer}）`);
      const a = numsOf(sol.answer);
      assert.ok(a.length && a.every(Number.isFinite), `${where}：答えが読めない ${sol.answer}`);
      assert.ok(FIT[v.k](inputs(v), v.o, a), `${where}：答えが合わない ${sol.answer}`);
    }
  for (const k of theme.kinds) assert.ok(seen.has(k.k), `${k.k}：どのレベルにも出てこない`);
});

test('入力の画面の文の欄と、えらぶ所の数が合っている', () => {
  for (const k of theme.kinds) {
    const f = [...(k.form ?? '').matchAll(/\{(\d)\}/g)].map((m) => Number(m[1])),
      o = [...(k.form ?? '').matchAll(/\{([a-z])\}/g)].map((m) => m[1]);
    assert.deepEqual([...f].sort(), k.f.map((_, i) => i), `${k.k}：欄`);
    assert.deepEqual([...o].sort(), (k.o ?? []).map((_, i) => 'abcd'[i]), `${k.k}：えらぶ所`);
  }
});

test('例は、どれも解けて、答えが問題の文に合う', () => {
  for (const k of theme.kinds)
    for (const v of k.ex) {
      const s = theme.solve(theme.read(v));
      assert.ok(!isNone(s), `${k.k}：例に答えが無い ${s.answer}`);
      assert.ok(FIT[k.k](inputs(v), v.o, numsOf(s.answer)), `${k.k} ${inputs(v)}：${s.answer}`);
    }
});

test('数を順に変えても、答えるか、「あり得ない」と言うか、やさしく断るかの、どれかになる', () => {
  /* 例の数を1つずつ変える。答えたときは、問題の文に合っていること。「あり得ない」と言ったときは、x・y のふつうの答えが無いこと */
  let ok = 0,
    none = 0,
    no = 0;
  for (const k of theme.kinds)
    for (const e of k.ex.slice(0, 1)) {
      const base = inputs(e);
      const sets = (k.o ?? []).reduce<string[][]>((acc, o) => acc.flatMap((s) => o.items.map((it) => [...s, it.v])), [[]]);
      for (const o of sets.slice(0, 12))
        for (let i = 0; i < base.length; i++)
          for (const d of [-1, 1, 7]) {
            const f = base.map((n, j) => (j === i ? n + d : n));
            let sol: KitSolution;
            try {
              sol = solveOf(theme, k.k, f.map(String), o);
            } catch (err) {
              assert.equal((err as Error).constructor.name, 'UserError', `${k.k} ${f} ${o}：${(err as Error).stack}`);
              no++;
              continue;
            }
            if (isNone(sol)) none++;
            else {
              ok++;
              const a = numsOf(sol.answer);
              assert.ok(a.length && a.every(Number.isFinite), `${k.k} ${f} ${o}：答えが読めない ${sol.answer}`);
              assert.ok(FIT[k.k](f, o, a), `${k.k} ${f} ${o}：答えが合わない ${sol.answer}`);
            }
          }
    }
  assert.ok(ok > 100 && none > 100 && no > 3, `解けた ${ok}、あり得ない ${none}、断った ${no}`);
});

test('「あり得ない」と言うのは、ほんとうに答えが無いときだけ', () => {
  /* 小さい数を、ぜんぶためす */
  const all = (k: string, o: string[], f: number[], lim: number): boolean => {
    for (let x = 1; x <= lim; x++) for (let y = 1; y <= lim; y++) if (FIT[k](f, o, [x, y])) return true;
    return false;
  };
  for (let a = 1; a <= 4; a++)
    for (let b = 1; b <= 4; b++)
      for (let n = 3; n <= 7; n++)
        for (let T = 6; T <= 24; T += 3) {
          if (a === b) continue;
          const f = [a, b, n, T];
          assert.equal(!isNone(solveOf(theme, 'shot', f)), all('shot', [], f, 24), `shot ${f}`);
        }
  for (let s = 1; s <= 18; s++)
    for (let D = 9; D <= 81; D += 9)
      for (const up of ['up', 'down']) {
        const hit = Array.from({ length: 90 }, (_, i) => i + 10).filter((n) => n % 10 !== 0 && FIT.dig([s, D], ['sum', up], [n]));
        const sol = solveOf(theme, 'dig', [s, D], ['sum', up]);
        assert.equal(isNone(sol), hit.length === 0, `dig ${s} ${D} ${up}`);
        if (hit.length) assert.deepEqual(numsOf(sol.answer), hit);
      }
});

test('よく知られた問題の答え', () => {
  const eq = (k: string, f: (number | string)[], o: string[], a: number[]): void => assert.deepEqual(numsOf(solveOf(theme, k, f, o).answer), a, k);
  eq('buy', [50, 10, 20, 640], ['coin'], [11, 9]);
  eq('div', [45, 3, 5], ['sum'], [35, 10]);
  eq('dig', [9, 27], ['sum', 'up'], [36]);
  eq('salt', [5, 10, 8, 300], [], [120, 180]);
  eq('salt2', [200, 300, 8, 300, 200, 7], [], [5, 10]);
  eq('train', [400, 30, 760, 50], ['out'], [140, 18]);
  eq('river', [24, 3, 2], [], [10, 2]);
  eq('pop', [300, 5, 4, 6], ['inc', 'dec', 'more', 'last'], [200, 100]);
  eq('pop', [300, 5, 4, 6], ['inc', 'dec', 'more', 'this'], [210, 96]);
  eq('price', [5000, 20, 30, 3700], ['shirt'], [2000, 3000]);
  eq('walk', [1800, 60, 150, 21, 0], ['dist'], [900, 900]);
  eq('more', [60, 3, 2, 680], ['note', 'up'], [160, 100]);
  eq('more', [30, 5, 2, 760], ['note', 'down'], [100, 130]);
});

test('1つに決まらない数や、文とくいちがう数は、わけを言って断る', () => {
  throwsUser(theme, 'buy', ['100', '100', '10', '1000'], ['fruit']);
  throwsUser(theme, 'two', ['10', '2', '2', '20'], ['sum', 'sum'], '1つに決まらない');
  throwsUser(theme, 'share', ['4', '6', '4', '3'], ['candy', 'plus', 'minus'], '人数が決まりません');
  throwsUser(theme, 'seat', ['4', '10', '5', '6', '2'], [], '5 人まで');
  throwsUser(theme, 'walk', ['1800', '60', '60', '21', '0'], ['dist'], 'ちがう速さ');
  throwsUser(theme, 'pass', ['50', '50', '20', '20'], [], 'ちがう速さ');
  throwsUser(theme, 'pop', ['300', '5', '5', '15'], ['inc', 'inc', 'more', 'this'], 'ちがう割合');
  throwsUser(theme, 'price', ['5000', '20', '30', '6000'], ['shirt'], '安く');
  throwsUser(theme, 'salt', ['5', '5', '5', '300'], [], 'ちがう濃度');
  throwsUser(theme, 'salt2', ['100', '200', '8', '200', '400', '9'], [], '重さを変えて');
  throwsUser(theme, 'ride', ['12', '5', '4'], [], '速くしてください');
  throwsUser(theme, 'buy', ['50', '20', '20', '640'], ['coin'], '6種類');
});

/* ---- 見直しで見つけたまちがいを、くり返さないため ---- */

/** 「$x=5$、$y=10$」→ [5, 10] */
const pairOf = (s: string): number[] => [...s.matchAll(/[xy]=([^$]+)\$/g)].map((m) => toNum(m[1].replace(/^-?\[|\]$/g, (z) => (z.startsWith('-') ? '-' : ''))));

test('「解は、どれ？」のまちがいは、正の数の組にする（負の数だと、解かなくても消せてしまう）', () => {
  let n = 0;
  for (const kd of theme.kinds)
    for (const v of kd.ex) {
      const s = theme.solve(theme.read(v));
      const q = s.G.flatMap((g) => g.quiz ?? []).find((z) => z.q === 'この連立方程式の解は、どれ？');
      assert.ok(q, kd.k);
      const ok = pairOf(q.ok);
      assert.ok(ok.length === 2 && ok.every(Number.isFinite), `${kd.k} ${q.ok}`);
      if (!pos(...ok)) continue;
      n++;
      assert.ok(q.ng.length >= 2, kd.k);
      for (const z of q.ng) {
        const p = pairOf(z.a);
        assert.ok(pos(...p), `${kd.k} ${z.a}`);
        assert.ok(!p.every((a, i) => same(a, ok[i])), `${kd.k} まちがいが正解と同じ ${z.a}`);
      }
    }
  assert.ok(n > 60);
});

test('位の数が 0 になるときは、「合う数が無い」ではなく、入れかえられないわけを言う', () => {
  const s = solveOf(theme, 'dig', [9, 81], ['sum', 'down']);
  assert.ok(isNone(s) && /90/.test(s.check ?? '') && !/合う組が無い/.test(s.check ?? ''), s.check);
  const t = solveOf(theme, 'dig3', [4, 9, 495], ['down']);
  assert.ok(isNone(t) && /540/.test(t.check ?? ''), t.check);
});

test('「なぜ？」の例の数が、その問題の答えと同じにならない', () => {
  const whys = (s: KitSolution): string => JSON.stringify(s.S.map((r) => r.why ?? null));
  for (const [x, m, y] of [[3, 5, 2], [2, 5, 3], [1, 5, 4], [4, 5, 1], [4, 0, 1], [2, 7, 5]]) {
    const s = solveOf(theme, 'dig3', [m, x + m + y, 99 * Math.abs(x - y)], [y > x ? 'up' : 'down']);
    assert.deepEqual(numsOf(s.answer), [100 * x + 10 * m + y]);
    assert.ok(!whys(s).includes(`${x}${m}${y}`), `${x}${m}${y}`);
  }
  /* いす 10 脚・生徒 50 人：10 脚の例は使わない */
  const seat = solveOf(theme, 'seat', [4, 10, 6, 2, 1]);
  assert.deepEqual(numsOf(seat.answer), [10, 50]);
  assert.ok(!whys(seat).includes('10 脚') && !whys(seat).includes('10\u00a0脚'));
});

test('分数の答えの「およそ」が、0 にならない', () => {
  for (const kd of theme.kinds)
    for (const v of kd.ex) assert.ok(!/およそ 0[ \u00a0]/.test(theme.solve(theme.read(v)).answer), kd.k);
  const s = solveOf(theme, 'river', ['1', '7', '5']);
  assert.ok(/およそ/.test(s.answer) && !/およそ[ \u00a0]0[ \u00a0]/.test(s.answer), s.answer);
});

test('0 でわる手や、0 のついた文字の項が出ない（水には食塩が無い、など）', () => {
  const ok = (s: KitSolution, at: string): void => {
    /* 画面に出る文字で見る */
    for (const r of s.S) {
      const t = `${r.lines.map(lineText).join(' / ')} | ${r.desc}`;
      assert.ok(!/(^|[^0-9.])0 ?[xy]|両辺を ?\$?0\$? ?でわる|÷ ?0(?![.0-9])/.test(t), `${at}：${t}`);
    }
  };
  const salts = [[0, 12, 9, 400], [15, 0, 6, 300], [0, 8, 5, 200], [20, 0, 5, 100]];
  for (const f of salts) {
    const s = solveOf(theme, 'salt', f);
    assert.ok(FIT.salt(f, [], numsOf(s.answer)), `salt ${f} ${s.answer}`);
    ok(s, `salt ${f}`);
  }
  ok(solveOf(theme, 'food', [0, 50, 10, 60, 50, 195], ['food']), 'food 0 50');
  ok(solveOf(theme, 'food', [20, 50, 0, 60, 50, 195], ['food']), 'food 20 50 0');
  for (const lv of [1, 2, 3, 4])
    for (let i = 0; i < 80; i++) {
      const v = theme.make(lv, makeTools(seeded(`zero/${lv}/${i}`)));
      ok(theme.solve(theme.read(v)), JSON.stringify(v));
    }
});

test('大きい数でも、「なぜ？」の式が、スマホの幅に入る', () => {
  assert.deepEqual(lintSolution(solveOf(theme, 'pass', [50, 78, 4, 200])), []);
  assert.deepEqual(lintSolution(solveOf(theme, 'food', [12, 27, 8, '3.14', 40, 220], ['food'])), []);
});
