/* 比例の利用STEP のテスト。
 * 答えは、解き方とは別の方法（ふつうの小数の計算・道のりをたどる・点を1つずつ数える）で確かめる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rNum, type Vals } from '../../src/kit/vals.ts';
import { theme } from '../../src/steps/propuse/theme.ts';
import { checkTheme, N, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/** 欄に打った数 → ふつうの小数 */
const n = (f: Vals['f'][number]): number => {
  const q = rNum(f, '欄');
  return q.n / q.d;
};
/** 文の中の数を、順に全部取り出す。[a/b] は分数、−は負の数、比例の 2x の x は無視 */
const nums = (s: string): number[] => [...s.replace(/−/g, '-').matchAll(/(-?)\[(-?[\d.]+)\/([\d.]+)\]|-?\d+(?:\.\d+)?/g)].map((m) => (m[2] !== undefined ? ((m[1] ? -1 : 1) * Number(m[2])) / Number(m[3]) : Number(m[0])));
const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b));

/** 答えの文に、正しい数が入っているか。want は、答えの文に出てくるはずの数（順番どおり） */
function same(v: Vals, answer: string, want: number[]): void {
  const got = nums(answer);
  assert.ok(want.length === got.length && want.every((w, i) => near(got[i], w)), `${v.k} ${v.f.map(n).join()} ${v.o.join()}：答え「${answer}」は ${got.join()}、正しくは ${want.join()}`);
}
/** 整数の約数を1つずつ数える */
const countDiv = (a: number): number => {
  let c = 0;
  for (let i = 1; i <= Math.abs(a); i++) if (Number.isInteger(a / i)) c++;
  return c;
};
/** 三角形の面積（座標から、ひもの公式で） */
const shoelace = (p: number[][]): number => Math.abs((p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[2][0] - p[0][0]) * (p[1][1] - p[0][1])) / 2;

/** 型ごとの正しい答え。null のときは、下の special で文を確かめる */
function truth(v: Vals): number[] | null {
  const f = v.f.map((x) => n(x)),
    [a, b, c, d, e] = f,
    o = v.o;
  switch (v.k) {
    /* 比例：1つ分を出してから、かける・わる */
    case 'weight':
      return [o[1] === 'g' ? c / (b / a) : c * (b / a)];
    case 'rate':
    case 'each':
    case 'cook':
      return [o[1] === 'x' ? (b / a) * c : c / (b / a)];
    case 'shadow':
      return [o[0] === 'sh' ? (a / b) * c : c * (b / a)];
    case 'spring':
      /* ちょうど、はかれる重さのはしのときは、計算の丸めでわずかに大きくなるので、余裕をもたせる */
      if ((o[0] === 'x' ? d : d / (b / a)) > c + 1e-9) return null;
      return [o[0] === 'x' ? (b / a) * d : d / (b / a)];
    case 'wait':
      return [(b / a) * c];
    case 'quake':
      return [o[0] === 'x' ? (b / a) * c : c / (b / a)];
    case 'sheet':
      return [((a * a) / b) * c];
    /* 反比例：全体の量を先に出す */
    case 'gear':
    case 'tank':
    case 'speed':
    case 'bal':
    case 'sight':
      return [(a * b) / c];
    case 'work': {
      const q = (a * b) / c;
      return [o[1] === 'y' ? Math.ceil(q - 1e-9) : q];
    }
    /* 進むようす：1つずつ場所をたどる */
    case 'walk': {
      const p = (s: number): number => (s * d >= c ? c : s * d);
      return [Math.abs(p(a) - p(b))];
    }
    case 'arrive': {
      const [s, t] = [Math.min(a, b), Math.max(a, b)];
      if (o[0] === 'diff') return [c / s - c / t];
      if (o[0] === 'rest') return [c - s * (c / t)];
      return null;
    }
    case 'read': {
      const [p, q] = [b / a, d / c];
      return [o[0] === 'v' ? Math.abs(p * e - q * e) : Math.abs(e / p - e / q)];
    }
    case 'wave':
      return [o[0] === 'd' ? c / b - c / a : c / (1 / b - 1 / a)];
    case 'alert':
      return b / a > c ? [b / a - c] : null;
    /* グラフと図形 */
    case 'foot':
      return [o[0] === 'a' ? (o[1] === 'tri' ? a / 2 : a) : o[1] === 'tri' ? 2 * a : a];
    case 'two':
      return [shoelace([[0, 0], [c, a * c], [c, b * c]])];
    case 'tri': {
      const A = [b, a / b],
        B = o[0] === 'x' ? [c, 0] : [0, c];
      return [shoelace([A, B, o[1] === 'abc' ? [-b, -a / b] : [0, 0]])];
    }
    case 'lat':
      return [countDiv(a) * (o[0] === 'all' ? 2 : 1)];
    case 'dotat':
      return d <= (a * b) / 2 + 1e-9 ? [(2 * d) / a / c] : null;
    default:
      return null;
  }
}
/** 答えの文から、単位の cm² の 2 などを取りのぞく */
const clean = (s: string): string => s.replace(/（約[^）]*）/g, '').replace(/'c?m'\^2|c?m²/g, '').replace(/\*\*/g, '');

