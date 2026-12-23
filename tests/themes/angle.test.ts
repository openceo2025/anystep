/* 平行線と角：答えを、解き方とは別の方法で確かめる。
 *   1. 問題文のとおりに点の座標を作り、三角関数で角を測って、答えとくらべる（エンジンの計算も、図の部品も使わない）
 *   2. 画面の図：角の印が、かいてある線の間にあるか。書いてある数字と、図の角の大きさが同じか
 *   3. 途中の式・説明の文・証明の1行ずつ：等号でつながれた数が、本当に等しいか
 *   4. 問いの選択肢：まちがいの選択肢が、その問題の数で、たまたま正しくなっていないか */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEditor, edFill } from '../../src/core/editor.ts';
import { Q } from '../../src/core/rational.ts';
import type { AngEl, Scene, TxtEl } from '../../src/figure/scene.ts';
import { decodeVals, encodeVals } from '../../src/kit/codec.ts';
import { lineText } from '../../src/kit/line.ts';
import type { KitSolution } from '../../src/kit/theme.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { plain } from '../../src/math/m.ts';
import { quizExt } from '../../src/steps/angle/hands.ts';
import { theme } from '../../src/steps/angle/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/* ---------------- 座標の道具（このテストだけのもの） ---------------- */

type Pt = [number, number];
const RAD = Math.PI / 180;
/** o から、向き d（度）へ r */
const go = (o: Pt, d: number, r: number = 1): Pt => [o[0] + r * Math.cos(d * RAD), o[1] + r * Math.sin(d * RAD)];
const dir = (o: Pt, p: Pt): number => Math.atan2(p[1] - o[1], p[0] - o[0]) / RAD;
/** ∠aob（0〜180） */
const deg = (a: Pt, o: Pt, b: Pt): number => {
  const [x1, y1, x2, y2] = [a[0] - o[0], a[1] - o[1], b[0] - o[0], b[1] - o[1]];
  return Math.abs(Math.atan2(x1 * y2 - x2 * y1, x1 * x2 + y1 * y2)) / RAD;
};
/** 2つの直線（通る点と向き）の交点 */
const cut = (p: Pt, d: number, q: Pt, e: number): Pt => {
  const [a, b, c, f] = [Math.cos(d * RAD), Math.sin(d * RAD), Math.cos(e * RAD), Math.sin(e * RAD)];
  const t = ((q[0] - p[0]) * f - (q[1] - p[1]) * c) / (a * f - b * c);
  return [p[0] + t * a, p[1] + t * b];
};
/** 直線 pq で折り返した点 */
const flip = (x: Pt, p: Pt, q: Pt): Pt => {
  const k = 2 * dir(p, q) - dir(p, x);
  return go(p, k, Math.hypot(x[0] - p[0], x[1] - p[1]));
};
/** 角 A・B の三角形 [A, B, C]。BC は x 軸の上 */
const triangle = (A: number, B: number): [Pt, Pt, Pt] => {
  const b: Pt = [0, 0],
    c: Pt = [1, 0];
  return [cut(b, B, c, A + B), b, c];
};
/** 向き d の直線と、向き e の直線が平行か */
const parallel = (d: number, e: number): boolean => Math.abs(Math.sin((d - e) * RAD)) < 1e-9;

/** 記法の式を、JavaScript の数にする（x は、その値を渡す） */
function js(s: string, x: number = NaN): number {
  const t = s
    .replace(/−/g, '-')
    .replace(/\[([^[\]/]+)\/([^[\]/]+)\]/g, '(($1)/($2))')
    .replace(/(\d|\))\s*(?=[x(])/g, '$1*')
    .replace(/x/g, `(${x})`)
    .replace(/×/g, '*')
    .replace(/÷/g, '/');
  return Number(new Function(`return ${t}`)());
}
const nums = (v: Vals): number[] => v.f.map((f) => js(nodesStr(f)));
/** 答えの「∠x=65°」「x=40」の数 */
const xOf = (s: KitSolution): number => js(mathIn(s.answer)[0].split('=')[1].replace('°', ''));

/* ---------------- 1. 問題文のとおりの図で測る ---------------- */

