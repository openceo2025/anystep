/* 身のまわりの型：cut 丸太から角材、paper 紙の2つの辺、quake 地震のエネルギー。
 * 三平方の定理はまだ習っていないので、対角線の長さは「面積＝対角線×対角線÷2」から考える。 */
import { Q, qmul } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { Scene } from '../../figure/scene.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { RootCalc, sameRoot } from '../../kit/roots.ts';
import type { Why } from '../../kit/theme.ts';
import { rInt, rNum, rOpt, vals } from '../../kit/vals.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { rMx, rmul, rnum } from '../../math/radical.ts';
import { rootOut } from './area.ts';
import { cutFig, halfFig, paperFig, quakeFig } from './figs.ts';
import { near, readLen, sqMx, wrapMx, type Len, type Part } from './part.ts';

/* ==== cut：丸太から角材 ==== */

interface Cut {
  k: 'd' | 'r' | 'q';
  a: Len;
}
const CUT = { d: '丸太の直径', r: '丸太の半径', q: '正方形の対角線' } as const;
export const cut: Part<Cut> = {
  kind: {
    k: 'cut',
    name: '丸太と角材',
    group: '図形・身のまわり',
    sub: '対角線から、正方形の1辺を出す',
    form: '{a} {0} cm\n中にとれる、いちばん大きい正方形の1辺を求める',
    f: [{ name: '長さ', keys: ['root'], ops: '', size: 's' }],
    o: [{ name: 'わかっている長さ', items: [{ v: 'd', t: CUT.d }, { v: 'r', t: CUT.r }, { v: 'q', t: CUT.q }] }],
    ex: [vals('cut', [20], ['d']), vals('cut', [15], ['r']), vals('cut', [6], ['q']), vals('cut', [9], ['d'])],
    note: '丸太の切り口は円、角材の切り口は正方形とする',
    preview: (v) => {
      const a = readLen(v.f[0], '長さ');
      return cutFig({ d: a.s, ...(v.o[0] === 'r' ? { half: a.s } : {}), side: 'x', turn: 0, frame: 0, circle: v.o[0] !== 'q' });
    },
  },
  make: (t) => {
    const k = t.pick(['d', 'd', 'r', 'q'] as const);
    return vals('cut', [k === 'r' ? t.pick([5, 6, 8, 10, 12, 15, 20]) : t.pick([4, 6, 8, 10, 12, 14, 16, 18, 20, 24, 30, 40])], [k]);
  },
  read: (v) => ({ k: rOpt(v, 0, ['d', 'r', 'q']) as Cut['k'], a: readLen(v.f[0], '長さ', { max: 300 }) }),
  text: (p) => (p.k === 'q' ? `対角線が ${plain(p.a.s)} cm の正方形の1辺` : `${CUT[p.k].slice(3)} ${plain(p.a.s)} cm の丸太からとれる角材の1辺`),
  ask: (p) =>
    p.k === 'q'
      ? { text: `対角線の長さが $${p.a.s}$ cm の正方形がある。1辺の長さは何 cm？` }
      : { text: `切り口が${CUT[p.k].slice(3)} $${p.a.s}$ cm の円になっている丸太がある。この丸太から、切り口ができるだけ大きい正方形の角材を切り出す。正方形の1辺は何 cm？` },
  start: (p) => (p.k === 'q' ? '正方形の、1辺の長さを求める' : '切り口の正方形の、1辺の長さを求める'),
  solve(p) {
    const b = steps();
    const circle = p.k !== 'q';
    const dv = p.k === 'r' ? rmul(p.a.v, [{ c: Q(2, 1), n: 1 }]) : p.a.v,
      d = p.k === 'r' ? rMx(dv) : p.a.s;
    const D2 = rmul(dv, dv)[0].c,
      N = qmul(D2, Q(1, 2));
    const fig = (side: string, area?: string): Scene => cutFig({ d, side, turn: 0, frame: 0, circle, ...(area ? { area } : {}) });
    b.start(ctr('#a{"正方形の面積"}=#b{"対角線"}×#b{"対角線"}÷2'), {
      label: '問題の関係',
      desc: circle ? 'いちばん大きい正方形は、4つの角が円につく。円の**直径**が、対角線' : '正方形は、対角線の長さが分かれば、面積が分かる',
      goal: this.start(p),
      fig: p.k === 'r' ? cutFig({ d, half: p.a.s, side: 'x', turn: 0, frame: 0, circle }) : fig('x'),
      why: why(
        '対角線×対角線÷2 で、いいの？',
        '対角線を1辺とする、大きい正方形をかく。中の正方形は、その**ちょうど半分**。',
        [{ play: [0, 15, 30, 45].map((a) => cutFig({ d: p.k === 'r' ? '"対角線"' : d, side: 'x', turn: a, frame: a / 45, circle })), note: '45°まわして見ると、青い正方形の中に三角形が4つ、外にも同じ三角形が4つ。だから、青は全体の半分' }],
      ),
    });
    if (p.k === 'r')
      b.add(ctr(`#b{"対角線"}=${wrapMx(p.a.s)}×2=${d}`), {
        label: '対角線の長さを出す',
        goal: '正方形の対角線は、円の直径と同じ長さ',
        desc: '直径は、半径の2倍',
        fresh: true,
        fig: cutFig({ d, dot: true, side: 'x', turn: 0, frame: 0, circle }),
        why: why('半径のまま、使ったら？', '対角線は、円のはしから、中心を通って、反対のはしまで。**半径2つぶん**の長さがある。', [{ fig: cutFig({ d: `${p.a.s}+${p.a.s}`, dot: true, turn: 0, frame: 0, circle: true }), note: '対角線は、円の中心を通る' }]),
        quiz: choose('正方形の対角線の長さは？', `$${d}$ cm`, [[`$${p.a.s}$ cm`, 'それは半径。図の対角線は、円のはしからはしまで通っているよ'], [`$${rMx(rmul(p.a.v, [{ c: Q(1, 2), n: 1 }]))}$ cm`, '半分にするのではなく、半径2つぶんだよ']], undefined, sameRoot),
      });
    const dd = wrapMx(d);
    b.add(eq('x^2', `${dd}×${dd}÷2`), {
      label: '面積の式を作る',
      goal: '1辺を x として、面積を2とおりに表す',
      desc: '1辺を $x$ cm とすると、面積は $x^2$。これが、大きい正方形の半分と等しい',
      fig: cutFig({ d, side: 'x', turn: 45, frame: 1, circle }),
      tween: (t) => cutFig({ d, side: 'x', turn: 45 * t, frame: t, circle }),
      ms: 1600,
      fresh: true,
      why: why('どうして、$x^2$ と等しいの？', '正方形の面積は、**1辺×1辺** でも、**対角線×対角線÷2** でも出せる。同じ面積だから、＝ で結べる。', [
        { lines: [ctr('#a{"1辺"}×#a{"1辺"}=x×x=x^2'), ctr(`#b{"対角線"}×#b{"対角線"}÷2=${dd}×${dd}÷2`)], note: '2とおりに表した、同じ正方形の面積' },
      ]),
      quiz: choose('正方形の面積を表す式は、どれ？', `$x^2=${dd}×${dd}÷2$`, [
        [`$x=${dd}÷2$`, '面積は半分でも、1辺の長さは半分にならないよ。図の青い辺を見てみよう'],
        [`$x^2=${dd}×${dd}$`, 'それは、点線の大きい正方形の面積。青い正方形は、その半分だよ'],
        [`$x^2=${dd}÷2$`, '面積は、長さを2回かけてから半分にするよ'],
      ]),
    });
    b.add(eq('x^2', nMx(N)), {
      label: '右がわを計算する',
      goal: '正方形の面積を、1つの数にする',
      desc: `$${dd}×${dd}=${nMx(D2)}$。その半分だから $${nMx(N)}$`,
      fig: cutFig({ d, side: 'x', turn: 45, frame: 1, circle, ...(nMx(N).length < 5 ? { area: nMx(N) } : {}) }),
    });
    const root = `√{${nMx(N)}}`;
    const { r, v } = rootOut(b, nMx(N), N, {
      what: '長さ',
      fig: (now) => fig(mWidth(mx(now)) < 4.2 ? now : 'x'),
      tween: (t) => (t < 0.98 ? cutFig({ d, side: 'x', turn: 45 * (1 - t), frame: 1 - t, circle }) : fig(mWidth(mx(root)) < 4.2 ? root : 'x')),
    });
    const x = rnum(v);
    return b.done({
      answer: `$${r.answer}$ cm`,
      check: `面積で確かめると、$${sqMx(r.answer)}=${nMx(N)}$ で、$${dd}×${dd}÷2$ と同じ！${v[0].n > 1 ? ` 1辺は約 ${near(x, 1)} cm で、` : ' 1辺は、'}対角線の $${d}$ cm より短い。`,
      doneGoal: '正方形の1辺が分かった！',
    });
  },
};

