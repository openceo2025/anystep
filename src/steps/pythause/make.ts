/* 出題：レベルごとの型と、きれいな答えになる数の選び方。 */
import type { Tools } from '../../kit/rng.ts';
import type { Vals } from '../../kit/vals.ts';
import { vals } from './base.ts';

/** n ＝ k²×m。√n は k√m になる */
function split(n: number): [number, number] {
  let k = 1;
  for (let i = 2; i * i <= n; i++) while (n % (i * i) === 0) [n, k] = [n / (i * i), k * i];
  return [k, n];
}
/** √n が、きれいな形か（m が小さい・外へ出した数が大きすぎない） */
const ok = (n: number, m: number = 7): boolean => {
  if (n <= 0 || n % 1) return false;
  const [k, r] = split(n);
  return r <= m || (k === 1 && n <= 41);
};
const whole = (n: number): boolean => n > 0 && split(n)[1] === 1 && n % 1 === 0;
const rt = (k: number, m: number): string => `${k === 1 ? '' : k}√${m}`;
const again = <T>(f: () => T | null): T => {
  for (let i = 0; i < 4000; i++) {
    const x = f();
    if (x !== null) return x;
  }
  throw new Error('出題の型がおかしい');
};
type Gen = (t: Tools) => Vals;
/** 重みをつけて、1つえらぶ */
const mix = (...a: [number, Gen][]): Gen => (t) => {
  let r = t.ri(1, a.reduce((s, x) => s + x[0], 0));
  for (const [w, g] of a) if ((r -= w) <= 0) return g(t);
  return a[0][1](t);
};
const G: Record<string, Gen> = {
  /* レベル1 */
  box: (t) =>
    again(() => {
      const v = [t.ri(1, 9), t.ri(2, 9), t.ri(2, 12)];
      const n = v.reduce((s, x) => s + x * x, 0);
      if (new Set(v).size < 2) return null;
      return whole(n) || (t.chance(0.3) && ok(n, 6)) ? vals('box', v) : null;
    }),
  cube: (t) => (t.chance(0.55) ? vals('cube', [t.ri(2, 12)], ['edge']) : t.chance(0.5) ? vals('cube', [rt(t.ri(2, 9), 3)], ['diag']) : vals('cube', [t.pick([3, 6, 9, 12, 15, 18])], ['diag'])),
  side: (t) =>
    again(() => {
      const [a, b, d] = [t.ri(1, 9), t.ri(2, 9), t.ri(5, 15)];
      const h = d * d - a * a - b * b;
      return h > 3 && (whole(h) || (t.chance(0.25) && ok(h, 6))) ? vals('side', [a, b, d]) : null;
    }),
  in: (t) =>
    again(() => {
      const k = t.pick(['am', 'dm', 'mn']);
      const [d, w, h] = t.chance(0.35) ? [1, 1, 1].fill(t.pick([4, 6, 8, 10])) : [t.ri(2, 10), t.ri(2, 10), t.ri(2, 10)];
      if ((k !== 'dm' && d % 2) || (k === 'dm' && h % 2) || (k === 'mn' && w % 2)) return null;
      const n = k === 'am' ? w * w + (d * d) / 4 + h * h : k === 'dm' ? w * w + d * d + (h * h) / 4 : (w * w + d * d) / 4 + h * h;
      return whole(n) || ok(n, 6) ? vals('in', [d, w, h], [k]) : null;
    }),
  /* レベル2 */
  pyr: (t) =>
    again(() => {
      const w = t.pick(['h', 'v', 'v', 's', 's', 'e']),
        g = w === 'e' ? 'high' : w === 's' ? t.pick(['edge', 'high']) : 'edge';
      const a = 2 * t.ri(1, 6),
        x = t.ri(3, 15);
      if (g === 'edge') {
        const n = x * x - (w === 's' ? (a * a) / 4 : (a * a) / 2);
        if (x * x <= (a * a) / 2 + 2 || x > a * 2.2) return null;
        return (w === 's' ? whole(n) || (t.chance(0.3) && ok(n, 3)) : whole(n) || ok(n, 7)) ? vals('pyr', [a, x], ['edge', w]) : null;
      }
      const n = x * x + (w === 's' ? (a * a) / 4 : (a * a) / 2);
      if (x > a * 2 || x < a / 3) return null;
      return whole(n) || (w === 'e' && ok(n, 6)) ? vals('pyr', [a, x], ['high', w]) : null;
    }),
  cone: (t) =>
    again(() => {
      const g = t.pick(['rl', 'rl', 'dl', 'rh', 'lh']),
        w = t.pick(['x', 'v', 'v', 's']);
      const [r, h] = [t.ri(2, 9), t.ri(2, 12)];
      const n = r * r + h * h;
      const l = t.ri(3, 15);
      if (g === 'rh') return whole(n) || (w === 'x' && ok(n, 5)) ? vals('cone', [r, h], [g, w]) : null;
      if (g === 'lh') {
        const q = l * l - h * h;
        return q > 3 && l < 3 * h && (whole(q) || (w !== 's' && ok(q, 5) && split(q)[0] > 1)) ? vals('cone', [l, h], [g, w]) : null;
      }
      const q = l * l - r * r;
      return q > 3 && l <= 3.5 * r && (w === 's' ? l <= 12 : whole(q) || (split(q)[0] > 1 && ok(q, 5))) ? vals('cone', [g === 'dl' ? 2 * r : r, l], [g, w]) : null;
    }),
  tet: (t) => vals('tet', [t.pick([2, 3, 4, 6, 6, 8, 9, 10, 12])], [t.pick(['h', 'v', 'v', 's'])]),
  tpyr: (t) =>
    again(() => {
      const w = t.pick(['h', 'v']);
      const l = t.ri(3, 13);
      const deep = t.chance(0.4);
      const k = t.ri(1, 5);
      const q = l * l - (deep ? k * k : 3 * k * k);
      return q > 3 && l < (deep ? k * 3.2 : k * 5) && (whole(q) || ok(q, 3)) && (whole(q) || q % 1 === 0) ? vals('tpyr', [deep ? rt(k, 3) : 3 * k, l], [w]) : null;
    }),
  fan: (t) =>
    again(() => {
      const g = t.pick([90, 120, 120, 180, 180, 216, 240, 288]);
      const l = t.ri(3, 18),
        r = (l * g) / 360;
      return r % 1 === 0 && ok(l * l - r * r, 15) ? vals('fan', [l, g], [t.pick(['h', 'v', 'v'])]) : null;
    }),
  proj: (t) =>
    again(() => {
      const m = t.ri(2, 8),
        l = t.ri(4, 15);
      const q = l * l - m * m;
      return q > 3 && l < 3.2 * m && (whole(q) || (split(q)[0] > 1 && ok(q, 5) && t.chance(0.4))) ? vals('proj', [2 * m, l], [t.pick(['circ', 'quad'])]) : null;
    }),
  /* レベル3 */
  rope: (t) =>
    again(() => {
      const [d, w, h] = [t.ri(2, 8), t.ri(2, 9), t.ri(2, 9)];
      const r = t.pick(['bf', 'bf', 'bc', 'ef']);
      const n = r === 'bf' ? (w + d) ** 2 + h * h : r === 'ef' ? (h + d) ** 2 + w * w : (w + h) ** 2 + d * d;
      return whole(n) || (t.chance(0.35) && ok(n, 5) && split(n)[0] > 1) ? vals('rope', [d, w, h], [r]) : null;
    }),
  ropem: (t) =>
    again(() => {
      const v = [t.ri(2, 7), t.ri(2, 7), t.ri(2, 8)];
      const s = [...v].sort((a, b) => a - b);
      const n = (s[0] + s[1]) ** 2 + s[2] ** 2;
      return whole(n) || (t.chance(0.35) && ok(n, 5)) ? vals('ropem', v) : null;
    }),
  ropet: (t) =>
    again(() => {
      const k = t.pick([3, 4, 6]);
      const [a, h] = [t.ri(1, 6), t.ri(3, 12)];
      const n = (k * a) ** 2 + h * h;
      return whole(n) || (t.chance(0.3) && ok(n, 5)) ? vals('ropet', [a, h], [`t${k}`]) : null;
    }),
  ropec: (t) =>
    again(() => {
      if (t.chance(0.5)) {
        const [c, h] = [t.ri(4, 16), t.ri(3, 12)];
        const n = c * c + h * h;
        return whole(n) || (t.chance(0.3) && ok(n, 5)) ? vals('ropec', [c, h], ['c']) : null;
      }
      const [r, h] = [t.ri(1, 6), t.ri(2, 12)];
      const n = 4 * r * r + h * h;
      return whole(n) || (t.chance(0.4) && ok(n, 5)) ? vals('ropec', [r, `${h}π`], ['r']) : null;
    }),
  cone2: (t) => {
    const k = t.pick([3, 3, 4, 4, 4, 6]);
    const r = t.ri(1, k === 6 ? 3 : 4);
    return vals('cone2', [r, r * k], [t.chance(0.65) ? 'all' : 'mid']);
  },
  ropeh: (t) => vals('ropeh', [t.pick([2, 3, 4, 5, 6, 7, 8, 9, 10, 12])]),
  /* レベル4 */
  sec: (t) =>
    again(() => {
      const c = t.pick(['tri', 'tri', 'trap', 'rhom', 'rect']);
      const a = 2 * t.ri(1, 5),
        h = t.chance(0.6) && c !== 'rect' ? a : t.ri(2, 10);
      if (c === 'rect') return whole(a * a + h * h) || ok(a * a + h * h, 2) ? vals('sec', [a, h], [c]) : null;
      if (h === a) return vals('sec', [a, h], [c]);
      if (h % 2) return null;
      const n = c === 'tri' ? h * h + (a * a) / 2 : c === 'trap' ? h * h + (a * a) / 8 : 2 * a * a + h * h;
      return ok(n * 4, 7) && ok(a * a + h * h, 13) && n % 1 === 0 ? vals('sec', [a, h], [c]) : null;
    }),
  dst: (t) => {
    if (t.chance(0.4)) {
      const a = t.pick([2, 3, 4, 6, 8, 9, 12]);
      return vals('dst', [a, a]);
    }
    return vals('dst', t.pick([[4, 2], [2, 4], [6, 3], [4, 8], [8, 4], [6, 12], [8, 2], [12, 3], [12, 6], [4, 1]]));
  },
  perp: (t) => {
    /* [たて, よこ, 高さ]。底面の対角線・立体の対角線・答えが、どれも簡単な形になる組 */
    if (t.chance(0.35)) return vals('perp', [1, 1, 1].fill(t.pick([2, 3, 4, 6, 9, 12])));
    const [d, w, h] = t.pick<[number, number, number]>([[3, 4, 12], [3, 4, 5], [6, 8, 10], [1, 2, 2], [2, 1, 2], [2, 4, 4], [4, 4, 7], [2, 2, 1], [4, 4, 2], [8, 6, 24], [2, 2, 4], [6, 8, 5], [4, 3, 5], [5, 12, 13], [3, 3, 6], [2, 3, 6], [6, 6, 3]]);
    return vals('perp', [d, w, h]);
  },
  ball: (t) =>
    again(() => {
      const [r, d] = [t.ri(3, 15), t.ri(1, 12)];
      const n = r * r - d * d;
      if (n < 4 || d < r * 0.28) return null;
      const w = t.pick(['x', 's', 's']);
      return (w === 'x' ? whole(n) || ok(n, 5) : r <= 13) ? vals('ball', [r, d], [w]) : null;
    }),
  ballr: (t) =>
    again(() => {
      const [d, p] = [t.ri(1, 12), t.ri(2, 12)];
      const n = d * d + p * p;
      const w = t.pick(['x', 's', 'v']);
      return (w === 's' ? n < 170 : w === 'v' ? whole(n) && n <= 100 : whole(n) || ok(n, 6)) ? vals('ballr', [d, p], [w]) : null;
    }),
  cubeball: (t) => (t.chance(0.5) ? vals('cubeball', [t.ri(2, 12)], ['a']) : t.chance(0.5) ? vals('cubeball', [t.pick([3, 6, 9, 12])], ['r']) : vals('cubeball', [rt(t.ri(1, 6), 3)], ['r'])),
  insc: (t) => (t.chance(0.5) ? vals('insc', t.pick([[3, 4], [6, 8], [5, 12], [8, 6], [9, 12], [8, 15], [12, 5], [4, 3], [12, 9]]), ['in']) : vals('insc', t.pick([[3, 9], [4, 8], [2, 4], [6, 12], [4, 2], [6, 2], [8, 4], [3, 1], [6, 18], [4, 6], [5, 10]]), ['out'])),
  see: (t) => vals('see', [t.pick([20, 50, 100, 200, 333, 450, 634, 828, 1000, 1500, 2000, 3000, 3776])], [t.pick(['6400', '6378'])]),
  lad: (t) =>
    again(() => {
      if (t.chance(0.5)) return vals('lad', t.pick([[0.7, 2.5], [1.5, 2.5], [1.4, 5], [2, 5.2], [1.8, 3], [0.5, 1.3], [1.6, 3.4]]), ['l']);
      const [d, l] = [t.ri(1, 4), t.ri(3, 9)];
      const n = l * l - d * d;
      return d < l * 0.7 && ok(n, 6) ? vals('lad', [d, l], ['l']) : null;
    }),
  map: (t) => {
    /* [地図の cm、標高の差 m]（縮尺ごと）。どれも、きょりが √ の無い数か、簡単な √ になる */
    const [s, c, d] = t.pick<[string, number, number]>([['25000', 4.8, 500], ['25000', 1.2, 160], ['25000', 2.4, 250], ['25000', 1.6, 90], ['25000', 3.2, 180], ['25000', 3.2, 600], ['50000', 2.4, 500], ['50000', 3, 800], ['50000', 1.2, 250], ['10000', 6, 250], ['10000', 4, 300], ['10000', 2.4, 100], ['10000', 3, 160], ['10000', 4, 200], ['25000', 1.2, 300], ['10000', 6, 300]]);
    const lo = 10 * t.ri(5, 60);
    return vals('map', [c, lo, lo + d], [s]);
  },
  rpyr: (t) => {
    const [d, w, e] = t.pick<[number, number, number]>([[6, 8, 13], [4, 8, 6], [2, 4, 5], [6, 8, 10], [4, 8, 9], [8, 4, 12], [2, 6, 8], [10, 24, 17], [8, 6, 7], [12, 16, 15], [6, 2, 4], [6, 8, 6], [2, 4, 3]]);
    return vals('rpyr', [d, w, e], [t.pick(['h', 'v', 'v'])]);
  },
};
const LV: Gen[] = [
  mix([4, G.box], [3, G.cube], [3, G.side], [3, G.in]),
  mix([4, G.pyr], [5, G.cone], [2, G.tet], [2, G.tpyr], [2, G.fan], [2, G.proj]),
  mix([4, G.rope], [3, G.ropem], [3, G.ropet], [3, G.ropec], [3, G.cone2], [1, G.ropeh]),
  mix([4, G.sec], [2, G.dst], [2, G.perp], [2, G.ball], [2, G.ballr], [2, G.cubeball], [2, G.insc], [2, G.see], [1, G.lad], [2, G.map], [1, G.rpyr]),
];
export const make = (lv: number, t: Tools): Vals => LV[lv - 1](t);
