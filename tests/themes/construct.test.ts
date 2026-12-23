/* 作図：かいた図の座標を取り出して、作図の手順とは別の方法（垂直・きょり・角度・総当たり）で、答えが正しいかを確かめる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lintVals } from '../../src/kit/lint.ts';
import type { KitSolution } from '../../src/kit/theme.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { theme } from '../../src/steps/construct/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

type P2 = [number, number];
interface E {
  k: string;
  id: string;
  a: P2;
  b: P2;
  p: P2;
  c: P2;
  r: number;
  a0: number;
  a1: number;
}
/** とちゅうで消えた部品もふくめて、図に出てきた部品を id で引けるようにする（あとから出たものを残す） */
function parts(sol: KitSolution): Map<string, E> {
  const m = new Map<string, E>();
  for (const s of sol.S) for (const e of ((s.fig as unknown as { els?: E[] } | undefined)?.els ?? []) as E[]) m.set(e.id, e);
  return m;
}
const n = (v: Vals, i: number): number => Number(nodesStr(v.f[i]).replace('−', '-'));
const sub = (a: P2, b: P2): P2 => [a[0] - b[0], a[1] - b[1]];
const D = (a: P2, b: P2): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
const dot = (a: P2, b: P2): number => a[0] * b[0] + a[1] * b[1];
const cross = (a: P2, b: P2): number => a[0] * b[1] - a[1] * b[0];
/** 点と直線のきょり */
const toLine = (p: P2, a: P2, b: P2): number => Math.abs(cross(sub(b, a), sub(p, a))) / D(a, b);
/** 角 a-o-b（度） */
const angle = (a: P2, o: P2, b: P2): number => (Math.abs(Math.atan2(cross(sub(a, o), sub(b, o)), dot(sub(a, o), sub(b, o)))) * 180) / Math.PI;
const mirror = (p: P2, a: P2, b: P2): P2 => {
  const u = sub(b, a),
    t = dot(sub(p, a), u) / dot(u, u);
  return [2 * (a[0] + t * u[0]) - p[0], 2 * (a[1] + t * u[1]) - p[1]];
};
const turn = (p: P2, o: P2, deg: number): P2 => {
  const t = (deg * Math.PI) / 180,
    [x, y] = sub(p, o);
  return [o[0] + x * Math.cos(t) - y * Math.sin(t), o[1] + x * Math.sin(t) + y * Math.cos(t)];
};

