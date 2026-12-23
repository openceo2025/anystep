/* 調査の選び方。
 *   kind  全数調査と標本調査の、どちらがよいか（場面をえらぶ）
 *   own   自分の調べたいことを、3つの問いで決める
 *   term  母集団・標本・標本の大きさ
 *   pick  標本の選び方は、かたよっていないか
 *   rand  乱数で、名簿から選ぶ */
import { UserError } from '../../core/step.ts';
import type { El, Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, say } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { nodesStr, rOpt, vals } from '../../kit/vals.ts';
import { askNum, checkPart, rCount, wd, type Word } from './base.ts';
import { checks, chipFig, drawN, mixOrder, pot, share, sheet, strips, type Chip, type PotO, type Shape } from './figs.ts';
import { whyAll, whyBig, whyRandom, whyRatio } from './whys.ts';

const D = 40,
  M = 12;
/** 調べる人・ものの図。how：none まだ、all 全部、part 一部 */
const who = (shape: Shape, name: string, how: 'none' | 'all' | 'part', o: Partial<PotO> = {}): El[] =>
  pot({ shape, D, m: M, bag: name, tray: how === 'part' ? '標本' : how === 'all' ? '標本はとらない' : '調べる分', out: how === 'part', mix: 'b', pen: (i) => (how === 'all' ? 'a' : how === 'part' && i < M ? 'c' : null), ...o });

/* ---- 全数調査か、標本調査か ---- */

/** なぜ、全部は調べられない（調べる）のか：lost こわれる・なくなる、many 多すぎる、each 1つ1つの結果がいる */
type Why3 = 'lost' | 'many' | 'each';
interface Case {
  t: string;
  /** 母集団の名前 */
  pop: string;
  /** 図の上に出す、短い名前 */
  pb: string;
  shape: Shape;
  by: Why3;
  /** 調べると、なくなるか */
  lost: boolean;
  /** 数がとても多いか */
  many: boolean;
  /** 1つ1つの結果がいるか */
  each: boolean;
  /** 模範の「わけ」 */
  why: string;
  /** 逆の調べ方をしたら、どう困るか */
  bad: string;
  u: string;
}
const CASES = {
  census: { t: '国勢調査', pop: '国に住むすべての人', pb: '国に住む人', shape: 'man', by: 'each', lost: false, many: true, each: true, why: '国に住む人の数やようすを、もれなく知る必要があるから', bad: '一部の世帯だけだと、正しい人口が分からない', u: '人' },
  battery: { t: '電池の寿命の検査', pop: '工場で作ったすべての電池', pb: '作った電池', shape: 'box', by: 'lost', lost: true, many: true, each: false, why: '全部を使い切って調べると、売る電池がなくなるから', bad: '全部を使い切ると、売るものがなくなる', u: '個' },
  health: { t: '学校の健康診断', pop: 'その学校のすべての生徒', pb: '学校の生徒', shape: 'man', by: 'each', lost: false, many: false, each: true, why: '1人1人の健康のようすを、知る必要があるから', bad: '選ばれなかった人の病気に、気づけない', u: '人' },
  tv: { t: 'テレビの視聴率調査', pop: 'その地域のテレビのあるすべての世帯', pb: '地域の世帯', shape: 'home', by: 'many', lost: false, many: true, each: false, why: '世帯の数がとても多く、全部を調べると、時間や費用がかかりすぎるから', bad: '全部の家を調べるには、時間も費用もかかりすぎる', u: '世帯' },
  can: { t: 'かんづめの中身の検査', pop: '工場で作ったすべてのかんづめ', pb: '作ったかんづめ', shape: 'box', by: 'lost', lost: true, many: true, each: false, why: '全部を開けて調べると、売るかんづめがなくなるから', bad: '全部を開けると、売るものがなくなる', u: '個' },
  exit: { t: '選挙の出口調査', pop: '投票したすべての人', pb: '投票した人', shape: 'man', by: 'many', lost: false, many: true, each: false, why: '投票した人の数が多く、全員に聞くと、時間や手間がかかりすぎるから', bad: '全員に聞いていると、時間がかかりすぎる', u: '人' },
  poll: { t: '世論調査', pop: '全国の有権者', pb: '全国の有権者', shape: 'man', by: 'many', lost: false, many: true, each: false, why: '有権者の数がとても多く、全員に聞くと、時間や費用がかかりすぎるから', bad: '全員に聞くには、時間も費用もかかりすぎる', u: '人' },
  bag: { t: '空港の手荷物の検査', pop: '飛行機に乗る人のすべての荷物', pb: '乗る人の荷物', shape: 'box', by: 'each', lost: false, many: true, each: true, why: '1つでも危険な物を見のがすと、事故につながるから', bad: '調べなかった荷物に、危険な物があるかもしれない', u: '個' },
  exam: { t: '高校の入学試験', pop: 'その高校を受けるすべての人', pb: '受験する人', shape: 'man', by: 'each', lost: false, many: false, each: true, why: '1人1人の合格・不合格を、決める必要があるから', bad: '試験を受けない人の、合格・不合格を決められない', u: '人' },
  river: { t: '川の水質の検査', pop: 'その川を流れるすべての水', pb: '川の水', shape: 'egg', by: 'many', lost: false, many: true, each: false, why: '川の水を全部くみ上げて調べることは、できないから', bad: '川の水を、全部くみ上げることはできない', u: 'か所' },
  bulb: { t: '電球の寿命の検査', pop: '工場で作ったすべての電球', pb: '作った電球', shape: 'ball', by: 'lost', lost: true, many: true, each: false, why: '全部を切れるまで光らせて調べると、売る電球がなくなるから', bad: '全部を切れるまで光らせると、売るものがなくなる', u: '個' },
  role: { t: 'クラスの係の希望調べ', pop: 'そのクラスのすべての人', pb: 'クラスの人', shape: 'man', by: 'each', lost: false, many: false, each: true, why: '全員の係を決めるために、1人1人の希望がいるから', bad: '聞かれなかった人の希望が、分からない', u: '人' },
  apple: { t: 'みかんのあまさの検査', pop: 'その畑でとれたすべてのみかん', pb: '畑のみかん', shape: 'ball', by: 'lost', lost: true, many: true, each: false, why: '全部をしぼって調べると、売るみかんがなくなるから', bad: '全部をしぼると、売るものがなくなる', u: '個' },
  fish: { t: '湖にいる魚の数の調査', pop: '湖にいるすべての魚', pb: '湖の魚', shape: 'fish', by: 'many', lost: false, many: true, each: false, why: '湖の魚を、1匹も残さずつかまえて数えることは、できないから', bad: '1匹も残さずに、つかまえることはできない', u: '匹' },
} satisfies Record<string, Case>;
type CK = keyof typeof CASES;
const CKS = Object.keys(CASES) as CK[];

