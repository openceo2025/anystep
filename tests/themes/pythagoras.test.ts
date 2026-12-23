/* 三平方の定理：答えを、別の計算（座標や、公式のちがう使い方を、ふつうの数で）で確かめる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sameValue } from '../../src/kit/value.ts';
import { nodesStr, type Vals } from '../../src/kit/vals.ts';
import { theme } from '../../src/steps/pythagoras/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/** 記法の式を、JavaScript の式にして計算する（単元の計算は使わない） */
const js = (s: string): number => {
  const v = fn(s)(0);
  assert.ok(Number.isFinite(v), `読めない：${s}`);
  return v;
};
function fn(s: string): (x: number) => number {
  let t = s
    .replace(/'[^']*'(\^\d)?/g, '')
    .replace(/#[a-z]\{([^{}]*)\}/g, '$1')
    .replace(/√\{?(\d+(?:\.\d+)?)\}?/g, '*Math.sqrt($1)')
    .replace(/π/g, '*Math.PI')
    .replace(/−/g, '-')
    .replace(/\^\{?(\d+)\}?/g, '**$1')
    .replace(/×/g, '*');
  for (let i = 0; i < 4; i++) t = t.replace(/\[([^[\]/]*)\/([^[\]/]*)\]/g, '(($1)/($2))');
  /* 前に数が無い ×（√3 や、(√3)/2 の始め）は、消す */
  t = t.replace(/(^|[(+\-/*])\*(?!\*)/g, '$1').replace(/\)\(/g, ')*(');
  return new Function('x', `return ${t}`) as (x: number) => number;
}
/** 答えの文から、数を順にとり出す（「AC=…」は、右がわだけ） */
const nums = (answer: string): number[] =>
  mathIn(answer)
    .filter((m) => !/^['"]|^[A-C]\(|∠|△/.test(m) && /[\d√π]/.test(m) && !/^[A-Z=]+$/.test(m))
    .map((m) => js(m.includes('=') ? m.slice(m.lastIndexOf('=') + 1) : m));
const close = (a: number, b: number): boolean => Math.abs(a - b) < 1e-7 * Math.max(1, Math.abs(b));
/** 3辺の三角形の面積（ヘロンの公式。中学では習わないので、別の計算になる） */
const heron = (a: number, b: number, c: number): number => {
  const s = (a + b + c) / 2;
  return Math.sqrt(s * (s - a) * (s - b) * (s - c));
};
const S2 = Math.SQRT2,
  S3 = Math.sqrt(3),
  rad = (d: number): number => (d * Math.PI) / 180;

/** 型ごとの、答えの数（答えの文に出てくる順） */
function want(v: Vals): number[] | null {
  const raw = v.f.map((x) => nodesStr(x));
  const o = v.o ?? [];
  if (v.k === 'xeq') {
    /* x を細かく動かして、直角三角形になる所をさがす */
    const f = raw.map((s) => fn(s.replace(/(\d)x/g, '$1*x')));
    const out: number[] = [];
    for (let i = 1; i < 400; i++) {
      const x = i / 2,
        L = f.map((g) => g(x));
      if (o[0] === 'third') {
        /* 斜辺が決まっているとき。答えが2組あれば、両方 */
        if (L.every((q) => q > 0) && close(L[0] ** 2 + L[1] ** 2, L[2] ** 2)) out.push(x, ...L);
        continue;
      }
      const [a, b, c] = [...L].sort((p, q) => p - q);
      if (a > 0 && close(a * a + b * b, c * c)) return [x, ...L];
    }
    return out.length ? out : assert.fail('x が見つからない');
  }
  const [a, b, c, d, e, g] = raw.map((s) => js(s.replace(/^-\[/, '-1*[')));
  const hy = Math.hypot(a, b);
  switch (v.k) {
    case 'leg': return [o[0] === 'hyp' ? hy : Math.sqrt(a * a - b * b)];
    case 'grid': return [a * a + b * b, hy];
    case 'sp': {
      const t = o[0].slice(1) === '45' ? [1, 1, S2] : [1, S3, 2]; /* BC, CA, AB */
      const i = o[0] === 'l45' || o[0] === 's30' ? 0 : o[0] === 'm30' ? 1 : 2;
      return t.map((x) => (x * a) / t[i]).filter((_, j) => j !== i);
    }
    case 'std': return o[0] === 'quad' ? [2 * a * S2, a * S2 * S3] : [(a / Math.sin(rad(o[0] === 'tri60' ? 60 : 30))) * Math.sin(rad(45)), (a / Math.sin(rad(o[0] === 'tri60' ? 60 : 30))) * Math.sin(rad(o[0] === 'tri60' ? 75 : 105))];
    case 'ang': return [o[1] === 'area' ? 0.5 * a * b * Math.sin(rad(+o[0])) : Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(rad(+o[0])))];
    case 'rect': return o[0] === 'dia' ? [b * Math.sin(Math.acos(a / b)), a * b * Math.sin(Math.acos(a / b))] : [hy];
    case 'rho': return o[0] === 'dd' ? [Math.hypot(a / 2, b / 2)] : [2 * a * Math.sin(Math.acos(b / 2 / a)), 2 * heron(a, a, b)];
    case 'sq': return o[0] === 'diag' ? [Math.hypot(a, a)] : [a / S2, (a * a) / 2];
    case 'eq': return [a * Math.sin(rad(60)), heron(a, a, a)];
    case 'iso': return [(2 * heron(a, a, b)) / b, heron(a, a, b)];
    case 'trap': {
      const D = Math.abs(a - b),
        h = o[0] === 'iso' ? (2 * heron(c, c, D)) / D : Math.sqrt(c * c - D * D);
      return [h, ((a + b) * h) / 2];
    }
    case 'chord': return o[0] === 'r' ? [b / Math.sin(Math.atan(b / (a / 2)))] : [o[0] === 'ab' ? 2 * a * Math.sin(Math.acos(b / a)) : a * Math.cos(Math.asin(b / 2 / a))];
    case 'tan': return [o[0] === 'pa' ? b * Math.sin(Math.acos(a / b)) : hy];
    case 'ctan': return [c * Math.sin(Math.acos((o[0] === 'ext' ? a - b : a + b) / c))];
    case 'semi': return [a * Math.sin(Math.acos(b / a)), 0.5 * a * b * Math.sin(Math.acos(b / a))];
    case 'bow': return [0.5 * a * a * (rad(+o[0]) - Math.sin(rad(+o[0])))];
    case 'inc': return [o[0] === 'tri' ? (a * b) / (a + b + hy) : a * Math.tan(Math.atan(b / a) / 2)];
    case 'dist': return [Math.hypot(a - c, b - d)];
    case 'ptl': return [Math.abs(b) / Math.hypot(a, 1)];
    case 'para': return [heron(2 * S3 / a, 2 * S3 / a, 2 * S3 / a)];
    case 'spin': {
      const P = [[a, b], [c, d], [e, g]];
      /* 辺の上の点を細かくとって、いちばん近い距離をさがす */
      let r = Infinity;
      for (let i = 0; i < 3; i++) {
        const [p, q] = [P[i], P[(i + 1) % 3]];
        const L = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2;
        const t = Math.min(1, Math.max(0, -(p[0] * (q[0] - p[0]) + p[1] * (q[1] - p[1])) / L));
        r = Math.min(r, Math.hypot(p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])));
      }
      const sg = [0, 1, 2].map((i) => Math.sign(P[i][0] * P[(i + 1) % 3][1] - P[i][1] * P[(i + 1) % 3][0]));
      if (sg.every((x) => x >= 0) || sg.every((x) => x <= 0)) r = 0;
      return [Math.PI * (Math.max(...P.map((p) => p[0] ** 2 + p[1] ** 2)) - r * r)];
    }
    case 'tri3': {
      /* 底辺は BC。高さの足が外に出るときは、いちばん長い辺が底辺になる */
      const out = a * a + b * b < c * c || c * c + b * b < a * a;
      return [(2 * heron(a, b, c)) / (out ? Math.max(a, b, c) : b), heron(a, b, c)];
    }
    case 'fold': {
      if (o[0] === 'dia') {
        /* 対角線で折った C′ を鏡写しで求め、BC′ と AD の交点から */
        const [h, w] = a < b ? [a, b] : [b, a];
        const th = 2 * Math.atan(h / w);
        const ae = h / Math.tan(th);
        return [0.5 * (w - ae) * h];
      }
      const bf = Math.sqrt(b * b - a * a); /* AE は角 DAF の二等分線 */
      return [b * Math.tan(Math.atan2(a, bf) / 2)];
    }
    case 'foldp': return [hy / 2 / Math.cos(Math.atan(b / a))]; /* AF の垂直二等分線と AB の交点 */
    case 'alt': return [a * Math.sin(Math.atan(b / a))];
    case 'simp': return [Math.hypot(a - c, b * (c / a))];
    case 'moon': return o[0] === 'moon' ? [(a * b) / 2] : [a, b, hy].map((x) => (o[0] === 'tri' ? heron(x, x, x) : (Math.PI * (x / 2) ** 2) / 2));
    case 'two':
      /* 座標に置いて、点と点のきょりではかる */
      if (o[0] === 'ht') return [Math.hypot(c, a * Math.sin(Math.acos(b / a)))];
      if (o[0] === 'quad') return [hy * Math.sin(Math.acos(c / hy))];
      return [a * Math.cos(Math.asin((b * Math.sin(Math.acos(c / b))) / a)) - c];
    case 'hexa': return [6 * heron(a, a, a)];
    case 'tetra': return [a * Math.sqrt(2 / 3), a ** 3 / (6 * S2)];
    default: return null; /* inv・spi・pf・shape は、下で別に見る */
  }
}
function check(v: Vals, answer: string, at: string): void {
  const w = want(v);
  if (!w) return;
  let got = nums(answer);
  if (v.k === 'para') {
    const m = /\("?([^,]+), ([^)]+)\)/.exec(answer.replace('"A"', ''))!;
    const a = js(nodesStr(v.f[0]));
    assert.ok(close(js(m[1]), S3 / a) && close(js(m[2]), 3 / a), `${at}：${answer}`);
    got = got.slice(-1);
  }
  assert.equal(got.length, w.length, `${at}：数の個数がちがう ${answer}（${got.join(', ')}）`);
  w.forEach((x, i) => assert.ok(close(got[i], x), `${at}：${answer} は ${got[i]}、別の計算では ${x}`));
}

test('pythagoras：どのレベルの答えも、別の計算と合う（各200問）', () => {
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol, code } of problems(theme, lv, 200, 'ans')) {
      if (v.k === 'inv') {
        const [a, b, c] = v.f.map((x) => js(nodesStr(x))).sort((p, q) => p - q);
        const d = a * a + b * b - c * c;
        assert.match(sol.answer, Math.abs(d) < 1e-9 ? /直角三角形といえる/ : d > 0 ? /鋭角/ : /鈍角/, code);
      } else if (v.k === 'shape') {
        const q = v.f.map((x) => js(nodesStr(x)));
        const P = [[q[0], q[1]], [q[2], q[3]], [q[4], q[5]]];
        const L = [0, 1, 2].map((i) => Math.hypot(P[i][0] - P[(i + 1) % 3][0], P[i][1] - P[(i + 1) % 3][1])).sort((x, y) => x - y);
        const r = close(L[0] ** 2 + L[1] ** 2, L[2] ** 2),
          i = close(L[0], L[1]) || close(L[1], L[2]);
        assert.equal(/90°/.test(sol.answer), r, code);
        assert.equal(/二等辺/.test(sol.answer), i, code);
      } else if (v.k === 'spi') assert.ok(sol.answer.includes(`√{${nodesStr(v.f[0])}}`), code);
      else if (v.k !== 'pf') check(v, sol.answer, `?q=${code}`);
    }
});

test('pythagoras：型の例の答えも、別の計算と合う', () => {
  for (const k of theme.kinds) for (const v of k.ex) check(v, theme.solve(theme.read(v)).answer, `${k.k} ${v.f.map((x) => nodesStr(x)).join(' ')}`);
});

test('pythagoras：まちがいの選択肢に、正しい値がまざっていない', () => {
  for (const lv of [1, 2, 3, 4])
    for (const { sol, code } of problems(theme, lv, 60, 'quiz'))
      for (const g of sol.G) for (const q of g.quiz ?? []) {
        const ok = mathIn(q.ok)[0];
        if (!ok || q.ok !== `$${ok}$`) continue;
        for (const { a: n } of q.ng) {
          const m = mathIn(n)[0];
          if (m && n === `$${m}$`) assert.notEqual(sameValue(ok, m), true, `?q=${code}：${q.q}　${ok} と ${m}`);
        }
      }
});

test('pythagoras：特別な場合', () => {
  const ans = (k: string, f: (string | number)[], o: string[] = []): string => solveOf(theme, k, f, o).answer;
  /* よこ・たてにならぶ2点は、差だけ */
  assert.match(ans('dist', [-4, 2, 3, 2]), /7/);
  assert.match(ans('dist', [1, -3, 1, 5]), /8/);
  /* 半径の等しい2円の外がわの接線は、中心の距離と同じ */
  assert.match(ans('ctan', [3, 3, 8], ['ext']), /AB=8/);
  /* 正三角形・二等辺三角形・直角三角形・鈍角三角形の3辺（底辺の外に足が出るときは、いちばん長い辺が底辺） */
  assert.match(ans('tri3', [6, 6, 6]), /高さ \$3√\{3\}/);
  assert.match(ans('tri3', [5, 6, 5]), /高さ \$4'/);
  assert.match(ans('tri3', [3, 4, 5]), /\[12\/5\]/);
  assert.match(ans('tri3', [13, 4, 15]), /面積 \$24'/);
  /* 解が2つとも合う（3辺が 12−x、…）ことは無くても、負の解は捨てる */
  assert.match(ans('xeq', ['x', 'x+1', 'x+2']), /x=3/);
  /* 斜辺の長さがわかっている（差・和・1辺）。和のときは、答えが2組 */
  assert.match(ans('xeq', ['x', 'x+2', 10], ['third']), /x=6/);
  assert.match(ans('xeq', ['x', 5, 13], ['third']), /x=12/);
  assert.match(ans('xeq', ['x', '14-x', 10], ['third']), /x=6.*のとき.*x=8/);
  /* 小数の辺のたしかめが、丸めた数で「等しい」と言わない */
  assert.match(solveOf(theme, 'sp', ['1.5'], ['h30']).check ?? '', /\[9\/16\].*\[27\/16\]=\[9\/4\]/);
  /* 平方数のうずまきは「およそ」と言わない */
  const sp4 = solveOf(theme, 'spi', [4], ['spi']);
  assert.match(sp4.answer, /=2/);
  assert.doesNotMatch(sp4.check ?? '', /およそ/);
  /* 「〜より長い」とくらべる2つの数が、丸めて同じに見えない */
  for (const [k, f, o] of [['tetra', ['√{2}'], []], ['rect', [1, 100], ['side']], ['bow', ['0.5'], ['60']], ['chord', [100, 1], ['ab']], ['tan', [1, 50], ['pa']]] as [string, (string | number)[], string[]][]) {
    const xs = [...(solveOf(theme, k, f, o).check ?? '').matchAll(/およそ \$([\d.]+)\$|は \$([\d.]+)\$/g)].map((m) => m[1] ?? m[2]);
    assert.equal(new Set(xs).size, xs.length, `${k} ${f.join(' ')}：${xs.join(', ')}`);
  }
  assert.match(ans('xeq', ['x+1', 'x', 'x-1']), /x=4/);
  /* 原点が三角形の中にあれば、穴のあかない円。垂線の足が、ななめの辺の上にあるとき */
  assert.match(ans('spin', [0, 3, -3, -2, 3, -2]), /13π/);
  assert.match(ans('spin', [4, 0, 0, 3, 5, 5]), /1106π\/25/);
  /* 小数は小数のまま、√ や分数の長さも */
  assert.match(ans('leg', ['1.5', 2], ['hyp']), /2\.5/);
  assert.match(ans('leg', ['[5/2]', '[3/2]'], ['leg']), /x=2/);
  assert.match(ans('rect', ['√{2}', '√{7}']), /AC=3/);
  /* 項が2つある長さは、（ ）でくくってから単位をつける */
  assert.match(ans('two', [10, 7, 2], ['in']), /BD=\(√\{55\}-2\)'cm'/);
  assert.match(ans('std', [6], ['tri60']), /BC=\(3√\{2\}\+√\{6\}\)'cm'/);
});

test('pythagoras：解けない入力は、画面に出せる文で断る', () => {
  throwsUser(theme, 'leg', ['3', '5'], ['leg'], '斜辺');
  throwsUser(theme, 'leg', ['0', '5'], ['hyp']);
  throwsUser(theme, 'inv', ['1', '2', '5'], [], '三角形');
  throwsUser(theme, 'spi', ['9'], ['line'], '作図');
  throwsUser(theme, 'iso', ['3', '7']);
  throwsUser(theme, 'trap', ['5', '5', '4'], ['iso'], '台形');
  throwsUser(theme, 'trap', ['2', '10', '3'], ['iso'], '短すぎ');
  throwsUser(theme, 'chord', ['5', '6'], ['ab'], '半径');
  throwsUser(theme, 'rect', ['13', '5'], ['dia'], '対角線');
  throwsUser(theme, 'rho', ['3', '6'], ['sd'], '2倍');
  throwsUser(theme, 'xeq', ['x', 'x+2', '10'], ['max'], '斜辺');
  throwsUser(theme, 'tan', ['5', '4'], ['pa']);
  throwsUser(theme, 'ctan', ['5', '3', '7'], ['int'], '半径の和');
  throwsUser(theme, 'dist', ['1', '2', '1', '2'], [], '同じ場所');
  throwsUser(theme, 'shape', ['0', '0', '1', '1', '3', '3'], [], '一直線');
  throwsUser(theme, 'spin', ['1', '1', '2', '2', '3', '3'], [], '一直線');
  throwsUser(theme, 'ptl', ['0', '3']);
  throwsUser(theme, 'ptl', ['2', '0']);
  throwsUser(theme, 'para', ['-1']);
  throwsUser(theme, 'tri3', ['1', '2', '4']);
  throwsUser(theme, 'fold', ['6', '6'], ['dia'], '正方形');
  throwsUser(theme, 'fold', ['4', '7'], ['ae'], 'BF');
  throwsUser(theme, 'foldp', ['6', '6']);
  throwsUser(theme, 'xeq', ['x', 'x', 'x']);
  throwsUser(theme, 'xeq', ['3', '4', '5'], [], 'x');
  throwsUser(theme, 'simp', ['6', '8', '7']);
  throwsUser(theme, 'inc', ['3', '5'], ['cone'], '母線');
  throwsUser(theme, 'tetra', ['']);
  throwsUser(theme, 'tetra', ['2√{3.14}'], [], '小数第1位');
  throwsUser(theme, 'two', ['5', '13', '9'], ['ht'], '斜辺');
  throwsUser(theme, 'two', ['3', '4', '7'], ['quad'], '四角形');
  throwsUser(theme, 'two', ['10', '17', '6'], ['in'], '辺 BC');
});
