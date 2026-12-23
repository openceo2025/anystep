/* ワークによく出るのに、ほかの型では打てなかった2つ。
 *   away  ある数からのきょりが □ の数（−3 からのきょりが 5 の数は、2 と −8）
 *   orig  基準を求める（基準とのちがいが ＋5 の人が 73点 → 基準は 68点。ほかの人の点数も出す） */
import { qadd, qneg, qsub } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { dotp, txt, type El, type Scene } from '../../figure/scene.ts';
import { steps, why } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { nMx, pMx } from '../../math/num.ts';
import { choose, dMx, fine, M, numOf, penOf, rN, sg, T, UNIT, UT, type Num, type Sub } from './base.ts';
import { NLine } from './figs.ts';

/* ---- away：ある数からのきょりが □ の数 ---- */

export const away: Sub<{ a: Num; n: Num }> = {
  kind: {
    k: 'away',
    name: 'ある数からのきょり',
    group: '絶対値と大小',
    sub: '「−3 からのきょりが 5 の数」など',
    form: '数直線で、{0} からの\nきょりが {1} の数',
    f: [{ name: 'もとの数', keys: ['frac'], ops: '-.', size: 's' }, { name: 'きょり', keys: ['frac'], ops: '.', size: 's' }],
    ex: [vals('away', [-3, 5]), vals('away', [2, 6]), vals('away', ['-1.5', 4])],
  },
  read(v) {
    const a = rN(v.f[0], 'もとの数', { min: -1000, max: 1000 }),
      n = rN(v.f[1], 'きょり', { min: -1000, max: 1000 });
    if (n.v <= 0) throw new UserError('きょりは、0 より大きい数にしてください');
    fine([a, n], '数');
    return { a, n };
  },
  text: ({ a, n }) => `${T(a.s)} からのきょりが ${T(n.s)} の数`,
  ask: ({ a, n }) => ({ text: `数直線で、$${a.s}$ からのきょりが $${n.s}$ である数を、すべて答えよう。` }),
  start: ({ a, n }) => `${T(a.s)} から ${T(n.s)} はなれた数を見つける`,
  make: (t) => until(() => {
    const a = t.nz(-7, 6),
      n = t.ri(2, 9);
    return Math.abs(a) !== n && vals('away', [a, n]);
  }),
  solve({ a, n }) {
    const b = steps();
    const frac = a.s.includes('[') || n.s.includes('[');
    const S = (x: Num): string => (frac ? nMx(x.q) : dMx(x.q));
    const R = numOf(qadd(a.q, n.q)),
      Lf = numOf(qsub(a.q, n.q));
    const L = new NLine([Lf.v, a.v, R.v], { rows: frac ? 1.4 : 1.7, below: frac ? 62 : 46, tall: frac });
    const lab = L.unit * n.v > 20 ? n.s : '';
    const near = L.unit * n.v < 30;
    const fig = (k: number): Scene => {
      const els: (El | null)[] = [
        ...(k === 1 ? [...L.arrow('r', a.v, a.v + n.v * 0.35, 0, '', 'c').slice(0, 1), ...L.arrow('l', a.v, a.v - n.v * 0.35, 0, '', 'c').slice(0, 1)] : []),
        ...(k >= 2 ? [...L.arrow('r', a.v, R.v, 0, lab, 'c'), dotp('pr', [R.v, 0], { pen: penOf(R.v), r: 6, hot: k === 2 }), L.under('ur', R.v, S(R), penOf(R.v))] : []),
        ...(k >= 3 ? [...L.arrow('l', a.v, Lf.v, 0, lab, 'c'), dotp('pl', [Lf.v, 0], { pen: penOf(Lf.v), r: 6, hot: true }), L.under('ul', Lf.v, S(Lf), penOf(Lf.v))] : []),
        dotp('a', [a.v, 0], { pen: 'd', r: 6, hot: k === 0 }),
        /* 3つの点が近いときは、もとの数の名前を、答えのじゃまにならないように消す */
        k >= 2 && near ? null : L.under('ua', a.v, a.s, 'd'),
      ];
      return L.scene(els, k < 2 ? `数直線の ${T(a.s)} の点` : `${T(a.s)} から${k >= 3 ? '左右' : '右'}に ${T(n.s)} はなれた点`);
    };
    b.start(ctr(`${a.s}"からのきょりが"#c{${n.s}}`), { label: '問題', desc: `もとになる点は $${a.s}$。ここから、長さ $${n.s}$ だけはなれた点をさがす`, goal: `${T(a.s)} の点から考える`, fig: fig(0) });
    b.add(ctr(`${a.s}→"右へ"${n.s}"、左へ"${n.s}`), {
      label: '進む向きを考える',
      goal: '右と左の、どちらに進めばよいかを決める',
      desc: 'きょりは長さのこと。向きは決まっていないので、右と左の両方に進む',
      why: why('なぜ、両方に進むの？', '「きょりが $5$」は、**どちらの向きか**を言っていない。だから、右にも左にも1つずつある。', [
        { fig: fig(1), note: `$${a.s}$ から、右にも左にも同じだけ進める` },
        { text: `「$${a.s}$ より $${n.s}$ 大きい数」なら右だけ、「小さい数」なら左だけだよ。` },
      ]),
      quiz: choose(`$${a.s}$ から、どちらへ進む？`, '右と左の両方', [['右だけ', '左へ進んでも、きょりは同じだよ'], ['左だけ', '右へ進んでも、きょりは同じだよ']]),
      fig: fig(1),
    });
    const neg0 = numOf(qneg(n.q));
    b.group({
      label: '右と左の点を見つける',
      goal: '右と左に進んで、着いた所の数を読む',
      desc: `右へ $${n.s}$ 進むと $${S(R)}$、左へ $${n.s}$ 進むと $${S(Lf)}$`,
      quiz: choose(`$${a.s}$ からのきょりが $${n.s}$ の数は？`, `$${S(R)}$ と $${S(Lf)}$`, [
        a.v ? [`$${dMx(n.q)}$ と $${S(neg0)}$`, `それは、$0$ からのきょりが $${n.s}$ の数だよ。$${a.s}$ から数えよう`] : null,
        [`$${S(R)}$ だけ`, '左がわにも、同じきょりの点がないかな'],
        [`$${S(Lf)}$ だけ`, '右がわも見てみよう'],
      ]),
    });
    b.step(ctr(`"右へ"${n.s}→${a.s}+${n.s}=${S(R)}`), { label: `右へ ${T(n.s)} 進む`, desc: `$${a.s}$ から右へ $${n.s}$ 進むと、$${S(R)}$`, fig: fig(2) });
    b.step([ctr(`"右へ"${n.s}→${a.s}+${n.s}=${S(R)}`), ctr(`"左へ"${n.s}→${a.s}-${n.s}=${S(Lf)}`)], {
      label: `左へ ${T(n.s)} 進む`,
      desc: `$${a.s}$ から左へ $${n.s}$ 進むと、$${S(Lf)}$`,
      why: why('絶対値とは、何がちがうの？', `絶対値は、**0 からの**きょり。今は、**$${a.s}$ からの**きょり。出発する点がちがうだけで、考え方は同じ。`, [{ text: `だから答えの2つの数は、$0$ ではなくて $${a.s}$ をまん中にして、左右に同じだけはなれている。` }]),
      fig: fig(3),
    });
    return b.done({ answer: `$${S(R)}$ と $${S(Lf)}$`, check: `$${S(R)}$ と $${S(Lf)}$ のまん中は $${a.s}$。どちらも、$${a.s}$ から $${n.s}$ だけはなれている`, doneGoal: 'あてはまる数が、ぜんぶ見つかった！' });
  },
};