const LET = 'abcdefgh';
/** 平行な2直線（上 y=1、下 y=0）に、向き th の直線が交わる図の、角 a〜h。上の交点で左上から反時計まわりに a b c d、下で e f g h */
function eight(i: number, th: number): number {
  const o: Pt = i < 4 ? cut([0, 1], 0, [0, 0], th) : [0, 0];
  const rays = [th, 180, 180 + th, 360, 360 + th];
  return deg(go(o, rays[i % 4]), o, go(o, rays[(i % 4) + 1]));
}
/** 右下へ・左下へ・右下へ…と折れる線。はじめの角と、折れ目の角の大きさから、向きを順に決める */
function zigzag(a: number, folds: number[]): Pt[] {
  const ps: Pt[] = [[0, 0]];
  let d = -a;
  ps.push(go(ps[0], d));
  folds.forEach((f, i) => {
    /* 来た方向をふり返って、折れ目の角のぶんだけ回した向きへ進む（1つめは左がわ、2つめは右がわの角） */
    d = d + 180 + (i % 2 ? -f : f);
    ps.push(go(ps[ps.length - 1], d));
  });
  return ps;
}
/** へこんだ形。∠A を t : 1−t に分ける線の上に D をとる */
function dart(a: number, b: number, c: number, t: number): { A: Pt; B: Pt; C: Pt; D: Pt } {
  const A: Pt = [0, 0],
    D: Pt = [0, -1];
  const [l, r] = [a * t, a * (1 - t)];
  /* B を、線 AB の上で「∠ABD＝b」になる所に置く（D から見た向きを、B の角から決める） */
  return { A, D, B: cut(A, -90 - l, D, 90 + (180 - l - b)), C: cut(A, -90 + r, D, 90 - (180 - r - c)) };
}
/** 二等分線の交点 I を作って、∠BIC を測る */
function bisect(k: string, A: number, share: number): number {
  const B = (180 - A) * share,
    [a, b, c] = triangle(A, B);
  const mid = (o: Pt, p: number, q: number): number => o && (p + q) / 2;
  const b1 = dir(b, a),
    c1 = dir(c, a);
  const db = k === 'out' ? mid(b, b1 - 180, 0) : mid(b, 0, b1),
    dc = k === 'in' ? mid(c, c1, 180) : k === 'mix' ? mid(c, 0, c1) : mid(c, 180, c1 + 180);
  return deg(b, cut(b, db, c, dc), c);
}

