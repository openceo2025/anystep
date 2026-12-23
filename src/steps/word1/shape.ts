/* 図形の問題。
 *   rect 長方形の周の長さ   area よこをのばして面積をかえる   dot 動く点と三角形の面積   pat 棒をつないだ図形（x 番目） */
import { Q, qadd, qdiv, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { LinEq } from '../../kit/algebra.ts';
import { choose, why } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { Story, asDecimal, askEq, askExp, name, whyFit } from '../../kit/story.ts';
import { rInt, rNum, rOpt, vals } from '../../kit/vals.ts';
import { PW, StepTable, at, boxAt, brace, sheet, wOf, type Block } from '../../figure/story.ts';
import { dotp, poly, seg, txt, type El, type P2, type Pen, type Scene } from '../../figure/scene.ts';
import { cx } from './rate.ts';
import { bd, isNat, nd, num as val, td, nx, type Word } from './word.ts';

const lerp = (a: P2, b: P2, t: number): P2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/* ---- rect：長方形の周の長さ ---- */

interface Rect {
  L: Rat;
  how: 'plus' | 'times';
  d: Rat;
}
export const rect: Word<Rect> = {
  kind: {
    k: 'rect',
    name: '長方形の周の長さ',
    group: '図形',
    sub: 'よこがたてより3cm長い',
    form: '周の長さが {0} cm の長方形がある。\nよこの長さは、たて{a} {1}\nたてとよこの長さは？',
    f: [
      { name: '周の長さ', ops: '.', size: 's' },
      { name: 'たてにたす長さ（cm）か、何倍', ops: '.', size: 's' },
    ],
    o: [{ name: 'よこの長さの書き方', items: [{ v: 'plus', t: '＋' }, { v: 'times', t: '×' }] }],
    ex: [vals('rect', [26, 3], ['plus']), vals('rect', [40, 3], ['times']), vals('rect', [30, 4], ['plus'])],
    note: '「たてより 3 cm 長い」なら「＋ 3」、「たての 2 倍」なら「× 2」',
  },
  make: (t) =>
    until(() => {
      if (t.chance(0.6)) {
        const x = t.ri(3, 15),
          d = t.ri(2, 9);
        return vals('rect', [2 * (2 * x + d), d], ['plus']);
      }
      const x = t.ri(3, 12),
        k = t.pick([2, 2, 3, 3, 4]);
      return vals('rect', [2 * x * (1 + k), k], ['times']);
    }),
  read: (v) => {
    const how = rOpt(v, 0, ['plus', 'times'] as const);
    const L = rNum(v.f[0], '周の長さ', { pos: true, max: 1000000, noFrac: true }),
      d = rNum(v.f[1], how === 'plus' ? 'ちがい（cm）' : '何倍か', { pos: true, max: 100000, noFrac: true });
    return { L, how, d };
  },
  text: ({ L, how, d }) => `周が${td(L)}cmで、よこがたて${how === 'plus' ? `より${td(d)}cm長い` : `の${td(d)}倍の`}長方形`,
  ask: ({ L, how, d }) => `周の長さが $${nd(L)}$ cm の長方形がある。よこの長さは、たての長さ${how === 'plus' ? `より $${nd(d)}$ cm 長い` : `の $${nd(d)}$ 倍である`}。たてとよこの長さは、それぞれ何 cm？`,
  start: () => 'たてとよこの長さを求める',
  solve({ L, how, d }) {
    const s = new Story(),
      plus = how === 'plus';
    const half = qdiv(L, Q(2));
    const x = plus ? qdiv(qsub(half, d), Q(2)) : qdiv(half, qadd(Q(1), d)),
      y = plus ? qadd(x, d) : qmul(d, x);
    const good = x.n > 0;
    const eY = plus ? `x+${nd(d)}` : cx(d),
      e2 = plus ? `2(x+${nd(d)})` : cx(qmul(Q(2), d));
    /* 1cm を何 px でかくか。周をほどいて1本にのばすと、ちょうど紙の幅になる */
    const sc = (PW - 4) / val(L);
    const a = good ? val(x) * sc : 26,
      b = (PW - 4) / 2 - a;
    const X0 = (PW - b) / 2 + 8,
      Y0 = 24,
      yl = Y0 + a + 24;
    /** 4つの辺。u だけ、下の線へ動いた形 */
    const side = (id: string, p: P2, q: P2, from: number, len: number, u: number, pen: Pen, hot: boolean): El => {
      const e = u * u * (3 - 2 * u);
      return seg(id, lerp(p, at(from, yl), e), lerp(q, at(from + len, yl), e), { pen, w: hot ? 6 : 4.4, enter: 'none', ...(hot ? { hot: true } : {}) });
    };
    /** n：0 はじめ、1 たて x、2 よこ、3 たて2つ分、4 よこ2つ分、5 方程式、6 数を入れた */
    const fig = (n: number, u: number = 1): Scene => {
      const ut = n < 3 ? 0 : n === 3 ? u : 1,
        uy = n < 4 ? 0 : n === 4 ? u : 1,
        num = n === 6;
      const [A, B, C, D]: P2[] = [at(X0, Y0), at(X0, Y0 + a), at(X0 + b, Y0 + a), at(X0 + b, Y0)];
      const tl = num ? `たて ${nd(x)} 'cm'` : n >= 1 ? "たて #a{x} 'cm'" : 'たて ？',
        yl2 = num ? `よこ ${nd(y)} 'cm'` : n >= 2 ? `よこ ${plus ? `(${eY})` : eY} 'cm'` : 'よこ ？';
      const wT = wOf(tl, 13.5);
      return sheet(`長方形と、その周を1本の線にのばした図${['', '。たては x cm', '。よこを x で表した', '。たて2つ分を下の線へ動かした', '。よこ2つ分も動かした', `。4つの辺を合わせると${td(L)}cm`, '。数を入れて確かめた'][n]}`, [
        (): Block => ({
          els: [
            poly('r-in', [A, B, C, D], { pen: 'g', fill: 0.1, w: 1.4, enter: 'none' }),
            seg('r-line', at(2, yl), at(PW - 2, yl), { pen: 'g', w: 6, o: 0.25, enter: 'none' }),
            side('r-l', B, A, 2, a, ut, n ? 'a' : 'g', n === 1),
            side('r-r', C, D, 2 + a, a, ut, n ? 'a' : 'g', n === 1),
            side('r-t', A, D, 2 + 2 * a, b, uy, n >= 2 ? 'c' : 'g', n === 2),
            side('r-b', B, C, 2 + 2 * a + b, b, uy, n >= 2 ? 'c' : 'g', n === 2),
            ...(ut >= 1 ? [seg('r-k1', at(2 + a, yl - 6), at(2 + a, yl + 6), { pen: 'k', w: 1.6, enter: 'fade' }), seg('r-k2', at(2 + 2 * a, yl - 6), at(2 + 2 * a, yl + 6), { pen: 'k', w: 1.6, enter: 'fade' })] : []),
            ...(uy >= 1 ? [seg('r-k3', at(2 + 2 * a + b, yl - 6), at(2 + 2 * a + b, yl + 6), { pen: 'k', w: 1.6, enter: 'fade' })] : []),
            txt('r-tl', at(Math.max(wT / 2, X0 - 13 - wT / 2), Y0 + a / 2), tl, { size: 13.5, enter: 'none' }),
            txt('r-yl', at(X0 + b / 2, Y0 - 13), yl2, { size: 13.5, enter: 'none' }),
            ...(n >= 3 ? brace('r-2t', 2, 2 + 2 * a, yl + 7, num ? `${nd(qmul(Q(2), x))} 'cm'` : "2x 'cm'", { down: true, pen: 'a', hot: n === 3 }) : []),
            ...(n >= 4 ? brace('r-2y', 2 + 2 * a, PW - 2, yl + 7, num ? `${nd(qmul(Q(2), y))} 'cm'` : `${e2} 'cm'`, { down: true, pen: 'c', hot: n === 4 }) : []),
            ...brace('r-all', 2, PW - 2, yl + 36, `周の長さ ${nd(L)} 'cm'`, { down: true, pen: n >= 5 ? 'b' : 'g', hot: n === 5 }),
          ],
          h: yl + 62,
        }),
      ]);
    };
    s.draw(fig(0), { desc: '長方形の4つの辺を1本にのばすと、周の長さになる' });
    s.let('たての長さ', 'cm', {
      fig: fig(1),
      desc: '向かい合う辺は等しいので、たての辺は2本とも $x$ cm',
      ng: [
        ['周の長さ', `$${nd(L)}$ cm と、もう分かっているよ`],
        ['たてとよこの和', `周の長さの半分なので、$${nd(half)}$ cm と計算できるよ`],
        ['長方形の面積', '面積は、きかれていないよ'],
      ],
      why: why('よこを x にしては、だめなの？', `だめではない。ただ、よこは「たて${plus ? 'より長い' : 'の何倍'}」と書いてあるので、**たてを x** にすると、式がすっきりする。`, [{ lines: [name('たて', 'x'), name('よこ', eY)], note: `たてを $x$ とすると、よこは${plus ? 'たし算' : 'かけ算'}で書ける` }], '「AはBより…」「AはBの…」と書いてあるときは、**Bを x** にすると、うまくいくことが多い。'),
    });
    s.put(name('よこの長さ', eY), {
      label: 'よこの長さを x で表す',
      goal: 'もう1つの辺の長さを、x の式で書く',
      desc: plus ? `たての $x$ cm より $${nd(d)}$ cm 長い` : `たての $x$ cm の $${nd(d)}$ 倍`,
      fig: fig(2),
      quiz: askExp('よこの長さは、どれ？', eY, [
        [plus ? `x-${nd(d)}` : `x+${nd(d)}`, plus ? 'よこのほうが長いよ' : `「$${nd(d)}$ 倍」は、かけ算だよ`],
        [plus ? cx(d) : `[x/${nd(d)}]`, plus ? `「$${nd(d)}$ cm 長い」は、たし算だよ` : 'よこのほうが長いよ'],
        [`${nd(L)}-x`, `$${nd(L)}$ cm は、4つの辺を合わせた長さだよ`],
      ]),
    });
    s.b.group({
      label: '2つ分ずつ表す',
      goal: 'たて2つ分と、よこ2つ分の長さを、x の式で書く',
      desc: `たて2つ分は $2x$ cm、よこ2つ分は $${e2}$ cm`,
      quiz: askExp('よこ2つ分の長さは、どれ？', e2, [
        plus && [`2x+${nd(d)}`, `$2$ は、$(x+${nd(d)})$ の全部にかけるよ`],
        [eY, 'それは、よこ1つ分だよ'],
        ['2x', 'それは、たて2つ分だよ'],
        !plus && [`${cx(d)}+2`, '2つ分は、2をたすのではなく、2倍するよ'],
      ]),
    });
    s.b.step(name('たて2つ分', '2x'), { label: 'たて2つ分を表す', desc: '左の辺と右の辺を、下の線へ動かす。$x$ cm が2つで $2x$ cm', fig: fig(3), tween: (u) => fig(3, Math.max(0.001, u)), ms: 1100 });
    s.b.step([name('たて2つ分', '2x'), name('よこ2つ分', plus ? e2 : `2×${cx(d)}=${e2}`)], {
      label: 'よこ2つ分を表す',
      desc: `上の辺と下の辺を、下の線へ動かす。$${plus ? `(${eY})` : eY}$ cm が2つ`,
      fig: fig(4),
      tween: (u) => fig(4, Math.max(0.001, u)),
      ms: 1100,
      why: why('周の長さは、なぜ2つ分ずつなの？', '長方形は、**向かい合う辺の長さが等しい**。だから、たてが2本、よこが2本ある。', [{ fig: fig(2), note: '同じ色の辺は、同じ長さ' }, { fig: fig(4), note: '4本をならべると、周の長さになる' }], '「たて＋よこ」だけだと、周の**半分**。2倍するのをわすれないように。'),
    });
    const E = new LinEq(`2x+${e2}`, nd(L));
    s.equate(E.line(), {
      same: '周の長さ',
      desc: `4つの辺を合わせると、周の長さの $${nd(L)}$ cm`,
      fig: fig(5),
      quiz: askEq(`2x+${e2}=${nd(L)}`, [
        [`x+${plus ? `(${eY})` : eY}=${nd(L)}`, 'それは、たて1つとよこ1つ。周の長さの半分だよ'],
        [`2x+${plus ? `x+${nd(d)}` : cx(d)}=${nd(L)}`, 'よこも、2つ分あるよ'],
        [`4x=${nd(L)}`, 'たてとよこの長さは、ちがうよ'],
      ]),
      why: why('面積ではなく、周の長さなのはなぜ？', '問題に書いてあるのは「**周の長さ**」。周は、まわりの長さだから、たし算。', [{ fig: fig(5), note: `下の線の長さが $${nd(L)}$ cm` }], `「たて×よこ」は**面積**。$x×${plus ? `(${eY})` : eY}=${nd(L)}$ としないように。`),
    });
    s.solve(E);
    if (!good) {
      s.check(name('たての長さ', nd(x)), { ok: false, desc: '長さが、$0$ か負の数になってしまう', why: whyFit('length', 'たての長さ') });
      return s.none('この数だと、長方形はかけない', { desc: '周の長さにくらべて、ちがいが大きすぎる', check: `たてとよこの和は、周の半分の $${nd(half)}$ cm。ちがいが $${nd(d)}$ cm もあると、たての長さが残らない。` });
    }
    s.check(ctr(`2×${nd(x)}+2×${nd(y)}=${nd(L)}`), { desc: `${asDecimal(x)}周の長さが $${nd(L)}$ cm になる。よこは、たて${plus ? `より $${nd(d)}$ cm 長い` : `の $${nd(d)}$ 倍`}`, fig: fig(6), why: whyFit('length', 'たての長さ') });
    s.answer(`たて **${bd(x)} cm**、よこ **${bd(y)} cm**`, {
      desc: `よこは $${plus ? `${nd(x)}+${nd(d)}` : `${nd(x)}×${nd(d)}`}=${nd(y)}$（cm）`,
      quiz: choose('きかれたことに、どう答える？', `たて $${nd(x)}$ cm、よこ $${nd(y)}$ cm`, [
        [`たて $${nd(y)}$ cm、よこ $${nd(x)}$ cm`, '$x$ は、どちらの長さだったかな？'],
        [`$${nd(x)}$ cm`, 'よこの長さも、きかれているよ'],
        [`たて $${nd(qmul(Q(2), x))}$ cm、よこ $${nd(qmul(Q(2), y))}$ cm`, 'それは、2つ分の長さだよ'],
      ]),
    });
    return s.done({ check: plus ? `べつの考え方：たてとよこの和は、周の半分の $${nd(half)}$ cm。ちがいの $${nd(d)}$ cm をひくと、たて2つ分の $${nd(qmul(Q(2), x))}$ cm。その半分が $${nd(x)}$ cm。` : `べつの考え方：たてとよこの和は、周の半分の $${nd(half)}$ cm。これが、たての $1+${nd(d)}=${nd(qadd(Q(1), d))}$ 倍だから、たては $${nd(half)}÷${nd(qadd(Q(1), d))}=${nd(x)}$ cm。` });
  },
};

/* ---- area：よこをのばして、面積をかえる ---- */

interface Area {
  h: Rat;
  b: Rat;
  S: Rat;
  dir: 'plus' | 'minus';
}
export const area: Word<Area> = {
  kind: {
    k: 'area',
    name: '長方形の面積',
    group: '図形',
    sub: 'よこを何cmのばす？',
    form: 'たて {0} cm、よこ {1} cm の\n長方形がある。\nよこだけ{a}\n面積を {2} cm² にしたい。何 cm？',
    f: [
      { name: 'たての長さ', ops: '.', size: 's' },
      { name: 'はじめのよこの長さ', ops: '.', size: 's' },
      { name: 'つくりたい面積', ops: '.', size: 's' },
    ],
    o: [{ name: 'よこの変え方', items: [{ v: 'plus', t: 'のばして' }, { v: 'minus', t: '短くして' }] }],
    ex: [vals('area', [8, 5, 100], ['plus']), vals('area', [6, 12, 48], ['minus'])],
  },
  make: (t) =>
    until(() => {
      const h = t.ri(4, 12),
        b = t.ri(4, 15),
        plus = t.chance(0.65),
        x = t.ri(2, 9) + (t.chance(0.25) ? 0.5 : 0);
      const w = plus ? b + x : b - x;
      if (w < 2 || (h * w) % 1) return null;
      return vals('area', [h, b, h * w], [plus ? 'plus' : 'minus']);
    }),
  read: (v) => {
    const dir = rOpt(v, 0, ['plus', 'minus'] as const);
    const h = rNum(v.f[0], 'たての長さ', { pos: true, max: 100000, noFrac: true }),
      b = rNum(v.f[1], 'はじめのよこの長さ', { pos: true, max: 100000, noFrac: true }),
      S = rNum(v.f[2], 'つくりたい面積', { pos: true, max: 1000000000, noFrac: true });
    if (qsub(qmul(h, b), S).n === 0) throw new UserError('はじめの長方形の面積と同じです。ちがう面積にしてください');
    return { h, b, S, dir };
  },
  text: ({ h, b, S, dir }) => `たて${td(h)}cm・よこ${td(b)}cmの長方形のよこを${dir === 'plus' ? 'のばして' : '短くして'}、面積${td(S)}cm²`,
  ask: ({ h, b, S, dir }) => `たて $${nd(h)}$ cm、よこ $${nd(b)}$ cm の長方形がある。よこだけを何 cm か${dir === 'plus' ? 'のばして' : '短くして'}、面積を $${nd(S)}$ cm² にしたい。何 cm ${dir === 'plus' ? 'のばせば' : '短くすれば'}よい？`,
  start: ({ dir }) => `よこを何 cm ${dir === 'plus' ? 'のばす' : '短くする'}かを求める`,
  solve({ h, b, S, dir }) {
    const s = new Story(),
      plus = dir === 'plus';
    const w = qdiv(S, h),
      x = plus ? qsub(w, b) : qsub(b, w);
    const good = x.n > 0;
    const act = plus ? 'のばした' : '短くした',
      eW = `${nd(b)}${plus ? '+' : '-'}x`,
      eS = `${nd(h)}(${eW})`;
    const B = val(b),
      H = val(h),
      dx = good ? val(x) : B * 0.4,
      all = plus ? B + dx : B;
    const sc = Math.min(232 / all, 92 / H, 40),
      ph = Math.min(92, Math.max(40, H * sc));
    /* 「残る・はじめ」の幅 w0 と「変わる分」の幅 wd。細長い長方形でも文字が入るように、細すぎるときは広げる（そのときだけ、縮尺は正しくない） */
    let w0 = Math.max(44, (plus ? B : B - dx) * sc),
      wd = Math.max(44, dx * sc);
    const over = w0 + wd - 240;
    if (over > 0) w0 > wd ? (w0 -= over) : (wd -= over);
    const wB = plus ? w0 : w0 + wd,
      X0 = (PW - w0 - wd) / 2 + 18,
      Y0 = 8;
    /** n：0 はじめ、1 x、2 新しいよこ、3 面積の式、4 方程式、5 数を入れた */
    const fig = (n: number, u: number = 1): Scene => {
      const num = n === 5;
      const d = wd * u,
        base = plus ? wB : wB - (n >= 1 ? d : wd);
      const xl = num ? `${nd(x)} 'cm'` : n >= 1 ? "#a{x} 'cm'" : '？';
      const hl = `${nd(h)} 'cm'`;
      const wNew = plus ? base + (n >= 1 ? d : wd) : base;
      const l0 = `はじめ ${nd(b)} 'cm'`,
        wx = wOf(xl, 14);
      /* x の文字は、変わる分のまん中。「はじめ」の文字と近すぎるときは、右へよける */
      const mx = plus ? Math.max(X0 + wB + wd / 2, X0 + wB / 2 + (wOf(l0, 13.5) + wx) / 2 + 8) : X0 + wB - wd / 2;
      const low = Y0 + ph + (nd(w).includes('[') && num ? 84 : 72);
      const inside = num ? `面積=${nd(S)} 'cm'^2` : n === 4 ? `${eS}=${nd(S)}` : n === 3 ? `面積=${eS} 'cm'^2` : '面積=？';
      return sheet(`たて${td(h)}cm、よこ${td(b)}cmの長方形のよこを${plus ? 'のばす' : '短くする'}図${['', `。${act}長さは x cm`, '。新しいよこの長さを表した', '。面積を x で表した', `。面積は${td(S)}cm²`, '。数を入れて確かめた'][n]}`, [
        (): Block => ({
          els: [
            boxAt('a-b', X0, Y0, base, ph, { pen: n >= 3 ? 'b' : 'g', fill: n >= 3 ? 0.22 : 0.16, w: 2, enter: 'none' }),
            boxAt('a-x', X0 + base, Y0, Math.max(0.5, n >= 1 ? d : wd), ph, plus ? { pen: n ? 'a' : 'g', fill: n >= 3 ? 0.22 : n ? 0.28 : 0.03, w: 2, dash: n < 2, enter: 'none' } : { pen: n ? 'a' : 'g', fill: 0.05, w: 1.8, dash: true, enter: 'none' }),
            txt('a-h', at(X0 - 8 - wOf(hl, 13.5) / 2, Y0 + ph / 2), hl, { size: 13.5, enter: 'none' }),
            txt('a-s', at(PW / 2, low), inside, { size: 15, bold: true, pen: n >= 3 ? 'b' : 'g', enter: 'none' }),
            ...brace('a-w0', X0, X0 + wB, Y0 + ph + 4, l0, { down: true, pen: 'g' }),
            txt('a-xl', at(Math.min(PW - wx / 2, mx), plus ? Y0 + ph + 15 : Y0 + ph / 2), xl, { size: 14, bold: true, pen: n ? 'a' : 'e', enter: 'none', ...(plus ? {} : { box: true }) }),
            ...(n >= 2 ? brace('a-w1', X0, X0 + wNew, Y0 + ph + 34, num ? `${nd(w)} 'cm'` : `(${eW}) 'cm'`, { down: true, pen: 'c', hot: n === 2 }) : []),
          ],
          h: low + 11,
        }),
      ]);
    };
    s.draw(fig(0), { desc: `たての長さは変えない。よこだけを${plus ? 'のばす' : '短くする'}` });
    s.let(`${act}長さ`, 'cm', {
      fig: fig(1),
      tween: (u) => fig(1, Math.max(0.03, u)),
      ms: 1200,
      ng: [
        ['たての長さ', `$${nd(h)}$ cm と、もう分かっているよ`],
        ['新しい長方形の面積', `$${nd(S)}$ cm² と、もう分かっているよ`],
        ['新しいよこの長さ', `それも分からないけれど、きかれているのは「何 cm ${plus ? 'のばすか' : '短くするか'}」だよ`],
      ],
      why: why('新しいよこの長さを x にすると？', `それでも解ける。ただし、最後に $${plus ? `x-${nd(b)}` : `${nd(b)}-x`}$ を計算して、きかれたことに直すのをわすれないように。`, [{ lines: ctr(`${nx(nd(h))}=${nd(S)}`), note: '新しいよこの長さを $x$ cm としたときの方程式' }]),
    });
    s.put(name('新しいよこの長さ', eW), {
      label: '新しいよこの長さを表す',
      goal: '変えた後のよこの長さを、x の式で書く',
      desc: plus ? `はじめの $${nd(b)}$ cm に、のばした $x$ cm をたす` : `はじめの $${nd(b)}$ cm から、短くした $x$ cm をひく`,
      fig: fig(2),
      quiz: askExp('新しいよこの長さは、どれ？', eW, [
        [plus ? `${nd(b)}-x` : `${nd(b)}+x`, plus ? 'のばしたのだから、長くなるよ' : '短くしたのだから、ひき算だよ'],
        ['x', `それは、${act}分だけの長さだよ`],
        [nx(nd(b)), '長さの変わり方は、たし算・ひき算で考えよう'],
      ]),
    });
    s.put(name('新しい面積', eS), {
      label: '面積を x で表す',
      goal: 'たて×よこ で、面積の式をつくる',
      desc: `たて $${nd(h)}$ cm、よこ $(${eW})$ cm の長方形`,
      fig: fig(3),
      quiz: askExp('新しい長方形の面積は、どれ？', eS, [
        [`${nd(h)}×${nd(b)}${plus ? '+' : '-'}x`, `$${nd(h)}$ は、$(${eW})$ の全部にかけるよ`],
        [`2(${nd(h)}+${eW})`, 'それは、周の長さだよ'],
        [nx(nd(h)), plus ? 'よこの長さは、$x$ cm だけではないよ' : '$x$ cm は、短くした分。かけるのは、残りのよこの長さだよ'],
      ]),
      why: why('かっこをつけるのは、なぜ？', `よこの長さは $(${eW})$ で**1つの数**。たての $${nd(h)}$ を、その全部にかける。`, [{ fig: fig(3), note: plus ? '2つの部分を合わせた、大きな長方形の面積' : '短くしたあとに残った、長方形の面積' }], `$${nd(h)}×${nd(b)}${plus ? '+' : '-'}x$ だと、$x$ の部分に、たての長さがかかっていない。`),
    });
    const E = new LinEq(eS, nd(S));
    s.equate(E.line(), {
      same: '新しい長方形の面積',
      desc: `面積を $${nd(S)}$ cm² にしたいので、＝ でむすぶ`,
      fig: fig(4),
      quiz: askEq(`${eS}=${nd(S)}`, [
        [`${nx(nd(h))}=${nd(S)}`, `$x$ は、${act}分だけの長さだよ`],
        [`${nd(h)}×${nd(b)}${plus ? '+' : '-'}x=${nd(S)}`, 'かっこをつけて、よこの全部にかけよう'],
        [`2(${nd(h)}+${eW})=${nd(S)}`, `$${nd(S)}$ は面積。周の長さではないよ`],
      ]),
      why: why('等しいのは、何と何？', `$x$ で表した面積と、問題に書いてある面積。**どちらも同じ長方形の面積**だから、等しい。`, [{ fig: fig(4), note: '1つの長方形の面積を、式と数の2通りに書いた' }]),
    });
    s.solve(E);
    if (!good) {
      s.check(name(`${act}長さ`, nd(x)), { ok: false, desc: '長さが、負の数になってしまう', why: whyFit('length', '長さ') });
      const S0 = qmul(h, b);
      return s.none(`よこを${plus ? 'のばしても' : '短くしても'}、${td(S)}cm² にはならない`, { desc: plus ? '面積を小さくしたいのなら、よこを短くしないといけない' : '面積を大きくしたいのなら、よこをのばさないといけない', check: `はじめの面積は $${nd(h)}×${nd(b)}=${nd(S0)}$ cm²。${plus ? 'のばすと、それより大きくなる。' : '短くすると、それより小さくなる。'}` });
    }
    s.check(ctr(`${nd(h)}×(${nd(b)}${plus ? '+' : '-'}${nd(x)})=${nd(S)}`), { desc: `${asDecimal(x)}面積が、ちょうど $${nd(S)}$ cm² になる`, fig: fig(5), why: whyFit('length', '長さ') });
    s.answer(`よこを **${bd(x)} cm** ${plus ? 'のばす' : '短くする'}`, {
      desc: `$x$ は、${act}長さだった`,
      quiz: choose('きかれたことに、どう答える？', `$${nd(x)}$ cm ${plus ? 'のばす' : '短くする'}`, [
        [`$${nd(w)}$ cm ${plus ? 'のばす' : '短くする'}`, 'それは、新しいよこの長さだよ'],
        [`$${nd(x)}$ cm² ${plus ? 'ふやす' : 'へらす'}`, '$x$ は長さ。単位は cm だよ'],
        [`$${nd(qmul(h, x))}$ cm ${plus ? 'のばす' : '短くする'}`, `それは、${plus ? 'ふえた' : 'へった'}面積の数だよ`],
      ]),
    });
    return s.done({ check: `べつの考え方：新しいよこの長さは $${nd(S)}÷${nd(h)}=${nd(w)}$ cm。はじめの $${nd(b)}$ cm と $${nd(x)}$ cm ちがう。` });
  },
};

/* ---- dot：動く点と、三角形の面積 ---- */

interface Dot {
  h: Rat;
  w: Rat;
  v: Rat;
  S: Rat;
}
export const dot: Word<Dot> = {
  kind: {
    k: 'dot',
    name: '動く点と面積',
    group: '図形',
    sub: '△ABPが24cm²になる時間',
    form: '長方形 ABCD の、AB は {0} cm、\nBC は {1} cm。点 P が、B から C まで\n秒速 {2} cm で動く。△ABP の面積が\n{3} cm² になるのは、何秒後？',
    f: [
      { name: 'AB の長さ', ops: '.', size: 's' },
      { name: 'BC の長さ', ops: '.', size: 's' },
      { name: '点 P の秒速', ops: '.', size: 's' },
      { name: '△ABP の面積', ops: '.', size: 's' },
    ],
    ex: [vals('dot', [6, 12, 2, 24]), vals('dot', [8, 15, 3, 48])],
    note: '点 P は、C に着いたら止まる',
  },
  make: (t) =>
    until(() => {
      const h = t.ri(2, 6) * 2,
        v = t.ri(1, 4),
        x = t.ri(2, 8),
        w = v * x + t.ri(1, 8);
      if (w > 24 || w < h || v * x < 3) return null;
      return vals('dot', [h, w, v, (h * v * x) / 2]);
    }),
  read: (v) => {
    const g = (i: number, what: string): Rat => rNum(v.f[i], what, { pos: true, max: 100000, noFrac: true });
    return { h: g(0, 'AB の長さ'), w: g(1, 'BC の長さ'), v: g(2, '点 P の秒速'), S: g(3, '△ABP の面積') };
  },
  text: ({ h, w, v, S }) => `たて${td(h)}cm・よこ${td(w)}cm、秒速${td(v)}cmの点P。△ABPが${td(S)}cm²`,
  ask: ({ h, w, v, S }) => `長方形 ABCD で、AB は $${nd(h)}$ cm、BC は $${nd(w)}$ cm。点 P は B を出発して、辺 BC の上を C まで、秒速 $${nd(v)}$ cm で動く。△ABP の面積が $${nd(S)}$ cm² になるのは、点 P が出発してから何秒後？`,
  start: () => '△ABP の面積が、決まった大きさになる時間を求める',
  solve({ h, w, v, S }) {
    const s = new Story();
    const k = qdiv(qmul(v, h), Q(2)),
      x = qdiv(S, k),
      BP = qmul(v, x);
    const good = val(BP) <= val(w) + 1e-9;
    const eB = cx(v),
      eS = cx(k);
    const sc0 = Math.min(236 / val(w), 98 / val(h)),
      W = Math.max(96, val(w) * sc0),
      H = Math.max(56, val(h) * sc0),
      /* よこ 1cm が何 px か（点 P の場所） */
      sc = W / val(w),
      X0 = (PW - W) / 2 + 14,
      Y0 = 20;
    const [A, B, C, D]: P2[] = [at(X0, Y0), at(X0, Y0 + H), at(X0 + W, Y0 + H), at(X0 + W, Y0)];
    const pos = good ? val(BP) : val(w) * 0.62;
    /** n：0 はじめ、1 x 秒後、2 BP、3 面積、4 方程式、5 数を入れた。at0：B から進んだ長さ（cm） */
    const fig = (n: number, at0: number = n ? pos : 0): Scene => {
      const num = n === 5,
        px = X0 + at0 * sc,
        P = at(px, Y0 + H);
      const hl = `${nd(h)} 'cm'`;
      const inTri = num ? `${nd(S)} 'cm'^2` : n === 4 ? `${eS}=${nd(S)}` : n === 3 ? `${eS} 'cm'^2` : n ? '？' : '';
      /* 面積の文字。三角形がせまくて入らないときは、その右のあいている所へ。そこにも入らなければ、長方形の外へ */
      const wt = wOf(inTri, 14),
        room = at0 * sc * 0.66 > wt + 12;
      const slant = at0 * sc * 0.45,
        free = W - slant > wt + 16;
      const ix = room ? X0 + Math.max((at0 * sc) / 3, wt / 2 + 5) : free ? X0 + (slant + W) / 2 : Math.min(PW - wt / 2 - 2, X0 + W + 8 + wt / 2),
        iy = Y0 + H * (room ? 0.66 : 0.45);
      const len = num ? `${nd(BP)} 'cm'` : n >= 2 ? `${eB} 'cm'` : `"秒速" ${nd(v)} 'cm'`;
      return sheet(`長方形 ABCD の辺 BC の上を、点 P が B から C へ動く図${['', '。出発してから x 秒後', `。BP は ${nx(td(v))} cm`, '。三角形 ABP の面積を x で表した', `。面積は${td(S)}cm²`, `。${td(x)}秒後`][n]}`, [
        (): Block => ({
          els: [
            poly('d-r', [A, B, C, D], { pen: 'g', w: 2, fill: 0.05, enter: 'none' }),
            ...(at0 > 0 ? [poly('d-t', [A, B, P], { pen: n === 4 ? 'b' : 'c', fill: 0.24, w: 2.2, enter: 'none' })] : []),
            txt('d-A', at(X0 - 10, Y0 - 7), 'A', { size: 14, enter: 'none' }),
            txt('d-B', at(X0 - 10, Y0 + H + 7), 'B', { size: 14, enter: 'none' }),
            txt('d-C', at(X0 + W + 10, Y0 + H + 7), 'C', { size: 14, enter: 'none' }),
            txt('d-D', at(X0 + W + 10, Y0 - 7), 'D', { size: 14, enter: 'none' }),
            txt('d-h', at(X0 - 8 - wOf(hl, 13) / 2, Y0 + H / 2), hl, { size: 13, enter: 'none' }),
            txt('d-w', at(X0 + W / 2, Y0 - 9), `${nd(w)} 'cm'`, { size: 13, enter: 'none' }),
            /* 三角形の外に出した文字は、細い線で三角形とむすぶ（となりの四角形の面積と、まちがえないように） */
            ...(n && inTri && at0 > 0 && !room
              ? [seg('d-sl', at(X0 + at0 * sc * 0.24, Y0 + H * 0.62), at(ix - wt / 2 - 3, iy), { pen: n === 4 ? 'b' : 'c', w: 1.4, enter: 'fade' }), dotp('d-sd', at(X0 + at0 * sc * 0.24, Y0 + H * 0.62), { r: 2.6, pen: n === 4 ? 'b' : 'c', enter: 'fade' })]
              : []),
            ...(n && inTri && at0 > 0 ? [txt('d-s', at(ix, iy), inTri, { size: 14, bold: true, box: true, pen: n === 4 ? 'b' : n < 3 ? 'e' : 'c' })] : []),
            dotp('d-P', P, { r: 5, pen: 'a' }),
            txt('d-Pn', at(px + (at0 * sc > W - 14 ? -3 : at0 * sc < 14 ? 10 : 4), Y0 + H - 13), 'P', { size: 14, bold: true, pen: 'a', enter: 'none' }),
            ...(n >= 2
              ? brace('d-bp', X0, px, Y0 + H + 6, `"BP"=${len}`, { down: true, pen: 'a', hot: n === 2 })
              : [seg('d-go', at(X0, Y0 + H + 22), at(X0 + 42, Y0 + H + 22), { pen: 'a', w: 2.4, ends: '>', enter: 'none' }), txt('d-gt', at(X0 + 50, Y0 + H + 22), len, { size: 13, pen: 'a', anchor: 'l', enter: 'none' })]),
            ...(n >= 1 ? [txt('d-x', at(PW - 2, Y0 + H + 40), num ? `出発して ${nd(x)} 秒後` : '出発して #a{x} 秒後', { size: 14, anchor: 'r', bold: n === 1, enter: 'none' })] : []),
          ],
          h: Y0 + H + 50,
        }),
      ]);
    };
    s.draw(fig(0), { desc: '点 P は、いま B にある。右へ動くと、△ABP がだんだん大きくなる' });
    s.let('面積がちょうどになるまでの時間', '', {
      line: `出発してから $#a{x}$ 秒後に、$${nd(S)}$ cm² になるとする`,
      fig: fig(1),
      tween: (u) => fig(1, Math.max(0.001, pos * u)),
      ms: 1800,
      desc: '点 P が動くと、三角形の底辺 BP がのびて、面積がふえていく',
      ng: [
        ['点 P の速さ', `秒速 $${nd(v)}$ cm と、もう分かっているよ`],
        ['△ABP の面積', `$${nd(S)}$ cm² と、もう分かっているよ`],
        ['BC の長さ', `$${nd(w)}$ cm と、もう分かっているよ`],
      ],
      why: why('動いているのに、式がつくれるの？', '**x 秒後で止めた1枚の絵**と考える。止まっていれば、ふつうの三角形。', [{ play: [0.25, 0.5, 0.75, 1].map((u) => fig(1, pos * u)), note: 'どの時刻で止めても、底辺 BP の長さから、面積が計算できる' }]),
    });
    s.put(name('BPの長さ', eB), {
      label: 'BP の長さを x で表す',
      goal: '三角形の底辺の長さを、x の式で書く',
      desc: `秒速 $${nd(v)}$ cm で $x$ 秒動いたから、$${nd(v)}×x$`,
      fig: fig(2),
      quiz: askExp('$x$ 秒後の、BP の長さは？', eB, [
        [`${nd(w)}-${eB}`, 'それは、残りの PC の長さだよ'],
        [`[x/${nd(v)}]`, '道のり ＝ 速さ × 時間 だよ'],
        [`${nd(v)}+x`, '1秒ごとに同じ長さずつ進むから、かけ算だよ'],
      ]),
      why: why('BP の長さは、なぜかけ算なの？', `1秒に $${nd(v)}$ cm ずつ進む。だから「**速さ × 時間**」で、進んだ長さが出る。`, [{ lines: ctr(`${nd(v)}×3=${nd(qmul(v, Q(3)))}`), note: `$3$ 秒後なら、BP は $${nd(qmul(v, Q(3)))}$ cm` }, { lines: ctr(`${nd(v)}×x=${eB}`), note: `$x$ 秒後なら、BP は $${eB}$ cm` }]),
    });
    s.put(name('△ABPの面積', `${eB}×${nd(h)}÷2=${eS}`), {
      label: '面積を x で表す',
      goal: '底辺×高さ÷2 で、三角形の面積を書く',
      desc: `底辺は BP の $${eB}$ cm、高さは AB の $${nd(h)}$ cm`,
      fig: fig(3),
      quiz: askExp('△ABP の面積は、どれ？', eS, [
        [cx(qmul(v, h)), '三角形の面積は、最後に $2$ でわるよ'],
        [`${nx(nd(h))}÷2`, `底辺は $x$ cm ではなく、$${eB}$ cm だよ`],
        [cx(qdiv(qmul(w, h), Q(2))), `底辺は、BC 全体ではなく、BP だよ`],
      ]),
      why: why('高さは、どこの長さ？', '底辺を BP とすると、高さは、BP に**垂直な AB**。', [{ fig: fig(3), note: '長方形の角は直角なので、AB と BP は垂直' }], '「÷2」をわすれると、面積が2倍になってしまうよ。'),
    });
    s.equate(new LinEq(eS, nd(S)).line(), {
      same: '△ABP の面積',
      desc: `面積が $${nd(S)}$ cm² になるときをさがすので、＝ でむすぶ`,
      fig: fig(4),
      quiz: askEq(`${eS}=${nd(S)}`, [
        [`${eB}=${nd(S)}`, '左辺は BP の長さ。右辺は面積だよ'],
        [`${cx(qmul(v, h))}=${nd(S)}`, '$÷2$ をわすれているよ'],
        [`${eS}=${nd(qmul(w, h))}`, `$${nd(qmul(w, h))}$ は、長方形全体の面積だよ`],
      ]),
      why: why('何と何が等しいの？', '$x$ で表した △ABP の面積と、問題に書いてある面積。', [{ fig: fig(4), note: `$x$ が大きくなると、左辺の $${eS}$ も大きくなる。ちょうど $${nd(S)}$ になる $x$ をさがす` }]),
    });
    s.solve(new LinEq(eS, nd(S)));
    if (!good) {
      s.check(name('BPの長さ', `${nd(v)}×${nd(x)}=${nd(BP)}`), { ok: false, desc: `BC は $${nd(w)}$ cm しかない。点 P は、その前に C に着いてしまう`, why: whyFit('time', '時間', [{ text: `点 P が動くのは、$x$ が 0 から ${td(qdiv(w, v))} までの間だけ。` }]) });
      return s.none(`△ABP の面積は、${td(S)}cm² にはならない`, { desc: '$x$ の範囲（点 P が動いている間）から、はみ出している', check: `点 P が C に着いたとき、面積はいちばん大きくて $${nd(w)}×${nd(h)}÷2=${nd(qdiv(qmul(w, h), Q(2)))}$ cm²。$${nd(S)}$ cm² にはとどかない。` });
    }
    s.check([name('BPの長さ', `${nd(v)}×${nd(x)}=${nd(BP)}`), name('△ABPの面積', `${nd(BP)}×${nd(h)}÷2=${nd(S)}`)], { desc: `${asDecimal(x)}BP は $${nd(BP)}$ cm で、BC の $${nd(w)}$ cm をこえない。面積も合う`, fig: fig(5), why: whyFit('time', '時間', [{ text: `点 P が C に着くのは ${td(qdiv(w, v))} 秒後。x は、それより後にはならない。` }]) });
    s.answer(`点 P が出発してから **${bd(x)} 秒後**`, {
      desc: '$x$ は、出発してからの時間だった',
      quiz: choose('きかれたことに、どう答える？', `$${nd(x)}$ 秒後`, [
        [`$${nd(BP)}$ cm`, 'それは、BP の長さ。きかれているのは時間だよ'],
        [`$${nd(qdiv(w, v))}$ 秒後`, 'それは、点 P が C に着く時間だよ'],
        [`$${nd(qdiv(x, Q(2)))}$ 秒後`, '三角形の面積を求めるとき、もう $2$ でわってあるよ'],
      ]),
    });
    return s.done({ check: `べつの考え方：面積が $${nd(S)}$ cm² になる底辺は、$${nd(S)}×2÷${nd(h)}=${nd(BP)}$ cm。秒速 $${nd(v)}$ cm なので、$${nd(BP)}÷${nd(v)}=${nd(x)}$ 秒後。` });
  },
};

/* ---- pat：棒をつないだ図形 ---- */

interface Pat {
  N: number;
  shape: 'sq' | 'tri' | 'hex';
}
const SHAPES = {
  sq: { name: '正方形', add: 3, first: 4 },
  tri: { name: '正三角形', add: 2, first: 3 },
  hex: { name: '正六角形', add: 5, first: 6 },
} as const;
export const pat: Word<Pat> = {
  kind: {
    k: 'pat',
    name: '棒をつないだ図形',
    group: '図形',
    sub: '100本で正方形は何個？',
    form: '同じ長さの棒で{a}を作り、\n下の図のように、横につなげていく。\n棒が {0} 本あるとき、何個できる？',
    f: [{ name: '棒の本数', ops: '', size: 'm' }],
    o: [{ name: '作る形', items: [{ v: 'sq', t: '正方形' }, { v: 'tri', t: '正三角形' }, { v: 'hex', t: '正六角形' }] }],
    ex: [vals('pat', [100], ['sq']), vals('pat', [61], ['tri']), vals('pat', [51], ['hex'])],
    note: 'となりの形とは、棒を1本、いっしょに使う',
  },
  make: (t) => {
    const s = t.pick(['sq', 'sq', 'tri', 'hex'] as const);
    return vals('pat', [1 + SHAPES[s].add * t.ri(10, s === 'hex' ? 25 : 45)], [s]);
  },
  read: (v) => {
    const shape = rOpt(v, 0, ['sq', 'tri', 'hex'] as const);
    const N = rInt(v.f[0], '棒の本数', { min: 1, max: 1000000 });
    if (N < SHAPES[shape].first) throw new UserError(`${SHAPES[shape].name}を1個作るには、棒が ${SHAPES[shape].first} 本いります。それより多い数にしてください`);
    return { N, shape };
  },
  text: ({ N, shape }) => `棒${N}本で、${SHAPES[shape].name}を横につなげて作る`,
  ask: ({ N, shape }) => `同じ長さの棒をならべて${SHAPES[shape].name}を作り、図のように横につなげていく。棒を $${N}$ 本ちょうど使うと、${SHAPES[shape].name}は何個できる？`,
  start: ({ shape }) => `できる${SHAPES[shape].name}の個数を求める`,
  solve({ N, shape }) {
    const s = new Story(),
      { name: nm, add, first } = SHAPES[shape];
    const x = Q(N - 1, add),
      good = isNat(x);
    const e1 = nx(add),
      eN = `1+${nx(add)}`;
    const T = new StepTable(
      'w',
      [
        [`"個数（個）"`, '1', '2', '3', '…', { v: 'x', at: 1 }],
        [`"棒（本）"`, String(first), String(first + add), String(first + 2 * add), '…', { v: eN, at: 3 }],
      ],
      { head: 'both', size: 13.5, rowH: 27 },
    );
    /* 棒を1本ずつ。[左はし, 右はし, 何個めの形か]。はじめの1本は 0 */
    const m = shape === 'hex' ? 4 : shape === 'tri' ? 7 : 5,
      L = shape === 'hex' ? 24 : shape === 'tri' ? 50 : 42,
      H = shape === 'hex' ? L * Math.sqrt(3) : shape === 'tri' ? (L * Math.sqrt(3)) / 2 : L,
      Y0 = 8,
      yb = Y0 + H;
    const sticks: [P2, P2, number][] = [];
    let wide = 0;
    if (shape === 'sq') {
      sticks.push([at(0, Y0), at(0, yb), 0]);
      for (let i = 0; i < m; i++) sticks.push([at(i * L, Y0), at((i + 1) * L, Y0), i + 1], [at(i * L, yb), at((i + 1) * L, yb), i + 1], [at((i + 1) * L, Y0), at((i + 1) * L, yb), i + 1]);
      wide = m * L;
    } else if (shape === 'tri') {
      const P = (i: number): P2 => at((i * L) / 2, i % 2 ? Y0 : yb);
      sticks.push([P(0), P(1), 0]);
      for (let i = 0; i < m; i++) sticks.push([P(i), P(i + 2), i + 1], [P(i + 1), P(i + 2), i + 1]);
      wide = ((m + 1) * L) / 2;
    } else {
      /* 正六角形は、たての辺どうしでつながる */
      const W = L * Math.sqrt(3),
        yT = Y0,
        y1 = Y0 + L / 2,
        y2 = Y0 + L * 1.5,
        yB = Y0 + 2 * L;
      sticks.push([at(0, y1), at(0, y2), 0]);
      for (let i = 0; i < m; i++) {
        const x0 = i * W;
        sticks.push([at(x0, y1), at(x0 + W / 2, yT), i + 1], [at(x0 + W / 2, yT), at(x0 + W, y1), i + 1], [at(x0, y2), at(x0 + W / 2, yB), i + 1], [at(x0 + W / 2, yB), at(x0 + W, y2), i + 1], [at(x0 + W, y1), at(x0 + W, y2), i + 1]);
      }
      wide = m * W;
    }
    const bot = shape === 'hex' ? Y0 + 2 * L : yb;
    const unit = shape === 'hex' ? L * Math.sqrt(3) : shape === 'tri' ? L / 2 : L;
    const X0 = (PW - wide - 34) / 2;
    const mv = (p: P2): P2 => [p[0] + X0, p[1]];
    /** n：0 はじめ、1 x、2 ふえた棒 3x、3 全部の棒、4 方程式、5 数を入れた。show：いま見えている棒の数 */
    const fig = (n: number, show: number = sticks.length): Scene =>
      sheet(`棒で作った${nm}が横につながった図。はじめの1本はだいだい、あとは1個ごとに${add}本ずつ青い棒がふえる${['', '。x 個できるとする', `。青い棒は${nx(add)}本`, `。棒は全部で 1+${nx(add)} 本`, `。棒は${N}本`, '。数を入れて確かめた'][n]}`, [
        (): Block => {
          const els: El[] = sticks.slice(0, Math.ceil(show)).map(([p, q, i], j) => seg(`p-${j}`, mv(p), mv(q), { pen: i ? 'a' : 'b', w: i ? 3.6 : 5, enter: 'none', ...((n === 2 && i) || (n === 3 && !i) ? { hot: true } : {}), ...(i % 2 || !i ? {} : { o: 0.62 }) }));
          for (let i = 0; i < m; i++) if (show > (i + 1) * add) els.push(txt(`p-t${i}`, at(X0 + unit * (i + (shape === 'tri' ? 1 : 0.5)), shape === 'tri' ? (i % 2 ? Y0 + H * 0.36 : Y0 + H * 0.66) : (Y0 + bot) / 2), `+${add}`, { size: shape === 'tri' ? 12.5 : 14, pen: 'a', bold: true }));
          els.push(txt('p-one', at(Math.max(wOf('1本', 12.5) / 2, X0 - 5), bot + 13), '1本', { size: 12.5, pen: 'b', bold: true, enter: 'none' }));
          if (show >= sticks.length) els.push(txt('p-etc', at(X0 + wide + 20, (Y0 + bot) / 2), '…', { size: 20, bold: true, pen: 'g' }));
          els.push(txt('p-say', at(PW, bot + 13), n === 5 ? `1+${add}×${nd(x)}=${N} "本"` : n >= 4 ? `1+${nx(add)}=${N}` : n === 3 ? `#b{1}+#a{${nx(add)}} "本"` : n === 2 ? `青い棒は #a{${nx(add)}} "本"` : `1個ふえるごとに #a{+${add}} "本"`, { size: 13.5, anchor: 'r', bold: n >= 2, enter: 'none' }));
          return { els, h: bot + 23 };
        },
        (y) => (n === 5 ? T.at(9, { y, set: { '0-5': nd(x), '1-5': String(N) }, hot: ['1-5'] }) : n === 4 ? T.at(9, { y, hot: ['1-5'] }) : T.at(n, { y, ask: n === 0 ? false : ['1-5'] })),
      ]);
    s.draw(fig(0), { desc: `はじめの1本（だいだい）を置くと、あとは $${add}$ 本（青）で1個できる`, tween: (u) => fig(0, 1 + (sticks.length - 1) * u), ms: 2200 });
    s.let(`できる${nm}`, '個', {
      line: `${nm}が $#a{x}$ 個できるとする`,
      fig: fig(1),
      desc: `表の、いちばん右。$x$ 個めまでの棒の数を考える`,
      quiz: choose('何を $x$ とする？', `できる${nm}の個数`, [
        ['棒の本数', `$${N}$ 本と、もう分かっているよ`],
        ['1個ごとにふえる棒の数', `図を見ると、$${add}$ 本と分かるよ`],
        [`${nm}の1辺の長さ`, '長さは、きかれていないよ'],
      ]),
    });
    s.put(name('青い棒', e1), {
      label: 'ふえた棒の数を表す',
      goal: '青い棒の数を、x の式で書く',
      desc: `1個につき $${add}$ 本ずつだから、$x$ 個で $${e1}$ 本`,
      fig: fig(2),
      quiz: askExp(`青い棒は、$x$ 個で何本？`, e1, [
        [`x+${add}`, `1個ごとに $${add}$ 本ずつ。たし算を $x$ 回くり返すから、かけ算だよ`],
        [nx(first), `となりの${nm}と、棒を1本いっしょに使っているよ`],
        [`${e1}+1`, 'それは、だいだいの棒もふくめた数だよ'],
      ]),
      why: why(`${nm}は${first}本なのに、なぜ${add}本ずつなの？`, `となりの形と、**棒を1本いっしょに使う**から。新しくいるのは $${add}$ 本だけ。`, [{ play: Array.from({ length: Math.min(4, m) }, (_, i) => fig(0, 1 + add * (i + 1))), note: `${nm}が1個ふえるごとに、青い棒が $${add}$ 本ふえる` }], `$${nx(first)}$ とすると、いっしょに使っている棒を、2回数えてしまう。`),
    });
    s.put(name('棒の数', eN), {
      label: '棒の数を x で表す',
      goal: '全部の棒の数を、x の式で書く',
      desc: `はじめの $1$ 本と、青い $${e1}$ 本を合わせる`,
      fig: fig(3),
      quiz: askExp('棒は、全部で何本？', eN, [
        [e1, 'はじめの1本（だいだい）を、わすれているよ'],
        [`${first}+${e1}`, `1個めの青い棒も、$${e1}$ の中に入っているよ`],
        [nx(first), 'いっしょに使っている棒を、2回数えているよ'],
      ]),
      why: why('この式で、ほんとうに合っているの？', `$x$ に**小さい数を入れて、図と見くらべる**と分かる。`, [{ lines: ctr(`1+${add}×1=${1 + add}`), note: `1個なら $${first}$ 本。図と同じ` }, { lines: ctr(`1+${add}×3=${1 + add * 3}`), note: `3個なら $${1 + add * 3}$ 本。図で数えても同じ` }], '式をつくったら、$x=1$、$x=2$ で試すくせをつけよう。'),
    });
    const E = new LinEq(eN, String(N));
    s.equate(E.line(), {
      same: '棒の数',
      desc: `棒は $${N}$ 本ちょうど。$x$ の式と、＝ でむすぶ`,
      fig: fig(4),
      quiz: askEq(`${eN}=${N}`, [
        [`${e1}=${N}`, 'はじめの1本を、わすれているよ'],
        [`${nx(first)}=${N}`, 'いっしょに使っている棒を、2回数えているよ'],
        [`${eN}=x`, `右辺は、棒の数の $${N}$ 本だよ`],
      ]),
      why: why('表を右へのばしていけば、いいのでは？', `それでも分かる。でも、$${N}$ 本までのばすのはたいへん。**式にすると、とび先が一度に求められる**。`, [{ fig: fig(4), note: '表のいちばん右のますが、方程式になっている' }]),
    });
    s.solve(E);
    if (!good) {
      const q = Math.floor((N - 1) / add),
        rest = N - 1 - q * add;
      s.check(name(`${nm}の個数`, nd(x)), { ok: false, desc: '個数が、整数にならない', why: whyFit('count', '個数') });
      return s.none(`${N}本ちょうどでは、作れない`, { desc: `$${q}$ 個できて、棒が $${rest}$ 本余る`, check: `$${q}$ 個なら $1+${add}×${q}=${1 + add * q}$ 本、$${q + 1}$ 個なら $${1 + add * (q + 1)}$ 本。$${N}$ 本は、その間にある。` });
    }
    s.check(ctr(`1+${add}×${nd(x)}=${N}`), { desc: `棒の数が、ちょうど $${N}$ 本になる`, fig: fig(5), why: whyFit('count', '個数') });
    s.answer(`${nm}は **${td(x)} 個**できる`, {
      desc: `$x$ は、${nm}の個数だった`,
      quiz: choose('きかれたことに、どう答える？', `$${nd(x)}$ 個`, [
        [`$${nd(x)}$ 本`, `$x$ は${nm}の数。数え方は「個」だよ`],
        [`$${add * x.n}$ 個`, 'それは、青い棒の本数だよ'],
        [`$${x.n + 1}$ 個`, `はじめの1本は、${nm}の数には入らないよ`],
      ]),
    });
    return s.done({ check: `べつの考え方：はじめの1本をのぞくと $${N}-1=${N - 1}$ 本。$${add}$ 本で1個できるから、$${N - 1}÷${add}=${nd(x)}$ 個。` });
  },
};
