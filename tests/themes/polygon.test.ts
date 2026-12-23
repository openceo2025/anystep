/* 多角形の角：答えを、公式を使わない別の方法（座標で図をかいて角をはかる・数えあげる・順に当てはめる）で確かめる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nodesStr, type Vals } from '../../src/kit/vals.ts';
import { tanGon } from '../../src/steps/polygon/figs.ts';
import { theme } from '../../src/steps/polygon/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/* ---- 図をかいて、角をはかる道具（単元の計算は使わない） ---- */

type P = [number, number];
const D = Math.PI / 180;
/** ∠aob（0°〜180°） */
function measure(a: P, o: P, b: P): number {
  const u = [a[0] - o[0], a[1] - o[1]],
    v = [b[0] - o[0], b[1] - o[1]];
  return Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1])) / D;
}
/** 円の上に、ばらばらの間かくで点をとった n 角形（へこみがない） */
const bumpy = (n: number): P[] => {
  const w = Array.from({ length: n }, (_, i) => 1 + 0.35 * Math.sin(i * 2.3 + n));
  const s = w.reduce((a, b) => a + b, 0);
  let d = 0;
  return w.map((x) => {
    d += (x / s) * 360;
    return [Math.cos(d * D), Math.sin(d * D)];
  });
};
const inner = (ps: P[]): number[] => ps.map((p, i) => measure(ps[(i + ps.length - 1) % ps.length], p, ps[(i + 1) % ps.length]));
const sum = (a: number[]): number => a.reduce((x, y) => x + y, 0);
const innerSum = (n: number): number => sum(inner(bumpy(n)));
/** 1辺が 1 の正 n 角形。O から向き d へ進んで、s（1 か −1）の側にかく */
function regular(o: P, d: number, n: number, s: 1 | -1): P[] {
  const out: P[] = [];
  let p = o,
    a = d;
  for (let i = 0; i < n; i++) {
    out.push(p);
    p = [p[0] + Math.cos(a * D), p[1] + Math.sin(a * D)];
    a += (s * 360) / n;
  }
  return out;
}
const cross = (a: P, da: number, b: P, db: number): P => {
  /* a から向き da、b から向き db の線の交点 */
  const [ux, uy, vx, vy] = [Math.cos(da * D), Math.sin(da * D), Math.cos(db * D), Math.sin(db * D)];
  const t = ((b[0] - a[0]) * vy - (b[1] - a[1]) * vx) / (ux * vy - uy * vx);
  return [a[0] + ux * t, a[1] + uy * t];
};
const toward = (a: P, b: P): number => Math.atan2(b[1] - a[1], b[0] - a[0]) / D;
/** 条件に合う角の数を、3 から順にさがす。無ければ 0 */
const seek = (f: (n: number) => boolean): number => {
  for (let n = 3; n <= 120; n++) if (f(n)) return n;
  return 0;
};
/** 対角線を1本ずつ数える */
function diagonals(n: number): { all: number; one: number } {
  let all = 0,
    one = 0;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      if (j - i !== 1 && j - i !== n - 1) {
        all++;
        if (i === 0) one++;
      }
  return { all, one };
}
const DIG = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const kanji = (n: number): string => (n === 100 ? '百' : `${n >= 20 ? DIG[Math.floor(n / 10)] : ''}${n >= 10 ? '十' : ''}${DIG[n % 10]}`);
const gon = (n: number): string => `${kanji(n)}角形`;
const reg = (n: number): string => (n === 4 ? '正方形' : `正${gon(n)}`);