/** 問題 → 座標で測った答え。数か、答えの文にふくまれるはずの文字 */
function measure(v: Vals): number | string[] {
  const n = nums(v),
    [a, b, c] = n,
    [o1, o2] = v.o;
  switch (v.k) {
    case 'cross2': {
      const O: Pt = [0, 0],
        at = (p: number, q: number): number => Number(deg(go(O, p), O, go(O, q)).toFixed(6));
      if (o1 === 'opp') return at(180, 180 + a);
      if (o1 === 'adj') return at(a, 180);
      return [`∠a=${at(a, 180)}°`, `∠b=${at(180, 180 + a)}°`, `∠c=${at(180 + a, 360)}°`];
    }
    case 'cross3': {
      const O: Pt = [0, 0];
      return o1 === 'f3' ? deg(go(O, b), O, go(O, a)) : deg(go(O, a + b), O, go(O, 180));
    }
    case 'pos': {
      const i = LET.indexOf(o1);
      /* 場所：上か下か、その交点の右か左か、直線の上がわか下がわか */
      const spot = (k: number): [number, number, number] => [k < 4 ? 1 : 0, k % 4 < 2 ? 0 : 1, k % 4 === 0 || k % 4 === 3 ? 1 : 0];
      const [t, r, u] = spot(i);
      const j = [...LET].findIndex((_, k) => {
        const [T, R, U] = spot(k);
        if (o2 === 'cor') return T !== t && R === r && U === u;
        if (o2 === 'opp') return T === t && R !== r && U !== u;
        return T !== t && R !== r && U !== T;
      });
      const equal = o2 === 'opp' || v.o[2] === 'par';
      return [`∠${LET[j]}`, equal ? '等しい' : '等しくない'];
    }
    case 'para': {
      const i = LET.indexOf(o1),
        j = LET.indexOf(o2);
      return eight(j, i % 2 ? a : 180 - a);
    }
    case 'judge': {
      /* 直線 ℓ の向きを 0 として、①から n の向きを、②から m の向きを決める */
      const th = o1 === 'cor' || o1 === 'alt' ? a : 180 - a;
      return [parallel(th - b, 0) ? 'といえる' : '平行とはいえない'];
    }
    case 'cond': {
      /* n の向きを 0 とした、それぞれの直線の向き。右上・左下の角はそのまま、右下・左上の角は、となりの角 */
      const d = n.map((x, i) => (i < 2 ? x : 180 - x));
      const out: string[] = [];
      for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (parallel(d[i], d[j])) out.push(`${LET[i]}//${LET[j]}`);
      return out.length ? out : ['組はない'];
    }
    case 'tri': {
      const [A, B, C] = triangle(a, b);
      return o1 === 'in' ? deg(A, C, B) : deg(A, C, go(C, 0));
    }
    case 'ext': {
      if (o1 === 'f1') {
        const C: Pt = [0, 0],
          A = go(C, a),
          B = cut(A, dir(A, C) - b, C, 0);
        return deg(A, B, C);
      }
      const B: Pt = [0, 0],
        C: Pt = [1, 0];
      return deg(B, cut(B, 180 - a, C, b), C);
    }
    case 'kind': {
      const [A, B, C] = triangle(a, b),
        top = Math.max(deg(B, A, C), deg(A, B, C), deg(A, C, B));
      return [Math.abs(top - 90) < 1e-7 ? '直角三角形' : top > 90 ? '鈍角三角形' : '鋭角三角形'];
    }
    case 'two': {
      const A: Pt = [0, 0],
        B: Pt = [1, 0],
        O = cut(A, -a, B, 180 + b);
      const C = go(O, dir(B, O), 1),
        D = cut(C, dir(C, O) - c, A, -a);
      return deg(O, D, C);
    }
    case 'ruler': {
      /* 三角定規の角から、辺の向きを決める */
      const O: Pt = [0, 0];
      if (o1 === 'f2') return deg(go(O, 180 - 45), O, go(O, 60));
      /* あ：直角の頂点をそろえて重ねる（底辺の角 45° と 30°）。う：底辺をそろえる（45° と 60°） */
      return o1 === 'f1' ? deg(go(O, 180 - 45), O, go(O, 180 - 45 - 105)) : deg(go(O, 45), O, go(O, 60));
    }
    case 'cut': {
      if (o1 === 'f1') {
        const A: Pt = [0, 1];
        return deg(cut(A, 180 + a, [0, 0], 0), A, cut(A, -b, [0, 0], 0));
      }
      if (o1 === 'f2') {
        const A: Pt = [0, 1],
          B: Pt = [0, 0];
        return deg(A, cut(A, -a, B, b), B);
      }
      const B: Pt = [0, 0],
        C: Pt = [1, 0];
      return deg(B, cut(B, a, C, b), C);
    }
    case 'bend1': {
      if (o1 === 'f2') {
        const [, P, B] = zigzag(a, [b]);
        return deg(P, B, go(B, 0));
      }
      /* う：上の角だけ、え：上も下も、外がわ（左がわ）の角 */
      const s = o1 === 'f3' || o1 === 'f4' ? 180 - a : a,
        A: Pt = [0, 1],
        P = cut(A, -s, [0, 0.4], 0);
      return deg(A, P, cut(P, 180 + (o1 === 'f4' ? 180 - b : b), [0, 0], 0));
    }
    case 'bend2': {
      if (o1 === 'end') {
        const ps = zigzag(a, [b, c]);
        return deg(ps[2], ps[3], go(ps[3], 180));
      }
      const [, P, Q] = zigzag(a, [b]);
      return deg(P, Q, go(Q, -c));
    }
    case 'bend3': {
      const ps = zigzag(a, n.slice(1));
      return deg(ps[3], ps[4], go(ps[4], 0));
    }
    case 'reg': {
      const k = { tri: 3, sq: 4, pen: 5 }[o1]!,
        turn = 360 / k;
      /* A から時計まわりに、辺を1つずつ進む（1つ進むたびに turn だけ右へ曲がる） */
      const ps: Pt[] = [[0, 0]];
      for (let i = 0; i < k; i++) ps.push(go(ps[i], -a - turn * i));
      const [, B, C] = ps,
        D = ps[3];
      return o2 === 'r' ? deg(B, C, go(C, 0)) : deg(D, C, go(C, 180));
    }
    case 'boom': {
      const f = dart(a, b, c, 0.41);
      return deg(f.B, f.D, f.C);
    }
    case 'boom2': {
      /* ∠A を x として形を作ると、へこんだ所の角が、もとの大きさになる x をさがす */
      let [lo, hi] = [1e-6, 179 - a - b];
      for (let i = 0; i < 60; i++) {
        const m = (lo + hi) / 2,
          f = dart(m, a, b, 0.45);
        if (deg(f.B, f.D, f.C) < c) lo = m;
        else hi = m;
      }
      return lo;
    }
    case 'bis': {
      if (o2 === 'a') return bisect(o1, a, 0.37);
      let [lo, hi] = [1e-6, 180 - 1e-6];
      for (let i = 0; i < 60; i++) {
        const m = (lo + hi) / 2,
          up = bisect(o1, m, 0.37) < a;
        if (o1 === 'out' ? !up : up) lo = m;
        else hi = m;
      }
      return lo;
    }
    case 'tape': {
      /* テープの下のふち y=0、上のふち y=1。折り目 PQ の傾きが th のとき、下のふちを折り返した線が、上のふちと R で交わる */
      const P: Pt = [0, 0];
      const at = (th: number): { q: number; r: number } => {
        const Q = cut(P, th, [0, 1], 0),
          R = cut(P, dir(P, flip([1, 0], P, Q)), [0, 1], 0);
        return { q: deg(P, Q, R), r: deg(P, R, Q) };
      };
      if (o1 === 'q') return at(a).r;
      return at(90 - a / 2).r - a < 1e-7 ? at(90 - a / 2).q : NaN;
    }
    case 'fold': {
      const t = Math.tan(a * RAD);
      if (o1 === 'f1') {
        /* 対角線 BD で折る。∠DBC＝a になる長方形 */
        const [A, B, C, D]: Pt[] = [[0, t], [0, 0], [1, 0], [1, t]];
        const E = cut(B, dir(B, flip(C, B, D)), A, 0);
        return deg(A, E, B);
      }
      if (o1 === 'f2') {
        const [A, B, D]: Pt[] = [[0, 1], [0, 0], [3, 1]];
        return deg(D, A, flip(B, A, [t, 0]));
      }
      const C: Pt = [1, 0],
        E: Pt = [0, t],
        F = flip([0, 0], C, E);
      return deg([0, F[1]], F, E);
    }
    case 'fold3': {
      /* A を原点、AB を x 軸に。D での折り目の向きは、∠BDF から決まる */
      const at = (A: number, p: number): number => {
        const O: Pt = [0, 0],
          D: Pt = [1, 0],
          m = 180 - (180 - p) / 2,
          E = cut(D, m, O, A),
          F = flip(O, D, E);
        assert.ok(Math.abs(deg(go(D, 0), D, F) - p) < 1e-7);
        return deg(go(E, A), E, F);
      };
      if (o2 === 'ao') return at(a, b);
      /* ∠CEF が b になる ∠A をさがす */
      let [lo, hi] = o1 === 'in' ? [a / 2, 90] : [1e-6, a / 2];
      for (let i = 0; i < 60; i++) {
        const m = (lo + hi) / 2,
          big = at(m, a) > b;
        if (o1 === 'in' ? big : !big) hi = m;
        else lo = m;
      }
      return lo;
    }
    /* 180° を、比の数で分ける */
    case 'rat':
      return n.map((q, i) => `∠${'ABC'[i]}=${(180 * q) / (a + b + c)}°`);
    case 'let': {
      /* 3つの式が、三角形の角になる x をさがす（1次式なので、2つの x の値から決まる） */
      const f = (x: number): number => {
        const [p, q, r] = v.f.map((s) => js(nodesStr(s), x));
        return o1 === 'in' ? p + q + r - 180 : p - q - r;
      };
      return -f(0) / (f(1) - f(0));
    }
    case 'letp': {
      const f = (x: number): number => {
        const [p, q] = v.f.map((s) => js(nodesStr(s), x));
        return o1 === 'inn' ? p + q - 180 : p - q;
      };
      return -f(0) / (f(1) - f(0));
    }
    default:
      throw new Error(`測り方が無い：${v.k}`);
  }
}

