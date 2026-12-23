/* 証明を読んで、ほかに分かることを見つける（レベル3）。
 *
 * 合同が言えると、辺3組・角3組の、6つがぜんぶ等しいと分かる。証明に使ったのは、そのうち3つだけ。
 * 残りの3つが「新しく分かること」。そこから、平行や垂直まで進めるものもある（EXTS の more）。 */
import type { Scene } from '../../figure/scene.ts';
import { choose, steps } from '../../kit/build.ts';
import { left, say } from '../../kit/line.ts';
import { ProofFig, anglesOf, answerOf, factKey, factMx, isCommon, marksOf, names, sidesOf, tidy, type Fact, type Look, type Mark, type Proof } from '../../kit/proof.ts';
import { congT, parL, perpL, Prover } from '../../kit/proof.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { plain } from '../../math/m.ts';
import { figOf } from './figs.ts';
import { G_LOGIC } from './hyp.ts';
import type { Job, Part } from './job.ts';
import { plainText, setup, type Setup } from './pf.ts';

interface Ext {
  v: string;
  t: string;
  f: string;
  h: string[];
  /** もう1歩進めて言えること。why は、その理由（rich）、ng はまちがいの候補 */
  more?: { f: Fact; why: string; from: string; ng: [string, string][]; /** おなじように言える、ほかのこと（rich） */ also?: string };
}
const EXTS: Ext[] = [
  { v: 'c1', t: '交わる線分：AO＝BO、CO＝DO', f: 'cross', h: ['ao', 'co'], more: { f: parL('AC', 'DB'), from: '$∠A=∠B$', why: '$∠A$ と $∠B$ は、直線 $AC$ と $DB$ に、直線 $AB$ が交わってできた **錯角**。錯角が等しいから、平行', ng: [['$AC⊥DB$', '垂直を言うには、$90°$ が要るね。$∠A$ と $∠B$ は、どんな位置の角かな？'], ['$AO=CO$', '$AO$ と $CO$ は、対応する辺ではないよ'], ['$AB//CD$', '$AB$ と $CD$ は、点 $O$ で交わっているよ']] } },
  { v: 'c2', t: '交わる線分：AO＝BO、∠A＝∠B', f: 'cross', h: ['ao', 'aa'] },
  { v: 'k1', t: 'たこ形：AB＝AD、CB＝CD', f: 'kite', h: ['ab', 'cb'] },
  { v: 'k2', t: 'たこ形：AB＝AD、∠BAC＝∠DAC', f: 'kite', h: ['ab', 'aa'] },
  { v: 's1', t: '共通の辺：AB＝DC、AC＝DB', f: 'share', h: ['ab', 'ac'] },
  { v: 'b1', t: '角の二等分線：OA＝OB', f: 'bis', h: ['bi', 'oa'] },
  { v: 'p1', t: '線分の中点：PA＝PB', f: 'perp', h: ['mi', 'pa'], more: { f: perpL('PM', 'AB'), from: '$∠AMP=∠BMP$', why: 'この2つの角は、たすと一直線の $180°$。等しいのだから、1つは $180°÷2=90°$', ng: [['$PM//AB$', '$PM$ と $AB$ は、点 $M$ で交わっているよ'], ['$PM=AB$', 'その2つの長さは、くらべていないよ'], ['$PA=AB$', '$PA$ と $AB$ は、対応する辺ではないよ']] } },
  { v: 'p2', t: '線分の中点から、垂直な線', f: 'perp', h: ['mi', 'pe'] },
  { v: 'd1', t: '四角形：AB＝CD、BC＝DA', f: 'diag', h: ['ab', 'bc'], more: { also: '同じように、$∠ACB=∠CAD$ から、$AD//BC$ も言える。', f: parL('AB', 'DC'), from: '$∠BAC=∠DCA$', why: 'この2つの角は、直線 $AB$ と $DC$ に、直線 $AC$ が交わってできた **錯角**。錯角が等しいから、平行', ng: [['$AB⊥DC$', '垂直を言うには、$90°$ が要るね。$∠BAC$ と $∠DCA$ は、どんな位置の角かな？'], ['$AB=BC$', '$AB$ と $BC$ は、対応する辺ではないよ'], ['$AC=BD$', '図に、線分 $BD$ はひかれていないよ']] } },
  { v: 'd2', t: '四角形：AB＝CD、AB // DC', f: 'diag', h: ['ab', 'pb'], more: { f: parL('AD', 'BC'), from: '$∠ACB=∠CAD$', why: 'この2つの角は、直線 $AD$ と $BC$ に、直線 $AC$ が交わってできた **錯角**。錯角が等しいから、平行', ng: [['$AD⊥BC$', '垂直を言うには、$90°$ が要るね。$∠ACB$ と $∠CAD$ は、どんな位置の角かな？'], ['$AB=BC$', '$AB$ と $BC$ は、対応する辺ではないよ'], ['$AC=BD$', '図に、線分 $BD$ はひかれていないよ']] } },
  { v: 'w1', t: '重なる三角形：AB＝AC、AE＝AD', f: 'wing', h: ['ab', 'ad'] },
  { v: 't1', t: '平行線と、CD の中点', f: 'trap', h: ['mi'] },
  { v: 'q1', t: '正方形の中：BE＝CF', f: 'sqin', h: ['be'] },
];

