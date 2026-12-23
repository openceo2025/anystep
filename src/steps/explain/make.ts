/* レベルごとの出題。どれも、入力の画面で打てる形（Vals）で返す。 */
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { fits, type ShapeId } from './s-cal.ts';
import { PR_IDS } from './s-guess.ts';
import { REP_IDS } from './s-rep.ts';

const lin = (a: number, c: number): string => `${a === 1 ? '' : a}n${c > 0 ? `+${c}` : c < 0 ? c : ''}`;

/** いつでも□になる式をえらぶ。1つか2つが正解 */
function mkPick(t: Tools): Vals {
  const id = t.pick(['odd', 'odd', 'even', 'm3', 'm3', 'm4', 'm5']);
  const [q, r] = id === 'odd' ? [2, 1] : id === 'even' ? [2, 0] : [Number(id.slice(1)), 0];
  const good = (): string => lin(q * t.pick([1, 1, 2, 3]), q * t.ri(0, 4) + r);
  const bad = (): string => t.pick([() => lin(q, q * t.ri(0, 2) + r + 1), () => lin(1, q * t.ri(0, 2) + r || q), () => lin(q + 1, q * t.ri(0, 2) + r)])();
  return until(() => {
    const l = t.shuffle(t.chance(0.3) ? [good(), good(), bad()] : [good(), bad(), bad()]);
    return new Set(l).size === 3 && vals('pick', l, [id]);
  });
}
/** 式の読み取り */
function mkLook(t: Tools, hard: boolean): Vals {
  const g = t.pick([2, 3, 4, 5, 6, 7]);
  /* 説明の最後に出てくる、3(n+1) や 2(m+n)+1 の形も、読み取れるように */
  if (t.chance(0.25)) {
    const c = t.ri(1, 4),
      r = t.chance(0.4) ? t.ri(1, g - 1) : 0;
    return vals('look', [`${g}(${hard ? `m+n${t.chance(0.6) ? `+${c}` : ''}` : `n+${c}`})${r ? `+${r}` : ''}`]);
  }
  if (hard && t.chance(0.5)) {
    const r = t.pick([0, 0, 1]);
    const a = t.pick([1, 1, 2, 3]),
      b = t.pick([1, 1, 2]);
    return vals('look', [`${g * a}m${t.chance(0.25) ? '-' : '+'}${g * b}n${r || t.chance(0.5) ? `+${g * t.ri(0, 3) + (r || g)}` : ''}`]);
  }
  const a = t.pick([1, 1, 2, 3]),
    c = t.chance(0.35) ? t.ri(1, g - 1) : g * t.ri(1, 5);
  return vals('look', [`${g * a}n+${c}`]);
}
function mkRdr(t: Tools): Vals {
  const q = t.pick([2, 3, 4, 5, 6, 7, 8]);
  return vals('rdr', [q, t.chance(0.25) ? 0 : t.ri(1, q - 1)]);
}
const mkSum = (t: Tools): Vals => {
  const c = t.pick(['int', 'int', 'int', 'even', 'even', 'odd', 'odd', 'm3']);
  const k = c === 'int' ? t.pick([3, 3, 4, 5, 5, 6, 7]) : t.pick([2, 3, 3, 4, 5]);
  if (k >= 3 && t.chance(0.14)) return vals('sum', [k], [c, 'ends', k % 2 && t.chance(0.5) ? 'mid' : 'lo']);
  return vals('sum', [k], [c, 'all', k % 2 && t.chance(0.35) ? 'mid' : 'lo']);
};
const mkGap = (t: Tools): Vals => {
  const c = t.pick(['even', 'even', 'odd', 'odd', 'int']);
  return vals('gap', [c === 'int' ? t.ri(2, 9) : t.pick([2, 4, 6, 8, 10])], [c]);
};
const mkNos = (t: Tools): Vals => {
  const c = t.pick(['int', 'int', 'even', 'odd']);
  const k = t.pick([2, 3, 4, 5, 6]);
  const g = { int: [0, 0, 0, 3, 2, 5, 3], even: [0, 0, 2, 6, 4, 10, 6], odd: [0, 0, 4, 3, 8, 5, 12] }[c as 'int' | 'even' | 'odd'][k];
  /* 半分くらいは正しい予想、残りは、よくある思いこみ（k 個なら k の倍数、2倍の数の倍数） */
  if (g && t.chance(0.35)) return vals('nos', [k, g], [c]);
  return until(() => {
    const q = t.pick([k, 2 * k, g ? 2 * g : 3, 4]);
    return q !== g && q > 1 && q <= 16 && vals('nos', [k, q], [c]);
  });
};
const mkRem = (t: Tools, mul: boolean): Vals => {
  const q = t.pick([3, 3, 4, 5, 5, 6, 7]);
  return vals('rem', [q, t.ri(1, q - 1), t.ri(1, q - 1)], [mul ? 'mul' : t.pick(['add', 'add', 'sub'])]);
};
const digitsOf = (t: Tools, kind: 'swap' | 'other'): [number, number] => {
  const a = t.ri(2, 9),
    b = kind === 'swap' ? t.ri(1, a - 1) : t.ri(1, 9);
  return [a, b];
};
function mkDig(t: Tools): Vals {
  const f = t.pick(['add', 'add', 'sub', 'sub', 'ds2', 'swap3', 'swap3', 'ds3', 'rot']);
  if (f === 'add') {
    const [a, b] = digitsOf(t, 'other');
    return vals('dig', [10 * a + (b === a ? (b % 9) + 1 : b)], ['d2', 'swap', 'add']);
  }
  const [a, c] = digitsOf(t, 'swap');
  const m = t.ri(0, 9);
  if (f === 'sub') return vals('dig', [10 * a + c], ['d2', 'swap', 'sub']);
  if (f === 'ds2') return vals('dig', [10 * a + c], ['d2', 'dsum', 'sub']);
  if (f === 'swap3') return vals('dig', [100 * a + 10 * m + c], ['d3', 'swap', 'sub']);
  if (f === 'ds3') return vals('dig', [100 * a + 10 * m + c], ['d3', 'dsum', 'sub']);
  return vals('dig', [100 * a + 10 * Math.max(1, Math.min(m, a - 1)) + c], ['d3', 'rot', 'sub']);
}
function mkMade(t: Tools, magic: boolean): Vals {
  const id = magic ? 'six' : t.pick(['mid', 'mid', 'same', 'pal', 'twice']);
  const a = t.ri(1, 8),
    b = t.ri(1, 9 - a);
  if (id === 'mid') return vals('made', [100 * a + 10 * (a + b) + b], [id]);
  if (id === 'same') return vals('made', [111 * t.ri(1, 9)], [id]);
  if (id === 'pal') return vals('made', [1001 * a + 110 * (b === a ? b + 1 : b)], [id]);
  if (id === 'twice') return vals('made', [101 * (10 * a + (b === a ? b + 1 : b))], [id]);
  return vals('made', [1001 * t.ri(102, 987)], [id]);
}
const mkDiv = (t: Tools): Vals => {
  const w = t.pick(['n3', 'n9', 'n9', 'n4']),
    q = Number(w.slice(1));
  const four = t.chance(0.4);
  const x = t.ri(four ? 1012 : 112, four ? 8900 : 980);
  return vals('div', [t.chance(0.6) ? x - (x % q) + q : x], [w]);
};
function mkCal(t: Tools): Vals {
  const id = t.pick(['col', 'cross', 'dr', 'dl', 'sq', 'sq', 'x', 'nine', 'row'] as ShapeId[]);
  const w = id === 'sq' ? t.pick([7, 7, 5, 6, 8, 9]) : t.pick([7, 7, 7, 5, 6, 8, 10]);
  return until(() => {
    const c = t.ri(2, w === 7 ? 30 : 5 * w);
    return fits(w, id, c) && vals('cal', [w, c], [id]);
  });
}
const FALSE_CLAIMS = [['odd', 'odd', 'add', 'm4'], ['m3', 'm3', 'add', 'm6'], ['even', 'even', 'add', 'm4'], ['m5', 'm5', 'add', 'm10'], ['odd', 'odd', 'sub', 'm4'], ['even', 'odd', 'add', 'm3'], ['even', 'm3', 'mul', 'm12'], ['even', 'odd', 'mul', 'm4'], ['even', 'm3', 'add', 'm5'], ['m4', 'm4', 'add', 'm8'], ['odd', 'odd', 'mul', 'm3']];
const TRUE_CLAIMS = [['even', 'even', 'mul', 'm4'], ['m3', 'm3', 'sub', 'm3'], ['even', 'm3', 'mul', 'm6'], ['odd', 'odd', 'add', 'even'], ['m4', 'odd', 'mul', 'm4'], ['m3', 'm3', 'mul', 'm9'], ['even', 'm5', 'mul', 'm10']];
const mkNo = (t: Tools): Vals => vals('no', [], t.pick(t.chance(0.65) ? FALSE_CLAIMS : TRUE_CLAIMS));

