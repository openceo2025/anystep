/* 基本の型：2辺から残りの辺（leg）・方眼の正方形（grid）・直角三角形かどうか（inv）・√の長さの作図（spi）。 */
import { Q, qadd, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { circleCircle, polar, triSSS, type P2 } from '../../figure/geom.ts';
import { ang, dotp, gridEl, poly, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { steps, why, type Builder, type Ng } from '../../kit/build.ts';
import { calc, calc0, ctr, eq, say } from '../../kit/line.ts';
import { hypOf, lenOf, powMx, pythag, rootLen, sqOf, squaresOn, whyHyp, whyMinus, whyPlus, whyPyth, type Len } from '../../kit/pythag.ts';
import type { FieldDef, Why } from '../../kit/theme.ts';
import { chooseVal } from '../../kit/value.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { mWidth, mx } from '../../math/m.ts';
import { nMx, qnum } from '../../math/num.ts';
import { M, N, T, about, canTri, cm, cm2, isRat, near, rLen, type Job, type Part1 } from './base.ts';
import { FW, arcEl, draw, qm, type Geo } from './fig.ts';

/** 長さの欄（√・分数・小数もよい） */
export const LF = (name: string): FieldDef => ({ name, keys: ['root', 'frac'], ops: '.', size: 's' });
/** 整数の欄 */
export const IF = (name: string, ops: string = ''): FieldDef => ({ name, ops, size: 's' });

/** よく出る整数の組（ピタゴラス数）の何倍か */
const TRIPLES = [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [9, 40, 41]] as const;
export function tripleNote(a: Len, b: Len, c: Len): string {
  if (![a, b, c].every(isRat)) return '';
  const [x, y, z] = [N(a), N(b), N(c)].sort((p, q) => p - q);
  for (const t of TRIPLES) {
    const k = x / t[0];
    if (near(y, k * t[1]) && near(z, k * t[2])) {
      const r = `$${t[0]}:${t[1]}:${t[2]}$`;
      return near(k, 1) ? `${r} は、よく出る整数の組。おぼえておくと、見つけやすい` : `3辺の比は ${r}。よく出る整数の組と、同じ形`;
    }
  }
  return '';
}

/* ---- leg：2辺から、残りの辺 ---- */

function legJob(hypo: boolean, p: Len, q: Len): Job {
  /* hypo：p・q が直角をはさむ2辺。そうでないとき：p が斜辺、q がほかの1辺 */
  if (!hypo && N(p) <= N(q)) throw new UserError('斜辺は、いちばん長い辺です。斜辺を、もう1つの辺より長くしてください');
  const a = hypo ? p : q;
  const x = hypo ? hypOf(p, q) : rootLen(qsub(sqOf(p), sqOf(q)));
  if (Math.max(N(p), N(q)) / Math.min(N(p), N(q), N(x)) > 60) throw new UserError('三角形が細長すぎて、図にかけません。2辺の長さを、もう少し近い数にしてください');
  const shape = { a: N(a), b: hypo ? N(q) : N(x) };
  const sides = (s: string): [string, string, string] => (hypo ? [p.s, q.s, s] : [q.s, s, p.s]);
  const alt = `直角三角形。直角をはさむ2辺が ${T(sides('x')[0])} と ${T(sides('x')[1])}、斜辺が ${T(sides('x')[2])}`;
  const F0 = (s: string, hot: string, plain = false): Scene => squaresOn({ ...shape, st: 0, sides: sides(s), hot, plain, alt });
  return {
    text: hypo ? `直角をはさむ2辺が ${T(p)}cm、${T(q)}cm の直角三角形の斜辺` : `斜辺が ${T(p)}cm、1辺が ${T(q)}cm の直角三角形の残りの辺`,
    ask: { text: hypo ? `直角をはさむ2辺が ${cm(p.s)}、${cm(q.s)} の直角三角形がある。斜辺の長さ $x'cm'$ を求めよう。` : `斜辺が ${cm(p.s)}、ほかの1辺が ${cm(q.s)} の直角三角形がある。残りの辺の長さ $x'cm'$ を求めよう。` },
    start: '直角三角形の、残りの辺の長さを求める',
    pic: () => F0('x', '', true),
    solve() {
      const b = steps();
      b.start([], { label: '問題の図', desc: '直角の印がある三角形。2辺の長さがわかっている', goal: '直角三角形の、残りの辺の長さを求める', fig: F0('x', '', true) });
      const ss = sides('x'),
        h = ss[2];
      const isA = '直角の印にさわっている辺だね。斜辺は、直角の向かいにあるよ';
      b.add(say(hypo ? '直角の向かいの辺 #b{$x$} が**斜辺**' : `直角の向かいの辺 #b{$${h}$} が**斜辺**。$x$ は斜辺ではない`), {
        label: '斜辺を見つける',
        goal: 'どの辺が斜辺かを、図でたしかめる',
        desc: '直角の印にさわっていない、向かいがわの1辺が斜辺',
        why: whyHyp(ss, [shape.a, shape.b]),
        quiz: chooseVal('斜辺は、どの辺？', M(h), [[M(ss[0]), isA], [M(ss[1]), isA]], '斜辺は、いちばん長い辺でもある'),
        fig: F0('x', 'c'),
      });
      const sq = [powMx(ss[0]), powMx(ss[1]), powMx(ss[2])] as [string, string, string];
      const dec = [p, q].some((l) => l.s.includes('.'));
      const n = (l: Len): string => nMx(sqOf(l), dec);
      const nums: [string, string, string] = hypo ? [n(p), n(q), 'x^2'] : [n(q), 'x^2', n(p)];
      const full: [string, string, string] = hypo ? [n(p), n(q), n(x)] : [n(q), n(x), n(p)];
      const S = (st: 1 | 2 | 3, areas: [string, string, string], say2: string, hot = ''): Scene => squaresOn({ ...shape, st, areas, hot, alt: `直角三角形の3辺の外に、正方形がついた図。${say2}` });
      const ans = pythag(b, {
        legs: hypo ? [{ n: p.s, v: p }, { n: q.s, v: q }] : [{ n: q.s, v: q }, { n: 'x' }],
        hyp: hypo ? { n: 'x' } : { n: p.s, v: p },
        fig: (st, now) => {
          if (st === 'set') return S(1, sq, '面積は、それぞれの辺の2乗');
          if (st === 'move') return S(3, ['', '', sq[2]], '斜辺の正方形に、ほかの2つがぴったり入っている');
          if (st === 'square') return S(hypo ? 2 : 1, nums, '小さい2つの正方形の面積がわかった');
          if (st === 'sum') return hypo ? S(3, full, '小さい2つの正方形が、斜辺の正方形にぴったり入った') : S(1, full, '斜辺の正方形から、わかっている正方形をひいた残りが出た', 'b');
          if (st === 'root') return S(1, full, `面積から、1辺 x の長さを求める`, hypo ? 'c' : 'b');
          return F0(now, hypo ? 'c' : 'b');
        },
      });
      const note = tripleNote(p, q, ans);
      return b.done({
        answer: `$x=${ans.s}$（$'cm'$）`,
        check: (hypo ? `逆に、$${n(ans)}-${n(q)}=${n(p)}$ で、もとの辺の2乗にもどる。` : `たしてみると、$${n(q)}+${n(ans)}=${n(p)}$ で、斜辺の2乗と同じになる。`) + (note ? `\n${note}。` : isRat(ans) ? '' : `\n$${ans.s}$ は、およそ $${about(N(ans))}$。斜辺がいちばん長いので、大きさも合っている。`),
        doneGoal: '残りの辺の長さがわかった！',
      });
    },
  };
}
const leg: Part1 = {
  kind: {
    k: 'leg',
    name: '残りの辺',
    group: '基本',
    sub: '2辺から、残りの1辺を求める',
    form: '直角三角形の {a} が\n{0} cm と {1} cm のとき、残りの辺は？',
    f: [LF('1つめの長さ'), LF('2つめの長さ')],
    o: [{ name: 'わかっている辺', items: [{ v: 'hyp', t: '直角をはさむ2辺' }, { v: 'leg', t: '斜辺と、ほかの1辺' }] }],
    ex: [vals('leg', [3, 4], ['hyp']), vals('leg', [13, 5], ['leg']), vals('leg', [2, 6], ['hyp']), vals('leg', ['√{15}', 3], ['leg']), vals('leg', ['1.5', 2], ['hyp'])],
    note: '「斜辺と、ほかの1辺」のときは、斜辺を先に入れる。√ や小数も使える',
    preview: (v) => leg.read(v).pic!(),
  },
  read: (v) => legJob(rOpt(v, 0, ['hyp', 'leg']) === 'hyp', rLen(v, 0, '1つめの長さ'), rLen(v, 1, '2つめの長さ')),
};

/* ---- grid：方眼の上の3つの正方形 ---- */

function gridJob(a: number, b: number): Job {
  const s = a + b,
    c2 = a * a + b * b,
    c = rootLen(Q(c2));
  const P: Record<string, P2> = { C: [0, 0], A: [0, a], B: [b, 0], D: [s, b], E: [a, s], F: [-a, a], G: [-a, 0], I: [b, -b], J: [0, -b], K: [s, 0], L: [s, s], N: [0, s] };
  const g: Geo = {
    P,
    segs: ['AB', 'BC', 'CA'],
    names: '-',
    h: 236,
    box: { x0: 10, x1: 333, y0: 10, y1: 10 },
    back: (f) => [gridEl('grid', { x0: f([-a, 0])[0], y0: f([0, -b])[1], x1: f([s, 0])[0], y1: f([0, s])[1] }, f([1, 0])[0] - f([0, 0])[0], f([1, 0])[0] - f([0, 0])[0], { o: 0.8 })],
  };
  const sq = (areas: [string, string, string], o: { box?: boolean; hot?: boolean } = {}): Scene =>
    draw(g, {
      fills: [
        { id: 'qa', p: 'CAFG', pen: 'a', fill: 0.26, line: true },
        { id: 'qb', p: 'CBIJ', pen: 'c', fill: 0.26, line: true },
        { id: 'qc', p: 'ABDE', pen: 'b', fill: o.box ? 0.34 : 0.22, line: true, hot: o.hot },
        ...(o.box ? (['BKD', 'DLE', 'ENA', 'ACB'] as const).map((p, i) => ({ id: `w${i}`, p, pen: 'd' as const, fill: 0.2, line: true })) : []),
      ],
      ...(o.box ? { more: ['CK', 'KL', 'LN', 'NC'].map((x) => ({ s: x, w: 2.4, pen: 'd' as const })) } : {}),
      angs: [{ a: 'ACB', right: true }],
      extra: (f) => [
        [areas[0], [-a / 2, a / 2], 'a'] as const,
        [areas[1], [b / 2, -b / 2], 'c'] as const,
        [areas[2], [s / 2, s / 2], 'b'] as const,
      ].flatMap(([v, p, pen], i) => (v ? [txt(`q${i}`, f(p as P2), qm(v), { pen, bold: true, size: 17, box: true })] : [])),
      alt: `方眼の上の、直角をはさむ2辺が ${a} ますと ${b} ますの直角三角形。3つの辺の外に、正方形がついている${o.box ? '。ななめの正方形は、1辺 ' + s + ' ますの正方形でかこまれている' : ''}`,
    });
  return {
    text: `方眼の上の直角三角形（${a}ますと${b}ます）の、斜辺の上の正方形`,
    ask: { text: `1ますが $1'cm'$ の方眼に、直角をはさむ2辺が $${a}'cm'$ と $${b}'cm'$ の直角三角形をかいた。#b{斜辺の上の正方形}の面積と、斜辺の長さを求めよう。` },
    start: '斜辺の上の正方形の面積を求める',
    pic: () => sq(['', '', '']),
    solve() {
      const o = steps();
      o.start([], { label: '問題の図', desc: '直角三角形の、それぞれの辺を1辺とする正方形が3つある', goal: '斜辺の上の正方形の面積を求める', fig: sq(['', '', '?']) });
      o.add([ctr(`#a{"青" ${a}×${a}=${a * a}}`), ctr(`#c{"緑" ${b}×${b}=${b * b}}`)], {
        label: '小さい2つの面積',
        goal: 'ますにそった、2つの正方形の面積を求める',
        desc: `ますの数を数えてもよい。$${a * a}'cm'^2$ と $${b * b}'cm'^2$`,
        fig: sq([`${a * a}`, `${b * b}`, '?']),
      });
      o.add(say(`#d{1辺 $${s}$ の正方形}でかこむ。四すみに、合同な直角三角形が**4つ**できる`), {
        label: '外からかこむ',
        goal: 'ななめの正方形の面積を、求められる形にする',
        desc: 'ななめの正方形の4つの頂点を通るように、ますにそった正方形をかく',
        why: why('なぜ、外からかこむの？', 'ななめの辺は、ますの目に合わないので、長さをそのまま読めない。面積なら、大きい形から、いらない所をひけば求められる。', [{ fig: sq(['', '', '?'], { box: true }), note: '外の正方形も、4つの直角三角形も、ますの目で長さが読める' }], 'ななめの辺を「ますの数」で数えないこと。ななめの線は、1ますより長くなる。'),
        quiz: chooseVal('ななめの正方形の面積は、どう求める？', '外からかこんで、四すみの三角形をひく', [['ななめの辺が通る、ますの数を数えて2乗する', 'ななめの線は、1ますでも 1 cm より長くなるよ'], [`$${a}×${b}$ を計算する`, 'それは、三角形をふくむ長方形の面積だよ'], ['青と緑の、面積の差を求める', '図の大きさを見くらべてみよう。ななめの正方形が、いちばん大きいよ']]),
        fig: sq([`${a * a}`, `${b * b}`, '?'], { box: true }),
      });
      const t = 2 * a * b;
      o.group({
        label: '面積を計算する',
        goal: '外の正方形から、三角形4つ分をひく',
        desc: `ななめの正方形の面積は $${c2}'cm'^2$`,
        quiz: chooseVal('ななめの正方形の面積は、どれ？', M(`${c2}`), [[M(`${s * s}`), 'それは、外の正方形の面積。四すみの三角形をひこう'], [M(`${s * s - (a * b) / 2}`), '三角形は、4つあるよ'], [M(`${Math.abs(s * s - 4 * a * b)}`), '三角形の面積は「底辺×高さ÷2」だよ'], [M(`${c2 + 2}`), 'もう一度、ひき算をたしかめよう']]),
      });
      o.step(calc0(`#d{${s}^2}-[1/2]×${a}×${b}×4`), { label: '式を立てる', desc: `外の正方形は $${s}×${s}$、三角形1つは $[1/2]×${a}×${b}$`, fresh: true });
      o.step(calc(`${s * s}-${t}`), { label: '計算する', desc: `$${s}^2=${s * s}$、三角形4つ分は $${t}$` });
      o.step(calc(`#b{${c2}}`), { label: 'ひく', desc: `$${s * s}-${t}=${c2}$`, fig: sq([`${a * a}`, `${b * b}`, `${c2}`], { box: true, hot: true }) });
      const pf = (st: 2 | 3): Scene => squaresOn({ a, b, st, areas: [`${a * a}`, `${b * b}`, `${c2}`], alt: st === 2 ? '長いほうの辺の正方形に、切る線が入った図' : '小さい2つの正方形が、斜辺の正方形にぴったり入った図' });
      o.group({
        label: '3つの面積をくらべる',
        goal: '青・緑・だいだいの面積の関係を見つける',
        desc: `$#a{${a * a}}+#c{${b * b}}=#b{${c2}}$。小さい2つを合わせると、斜辺の正方形になる`,
        quiz: chooseVal('3つの正方形の面積には、どんな関係がある？', '青＋緑＝だいだい', [['青×緑＝だいだい', `$${a * a}×${b * b}$ は、もっと大きくなるよ`], ['緑−青＝だいだい', '3つの数を、もう一度見くらべてみよう'], ['どの正方形も、同じ面積', '3つの数を、もう一度見くらべてみよう']]),
      });
      o.step(ctr(`#a{${a * a}}+#c{${b * b}}=#b{${c2}}`), { label: 'たしてみる', desc: '小さい2つの面積の和が、斜辺の正方形の面積と等しい', fig: pf(2), fresh: true });
      o.step(ctr(`#a{${a}^2}+#c{${b}^2}=#b{x^2}`), { label: '切って動かす', desc: '緑を切って青といっしょに動かすと、すきまなく入る。これが**三平方の定理**', fig: pf(3), ms: 1600, why: whyPyth({ la: `${a}`, lb: `${b}`, lc: 'x' }) });
      o.add(eq('#b{x}', `√{${c2}}${isRat(c) ? `=${c.s}` : c.s === `√{${c2}}` ? '' : `=${c.s}`}`), {
        label: '斜辺の長さ',
        goal: '面積から、1辺の長さを求める',
        desc: `面積が $${c2}$ の正方形の1辺は $${c.s}$`,
        why: whyPlus('x', `${c2}`, c.s),
        quiz: chooseVal('斜辺の長さは、どれ？', M(c.s), [[M(`${c2}`), 'それは面積。2乗して、その数になる長さをさがそう'], [M(`${s}`), '2辺をそのままたした長さより、短くなるよ'], [M(nMx(Q(c2, 2))), '√ は半分にすることではないよ'], [M(`${c2 + 1}`), '面積の平方根を考えよう']]),
        fig: squaresOn({ a, b, st: 0, sides: [`${a}`, `${b}`, c.s], hot: 'c', alt: `直角をはさむ2辺が ${a} と ${b}、斜辺が ${T(c)} の直角三角形` }),
      });
      return o.done({ answer: `面積 $${c2}'cm'^2$、斜辺 $${c.s}'cm'$`, check: `外の正方形 $${s * s}$ は、だいだい $${c2}$ と三角形4つ分 $${t}$ を合わせた大きさ。$${c2}+${t}=${s * s}$ で合っている。`, doneGoal: '三平方の定理が見つかった！' });
    },
  };
}
const grid: Part1 = {
  kind: {
    k: 'grid',
    name: '方眼の正方形',
    group: '基本',
    sub: 'ななめの正方形の面積',
    form: '方眼に、直角をはさむ2辺が\n{0} cm と {1} cm の直角三角形をかいた。\n斜辺の上の正方形の面積は？',
    f: [IF('たての辺'), IF('よこの辺')],
    ex: [vals('grid', [2, 3]), vals('grid', [3, 4]), vals('grid', [1, 3])],
    note: '1 から 6 までの整数。1ますは $1\'cm\'$',
    preview: (v) => grid.read(v).pic!(),
  },
  read: (v) => gridJob(rInt(v.f[0], 'たての辺', { min: 1, max: 6 }), rInt(v.f[1], 'よこの辺', { min: 1, max: 6 })),
};

/* ---- inv：直角三角形かどうか ---- */

/** 逆が正しいわけ */
function whyConv(p: string, q: string, r: string): Why {
  const G: Geo = { P: { A: [0, 3], B: [4, 0], C: [0, 0], D: [6.2, 3], E: [10.2, 0], F: [6.2, 0] }, segs: ['AB', 'BC', 'CA', 'DE', 'EF', 'FD'], names: '-', h: 150 };
  const f = (st: number): Scene =>
    draw(G, {
      labs: { CA: { v: p, pen: 'a' }, BC: { v: q, pen: 'c' }, AB: { v: r, pen: 'b' }, ...(st > 0 ? { FD: { v: p, pen: 'a' }, EF: { v: q, pen: 'c' }, DE: { v: st > 1 ? r : '?', pen: 'b' } } : {}) },
      hide: st ? [] : ['DE', 'EF', 'FD'],
      angs: [...(st ? [{ a: 'DFE', right: true }] : []), ...(st > 2 ? [{ a: 'ACB', right: true, pen: 'e' as const }] : [])],
      alt: ['3辺がわかっている三角形', 'となりに、同じ2辺で直角をはさむ直角三角形をかいた図', '残りの辺も、同じ長さになった図', '3組の辺が等しいので合同。左の三角形にも直角がある図'][st],
    });
  return why('なぜ、直角だと言えるの？', '同じ2辺で直角をはさむ三角形をかくと、残りの辺も同じ長さになる。3組の辺が等しいから、2つの三角形は合同。', [{ play: [f(0), f(1), f(2), f(3)], note: '右は、はじめから直角にかいた三角形。左とぴったり重なるので、左にも直角がある', ms: 1300 }], '「直角三角形だから $a^2+b^2=c^2$」（定理）と、「$a^2+b^2=c^2$ だから直角三角形」（定理の**逆**）は、言う順番が反対。直角かどうかをたしかめるときは、逆のほうを使う。');
}
/** 鋭角・鈍角の見分け */
function whyAcute(a: number, b: number, k: -1 | 1): Why {
  const f = (deg: number): Scene => {
    const C: P2 = [0, 0],
      B: P2 = [b, 0],
      A = polar(C, a, deg);
    return draw({ P: { A, B, C }, segs: ['BC', 'CA', 'AB'], names: '-', h: 170, fit: [polar(C, a, 60), polar(C, a, 118), polar(C, a, 90), B, C] }, { more: [{ s: 'CA', pen: 'a', w: 3 }, { s: 'BC', pen: 'c', w: 3 }, { s: 'AB', pen: 'b', w: 3 }], angs: [{ a: 'ACB', right: deg === 90, v: deg === 90 ? undefined : `${deg}°` }], alt: `2辺の長さは同じで、その間の角が ${deg}度の三角形` });
  };
  return why('等しくないと、どんな三角形になるの？', '#a{2}#c{辺}の長さを変えずに角を大きくすると、向かいの#b{長い辺}も長くなる。', [{ play: [f(90), f(k > 0 ? 62 : 116)], note: k > 0 ? '$90°$ のときより#b{長い辺}が短い。だから、角は $90°$ より小さい（鋭角）' : '$90°$ のときより#b{長い辺}が長い。だから、角は $90°$ より大きい（鈍角）', ms: 1500 }], 'いちばん大きい角は、いちばん長い辺の向かいにある。そこが $90°$ より小さければ、3つとも鋭角。');
}
function invJob(L: Len[]): Job {
  const n = L.map(N);
  if (!canTri(n[0], n[1], n[2])) throw new UserError('この3つの長さでは、三角形ができません。いちばん長い辺を、ほかの2辺の和より短くしてください');
  /* いちばん長い辺を、うしろへ */
  const o = [0, 1, 2].sort((i, j) => n[i] - n[j] || i - j);
  const [p, q, r] = o.map((i) => L[i]);
  const S = [p, q, r].map(sqOf);
  const dec = L.some((l) => l.s.includes('.'));
  const z = (x: Rat): string => nMx(x, dec);
  const sum = qadd(S[0], S[1]),
    d = qnum(sum) - qnum(S[2]);
  const kind = Math.abs(d) < 1e-9 ? 0 : d > 0 ? 1 : -1;
  const [A, B, C] = triSSS(N(r), N(q), N(p)); /* 底辺 BC が r、CA が q、AB が p */
  const h = 226;
  const G: Geo = { P: { A, B, C }, segs: ['BC', 'CA', 'AB'], names: '-', h, box: { y0: 98, y1: 24 } };
  const W = 250,
    x0 = 40,
    big = Math.max(qnum(sum), qnum(S[2])),
    u = W / big;
  const bars = (st: number): El[] => {
    const out: El[] = [];
    const bar = (id: string, x: number, y: number, w: number, pen: 'a' | 'b' | 'c', v: string): void => {
      out.push(poly(`b${id}`, [[x, y], [x + w, y], [x + w, y + 22], [x, y + 22]], { pen, fill: 0.28, w: 1.6, enter: 'fade' }));
      if (mWidth(mx(v)) * 14 < w - 2) out.push(txt(`t${id}`, [x + w / 2, y + 11], v, { pen, size: 14, bold: true }));
      else out.push(txt(`t${id}`, [x + w / 2, y + 31], v, { pen, size: 12, bold: true }));
    };
    if (st >= 1) {
      bar('a', x0, 34, qnum(S[0]) * u, 'a', z(S[0]));
      bar('c', x0 + qnum(S[0]) * u, 34, qnum(S[1]) * u, 'c', z(S[1]));
    }
    if (st >= 2) {
      bar('b', x0, 6, qnum(S[2]) * u, 'b', z(S[2]));
      if (kind) out.push(seg('bl', [x0 + Math.min(qnum(sum), qnum(S[2])) * u, 2], [x0 + Math.min(qnum(sum), qnum(S[2])) * u, 62], { pen: 'e', dash: true, w: 2 }));
      else out.push(seg('bl', [x0 + W, 2], [x0 + W, 62], { pen: 'e', dash: true, w: 2 }));
    }
    return out;
  };
  const res = kind === 0 ? '直角三角形' : kind > 0 ? '鋭角三角形' : '鈍角三角形';
  const fig = (st: number, col: boolean = st > 0): Scene =>
    draw(G, {
      labs: { AB: { v: p.s, ...(col ? { pen: 'a' } : {}) }, CA: { v: q.s, ...(col ? { pen: 'c' } : {}) }, BC: { v: r.s, ...(col ? { pen: 'b' } : {}) } },
      ...(col ? { more: [{ s: 'AB', pen: 'a', w: 3.2 }, { s: 'CA', pen: 'c', w: 3.2 }, { s: 'BC', pen: 'b', w: 3.2 }] } : {}),
      ...(st >= 4 ? { angs: [{ a: 'BAC', right: kind === 0, pen: 'e' as const, n: 1 }] } : {}),
      extra: () => bars(st >= 3 ? 2 : st >= 2 ? 1 : 0),
      alt: `3辺が ${L.map(T).join('、')} の三角形${st >= 3 ? '。下の帯は、短い2辺の2乗の和と、いちばん長い辺の2乗' : ''}`,
    });
  const c0 = L.map((l) => M(l.s));
  return {
    text: `3辺が ${L.map((l) => `${T(l)}cm`).join('、')} の三角形は直角三角形？`,
    ask: { text: `3辺の長さが $${L.map((l) => `${l.s}'cm'`).join('$、$')}$ の三角形がある。この三角形は、直角三角形といえる？` },
    start: '直角三角形かどうかを、3辺の長さで調べる',
    pic: () => fig(0),
    solve() {
      const b = steps();
      b.start([], { label: '問題の図', desc: '見た目では、直角かどうかを決められない。計算でたしかめる', goal: '直角三角形かどうかを、3辺の長さで調べる', fig: fig(0) });
      const root = L.some((l) => !isRat(l));
      const tie = near(N(q), N(r));
      b.add(root ? L.map((l) => ctr(`${powMx(l.s)}=${z(sqOf(l))}`)) : say(`いちばん長い辺は #b{$${r.s}$}${tie ? '（同じ長さが2つあるので、その1つ）' : ''}`), {
        label: 'いちばん長い辺を選ぶ',
        goal: '直角の向かいになりそうな辺を決める',
        desc: root ? `√ があるときは、2乗してくらべる。いちばん長いのは #b{$${r.s}$}` : '直角三角形だとしたら、いちばん長い辺が斜辺になるはず',
        why: why('なぜ、いちばん長い辺を選ぶの？', '直角三角形では、斜辺がいちばん長い。だから、$c$ にするのは、いちばん長い辺だけ。', [{ lines: [ctr(`#a{${powMx(p.s)}}+#c{${powMx(q.s)}}"　と　"#b{${powMx(r.s)}}`)], note: '短い2辺の2乗の和と、いちばん長い辺の2乗をくらべる' }, { text: `ほかの辺を $c$ にすると、長い辺の2乗をふくむ和のほうが、かならず大きくなってしまう。` }], '3つの数が、書いてある順番に $a$、$b$、$c$ になっているとはかぎらない。'),
        ...(tie ? {} : { quiz: chooseVal('斜辺かもしれない辺は、どれ？', M(r.s), [p, q].map((l): Ng => [M(l.s), root ? '√ のある数は、2乗して大きさをくらべよう' : '斜辺は、3辺の中でいちばん長いよ'])) }),
        fig: fig(1),
      });
      b.group({ label: '短い2辺の2乗の和', goal: '短い2辺を2乗して、たす', desc: `和は $${z(sum)}$` });
      b.step(calc0(`#a{${powMx(p.s)}}+#c{${powMx(q.s)}}`), { label: '式を立てる', desc: `短いほうの2辺は #a{$${p.s}$} と #c{$${q.s}$}`, fresh: true });
      b.step(calc(`#a{${z(S[0])}}+#c{${z(S[1])}}`), { label: '2乗を計算する', desc: `$${powMx(p.s)}=${z(S[0])}$、$${powMx(q.s)}=${z(S[1])}$`, fig: fig(2) });
      b.step(calc(z(sum)), { label: 'たす', desc: `$${z(S[0])}+${z(S[1])}=${z(sum)}$` });
      b.add(ctr(`#b{${powMx(r.s)}}=${z(S[2])}`), { label: '長い辺を2乗する', goal: 'いちばん長い辺の2乗を計算して、くらべる', desc: `#b{$${z(S[2])}$} と $${z(sum)}$ をくらべる。下の帯の長さを見よう`, fig: fig(3), fresh: true });
      const sg = ['<', '=', '>'][kind + 1];
      const say3: Record<string, string> = { '0': '直角三角形である', '1': '直角三角形ではない（3つの角が、どれも $90°$ より小さい）', '-1': '直角三角形ではない（$90°$ より大きい角がある）' };
      const cm3 = [`${M(`${z(sum)}`)} と ${M(`${z(S[2])}`)} を見くらべよう`][0];
      b.add([ctr(`#a{${powMx(p.s)}}+#c{${powMx(q.s)}}${sg}#b{${powMx(r.s)}}`)], {
        label: '等しいかを見て決める',
        goal: '2つの数が等しいかどうかで、直角かどうかを決める',
        desc: kind === 0 ? `等しいので、#b{$${r.s}'cm'$} の辺を斜辺とする**直角三角形**` : `等しくないので、直角三角形ではない。$c^2$ のほうが${kind > 0 ? '小さい' : '大きい'}ので **${res}**`,
        why: kind === 0 ? whyConv(p.s, q.s, r.s) : whyAcute(3, 4, kind),
        quiz: chooseVal('このことから、何がいえる？', say3[kind], [...(['0', '1', '-1'] as const).filter((k) => k !== String(kind)).map((k): Ng => [say3[k], cm3])]),
        fig: fig(4),
        fresh: true,
      });
      const alt2 = `直角になるのは、向かいの辺が $${rootLen(sum, dec).s}'cm'$（およそ $${about(Math.sqrt(qnum(sum)))}'cm'$）のとき。`;
      return b.done({
        answer: kind === 0 ? `直角三角形といえる（$${r.s}'cm'$ の辺が斜辺）` : `直角三角形ではない（${res}）`,
        check: kind === 0 ? `${tripleNote(p, q, r) || `$${r.s}$ は、ほかの2辺より長く、2辺の和より短い。斜辺として合っている`}。` : `${alt2}この三角形は $${r.s}'cm'$ なので、直角より${kind > 0 ? '小さい' : '大きい'}角になる。`,
        doneGoal: '直角かどうかが決まった！',
      });
    },
  };
  void c0;
}
const inv: Part1 = {
  kind: {
    k: 'inv',
    name: '直角三角形か',
    group: '基本',
    sub: '3辺の長さで調べる（定理の逆）',
    form: '3辺の長さが\n{0}、{1}、{2} cm の\n三角形は、直角三角形？',
    f: [LF('1つめの辺'), LF('2つめの辺'), LF('3つめの辺')],
    ex: [vals('inv', [8, 17, 15]), vals('inv', [4, 5, 6]), vals('inv', ['2√{3}', 4, '2√{7}']), vals('inv', [3, 7, 5])],
    note: 'どの順に入れてもよい',
    preview: (v) => inv.read(v).pic!(),
  },
  read: (v) => invJob([0, 1, 2].map((i) => rLen(v, i, `${i + 1}つめの辺`))),
};

/* ---- spi：√n の長さを作図する ---- */

function spiral(n: number): Job {
  /* 1 と 1 の直角三角形から、長さ 1 の垂線を足していく。角 O に、直角三角形がならぶ */
  const p: P2[] = [[1, 0]];
  let a = 0;
  for (let i = 1; i < n; i++) {
    a += (Math.atan(1 / Math.sqrt(i)) * 180) / Math.PI;
    p.push(polar([0, 0], Math.sqrt(i + 1), a));
  }
  const nm = (i: number): string => `P${i}`;
  const P: Record<string, P2> = { O: [0, 0], ...Object.fromEntries(p.map((q, i) => [nm(i), q])) };
  const rt = (i: number): string => rootLen(Q(i)).s;
  const G: Geo = { P, segs: [`OP0`], names: 'O', h: 230, box: { y0: 24, y1: 22 } };
  const fig = (k: number, st: 0 | 1 = 1): Scene =>
    draw(G, {
      more: [
        ...Array.from({ length: k }, (_, i): { s: string; o?: number; pen?: 'c' | 'a' | 'b'; w?: number } => ({ s: `P${i}P${i + 1}`, ...(i === k - 1 ? { pen: 'c', w: 3.2 } : { o: 0.5 }) })),
        ...Array.from({ length: k - (st ? 0 : 1) }, (_, i): { s: string; o?: number; pen?: 'c' | 'a' | 'b'; w?: number } => ({ s: `OP${i + 1}`, ...(i === k - 1 ? { pen: 'b', w: 3.2 } : i === k - 2 ? { pen: 'a', w: 3.2 } : { o: 0.5 }) })),
        ...(k === 1 ? [{ s: 'OP0', pen: 'a' as const, w: 3.2 }] : []),
      ],
      labs: k ? { [`P${k - 1}P${k}`]: { v: '1', pen: 'c' }, [`OP${k - 1}`]: { v: rt(k), pen: 'a' }, ...(st ? { [`OP${k}`]: { v: rt(k + 1), pen: 'b' } } : {}) } : { OP0: '1' },
      angs: Array.from({ length: k }, (_, i) => ({ a: `OP${i}P${i + 1}`, right: true, ...(i < k - 1 ? { o: 0.5 } : {}) })),
      fills: k && st ? [{ p: `OP${k - 1}P${k}`, id: 'now', pen: 'b' }] : [],
      alt: k ? `点 O のまわりに直角三角形が ${k} 個つながった図。いちばん新しい斜辺は √${k + 1}` : '長さ 1 の線分',
    });
  return {
    text: `√${n} の長さを、直角三角形をつないで作図する`,
    ask: { text: `長さ $1$ の線分だけを使って、長さ $√{${n}}$ の線分を作図しよう。直角三角形を、うずまきのようにつないでいく。` },
    start: `長さ $√{${n}}$ の線分を作る`,
    pic: () => fig(n - 1),
    solve() {
      const b = steps();
      b.start([], { label: 'はじめの線分', desc: '長さ $1$ の線分から始める', goal: `長さ $√{${n}}$ の線分を作る`, fig: fig(0) });
      for (let k = 1; k < n; k++) {
        const now = rt(k),
          s = rootLen(Q(k + 1));
        /* 6つめからは、同じことのくり返し。1つのまとまりにして、図の動きで見せる */
        if (k === 6 && n > 7) b.group({ label: `√${n} までくり返す`, goal: '同じやり方で、長さ $1$ の垂線をつないでいく', desc: `√の中の数が1つずつふえて、$√{${n}}$ になる` });
        else if (k < 6 || n <= 7) b.group({
          label: `√${k + 1} をつくる`,
          goal: `$${now}$ の線分に、長さ $1$ の垂線を立てる`,
          desc: `直角をはさむ2辺が $${now}$ と $1$ なので、斜辺は $${s.s}$`,
          quiz: k === 1 || k === n - 1 || k === 3 ? chooseVal('新しくできた斜辺の長さは、どれ？', M(s.s), [[M(`${k + 1}`), '2乗した数だよ。√ をつけて長さにもどそう'], [M(k === 1 || isRat(rootLen(Q(k))) ? `${Math.round(Math.sqrt(k)) + 1}` : `${now}+1`), '2辺をそのままたしていないかな。2乗してからたすよ'], [M(`√{${k + 2}}`), `$1^2=1$ なので、2乗した数は $1$ だけふえるよ`]]) : undefined,
        });
        b.step([], { label: '垂線を立てる', desc: `$${now}$ の線分のはしから、直角の向きに長さ $1$ をとる`, fig: fig(k, 0), ...(k === 1 ? { why: why('なぜ、長さ1を足していくの？', '直角をはさむ1辺が $1$ なら、斜辺の2乗は $1$ だけふえる。だから、√の中の数が1つずつふえていく。', [{ lines: [ctr('1^2+1^2=2'), ctr('(√2)^2+1^2=3'), ctr('(√3)^2+1^2=4')], note: '$√{2}$、$√{3}$、$√{4}=2$、… と、順にできる' }], '√の長さは、目もりで正確にはとれない。直角三角形の**斜辺**を使えば、正確に作れる。') } : {}) });
        b.step(eq('#b{x}', `√{#a{${powMx(now)}}+#c{1^2}}=#b{√{${k + 1}}}${s.s === `√{${k + 1}}` ? '' : `=${s.s}`}`), { label: `斜辺が √${k + 1}`, desc: `$${powMx(now)}+1^2=${k + 1}$ だから、斜辺は $${s.s}$`, fig: fig(k), fresh: true, ...(k === 2 ? { why: whyPyth({ la: '√{2}', lb: '1', lc: 'x' }) } : k === 3 ? { why: why('本当に、2になっているの？', '$√{4}=2$ なので、4つ目の斜辺は、もとの線分のちょうど2つ分になる。√の線分が、正しくできている証拠になる。', [{ fig: fig(3), note: 'だいだいの斜辺が $√{4}=2$。はじめの $1$ の線分の、2つ分の長さ' }]) } : {}) });
      }
      return b.done({ answer: `$√{${n}}${isRat(rootLen(Q(n))) ? `=${rt(n)}` : ''}$ の線分ができた`, check: isRat(rootLen(Q(n))) ? `$√{${n}}=${rt(n)}$ なので、もとの $1$ の線分の、ちょうど $${rt(n)}$ つ分の長さになっている。` : `$√{${n}}$ は、およそ $${about(Math.sqrt(n))}$。図でも、もとの $1$ の線分の $${about(Math.sqrt(n))}$ 倍くらいの長さになっている。`, doneGoal: 'ほしい長さの線分ができた！' });
    },
  };
}
/** 数直線に √n をとる。hyp：√n が斜辺（p²＋q²＝n）。leg：√n が、斜辺 p・1辺 q の残りの辺 */
type Way = { t: 'hyp'; p: number; q: number } | { t: 'leg'; p: number; q: number } | { t: 'two'; p: number; q: number; r: number };
function wayOf(n: number): Way | null {
  const two = (m: number): [number, number] | null => {
    for (let q = 1; q * q * 2 <= m; q++) {
      const p = Math.sqrt(m - q * q);
      if (Number.isInteger(p)) return [p, q];
    }
    return null;
  };
  const h = two(n);
  if (h) return { t: 'hyp', p: h[0], q: h[1] };
  for (let r = 1; r * r < n; r++) {
    const m = two(n - r * r);
    if (m) return { t: 'two', p: m[0], q: m[1], r };
  }
  for (let q = 1; q <= 8; q++) {
    const p = Math.sqrt(n + q * q);
    if (Number.isInteger(p)) return { t: 'leg', p, q };
  }
  return null;
}
function lineJob(n: number): Job {
  const w = wayOf(n)!;
  const x = Math.sqrt(n);
  const max = Math.max(3, Math.ceil(x) + 1, w.t === 'leg' ? w.p : 0),
    top = w.t === 'hyp' ? w.q : w.t === 'two' ? Math.max(w.q, w.r) : w.q;
  const m = w.t === 'two' ? Math.sqrt(n - w.r * w.r) : 0;
  const rm = w.t === 'two' ? rootLen(Q(n - w.r * w.r)).s : '';
  const s = rootLen(Q(n)).s;
  const P: Record<string, P2> = { O: [0, 0], Z: [max, 0], X: [x, 0] };
  if (w.t === 'hyp') Object.assign(P, { H: [w.p, 0], T: [w.p, w.q] });
  else if (w.t === 'two') Object.assign(P, { H: [w.p, 0], T: [w.p, w.q], M: [m, 0], U: [m, w.r] });
  else Object.assign(P, { H: [0, w.q], T: [x, 0] });
  if (w.t === 'leg') P.X = [x, 0];
  /* 斜めの長さで回すので、弧の上の頂点まで入れる */
  const lim = Math.max(top, 1.2);
  const G: Geo = {
    P,
    segs: ['OZ'],
    names: '-',
    h: 210,
    fit: [[0, 0], [max, 0], [0, lim]],
    box: { x0: 26, x1: 317, y0: 46, y1: 26 },
    back: (f) => Array.from({ length: max + 1 }, (_, i) => [seg(`k${i}`, [f([i, 0])[0], f([0, 0])[1] - 5], [f([i, 0])[0], f([0, 0])[1] + 5], { w: 1.6, enter: 'none' }), txt(`d${i}`, f([i, 0]), `${i}`, { dy: 17, size: 13, enter: 'none' })]).flat(),
  };
  const dg = (p: P2): number => (Math.atan2(p[1], p[0]) * 180) / Math.PI;
  /* st：1 1つめの三角形、2 コンパス、3 2つめの三角形、4 コンパス */
  const fig = (st: number, ans: boolean): Scene => {
    const t = w.t;
    const first = st >= 1 && (t !== 'two' || st <= 2),
      sec = t === 'two' && st >= 3;
    const val = (v: string): string => v;
    const labs: Record<string, { v: string; pen: 'a' | 'b' | 'c' }> = {};
    const more: { s: string; pen: 'a' | 'b' | 'c'; w: number }[] = [];
    const angs: { a: string; right: true }[] = [];
    if (first && t !== 'leg') {
      more.push({ s: 'OH', pen: 'a', w: 3.4 }, { s: 'HT', pen: 'c', w: 3.2 }, { s: 'OT', pen: 'b', w: 3.2 });
      labs.HT = { v: `${w.q}`, pen: 'c' };
      labs.OT = { v: st >= 2 ? (t === 'two' ? rm : s) : '?', pen: 'b' };
      angs.push({ a: 'OHT', right: true });
    }
    if (first && t === 'leg') {
      more.push({ s: 'OH', pen: 'a', w: 3.2 }, { s: 'OT', pen: 'c', w: 3.4 }, { s: 'HT', pen: 'b', w: 3.2 });
      labs.OH = { v: `${w.q}`, pen: 'a' };
      labs.HT = { v: `${w.p}`, pen: 'b' };
      angs.push({ a: 'HOT', right: true });
    }
    if (sec) {
      more.push({ s: 'OM', pen: 'a', w: 3.4 }, { s: 'MU', pen: 'c', w: 3.2 }, { s: 'OU', pen: 'b', w: 3.2 });
      labs.MU = { v: `${(w as { r: number }).r}`, pen: 'c' };
      labs.OU = { v: st >= 4 ? s : '?', pen: 'b' };
      angs.push({ a: 'OMU', right: true });
    }
    const from = t === 'two' ? (st >= 4 ? P.U : P.T) : P.T;
    return draw(G, {
      more,
      labs: Object.fromEntries(Object.entries(labs).map(([k, v]) => [k, { ...v, v: val(v.v) }])),
      angs,
      extra: (f, k) => [
        ...((st === 2 && t !== 'leg') || st === 4 ? [arcEl('arc', f([0, 0]), Math.hypot(...from) * k, dg(from), 0)] : []),
        ...(t === 'leg' && st >= 1 ? [arcEl('arc', f(P.H), w.p * k, dg([x, -w.q]) - 8, dg([x, -w.q]) + 14)] : []),
        ...(st >= 2 && t === 'two' ? [dotp('dm', f([m, 0]), { pen: st === 2 ? 'b' : 'a', r: 5 })] : []),
        ...(ans ? [dotp('dx', f([x, 0]), { pen: 'e', r: 6, hot: true }), txt('tx', f([x, 0]), s, { pen: 'e', dy: 31, size: 15, bold: true })] : []),
      ],
      alt: `数直線の上に、直角三角形を作図した図${ans ? `。√${n} の点に印がついている` : ''}`,
    });
  };
  const ask = `数直線の上に、$√{${n}}$ を表す点を、直角三角形とコンパスを使ってとろう。`;
  return {
    text: `数直線に √${n} をとる作図`,
    ask: { text: ask },
    start: `数直線に、$√{${n}}$ の点をとる`,
    pic: () => fig(0, false),
    solve() {
      const b: Builder = steps();
      b.start([], { label: '数直線', desc: `$√{${n}}$ はおよそ $${about(x)}$。でも、目もりで正確にはとれない`, goal: `数直線に、$√{${n}}$ の点をとる`, fig: fig(0, false) });
      const W = why('なぜ、直角三角形を使うの？', `$√{${n}}$ は、2乗すると $${n}$ になる長さ。2乗の和や差が $${n}$ になる直角三角形をかけば、その辺が $√{${n}}$ になる。`, [{ lines: w.t === 'leg' ? ctr(`#b{${w.p}^2}-#a{${w.q}^2}=${w.p * w.p}-${w.q * w.q}=${n}`) : w.t === 'hyp' ? ctr(`#a{${w.p}^2}+#c{${w.q}^2}=${w.p * w.p}+${w.q * w.q}=${n}`) : [ctr(`${w.p}^2+${w.q}^2=${n - w.r * w.r}`), ctr(`(${rm})^2+${w.r}^2=${n}`)] }], '$1.41$ や $2.24$ のような小数は、およその数。作図なら、ぴったりの長さがとれる。');
      const wrongPair = (pq: string): Ng[] => {
        const out: Ng[] = [];
        for (let i = 1; i <= 5; i++) for (let j = 1; j <= i; j++) if (i + j === n || i * j === n) out.push([`$${i}$ と $${j}$`, `たして $${n}$ ではなく、**2乗**の和で考えよう`]);
        out.push([`$${n - 1}$ と $1$`, `たして $${n}$ ではなく、**2乗**の和で考えよう`], [`$${w.p + 1}$ と $${w.q}$`, '2乗した数を、計算してたしかめよう'], [`$${w.p}$ と $${w.q + 1}$`, '2乗した数を、計算してたしかめよう']);
        return out.filter((x) => x[0] !== pq);
      };
      const arcWhy = why('コンパスは、何のために使うの？', 'コンパスは、長さをそのまま**写す**道具。O を中心に弧をかくと、O からの距離が同じ点がとれる。', [{ fig: fig(w.t === 'two' ? 4 : 2, true), note: 'ななめの長さを、数直線の上へ写す' }]);
      if (w.t === 'leg') {
        b.add(ctr(`#b{${w.p}^2}-#a{${w.q}^2}=${n}`), { label: '2辺の選び方を決める', goal: `2乗の差が $${n}$ になる、2つの整数をさがす`, desc: `$${n}$ は、2つの整数の2乗の和にできない。そこで、2乗の**差**を使う`, why: W, fig: fig(0, false) });
        b.add(eq('#c{x}', `√{${w.p * w.p}-${w.q * w.q}}=√{${n}}`), {
          label: '直角三角形をかく',
          goal: `斜辺 $${w.p}$、1辺 $${w.q}$ の直角三角形を作る`,
          desc: `O から真上に $${w.q}$ とり、そこから半径 $${w.p}$ の弧をかく。数直線との交点までが $√{${n}}$`,
          quiz: chooseVal('数直線の上にできる辺の長さは、どれ？', M(`√{${n}}`), [[M(`√{${w.p * w.p + w.q * w.q}}`), `$${w.p}$ は斜辺だよ。2乗の和ではなく、差になる`], [M(`${w.p - w.q}`), '長さをそのままひいていないかな。2乗してからひこう'], [M(`${n}`), '2乗した数だよ。√ をつけて長さにもどそう']]),
          fig: fig(1, true),
          why: whyMinus({ known: `${w.q}`, hyp: `${w.p}`, x: 'x' }),
          fresh: true,
        });
      } else {
        const m1 = w.t === 'hyp' ? n : n - w.r * w.r,
          s1 = w.t === 'hyp' ? s : rm;
        const okp = `$${w.p}$ と $${w.q}$`;
        b.add(w.t === 'hyp' ? ctr(`#a{${w.p}^2}+#c{${w.q}^2}=${n}`) : [ctr(`#a{${w.p}^2}+#c{${w.q}^2}=${m1}`), ctr(`#a{(${s1})^2}+#c{${w.r}^2}=${n}`)], {
          label: '2辺の選び方を決める',
          goal: `2乗の和が $${n}$ になる組をさがす`,
          desc: w.t === 'hyp' ? `$${w.p}$ と $${w.q}$ を2乗してたすと、ちょうど $${n}$` : `1回ではできないので、まず $${s1}$ を作り、それを使って $√{${n}}$ を作る`,
          why: W,
          quiz: w.t === 'hyp' ? chooseVal(`斜辺が $√{${n}}$ になる2辺は、どれ？`, okp, wrongPair(okp)) : chooseVal(`$${s1}$ の線分の次に、何の垂線を立てる？`, `長さ $${w.r}$`, [[`長さ $${n - m1 === w.r ? w.r + 1 : n - m1}$`, `$(${s1})^2=${m1}$ に、あといくつたすと $${n}$ かな。2乗してその数になる長さだよ`], [`長さ $${w.r + 2}$`, '2乗して、計算してたしかめよう']]),
        });
        b.group({ label: '直角三角形をかく', goal: `直角をはさむ2辺が $${w.p}$ と $${w.q}$ の三角形をかく`, desc: `斜辺が $${s1}$ になる` });
        b.step([], { label: '垂線を立てる', desc: `O から $${w.p}$ の所に、長さ $${w.q}$ の垂線を立てて、O と結ぶ`, fig: fig(1, false) });
        b.step(eq('#b{x}', `√{${w.p * w.p}+${w.q * w.q}}=√{${m1}}`), { label: '斜辺を求める', desc: `斜辺は $√{${m1}}$${s1 === `√{${m1}}` ? '' : `（$=${s1}$）`}`, why: whyPyth({ la: `${w.p}`, lb: `${w.q}`, lc: 'x' }), fresh: true });
        b.add(say(`O を中心に、斜辺の長さを半径にした弧をかく`), { label: 'コンパスで写す', goal: '斜辺の長さを、数直線の上に写す', desc: `弧が数直線と交わった点が $${s1}$`, why: arcWhy, fig: fig(2, w.t === 'hyp') });
        if (w.t === 'two') {
          b.add(eq('#b{x}', `√{${m1}+${w.r * w.r}}=√{${n}}`), { label: 'もう1つ、三角形をかく', goal: `$${s1}$ と $${w.r}$ で、直角をはさむ`, desc: `$${s1}$ の点に、長さ $${w.r}$ の垂線を立てて、O と結ぶ。斜辺は $√{${n}}$`, fig: fig(3, false), fresh: true });
          b.add(say('同じように、O を中心に弧をかく'), { label: 'もう一度コンパスで写す', goal: '新しい斜辺の長さを、数直線の上に写す', desc: `弧が数直線と交わった点が $√{${n}}$`, why: why('なぜ、2回に分けるの？', `$${n}$ は、2つの整数の2乗の和では作れない。前に作った長さを、もう一度使うと、作れる長さがふえる。`, [{ lines: [ctr(`(${s1})^2=${m1}`), ctr(`${m1}+${w.r * w.r}=${n}`)] }]), fig: fig(4, true) });
        }
      }
      return b.done({ answer: `$${s}$ の点がとれた`, check: `$√{${n}}$ は、およそ $${about(x)}$。数直線でも、$${Math.floor(x)}$ と $${Math.floor(x) + 1}$ の間にある。`, doneGoal: `数直線に √${n} がとれた！` });
    },
  };
}
const spi: Part1 = {
  kind: {
    k: 'spi',
    name: '√の長さの作図',
    group: '基本',
    sub: '数直線にとる・うずまき',
    form: '√ の中の数が {0} の長さを、\n{a} で作図する',
    f: [IF('√ の中の数')],
    o: [{ name: '作図のしかた', items: [{ v: 'line', t: '数直線' }, { v: 'spi', t: 'うずまき' }] }],
    ex: [vals('spi', [5], ['line']), vals('spi', [5], ['spi']), vals('spi', [3], ['line']), vals('spi', [7], ['line'])],
    note: '$2$ から $20$ まで（うずまきは $10$ まで）',
    preview: (v) => spi.read(v).pic!(),
  },
  read(v) {
    const way = rOpt(v, 0, ['line', 'spi']);
    const n = rInt(v.f[0], '√ の中の数', { min: 2, max: way === 'spi' ? 10 : 20 });
    if (way === 'line' && Number.isInteger(Math.sqrt(n))) throw new UserError(`√${n} は ${Math.sqrt(n)} なので、作図をしなくても目もりにとれます。ほかの数を入れてください`);
    return way === 'spi' ? spiral(n) : lineJob(n);
  },
};

export const BASIC: Part1[] = [leg, grid, inv, spi];
export { circleCircle, cm2, FW, ang, lenOf };
