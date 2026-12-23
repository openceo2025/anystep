/* 線・角と記号：直線・線分・半直線（line）、点を結ぶ直線の数（count）、角を記号で（angname）、平行・垂直（ps）、きょり（dist）。 */
import { UserError } from '../../core/step.ts';
import { centroid, dist, lerpP, meet, polar, sub, unit, type P2 } from '../../figure/geom.ts';
import { ang, curve, poly, seg, type El, type Scene } from '../../figure/scene.ts';
import { chooseVal } from '../../kit/value.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq, say } from '../../kit/line.ts';
import { rInt, rNum, rOpt, vals } from '../../kit/vals.ts';
import { qnum, nMx } from '../../math/num.ts';
import type { Rat } from '../../core/rational.ts';
import type { Pen } from '../../math/m.ts';
import { Sheet, add2, edges, spot, square, type Nm, type Seg2, type Sub, type Tw } from './base.ts';

const GROUP = '線・角と記号';

/* ================ 直線・線分・半直線 ================ */

type LK = 'full' | 'seg' | 'ray';
const LKS: readonly LK[] = ['full', 'seg', 'ray'];
const LT: Record<LK, string> = { full: '直線', seg: '線分', ray: '半直線' };
const PAIRS = ['ab', 'ba', 'bc', 'cb', 'ac', 'ca'] as const;
interface LineP {
  k: LK;
  /** はじめの点・次の点 */
  s: 'A' | 'B' | 'C';
  e: 'A' | 'B' | 'C';
  draw: boolean;
}
const PT: Record<'A' | 'B' | 'C', P2> = { A: [2, 4], B: [8, 5], C: [6, 1] };
const lineSheet = (p: LineP): Sheet => {
  const sh = new Sheet([PT.A, PT.B, PT.C, [-1, 0], [12, 6]], { margin: 0 });
  const ls = (['A', 'B', 'C'] as const).flatMap((x, i, a) => a.slice(i + 1).map((y) => sh.line(PT[x], sub(PT[y], PT[x]))));
  void p;
  return sh.place((['A', 'B', 'C'] as const).map((n): Nm => ({ id: n, p: PT[n], v: n })), ls);
};
/** 線のはし。のびる先は、方眼のはしまで */
function ends(sh: Sheet, k: LK, s: P2, e: P2): Seg2 {
  const l = sh.line(s, sub(e, s));
  return k === 'seg' ? [s, e] : k === 'ray' ? [s, l[1]] : l;
}
function lineFig(p: LineP, o: { k?: LK; u?: number; hot?: ('A' | 'B' | 'C')[]; dim?: boolean; flip?: boolean; stop?: boolean } = {}): Scene {
  const sh = lineSheet(p),
    S = PT[o.flip ? p.e : p.s],
    E = PT[o.flip ? p.s : p.e];
  const els: El[] = [];
  const u = o.u ?? 0;
  if (o.k && u > 0) {
    const [a, b] = ends(sh, o.k, S, E);
    els.push(seg('ln', lerpP(S, a, u), lerpP(o.k === 'seg' ? S : E, b, u), { pen: 'e', w: 3 }));
    /* まっすぐ、かぎりなくのびることを、矢印でしめす */
    if (o.k !== 'seg' && u === 1) els.push(seg('go', lerpP(a, b, 0.9), b, { pen: 'e', w: 3, ends: '>' }));
    if (o.k === 'full' && u === 1) els.push(seg('back', lerpP(b, a, 0.9), a, { pen: 'e', w: 3, ends: '>' }));
  }
  return sh.scene(
    [
      ...els,
      ...(['A', 'B', 'C'] as const).flatMap((n) => {
        const on = !o.hot || o.hot.includes(n);
        return [spot(`s${n}`, PT[n], on && o.hot ? 'b' : 'k', { r: on && o.hot ? 5 : 4, o: on ? 1 : 0.35 }), sh.lab(n, { pen: on && o.hot ? 'b' : 'k', o: on ? 1 : 0.35 })];
      }),
    ],
    o.k && u ? `3つの点 A、B、C と、${p.s}${p.e} を通る${LT[o.k]}` : '方眼の上の、3つの点 A、B、C',
  );
}
const whyLine = (p: LineP): ReturnType<typeof why> =>
  why(
    '直線・線分・半直線は、どこがちがうの？',
    '**はしが、いくつあるか**がちがう。直線は 0、半直線は 1つ、線分は 2つ。',
    [
      { play: LKS.map((k) => lineFig(p, { k, u: 1, hot: [p.s, p.e] })), note: `同じ $${p.s}$ と $${p.e}$ でも、直線 → 線分 → 半直線 で、のびる所がちがう` },
      { text: '直線は、**両方に、かぎりなく**のびる。線分は、2つの点で**止まる**。半直線は、**片方にだけ**のびる。' },
    ],
    '紙の上では、どこかで止めてかくしかない。直線は、点を**少し通りこして**かこう。',
  );
const whyRay = (p: LineP): ReturnType<typeof why> =>
  why(
    `半直線 ${p.s}${p.e} と ${p.e}${p.s} は、ちがうの？`,
    '**はじめの文字が、出発する点**。2つめの文字は、のびていく向きを表す。',
    [
      { fig: lineFig(p, { k: 'ray', u: 1, hot: [p.s, p.e] }), note: `半直線 $${p.s}${p.e}$：$${p.s}$ から出て、$${p.e}$ のほうへのびる` },
      { fig: lineFig(p, { k: 'ray', u: 1, hot: [p.s, p.e], flip: true }), note: `半直線 $${p.e}${p.s}$：$${p.e}$ から出て、$${p.s}$ のほうへのびる` },
    ],
    '直線と線分では、文字の順を入れかえても、同じ線を表す。',
  );