const Q3 = ['調べると、こわれる・なくなる？', '数が、とても多い？', '1つ1つの結果が、必要？'];
const marks = (c: Pick<Case, 'lost' | 'many' | 'each'>, upto: number, hot = -1): El[] =>
  checks(Q3.map((t, i) => {
    const on = [c.lost, c.many, c.each][i];
    return { t, m: i < upto ? (on ? 'はい' : 'いいえ') : '？', ...(i < upto && on ? { pen: i === 2 ? ('a' as const) : ('c' as const) } : {}), hot: i === hot };
  }));
const H3 = 206;

/** 全数・標本を、3つの問いから決める手。kind と own で使う */
function judge(c: Case, o: { all: boolean; name: string }): KitSolution {
  const b = steps(),
    { all } = o;
  const T = all ? '全数調査' : '標本調査',
    F = all ? '標本調査' : '全数調査';
  const alt = (n: number): string => `${c.pb}の図と、3つの問いの表。${Q3.slice(0, n).map((q, i) => `${q}${[c.lost, c.many, c.each][i] ? 'はい' : 'いいえ'}`).join('。')}`;
  b.start([], { label: '調べることを整理する', desc: '全部を調べるのが「全数調査」。一部を調べて、全体を推定するのが「標本調査」', goal: '全数調査と標本調査の、どちらがよいかを決める', fig: sheet([...who(c.shape, c.pb, 'none'), ...marks(c, 0)], alt(0), H3) });
  b.add(say(`母集団は、**${c.pop}**`), {
    label: '母集団をはっきりさせる',
    goal: '何のようすを知りたいのかを、はっきりさせる',
    desc: 'ようすを知りたい、もとになる全体を「母集団」という',
    why: why('なぜ、はじめに母集団を決めるの？', '「だれの・何の」ようすを知りたいかが決まらないと、だれを調べればよいかも決まらないから。', [{ text: `今回知りたいのは、${c.pop}のようす。` }, { lines: ctr('"母集団"→"その全部を調べる：全数調査"') }, { lines: ctr('"母集団"→"その一部を調べる：標本調査"') }]),
    fig: sheet([...who(c.shape, `母集団：${c.pb}`, 'none'), ...marks(c, 0)], alt(0), H3),
    quiz: choose('この調査の母集団は？', c.pop, [
      ['調べるために選んだ、一部だけ', 'それは「標本」だよ。ようすを知りたいのは、どの全体かな'],
      ['調べて分かった、結果や数', '母集団は、調べる人や物の集まりのこと。だれ（何）のようすを知りたいのかな'],
    ]),
  });
  b.group({
    label: '全部を調べたら、どうなる？',
    goal: '全部を調べてよいか、調べる必要があるかを考える',
    desc: c.by === 'lost' ? '調べると、こわれたり、なくなったりする' : c.by === 'many' ? '数がとても多く、全部を調べるのはむずかしい' : '1つ1つの結果が必要だから、一部だけでは足りない',
    quiz: choose('この調査で、いちばん大切なことは？', { lost: c.pb === '調べたいもの' ? '調べると、調べたものがなくなること' : '調べると、売るものなどがなくなること', many: '数が多くて、全部は調べきれないこと', each: '1つ1つの結果が、必要なこと' }[c.by], [
      c.by !== 'each' && ['1つ1つの結果が、必要なこと', '知りたいのは、全体のようす。1つ1つを知らないと困るかな？'],
      c.by !== 'lost' && ['調べると、こわれてしまうこと', '調べたあとも、もとのまま残るよ'],
      c.by === 'each' ? ['数が多くて、調べきれないこと', c.many ? '数は多いけれど、それでも調べないと困るのは、なぜ？' : '調べきれないほどの数かな？'] : false,
      c.by === 'lost' && ['正確に、調べられないこと', '1つずつなら、正確に調べられるよ。でも、調べたあとは、どうなるかな'],
    ]),
  });
  b.step([], { label: 'こわれる・なくなる？', desc: c.lost ? 'はい。調べたものは、もう使えなくなる' : 'いいえ。調べても、もとのまま残る', fig: sheet([...who(c.shape, `母集団：${c.pb}`, 'none'), ...marks(c, 1, 0)], alt(1), H3) });
  b.step([], { label: '数がとても多い？', desc: c.many ? 'はい。全部を調べるには、たくさんの時間や費用がかかる' : 'いいえ。全部を調べられる数', fig: sheet([...who(c.shape, `母集団：${c.pb}`, 'none'), ...marks(c, 2, 1)], alt(2), H3) });
  b.step([], { label: '1つ1つの結果が必要？', desc: c.each ? 'はい。一部だけを調べると、困ることが起こる' : 'いいえ。全体のようすが、だいたい分かればよい', fig: sheet([...who(c.shape, `母集団：${c.pb}`, 'none'), ...marks(c, 3, 2)], alt(3), H3), why: all ? WHY_EACH(c) : whyAll('10000', c.u) });
  b.add(ctr(`#${all ? 'a' : 'c'}{"${T}"}"がよい"`), {
    label: 'どちらかを決める',
    goal: '全数調査か標本調査かを決める',
    desc: all ? '全部を調べないと困るから、全数調査をする' : '一部を調べて、全体のようすを推定すればよい',
    why: all ? why('全数調査の、よくない所は？', '全数調査は正確。でも、**時間・手間・費用**がたくさんかかる。だから、必要なときにする。', [{ text: `それでも全数調査をするのは、${c.why}。` }]) : whyRatio(c.shape, 0.3, '目あてのもの'),
    fig: sheet([...who(c.shape, `母集団：${c.pb}`, all ? 'all' : 'part'), ...marks(c, 3)], `${alt(3)}。${all ? '全部を調べる' : '一部を取り出して調べる'}`, H3),
    quiz: choose('どちらの調べ方がよい？', T, [[F, all ? `${c.bad}よ。それでもよいかな？` : `${c.bad}よ。全部を調べる必要があるかな？`]]),
  });
  b.add([say(`${T}がよい。`), say(`わけ：${c.why}。`)], {
    label: 'わけを書く',
    goal: '「何が、どうなるから」と、わけを書く',
    desc: 'わけは、その調査の場面の言葉で、くわしく書く',
    why: why('わけは、どう書けばいいの？', '「大変だから」だけでは、何が大変なのか伝わらない。**何を・どうすると・どうなるから**、と書く。', [{ text: `× 大変だから` }, { text: `○ ${c.why}` }]),
    quiz: choose('わけの書き方で、よいものは？', c.why, [
      ['大変だから', '何が、どう大変なのかが伝わらないよ。くわしく書こう'],
      [all ? '標本調査は、いつもまちがっているから' : '全数調査は、いつもまちがっているから', all ? '標本調査も、選び方がよければ役に立つよ。この場面で困ることを書こう' : '全数調査がまちがっているわけではないよ。この場面で困ることを書こう'],
      ['みんなが、そうしているから', 'この調査の場面で、何が起こるかを考えよう'],
    ]),
  });
  return b.done({ answer: `**${T}**。わけは、${c.why}`, check: `${F}だと、困ることがある。${c.bad}。だから、${T}がよい！`, doneGoal: 'わけをつけて、決められた！' });
}
const WHY_EACH = (c: Case): Why =>
  why('全部を調べるのは、どんなとき？', '**1人1人・1つ1つの結果が必要**なときや、**見のがすと困る**とき。または、数が少なくて、すぐに調べられるとき。', [
    { fig: sheet(who(c.shape, c.pb, 'part'), '一部だけを調べて、残りが灰色のままの図', 108), note: '一部だけを調べると、灰色の分の結果は、分からないまま' },
    { text: `この場面では、${c.bad}。` },
  ]);

