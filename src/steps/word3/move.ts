/* 動く点と二次方程式：長方形の辺を動く2点・直角二等辺三角形の辺を動く点・直線の上の点。
 *   点はほんとうに動く（tween）。色：P が動く長さは青、Q（または高さ）は緑、面積はだいだい。 */
import { Q, type Rat, qdiv, qmul, qneg, qsub } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { at } from '../../figure/chart.ts';
import { dotp, seg, type El, type Scene } from '../../figure/scene.ts';
import { sheet } from '../../figure/story.ts';
import { choose, why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { Quad } from '../../kit/quad.ts';
import { Story, name } from '../../kit/story.ts';
import { rNum, rOpt, vals } from '../../kit/vals.ts';
import { nMx } from '../../math/num.ts';
import { fitBox, len, lenOf, sq, tooWide } from './land.ts';
import { approx, askAns, askE, askQ, lab, nd, num, nx, path, plus, r1, side, soft, solvePick, stamp, td, whyPick, type Rt, type Word } from './word.ts';

/** 分数のままの係数（1/2 を 0.5 と書かない） */
const fx = (q: Rat, v: string): string => (q.n === q.d ? v : `${nMx(q)}${v}`);
const shown = (mx: string, v: number): string => (/√/.test(mx) ? `"約"${r1(v)}` : mx);
/** 「3 秒後」。√ や分数なら、およその数もつける */
const sec = (r: Rt): string => `$${r.mx}$ 秒後${approx(r.mx, r.v, '秒後')}`;

/* ---- dot：長方形の辺の上を動く2点 ---- */

interface Dot {
  a: Rat;
  b: Rat;
  v1: Rat;
  v2: Rat;
  S: Rat;
}
/** u は、点 P が AB の、どこまで来たか（時間。秒）。st：0 はじめ、1 x 秒後、2 BQ、3 PB、4 面積 */
export function dotFig(p: Dot, st: number, tm: number, r?: Rt, when: string = 'x'): Scene {
  const { a, b, v1, v2, S } = p,
    [W, H] = fitBox(num(a), num(b), 186, 118),
    X = 166 - W / 2,
    Y = 16;
  const kp = Math.min(1, (num(v1) * tm) / num(a)),
    kq = Math.min(1, (num(v2) * tm) / num(b));
  const A = [X, Y] as const,
    B = [X, Y + H] as const,
    C = [X + W, Y + H] as const,
    D = [X + W, Y] as const,
    P = [X, Y + H * kp] as const,
    U = [X + W * kq, Y + H] as const;
  const pt = (q: readonly [number, number]): readonly [number, number] => at(q[0], q[1]);
  const els: El[] = [
    path('abcd', [A, B, C, D], { w: 2, fill: 0.02, enter: 'none' }),
    path('pbq', [P, B, U], { pen: 'b', fill: st === 4 ? 0.42 : 0.24, w: 1.8, enter: 'none' }),
    seg('ap', pt(A), pt(P), { pen: 'a', w: 4, enter: 'none' }),
    seg('bq', pt(B), pt(U), { pen: 'c', w: 4, enter: 'none' }),
    dotp('P', pt(P), { pen: 'a', r: 5.5, enter: 'none' }),
    dotp('Q', pt(U), { pen: 'c', r: 5.5, enter: 'none' }),
    lab('nA', X - 11, Y - 5, 'A', { size: 14, enter: 'none' }),
    lab('nB', X - 11, Y + H + 9, 'B', { size: 14, enter: 'none' }),
    lab('nC', X + W + 11, Y + H + 9, 'C', { size: 14, enter: 'none' }),
    lab('nD', X + W + 11, Y - 5, 'D', { size: 14, enter: 'none' }),
    lab('nP', P[0] + 14, P[1] - (B[1] - P[1] < 24 ? (U[0] - X < 24 ? 24 : 13) : 6), 'P', { size: 14.5, pen: 'a', bold: true, enter: 'none' }),
    /* Q が C の近くに来たら、辺 CD にも線 PQ にもかからないように、PQ の少し上に書く */
    X + W - U[0] < 20 && W > 70 ? lab('nQ', X + W - 12, U[1] - 15 - (12 * (B[1] - P[1])) / Math.max(1, U[0] - X), 'Q', { size: 14.5, pen: 'c', bold: true, enter: 'none' }) : lab('nQ', U[0] + 9, U[1] - 12, 'Q', { size: 14.5, pen: 'c', bold: true, enter: 'none' }),
  ];
  els.push(side('dab', 'r', [X, Y, W, H], len(a, 'cm'), { off: 12 }), side('dbc', 't', [X, Y, W, H], len(b, 'cm'), { off: 11 }));
  /* つまみで動かす図（when が数）では、文字の式ではなく、その時刻の長さを書く */
  const live = when !== 'x';
  const n1 = r ? shown(r.lin(v1, 0), num(v1) * r.v) : live ? r1(num(v1) * tm) : nx(v1),
    n2 = r ? shown(r.lin(v2, 0), num(v2) * r.v) : live ? r1(num(v2) * tm) : nx(v2),
    n3 = r ? shown(r.lin(qneg(v1), a), num(a) - num(v1) * r.v) : live ? r1(num(a) - num(v1) * tm) : `${nd(a)}-${nx(v1)}`;
  if (st >= 2) els.push(side('dbq', 'b', [X, Y, U[0] - X, H], n2, { pen: 'c', off: U[0] - X < 34 ? 24 : 12 }));
  if (st >= 2.5) {
    if (!r && !live) els.push(side('dap', 'l', [X, Y, W, P[1] - Y], n1, { pen: 'a', off: P[1] - Y < 40 ? 28 : 13 }));
    if (st >= 3 && B[1] - P[1] > 24) els.push(side('dpb', 'l', [X, P[1], W, B[1] - P[1]], n3, { pen: 'b', off: 13 }));
  }
  els.push(lab('cap', 160, Y + H + 40, st === 0 ? '' : r ? `${shown(r.mx, r.v)} 秒後　#b{${sq(S, 'cm')}}` : `#a{${when}} 秒後　△PBQ ＝ #b{${sq(S, 'cm')}}`, { size: 14, bold: true, enter: 'none' }));
  if (r) els.push(stamp(292, Y + H + 40, true));
  return sheet(`${num(a) === num(b) ? '正方形' : '長方形'} ABCD。AB=${td(a)}cm、BC=${td(b)}cm。点 P は A から B へ、点 Q は B から C へ動く${['', '。x 秒後の三角形 PBQ', '。BQ の長さが x の式で書いてある', '。PB の長さも x の式で書いてある', '。三角形 PBQ の面積の式ができる'][Math.floor(st)]}${st === 2.5 ? '。AP の長さも書いてある' : ''}${r ? '。解を入れると合う' : ''}`, [() => ({ els: els.filter((e) => e.id !== 'cap' || st > 0 || r), h: Y + H + 50 })], { min: 184 });
}
export const dot: Word<Dot> = {
  kind: {
    k: 'dot',
    name: '長方形を動く2点',
    group: '動く点',
    sub: 'P と Q が同時に動く',
    form: '長方形 ABCD。AB＝{0} cm、BC＝{1} cm。\nP は A から B へ、秒速 {2} cm。\nQ は B から C へ、秒速 {3} cm。\n△PBQ の面積（$"cm"^2$）が\n{4} になるのは何秒後？',
    f: [
      { name: 'AB の長さ', ops: '.', size: 's' },
      { name: 'BC の長さ', ops: '.', size: 's' },
      { name: 'P の速さ', ops: '.', size: 's' },
      { name: 'Q の速さ', ops: '.', size: 's' },
      { name: '面積', ops: '.', size: 'm' },
    ],
    ex: [vals('dot', [12, 24, 1, 2, 20]), vals('dot', [10, 10, 1, 1, 8]), vals('dot', [16, 12, 2, 1, 12])],
    note: '正方形のときは、AB と BC に同じ数を入れる。P と Q は、同時に出発する',
  },
  make: (t) => {
    for (;;) {
      const v1 = t.pick([1, 1, 2]),
        v2 = t.pick([1, 2, 2]),
        x = t.ri(2, 6),
        y = t.ri(x, 9),
        a = v1 * (x + y),
        S = (v2 * x * (a - v1 * x)) / 2;
      if (!Number.isInteger(S) || x === y) continue;
      /* 2つとも合うときと、大きいほうが合わないとき（Q が C をこえる）を、まぜる */
      const both = t.chance(0.6);
      const b = both ? v2 * y + t.ri(1, 4) : v2 * x + t.ri(1, Math.max(1, v2 * (y - x) - 1));
      if (a > 20 || b > 24 || b < a * 0.45 || a < 6 || (!both && v2 * y <= b)) continue;
      return vals('dot', [a, b, v1, v2, S]);
    }
  },
  read: (v) => {
    const [a, b, v1, v2, S] = v.f.map((f, i) => rNum(f, ['AB の長さ', 'BC の長さ', 'P の速さ', 'Q の速さ', '面積'][i], { pos: true, max: 100000 }));
    return { a, b, v1, v2, S };
  },
  text: (p) => `${num(p.a) === num(p.b) ? `1辺${td(p.a)}cmの正方形` : `${td(p.a)}cm×${td(p.b)}cmの長方形`}を動く2点：面積が${td(p.S)}cm²`,
  ask: ({ a, b, v1, v2, S }) => `${num(a) === num(b) ? `1辺 $${len(a, 'cm')}$ の正方形` : `AB＝$${len(a, 'cm')}$、BC＝$${len(b, 'cm')}$ の長方形`} ABCD がある。点 P は A を出発して、辺 AB 上を B まで秒速 $${nd(v1)}$ cm で動く。点 Q は、P と同時に B を出発して、辺 BC 上を C まで秒速 $${nd(v2)}$ cm で動く。△PBQ の面積が $${sq(S, 'cm')}$ になるのは、出発してから何秒後？`,
  start: () => '面積がちょうどになる時間を求める',
  solve(p) {
    const { a, b, v1, v2, S } = p,
      s = new Story(),
      tP = qdiv(a, v1),
      tQ = qdiv(b, v2),
      T = num(tP) < num(tQ) ? tP : tQ,
      /* 解が分かるまで見せる時刻（動く範囲の、まん中より少し前） */
      t0 = num(T) * 0.42,
      F = (n: number, r?: Rt): Scene => dotFig(p, n, r ? r.v : n === 0 ? 0 : t0, r);
    const eQ = nx(v2),
      eP = nx(v1),
      eB = `${nd(a)}-${eP}`,
      N = nd(S);
    s.draw(dotFig(p, 0, t0), { desc: '点 P は A から下へ、点 Q は B から右へ、同時に動く。三角形 PBQ の形が変わっていく', tween: (u) => dotFig(p, 0, t0 * u), ms: 2200 });
    s.let('出発してからの時間', '', {
      line: `出発してから $#a{x}$ 秒後とする`,
      fig: F(1),
      tween: (u) => dotFig(p, 1, Math.max(0.0001, t0 * u)),
      ms: 1800,
      ng: [
        ['点 P の速さ', `秒速 $${nd(v1)}$ cm と、もう分かっているよ`],
        ['△PBQ の面積', `$${sq(S, 'cm')}$ と、もう分かっているよ`],
        ['AB の長さ', `$${nd(a)}$ cm と、もう分かっているよ`],
      ],
      why: why('動いているのに、式がつくれるの？', '**x 秒後で止めた1枚の絵**と考える。止まっていれば、ふつうの三角形。', [{ play: [0.2, 0.5, 0.8].map((k) => dotFig(p, 1, num(T) * k)), note: 'どの時刻で止めても、底辺と高さから、面積が計算できる' }]),
    });
    s.put(name('BQ の長さ', eQ), {
      label: 'BQ の長さを x で表す',
      goal: '三角形の底辺を、x の式で書く',
      desc: `Q は秒速 $${nd(v2)}$ cm。$x$ 秒で $${eQ}$ cm 動く`,
      fig: F(2),
      quiz: askE('$x$ 秒後の、BQ の長さは？', eQ, [
        [`${nd(b)}-${eQ}`, 'それは、残りの QC の長さだよ。Q は B から出発するね'],
        [plus('x', v2), '1秒ごとに同じ長さずつ進むから、かけ算だよ'],
        [num(v1) === num(v2) ? nd(b) : eP, num(v1) === num(v2) ? 'それは、BC 全体の長さだよ' : 'それは、P が動いた長さだよ'],
      ]),
    });
    s.b.group({
      label: 'PB の長さを x で表す',
      goal: '三角形の高さを、x の式で書く',
      desc: `PB は、AB から、P が動いた長さをひいた残り`,
      quiz: askE('$x$ 秒後の、PB の長さは？', eB, [
        [eP, 'それは、P が動いた AP の長さだよ。図の PB はどこかな？'],
        [`${nd(b)}-${eP}`, `$${nd(b)}$ cm は、BC の長さだよ`],
        [`${nd(a)}+${eP}`, 'P が動くと、PB は短くなるよ'],
      ]),
    });
    s.b.step([name('AP の長さ', eP)], {
      label: '動いた長さ AP',
      desc: `P は秒速 $${nd(v1)}$ cm。$x$ 秒で $${eP}$ cm 動く`,
      fig: F(2.5),
      why: why('AP と PB は、どうちがうの？', 'AP は P が**動いた長さ**、PB は B まで**残っている長さ**。', [{ play: [0.2, 0.5, 0.8].map((k) => dotFig(p, 3, num(T) * k)), note: 'P が進むと、AP（青）はのび、PB はちぢむ。2つを合わせると、いつも AB' }], '「動いた長さ」をそのまま三角形の辺にしてしまうのが、いちばん多いまちがい。'),
    });
    s.b.step([name('PB の長さ', eB)], { label: '残りの長さ PB', desc: `AB の $${nd(a)}$ cm から、AP をひく`, fig: F(3) });
    const c = qdiv(v2, Q(2)),
      L = `${fx(c, 'x')}(${eB})`;
    s.b.group({
      label: '面積を x で表す',
      goal: '底辺×高さ÷2 で、三角形の面積を書く',
      desc: `底辺は BQ、高さは PB。前の数は、先に計算しておく`,
      quiz: askE('△PBQ の面積は、どれ？', `[1/2]×${eQ}×(${eB})`, [
        [`${eQ}×(${eB})`, '三角形の面積は、最後に $2$ でわるよ'],
        [`[1/2]×${eQ}×${eP}`, '高さは、P が動いた長さではなく、PB だよ'],
        [`[1/2]×${nd(b)}×${nd(a)}`, 'それは、△ABC の面積だよ。底辺は、BC ではなく BQ だね'],
      ]),
    });
    s.b.step([name('△PBQ', `[1/2]×${eQ}×(${eB})`)], {
      label: '底辺×高さ÷2',
      desc: `底辺は BQ、高さは PB。$2$ でわるかわりに $[1/2]$ をかける`,
      fig: F(4),
      why: why('高さは、どこの長さ？', '底辺を BQ とすると、高さは、BQ に**垂直な PB**。', [{ fig: F(4), note: '長方形の角は直角だから、PB と BQ は垂直' }]),
    });
    s.b.step([name('△PBQ', L)], {
      label: '前の数をまとめる',
      desc: c.n === c.d ? `$[1/2]×2=1$ なので、前の数は消える` : num(v2) === 1 ? 'かけ算の記号 × を省いて、短く書く' : `数どうしを先にかけて、$[1/2]×${nd(v2)}=${nMx(c)}$ とまとめる`,
      fig: F(4),
    });
    s.equate(eq(L, N), {
      same: '△PBQ の面積',
      desc: `$x$ で表した面積が、$${N}$ になる`,
      quiz: askQ(`${L}=${N}`, [
        [`${fx(qmul(c, v1), 'x^2')}=${N}`, '高さは、P が動いた長さではなく、PB だよ'],
        [`${fx(v2, 'x')}(${eB})=${N}`, '三角形だから、$2$ でわるのをわすれずに'],
        [`${L}=${nd(qmul(a, b))}`, `$${nd(qmul(a, b))}$ は、${num(a) === num(b) ? '正方形' : '長方形'} ABCD の面積だよ`],
      ]),
      why: why('何と何が等しいの？', '$x$ で表した △PBQ の面積と、問題に書いてある面積。', [{ play: [0.15, 0.4, 0.65, 0.9].map((k) => dotFig(p, 1, num(T) * k)), note: '動くと、面積はふえたあと、へっていく。だから、同じ面積になる時刻が2回あるかもしれない' }]),
    });
    const Qd = new Quad(L, N);
    const good = solvePick(s, Qd, {
      what: '出発してからの時間',
      judge: (r) => {
        const okP = num(v1) * r.v <= num(a) + 1e-9,
          okQ = num(v2) * r.v <= num(b) + 1e-9,
          ok = r.v > 1e-9 && okP && okQ;
        return {
          ok,
          say: ok ? `$${r.mx}$ 秒後、P も Q も、まだ辺の上にいる。面積も合う` : !okQ ? `Q は $${r.lin(v2, 0)}$ cm も動くことになる。BC は $${nd(b)}$ cm しかない` : `P は $${r.lin(v1, 0)}$ cm も動くことになる。AB は $${nd(a)}$ cm しかない`,
          hint: `そのとき、Q は何 cm 動いている？ BC の長さとくらべてみよう`,
          fig: ok ? F(3, r) : !okQ ? tooWide(['BC', num(b), len(b, 'cm')], ['Q の動き', num(v2) * r.v, lenOf(r, num(v2), 'cm')]) : tooWide(['AB', num(a), len(a, 'cm')], ['P の動き', num(v1) * r.v, lenOf(r, num(v1), 'cm')]),
          ...(ok && r.rat ? { lines: [ctr(`[1/2]×${r.lin(v2, 0)}×${r.lin(qneg(v1), a)}=${N}`)] } : {}),
        };
      },
      why: why('x には、どんな決まりがあるの？', `点が**辺の上を動いている間**だけ。P は $${nMx(tP)}$ 秒で B に、Q は $${nMx(tQ)}$ 秒で C に着く。`, [{ text: `だから $x$ は、$0$ より大きく、$${nMx(T)}$ 以下。この範囲に入る解が、答えになる。` }, { text: '範囲の中に2つとも入れば、**2つとも答え**。面積は、ふえて、またへるので、同じ面積が2回あらわれることがある。' }], '1つ見つけて安心しない。範囲をこえた解を答えるまちがいも多い。'),
      both: 'その時刻に P と Q がどこにいるか、もう1つの解でも見てみよう',
    });
    if (!good.length) {
      const m = Qd.roots.nums.length;
      return s.none(`面積は、${td(S)}cm² にはならない`, { desc: m ? '点が辺の上を動いている間には、その面積にならない' : 'どの時刻でも、その面積にはならない', check: `P と Q が動いているのは、出発してから $${nMx(T)}$ 秒後まで。その間に、面積がちょうど $${N}$ cm² になることはない。` });
    }
    const ans = good.map(sec).join(good.some((r) => /√/.test(r.mx)) ? '、\n' : ' と ');
    const g = good[0];
    s.answer(ans, {
      desc: good.length === 2 ? '面積がふえるときと、へるときの2回ある' : '$x$ は、出発してからの時間だった',
      quiz: askAns(ans.replace('\n', ''), [
        good.length === 2 ? [sec(good[0]), 'もう1つの解も、辺の上にいる時刻だったよ'] : [`$${g.lin(v2, 0)}$ cm`, 'それは、Q が動いた長さ。きかれているのは時間だよ'],
        good.length === 2 ? [sec(good[1]), 'もう1つの解も、辺の上にいる時刻だったよ'] : [`$${nMx(T)}$ 秒後`, 'それは、点が動ける、いちばん長い時間だよ'],
        [`$${N}$ 秒後`, 'それは、面積の数だよ'],
      ]),
    });
    return s.done({ check: g.rat ? `長方形の半分とみて確かめる。$${nd(g.rat)}$ 秒後、BQ＝$${g.lin(v2, 0)}$ cm、PB＝$${g.lin(qneg(v1), a)}$ cm。この2つを辺とする長方形の面積は $${nd(qmul(S, Q(2)))}$ cm² で、その半分が $${N}$ cm²。` : `およその数で確かめる。約 $${r1(g.v)}$ 秒後、BQ は約 $${r1(num(v2) * g.v)}$ cm、PB は約 $${r1(num(a) - num(v1) * g.v)}$ cm。かけて $2$ でわると、およそ $${N}$ cm²。` });
  },
};

/* ---- tri：直角二等辺三角形の辺を動く点 ---- */

interface Tri {
  a: Rat;
  v: Rat;
  S: Rat;
  what: 'tri' | 'trap';
}
/** st：0 はじめ、1 x 秒後、2 AP、3 PQ、4 面積 */
function triFig({ a, v, S, what }: Tri, st: number, tm: number, r?: Rt): Scene {
  const K = 122,
    X = 92,
    Y = 16,
    k = Math.min(1, (num(v) * tm) / num(a));
  const A = [X, Y] as const,
    B = [X, Y + K] as const,
    C = [X + K, Y + K] as const,
    P = [X, Y + K * k] as const,
    U = [X + K * k, Y + K * k] as const;
  const T = what === 'tri';
  const pt = (q: readonly [number, number]): readonly [number, number] => at(q[0], q[1]);
  const els: El[] = [
    path('up', [A, P, U], { pen: T ? 'b' : 'g', fill: T ? (st === 4 ? 0.42 : 0.24) : 0.05, line: false, enter: 'none' }),
    path('dn', [P, B, C, U], { pen: T ? 'g' : 'b', fill: T ? 0.05 : st === 4 ? 0.42 : 0.24, line: false, enter: 'none' }),
    path('abc', [A, B, C], { w: 2, enter: 'none' }),
    seg('ap', pt(A), pt(P), { pen: 'a', w: 4, enter: 'none' }),
    seg('pq', pt(P), pt(U), { pen: 'c', w: 3.4, enter: 'none' }),
    seg('r1', at(X, Y + K - 10), at(X + 10, Y + K - 10), { w: 1.2, enter: 'none' }),
    seg('r2', at(X + 10, Y + K - 10), at(X + 10, Y + K), { w: 1.2, enter: 'none' }),
    dotp('P', pt(P), { pen: 'a', r: 5.5, enter: 'none' }),
    dotp('Q', pt(U), { pen: 'c', r: 4.5, enter: 'none' }),
    lab('nA', X, Y - 9, 'A', { size: 14, enter: 'none' }),
    lab('nB', X - 11, Y + K + (K * (1 - k) < 12 ? 17 : 8), 'B', { size: 14, enter: 'none' }),
    lab('nC', X + K + 11, Y + K + 8, 'C', { size: 14, enter: 'none' }),
    lab('nP', X - 13, P[1] - (K * (1 - k) < 12 ? 5 : 0), 'P', { size: 14.5, pen: 'a', bold: true, enter: 'none' }),
    lab('nQ', U[0] + 13, U[1] - 5, 'Q', { size: 14.5, pen: 'c', bold: true, enter: 'none' }),
    side('dbc', 'b', [X, Y, K, K], len(a, 'cm'), { off: 12 }),
    lab('cap1', 278, 74, T ? '△APQ' : '台形PBCQ', { size: 14, enter: 'none' }),
    lab('cap2', 278, 95, `#b{${sq(S, 'cm')}}`, { size: 15.5, bold: true, enter: 'none' }),
  ];
  const n = r ? shown(r.lin(v, 0), num(v) * r.v) : nx(v);
  if (st >= 2) els.push(side('dap', 'l', [X - 22, Y, K, P[1] - Y], n, { pen: 'a', off: 8 }));
  if (st >= 3) els.push(lab('dpq', X + (K * k) / 2, P[1] + (K * (1 - k) < 26 ? -11 : 12), n, { size: 13.5, pen: 'c', bold: true }));
  els.push(lab('tm', 278, 44, st === 0 ? 'P が下へ動く' : `${r ? shown(r.mx, r.v) : 'x'} 秒後`, { size: 14, bold: true, pen: 'a', enter: 'none' }));
  if (r) els.push(stamp(278, 124, true));
  return sheet(`AB=BC=${td(a)}cm の直角二等辺三角形 ABC。点 P は A から B へ動き、PQ は BC に平行${['', '。x 秒後の図', '。AP の長さが x の式で書いてある', '。PQ の長さも x の式で書いてある', `。${T ? '三角形 APQ' : '台形 PBCQ'}の面積の式ができる`][st]}${r ? '。解を入れると合う' : ''}`, [() => ({ els, h: Y + K + 36 })]);
}
export const tri: Word<Tri> = {
  kind: {
    k: 'tri',
    name: '三角形を動く点',
    group: '動く点',
    sub: '直角二等辺三角形の中で',
    form: 'AB＝BC＝{0} cm、∠B＝90° の△ABC。\nP は A から B へ、秒速 {1} cm。\nP から BC に平行な線をひき、\nAC との交点を Q とする。\n{a}の面積（$"cm"^2$）が\n{2} になるのは何秒後？',
    f: [
      { name: 'AB の長さ', ops: '.', size: 's' },
      { name: 'P の速さ', ops: '.', size: 's' },
      { name: '面積', ops: '.', size: 'm' },
    ],
    o: [
      {
        name: '面積の分かっている図形',
        items: [
          { v: 'tri', t: '△APQ' },
          { v: 'trap', t: '台形PBCQ' },
        ],
      },
    ],
    ex: [vals('tri', [12, 2, 18], ['tri']), vals('tri', [10, 1, 32], ['trap']), vals('tri', [8, 1, 10], ['tri'])],
  },
  make: (t) => {
    const v = t.pick([1, 1, 2]),
      x = t.ri(2, v === 2 ? 5 : 8),
      m = v * x,
      a = m + t.ri(1, 6),
      A = a % 2 === m % 2 ? a : a + 1;
    if (t.chance(0.5) || (A * A - m * m) % 2) return vals('tri', [m % 2 ? m * 2 : A, v, (m * m) / 2], ['tri']);
    return vals('tri', [A, v, (A * A - m * m) / 2], ['trap']);
  },
  read: (v) => {
    const [a, sp, S] = v.f.map((f, i) => rNum(f, ['AB の長さ', 'P の速さ', '面積'][i], { pos: true, max: 100000 })),
      all = qdiv(qmul(a, a), Q(2));
    if (num(S) > num(all)) throw new UserError(`△ABC の面積は ${td(all)}cm² です。面積は、それ以下の数にしてください`);
    const what = rOpt(v, 0, ['tri', 'trap'] as const);
    if (what === 'trap' && num(S) === num(all)) throw new UserError('その面積になるのは、P が出発する前です。もう少し小さい数にしてください');
    return { a, v: sp, S, what };
  },
  text: (p) => `直角二等辺三角形を動く点：${p.what === 'tri' ? '△APQ' : '台形PBCQ'}が${td(p.S)}cm²`,
  ask: ({ a, v, S, what }) => `AB＝BC＝$${len(a, 'cm')}$、$∠B=90°$ の直角二等辺三角形 ABC がある。点 P は A を出発して、辺 AB 上を B まで秒速 $${nd(v)}$ cm で動く。P を通り BC に平行な直線と、辺 AC との交点を Q とする。${what === 'tri' ? '△APQ' : '台形 PBCQ'} の面積が $${sq(S, 'cm')}$ になるのは、出発してから何秒後？`,
  start: () => '面積がちょうどになる時間を求める',
  solve(p) {
    const { a, v, S, what } = p,
      s = new Story(),
      isT = what === 'tri',
      T = qdiv(a, v),
      t0 = num(T) * 0.55,
      F = (n: number, r?: Rt): Scene => triFig(p, n, r ? r.v : t0, r),
      e = nx(v),
      N = nd(S),
      half = qdiv(qmul(v, v), Q(2)),
      all = qdiv(qmul(a, a), Q(2)),
      eS = fx(half, 'x^2');
    s.draw(F(0), { desc: `点 P が下へ動くと、横の線 PQ もいっしょに下がって、だんだん長くなる`, tween: (u) => triFig(p, 0, t0 * u), ms: 2000 });
    s.let('出発してからの時間', '', {
      line: `出発してから $#a{x}$ 秒後とする`,
      fig: F(1),
      ng: [
        ['点 P の速さ', `秒速 $${nd(v)}$ cm と、もう分かっているよ`],
        ['面積', `$${sq(S, 'cm')}$ と、もう分かっているよ`],
        ['AB の長さ', `$${nd(a)}$ cm と、もう分かっているよ`],
      ],
    });
    s.put(name('AP の長さ', e), {
      label: 'AP の長さを x で表す',
      goal: 'P が動いた長さを、x の式で書く',
      desc: `秒速 $${nd(v)}$ cm で $x$ 秒動く`,
      fig: F(2),
      quiz: askE('$x$ 秒後の、AP の長さは？', e, [
        [`${nd(a)}-${e}`, 'それは、残りの PB の長さだよ'],
        [plus('x', v), '1秒ごとに同じ長さずつ進むから、かけ算だよ'],
        [`x^2`, '速さ×時間 で考えよう'],
      ]),
    });
    s.put(name('PQ の長さ', e), {
      label: 'PQ の長さを x で表す',
      goal: '小さい三角形 APQ の、もう1つの辺を書く',
      desc: '△APQ も直角二等辺三角形だから、PQ は AP と同じ長さ',
      fig: F(3),
      quiz: askE('$x$ 秒後の、PQ の長さは？', e, [
        [nd(a), 'それは、BC の長さだよ。PQ は、まだそこまで長くないね'],
        [`${nd(a)}-${e}`, 'それは、残りの PB の長さだよ'],
        [`[1/2]×${e}`, '△APQ の、2つの辺をくらべてみよう'],
      ]),
      why: why('なぜ、PQ は AP と等しいの？', '∠A は 45°、∠APQ は 90°。残りの角も **45°** で、2つの角が等しいから。', [{ play: [0.3, 0.6, 0.9].map((k) => triFig(p, 1, num(T) * k)), note: '大きさは変わっても、形はいつも直角二等辺三角形' }, { lines: ctr('180°-90°-45°=45°') }]),
    });
    s.put(isT ? name('△APQ', `[1/2]×${e}×${e}=${eS}`) : [name('△APQ', `[1/2]×${e}×${e}=${eS}`), name('台形PBCQ', `${nd(all)}-${eS}`)], {
      label: '面積を x で表す',
      goal: isT ? '底辺×高さ÷2 で、面積を書く' : '△ABC から、小さい三角形をひく',
      desc: isT ? '底辺が PQ、高さが AP' : `△ABC の面積 $[1/2]×${nd(a)}×${nd(a)}=${nd(all)}$ から、△APQ をひいた残り`,
      fig: F(4),
      quiz: askE(isT ? '△APQ の面積は、どれ？' : '台形 PBCQ の面積は、どれ？', isT ? eS : `${nd(all)}-${eS}`, [
        [isT ? nx(qmul(v, v), 'x^2') : `${nd(all)}-${nx(qmul(v, v), 'x^2')}`, '三角形の面積は、最後に $2$ でわるよ'],
        [isT ? `${nd(all)}-${eS}` : eS, isT ? 'それは、下に残った台形の面積だよ' : 'それは、上の小さい三角形の面積だよ'],
        [isT ? fx(qdiv(v, Q(2)), 'x') : `${nd(qmul(a, a))}-${eS}`, isT ? '底辺にも高さにも $x$ があるから、$x$ は2回かかるよ' : '△ABC の面積も、$2$ でわるよ'],
      ]),
      why: isT ? why('なぜ、x の2乗になるの？', '底辺ものび、高さものびる。**両方に x がある**から、かけると $x^2$。', [{ lines: ctr(`[1/2]×${e}×${e}=${eS}`) }, { text: '時間が2倍になると、面積は4倍になる。' }]) : why('台形の公式を、使わないの？', '使ってもよい。でも、**大きい三角形からひく**ほうが、式が短い。', [{ fig: F(4), note: 'だいだいの台形 ＝ △ABC − 上の小さい三角形' }]),
    });
    const L = isT ? eS : `${nd(all)}-${eS}`;
    s.equate(eq(L, N), {
      same: isT ? '△APQ の面積' : '台形の面積',
      desc: `面積が $${N}$ になるときをさがすので、＝ でむすぶ`,
      quiz: askQ(`${L}=${N}`, [
        [isT ? `${nd(all)}-${eS}=${N}` : `${eS}=${N}`, isT ? '左辺は、台形の面積になっているよ' : '左辺は、上の小さい三角形の面積になっているよ'],
        [`${L}=${nd(all)}`, `$${nd(all)}$ は、△ABC 全体の面積だよ`],
        [`${isT ? '' : `${nd(all)}-`}${nx(qmul(v, v), 'x^2')}=${N}`, '三角形の面積は、$2$ でわるよ'],
      ]),
      why: why('何と何が等しいの？', `$x$ で表した面積と、問題に書いてある面積。`, [{ fig: F(4), note: `だいだいの部分が、ちょうど $${N}$ cm² になる $x$ をさがす` }]),
    });
    const good = solvePick(s, new Quad(L, N), {
      what: '出発してからの時間',
      judge: (r) => {
        const ok = r.v > 1e-9 && r.v <= num(T) + 1e-9;
        return {
          ok,
          say: ok ? `$${r.mx}$ 秒後${approx(r.mx, r.v)}、P は辺 AB の上にいる` : `$${r.mx}$ は負の数。出発する前になってしまう`,
          hint: '「出発してから」の時間だよ。その時刻に、P は動いているかな？',
          fig: ok ? F(3, r) : sheet('0 秒より前は、まだ点 P が出発していない', [() => ({ els: beforeStart(r), h: 174 })]),
          ...(ok && r.rat ? { lines: isT ? [ctr(`[1/2]×${r.lin(v, 0)}×${r.lin(v, 0)}=${N}`)] : [ctr(`${nd(all)}-[1/2]×${r.lin(v, 0)}×${r.lin(v, 0)}=${N}`)] } : {}),
        };
      },
      why: whyPick(`$x$ は「出発してから」の時間。**0 より大きく、${td(T)} 以下**でないといけない。`, [{ text: `P は、$${nMx(T)}$ 秒で B に着いて止まる。` }]),
    });
    const g = good[0];
    s.answer(sec(g), {
      desc: '$x$ は、出発してからの時間だった',
      quiz: askAns(sec(g), [
        num(v) === 1 ? null : [`$${g.lin(v, 0)}$ cm`, 'それは、P が動いた長さ。きかれているのは時間だよ'],
        [`$${N}$ 秒後`, 'それは、面積の数だよ'],
        [`$${nMx(T)}$ 秒後`, 'それは、P が B に着く時間だよ'],
        /* 上の3つが答えと同じ数になって、えらぶものが少ないとき */
        (N === g.mx || num(v) === 1) && [`$-${g.mx}$ 秒後`, '負の数だと、出発する前になってしまうよ'],
      ]),
    });
    const m = qmul(S, Q(2));
    return s.done({ check: isT ? `正方形で考える。△APQ を2つ合わせると、1辺が AP の正方形になる。その面積は $${nd(m)}$ cm²。AP＝$${g.lin(v, 0)}$ cm を2乗した数と合う。` : `上の小さい三角形は $${nd(all)}-${N}=${nd(qsub(all, S))}$ cm²。2つ合わせた正方形は $${nd(qmul(qsub(all, S), Q(2)))}$ cm² で、AP＝$${g.lin(v, 0)}$ cm を2乗した数と合う。` });
  },
};
/** 時間の線：0 秒より左（出発する前）に、解がある */
function beforeStart(r: Rt): El[] {
  return [
    seg('tl', at(30, 90), at(300, 90), { w: 2, ends: '>', enter: 'none' }),
    seg('t0', at(170, 80), at(170, 100), { w: 2, enter: 'none' }),
    lab('t0t', 196, 116, '0 秒（出発）', { size: 13, enter: 'none' }),
    lab('t1t', 250, 74, '動いている', { size: 13, pen: 'c', enter: 'none' }),
    lab('t2t', 84, 116, 'まだ動いていない', { size: 13, pen: 'e' }),
    dotp('tx', at(90, 90), { pen: 'e', r: 6 }),
    lab('txt', 90, 68, `${shown(r.mx, r.v)} 秒`, { size: 15, pen: 'e', bold: true }),
    stamp(278, 150, false),
  ];
}

/* ---- line：直線の上の点 ---- */

interface Ln {
  m: Rat;
  n: Rat;
  S: Rat;
  what: 'rect' | 'tri';
}
/** st：0 はじめ、1 a、2 y 座標、3 面積。x0 は、P の x 座標（図の中の割合ではなく、ほんとうの値） */
export function lineFig(p: Ln, st: number, x0: number, r?: Rt, ok: boolean = true): Scene {
  const { m, n, S, what } = p,
    down = m.n < 0,
    xi = down ? -num(n) / num(m) : Math.abs(x0) * 1.55,
    ym = down ? num(n) : num(m) * xi + num(n);
  const left = r && !ok,
    X0 = left ? 170 : 74,
    Yb = 142,
    W = left ? 110 : 186,
    H = 108,
    kx = W / xi,
    ky = H / Math.max(ym, 1e-9);
  const px = (x: number, y: number): [number, number] => [X0 + x * kx, Yb - y * ky];
  const f = (x: number): number => num(m) * x + num(n);
  const pt = (q: [number, number]): readonly [number, number] => at(q[0], q[1]);
  const xl = left ? Math.max(-130 / kx, x0 * 1.15) : -16 / kx;
  const y0 = f(x0),
    PP = px(x0, y0),
    QQ = px(x0, 0),
    RR = px(0, y0),
    O = px(0, 0);
  const els: El[] = [
    seg('ax', at(left ? 30 : X0 - 34, Yb), at(X0 + W + 30, Yb), { w: 1.6, ends: '>', enter: 'none' }),
    seg('ay', at(X0, Yb + (left ? 24 : 16)), at(X0, Yb - H - 24), { w: 1.6, ends: '>', enter: 'none' }),
    lab('axn', X0 + W + 38, Yb, 'x', { size: 14, enter: 'none' }),
    lab('ayn', X0 + 12, Yb - H - 20, 'y', { size: 14, enter: 'none' }),
    lab('o', X0 - 9, Yb + 10, 'O', { size: 13.5, enter: 'none' }),
  ];
  const e1 = px(xl, f(xl)),
    e2 = down ? px(xi * 1.1, f(xi * 1.1)) : px(xi, f(xi));
  if (!left || y0 > -1e9) els.push(seg('ln', pt([e1[0], Math.min(e1[1], Yb + 22)]), pt(e2), { w: 2.4, enter: 'none' }));
  if (!left) {
    els.push(path('ar', what === 'rect' ? [O, QQ, PP, RR] : [O, QQ, PP], { pen: 'b', fill: st >= 3 ? 0.36 : 0.2, w: 1.8, enter: 'none' }));
    /* 横の長さ（x 座標）は青、たての長さ（y 座標）は緑。文字の色と同じ */
    if (st >= 1) els.push(seg('oq', pt(O), pt(QQ), { pen: 'a', w: 3.4, enter: 'none' }));
    if (st >= 2) els.push(seg('pq', pt(PP), pt(QQ), { pen: 'c', w: 3.4, enter: 'none' }));
    els.push(dotp('P', pt(PP), { pen: 'a', r: 5.5, enter: 'none' }), lab('nP', PP[0] + (down ? 13 : -9), PP[1] - 11, 'P', { size: 15, pen: 'a', bold: true, enter: 'none' }), lab('nQ', QQ[0] + 9, Yb + 12, 'Q', { size: 13, enter: 'none' }));
    if (what === 'rect') els.push(lab('nR', RR[0] - 11, RR[1] - 4, 'R', { size: 13, enter: 'none' }));
    const xt = r ? shown(r.mx, r.v) : 'a',
      yt = r ? shown(r.lin(m, n), y0) : plus(nx(m, 'a'), n);
    if (st >= 1) els.push(lab('xt', (O[0] + QQ[0]) / 2, QQ[0] - O[0] < 44 ? Yb + 27 : Yb + 13, xt, { size: 14.5, pen: 'a', bold: true }));
    if (st >= 2) {
      /* PQ のすぐ右。直線が下がってくる図では、直線にかからないように、x 軸の近くに書く。それでも入らなければ、直線の右側へ */
      const wt = [...yt.replace(/["'[\]{}]/g, '')].reduce((t, ch) => t + (/[+\-=]/.test(ch) ? 0.95 : ch > '\u2e80' ? 1 : 0.55), 0) * 14.5,
        hy = Yb - PP[1],
        ly = down ? Yb - 14 : PP[1] + hy / 2,
        /* 文字の上のはしの高さで、直線がどこを通るか */
        lx = down ? QQ[0] + (X0 + W - QQ[0]) * Math.max(0, 1 - 24 / Math.max(hy, 24)) : 1e9;
      const fits = QQ[0] + 9 + wt < lx;
      els.push(fits ? lab('yt', QQ[0] + 9, ly, yt, { size: 14.5, pen: 'c', bold: true, anchor: 'l' }) : hy < 34 ? lab('yt', PP[0] + 25, Math.min(PP[1] - 13, Yb - 26), yt, { size: 14.5, pen: 'c', bold: true, anchor: 'l' }) : lab('yt', PP[0] + (X0 + W - PP[0]) / 2 + 12, PP[1] + hy / 2 - 6, yt, { size: 14.5, pen: 'c', bold: true, anchor: 'l' }));
    }
    if (QQ[0] - O[0] > 40) els.push(lab('S', what === 'rect' ? (O[0] + QQ[0]) / 2 : O[0] + (QQ[0] - O[0]) * 0.66, what === 'rect' ? (PP[1] + Yb) / 2 : Yb - (Yb - PP[1]) * 0.3, nd(S), { size: 15, pen: 'b', bold: true, enter: 'none' }));
  } else {
    els.push(dotp('P', pt([PP[0], Math.min(PP[1], Yb + 20)]), { pen: 'e', r: 5.5 }), seg('pg', pt([PP[0], Math.min(PP[1], Yb + 20)]), pt(QQ), { pen: 'e', dash: true }), lab('nP', PP[0] + (down ? 13 : -13), Math.min(PP[1], Yb + 20) - 8, 'P', { size: 15, pen: 'e', bold: true }));
    els.push(lab('xt', PP[0], PP[1] > Yb - 4 ? Yb - 34 : Yb + 13, shown(r!.mx, r!.v), { size: 14, pen: 'e', bold: true }));
  }
  if (r) els.push(stamp(290, 22, ok));
  return sheet(`直線 y=${nx(m).replace('-', '−')}+${td(n)} の上の点 P と、軸でかこまれた${what === 'rect' ? '長方形' : '三角形'}。面積は${td(S)}${['', '。P の x 座標が a', '。P の y 座標が a の式で書いてある', '。面積の式ができる'][st]}${r ? (ok ? '。解を入れると合う' : '。解を入れると、P が y 軸の左になる') : ''}`, [() => ({ els, h: 176 })]);
}
export const line: Word<Ln> = {
  kind: {
    k: 'line',
    name: '直線の上の点',
    group: '動く点',
    sub: '座標と、長方形の面積',
    form: '直線 y＝{0}x＋{1} の上に点 P がある。\nx 座標も y 座標も正。\nP から x 軸、y 軸にひいた垂線と\n軸でできる{a}の面積は {2} 。\nP の座標は？',
    f: [
      { name: '傾き', ops: '-.', size: 's' },
      { name: '切片', ops: '.', size: 's' },
      { name: '面積', ops: '.', size: 'm' },
    ],
    o: [
      {
        name: '図形',
        items: [
          { v: 'rect', t: '長方形OQPR' },
          { v: 'tri', t: '△OQP' },
        ],
      },
    ],
    ex: [vals('line', [-1, 8, 15], ['rect']), vals('line', [1, 4, 21], ['rect']), vals('line', [-2, 12, 8], ['tri'])],
    note: 'Q は、P から x 軸にひいた垂線の足、R は y 軸のほう',
  },
  make: (t) => {
    const tr = t.chance(0.3);
    if (t.chance(0.65)) {
      const k = t.pick([1, 1, 2]),
        x = t.ri(2, 5),
        y = t.ri(x + 1, 8);
      const S = k * x * y;
      return vals('line', [-k, k * (x + y), tr && S % 2 === 0 ? S / 2 : S], [tr && S % 2 === 0 ? 'tri' : 'rect']);
    }
    const m = t.pick([1, 1, 2]),
      n = t.ri(2, 7),
      x = t.ri(2, 6),
      S = x * (m * x + n);
    return vals('line', [m, n, tr && S % 2 === 0 ? S / 2 : S], [tr && S % 2 === 0 ? 'tri' : 'rect']);
  },
  read: (v) => ({ m: rNum(v.f[0], '傾き', { nz: true, min: -1000, max: 1000 }), n: rNum(v.f[1], '切片', { pos: true, max: 10000 }), S: rNum(v.f[2], '面積', { pos: true, max: 1000000 }), what: rOpt(v, 0, ['rect', 'tri'] as const) }),
  text: (p) => `直線 y=${nx(p.m).replace('-', '−')}+${td(p.n)} の上の点と、面積${td(p.S)}の${p.what === 'rect' ? '長方形' : '三角形'}`,
  ask: ({ m, n, S, what }) => `直線 $y=${plus(nx(m), n)}$ の上に、$x$ 座標も $y$ 座標も正の数である点 P がある。P から $x$ 軸に垂線 PQ${what === 'rect' ? '、$y$ 軸に垂線 PR ' : ' '}をひくと、${what === 'rect' ? '長方形 OQPR' : '△OQP'} の面積が $${nd(S)}$ になった。点 P の座標を${m.n < 0 ? 'すべて' : ''}求めよう。`,
  start: () => '点 P の座標を求める',
  solve(p) {
    const { m, n, S, what } = p,
      s = new Story(),
      isR = what === 'rect',
      eY = plus(nx(m, 'a'), n),
      N = nd(S),
      L = isR ? `a(${eY})` : `[1/2]a(${eY})`,
      Qd = new Quad(L, N, { v: 'a' }),
      down = m.n < 0,
      xi = down ? -num(n) / num(m) : 1,
      x0 = down ? xi * 0.42 : 1,
      F = (st: number, r?: Rt, ok?: boolean): Scene => lineFig(p, st, r ? r.v : x0, r, ok);
    s.draw(down ? lineFig(p, 0, x0) : F(0), {
      desc: `点 P が直線の上を動くと、${isR ? '長方形' : '三角形'}の形が変わる。面積が $${N}$ になる所をさがす`,
      ...(down ? { tween: (u: number) => lineFig(p, 0, xi * (0.12 + 0.3 * soft(u))), ms: 1800 } : {}),
    });
    s.let('P の x 座標', '', {
      v: 'a',
      line: '点 P の $x$ 座標を $#a{a}$ とする',
      fig: F(1),
      quiz: choose('何を $a$ とする？', '点 P の $x$ 座標', [
        [isR ? '長方形の面積' : '三角形の面積', `$${N}$ と、もう分かっているよ`],
        ['直線の傾き', `$${nd(m)}$ と、もう分かっているよ`],
        ['直線の切片', `$${nd(n)}$ と、もう分かっているよ`],
      ]),
      why: why('なぜ、x ではなく a を使うの？', '$x$ は、直線の式の中で「**いろいろに変わる数**」として使っているから。', [{ text: 'P という1つの点の座標には、べつの文字 $a$ を使うと、こんがらからない。' }]),
    });
    s.put(name('P の y 座標', eY), {
      label: 'P の y 座標を a で表す',
      goal: '直線の式を使って、高さを書く',
      desc: `P は直線の上の点だから、$y=${plus(nx(m), n)}$ の $x$ に $a$ を入れる`,
      fig: F(2),
      quiz: askE('点 P の $y$ 座標は、どれ？', eY, [
        [nx(m, 'a'), `切片の $${nd(n)}$ も、わすれずに`],
        [plus('a', n), `傾きは $${nd(m)}$ だよ`],
        ['a', '$x$ 座標と $y$ 座標は、ちがう数だよ'],
        [nd(n), 'それは切片。$x$ 座標が $0$ のときの、$y$ 座標だよ'],
      ]),
      why: why('なぜ、直線の式に入れるの？', '直線は、**式に合う点の集まり**だから。直線の上の点なら、かならず式に合う。', [{ lines: ctr(`x=1 → y=${plus(nx(m, '×1').replace(/^×/, '').replace(/^-×/, '-'), n)}`), note: `$x$ が決まると、$y$ も1つに決まる。$1$ の所が $a$ になっただけ` }]),
    });
    s.equate(eq(L, N), {
      same: isR ? '長方形の面積' : '三角形の面積',
      desc: isR ? `よこ OQ が $a$、たて PQ が $${eY}$。かけると $${N}$` : `底辺 OQ が $a$、高さ PQ が $${eY}$。かけて $2$ でわると $${N}$`,
      fig: F(3),
      quiz: askQ(`${L}=${N}`, [
        [isR ? `[1/2]a(${eY})=${N}` : `a(${eY})=${N}`, isR ? '長方形だから、$2$ でわらなくてよいよ' : '三角形だから、$2$ でわるよ'],
        [`a+(${eY})=${N}`, '面積は、かけ算だよ'],
        [`a^2=${N}`, 'たての長さは、P の $y$ 座標だよ'],
        [`${eY}=${N}`, 'それは、たての長さだけだよ'],
      ]),
      why: why('座標が、そのまま辺の長さになるの？', 'P の $x$ 座標は「$y$ 軸からの長さ」、$y$ 座標は「$x$ 軸からの長さ」。**どちらも正の数**だから、そのまま長さになる。', [{ fig: F(3), note: '青が $x$ 座標、緑が $y$ 座標' }]),
    });
    const good = solvePick(s, Qd, {
      v: 'a',
      what: 'P の $x$ 座標',
      judge: (r) => {
        const y = num(m) * r.v + num(n),
          ok = r.v > 1e-9 && y > 1e-9,
          my = r.lin(m, n);
        return {
          ok,
          say: ok ? `$y$ 座標は $${my}$。どちらも正の数なので、図のとおりの場所にある` : r.v <= 0 ? `$x$ 座標が負の数。P が $y$ 軸の左に行ってしまう` : `$y$ 座標が $${my}$。P が $x$ 軸の下に行ってしまう`,
          hint: '問題には「$x$ 座標も $y$ 座標も正の数」と書いてあるよ',
          fig: F(2, r, ok),
          ...(ok && r.rat ? { lines: [ctr(`${isR ? '' : '[1/2]×'}${r.mx}×${my}=${N}`)] } : {}),
        };
      },
      why: down ? why('P の場所が、2つあるの？', '直線の上を右へ動くと、よこは長く、たては短くなる。だから、**同じ面積になる所が2つ**できる。', [{ play: [0.2, 0.5, 0.8].map((k) => lineFig(p, 0, xi * k)), note: '細長い形・正方形に近い形・平たい形、と変わっていく' }], '1つ見つけて安心しない。もう1つも、範囲に入っているか確かめる。') : whyPick('問題に「**x 座標も y 座標も正の数**」と書いてあるから、$y$ 軸より右の点だけが答えになる。', [{ text: '$a$ が負の数だと、$a$ をそのまま辺の長さにすることはできない。' }]),
      both: 'もう1つの解でも、P の場所を図で見てみよう。直線の、どのあたりかな？',
    });
    if (!good.length) return s.none(`面積が${td(S)}になる点は無い`, { desc: 'P をどこに動かしても、その面積にはならない', check: down ? `面積がいちばん大きくなるのは、P がまん中（$x$ 座標が $${nMx(qdiv(n, qmul(m, Q(-2))))}$）のとき。そのときの面積は $${nd(qdiv(qmul(n, n), qmul(m, Q(isR ? -4 : -8))))}$ で、$${N}$ より小さい。` : `$x$ 座標が正の数の所では、面積はちょうど $${N}$ にならない。` });
    const co = (r: Rt): string => `$P(${r.mx}, ${r.lin(m, n)})$`,
      ans = good.map(co).join('、'),
      g = good[0];
    s.answer(ans, {
      desc: good.length === 2 ? 'どちらの点も、問題に合う' : `$y$ 座標は $${plus(m.n === m.d ? g.mx : `${nd(m)}×${/[+-]/.test(g.mx) ? `(${g.mx})` : g.mx}`, n)}=${g.lin(m, n)}$`,
      quiz: askAns(ans, [
        good.length === 2 ? [co(good[0]), 'もう1つの点も、問題に合ったよ'] : [`$P(${g.lin(m, n)}, ${g.mx})$`, '座標は、($x$ 座標, $y$ 座標) の順に書くよ'],
        good.length === 2 ? [co(good[1]), 'もう1つの点も、問題に合ったよ'] : [`$a=${g.mx}$`, 'きかれているのは、座標だよ。$y$ 座標も出そう'],
        good.length === 2 ? [`$P(${good[0].mx}, ${good[1].mx})$`, 'それは、2つの $x$ 座標をならべたものだよ'] : [`$P(${g.mx}, 0)$`, 'それは、点 Q の座標だよ。P は、直線の上の点だね'],
      ]),
    });
    return s.done({ check: g.rat ? `グラフの式で確かめる。$x=${g.mx}$ を $y=${plus(nx(m), n)}$ に入れると $y=${g.lin(m, n)}$。${isR ? `よこ×たては $${g.mx}×${g.lin(m, n)}=${N}$` : `長方形にすると $${g.mx}×${g.lin(m, n)}=${nd(qmul(S, Q(2)))}$、その半分が $${N}$`}。` : `およその数で確かめる。$x$ 座標が約 $${r1(g.v)}$ なら、$y$ 座標は約 $${r1(num(m) * g.v + num(n))}$。面積は、およそ $${N}$。` });
  },
};