function check(v: Vals, sol: KitSolution, code: string): void {
  const g = parts(sol),
    where = `?q=${code}`;
  const has = (id: string): E => {
    const e = g.get(id);
    assert.ok(e, `${where}：図に ${id} が無い`);
    return e;
  };
  const near = (x: number, y: number, what: string, tol: number = 0.02): void => assert.ok(Math.abs(x - y) <= tol, `${where}：${what}（${x} と ${y}）`);
  const right = (a: P2, b: P2, c: P2, d: P2, what: string): void => near(dot(sub(b, a), sub(d, c)) / (D(a, b) * D(c, d)), 0, `${what} が垂直`, 1e-6);
  const dotOf = (id: string): P2 => has(`p${id}`).p;
  const ring = (e: E): P2[] => e.p as unknown as P2[];
  const T = (): Record<'A' | 'B' | 'C', P2> => ({ A: has('AB').a, B: has('BC').a, C: has('CA').a });
  switch (v.k) {
    case 'pb': {
      const { a, b } = has('AB'),
        l = has('l');
      right(a, b, l.a, l.b, '垂直二等分線');
      near(toLine([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], l.a, l.b), 0, 'まん中を通る');
      if (v.o[0] === 'qua') {
        ['C', 'M', 'D'].forEach((id, i) => near(D(dotOf(id), [a[0] + ((b[0] - a[0]) * (i + 1)) / 4, a[1] + ((b[1] - a[1]) * (i + 1)) / 4]), 0, `4等分の点 ${id}`));
        near(Number(/([\d.]+)'cm'/.exec(sol.answer)?.[1]), n(v, 0) / 4, '1つ分の長さ', 1e-6);
      }
      break;
    }
    case 'ab': {
      const x = has('OA'),
        y = has('OB'),
        l = has('l');
      near(angle(x.b, x.a, y.b), n(v, 0), '角の大きさ');
      near(angle(x.b, x.a, l.b), n(v, 0) / 2, '半分');
      near(angle(y.b, x.a, l.b), n(v, 0) / 2, '半分');
      break;
    }
    case 'pl': {
      const l = has('l'),
        m = has('v');
      right(l.a, l.b, m.a, m.b, '垂線');
      near(toLine(dotOf('P'), m.a, m.b), 0, 'P を通る');
      near(toLine(dotOf('P'), l.a, l.b) > 5 ? 1 : 0, v.o[0] === 'on' ? 0 : 1, 'P は直線の上か外か');
      break;
    }
    case 'len': {
      const [a, b] = [n(v, 0), n(v, 1)],
        want = { sum: a + b, dif: a - b, dbl: 2 * a, mix: 2 * a + b, one: a }[v.o[0] as 'sum'];
      const u = D(has('a').a, has('a').b) / a,
        s = has('ans');
      near(D(s.a, s.b) / u, want, '線分の長さ');
      break;
    }
    case 'ca':
      near(angle(dotOf('P2'), dotOf('O2'), dotOf('Q2')), n(v, 0), 'うつした角');
      break;
    case 'ct': {
      const [B, C, A] = [dotOf('B2'), dotOf('C2'), dotOf('A2')];
      near(D(C, A) / D(B, C), n(v, 1) / n(v, 0), 'CA:BC', 1e-6);
      near(D(A, B) / D(B, C), n(v, 2) / n(v, 0), 'AB:BC', 1e-6);
      break;
    }
    case 'ang': {
      const e = has('gans');
      near(e.a1 - e.a0, n(v, 0), '角の大きさ');
      break;
    }
    case 'reg': {
      const N = { tri: 3, sq: 4, hex: 6, tric: 3, sqc: 4, oct: 8 }[v.o[0] as 'tri'];
      const q = [...g.values()].filter((e) => e.k === 'poly' && ring(e).length === N).map(ring);
      assert.ok(q.length, `${where}：${N}角形が無い`);
      const ok = q.some((r) => r.every((p, i) => Math.abs(D(p, r[(i + 1) % N]) - D(r[0], r[1])) < 0.02 && Math.abs(angle(r[(i + N - 1) % N], p, r[(i + 1) % N]) - (180 * (N - 2)) / N) < 0.02));
      assert.ok(ok, `${where}：正${N}角形になっていない`);
      break;
    }
    case 'tri': {
      const t = T(),
        s = has('ans');
      near(angle(t.A, t.B, t.C), n(v, 0), '∠B', 0.2);
      near(angle(t.B, t.C, t.A), n(v, 1), '∠C', 0.2);
      if (v.o[0] === 'med') near(toLine([(t.B[0] + t.C[0]) / 2, (t.B[1] + t.C[1]) / 2], s.a, s.b), 0, 'BC の中点を通る');
      else {
        const [a, b, c] = v.o[0] === 'bc' ? [t.B, t.C, t.A] : v.o[0] === 'ca' ? [t.C, t.A, t.B] : [t.A, t.B, t.C];
        right(a, b, s.a, s.b, '高さ');
        near(toLine(c, s.a, s.b), 0, '頂点を通る');
        near(D(s.a, s.b), toLine(c, a, b), '高さの長さ');
      }
      break;
    }
    case 'para': {
      const l = has('l'),
        s = has('ans');
      near(cross(sub(l.b, l.a), sub(s.b, s.a)) / (D(l.a, l.b) * D(s.a, s.b)), 0, '平行', 1e-6);
      near(toLine(dotOf('P'), s.a, s.b), 0, 'P を通る');
      break;
    }
    case 'two': {
      const [a, b, q] = [n(v, 0), n(v, 1), n(v, 2)],
        want = { per: 2 * a + 2 * b, pm: q / 2, qb: b }[v.o[0] as 'per'];
      const got = Number(/([\d.]+)'cm'/.exec(mathIn(sol.answer).at(-1) ?? '')?.[1]);
      near(got, want, '長さの答え', 0.006);
      near(D(dotOf('P'), dotOf('Q')) / has('ca').r, q / a, '図の PQ', 1e-6);
      break;
    }
    case 'onl': {
      const l = has('l'),
        [A, B, P] = [dotOf('A'), dotOf('B'), dotOf('P')];
      near(D(A, P), D(B, P), 'AP=BP');
      near(toLine(P, l.a, l.b), 0, 'P は ℓ の上');
      near(toLine(A, l.a, l.b) / toLine(B, l.a, l.b), Math.abs(n(v, 0) / n(v, 1)), 'ℓ までのきょりの比', 1e-6);
      break;
    }
    case 'pt': {
      const t = T(),
        P = dotOf('P');
      const line = (s: string): [P2, P2] => [t[s[0] as 'A'], t[s[1] as 'A']];
      for (const c of v.o) {
        const i = t[c[1].toUpperCase() as 'A'];
        if (c[0] === 'e') near(D(P, i), D(P, t[c[2].toUpperCase() as 'A']), `条件 ${c}`);
        else if (c[0] === 'l') near(toLine(P, ...line(c.slice(1).toUpperCase())), 0, `条件 ${c}`);
        else if (c[0] === 'r') near(D(P, i), D(i, t.A), `条件 ${c}`);
        else {
          const [x, y] = Object.values(t).filter((q) => q !== i);
          if (c[0] === 'p') right(i, P, x, y, `条件 ${c}`);
          else {
            near(toLine(P, i, x), toLine(P, i, y), `条件 ${c}`);
            near(angle(x, i, P) + angle(P, i, y), angle(x, i, y), `条件 ${c}：角の内がわ`);
          }
        }
      }
      break;
    }
    case 'cen':
      near(D(dotOf('O'), has('c').c), 0, '円の中心');
      break;
    case 'c3': {
      const t = T(),
        c = has('ans0');
      near(angle(t.A, t.B, t.C), n(v, 0), '∠B');
      near(angle(t.B, t.C, t.A), n(v, 1), '∠C');
      if (v.o[0] === 'out') for (const q of Object.values(t)) near(D(q, c.c), c.r, '頂点を通る');
      else for (const [a, b] of [[t.A, t.B], [t.B, t.C], [t.C, t.A]] as const) near(toLine(c.c, a, b), c.r, '辺に接する');
      break;
    }
    case 'rotc': {
      const a = ring(has('t1')),
        b = ring(has('t2')),
        O = dotOf('O');
      a.forEach((p, i) => near(D(turn(p, O, v.o[0] === 'l' ? n(v, 0) : -n(v, 0)), b[i]), 0, '回すと重なる'));
      break;
    }
    case 'axis': {
      const a = ring(has('t1')),
        b = ring(has('t2')),
        s = has('ans');
      a.forEach((p, i) => near(D(mirror(p, s.a, s.b), b[i]), 0, '折ると重なる'));
      const t = (Math.atan2(s.b[1] - s.a[1], s.b[0] - s.a[0]) * 180) / Math.PI;
      near(Math.abs(Math.sin(((t - n(v, 0)) * Math.PI) / 180)), 0, '軸のかたむき', 1e-6);
      break;
    }
    case 'tan': {
      const s = has('ans'),
        c = has('c');
      near(toLine(c.c, s.a, s.b), c.r, '中心から接線までのきょりは半径');
      near(toLine(dotOf('P'), s.a, s.b), 0, 'P を通る');
      near(D(turn([c.c[0] + c.r, c.c[1]], c.c, n(v, 1)), dotOf('P')), 0, 'P の向き');
      break;
    }
    case 'tq': {
      /* 図の座標から角をはかって、答えの数とくらべる */
      const q = { O: dotOf('O'), P: dotOf('P'), A: dotOf('A'), B: dotOf('B') };
      const meas = (s: string): number => angle(q[s[0].toUpperCase() as 'A'], q[s[1].toUpperCase() as 'A'], q[s[2].toUpperCase() as 'A']);
      near(meas(v.o[0]), n(v, 0), '図の、分かっている角');
      const got = Number(/=([\d.]+)°/.exec(mathIn(sol.answer)[0])?.[1]);
      near(meas(v.o[1]), got, '答えの角');
      right(q.O, q.A, q.A, q.P, 'OA と PA');
      break;
    }
    case 'tc': {
      const l = has('l'),
        c = has('ans0');
      near(D(c.c, dotOf('O')), 0, '中心は O');
      near(toLine(c.c, l.a, l.b), c.r, 'ℓ に接する');
      break;
    }
    case 'far': {
      /* 円周の点を1°ずつぜんぶ調べて、いちばん遠い（近い）点が P と同じか、きょりの数も合うか */
      const l = has('l'),
        c = has('c'),
        P = dotOf('P');
      near(D(c.c, P), c.r, 'P は円周の上');
      const all = Array.from({ length: 360 }, (_, d) => toLine([c.c[0] + c.r * Math.cos((d * Math.PI) / 180), c.c[1] + c.r * Math.sin((d * Math.PI) / 180)], l.a, l.b));
      const best = v.o[0] === 'far' ? Math.max(...all) : Math.min(...all);
      near(toLine(P, l.a, l.b), best, 'いちばん遠い（近い）');
      near(best / c.r, (n(v, 1) + (v.o[0] === 'far' ? 1 : -1) * n(v, 0)) / n(v, 0), '図の割合', 1e-6);
      break;
    }
    case 'tp': {
      const l = has('l'),
        c = has('ans0'),
        [P, A] = [dotOf('P'), dotOf('A')];
      near(toLine(c.c, l.a, l.b), c.r, 'ℓ に接する');
      near(D(c.c, P), c.r, 'P を通る');
      near(D(c.c, A), c.r, 'A を通る');
      near((A[0] - P[0]) / (A[1] - P[1]), n(v, 0) / n(v, 1), 'A の位置', 1e-6);
      break;
    }
    case 'ta': {
      const [x, y, c] = [has('ox'), has('oy'), has('ans0')];
      near(angle(x.b, x.a, y.b), n(v, 0), '∠XOY');
      near(toLine(c.c, x.a, x.b), c.r, 'OX に接する');
      near(toLine(c.c, y.a, y.b), c.r, 'OY に接する');
      near(D(c.c, dotOf('P')), c.r, 'P が接点');
      break;
    }
    case 'fold': {
      const [A, B, C, Q] = ring(has('paper')),
        s = has('ans'),
        m: P2 = [(A[0] + Q[0]) / 2, (A[1] + Q[1]) / 2];
      near(D(A, B) / D(B, C), n(v, 0) / n(v, 1), 'たてと横の比', 1e-6);
      const f = (p: P2): P2 => mirror(p, s.a, s.b);
      if (v.o[0] === 'ac') near(D(f(A), C), 0, 'A が C に重なる');
      if (v.o[0] === 'ab') near(D(f(A), B), 0, 'A が B に重なる');
      if (v.o[0] === 'bm') near(D(f(B), m), 0, 'B が M に重なる');
      if (v.o[0] === 'e1') (near(D(f(B), B), 0, 'B は動かない'), near(toLine(f(A), B, C), 0, 'BA が BC に重なる'), near(D(f(A), C) < D(A, C) ? 0 : 1, 0, 'BC の側'));
      if (v.o[0] === 'e2') (near(D(f(C), C), 0, 'C は動かない'), near(toLine(f(B), C, A), 0, 'CB が CA に重なる'), assert.ok(D(f(B), A) < D(C, A), where));
      /* 折り目の両はしは、紙のふちにある */
      for (const e of [s.a, s.b]) near(Math.min(toLine(e, A, B), toLine(e, B, C), toLine(e, C, Q), toLine(e, Q, A)), 0, '折り目のはし');
      break;
    }
    case 'short': {
      const l = has('l'),
        [A, B, P] = [dotOf('A'), dotOf('B'), dotOf('P')],
        len = (q: P2): number => D(A, q) + D(q, B);
      near(toLine(P, l.a, l.b), 0, 'P は ℓ の上');
      for (let i = 0; i <= 400; i++) {
        const q: P2 = [l.a[0] + ((l.b[0] - l.a[0]) * i) / 400, l.a[1] + ((l.b[1] - l.a[1]) * i) / 400];
        assert.ok(len(q) >= len(P) - 1e-6, `${where}：もっと短い道がある`);
      }
      break;
    }
    case 'shorttwo': {
      const [x, y] = [has('ox'), has('oy')],
        A = dotOf('A'),
        B = v.o[0] === 'ab' ? dotOf('B') : A,
        [P, Q] = [dotOf('P'), dotOf('Q')];
      const len = (p: P2, q: P2): number => D(A, p) + D(p, q) + D(q, B);
      near(toLine(P, x.a, x.b), 0, 'P は OX の上');
      near(toLine(Q, y.a, y.b), 0, 'Q は OY の上');
      const pick = (e: E, t: number): P2 => [e.a[0] + (e.b[0] - e.a[0]) * t, e.a[1] + (e.b[1] - e.a[1]) * t];
      for (let i = 0; i <= 60; i++) for (let j = 0; j <= 60; j++) assert.ok(len(pick(x, i / 60), pick(y, j / 60)) >= len(P, Q) - 1e-6, `${where}：もっと短い道がある`);
      break;
    }
    default:
      assert.fail(`${v.k} の確かめが無い`);
  }
}

