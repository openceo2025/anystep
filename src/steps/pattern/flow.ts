/* 図の型（fig・rev）の解き方。
 *   数える → 増え方を見る → 色で分けて式にする → n 番目の式 → 別の数え方 → 番号を入れる（または、逆に番号を求める） */
import { choose, type Builder } from '../../kit/build.ts';
import { ctr, eq, type Line } from '../../kit/line.ts';
import type { Scene } from '../../figure/scene.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { chooseVal, askNum, fu, lin, steps, th, thT } from './base.ts';
import { gen, three } from './figs.ts';
import { altOf, countOf, isSq, LIN, mainLines, mainMx, type LinShape } from './shapes.ts';
import type { Geo } from './figs.ts';
import { NTH, solveRev } from './solve.ts';
import { solveSq } from './square.ts';
import { whyAlt, whyGrow, whyNm1, whyNotFirst, whyPut, whySplit } from './whys.ts';

/** n 番目を表す図の、文字 */
const genMain = (s: LinShape, n?: number) => gen(s.g, s.name, 'main', { base: s.g === 'table' ? '' : `${s.g === 'ell' ? 1 : s.b}"${s.unit}"`.replace(/^0.*/, ''), per: `${s.a}"${s.unit}"`, times: s.g === 'ell' ? (n ? `${n - 1}` : '(n-1)') : `${n ?? 'n'}` });

/** 数える・増え方を見る。short なら1まとまりに */
function count(b: Builder, s: LinShape, big: number, short: boolean): void {
  const c = [1, 2, 3].map((n) => countOf(s.g, n));
  const q3 = askNum(`3番目の図の${s.what}は、${s.how}？`, c[2], s.unit, [...s.ng3, [c[1], '3番目の図を見ているかな'], [c[2] + s.a, 'もう一度、図を1つずつ数えてみよう']]);
  const L3 = [ctr(`${c[0]}, ${c[1]}, ${c[2]}`)];
  const fig1 = three(s.g, s.name, { count: 3, unit: s.unit });
  const fig2 = three(s.g, s.name, { mode: 'grow', count: 3, unit: s.unit, plus: [s.a, s.a] });
  const d1 = `図を数えると、$${c[0]}$ ${s.unit}、$${c[1]}$ ${s.unit}、$${c[2]}$ ${s.unit}`,
    d2 = `1つ進むごとに、#b{${s.addT}}が増える。いつも $${s.a}$ ${s.unit}ずつ`;
  const g2 = [ctr(`${c[0]}"  →  "${c[1]}"  →  "${c[2]}`), ctr(`#b{+${s.a}}"ずつ"`)];
  if (short) {
    b.group({ label: '増え方を見る', goal: 'はじめの3つを数えて、何ずつ増えるかを見る', desc: d2, quiz: q3 });
    b.step(L3, { label: '3番目まで数える', desc: d1, fig: fig1 });
    b.step(g2, { label: '増えた所を見る', desc: d2, fig: fig2, why: whyGrow(s, big) });
    return;
  }
  b.add(L3, { label: '3番目まで数える', goal: `まず、図の${s.what}を数えてみる`, desc: d1, fig: fig1, quiz: q3 });
  b.add(g2, {
    label: '増え方を見る',
    goal: `1つ進むと、どこが${s.how}増えるかを見る`,
    desc: d2,
    fig: fig2,
    why: whyGrow(s, big),
    quiz: choose('1つ進むと、どう変わる？', `$${s.a}$ ${s.unit}ずつ増える`, [
      s.b > 0 && [`$${c[0]}$ ${s.unit}ずつ増える`, `$${c[0]}$ の次は $${c[1]}$。ちがいは、いくつかな`],
      [`$${s.a}$ 倍になる`, `$${c[0]}$ の $${s.a}$ 倍は $${c[0] * s.a}$。2番目の数と合うかな`],
      ['増える数は、毎回ちがう', '1番目から2番目、2番目から3番目の、それぞれのちがいを計算してみよう'],
    ]),
  });
}

