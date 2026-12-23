/* 三平方の定理と立体：答えを、座標・最小値さがしなど、解き方とは別の計算で確かめる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { boxNet, coneNet, tetraNet, tubeNet } from '../../src/steps/pythause/net.ts';
import { theme } from '../../src/steps/pythause/theme.ts';
import { encodeVals } from '../../src/kit/codec.ts';
import { makeTools, seeded } from '../../src/kit/rng.ts';
import { lineText } from '../../src/kit/line.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

type V = [number, number, number];
/** 記法の数（4√{3}'cm'^2、[9√{2}/2]π など）を、ふつうの数にする */
function val(s: string): number {
  let t = s
    .replace(/'[^']*'(\^\d)?/g, '')
    .replace(/√\{([^{}]*)\}/g, '(Math.sqrt($1))')
    .replace(/√(\d+)/g, '(Math.sqrt($1))')
    .replace(/π\^2/g, '(Math.PI**2)')
    .replace(/π/g, '(Math.PI)');
  t = t.replace(/\[([^[\]/]+)\/([^[\]/]+)\]/g, '(($1)/($2))');
  t = t.replace(/(\d|\))\s*(?=\()/g, '$1*').replace(/Math\.sqrt\*/g, 'Math.sqrt').replace(/sqrt\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g, 'sqrt($1)');
  return Number(new Function(`return ${t.replace(/×/g, '*')}`)());
}
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: V): number => Math.sqrt(dot(a, a));
const dist = (a: V, b: V): number => len(sub(a, b));
const lerp = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const mid = (a: V, b: V): V => lerp(a, b, 0.5);
const area = (...p: V[]): number => {
  let s: V = [0, 0, 0];
  for (let i = 1; i + 1 < p.length; i++) {
    const c = cross(sub(p[i], p[0]), sub(p[i + 1], p[0]));
    s = [s[0] + c[0], s[1] + c[1], s[2] + c[2]];
  }
  return len(s) / 2;
};
const vol = (a: V, b: V, c: V, d: V): number => Math.abs(dot(sub(b, a), cross(sub(c, a), sub(d, a)))) / 6;
/** 谷が1つの関数の、いちばん小さい値 */
const least = (f: (t: number) => number): number => {
  let [a, b] = [0, 1];
  for (let i = 0; i < 90; i++) {
    const [x, y] = [a + (b - a) / 3, b - (b - a) / 3];
    if (f(x) < f(y)) b = y;
    else a = x;
  }
  return f((a + b) / 2);
};
const box = (d: number, w: number, h: number): Record<string, V> => ({ A: [0, 0, h], B: [w, 0, h], C: [w, d, h], D: [0, d, h], E: [0, 0, 0], F: [w, 0, 0], G: [w, d, 0], H: [0, d, 0] });
/** 底面（z = 0）の多角形と頂点から、求めるもの */
const cone = (base: V[], o: V, w: string): number => {
  const S = area(...base);
  if (w === 'h') return o[2];
  if (w === 'v') return base.slice(1, -1).reduce((s, _, i) => s + vol(base[0], base[i + 1], base[i + 2], o), 0);
  if (w === 'e') return dist(o, base[0]);
  return S + base.reduce((s, p, i) => s + area(p, base[(i + 1) % base.length], o), 0);
};
const edgeH = (base: V[], c: V, e: number): V => [c[0], c[1], Math.sqrt(e * e - dist(c, base[0]) ** 2)];