for (const lv of [1, 2, 3, 4])
  test(`construct：レベル${lv} の作図が、別の方法で見ても正しい`, () => {
    for (const { v, sol, code } of problems(theme, lv, 200, 'geo')) check(v, sol, code);
  });

test('construct：えらべる型と欄の組み合わせが、どれも正しくかける', () => {
  for (const k of theme.kinds)
    for (const ex of k.ex) {
      const lists = (k.o ?? []).map((g) => g.items.map((i) => i.v));
      const all = lists.reduce<string[][]>((s, l) => s.flatMap((a) => l.map((b) => [...a, b])), [[]]);
      for (const o of all) {
        const v: Vals = { ...ex, o };
        let sol: KitSolution;
        try {
          sol = theme.solve(theme.read(v));
        } catch (e) {
          assert.equal((e as Error).name === 'UserError' || (e as Error).constructor.name === 'UserError', true, `${k.k} ${o.join()}：${String(e)}`);
          continue;
        }
        check(v, sol, `${k.k}/${o.join()}`);
        const bad = lintVals(theme, v).problems;
        assert.deepEqual(bad, [], `${k.k} ${o.join()}`);
      }
    }
});

test('construct：7.5° きざみの角は、どれも作図できる', () => {
  for (let d = 15; d <= 165; d += 7.5)
    for (const o of ['a', 'b']) {
      const v = vals('ang', [String(d)], [o]);
      let sol: KitSolution | undefined;
      try {
        sol = theme.solve(theme.read(v));
      } catch (e) {
        assert.equal((e as Error).constructor.name, 'UserError', `${d}° ${o}：${String(e)}`);
        assert.equal(o, 'b', `${d}° がつくれない`);
      }
      if (sol) check(v, sol, `ang/${d}/${o}`);
    }
});

