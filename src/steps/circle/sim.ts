/* 円と相似：長さを求める（sim 交わる弦・simo 円の外で交わる・simh 直径と垂線・simd 直径への垂線・simb 角の二等分線）。
 * どれも「等しい角を2組 → 相似 → 比 → 方程式」の順で解く。 */
import { fitFn } from '../../figure/anglefig.ts';
import { circumcenter, dist, foot, meet } from '../../figure/geom.ts';
import { poly, txt } from '../../figure/scene.ts';
import { LinEq } from '../../kit/algebra.ts';
import { figOf, lerpP, segOf, wOf, type AngSpec, type El, type Geo, type LineSpec, type P2, type Scene, type ShowOpt } from './ring.ts';
import { G_SIM, M, Q, UserError, cm, mx, num, numField, qadd, qdiv, qmul, qsub, rLen, tx, type Pen, type Rat, type Sub } from './base.ts';
import { choose, eq, rOpt, say, steps, until, vals, why, type KitSolution, type Quiz, type Why } from './kitx.ts';
import { whyDia, whySame } from './whys.ts';

/** 長さを書く辺：[辺, 書く文字, 色, その文字を置かないがわの点, 辺の上のどこに置くか（0〜1）]。
 *  点の名前のかわりに 'up'・'down'・'top' と書くと、図のすみに「PB＝14cm」のように書く（とちゅうに点がある、長い辺） */
