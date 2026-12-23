/* 型「連立方程式」：①と②を打って、加減法か代入法で解く。解く手そのものは src/kit/simul.ts、図は tiles.ts。画面には依存しない。 */
import { Q1, qabs, qeq, qneg } from '../../core/rational.ts';
import type { Scene } from '../../figure/scene.ts';
import { plainMx, termMx, term1, type Item } from '../../kit/algebra.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, type Line } from '../../kit/line.ts';
import type { Simul, SimEq, SimulMethod } from '../../kit/simul.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { rOpt, vals, type Vals } from '../../kit/vals.ts';
import { grid } from '../../math/m.ts';
import { monoDeg, monoKey } from '../../math/poly.ts';
import { nMx } from '../../math/num.ts';
import { eqField, pt, readPair, type Sub } from './base.ts';
import { startView, tilesFor, TileFig, type SimulTiles } from './tiles.ts';

/* ---- ほかの型でも使うもの ---- */

/** 教科書と同じ、中かっこでまとめた形。番号は右に書く。brace が false なら、かっこをつけない（あとからつけ足す条件の式など） */
export function braceLine(es: readonly SimEq[], brace: boolean = true): Line {
  return ctr(grid(es.map((e) => [plainMx(e.L), '=', plainMx(e.R), `#g{"　${e.tag}"}`]), { ...(brace ? { brace: true } : {}), align: 'rcll' }));
}
/** 長すぎないタイトル（共有の文になる） */
export function titleOf(head: string, eqs: readonly string[]): string {
  const t = eqs.map(pt);
  for (const s of [`${head}${t.join('、')}`, `${head}${t[0]} など`]) if ([...s].length <= 44) return s;
  return head.replace(/[：・、\s]+$/, '');
}
export const srcOf = (e: SimEq): string => `${plainMx(e.L)}=${plainMx(e.R)}`;
/** 打っている途中の図 */
export function tilePreview(S: Simul): Scene {
  const v = startView(S);
  return new TileFig(S.vars, S.look, [v]).first(v);
}
/** ax+by=c の形（文字の順番も）か */
export const ready = (e: SimEq, vars: readonly string[]): boolean => {
  const ks = e.L.map((t) => (t.k === 't' && !t.over ? vars.findIndex((v) => monoKey(t.m) === `${v}1`) : -1));
  const whole = [...e.L, ...e.R].every((t) => t.c.d === 1);
  return whole && ks.length > 0 && !ks.includes(-1) && (ks.length === 1 || (ks.length === 2 && ks[0] < ks[1])) && e.R.length === 1 && e.R[0].k === 't' && !monoDeg(e.R[0].m);
};
export const GOT = '2つの式を、どちらも成り立たせる組が分かった';
export const doneGoal = (S: Simul): string => (S.kind === 'one' ? GOT : S.kind === 'none' ? '成り立たせる組が無いことが分かった' : '2つの式が、同じ式だと分かった');

/** 「連立方程式とは」の説明。どの問題でも、はじめの行につける */
export function whySystem(S: Simul): Why {
  const [e1, e2] = S.eqs,
    [v, w] = S.vars;
  if (!S.root) {
    return why('連立方程式を解くって、どういうこと？', `2つの式を、**どちらも成り立たせる** $${v}$ と $${w}$ の組をさがすこと。`, [{ lines: S.lines() }, { text: '組は、いつも1つとは限らない。計算していくと、どうなるかが分かるよ。' }]);
  }
  /* ①だけにあう組と、②だけにあう組を、1つずつ見せる */
  const near = (i: 0 | 1): string | null => {
    const s = S.std[i],
      r = [S.root![v], S.root![w]];
    if (!s[0].n || !s[1].n || r.some((q) => q.d !== 1)) return null;
    for (const d of [1, -1, 2, -2, 3, -3, 4, -4, 5, -5]) {
      const x = r[0].n + d,
        y = (s[2].n / s[2].d - (s[0].n / s[0].d) * x) / (s[1].n / s[1].d);
      if (Math.abs(y - Math.round(y)) < 1e-9 && Math.abs(y) < 100) return `$${v}=${nMx(x)}$、$${w}=${nMx(Math.round(y))}$`;
    }
    return null;
  };
  const a = near(0),
    b = near(1);
  return why(
    '連立方程式を解くって、どういうこと？',
    `2つの式を、**どちらも成り立たせる** $${v}$ と $${w}$ の組をさがすこと。`,
    [
      { lines: S.lines() },
      ...(a ? [{ text: `${e1.tag}だけなら、${a} でもよい。合う組は、ほかにもいくつもある。` }] : []),
      ...(b ? [{ text: `${e2.tag}だけなら、${b} でもよい。` }] : []),
      { text: '2つの式を**どちらも**成り立たせる組は、1つだけ。文字を1つ消して、その組を計算で見つけよう。' },
    ],
  );
}

/* ---- 解き方をえらぶ ---- */