interface ExtSet {
  x: Ext;
  s: Setup;
  p: Proof;
  pr: [string, string];
  /** 6つのうち、もう分かっていたもの（証明に使ったもの・仮定）と、新しく分かるもの */
  old: Fact[];
  fresh: Fact[];
}
function extOf(v: string): ExtSet {
  const x = EXTS.find((e) => e.v === v)!;
  const f = figOf(x.f);
  /* 結論は「合同」。図・仮定の準備は、証明の問題と同じ道を通す */
  const s = setup(f, '', x.h, f.goals.find((g) => !x.h.includes(g.v))!.v);
  const [a, b] = f.shapes[0].src.tris!;
  const p = new Prover(s.d, s.givens).prove(congT(a, b))!;
  const cg = p.moves[p.moves.length - 1];
  const pr: [string, string] = [cg.f.a, cg.f.b!];
  const known = [...cg.from, ...s.givens.flatMap((g) => g.f)].map((q) => factKey(s.d, q));
  const six = [...sidesOf(pr[0], pr[1]), ...anglesOf(pr[0], pr[1])].map((q) => tidy(s.d, q));
  const old = six.filter((q) => isCommon(s.d, q) || known.includes(factKey(s.d, q)));
  return { x, s, p, pr, old, fresh: six.filter((q) => !old.includes(q)) };
}

export const EXT: Part = {
  kind: {
    k: 'ext',
    name: '証明から分かること',
    group: G_LOGIC,
    sub: '合同から、ほかの等しさを読む',
    form: '証明：{a}\n合同を示した証明から、\n新しく分かることを見つけよう。',
    f: [],
    o: [{ name: 'どの証明か', items: EXTS.map(({ v, t }) => ({ v, t })) }],
    ex: [vals('ext', [], ['c1']), vals('ext', [], ['k1']), vals('ext', [], ['p2']), vals('ext', [], ['d1']), vals('ext', [], ['w1'])],
    note: '6組のうち、証明に使っていないものが、新しく分かること',
    preview: (v) => {
      const { s, p } = extOf(v.o[0]);
      return new ProofFig(s.d, { extra: s.f.extra?.(s.d) }).scene({ alt: plainText(s.shape.intro), marks: marksOf(p) });
    },
  },
  read(v) {
    v.f = [];
    return extJob(extOf(rOpt(v, 0, EXTS.map((x) => x.v))));
  },
};