test('construct：接線と角度', () => {
  for (const [g, x, q, a] of [
    ['apb', 50, 'aob', 130],
    ['aob', 124, 'apb', 56],
    ['apo', 35, 'aop', 55],
    ['apb', 48, 'aop', 66],
    ['aob', 130, 'apo', 25],
  ] as const)
    assert.ok(mathIn(solveOf(theme, 'tq', [x], [g, q]).answer)[0].endsWith(`=${a}°`), `${g}=${x} → ${q}=${a}`);
});

test('construct：かけない入力は、画面に出せる文で断る', () => {
  throwsUser(theme, 'pb', [''], ['bis', 'h']);
  throwsUser(theme, 'pb', ['0'], ['bis', 'h']);
  throwsUser(theme, 'ang', ['50'], ['a'], '7.5°');
  throwsUser(theme, 'ct', ['9', '3', '4'], [], '三角形ができません');
  throwsUser(theme, 'tri', ['120', '70'], ['bc']);
  throwsUser(theme, 'onl', ['3', '5', '0'], [], '交わる点がありません');
  throwsUser(theme, 'pt', ['60', '60'], ['lab', 'lbc'], '頂点');
  throwsUser(theme, 'pt', ['60', '60'], ['eab', 'eab'], '同じ条件');
  throwsUser(theme, 'pt', ['60', '60'], ['ebc', 'ba'], '重なって');
  throwsUser(theme, 'tq', ['200'], ['apb', 'aob']);
  throwsUser(theme, 'tq', ['50'], ['apb', 'apb'], '同じ');
  throwsUser(theme, 'tp', ['4', '0']);
  throwsUser(theme, 'short', ['0', '3', '5']);
  throwsUser(theme, 'shorttwo', ['100'], ['ab'], '頂点O');
  throwsUser(theme, 'fold', ['2', '30'], ['ac'], '細長く');
});