export const kindW: Word<{ c: CK }> = {
  kind: {
    k: 'kind',
    name: '全数か標本か',
    group: '調査の選び方',
    sub: '国勢調査・電池の寿命など',
    form: '{a} は、\n全数調査と標本調査の、\nどちらがよい？',
    f: [],
    o: [{ name: '調査', items: CKS.map((v) => ({ v, t: CASES[v].t })) }],
    ex: [vals('kind', [], ['battery']), vals('kind', [], ['health']), vals('kind', [], ['tv']), vals('kind', [], ['census'])],
  },
  make: (t) => vals('kind', [], [t.pick(CKS)]),
  read: (v) => ({ c: rOpt(v, 0, CKS) }),
  text: (p) => `${CASES[p.c].t}は、全数調査か標本調査か`,
  ask: (p) => ({ text: `「${CASES[p.c].t}」は、全数調査と標本調査の、どちらでするのがよいだろう？ わけも答えよう。` }),
  start: () => '全数調査と標本調査の、どちらがよいかを決める',
  solve: ({ c }) => judge(CASES[c], { all: CASES[c].each, name: CASES[c].t }),
};

/* ---- 自分で決める ---- */

const YN = [
  { v: 'y', t: 'はい' },
  { v: 'n', t: 'いいえ' },
];
interface Own {
  lost: boolean;
  many: boolean;
  each: boolean;
}
export const ownW: Word<Own> = {
  kind: {
    k: 'own',
    name: '自分で決める',
    group: '調査の選び方',
    sub: '調べたいことを、3つの問いで',
    form: '自分の調べたいことについて\n調べると、こわれる・なくなる？ {a}\n数が、とても多い？ {b}\n1つ1つの結果が、必要？ {c}',
    f: [],
    o: [
      { name: 'こわれる・なくなる', items: YN },
      { name: '数がとても多い', items: YN },
      { name: '1つ1つの結果が必要', items: YN },
    ],
    ex: [vals('own', [], ['y', 'y', 'n']), vals('own', [], ['n', 'n', 'y']), vals('own', [], ['n', 'y', 'n']), vals('own', [], ['n', 'n', 'n'])],
    note: '一覧に無い調査も、3つの問いに答えれば、どちらがよいかを考えられる',
  },
  make: (t) => vals('own', [], t.pick([['y', 'y', 'n'], ['y', 'n', 'n'], ['n', 'n', 'y'], ['n', 'y', 'n'], ['n', 'y', 'y'], ['n', 'n', 'n']])),
  read(v) {
    const [lost, many, each] = [0, 1, 2].map((i) => rOpt(v, i, ['y', 'n'] as const) === 'y');
    if (lost && each) throw new UserError('調べるとなくなるのに、1つ1つの結果も必要、という形になっています。この場合は、こわさずに調べる方法をさがすことになります。どちらかを「いいえ」にしてください');
    return { lost, many, each };
  },
  text: (p) => (p.lost ? '調べるとなくなるものの調査' : p.each ? '1つ1つの結果が必要な調査' : p.many ? '数がとても多いものの調査' : '少ない数の、全体のようすの調査'),
  ask: (p) => ({ text: `あるものを調べたい。\n調べると、${p.lost ? 'こわれたり、なくなったりする' : 'こわれたり、なくなったりはしない'}。\n数は、${p.many ? 'とても多い' : 'あまり多くない'}。\n1つ1つの結果は、${p.each ? '必要' : 'なくてもよい'}。\n全数調査と標本調査の、どちらがよいだろう？` }),
  start: () => '全数調査と標本調査の、どちらがよいかを決める',
  solve(p) {
    const small = !p.lost && !p.many && !p.each;
    const by: Why3 = p.each ? 'each' : p.lost ? 'lost' : 'many';
    const c: Case = {
      t: '調べたいこと',
      pop: '調べたいもの全部',
      pb: '調べたいもの',
      shape: 'ball',
      by,
      ...p,
      why: p.each ? '1つ1つの結果が必要で、一部だけでは足りないから' : p.lost ? '全部を調べると、調べたものがなくなってしまうから' : '数がとても多く、全部を調べると、時間や費用がかかりすぎるから',
      bad: p.each ? '調べなかったものの結果が、分からない' : p.lost ? '調べたものが、全部なくなる' : '時間や費用が、かかりすぎる',
      u: '個',
    };
    if (!small) return judge(c, { all: p.each, name: c.t });
    /* 少なくて、こわれず、1つ1つの結果もいらない：全数調査ができる */
    const b = steps();
    const F = (n: number, how: 'none' | 'all'): Scene => sheet([...who('ball', '調べたいもの', how, { D: 16, m: 5 }), ...marks(p, n)], '調べたいものの図と、3つの問いの表', H3);
    b.start([], { label: '調べることを整理する', desc: '全部を調べるのが「全数調査」。一部を調べて、全体を推定するのが「標本調査」', goal: ownW.start(p), fig: F(0, 'none') });
    b.add([], { label: '3つの問いに答える', goal: '全部を調べてよいか、調べる必要があるかを考える', desc: 'こわれない。数は多くない。全部を調べても、困ることは無い', fig: F(3, 'none'), why: why('全部を調べられるのは、どんなとき？', '数が**あまり多くなく**、調べても**こわれたり、なくなったりしない**とき。', [{ text: '10個を調べるなら、すぐに終わる。10000個なら、とてもたいへん。' }, { text: '電池の寿命のように、使い切って調べるものは、数が少なくても、全部は調べられない。' }]), quiz: choose('全部を調べると、困ることはある？', 'とくに無い', [['時間がかかりすぎる', '数は、あまり多くないよ'], ['調べたものがなくなる', '調べても、もとのまま残るよ']]) });
    b.add([say('**全数調査**ができる'), say('わけ：数が少なく、全部を調べられるから')], { label: 'どちらかを決める', goal: '全数調査か標本調査かを決める', desc: '全部を調べられるなら、推定しなくても、正しい結果が分かる', fig: F(3, 'all'), why: why('いつも標本調査のほうが、よいの？', '標本調査は、手間がへるかわりに、**結果が少しずれる**。全部を調べられるなら、全数調査のほうが正確。', [{ text: '30人のクラスで好きな給食を知りたいなら、全員に聞くほうがはやくて正しい。' }]), quiz: choose('どちらの調べ方がよい？', '全数調査', [['標本調査', '標本調査でもよいけれど、結果が少しずれるよ。数が少ないなら？']]) });
    return b.done({ answer: '**全数調査**。わけは、数が少なく、全部を調べられるから', check: '全部を調べれば、「およそ」ではなく、ぴったりの結果が分かる！', doneGoal: 'わけをつけて、決められた！' });
  },
};

