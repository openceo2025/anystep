/* 立体の体積と表面積：答えを、公式を使わない別の方法で確かめる。
 *
 *   まわしてできる立体 …… 断面の線を細かく切って、うすい円板（π×半径²×厚さ）と細い帯（円周×はば）を足し集める
 *   平らな面の立体     …… 頂点の座標から、面を1つずつ多角形として、体積と面の広さを出す
 *   逆に求める問題     …… 答えの長さで立体を作りなおして、問題の量にもどるかを見る
 *   途中の行           …… 書いてある式を別に計算して、行から行へ、値が変わっていないことを見る */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Rat } from '../../src/core/rational.ts';
import type { Line } from '../../src/kit/line.ts';
import type { KitSolution } from '../../src/kit/theme.ts';
import { vals } from '../../src/kit/vals.ts';
import { mText, mx, type M } from '../../src/math/m.ts';
import { theme, type P } from '../../src/steps/volume/theme.ts';
import { checkTheme, mathIn, N, problems, throwsUser, solveOf } from '../theme-kit.ts';

checkTheme(theme);

/** 答えを検算する、レベルごとの問題の数 */
const M = Math.max(N, 200);

/* ---- 式を、JavaScript の式にして計算する（エンジンの計算は使わない） ---- */

const OPS: Record<string, string> = { '×': '*', '÷': '/', '+': '+', '−': '-' };
/** 式 → JavaScript の式。計算できないことばや文字があれば null。x には、答えの数を入れる */
function code(m: M, x?: number): string | null {
  switch (m.k) {
    case 's':
      if (m.f === 'n') return m.v;
      if (m.v === 'π') return `(${Math.PI})`;
      if (m.v === 'x') return x === undefined ? null : `(${x})`;
      if (m.v === 'cm' || m.v === '°' || m.v.trim() === '') return '';
      return OPS[m.v] ?? null;
    case 'r': {
      const out: string[] = [];
      for (const a of m.a) {
        const c = code(a, x);
        if (c === null) return null;
        if (!c) continue;
        /* 100π のように、× を書かないかけ算は、1つのまとまり（1800π÷100π は 1800π÷(100π)） */
        if (out.length && /[\d)]$/.test(out[out.length - 1]) && /^[\d(]/.test(c)) out.push(`(${out.pop()}*${c})`);
        else out.push(c);
      }
      return out.join('');
    }
    case 'f': {
      const n = code(m.n, x),
        d = code(m.d, x);
      return n && d ? `((${n})/(${d}))` : null;
    }
    case '^': {
      const b = code(m.b, x),
        e = code(m.e, x);
      return b === null || !e ? null : b ? `((${b})**(${e}))` : '';
    }
    case '(': {
      const a = code(m.a, x);
      return a ? `(${a})` : null;
    }
    case 'x':
      /* 約分で消した数は、横に書いた新しい数で計算する */
      return code(m.memo ?? m.a, x);
    default:
      return null;
  }
}
/** 式の値。「π×」のような、文の中の書きかけの式は計算できないので null */
function value(m: M, x?: number): number | null {
  const c = code(m, x);
  if (!c || /^[*/+]|[-*/+]$/.test(c)) return null;
  try {
    return Number(new Function(`return ${c}`)());
  } catch {
    throw new Error(`計算できない式：${mText(m)}（${c}）`);
  }
}
/** 「=」で切り分ける（a=b=c → 3つ） */
function sides(m: M): M[] {
  if (m.k !== 'r' || !m.a.some((e) => e.k === 's' && e.v === '=')) return [m];
  const out: M[][] = [[]];
  for (const e of m.a) if (e.k === 's' && e.v === '=') out.push([]);
    else out[out.length - 1].push(e);
  return out.map((a): M => ({ k: 'r', a }));
}
const near = (a: number, b: number, tol: number = 1e-4): boolean => Math.abs(a - b) <= tol * Math.max(1, Math.abs(b));
const answersOf = (sol: KitSolution): number[] => mathIn(sol.answer).map((s) => value(mx(s)) ?? NaN);

/* ---- 立体をほんとうに組み立てて、体積と表面積をはかる ---- */