type Len = readonly [string, string, Pen, string, number?];
const CORNER: Record<string, P2> = { up: [70, 222], down: [70, 26], top: [282, 228] };
interface Job {
  g: Geo;
  /** 相似な三角形（対応する順） */
  t: readonly [string, string];
  /** 等しい角2組（[1つめの三角形の角, 2つめの角]）と、その言い方 */
  a: readonly [AngPair, AngPair];
  /** 分かっている長さ・求める長さ x */
  lens: readonly Len[];
  /** 求める辺 */
  x: string;
}
interface AngPair {
  p: readonly [string, string];
  /** 答案の1行（rich） */
  line: string;
  label: string;
  desc: string;
  arc?: ShowOpt['arc'];
  quiz: Quiz[];
  why: Why;
  right?: boolean;
  /** この組を言う前に、もう1手いるとき（1手で2つのことを言わないように分ける）。p[0] と k が等しい、と言う手 */
  pre?: { k: string; line: string; label: string; desc: string; arc?: ShowOpt['arc']; quiz: Quiz[]; why: Why };
}
const ANG = '●○';
/** 線分 a–b が、c を中心とする横 w・縦 h の四角にかかるか */
const hits = (a: P2, b: P2, c: P2, w: number, h: number): boolean => {
  for (let i = 0; i <= 24; i++) {
    const p = lerpP(a, b, i / 24);
    if (Math.abs(p[0] - c[0]) < w / 2 && Math.abs(p[1] - c[1]) < h / 2) return true;
  }
  return false;
};
const SPOT = new WeakMap<Geo, Map<string, P2>>();
/** 長さの文字の置き場所。ほかの長さ・点の名前・線と重ならない所を、近い順にさがす（コマが進んでも動かないように、図ごとに1回だけ決める） */
function spots(j: Job): Map<string, P2> {
  const old = SPOT.get(j.g);
  if (old) return old;
  const P = j.g.P,
    out = new Map<string, P2>();
  const W = 46,
    Hh = 17;
  const taken: P2[] = j.lens.flatMap(([, , , from]) => (CORNER[from] ? [CORNER[from]] : []));
  for (const [s, , , from, off] of j.lens) {
    if (CORNER[from]) continue;
    const a = P[s[0]],
      b = P[s[1]],
      h = foot(P[from], a, b),
      d = dist(P[from], h) || 1;
    const base: P2 = [(h[0] - P[from][0]) / d, (h[1] - P[from][1]) / d];
    let best: P2 | null = null,
      cost = Infinity;
    [off ?? 0.5, 0.5, 0.62, 0.38, 0.72, 0.28].forEach((t, i) => {
      for (const sg of [1, -1]) {
        const m = lerpP(a, b, t),
          u: P2 = [base[0] * sg, base[1] * sg];
        /* 円と弦のすきまがせまいときは、円の外に書く */
        const gap = j.g.R - dist(j.g.O, m),
          far = (m[0] - j.g.O[0]) * u[0] + (m[1] - j.g.O[1]) * u[1] > 0;
        const k = !j.g.bare && far && gap < 32 && gap > -1 ? gap + 13 + Math.abs(u[0]) * 8 : 13 * (1 + Math.abs(u[0]) * 0.55);
        const c: P2 = [m[0] + u[0] * k, m[1] + u[1] * k];
        let v = i * 0.6 + (sg < 0 ? 1.5 : 0);
        for (const q of taken) if (Math.abs(q[0] - c[0]) < W && Math.abs(q[1] - c[1]) < Hh) v += 20;
        for (const n of j.g.names) {
          const w: P2 = n.from ? lerpP(n.p, n.from, -13 / (dist(n.p, n.from) || 1)) : n.p;
          if (Math.abs(w[0] - c[0]) < W / 2 + 6 && Math.abs(w[1] - c[1]) < Hh / 2 + 8) v += 8;
        }
        for (const l of j.g.lines) if (l.id !== s && l.id !== s[1] + s[0] && hits(l.a, l.b, c, 30, 12)) v += 4;
        if (c[0] < W / 2 + 2 || c[0] > 341 - W / 2 || c[1] < 10 || c[1] > j.g.h - 10) v += 30;
        if (v < cost) {
          cost = v;
          best = c;
        }
      }
    });
    out.set(s, best!);
    taken.push(best!);
  }
  SPOT.set(j.g, out);
  return out;
}
function simFig(j: Job, st: { n?: number; tri?: boolean; hot?: number; arc?: ShowOpt['arc']; x?: string; blank?: boolean; bold?: readonly string[]; lab?: Record<string, string>; pre?: number }, prev?: Scene | null): Scene {
  const angs: AngSpec[] = [];
  j.a.slice(0, st.n ?? 0).forEach((a, i) =>
    a.p.forEach((k, m) => {
      if (m && a.p[0] === a.p[1]) return;
      angs.push({ id: `g${i}${m}`, w: wOf(j.g, k), v: a.right ? '' : ANG[i], pen: i ? 'c' : 'd', ...(a.right ? { right: true } : {}), ...(st.hot === i ? { hot: true } : {}) });
    }),
  );
  /* とちゅうで使う、3つめの角 */
  const pre = st.pre === undefined ? undefined : j.a[st.pre];
  if (pre?.pre) {
    if (!angs.length) angs.push({ id: 'g00', w: wOf(j.g, pre.p[0]), v: ANG[st.pre!], pen: 'd', hot: true });
    angs.push({ id: 'gx', w: wOf(j.g, pre.pre.k), v: ANG[st.pre!], pen: 'd', hot: true });
  }
  const P = j.g.P;
  let i = 0;
  const els: El[] = [
    ...(st.tri ? j.t.map((t, k) => poly(`t${k}`, [...t].map((n) => P[n]), { pen: k ? 'b' : 'a', fill: 0.16, line: false, enter: 'fade' })) : []),
    ...j.lens.map(([s, v, pen, from]): El => {
      const t = st.lab?.[s] ?? (s === j.x ? (st.x ?? "x'cm'") : st.blank && v !== '？' ? `"${'①②③④'[i++]}"'cm'` : v);
      if (CORNER[from]) return txt(`len${s}`, CORNER[from], `${s}=${t}`, { pen: s === j.x ? 'e' : pen, size: 14.5, bold: true });
      return txt(`len${s}`, spots(j).get(s)!, t, { pen: s === j.x ? 'e' : pen, size: 14.5, bold: true });
    }),
  ];
  const lines: LineSpec[] = (st.bold ?? []).filter((s, k, all) => all.indexOf(s) === k).map((s, k) => segOf(P, s, { pen: k % 2 ? 'b' : 'a', w: 4.4 }));
  return figOf(j.g, angs, { els, lines, arc: st.arc, alt: j.g.alt }, prev);
}
/** 三角形の名前を、対応する順をくずしてならべたもの */
const swap = (t: string): string => t[0] + t[2] + t[1];
interface Plan {
  /** 始めの1文 */
  desc: string;
  /** 対応する辺2組 [1つめの三角形の辺, 2つめの辺]。値も（求める辺は null） */
  r: readonly [readonly [string, string], readonly [string, string]];
  v: Record<string, Rat | null>;
  /** x のあとに、もう1手（全体から一部をひくなど） */
  after?: (b: ReturnType<typeof steps>, x: Rat, up: (st: Parameters<typeof simFig>[1]) => { fig: Scene }) => void;
  answer: (x: Rat) => string;
  check: (x: Rat) => string;
  goal: string;
}
function simSolve(j: Job, p: Plan, first: Scene): KitSolution {
  const b = steps();
  let f = first;
  const up = (st: Parameters<typeof simFig>[1]): { fig: Scene } => ({ fig: (f = simFig(j, st, f)) });
  const [t1, t2] = j.t;
  b.start(say(`長さをふくむ **2つの三角形** をさがす`), { label: '問題の図', goal: p.goal, desc: p.desc, fig: f });
  b.add(say(`$#a{△${t1}}$ と $#b{△${t2}}$ をくらべる`), {
    label: '見くらべる三角形',
    goal: '相似になりそうな三角形を見つける',
    desc: '分かっている長さと、求める長さが、この2つの三角形の辺にそろっている',
    ...up({ tri: true }),
    why: why('どうやって、2つの三角形を見つけるの？', '**長さが分かっている辺** と **求める辺** をなぞって、それをふくむ三角形をさがす。', [{ fig: simFig(j, { tri: true }) }], '円の中では、円周角が等しいので、相似な三角形ができやすい。'),
  });
  j.a.forEach((a, i) => {
    const goal = `等しい角の組を見つける（${i + 1}組め）`;
    if (a.pre) b.add(say(a.pre.line), { label: a.pre.label, goal, desc: a.pre.desc, quiz: a.pre.quiz, why: a.pre.why, ...up({ tri: true, n: i, pre: i, arc: a.pre.arc }) });
    b.add(say(`${a.line} …${'①②'[i]}`), { label: a.label, goal, desc: a.desc, quiz: a.quiz, why: a.why, ...up({ tri: true, n: i + 1, hot: i, arc: a.arc, ...(a.pre ? { pre: i } : {}) }) });
  });
  b.add([say('①、②より、**2組の角がそれぞれ等しい** から'), eq(`△${t1}`, `△${t2}`, '∽')], {
    label: '相似と言う',
    goal: '相似条件を使う',
    desc: '等しい角の頂点が、同じ順になるように書く',
    quiz: choose('正しく書いた式は？', `$△${t1}∽△${t2}$`, [[`$△${t1}∽△${swap(t2)}$`, `$∠${t1[1]}$ と等しい角は、どの頂点かな？ 同じ場所に書こう`], [`$△${t1}≡△${t2}$`, '形は同じだけれど、大きさは同じとは、かぎらないよ']]),
    why: why('なぜ、2組の角だけでいいの？', '三角形の内角の和は $180°$。2組が等しければ、**残りの1組も等しい**。形が同じなので、相似になる。', [{ fig: simFig(j, { tri: true, n: 2 }) }], '対応する頂点の順に書いておくと、あとで辺の比をまちがえない。'),
    ...up({ tri: true, n: 2 }),
  });
  const [[a1, a2], [b1, b2]] = p.r;
  const val = (s: string): string => (p.v[s] ? mx(p.v[s]!) : 'x');
  b.group({
    label: '辺の比を書く',
    goal: '対応する辺の比で、式を作る',
    desc: '相似な図形では、対応する辺の比は、どれも等しい',
    quiz: choose(`$${a1}:${a2}$ と等しい比は？`, `$${b1}:${b2}$`, [[`$${b2}:${b1}$`, `順をそろえよう。左が $△${t1}$、右が $△${t2}$ の辺だよ`], [b1 === a2 ? `$${a1}:${b2}$` : `$${b1}:${a2}$`, '対応する辺どうしで、比を作ろう']]),
  });
  b.step(eq(`#a{${a1}}:#b{${a2}}`, `#a{${b1}}:#b{${b2}}`), { label: '対応する辺', desc: `$△${t1}∽△${t2}$ の、**同じ場所の文字** を見て辺を組にする`, why: why('対応する辺は、どう見つけるの？', '相似の式の、**同じ場所の文字** をひろう。図の向きを見て決めると、まちがえやすい。', [{ lines: [say(`$△#a{${t1}}$ の $${a1}$ ↔ $△#b{${t2}}$ の $${a2}$`), say(`$△#a{${t1}}$ の $${b1}$ ↔ $△#b{${t2}}$ の $${b2}$`)] }], '等しい角の **向かい側** にある辺どうしが、対応する。'), ...up({ tri: true, n: 2, bold: [a1, a2, b1, b2].map((s) => (j.g.lines.some((l) => l.id === s) ? s : j.lens.find((l) => [...l[0]].sort().join() === [...s].sort().join())?.[0] ?? s)) }) });
  b.step(eq(`${val(a1)}:${val(a2)}`, `${val(b1)}:${val(b2)}`), { label: '長さを入れる', desc: `求める長さ $${j.x}$ を $x'cm'$ とする`, ...up({ tri: true, n: 2 }) });
  /* 外側の積 a1×b2、内側の積 a2×b1 */
  const pr = (s: string, t: string): string => (p.v[s] && p.v[t] ? mx(qmul(p.v[s]!, p.v[t]!)) : `${mx((p.v[s] ?? p.v[t])!)}x`);
  const pre = (s: string, t: string): string => `${val(s)}×${val(t)}`;
  const outX = !p.v[a1] || !p.v[b2];
  const [l1, l2, r1, r2] = outX ? [a1, b2, a2, b1] : [a2, b1, a1, b2];
  b.add(eq(pre(l1, l2), pre(r1, r2)), { label: '比の性質を使う', goal: '比の式を、方程式にする', desc: '$a:b=c:d$ のとき、**外側の積と内側の積は等しい**', quiz: choose('正しい式は？', M(`${pre(l1, l2)}=${pre(r1, r2)}`), [[M(`${val(a1)}×${val(a2)}=${val(b1)}×${val(b2)}`), 'かけるのは、外側どうしと、内側どうしだよ'], [M(`${val(a1)}×${val(b1)}=${val(a2)}×${val(b2)}`), '$a:b=c:d$ の外側は $a$ と $d$、内側は $b$ と $c$ だよ']]), ...up({ tri: true, n: 2 }) });
  const E = new LinEq(pr(l1, l2), pr(r1, r2));
  const x = E.root!;
  E.solve(b, { fold: true, goal: '方程式を解いて、x を求める', quiz: false, fig: (d) => up(d ? { x: cm(x) } : { tri: true, n: 2 }) });
  p.after?.(b, x, up);
  return b.done({ answer: p.answer(x), check: p.check(x), doneGoal: '長さが分かった！' });
}