test('angle：どのレベルの答えも、座標で測った角と合う', () => {
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol, code } of problems(theme, lv, 200)) {
      if (v.k === 'prove') continue;
      const want = measure(v);
      if (typeof want === 'number') assert.ok(Math.abs(want - xOf(sol)) < 1e-6, `?q=${code}：測ると ${want}、答えは ${sol.answer}`);
      else for (const s of want) assert.ok(sol.answer.includes(s), `?q=${code}：「${s}」のはずが ${sol.answer}`);
      /* 平行な組は、たりなくても多すぎてもだめ */
      if (v.k === 'cond' && Array.isArray(want)) assert.equal(mathIn(sol.answer).filter((s) => s.includes('//')).length, want[0] === '組はない' ? 0 : want.length, `?q=${code}`);
    }
});

test('angle：型の例の答えも、座標で測った角と合う', () => {
  for (const k of theme.kinds)
    for (const v of k.ex) {
      if (v.k === 'prove') continue;
      const want = measure(v),
        sol = theme.solve(theme.read(v));
      if (typeof want === 'number') assert.ok(Math.abs(want - xOf(sol)) < 1e-6, `${JSON.stringify(v)}：${want} と ${sol.answer}`);
      else for (const s of want) assert.ok(sol.answer.includes(s), `${JSON.stringify(v)}：${s} と ${sol.answer}`);
    }
});

test('angle：para の理由が、角の位置と合っている', () => {
  for (let i = 0; i < 8; i++)
    for (let j = 0; j < 8; j++) {
      if (i === j) continue;
      const why = solveOf(theme, 'para', [i % 2 ? 64 : 116], [LET[i], LET[j]]).answer.split('理由：')[1];
      const same = (i & 4) === (j & 4),
        d = (j - i + 8) % 4;
      const want = same ? (d === 2 ? ['対頂角'] : ['一直線']) : d === 0 ? ['同位角'] : (i === 1 && j === 7) || (i === 7 && j === 1) || (i === 2 && j === 4) || (i === 4 && j === 2) ? ['錯角'] : ['同位角', d === 2 ? '対頂角' : '一直線'];
      for (const w of want) assert.ok(why.includes(w), `∠${LET[i]} → ∠${LET[j]}：${why}`);
      for (const w of ['対頂角', '一直線', '同位角', '錯角']) if (!want.includes(w)) assert.ok(!why.includes(w), `∠${LET[i]} → ∠${LET[j]}：${why}`);
    }
});

/* ---------------- 2. 画面の図 ---------------- */

