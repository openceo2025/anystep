/* 帯の図：等式の左辺と右辺を、同じ長さの帯で見せる。
 *
 * 左の線が 0。＋の項は右へ、−の項は左へもどる帯。左辺と右辺は、いつも同じ所で終わる（点線）。
 *   移項　　… 帯が、反対の辺へうつって、向きが逆になる
 *   ×2　　 … どちらの帯も、2倍の長さになる
 *   ÷3　　 … どちらの帯も、3つに切って、1つ分だけを残す
 * 文字の値は分からないので、図をかくために「たとえば」の長さを1組だけ決める（図は、その長さでかいた見本）。 */
import { at, boxAt as box, paper, PW } from '../../figure/chart.ts';
import { seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { mHeight, mWidth, mx, plain } from '../../math/m.ts';
import { eqMx, hasT, lettersOf, mulVal, sideMx, sideVal, tmMx, tmVal, type Env, type Mul, type Side, type Tm } from './core.ts';
import { trial, type Phase, type Shot, type SolveOpt, type Stage } from './solve.ts';

const X0 = 44,
  X1 = PW - 12,
  LH = 34,
  TOP = 24,
  GAP = 16;

/** 1本の帯 */
interface Bar {
  id: string;
  v: string;
  a: number;
  b: number;
  lane: number;
  pen: Pen;
  /** 左へもどる帯 */
  back: boolean;
  /** 何等分の線を引くか */
  cut?: number;
}
const penOf = (t: Tm, v: string): Pen => (hasT(t, v) ? 'a' : 'b');

/** 片方の辺 → 帯のならび */
function barsOf(s: Side, v: string, env: Env, side: 'L' | 'R'): Bar[] {
  if (s.dn) {
    const x = sideVal(s, env);
    return [{ id: `net${side}`, v: sideMx(s), a: 0, b: x, lane: 0, pen: 'b', back: x < 0 }];
  }
  const out: Bar[] = [];
  let p = 0,
    lane = 0,
    dir = 0;
  const put = (id: string, label: string, x: number, pen: Pen): void => {
    const d = Math.sign(x);
    if (dir && d !== dir) lane++;
    dir = d;
    out.push({ id, v: label, a: p, b: p + x, lane, pen, back: d < 0 });
    p += x;
  };
  for (const t of s.ts) {
    const g = t.up.length === 1 && t.up[0].k === 'g' && !t.dn.length && t.c.d === 1 && t.c.n > 0 && t.c.n <= 4 ? t.up[0] : null;
    if (g && g.ts.every((x) => tmVal(x, env) > 0)) {
      /* 2(a+b) は、a と b の帯が2組。1組めは、かっこをはずしたあとの a・b と同じ部品にする */
      for (let i = 0; i < t.c.n; i++) for (const x of g.ts) put(i ? `${x.id}_${i}` : x.id, tmMx(x), tmVal(x, env), penOf(x, v));
    } else put(t.id, tmMx(t), tmVal(t, env), penOf(t, v));
  }
  return out;
}
const span = (bs: readonly Bar[]): [number, number] => [Math.min(0, ...bs.map((b) => Math.min(b.a, b.b))), Math.max(0, ...bs.map((b) => Math.max(b.a, b.b)))];
const lab = (v: string): number => (mWidth(mx(v)) + 0.3) * 14;

/** 文字に、図のための長さを入れる。どの手でも帯が見える大きさになる組をさがす */
interface Zoom {
  env: Env;
  /** 図の倍率と、左はしの値。分母をはらう前とあとで、変えることがある */
  z: { k: number; lo: number }[];
  /** 帯の段の数（−の帯があれば 2 段） */
  lanes: number;
}
function lengths(log: readonly Stage[], v: string, marks: readonly Phase[], fix: Env): Zoom | null {
  const free = lettersOf([log[0].L, log[0].R]).filter((x) => x !== v && x !== 'π');
  if (free.length > 4) return null;
  const last = log[log.length - 1].R;
  const pool = free.length <= 1 ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20, 30, 0.5, 1.5, 0.05, 0.08, 0.1, 0.15, 0.2, 0.3, 0.4, 0.7] : free.length === 2 ? [1, 2, 3, 4, 5, 6, 8, 10, 14] : free.length === 3 ? [1, 2, 3, 4, 6, 9] : [1, 2, 3, 5];
  let best: (Zoom & { score: number }) | null = null;
  /* それぞれの行が、何番めの倍率を使うか */
  let c0 = 0;
  const parts = log.map((s, i) => (i && marks.includes(s.ph) ? ++c0 : c0));
  const go = (i: number, env: Env): void => {
    if (i < free.length) {
      for (const x of free[i] in fix ? [fix[free[i]]] : pool) go(i + 1, { ...env, [free[i]]: x });
      return;
    }
    const t = sideVal(last, env);
    if (!(t > 0) || !Number.isFinite(t) || t > 60) return;
    const e = { ...env, [v]: t };
    const bars = log.map((s) => [barsOf(s.L, v, e, 'L'), barsOf(s.R, v, e, 'R')] as const);
    if (bars.some(([l, r]) => [...l, ...r].some((b) => b.lane > 1 || !Number.isFinite(b.b) || Math.abs(b.b - b.a) < 1e-9))) return;
    if (log.some((s) => Math.abs(sideVal(s.L, e)) < 1e-9)) return;
    const sp = bars.map(([l, r]) => span([...l, ...r]));
    const z = Array.from({ length: c0 + 1 }, (_, n) => {
      const mine = sp.filter((_, i) => parts[i] === n);
      const lo = Math.min(...mine.map((x) => x[0])),
        hi = Math.max(...mine.map((x) => x[1]));
      return { k: (X1 - X0) / (hi - lo), lo };
    });
    let worst = 9;
    bars.forEach(([l, r], i) =>
      [l, r].forEach((side) =>
        side.forEach((b) => {
          const w = Math.abs(b.b - b.a) * z[parts[i]].k;
          /* 帯が1本だけなら、文字は帯の右に出せる */
          const need = side.length === 1 ? 12 : lab(b.v);
          worst = Math.min(worst, w / need);
        }),
      ),
    );
    /* 帯どうしの長さの差が大きすぎない組をえらぶ。同じ長さの帯は、同じ数だと思ってしまうので、さける */
    const eq = new Set(Object.values(e).map((x) => x.toFixed(3))).size < Object.keys(e).length ? 0.25 : 0;
    /* 左辺の全体が − になる組（左へのびる帯）は、できるだけさける */
    const minus = log.filter((s) => sideVal(s.L, e) < 0).length ? 0.7 : 0;
    const score = Math.min(worst, 1.8) - minus - eq - (Number.isInteger(t) ? 0 : 0.05);
    if (worst >= 1 && (!best || score > best.score)) best = { env: e, score, z, lanes: Math.max(...bars.flatMap(([l, r]) => [...l, ...r].map((b) => b.lane))) + 1 };
  };
  go(0, {});
  return best as Zoom | null;
}