/** 点の場所（どんな大きさでもよい）から、円のある図を作る */
function circGeo(raw: Record<string, P2>, on: string, segs: string, alt: string, o: { box?: string; names?: Record<string, P2>; O?: boolean; room?: number } = {}): Geo {
  const O = circumcenter(raw[on[0]], raw[on[1]], raw[on[2]]),
    R = dist(O, raw[on[0]]);
  const f = fitFn([[O[0] - R, O[1]], [O[0] + R, O[1]], [O[0], O[1] - R], [O[0], O[1] + R], ...[...(o.box ?? '')].map((k) => raw[k])], { x0: 34, y0: 26, x1: 309, y1: 222 }, 98);
  const P = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, f(v)]));
  const c = f(O);
  return { h: 248, O: c, R: dist(c, P[on[0]]), P, o: !!o.O, lines: segs.split(' ').map((s) => segOf(P, s)), names: [...Object.entries(P).map(([v, p]) => ({ p, v, ...(on.includes(v) ? { from: c } : o.names?.[v] ? { from: f(o.names[v]) } : {}) })), ...(o.O ? [{ p: c, v: 'O' }] : [])], alt };
}
const at = (len: number, deg: number): P2 => [len * Math.cos((deg * Math.PI) / 180), len * Math.sin((deg * Math.PI) / 180)];
const inscQ = (k: string, ok: string, ng: [string, string][]): Quiz[] => choose(`$∠${k}$ と等しい角は？`, `$∠${ok}$`, ng);
const vertPair = (a: string, b: string, note = ''): AngPair => ({ p: [a, b], line: `対頂角は等しいから、$∠${a}=∠${b}$`, label: '対頂角', desc: `2本の直線が交わってできる、向かい合った角は等しい${note}`, quiz: choose(`もう1組、等しいと言える角は？`, `$∠${a}=∠${b}$（対頂角）`, [[`$∠${a[1]}${a[0]}${a[2]}=∠${b[1]}${b[2]}${b[0]}$（錯角）`, '錯角が等しいと言えるのは、2直線が **平行** なときだけだよ'], ['$90°$ の角', '直角だとは、どこにも書いていないよ']]), why: why('なぜ、対頂角は等しいの？', 'となりの角とたすと、どちらも $180°$（一直線）になるから。', [{ lines: [eq('"角ア"+"となり"', '180°'), eq('"角イ"+"となり"', '180°')], note: '同じ角とたして $180°$ なので、角アと角イは等しい' }]) });

/* ================= 円の中で交わる弦 ================= */

