/* 展開STEP：問題の形（P）と、打ったものの読みとり・タイトル・問題文。解き方は flow.ts・hole.ts・hissan.ts・hunt.ts。 */
import { Q, qabs, qdiv, qeq, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError, type EdNode } from '../../core/step.ts';
import { isNumT, type Term } from '../../kit/algebra.ts';
import { calc, calc0, ctr } from '../../kit/line.ts';
import { answerOf, hasPar, multMx, multOf, sumMx, valueOf, type MItem } from '../../kit/multi.ts';
import type { Ask } from '../../kit/theme.ts';
import { nodesStr, rExpr, rNum, rOpt, type Vals } from '../../kit/vals.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { coefMx, nMx, sMx } from '../../math/num.ts';
import { monoDeg, monoKey, monoMx, type Mono } from '../../math/poly.ts';

/** 展開する・わる（ex・div・fab） */
export interface PEx {
  k: 'ex';
  its: MItem[];
  /** 打ったとおりの式 */
  s: string;
  /** 公式を使わず、1つずつかける */
  dist: boolean;
}
/** 公式をえらんで、数や式を入れる */
export interface PFx {
  k: 'fx';
  f: 'sq' | 'sqm' | 'pm';
  X: Term;
  A: Term;
  its: MItem[];
  s: string;
}
/** 正方形のたて・よこを変えた長方形。a・b は、長くするなら正、短くするなら負 */
export interface PRect {
  k: 'rect';
  a: Rat;
  b: Rat;
  /** たて・よこの変える長さを、小数で書くか（小数で打ったとき） */
  dec: [boolean, boolean];
  its: MItem[];
  s: string;
}
/** (x+a)(x+□)=x²+△x+○。given は、分かっているほう（和 △・積 ○） */
export interface PHole {
  k: 'hole';
  a: Rat;
  b: Rat;
  given: 'sum' | 'prod';
}
/** (x±□)²=x²±△x+○。r が □。given は、分かっているほう（まん中 △・おわり ○） */
export interface PHsq {
  k: 'hsq';
  neg: boolean;
  r: Rat;
  given: 'mid' | 'last';
}
/** 展開した答えが、合っているか */
export interface PChk {
  k: 'chk';
  its: MItem[];
  s: string;
  /** 出された答え */
  ans: Term[];
}
/** 決まった項の係数 */
export interface PCoef {
  k: 'coef';
  F: Term[];
  G: Term[];
  m: Mono;
}
/** 筆算 */
export interface PCol {
  k: 'col';
  F: Term[];
  G: Term[];
  /** そろえるときの目じるしの文字（次数を見る文字） */
  v: string;
}
export type P = PEx | PFx | PRect | PHole | PHsq | PChk | PCoef | PCol;

const VARS = 'abcdefghijklmnopqrstuvwxyz';
const err = (m: string): UserError => new UserError(m);
type Nodes = readonly EdNode[];

/* ---- 欄を読む ---- */

/** かっこの無い多項式（打ったならびのまま） */
function rTerms(a: Nodes, name: string, max: number): Term[] {
  const its = multOf(rExpr(a, name, { vars: VARS }));
  if (its.some((t) => t.k !== 't')) throw err(`${name}は、かっこを使わない式にしてください（例：x²+2x−3）`);
  const ts = its as Term[];
  if (ts.some((t) => t.c.n === 0)) throw err(`${name}の 0 は、消してから入れてください`);
  if (new Set(ts.map((t) => monoKey(t.m))).size < ts.length) throw err(`${name}に、まとめられる項（同類項）があります。先にまとめてから入れてください`);
  if (ts.length > max) throw err(`${name}の項は、${max}つまでにしてください`);
  return ts;
}
/** 項を1つだけ（単項式） */
function rMono(a: Nodes, name: string): Term {
  const ts = rTerms(a, name, 9);
  if (ts.length !== 1) throw err(`${name}は、項が1つのもの（2x や 3ab など）にしてください`);
  return ts[0];
}
/** 小数で打ってあるか（0.5 を [1/2] と書きかえずに、打ったとおりに見せるため） */
const point = (a: Nodes): boolean => nodesStr(a).includes('.');
const letters = (ts: readonly { m: Mono }[]): string[] => [...new Set(ts.flatMap((t) => Object.keys(t.m)))].sort();