type V2 = [number, number];
type V3 = [number, number, number];
interface Size {
  v: number;
  s: number;
}
/** 平らな面の集まり（どの面も、外から見て左まわり）。へこんだ形の面でもよい */
function faces(fs: V3[][]): Size {
  let v = 0,
    s = 0;
  for (const f of fs) {
    const a: V3 = [0, 0, 0];
    f.forEach((p, i) => {
      const q = f[(i + 1) % f.length];
      a[0] += (p[1] * q[2] - p[2] * q[1]) / 2;
      a[1] += (p[2] * q[0] - p[0] * q[2]) / 2;
      a[2] += (p[0] * q[1] - p[1] * q[0]) / 2;
    });
    v += (a[0] * f[0][0] + a[1] * f[0][1] + a[2] * f[0][2]) / 3;
    s += Math.hypot(...a);
  }
  return { v: Math.abs(v), s };
}
const floor = (b: V2[]): V3[] => b.map(([x, y]): V3 => [x, y, 0]).reverse();
function prism(b: V2[], h: number): Size {
  return faces([
    floor(b),
    b.map(([x, y]): V3 => [x, y, h]),
    ...b.map((p, i): V3[] => {
      const q = b[(i + 1) % b.length];
      return [[p[0], p[1], 0], [q[0], q[1], 0], [q[0], q[1], h], [p[0], p[1], h]];
    }),
  ]);
}
function pyramid(b: V2[], top: V3): Size {
  return faces([
    floor(b),
    ...b.map((p, i): V3[] => {
      const q = b[(i + 1) % b.length];
      return [[p[0], p[1], 0], [q[0], q[1], 0], top];
    }),
  ]);
}
/** 断面の線 [半径, 高さ] を、軸のまわりに1回転させた立体。線は下から上へ */
function spin(line: V2[]): Size {
  let v = 0,
    s = 0;
  for (let i = 0; i + 1 < line.length; i++) {
    const [r0, z0] = line[i],
      [r1, z1] = line[i + 1];
    /* 弧は、もう十分に短い線分の列になっている */
    const K = Math.hypot(r1 - r0, z1 - z0) < Math.max(r0, r1) / 100 ? 1 : 200;
    for (let k = 0; k < K; k++) {
      const r = r0 + ((r1 - r0) * (k + 0.5)) / K;
      v += (Math.PI * r * r * (z1 - z0)) / K;
      s += (2 * Math.PI * r * Math.hypot(r1 - r0, z1 - z0)) / K;
    }
  }
  return { v, s };
}
/** 軸の上の点を中心とする円の、右がわの弧（角 a0 → a1 度） */
const bow = (z: number, r: number, a0: number, a1: number): V2[] =>
  Array.from({ length: 1201 }, (_, i) => {
    const t = ((a0 + ((a1 - a0) * i) / 1200) * Math.PI) / 180;
    return [r * Math.cos(t), z + r * Math.sin(t)];
  });
const can = (r: number, h: number): Size => spin([[0, 0], [r, 0], [r, h], [0, h]]);
const horn = (r: number, h: number): Size => spin([[0, 0], [r, 0], [0, h]]);
const ball = (r: number): Size => spin(bow(0, r, -90, 90));
const rectOf = (a: number, b: number): V2[] => [[0, 0], [a, 0], [a, b], [0, b]];

const n = (x: Rat | null | undefined): number => (x ? x.n / x.d : NaN);
const amt = (q: { c: Rat; pi: boolean }): number => n(q.c) * (q.pi ? Math.PI : 1);
/** 高さ。書いていないときは、母線（ななめの長さ）と底面の長さから、ものさしで測るつもりで出す */
const up = (h: Rat | null | undefined, l: Rat | null | undefined, r: number): number => (h ? n(h) : Math.sqrt(n(l) ** 2 - r * r));

