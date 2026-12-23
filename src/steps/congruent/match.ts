/* レベル2「合同条件」のつづき：辺が2つか3つ分かっている、2つの三角形を数字で見分ける（pairs）。
 *
 * 教科書の「合同な三角形を見つけ、合同条件を言いなさい」は、図の向きも、名前の順も、そろっていない。
 * だから、AB が DE でなく EF と等しいこともある。角は「2つの辺の間にあるか」を、かならず確かめる。
 * 言い切れないときは、できる三角形をぜんぶ計算して、ほんとうに重ならない組を図にする（まちがったことを言わないため）。 */
import { qeq, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { bounds, dist, type P2 } from '../../figure/geom.ts';
import { type Pen, type Scene } from '../../figure/scene.ts';
import { choose, steps } from '../../kit/build.ts';
import { left, say, type Line } from '../../kit/line.ts';
import { COND, carryTo } from '../../kit/proof.ts';
import { nodesStr, rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { plain } from '../../math/m.ts';
import { qnum } from '../../math/num.ts';
import { G_COND, TURNS } from './cond.ts';
import { titled, type Job, type Part } from './job.ts';
import { similarAt } from './one.ts';
import { ease, lay, laid, moved, placeTwo, shapeEls, sheet, triOfAngles, type AngMark, type Shape2, type SideMark, type Turn } from './two.ts';

const O1 = [
  { v: 'bb', t: '∠B（°）' },
  { v: 'ca', t: 'CA（cm）' },
  { v: 'aa', t: '∠A（°）' },
  { v: 'cc', t: '∠C（°）' },
];
const O2 = [
  { v: 'ee', t: '∠E（°）' },
  { v: 'fd', t: 'FD（cm）' },
  { v: 'dd', t: '∠D（°）' },
  { v: 'ff', t: '∠F（°）' },
];
export const PAIRS: Part = {
  kind: {
    k: 'pairs',
    name: '辺の長さで見分ける',
    group: G_COND,
    sub: '長さをくらべて、間の角を見る',
    form: '△ABC：AB＝{0} cm、\n　BC＝{1} cm、{a}＝{2}\n△DEF：DE＝{3} cm、\n　EF＝{4} cm、{b}＝{5}\nこの2つは、合同といえる？\n（右の三角形は {c}）',
    f: ['AB', 'BC', '△ABC の3つめ', 'DE', 'EF', '△DEF の3つめ'].map((name) => ({ name, ops: '.', size: 's' as const })),
    o: [{ name: '△ABC の3つめ', items: O1 }, { name: '△DEF の3つめ', items: O2 }, TURNS],
    ex: [vals('pairs', [5, 7, 60, 7, 5, 60], ['bb', 'ee', 'turn']), vals('pairs', [5, 7, 8, 8, 5, 7], ['ca', 'fd', 'flip']), vals('pairs', [7, 5, 40, 7, 5, 40], ['aa', 'dd', 'same'])],
    note: '3つめは、両方とも角か、両方とも辺にする',
    preview: (v) => pic(dataOf(v)),
  },
  read: (v) => job(v),
};

const SIDE1 = ['AB', 'BC', 'CA'],
  SIDE2 = ['DE', 'EF', 'FD'];
/** 3辺の長さ（AB・BC・CA の順）。角は、辺 i と i-1 の間が頂点 i */
type Tri = [number, number, number];
interface Data {
  /** 打った文字（1つめの辺・2つめの辺・3つめ）と、その値 */
  t1: string[];
  t2: string[];
  q1: Rat[];
  q2: Rat[];
  /** 分かっている角の頂点（0・1・2）。3つめが辺なら null */
  g1: number | null;
  g2: number | null;
  /** 合同のとき：A・B・C に対応する頂点の番号 */
  m: number[] | null;
  /** 合同でないとき、くらべやすいようにそろえる順 */
  see: number[];
  /** ぜったいに合同にならないなら true、形が決まらないだけなら false */
  never: boolean;
  a: P2[];
  b: P2[];
  h: number;
}
const NM = ['A', 'B', 'C'],
  ND = ['D', 'E', 'F'];
/** 2辺（頂点1をはさむ x、y）と、頂点 g の角 w から、できる三角形をぜんぶ */
function tris(x: number, y: number, g: number, w: number): Tri[] {
  const c = Math.cos((w * Math.PI) / 180),
    s = Math.sin((w * Math.PI) / 180);
  if (g === 1) return [[x, y, Math.sqrt(x * x + y * y - 2 * x * y * c)]];
  /* 間にない角：となりの辺 n と、向かいの辺 o。残りの辺は、2次方程式の解（大きいほうが先） */
  const [n, o] = g === 0 ? [x, y] : [y, x];
  const D = o * o - n * n * s * s;
  if (D < -1e-9) return [];
  const r = Math.sqrt(Math.max(0, D));
  return (r < 1e-6 ? [n * c] : [n * c + r, n * c - r]).filter((z) => z > 1e-6).map((z): Tri => [x, y, z]);
}
const sorted = (t: Tri): number[] => [...t].sort((p, q) => p - q);
const alike = (p: Tri, q: Tri): boolean => sorted(p).every((x, i) => Math.abs(x - sorted(q)[i]) < 1e-6 * x);
/** 頂点のならべかえ m のとき、辺 i（頂点 i と i+1）が、△DEF のどの辺になるか */
const sideAt = (m: readonly number[], i: number): number => {
  const [p, q] = [m[i], m[(i + 1) % 3]];
  return q === (p + 1) % 3 ? p : q;
};
const PERMS = [[0, 1, 2], [2, 1, 0], [1, 2, 0], [2, 0, 1], [0, 2, 1], [1, 0, 2]];

function dataOf(v: Vals): Data {
  const o1 = rOpt(v, 0, O1.map((x) => x.v)),
    o2 = rOpt(v, 1, O2.map((x) => x.v));
  const g1 = o1 === 'ca' ? null : ['aa', 'bb', 'cc'].indexOf(o1),
    g2 = o2 === 'fd' ? null : ['dd', 'ee', 'ff'].indexOf(o2);
  if ((g1 === null) !== (g2 === null)) throw new UserError('3つめは、両方とも角か、両方とも辺にそろえてください');
  const len = (i: number, nm: string): Rat => {
    const q = rNum(v.f[i], nm, { pos: true });
    if (qnum(q) > 999) throw new UserError(`${nm} は、999 以下にしてください`);
    return q;
  };
  const third = (i: number, g: number | null, side: string, n: readonly string[]): Rat => (g === null ? len(i, side) : rNum(v.f[i], `∠${n[g]}`, { pos: true, max: 170, noFrac: true }));
  const q1 = [len(0, 'AB'), len(1, 'BC'), third(2, g1, 'CA', NM)],
    q2 = [len(3, 'DE'), len(4, 'EF'), third(5, g2, 'FD', ND)];
  const all = (q: Rat[], g: number | null, nm: string): Tri[] => {
    const [x, y, z] = q.map(qnum);
    if (g === null) {
      if (2 * Math.max(x, y, z) >= x + y + z) throw new UserError(`${nm} が、三角形になりません。いちばん長い辺が、残りの2辺の和より短くなるようにしてください`);
      return [[x, y, z]];
    }
    const T = tris(x, y, g, z);
    if (!T.length) throw new UserError(`この長さと角では、${nm} がかけません。角を小さくするか、角の向かいの辺を長くしてください`);
    return T;
  };
  const T1 = all(q1, g1, '△ABC'),
    T2 = all(q2, g2, '△DEF');
  const eqs = (m: readonly number[], k: number): number => [0, 1, 2].filter((i) => i < k && sideAt(m, i) < k && qeq(q1[i], q2[sideAt(m, i)])).length;
  let m: number[] | null = null;
  if (g1 === null) m = PERMS.find((p) => eqs(p, 3) === 3) ?? null;
  else if (g1 === 1 && g2 === 1 && qeq(q1[2], q2[2])) m = PERMS.slice(0, 2).find((p) => eqs(p, 2) === 2) ?? null;
  /* 重ねて見せるときの順：等しい辺がいちばん多くなる順（同じなら、BC がそろう順） */
  const score = (p: readonly number[]): number => (g1 === null ? 2 * eqs(p, 3) + (qeq(q1[1], q2[sideAt(p, 1)]) ? 1 : 0) : eqs(p, 2));
  const see = m ?? (g1 === null ? PERMS : PERMS.slice(0, 2)).reduce((x, y) => (score(y) > score(x) ? y : x));
  let pick: [Tri, Tri] = [T1[0], T2[0]],
    never = false;
  if (!m) {
    const bad = T1.flatMap((x) => T2.map((y): [Tri, Tri] => [x, y])).filter(([x, y]) => !alike(x, y));
    /* 合同条件には当てはまらないのに、たまたま同じ三角形になる数（向かいの辺のほうが長い、など） */
    if (!bad.length) throw new UserError('この数だと、3つの合同条件には当てはまらないのに、たまたま合同になる、特別な場合です。角か辺の長さを、少し変えてください');
    pick = bad[0];
    never = bad.length === T1.length * T2.length;
  }
  /* 図：ほんとうの形でかく。細すぎるときだけ、見やすい形に直す。大きさの差は 1.5倍まで */
  const shape = (t: Tri, size: number): P2[] => {
    const deg = (p: number, q: number, r: number): number => (Math.acos(Math.max(-1, Math.min(1, (p * p + q * q - r * r) / (2 * p * q)))) * 180) / Math.PI;
    const ps = triOfAngles(deg(t[0], t[2], t[1]), deg(t[0], t[1], t[2]), 22).ps;
    const s = size / (dist(ps[0], ps[1]) + dist(ps[1], ps[2]) + dist(ps[2], ps[0]));
    return ps.map((p) => [p[0] * s, p[1] * s]);
  };
  const sum = (t: Tri): number => t[0] + t[1] + t[2];
  const p1 = shape(pick[0], 1),
    p2 = moved(shape(pick[1], Math.min(1.5, Math.max(1 / 1.5, sum(pick[1]) / sum(pick[0])))), rOpt(v, 2, ['turn', 'flip', 'same']) as Turn);
  const h = 190,
    raw = (i: number): string => nodesStr(v.f[i]);
  const t1 = [raw(0), raw(1), raw(2)],
    t2 = [raw(3), raw(4), raw(5)];
  const tag = (t: string[], g: number | null): (string | null)[] => t.map((x, i) => (i < 2 || g === null ? `${x}'cm'` : null));
  /* 重ねたときに、わくから出ない大きさをさがす */
  let a: P2[] = [],
    b: P2[] = [];
  for (let k = 34; k <= 64; k += 3) {
    [a, b] = placeTwo(p1, p2, h, { m: k, top: 34, tags: [tag(t1, g1), tag(t2, g2)] });
    const c = bounds(similarAt(a, see.map((i) => b[i])));
    if (c.x0 > 6 && c.y0 > 6 && c.y1 < h - 6) break;
  }
  return { t1, t2, q1, q2, g1, g2, m, see, never, a, b, h };
}

interface Look {
  /** 光らせる辺（番号 → 色） */
  s1?: (Pen | undefined)[];
  s2?: (Pen | undefined)[];
  /** 角の色（光らせる） */
  g?: Pen;
}
const fact = (P: Data, two: boolean): string[] => {
  const [t, g, S, N] = two ? [P.t2, P.g2, SIDE2, ND] : [P.t1, P.g1, SIDE1, NM];
  return [`${S[0]}=${t[0]}'cm'`, `${S[1]}=${t[1]}'cm'`, g === null ? `${S[2]}=${t[2]}'cm'` : `∠${N[g]}=${t[2]}°`];
};
function pic(P: Data, o: Look = {}): Scene {
  const side = (t: string[], g: number | null, pens: (Pen | undefined)[] = []): (SideMark | null)[] =>
    t.map((x, i) => (i < 2 || g === null ? { t: `${x}'cm'`, ...(pens[i] ? { pen: pens[i], hot: true, line: true } : {}) } : null));
  const angs = (t: string[], g: number | null): (AngMark | null)[] => [0, 1, 2].map((i) => (i === g ? { t: `${t[2]}°`, ...(o.g ? { pen: o.g, hot: true } : {}) } : null));
  const A: Shape2 = { ps: P.a, nm: NM, s: side(P.t1, P.g1, o.s1), g: angs(P.t1, P.g1) },
    B: Shape2 = { ps: P.b, nm: ND, s: side(P.t2, P.g2, o.s2), g: angs(P.t2, P.g2) };
  const list = (two: boolean): string => fact(P, two).map((x) => plain(x)).join('、');
  return sheet(P.h, `△ABC（${list(false)}）と △DEF（${list(true)}）`, [...shapeEls('p', A), ...shapeEls('q', B)]);
}

function job(v: Vals): Job {
  const P = dataOf(v);
  const n = P.g1 === null ? 3 : 2;
  const mate = (i: number): number => sideAt(P.see, i);
  /** 等しい辺の組（△ABC の辺の番号） */
  const same = [0, 1, 2].slice(0, n).filter((i) => qeq(P.q1[i], P.q2[mate(i)]));
  const PEN: Pen[] = ['a', 'b', 'c'];
  const s1 = [0, 1, 2].map((i) => (same.includes(i) ? PEN[i] : undefined)),
    s2: (Pen | undefined)[] = [undefined, undefined, undefined];
  for (const i of same) s2[mate(i)] = PEN[i];
  /** 対応する順に読んだ辺の名前（AB の相手が EF なら FE） */
  const read = (i: number): string => ND[P.see[i]] + ND[P.see[(i + 1) % 3]];
  const T1 = fact(P, false),
    T2 = fact(P, true);
  const flat = (x: string): string => plain(x).replace(/ /g, '').replace(/cm/g, '').replace(/=/g, '＝');
  return {
    text: titled(`${T1.map(flat).join('、')}と、${T2.map(flat).join('、')}`, `${T1.slice(0, 2).map(flat).join('、')} の △ABC と、△DEF は合同？`, '△ABC と △DEF は、合同といえる？'),
    ask: { text: `$△ABC$ は、${T1.map((x) => `$${x}$`).join('、')}。\n$△DEF$ は、${T2.map((x) => `$${x}$`).join('、')}。\nこの2つは、合同といえる？` },
    start: '2つの三角形が、合同か調べる',
    solve() {
      const b = steps();
      /* けた数の多い小数だと、1行に入らない。3つめを、つぎの行に送る */
      const long = [...P.t1, ...P.t2].some((x) => x.length > 4);
      const row = (nm: string, T: string[]): Line[] => (long ? [left(`${nm}：${T[0]}、${T[1]}`), left(`　　${T[2]}`)] : [left(`${nm}：${T.join('、')}`)]);
      b.start([...row('△ABC', T1), ...row('△DEF', T2)], {
        label: '問題を読む',
        goal: '2つの三角形が、合同か調べる',
        desc: n === 3 ? 'わかっているのは、どちらも **辺が3つ**' : 'わかっているのは、どちらも **辺が2つ** と **角が1つ**',
        fig: pic(P),
      });
      /* 辺をくらべる */
      const full = same.length === n;
      const ab = same.includes(0) ? SIDE2[mate(0)] : null;
      const twin = P.q2.slice(0, n).filter((q) => qeq(q, P.q1[0])).length > 1 || qeq(P.q1[0], P.q1[1]);
      /* どの辺ともつながらない辺が、1つでもあれば、それを言う */
      const lone = [0, 1, 2].slice(0, n).find((i) => !same.includes(i));
      b.add(
        [...same.map((i) => left(`#${PEN[i]}{${SIDE1[i]}=${read(i)}}=${P.t1[i]}'cm'`)), ...(lone === undefined ? [] : [left(`#e{${SIDE1[lone]}≠${read(lone)}}（${P.t1[lone]}'cm'と${P.t2[mate(lone)]}'cm'）`)])],
        {
          label: '辺の長さをくらべる',
          goal: '長さの等しい辺を、組にする',
          desc: full ? `場所や名前の順ではなく、**長さ** で組にする。等しい辺は、${n}組` : `長さで組にしてみると、合わない辺がのこる`,
          fig: pic(P, { s1, s2 }),
          ...(twin
            ? { quiz: choose('長さの等しい辺は、何組できる？', `${same.length}組`, [[`${same.length + 1}組`, '同じ長さの辺を、1本ずつ組にしていこう'], [`${same.length > 0 ? same.length - 1 : 2}組`, '書いてある長さを、1つずつ見くらべよう']]) }
            : {
                quiz: choose(`辺 $AB$ と長さが等しいのは、どの辺？`, ab ? `辺 $${ab}$` : '等しい辺はない', [
                  ...SIDE2.slice(0, n).map((x): [string, string] => [`辺 $${x}$`, '名前の順や場所ではなく、書いてある長さをくらべよう']),
                  ['等しい辺はない', '右の三角形の長さを、1つずつ見てみよう'],
                ]),
              }),
          why: {
            title: 'どの辺どうしを、くらべればいいの？',
            rule: '合同な三角形は、向きを変えると重なる。だから、置いてある場所や名前の順ではなく、**長さが同じもの** どうしを組にする。',
            blocks: [{ fig: pic(P, { s1, s2 }), note: '同じ色の辺が、同じ長さ' }],
            warn: '$AB$ の相手が $DE$ とは、かぎらない。',
          },
        },
      );
      const midOk = P.g1 === 1 && P.g2 === 1;
      if (n === 2 && full) {
        const out = [P.g1 !== 1 ? { a: `∠${NM[P.g1!]}`, x: 'AB', y: 'BC', mid: '∠B' } : null, P.g2 !== 1 ? { a: `∠${ND[P.g2!]}`, x: 'DE', y: 'EF', mid: '∠E' } : null].filter((z) => z !== null);
        const eqA = qeq(P.q1[2], P.q2[2]);
        const ask = out[0] ?? { a: '∠E', x: 'DE', y: 'EF', mid: '∠E' };
        const T = ask.x === 'AB' ? NM : ND;
        b.add(
          midOk ? [left(`∠B${eqA ? '=' : '≠'}∠E（${P.t1[2]}°と${P.t2[2]}°）`)] : out.map((z) => left(`#e{${z.a}} は、$${z.x}$ と $${z.y}$ の **間の角ではない**`.replace(/\$/g, '').replace(/\*\*/g, ''))),
          {
            label: '間の角を見る',
            goal: '角が、2つの辺の間にあるか見る',
            desc: midOk ? `$∠B$ も $∠E$ も、2つの辺の **間の角**。${eqA ? '大きさも等しい' : 'でも、大きさがちがう'}` : `2つの辺 $${ask.x}$ と $${ask.y}$ の間の角は $${ask.mid}$。分かっている $${ask.a}$ は、間の角ではない`,
            fig: pic(P, { s1, s2, g: midOk && eqA ? 'd' : 'e' }),
            quiz: choose(`2つの辺 $${ask.x}$ と $${ask.y}$ の、間の角は？`, `$${ask.mid}$`, [
              [`$∠${T[0]}$`, `その角をはさんでいるのは、$${ask.x}$ と、どの辺かな？`],
              [`$∠${T[2]}$`, `その角をはさんでいるのは、$${ask.y}$ と、どの辺かな？`],
            ]),
            why: {
              title: '「間の角」は、どうやって見つけるの？',
              rule: `2つの辺が **くっついている頂点** の角が、間の角。$${ask.x}$ と $${ask.y}$ の両方に出てくる文字は $${T[1]}$ だから、$∠${T[1]}$。`,
              blocks: [{ fig: pic(P, { s1, s2, g: midOk && eqA ? 'd' : 'e' }), note: '色のついた2つの辺と、分かっている角の場所を見よう' }],
              warn: midOk ? '図の見た目ではなく、文字でたしかめると、まちがえない。' : '角の大きさが同じでも、間の角でなければ「2組の辺とその間の角」は使えない。',
            },
          },
        );
      }
      const cw = n === 3 ? COND.sss : COND.sas;
      const others: [string, string][] = [
        ...(n === 3 ? ([[COND.sas, '角は、1つも分かっていないよ']] as [string, string][]) : ([[COND.sss, '3つめの辺の長さは、分かっていたかな？']] as [string, string][])),
        [COND.asa, n === 3 ? '角は、1つも分かっていないよ' : '等しい角は、1組だけだよ'],
        ['3つの合同条件は、どれも使えない', '等しい辺と角の数と、場所をたしかめよう'],
      ];
      if (P.m) {
        const nb = P.m.map((i) => ND[i]),
          bb = P.m.map((i) => P.b[i]);
        b.add([say(`**${cw}**`)], {
          label: '合同条件を言う',
          goal: '使える合同条件を、言葉で言う',
          desc: n === 3 ? '等しい辺が3組そろった。角を調べなくても、合同といえる' : '等しい辺が2組と、その間の角。だから、この条件が使える',
          fig: pic(P, { s1, s2, ...(n === 2 ? { g: 'd' as Pen } : {}) }),
          quiz: choose('使える合同条件は、どれ？', cw, others),
          why: {
            title: n === 3 ? '角を調べなくても、いいの？' : 'なぜ「その間の」がいるの？',
            rule: n === 3 ? '3辺の長さを決めると、三角形は **1つに決まる**。角の大きさも、いっしょに決まってしまう。' : '間の角を決めると、2つの辺の開きぐあいが決まり、三角形は **1つに決まる**。',
            blocks: [{ fig: pic(P, { s1, s2 }), note: n === 3 ? `${T1.map((x) => `$${x}$`).join('、')} の三角形は、だれがかいても同じ形になる` : `$∠B$ の開きが同じなら、$A$ と $C$ を結ぶ辺の長さも同じになる` }],
            warn: n === 3 ? '「3組の角」では、合同とはいえない。大きさが決まらないから。' : '角が間にないと、形のちがう三角形が2つできることがある。',
          },
        });
        const A: Shape2 = { ps: P.a, nm: NM, pen: 'a', fill: 0.16, vp: ['a', 'b', 'c'] },
          B2: Shape2 = { ps: bb, nm: nb, pen: 'b', fill: 0.2, vp: ['a', 'b', 'c'] };
        /* 二等辺三角形・正三角形では、正しい書き方がいくつもあるので、まちがいに入れない */
        const good = (p: readonly number[]): boolean => [0, 1, 2].every((i) => (i < n && sideAt(p, i) < n ? qeq(P.q1[i], P.q2[sideAt(p, i)]) : i >= n && sideAt(p, i) >= n));
        b.add([left(`△#a{A}#b{B}#c{C}≡△#a{${nb[0]}}#b{${nb[1]}}#c{${nb[2]}}`)], {
          label: '≡ を使って書く',
          goal: '合同を、対応する順に書く',
          desc: `$AB=${nb[0]}${nb[1]}$、$BC=${nb[1]}${nb[2]}$ だから、$A$ と $${nb[0]}$、$B$ と $${nb[1]}$、$C$ と $${nb[2]}$ が対応する`,
          fig: laid(P.h, '△DEF を △ABC に重ねたところ', A, B2),
          tween: lay(P.h, '△DEF を △ABC に重ねていくところ', A, B2),
          ms: 2200,
          quiz: choose(
            '合同を表す式は、どれ？',
            `$△ABC≡△${nb.join('')}$`,
            PERMS.filter((p) => !good(p)).map((p): [string, string] => [`$△ABC≡△${p.map((i) => ND[i]).join('')}$`, `この順だと、$AB$ と $${ND[p[0]]}${ND[p[1]]}$、$BC$ と $${ND[p[1]]}${ND[p[2]]}$ が対応する。長さは合っているかな？`]),
          ),
          why: {
            title: '対応する頂点は、どう決めるの？',
            rule: '等しい辺の組を見る。$AB$ と $BC$ の両方にある $B$ の相手は、**それぞれの相手の辺の、両方にある文字**。',
            blocks: [{ lines: [left(`#a{AB}=#a{${nb[0]}${nb[1]}}`), left(`#b{BC}=#b{${nb[1]}${nb[2]}}`)], note: `右の2つの両方にあるのは $${nb[1]}$。だから、$B$ の相手は $${nb[1]}$` }],
            warn: '≡ の左右は、対応する頂点を同じ順に書く。いつも $DEF$ の順とは、かぎらない。',
          },
        });
        return b.done({
          answer: `$△ABC≡△${nb.join('')}$（${cw}）`,
          check: n === 3 ? `長さを組にすると、${[0, 1, 2].map((i) => `$${SIDE1[i]}=${read(i)}=${P.t1[i]}$ cm`).join('、')}。3組とも合っている。` : `$∠B$ をはさむのは $${P.t1[0]}$ cm と $${P.t1[1]}$ cm。$∠E$ をはさむのも、$${P.t2[0]}$ cm と $${P.t2[1]}$ cm で、同じ組。`,
          doneGoal: '数字から、合同を見つけた！',
        });
      }
      /* 合同といえない：重ねてみる */
      const cx = P.see.map((i) => P.b[i]);
      const onto = carryTo(cx, similarAt(P.a, cx));
      const over = (ps: readonly P2[]): Scene => sheet(P.h, '△DEF を △ABC に重ねても、ぴったりは重ならないところ', [...shapeEls('p', { ps: P.a, nm: NM, pen: 'a', fill: 0.16 }), ...shapeEls('q', { ps, nm: [], pen: 'b', fill: 0.2, bare: true })]);
      const why = !full ? '等しくない辺があるので、**重ならない**' : midOk ? '間の角の大きさがちがうので、**重ならない**' : '3つの合同条件の、**どれにも当てはまらない**';
      b.add([say(why)], {
        label: '重ねて確かめる',
        goal: '重ならない三角形があるか、見る',
        desc: !full ? '辺の長さがちがうと、どこかがはみ出す' : midOk ? '開きぐあいがちがうので、残りの辺の長さも変わる' : '書いてある3つの数のとおりにかいても、**ぴったり重ならない** 形ができる',
        fig: over(onto(1)),
        tween: (t) => over(onto(ease(t))),
        ms: 2200,
        quiz: choose('この2つは、合同といえる？', P.never ? '合同ではない' : '合同とはいえない', [
          ['合同といえる', !full ? '長さの合わない辺が、残っていなかったかな？' : midOk ? '間の角の大きさは、同じだったかな？' : '分かっている角は、2つの辺の間にあったかな？'],
        ]),
        why: {
          title: n === 3 ? 'どこが同じなら、合同といえたの？' : midOk || !full ? 'どこが同じなら、合同といえたの？' : '数字が3つとも同じでも、だめなの？',
          rule: n === 3 ? '3組の辺が **ぜんぶ** 等しければ、合同。1組でもちがうと、ぴったりは重ならない。' : midOk || !full ? '2組の辺と、その **間の角** がぜんぶ等しければ、合同。1つでもちがうと、ぴったりは重ならない。' : '同じ数でも、角の **場所** がちがうと、ちがう形ができる。間の角でないときは、合同とはいえない。',
          blocks: [{ play: [pic(P), over(onto(1))], note: '左の三角形の上に、右の三角形を重ねてみたところ' }],
          warn: '数字の数だけでなく、「どこの辺・どこの角か」まで見よう。',
        },
      });
      return b.done({
        answer: P.never ? '合同ではない' : '合同とはいえない',
        check: !full
          ? `$${SIDE1[lone!]}=${P.t1[lone!]}$ cm と組になる辺が、$△DEF$ にのこっていない。`
          : midOk
            ? `$∠B=${P.t1[2]}°$、$∠E=${P.t2[2]}°$。2組の辺が等しくても、間の角がちがう。`
            : `${P.g1 !== 1 ? `$∠${NM[P.g1!]}$` : `$∠${ND[P.g2!]}$`} は、2つの辺の間の角ではない。図のように、重ならない三角形があった。`,
        doneGoal: '合同といえないわけを、言えた！',
      });
    },
  };
}