/** 図の中の角と、その文字 */
const angles = (s: Scene): { a: AngEl; t: string }[] => {
  const txt = new Map(s.els.filter((e): e is TxtEl => e.k === 'txt').map((e) => [e.id, plain(e.v)]));
  return s.els.filter((e): e is AngEl => e.k === 'ang').map((a) => ({ a, t: txt.get(`${a.id}-t`) ?? '' }));
};
/** 点 c を通って、向き d に進む線が、図の中にあるか */
function hasLine(s: Scene, c: readonly [number, number], d: number): boolean {
  const edges: [readonly [number, number], readonly [number, number]][] = [];
  for (const e of s.els) {
    if (e.k === 'seg') edges.push([e.a, e.b]);
    if (e.k === 'poly') e.p.forEach((p, i) => (i || !e.open) && edges.push([e.p[(i + e.p.length - 1) % e.p.length], p]));
  }
  const p = go([c[0], c[1]], d, 9);
  return edges.some(([a, b]) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 4) return false;
    const far = ([x, y]: readonly [number, number]): number => Math.abs((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])) / L;
    const t = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (L * L);
    return far(c) < 0.6 && far(p) < 0.6 && t > -0.02 && t < 1.02;
  });
}
test('angle：図の角の印は、かいてある線の間にあり、大きさは書いてある数字と同じ', () => {
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol, code } of problems(theme, lv, 40, 'fig')) {
      const first = sol.S[0].fig!;
      for (const { a } of angles(first)) for (const d of [a.a0, a.a1]) assert.ok(hasLine(first, a.c, d), `?q=${code}：角 ${a.id} の辺（向き ${d.toFixed(1)}°）が、図の線に無い`);
      for (const [i, s] of sol.S.entries())
        for (const { a, t } of angles(s.fig!)) {
          const m = /^(?:[^=]*= )?(\d+(?:\.\d+)?)°$/.exec(t);
          if (m) assert.ok(Math.abs(Math.abs(a.a1 - a.a0) - Number(m[1])) < 0.6, `?q=${code} の ${i + 1}行目：「${t}」の角が、図では ${Math.abs(a.a1 - a.a0).toFixed(1)}°`);
          if (t === 'x' && /∠x=/.test(sol.answer)) assert.ok(Math.abs(Math.abs(a.a1 - a.a0) - xOf(sol)) < 0.6, `?q=${code} の ${i + 1}行目：x の角が、図では ${Math.abs(a.a1 - a.a0).toFixed(1)}°`);
        }
      assert.ok(v.k);
    }
});

/** 図の中の、「65°」のように大きさが書いてある角が、その大きさでかいてあるか。見た角の数を返す。
 *  指で動かす図は、たして 180° になるように整数へ丸めるので、gap を 1° まで許す */
function sized(where: string, s: Scene, gap: number = 0.6): number {
  let n = 0;
  for (const { a, t } of angles(s)) {
    const m = /^(?:[^=]*= )?(\d+(?:\.\d+)?)°$/.exec(t);
    if (!m) continue;
    n++;
    assert.ok(Math.abs(Math.abs(a.a1 - a.a0) - Number(m[1])) < gap, `${where}：「${t}」の角 ${a.id} が、図では ${Math.abs(a.a1 - a.a0).toFixed(1)}°`);
  }
  return n;
}
test('angle：「なぜ？」と、まとめの図でも、角の大きさは書いてある数字と同じ', () => {
  let n = 0;
  for (const lv of [1, 2, 3, 4])
    for (const { sol, code } of problems(theme, lv, 60, 'why'))
      for (const [i, s] of sol.S.entries())
        for (const b of s.why?.blocks ?? []) for (const sc of 'play' in b ? b.play : 'fig' in b ? [b.fig] : []) n += sized(`?q=${code} の ${i + 1}行目のなぜ？「${s.why!.title}」`, sc);
  for (const p of theme.points) {
    for (const sc of p.play ?? []) n += sized(`まとめ「${p.title}」`, sc);
    const lab = p.lab;
    if (!lab) continue;
    /* スライダーのはしから、はしまで（2本あれば、組み合わせも） */
    const walk = (i: number, v: Record<string, number>): void => {
      const q = lab.params[i];
      if (!q) {
        n += sized(`まとめ「${p.title}」${JSON.stringify(v)}`, lab.scene(v), 1.01);
        return;
      }
      for (let k = 0; k <= 6; k++) walk(i + 1, { ...v, [q.id]: q.min + Math.round((((q.max - q.min) / q.step) * k) / 6) * q.step });
    };
    walk(0, {});
  }
  assert.ok(n > 2000, `見た角が ${n} しかない`);
});

/* ---------------- 3. 式と文 ---------------- */

/** 「∠x = 180° − 65° = 115°」のような文字の式を、＝ で分けて、数だけの辺を計算する。文字の辺は、map にあればその値 */
function sides(t: string, map: Record<string, number> = {}): (number | null)[] {
  return t
    .replace(/[①-⑨]/g, '')
    .replace(/\s/g, '')
    .split('=')
    .map((s) => {
      const u = s
        .replace(/°/g, '')
        .replace(/−/g, '-')
        .replace(/×/g, '*')
        .replace(/÷/g, '/')
        .replace(/(\d)?(∠[A-Za-z]+|(?<![A-Za-z∠])[a-z](?![A-Za-z]))/g, (_, k: string | undefined, n: string) => (n in map ? `${k ?? 1}*(${map[n]})` : '？'));
      /* 「−」だけのような、式になっていないものは、計算しない */
      return /^[-+*/().\d]*\d\)*$/.test(u) ? Number(new Function(`return ${u}`)()) : null;
    });
}
function agree(where: string, t: string, map: Record<string, number> = {}): void {
  const ns = sides(t, map).filter((x): x is number => x !== null);
  for (const n of ns) assert.ok(Math.abs(n - ns[0]) < 1e-6, `${where}：「${t}」の両辺が等しくない`);
}
/** 文の中の式（$…$）を、ただの文字にしたもの */
const mathTexts = (s: string | undefined): string[] => mathIn(s ?? '').map(plain);

