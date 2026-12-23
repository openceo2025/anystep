/* 図の中から、合同な三角形を見つける（レベル2）。
 *
 * 図と、図についている印は figs.ts のもの。「合同であること」を結論にして、src/kit/proof.ts に証明を見つけさせる。
 * 見た目は合同でも、言い切れない図もまぜてある（見た目だけで決めないため）。 */
import type { Scene } from '../../figure/scene.ts';
import { choose, steps } from '../../kit/build.ts';
import { left, say } from '../../kit/line.ts';
import { altOf, anglesOf, COND, congT, Dia, factKey, factMx, isCommon, ProofFig, ProofWriter, Prover, settle, shortReason, sidesOf, sway, tidy, whyShort, type Fact, type Given, type Look, type Mark, type Proof } from '../../kit/proof.ts';
import type { Kind } from '../../kit/theme.ts';
import { rOpt, vals, type Vals } from '../../kit/vals.ts';
import { G_COND } from './cond.ts';
import { figOf, type FigDef, type Goal } from './figs.ts';
import type { Job, Part } from './job.ts';
import { asGiven, plainText } from './pf.ts';

interface Item {
  v: string;
  /** 選択肢の文 */
  t: string;
  f: string;
  h: string[];
  /** 図の説明（figs.ts の説明だと、合同な三角形の名前が出てしまうとき） */
  intro?: string;
  /** 合同と言い切れない図のとき、仮定を守ったまま変えられるもの（figs.ts の結論の名前） */
  free?: string;
}
export const ITEMS: Item[] = [
  { v: 'c1', t: '交わる線分：AO＝BO、CO＝DO', f: 'cross', h: ['ao', 'co'] },
  { v: 'c2', t: '交わる線分：AO＝BO、∠A＝∠B', f: 'cross', h: ['ao', 'aa'] },
  { v: 'c3', t: '交わる線分：CO＝DO、AC // DB', f: 'cross', h: ['co', 'pr'] },
  { v: 'c4', t: '交わる線分：∠A＝∠B、∠C＝∠D', f: 'cross', h: ['aa', 'ac'], free: 'ao' },
  { v: 'c5', t: '交わる線分：AO＝BO、AC＝BD', f: 'cross', h: ['ao', 'sd'], free: 'co' },
  { v: 'k1', t: 'たこ形：AB＝AD、CB＝CD', f: 'kite', h: ['ab', 'cb'] },
  { v: 'k2', t: 'たこ形：CB＝CD、∠BCA＝∠DCA', f: 'kite', h: ['cb', 'ac'] },
  { v: 'k3', t: 'たこ形：対角線の両はしの角', f: 'kite', h: ['aa', 'ac'] },
  { v: 'k4', t: 'たこ形：AB＝AD、∠BCA＝∠DCA', f: 'kite', h: ['ab', 'ac'], free: 'cb' },
  { v: 's1', t: '共通の辺：AB＝DC、AC＝DB', f: 'share', h: ['ab', 'ac'], intro: '辺 $BC$ の同じ側に、点 $A$ と点 $D$ がある。図のように、線で結んだ。' },
  { v: 's2', t: '共通の辺：AB＝DC、∠ABC＝∠DCB', f: 'share', h: ['ab', 'bb'], intro: '辺 $BC$ の同じ側に、点 $A$ と点 $D$ がある。図のように、線で結んだ。' },
  { v: 's3', t: '共通の辺：BC の両はしの角', f: 'share', h: ['bb', 'cc'], intro: '辺 $BC$ の同じ側に、点 $A$ と点 $D$ がある。図のように、線で結んだ。' },
  { v: 'b1', t: '角の二等分線：OA＝OB', f: 'bis', h: ['bi', 'oa'] },
  { v: 'p1', t: '線分の中点から、垂直な線', f: 'perp', h: ['mi', 'pe'] },
  { v: 'p2', t: '線分の中点：PA＝PB', f: 'perp', h: ['mi', 'pa'] },
  { v: 'd1', t: '四角形：AB＝CD、BC＝DA', f: 'diag', h: ['ab', 'bc'] },
  { v: 'd2', t: '四角形：AB // DC、AD // BC', f: 'diag', h: ['pb', 'pc'] },
  { v: 'd3', t: '四角形：AB＝CD、AB // DC', f: 'diag', h: ['ab', 'pb'] },
  { v: 'd4', t: '四角形：AB＝CD、∠ACB＝∠CAD', f: 'diag', h: ['ab', 'cc'], free: 'bc' },
  { v: 'w1', t: '重なる三角形：AB＝AC、AE＝AD', f: 'wing', h: ['ab', 'ad'] },
  { v: 'w2', t: '重なる三角形：AB＝AC と、角', f: 'wing', h: ['ab', 'bb'] },
  { v: 't1', t: '平行線と、CD の中点', f: 'trap', h: ['mi'] },
  { v: 'o1', t: '円の半径と、中心の角', f: 'circ', h: ['oo'] },
  { v: 'e1', t: '正三角形の中：BD＝CE', f: 'eqin', h: ['bd'] },
  { v: 'q1', t: '正方形の中：BE＝CF', f: 'sqin', h: ['be'] },
];

