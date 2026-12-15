/* 途中式をすべて作る。DOM には依存しない。
 *
 *  S: すべての状態。mid:true は「動きを見せるための途中」で、行にはならない
 *  G: 操作のまとまり（「ふつう」表示の1行）
 *  hint: その1手をどう動かして見せるか（アニメーション側が読む）
 *  w: その1手の「なぜ？」用データ
 */
import type { Hint } from '../../core/step.ts';
import { Q, Q0, Q1, gcd, qdiv, qeq, qText, type Rat } from '../../core/rational.ts';
import {
  clone,
  distTerm,
  dropZero,
  linSum,
  mulTerm,
  needMult,
  nid,
  nonInt,
  sideHasX,
  tN,
  tX,
  zeroT,
  type DistTerm,
  type Equation,
  type FracQTerm,
  type NumTerm,
  type ParenTerm,
  type Result,
  type Term,
  type XTerm,
} from './model.ts';
import { MINUS, pn, pq, psum, ptxt, stxt } from './render.ts';

export type Why =
  | { kind: 'start' }
  | { kind: 'swap' }
  | { kind: 'mult'; M: number; dec: boolean; frac: boolean }
  | { kind: 'dist'; p: ParenTerm; mps: DistTerm[]; out: Term[]; cs: string }
  | { kind: 'move'; id: string; from: 'L' | 'R' }
  | { kind: 'comb'; side: 'L' | 'R'; items: Term[]; res: Term }
  | { kind: 'div'; xt: XTerm; bt: NumTerm; aT: string }
  | { kind: 'sign'; ns: number; ds: number; rs: number; calc: string }
  | { kind: 'reduce'; n: Rat; d: Rat; g: number; nn: Rat; dd: Rat; rs: number }
  | { kind: 'unit' }
  | { kind: 'zero' }
  | { kind: 'none' };

export interface StepState {
  eq: Equation;
  /** どのまとまり（G の番号）に属するか */
  g: number;
  label: string;
  desc: string;
  hint: Hint;
  w: Why | null;
  mid?: boolean;
}
export interface StepGroup {
  key: string;
  label: string;
  goal: string;
  desc: string;
  from: number;
}
export interface Solution {
  S: StepState[];
  G: StepGroup[];
  res: Result;
}

