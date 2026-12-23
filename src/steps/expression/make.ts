/* 出題。どの問題も「人が打ったもの」と同じ形（Vals）で作る。画面には依存しない。
 *
 * 数は小さめにして、できるだけタイルの図が出るようにする（大きい数は、入力すれば解ける）。
 *   レベル1 同じ文字の項をまとめる・項と係数・一次式を選ぶ
 *   レベル2 ＋( )・−( ) をはずす・2つの式の和と差（よこ・たて）・□ にあてはまる式
 *   レベル3 数をかける・わる（1つの項、かっこ、分数でわる）・1つのかっこをはずして、まとめる
 *   レベル4 2( )−3( )・分数の式・かっこの中のかっこ・2A−3B・まちがえた計算をなおす */
import { gcd } from '../../core/rational.ts';
import { until, type Tools } from '../../kit/rng.ts';
import { vals, type Vals } from '../../kit/vals.ts';

/** 項を1つ書く。first なら、はじめの + を書かない */
const T = (c: number, l: string, first: boolean = false): string => {
  const a = Math.abs(c),
    s = c < 0 ? '-' : first ? '' : '+';
  return s + (l && a === 1 ? l : `${a}${l}`);
};
/** ax＋b（b が 0 なら ax） */
const lin = (a: number, b: number, l: string): string => T(a, l, true) + (b ? T(b, '') : '');
/** b＋ax の順（7−2x） */
const lin2 = (a: number, b: number, l: string): string => T(b, '', true) + T(a, l);
const letter = (t: Tools): string => t.pick(['x', 'x', 'x', 'x', 'a', 'a', 'y', 'b']);
const calcOf = (s: string): Vals => vals('calc', [s]);
/** 左から順に起こりやすさを書いて、1つえらぶ */
function weigh<R>(t: Tools, list: readonly (readonly [number, () => R])[]): R {
  const all = list.reduce((a, [w]) => a + w, 0);
  let r = t.rng() * all;
  for (const [w, f] of list) {
    r -= w;
    if (r < 0) return f();
  }
  return list[list.length - 1][1]();
}

/* ---- レベル1 ---- */