function mkGeo(t: Tools): Vals {
  const f = t.pick(['road', 'road', 'rope', 'semi', 'semi', 'flat', 'flat', 'vol', 'vol', 'vol']);
  if (f === 'road') return vals('road', [t.pick([1, 2, 3, 4, 5, '0.5', '1.5', '2.5'])], [t.pick(['earth', 'pond', 'track', 'track'])]);
  if (f === 'rope') return t.chance(0.6) ? vals('rope', [t.pick([1, 2, 4, 5, 10, 20])], ['earth']) : vals('rope', [t.pick([1, 2, 4, 6, 8, 10])], ['ball']);
  if (f === 'semi') return t.chance(0.6) ? vals('semi', [t.ri(2, 5)], ['same']) : vals('semi', [t.pick([2, 2, 3])], ['free']);
  if (f === 'flat') return vals('flat', [t.pick([2, 3, 4, 5, 6, '[1/2]', '[1/3]'])], [t.pick(['circle', 'circle', 'square']), t.pick(['area', 'area', 'around'])]);
  return until(() => {
    const a = t.pick([1, 2, 2, 3, 3, 4, '[1/2]', '[1/3]']),
      h = t.pick([1, 2, 3, 4, 5, '[1/2]', '[1/3]', '[1/4]']);
    return !(a === 1 && h === 1) && !(typeof a === 'string' && typeof h === 'string') && vals('vol', [a, h], [t.pick(['cyl', 'cyl', 'cone', 'prism', 'pyr'])]);
  });
}

