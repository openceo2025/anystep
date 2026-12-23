/* 円の外の点 P からひいた2本の直線と角。
 * 円の中で交わる弦（same）は「外角＝2つの円周角の和」。外で交わるときは、P の角が2つの円周角の差になる。
 * 公式としておぼえさせずに、「同じ弧の円周角 → 三角形 PAD の外角」の2手で出す。 */
import { meet } from '../../figure/geom.ts';
import { G_CEN, UserError, dg, niceAng, num, numField, qadd, qsub, rAng, rest, tx, type Rat, type Sub } from './base.ts';
import { GOT, X } from './cen.ts';
import { choose, rOpt, steps, until, vals } from './kitx.ts';
import { Chase, H, askFig, polar, ring, type AngJob, type P2 } from './ring.ts';
import { whyExt, whySame } from './whys.ts';

const ASKS = ['p', 'a', 'b'] as const;
type AskO = (typeof ASKS)[number];
interface OutP {
  /** ∠BAD（遠いほうの弧 BD の円周角）・∠ABC（近いほうの弧 AC の円周角） */
  a: Rat;
  b: Rat;
  w: AskO;
}
/** 求める角ごとの、分かっている2つの角 */
const GIVEN: Record<AskO, readonly [string, string]> = { p: ['∠BAD', '∠ABC'], a: ['∠P', '∠ABC'], b: ['∠P', '∠BAD'] };
const ASK_T: Record<AskO, string> = { p: '∠P', a: '∠BAD', b: '∠ABC' };
/** 図の中での角の名前（まん中が頂点） */
const KEY: Record<string, string> = { '∠P': 'APC', '∠BAD': 'BAD', '∠ABC': 'ABC' };
const pOf = (p: OutP): Rat => qsub(p.a, p.b);
const given = (p: OutP): readonly [Rat, Rat] => (p.w === 'p' ? [p.a, p.b] : p.w === 'a' ? [pOf(p), p.b] : [pOf(p), p.a]);

/** 図の置き方。円の半径は、P までのきょりに合わせて決める（P が遠いほど、円を小さくする） */
function place(p: OutP): { R: number; c: P2; at: Record<string, number>; P: P2 } {
  const a = num(p.a),
    b = num(p.b);
  /* 上下が対称だと「AD＝CB」のような、問題に無い条件があるように見えるので、少し回しておく */
  const at = { A: 180 - b - 4, C: 180 + b - 4, B: a + 5, D: 5 - a };
  const u = (k: keyof typeof at): P2 => polar([0, 0], 1, at[k]);
  const q = meet(u('A'), u('B'), u('C'), u('D'))!;
  const R = Math.min(90, 282 / (1 - q[0]));
  const c: P2 = [312 - R, H / 2];
  return { R, c, at, P: [c[0] + q[0] * R, c[1] + q[1] * R] };
}
const job = (p: OutP): AngJob => {
  const { R, c, at, P } = place(p);
  const g = ring(at, 'PB PD AD CB', { alt: '円の外の点 P からひいた2本の直線が、円とそれぞれ A と B、C と D で交わる図。A と D、C と B が結んである', R, c, more: { P } });
  g.names = g.names.map((n) => (n.v === 'P' ? { ...n, from: c } : n));
  const [q, r] = given(p);
  return { g, x: KEY[ASK_T[p.w]], given: [[KEY[GIVEN[p.w][0]], q], [KEY[GIVEN[p.w][1]], r]] };
};

