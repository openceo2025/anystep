/* 出題。どれも「人が打つ形」で返す。 */
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { fits, FR, WV } from './cal.ts';
import type { Geo } from './figs.ts';
import { HOWS } from './how.ts';
import { RING } from './ring.ts';
import { countOf, LIN, LIN_IDS, type LinGeo } from './shapes.ts';

const NS = [8, 10, 12, 15, 18, 20, 25, 30];
const fig = (t: Tools, gs: readonly Geo[], ns: readonly number[] = NS): Vals => vals('fig', [t.pick(ns)], [t.pick(gs)]);
/** 同じならびをくり返す列。1回分は 3〜6個（1÷7 の小数のように、長いものも） */
function loop(t: Tools, sum: boolean): Vals {
  const one = until(() => {
    const k = t.pick(sum ? [3, 4, 5] : [3, 4, 5, 6]);
    const a = Array.from({ length: k }, () => t.ri(0, 9));
    return new Set(a).size === k ? a : null;
  });
  return vals('loop', [one.join(','), t.pick([20, 25, 30, 34, 40, 47, 50, 62, 75, 100])], [sum ? 'sum' : 'at']);
}
/** 同じだけ増える（減る）列 */
function linear(t: Tools, o: { down?: boolean; find?: boolean; big?: boolean }): Vals {
  const a = t.ri(o.big ? 3 : 2, o.big ? 9 : 7) * (o.down ? -1 : 1);
  const x1 = o.down ? t.ri(20, 40) : until(() => ((v) => (v !== a ? v : null))(t.ri(o.big ? -8 : 1, 12)));
  const xs = [0, 1, 2, 3, ...(t.chance(0.5) ? [4] : [])].map((i) => x1 + a * i);
  if (!o.find) return vals('seq', [xs.join(','), t.pick(o.down ? [6, 8, 10, 15] : NS)], ['at']);
  const n = t.ri(12, 40);
  /* ときどき、列に出てこない数も聞く */
  const T = x1 + a * (n - 1) + (t.chance(0.2) ? t.ri(1, Math.abs(a) - 1) : 0);
  return vals('seq', [xs.join(','), T], ['find']);
}

function lv1(t: Tools): Vals {
  const r = t.rng();
  if (r < 0.7) return fig(t, ['sq', 'sq', 'hex', 'cross', 'pin', 'table'], [6, 8, 10, 12, 15, 20]);
  return linear(t, {});
}
function lv2(t: Tools): Vals {
  const r = t.rng();
  if (r < 0.34) return fig(t, ['tri', 'gosq', 'gotri', 'two', 'ell', 'peri']);
  if (r < 0.54) return vals('ring', [t.pick([6, 7, 8, 10, 12, 15, 20])], [t.pick(['tri', 'sq', 'sq', 'pen', 'hex']), 'side']);
  if (r < 0.78) return vals('how', [t.pick([4, 5])], [t.pick(Object.keys(HOWS))]);
  if (r < 0.88) return vals('tape', [...paper(t), t.pick([5, 6, 8, 10, 12, 20])], ['len']);
  if (r < 0.94) return loop(t, false);
  return linear(t, { down: true });
}
function paper(t: Tools): [number, number] {
  return [t.pick([10, 12, 15, 18, 20, 25, 30]), t.pick([1, 2, 3, 4])];
}
function lv3(t: Tools): Vals {
  const r = t.rng();
  if (r < 0.36) {
    const g: LinGeo = t.pick(LIN_IDS);
    const s = LIN[g];
    const n = t.ri(10, 40);
    return vals('rev', [countOf(g, n) + (t.chance(0.22) ? t.ri(1, s.a - 1) : 0)], [g]);
  }
  if (r < 0.48) return linear(t, { find: true, big: true });
  if (r < 0.54) return loop(t, true);
  if (r < 0.64) {
    const [L, s] = paper(t);
    const n = t.ri(6, 25);
    return vals('tape', [L, s, (L - s) * n + s], ['cm']);
  }
  if (r < 0.75) {
    const id = t.pick(Object.keys(RING));
    return vals('ring', [RING[id].k * (t.ri(8, 30) - 1)], [id, 'all']);
  }
  if (r < 0.87) return vals('yaku', [t.ri(1, 12)]);
  return until(() => {
    const p = t.ri(2, 9),
      q = t.ri(2, 5),
      s = t.chance(0.35) ? p * q : t.ri(2, 15),
      x = t.ri(3, 20);
    const c = p * q - s;
    return c >= -5 && c <= 30 ? vals('magic', [p, q, s, q * x + c]) : null;
  });
}
function lv4(t: Tools): Vals {
  const r = t.rng();
  if (r < 0.25)
    return until(() => {
      const id = t.pick(Object.keys(FR)),
        w = t.ri(0, 6),
        n = t.ri(2, 24);
      const c = id === 'sq4' ? 16 : 0;
      const T = FR[id].at.length * n + c;
      const st = fits(id, w, n);
      /* ときどき、計算はできても、かこめない問題も出す */
      if (st === 'range' || (st === 'edge' && !t.chance(0.12))) return null;
      return vals('cal', [T], [id, WV[w]]);
    });
  if (r < 0.37) {
    const k = t.ri(4, 8);
    return vals('tbl', [k, t.pick([10, 12, 15, 20, 25, 30]), t.ri(1, k)]);
  }
  if (r < 0.47) {
    const k = t.ri(4, 9);
    return vals('tblr', [k, t.ri(50, 200)]);
  }
  if (r < 0.6) return vals('pyr', [t.pick([7, 8, 9, 10, 12, 15, 20])], [t.pick(['r', 'l', 'cnt', 'mid'])]);
  if (r < 0.74) return fig(t, ['full', 'rect', 'stairs', 'tile'], [8, 9, 10, 12, 15, 20]);
  if (r < 0.87) {
    const g = t.pick(['full', 'rect', 'stairs', 'tile'] as const);
    const n = t.ri(6, 15);
    return vals('rev', [countOf(g, n) + (t.chance(0.18) ? 2 : 0)], [g]);
  }
  /* n²±c、n(n+1)/2、n²+n など */
  const f = t.ri(0, 4);
  const c = t.nz(-3, 6);
  const at = (n: number): number => (f <= 1 ? n * n + c : f === 2 ? (n * (n + 1)) / 2 : f === 3 ? n * n + n : 2 * n * n);
  const xs = [1, 2, 3, 4, 5].map(at);
  if (t.chance(0.3)) return vals('seq', [xs.join(','), at(t.ri(8, 14))], ['find']);
  return vals('seq', [xs.join(','), t.pick([8, 10, 12, 20])], ['at']);
}
export const make = (lv: number, t: Tools): Vals => [lv1, lv2, lv3, lv4][lv - 1](t);