test('angle：途中のどの行も、説明の文の式も、両辺が等しい', () => {
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol, code } of problems(theme, lv, 40, 'rows')) {
      const map: Record<string, number> = {};
      if (/∠x=/.test(sol.answer)) map['∠x'] = xOf(sol);
      if (v.k === 'let' || v.k === 'letp') map.x = xOf(sol);
      if (v.k === 'rat') map.x = 180 / nums(v).reduce((s, q) => s + q, 0);
      /* 三角形の種類の型では、残りの角 x は、答えには出てこない */
      if (v.k === 'kind') map['∠x'] = 180 - nums(v)[0] - nums(v)[1];
      sol.S.forEach((s, i) => {
        const w = `?q=${code} の ${i + 1}行目`;
        for (const l of s.lines) if (l.kind !== 'text' && !lineText(l).includes('//')) agree(w, lineText(l), map);
        for (const t of [...mathTexts(s.desc), ...(s.why?.blocks ?? []).flatMap((b) => ('note' in b ? mathTexts(b.note) : []))]) if (!/[<>≠/]/.test(t)) agree(w, t, map);
      });
      for (const t of mathTexts(sol.check)) if (!/[<>≠/]/.test(t)) agree(`?q=${code} のたしかめ`, t, map);
      /* 「∠x の大きさは？」の正解は答えと同じで、まちがいは答えとちがう */
      for (const g of sol.G)
        for (const q of g.quiz ?? []) {
          if (!/∠x\$? の大きさは|x\$? の値は/.test(q.q ?? '')) continue;
          const val = (s: string): number | null => (/^\$-?[\d.]+°?\$$/.test(s) ? js(s.replace(/[$°]/g, '')) : null);
          const x = map['∠x'] ?? map.x,
            ok = val(q.ok);
          if (ok !== null) assert.ok(Math.abs(ok - x) < 1e-6, `?q=${code}：「${q.q}」の正解 ${q.ok}`);
          for (const n of q.ng) assert.notEqual(val(n.a), x, `?q=${code}：「${q.q}」のまちがいに、答えと同じもの`);
        }
    }
});

test('angle：証明の1行ずつが、いろいろな形の図で成り立ち、言いたいことを先に使わない', () => {
  const claim: Record<string, string> = { opp: '∠a = ∠c', inn: 'ℓ // m', sum: '∠B + ∠A + ∠C = 180°', ext: '∠ACD = ∠A + ∠B', boom: '∠BDC = ∠A + ∠B + ∠C', bis: 'AB // CE' };
  /** 座標で作った図の角。仮定（∠a＋∠b＝180° など）だけを使って作る */
  const values = (k: string, i: number): Record<string, number> => {
    const r = (a: number, b: number): number => a + ((((i * 7919 + a * 31) % 1000) / 1000) * (b - a));
    if (k === 'opp') {
      const O: Pt = [0, 0],
        t = r(20, 160);
      return { '∠a': deg(go(O, 0), O, go(O, t)), '∠b': deg(go(O, t), O, go(O, 180)), '∠c': deg(go(O, 180), O, go(O, 180 + t)) };
    }
    if (k === 'inn') {
      const t = r(30, 150);
      return { '∠a': 180 - t, '∠b': t, '∠c': deg(go([0, 0], t), [0, 0], go([0, 0], 180)) };
    }
    if (k === 'boom') {
      const f = dart(r(30, 70), r(15, 45), r(12, 40), r(0.3, 0.7)),
        E = cut(f.B, dir(f.B, f.D), f.A, dir(f.A, f.C));
      return { '∠A': deg(f.B, f.A, f.C), '∠B': deg(f.A, f.B, f.D), '∠C': deg(f.D, f.C, f.A), '∠BDC': deg(f.B, f.D, f.C), '∠BEC': deg(f.B, E, f.C) };
    }
    const a = r(25, 80),
      [A, B, C] = triangle(a, k === 'bis' ? a : r(20, 75));
    const base = { '∠A': deg(B, A, C), '∠B': deg(A, B, C), '∠C': deg(A, C, B) };
    if (k === 'sum') return { ...base, '∠DAB': deg(go(A, 180), A, B), '∠EAC': deg(go(A, 0), A, C) };
    const D = go(C, 0),
      E = k === 'bis' ? go(C, dir(C, A) / 2) : go(C, dir(B, A));
    if (k === 'bis') assert.ok(parallel(dir(B, A), dir(C, E)), '∠A＝∠B の三角形で、外角の二等分線は AB と平行');
    return { ...base, '∠ACD': deg(A, C, D), '∠ACE': deg(A, C, E), '∠ECD': deg(E, C, D) };
  };
  for (const [k, end] of Object.entries(claim)) {
    const sol = solveOf(theme, 'prove', [], [k]);
    const lines = sol.S.slice(1).flatMap((s) => s.lines.filter((l) => l.kind !== 'text').map((l) => lineText(l)));
    assert.equal(lines[lines.length - 1], end, `${k} の最後の行`);
    for (const l of lines.slice(0, -1)) assert.ok(!l.startsWith(end), `${k}：言いたいこと「${end}」を、先に使っている`);
    /* どの式の前にも、理由の文がある */
    for (const s of sol.S.slice(1)) assert.ok(s.lines[0].kind === 'text', `${k}：「${s.label}」に理由が無い`);
    for (let i = 1; i <= 25; i++) {
      const map = values(k, i);
      for (const l of lines) {
        if (l.includes('//')) continue;
        const ns = sides(l, map);
        assert.ok(ns.every((n) => n !== null), `${k}：「${l}」に、図に無い角がある`);
        agree(`${k} の証明（図 ${i}）`, l, map);
      }
    }
  }
});