function want(v: Vals): number {
  const n = v.f.map((x) => val(nodesStr(x)));
  const [o, w] = v.o;
  const P = (): Record<string, V> => box(n[0], n[1], n[2]);
  switch (v.k) {
    case 'box':
      return dist(P().A, P().G);
    case 'cube':
      return o === 'edge' ? dist(box(n[0], n[0], n[0]).A, box(n[0], n[0], n[0]).G) : n[0] / Math.sqrt(3);
    case 'side': {
      const [x] = [Math.sqrt(n[2] ** 2 - n[0] ** 2 - n[1] ** 2)];
      assert.ok(Math.abs(dist(box(n[0], n[1], x).A, box(n[0], n[1], x).G) - n[2]) < 1e-9);
      return x;
    }
    case 'in': {
      const p = P();
      return o === 'am' ? dist(p.A, mid(p.F, p.G)) : o === 'dm' ? dist(p.D, mid(p.B, p.F)) : dist(mid(p.A, p.B), mid(p.F, p.G));
    }
    case 'pyr': {
      const b: V[] = [[0, 0, 0], [n[0], 0, 0], [n[0], n[0], 0], [0, n[0], 0]];
      const c: V = [n[0] / 2, n[0] / 2, 0];
      return cone(b, o === 'high' ? [c[0], c[1], n[1]] : edgeH(b, c, n[1]), w);
    }
    case 'rpyr': {
      const b: V[] = [[0, 0, 0], [n[1], 0, 0], [n[1], n[0], 0], [0, n[0], 0]];
      return cone(b, edgeH(b, [n[1] / 2, n[0] / 2, 0], n[2]), o);
    }
    case 'tet':
    case 'tpyr': {
      const a = n[0];
      const b: V[] = [[0, 0, 0], [a, 0, 0], [a / 2, (a * Math.sqrt(3)) / 2, 0]];
      return cone(b, edgeH(b, [a / 2, (a * Math.sqrt(3)) / 6, 0], v.k === 'tet' ? a : n[1]), o);
    }
    case 'cone': {
      const r = o === 'lh' ? Math.sqrt(n[0] ** 2 - n[1] ** 2) : o === 'dl' ? n[0] / 2 : n[0];
      const h = o === 'lh' || o === 'rh' ? n[1] : Math.sqrt(n[1] ** 2 - r * r);
      const l = Math.hypot(r, h);
      return w === 'x' ? (o === 'lh' ? r : o === 'rh' ? l : h) : w === 'v' ? (Math.PI * r * r * h) / 3 : Math.PI * r * (r + l);
    }
    case 'fan': {
      const r = (n[0] * n[1]) / 360,
        h = Math.sqrt(n[0] ** 2 - r * r);
      return o === 'h' ? h : (Math.PI * r * r * h) / 3;
    }
    case 'proj': {
      const h = Math.sqrt(n[1] ** 2 - (n[0] / 2) ** 2);
      return ((o === 'circ' ? Math.PI * (n[0] / 2) ** 2 : n[0] ** 2) * h) / 3;
    }
    case 'rope': {
      const p = P();
      const [a, b] = o.toUpperCase();
      return least((t) => dist(p.A, lerp(p[a], p[b], t)) + dist(lerp(p[a], p[b], t), p.G));
    }
    case 'ropem': {
      const p = P();
      return Math.min(...['BF', 'EF', 'BC', 'CD', 'DH', 'EH'].map((e) => least((t) => dist(p.A, lerp(p[e[0]], p[e[1]], t)) + dist(lerp(p[e[0]], p[e[1]], t), p.G))));
    }
    case 'ropet': {
      /* 柱の辺を通る高さを、少しずつ直して、折れ線をいちばん短くする */
      const k = Number(o[1]);
      const z = Array.from({ length: k + 1 }, (_, i) => (i === 0 ? n[1] : i === k ? 0 : n[1] / 2));
      for (let s = 0; s < 400; s++) for (let i = 1; i < k; i++) z[i] = (z[i - 1] + z[i + 1]) / 2;
      return z.slice(1).reduce((s, x, i) => s + Math.hypot(n[0], x - z[i]), 0);
    }
    case 'ropec':
      return Math.hypot(o === 'c' ? n[0] : 2 * Math.PI * n[0], n[1]);
    case 'cone2': {
      const g = (2 * Math.PI * n[0]) / n[1],
        m = o === 'mid' ? n[1] / 2 : n[1];
      return Math.sqrt(n[1] ** 2 + m * m - 2 * n[1] * m * Math.cos(g));
    }
    case 'ropeh': {
      const a = n[0],
        q = Math.sqrt(3) / 2;
      const B: V = [0, 0, 0], C: V = [a, 0, 0], A: V = [a / 2, a * q, 0], D: V = [a / 2, (a * q) / 3, a * Math.sqrt(2 / 3)];
      assert.ok(Math.abs(dist(A, D) - a) < 1e-9);
      return least((t) => dist(A, lerp(B, C, t)) + dist(lerp(B, C, t), D));
    }
    case 'sec': {
      const p = box(n[0], n[0], n[1]);
      if (o === 'tri') return area(p.B, p.D, p.E);
      if (o === 'trap') return area(p.B, p.D, mid(p.E, p.H), mid(p.E, p.F));
      if (o === 'rhom') return area(p.A, mid(p.B, p.F), p.G, mid(p.D, p.H));
      return area(p.A, p.B, p.G, p.H);
    }
    case 'dst': {
      const p = box(n[0], n[0], n[1]);
      const c = cross(sub(p.D, p.B), sub(p.E, p.B));
      return Math.abs(dot(sub(p.A, p.B), c)) / len(c);
    }
    case 'perp': {
      /* 対角線の上の点を動かして、E からの距離がいちばん短い所をさがす */
      const p = P();
      return least((t) => dist(p.E, lerp(p.A, p.G, t)));
    }
    case 'ball': {
      const r = Math.sqrt(n[0] ** 2 - n[1] ** 2);
      return o === 'x' ? r : Math.PI * r * r;
    }
    case 'ballr': {
      const r = Math.hypot(n[0], n[1]);
      return o === 'x' ? r : o === 's' ? 4 * Math.PI * r * r : (4 / 3) * Math.PI * r ** 3;
    }
    case 'cubeball':
      return o === 'a' ? dist([0, 0, 0], [n[0] / 2, n[0] / 2, n[0] / 2]) : (2 * n[0]) / Math.sqrt(3);
    case 'insc': {
      const [r, h] = n;
      if (o === 'out') return least((t) => Math.abs(Math.hypot(r, h - t * 60) - t * 60)) < 1e-6 ? (r * r + h * h) / (2 * h) : NaN;
      /* 中心を上へ動かして、底面と側面からの距離が同じになる所をさがす */
      let [a, b] = [0, h];
      for (let i = 0; i < 80; i++) {
        const x = (a + b) / 2;
        if (((h - x) * r) / Math.hypot(r, h) > x) a = x;
        else b = x;
      }
      return a;
    }
    case 'lad':
      return o === 'l' ? Math.sqrt(n[1] ** 2 - n[0] ** 2) : Math.hypot(n[0], n[1]);
    case 'map':
      return Math.hypot((n[0] * Number(o)) / 100, n[2] - n[1]);
    case 'see':
      return Math.sqrt((Number(o) + n[0] / 1000) ** 2 - Number(o) ** 2);
  }
  throw new Error(`検算が無い型 ${v.k}`);
}
const check = (v: Vals, answer: string, at: string): void => {
  const got = val(mathIn(answer)[0]),
    w = want(v);
  const eps = v.k === 'see' ? 0.0501 : 1e-6 * Math.max(1, w);
  assert.ok(Math.abs(got - w) < eps, `${at}：${w} のはずが ${got}（${answer}）`);
};