/** 帯の図を作る人。作れない式（帯が細くなりすぎる・分母に文字がある、など）なら null */
export function stripFor(L: Side, R: Side, v: string, o: SolveOpt = {}, fix: Env = {}): ((s: Stage) => Shot) | null {
  const { log } = trial(L, R, v, o);
  const first: Stage = { ph: 'start', L, R };
  const all = [first, ...log];
  if (all.some((s) => [...s.L.ts, ...s.R.ts].some((t) => t.up.some((f) => f.k === 'v' && f.n > 1)))) return null;
  /* 分母をはらうと、帯が何倍にものびる。1つの倍率で入らないときは、はらう前とあとで、図の倍率を変える */
  /* わったあとも同じで、1つ分が小さすぎるときは、1つ分を大きくしてかく */
  let got: Zoom | null = null,
    marks: readonly Phase[] = [];
  for (const m of [[], ['mul'], ['div', 'cut'], ['mul', 'div', 'cut']] as Phase[][]) {
    if (m.length && !log.some((s) => m.includes(s.ph))) continue;
    got = lengths(all, v, m, fix);
    marks = m;
    if (got) break;
  }
  if (!got) return null;
  const { env, z, lanes } = got;
  let n = 0;
  return (s) => {
    if (s.ph === 'start') n = 0;
    const two = marks.includes(s.ph);
    if (two) n = Math.min(n + 1, z.length - 1);
    return { fig: scene(s, v, env, z[n].k, z[n].lo, lanes, two) };
  };
}

