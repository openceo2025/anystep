/* 空間図形：答えを、単元のコードとは別のやり方で確かめる。
 *   展開図 … さいころを転がす／ふちを1組ずつとじる　　最短のひも … いちばん短い点を、数で細かくさがす
 *   辺の位置関係 … 座標から、平行・交わるを調べ直す　　面・辺・頂点の数 … オイラーの式 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { seeded } from '../../src/kit/rng.ts';
import { nodesStr } from '../../src/kit/vals.ts';
import { BODY } from '../../src/steps/space/bodies.ts';
import { BADS, toRows } from '../../src/steps/space/lv4.ts';
import { CUBE_KEYS, NET_OPT, clash, foldFace, netOf, opposite, rimE, rollTo, rowsToCells, zipsFor, zipsPoint } from '../../src/steps/space/nets.ts';
import { theme } from '../../src/steps/space/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/** 答えの中の、色や太字の記号をとった文字 */
const plain = (s: string): string => s.replace(/#[a-z]\{([^{}]*)\}/g, '$1').replace(/\*\*|\$|'/g, '');
const nums = (s: string): number[] => (plain(s).match(/\d+(\.\d+)?/g) ?? []).map(Number);
const f = (v: { f: Parameters<typeof nodesStr>[0][] }, i: number): number => Number(nodesStr(v.f[i]));
const val = (s: string): number => {
  const m = plain(s).match(/\[(\d+)\/(\d+)\]/);
  return m ? Number(m[1]) / Number(m[2]) : nums(s)[0];
};

test('space：面・辺・頂点の数は、オイラーの式に合う', () => {
  for (let n = 3; n <= 40; n++)
    for (const k of ['p', 'y']) {
      const [F, E, V] = nums(solveOf(theme, 'cnt', [n], [k, 'all']).answer);
      assert.equal(F + V - E, 2, `${n}角${k}`);
      assert.equal(F, k === 'p' ? n + 2 : n + 1);
      assert.equal(E, k === 'p' ? 3 * n : 2 * n);
    }
  /* 正多面体：正 p 角形が、頂点に q つ集まるとき、辺の数は 1/(1/p + 1/q − 1/2) */
  for (const [k, p, q] of [['r4', 3, 3], ['r6', 4, 3], ['r8', 3, 4], ['r12', 5, 3], ['r20', 3, 5]] as const) {
    const E = Math.round(1 / (1 / p + 1 / q - 1 / 2));
    assert.equal(nums(solveOf(theme, 'poly', [], [k, 'e']).answer)[0], E, k);
    assert.equal(nums(solveOf(theme, 'poly', [], [k, 'v']).answer)[0], (2 * E) / q, k);
  }
  /* 逆に、数から立体の名前へ */
  assert.match(solveOf(theme, 'back', ['18'], ['e', 'p']).answer, /六角柱/);
  assert.match(solveOf(theme, 'back', ['18'], ['e', 'y']).answer, /九角錐/);
});

test('space：辺と辺の位置関係を、座標から調べ直しても同じ', () => {
  type V3 = readonly [number, number, number];
  const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    cr = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    len = (a: V3): number => Math.hypot(...a);
  let seen = 0;
  for (const { v, sol, code } of problems(theme, 2, 200)) {
    if (v.k !== 'edge') continue;
    const [bk, a, b, d] = v.o;
    const B = BODY[bk as keyof typeof BODY];
    const names = [...B.names],
      P = (c: string): V3 => B.s.v[names.indexOf(c)];
    const es = new Set(B.s.f.flatMap((x) => x.map((i, k) => [names[i], names[x[(k + 1) % x.length]]].sort().join(''))));
    const A = P(a.toUpperCase()),
      u = sub(P(b.toUpperCase()), A),
      me = [a, b].map((c) => c.toUpperCase()).sort().join('');
    const want = [...es].filter((e) => {
      if (e === me) return false;
      const C = P(e[0]),
        w = sub(P(e[1]), C),
        n = cr(u, w),
        par = len(n) < 1e-6 * len(u) * len(w),
        flat = Math.abs(dot(n, sub(C, A))) < 1e-6;
      if (d === 'par') return par;
      if (d === 'skew') return !par && !flat;
      return !par && flat && Math.abs(dot(u, w)) < 1e-6 && [...e].some((c) => me.includes(c));
    });
    const got = /ない/.test(sol.answer) ? [] : (plain(sol.answer).match(/[A-Z]{2}/g) ?? []).map((x) => [...x].sort().join(''));
    assert.deepEqual([...got].sort(), want.sort(), `?q=${code}`);
    seen++;
  }
  assert.ok(seen > 20);
});

/** さいころを転がして、それぞれのマスに、どの面が来るかを調べる */
function dice(cells: readonly (readonly [number, number])[]): string[] {
  const key = (c: readonly [number, number]): string => c.join();
  const at = new Map([[key(cells[0]), ['D', 'U', 'N', 'S', 'E', 'W']]]);
  const q = [cells[0]];
  while (q.length) {
    const c = q.shift()!,
      [d, u, n, s, e, w] = at.get(key(c))!;
    for (const [dx, dy, die] of [[1, 0, [e, w, n, s, u, d]], [-1, 0, [w, e, n, s, d, u]], [0, 1, [n, s, u, d, e, w]], [0, -1, [s, n, d, u, e, w]]] as const) {
      const t: [number, number] = [c[0] + dx, c[1] + dy];
      if (at.has(key(t)) || !cells.some((x) => key(x) === key(t))) continue;
      at.set(key(t), [...die]);
      q.push(t);
    }
  }
  return cells.map((c) => at.get(key(c))![0]);
}
const OPP: Record<string, string> = { D: 'U', U: 'D', N: 'S', S: 'N', E: 'W', W: 'E' };
/** 回転・裏返しで重なる形を、同じ文字にする */
const canon = (cells: readonly (readonly [number, number])[]): string => {
  const out: string[] = [];
  let c = cells.map((x) => [...x]);
  for (let k = 0; k < 8; k++) {
    c = c.map(([x, y]) => [-y, x]);
    if (k === 4) c = c.map(([x, y]) => [-x, y]);
    const mx = Math.min(...c.map((p) => p[0])),
      my = Math.min(...c.map((p) => p[1]));
    out.push(c.map(([x, y]) => `${x - mx},${y - my}`).sort().join(' '));
  }
  return out.sort()[0];
};

test('space：立方体の展開図は、11種類が全部ちがい、さいころを転がすと6つの面がそろう', () => {
  assert.equal(CUBE_KEYS.length, 11);
  assert.equal(new Set(CUBE_KEYS.map((k) => canon(netOf(k).cells!))).size, 11);
  for (const k of CUBE_KEYS) {
    const n = netOf(k),
      d = dice(n.cells!);
    assert.equal(new Set(d).size, 6, k);
    d.forEach((x, i) => assert.equal(d[opposite(n, i)], OPP[x], `${k} の面 ${i}`));
    /* どの面も、ころがして、まっすぐ1つおきにならべられる */
    d.forEach((_, i) => assert.ok(rollTo(n.cells!, i, opposite(n, i)), `${k} の面 ${i}`));
  }
  for (const b of BADS) {
    const c = rowsToCells(b);
    assert.ok(new Set(dice(c)).size < 6 && clash(c), JSON.stringify(b));
    assert.deepEqual(toRows(c), b);
  }
  for (const { v, sol, code } of problems(theme, 4, 200)) {
    if (v.k === 'isnet') {
      const rows = v.f.map((x) => nodesStr(x).split(',').map(Number).filter((y) => y > 0).map((y) => y - 1));
      assert.equal(/ある/.test(sol.answer), new Set(dice(rowsToCells(rows))).size === 6, `?q=${code}`);
    }
    if (v.k === 'netf') {
      const d = dice(netOf(v.o[0]).cells!),
        i = 'abcdef'.indexOf(v.o[1]),
        want = d.flatMap((x, j) => (v.o[2] === 'par' ? (x === OPP[d[i]] ? [j] : []) : j !== i && x !== OPP[d[i]] ? [j] : []));
      assert.deepEqual([...sol.answer.matchAll(/面([ア-オカ])/g)].map((m) => 'アイウエオカ'.indexOf(m[1])), want, `?q=${code}`);
    }
  }
});

test('space：展開図のふちをとじた結果が、折ったときの重なりと同じ', () => {
  /* 1つの頂点に集まる面の数（正四角錐は、頂点だけ4つ） */
  for (const k of Object.keys(NET_OPT)) {
    const n = netOf(k),
      N = n.rim.length;
    /* 組み立てると、面どうしが同じ場所に来ない。頂点の数は、オイラーの式に合う */
    const V = new Set(n.f.flatMap((_, i) => foldFace(n, i, 1).map((p) => p.map((x) => (Math.round(x * 1000) / 1000 + 0).toFixed(3)).join())));
    const E = n.f.reduce((a, p) => a + p.length, 0) / 2;
    assert.equal(n.f.length + V.size - E, 2, k);
    /* ふちの辺は、2本ずつ、長さの等しいものどうしがくっつく */
    const L = (i: number): number => Math.hypot(n.rim[i][0] - n.rim[(i + 1) % N][0], n.rim[i][1] - n.rim[(i + 1) % N][1]);
    n.mate.forEach((m, i) => {
      assert.ok(m >= 0 && m !== i && n.mate[m] === i, `${k} の辺 ${rimE(n, i)}`);
      assert.ok(Math.abs(L(i) - L(m)) < 1e-9, `${k} の辺 ${rimE(n, i)}`);
    });
    /* とじる順：すぐとなりか、間の辺がすべて先にとじてあるものだけ */
    const ok = (zs: { i: number; j: number }[]): void => {
      let ring = n.rim.map((_, i) => i);
      for (const z of zs) {
        const a = ring.indexOf(z.i),
          b = ring.indexOf(z.j);
        assert.ok(a >= 0 && b >= 0 && ((a + 1) % ring.length === b || (b + 1) % ring.length === a), `${k}：${rimE(n, z.i)} と ${rimE(n, z.j)} は、まだとなりどうしではない`);
        ring = ring.filter((e) => e !== z.i && e !== z.j);
      }
    };
    n.rim.forEach((_, i) => {
      ok(zipsPoint(n, i));
      ok(zipsFor(n, (z) => z.i === i || z.j === i));
    });
  }
  for (const { v, sol, code } of problems(theme, 4, 200)) {
    if (v.k !== 'netp') continue;
    const n = netOf(v.o[0]),
      i = n.names.indexOf(v.o[1].toUpperCase());
    /* 辺の組だけから、重なる点をたどる */
    const got = new Set([i]);
    for (let r = 0; r < 20; r++)
      n.mate.forEach((m, e) => {
        const N = n.rim.length;
        for (const [a, b] of [[e, (m + 1) % N], [(e + 1) % N, m]]) if (got.has(a) || got.has(b)) got.add(a), got.add(b);
      });
    got.delete(i);
    const want = [...got].map((j) => n.names[j]).sort();
    assert.deepEqual(/ない/.test(sol.answer) ? [] : mathIn(sol.answer).sort(), want, `?q=${code}`);
  }
});

test('space：円柱・円錐の長さと角', () => {
  for (const { v, sol, code } of problems(theme, 4, 300)) {
    const a = val(sol.answer);
    if (v.k === 'cone') assert.ok(Math.abs(v.o[0] === 'ang' ? a - (360 * f(v, 0)) / f(v, 1) : a - 2 * f(v, 0)) < 1e-9, `?q=${code}`);
    if (v.k === 'coner') assert.ok(Math.abs((360 * a) / f(v, 0) - f(v, 1)) < 1e-9, `?q=${code}`);
    if (v.k === 'cyl') assert.deepEqual(nums(sol.answer), [f(v, 1), 2 * f(v, 0)], `?q=${code}`);
    if (v.k === 'cylr') assert.equal(a, f(v, 1) / 2, `?q=${code}`);
    if (v.k === 'shortc') {
      const l = f(v, 1),
        w = (2 * Math.PI * f(v, 0)) / l;
      if (v.o[0] === 'len') assert.ok(Math.abs(a - 2 * l * Math.sin(w / 2)) < 1e-9, `?q=${code}`);
      else assert.ok(Math.abs(nums(sol.answer)[0] - (w * 180) / Math.PI) < 1e-9, `?q=${code}`);
    }
  }
});

test('space：最短のひもは、点を少しずつ動かしてさがしたものと同じ', () => {
  let c = 0;
  for (const { v, sol, code } of problems(theme, 4, 300)) {
    if (v.k !== 'short' && v.k !== 'shortt') continue;
    const n = v.k === 'short' ? 2 : 3,
      w = Array.from({ length: n }, (_, i) => f(v, i)),
      h = f(v, n);
    /* 点を1つずつ、いちばん短くなる所へ動かすのを、くり返す */
    const z = [0, ...w.slice(1).map((_, i) => (h * (i + 1)) / n), h];
    const L = (): number => w.reduce((s, x, i) => s + Math.hypot(x, z[i + 1] - z[i]), 0);
    for (let step = h / 4; step > 1e-7; step /= 2)
      for (let r = 0; r < 60; r++)
        for (let i = 1; i < n; i++)
          for (const d of [step, -step]) {
            const old = L();
            z[i] += d;
            if (L() >= old) z[i] -= d;
          }
    const want = { cp: z[1], pg: h - z[1], bp: z[1], cq: z[2], pe: h - z[1] }[v.o[0]]!;
    assert.ok(Math.abs(val(sol.answer) - want) < 0.01, `?q=${code}：${want} のはずが ${sol.answer}`);
    c++;
  }
  assert.ok(c > 20);
});

test('space：高さと投影図の長さ、回転体の切り口の長さ', () => {
  assert.equal(val(solveOf(theme, 'high', [3, 4, 5], ['cone', 'h']).answer), 4);
  assert.equal(val(solveOf(theme, 'high', [3, 4, 5], ['cone', 'fw']).answer), 6);
  assert.equal(val(solveOf(theme, 'high', [3, 4, 5], ['cone', 'fs']).answer), 5);
  assert.equal(val(solveOf(theme, 'high', [3, 4, 5], ['cone', 'pr']).answer), 3);
  assert.equal(val(solveOf(theme, 'high', [3, 4, 5], ['pyr', 'pr']).answer), 6);
  assert.deepEqual(nums(solveOf(theme, 'rev', [3, 5], ['rect', 'ax']).answer), [6, 5]);
  assert.match(solveOf(theme, 'rev', [3, 5], ['tri', 'ax']).answer, /二等辺三角形/);
  assert.match(solveOf(theme, 'ball', [4], ['semi', 'name']).answer, /球/);
  assert.match(solveOf(theme, 'revx', [], ['far', 'pp']).answer, /ドーナツ/);
});

test('space：解けない入力は、画面に出せる文で断る', () => {
  throwsUser(theme, 'cnt', ['2'], ['p', 'all']);
  throwsUser(theme, 'cone', ['5', '5'], ['ang'], '母線');
  throwsUser(theme, 'cone', ['0', '5'], ['ang'], '0 より大きい');
  throwsUser(theme, 'coner', ['6', '360'], [], '359');
  throwsUser(theme, 'high', ['3', '4', '6'], ['cone', 'h'], 'OA は 5 cm');
  throwsUser(theme, 'high', ['0.5', '2', '2.5'], ['pyr', 'fw'], 'およそ 2.1');
  throwsUser(theme, 'high', ['3', '4', '2'], ['cone', 'h'], 'ななめ');
  throwsUser(theme, 'shortt', ['1', '2', '5', '6'], ['bp'], '三角形');
  throwsUser(theme, 'shortc', ['3', '6'], ['ang'], '180');
  throwsUser(theme, 'shortc', ['3', '9'], ['len'], '60');
  throwsUser(theme, 'netp', [], ['ta', 'n'], 'F まで');
  throwsUser(theme, 'nete', [], ['c1', 'a', 'c'], 'ふちの辺ではありません');
  throwsUser(theme, 'nete', [], ['c1', 'a', 'a'], 'ちがう');
  throwsUser(theme, 'isnet', ['1,2', '1,2', '0', '0'], [], '6つ');
  throwsUser(theme, 'isnet', ['1', '3,4,5,6', '1', '0'], [], 'はなれて');
  throwsUser(theme, 'projr', [], ['c', 'a'], '円');
});

/* 前に、まちがいの選択肢が全部「ない」になる不具合があった（辺を、同じ物かどうかで見くらべていた）。すべての立体・辺・関係で確かめる */
test('space：辺をえらぶ問いの、まちがいの選択肢は、辺のならびになっている', () => {
  let n = 0;
  for (const [k, b] of Object.entries(BODY))
    for (const f of b.s.f)
      for (let i = 0; i < f.length; i++)
        for (const d of ['par', 'perp', 'skew']) {
          const [p, q] = [f[i], f[(i + 1) % f.length]].map((x) => b.names.charAt(x!).toLowerCase());
          /* 形で角度が変わる立体では、「垂直な辺」は断る */
          if (d === 'perp' && (k === 'tetra' || (k === 'pyr' && [p, q].includes('o')))) {
            throwsUser(theme, 'edge', [], [k, p!, q!, d], /決められません/);
            continue;
          }
          for (const g of solveOf(theme, 'edge', [], [k, p!, q!, d]).G)
            for (const z of g.quiz ?? []) {
              if (/ある？/.test(z.q ?? '') && z.ok === '1本もない') continue;
              n++;
              assert.ok(z.ng.length >= 2, `${k} ${p}${q} ${d}：${z.q}`);
              if (z.ok !== 'ない') assert.notEqual(z.ng[0].a, 'ない', `${k} ${p}${q} ${d}：${z.q}`);
            }
        }
  assert.ok(n > 200);
});

/* 全部の立体の、全部の辺の組。立体の高さや底面の形をいろいろに変えても、いつも同じことが言えるときだけ、
 * 「垂直」「垂直ではない」と答えているか（前は、正四角錐の OA と OC で、説明が作れずに止まっていた） */
test('space：2つの辺の関係を、形をいろいろに変えて調べ直しても同じ', () => {
  const dot = (a: readonly number[], b: readonly number[]): number => a.reduce((s, x, i) => s + x * b[i], 0);
  const cro = (a: readonly number[], b: readonly number[]): number[] => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const sub = (a: readonly number[], b: readonly number[]): number[] => a.map((x, i) => x - b[i]);
  const zero = (x: number): boolean => Math.abs(x) < 1e-7;
  const seen: Record<string, number> = {};
  for (const [k, b] of Object.entries(BODY)) {
    /* 高さを変える。三角錐は、4つの頂点を自由に動かす */
    const r = seeded(k);
    const shapes = k === 'tetra' ? Array.from({ length: 60 }, () => b.s.v.map(() => [r(), r(), r()])) : [0.3, 0.7, 1, 1.6, 3].map((z) => b.s.v.map(([x, y, h]) => [x, y, h * z]));
    const es = new Map<string, [number, number]>();
    for (const f of b.s.f) f.forEach((a, i) => es.set([a, f[(i + 1) % f.length]].sort((x, y) => x - y).join(), [a, f[(i + 1) % f.length]]));
    const list = [...es.values()];
    for (const e of list)
      for (const g of list) {
        if (e === g) continue;
        const c = e.find((x) => g.includes(x));
        const vec = (V: number[][], q: [number, number]): number[] => (c === undefined ? sub(V[q[1]], V[q[0]]) : sub(V[q[0] === c ? q[1] : q[0]], V[c]));
        const V = b.s.v.map((x) => [...x]);
        const [u, w] = [vec(V, e), vec(V, g)];
        const ds = shapes.map((S) => dot(vec(S, e), vec(S, g)));
        const want = cro(u, w).every(zero)
          ? '平行'
          : c !== undefined
            ? ds.every(zero)
              ? '垂直に交わる'
              : ds.every((x) => x > 1e-7) || ds.every((x) => x < -1e-7)
                ? '交わる（垂直ではない）'
                : '交わる'
            : zero(dot(cro(u, w), sub(V[g[0]], V[e[0]])))
              ? '交わる（のばすと交わる）'
              : 'ねじれの位置';
        const nm = [...e, ...g].map((i) => b.names.charAt(i).toLowerCase());
        assert.equal(plain(solveOf(theme, 'pair', [], [k, ...nm]).answer), want, `${k} ${nm.join('')}`);
        seen[want] = (seen[want] ?? 0) + 1;
      }
  }
  assert.equal(Object.keys(seen).length, 6, JSON.stringify(seen));
});

test('space：対角線とねじれの位置にある辺を、座標から調べ直しても同じ', () => {
  let n = 0;
  for (const k of ['cube', 'box'] as const) {
    const b = BODY[k];
    const V = b.s.v;
    /* 辺：3つの座標のうち、1つだけがちがう2頂点（単元のコードの辺の一覧は使わない） */
    const dif = (i: number, j: number): number => V[i].filter((x, q) => Math.abs(x - V[j][q]) > 1e-9).length;
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 8; j++) {
        const o = [k, b.names[i].toLowerCase(), b.names[j].toLowerCase()];
        if (i === j) throwsUser(theme, 'diag', [], o, 'ちがう頂点');
        else if (dif(i, j) === 1) throwsUser(theme, 'diag', [], o, '辺です');
        else {
          /* 4点が同じ平面の上にない（四面体の体積が 0 でない）辺が、ねじれの位置 */
          const want: string[] = [];
          for (let p = 0; p < 8; p++)
            for (let q = p + 1; q < 8; q++) {
              if (dif(p, q) !== 1) continue;
              const [u, v, w] = [j, p, q].map((x) => V[x].map((y, z) => y - V[i][z]));
              const vol = u[0] * (v[1] * w[2] - v[2] * w[1]) - u[1] * (v[0] * w[2] - v[2] * w[0]) + u[2] * (v[0] * w[1] - v[1] * w[0]);
              if (Math.abs(vol) > 1e-9) want.push([b.names[p], b.names[q]].sort().join(''));
            }
          const got = (plain(solveOf(theme, 'diag', [], o).answer).match(/[A-Z]{2}/g) ?? []).map((x) => [...x].sort().join(''));
          assert.deepEqual(got.sort(), want.sort(), o.join());
          assert.equal(want.length, 6);
          n++;
        }
      }
  }
  assert.equal(n, 64);
});