/** 問題 P を組み立ててはかった大きさと、画面の答え（got）の組。どの組も等しくなるはず */
function pairs(p: P, got: number[]): [number, number][] {
  const g = got[0];
  const pick = (z: Size, w: string, base: number = 0): [number, number][] => [[w === 'v' ? z.v : w === 's' ? z.s : z.s - base, g]];
  switch (p.k) {
    case 'box':
      return pick(prism(rectOf(n(p.a), n(p.b)), n(p.h)), p.w, 2 * n(p.a) * n(p.b));
    case 'tri': {
      const a = n(p.a),
        h = n(p.h);
      let x = a / 3;
      if (p.p && p.q) {
        const d = Math.sqrt(Math.max(0, n(p.p) ** 2 - h * h));
        x = Math.abs(Math.hypot(a - d, h) - n(p.q)) < Math.abs(Math.hypot(a + d, h) - n(p.q)) ? d : -d;
      }
      return pick(prism([[0, 0], [a, 0], [x, h]], n(p.H)), p.w);
    }
    case 'trap': {
      const [a, c, h] = [n(p.a), n(p.c), n(p.h)];
      let x = 0;
      if (p.p && p.q) {
        const d = Math.sqrt(Math.max(0, n(p.p) ** 2 - h * h));
        x = Math.abs(Math.hypot(a - c - d, h) - n(p.q)) < Math.abs(Math.hypot(a - c + d, h) - n(p.q)) ? d : -d;
      }
      return pick(prism([[0, 0], [a, 0], [x + c, h], [x, h]], n(p.H)), p.w);
    }
    case 'quad': {
      const a = n(p.a),
        h = n(p.h);
      return pick(prism(p.s === 'rhom' ? [[a / 2, 0], [a, h / 2], [a / 2, h], [0, h / 2]] : [[0, 0], [a, 0], [a + 1, h], [1, h]], n(p.H)), 'v');
    }
    case 'ell': {
      const [W, T, a, h] = [n(p.W), n(p.T), n(p.a), n(p.h)];
      return pick(prism([[0, 0], [W, 0], [W, T - h], [W - a, T - h], [W - a, T], [0, T]], n(p.H)), p.w);
    }
    case 'stair': {
      const dx = n(p.W) / p.n,
        dy = n(p.T) / p.n;
      const b: V2[] = [[0, 0]];
      for (let i = 0; i < p.n; i++) b.push([n(p.W) - i * dx, i * dy], [n(p.W) - i * dx, (i + 1) * dy]);
      b.push([0, n(p.T)]);
      return pick(prism(b, n(p.H)), p.w);
    }
    case 'cyl':
      return pick(p.w === 'l' ? spin([[n(p.r), 0], [n(p.r), n(p.h)]]) : can(n(p.r), n(p.h)), p.w === 'l' ? 's' : p.w);
    case 'pie': {
      /* おうぎ形を、とても細かい多角形にして、柱を組み立てる */
      const [r, t] = [n(p.r), (n(p.g) * Math.PI) / 180],
        K = 1500;
      return pick(prism([[0, 0], ...Array.from({ length: K + 1 }, (_, i): V2 => [r * Math.cos((t * i) / K), r * Math.sin((t * i) / K)])], n(p.h)), p.w);
    }
    case 'area': {
      /* π がついていれば、半径が √S の円 */
      if (p.S.pi) return pick((p.s === 'pri' ? can : horn)(Math.sqrt(n(p.S.c)), n(p.h)), 'v');
      /* 面積が S の正五角形を底面にして作る */
      const R = Math.sqrt(n(p.S.c) / (2.5 * Math.sin((72 * Math.PI) / 180)));
      const b = Array.from({ length: 5 }, (_, i): V2 => [R * Math.cos((72 * i * Math.PI) / 180), R * Math.sin((72 * i * Math.PI) / 180)]);
      return pick(p.s === 'pri' ? prism(b, n(p.h)) : pyramid(b, [0, 0, n(p.h)]), 'v');
    }
    case 'pyr': {
      const a = n(p.a);
      return pick(pyramid(rectOf(a, a), [a / 2, a / 2, p.w === 'v' ? n(p.h) : up(null, p.l, a / 2)]), p.w, a * a);
    }
    case 'tpyr': {
      const a = n(p.a);
      if (p.w === 'v') return pick(pyramid([[0, 0], [a, 0], [a / 3, n(p.h)]], [a / 3, 1, n(p.H)]), 'v');
      /* 底面は正三角形。頂点は、その真ん中の真上 */
      const k = (a * Math.sqrt(3)) / 2;
      return pick(pyramid([[0, 0], [a, 0], [a / 2, k]], [a / 2, k / 3, up(null, p.l, k / 3)]), p.w, (a * k) / 2);
    }
    case 'cone': {
      const r = n(p.r);
      return pick(p.w === 'v' ? horn(r, n(p.h)) : horn(r, up(null, p.l, r)), p.w, Math.PI * r * r);
    }
    case 'fan': {
      const r = n(p.r),
        l = n(p.l);
      /* 弧（底面の円周）は、半径 l の円周の g/360 */
      if (p.w === 'ang') return [[(2 * Math.PI * l * g) / 360, 2 * Math.PI * r]];
      return pick(horn(r, up(null, p.l, r)), p.w, Math.PI * r * r);
    }
    case 'fan2': {
      const l = n(p.l),
        r = (2 * Math.PI * l * (n(p.g) / 360)) / (2 * Math.PI);
      if (p.w === 'r') return [[r, g]];
      return pick(horn(r, up(null, p.l, r)), p.w, Math.PI * r * r);
    }
    case 'ball':
      return pick(p.half ? spin([[0, 0], ...bow(0, n(p.r), 0, 90)]) : ball(n(p.r)), p.w);
    case 'fit': {
      const r = n(p.r),
        B = ball(r),
        C = can(r, 2 * r);
      if (p.w === 'v') return [[B.v / C.v, g]];
      if (p.w === 'gap') return [[C.v - B.v, g]];
      return [[B.s, g], [spin([[r, 0], [r, 2 * r]]).s, g]];
    }
    case 'ratio': {
      const V = (s: string, r: number, h: number): number => (s === 'cyl' ? can(r, h) : horn(r, h)).v;
      return [[V(p.s2, n(p.r2), n(p.h2)) / V(p.s1, n(p.r1), n(p.h1)), g]];
    }
    case 'proj': {
      const [w, h, d] = [n(p.w), n(p.h), n(p.d)];
      if (p.t === 'circ') return pick(p.f === 'rect' ? can(w / 2, h) : horn(w / 2, h), 'v');
      const b: V2[] = p.t === 'quad' ? rectOf(w, d) : [[0, 0], [w, 0], [w / 2, d]];
      return pick(p.f === 'rect' ? prism(b, h) : pyramid(b, [w / 2, d / 2, h]), 'v');
    }
    case 'rev': {
      const [a, b, c, d, e] = p.x,
        r = n(a);
      const Z: Record<typeof p.s, () => V2[]> = {
        rect: () => [[0, 0], [r, 0], [r, n(b)], [0, n(b)]],
        rtri: () => [[0, 0], [r, 0], [0, up(p.w === 'v' ? b : (c ? null : b), c, r)]],
        semi: () => bow(0, r, -90, 90),
        quar: () => [[0, 0], ...bow(0, r, 0, 90)],
        trap: () => [[0, 0], [r, 0], [r, n(b)], [0, c ? n(c) : n(b) + up(null, d, r)]],
        trapb: () => [[0, 0], [r, 0], [r, n(b)], [0, c ? n(c) : n(b) - up(null, d, r)]],
        ell: () => [[0, 0], [r, 0], [r, n(b)], [n(c), n(b)], [n(c), n(b) + n(d)], [0, n(b) + n(d)]],
        rectri: () => [[0, 0], [r, 0], [r, n(b)], [n(c), n(b)], [0, n(b) + up(d, e, n(c))]],
        dtri: () => [[0, -up(c, e, r)], [r, 0], [0, up(b, d, r)]],
        ring: () => [[r, 0], [r + n(b), 0], [r + n(b), n(c)], [r, n(c)], [r, 0]],
        qrect: () => [[0, 0], [r, 0], [r, n(b)], ...bow(n(b), r, 0, 90)],
        qtri: () => [...bow(0, r, -90, 0), [0, up(b, c, r)]],
      };
      return pick(spin(Z[p.s]()), p.w);
    }
    case 'house': {
      /* 5つの頂点の家の形を、面ごとに組み立てる（下の面・長方形4つ・三角形4つ） */
      const [a, h] = [n(p.a), n(p.h)];
      const q = rectOf(a, a),
        tip: V3 = [a / 2, a / 2, h + (p.w === 'v' ? n(p.t) : up(null, p.l, a / 2))];
      return pick(
        faces([
          floor(q),
          ...q.flatMap((u, i): V3[][] => {
            const x = q[(i + 1) % 4];
            return [
              [[u[0], u[1], 0], [x[0], x[1], 0], [x[0], x[1], h], [u[0], u[1], h]],
              [[u[0], u[1], h], [x[0], x[1], h], tip],
            ];
          }),
        ]),
        p.w,
      );
    }
    case 'comb': {
      const [a, b, c, d, e] = p.x,
        r = n(a);
      const Z: Record<typeof p.s, () => V2[]> = {
        tower: () => [[0, 0], [r, 0], [r, n(b)], [0, n(b) + up(c, d, r)]],
        bore: () => [[0, 0], [r, 0], [r, n(b)], [0, n(b) - up(c, d, r)]],
        pipe: () => [[n(b), 0], [r, 0], [r, n(c)], [n(b), n(c)], [n(b), 0]],
        drop: () => [...bow(0, r, -90, 0), [0, up(b, c, r)]],
        dome: () => [[0, 0], [r, 0], [r, n(b)], ...bow(n(b), r, 0, 90)],
        twin: () => [[0, -up(c, e, r)], [r, 0], [0, up(b, d, r)]],
        scoop: () => [[0, 0], [r, 0], [r, n(b)], ...bow(n(b), r, 0, -90)],
      };
      return pick(spin(Z[p.s]()), p.w);
    }
    case 'frus':
      return pick(spin([[0, 0], [n(p.R), 0], [n(p.r), n(p.H) - n(p.h)], [0, n(p.H) - n(p.h)]]), p.w);
    case 'cut': {
      const t = pyramid([[0, 0], [n(p.x), 0], [0, n(p.y)]], [0, 0, n(p.z)]).v;
      return [[p.w === 'cut' ? t : prism(rectOf(n(p.a), n(p.b)), n(p.h)).v - t, g]];
    }
    case 'fold': {
      /* 紙の上の A・E・F と、折って集まった点 P。P からの長さが、紙の辺の長さと合うことも見る */
      const a = n(p.a),
        [A, E, F]: V2[] = [[0, 0], [a, a / 2], [a / 2, a]],
        T: V3 = [(2 * a) / 3, (2 * a) / 3, a / 3];
      const dist = (q: V2): number => Math.hypot(T[0] - q[0], T[1] - q[1], T[2]);
      const z = pyramid([A, E, F], T);
      return [[dist(A), a], [dist(E), a / 2], [dist(F), a / 2], [p.w === 'v' ? z.v : p.w === 's' ? z.s : T[2], g]];
    }
    case 'slant': {
      /* 底の円を細い帯に分けて、そこでの高さをかけて足す */
      const [r, lo, hi] = [n(p.r), n(p.a), n(p.b)],
        K = 4000;
      let v = 0;
      for (let i = 0; i < K; i++) {
        const x = -r + (2 * r * (i + 0.5)) / K;
        v += 2 * Math.sqrt(r * r - x * x) * (lo + ((hi - lo) * (x + r)) / (2 * r)) * ((2 * r) / K);
      }
      return [[v, g]];
    }
    case 'wedge': {
      const [a, b, H, x, y] = [n(p.a), n(p.b), n(p.H), n(p.p), n(p.q)];
      const A: V3 = [a, 0, 0],
        B: V3 = [0, 0, 0],
        C: V3 = [0, b, 0],
        X: V3 = [0, 0, x],
        Y: V3 = [0, b, y];
      const cut = faces([[B, X, Y, C], [A, X, B], [A, Y, X], [A, C, Y], [A, B, C]]).v;
      return [[p.w === 'cut' ? cut : prism([[0, 0], [a, 0], [0, b]], H).v - cut, g]];
    }
    case 'octa': {
      const m = n(p.a) / 2;
      const X: V3 = [m, 0, 0],
        x: V3 = [-m, 0, 0],
        Y: V3 = [0, m, 0],
        y: V3 = [0, -m, 0],
        Z: V3 = [0, 0, m],
        z: V3 = [0, 0, -m];
      return [[faces([[X, Y, Z], [Y, x, Z], [x, y, Z], [y, X, Z], [Y, X, z], [x, Y, z], [y, x, z], [X, y, z]]).v, g]];
    }
    case 'back': {
      const r = n(p.r),
        cyl = p.s === 'cyl';
      const z = cyl ? can(r, g) : horn(r, p.g === 'v' ? g : Math.sqrt(g * g - r * r));
      return [[p.g === 'v' ? z.v : p.g === 's' ? z.s : z.s - (cyl ? 2 : 1) * Math.PI * r * r, amt(p.G)]];
    }
    case 'backr': {
      const h = n(p.h),
        G = amt(p.G);
      if (p.s === 'cyl') return [[can(g, h).v, G]];
      if (p.s === 'cone') return [[horn(g, h).v, G]];
      if (p.s === 'ball') return [[ball(g).v, G]];
      if (p.s === 'balls') return [[ball(g).s, G]];
      if (p.s === 'cyll') return [[spin([[g, 0], [g, h]]).s, G]];
      return [[horn(g, Math.sqrt(h * h - g * g)).s - Math.PI * g * g, G]];
    }
    case 'backp': {
      const a = p.g === 'S' ? Math.sqrt(n(p.a)) : n(p.a);
      return [[p.s === 'pri' ? prism(rectOf(a, a), g).v : pyramid(rectOf(a, a), [0, 0, g]).v, n(p.V)]];
    }
    case 'water':
      return [[p.s === 'box' ? prism(rectOf(n(p.a), n(p.b)), g).v : can(n(p.a), g).v, amt(p.V)]];
    case 'tilt': {
      const [a, b, h] = [n(p.a), n(p.b), n(p.h)];
      const V =
        p.s === 'tetra' ? pyramid([[0, 0], [a, 0], [a, b]], [a, 0, h]).v : prism(p.s === 'wedge' ? [[0, 0], [a, 0], [a, h]] : [[0, 0], [a, 0], [a, h], [0, n(p.x)]], b).v;
      return [[V, p.w === 'v' ? g : prism(rectOf(a, b), g).v]];
    }
    case 'pour': {
      const r = n(p.r),
        V = p.f === 'cone' ? horn(r, n(p.h)).v : p.f === 'cyl' ? can(r, n(p.h)).v : ball(r).v / 2;
      return [[p.t === 'cyl' ? can(n(p.R), g).v : prism(rectOf(n(p.R), n(p.R)), g).v, V]];
    }
    case 'sink':
      return [[can(n(p.R), g).v, p.n * ball(n(p.r)).v]];
    case 'fill':
      return [[can(n(p.R), g).v, amt(p.V) + ball(n(p.r)).v]];
    case 'roll': {
      const r = n(p.r);
      /* 回転の数だけ、底面の円周が進む。その合計が、大きい円の円周 */
      if (p.w === 'l') return [[2 * Math.PI * g, n(p.l) * 2 * Math.PI * r]];
      const big = p.s === 'cup' ? n(p.l) / (1 - n(p.r2) / r) : n(p.l);
      return [[g * 2 * Math.PI * r, 2 * Math.PI * big]];
    }
    case 'join': {
      /* 2つのおうぎ形の弧を合わせると、半径が母線の円の円周になる */
      const L = n(p.r1) + n(p.r2);
      return p.w === 'l' ? [[2 * Math.PI * g, 2 * Math.PI * n(p.r1) + 2 * Math.PI * n(p.r2)]] : [[(2 * Math.PI * L * g) / 360, 2 * Math.PI * n(p.r1)]];
    }
  }
}
function* everything(num: number = N, seed: string = 'test'): Generator<{ p: P; sol: KitSolution; code: string }> {
  for (const lv of [1, 2, 3, 4]) yield* problems(theme, lv, num, seed);
  for (const k of theme.kinds)
    for (const [i, v] of k.ex.entries()) {
      const p = theme.read(v);
      yield { p, sol: theme.solve(p), code: `${k.k} の例${i + 1}` };
    }
}

