/* この単元の、どの型でも使うもの：1問の形（Job）・長さの読みとり・図をおぼえておく道具（Fig）・よく使う手。 */
import { Q, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import { type Builder, type Ng } from '../../kit/build.ts';
import { calc, calc0, type Line } from '../../kit/line.ts';
import { lenOf, powMx, pythag, special, sqOf, type Len, type Part } from '../../kit/pythag.ts';
import { finalMx, RootCalc } from '../../kit/roots.ts';
import type { Ask, KitSolution, Kind, Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { nodesOf, nodesStr, rRad, type Vals } from '../../kit/vals.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { coefMx, nMx } from '../../math/num.ts';
import { rnum, type Rad } from '../../math/radical.ts';
import { draw, key, pts, type Geo, type LabS, type Look } from './fig.ts';

export interface Job {
  /** 題・共有の文（ただの文字） */
  text: string;
  ask: Ask;
  /** 「いまの目的」のはじめの文 */
  start: string;
  solve(): KitSolution;
  /** 入力の画面に出す図 */
  pic?: () => Scene;
}
export interface Part1 {
  kind: Kind;
  read(v: Vals): Job;
}
export type { Len, Part };
export const M = (s: string): string => `$${s}$`;
/** 単位をつけた長さ・面積 */
export const cm = (s: string): string => `$${s}'cm'$`;
export const cm2 = (s: string): string => `$${s}'cm'^2$`;
export const cm3 = (s: string): string => `$${s}'cm'^3$`;
/** ただの文字にした長さ（タイトルに）。分数は 3/2 の形 */
export const T = (l: Len | string): string => plain(typeof l === 'string' ? l : l.s);
export const N = (l: Len): number => rnum(l.v);

/** 長さの欄を読む。√ をふくむ数（項は1つ）・小数・分数もよい */
export function rLen(v: Vals, i: number, name: string, o: { max?: number; whole?: boolean } = {}): Len {
  const r = rRad(v.f[i], name);
  if (!r.length || rnum(r) <= 0) throw new UserError(`${name}は、0 より大きい数にしてください`);
  if (r.length > 1) throw new UserError(`${name}は、3 や 2√5 のような、1つの数で入れてください`);
  const max = o.max ?? 999;
  if (rnum(r) > max) throw new UserError(`${name}は、${max} までの数にしてください`);
  if (r[0].c.d > 100 || r[0].n > 2000) throw new UserError(`${name}の数が、こまかすぎます。もう少し簡単な数にしてください`);
  if (o.whole && (r[0].n !== 1 || r[0].c.d !== 1)) throw new UserError(`${name}は、整数で入れてください`);
  const src = nodesStr(v.f[i]);
  /* √ の中が細かい小数だと、数が大きくなって、計算の行が読めないし、時間もかかる */
  if (/√\{?\d*\.\d\d/.test(src)) throw new UserError(`${name}の √ の中は、整数か、小数第1位までの数にしてください`);
  /* 打ったとおりに書けるのは、2.5・3√5・√{12} のような、計算の残っていない形だけ */
  const ok = /^(\d+(\.\d+)?)?(√(\d+|\{\d+\}))?$/.test(src) && src !== '';
  return lenOf(r, ok ? src.replace(/√(\d+)/, '√{$1}') : undefined);
}
/** 有理数の長さだけ（√ はだめ） */
export function ratOf(l: Len, name: string): Rat {
  if (l.v.length > 1 || (l.v.length === 1 && l.v[0].n !== 1)) throw new UserError(`${name}は、√ の無い数で入れてください`);
  return l.v.length ? l.v[0].c : Q(0);
}
export const isRat = (l: Len): boolean => l.v.length === 1 && l.v[0].n === 1;
export const num = (n: number | Rat): Len => lenOf(typeof n === 'number' ? Q(n) : n);
export const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));
export const clamp = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
/** 割り算をふくむ記法の、計算ずみの形 */
export const fin = (src: string): Len => {
  const s = finalMx(src);
  return { v: radOfSrc(src), s };
};
export const radOfSrc = (s: string): Rad => rRad(nodesOf(s), '数');

/* ---- 図をおぼえておく ---- */

/** 辺ごとの指定を重ねる。AB と BA は同じ辺なので、あとのほうだけ残す */
function over<T>(a: Record<string, T> = {}, b: Record<string, T> = {}): Record<string, T> {
  const now = new Set(Object.keys(b).map(key));
  return { ...Object.fromEntries(Object.entries(a).filter(([s]) => !now.has(key(s)))), ...b };
}
/** 問題の図。set で、これからずっと残る変化、at で、その1枚だけの変化 */
export class Fig {
  g: Geo;
  look: Look;
  constructor(g: Geo, look: Look) {
    this.g = g;
    this.look = look;
  }
  mix(p: Look): Look {
    const a = this.look;
    return { ...a, ...p, labs: over(a.labs, p.labs), more: [...(a.more ?? []), ...(p.more ?? [])], help: [...new Set([...(a.help ?? []), ...(p.help ?? [])])], angs: [...(a.angs ?? []).filter((x) => !p.angs?.some((y) => y.a === x.a)), ...(p.angs ?? [])], tick: over(a.tick, p.tick) };
  }
  set(p: Look): Scene {
    this.look = this.mix(p);
    return draw(this.g, this.look);
  }
  at(p: Look): Scene {
    return draw(this.g, this.mix(p));
  }
}
const lab = (l: string | LabS | null | undefined): Partial<LabS> => (!l ? {} : typeof l === 'string' ? { v: l } : l);

export interface TriOpt {
  legs: readonly [string, string];
  hyp: string;
  /** わかっている辺の長さ */
  v: Record<string, Len>;
  /** 式の中での、辺の名前（省くと、点の名前のまま） */
  name?: Record<string, string>;
  label?: string;
  goal?: string;
  desc?: string;
  why?: Why | null;
  quiz?: boolean;
  /** 抜き出さずに、もとの図のまま見せる */
  whole?: boolean;
}
/** 図の中の直角三角形を抜き出して、三平方の定理で残りの辺を求める。求めた長さは、図に書きこまれて残る */
export function tri(b: Builder, f: Fig, o: TriOpt): Len {
  const all = [...o.legs, o.hyp];
  const un = all.find((s) => !o.v[s])!;
  const nm = (s: string): string => o.name?.[s] ?? s;
  const side = (s: string): { n: string; v?: Len } => ({ n: nm(s), ...(o.v[s] ? { v: o.v[s] } : {}) });
  const base: Look = { tri: [o.legs[0], o.legs[1], o.hyp], focus: !o.whole, dim: true };
  const show = (m: Record<string, string>, hot?: string): Scene =>
    f.at({ ...base, labs: Object.fromEntries(all.map((s) => [s, { v: m[s], ...(s === hot ? { hot: true } : {}) }])) });
  const known = (sq: boolean): Record<string, string> =>
    Object.fromEntries(
      all
        .filter((s) => s !== un)
        .map((s) => {
          const l = o.v[s].s,
            q = `${powMx(l)}=${sq2(o.v[s])}`;
          return [s, sq && !q.includes('[') && mWidth(mx(q)) < 5.4 ? q : l];
        }),
    );
  const u0 = o.name?.[un] ?? '?';
  const x = pythag(b, {
    legs: [side(o.legs[0]), side(o.legs[1])],
    hyp: side(o.hyp),
    fold: true,
    label: o.label,
    goal: o.goal,
    desc: o.desc,
    ...(o.quiz === false ? { quiz: false } : {}),
    ...(o.why !== undefined ? { why: o.why } : {}),
    fig: (st, now) => {
      if (st === 'set' || st === 'move') return show({ ...known(false), [un]: u0 });
      if (st === 'square') return show({ ...known(true), [un]: u0 });
      if (st === 'sum') return show({ ...known(false), [un]: u0 === '?' ? '?' : powMx(u0) });
      if (st === 'root') return show({ ...known(false), [un]: mWidth(mx(now)) < 5.4 ? now : u0 });
      return show({ ...known(false), [un]: now }, un);
    },
  });
  f.look = f.mix({ labs: { [un]: { ...lab(f.look.labs?.[un]), v: x.s, pen: undefined } } });
  return x;
}
const sq2 = (l: Len): string => nMx(sqOf(l), /\./.test(l.s));

export interface SpOpt {
  t: '45' | '30';
  /** [直角をはさむ辺, もう1つ, 斜辺]。30 のときは [1 の辺, √3 の辺, 斜辺] */
  sides: readonly [string, string, string];
  known: string;
  v: Len;
  want: string;
  name?: Record<string, string>;
  label?: string;
  goal?: string;
  desc?: string;
  why?: Why | null;
  whole?: boolean;
  quiz?: boolean;
}
/** 特別な直角三角形を抜き出して、比で残りの辺を求める */
export function ratio(b: Builder, f: Fig, o: SpOpt): Len {
  const parts: Part[] = o.t === '45' ? ['1', '1', '√2'] : ['1', '√3', '2'];
  const part = (s: string): Part => parts[o.sides.indexOf(s)];
  const nm = (s: string): string => o.name?.[s] ?? s;
  const pmx = (p: Part): string => (p === '√2' ? '√{2}' : p === '√3' ? '√{3}' : p);
  const pens = o.t === '45' ? (['a', 'a', 'b'] as const) : (['a', 'c', 'b'] as const);
  const show = (v: string, hot?: boolean, r?: boolean): Scene =>
    f.at({
      tri: o.sides,
      pens,
      focus: !o.whole,
      dim: true,
      labs: Object.fromEntries(
        o.sides.map((s) => {
          const cur = lab(f.look.labs?.[s]).v;
          const base = s === o.known ? o.v.s : s === o.want ? v : cur && !/^[a-z?]/.test(cur) ? cur : '';
          /* 比の数を、長さのうしろに（ ）で書きそえる */
          const t = r ? `${base}${base ? '" "' : ''}#g{(${pmx(part(s))})}` : base;
          return [s, t ? { v: t, ...(hot && s === o.want ? { hot: true } : {}) } : null];
        }),
      ),
    });
  const u0 = o.name?.[o.want] ?? '?';
  const x = special(b, {
    t: o.t,
    known: { n: nm(o.known), part: part(o.known), v: o.v },
    want: { n: nm(o.want), part: part(o.want) },
    label: o.label,
    goal: o.goal,
    desc: o.desc,
    ...(o.quiz === false ? { quiz: false } : {}),
    ...(o.why !== undefined ? { why: o.why } : {}),
    fig: (st, now) => (st === 'done' ? show(now, true) : show(u0, false, true)),
  });
  f.look = f.mix({ labs: { [o.want]: { ...lab(f.look.labs?.[o.want]), v: x.s, pen: undefined } } });
  return x;
}

/* ---- 式を立てて計算する手（面積など） ---- */

export interface CalcOpt {
  label: string;
  goal: string;
  /** まとまりの説明（省くと「計算すると…」） */
  desc?: string;
  /** はじめの行の説明 */
  first: string;
  /** 問い。省くと「式は、どれ？」。ng は、まちがいの式（記法）と一言。値になおして出す */
  q?: string;
  ng?: readonly (readonly [string, string] | null | false)[];
  /** 式そのものを、えらばせる（値にしない） */
  asForm?: boolean;
  fig?: Scene;
  done?: Scene;
  why?: Why;
  /** 左辺（'\\S' など）。書くと、S=… の形にする */
  left?: string;
  line?: (m: string, first: boolean) => Line;
}
export function calcG(b: Builder, src: string, o: CalcOpt): Len {
  const ans = fin(src);
  const ng = (o.ng ?? []).flatMap((x): Ng[] => {
    if (!x) return [];
    return [[M(o.asForm ? x[0] : fin(x[0]).s), x[1]]];
  });
  b.group({ label: o.label, goal: o.goal, desc: o.desc ?? `計算すると、${M(ans.s)}`, quiz: ng.length ? chooseVal(o.q ?? 'どの式で求められる？', M(o.asForm ? src : ans.s), ng) : undefined });
  const r = new RootCalc(b, src, { fold: true, line: o.line ?? ((m, first) => (first ? calc0(m) : calc(m))), ...(o.done ? { fig: (now: string): Scene => (now === ans.s ? o.done! : (o.fig ?? b.figure!)) } : {}) });
  const one = ans.s === src;
  b.step(r.line(true), { label: '式を立てる', desc: o.first, fresh: true, ...(one && o.done ? { fig: o.done } : o.fig ? { fig: o.fig } : {}), ...(o.why ? { why: o.why } : {}) });
  r.run();
  return ans;
}
export const names = pts;
/** 三角形ができる（まっすぐにならない）か */
export const canTri = (a: number, b: number, c: number): boolean => a + b > c + 1e-9 && b + c > a + 1e-9 && c + a > b + 1e-9;
/** 数のおよその値を、小数第1位まで */
export const about = (x: number): string => (near(x, Math.round(x)) ? `${Math.round(x)}` : (Math.round(x * 10) / 10).toString());
/** 文の中に書く値。きりのよい数はそのまま、そうでなければ「およそ 3.6」 */
export const ap = (x: number, ...vs: number[]): string => {
  const at = (v: number, d: number): number => Math.round(v * 10 ** d) / 10 ** d;
  let d = 1;
  /* くらべる相手（vs）と同じ数に見えてしまうときや、0 に見えるときは、けたをふやす */
  while (d < 3 && (at(x, d) === 0 || vs.some((v) => !near(v, x) && at(v, d) === at(x, d)))) d++;
  return near(x, at(x, d)) ? M(String(at(x, d))) : `およそ $${at(x, d)}$`;
};
/** およその数どうしの計算を見せるときの、丸めた数。小さい数は、けたを多く残す */
export const cut = (x: number): number => {
  const d = Math.abs(x) >= 1 ? 1 : 2;
  return Math.round(x * 10 ** d) / 10 ** d;
};
/** 丸めた数の計算の、はしたの誤差（18.8−15.6=3.2000000000000006 など）を消す */
export const tidy = (x: number): string => String(Math.round(x * 1000) / 1000);
/** π のついた数。分数のときは、教科書と同じに、分子に π を書く（9π/2） */
export const piMx = (c: Rat): string => (c.d === 1 ? coefMx(c, 'π') : `${c.n < 0 ? '-' : ''}[${coefMx(Q(Math.abs(c.n)), 'π')}/${c.d}]`);
