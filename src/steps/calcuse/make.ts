/* レベルごとの出題。どれも、入力の画面で打てる形（Vals）で返す。 */
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { dsqOf, facnOf } from './find.ts';

const S = (v: number): string => (v < 0 ? String(v) : `+${v}`);
const r1 = (v: number): string => String(Math.round(v * 100) / 100);

/* ---- 1 計算のくふう ---- */

function mkNum(t: Tools): Vals {
  const base = t.pick([50, 100, 100, 100, 200, 30, 40, 60, 80, 1000]);
  const d = t.ri(1, 4);
  const w = t.pick(['pm', 'pm', 'pm', 'up', 'up', 'down', 'down', 'sq', 'sq', 'sq', 'ab', 'ab', 'dist', 'dist', 'com', 'com', 'psq', 'lsq', 'lsq', 'dsq', 'near', 'order', 'part']);
  const s = ((): string => {
    switch (w) {
      case 'pm':
        return t.chance(0.5) ? `${base - d}×${base + d}` : `${base + d}×${base - d}`;
      case 'up':
        return `${base + d}^2`;
      case 'down':
        return `${base - d}^2`;
      case 'sq': {
        const a = t.ri(21, 98),
          s = t.pick([10, 20, 30, 40, 50, 100, a % 10 ? 2 * (a % 10) : 20]);
        const b = t.chance(0.6) ? 100 - a : a - s;
        return b > 0 && b < a ? `${a}^2-${b}^2` : `${a}^2-${a - t.ri(1, 4)}^2`;
      }
      case 'ab': {
        const p = t.ri(1, 4),
          q = until(() => {
            const v = t.nz(-3, 5);
            return Math.abs(v) !== p && v;
          });
        return `${base + p}×${base + q}`;
      }
      case 'dist': {
        const k = t.ri(12, 89),
          tot = t.pick([10, 100, 100, 50]),
          a = t.ri(2, tot - 2);
        return t.chance(0.6) ? `${k}×${a}+${k}×${tot - a}` : `${k}×${tot + a}-${k}×${a}`;
      }
      case 'com': {
        const a = t.pick([1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5]),
          b = until(() => {
            const v = t.pick([0.5, 1.5, 2.5, 3.5, 4.5]);
            return v < a && v;
          });
        const k = t.pick(['3', '4', '5', '6', '3.14']);
        return `${a}^2×${k}-${b}^2×${k}`;
      }
      case 'psq': {
        const a = t.ri(21, 97),
          up = t.chance(0.5);
        const b = up ? 100 - a : a % 10 || 7;
        return up ? `${a}^2+2×${a}×${b}+${b}^2` : `${a}^2-2×${a}×${b}+${b}^2`;
      }
      case 'lsq': {
        /* 98²+4×98+4：まん中が 2×98×2 だと、自分で気づく問題 */
        const e = t.ri(1, 5),
          c = t.pick([50, 100, 100, 200]);
        return t.chance(0.6) ? `${c - e}^2+${2 * e}×${c - e}+${e * e}` : `${c + e}^2-${2 * e}×${c + e}+${e * e}`;
      }
      case 'part':
        return t.pick([`${base - d}×${base + d}+${d * d}`, `${base - d}×${base + d}×${t.ri(2, 5)}`, `${base + d}^2-${t.ri(2, 9) * 10}`]);
      case 'dsq': {
        const n = t.pick([11, 21, 31, 41, 51, 101, 201, 1001, 2026]);
        return t.chance(0.5) ? `${n}^2-${n - 1}×${n + 1}` : `${n}^2-${n - 1}^2`;
      }
      case 'near':
        return `${t.pick([98, 99, 101, 102, 199, 201, 49, 51])}×${t.ri(12, 48)}`;
      default: {
        const k = t.pick([[25, 4], [125, 8], [5, 20], [50, 2]]);
        return `${k[0]}×${t.pick([13, 17, 23, 37, 39, 43])}×${k[1]}`;
      }
    }
  })();
  return vals('num', [s]);
}
function mkFast(t: Tools): Vals {
  const a = t.ri(1, 9),
    b = t.ri(1, 9);
  if (t.chance(0.35)) return vals('fast', [10 * a + 5, 10 * a + 5]);
  if (t.chance(0.72)) return vals('fast', [10 * a + b, 10 * a + 10 - b]);
  const p = t.ri(1, 9);
  return vals('fast', [10 * p + b, 10 * (10 - p) + b]);
}

/* ---- 2 式の値 ---- */

