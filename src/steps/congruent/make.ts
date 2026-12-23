/* 出題（レベルごと）。
 *
 * レベル1：合同な図形（対応する辺と角）　レベル2：合同条件
 * レベル3：証明のしくみ（仮定と結論・根拠）　レベル4：いろいろな証明
 * 証明の問題は、「仮定がぜんぶ使われて、三角形の合同で証明できる組み合わせ」だけを、下の表から出す
 * （証明できない組み合わせは、「自分の問題」で入力したときだけ出る）。 */
import { UserError } from '../../core/step.ts';
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { figOf } from './figs.ts';
import type { Part } from './job.ts';
import { exOf } from './pf.ts';

type Mk = (t: Tools) => Vals;
/** 出やすさ（重み）つきで、1つえらぶ */
function choose(t: Tools, a: readonly (readonly [number, Mk])[]): Mk {
  let r = t.rng() * a.reduce((s, [w]) => s + w, 0);
  for (const [w, f] of a) if ((r -= w) < 0) return f;
  return a[a.length - 1][1];
}
const turn = (t: Tools): string => t.pick(['turn', 'turn', 'flip', 'flip', 'same']);

/* ---- レベル1 ---- */

/** 対応する順が、アルファベットの順になっているもの（def）は、少なめにする */
const order = (t: Tools): string => t.pick(['efd', 'fde', 'edf', 'dfe', 'fed', 'efd', 'fde', 'def']);
const corr: Mk = (t) => {
  const L = until(() => {
    const a = t.sample([3, 4, 5, 6, 7, 8, 9], 3);
    const m = Math.max(...a);
    return 2 * m <= a[0] + a[1] + a[2] - 2 && a;
  });
  /* ときどき、小数の長さをまぜる */
  const f: (number | string)[] = [...L];
  if (t.chance(0.25)) f[t.ri(0, 2)] = `${t.pick(L)}.5`;
  return vals('corr', ok3(f) ? f : L, [order(t), t.pick(['de', 'ef', 'fd']), turn(t)]);
};
/** 3つの長さが、どれもちがって、三角形になるか */
function ok3(f: readonly (number | string)[]): boolean {
  const x = f.map(Number),
    m = Math.max(...x);
  return new Set(x).size === 3 && 2 * m <= x[0] + x[1] + x[2] - 1.5;
}
const corra: Mk = (t) => {
  const [A, B] = until(() => {
    const a = t.chance(0.6) ? t.ri(8, 20) * 5 : t.ri(41, 99),
      b = t.chance(0.6) ? t.ri(8, 20) * 5 : t.ri(41, 99),
      c = 180 - a - b;
    return c >= 35 && a !== b && b !== c && a !== c && ([a, b] as const);
  });
  return vals('corra', [A, B], [order(t), t.pick(['dd', 'ee', 'ff']), turn(t)]);
};
const quad: Mk = (t) => {
  const A = t.ri(17, 24) * 5,
    B = t.ri(13, 18) * 5,
    G = t.ri(13, 21) * 5;
  const [ab, fg] = t.pick([[3, 4], [4, 5], [4, 6], [5, 6], [5, 7], [4, 3], [5, 4], [6, 5], [6, 4], [7, 5]]);
  return vals('quad', [ab, A, B, fg, G], [t.pick(['ef', 'bc', 'ee', 'ff', 'cc', 'hh', 'hh', 'dd', 'dd']), turn(t)]);
};
const name: Mk = (t) => vals('name', [], [...until(() => {
  const a = t.shuffle(['de', 'ef', 'fd']);
  return a.join() !== 'de,ef,fd' && a;
}), turn(t)]);
const same: Mk = (t) => {
  const [a, b] = until(() => {
    const p = [t.ri(2, 8), t.ri(2, 6)] as const;
    return p[0] !== p[1] && p;
  });
  const how = t.pick(['quarter', 'mirror', 'half', 'same', 'quarter', 'mirror']);
  if (t.chance(0.55)) return vals('same', [a, b, a, b], [how]);
  /* 合同でないもの：1つだけ長さがちがう・形は同じで大きさがちがう */
  const [c, d] = until(() => {
    const p = t.chance(0.4) && a % 2 === 0 && b % 2 === 0 ? ([a / 2, b / 2] as const) : t.chance(0.5) ? ([a + t.pick([-1, 1]), b] as const) : ([a, b + t.pick([-1, 1])] as const);
    return Math.min(...p) >= 1 && Math.max(...p) <= 8 && !(p[0] === b && p[1] === a) && p;
  });
  return vals('same', [a, b, c, d], [how]);
};