/** 途中の数が、正確に計算できる大きさ（およそ15けた）におさまるか。大きすぎると、答えの下のけたがずれてしまう */
function guardBig(its: readonly MItem[]): void {
  const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a),
    /* かっこ1つの、通分したときの分子の大きさの合計と、分母 */
    size = (ts: readonly Term[]): [number, number] => {
      const d = ts.reduce((m, t) => (m / gcd(m, t.c.d)) * t.c.d, 1);
      return [ts.reduce((s, t) => s + (Math.abs(t.c.n) * d) / t.c.d, 0), d];
    };
  for (const it of its) {
    const parts: [number, number][] = it.k === 'p' ? [[Math.abs(it.c.n), it.c.d], ...it.fs.map(size)] : it.k === 'd' ? [size(it.ts), [it.by.c.d, Math.abs(it.by.c.n)]] : [size([it])];
    const n = parts.reduce((p, x) => p * x[0], 1),
      d = parts.reduce((p, x) => p * x[1], 1);
    if (n > 1e12 || d > 1e7 || n * d > 1e15) throw err('途中の数が大きくなりすぎます。もう少し小さい数か、分母の小さい分数にしてください');
  }
}
/** 画面に入る大きさか・ていねいに説明できる形かを確かめる */
function guard(its: readonly MItem[], s: string): void {
  if (mWidth(mx(s)) > 19.5) throw err('式が長すぎます。2つに分けて入れてください');
  if (its.length > 6) throw err('項やかっこの数が多すぎます。2つに分けて入れてください');
  const all = its.flatMap((it) => (it.k === 'p' ? [...it.fs.flat(), it] : it.k === 'd' ? [...it.ts, it.by] : [it]));
  if (letters(all).length > 4) throw err('文字の種類が多すぎます。4種類までにしてください');
  for (const it of its) {
    if (it.k !== 'p') continue;
    if (it.fs.length > 4) throw err('かけるかっこの数が多すぎます。4つまでにしてください');
    if (it.fs.some((f) => f.length > 4)) throw err('かっこの中の項は、4つまでにしてください');
    if (it.fs.length === 2 && it.fs[0].length * it.fs[1].length > 12) throw err('かける組が多すぎます。項の数をへらしてください');
  }
  guardBig(its);
  if (its.some((it) => valueOf(it).some((t) => monoDeg(t.m) > 4))) throw err('次数が高すぎます。答えが4次までの式にしてください');
}