/** その回に出す型を、重みで選ぶ */
const TABLE: Record<number, [number, (t: Tools) => Vals][]> = {
  1: [
    [36, (t) => vals('rep', [], [t.pick(REP_IDS)])],
    [20, mkRdr],
    [22, mkPick],
    [22, (t) => mkLook(t, false)],
  ],
  2: [
    [46, mkSum],
    [16, mkGap],
    [16, (t) => vals('oe', [], [t.pick(['odd', 'even']), t.pick(['odd', 'even']), t.pick(['add', 'add', 'sub', 'mul'])])],
    [14, mkNos],
    [8, (t) => mkLook(t, true)],
  ],
  3: [
    [28, mkDig],
    [12, (t) => mkMade(t, false)],
    [24, (t) => mkRem(t, t.chance(0.15))],
    [14, mkDiv],
    [16, mkNo],
    [6, (t) => vals('pr', [], [t.pick(PR_IDS)])],
  ],
  4: [
    [34, mkCal],
    [42, mkGeo],
    [6, (t) => mkMade(t, true)],
    [6, (t) => vals('fib', [t.ri(1, 9), t.ri(1, 9)], [t.pick(['last', 'sum'])])],
    [4, (t) => vals('bday', [t.ri(1, 12), t.ri(1, 28)])],
    [8, (t) => mkRem(t, true)],
  ],
};
export function makeVals(lv: number, t: Tools): Vals {
  const l = TABLE[lv];
  let r = t.rng() * l.reduce((s, x) => s + x[0], 0);
  for (const [w, f] of l) if ((r -= w) < 0) return f(t);
  return l[0][1](t);
}
