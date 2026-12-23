/* 記法の、字と字の空きをととのえる。画面には依存しない。
 *
 * この単元は「a km」「代金 80×x」「10×十の位＋一の位」のように、ことば・単位・文字がとなりあう式が多い。
 * 記法（mx）は空きを捨てるので、そのままだと「akm」のようにくっついて、a と k の区別がつかない。
 *   ・英字の単位の前（a km、[170/x] g）
 *   ・ことばと式の間で、空白が打ってある所
 *   ・ことばのうしろの ＋ と −（記法では、文のはじめの符号と同じあつかいになって、つまってしまう）
 * に、細い空き（U+2009）を入れる。2回通しても変わらない。 */
import type { Quiz, KitSolution, Point, Why } from '../../kit/theme.ts';

const TH = '"\u2009"';
const J = 'ぁ-んァ-ヶ一-龠々ー？）';
const A = new RegExp(`([${J}]) +(?=[#[(a-z0-9])`, 'g'),
  B = new RegExp(`([}\\])a-z0-9%]) +(?=[（${J}])`, 'g'),
  C = new RegExp(`([${J}])([+-])`, 'g'),
  E = new RegExp(`[${J}]"$`);

/** 記法の文字列（$ の中身） */
export function nice(s: string): string {
  const ps = s.replace(/([a-zπ0-9}\])])(?='[A-Za-z]+')/g, `$1${TH}`).split(/("[^"]*"|'[^']*')/);
  return ps
    .map((p, i) => {
      if (i % 2) return p;
      const q = p.replace(A, `$1${TH}`).replace(B, `$1${TH}`).replace(C, `$1${TH}$2${TH}`);
      return i && E.test(ps[i - 1]) ? q.replace(/^([+-])/, `${TH}$1${TH}`) : q;
    })
    .join('');
}
/** 文（rich）の中の $…$ を、ぜんぶ */
export const niceR = (s: string): string =>
  s
    .split('$')
    /* 「$2割$ 引き」のように、式がかなや漢字で終わるときは、うしろの空きは要らない */
    .map((p, i, a) => (i % 2 ? nice(p) : i && /[ぁ-んァ-ヶ一-龠]$/.test(a[i - 1]) ? p.replace(/^ /, '') : p))
    .join('$');

/* 共通の計算の部品の題は、負の数が1個のときには合わない。どちらでも合う言い方にする */
const TITLE: Record<string, string> = { 'なぜ、負の数が2個だと ＋ になるの？': 'かけ算・わり算の符号は、どう決まるの？' };
const whyOf = (w: Why): Why => ({
  ...w,
  title: TITLE[w.title] ?? w.title,
  rule: niceR(w.rule),
  ...(w.warn ? { warn: niceR(w.warn) } : {}),
  blocks: w.blocks.map((b) => ('text' in b ? { text: niceR(b.text) } : b.note ? { ...b, note: niceR(b.note) } : b)),
});
const quizOf = (q: Quiz): Quiz => ({ ...q, ...(q.q ? { q: niceR(q.q) } : {}), ok: niceR(q.ok), ng: q.ng.map((n) => ({ a: niceR(n.a), why: niceR(n.why) })), ...(q.good ? { good: niceR(q.good) } : {}) });
/** 1問の中の文を、ぜんぶ */
export const niceAll = (s: KitSolution): KitSolution => ({
  ...s,
  S: s.S.map((r) => ({ ...r, lines: r.lines.map((l) => (l.kind === 'text' ? { ...l, t: niceR(l.t) } : l)), desc: niceR(r.desc), ...(r.why ? { why: whyOf(r.why) } : {}) })),
  G: s.G.map((g) => ({ ...g, goal: niceR(g.goal), desc: niceR(g.desc), ...(g.quiz ? { quiz: g.quiz.map(quizOf) } : {}) })),
  answer: niceR(s.answer),
  ...(s.check ? { check: niceR(s.check) } : {}),
});
export const nicePoint = (p: Point): Point => ({
  ...p,
  text: niceR(p.text),
  ...(p.warn ? { warn: niceR(p.warn) } : {}),
  ...(p.lab ? { lab: { ...p.lab, say: (v) => niceR(p.lab!.say(v)) } } : {}),
});
