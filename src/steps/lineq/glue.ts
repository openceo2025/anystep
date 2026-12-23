/* 式のすぐうしろの「、」「。」だけが、次の行の先頭に落ちるのを防ぐ。
 *
 * 画面では、文の中の式は1つのかたまり（inline-flex）になっている。ブラウザーは、このかたまりの前とうしろで、いつでも
 * 行を変えてよいことにしているので、「$y=5$、」の「、」だけが次の行の先頭に来ることがある（せまい画面では、よく起きる）。
 * そこで、句読点を式の中に入れて（$y=5$、 → $y=5"、"$）、いっしょに動くようにする。式の前の「かぎかっこ」や、
 * 数のうしろの単位（$8$ cm → $8' cm'$）も同じ。
 *
 * もう1つ。文の中の式は、とちゅうで行が変わらない。「y＝200×6＋300＝1200＋300＝1500」のように長い式は、せまい画面で
 * 欄からはみ出すので、2つ目からの ＝ の前で切って、別々の式にする（そこで行が変わってもよくなる）。
 *
 * 文を書く側（ほかのファイル）は、これを気にしなくてよい。できあがった文に、theme.ts で1回だけ通す。
 * 共通の道具（src/math/m.ts の rich）が、式と句読点をいっしょに動かすようになったら、このファイルは消してよい。 */
import type { Line } from '../../kit/line.ts';
import type { Ask, KitSolution, Lab, Point, Quiz, Why } from '../../kit/theme.ts';
import { mWidth, mx } from '../../math/m.ts';

const AFTER = /^[、。，！？：）」』]+/;
/** 数のすぐうしろの単位（「8 cm」）。数だけが行の終わりに残って、単位が次の行へ行かないように、これも式の中に入れる */
const UNIT = /^ (cm²|cm|km|m|L|g|℃)(?![A-Za-z])/;
const BEFORE = /[（「『]+$/;
/** これより長い式（em）は、＝ の前で切る。幅320 の画面の「たしかめ」に入る長さ */
const LONG = 14.5;

/** 長い式を、2つ目からの ＝ の前で切る。かっこ・色・ことばの中の ＝ では切らない */
function cut(m: string): string {
  if (m.split('=').length < 3 || mWidth(mx(m)) <= LONG) return m;
  let depth = 0,
    seen = 0,
    word = '',
    out = '';
  for (const c of m) {
    if (word) word = c === word ? '' : word;
    else if (c === '"' || c === "'") word = c;
    else if ('{[('.includes(c)) depth++;
    else if ('}])'.includes(c)) depth--;
    else if (c === '=' && !depth && seen++) out += '$$';
    out += c;
  }
  return out;
}

/** 太字（**…**）は、式（$…$）をまたげない。またいでいる所は、式の前とうしろで切って、ことばだけを太字にする */
function bold(s: string): string {
  let on = false;
  return s
    .split('$')
    .map((part, i, all) => {
      if (i % 2) return part;
      const was = on;
      if ((part.split('**').length - 1) % 2) on = !on;
      return `${was && i ? '**' : ''}${part}${on && i < all.length - 1 ? '**' : ''}`;
    })
    .join('$')
    .replace(/\*\*\*\*/g, '');
}

/** 文の中の式に、すぐうしろの単位・句読点と、すぐ前の始めかっこを入れる */
export function glue(src: string): string {
  const s = bold(src);
  const p = s.split('$');
  for (let i = 1; i < p.length - 1; i += 2) {
    if (!p[i]) continue;
    const unit = UNIT.exec(p[i + 1])?.[1];
    if (unit) {
      p[i + 1] = p[i + 1].slice(unit.length + 1);
      /* \u00a0 は、消えない空白。「8 cm」「y cm」と、間をあけて見せる */
      p[i] += `'\u00a0${unit}'`;
    }
    const a = AFTER.exec(p[i + 1])?.[0] ?? '',
      b = BEFORE.exec(p[i - 1])?.[0] ?? '';
    if (a) p[i + 1] = p[i + 1].slice(a.length);
    if (b) p[i - 1] = p[i - 1].slice(0, -b.length);
    p[i] = cut(`${b ? `"${b}"` : ''}${p[i]}${a ? `"${a}"` : ''}`);
  }
  return p.join('$');
}

const lines = (ls: Line | readonly Line[]): Line[] => (Array.isArray(ls) ? (ls as readonly Line[]) : [ls as Line]).map((l) => (l.kind === 'text' ? { ...l, t: glue(l.t) } : l));
const quiz = (q: Quiz): Quiz => ({
  ...q,
  ...(q.q ? { q: glue(q.q) } : {}),
  ok: glue(q.ok),
  ng: q.ng.map((n) => ({ a: glue(n.a), why: glue(n.why) })),
  ...(q.good ? { good: glue(q.good) } : {}),
});
const why = (w: Why): Why => ({
  ...w,
  rule: glue(w.rule),
  blocks: w.blocks.map((b) => {
    if ('text' in b) return { ...b, text: glue(b.text) };
    const note = b.note ? { note: glue(b.note) } : {};
    return 'lines' in b ? { ...b, lines: lines(b.lines), ...note } : { ...b, ...note };
  }),
  ...(w.warn ? { warn: glue(w.warn) } : {}),
});

/** 問題の文 */
export const glueAsk = (a: Ask): Ask => ({ ...a, ...(a.text ? { text: glue(a.text) } : {}) });
/** 解き方のぜんぶの文 */
export const glueSolution = (s: KitSolution): KitSolution => ({
  ...s,
  S: s.S.map((t) => ({ ...t, desc: glue(t.desc), lines: lines(t.lines), ...(t.why ? { why: why(t.why) } : {}) })),
  G: s.G.map((g) => ({ ...g, desc: glue(g.desc), ...(g.quiz ? { quiz: g.quiz.map(quiz) } : {}) })),
  answer: glue(s.answer),
  ...(s.check ? { check: glue(s.check) } : {}),
});
const lab = (l: Lab): Lab => ({ ...l, say: (v) => glue(l.say(v)), ...(l.hint ? { hint: glue(l.hint) } : {}) });
/** まとめの1項目 */
export const gluePoint = (p: Point): Point => ({
  ...p,
  text: glue(p.text),
  ...(p.lines ? { lines: lines(p.lines) } : {}),
  ...(p.lab ? { lab: lab(p.lab) } : {}),
  ...(p.warn ? { warn: glue(p.warn) } : {}),
});
