/* 面積の問題①：土地の中の道のはば・写真のまわりのわく。
 *   見せ場は「道を、はしによせる」。分かれていた花だんが、すべって集まって、1つの長方形になる。
 *   色：道（わく）＝ x は青、花だん（のこり）は緑。文と式の色も、これに合わせる。 */
import { type Rat, qadd, qmul, qsub, Q } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { El, Scene } from '../../figure/scene.ts';
import { bars, boxAt, sheet, type Block } from '../../figure/story.ts';
import { choose, why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { Quad } from '../../kit/quad.ts';
import { Story, name } from '../../kit/story.ts';
import { rNum, rOpt, vals } from '../../kit/vals.ts';
import { approx, askAns, askE, askQ, lab, nd, num, nx, r1, side, solvePick, stamp, td, whyPick, type Rt, type Word } from './word.ts';

/** 図の中の四角の大きさ（px）。極端に細長い土地は、見やすい形にとどめる */
export function fitBox(a: number, b: number, W: number, H: number): [number, number] {
  const k = Math.min(2.3, Math.max(0.75, b / a));
  return k > W / H ? [W, W / k] : [H * k, H];
}
/** 「12m」のような、図の中の長さ */
export const len = (v: Rat | number, u: string): string => `${nd(v)}'${u}'`;
export const sq = (v: Rat | number, u: string): string => `${nd(v)}'${u}'^2`;

/* ---- road：道のはば ---- */

interface Road {
  a: Rat;
  b: Rat;
  S: Rat;
  /** よこの道・たての道の本数 */
  p: number;
  q: number;
  know: 'rest' | 'way';
}
/** st：0 はじめ、1 x、2 よこの道をよせた、3 たての道もよせた、4 のこりのたて、5 のこりのよこ、6 面積の式。r は、解を入れたとき */
function roadFig(R: Road, st: number, r?: Rt): Scene {
  const { a, b, p, q } = R,
    [W, H] = fitBox(num(a), num(b), 206, 108),
    X = 163 - W / 2,
    Y = 24;
  const wy = r ? Math.max(3, (H * r.v) / num(a)) : p > 1 ? 13 : 17,
    wx = r ? Math.max(3, (W * r.v) / num(b)) : q > 1 ? 13 : 17;
  const up = st >= 2,
    left = st >= 3;
  const bh = (H - p * wy) / (p + 1),
    bw = (W - q * wx) / (q + 1);
  const rowY = (i: number): number => Y + (up ? p * wy + i * bh : i * (bh + wy)),
    colX = (j: number): number => X + (left ? q * wx + j * bw : j * (bw + wx)),
    roadY = (k: number): number => Y + (up ? k * wy : (k + 1) * bh + k * wy),
    roadX = (k: number): number => X + (left ? k * wx : (k + 1) * bw + k * wx);
  const els: El[] = [boxAt('land', X, Y, W, H, { w: 2, enter: 'none' })];
  for (let i = 0; i <= p; i++) for (let j = 0; j <= q; j++) els.push(boxAt(`b${i}${j}`, colX(j), rowY(i), bw, bh, { pen: 'c', fill: st === 6 ? 0.38 : 0.26, line: false, enter: 'none' }));
  for (let k = 0; k < p; k++) els.push(boxAt(`h${k}`, X, roadY(k), W, wy, { pen: 'a', fill: 0.3, line: false, enter: 'none' }));
  for (let k = 0; k < q; k++) els.push(boxAt(`v${k}`, roadX(k), Y, wx, H, { pen: 'a', fill: 0.3, line: false, enter: 'none' }));
  els.push(side('da', 'l', [X, Y, W, H], len(a, 'm')), side('db', 't', [X, Y, W, H], len(b, 'm')));
  const x = r ? (r.rat ? nd(r.rat) : r1(r.v)) : 'x';
  if (st >= 1) {
    for (let k = 0; k < p; k++) els.push(lab(`xh${k}`, X + W + (r ? 13 : 10) + (r && wy < 15 ? k * 14 : 0), roadY(k) + wy / 2, x, { size: 13.5, pen: 'a', bold: true }));
    for (let k = 0; k < q; k++) els.push(lab(`xv${k}`, roadX(k) + wx / 2, Y + H + 11 + (r && wx < 15 ? k * 15 : 0), x, { size: 13.5, pen: 'a', bold: true }));
  }
  const bed = [X + q * wx, Y + p * wy, W - q * wx, H - p * wy] as const;
  if (st >= 4 && !r) els.push(side('dp', 'r', bed, `${nd(a)}-${nx(p)}`, { pen: 'c', off: 14 }));
  if (st >= 5 && !r) els.push(side('dq', 'b', bed, `${nd(b)}-${nx(q)}`, { pen: 'c', off: 14 }));
  if (r && st >= 5) els.push(side('dp', 'r', bed, r.rat ? r.lin(-p, a) : r1(num(a) - p * r.v), { pen: 'c', off: 14 }), side('dq', 'b', bed, r.rat ? r.lin(-q, b) : r1(num(b) - q * r.v), { pen: 'c', off: 14 }));
  const rest = R.know === 'rest' || st >= 6 || r;
  els.push(lab('cap', 163, Y + H + 42, rest ? `花だん #c{${sq(R.know === 'rest' ? R.S : qsub(qmul(a, b), R.S), 'm')}}` : `道 #a{${sq(R.S, 'm')}}`, { size: 14.5, bold: true, enter: 'none' }));
  if (r) els.push(stamp(285, Y + H + 38, true));
  return sheet(`たて${td(a)}m、よこ${td(b)}mの土地の図。よこの道が${p}本、たての道が${q}本${['。道のはばは分からない', '。道のはばは x', '。よこの道を上のはしによせた', '。道をぜんぶはしによせると、花だんが1つの長方形になる', '。花だんのたてが x の式で書いてある', '。花だんのたてとよこが x の式で書いてある', '。花だんの面積が分かっている'][Math.min(6, st)]}${r ? '。解を入れると、土地の中におさまる' : ''}`, [() => ({ els, h: Y + H + 52 })], { min: 176 });
}
/** 合わない解：道のはば（本数ぶん）と、土地の長さを、帯でくらべる。[名前, 長さ, 図の文字] を2つ渡す */
export function tooWide([landName, L, landTxt]: readonly [string, number, string], [what, v, txt]: readonly [string, number, string]): Scene {
  const B = (y: number): Block =>
    bars(
      'big',
      [
        { name: landName, parts: [{ n: L, v: landTxt, pen: 'c' }] },
        { name: what, parts: [{ n: v, v: txt, pen: 'e', hot: true }] },
      ],
      { y, h: 32, gap: 18, nameW: 74, max: Math.max(v, L) * 1.02 },
    );
  return sheet(`${landName}の帯より、${what}の帯のほうが長い`, [(y) => ({ els: [lab('cmp', 163, y + 16, '長さをくらべる', { size: 13, pen: 'g' })], h: y + 26 }), B, (y) => ({ els: [lab('cap', 163, y + 18, 'はみ出してしまう', { size: 14.5, pen: 'e', bold: true }), stamp(285, y + 18, false)], h: y + 30 })], { min: 176 });
}
/** 解の何倍かの長さの文字。√ のときは、およその小数にする */
export const lenOf = (r: Rt, k: number, u: string): string => (r.rat ? `${r.lin(k, 0)}'${u}'` : `"約"${r1(k * r.v)}'${u}'`);

export const road: Word<Road> = {
  kind: {
    k: 'road',
    name: '道のはば',
    group: '面積と長さ',
    sub: '土地の中に、同じはばの道',
    form: 'たて {0} m、よこ {1} m の土地に、\n同じはばの道を、\nよこに{a}、たてに{b}つくる。\n{c}面積（$"m"^2$）は {2} 。\n道のはばは？',
    f: [
      { name: '土地のたて', ops: '.', size: 's' },
      { name: '土地のよこ', ops: '.', size: 's' },
      { name: '面積', ops: '.', size: 'm' },
    ],
    o: [
      { name: 'よこの道の本数', items: ['1', '2', '3'].map((v) => ({ v, t: `${v}本` })) },
      { name: 'たての道の本数', items: ['1', '2', '3'].map((v) => ({ v, t: `${v}本` })) },
      {
        name: '分かっている面積',
        items: [
          { v: 'rest', t: '道をのぞいた' },
          { v: 'way', t: '道の' },
        ],
      },
    ],
    ex: [vals('road', [20, 30, 504], ['1', '1', 'rest']), vals('road', [18, 28, 384], ['1', '2', 'rest']), vals('road', [15, 20, 66], ['1', '1', 'way'])],
  },
  make: (t) => {
    const p = t.pick([1, 1, 1, 2]),
      q = p === 2 ? 1 : t.pick([1, 1, 2]),
      x = t.ri(1, p + q > 2 ? 3 : 4);
    const a = t.ri(6, 12) * (t.chance(0.5) ? 2 : 1) + p * x + (x > 2 ? 4 : 0),
      b = a + t.ri(2, 14),
      S = (a - p * x) * (b - q * x);
    return t.chance(0.25) ? vals('road', [a, b, a * b - S], [String(p), String(q), 'way']) : vals('road', [a, b, S], [String(p), String(q), 'rest']);
  },
  read: (v) => {
    const a = rNum(v.f[0], '土地のたて', { pos: true, max: 10000 }),
      b = rNum(v.f[1], '土地のよこ', { pos: true, max: 10000 }),
      S = rNum(v.f[2], '面積', { pos: true, max: 100000000 }),
      all = qmul(a, b);
    if (num(S) >= num(all)) throw new UserError(`土地ぜんたいの面積は ${td(all)}m² です。面積は、それより小さい数にしてください`);
    return { a, b, S, p: Number(rOpt(v, 0, ['1', '2', '3'] as const)), q: Number(rOpt(v, 1, ['1', '2', '3'] as const)), know: rOpt(v, 2, ['rest', 'way'] as const) };
  },
  text: (p) => `${td(p.a)}m×${td(p.b)}mの土地：${p.know === 'rest' ? '道をのぞいた' : '道の'}面積が${td(p.S)}m²`,
  ask: ({ a, b, S, p, q, know }) => `たて $${nd(a)}$ m、よこ $${nd(b)}$ m の長方形の土地に、同じはばの道を、よこに $${p}$ 本、たてに $${q}$ 本つくり、のこりを花だんにした。${know === 'rest' ? '花だんの面積' : '道の面積'}は $${sq(S, 'm')}$ だった。道のはばを求めよう。`,
  start: () => '道のはばを求める',
  solve(R) {
    const { a, b, S, p, q, know } = R,
      s = new Story(),
      F = (n: number, r?: Rt): Scene => roadFig(R, n, r),
      eA = `${nd(a)}-${nx(p)}`,
      eB = `${nd(b)}-${nx(q)}`,
      all = qmul(a, b),
      rest = know === 'rest' ? S : qsub(all, S);
    s.draw(F(0), { desc: `土地に、よこの道（青）が $${p}$ 本、たての道が $${q}$ 本ある。花だん（緑）は、道でいくつかに分かれている` });
    s.let('道のはば', 'm', {
      fig: F(1),
      ng: [
        ['道の長さ', `道は、土地のはしからはしまで。$${nd(a)}$ m と $${nd(b)}$ m と分かっているよ`],
        [know === 'rest' ? '花だんの面積' : '道の面積', `$${sq(S, 'm')}$ と、もう分かっているよ`],
        ['土地の面積', `たてとよこが分かっているから、計算で出せるよ`],
      ],
    });
    s.b.group({
      label: '道をはしによせる',
      goal: '花だんを、1つの長方形にまとめる',
      desc: '道をはしによせると、花だんが1つの長方形になる',
      quiz: choose('道をはしによせると、花だんの面積は？', '変わらない', [
        ['ふえる', '道のはばも長さも、動かす前と同じだよ'],
        ['へる', '花だんの切れはしは、1つもなくなっていないよ'],
      ]),
    });
    const whyMove = why('道を、はしによせていいの？', '道を動かしても、**道の面積も、花だんの面積も変わらない**から。', [
      { play: [F(1), F(2), F(3)], note: '花だんの切れはしは、形も大きさも変わらずに、すべって集まるだけ' },
      { text: `よせないで、分かれた花だんを $${(p + 1) * (q + 1)}$ つとも計算しようとすると、とてもたいへん。` },
    ], '道の面積を1本ずつひくやり方だと、交わった所を2回ひいてしまうまちがいが多い。よせれば、その心配がない。');
    s.b.step([], { label: 'よこの道を上へ', desc: `よこの道を上のはしへ。花だんは、下に集まる`, fig: F(2), ms: 1300, why: whyMove });
    s.b.step([], { label: 'たての道を左へ', desc: `たての道を左のはしへ。花だんが、**1つの長方形**になった`, fig: F(3), ms: 1300 });
    s.put(name('花だんのたて', eA), {
      label: '花だんのたてを x で表す',
      goal: '集まった花だんの、たての長さを書く',
      desc: `土地のたて $${nd(a)}$ m から、よこの道 $${p}$ 本分の $${nx(p)}$ m をひく`,
      fig: F(4),
      quiz: askE('花だんのたては、何 m？', eA, [
        [`${nd(a)}+${nx(p)}`, '道の分だけ、花だんはせまくなるよ'],
        p > 1 ? [`${nd(a)}-x`, `よこの道は $${p}$ 本あるよ`] : [`${nd(a)}-2x`, 'よこの道は、何本あるかな？'],
        [`${nd(b)}-${nx(p)}`, `$${nd(b)}$ m は、土地のよこの長さだよ`],
      ]),
      why: why('たての長さなのに、なぜ「よこの道」をひくの？', 'よこにのびる道は、土地の**たての長さ**を、はばの分だけ使うから。', [{ fig: F(4), note: `左はしの $${nd(a)}$ m のうち、青い所が道、緑の所が花だん` }]),
    });
    s.put([name('花だんのたて', eA), name('花だんのよこ', eB)], {
      label: '花だんのよこを x で表す',
      goal: '集まった花だんの、よこの長さを書く',
      desc: `土地のよこ $${nd(b)}$ m から、たての道 $${q}$ 本分の $${nx(q)}$ m をひく`,
      fig: F(5),
      quiz: askE('花だんのよこは、何 m？', eB, [
        q > 1 ? [`${nd(b)}-x`, `たての道は $${q}$ 本あるよ`] : [`${nd(b)}-2x`, 'たての道は、何本あるかな？'],
        [`${nd(b)}+${nx(q)}`, '道の分だけ、花だんはせまくなるよ'],
        [`${nd(a)}-${nx(q)}`, `$${nd(a)}$ m は、土地のたての長さだよ`],
      ]),
    });
    if (know === 'way')
      s.b.add([name('土地の面積', `${nd(a)}×${nd(b)}=${nd(all)}`), name('花だんの面積', `${nd(all)}-${nd(S)}=${nd(rest)}`)], {
        label: '花だんの面積を求める',
        goal: '道の面積から、花だんの面積を出す',
        desc: `土地ぜんたいの $${nd(all)}$ から、道の $${nd(S)}$ をひく`,
        fig: F(6),
        quiz: askE('花だんの面積は、どれ？', `${nd(all)}-${nd(S)}`, [
          [nd(S), 'それは、道の面積だよ'],
          [`${nd(all)}+${nd(S)}`, '道は、土地の中にあるよ'],
          [nd(all), 'それは、土地ぜんたいの面積だよ'],
        ]),
        why: why('道の面積から、直接式を作ってもいいの？', `作れる。ただし、道が**交わった所**を2回数えないように、気をつける。`, [{ lines: ctr(p === 1 && q === 1 ? `${nx(b)}+${nx(a)}-x^2=${nd(S)}` : `${nx(qmul(b, Q(p)))}+${nx(qmul(a, Q(q)))}-${nx(p * q, 'x^2')}=${nd(S)}`), note: `交わった所 $${nx(p * q, 'x^2')}$ を、1回分だけひいておく。花だんの面積にすれば、この心配がない` }]),
      });
    const L = `(${eA})(${eB})`,
      N = nd(rest);
    s.equate(eq(L, N), {
      same: '花だんの面積',
      desc: `花だんのたて×よこが、$${N}$ になる`,
      fig: F(6),
      quiz: askQ(`${L}=${N}`, [
        know === 'way' ? [`${L}=${nd(S)}`, `$${nd(S)}$ は、道の面積だよ。左辺は、どこの面積かな？`] : [`${L}=${nd(all)}`, `$${nd(all)}$ は、土地ぜんたいの面積だよ`],
        [`${nd(all)}-${nx(qadd(qmul(b, Q(p)), qmul(a, Q(q))))}=${N}`, '道が交わった所を、2回ひいてしまっているよ'],
        [`(${eA})+(${eB})=${N}`, '面積は、たて×よこ だよ'],
      ]),
      why: why('何と何が等しいの？', '**たて × よこ** で書いた花だんの面積と、分かっている面積。', [{ fig: F(6), note: '緑の長方形の面積を、2通りに書いた' }]),
    });
    const [g] = solvePick(s, new Quad(L, N), {
      what: '道のはば',
      judge: (r) => {
        const ok = r.v > 0 && num(a) - p * r.v > 1e-9 && num(b) - q * r.v > 1e-9;
        const tall = p * r.v >= num(a);
        return {
          ok,
          say: ok
            ? `はばが $${r.mx}$ m なら、土地の中におさまる。${r.rat ? `花だんは $${r.lin(-p, a)}$ m と $${r.lin(-q, b)}$ m` : ''}`
            : `${tall ? `よこの道${p > 1 ? ` $${p}$ 本で` : 'のはばが'}` : `たての道${q > 1 ? ` $${q}$ 本で` : 'のはばが'}`} $${r.lin(tall ? p : q, 0)}$ m。土地の${tall ? `たて $${nd(a)}$` : `よこ $${nd(b)}$`} m をこえてしまう`,
          hint: `そのはばの道を、たて $${nd(a)}$ m の土地に作れるかな？ 長さをくらべてみよう`,
          fig: ok ? F(5, r) : tooWide(tall ? ['土地のたて', num(a), len(a, 'm')] : ['土地のよこ', num(b), len(b, 'm')], [(tall ? p : q) > 1 ? `道${tall ? p : q}本` : '道のはば', (tall ? p : q) * r.v, lenOf(r, tall ? p : q, 'm')]),
          ...(ok && r.rat ? { lines: [ctr(`${r.lin(-p, a)}×${r.lin(-q, b)}=${N}`)] } : {}),
        };
      },
      why: whyPick('道のはばは、**0 より大きく、土地の長さより短い**はずだから。', [{ text: `たてが $${nd(a)}$ m しかない土地に、それよりはばの広い道は作れない。正の数でも、合わないことがある。` }], '「負の数だけを捨てる」ではない。√ のついた解は、**およその小数**にして、長さをくらべよう。'),
    });
    s.answer(`$${g.mx}'m'$${approx(g.mx, g.v, 'm')}`, {
      desc: '$x$ は、道のはばだった',
      quiz: g.rat
        ? askAns(`$${g.mx}'m'$`, [
            [`$${g.lin(-p, a)}'m'$`, 'それは、花だんのたての長さだよ'],
            [`$${g.lin(-q, b)}'m'$`, 'それは、花だんのよこの長さだよ'],
            [`$${g.mx}'m'^2$`, 'きかれているのは、面積ではなく、はば（長さ）だよ'],
          ])
        : undefined,
    });
    const v = g.v;
    return s.done({
      check: g.rat
        ? `道の面積からも確かめる。よこの道 $${nd(qmul(qmul(b, Q(p)), g.rat))}$、たての道 $${nd(qmul(qmul(a, Q(q)), g.rat))}$ をたし、2回数えた交わりの $${nd(qmul(qmul(g.rat, g.rat), Q(p * q)))}$ をひくと、道は $${nd(qsub(all, rest))}$ m²。土地 $${nd(all)}$ m² からひくと、花だんは $${N}$ m²。`
        : `およその数で確かめる。はばを $${r1(v)}$ m とすると、花だんは約 $${r1(num(a) - p * v)}$ m と約 $${r1(num(b) - q * v)}$ m。かけると、およそ $${N}$ m²。`,
    });
  },
};

/* ---- frame：まわりのわく ---- */

interface Frame {
  a: Rat;
  b: Rat;
  S: Rat;
}
/** st：0 はじめ、1 x、2 全体のたて、3 全体のよこ、4 面積の式 */
function frameFig({ a, b, S }: Frame, st: number, r?: Rt, ok: boolean = true): Scene {
  const [W, H] = fitBox(num(a), num(b), 176, 82),
    Y = 30,
    X = 158 - W / 2;
  /* わくのはば（px）。x の文字が入るはば。解を入れたときは、ほんとうの割合（せますぎるときは、見えるはばにする） */
  const w = r && ok ? Math.min(26, Math.max(7, (H * r.v) / num(a))) : 22;
  const x = r ? (r.rat ? nd(r.rat) : r1(r.v)) : 'x';
  const out = [X - w, Y - w + 4, W + 2 * w, H + 2 * w] as const,
    y0 = Y + 4;
  const els: El[] = [];
  if (r && !ok) {
    /* 負のはば：わくが、写真の内がわに入ってしまう */
    const k = 16;
    els.push(boxAt('out', X + k, y0 + k, W - 2 * k, H - 2 * k, { pen: 'e', dash: true, w: 2.2, enter: 'none' }), boxAt('in', X, y0, W, H, { pen: 'c', fill: 0.2, enter: 'none' }), lab('mid', X + W / 2, y0 + H + 15, 'わくが、写真の中へ入ってしまう', { size: 13, pen: 'e', bold: true }));
  } else {
    els.push(boxAt('out', ...out, { pen: 'a', fill: st === 4 ? 0.34 : 0.24, w: 2, enter: 'none' }), boxAt('in', X, y0, W, H, { pen: 'c', fill: 0.2, enter: 'none' }), lab('mid', X + W / 2, W < 110 ? y0 + H - 11 : y0 + H / 2 + 6, '写真', { size: 13.5, enter: 'none' }));
    els.push(lab('ia', X + 5, y0 + H / 2 + 6, len(a, 'cm'), { size: 12.5, anchor: 'l', enter: 'none' }), lab('ib', X + W / 2, y0 + 11, len(b, 'cm'), { size: 12.5, enter: 'none' }));
    if (st >= 1 && w >= 15)
      els.push(lab('x1', X + W / 2, y0 - w / 2, x, { size: 13.5, pen: 'a', bold: true }), lab('x2', X + W / 2, y0 + H + w / 2, x, { size: 13.5, pen: 'a', bold: true }), lab('x3', X - w / 2, y0 + H / 2, x, { size: 13.5, pen: 'a', bold: true }), lab('x4', X + W + w / 2, y0 + H / 2, x, { size: 13.5, pen: 'a', bold: true }));
    if (st >= 2) els.push(side('oa', 'r', out, r ? (r.rat ? r.lin(2, a) : r1(num(a) + 2 * r.v)) : `${nd(a)}+2x`, { pen: 'b', off: 14 }));
    if (st >= 3) els.push(side('ob', 'b', out, r ? (r.rat ? r.lin(2, b) : r1(num(b) + 2 * r.v)) : `${nd(b)}+2x`, { pen: 'b', off: 14 }));
  }
  els.push(lab('cap', 150, 175, `わくもふくめた面積 #b{${sq(S, 'cm')}}`, { size: 14, bold: true, enter: 'none' }));
  if (r) els.push(stamp(288, 175, ok));
  return sheet(`たて${td(a)}cm、よこ${td(b)}cmの写真のまわりに、同じはばのわくがある${['', '。わくのはばは x', '。ぜんたいのたてが x の式で書いてある', '。ぜんたいのたてとよこが x の式で書いてある', '。ぜんたいの面積が分かっている'][st]}${r ? (ok ? '。解を入れると合う' : '。負のはばだと、わくが写真の中に入ってしまう') : ''}`, [() => ({ els, h: 186 })]);
}
export const frame: Word<Frame> = {
  kind: {
    k: 'frame',
    name: 'まわりのわく',
    group: '面積と長さ',
    sub: '写真のまわりに、同じはば',
    form: 'たて {0} cm、よこ {1} cm の写真の\nまわりに、同じはばのわくをつける。\nわくもふくめた面積（$"cm"^2$）は {2} 。\nわくのはばは？',
    f: [
      { name: '写真のたて', ops: '.', size: 's' },
      { name: '写真のよこ', ops: '.', size: 's' },
      { name: 'ぜんたいの面積', ops: '.', size: 'm' },
    ],
    ex: [vals('frame', [10, 15, 234]), vals('frame', [8, 12, 192]), vals('frame', [9, 13, 221])],
  },
  make: (t) => {
    const x = t.ri(1, 4),
      a = t.ri(7, 16),
      b = a + t.ri(2, 8);
    return vals('frame', [a, b, (a + 2 * x) * (b + 2 * x)]);
  },
  read: (v) => {
    const a = rNum(v.f[0], '写真のたて', { pos: true, max: 10000 }),
      b = rNum(v.f[1], '写真のよこ', { pos: true, max: 10000 }),
      S = rNum(v.f[2], 'ぜんたいの面積', { pos: true, max: 100000000 }),
      ab = qmul(a, b);
    if (num(S) <= num(ab)) throw new UserError(`写真だけで ${td(ab)}cm² あります。ぜんたいの面積は、それより大きい数にしてください`);
    return { a, b, S };
  },
  text: (p) => `${td(p.a)}cm×${td(p.b)}cmの写真とわくで、${td(p.S)}cm²`,
  ask: ({ a, b, S }) => `たて $${nd(a)}$ cm、よこ $${nd(b)}$ cm の写真のまわりに、どこも同じはばのわくをつけた。わくもふくめたぜんたいの面積は $${sq(S, 'cm')}$ になった。わくのはばを求めよう。`,
  start: () => 'わくのはばを求める',
  solve(p) {
    const { a, b, S } = p,
      s = new Story(),
      F = (n: number, r?: Rt, ok?: boolean): Scene => frameFig(p, n, r, ok),
      eA = `${nd(a)}+2x`,
      eB = `${nd(b)}+2x`,
      ab = qmul(a, b),
      N = nd(S);
    s.draw(F(0), { desc: '写真（緑）のまわりを、同じはばのわく（青）がかこんでいる' });
    s.let('わくのはば', 'cm', {
      fig: F(1),
      ng: [
        ['ぜんたいの面積', `$${sq(S, 'cm')}$ と、もう分かっているよ`],
        ['写真のたての長さ', `$${nd(a)}$ cm と、もう分かっているよ`],
        ['写真の面積', 'たてとよこが分かっているから、計算で出せるよ'],
      ],
    });
    s.put(name('ぜんたいのたて', eA), {
      label: 'ぜんたいのたてを表す',
      goal: 'わくもふくめた、たての長さを書く',
      desc: `写真のたて $${nd(a)}$ cm に、上のわく $x$ cm と、下のわく $x$ cm をたす`,
      fig: F(2),
      quiz: askE('わくもふくめた、たての長さは？', eA, [
        [`${nd(a)}+x`, 'わくは、上だけでなく、下にもあるよ'],
        [`${nd(a)}-2x`, 'わくをつけると、写真より大きくなるよ'],
        [`${nd(b)}+2x`, `$${nd(b)}$ cm は、写真のよこの長さだよ`],
      ]),
      why: why('なぜ、2x をたすの？', 'わくは、**上と下の両方**にあるから。', [{ lines: ctr(`x+${nd(a)}+x=${eA}`), note: '上から順に、わく・写真・わく' }, { fig: F(2), note: '右はしの長さを、上から下へ見ていこう' }], '片方だけの $x$ をたすのが、いちばん多いまちがい。'),
    });
    s.put([name('ぜんたいのたて', eA), name('ぜんたいのよこ', eB)], {
      label: 'ぜんたいのよこを表す',
      goal: 'わくもふくめた、よこの長さを書く',
      desc: `写真のよこ $${nd(b)}$ cm に、左と右のわくをたす`,
      fig: F(3),
      quiz: askE('わくもふくめた、よこの長さは？', eB, [
        [`${nd(b)}+x`, 'わくは、左にも右にもあるよ'],
        [`${nd(b)}+4x`, '4つのうち、よこの長さにかかわるのは、左と右の2つだよ'],
        [`2(${nd(b)}+x)`, '2つ分あるのは、わくの $x$ だけ。写真のよこは1つ分だよ'],
      ]),
    });
    const L = `(${eA})(${eB})`;
    s.equate(eq(L, N), {
      same: 'ぜんたいの面積',
      desc: `ぜんたいのたて×よこが、$${N}$ になる`,
      fig: F(4),
      quiz: askQ(`${L}=${N}`, [
        [`(${nd(a)}+x)(${nd(b)}+x)=${N}`, 'わくは、両がわにあるよ'],
        [`${L}=${nd(ab)}`, `$${nd(ab)}$ は、写真だけの面積だよ`],
        [`${nd(ab)}+4x=${N}`, 'わくの面積は、$4x$ では表せないよ。ぜんたいの長方形を考えよう'],
      ]),
      why: why('わくの面積を、直接出さないの？', '4つの細長い部分と、四すみに分かれて、**計算がたいへん**だから。ぜんたいを1つの長方形とみる。', [{ lines: ctr(`2×${nd(a)}x+2×${nd(b)}x+4x^2`), note: 'わくだけの面積。四すみの正方形 $x^2$ が4つあるのを、わすれやすい' }]),
    });
    const [g] = solvePick(s, new Quad(L, N), {
      what: 'わくのはば',
      judge: (r) => ({
        ok: r.v > 0,
        say: r.v > 0 ? `$${r.mx}$ cm は正の数。${r.rat ? `ぜんたいは $${r.lin(2, a)}$ cm と $${r.lin(2, b)}$ cm になる` : '長さとして合う'}` : `$${r.mx}$ は負の数。長さが負のわくは作れない`,
        hint: 'その長さのわくを、写真のまわりにつけられるかな？',
        fig: F(3, r, r.v > 0),
        ...(r.v > 0 && r.rat ? { lines: [ctr(`${r.lin(2, a)}×${r.lin(2, b)}=${N}`)] } : {}),
      }),
      why: whyPick('わくのはばは長さだから、**0 より大きい**。', [{ text: '負の数になった解は、「写真の内がわへ入りこむ」という、ありえない場面を表している。' }]),
    });
    s.answer(`$${g.mx}'cm'$${approx(g.mx, g.v, 'cm')}`, {
      desc: '$x$ は、わくのはばだった',
      quiz: g.rat
        ? askAns(`$${g.mx}'cm'$`, [
            [`$${g.lin(2, 0)}'cm'$`, 'それは、両がわを合わせた長さだよ'],
            [`$${g.lin(2, a)}'cm'$`, 'それは、ぜんたいのたての長さだよ'],
            [`$${g.mx}'cm'^2$`, 'きかれているのは、面積ではなく、はば（長さ）だよ'],
          ])
        : undefined,
    });
    return s.done({
      check: g.rat
        ? `わくの面積でも確かめる。ぜんたいから写真をひくと $${N}-${nd(ab)}=${nd(qsub(S, ab))}$。細長い部分 $2×${nd(g.rat)}×(${nd(a)}+${nd(b)})$ と、四すみ $4×${nd(g.rat)}^2$ をたしても、$${nd(qadd(qmul(qmul(g.rat, Q(2)), qadd(a, b)), qmul(Q(4), qmul(g.rat, g.rat))))}$。`
        : `およその数で確かめる。はばを $${r1(g.v)}$ cm とすると、ぜんたいは約 $${r1(num(a) + 2 * g.v)}$ cm と約 $${r1(num(b) + 2 * g.v)}$ cm。かけると、およそ $${N}$ cm²。`,
    });
  },
};