function mkVal1(t: Tools): Vals {
  if (t.chance(0.6)) {
    /* 因数分解してから。どちらかのかっこが、きりのよい数になる x をえらぶ */
    const p = t.nz(-9, 9),
      q = t.pick([p, p, -p, t.nz(-9, 9)]);
    const R = t.pick([100, 100, 50, 30, 200, 20, 40]);
    const x = R - p;
    const m = p + q === 0 ? '' : `${Math.abs(p + q) === 1 ? (p + q < 0 ? '-' : '+') : S(p + q)}x`;
    return vals('val1', [`x^2${m}${S(p * q)}`, `${t.chance(0.12) ? -R - q : x}`]);
  }
  /* 展開すると、x² が消えて楽になる式 */
  const a = t.nz(-6, 6),
    b = t.nz(-6, 6),
    c = t.nz(-6, 6);
  const x = t.pick(['12', '15', '-3', '-7', '25', '[1/2]', '-[1/3]', '1.5', '[3/4]', '-[1/2]']);
  const F = (v: number): string => `(x${S(v)})`;
  return vals('val1', [t.pick([`${F(a)}^2-${F(b)}${F(c)}`, `${F(a)}${F(-a)}-x${F(b)}`, `${F(a)}${F(b)}-${F(c)}^2`, `${F(a)}^2-${F(b)}^2`]), x]);
}
function mkVal2(t: Tools): Vals {
  const w = t.pick(['pm', 'pm', 'sq', 'sq', 'ps', 'xy', 'ex', 'ex2', 'k']);
  if (w === 'pm') {
    const s = t.pick([10, 100, 20, 5, 50]),
      d = t.pick([3, 4, 5, 6, 7, 1.4, 2.6, 0.8]);
    return vals('val2', ['x^2-y^2', r1((s + d) / 2), r1((s - d) / 2)]);
  }
  if (w === 'sq') {
    const d = t.pick([10, 20, 30, 40, 100]),
      y = t.ri(3, 48);
    return vals('val2', ['x^2-2xy+y^2', `${y + d}`, `${y}`]);
  }
  if (w === 'ps') {
    const x = t.ri(11, 88);
    return vals('val2', ['x^2+2xy+y^2', `${x}`, `${100 - x}`]);
  }
  if (w === 'xy') {
    const x = t.ri(3, 17),
      s = t.pick([10, 20, -10]);
    return t.chance(0.5) ? vals('val2', ['x^2y+xy^2', `${x}`, `${s - x}`]) : vals('val2', ['x^2y-xy^2', `${x}`, `${x - t.pick([10, 20])}`]);
  }
  if (w === 'ex') return vals('val2', ['(x+y)^2-(x-y)^2', `${t.pick([25, 5, 15, 35])}`, `${t.pick([-4, 4, 6, -8, 12])}`]);
  if (w === 'ex2') return vals('val2', [t.pick(['(x+2y)(x-2y)-(x-y)^2', '(x+3y)(x-3y)-(x+y)^2', '(x-y)^2-x(x-4y)', '(x+y)^2-(x^2+y^2)']), ...t.pick([['4', '[1/2]'], ['6', '-[1/3]'], ['3', '-[1/2]'], ['5', '-2'], ['-3', '2'], ['7', '-1'], ['-1', '5'], ['8', '[1/4]'], ['-2', '3'], ['10', '-3']])]);
  const m = t.pick([2, 3]),
    y = t.ri(4, 16),
    s = t.pick([50, 100, 20 + 2 * m * y]);
  return vals('val2', [`x^2-${m * m}y^2`, `${s - m * y > 0 ? s - m * y : s}`, `${y}`]);
}
function mkSym(t: Tools, hard: boolean): Vals {
  const k = hard ? t.pick(['com', 'one', 'inv', 'rat', 'trm', 'tri', 'ss']) : t.pick(['sq', 'sq', 'sq', 'ds', 'ds', 'ss', 'trm', 'com']);
  if (!hard && t.chance(0.25)) return vals('sym', [t.ri(1, 7), t.ri(1, 12)], ['dif', t.pick(['sq', 'ss', 'tri'])]);
  return until(() => {
    const p = t.nz(-8, 9),
      q = t.nz(-9, 12);
    return p * p - 4 * q >= 0 && vals('sym', [p, q], ['sum', k]);
  });
}
/** 多くは、x も y も正になる組（面積の図で見られる）。ときどき、負の数がまじる */
const mkPmv = (t: Tools): Vals => t.chance(0.7) ? until(() => {
  const s = t.pick([t.ri(5, 25), 2.5, 7.5, 10]),
    d = t.pick([t.ri(2, 12), 1.5, 4, 6]);
  return s > d && vals('pmv', [s, d]);
}) : vals('pmv', [t.pick([t.ri(4, 25), t.nz(-9, 15), 2.5, 1.5]), t.pick([t.nz(-9, 9), t.ri(2, 12), 4, 6])]);