/** 打ったもの → 問題 */
export function readP(v: Vals): P {
  switch (v.k) {
    case 'ex': {
      const how = rOpt(v, 0, ['auto', 'each']),
        s = nodesStr(v.f[0]),
        its = multOf(rExpr(v.f[0], '式', { vars: VARS }));
      if (!hasPar(its) && s.includes('(')) throw err('(3x)² のように、かっこの中の項が1つだけの式は、ここでは解けません。(x+3)² のような式を入れてください');
      /* 103² や 98×102 は、公式を使う数の計算。ここでは解けないので、どこで解けるかを言う */
      if (!/[a-z]/.test(s)) throw err('103² や 98×102 のような数の計算は、「式の利用STEP」の「計算のくふう」で解けます。ここには、文字のある式を入れてください');
      if (!hasPar(its)) throw err('かっこのある式を入れてください（例：(x+3)(x+5)）');
      guard(its, s);
      return { k: 'ex', its, s, dist: how === 'each' };
    }
    case 'div': {
      const ts = rTerms(v.f[0], 'わられる式', 4),
        by = rMono(v.f[1], 'わる式');
      const w = nodesStr(v.f[1]),
        s = `(${nodesStr(v.f[0])})÷${by.c.n < 0 && !w.startsWith('(') ? `(${w})` : w}`,
        its = ts.length > 1 ? multOf(s) : [];
      if (ts.length === 1) throw err('わられる式は、項が2つ以上の式にしてください（例：4x²+6x）');
      if (its[0].k !== 'd') throw err('わられる式と、わる式を見直してください');
      guard(its, s);
      return { k: 'ex', its, s, dist: false };
    }
    case 'fab': {
      const a = rNum(v.f[0], '1つめの数', { nz: true }),
        b = rNum(v.f[1], '2つめの数', { nz: true });
      const s = `(x${sMx(a, point(v.f[0]))})(x${sMx(b, point(v.f[1]))})`,
        its = multOf(s);
      guard(its, s);
      return { k: 'ex', its, s, dist: false };
    }
    case 'fx': {
      const f = rOpt(v, 0, ['sq', 'sqm', 'pm']),
        X = rMono(v.f[0], '○ に入れるもの'),
        A = rMono(v.f[1], '△ に入れるもの');
      if (X.c.n < 0 || A.c.n < 0) throw err('公式に入れるものは、− のつかない形にしてください。符号は、公式の ＋・− をえらんで決めます');
      if (monoKey(X.m) === monoKey(A.m)) throw err('○ と △ には、文字の部分がちがうものを入れてください（例：2x と 3y、x と 5）');
      const x = sumMx([X]),
        a = sumMx([A]),
        s = f === 'pm' ? `(${x}+${a})(${x}-${a})` : `(${x}${f === 'sq' ? '+' : '-'}${a})^2`,
        its = multOf(s);
      guard(its, s);
      return { k: 'fx', f, X, A, its, s };
    }
    case 'rect': {
      const o = { pos: true, max: 1000 },
        a0 = rNum(v.f[0], 'たての変える長さ', o),
        b0 = rNum(v.f[1], 'よこの変える長さ', o);
      const a = rOpt(v, 0, ['up', 'down']) === 'up' ? a0 : qneg(a0),
        b = rOpt(v, 1, ['up', 'down']) === 'up' ? b0 : qneg(b0),
        dec: [boolean, boolean] = [point(v.f[0]), point(v.f[1])],
        s = `(x${sMx(a, dec[0])})(x${sMx(b, dec[1])})`,
        its = multOf(s);
      guard(its, s);
      return { k: 'rect', a, b, dec, its, s };
    }
    case 'hole': {
      const a = rNum(v.f[0], '1つめの数', { nz: true, min: -1000, max: 1000 }),
        given = rOpt(v, 0, ['prod', 'sum']);
      const w = rNum(v.f[1], given === 'prod' ? '○ の数' : '△ の数', { min: -10000, max: 10000 });
      if (given === 'prod' && w.n === 0) throw err('○ が 0 だと、□ も 0 になってしまいます。0 でない数にしてください');
      const b = given === 'prod' ? qdiv(w, a) : qsub(w, a);
      if (b.n === 0) throw err('△ が1つめの数と同じだと、□ が 0 になってしまいます。ちがう数にしてください');
      if (b.d > 99) throw err('□ が、とても細かい分数になります。数を見直してください');
      return { k: 'hole', a, b, given };
    }
    case 'hsq': {
      const neg = rOpt(v, 0, ['sum', 'diff']) === 'diff',
        given = rOpt(v, 1, ['last', 'mid']);
      const w = rNum(v.f[0], given === 'last' ? '○ の数' : '△ の数', { pos: true, max: 10000 });
      if (given === 'mid') return { k: 'hsq', neg, given, r: qdiv(w, Q(2)) };
      const r = rootOf(w);
      if (!r) throw err('○ は、同じ数を2回かけてできる数（1、4、9、16、25、36 など）にしてください');
      return { k: 'hsq', neg, given, r };
    }
    case 'chk': {
      const s = nodesStr(v.f[0]),
        its = multOf(rExpr(v.f[0], 'もとの式', { vars: VARS }));
      if (!hasPar(its)) throw err('もとの式は、かっこのある式にしてください（例：(x−3)²）');
      guard(its, s);
      const ans = rTerms(v.f[1], '展開した式', 6);
      const known = letters(its.flatMap(valueOf).concat(its.flatMap((x) => (x.k === 'p' ? x.fs.flat() : [])))),
        other = letters(ans).find((l) => !known.includes(l));
      if (other) throw err(`展開した式に、もとの式には無い文字 ${other} があります。見直してください`);
      if (mWidth(mx(sumMx(ans))) > 17) throw err('展開した式が長すぎます。短い式にしてください');
      return { k: 'chk', its, s, ans };
    }
    case 'coef': {
      const F = rTerms(v.f[0], '1つめの式', 4),
        G = rTerms(v.f[1], '2つめの式', 4),
        t = rMono(v.f[2], '係数を求める項');
      if (F.length < 2 || G.length < 2) throw err('どちらの式も、項を2つ以上にしてください');
      if (isNumT(t)) throw err('係数を求める項には、x² や xy のような、文字のある項を入れてください');
      if (!qeq(t.c, Q(1))) throw err('係数を求める項は、数をつけずに、文字の部分だけを入れてください（例：x²）');
      if (monoDeg(t.m) > 6) throw err('係数を求める項の次数が高すぎます。6次までにしてください');
      const s = `(${sumMx(F)})(${sumMx(G)})`;
      if (mWidth(mx(s)) > 19.5) throw err('式が長すぎます。項の数をへらしてください');
      guardBig(multOf(s));
      if (letters([...F, ...G]).length > 3) throw err('文字の種類が多すぎます。3種類までにしてください');
      return { k: 'coef', F, G, m: t.m };
    }
    default: {
      const F = rTerms(v.f[0], '上の式', 4),
        G = rTerms(v.f[1], '下の式', 3);
      guardBig(multOf(`(${sumMx(F)})(${sumMx(G)})`));
      return readCol(F, G);
    }
  }
}
/** 2回かけると w になる正の数（無ければ null） */
export function rootOf(w: Rat): Rat | null {
  const f = (n: number): number | null => {
    const r = Math.round(Math.sqrt(n));
    return r * r === n ? r : null;
  };
  const n = f(w.n),
    d = f(w.d);
  return n && d ? Q(n, d) : null;
}
/** 筆算にできる形かを確かめる：文字が1種類か、2x+3y のように、どの項も同じ次数の式 */
function readCol(F: Term[], G: Term[]): PCol {
  if (F.length < 2) throw err('上の式は、項を2つ以上にしてください');
  if (G.length < 2) throw err('下の式は、項を2つ以上にしてください');
  const ls = letters([...F, ...G]),
    v = ls[0];
  if (!v) throw err('文字のある式を入れてください（例：2x+3）');
  const even = (ts: readonly Term[]): boolean => new Set(ts.map((t) => monoDeg(t.m))).size === 1;
  if (ls.length > 2 || (ls.length === 2 && !(even(F) && even(G)))) throw err('筆算でそろえられるのは、文字が1種類の式か、2x+3y と x−y のような式です。式を見直してください');
  const deg = (ts: readonly Term[]): number => Math.max(...ts.map((t) => monoDeg(t.m)));
  if (deg(F) + deg(G) > 5) throw err('次数が高すぎます。答えが5次までの式にしてください');
  /* 次数の高い順にならべておく（筆算では、位をそろえるのと同じように、次数をそろえる） */
  const sort = (ts: Term[]): Term[] => [...ts].sort((a, b) => (b.m[v] ?? 0) - (a.m[v] ?? 0));
  return { k: 'col', F: sort(F), G: sort(G), v };
}

