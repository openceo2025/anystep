/* 数の性質の証明の、共通の流れ。1つの性質を Spec というデータで書けば、
 *   例で予想する → 文字で表す → 式をつくる → 展開する → まとめる → 目あての形 → わけと結論 → 答案
 * の手が、ぜんぶできる。中身（どの数・どの式・どの図）は nums.ts と table.ts に書く。 */
import { choose, steps, type Ng } from '../../kit/build.ts';
import { calc, calc0, say } from '../../kit/line.ts';
import type { KitSolution, Quiz, Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { bareTerm, mulNg, Proof, quizReason, type FigStep, type Piece, type Shape } from './core.ts';
import { whyExample, whyFactor, whyInt, whyRest } from './whys.ts';

export type Goal =
  /** □の倍数・余り・2乗の形にする */
  | { t: 'shape'; sh: Shape }
  /** ほかの式（2つの数の和 など）の形に書きなおす */
  | { t: 'form'; form: string; label: string; desc: string; ng: Ng[]; why: Why; reason: string[] }
  /** 展開しないで、式の一部がどんな数かを見る（n(n+1)+1 の n(n+1) など） */
  | { t: 'look'; line: string; label: string; goal: string; desc: string; quiz: Quiz[]; why: Why; reason: string[] }
  /** いつも同じ数になる */
  | { t: 'const'; v: string };

export interface Spec {
  /** 主語：「連続する2つの奇数の2乗の差」 */
  what: string;
  /** 結論：「8の倍数になる」 */
  ends: string;
  /** 「8の倍数」「奇数」 */
  is: string;
  /** 例：n などの値と、その計算（5^2-3^2=25-9=16） */
  ex: { row: string; v: number }[];
  /** 例を見て気づくこと。まちがいは、例に合わないもの */
  see: { q?: string; ok: string; ng: Ng[]; desc: string };
  letters: { lines: string[]; desc: string; quiz: Quiz[]; why: Why };
  set: { head: string; ps: Piece[]; desc: string; quiz: Quiz[] };
  /** まとめた式の書き方（項の順を決めるとき） */
  ans?: string;
  goal: Goal;
  /** 目あての形にする手の説明 */
  shapeDesc?: string;
  shapeWhy?: Why;
  /** わけを書くときの、追加の行（n(n+1) は偶数、など） */
  reason?: string[];
  reasonQuiz?: Quiz[];
  reasonWhy?: Why;
  wrongEnds?: Ng[];
  /** たしかめの文 */
  check: string;
  answer: string;
  figs: { start: FigStep; ex?: FigStep; let?: FigStep; set?: FigStep; exp?: FigStep; sum?: FigStep; shape?: FigStep; end?: FigStep };
  startDesc: string;
  ask: string;
}

/** 図を渡さない手は、前の図のままにする */
const F = (f?: FigStep): FigStep => f ?? {};

export function prove(s: Spec): KitSolution {
  const b = steps();
  const P = new Proof(b);
  b.start(calc0(s.ex[0].row.split('=')[0]), { label: '問題を読む', goal: 'どんな数になるか、予想する', desc: s.startDesc, ...s.figs.start });
  P.example(s.ex.map((x) => x.row), { desc: s.see.desc, quiz: choose(s.see.q ?? `例の答え $${s.ex.map((x) => x.v).join(', ')}$ に、共通するのは？`, s.see.ok, s.see.ng), why: whyExample(), ...F(s.figs.ex) });
  P.letters(s.letters.lines, { desc: s.letters.desc, quiz: s.letters.quiz, why: s.letters.why, ...F(s.figs.let) });
  P.setup(s.set.ps, { head: s.set.head, goal: '問題の言葉を、そのまま式にする', desc: s.set.desc, quiz: s.set.quiz, ...F(s.figs.set) });
  const g = s.goal;
  const p = g.t === 'look' ? '' : P.expand(s.set.ps, { ans: s.ans, figX: s.figs.exp, figS: s.figs.sum });
  if (g.t === 'shape') {
    const sh = g.sh;
    P.shape(p, sh, {
      goal: sh.t === 'sq' ? '（　）の2乗の形にする' : sh.t === 'rem' ? `${sh.k}×(整数)＋${sh.rest} の形にする` : `${sh.k}×(整数) の形にする`,
      desc: s.shapeDesc ?? (sh.t === 'sq' ? `因数分解すると、$${sh.inner}$ の2乗になる` : sh.t === 'rem' && bareTerm(sh.inner) ? `$${sh.k}${sh.inner}$ は、$${sh.k}×${sh.inner}$ のこと。${sh.k}の倍数に、$${sh.rest}$ をたした数だと分かる` : sh.t === 'rem' ? `$${sh.k}$ でくくれる所だけをくくると、$${sh.rest}$ が残る` : `どの項にも $${sh.k}$ がかかっている。かっこの外に出す`),
      why: s.shapeWhy ?? (sh.t === 'sq' ? undefined : sh.t === 'rem' ? whyRest(p, sh.k, sh.inner, sh.rest, s.is) : whyFactor(p, sh.k, sh.inner)),
      ...F(s.figs.shape),
    });
  } else if (g.t === 'look') b.add(say(g.line), { label: g.label, goal: g.goal, desc: g.desc, quiz: g.quiz, why: g.why, fresh: true, ...F(s.figs.shape) });
  else if (g.t === 'form') {
    b.add(calc(g.form), { label: g.label, goal: '目あての形に書きなおす', desc: g.desc, quiz: chooseVal('同じ式で、目あての形はどれ？', `$${g.form}$`, g.ng), why: g.why, ...F(s.figs.shape) });
    if (!g.form.includes('×')) P.A.push(calc(g.form));
  }
  const sh = g.t === 'shape' ? g.sh : null;
  const full = sh ? (sh.t === 'sq' ? `(${sh.inner})^2` : `${sh.k}${bareTerm(sh.inner) ? sh.inner : `(${sh.inner})`}${sh.t === 'rem' ? `+${sh.rest}` : ''}`) : '';
  const reason = s.reason ?? (g.t === 'form' || g.t === 'look' ? g.reason : sh && sh.t !== 'sq' ? [`$${sh.inner}$ は整数だから、`, `$${full}$ は、${s.is}である。`] : []);
  const wrong: Ng[] = [
    ...(s.wrongEnds ?? (g.t === 'const' ? [[`${s.what}は、$n$ の値によって変わる`, '最後の式に、$n$ は残っているかな？'] as Ng] : [])),
    [`${s.what}は、調べた例でだけ、${s.ends.replace('いつも ', '')}`, '文字で示したから、「いつでも」といえるよ'],
  ];
  P.conclude({
    reason,
    end: `したがって、${s.what}は、${s.ends}。`,
    quiz: s.reasonQuiz ?? (sh && sh.t !== 'sq' ? quizReason(sh.k, sh.inner, s.is, sh.t === 'rem' ? sh.rest : 0) : choose('最後に書く文は、どれ？', `${s.what}は、${s.ends}`, wrong)),
    why: s.reasonWhy ?? (sh && sh.t !== 'sq' ? whyInt(sh.k, sh.inner) : undefined),
    ...F(s.figs.end),
  });
  P.sheet();
  return b.done({ answer: s.answer, check: s.check, doneGoal: '「いつでも」と証明できた！' });
}
/** 例のまちがいの候補：ほかの倍数 */
export const seeMul = (ex: readonly { v: number }[], ok: number, list: readonly number[]): Ng[] => mulNg(ex.map((x) => x.v), list.filter((k) => ok % k !== 0));
export { say };
