/* 確率：答えを、ここに書いた別の数え方（全部の場合を1つずつ作って数える）で確かめる。解き方の計算は使わない。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Quiz } from '../../src/kit/theme.ts';
import { nodesStr, type Vals } from '../../src/kit/vals.ts';
import { theme } from '../../src/steps/prob/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-9;
/** 記法の数 → JavaScript の数 */
const num = (s: string): number => {
  const m = /^(-?)\[(\d+)\/(\d+)\]$/.exec(s);
  return m ? ((m[1] ? -1 : 1) * Number(m[2])) / Number(m[3]) : Number(s);
};
const D = [1, 2, 3, 4, 5, 6];
const prod = <T,>(...xs: T[][]): T[][] => xs.reduce<T[][]>((acc, x) => acc.flatMap((a) => x.map((y) => [...a, y])), [[]]);
/** 番号のちがう k 個をならべる */
const permute = (n: number, k: number): number[][] => prod(...Array.from({ length: k }, () => Array.from({ length: n }, (_, i) => i))).filter((p) => new Set(p).size === k);
const rate = <T,>(all: T[], f: (x: T) => boolean): number => all.filter(f).length / all.length;
const isP = (v: number): boolean => v > 1 && !Array.from({ length: Math.max(0, v - 2) }, (_, i) => i + 2).some((d) => v % d === 0);
const cond = (c: string, n: number, v: number): boolean =>
  c === 'eq' ? v === n : c === 'ge' ? v >= n : c === 'le' ? v <= n : c === 'mul' ? Number.isInteger(v / n) : c === 'div' ? v !== 0 && Number.isInteger(n / v) : c === 'even' ? [0, 2, 4, 6, 8].includes(v % 10) : c === 'odd' ? [1, 3, 5, 7, 9].includes(v % 10) : isP(v);
const op2: Record<string, (a: number, b: number) => number> = { sum: (a, b) => a + b, dif: (a, b) => Math.abs(a - b), mul: (a, b) => a * b, max: (a, b) => (a > b ? a : b), two: (a, b) => Number(`${a}${b}`) };
/** 2つとり出す、全部のとり出し方（順番つき。同時のときも、順番つきで数えて確率は同じになる） */
const draw = (n: number, mode: string): number[][] => (mode === 'back' ? prod(Array.from({ length: n }, (_, i) => i), Array.from({ length: n }, (_, i) => i)) : permute(n, 2));

