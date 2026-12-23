/* 接線：2本の接線と角（tan）・三角形の内接円と接線の長さ（len）・外接する四角形（len4）・直角三角形の内接円の半径（lenr）・3本の接線と周の長さ（per）。 */
import { fitFn } from '../../figure/anglefig.ts';
import { dist, foot, meet } from '../../figure/geom.ts';
import { circ, seg, txt } from '../../figure/scene.ts';
import { LinEq } from '../../kit/algebra.ts';
import { Chase, askFig, figOf, lerpP, mid, ring, segOf, wOf, type AngJob, type AngSpec, type El, type Geo, type LineSpec, type P2, type Scene } from './ring.ts';
import { G_TAN, M, Q, UserError, cm, dg, evenAng, half, mx, num, numField, qadd, qsub, rAng, rLen, rest, twice, tx, type Pen, type Rat, type Sub } from './base.ts';
import { choose, eq, rOpt, say, steps, until, vals, why, type Why } from './kitx.ts';
import { GOT, X, whyBig } from './cen.ts';
import { tanFig, tanGeo, whyHalf, whyIso, whyPerp, whyTanLen } from './whys.ts';

/* ================= 2本の接線と角 ================= */

const TW = ['aob', 'pab', 'acb', 'adb', 'apb'] as const;
interface TanP {
  q: Rat;
  w: (typeof TW)[number];
}
const tanJob = (p: TanP): AngJob => {
  const a = p.w === 'apb' ? num(rest(twice(p.q))) : num(p.q);
  const segs = { aob: 'OA OB PA PB', pab: 'OA OB PA PB AB', acb: 'PA PB CA CB', adb: 'PA PB DA DB', apb: 'PA PB CA CB' }[p.w];
  const g = tanGeo(a, segs, p.w === 'acb' || p.w === 'apb' ? { C: 12 } : p.w === 'adb' ? { D: 172 } : {});
  const extra = { aob: '', pab: '。A と B を結んである', acb: '。点 C は、P から遠いほうの円の周の上にある', apb: '。点 C は、P から遠いほうの円の周の上にある', adb: '。点 D は、P に近いほうの円の周の上にある' }[p.w];
  return { g: { ...g, alt: g.alt + extra }, x: p.w.toUpperCase(), given: [[p.w === 'apb' ? 'ACB' : 'APB', p.q]] };
};
const WT = { aob: '∠AOB', pab: '∠PAB', acb: '∠ACB', adb: '∠ADB', apb: '∠APB' };
export const tan: Sub<TanP> = {
  kind: {
    k: 'tan',
    name: '2本の接線と角',
    group: G_TAN,
    sub: '半径と接線は垂直',
    form: '円の外の点 P から、円 O に接線 PA、PB をひく\n（A、B は接点）。\n∠{0}°（{a}）',
    f: [numField('分かっている角')],
    o: [
      {
        name: '分かっている角 → 求める角',
        items: [
          { v: 'aob', t: '∠APB から 中心角 ∠AOB' },
          { v: 'pab', t: '∠APB から ∠PAB' },
          { v: 'acb', t: '∠APB から ∠ACB（C は遠い側）' },
          { v: 'adb', t: '∠APB から ∠ADB（D は近い側）' },
          { v: 'apb', t: '∠ACB から ∠APB（C は遠い側）' },
        ],
      },
    ],
    ex: [vals('tan', [50], ['aob']), vals('tan', [46], ['acb']), vals('tan', [70], ['pab']), vals('tan', [60], ['adb']), vals('tan', [68], ['apb'])],
  },
  read(v) {
    const w = rOpt(v, 0, TW);
    return { w, q: w === 'apb' ? rAng(v, 0, '∠ACB', 40, 76, '90° に近いと P が遠くなり、小さいと P が円に近づきすぎて、図に入らないため') : rAng(v, 0, '∠APB', 28, 100, '小さいと P が遠くなり、大きいと P が円に近づきすぎて、図に入らないため') };
  },
  fig: (p, blank) => askFig(tanJob(p), steps(), blank),
  text: (p) => `2本の接線：${p.w === 'apb' ? '∠ACB' : '∠APB'}＝${tx(p.q)}° のときの ${WT[p.w]}`,
  ask: (p) => ({ text: `円 $O$ の外の点 $P$ から、2本の接線 $PA$、$PB$ をひいた（$A$、$B$ は接点）。${p.w === 'acb' || p.w === 'apb' ? '点 $C$ は、円の周の上の、$P$ から遠いほうにある。' : p.w === 'adb' ? '点 $D$ は、円の周の上の、$P$ に近いほうにある。' : ''}\n$∠${p.w === 'apb' ? 'ACB' : 'APB'}=${dg(p.q)}$ のとき、$∠x=${WT[p.w]}$ の大きさを求めよう。` }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      j = tanJob(p),
      /* ∠ADB は大きいほうの弧を見るので、中心角が2つ出てくる。（小）（大）で呼び分ける */
      big = p.w === 'adb',
      c = new Chase(b, j.g, j.x, big ? { 'AOB!': '∠AOB"（大）"', AOB: '∠AOB"（小）"' } : undefined),
      P90 = Q(90);
    c.start(j.given, p.w === 'pab' ? '$P$ からひいた2本の線は、どちらも **接線**。長さに目をつけよう' : '接線と円の中心 $O$ をつなぐ、**半径** に目をつけよう');
    if (p.w === 'pab') {
      const eqs = ['PA', 'PB'].map((k) => segOf(j.g.P, k, { tick: 1, pen: 'b', w: 3.6, ext: [0, 26] }));
      c.look(say('$PA=PB$ だから、$△PAB$ は **二等辺三角形**'), { label: '接線の長さは等しい', goal: '等しい長さの辺を見つける', desc: '円の外の1点からひいた2本の接線は、**長さが等しい**', lines: eqs, tri: 'PAB', quiz: choose('$PA$ と $PB$ の長さは？', '等しい', [['$PA$ のほうが長い', '図を $PO$ で折ると、ぴったり重なるよ'], ['このままでは分からない', '同じ点 $P$ からひいた、2本の接線だよ']]), why: whyTanLen(num(p.q)) }, ['APB']);
      c.bases('PAB', 'PAB', { eqs: 'PA=PB', lines: eqs });
      const x = c.q('PAB');
      return b.done({ answer: X(x), check: `$∠OAP=90°$ なので、$∠OAB=90°-${dg(x)}=${dg(qsub(P90, x))}$。$△OAB$ の頂角は $${dg(rest(twice(qsub(P90, x))))}$ で、$∠APB$ とたすと $180°$ になっている。`, doneGoal: GOT });
    }
    const perp = (): void => {
      if (p.w !== 'aob') c.draw('OA OB');
      c.set('OAP', P90, 'c');
      c.set('OBP', P90, 'c');
      c.look(eq('∠OAP', '∠OBP=#c{90°}'), { label: '半径と接線は垂直', goal: '接点での角を見つける', desc: `${p.w === 'aob' ? '$OA$、$OB$ は、接点を通る半径' : '中心 $O$ と接点を結ぶ半径 $OA$、$OB$ をひく'}。**円の接線は、接点を通る半径に垂直**`, quiz: choose('接点 $A$ での、半径 $OA$ と接線 $PA$ の角は？', '$90°$', [[M(dg(p.q)), '$∠APB$ と等しくなる理由は、見つかるかな？'], ['このままでは分からない', '円の接線と、接点を通る半径の関係を思い出そう']]), why: whyPerp() }, ['OAP', 'OBP']);
    };
    const why4 = why('なぜ、360° からひくの？', '四角形 $PAOB$ の4つの内角をたすと、**$360°$**。そのうち2つは $90°$ なので、残りの2つの和は、いつも $180°$。', [{ lines: [eq('∠APB+90°+∠AOB+90°', '360°'), eq('∠APB+∠AOB', '180°')] }], '$∠APB$ と $∠AOB$ は、等しいのではなく、**たすと $180°$** になる。');
    if (p.w === 'apb') {
      perp();
      c.dbl('AOB', 'ACB', 'AB', { goal: '同じ弧に対する中心角を求める', why: whyHalf(num(twice(p.q)), 'in') });
      c.minus('APB', ['AOB', 'OAP', 'OBP'], { label: '四角形の内角の和', goal: '四角形 PAOB の、残りの角を求める', desc: '四角形 $PAOB$ の内角の和は $360°$。分かっている3つの角をひく', from: { ex: '360°', v: Q(360) }, why: why4 });
      const x = c.q('APB');
      return b.done({ answer: X(x), check: `$∠APB$ と $∠AOB$ をたすと、$${dg(x)}+${dg(c.q('AOB'))}=180°$。2つの直角とあわせて、四角形の $360°$ になる。`, doneGoal: GOT });
    }
    perp();
    c.minus('AOB', ['APB', 'OAP', 'OBP'], { label: '四角形の内角の和', goal: `中心角 ∠AOB${big ? '（小）' : ''} を求める`, desc: '四角形 $PAOB$ の内角の和は $360°$。分かっている3つの角をひく', from: { ex: '360°', v: Q(360) }, why: why4 });
    const ce = c.q('AOB');
    if (p.w === 'acb') c.half('ACB', 'AOB', 'AB', { why: whyHalf(num(ce), 'in') });
    if (p.w === 'adb') {
      c.minus('AOB!', ['AOB'], { label: '大きい側の中心角', goal: '∠ADB に対する弧の、中心角を出す', desc: '$∠ADB$ は、**$D$ のない側** の大きい弧に対する円周角。その中心角は、1周の残り', from: { ex: '360°', v: Q(360) }, pen: 'd', arc: 'BA', why: why('どの弧の中心角を使うの？', '円周角の頂点 $D$ とは **反対側** の弧。$D$ のある小さい弧ではない。', [{ lines: [eq(`"小さい側の"${dg(ce)}+"大きい側"`, '360°')] }], '$∠ADB$ は $90°$ より大きい。小さい側の中心角の半分では、合わない。') });
      c.half('ADB', 'AOB!', 'BA', { desc: '大きいほうの弧でも、**円周角は中心角の半分**', why: whyBig(ring({ A: 270 - num(ce) / 2, B: 270 + num(ce) / 2 }, '', { O: true, alt: '' }), num(ce), 'D') });
    }
    const x = c.q(j.x);
    return b.done({ answer: X(x), check: p.w === 'aob' ? `4つの角をたすと、$${dg(p.q)}+90°+${dg(x)}+90°=360°$。四角形の内角の和に合っている。` : p.w === 'acb' ? `中心角は $180°-${dg(p.q)}=${dg(ce)}$。円周角 $${dg(x)}$ の2倍になっている。` : `遠い側の円周角は $${dg(half(ce))}$。$∠ADB$ とたすと $${dg(half(ce))}+${dg(x)}=180°$ で、内接する四角形の性質に合う。`, doneGoal: GOT });
  },
  make: (t) => {
    const w = t.pick(['aob', 'acb', 'acb', 'pab', 'adb', 'apb'] as const);
    return vals('tan', [w === 'apb' ? t.ri(52, 74) : evenAng(t, 32, 88)], [w]);
  },
};

