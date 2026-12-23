/* 中点連結定理：三角形・台形・四角形の4辺の中点・3等分点・角。 */
import { UserError } from '../../core/step.ts';
import { lerpP, mid, polar, type P2 } from '../../figure/geom.ts';
import { poly, type Scene } from '../../figure/scene.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, say, type Line } from '../../kit/line.ts';
import type { KitSolution, Quiz, Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { Q, fL, fX, half, less, lenNg, nt, nv, oneX, opt, qadd, qdiv, qeq, qmul, qnum, qsub, rLen, rLenX, twice, type Job, type Part, type Rat } from './base.ts';
import { Desk, Pic, ghost, place, roomy, triOf, triOk, type Fill, type Look } from './fig.ts';
import { trapPic, valueQ } from './par.ts';
import { once } from './prop.ts';

export const G_MID = '中点連結定理';

/* ---- 共通の手 ---- */

/** △ABC の辺 AB、AC の中点 M、N を結ぶと、なぜ半分になるのか */
export function whyMid(tri: string, m: string, n: string): Why {
  const [a, b, c] = [...tri];
  const t = place(triOf(9, 10, 11), { x0: 56, y0: 28, x1: 287, y1: 170 });
  const P = { [a]: t.A, [b]: t.B, [c]: t.C, [m]: mid(t.A, t.B), [n]: mid(t.A, t.C) };
  const p = new Pic({ P, h: 194, edges: [a + b, a + c, b + c, m + n], alt: `三角形 ${tri} の2辺の中点 ${m}、${n} を結んだ図` });
  const tk: Look = { tick: [[a + m, 1], [m + b, 1], [a + n, 2], [n + c, 2]] };
  const big: Fill = { id: 'bg', t: tri, pen: 'b', f: 0.13 };
  const g = (k: number): Scene => {
    const s = p.scene({ ...tk, fill: [big] });
    return { ...s, els: [...s.els, poly('gz', [P[a], lerpP(P[a], P[b], k), lerpP(P[a], P[c], k)], { pen: 'a', fill: 0.28, w: 3, enter: 'none' })] };
  };
  const by = (k: number): Scene => {
    const s = p.scene({ ...tk, hi: [{ s: m + n, pen: 'a' }] });
    const w = P[n][0] - P[m][0];
    return { ...s, els: [...s.els, poly('g1', [[P[b][0] + w * k, P[b][1]], [P[b][0] + w * (k + 1), P[b][1]]], { pen: 'a', w: 6, enter: 'none', open: true })] };
  };
  return why(
    '中点を結ぶと、なぜ半分になるの？',
    `中点だから、$${a}${m}:${a}${b}$ も $${a}${n}:${a}${c}$ も $1:2$。$∠${a}$ は共通なので、$△${a}${m}${n}$ と $△${tri}$ は**相似比 $1:2$** の相似。`,
    [
      { play: [g(0.5), g(1)], note: `小さい三角形を2倍すると、ぴったり重なる。だから $${m}${n}$ の2倍が $${b}${c}$` },
      { play: [by(0), by(1)], note: `$${m}${n}$ と同じ長さが、$${b}${c}$ にちょうど2つ入る` },
    ],
    '辺のまん中でない点には、使えないよ。',
  );
}
/** 定理を使って、平行と長さの関係を言う */
export function theorem(b: Builder, d: Desk, o: { tri: string; m: string; n: string; label?: string; goal?: string; seen: Set<string>; desc?: string; quiz?: Quiz[] | null; fill?: Fill[]; lines?: Line[]; more?: string }): void {
  const [a, x, y] = [...o.tri],
    mn = o.m + o.n,
    xy = x + y;
  const fill = o.fill ?? [
    { id: 'bg', t: o.tri, pen: 'b' as const, f: 0.13 },
    { id: 'sm', t: a + mn, pen: 'a' as const, f: 0.26 },
  ];
  const f = d.look({ fill, hi: [{ s: mn, pen: 'a' }, { s: xy, pen: 'b' }] });
  b.add(o.lines ?? [ctr(`#a{${mn}}//#b{${xy}}`), ctr(`#a{${mn}}=[1/2]#b{${xy}}`)], {
    label: o.label ?? '中点連結定理を使う',
    goal: o.goal ?? '中点を結んだ線分の、向きと長さを言う',
    desc: o.desc ?? `$△${o.tri}$ で、$${o.m}$ と $${o.n}$ は2辺の中点。$${mn}$ は $${xy}$ に平行で、長さは半分${o.more ?? ''}`,
    ...(o.quiz === null
      ? {}
      : {
          quiz:
            o.quiz ??
            choose(`$△${o.tri}$ で、中点を結んだ $${mn}$ について言えることは？`, `$${xy}$ に平行で、長さは $${xy}$ の半分`, [
              [`$${xy}$ に平行で、長さは $${xy}$ の2倍`, `図で、$${mn}$ と $${xy}$ の長さをくらべてみよう`],
              [`$${xy}$ に垂直で、長さは $${xy}$ の半分`, `$${mn}$ と $${xy}$ の向きを、図で見よう`],
              [`$${xy}$ に平行だが、長さは分からない`, '中点だから、小さい三角形は大きい三角形の何倍になっているかな？'],
            ]),
        }),
    fig: f,
    ...ghost(f, d.pic.pts(a + mn), d.pic.pts(o.tri), 'a'),
    ...once(o.seen, 'mid', whyMid(o.tri, o.m, o.n)),
  });
}
/** 半分にする・2倍にする手 */
export function halfStep(b: Builder, d: Desk, o: { t: string; of: string; v: Rat; dir: 'half' | 'twice'; letter?: string; label?: string; goal?: string; fill?: Fill[]; desc?: string; why?: Why; quiz?: boolean }): Rat {
  const r = o.dir === 'half' ? half(o.v) : twice(o.v);
  const k = o.dir === 'half' ? '[1/2]' : '2';
  const X = o.letter ? `#e{${o.letter}}` : `#a{${o.t}}`,
    word = o.dir === 'half' ? '半分' : '2倍';
  const look: Look = o.fill ? { fill: o.fill } : {};
  b.group({
    label: o.label ?? `${o.t} の長さを求める`,
    goal: o.goal ?? `${o.of} の長さから、${o.t} を求める`,
    desc: o.desc ?? `$${o.t}$ の長さは、$${o.of}$ の${word}`,
    ...(o.quiz === false
      ? {}
      : {
          quiz: chooseVal(
            `$${o.t}$ の長さは？`,
            `$${nv(r)}'cm'$`,
            lenNg(r, [
              [o.dir === 'half' ? twice(o.v) : half(o.v), `$${o.t}$ と $${o.of}$ は、どちらが長いかな？ 図で見よう`],
              [o.v, `それは $${o.of}$ の長さ。同じではないよ`],
              [o.dir === 'half' ? qdiv(o.v, Q(3)) : qmul(o.v, Q(3)), '中点は、辺を2つに分ける点だよ'],
              [o.dir === 'half' ? qsub(o.v, Q(2)) : qadd(o.v, Q(2)), 'たし算・ひき算ではなく、何倍かで考えよう'],
            ]),
          ),
        }),
  });
  b.step(ctr(`#a{${o.t}}=${k}×#b{${o.of}}`), { label: '式を立てる', desc: `短いほうが、長いほうの半分。$${o.t}$ は $${o.of}$ の${word}`, fig: d.look({ ...look, hi: [{ s: o.of, pen: 'b' }, { s: o.t, pen: 'a', hot: true }] }), ...(o.why ? { why: o.why } : {}) });
  d.put(o.t, nv(r), o.letter ? 'e' : 'a');
  b.step(ctr(`${X}=${k}×${nv(o.v)}=${nv(r)}`), { label: '計算する', desc: `$${o.t}=${nv(r)}'cm'$。図に書きこむ`, fig: d.look({ ...look, hi: [{ s: o.t, pen: o.letter ? 'e' : 'a', hot: true }] }) });
  return r;
}

/* ---- 三角形 ---- */

interface Mid {
  w: 'mid' | 'para';
  v: Record<string, Rat>;
  xs: [string, string][];
}
const MF = ['BC', 'MN', 'AC', 'AN'];
function readMid(v: Vals): Mid {
  const w = rOpt(v, 0, ['mid', 'para'] as const);
  const L = MF.map((n, i) => rLenX(v, i, n));
  const xs: [string, string][] = [];
  const val: Record<string, Rat> = {};
  MF.forEach((n, i) => {
    const x = L[i];
    if (x === 'x' || x === 'y') xs.push([n, x]);
    else if (x) val[n] = x;
  });
  if (!xs.length) throw new UserError('求めたい長さの欄に x を入れてください。もう1つ求めるときは y も使えます');
  if (new Set(xs.map((x) => x[1])).size < xs.length) throw new UserError('同じ文字が2つの欄に入っています。1つは x、もう1つは y にしてください');
  for (const [a, c] of [['MN', 'BC'], ['AN', 'AC']]) {
    if (val[a] && val[c] && !qeq(twice(val[a]), val[c])) throw new UserError(`${a} は ${c} の半分になるはずです。長さを見なおしてください`);
    const x = xs.find((z) => z[0] === a || z[0] === c);
    if (!x) continue;
    const o = x[0] === a ? c : a;
    if (!val[o]) throw new UserError(`${x[0]} を求めるには、${o} の長さが要ります。${o} に数を入れてください`);
    val[x[0]] = x[0] === a ? half(val[o]) : twice(val[o]);
  }
  xs.sort((p, q) => p[1].localeCompare(q[1]));
  return { w, v: val, xs };
}
function midDesk(t: Mid): Desk {
  const g = (n: string, m: string): number | null => (t.v[n] ? qnum(t.v[n]) : t.v[m] ? 2 * qnum(t.v[m]) : null);
  const bc = g('BC', 'MN'),
    ac = g('AC', 'AN');
  let s = triOf(null, ac, bc);
  if (bc && ac && ac > 2.4 * bc) s = triOf(null, null, bc);
  const P = place(s, { x0: 56, y0: 28, x1: 287, y1: 188 });
  const d = new Desk(new Pic({ P: { ...P, M: mid(P.A, P.B), N: mid(P.A, P.C) }, h: 214, edges: ['AB', 'AC', 'BC', 'MN'], alt: '三角形 ABC の辺 AB の中点 M と、辺 AC の上の点 N を結んだ図' }));
  for (const n of MF) {
    const x = t.xs.find((z) => z[0] === n);
    if (x) d.put(n, x[1], 'e');
    else if (t.v[n]) d.put(n, nv(t.v[n]));
  }
  d.tick = [['AM', 1], ['MB', 1], ...(t.w === 'mid' ? ([['AN', 2], ['NC', 2]] as [string, number][]) : [])];
  if (t.w === 'para') d.par = [['MN', 1], ['BC', 1]];
  return d;
}
const midk: Part = {
  kind: {
    k: 'mid',
    name: '三角形の中点',
    group: G_MID,
    sub: '2辺の中点を結ぶ',
    form: '△ABC で、M は辺 AB の中点\n辺 AC 上の点 N は {a}\n（単位は cm）\nBC = {0}　MN = {1}\nAC = {2}　AN = {3}',
    f: MF.map(fX),
    o: [opt('N の決まり方', [['mid', 'AC の中点'], ['para', 'MN // BC となる点']])],
    ex: [vals('mid', [14, 'x', '', ''], ['mid']), vals('mid', ['x', 6, '', ''], ['mid']), vals('mid', [16, 'x', 12, 'y'], ['para']), vals('mid', ['x', 4.5, 11, 'y'].map(String), ['mid'])],
    note: 'BC と MN の組か、AC と AN の組を入れる。使わない組は空のまま',
    preview: (v) => midDesk(readMid(v)).look(),
  },
  read(v): Job {
    const t = readMid(v);
    const known = MF.filter((n) => t.v[n] && !t.xs.some((x) => x[0] === n));
    const g = known.map((n) => `$${n}=${nv(t.v[n])}'cm'$`).join('、');
    return {
      text: `中点連結定理 ${t.w === 'mid' ? 'M、N は中点' : 'M は中点、MN//BC'} ${known.map((n) => `${n}=${nt(t.v[n])}`).join(' ')} → ${t.xs.map((x) => x[0]).join('、')}`,
      ask: { text: `$△ABC$ で、${t.w === 'mid' ? '点 $M$、$N$ は、それぞれ辺 $AB$、$AC$ の中点である。' : '点 $M$ は辺 $AB$ の中点で、辺 $AC$ 上の点 $N$ は $MN//BC$ となる点である。'}\n${g}、\n${t.xs.map(([n, x]) => `$${n}=${x}'cm'$`).join('、')} のとき、${t.xs.map((x) => `$${x[1]}$`).join('、')} の値を求めよう。` },
      start: '中点に目をつけて、長さを求める',
      solve() {
        const b = steps(),
          d = midDesk(t),
          seen = new Set<string>();
        b.start(say(`${g}\n求めるのは ${t.xs.map(([n, x]) => `$#e{${x}}=${n}$`).join('、')}`), { label: '図に書きこむ', goal: '分かっている長さを、図に書く', desc: t.w === 'mid' ? '同じ長さの印がついている所が、中点で分かれた所' : '$M$ は中点。$MN$ と $BC$ は平行', fig: d.look() });
        if (t.w === 'para') {
          d.tick = [...d.tick, ['AN', 2], ['NC', 2]];
          b.add([ctr('AN:NC=AM:MB=1:1'), ctr('AN=NC')], {
            label: 'N も中点だと言う',
            goal: '平行線を使って、N の場所を決める',
            desc: '平行線は、2つの辺を同じ比に切り分ける。$M$ が中点なら、$N$ も中点',
            quiz: choose('$MN//BC$ から、点 $N$ について言えることは？', '$N$ は $AC$ の中点', [['$N$ は $AC$ を $1:2$ に分ける点', '$AM:MB$ は、いくつといくつかな？'], ['$N$ の場所は、これだけでは決まらない', '平行線は、2つの辺をどう切り分けるんだったかな？']]),
            why: why('平行なら、$N$ も中点になるの？', '三角形と比の定理で $AN:NC=AM:MB$。$M$ が中点だから、この比は $1:1$。', [{ fig: d.pic.scene({ tick: d.tick, par: d.par, hi: [{ s: 'AM', pen: 'a' }, { s: 'MB', pen: 'a' }, { s: 'AN', pen: 'b' }, { s: 'NC', pen: 'b' }] }), note: '左が同じ長さに分かれているので、右も同じ長さに分かれる' }]),
            fig: d.look({ hi: [{ s: 'AN', pen: 'b' }, { s: 'NC', pen: 'b' }] }),
          });
        }
        const F: Fill[] = [
          { id: 'bg', t: 'ABC', pen: 'b', f: 0.09 },
          { id: 'sm', t: 'AMN', pen: 'a', f: 0.16 },
        ];
        if (t.xs.some((x) => x[0] === 'MN' || x[0] === 'BC')) theorem(b, d, { tri: 'ABC', m: 'M', n: 'N', seen });
        for (const [n, x] of t.xs) {
          const o = { MN: 'BC', BC: 'MN', AN: 'AC', AC: 'AN' }[n]!;
          const side = n === 'AN' || n === 'AC';
          halfStep(b, d, {
            t: n,
            of: o,
            v: t.v[o],
            dir: n === 'MN' || n === 'AN' ? 'half' : 'twice',
            letter: x,
            fill: F,
            goal: side ? '中点で分かれた長さを求める' : `${o} の長さから、${n} を求める`,
            why: side
              ? why('こちらは、定理を使わないの？', '$AC$ と $AN$ は、同じ線の上の長さ。**中点**の意味から、すぐに分かる。', [{ fig: d.pic.scene({ tick: [['AN', 2], ['NC', 2]], hi: [{ s: 'AC', pen: 'd' }] }), note: '$N$ が $AC$ を、同じ長さ2つに分けている' }])
              : why('半分にするの？ 2倍にするの？', '**中点を結んだほうが短い**。短いほうを求めるなら半分、長いほうを求めるなら2倍。', [{ fig: d.pic.scene({ fill: F, hi: [{ s: 'MN', pen: 'a' }, { s: 'BC', pen: 'b' }], labs: [{ s: 'MN', r: '1', rpen: 'a' }, { s: 'BC', r: '2', rpen: 'b' }] }), note: '$MN$ を1とみると、$BC$ は2' }], '計算したら、図で大小をたしかめよう。'),
          });
        }
        const [n0] = t.xs[0];
        const small = n0 === 'MN' || n0 === 'AN',
          o0 = { MN: 'BC', BC: 'MN', AN: 'AC', AC: 'AN' }[n0]!;
        return b.done({
          answer: t.xs.map(([n, x]) => `$${x}=${nv(t.v[n])}$`).join('、'),
          check: `${small ? `$${n0}$ を2つつなぐと $${nv(t.v[n0])}+${nv(t.v[n0])}=${nv(t.v[o0])}$` : `$${o0}$ を2つつなぐと $${nv(t.v[o0])}+${nv(t.v[o0])}=${nv(t.v[n0])}$`}。長いほうの $${small ? o0 : n0}$ の長さになる！`,
          doneGoal: '中点から、長さが求められた！',
        });
      },
    };
  },
};

/* ---- 3辺の中点 ---- */

const readP = (v: Vals): [Rat, Rat, Rat] => {
  const r = ['AB', 'BC', 'CA'].map((n, i) => rLen(v, i, n)) as [Rat, Rat, Rat];
  if (!triOk(qnum(r[0]), qnum(r[1]), qnum(r[2]))) throw new UserError('この3辺では三角形ができません。1つの辺が、ほかの2つの和より短くなるようにしてください');
  return r;
};
function midpDesk([ab, bc, ca]: [Rat, Rat, Rat]): Desk {
  const P = place(triOf(qnum(ab), qnum(ca), qnum(bc)), { x0: 50, y0: 28, x1: 293, y1: 192 });
  const d = new Desk(new Pic({ P: { ...P, D: mid(P.B, P.C), E: mid(P.C, P.A), F: mid(P.A, P.B) }, h: 220, edges: ['AB', 'BC', 'CA', 'DE', 'EF', 'FD'], alt: '三角形 ABC の3辺の中点 D、E、F を結んだ図' }));
  d.put('AB', nv(ab));
  d.put('BC', nv(bc));
  d.put('CA', nv(ca));
  d.tick = [['AF', 1], ['FB', 1], ['BD', 2], ['DC', 2], ['CE', 3], ['EA', 3]];
  return d;
}
const midp: Part = {
  kind: {
    k: 'midp',
    name: '3辺の中点',
    group: G_MID,
    sub: '△DEF のまわりの長さ',
    form: '△ABC の辺 BC、CA、AB の\n中点を D、E、F とする\nAB = {0}　BC = {1}　CA = {2}\n（単位は cm）\n△DEF のまわりの長さは？',
    f: ['AB', 'BC', 'CA'].map(fL),
    ex: [vals('midp', [8, 12, 10]), vals('midp', [7, 10, 9]), vals('midp', [6, 10, 12])],
    preview: (v) => midpDesk(readP(v)).look(),
  },
  read(v): Job {
    const s = readP(v);
    const g = ['AB', 'BC', 'CA'].map((n, i) => `$${n}=${nv(s[i])}'cm'$`).join('、');
    return {
      text: `3辺の中点 AB=${nt(s[0])} BC=${nt(s[1])} CA=${nt(s[2])} → △DEF のまわり`,
      ask: { text: `$△ABC$ の辺 $BC$、$CA$、$AB$ の中点を、それぞれ $D$、$E$、$F$ とする。\n${g} のとき、$△DEF$ のまわりの長さを求めよう。` },
      start: '中点を結んだ辺を、1本ずつ求める',
      solve() {
        const b = steps(),
          d = midpDesk(s),
          seen = new Set<string>();
        b.start(say(g), { label: '図に書きこむ', goal: '分かっている長さを、図に書く', desc: '同じ印の所が、同じ長さ。まん中の $△DEF$ の3辺を求める', fig: d.look({ fill: [{ id: 'm', t: 'DEF', pen: 'c', f: 0.16 }] }) });
        const T = [
          ['EF', 'ABC', 'F', 'E', 'BC', 1],
          ['DE', 'CAB', 'E', 'D', 'AB', 0],
          ['FD', 'BCA', 'D', 'F', 'CA', 2],
        ] as const;
        theorem(b, d, {
          tri: 'ABC',
          m: 'F',
          n: 'E',
          seen,
          quiz: choose('$EF$ の長さは、どの辺から分かる？', '$BC$', [['$AB$', '$F$ と $E$ は、どの三角形の、どの2辺の中点かな？ 残りの辺を見よう'], ['$CA$', '$EF$ と平行に見える辺は、どれかな？']]),
        });
        const half3: Rat[] = [];
        T.forEach(([t, tri, m, n, o, i], j) => {
          const fill: Fill[] = [
            { id: 'bg', t: tri, pen: 'b', f: 0.09 },
            { id: 'sm', t: `${tri[0]}${m}${n}`, pen: 'a', f: 0.24 },
          ];
          half3.push(
            halfStep(b, d, {
              t,
              of: o,
              v: s[i],
              dir: 'half',
              fill,
              desc: `頂点 $${tri[0]}$ から見ると、$${t}$ は $${o}$ の半分`,
              why:
                j === 0
                  ? why('どの辺の半分か、どう見つけるの？', '中点が2つある辺を見つけて、**残りの1辺**を見る。$EF$ なら、$E$ は $CA$、$F$ は $AB$ の上なので、残りは $BC$。', [{ fig: d.pic.scene({ fill, hi: [{ s: t, pen: 'a' }, { s: o, pen: 'b' }] }), note: '向かい合っていて、平行に見える2本が組になる' }])
                  : why(`$${t}$ も、同じ定理でいいの？`, `見る頂点を $${tri[0]}$ に変えれば、同じ形。$${t}$ は、残りの辺 $${o}$ と組になる。`, [{ fig: d.pic.scene({ fill, hi: [{ s: t, pen: 'a' }, { s: o, pen: 'b' }] }), note: `頂点 $${tri[0]}$ のピラミッド形` }]),
            }),
          );
        });
        const sum = half3.reduce(qadd),
          all = s.reduce(qadd);
        b.add(ctr(`${half3.map(nv).join('+')}=${nv(sum)}`), {
          label: '3辺をたす',
          goal: '△DEF の3辺をたして、まわりの長さにする',
          desc: '$EF+DE+FD$ を計算する',
          quiz: chooseVal('$△DEF$ のまわりの長さは？', `$${nv(sum)}'cm'$`, lenNg(sum, [[all, 'それは $△ABC$ のまわりの長さだよ'], [twice(all), '中点を結んだ三角形は、もとより小さいよ'], [qadd(half3[0], half3[1]), 'あと1辺、たしわすれていないかな？']])),
          why: why('まわりの長さも半分になるの？', '3辺がどれも半分なら、**合計も半分**になる。', [{ lines: [ctr(`${s.map(nv).join('+')}=${nv(all)}`), ctr(`${nv(all)}×[1/2]=${nv(sum)}`)], note: '先に合計を出してから、半分にしてもよい' }]),
          fig: d.look({ fill: [{ id: 'm', t: 'DEF', pen: 'c', f: 0.24 }], hi: ['DE', 'EF', 'FD'].map((x) => ({ s: x, pen: 'e' as const, hot: true })) }),
        });
        return b.done({ answer: `$${nv(sum)}'cm'$`, check: `$△ABC$ のまわりの長さは $${nv(all)}'cm'$。その半分は $${nv(sum)}'cm'$ で、合っている！`, doneGoal: '小さい三角形のまわりの長さが出た！' });
      },
    };
  },
};

/* ---- 台形 ---- */

interface MidT {
  w: 'mn' | 'pq';
  AD: Rat;
  BC: Rat;
  R: Rat;
  x: 0 | 1 | 2;
}
function readMidT(v: Vals): MidT {
  const w = rOpt(v, 0, ['mn', 'pq'] as const),
    nm = w === 'mn' ? 'MN' : 'PQ';
  const names = ['AD', 'BC', nm];
  const L = names.map((n, i) => rLenX(v, i, n));
  const x = oneX(L, names, '残りの2つ') as 0 | 1 | 2;
  let [AD, BC, R] = L as Rat[];
  if (w === 'mn') {
    if (x === 2) R = half(qadd(AD, BC));
    else {
      const o = x === 0 ? BC : AD;
      const z = qsub(twice(R), o);
      if (z.n <= 0) throw new UserError(`MN は、${x === 0 ? 'BC' : 'AD'} の半分より長くなります。長さを見なおしてください`);
      if (x === 0) AD = z;
      else BC = z;
    }
    if (qeq(AD, BC)) throw new UserError('AD と BC が同じ長さだと、平行四辺形になります。ちがう長さにしてください');
  } else {
    if (x === 0) {
      AD = qsub(BC, twice(R));
      if (AD.n <= 0) throw new UserError('PQ は、BC の半分より短くなります。長さを見なおしてください');
    } else if (x === 1) BC = qadd(AD, twice(R));
    else {
      if (!less(AD, BC)) throw new UserError('この図では、BC が AD より長い台形にしてください。AD のほうが長いときは、上下を入れかえて考えます');
      R = half(qsub(BC, AD));
    }
  }
  const t: MidT = { w, AD, BC, R, x };
  roomy(midtDesk(t).pic, 20);
  return t;
}
function midtDesk(t: MidT): Desk {
  const p0 = trapPic(qnum(t.AD), qnum(t.BC), 0.5, 'dia');
  const { A, B, C, D } = p0.P;
  const P: Record<string, P2> = { A, B, C, D, M: mid(A, B), N: mid(D, C), ...(t.w === 'mn' ? { G: mid(A, C) } : { P: mid(B, D), Q: mid(A, C) }) };
  const pic = new Pic({ P, h: 228, edges: ['AB', 'BC', 'CD', 'AD', 'MN', ...(t.w === 'pq' ? ['AC', 'BD'] : [])], later: 'G', auxs: ['AC'], alt: t.w === 'mn' ? '台形 ABCD の辺 AB、DC の中点 M、N を結んだ図' : '台形 ABCD の対角線と、辺の中点 M、N を結ぶ線分が、点 P、Q で交わる図' });
  const d = new Desk(pic);
  const nm = t.w === 'mn' ? 'MN' : 'PQ';
  [['AD', t.AD], ['BC', t.BC], [nm, t.R]].forEach(([n, r], i) => d.put(n as string, i === t.x ? 'x' : nv(r as Rat), i === t.x ? 'e' : undefined));
  d.tick = [['AM', 1], ['MB', 1], ['DN', 2], ['NC', 2]];
  return d;
}
/** 2つの長さのたし算・ひき算（中点の図では、言葉がちがうので別に書く） */
function join(b: Builder, d: Desk, o: { t: string; f: string; vals: string; r: Rat; letter?: string; label: string; goal: string; desc: string; hi: [string, 'a' | 'b' | 'c' | 'd'][]; ng: [string, string][]; quiz?: Quiz[]; why?: Why }): void {
  b.group({ label: o.label, goal: o.goal, desc: o.desc, quiz: o.quiz ?? choose(`$${o.t}$ の長さは、どうやって出す？`, `$${o.f}$`, o.ng) });
  b.step(ctr(`${o.t}=${o.f}`), { label: '式を立てる', desc: o.desc, fig: d.look({ hi: o.hi.map(([s, pen]) => ({ s, pen })) }), ...(o.why ? { why: o.why } : {}) });
  d.put(o.t, nv(o.r), o.letter ? 'e' : 'd');
  b.step(ctr(`${o.letter ? `#e{${o.letter}}` : o.t}=${o.vals}=${nv(o.r)}`), { label: '計算する', desc: `$${o.t}=${nv(o.r)}'cm'$。図に書きこむ`, fig: d.look({ hi: [{ s: o.t, pen: o.letter ? 'e' : 'd', hot: true }] }) });
}
function solveMidT(t: MidT, g: string): KitSolution {
  const b = steps(),
    d = midtDesk(t),
    mn = t.w === 'mn';
  const x = ['AD', 'BC', mn ? 'MN' : 'PQ'][t.x];
  b.start(say(`${g}\n求めるのは $#e{x}=${x}$`), { label: '図に書きこむ', goal: '分かっている長さを、図に書く', desc: '$M$、$N$ は中点。三角形をつくれば、中点連結定理が使える', fig: d.look() });
  const FL: Fill[] = [
    { id: 'bg', t: 'ABC', pen: 'b', f: 0.12 },
    { id: 'sm', t: mn ? 'AMG' : 'AMQ', pen: 'a', f: 0.26 },
  ];
  const ha = half(t.AD),
    hb = half(t.BC);
  if (mn) {
    const FR: Fill[] = [
      { id: 'b2', t: 'CDA', pen: 'b', f: 0.12 },
      { id: 's2', t: 'CNG', pen: 'a', f: 0.26 },
    ];
    d.aux = ['AC'];
    d.pts = 'G';
    b.add(ctr('MN=#a{MG}+#c{GN}'), {
      label: '対角線をひく',
      goal: '台形を、2つの三角形に分ける',
      desc: '対角線 $AC$ と $MN$ の交点を $G$ とする。$AD//MN//BC$ なので、$G$ も $AC$ の中点',
      quiz: choose('三角形をつくるには、どこに線をひく？', '対角線 $AC$', [['$M$ から $BC$ への垂線', '分かっているのは中点。中点を2つもつ三角形をつくろう'], ['$A$ と $N$ を結ぶ線', '$△ABC$ のように、$M$ が辺の中点になる三角形をつくろう']]),
      why: why('$G$ も中点になるのは、なぜ？', '$MG//BC$ で、$M$ は $AB$ の中点。平行線は同じ比に切り分けるので、$AG:GC=1:1$。', [{ play: [d.pic.scene({ aux: ['AC'], pts: 'G', fill: FL, tick: [['AM', 1], ['MB', 1]] }), d.pic.scene({ aux: ['AC'], pts: 'G', fill: FL, tick: [['AM', 1], ['MB', 1], ['AG', 3], ['GC', 3]] })], note: '三角形 ABC で、中点 M から平行にひいた線は、AC のまん中を通る' }]),
      fig: d.look({ hi: [{ s: 'MG', pen: 'a' }, { s: 'GN', pen: 'c' }] }),
    });
    const L = (dir: 'half' | 'twice', v: Rat, letter?: string): Rat => halfStep(b, d, dir === 'half' ? { t: 'MG', of: 'BC', v, dir, fill: FL, why: whyMid('ABC', 'M', 'G'), desc: '$△ABC$ で中点連結定理を使うと、$MG$ は $BC$ の半分' } : { t: 'BC', of: 'MG', v, dir, letter, fill: FL, desc: '$△ABC$ で、$BC$ は $MG$ の2倍', why: whyMid('ABC', 'M', 'G') });
    const R = (dir: 'half' | 'twice', v: Rat, letter?: string): Rat => halfStep(b, d, dir === 'half' ? { t: 'GN', of: 'AD', v, dir, fill: FR, desc: '$△CDA$ で中点連結定理を使うと、$GN$ は $AD$ の半分', why: why('右の三角形の頂点は、どこ？', '$N$ は $CD$、$G$ は $CA$ の中点。だから、**頂点は $C$**、向かい合う辺は $AD$。', [{ fig: d.pic.scene({ aux: ['AC'], pts: 'G', fill: FR, hi: [{ s: 'GN', pen: 'a' }, { s: 'AD', pen: 'b' }] }), note: '上下が逆のピラミッド形' }]) } : { t: 'AD', of: 'GN', v, dir, letter, fill: FR, desc: '$△CDA$ で、$AD$ は $GN$ の2倍', why: why('右の三角形の頂点は、どこ？', '$N$ は $CD$、$G$ は $CA$ の中点。だから、**頂点は $C$**、向かい合う辺は $AD$。', [{ fig: d.pic.scene({ aux: ['AC'], pts: 'G', fill: FR, hi: [{ s: 'GN', pen: 'a' }, { s: 'AD', pen: 'b' }] }), note: '上下が逆のピラミッド形' }]) });
    const ngS: [string, string][] = [['MN+GN', '$MN$ は全体。図で、つながりを見よう'], ['MN×GN', '長さどうしをかけると、面積になってしまうよ']].map(([a, w]) => [`$${a}$`, w]);
    if (t.x === 2) {
      L('half', t.BC);
      R('half', t.AD);
      join(b, d, { t: 'MN', f: 'MG+GN', vals: `${nv(hb)}+${nv(ha)}`, r: t.R, letter: 'x', label: 'MN の長さを出す', goal: '2つの部分をつないで、MN を求める', desc: '$MN$ は、$MG$ と $GN$ をつないだ長さ', hi: [['MG', 'a'], ['GN', 'c']], ng: [], quiz: valueQ('MN', t.R, hb, ha, 'MG', 'GN'), why: why('公式にすると、どうなるの？', '$BC$ の半分と $AD$ の半分をたすので、**上底と下底の和の半分**になる。', [{ lines: [ctr('MN=[1/2]BC+[1/2]AD'), ctr('MN=[1/2](AD+BC)')], note: '台形の中点を結ぶ線分は、上底と下底の平均' }]) });
    } else if (t.x === 1) {
      R('half', t.AD);
      join(b, d, { t: 'MG', f: 'MN-GN', vals: `${nv(t.R)}-${nv(ha)}`, r: hb, label: 'MG の長さを出す', goal: '左の三角形の、中点を結ぶ線分を求める', desc: '$MG$ は、$MN$ から $GN$ をのぞいた長さ', hi: [['MN', 'd'], ['GN', 'c']], ng: ngS });
      L('twice', hb, 'x');
    } else {
      L('half', t.BC);
      join(b, d, { t: 'GN', f: 'MN-MG', vals: `${nv(t.R)}-${nv(hb)}`, r: ha, label: 'GN の長さを出す', goal: '右の三角形の、中点を結ぶ線分を求める', desc: '$GN$ は、$MN$ から $MG$ をのぞいた長さ', hi: [['MN', 'd'], ['MG', 'a']], ng: [['$MN+MG$', '$MN$ は全体。図で、つながりを見よう'], ['$MN×MG$', '長さどうしをかけると、面積になってしまうよ']] });
      R('twice', ha, 'x');
    }
    return b.done({ answer: `$x=${nv([t.AD, t.BC, t.R][t.x])}$`, check: `$AD$ と $BC$ の平均は $[(${nv(t.AD)}+${nv(t.BC)})/2]=${nv(t.R)}$。$MN$ の長さと同じになっている！`, doneGoal: '台形の中点を結ぶ線分が分かった！' });
  }
  const FB: Fill[] = [
    { id: 'b2', t: 'BAD', pen: 'b', f: 0.12 },
    { id: 's2', t: 'BMP', pen: 'a', f: 0.26 },
  ];
  b.add(ctr('PQ=#a{MQ}-#c{MP}'), {
    label: '2つの三角形で見る',
    goal: 'PQ を、長さの分かる線分で表す',
    desc: '$PQ$ だけでは三角形の辺にならない。$MQ$ から $MP$ をひいたものと考える',
    quiz: choose('$PQ$ を、どう表せばよい？', '$MQ-MP$', [['$MQ+MP$', '$MQ$ と $MP$ は重なっているよ。図で見よう'], ['$MP+QN$', '$P$ と $Q$ の間は、どこからどこまで？']]),
    why: why('$MQ$ や $MP$ なら、分かるの？', '$MQ$ は $△ABC$、$MP$ は $△ABD$ の**中点を結ぶ線分**になっている。', [{ play: [d.pic.scene({ fill: FL }), d.pic.scene({ fill: FB })], note: '$MQ$ は $BC$ の半分、$MP$ は $AD$ の半分' }]),
    fig: d.look({ hi: [{ s: 'MQ', pen: 'a' }, { s: 'MP', pen: 'c' }] }),
  });
  const mq = (dir: 'half' | 'twice', v: Rat, letter?: string): Rat => halfStep(b, d, dir === 'half' ? { t: 'MQ', of: 'BC', v, dir, fill: FL, desc: '$△ABC$ で、$MQ$ は $BC$ の半分', why: whyMid('ABC', 'M', 'Q') } : { t: 'BC', of: 'MQ', v, dir, letter, fill: FL, desc: '$△ABC$ で、$BC$ は $MQ$ の2倍', why: whyMid('ABC', 'M', 'Q') });
  const whyB = why('$MP$ は、どの三角形で見るの？', '$M$ は $AB$、$P$ は $BD$ の上の点。だから、**頂点が $B$ の $△BAD$** で見る。', [{ fig: d.pic.scene({ fill: FB, hi: [{ s: 'MP', pen: 'a' }, { s: 'AD', pen: 'b' }] }), note: '$MP//AD$ で、$M$ が中点だから、$P$ も $BD$ の中点' }]);
  const mp = (dir: 'half' | 'twice', v: Rat, letter?: string): Rat => halfStep(b, d, dir === 'half' ? { t: 'MP', of: 'AD', v, dir, fill: FB, desc: '$△BAD$ で、$MP$ は $AD$ の半分', why: whyB } : { t: 'AD', of: 'MP', v, dir, letter, fill: FB, desc: '$△BAD$ で、$AD$ は $MP$ の2倍', why: whyB });
  if (t.x === 2) {
    mq('half', t.BC);
    mp('half', t.AD);
    join(b, d, { t: 'PQ', f: 'MQ-MP', vals: `${nv(hb)}-${nv(ha)}`, r: t.R, letter: 'x', label: 'PQ の長さを出す', goal: '重なった部分をのぞいて、PQ を求める', desc: '$PQ$ は、$MQ$ から $MP$ をのぞいた長さ', hi: [['MQ', 'a'], ['MP', 'c']], ng: [], quiz: valueQ('PQ', t.R, hb, ha, 'MQ', 'MP') });
  } else if (t.x === 1) {
    mp('half', t.AD);
    join(b, d, { t: 'MQ', f: 'MP+PQ', vals: `${nv(ha)}+${nv(t.R)}`, r: hb, label: 'MQ の長さを出す', goal: '△ABC の、中点を結ぶ線分を求める', desc: '$MQ$ は、$MP$ と $PQ$ をつないだ長さ', hi: [['MP', 'c'], ['PQ', 'b']], ng: [['$MP-PQ$', '図で見ると、$MQ$ は $MP$ より長いよ'], ['$MP×PQ$', '長さどうしをかけると、面積になってしまうよ']] });
    mq('twice', hb, 'x');
  } else {
    mq('half', t.BC);
    join(b, d, { t: 'MP', f: 'MQ-PQ', vals: `${nv(hb)}-${nv(t.R)}`, r: ha, label: 'MP の長さを出す', goal: '△BAD の、中点を結ぶ線分を求める', desc: '$MP$ は、$MQ$ から $PQ$ をのぞいた長さ', hi: [['MQ', 'a'], ['PQ', 'b']], ng: [['$MQ+PQ$', '図で見ると、$MP$ は $MQ$ より短いよ'], ['$MQ×PQ$', '長さどうしをかけると、面積になってしまうよ']] });
    mp('twice', ha, 'x');
  }
  return b.done({ answer: `$x=${nv([t.AD, t.BC, t.R][t.x])}$`, check: `$BC$ と $AD$ の差の半分は $[(${nv(t.BC)}-${nv(t.AD)})/2]=${nv(t.R)}$。$PQ$ の長さと同じになっている！`, doneGoal: '対角線の間の長さが分かった！' });
}
const midt: Part = {
  kind: {
    k: 'midt',
    name: '台形の中点',
    group: G_MID,
    sub: '中点を結ぶ線分・対角線の間',
    form: 'AD // BC の台形 ABCD\nM、N は辺 AB、DC の中点\nP、Q は MN と対角線の交点\n（単位は cm）\nAD = {0}　BC = {1}\n{a} = {2}',
    f: [fX('AD'), fX('BC'), fX('MN か PQ')],
    o: [opt('3つめの線分', [['mn', 'MN'], ['pq', 'PQ']])],
    ex: [vals('midt', [6, 10, 'x'], ['mn']), vals('midt', [4, 10, 'x'], ['pq']), vals('midt', [5, 'x', 8], ['mn']), vals('midt', ['x', 14, 4], ['pq'])],
    note: '求める長さに x を1つ入れる',
    preview: (v) => midtDesk(readMidT(v)).look(),
  },
  read(v): Job {
    const t = readMidT(v);
    const names = ['AD', 'BC', t.w === 'mn' ? 'MN' : 'PQ'],
      r = [t.AD, t.BC, t.R];
    const g = names.flatMap((n, i) => (i === t.x ? [] : [`$${n}=${nv(r[i])}'cm'$`])).join('、');
    return {
      text: `台形の中点 ${names.flatMap((n, i) => (i === t.x ? [] : [`${n}=${nt(r[i])}`])).join(' ')} → ${names[t.x]}`,
      ask: { text: `$AD//BC$ の台形 $ABCD$ で、辺 $AB$、$DC$ の中点をそれぞれ $M$、$N$ とすると、$AD//MN//BC$ となる。${t.w === 'pq' ? '$MN$ と対角線 $BD$、$AC$ の交点を、それぞれ $P$、$Q$ とする。' : ''}\n${g}、$${names[t.x]}=x'cm'$ のとき、$x$ の値を求めよう。` },
      start: '三角形をつくって、中点連結定理を使う',
      solve: () => solveMidT(t, g),
    };
  },
};

/* ---- 四角形の4辺の中点 ---- */

interface MidQ {
  AC: Rat;
  BD: Rat;
  perp: boolean;
}
const readMidQ = (v: Vals): MidQ => ({ AC: rLen(v, 0, 'AC'), BD: rLen(v, 1, 'BD'), perp: rOpt(v, 0, ['no', 'yes'] as const) === 'yes' });
/** 対角線の長さと、交わる角から、四角形をかく。E、F、G、H は AB、BC、CD、DA の中点 */
export function quadPic(ac: number, bd: number, perp: boolean): Pic {
  const m = Math.max(ac, bd),
    s = 200 / m,
    a = Math.max(ac * s, 90),
    c = Math.max(bd * s, 90);
  const th = perp ? 90 : 66;
  const A = polar([0, 0], a * 0.42, 118),
    C = polar([0, 0], a * 0.58, 298);
  const B = polar([0, 0], c * 0.52, 118 + th),
    D = polar([0, 0], c * 0.48, 298 + th);
  const v = [A, B, C, D],
    x0 = Math.min(...v.map((p) => p[0])),
    x1 = Math.max(...v.map((p) => p[0])),
    y0 = Math.min(...v.map((p) => p[1])),
    y1 = Math.max(...v.map((p) => p[1])),
    k = Math.min(230 / (x1 - x0), 172 / (y1 - y0));
  const f = (p: P2): P2 => [171 + (p[0] - (x0 + x1) / 2) * k, 113 + (p[1] - (y0 + y1) / 2) * k];
  const [a1, b1, c1, d1] = v.map(f);
  return new Pic({ P: { A: a1, B: b1, C: c1, D: d1, E: mid(a1, b1), F: mid(b1, c1), G: mid(c1, d1), H: mid(d1, a1) }, h: 226, edges: ['AB', 'BC', 'CD', 'DA', 'EF', 'FG', 'GH', 'HE'], auxs: ['AC', 'BD'], alt: '四角形 ABCD の4つの辺の中点 E、F、G、H を順に結んだ図' });
}
export const quadName = (eq: boolean, perp: boolean): string => (eq && perp ? '正方形' : eq ? 'ひし形' : perp ? '長方形' : '平行四辺形');
const midqDesk = (t: MidQ): Desk => {
  const d = new Desk(quadPic(qnum(t.AC), qnum(t.BD), t.perp));
  d.tick = [['AE', 1], ['EB', 1], ['BF', 2], ['FC', 2], ['CG', 3], ['GD', 3], ['DH', 4], ['HA', 4]];
  return d;
};
const midq: Part = {
  kind: {
    k: 'midq',
    name: '4辺の中点',
    group: G_MID,
    sub: '四角形の中点を順に結ぶ',
    form: '四角形 ABCD の辺 AB、BC、\nCD、DA の中点を E、F、G、H\nとする（単位は cm）\n対角線 AC = {0}　BD = {1}\n2つの対角線は {a}\n四角形 EFGH は？',
    f: [fL('AC'), fL('BD')],
    o: [opt('対角線の交わり方', [['no', '垂直でない'], ['yes', '垂直']])],
    ex: [vals('midq', [10, 8], ['no']), vals('midq', [12, 12], ['no']), vals('midq', [8, 14], ['yes'])],
    note: '四角形 EFGH の形と、まわりの長さを求める',
    preview: (v) => {
      const d = midqDesk(readMidQ(v));
      return d.look({ aux: ['AC', 'BD'] });
    },
  },
  read(v): Job {
    const t = readMidQ(v),
      eqv = qeq(t.AC, t.BD),
      name = quadName(eqv, t.perp);
    return {
      text: `4辺の中点 AC=${nt(t.AC)} BD=${nt(t.BD)} ${t.perp ? 'AC⊥BD' : '垂直でない'}`,
      ask: { text: `四角形 $ABCD$ の辺 $AB$、$BC$、$CD$、$DA$ の中点を、それぞれ $E$、$F$、$G$、$H$ とする。\n$AC=${nv(t.AC)}'cm'$、$BD=${nv(t.BD)}'cm'$ で、${t.perp ? '$AC⊥BD$ である。' : '$AC$ と $BD$ は垂直ではない。'}\n(1) 四角形 $EFGH$ は、どんな四角形か。\n(2) 四角形 $EFGH$ のまわりの長さを求めよう。` },
      start: '対角線をひいて、中点連結定理を使う',
      solve() {
        const b = steps(),
          d = midqDesk(t);
        b.start(say(`$AC=${nv(t.AC)}'cm'$、$BD=${nv(t.BD)}'cm'$${t.perp ? '、$AC⊥BD$' : ''}`), { label: '図をかく', goal: '分かっていることを、図で見る', desc: '同じ印の所が、同じ長さ。中点が4つある', fig: d.look() });
        d.aux = ['AC'];
        d.put('AC', nv(t.AC));
        b.add(say('対角線 $AC$ をひく'), {
          label: '対角線をひく',
          goal: '中点を2つもつ三角形をつくる',
          desc: '対角線 $AC$ をひくと、$△BAC$ と $△DAC$ に分かれる',
          quiz: choose('中点連結定理を使うには、何をひく？', '対角線 $AC$', [['$E$ と $G$ を結ぶ線', 'まず三角形がほしい。中点が2辺にのっている三角形をつくろう'], ['$AB$ の垂直二等分線', 'まわりの4つの辺をふくむ三角形をつくろう']]),
          why: why('なぜ、対角線をひくの？', '中点連結定理は**三角形**のきまり。四角形を対角線で切ると、中点が2つずつある三角形になる。', [{ play: [d.pic.scene({ tick: d.tick }), d.pic.scene({ tick: d.tick, aux: ['AC'], fill: [{ id: 'q1', t: 'BAC', pen: 'a', f: 0.2 }, { id: 'q2', t: 'DAC', pen: 'b', f: 0.2 }] })], note: '青の三角形に $E$ と $F$、だいだいの三角形に $H$ と $G$ がある' }]),
          fig: d.look(),
        });
        const F1: Fill[] = [
          { id: 'q1', t: 'BAC', pen: 'a', f: 0.16 },
          { id: 'q2', t: 'DAC', pen: 'b', f: 0.16 },
        ];
        const ha = half(t.AC),
          hb = half(t.BD);
        b.group({
          label: 'EF と HG を調べる',
          goal: 'AC に向かい合う2辺の、向きと長さを言う',
          desc: '$EF$ も $HG$ も、同じ $AC$ に平行で、長さは $AC$ の半分',
          quiz: choose('$△BAC$ で、$EF$ について言えることは？', '$AC$ に平行で、長さは $AC$ の半分', [['$BD$ に平行で、長さは $BD$ の半分', '$E$ と $F$ は、どの三角形の中点かな？'], ['$AC$ に平行で、長さは $AC$ の2倍', '図で、$EF$ と $AC$ の長さをくらべよう']]),
        });
        b.step([ctr('#a{EF}//AC'), ctr(`#a{EF}=[1/2]AC=${nv(ha)}`)], { label: '△BAC で使う', desc: '$E$、$F$ は、$BA$、$BC$ の中点', fig: d.look({ fill: [F1[0]], hi: [{ s: 'EF', pen: 'a', hot: true }] }), why: whyMid('BAC', 'E', 'F') });
        b.step([ctr('#b{HG}//AC'), ctr(`#b{HG}=[1/2]AC=${nv(ha)}`)], { label: '△DAC で使う', desc: '$H$、$G$ は、$DA$、$DC$ の中点', fig: d.look({ fill: F1, hi: [{ s: 'EF', pen: 'a' }, { s: 'HG', pen: 'b', hot: true }] }) });
        d.put('EF', nv(ha), 'a');
        d.put('HG', nv(ha), 'b');
        b.add([ctr('EF//HG'), ctr('EF=HG')], {
          label: '平行四辺形だと言う',
          goal: '1組の向かい合う辺から、四角形の形を決める',
          desc: '1組の向かい合う辺が平行で、長さが等しいので、$EFGH$ は平行四辺形',
          quiz: choose('$EF$ と $HG$ の両方から、何が言える？', '平行で、長さも等しい', [['平行だが、長さはちがう', 'どちらも、同じ $AC$ の半分だよ'], ['長さは等しいが、平行ではない', 'どちらも、$AC$ と同じ向きだよ']]),
          why: why('平行と長さの、両方がいるの？', '平行だけなら台形、長さだけなら別の形になることがある。**平行で、長さも等しい**とき、平行四辺形になる。', [{ fig: d.pic.scene({ aux: ['AC'], hi: [{ s: 'EF', pen: 'a' }, { s: 'HG', pen: 'b' }], fill: [{ id: 'pg', t: 'EFGH', pen: 'c', f: 0.2 }] }), note: 'どんな四角形でも、中点を結ぶと平行四辺形になる' }], '答案では、平行と長さの片方を書きわすれないように。'),
          fig: d.look({ fill: [{ id: 'pg', t: 'EFGH', pen: 'c', f: 0.2 }], hi: [{ s: 'EF', pen: 'a' }, { s: 'HG', pen: 'b' }] }),
        });
        d.aux = ['AC', 'BD'];
        d.put('BD', nv(t.BD));
        d.put('FG', nv(hb), 'd');
        d.put('EH', nv(hb), 'd');
        b.add([ctr('#d{EH}//BD、#d{FG}//BD'), ctr(`#d{EH}=#d{FG}=[1/2]BD=${nv(hb)}`)], {
          label: 'EH と FG を調べる',
          goal: 'もう1本の対角線で、残りの2辺を調べる',
          desc: '$△ABD$ と $△CBD$ で見ると、$EH$ と $FG$ は $BD$ に平行で、長さは $BD$ の半分',
          quiz: choose('$EH$ の長さは、何から分かる？', '$BD$ の半分', [['$AC$ の半分', '$E$ と $H$ は、頂点 $A$ から出る2辺の中点。残りの辺は？'], ['$BC$ の半分', '$E$ と $H$ が中点になる三角形をさがそう'], !eqv && ['$BD$ と同じ', '中点を結んだ線分は、もとの辺より短いよ']].filter((z): z is [string, string] => !!z)),
          fig: d.look({ fill: [{ id: 'q1', t: 'ABD', pen: 'd', f: 0.12 }, { id: 'q2', t: 'CBD', pen: 'd', f: 0.2 }], hi: [{ s: 'EH', pen: 'd', hot: true }, { s: 'FG', pen: 'd', hot: true }] }),
        });
        const reason = eqv && t.perp ? 'となり合う辺が等しく、角も直角' : eqv ? 'となり合う辺も等しい' : t.perp ? 'となり合う辺が垂直' : 'となり合う辺は、等しくも垂直でもない';
        const shapes = ['ひし形', '長方形', '平行四辺形', '正方形'].filter((x) => x !== name && !(name === '正方形' && x !== '平行四辺形' && x !== 'ひし形' && x !== '長方形'));
        const say1: Record<string, string> = {
          ひし形: 'ひし形になるのは、となり合う辺が等しいとき。$AC$ と $BD$ の長さをくらべよう',
          長方形: '長方形になるのは、角が直角のとき。$AC$ と $BD$ の交わり方を見よう',
          平行四辺形: 'まちがいではないけれど、もっとくわしい名前で言えるよ',
          正方形: '正方形には、「4辺が等しい」と「角が直角」の両方がいるよ',
        };
        b.add([ctr(`EF${eqv ? '=' : '≠'}EH`), ctr(t.perp ? 'EF⊥EH' : 'EF"と"EH"は垂直でない"')], {
          label: '四角形の名前を決める',
          goal: 'となり合う辺の関係から、くわしい名前を決める',
          desc: `${reason}ので、四角形 $EFGH$ は**${name}**`,
          quiz: choose('四角形 $EFGH$ に、いちばんくわしい名前をつけると？', name, shapes.map((x): [string, string] => [x, name === '正方形' && x !== '平行四辺形' ? '対角線は、長さが等しいうえに、垂直でもあるよ' : say1[x]])),
          why: why('対角線で、形が決まるのは、なぜ？', '$EF$ は $AC$ と、$EH$ は $BD$ と**同じ向き**で、長さは半分。だから、2本の対角線の関係が、そのまま2辺の関係になる。', [{ lines: [ctr('AC=BD → EF=EH'), ctr('AC⊥BD → EF⊥EH')], note: '等しければひし形、垂直なら長方形、両方なら正方形' }]),
          fig: d.look({ fill: [{ id: 'pg', t: 'EFGH', pen: 'c', f: 0.24 }], hi: [{ s: 'EF', pen: 'a' }, { s: 'EH', pen: 'd' }], ...(t.perp ? { angs: [{ a: 'FEH', right: true, pen: 'e' }] } : {}) }),
        });
        const sum = qadd(t.AC, t.BD);
        b.add(ctr(`${nv(ha)}×2+${nv(hb)}×2=${nv(sum)}`), {
          label: 'まわりの長さを出す',
          goal: '4つの辺をたして、まわりの長さを求める',
          desc: `$EF$ と $HG$ が $${nv(ha)}'cm'$、$EH$ と $FG$ が $${nv(hb)}'cm'$`,
          quiz: chooseVal('まわりの長さは？', `$${nv(sum)}'cm'$`, lenNg(sum, [[qadd(ha, hb), '4つの辺を、ぜんぶたしたかな？'], [twice(sum), '辺の長さは、対角線の半分だよ'], [qadd(t.AC, hb), '向かい合う辺は、2本ずつあるよ']])),
          why: why('対角線の和と同じになるのは、偶然？', '半分の長さが2本ずつあるので、合わせるとちょうど**対角線の長さの和**になる。', [{ lines: [ctr('[1/2]AC×2+[1/2]BD×2=AC+BD')], note: 'どんな四角形でも、いつも同じことが言える' }]),
          fig: d.look({ fill: [{ id: 'pg', t: 'EFGH', pen: 'c', f: 0.2 }], hi: ['EF', 'FG', 'GH', 'HE'].map((x) => ({ s: x, pen: 'e' as const, hot: true })) }),
        });
        return b.done({ answer: `**${name}**、まわりの長さは $${nv(sum)}'cm'$`, check: `まわりの長さは、対角線の和 $AC+BD=${nv(t.AC)}+${nv(t.BD)}=${nv(sum)}$ と同じになっている！`, doneGoal: '中点を結んだ四角形が分かった！' });
      },
    };
  },
};

/* ---- 3等分点と中点 ---- */

type Th = 'EM' | 'CD' | 'DP' | 'CP';
const TH: Th[] = ['EM', 'CD', 'DP', 'CP'];
const UNIT: Record<Th, number> = { DP: 1, EM: 2, CP: 3, CD: 4 };
function readThird(v: Vals): { k: Th; a: Rat; w: Th; u: Rat } {
  const k = rOpt(v, 0, ['em', 'cd', 'dp', 'cp'] as const).toUpperCase() as Th,
    w = rOpt(v, 1, ['cp', 'dp', 'cd', 'em'] as const).toUpperCase() as Th;
  if (k === w) throw new UserError('求める線分が、もう分かっている線分と同じです。べつの線分をえらんでください');
  const a = rLen(v, 0, k);
  return { k, a, w, u: qdiv(a, Q(UNIT[k])) };
}
function thirdDesk(t: { k: Th; a: Rat; w: Th }): Desk {
  const A: P2 = [128, 206],
    B: P2 = [50, 30],
    C: P2 = [292, 30];
  const D = lerpP(A, B, 1 / 3),
    E = lerpP(A, B, 2 / 3),
    M = mid(B, C);
  const Pt = mid(A, M);
  const d = new Desk(new Pic({ P: { A, B, C, D, E, M, P: Pt }, h: 230, edges: ['AB', 'BC', 'CA', 'AM', 'CD', 'EM'], alt: '三角形 ABC の辺 AB を3等分する点 D、E と、辺 BC の中点 M。AM と CD が点 P で交わる図' }));
  d.put(t.k, nv(t.a));
  d.put(t.w, 'x', 'e');
  d.tick = [['AD', 1], ['DE', 1], ['EB', 1], ['BM', 2], ['MC', 2]];
  return d;
}
/** △BCD だけで求められる問題か（EM と CD） */
const once1 = (t: { k: Th; w: Th }): boolean => [t.k, t.w].sort().join() === 'CD,EM';
const thirdk: Part = {
  kind: {
    k: 'third',
    name: '3等分点と中点',
    group: G_MID,
    sub: '定理を2回使う図',
    form: '△ABC の辺 AB を3等分する点を\nA に近い順に D、E とする\nM は辺 BC の中点、\nP は AM と CD の交点\n{a} = {0} cm のとき\n{b} は？',
    f: [fL('長さ')],
    o: [opt('分かっている線分', TH.map((x) => [x.toLowerCase(), x])), opt('求める線分', (['CP', 'DP', 'CD', 'EM'] as const).map((x) => [x.toLowerCase(), x]))],
    ex: [vals('third', [6], ['em', 'cp']), vals('third', [12], ['cd', 'dp']), vals('third', [2], ['dp', 'cp']), vals('third', [9], ['cp', 'em'])],
    preview: (v) => thirdDesk(readThird(v)).look(),
  },
  read(v): Job {
    const t = readThird(v);
    const val = (n: Th): Rat => qmul(t.u, Q(UNIT[n]));
    return {
      text: `3等分点と中点 ${t.k}=${nt(t.a)} → ${t.w}`,
      ask: { text: `$△ABC$ の辺 $AB$ を3等分する点を、$A$ に近いほうから $D$、$E$ とし、辺 $BC$ の中点を $M$ とする。$AM$ と $CD$ の交点を $P$ とする。\n$${t.k}=${nv(t.a)}'cm'$ のとき、$${t.w}$ の長さ $x'cm'$ を求めよう。` },
      start: once1(t) ? '中点が2つある三角形を見つける' : '中点が2つある三角形を、2つ見つける',
      solve() {
        const b = steps(),
          d = thirdDesk(t),
          seen = new Set<string>();
        b.start(say(`$${t.k}=${nv(t.a)}'cm'$\n求めるのは $#e{x}=${t.w}$`), { label: '図に書きこむ', goal: '分かっていることを、図に書く', desc: '$AD=DE=EB$、$BM=MC$。同じ印の所が、同じ長さ', fig: d.look() });
        const F1: Fill[] = [
          { id: 'q1', t: 'BCD', pen: 'b', f: 0.13 },
          { id: 'q2', t: 'BME', pen: 'a', f: 0.26 },
        ];
        const F2: Fill[] = [
          { id: 'q1', t: 'AEM', pen: 'b', f: 0.13 },
          { id: 'q2', t: 'ADP', pen: 'a', f: 0.26 },
        ];
        theorem(b, d, {
          tri: 'BDC',
          m: 'E',
          n: 'M',
          fill: F1,
          seen,
          desc: '$△BCD$ で、$E$ と $M$ は2辺の中点。$EM$ は $CD$ に平行で、長さは $CD$ の半分',
          label: '△BCD で定理を使う',
          goal: '中点が2つある三角形を見つける',
          lines: [ctr('#a{EM}//#b{CD}'), ctr('#a{EM}=[1/2]#b{CD}')],
          quiz: choose('$E$ と $M$ が、どちらも辺の中点になる三角形は？', '$△BCD$', [['$△ABC$', '$E$ は $AB$ の中点かな？ 3等分の点だよ'], ['$△ACD$', '$E$ と $M$ がのっている辺を、たどってみよう']]),
        });
        /* CP が出てこない問題は、「半分」「2倍」だけで求められる。遠回りをしないで、ここから順に長さを出す */
        const order: Th[] = ['CD', 'EM', 'DP'];
        const from = order.indexOf(t.k),
          to = order.indexOf(t.w);
        const walk = (): void => {
          const s = Math.sign(to - from);
          for (let i = from; i !== to; i += s) {
            const [o, n] = [order[i], order[i + s]],
              last = i + s === to,
              dn = s > 0; // 半分にしていくほう
            const [v, r] = [val(o), val(n)];
            const fill = [o, n].includes('CD') ? F1 : F2;
            d.put(n, nv(r), last ? 'e' : 'd');
            b.add(ctr(`${last ? '#e{x}' : n}=${dn ? '[1/2]×' : '2×'}${nv(v)}=${nv(r)}`), {
              label: `${n} の長さを出す`,
              goal: `${o} の長さから、${n} の長さを求める`,
              desc: dn ? `$${n}$ は、$${o}$ の半分` : `$${o}$ は $${n}$ の半分だから、$${n}$ は $${o}$ の2倍`,
              quiz: chooseVal(`$${n}$ の長さは？`, `$${nv(r)}'cm'$`, lenNg(r, [[dn ? twice(v) : half(v), dn ? `図で見ると、$${n}$ は $${o}$ より短いよ` : `図で見ると、$${n}$ は $${o}$ より長いよ`], [v, `それは $${o}$ の長さだよ`]])),
              fig: d.look({ fill, hi: [{ s: o, pen: dn ? 'b' : 'a' }, { s: n, pen: last ? 'e' : 'd', hot: true }] }),
            });
          }
        };
        if (once1(t)) {
          walk();
          return b.done({ answer: `$x=${nv(val(t.w))}$`, check: `$EM:CD=${nv(val('EM'))}:${nv(val('CD'))}=1:2$。中点を結んだ線分が、残りの辺の半分になっている！`, doneGoal: '中点連結定理で、長さが求められた！' });
        }
        d.tick = [...d.tick, ['AP', 3], ['PM', 3]];
        const f2 = d.look({ fill: F2, hi: [{ s: 'DP', pen: 'a' }, { s: 'EM', pen: 'b' }] });
        b.group({
          label: '△AEM で定理を使う',
          goal: 'もう1つ、中点のある三角形を見つける',
          desc: '$D$ は $AE$ の中点で、$DP//EM$。だから $P$ は $AM$ の中点で、$DP$ は $EM$ の半分',
          quiz: choose('$DP$ と $EM$ をふくむ、ピラミッド形の三角形は？', '$△AEM$', [['$△ACD$', '$EM$ が入っていないよ'], ['$△ABM$', '底辺が $EM$ になる三角形をさがそう']]),
        });
        b.step([ctr('AD=DE、DP//EM'), ctr('AP=PM')], { label: 'P が中点だと言う', desc: '$EM//CD$ なので $DP//EM$。$D$ が $AE$ の中点だから、$P$ は $AM$ の中点', fig: d.look({ fill: F2 }), why: why('$P$ も中点だと、なぜ言えるの？', '中点 $D$ から $EM$ に平行な線をひくと、平行線は同じ比に切り分けるので $AP:PM=AD:DE=1:1$。', [{ fig: d.pic.scene({ fill: F2, tick: [['AD', 1], ['DE', 1], ['AP', 3], ['PM', 3]] }), note: '1辺の中点を通り、底辺に平行な線は、もう1辺の中点を通る' }]) });
        b.step(ctr('#a{DP}=[1/2]#b{EM}'), { label: '長さの関係を書く', desc: '$△AEM$ で、中点連結定理を使う', fig: f2, ...ghost(f2, d.pic.pts('ADP'), d.pic.pts('AEM'), 'a') });
        if (from >= 0 && to >= 0) {
          walk();
          return b.done({ answer: `$x=${nv(val(t.w))}$`, check: `$DP:EM=${nv(val('DP'))}:${nv(val('EM'))}=1:2$、$EM:CD=${nv(val('EM'))}:${nv(val('CD'))}=1:2$。どちらも、短いほうが半分になっている！`, doneGoal: '定理を2回使って、求められた！' });
        }
        /* DP=①、EM=②、CD=④、CP=③ と、比で見わたす */
        const rings = (['DP', 'EM', 'CP'] as const).map((n) => ({ s: n, r: `${UNIT[n]}`, rpen: ({ DP: 'a', EM: 'b', CP: 'c' } as const)[n] }));
        b.add(ctr('#a{DP}:#b{EM}:#c{CP}=#a{1}:#b{2}:#c{3}'), {
          label: '比でまとめる',
          goal: 'どの線分も、DP の何倍かで表す',
          desc: '$DP$ を $1$ とすると、$EM$ は $2$、$CD$ は $EM$ の2倍で $4$。$CP$ は $4-1=3$',
          quiz: choose('$DP$ を $1$ とすると、$CP$ はいくつ？', '$3$', [['$4$', 'それは $CD$ 全体。$DP$ の分をのぞこう'], ['$2$', 'それは $EM$ の分。$CD$ は、$EM$ の何倍かな？'], ['$1$', '$P$ は $AM$ の中点だけれど、$CD$ の中点ではないよ']]),
          why: why('$P$ は、$CD$ の中点ではないの？', '$CD$ は $EM$ の2倍、$EM$ は $DP$ の2倍。だから $CD$ は $DP$ の **$2×2=4$ 倍**で、残りの $CP$ は $3$ 倍になる。', [{ lines: [ctr('#b{EM}=2×#a{DP}'), ctr('CD=2×#b{EM}=4×#a{DP}'), ctr('#c{CP}=CD-#a{DP}=3×#a{DP}')], note: '$DP$ と $CP$ は $1:3$' }]),
          fig: d.look({ hi: [{ s: 'EM', pen: 'b' }, { s: 'DP', pen: 'a' }, { s: 'CP', pen: 'c' }], labs: rings }),
        });
        const uk = UNIT[t.k],
          uw = UNIT[t.w];
        const r = val(t.w);
        b.group({
          label: `${t.w} の長さを求める`,
          goal: `${t.k} の長さから、${t.w} を求める`,
          desc: `$${t.k}$ は $${uk}$ にあたり、$${t.w}$ は $${uw}$ にあたる`,
          quiz: chooseVal(`$${t.w}$ の長さは？`, `$${nv(r)}'cm'$`, lenNg(r, [[qdiv(qmul(t.a, Q(uk)), Q(uw)), '比の向きが逆になっていないかな？ どちらが長いか、図で見よう'], [twice(t.a), '2倍でいいかな？ 比の数で、何倍かをたしかめよう'], [half(t.a), '半分でいいかな？ 比の数で、何倍かをたしかめよう'], [qmul(t.a, Q(uw)), `$${t.k}$ が、比の $1$ とはかぎらないよ`], [t.a, `それは $${t.k}$ の長さだよ`]])),
        });
        b.step(ctr(uk === 1 ? `DP=${nv(t.a)}` : `DP=${nv(t.a)}÷${uk}=${nv(t.u)}`), { label: '1 にあたる長さ', desc: uk === 1 ? '$DP$ が、比の $1$ にあたる長さ' : `$${t.k}$ を $${uk}$ でわると、比の $1$ にあたる $DP$ の長さが出る`, fig: d.look({ hi: [{ s: t.k, pen: 'b' }, { s: 'DP', pen: 'a', hot: true }], labs: rings }) });
        d.put(t.w, nv(r), 'e');
        b.step(ctr(`#e{x}=${uw === 1 ? '' : `${uw}×`}${nv(t.u)}${uw === 1 ? '' : `=${nv(r)}`}`), { label: 'x を求める', desc: `$${t.w}$ は、$DP$ の $${uw}$ 倍`, fig: d.look({ hi: [{ s: t.w, pen: 'e', hot: true }], labs: rings }) });
        return b.done({ answer: `$x=${nv(r)}$`, check: `$CD=${nv(val('CD'))}$ から考えると、$EM$ は半分の $${nv(val('EM'))}$、$DP$ はその半分の $${nv(val('DP'))}$。$CP=${nv(val('CD'))}-${nv(val('DP'))}=${nv(val('CP'))}$ で、すべて合っている！`, doneGoal: '定理を2回使って、求められた！' });
      },
    };
  },
};

/* ---- 角（AD＝BC の四角形） ---- */

function readA(v: Vals): [number, number] {
  const r = ['∠ADB', '∠DBC'].map((n, i) => rNum(v.f[i], `${n} `, { pos: true, max: 179, int: true }).n);
  if (r[0] === r[1]) throw new UserError('2つの角が等しいと、AD と BC が平行になり、M、P、N が一直線にならびます。ちがう角にしてください');
  if (r[0] < r[1]) throw new UserError('∠ADB を、∠DBC より大きくしてください。2つの角を入れかえても、∠PMN の大きさは同じになります');
  if (r[0] > 150 || r[1] < 10 || r[0] - r[1] < 16) throw new UserError('この角では、図がつぶれてしまいます。∠ADB は 150 まで、∠DBC は 10 から、角の差は 16 以上にしてください');
  return [r[0], r[1]];
}
function angPic(al: number, be: number): Pic {
  const L = 1,
    dd = 1.7,
    tl = 8;
  const B: P2 = [0, 0],
    D = polar(B, dd, tl),
    A = polar(D, L, tl + 180 - al),
    C = polar(B, L, tl - be);
  const v = [A, B, C, D],
    x0 = Math.min(...v.map((p) => p[0])),
    x1 = Math.max(...v.map((p) => p[0])),
    y0 = Math.min(...v.map((p) => p[1])),
    y1 = Math.max(...v.map((p) => p[1])),
    k = Math.min(260 / (x1 - x0), 178 / (y1 - y0));
  const f = (p: P2): P2 => [171 + (p[0] - (x0 + x1) / 2) * k, 115 + (p[1] - (y0 + y1) / 2) * k];
  const [a, b, c, d] = v.map(f);
  return new Pic({ P: { A: a, B: b, C: c, D: d, M: mid(a, b), N: mid(c, d), P: mid(b, d) }, h: 230, edges: ['AB', 'BC', 'CD', 'DA', 'BD', 'PM', 'PN', 'MN'], alt: '四角形 ABCD の対角線 BD の中点 P と、辺 AB、CD の中点 M、N を結んだ三角形 PMN の図' });
}
const mida: Part = {
  kind: {
    k: 'mida',
    name: '中点と角',
    group: G_MID,
    sub: 'AD=BC の四角形の中の角',
    form: 'AD = BC の四角形 ABCD\nM、N、P は、AB、CD、BD の中点\n∠ADB = {0}°　∠DBC = {1}°\n∠PMN の大きさは？',
    f: [
      { name: '∠ADB', ops: '', size: 's' },
      { name: '∠DBC', ops: '', size: 's' },
    ],
    ex: [vals('mida', [80, 30]), vals('mida', [70, 24]), vals('mida', [96, 40])],
    note: '∠ADB のほうを、大きい角にする',
    preview: (v) => {
      const [a, c] = readA(v);
      return angPic(a, c).scene({ angs: [{ a: 'ADB', v: `${a}°`, pen: 'a' }, { a: 'DBC', v: `${c}°`, pen: 'b' }], tick: [['AD', 1], ['BC', 1]] });
    },
  },
  read(v): Job {
    const [al, be] = readA(v);
    return {
      text: `中点と角 ∠ADB=${al}° ∠DBC=${be}° → ∠PMN`,
      ask: { text: `$AD=BC$ の四角形 $ABCD$ で、辺 $AB$、$CD$ の中点をそれぞれ $M$、$N$、対角線 $BD$ の中点を $P$ とする。\n$∠ADB=${al}°$、$∠DBC=${be}°$ のとき、$∠PMN$ の大きさを求めよう。` },
      start: '中点連結定理で、二等辺三角形を見つける',
      solve() {
        const b = steps(),
          d = new Desk(angPic(al, be)),
          seen = new Set<string>();
        const x = 180 - al,
          top = x + be,
          ans = Q(180 - top, 2),
          deg = (n: Rat | number): string => `${typeof n === 'number' ? n : nv(n)}°`;
        const A1 = { a: 'ADB', v: deg(al), pen: 'a' as const },
          A2 = { a: 'DBC', v: deg(be), pen: 'b' as const };
        d.tick = [['AD', 1], ['BC', 1]];
        d.angs = [A1, A2];
        b.start(say(`$AD=BC$、$∠ADB=${al}°$、$∠DBC=${be}°$\n求めるのは $∠PMN$`), { label: '図に書きこむ', goal: '分かっていることを、図に書く', desc: '中点が3つある。対角線 $BD$ の両がわに三角形が見える', fig: d.look() });
        theorem(b, d, { tri: 'BAD', m: 'M', n: 'P', seen, label: '△ABD で定理を使う', goal: 'PM の向きと長さを言う', lines: [ctr('#a{PM}//#b{AD}'), ctr('#a{PM}=[1/2]#b{AD}')] });
        theorem(b, d, { tri: 'DBC', m: 'P', n: 'N', seen, label: '△BCD で定理を使う', goal: 'PN の向きと長さを言う', lines: [ctr('#a{PN}//#b{BC}'), ctr('#a{PN}=[1/2]#b{BC}')] });
        const iso: Fill[] = [{ id: 'is', t: 'PMN', pen: 'c', f: 0.2 }];
        d.tick = [...d.tick, ['PM', 2], ['PN', 2]];
        b.add(ctr('PM=PN'), {
          label: '二等辺三角形だと言う',
          goal: '△PMN の、等しい2辺を見つける',
          desc: '$AD=BC$ なので、その半分どうしの $PM$ と $PN$ も等しい。$△PMN$ は二等辺三角形',
          quiz: choose('$△PMN$ は、どんな三角形？', '$PM=PN$ の二等辺三角形', [['正三角形', '$MN$ の長さは、まだ何も分かっていないよ'], ['$∠P$ が直角の直角三角形', '角の大きさは、これから調べるよ'], ['$PM=MN$ の二等辺三角形', '$AD$ と $BC$ の半分になっているのは、どの2辺かな？']]),
          why: why('$PM$ と $PN$ が等しいのは、なぜ？', '等しいものの半分どうしは、等しい。', [{ lines: [ctr('PM=[1/2]AD'), ctr('PN=[1/2]BC'), ctr('AD=BC → PM=PN')], note: '二等辺三角形なら、2つの底角が等しい' }]),
          fig: d.look({ fill: iso, hi: [{ s: 'PM', pen: 'c' }, { s: 'PN', pen: 'c' }] }),
        });
        b.group({
          label: '頂角 MPN を求める',
          goal: '平行線の角を使って、頂角の大きさを求める',
          desc: '$BD$ をはさんで、$∠MPD$ と $∠DPN$ に分けて求める',
          quiz: choose('$∠MPB$ と等しい角は、どれ？', '$∠ADB$', [['$∠DBC$', '$PM$ と平行な辺は、$AD$ と $BC$ のどちらかな？'], ['$∠ABD$', '$PM//AD$ の同位角をさがそう']]),
        });
        b.step(ctr(`∠MPD=180°-${al}°=${x}°`), { label: '上の角を出す', desc: `$PM//AD$ の同位角で $∠MPB=∠ADB=${al}°$。$∠MPD$ は、一直線の残り`, fig: d.look({ fill: iso, angs: [A1, { a: 'MPD', v: deg(x), pen: 'a' }] }), why: why('どの角が、同位角になるの？', '$PM//AD$ で、$BD$ が交わる線。点 $P$ と点 $D$ の、**同じ位置**にある角をくらべる。', [{ fig: d.pic.scene({ angs: [{ a: 'MPB', pen: 'c' }, { a: 'ADB', pen: 'c' }], par: [['PM', 1], ['AD', 1]] }), note: '緑の2つの角が等しい' }]) });
        b.step(ctr(`∠DPN=∠DBC=${be}°`), { label: '下の角を出す', desc: '$PN//BC$ の同位角', fig: d.look({ fill: iso, angs: [A2, { a: 'MPD', v: deg(x), pen: 'a' }, { a: 'DPN', v: deg(be), pen: 'b', n: 2 }] }) });
        b.step(ctr(`∠MPN=${x}°+${be}°=${top}°`), { label: '2つをたす', desc: '上の角と下の角を合わせると、頂角になる', fig: d.look({ fill: iso, tick: [], angs: [{ a: 'MPN', v: deg(top), pen: 'd' }] }) });
        b.add(ctr(`∠PMN=(180°-${top}°)÷2=${deg(ans)}`), {
          label: '底角を求める',
          goal: '二等辺三角形の底角を求める',
          desc: '底角は2つとも等しいので、残りの角を $2$ でわる',
          quiz: choose('$∠PMN$ は、何度？', `$${deg(ans)}$`, [[`$${deg(180 - top)}$`, 'それは底角2つ分。等しい2つに分けよう'], [`$${deg(top)}$`, 'それは頂角 $∠MPN$ の大きさだよ'], [`$${deg(Q(top, 2))}$`, '三角形の内角の和から、頂角をのぞいたかな？'], [`$${deg(al - be === 2 * be ? al : be)}$`, '平行線の角と、底角を取りちがえていないかな？']], undefined, (p, q) => p === q),
          why: why('なぜ、2でわるの？', `内角の和は $180°$。頂角の $${top}°$ をのぞいた残りを、**等しい2つの底角**で分ける。`, [{ lines: [ctr(`180°-${top}°=${180 - top}°`), ctr(`${180 - top}°÷2=${deg(ans)}`)], note: '底角は $∠PMN$ と $∠PNM$' }]),
          fig: d.look({ fill: iso, tick: [], angs: [{ a: 'MPN', pen: 'd' }, { a: 'PMN', v: deg(ans), pen: 'e' }, { a: 'PNM', pen: 'e' }] }),
        });
        return b.done({ answer: `$∠PMN=${deg(ans)}$`, check: `内角をたすと、$${top}°+${deg(ans)}+${deg(ans)}=180°$。三角形の内角の和になっている！`, doneGoal: '中点から、角の大きさが分かった！' });
      },
    };
  },
};
export const MID: Part[] = [midk, midp, midt, midq, thirdk, mida];