test('construct：線が重なる特別な形では、正しい線を「まちがい」の選択肢にしない', () => {
  const ngs = (k: string, f: string[], o: string[]): string[] => solveOf(theme, k, f, o).G.flatMap((g) => (g.quiz ?? []).flatMap((q) => q.ng.map((x) => x.a)));
  /* 二等辺三角形では、頂角の二等分線・底辺の垂直二等分線・頂点からの垂線が、1本の線になる */
  assert.ok(!ngs('pt', ['40', '70'], ['bb', 'lca']).some((x) => x.includes('線分 $AC$ の垂直二等分線')));
  assert.ok(!ngs('c3', ['40', '70'], ['in']).some((x) => x.includes('線分 $CA$ の垂直二等分線')));
  assert.ok(!ngs('tri', ['70', '70'], ['bc']).some((x) => x.includes('二等分線')));
  /* 正方形では、対角線が、折り目そのものになる */
  assert.ok(!ngs('fold', ['7', '7'], ['ac']).some((x) => x.includes('$BD$')));
  assert.ok(!ngs('fold', ['7', '7'], ['e1']).some((x) => x.includes('$BD$') || x.includes('線分 $AC$')));
  /* A と B が ℓ から同じきょりなら、垂直二等分線でも同じ点になる */
  assert.ok(!ngs('short', ['4', '4', '6'], []).some((x) => x.includes('垂直二等分線')));
  /* 直角三角形では、直角と向かい合う辺が、3点を通る円の直径になる */
  assert.ok(!ngs('c3', ['50', '90'], ['out']).includes('$AB$ の半分'));
  assert.ok(ngs('c3', ['50', '70'], ['out']).includes('$AB$ の半分'));
  /* 180° の回転では、AA′ のまん中が、本当に中心になる */
  assert.ok(!ngs('rotc', ['180'], ['l']).some((x) => x.includes('$AA′$ の交点')));
  /* 弧と弧の交点が答えになる組み合わせ */
  assert.ok(!ngs('pt', ['60', '50'], ['rb', 'rc']).some((x) => x.includes('弧と弧の交点')));
});