/* ---- 母集団・標本・標本の大きさ ---- */

interface Tm {
  t: string;
  pop: string;
  smp: string;
  u: string;
  shape: Shape;
  thing: string;
  q: (N: number, n: number) => string;
  Ns: readonly number[];
  ns: readonly number[];
}
const TERMS = {
  school: { t: '学校の生徒', pop: '全校生徒', smp: '選んだ生徒', u: '人', shape: 'man', thing: '通学時間', q: (N, n) => `全校生徒 $${N}$ 人の中学校で、通学時間のようすを知るために、$${n}$ 人を無作為に選んで調べた。`, Ns: [320, 380, 450, 520, 640], ns: [30, 40, 50, 60, 80] },
  lamp: { t: '工場の製品', pop: '1日に作った電球', smp: '取り出した電球', u: '個', shape: 'ball', thing: '寿命', q: (N, n) => `ある工場で1日に作った $${N}$ 個の電球の寿命を知るために、$${n}$ 個を無作為に取り出して調べた。`, Ns: [2000, 3000, 5000, 8000, 10000], ns: [20, 50, 80, 100, 200] },
  city: { t: '市の有権者', pop: '市の有権者', smp: '選んだ有権者', u: '人', shape: 'man', thing: '意見', q: (N, n) => `有権者が $${N}$ 人いる市で、新しい図書館についての意見を知るために、$${n}$ 人を無作為に選んで聞いた。`, Ns: [25000, 48000, 60000, 85000, 120000], ns: [500, 800, 1000, 1500] },
  home: { t: '町の世帯', pop: '町の世帯', smp: '選んだ世帯', u: '世帯', shape: 'home', thing: 'ごみの量', q: (N, n) => `$${N}$ 世帯が住む町で、1日のごみの量を知るために、$${n}$ 世帯を無作為に選んで調べた。`, Ns: [1800, 2400, 3600, 5200], ns: [60, 90, 120, 150] },
} satisfies Record<string, Tm>;
type TMK = keyof typeof TERMS;
const TMKS = Object.keys(TERMS) as TMK[];
interface Term {
  s: TMK;
  N: number;
  n: number;
}
export const termW: Word<Term> = {
  kind: {
    k: 'term',
    name: '母集団と標本',
    group: '調査の選び方',
    sub: '標本の大きさを答える',
    form: '{a} {0} から\n{1} を無作為に選んで調べた。\n母集団・標本・標本の大きさは？',
    f: [
      { name: '全体の数', ops: '', size: 'm' },
      { name: '選んだ数', ops: '', size: 's' },
    ],
    o: [{ name: '場面', items: TMKS.map((v) => ({ v, t: TERMS[v].t })) }],
    ex: [vals('term', [450, 40], ['school']), vals('term', [5000, 100], ['lamp']), vals('term', [48000, 1000], ['city'])],
  },
  make(t) {
    const s = t.pick(TMKS);
    return vals('term', [t.pick(TERMS[s].Ns), t.pick(TERMS[s].ns)], [s]);
  },
  read(v) {
    const p = { s: rOpt(v, 0, TMKS), N: rCount(v.f[0], '全体の数'), n: rCount(v.f[1], '選んだ数') };
    checkPart(p.n, p.N, '全体の数', '選んだ数');
    return p;
  },
  text: (p) => `${TERMS[p.s].t}${p.N}${TERMS[p.s].u}から${p.n}${TERMS[p.s].u}を選ぶ調査`,
  ask: (p) => ({ text: `${TERMS[p.s].q(p.N, p.n)}この調査の、母集団・標本・標本の大きさを答えよう。` }),
  start: () => '母集団・標本・標本の大きさを答える',
  solve({ s, N, n }) {
    const T = TERMS[s],
      u = T.u,
      b = steps();
    const dN = drawN(N),
      m = n <= 24 && n < dN ? n : Math.max(1, Math.min(20, Math.round((dN * n) / N) < 6 ? 8 : 16, dN - 1));
    const F = (bag: string, tray: string, out: boolean, st: 0 | 1 | 2, alt: string): Scene => sheet(pot({ shape: T.shape, D: dN, m, bag, tray, out, mix: 'b', pen: (i) => (st > 0 && !(out && i < m) ? 'a' : out && i < m && st > 1 ? 'c' : null), dimBag: st === 2 }), alt, 112);
    b.start([], { label: '図に整理する', desc: `左が全体、右が選んで調べる分${dN < N ? '（図では、数をへらしてかいてある）' : ''}`, goal: '母集団・標本・標本の大きさを答える', fig: F(`${T.pop} ${N}${u}`, `調べる ${n}${u}`, false, 0, `${T.pop} ${N}${u}の図`) });
    b.add(say(`母集団：**${T.pop} ${N} ${u}**`), {
      label: '母集団を見つける',
      goal: 'ようすを知りたい全体（母集団）を見つける',
      desc: `知りたいのは、${T.pop}全体の${T.thing}のようす。これが母集団`,
      why: why('「母集団」って、何？', '調査で、**ようすを知りたい もとの全体**のこと。「集団」といっても、人だけでなく、物のこともある。', [{ fig: F(`母集団 ${N}${u}`, '標本', false, 1, `母集団の ${N}${u}に色がついた図`), note: `青いもの全部が、母集団。${T.pop} $${N}$ ${u}` }], '調べた人（物）だけを、母集団とまちがえないようにしよう。'),
      fig: F(`母集団 ${N}${u}`, `調べる ${n}${u}`, false, 1, `母集団の ${N}${u}に色がついた図`),
      quiz: choose('母集団は、どれ？', `${T.pop} $${N}$ ${u}`, [
        [`${T.smp} $${n}$ ${u}`, 'それは、実際に調べた一部。ようすを知りたいのは、どの全体？'],
        [`選ばれなかった $${N - n}$ ${u}`, '選ばれたものも、ようすを知りたい全体に入っているよ'],
      ]),
    });
    b.add(say(`標本：**${T.smp} ${n} ${u}**`), {
      label: '標本を見つける',
      goal: '実際に調べた一部（標本）を見つける',
      desc: `母集団から取り出して、実際に調べた $${n}$ ${u}が標本`,
      why: whyRandom(T.shape, 0.3, '目あてのもの'),
      fig: F(`母集団 ${N}${u}`, '標本', true, 2, '母集団から、標本を右の箱に取り出した図'),
      quiz: choose('標本は、どれ？', `${T.smp} $${n}$ ${u}`, [
        [`${T.pop} $${N}$ ${u}`, 'それは母集団。標本は、母集団から取り出した一部だよ'],
        [`選ばれなかった $${N - n}$ ${u}`, '標本は、取り出して「調べた」ほうだよ'],
      ]),
    });
    b.add(ctr(`"標本の大きさ"=#c{${n}}`), {
      label: '標本の大きさを答える',
      goal: '標本の中の数（標本の大きさ）を答える',
      desc: `標本の中にふくまれる個数や人数が「標本の大きさ」。$${n}$ ${u}だから $${n}$`,
      why: whyBig(0.4, Math.min(n, 100)),
      fig: F(`母集団 ${N}${u}`, `標本の大きさ ${n}`, true, 2, `標本の大きさが ${n}だと分かる図`),
      quiz: askNum('標本の大きさは？', n, '', [
        [N, 'それは、母集団のほうの数だよ'],
        [N - n, 'それは、選ばれなかったものの数だよ'],
        [N + n, 'たす必要はないよ。標本の中に、いくつあるかな'],
      ]),
    });
    return b.done({ answer: `母集団は ${T.pop} $${N}$ ${u}、標本は ${T.smp} $${n}$ ${u}、標本の大きさは $${n}$`, check: `標本は、母集団の一部。$${n}$ は $${N}$ より小さいから、逆になっていない！`, doneGoal: '3つの言葉を、使い分けられた！' });
  },
};