test('pythause：どのレベルの答えも、座標などの別の計算と合う', () => {
  for (const lv of [1, 2, 3, 4]) for (const { v, sol, code } of problems(theme, lv)) check(v, sol.answer, `?q=${code}`);
});

test('pythause：入力の例の答えも、別の計算と合う', () => {
  for (const k of theme.kinds) for (const v of k.ex) check(v, theme.solve(theme.read(v)).answer, `${k.k} ${v.f.map(nodesStr).join(',')}`);
});

test('pythause：どのレベルにも、4つ以上の型が出て、同じ問題ばかりにならない', () => {
  for (const lv of [1, 2, 3, 4]) {
    const t = makeTools(seeded(`mix${lv}`));
    const p = Array.from({ length: 60 }, () => theme.make(lv, t));
    assert.ok(new Set(p.map((x) => x.k)).size >= 4, `レベル${lv}の型`);
    const n = new Set(p.map(encodeVals)).size;
    assert.ok(n >= 30, `レベル${lv}の問題の数 ${n}`);
  }
});

test('pythause：教科書・入試の定番が、決まった形の答えになる', () => {
  const T: [string, (string | number)[], string[], string][] = [
    ['box', [3, 4, 5], [], "5√{2}'cm'"],
    ['cube', [5], ['edge'], "5√{3}'cm'"],
    ['pyr', [6, 9], ['edge', 'v'], "36√{7}'cm'^3"],
    ['cone', [3, 5], ['rl', 'v'], "12π'cm'^3"],
    ['cone', [6, 8], ['rh', 's'], "96π'cm'^2"],
    ['tet', [6], ['v'], "18√{2}'cm'^3"],
    ['ropec', [4, '6π'], ['r'], "10π'cm'"],
    ['ropec', [3, 5], ['r'], "√{36π^2+25}'cm'"],
    ['ropec', [3, 8], ['r'], "2√{9π^2+16}'cm'"],
    ['ropec', [2, 4], ['r'], "4√{π^2+1}'cm'"],
    ['cone2', [2, 6], ['all'], "6√{3}'cm'"],
    ['cone2', [2, 6], ['mid'], "3√{7}'cm'"],
    ['cone2', [1, 6], ['mid'], "3√{3}'cm'"],
    ['ropem', [2, 2, 2], [], "2√{5}'cm'"],
    ['sec', [4, 4], ['trap'], "18'cm'^2"],
    ['dst', [6, 6], [], "2√{3}'cm'"],
    ['insc', [4, 2], ['out'], "5'cm'"],
    ['perp', [6, 6, 6], [], "2√{6}'cm'"],
    ['perp', [3, 4, 12], [], "[60/13]'cm'"],
    ['map', [4.8, 0, 500], ['25000'], "1300'm'"],
    ['map', [8, 100, 1100], ['25000'], "1000√{5}'m'"],
    ['cubeball', ['3√3'], ['r'], "6'cm'"],
  ];
  for (const [k, f, o, a] of T) assert.equal(mathIn(solveOf(theme, k, f.map(String), o).answer)[0], a, `${k} ${f.join(',')} ${o.join(',')}`);
});