/** その問題の答え（数）を、別の方法で求める */
function want(v: Vals): number {
  const f = v.f.map(nodesStr),
    n = f.map(Number),
    o = v.o;
  const two = prod(D, D);
  switch (v.k) {
    case 'die1':
      return rate(D, (x) => cond(o[0], n[0], x));
    case 'card1':
      return rate(Array.from({ length: n[0] }, (_, i) => i + 1), (x) => cond(o[0], n[1], x));
    case 'orand':
      return rate(Array.from({ length: n[0] }, (_, i) => i + 1), (x) => {
        const a = x % n[1] === 0,
          b = x % n[2] === 0;
        return o[0] === 'or' ? a || b : o[0] === 'and' ? a && b : !a && !b;
      });
    case 'lot1':
      return (o[0] === 'win' ? n[1] : n[0] - n[1]) / n[0];
    case 'ball1': {
      const s = 'r'.repeat(n[0]) + 'w'.repeat(n[1]) + 'b'.repeat(n[2]);
      return rate([...s], (c) => (o[0] === 'rw' ? 'rw'.includes(c) : o[0] === 'nr' ? c !== 'r' : c === o[0]));
    }
    case 'trump':
      return { heart: 1 / 4, red: 1 / 2, face: 3 / 13, ace: 1 / 13, num: 1 / 13, hface: 3 / 52, joker: 0 }[o[0]]!;
    case 'even':
      return n[0] === n[1] ? NaN : n[0] / (n[0] + n[1]);
    case 'times':
      return Math.round(n[0] * rate(D, (x) => cond(o[0], n[1], x)));
    case 'inv': {
      const p = num(f[1]),
        all = o[0] === 'all' ? n[0] : o[0] === 'r' ? n[0] / p : n[0] / (1 - p);
      return Math.round(o[1] === 'all' ? all : o[1] === 'r' ? all * p : all * (1 - p));
    }
    case 'notp':
      return 1 - num(f[0]);
    case 'coin':
      return rate(prod(...Array.from({ length: n[0] }, () => ['h', 't'])), (p) => cond(o[1], n[1], p.filter((x) => x === o[0]).length));
    case 'money': {
      const c = f[0].split(',').map(Number);
      return rate(prod(...c.map((x) => [0, x])), (p) => cond(o[0], n[1], p.reduce((a, b) => a + b, 0)));
    }
    case 'rps': {
      /* 0 グー 1 チョキ 2 パー。i が j に勝つ */
      const beat = (i: number, j: number): boolean => (i === 0 && j === 1) || (i === 1 && j === 2) || (i === 2 && j === 0);
      const h = [0, 1, 2];
      return rate(o[0] === 'n2' ? prod(h, h) : prod(h, h, h), (p) => {
        const win = p.map((x, i) => p.some((y) => beat(x, y)) && !p.some((y) => beat(y, x)) && i >= 0),
          k = win.filter(Boolean).length;
        return o[1] === 'draw' ? k === 0 : o[1] === 'dec' ? k > 0 : o[1] === 'solo' ? k === 1 : k === 1 && win[0];
      });
    }
    case 'dots':
      return prod(...Array.from({ length: n[0] }, () => [0, 1])).length;
    case 'dice':
      return rate(two, ([a, b]) => cond(o[1], n[0], op2[o[0]](a, b)));
    case 'dpair':
      return rate(two, ([a, b]) => ({ same: a === b, diff: a !== b, gt: a > b, one: [a, b].includes(n[0]), ge: Math.min(a, b) >= n[0], even: (a * b) % 4 === 0 && a % 2 === 0 && b % 2 === 0, odd: (a * b) % 2 === 1, divi: Number.isInteger(a / b) })[o[0]]!);
    case 'dice3':
      return rate(prod(D, D, D), (p) => cond(o[0], n[0], p[0] + p[1] + p[2]));
    case 'numc': {
      const c = f[0].split(','),
        k = o[0] === 'k2' ? 2 : 3;
      const xs = permute(c.length, k).map((p) => p.map((i) => c[i]).join('')).filter((s) => s[0] !== '0');
      return rate(xs, (s) => cond(o[1], n[1], Number(s)));
    }
    case 'pair': {
      const c = f[0].split(',').map(Number),
        g = (p: number[]): number => p.map((i) => c[i]).reduce((a, b) => (o[1] === 'sum' ? a + b : a * b));
      return rate(o[0] === 'same3' ? permute(c.length, 3) : draw(c.length, o[0]), (p) => cond(o[2], n[1], g(p)));
    }
    case 'ball': {
      const s = 'r'.repeat(n[0]) + 'w'.repeat(n[1]) + 'b'.repeat(n[2]);
      return rate(draw(s.length, o[0]), ([i, j]) => {
        const x = s[i] + s[j];
        return { same: x[0] === x[1], diff: x[0] !== x[1], one: x.includes('r'), rw: x === 'rw' || x === 'wr', rr: x === 'rr', seq: x === 'rw' }[o[1]]!;
      });
    }
    case 'bag2': {
      const A = f[0].split(',').map(Number),
        B = f[1].split(',').map(Number);
      return rate(prod(A, B), ([x, y]) => (o[1] === 'gt' ? x > y : cond(o[1], n[2], o[0] === 'sum' ? x + y : o[0] === 'mul' ? x * y : Number(`${x}${y}`))));
    }
    case 'bball': {
      const A = [...('r'.repeat(n[0]) + 'w'.repeat(n[1]))],
        B = [...('r'.repeat(n[2]) + 'w'.repeat(n[3]))];
      return rate(prod(A, B), (x) => ({ same: x[0] === x[1], diff: x[0] !== x[1], rr: x.join('') === 'rr', one: x.includes('r') })[o[0]]!);
    }
    case 'cdie':
      return rate(prod<string | number>(['h', 't'], D), ([c, d]) => c === o[0] && cond(o[1], n[0], d as number));
    case 'lot2':
      return rate(permute(n[0], 2), (p) => {
        const k = p.filter((i) => i < n[1]).length;
        return o[0] === 'both' ? k === 2 : o[0] === 'just' ? k === 1 : o[0] === 'none' ? k === 0 : k > 0;
      });
    case 'lot': {
      const to = o[1];
      return rate(draw(n[0], o[0]), ([i, j]) => {
        const a = i < n[1],
          b = j < n[1];
        return to === 'first' || to === 'fair' ? a : to === 'second' ? b : to === 'both' ? a && b : to === 'one' ? a || b : !a && !b;
      });
    }
    case 'pick':
      return rate(permute(n[0], 2), ([i, j]) => ({ a: i === 0 || j === 0, ab: i < 2 && j < 2, ac: i === 0, acb: i === 0 && j === 1 })[o[1]]!);
    case 'team':
      return rate(permute(n[0] + n[1], 2), ([i, j]) => {
        const k = (i < n[0] ? 1 : 0) + (j < n[0] ? 1 : 0);
        return o[0] === 'each' ? k === 1 : o[0] === 'both' ? k === 2 : k > 0;
      });
    case 'match':
      return permute(n[0], 2).filter(([i, j]) => i < j).length;
    case 'line':
      return rate(permute(n[0], n[0]), (p) => {
        const s = p.join('');
        return { adj: s.includes('01') || s.includes('10'), first: s.startsWith('0'), end: s.startsWith('0') || s.endsWith('0'), before: s.indexOf('0') < s.indexOf('1') }[o[0]]!;
      });
    case 'xy': {
      const g = (x: number): number =>
        Number(
          new Function(
            'x',
            `return ${f[0]
              .replace(/\[(\d+)\/(\d+)\]/g, '($1/$2)')
              .replace(/([\d)])x/g, '$1*x')
              .replace(/−/g, '-')}`,
          )(x),
        );
      return rate(two, ([a, b]) => (o[0] === 'on' ? near(b, g(a)) : o[0] === 'up' ? b > g(a) + 1e-9 : b < g(a) - 1e-9));
    }
    case 'axb':
      return rate(two, ([a, b]) => (o[0] === 'int' ? Number.isInteger(b / a) : o[0] === 'one' ? b / a === 1 : b / a > 1));
    case 'tri':
      return rate(two, ([a, b]) => {
        const s = [a, b, n[0]].sort((x, y) => x - y);
        return s[0] + s[1] > s[2];
      });
    case 'stick': {
      const c = f[0].split(',').map(Number);
      return rate(permute(c.length, 3), (p) => {
        const s = p.map((i) => c[i]).sort((x, y) => x - y);
        return s[0] + s[1] > s[2];
      });
    }
    case 'area':
      return rate(two, ([a, b]) => cond(o[0], num(f[0]), (a * b) / 2));
    case 'inner': {
      /* 外積の符号で、辺 AB のどちらがわかを見る */
      const [p, q] = n;
      return rate(two, ([a, b]) => {
        const s = (0 - p) * (b - 0) - (q - 0) * (a - p);
        return o[0] === 'in' ? s > 0 : o[0] === 'on' ? s === 0 : s >= 0;
      });
    }
    case 'walk': {
      const N = Number(o[0][1]);
      const go = (k: number): string => {
        let i = 0;
        for (let t = 0; t < k; t++) i = i + 1 === N ? 0 : i + 1;
        return 'abcdef'[i];
      };
      return o[1] === 'd1' ? rate(D, (k) => go(k) === o[2]) : rate(two, ([a, b]) => go(a + b) === o[2]);
    }
    case 'hop': {
      /* となりの頂点を、座標（立方体・正方形は1つの座標だけがちがう）で決める */
      const V: Record<string, string[]> = { tetra: ['0', '1', '2', '3'], square: ['00', '01', '11', '10'], cube: ['000', '010', '110', '100', '001', '011', '111', '101'] };
      const vs = V[o[0]],
        adj = (i: number): number[] => vs.flatMap((w, j) => ([...w].filter((c, k) => c !== vs[i][k]).length === 1 ? [j] : []));
      let at = [0];
      for (let t = 0; t < n[0]; t++) at = at.flatMap(adj);
      return at.filter((i) => 'abcdefgh'[i] === o[1]).length / at.length;
    }
    default:
      return NaN;
  }
}

