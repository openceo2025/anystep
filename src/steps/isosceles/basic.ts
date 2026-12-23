/* 二等辺三角形の基本：部分の名前（頂角・底角・底辺）、角を求める、1つの角だけが分かっているとき、頂角の二等分線、方程式で角を求める。 */
import { Q, qadd, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { angleScene, carry, fitTo, foldP, softAngles, softTri, wedge, type AngSpec, type FigSpec, type LineSpec } from '../../figure/anglefig.ts';
import { centroid, mid, polar, rot, triAngles, type P2 } from '../../figure/geom.ts';
import { dim, poly, txt, type El, type Scene } from '../../figure/scene.ts';
import { LinEq } from '../../kit/algebra.ts';
import { choose, quiz, steps, why } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { Quiz } from '../../kit/theme.ts';
import { rNum, rOpt, vals } from '../../kit/vals.ts';
import { plain } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { Chase, foldFrames, whyBase, type Geo } from './chase.ts';
import { G_ISO, GOT, M, dg, dt, evenAng, half, ngv, niceAng, num, numField, rAng, rLen, rest, twice, type Sub } from './base.ts';

/* ================= 部分の名前 ================= */

type Side = 'ab' | 'ba' | 'ca';
type PartName = 't' | 'b' | 'e';
type Dir = 'u' | 's' | 'd';
interface PartP {
  side: Side;
  ask: PartName;
  dir: Dir;
}
/** 頂角の頂点を先頭に、三角形の頂点の名前（反時計まわり） */
const APEX: Record<Side, readonly [string, string, string]> = { ab: ['A', 'B', 'C'], ba: ['B', 'C', 'A'], ca: ['C', 'A', 'B'] };
const PNAME: Record<PartName, string> = { t: '頂角', b: '底角', e: '底辺' };
const DEG: Record<Dir, number> = { u: 0, s: 76, d: 168 };
const tidyS = (a: string, b: string): string => [a, b].sort().join('');

export function partFig(p: PartP, step: number, o: { t?: number; hot?: boolean } = {}): Scene {
  /* step 0 印なし、1 等しい辺、2 頂角、3 底辺、4 底角 */
  const n = APEX[p.side],
    raw = triAngles(67, 67, 100),
    g = centroid(raw);
  const spin = DEG[p.dir] * (1 - (o.t ?? 0));
  const ps = fitTo(raw.map((q) => rot(q, spin, g)) as unknown as [P2, P2, P2], { x0: 60, y0: 30, x1: 283, y1: 172 }, 1.45);
  const c = centroid(ps);
  const L = (id: string, i: number, j: number, x: Partial<LineSpec> = {}): LineSpec => ({ id, a: ps[i], b: ps[j], ...x });
  const s = `${n[0]}${n[1]}`,
    eqs = `${tidyS(n[0], n[1])}=${tidyS(n[0], n[2])}`;
  return angleScene({
    h: 200,
    lines: [L('s1', 0, 1, step ? { tick: 1, ...(step === 1 ? { pen: 'b', w: 4 } : {}) } : {}), L('s2', 0, 2, step ? { tick: 1, ...(step === 1 ? { pen: 'b', w: 4 } : {}) } : {}), L('s3', 1, 2, step >= 3 ? { pen: 'd', w: step === 3 ? 4.5 : 3, ...(step === 3 ? { hot: true } : {}) } : {})],
    angs: [
      ...(step >= 2 ? [{ id: 't', w: wedge(ps[1], ps[0], ps[2]), v: '頂角', pen: 'e', ...(step === 2 ? { hot: true } : {}) } as AngSpec] : []),
      ...(step >= 4 ? [1, 2].map((i): AngSpec => ({ id: `b${i}`, w: wedge(ps[0], ps[i], ps[3 - i]), v: '底角', pen: 'a', ...(step === 4 ? { hot: true } : {}) })) : []),
    ],
    names: ps.map((q, i) => ({ p: q, v: n[i], from: c })),
    alt: `${s ? eqs.replace('=', ' と ') : ''} の長さが等しい二等辺三角形${step >= 2 ? `。頂角は角 ${n[0]}` : ''}${step >= 4 ? `、底角は角 ${n[1]} と角 ${n[2]}` : ''}`,
  });
}
export const part: Sub<PartP> = {
  kind: {
    k: 'part',
    name: '頂角・底角・底辺',
    group: G_ISO,
    sub: 'どこのことか、名前を答える',
    form: '△ABC で {a} のとき、\n{b}はどこ？\n図の向き：{c}',
    f: [],
    o: [
      { name: '等しい辺', items: [{ v: 'ab', t: 'AB＝AC' }, { v: 'ba', t: 'BA＝BC' }, { v: 'ca', t: 'CA＝CB' }] },
      { name: '答えるもの', items: [{ v: 't', t: '頂角' }, { v: 'b', t: '底角' }, { v: 'e', t: '底辺' }] },
      { name: '図の向き', items: [{ v: 'u', t: 'そのまま' }, { v: 's', t: '横向き' }, { v: 'd', t: 'さかさま' }] },
    ],
    ex: [vals('part', [], ['ab', 'b', 's']), vals('part', [], ['ba', 't', 'd']), vals('part', [], ['ca', 'e', 'u'])],
  },
  read: (v) => ({ side: rOpt(v, 0, ['ab', 'ba', 'ca']), ask: rOpt(v, 1, ['t', 'b', 'e']), dir: rOpt(v, 2, ['u', 's', 'd']) }),
  fig: (p) => partFig(p, 1),
  text: (p) => `${{ ab: 'AB＝AC', ba: 'BA＝BC', ca: 'CA＝CB' }[p.side]} の二等辺三角形の${PNAME[p.ask]}`,
  ask: (p) => ({ text: `$△ABC$ は、$${{ ab: 'AB=AC', ba: 'BA=BC', ca: 'CA=CB' }[p.side]}$ の二等辺三角形。\n**${PNAME[p.ask]}** はどこか、答えよう。` }),
  start: (p) => `${PNAME[p.ask]}を見つける`,
  solve(p) {
    const b = steps(),
      n = APEX[p.side],
      [a, x, y] = n,
      s = { ab: 'AB=AC', ba: 'BA=BC', ca: 'CA=CB' }[p.side],
      base = tidyS(x, y);
    const [b1, b2] = [x, y].sort();
    b.start(ctr(s), { label: '問題の図', goal: `${PNAME[p.ask]}を見つける`, desc: '**2つの辺が等しい三角形** を、二等辺三角形という', fig: partFig(p, 0) });
    b.add(ctr(`#b{${s}}`), {
      label: '等しい辺に印をつける',
      goal: '等しい2つの辺から、さがしはじめる',
      desc: `$${s}$ だから、この2つの辺に同じ印をつける。向きではなく、**等しい辺**を見よう`,
      fig: partFig(p, 1),
      quiz: choose('はじめに見るのは、どこ？', '等しい2つの辺', [
        ['いちばん下にある辺', '図の向きがかわると、下にある辺もかわってしまうよ'],
        ['いちばん長い辺', '長さではなく、「等しい」という印を手がかりにしよう'],
      ]),
      why: why('二等辺三角形って、どんな三角形？', '**2つの辺が等しい三角形**。これは、言葉の意味をはっきり決めたもので、**定義** という。', [{ fig: partFig(p, 1), note: '同じ印の辺は、同じ長さ' }], '「底角が等しい」は、定義から証明したこと（**定理**）。定義とは、べつのもの。'),
    });
    b.add(eq('"頂角"', `#e{∠${a}}`), {
      label: '頂角を見つける',
      goal: '等しい2つの辺にはさまれた角をさがす',
      desc: `等しい2つの辺が出会う点は $${a}$。その角 $#e{∠${a}}$ が **頂角**`,
      fig: partFig(p, 2),
      quiz: choose('頂角は、どれ？', `$∠${a}$`, [
        [`$∠${b1}$`, `2つの等しい辺に、はさまれているかな？ $${s}$ の両方に出てくる文字を見よう`],
        [`$∠${b2}$`, `頂角は「等しい2つの辺にはさまれた角」だよ。$${s}$ の両方に出てくる文字は？`],
      ]),
      why: why('なぜ、上にある角とはかぎらないの？', '頂角は「上の角」ではなく、**等しい2つの辺にはさまれた角**。三角形を回しても、かわらない。', [
        { play: (['u', 's', 'd'] as Dir[]).map((dir) => partFig({ ...p, dir }, 2)), note: `向きがかわっても、頂角はずっと $∠${a}$` },
      ]),
    });
    b.add(eq('"底辺"', `#d{"辺 "${base}}`), {
      label: '底辺を見つける',
      goal: '頂角の向かいの辺をさがす',
      desc: `頂角 $∠${a}$ と**向かい合う辺** $#d{${base}}$ が **底辺**。等しい辺ではない、残りの1つ`,
      fig: partFig(p, 3),
      quiz: choose('底辺は、どれ？', `辺 $${base}$`, [
        [`辺 $${tidyS(a, x)}$`, '底辺は、頂角の **向かい** にある辺。等しい2つの辺とは、別の辺だよ'],
        [`辺 $${tidyS(a, y)}$`, '頂角の頂点を通らない辺は、どれかな？'],
      ]),
    });
    b.add(eq('"底角"', `#a{∠${b1}}" と "#a{∠${b2}}`), {
      label: '底角を見つける',
      goal: '底辺の両はしの角をさがす',
      desc: `底辺 $${base}$ の両はしにある $∠${b1}$ と $∠${b2}$ が **底角**。底角は、いつも2つある`,
      fig: partFig(p, 4),
      quiz: choose('底角は、どれ？', `$∠${b1}$ と $∠${b2}$`, [
        [`$∠${a}$ と $∠${b1}$`, `$∠${a}$ は、等しい辺にはさまれた頂角だよ`],
        [`$∠${b2}$ だけ`, '底角は、底辺の両はしに **2つ** あるよ'],
      ]),
      why: whyBase(46, n, '●'),
    });
    if (p.dir !== 'u')
      b.add(say(`底辺が下に来るように回すと、見なれた形になる`), {
        label: '図を回してみる',
        goal: '見なれた向きに直して、確かめる',
        desc: '向きがかわっても、頂角・底辺・底角の場所は同じ',
        fig: partFig(p, 5, { t: 1 }),
        tween: (t) => partFig(p, 5, { t }),
        ms: 1600,
      });
    const ans = { t: `頂角は $∠${a}$`, e: `底辺は 辺 $${base}$`, b: `底角は $∠${b1}$ と $∠${b2}$` }[p.ask];
    return b.done({ answer: ans, check: `頂角は、$${s}$ の両方に出てくる文字 $${a}$ の角。底辺 $${base}$ には、$${a}$ が入っていない。底角は、底辺の両はしの2つ`, doneGoal: `${PNAME[p.ask]}が分かった` });
  },
  make: (t) => vals('part', [], [t.pick(['ab', 'ba', 'ca']), t.pick(['t', 'b', 'b', 'e']), t.pick(['s', 'd', 's', 'u'])]),
};

/* ================= 角を求める ================= */

type Given = 'a' | 'b' | 'e' | 'f';
type Want = 'a' | 'c' | 'e';
interface AngP {
  g: Given;
  w: Want;
  v: Rat;
}
const GKEY: Record<Given, string> = { a: 'BAC', b: 'ABC', e: 'ACD', f: 'CAE' };
const WKEY: Record<Want, string> = { a: 'BAC', c: 'ACB', e: 'ACD' };
const GNAME: Record<Given, string> = { a: '頂角 ∠A', b: '底角 ∠B', e: '∠C の外角', f: '∠A の外角' };
const WNAME: Record<Want, string> = { a: '頂角 ∠A', c: '底角 ∠C', e: '∠C の外角' };
/** 頂角の大きさ */
const apexOfP = (p: AngP): Rat => (p.g === 'a' ? p.v : p.g === 'b' ? rest(p.v, p.v) : p.g === 'e' ? qsub(twice(p.v), Q(180)) : rest(p.v));
function angGeo(p: AngP): Geo & { exact: boolean } {
  const A = num(apexOfP(p)),
    B = (180 - A) / 2;
  const toD = p.g === 'e' || p.w === 'e',
    toE = p.g === 'f';
  const { ps, exact } = softTri(A, B, B, { x0: 46, y0: 28, x1: toD ? 236 : 297, y1: toE ? 138 : 176 }, 18);
  const [a, b, c] = ps;
  const D: P2 = [Math.min(325, c[0] + 76), c[1]],
    E: P2 = polar(a, 52, (Math.atan2(a[1] - b[1], a[0] - b[0]) * 180) / Math.PI);
  const g = centroid(ps);
  return {
    h: 204,
    exact,
    P: { A: a, B: b, C: c, D, E },
    lines: [
      { id: 'ab', a, b, tick: 1 },
      { id: 'ac', a, b: c, tick: 1 },
      { id: 'bc', a: b, b: c },
      ...(toD ? [{ id: 'cd', a: c, b: D }] : []),
      ...(toE ? [{ id: 'ae', a, b: E }] : []),
    ],
    names: [
      { p: a, v: 'A', from: g },
      { p: b, v: 'B', from: g },
      { p: c, v: 'C', from: toD ? [c[0], c[1] + 30] : g },
      ...(toD ? [{ p: D, v: 'D' }] : []),
      ...(toE ? [{ p: E, v: 'E' }] : []),
    ],
    alt: 'AB と AC が等しい二等辺三角形 ABC',
  };
}
const angNames = (p: AngP): Record<string, string> => ({ BAC: '∠A', ABC: '∠B', ACB: '∠C', ...(p.g === 'f' ? { CAE: '∠CAE' } : {}) });
/** 図だけ（入力の画面など） */
function geoFig(g: Geo, given: readonly [key: string, v: string, pen?: AngSpec['pen']][], x: string): Scene {
  const w = (k: string): AngSpec['w'] => wedge(g.P[k[0]], g.P[k[1]], g.P[k[2]]);
  return angleScene({
    h: g.h,
    lines: g.lines,
    names: g.names,
    back: g.back,
    angs: [...given.map(([k, v, pen], i): AngSpec => ({ id: `g${i}`, w: w(k), v, pen: pen ?? (i ? 'd' : 'a') })), { id: 'x', w: w(x), v: 'x', pen: 'e' }],
    alt: g.alt,
  });
}
export { geoFig };
export const angQ: Sub<AngP> = {
  kind: {
    k: 'ang',
    name: '二等辺三角形の角',
    group: G_ISO,
    sub: '頂角・底角・外角から',
    form: 'AB＝AC の二等辺三角形 ABC で、\n{a} が {0}° のとき、\n{b} の大きさは？',
    f: [numField('分かっている角')],
    o: [
      { name: '分かっている角', items: (['a', 'b', 'e', 'f'] as Given[]).map((v) => ({ v, t: GNAME[v] })) },
      { name: '求める角', items: (['c', 'a', 'e'] as Want[]).map((v) => ({ v, t: WNAME[v] })) },
    ],
    ex: [vals('ang', [50], ['a', 'c']), vals('ang', [65], ['b', 'a']), vals('ang', [110], ['e', 'a']), vals('ang', [130], ['f', 'c']), vals('ang', [40], ['a', 'e'])],
    note: '底角は、いつも $90°$ より小さい',
  },
  read(v) {
    const g = rOpt(v, 0, ['a', 'b', 'e', 'f'] as const),
      w = rOpt(v, 1, ['c', 'a', 'e'] as const);
    if (g === w) throw new UserError('分かっている角と、求める角が同じです。べつの角をえらんでください');
    const nm = GNAME[g];
    const q = rAng(v, 0, nm, 0.1, 179.9);
    if (g === 'b' && num(q) >= 90) throw new UserError('底角は、90° より小さい角にしてください（底角2つの和は、180° より小さいため）');
    if (g === 'e' && num(q) <= 90) throw new UserError('底角の外角は、90° より大きい角にしてください（底角は 90° より小さいため）');
    return { g, w, v: q };
  },
  fig: (p, blank) => geoFig(angGeo(p), [[GKEY[p.g], blank ? '①' : dg(p.v)]], WKEY[p.w]),
  text: (p) => `AB＝AC、${GNAME[p.g]}＝${dt(p.v)} のときの ${WNAME[p.w]}`,
  ask: (p) => ({ text: `$△ABC$ は、$AB=AC$ の二等辺三角形。\n$∠x$ の大きさを求めよう。` + (p.g === 'e' || p.w === 'e' ? '\n（点 $D$ は、辺 $BC$ をのばした直線の上にある）' : '') }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      g = angGeo(p),
      T = 'ABC';
    const c = new Chase(b, g, { x: WKEY[p.w], names: angNames(p) });
    const role = { a: '等しい2つの辺にはさまれているから、**頂角**', b: '等しい辺の向かいにあるから、**底角**', e: '$∠C$ の外角', f: '$∠A$ の外角' }[p.g];
    c.start({ [GKEY[p.g]]: p.v }, WKEY[p.w], `分かっている $#a{${dg(p.v)}}$ は、${role}${g.exact ? '' : '（図の角は、見やすい大きさにしてある）'}`);
    const apexA = apexOfP(p);
    if (p.g === 'a') {
      c.bases(T);
      if (p.w === 'e') c.line('ACD', 'ACB');
    } else if (p.g === 'b') {
      c.base(T, 'B', 'C');
      if (p.w === 'a') c.apex(T);
      if (p.w === 'e') c.line('ACD', 'ACB');
      if (p.w === 'c')
        b.add(eq('"頂角"', `180°-${dg(p.v)}×2=${dg(apexA)}`), {
          label: '頂角も出して確かめる',
          goal: '3つの角の和が 180° になるか見る',
          desc: `残りの頂角は ${M(dg(apexA))}。${M(`${dg(apexA)}+${dg(p.v)}+${dg(p.v)}=180°`)} になる`,
          ...(c.set('BAC', apexA, 'g'), c.show(['ABC', 'ACB'])),
          quiz: choose('頂角 $∠A$ の大きさは？', M(dg(apexA)), ngv(apexA, [
            [dg(p.v), p.v, '等しいのは底角どうし。頂角は、$180°$ から底角2つをひいた残りだよ'],
            [dg(rest(p.v)), rest(p.v), '底角は2つあるよ。2つともひこう'],
            [dg(half(rest(p.v))), half(rest(p.v)), '2でわるのは、頂角から底角を出すときだよ'],
          ])),
        });
    } else if (p.g === 'e') {
      c.line('ACB', 'ACD', { label: '底角 ∠C を求める', goal: '外角から、となりの底角を出す', pen: 'c' });
      if (p.w === 'a') {
        c.base(T, 'C', 'B');
        c.apex(T);
      }
    } else if (p.w === 'a') {
      c.line('BAC', 'CAE');
    } else {
      /* 頂角の外角 ＝ 底角2つの和 */
      const r = half(p.v);
      const pn = p.w === 'c' ? 'e' : 'c',
        nC = p.w === 'c' ? '∠x' : '∠C';
      b.group({
        label: '外角から底角を出す',
        goal: '外角は、2つの底角の和になる',
        desc: '$∠CAE$ は、頂角 $∠A$ の外角。はなれている2つの内角は、どちらも底角',
        quiz: choose('$∠CAE$ と等しいのは？', '2つの底角の和', [
          ['底角1つ分', '外角は、はなれている **2つ** の内角の和だよ'],
          ['頂角と底角の和', '頂角は、外角のすぐとなり。はなれている2つの角を見よう'],
        ]),
      });
      c.set('ABC', undefined, pn, p.w === 'c' ? 'x' : '●');
      c.set('ACB', undefined, pn, p.w === 'c' ? 'x' : '●');
      b.step(eq(`#${pn}{∠B}+#${pn}{${nC}}`, `#a{${dg(p.v)}}`), {
        label: '外角の式をつくる',
        desc: '底角は等しいから、同じ大きさの角が2つ',
        ...c.show(['ABC', 'ACB', 'CAE'], { tri: T }),
        why: whyBase(num(apexA), ['A', 'B', 'C'], '●'),
      });
      b.step(eq(`#${pn}{${nC}}`, `#a{${dg(p.v)}}÷2`), { label: '2等分する', desc: '底角は等しいから、2でわると1つ分' });
      c.set('ABC', r, pn);
      c.set('ACB', r, pn);
      b.step(eq(`#${pn}{${nC}}`, `#${pn}{${dg(r)}}`), { label: '底角が分かった', desc: M(`${dg(p.v)}÷2=${dg(r)}`), ...c.show(['ABC', 'ACB'], { tri: T }) });
      if (p.w === 'e') c.line('ACD', 'ACB');
    }
    const B = half(rest(apexA)),
      x = c.q(WKEY[p.w]);
    return b.done({ answer: M(`∠x=${dg(x)}`), check: `頂角 ${M(dg(apexA))}、底角 ${M(dg(B))} が2つ。たすと ${M(`${dg(apexA)}+${dg(B)}+${dg(B)}=180°`)} になる`, doneGoal: GOT });
  },
  make(t, lv) {
    const k = t.pick(lv === 1 ? ['ac', 'ac', 'ac', 'ba', 'ba', 'ba', 'bc', 'ea'] : ['ea', 'fc', 'ae', 'ea', 'fc', 'fe']);
    const v = k[0] === 'a' ? evenAng(t, 24, 130) : k[0] === 'b' ? niceAng(t, 32, 78) : k[0] === 'e' ? niceAng(t, 105, 150) : evenAng(t, 70, 150);
    return vals('ang', [v], [k[0], k[1]]);
  },
};

/* ================= 1つの角だけが分かっているとき（2通り） ================= */

interface KaseP {
  v: Rat;
}
function kaseFig(p: KaseP, st: number): Scene {
  /* st 0：2つの場合を思いうかべる、1：左（頂角）、2：右（底角1つ）、3：右（底角2つ）、4：右の頂角 */
  const v = num(p.v),
    big = v >= 90;
  const [a1, b1] = softAngles([v, (180 - v) / 2, (180 - v) / 2], 20).as;
  const L = fitTo(triAngles(b1, 180 - a1 - b1), { x0: 18, y0: 46, x1: 158, y1: 172 });
  let R: [P2, P2, P2];
  if (big) R = [[258, 120], [218, 52], [298, 52]];
  else {
    const s = softAngles([180 - 2 * v, v, v], 20).as;
    R = fitTo(triAngles(s[1], s[2]), { x0: 186, y0: 46, x1: 326, y1: 172 });
  }
  const V = dg(p.v);
  const tri = (id: string, ps: readonly P2[], o: number): LineSpec[] => [
    { id: id + 'b', a: ps[0], b: ps[1], tick: 1, o },
    { id: id + 'c', a: ps[0], b: ps[2], tick: 1, o },
    { id: id + 'd', a: ps[1], b: ps[2], o },
  ];
  const lo = st >= 2 && st < 5 ? 0.45 : 1,
    ro = st === 1 ? 0.35 : 1;
  const up = big ? Math.min(118, v) : 0;
  const ray = (id: string, q: P2, d: number): LineSpec => ({ id, a: q, b: polar(q, 92, d), o: ro });
  const lines = [...tri('l', L, lo), ...(big ? [ray('rb', R[1], up > 90 ? 180 - (180 - up) : 90), ray('rc', R[2], up > 90 ? 180 - up : 90), { id: 'rd', a: R[1], b: R[2], o: ro }] : tri('r', R, ro))];
  const angs: AngSpec[] = [];
  if (st >= 1) angs.push({ id: 'la', w: wedge(L[1], L[0], L[2]), v: V, pen: 'a', ...(st === 1 ? { hot: true } : { o: lo }) });
  if (big) {
    if (st >= 2) angs.push({ id: 'rb1', w: { o: R[1], a0: 0, a1: Math.max(90, up) }, v: V, pen: 'a' }, { id: 'rc1', w: { o: R[2], a0: 180 - Math.max(90, up), a1: 180 }, v: V, pen: 'a' });
  } else {
    if (st >= 2) angs.push({ id: 'rb1', w: wedge(R[0], R[1], R[2]), v: V, pen: 'a', ...(st === 2 ? { hot: true } : {}) });
    if (st >= 3) angs.push({ id: 'rc1', w: wedge(R[0], R[2], R[1]), v: V, pen: 'a', ...(st === 3 ? { hot: true } : {}) });
    if (st >= 4) angs.push({ id: 'ra', w: wedge(R[1], R[0], R[2]), v: dg(rest(p.v, p.v)), pen: 'e', ...(st === 4 ? { hot: true } : {}), bold: true });
  }
  return angleScene({
    h: 196,
    lines,
    angs,
    els: [txt('tl', [88, 20], '頂角の場合', { size: 14, pen: st === 1 ? 'a' : 'k', o: lo }), txt('tr', [256, 20], '底角の場合', { size: 14, pen: st >= 2 && st < 5 ? 'a' : 'k', o: ro })],
    alt: `${dt(p.v)} が頂角の二等辺三角形と、${dt(p.v)} が底角の二等辺三角形`,
  });
}
export const kase: Sub<KaseP> = {
  kind: {
    k: 'kase',
    name: '1つの角から（場合分け）',
    group: G_ISO,
    sub: '頂角か底角か、分からない',
    form: '二等辺三角形の1つの内角が\n{0}° のとき、頂角の大きさは？',
    f: [numField('1つの内角')],
    ex: [vals('kase', [50]), vals('kase', [100]), vals('kase', [60]), vals('kase', [36])],
    note: '答えが2通りになることがある',
  },
  read: (v) => ({ v: rAng(v, 0, '1つの内角', 1, 179) }),
  fig: (p) => kaseFig(p, 0),
  text: (p) => `1つの内角が ${dt(p.v)} の二等辺三角形の頂角`,
  ask: (p) => ({ text: `ある二等辺三角形の、1つの内角が ${M(dg(p.v))} だった。\nこの三角形の **頂角** の大きさを、ぜんぶ求めよう。` }),
  start: () => '頂角の大きさを、ぜんぶ求める',
  solve(p) {
    const b = steps(),
      V = `#a{${dg(p.v)}}`,
      v = num(p.v),
      top = rest(p.v, p.v);
    b.start(say(`${M(V)} は、**頂角？　底角？**`), { label: '問題を読む', goal: '頂角の大きさを、ぜんぶ求める', desc: `${M(dg(p.v))} が、どの角なのかは書いていない。2つの場合を考えよう`, fig: kaseFig(p, 0) });
    b.add(eq('"頂角"', V), {
      label: '頂角だった場合',
      goal: '1つめの場合を考える',
      desc: `${M(V)} が頂角なら、そのまま答えになる`,
      fig: kaseFig(p, 1),
      quiz: choose(`「1つの内角が ${M(dg(p.v))}」から、分かることは？`, '頂角の場合と、底角の場合を考える', [
        [`頂角が ${M(dg(p.v))} と決まる`, '「頂角」とは書いていないよ。底角かもしれないね'],
        [`底角が ${M(dg(p.v))} と決まる`, '「底角」とは書いていないよ。頂角かもしれないね'],
      ]),
      why: why('なぜ、2つの場合に分けるの？', '「1つの内角」は、頂角のことも、底角のこともあるから。', [{ fig: kaseFig(p, v < 90 ? 3 : 2), note: v < 90 ? `どちらも、${M(dg(p.v))} の角をもつ二等辺三角形` : `底角が ${M(dg(p.v))} だと、三角形にならない` }], '1つ見つけて安心しない。もう1つの場合も、かならず調べよう。'),
    });
    let ans: string;
    if (v >= 90) {
      b.group({
        label: '底角だった場合',
        goal: '2つめの場合を考える',
        desc: `底角は2つある。2つとも ${M(V)} だと、三角形ができるか調べる`,
        quiz: choose(`底角が2つとも ${M(dg(p.v))} の三角形は？`, 'かけない', [
          ['かける', `${M(`${dg(p.v)}×2`)} を計算してみよう。三角形の内角の和は $180°$ だよ`],
          ['1つだけ直せばかける', '二等辺三角形の底角は、2つとも同じ大きさだよ'],
        ]),
      });
      b.step(eq(`${V}×2`, dg(twice(p.v))), { label: '底角2つ分を計算する', desc: `底角2つだけで ${M(dg(twice(p.v)))}`, fig: kaseFig(p, 2) });
      b.step(say(`${M(dg(twice(p.v)))} は $180°$ より小さくないので、**三角形にならない**`), {
        label: '三角形にならない',
        desc: '左右の辺が、上で出会わない。底角の場合は、ない',
        fig: kaseFig(p, 2),
        why: why('なぜ、三角形にならないの？', '三角形の内角は、**3つたして** $180°$。2つだけで $180°$ になると、3つめの角が残らない。', [{ fig: kaseFig(p, 2), note: '左右の辺をのばしても、出会わない' }], '底角は、いつも $90°$ より小さい。'),
      });
      ans = M(dg(p.v));
    } else {
      b.group({
        label: '底角だった場合',
        goal: '2つめの場合を考える',
        desc: `底角は2つとも ${M(V)}。残りが頂角になる`,
        quiz: choose(`底角が ${M(dg(p.v))} のとき、頂角を求める式は？`, M(`180°-${dg(p.v)}×2`), ngv(top, [
          [`(180°-${dg(p.v)})÷2`, half(rest(p.v)), `それは、${M(dg(p.v))} が頂角のときに、底角を求める式だよ`],
          [`180°-${dg(p.v)}`, rest(p.v), '底角は、2つあるよ'],
        ])),
      });
      b.step(say(`もう1つの底角も ${M(V)}`), { label: '底角は2つとも等しい', desc: '二等辺三角形の底角は等しい', fig: kaseFig(p, 3), why: whyBase(num(top), ['A', 'B', 'C'], dg(p.v)) });
      b.step(eq('"頂角"', `180°-${V}×2`), { label: '式にする', desc: '内角の和から、底角2つ分をひく' });
      b.step(eq('"頂角"', `180°-${dg(twice(p.v))}=#e{${dg(top)}}`), { label: '計算する', desc: `こちらの三角形の頂角は ${M(dg(top))}`, fig: kaseFig(p, 4) });
      ans = v === 60 ? '$60°$（正三角形）' : `${M(dg(p.v))} と ${M(dg(top))}`;
    }
    b.add(say(v >= 90 ? `答えは、1つだけ` : v === 60 ? 'どちらも $60°$。3つの角が等しい **正三角形**' : '答えは、**2通り**'), {
      label: '答えをまとめる',
      goal: '2つの場合を、いっしょに書く',
      desc: v >= 90 ? `${M(dg(p.v))} は、頂角の場合だけ` : v === 60 ? '頂角でも底角でも、同じ三角形になる' : `頂角の場合は ${M(dg(p.v))}、底角の場合は ${M(dg(top))}`,
      fig: kaseFig(p, v >= 90 ? 5 : 5),
      quiz: choose('答えは、いくつある？', v >= 90 || v === 60 ? '1つ' : '2つ', [
        [v >= 90 || v === 60 ? '2つ' : '1つ', v >= 90 ? '底角の場合は、三角形ができなかったね' : v === 60 ? '2つの場合の頂角を、くらべてみよう' : '左の三角形も、右の三角形も、問題の文に合っているよ'],
        ['3つ', '頂角の場合と、底角の場合。場合はいくつあったかな'],
      ]),
    });
    return b.done({
      answer: ans,
      check: `頂角が ${M(dg(p.v))} なら、3つの角は ${M(dg(p.v))}、${M(dg(half(rest(p.v))))}、${M(dg(half(rest(p.v))))}。${v < 90 ? `底角が ${M(dg(p.v))} なら ${M(dg(top))}、${M(dg(p.v))}、${M(dg(p.v))}。どちらも、たすと $180°$` : 'たすと $180°$'}`,
      doneGoal: '頂角が、ぜんぶ分かった',
    });
  },
  make: (t) => vals('kase', [t.chance(0.2) ? t.pick([100, 110, 120, 96, 90]) : t.chance(0.08) ? 60 : until(() => { const x = evenAng(t, 28, 84); return x !== 60 && x; })]),
};

/* ================= 頂角の二等分線 ================= */

interface CutP {
  bc: Rat;
  h: Rat;
  ask: 'l' | 'p' | 'b';
}
const cm = (q: Rat): string => `${nMx(q, true)}'cm'`;
function cutGeo(p: CutP): { ps: [P2, P2, P2]; D: P2; exact: boolean } {
  const { ps, exact } = softTri(2 * num(p.h), 90 - num(p.h), 90 - num(p.h), { x0: 50, y0: 50, x1: 293, y1: 186 }, 28);
  return { ps, D: mid(ps[1], ps[2]), exact };
}
/** st 0 問題、1 等しい辺、2 折ったところ（重なり）、3 底辺の半分、4 直角、5 ∠B。k は折り返しのわりあい */
function cutFig(p: CutP, st: number, o: { blank?: boolean; k?: number } = {}): Scene {
  const { ps: [A, B, C], D } = cutGeo(p);
  const g = centroid([A, B, C]);
  const lenD = half(p.bc);
  const angs: AngSpec[] = [{ id: 'h1', w: wedge(B, A, D), v: o.blank ? '②' : dg(p.h), pen: 'a' }];
  if (st >= 1) angs.push({ id: 'h2', w: wedge(D, A, C), v: dg(p.h), pen: 'a' });
  if (st >= 4) angs.push({ id: 'r', w: wedge(C, D, A), right: true, pen: 'd', r: 13 }, { id: 'r2', w: wedge(A, D, B), right: true, pen: 'd', r: 13 });
  if (p.ask === 'b') angs.push({ id: 'x', w: wedge(A, B, C), v: st >= 5 ? dg(rest(Q(90), p.h)) : 'x', pen: 'e', ...(st >= 5 ? { bold: true } : {}) });
  if (p.ask === 'p' && st < 4) angs.push({ id: 'x', w: wedge(A, D, B), v: 'x', pen: 'e' });
  const back: El[] = [];
  if (o.k !== undefined || st >= 2) {
    const k = o.k ?? 1;
    back.push(poly('fold', [A, foldP(B, A, D, k), D], { pen: 'b', fill: st >= 3 && o.k === undefined ? 0.12 : 0.28, line: false, enter: 'none' }));
  }
  const spec: FigSpec = {
    h: 214,
    back,
    lines: [
      { id: 'ab', a: A, b: B, tick: 1, ...(st === 1 ? { pen: 'b', w: 4 } : {}) },
      { id: 'ac', a: A, b: C, tick: 1, ...(st === 1 ? { pen: 'b', w: 4 } : {}) },
      { id: 'bd', a: B, b: D, ...(st >= 2 ? { tick: 2 } : {}), ...(st === 3 ? { pen: 'c', w: 4 } : {}) },
      { id: 'dc', a: D, b: C, ...(st >= 2 ? { tick: 2 } : {}) },
      { id: 'ad', a: A, b: D, ...(st >= 1 ? { pen: 'b' } : {}) },
    ],
    angs,
    names: [
      { p: A, v: 'A', from: g },
      { p: B, v: 'B', from: C },
      { p: C, v: 'C', from: B },
      { p: D, v: 'D', from: A },
    ],
    els: [
      dim('len', C, B, o.blank ? '①' : cm(p.bc), { off: 34, pen: 'c', size: 15 }),
      ...(p.ask === 'l' && st >= 3 ? [txt('lb', mid(B, D), cm(lenD), { dy: -14, size: 15, pen: 'e', bold: true })] : []),
    ],
    alt: `AB と AC が等しい二等辺三角形で、角 A の二等分線と BC の交点が D。BC は ${plain(cm(p.bc))}、角 BAD は ${dt(p.h)}`,
  };
  return angleScene(spec);
}
export const cut: Sub<CutP> = {
  kind: {
    k: 'cut',
    name: '頂角の二等分線',
    group: G_ISO,
    sub: '底辺を垂直に2等分する',
    form: 'AB＝AC の△ABC で、∠A の二等分線と\n辺 BC との交点を D とする。\nBC＝{0} cm、\n∠BAD＝{1}° のとき、\n{a} は？',
    f: [numField('BC の長さ'), numField('∠BAD')],
    o: [{ name: '求めるもの', items: [{ v: 'l', t: 'BD の長さ' }, { v: 'p', t: '∠ADB' }, { v: 'b', t: '∠B' }] }],
    ex: [vals('cut', [8, 25], ['l']), vals('cut', [10, 35], ['b']), vals('cut', [6, 20], ['p'])],
  },
  read: (v) => ({ bc: rLen(v, 0, 'BC の長さ'), h: rAng(v, 1, '∠BAD', 1, 89, '頂角の半分だから、90° より小さい'), ask: rOpt(v, 0, ['l', 'p', 'b'] as const) }),
  fig: (p, blank) => cutFig(p, 0, { blank }),
  text: (p) => `頂角の二等分線 AD と、${{ l: 'BD の長さ', p: '∠ADB の大きさ', b: '∠B の大きさ' }[p.ask]}`,
  ask: (p) => ({ text: `$AB=AC$ の二等辺三角形 $ABC$ で、頂角 $∠A$ の二等分線と底辺 $BC$ との交点を $D$ とする。\n${p.ask === 'l' ? `$BC=${cm(p.bc)}$ のとき、` : p.ask === 'b' ? `$∠BAD=${dg(p.h)}$ のとき、` : ''}${p.ask === 'l' ? '線分 $BD$ の長さ' : `${p.ask === 'p' ? '$∠ADB$' : '$∠B$'}（$∠x$）の大きさ`}を求めよう。` }),
  start: (p) => (p.ask === 'l' ? 'BD の長さを求める' : '∠x の大きさを求める'),
  solve(p) {
    const b = steps(),
      { exact } = cutGeo(p);
    const ax = [polar([0, 0], 1, 90)];
    void ax;
    b.start(eq(p.ask === 'l' ? '#e{BD}' : '#e{∠x}', '"？"'), { label: '問題の図', goal: p.ask === 'l' ? 'BD の長さを求める' : '∠x の大きさを求める', desc: `$AD$ は、頂角 $∠A$ を2等分する線${exact ? '' : '（図の角は、見やすい大きさにしてある）'}`, fig: cutFig(p, 0) });
    b.add(eq('#a{∠CAD}', `#a{∠BAD}=#a{${dg(p.h)}}`), {
      label: '等しい所に印をつける',
      goal: '左と右で、等しい所をさがす',
      desc: '等しい辺 $AB=AC$ と、2等分された角。$AD$ は左右で共通',
      fig: cutFig(p, 1),
      quiz: choose('「$AD$ が $∠A$ の二等分線」から、分かることは？', '$∠BAD=∠CAD$', [
        ['$∠B=∠BAD$', '二等分線は、**1つの角** を同じ大きさ2つに分ける線だよ'],
        ['$AB=BC$', '二等分線から分かるのは、角のこと。どの角が半分になるかな'],
      ]),
      why: why('なぜ、左と右をくらべるの？', '等しい所が **3つ** そろうと、左右の三角形が合同だと言えるから。', [{ fig: cutFig(p, 1), note: '$AB=AC$、$∠BAD=∠CAD$、$AD$ は共通' }]),
    });
    b.add(eq('BD', 'CD'), {
      label: '二等分線で折る',
      goal: '左右が重なることを、確かめる',
      desc: `$AD$ で折ると、左の三角形が右の三角形に**ぴったり重なる**。点 $B$ は点 $C$ に重なる`,
      fig: cutFig(p, 2),
      tween: (t) => (t >= 1 ? cutFig(p, 2) : cutFig(p, 1, { k: t })),
      ms: 2200,
      quiz: choose('$AD$ を折り目にして折ると、点 $B$ はどこに来る？', '点 $C$ に重なる', [
        ['点 $D$ に重なる', '点 $D$ は折り目の上にあるので、動かないよ。$AB$ と $AC$ の長さをくらべてみよう'],
        ['点 $C$ とは、ずれた所', '$∠BAD=∠CAD$ で、$AB=AC$。向きも長さも同じだよ'],
      ]),
      why: why('なぜ、ぴったり重なるの？', '$△ABD$ と $△ACD$ は、**2組の辺とその間の角**がそれぞれ等しいから、合同。', [
        { lines: [eq('AB', 'AC'), eq('∠BAD', '∠CAD'), eq('AD', 'AD')], note: '辺・その間の角・辺（共通）' },
        { play: foldFrames(2 * num(p.h), ['A', 'B', 'C'], dg(rest(Q(90), p.h))), note: '合同だから、$BD=CD$、$∠B=∠C$、$∠ADB=∠ADC$' },
      ], '二等辺三角形でないと、角の二等分線は、辺のまん中を通るとはかぎらない。'),
    });
    if (p.ask === 'l') {
      const r = half(p.bc);
      b.add([eq('#e{BD}', `#c{${cm(p.bc)}}÷2`), eq('#e{BD}', `#e{${cm(r)}}`)], {
        label: '底辺を2等分する',
        goal: '底辺の長さを、2でわる',
        desc: `$BD=CD$ だから、$D$ は底辺のまん中。$BD$ は $BC$ の半分`,
        fig: cutFig(p, 3),
        quiz: choose('$BD$ の長さは？', M(cm(r)), ngv(r, [
          [cm(p.bc), p.bc, 'それは、底辺 $BC$ 全体の長さだよ'],
          [cm(twice(p.bc)), twice(p.bc), '$BD$ は、底辺の一部。$BC$ より短いよ'],
          [cm(qadd(r, Q(1))), qadd(r, Q(1)), '$BD$ と $CD$ をたすと、$BC$ になるかな？'],
        ])),
      });
      b.add(ctr('AD⊥BC'), {
        label: '垂直なことも確かめる',
        goal: '「2等分」と「垂直」を、組でおぼえる',
        desc: '重なる $∠ADB$ と $∠ADC$ は等しくて、たすと $180°$。だから、どちらも $90°$',
        fig: cutFig(p, 4),
        quiz: choose('頂角の二等分線は、底辺をどうする？', '垂直に2等分する', [
          ['2等分するだけ', '長さだけでなく、交わり方（角度）も決まるよ'],
          ['垂直に交わるだけ', '交わり方だけでなく、$BD$ と $CD$ の長さはどうだったかな'],
        ]),
      });
      return b.done({ answer: M(`BD=${cm(r)}`), check: `$BD$ と $CD$ をたすと ${M(`${nMx(r, true)}+${nMx(r, true)}=${nMx(p.bc, true)}`)}。底辺 $BC$ の長さになる。角の大きさは、使わなくても求められた`, doneGoal: 'BD の長さが分かった' });
    }
    b.group({
      label: 'D の角を求める',
      goal: '重なる2つの角から、直角を見つける',
      desc: '折ると重なるので $∠ADB=∠ADC$。2つで一直線になる',
      quiz: choose('$∠ADB$ と $∠ADC$ をたすと、何度？', '$180°$', [
        ['$90°$', '点 $B$、$D$、$C$ は一直線の上にあるよ'],
        ['$360°$', '点 $D$ のまわりの、上がわ半分だけだよ'],
      ]),
    });
    const X2 = p.ask === 'p' ? '#e{∠x}' : '#d{∠ADB}';
    b.step(eq(`${X2}+#d{∠ADC}`, '180°'), {
      label: '一直線の角になる',
      desc: '点 $B$、$D$、$C$ は一直線の上にある',
      why: why('なぜ、垂直と言えるの？', `重なる2つの角は**等しい**。そして、合わせて**一直線** $180°$。だから、半分の $90°$。`, [{ lines: [eq('∠ADB', '∠ADC'), eq('∠ADB+∠ADC', '180°'), eq('∠ADB', '180°÷2=90°')] }], '見た目が直角、では理由にならない。「和が $180°$」を、かならず使う。'),
    });
    b.step(eq(X2, '180°÷2'), { label: '2等分する', desc: '2つは等しいから、半分ずつ' });
    b.step(eq(X2, p.ask === 'p' ? '#e{90°}' : '#d{90°}'), { label: '直角になった', desc: '$AD$ は、底辺 $BC$ に**垂直**。頂角の二等分線は、底辺を垂直に2等分する', fig: cutFig(p, 4) });
    if (p.ask === 'p') return b.done({ answer: '$∠x=90°$', check: '$∠BAD$ や $BC$ が何であっても、いつも $90°$。二等辺三角形なら、頂角の二等分線は底辺に垂直に交わる', doneGoal: GOT });
    const r = rest(Q(90), p.h);
    b.group({
      label: '∠B を求める',
      goal: '左の三角形で、残りの角を出す',
      desc: '$△ABD$ は直角三角形。内角の和から、2つの角をひく',
      quiz: choose('$△ABD$ で、$∠B$ を求める式は？', M(`180°-(90°+${dg(p.h)})`), ngv(r, [
        [`180°-${dg(p.h)}`, rest(p.h), '$△ABD$ には、$90°$ の角もあるよ'],
        [`(180°-${dg(p.h)})÷2`, half(rest(p.h)), `${M(dg(p.h))} は、頂角の**半分**だよ。頂角ぜんぶではないね`],
      ])),
    });
    b.step(eq('#e{∠x}', `180°-(#d{90°}+#a{${dg(p.h)}})`), { label: '式にする', desc: '三角形の内角の和は $180°$' });
    b.step(eq('#e{∠x}', `180°-${dg(qadd(Q(90), p.h))}`), { label: 'かっこの中をたす', desc: M(`90°+${dg(p.h)}=${dg(qadd(Q(90), p.h))}`) });
    b.step(eq('#e{∠x}', `#e{${dg(r)}}`), { label: '計算する', desc: M(`180°-${dg(qadd(Q(90), p.h))}=${dg(r)}`), fig: cutFig(p, 5) });
    return b.done({ answer: M(`∠x=${dg(r)}`), check: `頂角は ${M(`${dg(p.h)}×2=${dg(twice(p.h))}`)}。底角は ${M(`(180°-${dg(twice(p.h))})÷2=${dg(r)}`)}。別の求め方でも、同じになる`, doneGoal: GOT });
  },
  make: (t) => vals('cut', [t.ri(3, 12) * (t.chance(0.8) ? 2 : 1), niceAng(t, 16, 42)], [t.pick(['l', 'p', 'b'])]),
};

/* ================= 方程式で角を求める ================= */

interface RatP {
  big: 't' | 'b';
  how: 'x' | 'p';
  v: Rat;
  /** もとになる角（x とおく角） */
  x: Rat;
}
const ratOf = (big: 't' | 'b', how: 'x' | 'p', v: Rat): Rat => (how === 'x' ? qdiv(Q(180), big === 'b' ? qadd(Q(1), twice(v)) : qadd(Q(2), v)) : qdiv(qsub(Q(180), big === 'b' ? twice(v) : v), Q(3)));
function ratFig(p: RatP, st: number, blank: boolean = false): Scene {
  /* st 0 印だけ、1 x、2 もう一方、3 答え */
  const big = p.how === 'x' ? qmul(p.x, p.v) : qadd(p.x, p.v);
  const top = p.big === 't' ? big : p.x,
    base = p.big === 't' ? p.x : big;
  const { ps: [A, B, C] } = softTri(num(top), num(base), num(base), { x0: 46, y0: 26, x1: 297, y1: 172 }, 26);
  const g = centroid([A, B, C]);
  const ex = p.how === 'x' ? `${blank ? '①×' : nMx(p.v, true)}x` : `x+${blank ? '①' : nMx(p.v, true)}`;
  const lab = (isBig: boolean): string => (st === 3 ? dg(isBig ? big : p.x) : isBig ? (st >= 2 || blank ? ex : '') : st >= 1 || blank ? 'x' : '');
  const mk = (id: string, w: AngSpec['w'], isBig: boolean): AngSpec => ({ id, w, pen: isBig ? 'a' : 'e', ...(lab(isBig) ? { v: lab(isBig) } : {}), ...((st === 1 && !isBig) || (st === 2 && isBig) ? { hot: true } : {}) });
  return angleScene({
    h: 198,
    lines: [
      { id: 'ab', a: A, b: B, tick: 1 },
      { id: 'ac', a: A, b: C, tick: 1 },
      { id: 'bc', a: B, b: C },
    ],
    angs: [mk('a', wedge(B, A, C), p.big === 't'), mk('b', wedge(A, B, C), p.big === 'b'), mk('c', wedge(A, C, B), p.big === 'b')],
    names: [
      { p: A, v: 'A', from: g },
      { p: B, v: 'B', from: g },
      { p: C, v: 'C', from: g },
    ],
    alt: 'AB と AC が等しい二等辺三角形 ABC',
  });
}
const relText = (p: Pick<RatP, 'big' | 'how' | 'v'>): string => {
  const [b, s] = p.big === 't' ? ['頂角', '底角'] : ['底角', '頂角'];
  return p.how === 'x' ? `${b}が、${s}の $${nMx(p.v, true)}$ 倍` : `${b}が、${s}より $${dg(p.v)}$ 大きい`;
};
export const ratio: Sub<RatP> = {
  kind: {
    k: 'ratio',
    name: '方程式で角を求める',
    group: G_ISO,
    sub: '底角が頂角の2倍 など',
    form: '{a} 二等辺三角形。\nもう一方の角とくらべて {0} {b}。\n頂角と底角の大きさは？',
    f: [numField('倍・差の数')],
    o: [
      { name: '大きいほう', items: [{ v: 'b', t: '底角のほうが大きい' }, { v: 't', t: '頂角のほうが大きい' }] },
      { name: '関係', items: [{ v: 'x', t: '倍' }, { v: 'p', t: '° 大きい' }] },
    ],
    ex: [vals('ratio', [2], ['b', 'x']), vals('ratio', [30], ['b', 'p']), vals('ratio', [4], ['t', 'x']), vals('ratio', [15], ['t', 'p'])],
    note: '角の大きさが、分数の度になる数は使えない',
  },
  read(v) {
    const big = rOpt(v, 0, ['b', 't'] as const),
      how = rOpt(v, 1, ['x', 'p'] as const);
    const q = rNum(v.f[0], '数', { noFrac: true, pos: true, max: 175 });
    if (how === 'p' && num(q) >= (big === 'b' ? 90 : 180)) throw new UserError(`差が大きすぎて、三角形になりません。${big === 'b' ? 90 : 180}° より小さい数にしてください`);
    /* 「〜のほうが大きい」なのに 1倍や 0.5倍だと、文と数が合わない */
    if (how === 'x' && num(q) === 1) throw new UserError('1倍だと、頂角と底角が同じ大きさになります（正三角形）。1 より大きい数にしてください');
    if (how === 'x' && num(q) < 1) throw new UserError(`${big === 'b' ? '底角' : '頂角'}のほうが大きいので、「〜倍」の数は 1 より大きくしてください。「半分」のときは、大きいほうを入れかえて、2倍と打ちます`);
    const x = ratOf(big, how, q);
    if (100 % x.d) throw new UserError('この数だと、角の大きさがわり切れません。ほかの数にしてください（2倍、3倍、30° などなら解けます）');
    if (num(x) < 2) throw new UserError('角が小さすぎて、図がつぶれてしまいます。もう少し小さい数にしてください');
    return { big, how, v: q, x };
  },
  fig: (p, blank) => ratFig(p, blank ? 0 : 2, blank),
  text: (p) => `${plain(relText(p).replace(/\$/g, ''))} 二等辺三角形`,
  ask: (p) => ({ text: `${relText(p)}の二等辺三角形がある。\n頂角と底角の大きさを求めよう。`.replace('大きいの', '大きい') }),
  start: () => '頂角と底角の大きさを求める',
  solve(p) {
    const b = steps();
    const [bigN, smN] = p.big === 't' ? ['頂角', '底角'] : ['底角', '頂角'];
    const ex = p.how === 'x' ? coefX(p.v) : `x+${nMx(p.v, true)}`;
    const big = p.how === 'x' ? qmul(p.x, p.v) : qadd(p.x, p.v);
    b.start(say(relText(p)), { label: '問題を読む', goal: '頂角と底角の大きさを求める', desc: '大きさは、どれも分かっていない。**関係**だけが分かっている', fig: ratFig(p, 0) });
    b.add(eq(`"${smN}"`, `#e{x°}`), {
      label: 'x を決める',
      goal: 'もとになる角を x° とおく',
      desc: `「${smN}の〜倍」「${smN}より〜」と、くらべる**もと**になっているのは${smN}。これを $x°$ とする`,
      fig: ratFig(p, 1),
      quiz: choose('どの角を $x°$ とおくと、式がつくりやすい？', smN, [
        [bigN, `${relText(p)}、と書いてある。もとになっているのは、どちらの角かな`],
        ['3つの角の和', '3つの内角の和は、$180°$ と分かっているよ'],
      ]),
      why: why(`なぜ、${smN}を x にするの？`, `もとになる角を $x$ にすると、もう一方が **かけ算・たし算** で表せるから。`, [{ lines: [eq(`"${smN}"`, 'x°'), eq(`"${bigN}"`, `(${ex})°`)], note: 'わり算やひき算を使わずに、式がつくれる' }]),
    });
    b.add(eq(`"${bigN}"`, `#a{(${ex})°}`), {
      label: 'もう一方を x で表す',
      goal: `${bigN}を、x を使った式にする`,
      desc: `${relText(p)}${p.how === 'x' ? 'だ' : ''}から、${bigN}は $(${ex})°$${p.big === 'b' ? '。底角は2つある' : ''}`,
      fig: ratFig(p, 2),
      quiz: choose(`${bigN}を $x$ で表すと？`, M(ex), [
        [M(p.how === 'x' ? `x+${nMx(p.v, true)}` : coefX(p.v)), p.how === 'x' ? '「〜倍」は、たし算かな、かけ算かな？' : '「〜より大きい」は、たし算かな、かけ算かな？'],
        [M(p.how === 'x' ? `[x/${nMx(p.v, true)}]` : `x-${nMx(p.v, true)}`), `${bigN}のほうが${num(big) >= num(p.x) ? '大きい' : '小さい'}よ。式の値が、そうなるかな`],
      ]),
    });
    const L = p.big === 'b' ? `x+${ex}+${ex}` : `${ex}+x+x`;
    const E = new LinEq(L, '180');
    b.add(E.line(), {
      label: '方程式をつくる',
      goal: '内角の和が 180° であることを使う',
      desc: `頂角1つと、**底角2つ**。3つの角をたすと $180°$`,
      quiz: choose('3つの内角から、どんな式がつくれる？', M(`${L}=180`), [
        [M(`x+${ex}=180`), '底角は2つあるよ。角はぜんぶで3つだね'],
        [M(`${p.big === 'b' ? `x+x+${ex}` : `x+${ex}+${ex}`}=180`), `2つあるのは、頂角と底角のどちらかな？`],
        [M(`${L}=360`), '$360°$ は、四角形の内角の和だよ'],
      ]),
      why: whyBase(num(p.big === 't' ? big : p.x), ['A', 'B', 'C'], '●'),
    });
    E.solve(b, { fold: true, goal: 'x の値を求める' });
    const top = p.big === 't' ? big : p.x,
      base = p.big === 't' ? p.x : big;
    b.add(p.how === 'x' ? [eq(`"${smN}"`, `#e{${dg(p.x)}}`), eq(`"${bigN}"`, `${dg(p.x)}×${nMx(p.v, true)}=#a{${dg(big)}}`)] : [eq(`"${smN}"`, `#e{${dg(p.x)}}`), eq(`"${bigN}"`, `${dg(p.x)}+${dg(p.v)}=#a{${dg(big)}}`)], {
      label: '角の大きさを答える',
      goal: 'x の値から、2つの角を出す',
      desc: `$x$ は${smN}の大きさ。${bigN}は、もう一度計算する`,
      fig: ratFig(p, 3),
      quiz: choose(`$x=${nMx(p.x, true)}$ のとき、${bigN}の大きさは？`, M(dg(big)), ngv(big, [
        [dg(p.x), p.x, `それは${smN}の大きさ。$x$ が何だったかを、思い出そう`],
        [dg(rest(p.x)), rest(p.x), '底角は2つあるから、$180°$ からひくだけでは出ないよ'],
        [dg(twice(big)), twice(big), `1つ分の大きさを答えよう`],
      ])),
    });
    return b.done({ answer: `頂角 $${dg(top)}$、底角 $${dg(base)}$`, check: `${M(`${dg(top)}+${dg(base)}+${dg(base)}=180°`)}。${relText(p)}、にもなっている`, doneGoal: '3つの角が、ぜんぶ分かった' });
  },
  make: (t) => {
    const k = t.pick(['bx', 'bx', 'tx', 'bp', 'tp']);
    if (k === 'bx') return vals('ratio', [t.pick([2, 2, 4, 7])], ['b', 'x']);
    if (k === 'tx') return vals('ratio', [t.pick([3, 4, 7, 8, 2])], ['t', 'x']);
    return vals('ratio', [t.ri(2, 15) * 3], [k[0], 'p']);
  },
};
const coefX = (v: Rat): string => (num(v) === 1 ? 'x' : `${nMx(v, true)}x`);
export type { Quiz };
export { carry, quiz, cm };