test('volume：答えが、立体を組み立ててはかった大きさと合う', () => {
  const seen = new Set<string>();
  for (const { p, sol, code: c } of everything(M)) {
    const got = answersOf(sol);
    assert.ok(got.length > 0 && got.every((v) => Number.isFinite(v) && v > 0), `?q=${c}：答えが読めない ${sol.answer}`);
    /* 正三角形の高さは「約 5.2 cm」のように書くので、そこだけ少しゆるくする */
    const tol = p.k === 'tpyr' && p.w !== 'v' ? 0.006 : 1e-4;
    for (const [a, b] of pairs(p, got)) assert.ok(near(a, b, tol), `?q=${c}：${a} と ${b} が合わない（答え ${sol.answer}）`);
    seen.add(p.k);
  }
  /* 問題の型を、ぜんぶ通ったか */
  assert.equal(seen.size, 37, [...seen].join(' '));
});

test('volume：問題文が求めているものと、答えの単位が合う', () => {
  const UNIT: [RegExp, RegExp][] = [
    [/何倍かを求めよう/, /倍$/],
    [/何回転するかを求めよう/, /回転$/],
    [/体積を求めよう/, /'cm'\^3\$$/],
    [/(表面積|側面積)を求めよう/, /'cm'\^2\$$/],
    [/中心角を求めよう/, /°\$$/],
    [/(半径|高さ|深さ|母線の長さ|母線)を求めよう/, /'cm'\$$/],
    [/何 cm 上がるかを求めよう/, /'cm'\$ 上がる$/],
    [/側面積を求めて、くらべよう/, /等しい.*'cm'\^2\$）$/],
  ];
  for (const { p, sol, code: c } of everything()) {
    const text = theme.ask!(p).text ?? '',
      hit = UNIT.filter(([q]) => q.test(text));
    assert.equal(hit.length, 1, `?q=${c}：何を求める問題か、分からない「${text}」`);
    assert.match(sol.answer, hit[0][1], `?q=${c}：「${text}」の答えが ${sol.answer}`);
    /* タイトルにも、同じものが書いてあること */
    const word = /(体積|表面積|側面積|中心角|深さ|半径|高さ|母線)(の長さ)?を求め/.exec(text)?.[1];
    if (word && !/水面|まで/.test(text)) assert.ok(theme.text(p).includes(word), `?q=${c}：タイトル「${theme.text(p)}」に「${word}」がない`);
  }
});