/** 色で分けて、番号を使った式にする */
function split(b: Builder, s: LinShape): void {
  const ell = s.g === 'ell';
  const fig = (k: number) => three(s.g, s.name, { mode: 'main', count: k, tag: (n) => mainMx(s, n), focus: k });
  const f = s.a + s.b;
  b.group({
    label: '番号を使って表す',
    goal: s.b === 0 ? '増える分が、何回分あるかを見る' : 'はじめの分と、増える分に分ける',
    desc: s.b === 0 ? `#b{$${s.a}$ ${s.unit}ずつのまとまり}が、番号と同じ回数だけある` : `#a{${s.baseT}}と、#b{$${s.a}$ ${s.unit}ずつ増える分}に分ける`,
    quiz: chooseVal(
      s.b === 0 ? `3番目の $${countOf(s.g, 3)}$ ${s.unit}は、番号 $3$ を使ってどう書ける？` : `3番目の $${countOf(s.g, 3)}$ ${s.unit}を、「はじめの分」と「増える分」に分けると？`,
      `$${mainMx(s, 3, false)}$`,
      ell
        ? [
            ['$1+2×3$', 'かどの1個からはじめて、3番目までに何回増えたかな'],
            ['$2+2×2$', 'はじめの図は、何個だったかな'],
            ['$1+3×2$', '1回に増えるのは、何個だったかな'],
          ]
        : s.b === 0
          ? s.g === 'peri'
            ? [
                ['$4+3$', '$4$ cm ずつ増えるのを、たし算1回で書いていないかな'],
                ['$4×2$', '3番目には、4 cm のまとまりが何回分あるかな'],
                ['$4×6$', '$6$ は正方形の個数だね。番号の $3$ を使おう'],
              ]
            : [
              [`$${s.a}×4$`, `1辺の個数は 4 個だけれど、かどを2回数えることになるよ`],
              [`$${s.a}+3$`, `$${s.a}$ ${s.unit}ずつ増えるのを、たし算1回で書いていないかな`],
              [`$${s.a}×2$`, '3番目には、まとまりが何回分あるかな'],
            ]
          : [
              [`$${f}+${s.a}×3$`, `1番目の $${f}$ ${s.unit}には、もう1回分の $${s.a}$ ${s.unit}が入っているよ`],
              [`$${s.b}+${s.a}×2$`, `はじめの分をよけると、$${s.a}$ ${s.unit}のまとまりは何回分あるかな`],
              [`$${s.b}+${f}×3$`, `1つ進むと増えるのは、$${s.a}$ ${s.unit}だったね`],
            ],
    ),
  });
  const L = (n: number): Line => eq(th(n), mainMx(s, n));
  b.step([L(1)], { label: '1番目', desc: ell ? '1番目は、かどの1個だけ。増えた回数は $0$ 回' : s.b === 0 ? `1番目は、$${s.a}$ ${s.unit}のまとまりが $1$ 回分` : `1番目は、#a{${s.baseT}}と、#b{$${s.a}$ ${s.unit}}が $1$ 回分`, fig: fig(1), fresh: true });
  b.step([L(1), L(2)], { label: '2番目', desc: `2番目は、#b{$${s.a}$ ${s.unit}}が $${ell ? 1 : 2}$ 回分`, fig: fig(2) });
  b.step([L(1), L(2), L(3)], { label: '3番目', desc: `3番目は、#b{$${s.a}$ ${s.unit}}が $${ell ? 2 : 3}$ 回分。${ell ? '回数は、番号より 1 小さい' : '回数は、番号と同じ'}`, fig: fig(3), why: whySplit(s) });
}