function extJob(e: ExtSet): Job {
  const { x, s, p, pr, old, fresh } = e;
  const d = s.d;
  const M$ = (f: Fact): string => `$${factMx(d, f)}$`;
  const tri = `$△${pr[0]}≡△${pr[1]}$`;
  const cond = s.hyps.map((h) => h.g ?? `$${h.t.replace(/＝/g, '=').replace(/ \/\/ /g, '//')}$`).join('、');
  return {
    text: `証明から分かること：${x.t}`,
    ask: { text: `${s.shape.intro}\n「${cond} ならば ${tri}」の証明を読んで、**新しく分かること** を見つけよう。` },
    start: '証明を読んで、ほかに言えることを見つける',
    solve() {
      const b = steps();
      const F = new ProofFig(d, { extra: s.f.extra?.(d) });
      const alt = plainText(s.shape.intro).replace(/。$/, '');
      const all = marksOf(p, p.moves.length - 1, { hot: false });
      const look = (marks: readonly Mark[], tail: string): Look => ({ alt: `${alt}。${tail}`, marks });
      const base = F.scene({ ...look(all, '証明に使った印をつけたところ'), tri: pr });
      b.start(answerOf(p).map(say), {
        label: '証明を読む',
        goal: '証明を読んで、ほかに言えることを見つける',
        desc: `この証明で、${tri} まで言えた。ここから、何が分かるだろう？`,
        fig: base,
      });
      /* 対応する6組 */
      const S = sidesOf(pr[0], pr[1]).map((f) => tidy(d, f)),
        A = anglesOf(pr[0], pr[1]).map((f) => tidy(d, f));
      const one = S.find((f) => fresh.includes(f)) ?? S[0];
      const wrongSide = S.filter((f) => f !== one && f.b !== one.b).map((f): [string, string] => [`辺 $${f.b}$`, '合同の式で、同じ場所にある2文字を見よう']);
      const ap = (fs: readonly Fact[], t: string): Scene => F.apart(pr[0], pr[1], look(fs.map((f): Mark => ({ f, role: 'found', hot: true })), t));
      b.group({
        label: '6組を書き出す',
        goal: '対応する辺と角を、ぜんぶ書き出す',
        desc: `${tri} の、同じ場所の文字どうしが対応する`,
        quiz: choose(`辺 $${one.a}$ に対応する辺は、どれ？`, `辺 $${one.b}$`, [...wrongSide, ...S.filter((f) => f.a !== one.b && f.a !== one.a).map((f): [string, string] => [`辺 $${f.a}$`, 'それは、同じ三角形の中の、べつの辺だよ'])]),
      });
      b.step(S.map((f) => left(factMx(d, f))), {
        label: '対応する辺 3組',
        desc: '合同な図形は、対応する **辺** の長さが、それぞれ等しい',
        fig: ap(S, '対応する辺に印をつけたところ'),
        tween: F.pull(pr[0], pr[1], look(S.map((f): Mark => ({ f, role: 'found', hot: true })), '2つの三角形を取り出すところ')),
        ms: 2000,
      });
      b.step(A.map((f) => left(factMx(d, f))), {
        label: '対応する角 3組',
        desc: '対応する **角** の大きさも、それぞれ等しい。これで、6組がそろった',
        fig: ap(A, '対応する角に印をつけたところ'),
        why: {
          title: '6つとも等しいと、なぜ言えるの？',
          rule: '合同な図形は、**ぴったり重なる**。だから、辺3組と角3組の、ぜんぶが等しい。',
          blocks: [{ play: [ap([], '取り出したところ'), F.joined(pr[0], pr[1], look([], '重ねたところ'))], note: '重ねると、どの辺もどの角も、ぴったり合う' }],
          warn: '合同を言うのに使うのは3つ。合同を言ったあとで手に入るのは、6つ。',
        },
      });
      /* 使ったものを消す */
      const from = (f: Fact): string => {
        if (isCommon(d, f)) return f.k === 'seg' ? '共通な辺' : '共通な角';
        const m = p.moves.find((q) => q.k === 'fact' && factKey(d, q.f) === factKey(d, f));
        return m ? (m.r === 'given' ? (/半径/.test(m.because) ? '半径' : '仮定') : (FROM[m.r] ?? '証明に使った')) : '仮定';
      };
      const oldM = old.map((f): Mark => ({ f, role: p.moves.some((q) => q.g >= 0 && q.k === 'fact' && factKey(d, q.f) === factKey(d, f)) || !p.moves.some((q) => q.k === 'fact' && factKey(d, q.f) === factKey(d, f)) ? 'given' : 'found' }));
      b.group({
        label: '使ったものを消す',
        goal: 'はじめから分かっていたものを、のぞく',
        desc: `証明の材料になった ${old.length}つは、合同を言う **前から** 分かっていた。残りが、新しく分かったこと`,
        quiz: choose('この合同から、新しく分かったことは、どれ？', fresh.map(M$).join('、'), [
          [old.map(M$).join('、'), 'それは、合同を言うために **使った** 材料。はじめから分かっていたことだよ'],
          [[...fresh.slice(1), old[0]].map(M$).join('、'), `${M$(old[0])} は、証明の材料として、もう使っているよ`],
          ['新しく分かったことは、ない', '合同を言うのに使ったのは、6つのうち3つだけ。残りも、等しいと言えるね'],
        ]),
      });
      b.step(old.map((f) => left(`#g{${factMx(d, f)}}　"（${from(f)}）"`)), {
        label: '証明に使ったもの',
        desc: '①、②、③の番号がついていたもの。これは「新しく分かったこと」ではない',
        fig: F.scene({ ...look(oldM, '証明に使ったものに印をつけたところ'), tri: pr }),
        tween: F.pull(pr[0], pr[1], look(oldM, 'もとの図にもどすところ'), true),
        ms: 1500,
      });
      b.step(fresh.map((f) => left(`#e{${factMx(d, f)}}`)), {
        label: '新しく分かったこと',
        desc: '合同が言えたおかげで、はじめて「等しい」と言えるようになったもの',
        fig: F.scene({ ...look([...oldM.map((m) => ({ ...m, o: 0.3 })), ...fresh.map((f): Mark => ({ f, role: 'goal', equal: true, hot: true }))], '新しく分かったことを赤でしめしたところ'), tri: pr }),
        why: {
          title: '結論は、1つだけではないの？',
          rule: '証明の問題では、結論を1つだけ聞かれる。でも合同が言えたら、**残りの3つは、どれでも** 同じ理由で言える。',
          blocks: [{ lines: [left(`△${pr[0]}≡△${pr[1]}`), ...fresh.map((f) => left(factMx(d, f)))], note: '理由は、どれも「合同な図形の対応する辺（角）は等しいから」' }],
          warn: '辺が等しいことを言うときは「対応する辺」、角のときは「対応する角」と書き分けよう。',
        },
      });
      if (x.more) {
        const q = x.more;
        const src = fresh.find((f) => M$(f) === q.from) ?? fresh[fresh.length - 1];
        b.add([say(`${q.from} だから、`), left(`#e{${factMx(d, q.f)}}`)], {
          label: 'もう1歩、進める',
          goal: '新しく分かったことから、さらに言えることを探す',
          desc: q.why,
          fig: F.scene(look([{ f: src, role: 'found', hot: true }, { f: q.f, role: 'goal', hot: true, equal: true }], `${plain(factMx(d, q.f))} も言えるところ`)),
          quiz: choose(`${q.from} から、さらに言えることは？`, M$(q.f), q.ng),
          why: {
            title: 'どうして、もう1歩進めるの？',
            rule: '等しい角の **位置** に注目する。錯角なら平行、一直線を2等分しているなら垂直、というように、つぎのきまりにつながる。',
            blocks: [{ fig: F.scene(look([{ f: src, role: 'found', hot: true }], '等しい角に印をつけたところ')), note: '紫の2つの角は、どんな位置にあるかな？' }],
            warn: '「等しい」と分かったら、そこで終わりにせずに、図の中で何の角か（何の辺か）を見よう。',
          },
        });
      }
      return b.done({
        answer: `${fresh.map(M$).join('、')}${x.more ? `、${M$(x.more.f)}` : ''}`,
        check: `6組のうち ${old.length}組は、証明の材料。残りの ${fresh.length}組が、新しく分かったこと。${names(pr[0]).map((n, i) => `$${n}$ と $${names(pr[1])[i]}$`).join('、')} が対応している。${x.more?.also ?? ''}`,
        doneGoal: '証明の先まで、読みとれた！',
      });
    },
  };
}
const FROM: Record<string, string> = { vert: '対頂角', alt: '平行線の錯角', cor: '平行線の同位角', perp: 'どちらも 90°', deg: 'どちらも同じ大きさ', rest: '残りの角', comS: '共通な辺', comA: '共通な角' };