export const outer: Sub<OutP> = {
  kind: {
    k: 'outer',
    name: '円の外の点と角',
    group: G_CEN,
    sub: '円の外で交わる2本の直線がつくる角',
    form: '円の外の点 P からひいた2本の直線が、円と\nA、B と C、D で交わる（P に近いほうが A、C）。\n①＝{0}°、②＝{1}° のとき、\n{a} の大きさは？',
    f: [numField('①の角'), numField('②の角')],
    o: [
      {
        name: '求める角',
        items: [
          { v: 'p', t: '∠P（①∠BAD ②∠ABC）' },
          { v: 'a', t: '∠BAD（①∠P ②∠ABC）' },
          { v: 'b', t: '∠ABC（①∠P ②∠BAD）' },
        ],
      },
    ],
    ex: [vals('outer', [65, 25], ['p']), vals('outer', [40, 25], ['a']), vals('outer', [35, 60], ['b'])],
  },
  read(v) {
    const w = rOpt(v, 0, ASKS);
    const [n0, n1] = GIVEN[w];
    const q = rAng(v, 0, n0, 10, 140),
      r = rAng(v, 1, n1, 10, 140);
    if (w === 'p' && num(q) <= num(r)) throw new UserError('∠BAD は、∠ABC より大きくしてください（∠BAD は △PAD の外角で、∠ABC と等しい ∠ADC より大きくなるため）');
    if (w === 'b' && num(r) <= num(q)) throw new UserError('∠BAD は、∠P より大きくしてください（∠BAD は △PAD の外角で、∠P より大きくなるため）');
    const p: OutP = w === 'p' ? { a: q, b: r, w } : w === 'a' ? { a: qadd(q, r), b: r, w } : { a: r, b: qsub(r, q), w };
    if (num(p.a) + num(p.b) > 150) throw new UserError('この大きさでは、A と B（C と D）がくっついて、図がつぶれてしまいます。角を、もっと小さくしてください');
    if (num(p.b) < 10) throw new UserError('この大きさでは、∠ABC が 10° より小さくなって、図が見えなくなります。∠P を、もっと小さくしてください');
    if (num(pOf(p)) < 10 || place(p).R < 56) throw new UserError(w === 'p' ? '2つの角のちがいが小さくて、点 P が遠くなりすぎます。∠BAD を、もっと大きくしてください' : '点 P が遠くなりすぎて、図が入りません。∠P を、もっと大きくしてください');
    return p;
  },
  fig: (p, blank) => askFig(job(p), steps(), blank),
  text: (p) => `円の外の点 P：${GIVEN[p.w].map((n, i) => `${n}＝${tx(given(p)[i])}°`).join('、')} のとき ${ASK_T[p.w]}`,
  ask: (p) => ({
    text: `円の外の点 $P$ からひいた2本の直線が、円と点 $A$、$B$ および点 $C$、$D$ で交わっている。\n$${GIVEN[p.w][0]}=${dg(given(p)[0])}$、$${GIVEN[p.w][1]}=${dg(given(p)[1])}$ のとき、$∠x=${ASK_T[p.w]}$ の大きさを求めよう。`,
  }),
  start: () => '∠x の大きさを求める',
  solve(p) {
    const b = steps(),
      j = job(p),
      c = new Chase(b, j.g, j.x),
      P = pOf(p);
    c.start(j.given, '$△PAD$ に、角を集めていこう。$∠BAD$ は、この三角形の **外角** になっている');
    /* 近いほうの弧 AC に対する円周角を、B から D へ（求めるのが ∠ABC なら、D から B へ）移す */
    const move = (K: string, F: string, goal: string): void =>
      c.same(K, F, 'AC', {
        goal,
        lines: [...c.hl('AB CB', c.pen(F)), ...c.hl('AD CD', c.pen(F))],
        quiz: choose(`$∠${K}$ と等しいと言える角は？`, `$∠${F}$`, [
          ['$∠BAD$', `$∠BAD$ の辺は、$B$ と $D$ に届いている。$∠${K}$ の辺が届いているのは、どの2点かな？`],
          ['$∠APC$', '$P$ は、円の周の上の点ではないね。円周角は、頂点が円の周の上にある角だよ'],
        ]),
        why: whySame(p.b),
      });
    const ext = '$∠BAD$ は $△PAD$ の **外角**。となりにない2つの内角 $∠P$ と $∠ADC$ の和になる';
    /* 外角から、分かっている内角 k をひいて、もう1つの内角 K を出す */
    const back = (K: string, k: string, name: string): void => {
      const known = c.q(k);
      c.minus(K, [k], {
        label: '外角からひく',
        goal: `△PAD の、${name}を求める`,
        desc: `${ext}。だから、$∠BAD$ から $∠${k === 'APC' ? 'P' : k}$ をひく`,
        from: { ex: c.v('BAD'), v: p.a, key: 'BAD' },
        tri: 'PAD',
        why: whyExt(known, qsub(p.a, known), '$∠BAD$', true),
        ng: [
          [`180°-(${dg(p.a)}+${dg(known)})`, rest(p.a, known), '$∠BAD$ は、$△PAD$ の内角ではなく、**外角** だよ'],
          [`${dg(p.a)}+${dg(known)}`, qadd(p.a, known), '$∠BAD$ は、もう2つの内角をたした大きさだよ。そこから、1つをひこう'],
        ],
      });
    };
    if (p.w === 'a') {
      move('ADC', 'ABC', '△PAD に、分かっている角を集める');
      c.plus('BAD', 'APC', 'ADC', { label: '外角を使う', goal: '△PAD の外角を求める', desc: ext, tri: 'PAD', why: whyExt(P, p.b, '$∠x$') });
    } else if (p.w === 'p') {
      move('ADC', 'ABC', '△PAD に、分かっている角を集める');
      back('APC', 'ADC', '残りの角');
    } else {
      back('ADC', 'APC', 'もう1つの角');
      move('ABC', 'ADC', '△PAD で分かった角を、∠x に移す');
    }
    return b.done({
      answer: X(c.q(j.x)),
      check: `$△PCB$ で見ても、外角は $∠BCD=∠P+∠ABC=${dg(P)}+${dg(p.b)}=${dg(p.a)}$。$⌒{BD}$ に対する円周角 $∠BAD$ と、同じ大きさになる。`,
      doneGoal: GOT,
    });
  },
  make: (t) =>
    until(() => {
      const w = t.pick(ASKS),
        b = niceAng(t, 18, 40),
        q = niceAng(t, 22, 50),
        a = b + q;
      /* 2つの角が同じ大きさだと、どちらを使ったのかが分からなくなる */
      if (b === q || a === 90 || a + b > 140) return null;
      const v = vals('outer', w === 'p' ? [a, b] : w === 'a' ? [q, b] : [q, a], [w]);
      try {
        outer.read(v);
        return v;
      } catch {
        return null;
      }
    }),
};