/* ---- レベル2 ---- */

const S3 = ['ab', 'bc', 'ca'],
  A3 = ['aa', 'bb', 'cc'];
/** 辺 i は、角 i と角 i+1 の間 */
const COND3: [number, (t: Tools) => string[]][] = [
  [14, () => [...S3]],
  [
    22,
    (t) => {
      const i = t.ri(0, 2);
      return [S3[i], S3[(i + 1) % 3], A3[(i + 1) % 3]];
    },
  ],
  [
    20,
    (t) => {
      const i = t.ri(0, 2);
      return [S3[i], A3[i], A3[(i + 1) % 3]];
    },
  ],
  [
    14,
    (t) => {
      const i = t.ri(0, 2);
      return [S3[i], A3[t.chance(0.5) ? i : (i + 1) % 3], A3[(i + 2) % 3]];
    },
  ],
  [
    20,
    (t) => {
      const i = t.ri(0, 2);
      return [S3[i], S3[(i + 1) % 3], A3[t.chance(0.5) ? i : (i + 2) % 3]];
    },
  ],
  [10, () => [...A3]],
];
const cond: Mk = (t) => {
  let r = t.rng() * 100;
  const f = COND3.find(([w]) => (r -= w) < 0) ?? COND3[1];
  return vals('cond', [], [...t.shuffle(f[1](t)), turn(t)]);
};
const more: Mk = (t) => vals('more', [], [...t.sample([...S3, ...A3], 2), turn(t)]);
const deg5 = (t: Tools, a: number, b: number): number => t.ri(Math.ceil(a / 5), Math.floor(b / 5)) * 5;
/** 1つに決まる？：角が間にないとき（2つできる・1つだけ・できない）も、まぜる */
const one: Mk = (t) => {
  const r = t.rng();
  const bc = t.ri(5, 9);
  if (r < 0.18)
    return vals('one', [bc, ...until(() => {
      const [x, y] = [t.ri(3, 9), t.ri(3, 9)];
      return (t.chance(0.85) ? x + y > bc + 1 && Math.abs(x - y) < bc - 1 : x + y < bc) && [x, y];
    })], ['ab', 'ca']);
  if (r < 0.36) return t.chance(0.5) ? vals('one', [bc, t.ri(4, 8), deg5(t, 35, 110)], ['ab', 'bb']) : vals('one', [bc, t.ri(4, 8), deg5(t, 35, 110)], ['ca', 'cc']);
  if (r < 0.54) return vals('one', [bc, deg5(t, 35, 75), deg5(t, 35, 75)], ['bb', 'cc']);
  if (r < 0.66) return vals('one', [bc, deg5(t, 40, 80), deg5(t, 35, 65)], ['aa', t.pick(['bb', 'cc'])]);
  /* 2辺と、間にない角 */
  /* BC が短くて角が大きいと、「2つできる」長さが整数で作れない */
  const a = t.pick(bc > 5 ? [30, 35, 40, 45, 50] : [30, 35, 40, 45]);
  const h = bc * Math.sin((a * Math.PI) / 180);
  const len = t.chance(0.65) ? until(() => {
    const x = t.ri(3, bc - 1);
    return x > h + 0.35 && x;
  }) : t.chance(0.5) ? bc + t.ri(1, 2) : Math.max(2, Math.floor(h - 0.4));
  return t.chance(0.5) ? vals('one', [bc, len, a], ['ab', 'cc']) : vals('one', [bc, len, a], ['ca', 'bb']);
};
const pair: Mk = (t) => {
  const [B, C] = until(() => {
    const b = deg5(t, 35, 85),
      c = deg5(t, 35, 85),
      a = 180 - b - c;
    return a >= 35 && a <= 100 && b !== c && a !== b && a !== c && ([b, c] as const);
  });
  const A = 180 - B - C,
    bc = t.ri(4, 9);
  const r = t.rng();
  /* 0〜：同じ順に合同　0.35〜：順が入れかわって合同　0.6〜：辺の長さがちがう　0.8〜：角がちがう */
  const G = r < 0.35 || (r >= 0.6 && r < 0.8) ? { dd: A, ee: B, ff: C } : r < 0.6 ? { dd: A, ee: C, ff: B } : { dd: A - 5, ee: B, ff: C + 5 };
  const k = t.sample(['dd', 'ee', 'ff'] as const, 2);
  const ef = r >= 0.6 && r < 0.8 ? bc + t.pick([-1, 1]) : bc;
  return vals('pair', [bc, B, C, ef, G[k[0]], G[k[1]]], [k[0], k[1], turn(t)]);
};

