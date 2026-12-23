/* いろいろな問題。 tank 水そうに水を入れる・ぬく（同じ量になる時間）   clock 時計の長針と短針 */
import { Q, qabs, qadd, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { LinEq } from '../../kit/algebra.ts';
import { choose, why } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { Story, asDecimal, askEq, askExp, askSame, name, whyFit } from '../../kit/story.ts';
import { rInt, rNum, rOpt, vals } from '../../kit/vals.ts';
import { PW, StepTable, at, bars, cups, sheet, type Block, type Cup } from '../../figure/story.ts';
import { arc, circ, dotp, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { cx } from './rate.ts';
import { minutes } from './speed.ts';
import { mixed, nd, num as val, td, nx, type Word } from './word.ts';

/* ---- tank：水そうに水を入れる・ぬく ---- */

/** 符号をとった数（毎分 3 L ずつぬく、の 3） */
const ab = (r: Rat): string => nd(qabs(r));

interface Tank {
  a0: Rat;
  /** 1分ごとの変わり方。入れるなら正、ぬくなら負 */
  ra: Rat;
  b0: Rat;
  rb: Rat;
}
export const tank: Word<Tank> = {
  kind: {
    k: 'tank',
    name: '水を入れる・ぬく',
    group: '速さ・時間・道のり',
    sub: '2つの水そうが同じ量になる時間',
    form: '水そう A には {0} L 入っていて、\n毎分 {1} L ずつ{a}。\n水そう B には {2} L 入っていて、\n毎分 {3} L ずつ{b}。\n同じ量になるのは、何分後？',
    f: [
      { name: 'A のはじめの水の量', ops: '.', size: 's' },
      { name: 'A の1分ごとの量', ops: '.', size: 's' },
      { name: 'B のはじめの水の量', ops: '.', size: 's' },
      { name: 'B の1分ごとの量', ops: '.', size: 's' },
    ],
    o: [
      { name: 'A の水', items: [{ v: 'in', t: '入れる' }, { v: 'out', t: 'ぬく' }] },
      { name: 'B の水', items: [{ v: 'in', t: '入れる' }, { v: 'out', t: 'ぬく' }] },
    ],
    ex: [vals('tank', [40, 3, 10, 5], ['in', 'in']), vals('tank', [120, 6, 30, 3], ['out', 'in']), vals('tank', [150, 8, 100, 3], ['out', 'out'])],
  },
  make: (t) =>
    until(() => {
      const mode = t.pick(['ii', 'oi', 'oi', 'io', 'oo'] as const);
      const ra = t.ri(2, 9),
        rb = t.ri(2, 9),
        x = t.ri(4, 20);
      const sa = mode[0] === 'i' ? ra : -ra,
        sb = mode[1] === 'i' ? rb : -rb;
      const end = t.ri(4, 24) * 5;
      const a0 = end - sa * x,
        b0 = end - sb * x;
      if (sa === sb || a0 < 10 || b0 < 10 || a0 > 220 || b0 > 220 || a0 % 5 || b0 % 5) return null;
      return vals('tank', [a0, ra, b0, rb], [mode[0] === 'i' ? 'in' : 'out', mode[1] === 'i' ? 'in' : 'out']);
    }),
  read: (v) => {
    const A = rOpt(v, 0, ['in', 'out'] as const),
      B = rOpt(v, 1, ['in', 'out'] as const);
    const g = (i: number, what: string, min = false): Rat => rNum(v.f[i], what, { ...(min ? { min: 0 } : { pos: true }), max: 1000000, noFrac: true });
    const a0 = g(0, 'A のはじめの水の量', true),
      ra = g(1, 'A の1分ごとの量'),
      b0 = g(2, 'B のはじめの水の量', true),
      rb = g(3, 'B の1分ごとの量');
    const sa = A === 'in' ? ra : qmul(ra, Q(-1)),
      sb = B === 'in' ? rb : qmul(rb, Q(-1));
    if (qsub(a0, b0).n === 0) throw new UserError('はじめから、同じ量です。ちがう量にしてください');
    if (qsub(sa, sb).n === 0) throw new UserError('1分ごとの変わり方が同じなので、いつまでも差がちぢまりません。ちがう数にしてください');
    return { a0, ra: sa, b0, rb: sb };
  },
  text: ({ a0, ra, b0, rb }) => `A ${td(a0)}L・毎分${td(ra).replace('−', '')}L${ra.n > 0 ? '入れる' : 'ぬく'}、B ${td(b0)}L・毎分${td(rb).replace('−', '')}L${rb.n > 0 ? '入れる' : 'ぬく'}`,
  ask: ({ a0, ra, b0, rb }) => {
    const s = (r: Rat): string => `毎分 $${ab(r)}$ L ずつ${r.n > 0 ? '水を入れる' : '水をぬく'}`;
    return `水そう A には $${nd(a0)}$ L、水そう B には $${nd(b0)}$ L の水が入っている。A は${s(ra)}。B は${s(rb)}。同時に始めると、A と B の水の量が同じになるのは何分後？`;
  },
  start: () => '2つの水そうの水が、同じ量になる時間を求める',
  solve({ a0, ra, b0, rb }) {
    const s = new Story();
    const x = qdiv(qsub(b0, a0), qsub(ra, rb)),
      V = qadd(a0, qmul(ra, x));
    const good = x.n > 0 && V.n >= 0;
    const e = (v0: Rat, r: Rat): string => `${nd(v0)}${r.n > 0 ? '+' : '-'}${cx(qabs(r))}`;
    const e1 = e(a0, ra),
      e2 = e(b0, rb);
    const sg = (r: Rat): string => (r.n > 0 ? `+${nd(r)}` : nd(r));
    const T = new StepTable(
      'w',
      [
        ['', { v: '"A"', pen: 'c' }, { v: '"B"', pen: 'd' }],
        ['"はじめ（L）"', nd(a0), nd(b0)],
        ['"1分ごとに（L）"', sg(ra), sg(rb)],
        ['x 分後"（L）"', { v: e1, at: 2 }, { v: e2, at: 3 }],
      ],
      { head: 'both', size: 13.5, rowH: 25 },
    );
    const X = good ? val(x) : 0;
    const big = Math.max(val(a0), val(b0), good ? val(V) : 0, 1);
    const lv = (v: number): number => (0.94 * Math.max(0, v)) / big;
    /** n：0 はじめ、1 x 分後、2 A の量、3 B の量、4 方程式、5 数を入れた。tm：何分たったか */
    const fig = (n: number, tm: number = n ? X : 0): Scene => {
      const num = n === 5;
      const cup = (v0: Rat, r: Rat, nm: string, pen: Pen, ex: string, open: boolean): Cup => ({
        conc: 5,
        text: num ? `${nd(V)} 'L'` : n === 0 ? `${nd(v0)} 'L'` : open ? ex : '？',
        weight: `"${nm}"`,
        pen,
        level: lv(val(v0) + val(r) * tm),
        /* 分数の時間は、たてに長くて入らないので、「x 分後」のままにする */
        name: n === 0 ? 'はじめ' : num && !nd(x).includes('[') ? `${nd(x)} 分後` : 'x 分後',
        ...(num ? {} : { flow: { dir: r.n > 0 ? 'in' : 'out', v: `毎分${ab(r)} 'L'`, side: nm === 'A' ? -1 : 1 } }),
      });
      return sheet(`水そう A と B の水の量の図${['', '。x 分後', '。A の x 分後の量を表した', '。B の x 分後の量を表した', '。2つの量は等しい', `。${td(x)}分後`][n]}`, [
        (y) => cups('t', [cup(a0, ra, 'A', 'c', e1, n >= 2), cup(b0, rb, 'B', 'd', e2, n >= 3)], { y, h: 62, ...(n >= 4 ? { ops: ['='] } : {}) }),
        (y) => (num ? T.at(9, { y, set: { '3-0': `${nd(x)} "分後（L）"`, '3-1': nd(V), '3-2': nd(V) }, hot: ['3-1', '3-2'], signs: { row: 3, v: ['='] } }) : n === 4 ? T.at(9, { y, hot: ['3-1', '3-2'], signs: { row: 3, v: ['='] } }) : T.at(n, { y, ask: n > 0 })),
      ], { gap: 5 });
    };
    /** なぜ？の動く図。水そうだけ。u は 0（はじめ）から 1（同じ量になったとき）まで */
    const move = (u: number): Scene =>
      sheet(u === 0 ? 'はじめの水の量' : u === 1 ? '水の高さが、そろった' : '水の高さの差が、ちぢまっていく', [
        (y) =>
          cups('t', ([[a0, ra, 'A', 'c', -1], [b0, rb, 'B', 'd', 1]] as const).map(([v0, r, nm, pen, side]) => ({ conc: 5, text: '', weight: `"${nm}"`, pen, level: lv(val(v0) + val(r) * X * u), flow: { dir: r.n > 0 ? 'in' : 'out', v: `毎分${ab(r)} 'L'`, side } })), { y, h: 62, ...(u === 1 ? { ops: ['='] } : {}) }),
      ]);
    /* 例に使う時間。ぬいて空になってしまう時間は、使わない */
    const k3 = [3, 2].find((k) => val(a0) + val(ra) * k >= 0) ?? 1;
    /* 両方入れる・両方ぬくときは、変わる速さのちがいで、高さがそろう */
    const both = ra.n > 0 === rb.n > 0;
    s.draw(fig(0), { desc: `${!both ? '入れると水はふえ、ぬくと水はへる' : ra.n > 0 ? 'どちらも水がふえるけれど、ふえ方がちがう' : 'どちらも水がへるけれど、へり方がちがう'}。2つの水の高さが、いつそろうかを考える` });
    s.let('同じ量になるまでの時間', '', {
      line: '始めてから $#a{x}$ 分後に、同じ量になるとする',
      fig: fig(1),
      tween: (u) => fig(1, X * u),
      ms: 2000,
      desc: '同時に始めるので、時間はどちらも $x$ 分',
      ng: [
        ['はじめの水の量', 'A も B も、もう分かっているよ'],
        ['1分ごとの水の量', 'A も B も、もう分かっているよ'],
        ['同じになったときの水の量', 'それも分からないけれど、時間が分かれば計算できるよ。きかれているのは時間だね'],
      ],
      why: why('時間を x にするのは、なぜ？', '水の量は、**時間が決まれば決まる**から。時間を $x$ とすると、どちらの量も $x$ の式で書ける。', [{ lines: [name(`Aの${k3}分後`, `${nd(a0)}${ra.n > 0 ? '+' : '-'}${ab(ra)}×${k3}=${nd(qadd(a0, qmul(ra, Q(k3))))}`)], note: `時間を${k3}分と決めると、A の量が計算できる` }]),
    });
    s.b.group({
      label: 'x 分後の量を表す',
      goal: 'x 分後の水の量を、A と B で、それぞれ書く',
      desc: `A は $(${e1})$ L、B は $(${e2})$ L`,
      quiz: askExp('$x$ 分後の、A の水の量は？', e1, [
        [`${nd(a0)}${ra.n > 0 ? '-' : '+'}${cx(qabs(ra))}`, ra.n > 0 ? '入れるのだから、ふえていくよ' : 'ぬくのだから、へっていくよ'],
        [cx(qabs(ra)), `はじめに入っていた $${nd(a0)}$ L を、わすれているよ`],
        [nx(nd(qadd(a0, ra))), `毎分変わるのは $${ab(ra)}$ L だけ。はじめの量は、1回だけだよ`],
      ]),
    });
    const how = (v0: Rat, r: Rat): string => `はじめの $${nd(v0)}$ L ${r.n > 0 ? 'に' : 'から'}、$x$ 分で${r.n > 0 ? '入れた' : 'ぬいた'} $${cx(qabs(r))}$ L を${r.n > 0 ? 'たす' : 'ひく'}`;
    s.b.step(name('Aの量', e1), {
      label: 'A の量を表す',
      desc: how(a0, ra),
      fig: fig(2),
      why: why('1分ごとの量に、なぜ x をかけるの？', `毎分 $${ab(ra)}$ L ずつ、**x 回分**変わるから。`, [
        {
          fig: sheet('A の水の量が、1分ごとに同じだけ変わっていく表', [
            (y) => new StepTable('g', [['時間（分）', '0', '1', '2', '3', '…', 'x'], ['"A（L）"', ...[0, 1, 2, 3].map((k) => qadd(a0, qmul(ra, Q(k)))).map((q) => (q.n < 0 ? '空' : nd(q))), '…', { v: e1, fill: 'a' as Pen, bold: true }]], { head: 'both', size: 13, rowH: 27 }).at(9, { y }),
          ]),
          note: `1分たつごとに $${ab(ra)}$ L ずつ${ra.n > 0 ? 'ふえる' : 'へる'}`,
        },
      ], `$(${nd(a0)}${ra.n > 0 ? '+' : '-'}${ab(ra)})×x$ ではないよ。$x$ をかけるのは、1分ごとの量だけ。`),
    });
    s.b.step([name('Aの量', e1), name('Bの量', e2)], { label: 'B の量を表す', desc: how(b0, rb), fig: fig(3) });
    const E = new LinEq(e1, e2);
    s.equate(E.line(), {
      same: '水の量',
      desc: '$x$ 分後に、A の量と B の量が等しくなる',
      fig: fig(4),
      quiz: [
        ...askSame('$x$ 分後の A の水の量と、B の水の量', [
          ['はじめの A の水の量と、B の水の量', `$${nd(a0)}$ L と $${nd(b0)}$ L で、ちがうよ`],
          ['1分ごとに変わる、A の量と B の量', '1分ごとの変わり方は、ちがうよ'],
        ]),
        ...askEq(`${e1}=${e2}`, [
          [`${nd(a0)}${rb.n > 0 ? '+' : '-'}${cx(qabs(rb))}=${nd(b0)}${ra.n > 0 ? '+' : '-'}${cx(qabs(ra))}`, 'A と B の、1分ごとの量が入れかわっているよ'],
          [`${e1}+${e2}=0`, '2つの量は「等しい」。たして 0 ではないよ'],
          [`${nd(a0)}${ra.n > 0 ? '-' : '+'}${cx(qabs(ra))}=${e2}`, ra.n > 0 ? 'A は水を入れるので、ふえるよ' : 'A は水をぬくので、へるよ'],
        ]),
      ],
      why: why('いつ等しくなるか、図で見ると？', '2つの水の高さが、**ちょうどそろったとき**。そのときの時間が $x$ の値。', good ? [{ play: [0, 1 / 3, 2 / 3, 1].map(move), note: '水の高さの差が、だんだんちぢまって、最後にそろう' }] : [{ fig: fig(4), note: '左の量と右の量が等しい' }]),
    });
    s.solve(E);
    const dv = qsub(ra, rb),
      gap = qsub(b0, a0);
    if (!good) {
      if (x.n <= 0) {
        s.check(name('時間', nd(x)), { ok: false, desc: '時間が、負の数になってしまう', why: whyFit('time', '時間') });
        return s.none('これから先、同じ量になることはない', { desc: '時間がたつほど、2つの差は広がっていく', check: `はじめの差は $${ab(gap)}$ L。1分ごとに、差が $${ab(dv)}$ L ずつ広がるので、そろわない。` });
      }
      const z = ra.n < 0 && (rb.n > 0 || val(qdiv(a0, ra)) > val(qdiv(b0, rb))) ? 'A' : 'B';
      s.check(name('水の量', `${nd(a0)}${ra.n > 0 ? '+' : '-'}${ab(ra)}×${nd(x)}=${nd(V)}`), { ok: false, desc: '水の量が、負の数になってしまう', why: whyFit('amount', '水の量') });
      return s.none('同じ量になる前に、水が無くなる', { desc: `${z} の水は、その前に空になってしまう`, check: `計算の上では $${nd(x)}$ 分後。でも、そのときの水の量は $${nd(V)}$ L。水の量は、$0$ L より少なくはならない。` });
    }
    s.check([name('Aの量', `${nd(a0)}${ra.n > 0 ? '+' : '-'}${ab(ra)}×${nd(x)}=${nd(V)}`), name('Bの量', `${nd(b0)}${rb.n > 0 ? '+' : '-'}${ab(rb)}×${nd(x)}=${nd(V)}`)], { desc: `${asDecimal(x)}どちらも $${nd(V)}$ L${both && ra.n > 0 ? ' で、等しくなっている' : '。空にもなっていない'}`, fig: fig(5), why: whyFit('time', '時間') });
    const mt = minutes(x);
    s.answer(`始めてから **${nd(x).includes('[') ? `${x.n}/${x.d}` : nd(x)} 分後**${mt.sec ? `（${mt.sec}後）` : ''}`, {
      desc: '$x$ は、始めてからの時間だった',
      quiz: choose('きかれたことに、どう答える？', `$${nd(x)}$ 分後`, [
        [`$${nd(V)}$ L`, 'それは、同じになったときの水の量。きかれているのは時間だよ'],
        [`$${nd(qmul(x, Q(2)))}$ 分後`, `A も B も、同時に始めて $${nd(x)}$ 分。たさなくていいよ`],
        [`$${nd(x)}$ L`, '$x$ は時間。単位は「分」だよ'],
      ]),
    });
    return s.done({ check: `べつの考え方：はじめの差は $${ab(gap)}$ L。1分ごとに $${ab(dv)}$ L ずつ差がちぢまるので、$${ab(gap)}÷${ab(dv)}=${nd(x)}$ 分で差が無くなる。` });
  },
};

/* ---- clock：時計の長針と短針 ---- */

interface Clock {
  h: number;
  mode: 'meet' | 'line';
}
export const clock: Word<Clock> = {
  kind: {
    k: 'clock',
    name: '時計の長針と短針',
    group: '速さ・時間・道のり',
    sub: '3時と4時の間で重なる時刻',
    form: '{0} 時から1時間の間で、\n時計の長針と短針が\n{a}のは、何時何分？',
    f: [{ name: '何時台か（1〜11）', ops: '', size: 's' }],
    o: [{ name: '針のようす', items: [{ v: 'meet', t: 'ちょうど重なる' }, { v: 'line', t: '反対の向きに一直線になる' }] }],
    ex: [vals('clock', [3], ['meet']), vals('clock', [2], ['line']), vals('clock', [8], ['line'])],
    note: '答えは、きれいな整数にはならない（分数で答える）',
  },
  make: (t) => {
    const meet = t.chance(0.6);
    return vals('clock', [meet ? t.ri(1, 10) : t.pick([1, 2, 3, 4, 7, 8, 9, 10, 11])], [meet ? 'meet' : 'line']);
  },
  read: (v) => {
    const h = rInt(v.f[0], '何時台か');
    /* 12時台は、はじめから重なっていて、式の立て方がほかとちがうので、入れていない */
    if (h < 1 || h > 11) throw new UserError('何時台かは、1 から 11 までの整数にしてください');
    return { h, mode: rOpt(v, 0, ['meet', 'line'] as const) };
  },
  text: ({ h, mode }) => `${h}時と${h + 1}時の間で、長針と短針が${mode === 'meet' ? '重なる' : '一直線になる'}時刻`,
  ask: ({ h, mode }) => `$${h}$ 時と $${h + 1}$ 時の間で、時計の長針と短針が${mode === 'meet' ? 'ちょうど重なる' : '反対の向きに一直線になる'}のは、$${h}$ 時何分？`,
  start: ({ mode }) => `長針と短針が${mode === 'meet' ? '重なる' : '一直線になる'}時刻を求める`,
  solve({ h, mode }) {
    const s = new Story(),
      meet = mode === 'meet';
    const a0 = 30 * h,
      /* 一直線になるとき、長針が短針より前か後ろか */
      ahead = !meet && h < 6;
    const x = Q((meet ? a0 : ahead ? a0 + 180 : a0 - 180) * 2, 11);
    const good = val(x) < 60;
    const T = new StepTable(
      'w',
      [
        ['角度（°）', { v: '長針', pen: 'c' }, { v: '短針', pen: 'd' }],
        ['1分に', '6', '0.5'],
        ['x 分で', { v: '6x', at: 2 }, { v: '0.5x', at: 3 }],
        ['12から', { v: '6x', at: 4 }, { v: `${a0}+0.5x`, at: 4 }],
      ],
      { head: 'both', size: 13, rowH: 27, x: 138, w: PW - 138, cols: [60, 41, PW - 138 - 101] },
    );
    const r = 62;
    /** 時計の絵。tm は h 時からたった分。arcs は、12時の所からの角を色で出すか */
    const face = (tm: number, o: { arcs?: boolean; from?: boolean; hot?: boolean; cx?: number } = {}): El[] => {
      const L = 6 * tm,
        S = a0 + tm / 2,
        x0 = o.cx ?? 67,
        C = at(x0, 70);
      const dir = (deg: number, k: number): [number, number] => [x0 + k * Math.sin((deg * Math.PI) / 180), 70 - k * Math.cos((deg * Math.PI) / 180)];
      const els: El[] = [circ('c-f', C, r, { pen: 'g', w: 2.4, fill: 0.05, enter: 'none' })];
      for (let i = 0; i < 12; i++) {
        const [x1, y1] = dir(i * 30, r - 1),
          [x2, y2] = dir(i * 30, r - 6),
          [tx, ty] = dir(i * 30, r - 13);
        els.push(seg(`c-k${i}`, at(x1, y1), at(x2, y2), { pen: 'g', w: 1.6, enter: 'none' }), txt(`c-n${i}`, at(tx, ty), String(i || 12), { size: 11, pen: 'g', enter: 'none' }));
      }
      if (o.arcs) {
        if (L > 0.5) els.push(arc('c-al', C, 36, 90, 90 - L, { pen: 'c', w: 3.4, enter: 'none', ...(o.hot ? { hot: true } : {}) }));
        els.push(arc('c-as', C, 24, 90, 90 - S, { pen: 'd', w: 3.4, enter: 'none', ...(o.hot ? { hot: true } : {}) }));
      }
      if (o.from) {
        if (L > 0.5) els.push(arc('c-al', C, 36, 90, 90 - L, { pen: 'c', w: 3.4, enter: 'none' }));
        if (tm > 0) els.push(arc('c-as', C, 24, 90 - a0, 90 - S, { pen: 'd', w: 4, enter: 'none' }));
        const [gx, gy] = dir(a0, 30);
        els.push(seg('c-g', C, at(gx, gy), { pen: 'd', w: 2, dash: true, o: 0.6, enter: 'none' }));
      }
      /* 長い針は、文字ばんの数字にかからない長さにする */
      const [lx, ly] = dir(L, 42),
        [sx, sy] = dir(S, 29);
      els.push(seg('c-l', C, at(lx, ly), { pen: 'c', w: 3.4, enter: 'none' }), seg('c-s', C, at(sx, sy), { pen: 'd', w: 5.4, enter: 'none' }), dotp('c-o', C, { r: 4, pen: 'k' }));
      return els;
    };
    const X = good ? val(x) : 59.9;
    const verb = meet ? '重なる' : '一直線になる';
    const rhs = meet ? `${a0}+0.5x` : ahead ? `${a0}+0.5x+180` : `${a0}+0.5x`,
      lhs = !meet && !ahead ? '6x+180' : '6x';
    const aL = qmul(Q(6), x),
      aS = qadd(Q(a0), qdiv(x, Q(2)));
    /** n：0 はじめ、1 x 分後、2 長針の動く角、3 短針の動く角、4 12時の所からの角、5 方程式、6 数を入れた */
    const fig = (n: number, tm: number = n ? X : 0): Scene =>
      sheet(`${h}時から x 分後の時計${['（いまは、ちょうど' + h + '時）', '', '。長針が動く角', '。短針が動く角', '。12時の所からはかった角', meet ? '。2つの角が等しい' : '。2つの角のちがいが180°', '。数を入れて確かめた'][n]}`, [
        (): Block => {
          const t =
            n === 6
              ? T.at(9, { y: 6, set: { '2-0': `${nd(x)}分で`, '2-1': nd(aL), '2-2': nd(qdiv(x, Q(2))), '3-1': nd(aL), '3-2': nd(aS) }, hot: ['3-1', '3-2'] })
              : n === 5
                ? T.at(9, { y: 6, hot: ['3-1', '3-2'], ...(meet ? { signs: { row: 3, v: ['='] } } : {}) })
                : T.at(n, { y: 6, ask: n === 1 ? ['2-1'] : n === 2 ? ['2-2'] : n === 3 ? ['3-1', '3-2'] : false });
          return { els: [...face(tm, n >= 4 ? { arcs: true, hot: n === 5 } : n >= 1 ? { from: true } : {}), ...t.els], h: Math.max(140, t.h) };
        },
      ]);
    s.draw(fig(0), { desc: `$${h}$ 時ちょうどの時計。12 の所を $0°$ として、右回りに角度をはかる` });
    s.let(`${verb}時刻`, '', {
      line: `$${h}$ 時 $#a{x}$ 分に、${verb}とする`,
      fig: fig(1),
      tween: (u) => fig(1, Math.max(0.01, X * u)),
      ms: 2200,
      desc: `長針は速く、短針はゆっくり動く。$${h}$ 時から $x$ 分たったとする`,
      ng: [
        ['長針が1分間に動く角度', '1周 $360°$ を60分で動くので、計算で分かるよ'],
        [`${h}時のときの、短針の角度`, `$30°$ の $${h}$ つ分なので、計算で分かるよ`],
        ['時計の大きさ', '角度で考えるので、大きさは関係ないよ'],
      ],
      why: why('これは、何の問題と同じ？', `**追いつく問題**と同じ。速い長針が、おそい短針を${meet ? '追いかけて、追いつく' : ahead ? '追いこして、半周先まで進む' : '追いかけて、あと半周の所まで来る'}。`, [{ play: [0, 1 / 3, 2 / 3, 1].map((u) => sheet(u ? '長針と短針が動いた時計' : `${h}時ちょうどの時計`, [(): Block => ({ els: face(X * u, { from: true, cx: PW / 2 }), h: 140 })])), note: '道のりのかわりに、回った角度で考える' }]),
    });
    s.b.group({
      label: '動く角を x で表す',
      goal: 'x 分間に動く角度を、x の式で書く',
      desc: '長針は $6x°$、短針は $0.5x°$',
      quiz: askExp('長針は、$x$ 分で何度動く？', '6x', [
        ['360x', '$360°$ は、60分で動く角度だよ'],
        ['30x', '$30°$ は、短針が1時間に動く角度だよ'],
        ['0.5x', 'それは、短針の動く角度だよ'],
      ]),
    });
    s.b.step(name('長針が動く角', '6x'), {
      label: '長針が動く角を表す',
      desc: '長針は1分に $6°$。$x$ 分で $6×x$',
      fig: fig(2),
      why: why('長針が1分に 6° なのは、なぜ？', '長針は、**60分で1周**（$360°$）する。だから、1分に $360÷60=6°$。', [{ lines: [name('長針', '360÷60=6'), name('短針', '30÷60=0.5')], note: '短針が60分で動くのは、数字1つ分だけ。$360÷12=30°$ だよ' }], '短針も、少しずつ動いている。**止まっていると思わない**ように。'),
    });
    s.b.step([name('長針が動く角', '6x'), name('短針が動く角', '0.5x')], { label: '短針が動く角を表す', desc: '短針は1分に $0.5°$。$x$ 分で $0.5×x$', fig: fig(3) });
    s.put([name('長針の角', '6x'), name('短針の角', `${a0}+0.5x`)], {
      label: '12の所からの角を表す',
      goal: '2つの針の場所を、同じ所からはかった角で表す',
      desc: `短針は、はじめから $${a0}°$ の所にある。そこから $0.5x°$ 進む`,
      fig: fig(4),
      quiz: askExp('短針は、12 の所から何度の所にある？', `${a0}+0.5x`, [
        ['0.5x', `$${h}$ 時のとき、短針はもう $${a0}°$ の所にあるよ`],
        [`${a0}-0.5x`, '短針も、右回りに進むよ'],
        [`${h}+0.5x`, `$${h}$ 時の短針は、$30°$ の $${h}$ つ分で $${a0}°$ の所だよ`],
      ]),
      why: why(`はじめの ${a0}° は、どこから出たの？`, `時計の数字は12個だから、数字1つ分は $360÷12=30°$ になる。$${h}$ 時の短針は、その $${h}$ つ分。`, [{ lines: ctr(`30×${h}=${a0}`), note: `$${h}$ 時ちょうどのとき、短針は 12 の所から $${a0}°$` }]),
    });
    const E = new LinEq(lhs, rhs);
    s.equate(E.line(), {
      same: '12 の所からの角',
      desc: meet ? '重なるとき、2つの針の角度は等しい' : `一直線のとき、${ahead ? '長針が短針より' : '短針が長針より'} $180°$ 先にある`,
      fig: fig(5),
      quiz: [
        ...choose(meet ? '重なったとき、2つの針の角度は？' : '一直線になったとき、2つの針の角度は？', meet ? '12 の所からの角度が、同じ' : 'ちがいが、ちょうど $180°$', [
          meet ? ['長針のほうが $180°$ 大きい', 'それは、反対の向きに一直線のときだよ'] : ['12 の所からの角度が、同じ', 'それは、重なったときだよ'],
          ['たすと $360°$', 'たした数は、時刻によって変わるよ'],
          [meet ? '動いた角度が、同じ' : 'ちがいが、ちょうど $90°$', meet ? '長針は、短針よりたくさん動いているよ' : '$90°$ は直角。一直線は $180°$ だよ'],
        ]),
        ...askEq(`${lhs}=${rhs}`, [
          ['6x=0.5x', `はじめに短針がいた $${a0}°$ を、わすれているよ`],
          [meet ? `6x+${a0}=0.5x` : `6x=${a0}+0.5x`, meet ? `$${a0}°$ 先にいるのは、短針のほうだよ` : 'それは、重なるときの式だよ'],
          [`6x=${meet ? `${h}+0.5x` : ahead ? `${a0}+0.5x-180` : `${a0}+0.5x+180`}`, meet ? `$${h}$ 時の短針は $${a0}°$ の所だよ` : ahead ? '長針のほうが先に進んでいるよ' : '長針は、まだ短針に追いついていないよ'],
        ]),
      ],
      why: why(meet ? '重なると、なぜ角度が等しいの？' : `180° を、なぜ${ahead ? '右辺' : '左辺'}にたすの？`, meet ? '同じ 12 の所からはかって、**同じ向きを指している**から。' : `${ahead ? '長針の角は、短針の角より $180°$ 大きい。小さいほうの**短針に** $180°$ をたすと、等しくなる。' : '短針の角は、長針の角より $180°$ 大きい。小さいほうの**長針に** $180°$ をたすと、等しくなる。'}`, [
        meet
          ? { fig: fig(5), note: '緑の弧（長針）と紫の弧（短針）が、同じ角度になっている' }
          : { fig: sheet('長針の角と短針の角を、帯の長さでくらべる図', [(y) => bars('k', ahead ? [{ name: '長針', pen: 'c', parts: [{ n: val(aL), v: '6x°', pen: 'c' }] }, { name: '短針', pen: 'd', parts: [{ n: val(aS), v: `(${a0}+0.5x)°`, pen: 'd' }, { n: 180, v: '180°', pen: 'b', dash: true }] }] : [{ name: '長針', pen: 'c', parts: [{ n: val(aL), v: '6x°', pen: 'c' }, { n: 180, v: '180°', pen: 'b', dash: true }] }, { name: '短針', pen: 'd', parts: [{ n: val(aS), v: `(${a0}+0.5x)°`, pen: 'd' }] }], { y })]), note: '短いほうに $180°$ をつなぐと、同じ長さになる' },
      ]),
    });
    s.solve(E);
    if (!good) {
      s.check(name('x', nd(x)), { ok: false, desc: `$60$ 分たつと、もう $${h + 1}$ 時。$${h}$ 時台ではない`, why: whyFit('time', '時間') });
      return s.none(`${h}時と${h + 1}時の間には、${verb}ことはない`, { desc: `ちょうど $${h + 1}$ 時に、${meet ? '重なる' : '一直線になる'}`, check: `長針は短針より、1分に $6-0.5=5.5°$ ずつ多く進む。$60$ 分では $330°$ なので、$${h}$ 時台には間に合わない。` });
    }
    const sec = Math.round(val(x) * 60);
    s.check([name('長針の角', `6×${nd(x)}=${nd(aL)}`), name('短針の角', `${a0}+0.5×${nd(x)}=${nd(aS)}`)], { desc: meet ? '2つの角度が等しいので、ちょうど重なる' : `$${ahead ? `${nd(aL)}-${nd(aS)}` : `${nd(aS)}-${nd(aL)}`}=180$。ちょうど一直線になる`, fig: fig(6), why: whyFit('time', '時間', [{ text: `$x$ は 0 以上 60 未満。60 をこえると、${h}時台ではなくなる。` }]) });
    const ans = x.n === 0 ? `**${h} 時ちょうど**` : `$${h}$ 時 ${mixed(x)} 分`;
    s.answer(ans, {
      desc: x.n === 0 ? '$x=0$ なので、ちょうどの時刻' : `$${nd(x)}$ を帯分数に直した。およそ $${Math.floor(sec / 60)}$ 分 $${sec % 60}$ 秒`,
      quiz: choose('$x$ の値を、時刻で答えると？', x.n === 0 ? `$${h}$ 時ちょうど` : `$${h}$ 時 ${mixed(x)} 分`, [
        [`${mixed(x)} 時`, '$x$ は「分」。「時」ではないよ'],
        [`$${h + 1}$ 時 ${mixed(x)} 分`, `$${h}$ 時と $${h + 1}$ 時の間だから、まだ $${h}$ 時台だよ`],
        [`$${h}$ 時 $${Math.floor(val(aL))}$ 分`, 'それは、長針の角度だよ'],
      ]),
    });
    const need = meet ? a0 : ahead ? a0 + 180 : a0 - 180;
    return s.done({ check: `べつの考え方：長針は短針より、1分に $6-0.5=5.5°$ ずつ多く進む。はじめの差 $${a0}°$ ${meet ? 'を追いつくので' : ahead ? `を追いついて、さらに $180°$ 進むので` : 'が $180°$ になるまでちぢめるので'}、$${need}÷5.5=${nd(x)}$ 分。` });
  },
};
