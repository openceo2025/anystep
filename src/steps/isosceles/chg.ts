/* 条件を変えた証明：点を延長の上へ動かしたり、三角形を回したりしたとき、前の証明の、どこを書き直せばよいか。
 * はじめの証明も、変えたあとの証明も、pf.ts と同じ道具でその場で作る。ここに書くのは「何が変わって、何が変わらないか」だけ。 */
import { choose, steps, why } from '../../kit/build.ts';
import { eq, say, type Line } from '../../kit/line.ts';
import { ProofFig, altOf, answerOf, eqA, eqS, marksOf, type Fact, type Mark, type Proof } from '../../kit/proof.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { G_PF, type Sub } from './base.ts';
import { FIGS } from './figs.ts';
import { plainText, setup, type Setup } from './pf.ts';

interface Chg {
  v: string;
  t: string;
  fig: string;
  from: string;
  to: string;
  /** 結論（記法） */
  goal: string;
  /** 図の動かし方（rich） */
  move: string;
  /** そのまま使える材料（記法）と、図の印 */
  keep: [string, string][];
  /** 図につける印 */
  mark: Fact[];
  /** 書き直す所：前の行 → 新しい行。無ければ、書き直さなくてよい */
  redo?: { a: string; old: [string, string]; neu: [string, string][]; q: string; ok: string; ng: [string, string][]; why: string };
  /** 書き直さなくてよいわけ */
  same?: string;
}
const CH: Chg[] = [
  {
    v: 'side',
    t: '底辺の上の D、E を、延長の上へ',
    fig: 'pside',
    from: 'in:bd>ad',
    to: 'out:bd>ad',
    goal: 'AD=AE',
    move: '点 $D$、$E$ を、底辺 $BC$ の **延長の上** に動かす（$BD=CE$ のまま）',
    keep: [['AB', 'AC'], ['BD', 'CE']],
    mark: [eqS('AB', 'AC'), eqS('BD', 'CE'), eqA('ABD', 'ACE')],
    redo: {
      a: '∠ABD=∠ACE',
      old: ['∠ABD', '"底角"'],
      neu: [['∠ABD', '180°-"底角"'], ['∠ACE', '180°-"底角"']],
      q: '$∠ABD$ は、いま、どんな角になった？',
      ok: '底角の、となりの角（$180°-$底角）',
      ng: [['底角のまま', '$D$ が $B$ の反対がわに出たね。$∠ABD$ は、三角形 $ABC$ の中にあるかな？'], ['底角の2倍', '一直線の角 $180°$ を考えよう。$D$、$B$、$C$ は一直線にならんでいるよ']],
      why: '等しい2つの底角を、同じ $180°$ からひくから、残りも等しい。',
    },
  },
  {
    v: 'rot',
    t: '一直線の2つの正三角形を、回す',
    fig: 'peq',
    from: 'l:>ae',
    to: 'r:>ae',
    goal: 'AE=BD',
    move: '$△DCE$ を、点 $C$ を中心に **少し回す**',
    keep: [['AC', 'BC'], ['CE', 'CD'], ['∠ACE', '60°+∠ACD'], ['∠BCD', '60°+∠ACD']],
    mark: [eqS('AC', 'BC'), eqS('CE', 'CD'), eqA('ACE', 'BCD')],
    same: '$B$、$C$、$E$ が一直線であることは、証明の中で **使っていなかった**。使ったのは、2つの正三角形の辺と $60°$ だけ。',
  },
  {
    v: 'ovl',
    t: '2つの正三角形を、もっと回して重ねる',
    fig: 'peq',
    from: 'r:>ae',
    to: 's:>ae',
    goal: 'AE=BD',
    move: '$△DCE$ をもっと回して、点 $D$ を $△ABC$ の **中** に入れる',
    keep: [['AC', 'BC'], ['CE', 'CD']],
    mark: [eqS('AC', 'BC'), eqS('CE', 'CD'), eqA('ACE', 'BCD')],
    redo: {
      a: '∠ACE=∠BCD',
      old: ['∠ACE', '60°+∠ACD'],
      neu: [['∠ACE', '60°-∠ACD'], ['∠BCD', '60°-∠ACD']],
      q: '$∠ACE$ は、$60°$ と $∠ACD$ を使って、どう書ける？',
      ok: '$60°-∠ACD$',
      ng: [['$60°+∠ACD$', '図をよく見よう。$∠ACD$ は、$∠DCE$（$60°$）の **中** に入っているよ'], ['$60°$ のまま', '$60°$ なのは $∠DCE$ のほう。$∠ACE$ は、その一部だよ']],
      why: 'どちらの $60°$ からも、同じ $∠ACD$ をひくから、残りは等しい。重なり方が変わると、**たし算がひき算** になる。',
    },
  },
  {
    v: 'leg',
    t: '2辺の上の D、E を、延長の上へ',
    fig: 'pmid',
    from: 'in:bd>be',
    to: 'out:bd>be',
    goal: 'BE=CD',
    move: '点 $D$、$E$ を、辺 $AB$、$AC$ の **延長の上** に動かす（$BD=CE$ のまま）',
    keep: [['BD', 'CE'], ['BC', 'CB'], ['AB', 'AC']],
    mark: [eqS('BD', 'CE'), eqS('AB', 'AC'), eqA('CBD', 'BCE')],
    redo: {
      a: '∠CBD=∠BCE',
      old: ['∠CBD', '"底角"'],
      neu: [['∠CBD', '180°-"底角"'], ['∠BCE', '180°-"底角"']],
      q: '$∠CBD$ は、いま、どんな角になった？',
      ok: '底角の、となりの角（$180°-$底角）',
      ng: [['底角のまま', '$D$ は、$B$ より下に来たね。$∠CBD$ は、三角形 $ABC$ の中にあるかな？'], ['頂角と同じ', '頂角は $∠A$。$B$ のまわりの角を見よう']],
      why: '$A$、$B$、$D$ は一直線。等しい底角を、同じ $180°$ からひくから、残りも等しい。',
    },
  },
  {
    v: 'leg2',
    t: 'D、E を延長へ（AD＝AE の図）',
    fig: 'pmid',
    from: 'in:ad>be',
    to: 'out:ad>be',
    goal: 'BE=CD',
    move: '点 $D$、$E$ を、辺 $AB$、$AC$ の **延長の上** に動かす（$AD=AE$ のまま）',
    keep: [['AB', 'AC'], ['AE', 'AD'], ['∠BAE', '∠CAD']],
    mark: [eqS('AB', 'AC'), eqS('AD', 'AE'), eqA('BAE', 'CAD')],
    same: '使った角は、2つの三角形に **共通** な $∠A$。$D$、$E$ が辺の上でも、延長の上でも、$∠A$ は変わらない。',
  },
  {
    v: 'ein',
    t: '正三角形の辺の D、E を、延長の上へ',
    fig: 'pein',
    from: 'in:bd>ad',
    to: 'out:bd>ad',
    goal: 'AD=BE',
    move: '点 $D$、$E$ を、辺 $BC$、$CA$ の **延長の上** に動かす（$BD=CE$ のまま）',
    keep: [['AB', 'BC'], ['BD', 'CE'], ['∠ABD', '∠BCE=60°']],
    mark: [eqS('AB', 'BC'), eqS('BD', 'CE'), eqA('ABD', 'BCE')],
    same: '$∠ABD$ も $∠BCE$ も、正三角形の角のまま（$60°$）。$D$ や $E$ が遠くへ行っても、角の大きさは変わらない。',
  },
];
export const CHGS = CH;
export const setupOf = (fig: string, code: string): Setup => {
  const m = /^(\w+):([\w.]*)>(\w+)$/.exec(code)!;
  return setup(FIGS.find((f) => f.k === fig)!, m[1], m[2] ? m[2].split('.') : [], m[3]);
};
/** 行をくらべるときは、番号（①など）のちがいを見ない */
const bare = (t: string): string => t.replace(/[①-⑨…、\s]/g, '');
/** 新しい証明のうち、前の証明に無かった行の番号 */
export function changed(a: Proof, b: Proof): number[] {
  const old = new Set(answerOf(a).map(bare));
  return answerOf(b).flatMap((l, i) => (old.has(bare(l)) ? [] : [i]));
}