/** 文字 w について、x＝… に変えたときの形（代入法でやると、どうなるか） */
function rewritten(S: Simul, i: 0 | 1, n: 0 | 1): string {
  const s = S.std[i],
    k = s[n],
    o = s[1 - n];
  const top: Item[] = [term1(s[2]), term1(qneg(o), { [S.vars[1 - n]]: 1 })];
  if (qeq(k, Q1)) return `${S.vars[n]}=${plainMx(top)}`;
  if (qeq(k, qneg(Q1))) return `${S.vars[n]}=${plainMx([term1(qneg(s[2])), term1(o, { [S.vars[1 - n]]: 1 })])}`;
  return `${S.vars[n]}=[${plainMx(top)}/${nMx(k)}]`;
}
/** 代入法の形を、加減法のためにならべかえた形 */
const lined = (S: Simul, i: 0 | 1): string => `${plainMx([term1(S.std[i][0], { [S.vars[0]]: 1 }), term1(S.std[i][1], { [S.vars[1]]: 1 })])}=${nMx(S.std[i][2])}`;

/** おまかせのとき、はじめに「どちらの解き方が合うか」を見る手を足す。かっこ・分数などがある式は、整えてから決めるので出さない */
export function addWay(b: Builder, S: Simul, T: SimulTiles): void {
  if (S.std.some((s) => s[0].n === 0 || s[1].n === 0)) return;
  const d = S.direct();
  const Q = 'どちらの解き方のほうが、計算が少ない？';
  const RULE = '$y=$… や $x=$… の形の式があれば、**代入法**。どちらも $ax+by=c$ の形なら、**加減法**。';
  const WARN = 'どちらの方法で解いても、解は同じ。まよったら、自分がやりやすいほうでよいよ。';
  const TITLE = '加減法と代入法は、どう使い分けるの？';
  if (d) {
    const e = S.eqs[d.i],
      f = S.eqs[d.i ? 0 : 1];
    const flip = !(e.L.length === 1 && e.L[0].k === 't' && monoKey(e.L[0].m) === `${d.w}1`);
    const [me, it] = flip ? [e.R, e.L] : [e.L, e.R];
    const head = plainMx(me);
    b.add(S.lines(me.map((t) => t.id)), {
      label: '解き方をえらぶ',
      goal: '式の形を見て、解き方を決める',
      desc: `${e.tag}が $${head}=$… の形。$${head}$ を**そのまま置きかえられる**から、代入法で解く`,
      fig: T.tiles.next({ ...startView(S), ring: me.map((t) => t.id) }).fig,
      quiz: choose(Q, `代入法。${f.tag}の $${d.w}$ に、$${plainMx(it)}$ を入れる`, [
        [`加減法。まず、${e.tag}を $${lined(S, d.i)}$ にならべかえる`, 'できるけれど、ならべかえる手が1つふえるよ。いまの形を、そのまま使えないかな'],
        [`$${S.vars[0]}$ に、いろいろな数を入れてためす`, '合う数が、いつも見つかるとは限らないよ。計算で求めよう'],
      ]),
      why: why(
        TITLE,
        RULE,
        [
          { lines: S.lines(me.map((t) => t.id)), note: `${e.tag}は、もう $${head}=$… の形。入れるだけで、$${d.w}$ が消える` },
          { lines: ctr(lined(S, d.i)), note: '加減法でやるなら、先にこの形へならべかえることになる。手が1つふえるよ' },
        ],
        WARN,
      ),
    });
    return;
  }
  if (!S.eqs.every((e) => ready(e, S.vars))) return;
  const same = ([0, 1] as const).filter((n) => qeq(qabs(S.std[0][n]), qabs(S.std[1][n])));
  /* 係数が 1 の文字があると、代入法でも手間は同じくらい。そのときは、問いにしない */
  const one = S.std.some((s) => [0, 1].some((n) => qeq(qabs(s[n]), Q1)));
  const i: 0 | 1 = one && !S.std[0].slice(0, 2).some((q) => qeq(qabs(q), Q1)) ? 1 : 0;
  const n: 0 | 1 = qeq(qabs(S.std[i][0]), Q1) || !qeq(qabs(S.std[i][1]), Q1) ? 0 : 1;
  const sub = rewritten(S, i, n);
  const what = same.length ? `$${S.vars[same[0]]}$ の係数が、もうそろっている。` : '';
  const quiz: Quiz[] | undefined =
    one && !same.length
      ? undefined
      : choose(Q, same.length ? '加減法。2つの式をたすか、ひくだけで、文字が1つ消える' : '加減法。係数をそろえて、文字を1つ消す', [
          [`代入法。まず、${S.eqs[i].tag}を $${sub}$ に変える`, one ? 'できるけれど、式の形を変える手がふえるよ。係数をよく見よう' : 'できるけれど、分数が出てきて、計算が大変になるよ'],
          [`$${S.vars[0]}$ に、いろいろな数を入れてためす`, '合う数が、いつも見つかるとは限らないよ。計算で求めよう'],
        ]);
  b.add(S.lines(), {
    label: '解き方をえらぶ',
    goal: '式の形を見て、解き方を決める',
    desc: `${what}どちらも $${S.vars[0]}$ の項・$${S.vars[1]}$ の項・数の順に**たてにそろう**から、加減法で解く`,
    ...(quiz ? { quiz } : {}),
    why: why(
      TITLE,
      RULE,
      [
        { lines: S.lines(), note: 'どちらも $ax+by=c$ の形。たてにならべて、すぐに計算できる' },
        { lines: ctr(sub), note: one ? `代入法でやるなら、先に${S.eqs[i].tag}をこの形に変えて、もう一方に入れる。この問題なら、どちらでも同じくらいの手間だよ` : `代入法でやるなら、先に${S.eqs[i].tag}をこの形に変えることになる。分数が出てきて、計算が大変` },
      ],
      WARN,
    ),
  });
}