/* ---- 標本の選び方 ---- */

interface Pk {
  t: string;
  /** 調べたいこと（母集団のようす） */
  aim: string;
  pop: string;
  how: string;
  ok: boolean;
  /** 目あての性質と、母集団での割合・標本での割合（例の数） */
  trait: string;
  f: number;
  g: number;
  why: string;
  shape: Shape;
  /** 選ばれない人・もの */
  out: string;
  fix: string;
}
const NAME = '全員に番号をつけて、乱数で選ぶ';
const PICKS = {
  lib: { t: '図書館にいる人に聞く', aim: '全校生徒の、1か月に読む本の数', pop: '全校生徒', how: '放課後に、学校の図書館にいた 40人に聞いた', ok: false, trait: '本をよく読む人', f: 0.3, g: 0.85, why: '図書館にいる人は、本をよく読む人が多いから', shape: 'man', out: '図書館に来ない人', fix: NAME },
  list: { t: '名簿と乱数さいで選ぶ', aim: '全校生徒の、1か月に読む本の数', pop: '全校生徒', how: '名簿の番号を、乱数さいを使って 40人分 選んで聞いた', ok: true, trait: '本をよく読む人', f: 0.3, g: 0.3, why: 'どの生徒も、同じように選ばれるから', shape: 'man', out: '', fix: '' },
  gate: { t: '早く登校した人に聞く', aim: '全校生徒の、起きる時刻', pop: '全校生徒', how: '朝、校門を通った順に、はじめの 50人に聞いた', ok: false, trait: '早く起きる人', f: 0.35, g: 0.9, why: '早く登校する人は、早く起きる人が多いから', shape: 'man', out: 'おそく登校する人', fix: NAME },
  club: { t: '運動部の部員に聞く', aim: '全校生徒の、1週間の運動時間', pop: '全校生徒', how: '運動部の部員から 60人を選んで聞いた', ok: false, trait: '運動時間が長い人', f: 0.4, g: 0.95, why: '運動部の人は、運動時間が長い人が多いから', shape: 'man', out: '運動部に入っていない人', fix: NAME },
  lot: { t: 'くじで選ぶ', aim: '全校生徒の、好きな給食', pop: '全校生徒', how: '全員の名前を書いたくじを箱に入れ、よくまぜて 50枚 引いた', ok: true, trait: 'カレーが好きな人', f: 0.4, g: 0.4, why: 'どの生徒も、同じように選ばれるから', shape: 'man', out: '', fix: '' },
  class1: { t: '1つの学校だけで調べる', aim: '市の中学生の、通学時間', pop: '市のすべての中学生', how: '市の中心にある1つの中学校から、100人を選んだ', ok: false, trait: '通学時間が短い人', f: 0.4, g: 0.8, why: '1つの学校だけだと、市のほかの学校のようすが入らないから', shape: 'man', out: 'ほかの中学校の人', fix: '市の中学生全員に番号をつけて、乱数で選ぶ' },
  web: { t: 'ネットで希望者に聞く', aim: '市民の、スポーツをする時間', pop: '市民全体', how: 'スポーツのサイトで、答えたい人だけに答えてもらった', ok: false, trait: 'スポーツをよくする人', f: 0.3, g: 0.9, why: 'スポーツのサイトを見て、答えたい人だけが集まるから', shape: 'man', out: 'そのサイトを見ない人・答えたくない人', fix: '市民の名簿から、乱数で選ぶ' },
  first: { t: '朝に作った製品だけ', aim: '1日に作った製品の、不良品の割合', pop: '1日に作ったすべての製品', how: '朝、はじめに作った 50個を調べた', ok: false, trait: '不良品', f: 0.15, g: 0.5, why: '機械のようすは、朝と昼で変わるかもしれないから', shape: 'box', out: '昼や夕方に作った製品', fix: '1日に作った製品に番号をつけて、乱数で選ぶ' },
  mixline: { t: '製品を乱数で選ぶ', aim: '1日に作った製品の、不良品の割合', pop: '1日に作ったすべての製品', how: '作った製品に番号をつけ、コンピュータの乱数で 50個を選んだ', ok: true, trait: '不良品', f: 0.15, g: 0.15, why: 'どの製品も、同じように選ばれるから', shape: 'box', out: '', fix: '' },
  top: { t: '袋の上だけを取る', aim: '袋の中の、赤玉の割合', pop: '袋の中のすべての玉', how: '白玉の上に赤玉を入れ、まぜないで、上から 20個を取り出した', ok: false, trait: '赤玉', f: 0.3, g: 1, why: '上のほうには、あとから入れた赤玉が多いから', shape: 'ball', out: '下のほうの玉', fix: 'よくかきまぜてから、取り出す' },
  stir: { t: '袋をよくまぜて取る', aim: '袋の中の、赤玉の割合', pop: '袋の中のすべての玉', how: 'よくかきまぜてから、中を見ないで 20個を取り出した', ok: true, trait: '赤玉', f: 0.3, g: 0.3, why: 'よくまぜて、見ないで取れば、どの玉も同じように選ばれるから', shape: 'ball', out: '', fix: '' },
  noon: { t: '平日の昼に電話する', aim: '市民の、テレビを見る時間', pop: '市民全体', how: '平日の昼間に、家の電話に出た 200人に聞いた', ok: false, trait: 'テレビをよく見る人', f: 0.35, g: 0.75, why: '平日の昼に家にいる人は、テレビを見る時間が長い人が多いから', shape: 'man', out: '仕事や学校で、家にいない人', fix: '市民の名簿から乱数で選び、いる時間に聞く' },
  calc: { t: '表計算の乱数で選ぶ', aim: '全校生徒の、睡眠時間', pop: '全校生徒', how: '表計算ソフトで乱数を出し、その番号の生徒 45人に聞いた', ok: true, trait: '7時間以上ねる人', f: 0.55, g: 0.55, why: '乱数で決めれば、どの生徒も同じように選ばれるから', shape: 'man', out: '', fix: '' },
} satisfies Record<string, Pk>;
type PK = keyof typeof PICKS;
const PKS = Object.keys(PICKS) as PK[];