/* ---- orig：基準を求める ---- */

const CX: Record<string, { what: string; a: string; b: string; base: string }> = {
  ten: { what: 'テストの点数', a: 'Aさん', b: 'Bさん', base: '基準の点数' },
  cm: { what: '身長', a: 'Aさん', b: 'Bさん', base: '基準の身長' },
  kg: { what: '荷物の重さ', a: '荷物A', b: '荷物B', base: '基準の重さ' },
  g: { what: 'たまごの重さ', a: 'たまごA', b: 'たまごB', base: '基準の重さ' },
  satsu: { what: '貸し出した本の数', a: '月曜日', b: '火曜日', base: '基準の冊数' },
};
const CK = Object.keys(CX);
interface Orig {
  d: Num;
  x: Num;
  /** もう1人のちがい。聞かないときは null */
  e: Num | null;
  u: string;
}
export const orig: Sub<Orig> = {
  kind: {
    k: 'orig',
    name: '基準を求める',
    group: '基準とのちがい',
    sub: '1人の値と、ちがいから',
    form: '{a}\nA は基準より {0} で、じっさいは {1}。\n基準と、ちがいが {2} の B の値',
    f: [{ name: 'A のちがい', ops: '+-.', size: 's' }, { name: 'A の値', ops: '.', size: 's' }, { name: 'B のちがい', ops: '+-.', size: 's' }],
    o: [{ name: '何の値か', items: CK.map((k) => ({ v: k, t: `${CX[k].what}（${UT[k].trim()}）` })) }],
    ex: [vals('orig', ['+5', 73, -8], ['ten']), vals('orig', [-3, 62, '+4'], ['ten']), vals('orig', ['-2.5', 150, ''], ['cm'])],
    note: '基準だけを求めるときは、B のちがいは空のままでよい',
  },
  read(v) {
    const d = rN(v.f[0], 'A のちがい', { noFrac: true, min: -10000, max: 10000 }),
      x = rN(v.f[1], 'A の値', { noFrac: true, min: 0, max: 100000 }),
      e = v.f[2]?.length ? rN(v.f[2], 'B のちがい', { noFrac: true, min: -10000, max: 10000 }) : null;
    fine(e ? [d, x, e] : [d, x], '数');
    const u = rOpt(v, 0, CK);
    const B = x.v - d.v;
    if (B < 0) throw new UserError('この数だと、基準が 0 より小さくなってしまいます。A の値を大きくするか、ちがいを見直してください');
    if (e && B + e.v < 0) throw new UserError('この数だと、B の値が 0 より小さくなってしまいます。B のちがいを見直してください');
    if (u === 'satsu' && [d, x, ...(e ? [e] : [])].some((n) => n.q.d !== 1)) throw new UserError('本の数は、整数で入れてください');
    return { d, x, e, u };
  },
  text: ({ d, x, e, u }) => `ちがい ${T(sg(d.q))} が ${T(x.s)}${UT[u]}：基準${e ? 'と B' : ''} は？`,
  ask: ({ d, x, e, u }) => ({
    text: `${CX[u].what}を、${CX[u].base}とのちがいで表すと、${CX[u].a}は $${d.v ? sg(d.q) : '0'}$${UT[u]}${e ? `、${CX[u].b}は $${e.v ? sg(e.q) : '0'}$${UT[u]}` : ''}だった。${CX[u].a}のじっさいの値は $${x.s}${UNIT[u]}$。${CX[u].base}${e ? `と、${CX[u].b}の値` : ''}を求めよう。`,
  }),
  start: ({ u }) => `${CX[u].base}を求める`,
  make: (t) => {
    const u = t.pick(['ten', 'ten', 'cm', 'g', 'satsu']);
    const B = u === 'ten' ? t.pick([60, 65, 68, 70, 72]) : u === 'cm' ? t.pick([148, 150, 155]) : u === 'g' ? t.pick([55, 60, 62]) : t.pick([30, 45, 50]);
    const [d, e] = until(() => {
      const p = [t.nz(-12, 12), t.nz(-12, 12)];
      return Math.abs(p[0] - p[1]) > 2 && p[0] !== -p[1] && p;
    });
    return vals('orig', [d > 0 ? `+${d}` : d, B + d, e > 0 ? `+${e}` : e], [u]);
  },
  solve({ d, x, e, u }) {
    const b = steps();
    const { a: An, b: Bn, base } = CX[u],
      U = UNIT[u];
    const B = numOf(qsub(x.q, d.q)),
      y = e && numOf(qadd(B.q, e.q));
    const ds = d.v ? sg(d.q) : '0',
      es = e ? (e.v ? sg(e.q) : '0') : '';
    /* 目もりは「基準とのちがい」。じっさいの値は、点の下に書く */
    const L = new NLine([d.v, 0, ...(e ? [e.v] : [])], { rows: 2.6, below: 62, label: () => null });
    const w = (v: number): boolean => L.unit * Math.abs(v) > 26;
    const fig = (k: number): Scene =>
      L.scene(
        [
          dotp('o', [0, 0], { pen: 'b', r: 6.5, hot: k === 1 }),
          txt('ot', [0, 0], '"基準"', { pen: 'b', dy: 24, size: 13.5, enter: 'none' }),
          k ? txt('ov', [0, 0], dMx(B.q), { pen: 'b', dy: 44, size: 16, bold: true }) : null,
          ...(d.v ? [...L.arrow('d', 0, d.v, 0, w(d.v) ? ds : '', penOf(d.v)), dotp('a', [d.v, 0], { pen: penOf(d.v), r: 6 })] : []),
          ...(d.v ? [txt('at', [d.v, 0], '"A"', { pen: penOf(d.v), dy: 24, size: 13.5 }), txt('av', [d.v, 0], x.s, { pen: penOf(d.v), dy: 44, size: 16, bold: true })] : []),
          ...(k >= 2 && e && e.v && y ? [...L.arrow('e', 0, e.v, 1, w(e.v) ? es : '', 'c'), dotp('b', [e.v, 0], { pen: 'c', r: 6, hot: true }), ...(e.v === d.v ? [] : [txt('bt', [e.v, 0], '"B"', { pen: 'c', dy: 24, size: 13.5 }), txt('bv', [e.v, 0], dMx(y.q), { pen: 'c', dy: 44, size: 16, bold: true })])] : []),
        ],
        k ? `基準 ${T(dMx(B.q))} と、A ${T(x.s)}${k >= 2 && y ? `、B ${T(dMx(y.q))}` : ''} の位置` : `基準と、A ${T(x.s)} の位置。ちがいは ${T(ds)}`,
      );
    const dir = d.v < 0 ? '小さい' : '大きい',
      ad = dMx(Math.abs(d.v));
    b.start(ctr(`"基準"→"${An}"${ds}${U}、"${An}は"${x.s}${U}`), {
      label: '問題',
      desc: d.v ? `$${ds}$ は、「基準より $${ad}$ ${dir}」という意味` : '$0$ は、「基準とちょうど同じ」という意味',
      goal: 'ちがいの意味を、図で確かめる',
      fig: fig(0),
    });
    b.add(ctr(`"基準"→${x.s}-${pMx(d.q, true)}=#b{${dMx(B.q)}}`), {
      label: '基準を求める',
      goal: 'A の値から、基準までもどる',
      desc: d.v ? `A は基準より $${ad}$ ${dir}。だから基準は、$${x.s}$ より $${ad}$ ${d.v < 0 ? '大きい' : '小さい'}` : 'ちがいが $0$ なので、基準は A の値と同じ',
      why: why('なぜ、ひき算でもどれるの？', '（じっさいの値）＝（基準）＋（ちがい）。だから、**じっさいの値から、ちがいをひく**と基準になる。', [
        { fig: fig(0), note: d.v ? `矢印を、A から基準へ、逆にたどる。${d.v < 0 ? '右' : '左'}へ $${ad}$ もどる` : 'A と基準は、同じ所にある' },
        ...(d.v < 0 ? [{ lines: [ctr(`${x.s}-(${ds})=${x.s}+${ad}`)], note: '負の数をひくと、大きくなる' }] : []),
      ]),
      quiz: choose(`${base}は、どれ？`, M(dMx(B.q) + U), [
        d.v ? [M(dMx(qadd(x.q, d.q)) + U), `A は基準より${dir}。基準は、A より大きいかな、小さいかな`] : null,
        e && e.v !== d.v ? [M(dMx(qsub(x.q, e.q)) + U), 'B のちがいを使っているよ。A のちがいを使おう'] : null,
        d.v ? [M(x.s + U), 'それは A の値。基準とは、ちがいの分だけずれているよ'] : [M(`0${U}`), '$0$ は「ちがい」だよ。A の値を見よう'],
      ]),
      fig: fig(1),
    });
    if (e && y)
      b.add(ctr(`"B"→#b{${dMx(B.q)}}${e.v < 0 ? '-' : '+'}${dMx(Math.abs(e.v))}=#c{${dMx(y.q)}}`), {
        label: 'B の値を求める',
        goal: '基準から、B のちがいの分だけ動かす',
        desc: `基準の $${dMx(B.q)}$ に、B のちがい $${es}$ をたす`,
        why: why('A の値から、直接もとめてはいけないの？', 'B のちがいは、**基準から**のちがい。A からのちがいではないので、いちど基準にもどる。', [{ fig: fig(2), note: '2つの矢印は、どちらも基準の点から出ている' }]),
        quiz: choose(`${Bn}の値は、どれ？`, M(dMx(y.q) + U), [
          [M(dMx(qadd(x.q, e.q)) + U), 'A の値からではなく、基準の値から考えるよ'],
          e.v ? [M(dMx(qsub(B.q, e.q)) + U), `$${es}$ は、基準より大きいかな、小さいかな`] : null,
          [M(dMx(B.q) + U), 'それは基準の値だよ。ちがいの分だけ動かそう'],
        ]),
        fig: fig(2),
      });
    return b.done({
      answer: `基準 $${dMx(B.q)}${U}$${y ? `、${Bn} $${dMx(y.q)}${U}$` : ''}`,
      check: `基準の $${dMx(B.q)}$ に A のちがい $${ds}$ をたすと、$${x.s}$。A のじっさいの値になる`,
      doneGoal: '基準が求められた！',
    });
  },
};