/** n 番目の式。計算してまとめる */
function general(b: Builder, s: LinShape, table = false): void {
  const ell = s.g === 'ell',
    f = lin(s.a, s.b);
  b.group({
    label: 'n番目の式にする',
    goal: '番号を n にして、1つの式にまとめる',
    desc: ell ? `増えた回数は $(n-1)$ 回。計算すると $${f}$` : `番号の所を $n$ にすると、$${f}$`,
    quiz: chooseVal(
      `$n$ 番目の${s.what}${s.g === 'peri' ? '' : 'の数'}を表す式は？`,
      `$${f}$`,
      ell
        ? [
            ['$2n+1$', '$n=1$ を入れて、1番目の図と合うか確かめよう'],
            ['$2n$', 'かどの石を、2回数えていないかな。$n=1$ で確かめよう'],
            ['$n+2$', '2個ずつ増えるのは、$n$ の何倍かな'],
          ]
        : [
            s.b !== 0 && [`$${s.a}n$`, `はじめの分をわすれていないかな。$n=1$ を入れて、1番目と合うか確かめよう`],
            s.b !== 0 && [`$${s.a + s.b}n$`, `$n=1$ では合うけれど、$n=2$ を入れると $${(s.a + s.b) * 2}$。2番目と合うかな`],
            s.b === 0 && [`$${s.a}n+${s.a}$`, `$n=1$ を入れて、1番目の図と合うか確かめよう`],
            s.b === 0 && [`$${s.a + 1}n$`, `$n=1$ を入れて、1番目の図と合うか確かめよう`],
            [`$n+${s.a}$`, `$${s.a}$ ${s.unit}ずつ増えるのは、$n$ の何倍かな`],
          ],
    ),
  });
  /* 逆に求める問題では、色で分けて書くところも、ここで1手だけ見せる */
  if (table)
    b.step([1, 2, 3].map((n) => eq(th(n), mainMx(s, n))), {
      label: '番号を使って表す',
      desc: ell ? '#a{かどの 1 個}に、#b{$2$ 個}ずつたす。回数は、番号より $1$ 小さい' : s.b === 0 ? `#b{$${s.a}$ ${s.unit}ずつのまとまり}が、番号と同じ回数だけある` : `#a{${s.baseT}}と、#b{$${s.a}$ ${s.unit}}が、番号と同じ回数だけある`,
      fig: three(s.g, s.name, { mode: 'main', count: 3, tag: (n) => mainMx(s, n) }),
      fresh: true,
      why: whySplit(s),
    });
  b.step([eq('n番目', mainMx(s, 'n'))], { label: '番号を n にする', desc: ell ? `増えた回数は、番号より $1$ 小さい $(n-1)$ 回` : `$1$、$2$、$3$ と変わっていた所を、$n$ にする`, fig: genMain(s), fresh: true, why: ell ? whyNm1('1', 2, '個') : whyNotFirst(s) });
  const ls = mainLines(s);
  ls.forEach((l, i) =>
    b.step([eq('n番目', l)], {
      label: i === ls.length - 1 ? '式をまとめる' : 'かっこをはずす',
      desc: ell ? (i ? '数をまとめると、$1-2=-1$' : '$2×n$ と $2×(-1)$ になる') : `$${s.a}×n$ は $${s.a}n$ と書く${s.b ? '。文字の項を先に書く' : ''}`,
      ...(ell && i ? { why: whyNotFirst(s) } : {}),
    }),
  );
}

/** 別の数え方をして、同じ式になることを見る */
function another(b: Builder, s: LinShape): void {
  const A = altOf(s);
  b.group({ label: A.label, goal: '別の数え方でも、同じ式になるか確かめる', desc: A.text, quiz: choose(A.q, A.ok, A.ng) });
  A.lines.forEach((l, i) =>
    b.step([eq('n番目', l)], {
      label: i === 0 ? '別の数え方で式にする' : i === A.lines.length - 1 ? '同じ式になる' : '計算する',
      desc: A.descs[i],
      ...(i === 0 ? { fig: gen(s.g, s.name, 'alt', A), fresh: true, why: A.times === '(n-1)' ? whyNm1(`#c{${s.a + s.b}}`, s.a, s.unit) : s.g === 'ell' ? undefined : whyAlt(s) } : {}),
    }),
  );
}

/** 番号を入れて、個数を求める */
export function putN(b: Builder, a: number, c: number, n: number, unit: string, what: string, fig?: Scene): number {
  const f = lin(a, c),
    v = a * n + c;
  const u = unit ? ` ${unit}` : '';
  b.group({
    label: `${n}番目を求める`,
    goal: `できた式の n に、${n} を入れる`,
    desc: `$${f}$ の $n$ に $${n}$ を入れると、$${v}$${u}`,
    quiz: askNum(`$${f}$ を使うと、${thT(n)}の${what}は？`, v, unit, [
      c !== 0 && [a * n, `$${a}×${n}$ のあとに、まだ計算がのこっているよ`],
      [a * (n - 1) + c, `$n$ に入れる数は、$${n}$ でよいかな`],
      [a + n + c, `$${a}n$ は $${a}×n$。たし算ではないよ`],
      [(a + c) * n, `$${lin(a, 0)}$ と $${Math.abs(c)}$ は、先にまとめられないよ。かけ算から計算しよう`],
      [a * (n + 1) + c, `$n$ に入れる数は、$${n}$ でよいかな`],
    ]),
  });
  const first = `${a}×#b{${n}}${c ? (c > 0 ? `+${c}` : `${c}`) : ''}`;
  b.step([eq(th(n), first)], { label: `n に ${n} を入れる`, desc: `$${lin(a, 0)}$ は $${a}×n$ のこと。$×$ をもどして書く`, fresh: true, why: whyPut(f, n, what), ...(fig ? { fig } : {}) });
  if (c) b.step([eq(th(n), `${a * n}${c > 0 ? `+${c}` : `${c}`}`)], { label: 'かけ算をする', desc: `$${a}×${n}=${a * n}$` });
  b.step([eq(th(n), `${v}`)], { label: '答えを出す', desc: `${thT(n)}は $${v}$${u}` });
  return v;
}