interface FindSetup {
  it: Item;
  f: FigDef;
  givens: Given[];
  d: Dia;
  /** 見くらべる2つの三角形（対応する順） */
  pr: [string, string];
  proof: Proof | null;
  free?: Goal;
}
function findOf(v: Vals): FindSetup {
  const it = ITEMS.find((x) => x.v === rOpt(v, 0, ITEMS.map((i) => i.v)))!;
  const f = figOf(it.f);
  const d0 = new Dia(f.shapes[0].src);
  const givens = [...(f.base?.(d0) ?? []), ...it.h.map((h) => asGiven(f.hyps.find((x) => x.v === h)!))];
  const facts = givens.flatMap((g) => g.f);
  const pr: [string, string] = [f.shapes[0].src.tris![0], f.shapes[0].src.tris![1]];
  const d1 = settle(d0, facts)!;
  const proof = new Prover(d1, givens).prove(congT(pr[0], pr[1]));
  /* 言い切れないときも、はじめの図は、ぴったり合同に見える形にしておく */
  const d = proof ? d1 : (settle(d1, [...facts, congT(pr[0], pr[1])]) ?? d1);
  return { it, f, givens, d, pr, proof, ...(it.free ? { free: f.goals.find((g) => g.v === it.free)! } : {}) };
}
const marksAll = (s: FindSetup): Mark[] => s.givens.flatMap((g) => (g.show ?? g.f).map((x): Mark => ({ f: x, role: 'given' })));
const introOf = (s: FindSetup): string => s.it.intro ?? s.f.shapes[0].intro;
const nm = (a: string, b: string): string => `$△${a}$ と $△${b}$`;

const kind: Kind = {
  k: 'find',
  name: '合同な三角形さがし',
  group: G_COND,
  sub: '図の中から見つける',
  form: '図：{a}\n合同といえる三角形があれば、\n≡ で表そう。',
  f: [],
  o: [{ name: '図と、分かっていること', items: ITEMS.map(({ v, t }) => ({ v, t })) }],
  ex: [vals('find', [], ['c1']), vals('find', [], ['s1']), vals('find', [], ['d2']), vals('find', [], ['w1']), vals('find', [], ['c5'])],
  note: '緑の印が、等しいと分かっている所',
  preview: (v) => {
    const s = findOf(v);
    return new ProofFig(s.d, { extra: s.f.extra?.(s.d) }).scene({ alt: altOf(s.d, plainText(introOf(s)), marksAll(s)), marks: marksAll(s) });
  },
};

export const FIND: Part = {
  kind,
  read(v) {
    v.f = [];
    return findJob(findOf(v));
  },
};