function scene(s: Stage, v: string, env: Env, k: number, lo: number, lanes: number, two: boolean): Scene {
  const px = (x: number): number => X0 + (x - lo) * k;
  const Ls = barsOf(s.L, v, env, 'L'),
    Rs = barsOf(s.R, v, env, 'R');
  const val = sideVal(s.L, env),
    end = px(val);
  const yL = TOP,
    yR = TOP + lanes * LH + GAP,
    H = yR + lanes * LH + 14;
  const pieces = s.by ? mulVal(s.by, env) : 0;
  const cut = (s.ph === 'divA' || s.ph === 'cutA') && Number.isInteger(pieces) && pieces > 1 && pieces <= 8 ? pieces : 0;
  const els: El[] = [
    seg('zero', at(px(0), TOP - 8), at(px(0), H - 10), { w: 1.6, pen: 'g', enter: 'none' }),
    seg('goal', at(end, TOP - 8), at(end, H - 10), { w: 2, pen: 'e', dash: true, enter: 'none' }),
    txt('nl', at(4, yL + LH / 2), `"${s.names?.l ?? '左辺'}"`, { size: 13, anchor: 'l', pen: 'g', enter: 'none' }),
    txt('nr', at(4, yR + LH / 2), `"${s.names?.r ?? '右辺'}"`, { size: 13, anchor: 'l', pen: 'g', enter: 'none' }),
  ];
  /* 点線や切る線に、文字が重ならない所をさがす。まん中がよければ、まん中 */
  const walls = [end, px(0), ...Array.from({ length: Math.max(0, cut - 1) }, (_, i) => px(0) + ((end - px(0)) / cut) * (i + 1))];
  const spot = (x: number, w: number, lw: number, cut: number | undefined): { c: number; ok: boolean } => {
    let best = x + w / 2,
      far = -1;
    /* 切り分けるときは、残す1つ分（左はし）の中に、もとの長さの名前が入らないように、右が分からさがす */
    for (const f of cut ? [0.62, 0.7, 0.8, 0.88, 0.5, 0.56, 0.75, 0.93] : [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.12, 0.88]) {
      const c = x + w * f;
      if ((cut || f !== 0.5) && (c - lw / 2 < x + 1 || c + lw / 2 > x + w - 1)) continue;
      const d = Math.min(lw / 2 + 5, ...walls.map((u) => Math.abs(u - c)));
      if (d > far + 0.5) [best, far] = [c, d];
    }
    return { c: best, ok: far >= lw / 2 };
  };
  const draw = (bs: readonly Bar[], y0: number, isL: boolean): void => {
    bs.forEach((b) => {
      const x = px(Math.min(b.a, b.b)),
        w = Math.abs(b.b - b.a) * k,
        y = y0 + b.lane * (LH + 1);
      const hot = (isL && b.pen === 'a' && ['role', 'div', 'red', 'cut', 'factor'].includes(s.ph)) || (s.ph === 'end' && isL);
      els.push(box(b.id, x + 1, y + 2, Math.max(3, w - 2), LH - 5, { pen: b.pen, fill: b.back ? 0.06 : 0.24, dash: b.back, w: 1.6, hot }));
      if (b.back) els.push(seg(`${b.id}-ar`, at(x + w - 5, y + LH - 7), at(x + 5, y + LH - 7), { ends: '>', w: 1.4, pen: b.pen }));
      const lw = lab(b.v),
        tall = mHeight(mx(b.v)) > 1.5;
      const size = tall ? 13 : 15;
      /* 右へもどる点線の帯は、切り分けないので、名前をまん中のままにする */
      const sp = spot(x, w, lw * (size / 14), b.back ? undefined : (cut as number | undefined));
      /* 切る線にどうしても重なる名前は、帯の右へ、右に入らなければ帯の下へ出す */
      const fit = x + w + 10 + lw * (size / 14) < PW,
        clash = !!cut && !sp.ok && bs.length === 1 && b.lane === 0;
      const under = clash && !fit && !tall;
      const inside = !under && ((lw * (size / 14) <= w && !(clash && fit)) || bs.length > 1);
      /* 右へ出すとわくからはみ出す名前（長さが − の帯など）は、帯の左へ */
      const left = !inside && !under && !fit && x - 6 - lw * (size / 14) > 40;
      els.push(txt(`${b.id}-t`, left ? at(x - 6, y + LH / 2 - 1) : under ? at(x + w / 2, y + LH + (lanes > 1 ? 13 : 9)) : inside ? at(sp.c, y + LH / 2 - (b.back ? 3 : 1)) : at(x + w + 6, y + LH / 2 - 1), b.v, { size: b.back && tall ? 12 : size, pen: b.pen, anchor: left ? 'r' : inside || under ? 'c' : 'l', ...(inside || under ? {} : { box: true }) }));
    });
    if (cut) {
      /* 同じ数に切り分ける線と、残す1つ分 */
      const w = (end - px(0)) / cut;
      for (let i = 1; i < cut; i++) els.push(seg(`c${isL ? 'l' : 'r'}${i}`, at(px(0) + w * i, y0 - 3), at(px(0) + w * i, y0 + LH + 1), { w: 2.2, pen: 'e', dash: false }));
      els.push(box(`one${isL ? 'l' : 'r'}`, Math.min(px(0), px(0) + w) + 1, y0 + 1, Math.abs(w) - 2, LH - 3, { pen: 'e', w: 2.6, hot: true }));
    }
  };
  draw(Ls, yL, true);
  draw(Rs, yR, false);
  const say = s.names?.say ?? cap(s.ph, cut, s.by, two),
    half = Math.min(PW / 2, Math.max(96, say.length * 6.4 + 6));
  els.push(txt('same', at(Math.min(Math.max((px(0) + end) / 2, half), PW - half), 8), `"${say}"`, { size: 12.5, pen: 'g', enter: 'none' }));
  return paper(els, H, s.names?.alt ?? `左辺と右辺を、同じ長さの帯で表した図。${plain(eqMx(s.L, s.R))}`);
}
function cap(ph: Phase, cut: number, by?: Mul, two?: boolean): string {
  if (cut) return `どちらも、${cut}つに分けて、1つ分`;
  if (ph === 'mul' && by) return by.up.length ? 'どちらも、同じ倍' : `どちらも、${by.n}倍${two ? '（図は、ちぢめてかいた）' : ''}`;
  if (two) return '1つ分を、大きくしてかいた図';
  return '左辺と右辺は、同じ長さ';
}
