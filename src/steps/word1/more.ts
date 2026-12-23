/* 教科書の例題やワークのはじめに、かならず出てくる型。
 *   each  同じものを何個か買ったときの、1つ分の値段（おつりの形も）
 *   split 1つの量を2人で分ける（ちがい・何倍）
 *   short 持っているお金で買うと、余る・足りない */
import { Q, qadd, qdiv, qmul, qsub } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { LinEq } from '../../kit/algebra.ts';
import { choose, tsu, why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { Story, askEq, askExp, askSame, name, whyFit } from '../../kit/story.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { PW, at, bars, sheet, type BarPart, type BarRow } from '../../figure/story.ts';
import { txt, type Pen, type Scene } from '../../figure/scene.ts';
import { inP, isNat, isPos, nd, num, nx, pd, steps10, type Word } from './word.ts';

const tail = (b: number): string => (b > 0 ? `+${b}` : b < 0 ? `-${-b}` : '');
/** 「5x+100」「2x-10」「3x」 */
const lin = (a: number, b: number): string => `${nx(a)}${tail(b)}`;

/* ---- each：1つ分の値段 ---- */

const GOODS = {
  note: { a: 'ノート', u: '冊', other: '消しゴム', p: [90, 180], q: [50, 120] },
  cake: { a: 'ケーキ', u: '個', other: '箱', p: [260, 420], q: [50, 100] },
  pen: { a: 'ボールペン', u: '本', other: '定規', p: [80, 150], q: [90, 200] },
} as const;
type Goods = keyof typeof GOODS;
interface Each {
  it: Goods;
  n: number;
  /** いっしょに買った品物の値段（無ければ 0） */
  b: number;
  /** 出したお金（おつりが無ければ、代金の合計） */
  T: number;
  /** おつり（無ければ 0） */
  c: number;
}
export const each: Word<Each> = {
  kind: {
    k: 'each',
    name: '1つ分の値段',
    group: '代金と個数',
    sub: 'ノート5冊と100円の消しゴムで850円、おつり',
    form: '{a}を買う数は {0}。\n{1} 円の品物も1つ買って\n{2} 円出すと、\nおつりは {3} 円',
    f: [
      { name: '買った数', ops: '', size: 's' },
      { name: 'ほかの品物の値段', ops: '', size: 'm' },
      { name: '出したお金', ops: '', size: 'm' },
      { name: 'おつり', ops: '', size: 'm' },
    ],
    o: [{ name: '品物', items: [{ v: 'note', t: 'ノート' }, { v: 'cake', t: 'ケーキ' }, { v: 'pen', t: 'ボールペン' }] }],
    ex: [vals('each', [5, 100, 850, 0], ['note']), vals('each', [3, 0, 1000, 280], ['pen']), vals('each', [2, 80, 1000, 220], ['cake'])],
    note: 'ほかの品物やおつりが無いときは 0 を入れる',
  },
  make: (t) =>
    until(() => {
      const it = t.pick(['note', 'cake', 'pen'] as const),
        G = GOODS[it];
      const x = steps10(t, G.p[0], G.p[1]),
        n = t.ri(3, 8),
        b = t.chance(0.75) ? steps10(t, G.q[0], G.q[1]) : 0,
        cost = n * x + b;
      if (t.chance(0.5)) return b ? vals('each', [n, b, cost, 0], [it]) : null;
      const T = cost < 1000 ? 1000 : cost < 2000 ? 2000 : 5000;
      return T === cost || T - cost > 900 ? null : vals('each', [n, b, T, T - cost], [it]);
    }),
  read: (v) => {
    const it = rOpt(v, 0, ['note', 'cake', 'pen'] as const);
    const n = rInt(v.f[0], '買った数', { min: 1, max: 1000 }),
      b = v.f[1].length ? rInt(v.f[1], 'ほかの品物の値段', { min: 0, max: 100000 }) : 0,
      T = rInt(v.f[2], '出したお金', { min: 1, max: 1000000 }),
      c = v.f[3].length ? rInt(v.f[3], 'おつり', { min: 0, max: 1000000 }) : 0;
    if (c >= T) throw new UserError('おつりは、出したお金より少なくしてください');
    if (b + c >= T) throw new UserError('ほかの品物の値段とおつりを合わせると、出したお金より多くなっています。出したお金を大きくしてください');
    return { it, n, b, T, c };
  },
  text: ({ it, n, b, T, c }) => `${GOODS[it].a}${n}${GOODS[it].u}${b ? `と${b}円の${GOODS[it].other}` : ''}${c ? `、${T}円出しておつり${c}円` : `で${T}円`}`,
  ask: ({ it, n, b, T, c }) => {
    const G = GOODS[it];
    return `同じ${G.a}を $${n}$ ${G.u}${b ? `と、$${b}$ 円の${G.other}を1つ` : ''}買${c ? `って $${T}$ 円出すと、おつりは $${c}$ 円だった。` : `うと、代金の合計は $${T}$ 円だった。`}${G.a}1${G.u}の値段は何円？`;
  },
  start: ({ it }) => `${GOODS[it].a}1${GOODS[it].u}の値段を求める`,
  solve({ it, n, b, T, c }) {
    const G = GOODS[it],
      one = `${G.a}1${G.u}`,
      s = new Story();
    const x = qdiv(Q(T - b - c), Q(n)),
      cost = lin(n, b);
    const fig = (k: 0 | 1 | 2 | 3 | 4): Scene => {
      const parts: BarPart[] = [
        { n: T - b - c, v: k === 0 ? `${G.a} ${n} ${G.u}` : k === 1 ? `#a{x} 円が ${n} ${G.u}` : k === 4 ? `${nd(x)}×${n}` : `${nx(n)} 円`, pen: k ? 'a' : 'g', cut: n <= 20 ? n : 1, ...(k === 2 ? { hot: true } : {}) },
        ...(b ? [{ n: b, v: `${b} 円`, pen: 'b' as Pen }] : []),
        ...(c ? [{ n: c, v: `${c} 円`, pen: 'c' as Pen, id: 'c' }] : []),
      ];
      const m = b ? 1 : 0;
      const row: BarRow = {
        parts,
        ...(c ? { up: [{ of: [0, m] as const, v: k >= 2 ? '代金の合計' : '代金の合計 ？円', id: 'u' }, { of: [m + 1, m + 1] as const, v: 'おつり', pen: 'c' as Pen, id: 'v' }] } : {}),
        down: [{ of: [0, parts.length - 1] as const, v: c ? `出したお金 ${T} 円` : `代金の合計 ${T} 円`, pen: 'b' as Pen, ...(k === 3 ? { hot: true } : {}) }],
      };
      return sheet(`${G.a}${n}${G.u}の代金${b ? `と${b}円` : ''}${c ? `と、おつり${c}円` : ''}を合わせると${T}円になる線分図`, [(y) => bars('e', [row], { y, h: 32 })]);
    };
    s.draw(fig(0), { desc: `${G.a} $${n}$ ${G.u}は、どれも同じ値段。${c ? '出したお金は、代金とおつりに分かれる' : `全部合わせて $${T}$ 円になる`}` });
    s.let(`${one}の値段`, '円', {
      fig: fig(1),
      ng: [
        [`${G.a}の${G.u}数`, `${G.u}数は $${n}$ ${G.u}と、もう分かっているよ`],
        c ? ['おつり', `おつりは $${c}$ 円と、もう分かっているよ`] : ['代金の合計', `代金の合計は $${T}$ 円と、もう分かっているよ`],
        b > 0 && [`${G.other}の値段`, `${G.other}は $${b}$ 円と、もう分かっているよ`],
      ],
      why: why('何を x にするか、どうやってきめるの？', '**きかれている、まだ分からない数**を $x$ にするのが基本。', [{ text: `この問題できかれているのは、${one}の値段。${G.u}数の $${n}$ や $${T}$ 円は、もう分かっている。` }, { lines: [name(`${G.a}${n}${G.u}の代金`, nx(n))], note: `1${G.u}の値段を $x$ 円ときめると、$${n}$ ${G.u}の代金も $x$ で書ける` }]),
    });
    s.put(name('代金の合計', cost), {
      label: '代金の合計を x で表す',
      goal: '代金の合計を、x の式で書く',
      desc: `$x$ 円が $${n}$ ${G.u}で $${nx(n)}$ 円${b ? `。${G.other}の $${b}$ 円をたす` : ''}`,
      fig: fig(2),
      quiz: askExp(c ? '代金の合計を表す式は、どれ？' : `買ったもの全部の代金を表す式は、どれ？`, cost, [
        b > 0 && [nx(n + b), `$${nx(n)}$ と $${b}$ は、まとめられないよ。$${b}$ 円は1回だけ`],
        [`x+${n}${tail(b)}`, `$x$ 円のものが $${n}$ ${G.u}。たし算ではなく、かけ算だよ`],
        b > 0 && [`${n}(x+${b})`, `${G.other}を買ったのは、1つだけだよ`],
        [`[x/${n}]`, `${G.u}数がふえると、代金もふえるよ`],
      ]),
      why: why('代金は、どう表すの？', `代金 ＝ 1${G.u}の値段 × ${G.u}数。`, [{ text: `もし1${G.u} $100$ 円なら、$${n}$ ${G.u}で $100×${n}=${100 * n}$ 円。` }, { lines: [ctr(`x×${n}=${nx(n)}`)], note: `$100$ の所を $x$ にすると、${G.a}の代金は $${nx(n)}$ 円${b ? `。これに ${G.other}の $${b}$ 円をたす` : ''}` }]),
    });
    const E = c ? new LinEq(`${T}-${inP(cost)}`, String(c)) : new LinEq(cost, String(T));
    s.equate(E.line(), {
      same: c ? 'おつり' : '代金の合計',
      fig: fig(3),
      desc: c ? '出したお金から代金をひいた残りが、おつりと等しい' : `代金の合計が $${T}$ 円、と問題に書いてある`,
      quiz: askEq(`${E.text()}`, c
        ? [
            [`${cost}=${T}`, `$${T}$ 円は、出したお金。おつりの分だけ、代金は少ないよ`],
            [`${cost}=${c}`, `$${c}$ 円は、おつり。代金ではないよ`],
            b > 0 && [`${T}-${nx(n)}+${b}=${c}`, `${G.other}の $${b}$ 円も、出したお金から払うよ`],
            [`${cost}-${T}=${c}`, 'おつりは「出したお金 − 代金」。ひく順番を見直そう'],
          ]
        : [
            [`${nx(n)}=${T}`, `$${T}$ 円には、${G.other}の代金も入っているよ`],
            [`${nx(n)}-${b}=${T}`, `${G.other}も買ったのだから、その代金はたすよ`],
            [`${n}(x+${b})=${T}`, `${G.other}を買ったのは、1つだけだよ`],
            [`x+${b}=${T}`, `${G.a}は、何${G.u}買ったかな？`],
          ]),
      why: c
        ? why('おつりの問題は、どう式にするの？', '出したお金 − 代金の合計 ＝ おつり。', [{ fig: fig(3), note: '下の波かっこ（出したお金）は、「代金の合計」と「おつり」に分かれている' }, { lines: [ctr(`${cost}+${c}=${T}`)], note: '「代金とおつりをたすと、出したお金」と考えて、この式にしてもいい。答えは同じ' }], b ? '代金がたし算の式のときは、かっこをつけてからひく。つけないと、全部をひいたことにならない。' : undefined)
        : why('なぜ、＝ でむすべるの？', '左辺も右辺も、同じ「代金の合計」を表しているから。', [{ fig: fig(3), note: '上の帯をつないだ長さと、下の波かっこの長さは同じ' }], '＝ の左と右には、同じ種類の量（代金と代金）を書く。'),
    });
    s.solve(E);
    const sum = `${pd(x)}×${n}${tail(b)}`;
    if (!isNat(x)) {
      s.check(ctr(`${sum}=${T - c}`), { ok: false, desc: `計算は合う。でも、${one}の値段が $${nd(x)}$ 円になってしまう`, fig: fig(3), why: whyFit('money', `${one}の値段`) });
      return s.none(`この数だと、${one}の値段が整数にならない`, { desc: '1円より細かい値段は、つけられない', check: `${G.a}だけの代金は $${T}${b ? `-${b}` : ''}${c ? `-${c}` : ''}=${T - b - c}$ 円。これが $${n}$ でわりきれるときだけ、答えがある。` });
    }
    s.check(c ? ctr(`${T}-${b ? `(${sum})` : sum}=${c}`) : ctr(`${sum}=${T}`), { desc: `${c ? `おつりは $${c}$ 円` : `代金の合計は $${T}$ 円`}で、問題と合う`, fig: fig(4), why: whyFit('money', `${one}の値段`) });
    s.answer(`${one}の値段は **${x.n} 円**`, {
      desc: `$x$ は、${one}の値段だった`,
      quiz: choose('きかれたことに、どう答える？', `${one} $${x.n}$ 円`, [
        n > 1 && [`${one} $${x.n * n}$ 円`, `それは $${n}$ ${G.u}分の代金だよ`],
        [`${G.a} $${x.n}$ ${G.u}`, `$x$ は、${G.u}数ではなく値段だよ`],
        [`$x=${x.n}$`, '$x$ が何だったか、ことばと単位で答えよう'],
      ]),
    });
    return s.done({ check: `べつの考え方：${G.a}だけの代金は $${T}${b ? `-${b}` : ''}${c ? `-${c}` : ''}=${T - b - c}$ 円。$${n}$ ${G.u}で同じに分けて、$${T - b - c}÷${n}=${x.n}$ 円。` });
  },
};

/* ---- split：2人で分ける ---- */

const SHARE = {
  card: { a: 'カード', u: '枚', T: '全部の枚数', w: '枚数' },
  tape: { a: 'リボン', u: 'cm', T: '全体の長さ', w: '長さ' },
  yen: { a: 'お金', u: '円', T: '全部の金額', w: '金額' },
} as const;
type Sh = keyof typeof SHARE;
interface Split {
  it: Sh;
  T: number;
  /** 姉は、妹の k 倍より d 多い（負なら少ない） */
  k: number;
  d: number;
}
/** 単位のあとに「ずつ」「多い」が続くときの空き（cm のあとだけ） */
const uu = (it: Sh): string => (it === 'tape' ? 'cm ' : SHARE[it].u);
/** 「妹より 20 枚多い」「妹の 2 倍」「妹の 2 倍より 10 cm 短い」 */
const rel = ({ it, k, d }: Split, m: (n: number) => string): string => {
  const more = it === 'tape' ? (d > 0 ? '長い' : '短い') : d > 0 ? '多い' : '少ない';
  return `${k > 1 ? `妹の${m(k)}倍` : '妹'}${d ? `より${m(Math.abs(d))}${uu(it)}${more}` : ''}`;
};
export const split: Word<Split> = {
  kind: {
    k: 'split',
    name: '2人で分ける',
    group: '代金と個数',
    sub: '合わせて120枚。姉は妹より20枚多い',
    form: '姉と妹の{a}は、\n合わせて {0}。\n姉は、妹の {1} 倍より\n{2} だけ{b}',
    f: [
      { name: '合わせた量', ops: '', size: 'm' },
      { name: '何倍', ops: '', size: 's' },
      { name: 'ちがい', ops: '', size: 's' },
    ],
    o: [
      { name: '分けるもの', items: [{ v: 'card', t: 'カード（枚）' }, { v: 'tape', t: 'リボン（cm）' }, { v: 'yen', t: 'お金（円）' }] },
      { name: '多いか少ないか', items: [{ v: 'up', t: '多い' }, { v: 'down', t: '少ない' }] },
    ],
    ex: [vals('split', [120, 1, 20], ['card', 'up']), vals('split', [90, 2, 0], ['tape', 'up']), vals('split', [2000, 2, 400], ['yen', 'down'])],
    note: '「妹より20枚多い」なら、何倍は 1。「妹の2倍」なら、ちがいは 0',
  },
  make: (t) =>
    until(() => {
      const it = t.pick(['card', 'tape', 'yen'] as const),
        k = t.pick([1, 1, 2, 2, 3]),
        z = it === 'yen' ? 100 : 1;
      const x = it === 'yen' ? t.ri(4, 15) * 100 : t.ri(12, 48),
        d = k > 1 && t.chance(0.4) ? 0 : t.ri(it === 'yen' ? 1 : 3, it === 'yen' ? 5 : 20) * z * (t.chance(0.7) ? 1 : -1),
        T = (k + 1) * x + d;
      if (k * x + d < 5 || (it === 'tape' && T % 5) || (it === 'card' && T > 150) || Math.abs(d) >= x) return null;
      return vals('split', [T, k, Math.abs(d)], [it, d < 0 ? 'down' : 'up']);
    }),
  read: (v) => {
    const it = rOpt(v, 0, ['card', 'tape', 'yen'] as const),
      up = rOpt(v, 1, ['up', 'down'] as const) === 'up';
    const T = rInt(v.f[0], '合わせた量', { min: 1, max: 1000000 }),
      k = v.f[1].length ? rInt(v.f[1], '何倍', { min: 1, max: 20 }) : 1,
      d = v.f[2].length ? rInt(v.f[2], 'ちがい', { min: 0, max: 1000000 }) : 0;
    if (k === 1 && !d) throw new UserError('1 倍で、ちがいが 0 だと、2人は同じ量になります。「何倍」か「ちがい」を、変えてください');
    if (d >= T) throw new UserError('ちがいは、合わせた量より小さくしてください');
    return { it, T, k, d: up ? d : -d };
  },
  text: (p) => `${SHARE[p.it].a}合わせて${p.T}${SHARE[p.it].u}、姉は${rel(p, String).replace(/ /g, '')}`,
  ask: (p) => {
    const S = SHARE[p.it],
      u = uu(p.it);
    const r = rel(p, (n) => ` $${n}$ `);
    return p.it === 'tape' ? `長さ $${p.T}$ cm のリボンを、姉と妹の2人で分ける。姉のリボンが${r}${p.d ? '' : 'の長さ'}になるようにしたい。2人のリボンの長さは、それぞれ何 cm？`.replace(/(長い|短い)になる/, (m) => (m.startsWith('長') ? '長くなる' : '短くなる')) : `姉と妹が持っている${S.a}は、合わせて $${p.T}$ ${u}。姉の${S.w}は、${r}${p.d ? '' : 'である'}。2人の${S.w}は、それぞれ何${S.u}？`;
  },
  start: (p) => `姉と妹の、${SHARE[p.it].w}を求める`,
  solve(p) {
    const { it, T, k, d } = p,
      S = SHARE[it],
      u = ` ${S.u}`,
      /* 「90 cm と」のように、英字の単位のあとに、かなが続くときの形 */
      /* 図の中の単位（cm は、文字の式とまぎれないように、立った字にする） */
      uf = it === 'tape' ? " 'cm'" : u,
      uk = ` ${uu(it)}`,
      more = it === 'tape' ? (d > 0 ? '長い' : '短い') : d > 0 ? '多い' : '少ない',
      s = new Story();
    const x = qdiv(Q(T - d), Q(k + 1)),
      z = qsub(Q(T), x);
    const good = isPos(x) && isPos(z) && (it === 'tape' || (isNat(x) && isNat(z)));
    const ane = lin(k, d);
    const X = good ? num(x) : 100,
      D = good ? d : Math.sign(d) * Math.min(60, Math.abs(d));
    const fig = (n: 0 | 1 | 2 | 3 | 4): Scene => {
      const unit = n === 4 ? nd(x) : n ? 'x' : '',
        pen: Pen = n ? 'a' : 'g';
      /* 姉の帯：妹と同じ長さの箱を k 個。少ないときは、足りない分を点線でけずる（最後の箱を2つに分けてかく） */
      const box = (i: number, last: boolean): BarPart[] =>
        D < 0 && last && X + D > 0
          ? [{ n: X + D, v: '', pen, id: `b${i}` }, { n: -D, v: `${-d}`, pen: 'g', dash: true, id: 'd' }]
          : [{ n: X, v: unit, pen, id: `b${i}` }];
      const parts = [...Array.from({ length: k }, (_, i) => box(i, i === k - 1)).flat(), ...(D > 0 ? [{ n: D, v: `${d}`, pen: 'b' as Pen, id: 'd' }] : [])];
      const end = parts.length - 1 - (parts[parts.length - 1].dash ? 1 : 0);
      return sheet(
        `妹と姉の${S.w}を表す線分図。姉は${rel(p, String)}。合わせて${T}${S.u}${n === 4 ? `。妹は${nd(x)}、姉は${nd(z)}` : ''}`,
        [
          (y) =>
            bars(
              's',
              [
                { name: '妹', parts: [{ n: X, v: n === 4 ? nd(x) : n ? '#a{x}' : '？', pen, id: 'a' }] },
                { name: '姉', parts, ...(parts[parts.length - 1].dash ? { up: [{ of: [k - 1, k] as const, v: n === 4 ? nd(x) : n ? 'x' : '妹と同じ', pen }] } : {}), down: [{ of: [0, end] as const, v: n === 4 ? `${nd(z)}${uf}` : n >= 2 ? `${ane}${uf}` : `？${uf}`, pen: 'd' as Pen, ...(n === 2 ? { hot: true } : {}) }] },
              ],
              { y, h: 30, gap: 12, nameW: 30 },
            ),
          /* 帯にすると、姉の帯と長さが合わないので、ことばだけで書く */
          (y) => ({ els: [txt('t', at(PW / 2, y + 9), `妹 + 姉 = ${T}${uf}`, { size: n === 3 ? 17 : 14, pen: 'b', bold: true })], h: y + 20 }),
        ],
        { gap: 8 },
      );
    };
    s.draw(fig(0), { desc: `妹の帯をもとにして、姉の帯をかく。姉は、${rel(p, (n) => ` $${n}$ `)}` });
    s.let(`妹の${S.w}`, S.u, {
      fig: fig(1),
      ng: [
        [S.T, `合わせて $${T}$${uk}と、もう分かっているよ`],
        d !== 0 && ['ちがい', `ちがいは $${Math.abs(d)}$${uk}と、もう分かっているよ`],
        k > 1 && ['何倍か', `$${k}$ 倍と、もう分かっているよ`],
      ],
      why: why('姉と妹、どちらを x にするの？', '「**〜の**何倍」「**〜より**多い」の「〜」にあたる、**もとになるほう**を $x$ にすると、もう一方がかんたんに書ける。', [{ text: `この問題では「${k > 1 ? '妹の' : '妹より'}…」とあるので、妹を $x$ にする。` }, { fig: fig(1), note: d ? '妹の帯をもとにすると、姉の帯がかける' : `姉の帯は、妹の帯を ${tsu(k)}分ならべたもの` }]),
    });
    /* 「なぜ？」の見本に使う、妹の量。姉の量が 0 より大きくなる、きりのよい数にする */
    const e0 = [100, 1000, 10000, 100000, 1000000].find((v) => v * k + d > 0) ?? 1000000;
    s.put(name(`姉の${S.w}`, ane), {
      label: `姉の${S.w}を x で表す`,
      goal: `姉の${S.w}も、x の式で書く`,
      desc: `${k > 1 ? `妹の $${k}$ 倍は $${nx(k)}$` : '妹は $x$'}${d ? `。それより $${Math.abs(d)}$${uk}${more}から、${d > 0 ? 'たす' : 'ひく'}` : ''}`,
      fig: fig(2),
      quiz: askExp(`姉の${S.w}を表す式は、どれ？`, ane, [
        d !== 0 && [lin(k, -d), `姉は、${k > 1 ? `妹の $${k}$ 倍` : '妹'}より${more}よ`],
        k > 1 && d !== 0 && [`${k}(x${tail(d)})`, `$${k}$ 倍するのは、妹の $x$ だけだよ`],
        k > 1 && [`x+${k}${tail(d)}`, `「$${k}$ 倍」は、かけ算だよ`],
        k > 1 && [`[x/${k}]${tail(d)}`, `妹の $${k}$ 倍だから、姉のほうが大きくなるよ`],
        k === 1 && [`${Math.abs(d)}x`, `「$${Math.abs(d)}$${uk}${more}」は、$${Math.abs(d)}$ 倍ではないよ`],
        k === 1 && d > 0 && [`${d}-x`, `妹の $x$ に、ちがいをたすよ`],
      ]),
      why: why(d ? `「${more}」は、どう式にするの？` : '「何倍」は、どう式にするの？', d ? d > 0 ? 'もとの量に、**ふえる分をたす**。' : 'もとの量から、**へる分をひく**。' : 'もとの量に、**何倍かの数をかける**。', [{ text: `もし妹が $${e0}$${uk}なら、姉は $${k > 1 ? `${e0}×${k}` : e0}${tail(d)}=${e0 * k + d}$${u}。` }, { fig: fig(2), note: `$${e0}$ の所が $x$ なら $${ane}$` }]),
    });
    const E = new LinEq(`x+${d || k > 1 ? (d ? `(${ane})` : ane) : 'x'}`, String(T));
    s.equate(E.line(), {
      same: S.T,
      fig: fig(3),
      desc: `妹と姉を合わせると、$${T}$${uk}になる`,
      quiz: askEq(E.text(), [
        [`${ane}=${T}`, `$${T}$${uk}は、2人を合わせた量だよ。妹の分も入れよう`],
        d !== 0 && [`x+(${lin(k, -d)})=${T}`, '姉の式の、たす・ひくを見直そう'],
        [`${ane}=${T}+x`, `姉は、合わせた $${T}$${uk}から、妹の分をひいた残りだよ`],
        k > 1 && [`x+x${tail(d)}=${T}`, `姉は、妹の $${k}$ 倍だよ`],
      ]),
      why: why('なぜ、＝ でむすべるの？', `「妹 ＋ 姉」も「$${T}$${u}」も、同じ「${S.T}」を表しているから。`, [{ fig: fig(3), note: `$x$ の帯が、2人合わせて ${tsu(k + 1)}分ある` }]),
    });
    s.solve(E);
    const chk = [name('姉', `${k > 1 ? `${k}×${pd(x)}` : nd(x)}${tail(d)}=${nd(z)}`), name('合わせて', `${nd(x)}+${pd(z)}=${T}`)];
    if (!good) {
      const bad = !isPos(x) || !isPos(z) ? `${S.w}が、0 か負の数になってしまう` : `${S.w}が整数にならない`;
      s.check(chk, { ok: false, desc: `計算は合う。でも、${bad}`, why: whyFit('count', S.w) });
      return s.none(`この数だと、${bad}`, { desc: '問題の数の組み合わせに、むりがある', check: isPos(x) && isPos(z) ? `$${T}${tail(-d)}=${T - d}$ が、$${k + 1}$ でわりきれるときだけ、ちょうど分けられる。` : `ちがいの $${Math.abs(d)}$ が、合わせた $${T}$ にくらべて大きすぎる。` });
    }
    s.check(chk, { desc: `姉は $${nd(z)}$${u}。合わせると $${T}$${uk}で、問題と合う`, fig: fig(4), why: whyFit(it === 'tape' ? 'amount' : 'count', S.w) });
    const t1 = nd(x).includes('[') ? `${x.n}/${x.d}` : nd(x),
      t2 = nd(z).includes('[') ? `${z.n}/${z.d}` : nd(z);
    s.answer(`姉 **${t2}${u}**、妹 **${t1}${u}**`, {
      desc: '$x$ は妹のほう。姉の分も、わすれずに答える',
      quiz: choose('きかれたことに、どう答える？', `姉 $${nd(z)}$${u}、妹 $${nd(x)}$${u}`, [
        nd(x) !== nd(z) && [`姉 $${nd(x)}$${u}、妹 $${nd(z)}$${u}`, '$x$ としたのは、どちらだったかな？'],
        [`妹 $${nd(x)}$${u}`, `姉の${S.w}も、きかれているよ`],
        [`姉 $${T}$${u}、妹 $${nd(x)}$${u}`, `$${T}$${uk}は、2人を合わせた量だよ`],
      ]),
    });
    const one = qadd(qmul(Q(k), x), x);
    return s.done({ check: `べつの考え方：${d ? `ちがいの $${Math.abs(d)}$ を${d > 0 ? 'のぞく' : 'たす'}と、$${T}${tail(-d)}=${nd(one)}$。これは` : `$${T}$${uk}は、`}妹の $1+${k}=${k + 1}$ 倍。$${nd(one)}÷${k + 1}=${nd(x)}$ で、妹の量になる。` });
  },
};

/* ---- short：お金の余り・不足 ---- */

interface Short {
  it: Goods;
  a: number;
  /** 余る金額（正）・足りない金額（負） */
  b: number;
  c: number;
  d: number;
}
const overYen = (b: number, end: boolean = false): string => (b > 0 ? `$${b}$ 円余${end ? 'る' : 'り'}` : b < 0 ? `$${-b}$ 円足り${end ? 'ない' : 'ず'}` : `ちょうど買え${end ? 'る' : ''}`);
export const short: Word<Short> = {
  kind: {
    k: 'short',
    name: 'お金が余る・足りない',
    group: '過不足',
    sub: '6冊買うと100円足りず、4冊なら80円余る',
    form: '持っているお金で{a}を買う。\n買う数が {0} なら、{1} 円{b}。\n買う数が {2} なら、{3} 円{c}',
    f: [
      { name: '買う数（1つめ）', ops: '', size: 's' },
      { name: '1つめの、余る・足りない金額', ops: '', size: 'm' },
      { name: '買う数（2つめ）', ops: '', size: 's' },
      { name: '2つめの、余る・足りない金額', ops: '', size: 'm' },
    ],
    o: [
      { name: '買うもの', items: [{ v: 'note', t: 'ノート' }, { v: 'cake', t: 'ケーキ' }, { v: 'pen', t: 'ボールペン' }] },
      { name: '1つめは、余るか足りないか', items: [{ v: 'minus', t: '足りない' }, { v: 'plus', t: '余る' }] },
      { name: '2つめは、余るか足りないか', items: [{ v: 'plus', t: '余る' }, { v: 'minus', t: '足りない' }] },
    ],
    ex: [vals('short', [6, 100, 4, 140], ['note', 'minus', 'plus']), vals('short', [5, 200, 8, 160], ['pen', 'plus', 'minus']), vals('short', [3, 900, 5, 260], ['cake', 'plus', 'plus'])],
    note: '1つ分の値段と、持っているお金を求める',
  },
  make: (t) =>
    until(() => {
      const it = t.pick(['note', 'cake', 'pen'] as const),
        x = steps10(t, GOODS[it].p[0], GOODS[it].p[1]),
        a = t.ri(3, 7),
        c = a + t.ri(1, 3);
      const m = t.chance(0.8) ? steps10(t, a * x + 10, c * x - 10) : steps10(t, c * x + 10, c * x + 150);
      const [b, d] = [m - a * x, m - c * x];
      if (!b || !d) return null;
      const [p, q, r, w] = t.chance(0.5) ? [a, b, c, d] : [c, d, a, b],
        sg = (v: number): string => (v > 0 ? 'plus' : 'minus');
      return vals('short', [p, Math.abs(q), r, Math.abs(w)], [it, sg(q), sg(w)]);
    }),
  read: (v) => {
    const it = rOpt(v, 0, ['note', 'cake', 'pen'] as const),
      s1 = rOpt(v, 1, ['minus', 'plus'] as const),
      s2 = rOpt(v, 2, ['plus', 'minus'] as const);
    const a = rInt(v.f[0], '買う数（1つめ）', { min: 1, max: 1000 }),
      b = rInt(v.f[1], '1つめの、余る・足りない金額', { min: 0, max: 100000 }),
      c = rInt(v.f[2], '買う数（2つめ）', { min: 1, max: 1000 }),
      d = rInt(v.f[3], '2つめの、余る・足りない金額', { min: 0, max: 100000 });
    if (a === c) throw new UserError('買う数が同じだと、値段が決まりません。ちがう数にしてください');
    return { it, a, b: s1 === 'plus' ? b : -b, c, d: s2 === 'plus' ? d : -d };
  },
  text: ({ it, a, b, c, d }) => `${GOODS[it].a}：${a}${GOODS[it].u}で${overYen(b)}、${c}${GOODS[it].u}で${overYen(d, true)}`.replace(/\$| /g, ''),
  ask: ({ it, a, b, c, d }) => {
    const G = GOODS[it];
    return `持っているお金で、同じ${G.a}を買う。$${a}$ ${G.u}買うと${b ? ' ' : '、'}${overYen(b)}、$${c}$ ${G.u}買うと${d ? ' ' : '、'}${overYen(d, true)}。${G.a}1${G.u}の値段と、持っているお金を求めよう。`;
  },
  start: ({ it }) => `${GOODS[it].a}1${GOODS[it].u}の値段と、持っているお金を求める`,
  solve({ it, a, b, c, d }) {
    const G = GOODS[it],
      one = `${G.a}1${G.u}`,
      have = '持っているお金',
      s = new Story();
    const x = qdiv(Q(d - b), Q(a - c)),
      m = qadd(qmul(Q(a), x), Q(b));
    const good = isNat(x) && isNat(m);
    const says = [...new Set([b, d].filter(Boolean).map((v) => (v > 0 ? '余る' : '足りない')))];
    const X = good ? x.n : 100;
    /** k：0 はじめ、1 x をきめた、2 1つめの式、3 2つめの式、4 等しい、5 確かめ */
    const fig = (k: 0 | 1 | 2 | 3 | 4 | 5): Scene => {
      const row = (n: number, v: number, i: number): BarRow => {
        /* 解が合わない数のときは、長さを計算できないので、2つの段の右はしがそろう、見やすい長さにする */
        const all = good ? n * X : 300,
          w = good ? Math.abs(v) : v ? 60 : 0;
        const label = k === 0 ? `${G.a} ${n} ${G.u}` : k === 5 ? `${X}×${n}` : k >= 2 + i ? `${nx(n)} 円` : `#a{x} 円が ${n} ${G.u}`;
        const pen: Pen = k ? 'a' : 'g';
        const parts: BarPart[] = v < 0 && all - w > 0 ? [{ n: all - w, v: label, pen, id: `p${i}` }, { n: w, v: `${-v} 円`, pen: 'e', dash: true, id: `q${i}` }] : [{ n: all, v: label, pen, id: `p${i}` }, ...(v ? [{ n: w, v: `${v} 円`, pen: (v > 0 ? 'c' : 'e') as Pen, dash: v < 0, id: `q${i}` }] : [])];
        const to = v > 0 ? 1 : 0;
        return { name: `${n}${G.u}`, parts, down: [{ of: [0, to] as const, v: k === 5 ? `${have} ${nd(m)} 円` : k >= 2 + i ? `${lin(n, v)} 円` : have, pen: 'b', ...(k === 4 || k === 2 + i ? { hot: true } : {}) }] };
      };
      return sheet(`${have}で${a}${G.u}買うと${overYen(b, true)}、${c}${G.u}買うと${overYen(d, true)}ようすの線分図。${have}の長さは、どちらも同じ`.replace(/\$/g, ''), [(y) => bars('m', [row(a, b, 0), row(c, d, 1)], { y, gap: 10, h: 30 })]);
    };
    s.draw(fig(0), { desc: `${have}は、どちらの買い方でも同じ。${says.includes('足りない') ? '赤い点線は、足りない分' : '緑は、余る分'}` });
    s.let(`${one}の値段`, '円', {
      fig: fig(1),
      ng: [
        [`買う${G.u}数`, `$${a}$ ${G.u}、$${c}$ ${G.u}と、もう分かっているよ`],
        says.length > 0 && [`${says[0]}金額`, `${says[0]}金額は、もう分かっているよ`],
      ],
      why: why(`値段と、${have}。どちらを x にするの？`, `**1${G.u}の値段を x** にすると、${have}が、かけ算とたし算・ひき算だけで書ける。`, [{ lines: [ctr(`${lin(a, b)}=${lin(c, d)}`)], note: `1${G.u}の値段を $x$ 円としたときの方程式` }, { lines: [eq(`[x${tail(-b)}/${a}]`, `[x${tail(-d)}/${c}]`)], note: `${have}を $x$ 円としたとき。分数が出てくるけれど、これでも解ける` }]),
    });
    const say = (n: number, v: number): string => `$${n}$ ${G.u}の代金は $${nx(n)}$ 円。${v > 0 ? `$${v}$ 円余るから、持っているのはそれより多い` : v < 0 ? `$${-v}$ 円足りないから、持っているのはそれより少ない` : 'ちょうど買えたので、それが持っているお金'}`;
    const ask1 = (n: number, v: number): ReturnType<typeof askExp> =>
      askExp(`$${n}$ ${G.u}買うと${v ? ' ' : '、'}${overYen(v, true)}。${have}は？`, lin(n, v), [
        v !== 0 && [lin(n, -v), v > 0 ? '余ったお金も、はじめに持っていたお金の一部だよ' : '代金に足りないのだから、持っているお金は、代金より少ないよ'],
        v !== 0 && [nx(n), `$${Math.abs(v)}$ 円の${v > 0 ? '余り' : '不足'}も、式に入れよう`],
        v !== 0 && n > 1 && [`${n}(x${tail(v)})`, `$${Math.abs(v)}$ 円は、1${G.u}ごとではなく、全体のことだよ`],
        [`x+${n}${tail(v)}`, `$x$ 円のものを $${n}$ ${G.u}買うのだから、かけ算だよ`],
        !v && [`[x/${n}]`, `$x$ は1${G.u}の値段。$${n}$ ${G.u}分にするには？`],
      ]);
    const w1 = (n: number, v: number): ReturnType<typeof why> =>
      !v
        ? why('ちょうど買えたときは？', '余りも不足も無いので、**代金が、そのまま持っているお金**。', [{ lines: [name(have, nx(n))] }])
        : v > 0
          ? why('「余る」は、なぜたすの？', `${have} ＝ 代金 ＋ 余ったお金。`, [{ text: `たとえば、代金が $1000$ 円で $${v}$ 円余ったなら、持っていたのは $1000+${v}=${1000 + v}$ 円。` }, { lines: [name(have, lin(n, v))], note: `代金の所を $${nx(n)}$ にする` }])
          : why('「足りない」は、なぜひくの？', `${have} ＝ 代金 − 足りないお金。`, [{ text: `たとえば、代金が $${1000 - v}$ 円で $${-v}$ 円足りないなら、持っているのは $${1000 - v}-${-v}=1000$ 円。` }, { lines: [name(have, lin(n, v))], note: `代金の所を $${nx(n)}$ にする` }], '「足りないから、たす」としないように。足りないときは、持っているお金のほうが少ない。');
    s.put(name(have, lin(a, b)), { label: '1つめの買い方で表す', goal: `${have}を、x の式で書く`, desc: say(a, b), fig: fig(2), quiz: ask1(a, b), why: w1(a, b) });
    s.put([name(have, lin(a, b)), name(have, lin(c, d))], { label: '2つめの買い方で表す', goal: '同じお金を、もう1つの書き方で表す', desc: say(c, d), fig: fig(3), quiz: ask1(c, d), why: w1(c, d) });
    const E = new LinEq(lin(a, b), lin(c, d));
    s.equate(E.line(), {
      same: have,
      fig: fig(4),
      desc: `何${G.u}買おうとしても、${have}は変わらない。だから ＝ でむすべる`,
      quiz: [
        ...askSame(`2通りの買い方で表した、${have}`, [
          [`$${a}$ ${G.u}の代金と、$${c}$ ${G.u}の代金`, `${G.u}数がちがうので、代金もちがうよ`],
          says.length > 1 ? ['余るお金と、足りないお金', 'べつの買い方のときの話だよ'] : [`${one}の値段と、${have}`, '1つ分の値段と、全部のお金は、べつの量だよ'],
        ]),
        ...askEq(E.text(), [
          [`${lin(a, -b)}=${lin(c, -d)}`, `「${says.join('」「')}」の、たす・ひくが逆になっているよ`],
          [`${lin(a, b)}=${lin(c, -d)}`, '2つめの買い方の、たす・ひくを見直そう'],
          [`${lin(a, -b)}=${lin(c, d)}`, '1つめの買い方の、たす・ひくを見直そう'],
        ]),
      ],
      why: why('何と何が等しいの？', `**${have}**。買う${G.u}数を変えても、はじめに持っているお金は変わらない。`, [{ fig: fig(4), note: '上と下の波かっこ（持っているお金）は、同じ長さ' }], '代金どうしは、等しくない。等しいのは、持っているお金。'),
    });
    s.solve(E);
    const row = (n: number, v: number): string => `${n}×${pd(x)}${tail(v)}=${nd(m)}`;
    if (!good) {
      const bad = x.n <= 0 ? `${one}の値段が、0 円か負の数になってしまう` : x.d !== 1 ? `${one}の値段が整数にならない` : `${have}が、0 円か負の数になってしまう`;
      s.check([ctr(row(a, b)), ctr(row(c, d))], { ok: false, desc: `計算は合う。でも、${bad}`, why: whyFit('money', `${one}の値段`) });
      return s.none(`この数だと、${bad}`, { desc: '問題の数の組み合わせに、むりがある', check: x.n <= 0 ? `買う数が多いほうが、余るお金は少なく、足りないお金は多くなるはず。「余る」「足りない」の向きを、見直そう。` : x.d !== 1 ? `$${Math.abs(a - c)}$ ${G.u}分のちがいが $${Math.abs(b - d)}$ 円。$${Math.abs(b - d)}÷${Math.abs(a - c)}$ がわりきれないと、値段は整数にならない。` : `足りない金額が、$${a}$ ${G.u}や $${c}$ ${G.u}の代金より大きくないか、見直そう。` });
    }
    s.check([ctr(row(a, b)), ctr(row(c, d))], { desc: `どちらの買い方でも、${have}は $${m.n}$ 円`, fig: fig(5), why: whyFit('money', `${one}の値段`) });
    s.answer(`${one} **${x.n} 円**、${have} **${m.n} 円**`, {
      desc: `$x$ は${one}の値段。${have}も、わすれずに答える`,
      quiz: choose('きかれたことに、どう答える？', `${one} $${x.n}$ 円、${have} $${m.n}$ 円`, [
        [`${one} $${x.n}$ 円`, `${have}も、きかれているよ`],
        b !== 0 && [`${one} $${x.n}$ 円、${have} $${a * x.n}$ 円`, '余り・不足の分も、考えに入れよう'],
        x.n !== m.n && [`${one} $${m.n}$ 円、${have} $${x.n}$ 円`, '$x$ は、どちらだったかな？'],
      ]),
    });
    return s.done({ check: `べつの考え方：買う数を $${Math.abs(a - c)}$ ${G.u}変えると、お金は $${Math.abs(b - d)}$ 円ちがう。だから、1${G.u}は $${Math.abs(b - d)}÷${Math.abs(a - c)}=${x.n}$ 円。` });
  },
};