test('volume：途中のどの行も、書いてある計算が合っている', () => {
  let rows = 0;
  const same = (ms: readonly M[], where: string, x?: number): void => {
    const vs = ms.map((m) => value(m, x));
    for (let i = 1; i < vs.length; i++) {
      const [a, b] = [vs[i - 1], vs[i]];
      if (a === null || b === null) continue;
      rows++;
      assert.ok(near(a, b, 1e-6), `${where}：${ms.map((m) => mText(m)).join(' = ')}（${a} と ${b}）`);
    }
  };
  for (const { sol, code: c } of everything(Math.round(N * 0.7), 'rows')) {
    const lines: Line[] = sol.S.flatMap((s) => s.lines);
    /* x = 5cm のように、x の数が決まる行 */
    let x: number | undefined;
    for (const l of lines) if (l.kind === 'eq' && mText(l.L).trim() === 'x') x = value(l.R) ?? x;
    let last: { name: string; m: M } | null = null;
    for (const l of lines) {
      if (l.kind !== 'eq') continue;
      const R = sides(l.R);
      same([l.L, ...R], `?q=${c}`, x);
      /* 「底面積 = 式」が続くあいだは、右がわの値が変わらない */
      const name = mText(l.L);
      if (last && last.name === name) same([last.m, R[0]], `?q=${c}`, x);
      last = { name, m: R[R.length - 1] };
    }
    /* 文の中の「9×8=72」も、ぜんぶ計算してみる */
    const texts = [sol.check ?? '', ...sol.S.flatMap((s) => [s.desc ?? '', s.why?.rule ?? '', s.why?.warn ?? '', ...(s.why?.blocks ?? []).flatMap((b) => ('text' in b ? [b.text] : [b.note ?? '']))])];
    for (const t of texts) for (const m of mathIn(t)) same(sides(mx(m)), `?q=${c}「${t}」`, x);
    for (const s of sol.S)
      for (const b of s.why?.blocks ?? []) if ('lines' in b) for (const l of [b.lines].flat(2)) if (l.kind === 'eq') same([l.L, ...sides(l.R)], `?q=${c} なぜ？`, x);
  }
  assert.ok(rows > 2500, `調べた式が少ない（${rows}）`);
});