interface SimP {
  w: 'pd' | 'db';
  a: Rat;
  b: Rat;
  c: Rat;
}
/** pd：PA、PB、PC → PD。db：PA、PD、AC → DB */
function simPts(p: SimP): { raw: Record<string, P2>; c: number } | null {
  const [a, b, c] = [p.a, p.b, p.c].map(num);
  const mk = (pa: number, pb: number, pc: number, pd: number, th: number): Record<string, P2> => ({ P: [0, 0], A: at(pa, 180), B: at(pb, 0), C: at(pc, 180 + th), D: at(pd, th) });
  if (p.w === 'pd') return { raw: mk(a, b, c, (a * b) / c, 72), c };
  let best: { raw: Record<string, P2>; c: number; e: number } | null = null;
  for (const th of [70, 60, 80, 50, 90, 100, 45, 110]) {
    const cs = Math.cos((th * Math.PI) / 180),
      disc = a * a * cs * cs - (a * a - c * c);
    if (disc < 0) continue;
    const pc = a * cs + Math.sqrt(disc);
    if (pc <= 0) continue;
    /* PC:PB = PA:PD */
    const pb = (pc * b) / a,
      L = [a, pb, pc, b],
      e = Math.max(...L) / Math.min(...L);
    if (!best || e < best.e - 0.4) best = { raw: mk(a, pb, pc, b, th), c: pc, e };
  }
  return best;
}
const simOk = (raw: Record<string, P2>, on: string, k = 0.17): boolean => {
  const O = circumcenter(raw[on[0]], raw[on[1]], raw[on[2]]),
    R = dist(O, raw[on[0]]);
  const ks = Object.keys(raw);
  return ks.every((u, i) => ks.slice(i + 1).every((v) => dist(raw[u], raw[v]) > R * k * 2));
};
function simJob(p: SimP): Job {
  const { raw } = simPts(p)!;
  const g = circGeo(raw, 'ACBD', 'AB CD AC DB', '円の中で、弦 AB と弦 CD が点 P で交わる図。A と C、D と B が結んである', { names: { P: [0.4 * raw.C[0] + 0.4 * raw.B[0], 0.4 * raw.C[1] + 0.4 * raw.B[1]] } });
  const v = [p.a, p.b, p.c].map(cm);
  return {
    g,
    t: ['PAC', 'PDB'],
    a: [
      { p: ['PAC', 'PDB'], line: '$#b{⌒{BC}}$ に対する円周角は等しいから、$∠PAC=∠PDB$', label: '同じ弧の円周角', desc: '$∠PAC$ も $∠PDB$ も、$⌒{BC}$ に対する円周角', arc: 'CB', quiz: inscQ('PAC', 'PDB', [['$∠PBD$', '$∠PAC$ の辺は、$B$ と $C$ に届いているよ。$⌒{BC}$ を見る角をさがそう'], ['$∠PCA$', '同じ三角形の、となりの角だね。等しいとは、かぎらないよ']]), why: whySame(Q(40), true) },
      vertPair('APC', 'DPB'),
    ],
    lens: p.w === 'pd' ? [['PA', v[0], 'k', 'C'], ['PB', v[1], 'k', 'D'], ['PC', v[2], 'k', 'A'], ['PD', '', 'e', 'B', 0.64]] : [['PA', v[0], 'k', 'C'], ['PD', v[1], 'k', 'B'], ['AC', v[2], 'k', 'P'], ['DB', '', 'e', 'P']],
    x: p.w === 'pd' ? 'PD' : 'DB',
  };
}
export const sim: Sub<SimP> = {
  kind: {
    k: 'sim',
    name: '円の中で交わる弦',
    group: G_SIM,
    sub: '相似を見つけて、長さを求める',
    form: '円の弦 AB、CD が、点 P で交わっている。\n{a}\n①＝{0} cm、②＝{1} cm、③＝{2} cm',
    f: [numField('①'), numField('②'), numField('③')],
    o: [{ name: '分かっている長さ → 求める長さ', items: [{ v: 'pd', t: 'PA①、PB②、PC③ から PD' }, { v: 'db', t: 'PA①、PD②、AC③ から DB' }] }],
    ex: [vals('sim', [4, 6, 3], ['pd']), vals('sim', [4, 6, 5], ['db']), vals('sim', [6, 5, 4], ['pd'])],
  },
  read(v) {
    const w = rOpt(v, 0, ['pd', 'db'] as const);
    const nm = w === 'pd' ? ['PA', 'PB', 'PC'] : ['PA', 'PD', 'AC'];
    const p = { w, a: rLen(v, 0, nm[0]), b: rLen(v, 1, nm[1]), c: rLen(v, 2, nm[2]) };
    const s = simPts(p);
    if (!s) throw new UserError('AC が短すぎて、三角形 PAC をかけません。AC を、PA に近い長さか、それより長くしてください');
    if (!simOk(s.raw, 'ACBD')) throw new UserError('長さのちがいが大きすぎて、図に文字が入りません。3つの長さを、もう少し近づけてください');
    return p;
  },
  fig: (p, blank) => simFig(simJob(p), { blank }),
  text: (p) => (p.w === 'pd' ? `交わる弦：PA＝${tx(p.a)}、PB＝${tx(p.b)}、PC＝${tx(p.c)}cm のとき PD` : `交わる弦：PA＝${tx(p.a)}、PD＝${tx(p.b)}、AC＝${tx(p.c)}cm のとき DB`),
  ask: (p) => ({ text: `円の弦 $AB$ と $CD$ が、点 $P$ で交わっている。\n${p.w === 'pd' ? `$PA=${cm(p.a)}$、$PB=${cm(p.b)}$、$PC=${cm(p.c)}$ のとき、$PD$` : `$PA=${cm(p.a)}$、$PD=${cm(p.b)}$、$AC=${cm(p.c)}$ のとき、$DB$`} の長さを求めよう。` }),
  start: (p) => `${p.w === 'pd' ? 'PD' : 'DB'} の長さを求める`,
  solve(p) {
    const j = simJob(p),
      pd = p.w === 'pd';
    return simSolve(j, {
      goal: sim.start(p),
      desc: '円の中には、**等しい角** がかくれている。まず、相似な三角形を見つけよう',
      r: pd ? [['PA', 'PD'], ['PC', 'PB']] : [['PA', 'PD'], ['AC', 'DB']],
      v: pd ? { PA: p.a, PD: null, PC: p.c, PB: p.b } : { PA: p.a, PD: p.b, AC: p.c, DB: null },
      answer: (x) => `$${j.x}=${cm(x)}$`,
      check: (x) => (pd ? `$PA×PB=${mx(p.a)}×${mx(p.b)}=${mx(qmul(p.a, p.b))}$、$PC×PD=${mx(p.c)}×${mx(x)}=${mx(qmul(p.c, x))}$。2つの積が等しくなっている。` : `$PA:PD=${mx(p.a)}:${mx(p.b)}$、$AC:DB=${mx(p.c)}:${mx(x)}$。どちらも、2つめが1つめの $${mx(qdiv(p.b, p.a))}$ 倍になっている。`),
    }, simFig(j, {}));
  },
  make: (t) =>
    until(() => {
      const w = t.pick(['pd', 'pd', 'db'] as const),
        [a, b, c] = [t.ri(2, 12), t.ri(2, 12), t.ri(2, 12)];
      const x = w === 'pd' ? (a * b) / c : (b * c) / a;
      if (x !== Math.round(x) || x < 2 || x > 16 || new Set([a, b, c, x]).size < 4) return null;
      const s = simPts({ w, a: Q(a), b: Q(b), c: Q(c) });
      return s && simOk(s.raw, 'ACBD', 0.25) ? vals('sim', [a, b, c], [w]) : null;
    }),
};

/* ================= 円の外で交わる ================= */

