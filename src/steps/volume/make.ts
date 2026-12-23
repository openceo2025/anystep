/* 4つのレベルの問題をつくる。どれも「人が打つ形（Vals）」で返す。
 *
 * 底面の形や、錐の「高さ・母線」には、合う数と合わない数がある（3・4・5 など）。
 * 途中の数がきれいになるように、合う組をならべておいて、そこからえらぶ。 */
import { until, type Tools } from '../../kit/rng.ts';
import type { Vals } from '../../kit/vals.ts';
import { vals } from './base.ts';

type N = number;

/* ---- 数の組 ---- */

/** 三角形：底辺・高さ・左の辺・右の辺 */
const TRI: [N, N, N, N][] = [[4, 3, 3, 5], [3, 4, 4, 5], [6, 4, 5, 5], [8, 3, 5, 5], [8, 6, 6, 10], [6, 8, 8, 10], [12, 5, 5, 13], [12, 8, 10, 10], [10, 12, 13, 13], [14, 12, 15, 13]];
/** 台形：上底・下底・高さ・左の辺・右の辺 */
const TRAP: [N, N, N, N, N][] = [[4, 10, 4, 5, 5], [2, 8, 4, 5, 5], [5, 11, 4, 5, 5], [3, 11, 3, 5, 5], [3, 6, 4, 4, 5], [5, 8, 4, 4, 5], [2, 6, 3, 3, 5], [6, 10, 3, 3, 5], [4, 10, 8, 8, 10], [6, 12, 4, 5, 5]];
/** 正四角錐：底面の1辺・高さ・側面の三角形の高さ */
const PYR: [N, N, N][] = [[6, 4, 5], [8, 3, 5], [12, 8, 10], [10, 12, 13], [16, 6, 10], [18, 12, 15]];
/** 円錐：半径・高さ・母線 */
const CONE: [N, N, N][] = [[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10], [5, 12, 13], [12, 5, 13], [9, 12, 15], [12, 9, 15]];
/** 円錐の側面：半径・母線（中心角がきれいになる組） */
const FAN: [N, N][] = [[3, 9], [2, 8], [3, 12], [4, 12], [5, 12], [5, 15], [4, 9], [6, 10], [3, 5], [4, 6], [3, 8], [5, 8], [2, 5], [4, 10], [6, 8], [5, 6], [2, 9], [7, 12], [5, 18], [3, 10], [2, 6], [6, 9], [2, 12], [6, 15]];
const FAN2: [N, N][] = [[12, 150], [9, 120], [8, 90], [10, 216], [6, 120], [15, 120], [12, 90], [5, 144], [8, 135], [9, 160], [18, 100], [12, 210], [6, 240], [10, 144], [16, 90], [12, 60], [9, 80], [20, 108]];

export function make(lv: number, t: Tools): Vals {
  return (lv === 1 ? lv1 : lv === 2 ? lv2 : lv === 3 ? lv3 : lv4)(t);
}
/** 重みをつけて、型をえらぶ */
const choose = (t: Tools, list: readonly (readonly [number, () => Vals])[]): Vals => {
  let x = t.rng() * list.reduce((s, [w]) => s + w, 0);
  for (const [w, f] of list) {
    x -= w;
    if (x < 0) return f();
  }
  return list[0][1]();
};

/* ---- レベル1：柱の体積 ---- */

