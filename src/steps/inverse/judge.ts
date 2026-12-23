/* 表を見て、比例・反比例・どちらでもない を見分ける（judge）。
 * 図は、上に表（x・y・x×y・y÷x の段が、調べるたびにふえる）、下に座標平面。
 * 見分けたあとで点を落とし、曲線・直線・どちらでもない、の3つのちがいを、形でも見る。 */
import { Q, qdiv, qeq, qmul, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { paper, table, type Cell } from '../../figure/chart.ts';
import { Board, clearScale, isScaleNum } from '../../figure/funcfig.ts';
import { fitPlane } from '../../figure/planefit.ts';
import { dotp, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import type { Why } from '../../kit/theme.ts';
import { vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import { coefMx, nMx, pMx, qnum } from '../../math/num.ts';
import { alt, flat, formQuiz, inv, invMx, invPen, invPlane, isDec, ptMx, slash, whyConst, whyNotSum, whySmooth, type Mod } from './core.ts';
import { readRows } from './mean.ts';
import { whyProp } from './places.ts';

type Rel = 'inv' | 'prop' | 'none';
interface Judge {
  k: 'judge';
  xs: Rat[];
  ys: Rat[];
  dec: boolean;
  rel: Rel;
  a: Rat;
}
const NAME: Record<Rel, string> = { inv: '反比例', prop: '比例', none: 'どちらでもない' };

/** 比例と反比例の見くらべ（図2つ） */
export function whyCompare(): Why {
  const g = fitPlane([[-6, -6], [6, 6]], { h: 180 });
  return why('比例と反比例の、いちばんのちがいは？', '比例は $y÷x$（**商**）が一定、反比例は $x×y$（**積**）が一定。一定になるその数が、比例定数。', [
    { fig: g.scene([...g.line('f', 2 / 3, 0), dotp('p', [3, 2], { pen: 'a', r: 5 }), dotp('q', [6, 4], { pen: 'a', r: 5 })], '比例のグラフは、原点を通る直線'), note: '**比例** $y=ax$ … $x$ が2倍なら $y$ も2倍。グラフは**原点を通る直線**' },
    { fig: g.scene([...g.hyper('f', 6), dotp('p', [2, 3], { pen: 'a', r: 5 }), dotp('q', [4, 1.5], { pen: 'a', r: 5 })], '反比例のグラフは、2つの曲線'), note: '**反比例** $y=[a/x]$ … $x$ が2倍なら $y$ は半分。グラフは**双曲線**' },
  ], '「増えたら比例、減ったら反比例」ではない。比例定数が負の数なら、比例でも $y$ は減るよ。');
}
/** 商を調べるわけ */
function whyQuo(): Why {
  const xs = [1, 2, 3].map((x) => Q(x)),
    f = (id: string, ys: Rat[]): Scene => {
      const T = table(id, [[{ v: 'x' }, ...xs.map((x) => nMx(x))], [{ v: 'y' }, ...ys.map((y) => nMx(y))], [{ v: 'y÷x', bold: true }, ...ys.map((y, i): Cell => ({ v: slash(nMx(qdiv(y, xs[i]))), bold: true, pen: id === 'p' ? 'd' : 'e' }))]], { head: 'col', rowH: 28 });
      return paper(T.els, T.h, id === 'p' ? 'y＝3x の表。y÷x は、いつも 3' : 'y＝6÷x の表。y÷x は、同じにならない');
    };
  return why('なぜ、わり算で比例が分かるの？', '比例の式 $y=ax$ の両辺を $x$ でわると、$y÷x=a$。だから、比例なら、**$y÷x$ がいつも同じ数**になる。', [
    { fig: f('p', xs.map((x) => qmul(x, Q(3)))), note: '$y=3x$（比例）… どの列も $y÷x=3$' },
    { fig: f('q', xs.map((x) => qdiv(Q(6), x))), note: '$y=[6/x]$（反比例）… $y÷x$ は、列によってちがう' },
  ], '$x÷y$ ではなく、$y÷x$。$y$ が $x$ の何倍かを見ているよ。');
}
function solveJudge(p: Judge): ReturnType<Mod<Judge>['solve']> {
  const { xs, ys, rel, a, dec } = p,
    b = steps(),
    n = xs.length;
  const N = (q: Rat): string => nMx(q, dec),
    P = (q: Rat): string => pMx(q, dec);
  const prod = xs.map((x, i) => qmul(x, ys[i])),
    quo = xs.map((x, i) => (x.n ? qdiv(ys[i], x) : null));
  const badP = prod.findIndex((q) => !qeq(q, prod[0])),
    q0 = quo.findIndex((q) => q),
    badQ = quo.findIndex((q, i) => (q ? !qeq(q, quo[q0]!) : ys[i].n !== 0));
  /* 座標平面：正の数だけの表なら、右上だけを見せる */
  const pts = xs.map((x, i): P2 => [qnum(x), qnum(ys[i])]),
    plus = pts.every(([x, y]) => x >= 0 && y >= 0),
    /* 下を少しあける（目もりの数が、図の下のふちの線に重ならないように） */
    g = plus ? fitPlane([...pts, [0, -0.16 * Math.max(4, ...pts.map((q) => q[1]))]], { least: 4, leastY: 4 }) : invPlane(pts, { least: 6, leastY: 6 });
  const RH = 25,
    top = 4 + RH * 4 + 8,
    B = new Board(g, { x: 26, y: top + 12, w: 282, h: 138 });
  const H = top + 12 + 138 + 14;
  /* どちらでもないとき：1つの点を通る直線と双曲線を、うすくかく。ほかの点がのらないので「どちらでもない」が目で分かる */
  const i1 = rel === 'none' ? xs.findIndex((x, i) => x.n !== 0 && ys[i].n !== 0) : -1;
  const ghost = (): El[] => (i1 < 0 ? [] : [...g.line('f', qnum(qdiv(ys[i1], xs[i1])), 0, { pen: 'g', dash: true }), ...g.hyper('h', qnum(prod[i1]), { pen: 'g', dash: true }).filter((e) => !plus || e.id === 'h-p')]);
  const fig = (o: { prod?: boolean; quo?: boolean; dots?: boolean; line?: boolean; col?: number; alt: string }): Scene => {
    const row = (head: string, qs: readonly (Rat | null)[], bad: number, on: boolean): (string | Cell)[] => (on ? [{ v: head, bold: true }, ...qs.map((q): Cell => ({ v: q ? slash(N(q)) : '×', bold: true, pen: bad < 0 ? 'd' : 'e', ...(bad < 0 ? { fill: 'd' as Pen } : {}) }))] : ['', ...qs.map(() => '')]);
    const plain = (head: string, qs: readonly Rat[]): (string | Cell)[] => [{ v: head }, ...qs.map((q, i): Cell => ({ v: slash(N(q)), ...(i === o.col ? { fill: 'b' as Pen } : {}) }))];
    const rows = [plain('x', xs), plain('y', ys), ...(o.prod ? [row('x×y', prod, badP, true)] : []), ...(o.quo ? [row('y÷x', quo, badQ, true)] : [])];
    const T = table('jt', rows, { head: 'col', rowH: RH, y: 4, cols: [1.25, ...xs.map(() => 1)], size: n > 5 ? 13 : 14 });
    const els: El[] = [];
    if (o.line && rel === 'inv') els.push(...g.hyper('f', qnum(a)));
    if (o.line && rel === 'prop') els.push(...g.line('f', qnum(a), 0));
    if (o.line) els.push(...ghost());
    /* 点は、表の y のますの中で待っていて、そこから落ちる */
    const dots = pts.map((q, i): El => (o.dots ? dotp(`jd${i}`, B.at(q), { pen: rel === 'none' ? 'e' : 'a', r: 4.8 }) : dotp(`jd${i}`, [T.mid(1, i + 1)[0], -T.mid(1, i + 1)[1]], { pen: 'a', r: 4.8, o: 0, enter: 'none' })));
    return paper(clearScale([...B.base(), ...B.put(els), ...T.els.filter((e) => e.k !== 'txt' || e.v), ...dots]), H, o.alt, isScaleNum);
  };
  b.start([say('$x$ と $y$ の関係を、**表の数**で見分ける')], {
    label: '問題の表',
    goal: '比例か、反比例か、どちらでもないかを決める',
    desc: '「増えているか、減っているか」だけでは決められない。計算して調べる',
    fig: fig({ alt: `x は ${xs.map((x) => alt(N(x))).join('、')}、y は ${ys.map((y) => alt(N(y))).join('、')} の表` }),
  });
  const show = (i: number): string => `#b{${P(xs[i])}}×#c{${P(ys[i])}}=${N(prod[i])}`;
  const two = badP < 0 ? [0, 1] : [0, badP];
  b.add(two.map((i) => ctr(show(i))), {
    label: '積 x×y を調べる',
    goal: '反比例かどうかを、$x×y$ で調べる',
    desc: badP < 0 ? `ほかの列も、ぜんぶ $#d{${N(prod[0])}}$。積が**いつも同じ**` : `$${N(prod[0])}$ と $${N(prod[badP])}$ がある。積は**同じにならない** → 反比例ではない`,
    fig: fig({ prod: true, alt: `x×y は ${prod.map((q) => alt(N(q))).join('、')}` }),
    fresh: true,
    why: whyNotSum(),
    quiz: choose('反比例かどうかは、何を調べれば分かる？', '$x×y$ が、いつも同じか', [
      ['$x$ が増えると、$y$ が減るか', '減っていても、反比例でないものがあるよ'],
      ['$y÷x$ が、いつも同じか', 'それが同じになるのは、比例のときだよ'],
      ['$x+y$ が、いつも同じか', '反比例の式 $y=[a/x]$ から、$a$ を求める計算を考えよう'],
    ]),
  });
  if (rel !== 'inv') {
    const ok = quo.map((q, i) => (q ? i : -1)).filter((i) => i >= 0),
      t2 = badQ >= 0 && quo[badQ] ? [ok[0], badQ] : ok.slice(0, 2);
    b.add(t2.map((i) => ctr(`#c{${P(ys[i])}}÷#b{${P(xs[i])}}=${N(quo[i]!)}`)), {
      label: '商 y÷x を調べる',
      goal: '比例かどうかを、$y÷x$ で調べる',
      desc: badQ < 0 ? `ほかの列も、ぜんぶ $#d{${N(a)}}$。商が**いつも同じ**${quo.includes(null) ? '（$x=0$ の列は、$y$ も $0$ なのでよい）' : ''}` : quo[badQ] ? `$${N(quo[t2[0]]!)}$ と $${N(quo[badQ]!)}$ がある。商も**同じにならない** → 比例でもない` : '商は同じでも、$x=0$ のときに $y$ が $0$ でない → 比例でもない',
      fig: fig({ prod: true, quo: true, alt: `y÷x は ${quo.map((q) => (q ? alt(N(q)) : 'なし')).join('、')}` }),
      fresh: true,
      why: whyQuo(),
      quiz: chooseVal(`$x=${N(xs[t2[1]])}$ の列の $y÷x$ は？`, `$${N(quo[t2[1]]!)}$`, [
        [`$${N(prod[t2[1]])}$`, 'それは積のほう。今度は、わり算だよ'],
        ys[t2[1]].n !== 0 && [`$${N(qdiv(xs[t2[1]], ys[t2[1]]))}$`, 'わる向きが逆だよ。$y$ を $x$ でわろう'],
        [`$${N(Q(ys[t2[1]].n * xs[t2[1]].d - xs[t2[1]].n * ys[t2[1]].d, xs[t2[1]].d * ys[t2[1]].d))}$`, 'ひき算ではなく、わり算だよ'],
      ]),
    });
  }
  const form = rel === 'inv' ? invMx(inv(a, dec)) : coefMx(a, 'x', true, dec);
  b.add(say(rel === 'none' ? '積も商も、同じにならない → **どちらでもない**' : `${rel === 'inv' ? '積' : '商'}がいつも $#d{${N(a)}}$ → **${NAME[rel]}**`), {
    label: '見分ける',
    goal: '積と商のどちらが同じだったかで決める',
    desc: rel === 'none' ? '1つの列でも合わなければ、比例とも反比例ともいえない' : `一定の数 $#d{${N(a)}}$ が、比例定数になる`,
    fresh: true,
    ...(rel === 'none' ? {} : { why: rel === 'inv' ? whyConst(inv(a, dec)) : whyProp() }),
    quiz: choose('$y$ と $x$ の関係は、どれ？', NAME[rel], (['inv', 'prop', 'none'] as const).filter((r) => r !== rel).map((r) => [NAME[r], r === 'inv' ? '表の $x×y$ の段は、同じ数がならんでいるかな' : r === 'prop' ? '同じ数がならんだのは、$x×y$ の段かな。$y÷x$ の段かな' : '同じ数がならんでいる段は、無いかな'] as [string, string])),
  });
  if (rel === 'inv') b.add(eq('y', invPen(inv(a, dec))), { label: '式に書く', goal: '比例定数を、式に入れる', desc: `$a=#d{${N(a)}}$ を $y=[a/x]$ に入れる`, fresh: true, quiz: formQuiz(inv(a, dec), '$y$ を $x$ の式で表すと、どれ？') });
  if (rel === 'prop') b.add(eq('y', qeq(a, Q(1)) ? 'x' : `#d{${coefMx(a, '', true, dec) || N(a)}}x`), { label: '式に書く', goal: '比例定数を、式に入れる', desc: `$a=#d{${N(a)}}$ を $y=ax$ に入れる`, fresh: true, quiz: chooseVal('$y$ を $x$ の式で表すと、どれ？', `$y=${form}$`, [[`$y=${invMx(inv(a, dec))}$`, 'それは反比例の式だよ'], [`$y=x${a.n < 0 ? N(a) : `+${N(a)}`}$`, 'たすのではなく、かける形にするよ'], a.n !== a.d && [`$y=[x/${N(a)}]$`, '$y÷x$ が $a$ だから、$y$ は $x$ の $a$ 倍だよ']]) });
  b.add(say(rel === 'inv' ? '点は、**双曲線**の上にならぶ' : rel === 'prop' ? '点は、**原点を通る直線**の上にならぶ' : '点は、双曲線の上にも、原点を通る直線の上にも**ならばない**'), {
    label: 'グラフでも見る',
    goal: '見分けた答えを、点のならび方でたしかめる',
    desc: rel === 'none' ? i1 < 0 ? '表の列を点にした。どちらのグラフの形でもない' : `灰色は、点 $${ptMx(xs[i1], ys[i1], dec)}$ を通る比例と反比例のグラフ。ぜんぶの点を通るものは無い` : '表の列を点にして、式のグラフを重ねた',
    fig: fig({ prod: true, quo: rel !== 'inv', dots: true, line: true, alt: rel === 'inv' ? '点が、双曲線の上にならんでいる' : rel === 'prop' ? '点が、原点を通る直線の上にならんでいる' : '点は、原点を通る直線にも双曲線にもならない' }),
    fresh: true,
    why: rel === 'inv' ? whySmooth(inv(a, dec)) : whyCompare(),
    ...(rel === 'none' ? {} : { quiz: choose('この関係のグラフは、どんな形？', rel === 'inv' ? '双曲線' : '原点を通る直線', [[rel === 'inv' ? '原点を通る直線' : '双曲線', 'それは、もう一方のグラフの形だよ'], rel === 'inv' ? ['右下がりの直線', '$y$ の減り方は、いつも同じ大きさかな'] : ['原点を通らない直線', '$x=0$ のとき、$y$ はいくつになるかな']]) }),
  });
  const last = n - 1;
  return b.done({
    answer: rel === 'none' ? '比例でも反比例でも**ない**（どちらでもない）' : `**${NAME[rel]}**する。式は $y=${form}$`,
    check:
      rel === 'inv'
        ? `式に $x=${N(xs[last])}$ を入れると、$y=${N(a)}÷${P(xs[last])}=${N(ys[last])}$。表と同じ！`
        : rel === 'prop'
          ? `式に $x=${N(xs[last])}$ を入れると、$y=${N(a)}×${P(xs[last])}=${N(ys[last])}$。表と同じ！`
          : xs.some((x) => !x.n)
            ? '反比例なら、$x=0$ のときの値は無いはず。比例なら、$y÷x$ がどの列も同じで、$x=0$ のとき $y=0$ のはず。どちらにも合わない！'
            : ys.some((y) => !y.n)
              ? '反比例なら、$y$ が $0$ になることはない。比例なら、$y=0$ になるのは $x=0$ のときだけ。どちらにも合わない！'
              : `もし反比例なら、$x=${N(xs[badP])}$ の列の積も $${N(prod[0])}$ のはず。表では $${N(prod[badP])}$ だから、ちがう！`,
    doneGoal: '見分けられた！',
  });
}
export const judgeMod: Mod<Judge> = {
  kind: {
    k: 'judge',
    name: '表を見て見分ける',
    group: '変域と見分け方',
    sub: '比例・反比例・どちらでもない',
    form: '$x$ の段 {0}\n$y$ の段 {1}',
    f: [
      { name: 'x の段', keys: [',', 'frac'], ops: '-.', size: 'full' },
      { name: 'y の段', keys: [',', 'frac'], ops: '-.', size: 'full' },
    ],
    ex: [vals('judge', ['1,2,3,4', '24,12,8,6']), vals('judge', ['1,2,3,4', '9,8,7,6']), vals('judge', ['1,2,3,4', '-3,-6,-9,-12']), vals('judge', ['-6,-3,3,6', '3,6,-6,-3']), vals('judge', ['0,2,4,6', '1,5,9,13'])],
    note: '数は「,」でくぎる。$x$ と $y$ の数を、同じ個数にする',
  },
  read(v) {
    const { xs, ys } = readRows(v.f[0], v.f[1], 3),
      dec = isDec(v.f[0], v.f[1]);
    if (ys.every((y) => !y.n)) throw new UserError('y がぜんぶ 0 です。0 でない数を入れてください');
    if (xs.filter((x) => x.n).length < 2) throw new UserError('x に、0 でない数を2つ以上入れてください');
    const ps = xs.map((x, i) => qmul(x, ys[i])),
      i0 = xs.findIndex((x) => x.n !== 0),
      q = qdiv(ys[i0], xs[i0]);
    if (xs.some((x, i) => x.n && qdiv(ys[i], x).d > 60)) throw new UserError('y÷x が、こまかい分数になります。もう少しきりのよい数にしてください');
    if (ps[0].n && ps.every((r) => qeq(r, ps[0]))) return { k: 'judge', xs, ys, dec, rel: 'inv', a: ps[0] };
    if (q.n && xs.every((x, i) => qeq(qmul(q, x), ys[i]))) return { k: 'judge', xs, ys, dec, rel: 'prop', a: q };
    return { k: 'judge', xs, ys, dec, rel: 'none', a: Q(0) };
  },
  text: (p) => `x が ${p.xs.slice(0, 4).map((x) => flat(nMx(x, p.dec))).join('、')} の表は、比例？反比例？`,
  ask: (p) => ({ text: '下の表で、$y$ は $x$ に比例するかな。反比例するかな。それとも、どちらでもないかな。比例か反比例なら、式も答えよう。', lines: [ctr(`x" … "${p.xs.map((q) => nMx(q, p.dec)).join('", "')}`), ctr(`y" … "${p.ys.map((q) => nMx(q, p.dec)).join('", "')}`)] }),
  start: () => '比例か、反比例か、どちらでもないかを決める',
  solve: solveJudge,
};
