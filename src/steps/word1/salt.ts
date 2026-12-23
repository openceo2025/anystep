/* 食塩水の問題。どれも「食塩の量で式をつくる」。濃度は、たしたりひいたりできないことを、図で見せる。
 *   water 水を加える・蒸発させる・食塩を加える   salt2 2つをまぜて、決まった重さをつくる   salt3 もう1つの食塩水を加える */
import { Q, qabs, qadd, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { LinEq } from '../../kit/algebra.ts';
import { choose, why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { Story, askEq, askExp, askSame, name, whyFit } from '../../kit/story.ts';
import type { Why } from '../../kit/theme.ts';
import { rNum, rOpt, vals } from '../../kit/vals.ts';
import { bars, cups, sheet, type Cup } from '../../figure/story.ts';
import type { Pen, Scene } from '../../figure/scene.ts';
import { pow10 } from './rate.ts';
import { nd, num as val, td, nx, type Word } from './word.ts';

type Box = Parameters<typeof rNum>[0];
/** 濃度を読む（0 より大きく、100 より小さい） */
const rPct = (s: Box, what: string): Rat => {
  const q = rNum(s, what, { pos: true, max: 99.9, noFrac: true });
  if (pow10(q) > 10) throw new UserError(`${what}は、小数第1位までにしてください`);
  return q;
};
const rGram = (s: Box, what: string): Rat => rNum(s, what, { pos: true, max: 1000000, noFrac: true });
const r1 = (v: number): string => nd(Math.round(v * 10) / 10);

/** 濃度の分数の分母（ふつうは 100。7.5% のような小数があれば 1000） */
const denOf = (...ps: Rat[]): number => 100 * pow10(...ps);
const frOf = (p: Rat, D: number): string => `[${nd(qmul(p, Q(D / 100)))}/${D}]`;

/** 濃度の意味 */
const whyConc = (p: Rat): Why =>
  why('濃度って、何のこと？', '食塩水**全体の重さ**を $100$ としたときの、食塩の重さ。', [
    { fig: sheet(`食塩水100gの中に、食塩が${td(p)}g入っている帯`, [(y) => bars('c', [{ parts: [{ n: val(p), v: `${nd(p)} 'g'`, pen: 'b', fill: 0.55 }, { n: 100 - val(p), v: '水', pen: 'a' }], down: [{ of: [0, 1], v: `食塩水 100 'g'`, pen: 'g' }] }], { y })]), note: `$${nd(p)}$% の食塩水 $100$ g には、食塩が $${nd(p)}$ g 入っている` },
    { lines: ctr('食塩の重さ=食塩水の重さ×[濃度/100]'), note: 'だから、食塩の重さは、かけ算で出せる' },
  ], '「水の重さ」をもとにするのではない。**食塩水 ＝ 水 ＋ 食塩** だよ。');

/* ---- water：水を加える・蒸発させる・食塩を加える ---- */

interface Water {
  p: Rat;
  W: Rat;
  mode: 'add' | 'dry' | 'salt';
  r: Rat;
}
export const water: Word<Water> = {
  kind: {
    k: 'water',
    name: '水を加える・蒸発させる',
    group: '割合・食塩水',
    sub: '8%の食塩水を5%にする',
    form: '{0} % の食塩水が {1} g ある。\n{a}、\n{2} % の食塩水にしたい。何 g？',
    f: [
      { name: 'はじめの濃度（%）', ops: '.', size: 's' },
      { name: 'はじめの食塩水の重さ', ops: '.', size: 's' },
      { name: 'つくりたい濃度（%）', ops: '.', size: 's' },
    ],
    o: [{ name: 'すること', items: [{ v: 'add', t: '水を加えて' }, { v: 'dry', t: '水を蒸発させて' }, { v: 'salt', t: '食塩を加えて' }] }],
    ex: [vals('water', [8, 300, 5], ['add']), vals('water', [6, 400, 8], ['dry']), vals('water', [10, 270, 19], ['salt'])],
    note: '食塩水は、水と食塩を合わせたもの',
  },
  make: (t) =>
    until(() => {
      const mode = t.pick(['add', 'add', 'dry', 'dry', 'salt'] as const);
      const W = t.ri(2, 12) * 50,
        p = t.pick([3, 4, 5, 6, 8, 9, 10, 12, 15, 16, 20]),
        r = t.pick([2, 3, 4, 5, 6, 8, 9, 10, 12, 15, 16, 20, 25]);
      if (mode === 'add' ? r >= p : r <= p) return null;
      const x = mode === 'add' ? (W * (p - r)) / r : mode === 'dry' ? (W * (r - p)) / r : (W * (r - p)) / (100 - r);
      if (x % 1 || x < 10 || x > 900 || (W * p) % 100 || (mode !== 'salt' && x % 10)) return null;
      return vals('water', [p, W, r], [mode]);
    }),
  read: (v) => {
    const mode = rOpt(v, 0, ['add', 'dry', 'salt'] as const);
    const p = rPct(v.f[0], 'はじめの濃度'),
      W = rGram(v.f[1], 'はじめの食塩水の重さ'),
      r = rPct(v.f[2], 'つくりたい濃度');
    if (p.n * r.d === r.n * p.d) throw new UserError('はじめの濃度と、つくりたい濃度が同じです。ちがう濃度にしてください');
    return { p, W, mode, r };
  },
  text: ({ p, W, mode, r }) => `${td(p)}%の食塩水${td(W)}g${mode === 'add' ? 'に水を加えて' : mode === 'dry' ? 'の水を蒸発させて' : 'に食塩を加えて'}${td(r)}%にする`,
  ask: ({ p, W, mode, r }) => `$${nd(p)}$% の食塩水が $${nd(W)}$ g ある。${mode === 'add' ? `これに水を加えて、$${nd(r)}$% の食塩水にしたい。水を何 g 加えればよい？` : mode === 'dry' ? `これを熱して水を蒸発させ、$${nd(r)}$% の食塩水にしたい。水を何 g 蒸発させればよい？` : `これに食塩を加えて、$${nd(r)}$% の食塩水にしたい。食塩を何 g 加えればよい？`}`,
  start: ({ mode }) => `${mode === 'add' ? '加える水' : mode === 'dry' ? '蒸発させる水' : '加える食塩'}の重さを求める`,
  solve({ p, W, mode, r }) {
    const s = new Story(),
      add = mode === 'add',
      dry = mode === 'dry',
      salt = mode === 'salt';
    const D = denOf(p, r),
      Fp = frOf(p, D),
      Fr = frOf(r, D);
    const m0 = qdiv(qmul(p, W), Q(100));
    const x = salt ? qdiv(qmul(W, qsub(r, p)), qsub(Q(100), r)) : dry ? qsub(W, qdiv(qmul(m0, Q(100)), r)) : qsub(qdiv(qmul(m0, Q(100)), r), W);
    const good = x.n > 0;
    const thing = add ? '加える水' : dry ? '蒸発させる水' : '加える食塩',
      after = add ? '水を加えた後' : dry ? '蒸発させた後' : '食塩を加えた後';
    const W1 = dry ? qsub(W, x) : qadd(W, x),
      m1 = salt ? qadd(m0, x) : m0;
    const eW = `${nd(W)}${dry ? '-' : '+'}x`,
      eS = `${Fr}(${eW})`;
    /* 図の中の重さ。合わない問題では、見た目だけ、それらしい量にする */
    const w0 = val(W),
      dx = good ? val(x) : w0 * 0.35,
      w1 = dry ? w0 - dx : w0 + dx,
      big = Math.max(w0, w1),
      s0 = val(m0),
      s1 = salt ? s0 + dx : s0,
      sb = Math.max(s0, s1);
    const lv = (w: number): number => (0.92 * w) / big;
    const xs = salt ? '食塩' : '水';
    /** n：0 はじめ、1 x、2 後の重さ、3 はじめの食塩、4 後の食塩（食塩を加えるとき）、5 後の食塩（濃度から）、6 方程式、7 数を入れた */
    const fig = (n: number, u: number = 1): Scene => {
      const num = n === 7;
      const wt = w0 + (w1 - w0) * u,
        st = s0 + (s1 - s0) * u;
      const right = num ? `${nd(m1)} 'g'` : n >= 5 ? (salt && n === 6 ? `${eS}=${nd(m0)}+x` : eS) : n === 4 ? `${nd(m0)}+x` : '食塩 ？';
      const L: Cup = { conc: val(p), weight: `${nd(W)} 'g'`, level: lv(w0), name: 'はじめ', salt: { k: s0 / sb, v: n >= 3 ? `${nd(m0)} 'g'` : '食塩 ？', hot: (n === 6 && !salt) || n === 3 } };
      const R: Cup = {
        conc: u < 1 ? (100 * st) / wt : val(r),
        text: u < 1 ? `${r1((100 * st) / wt)}"%"` : `${nd(r)}"%"`,
        weight: num ? `${nd(W1)} 'g'` : n >= 2 ? `(${eW}) 'g'` : "？'g'",
        ...(n < 2 ? { pen: 'e' as Pen } : n === 2 ? { pen: 'a' as Pen } : {}),
        level: lv(wt),
        name: after,
        salt: { k: st / sb, v: right, hot: n >= 4 && n <= 6, ...(salt ? { split: [s0 / st, 1 - s0 / st], pens: ['b', 'a'] as Pen[] } : {}) },
      };
      return sheet(`${td(p)}%の食塩水${td(W)}gと、${after}の食塩水をならべた図。下の帯は、食塩の量${['', `。${thing}は x g`, `。${after}の重さを表した`, `。はじめの食塩は${td(m0)}g`, '。食塩は x g ふえる', `。${after}の食塩を、濃度から表した`, salt ? '。2通りに表した食塩の量は等しい' : '。食塩の量は変わらない', '。数を入れて確かめた'][n]}`, [
        (y) =>
          cups('s', [L, R], {
            y,
            ops: [{ up: num ? `${xs} ${nd(x)} 'g'` : n >= 1 ? `${xs} #a{x} 'g'` : `${xs} ？`, down: dry ? 'が蒸発' : 'を加える' }],
            saltOps: [n === 6 && !salt ? '=' : null],
            tall: true,
          }),
      ]);
    };
    s.draw(fig(0), { desc: '下の帯は、とけている食塩の量。水の色がこいほど、濃度が高い' });
    s.let(`${thing}の重さ`, 'g', {
      fig: fig(1),
      desc: `${thing}の重さを $x$ g とする。図では、矢印の上`,
      ng: [
        ['はじめの食塩水の重さ', `$${nd(W)}$ g と、もう分かっているよ`],
        [`${after}の濃度`, `$${nd(r)}$% と、もう分かっているよ`],
        ['はじめに入っていた食塩の重さ', `それは、$${nd(W)}$ g の $${nd(p)}$% なので、計算で出せるよ`],
      ],
      why: whyConc(p),
    });
    s.put(name(`${after}の重さ`, eW), {
      label: `${after}の重さ`,
      goal: '食塩水全体の重さが、どう変わるか',
      desc: `はじめの $${nd(W)}$ g ${dry ? 'から、蒸発した $x$ g をひく' : `に、加えた $x$ g をたす`}`,
      fig: fig(2),
      tween: (u) => fig(2, Math.min(1, 0.02 + u)),
      ms: 1700,
      quiz: askExp(`${after}の、食塩水の重さは？`, eW, [
        [nd(W), dry ? '水がへった分だけ、軽くなるよ' : '加えた分だけ、重くなるよ'],
        ['x', `それは、${thing}だけの重さだよ`],
        [dry ? `${nd(W)}+x` : `${nd(W)}-x`, dry ? '蒸発すると、水はへっていくよ' : '加えると、ふえるよ'],
      ]),
      why: why(`${xs}を${dry ? '蒸発させる' : '加える'}と、濃度はどうなるの？`, add ? '食塩の量は同じで、全体がふえるので、**濃度は下がる**（うすくなる）。' : dry ? '食塩の量は同じで、全体がへるので、**濃度は上がる**（こくなる）。' : '食塩がふえるので、**濃度は上がる**。食塩水全体の重さも、いっしょにふえる。', [
        {
          play: [0, 1 / 3, 2 / 3, 1].map((u) => {
            const wt = w0 + (w1 - w0) * u,
              st = s0 + (s1 - s0) * u;
            return sheet(`濃度は${r1((100 * st) / wt)}%`, [(y) => cups('one', [{ conc: (100 * st) / wt, text: `${r1((100 * st) / wt)}"%"`, level: lv(wt), salt: { k: (0.55 * st) / sb, v: salt && u > 0 ? '食塩（ふえる）' : `食塩 ${nd(m0)} 'g'${salt ? '' : '（変わらない）'}`, ...(salt ? { split: [s0 / st, 1 - s0 / st], pens: ['b', 'a'] as Pen[] } : {}) } }], { y, h: 66 })]);
          }),
          note: salt ? '加えた食塩の分だけ、下の帯がのびる' : '水の量と色が変わっても、下の帯（食塩）は変わらない',
        },
      ], salt ? '食塩を加えると、食塩も、食塩水全体も、**両方とも**、$x$ g ふえるよ。' : undefined),
    });
    s.b.group({
      label: '食塩の量を表す',
      goal: `はじめと、${after}の、食塩の量を書く`,
      desc: `はじめは $${nd(m0)}$ g、${after}は $${eS}$ g`,
      quiz: [
        ...choose(`はじめに入っている食塩の重さは、どれ？`, `$${nd(W)}×${Fp}=${nd(m0)}$（g）`, [
          [`$${nd(W)}×${nd(p)}=${nd(qmul(W, p))}$（g）`, `$${nd(p)}$% は $${Fp}$ だよ。食塩水より重くなってしまうね`],
          [`$${nd(p)}$ g`, `$${nd(p)}$ g になるのは、食塩水が $100$ g のときだよ`],
          [`$${nd(W)}-${nd(p)}=${nd(qsub(W, p))}$（g）`, `$${nd(p)}$% は割合。$${nd(p)}$ g ではないよ`],
        ]),
        ...askExp(`${after}の食塩を、濃度から表すと？`, eS, [
          [nx(Fr), `$x$ g は、${thing}だけの重さ。食塩水全体は $(${eW})$ g だよ`],
          [`${Fp}(${eW})`, `濃度は、もう $${nd(r)}$% になっているよ`],
          [`${nd(r)}(${eW})`, `$${nd(r)}$% は $${Fr}$ だよ`],
        ]),
      ],
    });
    s.b.step(name('はじめの食塩', `${nd(W)}×${Fp}=${nd(m0)}`), {
      label: 'はじめの食塩の量',
      desc: `$${nd(W)}$ g の $${nd(p)}$% が食塩。$${nd(m0)}$ g`,
      fig: fig(3),
      why: why('食塩の量は、なぜかけ算なの？', `$${nd(p)}$% は、全体を $100$ に分けた $${nd(p)}$ 個分。だから $${Fp}$ をかける。`, [{ lines: ctr(`${nd(W)}÷100=${nd(qdiv(W, Q(100)))}`), note: `$1$% 分の重さ（g）` }, { lines: ctr(`${nd(qdiv(W, Q(100)))}×${nd(p)}=${nd(m0)}`), note: `$${nd(p)}$% 分の重さ（g）` }]),
    });
    if (salt) s.b.step([name('はじめの食塩', `${nd(W)}×${Fp}=${nd(m0)}`), name(`${after}の食塩`, `${nd(m0)}+x`)], { label: '食塩がふえた分をたす', desc: `加えた食塩 $x$ g の分だけ、食塩がふえる`, fig: fig(4) });
    s.b.step(salt ? [name(`${after}の食塩`, `${nd(m0)}+x`), name('濃度から表すと', eS)] : [name('はじめの食塩', nd(m0)), name(`${after}の食塩`, eS)], { label: '濃度から表す', desc: `$(${eW})$ g の $${nd(r)}$% が食塩だから、$(${eW})×${Fr}$`, fig: fig(5) });
    const rhs = salt ? `${nd(m0)}+x` : nd(m0);
    s.equate(eq(eS, rhs), {
      same: '食塩の量',
      desc: salt ? '同じ「加えた後の食塩の量」を2通りに表したので、等しい' : `${add ? '水を加えても' : '水が蒸発しても'}、食塩の量は $${nd(m0)}$ g のまま変わらない`,
      fig: fig(6),
      quiz: [
        ...askSame(salt ? '2通りに表した、加えた後の食塩の量' : `はじめの食塩の量と、${after}の食塩の量`, [
          ['はじめの濃度と、後の濃度', `$${nd(p)}$% と $${nd(r)}$% で、ちがうよ`],
          ['はじめの食塩水の重さと、後の重さ', `$x$ g だけ、ちがうよ`],
        ]),
        ...askEq(`${eS}=${rhs}`, [
          salt ? [`${eS}=${nd(m0)}`, '食塩を加えたので、食塩の量もふえているよ'] : [`${nx(Fr)}=${nd(m0)}`, `$${nd(r)}$% になるのは、食塩水全体の $(${eW})$ g だよ`],
          [`${Fp}(${eW})=${rhs}`, `濃度は、もう $${nd(r)}$% になっているよ`],
          [`${eW}=${rhs}`, `左辺は食塩水の重さ。右辺は食塩の重さだよ`],
        ]),
      ],
      why: why('なぜ、食塩の量で式をつくるの？', salt ? '濃度も重さも変わるけれど、**食塩の量なら、たし算**で表せるから。' : `濃度も重さも変わる中で、**食塩の量だけは変わらない**から。`, [
        { fig: fig(6), note: salt ? '下の帯は、はじめの食塩と、加えた食塩をつないだもの' : '下の2本の帯は、同じ長さ' },
      ], `**濃度は、たしたりひいたりできない**。$${nd(p)}$% から $${nd(r)}$% になったからといって、$${nd(qabs(qsub(p, r)))}$% 分の${xs}を考えても、答えは出ないよ。`),
    });
    const DQ = Q(D),
      rK = qdiv(qmul(r, DQ), Q(100));
    const E = new LinEq(`${nd(rK) === '1' ? '' : nd(rK)}(${eW})`, salt ? `${nd(qmul(m0, DQ))}+${nx(D)}` : nd(qmul(m0, DQ)));
    s.times100(E, {
      before: `${eS}=${rhs}`,
      by: D,
      ng: [
        [`${nd(rK)}(${eW})=${rhs}`, `右辺にも、$${D}$ をかけるよ`],
        salt && [`${nd(rK)}(${eW})=${nd(qmul(m0, DQ))}+x`, `右辺の $x$ にも、$${D}$ をかけるよ`],
        [`${nd(rK)}(${nd(qmul(W, DQ))}${dry ? '-' : '+'}${nx(D)})=${salt ? `${nd(qmul(m0, DQ))}+${nx(D)}` : nd(qmul(m0, DQ))}`, `分数とかっこの中の両方にかけると、かけすぎになるよ`],
        [`${nd(rK)}(${eW})=${nd(qmul(m0, Q(10)))}`, `右辺は、$${nd(m0)}×${D}$ だよ`],
      ],
    });
    s.solve(E);
    if (!good) {
      s.check(name(thing, nd(x)), { ok: false, desc: '重さが、負の数になってしまう', why: whyFit('amount', '重さ') });
      return s.none(`${add ? '水を加えても' : dry ? '水を蒸発させても' : '食塩を加えても'}、${td(r)}% にはならない`, {
        desc: add ? '水を加えると、濃度は下がるだけ' : '濃度は、上がるだけ',
        check: `はじめは $${nd(p)}$%。${add ? `水を加えると、それより低くなる。$${nd(r)}$% は、はじめより高い。` : `${dry ? '水を蒸発させると' : '食塩を加えると'}、それより高くなる。$${nd(r)}$% は、はじめより低い。`}`,
      });
    }
    s.check(ctr(`${nd(m1)}÷${nd(W1)}×100=${nd(r)}`), { desc: `食塩 $${nd(m1)}$ g、食塩水 $${nd(W1)}$ g なので、濃度は $${nd(r)}$%。問題と合う`, fig: fig(7), why: whyFit('amount', `${thing}の重さ`) });
    s.answer(`${thing}は **${td(x)} g**`, {
      desc: `$x$ は、${thing}の重さだった`,
      quiz: choose('きかれたことに、どう答える？', `$${nd(x)}$ g`, [
        [`$${nd(W1)}$ g`, `それは、${after}の食塩水の重さだよ`],
        [`$${nd(m0)}$ g`, 'それは、食塩の重さだよ'],
        [`$${nd(x)}$%`, '$x$ は重さ。単位は g だよ'],
      ]),
    });
    const w = qsub(W, m0),
      h = qdiv(qsub(Q(100), r), Q(100));
    return s.done({
      check: salt
        ? `べつの考え方：水は $${nd(W)}-${nd(m0)}=${nd(w)}$ g のまま。これが後の $${nd(qsub(Q(100), r))}$% だから、食塩水は $${nd(w)}÷${nd(h)}=${nd(W1)}$ g。ふえたのは $${nd(x)}$ g。`
        : `べつの考え方：食塩 $${nd(m0)}$ g が $${nd(r)}$% にあたる食塩水は、$${nd(m0)}÷${nd(qdiv(r, Q(100)))}=${nd(W1)}$ g。はじめより $${nd(x)}$ g ${dry ? '少ない' : '多い'}。`,
    });
  },
};

/* ---- まぜる図（salt2・salt3 で使う） ---- */

interface Mix {
  id: string;
  /** 濃度 */
  c: readonly [Rat, Rat, Rat];
  /** 図での重さ・食塩の量（A・B・まぜた後） */
  w: readonly [number, number, number];
  m: readonly [number, number, number];
}
interface MixText {
  w: readonly [string, string, string];
  s: readonly [string, string, string];
  pen?: readonly (Pen | undefined)[];
  hot?: readonly number[];
  ops?: boolean;
}
const mixFig = (M: Mix, t: MixText, alt: string): Scene => {
  const big = Math.max(...M.w),
    sb = Math.max(...M.m);
  const cup = (i: 0 | 1 | 2): Cup => ({
    conc: val(M.c[i]),
    text: `${nd(M.c[i])}"%"`,
    weight: t.w[i],
    ...(t.pen?.[i] ? { pen: t.pen[i]! } : {}),
    level: (0.92 * M.w[i]) / big,
    salt: { k: M.m[i] / sb, v: t.s[i], hot: t.hot?.includes(i) ?? false, ...(i === 2 ? { split: [M.m[0] / M.m[2], M.m[1] / M.m[2]], pens: ['c', 'd'] as Pen[] } : { pens: [i ? 'd' : 'c'] as Pen[] }) },
  });
  return sheet(alt, [(y) => cups(M.id, [cup(0), cup(1), cup(2)], { y, ops: ['+', '→'], saltOps: t.ops ? ['+', '='] : [null, null], tall: true })]);
};
/** まぜると、食塩の帯がつながる。濃度はたし算にならない */
const whyMix = (M: Mix): Why => {
  const [p, q, r] = M.c,
    big = Math.max(...M.w),
    sb = Math.max(...M.m);
  const f = (n: number): Scene => {
    const A: Cup = { conc: val(p), text: n ? '' : `${nd(p)}"%"`, level: n ? 0 : (0.92 * M.w[0]) / big, ...(n ? {} : { salt: { k: M.m[0] / sb, ids: ['A'], pens: ['c'] } }) };
    const B: Cup = { conc: val(q), text: n > 1 ? '' : `${nd(q)}"%"`, level: n > 1 ? 0 : (0.92 * M.w[1]) / big, ...(n > 1 ? {} : { salt: { k: M.m[1] / sb, ids: ['B'], pens: ['d'] } }) };
    const C: Cup = {
      conc: n === 1 ? val(p) : val(r),
      text: n === 0 ? '' : `${nd(n === 1 ? p : r)}"%"`,
      level: n === 0 ? 0 : (0.92 * (n === 1 ? M.w[0] : M.w[2])) / big,
      ...(n === 0 ? {} : { salt: n === 1 ? { k: M.m[0] / sb, ids: ['A'], pens: ['c'] as Pen[] } : { k: M.m[2] / sb, split: [M.m[0] / M.m[2], M.m[1] / M.m[2]], ids: ['A', 'B'], pens: ['c', 'd'] as Pen[], v: '食塩を合わせた量' } }),
    };
    return sheet(['まぜる前', '1つめを入れた', '2つめも入れて、まぜた'][n], [(y) => cups('mx', [A, B, C], { y, ops: ['+', '→'] })]);
  };
  const sum = qadd(p, q);
  return why('なぜ、食塩の量で式をつくるの？', '食塩の量は、まぜると**そのままたし算**になる。濃度は、たし算にならない。', [
    { play: [f(0), f(1), f(2)], note: '下の帯（食塩）が、まぜた後の入れものへ動いて、つながる' },
    { text: `${td(p)}% と ${td(q)}% をまぜても、${td(sum)}% にはならない。2つの間の濃さになる。` },
  ], `$${nd(p)}+${nd(q)}=${nd(sum)}$ や、まん中の $${nd(qdiv(sum, Q(2)))}$% と考えるまちがいが多い。まん中になるのは、**同じ重さ**をまぜたときだけ。`);
};
/** まぜた濃さが、2つの濃さの間に無いとき */
const between = (p: Rat, q: Rat, r: Rat): boolean => (val(r) - val(p)) * (val(r) - val(q)) < 0;

/* ---- salt2：2つをまぜて、決まった重さをつくる ---- */

interface Salt2 {
  p: Rat;
  q: Rat;
  r: Rat;
  M: Rat;
}
export const salt2: Word<Salt2> = {
  kind: {
    k: 'salt2',
    name: '2つの食塩水をまぜる',
    group: '割合・食塩水',
    sub: '5%と10%で8%を500g',
    form: '{0} % と {1} % の食塩水をまぜて、\n{2} % の食塩水を {3} g\nつくりたい。\nそれぞれ何 g まぜる？',
    f: [
      { name: '1つめの濃度（%）', ops: '.', size: 's' },
      { name: '2つめの濃度（%）', ops: '.', size: 's' },
      { name: 'つくりたい濃度（%）', ops: '.', size: 's' },
      { name: 'つくりたい重さ', ops: '.', size: 's' },
    ],
    ex: [vals('salt2', [5, 10, 8, 500]), vals('salt2', [3, 12, 6, 600])],
  },
  make: (t) =>
    until(() => {
      const p = t.ri(2, 12),
        q = t.ri(p + 3, 25),
        r = t.ri(p + 1, q - 1),
        M = t.ri(2, 12) * 50;
      const x = (M * (q - r)) / (q - p);
      if (x % 10 || (M * r) % 100 || 2 * r === p + q || q > 20 && q % 5) return null;
      return vals('salt2', t.chance(0.7) ? [p, q, r, M] : [q, p, r, M]);
    }),
  read: (v) => {
    const p = rPct(v.f[0], '1つめの濃度'),
      q = rPct(v.f[1], '2つめの濃度'),
      r = rPct(v.f[2], 'つくりたい濃度'),
      M = rGram(v.f[3], 'つくりたい重さ');
    if (val(p) === val(q)) throw new UserError('2つの食塩水の濃度が同じです。ちがう濃度にしてください');
    if (val(p) === val(r) || val(q) === val(r)) throw new UserError('つくりたい濃度が、まぜる食塩水と同じです。まぜる必要がないので、ちがう濃度にしてください');
    return { p, q, r, M };
  },
  text: ({ p, q, r, M }) => `${td(p)}%と${td(q)}%の食塩水から、${td(r)}%を${td(M)}g`,
  ask: ({ p, q, r, M }) => `$${nd(p)}$% の食塩水と $${nd(q)}$% の食塩水をまぜて、$${nd(r)}$% の食塩水を $${nd(M)}$ g つくりたい。それぞれ何 g まぜればよい？`,
  start: () => '2つの食塩水の重さを、それぞれ求める',
  solve({ p, q, r, M }) {
    const s = new Story();
    const D = denOf(p, q, r),
      [Fp, Fq, Fr] = [frOf(p, D), frOf(q, D), frOf(r, D)];
    const x = qdiv(qmul(M, qsub(q, r)), qsub(q, p)),
      y = qsub(M, x),
      m = qdiv(qmul(M, r), Q(100));
    const good = between(p, q, r);
    const [m1, m2] = [qdiv(qmul(x, p), Q(100)), qdiv(qmul(y, q), Q(100))];
    const MM = nd(M),
      e1 = nx(Fp),
      e2 = `${Fq}(${MM}-x)`;
    const wx = good ? val(x) : val(M) / 2,
      wy = val(M) - wx,
      sA = (wx * val(p)) / 100,
      sB = (wy * val(q)) / 100;
    const X: Mix = { id: 's', c: [p, q, r], w: [wx, wy, val(M)], m: [sA, sB, sA + sB] };
    /** n：0 はじめ、1 x、2 もう片方、3〜5 食塩の量、6 方程式、7 数を入れた */
    const fig = (n: number): Scene =>
      mixFig(
        X,
        n === 7
          ? { w: [`${nd(x)} 'g'`, `${nd(y)} 'g'`, `${MM} 'g'`], s: [`${nd(m1)} 'g'`, `${nd(m2)} 'g'`, `${nd(m)} 'g'`], hot: [0, 1, 2], ops: true }
          : {
              w: [n >= 1 ? "#a{x} 'g'" : "？'g'", n >= 2 ? `(${MM}-x) 'g'` : "？'g'", `${MM} 'g'`],
              s: [n >= 3 ? `${e1}` : '食塩 ？', n >= 4 ? e2 : '食塩 ？', n >= 5 ? `${nd(m)} 'g'` : '食塩 ？'],
              pen: [n >= 1 ? undefined : 'e', n >= 2 ? undefined : 'e', undefined],
              hot: n === 6 ? [0, 1, 2] : n >= 3 ? [n - 3] : [],
              ops: n === 6,
            },
        `${td(p)}%と${td(q)}%の食塩水をまぜて、${td(r)}%の食塩水${td(M)}gをつくる図。下の帯は食塩の量${['', `。${td(p)}%の食塩水は x g`, `。${td(q)}%の食塩水は残りの重さ`, '。1つめの食塩の量', '。2つめの食塩の量', `。まぜた後の食塩は${td(m)}g`, '。食塩の量をたすと、まぜた後の食塩になる', '。数を入れて確かめた'][n]}`,
      );
    const A = `${td(p)}%の食塩水`,
      B = `${td(q)}%の食塩水`;
    s.draw(fig(0), { desc: '下の帯は、とけている食塩の量。まぜると、食塩もいっしょになる' });
    s.let(`${A}の重さ`, 'g', {
      fig: fig(1),
      desc: `$${nd(p)}$% の食塩水を $x$ g まぜるとする`,
      ng: [
        ['まぜた後の濃度', `$${nd(r)}$% と、もう分かっているよ`],
        ['まぜた後の重さ', `$${MM}$ g と、もう分かっているよ`],
        ['まぜた後の食塩の重さ', `$${MM}$ g の $${nd(r)}$% なので、計算で出せるよ`],
      ],
      why: whyConc(p),
    });
    s.put(name(`${B}の重さ`, `${MM}-x`), {
      label: 'もう片方の重さを表す',
      goal: `${B}の重さを、x の式で書く`,
      desc: `合わせて $${MM}$ g だから、残りは $(${MM}-x)$ g`,
      fig: fig(2),
      quiz: askExp(`${B}は、何 g まぜる？`, `${MM}-x`, [
        ['x', '2つの重さが、同じとはかぎらないよ'],
        [`x-${MM}`, `全体のほうが重いよ。順番を見直そう`],
        [`${MM}+x`, '全体より重くなってしまうよ'],
      ]),
    });
    s.b.group({
      label: '食塩の量を表す',
      goal: '3つの食塩水に入っている、食塩の量を書く',
      desc: `$${e1}$ g と $${e2}$ g、まぜた後は $${nd(m)}$ g`,
      quiz: [
        ...askExp(`${B}に入っている食塩は？`, e2, [
          [nx(Fq), `${B}の重さは、$(${MM}-x)$ g だよ`],
          [`${nd(q)}(${MM}-x)`, `$${nd(q)}$% は $${Fq}$ だよ`],
          [`${Fp}(${MM}-x)`, `こちらの濃度は $${nd(q)}$% だよ`],
        ]),
      ],
    });
    s.b.step(name('1つめの食塩', e1), { label: '1つめの食塩の量', desc: `$x$ g の $${nd(p)}$% だから、$x×${Fp}$`, fig: fig(3), why: why('食塩の量は、なぜかけ算なの？', `$${nd(p)}$% は、全体を $100$ に分けた $${nd(p)}$ 個分。だから $${Fp}$ をかける。`, [{ lines: ctr(`200×${Fp}=${nd(qmul(Q(2), p))}`), note: `もし $200$ g なら、食塩は $${nd(qmul(Q(2), p))}$ g` }, { lines: ctr(`x×${Fp}=${e1}`), note: '$x$ g でも、同じように計算する' }]) });
    s.b.step([name('1つめの食塩', e1), name('2つめの食塩', e2)], { label: '2つめの食塩の量', desc: `$(${MM}-x)$ g の $${nd(q)}$% だから、$(${MM}-x)×${Fq}$`, fig: fig(4) });
    s.b.step(name('まぜた後の食塩', `${MM}×${Fr}=${nd(m)}`), { label: 'まぜた後の食塩の量', desc: `$${MM}$ g の $${nd(r)}$%。これは計算できて、$${nd(m)}$ g`, fig: fig(5) });
    s.equate(eq(`${e1}+${e2}`, nd(m)), {
      same: '食塩の量',
      desc: '2つの食塩水の食塩を合わせると、まぜた後の食塩の量になる',
      fig: fig(6),
      quiz: [
        ...askSame('2つの食塩水の食塩を合わせた量と、まぜた後の食塩の量', [
          ['2つの濃度の和と、まぜた後の濃度', '濃度は、たし算にならないよ'],
          ['2つの食塩水に入っている、食塩の量', '同じだとは、かぎらないよ'],
        ]),
        ...askEq(`${e1}+${e2}=${nd(m)}`, [
          [`${e1}+${e2}=${MM}`, `左辺は食塩の量。$${MM}$ g は、食塩水全体の重さだよ`],
          [`${e1}+${nx(Fq)}=${nd(m)}`, `${B}は、$(${MM}-x)$ g だよ`],
          [`${e1}+${e2}=${nd(r)}`, `$${nd(r)}$ は濃度。食塩の量は $${nd(m)}$ g だよ`],
        ]),
      ],
      why: whyMix(X),
    });
    const DQ = Q(D),
      [Kp, Kq] = [qdiv(qmul(p, DQ), Q(100)), qdiv(qmul(q, DQ), Q(100))],
      c1 = nd(Kp) === '1' ? '' : nd(Kp),
      c2 = nd(Kq) === '1' ? '' : nd(Kq);
    const E = new LinEq(`${nx(c1)}+${c2}(${MM}-x)`, nd(qmul(m, DQ)));
    s.times100(E, {
      before: `${e1}+${e2}=${nd(m)}`,
      by: D,
      ng: [
        [`${nx(c1)}+${c2}(${MM}-x)=${nd(m)}`, `右辺にも、$${D}$ をかけるよ`],
        [`${nx(c1)}+${c2}(${nd(qmul(M, DQ))}-${nx(D)})=${nd(qmul(m, DQ))}`, '分数とかっこの中の両方にかけると、かけすぎになるよ'],
        [`${nx(c1)}+${nx(c2)}=${nd(qmul(m, DQ))}`, `かっこの中の $${MM}$ を、わすれているよ`],
      ],
    });
    s.solve(E);
    if (!good) {
      s.check([name(A, nd(x)), name(B, `${MM}-${val(x) < 0 ? `(${nd(x)})` : nd(x)}=${nd(y)}`)], { ok: false, desc: '片方の重さが、負の数になってしまう', why: whyFit('amount', '重さ') });
      const [lo, hi] = val(p) < val(q) ? [p, q] : [q, p];
      return s.none(`この2つをまぜても、${td(r)}% にはならない`, { desc: `まぜた濃さは、$${nd(lo)}$% と $${nd(hi)}$% の間になる`, check: `いちばんうすくて $${nd(lo)}$%、いちばんこくて $${nd(hi)}$%。$${nd(r)}$% は、その外にある。` });
    }
    s.check(ctr(`${nd(m1)}+${nd(m2)}=${nd(m)}`), { desc: `$${nd(x)}$ g の $${nd(p)}$% は $${nd(m1)}$ g、$${nd(y)}$ g の $${nd(q)}$% は $${nd(m2)}$ g。合わせると合う`, fig: fig(7), why: whyFit('amount', '重さ') });
    s.answer(`${A} **${td(x)} g**、${B} **${td(y)} g**`, {
      desc: `${B}は $${MM}-${nd(x)}=${nd(y)}$（g）`,
      quiz: choose('きかれたことに、どう答える？', `$${nd(p)}$% を $${nd(x)}$ g、$${nd(q)}$% を $${nd(y)}$ g`, [
        nd(x) !== nd(y) && [`$${nd(p)}$% を $${nd(y)}$ g、$${nd(q)}$% を $${nd(x)}$ g`, '$x$ は、どちらの重さだったかな？'],
        [`$${nd(p)}$% を $${nd(x)}$ g`, 'もう片方の重さも、きかれているよ'],
        [`$${nd(p)}$% を $${nd(m1)}$ g、$${nd(q)}$% を $${nd(m2)}$ g`, 'それは、食塩の重さだよ'],
      ]),
    });
    const base = qdiv(qmul(M, p), Q(100)),
      lack = qsub(m, base),
      dv = qsub(q, p);
    return s.done({ check: `べつの考え方：全部が $${nd(p)}$% なら、食塩は $${nd(base)}$ g で、$${nd(qabs(lack))}$ g ${lack.n > 0 ? '足りない' : '多い'}。$100$ g を $${nd(q)}$% に変えるごとに $${nd(qabs(dv))}$ g ${dv.n > 0 ? 'ふえる' : 'へる'}ので、$${nd(q)}$% は $${nd(qabs(lack))}÷${nd(qabs(dv))}×100=${nd(y)}$ g。` });
  },
};

/* ---- salt3：もう1つの食塩水を加える ---- */

interface Salt3 {
  p: Rat;
  W: Rat;
  q: Rat;
  r: Rat;
}
export const salt3: Word<Salt3> = {
  kind: {
    k: 'salt3',
    name: '食塩水をもう1つ加える',
    group: '割合・食塩水',
    sub: '5%200gに10%を何g？',
    form: '{0} % の食塩水 {1} g に、\n{2} % の食塩水を加えて、\n{3} % にしたい。何 g 加える？',
    f: [
      { name: 'はじめの濃度（%）', ops: '.', size: 's' },
      { name: 'はじめの食塩水の重さ', ops: '.', size: 's' },
      { name: '加える食塩水の濃度（%）', ops: '.', size: 's' },
      { name: 'つくりたい濃度（%）', ops: '.', size: 's' },
    ],
    ex: [vals('salt3', [5, 200, 10, 8]), vals('salt3', [12, 300, 4, 9])],
  },
  make: (t) =>
    until(() => {
      const p = t.ri(2, 15),
        q = t.ri(2, 20),
        W = t.ri(2, 12) * 50;
      if (Math.abs(p - q) < 3) return null;
      const r = t.ri(Math.min(p, q) + 1, Math.max(p, q) - 1);
      const x = (W * (r - p)) / (q - r);
      if (x % 10 || x > 900 || x < 30 || x === W || (W * p) % 100) return null;
      return vals('salt3', [p, W, q, r]);
    }),
  read: (v) => {
    const p = rPct(v.f[0], 'はじめの濃度'),
      W = rGram(v.f[1], 'はじめの食塩水の重さ'),
      q = rNum(v.f[2], '加える食塩水の濃度', { noFrac: true });
    /* 0% は水、100% は食塩そのもの。べつの型で解けるので、そちらを教える */
    if (q.n === 0) throw new UserError('0% は、ただの水です。「水を加える・蒸発させる」で「水を加えて」をえらんでください');
    if (val(q) === 100) throw new UserError('100% は、食塩そのものです。「水を加える・蒸発させる」で「食塩を加えて」をえらんでください');
    rPct(v.f[2], '加える食塩水の濃度');
    const r = rPct(v.f[3], 'つくりたい濃度');
    if (val(p) === val(q)) throw new UserError('2つの食塩水の濃度が同じです。ちがう濃度にしてください');
    if (val(p) === val(r)) throw new UserError('つくりたい濃度が、はじめと同じです。ちがう濃度にしてください');
    if (val(q) === val(r)) throw new UserError('つくりたい濃度が、加える食塩水と同じです。いくら加えても同じにはならないので、ちがう濃度にしてください');
    return { p, W, q, r };
  },
  text: ({ p, W, q, r }) => `${td(p)}%の食塩水${td(W)}gに${td(q)}%を加えて、${td(r)}%にする`,
  ask: ({ p, W, q, r }) => `$${nd(p)}$% の食塩水が $${nd(W)}$ g ある。これに $${nd(q)}$% の食塩水を加えて、$${nd(r)}$% の食塩水をつくりたい。$${nd(q)}$% の食塩水を何 g 加えればよい？`,
  start: (p) => `加える ${td(p.q)}% の食塩水の重さを求める`,
  solve({ p, W, q, r }) {
    const s = new Story();
    const D = denOf(p, q, r),
      [Fp, Fq, Fr] = [frOf(p, D), frOf(q, D), frOf(r, D)];
    const x = qdiv(qmul(W, qsub(r, p)), qsub(q, r)),
      T = qadd(W, x);
    const good = between(p, q, r);
    const m0 = qdiv(qmul(W, p), Q(100)),
      m1 = qdiv(qmul(x, q), Q(100)),
      m2 = qadd(m0, m1);
    const e1 = nx(Fq),
      e2 = `${Fr}(${nd(W)}+x)`;
    const wx = good ? val(x) : val(W),
      sA = val(m0),
      sB = (wx * val(q)) / 100;
    const X: Mix = { id: 's', c: [p, q, r], w: [val(W), wx, val(W) + wx], m: [sA, sB, sA + sB] };
    /** n：0 はじめ、1 x、2 まぜた重さ、3〜5 食塩の量、6 方程式、7 数を入れた */
    const fig = (n: number): Scene =>
      mixFig(
        X,
        n === 7
          ? { w: [`${nd(W)} 'g'`, `${nd(x)} 'g'`, `${nd(T)} 'g'`], s: [`${nd(m0)} 'g'`, `${nd(m1)} 'g'`, `${nd(m2)} 'g'`], hot: [0, 1, 2], ops: true }
          : {
              w: [`${nd(W)} 'g'`, n >= 1 ? "#a{x} 'g'" : "？'g'", n >= 2 ? `(${nd(W)}+x) 'g'` : "？'g'"],
              s: [n >= 3 ? `${nd(m0)} 'g'` : '食塩 ？', n >= 4 ? e1 : '食塩 ？', n >= 5 ? e2 : '食塩 ？'],
              pen: [undefined, n >= 1 ? undefined : 'e', n >= 2 ? undefined : 'e'],
              hot: n === 6 ? [0, 1, 2] : n >= 3 ? [n - 3] : [],
              ops: n === 6,
            },
        `${td(p)}%の食塩水${td(W)}gに${td(q)}%の食塩水を加えて、${td(r)}%にする図。下の帯は食塩の量${['', '。加える食塩水は x g', '。まぜた後の重さを表した', `。はじめの食塩は${td(m0)}g`, '。加える食塩水の食塩の量', '。まぜた後の食塩の量', '。食塩の量をたすと、まぜた後の食塩になる', '。数を入れて確かめた'][n]}`,
      );
    const B = `${td(q)}%の食塩水`;
    s.draw(fig(0), { desc: '下の帯は、とけている食塩の量。加えると、食塩もふえる' });
    s.let(`加える${B}の重さ`, 'g', {
      fig: fig(1),
      desc: `$${nd(q)}$% の食塩水を $x$ g 加えるとする`,
      ng: [
        ['はじめの食塩水の重さ', `$${nd(W)}$ g と、もう分かっているよ`],
        ['まぜた後の濃度', `$${nd(r)}$% と、もう分かっているよ`],
        ['はじめに入っていた食塩の重さ', `$${nd(W)}$ g の $${nd(p)}$% なので、計算で出せるよ`],
      ],
      why: whyConc(q),
    });
    s.put(name('まぜた後の重さ', `${nd(W)}+x`), {
      label: 'まぜた後の重さを表す',
      goal: 'まぜた後の、食塩水全体の重さを書く',
      desc: `はじめの $${nd(W)}$ g に、加えた $x$ g をたす`,
      fig: fig(2),
      quiz: askExp('まぜた後の、食塩水の重さは？', `${nd(W)}+x`, [
        ['x', 'それは、加えた分だけの重さだよ'],
        [nd(W), '加えた分だけ、重くなるよ'],
        [nx(nd(W)), '重さは、たし算で合わせるよ'],
      ]),
    });
    s.b.group({
      label: '食塩の量を表す',
      goal: '3つの食塩水に入っている、食塩の量を書く',
      desc: `$${nd(m0)}$ g と $${e1}$ g、まぜた後は $${e2}$ g`,
      quiz: [
        ...askExp('まぜた後の食塩の量は、どれ？', e2, [
          [nx(Fr), `まぜた後の食塩水は、$(${nd(W)}+x)$ g だよ`],
          [`${nd(r)}(${nd(W)}+x)`, `$${nd(r)}$% は $${Fr}$ だよ`],
          [`${Fq}(${nd(W)}+x)`, `まぜた後の濃度は $${nd(r)}$% だよ`],
        ]),
      ],
    });
    s.b.step(name('はじめの食塩', `${nd(W)}×${Fp}=${nd(m0)}`), { label: 'はじめの食塩の量', desc: `$${nd(W)}$ g の $${nd(p)}$%。これは計算できて、$${nd(m0)}$ g`, fig: fig(3), why: why('食塩の量は、なぜかけ算なの？', `$${nd(p)}$% は、全体を $100$ に分けた $${nd(p)}$ 個分。だから $${Fp}$ をかける。`, [{ lines: ctr(`${nd(W)}÷100=${nd(qdiv(W, Q(100)))}`), note: '$1$% 分の重さ（g）' }, { lines: ctr(`${nd(qdiv(W, Q(100)))}×${nd(p)}=${nd(m0)}`), note: `$${nd(p)}$% 分の重さ（g）` }]) });
    s.b.step([name('はじめの食塩', nd(m0)), name('加える食塩', e1)], { label: '加える分の食塩の量', desc: `$x$ g の $${nd(q)}$% だから、$x×${Fq}$`, fig: fig(4) });
    s.b.step(name('まぜた後の食塩', e2), { label: 'まぜた後の食塩の量', desc: `$(${nd(W)}+x)$ g の $${nd(r)}$% だから、$(${nd(W)}+x)×${Fr}$`, fig: fig(5) });
    s.equate(eq(`${nd(m0)}+${e1}`, e2), {
      same: '食塩の量',
      desc: 'はじめの食塩と、加えた食塩を合わせると、まぜた後の食塩の量になる',
      fig: fig(6),
      quiz: [
        ...askSame('2つの食塩を合わせた量と、まぜた後の食塩の量', [
          ['2つの濃度の和と、まぜた後の濃度', '濃度は、たし算にならないよ'],
          ['はじめの食塩の量と、まぜた後の食塩の量', '加えた食塩水にも、食塩が入っているよ'],
        ]),
        ...askEq(`${nd(m0)}+${e1}=${e2}`, [
          [`${nd(m0)}=${e2}`, '加えた食塩水にも、食塩が入っているよ'],
          [`${nd(m0)}+${e1}=${nx(Fr)}`, `まぜた後の食塩水は、$(${nd(W)}+x)$ g だよ`],
          [`${nd(m0)}+${e1}=${nd(r)}`, `$${nd(r)}$ は濃度。右辺も、食塩の量にしよう`],
        ]),
      ],
      why: whyMix(X),
    });
    const DQ = Q(D),
      K = (c: Rat): string => (nd(qdiv(qmul(c, DQ), Q(100))) === '1' ? '' : nd(qdiv(qmul(c, DQ), Q(100)))),
      M0 = nd(qmul(m0, DQ));
    const E = new LinEq(`${M0}+${nx(K(q))}`, `${K(r)}(${nd(W)}+x)`);
    s.times100(E, {
      before: `${nd(m0)}+${e1}=${e2}`,
      by: D,
      ng: [
        [`${nd(m0)}+${nx(K(q))}=${K(r)}(${nd(W)}+x)`, `$${nd(m0)}$ にも、$${D}$ をかけるよ`],
        [`${M0}+${nx(K(q))}=${K(r)}(${nd(qmul(W, DQ))}+${nx(D)})`, '分数とかっこの中の両方にかけると、かけすぎになるよ'],
        [`${M0}+${nx(K(q))}=${nx(K(r))}`, `かっこの中の $${nd(W)}$ を、わすれているよ`],
      ],
    });
    s.solve(E);
    if (!good) {
      const [lo, hi] = val(p) < val(q) ? [p, q] : [q, p];
      s.check(name('加える重さ', nd(x)), { ok: false, desc: '重さが、負の数になってしまう', why: whyFit('amount', '重さ') });
      return s.none(`この2つをまぜても、${td(r)}% にはならない`, { desc: `まぜた濃さは、$${nd(lo)}$% と $${nd(hi)}$% の間になる`, check: `いちばんうすくて $${nd(lo)}$%、いちばんこくて $${nd(hi)}$%。$${nd(r)}$% は、その外にある。` });
    }
    s.check(ctr(`(${nd(m0)}+${nd(m1)})÷${nd(T)}×100=${nd(r)}`), { desc: `食塩は合わせて $${nd(m2)}$ g、食塩水は $${nd(T)}$ g。濃度は $${nd(r)}$% になる`, fig: fig(7), why: whyFit('amount', '重さ') });
    s.answer(`加える${B}は **${td(x)} g**`, {
      desc: `$x$ は、加える${B}の重さだった`,
      quiz: choose('きかれたことに、どう答える？', `$${nd(x)}$ g`, [
        [`$${nd(T)}$ g`, 'それは、まぜた後の重さだよ'],
        [`$${nd(m1)}$ g`, 'それは、加えた分に入っている食塩の重さだよ'],
        [`$${nd(x)}$%`, '$x$ は重さ。単位は g だよ'],
      ]),
    });
    const d1 = qabs(qsub(r, p)),
      d2 = qabs(qsub(q, r)),
      need = qdiv(qmul(W, d1), Q(100)),
      hi = val(r) > val(p);
    return s.done({ check: `べつの考え方：はじめの $${nd(W)}$ g を $${nd(r)}$% とみると、食塩は $${nd(need)}$ g ${hi ? '足りない' : '多い'}。加える $${nd(q)}$% は、$100$ g ごとに $${nd(d2)}$ g ${hi ? '多い' : '少ない'}ので、$${nd(need)}÷${nd(d2)}×100=${nd(x)}$ g でつり合う。` });
  },
};