function lv1(t: Tools): Vals {
  return choose(t, [
    [2, () => cyl(t, 'v')],
    [2, () => tri(t, 'v')],
    [1.4, () => trap(t, 'v')],
    [1, () => box(t, 'v')],
    [0.9, () => (t.chance(0.5) ? vals('quad', [2 * t.ri(2, 5), t.ri(3, 9), t.ri(4, 10)], ['rhom']) : vals('quad', [t.ri(4, 9), t.ri(3, 6), t.ri(5, 10)], ['para']))],
    [0.8, () => ell(t, 'v')],
    [0.6, () => stair(t, 'v')],
    [0.6, () => vals('area', [t.pick([12, 15, 18, 20, 24, 25, 30, 14.5, '9π', '16π', '25π', '20π']), t.pick([4, 6, 8, 10])], ['pri'])],
    [0.8, () => pie(t, 'v')],
    [0.8, () => {
      const sq = t.chance(0.4),
        a = sq ? t.ri(3, 7) : t.pick([12, 15, 18, 20, 24]),
        h = t.ri(3, 9);
      return vals('backp', [a, (sq ? a * a : a) * h], [sq ? 'side' : 'area', 'pri']);
    }],
    [0.8, () => {
      const r = t.ri(2, 6),
        h = t.ri(3, 9);
      return vals('back', [r, `${r * r * h}π`], ['v', 'cyl']);
    }],
    [0.8, () => proj(t, 'rect')],
  ]);
}
const box = (t: Tools, w: string): Vals => {
  if (t.chance(0.25)) {
    const a = t.ri(3, 8);
    return vals('box', [a, a, a], [w]);
  }
  if (t.chance(0.35)) {
    const a = t.ri(3, 8);
    return vals('box', [a, a, a + t.ri(2, 6)], [w]);
  }
  return until(() => {
    const [a, b, h] = [t.ri(4, 10), t.ri(3, 8), t.ri(3, 9)];
    return a > b && b !== h && a !== h ? vals('box', [a, b, h], [w]) : null;
  });
};
const tri = (t: Tools, w: string): Vals => {
  const [a, h, p, q] = t.pick(TRI),
    H = t.ri(5, 12);
  const flip = t.chance(0.5);
  const s: [N, N] = flip ? [q, p] : [p, q];
  /* 体積では、使わない辺も書いてあるとき（まよう問題）と、書いていないときがある */
  if (w === 'v') return vals('tri', t.chance(0.5) ? [a, h, '', '', H] : [a, h, ...s, H], [w, t.chance(0.45) ? 'lie' : 'up']);
  return vals('tri', [a, h, ...s, H], [w, 'up']);
};
const trap = (t: Tools, w: string): Vals => {
  const [c, a, h, p, q] = t.pick(TRAP),
    H = t.ri(5, 12);
  if (w === 'v' && t.chance(0.5)) return vals('trap', [c, a, h, '', '', H], [w]);
  return vals('trap', [c, a, h, p, q, H], [w]);
};
const ell = (t: Tools, w: string): Vals =>
  until(() => {
    const W = t.ri(6, 10),
      T = t.ri(5, 9),
      a = t.ri(2, W - 2),
      h = t.ri(2, T - 2);
    return W !== T && a !== h ? vals('ell', [W, T, a, h, t.ri(3, 10)], [w]) : null;
  });
const stair = (t: Tools, w: string): Vals => {
  const n = t.pick([2, 3, 3, 4]),
    a = t.ri(2, 4),
    b = t.ri(1, 3);
  return vals('stair', [n, n * a, n * b, t.ri(4, 10)], [w]);
};
/** 底面がおうぎ形の柱：[半径, 中心角]。底面積も弧も、きれいな数になる組 */
const PIE: [N, N][] = [[6, 60], [4, 90], [6, 120], [3, 120], [9, 120], [12, 30], [8, 45], [8, 90], [6, 180], [4, 180], [10, 72], [5, 72], [10, 36], [6, 90], [12, 60]];
const pie = (t: Tools, w: string): Vals => vals('pie', [...t.pick(PIE), t.ri(4, 12)], [w]);
const cyl = (t: Tools, w: string): Vals => {
  const r = t.ri(2, 8),
    h = until(() => {
      const x = t.ri(3, 12);
      return x !== r ? x : null;
    });
  return t.chance(0.32) ? vals('cyl', [2 * r, h], ['d', w]) : vals('cyl', [r, h], ['r', w]);
};
const proj = (t: Tools, f: 'rect' | 'tri'): Vals => {
  const s = t.pick(['circ', 'circ', 'quad', 'tri'] as const);
  const w = 2 * t.ri(2, 5);
  /* 横と高さが同じだと、立面図が正方形になって「長方形」と読みにくいので、ちがう数にする */
  const h = t.ri(4, 10);
  if (f === 'rect') return vals('proj', [w, h === w ? h + 1 : h, s === 'circ' ? '' : t.ri(3, 7)], [f, s]);
  /* 錐は 3 でわりきれるように、高さか底面を 3 の倍数にする */
  if (s === 'circ') return vals('proj', [w, w % 6 ? 3 * t.ri(2, 4) : t.ri(4, 9), ''], [f, s]);
  if (s === 'quad') return vals('proj', [w, w % 6 ? 3 * t.ri(2, 4) : t.ri(5, 9), w], [f, s]);
  return vals('proj', [w, 3 * t.ri(2, 4), t.ri(3, 7)], [f, s]);
};