/** 答えの中の数（分数 [a/b] も読む） */
function numOf(ans: string): number {
  const m = /(?:\[(\d+)\/(\d+)\]|(\d+(?:\.\d+)?))(?=\)?(?:[°"]|$))/.exec(mathIn(ans)[0] ?? '');
  assert.ok(m, `答えから数を読めない：${ans}`);
  return m[1] ? Number(m[1]) / Number(m[2]) : Number(m[3]);
}
/** 選択肢が「数だけの式」なら、その値。文字や = が入っていれば null */
function valueOf(s: string): number | null {
  const m = /^\$([^$]+)\$$/.exec(s);
  if (!m) return null;
  const e = m[1].replace(/°/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/\[(\d+)\/(\d+)\]/g, '($1/$2)');
  return /^[\d.+\-*/() ]+$/.test(e) ? Math.round(Number(new Function(`return ${e}`)()) * 1e6) / 1e6 : null;
}
/** x の式（2x、x+20 など）を、x に数を入れて計算する */
const evalAt = (s: string, x: number): number =>
  Number(new Function('x', `return ${s.replace(/−/g, '-').replace(/(\d)x/g, '$1*x')}`)(x));

/** 問題を、別の方法で解く。数か、答えの文を返す */
function want(v: Vals): number | string {
  const f = v.f.map((x) => nodesStr(x)),
    n = Number(f[0]),
    m = Number(f[1]),
    o = v.o;
  const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-6;
  const oneIn = (k: number): number => inner(regular([0, 0], 0, k, 1))[0];
  switch (v.k) {
    case 'sum':
      return o[0] === 'sum' ? innerSum(n) : innerSum(n) / 180;
    case 'way':
      return innerSum(n);
    case 'out':
      return sum(inner(bumpy(n)).map((a) => 180 - a));
    case 'mis': {
      /* x を少しずつせばめて、和が合う所をさがす（二分法） */
      const es = f[0].split(','),
        S = o[0] === 'in' ? innerSum(es.length) : 360;
      let lo = -1000,
        hi = 1000;
      for (let i = 0; i < 80; i++) {
        const c = (lo + hi) / 2;
        if (sum(es.map((e) => evalAt(e, c))) < S) lo = c;
        else hi = c;
      }
      return (lo + hi) / 2;
    }
    case 'mix': {
      const ins = f[0].split(',').map(Number),
        os = f[1].split(',').map(Number);
      /* 内角のほうにそろえて、和からひく（教材は外角にそろえている） */
      const x = innerSum(ins.length + os.length + 1) - sum(ins) - sum(os.map((e) => 180 - e));
      return o[0] === 'in' ? x : 180 - x;
    }
    case 'reg':
      return o[0] === 'in' ? oneIn(n) : 180 - oneIn(n);
    case 'find': {
      const k = seek((q) => near(o[0] === 'sum' ? innerSum(q) : o[0] === 'in' ? oneIn(q) : 180 - oneIn(q), n));
      return k ? (o[0] === 'sum' ? gon(k) : reg(k)) : o[0] === 'sum' ? 'このような多角形はない' : 'このような正多角形はない';
    }
    case 'ratio': {
      const k = seek((q) => near(oneIn(q) * m, (180 - oneIn(q)) * n));
      return k ? reg(k) : 'このような正多角形はない';
    }
    case 'diff': {
      const k = seek((q) => near(oneIn(q) - (180 - oneIn(q)), n));
      return k ? reg(k) : 'このような正多角形はない';
    }
    case 'times': {
      const k = seek((q) => near(innerSum(q), 360 * n));
      return k ? gon(k) : 'このような多角形はない';
    }
    case 'diag':
      return o[0] === 'all' ? diagonals(n).all : diagonals(n).one;
    case 'diagt': {
      /* 小さい多角形から順に、対角線を1本ずつ数えてさがす */
      for (let q = 3; q <= 40; q++) if (diagonals(q).all === n) return gon(q);
      return 'このような多角形はない';
    }
    case 'diagr': {
      const k = seek((q) => diagonals(q).one === n);
      return o[0] === 'gon' ? gon(k) : innerSum(k);
    }
    case 'tile': {
      let a = 0,
        c = 0;
      while (a < 360 - 1e-6) {
        a += oneIn(n);
        c++;
      }
      return near(a, 360) ? `しきつめられる（1つの点に ${c}つずつ集まる）` : 'しきつめられない';
    }
    case 'star': {
      /* 円の上の点を k 個ずつとばして結び、先の角をはかる */
      const c = Number(o[0][0]),
        k = o[0] === '7b' ? 3 : 2,
        ps = bumpy(c);
      return sum(ps.map((p, i) => measure(ps[(i + k) % c], p, ps[(i + c - k) % c])));
    }
    case 'starx': {
      /* x の先から出て、A→C→E→B→D→A の順に線をひく。先の角が a なら、向きを 180° − a だけ変える。
       * はじめの3本の長さは 1 にして、4本めと5本めは、もとの点にもどる長さをさがす。とじたら、x の角をはかる */
      const as = f[0].split(',').map((s) => (s === 'x' ? null : Number(s))),
        i = as.indexOf(null);
      const ps: P[] = [[0, 0]];
      let d = 0;
      for (let k = 1; k <= 3; k++) {
        ps.push([ps[k - 1][0] + Math.cos(d * D), ps[k - 1][1] + Math.sin(d * D)]);
        d += 180 - as[(i + 2 * k) % 5]!;
      }
      const end = d + 180 - as[(i + 8) % 5]!,
        last = cross(ps[3], d, ps[0], end);
      assert.ok((last[0] - ps[3][0]) * Math.cos(d * D) + (last[1] - ps[3][1]) * Math.sin(d * D) > 0, '星形がとじない');
      return measure(ps[1], ps[0], last);
    }
    case 'comb': {
      /* 辺 OK（O から上へ）をいっしょに使って、2つの正多角形をかく */
      const a = regular([0, 0], 90, n, 1),
        b = regular([0, 0], 90, m, o[0] === 'out' ? -1 : 1);
      const L = a[n - 1],
        K = b[m - 1],
        O: P = [0, 0];
      if (o[1] === 'base') return measure(O, L, K);
      /* すきまは 180° より大きいこともある（正三角形どうし） */
      const g = measure(L, O, K);
      return o[0] === 'out' && oneIn(n) + oneIn(m) < 180 ? 360 - g : g;
    }
    case 'pdiag': {
      const [A, B, C, E] = regular([0, 0], 0, n, 1);
      if (o[0] === 'c') return measure(A, C, B);
      if (o[0] === 'b') return measure(A, B, E);
      return measure(A, cross(A, toward(A, C), B, toward(B, E)), B);
    }
    case 'bisq': {
      /* ∠B と ∠C を、ちがう大きさに分けてためす */
      const rest = 360 - n - m,
        r = [0.4, 0.5].map((t) => {
          const B = rest * t,
            C = rest - B;
          return measure([0, 0], cross([0, 0], B / 2, [1, 0], 180 - C / 2), [1, 0]);
        });
      assert.ok(near(r[0], r[1]));
      return r[0];
    }
    case 'tri3': {
      const t = o[0] === 'near' ? 1 / 3 : 2 / 3,
        r = [0.4, 0.5].map((q) => {
          const B = (180 - n) * q,
            C = 180 - n - B;
          return measure([0, 0], cross([0, 0], B * t, [1, 0], 180 - C * t), [1, 0]);
        });
      assert.ok(near(r[0], r[1]));
      return r[0];
    }
    case 'hole':
      return innerSum(n) + sum(inner(bumpy(m)).map((a) => 360 - a));
    default:
      throw new Error(`テストに無い型：${v.k}`);
  }
}
function same(v: Vals, answer: string, code: string): void {
  const w = want(v);
  if (typeof w === 'string') assert.equal(answer, w, `?q=${code}`);
  else assert.ok(Math.abs(numOf(answer) - w) < 1e-6, `?q=${code}：${w} のはずが ${answer}`);
}

/** 1手めの図の文（alt）と説明に、答えの角が書いてあってはいけない（問題にはじめから出ている数はのぞく） */
function noLeak(v: Vals, s0: { desc?: string; fig?: { alt?: string } }, code: string): void {
  if (!['mis', 'mix', 'reg', 'starx', 'comb', 'pdiag', 'bisq', 'tri3', 'hole'].includes(v.k)) return;
  const w0 = want(v),
    w = typeof w0 === 'number' ? Math.round(w0 * 1e6) / 1e6 : w0,
    given = v.f.map((x) => nodesStr(x)).join(',').split(',').map(Number);
  if (typeof w !== 'number' || given.includes(w)) return;
  assert.ok(!new RegExp(`(^|[^\\d.])${String(w).replace('.', '\\.')}°`).test(`${s0.fig?.alt ?? ''} ${s0.desc ?? ''}`), `答えが先に出ている ?q=${code}：${s0.fig?.alt}`);
}

test('polygon：どのレベルの答えも、図をかいてはかった角や、数えあげた数と合う', () => {
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol, code } of problems(theme, lv, 200)) {
      same(v, sol.answer, code);
      noLeak(v, sol.S[0] as unknown as { desc?: string; fig?: { alt?: string } }, code);
    }
});