function pickTop(P: Pk, st: { out: boolean; seen: boolean; right?: boolean; tray: string; bag: string }): El[] {
  const m = 12,
    g = st.right ? P.f : P.g;
  const inS = share(m, g),
    hit = Math.max(share(D, P.f), inS);
  const pen = (i: number): 'e' | null => (i < m ? (i < inS ? 'e' : null) : i - m < hit - inS ? 'e' : null);
  /* かたよった選び方では、選ばれる所に、目あてのものがかたまっている */
  let order = mixOrder(D, 'b');
  if (!P.ok && !st.right) {
    const ids = Array.from({ length: D }, (_, i) => i).sort((a, b) => (a < m ? 0 : 1) - (b < m ? 0 : 1) || a - b);
    order = [];
    ids.forEach((id, k) => (order[id] = k));
  }
  return pot({ shape: P.shape, D, m, bag: st.bag, tray: st.tray, out: st.out, order, pen: (i) => (st.seen ? pen(i) : null) });
}
export const pickW: Word<{ s: PK }> = {
  kind: {
    k: 'pick',
    name: '選び方のかたより',
    group: '調査の選び方',
    sub: 'その選び方で、よいかどうか',
    form: '標本を、\n{a}。\nこの選び方で、よい？',
    f: [],
    o: [{ name: '選び方', items: PKS.map((v) => ({ v, t: PICKS[v].t })) }],
    ex: [vals('pick', [], ['lib']), vals('pick', [], ['list']), vals('pick', [], ['top']), vals('pick', [], ['web'])],
  },
  make: (t) => vals('pick', [], [t.pick(PKS)]),
  read: (v) => ({ s: rOpt(v, 0, PKS) }),
  text: (p) => `標本の選び方：${PICKS[p.s].t}`,
  ask: ({ s }) => ({ text: `${PICKS[s].aim}を調べたい。そこで、${PICKS[s].how}。この選び方で、よいだろうか？ わけも答えよう。` }),
  start: () => '標本の選び方が、かたよっていないかを調べる',
  solve({ s }) {
    const P: Pk = PICKS[s],
      b = steps(),
      man = P.shape === 'man';
    const bag = `母集団：${P.pop.replace('すべての', '')}`;
    b.start([], { label: '図に整理する', desc: `知りたいのは、${P.aim}`, goal: '標本の選び方が、かたよっていないかを調べる', fig: sheet(pickTop(P, { out: false, seen: false, tray: '標本', bag: P.pop.replace('すべての', '') }), `${P.pop}の図`) });
    b.add(say(`母集団：**${P.pop}**`), {
      label: '母集団をたしかめる',
      goal: 'だれ（何）のようすを知りたいのかを、たしかめる',
      desc: `標本は、${P.pop}の小さな見本になっていてほしい`,
      fig: sheet(pickTop(P, { out: true, seen: false, tray: '標本', bag }), `${P.pop}から、標本が選ばれた図`),
      quiz: choose('この調査の母集団は？', P.pop, [
        [{ lib: '図書館にいた 40人', list: '選ばれた 40人', gate: 'はじめに通った 50人', club: '運動部の部員', lot: '引いたくじの 50人', class1: '調べた中学校の生徒', web: 'サイトで答えた人', first: '朝に作った 50個', mixline: '選んだ 50個', top: '上から取った 20個', stir: '取り出した 20個', noon: '電話に出た 200人', calc: '選ばれた 45人' }[s], 'それは、調べた人や物のほう。ようすを知りたいのは、どの全体？'],
        [man ? '日本に住む、すべての人' : '世の中にある、同じ種類のもの全部', '広げすぎかも。「〜を調べたい」の文を読みなおそう'],
      ]),
      why: whyRandom(P.shape, P.f, P.trait),
    });
    const ex = '（例の数）';
    b.add([], {
      label: '選ばれ方を考える',
      goal: 'どれも同じように選ばれるかを考える',
      desc: P.ok ? '特別な人や物だけでなく、どれも同じように選ばれる' : `「${P.out}」は、選ばれにくい。赤は「${P.trait}」`,
      fig: sheet([...pickTop(P, { out: true, seen: true, tray: '標本', bag }), ...strips(P.g, { l: wd(`標本：${P.trait}${ex}`) }, null)], `標本の中の「${P.trait}」を赤で表した図`),
      why: P.ok ? why('「無作為」って、どういうこと？', '母集団の**どれも、同じ確率で選ばれる**ようにすること。えらぶ人の好みや、都合を入れない。', [{ text: '乱数さい・乱数表・コンピュータの乱数・くじ引きなどを使う。' }, { text: '「てきとうに選ぶ」だと、つい、話しやすい人や、近くの物を選んでしまう。' }]) : why('かたよった標本だと、どうなるの？', '標本の割合が、**母集団の割合と大きくちがってしまう**。だから、全体を推定できない。', [{ fig: sheet(strips(P.g, { l: wd(`標本：${P.trait}`) }, { l: wd(`母集団：${P.trait}`) }, { y: 0, wf: P.f }), '標本の帯と母集団の帯。赤の割合がちがう', 98), note: '例の数でかいた帯。赤い部分の割合が、大きくちがう' }], '人数をふやしても、選び方がかたよっていれば、直らないよ。'),
      quiz: choose('この選び方だと、どうなりそう？', P.ok ? 'どれも、同じように選ばれる' : `「${P.out}」が、選ばれにくい`, [
        P.ok ? ['近くの人や物だけが、選ばれやすい', '番号・くじ・よくまぜることを使っているよ。選ばれやすさは、どうかな？'] : ['どれも、同じように選ばれる', `${P.why.replace(/から$/, '')}よ。${man ? 'みんなが' : 'どれも'}同じように選ばれるかな？`],
        P.ok ? [`「${P.trait}」だけが選ばれる`, '選ぶ前に、性質を見て決めているかな？'] : ['母集団の全部が、選ばれる', '選ばれるのは、一部だけだよ。それは、どんな人や物かな？'],
      ]),
    });
    b.add(say(P.ok ? '標本の割合は、母集団の割合とにている' : '標本の割合が、母集団の割合とずれる'), {
      label: '母集団とくらべる',
      goal: '標本が、母集団の小さな見本になっているかを見る',
      desc: P.ok ? `「${P.trait}」の割合が、標本と母集団で同じくらい` : `「${P.trait}」の割合が、標本のほうで大きすぎる`,
      fig: sheet([...pickTop(P, { out: true, seen: true, tray: '標本', bag }), ...strips(P.g, { l: wd(`標本：${P.trait}${ex}`) }, { l: wd(`母集団：${P.trait}${ex}`) }, P.ok ? {} : { wf: P.f })], `標本の帯と母集団の帯。${P.ok ? '割合がにている' : '割合がちがう'}`),
    });
    const ans = P.ok ? 'よい選び方' : 'よくない選び方';
    b.add([say(`**${ans}**といえる。`), say(`わけ：${P.why}。`)], {
      label: '判断して、わけを書く',
      goal: 'よいかどうかを、わけといっしょに答える',
      desc: P.ok ? '母集団から、無作為に選んでいる' : `標本が「${P.trait}」にかたよってしまう`,
      why: why('わけは、どう書けばいいの？', P.ok ? '「無作為だから」だけでなく、**なぜ無作為といえるのか**まで書く。' : '「かたよっているから」だけでなく、**だれが選ばれやすく、結果がどうなるか**まで書く。', [{ text: `○ ${P.why}` }, { text: P.ok ? '「どれも、同じように選ばれる」が、大切な言葉。' : `だから、「${P.trait}」の割合が、母集団より大きく出てしまう。` }]),
      quiz: choose('どう答えるのがよい？', `${ans}。${P.why}`, [
        P.ok ? ['よくない選び方。人数が少ないから', '全員でなくても、無作為に選べば、全体のようすが分かるよ'] : ['よい選び方。たくさんの人や物を調べたから', '数が多くても、選ばれ方がかたよっていると、どうなるかな？'],
        P.ok ? ['よくない選び方。偶然で決まるから', '偶然で決めるからこそ、えらぶ人の都合が入らないよ'] : ['よい選び方。調べやすいから', '調べやすさと、全体のようすが分かることは、別のことだよ'],
      ]),
    });
    if (!P.ok)
      b.add(say(`直し方：**${P.fix}**`), {
        label: '選び方を直す',
        goal: 'どれも同じように選ばれる方法を考える',
        desc: '無作為に選びなおすと、標本の割合が母集団とそろってくる',
        why: whyRatio(P.shape, P.f, P.trait),
        fig: sheet([...pickTop(P, { out: true, seen: true, right: true, tray: '無作為な標本', bag }), ...strips(P.f, { l: wd(`標本：${P.trait}${ex}`) }, { l: wd(`母集団：${P.trait}${ex}`) })], '無作為に選びなおして、標本と母集団の割合がそろった図'),
        quiz: choose('どう直せばよい？', P.fix, [
          ['同じ選び方で、数だけをふやす', '同じような人や物が、もっと集まるだけだよ'],
          ['話しやすい人や、取りやすい物を選ぶ', 'えらぶ人の都合が入ると、またかたよるよ'],
        ]),
      });
    return b.done({ answer: P.ok ? `**よい**。${P.why}` : `**よくない**。${P.why}`, check: P.ok ? 'もう一度選んでも、特別な人や物にかたよらない方法になっている！' : `「${P.out}」も、同じように選ばれる方法に直せば、母集団のようすが分かる！`, doneGoal: 'わけをつけて、判断できた！' });
  },
};