/* ---- レベル2：錐と球の体積 ---- */

function lv2(t: Tools): Vals {
  return choose(t, [
    [2, () => {
      const [r, h, l] = t.pick(CONE);
      if (t.chance(0.45)) return vals('cone', [r, h, l], ['r', 'v']);
      const x = t.ri(2, 6),
        y = x % 3 ? 3 * t.ri(1, 4) : t.ri(3, 10);
      return t.chance(0.35) ? vals('cone', [2 * x, y, ''], ['d', 'v']) : vals('cone', [x, y, ''], ['r', 'v']);
    }],
    [1.7, () => {
      const [a, h, l] = t.pick(PYR);
      if (t.chance(0.5)) return vals('pyr', [a, h, l], ['v']);
      const x = t.ri(4, 9);
      return vals('pyr', [x, x % 3 ? 3 * t.ri(1, 4) : t.ri(4, 10), ''], ['v']);
    }],
    [1.2, () => until(() => {
      const [a, h, H] = [t.ri(4, 10), t.ri(3, 9), t.ri(4, 12)];
      return (a * h * H) % 6 === 0 && a * h !== H ? vals('tpyr', [a, h, H, ''], ['v']) : null;
    })],
    [0.6, () => {
      const S = t.pick([12, 15, 18, 20, 24, 27, 30]);
      return vals('area', [S, S % 3 ? 3 * t.ri(1, 4) : t.ri(4, 10)], ['cone']);
    }],
    [1.8, () => {
      const r = t.pick([1, 2, 3, 3, 4, 5, 6, 6, 9]),
        half = t.chance(0.35) ? 'half' : 'full';
      return t.chance(0.3) ? vals('ball', [2 * r], ['d', half, 'v']) : vals('ball', [r], ['r', half, 'v']);
    }],
    [0.9, () => {
      const [a, b] = t.pick([['cyl', 'cone'], ['cyl', 'cyl'], ['cone', 'cone'], ['cone', 'cyl']]);
      const r = t.ri(2, 4),
        h = 3 * t.ri(1, 3),
        k = a === b ? t.pick([2, 3]) : t.pick([1, 1, 2]);
      return vals('ratio', [r, h, r * k, k === 1 || t.chance(0.5) ? h : h * 2], [a, b]);
    }],
    [0.8, () => proj(t, 'tri')],
    [0.7, () => vals('fit', [t.pick([2, 3, 4, 5, 6])], [t.pick(['v', 'gap'])])],
    [0.8, () => {
      const r = t.pick([2, 3, 3, 4, 6, 6]),
        h = r % 3 ? 3 * t.ri(1, 4) : t.ri(4, 10);
      return vals('back', [r, `${(r * r * h) / 3}π`], ['v', 'cone']);
    }],
    [0.6, () => {
      const sq = t.chance(0.5),
        a = sq ? t.pick([3, 6, 9]) : t.pick([12, 15, 18, 20, 24]),
        S = sq ? a * a : a,
        h = S % 3 ? 3 * t.ri(1, 4) : t.ri(4, 10);
      return vals('backp', [a, (S * h) / 3], [sq ? 'side' : 'area', 'pyr']);
    }],
  ]);
}

/* ---- レベル3：表面積 ---- */