function findJob(s: FindSetup): Job {
  const { it, f, givens, pr } = s;
  const cond = givens.map((g) => g.t).join('、');
  return {
    text: it.t,
    ask: { text: `${introOf(s)}\n図で、${cond}。\nこれだけで、合同といえる三角形はあるかな？ あれば、≡ で表そう。使った合同条件も答えよう。` },
    start: '合同といえる三角形を、図の中からさがす',
    solve() {
      const b = steps();
      const F0 = s.proof || !s.free ? null : sway(s.d, givens.flatMap((g) => g.f), s.free.f);
      const F = new ProofFig(s.d, { extra: f.extra?.(s.d), ...(F0 ? { also: [F0[F0.length - 1], F0[Math.floor(F0.length / 2)]] } : {}) });
      const alt = plainText(introOf(s));
      const M = marksAll(s);
      const look = (marks: readonly Mark[], tri?: readonly [string, string], tail?: string): Look => ({ alt: altOf(s.d, alt, marks, tail), marks, ...(tri ? { tri } : {}) });
      b.start(
        givens.map((g) => say(g.t.replace(/\$([^$]*)\$/g, '$#c{$1}$'))),
        {
          label: '印を読む',
          goal: '図の印から、等しい所を読みとる',
          desc: '図の **緑の印** が、等しい（平行・垂直）と分かっている所。同じ印どうしが組になる',
          fig: F.scene(look(M)),
          why: {
            title: '印は、どう読めばいいの？',
            rule: '同じ数の「｜」がついた辺どうし、同じ数の弧がついた角どうしが等しい。「＞」の印は平行、小さい四角は直角。',
            blocks: [{ fig: F.scene(look(M.map((m) => ({ ...m, hot: true })))), note: '光っている所が、分かっていること' }],
            warn: '印のついていない所は、同じに見えても、まだ「等しい」と言えない。',
          },
        },
      );
      const W = s.proof ? new ProofWriter(b, s.proof, F, { alt, other: f.other, skipOpen: true, skipWhole: true }) : null;
      b.group({
        label: '三角形の組をさがす',
        goal: '合同になりそうな、2つの三角形をえらぶ',
        desc: `同じ印が1つずつ入っている、${nm(pr[0], pr[1])} に目をつける`,
        quiz: choose(
          '合同になりそうな三角形の組は、どれ？',
          nm(pr[0], pr[1]),
          f.other.map(([x, y]): [string, string] => [nm(x, y), notPair(s.d, x, y)]),
        ),
      });
      b.step([left(`#a{△${pr[0]}}と#b{△${pr[1]}}`), say('が、合同になりそう')], {
        label: '三角形に色をつける',
        desc: 'まだ「合同になりそう」と思っただけ。ここから、理由を3つ集める',
        fig: F.scene(look(M, pr)),
        why: {
          title: '見た目で「合同」と決めていいの？',
          rule: '**見当をつける** のは、見た目でよい。でも、言い切るには、等しいものを3つそろえて、合同条件に当てはめる。',
          blocks: [{ play: [F.scene(look(M)), F.scene(look(M, pr)), F.apart(pr[0], pr[1], look(M, pr))], note: '取り出して、向きをそろえてならべると、見くらべやすい' }],
          warn: '図は、正確とはかぎらない。合同に見えても、合同でないことがある。',
        },
      });
      if (f.overlap && W) W.take(pr, M);
      if (W) {
        W.body();
        const c = s.proof!.moves[s.proof!.moves.length - 1];
        const hid = s.proof!.moves.filter((m) => m.k === 'fact' && m.g < 0).map((m) => `$${factMx(s.d, m.f)}$（${HOW[m.r] ?? '計算して分かる'}）`);
        return b.done({
          answer: `$${factMx(s.d, c.f)}$（${COND[c.cond!]}）`,
          check: hid.length ? `印のほかに使ったのは、${hid.join('、')}。仮定に書いてなくても、図から理由を言える。` : '使った3つは、どれも図の印から分かる。見た目は使っていない。',
          doneGoal: '合同な三角形を、理由つきで見つけた！',
        });
      }
      return cannot(b, s, F, F0, look, M);
    },
  };
}
/** まちがえてえらんだ組への一言。線がひかれていない三角形は、そのことを言う */
function notPair(d: Dia, x: string, y: string): string {
  for (const t of [x, y])
    for (const i of [0, 1, 2]) {
      const [a, b] = [t[i], t[(i + 1) % 3]].sort();
      if (!d.drawn(a, b)) return `図には、$${a}$ と $${b}$ を結ぶ線がないよ。線でできている三角形を2つさがそう`;
    }
  return 'その2つは、大きさか形がちがうよ。同じ印が、1つずつ入っている三角形をさがそう';
}
const HOW: Record<string, string> = { comS: '共通な辺', comA: '共通な角', vert: '対頂角', alt: '平行線の錯角', cor: '平行線の同位角', perp: 'どちらも 90°', deg: 'どちらも同じ大きさ', rest: '残りの角', add: '同じものをたした', subtract: '同じものをひいた', given: '仮定' };

