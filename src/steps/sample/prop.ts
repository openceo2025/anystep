/* 標本調査の、共通の手。
 *   比例式をつくる → 外側どうし・内側どうしをかける → 方程式を解く → がい数にする → 「およそ」をつけて答える
 * 比例式の言葉は、中1の比例式の単元と同じにしてある。 */
import { Q, qadd, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import type { El, Scene } from '../../figure/scene.ts';
import { LinEq, itemsOf } from '../../kit/algebra.ts';
import type { Builder } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import type { Pen } from '../../math/m.ts';
import { fixed, nMx } from '../../math/num.ts';
import { askNum, fourMx, nd, near, num, roundTo, short, type Four } from './base.ts';
import { cards, IN, OUT, sheet } from './figs.ts';
import { WHY_CROSS, whyRound } from './whys.ts';

/** 8けたをこえる数は、式を読む道具にかからないので、数のまま入れる */
const side = (q: Rat): ReturnType<typeof itemsOf> => itemsOf('1').map((t) => ({ ...t, c: q, ...(q.d === 1 ? {} : { dec: true }) }));

export interface PropO {
  /** x : m = c : d の形（x がいつも先頭） */
  p: Four;
  pens: readonly (Pen | null)[];
  /** 「袋の中の赤玉を x 個とする」 */
  sayX: string;
  descX: string;
  desc: string;
  goal: string;
  quiz: Quiz[];
  why: Why;
  /** x をきめたときの図（上の段はいままでのまま、下の段に x の帯） */
  figX: Scene;
  /** 計算の間も出しておく、下の段の帯 */
  bars: El[];
  /** x が求まったときの図 */
  done: (x: string) => Scene;
}
/** 比例式をつくって解く。x の値を返す */
export function solveProp(b: Builder, o: PropO): Rat {
  const [, m, c, d] = o.p as readonly ['x', Rat, Rat, Rat];
  const vs = ['x', nd(m), nd(c), nd(d)];
  const colored = `${o.pens.map((p, i) => `@p${i}{${p ? `#${p}{${vs[i]}}` : vs[i]}}`).join('|')}`.split('|');
  b.group({ label: '比例式をつくる', goal: o.goal, desc: o.desc, quiz: o.quiz });
  b.step(say(o.sayX), { label: 'x をきめる', desc: o.descX, fig: o.figX });
  b.step(ctr(`${colored[0]}:${colored[1]}=${colored[2]}:${colored[3]}`), { label: '2つの比を ＝ でむすぶ', desc: o.desc, why: o.why, fig: sheet([...cards(vs, { pens: o.pens }), ...o.bars], `${vs[0]} 対 ${vs[1]} と、${vs[2]} 対 ${vs[3]} の比のカードと、標本と全体の帯`) });

  /* 外側どうし・内側どうし */
  const A = qmul(m, c);
  const f = (i: number, j: number): string => `${vs[i]}×${vs[j]}`;
  const one = (i: number): string => `@p${i}{#${i === 0 || i === 3 ? OUT : IN}{${vs[i]}}}`;
  const root = qdiv(A, d);
  b.group({
    label: '外側と内側をかける',
    goal: '比例式を、ふつうの方程式になおす',
    desc: `外側の $x$ と $${vs[3]}$、内側の $${vs[1]}$ と $${vs[2]}$ をかけて、＝ でむすぶ`,
    quiz: chooseVal(
      '外側どうし・内側どうしをかけた式は？',
      `$${f(0, 3)}=${f(1, 2)}$`,
      [
        num(c) !== num(d) && [`$${f(0, 2)}=${f(1, 3)}$`, '前の数どうし・後ろの数どうしを、かけているよ。いちばん外の2つ、真ん中の2つを組にしよう'],
        num(m) !== num(d) && [`$${f(0, 1)}=${f(2, 3)}$`, '1つの比の中で、かけているよ。＝ をはさんだ、外側・内側の組を見よう'],
        num(root) !== num(m) + num(c) - num(d) && [`$x+${vs[3]}=${vs[1]}+${vs[2]}$`, '組は合っているけれど、たし算ではなく、かけ算だよ'],
      ],
      '外側どうし、内側どうしの組ができたね',
    ),
  });
  b.step(ctr(`${one(0)}:${one(1)}=${one(2)}:${one(3)}`), {
    label: '外側と内側の組を見る',
    desc: `外側は $x$ と $${vs[3]}$。内側は $${vs[1]}$ と $${vs[2]}$`,
    fig: sheet([...cards(vs, { pair: true }), ...o.bars], '比例式の4つの数のカード。外側どうし、内側どうしが弧で結ばれている'),
  });
  b.step(eq(`${one(0)}×${one(3)}`, `${one(1)}×${one(2)}`), {
    label: '組どうしをかける',
    desc: '外側の積と、内側の積は等しい',
    why: WHY_CROSS,
    fig: sheet([...cards(vs, { pair: true, prod: true }), ...o.bars], `外側の積 x×${vs[3]} と、内側の積 ${vs[1]}×${vs[2]} が等しい`),
  });
  const E = new LinEq([...itemsOf('x').map((t) => ({ ...t, c: d }))], side(A));
  b.step(d.n === 1 && d.d === 1 ? eq('x', nd(A)) : E.line(), {
    label: 'かけ算を計算する',
    desc: `$${f(1, 2)}=${nd(A)}$`,
    fig: d.n === 1 && d.d === 1 ? o.done(near(root)) : sheet([...cards(vs, { pair: true, val: [`${nd(d)}x`, nd(A)] }), ...o.bars], `外側の積 ${nd(d)}x と、内側の積 ${nd(A)} が等しい`),
  });
  if (d.n !== 1 || d.d !== 1) {
    /* 個数を求める問題に「符号のまちがい」は、考えなくても消せてしまう。ひいてしまう・0 の数をまちがえる、にかえる */
    const quiz = chooseVal('この方程式の解は、どれ？', `$x=${nMx(root)}$`, [
      [`$x=${nMx(qsub(A, d))}$`, `$${nd(d)}x$ は、$${nd(d)}×x$ のこと。ひくのではなく、わるよ`],
      root.d === 1 && [`$x=${root.n % 10 === 0 ? root.n / 10 : root.n * 10}$`, `わり算のけた数を、もう一度見よう。$${nd(d)}$ をかけると、$${nd(A)}$ にもどるかな？`],
      [`$x=${nMx(qmul(A, d))}$`, `$${nd(d)}x$ を $x$ だけにするには、$${nd(d)}$ をかける？ それとも、わる？`],
      root.d !== 1 && [`$x=${nMx(qadd(A, d))}$`, `$${nd(d)}x$ は、$${nd(d)}×x$ のこと。たすのではなく、わるよ`],
    ]);
    E.solve(asking(b, quiz), { fold: '方程式を解く', goal: '両辺を、x の前の数でわって、x を求める', fig: (done) => (done ? { fig: o.done(near(root)) } : null) });
  }
  return root;
}
/** 共通の「方程式を解く」手の、問いだけを入れかえる */
function asking(b: Builder, quiz: Quiz[]): Builder {
  const w = Object.create(b) as Builder;
  w.group = (g) => (b.group({ ...g, quiz }), w);
  w.step = (l, s) => (b.step(l, s), w);
  return w;
}

/* ---- がい数 ---- */

export type Round = 'r0' | 'r1' | 'r10' | 'r100';
export const ROUND = {
  name: '答えの書き方',
  items: [
    { v: 'r1', t: '一の位まで' },
    { v: 'r10', t: '十の位まで' },
    { v: 'r100', t: '百の位まで' },
  ],
};
export const PLACE: Record<Round, string> = { r0: '', r1: '一の位まで', r10: '十の位まで', r100: '百の位まで' };
export const unitOf = (r: Round): number => (r === 'r100' ? 100 : r === 'r10' ? 10 : 1);
/** 問題文のおしまいにつける「（十の位までのがい数で）」 */
export const roundAsk = (r: Round, x: Rat): string => (r === 'r10' || r === 'r100' ? `\n四捨五入して、${PLACE[r]}のがい数で答えよう。` : x.d !== 1 ? '\n四捨五入して、一の位までのがい数で答えよう。' : '');

/** がい数にする手。いらなければ、何もしない。答えの数を返す */
export function roundStep(b: Builder, x: Rat, r: Round, u: string, fig?: Scene): number {
  const s = unitOf(r),
    v = roundTo(x, s);
  if (x.d === 1 && x.n % s === 0) return v;
  const plainX = short(x, 3) ? nd(x) : fixed(x, 2);
  const dig = s === 1 ? Math.floor((num(x) * 10) % 10 + 1e-9) : Math.floor(num(x) / (s / 10)) % 10;
  const place = s === 1 ? '小数第一位' : s === 10 ? '一の位' : '十の位';
  const other = v > num(x) ? v - s : v + s;
  b.add(eq('x', String(v), '≒'), {
    label: 'がい数にする',
    goal: `四捨五入して、${PLACE[r] || '一の位まで'}の数にする`,
    desc: `$x${x.d === 1 ? '' : `=${x.n}÷${x.d}`}${short(x, 3) ? '=' : '≒'}${plainX}$。${place}の $${dig}$ を四捨五入する`,
    why: whyRound(short(x, 3) ? plainX : fixed(x, 2), v, s),
    quiz: askNum(`$${plainX}${short(x, 3) ? '' : '…'}$ を${PLACE[r] || '一の位まで'}のがい数にすると？`, v, u, [
      [other, dig >= 5 ? `${place}の数字は、5 以上かな？ 4 以下かな？ 切り上げか、切り捨てかをたしかめよう` : `${place}の数字を見て、切り上げか、切り捨てかを決めよう`],
      s > 1 ? [roundTo(x, 1) % s ? roundTo(x, 1) : null, `まだ、${PLACE[r]}の数になっていないよ`] : [roundTo(x, 10) !== v ? roundTo(x, 10) : null, 'それは、十の位までのがい数だよ'],
      s === 10 ? [roundTo(x, 100) || null, 'それは、百の位までのがい数だよ'] : s === 100 ? [roundTo(x, 10) % 100 ? roundTo(x, 10) : null, 'それは、十の位までのがい数だよ'] : null,
    ]),
    ...(fig ? { fig } : {}),
  });
  return v;
}

/** 百分率。小数第一位までで書ければ「=」、書けなければ「≒」 */
const pc = (q: Rat): string => (short(q, 1) ? `=${nd(q)}` : `≒${fixed(q, 1)}`);
/** たしかめ：全体は標本の何倍か、で確かめる */
export const checkTimes = (N: number, n: number, k: number, x: Rat, v: number, all: string, hit: string, u: string): string => {
  const t = Q(N, n);
  return short(t, 2)
    ? `${all}は、標本の $${N}÷${n}=${nd(t)}$ 倍。${hit}も $${nd(t)}$ 倍すると、$${k}×${nd(t)}=${nd(x)}$ ${u}${x.d === 1 && x.n === v ? 'で合う！' : '。四捨五入した答えと合う！'}`
    : `標本での割合は $${k}÷${n}×100${pc(Q(k * 100, n))}$ %。全体の割合も $${roundTo(x, 1)}÷${N}×100${pc(Q(roundTo(x, 1) * 100, N))}$ % で、${x.d === 1 ? '' : 'だいたい'}同じ！`;
};
export { fourMx };
