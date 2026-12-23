/* 相似の意味と、相似比：対応する頂点（name）・三角形の長さ（rat）・四角形の長さと角（ratq）・いつも相似な図形（alw） */
import { UserError } from '../../core/step.ts';
import { add, bounds, dist, lerpP, meet, mul, polar, triAngles, type P2 } from '../../figure/geom.ts';
import { ang, angTxt, circ, ease, sceneProblems, poly, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { choose, steps } from '../../kit/build.ts';
import { ctr, eq, left, say } from '../../kit/line.ts';
import { names } from '../../kit/proof.ts';
import { rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import type { Pen } from '../../math/m.ts';
import { Twin, sheet, sideTag, turnOf, type AMk, type Look, type SLab } from './fig.ts';
import type { Job, Part } from './job.ts';
import { Len } from './len.ts';
import { clamp } from './defs.ts';
import { rLen } from './nest.ts';
import { low, nt, nv, qdiv, qnum, type Rat } from './num.ts';

export const G0 = '相似比と長さ';
const PAIRS: Record<string, string> = { BC: 'EF', CA: 'FD', EF: 'BC', FD: 'CA', CD: 'GH', DA: 'HE', FG: 'BC', GH: 'CD', HE: 'DA' };

/* ---- 三角形の長さ ---- */

interface Rt {
  ab: Rat;
  de: Rat;
  k: string;
  z: Rat;
  way: 'pair' | 'side';
}
function readRat(v: Vals): Rt {
  const k = rOpt(v, 0, ['bc', 'ca', 'ef', 'fd'] as const).toUpperCase(),
    way = rOpt(v, 1, ['pair', 'side'] as const);
  return { ab: rLen(v, 0, 'AB'), de: rLen(v, 1, 'DE'), k, z: rLen(v, 2, k), way };
}
function twinOf(o: Rt): { twin: Twin; labs: SLab[]; angs: AMk[]; ask: string } {
  const r = qdiv(o.de, o.ab),
    big = 'EF FD'.includes(o.k) ? qdiv(o.z, r) : o.z;
  /* 分かっている2辺の割合に合わせた三角形。細くなりすぎないようにする */
  const c = 10,
    y = 10 * clamp(qnum(qdiv(big, o.ab)), 0.55, 1.85);
  const at = 'BC EF'.includes(o.k);
  const A: P2 = [0, 0];
  const p: P2[] = at ? [polar([0, 0], c, 66), [0, 0], [y, 0]] : [A, polar(A, c, 246), polar(A, y, 306)];
  const ask = PAIRS[o.k];
  return {
    twin: new Twin({ p, q: p.map((x) => mul(x, qnum(r))), na: 'ABC', nb: 'DEF', turn: turnOf(`${nt(o.ab)}${nt(o.de)}${o.k}${nt(o.z)}`), row: true }),
    labs: [{ s: 'AB', v: nv(o.ab) }, { s: 'DE', v: nv(o.de) }, { s: o.k, v: nv(o.z) }, { s: ask, v: '#e{x}', pen: 'e' }],
    angs: [{ a: 'BAC', n: 1, pen: 'g' }, { a: 'EDF', n: 1, pen: 'g' }, { a: 'ABC', n: 2, pen: 'g' }, { a: 'DEF', n: 2, pen: 'g' }],
    ask,
  };
}
const ALT = '相似な2つの三角形 ABC と DEF。右の三角形は、向きがちがう';
const rat: Part = {
  kind: {
    k: 'rat',
    name: '三角形の辺の長さ',
    group: G0,
    sub: '対応する辺を求める',
    form: '△ABC ∽ △DEF で、\nAB = {0} cm、DE = {1} cm\n{a} = {2} cm\nのとき、対応する辺は？\n比の作り方：{b}',
    f: ['AB', 'DE', '3つめの長さ'].map((name) => ({ name, ops: '.', size: 's' as const })),
    o: [
      { name: '3つめの辺', items: ['BC', 'CA', 'EF', 'FD'].map((t) => ({ v: t.toLowerCase(), t })) },
      { name: '比の作り方', items: [{ v: 'pair', t: '対応する辺の比' }, { v: 'side', t: 'となり合う辺の比' }] },
    ],
    ex: [vals('rat', [6, 9, 4], ['bc', 'pair']), vals('rat', [8, 6, 9], ['ef', 'pair']), vals('rat', [6, 10, 9], ['ca', 'side'])],
    preview: (v) => {
      const o = readRat(v),
        { twin, labs, angs } = twinOf(o);
      return twin.first({ alt: ALT, labs, angs });
    },
  },
  read(v): Job {
    const o = readRat(v),
      { twin, labs, angs, ask } = twinOf(o);
    const l: Look = { alt: ALT, labs, angs };
    const list = `$AB=${nv(o.ab)}'cm'$、$DE=${nv(o.de)}'cm'$、$${o.k}=${nv(o.z)}'cm'$`;
    return {
      text: `△ABC∽△DEF AB=${nt(o.ab)} DE=${nt(o.de)} ${o.k}=${nt(o.z)} → ${ask}`,
      ask: { text: `$△ABC∽△DEF$ で、${list} のとき、$${ask}$ の長さを求めよう。${o.way === 'side' ? '\n（となり合う辺の比を使って）' : ''}` },
      start: `対応する辺の比から、${ask} を求める`,
      solve() {
        const b = steps();
        b.start([ctr('#a{△ABC}∽#b{△DEF}')], { label: '図を見る', goal: `対応する辺の比から、${ask} を求める`, desc: '記号 $∽$ は「相似」。形は同じで、大きさがちがう。右の三角形は、向きもちがっている', fig: twin.first(l) });
        const L = new Len(b, { pair: ['ABC', 'DEF'], known: { AB: o.ab, DE: o.de, [o.k]: o.z }, twin, from: 'first', way: o.way, alt: ALT, angs });
        const r = L.solve(ask);
        const [m, n] = low(o.ab, o.de);
        return b.done({
          answer: `$${ask}=${r.mx}'cm'$`,
          check: o.way === 'side' ? sideCheck(o, ask, r.v, m, n) : L.check(ask) || `$${ask}=${r.mx}'cm'$ を比の式に入れると、左と右が同じ比になる。`,
          doneGoal: '対応する辺の長さが求められた！',
        });
      },
    };
  },
};

/** となり合う辺の比で解いたときの、たしかめ：図形どうし（△ABC のほうが先）でもくらべる */
function sideCheck(o: Rt, ask: string, x: Rat, m: number, n: number): string {
  const [s, t, p, q] = o.k === 'BC' || o.k === 'CA' ? [o.k, ask, o.z, x] : [ask, o.k, x, o.z];
  const eq = (a: Rat, b: Rat): string => (nv(a) === String(m) && nv(b) === String(n) ? '' : `${nv(a)}:${nv(b)}=`);
  return `図形どうしでもくらべてみると、$AB:DE=${eq(o.ab, o.de)}${m}:${n}$、$${s}:${t}=${eq(p, q)}${m}:${n}$。同じ比になっている！`;
}

/* ---- 四角形の長さと角 ---- */

interface Qd {
  ab: Rat;
  ef: Rat;
  k: string;
  z: Rat;
  A: number;
  B: number;
  C: number;
  D: number;
}
function readQ(v: Vals): Qd {
  const k = rOpt(v, 0, ['bc', 'cd', 'da', 'fg', 'gh', 'he'] as const).toUpperCase();
  const [A, B, C] = ['∠A', '∠B', '∠G'].map((n, i) => rNum(v.f[3 + i], n, { int: true, min: 30, max: 170 }).n);
  const D = 360 - A - B - C;
  if (D < 30 || D > 170) throw new UserError('この3つの角では、残りの角が小さすぎるか、大きすぎます。∠A＋∠B＋∠G が、190°から 330°になるようにしてください');
  return { ab: rLen(v, 0, 'AB'), ef: rLen(v, 1, 'EF'), k, z: rLen(v, 2, k), A, B, C, D };
}
/** 4つの角から、四角形をかく。AB を 10 とし、BC の長さは、4辺が短くなりすぎず、書いてある辺の長さの割合に近い所をさがす */
function quad(o: Qd): P2[] {
  const A: P2 = [0, 0],
    B: P2 = [10, 0];
  let best: P2[] | null = null,
    score = -1;
  /* 書いてある3つめの辺は、AB を 10 とすると、どれだけか（左の四角形の辺でも、右でも、割合は同じ） */
  const left = ['BC', 'CD', 'DA'].indexOf(o.k),
    side = left >= 0 ? left : ['FG', 'GH', 'HE'].indexOf(o.k),
    want = 10 * qnum(qdiv(o.z, left >= 0 ? o.ab : o.ef));
  for (let L = 3; L <= 24; L += 0.5) {
    const C = polar(B, L, 180 - o.B);
    const D = meet(A, polar(A, 1, o.A), C, polar(C, 1, 180 - o.B + 180 - o.C));
    if (!D || D[1] <= 0 || C[1] <= 0) continue;
    /* D が、A と C から見て正しい向きにあるか */
    if (Math.abs(((Math.atan2(D[1], D[0]) * 180) / Math.PI) - o.A) > 1) continue;
    const e = [L, dist(C, D), dist(D, A)];
    const back = (Math.atan2(D[1] - C[1], D[0] - C[0]) * 180) / Math.PI;
    if (Math.abs(((back - (360 - o.B - o.C) + 540) % 360) - 180) > 1) continue;
    const thin = Math.min(10, ...e) / Math.max(10, ...e);
    if (thin < 0.18) continue;
    const s = Math.min(thin, 0.42) - 0.5 * Math.abs(Math.log(e[side] / want));
    if (!best || s > score) [best, score] = [[A, B, C, D], s];
  }
  if (!best) throw new UserError('この角では、四角形が細くなりすぎて、図をかけません。角を変えてください');
  return best;
}
const QALT = '相似な2つの四角形 ABCD と EFGH。右の四角形は、向きがちがう';
function qTwin(o: Qd): { twin: Twin; labs: SLab[]; angs: AMk[]; ask: string } {
  const p = quad(o);
  const ask = PAIRS[o.k] === 'EF' ? 'FG' : o.k === 'BC' ? 'FG' : PAIRS[o.k];
  return {
    twin: new Twin({ p, q: p.map((x) => mul(x, qnum(qdiv(o.ef, o.ab)))), na: 'ABCD', nb: 'EFGH', turn: turnOf(`${o.A}${o.B}${nt(o.z)}`), row: true }),
    labs: [{ s: 'AB', v: nv(o.ab) }, { s: 'EF', v: nv(o.ef) }, { s: o.k, v: nv(o.z) }, { s: ask, v: '#e{x}', pen: 'e' }],
    angs: [{ a: 'DAB', v: `${o.A}°`, pen: 'g' }, { a: 'ABC', v: `${o.B}°`, pen: 'g' }, { a: 'FGH', v: `${o.C}°`, pen: 'g' }],
    ask,
  };
}
/** 4つの角を書いても、字が重ならない形か（出題では、読みやすい形だけを出す） */
export function roomy(v: Vals): boolean {
  const o = readQ(v),
    { twin, labs } = qTwin(o);
  const angs = (['DAB', 'ABC', 'BCD', 'CDA', 'FGH', 'GHE'] as const).map((a, i): AMk => ({ a, v: `${[o.A, o.B, o.C, o.D, o.C, o.D][i]}°`, pen: 'g' }));
  return !sceneProblems(twin.first({ alt: QALT, labs, angs })).length && !sceneProblems(twin.even({ alt: QALT, labs, angs })).length;
}
const ratq: Part = {
  kind: {
    k: 'ratq',
    name: '四角形の辺と角',
    group: G0,
    sub: '相似比・辺・角を求める',
    form: '四角形ABCD ∽ 四角形EFGH で、\nAB = {0} cm、EF = {1} cm\n{a} = {2} cm\n∠A = {3}°、∠B = {4}°\n∠G = {5}°\nのとき、対応する辺と ∠H は？',
    f: [...['AB', 'EF', '3つめの長さ'].map((name) => ({ name, ops: '.', size: 's' as const })), ...['∠A', '∠B', '∠G'].map((name) => ({ name, ops: '', size: 's' as const }))],
    o: [{ name: '3つめの辺', items: ['BC', 'CD', 'DA', 'FG', 'GH', 'HE'].map((t) => ({ v: t.toLowerCase(), t })) }],
    ex: [vals('ratq', [6, 9, 4, 80, 75, 110], ['bc']), vals('ratq', [10, 8, 6, 70, 95, 85], ['fg']), vals('ratq', [4, 6, 5, 100, 70, 80], ['cd'])],
    preview: (v) => {
      const o = readQ(v),
        { twin, labs, angs } = qTwin(o);
      return twin.first({ alt: QALT, labs, angs });
    },
  },
  read(v): Job {
    const o = readQ(v),
      { twin, labs, angs, ask } = qTwin(o);
    const l: Look = { alt: QALT, labs, angs };
    return {
      text: `四角形の相似 AB=${nt(o.ab)} EF=${nt(o.ef)} ${o.k}=${nt(o.z)} → ${ask}、∠H`,
      ask: { text: `四角形 $ABCD$ ∽ 四角形 $EFGH$ で、$AB=${nv(o.ab)}'cm'$、$EF=${nv(o.ef)}'cm'$、$${o.k}=${nv(o.z)}'cm'$、$∠A=${o.A}°$、$∠B=${o.B}°$、$∠G=${o.C}°$。\n(1) $${ask}$ の長さを求めよう。\n(2) $∠H$ の大きさを求めよう。` },
      start: '対応する辺の比と、対応する角を使う',
      solve() {
        const b = steps();
        b.start([ctr('#a{"四角形"ABCD}∽#b{"四角形"EFGH}')], { label: '図を見る', goal: '対応する辺の比と、対応する角を使う', desc: '四角形でも、相似なら、対応する辺の **比** と、対応する角の **大きさ** が、それぞれ等しい', fig: twin.first(l) });
        const L = new Len(b, { pair: ['ABCD', 'EFGH'], known: { AB: o.ab, EF: o.ef, [o.k]: o.z }, twin, from: 'first', alt: QALT, angs });
        const r = L.solve(ask);
        const A3: AMk[] = angs.map((x) => ({ ...x, pen: 'g' }));
        b.add([left(`#c{∠C}=#c{∠G}=${o.C}°`), left('#e{∠H}=#e{∠D}')], {
          label: '対応する角を見る',
          goal: '相似な図形の、対応する角は等しいことを使う',
          desc: `$C$ と $G$、$D$ と $H$ が対応する。大きさが変わっても、角は同じ`,
          fresh: true,
          fig: twin.even({ alt: QALT, angs: [...A3.slice(0, 2), { a: 'FGH', v: `${o.C}°`, pen: 'c', hot: true }, { a: 'BCD', v: `${o.C}°`, pen: 'c', hot: true }, { a: 'GHE', v: '？', pen: 'e' }, { a: 'CDA', v: '？', pen: 'e' }] }),
          quiz: choose('$∠H$ と等しい角は？', '$∠D$', [['$∠C$', '$H$ は、4番目の文字。左の四角形の4番目は？'], ['$∠A$', '対応する順に、1つずつ見くらべよう'], ['$∠B$', '対応する順に、1つずつ見くらべよう']]),
          why: { title: '大きくすると、角も大きくなる？', rule: 'ならない。相似で変わるのは **辺の長さだけ**。角の大きさは、そのまま。', blocks: [{ play: [twin.even({ alt: QALT, angs: A3 }), twin.one({ alt: '2つの四角形を、大きさをそろえて重ねた図' })], note: '大きさをそろえて重ねると、角もぴったり重なる' }], warn: '相似比をかけるのは、長さ。角にはかけない。' },
        });
        b.add([ctr(`#e{∠D}=360°-(${o.A}°+${o.B}°+${o.C}°)=#e{${o.D}°}`)], {
          label: '残りの角を求める',
          goal: '四角形の内角の和から、残りの1つを出す',
          desc: `四角形の内角の和は $360°$。3つの角をひくと $${o.D}°$。だから $∠H$ も $${o.D}°$`,
          fresh: true,
          fig: twin.even({ alt: QALT, angs: [...A3.slice(0, 2), { a: 'BCD', v: `${o.C}°`, pen: 'g' }, { a: 'CDA', v: `${o.D}°`, pen: 'e', hot: true }, { a: 'GHE', v: `${o.D}°`, pen: 'e', hot: true }] }),
          quiz: choose('$∠H$ の大きさは？', `$${o.D}°$`, [[`$${o.C}°$`, 'それは $∠G$ の大きさだよ'], [`$${o.A}°$`, 'それは $∠A$、$∠E$ の大きさだよ'], [`$${Math.abs(180 - o.C)}°$`, '四角形の内角の和は、何度だったかな？']]),
        });
        return b.done({ answer: `$${ask}=${r.mx}'cm'$、$∠H=${o.D}°$`, check: `4つの角の和は $${o.A}°+${o.B}°+${o.C}°+${o.D}°=360°$。長さも、${L.check(ask) || '比の式に入れると、左と右が同じ比になる。'}`, doneGoal: '辺の長さと、角の大きさが分かった！' });
      },
    };
  },
};

/* ---- 対応する順 ---- */

const TRI = triAngles(66, 42, 10);
const name: Part = {
  kind: {
    k: 'name',
    name: '∽ を使って表す',
    group: G0,
    sub: '対応する頂点・辺・角',
    form: '2つの三角形は相似で、\nA と {a}、B と {b}、C と {c} が対応する',
    f: [],
    o: ['A', 'B', 'C'].map((n, i) => ({ name: `${n} に対応する頂点`, items: [0, 1, 2].map((j) => 'DEF'[(i + j) % 3]).map((t) => ({ v: t.toLowerCase(), t })) })),
    ex: [vals('name', [], ['e', 'f', 'd']), vals('name', [], ['f', 'e', 'd']), vals('name', [], ['d', 'f', 'e'])],
    preview: (v) => nameTwin(readName(v)).first({ alt: NALT, angs: nameAngs(readName(v)) }),
  },
  read(v): Job {
    v.f = [];
    const nb = readName(v),
      twin = nameTwin(nb),
      angs = nameAngs(nb);
    const [d, e, f] = names(nb);
    const l: Look = { alt: NALT, angs };
    const perm = ['DEF', 'DFE', 'EDF', 'EFD', 'FDE', 'FED'].filter((x) => x !== nb);
    const flip = turnOf(nb).flip;
    return {
      text: `対応する頂点：A と ${d}、B と ${e}、C と ${f}`,
      ask: { text: '図の2つの三角形は相似で、同じ印の角が等しい。\n(1) 相似であることを、記号 $∽$ を使って表そう。\n(2) 辺 $AB$ に対応する辺と、$∠C$ に対応する角を答えよう。' },
      start: '対応する頂点を見つけて、順にならべる',
      solve() {
        const b = steps();
        b.start([ctr('#a{△ABC}∽#b{△？？？}')], { label: '図を見る', goal: '対応する頂点を見つけて、順にならべる', desc: '同じ数の弧の印がついた角どうしが、対応する角。右の三角形は、向きがちがう', fig: twin.first(l) });
        b.add([left(`#a{A}と#b{${d}}、#a{B}と#b{${e}}、#a{C}と#b{${f}}`)], {
          label: '向きをそろえる',
          goal: '対応する頂点を、見つける',
          desc: flip ? `右の三角形を **裏返して** 向きをそろえると、同じ場所に対応する頂点が来る` : '右の三角形を **回して** 向きをそろえると、同じ場所に対応する頂点が来る',
          fresh: true,
          fig: twin.even(l),
          tween: twin.align(l),
          ms: 2000,
          quiz: choose('頂点 $A$ に対応するのは？', `$${d}$`, [[`$${e}$`, 'どの角にも、弧の印がついているよ。$∠A$ と同じ数の弧は？'], [`$${f}$`, 'どの角にも、弧の印がついているよ。$∠A$ と同じ数の弧は？']]),
          why: flip
            ? { title: '裏返した図形でも、相似と言えるの？', rule: '言える。**回しても、裏返しても、形は変わらない**。', blocks: [{ play: [twin.first(l), twin.align(l)(0.5), twin.even(l), twin.one(l)], note: '裏返してから大きさをそろえると、ぴったり重なる' }], warn: '「向きがちがうから、相似ではない」と思わないこと。' }
            : { title: '相似って、どういうこと？', rule: '**形を変えずに、大きくしたり小さくしたりした図形** は、もとの図形と相似であるという。', blocks: [{ play: [twin.first(l), twin.even(l), twin.one(l)], note: '大きさをそろえると、ぴったり重なる' }], warn: '合同は「形も大きさも同じ」。相似は「形が同じ」。大きさは、ちがってもよい。' },
        });
        b.add([ctr(`#a{△ABC}∽#b{△${nb}}`)], {
          label: '対応する順に書く',
          goal: '対応する頂点が、同じ順番になるように書く',
          desc: `左を $A$、$B$、$C$ の順に書いたら、右は、それぞれに対応する $${d}$、$${e}$、$${f}$ の順に書く`,
          fresh: true,
          fig: twin.one(l),
          tween: twin.join(l),
          ms: 1800,
          quiz: choose('$∽$ を使って表すと？', `$△ABC∽△${nb}$`, perm.slice(0, 3).map((x): [string, string] => [`$△ABC∽△${x}$`, `$${names(x).find((q, i) => q !== nb[i])}$ の場所は、それでよいかな？ $A$、$B$、$C$ の順に、対応する相手を書こう`])),
          why: { title: 'なぜ、対応する順に書くの？', rule: '順がそろっていると、図を見なくても **対応する辺や角がすぐ分かる** から。', blocks: [{ lines: [ctr(`△#c{AB}C∽△#c{${d + e}}${f}`), ctr(`△A#d{BC}∽△${d}#d{${e + f}}`)], note: `1番目と2番目の文字をとると、$AB$ と $${d + e}$ が対応すると分かる` }], warn: 'アルファベットの順に書けばよい、というわけではない。' },
        });
        const s = d + e;
        b.add([left(`#c{"辺"AB}と#c{"辺"${s}}`)], {
          label: '対応する辺を言う',
          goal: '記号の順番から、対応する辺を読みとる',
          desc: `$AB$ は、1番目と2番目の文字。右も、1番目と2番目の文字をとると $${s}$`,
          fresh: true,
          fig: twin.even({ ...l, labs: [{ s: 'AB', v: '', pen: 'c', hot: true }, { s, v: '', pen: 'c', hot: true }] }),
          quiz: choose('辺 $AB$ に対応する辺は？', `辺 $${s}$`, [[`辺 $${e + f}$`, `$${e}$ と $${f}$ は、2番目と3番目の文字だよ`], [`辺 $${f + d}$`, `$${f}$ は、3番目の文字だよ。$AB$ は、何番目と何番目かな？`]]),
        });
        b.add([left(`#d{∠C}と#d{∠${f}}`)], {
          label: '対応する角を言う',
          goal: '記号の順番から、対応する角を読みとる',
          desc: `$C$ は3番目の文字。右の3番目は $${f}$。だから $∠C=∠${f}$`,
          fresh: true,
          fig: twin.even({ ...l, angs: [...angs.filter((x) => !['ACB', 'BCA'].includes(x.a) && names(x.a)[1] !== f), { a: 'ACB', n: 3, pen: 'd', hot: true }, { a: d + f + e, n: 3, pen: 'd', hot: true }] }),
          quiz: choose('$∠C$ に対応する角は？', `$∠${f}$`, [[`$∠${d}$`, 'それは、1番目の文字だよ'], [`$∠${e}$`, 'それは、2番目の文字だよ']]),
          why: { title: '相似なら、何が等しいの？', rule: '相似な図形では、**対応する辺の比** がぜんぶ等しく、**対応する角の大きさ** が、それぞれ等しい。', blocks: [{ lines: [eq(`AB:${s}`, `BC:${e + f}`), eq('∠C', `∠${f}`)] }], warn: '等しいのは、辺の **長さ** ではなく、辺の **比**。長さも同じなら、合同。' },
        });
        return b.done({ answer: `$△ABC∽△${nb}$、辺 $${s}$、$∠${f}$`, check: `$A$ と $${d}$、$B$ と $${e}$、$C$ と $${f}$ が、どれも同じ順番の場所にある。`, doneGoal: '対応する順に書けた！' });
      },
    };
  },
};
const NALT = '相似な2つの三角形。同じ数の弧の印がついた角が等しい。右の三角形は、向きがちがう';
function readName(v: Vals): string {
  const s = v.o.map((x) => x.toUpperCase()).join('');
  if (new Set(s).size < 3 || !/^[DEF]{3}$/.test(s)) throw new UserError('D、E、F を、1回ずつえらんでください');
  return s;
}
const nameTwin = (nb: string): Twin => new Twin({ p: TRI, q: TRI.map((x) => mul(x, 'EDF FDE'.includes(nb) ? 1.5 : 0.66)), na: 'ABC', nb, turn: turnOf(nb) });
const nameAngs = (nb: string): AMk[] => {
  const [d, e, f] = names(nb);
  return ['CAB', 'ABC', 'BCA', f + d + e, d + e + f, e + f + d].map((a, i): AMk => ({ a, n: (i % 3) + 1, pen: 'c' }));
};

/* ---- いつも相似？ ---- */

interface Sh {
  v: string;
  t: string;
  /** 2つの見本（px の大きさ。左下が原点）。円は半径だけ */
  p: P2[];
  q: P2[];
  /** 角・辺の比が、いつも同じか */
  angOk: boolean;
  sideOk: boolean;
  ang: string;
  side: string;
  /** 角と辺に書く文字 */
  pa: string[];
  qa: string[];
  ps: string[];
  qs: string[];
  yes: string;
}
const box = (w: number, h: number): P2[] => [[0, h], [0, 0], [w, 0], [w, h]];
const rhom = (a: number, d: number): P2[] => [polar([0, 0], a, d), [0, 0], [a, 0], add(polar([0, 0], a, d), [a, 0])];
const iso = (w: number, h: number): P2[] => [[w / 2, h], [0, 0], [w, 0]];
const gon = (n: number, r: number): P2[] => Array.from({ length: n }, (_, i) => polar([r, r], r, 90 + 180 / n + (360 / n) * i));
const same4 = (s: string): string[] => [s, s, s, s];
const SH: Sh[] = [
  { v: 'sq', t: '正方形', p: box(66, 66), q: box(99, 99), angOk: true, sideOk: true, ang: '角は、どの正方形でも、ぜんぶ $90°$', side: '4つの辺の長さが同じだから、どの辺でくらべても、同じ比になる', pa: same4('90°'), qa: same4('90°'), ps: same4('2'), qs: same4('3'), yes: '1辺の長さを決めるだけで、形が決まる' },
  { v: 'rect', t: '長方形', p: box(90, 60), q: box(120, 60), angOk: true, sideOk: false, ang: '角は、どの長方形でも、ぜんぶ $90°$', side: 'たての比は $2:2$、よこの比は $3:4$。比がちがう', pa: same4('90°'), qa: same4('90°'), ps: ['2', '3'], qs: ['2', '4'], yes: '' },
  { v: 'tri', t: '正三角形', p: iso(78, 67.5), q: iso(117, 101.3), angOk: true, sideOk: true, ang: '角は、どの正三角形でも、ぜんぶ $60°$', side: '3つの辺の長さが同じだから、どの辺でくらべても、同じ比になる', pa: ['60°', '60°', '60°'], qa: ['60°', '60°', '60°'], ps: ['2', '2', '2'], qs: ['3', '3', '3'], yes: '1辺の長さを決めるだけで、形が決まる' },
  { v: 'rhom', t: 'ひし形', p: rhom(76, 80), q: rhom(100, 48), angOk: false, sideOk: true, ang: '左は $80°$ と $100°$、右は $48°$ と $132°$。角がちがう', side: '辺の比は、どれも $3:4$ で同じ。でも、角がちがうので、形は同じではない', pa: ['100°', '80°', '', ''], qa: ['132°', '48°', '', ''], ps: ['3', '3'], qs: ['4', '4'], yes: '' },
  { v: 'iso', t: '二等辺三角形', p: iso(80, 123), q: iso(116, 74), angOk: false, sideOk: false, ang: '頂角の大きさがちがう。底角の大きさもちがう', side: '等しい2辺の比と、底辺の比が、同じになるとはかぎらない', pa: ['', '72°', '72°'], qa: ['', '52°', '52°'], ps: ['', '', ''], qs: ['', '', ''], yes: '' },
  { v: 'rit', t: '直角二等辺三角形', p: [[0, 72], [0, 0], [72, 0]], q: [[0, 105], [0, 0], [105, 0]], angOk: true, sideOk: true, ang: '角は、いつも $45°$、$90°$、$45°$', side: '2組の角が等しいので、三角形の形が決まる。辺の比も、ぜんぶ同じになる', pa: ['45°', '', '45°'], qa: ['45°', '', '45°'], ps: ['', '2', ''], qs: ['', '3', ''], yes: '3つの角が、いつも同じ' },
  { v: 'rtri', t: '直角三角形', p: [[0, 92], [0, 0], [64, 0]], q: [[0, 62], [0, 0], [118, 0]], angOk: false, sideOk: false, ang: '直角は同じでも、残りの2つの角がちがう', side: 'たての比は $3:2$、よこの比は $1:2$ くらい。比がちがう', pa: ['', '', '55°'], qa: ['', '', '28°'], ps: ['', '', ''], qs: ['', '', ''], yes: '' },
  { v: 'hex', t: '正六角形', p: gon(6, 40), q: gon(6, 58), angOk: true, sideOk: true, ang: '角は、どの正六角形でも、ぜんぶ $120°$', side: '6つの辺の長さが同じだから、どの辺でくらべても、同じ比になる', pa: [], qa: [], ps: [], qs: [], yes: '正多角形は、角の数が同じなら、いつも相似になる' },
  { v: 'para', t: '平行四辺形', p: [[24, 66], [0, 0], [88, 0], [112, 66]], q: [[58, 60], [0, 0], [66, 0], [124, 60]], angOk: false, sideOk: false, ang: '左は $70°$、右は $46°$ くらい。角がちがう', side: 'となり合う辺の比も、同じになるとはかぎらない', pa: ['', '70°', '', ''], qa: ['', '46°', '', ''], ps: ['', '', ''], qs: ['', '', ''], yes: '' },
  { v: 'circ', t: '円', p: gon(4, 38), q: gon(4, 56), angOk: true, sideOk: true, ang: '円には、角が無い。形を決めるのは、半径だけ', side: '半径の比は $2:3$。まわりのどの点も、中心から同じ割合ではなれている', pa: [], qa: [], ps: [], qs: [], yes: '半径を決めるだけで、形が決まる' },
  { v: 'same', t: '合同な図形', p: iso(96, 76).map((x, i): P2 => (i ? x : [30, 80])), q: iso(96, 76).map((x, i): P2 => (i ? x : [30, 80])), angOk: true, sideOk: true, ang: '合同なら、対応する角は、ぜんぶ等しい', side: '対応する辺の長さも等しい。だから、相似比は、どの辺でも $1:1$', pa: [], qa: [], ps: ['5', '6', '5'], qs: ['5', '6', '5'], yes: '合同は、相似比が $1:1$ の相似だと考えられる' },
];
function shapeFig(s: Sh, show: 'none' | 'ang' | 'side' | 'over', u: number = 1, alt: string = `${s.t}を2つ、ならべた図`): Scene {
  const H = 156;
  const put = (g: readonly P2[], cx: number): P2[] => {
    const b = bounds(g);
    return g.map((x): P2 => [x[0] - (b.x0 + b.x1) / 2 + cx, x[1] - (b.y0 + b.y1) / 2 + H / 2]);
  };
  const over = show === 'over';
  const A0 = put(s.p, 92),
    B0 = put(s.q, 243);
  /* 重ねるとき：左の図形を、よこの幅が同じになるまで大きくして、右の図形の上へ */
  const bp = bounds(A0),
    bq = bounds(B0),
    k = (bq.x1 - bq.x0) / (bp.x1 - bp.x0);
  const c0: P2 = [(bp.x0 + bp.x1) / 2, (bp.y0 + bp.y1) / 2],
    c1: P2 = [(bq.x0 + bq.x1) / 2, (bq.y0 + bq.y1) / 2];
  const A = over ? A0.map((x) => lerpP(x, [c1[0] + (x[0] - c0[0]) * k, c1[1] + (x[1] - c0[1]) * k], u)) : A0;
  const els: El[] = [];
  const draw = (id: string, g: readonly P2[], pen: Pen): void => {
    if (s.v !== 'circ') return void els.push(poly(id, g, { pen, fill: 0.16, w: 2.8, enter: 'none' }));
    const b = bounds(g);
    els.push(circ(id, [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2], dist(g[0], g[2]) / 2, { pen, fill: 0.16, w: 2.8, enter: 'none' }));
    if (show === 'side') {
      const c: P2 = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2],
        r = dist(g[0], g[2]) / 2;
      els.push(seg(`${id}r`, c, [c[0] + r, c[1]], { pen: 'c', w: 4 }), txt(`${id}rt`, [c[0] + r / 2, c[1]], pen === 'a' ? '2' : '3', { pen: 'c', dy: -12, bold: true }));
    }
  };
  draw('p', A, 'a');
  draw('q', B0, 'b');
  for (const [g, aa, ss, id] of [[A, s.pa, s.ps, 'p'], [B0, s.qa, s.qs, 'q']] as const) {
    const n = g.length,
      c: P2 = mul(g.reduce((x, y) => add(x, y), [0, 0] as P2), 1 / n);
    if (show === 'ang')
      g.forEach((x, i) => {
        if (!aa[i]) return;
        const [a, b] = [g[(i + n - 1) % n], g[(i + 1) % n]];
        const deg = Number(aa[i].replace('°', ''));
        els.push(ang(`${id}a${i}`, a, x, b, { pen: 'd', ...(deg === 90 ? { right: true, r: 10 } : { r: 16, fill: 0.2 }) }));
        if (deg !== 90 || i === 1) els.push(angTxt(`${id}t${i}`, a, x, b, aa[i], { pen: 'd', size: 12, d: deg === 90 ? 24 : 32 }));
      });
    if (show === 'side') ss.forEach((v, i) => v && els.push(seg(`${id}h${i}`, g[i], g[(i + 1) % n], { pen: i ? 'd' : 'c', w: 4.5, enter: 'fade' }), sideTag(`${id}s${i}`, g[i], g[(i + 1) % n], v, c, { pen: i ? 'd' : 'c' })));
  }
  return sheet(H, alt, els);
}
const alw: Part = {
  kind: {
    k: 'alw',
    name: 'いつも相似？',
    group: G0,
    sub: '正方形・長方形・円など',
    form: '2つの {a} は、いつも相似？',
    f: [],
    o: [{ name: '図形', items: SH.map(({ v, t }) => ({ v, t })) }],
    ex: [vals('alw', [], ['rect']), vals('alw', [], ['circ']), vals('alw', [], ['rhom']), vals('alw', [], ['same'])],
    preview: (v) => shapeFig(shOf(v), 'none'),
  },
  read(v): Job {
    v.f = [];
    const s = shOf(v),
      ok = s.angOk && s.sideOk;
    const ends = ok ? 'いつも相似である' : '相似とは **かぎらない**';
    return {
      text: `2つの${s.t}は、いつも相似？`,
      ask: { text: `2つの${s.t}は、いつも相似だといえるだろうか。` },
      start: s.v === 'circ' ? '形を決めるものと、長さの比を、順に調べる' : '角と、辺の比を、順に調べる',
      solve() {
        const b = steps();
        b.start([say(`2つの${s.t}を、かいてみる`)], { label: '2つかいてみる', goal: s.v === 'circ' ? '形を決めるものと、長さの比を、順に調べる' : '角と、辺の比を、順に調べる', desc: s.v === 'same' ? '形も大きさも同じ図形。これも、相似といえるだろうか' : '大きさや形のちがうものを、2つ思いうかべる', fig: shapeFig(s, 'none') });
        b.add([say(s.ang), ctr(s.v === 'circ' ? '#c{"形を決めるもの：半径だけ"}' : s.angOk ? '#c{"角：いつも同じ"}' : '#e{"角：同じとはかぎらない"}')], {
          label: s.v === 'circ' ? '形を決めるものを見る' : '角をくらべる',
          goal: s.v === 'circ' ? '1つめ：何を決めると、形が決まるか調べる' : '1つめ：対応する角が、いつも等しいか調べる',
          desc: s.v === 'circ' ? '円には角が無いので、かわりに、形を決めるものをさがす。半径を決めれば、円は1つに決まる' : s.angOk ? 'まず、対応する角の大きさをくらべる。ここまでは、相似の条件に合っている' : 'まず、対応する角の大きさをくらべる。同じにならない例が、1つ見つかった',
          fresh: true,
          fig: shapeFig(s, 'ang'),
          quiz: choose(s.v === 'circ' ? '円の形を決めるのは？' : `2つの${s.t}の角は、いつも等しい？`, s.v === 'circ' ? '半径だけ' : s.angOk ? 'いつも等しい' : '等しいとはかぎらない', s.v === 'circ' ? [['半径と、角', '円に、角はあるかな？'], ['円の場所', '場所を動かしても、形は変わらないよ']] : [[s.angOk ? '等しいとはかぎらない' : 'いつも等しい', `${s.t}は、どんな図形だったかな？ 角のちがう${s.t}は、かけるかな？`]]),
          why: { title: '相似と言うには、何を調べるの？', rule: '**対応する角が、ぜんぶ等しい** ことと、**対応する辺の比が、ぜんぶ等しい** こと。両方いる。', blocks: [{ fig: shapeFig(s, 'none') }, { text: '三角形では、相似条件のどれかを調べれば、この両方が成り立つと分かる。四角形などでは、両方を調べる。' }], warn: '「名前が同じ図形だから相似」とは言えない。' },
        });
        b.add([say(s.side), ctr(s.sideOk ? '#c{"辺の比：いつも同じ"}' : '#e{"辺の比：同じとはかぎらない"}')], {
          label: s.v === 'circ' ? '半径の比を見る' : '辺の比をくらべる',
          goal: s.v === 'circ' ? '2つめ：長さの比が、どこでも同じか調べる' : '2つめ：対応する辺の比が、いつも等しいか調べる',
          desc: s.v === 'circ' ? '半径の比と、直径の比をくらべる。どこの長さでくらべても、同じ比になる' : s.sideOk ? 'つぎに、対応する辺の比をくらべる。どこでくらべても同じ' : 'つぎに、対応する辺の比をくらべる。場所によって、比がちがってしまう',
          fresh: true,
          fig: shapeFig(s, 'side'),
          quiz: choose(`2つの${s.t}の${s.v === 'circ' ? '半径の比と、直径の比' : '対応する辺の比'}は、いつもそろう？`, s.sideOk ? 'いつもそろう' : 'そろうとはかぎらない', [[s.sideOk ? 'そろうとはかぎらない' : 'いつもそろう', '図の数で、くらべてみよう']]),
        });
        b.add([ctr(ok ? '#c{"いつも相似"}' : '#e{"相似とはかぎらない"}')], {
          label: '大きさをそろえて重ねる',
          goal: '重ねてみて、形が同じか、たしかめる',
          desc: ok ? `${s.yes}。だから、大きさをそろえると、ぴったり重なる` : '幅をそろえて重ねても、ずれてしまう。1つでも合わない例があれば「いつも相似」とは言えない',
          fresh: true,
          fig: shapeFig(s, 'over', 1, ok ? '2つの図形が、ぴったり重なった図' : '幅をそろえて重ねても、ずれている図'),
          tween: (t) => shapeFig(s, 'over', ease(Math.min(1, t / 0.9))),
          ms: 1900,
          quiz: choose(`2つの${s.t}は、いつも相似？`, ok ? 'いつも相似' : '相似とはかぎらない', [[ok ? '相似とはかぎらない' : 'いつも相似', s.v === 'circ' ? '半径の比と、直径の比は、いつもそろったかな？' : '角と辺の比、両方とも「いつも同じ」だったかな？']]),
          why: ok
            ? { title: 'ほかに、いつも相似な図形は？', rule: '円、正方形、正三角形、直角二等辺三角形、正六角形など。**1つの長さを決めると、形も決まる** 図形。', blocks: [{ play: [shapeFig(s, 'none'), shapeFig(s, 'over')], note: '大きさだけがちがう' }], warn: '長方形・ひし形・二等辺三角形は、仲間に入らない。' }
            : { title: `なぜ、${s.t}は仲間に入らないの？`, rule: s.angOk ? '角がぜんぶ $90°$ でも、**細長さ** が変えられる。辺の比が決まらない。' : s.sideOk ? '辺の長さがぜんぶ同じでも、**つぶれぐあい**（角）が変えられる。' : '大きさのほかに、**形も変えられる** から。', blocks: [{ play: [shapeFig(s, 'none'), shapeFig(s, 'over')], note: '幅をそろえても、重ならない' }], warn: s.angOk ? '「角が等しいから相似」と言えるのは、**三角形のときだけ**。' : '角と辺の比の、片方だけで決めないこと。' },
        });
        return b.done({ answer: ok ? `2つの${s.t}は、いつも相似` : `2つの${s.t}は、相似とはかぎらない`, check: s.v === 'circ' ? '半径を何倍かすると、直径も円周も、同じ倍率になる。だから、大きさだけがちがう。' : ok ? `角と、辺の比（長さの比）の両方が、どの大きさでも同じになる。` : `図のように、相似でない${s.t}の組が、1つ見つかった。1つ見つかれば「いつも」とは言えない。`, doneGoal: ends.replace(/\*/g, '') + 'と分かった！' });
      },
    };
  },
};
const shOf = (v: Vals): Sh => SH.find((s) => s.v === v.o[0]) ?? SH[0];

export const RAT: Part[] = [name, rat, ratq, alw];