interface SimOP {
  a: Rat;
  b: Rat;
  c: Rat;
}
function simoPts(p: SimOP): Record<string, P2> | null {
  const [a, b, c] = [p.a, p.b, p.c].map(num),
    d = (a * b) / c;
  if (b <= a || d <= c) return null;
  const th = 38;
  return { P: [0, 0], A: at(a, th / 2), B: at(b, th / 2), C: at(c, -th / 2), D: at(d, -th / 2) };
}
function simoJob(p: SimOP): Job {
  const raw = simoPts(p)!;
  const g = circGeo(raw, 'ABDC', 'PB PD AD CB', '円の外の点 P からひいた2本の直線が、円とそれぞれ A と B、C と D で交わる図。A と D、C と B が結んである', { box: 'P' });
  g.names = g.names.map((n) => (n.v === 'A' ? { ...n, from: g.P.C } : n.v === 'C' ? { ...n, from: g.P.A } : n.v === 'P' ? { ...n, from: g.O } : n));
  return {
    g,
    t: ['PAD', 'PCB'],
    a: [
      { p: ['PDA', 'PBC'], line: '$#b{⌒{AC}}$ に対する円周角は等しいから、$∠PDA=∠PBC$', label: '同じ弧の円周角', desc: '$∠PDA$ も $∠PBC$ も、$⌒{AC}$ に対する円周角', arc: 'AC', quiz: inscQ('PDA', 'PBC', [['$∠PAD$', '同じ三角形の、となりの角だね。$⌒{AC}$ を見る角をさがそう'], ['$∠PCB$', '$∠PCB$ の頂点 $C$ は、$⌒{AC}$ のはしだよ']]), why: whySame(Q(40), true) },
      { p: ['APD', 'APD'], line: '共通な角だから、$∠APD=∠CPB$', label: '共通な角', desc: '$∠P$ は、2つの三角形が **どちらも持っている** 角', quiz: choose('もう1組、等しいと言える角は？', '$∠APD=∠CPB$（共通な角）', [['$∠PAD=∠PCB$（同位角）', '同位角が等しいのは、平行なときだけだよ'], ['$∠ADP=∠PCB$（対頂角）', '対頂角は、2直線が交わる所で向かい合う角だよ']]), why: why('なぜ、共通な角と言えるの？', '$△PAD$ も $△PCB$ も、頂点 $P$ の角は **同じ1つの角**。だから、大きさも同じになる。', [{ text: '重なっている三角形では、共通な角や共通な辺を、まずさがそう。' }]) },
    ],
    lens: [['PA', cm(p.a), 'k', 'D'], ['PB', cm(p.b), 'k', 'up'], ['PC', cm(p.c), 'k', 'B'], ['PD', '', 'e', 'down']],
    x: 'PD',
  };
}
export const simo: Sub<SimOP> = {
  kind: {
    k: 'simo',
    name: '円の外で交わる直線',
    group: G_SIM,
    sub: '重なった三角形の相似を使う',
    form: '円の外の点 P からひいた2本の直線が、円と\nA、B と C、D で交わる（P に近いほうが A、C）。\nPA＝{0} cm、PB＝{1} cm、PC＝{2} cm のとき、\nPD の長さは？',
    f: [numField('PA'), numField('PB'), numField('PC')],
    ex: [vals('simo', [6, 14, 7]), vals('simo', [5, 12, 6]), vals('simo', [8, 15, 6])],
  },
  read(v) {
    const p = { a: rLen(v, 0, 'PA'), b: rLen(v, 1, 'PB'), c: rLen(v, 2, 'PC') };
    if (num(p.b) <= num(p.a)) throw new UserError('PB は、PA より長くしてください（A のほうが、P に近い点なので）');
    const [pc, pd] = [num(p.c), (num(p.a) * num(p.b)) / num(p.c)];
    if (Math.abs(pc - pd) < 1e-9) throw new UserError('この長さでは、直線 PC が円に1点でふれて（接線）、C と D が重なってしまいます。PC を、もっと短くしてください');
    const r = simoPts(p);
    if (!r || pd < pc) throw new UserError('PC が長すぎて、D が C より P に近くなります。PC を、もっと短くしてください');
    if (!simOk(r, 'ABDC', 0.16)) throw new UserError('図がつぶれて、文字が入りません。3つの長さを、6、14、7 のような大きさにしてください');
    return p;
  },
  fig: (p, blank) => simFig(simoJob(p), { blank }),
  text: (p) => `円の外で交わる直線：PA＝${tx(p.a)}、PB＝${tx(p.b)}、PC＝${tx(p.c)}cm`,
  ask: (p) => ({ text: `円の外の点 $P$ からひいた2本の直線が、円と点 $A$、$B$ および点 $C$、$D$ で交わっている。\n$PA=${cm(p.a)}$、$PB=${cm(p.b)}$、$PC=${cm(p.c)}$ のとき、$PD$ の長さを求めよう。` }),
  start: () => 'PD の長さを求める',
  solve(p) {
    const j = simoJob(p);
    return simSolve(j, {
      goal: 'PD の長さを求める',
      desc: '$PB$ は $P$ から $B$ まで、$PD$ は $P$ から $D$ までの **全体** の長さ。重なっている三角形をさがそう',
      r: [['PA', 'PC'], ['PD', 'PB']],
      v: { PA: p.a, PC: p.c, PD: null, PB: p.b },
      answer: (x) => `$PD=${cm(x)}$`,
      check: (x) => `$PA×PB=${mx(p.a)}×${mx(p.b)}=${mx(qmul(p.a, p.b))}$、$PC×PD=${mx(p.c)}×${mx(x)}=${mx(qmul(p.c, x))}$。円の外で交わるときも、2つの積は等しい。`,
    }, simFig(j, {}));
  },
  make: (t) =>
    until(() => {
      const a = t.ri(3, 9),
        b = t.ri(a + 4, 20),
        c = t.ri(3, 10),
        x = (a * b) / c;
      if (x !== Math.round(x) || a === c || x === b) return null;
      const r = simoPts({ a: Q(a), b: Q(b), c: Q(c) });
      return r && simOk(r, 'ABDC', 0.24) ? vals('simo', [a, b, c]) : null;
    }),
};

/* ================= 直径と垂線 ================= */