test('polygon：すべての型の例の答えが合う', () => {
  for (const k of theme.kinds)
    for (const v of k.ex) same(v, theme.solve(theme.read(v)).answer, `${v.k} ${v.f.map((x) => nodesStr(x)).join('/')} ${v.o.join()}`);
});

test('polygon：角の数を 3 から 24 まで、ぜんぶためす', () => {
  for (let n = 3; n <= 24; n++) {
    for (const [k, o] of [
      ['sum', 'sum'],
      ['sum', 'tri'],
      ['reg', 'in'],
      ['reg', 'out'],
      ['diag', 'all'],
      ['diag', 'one'],
    ] as const) {
      const a = solveOf(theme, k, [n], [o]).answer;
      const w = want({ k, f: [[...String(n)].map((c) => ({ t: 'c' as const, v: c }))], o: [o] });
      assert.ok(Math.abs(numOf(a) - Number(w)) < 1e-6, `${k} ${n} ${o}：${w} のはずが ${a}`);
    }
  }
});

test('polygon：しきつめられる正多角形は、3・4・6 だけ', () => {
  const ok: number[] = [];
  for (let n = 3; n <= 12; n++) if (solveOf(theme, 'tile', [n]).answer.startsWith('しきつめられる')) ok.push(n);
  assert.deepEqual(ok, [3, 4, 6]);
});