function two1(t: Tools, l: string): Vals | null {
  const a = t.nz(-9, 9),
    b = t.nz(-9, 9);
  if (a + b === 0 || (a < 0 && b < 0 && t.chance(0.5)) || Math.abs(a + b) > 12) return null;
  if (Math.abs(a) + Math.abs(b) < 4) return null;
  return calcOf(T(a, l, true) + T(b, l));
}
function one1(t: Tools, l: string): Vals {
  /* 係数の 1 が見えない形：5x−x、x−7x */
  const n = t.ri(3, 9);
  return calcOf(t.pick([`${n}${l}-${l}`, `${l}-${n}${l}`, `${n}${l}+${l}`, `-${n}${l}+${l}`]));
}
function three1(t: Tools, l: string): Vals | null {
  const c = [t.nz(-8, 8), t.nz(-8, 8), t.nz(-8, 8)],
    s = c[0] + c[1] + c[2];
  if (!s || Math.abs(s) > 9 || c.every((v) => v > 0) || c.filter((v) => Math.abs(v) === 1).length > 1) return null;
  if (c[0] + c[1] === 0) return null;
  return calcOf(c.map((v, i) => T(v, l, i === 0)).join(''));
}
function mix1(t: Tools, l: string): Vals | null {
  const a = t.nz(-7, 8),
    c = t.nz(-7, 7),
    b = t.nz(-9, 9),
    d = t.nz(-9, 9);
  if (!(a + c) || !(b + d) || Math.abs(a + c) > 9) return null;
  if (a > 0 && b > 0 && c > 0 && d > 0) return null;
  /* 3x−5＋2x＋4、4−x＋3x−9、6x＋2−4x */
  return calcOf(t.pick([T(a, l, true) + T(b, '') + T(c, l) + T(d, ''), T(a, l, true) + T(b, '') + T(c, l) + T(d, ''), T(b, '', true) + T(a, l) + T(c, l) + T(d, ''), T(a, l, true) + T(b, '') + T(c, l), T(a, l, true) + T(b, '') + T(d, '') + T(c, l)]));
}
function dec1(t: Tools, l: string): Vals | null {
  const d = (n: number): string => String(n / 10);
  const a = t.ri(2, 19),
    b = t.ri(2, 15);
  if (a % 10 === 0 || b % 10 === 0 || a === b) return null;
  return calcOf(t.chance(0.5) ? `${d(a)}${l}+${d(b)}${l}` : `${d(a)}${l}-${d(b)}${l}`);
}
function frac1(t: Tools, l: string): Vals | null {
  const [p, q] = t.pick([
    [2, 3],
    [2, 4],
    [3, 6],
    [3, 4],
    [2, 5],
    [2, 6],
  ] as const);
  const a = t.ri(1, p),
    b = t.ri(1, q - 1);
  if (gcd(a, p) > 1 || gcd(b, q) > 1 || a * q === b * p) return null;
  return calcOf(`[${a}/${p}]${l}${t.pick(['+', '-'])}[${b}/${q}]${l}`);
}
function terms1(t: Tools): Vals {
  const l = t.pick(['x', 'x', 'a', 'y']),
    n = t.nz(-9, 9),
    c = t.pick([-7, -5, -4, -3, -2, 2, 3, 4, 5, 6, 8]);
  const m = t.pick([2, 3, 4, 5]);
  return vals('terms', [
    weigh(t, [
      [3, () => lin(c, n, l)],
      [3, () => lin(t.pick([1, -1]), n, l)],
      [2, () => `${t.pick(['', '-'])}[${l}/${m}]${T(n, '')}`],
      [2, () => (l === 'a' ? `${T(c, 'a', true)}${T(t.pick([-1, 1, -3, 2]), 'b')}${T(n, '')}` : `${T(c, 'x', true)}${T(t.pick([-1, 1, -3, 2]), 'y')}${T(n, '')}`)],
      [1.4, () => `${l}^2${T(c, l)}${T(n, '')}`],
      [1, () => lin2(c, n, l)],
    ]),
  ]);
}
function pick1(t: Tools): Vals {
  const l = t.pick(['x', 'x', 'a']);
  const n = (): number => t.ri(2, 9);
  const ok = t.sample([`${n()}${l}-${n()}`, `[${l}/${t.ri(2, 5)}]+${n()}`, `-${l}`, `${n()}-${n()}${l}`, `0.5${l}+${n()}`, `${n()}${l}`], 4);
  const no = t.sample([`${l}^2+${n()}`, `${n()}${l}^2`, `${n()}`, `[${n()}/${l}]`, `${l}^2-${n()}${l}`, `[${n()}/${l}]+${n()}`], 3);
  const k = t.pick([1, 2, 2, 2, 3]);
  return vals('pick', t.shuffle([...ok.slice(0, k), ...no.slice(0, 4 - k)]));
}

/* ---- レベル2 ---- */

/** 2つの一次式。どちらも項が2つ */
function pair(t: Tools, l: string, o: { sub: boolean; zero?: number }): [string, string] | null {
  const a = t.nz(-6, 7),
    b = t.nz(-9, 9),
    c = t.nz(-6, 7),
    d = t.nz(-9, 9);
  const x = o.sub ? a - c : a + c,
    n = o.sub ? b - d : b + d;
  if (!x && !n) return null;
  if ((!x || !n) && !t.chance(o.zero ?? 0.12)) return null;
  if (Math.abs(x) > 9 || (a < 0 && c < 0)) return null;
  return [lin(a, b, l), lin(c, d, l)];
}
function plus2(t: Tools, l: string): Vals | null {
  const p = pair(t, l, { sub: false });
  return p && calcOf(t.chance(0.7) ? `(${p[0]})+(${p[1]})` : `${p[0]}+(${p[1]})`);
}
function minus2(t: Tools, l: string): Vals | null {
  const p = pair(t, l, { sub: true });
  return p && calcOf(t.chance(0.72) ? `(${p[0]})-(${p[1]})` : `${p[0]}-(${p[1]})`);
}
function lead2(t: Tools, l: string): Vals | null {
  /* x−(3x−2)、7−(2x−3)、−(2x−5)＋(x＋1) */
  const a = t.ri(2, 8),
    c = t.nz(-6, 6),
    d = t.nz(-9, 9);
  if (Math.abs(c) < 2 && t.chance(0.6)) return null;
  return weigh<Vals | null>(t, [
    [3, () => (a === c ? null : calcOf(`${T(t.pick([1, a]), l, true)}-(${lin(c, d, l)})`))],
    [2, () => (a === d ? null : calcOf(`${a}-(${lin(c, d, l)})`))],
    [2, () => {
      const e = t.nz(-6, 6),
        f = t.nz(-9, 9);
      return e === c || f === d ? null : calcOf(`-(${lin(c, d, l)})+(${lin(e, f, l)})`);
    }],
    [1.6, () => calcOf(`${a}${l}-(-${t.ri(2, 8)}${l})`)],
  ]);
}
function two2(t: Tools, l: string): Vals | null {
  const op = t.pick(['add', 'sub', 'sub', 'rsub']),
    way = t.pick(['row', 'col']);
  const p = pair(t, l, { sub: op !== 'add', zero: 0.06 });
  return p && vals('two', p, [op, way]);
}
function back2(t: Tools, l: string): Vals | null {
  const op = t.pick(['add', 'sub']);
  const p = pair(t, l, { sub: op === 'add', zero: 0 });
  /* □＋P＝R。答え R−P が、きれいな式になるように */
  return p && vals('back', [p[1], p[0]], [op]);
}