test('pythause：かけない立体・解けない入力は、わけを言って断る', () => {
  throwsUser(theme, 'box', ['0', '3', '4']);
  throwsUser(theme, 'box', ['', '3', '4']);
  throwsUser(theme, 'side', ['3', '4', '5']);
  throwsUser(theme, 'pyr', ['6', '4'], ['edge', 'h'], '長く');
  throwsUser(theme, 'pyr', ['6', '4'], ['high', 'h']);
  throwsUser(theme, 'cone', ['5', '3'], ['rl', 'v'], '母線');
  throwsUser(theme, 'cone', ['4', '6'], ['lh', 'v'], '母線');
  throwsUser(theme, 'proj', ['8', '4'], ['circ']);
  throwsUser(theme, 'cone2', ['3', '5'], ['all'], '180');
  throwsUser(theme, 'cone2', ['2', '7'], ['all'], '中心角');
  throwsUser(theme, 'ball', ['5', '5'], ['x']);
  throwsUser(theme, 'insc', ['3', '5'], ['in'], '√');
  throwsUser(theme, 'insc', ['4', '4'], ['out']);
  throwsUser(theme, 'lad', ['3', '2'], ['l']);
  throwsUser(theme, 'map', ['4', '300', '200'], ['25000'], '標高');
  throwsUser(theme, 'see', ['0.2'], ['6400']);
});

test('pythause：断る文の長さは、√ のままの数でも言う', () => {
  throwsUser(theme, 'pyr', ['6', '4'], ['edge', 'h'], '3√2 cm（およそ 4.24 cm）');
  throwsUser(theme, 'side', ['3', '4', '5'], [], '対角線 5 cm');
  throwsUser(theme, 'map', ['4', '0', '0'], ['25000'], '高く');
});

