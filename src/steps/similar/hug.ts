/* 行の頭に「、」「。」や、とじかっこが来ないようにする。
 *
 * 文の中の式（$…$）は、画面では1つの箱になる。そのすぐ後ろの「、」は、箱と切りはなされて、次の行の頭に落ちることがある。
 * 記号を式の中に入れておけば、式といっしょに動く。この単元の文は式だらけなので、画面に出す文ぜんぶに、まとめて使う。 */
import { declutter, sceneProblems, type Scene } from '../../figure/scene.ts';
import type { Line } from '../../kit/line.ts';
import type { Ask, KitSolution, Lab, Point, Quiz, Why } from '../../kit/theme.ts';

/** 太字の中に式（$…$）があったら、式の前と後ろで太字を切る（式は、太字の中に入れられない） */
const bold = (s: string): string =>
  s.replace(/\*\*([^*]+)\*\*/g, (all: string, x: string) =>
    x.includes('$')
      ? x
          .split(/(\$[^$]+\$)/)
          .map((p) => (p.startsWith('$') || !p.trim() ? p : p.replace(/^(\s*)([\s\S]*?)(\s*)$/, '$1**$2**$3')))
          .join('')
      : all,
  );
/** 1つの文。式の前の「（」「「」と、式の後ろの「、。）」」を、式の中へ */
export const hug = (s: string): string => bold(s).replace('②・①', '①・②').replace('長さがちがうよ。等しい角をさがそう', '長さがちがうよ。等しい角や、同じ比になる辺をさがそう').replace(/([「（『]?)\$([^$]+)\$([、。）」』]*)/g, (_, a: string, m: string, z: string) => `$${a}${m}${z}$`);

const some = <T extends object, K extends keyof T>(o: T, keys: readonly K[]): T => {
  const out = { ...o };
  for (const k of keys) if (typeof out[k] === 'string') out[k] = hug(out[k] as string) as T[K];
  return out;
};
const line = (l: Line): Line => (l.kind === 'text' ? { ...l, t: hug(l.t) } : l);
const quiz = (q: Quiz): Quiz => ({ ...some(q, ['q', 'ok', 'good']), ng: q.ng.map((x) => some(x, ['a', 'why'])) });
/** 動く図のとちゅうの1枚で、ぶつかった名前や数を、かくす（すぐ次の図で、また出てくる） */
const LOW = [/^bv\d/, /^av\d/, /^Ab.*t$/, /^Lb/, /^La/];
const calm = (p: readonly Scene[]): Scene[] => p.map((s, i) => (i && i < p.length - 1 ? LOW.reduce((x, r) => (sceneProblems(x).length ? declutter(x, (id) => r.test(id)) : x), s) : s));
const why = (w: Why): Why => ({
  ...some(w, ['title', 'rule', 'warn']),
  blocks: w.blocks.map((b) => ('text' in b ? some(b, ['text']) : 'lines' in b ? { ...some(b, ['note']), lines: Array.isArray(b.lines) ? b.lines.map(line) : line(b.lines) } : 'play' in b && b.play ? { ...some(b, ['note']), play: calm(b.play) } : some(b, ['note']))),
});

export const hugAsk = (a: Ask): Ask => ({ ...some(a, ['text']), ...(a.lines ? { lines: a.lines.map(line) } : {}) });
export const hugSolution = (s: KitSolution): KitSolution => ({
  ...some(s, ['answer', 'check', 'doneGoal']),
  S: s.S.map((x) => ({ ...some(x, ['desc']), lines: x.lines.map(line), ...(x.why ? { why: why(x.why) } : {}) })),
  G: s.G.map((g) => ({ ...some(g, ['goal', 'desc']), ...(g.quiz ? { quiz: g.quiz.map(quiz) } : {}) })),
});
export const hugPoint = (p: Point): Point => ({
  ...some(p, ['title', 'text', 'warn']),
  ...(p.lines ? { lines: p.lines.map(line) } : {}),
  ...(p.lab ? { lab: { ...some(p.lab, ['hint']), say: (v: Parameters<Lab['say']>[0]) => hug(p.lab!.say(v)) } } : {}),
});
