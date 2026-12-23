/* 文の中の式（$…$）と、そのすぐあとの「、」「。」を、はなれないようにする。
 *
 * 画面では、文の中の式は、1つのかたまり（途中で改行しない箱）として置かれる。箱のすぐあとでは、いつでも改行してよいことに
 * なっているので、「√5」で行が終わって、次の行が「、a が 2」のように「、」から始まることがある。
 * √の計算の説明は「$√{12}$、$√{27}$」のように式と「、」が続くことが多く、とても目立つ。
 * そこで、「、」を式の箱の中へ入れてしまう（$√{12}"、"$）。箱の中では改行しないので、かならず同じ行にならぶ。
 * 共通の rich()（src/math/m.ts）が、式と「、」をまとめて改行しないようになったら、このファイルは要らない。 */
import type { Lab, Point, KitSolution, Quiz, Why } from '../../kit/theme.ts';

/** 1つの文を直す。数と単位（約 29.7 cm など）も、はなれないようにする（U+00A0 は、改行しない空白） */
export function tie(s: string): string {
  const p = s.split('$').map((t, i) => (i % 2 ? t : t.replace(/約 (?=[\d−])/g, '約\u00a0').replace(/(\d) (?=(cm|mm)(?![a-z]))/g, '$1\u00a0')));
  for (let i = 1; i + 1 < p.length; i += 2) {
    const z = /^[、。）」！？：]+/.exec(p[i + 1])?.[0];
    if (!z) continue;
    p[i] += `"${z}"`;
    p[i + 1] = p[i + 1].slice(z.length);
  }
  return p.join('$');
}

function tieWhy(w: Why): Why {
  return {
    ...w,
    rule: tie(w.rule),
    ...(w.warn ? { warn: tie(w.warn) } : {}),
    blocks: w.blocks.map((b) => ('text' in b ? { ...b, text: tie(b.text) } : b.note ? { ...b, note: tie(b.note) } : b)),
  };
}
/* 選択肢は、式だけのものが多く、式だけのときは大きく書く。だから、選択肢そのもの（a と ok）は直さない */
const tieQuiz = (q: Quiz): Quiz => ({ ...q, ...(q.q ? { q: tie(q.q) } : {}), ng: q.ng.map((n) => ({ ...n, why: tie(n.why) })), ...(q.good ? { good: tie(q.good) } : {}) });

/** 1問ぶんの途中式の、説明の文をぜんぶ直す */
export function tieSolution(s: KitSolution): KitSolution {
  return {
    ...s,
    S: s.S.map((x) => ({ ...x, desc: tie(x.desc), ...(x.why ? { why: tieWhy(x.why) } : {}) })),
    G: s.G.map((g) => ({ ...g, desc: tie(g.desc), ...(g.quiz ? { quiz: g.quiz.map(tieQuiz) } : {}) })),
    answer: tie(s.answer),
    ...(s.check ? { check: tie(s.check) } : {}),
  };
}
const tieLab = (l: Lab): Lab => ({ ...l, say: (v) => tie(l.say(v)), ...(l.hint ? { hint: tie(l.hint) } : {}) });
/** まとめの文を直す */
export const tiePoint = (p: Point): Point => ({ ...p, text: tie(p.text), ...(p.warn ? { warn: tie(p.warn) } : {}), ...(p.lab ? { lab: tieLab(p.lab) } : {}) });