/** 合同と言い切れない図 */
function cannot(b: ReturnType<typeof steps>, s: FindSetup, F: ProofFig, D: Dia[] | null, look: (m: readonly Mark[], t?: readonly [string, string], tail?: string) => Look, M: Mark[]): ReturnType<Job['solve']> {
  const { d, pr, givens } = s;
  const P = new Prover(d, givens);
  const known = [...sidesOf(pr[0], pr[1]), ...anglesOf(pr[0], pr[1])].filter((f) => P.can(f)).map((f) => tidy(d, f));
  const isGiven = (f: Fact): boolean => M.some((m) => factKey(d, m.f) === factKey(d, f));
  const kn = known.map((f): Mark => ({ f, role: isGiven(f) ? 'given' : 'found' }));
  const nS = known.filter((f) => f.k === 'seg').length,
    nA = known.length - nS;
  const hid = known.filter((f) => !isGiven(f));
  b.add([left(`等しいと言えるのは`), ...known.map((f) => left(`#${isGiven(f) ? 'c' : 'd'}{${factMx(d, f)}}${isCommon(d, f) ? '　"（共通）"' : !isGiven(f) && f.k === 'ang' ? '　"（図から分かる）"' : ''}`))], {
    label: '等しいものを集める',
    goal: '理由を言えるものを、ぜんぶ集める',
    desc: `理由を言えるのは **${known.length}つ**（辺 ${nS}、角 ${nA}）。${hid.length ? 'かくれた材料（紫）も、わすれない' : ''}`,
    fig: F.scene(look(kn.map((m) => ({ ...m, hot: true })), pr)),
    quiz: choose(`辺や角で、等しいと言えるのは、いくつ？`, `$${known.length}$つ`, [
      [`$${known.length - 1}$つ`, '対頂角・共通な辺を、見落としていないかな？ 印がなくても、理由を言えるものがあるよ'],
      [`$${known.length + 1}$つ`, '見た目で等しそうなものを、数えていないかな？'],
      ['$6$つ', '6つとも等しいと言えるのは、合同だと分かったあとだよ'],
    ]),
    why: {
      title: 'かくれた材料って、何？',
      rule: '印がなくても、いつも等しいと言えるものがある。**対頂角・共通な辺・共通な角** の3つ。平行線があれば、錯角と同位角も。',
      blocks: [{ fig: F.scene(look(hid.map((f): Mark => ({ f, role: 'found', hot: true })), pr)), note: '紫が、この図のかくれた材料' }],
      warn: '「見た目が同じ」は、かくれた材料ではない。理由を言葉で言えるかどうかで見分ける。',
    },
  });
  b.add([say(shortReason(nS, known.length))], {
    label: '合同条件に当てはめる',
    goal: '使える合同条件があるか見る',
    desc: '3つの合同条件の、どれとも合わない',
    fig: F.apart(pr[0], pr[1], look(kn, pr)),
    tween: F.pull(pr[0], pr[1], look(kn, pr)),
    ms: 2000,
    quiz: choose('この3つで、合同と言える？', '言い切れない', [
      [`${COND.sas}から、言える`, '角の場所を見よう。2つの辺に、はさまれているかな？'],
      [`${COND.asa}から、言える`, '辺と角の数と、場所を見よう。角は、その辺の両はしにあるかな？'],
      ['見た目が同じだから、言える', '図は、1つの例をかいただけ。見た目は、理由にならないよ'],
    ]),
    why: whyShort(nS, nA),
  });
  const g = s.free!.f;
  if (D) {
    const last = D[D.length - 1];
    const mv = F.morph(D, () => look([...kn, { f: g, role: 'goal' }], pr, '印を守ったまま、形を変えたところ'));
    b.add([say('印を守ったまま、図を動かすと…'), left(`#e{${factMx(d, g).replace('=', '≠')}}`)], {
      label: '図を動かしてみる',
      goal: '印はそのままで、形を変えられるか見る',
      desc: `緑と紫の印は同じなのに、2つの三角形は、合同でなくなった`,
      fig: F.scene({ ...look([...kn, { f: g, role: 'goal', hot: true }], pr, '印を守ったまま、形を変えたところ'), d: last }),
      tween: mv,
      ms: 2600,
      why: {
        title: '合同に見えた図は、何だったの？',
        rule: 'たまたま、合同な形にかいてあっただけ。**同じ印のままで、ちがう形にできる** なら、合同とは言い切れない。',
        blocks: [{ play: [0, 0.5, 1].map((t): Scene => mv(t)), note: '印は、3枚とも同じ' }],
        warn: '「合同ではない」と言い切るのも、まちがい。合同なときも、そうでないときもある。',
      },
    });
  }
  return b.done({
    answer: '合同とは言い切れない',
    check: `言えるのは ${known.map((f) => `$${factMx(d, f)}$`).join('、')} の${known.length}つ。どの合同条件にも、当てはまらない。`,
    doneGoal: '見た目に、だまされなかった！',
  });
}
