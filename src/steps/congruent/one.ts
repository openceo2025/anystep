/* レベル2「合同条件」のつづき：数で考える。
 *   one  3つの長さや角から、三角形が1つに決まるか（コンパスと分度器でかいて、交わる所を数える）
 *   pair 長さと角の数字を見て、合同かどうかを見分ける（残りの角を計算する・対応の順を決める） */
import { Q, qadd, qeq, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { RAD, bounds, centroid, dirOf, dist, lerpP, polar, type P2 } from '../../figure/geom.ts';
import { ang, angTxt, dotp, poly, seg, txt, vtx, type El, type Pen, type Scene, type TxtEl } from '../../figure/scene.ts';
import { choose, steps } from '../../kit/build.ts';
import { left, say } from '../../kit/line.ts';
import { COND, carryTo } from '../../kit/proof.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { nodesStr, rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { nMx, qnum } from '../../math/num.ts';
import { plain } from '../../math/m.ts';
import { G_COND, TURNS } from './cond.ts';
import { titled, type Job, type Part } from './job.ts';
import { FW, ease, lay, laid, moved, shapeEls, sheet, sideLab, triOfAngles, type AngMark, type Shape2, type SideMark, type Turn } from './two.ts';

const nn = (q: Rat): string => nMx(q, true);
const raw = (v: Vals, i: number): string => nodesStr(v.f[i]);

/* ---------------- one：1つに決まる？ ---------------- */

const ITEMS = [
  { v: 'ab', t: 'AB（cm）' },
  { v: 'ca', t: 'CA（cm）' },
  { v: 'bb', t: '∠B（°）' },
  { v: 'cc', t: '∠C（°）' },
  { v: 'aa', t: '∠A（°）' },
];
const NM: Record<string, string> = { ab: 'AB', ca: 'CA', aa: '∠A', bb: '∠B', cc: '∠C' };
type Case = 'sss' | 'sas' | 'asa' | 'aas' | 'ssa';
interface Draft {
  c: Case;
  /** 底にする辺のはし（V に角・1つめの円）と、残りの頂点 */
  V: string;
  U: string;
  X: string;
  s: number;
  sT: string;
  /** V・U でとる角と、V・U からとる長さ */
  aV?: number;
  aU?: number;
  aVT?: string;
  aUT?: string;
  rV?: number;
  rU?: number;
  rVT?: string;
  rUT?: string;
  /** できる頂点（V を (0,0)、U を (s,0) とした座標） */
  xs: P2[];
  /** ちょうど辺の上でくっつく（三角形がつぶれる） */
  flat: boolean;
  /** aas：残りの角（分かっている2つ → 求めた1つ） */
  rest?: { a: string; b: string; at: string; bt: string; c: string; ct: string };
}
const EPS = 1e-9;
/** 辺の名前は、いつも AB・BC・CA の形で書く（問題文の書き方と同じにする） */
const sd = (p: string, q: string): string => ['AB', 'BC', 'CA'].find((s) => s.includes(p) && s.includes(q))!;

function draftOf(v: Vals): { D: Draft; given: { m: string; t: string }[] } {
  const k = [rOpt(v, 0, ITEMS.map((x) => x.v)), rOpt(v, 1, ITEMS.map((x) => x.v))];
  if (k[0] === k[1]) throw new UserError('同じものが2つ入っています。ちがうものをえらんでください');
  const bc = rNum(v.f[0], 'BC', { pos: true });
  const len = (q: Rat, nm: string): number => {
    const x = qnum(q);
    if (x < 2 || x > 12) throw new UserError(`${nm} は、2 cm から 12 cm までにしてください（図をかいて確かめるため）`);
    return x;
  };
  const degs = (q: Rat, nm: string): number => {
    const x = qnum(q);
    if (x < 15 || x > 160) throw new UserError(`${nm} は、15° から 160° までにしてください（図をかいて確かめるため）`);
    return x;
  };
  const val: Record<string, number> = { bc: len(bc, 'BC') },
    tx: Record<string, string> = { bc: raw(v, 0) },
    q: Record<string, Rat> = { bc };
  k.forEach((key, i) => {
    const side = key.length === 2 && (key === 'ab' || key === 'ca');
    q[key] = rNum(v.f[i + 1], NM[key], { pos: true, noFrac: !side });
    val[key] = side ? len(q[key], NM[key]) : degs(q[key], NM[key]);
    tx[key] = raw(v, i + 1);
  });
  const given = [{ m: `BC=${tx.bc}'cm'`, t: `BC＝${plain(tx.bc)} cm` }, ...k.map((key) => (key === 'ab' || key === 'ca' ? { m: `${NM[key]}=${tx[key]}'cm'`, t: `${NM[key]}＝${plain(tx[key])} cm` } : { m: `${NM[key]}=${tx[key]}°`, t: `${NM[key]}＝${plain(tx[key])}°` }))];
  const has = (...a: string[]): boolean => a.every((x) => k.includes(x));
  const mk = (c: Case, V: string, U: string, s: string, o: Partial<Draft>): Draft => ({ c, V, U, X: ['A', 'B', 'C'].find((x) => x !== V && x !== U)!, s: val[s], sT: tx[s], xs: [], flat: false, ...o });
  let D: Draft;
  if (has('ab', 'ca')) D = mk('sss', 'B', 'C', 'bc', { rV: val.ab, rVT: tx.ab, rU: val.ca, rUT: tx.ca });
  else if (has('ab', 'bb')) D = mk('sas', 'B', 'C', 'bc', { aV: val.bb, aVT: tx.bb, rV: val.ab, rVT: tx.ab });
  else if (has('ca', 'cc')) D = mk('sas', 'C', 'B', 'bc', { aV: val.cc, aVT: tx.cc, rV: val.ca, rVT: tx.ca });
  else if (has('bb', 'cc')) D = mk('asa', 'B', 'C', 'bc', { aV: val.bb, aVT: tx.bb, aU: val.cc, aUT: tx.cc });
  else if (has('aa', 'bb') || has('aa', 'cc')) {
    const [g, r] = has('aa', 'bb') ? ['bb', 'cc'] : ['cc', 'bb'];
    const m = qsub(Q(180), qadd(q.aa, q[g]));
    if (qnum(m) <= 0) throw new UserError('2つの角の和が、180° より小さくなるようにしてください（三角形の3つの角の和は 180° です）');
    if (qnum(m) < 10) throw new UserError('残りの角が小さすぎて、図がかけません。角を、もう少し小さくしてください');
    val[r] = qnum(m);
    tx[r] = nn(m);
    D = mk('aas', 'B', 'C', 'bc', { aV: val.bb, aVT: tx.bb, aU: val.cc, aUT: tx.cc, rest: { a: '∠A', at: tx.aa, b: NM[g], bt: tx[g], c: NM[r], ct: tx[r] } });
  } else if (has('ab', 'cc')) D = mk('ssa', 'C', 'B', 'bc', { aV: val.cc, aVT: tx.cc, rU: val.ab, rUT: tx.ab });
  else if (has('ca', 'bb')) D = mk('ssa', 'B', 'C', 'bc', { aV: val.bb, aVT: tx.bb, rU: val.ca, rUT: tx.ca });
  else if (has('ab', 'aa')) D = mk('ssa', 'A', 'B', 'ab', { aV: val.aa, aVT: tx.aa, rU: val.bc, rUT: tx.bc });
  else D = mk('ssa', 'A', 'C', 'ca', { aV: val.aa, aVT: tx.aa, rU: val.bc, rUT: tx.bc });
  solveX(D);
  return { D, given };
}
/** 残りの頂点になれる場所を、ぜんぶ求める */
function solveX(D: Draft): void {
  const s = D.s;
  if (D.c === 'sss') {
    const [a, b] = [D.rV!, D.rU!];
    if (Math.abs(a + b - s) < EPS || Math.abs(a + s - b) < EPS || Math.abs(b + s - a) < EPS) {
      D.flat = true;
      return;
    }
    if (a + b < s || a + s < b || b + s < a) return;
    const x = (a * a + s * s - b * b) / (2 * s);
    D.xs = [[x, Math.sqrt(a * a - x * x)]];
  } else if (D.c === 'sas') D.xs = [polar([0, 0], D.rV!, D.aV!)];
  else if (D.c === 'asa' || D.c === 'aas') {
    if (D.aV! + D.aU! > 180 - EPS) return;
    const r = (s * Math.sin(D.aU! * RAD)) / Math.sin((180 - D.aV! - D.aU!) * RAD);
    D.xs = [polar([0, 0], r, D.aV!)];
    if (r > 5 * s) throw new UserError('この角だと、三角形がとても細長くなって、図がかけません。角を、もう少し小さくしてください');
  } else {
    const h = s * Math.sin(D.aV! * RAD),
      f = s * Math.cos(D.aV! * RAD),
      r = D.rU!;
    if (r < h - EPS) return;
    const m = Math.sqrt(Math.max(0, r * r - h * h));
    const L = m < 1e-6 ? [f] : [f - m, f + m];
    /* 線は V から片方にだけのびる */
    D.xs = L.filter((x) => x > EPS).map((x) => polar([0, 0], x, D.aV!));
  }
}
/** かいた図。n：−1 まだ何もひいていない（底の辺を点線で）、0 底の辺だけ、1 1つめまで、2 2つめまで。tri：色をつける三角形の番号 */
function drawOne(D: Draft, n: number, o: { tri?: number; done?: boolean; both?: boolean } = {}): Scene {
  const V: P2 = [0, 0],
    U: P2 = [D.s, 0];
  const ray = (p: P2, a: number, len: number): P2 => polar(p, len, a);
  const far = Math.max(0, ...D.xs.map((x) => dist(V, x)));
  const foot = D.aV !== undefined ? D.s * Math.cos(D.aV * RAD) : 0;
  const rayV = D.aV === undefined ? 0 : D.xs.length ? far : D.c === 'ssa' ? Math.max(foot * 1.4, D.s * 0.75) : D.s * 0.8;
  const rayU = D.aU === undefined ? 0 : D.xs.length ? Math.max(...D.xs.map((x) => dist(U, x))) : D.s * 0.8;
  /* 円の、かく部分（向きのはんい） */
  const arcs: { id: string; c: P2; r: number; a0: number; a1: number; to: number; t: string }[] = [];
  const span = (id: string, c: P2, r: number, t: string, dirs: number[], w: number): void => {
    arcs.push({ id, c, r, a0: Math.min(...dirs) - w, a1: Math.max(...dirs) + w, to: dirs[0], t });
  };
  if (D.c === 'sss') {
    const [a, b] = [D.rV!, D.rU!];
    if (D.xs.length) {
      span('cV', V, a, D.rVT!, [dirOf(V, D.xs[0])], 20);
      span('cU', U, b, D.rUT!, [dirOf(U, D.xs[0])], 20);
    } else if (a + b <= D.s + EPS) {
      arcs.push({ id: 'cV', c: V, r: a, a0: -14, a1: 62, to: 34, t: D.rVT! }, { id: 'cU', c: U, r: b, a0: 118, a1: 194, to: 146, t: D.rUT! });
    } else if (a > b) arcs.push({ id: 'cV', c: V, r: a, a0: -10, a1: 62, to: 50, t: D.rVT! }, { id: 'cU', c: U, r: b, a0: -14, a1: 62, to: 14, t: D.rUT! });
    /* 2本の半径が、とちゅうで交わらない向きにする（長さの字がぶつからないように） */
    else arcs.push({ id: 'cV', c: V, r: a, a0: 118, a1: 194, to: 166, t: D.rVT! }, { id: 'cU', c: U, r: b, a0: 118, a1: 190, to: 130, t: D.rUT! });
  } else if (D.c === 'sas') span('cV', V, D.rV!, D.rVT!, [D.aV!], 14);
  else if (D.c === 'ssa') {
    const ds = D.xs.map((x) => dirOf(U, x)).map((x) => (x < 0 ? x + 360 : x));
    /* 角の数字に重ならないように、線の根もとのがわは短く */
    if (ds.length) arcs.push({ id: 'cU', c: U, r: D.rU!, a0: Math.min(...ds) - 16, a1: Math.max(...ds) + Math.min(16, (180 - Math.max(...ds)) * 0.3), to: ds[0], t: D.rUT! });
    else {
      const near = foot > 0 ? dirOf(U, polar(V, foot, D.aV!)) : 180;
      arcs.push({ id: 'cU', c: U, r: D.rU!, a0: near - 42, a1: near + 42, to: near, t: D.rUT! });
    }
  }
  /* わくの大きさは、さいごの図に合わせて、はじめから決めておく（とちゅうで大きさが変わらないように） */
  const all: P2[] = [V, U, ...D.xs, ...(D.aV !== undefined ? [ray(V, D.aV, rayV)] : []), ...(D.aU !== undefined ? [ray(U, 180 - D.aU, rayU)] : []), ...arcs.flatMap((a) => [a.a0, (a.a0 + a.a1) / 2, a.a1].map((x) => polar(a.c, a.r, x)))];
  const mir = D.V === 'C';
  const b = bounds(all);
  const k = Math.min((FW - 96) / (b.x1 - b.x0), 142 / Math.max(b.y1 - Math.min(0, b.y0), 1), 60);
  const h = Math.round(Math.max(120, (b.y1 - Math.min(0, b.y0)) * k + 66));
  const cx = (b.x0 + b.x1) / 2;
  const T = (p: P2): P2 => [FW / 2 + (mir ? -1 : 1) * (p[0] - cx) * k, 36 + (p[1] - Math.min(0, b.y0)) * k];
  const dirT = (a: number): number => (mir ? 180 - a : a);
  const pv = T(V),
    pu = T(U),
    px = D.xs.map(T);
  const g: P2 = [(pv[0] + pu[0]) / 2, pv[1] + 40];
  /* 頂点の名前は、その頂点の角を2等分する線の、反対がわに置く */
  const wide = { V: D.aV ?? (D.xs.length ? dirOf(V, D.xs[0]) : 53), U: D.aU ?? (D.xs.length ? 180 - dirOf(U, D.xs[0]) : 53) };
  const inV = polar(pv, 40, dirT(wide.V / 2)),
    inU = polar(pu, 40, dirT(180 - wide.U / 2));
  const ringOf = (a: number): number => Math.min(30, Math.max(20, 9 / Math.sin((Math.min(a, 170) / 2) * RAD)));
  /* 角が大きくて三角形がうすいと、角の大きさの字が、向かいの辺にかかる。そのときは、辺のむこうがわへ出す */
  const bis = D.aV !== undefined && D.aU === undefined && D.xs.length ? Math.min(...D.xs.map((x) => (2 * D.s * dist(V, x) * Math.cos((D.aV! / 2) * RAD)) / (D.s + dist(V, x)))) * k : 99;
  const far2 = D.aV !== undefined && bis < ringOf(D.aV) + 24 ? Math.max(15, bis + 11 - ringOf(D.aV)) : 15;
  /** U から e までの長さの字。まん中に置くと角の大きさの字とぶつかるときは、どちらかへ寄せる */
  const labU = (id: string, e: P2, from: P2): El => {
    const mk = (t: number): TxtEl => sideLab(id, lerpP(pu, e, Math.max(0, 2 * t - 1)), lerpP(pu, e, Math.min(1, 2 * t)), `${D.rUT}'cm'`, from, { pen: 'c', size: 13 });
    const c = D.aV === undefined ? null : polar(pv, ringOf(D.aV) + far2, dirT(D.aV / 2));
    const ok = (l: TxtEl): boolean => !c || Math.abs(l.p[0] + (l.dx ?? 0) - c[0]) > 33 || Math.abs(l.p[1] - (l.dy ?? 0) - c[1]) > 15;
    return [0.5, 0.36, 0.64, 0.26, 0.74].map(mk).find(ok) ?? mk(0.5);
  };
  const el: El[] = [];
  const tri = o.tri !== undefined ? px[o.tri] : null;
  /* 答えのところでは、2つの三角形を、いっしょに見せる */
  if (tri && o.both) el.push(poly('f2', [pv, pu, px[1 - o.tri!]], { pen: 'e', fill: 0.14, w: 2, enter: 'fade' }));
  if (tri) el.push(poly('f', [pv, pu, tri], { pen: o.tri ? 'e' : 'b', fill: 0.18, line: false, enter: 'fade' }));
  el.push(seg('s', pv, pu, n < 0 ? { pen: 'g', dash: true, w: 2 } : { pen: 'c', w: 3 }), sideLab('sl', pv, pu, `${D.sT}'cm'`, g, { pen: n < 0 ? 'g' : 'c' }));
  el.push(vtx('V', pv, D.V, inV, { size: 15, d: 15 }), vtx('U', pu, D.U, inU, { size: 15, d: 15 }));
  /* 底の辺が短いときは、2つの角の大きさの字がぶつかる。ぶつからない組み合わせまで、どちらかを頂点からはなす。中に入りきらなければ、U の字は外がわに書く（0） */
  const lift = ((): { V: number; U: number } => {
    if (D.aV === undefined || D.aU === undefined) return { V: far2, U: 15 };
    const [ra, rb, L] = [ringOf(D.aV), ringOf(D.aU), dist(pv, pu)];
    const S = [15, 23, 31, 39];
    const all2 = S.flatMap((V2) => S.map((U2) => ({ V: V2, U: U2 }))).sort((x, y) => x.V + x.U - y.V - y.U);
    return (
      all2.find((c) => {
        const p = polar([0, 0], ra + c.V, D.aV! / 2),
          q = polar([L, 0], rb + c.U, 180 - D.aU! / 2);
        /* 相手の線をこえていないか（線からのはなれ） */
        const off = (z: P2, o: P2, a: number): number => (z[0] - o[0]) * Math.sin(a * RAD) - (z[1] - o[1]) * Math.cos(a * RAD);
        return (Math.abs(p[0] - q[0]) > 27 || Math.abs(p[1] - q[1]) > 14) && off(p, [L, 0], 180 - D.aU!) < -9 && off(q, [0, 0], D.aV!) > 9;
      }) ?? { V: 15, U: 0 }
    );
  })();
  const angle = (id: string, o2: P2, to: P2, a: number, t: string, end: P2): void => {
    const r = ringOf(a);
    const up = lift[id as 'V' | 'U'];
    el.push(ang(`${id}a`, to, o2, end, { pen: 'c', r, fill: 0.2 }), up ? angTxt(`${id}t`, to, o2, end, `${t}°`, { pen: 'c', size: 13, d: r + up }) : txt(`${id}t`, o2, `${t}°`, { pen: 'c', size: 13, dx: to[0] < o2[0] ? 25 : -25, dy: -15 }));
  };
  const line = (id: string, p: P2, a: number, len: number): P2 => {
    const e = T(ray(p, a, len + 24 / k));
    el.push(seg(id, T(p), e, { pen: 'g', dash: true, w: 1.8 }));
    return e;
  };
  const circle = (a: (typeof arcs)[number]): void => {
    const [x, y] = [dirT(a.a0), dirT(a.a1)];
    el.push({ k: 'arc', id: a.id, c: T(a.c), r: a.r * k, a0: Math.min(x, y), a1: Math.max(x, y), pen: 'g', w: 1.8 });
    /* 半径（コンパスの開き） */
    if (!tri) {
      const e = T(polar(a.c, a.r, a.to)),
        low = T([D.s / 2, D.xs.length ? -1 : -50]);
      el.push(seg(`${a.id}r`, T(a.c), e, { pen: 'c', dash: true, w: 1.8 }), a.id === 'cU' ? labU('cUl', e, low) : sideLab(`${a.id}l`, T(a.c), e, `${a.t}'cm'`, low, { pen: 'c', size: 13 }));
    }
  };
  const find = (id: string): (typeof arcs)[number] | undefined => arcs.find((a) => a.id === id);
  if (n >= 1) {
    if (D.c === 'sss') circle(find('cV')!);
    else angle('V', pv, pu, D.aV!, D.aVT!, line('rV', V, D.aV!, rayV));
  }
  if (n >= 2) {
    if (D.c === 'sss') circle(find('cU')!);
    else if (D.c === 'sas') circle(find('cV')!);
    else if (D.c === 'ssa') circle(find('cU')!);
    else angle('U', pu, pv, D.aU!, D.aUT!, line('rU', U, 180 - D.aU!, rayU));
    px.forEach((p, i) => el.push(dotp(`x${i}`, p, { pen: 'e', r: 5, hot: !tri })));
  }
  if (tri) {
    el.push(seg('tv', pv, tri, { pen: D.rV !== undefined ? 'c' : 'a', w: 3 }), seg('tu', pu, tri, { pen: D.rU !== undefined ? 'c' : 'a', w: 3 }));
    const m = centroid([pv, pu, tri]);
    if (D.rV !== undefined) el.push(sideLab('tvl', pv, tri, `${D.rVT}'cm'`, m, { pen: 'c', size: 13 }));
    if (D.rU !== undefined) el.push(labU('tul', tri, m));
    const inX = polar(tri, 40, (dirOf(tri, pv) + dirOf(tri, pu)) / 2 + (Math.abs(dirOf(tri, pv) - dirOf(tri, pu)) > 180 ? 180 : 0));
    el.push(vtx('X', tri, D.X, D.c === 'ssa' ? pu : inX, { size: 15, d: 15, box: true }));
  }
  const what = [`辺 ${sd(D.V, D.U)}（${plain(D.sT)} cm）をひいた図`, D.c === 'sss' ? `${D.V} から半径 ${plain(D.rVT!)} cm の円` : `${D.V} に ${plain(D.aVT!)}° の角`, D.c === 'sss' ? `${D.U} から半径 ${plain(D.rUT!)} cm の円` : D.c === 'sas' ? `${D.V} から ${plain(D.rVT!)} cm` : D.c === 'ssa' ? `${D.U} から半径 ${plain(D.rUT!)} cm の円` : `${D.U} に ${plain(D.aUT!)}° の角`].slice(0, Math.max(1, n + 1));
  const alt = `${what.join('。')}${n >= 2 ? `。交わる所は ${D.xs.length}か所` : ''}${tri ? '。三角形をかいたところ' : ''}`;
  return sheet(h, alt, el);
}

const one: Part = {
  kind: {
    k: 'one',
    name: '1つに決まる？',
    group: G_COND,
    sub: '長さと角から、かいて数える',
    form: '△ABC を、次の3つでかく。\nBC＝{0} cm\n{a}＝{1}\n{b}＝{2}\n三角形は、1つに決まる？',
    f: [
      { name: 'BC', ops: '.', size: 's' },
      { name: '2つめの大きさ', ops: '.', size: 's' },
      { name: '3つめの大きさ', ops: '.', size: 's' },
    ],
    o: [
      { name: '2つめ', items: ITEMS },
      { name: '3つめ', items: [...ITEMS.slice(1), ITEMS[0]] },
    ],
    ex: [vals('one', [7, 5, 6], ['ab', 'ca']), vals('one', [8, 6, 40], ['ab', 'cc']), vals('one', [6, 5, 50], ['ab', 'bb']), vals('one', [7, 60, 45], ['bb', 'cc']), vals('one', [9, 4, 3], ['ab', 'ca'])],
    note: '長さは 2〜12 cm、角は 15〜160°',
    preview: (v) => {
      const { D } = draftOf(v);
      return drawOne(D, -1);
    },
  },
  read: (v) => oneJob(v),
};

function oneJob(v: Vals): Job {
  const { D, given } = draftOf(v);
  const n = D.xs.length;
  const { V, U, X } = D;
  return {
    text: titled(`${given.map((g) => g.t).join('、')} で、△ABC は1つに決まる？`, `${given.map((g) => g.t).join('、')} の △ABC`),
    ask: { text: `$△ABC$ を、次の3つだけを使ってかく。\n${given.map((g) => `$${g.m}$`).join('、')}\n三角形は、1つに決まる？ 決まらないときは、わけも考えよう。` },
    start: '三角形が、1つに決まるか調べる',
    solve() {
      const b = steps();
      b.start(given.map((g) => left(g.m)), { label: '問題を読む', goal: '三角形が、1つに決まるか調べる', desc: 'コンパスと分度器でかくつもりで、1つずつ図にしていく', fig: drawOne(D, -1) });
      b.add([left(`#c{${sd(V, U)}=${D.sT}'cm'}`)], {
        label: 'はじめの辺をひく',
        goal: '長さの分かっている辺を、1本ひく',
        desc: V === 'A' ? `$∠A$ が分かっているので、$A$ を通る辺 $${sd(V, U)}$ からかきはじめる` : `辺 $${sd(V, U)}$ をひく。残りの頂点 $${X}$ の場所を、これからさがす`,
        fig: drawOne(D, 0),
        quiz:
          V === 'A'
            ? choose('どの辺から、かきはじめるとよい？', `辺 $${sd(V, U)}$`, [['辺 $BC$', `$∠A$ をとるには、点 $A$ が先にいるよ。長さの分かっている、$A$ を通る辺はどれかな？`]])
            : undefined,
      });
      if (D.rest) {
        const r = D.rest;
        b.add([left(`${r.c}=180°-(${r.at}°+${r.bt}°)`), left(`#d{${r.c}=${r.ct}°}`)], {
          label: '残りの角を出す',
          goal: `辺 BC の、両はしの角をそろえる`,
          desc: `$∠A$ は、辺 $BC$ のはしにない。内角の和 $180°$ を使って、$${r.c}$ を先に出しておく`,
          fig: drawOne(D, 0),
          quiz: choose(`$${r.c}$ の大きさは？`, `$${r.ct}°$`, [
            [`$${r.at}°$`, `それは $∠A$ の大きさだよ`],
            [`$${nn(qadd(rNum(v.f[1], ''), rNum(v.f[2], '')))}°$`, 'それは、2つの角をたしたもの。$180°$ からひくのを、わすれていないかな？'],
            [`$${nn(qsub(Q(180), rNum(v.f[1], '')))}°$`, '$180°$ から、2つともひいたかな？'],
          ]),
          why: {
            title: 'なぜ、先に残りの角を出すの？',
            rule: '図をかくには、**ひいた辺の、はしの角** がいる。$∠A$ は向かいにあるので、そのままでは、かきはじめられない。',
            blocks: [{ lines: [left('∠A+∠B+∠C=180°')], note: '2つの角が分かれば、残りの1つも決まる' }],
            warn: '「1組の辺と2つの角」は、残りの角を出すと「1組の辺とその両端の角」になる。',
          },
        });
      }
      first(b, D);
      second(b, D);
      if (n === 0)
        b.add([say(`点 $${X}$ になる所が **無い**`)], {
          label: '三角形ができるか見る',
          goal: `点 ${X} を決められるか見る`,
          desc: D.flat ? 'つぶれて、まっすぐな線になってしまう。三角形はできない' : `$${X}$ の場所が無いので、三角形はできない`,
          fig: drawOne(D, 2),
          why: whyNoTri(D),
        });
      else {
        b.group({
          label: '三角形をかく',
          goal: `点 ${X} と結んで、何通りできるか数える`,
          desc: n === 2 ? '3つの大きさは同じなのに、**形のちがう三角形が2つ** できた' : '三角形が **1つだけ** できた',
        });
        D.xs.forEach((_, i) =>
          b.step([say(n === 2 ? (i ? '近いほうの点でも、もう1つかける' : '遠いほうの点でかく') : `$${X}$ と結ぶと、三角形ができる`)], {
            label: n === 2 ? (i ? '2つめの三角形' : '1つめの三角形') : '結んで三角形にする',
            desc: n === 2 ? (i ? 'こちらも、3つの大きさは問題のとおり。でも、1つめと形がちがう' : '3つの大きさは、どれも問題のとおり') : `残りの辺や角は、結ぶだけで決まってしまう`,
            fig: drawOne(D, 2, { tri: n === 2 ? 1 - i : 0 }),
            ...(i === n - 1 ? { why: whyCount(D) } : {}),
          }),
        );
      }
      const cn: Partial<Record<Case, string>> = { sss: COND.sss, sas: COND.sas, asa: COND.asa, aas: COND.asa };
      const cw = cn[D.c]?.replace('がそれぞれ等しい', '');
      const ans = n === 1 ? '1つに決まる' : n === 2 ? '1つに決まらない（2つできる）' : '三角形ができない';
      b.add([say(n === 1 ? '三角形は **1つに決まる**' : n === 2 ? '三角形は **1つに決まらない**' : 'この3つでは、**三角形ができない**')], {
        label: '答えを決める',
        goal: 'できた三角形の数から答える',
        desc: n === 1 ? (cw ? `決めたのは「${cw}」。合同条件と同じ組み合わせになっている` : 'この数では、たまたま1つに決まった。長さを変えると、2つできることがある') : n === 2 ? `角が、2つの辺の **間にない** から、2つできてしまった` : '長さや角が、つり合っていない',
        fig: n ? drawOne(D, 2, { tri: 0, both: n === 2 }) : drawOne(D, 2),
        quiz: choose('三角形は、1つに決まる？', ans, [
          ['1つに決まる', `点 $${X}$ になる所は、いくつあったかな？`],
          ['1つに決まらない（2つできる）', `点 $${X}$ になる所は、いくつあったかな？ 下がわにできるものは、裏返すと重なるので数えないよ`],
          ['三角形ができない', `点 $${X}$ になる所は、あったかな？`],
        ]),
        why: whyLink(D, cw),
      });
      return b.done({ answer: n === 1 && cw ? `1つに決まる（${cw}）` : ans, check: checkOne(D), doneGoal: '交わる所を数えて、決められた！' });
    },
  };
}
type B = ReturnType<typeof steps>;
/** 2つめの大きさをとる */
function first(b: B, D: Draft): void {
  const { V, U, X } = D;
  if (D.c === 'sss')
    b.add([say(`$${V}$ から、$${D.rVT}$ cm の円をかく`)], {
      label: '2つめの長さをとる',
      goal: `点 ${X} が、どこにあるかを、しぼる`,
      desc: `$${sd(V, X)}=${D.rVT}$ cm だから、$${X}$ は、この円の上のどこかにある`,
      fig: drawOne(D, 1),
      why: {
        title: 'なぜ、円をかくの？',
        rule: `円は、中心から **同じきょり** にある点の集まり。$${V}$ から $${D.rVT}$ cm の所は、ぜんぶこの円の上にある。`,
        blocks: [{ fig: drawOne(D, 1), note: 'コンパスの開きは、かえないこと' }],
        warn: `定規だけで $${X}$ をさがすと、何度もはかりなおすことになる。`,
      },
    });
  else
    b.add([say(`$${V}$ に、$${D.aVT}°$ の角をとる`)], {
      label: D.c === 'sas' || D.c === 'ssa' ? '角をとる' : '片方の角をとる',
      goal: `点 ${X} が、どこにあるかを、しぼる`,
      desc: `$∠${V}=${D.aVT}°$ だから、$${X}$ は、この線の上のどこかにある`,
      fig: drawOne(D, 1),
      why: {
        title: '線の上の、どこにあるの？',
        rule: `角が決まっても、分かるのは **向きだけ**。$${V}$ からどれだけはなれているかは、まだ決まらない。`,
        blocks: [{ fig: drawOne(D, 1), note: `点線の上なら、どこに $${X}$ をとっても、$∠${V}$ は $${D.aVT}°$` }],
        warn: `だから、あと1つ、$${X}$ を決めるものがいる。${D.c === 'ssa' ? `次は、$${U}$ からの長さを使う。` : ''}`,
      },
    });
}
/** 3つめの大きさをとる */
function second(b: B, D: Draft): void {
  const { V, U, X } = D,
    n = D.xs.length;
  const cnt = n === 0 ? (D.flat ? '辺の上で、ちょうどくっつく' : '交わらない') : `**${n}か所** で交わる`;
  const q = (what: string, ok: string, ng: [string, string][]): Quiz[] => choose(what, ok, ng);
  if (D.c === 'sas') {
    b.add([say(`線の上に、$${D.rVT}$ cm をとる`)], { label: '2つめの辺をとる', goal: `点 ${X} の場所を決める`, desc: `$${sd(V, X)}=${D.rVT}$ cm。向きと長さが決まったので、$${X}$ は **1か所** に決まる`, fig: drawOne(D, 2), quiz: q(`点 $${X}$ になる所は、いくつある？`, '1か所', [['2か所', `$${V}$ から出る線は、片方にだけのびているよ`], ['いくつもある', '向きも長さも、決まっているよ']]) });
    return;
  }
  const line = D.c === 'sss' ? '2つの円' : D.c === 'ssa' ? '円と線' : '2本の線';
  const t = D.c === 'sss' ? `$${U}$ から、$${D.rUT}$ cm の円をかく` : D.c === 'ssa' ? `$${U}$ から、$${D.rUT}$ cm の円をかく` : `$${U}$ に、$${D.aUT}°$ の角をとる`;
  const ok = n === 0 ? (D.flat ? '辺の上で、ちょうどくっつく' : '交わらない') : `${n}か所`;
  b.add([say(t)], {
    label: D.c === 'asa' || D.c === 'aas' ? 'もう片方の角をとる' : '3つめの長さをとる',
    goal: `点 ${X} の場所を決める`,
    desc: `${line}は、${cnt}${n ? `。そこが $${X}$` : D.flat ? '。三角形がつぶれてしまう' : ''}`,
    fig: drawOne(D, 2),
    quiz: q(`${line}は、辺 $${sd(V, U)}$ の上がわで、何か所交わる？`, ok, [
      ['1か所', '図をかいて、交わる所を数えてみよう'],
      ['2か所', D.c === 'ssa' ? '円の大きさと、線までのきょりをくらべてみよう' : '上がわだけを数えよう。まっすぐな線や円は、何か所で交わるかな？'],
      ['交わらない', D.c === 'sss' ? '2つの長さの和と、残りの辺の長さを、くらべてみよう' : '線をのばすと、どこかで出会わないかな？'],
    ]),
    why:
      D.c === 'sss'
        ? {
            title: '下がわでも、交わるのでは？',
            rule: '下がわにも同じ三角形ができる。でも、**裏返すと、ぴったり重なる**。合同なので、同じ三角形と考える。',
            blocks: [{ fig: drawOne(D, 2), note: n ? '上がわの交わる所だけを数える' : '上がわにも下がわにも、交わる所が無い' }],
            warn: '「1つに決まる」とは、「かけた三角形が、みんな合同になる」という意味。',
          }
        : D.c === 'ssa'
          ? {
              title: 'なぜ、交わる数が変わるの？',
              rule: `$${U}$ から線までの **いちばん短いきょり** と、円の半径をくらべると分かる。半径が短いと届かず、少し長いと2か所、もっと長いと1か所になる。`,
              blocks: [{ fig: drawOne(D, 2), note: `半径は $${D.rUT}$ cm、辺 $${sd(V, U)}$ は $${D.sT}$ cm` }],
              warn: '角が2つの辺の間にないときは、数によって、できる三角形の数が変わってしまう。',
            }
          : {
              title: n ? 'なぜ、1か所で交わるの？' : 'なぜ、交わらないの？',
              rule: n ? '向きのちがう2本のまっすぐな線は、**1か所でしか交わらない** から。' : '2つの角の和が $180°$ 以上だと、2本の線は、上にいくほどはなれていく。',
              blocks: [{ fig: drawOne(D, 2), note: n ? '点線どうしが出会う所は、1つだけ' : `$${D.aVT}°+${D.aUT}°$ は、$180°$ 以上` }],
              warn: '三角形の内角の和は $180°$。2つの角の和は、かならず $180°$ より小さい。',
            },
  });
}
function whyNoTri(D: Draft): Why {
  if (D.c === 'sss') {
    const a = [
      { n: D.sT, v: D.s },
      { n: D.rVT!, v: D.rV! },
      { n: D.rUT!, v: D.rU! },
    ].sort((x, y) => y.v - x.v);
    return {
      title: 'なぜ、三角形ができないの？',
      rule: '三角形ができるのは、**いちばん長い辺が、残りの2つの辺の和より短い** とき。',
      blocks: [{ lines: [left(`${a[1].n}+${a[2].n}=${nMx(qadd(toRat(a[1].n), toRat(a[2].n)), true)}`)], note: `いちばん長い辺は $${a[0].n}$ cm。残りの2つをつないでも、${D.flat ? 'ちょうど同じ長さなので、まっすぐになる' : '届かない'}` }],
      warn: 'まっすぐ行くのが、いちばん近い。遠回りの2辺のほうが、かならず長くなる。',
    };
  }
  if (D.c === 'ssa')
    return {
      title: 'なぜ、三角形ができないの？',
      rule: `$${D.U}$ からの長さ $${D.rUT}$ cm が短くて、**線まで届かない** から。`,
      blocks: [{ fig: drawOne(D, 2), note: '円が、線とふれあわない' }],
      warn: '長さをもう少し長くすると、2か所で交わるようになる。',
    };
  return { title: 'なぜ、三角形ができないの？', rule: '2つの角の和が $180°$ 以上だと、もう1つの角の分が残らない。', blocks: [{ fig: drawOne(D, 2), note: '2本の線が、出会わない' }], warn: '三角形の3つの角の和は、いつも $180°$。' };
}
const toRat = (s: string): Rat => {
  const [a, b = ''] = s.split('.');
  return Q(Number(a + b), 10 ** b.length);
};
function whyCount(D: Draft): Why {
  if (D.xs.length === 2)
    return {
      title: '2つとも、正しい三角形なの？',
      rule: `どちらも、問題の3つの大きさを守っている。辺 $${sd(D.U, D.X)}$ の長さは同じで、**向きだけ** がちがう。`,
      blocks: [{ play: [drawOne(D, 2), drawOne(D, 2, { tri: 1 }), drawOne(D, 2, { tri: 0 })], note: '円の半径は同じ。だから、2つの点は、どちらも条件に合う' }],
      warn: '1つかいて安心しない。円と線が、ほかの所でも交わっていないか見よう。',
    };
  return {
    title: 'なぜ、だれがかいても同じになるの？',
    rule: `点 $${D.X}$ の場所が **1か所** に決まるから。残りの辺や角は、もう自分ではえらべない。`,
    blocks: [{ play: [drawOne(D, 0), drawOne(D, 1), drawOne(D, 2), drawOne(D, 2, { tri: 0 })], note: '1つずつ決めていくと、さいごは1つの三角形になる' }],
    warn: D.c === 'ssa' ? 'この組み合わせは、数によっては2つできる。いつでも1つに決まるわけではない。' : '決めるのは3つで足りる。4つめは、自動で決まる。',
  };
}
function whyLink(D: Draft, cw: string | undefined): Why {
  return {
    title: '「1つに決まる」と「合同」は、どうつながるの？',
    rule: '1つに決まるなら、**同じ3つをもつ三角形は、みんな合同**。だから、合同条件として使える。',
    blocks: [
      cw
        ? { text: `いまの3つは「${cw}」。だれがかいても同じ三角形になるので、この3つが等しい2つの三角形は、合同といえる。` }
        : { text: `いまの3つは「2組の辺と、その間に **ない** 角」。${D.xs.length === 2 ? '2つできてしまうので' : 'いつも1つに決まるとは言えないので'}、合同条件には入っていない。` },
    ],
    warn: '合同条件をおぼえるときは、「この3つで、1つにかけるかな？」と、図を思いうかべよう。',
  };
}
function checkOne(D: Draft): string {
  const n = D.xs.length;
  if (D.c === 'sss') {
    const a = [
      { t: D.sT, v: D.s },
      { t: D.rVT!, v: D.rV! },
      { t: D.rUT!, v: D.rU! },
    ].sort((x, y) => y.v - x.v);
    const sum = nMx(qadd(toRat(a[1].t), toRat(a[2].t)), true);
    return n ? `いちばん長い辺は $${a[0].t}$ cm。残りの2つの和 $${sum}$ cm のほうが長いので、三角形ができる。` : `残りの2つの辺の和は $${sum}$ cm。いちばん長い辺 $${a[0].t}$ cm ${D.flat ? 'と同じなので、つぶれてしまう' : 'に届かない'}。`;
  }
  if (D.c === 'sas') return `$${D.V}$ から出る2つの辺の長さと、その間の角が決まっている。残りは、結ぶだけ。`;
  if (D.c === 'ssa')
    return n === 2
      ? `できた2つの三角形は、どちらも $${sd(D.V, D.U)}=${D.sT}$ cm、$${sd(D.U, D.X)}=${D.rUT}$ cm、$∠${D.V}=${D.aVT}°$。それでも、重ならない。`
      : n === 1
        ? `ほかに交わる所が無いので、この数では1つ。でも、この形の組み合わせは、合同条件には入っていない。`
        : `$${D.U}$ から線までは、いちばん近い所でも $${D.rUT}$ cm より遠い。だから届かない。`;
  return n ? `2つの角の和は $180°$ より小さい。だから、2本の線はかならず出会う。` : '2つの角の和が $180°$ 以上なので、2本の線は出会わない。';
}

/* ---------------- pair：数字を見て、合同を見分ける ---------------- */

const DA = [
  { v: 'ee', t: '∠E' },
  { v: 'ff', t: '∠F' },
  { v: 'dd', t: '∠D' },
];
const pair: Part = {
  kind: {
    k: 'pair',
    name: '数字で見分ける',
    group: G_COND,
    sub: '長さと角の大きさから',
    form: '△ABC：BC＝{0} cm、\n　∠B＝{1}°、∠C＝{2}°\n△DEF：EF＝{3} cm、\n　{a}＝{4}°、{b}＝{5}°\nこの2つは、合同といえる？\n（右の三角形は {c}）',
    f: [
      { name: 'BC', ops: '.', size: 's' },
      { name: '∠B', ops: '.', size: 's' },
      { name: '∠C', ops: '.', size: 's' },
      { name: 'EF', ops: '.', size: 's' },
      { name: '△DEF の1つめの角', ops: '.', size: 's' },
      { name: '△DEF の2つめの角', ops: '.', size: 's' },
    ],
    o: [{ name: '△DEF の1つめの角', items: DA }, { name: '△DEF の2つめの角', items: [...DA.slice(1), DA[0]] }, TURNS],
    ex: [vals('pair', [6, 50, 70, 6, 60, 70], ['dd', 'ee', 'turn']), vals('pair', [5, 40, 65, 5, 40, 65], ['ee', 'ff', 'flip']), vals('pair', [7, 55, 60, 7, 55, 65], ['ee', 'ff', 'turn'])],
    note: '角は、残りの1つも計算できる',
    preview: (v) => pairPic(pairOf(v)),
  },
  read: (v) => pairJob(v),
};
interface PairData {
  bc: string;
  ef: string;
  sameLen: boolean;
  /** 角の大きさ（∠A・∠B・∠C／∠D・∠E・∠F）。式の記法 */
  l: string[];
  r: string[];
  lq: Rat[];
  rq: Rat[];
  /** 問題に書いてある角（△DEF の番号） */
  known: number[];
  a: P2[];
  b: P2[];
  h: number;
  /** 対応：'def'、'dfe'、合同でなければ null */
  m: 'def' | 'dfe' | null;
}
function pairOf(v: Vals): PairData {
  const len = (i: number, nm: string): Rat => {
    const q = rNum(v.f[i], nm, { pos: true });
    if (qnum(q) > 999) throw new UserError(`${nm} は、999 以下にしてください`);
    return q;
  };
  const dg = (i: number, nm: string): Rat => rNum(v.f[i], nm, { pos: true, max: 170, noFrac: true });
  const k = [rOpt(v, 0, DA.map((x) => x.v)), rOpt(v, 1, DA.map((x) => x.v))];
  if (k[0] === k[1]) throw new UserError('△DEF の角が、同じものになっています。ちがう角をえらんでください');
  const bc = len(0, 'BC'),
    ef = len(3, 'EF');
  const B = dg(1, '∠B'),
    C = dg(2, '∠C'),
    A = qsub(Q(180), qadd(B, C));
  const ix = k.map((x) => ['dd', 'ee', 'ff'].indexOf(x));
  const R: Rat[] = [Q(0), Q(0), Q(0)];
  R[ix[0]] = dg(4, `∠${'DEF'[ix[0]]}`);
  R[ix[1]] = dg(5, `∠${'DEF'[ix[1]]}`);
  const miss = 3 - ix[0] - ix[1];
  R[miss] = qsub(Q(180), qadd(R[ix[0]], R[ix[1]]));
  if (qnum(A) <= 0 || qnum(R[miss]) <= 0) throw new UserError('2つの角の和が、180° より小さくなるようにしてください（三角形の3つの角の和は 180° です）');
  const L = [A, B, C];
  const eq = (x: Rat, y: Rat): boolean => qeq(x, y);
  const sameLen = eq(bc, ef);
  const m = sameLen && eq(L[1], R[1]) && eq(L[2], R[2]) ? 'def' : sameLen && eq(L[1], R[2]) && eq(L[2], R[1]) ? 'dfe' : null;
  /* 辺の対応がちがうのに、たまたま同じ大きさになる場合（30°・60°・90° など）は、ここでは扱わない */
  const sort = (x: Rat[]): string =>
    x
      .map(qnum)
      .sort((p, q) => p - q)
      .join();
  if (!m && sort(L) === sort(R) && Math.abs(qnum(bc) / Math.sin(qnum(A) * RAD) - qnum(ef) / Math.sin(qnum(R[0]) * RAD)) < 1e-6) throw new UserError('この数だと、BC と EF が対応しない、特別な場合になります。辺の長さを変えてください');
  /* 図：見やすい形に直してから、辺の長さの比で大きさを決める（1.3倍まで。小さいほうの字が、つぶれないように） */
  const t1 = triOfAngles(qnum(L[0]), qnum(L[1]), 38).ps,
    t2 = triOfAngles(qnum(R[0]), qnum(R[1]), 38).ps;
  const ratio = Math.min(1.3, Math.max(1 / 1.3, qnum(ef) / qnum(bc)));
  const unitTo = (ps: P2[], w: number): P2[] => {
    const s = w / dist(ps[1], ps[2]);
    return ps.map((p) => [p[0] * s, p[1] * s]);
  };
  const p1 = unitTo(t1, 1),
    p2 = moved(unitTo(t2, ratio), rOpt(v, 2, ['turn', 'flip', 'same']) as Turn);
  const h = 192;
  const b1 = bounds(p1),
    b2 = bounds(p2);
  const w = FW / 2 - 52,
    hh = h - 62;
  const s0 = Math.min(w / (b1.x1 - b1.x0), hh / (b1.y1 - b1.y0), w / (b2.x1 - b2.x0), hh / (b2.y1 - b2.y0));
  /* 重ねたときに、右の三角形の頂点が、わくの上に出ないようにする（左の三角形を下げる。足りなければ、ぜんぶを小さくする） */
  const tall = Math.max(...similarAt(p1, m === 'dfe' ? [p2[0], p2[2], p2[1]] : p2).map((p) => p[1])) - b1.y0;
  const s = Math.min(s0, (h - 44) / tall);
  const put = (ps: P2[], bb: typeof b1, cx: number, low: number = 1e9): P2[] => ps.map((p) => [cx + (p[0] - (bb.x0 + bb.x1) / 2) * s, Math.min(low, h / 2 - ((bb.y1 - bb.y0) / 2) * s) + (p[1] - bb.y0) * s]);
  return { bc: raw(v, 0), ef: raw(v, 3), sameLen, l: [nn(A), raw(v, 1), raw(v, 2)], r: R.map(nn), lq: L, rq: R, known: ix, a: put(p1, b1, FW / 4 + 2, h - 14 - tall * s), b: put(p2, b2, (3 * FW) / 4 - 2), h, m };
}
/** done：計算した角も書く。hot：光らせる角（△ABC・△DEF の番号）と辺 */
function pairPic(P: PairData, o: { done?: boolean; side?: boolean; la?: number[]; ra?: number[]; pens?: (Pen | undefined)[]; rp?: (Pen | undefined)[]; tail?: string } = {}): Scene {
  const g = (vals3: string[], shown: number[], hot: number[] = [], pens: (Pen | undefined)[] = []): (AngMark | null)[] => [0, 1, 2].map((i) => (shown.includes(i) ? { t: `${vals3[i]}°`, pen: pens[i], ...(hot.includes(i) ? { hot: true } : {}) } : null));
  const s = (t: string): (SideMark | null)[] => [null, { t: `${t}'cm'`, ...(o.side ? { hot: true, line: true, pen: P.sameLen ? ('c' as Pen) : ('e' as Pen) } : {}) }, null];
  const pl = o.pens ?? [],
    pr = o.rp ?? (o.pens && P.m === 'dfe' ? [o.pens[0], o.pens[2], o.pens[1]] : (o.pens ?? []));
  const A: Shape2 = { ps: P.a, nm: ['A', 'B', 'C'], s: s(P.bc), g: g(P.l, [1, 2], o.la, pl) },
    B: Shape2 = { ps: P.b, nm: ['D', 'E', 'F'], s: s(P.ef), g: g(P.r, o.done ? [...new Set([...P.known, 1, 2])] : P.known, o.ra, pr) };
  return sheet(P.h, `△ABC（BC ${plain(P.bc)} cm、角 B ${plain(P.l[1])}°、角 C ${plain(P.l[2])}°）と △DEF（EF ${plain(P.ef)} cm、${P.known.map((i) => `角 ${'DEF'[i]} ${plain(P.r[i])}°`).join('、')}）${o.tail ? `。${o.tail}` : ''}`, [...shapeEls('p', A), ...shapeEls('q', B)]);
}
function pairJob(v: Vals): Job {
  const P = pairOf(v);
  const miss = 3 - P.known[0] - P.known[1];
  const need = P.known.includes(0);
  const nb = P.m === 'dfe' ? ['D', 'F', 'E'] : ['D', 'E', 'F'];
  const g = (i: number): string => `∠${'DEF'[i]}=${P.r[i]}°`;
  const angOk = P.m !== null || (qeq(P.lq[1], P.rq[1]) && qeq(P.lq[2], P.rq[2])) || (qeq(P.lq[1], P.rq[2]) && qeq(P.lq[2], P.rq[1]));
  return {
    text: titled(`BC＝${plain(P.bc)}、∠B＝${plain(P.l[1])}°、∠C＝${plain(P.l[2])}°と、EF＝${plain(P.ef)}、${P.known.map((i) => plain(g(i)).replace(/ /g, '')).join('、').replace(/=/g, '＝')}`, `BC＝${plain(P.bc)} の △ABC と、EF＝${plain(P.ef)} の △DEF は合同？`),
    ask: {
      text: `$△ABC$ は、$BC=${P.bc}$ cm、$∠B=${P.l[1]}°$、$∠C=${P.l[2]}°$。\n$△DEF$ は、$EF=${P.ef}$ cm、${P.known.map((i) => `$${g(i)}$`).join('、')}。\nこの2つは、合同といえる？`,
    },
    start: '2つの三角形が、合同か調べる',
    solve() {
      const b = steps();
      b.start([left(`△ABC：BC=${P.bc}'cm'、∠B=${P.l[1]}°、∠C=${P.l[2]}°`), left(`△DEF：EF=${P.ef}'cm'、${P.known.map(g).join('、')}`)], {
        label: '問題を読む',
        goal: '2つの三角形が、合同か調べる',
        desc: 'わかっているのは、どちらも **辺が1つ** と **角が2つ**',
        fig: pairPic(P),
      });
      if (need) {
        const [x, y] = P.known;
        b.add([left(`∠${'DEF'[miss]}=180°-(${P.r[x]}°+${P.r[y]}°)`), left(`#d{∠${'DEF'[miss]}=${P.r[miss]}°}`)], {
          label: '残りの角を計算する',
          goal: '辺の、両はしの角をそろえる',
          desc: `$∠D$ は、辺 $EF$ のはしにない。内角の和 $180°$ から、$∠${'DEF'[miss]}$ を出しておく`,
          fig: pairPic(P, { done: true, ra: [miss], rp: [0, 1, 2].map((i) => (i === miss ? ('d' as Pen) : undefined)), tail: `残りの角 ${'DEF'[miss]} は ${plain(P.r[miss])}°` }),
          quiz: choose(`$∠${'DEF'[miss]}$ の大きさは？`, `$${P.r[miss]}°$`, [
            [`$${nn(qadd(P.rq[x], P.rq[y]))}°$`, 'それは、2つの角をたしたもの。$180°$ からひくのを、わすれていないかな？'],
            [`$${P.r[x]}°$`, `それは $∠${'DEF'[x]}$ の大きさだよ`],
            [`$${nn(qsub(Q(180), P.rq[x]))}°$`, '$180°$ から、2つともひいたかな？'],
          ]),
          why: {
            title: 'なぜ、残りの角を出すの？',
            rule: '「1組の辺とその **両端の** 角」を使うには、辺の両はしの角が分かっていないといけないから。',
            blocks: [{ fig: pairPic(P, { done: true, side: true, ra: [1, 2] }), note: '辺 $EF$ のはしは、$E$ と $F$。だから $∠E$ と $∠F$ を見る' }],
            warn: '角が2つ分かっていれば、残りの1つは、いつでも計算できる。',
          },
        });
      }
      b.add([left(P.sameLen ? `#c{BC=EF=${P.bc}'cm'}` : `#e{BC≠EF}（${P.bc}'cm'と${P.ef}'cm'）`)], {
        label: '辺をくらべる',
        goal: '長さの等しい辺があるか見る',
        desc: P.sameLen ? '長さの等しい辺が、1組見つかった' : '分かっている辺どうしの長さが、ちがっている',
        fig: pairPic(P, { done: true, side: true }),
        quiz: choose('$BC$ と $EF$ の長さは？', P.sameLen ? '等しい' : '等しくない', [[P.sameLen ? '等しくない' : '等しい', '図の大きさではなく、書いてある数字をくらべよう'], ['この図では分からない', '長さの数字が、図に書いてあるよ']]),
      });
      const cmp = P.m === 'dfe' || (!P.m && angOk && !qeq(P.lq[1], P.rq[1])) ? [2, 1] : [1, 2];
      b.add(
        [left(`${cmp[0] === 2 ? `∠B${rel(P.lq[1], P.rq[2])}∠F` : `∠B${rel(P.lq[1], P.rq[1])}∠E`}（${P.l[1]}°と${P.r[cmp[0]]}°）`), left(`${cmp[0] === 2 ? `∠C${rel(P.lq[2], P.rq[1])}∠E` : `∠C${rel(P.lq[2], P.rq[2])}∠F`}（${P.l[2]}°と${P.r[cmp[1]]}°）`)],
        {
          label: '両はしの角をくらべる',
          goal: '辺の両はしの角が、等しいか見る',
          desc: angOk ? (cmp[0] === 2 ? '両はしの角は、2組とも等しい。ただし、$B$ の相手は $F$、$C$ の相手は $E$' : '両はしの角は、$B$ と $E$、$C$ と $F$ が、それぞれ等しい') : '両はしの角の組が、等しくなっていない',
          fig: pairPic(P, { done: true, la: [1, 2], ra: [1, 2], pens: angOk ? [undefined, 'b', 'c'] : [undefined, 'e', 'e'] }),
          quiz: choose('$∠B$ と等しい角は、どれ？', qeq(P.lq[1], P.rq[1]) ? '$∠E$' : qeq(P.lq[1], P.rq[2]) ? '$∠F$' : '$∠E$ とも $∠F$ とも等しくない', [
            ['$∠E$', 'アルファベットの順ではなく、角の大きさをくらべよう'],
            ['$∠F$', '角の大きさの数字を、くらべてみよう'],
            ['$∠E$ とも $∠F$ とも等しくない', '残りの角も計算して、くらべてみたかな？'],
          ]),
          why: {
            title: 'どの角どうしを、くらべればいいの？',
            rule: '等しい辺の、**両はしの角** どうし。大きさが同じものを組にする。左右が入れかわっていても、かまわない。',
            blocks: [{ fig: pairPic(P, { done: true, side: true, la: [1, 2], ra: [1, 2] }), note: '図の向きが変わると、左右の角が入れかわって見える' }],
            warn: '「$B$ と $E$ が対応する」とは、かぎらない。大きさを見て決めよう。',
          },
        },
      );
      const cw = COND.asa;
      if (P.m) {
        b.add([say(`**${cw}**`)], {
          label: '合同条件を言う',
          goal: '使える合同条件を、言葉で言う',
          desc: '等しい辺が1組と、その両はしの角が2組。だから、この条件が使える',
          fig: pairPic(P, { done: true, side: true, la: [1, 2], ra: [1, 2], pens: [undefined, 'b', 'c'] }),
          quiz: choose('使える合同条件は、どれ？', cw, [
            ['1組の辺とその間の角がそれぞれ等しい', '言葉がまざっているよ。角は2つで、辺の **両はし** にあるね'],
            ['3組の角がそれぞれ等しい', '角だけでは、大きさが決まらないよ。等しい辺も使おう'],
            [COND.sas, '等しい辺は、1組だけだよ'],
          ]),
          why: {
            title: '角が3つとも同じだから、ではだめなの？',
            rule: '角だけでは、**大きさ** が決まらない。辺の長さが同じだと分かって、はじめて合同といえる。',
            blocks: [{ text: `$BC=EF=${P.bc}$ cm と、その両はしの角。この3つがそろうと、三角形は1つに決まる。` }],
            warn: '「3組の角がそれぞれ等しい」という合同条件は、無い。',
          },
        });
        const A: Shape2 = { ps: P.a, nm: ['A', 'B', 'C'], pen: 'a', fill: 0.16, vp: ['a', 'b', 'c'] };
        const bb = P.m === 'dfe' ? [P.b[0], P.b[2], P.b[1]] : P.b;
        const B2: Shape2 = { ps: bb, nm: nb, pen: 'b', fill: 0.2, vp: ['a', 'b', 'c'] };
        b.add([left(`△#a{A}#b{B}#c{C}≡△#a{${nb[0]}}#b{${nb[1]}}#c{${nb[2]}}`)], {
          label: '≡ を使って書く',
          goal: '合同を、対応する順に書く',
          desc: `$B$ と $${nb[1]}$、$C$ と $${nb[2]}$ が重なるので、残りは $A$ と $D$。この順にそろえて書く`,
          fig: laid(P.h, '△DEF を △ABC に重ねたところ', A, B2),
          tween: lay(P.h, '△DEF を △ABC に重ねていくところ', A, B2),
          ms: 2200,
          quiz: choose('合同を表す式は、どれ？', `$△ABC≡△${nb.join('')}$`, [
            [`$△ABC≡△${P.m === 'dfe' ? 'DEF' : 'DFE'}$`, `$∠B$ と等しいのは、$∠E$ と $∠F$ の、どちらだったかな？`],
            ['$△ABC≡△EFD$', '$A$ に重なるのは、どの頂点かな？ 角の大きさで考えよう'],
            ['$△ABC≡△FDE$', '$A$ に重なるのは、どの頂点かな？ 角の大きさで考えよう'],
          ]),
          why: {
            title: 'なぜ、いつも DEF の順ではないの？',
            rule: '≡ の左右は、**重なる頂点を同じ順に** 書く。アルファベットの順ではなく、大きさの等しい角で決める。',
            blocks: [{ lines: [left(`#b{∠B}=#b{∠${nb[1]}}=${P.l[1]}°`), left(`#c{∠C}=#c{∠${nb[2]}}=${P.l[2]}°`)], note: `だから、$B$ と $${nb[1]}$、$C$ と $${nb[2]}$ が対応する` }],
            warn: '順がちがうと、ちがう角が等しいという意味になってしまう。',
          },
        });
        return b.done({
          answer: `$△ABC≡△${nb.join('')}$（${cw}）`,
          check: `$∠A=180°-${P.l[1]}°-${P.l[2]}°=${P.l[0]}°$ で、$∠D=${P.r[0]}°$ とも等しい。3つの角が、ぜんぶ組になっている。`,
          doneGoal: '数字から、合同を見つけた！',
        });
      }
      /* 合同でない：重ねてみる */
      const cx = cmp[0] === 2 ? [P.b[0], P.b[2], P.b[1]] : P.b;
      const k = dist(cx[1], cx[2]) / dist(P.a[1], P.a[2]);
      const onto = carryTo(cx, similarAt(P.a, cx));
      const pic = (ps: readonly P2[]): Scene =>
        sheet(P.h, '△DEF を △ABC に重ねても、ぴったりは重ならないところ', [...shapeEls('p', { ps: P.a, nm: ['A', 'B', 'C'], pen: 'a', fill: 0.16 }), ...shapeEls('q', { ps, nm: [], pen: 'b', fill: 0.2, bare: true })]);
      b.add([say(!P.sameLen && angOk ? '形は同じでも、**大きさがちがう**' : '両はしの角がちがうので、**重ならない**')], {
        label: '重ねて確かめる',
        goal: '本当に重ならないか、動かして見る',
        desc: !P.sameLen && angOk ? '角はぴったり合うのに、辺の長さがちがうので、はみ出す' : '辺をそろえても、角の開きがちがうので、頂点が合わない',
        fig: pic(onto(1)),
        tween: (t) => pic(onto(ease(t))),
        ms: 2200,
        quiz: choose('この2つは、合同？', '合同ではない', [
          ['合同', '辺の長さと、両はしの角が、ぜんぶ等しかったかな？'],
          ['角が2組わかれば、合同といえる', '角だけでは、大きさが決まらないよ'],
        ]),
        why: {
          title: 'どこが同じなら、合同といえたの？',
          rule: '1組の辺の長さと、その **両はしの角** が2つとも同じなら、合同。1つでもちがうと、ぴったりは重ならない。',
          blocks: [{ play: [pairPic(P, { done: true }), pic(onto(1))], note: k > 1.01 || k < 0.99 ? '大きさがちがう' : '頂点の場所がずれる' }],
          warn: '数字が似ていても、対応する所がちがえば、合同ではない。',
        },
      });
      return b.done({
        answer: '合同ではない',
        check: !P.sameLen && angOk ? `$BC=${P.bc}$ cm、$EF=${P.ef}$ cm。角がぜんぶ同じでも、辺の長さがちがう。` : `$∠B=${P.l[1]}°$、$∠C=${P.l[2]}°$ に対して、$∠E=${P.r[1]}°$、$∠F=${P.r[2]}°$。両はしの角の組が、合わない。`,
        doneGoal: 'どこがちがうか、数字で言えた！',
      });
    },
  };
}
const rel = (a: Rat, b: Rat): string => (qeq(a, b) ? '=' : '≠');
/** 図形 b を、a の辺 1-2 の場所へ、大きさを変えずに置いたところ（頂点 1 をそろえる） */
export function similarAt(a: readonly P2[], b: readonly P2[]): P2[] {
  const d0 = dirOf(a[1], a[2]),
    up = side(a) > 0 ? 1 : -1;
  const e0 = dirOf(b[1], b[2]),
    eu = side(b) > 0 ? 1 : -1;
  return b.map((p) => {
    const r = dist(b[1], p);
    if (r < 1e-9) return [...a[1]] as P2;
    const t = (dirOf(b[1], p) - e0) * eu;
    return polar(a[1], r, d0 + t * up);
  });
}
const side = (p: readonly P2[]): number => (p[1][0] - p[0][0]) * (p[2][1] - p[0][1]) - (p[1][1] - p[0][1]) * (p[2][0] - p[0][0]);

export const ONE_PARTS: Part[] = [one, pair];