/* ---- レベル3 ---- */

const paren = (n: number): string => (n < 0 ? `(-${-n})` : String(n));
function mul3(t: Tools, l: string): Vals | null {
  const a = t.nz(-6, 7),
    k = t.nz(-6, 6);
  if (Math.abs(k) < 2 || Math.abs(a) < 2 || (a > 0 && k > 0 && t.chance(0.6)) || Math.abs(a * k) > 36) return null;
  return calcOf(t.pick([`${T(a, l, true)}×${paren(k)}`, `${T(a, l, true)}×${paren(k)}`, `${k}×${a < 0 ? `(${T(a, l, true)})` : T(a, l, true)}`, `${l}×${paren(k)}`]));
}
function div3(t: Tools, l: string): Vals | null {
  const q = t.nz(-6, 6),
    k = t.nz(-6, 6);
  if (Math.abs(k) < 2 || (q > 0 && k > 0 && t.chance(0.6)) || Math.abs(q * k) > 30) return null;
  if (t.chance(0.2)) {
    /* わり切れない：6x÷4、−9x÷6 */
    const n = t.pick([4, 6, 9, 10, 14, 15]),
      d = t.pick([4, 6, 9, 10]);
    return n % d === 0 || gcd(n, d) === 1 ? null : calcOf(`${t.pick(['', '-'])}${n}${l}÷${t.chance(0.5) ? d : `(-${d})`}`);
  }
  return calcOf(`${T(q * k, l, true)}÷${paren(k)}`);
}
function inv3(t: Tools, l: string): Vals | null {
  const n = t.ri(2, 5),
    d = t.ri(2, 5),
    m = t.pick([1, 2, 3, 4]);
  if (gcd(n, d) > 1 || n * m > 12) return null;
  const s = t.chance(0.3) ? '-' : '';
  return calcOf(`${n * m}${l}÷${s ? `(-[${n}/${d}])` : `[${n}/${d}]`}`);
}
/** かっこの中の一次式。x の係数も数も、小さめ */
const inside = (t: Tools, l: string, a = 5, b = 7): [number, number, string] => {
  const c = t.pick([1, 1, 2, 2, 3, 3, 4, a, -1, -2, -3]),
    d = t.nz(-b, b);
  return [c, d, lin(c, d, l)];
};
function dist3(t: Tools, l: string): Vals | null {
  const k = t.pick([2, 3, 4, 5, 6, -2, -3, -4, -5]),
    [a, b, s] = inside(t, l);
  if (Math.abs(a * k) > 24 || Math.abs(b * k) > 36) return null;
  return calcOf(t.chance(0.78) ? `${k}(${s})` : `(${s})×${paren(k)}`);
}
function share3(t: Tools, l: string): Vals | null {
  const k = t.pick([2, 3, 4, 5, 6, -2, -3, -4]),
    [a, b] = inside(t, l);
  if (Math.abs(a * k) > 20 || Math.abs(b * k) > 30) return null;
  return calcOf(`(${lin(a * k, b * k, l)})÷${paren(k)}`);
}
function shareInv3(t: Tools, l: string): Vals | null {
  const n = t.ri(2, 4),
    d = t.ri(2, 5);
  if (gcd(n, d) > 1) return null;
  const a = t.pick([1, 2, 3]),
    b = t.nz(-4, 4);
  return calcOf(`(${lin(a * n, b * n, l)})÷[${n}/${d}]`);
}
function fdist3(t: Tools, l: string): Vals | null {
  const d = t.ri(2, 5),
    n = t.ri(1, 4);
  if (gcd(n, d) > 1) return null;
  const a = t.pick([1, 2, 3]),
    b = t.nz(-4, 4);
  return calcOf(`${t.pick(['', '', '-'])}[${n}/${d}](${lin(a * d, b * d, l)})`);
}
function whole3(t: Tools, l: string): Vals | null {
  const d = t.pick([2, 3, 4, 5]),
    m = t.pick([2, 2, 3]);
  const [a, b, s] = inside(t, l, 3, 5);
  if (gcd(gcd(a, b), d) > 1) return null;
  return calcOf(t.chance(0.5) ? `[${s}/${d}]×${d * m}` : `${d * m}×[${s}/${d}]`);
}
/** 1つのかっこをはずしてから、まとめる：5x−2(x−3)、3(x＋2)−4x、4(x−2)＋7。レベル4 の 2( )−3( ) への橋わたし */
function step3(t: Tools, l: string): Vals | null {
  const k = t.pick([2, 2, 3, 3, 4, 5]),
    [a, b, s] = inside(t, l, 3, 6),
    c = t.nz(-7, 9),
    d = t.nz(-9, 9),
    sg = t.chance(0.6) ? -1 : 1;
  if (a < 0 && t.chance(0.7)) return null;
  if (Math.abs(k * a) > 12 || Math.abs(k * b) > 24) return null;
  return weigh<Vals | null>(t, [
    [3, () => (c + sg * k * a === 0 || Math.abs(c + sg * k * a) > 12 ? null : calcOf(`${T(c, l, true)}${sg < 0 ? '-' : '+'}${k}(${s})`))],
    [2, () => (c + k * a === 0 || Math.abs(c + k * a) > 12 ? null : calcOf(`${k}(${s})${T(c, l)}`))],
    [2, () => (k * b + d === 0 ? null : calcOf(`${k}(${s})${T(d, '')}`))],
    [2, () => (d + sg * k * b === 0 ? null : calcOf(`${T(d, '', true)}${sg < 0 ? '-' : '+'}${k}(${s})`))],
  ]);
}