interface SimHP {
  b: Rat;
  c: Rat;
  h: Rat;
}
function simhPts(p: SimHP): Record<string, P2> | null {
  const [ab, ac, h] = [p.b, p.c, p.h].map(num);
  if (h >= Math.min(ab, ac)) return null;
  const bh = Math.sqrt(ab * ab - h * h),
    ch = Math.sqrt(ac * ac - h * h);
  const A: P2 = [0, h],
    B: P2 = [-bh, 0],
    C: P2 = [ch, 0];
  const O = circumcenter(A, B, C);
  return { A, B, C, H: [0, 0], D: [2 * O[0] - A[0], 2 * O[1] - A[1]] };
}
function simhJob(p: SimHP): Job {
  const raw = simhPts(p)!;
  const g = circGeo(raw, 'ABDC', 'AB BC CA AH AD DC', '円 O に内接する三角形 ABC。A から BC へ垂線 AH をひき、直径 AD と、弦 DC をひいた図', { O: true });
  g.names = g.names.map((n) => (n.v === 'H' ? { ...n, from: g.P.A } : n));
  return {
    g,
    t: ['ABH', 'ADC'],
    a: [
      { p: ['ABH', 'ADC'], line: '$#b{⌒{AC}}$ に対する円周角は等しいから、$∠ABH=∠ADC$', label: '同じ弧の円周角', desc: '$∠ABH$（$∠ABC$）も $∠ADC$ も、$⌒{AC}$ に対する円周角', arc: 'CA', quiz: inscQ('ABH', 'ADC', [['$∠ACB$', '$∠ABH$ の辺は、$A$ と $C$ のほうへ出ているよ。$⌒{AC}$ を見る角をさがそう'], ['$∠CAD$', '$∠CAD$ は、$⌒{CD}$ に対する円周角だね']]), why: whySame(Q(50), true) },
      { p: ['AHB', 'ACD'], right: true, line: '$AH⊥BC$ と、半円の弧に対する円周角より、$∠AHB=∠ACD=90°$', label: '2つの直角', desc: '$∠AHB$ は垂線だから $90°$。$∠ACD$ は、**直径 $AD$** に対する円周角だから $90°$', arc: undefined, quiz: choose('$∠ACD$ が $90°$ と言えるのは、なぜ？', '$AD$ が直径だから', [['$AH⊥BC$ だから', 'それは、$∠AHB$ が $90°$ になるわけだよ'], ['図で、直角に見えるから', '見た目ではなく、わけを言おう。$∠ACD$ は、どの弧に対する円周角かな？']]), why: whyDia() },
    ],
    lens: [['AB', cm(p.b), 'k', 'C'], ['AC', cm(p.c), 'k', 'B'], ['AH', cm(p.h), 'k', 'C', 0.66], ['AD', '', 'e', 'top']],
    x: 'AD',
  };
}
export const simh: Sub<SimHP> = {
  kind: {
    k: 'simh',
    name: '直径と垂線の相似',
    group: G_SIM,
    sub: '三角形の高さから、円の直径へ',
    form: '円 O に △ABC が内接し、AH⊥BC、AD は直径。\nAB＝{0} cm、AC＝{1} cm、AH＝{2} cm のとき、\n直径 AD の長さは？',
    f: [numField('AB'), numField('AC'), numField('AH')],
    ex: [vals('simh', [8, 10, 7]), vals('simh', [10, 9, 8]), vals('simh', [6, 8, 5])],
  },
  read(v) {
    const p = { b: rLen(v, 0, 'AB'), c: rLen(v, 1, 'AC'), h: rLen(v, 2, 'AH') };
    const r = simhPts(p);
    if (!r) throw new UserError('AH は、AB と AC のどちらよりも短くしてください（A から BC までの、いちばん短い長さなので）');
    if (Math.abs(num(p.b) - num(p.c)) < 1e-9) throw new UserError('AB と AC が等しいと、AD と AH が重なってしまいます。ちがう長さにしてください');
    const O = circumcenter(r.A, r.B, r.C),
      R = dist(O, r.A);
    if (O[1] < R * 0.08) throw new UserError('∠A が 90° に近いか、それより大きくなって、図がこみ合います。AH を、もっと長くしてください');
    if (!simOk(r, 'ABDC', 0.1)) throw new UserError('図がつぶれて、文字が入りません。AB と AC の長さのちがいを大きくするか、AH を少し短くしてください');
    return p;
  },
  fig: (p, blank) => simFig(simhJob(p), { blank }),
  text: (p) => `直径と垂線：AB＝${tx(p.b)}、AC＝${tx(p.c)}、AH＝${tx(p.h)}cm のとき直径`,
  ask: (p) => ({ text: `円 $O$ に $△ABC$ が内接している。$AH⊥BC$ で、$AD$ は円 $O$ の直径である。\n$AB=${cm(p.b)}$、$AC=${cm(p.c)}$、$AH=${cm(p.h)}$ のとき、直径 $AD$ の長さを求めよう。` }),
  start: () => '直径 AD の長さを求める',
  solve(p) {
    const j = simhJob(p);
    return simSolve(j, {
      goal: '直径 AD の長さを求める',
      desc: '**直径** があるので、直角がもう1つかくれている。$AD$ をふくむ三角形をさがそう',
      r: [['AB', 'AD'], ['AH', 'AC']],
      v: { AB: p.b, AD: null, AH: p.h, AC: p.c },
      answer: (x) => `$AD=${cm(x)}$`,
      check: (x) => `$AB×AC=${mx(p.b)}×${mx(p.c)}=${mx(qmul(p.b, p.c))}$、$AD×AH=${mx(x)}×${mx(p.h)}=${mx(qmul(x, p.h))}$ で等しい。直径は、ほかのどの弦よりも長くなっている。`,
    }, simFig(j, {}));
  },
  make: (t) =>
    until(() => {
      const [b, c, h] = [t.ri(5, 15), t.ri(5, 15), t.ri(4, 12)];
      const x = (b * c) / h;
      if (b === c || h >= Math.min(b, c) || (x * 2) % 1) return null;
      const r = simhPts({ b: Q(b), c: Q(c), h: Q(h) })!,
        O = circumcenter(r.A, r.B, r.C),
        R = dist(O, r.A);
      return O[1] > R * 0.16 && simOk(r, 'ABDC', 0.13) ? vals('simh', [b, c, h]) : null;
    }),
};

/* ================= 直径へひいた垂線 ================= */

