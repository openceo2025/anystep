/* 身のまわりの場面の問題。
 *   age 親子の年齢   jan じゃんけんの段   rect 長方形のたてとよこ   share 配ると余る・足りない   seat 長いす */
import { UserError } from '../../core/step.ts';
import { PW, StepTable, at, bars, boxAt, deal, sheet, wOf, type BarPart, type Block } from '../../figure/story.ts';
import { dotp, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { why } from '../../kit/build.ts';
import { ctr } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { Simul } from '../../kit/simul.ts';
import { rInt, rNum, rOpt, vals } from '../../kit/vals.ts';
import { Flow, Q, about, askAns, askE, askT, askXY, cramer, fitCount, fitPos, isFrac, isNat, isPos, name, nd, num, nx, pd, qadd, qmul, qsub, td, whyFit, whyPairs, whyTwo, type Kn, type Rat, type Word } from './word.ts';

/* ---- age ---- */

const AGE: Record<string, [string, string]> = { father: ['父', '子'], mother: ['母', '子'], grand: ['祖母', '孫'] };
interface AgeP {
  g: 1 | -1;
  s: number;
  n: number;
  k: number;
  it: string;
}
export const age: Word<AgeP> = {
  kind: {
    k: 'age',
    name: '親と子の年齢',
    group: '数の問題',
    sub: '6年後に、ちょうど3倍',
    form: 'いま、{a}の年齢の{b}は {0} 才。\nいまから {1} 年{c}の、上の人の年齢は、\n下の人の年齢の {2} 倍',
    f: [
      { name: '年齢の和か差', ops: '', size: 's' },
      { name: '何年後・何年前', ops: '', size: 's' },
      { name: '何倍', ops: '', size: 's' },
    ],
    o: [
      { name: 'だれとだれ', items: [{ v: 'father', t: '父と子' }, { v: 'mother', t: '母と子' }, { v: 'grand', t: '祖母と孫' }] },
      { name: '和か差', items: [{ v: 'sum', t: '和' }, { v: 'dif', t: '差' }] },
      { name: 'あとか前か', items: [{ v: 'after', t: '後' }, { v: 'ago', t: '前' }] },
    ],
    ex: [vals('age', [52, 6, 3], ['father', 'sum', 'after']), vals('age', [54, 5, 10], ['mother', 'sum', 'ago']), vals('age', [54, 4, 4], ['grand', 'dif', 'after'])],
    note: '2人の、いまの年齢を求める',
  },
  make: (t) =>
    until(() => {
      const it = t.pick(Object.keys(AGE)),
        y = t.ri(it === 'grand' ? 4 : 7, it === 'grand' ? 15 : 16),
        x = y + (it === 'grand' ? t.ri(50, 62) : t.ri(24, 38)),
        ago = t.chance(0.35),
        n = ago ? t.ri(2, Math.min(8, y - 2)) : t.ri(2, 14),
        m = ago ? -n : n,
        k = (x + m) / (y + m),
        g = t.pick([1, 1, -1]);
      return k % 1 === 0 && k >= 2 && k <= 9 && vals('age', [x + g * y, n, k], [it, g > 0 ? 'sum' : 'dif', ago ? 'ago' : 'after']);
    }),
  read: (v) => {
    const it = rOpt(v, 0, ['father', 'mother', 'grand'] as const),
      g = rOpt(v, 1, ['sum', 'dif'] as const) === 'sum' ? 1 : -1,
      ago = rOpt(v, 2, ['after', 'ago'] as const) === 'ago';
    const s = rInt(v.f[0], '年齢の和か差', { min: 1, max: 250 }),
      n = rInt(v.f[1], '何年後・何年前', { min: 1, max: 100 }),
      k = rInt(v.f[2], '何倍', { min: 2, max: 100 });
    return { g, s, n: ago ? -n : n, k, it };
  },
  text: (p) => `${AGE[p.it].join('と')}の年齢の${p.g > 0 ? '和' : '差'}が${p.s}才、${Math.abs(p.n)}年${p.n > 0 ? '後' : '前'}に${p.k}倍`,
  ask: (p) => {
    const [A, B] = AGE[p.it];
    return `いま、${A}と${B}の年齢の${p.g > 0 ? '和' : '差'}は ${p.s} 才。${p.n > 0 ? `いまから ${p.n} 年後に、${A}の年齢は、${B}の年齢の ${p.k} 倍になる` : `いまから ${-p.n} 年前に、${A}の年齢は、${B}の年齢の ${p.k} 倍だった`}。いまの${A}と${B}の年齢は、それぞれ何才？`;
  },
  start: (p) => `${AGE[p.it][0]}と${AGE[p.it][1]}の、いまの年齢を求める`,
  solve(p) {
    const { g, s, n, k } = p,
      [A, B] = AGE[p.it],
      N = Math.abs(n),
      when = `${N}年${n > 0 ? '後' : '前'}`,
      pm = n > 0 ? `+${N}` : `-${N}`;
    const r = cramer(1, g, s, 1, -k, n * (k - 1))!,
      { x, y } = r;
    const f = new Flow(new Simul(`x${g > 0 ? '+' : '-'}y=${s}`, `x${pm}=${k}(y${pm})`));
    const tab = new StepTable('w', [['', A, B], ['"いま（才）"', { v: 'x', at: 1 }, { v: 'y', at: 1 }], [`"${when}（才）"`, { v: `x${pm}`, at: 3 }, { v: `y${pm}`, at: 3 }]], { head: 'both', rowH: 26 });
    const fig = (q: number, v: Kn = {}): Scene => {
      const [cx, cy] = [v.x ? nd(v.x) : q ? 'x' : '？', v.y ? nd(v.y) : q ? 'y' : '？'];
      const px: Pen = q ? 'a' : 'g',
        py: Pen = q ? 'c' : 'g';
      /* 長さは、分かるまでは目安。分かったら本当の年齢 */
      const real = v.x && v.y && num(v.y) > 0 && num(v.x) > num(v.y) && num(v.y) + n > 0;
      const LX = real ? num(v.x!) : 36,
        LY = real ? num(v.y!) : 12,
        d = real ? N : Math.min(7, Math.max(4, N));
      const add = q >= 3;
      const parts = (L: number, c: string, pen: Pen, id: string): BarPart[] =>
        !add ? [{ n: L, v: c, pen, id }] : n > 0 ? [{ n: L, v: c, pen, id }, { n: d, v: `+${N}`, pen: 'b', id: `${id}d` }] : [{ n: L - d, v: `${c}-${N}`, pen, id }, { n: d, v: `-${N}`, pen: 'e', dash: true, id: `${id}d` }];
      const set: Record<string, string> = { ...(v.x ? { '1-1': nd(v.x), '2-1': nd(qadd(v.x, Q(n))) } : {}), ...(v.y ? { '1-2': nd(v.y), '2-2': nd(qadd(v.y, Q(n))) } : {}) };
      const h1 = q === 2 || v.on === 0,
        h2 = q === 4 || v.on === 1;
      return sheet(`${A}と${B}の年齢の帯と表。いまの年齢の${g > 0 ? '和' : '差'}は ${s}才、${when}に${A}は${B}の${k}倍${q ? `。いまの${A}は ${v.x ? td(v.x) : 'x'} 才、${B}は ${v.y ? td(v.y) : 'y'} 才` : ''}`, [
        (yy) => ({ els: [txt('t', at(0, yy + 8), add ? when : 'いま', { size: 13.5, bold: true, anchor: 'l' })], h: yy + 17 }),
        (yy) => bars('b', [{ name: A, parts: parts(LX, cx, px, 'x') }, { name: B, parts: parts(LY, cy, py, 'y') }], { y: yy, h: 25, gap: 5, nameW: 40, max: Math.max(48, LX + (n > 0 ? d : 0)) }),
        (yy) => tab.at(q === 0 ? 0 : q === 2 ? 1 : Math.min(q, 9), { y: yy, set, ask: q === 0 ? ['1-1', '1-2'] : q === 2 ? ['2-1', '2-2'] : false, hot: h1 || v.both ? ['1-1', '1-2'] : h2 ? ['2-1', '2-2'] : [] }),
        (yy) => ({ els: [txt('c1', at(PW / 2, yy + 8), `"いまの年齢の${g > 0 ? '和' : '差'} = " ${s} "才"`, { size: 13.5, bold: true, pen: h1 ? 'b' : 'g', ...(h1 ? { hot: true } : {}) }), txt('c2', at(PW / 2, yy + 28), `"${when}、${A}は${B}の" ${k} "倍"`, { size: 13.5, bold: true, pen: h2 ? 'b' : 'g', ...(h2 ? { hot: true } : {}) })], h: yy + 38 }),
      ], { gap: 7 });
    };
    f.draw({ fig: fig(0), desc: `「いま」と「${when}」を、表に分けて書く` });
    f.let(`いまの${A}の年齢`, '才', `いまの${B}の年齢`, '才', {
      fig: fig(1),
      quiz: askXY(`いまの${A}の年齢 と いまの${B}の年齢`, [
        [`${when}の${A}の年齢 と ${when}の${B}の年齢`, 'きかれているのは、いまの年齢だよ'],
        [`いまの${A}の年齢 と ${when}の${A}の年齢`, `いまの年齢が分かれば、${when}の年齢も分かるよ`],
      ]),
      why: whyTwo(`いまの${A}の年齢`, `いまの${B}の年齢`, g > 0 ? `(${s}-x)${pm}=${k}(x${pm})` : `(x+${s})${pm}=${k}(x${pm})`, `${B}の年齢だけを $x$ としても書けるけれど、式が長くなる。文字を2つ使うと、文のとおりに書ける`),
    });
    f.eq(0, {
      fig: fig(2),
      desc: `いまの2人の年齢の${g > 0 ? '和' : '差'}が ${s} 才`,
      quiz: askE('「いま」のことを表す式は、どれ？', `x${g > 0 ? '+' : '-'}y=${s}`, [
        [`x${g > 0 ? '-' : '+'}y=${s}`, `「${g > 0 ? '和' : '差'}」だよ。たすのかな、ひくのかな？`],
        [`x=${k}y`, `${k} 倍になるのは、いまではなく${when}だよ`],
        [`x${pm}+y${pm}=${s}`, `${s} 才は、いまの年齢の${g > 0 ? '和' : '差'}だよ`],
      ]),
      why: g > 0 ? whyPairs({ eq1: `x+y=${s}`, head: [A, B, '和'], pairs: [1, 2, 3].map((i) => Math.round(s * 0.75) + i * 2).filter((a) => a < s && a !== num(x)).map((a) => [a, s - a, s] as const), want: `${when}に ${k} 倍になる`, unit: '' }) : undefined,
    });
    f.put([name(`${when}の${A}`, `x${pm}`), name(`${when}の${B}`, `y${pm}`)], {
      label: `${when}の年齢を表す`,
      goal: `${when}の2人の年齢を、x、y の式で書く`,
      desc: `${N} 年${n > 0 ? 'たつと' : '前は'}、**2人とも** ${N} 才${n > 0 ? '年をとる' : '若い'}`,
      fig: fig(3),
      quiz: askT(`${when}の、2人の年齢は？`, `$x${pm}$ と $y${pm}$`, [
        [`$x${pm}$ と $y$`, `${A}だけが年を${n > 0 ? 'とる' : 'もどす'}のかな？ ${B}も同じだけ変わるよ`],
        [`$x$ と $y${pm}$`, `${B}だけが年を${n > 0 ? 'とる' : 'もどす'}のかな？ ${A}も同じだけ変わるよ`],
        [`$x${n > 0 ? '-' : '+'}${N}$ と $y${n > 0 ? '-' : '+'}${N}$`, `${N} 年${n > 0 ? '後' : '前'}だから、年齢はふえるかな、へるかな？`],
      ]),
      why: why('なぜ、2人とも変わるの？', '時間は、**だれにでも同じだけ**たつから。', [{ fig: fig(3), note: `${n > 0 ? 'たされる' : 'ひかれる'}長さは、2人とも同じ ${N} 才分。だから、年齢の差はずっと変わらない` }], '片方だけにたす（ひく）のが、いちばん多いまちがい。'),
    });
    f.eq(1, {
      fig: fig(4),
      desc: `${when}、${A}は${B}の ${k} 倍。${B}のほうを ${k} 倍すると、${A}と等しくなる`,
      quiz: askE(`「${when}、${A}は${B}の ${k} 倍」の式は？`, `x${pm}=${k}(y${pm})`, [
        [`${k}(x${pm})=y${pm}`, `${k} 倍すると等しくなるのは、年下の${B}のほうだよ`],
        [`x${pm}=${k}y${pm}`, `${k} 倍するのは、${when}の${B}の年齢ぜんぶ。かっこが要るよ`],
        [`x${pm}=${k}y`, `${B}の年齢も、${when}のものにしよう`],
      ]),
      why: why('なぜ、かっこが要るの？', `$${k}$ 倍するのは、**${when}の${B}の年齢のぜんぶ**だから。`, [{ lines: [ctr(`${k}(y${pm})=${nx(k, 'y')}${n > 0 ? '+' : '-'}${k * N}`), ctr(`${k}y${pm}`)], note: `下の書き方だと、いまの年齢だけを ${k} 倍してしまう` }]),
    });
    f.solve((v) => fig(5, v));
    const X2 = qadd(x, Q(n)),
      Y2 = qadd(y, Q(n));
    const lines = [name(`いまの${g > 0 ? '和' : '差'}`, `${nd(x)}${g > 0 ? '+' : '-'}${pd(y)}=${s}`), name(when, `${nd(X2)}=${pd(Y2)}×${k}`)];
    const wf = whyFit(`年齢は、**0 以上の整数**。${when}の年齢も、負の数になってはいけない。`, '解が $[15/2]$ や $-3$ になったら、計算が合っていても、答えにはできない。');
    const bad = x.d !== 1 || y.d !== 1 ? '年齢が整数にならない' : y.n < 0 || Y2.n < 0 ? (Y2.n < 0 && y.n >= 0 ? `${when}に、${B}はまだ生まれていない` : '年齢が負の数になる') : Y2.n === 0 ? `${when}の${B}が 0 才で、何倍かがくらべられない` : num(x) > 120 ? `${A}の年齢が ${x.n} 才になってしまう` : '';
    if (bad) {
      f.check(lines, { ok: false, fig: fig(5, r), desc: `計算は合っている。でも、いまの${A}が $${nd(x)}$ 才、${B}が $${nd(y)}$ 才は、おかしい`, why: wf });
      return f.none(`この数だと、${bad}`, { desc: '式の解が、いつも答えになるとはかぎらない', check: `${when}の年齢は、${A}が $${nd(X2)}$、${B}が $${nd(Y2)}$ になる。式は合うけれど、本当の年齢としては使えない。` });
    }
    f.check(lines, { fig: fig(5, r), desc: `${when}は、${A} ${X2.n} 才、${B} ${Y2.n} 才。ちょうど ${k} 倍で、問題と合う`, why: wf });
    f.answer(`${A} **${x.n} 才**、${B} **${y.n} 才**`, {
      desc: `きかれているのは、いまの年齢。$x$ と $y$ が、そのまま答えになる`,
      quiz: askAns(`${A} ${x.n} 才、${B} ${y.n} 才`, [
        [`${A} ${X2.n} 才、${B} ${Y2.n} 才`, `それは、${when}の年齢だよ`],
        [`${A} ${y.n} 才、${B} ${x.n} 才`, '年上なのは、どちらかな？'],
      ]),
    });
    return f.done(`べつの見方：2人の年齢の差は、いつでも ${x.n}−${y.n}＝${x.n - y.n}（才）。${when}は、${B}の年齢の ${k - 1} 倍が差になるので、${x.n - y.n}÷${k - 1}＝${Y2.n}（才）。${when}の${B}の年齢と合う。`);
  },
};

/* ---- jan：じゃんけん ---- */

interface JanP {
  n: number;
  p: number;
  q: number;
  d: number;
  S: number;
}
export const jan: Word<JanP> = {
  kind: {
    k: 'jan',
    name: 'じゃんけんの勝ち負け',
    group: '数の問題',
    sub: '勝つと3段上がり、負けると1段下がる',
    form: 'じゃんけんを {0} 回して、\n勝つと {1} 段上がり、\n負けると {2} 段下がる。\nあいこは {3} 回で、動かない。\nA さんは、はじめより {4} 段{a}にいた',
    f: [
      { name: 'じゃんけんの回数', ops: '', size: 's' },
      { name: '勝ったときの段数', ops: '', size: 's' },
      { name: '負けたときの段数', ops: '', size: 's' },
      { name: 'あいこの回数', ops: '', size: 's' },
      { name: 'はじめとのちがい', ops: '', size: 's' },
    ],
    o: [{ name: '上か下か', items: [{ v: 'up', t: '上' }, { v: 'down', t: '下' }] }],
    ex: [vals('jan', [20, 3, 1, 4, 24], ['up']), vals('jan', [15, 2, 1, 0, 9], ['up']), vals('jan', [18, 3, 2, 3, 5], ['down'])],
    note: 'A さんが勝った回数と、負けた回数を求める',
  },
  make: (t) =>
    until(() => {
      const [p, q] = t.pick([[2, 1], [3, 1], [3, 2], [5, 2], [4, 1], [5, 3]] as const),
        x = t.ri(2, 11),
        y = t.ri(2, 11),
        d = t.ri(0, 5),
        S = p * x - q * y;
      return S !== 0 && x + y + d >= 10 && x + y + d <= 24 && vals('jan', [x + y + d, p, q, d, Math.abs(S)], [S > 0 ? 'up' : 'down']);
    }),
  read: (v) => {
    const n = rInt(v.f[0], 'じゃんけんの回数', { min: 1, max: 1000 }),
      p = rInt(v.f[1], '勝ったときの段数', { min: 1, max: 100 }),
      q = rInt(v.f[2], '負けたときの段数', { min: 1, max: 100 }),
      d = rInt(v.f[3], 'あいこの回数', { min: 0, max: 1000 }),
      S = rInt(v.f[4], 'はじめとのちがい', { min: 0, max: 100000 });
    if (d >= n) throw new UserError('あいこの回数は、じゃんけんの回数より少なくしてください');
    return { n, p, q, d, S: rOpt(v, 0, ['up', 'down'] as const) === 'up' ? S : -S };
  },
  text: (p) => `じゃんけん${p.n}回、勝つと${p.p}段上、負けると${p.q}段下、いま${Math.abs(p.S)}段${p.S < 0 ? '下' : '上'}`,
  ask: (p) => `A さんと B さんが、階段のとちゅうでじゃんけんを ${p.n} 回した。勝つと ${p.p} 段上がり、負けると ${p.q} 段下がる。${p.d ? `あいこは ${p.d} 回あって、あいこのときは動かない` : 'あいこは1回もなかった'}。終わったとき、A さんは${p.S ? `はじめの所より ${Math.abs(p.S)} 段${p.S > 0 ? '上' : '下'}` : 'はじめと同じ所'}にいた。A さんは、何回勝って、何回負けた？`,
  start: () => 'A さんが勝った回数と負けた回数を求める',
  solve(P) {
    const { n, p, q, d, S } = P,
      r = cramer(1, 1, n - d, p, -q, S)!,
      { x, y } = r;
    const f = new Flow(new Simul(`x+y${d ? `+${d}` : ''}=${n}`, `${nx(p, 'x')}-${nx(q, 'y')}=${S}`));
    const tab = new StepTable('w', [['', '勝ち', '負け', 'あいこ', '合計'], ['回数', { v: 'x', at: 1 }, { v: 'y', at: 1 }, `${d}`, `${n}`], ['動いた段', { v: `+${nx(p, 'x')}`, at: 3 }, { v: `-${nx(q, 'y')}`, at: 3 }, '0', S > 0 ? `+${S}` : `${S}`]], { head: 'both', rowH: 28 });
    const row = (i: number): string[] => [1, 2, 3, 4].map((j) => `${i}-${j}`);
    const fig = (k: number, v: Kn = {}): Scene => {
      const ok = v.x && v.y && isNat(v.x) && isNat(v.y);
      /* 上がった段と、下がった段の長さ。分かるまでは、終わりの位置（上か下か）だけが合う長さ */
      const U = ok ? p * num(v.x!) : S > 0 ? 9 : S < 0 ? 4 : 6,
        D = ok ? q * num(v.y!) : S > 0 ? 4 : S < 0 ? 9 : 6;
      const set: Record<string, string> = { ...(v.x ? { '1-1': nd(v.x), '2-1': `+${nd(qmul(Q(p), v.x))}` } : {}), ...(v.y ? { '1-2': nd(v.y), '2-2': `-${nd(qmul(Q(q), v.y))}` } : {}) };
      const h = k === 2 || v.on === 0 ? 1 : k === 4 || v.on === 1 ? 2 : 0;
      const lu = v.x ? nd(qmul(Q(p), v.x)) : k >= 3 ? nx(p, 'x') : '？',
        ld = v.y ? nd(qmul(Q(q), v.y)) : k >= 3 ? nx(q, 'y') : '？';
      const hot = k === 4 ? { hot: true } : {};
      const M = Math.max(U, D);
      return sheet(`上がった段と下がった段の帯と、回数と動いた段の表${k ? `。勝ちは ${v.x ? td(v.x) : 'x'} 回、負けは ${v.y ? td(v.y) : 'y'} 回` : ''}`, [
        (yy) =>
          bars(
            'b',
            [
              { name: '上がる', parts: [{ n: U, v: `${lu} "段"`, pen: k ? 'a' : 'g', id: 'u' }] },
              { name: '下がる', parts: [{ n: D, v: `${ld} "段"`, pen: k ? 'c' : 'g', id: 'd' }, ...(S > 0 ? [{ n: U - D, v: `${S} "段"`, pen: 'b' as Pen, dash: true, id: 's', ...hot }] : [])] },
            ],
            { y: yy, h: 27, gap: 6, nameW: 50, max: M },
          ),
        (yy) => ({ els: [txt('s', at(PW / 2, yy + 8), S > 0 ? `"上がった段のほうが "${S}" 段多い"` : S < 0 ? `"下がった段のほうが "${-S}" 段多い"` : '"上がった段と下がった段が同じ"', { size: 13.5, bold: true, pen: 'b', ...hot })], h: yy + 18 }),
        (yy) => tab.at(k === 0 ? 0 : k === 2 ? 1 : k > 4 ? 9 : k, { y: yy, set, ask: k === 0 ? ['1-1', '1-2'] : k === 2 ? ['2-1', '2-2'] : false, ...(v.both ? { hot: [...row(1), ...row(2)] } : h ? { hot: row(h), signs: { row: h, v: ['+', '+', '='] } } : {}) }),
      ], { gap: 10 });
    };
    f.draw({ fig: fig(0), desc: `回数と、動いた段数を、表に分けて書く。上がるのを $+$、下がるのを $-$ とする` });
    f.let('勝った回数', '回', '負けた回数', '回', {
      fig: fig(1),
      quiz: askXY('勝った回数 と 負けた回数', [
        ['勝った回数 と あいこの回数', `あいこは ${d} 回と、もう分かっているよ`],
        ['じゃんけんの回数 と 動いた段数', 'どちらも、問題に書いてあるよ'],
      ]),
      why: whyTwo('勝った回数', '負けた回数', `${nx(p, 'x')}-${nx(q, '(')}${n - d}-x)=${S}`, `負けた回数を $${n - d}-x$ と書けば、文字1つでも解ける。文字を2つ使うと、符号のまちがいがへる`),
    });
    f.eq(0, {
      fig: fig(2),
      desc: `勝ち・負け・あいこを合わせて ${n} 回`,
      quiz: askE('「回数」の行からできる式は、どれ？', `x+y${d ? `+${d}` : ''}=${n}`, [
        d > 0 && [`x+y=${n}`, 'あいこの回数も、じゃんけんの回数に入っているよ'],
        [`x-y${d ? `+${d}` : ''}=${n}`, '回数は、負けた分もたすよ'],
        S !== n && [`x+y${d ? `+${d}` : ''}=${S}`, 'それは、動いた段数だよ'],
      ]),
      why: why('あいこは、なぜ式に入れるの？', `あいこでは**段は動かない**けれど、**じゃんけんの回数には数える**から。`, [{ fig: fig(2), note: `回数の行では ${d} 回、動いた段の行では 0 段` }]),
    });
    f.put([name('勝って動いた段', `+${nx(p, 'x')}`), name('負けて動いた段', `-${nx(q, 'y')}`)], {
      label: '動いた段を表す',
      goal: '勝ち・負けで動いた段数を、x、y の式で書く',
      desc: `勝つと 1 回で ${p} 段上がるから $+${nx(p, 'x')}$、負けると 1 回で ${q} 段下がるから $-${nx(q, 'y')}$`,
      fig: fig(3),
      quiz: askE('負けて動いた段は、どう書く？', `-${nx(q, 'y')}`, [
        [`+${nx(q, 'y')}`, '上がるのを ＋ にしたから、下がるのは…？'],
        [`-${nx(p, 'y')}`, `${p} 段は、勝ったときに上がる段数だよ`],
        [`y-${q}`, `1 回負けるごとに ${q} 段。回数にかけよう`],
      ]),
      why: why('なぜ、−を使うの？', '上がると下がるは、**反対の向き**。＋と−で書くと、1つの式にまとめられる。', [{ lines: ctr(`+${p}+${p}-${q}`), note: `たとえば2回勝って1回負けると、${2 * p}−${q}＝${2 * p - q} で、${2 * p - q > 0 ? `${2 * p - q} 段上` : 2 * p - q < 0 ? `${q - 2 * p} 段下` : 'はじめと同じ所'}` }]),
    });
    f.eq(1, {
      fig: fig(4),
      desc: S > 0 ? `上がった段から下がった段をひくと、${S} 段上` : S < 0 ? `上がった段から下がった段をひくと、${-S} 段下だから $${S}$` : '上がった段と下がった段が同じで、差は 0',
      quiz: askE('「動いた段」の行からできる式は？', `${nx(p, 'x')}-${nx(q, 'y')}=${S}`, [
        [`${nx(p, 'x')}+${nx(q, 'y')}=${S}`, '負けると、下がるんだよね。たすと、上がり続けてしまうよ'],
        S !== 0 && [`${nx(p, 'x')}-${nx(q, 'y')}=${-S}`, `はじめより${S > 0 ? '上' : '下'}にいたよ。符号を見直そう`],
        [`x-y=${S}`, `1 回で動く段数を、かけわすれていないかな`],
      ]),
    });
    f.solve((v) => fig(5, v));
    const l = [name('回数', `${nd(x)}+${pd(y)}${d ? `+${d}` : ''}=${n}`), name('動いた段', `${p}×${pd(x)}-${q}×${pd(y)}=${S}`)];
    const okN = (z: Rat): boolean => z.d === 1 && z.n >= 0;
    const wf = whyFit('回数は、**0 以上の整数**でないとおかしい。', '解が $[7/2]$ や $-3$ になったら、計算が合っていても、答えにはできない。');
    if (!okN(x) || !okN(y)) {
      f.check(l, { ok: false, fig: fig(5, r), desc: `計算は合っている。でも、勝ち $${nd(x)}$ 回、負け $${nd(y)}$ 回は、おかしい`, why: wf });
      return f.none(`この数だと、${x.d !== 1 || y.d !== 1 ? '回数が整数にならない' : '回数が負の数になる'}`, { desc: '式の解が、いつも答えになるとはかぎらない', check: `全部勝つと ${p * (n - d)} 段上、全部負けると ${q * (n - d)} 段下。1 回の勝ちと負けが入れかわるごとに、${p + q} 段ずつ変わる。${Math.abs(S)} 段${S < 0 ? '下' : '上'}には、ちょうどとまれない。` });
    }
    f.check(l, { fig: fig(5, r), desc: '回数の合計も、いまいる段も、問題と合う', why: wf });
    f.answer(`勝ち **${x.n} 回**、負け **${y.n} 回**`, {
      desc: '$x$ は勝った回数、$y$ は負けた回数。単位をつけて答える',
      quiz: askAns(`勝ち ${x.n} 回、負け ${y.n} 回`, [
        x.n !== y.n && [`勝ち ${y.n} 回、負け ${x.n} 回`, '$x$ は、どちらの回数だったかな？'],
        d > 0 && [`勝ち ${x.n} 回、負け ${y.n + d} 回`, `あいこの ${d} 回は、負けには入れないよ`],
        [`勝ち ${p * x.n} 回、負け ${q * y.n} 回`, 'それは、動いた段数だよ'],
      ]),
    });
    return f.done(`べつの考え方：${d ? `あいこをのぞいた ${n - d} 回` : `${n} 回`}を全部勝ったとすると、${p}×${n - d}＝${p * (n - d)} 段上。1 回負けにかわるごとに ${p + q} 段下がるから、負けは $(${p * (n - d)}-${pd(S)})÷${p + q}=${y.n}$（回）。`);
  },
};

/* ---- rect ---- */

interface RectP {
  L: Rat;
  d: Rat;
  how: 'plus' | 'minus' | 'times';
}
export const rect: Word<RectP> = {
  kind: {
    k: 'rect',
    name: '長方形のたてとよこ',
    group: '数の問題',
    sub: 'まわりの長さと、2辺の関係',
    form: 'まわりの長さが {0} cm の長方形がある。\nたての長さは、よこの長さ{a} {1}',
    f: [
      { name: 'まわりの長さ', ops: '.', size: 's' },
      { name: 'たてとよこの関係の数', ops: '.', size: 's' },
    ],
    o: [{ name: 'たてとよこの関係', items: [{ v: 'plus', t: 'より長い（cm）' }, { v: 'minus', t: 'より短い（cm）' }, { v: 'times', t: 'の何倍' }] }],
    ex: [vals('rect', [40, 4], ['plus']), vals('rect', [48, 2], ['times']), vals('rect', [54, 5], ['minus'])],
    note: 'たてとよこの長さを求める',
  },
  make: (t) =>
    until(() => {
      const how = t.pick(['plus', 'minus', 'times'] as const),
        y = t.ri(4, 20),
        d = how === 'times' ? t.ri(2, 4) : t.ri(2, 9),
        x = how === 'plus' ? y + d : how === 'minus' ? y - d : y * d;
      return x >= 3 && x <= 36 && vals('rect', [2 * (x + y), d], [how]);
    }),
  read: (v) => {
    const how = rOpt(v, 0, ['plus', 'minus', 'times'] as const);
    return { L: rNum(v.f[0], 'まわりの長さ', { pos: true, max: 100000, noFrac: true }), d: rNum(v.f[1], 'たてとよこの関係の数', { pos: true, max: 10000, noFrac: true }), how };
  },
  text: (p) => `まわり${td(p.L)}cmの長方形、たてはよこ${p.how === 'times' ? `の${td(p.d)}倍` : `より${td(p.d)}cm${p.how === 'plus' ? '長い' : '短い'}`}`,
  ask: (p) => `まわりの長さが ${td(p.L)} cm の長方形がある。たての長さは、よこの長さ${p.how === 'times' ? `の ${td(p.d)} 倍` : `より ${td(p.d)} cm ${p.how === 'plus' ? '長い' : '短い'}`}。たてとよこの長さを求めよう。`,
  start: () => '長方形の、たてとよこの長さを求める',
  solve(p) {
    const { L, d, how } = p;
    const r = how === 'times' ? cramer(2, 2, L, 1, Q(-d.n, d.d), 0)! : cramer(2, 2, L, 1, -1, how === 'plus' ? d : Q(-d.n, d.d))!,
      { x, y } = r;
    const rhs = how === 'times' ? nx(d, 'y') : `y${how === 'plus' ? '+' : '-'}${nd(d)}`;
    const f = new Flow(new Simul(`2x+2y=${nd(L)}`, `x=${rhs}`));
    /* たてとよこの、本当の比。はじめから、長いほうが長く見えるようにする */
    const ratio = isPos(x) && isPos(y) ? Math.min(2.2, Math.max(0.3, num(x) / num(y))) : 0.6;
    const [W, H] = ratio >= 1 ? [118 / ratio, 118] : ratio > 0.62 ? [118 / ratio, 118] : [190, Math.max(56, 190 * ratio)];
    const fig = (k: number, v: Kn = {}): Scene => {
      const X = v.x && isPos(v.x) ? `${nd(v.x)} 'cm'` : k ? "x 'cm'" : '？',
        Y = v.y && isPos(v.y) ? `${nd(v.y)} 'cm'` : k ? "y 'cm'" : '？';
      const px: Pen = k ? 'a' : 'g',
        py: Pen = k ? 'c' : 'g';
      const left = (PW - W) / 2,
        top = 24 + (118 - H) / 2;
      const els: El[] = [boxAt('r', left, top, W, H, { pen: 'g', w: 1, fill: 0.08, line: false })];
      const T = 5;
      els.push(
        boxAt('rl', left - T, top, T, H, { pen: px, fill: 0.8, w: 1, ...(k === 2 ? { hot: true } : {}) }),
        boxAt('rr', left + W, top, T, H, { pen: px, fill: 0.8, w: 1, ...(k === 2 ? { hot: true } : {}) }),
        boxAt('rt', left, top - T, W, T, { pen: py, fill: 0.8, w: 1, ...(k === 2 ? { hot: true } : {}) }),
        boxAt('rb', left, top + H, W, T, { pen: py, fill: 0.8, w: 1, ...(k === 2 ? { hot: true } : {}) }),
        txt('tl', at(left - 10, top + H / 2), X, { size: 14, bold: true, pen: px, anchor: 'r' }),
        txt('tb', at(left + W / 2, top + H + 16), Y, { size: 14, bold: true, pen: py }),
        ...(k >= 2 ? [txt('tr', at(left + W + 10, top + H / 2), X, { size: 14, bold: true, pen: px, anchor: 'l' }), txt('tt', at(left + W / 2, top - 15), Y, { size: 14, bold: true, pen: py })] : []),
      );
      const h1 = k === 2 || v.on === 0,
        h2 = k === 3 || v.on === 1;
      els.push(
        txt('c1', at(PW / 2, 178), `"まわりの長さ "${nd(L)} 'cm'`, { size: 13.5, bold: true, pen: h1 ? 'b' : 'g', ...(h1 ? { hot: true } : {}) }),
        txt('c2', at(PW / 2, 198), how === 'times' ? `"たて = よこ" ×${nd(d)}` : `"たて = よこ" ${how === 'plus' ? '+' : '-'} ${nd(d)} 'cm'`, { size: 13.5, bold: true, pen: h2 ? 'b' : 'g', ...(h2 ? { hot: true } : {}) }),
      );
      return sheet(`まわりの長さが ${td(L)}cm の長方形${k ? `。たて ${v.x ? td(v.x) : 'x'}cm、よこ ${v.y ? td(v.y) : 'y'}cm` : ''}`, [() => ({ els, h: 208 })]);
    };
    f.draw({ fig: fig(0), desc: '長方形をかいて、分かっている関係を2つ書きこむ' });
    f.let('たての長さ', 'cm', 'よこの長さ', 'cm', {
      fig: fig(1),
      quiz: askXY('たての長さ と よこの長さ', [
        ['まわりの長さ と たての長さ', `まわりの長さは ${td(L)} cm と、もう分かっているよ`],
        ['長方形の面積 と よこの長さ', '面積のことは、問題に出てこないよ'],
      ]),
      why: whyTwo('たての長さ', 'よこの長さ', how === 'times' ? `2×${nx(d, 'x')}+2x=${nd(L)}` : `2(x${how === 'plus' ? '+' : '-'}${nd(d)})+2x=${nd(L)}`, 'よこだけを $x$ としても書ける。文字を2つ使うと、関係を1つずつ式にできる'),
    });
    f.eq(0, {
      fig: fig(2),
      desc: `長方形の辺は、たてが2本、よこが2本。ぐるっと1まわりで ${td(L)} cm`,
      quiz: askE('まわりの長さを表す式は、どれ？', `2x+2y=${nd(L)}`, [
        [`x+y=${nd(L)}`, 'たてとよこは、2本ずつあるよ。図のふちをなぞってみよう'],
        [`xy=${nd(L)}`, 'たて×よこ は、面積だよ'],
        [`2x+y=${nd(L)}`, 'よこも2本あるよ'],
      ]),
      why: why('なぜ、2x と 2y なの？', '長方形は、**向かいあう辺の長さが等しい**。たてが2本、よこが2本ある。', [{ fig: fig(2), note: '青い辺が2本で $2x$、緑の辺が2本で $2y$' }]),
    });
    /* 説明に使うよこの長さ。答えと同じ数にはしない */
    const eg = [10, 20].map((n) => (how === 'times' ? Q(n) : qadd(d, Q(n)))).find((n) => num(n) !== num(y))!;
    f.eq(1, {
      fig: fig(3),
      desc: how === 'times' ? `よこ $y$ cm の ${td(d)} 倍が、たて` : `よこ $y$ cm ${how === 'plus' ? 'に' : 'から'} ${td(d)} cm を${how === 'plus' ? 'たした' : 'ひいた'}長さが、たて`,
      quiz: askE('たてとよこの関係の式は、どれ？', `x=${rhs}`, how === 'times'
        ? [[`y=${nx(d, 'x')}`, '「よこの何倍」だから、もとになるのは、よこのほうだよ'], [`x=y+${nd(d)}`, '「倍」だから、かけ算だよ']]
        : [[`y=x${how === 'plus' ? '+' : '-'}${nd(d)}`, `長いのは、どちらの辺かな？ 図でくらべてみよう`], [`x=${nx(d, 'y')}`, '何 cm ちがうかの話だよ。何倍ではないね'], [`x+y=${nd(d)}`, 'ちがいを表す式にしよう']]),
      why: why('どちらを大きくすれば、いいの？', `文の「たては」が、式の左辺 $x$ になる。「よこの長さ${how === 'times' ? 'の何倍' : 'より'}」が、右辺になる。`, [{ lines: ctr(`x=${rhs}`), note: how === 'times' ? `たとえば、よこが ${nd(eg)} cm なら、たては $${nd(eg)}×${nd(d)}=${nd(qmul(eg, d))}$（cm）` : `たとえば、よこが ${nd(eg)} cm なら、たては $${nd(eg)}${how === 'plus' ? '+' : '-'}${nd(d)}=${nd(how === 'plus' ? qadd(eg, d) : qsub(eg, d))}$（cm）` }]),
    });
    f.solve((v) => fig(4, v));
    const l = [name('まわりの長さ', `2×${pd(x)}+2×${pd(y)}=${nd(L)}`), name('たて', how === 'times' ? `${pd(y)}×${nd(d)}=${nd(x)}` : `${nd(y)}${how === 'plus' ? '+' : '-'}${nd(d)}=${nd(x)}`)];
    if (!isPos(x) || !isPos(y)) {
      const z = isPos(x) ? 'よこ' : 'たて',
        w = isPos(x) ? y : x;
      f.check(l, { ok: false, fig: fig(4, r), desc: `計算は合っている。でも、${z}が $${nd(w)}$ cm の長方形はかけない`, why: fitPos('辺の長さ') });
      return f.none(`この数だと、${z}の長さが ${w.n ? '負の数になる' : '0 cm になってしまう'}`, { desc: '式の解が、いつも答えになるとはかぎらない', check: `たてとよこを合わせると $${nd(qmul(L, Q(1, 2)))}$ cm しかないので、${td(d)} cm のちがいはつくれない。` });
    }
    f.check(l, { fig: fig(4, r), desc: `どちらも 0 より大きい。まわりの長さも ${td(L)} cm で、問題と合う`, why: fitPos('辺の長さ') });
    f.answer(`たて **${td(x)} cm**${about(x, 'cm')}、よこ **${td(y)} cm**${about(y, 'cm')}`, {
      desc: '$x$ はたて、$y$ はよこ。単位をつけて答える',
      quiz: askAns(`たて $${nd(x)}$ cm、よこ $${nd(y)}$ cm`, [
        nd(x) !== nd(y) && [`たて $${nd(y)}$ cm、よこ $${nd(x)}$ cm`, '$x$ は、どちらの長さだったかな？'],
        [`たて $${nd(qmul(Q(2), x))}$ cm、よこ $${nd(qmul(Q(2), y))}$ cm`, 'それは、2本分の長さだよ'],
      ]),
    });
    return f.done(`たてとよこを1本ずつ合わせると、まわりの長さの半分。$${nd(x)}+${nd(y)}=${nd(qadd(x, y))}$ で、$${nd(L)}÷2=${nd(qmul(L, Q(1, 2)))}$ と合う。`);
  },
};

/* ---- share：配ると余る・足りない ---- */

const SHARE: Record<string, { w: string; u: string }> = { candy: { w: 'あめ', u: '個' }, paper: { w: '折り紙', u: '枚' }, pencil: { w: 'えんぴつ', u: '本' } };
interface ShareP {
  a: number;
  b: number;
  c: number;
  d: number;
  it: string;
}
const over = (n: number, u: string): string => (n > 0 ? `${n} ${u}余る` : n < 0 ? `${-n} ${u}足りない` : 'ちょうど配りきれる');
const xb = (a: number, b: number, v: string = 'x'): string => `${nx(a, v)}${b > 0 ? `+${b}` : b < 0 ? `${b}` : ''}`;
export const share: Word<ShareP> = {
  kind: {
    k: 'share',
    name: '配ると余る・足りない',
    group: '班分け・過不足',
    sub: '4個ずつだと余り、5個だと足りない',
    form: '{a}を何人かの子どもに配る。\n1人に {0} ずつ配ると {1} {b}。\n1人に {2} ずつ配ると {3} {c}',
    f: [
      { name: '1つめの1人分', ops: '', size: 's' },
      { name: '1つめの余り・不足', ops: '', size: 's' },
      { name: '2つめの1人分', ops: '', size: 's' },
      { name: '2つめの余り・不足', ops: '', size: 's' },
    ],
    o: [
      { name: '配るもの', items: [{ v: 'candy', t: 'あめ' }, { v: 'paper', t: '折り紙' }, { v: 'pencil', t: 'えんぴつ' }] },
      { name: '1つめは', items: [{ v: 'plus', t: '余る' }, { v: 'minus', t: '足りない' }] },
      { name: '2つめは', items: [{ v: 'minus', t: '足りない' }, { v: 'plus', t: '余る' }] },
    ],
    ex: [vals('share', [4, 6, 5, 3], ['candy', 'plus', 'minus']), vals('share', [3, 20, 5, 2], ['paper', 'plus', 'plus']), vals('share', [8, 13, 6, 5], ['pencil', 'minus', 'plus'])],
    note: '子どもの人数と、配るものの数を求める',
  },
  make: (t) =>
    until(() => {
      const x = t.ri(6, 24),
        a = t.ri(3, 7),
        c = a + t.pick([1, 1, 2, 3]),
        b = t.ri(1, 24),
        d = a * x + b - c * x;
      if (d === 0 || Math.abs(d) > 24 || d >= c * 5) return null;
      return vals('share', [a, b, c, Math.abs(d)], [t.pick(Object.keys(SHARE)), 'plus', d > 0 ? 'plus' : 'minus']);
    }),
  read: (v) => {
    const it = rOpt(v, 0, ['candy', 'paper', 'pencil'] as const),
      s = rOpt(v, 1, ['plus', 'minus'] as const),
      t = rOpt(v, 2, ['plus', 'minus'] as const);
    const [a, b, c, d] = v.f.map((x, i) => rInt(x, share.kind.f[i].name, { min: i % 2 ? 0 : 1, max: 9999 }));
    if (a === c) throw new UserError('1人分の数が同じだと、人数が決まりません。ちがう数にしてください');
    return { a, b: s === 'plus' ? b : -b, c, d: t === 'plus' ? d : -d, it };
  },
  text: (p) => `${SHARE[p.it].w}を${p.a}ずつ配ると${over(p.b, SHARE[p.it].u)}、${p.c}ずつだと${over(p.d, SHARE[p.it].u)}`.replace(/ /g, ''),
  ask: (p) => {
    const { w, u } = SHARE[p.it];
    return `${w}を何人かの子どもに配る。1人に ${p.a} ${u}ずつ配ると ${over(p.b, u)}。1人に ${p.c} ${u}ずつ配ると ${over(p.d, u)}。子どもの人数と、${w}の${u === '個' ? '個数' : u === '枚' ? '枚数' : '本数'}を求めよう。`;
  },
  start: (p) => `子どもの人数と、${SHARE[p.it].w}の数を求める`,
  solve(p) {
    const { a, b, c, d } = p,
      { w, u } = SHARE[p.it];
    const r = cramer(-a, 1, b, -c, 1, d)!,
      { x, y } = r;
    const f = new Flow(new Simul(`y=${xb(a, b)}`, `y=${xb(c, d)}`));
    const W = `${w}の数`;
    const fig = (k: number, v: Kn = {}): Scene => {
      const need = (m: number): string => (v.x && isNat(v.x) ? `${nd(qmul(Q(m), v.x))} ${u}` : `${nx(m, 'x')} ${u}`);
      return sheet(`1人に ${a}${u}ずつ配ると${over(b, u).replace(/ /g, '')}、${c}${u}ずつ配ると${over(d, u).replace(/ /g, '')}図${k ? `。人数は ${v.x ? td(v.x) : 'x'} 人、${W}は ${v.y ? td(v.y) : 'y'} ${u}` : ''}`, [
        (yy) => deal('d', [{ each: a, over: b, title: `1人に ${a}${u}ずつ` }, { each: c, over: d, title: `1人に ${c}${u}ずつ` }], { y: yy, unit: u, need: [k >= 2 ? need(a) : k ? `x "人分"` : '？"人分"', k >= 3 ? need(c) : k ? `x "人分"` : '？"人分"'], total: v.y && isNat(v.y) ? `${W} ${nd(v.y)}` : k ? `${W} "" #c{y}` : `${W} ？`, ...(v.x && v.y && isNat(v.x) ? { people: v.x.n } : {}), ...(k === 2 || k === 3 ? { hot: 'over' as const } : v.both ? { hot: 'total' as const } : {}) }),
      ]);
    };
    f.draw({ fig: fig(0), desc: '2通りの配り方を、上下にならべてかく。人数も、全部の数も、上下で同じ' });
    f.let('子どもの人数', '人', W, u, {
      fig: fig(1),
      quiz: askXY(`子どもの人数 と ${W}`, [
        [`1人分の数 と 余る数`, 'どちらも、もう分かっているよ'],
        [`1つめに配る数 と 2つめに配る数`, `配る数は、人数が分かれば計算できるよ。もとになる数を文字にしよう`],
      ]),
      why: why('なぜ、上と下で同じ x、y なの？', '配り方を変えても、**子どもの人数も、配るものの数も変わらない**から。', [{ text: `変わるのは、1人分の数と、余る（足りない）数だけ。だから、2つの式に同じ $x$、$y$ が使える。` }]),
    });
    const word = (m: number, z: number): string => (z > 0 ? `配った $${nx(m, 'x')}$ ${u}と、余りの ${z} ${u}を合わせると、全部の数 $y$` : z < 0 ? `$${nx(m, 'x')}$ ${u}要るのに ${-z} ${u}足りない。だから、持っているのは $${nx(m, 'x')}$ より ${-z} 少ない` : `$${nx(m, 'x')}$ ${u}で、ちょうど配りきれる`);
    const qzz = (m: number, z: number, o: number, oz: number): ReturnType<typeof askE> =>
      askE(`「${m} ${u}ずつ配ると ${over(z, u)}」の式は？`, `y=${xb(m, z)}`, [
        z !== 0 && [`y=${xb(m, -z)}`, z > 0 ? '余ったということは、持っている数のほうが多いよ。図で、点線の位置を見よう' : '足りないということは、持っている数のほうが少ないよ。図で、点線の位置を見よう'],
        z !== 0 && [`y=${m}(x${z > 0 ? `+${z}` : z})`, `${Math.abs(z)} は${u}の数だよ。人数にたし算・ひき算はできないね`],
        [`y=${xb(o, z === 0 ? oz : z)}`, `1人に配るのは ${m} ${u}だよ`],
      ]);
    /* 説明に使う人数。答えと同じ数にはしない */
    const E = x.n === 3 && x.d === 1 ? 4 : 3;
    const whyO = (m: number, z: number): ReturnType<typeof why> =>
      why(z > 0 ? 'なぜ、余りをたすの？' : z < 0 ? 'なぜ、足りない分をひくの？' : 'ちょうどのときは、どう書くの？', z > 0 ? `**全部の数 ＝ 配った数 ＋ 余り**だから。` : z < 0 ? `**全部の数 ＝ 要る数 − 足りない数**だから。` : '配った数と、全部の数が等しい。', [
        { fig: fig(2), note: z > 0 ? 'たての点線が、全部の数。配った所より、余りの分だけ右にある' : z < 0 ? 'たての点線が、全部の数。要る数より、足りない分だけ左にある' : 'たての点線が、全部の数' },
        { lines: ctr(`${E}×${m}${z > 0 ? `+${z}` : z < 0 ? `${z}` : ''}=${E * m + z}`), note: `たとえば子どもが ${E} 人なら、${E * m + z > 0 ? `全部で ${E * m + z} ${u}` : `計算すると ${E * m} に ${-z} 足りない`}` },
      ], '「余る」と「足りない」で、＋と−を逆にするのが、いちばん多いまちがい。');
    f.eq(0, { fig: fig(2), label: '1つめの配り方を式に', desc: word(a, b), quiz: qzz(a, b, c, d), why: whyO(a, b) });
    f.eq(1, { fig: fig(3), label: '2つめの配り方を式に', desc: word(c, d), quiz: qzz(c, d, a, b), ...(b > 0 !== d > 0 ? { why: { ...whyO(c, d), blocks: [{ fig: fig(3), note: d > 0 ? 'たての点線（全部の数）は、配った所より、余りの分だけ右にある' : d < 0 ? 'たての点線（全部の数）は、要る数より、足りない分だけ左にある' : 'ちょうど、点線の所まで配れる' }] } } : {}) });
    f.solve((v) => fig(4, v));
    const l = [ctr(`${a}×${pd(x)}${b > 0 ? `+${b}` : b < 0 ? `${b}` : ''}=${nd(y)}`), ctr(`${c}×${pd(x)}${d > 0 ? `+${d}` : d < 0 ? `${d}` : ''}=${nd(y)}`)];
    if (!isNat(x) || !isNat(y)) {
      f.check(l, { ok: false, fig: fig(4, r), desc: `計算は合っている。でも、子どもが $${nd(x)}$ 人、${w}が $${nd(y)}$ ${u}は、おかしい`, why: fitCount(`人数と、${W}`) });
      return f.none(`この数だと、${x.d !== 1 ? '人数が整数にならない' : x.n <= 0 ? '人数が自然数にならない' : `${W}が自然数にならない`}`, { desc: '式の解が、いつも答えになるとはかぎらない', check: `1人分を ${Math.abs(c - a)} ${u}変えると、全体では $${nd(Math.abs(b - d))}$ ${u}変わる。${x.d !== 1 ? 'これがわりきれないと、人数は整数にならない' : '多く配るほど、余りはへるはず。向きも見直そう'}。` });
    }
    f.check(l, { fig: fig(4, r), desc: `どちらの配り方でも、${W}は ${y.n} ${u}で同じになる`, why: fitCount(`人数と、${W}`) });
    f.answer(`子ども **${x.n} 人**、${w} **${y.n} ${u}**`, {
      desc: `$x$ は子どもの人数、$y$ は${W}`,
      quiz: askAns(`子ども ${x.n} 人、${w} ${y.n} ${u}`, [
        b !== 0 && [`子ども ${x.n} 人、${w} ${a * x.n} ${u}`, `${b > 0 ? '余った分' : '足りない分'}のことも、考えに入れよう`],
        [`子ども ${y.n} 人、${w} ${x.n} ${u}`, '$x$ は、どちらの数だったかな？'],
        [`子ども ${x.n} 人`, `${W}も、きかれているよ`],
      ]),
    });
    return f.done(`べつの考え方：1人分を ${Math.min(a, c)} ${u}から ${Math.max(a, c)} ${u}にふやすと、${b * d < 0 ? `余っていた ${Math.max(b, d)} ${u}がなくなって、さらに ${-Math.min(b, d)} ${u}足りなくなるので、全体では $${Math.max(b, d)}+${-Math.min(b, d)}=${Math.abs(b - d)}$` : `${b < 0 ? '足りない' : '余る'}数が ${Math.min(Math.abs(b), Math.abs(d))} ${u}から ${Math.max(Math.abs(b), Math.abs(d))} ${u}に変わるので、全体では $${Math.max(Math.abs(b), Math.abs(d))}-${Math.min(Math.abs(b), Math.abs(d))}=${Math.abs(b - d)}$`}（${u}）多く要る。${Math.abs(b - d)}÷${Math.abs(c - a)}＝${x.n} で、人数と合う。`);
  },
};

/* ---- seat：長いす ---- */

interface SeatP {
  a: number;
  b: number;
  c: number;
  e: number;
  k: number;
}
/** いすを1脚ずつ、箱でかく。中の丸がすわっている人。人が多いときは数字だけ */
function benches(id: string, y: number, each: number, o: { title: string; out?: number; last?: number; empty?: number; brace: string; hot: boolean; pen: Pen; full?: string }): Block {
  const els: El[] = [txt(`${id}-n`, at(0, y + 8), o.title, { size: 13, bold: true, anchor: 'l', enter: 'none', ...(o.hot ? { pen: 'b' as Pen } : {}) })];
  const top = y + 20,
    h = 28;
  const emp = o.empty ?? 0,
    showE = Math.min(emp, 2);
  const tail = o.last !== undefined ? 1 + showE : 1;
  const outW = o.out ? Math.min(58, 14 + wOf(`+${o.out}人`, 13)) : 0;
  const bw = Math.min(56, (PW - outW - 22) / (2 + tail) - 4);
  let x = 0;
  const box = (key: string, n: number, pen: Pen, dash = false): void => {
    els.push(boxAt(`${id}-${key}`, x + 1, top, bw, h, { pen, fill: dash ? 0.04 : 0.14, w: 1.7, ...(dash ? { dash: true } : {}) }));
    const d = Math.min(8, (bw - 6) / Math.max(1, each));
    if (each <= 7) for (let i = 0; i < each; i++) els.push(dotp(`${id}-${key}-${i}`, at(x + 1 + bw / 2 + (i - (each - 1) / 2) * d, top + h / 2), { r: Math.min(3.4, d * 0.42), pen: i < n ? pen : 'g', ...(i < n ? {} : { hollow: true, o: 0.6 }) }));
    else els.push(txt(`${id}-${key}t`, at(x + 1 + bw / 2, top + h / 2), n ? `${n}"人"` : '"0人"', { size: 13, bold: true }));
    x += bw + 4;
  };
  box('0', each, o.pen);
  box('1', each, o.pen);
  els.push(txt(`${id}-e`, at(x + 9, top + h / 2), '…', { size: 17, bold: true, pen: o.pen }));
  x += 20;
  if (o.last === undefined) box('z', each, o.pen);
  else {
    box('z', o.last, 'b');
    for (let i = 0; i < showE; i++) box(`y${i}`, 0, 'e', true);
  }
  if (o.out) els.push(txt(`${id}-o`, at(x + 4, top + h / 2), `+${o.out}"人"`, { size: 14, bold: true, pen: 'e', anchor: 'l', ...(o.hot ? { hot: true } : {}) }));
  els.push(txt(`${id}-b`, at(0, top + h + 13), o.brace, { size: 13, bold: true, anchor: 'l', pen: o.hot ? 'b' : 'g' }));
  return { els, h: top + h + 24 };
}
export const seat: Word<SeatP> = {
  kind: {
    k: 'seat',
    name: '長いすにすわる',
    group: '班分け・過不足',
    sub: 'すわれない人・余るいす',
    form: '長いすに生徒がすわる。\n1脚に {0} 人ずつだと {1} 人がすわれない。\n1脚に {2} 人ずつだと、最後の1脚は {3} 人で、\nだれもすわらないいすが {4} 脚できる',
    f: [
      { name: '1つめの1脚の人数', ops: '', size: 's' },
      { name: 'すわれない人数', ops: '', size: 's' },
      { name: '2つめの1脚の人数', ops: '', size: 's' },
      { name: '最後の1脚の人数', ops: '', size: 's' },
      { name: 'だれもすわらないいすの数', ops: '', size: 's' },
    ],
    ex: [vals('seat', [4, 10, 5, 3, 2]), vals('seat', [5, 12, 6, 3, 0]), vals('seat', [3, 14, 5, 2, 1])],
    note: '長いすの数と、生徒の人数を求める',
  },
  make: (t) =>
    until(() => {
      const x = t.ri(8, 34),
        a = t.ri(3, 6),
        c = a + t.ri(1, 2),
        b = t.ri(4, 30),
        y = a * x + b,
        used = Math.ceil(y / c),
        k = x - used;
      /* 最後の1脚もいっぱいになる数は、「最後は◯人」と書くと、かえって分かりにくいので出さない */
      return y % c !== 0 && k >= 0 && k <= 4 && vals('seat', [a, b, c, y - c * (used - 1), k]);
    }),
  read: (v) => {
    const [a, b, c, e, k] = v.f.map((x, i) => rInt(x, seat.kind.f[i].name, { min: i === 1 || i === 4 ? 0 : 1, max: 999 }));
    if (e > c) throw new UserError(`最後の1脚の人数は、1脚にすわる ${c} 人までにしてください`);
    if (c <= a) throw new UserError('2つめの1脚の人数は、1つめより多くしてください');
    return { a, b, c, e, k };
  },
  text: (p) => `長いすに${p.a}人ずつだと${p.b}人すわれず、${p.c}人ずつだと最後は${p.e}人で${p.k}脚余る`,
  ask: (p) => `何脚かの長いすに、生徒がすわる。1脚に ${p.a} 人ずつすわると、${p.b ? `${p.b} 人がすわれない` : 'ちょうど全員がすわれる'}。1脚に ${p.c} 人ずつすわると、最後の1脚は ${p.e} 人になり、${p.k ? `だれもすわらない長いすが ${p.k} 脚できる` : 'いすは全部使う'}。長いすの数と、生徒の人数を求めよう。`,
  start: () => '長いすの数と、生徒の人数を求める',
  solve(p) {
    const { a, b, c, e, k } = p,
      m = k + 1;
    const r = cramer(-a, 1, b, -c, 1, e - c * m)!,
      { x, y } = r;
    /* 説明に使ういすの数。答えと同じ数にはしない */
    const E0 = Math.max(10, m + 5),
      E = num(x) === E0 ? E0 + 2 : E0;
    const f = new Flow(new Simul(`y=${xb(a, b)}`, `y=${c}(x-${m})+${e}`));
    const fig = (n: number, v: Kn = {}): Scene => {
      const X = v.x ? nd(v.x) : 'x',
        h1 = n === 2 || v.on === 0 || !!v.both,
        h2 = n === 4 || v.on === 1 || !!v.both;
      return sheet(`1脚に ${a}人ずつの図と、${c}人ずつの図${n ? `。長いすは ${v.x ? td(v.x) : 'x'} 脚、生徒は ${v.y ? td(v.y) : 'y'} 人` : ''}`, [
        (yy) => benches('p', yy, a, { title: `1脚に ${a}人ずつ`, out: b, pen: n ? 'a' : 'g', hot: h1, brace: n >= 2 ? (v.x ? `"すわれた人 "${nd(qmul(Q(a), v.x))}" 人"` : `"すわれた人 "${nx(a, 'x')}" 人"`) : n ? '"いすは全部で "x" 脚"' : 'いすは全部で ？脚' }),
        (yy) => benches('q', yy, c, { title: `1脚に ${c}人ずつ`, last: e, empty: k, pen: n ? 'a' : 'g', hot: h2, brace: n >= 3 ? `"${c}人すわったいす "${v.x ? nd(qsub(v.x, Q(m))) : `(x-${m})`}" 脚、最後の1脚は "${e}" 人"` : `"最後の1脚は "${e}" 人、だれもいないいす "${k}" 脚"` }),
        (yy) => ({ els: [txt('y', at(PW / 2, yy + (v.y && isFrac(v.y) ? 16 : 8)), `"生徒の人数 "${v.y ? nd(v.y) : n ? 'y' : '？'}" 人（上も下も同じ）"`, { size: 14, bold: true, pen: n ? 'c' : 'g' })], h: yy + (v.y && isFrac(v.y) ? 34 : 18) }),
        ...(v.x ? [(yy: number): Block => ({ els: [txt('x', at(PW / 2, yy + 6), `"長いす "${X}" 脚"`, { size: 14, bold: true, pen: 'a' })], h: yy + 15 })] : [(yy: number): Block => ({ els: [], h: yy + 15 })]),
      ], { gap: 6 });
    };
    f.draw({ fig: fig(0), desc: 'すわり方を、上下にならべてかく。いすの数も、生徒の人数も、上下で同じ' });
    f.let('長いすの数', '脚', '生徒の人数', '人', {
      fig: fig(1),
      quiz: askXY('長いすの数 と 生徒の人数', [
        ['すわれない人数 と 余るいすの数', 'どちらも、問題に書いてあるよ'],
        ['1つめにすわれた人数 と 2つめにすわれた人数', 'いすの数が分かれば、計算できるよ'],
      ]),
      why: why('なぜ、上と下で同じ x、y なの？', 'すわり方を変えても、**いすの数も、生徒の人数も変わらない**から。', [{ text: '変わるのは、1脚の人数と、すわれない人・余るいすの数だけ。' }]),
    });
    f.eq(0, {
      fig: fig(2),
      label: '1つめのすわり方を式に',
      desc: b ? `すわれた人が $${nx(a, 'x')}$ 人、すわれない人が ${b} 人。合わせて $y$ 人` : `$${nx(a, 'x')}$ 人で、ちょうど全員`,
      quiz: askE(`1脚に ${a} 人ずつのときの式は、どれ？`, `y=${xb(a, b)}`, [
        b > 0 && [`y=${xb(a, -b)}`, `すわれない ${b} 人も、生徒だよ。人数に入れよう`],
        b > 0 && [`y=${nx(a, 'x')}`, `すわれなかった人を、わすれていないかな`],
        [`y=${xb(c, b)}`, `1つめは、1脚に ${a} 人ずつだよ`],
        [`x=${xb(a, b, 'y')}`, '$x$ は、いすの数だよ'],
      ]),
      why: why('なぜ、すわれない人をたすの？', '**生徒の人数 ＝ すわれた人 ＋ すわれない人**だから。', [{ lines: ctr(`${a}×${E}${b ? `+${b}` : ''}=${E * a + b}`), note: `たとえば、いすが ${E} 脚なら、生徒は ${E * a + b} 人` }]),
    });
    f.put(name(`${c}人すわったいす`, `x-${m} "脚"`), {
      label: 'いっぱいのいすを数える',
      goal: `${c}人ずつすわったいすの数を、x で表す`,
      desc: `全部で $x$ 脚。${k ? `だれもいない ${k} 脚と、` : ''}最後の1脚をのぞくので、$x-${m}$ 脚`,
      fig: fig(3),
      quiz: askE(`${c} 人すわっているいすは、何脚？`, `x-${m}`, [
        k > 0 && [`x-${k}`, `最後の1脚は ${e} 人だよ。別に数えよう`],
        ['x', k ? 'だれもすわらないいすと、最後の1脚があるよ' : `最後の1脚は ${e} 人だよ。別に数えよう`],
        [`x+${m}`, 'いすの数は、全部の $x$ 脚より多くはならないよ'],
      ]),
      why: why(`なぜ、${m} 脚をひくの？`, k ? `${c} 人すわっていないいすが、**だれもいない ${k} 脚**と**最後の1脚**で、合わせて ${m} 脚あるから。` : `**最後の1脚**だけは、${e} 人と分けて数えるから。`, [{ fig: fig(3), note: `右のほうの ${m} 脚が、ほかとちがう` }], '最後の1脚をわすれやすい。図で、右から数えてみよう。'),
    });
    f.eq(1, {
      fig: fig(4),
      label: '2つめのすわり方を式に',
      desc: `${c} 人ずつの $(x-${m})$ 脚と、最後の1脚の ${e} 人。合わせて $y$ 人`,
      quiz: askE(`1脚に ${c} 人ずつのときの式は、どれ？`, `y=${c}(x-${m})+${e}`, [
        [`y=${c}(x-${m})`, `最後の1脚の ${e} 人も、生徒だよ`],
        [`y=${nx(c, 'x')}-${m}+${e}`, `${m} は、いすの数。人数からは、ひけないよ`],
        [`y=${c}(x-${m})-${e}`, `最後の1脚の ${e} 人は、すわれている人だよ`],
      ]),
      why: why('なぜ、2つに分けてたすの？', `いっぱいのいすと、最後の1脚では、**すわっている人数がちがう**から。`, [{ lines: ctr(`${c}×(${E}-${m})+${e}=${c * (E - m) + e}`), note: `たとえば、いすが ${E} 脚なら、生徒は ${c * (E - m) + e} 人` }]),
    });
    f.solve((v) => fig(5, v));
    const l = [ctr(`${a}×${pd(x)}${b ? `+${b}` : ''}=${nd(y)}`), ctr(`${c}×(${nd(x)}-${m})+${e}=${nd(y)}`)];
    if (!isNat(x) || !isNat(y) || x.n < m) {
      const bad = x.d !== 1 ? '長いすの数が整数にならない' : x.n <= 0 ? '長いすの数が自然数にならない' : '余るいすのほうが、全部のいすより多くなる';
      f.check(l, { ok: false, fig: fig(5, r), desc: `計算は合っている。でも、長いすが $${nd(x)}$ 脚は、おかしい`, why: fitCount('いすの数と人数') });
      return f.none(`この数だと、${bad}`, { desc: '式の解が、いつも答えになるとはかぎらない', check: `いすの数は、$(${b}+${c * m}-${e})÷(${c}-${a})$ で出る。これが自然数になる数でないといけない。` });
    }
    f.check(l, { fig: fig(5, r), desc: `どちらのすわり方でも、生徒は ${y.n} 人で同じになる`, why: fitCount('いすの数と人数') });
    f.answer(`長いす **${x.n} 脚**、生徒 **${y.n} 人**`, {
      desc: '$x$ は長いすの数、$y$ は生徒の人数',
      quiz: askAns(`長いす ${x.n} 脚、生徒 ${y.n} 人`, [
        [`長いす ${x.n - m} 脚、生徒 ${y.n} 人`, `それは、${c} 人すわったいすだけの数だよ`],
        b > 0 && [`長いす ${x.n} 脚、生徒 ${a * x.n} 人`, 'すわれなかった人も、生徒だよ'],
        [`長いす ${x.n} 脚`, '生徒の人数も、きかれているよ'],
      ]),
    });
    const used = Math.ceil(y.n / c);
    return f.done(`${y.n} 人を ${c} 人ずつにすると、${y.n}÷${c} で、使ういすは ${used} 脚。${x.n}−${used}＝${x.n - used} で、だれもすわらないいすの数 ${k} と合う。`);
  },
};
