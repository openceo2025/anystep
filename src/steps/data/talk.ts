/* データSTEP の、文と式の小さな道具。画面には依存しない。 */
import { qdecPlaces, qeq, type Rat } from '../../core/rational.ts';
import { choose as choose0 } from '../../kit/build.ts';
import { calc, calc0, type Line } from '../../kit/line.ts';
import type { KitSolution, Point, Quiz, Why } from '../../kit/theme.ts';
import { evalQ, nodesOf, rExpr } from '../../kit/vals.ts';
import { fixed, nMx } from '../../math/num.ts';
import { em } from './figs.ts';

/** 選択肢が数や式（$6+10$ など）だけなら、その値。ことばがまじっていれば null */
function valueOf(s: string): Rat | null {
  const m = /^\$([^$]+)\$$/.exec(s.trim());
  if (!m) return null;
  try {
    return evalQ(rExpr(nodesOf(m[1].replace(/#[a-g]\{([^{}]*)\}/g, '$1')), '式'));
  } catch {
    return null;
  }
}
/** やってみるの問い（kit の choose と同じ使い方）。
 *  「線より左の合計」が、たまたま「右の合計」と同じ数になることがある。値が正解と同じ選択肢は、まちがいとして出さない */
export const choose = (q: string, ok: string, ng: Parameters<typeof choose0>[2], good?: string): Quiz[] => {
  const v = valueOf(ok);
  return choose0(q, ok, ng, good, (a) => {
    const x = v && valueOf(a);
    return !!x && !!v && qeq(x, v);
  });
};

/** 数を「$3$、$5$、$8$」のようにならべる。多いときは、とちゅうを省く */
export function listT(vs: readonly string[], most: number = 12): string {
  if (vs.length <= most) return vs.map((v) => `$${v}$`).join('、');
  return `${vs
    .slice(0, most - 1)
    .map((v) => `$${v}$`)
    .join('、')}、…、$${vs[vs.length - 1]}$`;
}
/** 「カレー：9、ラーメン：7、…」のような文を、まとまりの切れ目で行をかえる。
 *  式（$…$）は折れない1つのかたまりなので、ブラウザにまかせると「5番：」と「2」のあいだで、行が折れてしまう */
export function rowsT(parts: readonly string[], end: string = '', room: number = 18.2): string {
  const wide = (s: string): number => s.split('$').reduce((a, t, i) => a + (i % 2 ? em(t) * 1.06 + 0.16 : [...t].reduce((n, ch) => n + (ch.charCodeAt(0) > 0xff ? 1 : 0.56), 0)), 0);
  let out = '',
    x = 0;
  parts.forEach((p, i) => {
    const t = p + (i < parts.length - 1 ? '、' : end),
      n = wide(t);
    if (x && x + n > room) {
      out += '\n';
      x = 0;
    }
    out += t;
    x += n;
  });
  return out;
}
/** 「,」で区切ってならべた数の行。1行に入る分ずつに分ける。
 *  「,」のあとは少しあけたほうが、数の切れ目が分かりやすい。あけると1行に入らず、つめると入るときは、つめて書く */
export function listLines(vs: readonly string[], room: number = 20): Line[] {
  const tight = wrap(vs, ',', room),
    n = em(vs.join(',')) + 0.3 * (vs.length - 1);
  /* 「,」のすぐあとの「−」は、ひき算の記号と同じ広さになって「− 1」とはなれてしまう。間に、ことばの空白を入れると、符号になる */
  const neg = (s: string): string => s.replace(/, -/g, ',"\u00a0"-'),
    open = (s: string): string => neg(s).replace(/, /g, ",'\u00a0'");
  if (tight.length === 1 && n > 22.5) return tight.map((s) => calc0(neg(s)));
  return wrap(vs, ',', Math.min(room, 17), (s) => em(open(s)) <= 21.6).map((s) => calc0(open(s)));
}
/** 記号でつないだ長い式を、1行に入る長さで切る。つづきの行は、記号から始める */
function wrap(vs: readonly string[], op: string, room: number, fits: (s: string) => boolean = () => true): string[] {
  const out: string[] = [];
  let s = '';
  vs.forEach((v, i) => {
    const t = s ? (op === ',' ? `${s}, ${v}` : `${s}${op}${v}`) : i && op !== ',' ? `${op}${v}` : v;
    if (s && (em(t) > room || !fits(t))) {
      out.push(op === ',' ? `${s},` : s);
      s = i && op !== ',' ? `${op}${v}` : v;
    } else s = t;
  });
  if (s) out.push(s);
  return out;
}
/** たし算の行（長ければ、何行かに分ける）。負の数は、かっこに入れる */
export function sumLines(vs: readonly string[], o: { room?: number; first?: 'calc' | 'calc0' } = {}): Line[] {
  const p = vs.map((v, i) => (v.startsWith('-') && i ? `(${v})` : v));
  return wrap(p, '+', o.room ?? 19.5).map((s, i) => (i === 0 && o.first === 'calc' ? calc(s) : calc0(s)));
}
/** 文の中に書く、短いたし算。項が多いときは、とちゅうを省く */
export function sumT(vs: readonly string[], most: number = 8): string {
  const p = vs.map((v, i) => (v.startsWith('-') && i ? `(${v})` : v));
  return p.length <= most ? p.join('+') : `${p.slice(0, 3).join('+')}+…+${p[p.length - 1]}`;
}

/** わり算などの答え：小数第 dp 位までで書ききれるなら =、だめなら四捨五入して ≒ */
export interface Near {
  s: string;
  eq: '=' | '≒';
  exact: boolean;
}
export function near(q: Rat, dp: number): Near {
  const k = qdecPlaces(q);
  if (k >= 0 && k <= dp) return { s: nMx(q, true), eq: '=', exact: true };
  return { s: fixed(q, dp), eq: '≒', exact: false };
}
/** 平均値など：あと1けたで書ききれるなら、四捨五入しないで書く（$21.75$ を $21.8$ にしない） */
export function nearM(q: Rat, dp: number): Near {
  const a = near(q, dp + 1);
  return a.exact ? a : near(q, dp);
}
/** 四捨五入したわけ。「わり切れない」のか、けたが多いだけなのかを、書き分ける */
export const cutWhy = (q: Rat, dp: number): string => `${qdecPlaces(q) < 0 ? 'わり切れない' : 'けたが長くつづく'}ので、${cutAt(dp)}した`;
/** 「小数第2位を四捨五入」の「2」 */
export const cutAt = (dp: number): string => `小数第${dp + 1}位を四捨五入`;
/** 「10 mから」→「10 m から」。英字の単位のすぐあとに、ことばがつづくときは、少しあける。
 *  文をつなぐ所ごとに書くと、もれが出るので、できあがった文を、さいごにまとめて直す */
const gap = (s: string): string =>
  s
    .replace(/(\d\$? (?:cm|m|kg|g))(?=[\u3040-\u30ff\u4e00-\u9fff])/g, '$1 ')
    /* 「A のほう」は少しあけるけれど、「1組のほう」「A 班は」は、あけない */
    .replace(/([1-3][組年]|[AB] (?:班|さん|市)) (?=[\u3040-\u309f])/g, '$1')
    /* 「B／さん」「キャップ／A」と、名前のとちゅうで行が折れないように、折れない空白（U+00A0）でつなぐ */
    .replace(/(^|[^A-Za-z])([AB]) (?=班|さん|市)/g, '$1$2\u00a0')
    .replace(/(キャップ|画びょう|コップ|さいころ|くじ) (?=[AB](?![A-Za-z]))/g, '$1\u00a0');
export const airy = (s: string): string => stick(gap(s));
/** 式のすぐあとに来て、数とはなれると読みにくいもの：記号の単位、英字の単位、「、」やかっこの終わり */
const TAIL = /^(?: ?([％℃])| (cm|kg|m|g)(?![a-z]))?([、。，．？！」』）]*)/;
/** 答えの文では、数え方のことばも */
const TAIL_ANS = /^(?: ?([％℃])| (cm|kg|m|g)(?![a-z])| ?(番目|時間|人|個|日|点|分(?!布)|冊|回|秒|組|足|倍|つ))?([、。，．？！」』）]*)/;
/** 文の中の式（$…$）は、折り返さない1つのかたまり。すぐあとの「、」や単位、すぐ前の「（」を外に書くと、
 *  そのあいだで行が折れて、「、」や「m」が次の行のはじめに来てしまう。だから、式の中に入れて、はなれないようにする。
 *  かなや漢字の単位は、式の中では太く小さい字になるので、もともと太い字の「答え」（ans）だけにする */
function stick(s: string, ans: boolean = false): string {
  const p = s.split('$');
  for (let i = 1; i + 1 < p.length; i += 2) {
    const a = /[「『（]+$/.exec(p[i - 1])?.[0] ?? '',
      m = (ans ? TAIL_ANS : TAIL).exec(p[i + 1])!,
      [sg, ab, ja, z] = ans ? m.slice(1) : [m[1], m[2], undefined, m[3]];
    p[i - 1] = p[i - 1].slice(0, p[i - 1].length - a.length);
    p[i] = `${a && `"${a}"`}${p[i]}${sg ? `'${sg}'` : ab ? `'\u00a0${ab}'` : ''}${ja || z ? `"${ja ?? ''}${z}"` : ''}`;
    p[i + 1] = p[i + 1].slice(m[0].length);
  }
  return p.join('$');
}
const airyWhy = (w: Why): Why => ({
  title: airy(w.title),
  rule: airy(w.rule),
  blocks: w.blocks.map((b) => ('text' in b ? { text: airy(b.text) } : b.note ? { ...b, note: airy(b.note) } : b)),
  ...(w.warn ? { warn: airy(w.warn) } : {}),
});
/** 解き方の中の文を、ぜんぶ直す */
export const airySol = (s: KitSolution): KitSolution => ({
  ...s,
  S: s.S.map((x) => ({ ...x, desc: airy(x.desc), ...(x.why ? { why: airyWhy(x.why) } : {}) })),
  G: s.G.map((g) => ({ ...g, goal: airy(g.goal), desc: airy(g.desc), ...(g.quiz ? { quiz: g.quiz.map((q) => ({ ...q, ...(q.q ? { q: airy(q.q) } : {}), ok: airy(q.ok), ng: q.ng.map((n) => ({ a: airy(n.a), why: airy(n.why) })) })) } : {}) })),
  answer: stick(gap(s.answer), true),
  ...(s.check ? { check: airy(s.check) } : {}),
});
/** まとめの1項目の文を、ぜんぶ直す（動かす図の言葉も） */
export const airyPoint = (p: Point): Point => ({
  ...p,
  text: airy(p.text),
  ...(p.warn ? { warn: airy(p.warn) } : {}),
  ...(p.lab ? { lab: { ...p.lab, say: (v) => airy(p.lab!.say(v)), ...(p.lab.hint ? { hint: airy(p.lab.hint) } : {}) } } : {}),
});
/** ただの文字にする（題・手の名前に使う。マイナスは −） */
export const tx = (s: string): string => s.replace(/-/g, '−');