const ans = (k: string, f: (string | number)[], o: string[] = []): string => theme.solve(theme.read(vals(k, f.map(String), o))).answer.replace(/\$/g, '');

test('volume：分数の中に、分数を書かない。1つの問題の中で、同じ「なぜ？」を2回出さない', () => {
  /** 分子や分母の中に、もう1つ分数が入っているか（中1には読みにくいので、÷ で書くか、先に分母をはらう） */
  const nested = (m: M, inside: boolean = false): boolean => {
    if (Array.isArray(m)) return m.some((x) => nested(x as M, inside));
    if (!m || typeof m !== 'object') return false;
    const frac = (m as { k?: string }).k === 'f';
    if (frac && inside) return true;
    return Object.values(m as object).some((x) => typeof x === 'object' && nested(x as M, inside || frac));
  };
  for (const { sol, code: c } of everything(N, 'nest')) {
    const lines = sol.S.flatMap((st) => [...st.lines, ...(st.why?.blocks ?? []).flatMap((b) => ('lines' in b ? b.lines : []))]);
    for (const l of lines) {
      if (l.kind === 'text') continue;
      assert.ok(!nested(l.R), `?q=${c}：分数の中に分数がある「${mText(l.R)}」`);
    }
    const titles = sol.S.flatMap((st) => (st.why ? [st.why.title] : []));
    assert.equal(new Set(titles).size, titles.length, `?q=${c}：同じ「なぜ？」が2回ある（${titles.join('／')}）`);
  }
});

