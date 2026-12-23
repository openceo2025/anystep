/* 「式を計算する」型。ほかの型（2つの式の和と差・代入・逆算）も、計算の部分は、ここの道具を使う。画面には依存しない。 */
import { UserError, type EdNode } from '../../core/step.ts';
import { lookOf } from '../../kit/algebra.ts';
import { steps, type Builder } from '../../kit/build.ts';
import { pickEnv, type Env } from '../../kit/fracexp.ts';
import { calc0, lineMinWidth } from '../../kit/line.ts';
import { MAX_EM } from '../../kit/lint.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rExpr } from '../../kit/vals.ts';
import { evalQ, varsOf, type E } from '../../math/ast.ts';
import { mWidth, mx } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { Calc, type Opening, type Result } from './engine.ts';
import { NoFig, Stage, TooWide } from './stage.ts';
import { SIZES } from './tiles.ts';
import { checkSum, each, hasLike, sumMx, sumOf, type Sum } from './tree.ts';
import { whyInner } from './whys.ts';

const err = (m: string): UserError => new UserError(m);
const LETTERS = 'abcdefghijklmnopqrstuvwxyz';

/* ---- 読む ---- */

/** 文字式を1つ読む（1次まで）。読めない・この単元で習わない式は、画面に出せる文で断る */
export function readExpr(a: readonly EdNode[], name: string, o: { num?: boolean } = {}): E {
  const e = rExpr(a, name, { vars: LETTERS });
  const vs = varsOf(e);
  if (!vs.length && !o.num) throw err(`${name}に、文字がありません。x や a などの文字をふくむ式を入れてください`);
  if (vs.length > 3) throw err(`${name}の文字が多すぎます。文字は3種類までにしてください`);
  const s = sumOf(e, name);
  checkSum(s);
  if (mWidth(mx(sumMx(s, null))) > 21 || lineMinWidth(calc0(sumMx(s, lookOf(vs)))) > MAX_EM) throw err(`${name}が長すぎます。2つに分けて入れてください`);
  return e;
}

/* ---- 図の大きさをえらぶ ---- */

/** いちばん大きいタイルから順に試す。タイルにできない式・入りきらない式は、none で解く（省くと、図なし） */
export function withStage(vars: readonly string[], f: (st: Stage | null) => KitSolution, none: () => KitSolution = () => f(null)): KitSolution {
  for (const z of SIZES) {
    try {
      const st = new Stage(z, vars);
      const r = f(st);
      st.finish();
      return r;
    } catch (x) {
      if (x instanceof TooWide) continue;
      if (x instanceof NoFig) break;
      throw x;
    }
  }
  return none();
}

/* ---- たしかめ ---- */

/** 式の中の文字に、数を入れた形：'[5x-10/12]' で x=2 → '[5×2-10/12]' */
export function substMx(s: string, env: Env): string {
  let out = '';
  for (const ch of s) {
    const v = /[a-z]/.test(ch) ? env[ch] : undefined;
    if (!v) {
      out += ch;
      continue;
    }
    const w = v.n < 0 ? `(${nMx(v)})` : nMx(v);
    out += (/[0-9\])]$/.test(out) ? '×' : '') + w;
  }
  return out;
}
/** たしかめの1行：「もとの式：2(3×2−1)−3(2−4)＝16」。長いときは ＝ のうしろで折れるようにし、それでも幅 320 の画面に入らない式は、値だけを書く */
export function valueLine(name: string, sub: string, v: string): string {
  const w = (s: string): number => mWidth(mx(s));
  if (sub === v) return `${name}：$${v}$`;
  return w(`${sub}=${v}`) < 14.5 ? `${name}：$${sub}=${v}$` : w(`${sub}=`) < 14.5 ? `${name}：$${sub}=$ $${v}$` : `${name}の値は $${v}$`;
}
/** たしかめで、文字に入れる数。式の値が整数で、0 でないものを先にさがす（0 どうしだと、まちがいに気づきにくい） */
export function niceEnv(vars: readonly string[], e: E): ReturnType<typeof pickEnv> {
  const f = (env: Env): ReturnType<typeof evalQ> => evalQ(e, env);
  return pickEnv(vars, f, (v) => v.d === 1 && v.n !== 0) ?? pickEnv(vars, f, (v) => v.d === 1) ?? pickEnv(vars, f);
}
/** 文字に同じ数を入れて、もとの式と答えの値をくらべる文 */
export function checkText(e: E, vars: readonly string[], ans: string): string {
  const r = niceEnv(vars, e);
  if (!r) return `答えは $${ans}$。もう一度、符号を見直そう`;
  const sub = substMx(ans, r.env),
    v = nMx(r.v);
  if (sub === ans) return `${r.text} を入れてみると、もとの式の値は $${v}$。どんな数を入れても、いつも $${ans}$ になる！`;
  return `${r.text} を入れて、くらべよう。\n${valueLine('もとの式', substMx(sumMx(sumOf(e), null), r.env), v)}\n${valueLine('答え', sub, v)}\nどちらも $${v}$ で、同じ！`;
}