/** 数で答えない問題（どちらが・公平か・正しいか）の、正しい答えの出だし */
function wantText(v: Vals): string | null {
  const n = v.f.map((x) => Number(nodesStr(x)));
  if (v.k === 'even') return n[0] === n[1] ? '正しい' : '正しくない';
  if (v.k === 'comp') {
    const all = v.o[0] === 'n2' ? prod(D, D) : prod(D, D, D),
      c = (s: number): number => all.filter((p) => p.reduce((a, b) => a + b, 0) === s).length;
    return c(n[0]) === c(n[1]) ? '起こりやすさは同じ' : `和が $${c(n[0]) > c(n[1]) ? n[0] : n[1]}$ のほうが起こりやすい`;
  }
  if (v.k === 'game') return prod(D, D).filter(([a, b]) => cond(v.o[1], n[0], op2[v.o[0]](a, b))).length === 18 ? '公平である' : '公平ではない';
  if (v.k === 'lot' && v.o[1] === 'fair') return 'どちらも同じ';
  return null;
}
function checkOne(v: Vals, answer: string, where: string): void {
  const t = wantText(v);
  if (t) assert.ok(answer.startsWith(t), `${where}：「${t}」のはずが「${answer}」`);
  const w = want(v);
  if (Number.isNaN(w)) return;
  const ms = mathIn(answer),
    got = num(ms[ms.length - 1]);
  assert.ok(near(got, w), `${where}：${w} のはずが ${got}（${answer}）`);
}