test('volume：教科書や入試でよく出る数で、答えが合う', () => {
  for (const [k, f, o, want] of [
    /* 柱 */
    ['cyl', [3, 5], ['r', 'v'], "45π'cm'^3"],
    ['cyl', [6, 10], ['d', 's'], "78π'cm'^2"],
    ['box', [3, 4, 5], ['s'], "94'cm'^2"],
    ['tri', [3, 4, 4, 5, 6], ['s', 'up'], "84'cm'^2"],
    ['stair', [2, 8, 6, 5], ['v'], "180'cm'^3"],
    /* 台形は、上底のほうが長くても同じ */
    ['trap', [10, 4, 4, 5, 5, 8], ['v'], "224'cm'^3"],
    ['trap', [4, 10, 4, 5, 5, 8], ['s'], "248'cm'^2"],
    ['trap', [10, 4, 4, 5, 5, 8], ['s'], "248'cm'^2"],
    /* おうぎ形の柱・半円の柱：表面積は、π のつく数とつかない数がまざる */
    ['pie', [6, 60, 10], ['v'], "60π'cm'^3"],
    ['pie', [6, 60, 10], ['s'], "(32π+120)'cm'^2"],
    ['pie', [4, 180, 9], ['s'], "(52π+72)'cm'^2"],
    ['pie', [4, 90, 5], ['s'], "(18π+40)'cm'^2"],
    /* 底面積に π がつく、円柱と円錐 */
    ['area', ['9π', 7], ['pri'], "63π'cm'^3"],
    ['area', ['9π', 7], ['cone'], "21π'cm'^3"],
    /* 円柱から半球をくりぬく：円柱 45π − 半球 18π、表面積は 48π−9π＋18π */
    ['comb', [3, 5, '', '', ''], ['scoop', 'v'], "27π'cm'^3"],
    ['comb', [3, 5, '', '', ''], ['scoop', 's'], "57π'cm'^2"],
    /* 錐：高さ 4、母線 5 の取りちがえに注意 */
    ['cone', [3, 4, 5], ['r', 'v'], "12π'cm'^3"],
    ['cone', [3, 4, 5], ['r', 's'], "24π'cm'^2"],
    ['pyr', [6, 4, 5], ['v'], "48'cm'^3"],
    ['pyr', [6, 4, 5], ['s'], "96'cm'^2"],
    /* 中心角を使っても使わなくても、同じ側面積になる */
    ['fan', [3, 9], ['l'], "27π'cm'^2"],
    ['cone', [3, '', 9], ['r', 'l'], "27π'cm'^2"],
    ['fan', [3, 9], ['ang'], '120°'],
    /* 球と、球がちょうど入る円柱 */
    ['ball', [3], ['r', 'full', 'v'], "36π'cm'^3"],
    ['ball', [3], ['r', 'half', 's'], "27π'cm'^2"],
    ['fit', [3], ['v'], '[2/3] 倍'],
    ['fit', [3], ['gap'], "18π'cm'^3"],
    /* 切る・折る */
    ['cut', [6, 6, 6, 6, 6, 6], ['cut'], "36'cm'^3"],
    ['cut', [6, 6, 6, 6, 6, 6], ['rest'], "180'cm'^3"],
    ['octa', [6], [], "36'cm'^3"],
    /* 正四角柱の上に正四角錐 */
    ['house', [6, 5, 4, ''], ['v'], "228'cm'^3"],
    ['house', [6, 5, 4, 5], ['s'], "216'cm'^2"],
    ['house', [10, 8, '', 13], ['s'], "680'cm'^2"],
    ['fold', [6], ['v'], "9'cm'^3"],
    ['fold', [6], ['h'], "2'cm'"],
    ['fold', [12], ['v'], "72'cm'^3"],
    /* 水：球をしずめる、球を入れてから水を入れる */
    ['sink', [6, 3, 1], [], "1'cm' 上がる"],
    ['sink', [6, 3, 4], [], "4'cm' 上がる"],
    ['fill', [6, 3, '252π'], [], "8'cm'"],
    /* 転がす・合わせる */
    ['roll', [12, 3, ''], ['cone'], '4 回転'],
    ['roll2', [3, 4], [], "12'cm'"],
    ['join', [3, 6], ['a'], '120°'],
  ] as const)
    assert.equal(ans(k, [...f], [...o]), want, `${k} ${f.join()} ${o.join()}`);
});

test('volume：小数で打つと、答えも小数で書く。大きさは変わらない', () => {
  assert.equal(ans('cyl', ['2.5', 8], ['r', 'v']), "50π'cm'^3");
  assert.equal(ans('box', ['1.5', '2.5', 4], ['v']), "15'cm'^3");
  assert.equal(ans('box', ['1.5', '2.5', '3.5'], ['v']), "13.125'cm'^3");
  assert.equal(ans('cyl', ['0.5', '1.2'], ['r', 'v']), "0.3π'cm'^3");
});