/* ---- 乱数で選ぶ ---- */

interface Rnd {
  N: number;
  n: number;
  cs: string[];
  /** 打ったときに、もう区切ってあったか */
  cut: boolean;
}
const stOf = (p: Rnd): { st: Chip['st'][]; got: number[] } => {
  const got: number[] = [],
    st: Chip['st'][] = [];
  for (const c of p.cs) {
    const v = Number(c);
    if (got.length >= p.n) st.push('rest');
    else if (v < 1 || v > p.N) st.push('big');
    else if (got.includes(v)) st.push('same');
    else {
      got.push(v);
      st.push('ok');
    }
  }
  return { st, got };
};
export const randW: Word<Rnd> = {
  kind: {
    k: 'rand',
    name: '乱数で選ぶ',
    group: '調査の選び方',
    sub: '乱数表・乱数さいの使い方',
    form: '名簿の番号は 1 から {0} まで。\n{1} 人を選ぶ。\n乱数のならび\n{2}\n選ばれるのは、何番？',
    f: [
      { name: '名簿の人数', ops: '', size: 's' },
      { name: '選ぶ人数', ops: '', size: 's' },
      { name: '乱数のならび', keys: [','], ops: '', size: 'full' },
    ],
    ex: [vals('rand', [40, 5, '173852039117264408']), vals('rand', [80, 6, '4793082615934771880662']), vals('rand', [350, 4, '208741063912350077'])],
    note: '乱数は、つづけて打つ（4けた以上）。はじめから分けた数を「,」でくぎってもよい',
  },
  make: (t) =>
    until(() => {
      const N = t.pick([30, 32, 35, 36, 40, 45, 50, 60, 72, 80, 90]),
        n = t.pick([4, 5, 6]);
      const cs = Array.from({ length: 10 }, () => String(t.ri(0, 99)).padStart(2, '0'));
      /* 「同じ番号がまた出た」も、ときどき入れる */
      if (t.chance(0.5)) cs[t.ri(3, 5)] = cs[t.ri(0, 2)];
      const { st, got } = stOf({ N, n, cs, cut: false });
      return got.length === n && st.includes('big') && st.filter((x) => x !== 'rest').length <= 10 ? vals('rand', [N, n, cs.join('')]) : null;
    }),
  read(v) {
    const N = rCount(v.f[0], '名簿の人数', 9999),
      n = rCount(v.f[1], '選ぶ人数', 20);
    checkPart(n, N, '名簿の人数', '選ぶ人数');
    const s = nodesStr(v.f[2]);
    if (!s) throw new UserError('乱数のならびを入れてください');
    if (!/^[0-9,]+$/.test(s)) throw new UserError('乱数のならびは、0〜9 の数字と「,」だけで入れてください');
    const w = String(N).length;
    let cs: string[];
    const cut = s.includes(',');
    if (cut) {
      cs = s.split(',').filter((c) => c);
      if (cs.some((c) => c.length > w)) throw new UserError(`名簿は ${N} 人なので、乱数は ${w} けたまでの数で区切ってください`);
      cs = cs.map((c) => c.padStart(w, '0'));
    } else cs = s.match(new RegExp(`\\d{${w}}`, 'g')) ?? [];
    if (cs.length > 24) throw new UserError('乱数のならびが長すぎます。24個分までにしてください');
    const p = { N, n, cs, cut };
    const { got } = stOf(p);
    if (got.length < n) throw new UserError(`使える番号が ${got.length} 個しかありません（1〜${N} で、ちがう番号）。乱数をふやすか、選ぶ人数をへらしてください`);
    return p;
  },
  text: (p) => `${p.N}人の名簿から、乱数で${p.n}人を選ぶ`,
  ask: (p) => ({ text: `$${p.N}$ 人の名簿に、1 から $${p.N}$ までの番号がついている。下の乱数のならびを、はじめから${p.cut ? '順に読んで' : '同じけた数ずつ区切って読み'}、$${p.n}$ 人を選ぶ。1 から $${p.N}$ までにない数と、同じ番号の2回目は とばす。選ばれるのは、何番だろう？`, lines: [say(p.cut ? p.cs.join('、') : p.cs.join(''))] }),
  start: (p) => `乱数を使って、${p.n}人を無作為に選ぶ`,
  solve(p) {
    const { N, n, cs } = p,
      w = String(N).length,
      b = steps();
    const { st, got } = stOf(p);
    const chips = (f: (s: Chip['st']) => Chip['st']): Chip[] => cs.map((t, i) => ({ t, st: f(st[i]) }));
    const over = cs.filter((_, i) => st[i] === 'big'),
      same = cs.filter((_, i) => st[i] === 'same');
    const nn = (c: string): string => String(Number(c));
    b.start([], { label: '乱数を見る', desc: '乱数は、0〜9 の数字が、同じ確率で、ばらばらに出てくるもの', goal: `乱数を使って、${n}人を無作為に選ぶ`, fig: chipFig(chips(() => 'new'), N, [], { split: p.cut, alt: `乱数のならび ${cs.join(p.cut ? '、' : '')}` }) });
    b.add(say(`$${w}$ けたずつに区切る`), {
      label: `${w} けたずつ区切る`,
      goal: '名簿の番号に合わせて、乱数を区切る',
      desc: `いちばん大きい番号の $${N}$ は $${w}$ けた。だから $${w}$ けたずつ読む${w > 1 ? `（$${'0'.repeat(w - 1)}7$ のような数は、7番）` : ''}`,
      why: why('なぜ、けた数をそろえるの？', `**どの番号も、同じように選ばれる**ようにするため。${w > 1 ? '1けたの番号も、頭に 0 をつけて同じけた数にする。' : ''}`, [{ text: `$${N}$ 人なら、いちばん大きい番号は $${w}$ けた。$${w}$ けたずつ読めば、1番から $${N}$ 番まで、どれも同じ出やすさになる。` }, { lines: ctr(cs.slice(0, 4).map((c) => `"${c}"`).join('" ｜ "')) }]),
      fig: chipFig(chips(() => 'new'), N, [], { split: true, alt: `${w} けたずつ区切った乱数 ${cs.join('、')}` }),
      quiz: askNum('乱数を、何けたずつ区切る？', w, 'けた', [
        [w + 1, `$${N}$ は、何けたの数かな`],
        [w - 1 || null, `それだと、$${N}$ 番まで選べないよ`],
      ]),
    });
    const o1 = over[0],
      s1 = same[0];
    if (over.length)
      b.add(say(`使わない数：${over.join('、')}`), {
        label: '名簿に無い番号をとばす',
        goal: `1 から ${N} までにない数を、のぞく`,
        desc: `$1$ から $${N}$ までの番号しか無い。それ以外の数は、とばす`,
        why: why('とばしても、いいの？', '名簿に無い番号には、だれもいない。とばしても、残った番号の**出やすさは、どれも同じまま**。', [{ text: `「$${N}$ をこえたら $${N}$ をひく」のようなやり方だと、2回選ばれるチャンスのある番号ができて、不公平になることがある。` }]),
        fig: chipFig(chips((x) => (x === 'big' ? 'big' : 'new')), N, [], { split: true, alt: `${over.join('、')} に、とばす印がついた図` }),
        quiz: choose(`「${o1}」は、どうする？`, 'とばして、次の数を読む', [
          [Number(o1) > N ? `${N} 番の人を選ぶ` : '1 番の人を選ぶ', `その番号だけが、選ばれやすくなってしまうよ`],
          ['好きな番号に、かえる', 'えらぶ人の都合が入ると、無作為ではなくなるよ'],
        ]),
      });
    if (same.length)
      b.add(say(`2回目：${same.join('、')}`), {
        label: '同じ番号はとばす',
        goal: '同じ人を、2回選ばないようにする',
        desc: `$${nn(s1)}$ 番は、もう選んだ。2回目は、とばす`,
        why: why('なぜ、同じ人を2回選ばないの？', '同じ人を2回調べても、分かることはふえない。**ちがう人を** 決めた数だけ選ぶ。', [{ text: `2回数えると、その人の結果が2人分の重さになってしまう。` }]),
        fig: chipFig(chips((x) => (x === 'big' || x === 'same' ? x : 'new')), N, [], { split: true, alt: `2回目の ${same.join('、')} に、とばす印がついた図` }),
        quiz: choose(`「${s1}」が、また出てきた。どうする？`, 'もう選んだので、とばす', [
          [`${nn(s1)} 番の人を、2回数える`, '同じ人を2回調べても、分かることはふえないよ'],
          ['はじめから、全部やりなおす', 'その数だけ、とばせばよいよ'],
        ]),
      });
    const wrong = cs.filter((c) => Number(c) >= 1).slice(0, n).map(nn);
    const ws = [...new Set(cs.filter((c) => Number(c) >= 1 && Number(c) <= N).map(nn))];
    const sorted = [...ws].sort((a, z) => Number(a) - Number(z)).slice(0, n);
    const g = got.join('、');
    b.add(say(`選んだ番号：**${g}**`), {
      label: `前から ${n} 人を決める`,
      goal: `残った数を、前から ${n} 個 読む`,
      desc: `はじめから順に、使える番号を $${n}$ 個 選ぶ`,
      why: whyRandom('man', 0.3, '目あての人'),
      fig: chipFig(cs.map((t, i) => ({ t, st: st[i] })), N, got, { split: true, alt: `選ばれた番号 ${g} に色がついた図` }),
      quiz: choose(`選ばれる ${n} 人は、何番？`, g, [
        wrong.join('、') !== g && [wrong.join('、'), 'とばすはずの数が、入っていないかな'],
        sorted.join('、') !== [...got].sort((a, z) => a - z).join('、') && [sorted.join('、'), '小さい順ではなく、出てきた順に、前から読むよ'],
        ws.length > n && [ws.slice(ws.length - n).join('、'), '後ろからではなく、はじめから順に読もう'],
        [[...got.slice(0, -1), got[got.length - 1] < N ? got[got.length - 1] + 1 : got[got.length - 1] - 1].join('、'), 'さいごの番号を、もう一度見なおそう'],
      ]),
    });
    return b.done({ answer: `${g} 番`, check: `どれも 1 から $${N}$ までの番号で、同じ番号は無い。人数も $${n}$ 人で合う！`, doneGoal: '無作為に選べた！' });
  },
};