/* ---- 3 数の性質 ---- */

const TY = ['int', 'even', 'odd'] as const;
const mkCons2 = (t: Tools): Vals => vals('cons2', [], [t.pick(TY), t.pick(['sd', 'sd', 'p1', 'p1', 'ss'])]);
const mkCons3 = (t: Tools): Vals => vals('cons3', [], [t.pick(TY), t.pick(['mid', 'mid', 'ends', 'p1', 'ss'])]);
const mkCons4 = (t: Tools): Vals => vals('cons4', [], [t.pick(TY)]);
const mkOdds = (t: Tools): Vals => vals('odds', [], [t.pick(['oo', 'eo', 'o1', 'od'])]);
const mkFour = (t: Tools): Vals => vals('four', [t.pick([7, 7, 7, 5, 6, 8, 9, 10])], [t.pick(['x2', 'x2', 'cross', 'x3'])]);
const mkDig = (t: Tools): Vals => vals('dig', [], [t.pick(['m99', 'm11', 'm9'])]);
const mkFastp = (t: Tools): Vals => vals('fastp', [], [t.pick(['five', 'ten'])]);
function mkFacn(t: Tools): Vals {
  return until(() => {
    const c = t.pick([6, 8, 10, 12, 12, 14, 15, 16, 18, 20, 24, 28, 30, 36, -6, -8, -10, -12, -14, -15, -16, -18, -20, -24]);
    return facnOf(c).length > 1 && vals('facn', [c]);
  });
}

/* ---- 4 図形・規則性 ---- */

const mkRoad = (t: Tools): Vals => vals('road', [t.ri(5, 30), t.ri(1, 4)], [t.pick(['sq', 'ci', 'ci'])]);
const mkRroad = (t: Tools): Vals =>
  until(() => {
    const h = t.ri(5, 20),
      w = t.ri(6, 30);
    return w > h && vals('rroad', [h, w, t.ri(1, 4)]);
  });
const mkTrack = (t: Tools): Vals => vals('track', [t.pick([20, 30, 40, 50, 60]), t.pick([10, 12, 15, 20]), t.ri(2, 5)]);
const mkFan = (t: Tools): Vals => vals('fan', [t.ri(5, 16), t.ri(1, 4), t.pick([90, 120, 60, 180, 45, 150])]);
const mkGeo = (t: Tools): Vals => {
  const k = t.pick(['sum', 'dif', 'rec', 'knife', 'ring', 'knife']);
  return until(() => {
    const a = t.ri(4, 14),
      b = t.ri(2, 10);
    /* M（まん中）を使う図は、P と M が近すぎると見分けにくい */
    return a - b >= (['sum', 'dif', 'rec'].includes(k) ? 4 : 2) && (a - b) % 2 === 0 && vals('geo', [a, b], [k]);
  });
};
const mkPat = (t: Tools): Vals => vals('pat', [t.pick([10, 12, 15, 20, 25, 30, 50, 100])], [t.pick(['frame', 'tile', 'odd', 'near', 'tri'])]);
const mkChg = (t: Tools): Vals => vals('chg', [t.ri(2, 10)], [t.pick(['mid', 'sd'])]);
const mkDsq = (t: Tools): Vals =>
  until(() => {
    const n = t.pick([7, 9, 11, 13, 15, 16, 21, 24, 27, 32, 33, 35, 39, 40, 45, 48, 55, 60, 63, 72]);
    return dsqOf(n).length > 0 && vals('dsq', [n], [t.pick(['xy', 'nk'])]);
  });

export function makeVals(lv: number, t: Tools): Vals {
  const x = t.ri(1, 100);
  if (lv === 1) return x <= 74 ? mkNum(t) : mkFast(t);
  if (lv === 2) return x <= 38 ? mkVal1(t) : x <= 66 ? mkVal2(t) : x <= 90 ? mkSym(t, false) : mkPmv(t);
  if (lv === 3) return x <= 20 ? mkCons2(t) : x <= 40 ? mkCons3(t) : x <= 47 ? mkCons4(t) : x <= 58 ? mkOdds(t) : x <= 74 ? mkFour(t) : x <= 80 ? mkDig(t) : x <= 86 ? mkFastp(t) : mkFacn(t);
  return x <= 18 ? mkRoad(t) : x <= 26 ? mkRroad(t) : x <= 32 ? mkTrack(t) : x <= 40 ? mkFan(t) : x <= 58 ? mkGeo(t) : x <= 74 ? mkPat(t) : x <= 83 ? mkDsq(t) : x <= 91 ? mkChg(t) : mkSym(t, true);
}