/* ================= 内接円のある図形 ================= */

/** 接線の長さ t[i] の頂点をもつ、円に外接する多角形。接点は i と i+1 のあいだに1つずつ。返す場所は、半径を r とした大きさ */
function wrap(t: readonly number[]): { r: number; V: P2[]; T: P2[] } {
  let lo = 1e-6,
    hi = 1e6;
  for (let i = 0; i < 200; i++) {
    const r = Math.sqrt(lo * hi);
    if (t.reduce((s, x) => s + Math.atan(x / r), 0) > Math.PI) lo = r;
    else hi = r;
  }
  const r = lo;
  const V: P2[] = [],
    T: P2[] = [];
  let a = 0;
  t.forEach((x, i) => {
    const h = Math.atan(x / r);
    a += h;
    const R = Math.hypot(r, x);
    V.push([R * Math.cos(a), R * Math.sin(a)]);
    a += h;
    if (i < t.length) T.push([r * Math.cos(a), r * Math.sin(a)]);
  });
  return { r, V, T };
}
/** 辺の外がわに、長さを書く。off は辺からのはなれ */
const lenOut = (id: string, a: P2, b: P2, from: P2, v: string, pen: Pen, off: number): El => {
  const m = mid(a, b),
    h = foot(from, a, b),
    d = dist(from, h) || 1;
  const u: P2 = [(h[0] - from[0]) / d, (h[1] - from[1]) / d];
  const w = 1 + Math.abs(u[0]) * Math.min(0.9, [...v.replace(/'cm'/, 'cm')].length * 0.12) * (off > 30 ? 0.35 : 1);
  return txt(id, [m[0] + u[0] * off * w, m[1] + u[1] * off * w], v, { pen, size: 14.5, bold: true });
};
/** 辺ぜんぶの長さをしめす、辺に平行な細い線 */
const rail = (id: string, a: P2, b: P2, from: P2, off: number): El => {
  const h = foot(from, a, b),
    d = dist(from, h) || 1,
    u: P2 = [((h[0] - from[0]) / d) * off, ((h[1] - from[1]) / d) * off];
  return seg(id, [a[0] + u[0], a[1] + u[1]], [b[0] + u[0], b[1] + u[1]], { pen: 'g', w: 1.2, dash: true });
};
/** たてに近い辺では、短い長さの文字が横に広がる。わくの中で、ぜんぶの長さをもう少し外に出す量 */
const room = (g: { P: Record<string, P2>; O: P2 }, s: string): number => {
  const a = g.P[s[0]],
    b = g.P[s[1]],
    h = foot(g.O, a, b),
    d = dist(g.O, h) || 1,
    ux = (h[0] - g.O[0]) / d;
  const free = ux > 0 ? 341 - Math.max(a[0], b[0]) - 72 : (a[0] + b[0]) / 2 - 76;
  return Math.max(0, Math.min(24, free)) * Math.abs(ux);
};
type Part = readonly [string, string, Pen, string?];
interface HugGeo {
  h: number;
  P: Record<string, P2>;
  O: P2;
  R: number;
  /** 頂点（まわる順）と、辺ごとの接点 */
  poly: string;
}
interface HugLook {
  /** 辺ぜんぶの長さ（'AB' → 書く文字） */
  side: readonly Part[];
  /** 接点で分けた短いほうの長さ（'AF' → 文字） */
  part?: readonly Part[];
  /** 等しい印だけ（文字は書かない） */
  angs?: AngSpec[];
  lines?: LineSpec[];
  els?: El[];
  alt: string;
}
function hug(g: HugGeo, l: HugLook, prev?: Scene | null): Scene {
  const vs = [...g.poly];
  const parts = new Map((l.part ?? []).map((x) => [x[0], x]));
  const base: LineSpec[] = vs.map((v, i) => segOf(g.P, v + vs[(i + 1) % vs.length]));
  const geo: Geo = {
    h: g.h,
    O: g.O,
    R: g.R,
    P: g.P,
    o: true,
    lines: base,
    names: Object.entries(g.P).map(([v, p]) => (v === 'O' ? { p, v } : vs.includes(v) ? { p, v, from: g.O } : { p, v, from: [p[0] * 2 - g.O[0], p[1] * 2 - g.O[1]] as P2 })),
    alt: l.alt,
  };
  const rails = l.part?.length ? l.side.map(([s]) => rail(`rl${s}`, g.P[s[0]], g.P[s[1]], g.O, 32 + room(g, s))) : [];
  return figOf(geo, l.angs ?? [], {
    lines: [...[...parts.values()].map(([s, v, pen, k]) => segOf(g.P, s, { pen, w: 4.4, ...(v ? {} : { tick: Number(k ?? 1) }) })), ...(l.lines ?? [])],
    els: [...rails, ...l.side.map(([s, v, pen]) => lenOut(`sd${s}`, g.P[s[0]], g.P[s[1]], g.O, v, pen, l.part?.length ? 44 + room(g, s) : 16)), ...[...parts.values()].filter((x) => x[1]).map(([s, v, pen]) => lenOut(`pt${s}`, g.P[s[0]], g.P[s[1]], g.O, v, pen, 14)), ...(l.els ?? [])],
    alt: l.alt,
  }, prev);
}