test('volume：作れない立体や、足りない数は、画面に出せる文で断る', () => {
  /* 打っていない・0・大きすぎる・細かすぎる */
  throwsUser(theme, 'box', ['', '4', '3'], ['v'], '横');
  throwsUser(theme, 'box', ['0', '4', '3'], ['v']);
  throwsUser(theme, 'cyl', ['3', '1000000'], ['r', 'v']);
  throwsUser(theme, 'cyl', ['1.234', '5'], ['r', 'v'], '小数第2位');
  /* 母線は、高さや半径より長い */
  throwsUser(theme, 'cone', ['3', '', '2'], ['r', 's'], '母線');
  throwsUser(theme, 'cone', ['3', '4', '9'], ['r', 'v'], '3・4・5');
  /* 体積に母線だけ、表面積に高さだけでは、中1では求められない */
  throwsUser(theme, 'cone', ['3', '', '5'], ['r', 'v'], '高さ');
  throwsUser(theme, 'cone', ['3', '4', ''], ['r', 's'], '母線');
  throwsUser(theme, 'pyr', ['6', '4', ''], ['s'], '側面');
  throwsUser(theme, 'tri', ['6', '4', '', '', '5'], ['s', 'up'], '辺');
  throwsUser(theme, 'tri', ['6', '4', '20', '5', '5'], ['s', 'up'], '底面の三角形ができません');
  /* 欠けた所が大きすぎる・段の数・穴の大きさ */
  throwsUser(theme, 'ell', ['5', '5', '6', '2', '4'], ['v'], '欠けた所');
  throwsUser(theme, 'stair', ['9', '6', '5', '4'], ['v']);
  throwsUser(theme, 'comb', ['3', '5', '6', '', ''], ['pipe', 'v'], '長くしてください');
  throwsUser(theme, 'frus', ['6', '8', '', '3', '5', ''], ['v'], '同じ割合');
  /* 展開図の中心角は、360度より小さい */
  throwsUser(theme, 'fan2', ['9', '360'], ['r'], '360');
  /* 切る点は、辺の上に */
  throwsUser(theme, 'cut', ['6', '6', '6', '7', '3', '3'], ['cut'], '辺の上');
  throwsUser(theme, 'slant', ['3', '5', '5'], [], '同じ');
  /* π の打ちわすれ・打ちすぎ */
  throwsUser(theme, 'back', ['3', '45'], ['v', 'cyl'], 'π');
  throwsUser(theme, 'backp', ['12', '60π'], ['area', 'pri']);
  throwsUser(theme, 'backr', ['50π', '5'], ['ball'], 'きれいな数');
  /* 球が入らない・水が足りない */
  throwsUser(theme, 'sink', ['3', '4', '1'], [], '容器に入りません');
  throwsUser(theme, 'fill', ['6', '3', '9π'], [], '水をふやして');
  throwsUser(theme, 'tilt', ['10', '6', '8', '9'], ['trap', 'v'], '短くしてください');
  /* けた数が多くて、途中の式が画面に入らない */
  throwsUser(theme, 'cut', ['82.21', '82.21', '82.21', '82.21', '82.21', '82.21'], ['cut'], 'けた数');
  /* 細長い形でも、文字をずらして図に入れる（前は断っていた） */
  assert.match(solveOf(theme, 'tilt', ['1', '10', '3', ''], ['wedge', 'v']).answer, /15/);
  throwsUser(theme, 'area', ['3.14159π', '3'], ['pri'], '小数第2位');
  throwsUser(theme, 'pie', ['3', '360', '5'], ['v'], '360');
  throwsUser(theme, 'pie', ['4', '270', '6'], ['s'], '180');
  throwsUser(theme, 'comb', ['5', '4', '', '', ''], ['scoop', 'v'], '長くしてください');
  throwsUser(theme, 'proj', ['6', '5', '8'], ['rect', 'circ'], '同じ長さ');
  throwsUser(theme, 'rev2', ['68.51', '27.41', '41.11', '54.81', ''], ['ell', 's'], 'けた数');
});

test('volume：式を書く手では、図に答えの数をまだ出さない', () => {
  for (const [k, f, o] of [
    ['cyl', [3, 5], ['r', 's']],
    ['cyl', [4, 10], ['r', 'l']],
    ['cone', [3, 4, 5], ['r', 's']],
    ['fan', [3, 9], ['ang']],
    ['pie', [6, 60, 10], ['s']],
    ['join', [3, 6], ['a']],
  ] as const) {
    const S = theme.solve(theme.read(vals(k, f.map(String), [...o]))).S;
    let hits = 0;
    S.forEach((st, i) => {
      /* 「円周（弧）の式を書く」手と、次の「計算する」手 */
      if (!/(円周|弧)(の長さ)?の式を書く$/.test(st.label)) return;
      const next = S[i + 1].lines.at(-1)!;
      assert.ok(next.kind === 'eq');
      const want = mText(next.R).replace(/\s/g, '');
      const words = (st.fig?.els ?? []).flatMap((e) => ('v' in e && typeof e.v === 'string' ? [mText(mx(e.v)).replace(/\s/g, '')] : []));
      assert.ok(!words.includes(want), `${k}：「${st.label}」の図に、もう ${want} がある`);
      hits++;
    });
    assert.ok(hits > 0, `${k}：式を書く手が見つからない`);
  }
});