function lv3(t: Tools): Vals {
  return choose(t, [
    [1.7, () => {
      if (t.chance(0.5)) {
        const [r, h, l] = t.pick(CONE);
        return vals('cone', [r, h, l], ['r', 's']);
      }
      const [r, l] = t.pick(FAN);
      return t.chance(0.3) ? vals('cone', [2 * r, '', l], ['d', 's']) : vals('cone', [r, '', l], ['r', t.chance(0.75) ? 's' : 'l']);
    }],
    [1.6, () => cyl(t, t.chance(0.8) ? 's' : 'l')],
    [1.2, () => tri(t, 's')],
    [0.7, () => trap(t, 's')],
    [0.7, () => pie(t, 's')],
    [0.8, () => box(t, 's')],
    [0.6, () => (t.chance(0.5) ? ell(t, 's') : stair(t, 's'))],
    [1.3, () => {
      const [a, h, l] = t.pick(PYR);
      if (t.chance(0.5)) return vals('pyr', [a, h, l], ['s']);
      const x = t.ri(4, 10);
      return vals('pyr', [x, '', x + t.ri(0, 5)], [t.chance(0.8) ? 's' : 'l']);
    }],
    [0.5, () => {
      /* 正三角形の高さは、小数第1位までの、だいたいの長さで書く */
      const [a, h] = t.pick([[6, 5.2], [12, 10.4], [4, 3.5], [10, 8.7]]);
      return vals('tpyr', [a, h, '', a + t.ri(0, 4)], [t.chance(0.8) ? 's' : 'l']);
    }],
    [1.3, () => {
      const [r, l] = t.pick(FAN);
      return vals('fan', [r, l], [t.pick(['ang', 'ang', 's', 's', 'l'])]);
    }],
    [0.9, () => {
      const [l, g] = t.pick(FAN2);
      return vals('fan2', [l, g], [t.pick(['r', 's', 's'])]);
    }],
    [1.3, () => {
      const r = t.ri(2, 10),
        half = t.chance(0.45) ? 'half' : 'full';
      return t.chance(0.25) ? vals('ball', [2 * r], ['d', half, 's']) : vals('ball', [r], ['r', half, 's']);
    }],
    [0.5, () => vals('fit', [t.ri(2, 8)], ['s'])],
    [0.9, () => {
      if (t.chance(0.5)) {
        const r = t.ri(2, 6),
          h = t.ri(3, 10);
        return t.chance(0.5) ? vals('back', [r, `${2 * r * h}π`], ['l', 'cyl']) : vals('back', [r, `${2 * r * r + 2 * r * h}π`], ['s', 'cyl']);
      }
      const [r, l] = t.pick(FAN);
      return t.chance(0.4) ? vals('back', [r, `${r * l}π`], ['l', 'cone']) : vals('back', [r, `${r * r + r * l}π`], ['s', 'cone']);
    }],
  ]);
}

/* ---- レベル4：回転体・組み合わせ・切り取り・水 ---- */

