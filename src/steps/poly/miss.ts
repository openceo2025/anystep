/* まちがえた計算から、正しい答えを出す（miss）。「ある式から A をひくところを、まちがえてたしたら W になった」。
 * 定期テストの定番。もとの式にもどす → 正しく計算する、の2つに分けて見せる。 */
import { Q } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { lookOf, plainMx, sameExpr, tid, type Term } from '../../kit/algebra.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { calc0, ctr } from '../../kit/line.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { varsOf, type E } from '../../math/ast.ts';
import { Calc, chu2, ndsMx, type G, type Nd } from './calc.ts';
import { ansText, termsIn } from './solve.ts';
import { withStage, type Zone } from './tiles.ts';

export interface PMiss {
  A: E;
  W: E;
  /** ほんとうにするはずだった計算。sub なら「ひくところを、たした」 */
  op: 'sub' | 'add';
}
export function checkMiss(p: PMiss): void {
  termsIn(p.A, '計算する式');
  termsIn(p.W, '出た式');
  if (new Set([...varsOf(p.A), ...varsOf(p.W)]).size > 3) throw new UserError('文字は、合わせて3種類までにしてください');
  if (!varsOf(p.A).length && !varsOf(p.W).length) throw new UserError('2x−3y のような、文字のある式を入れてください');
}
/** 問題文 */
export const missText = (a: string, w: string, op: 'sub' | 'add'): string =>
  op === 'sub' ? `ある式から $${a}$ を**ひく**ところを、まちがえて**たした**ので、$${w}$ になった。\n正しい答えを求めよう。` : `ある式に $${a}$ を**たす**ところを、まちがえて**ひいた**ので、$${w}$ になった。\n正しい答えを求めよう。`;

export function solveMiss(p: PMiss): KitSolution {
  const vars = [...new Set([...varsOf(p.A), ...varsOf(p.W)])].sort(),
    sub = p.op === 'sub',
    [did, real] = sub ? ['+', '-'] : ['-', '+'];
  return chu2(
    withStage(vars, (st) => {
      const b = steps(),
        A = termsIn(p.A, '計算する式'),
        W = termsIn(p.W, '出た式'),
        a = plainMx(A),
        w = plainMx(W);
      const g = (ts: readonly Term[], c: number): G => ({ k: 'g', id: tid(), c: Q(c), how: 'plain', in: ts.map((t) => ({ ...t, id: tid() })) });
      const box = (id: string, ts: readonly Term[], head: string): Zone => ({ id, rows: [ts.map((t) => st!.blk({ ...t, id: tid() }))], frame: true, head });
      b.start(ctr(`"ある式"${did}(${a})=${w}`), {
        label: 'まちがえた計算',
        desc: `まちがえてした計算を、式に書いた。ある式${sub ? 'に' : 'から'} $${a}$ を${sub ? 'たして' : 'ひいて'}、$${w}$ になった`,
        goal: 'まず、「ある式」を求める',
        ...(st ? st.show([{ id: 'q', rows: [], frame: true, word: '"？"' }, box('ma', A, did), box('mw', W, '=')], 'ある式と、まちがえて計算した式と、出た答えをタイルで表した図') : {}),
      });
      /* 1つめ：ある式にもどす */
      const r1: Nd[] = [g(W, 1), g(A, sub ? -1 : 1)],
        s1 = ndsMx(r1, null),
        c1 = new Calc(b, r1, { stage: st, vars });
      b.add(calc0(ndsMx(r1, lookOf(vars))), {
        label: 'ある式を求める式',
        goal: 'まちがえた計算を、逆にもどす',
        desc: `$${a}$ を${sub ? 'たして' : 'ひいて'} $${w}$ になったから、$${w}$ ${sub ? 'から' : 'に'} $${a}$ を${sub ? 'ひくと' : 'たすと'}、ある式にもどる`,
        merge: {},
        why: why(
          sub ? 'なぜ、ひくと、もとにもどるの？' : 'なぜ、たすと、もとにもどるの？',
          sub ? 'たした分を**ひけば**、たす前にもどる。式でも、数と同じ。' : 'ひいた分を**たせば**、ひく前にもどる。式でも、数と同じ。',
          [{ lines: sub ? [ctr('!{5}+3=8'), ctr('!{5}=8-3')] : [ctr('!{8}-3=5'), ctr('!{8}=5+3')], note: '小さい数で考えると、どちらの計算でもどるかが分かる' }],
          `$${w}$ に、いきなり正しい計算をしてはいけない。まちがえた分が、のこったままになるよ。`,
        ),
        quiz: choose('「ある式」を求める式は、どれ？', `$${s1}$`, [
          [`$${ndsMx([g(W, 1), g(A, sub ? 1 : -1)], null)}$`, `${sub ? 'たして' : 'ひいて'}しまった分を、もとにもどすには？`],
          [`$${ndsMx([g(A, 1), g(W, -1)], null)}$`, `小さい数で考えよう。$${sub ? '"？"+3=8' : '"？"-3=5'}$ の「？」は、どんな計算で出る？`],
          sub && !a.startsWith('-') && [`$${w}-${a}$`, '式はひとまとまり。かっこをつけてひこう'],
        ], undefined, sameExpr),
        ...(st ? st.show(c1.zones(), '出た答えと、まちがえて計算した式のタイル') : {}),
      });
      const m = c1.run(),
        mm = m.mx;
      /* 2つめ：正しく計算する */
      const M = m.ts.filter((t) => t.c.n !== 0),
        gA = g(A, sub ? -1 : 1),
        /* ある式が 0 になったときは、0 を書かずに始める（0−x−y のまま終わらないように） */
        r2: Nd[] = M.length ? [g(M, 1), gA] : [gA],
        s2 = ndsMx(r2, null),
        c2 = new Calc(b, r2, { stage: st, vars });
      b.add(calc0(ndsMx(r2, lookOf(vars))), {
        label: '正しい計算の式',
        goal: '「ある式」を使って、正しく計算する',
        desc: `ある式は $${mm}$ と分かった。ここ${sub ? 'から' : 'に'} $${a}$ を${sub ? 'ひくのが' : 'たすのが'}、正しい計算`,
        merge: {},
        quiz: choose('正しい計算の式は、どれ？', `$${s2}$`, [
          [`$${ndsMx([...(M.length ? [g(M, 1)] : []), g(A, sub ? 1 : -1)], null)}$`, '問題文では、ほんとうは、どんな計算をするはずだった？'],
          [`$${ndsMx([g(W, 1), g(A, sub ? -1 : 1)], null)}$`, `$${w}$ は、まちがえた計算の答え。使うのは「ある式」だよ`],
          sub && !a.startsWith('-') && [`$${mm}-${a}$`, '式はひとまとまり。かっこをつけてひこう'],
        ], undefined, sameExpr),
        ...(st ? st.show(c2.zones(), 'ある式と、計算する式のタイル') : {}),
      });
      const r = c2.run();
      return b.done({
        answer: ansText(r.mx, r.split),
        check: `ある式の $${mm}$ で、まちがえた計算をしてみよう。\n$(${mm})${did}(${a})$ をまとめると $${w}$。問題文と同じ！\n正しい計算は $(${mm})${real}(${a})=${r.mx}$`,
        doneGoal: '正しい答えがわかった！',
      });
    }),
  );
}
