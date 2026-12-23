/* 立体の問題：長方形の紙の四すみを切って、ふたの無い箱を作る。
 *   見せ場は「紙が折れて、箱が立ち上がる」。真上から見た紙が、ななめから見た箱に、なめらかに変わる。
 *   色：紙の長さ（x）は青、底の長さは緑、切り取る正方形（高さ）はだいだい、容積・面積は紫。 */
import { Q, type Rat, qadd, qmul, qneg, qsub } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { dim, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { view3, type P3 } from '../../figure/solid.ts';
import { boxAt, sheet } from '../../figure/story.ts';
import { why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { Quad } from '../../kit/quad.ts';
import { Story, name } from '../../kit/story.ts';
import { rNum, vals } from '../../kit/vals.ts';
import { len, lenOf, sq, tooWide } from './land.ts';
import { approx, askAns, askE, askQ, lab, nd, num, nx, path, plus, r1, side, soft, solvePick, stamp, td, whyPick, type Rt, type Word } from './word.ts';

interface View {
  /** 紙のたて・よこと、切り取る正方形の1辺（図の中での割合） */
  A: number;
  B: number;
  h: number;
  /** 0 ひらいた紙、1 折りあげた箱 */
  t: number;
  /** 四すみを切り取ったか */
  cut: boolean;
  /** 長さの文字：紙のたて・紙のよこ・すみ・底のたて・底のよこ・箱の高さ */
  L: { pa?: string; pb?: string; c?: string; ba?: string; bb?: string; bh?: string };
  hot?: boolean;
  cap: string;
  ok?: boolean;
  alt: string;
}
function boxFig(v: View): Scene {
  const { A, B, h, t, cut, L } = v,
    k = Math.min(196 / B, 112 / A),
    cam = { yaw: 20 * t, pitch: 90 - 52 * t },
    CX = 163,
    CY = 82 + 14 * t;
  const px = (p: P3): [number, number] => {
    const [x, y] = view3([p[0] * k, p[1] * k, p[2] * k], cam);
    return [CX + x, CY - y];
  };
  const a = A / 2 - h,
    b = B / 2 - h,
    f = (Math.PI / 2) * t,
    o = h * Math.cos(f),
    z = h * Math.sin(f);
  const quad = (id: string, ps: P3[], pen: Pen, fill: number): El => path(id, ps.map(px), { pen, fill, w: 1.8, enter: 'none' });
  const els: El[] = [];
  /* 奥の面から順にかく */
  els.push(quad('base', [[-b, -a, 0], [b, -a, 0], [b, a, 0], [-b, a, 0]], 'c', v.hot ? 0.4 : 0.24));
  els.push(quad('back', [[-b, a, 0], [b, a, 0], [b, a + o, z], [-b, a + o, z]], 'a', 0.12));
  els.push(quad('left', [[-b, -a, 0], [-b, a, 0], [-b - o, a, z], [-b - o, -a, z]], 'a', 0.12));
  els.push(quad('right', [[b, -a, 0], [b, a, 0], [b + o, a, z], [b + o, -a, z]], 'a', 0.12));
  els.push(quad('front', [[-b, -a, 0], [b, -a, 0], [b, -a - o, z], [-b, -a - o, z]], 'a', 0.12));
  const X = CX - (B * k) / 2,
    Y = CY - (A * k) / 2,
    W = B * k,
    H = A * k,
    c = h * k;
  if (t === 0) {
    const corners: [number, number][] = [
      [X, Y],
      [X + W - c, Y],
      [X, Y + H - c],
      [X + W - c, Y + H - c],
    ];
    corners.forEach(([x, y], i) => {
      els.push(boxAt(`k${i}`, x, y, c, c, { pen: 'b', dash: true, fill: cut ? 0 : 0.2, w: 1.5, enter: 'none', ...(cut ? { o: 0.55 } : {}) }));
      if (L.c && (i === 1 || i === 2 || !cut)) els.push(lab(`kt${i}`, x + c / 2, y + c / 2, L.c, { size: Math.min(13, c * 0.62), pen: 'b', bold: true, enter: 'none' }));
    });
    if (L.pa) els.push(side('pa', 'l', [X, Y, W, H], L.pa, { pen: 'a' }));
    if (L.pb) els.push(side('pb', 't', [X, Y, W, H], L.pb, { pen: 'a' }));
    if (L.ba) els.push(lab('ba', X + W - c - 4, CY + 8, L.ba, { size: 13, pen: 'c', bold: true, anchor: 'r' }));
    if (L.bb) els.push(lab('bb', CX - 12, Y + c + 11, L.bb, { size: 13, pen: 'c', bold: true }));
  } else if (t === 1) {
    const at2 = (p: P3): readonly [number, number] => {
      const [x, y] = px(p);
      return [x, -y];
    };
    if (L.bb) els.push(dim('bbd', at2([b, -a, 0]), at2([-b, -a, 0]), L.bb, { pen: 'c', off: 13, size: 13.5, enter: 'fade' }));
    if (L.ba) els.push(dim('bad', at2([b, a, 0]), at2([b, -a, 0]), L.ba, { pen: 'c', off: L.ba.length > 4 ? 34 : L.ba.length > 2 ? 29 : 21, size: 13.5, enter: 'fade' }));
    if (L.bh) els.push(dim('bhd', at2([-b, -a, 0]), at2([-b, -a, h]), L.bh, { pen: 'b', off: 12, size: 13.5, enter: 'fade' }));
  }
  els.push(lab('cap', 163, 172, v.cap, { size: 14, bold: true, enter: 'none' }));
  if (v.ok !== undefined) els.push(stamp(292, 172, v.ok));
  return sheet(v.alt, [() => ({ els, h: 182 })]);
}
/** ことばだけの図：ありえない長さ */
function wrongFig(cap: string, rows: [string, string][]): Scene {
  const els: El[] = [boxAt('wb', 40, 34, 247, 24 + rows.length * 32, { pen: 'e', fill: 0.07, dash: true, enter: 'none' })];
  rows.forEach(([a, b], i) => els.push(lab(`wa${i}`, 96, 62 + i * 32, a, { size: 14.5 }), lab(`wv${i}`, 206, 62 + i * 32, b, { size: 17, pen: 'e', bold: true })));
  els.push(lab('cap', 150, 158, cap, { size: 14, bold: true, pen: 'e' }), stamp(292, 158, false));
  return sheet('解を入れると、長さが正の数にならない', [() => ({ els, h: 182 })]);
}
const shown = (mx: string, v: number): string => (/√/.test(mx) ? `"約"${r1(v)}` : mx);

/* ---- box：容積から、紙の大きさ ---- */

interface Box {
  d: Rat;
  h: Rat;
  V: Rat;
}
export const box: Word<Box> = {
  kind: {
    k: 'box',
    name: '箱の容積',
    group: '箱',
    sub: '四すみを切って、箱を作る',
    form: 'よこが、たてより {0} cm 長い長方形の紙。\n四すみから、1辺 {1} cm の正方形を\n切り取って箱を作る。\n容積（$"cm"^3$）は {2} 。\n紙のたての長さは？',
    f: [
      { name: '長さのちがい', ops: '.', size: 's' },
      { name: '切り取る正方形の1辺', ops: '.', size: 's' },
      { name: '容積', ops: '.', size: 'm' },
    ],
    ex: [vals('box', [5, 3, 150]), vals('box', [3, 2, 140]), vals('box', [0, 4, 144])],
    note: '紙が正方形のときは、長さのちがいを 0 にする',
  },
  make: (t) => {
    const h = t.ri(2, 4),
      d = t.pick([0, 2, 3, 4, 5, 6]),
      p = t.ri(4, 10);
    return vals('box', [d, h, h * p * (p + d)]);
  },
  read: (v) => ({ d: rNum(v.f[0], '長さのちがい', { min: 0, max: 1000 }), h: rNum(v.f[1], '切り取る正方形の1辺', { pos: true, max: 1000 }), V: rNum(v.f[2], '容積', { pos: true, max: 100000000 }) }),
  text: (p) => `${p.d.n ? `よこが${td(p.d)}cm長い紙` : '正方形の紙'}から、容積${td(p.V)}cm³の箱を作る`,
  ask: ({ d, h, V }) => `${d.n ? `よこが、たてより $${nd(d)}$ cm 長い長方形の紙がある。` : '正方形の紙がある。'}この紙の四すみから、1辺 $${nd(h)}$ cm の正方形を切り取り、折り曲げてふたの無い箱を作ると、容積が $${nd(V)}'cm'^3$ になった。${d.n ? 'はじめの紙のたての長さ' : 'はじめの紙の1辺の長さ'}を求めよう。`,
  start: ({ d }) => (d.n ? '紙のたての長さを求める' : '紙の1辺の長さを求める'),
  solve({ d, h, V }) {
    const s = new Story(),
      sqr = d.n === 0,
      h2 = qmul(h, Q(2)),
      eP = plus('x', d),
      eA = `x-${nd(h2)}`,
      eB = plus('x', qsub(d, h2)),
      N = nd(V),
      one = sqr ? '紙の1辺' : '紙のたて';
    /* 解が分かるまでの形。切り取る正方形の文字が読める大きさにする */
    const A0 = 10,
      B0 = sqr ? 10 : 15,
      h0 = 2.3;
    const cap = `容積 #d{${N}'cm'^3}`;
    const alt = `${sqr ? '正方形' : `よこがたてより${td(d)}cm長い長方形`}の紙の四すみに、1辺${td(h)}cmの正方形がある。容積は${td(V)}cm³`;
    const F = (st: number, t: number = 0): Scene =>
      boxFig({
        A: A0,
        B: B0,
        h: h0,
        t,
        cut: st >= 3,
        hot: st >= 6,
        cap,
        alt: alt + ['', '。紙のたてが x', '。紙のよこも x の式で書いてある', '。四すみを切り取った', '。底のたてとよこが x の式で書いてある', '。折りあげて箱にした', '。箱の容積の式ができる'][st],
        L: { c: nd(h), bh: nd(h), ...(st === 0 ? { pa: '？', pb: '？' } : { pa: 'x', pb: st >= 2 ? eP : '？' }), ...(st >= 3 ? { ba: eA } : {}), ...(st >= 4 ? { bb: eB } : {}) },
      });
    s.draw(F(0), { desc: `だいだいの正方形を切り取って、点線で折ると、箱になる` });
    s.let(one, 'cm', {
      fig: F(1),
      ng: [
        ['切り取る正方形の1辺', `$${nd(h)}$ cm と、もう分かっているよ`],
        ['箱の容積', `$${N}'cm'^3$ と、もう分かっているよ`],
        ['箱の高さ', `切り取る正方形の1辺と同じだから、もう分かるよ`],
      ],
      line: `${one}の長さを $#a{x}$ cm とする`,
    });
    if (!sqr)
      s.put(name('紙のよこ', eP), {
        label: '紙のよこを x で表す',
        goal: 'たてとのちがいから、よこを x で書く',
        desc: `よこは、たてより $${nd(d)}$ cm 長い`,
        fig: F(2),
        quiz: askE('紙のよこは、何 cm？', eP, [
          [`x-${nd(d)}`, 'よこのほうが長いよ'],
          [nx(d), '何倍かではなく、いくつ長いかを見よう'],
          [plus('x', qmul(d, Q(2))), 'ちがいは、1回だけたすよ'],
        ]),
      });
    s.put(name('底のたて', eA), {
      label: '底のたてを x で表す',
      goal: '四すみを切ったあとの、底の長さを書く',
      desc: `両がわから $${nd(h)}$ cm ずつ切るので、$2$ つ分の $${nd(h2)}$ cm をひく`,
      fig: F(3),
      quiz: askE('箱の底のたては、何 cm？', eA, [
        [`x-${nd(h)}`, '切り取る所は、片がわだけかな？ 図の両はしを見よう'],
        [`x+${nd(h2)}`, '切り取ると、底は紙よりせまくなるよ'],
        [`x-${nd(qmul(h, Q(4)))}`, '四すみのうち、たての長さにかかわるのは、上と下の2つだよ'],
      ]),
      why: why('なぜ、2つ分もひくの？', 'たての辺の**両はし**に、切り取る正方形があるから。', [{ lines: ctr(`x-${nd(h)}-${nd(h)}=${eA}`), note: '上のすみの分と、下のすみの分' }, { fig: F(3), note: '緑の所が、箱の底になる' }], '片方しかひかないのが、いちばん多いまちがい。'),
    });
    s.put([name('底のたて', eA), sqr ? name('底のよこ', eB) : name('底のよこ', `(${eP})-${nd(h2)}=${eB}`)], {
      label: '底のよこを x で表す',
      goal: '底のよこの長さも、x の式で書く',
      desc: sqr ? '紙が正方形だから、底のたてとよこは同じ長さ' : `紙のよこ $${eP}$ cm からも、両がわの $${nd(h2)}$ cm をひく`,
      fig: F(4),
      quiz: askE('箱の底のよこは、何 cm？', eB, [
        [sqr ? `x-${nd(h)}` : plus('x', qsub(d, h)), '切り取る所は、右と左の両方にあるよ'],
        sqr ? null : [eP, 'それは、切り取る前の長さだよ'],
        sqr ? ['x', 'それは、切り取る前の長さだよ'] : [eA, 'それは、底のたての長さだよ'],
      ]),
    });
    s.b.add([name('底のたて', eA), name('底のよこ', eB), name('箱の高さ', nd(h))], {
      label: '折って、箱にする',
      goal: '箱の高さを見つける',
      desc: `切り取った正方形の1辺 $${nd(h)}$ cm が、そのまま箱の高さになる`,
      fig: F(5, 1),
      tween: (u) => F(5, soft(u)),
      ms: 2200,
      quiz: askE('この紙を折ると、箱の高さは何 cm？', nd(h), [
        [nd(h2), '折りあげるのは、片がわの分だけだよ'],
        [eA, 'それは、底のたての長さだよ'],
        ['x', 'それは、もとの紙の長さだよ'],
      ]),
      why: why('なぜ、切り取った長さが高さになるの？', '折りあげる部分の**はば**が、切り取った正方形の1辺と同じだから。', [{ play: [F(5, 0), F(5, 0.5), F(5, 1)], note: '青い部分が立ち上がって、箱のかべになる' }]),
    });
    const L = `${nd(h) === '1' ? '' : nd(h)}(${eA})(${eB})`.replace(`(${eA})(${eA})`, `(${eA})^2`);
    s.equate(eq(L, N), {
      same: '箱の容積',
      desc: `高さ×底のたて×底のよこが、$${N}$ になる`,
      fig: F(6, 1),
      quiz: askQ(`${L}=${N}`, [
        num(h) === 1 ? null : [`(${eA})(${eB})=${N}`, '容積だから、高さもかけるよ'],
        [`${nd(h) === '1' ? '' : nd(h)}x${br2(eP)}=${N}`, 'それだと、切り取る前の紙の大きさになっているよ'],
        [`${nd(h) === '1' ? '' : nd(h)}(x-${nd(h)})${br2(plus('x', qsub(d, h)))}=${N}`, '切り取る所は、両がわにあるよ'],
      ]),
      why: why('容積は、どう計算するの？', '**たて × よこ × 高さ**。高さは数なので、式の前に書く。', [{ lines: ctr(`(${eA})×(${eB})×${nd(h)}`), note: 'かける順番を変えて、数を前に出す' }, { fig: F(6, 1), note: '緑の底に、高さをかける' }], '高さをかけわすれると、底の面積の式になってしまう。'),
    });
    const good = solvePick(s, new Quad(L, N), {
      what: `${one}の長さ`,
      judge: (r) => {
        const a = r.v - num(h2),
          b = a + num(d),
          ok = a > 1e-9 && b > 1e-9;
        const real = (): Scene => boxFig({ A: r.v, B: r.v + num(d), h: num(h), t: 1, cut: true, cap, ok: true, alt: '解を入れて折った箱。問題に合う', L: { ba: shown(r.lin(1, qneg(h2)), a), bb: shown(r.lin(1, qsub(d, h2)), b), bh: nd(h) } });
        return {
          ok,
          say: ok ? `底は $${r.lin(1, qneg(h2))}$ cm と $${r.lin(1, qsub(d, h2))}$ cm。正の数だから、箱が作れる` : r.v <= 1e-9 ? `$${r.mx}$ は${r.v < -1e-9 ? '負の数' : '$0$'}。紙の長さにはならない` : `紙が $${r.mx}$ cm しかないと、$${nd(h)}$ cm の正方形を2つ切り取れない`,
          hint: `その長さの紙から、1辺 $${nd(h)}$ cm の正方形を、両がわで切り取れるかな？`,
          fig: ok ? real() : r.v > 1e-9 ? tooWide([one, r.v, lenOf(r, 1, 'cm')], ['切る2つ分', num(h2), len(h2, 'cm')]) : wrongFig('長さが正の数でない', [[one, `${shown(r.mx, r.v)} 'cm'`], ['底のたて', `${shown(r.lin(1, qneg(h2)), a)} 'cm'`]]),
          ...(ok && r.rat ? { lines: [ctr(`${nd(h)}×${r.lin(1, qneg(h2))}×${r.lin(1, qsub(d, h2))}=${N}`)] } : {}),
        };
      },
      why: whyPick(`両がわで $${nd(h)}$ cm ずつ切るので、紙は **${td(h2)} cm より長い**はずだから。`, [{ text: '底のたてとよこが、どちらも正の数にならないと、箱は作れない。' }, { text: '負の数どうしをかけると正の数になるから、ありえない長さでも、式は成り立ってしまう。' }]),
    });
    const g = good[0];
    s.answer(`$${g.mx}'cm'$${approx(g.mx, g.v, 'cm')}`, {
      desc: `$x$ は、${one}の長さだった`,
      quiz: askAns(`$${g.mx}'cm'$`, [
        [`$${g.lin(1, qneg(h2))}'cm'$`, 'それは、箱の底のたての長さだよ'],
        sqr ? null : [`$${g.lin(1, d)}'cm'$`, 'それは、紙のよこの長さだよ'],
        [`$${g.lin(1, qneg(h))}'cm'$`, 'もう一度、x が何だったかを見なおそう'],
      ]),
    });
    return s.done({ check: g.rat ? `紙から順に作ってみる。紙は $${nd(g.rat)}$ cm と $${nd(qadd(g.rat, d))}$ cm。底は $${nd(h2)}$ cm ずつ短くなって $${g.lin(1, qneg(h2))}$ cm と $${g.lin(1, qsub(d, h2))}$ cm。底の面積は $${nd(qmul(qsub(g.rat, h2), qadd(g.rat, qsub(d, h2))))}$ cm²、容積はその $${nd(h)}$ 倍で $${N}$ cm³。` : `およその数で確かめる。底は約 $${r1(g.v - num(h2))}$ cm と約 $${r1(g.v + num(d) - num(h2))}$ cm。高さ $${nd(h)}$ をかけると、およそ $${N}$ cm³。` });
  },
};
const br2 = (e: string): string => (e === 'x' ? 'x' : `(${e})`);

/* ---- cut：底の面積から、切り取る長さ ---- */

interface Cut {
  a: Rat;
  b: Rat;
  S: Rat;
}
export const cut: Word<Cut> = {
  kind: {
    k: 'cut',
    name: '切り取る長さ',
    group: '箱',
    sub: '底の面積から、切る長さ',
    form: 'たて {0} cm、よこ {1} cm の紙の四すみから、\n同じ大きさの正方形を切り取って箱を作ると、\n底の面積（$"cm"^2$）は {2} 。\n切り取る正方形の1辺は？',
    f: [
      { name: '紙のたて', ops: '.', size: 's' },
      { name: '紙のよこ', ops: '.', size: 's' },
      { name: '底の面積', ops: '.', size: 'm' },
    ],
    ex: [vals('cut', [12, 16, 96]), vals('cut', [10, 14, 60]), vals('cut', [20, 20, 196])],
  },
  make: (t) => {
    const x = t.ri(1, 4),
      p = t.ri(5, 12),
      q = p + t.ri(1, 8);
    return vals('cut', [p + 2 * x, q + 2 * x, p * q]);
  },
  read: (v) => {
    const a = rNum(v.f[0], '紙のたて', { pos: true, max: 10000 }),
      b = rNum(v.f[1], '紙のよこ', { pos: true, max: 10000 }),
      S = rNum(v.f[2], '底の面積', { pos: true, max: 100000000 }),
      all = qmul(a, b);
    if (num(S) >= num(all)) throw new UserError(`紙の面積は ${td(all)}cm² です。底の面積は、それより小さい数にしてください`);
    return { a, b, S };
  },
  text: (p) => `${td(p.a)}cm×${td(p.b)}cmの紙で、底が${td(p.S)}cm²の箱を作る`,
  ask: ({ a, b, S }) => `たて $${nd(a)}$ cm、よこ $${nd(b)}$ cm の長方形の紙がある。四すみから同じ大きさの正方形を切り取り、折り曲げてふたの無い箱を作る。底の面積を $${sq(S, 'cm')}$ にするには、切り取る正方形の1辺を何 cm にすればよい？`,
  start: () => '切り取る正方形の1辺の長さを求める',
  solve({ a, b, S }) {
    const s = new Story(),
      eA = `${nd(a)}-2x`,
      eB = `${nd(b)}-2x`,
      N = nd(S);
    const k = Math.min(1.7, Math.max(0.8, num(b) / num(a)));
    const F = (st: number, t: number = 0, r?: Rt): Scene =>
      boxFig({
        A: r ? num(a) : 10,
        B: r ? Math.min(num(a) * 2.2, Math.max(num(a) * 0.6, num(b))) : 10 * k,
        h: r ? r.v : 2.3,
        t,
        cut: st >= 2,
        hot: st === 5,
        cap: `底の面積 #c{${sq(S, 'cm')}}`,
        ...(r ? { ok: true } : {}),
        alt: `たて${td(a)}cm、よこ${td(b)}cmの紙の四すみに、同じ大きさの正方形がある${['', '。正方形の1辺が x', '。底のたてが x の式で書いてある', '。底のたてとよこが x の式で書いてある', '。折りあげて箱にした', '。底の面積の式ができる'][st]}${r ? '。解を入れると合う' : ''}`,
        L: { pa: len(a, 'cm'), pb: len(b, 'cm'), ...(st >= 1 ? { c: 'x', bh: 'x' } : { c: '？' }), ...(st >= 2 ? { ba: r ? shown(r.lin(-2, a), num(a) - 2 * r.v) : eA } : {}), ...(st >= 3 ? { bb: r ? shown(r.lin(-2, b), num(b) - 2 * r.v) : eB } : {}), ...(r ? { bh: shown(r.mx, r.v) } : {}) },
      });
    s.draw(F(0), { desc: 'だいだいの正方形を切り取って折ると、緑の所が箱の底になる' });
    s.let('切り取る正方形の1辺', 'cm', {
      desc: '分からない数を $x$ と書く。図では、四すみの正方形（だいだい）の1辺',
      fig: F(1),
      ng: [
        ['紙のたての長さ', `$${nd(a)}$ cm と、もう分かっているよ`],
        ['底の面積', `$${sq(S, 'cm')}$ と、もう分かっているよ`],
        ['紙の面積', 'たてとよこが分かっているから、計算で出せるよ'],
      ],
    });
    s.put(name('底のたて', eA), {
      label: '底のたてを x で表す',
      goal: '四すみを切ったあとの、底の長さを書く',
      desc: `紙のたて $${nd(a)}$ cm から、上と下の $x$ cm を $2$ つ分ひく`,
      fig: F(2),
      quiz: askE('箱の底のたては、何 cm？', eA, [
        [`${nd(a)}-x`, '切り取る所は、上だけかな？ 下も見よう'],
        [`${nd(a)}-4x`, '四すみのうち、たての長さにかかわるのは2つだよ'],
        [`${nd(b)}-2x`, `$${nd(b)}$ cm は、紙のよこの長さだよ`],
      ]),
      why: why('なぜ、2x をひくの？', 'たての辺の**両はし**に、切り取る正方形があるから。', [{ lines: ctr(`${nd(a)}-x-x=${eA}`), note: '上のすみの分と、下のすみの分' }], '片方しかひかないのが、いちばん多いまちがい。'),
    });
    s.put([name('底のたて', eA), name('底のよこ', eB)], {
      label: '底のよこを x で表す',
      goal: '底のよこの長さも、x の式で書く',
      desc: `紙のよこ $${nd(b)}$ cm からも、左と右の $2x$ cm をひく`,
      fig: F(3),
      quiz: askE('箱の底のよこは、何 cm？', eB, [
        [`${nd(b)}-x`, '切り取る所は、右と左の両方にあるよ'],
        [`${nd(b)}+2x`, '切り取ると、底は紙よりせまくなるよ'],
        [nd(b), 'それは、切り取る前の長さだよ'],
      ]),
    });
    const L = `(${eA})(${eB})`.replace(`(${eA})(${eA})`, `(${eA})^2`);
    s.b.add([name('底のたて', eA), name('底のよこ', eB)], { label: '折って、箱にする', goal: 'どこが箱の底になるかを見る', desc: '青い部分が立ち上がり、緑の部分が底になる', fig: F(4, 1), tween: (u) => F(4, soft(u)), ms: 2200 });
    s.equate(eq(L, N), {
      same: '箱の底の面積',
      desc: `底のたて×よこが、$${N}$ になる`,
      fig: F(5, 1),
      quiz: askQ(`${L}=${N}`, [
        [`(${nd(a)}-x)(${nd(b)}-x)=${N}`, '切り取る所は、両がわにあるよ'],
        [`${nd(qmul(a, b))}-4x=${N}`, '切り取る正方形の面積は、$x$ ではなく $x^2$ だよ'],
        [`${nd(qmul(a, b))}-4x^2=${N}`, 'それは、切り取ったのこり全部の面積。立ち上がる部分も入っているよ'],
        [`${nd(qmul(a, b))}-${nd(S)}=x^2`, '立ち上がる部分の面積も、考えないといけないよ'],
      ]),
      why: why('紙の面積から、四すみをひくのでは、だめ？', 'それだと、**かべになる部分**まで底の面積に入ってしまう。', [{ fig: F(5, 1), note: '底は、緑の長方形だけ' }]),
    });
    const [g] = solvePick(s, new Quad(L, N), {
      what: '切り取る長さ',
      judge: (r) => {
        const small = num(a) <= num(b) ? a : b,
          ok = r.v > 0 && num(small) - 2 * r.v > 1e-9;
        return {
          ok,
          say: ok ? `底は $${r.lin(-2, a)}$ cm と $${r.lin(-2, b)}$ cm。どちらも正の数で、箱が作れる` : `両がわで $${r.lin(2, 0)}$ cm も切ることになる。$${nd(small)}$ cm の紙からは切り取れない`,
          hint: `その長さの正方形を、$${nd(small)}$ cm の辺の両がわから切り取れるかな？`,
          fig: ok ? F(3, 1, r) : tooWide([num(a) <= num(b) ? '紙のたて' : '紙のよこ', num(small), len(small, 'cm')], ['切る2つ分', 2 * r.v, lenOf(r, 2, 'cm')]),
          ...(ok && r.rat ? { lines: [ctr(`${r.lin(-2, a)}×${r.lin(-2, b)}=${N}`)] } : {}),
        };
      },
      why: whyPick('両がわから切るので、切り取る長さは、**紙の短い辺の半分より短い**はずだから。', [{ text: `短い辺は $${nd(num(a) <= num(b) ? a : b)}$ cm。だから $x$ は $0$ より大きく、$${nd(qmul(num(a) <= num(b) ? a : b, Q(1, 2)))}$ より小さい。` }], '正の数でも、合わないことがある。$x$ が取れる範囲を考えよう。'),
    });
    s.answer(`$${g.mx}'cm'$${approx(g.mx, g.v, 'cm')}`, {
      desc: '$x$ は、切り取る正方形の1辺だった',
      quiz: askAns(`$${g.mx}'cm'$`, [
        [`$${g.lin(2, 0)}'cm'$`, 'それは、両がわを合わせた長さだよ'],
        [`$${g.lin(-2, a)}'cm'$`, 'それは、箱の底のたての長さだよ'],
        [`$${g.mx}'cm'^2$`, 'きかれているのは、面積ではなく、長さだよ'],
      ]),
    });
    return s.done({ check: g.rat ? `広さをたして確かめる。底 $${N}$、立ち上がる部分 $2×${nd(g.rat)}×(${g.lin(-2, a)}+${g.lin(-2, b)})=${nd(qmul(qmul(g.rat, Q(2)), qadd(qsub(a, qmul(g.rat, Q(2))), qsub(b, qmul(g.rat, Q(2))))))}$、四すみ $4×${nd(qmul(g.rat, g.rat))}=${nd(qmul(Q(4), qmul(g.rat, g.rat)))}$。ぜんぶで $${nd(qmul(a, b))}$ cm² になり、紙の面積と合う。` : `およその数で確かめる。底は約 $${r1(num(a) - 2 * g.v)}$ cm と約 $${r1(num(b) - 2 * g.v)}$ cm。かけると、およそ $${N}$ cm²。` });
  },
};