/* ==== paper：紙の2つの辺 ==== */

interface Paper {
  short: boolean;
  a: number;
  u: 'cm' | 'mm';
}
/** 紙の大きさ（mm）。短い辺 → 長い辺 */
const SIZES: [string, number, number][] = [['A3', 297, 420], ['A4', 210, 297], ['A5', 148, 210], ['A6', 105, 148], ['B4', 257, 364], ['B5', 182, 257], ['B6', 128, 182]];
export const paper: Part<Paper> = {
  kind: {
    k: 'paper',
    name: '紙の2つの辺',
    group: '図形・身のまわり',
    sub: 'A4・B5 の紙は、辺の比が 1：√2',
    form: '紙の{a} {0} {b}\nもう1つの辺の長さを求める',
    f: [{ name: '辺の長さ', ops: '', size: 's' }],
    o: [
      { name: '辺', items: [{ v: 's', t: '短い辺' }, { v: 'l', t: '長い辺' }] },
      { name: '単位', items: [{ v: 'c', t: 'cm' }, { v: 'm', t: 'mm' }] },
    ],
    ex: [vals('paper', [21], ['s', 'c']), vals('paper', [364], ['l', 'm']), vals('paper', [10], ['s', 'c']), vals('paper', [20], ['l', 'c'])],
    note: 'コピー用紙やノートの、A判・B判の紙の話',
    preview: (v) => {
      const a = String(rInt(v.f[0], '辺の長さ', { pos: true, max: 2000 }));
      return v.o[0] === 's' ? paperFig({ short: a, long: 'x', deg: null }) : paperFig({ short: 'x', long: a, deg: null });
    },
  },
  make: (t) => {
    if (t.chance(0.35)) return t.chance(0.6) ? vals('paper', [t.pick([21, 210, 148, 182, 105, 128]), ], ['s', 'm']) : vals('paper', [t.pick([420, 210, 364, 148])], ['l', 'm']);
    return t.chance(0.5) ? vals('paper', [t.pick([5, 6, 7, 8, 9, 10, 12, 15, 21, 30])], ['s', 'c']) : vals('paper', [t.pick([10, 12, 14, 16, 18, 20, 24, 26, 30, 36, 40, 42])], ['l', 'c']);
  },
  read: (v) => ({ short: rOpt(v, 0, ['s', 'l']) === 's', a: rInt(v.f[0], '辺の長さ', { pos: true, max: 2000 }), u: rOpt(v, 1, ['c', 'm']) === 'm' ? 'mm' : 'cm' }),
  text: (p) => `${p.short ? '短い辺' : '長い辺'}が ${p.a} ${p.u} の紙の、${p.short ? '長い辺' : '短い辺'}の長さ`,
  ask: (p) => ({ text: `A判・B判の紙は、どの大きさでも、短い辺と長い辺の長さの比が $1:√2$ になっている。${p.short ? '短い辺' : '長い辺'}が $${p.a}$ ${p.u} の紙の、${p.short ? '長い辺' : '短い辺'}は何 ${p.u}？` }),
  start: (p) => `${p.short ? '長い辺' : '短い辺'}の長さを求める`,
  solve(p) {
    const b = steps();
    const a = String(p.a);
    const fig = (x: string, deg: number | null): Scene => {
      const s = mWidth(mx(x)) < 5 ? x : 'x';
      return paperFig({ short: p.short ? a : s, long: p.short ? s : a, deg });
    };
    b.start(ctr('#b{"短い辺"}:#a{"長い辺"}=#b{1}:#a{√2}'), {
      label: '問題の関係',
      desc: 'どの大きさの紙でも、この比は同じ',
      goal: this.start(p),
      fig: fig('x', null),
      why: why(
        '$√2$ は、紙のどこにあるの？',
        '短い辺を1辺とする正方形の、**対角線**。この対角線をまわすと、紙の長い辺にぴったり重なる。',
        [
          { play: [45, 60, 75, 90].map((g) => paperFig({ short: '1', long: '√2', deg: g })), note: '折り紙のように折って、確かめることもできる' },
          { play: [0, 0.35, 0.7, 1].map((t) => halfFig(t, t === 1)), note: '1辺が 1 の正方形2つを切って、ならべかえると、面積 $2$ の正方形。その1辺が、もとの対角線だから、対角線は $√2$' },
        ],
      ),
    });
    b.add(p.short ? eq(`#b{${a}}:#a{x}`, '#b{1}:#a{√2}') : eq(`#b{x}:#a{${a}}`, '#b{1}:#a{√2}'), {
      label: '比例式を作る',
      goal: '求める辺を x にして、比例式に表す',
      desc: `${p.short ? '長い辺' : '短い辺'}を $x$ ${p.u} とする。短い辺：長い辺の順にならべる`,
      fresh: true,
      fig: fig('x', 45),
      quiz: choose('比例式は、どれ？', p.short ? `$${a}:x=1:√2$` : `$x:${a}=1:√2$`, [
        [p.short ? `$x:${a}=1:√2$` : `$${a}:x=1:√2$`, `$${a}$ ${p.u} は、${p.short ? '短い' : '長い'}ほうの辺。「短い：長い」の順にそろえよう`],
        [p.short ? `$${a}:x=1:2$` : `$x:${a}=1:2$`, '長い辺は、短い辺の2倍ではないよ'],
      ]),
      why: why('比例式って、何だっけ？', '「2つの比が等しい」ことを表す式。**外側どうしの積と、内側どうしの積は、等しい**。', [{ lines: [eq('2:3', '4:6'), eq('2×6', '3×4')], note: 'どちらも 12' }]),
    });
    let v, ans: string;
    if (p.short) {
      b.add(eq('x', `${a}×√2`), {
        label: '比例式を解く',
        goal: '外側どうし・内側どうしをかけて、x を出す',
        desc: `$x×1=${a}×√2$。長い辺は、短い辺の $√2$ 倍`,
        fig: fig(`${a}√2`, 90),
        tween: (t) => (t < 0.98 ? paperFig({ short: a, long: 'x', deg: 45 + 45 * t }) : fig(`${a}√2`, 90)),
        ms: 1600,
        quiz: choose(`$${a}:x=1:√2$ を解くと？`, `$x=${a}×√2$`, [[`$x=[${a}/√2]$`, `長い辺は、$${a}$ ${p.u} より長いはずだよ`], [`$x=${a}+√2$`, '比は、かけ算の関係だよ']]),
      });
      const r = new RootCalc(b, `${a}×√2`, { line: (m) => eq('x', m) });
      v = r.run();
      ans = r.answer;
    } else {
      b.add(eq('x×√2', a), {
        label: '比例式を解く',
        goal: '外側どうし・内側どうしをかける',
        desc: `外側どうしは $x×√2$、内側どうしは $${a}×1$`,
        fig: fig('x', 90),
        tween: (t) => paperFig({ short: 'x', long: a, deg: 45 + 45 * t }),
        ms: 1600,
        quiz: choose(`$x:${a}=1:√2$ から、どの式になる？`, `$x×√2=${a}$`, [[`$x=${a}×√2$`, `それだと、短い辺が $${a}$ ${p.u} より長くなってしまうよ`], [`$x×${a}=√2$`, '外側どうしと、内側どうしをかけるよ']]),
      });
      const r = new RootCalc(b, `[${a}/√2]`, { line: (m) => eq('x', m), quiz: true, fig: (now) => fig(now, 90) });
      b.add(r.line(true), { label: '両辺を √2 でわる', goal: 'x だけにする', desc: `$x×√2$ の $×√2$ をとりたいので、両辺を $√2$ でわる`, fig: fig(`[${a}/√2]`, 90) });
      v = r.run();
      ans = r.answer;
    }
    const x = rnum(v),
      c = v[0].c;
    const mm = p.u === 'mm' ? p.a : p.a * 10;
    const hit = SIZES.find(([, s, l]) => (p.short ? s : l) === mm);
    /* √2 のかわりに入れる小数。四捨五入した答えがずれるときは、けたをふやす */
    const k = x < 100 ? 1 : 0,
      big = near(x, k),
      root = ['1.414', '1.4142', '1.41421', '1.4142136'].find((s) => near((c.n * Number(s)) / c.d, k) === big) ?? '1.4142136';
    const val = String(Number(((c.n * Number(root)) / c.d).toFixed(6)));
    b.add(ctr(`${ans}≒${c.n}×${root}${c.d > 1 ? `÷${c.d}` : ''}=${val}`), {
      label: '小数で大きさを見る',
      goal: '本物の紙とくらべられるように、小数にする',
      desc: `$√2$ のかわりに、およその数 $${root}$ を入れる。約 ${big} ${p.u}`,
      fresh: true,
      why: why('√のままでは、だめなの？', '答えは√のままが**正確**。でも、ものさしではかるときは、小数にすると長さが分かりやすい。', [{ text: '$√2=1.41421356…$ と、どこまでも続くので、小数は「約」になる。' }]),
    });
    return b.done({
      answer: `$${ans}$ ${p.u}（約 ${big} ${p.u}）`,
      check: `${p.short ? `$${big}÷${a}` : `$${a}÷${big}`}≒${near(p.short ? Number(big) / p.a : p.a / Number(big))}$ で、長い辺が短い辺の約 $√2$ 倍になっている！${hit ? ` ${hit[0]} の紙は $${hit[1]}$ mm × $${hit[2]}$ mm で、本物とも合う。` : ''}`,
      doneGoal: `${p.short ? '長い辺' : '短い辺'}の長さが分かった！`,
    });
  },
};

