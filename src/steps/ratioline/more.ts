/* AB//EF//CD の図と、線分を等分する・決まった比に分ける作図。 */
import { UserError } from '../../core/step.ts';
import { lerpP, unit, sub, type P2 } from '../../figure/geom.ts';
import { arc, dotp, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { choose, steps, tsu, why } from '../../kit/build.ts';
import { ctr, say } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rInt, vals, type Vals } from '../../kit/vals.ts';
import { Q, fI, fX, gcd, isLow, less, low, nt, nv, oneX, qadd, qdiv, qeq, qmul, qnum, qsub, rLenX, rRat, type Job, type Part, type Rat } from './base.ts';
import { Desk, Pic, ghost, sheet, type Fill, type Lab } from './fig.ts';
import { G_PAR } from './par.ts';
import { prop, t4 } from './prop.ts';

/* ==== AB // EF // CD ==== */

type Name3 = 'AB' | 'CD' | 'EF';
interface Cross {
  AB: Rat;
  CD: Rat;
  EF: Rat;
  x: Name3;
}
function readCross(v: Vals): Cross {
  const names: Name3[] = ['AB', 'CD', 'EF'];
  const L = names.map((n, i) => rLenX(v, i, n));
  const i = oneX(L, names, '残りの2つ');
  const [a, c, e] = L as Rat[];
  const mk = (AB: Rat, CD: Rat, EF: Rat): Cross => {
    if (qnum(AB) > 999 || qnum(CD) > 999) throw new UserError('長さがとても長くなってしまいます。EF を、もっと短くしてください');
    return { AB, CD, EF, x: names[i] };
  };
  if (i === 2) return mk(a, c, qdiv(qmul(a, c), qadd(a, c)));
  const o = i === 0 ? c : a,
    on = i === 0 ? 'CD' : 'AB';
  if (!less(e, o)) throw new UserError(`EF は ${on} より短くなります。EF を ${on} より短くしてください`);
  const r = qdiv(qmul(o, e), qsub(o, e));
  return i === 0 ? mk(r, c, e) : mk(a, r, e);
}
function crossDesk(t: Cross): Desk {
  const a = qnum(t.AB),
    c = qnum(t.CD),
    s = 150 / Math.max(a, c);
  const ha = Math.max(62, a * s),
    hc = Math.max(62, c * s),
    k = ha / (ha + hc);
  const B: P2 = [62, 30],
    D: P2 = [282, 30],
    A: P2 = [62, 30 + ha],
    C: P2 = [282, 30 + hc];
  const F: P2 = [62 + 220 * k, 30],
    E: P2 = [F[0], 30 + (ha * hc) / (ha + hc)];
  const p = new Pic({ P: { A, B, C, D, E, F }, h: 206, edges: ['AB', 'CD', 'BD', 'AD', 'BC', 'EF'], dir: { E: 90 }, alt: '線分 BD の上に、AB、EF、CD が平行にならんだ図。E は AD と BC の交点' });
  const d = new Desk(p);
  for (const n of ['AB', 'CD', 'EF'] as const) d.put(n, n === t.x ? 'x' : nv(t[n]), n === t.x ? 'e' : undefined);
  d.par = [['AB', 1], ['EF', 1], ['CD', 1]].map(([x, y]) => [x as string, y as number] as const);
  return d;
}
const HG: Fill[] = [
  { id: 'tp', t: 'EAB', pen: 'a', f: 0.26 },
  { id: 'bt', t: 'EDC', pen: 'b', f: 0.2 },
];
function solveCross(t: Cross, g: string): KitSolution {
  const b = steps(),
    d = crossDesk(t),
    seen = new Set<string>(),
    P = d.pic.P;
  b.start(say(`${g}\n求めるのは $#e{x}=${t.x}$`), { label: '図に書きこむ', goal: '分かっている長さを、図に書く', desc: '平行な線分が3本。この図には、砂時計形とピラミッド形がかくれている', fig: d.look() });
  const spin = { spin: { c: P.E, deg: 180 } };
  const whyTwo = why('2つの形を、どう使い分けるの？', '**砂時計形**からは $BE:EC$ のような「分かれ方」が出る。**ピラミッド形**からは $EF$ の長さが出る。', [{ play: [d.pic.scene({ fill: HG }), d.pic.scene({ fill: [{ id: 'tp', t: 'BCD', pen: 'b', f: 0.16 }, { id: 'bt', t: 'BEF', pen: 'a', f: 0.28 }] })], note: '上の砂時計形で分かった比を、下のピラミッド形に渡す' }], '$EF$ は砂時計形の辺ではないので、砂時計形だけでは求められない。');
  if (t.x === 'EF') {
    const [m, n] = low(t.AB, t.CD);
    const f1 = d.look({ fill: HG });
    b.add(ctr('#a{△EAB}∽#b{△EDC}'), {
      label: '砂時計形を見つける',
      goal: '長さの分かっている2辺がある、相似を見つける',
      desc: '$AB//CD$ なので、点 $E$ で向かい合う #a{$△EAB$} と #b{$△EDC$} は相似',
      quiz: choose('$AB$ と $CD$ を辺にもつ、相似な三角形は？', '$△EAB$ と $△EDC$', [['$△ABD$ と $△CDB$', '2組の角が等しいかな？ $AB//CD$ の錯角をさがそう'], ['$△BEF$ と $△BCD$', 'こちらも相似だけれど、$AB$ が入っていないよ']]),
      why: whyTwo,
      fig: f1,
      ...ghost(f1, d.pic.pts('EAB'), d.pic.pts('EDC'), 'a', spin),
    });
    const r1: Lab[] = [{ s: 'BE', r: `${m}`, rpen: 'a' }, { s: 'CE', r: `${n}`, rpen: 'b' }];
    b.group({
      label: 'BE：EC を求める',
      goal: '砂時計形から、BC がどんな比で分かれるかを求める',
      desc: '対応する辺の比は、どれも $AB:CD$ と同じ',
      quiz: choose('$BE:EC$ は、どの比と等しい？', '$AB:CD$', [['$AB:EF$', '$EF$ は、この砂時計形の辺ではないよ'], !qeq(t.AB, t.CD) && ['$CD:AB$', '$BE$ があるのは、$AB$ のほうの三角形だよ'], ['$BF:EF$', '砂時計形の2つの三角形で、対応する辺をさがそう']]),
    });
    b.step(ctr('#a{BE}:#b{EC}=#a{AB}:#b{CD}'), { label: '比の式を書く', desc: '$B$ と $C$、$A$ と $D$ が対応する', fig: d.look({ fill: HG, hi: [{ s: 'AB', pen: 'a' }, { s: 'CD', pen: 'b' }, { s: 'BE', pen: 'a' }, { s: 'CE', pen: 'b' }] }) });
    b.step(ctr(`#a{BE}:#b{EC}=#a{${nv(t.AB)}}:#b{${nv(t.CD)}}${isLow(t.AB, t.CD) ? '' : `=#a{${m}}:#b{${n}}`}`), { label: '長さを入れる', desc: `$BC$ は、$E$ で $${m}:${n}$ に分かれる`, fig: d.look({ fill: HG, hi: [{ s: 'BE', pen: 'a', hot: true }, { s: 'CE', pen: 'b', hot: true }], labs: r1 }) });
    const PY: Fill[] = [
      { id: 'tp', t: 'BCD', pen: 'b', f: 0.14 },
      { id: 'bt', t: 'BEF', pen: 'a', f: 0.28 },
    ];
    const f2 = d.look({ fill: PY, labs: r1 });
    b.group({
      label: '全体との比になおす',
      goal: 'ピラミッド形で使う、BE と BC の比を求める',
      desc: '$BC$ は、$BE$ と $EC$ を合わせた長さ',
      quiz: choose('$BE:BC$ は、どれ？', `$${m}:${m + n}$`, [[`$${m}:${n}$`, '$BC$ は全体の長さ。$EC$ とまちがえていないかな？'], [`$${n}:${m + n}$`, 'それは $EC$ と全体の比だよ'], [`$${m + n}:${m}$`, '比の順は、$BE$ が先、$BC$ があとだよ']]),
    });
    b.step(ctr('#a{△BEF}∽#b{△BCD}'), { label: 'ピラミッド形を見る', desc: '$EF//CD$ なので、$△BEF$ と $△BCD$ も相似。頂点は $B$', fig: f2, ...ghost(f2, d.pic.pts('BEF'), d.pic.pts('BCD'), 'a') });
    b.step(ctr(`#a{BE}:#d{BC}=#a{${m}}:#d{(${m}+${n})}=#a{${m}}:#d{${m + n}}`), {
      label: '全体の比を出す',
      desc: `全体 $BC$ は $${m}+${n}=${m + n}$ にあたる`,
      fig: d.look({ fill: PY, hi: [{ s: 'BC', pen: 'd', hot: true }, { s: 'BE', pen: 'a' }], labs: r1 }),
      why: why('$EC$ ではなく、$BC$ を使うのは、なぜ？', '大きい三角形 $△BCD$ の辺は、$EC$ ではなく**全体の $BC$**。小さい三角形の辺 $BE$ には、$BC$ が対応する。', [{ lines: [ctr('△#a{BE}F∽△#d{BC}D')], note: '名前を対応する順に書くと、$BE$ と $BC$ が組になる' }]),
    });
    const x = prop(b, d, [t4('EF', null, 'a'), t4('CD', t.CD, 'd'), t4('', Q(m), 'a'), t4('', Q(m + n), 'd')], {
      x: 'x',
      desc: `ピラミッド形で、$EF:CD$ は $BE:BC$ と同じ $${m}:${m + n}$`,
      look: { fill: PY },
      seen,
      why: why('$EF$ と $AB$ を比べては、だめなの？', '$EF$ と $AB$ を比べるなら、頂点 $D$ のピラミッド形を使う。どちらを使っても、答えは同じ。', [{ fig: d.pic.scene({ fill: [{ id: 'q1', t: 'DAB', pen: 'b', f: 0.15 }, { id: 'q2', t: 'DEF', pen: 'a', f: 0.28 }] }), note: `こちらでは $EF:AB=${n}:${m + n}$ になる` }]),
      quiz: choose('$EF$ を求める式は、どれ？', `$EF:CD=${m}:${m + n}$`, [[`$EF:CD=${m}:${n}$`, `$${n}$ は $EC$ にあたる数。$CD$ のある三角形の辺は、どこまで？`], [`$EF:CD=${m + n}:${m}$`, '$EF$ は $CD$ より短いよ。比の順をたしかめよう'], m !== n && [`$EF:CD=${n}:${m + n}$`, 'それは $C$ からはかった比。頂点は $B$ だよ']]),
      bad: [[qdiv(qadd(t.AB, t.CD), Q(2)), '$EF$ は、$AB$ と $CD$ のまん中の長さではないよ。図でも、どちらよりも短いね']],
    });
    return b.done({ answer: `$x=${nv(x)}$`, check: `反対がわの頂点 $D$ から見ても、$EF=AB×[${n}/${m + n}]=${nv(t.AB)}×[${n}/${m + n}]=${nv(x)}$。同じ長さになった！`, doneGoal: '2つの形をつないで、求められた！' });
  }
  /* AB か CD を求める：EF のある、分かっているほうのピラミッド形から始める */
  const isCD = t.x === 'CD';
  const K = isCD ? 'AB' : 'CD', // 分かっている辺
    top = isCD ? 'D' : 'B', // はじめのピラミッド形の頂点
    far = isCD ? 'B' : 'D',
    up = isCD ? 'A' : 'C', // 分かっている辺の上のはし
    ux = isCD ? 'C' : 'A';
  const big1 = `${top}${up}${far}`,
    sm1 = `${top}E${'F'}`,
    big2 = `${far}${ux}${top}`,
    sm2 = `${far}EF`;
  const kv = t[K];
  const [m, w] = low(t.EF, kv),
    l = w - m;
  const F1: Fill[] = [
    { id: 'tp', t: big1, pen: 'b', f: 0.14 },
    { id: 'bt', t: sm1, pen: 'a', f: 0.28 },
  ];
  const F2: Fill[] = [
    { id: 'tp', t: big2, pen: 'b', f: 0.14 },
    { id: 'bt', t: sm2, pen: 'a', f: 0.28 },
  ];
  const f1 = d.look({ fill: F1 });
  b.add(ctr(`#a{△${sm1}}∽#b{△${big1}}`), {
    label: 'ピラミッド形を見つける',
    goal: '長さの分かっている2辺がある、相似を見つける',
    desc: `$EF//${K}$ なので、頂点 $${top}$ の #a{$△${sm1}$} と #b{$△${big1}$} は相似`,
    quiz: choose(`$EF$ と $${K}$ を辺にもつ、相似な三角形は？`, `$△${sm1}$ と $△${big1}$`, [[`$△${sm2}$ と $△${big2}$`, `こちらは $${t.x}$ をふくむほう。まず、長さが2つ分かっている組をさがそう`], ['$△EAB$ と $△EDC$', '$EF$ が辺になっていないよ']]),
    why: why('どの形から始めればいいの？', '**長さが2つ分かっている**相似な組から始める。そこで分かった比を、求めたい辺のある形に渡す。', [{ play: [d.pic.scene({ fill: F1 }), d.pic.scene({ fill: F2 })], note: '1つめの形で底辺の比を出し、2つめの形に渡す' }]),
    fig: f1,
    ...ghost(f1, d.pic.pts(sm1), d.pic.pts(big1), 'a'),
  });
  const tf = `${top}F`,
    ff = `${far}F`,
    seg1 = [...tf].sort().join(''),
    segW = 'BD';
  const s2 = far === 'B' ? 'BF' : 'DF',
    s1 = top === 'B' ? 'BF' : 'DF';
  b.group({
    label: `${s1}：BD を求める`,
    goal: '底辺 BD が、F でどんな比に分かれるかを求める',
    desc: `対応する辺の比は、どれも $EF:${K}$ と同じ`,
    quiz: choose(`$${s1}:BD$ は、どの比と等しい？`, `$EF:${K}$`, [[`$${K}:EF$`, '小さい三角形と大きい三角形の、順をそろえよう'], [`$EF:${t.x}$`, `$${t.x}$ は、この形の辺ではないよ`]]),
  });
  b.step(ctr(`#a{${s1}}:#d{BD}=#a{EF}:#d{${K}}`), { label: '比の式を書く', desc: `頂点 $${top}$ からはかった辺どうしを比べる`, fig: d.look({ fill: F1, hi: [{ s: segW, pen: 'd' }, { s: seg1, pen: 'a' }, { s: K, pen: 'd' }, { s: 'EF', pen: 'a' }] }) });
  b.step(ctr(`#a{${s1}}:#d{BD}=#a{${nv(t.EF)}}:#d{${nv(kv)}}${isLow(t.EF, kv) ? '' : `=#a{${m}}:#d{${w}}`}`), { label: '長さを入れる', desc: `$BD$ 全体を $${w}$ とみると、$${s1}$ は $${m}$`, fig: d.look({ fill: F1, hi: [{ s: segW, pen: 'd' }, { s: seg1, pen: 'a', hot: true }], labs: [{ s: segW, r: `${w}`, rpen: 'd' }, { s: seg1, r: `${m}`, rpen: 'a' }] }) });
  const f2 = d.look({ fill: F2, labs: [{ s: segW, r: `${w}`, rpen: 'd' }, { s: seg1, r: `${m}`, rpen: 'g' }, { s: ff, r: `${l}`, rpen: 'a' }].slice(0, 2) as Lab[] });
  b.group({
    label: '残りの比になおす',
    goal: `もう1つのピラミッド形で使う、${s2} の割合を求める`,
    desc: `$${s2}$ は、$BD$ から $${s1}$ をのぞいた長さ`,
    quiz: choose(`$${s2}:BD$ は、どれ？`, `$${l}:${w}$`, [[`$${m}:${w}$`, `それは $${s1}$ と全体の比だよ`], [`$${m + w}:${w}$`, '一部は、全体より大きくならないよ'], [`$${l}:${m}$`, '比べる相手は、全体の $BD$ だよ']]),
  });
  b.step(ctr(`#a{△${sm2}}∽#b{△${big2}}`), { label: 'もう1つの形を見る', desc: `$EF//${t.x}$ なので、頂点 $${far}$ のピラミッド形も相似`, fig: f2, ...ghost(f2, d.pic.pts(sm2), d.pic.pts(big2), 'a') });
  b.step(ctr(`#a{${s2}}:#d{BD}=#a{(${w}-${m})}:#d{${w}}=#a{${l}}:#d{${w}}`), { label: '残りの比を出す', desc: `全体の $${w}$ から $${m}$ をひいて、$${l}$`, fig: d.look({ fill: F2, hi: [{ s: segW, pen: 'd' }, { s: ff, pen: 'a', hot: true }], labs: [{ s: segW, r: `${w}`, rpen: 'd' }, { s: ff, r: `${l}`, rpen: 'a' }] }), why: why('なぜ、残りの比がいるの？', `$${t.x}$ のある三角形の頂点は $${far}$。だから、**$${far}$ からはかった** $${s2}$ を使う。`, [{ fig: d.pic.scene({ fill: F2, hi: [{ s: ff, pen: 'a' }] }), note: `青の辺 $${s2}$ が、小さい三角形の辺` }]) });
  const x = prop(b, d, [t4('EF', t.EF, 'a'), t4(t.x, null, 'd'), t4('', Q(l), 'a'), t4('', Q(w), 'd')], {
    x: 'x',
    desc: `$EF:${t.x}$ は、$${s2}:BD$ と同じ $${l}:${w}$`,
    look: { fill: F2 },
    seen,
    quiz: choose(`$${t.x}$ を求める式は、どれ？`, `$EF:${t.x}=${l}:${w}$`, [[`$EF:${t.x}=${m}:${w}$`, `その比は $${s1}$ のほう。頂点 $${far}$ からはかろう`], [`$EF:${t.x}=${w}:${l}$`, `$EF$ は $${t.x}$ より短いよ。比の順をたしかめよう`]]),
  });
  const [p, q] = low(t.AB, t.CD);
  return b.done({ answer: `$x=${nv(x)}$`, check: `砂時計形で見ると $AB:CD=${nv(t.AB)}:${nv(t.CD)}=${p}:${q}$。$EF=CD×[${p}/${p + q}]=${nv(t.CD)}×[${p}/${p + q}]=${nv(t.EF)}$ となり、はじめの長さと合っている！`, doneGoal: '2つの形をつないで、求められた！' });
}
const cross: Part = {
  kind: {
    k: 'cross',
    name: 'AB//EF//CD の図',
    group: G_PAR,
    sub: '砂時計形とピラミッド形',
    form: 'AD と BC の交点を E とする図で、\nAB // EF // CD（単位は cm）\nAB = {0}　CD = {1}　EF = {2}',
    f: [fX('AB'), fX('CD'), fX('EF')],
    ex: [vals('cross', [6, 12, 'x']), vals('cross', [10, 15, 'x']), vals('cross', [12, 'x', 4])],
    note: '求める長さに x を1つ入れる。F は線分 BD 上の点',
    preview: (v) => crossDesk(readCross(v)).look(),
  },
  read(v): Job {
    const t = readCross(v);
    const names = (['AB', 'CD', 'EF'] as const).filter((n) => n !== t.x);
    const g = names.map((n) => `$${n}=${nv(t[n])}'cm'$`).join('、');
    return {
      text: `AB//EF//CD ${names.map((n) => `${n}=${nt(t[n])}`).join(' ')} → ${t.x}`,
      ask: { text: `線分 $AD$ と $BC$ の交点を $E$ とし、線分 $BD$ 上に点 $F$ をとる。$AB//EF//CD$ である。\n${g}、$${t.x}=x'cm'$ のとき、$x$ の値を求めよう。` },
      start: '図の中から、相似な三角形を2組見つける',
      solve: () => solveCross(t, g),
    };
  },
};

/* ==== 線分を分ける作図 ==== */

const A0: P2 = [40, 52];
const B0: P2 = [300, 52];
interface DivLook {
  ray?: boolean;
  /** とった目もりの数 */
  marks?: number;
  join?: boolean;
  /** 平行線をひく目もり */
  cut?: number[];
  hotCut?: boolean;
  /** 目もりの色分け（はじめの m 個） */
  split?: number;
  fill?: Fill[];
  nums?: boolean;
}
export function divFig(n: number, l: DivLook, name: string = 'P'): Scene {
  const deg = 33,
    u: P2 = [Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
  const step = Math.min(38, 214 / n);
  const Mk = (i: number): P2 => [A0[0] + u[0] * step * i, A0[1] + u[1] * step * i];
  const end: P2 = [A0[0] + u[0] * (step * n + 24), A0[1] + u[1] * (step * n + 24)];
  const Pt = (i: number): P2 => lerpP(A0, B0, i / n);
  const els: El[] = [];
  const m = l.split ?? 0;
  const L = Mk(n);
  if (l.fill?.length)
    for (const i of l.cut ?? []) {
      els.push({ k: 'poly', id: 'fb', p: [A0, L, B0], pen: 'b', fill: 0.12, line: false, enter: 'fade' }, { k: 'poly', id: `fa${i}`, p: [A0, Mk(i), Pt(i)], pen: 'a', fill: 0.24, line: false, enter: 'fade' });
    }
  els.push(seg('AB', A0, B0, { w: 2.6, enter: 'none' }));
  if (l.ray) els.push(seg('AX', A0, end, { w: 2 }), txt('vX', end, 'X', { dx: 9, dy: -8 }));
  if (l.split && l.cut) els.push(seg('pa', A0, Pt(m), { pen: 'a', w: 5, enter: 'fade' }), seg('pb', Pt(m), B0, { pen: 'b', w: 5, enter: 'fade' }));
  for (let i = 1; i <= (l.marks ?? 0); i++) {
    const p = Mk(i),
      pen = m ? (i <= m ? 'a' : 'b') : 'c';
    els.push(arc(`ar${i}`, Mk(i - 1), step, deg - 12, deg + 12, { pen, w: 1.8 }));
    if (l.nums !== false) els.push(txt(`n${i}`, p, `${i}`, { dx: -10, dy: -15, size: n > 7 ? 12 : 13.5, pen }));
  }
  if (l.join) els.push(seg('LB', L, B0, { pen: 'd', w: 2.4 }));
  for (const i of l.cut ?? []) {
    const a = Mk(i),
      p = Pt(i),
      v = unit(sub(p, a));
    els.push(seg(`c${i}`, a, [p[0] + v[0] * 7, p[1] + v[1] * 7], { pen: 'd', w: 2.4, ...(l.hotCut ? { hot: true } : {}) }), dotp(`d${i}`, p, { pen: 'e', r: 4 }));
  }
  if (l.cut) l.cut.forEach((i, j) => els.push(txt(`vP${i}`, Pt(i), l.cut!.length === 1 ? name : `P_${j + 1}`, { dy: 17, dx: 3, pen: 'e', bold: true, size: 15 })));
  els.push(txt('vA', A0, 'A', { dx: -13, dy: 4, enter: 'none' }), txt('vB', B0, 'B', { dx: 13, dy: 4, enter: 'none' }));
  return sheet(212, '線分 AB と、A からひいた半直線 AX。AX の上に、コンパスで等しい間かくの目もりをとる作図', els);
}
/** ノートのけい線で等分できるわけ */
export function noteFig(n: number, tilt: number, hot: boolean = false): Scene {
  const y = Array.from({ length: n + 1 }, (_, i) => 26 + (i * 132) / n);
  const a: P2 = [60, 26],
    b: P2 = [60 + tilt, 158];
  const pts = y.map((_, i) => lerpP(a, b, i / n));
  return sheet(184, `等しい間かくのけい線 ${n + 1} 本に、線分をななめにのせた図`, [
    ...y.map((v, i) => seg(`g${i}`, [18, v], [325, v], { pen: 'g', w: 1.5, enter: 'none' })),
    ...pts.slice(1).map((p, i) => seg(`s${i}`, pts[i], p, { pen: (['a', 'b', 'c', 'd'] as const)[i % 4], w: 4.5, enter: 'none', ...(hot ? { hot: true } : {}) })),
    ...pts.map((p, i) => dotp(`q${i}`, p, { pen: 'k', r: 3.6, enter: 'none' })),
  ]);
}
const whyDiv = (n: number, cut: number[], m: number, eqv: boolean): Why =>
  why(
    '平行線で、なぜ正しく分けられるの？',
    eqv ? '$AX$ の目もりは、どれも同じ間かく。平行線は**同じ比に切り分ける**ので、$AB$ の上でも等しい間かくになる。' : `$AX$ の上は、目もりで $${m}:${n - m}$ に分かれている。平行線は**同じ比に切り分ける**ので、$AB$ も $${m}:${n - m}$ になる。`,
    [
      { play: [divFig(n, { ray: true, marks: n, join: true, split: eqv ? 0 : m }), divFig(n, { ray: true, marks: n, join: true, cut: [cut[0]], split: eqv ? 0 : m, fill: [{ id: '', t: '', pen: 'a' }] })], note: '頂点 A のピラミッド形ができている' },
      { play: [noteFig(3, 0), noteFig(3, 90), noteFig(3, 190)], note: 'ノートのけい線も、間かくの等しい平行線。線分をどうかたむけても、3等分される' },
    ],
    '目で見た感じで分けると、少しずれてしまう。平行線を使えば、ぴったり分けられる。',
  );
function solveDiv(m: number, k: number, eqv: number): KitSolution {
  /* eqv > 0 なら eqv 等分、ほかは m:k */
  const b = steps(),
    n = eqv || m + k,
    cuts = eqv ? Array.from({ length: n - 1 }, (_, i) => i + 1) : [m];
  const sp = eqv ? 0 : m;
  const what = eqv ? `${n}等分` : `$${m}:${k}$ に分ける`;
  b.start(say(eqv ? `線分 $AB$ を $${n}$ 等分する` : `線分 $AB$ を $${m}:${k}$ に分ける点 $P$`), { label: '作図の問題を読む', goal: eqv ? '線分を、同じ長さに分ける方法を考える' : '線分を、決まった比に分ける方法を考える', desc: `ものさしではからずに、コンパスと平行線で${eqv ? '' : ' '}${what}${eqv ? 'する' : ''}`, fig: divFig(n, {}) });
  b.add(say('点 $A$ から、半直線 $AX$ をひく'), {
    label: '半直線をひく',
    goal: '目もりをとるための、もう1本の線を用意する',
    desc: '$X$ の方向は、どこでもよい。せますぎない角度にすると、かきやすい',
    fig: divFig(n, { ray: true }),
    quiz: choose('はじめに、何をひく？', '$A$ から出る、$AB$ とは別の半直線', [['$AB$ の垂直二等分線', '分けられるのは2つだけ。もっと自由に分けられる方法を考えよう'], ['$AB$ の上に、だいたいの点', '目分量では、ぴったりにならないよ']]),
    why: why('別の線を使うのは、なぜ？', '$AB$ の長さは、いつもきれいに分けられる数とはかぎらない。**好きな長さで目もりをとれる線**を使えば、いくつにでも分けられる。', [{ fig: divFig(n, { ray: true, marks: n }), note: 'この目もりの間かくは、どんな長さでもよい' }]),
  });
  b.add(say(`$AX$ 上に、コンパスで等しい間かくに $${n}$ 個の点をとる`), {
    label: '目もりをとる',
    goal: eqv ? '等分する数だけ、同じ間かくの目もりをとる' : '比の数の合計だけ、同じ間かくの目もりをとる',
    desc: eqv ? `$${n}$ 等分したいので、目もりは $${n}$ 個` : `$${m}:${k}$ に分けるので、目もりは合わせて $${m}+${k}=${n}$ 個`,
    fig: divFig(n, { ray: true, marks: n, split: sp }),
    quiz: choose(
      '等しい間かくの目もりは、いくつとる？',
      `$${n}$ 個`,
      eqv ? [[`$${n - 1}$ 個`, 'さいごの目もりは、$B$ と結ぶために使うよ。1つたりなくならないかな？'], [`$${n + 1}$ 個`, '$A$ から数えて、間の数を考えよう']] : [[`$${Math.max(m, k)}$ 個`, `全体は、$${m}$ と $${k}$ の両方が入る長さだよ`], m * k !== n && [`$${m * k}$ 個`, 'かけるのではなく、つないだ長さを考えよう'], [`$${n - 1}$ 個`, '$A$ から数えて、間がいくつあるかを考えよう']],
    ),
    why: eqv
      ? why('間かくは、どうやってそろえるの？', 'コンパスの**開きを変えずに**、とった点から次の点へと、順に写していく。', [{ play: Array.from({ length: Math.min(n, 5) }, (_, i) => divFig(n, { ray: true, marks: i + 1 })), note: '開きを変えなければ、いつも同じ長さになる' }])
      : why(`目もりが $${n}$ 個いるのは、なぜ？`, `$${m}:${k}$ は、同じ長さが**$${m}$ 個分と $${k}$ 個分**という意味。全体では $${m}+${k}=${n}$ 個分になる。`, [{ fig: divFig(n, { ray: true, marks: n, split: sp }), note: `青が $${m}$ 個、だいだいが $${k}$ 個` }], `$${m}$ 個や $${k}$ 個だけでは、全体の長さにならないよ。`),
  });
  b.add(say(`$${n}$ 番目の点と $B$ を結ぶ`), {
    label: '最後の点と B を結ぶ',
    goal: '平行線のもとになる線をひく',
    desc: `目もりの全体 $${n}$ 個分が、$AB$ の全体に対応する`,
    fig: divFig(n, { ray: true, marks: n, split: sp, join: true }),
    quiz: choose('$B$ と結ぶのは、どの点？', `$${n}$ 番目の点`, [eqv ? ['$1$ 番目の点', '全体と全体を対応させよう。$A$ からいちばん遠い点は？'] : [`$${m}$ 番目の点`, 'それは $P$ に対応する点。$B$ に対応するのは、全体のはしだよ'], [`$X$`, '$X$ は、目もりをとった点ではないよ']]),
    why: why('最後の点と結ぶのは、なぜ？', `$A$ から $${n}$ 番目までが $AX$ 上の**全体**、$A$ から $B$ までが $AB$ の**全体**。全体どうしを結ぶと、大きい三角形ができる。`, [{ fig: divFig(n, { ray: true, marks: n, split: sp, join: true }), note: 'この三角形の中に、平行線をひいていく' }]),
  });
  const cutS = eqv ? `$${cuts.join('$、$')}$ 番目の点` : `$${m}$ 番目の点`;
  b.add(say(`${cutS}を通り、その線に平行な線をひく`), {
    label: '平行線をひく',
    goal: eqv ? '目もりの間かくを、AB の上に写す' : '目もりの比を、AB の上に写す',
    desc: eqv ? `平行線と $AB$ の交点が、$${n}$ 等分する点になる` : `平行線と $AB$ の交点を $P$ とすると、$AP:PB=${m}:${k}$`,
    fig: divFig(n, { ray: true, marks: n, split: sp, join: true, cut: cuts, hotCut: true }),
    quiz: eqv
      ? choose('次に、どんな線をひく？', '残りの点から、さっきの線に平行な線', [['残りの点から、$AB$ に垂直な線', '垂直な線では、間かくが $AB$ のはしまで合わないよ'], ['残りの点と $B$ を結ぶ線', '全部 $B$ に集まってしまうね。$AB$ を切り分ける線がほしい']])
      : choose('平行線は、どの点からひく？', `$${m}$ 番目の点`, [m !== k && [`$${k}$ 番目の点`, `$A$ のほうが $${m}$ 個分。$A$ から数えてみよう`], ['$1$ 番目の点', `$AP$ は、同じ長さの $${m}$ 個分だよ`], [`$${n}$ 番目の点`, 'それは $B$ と結んだ点だよ']].filter((x) => Array.isArray(x) && x[0] !== `$${m}$ 番目の点`) as [string, string][]),
    why: whyDiv(n, cuts, m, !!eqv),
  });
  return b.done({
    answer: eqv ? `平行線と $AB$ の交点が、$AB$ を **${n}等分**する点` : `平行線と $AB$ の交点が、$AP:PB=${m}:${k}$ となる点 $P$`,
    check: eqv ? `コンパスで、となり合う点の間の長さをくらべると、${tsu(n)}とも同じになる。` : `$AP$ と $PB$ を目もりの数で見ると、$${m}$ 個分と $${k}$ 個分。合わせて $${n}$ 個分で、$AB$ の全体になっている！`,
    doneGoal: '線分を、ぴったり分けられた！',
  });
}
const div: Part = {
  kind: {
    k: 'div',
    name: '決まった比に分ける',
    group: '作図',
    sub: '線分 AB を m：n に分ける点',
    form: '線分 AB を {0} : {1} に分ける\n点 P を作図する',
    f: [fI('左の数'), fI('右の数')],
    ex: [vals('div', [3, 2]), vals('div', [1, 3]), vals('div', [2, 5])],
    note: 'A の側から順に。合わせて 10 までの整数',
    preview: (v) => {
      const [m, k] = readDiv(v);
      return divFig(m + k, { ray: true, marks: m + k, split: m });
    },
  },
  read(v): Job {
    const [m, k] = readDiv(v);
    return { text: `線分 AB を ${m}：${k} に分ける作図`, ask: { text: `線分 $AB$ を $${m}:${k}$ に分ける点 $P$ を、平行線を使って作図しよう。` }, start: '平行線を使って、線分を分ける', solve: () => solveDiv(m, k, 0) };
  },
};
function readDiv(v: Vals): [number, number] {
  const m = rRat(v, 0, '左の数', 99),
    k = rRat(v, 1, '右の数', 99),
    g = gcd(m, k);
  if (m / g + k / g > 10) throw new UserError('比の数の合計が大きいと、目もりがこまかくなりすぎます。簡単にした比で、合わせて 10 までにしてください');
  if (g > 1) return [m / g, k / g];
  return [m, k];
}
const readN = (v: Vals): number => rInt(v.f[0], '等分する数', { min: 2, max: 8 });
const divn: Part = {
  kind: {
    k: 'divn',
    name: '線分の等分',
    group: '作図',
    sub: '3等分・5等分などの作図',
    form: '線分 AB を {0} 等分する点を\n作図する',
    f: [fI('等分する数')],
    ex: [vals('divn', [3]), vals('divn', [5]), vals('divn', [4])],
    note: '2 から 8 までの整数',
    preview: (v) => divFig(readN(v), { ray: true, marks: readN(v) }),
  },
  read(v): Job {
    const n = readN(v);
    return { text: `線分 AB を ${n}等分する作図`, ask: { text: `線分 $AB$ を $${n}$ 等分する点を、平行線を使って作図しよう。` }, start: '平行線を使って、線分を等分する', solve: () => solveDiv(1, n - 1, n) };
  },
};
export const MORE: Part[] = [cross, div, divn];