export function solveSteps(eq0: Equation): Solution {
  const S: StepState[] = [
    { eq: clone(eq0), g: 0, label: '項に色をつける', desc: '符号（＋・−）もふくめて1つの項。色で見分けよう', hint: {}, w: { kind: 'start' } },
  ];
  const G: StepGroup[] = [
    { key: 'start', label: '項に色をつける', goal: '式を「項」に分けて見る', desc: '符号（＋・−）もふくめて1つの項。色で見分けよう', from: 0 },
  ];
  let eq = clone(eq0);
  const push = (g: number, neq: Equation, label: string, desc: string, hint?: Hint, w?: Why | null, mid?: boolean): void => {
    eq = clone(neq);
    S.push({ eq: clone(neq), g, label, desc, hint: hint || {}, w: w || null, mid: !!mid });
  };
  const group = (o: Omit<StepGroup, 'from'>): number => {
    G.push({ ...o, from: S.length - 1 });
    return G.length - 1;
  };

  /* 左右の入れかえ */
  if (!sideHasX(eq.L) && sideHasX(eq.R)) {
    const g = group({ key: 'swap', label: '左右を入れかえる', goal: 'xのある辺を左にする', desc: '等式は、左右を入れかえても成り立つ' });
    push(g, { L: eq.R, R: eq.L }, '左右を入れかえる', 'xのある右辺を左へ。等式は左右を入れかえても成り立つ', {}, { kind: 'swap' });
  }

  /* かっこをはずす：× を見せる → 中のすべての項にかける → 計算 */
  const distGroup = (ids: string[]): void => {
    const g = group({ key: 'dist', label: 'かっこをはずす', goal: '分配法則で、かっこをはずす', desc: 'かっこの前の数を、中のすべての項にかける' });
    for (const id of ids) {
      const base = clone(eq);
      const side: 'L' | 'R' = base.L.some((t) => t.id === id) ? 'L' : 'R';
      const arr = base[side],
        i = arr.findIndex((t) => t.id === id),
        p = arr[i] as ParenTerm;
      const put = (items: Term[]): Equation => {
        const n = clone(base);
        n[side] = [...arr.slice(0, i), ...items, ...arr.slice(i + 1)];
        return n;
      };
      const cs = (p.s < 0 ? MINUS : '') + (qeq(p.c, Q1) ? '1' : pq(p.c, p.cfmt));
      push(g, put([Object.assign(clone(p), { showX: true })]), '× を見えるようにする', 'かっこの前には × が省略されている', {}, null, true);
      const mps: DistTerm[] = p.items.map((t) => ({ id: t.id, k: 'mp', s: 1, M: { s: p.s, v: p.c, fmt: p.cfmt }, t: clone(t) }));
      const mg: Record<string, string[]> = {};
      mps.forEach((t) => {
        mg[t.id + 'm'] = [p.id + 'k', p.id + 'x'];
      });
      push(g, put(mps), `${cs}× を中のすべての項に`, `${cs}× を、かっこの中のすべての項にかける`, { merges: mg }, null, true);
      const out = distTerm(p);
      const mg2: Record<string, string[]> = {};
      out.forEach((t) => {
        mg2[t.id] = [t.id + 'm'];
      });
      const desc =
        p.s < 0 && qeq(p.c, Q1) ? 'かっこの前の − は「−1 ×」。中のすべての項の符号が反転する' : `${cs} を、かっこの中のすべての項にかけた`;
      push(g, put(out), 'かっこをはずす', desc, { merges: mg2 }, { kind: 'dist', p: clone(p), mps: clone(mps), out: clone(out), cs });
    }
  };

  /* 小数・分数をなくす */
  for (let guard = 0; guard < 6; guard++) {
    const all = [...eq.L, ...eq.R];
    if (!all.some(nonInt)) break;
    const bad = all.filter((t) => t.k === 'p' && t.items.some(nonInt));
    if (bad.length) {
      distGroup(bad.map((t) => t.id));
      continue;
    }
    const { M, dec, frac } = needMult(all);
    if (M <= 1) break;
    const goal = dec && frac ? '小数と分数を、いっぺんになくす' : dec ? '小数をなくして、整数だけの式にする' : '分母をはらって、分数をなくす';
    const g = group({ key: 'mult', label: `両辺を${M}倍`, goal, desc: `両辺のすべての項に ${M} をかけた` });
    push(
      g,
      { L: eq.L.flatMap((t) => mulTerm(t, M)), R: eq.R.flatMap((t) => mulTerm(t, M)) },
      `両辺を${M}倍`,
      `両辺のすべての項に ${M} をかけた`,
      { badge: '×' + M },
      { kind: 'mult', M, dec, frac },
    );
  }
  for (let guard = 0; guard < 4; guard++) {
    const ps = [...eq.L, ...eq.R].filter((t) => t.k === 'p');
    if (!ps.length) break;
    distGroup(ps.map((t) => t.id));
  }

  /* 移項（1項ずつ） */
  const xR = eq.R.filter((t) => t.k === 'x'),
    cL = eq.L.filter((t) => t.k === 'n');
  if (xR.length || cL.length) {
    const g = group({ key: 'move', label: '移項する', goal: 'xの項を左辺に、数の項を右辺にあつめる', desc: '＝をこえた項は、符号が反転する' });
    for (const t of cL) {
      const L = eq.L.filter((u) => u.id !== t.id),
        R = [...eq.R],
        nt = { ...t, s: -t.s };
      R.push(nt);
      push(
        g,
        { L: L.length ? L : [zeroT()], R: dropZero(R) },
        `${stxt(t)} を移項`,
        `${stxt(t)} が ＝ の上をこえて右辺へ。符号が反転して ${stxt(nt)}`,
        { paths: { [t.id]: 'over' } },
        { kind: 'move', id: t.id, from: 'L' },
      );
    }
    for (const t of xR) {
      const L = [...eq.L],
        R = eq.R.filter((u) => u.id !== t.id),
        nt = { ...t, s: -t.s };
      let last = -1;
      L.forEach((u, i) => {
        if (u.k === 'x') last = i;
      });
      L.splice(last + 1, 0, nt);
      push(
        g,
        { L: dropZero(L), R: R.length ? R : [zeroT()] },
        `${stxt(t)} を移項`,
        `${stxt(t)} が ＝ の上をこえて左辺へ。符号が反転して ${stxt(nt)}`,
        { paths: { [t.id]: 'over' } },
        { kind: 'move', id: t.id, from: 'R' },
      );
    }
  }

  /* 計算してまとめる（左辺・右辺を別々に） */
  if (eq.L.length > 1 || eq.R.length > 1) {
    const g = group({ key: 'comb', label: '計算してまとめる', goal: '同じ種類の項を計算して、1つにまとめる', desc: 'ここは方程式の操作ではなく、ふつうの計算' });
    if (eq.L.length > 1) {
      const a = linSum(eq.L).a,
        nt = a.n === 0 ? tN(Q0) : tX(a);
      push(
        g,
        { L: [nt], R: eq.R },
        '左辺を計算',
        `${psum(eq.L)} ＝ ${ptxt(nt, true)}`,
        { merges: { [nt.id]: eq.L.map((t) => t.id) } },
        { kind: 'comb', side: 'L', items: clone(eq.L), res: clone(nt) },
      );
    }
    if (eq.R.length > 1) {
      const b = linSum(eq.R).b,
        nt = tN(b);
      push(
        g,
        { L: eq.L, R: [nt] },
        '右辺を計算',
        `${psum(eq.R)} ＝ ${ptxt(nt, true)}`,
        { merges: { [nt.id]: eq.R.map((t) => t.id) } },
        { kind: 'comb', side: 'R', items: clone(eq.R), res: clone(nt) },
      );
    }
  }

  const A = linSum(eq.L).a,
    B = linSum(eq.R).b;
  if (A.n === 0) return { S, G, res: { none: true, all: B.n === 0 } };

  /* 係数でわる → 符号をまとめる → 約分 */
  const res = qdiv(B, A);
  if (!qeq(A, Q1)) {
    const xt = eq.L[0] as XTerm,
      bt = eq.R[0] as NumTerm,
      aT = qText(A);
    const g = group({ key: 'div', label: `${aT}でわる`, goal: 'xの係数を1にして、xだけにする', desc: `両辺を ${aT} でわった。係数の符号はそのまま` });
    const nx: XTerm = { ...xt, s: 1, c: Q1, fmt: 'i' };
    const kid = xt.id + 'k',
      fid = nid();
    const fq = (s: number, ns: number, ds: number): FracQTerm => ({
      id: fid,
      k: 'fq',
      s,
      n: { id: bt.id, s: ns, v: bt.v },
      d: { id: kid, s: ds, v: xt.c },
    });
    let cur = fq(1, bt.s, xt.s);
    push(
      g,
      { L: [nx], R: [cur] },
      `両辺を${aT}でわる`,
      `${aT} が ＝ の下をくぐって、右辺の分母へ。符号は変わらない`,
      { paths: { [kid]: 'under' } },
      { kind: 'div', xt: clone(xt), bt: clone(bt), aT },
    );
    const n = bt.v,
      d = xt.c;
    if ((bt.s < 0 || xt.s < 0) && n.n !== 0) {
      const sp = clone(cur);
      sp.n.u = true;
      sp.d.u = true;
      push(g, { L: [nx], R: [sp] }, '符号を分ける', '分子と分母の符号を 1× と (−1)× に分けて書く', {}, null, true);
      const rs = res.n < 0 ? -1 : 1;
      const calc = `${pn(bt.s, Q1)} ÷ ${pn(xt.s, Q1)} ＝ ${rs < 0 ? MINUS + '1' : '+1'}`;
      cur = fq(rs, 1, 1);
      push(
        g,
        { L: [nx], R: [cur] },
        '符号をまとめる',
        `符号だけ計算：${calc}。${rs < 0 ? '− を分数の前に出す' : '＋ なので符号は書かない'}`,
        { merges: rs < 0 ? { [fid + 's']: [bt.id + 'u', kid + 'u'] } : {} },
        { kind: 'sign', ns: bt.s, ds: xt.s, rs, calc },
      );
    }
    const g2 = gcd(n.n, d.n);
    if (n.n === 0) {
      const nt = tN(Q0);
      push(g, { L: [nx], R: [nt] }, 'わり算をする', '0 をどんな数でわっても 0', { merges: { [nt.id]: [bt.id] } }, { kind: 'zero' });
    } else if (g2 > 1) {
      const nn = Q(n.n / g2),
        dd = Q(d.n / g2);
      const st = clone(cur);
      st.n.memo = nn;
      st.d.memo = dd;
      push(g, { L: [nx], R: [st] }, `${g2}で約分`, `分子と分母を ${g2} でわる`, {}, null, true);
      const nt = tN(res);
      const desc = `${pq(n)} ÷ ${g2} ＝ ${pq(nn)}、${pq(d)} ÷ ${g2} ＝ ${pq(dd)}` + (dd.n === 1 ? '。分母が 1 なので分子だけを書く' : '');
      push(
        g,
        { L: [nx], R: [nt] },
        '約分する',
        desc,
        { merges: { [nt.id]: [bt.id + 'r', kid + 'r', fid + 's'] } },
        { kind: 'reduce', n, d, g: g2, nn, dd, rs: res.n < 0 ? -1 : 1 },
      );
    } else if (d.n === 1) {
      const nt = tN(res);
      push(g, { L: [nx], R: [nt] }, '分母の1をはずす', '分母が 1 の分数は、分子と同じ', { merges: { [nt.id]: [bt.id, fid + 's'] } }, { kind: 'unit' });
    }
  }
  return { S, G, res: { x: res } };
}
