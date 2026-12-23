/* 図形の移動：答えと図を、解き方とは別の方法（座標の計算・図の上で角をはかる・ぜんぶためす）で確かめる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { El, Scene } from '../../src/figure/scene.ts';
import { theme } from '../../src/steps/move/theme.ts';
import { PATS } from '../../src/steps/move/tile.ts';
import type { Vals } from '../../src/kit/vals.ts';
import type { KitSolution } from '../../src/kit/theme.ts';
import { checkTheme, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

type P = readonly number[];
const near = (a: number, b: number, e = 1e-5): boolean => Math.abs(a - b) < e;
const same = (a: P, b: P): boolean => near(a[0], b[0]) && near(a[1], b[1]);
const len = (a: P, b: P): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** o から見た a の向き → b の向き。反時計回りに何度か（0〜360） */
const turnOf = (o: P, a: P, b: P): number => ((((Math.atan2(b[1] - o[1], b[0] - o[0]) - Math.atan2(a[1] - o[1], a[0] - o[0])) * 180) / Math.PI) % 360 + 360) % 360;
const angle = (o: P, a: P, b: P): number => {
  const t = turnOf(o, a, b);
  return Math.min(t, 360 - t);
};
/** 点 p を、2点 a・b を通る直線で折り返す（直線の式 ax+by+c=0 から） */
const fold = (p: P, a: P, b: P): number[] => {
  const A = b[1] - a[1],
    B = a[0] - b[0],
    C = -(A * a[0] + B * a[1]),
    k = (-2 * (A * p[0] + B * p[1] + C)) / (A * A + B * B);
  return [p[0] + k * A, p[1] + k * B];
};
/** 反時計回りに d° 回す（三角関数で） */
const spin = (p: P, o: P, d: number): number[] => {
  const c = Math.cos((d * Math.PI) / 180),
    s = Math.sin((d * Math.PI) / 180),
    x = p[0] - o[0],
    y = p[1] - o[1];
  return [o[0] + x * c - y * s, o[1] + x * s + y * c];
};
const plain = (s: string): string => s.replace(/\$|"|\*\*/g, '');
const figs = (s: KitSolution): Scene[] => s.S.map((x) => x.fig as Scene).filter(Boolean);
const last = (s: KitSolution): Scene => figs(s).at(-1)!;
const find = (sc: Scene, id: string): El => {
  const e = sc.els.find((x) => x.id === id);
  assert.ok(e, `図に ${id} が無い`);
  return e;
};
const pts = (sc: Scene, id: string): P[] => (find(sc, id) as unknown as { p: P[] }).p;
const ends = (sc: Scene, id: string): [P, P] => {
  const e = find(sc, id) as unknown as { a: P; b: P };
  return [e.a, e.b];
};
/** 「右へ 4ます、上へ 2ます」を、数の組に */
const way = (s: string): [number, number] => {
  const t = plain(s).replace(/−/g, '-');
  const g = (c: string): number => Number(new RegExp(`${c}へ ?([0-9.]+)`).exec(t)?.[1] ?? 0);
  return [g('右') - g('左'), g('上') - g('下')];
};
/** 「反時計回りに 90°」→ 90、「時計回りに 90°」→ −90 */
const degOf = (s: string): number => {
  const t = plain(s),
    d = Number(/([0-9.]+)°/.exec(t)![1]);
  return t.includes('反時計回り') ? d : t.includes('時計回り') ? -d : d;
};
const num = (s: string): number => Number(/[0-9.]+/.exec(plain(s).replace(/^.*=/, ''))![0]);

/* eslint-disable @typescript-eslint/no-explicit-any */
type Chk = (p: any, s: KitSolution, v: Vals) => void;
const setEq = (a: readonly P[], b: readonly P[]): boolean => a.every((q) => b.some((r) => same(q, r)));

const slideC: Chk = (p, s) => {
  const a = pts(last(s), 'org'),
    b = pts(last(s), 'img'),
    w = way(s.answer.includes('から') ? s.answer.split('から')[1] : s.answer);
  a.forEach((q, i) => assert.ok(same([q[0] + w[0], q[1] + w[1]], b[i])));
  assert.deepEqual(w, [...p.v].map((x: number) => x + 0));
};
const flipC: Chk = (p, s) => {
  const a = pts(last(s), 'org'),
    b = pts(last(s), 'img'),
    e = [p.a[0] + p.d[0], p.a[1] + p.d[1]];
  a.forEach((q, i) => {
    assert.ok(same(fold(q, p.a, e), b[i]), `折り返し ${q}`);
    assert.ok(Number.isInteger(b[i][0] * 2) && Number.isInteger(b[i][1] * 2), '方眼の上に来ない');
  });
};
const turnC: Chk = (p, s) => {
  const a = pts(last(s), 'org'),
    b = pts(last(s), 'img'),
    d = degOf(s.answer.split('を中心に')[1]);
  a.forEach((q, i) => assert.ok(same(spin(q, p.o, d), b[i]), `回転 ${q}`));
  assert.ok(near(((d - (p.cw ? -p.deg : p.deg)) % 360 + 360) % 360, 0));
};
const angC: Chk = (p, s) => {
  /* 図の三角形から、角をはかる */
  const a = pts(last(s), 'org'),
    b = pts(last(s), 'img');
  assert.ok(near(angle(a[0], a[1], a[2]), p.a));
  if (p.q === 'th') assert.ok(near(((turnOf(a[0], a[1], b[1]) - degOf(s.answer)) % 360 + 360) % 360, 0));
  else assert.ok(near(p.q === 'bae' ? angle(a[0], a[1], b[2]) : angle(a[0], a[2], b[1]), num(s.answer)));
};
/** 三角形を、答えの文のとおりに動かして、重なる三角形かを見る */
function moveBy(F: (typeof PATS)['sq'], t: readonly P[], txt: string): number[][] {
  const s = plain(txt),
    at = (n: string): P => F.pt[n];
  if (s.includes('平行移動')) {
    const [, a, b] = /矢印 ([A-Z]) → ([A-Z])/.exec(s)!;
    return t.map((q) => [q[0] + at(b)[0] - at(a)[0], q[1] + at(b)[1] - at(a)[1]]);
  }
  if (s.includes('対称移動')) {
    const m = /直線 ([A-Z])([A-Z])/.exec(s),
      n = /点 ([A-Z]) と、線分 ([A-Z])([A-Z])/.exec(s);
    const [a, b] = m ? [at(m[1]), at(m[2])] : [at(n![1]), [(at(n![2])[0] + at(n![3])[0]) / 2, (at(n![2])[1] + at(n![3])[1]) / 2]];
    return t.map((q) => fold(q, a, b));
  }
  const m = /線分 ([A-Z])([A-Z]) の真ん中/.exec(s),
    k = /三角形 (.)・(.)・(.) の集まる点/.exec(s);
  let o: P;
  if (k) {
    const [x, y, z] = [k[1], k[2], k[3]].map((c) => F.tiles['アイウエオカキクケコサシスセソタチツ'.indexOf(c)]);
    o = x.find((q) => y.some((r) => same(q, r)) && z.some((r) => same(q, r)))!;
  } else o = m ? [(at(m[1])[0] + at(m[2])[0]) / 2, (at(m[1])[1] + at(m[2])[1]) / 2] : at(/点 ([A-Z])/.exec(s)![1]);
  return t.map((q) => spin(q, o, degOf(s)));
}
const tileC: Chk = (p, s) => {
  const F = PATS[p.f as 'sq'],
    S = F.tiles[p.s],
    T = F.tiles[p.t];
  if (s.answer.startsWith('1回')) {
    const [a, b] = s.answer.split('例：')[1].split('し、つぎに');
    assert.ok(setEq(moveBy(F, moveBy(F, S, a), b), T), s.answer);
  } else for (const one of s.answer.replace(/\n（ほかに：/, '#').replace(/）$/, '').split(/#|(?<=移動)、/)) assert.ok(setEq(moveBy(F, S, one), T), one);
};
const tilesetC: Chk = (p, s) => {
  const F = PATS[p.f as 'sq'],
    S = F.tiles[p.s],
    names = [...'アイウエオカキクケコサシスセソタチツ'];
  const cand: ((q: P) => number[])[] = [];
  /* ありうる動きを、ぜんぶためす */
  if (p.m === 's') F.tiles.forEach((T) => [0, 1, 2].forEach((i) => cand.push((q) => [q[0] + T[i][0] - S[0][0], q[1] + T[i][1] - S[0][1]])));
  if (p.m === 'r') for (let d = 5; d < 360; d += 5) cand.push((q) => spin(q, [0, 0], d));
  if (p.m === 'f') {
    /* 軸は、問題文に名前を書いた直線だけ。もようには、ほかにも点 O を通る線があるので、文で決まっていないと答えが1つにならない */
    const ls = [...(theme.ask({ k: 'tileset', p }).text ?? '').matchAll(/\$([A-H])([A-H])\$/g)];
    assert.ok(ls.length >= 2, '軸にする直線の名前が、問題文に無い');
    ls.forEach(([, a, b]) => {
      assert.ok(near(F.pt[a][0] * F.pt[b][1], F.pt[a][1] * F.pt[b][0]), `直線 ${a}${b} は、点 O を通らない`);
      cand.push((q) => fold(q, F.pt[a], F.pt[b]));
    });
  }
  const got = F.tiles.map((T, i) => (i !== p.s && cand.some((f) => setEq(S.map(f), T)) ? names[i] : '')).filter(Boolean);
  assert.equal(plain(s.answer), got.length ? got.join('、') : '1つも無い');
};
const twoC =
  (ax: boolean): Chk =>
  (p, s) => {
    const f = figs(s);
    const a = pts(f[0], 'p0');
    const sc = f.find((x) => x.els.some((e) => e.id === 'p2'))!,
      b = pts(sc, 'p2');
    /* 2本の軸で、図のとおりの順に折り返す */
    const l1 = ends(sc, p.lm ? 'ax1' : 'ax2'),
      l2 = ends(sc, p.lm ? 'ax2' : 'ax1');
    const ok = [
      [l1, l2],
      [l2, l1],
    ].map(([m, n]) => a.every((q, i) => same(fold(fold(q, m[0], m[1]), n[0], n[1]), b[i])));
    assert.ok(ok[0] || ok[1], '2回折り返した図とちがう');
    if (ax) {
      const d = ((degOf(s.answer) % 360) + 360) % 360;
      a.forEach((q, i) => assert.ok(near(turnOf([0, 0], q, b[i]), d), `${turnOf([0, 0], q, b[i])} と ${d}`));
      assert.ok(near(Math.abs(degOf(s.answer)), 2 * p.a));
    } else {
      const r = s.answer.includes('右') ? 1 : -1,
        cm = (2 * p.d.n) / p.d.d;
      assert.ok(near(num(s.answer.split('cm')[0].replace(/^.*へ/, '')), cm));
      a.forEach((q, i) => assert.ok(near(b[i][1], q[1]) && Math.sign(b[i][0] - q[0]) === r));
    }
  };
const twomixC: Chk = (p, s) => {
  const f = figs(s),
    sc = f.find((x) => x.els.some((e) => e.id === 'p2'))!,
    a = pts(f[0], 'p0'),
    b = pts(sc, 'p2');
  const O = (find(f[0], 'sO') as unknown as { p: P }).p,
    w = way(p.k === 'sr' ? s.answer.split('から')[1] : s.answer);
  a.forEach((q, i) => assert.ok(same(p.k === 'sr' ? [2 * (O[0] + w[0]) - q[0], 2 * (O[1] + w[1]) - q[1]] : [q[0] + w[0], q[1] + w[1]], b[i]), s.answer));
};
/** 2回動かした図：図の軸・中心から、1回ずつ座標で動かして、さいごの図とくらべる */
const comboC: Chk = (p, s) => {
  const f = figs(s),
    end = last(s),
    a = pts(f[0], 'p0'),
    b = pts(end, 'p2');
  const go = (q: P): P => [q[0] + p.v[0], q[1] + p.v[1]];
  const back = (q: P): P => {
    if (p.k !== 'st') return fold(q, ...ends(f[0], 'ax'));
    const O = (find(f[0], 'sO') as unknown as { p: P }).p;
    return spin(q, O, p.v[0] < 0 ? 90 : -90);
  };
  a.forEach((q, i) => assert.ok(same(p.k === 'fs' ? go(back(q)) : back(go(q)), b[i]), `${s.answer} の ${i}`));
  const w = way(s.answer);
  assert.ok(same([a[0][0] + w[0], a[0][1] + w[1]], b[0]), s.answer);
};
const relC: Chk = (p, s) => {
  /* 図の上で長さをはかって、比で答えを出す */
  const sc = last(s),
    a = pts(sc, 'org'),
    b = pts(sc, 'img'),
    v = p.v.n / p.v.d;
  const mid = [(a[0][0] + b[0][0]) / 2, (a[0][1] + b[0][1]) / 2],
    AA = len(a[0], b[0]),
    AM = len(a[0], mid);
  const r: Record<string, number> = { s1: len(a[1], b[1]) / AA, s2: len(b[0], b[1]) / len(a[0], a[1]), f1: AA / AM, f2: AM / AA, t1: 1, t2: 1, t3: AA / AM };
  assert.ok(near(num(s.answer), v * r[p.k]), `${s.answer} と ${v * r[p.k]}`);
};
const symC: Chk = (_p, s) => {
  /* 図の多角形を、軸の向き・回す角をぜんぶためして調べる */
  const q = pts(figs(s)[0], 'org'),
    n = q.length,
    c = [q.reduce((t, x) => t + x[0], 0) / n, q.reduce((t, x) => t + x[1], 0) / n];
  let k = 0;
  for (let d = 0; d < 360; d++) {
    const e = [c[0] + Math.cos((d * Math.PI) / 360), c[1] + Math.sin((d * Math.PI) / 360)];
    if (setEq(q.map((x) => fold(x, c, e)), q)) k++;
  }
  const pt = setEq(q.map((x) => [2 * c[0] - x[0], 2 * c[1] - x[1]]), q);
  /* 点対称でない台形などは、重心が軸の上にあるので、これで正しく数えられる */
  const t = plain(s.answer);
  assert.equal(k > 0 ? Number(/軸は (\d+)本/.exec(t)![1]) : 0, k, t);
  if (!k) assert.ok(t.startsWith('線対称ではない'));
  assert.equal(!t.includes('点対称ではない'), pt, t);
};
const rollC: Chk = (p, s) => {
  const [A, B, C] = pts(last(s), 'org'),
    [D, E] = pts(last(s), 'img');
  assert.ok(near(angle(A, B, C), p.a) && near(angle(B, A, C), p.b));
  assert.ok(near(angle(C, B, D), 180), 'B・C・D が一直線でない');
  /* 角の数の札が、自分の角のそばにあること（となりの角の数に見えないように） */
  for (const f of figs(s)) {
    const UNIT = 325 / (f.view.x1 - f.view.x0);
    for (const [id, me, ot] of [['wAt', A, B], ['wBt', B, A]] as const) {
      const e = find(f, id) as unknown as { p: P; dx: number; dy: number };
      const at = [e.p[0] * UNIT + e.dx, e.p[1] * UNIT - e.dy];
      const d = (q: P): number => Math.hypot(at[0] - q[0] * UNIT, at[1] - q[1] * UNIT);
      assert.ok(same(e.p, me) && d(me) < d(ot), `${id} の札が、となりの角に近い`);
    }
  }
  assert.ok(near(360 - turnOf(C, A, D), num(s.answer)) && near(360 - turnOf(C, B, E), num(s.answer)));
};
const lineC: Chk = (p, s) => {
  const t = plain(s.answer);
  /* 直線と線分は、文字の順を入れかえても同じ線。半直線だけは、順に意味がある */
  const nm = p.k === 'ray' ? `${p.s}${p.e}` : [p.s, p.e].sort().join('');
  if (!p.draw) return assert.equal(t, `${{ full: '直線', seg: '線分', ray: '半直線' }[p.k as 'full']} ${nm}`);
  assert.ok(p.k === 'full' ? t.includes('両方に') : p.k === 'seg' ? t.includes('両はし') : t.startsWith(`${p.s} から出て、${p.e}`), t);
};
const CHK: Record<string, Chk> = {
  line: lineC,
  count: (p, s) => {
    let n = 0;
    for (let i = 0; i < p.n; i++) for (let j = i + 1; j < p.n; j++) n++;
    assert.equal(num(s.answer), n);
  },
  angname: (_p, s) => assert.match(plain(s.answer), /^∠[A-Z]{3}/),
  ps: (_p, s) => assert.match(plain(s.answer), /^([A-D]{2}(⊥|\/\/)[A-D]{2}|平行でも、垂直でもない)$/),
  dist: (p, s) => assert.ok(near(num(s.answer), p.d.n / p.d.d) && p.d.n / p.d.d < p.s.n / p.s.d),
  slide: slideC,
  slidev: slideC,
  flip: flipC,
  axis: (p, s, v) => {
    flipC(p, s, v);
    /* 軸は、対応する点のどの組からも、同じきょり */
    const a = pts(last(s), 'org'),
      b = pts(last(s), 'img');
    a.forEach((q, i) => assert.ok(near(len(q, p.a), len(b[i], p.a))));
  },
  turn: turnC,
  turnv: turnC,
  free: (p, s, v) => (p.q === 's' ? slideC : p.q === 'f' ? flipC : turnC)(p.p, s, v),
  rel: relC,
  symfig: symC,
  twopar: twoC(false),
  twocross: twoC(true),
  twomix: twomixC,
  combo: comboC,
  tile: tileC,
  tileset: tilesetC,
  ang: angC,
  angb: angC,
  roll: rollC,
};

for (const lv of [1, 2, 3, 4])
  test(`move：レベル${lv} の答えと図が、別の計算と合う`, () => {
    const kinds = new Set<string>();
    for (const { v, p, sol, code } of problems(theme, lv, 200)) {
      kinds.add(v.k);
      try {
        CHK[v.k](p.p, sol, v);
      } catch (e) {
        throw new Error(`?q=${code}：${sol.answer}：${(e as Error).message}`);
      }
      /* どの問いも、正解は1つで、同じ選択肢が2つ無い */
      for (const s of sol.S) {
        const q = (s as { quiz?: { choices?: { t: string }[] } }).quiz;
        if (q?.choices) assert.equal(new Set(q.choices.map((c) => c.t)).size, q.choices.length, `?q=${code}`);
      }
    }
    assert.ok(kinds.size >= 4 && kinds.size <= 8, `レベル${lv} の型の数 ${kinds.size}`);
  });

test('move：どの型の例も、別の計算と合う', () => {
  for (const k of theme.kinds)
    for (const e of k.ex) {
      const v = structuredClone(e),
        q = theme.read(v);
      CHK[k.k]((q as { p: unknown }).p, theme.solve(q), v);
    }
});

test('move：しきつめの図は、どの2つの三角形をえらんでも解ける', () => {
  for (const f of ['sq', 'rh', 'hex', 'asa'] as const)
    for (let i = 0; i < PATS[f].tiles.length; i++)
      for (let j = f === 'asa' ? i % 5 : 0; j < PATS[f].tiles.length; j += f === 'asa' ? 5 : 1)
        if (i !== j) {
          const q = theme.read({ k: 'tile', f: [], o: [f, `t${i + 1}`, `t${j + 1}`] });
          tileC((q as { p: unknown }).p, theme.solve(q), { k: 'tile', f: [], o: [] });
        }
});

test('move：平行・垂直の記号は、辺の向きから計算したものと合う', () => {
  const r = (o: string[]): string => plain(solveOf(theme, 'ps', [], o).answer);
  assert.equal(r(['rect', 'ab', 'bc']), 'AB⊥BC');
  assert.equal(r(['trap', 'ad', 'bc']), 'AD//BC');
  assert.equal(r(['para', 'ab', 'cd']), 'AB//DC');
  assert.equal(r(['trap', 'ab', 'cd']), '平行でも、垂直でもない');
});

test('move：解けない入力は、画面に出せる文で断る', () => {
  throwsUser(theme, 'slide', ['0', '0'], ['r', 'r', 'u', 'w']);
  throwsUser(theme, 'slide', ['', '2'], ['r', 'r', 'u', 'w']);
  throwsUser(theme, 'slide', ['99', '2'], ['r', 'r', 'u', 'w']);
  throwsUser(theme, 'turn', ['360'], ['s', 'r', 'cw']);
  throwsUser(theme, 'turn', ['0'], ['s', 'r', 'cw']);
  throwsUser(theme, 'ps', [], ['rect', 'ab', 'ab']);
  throwsUser(theme, 'dist', ['5', '4'], ['pl']);
  throwsUser(theme, 'tile', [], ['sq', 't1', 't1'], '同じ三角形');
  throwsUser(theme, 'tile', [], ['sq', 't1', 't12'], 'ク');
  throwsUser(theme, 'ang', ['60', '60'], ['cw', 'cad'], 'ぴったり重なって');
  throwsUser(theme, 'ang', ['150', '60'], ['cw', 'bae'], '180°');
  throwsUser(theme, 'angb', ['60', '40'], ['cw'], '大きく');
  throwsUser(theme, 'roll', ['100', '90'], [], '180°');
  throwsUser(theme, 'twocross', ['100'], ['lm']);
  throwsUser(theme, 'free', ['1', '1', '2', '2'], ['cw']);
});

test('move：しきつめの図で「重ならない」と言う移動は、本当に無い（ぜんぶの組）', () => {
  const g = (t: readonly P[]): number[] => [0, 1].map((k) => (t[0][k] + t[1][k] + t[2][k]) / 3);
  for (const f of ['sq', 'rh', 'hex', 'asa'] as const)
    PATS[f].tiles.forEach((S, i) =>
      PATS[f].tiles.forEach((T, j) => {
        if (i === j) return;
        /* 重心は重心に重なる。それだけを使って、名前のつかない軸や中心もふくめて、ありうる動きを調べる */
        const a = g(S),
          b = g(T),
          m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
          to = (d: number): number[][] => S.map((q) => spin(q, a, d)).map((q) => [q[0] + b[0] - a[0], q[1] + b[1] - a[1]]);
        const real = [
          setEq(to(0), T),
          setEq(S.map((q) => fold(q, m, [m[0] - (b[1] - a[1]), m[1] + (b[0] - a[0])])), T),
          Array.from({ length: 71 }, (_, k) => to(5 * k + 5)).some((U) => setEq(U, T)),
        ];
        const ans = solveOf(theme, 'tile', [], [f, `t${i + 1}`, `t${j + 1}`]).answer,
          one = !ans.startsWith('1回');
        assert.deepEqual(['平行移動', '対称移動', '回転移動'].map((w) => one && ans.includes(w)), real, `${f} ${i} ${j}：${ans}`);
      }),
    );
});

test('move：∠BAE・∠CAD の図の札は、自分の角の中にある', () => {
  for (const cw of ['cw', 'ccw'])
    for (const q of ['bae', 'cad'])
      for (const [t, a] of [[65, 35], [40, 60], [50, 60], [100, 40], [20, 80], [90, 75], [30, 75], [120, 45]]) {
        const f = last(solveOf(theme, 'ang', [t, a], [cw, q]));
        for (const id of ['wa', 'wt', 'wq']) {
          const w = find(f, id) as unknown as { a0: number; a1: number },
            e = find(f, `${id}t`) as unknown as { dx: number; dy: number },
            d = (Math.atan2(-e.dy, e.dx) * 180) / Math.PI;
          assert.ok([d, d + 360, d - 360].some((x) => x > w.a0 && x < w.a1), `${t}・${a} の ${id}`);
        }
      }
});