/* ---- レベル4 ---- */

function ab4(t: Tools, l: string): Vals | null {
  const p = t.pick([2, 2, 3, 3, 4, 5]),
    q = t.pick([1, 2, 2, 3, 3, 4]);
  const [a, b, s] = inside(t, l, 4, 6),
    [c, d, u] = inside(t, l, 4, 6),
    sg = t.chance(0.68) ? -1 : 1;
  const x = p * a + sg * q * c,
    n = p * b + sg * q * d;
  if (!x || (!n && t.chance(0.7)) || Math.abs(x) > 15 || Math.abs(n) > 30) return null;
  if (Math.abs(p * a) + Math.abs(q * c) > 22 || a < 0) return null;
  const lead = t.chance(0.14) ? '-' : '';
  return calcOf(`${lead}${p}(${s})${sg < 0 ? '-' : '+'}${q === 1 ? '' : q}(${u})`);
}
function coef4(t: Tools, l: string): Vals | null {
  const [p, q] = [t.ri(2, 5), t.ri(2, 5)],
    [m, n] = [t.ri(1, 4), t.ri(1, 4)];
  if (gcd(m, p) > 1 || gcd(n, q) > 1) return null;
  const [a, c] = [t.pick([1, 2, 3]), t.pick([1, 2, 3])],
    [b, d] = [t.nz(-3, 3), t.nz(-3, 3)],
    sg = t.chance(0.55) ? -1 : 1;
  if (m * a + sg * n * c === 0) return null;
  return calcOf(`[${m}/${p}](${lin(a * p, b * p, l)})${sg < 0 ? '-' : '+'}[${n}/${q}](${lin(c * q, d * q, l)})`);
}
const DENS = [
  [2, 3],
  [3, 2],
  [3, 4],
  [4, 3],
  [2, 4],
  [4, 2],
  [3, 6],
  [6, 3],
  [4, 6],
  [6, 4],
  [2, 5],
  [5, 2],
  [3, 5],
  [2, 6],
] as const;
function fsum4(t: Tools, l: string): Vals | null {
  const [m, n] = t.pick(DENS);
  const a = t.pick([1, 1, 2, 3, 4, 5]),
    c = t.pick([1, 1, 2, 3, 4]),
    b = t.nz(-5, 5),
    d = t.nz(-5, 5),
    sg = t.chance(0.65) ? -1 : 1;
  if (gcd(gcd(a, b), m) > 1 || gcd(gcd(c, d), n) > 1) return null;
  if (a * n + sg * c * m === 0) return null;
  return calcOf(`[${lin(a, b, l)}/${m}]${sg < 0 ? '-' : '+'}[${lin(c, d, l)}/${n}]`);
}
function whole4(t: Tools, l: string): Vals | null {
  /* x−[x−3/2]：分数の無い項がまざる */
  const m = t.ri(2, 4),
    a = t.ri(1, 3),
    c = t.pick([1, 1, 2, 3]),
    d = t.nz(-5, 5),
    sg = t.chance(0.7) ? '-' : '+';
  if (gcd(gcd(c, d), m) > 1) return null;
  return calcOf(`${T(a, l, true)}${sg}[${lin(c, d, l)}/${m}]`);
}
function cut4(t: Tools, l: string): Vals | null {
  const d = t.pick([2, 3, 4, 5]),
    m = t.pick([2, 3]);
  const [a, b, s] = inside(t, l, 3, 5),
    [c, e, u] = inside(t, l, 3, 6),
    q = t.pick([1, 2, 3]);
  if (gcd(gcd(a, b), d) > 1 || a < 0 || m * a - q * c === 0) return null;
  void e;
  return calcOf(`${d * m}×[${s}/${d}]-${q === 1 ? '' : q}(${u})`);
}
function nest4(t: Tools, l: string): Vals | null {
  const a = t.ri(3, 8),
    b = t.ri(2, 6),
    k = t.pick([1, 2, 3]),
    [c, d, s] = inside(t, l, 2, 5);
  if (c < 0 || a - (b - k * c) === 0 || b === k * c) return null;
  void d;
  return calcOf(`${a}${l}-(${b}${l}-${k === 1 ? '' : k}(${s}))`);
}
function names4(t: Tools, l: string): Vals | null {
  const p = t.pick([1, 2, 2, 3, 4]),
    q = t.pick([1, 2, 3, 3, 4]);
  if (p === 1 && q === 1) return null;
  const [a, b, s] = inside(t, l, 3, 5),
    [c, d, u] = inside(t, l, 3, 5),
    op = t.pick(['add', 'sub', 'sub']);
  const g = op === 'sub' ? -1 : 1;
  if (!(p * a + g * q * c) || Math.abs(p * b + g * q * d) > 30 || a < 0) return null;
  return vals('ab', [s, u, p, q], [op]);
}
function miss4(t: Tools, l: string): Vals | null {
  const op = t.pick(['add', 'sub']);
  /* ある式 Q は、係数の小さい一次式。まちがえた答え R を、そこから作る */
  const a = t.nz(-4, 6),
    b = t.nz(-6, 6),
    c = t.nz(-3, 5),
    d = t.nz(-6, 6),
    g = op === 'add' ? 1 : -1;
  const r = [a - g * c, b - g * d],
    ok = [a + g * c, b + g * d];
  if (!r[0] || !r[1] || !ok[0]) return null;
  return vals('miss', [lin(c, d, l), lin(r[0], r[1], l)], [op]);
}