test('propuse：どのレベルの答えも、別の方法で出した答えと同じ', () => {
  const seen = new Set<string>();
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol } of problems(theme, lv, Math.max(N, 200), 'truth')) {
      seen.add(v.k);
      const w = truth(v);
      if (w) same(v, clean(sol.answer), w);
      else special(v, clean(sol.answer));
    }
  for (const k of theme.kinds) assert.ok(seen.has(k.k), `レベルの問題に、型 ${k.k} が出てこない`);
});

/** 式で答える型・特別な場合 */
function special(v: Vals, ans: string): void {
  const f = v.f.map((x) => n(x)),
    [a, b, c, d, e] = f,
    g = nums(ans),
    has = (x: number): void => assert.ok(g.some((y) => near(x, y)), `${v.k} ${v.f.map(n).join()} ${v.o.join()}：「${ans}」に ${x} が無い`);
  switch (v.k) {
    case 'spring':
      return assert.match(ans, /できない|予想/);
    case 'burn':
    case 'depth':
      if (v.o[0] === 'end') same(v, ans, [a / (c / b)]);
      else [c / b, a / (c / b)].forEach((x) => (x === 1 ? assert.match(ans, /y=x/) : has(x)));
      return;
    case 'watt': {
      /* 秒にそろえてから確かめる。答えは「□分△秒（□秒）」の形もある */
      const s = (a * b * (v.o[0] === 'm' ? 60 : 1)) / c;
      const ok = g.some((x) => near(x, s) || near(x * 60, s)) || (g.length >= 2 && near(g[0] * 60 + g[1], s));
      return assert.ok(ok, `watt ${v.f.map(n).join()}：「${ans}」、正しくは ${s} 秒`);
    }
    case 'abc':
      return has(a);
    case 'gap':
      return gapOk(v, f, g, ans);
    case 'arrive':
      return [a, c / a, b, c / b].forEach(has);
    case 'alert':
      return assert.ok(near(b / a, c) ? /同時/.test(ans) : b / a < c && /間に合わない/.test(ans), `alert ${v.f.map(n).join()}：「${ans}」`);
    case 'cross': {
      if (a * b < 0) return assert.match(ans, /無い/);
      const x = Math.sqrt(b / a);
      return same(v, ans, [x, b / x, -x, -b / x]);
    }
    case 'crossa':
      return has(v.o[0] === 'p' ? a * b * b : a / b / b);
    case 'crossp':
      return [-a, -b].forEach((x) => assert.ok(near(g.at(x === -a ? -2 : -1)!, x), `crossp ${v.f.map(n).join()}：「${ans}」`));
    case 'dot':
      return [(a * c) / 2, b / c, (a * b) / 2].forEach((x, i) => (i === 0 && x === 1 ? undefined : has(x)));
    case 'dotat':
      return assert.match(ans, /なることはない/);
    case 'shift': {
      const X = c + b,
        Y = d - a,
        y = v.o[0] === 'p' ? (Y / X) * (e + b) + a : (X * Y) / (e + b) + a;
      return assert.ok(near(g.at(-1)!, y), `shift ${v.f.map(n).join()}：「${ans}」、正しくは ${y}`);
    }
    case 'chain': {
      const y = v.o[0] === 'p' ? (b / a) * e : (a * b) / e,
        z = v.o[1] === 'p' ? (d / c) * y : (c * d) / y;
      return assert.ok(near(g.at(-1)!, z), `chain ${v.f.map(n).join()}：「${ans}」、正しくは ${z}`);
    }
    default:
      assert.fail(`型 ${v.k} の答えを確かめていない`);
  }
}
/** 差が□m になる時間：1人が着いたあとは、差がちぢまる。たしかに、その時間の差が合うか */
function gapOk(v: Vals, [a, b, L, q]: number[], g: number[], ans: string): void {
  const [s, t] = [Math.min(a, b), Math.max(a, b)],
    max = L - s * (L / t);
  if (q > max + 1e-9) return assert.match(ans, /ない/, `gap ${v.f.map(n).join()}：「${ans}」`);
  const diff = (x: number): number => Math.min(L, t * x) - Math.min(L, s * x);
  assert.ok(g.length > 0 && g.every((x) => near(diff(x), q)), `gap ${v.f.map(n).join()}：「${ans}」、差は ${g.map(diff).join()}`);
}