/** 辺が2つ・3つ分かっている2つの三角形。名前の順（AB の相手が DE とはかぎらない）と、角の場所をまぜる */
const pairs: Mk = (t) => {
  const r = t.rng();
  const L = until(() => {
    const a = t.sample([4, 5, 6, 7, 8, 9, 10], 3),
      m = Math.max(...a);
    return 2 * m <= a[0] + a[1] + a[2] - 2 && a;
  });
  if (r < 0.34) {
    /* 3組の辺：ときどき、1つだけ長さをずらす */
    const M = t.shuffle(L);
    if (r > 0.26) M[t.ri(0, 2)] += t.pick([-1, 1]);
    return vals('pairs', [...L, ...M], ['ca', 'fd', turn(t)]);
  }
  const [x, y] = L,
    w = deg5(t, 35, 100);
  const [p, q] = t.chance(0.6) ? [y, x] : [x, y];
  if (r < 0.72) return vals('pairs', [x, y, w, p, q, w], ['bb', 'ee', turn(t)]);
  if (r < 0.8) return vals('pairs', [x, y, w, p, q, w + t.pick([-10, 10])], ['bb', 'ee', turn(t)]);
  /* 数は同じでも、角が間にない（かけないときは、作りなおす） */
  if (r < 0.92) return vals('pairs', [x, y, w, p, q, w], ['bb', t.pick(['dd', 'ff']), turn(t)]);
  const [big, small] = [Math.max(x, y), Math.min(x, y)],
    u = t.pick([30, 35, 40, 45, 50]);
  return vals('pairs', [big, small, u, big, small, u], ['aa', 'dd', turn(t)]);
};

/* ---- レベル3・4：証明 ---- */

/** 図ごとの、出題する組み合わせ（仮定>結論）。仮定がぜんぶ使われて、三角形の合同で証明できるもの */
const EASY: Record<string, string[]> = {
  cross: ['ao.co>sd', 'ao.co>aa', 'ao.co>ac', 'ao.aa>sd', 'ao.aa>co', 'ao.pr>sd', 'ao.pr>co', 'co.pr>sd', 'co.pr>ao', 'co.ac>sd', 'co.ac>ao', 'pr.sd>ao', 'pr.sd>co'],
  kite: ['ab.cb>bd', 'ab.cb>aa', 'ab.cb>ac', 'ab.aa>bd', 'ab.aa>ac', 'ab.aa>cb', 'cb.ac>bd', 'cb.ac>aa', 'cb.ac>ab', 'aa.ac>ab', 'aa.ac>cb'],
  share: ['ab.ac>aa', 'ab.ac>bb', 'ab.ac>cc', 'ab.bb>aa', 'ab.bb>cc', 'ab.bb>ac', 'ac.cc>aa', 'ac.cc>bb', 'ac.cc>ab', 'bb.cc>ac', 'bb.cc>ab'],
  bis: ['bi.oa>pa', 'bi.oa>pp', 'bi.oa>oo', 'bi.pp>pa', 'bi.pp>oa', 'oa.pa>pp', 'oa.pa>oo', 'oa.pa>bi', 'pa.pp>oa', 'pa.pp>oo', 'pa.pp>bi'],
  perp: ['mi.pe>pa', 'mi.pe>aa', 'mi.pe>pp', 'mi.pa>aa', 'mi.pa>pp', 'pe.pp>pa', 'pe.pp>mi', 'pa.pp>aa', 'pa.pp>mi'],
};
/** 少し長い証明（残りの角・平行・垂直を言うもの、2回合同を言うもの） */
const HARD: Record<string, string[]> = {
  cross: ['ao.co>pr', 'ao.ac>co', 'ao.ac>sd', 'co.aa>ao'],
  bis: ['bi.pe>pa', 'bi.pe>oa', 'bi.oo>pa'],
  perp: ['mi.pa>pe', 'pa.pp>pe', 'pe.aa>pa', 'pe.aa>mi'],
  diag: ['ab.bc>bd', 'ab.bc>pb', 'ab.bc>pc', 'ab.bc>aa', 'ab.pb>bc', 'ab.pb>bd', 'ab.pb>pc', 'ab.pb>cc', 'ab.aa>bc', 'ab.aa>pc', 'bc.pc>ab', 'bc.pc>pb', 'bc.pc>aa', 'pb.pc>ab', 'pb.pc>bc', 'pb.bd>ab', 'pc.bd>bc'],
  slide: ['be.ab.ac>pb', 'be.ab.ac>pc', 'be.ab.ac>aa', 'be.ab.pb>pc', 'be.ab.pb>ac', 'be.ab.pb>aa', 'be.ac.pc>pb', 'be.ac.pc>ab', 'be.pb.pc>ab', 'be.pb.pc>ac'],
  wing: ['ab.ad>be', 'ab.ad>bb', 'ab.ad>ee', 'ab.bb>be', 'ab.bb>ad', 'ab.bd>be', 'ab.bd>bb', 'ad.bd>be', 'ad.ee>be', 'ad.ee>ab', 'ab.pe>be', 'ab.pe>ad', 'ad.pe>ab', 'bb.bd>ab'],
  trap: ['mi>am', 'mi>ad', 'am>mi', 'am>ad', 'ad>am', 'ad>mi'],
  eqt: ['line:>ae', 'line:>aa', 'turn:>ae', 'turn:>aa', 'turn:>ee', 'over:>ae', 'over:>aa'],
  eqin: ['bd>ad', 'bd>aa', 'dc>ad', 'aa>ad', 'aa>bd', 'dd>ad'],
  sqs: ['line:>bg', 'line:>bb', 'turn:>bg', 'turn:>bb', 'turn:>gg'],
  sqin: ['be>ae', 'be>aa', 'be>ee', 'ec>ae', 'aa>ae', 'aa>be'],
  circ: ['oo>ab', 'oo>aa', 'ab>oo', 'ab>aa'],
  fold: ['>bf', '>af'],
};
const proof =
  (T: Record<string, string[]>, k: string): Mk =>
  (t) =>
    exOf(figOf(k), t.pick(T[k]));