test('space：中心角から母線（底面の円周と、おうぎ形の弧の長さが等しくなる）', () => {
  for (const [r, a, l] of [[3, 120, 9], [4, 90, 16], [5, 180, 10], [6, 216, 10], [1, 359, 360 / 359], [2.5, 100, 9]]) {
    const x = val(solveOf(theme, 'conel', [String(r), a], []).answer);
    assert.ok(Math.abs(x - l) < 1e-9, `${r} ${a}`);
    assert.ok(Math.abs((2 * Math.PI * x * a) / 360 - 2 * Math.PI * r) < 1e-9);
  }
  throwsUser(theme, 'conel', ['3', '360'], [], '359');
  throwsUser(theme, 'conel', ['0', '90'], [], '0 より大きい');
});

/* 見直しで見つけた不具合が、もどってこないように */
test('space：どのレベルも、手ごとの説明がちがい、どの問いにも、まちがいの選択肢と一言がある', () => {
  for (const lv of [1, 2, 3, 4])
    for (const { sol, code } of problems(theme, lv, 200)) {
      sol.G.forEach((g, i) => {
        const pre = sol.G[i - 1];
        if (pre?.desc && g.desc) assert.notEqual(g.desc, pre.desc, `?q=${code}：${g.label}`);
        for (const z of g.quiz ?? []) {
          assert.ok(z.ng.length >= 1 && z.ng.every((x) => x.a !== z.ok && x.why), `?q=${code}：${z.q}`);
          assert.equal(new Set(z.ng.map((x) => x.a)).size, z.ng.length, `?q=${code}：${z.q}`);
        }
      });
    }
});

test('space：面と面の距離は、平行な2平面の距離として説明する', () => {
  for (const q of ['q1', 'q2', 'q3']) {
    const s = solveOf(theme, 'dist', [3, 4, 5], [q]);
    assert.ok(s.G.every((g) => !/点と平面の距離/.test(g.desc ?? '')), q);
    assert.ok(s.G.some((g) => /平行な2平面の距離/.test(g.desc ?? '')), q);
  }
});