interface SimDP {
  a: Rat;
  h: Rat;
}
const simdPts = (p: SimDP): Record<string, P2> => {
  const a = num(p.a),
    h = num(p.h),
    b = (h * h) / a;
  return { A: [0, 0], B: [a + b, 0], C: [a, h], H: [a, 0] };
};
function simdJob(p: SimDP): Job {
  const raw = simdPts(p);
  const f = fitFn([[raw.B[0] / 2, raw.B[0] / 2], raw.A, raw.B, [raw.B[0] / 2, -raw.B[0] / 9]], { x0: 34, y0: 24, x1: 309, y1: 200 }, 400);
  const P = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, f(v)]));
  const O = f([raw.B[0] / 2, 0]),
    R = dist(O, P.A);
  const g: Geo = { h: 216, O, R, P, o: false, bare: true, back: [{ k: 'arc', id: 'ring', c: O, r: R, a0: 0, a1: 180, w: 2 }], lines: ['AB', 'AC', 'BC', 'CH'].map((s) => segOf(P, s)), names: [{ p: P.A, v: 'A', from: O }, { p: P.B, v: 'B', from: O }, { p: P.C, v: 'C', from: O }, { p: P.H, v: 'H', from: P.C }], alt: 'AB を直径とする半円の周の上に点 C があり、C から AB へ垂線 CH をひいた図' };
  return {
    g,
    t: ['ACH', 'CBH'],
    a: [
      { p: ['AHC', 'CHB'], right: true, line: '$CH⊥AB$ だから、$∠AHC=∠CHB=90°$', label: '2つの直角', desc: '$CH$ は垂線なので、左右のどちらの角も $90°$', quiz: choose('$CH⊥AB$ から、等しいと言える角は？', '$∠AHC$ と $∠CHB$', [['$∠ACH$ と $∠BCH$', '垂線が $∠ACB$ を2等分するとは、かぎらないよ'], ['$∠CAH$ と $∠CBH$', '左右の三角形の、形の向きをよく見よう']]), why: why('なぜ、どちらも 90° なの？', '垂直は、**直角に交わる** こと。右がわも左がわも、同じ $90°$ になる。', [{ lines: [eq('∠AHC+∠CHB', '180°')] }]) },
      { p: ['CAH', 'BCH'], line: '$AB$ は直径で $∠ACB=90°$ だから、$∠CAH=90°-∠ACH=∠BCH$', label: '直径から等しい角', desc: '$△ACH$ では $∠CAH+∠ACH=90°$。$∠ACB=90°$ なので、$∠BCH+∠ACH$ も $90°$。だから、残りどうしが等しい', quiz: choose('$∠ACB$ の大きさは？', '$90°$', [['$∠AHC$ の2倍', '$AB$ は **直径**。$C$ は円の周の上の点だよ'], ['このままでは分からない', '$AB$ は **直径**。半円の弧に対する円周角は、何度だったかな？']]), why: whyDia() },
    ],
    lens: [['AH', cm(p.a), 'k', 'C'], ['CH', cm(p.h), 'k', 'B'], ['HB', '', 'e', 'C']],
    x: 'HB',
  };
}
export const simd: Sub<SimDP> = {
  kind: {
    k: 'simd',
    name: '直径へひいた垂線',
    group: G_SIM,
    sub: '半円の中の、2つの直角三角形',
    form: 'AB は半円の直径。円の周の上の点 C から、\nAB へ垂線 CH をひく。AH＝{0} cm、\nCH＝{1} cm のとき、HB の長さは？',
    f: [numField('AH'), numField('CH')],
    ex: [vals('simd', [4, 6]), vals('simd', [8, 12]), vals('simd', [9, 6])],
  },
  read(v) {
    const p = { a: rLen(v, 0, 'AH'), h: rLen(v, 1, 'CH') };
    const k = num(p.h) / num(p.a);
    if (Math.abs(k - 1) < 1e-9) throw new UserError('AH と CH が等しいと、H が中心になって、2つの三角形が合同になります。ちがう長さにしてください');
    if (k < 0.42 || k > 2.4) throw new UserError('長さのちがいが大きすぎて、図に文字が入りません。AH と CH を、もう少し近い長さにしてください');
    return p;
  },
  fig: (p, blank) => simFig(simdJob(p), { blank }),
  text: (p) => `直径へひいた垂線：AH＝${tx(p.a)}cm、CH＝${tx(p.h)}cm のとき HB`,
  ask: (p) => ({ text: `$AB$ を直径とする半円の周の上に点 $C$ がある。$C$ から $AB$ に垂線 $CH$ をひく。\n$AH=${cm(p.a)}$、$CH=${cm(p.h)}$ のとき、$HB$ の長さを求めよう。` }),
  start: () => 'HB の長さを求める',
  solve(p) {
    const j = simdJob(p);
    return simSolve(j, {
      goal: 'HB の長さを求める',
      desc: '**直径** と **垂線**。直角が3つできている図の中で、相似な三角形をさがそう',
      r: [['AH', 'CH'], ['CH', 'BH']],
      v: { AH: p.a, CH: p.h, BH: null },
      answer: (x) => `$HB=${cm(x)}$`,
      check: (x) => `$AH×HB=${mx(p.a)}×${mx(x)}=${mx(qmul(p.a, x))}$、$CH×CH=${mx(p.h)}×${mx(p.h)}=${mx(qmul(p.h, p.h))}$ で、等しくなっている。`,
    }, simFig(j, {}));
  },
  make: (t) =>
    until(() => {
      const a = t.ri(2, 12),
        h = t.ri(3, 12),
        x = (h * h) / a,
        k = h / a;
      return a !== h && x === Math.round(x) && k >= 0.5 && k <= 2 ? vals('simd', [a, h]) : null;
    }),
};

/* ================= 角の二等分線と円 ================= */

