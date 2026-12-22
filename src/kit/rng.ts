/* 出題に使う乱数の道具。乱数を外から渡せるので、同じ種から同じ問題を再現できる（テストで使う）。 */

export type Rng = () => number;
export interface Tools {
  rng: Rng;
  /** a 以上 b 以下の整数 */
  ri(a: number, b: number): number;
  /** a 以上 b 以下の、0 でない整数 */
  nz(a: number, b: number): number;
  /** どれか1つ */
  pick<T>(a: readonly T[]): T;
  /** 確率 p で true */
  chance(p: number): boolean;
  /** ならべかえる（元の配列は変えない） */
  shuffle<T>(a: readonly T[]): T[];
  /** ちがうものを n 個 */
  sample<T>(a: readonly T[], n: number): T[];
}

export function makeTools(rng: Rng = Math.random): Tools {
  const ri = (a: number, b: number): number => a + Math.floor(rng() * (b - a + 1));
  const shuffle = <T>(a: readonly T[]): T[] => {
    const b = a.slice();
    for (let i = b.length - 1; i > 0; i--) {
      const j = ri(0, i);
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  };
  return {
    rng,
    ri,
    nz(a, b) {
      let v: number;
      do {
        v = ri(a, b);
      } while (v === 0);
      return v;
    },
    pick: (a) => a[Math.floor(rng() * a.length)],
    chance: (p) => rng() < p,
    shuffle,
    sample: (a, n) => shuffle(a).slice(0, n),
  };
}

/** 文字列から決まる乱数（選択肢のならび順など、開き直しても同じにしたいもの） */
export function seeded(s: string): Rng {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 条件に合うものができるまで作りなおす。何回やってもできなければ例外（出題の型がおかしい） */
export function until<T>(make: () => T | null | undefined | false, tries: number = 2000): T {
  for (let i = 0; i < tries; i++) {
    const v = make();
    if (v) return v;
  }
  throw new Error('条件に合う問題を作れませんでした');
}
