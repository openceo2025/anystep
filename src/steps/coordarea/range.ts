/* 線分 AB と交わる直線の、傾きの範囲（rnga）・切片の範囲（rngb）。
 * どちらも「両はしの点を通るとき」を求めて、その間（または外がわ）を答える。 */
import { Q, Q0, Q1, qadd, qdiv, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import { steps, why, type Builder } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { coefMx, nMx, qnum, sMx } from '../../math/num.ts';
import { NUM, O, divBy, alt, ask, askW, axAt, isOn, lnMx, lt, midQ, nP, ptF, rPts, rQ, tPt, through, yAt, type Ln, type Mod, type Pt } from './base.ts';
import { Board, Cx, type Part } from './board.ts';


interface RngP {
  k: 'rnga' | 'rngb';
  /** rnga：切片　rngb：傾き */
  c: Rat;
  A: Pt;
  B: Pt;
}
/** 範囲。ge なら v 以上、le なら v 以下。in は間、out は外がわ */
type Range = { w: 'in'; lo: Rat; hi: Rat } | { w: 'out'; lo: Rat; hi: Rat } | { w: 'ge' | 'le'; v: Rat };
const rMx = (r: Range, v: 'a' | 'b'): string => (r.w === 'in' ? `${nMx(r.lo)}≦${v}≦${nMx(r.hi)}` : r.w === 'out' ? `${v}≦${nMx(r.lo)}"、"${nMx(r.hi)}≦${v}` : r.w === 'ge' ? `${v}≧${nMx(r.v)}` : `${v}≦${nMx(r.v)}`);
/** その点を通るときの傾き */
const slopeTo = (c: Rat, p: Pt): Rat => qdiv(qsub(p[1], c), p[0]);
const lineAt = (t: RngP, v: Rat): Ln => (t.k === 'rnga' ? { a: v, b: t.c } : { a: t.c, b: v });
const valOf = (t: RngP, p: Pt): Rat => (t.k === 'rnga' ? slopeTo(t.c, p) : qsub(p[1], qmul(t.c, p[0])));
function rangeOf(t: RngP): Range {
  const { A, B } = t;
  if (t.k === 'rngb') {
    const [u, v] = [valOf(t, A), valOf(t, B)];
    return lt(u, v) ? { w: 'in', lo: u, hi: v } : { w: 'in', lo: v, hi: u };
  }
  const on = [A, B].find((p) => !p[0].n),
    rest = on === A ? B : A;
  if (on) {
    /* 一方のはしが y 軸の上：その点は、どんな傾きでも通れない */
    const above = lt(t.c, on[1]);
    return { w: above === rest[0].n > 0 ? 'ge' : 'le', v: slopeTo(t.c, rest) };
  }
  const [u, v] = [slopeTo(t.c, A), slopeTo(t.c, B)],
    [lo, hi] = lt(u, v) ? [u, v] : [v, u];
  return { w: A[0].n > 0 === B[0].n > 0 ? 'in' : 'out', lo, hi };
}
const cxOf = (t: RngP): Cx => {
  const bd = new Board([t.A, t.B, O, ...(t.k === 'rnga' ? [[Q0, t.c] as Pt] : [])], { leastY: 8 });
  const cx = new Cx(bd).put('ab', [bd.seg('ab', t.A, t.B, { pen: 'k', w: 3.6 })]);
  if (t.k === 'rnga') cx.put('K', bd.dot('K', [Q0, t.c], { v: `(0," "${nMx(t.c)})`, pen: 'a' }));
  return cx.put('pts', [...bd.dot('A', t.A), ...bd.dot('B', t.B)]);
};
/** 間のいくつかの直線（うすい線で「はばのある範囲」を見せる） */
function fan(cx: Cx, t: RngP, r: Range, o = 0.4): Part[] {
  const xs: Rat[] = [];
  if (r.w === 'in') for (const k of [1, 2, 3, 4]) xs.push(qadd(r.lo, qmul(Q(k, 5), qsub(r.hi, r.lo))));
  else {
    const d = Q(1);
    for (const k of [1, 2, 4]) {
      if (r.w === 'out' || r.w === 'le') xs.push(qsub(r.w === 'out' ? r.lo : r.v, qmul(Q(k), d)));
      if (r.w === 'out' || r.w === 'ge') xs.push(qadd(r.w === 'out' ? r.hi : r.v, qmul(Q(k), d)));
    }
  }
  return xs.flatMap((v, i) => cx.bd.line(`fan${i}`, lineAt(t, v), { pen: 'a', w: 1.4, o, enter: 'fade' }));
}
function whyEnds(t: RngP, cx: Cx, r: Range): Why {
  const { bd } = cx,
    ends = r.w === 'in' || r.w === 'out' ? [r.lo, r.hi] : [r.v];
  const a = t.k === 'rnga',
    w = a ? '傾き' : '切片';
  const out: Rat[] = r.w === 'in' ? [qsub(r.lo, Q1), r.lo, qmul(Q(1, 2), qadd(r.lo, r.hi)), r.hi, qadd(r.hi, Q1)] : [qsub(ends[0], Q1), ends[0], ...(ends.length > 1 ? [qmul(Q(1, 2), qadd(ends[0], ends[1])), ends[1]] : []), qadd(ends[ends.length - 1], Q1)];
  const hit = (v: Rat): boolean => (r.w === 'in' ? !lt(v, r.lo) && !lt(r.hi, v) : r.w === 'out' ? !lt(r.lo, v) || !lt(v, r.hi) : r.w === 'ge' ? !lt(v, r.v) : !lt(r.v, v));
  const f = (v: Rat): Scene => bd.scene(cx.parts(bd.line('mv', lineAt(t, v), { pen: hit(v) ? 'a' : 'g', w: 3 })), `${w}を変えたときの直線。線分 AB と${hit(v) ? '交わる' : '交わらない'}`);
  return why(
    'なぜ、はしの点を調べるの？',
    `直線を少しずつ動かすと、線分 $AB$ と交わりはじめる所・終わる所は、かならず**はしの点 $A$、$B$**。だから、はしを通るときの${w}が、範囲の境目になる。`,
    [{ play: out.map(f), ms: 1000, note: `青い線は、線分 $AB$ と交わっている。灰色の線は、はずれている` }],
    ends.length > 1 ? '片方のはしだけでは、範囲は決まらない。両方のはしを調べよう。' : 'もう片方のはしは $y$ 軸の上にある。ななめの直線では通れないので、境目は1つだけ。',
  );
}
/** はしの点を通るときの値 */
function endHand(b: Builder, cx: Cx, t: RngP, n: 'A' | 'B', first: boolean): Rat {
  const p = n === 'A' ? t.A : t.B,
    { bd } = cx,
    a = t.k === 'rnga',
    v = a ? 'a' : 'b',
    w = a ? '傾き' : '切片',
    pen = n === 'A' ? 'd' : 'e';
  const c = t.c,
    val = valOf(t, p),
    ax = qmul(a ? val : c, p[0]);
  const other = n === 'A' ? t.B : t.A;
  b.group({
    label: `点 ${n} を通るとき`,
    goal: `直線が点 ${n} を通るときの、${w}を求める`,
    desc: `$${nP(n, p)}$ を式に入れると、$${v}=${nMx(val)}$`,
    quiz: ask(`点 ${n} を通るとき、${v} の値は？`, `$${nMx(val)}$`, [
      p[1].n !== 0 && a && [`$${nMx(qdiv(qsub(p[0], c), p[1]))}$`, '$x$ と $y$ を、逆に入れていないかな'],
      !a && [`$${nMx(qsub(p[0], qmul(c, p[1])))}$`, '$x$ と $y$ を、逆に入れていないかな'],
      a && c.n !== 0 && [`$${nMx(qdiv(p[1], p[0]))}$`, `切片の $${nMx(c)}$ をわすれていないかな`],
      !a && [`$${nMx(qadd(p[1], ax))}$`, '移項するときの、符号をたしかめよう'],
      a && c.n !== 0 && [`$${nMx(qdiv(qadd(p[1], c), p[0]))}$`, '移項するときの、符号をたしかめよう'],
      (a ? other[0].n !== 0 : true) && [`$${nMx(valOf(t, other))}$`, `それは、点 $${n === 'A' ? 'B' : 'A'}$ を通るときの値だよ`],
      [`$${nMx(qneg(val))}$`, '符号を、たしかめよう'],
      [`$${nMx(qadd(val, Q1))}$`, '計算を、もう一度たしかめよう'],
    ]),
  });
  const f1 = cx.fig(`点 ${n} を通る直線`, bd.line(`e${n}`, lineAt(t, val), { pen, w: 2.8, hot: true }));
  cx.put(`e${n}`, bd.line(`e${n}`, lineAt(t, val), { pen, w: 2.2 }));
  const rhs = a ? `${coefMx(p[0], 'a')}${c.n ? sMx(c) : ''}` : `${c.n ? axAt(c, p[0]) : '0'}+b`;
  b.step(ctr(`#c{${nMx(p[1])}}=${rhs}`), {
    label: '点の座標を入れる',
    desc: a ? `$y=${lnMx({ a: Q1, b: c }).slice(2).replace(/^x/, 'ax')}$ に、$x=${nMx(p[0])}$、$y=${nMx(p[1])}$ を入れる` : `$y=${coefMx(c, 'x')}+b$ に、$x=${nMx(p[0])}$、$y=${nMx(p[1])}$ を入れる`,
    fig: f1,
    fresh: true,
    ...(first ? { why: why('なぜ、座標を式に入れるの？', `直線が点 $${n}$ を通るとき、$${n}$ の $x$ 座標と $y$ 座標は、**直線の式に合う**。分からない文字は $${v}$ だけなので、値が求められる。`, [{ lines: [ctr(`${nP(n, p)}"を通る"`), ctr(`x=${nMx(p[0])}" のとき "y=${nMx(p[1])}`)], note: 'この2つは、同じ意味' }]) } : {}),
  });
  const need = a && !qeq(p[0], Q1) && c.n !== 0;
  if (need) b.step(ctr(`${coefMx(p[0], 'a')}=${nMx(p[1])}${sMx(qneg(c))}=${nMx(qsub(p[1], c))}`), { label: '移項してまとめる', desc: `$${nMx(c)}$ を移項して、左右を入れかえる。$a$ の項を左に書く`, fresh: true });
  const last = a ? (need ? divBy(p[0]) : c.n ? `$${nMx(c)}$ を移項する` : divBy(p[0])) : ax.n ? `数の項 $${nMx(ax)}$ を移項して、計算する` : '$b$ の値が、そのまま分かる';
  b.step(ctr(a || !ax.n ? `${v}=${nMx(val)}` : `b=${nMx(p[1])}${sMx(qneg(ax))}=${nMx(val)}`), { label: `${w}を求める`, desc: last, fig: cx.fig(`点 ${n} を通る直線の${w}は ${alt(nMx(val))}`), fresh: true });
  return val;
}
function solveRng(t: RngP, goal0: string, line: string): KitSolution {
  const b = steps(),
    cx = cxOf(t),
    { bd } = cx,
    r = rangeOf(t),
    a = t.k === 'rnga',
    v = a ? 'a' : 'b',
    w = a ? '傾き' : '切片';
  b.start([ctr(line), ctr(`${nP('A', t.A)}"、"${nP('B', t.B)}`)], { label: '図を見る', goal: goal0, desc: a ? `この直線は、$a$ がいくつでも点 $(0," "${nMx(t.c)})$ を通る。$a$ が変わると、この点を中心に回る` : `傾きはいつも $${nMx(t.c)}$。$b$ が変わると、同じ向きのまま上下に動く`, fig: cx.fig('線分 AB') });
  const mv = (u: Rat): Part[] => bd.line('mv', lineAt(t, u), { pen: 'a', w: 2.6 });
  void mv;
  const onY = a ? [t.A, t.B].find((p) => !p[0].n) : undefined;
  b.add(ctr(onY ? `"点 "${onY === t.A ? 'B' : 'A'}" を通るとき"` : '"点 "A" を通るとき と 点 "B" を通るとき"'), {
    label: '境目を考える',
    goal: '線分 AB と交わる直線の、境目をさがす',
    desc: onY ? `交わるかどうかの境目は、はしの点を通るとき。点 $${onY === t.A ? 'A' : 'B'}$ は $y$ 軸の上なので、ななめの直線では通れない` : '線分と交わるかどうかの境目は、はしの点 $A$、$B$ を通るとき',
    fig: cx.fig('線分 AB の両はし', bd.dot('A', t.A, { hot: true, pen: 'd' }), bd.dot('B', t.B, { hot: true, pen: 'e' })),
    why: whyEnds(t, cx, r),
    fresh: true,
    quiz: askW(`${v} の範囲を求めるには、何を調べる？`, onY ? '線分のはしの点を通るとき' : '$A$ を通るときと、$B$ を通るとき', [
      ['線分 $AB$ の中点を通るとき', 'まん中を通るときは、まだ交わっている途中。境目はどこかな'],
      ...(onY ? [] : [['$A$ を通るときだけ', 'もう片方のはしも、境目になるよ'] as [string, string]]),
      ['直線 $AB$ と平行になるとき', '平行なら交わらないけれど、交わりはじめる所を知りたいね'],
    ]),
  });
  const vals2: Partial<Record<'A' | 'B', Rat>> = {};
  for (const n of ['A', 'B'] as const) {
    if ((n === 'A' ? t.A : t.B) === onY) continue;
    vals2[n] = endHand(b, cx, t, n, !vals2.A);
  }
  const full = r.w === 'in' ? [r.lo, r.hi] : r.w === 'out' ? [r.hi, qadd(r.hi, Q(6))] : r.w === 'ge' ? [r.v, qadd(r.v, Q(6))] : [r.v, qsub(r.v, Q(6))];
  const end = cx.fig(`${w}が範囲の中にあれば、線分 AB と交わる`, fan(cx, t, r));
  const ok = rMx(r, v);
  const ng: [string, string][] = [];
  if (r.w === 'in')
    ng.push([`$${nMx(r.lo)}<${v}<${nMx(r.hi)}$`, 'はしの点を通るときも、線分と交わっているよ。等号はいるかな'], [`$${v}≦${nMx(r.lo)}"、"${nMx(r.hi)}≦${v}$`, '間の直線を1本ひいて、交わるかを見てみよう'], [`$${v}≧${nMx(r.lo)}$`, 'もう片方のはしも、境目になっているよ']);
  else if (r.w === 'out') ng.push([`$${nMx(r.lo)}≦${v}≦${nMx(r.hi)}$`, `間の${w}の直線を1本ひいてみよう。線分と交わるかな`], [`$${v}<${nMx(r.lo)}"、"${nMx(r.hi)}<${v}$`, 'はしの点を通るときも、線分と交わっているよ'], [`$${v}≧${nMx(r.hi)}$`, '反対の向きにかたむけた直線も、見てみよう']);
  else ng.push([`$${v}${r.w === 'ge' ? '≦' : '≧'}${nMx(r.v)}$`, 'もう少しかたむけた直線をひいて、たしかめよう'], [`$${v}${r.w === 'ge' ? '>' : '<'}${nMx(r.v)}$`, 'はしの点を通るときも、交わっているよ']);
  const sweep = (u: number): Scene => cx.fig(`直線が動く間、線分 AB と交わりつづける`, bd.line('mv', lineAt(t, qadd(full[0], qmul(Q(Math.round(u * 40), 40), qsub(full[1], full[0])))), { pen: 'a', w: 3 }));
  /* 1本の直線を動かして見せる図（交わるなら青、はずれるなら灰色） */
  const show = (u: Rat, on: boolean): Scene => bd.scene(cx.parts(bd.line('mv', lineAt(t, u), { pen: on ? 'a' : 'g', w: 3 })), `直線は、線分 AB と${on ? '交わる' : '交わらない'}`);
  const go = (u: Rat, k: number): Rat => qadd(u, Q(r.w === 'le' ? -k : k));
  const mid = r.w === 'out' ? qmul(Q(1, 2), qadd(r.lo, r.hi)) : null;
  const inside = r.w === 'in' ? qmul(Q(1, 2), qadd(r.lo, r.hi)) : null;
  b.add(ctr(ok), {
    label: '範囲を答える',
    goal: `境目の値から、${v} の範囲を決める`,
    desc: r.w === 'in' ? `$A$ を通る直線と $B$ を通る直線の**間**にあれば、線分と交わる。はしを通るときもふくむので、記号は $≦$` : r.w === 'out' ? '$A$ と $B$ は、$y$ 軸の左右に分かれている。このときは、2つの境目の**間ではなく、外がわ**の傾きで交わる' : `点 $${onY === t.A ? 'A' : 'B'}$ のほうへ、いくら急にかたむけても、線分と交わりつづける。だから、範囲の境目は1つ`,
    fig: end,
    tween: (u) => (u >= 0.999 ? end : sweep(u)),
    ms: 1800,
    why:
      r.w === 'in'
        ? why('大小の向きは、どう決めるの？', `数直線で考える。小さいほうの $${nMx(r.lo)}$ を左、大きいほうの $${nMx(r.hi)}$ を右に書く。$${v}$ は、その間。`, [{ lines: ctr(`${nMx(r.lo)}≦${v}≦${nMx(r.hi)}`), note: `たとえば $${v}=${nMx(inside!)}$ は、間の数。${a ? `点 $(0," "${nMx(t.c)})$ を通って` : ''}線分 $AB$ の中を通る` }], '$A$ を通る値が、小さいほうとはかぎらない。2つの値の大きさをくらべてから書こう。')
        : r.w === 'out'
          ? why('なぜ、間ではなくて外がわなの？', `間の数で、ためしてみよう。$a=${nMx(mid!)}$ の直線は、線分 $AB$ に**とどかず、はずれる**。反対に、$y$ 軸に近い急な直線は、右上がりでも右下がりでも、線分と交わる。`, [{ play: [show(mid!, false), show(r.hi, true), show(go(r.hi, 3), true), show(r.lo, true), show(qadd(r.lo, Q(-3)), true)], ms: 1100, note: '灰色が、間の傾きの直線。青は、外がわの傾きの直線' }])
          : why('なぜ、境目が1つだけなの？', `片方のはしが、**$y$ 軸の上**にあるから。どんなに急にかたむけても、ななめの直線は $y$ 軸に重ならない。だから、交わらなくなる所が、もう出てこない。`, [{ play: [show(go(r.v, -1), false), show(r.v, true), show(go(r.v, 2), true), show(go(r.v, 8), true)], ms: 1100, note: '灰色の直線は、はずれている。境目をこえると、ずっと交わっている' }]),
    fresh: true,
    quiz: ask(`${v} の範囲は、どれ？`, `$${ok}$`, ng),
  });
  const M = r.w === 'in' ? midQ(t.A, t.B) : null;
  const chk = M && (a ? M[0].n !== 0 : true) ? `線分 $AB$ の中点 $${nP('', M)}$ を通る直線は、$${v}=${nMx(valOf(t, M))}$。範囲の中に入っている！` : testOne(t, r, v);
  return b.done({ answer: `$${ok}$`, check: chk, doneGoal: `${w}の範囲が求められた！` });
}
/** 範囲の中の値を1つえらんで、本当に交わるかを見る */
function testOne(t: RngP, r: Range, v: string): string {
  const u = r.w === 'le' ? qsub(r.v, Q1) : r.w === 'ge' ? qadd(r.v, Q1) : qadd((r as { hi: Rat }).hi, Q1),
    l = lineAt(t, u),
    s = [t.A, t.B].map((p) => {
      const y = yAt(l, p[0]);
      return `$x=${nMx(p[0])}$ のとき $y=${nMx(y)}$ で、$${isSame(p, t.A) ? 'A' : 'B'}$ より${lt(y, p[1]) ? '下' : '上'}`;
    });
  return `$${v}=${nMx(u)}$ でたしかめる。直線は ${s.join('、')}。両はしで上下が入れかわるので、とちゅうで交わっている！`;
}
const isSame = (p: Pt, q: Pt): boolean => qeq(p[0], q[0]) && qeq(p[1], q[1]);
const aLine = (c: Rat): string => `y=ax${c.n ? sMx(c) : ''}`;
const bLine = (c: Rat): string => `y=${coefMx(c, 'x')}+b`;

export const rngaMod: Mod<RngP> = {
  kind: {
    k: 'rnga',
    name: '傾きの範囲',
    group: '線分と交わる範囲',
    sub: '線分と交わる直線の傾き',
    form: '直線 y＝ax＋（{0}）が、\nA（{1}，{2}）\nB（{3}，{4}）を結ぶ\n線分ABと交わるときの a の範囲',
    f: [{ name: '直線の切片', ...NUM }, ...ptF('A'), ...ptF('B')],
    ex: [vals('rnga', [1, 2, 7, 4, 3]), vals('rnga', [-2, 1, 4, 5, 0]), vals('rnga', [-1, -2, 3, 3, 5])],
    note: '$y=ax-2$ なら、$-2$ と入れる',
  },
  read(v: Vals): RngP {
    const c = rQ(v.f[0], '直線の切片'),
      [A, B] = rPts(v, 'AB', 1),
      t: RngP = { k: 'rnga', c, A, B },
      K: Pt = [Q0, c];
    const n = nMx(c).replace('-', '−').replace(/\[(−?\d+)\/(\d+)\]/, '$1/$2');
    if (!A[0].n && !B[0].n) throw new UserError('A も B も y 軸の上にあります。どちらかの x 座標を、0 でない数にしてください');
    if (isOn(through(A, B), K)) {
      const inn = Math.sign(A[0].n) * Math.sign(B[0].n) <= 0;
      throw new UserError(inn ? `線分 AB の上に点 (0, ${n}) があります。この直線は、a がどんな数でも線分 AB と交わります。点か切片を変えてください` : `点 (0, ${n}) と A、B が一直線にならんでいます。交わるのは、直線 AB と重なるときだけです。点か切片を変えてください`);
    }
    if ([A, B].some((p) => p[0].n && Math.abs(qnum(slopeTo(c, p))) > 40)) throw new UserError('はしの点を通る直線が、とても急になります。もう少し小さい数にしてください');
    return t;
  },
  text: (t) => `${alt(aLine(t.c)).replace('＋', '+').replace('＝', '=').replace(/(\d+)分の(\d+)/, '$2/$1')}がA${tPt(t.A)}B${tPt(t.B)}の線分と交わる範囲`,
  ask: (t) => ({ text: `2点 $${nP('A', t.A)}$、$${nP('B', t.B)}$ を結ぶ線分 $AB$ がある。次の直線が線分 $AB$ と交わるような、$a$ の値の範囲を求めよう。ただし、両はしの点もふくむ。`, lines: [ctr(aLine(t.c))] }),
  start: () => '線分 AB と交わる直線の、傾きの範囲を求める',
  fig0: (t) => cxOf(t).fig('線分 AB'),
  solve: (t) => solveRng(t, '線分 AB と交わる直線の、傾きの範囲を求める', aLine(t.c)),
};
export const rngbMod: Mod<RngP> = {
  kind: {
    k: 'rngb',
    name: '切片の範囲',
    group: '線分と交わる範囲',
    sub: '線分と交わる直線の切片',
    form: '傾きが {0} の直線 y＝○x＋b が、\nA（{1}，{2}）\nB（{3}，{4}）を結ぶ\n線分ABと交わるときの b の範囲',
    f: [{ name: '直線の傾き', ...NUM }, ...ptF('A'), ...ptF('B')],
    ex: [vals('rngb', [2, 1, 6, 4, 3]), vals('rngb', [-1, 1, 1, 5, 3]), vals('rngb', ['[1/2]', -2, 3, 4, 1])],
  },
  read(v: Vals): RngP {
    const c = rQ(v.f[0], '直線の傾き', 20),
      [A, B] = rPts(v, 'AB', 1),
      t: RngP = { k: 'rngb', c, A, B };
    if (!c.n) throw new UserError('傾きが 0 だと、x 軸に平行な直線になります。0 でない傾きにしてください');
    if (qeq(valOf(t, A), valOf(t, B))) throw new UserError('線分 AB の傾きが、直線の傾きと同じです。交わるのは、AB と重なるときだけになります。点か傾きを変えてください');
    if ([A, B].some((p) => Math.abs(qnum(valOf(t, p))) > 200)) throw new UserError('切片が、とても大きい数になります。もう少し小さい数にしてください');
    return t;
  },
  text: (t) => `${alt(bLine(t.c)).replace('＋', '+').replace('＝', '=').replace(/(\d+)分の(\d+)/, '$2/$1')}がA${tPt(t.A)}B${tPt(t.B)}の線分と交わる範囲`,
  ask: (t) => ({ text: `2点 $${nP('A', t.A)}$、$${nP('B', t.B)}$ を結ぶ線分 $AB$ がある。次の直線が線分 $AB$ と交わるような、$b$ の値の範囲を求めよう。ただし、両はしの点もふくむ。`, lines: [ctr(bLine(t.c))] }),
  start: () => '線分 AB と交わる直線の、切片の範囲を求める',
  fig0: (t) => cxOf(t).fig('線分 AB'),
  solve: (t) => solveRng(t, '線分 AB と交わる直線の、切片の範囲を求める', bLine(t.c)),
};