interface SimBP {
  d: Rat;
  e: Rat;
}
/** DB＝d、DE＝e。DA＝d²÷e。D は、角 A の二等分線と円の交点（弧 BC のまん中） */
function simbPts(p: SimBP): Record<string, P2> | null {
  const d = num(p.d),
    e = num(p.e),
    da = (d * d) / e;
  if (e >= d) return null;
  /* 弧 BC のまん中 D から、BD = CD = d。角 BDC を 100° にする */
  let best: Record<string, P2> | null = null;
  let sc = Infinity;
  for (let half2 = 40; half2 <= 72; half2 += 2) {
    const h = (half2 * Math.PI) / 180;
    const B: P2 = [-d * Math.sin(h), d * Math.cos(h)],
      C: P2 = [d * Math.sin(h), d * Math.cos(h)],
      D: P2 = [0, 0];
    const cs = B[1] / e;
    if (cs >= 0.995) continue;
    const sn = Math.sqrt(1 - cs * cs);
    const E: P2 = [-e * sn, B[1]];
    if (E[0] < B[0] * 0.75) continue;
    const A: P2 = [E[0] * (da / e), E[1] * (da / e)];
    const s = Math.abs(sn - 0.22) + Math.abs(half2 - 58) / 200;
    if (s < sc) [sc, best] = [s, { A, B, D, C, E }];
  }
  return best;
}
function simbJob(p: SimBP): Job {
  const raw = simbPts(p)!;
  const g = circGeo(raw, 'ABDC', 'AB BC CA AD BD', '円に内接する三角形 ABC。角 A の二等分線が、BC と点 E で、円と点 D で交わる。B と D が結んである', {});
  g.names = g.names.map((n) => (n.v === 'E' ? { ...n, from: g.P.B } : n));
  return {
    g,
    t: ['DBE', 'DAB'],
    a: [
      { p: ['DBE', 'DAB'], pre: { k: 'DAC', line: '$#b{⌒{CD}}$ に対する円周角は等しいから、$∠DBE=∠DAC$', label: '同じ弧の円周角', desc: '$∠DBE$（$∠DBC$）も $∠DAC$ も、$⌒{CD}$ に対する円周角', arc: 'DC', quiz: inscQ('DBE', 'DAC', [['$∠ABE$', '$BC$ が、$∠ABD$ を2等分するとは、かぎらないよ'], ['$∠ACB$', '$∠ACB$ は、$⌒{AB}$ に対する円周角だね']]), why: whySame(Q(40), true) }, line: '$AD$ は $∠A$ の二等分線だから、$∠DBE=∠DAC=∠DAB$', label: '角の二等分線', desc: '$∠DAC$ と $∠DAB$ は、二等分線で分けた2つの角なので等しい。だから、$∠DBE$ と $∠DAB$ も等しい', quiz: inscQ('DAC', 'DAB', [['$∠ABC$', '二等分線 $AD$ は、頂点 $A$ の角を、等しい2つに分ける線だよ'], ['$∠ADB$', '二等分線が分けるのは、頂点 $D$ の角ではなく、頂点 $A$ の角だよ']]), why: why('なぜ、2回つなぐの？', '$∠DBE$ と $∠DAB$ は、直接くらべられない。**$∠DAC$ を、あいだに入れて** つなぐ。', [{ lines: [eq('∠DBE', '∠DAC'), eq('∠DAC', '∠DAB')], note: '1つめは同じ弧の円周角、2つめは角の二等分線' }], '「どの弧に対する円周角か」を、かならず書こう。') },
      { p: ['BDE', 'BDE'], line: '共通な角だから、$∠BDE=∠ADB$', label: '共通な角', desc: '$∠D$ は、小さい三角形と大きい三角形が **どちらも持っている** 角', quiz: choose('もう1組、等しいと言える角は？', '$∠BDE=∠ADB$（共通な角）', [['$∠DEB=∠AEC$（対頂角）', '対頂角で等しいけれど、$∠AEC$ は $△DAB$ の角ではないよ'], ['$∠DEB=90°$', '$AD⊥BC$ とは、書いていないよ']]), why: why('なぜ、共通な角と言えるの？', '$△DBE$ は、$△DAB$ の中に入っている。頂点 $D$ の角は、**同じ1つの角**。', [{ text: '重なっている三角形では、共通な角や共通な辺を、まずさがそう。' }]) },
    ],
    lens: [['DB', cm(p.d), 'k', 'A'], ['DE', cm(p.e), 'k', 'B'], ['EA', '？', 'e', 'B']],
    x: 'DA',
  };
}
export const simb: Sub<SimBP> = {
  kind: {
    k: 'simb',
    name: '角の二等分線と円',
    group: G_SIM,
    sub: '小さい三角形が、大きい三角形と相似',
    form: '円に内接する △ABC で、∠A の二等分線が\nBC と E、円と D で交わる。\nDB＝{0} cm、DE＝{1} cm のとき、AE の長さは？',
    f: [numField('DB'), numField('DE')],
    ex: [vals('simb', [6, 4]), vals('simb', [6, 3]), vals('simb', [10, 5])],
  },
  read(v) {
    const p = { d: rLen(v, 0, 'DB'), e: rLen(v, 1, 'DE') };
    const k = num(p.e) / num(p.d);
    if (k >= 1) throw new UserError('DE は、DB より短くしてください（DE が長いと、E が円の中に入らないため）');
    const r = k > 0.36 && k < 0.8 ? simbPts(p) : null;
    if (!r) throw new UserError('図がつぶれて、文字が入りません。DE を、DB の半分くらいの長さにしてください');
    return p;
  },
  fig: (p, blank) => simFig(simbJob(p), { blank }),
  text: (p) => `角の二等分線と円：DB＝${tx(p.d)}cm、DE＝${tx(p.e)}cm のとき AE`,
  ask: (p) => ({ text: `円に内接する $△ABC$ で、$∠A$ の二等分線が、$BC$ と点 $E$、円と点 $D$ で交わっている。\n$DB=${cm(p.d)}$、$DE=${cm(p.e)}$ のとき、$AE$ の長さを求めよう。` }),
  start: () => 'AE の長さを求める',
  solve(p) {
    const j0 = simbJob(p);
    /* 比で出るのは DA の長さ。x は DA にして、最後に DE をひく */
    const j: Job = { ...j0, lens: [...j0.lens, ['DA', '', 'e', 'top']] };
    return simSolve(j, {
      goal: 'AE の長さを求める',
      desc: '$AE$ は、$DA$ から $DE$ をひいた残り。先に $DA$ を求めるために、$DA$ をふくむ三角形をさがそう',
      r: [['DB', 'DA'], ['DE', 'DB']],
      v: { DB: p.d, DA: null, DE: p.e },
      after: (b, x, up) =>
        b.add(eq('#e{AE}', `DA-DE=${mx(x)}-${mx(p.e)}=#e{${mx(qsub(x, p.e))}}`), { label: 'DE をひく', goal: '求めるのは AE なので、全体からひく', desc: '$DA$ から $DE$ をひいた残りが $AE$', quiz: choose('$AE$ は、どうやって求める？', '$DA-DE$', [['$DA$ のまま', '$x$ は $DA$ の長さ。問題で聞かれているのは、$AE$ だよ'], ['$DA+DE$', '$E$ は、$DA$ の **途中** にある点だよ']]), why: why('なぜ、はじめから AE を x にしないの？', '相似な三角形の **辺** は、$DA$ のほう。$AE$ は、どちらの三角形の辺でもない。', [{ lines: [eq('DA', 'DE+AE')] }], '求めた $x$ が何の長さなのかを、さいごに見なおそう。'), ...up({ x: cm(x), lab: { EA: cm(qsub(x, p.e)) } }) }),
      answer: (x) => `$AE=${cm(qsub(x, p.e))}$`,
      check: (x) => `$DE×DA=${mx(p.e)}×${mx(x)}=${mx(qmul(p.e, x))}$、$DB×DB=${mx(p.d)}×${mx(p.d)}=${mx(qmul(p.d, p.d))}$ で等しい。$DA=${mx(p.e)}+${mx(qsub(x, p.e))}=${mx(qadd(p.e, qsub(x, p.e)))}$ にもなっている。`,
    }, simFig(j0, {}));
  },
  make: (t) =>
    until(() => {
      const d = t.ri(4, 15),
        e = t.ri(2, 10),
        x = (d * d) / e,
        k = e / d;
      return k > 0.42 && k < 0.75 && x === Math.round(x) && simbPts({ d: Q(d), e: Q(e) }) ? vals('simb', [d, e]) : null;
    }),
};
export { meet };