export function make(lv: number, t: Tools): Vals {
  return until(() => {
    const l = letter(t);
    switch (lv) {
      case 1:
        return weigh<Vals | null>(t, [
          [20, () => two1(t, l)],
          [9, () => one1(t, l)],
          [9, () => three1(t, l)],
          [32, () => mix1(t, l)],
          [4, () => dec1(t, l)],
          [4, () => frac1(t, l)],
          [13, () => terms1(t)],
          [9, () => pick1(t)],
        ]);
      case 2:
        return weigh<Vals | null>(t, [
          [18, () => plus2(t, l)],
          [30, () => minus2(t, l)],
          [14, () => lead2(t, l)],
          [26, () => two2(t, l)],
          [12, () => back2(t, l)],
        ]);
      case 3:
        return weigh<Vals | null>(t, [
          [14, () => mul3(t, l)],
          [14, () => div3(t, l)],
          [6, () => inv3(t, l)],
          [32, () => dist3(t, l)],
          [16, () => share3(t, l)],
          [5, () => shareInv3(t, l)],
          [6, () => fdist3(t, l)],
          [7, () => whole3(t, l)],
          [30, () => step3(t, l)],
        ]);
      default:
        return weigh<Vals | null>(t, [
          [32, () => ab4(t, l)],
          [9, () => coef4(t, l)],
          [20, () => fsum4(t, l)],
          [6, () => whole4(t, l)],
          [6, () => cut4(t, l)],
          [6, () => nest4(t, l)],
          [11, () => names4(t, l)],
          [10, () => miss4(t, l)],
        ]);
    }
  });
}