/* ---- タイトルと問題文 ---- */

export const holeMx = (p: PHole): { L: string; R: string } => ({
  L: `(x${sMx(p.a)})(x+□)`,
  R: p.given === 'prod' ? `x^2+△x${sMx(Q(p.a.n * p.b.n, p.a.d * p.b.d))}` : `x^2${coefMx(Q(p.a.n * p.b.d + p.b.n * p.a.d, p.a.d * p.b.d), 'x', false)}+○`,
});
export const hsqMx = (p: PHsq): { L: string; R: string } => {
  const s = p.neg ? '-' : '+',
    mid = coefMx(Q(2 * p.r.n, p.r.d), 'x', true);
  return { L: `(x${s}□)^2`, R: p.given === 'mid' ? `x^2${s}${mid}+○` : `x^2${s}△x+${nMx(Q(p.r.n ** 2, p.r.d ** 2))}` };
};
/** わり算・計算（いくつかの式の和）は「計算」、1つの積は「展開」と言う */
export const isCalc = (its: readonly MItem[]): boolean => its.length > 1 || its[0].k === 'd';
const moved = (q: Rat): string => (q.n < 0 ? '短く' : '長く');

/** タイトルは 46字まで。長すぎるときは、短い言い方にする */
const long = (a: string, b: string): string => ([...a].length > 44 ? b : a);
export function textP(p: P): string {
  switch (p.k) {
    case 'ex':
      return `${plain(p.s)} を${isCalc(p.its) ? '計算' : '展開'}`;
    case 'fx':
      return `${plain(p.s)} を公式で展開`;
    case 'rect':
      return `正方形の辺を変えた長方形の面積 ${plain(p.s)}`;
    case 'hole':
    case 'hsq': {
      const { L, R } = p.k === 'hole' ? holeMx(p) : hsqMx(p);
      return `${plain(L)}＝${plain(R)} の穴うめ`;
    }
    case 'chk':
      return long(`${plain(p.s)}＝${plain(sumMx(p.ans))} は正しい？`, `${plain(p.s)} の展開は正しい？`);
    case 'coef':
      return `(${plain(sumMx(p.F))})(${plain(sumMx(p.G))}) の ${plain(monoMx(p.m))} の係数`;
    default:
      return `(${plain(sumMx(p.F))})(${plain(sumMx(p.G))}) を筆算で展開`;
  }
}
export function askP(p: P): Ask {
  switch (p.k) {
    case 'ex':
      return { text: p.its[0].k === 'd' && p.its.length === 1 ? '次の計算をしよう。' : isCalc(p.its) ? '次の計算をしよう。' : p.dist ? '次の式を、公式を使わずに、1つずつかけて展開しよう。' : '次の式を展開しよう。', lines: [ctr(p.s)] };
    case 'fx':
      return { text: `下の公式の ○ に $${sumMx([p.X])}$、△ に $${sumMx([p.A])}$ を入れて、$${p.s}$ を展開しよう。`, lines: [ctr(p.f === 'pm' ? '(○+△)(○-△)=○^2-△^2' : p.f === 'sq' ? '(○+△)^2=○^2+2△○+△^2' : '(○-△)^2=○^2-2△○+△^2')] };
    case 'rect':
      return { text: `1辺が $x$ cm の正方形がある。\nたてを $${nMx(qabs(p.a), p.dec[0])}$ cm ${moved(p.a)}し、\nよこを $${nMx(qabs(p.b), p.dec[1])}$ cm ${moved(p.b)}して、\n長方形をつくる。\nこの長方形の面積を、展開した式で表そう。` };
    case 'hole': {
      const { L, R } = holeMx(p);
      return { text: `□ と ${p.given === 'prod' ? '△' : '○'} にあてはまる数を求めよう。`, lines: [ctr(`${L}=${R}`)] };
    }
    case 'hsq': {
      const { L, R } = hsqMx(p);
      return { text: `□ と ${p.given === 'mid' ? '○' : '△'} にあてはまる正の数を求めよう。`, lines: [ctr(`${L}=${R}`)] };
    }
    case 'chk':
      return { text: 'A\u00a0さんは、下のように展開した。合っているかをたしかめて、まちがっていたら直そう。', lines: [calc0(p.s), calc(sumMx(p.ans))] };
    case 'coef':
      return { text: `下の式を展開したときの、$${monoMx(p.m)}$ の係数を求めよう。`, lines: [ctr(`(${sumMx(p.F)})(${sumMx(p.G)})`)] };
    default:
      return { text: '次の式を、筆算で展開しよう。', lines: [ctr(`(${sumMx(p.F)})(${sumMx(p.G)})`)] };
  }
}
export function startP(p: P): string {
  switch (p.k) {
    case 'ex':
      return p.its.length > 1 ? '展開してから、1つの式にまとめる' : p.its[0].k === 'd' ? 'かっこの中のどの項も、同じ式でわる' : 'かっこをはずして、項だけの式にする';
    case 'fx':
      return '公式に入れて、項だけの式にする';
    case 'rect':
      return '長方形の面積を、展開した式で表す';
    case 'hole':
      return `□ と ${p.given === 'prod' ? '△' : '○'} にあてはまる数を求める`;
    case 'hsq':
      return `□ と ${p.given === 'mid' ? '○' : '△'} にあてはまる数を求める`;
    case 'chk':
      return '展開が合っているかを、たしかめる';
    case 'coef':
      return `${plain(monoMx(p.m))} の係数だけを、すばやく求める`;
    default:
      return 'たてにそろえて書いて、展開する';
  }
}
/** 答えの項（テストや、ほかのファイルで使う） */
export const answerP = (its: readonly MItem[]): Term[] => answerOf(its);
export { multMx };
