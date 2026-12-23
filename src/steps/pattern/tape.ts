/* 紙を、のりしろを重ねてつなぐ。1枚めはまるごと、2枚めからは「長さ−のりしろ」ずつのびる。 */
import { why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { at, boxAt as box, paper } from '../../figure/chart.ts';
import { seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { chooseVal, lin, steps } from './base.ts';
import type { Builder } from '../../kit/build.ts';
import { solveRev, type Word } from './solve.ts';
import { whyNm1 } from './whys.ts';

type Mode = 'plain' | 'grow' | 'glue' | 'far';
/** 1枚・2枚・3枚とつないだ図。文字は、長さ（cm） */
export function tapeFig(L: number, s: number, mode: Mode, o: { tag?: boolean } = {}): Scene {
  const a = L - s;
  /* 図では、のりしろを見やすい太さにする（正確な長さの比ではない） */
  const r = Math.max(0.2, Math.min(0.42, s / L));
  const k3 = 1 + 2 * (1 - r) + (mode === 'far' ? 0.3 : 0);
  const W = Math.min(78, 206 / k3),
    p = W * (1 - r),
    g = W * r;
  const els: El[] = [];
  const x0 = 50;
  [1, 2, 3].forEach((n) => {
    const y = 12 + (n - 1) * 60;
    els.push(txt(`l${n}`, at(20, y + 15), `${n}枚`, { size: 14 }));
    for (let i = 1; i <= n; i++) {
      const x = x0 + (i - 1) * (p + (mode === 'far' ? 12 : 0));
      if (mode === 'grow') {
        /* 1枚めは緑、あとは「のびた分」だけを橙に */
        els.push(i === 1 ? box(`s${n}-${i}`, x, y, W, 30, { pen: 'c', fill: 0.25 }) : box(`s${n}-${i}`, x + g, y, p, 30, { pen: 'b', fill: 0.25 }));
        els.push(txt(`t${n}-${i}`, i === 1 ? at(x + W / 2, y + 15) : at(x + g + p / 2, y + 15), i === 1 ? `${L}` : `${a}`, { size: 14, bold: true, pen: i === 1 ? 'c' : 'b' }));
      } else {
        els.push(box(`s${n}-${i}`, x, y, W, 30, { fill: 0.08, w: 1.8 }));
        if (n === 1 && mode === 'plain') els.push(txt('t1-1', at(x + W / 2, y + 15), `${L}`, { size: 14, bold: true }));
        if (i > 1 && mode !== 'far') {
          els.push(box(`g${n}-${i}`, x, y, g, 30, { pen: 'e', fill: mode === 'glue' ? 0.45 : 0.2, line: false, hot: mode === 'glue' }));
          if (n === 2 || mode === 'glue') els.push(txt(`h${n}-${i}`, at(x + g / 2, y + 41), `${s}`, { size: 13, pen: 'e' }));
        }
      }
    }
    if (o.tag) {
      const t = n === 1 ? `${L}` : `${L}+${a}×${n - 1}`;
      els.push(txt(`c${n}`, at(290, y + 15), t, { size: 14, bold: true }));
    }
  });
  if (mode === 'plain') els.push(seg('gl', at(x0 + p + g / 2 + 14, 72 + 41), at(x0 + p + g / 2 + 34, 72 + 41), { pen: 'e', w: 1, o: 0.6 }), txt('gt', at(x0 + p + g / 2 + 64, 72 + 41), 'のりしろ', { size: 12, pen: 'e' }));
  return paper(els, 178, `長さ ${L}cm の紙を、のりしろ ${s}cm で、1枚、2枚、3枚とつないだ図${mode === 'grow' ? '。2枚めからは、のびた分だけに色がついている' : ''}`);
}
const W: Word = { idx: '枚数', whole: '全体の長さ', self: '$n$ 枚の長さ', nm: (n) => `$${n}$ 枚のとき`, lb: (n) => `${n}枚` };

export function solveTape(L: number, s: number, o: { n?: number; T?: number }): KitSolution {
  const a = L - s,
    f = lin(a, s);
  const rev = o.T !== undefined;
  const b = steps();
  b.start([], { label: '問題の図', desc: `$${L}$ cm の紙を、#e{のりしろ $${s}$ cm} を重ねてつなぐ`, goal: rev ? `全体が ${o.T}cm になる枚数を求める` : `${o.n}枚つないだときの長さを求める`, fig: tapeFig(L, s, 'plain') });
  b.add([eq('"2枚"', `${L}+${L}-#e{${s}}`), eq('', `${2 * L - s}`)], {
    label: '2枚つないでみる',
    goal: 'まず、少ない枚数で、長さの変わり方を見る',
    desc: `$${L}$ cm が2枚分。重なった #e{$${s}$ cm} を、1回ひく`,
    fresh: true,
    fig: tapeFig(L, s, 'glue'),
    quiz: chooseVal('2枚つなぐと、全体の長さは？', `$${2 * L - s}$ cm`, [
      [`$${2 * L}$ cm`, '重なった所の分だけ、短くなるよ'],
      [`$${2 * L - 2 * s}$ cm`, '2枚のとき、のりしろは何か所あるかな'],
      [`$${2 * L + s}$ cm`, 'のりしろを重ねると、長くなるかな、短くなるかな'],
    ]),
    why: why('のりしろの分だけ、短くなるのは？', 'のりしろでは、**2枚の紙が重なっている**から。重なった所の長さは、1枚分しか出てこない。', [{ play: [tapeFig(L, s, 'far'), tapeFig(L, s, 'plain')], note: 'はなしてならべた紙を、重ねていくと、全体が短くなる', ms: 1200 }]),
  });
  b.add([ctr(`${L}-${s}=#b{${a}}`)], {
    label: '1枚でのびる長さ',
    goal: '1枚つなぐごとに、何cm のびるかを求める',
    desc: `1枚つなぐごとに、#b{$${a}$ cm} ずつ長くなる`,
    fresh: true,
    fig: tapeFig(L, s, 'grow'),
    quiz: chooseVal('1枚つなぐごとに、全体は何 cm のびる？', `$${a}$ cm`, [
      [`$${L}$ cm`, 'のりしろの分は、前の紙に重なっているよ'],
      [`$${s}$ cm`, 'それは、重なる所の長さだよ'],
      [`$${L + s}$ cm`, '紙の長さより、長くのびるかな'],
    ]),
  });
  b.group({
    label: 'n枚の長さを式にする',
    goal: '1枚めの長さに、のびる分をたす',
    desc: `1枚めの #c{$${L}$ cm} に、#b{$${a}$ cm} を $(n-1)$ 回たす`,
    quiz: chooseVal('$n$ 枚つないだときの長さは？', `$${L}+${a}(n-1)$`, [
      [`$${L}+${a}n$`, `$n=1$ を入れてみよう。1枚なら $${L}$ cm のはずだね`],
      [`$${L}n$`, 'のりしろの分が、短くなっていないよ'],
      [`$${a}n$`, `$n=1$ を入れてみよう。1枚なら $${L}$ cm のはずだね`],
    ]),
  });
  b.step([eq('n枚', `#c{${L}}+#b{${a}}(n-1)`)], { label: 'n を使って表す', desc: '2枚で1回、3枚で2回のびる。$n$ 枚なら $(n-1)$ 回', fresh: true, fig: tapeFig(L, s, 'grow', { tag: true }), why: whyNm1(`${L}`, a, 'cm', tapeFig(L, s, 'grow', { tag: true }), true) });
  b.step([eq('n枚', `#c{${L}}+#b{${a}n-${a}}`)], { label: 'かっこをはずす', desc: `$${a}×n$ と、$${a}×(-1)$` });
  b.step([eq('n枚', f)], { label: '式をまとめる', desc: `数をまとめると、$${L}-${a}=${s}$` });
  if (!rev) {
    const n = o.n!;
    const v = putN2(b, a, s, n, L);
    return b.done({
      answer: `$n$ 枚のとき $(${f})$ cm\n$${n}$ 枚のとき $${v}$ cm`,
      check: `重ねない長さは $${L}×${n}=${L * n}$ cm。のりしろは $${n - 1}$ か所で $${s}×${n - 1}=${s * (n - 1)}$ cm。$${L * n}-${s * (n - 1)}=${v}$ で、同じ！`,
      doneGoal: '全体の長さがわかった！',
    });
  }
  const T = o.T!;
  const r = solveRev(b, { a, b: s, T, unit: 'cm', baseT: `1枚めの、のりしろ分の $${s}$ cm `, word: W });
  if (r.n !== null)
    return b.done({
      answer: `$${r.n}$ 枚`,
      check: `重ねない長さは $${L}×${r.n}=${L * r.n}$ cm、のりしろは $${r.n - 1}$ か所で $${s * (r.n - 1)}$ cm。$${L * r.n}-${s * (r.n - 1)}=${T}$ cm で、問題と合う！`,
      doneGoal: '枚数が求められた！',
    });
  return b.done({
    answer: `ちょうど $${T}$ cm には、ならない`,
    check: `$${r.lo}$ 枚で $${a * r.lo + s}$ cm、$${r.lo + 1}$ 枚で $${a * (r.lo + 1) + s}$ cm。$${T}$ cm 以上にするには、$${r.lo + 1}$ 枚いる`,
    doneGoal: 'ぴったりにならないことがわかった！',
  });
}
/** 枚数を入れて、長さを求める（「20番目」ではなく「20枚」と書く） */
function putN2(b: Builder, a: number, s: number, n: number, L: number): number {
  const v = a * n + s;
  b.group({
    label: `${n}枚の長さを求める`,
    goal: `できた式の n に、${n} を入れる`,
    desc: `$${lin(a, s)}$ の $n$ に $${n}$ を入れると、$${v}$ cm`,
    quiz: chooseVal(`$${n}$ 枚つなぐと、全体は何 cm？`, `$${v}$ cm`, [
      [`$${a * n}$ cm`, `$${a}×${n}$ のあとに、まだ計算がのこっているよ`],
      [`$${L * n}$ cm`, 'のりしろの分だけ、短くなるよ'],
      [`$${L * n - s * n}$ cm`, 'のりしろは、枚数より1か所少ないよ'],
    ]),
  });
  b.step([eq(`${n}枚`, `${a}×#b{${n}}+${s}`)], { label: `n に ${n} を入れる`, desc: `$${lin(a, 0)}$ は $${a}×n$ のこと。$×$ をもどして書く`, fresh: true });
  b.step([eq(`${n}枚`, `${a * n}+${s}`)], { label: 'かけ算をする', desc: `$${a}×${n}=${a * n}$` });
  b.step([eq(`${n}枚`, `${v}`)], { label: '答えを出す', desc: `全体は $${v}$ cm` });
  return v;
}