test('propuse：式の答えが、正しい形で書かれる', () => {
  const has = (k: string, f: (string | number)[], o: string[], ...parts: string[]): void => {
    const s = solveOf(theme, k, f, o).answer;
    for (const p of parts) assert.ok(s.includes(p), `${k} ${f.join()}：「${s}」に「${p}」が無い`);
  };
  /* 教科書の例：y−2 が x＋1 に比例、x＝2 のとき y＝11 → y＝3x＋5 */
  has('shift', [2, 1, 2, 11, 4], ['p'], 'y=3x+5', 'y=17');
  has('crossp', [2, 6], [], 'y=3x', 'y=[12/x]', '(-2", "-6)');
  has('crossa', ['-[2/3]', 6], ['p'], 'a=-24', 'y=-[24/x]');
  has('dot', [6, 10, 2], ['rect'], 'y=6x', '0≦x≦5', '0≦y≦30');
  has('chain', [2, 6, 3, 8, 4], ['p', 'h'], 'z=[8/x]', 'z=2');
  has('chain', [2, 6, 4, 9, 3], ['h', 'h'], 'z=3x', 'z=9');
  has('burn', [120, 5, 15], ['rule'], 'y=3x', '0≦x≦40');
  has('depth', [40, 5, 10], ['rule'], 'y=2x', '0≦x≦20');
  has('arrive', [80, 60, 1200], ['rule'], 'y=80x', '0≦x≦15', 'y=60x', '0≦x≦20');
});

test('propuse：特別な場合', () => {
  const a = (k: string, f: (string | number)[], o: string[] = []): string => solveOf(theme, k, f, o).answer;
  /* 着いたあとの時間（1人は駅で止まっている） */
  assert.deepEqual(nums(a('walk', [80, 60, 1200, 18])), [120]);
  /* 2人とも着いたあとは、差が 0 */
  assert.equal(nums(a('walk', [80, 60, 1200, 25]))[0], 0);
  /* 人数が整数にならない（切り上げる） */
  assert.deepEqual(nums(a('work', [7, 9, 5], ['day', 'y'])), [13]);
  /* 整数の点：1 だけのとき・平方の数・素数・負の数 */
  assert.deepEqual(nums(a('lat', [1], ['all'])), [2]);
  assert.deepEqual(nums(a('lat', [16], ['all'])), [10]);
  assert.deepEqual(nums(a('lat', [7], ['pos'])), [2]);
  assert.deepEqual(nums(a('lat', [-12], ['all'])), [12]);
  /* 負の座標でも、面積は正の数 */
  assert.deepEqual(nums(clean(a('tri', [-12, -3, -5], ['x', 'oab']))), [10]);
  assert.match(a('cross', [2, -8]), /無い/);
});