/* ==== quake：地震のエネルギー ==== */

interface Quake {
  a: string;
  b: string;
  from: number;
  dec: number;
  d: number;
}
const whyMany: Why = why('「何倍」は、たすの？ かけるの？', '同じ倍率が続くときは、**かけていく**。2倍の2倍は、4倍。', [{ lines: ctr('2×2=4'), note: 'マグニチュードがふえるたびに、同じ数がかけられていく' }], '目もりが同じ間かくでも、エネルギーは、たし算ではふえないよ。');
export const quake: Part<Quake> = {
  kind: {
    k: 'quake',
    name: '地震のエネルギー',
    group: '図形・身のまわり',
    sub: 'マグニチュードが1大きいと？',
    form: 'マグニチュード {0} の地震の\nエネルギーは、\nマグニチュード {1} の何倍？',
    f: [
      { name: '大きいほう', ops: '.', size: 's' },
      { name: '小さいほう', ops: '.', size: 's' },
    ],
    ex: [vals('quake', [7, 6]), vals('quake', ['8.3', '5.3']), vals('quake', [9, 5])],
    note: 'マグニチュードが 2 大きいと、エネルギーは 1000 倍',
    preview: (v) => {
      const p = quake.read(v);
      return quakeFig({ from: p.from, n: Math.max(p.d, 2), dec: p.dec, hop: p.d === 4 ? '' : 'k', on: p.d });
    },
  },
  make: (t) => {
    const d = t.pick([1, 1, 1, 3, 3]);
    const dec = t.chance(0.35);
    const lo = t.ri(4, 9 - d) * 10 + (dec ? t.ri(1, 9) : 0);
    if (lo + d * 10 > 90) return vals('quake', [5 + d > 9 ? 9 : 5 + d, 5 + d > 9 ? 9 - d : 5]);
    const w = (n: number): string => (dec ? (n / 10).toFixed(1) : String(n / 10));
    return vals('quake', [w(lo + d * 10), w(lo)]);
  },
  read(v) {
    const q = v.f.slice(0, 2).map((a, i) => rNum(a, ['大きいほうのマグニチュード', '小さいほうのマグニチュード'][i], { pos: true }));
    const n = q.map((x) => x.n / x.d);
    if (n[0] > 10) throw new UserError('マグニチュードは、10 までの数にしてください');
    const s = q.map((x) => nMx(x, true));
    if (s.some((x) => (x.split('.')[1] ?? '').length > 1)) throw new UserError('マグニチュードは、7 や 7.3 のように、小数第1位までの数にしてください');
    const d = Math.round((n[0] - n[1]) * 10) / 10;
    if (d <= 0) throw new UserError('1つめのマグニチュードを、2つめより大きくしてください');
    if (!Number.isInteger(d) || d > 4) throw new UserError('マグニチュードの差が、1・3・4 のどれかになるようにしてください');
    if (d === 2) throw new UserError('差が 2 のときは、決まりのとおり 1000 倍です。√の計算が出てくる、差が 1 や 3 の数を入れてください');
    const dec = s.some((x) => x.includes('.')) ? 1 : 0;
    return { a: n[0].toFixed(dec), b: n[1].toFixed(dec), from: n[1], dec, d };
  },
  text: (p) => `マグニチュード ${p.a} の地震は ${p.b} の地震の何倍？`,
  ask: (p) => ({ text: `地震のエネルギーは、マグニチュードが $2$ 大きくなるごとに $1000$ 倍になる。マグニチュード $${p.a}$ の地震のエネルギーは、マグニチュード $${p.b}$ の地震の何倍？` }),
  start: () => 'エネルギーが、何倍になるかを求める',
  solve(p) {
    const b = steps();
    const n = Math.max(p.d, 2);
    const fig = (hop: string): Scene => quakeFig({ from: p.from, n, dec: p.dec, hop: mWidth(mx(hop)) < 4.4 || n < 3 ? hop : 'k', on: p.d });
    b.start(ctr('"2 大きい"→#a{"1000倍"}'), {
      label: '問題の関係',
      desc: `マグニチュードの差は $${p.a}-${p.b}=${p.d}$`,
      goal: this.start(p),
      fig: fig(p.d === 4 ? '' : 'k'),
      ...(p.d === 4 ? {} : { why: whyMany }),
    });
    if (p.d === 4) {
      b.add(ctr('"4 大きい"→1000×1000=1000000'), {
        label: '2回かける',
        goal: '4 大きいのは、2 大きいのが2回',
        desc: '$1000$ 倍の、そのまた $1000$ 倍',
        fresh: true,
        fig: quakeFig({ from: p.from, n, dec: p.dec, hop: '', on: 4, all: '1000000' }),
        why: whyMany,
        quiz: choose('$4$ 大きいと、エネルギーは何倍？', '$1000000$ 倍', [['$2000$ 倍', '$1000$ 倍を2回つづけると、たし算ではなく、かけ算になるよ'], ['$4000$ 倍', '目もりの数を、かけるのではないよ']]),
      });
      return b.done({ answer: '$1000000$ 倍（100万倍）', check: '1 大きいと $10√{10}$ 倍。これを4回かけると、$10^4=10000$ と $(√{10})^4=100$ をかけた、$1000000$ 倍。同じ！', doneGoal: '何倍になるかが分かった！' });
    }
    b.add(eq('k×k', '1000'), {
      label: '1つ分の式を作る',
      goal: '1 大きくなると k\u00a0倍、として式に表す',
      desc: '$k$ 倍を2回つづけると、$1000$ 倍',
      fresh: true,
      fig: fig('k'),
      quiz: choose('1 大きくなると $k$ 倍とする。正しい式は？', '$k×k=1000$', [
        ['$k+k=1000$', '「$k$ 倍の $k$ 倍」は、たし算ではなく、かけ算だよ'],
        ['$k×2=1000$', 'かけるのは $2$ ではなく、もう1つの $k$ だよ'],
      ]),
      why: why('半分の、500倍ではないの？', '500倍を2回つづけると、$500×500=250000$ 倍。**2回かけて 1000** になる数をさがす。', [{ lines: ctr('10×10=100'), note: '2回で $100$ 倍なら、1回は $10$ 倍。$50$ 倍ではない' }]),
    });
    b.add(eq('k^2', '1000'), { label: '2乗で表す', goal: '同じ数の2回のかけ算を、2乗で書く', desc: '$k×k=k^2$' });
    const { r } = rootOut(b, '1000', Q(1000, 1), { x: 'k', what: '倍の数', fig: (now) => fig(now) });
    let ans = r.answer,
      x = Math.sqrt(1000);
    if (p.d === 3) {
      ans = '10000√{10}';
      x *= 1000;
      const c = new RootCalc(b, '1000×10√{10}', { line: (m) => ctr(`"3 大きい"→${m}`) });
      b.add(c.line(true), {
        label: '3つ分をかける',
        goal: '3 大きいのは、2つ分と1つ分',
        desc: '$1000$ 倍の、そのまた $10√{10}$ 倍',
        fresh: true,
        fig: fig('10√{10}'),
        quiz: choose('$3$ 大きいと、何倍？', '$1000×10√{10}$ 倍', [['$1000+10√{10}$ 倍', '倍がつづくときは、かけ算だよ'], ['$3×10√{10}$ 倍', '目もりの数をかけるのではなく、倍率をかけていくよ']]),
      });
      c.run();
    }
    b.add(ctr(`${ans}≒${p.d === 3 ? '10000' : '10'}×3.162=${p.d === 3 ? '31620' : '31.62'}`), {
      label: '小数で大きさを見る',
      goal: 'どれくらい大きいのか、小数で見る',
      desc: `$√{10}≒3.162$ だから、約 $${p.d === 3 ? '32000' : '32'}$ 倍`,
      fresh: true,
    });
    return b.done({
      answer: `$${ans}$ 倍（約 ${p.d === 3 ? '32000' : '32'} 倍）`,
      check: p.d === 3 ? `$k=10√{10}$ を3回かける。$k×k=1000$ だから、$1000×10√{10}=${ans}$。約 ${Math.round(x)} 倍で、合っている！` : `$(10√{10})^2=100×10=1000$。2回つづけると、ちょうど $1000$ 倍になる！`,
      doneGoal: '何倍になるかが分かった！',
    });
  },
};
