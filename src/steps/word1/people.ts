/* 過不足の問題。
 *   share 1人に何個ずつ配ると余る・足りない（人数を x、個数を x の2通り）
 *   seat  長いすにすわる（すわれない人・最後の1脚・余ったいす） */
import { Q, qadd, qdiv, qmul } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { LinEq } from '../../kit/algebra.ts';
import { choose, why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { Story, askEq, askExp, askSame, name, whyFit } from '../../kit/story.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { PW, at, boxAt, brace, deal, sheet, type Block, type DealOpt } from '../../figure/story.ts';
import { dotp, seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { inP, isNat, nd, nx, timesE, type Word } from './word.ts';

/* ---- share：1人に何個ずつ配る ---- */

const ITEM = { ame: 'あめ', mikan: 'みかん', cookie: 'クッキー' } as const;
type Item = keyof typeof ITEM;
interface Share {
  a: number;
  /** 余る個数（正）・足りない個数（負） */
  b: number;
  c: number;
  d: number;
  it: Item;
  /** x とするもの：人数か、個数 */
  by: 'hito' | 'ko';
}
/** 「4x+6」「5x-3」「3x」 */
const plus = (a: number, b: number): string => `${nx(a)}${b ? (b > 0 ? `+${b}` : `-${-b}`) : ''}`;
/** 「6 個余る」「3 個足りない」「ちょうど配れる」 */
const over = (b: number): string => (b > 0 ? `$${b}$ 個余る` : b < 0 ? `$${-b}$ 個足りない` : 'ちょうど配れる');
const overTxt = (b: number, last: boolean): string => (b > 0 ? `${b}個余${last ? 'る' : 'り'}` : b < 0 ? `${-b}個足りな${last ? 'い' : 'く'}` : `ちょうど配れ${last ? 'る' : ''}`);

export const share: Word<Share> = {
  kind: {
    k: 'share',
    name: '余る・足りない',
    group: '過不足',
    sub: '4個ずつで6個余る、など',
    form: '{a}を何人かに配る。\n1人に {0} 個ずつ配ると、\n{1} 個{b}。\n1人に {2} 個ずつ配ると、\n{3} 個{c}。\n{d}を x として解く',
    f: [
      { name: '1人に配る個数（1つめ）', ops: '', size: 's' },
      { name: '1つめの、余る・足りない個数', ops: '', size: 's' },
      { name: '1人に配る個数（2つめ）', ops: '', size: 's' },
      { name: '2つめの、余る・足りない個数', ops: '', size: 's' },
    ],
    o: [
      { name: '配るもの', items: [{ v: 'ame', t: 'あめ' }, { v: 'mikan', t: 'みかん' }, { v: 'cookie', t: 'クッキー' }] },
      { name: '1つめは、余るか足りないか', items: [{ v: 'plus', t: '余る' }, { v: 'minus', t: '足りない' }] },
      { name: '2つめは、余るか足りないか', items: [{ v: 'minus', t: '足りない' }, { v: 'plus', t: '余る' }] },
      { name: 'x とするもの', items: [{ v: 'hito', t: '人数' }, { v: 'ko', t: '個数' }] },
    ],
    ex: [vals('share', [4, 6, 5, 3], ['ame', 'plus', 'minus', 'hito']), vals('share', [4, 6, 5, 3], ['ame', 'plus', 'minus', 'ko']), vals('share', [3, 22, 5, 2], ['mikan', 'plus', 'plus', 'hito']), vals('share', [8, 20, 6, 2], ['cookie', 'minus', 'minus', 'hito'])],
    note: '人数と個数を、両方求める。同じ問題を、x を変えて2通りで解ける',
  },
  make: (t) =>
    until(() => {
      const n = t.ri(6, 24),
        a = t.ri(3, 6),
        c = a + t.pick([1, 1, 2, 2, 3]);
      const r = t.rng();
      /* 余る→足りない がいちばん多い形。ときどき、余る→余る、足りない→足りない */
      const m = r < 0.62 ? t.ri(a * n + 2, c * n - 2) : r < 0.82 ? t.ri(c * n + 1, c * n + 6) : t.ri(a * n - 8, a * n - 1);
      const b = m - a * n,
        d = m - c * n;
      if (!b || !d || Math.abs(b) > 30 || Math.abs(d) > 30) return null;
      const [p, q, u, w] = t.chance(0.8) ? [a, b, c, d] : [c, d, a, b];
      const s = (v: number): string => (v > 0 ? 'plus' : 'minus');
      return vals('share', [p, Math.abs(q), u, Math.abs(w)], [t.pick(['ame', 'mikan', 'cookie']), s(q), s(w), t.chance(0.68) ? 'hito' : 'ko']);
    }),
  read: (v) => {
    const it = rOpt(v, 0, ['ame', 'mikan', 'cookie'] as const),
      s1 = rOpt(v, 1, ['plus', 'minus'] as const),
      s2 = rOpt(v, 2, ['plus', 'minus'] as const),
      by = rOpt(v, 3, ['hito', 'ko'] as const);
    const a = rInt(v.f[0], '1人に配る個数（1つめ）', { min: 1, max: 1000 }),
      b = rInt(v.f[1], '1つめの、余る・足りない個数', { min: 0, max: 10000 }),
      c = rInt(v.f[2], '1人に配る個数（2つめ）', { min: 1, max: 1000 }),
      d = rInt(v.f[3], '2つめの、余る・足りない個数', { min: 0, max: 10000 });
    if (a === c) throw new UserError('1人に配る個数が同じだと、人数が決まりません。ちがう個数にしてください');
    return { a, b: s1 === 'plus' ? b : -b, c, d: s2 === 'plus' ? d : -d, it, by };
  },
  text: (p) => `${ITEM[p.it]}：${p.a}個ずつで${overTxt(p.b, false)}、${p.c}個ずつで${overTxt(p.d, true)}`,
  ask: (p) => {
    const I = ITEM[p.it];
    return `${I}を何人かの子どもに配る。1人に $${p.a}$ 個ずつ配ると、${over(p.b)}。1人に $${p.c}$ 個ずつ配ると、${over(p.d)}。子どもの人数と、${I}の個数を求めよう。${p.by === 'hito' ? '' : `（${I}の個数を $x$ 個として）`}`;
  },
  start: (p) => (p.by === 'hito' ? '人数を x として、人数と個数を求める' : '個数を x として、人数と個数を求める'),
  solve(p) {
    const { a, b, c, d, by } = p,
      I = ITEM[p.it],
      s = new Story();
    /* n 人、全部で m 個 */
    const n = qdiv(Q(d - b), Q(a - c)),
      m = qadd(qmul(Q(a), n), Q(b));
    const good = isNat(n) && isNat(m);
    const rows = [
      { each: a, over: b },
      { each: c, over: d },
    ];
    const alt = `${I}を1人に${a}個ずつ配ると${overTxt(b, true)}、${c}個ずつ配ると${overTxt(d, true)}図。全部の個数は、どちらも同じ`;
    const F = (o: DealOpt, more: string = ''): Scene => sheet(alt + more, [(y) => deal('d', rows, { ...o, y })]);
    const total = `全部の${I}`;
    /* 「余る」「足りない」のうち、この問題に出てくるほうのことば */
    const says = b || d ? [...new Set([b, d].filter(Boolean).map((v) => (v > 0 ? '余る' : '足りない')))] : ['余る'],
      rest = says.map((w) => `${w}個数`).join('・');
    const okFig = (): Scene => F({ people: n.n, need: [`${a}×${n.n} 個`, `${c}×${n.n} 個`], total: `全部で ${m.n} 個` }, `。人数は${n.n}人、${I}は${m.n}個`);
    /** 1段だけの図：配るのに要る個数と、じっさいの個数 */
    const one = (each: number, v: number, need: string, tt: string, title: string): Scene => sheet(`${title}。${tt}`, [(y) => deal('o', [{ each, over: v, title }], { y, need: [need], total: tt })]);

    if (by === 'hito') {
      s.draw(F({ need: ['？人分', '？人分'], total }), { desc: `箱1つが、子ども1人分。人数が分からないので「…」にしておく` });
      s.let('子どもの人数', '人', {
        fig: F({ need: ['#a{x} 人分', '#a{x} 人分'], total }),
        ng: [
          ['1人に配る個数', `$${a}$ 個、$${c}$ 個と、もう分かっているよ`],
          [`${says[0]}個数`, `${rest}は、もう分かっているよ`],
          ['配り方の数', '配り方は2通りと、もう分かっているよ'],
        ],
        why: why('人数と個数、どちらを x にするの？', '**人数を x** にすると、かけ算だけで個数が書けて、式がすっきりする。', [
          { lines: [ctr(`${plus(a, b)}=${plus(c, d)}`)], note: '人数を $x$ 人としたときの方程式' },
          { lines: [eq(`[x${b > 0 ? `-${b}` : b < 0 ? `+${-b}` : ''}/${a}]`, `[x${d > 0 ? `-${d}` : d < 0 ? `+${-d}` : ''}/${c}]`)], note: `${I}の個数を $x$ 個としたときの方程式。分数が出てくるけれど、これでも解ける` },
        ]),
      });
      const say = (each: number, v: number): string => (v > 0 ? `$${each}$ 個ずつ $x$ 人に配って $${nx(each)}$ 個。余った $${v}$ 個をたす` : v < 0 ? `$${each}$ 個ずつ $x$ 人に配るには $${nx(each)}$ 個いる。$${-v}$ 個足りないから、ひく` : `$${each}$ 個ずつ $x$ 人に、ちょうど配れた`);
      const whyOver = (each: number, v: number): ReturnType<typeof why> =>
        !v
          ? why('ちょうど配れたときの、全部の個数は？', '余りも不足も無いので、**配った個数が、そのまま全部の個数**。', [{ fig: one(each, 0, `${plus(each, 0)} 個`, '全部の個数', `1人に ${each}個ずつ`), note: `1人に $${each}$ 個ずつ、$x$ 人分で $${plus(each, 0)}$ 個` }])
          : v > 0
          ? why('「余る」は、なぜたすの？', '全部の個数 ＝ 配った個数 ＋ 余った個数。', [{ play: [one(each, 0, `${plus(each, 0)} 個`, '配った個数', `1人に ${each}個ずつ`), one(each, v, `${plus(each, 0)} 個`, '全部の個数', `1人に ${each}個ずつ`)], note: `配ったあとに、$${v}$ 個が手もとに残っている。それも、${I}の一部` }], '余った分をひくと、配った個数より少なくなってしまう。')
          : why('「足りない」は、なぜひくの？', `$${plus(each, 0)}$ 個は、**全員に配るのに要る個数**。じっさいは、それより $${-v}$ 個少ない。`, [{ play: [one(each, 0, `${plus(each, 0)} 個`, '要る個数', `1人に ${each}個ずつ`), one(each, v, `${plus(each, 0)} 個`, 'ある個数', `1人に ${each}個ずつ`)], note: `白い丸の $${-v}$ 個は、まだ無い${I}。ある個数は、点線の所まで` }], '「足りないから、たす」としないように。たすと、じっさいより多くなってしまう。');
      /** どちらも余る・どちらも足りないとき。2つめは、数が変わったわけを話す（同じ説明を、くり返さない） */
      const whySame = (): ReturnType<typeof why> =>
        why(`${says[0]}数が変わったのは、なぜ？`, '1人に配る個数がちがうと、**配るのに要る個数**がちがうから。', [
          { lines: [name(`${a}個ずつ`, plus(a, 0)), name(`${c}個ずつ`, plus(c, 0))], note: `$x$ 人に配るのに要る個数。$${nx(Math.abs(a - c))}$ 個ちがう` },
          { text: `要る個数が多いほうが、${b > 0 ? '余りは少なく' : '足りない数は多く'}なる。` },
        ], `配り方が変わっても、**全部の個数**は変わっていないよ。`);
      const ask1 = (each: number, v: number): ReturnType<typeof askExp> =>
        askExp(`$${each}$ 個ずつで、${over(v)}。全部の個数は？`, plus(each, v), [
          [plus(each, -v), v > 0 ? '余った分も、全部の個数に入っているよ' : `$${plus(each, 0)}$ 個あれば足りる。じっさいは、それより少ないよ`],
          [plus(Math.abs(v) || 1, each), `$x$ は人数。1人に配る個数は、どちらかな？`],
          [plus(each, 0), v > 0 ? `余った $${v}$ 個も、${I}の一部だよ` : `$${-v}$ 個足りないことも、式に入れよう`],
          v !== 0 && each + v > 0 && [nx(each + v), `$x$ 人に配るのは $${each}$ 個ずつ。$${Math.abs(v)}$ 個は、1人分ではなく全体のことだよ`],
          !v && [`[x/${each}]`, '人数がふえると、配る個数もふえるよ。わり算ではないね'],
          !v && [String(each), `$${each}$ 個は、1人分だけ。$x$ 人分にしよう`],
        ]);
      s.put(name('全部の個数', plus(a, b)), { label: '1つめの配り方で表す', goal: '全部の個数を、x の式で書く', desc: say(a, b), fig: F({ need: [`${plus(a, 0)} 個`, '#a{x} 人分'], total }), quiz: ask1(a, b), why: whyOver(a, b) });
      s.put([name('全部の個数', plus(a, b)), name('全部の個数', plus(c, d))], { label: '2つめの配り方で表す', goal: '同じ個数を、もう1つの書き方で表す', desc: say(c, d), fig: F({ need: [`${plus(a, 0)} 個`, `${plus(c, 0)} 個`], total }), quiz: ask1(c, d), why: b * d > 0 && b !== d ? whySame() : whyOver(c, d) });
      const E = new LinEq(plus(a, b), plus(c, d));
      s.equate(E.line(), {
        same: '全部の個数',
        fig: F({ need: [`${plus(a, 0)} 個`, `${plus(c, 0)} 個`], total: `${total}（同じ）`, hot: 'total' }),
        desc: '配り方を変えても、全部の個数は変わらない。だから ＝ でむすべる',
        quiz: [
          ...askSame('2通りの配り方で表した、全部の個数', [
            b && d ? [says.length > 1 ? '余る個数 と 足りない個数' : `2通りの、${says[0]}個数`, `$${Math.abs(b)}$ 個と $${Math.abs(d)}$ 個は、べつの配り方の話だよ`] : [`${says[0]}個数と、全部の個数`, `${says[0]}のは、片方の配り方のときだけだよ`],
            ['2通りの、1人に配る個数', `$${a}$ 個と $${c}$ 個で、もうちがっているよ`],
          ]),
          ...askEq(`${plus(a, b)}=${plus(c, d)}`, [
            [`${plus(a, -b)}=${plus(c, -d)}`, `「${says.join('」「')}」の符号が、逆になっているよ`],
            [`${plus(a, b)}=${plus(c, -d)}`, d < 0 ? '「足りない」は、要る個数からひくよ' : '「余る」は、配った個数にたすよ'],
            [`${plus(a, 0)}=${plus(c, 0)}`, `${rest}も、式に入れよう`],
          ]),
        ],
        why: why('何と何が等しいの？', '**配る前の、全部の個数**。配り方をどう変えても、数は変わらない。', [{ fig: F({ need: [`${plus(a, 0)} 個`, `${plus(c, 0)} 個`], total, hot: 'total' }), note: 'たての点線が「全部の個数」。上の段も下の段も、同じ所にある' }], '等しいものが見つからないときは、「**配り方を変えても変わらないものは何か**」と考えよう。'),
      });
      s.solve(E);
    } else {
      const got = (v: number): string => (v > 0 ? `x-${v}` : v < 0 ? `x+${-v}` : 'x');
      s.draw(F({ need: ['配る個数 ？', '配る個数 ？'], total }), { desc: '箱1つが、子ども1人分。全部の個数は、どちらの配り方でも同じ' });
      s.let(`${I}の個数`, '個', {
        fig: F({ need: ['配る個数 ？', '配る個数 ？'], total: `${total} #a{x} 個` }),
        desc: '分からない数を $x$ と書く。図では、点線の所までが $x$ 個',
        ng: [
          ['1人に配る個数', `$${a}$ 個、$${c}$ 個と、もう分かっているよ`],
          [`${says[0]}個数`, `${rest}は、もう分かっているよ`],
        ],
        why: why('個数を x にしても、解けるの？', '解ける。こんどは、**人数**を2通りに表して、＝ でむすぶ。', [{ text: '人数を $x$ にすると「個数が等しい」、個数を $x$ にすると「人数が等しい」という方程式になる。どちらでも、答えは同じ。' }], 'このやり方では、答えの $x$ は個数。人数は、あとで計算する。'),
      });
      /* 問いで取り上げる配り方。ちょうど配れるほうは、考えることが無いので、もう1つのほうをきく */
      const [qe, qv] = d ? [c, d] : [a, b];
      const need = (v: number): string => (v > 0 ? `全部で $x$ 個。$${v}$ 個余ったので、配ったのは $(x-${v})$ 個` : v < 0 ? `全員に配るには、$x$ 個と、足りない $${-v}$ 個。合わせて $(x+${-v})$ 個いる` : '$x$ 個を、ちょうど配りきった');
      s.b.group({
        label: '配る個数を x で表す',
        goal: '全員に配るのに要る個数を、x の式で書く',
        desc: `$${a}$ 個ずつなら $${inP(got(b))}$ 個、$${c}$ 個ずつなら $${inP(got(d))}$ 個`,
        quiz: askExp(`$${qe}$ 個ずつで、${over(qv)}。全員に配るのに要る個数は？`, got(qv), [
          [got(-qv), qv < 0 ? '足りないのだから、要る個数は、いまある $x$ 個より多いよ' : '余ったのだから、配った個数は、全部の $x$ 個より少ないよ'],
          ['x', `$${Math.abs(qv)}$ 個の余り・不足も、考えに入れよう`],
          [nx(qe), '$x$ は人数ではなく、全部の個数だよ'],
        ]),
      });
      s.b.step(name('配る個数', got(b)), { label: '1つめの配り方で表す', desc: need(b), fig: F({ need: [`${inP(got(b))} 個`, '配る個数 ？'], total: `${total} #a{x} 個` }) });
      s.b.step([name('配る個数', got(b)), name('配る個数', got(d))], {
        label: '2つめの配り方で表す',
        desc: need(d),
        fig: F({ need: [`${inP(got(b))} 個`, `${inP(got(d))} 個`], total: `${total} #a{x} 個` }),
        why: why('たすのか、ひくのか、どう決めるの？', '**余る**なら、配る個数は $x$ より少ない。**足りない**なら、要る個数は $x$ より多い。', [{ fig: F({ need: [`${inP(got(b))} 個`, `${inP(got(d))} 個`], total: `${total} #a{x} 個` }), note: '波かっこが「全員に配る個数」、点線が「全部の個数」。どちらが長いかを、図で見よう' }], '人数を $x$ にしたときと、たす・ひくが逆になる。図を見て決めれば、まよわない。'),
      });
      s.put([name('人数', `[${got(b)}/${a}]`), name('人数', `[${got(d)}/${c}]`)], {
        label: '人数を x で表す',
        goal: '人数を、2通りに表す',
        desc: `人数 ＝ 配る個数 ÷ 1人分。$${inP(got(b))}÷${a}$ と $${inP(got(d))}÷${c}$ を、分数で書く`,
        fig: F({ need: [`${inP(got(b))}÷${a} 人`, `${inP(got(d))}÷${c} 人`], total: `${total} #a{x} 個` }),
        quiz: askExp(`$${inP(got(b))}$ 個を $${a}$ 個ずつ配ると、何人？`, `[${got(b)}/${a}]`, [
          [timesE(a, got(b)), `$20$ 個を $4$ 個ずつなら $5$ 人。かけるのではないよ`],
          [`[${a}/${got(b)}]`, 'わられる数と、わる数が逆だよ'],
          b !== 0 && [`[x/${a}]`, `配った個数は $x$ 個ではなく $(${got(b)})$ 個だよ`],
        ]),
        why: why('人数は、なぜわり算なの？', '人数 ＝ 配る個数 ÷ 1人に配る個数。', [{ lines: [ctr('20÷4=5')], note: '$20$ 個を $4$ 個ずつ配ると、$5$ 人に配れる' }, { lines: [ctr(`${inP(got(b))}÷${a}=[${got(b)}/${a}]`)], note: 'わり算は、分数の形で書く' }]),
      });
      const E = new LinEq(`[${got(b)}/${a}]`, `[${got(d)}/${c}]`);
      s.equate(E.line(), {
        same: '子どもの人数',
        fig: F({ need: [`${inP(got(b))}÷${a} 人`, `${inP(got(d))}÷${c} 人`], total: `${total} #a{x} 個`, hot: 'need' }),
        desc: '配り方を変えても、子どもの人数は変わらない。だから ＝ でむすべる',
        quiz: askEq(`[${got(b)}/${a}]=[${got(d)}/${c}]`, [
          [`[${got(-b)}/${a}]=[${got(-d)}/${c}]`, `「${says.join('」「')}」の符号が、逆になっているよ`],
          [`${got(b)}=${got(d)}`, '配る個数は、2通りでちがうよ。等しいのは人数'],
          [`${timesE(a, got(b))}=${timesE(c, got(d))}`, '人数を出すには、1人分でわるよ'],
        ]),
        why: why('何と何が等しいの？', '**子どもの人数**。1人に配る個数を変えても、人数は変わらない。', [{ text: `$${a}$ 個ずつのときの人数 $[${got(b)}/${a}]$ と、$${c}$ 個ずつのときの人数 $[${got(d)}/${c}]$ は、同じ子どもたちの数。` }]),
      });
      s.solve(E);
    }

    const eqs = [ctr(`${a}×${nd(n)}${b ? (b > 0 ? `+${b}` : `-${-b}`) : ''}=${nd(m)}`), ctr(`${c}×${nd(n)}${d ? (d > 0 ? `+${d}` : `-${-d}`) : ''}=${nd(m)}`)];
    if (!good) {
      const bad = n.n <= 0 ? (n.n === 0 ? '人数が $0$ 人になってしまう' : '人数が負の数になってしまう') : n.d !== 1 ? '人数が整数にならない' : '個数が自然数にならない';
      s.check(name('人数', nd(n)), { ok: false, desc: `$${by === 'hito' ? nd(n) : nd(m)}$ は方程式の解だけれど、${bad}`, why: whyFit('count', '人数や個数') });
      return s.none(`この数だと、${bad.replace(/\$/g, '')}`, { desc: '問題の数の組み合わせに、むりがある', check: n.n <= 0 ? '1人に配る個数をふやすと、余る個数はへって、足りない個数はふえるはず。2つの配り方が、その向きになっているか、見直そう。' : n.d === 1 ? `人数は $${n.n}$ 人でも、配る個数が $${nd(m)}$ 個になってしまう。足りない個数が大きすぎないか、見直そう。` : `1人に配る個数を $${a}$ 個から $${c}$ 個に変えると、全体で $${Math.abs(b - d)}$ 個ちがう。1人では $${Math.abs(a - c)}$ 個のちがいだから、$${Math.abs(b - d)}÷${Math.abs(a - c)}$ がわりきれないので、人数は整数にならない。` });
    }
    s.check(by === 'hito' ? eqs : [name('人数', `${inP(`${m.n}${b > 0 ? `-${b}` : b < 0 ? `+${-b}` : ''}`)}÷${a}=${n.n}`), name('人数', `${inP(`${m.n}${d > 0 ? `-${d}` : d < 0 ? `+${-d}` : ''}`)}÷${c}=${n.n}`)], {
      desc: by === 'hito' ? `どちらの配り方でも、個数は $${m.n}$ 個。人数も自然数` : `どちらの配り方でも、人数は $${n.n}$ 人。個数も自然数`,
      fig: okFig(),
      why: whyFit('count', '人数や個数'),
    });
    s.answer(`子ども **${n.n} 人**、${I} **${m.n} 個**`, {
      desc: by === 'hito' ? `$x$ は人数。個数も、わすれずに答える` : '$x$ は個数。人数も、わすれずに答える',
      quiz: choose('きかれたことに、どう答える？', `子ども $${n.n}$ 人、${I} $${m.n}$ 個`, [
        by === 'hito' ? [`子ども $${n.n}$ 人`, `${I}の個数も、きかれているよ`] : [`${I} $${m.n}$ 個`, '子どもの人数も、きかれているよ'],
        n.n !== m.n && [`子ども $${m.n}$ 人、${I} $${n.n}$ 個`, '$x$ は、人数と個数のどちらだったかな？'],
        [`子ども $${n.n}$ 人、${I} $${a * n.n}$ 個`, b ? '余り・不足の分も、数えよう' : ''],
      ]),
    });
    const D = Math.abs(b - d),
      g = Math.abs(a - c);
    return s.done({ check: `べつの考え方：1人に配る個数を $${g}$ 個変えると、全体では $${D}$ 個ちがう。$${D}÷${g}=${n.n}$ だから、子どもは $${n.n}$ 人。` });
  },
};

/* ---- seat：長いす ---- */

interface Seat {
  /** 1脚に a 人ずつで、b 人すわれない */
  a: number;
  b: number;
  /** 1脚に c 人ずつで、最後の1脚は d 人、e 脚余る */
  c: number;
  d: number;
  e: number;
}
/** 長いすを横にならべた図。上の段が a 人ずつ、下の段が c 人ずつ。いすの数は、上も下も同じ */
function benches(p: Seat, o: { y: number; n: number | null; top: string; count: [string | null, string | null]; people: [string | null, string | null]; hot?: 'full' | 'people' | 'last' }): Block {
  const { a, b, c, d, e } = p;
  const cap = Math.max(a, c);
  const tail = Math.min(e, 3) + 1;
  const show = o.n !== null && o.n <= 12 ? o.n : null;
  /* 右に立っている人の場所 */
  const cols = b > 0 ? Math.min(6, Math.ceil(Math.sqrt(b * 1.7))) : 0,
    many = b > 24;
  const stand = b > 0 ? (many ? 44 : cols * 8.5 + 8) : 6;
  const GAP = show ? 0 : 24;
  const num = show ?? 3 + tail;
  const bw = Math.min(56, (PW - stand - GAP) / num);
  const X = (i: number): number => i * bw + (show || i < 2 ? 0 : GAP);
  const els: El[] = [];
  const u = (bw - 5) / cap,
    dot = u >= 4.4,
    rad = Math.min(4, u * 0.4);
  let y = o.y;
  els.push(...brace('st-x', 0, X(num - 1) + bw, y + 25, o.top, { pen: 'a' }));
  y += 30;
  [0, 1].forEach((r) => {
    const each = r ? c : a;
    els.push(txt(`st-${r}-n`, at(0, y + 8), `1脚に ${each}人ずつ`, { size: 13, anchor: 'l', bold: true, enter: 'none' }));
    const top = y + 38;
    for (let i = 0; i < num; i++) {
      const last = r === 1 && i === num - 1 - e,
        empty = r === 1 && i > num - 1 - e;
      const x = X(i),
        id = `st-${r}-${i >= num - tail ? `z${num - 1 - i}` : i}`;
      const k = empty ? 0 : last ? d : each;
      const pen: Pen = empty ? 'g' : last && d < c ? 'b' : 'a';
      /* いす：座面と足 */
      els.push(boxAt(`${id}-s`, x + 1.5, top, bw - 3, 5, { pen, fill: empty ? 0.06 : 0.45, w: 1.5, ...(empty ? { dash: true } : {}), ...(o.hot === 'full' && r === 1 && !(last && d < c) && !empty ? { hot: true } : {}), ...(o.hot === 'last' && last && d < c ? { hot: true } : {}) }));
      els.push(seg(`${id}-f0`, at(x + 5, top + 5), at(x + 5, top + 11), { pen, w: 2, ...(empty ? { o: 0.5 } : {}) }), seg(`${id}-f1`, at(x + bw - 5, top + 5), at(x + bw - 5, top + 11), { pen, w: 2, ...(empty ? { o: 0.5 } : {}) }));
      if (dot) for (let q = 0; q < k; q++) els.push(dotp(`${id}-p${q}`, at(x + 2.5 + (q + 0.5) * u, top - rad - 2.5), { r: rad, pen, enter: 'fade' }));
      else if (k) els.push(txt(`${id}-k`, at(x + bw / 2, top - 9), String(k), { size: Math.min(13, bw - 4), pen, bold: true }));
    }
    if (!show) els.push(txt(`st-${r}-etc`, at(2 * bw + GAP / 2, top - 2), '…', { size: 17, bold: true, pen: 'a' }));
    const end = X(num - 1) + bw;
    if (r === 0 && b > 0) {
      if (many) els.push(txt('st-b', at(end + 22, top - 6), `${b}"人"`, { size: 14, pen: 'e', bold: true }));
      else for (let q = 0; q < b; q++) els.push(dotp(`st-b${q}`, at(end + 8 + (q % cols) * 8.5, top + 6 - Math.floor(q / cols) * 8.5), { r: 3.4, pen: 'e', enter: 'fade' }));
    }
    const info = r === 0 ? (b > 0 ? `${b}人すわれない` : 'ちょうどすわれる') : [d < c ? `最後は ${d}人` : '', e ? `${e}脚余る` : ''].filter(Boolean).join('、') || 'ちょうどすわれる';
    els.push(txt(`st-${r}-i`, at(PW, y + 8), info, { size: 12.5, anchor: 'r', bold: true, pen: r === 0 && b > 0 ? 'e' : 'b', enter: 'none' }));
    const cnt = o.count[r],
      pp = o.people[r];
    if (cnt) {
      const nf = num - e - (d < c ? 1 : 0);
      if (nf > 0) els.push(...brace(`st-${r}-c`, 0, X(nf - 1) + bw, top + 13, cnt, { down: true, pen: 'a', ...(o.hot === 'full' ? { hot: true } : {}) }));
    }
    if (pp) els.push(txt(`st-${r}-pp`, at(PW, top + 26), pp, { size: 13.5, anchor: 'r', bold: true, ...(o.hot === 'people' ? { hot: true, pen: 'b' as Pen } : {}) }));
    y = top + 37;
  });
  return { els, h: y };
}
/** 図の中で、たし算・ひき算の式には、単位の前にかっこをつける */
const par = (e: string): string => (/[+-]/.test(e.replace(/\([^()]*\)/g, '')) ? `(${e})` : e);
export const seat: Word<Seat> = {
  kind: {
    k: 'seat',
    name: '長いすにすわる',
    group: '過不足',
    sub: 'すわれない人・余るいす',
    form: '長いすに、1脚 {0} 人ずつすわると、\n{1} 人がすわれない。\n1脚 {2} 人ずつすわると、\n最後の1脚は {3} 人になり、\nいすは {4} 脚余る',
    f: [
      { name: '1脚の人数（1つめ）', ops: '', size: 's' },
      { name: 'すわれない人数', ops: '', size: 's' },
      { name: '1脚の人数（2つめ）', ops: '', size: 's' },
      { name: '最後の1脚の人数', ops: '', size: 's' },
      { name: '余る脚数', ops: '', size: 's' },
    ],
    ex: [vals('seat', [4, 6, 5, 3, 0]), vals('seat', [5, 14, 7, 7, 2]), vals('seat', [4, 9, 6, 2, 1])],
    note: '最後の1脚もいっぱいなら、1脚の人数と同じ数を入れる。余るいすが無ければ 0',
  },
  make: (t) =>
    until(() => {
      const x = t.ri(7, 24),
        a = t.ri(3, 6),
        c = a + t.pick([1, 1, 2]),
        e = t.pick([0, 0, 1, 1, 2]),
        d = e && t.chance(0.5) ? c : t.ri(1, c - 1);
      const m = c * (x - e - 1) + d,
        b = m - a * x;
      return b >= 2 && b <= 24 ? vals('seat', [a, b, c, d, e]) : null;
    }),
  read: (v) => {
    const a = rInt(v.f[0], '1脚の人数（1つめ）', { min: 1, max: 100 }),
      b = rInt(v.f[1], 'すわれない人数', { min: 0, max: 1000 }),
      c = rInt(v.f[2], '1脚の人数（2つめ）', { min: 1, max: 100 }),
      d = rInt(v.f[3], '最後の1脚の人数', { min: 1, max: 100 }),
      e = rInt(v.f[4], '余る脚数', { min: 0, max: 100 });
    if (d > c) throw new UserError(`最後の1脚の人数は、${c} 以下にしてください`);
    if (a === c) throw new UserError('1脚にすわる人数が同じだと、いすの数が決まりません。ちがう人数にしてください');
    return { a, b, c, d, e };
  },
  text: (p) => `長いす：${p.a}人ずつで${p.b}人すわれず、${p.c}人ずつで${[p.d < p.c ? `最後は${p.d}人` : '', p.e ? `${p.e}脚余る` : ''].filter(Boolean).join('・') || 'ちょうど'}`,
  ask: ({ a, b, c, d, e }) => `何人かの生徒が、長いすにすわる。1脚に $${a}$ 人ずつすわると、${b ? `$${b}$ 人がすわれない` : '全員がちょうどすわれる'}。1脚に $${c}$ 人ずつすわると、${d < c ? `最後の1脚は $${d}$ 人になり、${e ? `だれもすわらない長いすが $${e}$ 脚余る` : '余る長いすは無い'}` : e ? `全員がちょうどすわれて、長いすが $${e}$ 脚余る` : 'どの長いすもちょうどいっぱいになる'}。長いすの数と、生徒の人数を求めよう。`,
  start: () => '長いすの数と、生徒の人数を求める',
  solve(p) {
    const { a, b, c, d, e } = p,
      s = new Story();
    /* 1脚に c 人ずつ、いっぱいにすわる長いすの数は、x−f 脚。最後の1脚に r 人 */
    const part = d < c,
      f = e + (part ? 1 : 0);
    const x = qdiv(Q(b + c * f - (part ? d : 0)), Q(c - a)),
      m = qadd(qmul(Q(a), x), Q(b));
    const good = isNat(x) && x.n > e && isNat(m) && x.n - f >= 0;
    const left = plus(a, b),
      full = f ? `x-${f}` : 'x',
      right = `${f ? `${c}(${full})` : nx(c)}${part ? `+${d}` : ''}`;
    const fig = (o: Partial<Parameters<typeof benches>[1]>, more: string = ''): Scene =>
      sheet(`長いすに${a}人ずつすわる図と、${c}人ずつすわる図。いすの数は同じ。${a}人ずつだと${b}人がすわれない。${c}人ずつだと${part ? `最後の1脚は${d}人` : 'どの長いすもいっぱい'}${e ? `で、${e}脚余る` : ''}${more}`, [(y) => benches(p, { y, n: null, top: '長いす #a{x} 脚', count: [null, null], people: [null, null], ...o })]);
    s.draw(fig({ top: '長いす ？脚' }), { desc: 'いすの数も、生徒の人数も、上の段と下の段で同じ' });
    s.let('長いすの数', '脚', {
      fig: fig({}),
      ng: [
        ['1脚にすわる人数', `$${a}$ 人、$${c}$ 人と、もう分かっているよ`],
        ['すわれない人数', `$${b}$ 人と、もう分かっているよ`],
        part ? ['最後の1脚の人数', `$${d}$ 人と、もう分かっているよ`] : e > 0 && ['余る長いすの数', `$${e}$ 脚と、もう分かっているよ`],
      ],
      why: why('なぜ、いすの数を x にするの？', '**いすの数**が分かれば、かけ算で人数が書けるから。', [{ text: `1脚に $${a}$ 人ずつ $x$ 脚なら、$${nx(a)}$ 人。生徒の人数を $x$ にすると、わり算（分数）が出てきて、式がややこしくなる。` }]),
    });
    s.put(name('生徒の人数', left), {
      label: `${a}人ずつのとき`,
      goal: '生徒の人数を、x の式で書く',
      desc: `$${a}$ 人ずつ $x$ 脚で $${plus(a, 0)}$ 人${b ? `。すわれない $${b}$ 人をたす` : ''}`,
      fig: fig({ count: [null, null], people: [`${par(left)} 人`, null] }),
      quiz: askExp(`$${a}$ 人ずつで${b ? `、$${b}$ 人すわれない` : 'ちょうど'}。生徒の人数は？`, left, [
        b > 0 && [plus(a, -b), 'すわれなかった人も、生徒の人数に入るよ'],
        b > 0 && [plus(a, 0), `すわれなかった $${b}$ 人を、数えわすれているよ`],
        b > 0 && [plus(b, a), `$x$ は長いすの数。1脚に何人かな？`],
        [`x+${a}`, `1脚に $${a}$ 人が $x$ 脚分だから、かけ算だよ`],
      ]),
      why: b ? why('すわれない人は、なぜたすの？', '生徒の人数 ＝ すわった人 ＋ すわれなかった人。', [
            { fig: fig({ count: [null, null], people: [`${par(left)} 人`, null] }), note: '上の段を見よう。青がすわった人、赤がすわれなかった人' },
            { lines: ctr(`#a{${plus(a, 0)}}+#e{${b}}`), note: `青の人と赤の人を合わせて、全員で $(${left})$ 人` },
          ]) : why('人数は、なぜかけ算なの？', '人数 ＝ 1脚の人数 × いすの数。', [{ lines: ctr(`${a}×x=${plus(a, 0)}`) }]),
    });
    if (f)
      s.put(name('いっぱいの長いす', full), {
        label: 'いっぱいの長いすの数',
        goal: `${c}人がすわっている長いすの数を、x の式で書く`,
        desc: [part ? `最後の1脚は $${d}$ 人だけ` : '', e ? `$${e}$ 脚は空いている` : ''].filter(Boolean).join('。') + `。だから、$${c}$ 人いっぱいなのは $(${full})$ 脚`,
        fig: fig({ count: [null, `(${full}) 脚`], people: [`${par(left)} 人`, null], hot: 'full' }),
        quiz: askExp(`$${c}$ 人いっぱいにすわっている長いすは、何脚？`, full, [
          ['x', `$x$ 脚全部がいっぱい、ではないよ。右の端を見よう`],
          e > 0 && part && [`x-${e}`, `最後の1脚も $${d}$ 人で、いっぱいではないよ`],
          [`x+${f}`, 'いっぱいのいすは、全部のいすより少ないよ'],
          [nx(c), 'それは人数。いすの数をきいているよ'],
        ]),
        why: why(`なぜ $${full}$ 脚なの？`, `全部の $x$ 脚から、**いっぱいでない長いす**をのぞく。`, [
          { fig: fig({ count: [null, `(${full}) 脚`], people: [null, null], hot: 'full' }), note: `のぞくのは、${[part ? `$${d}$ 人だけの最後の $1$ 脚` : '', e ? `空いている $${e}$ 脚` : ''].filter(Boolean).join('と、')}${part && e ? `。合わせて $${f}$ 脚` : ''}` },
        ], part ? '最後の1脚を、ひきわすれないように。' : undefined),
      });
    s.put([name('生徒の人数', left), name('生徒の人数', right)], {
      label: `${c}人ずつのとき`,
      goal: '同じ人数を、もう1つの書き方で表す',
      desc: `$${c}$ 人ずつ $${f ? `(${full})` : 'x'}$ 脚${part ? `と、最後の1脚の $${d}$ 人` : ''}`,
      fig: fig({ count: [null, f ? `(${full}) 脚` : 'x 脚'], people: [`${par(left)} 人`, `${par(right)} 人`], hot: 'last' }),
      quiz: askExp(`$${c}$ 人ずつのときの、生徒の人数は？`, right, [
        part && [`${c}(x-${e || 1})${e ? `+${d}` : ''}`, e ? `最後の1脚は、$${c}$ 人いっぱいではないよ` : `最後の1脚の $${d}$ 人も、たそう`],
        part && [`${nx(c)}+${d}`, `$${c}$ 人いっぱいの長いすは、$(${full})$ 脚だよ`],
        f > 0 && [`${nx(c)}-${f}${part ? `+${d}` : ''}`, `$${f}$ は人数ではなく、いすの数。かっこをつけよう`],
        part && [`${c}(${full})-${d}`, `最後の1脚にも、$${d}$ 人すわっているよ`],
        !part && e > 0 && [nx(c), `空いている $${e}$ 脚には、だれもすわっていないよ`],
        f > 0 && [full, `それは、いっぱいの長いすの数。1脚に何人すわっているかな？`],
        !f && [`x+${c}`, `1脚に $${c}$ 人が $x$ 脚分だから、かけ算だよ`],
      ]),
      why: why(part ? '最後の1脚は、なぜ別に数えるの？' : e ? '空いている長いすは、数えないの？' : '人数は、なぜかけ算なの？', part ? `最後の1脚だけ、人数がちがうから。**いっぱいの分**と**最後の1脚**に分けて、たす。` : e ? '人数を出すときは、数えない。だれもすわっていないから。**人がいる長いす**だけを使う。' : 'どの長いすにも、**同じ人数**がすわっているから。', [{ lines: ctr(`#a{${f ? `${c}(${full})` : nx(c)}}${part ? `+#b{${d}}` : ''}`), note: part ? `青が、いっぱいの長いすの人。だいだいが、最後の1脚の人` : `$${c}$ 人ずつ $${f ? `(${full})` : 'x'}$ 脚` }]),
    });
    const E = new LinEq(left, right);
    s.equate(E.line(), {
      same: '生徒の人数',
      fig: fig({ count: [null, f ? `(${full}) 脚` : 'x 脚'], people: [`${par(left)} 人`, `${par(right)} 人`], hot: 'people' }),
      desc: 'すわり方を変えても、生徒の人数は変わらない',
      quiz: askEq(`${left}=${right}`, [
        part && [`${left}=${nx(c)}+${d}`, `いっぱいの長いすは $x$ 脚ではないよ`],
        b > 0 && [`${plus(a, -b)}=${right}`, 'すわれなかった人も、生徒の人数に入るよ'],
        f > 0 && [`${left}=${nx(c)}`, '右の端の、空いている所を見よう'],
        part && [`${left}=${c}(${full})-${d}`, `最後の1脚の $${d}$ 人は、たすよ`],
      ]),
      why: why('何と何が等しいの？', '**生徒の人数**。すわり方をどう変えても、人数は変わらない。', [{ fig: fig({ count: [null, f ? `(${full}) 脚` : 'x 脚'], people: [`${par(left)} 人`, `${par(right)} 人`], hot: 'people' }), note: '上の段と下の段で、丸の数は同じ' }], 'いすの数も、上と下で同じ $x$ 脚。だから、どちらの式も同じ $x$ で書ける。'),
    });
    s.solve(E);
    if (!good) {
      const bad = x.d !== 1 ? '長いすの数が整数にならない' : x.n <= 0 ? '長いすの数が $0$ か負の数になる' : `長いすが $${x.n}$ 脚しかないのに、$${e}$ 脚余ることはできない`;
      s.check(name('長いすの数', nd(x)), { ok: false, desc: bad, why: whyFit('count', '長いすの数') });
      const empty = c * e + (part ? c - d : 0);
      const note =
        c < a
          ? `1脚の人数を $${a}$ 人から $${c}$ 人にへらすと、すわれない人はふえるはず。2つのすわり方の数を、見直そう。`
          : x.d !== 1
            ? `1脚に $${c - a}$ 人ずつ多くすわるとき、${b ? `すわれなかった $${b}$ 人と、` : ''}空いた $${empty}$ 人分${b ? `を合わせて $${b + empty}$ 人分` : ''}。これが $${c - a}$ でわりきれないので、いすの数は整数にならない。`
            : `計算では、長いすは $${nd(x)}$ 脚。すわる人数や余る脚数が、いすの数に合っているか、見直そう。`;
      return s.none('この数だと、あてはまる長いすの数は無い', { desc: bad, check: note });
    }
    const X = x.n;
    s.check([ctr(`${a}×${X}${b ? `+${b}` : ''}=${m.n}`), ctr(`${c}×${f ? `(${X}-${f})` : X}${part ? `+${d}` : ''}=${m.n}`)], {
      desc: `どちらのすわり方でも $${m.n}$ 人。いすの数も自然数`,
      fig: fig({ n: X, top: `長いす ${X} 脚`, count: [null, X <= 12 && X - f > 0 ? `${X - f} 脚` : null], people: [`${m.n} 人`, `${m.n} 人`] }, `。長いすは${X}脚、生徒は${m.n}人`),
      why: whyFit('count', '長いすの数や人数'),
    });
    s.answer(`長いす **${X} 脚**、生徒 **${m.n} 人**`, {
      desc: '$x$ は長いすの数。生徒の人数も、わすれずに答える',
      quiz: choose('きかれたことに、どう答える？', `長いす $${X}$ 脚、生徒 $${m.n}$ 人`, [
        [`長いす $${X}$ 脚`, '生徒の人数も、きかれているよ'],
        [`生徒 $${X}$ 人`, '$x$ は、長いすの数だったよ'],
        [`長いす $${X}$ 脚、生徒 $${a * X}$ 人`, b ? 'すわれなかった人も、生徒の人数に入れよう' : ''],
      ]),
    });
    const seatsLeft = c * X - m.n;
    return s.done({
      check:
        c > a
          ? `べつの考え方：1脚に $${c - a}$ 人ずつ多くすわると、${b && seatsLeft ? `すわれなかった $${b}$ 人がすわれて、さらに空席が $${seatsLeft}$ 人分できる。$${b}+${seatsLeft}=${b + seatsLeft}$ 人分で、` : b ? `すわれなかった $${b}$ 人が、ちょうどすわれる。` : `空席が $${seatsLeft}$ 人分できる。`}$${b + seatsLeft}÷${c - a}=${X}$ 脚。`
          : `$${a}$ 人ずつなら $${a}×${X}${b ? `+${b}` : ''}=${m.n}$ 人、$${c}$ 人ずつなら $${c}×${X - f}${part ? `+${d}` : ''}=${m.n}$ 人。人数がぴったり合う。`,
    });
  },
};