const line: Sub<LineP> = {
  kind: {
    k: 'line',
    name: '直線・線分・半直線',
    group: GROUP,
    sub: 'かく・名前を答える',
    form: '{a} {b} を {c}',
    f: [],
    o: [
      { name: '線の種類', items: LKS.map((v) => ({ v, t: LT[v] })) },
      { name: '点', items: PAIRS.map((v) => ({ v, t: v.toUpperCase() })) },
      { name: '問題', items: [{ v: 'd', t: 'かく' }, { v: 'n', t: '図から読みとる' }] },
    ],
    ex: [vals('line', [], ['ray', 'ba', 'd']), vals('line', [], ['full', 'ab', 'd']), vals('line', [], ['seg', 'bc', 'd']), vals('line', [], ['ray', 'ac', 'n'])],
  },
  read: (v) => {
    const q = rOpt(v, 1, PAIRS).toUpperCase();
    return { k: rOpt(v, 0, LKS), s: q[0] as 'A', e: q[1] as 'B', draw: rOpt(v, 2, ['d', 'n']) === 'd' };
  },
  fig: (p) => (p.draw ? lineFig(p) : lineFig(p, { k: p.k, u: 1 })),
  text: (p) => (p.draw ? `${LT[p.k]} ${p.s}${p.e} をかく` : '図の線を、名前で表す'),
  ask: (p) => ({ text: p.draw ? `3つの点 $A, B, C$ がある。**${LT[p.k]} $${p.s}${p.e}$** をかこう。` : `図の #e{赤い線}は、何という？ $${[p.s, p.e].sort().join(', ')}$ を使って答えよう。` }),
  start: (p) => (p.draw ? `${LT[p.k]} ${p.s}${p.e} をかく` : '線の種類と、名前を答える'),
  solve(p) {
    const b = steps(),
      { k, s, e } = p,
      n = `${LT[k]} $${s}${e}$`;
    const other = (['A', 'B', 'C'] as const).find((x) => x !== s && x !== e)!;
    if (p.draw) {
      b.start([], { label: '問題の図', desc: `3つの点がある。使うのは、${n} の名前に入っている $${s}$ と $${e}$ だけ。`, goal: `${LT[k]} ${s}${e} を、正しくかく`, fig: lineFig(p) });
      b.add([say(`使う点：$${s}$ と $${e}$`)], {
        label: '使う点を決める',
        goal: '名前から、使う点を読みとる',
        desc: `名前の $${s}${e}$ は、2つの点。$${other}$ は使わない。${k === 'ray' ? `先に書いてある $${s}$ が、**出発する点**。` : ''}`,
        fig: lineFig(p, { hot: [s, e] }),
        why: k === 'ray' ? whyRay(p) : undefined,
        quiz:
          k === 'ray'
            ? choose(`半直線 $${s}${e}$ は、どの点から出発する？`, `点 $${s}$`, [
                [`点 $${e}$`, '先に書いてある文字が、出発する点だよ'],
                [`$${s}$ と $${e}$ の、どちらでもよい`, '半直線では、文字の順に意味があるよ'],
                [`点 $${other}$`, '名前に入っている文字を見よう'],
              ])
            : choose(`${n} をかくとき、使う点は？`, `$${s}$ と $${e}$`, [
                [`$${s}$ と $${other}$`, '名前に入っている文字を見よう'],
                [`$${s}, ${e}, ${other}$ ぜんぶ`, '名前に入っているのは、2つの点だけだよ'],
              ]),
      });
      const rs: [string, string][] = k === 'full' ? [[`$${s}$ と $${e}$ で止める`, 'それは線分。直線には、はしが無いよ'], [`$${s}$ で止めて、$${e}$ の先へのばす`, 'それは半直線。直線は、両方にのびるよ']] : k === 'seg' ? [['両方の先へのばす', 'それは直線。線分には、はしが2つあるよ'], [`$${s}$ で止めて、$${e}$ の先へのばす`, 'それは半直線。線分は、両方で止まるよ']] : [[`$${s}$ と $${e}$ で止める`, 'それは線分。半直線は、片方にのびるよ'], [`$${e}$ で止めて、$${s}$ の先へのばす`, `それは半直線 $${e}${s}$。先に書いてある点から出発しよう`], ['両方の先へのばす', 'それは直線。半直線は、片方にだけのびるよ']];
      const ok = k === 'full' ? '両方の先へのばす' : k === 'seg' ? `$${s}$ と $${e}$ で止める` : `$${s}$ で止めて、$${e}$ の先へのばす`;
      b.add([say(n)], {
        label: `${LT[k]}をかく`,
        goal: '線を、どこまでのばすかを決める',
        desc: k === 'full' ? `$${s}$ と $${e}$ を通って、**両方に**まっすぐのばす。` : k === 'seg' ? `$${s}$ から $${e}$ まで。両はしの点で**止める**。` : `$${s}$ から出て、$${e}$ を通りこして、**片方だけに**のばす。`,
        fig: lineFig(p, { k, u: 1, hot: [s, e] }),
        tween: ((t) => lineFig(p, { k, u: Math.max(t, 0.001) * 0.999, hot: [s, e] })) as Tw,
        ms: 1500,
        quiz: choose(`${n} は、どうかく？`, ok, rs),
        why: whyLine(p),
      });
      return b.done({ answer: k === 'full' ? `$${s}$ と $${e}$ を通り、**両方に**のびる線` : k === 'seg' ? `$${s}$ と $${e}$ を**両はし**とする線` : `$${s}$ から出て、$${e}$ の先へ**片方だけ**のびる線`, check: `線のはしの数を見る。${k === 'full' ? '直線だから、はしは無い' : k === 'seg' ? '線分だから、はしは2つ' : '半直線だから、はしは1つ'}。`, doneGoal: '線がかけた！' });
    }
    const f = lineFig(p, { k, u: 1 });
    b.start([], { label: '問題の図', desc: '赤い線が、点の所で止まっているか、先へのびているかを見る。', goal: '線の種類と名前を答える', fig: f });
    const cnt = k === 'full' ? 0 : k === 'seg' ? 2 : 1;
    const cT = (c: number): string => (c === 0 ? 'はしは無い' : `はしは $${c}$つ`);
    b.add([say(cT(cnt))], {
      label: 'はしの数を見る',
      goal: '線が止まっている点をさがす',
      desc: k === 'full' ? `$${s}$ でも $${e}$ でも止まらず、両方の先へのびている。` : k === 'seg' ? `$${s}$ と $${e}$ の、両方で止まっている。` : `$${s}$ では止まり、$${e}$ は通りこしている。`,
      fig: lineFig(p, { k, u: 1, hot: k === 'full' ? [] : k === 'seg' ? [s, e] : [s] }),
      quiz: choose('この線が止まっている点（はし）は、いくつ？', cnt === 0 ? '1つも無い' : `$${cnt}$つ`, [0, 1, 2].filter((c) => c !== cnt).map((c) => [c === 0 ? '1つも無い' : `$${c}$つ`, '線が、点を通りこしているかどうかを見よう'] as [string, string])),
      why: whyLine(p),
    });
    const srt = [s, e].sort().join('');
    const nm = k === 'ray' ? `${s}${e}` : srt;
    b.add([say(`${LT[k]} $${nm}$`)], {
      label: '名前で表す',
      goal: '線の名前を書く',
      desc: k === 'ray' ? `はしが1つだから半直線。出発する $${s}$ を**先に**書いて、半直線 $${s}${e}$。` : `はしが${k === 'seg' ? '2つ' : '無い'}から${LT[k]}。通る2つの点で、${LT[k]} $${nm}$。`,
      fig: lineFig(p, { k, u: 1, hot: [s, e] }),
      why: whyRay(p),
      quiz: choose('この線の名前は？', `${LT[k]} $${nm}$`, [
        k === 'ray' ? [`半直線 $${e}${s}$`, '出発する点（はし）のほうを、先に書くよ'] : [`半直線 $${nm}$`, '半直線は、片方だけで止まる線だよ'],
        k !== 'seg' ? [`線分 $${srt}$`, '線分は、両方の点で止まる線だよ'] : [`直線 $${srt}$`, '直線は、両方の先へのびる線だよ'],
        k === 'ray' ? [`直線 $${srt}$`, '直線は、両方の先へのびる線だよ'] : null,
      ]),
    });
    return b.done({ answer: `**${LT[k]} $${nm}$**`, check: k === 'ray' ? `半直線 $${e}${s}$ だと、$${e}$ から出て $${s}$ のほうへのびる、ちがう線になる。` : `${LT[k]}では、$${nm}$ と $${nm[1]}${nm[0]}$ は、同じ線を表す。`, doneGoal: '線の名前が分かった！' });
  },
  make: (t) => vals('line', [], [t.pick(['full', 'seg', 'ray', 'ray']), t.pick(PAIRS), t.pick(['d', 'd', 'n'])]),
};