test('prob：どのレベルの答えも、全部の場合を数えた答えと合う', () => {
  for (const lv of [1, 2, 3, 4]) for (const { v, sol, code } of problems(theme, lv, 200)) checkOne(v, sol.answer, `?q=${code}`);
});
test('prob：入力の型の例も、別の数え方と合う', () => {
  for (const k of theme.kinds) for (const v of k.ex) checkOne(v, theme.solve(theme.read(v)).answer, `${k.k} ${v.f.map(nodesStr).join()} ${v.o.join()}`);
});
test('prob：全部の選択肢の組で、解けるか、やさしく断る', () => {
  for (const k of theme.kinds) {
    const os = prod(...(k.o ?? []).map((o) => o.items.map((x) => x.v)));
    for (const o of os)
      for (const e of k.ex) {
        const v = { ...e, o };
        try {
          checkOne(v, theme.solve(theme.read(v)).answer, `${k.k} ${v.f.map(nodesStr).join()} ${o.join()}`);
        } catch (x) {
          if ((x as Error).constructor.name !== 'UserError') throw x;
        }
      }
  }
});
test('prob：やってみるの「まちがい」に、正しい答えと等しいものが無い', () => {
  /* 「$[4/6]$」「$8$ 通り」「$4÷2$」のような選択肢を、数にしてくらべる。数にできないものは、文字のままくらべる */
  const val = (t: string): number | string => {
    const m = /^\$([^$]*)\$ ?([^$\d]*)$/.exec(t);
    if (!m || !/^[\d.+\-×÷[\]/()^]+$/.test(m[1])) return t;
    const js = m[1].replace(/\[(\d+)\/(\d+)\]/g, '($1/$2)').replace(/×/g, '*').replace(/÷/g, '/').replace(/\^/g, '**');
    return Number(new Function(`return ${js}`)());
  };
  for (const lv of [1, 2, 3, 4])
    for (const { sol, code } of problems(theme, lv, 80, 'quiz'))
      for (const g of sol.G) {
        for (const q of [g.quiz ?? []].flat() as Quiz[])
          for (const x of q.ng) {
            const [p, w] = [val(q.ok), val(x.a)];
            assert.ok(typeof p === 'number' && typeof w === 'number' ? !near(p, w) : p !== w, `?q=${code}「${q.q}」の「${x.a}」は、正しい答え「${q.ok}」と等しい`);
          }
      }
});
test('prob：約分は、いちばんかんたんな形まで。確率は 0 以上 1 以下', () => {
  const g = (a: number, b: number): number => (b ? g(b, a % b) : a);
  for (const lv of [1, 2, 3, 4])
    for (const { sol, code } of problems(theme, lv, 40, 'reduce')) {
      const m = /^\$\[(\d+)\/(\d+)\]\$$/.exec(sol.answer);
      if (m) {
        assert.equal(g(Number(m[1]), Number(m[2])), 1, code);
        assert.ok(Number(m[1]) <= Number(m[2]), code);
      }
    }
});
test('prob：教科書や入試で、よく出る値', () => {
  const a = (k: string, f: (string | number)[], o: string[] = []): string => solveOf(theme, k, f, o).answer;
  assert.equal(a('die1', [5], ['ge']), '$[1/3]$');
  assert.equal(a('die1', [7], ['ge']), '$0$');
  assert.equal(a('die1', [6], ['le']), '$1$');
  assert.equal(a('coin', [2, 1], ['h', 'eq']), '$[1/2]$');
  assert.equal(a('coin', [3, 1], ['h', 'ge']), '$[7/8]$');
  assert.equal(a('rps', [], ['n3', 'draw']), '$[1/3]$');
  assert.equal(a('dice', [7], ['sum', 'eq']), '$[1/6]$');
  assert.equal(a('dice3', [9], ['eq']), '$[25/216]$');
  assert.equal(a('dice3', [10], ['eq']), '$[1/8]$');
  assert.equal(a('orand', [10, 2, 3], ['or']), '$[7/10]$');
  assert.equal(a('orand', [10, 2, 3], ['and']), '$[1/10]$');
  assert.equal(a('dots', [6], ['dot']), '$64$ 通り');
  assert.equal(a('ball', [3, 2, 0], ['same', 'same']), '$[2/5]$');
  assert.equal(a('numc', ['0,1,2,3', ''], ['k2', 'even']), '$[5/9]$');
  assert.equal(a('inv', [20, '[2/5]'], ['all', 'r']), '赤玉は $8$ 個');
  assert.equal(a('times', [100, 1], ['eq']), 'およそ $17$ 回');
  assert.equal(a('lot2', [5, 2], ['one']), '$[7/10]$');
  assert.equal(a('bag2', ['1,2,3', '2,3,4,5', 5], ['sum', 'eq']), '$[1/4]$');
  assert.equal(a('bball', [2, 1, 1, 2], ['same']), '$[4/9]$');
  assert.equal(a('cdie', [''], ['h', 'even']), '$[1/4]$');
  assert.equal(a('dpair', [''], ['odd']), '$[1/4]$');
});
test('prob：解けない入力は、画面に出せる文で断る', () => {
  const refuse = (k: string, f: (string | number)[], o: string[] = [], part?: string): void => throwsUser(theme, k, f.map(String), o, part);
  refuse('die1', [''], ['ge'], '空');
  refuse('die1', [0], ['mul']);
  refuse('card1', [100, 3], ['mul']);
  refuse('ball1', [0, 1, 0], ['r'], '2個以上');
  refuse('lot1', [10, 12], ['win'], '10本');
  refuse('coin', [5, 2], ['h', 'eq'], '4枚まで');
  refuse('coin', [2, 3], ['h', 'eq'], '2 まで');
  refuse('money', ['10,30', 20], ['ge'], '500');
  refuse('inv', [7, '[2/5]'], ['all', 'r'], '整数になりません');
  refuse('inv', [7, '[7/5]'], ['all', 'r']);
  refuse('inv', [10, '[2/5]'], ['r', 'r'], '同じ');
  refuse('dpair', [7], ['one']);
  refuse('comp', [1, 5], ['n2']);
  refuse('comp', [5, 5], ['n2'], '同じ');
  refuse('numc', ['1,1,2', ''], ['k2', 'even'], '同じ数字');
  refuse('numc', ['1,12,3', ''], ['k2', 'even']);
  refuse('pair', ['1,2', ''], ['same', 'sum', 'even']);
  refuse('ball', [5, 5, 0], ['same', 'same'], '8個まで');
  refuse('ball', [2, 2, 0], ['same', 'seq'], '区別');
  refuse('lot', [5, 5], ['keep', 'first'], '少なく');
  refuse('pick', [5], ['kakari', 'ac'], '区別');
  refuse('bag2', ['1,1,2', '1,2', 3], ['sum', 'eq'], '同じ数');
  refuse('bag2', ['0,1,2', '1,2', 3], ['two', 'mul'], '1 から 9');
  refuse('bag2', ['1,2', '3,4', ''], ['sum', 'eq'], '空');
  refuse('bball', [0, 0, 1, 2], ['same'], 'ふくろ A');
  refuse('bball', [5, 5, 1, 2], ['same'], '6個まで');
  refuse('lot2', [5, 5], ['one'], '少なく');
  refuse('line', [6], ['adj'], '720');
  refuse('xy', ['x^2'], ['on']);
  refuse('stick', ['2,2,3,4'], [], '同じ長さ');
  refuse('area', ['[1/3]'], ['eq'], '0.5');
  refuse('walk', [], ['n3', 'd2', 'e'], 'C');
  refuse('hop', [4], ['tetra', 'a'], '3回');
  refuse('notp', ['1.2'], ['lot'], '1 以下');
});