/** 選択肢が1つか2つだけの型：どれかをえらぶ */
const fromForm =
  (p: Part): Mk =>
  (t) =>
    vals(p.kind.k, [], p.kind.o!.map((o) => t.pick(o.items).v));

/** はかれないきょり：場面ごとに、ありそうな長さ */
const far: Mk = (t) => {
  const where = t.pick(['pond', 'river', 'ship']);
  const [p, q] = until(() => {
    const u = where === 'ship' ? 10 : 1;
    const a = t.ri(12, 48) * u,
      b = t.ri(10, 40) * u;
    return a !== b && a / b < 1.9 && b / a < 1.5 && ([a, b] as const);
  });
  return vals('far', [p, q], [where]);
};

/** レベルごとの出し方。part は、型の名前 → 型 */
export function makeVals(lv: number, t: Tools, part: (k: string) => Part): Vals {
  const form = (k: string): Mk => fromForm(part(k));
  const T: Record<number, [number, Mk][]> = {
    1: [
      [28, corr],
      [24, corra],
      [18, quad],
      [14, name],
      [16, same],
    ],
    2: [
      [30, cond],
      [14, more],
      [18, one],
      [10, pair],
      [16, pairs],
      [22, form('find')],
    ],
    3: [
      [24, form('hyp')],
      [18, form('fix')],
      [9, form('ext')],
      [11, form('gen')],
      ...Object.keys(EASY).map((k): [number, Mk] => [7.6, proof(EASY, k)]),
    ],
    4: [...Object.keys(HARD).map((k): [number, Mk] => [WEIGHT[k] ?? 6, proof(HARD, k)]), [13, form('con')], [11, far]],
  };
  const list = T[lv] ?? T[1];
  /* 図がかけない数の組み合わせになったら、作りなおす */
  return until(() => {
    const v = choose(t, list)(t);
    try {
      part(v.k).read(structuredClone(v));
      return v;
    } catch (e) {
      if (e instanceof UserError) return null;
      throw e;
    }
  });
}
/** 図ごとの出やすさ（組み合わせの数が少ないものは、少なめにする） */
const WEIGHT: Record<string, number> = { cross: 3, bis: 3, perp: 4, diag: 10, slide: 8, wing: 11, trap: 5, eqt: 6, eqin: 6, sqs: 5, sqin: 6, circ: 4, fold: 3 };