interface LenP {
  /** AB、BC、CA */
  s: readonly [Rat, Rat, Rat];
  w: 'A' | 'B' | 'C';
}
const lenX = (p: LenP): Rat => {
  const [ab, bc, ca] = p.s;
  return { A: half(qsub(qadd(ab, ca), bc)), B: half(qsub(qadd(ab, bc), ca)), C: half(qsub(qadd(bc, ca), ab)) }[p.w];
};
/** x1 は、三角形を置く右のはし。右がたての辺のときは、長さの文字が入るように、左へよせる */
function triGeo(s: LenP['s'], x1 = 271): HugGeo {
  const x = (w: LenP['w']): number => num(lenX({ s, w }));
  const { r, V, T } = wrap([x('A'), x('B'), x('C')]);
  /* 辺 BC が下に、横になるように回す */
  const [A, B, C] = V;
  const th = -Math.atan2(C[1] - B[1], C[0] - B[0]);
  const rot = (p: P2): P2 => [p[0] * Math.cos(th) - p[1] * Math.sin(th), p[0] * Math.sin(th) + p[1] * Math.cos(th)];
  const pts = { A: rot(A), B: rot(B), C: rot(C), F: rot(T[0]), D: rot(T[1]), E: rot(T[2]), O: [0, 0] as P2 };
  const f = fitFn([pts.A, pts.B, pts.C], { x0: 72, y0: 54, x1, y1: 216 }, 400);
  const P = Object.fromEntries(Object.entries(pts).map(([k, v]) => [k, f(v)]));
  return { h: 262, P, O: P.O, R: f([r, 0])[0] - P.O[0], poly: 'ABC' };
}
/** 頂点 V と、そのとなりの頂点 U をむすぶ辺の上の接点 */
const TP: Record<string, string> = { AB: 'F', BC: 'D', AC: 'E' };
const tp = (a: string, b: string): string => TP[[a, b].sort().join('')];
const SI: Record<string, string> = { AB: 'AB', BC: 'BC', AC: 'CA' };
const sd = (a: string, b: string): string => SI[[a, b].sort().join('')];
/** 辺の名前から長さ */
const lenOf = (p: LenP, a: string, b: string): Rat => p.s[['AB', 'BC', 'CA'].indexOf(sd(a, b))];
const sidesOf3 = (p: LenP, blank?: boolean): Part[] => (['AB', 'BC', 'CA'] as const).map((s, i) => [s, blank ? `"${'①②③'[i]}"'cm'` : cm(p.s[i]), 'k'] as const) as unknown as Part[];
const whySame2 = (p: LenP): Why => whyTanLen(Math.min(80, Math.max(45, 60 + num(p.s[0]) * 0)));
export const len: Sub<LenP> = {
  kind: {
    k: 'len',
    name: '三角形の内接円',
    group: G_TAN,
    sub: '3つの辺の長さ → 接線の長さ',
    form: '円 O が △ABC の3つの辺に、点 D（BC）、\nE（CA）、F（AB）で接している。\nAB＝{0} cm、BC＝{1} cm、CA＝{2} cm のとき、\n{a} の長さは？',
    f: [numField('AB'), numField('BC'), numField('CA')],
    o: [{ name: '求める長さ', items: [{ v: 'a', t: 'AF' }, { v: 'b', t: 'BD' }, { v: 'c', t: 'CE' }] }],
    ex: [vals('len', [8, 9, 7], ['a']), vals('len', [10, 11, 9], ['b']), vals('len', [7, 10, 9], ['c'])],
  },
  read(v) {
    const s = [rLen(v, 0, 'AB'), rLen(v, 1, 'BC'), rLen(v, 2, 'CA')] as const;
    const [a, b, c] = s.map(num);
    if (a + b <= c || b + c <= a || c + a <= b) throw new UserError('この3つの長さでは、三角形をかけません。いちばん長い辺を、ほかの2つの和より短くしてください');
    const p = { s, w: rOpt(v, 0, ['a', 'b', 'c'] as const).toUpperCase() as LenP['w'] };
    const xs = (['A', 'B', 'C'] as const).map((w) => num(lenX({ s, w }))),
      per = a + b + c;
    if (Math.min(...xs) / per < 0.06) throw new UserError('三角形が細長くなりすぎて、図に文字が入りません。3つの辺の長さを、もう少し近づけてください');
    return p;
  },
  fig: (p, blank) => hug(triGeo(p.s), { side: sidesOf3(p, blank), lines: [segOf(triGeo(p.s).P, p.w + tp(p.w, p.w === 'A' ? 'B' : p.w === 'B' ? 'C' : 'A'), { pen: 'e', w: 5 })], alt: '三角形 ABC と、3つの辺に点 D、E、F で接する円 O' }),
  text: (p) => `△ABC の内接円：3辺 ${p.s.map(tx).join('、')}cm から ${p.w === 'A' ? 'AF' : p.w === 'B' ? 'BD' : 'CE'}`,
  ask: (p) => ({ text: `円 $O$ は、$△ABC$ の3つの辺 $BC$、$CA$、$AB$ と、それぞれ点 $D$、$E$、$F$ で接している。\n$AB=${cm(p.s[0])}$、$BC=${cm(p.s[1])}$、$CA=${cm(p.s[2])}$ のとき、$${p.w === 'A' ? 'AF' : p.w === 'B' ? 'BD' : 'CE'}$ の長さを求めよう。` }),
  start: (p) => `${p.w === 'A' ? 'AF' : p.w === 'B' ? 'BD' : 'CE'} の長さを求める`,
  solve(p) {
    const b = steps(),
      g = triGeo(p.s),
      V = p.w,
      U = { A: 'B', B: 'C', C: 'A' }[V],
      W = { A: 'C', B: 'A', C: 'B' }[V];
    const vu = V + tp(V, U),
      vw = V + tp(V, W),
      uv = U + tp(V, U),
      uw = U + tp(U, W),
      wv = W + tp(V, W),
      wu = W + tp(U, W);
    const LU = lenOf(p, V, U),
      LW = lenOf(p, V, W),
      LO = lenOf(p, U, W),
      x = lenX(p);
    const alt = '三角形 ABC と、3つの辺に点 D、E、F で接する円 O';
    let f = len.fig(p) as Scene;
    const up = (part: Part[]): { fig: Scene } => ({ fig: (f = hug(g, { side: sidesOf3(p), part, alt }, f)) });
    const goal = `${vu} の長さを求める`;
    b.start(eq(`#e{${vu}}`, '"？"'), { label: '問題の図', goal, desc: `辺は、接点で2つに分かれている。1つの頂点から出る **2本の接線の長さは等しい**`, fig: f });
    const x1: Part[] = [[vu, 'x', 'e', '1'], [vw, 'x', 'e', '1']];
    b.add(eq(`#e{${vu}}`, `#e{${vw}}=x`), { label: `頂点 ${V} の接線`, goal: '求める長さを x とおく', desc: `$${vu}$ を $x'cm'$ とすると、同じ点 $${V}$ からの接線 $${vw}$ も $x'cm'$`, quiz: choose(`$${vu}$ と長さが等しいのは？`, `$${vw}$`, [[`$${uv}$`, `$${tp(V, U)}$ が辺のまん中とは、かぎらないよ。**同じ頂点** から出る接線をさがそう`], [`$${uw}$`, `それは、頂点 $${U}$ から出る接線だね`]]), why: whySame2(p), ...up(x1) });
    const eu = `${mx(LU)}-x`,
      ew = `${mx(LW)}-x`;
    const x2: Part[] = [...x1, [uv, eu, 'a', '2'], [uw, eu, 'a', '2']];
    b.add(eq(`#a{${uw}}`, `#a{${uv}}=${eu}`), { label: `頂点 ${U} の接線`, goal: `${uw} を、x で表す`, desc: `$${uv}$ は、$${sd(V, U)}$ から $x$ をひいた残り。同じ点 $${U}$ からの接線 $${uw}$ も、同じ長さ`, quiz: choose(`$${uw}$ を、$x$ を使って表すと？`, M(eu), [['$x$', `$x$ は、頂点 $${V}$ からの接線の長さだよ`], [M(ew), `頂点 $${U}$ がのっている辺は、$${sd(V, U)}$ のほうだね`], [M(`${mx(LU)}+x`), `$${sd(V, U)}$ の **一部** だから、全体より短いよ`]]), why: why('なぜ、ひき算で表せるの？', `接点 $${tp(V, U)}$ が、辺 $${sd(V, U)}$ を2つに分けているから。片方が $x$ なら、もう片方は残り。`, [{ lines: [eq(`${vu}+${uv}`, sd(V, U)), eq(`x+${uv}`, mx(LU))] }], '長さが等しいのは、**同じ頂点** からの2本だけ。'), ...up(x2) });
    const x3: Part[] = [...x2, [wv, ew, 'c', '3'], [wu, ew, 'c', '3']];
    b.add(eq(`#c{${wu}}`, `#c{${wv}}=${ew}`), { label: `頂点 ${W} の接線`, goal: `${wu} を、x で表す`, desc: `同じように、$${wv}$ は $${sd(V, W)}$ から $x$ をひいた残り。$${wu}$ も同じ長さ`, ...up(x3) });
    const E = new LinEq(`${eu}+${ew}`, mx(LO));
    b.add(E.line(), { label: '方程式を作る', goal: `辺 ${sd(U, W)} の長さで、式を立てる`, desc: `$${uw}$ と $${wu}$ をたすと、$${sd(U, W)}$ の長さ $${cm(LO)}$ になる`, quiz: choose(`$${uw}+${wu}$ は、どの長さと等しい？`, `$${sd(U, W)}$ の $${cm(LO)}$`, [[`$${sd(V, U)}$ の $${cm(LU)}$`, `$${uw}$ も $${wu}$ も、辺 $${sd(U, W)}$ の上にあるよ`], ['三角形の周の長さ', '辺は、あと2本あるね']]), why: why('なぜ、この辺で式を立てるの？', `$${sd(V, U)}$ と $${sd(V, W)}$ は、もう使った。まだ使っていない $${sd(U, W)}=${cm(LO)}$ を使うと、$x$ が決まる。`, [{ lines: [eq(`#a{(${eu})}+#c{(${ew})}`, mx(LO))] }], '分かっている数は、どれかで1回ずつ使うことが多い。'), ...up(x3) });
    const [vx, vu2, vw2] = [cm(x), cm(qsub(LU, x)), cm(qsub(LW, x))];
    E.solve(b, { fold: true, goal: '方程式を解いて、x を求める', quiz: false, fig: (d) => (d ? up([[vu, vx, 'e', '1'], [vw, vx, 'e', '1'], [uv, vu2, 'a', '2'], [uw, vu2, 'a', '2'], [wv, vw2, 'c', '3'], [wu, vw2, 'c', '3']]) : null) });
    return b.done({ answer: `$${vu}=${vx}$`, check: `接線の長さは $${vx}$、$${vu2}$、$${vw2}$。$${sd(U, W)}$ は $${mx(qsub(LU, x))}+${mx(qsub(LW, x))}=${mx(LO)}$ で、もとの長さに合っている。`, doneGoal: '接線の長さが分かった！' });
  },
  make: (t) =>
    until(() => {
      const [a, b, c] = [t.ri(2, 8), t.ri(2, 8), t.ri(2, 8)];
      const s = [a + b, b + c, c + a];
      return new Set(s).size === 3 && Math.min(a, b, c) / (a + b + c) > 0.13 ? vals('len', s, [t.pick(['a', 'b', 'c'])]) : null;
    }),
};

