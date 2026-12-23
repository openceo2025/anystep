/* 規則性：どの型でも使う、式の書き方と小さな道具。画面には依存しない。 */
import { Builder, type AddOpt, type GroupOpt, type Ng, type StepOpt } from '../../kit/build.ts';
import type { Line } from '../../kit/line.ts';
import type { KitSolution, Quiz, Why } from '../../kit/theme.ts';
import { chooseVal as pick, sameValue } from '../../kit/value.ts';
import { coefMx, comma, nMx, sMx } from '../../math/num.ts';
import type { Rat } from '../../core/rational.ts';

/** an＋b の式。a が 0 なら数だけ */
export function lin(a: Rat | number, b: Rat | number, v = 'n', dec = false): string {
  const za = (typeof a === 'number' ? a : a.n) === 0,
    zb = (typeof b === 'number' ? b : b.n) === 0;
  if (za) return nMx(b, dec);
  return coefMx(a, v, true, dec) + (zb ? '' : sMx(b, dec));
}
/** 「n番目」「20番目」（式の左に置くことば） */
export const th = (n: number | string): string => `${n}番目`;
/** 文の中の「$20$ 番目」 */
export const thT = (n: number | string): string => `$${n}$ 番目`;
/** 文の中の数（3けたごとのコンマ） */
export const N = (n: number): string => `$${comma(n).replace('-', '−')}$`;
/** 式と単位。(3n＋1) 本 のように、たし算・ひき算の式はかっこに入れる */
export const fu = (f: string, unit: string): string => (!unit ? `$${f}$` : /^[^([]*[+-]/.test(f) ? `$(${f})$ ${unit}` : `$${f}$ ${unit}`);
/** 目的・見出しは、記法を使わない文なので、マイナスの字を自分で直す */
export const pl = (n: number): string => `${n}`.replace('-', '−');
/** 数と単位（選択肢・文） */
export const nu = (n: number, unit: string): string => `$${n}$ ${unit}`;

/** 数の答えの問い。まちがいは正の整数だけにして、正解と同じ数・かぶる数を除く */
export function askNum(q: string, ok: number, unit: string, ng: readonly (readonly [number, string] | null | false)[], good?: string): Quiz[] {
  const seen = new Set([ok]);
  const out: Quiz['ng'] = [];
  for (const x of ng) {
    if (!x || !Number.isInteger(x[0]) || x[0] < 0 || seen.has(x[0]) || out.length >= 3) continue;
    seen.add(x[0]);
    out.push({ a: unit ? nu(x[0], unit) : `$${x[0]}$`, why: x[1] });
  }
  return out.length ? [{ q, ok: unit ? nu(ok, unit) : `$${ok}$`, ng: out, ...(good ? { good } : {}) }] : [];
}

/** 値でくらべて選択肢を作る（共通の chooseVal）。ここでは、まちがいどうしの値が同じもの（4n＋4 と 4(n＋1) など）も、あとのほうを除く。
 *  「個」などの、式のうしろの言葉がちがうものは、べつの選択肢とみなす */
export function chooseVal(q: string, ok: string, ng: readonly (Ng | null | undefined | false)[], good?: string): Quiz[] {
  const tail = (s: string): string => s.replace(/\$[^$]*\$/g, '');
  const out: Ng[] = [];
  for (const x of ng) if (x && !out.some((y) => tail(y[0]) === tail(x[0]) && sameValue(y[0], x[0]) === '=')) out.push(x);
  return pick(q, ok, out, good);
}

/** 数のならび。負の数や「+3」が続くとき、記法のコンマのあとの − は「ひく」とみなされて間があくので、符号に見えるように区切る */
export const listOf = (v: readonly string[]): string => v.map((x, i) => (i === 0 ? '' : /^(#[a-g]\{)?[-+]/.test(x) ? ',"\u2009"' : ', ') + x).join('');

/* ---- 文を仕上げる ---- */

/** 「3 cmずつ」→「3 cm ずつ」（英字の単位と、かな・漢字のあいだを空ける） */
export const spc = (s: string): string => s.replace(/(\d)cm/g, '$1 cm').replace(/cm([}*]*)(?=[ぁ-んァ-ヶ一-龠])/g, 'cm$1 ');
/** 色ペンの中の式にも、同じ色をつける（説明の文では、式の字の色が、まわりの色ペンより強いため） */
const tint = (s: string): string =>
  s.replace(/#([a-g])\{((?:[^{}$]|\$[^$]*\$)*)\}/g, (_, p: string, t: string) => `#${p}{${t.replace(/\$([^$]*)\$/g, (m: string, x: string) => (x.startsWith('#') ? m : `$#${p}{${x}}$`))}}`);
const rich = (s: string): string => tint(spc(s));
const quizOf = (q: Quiz): Quiz => ({ ...q, ...(q.q ? { q: rich(q.q) } : {}), ok: rich(q.ok), ng: q.ng.map((x) => ({ ...x, a: rich(x.a), why: rich(x.why) })) });
const whyOf = (w: Why): Why => ({
  ...w,
  title: spc(w.title),
  rule: rich(w.rule),
  blocks: w.blocks.map((x) => ({ ...x, ...('note' in x && x.note ? { note: rich(x.note) } : {}), ...('text' in x && x.text ? { text: rich(x.text) } : {}) })),
  ...(w.warn ? { warn: rich(w.warn) } : {}),
});
function polish<T extends StepOpt | GroupOpt | AddOpt>(o: T): T {
  const r = { ...o } as T & { desc?: string; goal?: string; label?: string; quiz?: Quiz | Quiz[]; why?: Why };
  if (r.desc) r.desc = rich(r.desc);
  if (r.goal) r.goal = spc(r.goal);
  if (r.label) r.label = spc(r.label);
  if (r.quiz) r.quiz = Array.isArray(r.quiz) ? r.quiz.map(quizOf) : quizOf(r.quiz);
  if (r.why) r.why = whyOf(r.why);
  return r;
}
/** この単元の途中式。文の色と空きを、ここでまとめて仕上げる */
class Steps extends Builder {
  override start(l: Parameters<Builder['start']>[0], o?: Parameters<Builder['start']>[1]): this {
    return o ? super.start(l, polish(o)) : super.start(l);
  }
  override group(o: GroupOpt): this {
    return super.group(polish(o));
  }
  override step(l: Line | Line[], o: StepOpt = {}): this {
    return super.step(l, polish(o));
  }
  override add(l: Line | Line[], o: AddOpt): this {
    return super.add(l, polish(o));
  }
  override done(o: Omit<KitSolution, 'S' | 'G'>): KitSolution {
    return super.done({ ...o, answer: spc(o.answer), ...(o.check ? { check: spc(o.check) } : {}) });
  }
}
export const steps = (): Builder => new Steps();