test('propuse：見直しで見つけたまちがいが、もどっていない', () => {
  const sol = (k: string, f: (string | number)[], o: string[] = []): ReturnType<typeof solveOf> => solveOf(theme, k, f, o);
  const all = (s: unknown): string => JSON.stringify(s);
  /* ちょうど同じ時こく：「20 分は 20 分より前」「もう通りすぎた」と言わない */
  assert.match(sol('walk', [80, 60, 1200, 20]).check!, /ちょうど/);
  assert.doesNotMatch(sol('walk', [80, 60, 1200, 20]).check!, /より前/);
  assert.match(sol('alert', [4, 32, 8]).answer, /同時/);
  assert.doesNotMatch(all(sol('alert', [4, 32, 8])), /通りすぎた|もうS波が着いている/);
  /* 求めるのが速さ・毎分の量のときは、「時速」「毎分」をつける */
  assert.match(sol('speed', [40, 3, 2], ['car', 'y']).answer, /^時速/);
  assert.match(sol('speed', [75, 16, 6], ['walk', 'y']).answer, /^分速/);
  assert.match(sol('tank', [4, 45, 30], ['in', 'y']).answer, /^毎分/);
  /* わりきれない答えには、およその数をそえる */
  assert.match(sol('speed', [60, 20, 70], ['walk', 'x']).answer, /120\/7.*約\$17\.1/);
  /* 「比例？ 反比例？」の例は、わりきれる数でする */
  for (const [n0, s] of [[1200, 'dist'], [1000, 'cost'], [24, 'rect'], [36, 'rect'], [600, 'dist']] as const) assert.doesNotMatch(sol('abc', [n0], [s, 'a']).check!, /\[/, `abc ${n0} ${s}`);
  /* 地震の波は「距離」。「道のり」と「距離」をまぜない */
  assert.doesNotMatch(all(sol('wave', [6, 3, 120], ['d'])), /道のり/);
  assert.doesNotMatch(all(sol('alert', [4, 100, 8])), /道のり/);
  /* 分かっている数と同じ所を聞かれたとき */
  assert.doesNotMatch(sol('wait', [10, 5, 10]).check!, /1\$ 倍/);
});

test('propuse：「やってみる」の、まちがいの選択肢は2つ以上ある', () => {
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol } of problems(theme, lv, 120, 'choices'))
      for (const s of sol.S)
        for (const q of [(s as { quiz?: unknown }).quiz ?? []].flat() as { q: string; ng: unknown[] }[]) assert.ok(q.ng.length >= 2, `${v.k} ${v.f.map(n).join()} ${v.o.join()}：「${q.q}」のまちがいが ${q.ng.length} つしか無い`);
});

test('propuse：正しくない入力は、やさしい文で断る', () => {
  throwsUser(theme, 'weight', ['0', '50', '150'], ['clip', 'g']);
  throwsUser(theme, 'weight', ['20', '', '150'], ['clip', 'g']);
  throwsUser(theme, 'depth', ['30', '4', '36'], ['end'], 'こえています');
  throwsUser(theme, 'gear', ['24.5', '10', '32'], ['t']);
  throwsUser(theme, 'walk', ['80', '80', '1200', '9'], [], '速さが同じ');
  throwsUser(theme, 'walk', ['2000', '60', '1200', '9'], []);
  throwsUser(theme, 'read', ['5', '400', '10', '800', '8'], ['v'], '同じ直線');
  throwsUser(theme, 'cross', ['2', '6'], [], 'きれいになる数');
  throwsUser(theme, 'cross', ['0', '6'], []);
  throwsUser(theme, 'crossp', ['0', '6'], []);
  throwsUser(theme, 'foot', ['-6'], ['a', 'tri'], '0 より大きい');
  throwsUser(theme, 'two', ['2', '2', '4'], [], '同じ');
  throwsUser(theme, 'lat', ['2.5'], ['all']);
  throwsUser(theme, 'shift', ['2', '1', '-1', '11', '4'], ['p'], '0 になります');
  throwsUser(theme, 'shift', ['2', '1', '2', '11', '-1'], ['h'], '0 でわる');
  throwsUser(theme, 'dot', ['0', '10', '2'], ['rect']);
});