/* ---------------- 4. 問いの選択肢 ---------------- */

test('angle：外角の問いのまちがいは、どんな角の三角形でも、正解とちがう大きさ', () => {
  /** 選択肢の文「$∠A$ と $∠C$ の和」などを、大きさにする */
  const size = (s: string, v: Record<string, number>): number => {
    const t = s.replace(/\$/g, '');
    const m = t.match(/^(∠[ABC]) と (∠[ABC]) の和$/) ?? t.match(/^(\d+)° から (∠[ABC]) をひいた角$/) ?? t.match(/^(∠[ABC]) と等しい$/);
    assert.ok(m, `読めない選択肢「${s}」`);
    if (t.endsWith('の和')) return v[m[1]] + v[m[2]];
    return t.endsWith('ひいた角') ? Number(m[1]) - v[m[2]] : v[m[1]];
  };
  let all = 0;
  for (let a = 10; a <= 160; a += 5)
    for (let b = 10; a + b <= 170; b += 5)
      for (const after of [false, true]) {
        const v = { '∠A': a, '∠B': b, '∠C': 180 - a - b };
        const q = quizExt('$∠x$', '$∠A$', '$∠B$', '$∠C$', { v: [Q(a), Q(b)], after });
        assert.equal(size(q.ok, v), a + b);
        assert.ok(q.ng.length >= 1 && q.ng.length <= 3, `${a}°・${b}°：まちがいが ${q.ng.length} つ`);
        for (const x of q.ng) assert.notEqual(size(x.a, v), a + b, `${a}°・${b}°：「${x.a}」は、正解と同じ大きさ`);
        all += q.ng.length;
      }
  assert.ok(all > 2500, `まちがいの選択肢が、少なすぎる（${all}）`);
});

test('angle：文のまちがいの選択肢が、その問題の数で、たまたま正しくならない', () => {
  const choices = (k: string, f: number[], o: string[]): string[] =>
    solveOf(theme, k, f, o).G.flatMap((g) =>
      (g.quiz ?? []).flatMap((q) => {
        assert.ok(q.ng.length >= 1, `${k} ${f}：「${q.q}」に、まちがいの選択肢が無い`);
        return q.ng.map((x) => x.a);
      }),
    );
  /* 型・選択・ふつうの数（その選択肢が出る）・とくべつな数（正しくなってしまうので、出さない）・選択肢 */
  const table: [string, string[], number[], number[], RegExp][] = [
    ['cross3', ['f1'], [45, 65], [60, 60], /^3つとも等しい$/],
    ['cross3', ['f3'], [110, 40], [100, 50], /^\$∠x\$ は .*と等しい$/],
    ['judge', ['cor'], [68, 68], [90, 90], /の和が \$180°\$ かどうか$/],
    ['judge', ['alt'], [72, 70], [90, 88], /の和が \$180°\$ かどうか$/],
    ['judge', ['int'], [115, 65], [90, 90], /^\$\d+°\$ と \$\d+°\$ が等しいかどうか$/],
    ['bend1', ['f2', 'par'], [35, 95], [35, 70], /の半分$/],
    ['reg', ['tri', 'r'], [25], [30], /の半分$/],
    ['reg', ['sq', 'r'], [38], [45], /の半分$/],
    ['boom', ['ext'], [50, 30, 35], [30, 25, 35], /\$180°\$ から3つの角の和をひいた角$/],
    ['two', [], [50, 60, 45], [50, 40, 45], /から \$∠C\$ と \$∠x\$ をひいた角$/],
    ['two', [], [50, 60, 45], [50, 60, 50], /^\$∠A\$ と \$∠x\$ の和$/],
    ['fold', ['f2'], [25], [30], /^3つとも等しい$/],
    ['fold3', ['in', 'oo'], [40, 70], [90, 70], /^\$2a=\d+°\$$/],
    ['fold3', ['in', 'ao'], [50, 36], [50, 90], /^\$2a=\d+°\$$/],
  ];
  for (const [k, o, usual, special, bad] of table) {
    assert.ok(choices(k, usual, o).some((a) => bad.test(a)), `${k} ${usual}：この選択肢 ${bad} が、どこにも無い（テストのほうが古い）`);
    assert.deepEqual(choices(k, special, o).filter((a) => bad.test(a)), [], `${k} ${special}`);
  }
});

/* ---------------- 特別な場合・断る入力 ---------------- */