/* ================= 円に外接する四角形 ================= */

interface Len4P {
  a: Rat;
  b: Rat;
  c: Rat;
}
const len4X = (p: Len4P): Rat => qsub(qadd(p.a, p.c), p.b);
function quad4Geo(p: Len4P): HugGeo {
  const [a, b, c, d] = [p.a, p.b, p.c, len4X(p)].map(num);
  /* 頂点 A からの接線の長さ（決まらないので、まん中あたりの値にする） */
  const lo = Math.max(0, a - b),
    hi = Math.min(a, d);
  void c;
  const tA = lo + (hi - lo) * 0.52;
  const { r, V, T } = wrap([tA, a - tA, b - a + tA, d - tA]);
  const [, B, C] = V;
  const th = -Math.atan2(C[1] - B[1], C[0] - B[0]);
  const rot = (q: P2): P2 => [q[0] * Math.cos(th) - q[1] * Math.sin(th), q[0] * Math.sin(th) + q[1] * Math.cos(th)];
  const pts = { A: rot(V[0]), B: rot(V[1]), C: rot(V[2]), D: rot(V[3]), P: rot(T[0]), Q: rot(T[1]), R: rot(T[2]), S: rot(T[3]), O: [0, 0] as P2 };
  const f = fitFn([pts.A, pts.B, pts.C, pts.D], { x0: 72, y0: 54, x1: 271, y1: 212 }, 400);
  const P = Object.fromEntries(Object.entries(pts).map(([k, v]) => [k, f(v)]));
  return { h: 262, P, O: P.O, R: f([r, 0])[0] - P.O[0], poly: 'ABCD' };
}
export const len4: Sub<Len4P> = {
  kind: {
    k: 'len4',
    name: '四角形の内接円',
    group: G_TAN,
    sub: '4つの頂点の接線から、辺の長さ',
    form: '四角形 ABCD の4つの辺が、円 O に接している。\nAB＝{0} cm、BC＝{1} cm、CD＝{2} cm のとき、\nAD の長さは？',
    f: [numField('AB'), numField('BC'), numField('CD')],
    ex: [vals('len4', [8, 10, 9]), vals('len4', [6, 9, 11]), vals('len4', [7, 8, 6])],
  },
  read(v) {
    const p = { a: rLen(v, 0, 'AB'), b: rLen(v, 1, 'BC'), c: rLen(v, 2, 'CD') };
    const x = num(len4X(p));
    if (x <= 0) throw new UserError('AB と CD の和が、BC より大きくなるようにしてください（AD の長さが、0 以下になってしまうため）');
    const all = [num(p.a), num(p.b), num(p.c), x];
    if (Math.min(...all) / Math.max(...all) < 0.3) throw new UserError('長さのちがいが大きすぎて、図に文字が入りません。3つの辺の長さを、もう少し近づけてください');
    return p;
  },
  fig: (p, blank) => hug(quad4Geo(p), { side: [['AB', blank ? `"①"'cm'` : cm(p.a), 'k'], ['BC', blank ? `"②"'cm'` : cm(p.b), 'k'], ['CD', blank ? `"③"'cm'` : cm(p.c), 'k'], ['DA', "x'cm'", 'e']], alt: '四角形 ABCD と、4つの辺に点 P、Q、R、S で接する円 O' }),
  text: (p) => `円に外接する四角形：AB＝${tx(p.a)}、BC＝${tx(p.b)}、CD＝${tx(p.c)}cm のとき AD`,
  ask: (p) => ({ text: `四角形 $ABCD$ の4つの辺が、円 $O$ に、点 $P$、$Q$、$R$、$S$ で接している。\n$AB=${cm(p.a)}$、$BC=${cm(p.b)}$、$CD=${cm(p.c)}$ のとき、$AD$ の長さを求めよう。` }),
  start: () => 'AD の長さを求める',
  solve(p) {
    const b = steps(),
      g = quad4Geo(p),
      x = len4X(p);
    const alt = '四角形 ABCD と、4つの辺に点 P、Q、R、S で接する円 O';
    let f = len4.fig(p) as Scene;
    const side = (d?: boolean): Part[] => [['AB', cm(p.a), 'k'], ['BC', cm(p.b), 'k'], ['CD', cm(p.c), 'k'], ['DA', d ? cm(x) : "x'cm'", 'e']];
    const pair: Part[] = [['AP', '●', 'a', '1'], ['AS', '●', 'a', '1'], ['BP', '○', 'c', '2'], ['BQ', '○', 'c', '2'], ['CQ', '▲', 'd', '3'], ['CR', '▲', 'd', '3'], ['DR', '△', 'b', '4'], ['DS', '△', 'b', '4']];
    const up = (part: Part[], d?: boolean): { fig: Scene } => ({ fig: (f = hug(g, { side: side(d), part, alt }, f)) });
    b.start(eq('#e{AD}', '"？"'), { label: '問題の図', goal: 'AD の長さを求める', desc: '4つの頂点から、接線が2本ずつ出ている。等しい長さを、同じ印で表そう', fig: f });
    b.add([say('$#a{AP=AS}$、$#c{BP=BQ}$'), say('$#d{CQ=CR}$、$#b{DR=DS}$')], { label: '等しい接線に印', goal: '同じ頂点からの接線を、組にする', desc: '1つの頂点から出る2本の接線は、長さが等しい。4つの頂点で、4組できる', quiz: choose('$AP$ と長さが等しいのは？', '$AS$', [['$BP$', '$P$ が $AB$ のまん中とは、かぎらないよ'], ['$CR$', '$C$ は、べつの頂点だね。$A$ から出る接線をさがそう']]), why: whyTanLen(64), ...up(pair) });
    b.add([eq('AB+CD', '#a{●}+#c{○}+#d{▲}+#b{△}'), eq('BC+DA', '#c{○}+#d{▲}+#b{△}+#a{●}')], { label: '向かい合う辺をたす', goal: '向かい合う辺の和を、印で表す', desc: 'どちらも、**4つの印を1つずつ** たしたもの。だから、向かい合う辺の和は等しい', quiz: choose('$AB+CD$ と等しいのは？', '$BC+DA$', [['$BC+CD$', '印でくらべよう。$BC+CD$ には、$▲$ が2つあって、$●$ が無いよ'], ['$AB+BC$', '$AB+BC$ には、$○$ が2つあるね']]), why: why('なぜ、和が等しくなるの？', '4種類の印が、**向かい合う辺のどちらの組にも、1つずつ** 入っているから。', [{ lines: [eq('AB', '#a{●}+#c{○}'), eq('CD', '#d{▲}+#b{△}'), eq('BC', '#c{○}+#d{▲}'), eq('DA', '#b{△}+#a{●}')] }], '等しいのは **和**。向かい合う辺どうしが等しいわけではない。'), ...up(pair) });
    const E = new LinEq(`${mx(p.a)}+${mx(p.c)}`, `${mx(p.b)}+x`);
    b.add(E.line(), { label: '方程式を作る', goal: 'AD を x cm として、式を立てる', desc: '$AB+CD=BC+DA$ に、分かっている長さを入れる', ...up(pair) });
    E.solve(b, { fold: true, goal: '方程式を解いて、x を求める', quiz: false, fig: (d) => (d ? up(pair, true) : null) });
    return b.done({ answer: `$AD=${cm(x)}$`, check: `$AB+CD=${mx(p.a)}+${mx(p.c)}=${mx(qadd(p.a, p.c))}$、$BC+DA=${mx(p.b)}+${mx(x)}=${mx(qadd(p.b, x))}$ で、等しくなっている。`, doneGoal: '辺の長さが分かった！' });
  },
  make: (t) =>
    until(() => {
      const [a, b, c] = [t.ri(4, 13), t.ri(4, 13), t.ri(4, 13)],
        d = a + c - b;
      return d >= 4 && d <= 14 && new Set([a, b, c, d]).size === 4 ? vals('len4', [a, b, c]) : null;
    }),
};