test('polygon：わり切れない角・できない角度を、正しく答える', () => {
  assert.equal(numOf(solveOf(theme, 'reg', [7], ['in']).answer), 900 / 7);
  assert.equal(solveOf(theme, 'find', [100], ['in']).answer, 'このような正多角形はない');
  assert.equal(solveOf(theme, 'find', [1000], ['sum']).answer, 'このような多角形はない');
  assert.equal(solveOf(theme, 'times', ['1.3']).answer, 'このような多角形はない');
  assert.equal(solveOf(theme, 'ratio', [7, 25]).answer, 'このような正多角形はない');
});

test('polygon：図の多角形は、書いてある角の大きさと合っている', () => {
  for (const es of [
    [70, 85, 110, 95],
    [55, 60, 100, 65, 80],
    [40, 60, 80, 50, 70, 60],
  ]) {
    const ps = tanGon(es) as P[];
    const got = inner(ps).map((a) => 180 - a);
    es.forEach((e, i) => assert.ok(Math.abs(got[i] - e) < 0.01, `${es.join()} の ${i + 1} つめ：${got[i]}`));
  }
});

test('polygon：選択肢に、正解と同じものや、同じ選択肢が2つ入っていない', () => {
  for (const lv of [1, 2, 3, 4])
    for (const { sol, code } of problems(theme, lv, 40, 'quiz'))
      for (const g of sol.G)
        for (const q of g.quiz ?? []) {
          const all = [q.ok, ...q.ng.map((x) => x.a)];
          assert.equal(new Set(all).size, all.length, `?q=${code}：${q.q}`);
          /* 数や式だけの選択肢は、値にしてくらべる（180°×4 と 360°×2 のような、同じ値のまちがいをさがす） */
          const vs = all.map(valueOf).filter((x) => x !== null);
          assert.equal(new Set(vs).size, vs.length, `同じ値の選択肢 ?q=${code}：${all.join('／')}`);
        }
});

test('polygon：まとめの、つまみの文に「10つ」のような数え方がない', () => {
  for (const p of theme.points) {
    if (!p.lab) continue;
    const init = Object.fromEntries(p.lab.params.map((q) => [q.id, q.init]));
    for (const q of p.lab.params) for (let x = q.min; x <= q.max; x += q.step ?? 1) assert.ok(!/\d\d\$? ?つ/.test(p.lab.say!({ ...init, [q.id]: x })), `${p.title} ${q.id}=${x}`);
  }
});

test('polygon：解けない入力は、画面に出せる文で断る', () => {
  throwsUser(theme, 'sum', ['2'], ['sum'], '3 以上');
  throwsUser(theme, 'sum', [''], ['sum'], '空');
  throwsUser(theme, 'sum', ['101'], ['sum']);
  throwsUser(theme, 'mis', ['110,95,120'], ['in'], 'x');
  throwsUser(theme, 'mis', ['170,170,x'], ['in']);
  throwsUser(theme, 'mis', ['200,x,30,40'], ['in'], '180°');
  throwsUser(theme, 'mix', ['10', '170,180'], ['in']);
  throwsUser(theme, 'find', ['180'], ['in'], '180° より小さい');
  throwsUser(theme, 'find', ['0'], ['out'], '0° より大きい');
  throwsUser(theme, 'ratio', ['0', '1']);
  throwsUser(theme, 'diff', ['180'], [], '180° より小さく');
  throwsUser(theme, 'starx', ['x,60,60,50,40'], [], '180° より小さく');
  throwsUser(theme, 'starx', ['x,x,60,50,40'], [], '1つだけ');
  throwsUser(theme, 'starx', ['x,60,50'], [], '5つ');
  throwsUser(theme, 'comb', ['4', '4'], ['in', 'gap'], 'すきま');
  throwsUser(theme, 'bisq', ['170', '175']);
  throwsUser(theme, 'tri3', ['180'], ['near']);
});