/* ---- 型 ---- */

export interface SysP {
  S: Simul;
  how: SimulMethod;
}
/** はじめの行の説明 */
function opening(S: Simul): string {
  const all = S.eqs.flatMap((e) => [...e.L, ...e.R]);
  const frac = all.some((t) => t.c.d !== 1 && !t.dec) || all.some((t) => t.k === 'g' && t.over);
  const dec = all.some((t) => t.dec || (t.k === 'g' && t.ts.some((u) => u.dec)));
  const paren = all.some((t) => t.k === 'g' && !t.over);
  const kinds = [paren ? 'かっこ' : '', frac ? '分数' : '', dec ? '小数' : ''].filter(Boolean);
  if (kinds.length) return `${kinds.join('と')}がある連立方程式。**先に式を整えて**から、文字を1つ消す`;
  const d = S.direct();
  if (d) return `${S.eqs[d.i].tag}は $${termMx(term1(d.c, { [d.w]: 1 }))}=$… の形。どちらの式も成り立たせる $${S.vars[0]}$ と $${S.vars[1]}$ の組をさがす`;
  if (!S.eqs.every((e) => ready(e, S.vars))) return '項のならび方が、2つの式でそろっていない。**先に式を整えて**から、文字を1つ消す';
  return `分からない文字が2つ、式も2つ。**どちらの式も成り立たせる** $${S.vars[0]}$ と $${S.vars[1]}$ の組をさがす`;
}

export const sys: Sub<SysP> = {
  kind: {
    k: 'sys',
    name: '連立方程式',
    group: '連立方程式を解く',
    sub: '①と②を打って解く',
    form: '① {0}\n② {1}\n解き方は {a}',
    f: [eqField('①の式'), eqField('②の式')],
    o: [
      {
        name: '解き方',
        items: [
          { v: 'auto', t: 'おまかせ' },
          { v: 'add', t: '加減法' },
          { v: 'sub', t: '代入法' },
        ],
      },
    ],
    ex: [
      vals('sys', ['3x+2y=16', 'x+2y=8'], ['add']),
      vals('sys', ['2x+3y=12', '5x-3y=9'], ['auto']),
      vals('sys', ['y=2x-3', '3x+2y=8'], ['auto']),
      vals('sys', ['2x+5y=1', '3x-4y=13'], ['add']),
      vals('sys', ['3(x-2)+2y=5', 'x+y=5'], ['auto']),
      vals('sys', ['[x/2]+[y/3]=3', 'x-y=1'], ['auto']),
      vals('sys', ['0.3x+0.2y=1.3', 'x-2y=-1'], ['auto']),
      vals('sys', ['2x+y=4', '4x+2y=5'], ['add']),
    ],
    note: 'かっこ・分数・小数も、そのまま打てるよ。$2x+y=x-y+6$ のように、両辺に文字があってもよい。',
    preview: (v) => tilePreview(readPair(v)),
  },
  read: (v: Vals) => {
    const S = readPair(v),
      how = rOpt(v, 0, ['auto', 'add', 'sub'] as const);
    return { S, how };
  },
  text: ({ S }) => titleOf('連立方程式：', S.eqs.map(srcOf)),
  ask: ({ S, how }) => ({ text: how === 'add' ? '次の連立方程式を、**加減法**で解こう。' : how === 'sub' ? '次の連立方程式を、**代入法**で解こう。' : '次の連立方程式を解こう。', lines: [braceLine(S.eqs)] }),
  start: ({ S }) => `${S.vars[0]} と ${S.vars[1]} の値の組を求める`,
  solve: ({ S, how }) => {
    const b = steps();
    const T = tilesFor(S, { method: how });
    b.start(S.lines(), { label: '問題', goal: `2つの式を成り立たせる ${S.vars[0]} と ${S.vars[1]} を求める`, desc: opening(S), fig: T.start, why: whySystem(S) });
    if (how === 'auto') addWay(b, S, T);
    S.solve(b, { method: how, fig: T.fig });
    return b.done({ answer: S.answer(), check: S.check(), doneGoal: doneGoal(S) });
  },
};
