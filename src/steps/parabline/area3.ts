/* 面積から点を求める：原点 O と、軸の上の点 C を結ぶ線分を底辺とみて、△OCP の面積から、放物線の上の点 P を求める。
 *   C が y 軸の上：高さは P の x 座標　C が x 軸の上：高さは P の y 座標
 * どちらも、条件に合う点が2つある。「1つだけ答える」まちがいに、図で気づけるようにする。 */
import { Q, qabs, qdiv, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { P2, Scene } from '../../figure/scene.ts';
import { steps, why } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { rOpt, vals, type Vals } from '../../kit/vals.ts';
import { bMx } from '../../kit/quad.ts';
import { coefMx, nMx, qnum } from '../../math/num.ts';
import { AF, NUM, O, alt, ask, askN, askW, nP, onP, paMx, rA, rQ, rootsOf, suN, tPa, tooBig, yOn, type Mod, type Pt } from './base.ts';
import { tx } from './area.ts';
import { moving, type Cx, type Part } from './board.ts';
import { sHalf } from './hands.ts';
import { cxOf, finish, solveQuad, suP, yHand } from './para.ts';

interface ArpP {
  k: 'arp';
  a: Rat;
  /** C がのっている軸 */
  ax: 'x' | 'y';
  c: Rat;
  S: Rat;
}
const cOf = (t: ArpP): Pt => (t.ax === 'y' ? [Q(0), t.c] : [t.c, Q(0)]);
const hOf = (t: ArpP): Rat => qdiv(qmul(Q(2), t.S), qabs(t.c));
/** 答えの P の x 座標の大きさ（図をかくための、ふつうの数） */
const wOf = (t: ArpP): number => (t.ax === 'y' ? qnum(hOf(t)) : Math.sqrt(qnum(hOf(t)) / Math.abs(qnum(t.a))));
const at = (t: ArpP, x: number): P2 => [x, qnum(t.a) * x * x];
/** はじめの図の P。まだ分からない点なので、答えとちがう所（少し内がわ）に置く */
const FIRST = 0.62;
const triOf = (cx: Cx, t: ArpP, p: P2, hot = false): Part => cx.bd.fill('tri', [O, cOf(t), p], { pen: 'a', fill: 0.2, line: true, w: 2, ...(hot ? { hot } : {}) });
const cxArp = (t: ArpP): Cx => {
  const w = wOf(t),
    cx = cxOf(t.a, [], { see: [cOf(t), at(t, w), at(t, -w)] });
  return cx.put('tri', triOf(cx, t, at(t, w * FIRST))).put('dC', cx.bd.dot('C', cOf(t), { pen: 'c' })).put('dP', cx.bd.dot('P', at(t, w * FIRST), { v: 'P', pen: 'e' }));
};

export const arpMod: Mod<ArpP> = {
  kind: {
    k: 'arp',
    name: '面積から点 P を求める',
    group: '三角形の面積',
    sub: '底辺が軸の上にある三角形',
    form: '放物線 $y=$ {0} $x^2$ の上の点P と\n原点 O、{a} の上の点C を結ぶ\nC の座標の数は {1}\n△OCP の面積が {2} のとき\n点P の座標',
    f: [AF, { name: 'C の座標', ...NUM }, { name: '△OCP の面積', keys: ['frac'], ops: '.', size: 's' }],
    o: [{ name: '点C のある軸', items: [{ v: 'y', t: 'y軸' }, { v: 'x', t: 'x軸' }] }],
    ex: [vals('arp', ['[1/2]', 6, 12], ['y']), vals('arp', [1, 6, 27], ['x']), vals('arp', [-1, -4, 6], ['y'])],
    note: 'y軸で 6 なら C(0，6)、x軸で 6 なら C(6，0)',
  },
  read(v: Vals) {
    const a = rA(v, 0),
      c = rQ(v.f[1], 'C の座標', 60),
      S = rQ(v.f[2], '△OCP の面積', 500),
      ax = rOpt(v, 0, ['y', 'x']);
    if (!c.n) throw new UserError('C の座標が 0 だと、C が原点 O と重なって、三角形ができません。0 でない数にしてください');
    if (S.n <= 0) throw new UserError('面積は、0 より大きい数にしてください');
    const t: ArpP = { k: 'arp', a, ax, c, S },
      h = hOf(t);
    if (ax === 'y') tooBig([onP(a, h)], '点 P');
    else {
      tooBig([[Q(0), h]], '点 P');
      if (wOf(t) > 60) throw new UserError('点 P が、原点からとても遠くなって、グラフにかけません。面積を小さくするか、C の座標を大きくしてください');
    }
    return t;
  },
  text: (t) => `${tPa(t.a)} の上の P で、C(${t.ax === 'y' ? `0，${tx(t.c)}` : `${tx(t.c)}，0`})、△OCP＝${tx(t.S)}`,
  ask: (t) => ({ text: `放物線 $${paMx(t.a)}$ の上に点 $P$、$${t.ax}$ 軸の上に点 $${nP('C', cOf(t))}$ がある。原点を $O$ とする。$△OCP$ の面積が $${nMx(t.S)}$ になるとき、点 $P$ の座標を、ぜんぶ求めよう。` }),
  start: () => '△OCP の面積から、点 P の座標を求める',
  fig0: (t) => cxArp(t).fig(`放物線の上の点 P と、原点 O、${t.ax} 軸の上の点 C の三角形`),
  solve(t): KitSolution {
    const b = steps(),
      cx = cxArp(t),
      { bd } = cx,
      { a, ax, c, S } = t,
      C = cOf(t),
      onY = ax === 'y',
      oc = qabs(c),
      h = hOf(t),
      w = wOf(t),
      ot = onY ? 'x' : 'y',
      yoko = onY ? 'よこ' : 'たて',
      p0 = at(t, w * FIRST),
      foot: P2 = onY ? [0, p0[1]] : [p0[0], 0];
    b.start(ctr(`${paMx(a)}"、"${nP('C', C)}"、"△OCP=${nMx(S)}`), { label: '図を見る', goal: this.start(t), desc: '$P$ が動くと、面積が変わる。どこにあれば、ちょうどよい面積になるかな', fig: this.fig0(t) });
    /* 高さの線。P が動く前なので、数は書かない */
    const hBar = (v: string | null, hot = false): Part[] => bd.bar('h', foot, p0, v, { pen: 'b', dash: true, hot });
    b.add(ctr(`"底辺 "OC=#c{${nMx(oc)}}`), {
      label: '底辺と高さを決める',
      goal: '△OCP の、底辺と高さにする所を決める',
      desc: `底辺は、$${ax}$ 軸の上の $OC$。高さは、$P$ から $${ax}$ 軸までの、**${yoko}のきょり**`,
      fig: cx.fig(`底辺 OC と、P から ${ax} 軸までの高さ`, [bd.seg('oc', O, C, { pen: 'c', w: 4.5, hot: true })], hBar('h')),
      fresh: true,
      quiz: askW('底辺を $OC$ とすると、高さはどこの長さ？', `$P$ から $${ax}$ 軸までのきょり`, [
        [`$P$ から $${ot}$ 軸までのきょり`, `$OC$ は、$${ax}$ 軸の上にあるよ。底辺に垂直な長さは、どちらかな`],
        ['$OP$ の長さ', '高さは、底辺に垂直にはかるよ。$OP$ はななめ'],
        ['$CP$ の長さ', '高さは、底辺に垂直にはかるよ。$CP$ はななめ'],
      ]),
      why: why(`なぜ、OC を底辺にするの？`, `$OC$ は $${ax}$ 軸の上にあるので、**長さがすぐ分かる**。高さも、$P$ の $${ot}$ 座標だけで決まる。`, [
        {
          play: [0.4, 0.62, 0.85].map((k): Scene => {
            const p = at(t, w * k);
            return cx.fig('P が動くと、高さが変わる', [triOf(cx, t, p), bd.seg('oc', O, C, { pen: 'c', w: 4.5 }), ...bd.bar('h', onY ? [0, p[1]] : [p[0], 0], p, null, { pen: 'b', dash: true })], bd.dot('P', p, { v: 'P', pen: 'e' }));
          }),
          ms: 1100,
          note: '$P$ が動いても、底辺（緑）はそのまま。変わるのは、高さ（だいだい）だけ',
        },
      ]),
    });
    cx.put('oc', bd.bar('oc', O, C, nMx(oc), { pen: 'c', w: 4.5 })).put('h', hBar('h'));
    b.group({
      label: '高さを求める',
      goal: '面積の式から、高さを求める',
      desc: `高さ $h$ は $${nMx(h)}$`,
      quiz: askN('高さ $h$ は、いくつ？', h, [
        [qdiv(S, oc), '三角形の面積は、底辺×高さの**半分**だよ'],
        [qdiv(S, qmul(Q(2), oc)), '$[1/2]$ をなくすには、両辺に何をかければいいかな'],
        [qdiv(S, Q(2)), '底辺の長さで、わっているかな'],
      ]),
    });
    const hf = sHalf(oc, Q(1));
    const grow = ['1', '2', 'h'].map((k, i) => ctr(`"高さ "${k}" → 面積 "${i < 2 ? nMx(qmul(hf, Q(i + 1))) : coefMx(hf, 'h')}`));
    const whyGrow = why('なぜ、わり算で高さが出るの？', `底辺が $${nMx(oc)}$ の三角形は、**高さが $1$ 増えるごとに、面積が $${nMx(hf)}$ ずつ増える**。`, [{ lines: grow, note: `面積 $${nMx(S)}$ の中に、$${nMx(hf)}$ が何こ分あるか。それが高さになる` }]);
    b.step(ctr(`[1/2]×#c{${nMx(oc)}}×#b{h}=${nMx(S)}`), { label: '面積の式をつくる', desc: `底辺 $${nMx(oc)}$、高さ $h$ の三角形の面積が $${nMx(S)}$`, fig: cx.fig(`△OCP の面積が ${alt(nMx(S))}`, [triOf(cx, t, p0, true)]), fresh: true });
    b.step(ctr(`#b{h}=${nMx(S)}÷${nMx(hf)}=#b{${nMx(h)}}`), { label: 'h を求める', desc: `$[1/2]×${nMx(oc)}=${nMx(hf)}$ なので、$${nMx(S)}$ を $${nMx(hf)}$ でわる`, fig: cx.fig('高さの長さが分かった', hBar('h', true)), fresh: true, why: whyGrow });
    cx.del('h');
    /* P を、放物線にそって、答えの場所まで動かす */
    const slide = (end: Scene): ((u: number) => Scene) =>
      moving(end, (u) => {
        const p = at(t, w * (FIRST + (1 - FIRST) * u));
        return { pP: { p }, tri: { p: [[0, 0], [qnum(C[0]), qnum(C[1])], p] }, 'pP-t': { o: u < 0.8 ? 0 : (u - 0.8) * 5 }, h: { a: onY ? [0, p[1]] : [p[0], 0], b: p }, 'h-t': { o: u < 0.8 ? 0 : (u - 0.8) * 5 } };
      });
    const end = at(t, w),
      reach = (): Part[] => [triOf(cx, t, end), ...bd.dot('P', end, { v: 'P', pen: 'e' }), ...bd.bar('h', onY ? [0, end[1]] : [end[0], 0], end, nMx(h), { pen: 'b', dash: true })];
    const both = (): void => {
      cx.del('tri', 'h', 'sl');
      cx.put('n1', bd.fill('n1', [O, C, at(t, -w)], { pen: 'e', fill: 0.2, line: true, w: 1.6 })).put('n2', bd.fill('n2', [O, C, at(t, w)], { pen: 'a', fill: 0.2, line: true, w: 1.6 }));
    };
    const last = { label: '答えをまとめる', goal: '条件に合う点を、ぜんぶ答える', desc: '図の $P$ と $Q$ の、どちらも条件に合う。点 $P$ になる場所は2つ', fresh: true };
    const endGoal = '条件に合う点 P が、2つとも求められた！';
    if (onY) {
      const strip = (x: Rat, id: string): Part[] => bd.g.vert(id, qnum(x), { pen: 'b', dash: true, w: 1.8 }),
        m = qneg(h),
        f = cx.fig(`y 軸から ${alt(nMx(h))} はなれた所`, reach(), strip(h, 's1'), strip(m, 's2'));
      b.add(ctr(`x=${nMx(m)}"、"x=${nMx(h)}`), {
        label: 'P の x 座標を求める',
        goal: '高さから、P の x 座標を決める',
        desc: `$y$ 軸から $${nMx(h)}$ はなれた所は、**右にも左にもある**`,
        fig: f,
        tween: slide(f),
        ms: 1100,
        fresh: true,
        quiz: ask('$P$ の $x$ 座標は、どれ？', `$x=${nMx(m)}$ と $x=${nMx(h)}$`, [
          [`$x=${nMx(h)}$ だけ`, '高さが同じになる点は、$y$ 軸の反対がわにもないかな'],
          [`$x=${nMx(qneg(oc))}$ と $x=${nMx(oc)}$`, 'それは、底辺 $OC$ の長さだよ'],
        ]),
        why: why('なぜ、答えが2つあるの？', '高さは、$y$ 軸からの**きょり**。右へ進んでも、左へ進んでも、きょりは同じ。', [{ play: [at(t, w), at(t, -w)].map((p): Scene => cx.fig('左右の、高さが同じ三角形', [triOf(cx, t, p)], bd.dot('P', p, { v: 'P', pen: 'e' }), strip(h, 's1'), strip(m, 's2'))), ms: 1300, note: '左の三角形も、右の三角形も、底辺と高さが同じ。だから、面積も同じ' }]),
      });
      cx.del('dP', 'tri');
      const [P, R] = yHand(b, cx, a, [{ n: 'P', x: m, pen: 'e' }, { n: 'Q', x: h, pen: 'e' }], { goal: '放物線の式に入れて、y 座標を求める', label: '2つの点の y 座標' });
      both();
      b.add(ctr(`${nP('P', P)}"、"${nP('P', R)}`), { ...last, fig: cx.fig('面積が同じ、2つの三角形') });
      return finish(b, cx, { answer: `$${nP('P', P)}$、$${nP('P', R)}$`, check: `$P${nP('', R)}$ は、$y$ 軸から $${nMx(h)}$ はなれている。$△OCP=[1/2]×${nMx(oc)}×${nMx(h)}=${nMx(S)}$ で、面積が合っている！`, doneGoal: endGoal });
    }
    const y = a.n > 0 ? h : qneg(h),
      f = cx.fig(`x 軸から ${alt(nMx(h))} はなれた所`, reach(), bd.line('sl', { a: Q(0), b: y }, { pen: 'c', dash: true, w: 1.8 }));
    b.add(ctr(`y=#c{${nMx(y)}}`), {
      label: 'P の y 座標を求める',
      goal: '高さから、P の y 座標を決める',
      desc: a.n > 0 ? `放物線は $x$ 軸の**上がわ**にある。高さ $${nMx(h)}$ が、そのまま $y$ 座標になる` : `放物線は $x$ 軸の**下がわ**にある。だから、$y$ 座標は負の数の $${nMx(y)}$`,
      fig: f,
      tween: slide(f),
      ms: 1100,
      fresh: true,
      quiz: ask('$P$ の座標について、正しいのは？', `$y=${nMx(y)}$`, [
        [`$y=${nMx(qneg(y))}$`, '放物線は、$x$ 軸の上がわと下がわの、どちらにあるかな'],
        [`$x=${nMx(h)}$`, '高さは、たてにはかったよ。たての場所を表すのは、どちらの座標かな'],
      ]),
      why: why('高さは、なぜ y 座標なの？', '底辺 $OC$ は、**$x$ 軸の上**にある。だから、高さは $x$ 軸から $P$ まで、たてにはかった長さ。', [{ play: [w * 0.4, w].map((x) => at(t, x)).map((p): Scene => cx.fig('P の y 座標が、高さになる', [triOf(cx, t, p), ...bd.bar('h', [p[0], 0], p, null, { pen: 'b', dash: true })], bd.dot('P', p, { v: 'P', pen: 'e' }))), ms: 1100, note: '$P$ が $x$ 軸からはなれるほど、三角形は高くなる' }]),
    });
    cx.put('sl', bd.line('sl', { a: Q(0), b: y }, { pen: 'c', dash: true, w: 1.8 })).put('tri', triOf(cx, t, end)).put('dP', bd.dot('P', end, { v: 'P', pen: 'e' }));
    b.add(ctr(`#c{${nMx(y)}}=${coefMx(a, 'x^2')}`), { label: 'y 座標を式に入れる', goal: 'P の x 座標を求める方程式をつくる', desc: `$P$ は放物線の上の点。$${paMx(a)}$ の $y$ に、$${nMx(y)}$ を入れる`, fig: cx.fig('放物線の上で、高さが合う所', bd.para('f', a, { hot: true, w: 2.8 })), fresh: true });
    const two = [bd.dot('P', at(t, -w), { v: 'P', pen: 'e' }), bd.dot('Q', at(t, w), { v: 'Q', pen: 'e' })].flat();
    const r = solveQuad(b, cx, coefMx(a, 'x^2'), nMx(y), { goal: '方程式を解いて、P の x 座標を求める', fig: () => cx.fig('高さが同じ点は、左右に1つずつ', two) }),
      xs = rootsOf(r),
      rat = xs.every((x) => x.n === 1);
    const ps = xs.map((x) => suP('P', [x, { p: y, c: Q(0), n: 1 }]));
    cx.del('dP');
    both();
    xs.forEach((x, i) => cx.put(`d${'PQ'[i]}`, bd.dot('PQ'[i], rat ? [x.p, y] : [suN(x), qnum(y)], { pen: 'e', ...(rat ? {} : { v: 'PQ'[i] }) })));
    b.add(ctr(ps.join('"、"')), { ...last, fig: cx.fig('面積が同じ、2つの三角形') });
    const x1 = xs[xs.length - 1];
    return finish(b, cx, { answer: ps.map((s) => `$${s}$`).join('、'), check: rat ? `$x=${nMx(x1.p)}$ のとき $y=${a.n === a.d ? '' : a.n === -a.d ? '-' : `${nMx(a)}×`}${bMx(x1.p)}^2=${nMx(yOn(a, x1.p))}$。高さが $${nMx(h)}$ で、$[1/2]×${nMx(oc)}×${nMx(h)}=${nMx(S)}$。面積が合っている！` : `高さが $${nMx(h)}$ なので、$[1/2]×${nMx(oc)}×${nMx(h)}=${nMx(S)}$。面積が合っている！`, doneGoal: endGoal });
  },
};