const SMALL: [N, N, N][] = [[3, 4, 5], [4, 3, 5], [6, 8, 10], [8, 6, 10]];
function lv4(t: Tools): Vals {
  return choose(t, [
    [2.2, () => rev(t)],
    [1.8, () => comb(t)],
    [0.6, () => house(t)],
    [0.9, () => {
      const [r, h, l] = t.pick([[3, 4, 5], [4, 3, 5], [5, 12, 13]] as [N, N, N][]),
        k = r === 5 ? 2 : t.pick([2, 2, 3]);
      const m = k === 3 && t.chance(0.5) ? 2 : 1;
      return vals('frus', [r * k, h * k, l * k, r * m, h * m, l * m], [t.pick(['v', 's'])]);
    }],
    [1.1, () => {
      const w = t.pick(['cut', 'cut', 'rest']);
      if (t.chance(0.5)) {
        const a = t.pick([3, 6, 6, 9, 12]);
        if (t.chance(0.5)) return vals('cut', [a, a, a, a, a, a], [w]);
        const h = a % 2 ? a : a / 2;
        return vals('cut', [a, a, a, h, h, a], [w]);
      }
      return until(() => {
        const [a, b, h] = [t.ri(5, 10), t.ri(4, 9), t.ri(4, 9)],
          [x, y, z] = [t.ri(2, a), t.ri(2, b), t.ri(3, h)];
        return (x * y * z) % 6 === 0 && a !== b ? vals('cut', [a, b, h, x, y, z], [w]) : null;
      });
    }],
    [0.6, () => vals('fold', [t.pick([4, 6, 8, 10, 12])], [t.pick(['v', 'v', 'h', 's'])])],
    [0.7, () => until(() => {
      const [a, b, H] = [t.ri(3, 9), t.ri(3, 8), t.ri(6, 10)],
        rect = t.chance(0.45),
        p = rect ? t.pick([H, t.ri(3, H)]) : t.ri(2, H - 1),
        q = rect ? p : t.ri(2, H);
      const S2 = (p + q) * b;
      return (S2 * a) % 6 === 0 && (rect || p !== q) ? vals('wedge', [a, b, H, p, q], [t.pick(['cut', 'cut', 'rest'])]) : null;
    })],
    [0.6, () => {
      const r = t.ri(2, 6),
        a = t.ri(3, 7);
      return vals('slant', [r, a, a + 2 * t.ri(1, 3)]);
    }],
    [0.5, () => vals('octa', [t.pick([4, 6, 6, 8, 10, 12])])],
    [0.6, () => {
      const a = t.pick([8, 10, 12, 15, 20]),
        b = t.pick([5, 6, 8, 10]),
        d = t.pick([4, 5, 6, 7.5, 8]);
      if (t.chance(0.5)) return vals('water', [a, b, a * b * d], ['box']);
      const r = t.pick([4, 5, 6, 10]);
      return vals('water', [r, '', `${r * r * Math.round(d)}π`], ['cyl']);
    }],
    [1, () => {
      const s = t.pick(['wedge', 'trap', 'tetra'] as const),
        w = t.pick(['v', 'd']);
      const h = t.pick(s === 'tetra' && w === 'd' ? [6, 12] : [6, 8, 10, 12]);
      if (s === 'tetra') return until(() => {
        const [a, b] = [t.ri(6, 12), t.ri(5, 10)];
        return (a * b * h) % 6 === 0 && h % 6 === 0 ? vals('tilt', [a, b, h, ''], [s, w]) : a % 3 === 0 && h % 2 === 0 && w === 'v' ? vals('tilt', [a, b, h, ''], [s, w]) : null;
      });
      return vals('tilt', [t.ri(6, 12), t.ri(5, 10), h, s === 'trap' ? 2 * t.ri(1, h / 2 - 1) : ''], [s, w]);
    }],
    [1, () => t.pick([
      () => vals('pour', t.pick([[6, 9, 3], [6, 9, 6], [3, 8, 2], [6, 10, 4], [4, 12, 4], [6, 4, 4], [5, 12, 5], [9, 12, 6]]) as N[], ['cone', 'cyl']),
      () => vals('pour', t.pick([[4, 9, 6], [6, 5, 3], [5, 8, 10], [3, 8, 6], [6, 8, 4]]) as N[], ['cyl', 'cyl']),
      () => vals('pour', t.pick([[3, '', 3], [6, '', 6], [6, '', 4], [6, '', 8], [3, '', 6], [3, '', 2]]) as (N | string)[], ['half', 'cyl']),
      () => vals('pour', t.pick([[5, 12, 10], [6, 10, 10], [4, 15, 10], [3, 10, 5]]) as N[], ['cone', 'cube']),
    ])()],
    [0.9, () => vals('sink', t.pick([[6, 3, 1], [6, 3, 2], [6, 3, 3], [12, 6, 1], [12, 3, 4], [12, 6, 2], [8, 6, 1], [4, 3, 1], [10, 6, 1], [12, 3, 8], [6, 3, 4], [9, 6, 1]]))],
    [0.6, () => {
      const [R, r] = t.pick([[6, 3], [4, 3], [5, 3], [8, 3], [8, 6], [10, 6]]),
        x = 2 * r + t.ri(1, 6);
      return vals('fill', [R, r, `${R * R * x - (4 * r ** 3) / 3}π`]);
    }],
    [0.9, () => t.pick([
      () => vals('roll', [...t.pick([[12, 3], [10, 2], [9, 3], [8, 2], [15, 3], [15, 6], [12, 5], [10, 4], [12, 4], [9, 2]]), ''], ['cone']),
      () => vals('roll', t.pick([[9, 4, 1], [8, 4, 2], [6, 3, 2], [10, 4, 2], [12, 5, 3], [8, 3, 2], [9, 5, 2], [10, 5, 3], [12, 4, 3]]), ['cup']),
      () => vals('roll2', [t.ri(2, 5), t.pick([2.5, 3, 4, 5, 6])]),
    ])()],
    [0.6, () => {
      const [a, b] = t.pick([[3, 2], [4, 5], [3, 6], [2, 4], [3, 5], [4, 8], [5, 7], [1, 3], [2, 3], [4, 6], [5, 4], [2, 7]]);
      return vals('join', [a, b], [t.pick(['l', 'a'])]);
    }],
    [0.9, () => {
      const r = t.ri(2, 6),
        h = t.ri(3, 10);
      return t.pick([
        () => vals('backr', [`${r * r * h}π`, h], ['cyl']),
        () => vals('backr', [`${r * r * 3}π`, 9], ['cone']),
        () => vals('backr', [t.pick(['36π', '288π', '972π']), ''], ['ball']),
        () => vals('backr', [`${4 * r * r}π`, ''], ['balls']),
        () => vals('backr', [`${2 * r * h}π`, h], ['cyll']),
      ])();
    }],
  ]);
}
function rev(t: Tools): Vals {
  const w = t.pick(['v', 's']);
  const [r, h, l] = t.pick(SMALL),
    H = t.ri(3, 9);
  const s = t.pick(['rect', 'rtri', 'semi', 'quar', 'trap', 'trap', 'trapb', 'ell', 'rectri', 'dtri', 'ring', 'qrect', 'qtri'] as const);
  switch (s) {
    case 'rect':
      return vals('rev', [t.ri(2, 6), H, ''], [s, w]);
    case 'rtri':
      return vals('rev', t.pick(CONE), [s, w]);
    case 'semi':
    case 'quar':
      return vals('rev', [t.pick([3, 3, 6, 2, 5]), '', ''], [s, w]);
    case 'trap':
      return vals('rev2', [r, H, H + h, l, ''], [s, w]);
    case 'trapb':
      return vals('rev2', [r, H + h, H, l, ''], [s, w]);
    case 'ell': {
      const R = t.ri(4, 6);
      return vals('rev2', [R, t.ri(2, 5), t.ri(2, R - 1), t.ri(2, 5), ''], [s, w]);
    }
    case 'rectri':
      return vals('rev2', [r + t.ri(1, 3), t.ri(2, 6), r, h, l], [s, w]);
    case 'dtri': {
      const x = t.pick([[4, 3, 3, 5, 5], [6, 8, 8, 10, 10], [12, 5, 9, 13, 15], [12, 9, 16, 15, 20], [3, 4, 4, 5, 5], [8, 6, 15, 10, 17]]);
      return vals('rev2', x, [s, w]);
    }
    case 'ring':
      return vals('rev2', [t.ri(1, 4), t.ri(2, 4), H, '', ''], [s, w]);
    case 'qrect':
      return vals('rev2', [t.pick([3, 3, 6]), H, '', '', ''], [s, w]);
    default:
      return vals('rev2', [r, h, l, '', ''], [s, w]);
  }
}
/** 正四角柱＋正四角錐。三角形の高さがいるのは表面積だけなので、体積のときは、ときどき空にする */
function house(t: Tools): Vals {
  const w = t.pick(['v', 'v', 's']);
  const [a, k, l] = t.pick(PYR.slice(0, 4));
  return vals('house', [a, t.ri(3, 10), k, w === 'v' ? '' : l], [w]);
}
function comb(t: Tools): Vals {
  const w = t.pick(['v', 's']);
  const [r, h, l] = t.pick(SMALL),
    H = t.ri(3, 9);
  switch (t.pick(['tower', 'bore', 'pipe', 'drop', 'dome', 'twin', 'scoop'] as const)) {
    case 'tower':
      return vals('comb', [r, H, h, l, ''], ['tower', w]);
    case 'bore':
      return vals('comb', [r, h + t.ri(1, 5), h, l, ''], ['bore', w]);
    case 'pipe': {
      const R = t.ri(3, 7);
      return vals('comb', [R, t.ri(1, R - 1), H, '', ''], ['pipe', w]);
    }
    case 'drop':
      return vals('comb', [r, h, l, '', ''], ['drop', w]);
    case 'dome':
      return vals('comb', [t.pick([3, 3, 6, 2]), H, '', '', ''], ['dome', w]);
    case 'scoop': {
      const R = t.pick([3, 3, 6, 6]);
      return vals('comb', [R, R + t.ri(0, 5), '', '', ''], ['scoop', w]);
    }
    default: {
      const x = t.pick([[4, 3, 3, 5, 5], [6, 8, 8, 10, 10], [12, 5, 9, 13, 15], [12, 9, 16, 15, 20]]);
      return vals('comb', x, ['twin', w]);
    }
  }
}
