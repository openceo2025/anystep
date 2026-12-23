/* 割合の問題：同じ割合だけ上げて下げる・2回続けて同じ割合・値段と売れる個数。
 *   色：割合 x は青、とちゅうの値段は緑、さいごの値段はだいだい。 */
import { Q, qadd, qdiv, qmul, qsub } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { at } from '../../figure/chart.ts';
import { seg, type Scene } from '../../figure/scene.ts';
import { StepTable, bars, boxAt, chain, sheet } from '../../figure/story.ts';
import { choose, why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { Quad } from '../../kit/quad.ts';
import { Story, name } from '../../kit/story.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { approx, askAns, askE, askQ, isInt, lab, nd, nx, r1, solvePick, stamp, whyPick, type Rt, type Word } from './word.ts';

/* ---- ud：x％上げて、x％下げる（原価と利益・割引も同じ形） ---- */

interface Ud {
  p: number;
  /** さいごの値段 */
  q: number;
  way: 'pct' | 'wari';
  /** 問題文の言い方：さいごの値段か、安くなった額か */
  say: 'to' | 'loss';
}
const UD = {
  pct: { D: 100, u: '%', s: ' ', a: 'はじめ', b: '値上げ後', c: '値下げ後', up: '値上げ', dn: '値下げ', first: 'はじめの値段', mid: '値上げしたあとの値段', last: '値下げしたあとの値段' },
  wari: { D: 10, u: '割', s: '', a: '原価', b: '定価', c: '売値', up: '利益', dn: '割引', first: '原価', mid: '定価', last: '売値' },
} as const;
/** st：0 はじめ、1 x、2 1回めのあと、3 2回めのあと、4 方程式。k は、図の中の割合 */
function udFig(P: Ud, st: number, k: number, r?: Rt, ok: boolean = true): Scene {
  const { p, q, way } = P,
    W = UD[way],
    n = 100,
    up = n * (1 + k),
    end = up * (1 - k);
  const X = r ? r.mx : st >= 1 ? 'x' : '？';
  const mid = r?.rat ? nd(qmul(Q(p), qadd(Q(1), qdiv(r.rat, Q(W.D))))) : r ? `"約"${r1(p * (1 + r.v / W.D))}` : null;
  const u = W.u === '%' ? '%' : '割';
  return sheet(
    `${W.first}から、${X === 'x' ? `x${u}` : '同じ割合だけ'}ふやし、そのあと${X === 'x' ? `x${u}` : '同じ割合だけ'}へらす。3本の帯で値段をくらべる${st >= 2 && !r ? '。とちゅうの値段が x の式で書いてある' : ''}${r ? '。解を入れると合う' : ''}`,
    [
      (y) => {
        const B = bars(
          'b',
          [
            { name: W.a, parts: [{ n, v: `${p}"円"`, pen: 'g' }] },
            { name: W.b, parts: [{ n, v: r ? `${mid}"円"` : st >= 2 ? `${p}(1+[x/${W.D}])` : '？', pen: 'c' }, { n: n * k, v: `+${X}${u}`, pen: 'a' }] },
            { name: W.c, parts: [{ n: end, v: r || st < 3 || st === 4 ? `${q}"円"` : `${p}(1+[x/${W.D}])(1-[x/${W.D}])`, pen: 'b', ...(st === 4 ? { hot: true } : {}) }, { n: up - end, v: `-${X}${u}`, pen: 'e', dash: true }] },
          ],
          { y: y + 6, h: 36, gap: 14, nameW: 62, max: 132 },
        );
        const x = B.X(1, 0);
        return { els: [...B.els, seg('gl', at(x, B.top(0) - 4), at(x, B.top(2) - 2), { pen: 'g', w: 1.4, dash: true, enter: 'none' }), ...(r ? [stamp(300, y + 22, ok)] : [])], h: B.h + 8 };
      },
    ],
    { min: 164 },
  );
}
export const ud: Word<Ud> = {
  kind: {
    k: 'ud',
    name: '上げて下げる',
    group: '割合と値段',
    sub: '同じ割合で、値上げと値下げ',
    form: '{0} 円の品物を{a}。\n{b} {1} 円。\nx はいくつ？',
    f: [
      { name: 'はじめの値段', ops: '', size: 'm' },
      { name: 'さいごの値段（ちがい）', ops: '', size: 'm' },
    ],
    o: [
      {
        name: '上げ方と下げ方',
        items: [
          { v: 'pct', t: 'x％値上げし、次にx％値下げ' },
          { v: 'wari', t: 'x割の利益をつけ、定価のx割引で売る' },
        ],
      },
      {
        name: 'さいごの値段の言い方',
        items: [
          { v: 'to', t: 'さいごの値段は' },
          { v: 'loss', t: 'はじめより安くなった額は' },
        ],
      },
    ],
    ex: [vals('ud', [1000, 960], ['pct', 'to']), vals('ud', [2000, 80], ['wari', 'loss']), vals('ud', [500, 455], ['pct', 'to'])],
  },
  make: (t) => {
    const way = t.pick(['pct', 'pct', 'wari'] as const),
      k = way === 'pct' ? t.pick([10, 20, 30, 40]) / 100 : t.ri(1, 5) / 10,
      p = t.pick([500, 1000, 1500, 2000, 3000, 4000, 5000, 6000]),
      loss = Math.round(p * k * k),
      say = way === 'wari' ? 'loss' : t.pick(['to', 'to', 'loss'] as const);
    return vals('ud', [p, say === 'to' ? p - loss : loss], [way, say]);
  },
  read: (v) => {
    const way = rOpt(v, 0, ['pct', 'wari'] as const),
      say = rOpt(v, 1, ['to', 'loss'] as const),
      p = rInt(v.f[0], 'はじめの値段', { min: 1, max: 1000000 }),
      w = rInt(v.f[1], say === 'to' ? 'さいごの値段' : '安くなった額', { min: 1, max: 1000000 });
    if (w >= p) throw new UserError(say === 'to' ? '同じ割合だけ上げて下げると、かならずはじめより安くなります。さいごの値段は、はじめより小さい数にしてください' : '安くなった額は、はじめの値段より小さい数にしてください');
    return { p, q: say === 'to' ? w : p - w, way, say };
  },
  text: (p) => (p.way === 'pct' ? `${p.p}円をx%値上げしてx%値下げしたら${p.q}円` : `原価${p.p}円、x割の利益とx割引で、売値${p.q}円`),
  ask: ({ p, q, way, say }) =>
    way === 'pct'
      ? `$${p}$ 円の品物を $x$ % 値上げし、そのあと、その値段から $x$ % 値下げすると、${say === 'to' ? `$${q}$ 円になった` : `はじめの値段より $${p - q}$ 円安くなった`}。$x$ の値を求めよう。`
      : `原価 $${p}$ 円の品物に、$x$ 割の利益を見こんで定価をつけた。ところが売れないので、定価の $x$ 割引で売ると、${say === 'to' ? `売値は $${q}$ 円になった` : `$${p - q}$ 円の損になった`}。$x$ の値を求めよう。`,
  start: () => 'x の値（何%、何割か）を求める',
  solve(P) {
    const { p, q, way, say } = P,
      W = UD[way],
      s = new Story(),
      D = W.D,
      F = (n: number, r?: Rt): Scene => udFig(P, n, r ? Math.min(0.32, Math.max(0.08, r.v / D)) : 0.24, r),
      A = `(1+[x/${D}])`,
      B = `(1-[x/${D}])`,
      L = `${p}${A}${B}`;
    /* なぜ？ の中の例は、この問題の答えと同じ割合にならないようにする（答えが先に見えてしまうので） */
    const hint = Math.abs(Math.sqrt(1 - q / p) - 0.5) < 0.05 ? 10 : 50,
      hw = way === 'pct' ? `${hint}$ % ` : `${hint / 10}$ 割`,
      up1 = 100 + hint,
      dn1 = (up1 * hint) / 100;
    s.draw(F(0), { desc: `${W.a} → ${W.b} → ${W.c}の順に、帯の長さで値段をくらべる。たての点線が、はじめの値段` });
    s.b.add([], {
      label: 'x の意味をたしかめる',
      goal: 'x が何を表すかを、はっきりさせる',
      desc: `ふえるときも、へるときも、同じ $x$ ${W.u}。青が $x$ ${W.u}${W.s}ふえた分、赤い点線が $x$ ${W.u}${W.s}へった分`,
      fig: F(1),
      quiz: choose(`2回めの「$x$ ${W.u}」は、何に対する割合？`, W.mid, [
        [W.first, `2回めは、「${way === 'pct' ? 'その値段から' : '定価の'}」と書いてあるよ`],
        [W.last, 'それは、へらしたあとの値段だよ'],
        ['安くなった額', '割合は、へらす前の値段に対して考えるよ'],
      ]),
      why: why('同じ割合なら、もとの値段にもどるのでは？', `2回めは、**ふえたあとの大きい値段**の $x$ ${W.u}${W.s}をひくから、ひく額のほうが大きい。`, [{ lines: ctr(`100×${nd(1 + hint / 100)}=${up1}`), note: `$100$ 円の $${hw}増し。$${hint}$ 円ふえる` }, { lines: ctr(`${up1}×${nd(1 - hint / 100)}=${up1 - dn1}`), note: `$${up1}$ 円の $${hw}引き。$${dn1}$ 円へる` }], 'もとにもどらず、はじめより安くなる。'),
    });
    if (say === 'loss')
      s.put(name(W.last, `${p}-${p - q}=${q}`), {
        label: `${way === 'pct' ? 'さいごの値段' : '売値'}を求める`,
        goal: '安くなった額から、さいごの値段を出す',
        desc: way === 'pct' ? `はじめより $${p - q}$ 円安い` : `$${p - q}$ 円の損とは、原価より $${p - q}$ 円安く売ったということ`,
        quiz: askE(`${W.last}は、何円？`, String(q), [
          [String(p - q), way === 'pct' ? 'それは、安くなった分だよ' : 'それは、損した分だよ'],
          [String(p + (p - q)), way === 'pct' ? '安くなったのだから、はじめより小さいよ' : '損をしたのだから、原価より小さいよ'],
          [String(p), 'それは、はじめの値段だよ'],
        ]),
      });
    s.put(name(W.mid, `${p}${A}`), {
      label: `${way === 'pct' ? '値上げ後' : '定価'}を x で表す`,
      goal: '1回めのあとの値段を、x の式で書く',
      desc: `$x$ ${W.u}${W.s}ふえると、もとの $1$ と、ふえた分 $[x/${D}]$ を合わせて、$(1+[x/${D}])$ 倍`,
      fig: F(2),
      quiz: askE(`${W.mid}は、どれ？`, `${p}${A}`, [
        [`${p}+x`, `$x$ は「円」ではなく「${W.u}」だよ`],
        [`${p}×[x/${D}]`, 'それは、ふえた分だけだよ'],
        [`${p}(1+x)`, `$x$ ${W.u}${W.s}を分数にすると、分母は $${D}$ だよ`],
      ]),
      why: why('なぜ、1 をたすの？', `もとの値段（$1$ 倍の分）に、**ふえた分を合わせる**から。`, [{ lines: ctr(way === 'pct' ? `${p}+${p}×[x/100]=${p}(1+[x/100])` : `${p}+${p}×[x/10]=${p}(1+[x/10])`), note: `$${p}$ でくくると、$(1+[x/${D}])$ 倍の形になる` }, { text: `$x=${way === 'pct' ? hint : hint / 10}$ なら、$1+${nd(hint / 100)}=${nd(1 + hint / 100)}$ 倍。` }]),
    });
    s.put(name(W.last, L), {
      label: `${way === 'pct' ? '値下げ後' : '売値'}を x で表す`,
      goal: '2回めのあとの値段も、x の式で書く',
      desc: `${W.mid}から、さらに $x$ ${W.u}${W.s}へる。$(1-[x/${D}])$ 倍になる`,
      fig: F(3),
      quiz: askE(`${W.last}は、どれ？`, L, [
        [`${p}${A}-x`, `$x$ は「円」ではなく「${W.u}」だよ`],
        [`${p}${A}${A}`, '2回めは、へるほうだよ'],
        [`${p}${B}`, `1回めにふえた分も、かけたままにしよう`],
        [`${p}${A}×[x/${D}]`, 'それは、へった分だけだよ'],
      ]),
      why: why('なぜ、つづけてかけるの？', `2回めは、**1回めのあとの値段**をもとにするから。`, [{ lines: ctr(`${p}${A}×${B}`), note: `${W.mid}を、まるごと $(1-[x/${D}])$ 倍する` }], '「ふえてへるから、$0$」とたし算で考えると、まちがえる。'),
    });
    s.equate(eq(L, String(q)), {
      same: W.last,
      desc: `$x$ の式で書いた値段が、$${q}$ 円になる`,
      fig: F(4),
      quiz: askQ(`${L}=${q}`, [
        [`${L}=${p - q}`, `$${p - q}$ 円は、安くなった分だよ`],
        [`${p}${A}=${q}`, 'そのあとの、へる分もかけよう'],
        [`${L}=${p}`, 'はじめの値段には、もどらないよ'],
      ]),
      why: why('何と何が等しいの？', `$x$ の式で書いた値段と、問題から分かる $${q}$ 円。`, [{ fig: F(4), note: 'いちばん下の帯の長さを、2通りに書いた' }]),
    });
    const Qd = new Quad(L, String(q));
    const [g] = solvePick(s, Qd, {
      what: '$x$ の値',
      judge: (r) => {
        const ok = r.v > 1e-9;
        return {
          ok,
          say: ok ? `$${r.mx}$ ${W.u}${approx(r.mx, r.v)}は正の数。${W.up}と${W.dn}の割合として合う` : `$${r.mx}$ は負の数。「$${r.mx}$ ${W.u}${W.s}の${W.up}」では、値段がへってしまう`,
          hint: `「$x$ ${W.u}${W.s}${way === 'pct' ? '値上げ' : 'の利益'}」と書いてあるよ。負の数だと、どうなるかな？`,
          fig: ok ? F(4, r) : sheet('負の割合だと、値上げにならない', [() => ({ els: [boxAt('w', 44, 40, 240, 78, { pen: 'e', fill: 0.07, dash: true, enter: 'none' }), lab('w1', 164, 64, `${/√/.test(r.mx) ? `"約"${r1(r.v)}` : r.mx}${W.u} の${W.up}？`, { size: 17, pen: 'e', bold: true }), lab('w2', 164, 94, '値段が、ふえずにへる', { size: 13.5 }), stamp(270, 20, false)], h: 164 })]),
          ...(ok && r.rat ? { lines: [ctr(`${p}×${nd(qadd(Q(1), qdiv(r.rat, Q(D))))}×${nd(qsub(Q(1), qdiv(r.rat, Q(D))))}=${q}`)] } : {}),
        };
      },
      why: whyPick(`$x$ は「$x$ ${W.u}${W.s}${way === 'pct' ? '値上げ' : 'の利益'}」の $x$ だから、**0 より大きい**。`, [{ text: '方程式の中では $x$ が2乗になるので、正と負の2つの解が出る。' }]),
    });
    s.answer(`$x=${g.mx}$${approx(g.mx, g.v)}`, {
      desc: `$${g.mx}$ ${W.u}${W.s}${way === 'pct' ? '値上げして、同じ割合だけ値下げした' : 'の利益をつけて、同じ割合だけ割引した'}`,
      quiz: g.rat
        ? askAns(`$x=${g.mx}$`, [
            [`$x=${nd(qdiv(g.rat, Q(D)))}$`, `$x$ は、「何倍か」ではなく「何${W.u}${W.s}か」だよ`],
            [`$x=${g.lin(2, 0)}$`, '2回分をたすのではないよ'],
            [`$x=±${g.mx}$`, '負の数は、問題に合わなかったね'],
          ])
        : undefined,
    });
    return s.done({ check: g.rat ? `順に計算する。$${p}$ 円の $${g.mx}$ ${W.u}${W.s}は $${nd(qmul(Q(p), qdiv(g.rat, Q(D))))}$ 円で、${W.mid}は $${nd(qmul(Q(p), qadd(Q(1), qdiv(g.rat, Q(D)))))}$ 円。その $${g.mx}$ ${W.u}${W.s}は $${nd(qmul(qmul(Q(p), qadd(Q(1), qdiv(g.rat, Q(D)))), qdiv(g.rat, Q(D))))}$ 円。ひくと $${q}$ 円。` : `およその数で確かめる。約 $${r1(g.v)}$ ${W.u}${W.s}ふやすと約 $${r1(p * (1 + g.v / D))}$ 円、同じ割合だけへらすと、およそ $${q}$ 円。` });
  },
};

/* ---- rep：2回続けて、同じ割合 ---- */

type RepWay = 'up' | 'down' | 'bank' | 'pop';
interface Rep {
  p: number;
  q: number;
  way: RepWay;
}
const REP: Record<RepWay, { u: string; t: [string, string, string]; act: string; once: string; down: boolean }> = {
  up: { u: '円', t: ['はじめ', '1回め', '2回め'], act: '値上げ', once: '1回', down: false },
  down: { u: '円', t: ['はじめ', '1回め', '2回め'], act: '値下げ', once: '1回', down: true },
  bank: { u: '円', t: ['はじめ', '1年後', '2年後'], act: '利息', once: '1年', down: false },
  pop: { u: '人', t: ['はじめ', '1年後', '2年後'], act: '増加', once: '1年', down: false },
};
function repFig({ p, q, way }: Rep, st: number, r?: Rt): Scene {
  const R = REP[way],
    k = r ? Math.min(1.35, Math.max(0.6, r.v)) : R.down ? 0.78 : 1.22,
    n = 100;
  const a = r ? (/√/.test(r.mx) ? `"約"${nd(Q(Math.round(r.v * 1000), 1000))}` : r.mx) : st >= 2 ? 'a' : '？';
  const mid = r ? nd(Q(Math.round(p * r.v * 10), 10)) : st >= 3 ? `${p}a` : '？';
  return sheet(`${R.t.join('、')}の${way === 'pop' ? '人口' : '金額'}を、帯の長さでくらべた図。1つ進むごとに、同じ割合で${R.down ? 'へる' : 'ふえる'}${st >= 2 && !r ? '。1つ進むと a 倍' : ''}${r ? '。解を入れると合う' : ''}`, [
    () => chain('c', [{ v: `${p}`, pen: 'g' }, { v: mid === '？' ? null : mid, pen: 'c' }, { v: `${q}`, pen: 'b', hot: st === 4 }], [`×${a}`, `×${a}`], { y: 0, w: 66, h: 34, gap: 58 }),
    (y) => bars('b', [{ name: R.t[0], parts: [{ n, v: `${p}"${R.u}"`, pen: 'g' }] }, { name: R.t[1], parts: [{ n: n * k, v: mid === '？' ? '？' : `${mid}"${R.u}"`, pen: 'c' }] }, { name: R.t[2], parts: [{ n: n * k * k, v: st === 3 ? `${p}a^2` : `${q}"${R.u}"`, pen: 'b', ...(st === 4 ? { hot: true } : {}) }] }], { y: y + 8, h: 28, gap: 9, nameW: 56, max: Math.max(1, k * k) * n * 1.02 }),
  ]);
}
export const rep: Word<Rep> = {
  kind: {
    k: 'rep',
    name: '2回続けて同じ割合',
    group: '割合と値段',
    sub: '値下げ・利息・人口',
    form: 'はじめ {0} だったものが、\n{a}、\n{1} になった。\n1回（1年）に何％？',
    f: [
      { name: 'はじめの数', ops: '', size: 'm' },
      { name: '2回あとの数', ops: '', size: 'm' },
    ],
    o: [
      {
        name: '変わり方',
        items: [
          { v: 'down', t: '同じ割合で2回続けて値下げして' },
          { v: 'up', t: '同じ割合で2回続けて値上げして' },
          { v: 'bank', t: '利息にも利息がつく預金で、2年後に' },
          { v: 'pop', t: '人口が毎年同じ割合でふえて、2年後に' },
        ],
      },
    ],
    ex: [vals('rep', [2000, 1280], ['down']), vals('rep', [10000, 10404], ['bank']), vals('rep', [5000, 6050], ['pop']), vals('rep', [1000, 1440], ['up'])],
  },
  make: (t) => {
    const way = t.pick(['down', 'down', 'up', 'bank', 'pop'] as const);
    if (way === 'bank') {
      const x = t.ri(1, 5),
        p = t.pick([10000, 20000, 30000, 50000, 100000]);
      return vals('rep', [p, (p * (100 + x) ** 2) / 10000], [way]);
    }
    const x = way === 'down' ? t.pick([10, 20, 30]) : way === 'up' ? t.pick([10, 20]) : t.pick([5, 10, 20]),
      p = (way === 'pop' ? 100 : 100) * t.pick([10, 12, 15, 20, 30, 40, 50, 80]) * (way === 'pop' ? 4 : 1);
    return vals('rep', [p, (p * (way === 'down' ? 100 - x : 100 + x) ** 2) / 10000], [way]);
  },
  read: (v) => {
    const way = rOpt(v, 0, ['down', 'up', 'bank', 'pop'] as const),
      p = rInt(v.f[0], 'はじめの数', { min: 1, max: 10000000 }),
      q = rInt(v.f[1], '2回あとの数', { min: 1, max: 10000000 });
    if (way === 'down' ? q >= p : q <= p) throw new UserError(way === 'down' ? '値下げしたので、2回あとの値段は、はじめより小さい数にしてください' : 'ふえていくので、2回あとの数は、はじめより大きい数にしてください');
    return { p, q, way };
  },
  text: ({ p, q, way }) => `${{ up: '2回続けて値上げ', down: '2回続けて値下げ', bank: '2年間の預金', pop: '2年間の人口' }[way]}：${p}${REP[way].u}が${q}${REP[way].u}`,
  ask: ({ p, q, way }) =>
    ({
      down: `$${p}$ 円の品物を、2回続けて同じ割合で値下げすると、$${q}$ 円になった。1回につき何 % 値下げした？`,
      up: `$${p}$ 円の品物を、2回続けて同じ割合で値上げすると、$${q}$ 円になった。1回につき何 % 値上げした？`,
      bank: `$${p}$ 円を、1年ごとに利息がつく預金にあずけた。2年目は、1年目の利息をふくめた金額に、同じ割合の利息がつく。2年後に $${q}$ 円になった。1年の利率は何 %？`,
      pop: `ある町の人口は $${p}$ 人だった。毎年同じ割合でふえて、2年後に $${q}$ 人になった。1年に何 % ずつふえた？`,
    })[way],
  start: ({ way }) => `${REP[way].once}あたり何%かを求める`,
  solve(P) {
    const { p, q, way } = P,
      R = REP[way],
      s = new Story(),
      F = (n: number, r?: Rt): Scene => repFig(P, n, r),
      sg = R.down ? '-' : '+',
      e = `1${sg}[x/100]`,
      what = way === 'bank' ? '1年の利率' : `${R.once}に${R.down ? 'へる' : 'ふえる'}割合`;
    /* なぜ？ の中の例は、この問題の答えと同じ割合にならないようにする */
    const hk = Math.abs(Math.abs(1 - Math.sqrt(q / p)) - 0.2) < 0.03 ? 10 : 20,
      h1 = nd((100 + (R.down ? -hk : hk)) / 100),
      h2 = nd((100 + (R.down ? -hk : hk)) ** 2 / 10);
    s.draw(F(0), { desc: `${R.t[0]} → ${R.t[1]} → ${R.t[2]}。1つ進むごとに、**同じ割合**で${R.down ? 'へる' : 'ふえる'}` });
    s.let(what, '%', {
      fig: F(1),
      line: `${what}を $#a{x}$ % とする`,
      desc: `図の矢印1つ分で、$x$ % ${R.down ? 'へる' : 'ふえる'}。2つとも同じ割合`,
      ng: [
        ['2回分を合わせた割合', '1回分が分かれば、2回分も分かるよ。まず1回分を考えよう'],
        [`${R.t[2]}の${way === 'pop' ? '人口' : '金額'}`, `$${q}$ ${R.u}と、もう分かっているよ`],
        [`はじめの${way === 'pop' ? '人口' : '金額'}`, `$${p}$ ${R.u}と、もう分かっているよ`],
      ],
    });
    s.b.add([ctr(`a=${e}`)], {
      label: '1回で何倍になるか',
      goal: '1回分の「何倍」を、a と名づける',
      desc: `$x$ % ${R.down ? 'へる' : 'ふえる'}と、$(${e})$ 倍になる。長いので、これを $a$ とおく`,
      fig: F(2),
      quiz: askE(`$x$ % ${R.down ? 'へる' : 'ふえる'}と、もとの何倍になる？`, e, [
        [`1${R.down ? '+' : '-'}[x/100]`, `${R.down ? 'へる' : 'ふえる'}のだから、$1$ より${R.down ? '小さく' : '大きく'}なるよ`],
        ['[x/100]', `それは、${R.down ? 'へった' : 'ふえた'}分だけだよ`],
        [`1${sg}x`, '% を分数にすると、分母は $100$ だよ'],
      ]),
      why: why('なぜ、a とおくの？', `1回分の「何倍」が分かれば、$x$ はすぐ出せるから。**まず a を求める**と、式が短い。`, [{ text: R.down ? `たとえば $${hk}$ % へると、のこりは $${100 - hk}$ %。つまり $1-${nd(hk / 100)}=${h1}$ 倍。` : `たとえば $${hk}$ % ふえると、$1+${nd(hk / 100)}=${h1}$ 倍。` }, { lines: ctr(`${p}(${e})^2=${q}`), note: '$a$ とおかずに、この式のまま解いてもよい。答えは同じ' }]),
    });
    s.put([name(R.t[1], `${p}a`), name(R.t[2], `${p}a×a=${p}a^2`)], {
      label: '2回あとを a で表す',
      goal: '2回あとの数を、a の式で書く',
      desc: '1回めのあとの数を、もう一度 $a$ 倍する',
      fig: F(3),
      quiz: askE(`${R.t[2]}の${way === 'pop' ? '人口' : '金額'}は、どれ？`, `${p}a^2`, [
        [`${2 * p}a`, '2回かけるのは「2倍」ではなく「2乗」だよ'],
        [`${p}a`, 'それは、1回めのあとの数だよ'],
        [`${p}+a^2`, '$a$ は「何倍か」だから、かけるよ'],
      ]),
      why: why('2x % と考えては、だめ？', '2回めは、**1回めのあとの数**をもとにするから。たし算では合わない。', [{ lines: ctr(`1000×${h1}×${h1}=${h2}`), note: `$1000$ を $${hk}$ % ずつ2回${R.down ? 'へらす' : 'ふやす'}。$${2 * hk}$ % ${R.down ? '引き' : '増し'}の $${1000 + (R.down ? -20 : 20) * hk}$ とは、ちがう数になる` }], `${R.down ? '値下げ' : 'ふえ方'}の割合を、2回分たして $2x$ % とするまちがいが多い。`),
    });
    s.equate(eq(`${p}a^2`, String(q)), {
      same: `${R.t[2]}の${way === 'pop' ? '人口' : '金額'}`,
      desc: `$a$ の式で書いた数が、$${q}$ になる`,
      fig: F(4),
      quiz: askQ(`${p}a^2=${q}`, [
        [`${p}a=${q}`, '2回分をかけよう'],
        [`${2 * p}a=${q}`, '2回かけるのは「2乗」だよ'],
        [`${p}a^2=${Math.abs(p - q)}`, `$${Math.abs(p - q)}$ は、${R.down ? 'へった' : 'ふえた'}分だよ`],
      ]),
    });
    const Qd = new Quad(`${p}a^2`, String(q), { v: 'a' });
    const [g] = solvePick(s, Qd, {
      v: 'a',
      what: '「何倍か」',
      judge: (r) => ({
        ok: r.v > 0,
        say: r.v > 0 ? `${r.rat && r.rat.d > 1 ? `$[${r.rat.n}/${r.rat.d}]=${r.mx}$。` : ''}$${r.mx}$ 倍${approx(r.mx, r.v)}は、$1$ より${R.down ? '小さく' : '大きく'}、${R.down ? 'へる' : 'ふえる'}ことに合う` : `「$${r.mx}$ 倍」だと、${way === 'pop' ? '人口' : '金額'}が負の数になってしまう`,
        hint: `その数をかけると、1回めのあとの${way === 'pop' ? '人口' : '金額'}はどうなるかな？`,
        fig: r.v > 0 ? F(4, r) : sheet('負の数をかけると、負の数になってしまう', [() => ({ els: [boxAt('w', 34, 34, 260, 84, { pen: 'e', fill: 0.07, dash: true, enter: 'none' }), lab('w1', 164, 60, /√/.test(r.mx) ? `${p}×("約"${nd(Q(Math.round(r.v * 100), 100))})<0` : `${p}×(${r.mx})=${nd(Q(Math.round(p * r.v * 10), 10))}`, { size: 16, pen: 'e', bold: true }), lab('w2', 164, 92, `${way === 'pop' ? '人口' : '金額'}が、負の数になる`, { size: 13.5 }), stamp(280, 148, false)], h: 162 })]),
        ...(r.v > 0 && r.rat ? { lines: [ctr(`${p}×${r.mx}×${r.mx}=${q}`)] } : {}),
      }),
      why: whyPick(`$a$ は「何倍になるか」だから、**0 より大きい**。`, [{ text: `${way === 'pop' ? '人口' : '金額'}が、負の数になることはない。` }]),
    });
    const lx = (k: number, d: number): string => g.lin(k, d);
    const x = R.down ? lx(-100, 100) : lx(100, -100),
      xv = R.down ? 100 - 100 * g.v : 100 * g.v - 100;
    s.b.group({
      label: 'a から x を求める',
      goal: '「何倍か」を、「何%か」にもどす',
      desc: `$1$ との${R.down ? '差' : 'ちがい'}が、${R.down ? 'へった' : 'ふえた'}分。$100$ をかけると %`,
      quiz: choose(`$${g.mx}$ 倍${approx(g.mx, g.v)}は、何 % ${R.down ? 'へった' : 'ふえた'}こと？`, `$${x}$ %`, [
        [`$${lx(100, 0)}$ %`, R.down ? 'それは、のこった分の割合だよ' : 'もとの $100$ % の分を、のぞこう'],
        g.rat ? [`$${nd(qmul(Q(2), Q(Math.round(xv * 10), 10)))}$ %`, 'きかれているのは、1回分だよ'] : null,
        g.rat ? [`$${R.down ? g.lin(-1, 1) : g.lin(1, -1)}$ %`, '小数を % にするには、$100$ をかけるよ'] : null,
      ]),
    });
    s.b.step([eq(e, g.mx)], { label: 'a をもとの式にもどす', desc: `$a$ は、$${e}$ のことだった` });
    s.b.step([eq(e, g.mx), eq('[x/100]', R.down ? g.lin(-1, 1) : g.lin(1, -1)), eq('x', x)], {
      label: 'x を求める',
      desc: `$1$ との${R.down ? '差' : 'ちがい'}を出して、両辺に $100$ をかける`,
      why: why('なぜ、1 とくらべるの？', '「もとと同じ」が、ちょうど **1 倍**（100 %）だから。', [{ text: R.down ? '$1$ 倍より、どれだけ小さいか。それが、へった割合。' : '$1$ 倍より、どれだけ大きいか。それが、ふえた割合。' }]),
    });
    s.answer(`$${x}$ %${approx(x, xv, '%')}`, { desc: `$x$ は、${what}だった` });
    return s.done({ check: g.rat ? `1回ずつ計算する。${R.t[1]}は $${p}×${g.mx}=${nd(qmul(Q(p), g.rat))}$、${R.t[2]}は $${nd(qmul(Q(p), g.rat))}×${g.mx}=${q}$。問題の数と合う。` : `およその数で確かめる。$${p}×${nd(Q(Math.round(g.v * 1000), 1000))}×${nd(Q(Math.round(g.v * 1000), 1000))}$ は、およそ $${q}$。` });
  },
};

/* ---- up：値段と売れる個数 ---- */

interface Up {
  p: number;
  n: number;
  a: number;
  b: number;
  S: number;
  dir: 'up' | 'down';
}
export const upw: Word<Up> = {
  kind: {
    k: 'up',
    name: '値段と売上',
    group: '割合と値段',
    sub: '値上げすると、売れる数がへる',
    form: '1個 {0} 円だと {1} 個売れる品物。\n{2} 円{a}ごとに、{3} 個ずつ{b}。\n売上を {4} 円にするには、1個何円？'.replace('{b}', '変わる'),
    f: [
      { name: 'いまの値段', ops: '', size: 's' },
      { name: 'いま売れる個数', ops: '', size: 's' },
      { name: '1回に変える値段', ops: '', size: 's' },
      { name: '変わる個数', ops: '', size: 's' },
      { name: '売上', ops: '', size: 'm' },
    ],
    o: [
      {
        name: '値上げか値下げか',
        items: [
          { v: 'up', t: '値上げ（個数はへる）' },
          { v: 'down', t: '値下げ（個数はふえる）' },
        ],
      },
    ],
    ex: [vals('up', [100, 200, 10, 10, 22400], ['up']), vals('up', [80, 300, 5, 10, 22400], ['up']), vals('up', [150, 100, 10, 20, 18200], ['down'])],
  },
  make: (t) => {
    for (;;) {
      const dir = t.pick(['up', 'up', 'down'] as const),
        a = t.pick([5, 10]),
        b = t.pick([5, 10, 20]),
        p = 10 * t.ri(8, 20),
        n = 20 * t.ri(5, 15),
        x = t.ri(2, 6);
      const s = dir === 'up' ? 1 : -1,
        P = p + s * a * x,
        N = n - s * b * x,
        S = P * N;
      if (N < 40 || P < 40 || S <= p * n) continue;
      /* もう1つの解も整数になる組だけ（二次方程式が、きれいに因数分解できる） */
      const other = S === p * n ? 0 : (s * a * n - s * b * p) / (a * b) - x;
      if (!Number.isInteger(other) || other === x) continue;
      return vals('up', [p, n, a, b, S], [dir]);
    }
  },
  read: (v) => {
    const [p, n, a, b, S] = v.f.map((f, i) => rInt(f, ['いまの値段', 'いま売れる個数', '1回に変える値段', '変わる個数', '売上'][i], { min: 1, max: i === 4 ? 100000000 : 100000 }));
    /* 欄の順番をまちがえて打つと、けた違いの式になる。先に気づけるようにする */
    if (a > p) throw new UserError(`1回に変える値段（${a} 円）が、いまの値段（${p} 円）より大きくなっています。入れる場所が入れかわっていないか、見てください`);
    if (b > n) throw new UserError(`変わる個数（${b} 個）が、いま売れる個数（${n} 個）より多くなっています。入れる場所が入れかわっていないか、見てください`);
    if (S === p * n) throw new UserError(`いまの売上が、ちょうど ${S} 円です。ちがう売上にしてください`);
    return { p, n, a, b, S, dir: rOpt(v, 0, ['up', 'down'] as const) };
  },
  text: (p) => `1個${p.p}円で${p.n}個。${p.dir === 'up' ? '値上げ' : '値下げ'}して売上を${p.S}円に`,
  ask: ({ p, n, a, b, S, dir }) => `ある品物は、1個 $${p}$ 円で売ると、1日に $${n}$ 個売れる。1個の値段を $${a}$ 円${dir === 'up' ? '値上げ' : '値下げ'}するごとに、売れる個数は $${b}$ 個ずつ${dir === 'up' ? 'へる' : 'ふえる'}。1日の売上を $${S}$ 円にするには、1個の値段を何円にすればよい？`,
  start: () => '売上がちょうどになる値段を求める',
  solve(P) {
    const { p, n, a, b, S, dir } = P,
      up = dir === 'up',
      act = up ? '値上げ' : '値下げ',
      s = new Story();
    const eP = `${p}${up ? '+' : '-'}${nx(a)}`,
      eN = `${n}${up ? '-' : '+'}${nx(b)}`,
      now = p * n;
    const T = new StepTable(
      't',
      [
        ['', 'いま', { v: `"${act} "x"回"`, at: 1 }],
        ['値段（円）', String(p), { v: eP, at: 2 }],
        ['個数（個）', String(n), { v: eN, at: 3 }],
        ['売上（円）', String(now), String(S)],
      ],
      { head: 'both', rowH: 28, size: 14 },
    );
    /** 下の図：たてが値段、よこが個数の長方形。面積が売上になる */
    const F = (st: number, r?: Rt, ok?: boolean): Scene =>
      sheet(`いまと、${act}したあとの、値段・個数・売上の表。下は、たてが値段、よこが個数の長方形${r ? (ok ? '。解を入れると合う' : '。解を入れると合わない') : ''}`, [
        () =>
          r
            ? T.at(9, { ask: false, set: { '0-2': `"${act} "${r.mx.length > 6 ? r1(r.v) : r.mx.replace('-', '−')}"回"`, '1-2': r.rat ? r.lin(up ? a : -a, p) : r1(p + (up ? a : -a) * r.v), '2-2': r.rat ? r.lin(up ? -b : b, n) : r1(n + (up ? -b : b) * r.v) }, hot: ['3-2'] })
            : T.at(Math.min(st, 3), { ...(st === 0 ? { ask: ['1-2', '2-2'], set: { '0-2': `"${act}後"` } } : st === 1 ? { ask: ['1-2', '2-2'] } : {}), ...(st === 4 ? { hot: ['1-2', '2-2', '3-2'] } : {}) }),
        (y) => {
          const kp = r && ok ? Math.min(1.7, Math.max(0.5, (p + (up ? a : -a) * r.v) / p)) : up ? 1.4 : 0.72,
            kn = r && ok ? Math.min(1.7, Math.max(0.4, (n + (up ? -b : b) * r.v) / n)) : up ? 0.76 : 1.45,
            W = 118,
            H = 38,
            Y = y + 14 + H * 1.7;
          return {
            els: [
              boxAt('now', 70, Y - H, W, H, { pen: 'g', fill: 0.1, w: 1.6, dash: true, enter: 'none' }),
              ...(st >= 1 && (!r || ok) ? [boxAt('new', 70, Y - H * kp, W * kn, H * kp, { pen: 'b', fill: 0.24, w: 2.2, enter: 'fade' })] : []),
              lab('ph', 64, Y - H / 2, '値段', { size: 12, pen: 'g', anchor: 'r', enter: 'none' }),
              lab('nw', 70 + W / 2, Y + 10, '個数', { size: 12, pen: 'g', enter: 'none' }),
              ...(r ? [stamp(284, Y - H / 2, !!ok)] : [lab('mm', 322, Y - H / 2, '面積 ＝ 売上', { size: 12.5, pen: 'b', bold: true, anchor: 'r', enter: 'none' })]),
            ],
            h: Y + 18,
          };
        },
      ]);
    s.draw(F(0), { desc: `いまの売上は $${p}×${n}=${now}$ 円。値段を${up ? '上げる' : '下げる'}と、売れる個数が${up ? 'へる' : 'ふえる'}` });
    s.let(`${act}する回数`, '', {
      line: `$${a}$ 円の${act}を、$#a{x}$ 回するとする`,
      fig: F(1),
      ng: [
        ['売上', `$${S}$ 円と、もう分かっているよ`],
        ['いま売れる個数', `$${n}$ 個と、もう分かっているよ`],
        ['1回に変わる個数', `$${b}$ 個と、もう分かっているよ`],
      ],
      why: why('なぜ、値段を x としないの？', `値段も個数も、「**$${a}$ 円${act}するごとに**」変わるから。回数を $x$ とすると、どちらもかんたんな式で書ける。`.replace('かんたんな', '短い'), [{ text: `$1$ 回なら、値段は $${p + (up ? a : -a)}$ 円、個数は $${n + (up ? -b : b)}$ 個。$2$ 回なら、$${p + (up ? 2 * a : -2 * a)}$ 円と $${n + (up ? -2 * b : 2 * b)}$ 個。` }], '$x$ は値段ではない。さいごに、値段にもどすのをわすれずに。'),
    });
    s.put(name('1個の値段', eP), {
      label: '値段を x で表す',
      goal: `${act}したあとの値段を、x の式で書く`,
      desc: `$${a}$ 円を $x$ 回で、$${nx(a)}$ 円${up ? '上がる' : '下がる'}`,
      fig: F(2),
      quiz: askE('変えたあとの、1個の値段は？', eP, [
        [`${p}${up ? '-' : '+'}${nx(a)}`, `${act}だよ。値段は${up ? '上がる' : '下がる'}ね`],
        a === 1 ? null : [`${p}${up ? '+' : '-'}x`, `1回に $${a}$ 円ずつ変わるよ`],
        [`${p}${up ? '+' : '-'}${nx(b)}`, `$${b}$ は、個数の変わり方だよ`],
        [nx(a), 'それは、変わった分だけだよ'],
      ]),
    });
    s.put([name('1個の値段', eP), name('売れる個数', eN)], {
      label: '売れる個数を x で表す',
      goal: '売れる個数も、x の式で書く',
      desc: `$1$ 回ごとに $${b}$ 個ずつ${up ? 'へる' : 'ふえる'}から、$x$ 回で $${nx(b)}$ 個`,
      fig: F(3),
      quiz: askE('変えたあとの、売れる個数は？', eN, [
        [`${n}${up ? '+' : '-'}${nx(b)}`, `${act}すると、売れる個数は${up ? 'へる' : 'ふえる'}よ`],
        [`${n}${up ? '-' : '+'}${nx(a)}`, `$${a}$ 円は、値段の変わり方だよ`],
        [`${n}${up ? '-' : '+'}${b}`, '$x$ 回分だよ'],
      ]),
      why: why('なぜ、同じ x を使えるの？', `値段も個数も、**同じ回数**だけ変わるから。`, [{ text: `値段は「$${a}$ 円ずつ $x$ 回」、個数は「$${b}$ 個ずつ $x$ 回」。` }]),
    });
    const L = `(${eP})(${eN})`;
    s.equate(eq(L, String(S)), {
      same: '売上',
      desc: `売上 ＝ 値段 × 個数。これが $${S}$ 円になる`,
      fig: F(4),
      quiz: askQ(`${L}=${S}`, [
        [`(${eP})+(${eN})=${S}`, '売上は、値段×個数 だよ'],
        [`${n}(${eP})=${S}`, '値段が変わると、個数も変わるよ'],
        [`${L}=${now}`, `$${now}$ 円は、いまの売上だよ`],
      ]),
      why: why('売上は、どう計算するの？', '**1個の値段 × 売れた個数**。表のたての列を、上から順にかける。', [{ lines: ctr(`${p}×${n}=${now}`), note: 'いまの売上も、同じ計算で出る' }]),
    });
    const Qd = new Quad(L, String(S));
    const good = solvePick(s, Qd, {
      what: `${act}する回数`,
      judge: (r) => {
        const pr = p + (up ? a : -a) * r.v,
          cn = n + (up ? -b : b) * r.v,
          ok = isInt(r) && r.v > 0 && pr > 0 && cn > 0;
        return {
          ok,
          say: ok ? `$${r.mx}$ 回${act}すると、$${r.lin(up ? a : -a, p)}$ 円で $${r.lin(up ? -b : b, n)}$ 個売れる` : !isInt(r) ? `$${r.mx}$${approx(r.mx, r.v) || ' '}は整数ではないから、回数にならない` : r.v < 0 ? `$${r.mx}$ 回は負の数。「${act}する」ことにならない` : '値段か個数が、$0$ 以下になってしまう',
          hint: `${act}する回数に、その数はありえるかな？`,
          fig: F(5, r, ok),
          ...(ok ? { lines: [ctr(`${r.lin(up ? a : -a, p)}×${r.lin(up ? -b : b, n)}=${S}`)] } : {}),
        };
      },
      why: why('値段が高いほど、売上は大きいの？', '値段が上がると**個数がへる**ので、ふえつづけるとはかぎらない。同じ売上になる値段が、2つあることもある。', [{ text: `回数は**自然数**。それに、値段も個数も、$0$ より大きくないといけない。` }], '2つとも条件に合うなら、2つとも答える。'),
      both: 'もう1つの解でも、値段と個数を出して、売上を計算してみよう',
    });
    if (!good.length)
      return s.none(`${act}では、売上が${S}円にならない`, {
        desc: Qd.roots.nums.length ? '回数として合う解が無い' : '方程式に、解が無い',
        check: `$1$ 回${act}したときの売上は $${p + (up ? a : -a)}×${n + (up ? -b : b)}=${(p + (up ? a : -a)) * (n + (up ? -b : b))}$ 円。回数を変えていっても、ちょうど $${S}$ 円にはならない。`,
      });
    const yen = (r: Rt): string => `$${r.lin(up ? a : -a, p)}$ 円`,
      ans = good.map(yen).join(' と ');
    s.answer(ans, {
      desc: `$x$ は${act}の回数。きかれているのは値段なので、$${eP}$ に入れる`,
      quiz: askAns(ans, [
        [good.map((r) => `$${r.mx}$ 円`).join(' と '), `それは、${act}する回数だよ。値段にもどそう`],
        good.length === 2 ? [yen(good[0]), 'もう1つの解も、条件に合ったよ'] : [`$${good[0].lin(a, 0)}$ 円`, 'それは、値段の変わった分だよ'],
        [good.map((r) => `$${r.lin(up ? -b : b, n)}$ 円`).join(' と '), 'それは、売れる個数だよ'],
      ]),
    });
    const g = good[good.length - 1],
      m = Math.round(g.v);
    return s.done({ check: `わり算でもどして確かめる。$${p + (up ? a : -a) * m}$ 円のとき、$${S}÷${p + (up ? a : -a) * m}=${n + (up ? -b : b) * m}$ で、売れた個数は $${n + (up ? -b : b) * m}$ 個。いまの $${n}$ 個から $${b}$ 個ずつ $${m}$ 回${up ? 'へった' : 'ふえた'}数と、ぴったり合う。` });
  },
};