/* ---- 解く ---- */

export interface PCalc {
  k: 'calc';
  /** 打ったとおりの式（記法） */
  s: string;
  e: E;
  vars: string[];
}
export function readCalc(a: readonly EdNode[], s: string): PCalc {
  const e = readExpr(a, '式');
  const t = sumOf(e);
  if (t.a.length === 1 && t.a[0].k === 't' && t.a[0].raw === undefined) throw err('項が1つだけで、計算する所がありません。3x＋2x や 2(x＋3) のように入れてください');
  return { k: 'calc', s, e, vars: varsOf(e).sort() };
}
/** はじめの行の説明：まず何を見るか */
export function firstLook(s: Sum): { desc: string; goal: string; why?: Why } {
  let par = false,
    one = false,
    frac = false,
    prod = false,
    nest = '';
  each(s, (n) => {
    if (n.k !== 'p') return;
    for (const f of n.fs) {
      if (f.k === 'g') {
        if (f.a.a.some((x) => x.k === 'p' && x.fs.some((q) => q.k === 'g'))) nest ||= sumMx({ a: [f.a.a.find((x) => x.k === 'p')!] }, null);
        par = true;
      } else if (f.k === 'f') frac = true;
      else if (f.par && n.fs.length === 1) one = true;
    }
    if (n.fs.length > 1 && n.fs.every((f) => f.k === 'n')) prod = true;
  });
  if (nest) return { desc: 'かっこの中に、かっこがある。**内側から**順にはずしていこう', goal: '内側のかっこから、順にはずす', why: whyInner(sumMx(s, null), nest) };
  if (frac) return { desc: '分数の線は、分子を**ひとまとまり**にしている。（ ）があるつもりで見よう', goal: '分数を計算して、いちばん簡単な式にする' };
  if (par) return { desc: 'まず、**かっこの前（うしろ）**を見よう。$+$ か、$-$ か、数か', goal: 'かっこをはずして、いちばん簡単な式にする' };
  if (prod) return { desc: '$×$ や $÷$ でつながった部分を、先に計算しよう', goal: 'かけ算・わり算をして、いちばん簡単な式にする' };
  if (one) return { desc: '項が1つだけのかっこがある。**前の符号**を見て、はずそう', goal: 'かっこをはずして、同じ文字の項をまとめる' };
  if (hasLike(s.a)) return { desc: '色が同じ項は、**同じ種類の項**。符号といっしょに見よう', goal: '同じ文字の項を、1つにまとめる' };
  return { desc: '項の種類を、1つずつ見ていこう', goal: 'まとめられる項があるか、調べる' };
}
export function solveCalc(p: PCalc): KitSolution {
  let opening: Opening = null;
  const go = (stage: Stage | null, pic: Opening = null): KitSolution => {
    const b = steps();
    const c = new Calc(b, sumOf(p.e), { stage, vars: p.vars, pic });
    c.start({ label: '問題の式', ...firstLook(c.root) });
    const r = c.run();
    opening = c.opening;
    return finish(b, r, checkText(p.e, p.vars, r.mx));
  };
  /* タイルにできない分数・小数の式は、1回解いてみて、はじめの手に合う図をえらぶ */
  return withStage(p.vars, go, () => {
    const plain = go(null);
    return opening ? go(null, opening) : plain;
  });
}
export function finish(b: Builder, r: Result, check: string): KitSolution {
  const both = r.split !== r.mx;
  return b.done({
    answer: both ? `$${r.mx}$\n（$${r.split}$ でもよい）` : `$${r.mx}$`,
    check,
    doneGoal: 'これ以上まとめられない形になった！',
  });
}