test('angle：いろいろな任意の問題が解ける', () => {
  const x = (k: string, f: (string | number)[], o: string[] = []): number => xOf(solveOf(theme, k, f, o));
  assert.equal(x('cross2', [90], ['opp']), 90);
  assert.equal(x('cross2', ['67.5'], ['adj']), 112.5);
  assert.equal(x('cross3', [90, 35], ['f1']), 55);
  assert.equal(x('tri', [90, 45], ['in']), 45);
  assert.equal(x('tri', [60, 60], ['out']), 120);
  assert.equal(x('ext', [90, 35], ['f1']), 55);
  assert.equal(x('para', [90], ['b', 'h']), 90);
  assert.equal(x('bend1', ['32.5', 40], ['f1', 'par']), 72.5);
  assert.equal(x('bend1', [130, 150], ['f4', 'par']), 80);
  assert.equal(x('bend1', [120, '137.5'], ['f4', 'ext']), 102.5);
  assert.equal(x('bis', [60], ['in', 'a']), 120);
  assert.equal(x('bis', [75], ['in', 'a']), 127.5);
  assert.equal(x('tape', [60], ['r']), 60);
  assert.equal(x('fold', [30], ['f1']), 60);
  assert.equal(x('let', ['x', 'x', 'x'], ['in']), 60);
  assert.equal(x('letp', ['x', '2x'], ['inn']), 60);
  /* 同じ三角形でも、入れる順がちがってもよい */
  assert.equal(x('let', ['2x', 'x+20', 'x'], ['in']), 40);
  for (const [f, name] of [
    [[90, 40], '直角三角形'],
    [[45, 45], '直角三角形'],
    [[60, 60], '鋭角三角形'],
    [[100, 30], '鈍角三角形'],
    [[45, 44], '鈍角三角形'],
    [[46, 45], '鋭角三角形'],
  ] as const)
    assert.ok(solveOf(theme, 'kind', [...f]).answer.includes(name), `${f} は ${name}`);
  assert.ok(solveOf(theme, 'judge', [90, 90], ['int']).answer.includes('といえる'));
  assert.ok(solveOf(theme, 'judge', [90, 90], ['cor']).answer.includes('といえる'));
  assert.ok(solveOf(theme, 'cond', [70, 71, 108, 107]).answer.includes('組はない'));
});

test('angle：入力の画面で解いた問題のリンクが、開ける（数の欄が無い型も）', () => {
  let none = 0;
  for (const k of theme.kinds)
    for (const ex of k.ex) {
      /* 画面と同じ順：欄を作る → 例を入れる → 読んで解く → コードにする → そのコードから開く */
      const ed = createEditor(k.f.length);
      edFill(ed, ...structuredClone(ex.f));
      const v: Vals = { k: k.k, f: ed.F, o: [...ex.o] };
      if (v.f.length !== k.f.length) none++;
      const answer = theme.solve(theme.read(v)).answer;
      const code = encodeVals(v),
        w = decodeVals(code);
      assert.ok(w && w.f.length === k.f.length, `${k.k}：開けないリンクになる（${code}）`);
      assert.equal(theme.solve(theme.read(w)).answer, answer, code);
    }
  /* 画面の欄の数が、型とちがう例（欄が無い型）も、ちゃんと通っていること */
  assert.ok(none >= 3, `欄が無い型の例が少ない：${none}`);
});

test('angle：できない角や、読めない入力は、画面に出せる文で断る', () => {
  const no = (k: string, f: (string | number)[], o: string[] = [], part?: string | RegExp): void => throwsUser(theme, k, f.map(String), o, part);
  no('cross2', [''], ['opp']);
  no('cross2', [0], ['opp'], '0°');
  no('cross2', [180], ['opp'], '180°');
  no('cross2', [200], ['opp']);
  no('cross2', ['-30'], ['opp']);
  no('cross3', [100, 80], ['f1']);
  no('cross3', [120, 90], ['f2']);
  no('cross3', [50, 70], ['f3']);
  no('pos', [], ['a', 'alt', 'par'], '外がわ');
  no('para', [60], ['b', 'b']);
  no('tri', [100, 80], ['in'], '180°');
  no('tri', [120, 90], ['out'], '180°');
  no('ext', [60, 80], ['f1']);
  no('ext', [80, 70], ['f2']);
  no('kind', [100, 90]);
  no('two', [30, 30, 80]);
  no('cut', [90, 95], ['f1']);
  no('bend1', [60, 40], ['f2', 'par']);
  no('bend1', [130, 100], ['f2', 'par'], '50°');
  no('bend1', [90, 95], ['f4', 'par'], '①か②を、大きく');
  no('bend2', [60, 40, 50], ['end']);
  no('bend3', [60, 40, 50, 60]);
  no('reg', [70], ['tri', 'r']);
  no('boom', [80, 60, 50], ['ext'], '180°');
  no('boom2', [50, 60, 100]);
  no('bis', [80], ['in', 'i'], '90°');
  no('bis', [100], ['out', 'i']);
  no('tape', [178], ['r']);
  no('fold', [45], ['f1']);
  no('fold3', [100, 100], ['in', 'oo']);
  no('fold3', [30, 60], ['out', 'oo']);
  no('let', ['50', '60', '70'], ['in']);
  no('let', ['x', '-x', '180'], ['in']);
  /* 断る文は、式を組まずに、ただの文字で出る。記法（-[28/3] など）が、そのまま出ないこと */
  no('let', ['2x', 'x+20', '4x+8'], ['ext'], /解くと x=−28\/3 となり、[^[\]$#{}]+$/);
  no('letp', ['x', 'x+20'], ['cor']);
  no('letp', ['x', 'x'], ['alt']);
  no('letp', ['x^2', '50'], ['alt']);
  /* 共有のコードから、知らない選択が来たとき */
  assert.throws(() => theme.read(vals('cross2', [50], ['zzz'])));
});