export function solveFig(g: Geo, n: number): KitSolution {
  if (isSq(g)) return solveSq(g, { n });
  const s = LIN[g];
  const b = steps();
  b.start([], { label: '問題の図', desc: '1番目、2番目、3番目と、どこが増えていくかを見よう', goal: `${n}番目の数と、n 番目の式を求める`, fig: three(g, s.name) });
  count(b, s, n, false);
  split(b, s);
  general(b, s);
  another(b, s);
  /* 図は5つ分より多くかいてあるので、小さい番号のときは n の図のままにする */
  const v = putN(b, s.a, s.b, n, s.unit, s.what, n >= 6 ? genMain(s, n) : undefined);
  const f = lin(s.a, s.b);
  const first = countOf(g, 1);
  return b.done({
    answer: `$n$ 番目 ${fu(f, s.unit)}\n${thT(n)} $${v}$ ${s.unit}`,
    check:
      n > 1
        ? `1番目の $${first}$ ${s.unit}に、$${s.a}$ ${s.unit}ずつ $${n - 1}$ 回たすと、$${first}+${s.a}×${n - 1}=${v}$。別の数え方でも同じ！`
        : `図の1番目を数えると、$${first}$ ${s.unit}。式の答えと同じ！`,
    doneGoal: 'n番目の式ができた！',
  });
}

export function solveRevFig(g: Geo, T: number): KitSolution {
  if (isSq(g)) return solveSq(g, { T });
  const s = LIN[g],
    f = lin(s.a, s.b);
  const b = steps();
  b.start([], { label: '問題の図', desc: '1番目、2番目、3番目と、どこが増えていくかを見よう', goal: `${T}${s.unit}になる番号を求める`, fig: three(g, s.name) });
  count(b, s, 20, true);
  general(b, s, true);
  const r = solveRev(b, { a: s.a, b: s.b, T, unit: s.unit, baseT: `#a{${s.baseT}}`, ...(g === 'peri' ? { word: { ...NTH, whole: '周りの長さ' } } : {}) });
  const u = ` ${s.unit}`;
  if (r.n !== null) {
    b.add([eq(th(r.n), `${s.a}×${r.n}${s.b ? (s.b > 0 ? `+${s.b}` : `${s.b}`) : ''}`), eq('', `${T}`)], {
      label: '番号を入れて確かめる',
      goal: '求めた番号を、もとの式に入れてみる',
      desc: `$n=${r.n}$ を $${f}$ に入れると、ちゃんと $${T}$${u}になる`,
      fresh: true,
    });
    return b.done({
      answer: `${thT(r.n)}`,
      check: `1つ前の ${thT(r.n - 1)}は $${countOf(g, r.n - 1)}$${u}、次の ${thT(r.n + 1)}は $${countOf(g, r.n + 1)}$${u}。$${T}$${u}になるのは、${thT(r.n)}だけ！`.replace(/1つ前の \$0\$ 番目は [^、]*、/, ''),
      doneGoal: '番号が求められた！',
    });
  }
  return b.done({
    answer: `ちょうど $${T}$${u}になる番号は、ない`,
    check:
      s.unit === '人'
        ? `$n=${r.lo}$ だと $${countOf(g, r.lo)}$ 人で、${T - countOf(g, r.lo) === 1 ? 'あと 1 人' : `あと $${T - countOf(g, r.lo)}$ 人`}すわれない。全員すわるには $${r.lo + 1}$ 台いる`
        : s.g === 'peri'
          ? `${thT(r.lo)}は $${countOf(g, r.lo)}$${u}、${thT(r.lo + 1)}は $${countOf(g, r.lo + 1)}$${u}。$${T}$${u}は、そのあいだ`
          : `$${T}$${u}で作れるいちばん大きい図は ${thT(r.lo)}。$${countOf(g, r.lo)}$${u}使って、$${T - countOf(g, r.lo)}$${u}あまる`,
    doneGoal: '作れないことがわかった！',
  });
}