test('construct：はじめの行が、すぐあとの問いの答えを、先に言っていない', () => {
  /* はじめの行・説明と、最初の問いの正解をくらべる。答えの中の「決め手の言葉」が、はじめの行にあってはいけない */
  const KEY = ['垂直二等分線', '二等分線', '垂線', '垂直', '折り返', '対称な点', '$90°$', 'まん中', '中点'];
  for (const lv of [1, 2, 3, 4])
    for (const { sol, code } of problems(theme, lv, 120, 'leak')) {
      const first = sol.G.find((g) => g.quiz?.length)?.quiz?.[0];
      if (!first) continue;
      const s0 = sol.S[0] as unknown as { desc: string; line?: unknown; lines?: unknown; why?: { title?: string; rule?: string } };
      const said = s0.desc + JSON.stringify(s0.line ?? s0.lines ?? '') + (s0.why?.title ?? '') + (s0.why?.rule ?? '');
      for (const w of KEY) if (first.ok.includes(w) && !(first.q ?? '').includes(w)) assert.ok(!said.includes(w), `?q=${code}：はじめの行に、答えの「${w}」がある（${first.q}）`);
    }
});

test('construct：答えの点に、弧の交点が重ならない', () => {
  for (const lv of [3, 4])
    for (const { v, sol, code } of problems(theme, lv, 200, 'avoid')) {
      const id = ({ onl: 'pP', pt: 'pP', cen: 'pO', c3: v.o[0] === 'in' ? 'pI' : 'pO', rotc: 'pO' } as Record<string, string>)[v.k];
      const g = parts(sol),
        ans = id && g.get(id);
      if (!ans) continue;
      for (const [k, e] of g) if (/^p(k\d|pb)[PQE]$/.test(k)) assert.ok(D(e.p, ans.p) > 14, `?q=${code}：${k} が答えの点に近い（${D(e.p, ans.p)}）`);
    }
});