/* ================ 点を結ぶ直線の数 ================ */

const cntName = 'ABCDEFGH';
interface CountP {
  n: number;
}
function countFig(p: CountP, from: number, o: { done?: number; labels?: boolean } = {}): Scene {
  const ps = Array.from({ length: p.n }, (_, i): P2 => add2([0, 0], polar([0, 0], 4, 90 + (360 * i) / p.n)));
  const sh = new Sheet([[-6, -4.4], [6, 4.4]], { margin: 0, grid: false });
  const pairs: { id: string; a: number; b: number; s: Seg2 }[] = [];
  for (let a = 0; a < p.n; a++)
    for (let b = a + 1; b < p.n; b++) {
      const u = unit(sub(ps[b], ps[a]));
      pairs.push({ id: `l${a}${b}`, a, b, s: [add2(ps[a], [-u[0] * 0.75, -u[1] * 0.75]), add2(ps[b], [u[0] * 0.75, u[1] * 0.75])] });
    }
  sh.place(ps.map((q, i): Nm => ({ id: cntName[i], p: q, v: cntName[i], from: [0, 0] })), pairs.map((x) => x.s));
  const done = o.done ?? -1;
  return sh.scene(
    [
      ...pairs.filter((x) => x.a <= done).map((x) => seg(x.id, x.s[0], x.s[1], { pen: x.a === from ? 'e' : 'g', w: x.a === from ? 2.6 : 1.8 })),
      ...ps.map((q, i) => spot(`s${i}`, q, i === from ? 'e' : 'k')),
      ...ps.map((_, i) => sh.lab(cntName[i], { pen: i === from ? 'e' : 'k' })),
    ],
    `${p.n}個の点${done >= 0 ? 'と、点を通る直線' : ''}`,
  );
}
const count: Sub<CountP> = {
  kind: {
    k: 'count',
    name: '点を通る直線の数',
    group: GROUP,
    sub: '2点を通る直線は何本',
    form: 'どの3点も一直線上にない {0} 個の点。\n2点を通る直線は、何本ひける？',
    f: [{ name: '点の数', ops: '', size: 's' }],
    ex: [vals('count', [3]), vals('count', [4]), vals('count', [5]), vals('count', [2])],
  },
  read: (v) => {
    const n = rInt(v.f[0] ?? [], '点の数', { min: 0, max: 99 });
    if (n < 2) throw new UserError('直線をひくには、点が2つ以上いります。点の数を 2 から 8 までにしてください');
    if (n > 8) throw new UserError('点が多いと、図が線でいっぱいになって見えません。点の数を 2 から 8 までにしてください');
    return { n };
  },
  fig: (p) => countFig(p, -1),
  text: (p) => `${p.n}個の点から、2点を通る直線は何本`,
  ask: (p) => ({ text: `$${p.n}$ 個の点 $${[...cntName.slice(0, p.n)].join(', ')}$ がある。${p.n > 2 ? 'どの3点も、一直線上にない。' : ''}このうち**2点を通る直線**は、何本ひける？` }),
  start: () => '直線の数を、もれなく数える',
  solve(p) {
    const b = steps(),
      n = p.n,
      ans = (n * (n - 1)) / 2;
    b.start([], { label: '問題の図', desc: '2つの点を決めると、それを通る直線は**1本だけ**。点から順に、ひいて数えよう。', goal: '1つの点から順に、直線をひく', fig: countFig(p, -1) });
    const terms: number[] = [];
    b.add([say(`$A$ から：$#e{${n - 1}}$本`)], {
      label: 'A からひく',
      goal: 'A を通る直線を数える',
      desc: `$A$ と、ほかの $${n - 1}$ 個の点を通る直線は、$${n - 1}$ 本。`,
      fig: countFig(p, 0, { done: 0 }),
      quiz: chooseVal(`$A$ を通る直線は、何本ひける？`, `$${n - 1}$本`, [
        [`$${n}$本`, '$A$ と $A$ では、直線をひけないよ'],
        n > 2 && [`$${n - 2}$本`, '$A$ のほかに、点はいくつあるかな'],
        [`$${n + 1}$本`, '$A$ のほかに、点はいくつあるかな'],
      ]),
      why: why('2点を通る直線は、なぜ1本だけ？', '点が1つだけなら、直線は何本でもひける。でも、2つめの点も通ろうとすると、**向きが1つに決まる**。', [
        {
          fig: (() => {
            const sh = new Sheet([[0, 0], [12, 6]], { margin: 0 });
            const P: P2 = [4, 2],
              Q: P2 = [8, 4];
            sh.place([{ id: 'A', p: P, v: 'A' }, { id: 'B', p: Q, v: 'B' }], [sh.line(P, [2, 1])]);
            return sh.scene([...[[1, 3], [1, 0], [2, -3]].map((d, i) => { const l = sh.line(P, d as unknown as P2); return seg(`g${i}`, l[0], l[1], { pen: 'g', w: 1.5, dash: true }); }), seg('e', ...sh.line(P, [2, 1]), { pen: 'e', w: 2.8 }), spot('a', P), spot('b', Q), ...sh.labs(['A', 'B'])], '点 A を通る直線は何本もあるが、B も通るのは1本だけ');
          })(),
          note: '灰色は $A$ だけを通る直線。$B$ も通るのは、#e{赤}の1本だけ',
        },
      ]),
    });
    terms.push(n - 1);
    if (n > 2) {
      b.group({
        label: 'のこりの点からひく',
        goal: '同じ直線を2回数えないように数える',
        desc: `前の点との直線は、もうひいてある。だから、新しくひける本数は、1本ずつへっていく。`,
        quiz: chooseVal('つぎに $B$ から、**新しく**ひける直線は、何本？', `$${n - 2}$本`, [
          [`$${n - 1}$本`, '$A$ と $B$ を通る直線は、もうひいてあるよ'],
          [`$${n}$本`, 'まだ直線をひいていない点は、いくつあるかな'],
          [`$${Math.max(0, n - 3)}$本`, '$B$ と、まだ結んでいない点を数えよう'],
        ]),
      });
      for (let i = 1; i < n - 1; i++) {
        terms.push(n - 1 - i);
        b.step([say(`$${cntName[i]}$ から新しく：$#e{${n - 1 - i}}$本`)], {
          label: `${cntName[i]} からひく`,
          desc: `$${cntName[i]}$ から新しくひけるのは、$${[...cntName.slice(i + 1, n)].join(', ')}$ との $${n - 1 - i}$ 本。`,
          fig: countFig(p, i, { done: i }),
          ...(i === 1 ? { why: why('なぜ、前の点とは結ばないの？', '直線 $AB$ と直線 $BA$ は、**同じ直線**だから。もう一度数えると、2回数えたことになる。', [{ fig: countFig(p, 1, { done: 1 }), note: '灰色は、$A$ から、もうひいた直線。赤だけが新しい' }]) } : {}),
        });
      }
      b.add([ctr(`${terms.join('+')}=${ans}`)], {
        label: 'ぜんぶたす',
        goal: '直線の数をまとめる',
        desc: `ひいた直線をぜんぶたして、$${ans}$ 本。`,
        fig: countFig(p, -1, { done: n }),
        quiz: chooseVal('直線は、ぜんぶで何本？', `$${ans}$本`, [
          [`$${n * (n - 1)}$本`, '同じ直線を、2回ずつ数えていないかな'],
          [`$${n}$本`, '図の線を、もう一度数えてみよう'],
          [`$${ans + n - 1}$本`, '同じ直線を、2回数えていないかな'],
        ]),
        why: why('ほかの数え方は、あるの？', `どの点からも $${n - 1}$ 本ずつ出ている。でも、1本の直線は**両方の点から**数えられる。だから、2でわる。`, [{ lines: [ctr(`${n}×${n - 1}÷2=${ans}`)], note: '同じ答えになる' }]),
      });
    }
    return b.done({ answer: `**$${ans}$本**`, check: n === 2 ? '2つの点を通る直線は、いつも1本だけ。' : `どの点からも $${n - 1}$ 本ずつ出ている。$${n}×${n - 1}÷2=${ans}$ で、同じ数。`, doneGoal: '直線の数が分かった！' });
  },
  make: (t) => vals('count', [t.pick([3, 4, 4, 5])]),
};