/* ================= 直角三角形の内接円の半径 ================= */

const TRIPLES = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20], [15, 20, 25], [10, 24, 26], [7, 24, 25]];
interface LenRP {
  s: readonly [Rat, Rat, Rat];
}
const rGeo = (p: LenRP): HugGeo => triGeo(p.s, 254);
const rSide = (p: LenRP, blank?: boolean): Part[] => (['AB', 'BC', 'CA'] as const).map((s, i) => [s, blank ? `"${'①②③'[i]}"'cm'` : cm(p.s[i]), 'k'] as const) as unknown as Part[];
export const lenr: Sub<LenRP> = {
  kind: {
    k: 'lenr',
    name: '直角三角形と内接円',
    group: G_TAN,
    sub: '3つの辺から、円の半径を求める',
    form: '∠C＝90° の直角三角形 ABC に、円 O が内接する。\nAB＝{0} cm、BC＝{1} cm、CA＝{2} cm のとき、\n円 O の半径は？',
    f: [numField('AB（斜辺）'), numField('BC'), numField('CA')],
    ex: [vals('lenr', [10, 8, 6]), vals('lenr', [13, 5, 12]), vals('lenr', [15, 12, 9])],
    note: 'AB は、直角の向かいのいちばん長い辺',
  },
  read(v) {
    const s = [rLen(v, 0, 'AB', 300), rLen(v, 1, 'BC', 300), rLen(v, 2, 'CA', 300)] as const;
    const [a, b, c] = s.map(num);
    if (Math.abs(b * b + c * c - a * a) > 1e-6 * a * a) throw new UserError('この3つの長さでは、∠C が 90° になりません。10、8、6 や 13、5、12 のように、直角三角形になる組を、AB をいちばん長くして入れてください');
    if (Math.min(b, c) / a < 0.27) throw new UserError('三角形が細長くなりすぎて、図に文字が入りません。10、8、6 のような、もう少し太い三角形にしてください');
    return { s };
  },
  fig(p, blank) {
    const g = rGeo(p);
    return hug(g, { side: rSide(p, blank), angs: [{ id: 'C', w: wOf(asGeo(g), 'ACB'), pen: 'a', right: true }], alt: '角 C が直角の三角形 ABC と、3つの辺に点 D、E、F で接する円 O' });
  },
  text: (p) => `直角三角形（${p.s.map(tx).join('、')}cm）の内接円の半径`,
  ask: (p) => ({ text: `$∠C=90°$ の直角三角形 $ABC$ に、円 $O$ が、点 $D$、$E$、$F$ で内接している。\n$AB=${cm(p.s[0])}$、$BC=${cm(p.s[1])}$、$CA=${cm(p.s[2])}$ のとき、円 $O$ の **半径** を求めよう。` }),
  start: () => '円 O の半径を求める',
  solve(p) {
    const b = steps(),
      g = rGeo(p),
      G = asGeo(g),
      [ab, bc, ca] = p.s,
      x = half(qsub(qadd(bc, ca), ab));
    const alt = '角 C が直角の三角形 ABC と、3つの辺に点 D、E、F で接する円 O';
    let f = lenr.fig(p) as Scene;
    /* 正方形が小さいときは、3つの直角の印が重ならないように、印も小さくする */
    const R = (id: string, k: string): AngSpec => ({ id, w: wOf(G, k), pen: 'a', right: true, ...(g.R < 34 ? { r: 7 } : {}) });
    const sq: LineSpec[] = [segOf(g.P, 'OD', { pen: 'e', w: 3.4 }), segOf(g.P, 'OE', { pen: 'e', w: 3.4 })];
    const up = (part: Part[], big: boolean): { fig: Scene } => ({ fig: (f = hug(g, { side: rSide(p), part, angs: [R('C', 'ACB'), ...(big ? [R('D', 'ODC'), R('E', 'OEC')] : [])], lines: big ? sq : [], alt: alt + (big ? '。半径 OD、OE をひくと、四角形 ODCE は正方形' : '') }, f)) });
    b.start(eq('#e{"半径"}', '"？"'), { label: '問題の図', goal: '円 O の半径を求める', desc: '半径は、中心と **接点** を結ぶとかける。直角に目をつけよう', fig: f });
    const p1: Part[] = [['CD', 'x', 'e', '1'], ['CE', 'x', 'e', '1']];
    b.add(say('四角形 $#e{ODCE}$ は **正方形**'), { label: '半径をひく', goal: '半径と等しい長さをさがす', desc: '半径 $OD$、$OE$ をひくと、接線と垂直。角が4つとも $90°$ で、となり合う辺 $OD$、$OE$ が等しい', quiz: choose('四角形 $ODCE$ は、どんな四角形？', '正方形', [['ふつうの長方形', '$OD$ と $OE$ は、どちらも半径だから、長さが等しいよ'], ['ひし形（直角は無い）', '接点での半径と接線の角は、何度だったかな？']]), why: whyPerp(), ...up([], true) });
    b.add(eq('#e{CD}', '#e{CE}=#e{x}'), { label: '半径を x とおく', goal: '半径と等しい長さを、x で表す', desc: "求める半径を $x'cm'$ とする。正方形の4つの辺は等しいので、$CD$ と $CE$ も $x'cm'$", quiz: choose('半径 $OD$ と等しい長さは？', '$CD$ と $CE$', [['$BD$ と $BF$', '$BD$ は、正方形 $ODCE$ の辺かな？'], ['$AE$ と $AF$', '$AE$ は、正方形 $ODCE$ の辺かな？']]), ...up(p1, true) });
    const eb = `${mx(bc)}-x`,
      ea = `${mx(ca)}-x`;
    const p2: Part[] = [...p1, ['BD', eb, 'a', '2'], ['BF', eb, 'a', '2']];
    b.add(eq('#a{BF}', `#a{BD}=${eb}`), { label: '頂点 B の接線', goal: 'BF を、x で表す', desc: '$BD$ は、$BC$ から $x$ をひいた残り。$BF$ も同じ長さ', quiz: choose('$BF$ を、$x$ を使って表すと？', M(eb), [[M(ea), '$B$ がのっている辺で、長さと $x$ が分かっているのは、$BC$ だよ'], ['$x$', '$x$ は、頂点 $C$ からの接線の長さだよ']]), why: whyTanLen(60), ...up(p2, true) });
    const p3: Part[] = [...p2, ['AE', ea, 'c', '3'], ['AF', ea, 'c', '3']];
    b.add(eq('#c{AF}', `#c{AE}=${ea}`), { label: '頂点 A の接線', goal: 'AF を、x で表す', desc: '同じように、$AE$ は $CA$ から $x$ をひいた残り。$AF$ も同じ長さ', ...up(p3, true) });
    const E = new LinEq(`${eb}+${ea}`, mx(ab));
    b.add(E.line(), { label: '方程式を作る', goal: '斜辺 AB の長さで、式を立てる', desc: `$BF$ と $AF$ をたすと、$AB=${cm(ab)}$ になる`, why: why('なぜ、斜辺で式を立てるの？', '$BC$ と $CA$ は、もう使った。まだ使っていない $AB$ を使うと、$x$ が決まる。', [{ lines: [eq(`#a{(${eb})}+#c{(${ea})}`, mx(ab))] }], '接線の長さを、頂点ごとに同じ色でぬると、まちがえにくい。'), ...up(p3, true) });
    const [vx, vb, va] = [cm(x), cm(qsub(bc, x)), cm(qsub(ca, x))];
    E.solve(b, { fold: true, goal: '方程式を解いて、半径を求める', quiz: false, fig: (d) => (d ? up([['CD', vx, 'e', '1'], ['CE', vx, 'e', '1'], ['BD', vb, 'a', '2'], ['BF', vb, 'a', '2'], ['AE', va, 'c', '3'], ['AF', va, 'c', '3']], true) : null) });
    return b.done({ answer: `円 $O$ の半径は $${vx}$`, check: `面積でもたしかめられる。$△ABC$ は $[1/2]×${mx(bc)}×${mx(ca)}=${mx(half(mul(bc, ca)))}$。中心 $O$ で3つに分けると、$[1/2]×(${mx(ab)}+${mx(bc)}+${mx(ca)})×${mx(x)}=${mx(half(mul(qadd(qadd(ab, bc), ca), x)))}$ で、同じになる。`, doneGoal: '円の半径が分かった！' });
  },
  make: (t) => {
    const [a, b, c] = t.pick(TRIPLES.slice(0, 8));
    return vals('lenr', t.chance(0.5) ? [c, b, a] : [c, a, b]);
  },
};
const mul = (a: Rat, b: Rat): Rat => Q(a.n * b.n, a.d * b.d);
const asGeo = (g: HugGeo): Geo => ({ h: g.h, O: g.O, R: g.R, P: g.P, o: true, lines: [], names: [], alt: '' });