export const chg: Sub<Chg> = {
  kind: {
    k: 'chg',
    name: '条件を変えた証明',
    group: G_PF,
    sub: '前の証明のどこを書き直す？',
    form: '証明した図の条件を変える：\n{a}\n証明の、どこを書き直せばよい？',
    f: [],
    o: [{ name: '変え方', items: CH.map(({ v, t }) => ({ v, t })) }],
    ex: ['side', 'rot', 'ovl', 'ein'].map((v) => vals('chg', [], [v])),
  },
  read: (v) => {
    const k = rOpt(v, 0, CH.map((c) => c.v));
    return CH.find((c) => c.v === k)!;
  },
  fig: (c) => {
    const s = setupOf(c.fig, c.from);
    return new ProofFig(s.d).scene({ alt: plainText(s.shape.intro), marks: marksOf(s.proof!) });
  },
  text: (c) => `条件を変える：${c.t}`,
  ask: (c) => {
    const s = setupOf(c.fig, c.from);
    return { text: `${s.shape.intro}${s.hyps.length ? `${s.hyps.map((h) => h.g).join('、')} のとき、` : ''}$${c.goal}$ であることは、証明できている。\n${c.move}と、証明の **どこを書き直せばよい** だろうか。` };
  },
  start: () => '前の証明の、どこを書き直すか考える',
  solve(c) {
    const b = steps(),
      s0 = setupOf(c.fig, c.from),
      s1 = setupOf(c.fig, c.to),
      F0 = new ProofFig(s0.d),
      F1 = new ProofFig(s1.d);
    const [p0, p1] = [s0.proof!, s1.proof!];
    const cg = p0.moves.find((m) => m.k === 'cong')!.f as { a: string; b: string };
    const pair = [cg.a, cg.b] as const;
    const look = (d: Setup, marks: Mark[]): Parameters<ProofFig['scene']>[0] => ({ alt: altOf(d.d, plainText(d.shape.intro), marks), marks, tri: pair });
    const m0: Mark[] = c.mark.map((f) => ({ f, role: 'found' })),
      goalF = s0.goal.f;
    const ang = c.mark[c.mark.length - 1],
      sides = c.mark.slice(0, -1);
    b.start(say(`はじめの図で、$${c.goal}$ は **証明できている**`), { label: 'はじめの図を見る', goal: '前の証明の、どこを書き直すか考える', desc: `使った三角形は、$△${pair[0]}$ と $△${pair[1]}$`, fig: F0.scene(look(s0, [])) });
    b.add(answerOf(p0).map((l) => say(l)), {
      label: '前の証明をふり返る',
      goal: '何を材料に使ったのかを、たしかめる',
      desc: '等しいことを3つ集めて、合同を言い、結論につなげている',
      fig: F0.scene(look(s0, [...m0, { f: goalF, role: 'goal' }])),
      why: why('なぜ、前の証明を見なおすの？', '条件を変えても、**同じ考え方** が使えることが多いから。はじめから考え直さなくてよい。', [{ text: '1行ずつ「この行は、新しい図でも言えるかな？」と、たしかめていく。' }]),
    });
    b.add(say(c.move), {
      label: '図の条件を変える',
      goal: '図が、どう変わったかを見る',
      desc: `三角形の名前は、そのまま。注目するのも、同じ $△${pair[0]}$ と $△${pair[1]}$`,
      fig: F1.scene(look(s1, [])),
      ms: 2200,
    });
    const kl: Line[] = c.keep.map(([l, r]) => eq(l, r));
    b.add(kl, {
      label: '変わらない所をさがす',
      goal: 'そのまま使える行を、見つける',
      desc: '仮定や、同じ三角形の辺・角は、図が変わっても **そのまま言える**',
      fig: F1.scene(look(s1, (c.redo ? sides : c.mark).map((f) => ({ f, role: 'given', hot: true })))),
      quiz: choose('新しい図でも、そのまま使えるのは？', `$${c.keep[0].join('=')}$`, [
        [`$${c.goal}$`, 'それは結論。新しい図では、まだ証明していないよ'],
        ['もう何も使えない', '動かしたのは、一部の点だけ。動いていない所や、変わらない条件をさがそう'],
      ]),
      why: why('なぜ、そのまま使えるの？', '動かしても、**条件が同じ** だから。問題文に「〜のまま」と書いてあることや、もとの三角形の性質は、変わらない。', [{ play: [F0.scene(look(s0, sides.map((f) => ({ f, role: 'given' })))), F1.scene(look(s1, sides.map((f) => ({ f, role: 'given' }))))], ms: 1500, note: '図は動いても、同じ印の辺は等しいまま' }]),
    });
    if (c.redo) {
      const r = c.redo;
      b.group({ label: '書き直す所を見つける', goal: '図が変わって、言えなくなった行を直す', desc: '角の **求め方** が変わる。等しいことは、同じように言える', quiz: choose(r.q, r.ok, r.ng) });
      b.step([say('前の証明では'), eq(...r.old)], { label: '前の行を見る', desc: `前の図では、この形で角をくらべていた。新しい図では、角の場所が変わっている`, fig: F1.scene(look(s1, [{ f: ang, role: 'goal', ask: true, hot: true }])) });
      b.step([say('新しい図では'), ...r.neu.map(([l, q]) => eq(l, q))], {
        label: '新しい式に直す',
        desc: `だから、やっぱり $${r.a}$`,
        fig: F1.scene(look(s1, [...sides.map((f): Mark => ({ f, role: 'given' })), { f: ang, role: 'found', hot: true }])),
        why: why('なぜ、まだ等しいと言えるの？', r.why, [{ play: [F0.scene(look(s0, [{ f: ang, role: 'found' }])), F1.scene(look(s1, [{ f: ang, role: 'found' }]))], ms: 1600, note: `動いても、$${r.a}$ は変わらない` }], '図が変わったのに、前の式をそのまま写さない。**たし算かひき算か** を、図で見なおそう。'),
      });
    } else
      b.add(say('書き直す所は、**無い**'), {
        label: '書き直す所をさがす',
        goal: '言えなくなった行が、あるか調べる',
        desc: c.same!,
        fig: F1.scene(look(s1, [...sides.map((f): Mark => ({ f, role: 'given' })), { f: ang, role: 'found', hot: true }])),
        quiz: choose('前の証明で、書き直す行はある？', '1行も無い', [
          ['角のところを書き直す', `角の式を、新しい図でもう一度たしかめよう。前と同じ形で書けないかな？`],
          ['ぜんぶ書き直す', '1行ずつ見てみよう。言えなくなった行は、あるかな？'],
        ]),
        why: why('なぜ、図がちがうのに同じ証明でよいの？', c.same!, [{ play: [F0.scene(look(s0, m0)), F1.scene(look(s1, m0))], ms: 1700, note: '3つの材料が、どちらの図でもそろっている' }], '図が変わったからといって、いつも書き直すわけではない。まず、使えない行をさがそう。'),
      });
    const nw = answerOf(p1),
      ch = new Set(changed(p0, p1));
    b.add(nw.map((l) => say(l)), {
      label: '新しい証明を書く',
      goal: '直した所を入れて、清書する',
      desc: c.redo ? `前とちがうのは、角の所の ${ch.size}行だけ。あとは、前の証明と同じ` : '前の証明と、1行も変わらない',
      fig: F1.scene(look(s1, [...m0, { f: goalF, role: 'goal' }])),
    });
    return b.done({
      answer: c.redo ? `$${c.redo.a}$ を言う所だけを書き直す（$${c.redo.neu[0][0]}=${c.redo.neu[0][1]}$ を使う）` : '書き直す所は無い。同じ証明が使える',
      check: `$△${pair[0]}≡△${pair[1]}$ という合同も、使う合同条件も、前と同じ。だから、結論の $${c.goal}$ も言える`,
      doneGoal: c.redo ? '書き直す所が見つかった' : '同じ証明が使えると分かった',
    });
  },
  make: (t) => vals('chg', [], [t.pick(CH).v]),
};