/* ================ 角を記号で表す ================ */

/** 角の図：三角形、1点から出る3本の半直線、交わる2直線、四角形と対角線 */
type AF = 'tri' | 'ray' | 'x' | 'quad';
interface AngFig {
  t: string;
  pt: Record<string, P2>;
  ls: [string, string][];
  /** 印をつける角：両はしと、まん中（頂点） */
  as: [string, string, string][];
  tri: boolean;
}
const AFS: Record<AF, AngFig> = {
  tri: { t: '三角形', pt: { A: [4, 6], B: [1, 1], C: [10, 1] }, ls: [['A', 'B'], ['B', 'C'], ['C', 'A']], as: [['B', 'A', 'C'], ['A', 'B', 'C'], ['A', 'C', 'B']], tri: true },
  ray: { t: '1点から出る3本の線', pt: { O: [2, 1], A: [10, 1], B: [8, 5], C: [3, 6] }, ls: [['O', 'A'], ['O', 'B'], ['O', 'C']], as: [['A', 'O', 'B'], ['B', 'O', 'C'], ['A', 'O', 'C']], tri: false },
  x: { t: '交わる2直線', pt: { A: [1, 5], B: [11, 1], C: [2, 1], D: [10, 5], O: [6, 3] }, ls: [['A', 'B'], ['C', 'D']], as: [['A', 'O', 'C'], ['A', 'O', 'D'], ['C', 'O', 'B']], tri: false },
  quad: { t: '四角形と対角線', pt: { A: [3, 6], B: [1, 1], C: [11, 1], D: [9, 5] }, ls: [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A'], ['B', 'D']], as: [['A', 'B', 'D'], ['D', 'B', 'C'], ['B', 'D', 'C']], tri: false },
};
const AFK = ['tri', 'ray', 'x', 'quad'] as const;
interface AngP {
  f: AF;
  i: number;
}
function angFig(p: AngP, o: { step?: number; bad?: [string, string, string]; o?: string } = {}): Scene {
  const F = AFS[p.f],
    [a, v, c] = o.bad ?? F.as[p.i],
    st = o.step ?? 0;
  const sh = new Sheet([...Object.values(F.pt), [0, 0], [12, 7]], { margin: 0, grid: false });
  const cn = centroid(Object.values(F.pt));
  sh.place(Object.entries(F.pt).map(([n, q]): Nm => ({ id: n, p: q, v: n, from: n === 'O' && p.f === 'x' ? undefined : cn })), F.ls.map(([x, y]) => [F.pt[x], F.pt[y]] as const));
  const on = new Set(st >= 1 ? [v] : []);
  if (st >= 2) on.add(a).add(c);
  return sh.scene(
    [
      ...(F.tri ? [poly('t', [F.pt.A, F.pt.B, F.pt.C], { pen: 'a', fill: 0.12, line: false })] : []),
      ang('mk', F.pt[a], F.pt[v], F.pt[c], { pen: 'e', r: 30, fill: 0.25, w: 2.2 }),
      ...F.ls.map(([x, y], i) => seg(`l${i}`, F.pt[x], F.pt[y], { w: 2.2 })),
      ...(st >= 2 ? [seg('r1', F.pt[v], F.pt[a], { pen: 'e', w: 3 }), seg('r2', F.pt[v], F.pt[c], { pen: 'e', w: 3 })] : []),
      ...Object.keys(F.pt).map((n) => sh.lab(n, { pen: on.has(n) ? (n === v ? 'b' : 'e') : 'k' })),
      ...(st >= 1 ? [spot('sv', F.pt[v], 'b', { r: 5 })] : []),
    ],
    `${F.t}の図。1つの角に、印がついている`,
  );
}
const angname: Sub<AngP> = {
  kind: {
    k: 'angname',
    name: '角を記号で表す',
    group: GROUP,
    sub: '∠ABC の書き方',
    form: '{a}の図の、{b}の角を\n記号 ∠ で表す',
    f: [],
    o: [
      { name: '図', items: AFK.map((v) => ({ v, t: AFS[v].t })) },
      { name: 'どの角', items: [{ v: 'a', t: '1つめ' }, { v: 'b', t: '2つめ' }, { v: 'c', t: '3つめ' }] },
    ],
    ex: [vals('angname', [], ['tri', 'b']), vals('angname', [], ['ray', 'b']), vals('angname', [], ['x', 'a']), vals('angname', [], ['quad', 'b'])],
  },
  read: (v) => ({ f: rOpt(v, 0, AFK), i: ['a', 'b', 'c'].indexOf(rOpt(v, 1, ['a', 'b', 'c'])) }),
  fig: (p) => angFig(p),
  text: () => '印のついた角を、記号で表す',
  ask: () => ({ text: '図の #e{印のついた角}を、記号 $∠$ を使って表そう。' }),
  start: () => '角を、3つの文字で表す',
  solve(p) {
    const b = steps(),
      F = AFS[p.f],
      [a, v, c] = F.as[p.i];
    const others = Object.keys(F.pt).filter((x) => x !== v);
    b.start([], { label: '問題の図', desc: '1つの点から出る2本の線が**角**をつくる。印は、角の大きさをはかる所。', goal: '角の頂点をさがす', fig: angFig(p) });
    b.add([say(`角の頂点：#b{$${v}$}`)], {
      label: '頂点を見つける',
      goal: '2本の線が出ている点を見つける',
      desc: `印のついた角の2本の線は、点 #b{$${v}$} から出ている。$${v}$ が、この角の **頂点**。`,
      fig: angFig(p, { step: 1 }),
      quiz: choose('印のついた角の頂点は、どの点？', `点 $${v}$`, others.slice(0, 3).map((x) => [`点 $${x}$`, '印は、2本の線が出ている所についているよ'] as [string, string])),
      why: why('頂点って、どこのこと？', '角の「とがった先」。**2本の線が、そこから出ている点**のこと。', [{ fig: angFig(p, { step: 2 }), note: `2本の赤い線は、どちらも #b{$${v}$} から出ている` }, { text: '角の大きさは、2本の線の**開きぐあい**。線の長さは、関係がない。' }]),
    });
    b.add([say(`2本の線の上の点：#e{$${a}$} と #e{$${c}$}`)], {
      label: '2本の線の上の点',
      goal: '角をつくる線が、どの点へ向かうかを見る',
      desc: `頂点 $${v}$ から出る線は、$${a}$ のほうと、$${c}$ のほうへ向かう。`,
      fig: angFig(p, { step: 2 }),
    });
    const w = others.filter((x) => x !== a && x !== c);
    const share = F.as.filter((x) => x[1] === v).length > 1;
    b.add([ctr(`∠#e{${a}}#b{${v}}#e{${c}}`)], {
      label: '3つの文字で書く',
      goal: '頂点を真ん中にして書く',
      desc: `頂点の #b{$${v}$} を**真ん中**に書いて、$∠${a}${v}${c}$。$∠${c}${v}${a}$ と書いても、同じ角。`,
      fig: angFig(p, { step: 2 }),
      quiz: choose('この角は、どう書く？', `$∠${a}${v}${c}$`, [
        [`$∠${v}${a}${c}$`, '頂点の文字は、真ん中に書くよ'],
        w[0] ? [`$∠${w[0]}${v}${c}$`, `$${w[0]}$ のほうへ向かう線は、この角の線かな`] : [`$∠${a}${c}${v}$`, '頂点の文字は、真ん中に書くよ'],
        [`$∠${a}${c}${v}$`, '頂点の文字は、真ん中に書くよ'],
      ]),
      why: share
        ? why(`$∠${v}$ と、1文字で書いてはだめなの？`, `点 $${v}$ の所には、**角がいくつもある**。1文字だけだと、どの角か決まらない。`, [
            { play: F.as.filter((x) => x[1] === v).map((x) => angFig(p, { bad: x, step: 2 })), note: `どれも、頂点は $${v}$` },
            { text: '3つの文字で書けば、どの2本の線の間かが、はっきり決まる。' },
          ])
        : why('なぜ、頂点を真ん中に書くの？', `$${a} → ${v} → ${c}$ と**指でなぞる順**だから。曲がる所が、角の頂点。`, [
            { play: [angFig(p, { step: 1 }), angFig(p, { step: 2 })], note: `$${a}$ から $${v}$ へ、$${v}$ で曲がって $${c}$ へ` },
            { text: p.f === 'tri' ? `三角形の頂点 $${v}$ には、角が1つしかない。だから、$∠${v}$ と短く書いてもよい。三角形は、記号 $△$ を使って $△ABC$ と表す。` : `$${v}$ の所の角が1つだけのときは、$∠${v}$ と短く書いてもよい。` },
          ]),
    });
    return b.done({
      answer: `**$∠${a}${v}${c}$**${F.tri ? `（$∠${v}$ でもよい）` : ''}`,
      check: `$${a} → ${v} → ${c}$ と指でなぞると、$${v}$ で曲がる。真ん中の文字が、印のついた角の頂点になっている。`,
      doneGoal: '角を記号で表せた！',
    });
  },
  make: (t) => vals('angname', [], [t.pick(AFK), t.pick(['a', 'b', 'c'])]),
};

/* ================ 平行・垂直の記号 ================ */

type QF = 'rect' | 'para' | 'trap' | 'rtri' | 'rtrap';
const QFS: Record<QF, { t: string; ps: P2[]; diag?: boolean }> = {
  rect: { t: '長方形', ps: [[2, 5], [2, 1], [9, 1], [9, 5]] },
  para: { t: '平行四辺形', ps: [[4, 5], [2, 1], [8, 1], [10, 5]] },
  trap: { t: '台形', ps: [[4, 5], [1, 1], [10, 1], [8, 5]] },
  rtrap: { t: '直角のある台形', ps: [[2, 5], [2, 1], [10, 1], [7, 5]] },
  rtri: { t: '直角三角形', ps: [[3, 6], [3, 1], [10, 1]] },
};
const QFK = ['rect', 'para', 'trap', 'rtrap', 'rtri'] as const;
const SIDES = ['ab', 'bc', 'cd', 'ad', 'ac'] as const;
interface PsP {
  f: QF;
  s: string;
  t: string;
}
const sideP = (f: QF, s: string): Seg2 => [QFS[f].ps['ABCD'.indexOf(s[0])], QFS[f].ps['ABCD'.indexOf(s[1])]];
type Rel = 'par' | 'per' | 'no';
function relOf(p: PsP): Rel {
  const [a, b] = sideP(p.f, p.s),
    [c, d] = sideP(p.f, p.t),
    u = sub(b, a),
    v = sub(d, c);
  if (Math.abs(u[0] * v[1] - u[1] * v[0]) < 1e-9) return 'par';
  return Math.abs(u[0] * v[0] + u[1] * v[1]) < 1e-9 ? 'per' : 'no';
}
/** 平行な2辺を、同じ向きにそろえて書く（AB//DC） */
function rightOrder(p: PsP): [string, string] {
  const [a, b] = sideP(p.f, p.s),
    [c, d] = sideP(p.f, p.t);
  const s = sub(b, a),
    t = sub(d, c);
  return s[0] * t[0] + s[1] * t[1] < 0 ? [p.s, p.t[1] + p.t[0]] : [p.s, p.t];
}
function psFig(p: PsP, o: { st?: number; ext?: boolean } = {}): Scene {
  const F = QFS[p.f],
    r = relOf(p),
    st = o.st ?? 0;
  const sh = new Sheet([...F.ps, [0, 0], [12, 7]], { margin: 0 });
  const N = 'ABCD'.slice(0, F.ps.length).split('');
  const [a, b] = sideP(p.f, p.s),
    [c, d] = sideP(p.f, p.t),
    X = meet(a, b, c, d);
  sh.place(F.ps.map((q, i): Nm => ({ id: N[i], p: q, v: N[i], from: centroid(F.ps) })), [...edges(F.ps), ...(o.ext ? [sh.line(a, sub(b, a)), sh.line(c, sub(d, c))] : [])]);
  const L = (id: string, s: Seg2, pen: Pen): El[] => [...(o.ext ? [seg(`${id}x`, ...sh.line(s[0], sub(s[1], s[0])), { pen, w: 1.5, dash: true })] : []), seg(id, s[0], s[1], { pen, w: 4, ...(st > 1 && r === 'par' ? { par: 1 } : {}) })];
  return sh.scene(
    [
      poly('f', F.ps, { fill: 0.08, pen: 'k', w: 2 }),
      ...L('s', [a, b], 'a'),
      ...L('t', [c, d], 'e'),
      ...(st > 1 && r === 'per' && X ? [square('q', same2(a, X) ? b : a, X, same2(c, X) ? d : c, 'c')] : []),
      ...sh.labs(N),
    ],
    `${F.t}${N.join('')}。辺 ${p.s} と辺 ${p.t} に色がついている`,
  );
}
const same2 = (a: P2, b: P2): boolean => dist(a, b) < 1e-6;
const ps: Sub<PsP> = {
  kind: {
    k: 'ps',
    name: '平行・垂直の記号',
    group: GROUP,
    sub: '⊥ と // を使いわける',
    form: '{a}の 辺 {b} と 辺 {c} の関係を、\n記号で表す',
    f: [],
    o: [
      { name: '図形', items: QFK.map((v) => ({ v, t: QFS[v].t })) },
      { name: '1つめの辺', items: SIDES.map((v) => ({ v, t: v.toUpperCase() })) },
      { name: '2つめの辺', items: SIDES.map((v) => ({ v, t: v.toUpperCase() })) },
    ],
    ex: [vals('ps', [], ['rect', 'ab', 'bc']), vals('ps', [], ['trap', 'ad', 'bc']), vals('ps', [], ['para', 'ab', 'cd']), vals('ps', [], ['rtri', 'ab', 'bc']), vals('ps', [], ['trap', 'ab', 'cd'])],
  },
  read: (v) => {
    const f = rOpt(v, 0, QFK),
      s = rOpt(v, 1, SIDES).toUpperCase(),
      t = rOpt(v, 2, SIDES).toUpperCase();
    if (s === t) throw new UserError('同じ辺が2回えらばれています。ちがう2つの辺をえらんでください');
    for (const x of [s, t]) {
      if (f === 'rtri' && x.includes('D')) throw new UserError('直角三角形 ABC の辺は、AB・BC・AC です。D のつかない辺をえらんでください');
      if (f !== 'rtri' && x === 'AC') throw new UserError('四角形の辺は、AB・BC・CD・AD です。AC は対角線なので、ほかの辺をえらんでください');
    }
    return { f, s, t };
  },
  fig: (p) => psFig(p),
  text: (p) => `辺${p.s}と辺${p.t}の関係を記号で表す（${QFS[p.f].t}）`,
  ask: (p) => ({ text: `${QFS[p.f].t} $${'ABCD'.slice(0, QFS[p.f].ps.length)}$ で、#a{辺 $${p.s}$} と #e{辺 $${p.t}$} は、どんな関係？ 記号で表せるものは、記号で表そう。` }),
  start: () => '2つの辺の関係を調べる',
  solve(p) {
    const b = steps(),
      r = relOf(p),
      F = QFS[p.f],
      [s, t] = rightOrder(p);
    b.start([], { label: '問題の図', desc: `色のついた2つの辺を見る。#a{青が $${p.s}$}、#e{赤が $${p.t}$}。`, goal: '2つの辺が、交わるかどうかを見る', fig: psFig(p) });
    const T: Record<Rel, string> = { par: 'どこまでのばしても、交わらない', per: '$90°$ で交わる', no: '交わるが、$90°$ ではない' };
    b.add([say(T[r])], {
      label: '辺をのばして見る',
      goal: '2つの直線が、どう交わるかを見る',
      desc: r === 'par' ? '方眼で見ると、2つの直線の間は、どこも同じはば。のばしても交わらない。' : r === 'per' ? '2つの直線は交わり、その角は、方眼のますの角と同じ $90°$。' : '2つの直線は、のばすと交わる。でも、その角は $90°$ ではない。',
      fig: psFig(p, { ext: true, st: 1 }),
      quiz: choose('2つの辺をのばすと、どうなる？', T[r], (['par', 'per', 'no'] as const).filter((x) => x !== r).map((x) => [T[x], x === 'par' ? '2つの直線の間は、どこも同じはばかな' : x === 'per' ? '方眼のますの角と、くらべてみよう' : 'もう一度、方眼の線とくらべてみよう'] as [string, string])),
      why: why('なぜ、辺をのばして考えるの？', '平行・垂直は、線の**向き**の関係。辺が短くて出会っていなくても、のばした直線で決める。', [{ play: [psFig(p), psFig(p, { ext: true, st: 1 })], note: '点線が、辺をのばした直線' }, { text: '出会わない（**平行**）か、出会って $90°$（**垂直**）か、出会うがななめか、のどれかになる。' }]),
    });
    const sg = r === 'par' ? `${s}//${t}` : `${p.s}⊥${p.t}`;
    const wrongPar: [string, string] = [`$${s}//${t}$`, '$//$ は、交わらないときの記号だよ'],
      wrongPer: [string, string] = [`$${p.s}⊥${p.t}$`, '$⊥$ は、$90°$ で交わるときの記号だよ'];
    b.add(r === 'no' ? [say('平行でも、垂直でもない')] : [ctr(sg)], {
      label: r === 'no' ? '関係を答える' : '記号で書く',
      goal: '関係を、記号で表す',
      desc: r === 'par' ? `交わらない2つの直線は **平行**。記号 $//$ を使って $${sg}$。${s + t !== p.s + p.t ? `（向きをそろえて、$${p.t}$ を $${t}$ と書く）` : ''}` : r === 'per' ? `$90°$ で交わる2つの直線は **垂直**。記号 $⊥$ を使って $${sg}$。` : 'どちらの記号も使えない。',
      fig: psFig(p, { st: 2 }),
      quiz: choose('2つの辺の関係を表すのは、どれ？', r === 'no' ? '平行でも垂直でもない' : `$${sg}$`, [r === 'par' ? wrongPer : wrongPar, r === 'per' ? null : r === 'no' ? wrongPer : null, r !== 'no' ? [`$${p.s}=${p.t}$`, '$=$ は、長さが等しいことを表す記号だよ'] : null, r !== 'no' ? ['平行でも垂直でもない', '方眼の線と、くらべてみよう'] : null]),
      why: why('$⊥$ と $//$ は、どう見分けるの？', '**記号の形が、線のようす**を表している。$⊥$ は2本が直角に立つ形、$//$ は2本がならぶ形。', [
        { fig: psFig(p, { st: 2, ext: true }), note: r === 'par' ? '図の > の印は、「平行」のしるし' : r === 'per' ? '図の四角い印は、「$90°$」のしるし' : 'どちらの形にもなっていない' },
        { text: '垂直に交わる2つの直線の一方を、もう一方の **垂線** という。線と線が交わる点を **交点** という。' },
      ]),
    });
    return b.done({
      answer: r === 'no' ? '平行でも、垂直でもない' : `**$${sg}$**`,
      check: r === 'par' ? `${F.t}の、向かい合う辺。方眼で、はばが同じになっている。` : r === 'per' ? '三角定規の直角を当てると、ぴったり合う。' : '三角定規の直角を当てると、すきまができる。のばすと交わるので、平行でもない。',
      doneGoal: '2つの辺の関係が分かった！',
    });
  },
  make: (t) => {
    const f = t.pick(QFK);
    if (f === 'rtri') return vals('ps', [], t.pick([['rtri', 'ab', 'bc'], ['rtri', 'ab', 'bc'], ['rtri', 'bc', 'ac']]));
    const [x, y] = t.sample(['ab', 'bc', 'cd', 'ad'], 2);
    return vals('ps', [], [f, x, y]);
  },
};

/* ================ きょり ================ */

type DK = 'pp' | 'pl' | 'll' | 'pa' | 'tr';
const DKS: Record<DK, { t: string; q: string; go: string; bad: string }> = {
  pp: { t: '2点 A、B の間のきょり', q: '2点 $A, B$ の間のきょり', go: '線分 AB', bad: 'まわり道' },
  pl: { t: '点 A と直線 ℓ とのきょり', q: '点 $A$ と直線 $ℓ$ とのきょり', go: '垂線 AH', bad: 'ななめの線分' },
  ll: { t: '平行な2直線 ℓ、m のきょり', q: '平行な2直線 $ℓ, m$ の間のきょり', go: '垂線 AH', bad: 'ななめの線分' },
  pa: { t: '平行四辺形の高さ', q: '辺 $BC$ を底辺とするときの、平行四辺形 $ABCD$ の高さ', go: '垂線 AH', bad: 'ななめの辺' },
  tr: { t: '台形の高さ', q: '台形 $ABCD$ の高さ', go: '垂線 AH', bad: 'ななめの辺' },
};
const DKK = ['pp', 'pl', 'll', 'pa', 'tr'] as const;
interface DistP {
  k: DK;
  d: Rat;
  /** ななめの線・まわり道の長さ */
  s: Rat;
}
function distFig(p: DistP, st = 0, o: { many?: boolean } = {}): Scene {
  const d = qnum(p.d),
    s = qnum(p.s);
  /* まっすぐの長さと、ななめの長さの比から、図をかく。かたむきすぎるときは、見やすい形にとどめる */
  const H = 5,
    off = Math.min(6, Math.max(1.4, H * Math.sqrt(Math.max(0, (s / d) ** 2 - 1))));
  const A: P2 = [0, H],
    F: P2 = [0, 0],
    B: P2 = [-off, 0];
  const sh = new Sheet([[-8, -0.9], [8, H + 0.9]], { margin: 0, grid: false });
  const dT = `${nMx(p.d, true)}'cm'`,
    sT = `${nMx(p.s, true)}'cm'`;
  if (p.k === 'pp') {
    const P: P2 = [-5, 1.6],
      Q: P2 = [5, 1.6];
    /* まわり道のふくらみは、書いてある長さに近づける（道のりが s になる高さを、だいたいで出す） */
    const h = Math.min(3.6, Math.max(1.2, 5 * Math.sqrt(Math.max(0, (s / d) ** 2 - 1)) * 0.85));
    const road = Array.from({ length: 33 }, (_, i): P2 => [-5 + (10 * i) / 32, 1.6 + h * Math.sin((Math.PI * i) / 32) + 0.25 * Math.sin((Math.PI * i) / 8)]);
    sh.place([{ id: 'A', p: P, v: 'A', from: Q }, { id: 'B', p: Q, v: 'B', from: P }], [[P, Q]]);
    return sh.scene([curve('sl', road, { pen: 'g', w: 2.2, dash: true }), seg('h', P, Q, { pen: st ? 'c' : 'k', w: st ? 3.4 : 2, hot: st === 1 }), spot('sa', P), spot('sb', Q), ...sh.labs(['A', 'B']), sh.tag('ts', [0, 1.6 + h], sT, [[0, -13]], { pen: 'g' }), sh.tag('td', [0, 1.6], dT, [[0, 14]], { pen: st ? 'c' : 'k' })], '2点 A、B を結ぶまっすぐな線分と、まわり道');
  }
  const low: Seg2 = [[-7.4, 0], [7.4, 0]],
    up: Seg2 = [[-7.4, H], [7.4, H]];
  const quad = p.k === 'pa' || p.k === 'tr';
  const w = 6.2,
    x0 = quad ? -w / 2 + off / 2 : 0;
  const sf = (q: P2): P2 => [q[0] + x0, q[1]];
  const a = sf(A),
    f = sf(F),
    b = sf(B),
    c: P2 = [b[0] + (p.k === 'tr' ? Math.min(w + off * 0.9 + 1.2, 7.2 - b[0]) : w), 0],
    e: P2 = [a[0] + (p.k === 'tr' ? Math.max(2.4, w - 2.4) : w), H];
  const nm: Nm[] = quad ? [{ id: 'A', p: a, v: 'A', from: f }, { id: 'B', p: b, v: 'B', from: e }, { id: 'C', p: c, v: 'C', from: a }, { id: 'D', p: e, v: 'D', from: b }] : [{ id: 'A', p: a, v: 'A', from: f }, { id: 'B', p: b, v: 'B', from: a }, { id: 'l', p: low[1], v: 'ℓ', from: [0, -9] }, ...(p.k === 'll' ? [{ id: 'm', p: up[1], v: 'm', from: [0, 14] as P2 }] : [])];
  nm.push({ id: 'H', p: f, v: 'H', from: a });
  sh.place(nm, [[a, f], [a, b], ...(quad ? [[a, e], [b, c], [e, c]] as Seg2[] : [low, ...(p.k === 'll' ? [up] : [])])]);
  const many = o.many ? [-0.7, 0.45, 0.9].map((k, i) => seg(`o${i}`, a, [f[0] + 5 * k, 0], { pen: 'g', w: 1.5, dash: true })) : [];
  return sh.scene(
    [
      ...(quad ? [poly('q', [a, b, c, e], { fill: 0.1, pen: 'a', w: 2.2 })] : [seg('l', ...low, { w: 2.2 }), ...(p.k === 'll' ? [seg('m', ...up, { w: 2.2 })] : [])]),
      ...many,
      seg('sl', a, b, { pen: quad ? 'a' : 'g', w: 2.4 }),
      seg('h', a, f, { pen: st ? 'c' : 'k', w: st ? 3.4 : 2, dash: quad && !st, hot: st === 1 }),
      square('hq', a, f, [f[0] + 1, 0], st ? 'c' : 'k'),
      ...sh.labs(nm.map((x) => x.id)),
      sh.tag('ts', lerpP(a, b, 0.45), sT, [[-22, -6], [-27, 0]], { pen: quad ? 'a' : 'g' }),
      sh.tag('td', lerpP(a, f, 0.5), dT, [[23, 0], [27, 8]], { pen: st ? 'c' : 'k' }),
    ],
    p.k === 'pl' || p.k === 'll' ? '点 A から直線 ℓ へ、垂直な線分 AH と、ななめの線分 AB をひいた図' : `${p.k === 'pa' ? '平行四辺形' : '台形'} ABCD と、A から底辺へひいた垂線 AH`,
  );
}
const distK: Sub<DistP> = {
  kind: {
    k: 'dist',
    name: 'きょりと高さ',
    group: GROUP,
    sub: '点と直線・平行線・台形',
    form: '{a}\nまっすぐな線 {0} cm、\nななめの線（まわり道） {1} cm',
    f: [
      { name: 'まっすぐな線の長さ', ops: '.', size: 's' },
      { name: 'ななめの線の長さ', ops: '.', size: 's' },
    ],
    o: [{ name: '求めるもの', items: DKK.map((v) => ({ v, t: DKS[v].t })) }],
    ex: [vals('dist', [4, 5], ['pl']), vals('dist', [6, 9], ['pp']), vals('dist', [3, 4], ['ll']), vals('dist', [4, 5], ['pa']), vals('dist', [5, 6], ['tr'])],
  },
  read: (v) => {
    const d = rNum(v.f[0] ?? [], 'まっすぐな線の長さ', { min: 0, max: 999, noFrac: true }),
      s = rNum(v.f[1] ?? [], 'ななめの線の長さ', { min: 0, max: 999, noFrac: true });
    if (d.n <= 0 || s.n <= 0) throw new UserError('長さは、0 より大きい数にしてください');
    if (qnum(s) <= qnum(d)) throw new UserError('まっすぐな線が、いちばん短くなります。ななめの線の長さを、まっすぐな線より長くしてください');
    return { k: rOpt(v, 0, DKK), d, s };
  },
  fig: (p) => distFig(p),
  text: (p) => `${DKS[p.k].t}を求める`,
  ask: (p) => ({ text: `図で、**${DKS[p.k].q}**は、何 cm？` }),
  start: () => 'どの線分の長さが、きょりになるかを考える',
  solve(p) {
    const b = steps(),
      d = nMx(p.d, true),
      s = nMx(p.s, true),
      pp = p.k === 'pp',
      quad = p.k === 'pa' || p.k === 'tr';
    const good = pp ? '線分 $AB$' : '線分 $AH$';
    b.start([], { label: '問題の図', desc: pp ? '$A$ から $B$ へ行く、まっすぐな線と、まわり道がある。' : `$A$ から${quad ? '底辺' : '直線 $ℓ$'} へ、**垂直な線** $AH$ と、**ななめの線** $AB$ がある。`.replace('底辺 へ', '底辺へ'), goal: 'きょりになる線分をえらぶ', fig: distFig(p) });
    b.add([say(`${quad ? '高さ' : 'きょり'} ＝ ${good} の長さ`)], {
      label: `${quad ? '高さ' : 'きょり'}になる線分`,
      goal: 'どの線分の長さかを決める',
      desc: pp ? '**2点間のきょり**は、2つの点を結ぶ**線分の長さ**。' : p.k === 'pl' ? '**点と直線とのきょり**は、点から直線へ引いた**垂線の長さ**。' : p.k === 'll' ? '**平行な2直線の間のきょり**は、一方の直線の上の点から、もう一方へ引いた**垂線の長さ**。' : '**高さ**は、平行な2つの辺の間のきょり。底辺に**垂直**な線分の長さ。',
      fig: distFig(p, 1),
      quiz: choose(`${quad ? '高さ' : 'きょり'}を表しているのは、どれ？`, good, [
        pp ? ['まわり道の長さ', 'いちばん短い道は、どれかな'] : ['線分 $AB$', 'ななめに引くと、長くなってしまうよ。いちばん短い線は、どれかな'],
        pp ? ['線分とまわり道の、間の長さ', 'きょりは、いちばん短い道の長さだよ'] : ['$AH$ と $AB$ の、間の長さ', 'きょりは、いちばん短い線分の長さだよ'],
        !pp && ['線分 $BH$', `$BH$ は、$A$ から出ていないよ`],
      ]),
      why: pp
        ? why('なぜ、まっすぐの線ではかるの？', '2つの点を結ぶ線の中で、**いちばん短いのが線分**だから。', [{ fig: distFig(p, 1), note: '糸をピンと張ると、まっすぐになる。それがいちばん短い' }, { text: 'まわり道の長さは、道によって変わる。まっすぐの線分なら、長さは1つに決まる。' }])
        : why('なぜ、垂直な線ではかるの？', '点から直線へ引ける線は、何本もある。その中で、**いちばん短いのが、垂直な線**。', [{ fig: distFig(p, 1, { many: true }), note: '灰色の線は、どれも #c{緑の垂直な線}より長い' }, { text: `ななめの線は、かたむけるほど長くなる。垂直な線だけが、長さが1つに決まる。${quad ? '背の高さをはかるとき、体をまっすぐにするのと同じ。' : ''}` }], quad ? 'ななめの辺の長さを、高さとまちがえやすい。直角の印をさがそう。' : undefined),
    });
    b.add([pp ? eq('AB', `#c{${d}}'cm'`) : eq('AH', `#c{${d}}'cm'`)], {
      label: '長さを読む',
      goal: 'えらんだ線分の長さを読む',
      desc: `図から、${good} の長さは $${d}'cm'$。`,
      fig: distFig(p, 2),
      quiz: chooseVal(`${quad ? '高さ' : 'きょり'}は、何 cm？`, `$${d}'cm'$`, [
        [`$${s}'cm'$`, pp ? 'それは、まわり道の長さだよ' : 'それは、ななめの線の長さ。直角の印がある線を見よう'],
        [`$${nMx({ n: p.d.n * p.s.d + p.s.n * p.d.d, d: p.d.d * p.s.d }, true)}'cm'$`, 'たす必要はないよ。1つの線分の長さを読もう'],
      ]),
      why: p.k === 'll' || quad ? why('A でないところではかったら？', '平行な2直線の間は、**どこも同じはば**。どの点から垂線を引いても、同じ長さになる。', [{ fig: parFig(d), note: 'どの垂線も、同じ長さ' }]) : why('単位は、どうするの？', '図に書いてある単位を、そのままつける。', [{ text: `$${d}$ だけでは、長さが決まらない。$${d}'cm'$ と、単位までつけて答えよう。` }]),
    });
    return b.done({ answer: `**$${d}'cm'$**`, check: `${pp ? 'まわり道' : 'ななめの線'}の $${s}'cm'$ より短い。きょりは、いちばん短い長さだから、合っている。`, doneGoal: `${quad ? '高さ' : 'きょり'}が分かった！` });
  },
  make: (t) => {
    const k = t.pick(DKK),
      d = t.ri(3, 9);
    return vals('dist', [d, d + (k === 'pp' ? t.ri(2, 5) : t.ri(1, Math.max(1, Math.floor(d / 3))))], [k]);
  },
};
function parFig(d: string): Scene {
  const sh = new Sheet([[-8, -0.6], [8, 4.6]], { margin: 0, grid: false });
  return sh.scene([seg('u', [-7.4, 4], [7.4, 4], { par: 1 }), seg('d', [-7.4, 0], [7.4, 0], { par: 1 }), ...[-5, 0.8, 5.2].flatMap((x, i) => [seg(`v${i}`, [x, 4], [x, 0], { pen: 'c', w: 2.6 }), square(`q${i}`, [x, 4], [x, 0], [x + 1, 0]), sh.tag(`t${i}`, [x, 2], `${d}'cm'`, [[24, 0]])])], '平行な2直線の間に、同じ長さの垂線が3本ある図');
}
export const WORDS = { line, count, angname, ps, dist: distK };