/* ================= 3本の接線と、三角形の周 ================= */

interface PerP {
  q: Rat;
  w: 'per' | 'pa';
}
function perGeo(): HugGeo {
  const g = tanGeo(58, 'PA PB');
  /* 円の、P に近い側の点 C での接線。わざと、かたむける */
  const a = (188 * Math.PI) / 180;
  const C: P2 = [g.O[0] + g.R * Math.cos(a), g.O[1] + g.R * Math.sin(a)],
    u: P2 = [-Math.sin(a), Math.cos(a)];
  const C2: P2 = [C[0] + u[0], C[1] + u[1]];
  const D = meet(g.P.P, g.P.A, C, C2)!,
    E = meet(g.P.P, g.P.B, C, C2)!;
  return { h: 240, P: { ...g.P, C, D, E }, O: g.O, R: g.R, poly: '' };
}
function perFig(p: PerP, st: { mark?: number; done?: boolean; blank?: boolean }, prev?: Scene | null): Scene {
  const g = perGeo(),
    P = g.P;
  const T = (k: string, pen: Pen, tick: number): LineSpec => segOf(P, k, { pen, w: 4.6, tick });
  const lines: LineSpec[] = [...['PA', 'PB'].map((k) => segOf(P, k, { ext: [0, 26] })), segOf(P, 'DE', { ext: [14, 14] })];
  const m = st.mark ?? 0;
  const over = [...(m >= 1 ? [T('DC', 'a', 1), T('DA', 'a', 1)] : []), ...(m >= 2 ? [T('EC', 'd', 2), T('EB', 'd', 2)] : []), ...(m >= 3 ? [segOf(P, 'PD', { pen: 'b', w: 4.6 }), segOf(P, 'PE', { pen: 'b', w: 4.6 })] : [])];
  const cmv = st.blank ? `"①"'cm'` : cm(p.q);
  const names = Object.entries(P).filter(([k]) => k !== 'O').map(([v, q]) => ({ p: q, v, from: v === 'C' ? ([q[0] * 2 - g.O[0], q[1] * 2 - g.O[1]] as P2) : v === 'D' ? E1(P.E, P.D) : v === 'E' ? E1(P.D, P.E) : g.O }));
  const geo: Geo = { h: g.h, O: g.O, R: g.R, P, o: true, lines, names: [...names, { p: g.O, v: 'O' }], alt: '点 P から円 O へひいた接線 PA、PB と、点 C で接する直線 DE。D は PA の上、E は PB の上にある' };
  const full = lenOut('pa', P.P, P.A, g.O, p.w === 'per' ? cmv : st.done ? cm(half(p.q)) : "x'cm'", p.w === 'per' ? 'k' : 'e', 40);
  return figOf(geo, [], { tri: 'PDE', lines: over, els: [rail('rl', P.P, P.A, g.O, 27), full, ...(p.w === 'pa' || st.done ? [txt('per', [58, 22], st.blank ? '"周 ①"\'cm\'' : `"周 "${cm(p.w === 'pa' ? p.q : twice(p.q))}`, { size: 14.5, pen: p.w === 'pa' ? 'b' : 'e', bold: true })] : [])], alt: geo.alt }, prev);
}
/** 点 b の名前を、a とは反対がわに置くための点 */
const E1 = (a: P2, b: P2): P2 => lerpP(b, a, 0.2);
export const per: Sub<PerP> = {
  kind: {
    k: 'per',
    name: '接線でできる三角形の周',
    group: G_TAN,
    sub: '等しい接線の長さを、うつしてたす',
    form: '円の外の点 P から接線 PA、PB をひく。\n点 C での接線が、PA、PB と D、E で交わる。\n{a}＝{0} cm のとき、もう一方は？',
    f: [numField('長さ')],
    o: [{ name: '分かっているもの', items: [{ v: 'per', t: 'PA の長さ' }, { v: 'pa', t: '△PDE の周の長さ' }] }],
    ex: [vals('per', [8], ['per']), vals('per', [30], ['pa']), vals('per', [12], ['per'])],
  },
  read: (v) => ({ w: rOpt(v, 0, ['per', 'pa'] as const), q: rLen(v, 0, v.o[0] === 'pa' ? '周の長さ' : 'PA', 300) }),
  fig: (p, blank) => perFig(p, { blank }),
  text: (p) => (p.w === 'per' ? `3本の接線：PA＝${tx(p.q)}cm のとき △PDE の周` : `3本の接線：△PDE の周 ${tx(p.q)}cm のとき PA`),
  ask: (p) => ({ text: `点 $P$ から円 $O$ に接線 $PA$、$PB$ をひいた。さらに、点 $C$ で円に接する直線が、$PA$、$PB$ と点 $D$、$E$ で交わっている。\n${p.w === 'per' ? `$PA=${cm(p.q)}$ のとき、$△PDE$ の **周の長さ** を求めよう。` : `$△PDE$ の周の長さが $${cm(p.q)}$ のとき、$PA$ の長さを求めよう。`}` }),
  start: (p) => (p.w === 'per' ? '△PDE の周の長さを求める' : 'PA の長さを求める'),
  solve(p) {
    const b = steps();
    let f = perFig(p, {});
    const up = (st: Parameters<typeof perFig>[1]): { fig: Scene } => ({ fig: (f = perFig(p, st, f)) });
    const r = p.w === 'per' ? twice(p.q) : half(p.q);
    b.start(eq('"△PDE の周"', 'PD+DC+CE+EP'), { label: '問題の図', goal: per.start(p), desc: '辺 $DE$ は、接点 $C$ で $DC$ と $CE$ に分かれる。この2つを、**等しい長さの線** におきかえよう', fig: f });
    b.add(eq('#a{DC}', '#a{DA}'), { label: '頂点 D の接線', goal: 'DC を、PA の上にうつす', desc: '$D$ から円への接線は、$DC$ と $DA$ の2本。長さは等しい', quiz: choose('$DC$ と長さが等しいのは？', '$DA$', [['$DP$', '$DP$ は、円に接していないほうの線だよ'], ['$EC$', '$C$ が $DE$ のまん中とは、かぎらないよ']]), why: whyTanLen(64), ...up({ mark: 1 }) });
    b.add(eq('#d{CE}', '#d{EB}'), { label: '頂点 E の接線', goal: 'CE を、PB の上にうつす', desc: '$E$ から円への接線は、$EC$ と $EB$ の2本。長さは等しい', ...up({ mark: 2 }) });
    b.add([eq('"周"', '(PD+#a{DA})+(PE+#d{EB})'), eq('', 'PA+PB')], { label: '2本の接線になる', goal: '周の長さを、PA と PB で表す', desc: '$PD$ と $DA$ をつなぐと $PA$、$PE$ と $EB$ をつなぐと $PB$ になる', quiz: choose('$PD+DA$ は、どの長さ？', '$PA$', [['$PB$', '$D$ は、$PA$ の上の点だよ'], ['$DE$', '$P$ から $D$ を通って、$A$ まで行く長さだね']]), why: why('なぜ、周の長さが接線2本分なの？', '辺 $DE$ を $C$ で切って、**外がわに開く** と、$P$ から $A$、$P$ から $B$ までの線になるから。', [{ fig: perFig(p, { mark: 3 }) }], '$C$ が動いて $DE$ のかたむきが変わっても、周の長さは変わらない。'), ...up({ mark: 3 }) });
    if (p.w === 'per') b.add(eq('"周"', `2×PA=2×${mx(p.q)}=#e{${mx(r)}}`), { label: '計算する', goal: '周の長さを求める', desc: '$PA=PB$ なので、$PA$ の **2倍**', quiz: choose('周の長さを求める式は？', M(`2×${mx(p.q)}`), [[M(`3×${mx(p.q)}`), '3つの辺が、どれも $PA$ と同じ長さではないよ'], [M(mx(p.q)), '$PA$ と $PB$ の、2本分だよ']]), ...up({ mark: 3, done: true }) });
    else b.add(eq('PA', `${mx(p.q)}÷2=#e{${mx(r)}}`), { label: '半分にする', goal: 'PA の長さを求める', desc: '$PA=PB$ で、2つ合わせて周の長さ。だから **半分**', quiz: choose('$PA$ を求める式は？', M(`${mx(p.q)}÷2`), [[M(`${mx(p.q)}÷3`), '3つの辺が、どれも $PA$ と同じ長さではないよ'], [M(`2×${mx(p.q)}`), '周のほうが、$PA$ より長いよ']]), ...up({ mark: 3, done: true }) });
    return b.done({ answer: p.w === 'per' ? `周の長さは $${cm(r)}$` : `$PA=${cm(r)}$`, check: `$PA=PB=${cm(p.w === 'per' ? p.q : r)}$ だから、$PA+PB=${cm(p.w === 'per' ? r : p.q)}$。$C$ の場所が変わっても、同じになる。`, doneGoal: '長さが分かった！' });
  },
  make: (t) => (t.chance(0.6) ? vals('per', [t.ri(4, 19)], ['per']) : vals('per', [t.ri(5, 24) * 2], ['pa'])),
};
export { circ, tanFig, whyIso };