/** 「なぜ？」の中の文字を、ぜんぶつなげる */
const whyText = (k: string, f: string[], o: string[], i: number): string => JSON.stringify(solveOf(theme, k, f, o).S.flatMap((s) => (s.why ? [s.why] : []))[i]);
test('pythause：「なぜ？」が、すぐあとの問いの答えを先に見せない', () => {
  /* 1つめの「なぜ？」に、2乗の式を書かない（このあとに「EG を求める式は？」の問いがある） */
  for (const [k, f, o] of [['box', ['2', '3', '6'], []], ['cube', ['6'], ['edge']], ['cube', ['9'], ['diag']], ['in', ['4', '4', '4'], ['am']], ['in', ['3', '4', '6'], ['dm']]] as [string, string[], string[]][]) {
    const s = solveOf(theme, k, f, o).S.find((x) => x.why)!;
    const lines = (s.why!.blocks as { lines?: Parameters<typeof lineText>[0][] }[]).flatMap((b) => b.lines ?? []).map(lineText);
    assert.ok(!lines.some((t) => /²/.test(t)), `${k}：${lines.join(' / ')}`);
  }
  /* 3通りの式をならべた説明は、3つとも求めたあとの「くらべる」所にだけある */
  const m = solveOf(theme, 'ropem', ['2', '4', '3']).S;
  const at = m.findIndex((s) => s.why?.title.includes('3通り'));
  assert.ok(at >= 0 && m.slice(at).every((s) => !/で開く/.test(s.label)), `くらべる説明の場所 ${at}`);
});

test('pythause：言葉が、その図形と合っている', () => {
  const r = JSON.stringify(solveOf(theme, 'rpyr', ['6', '8', '13'], ['h']).S.map((s) => s.why ?? null));
  assert.ok(r.includes('長方形の4つの頂点') && !r.includes('正方形の4つの頂点'));
  assert.ok(whyText('pyr', ['6', '9'], ['edge', 'h'], 0).includes('正方形の4つの頂点'));
  /* ひし形の切り口では、BD は切り口の辺ではない */
  assert.ok(!JSON.stringify(solveOf(theme, 'sec', ['6', '6'], ['rhom'])).includes('切り口の辺 $BD$'));
  /* およその数は ≒ で結ぶ */
  const t = solveOf(theme, 'see', ['450'], ['6400']).S.flatMap((s) => s.lines.map(lineText));
  assert.ok(t.some((x) => /^PQ ≒ √5760\.2 ≒/.test(x)), t.join(' / '));
});

test('pythause：円錐の体積は、2乗を計算してから答えへ進む', () => {
  const t = theme.solve(theme.read(vals('cone', [15, 10], ['lh', 'v']))).S.flatMap((s) => s.lines.map(lineText));
  assert.ok(t.includes('V = 1/3 × 125 × 10 × π'), t.join(' / '));
});

test('pythause：開いた図の上の糸の長さが、本当の比になっている', () => {
  const d = (p: readonly [number, number], q: readonly [number, number]): number => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const near = (a: number, b: number): void => assert.ok(Math.abs(a - b) < 1e-9, `${a} と ${b}`);
  for (const [r, e] of [['bf', [7, 3]], ['ef', [5, 5]], ['bc', [8, 2]]] as const) {
    /* よこ 5・たて 2・高さ 3 */
    const p = boxNet(5, 2, 3, r)(1, 1).p;
    near(d(p.A, p.G), Math.hypot(e[0], e[1]));
  }
  for (const n of [3, 4, 6]) {
    const p = tubeNet(n, 2, 5, 'D')(1, 1).p;
    near(d(p.A, p['D′']), Math.hypot(2 * n, 5));
  }
  const c = coneNet(1, 4, 4)(1, 1).p;
  near(d(c.A, c['A′']), 4 * Math.SQRT2);
  const t = tetraNet()(1, 1).p;
  near(d(t.A, t.D), Math.sqrt(3));
  /* 開いている途中でも、面の形（辺の長さ）は変わらないので、折れ線の長さも変わらない */
  const len = (t: number): number => {
    const q = tubeNet(4, 2, 5, 'E')(t, 0).p;
    return d(q.A, q.E);
  };
  assert.ok(len(1) === 5);
});

test('pythause：円錐の表面積で、たし算をかっこでくくってから π をかけている', () => {
  const t = theme.solve(theme.read(vals('cone', [6, 8], ['rh', 's']))).S.flatMap((s) => s.lines.map(lineText));
  assert.ok(t.includes('= (60 + 36) × π'), t.join(' / '));
});
