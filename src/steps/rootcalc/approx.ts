/* √の値を使う型（apv）：√3＝1.732 のとき、√12 や 6/√3 の値を求める。教科書・ワークの定番。
 * 「√3 だけが残る形にしてから、値を入れる」の2つに分けて見せる。√の計算は、共通部品 src/kit/roots.ts。 */
import { Q, qabs, qadd, qmul, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { chooseVal } from '../../kit/value.ts';
import { steps, why } from '../../kit/build.ts';
import { calc as next, ctr, eq } from '../../kit/line.ts';
import { RootCalc, surdMx } from '../../kit/roots.ts';
import type { Tools } from '../../kit/rng.ts';
import type { Why } from '../../kit/theme.ts';
import { nodesStr, rExpr, rInt, rNum, vals } from '../../kit/vals.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { rMx, rnum, simpRoot, type RT, type Rad } from '../../math/radical.ts';
import type { Part } from './part.ts';

interface Apv {
  /** √の中の数 */
  n: number;
  /** √n の値（打ったとおり） */
  s: string;
  q: Rat;
  /** 求める式 */
  e: string;
  v: Rad;
}

/** 小数の書き方。ぴったり書けないとき（1.732÷7 など）は null */
function exact(q: Rat): string | null {
  for (let k = 0; k <= 6; k++) if ((Math.abs(q.n) * 10 ** k) % q.d === 0) return ((q.n < 0 ? -1 : 1) * ((Math.abs(q.n) * 10 ** k) / q.d) / 10 ** k).toFixed(k);
  return null;
}
/** 書けないときは、小数第3位まで */
const dec = (q: Rat): string => exact(q) ?? (q.n / q.d).toFixed(3);

/** 1つの項に、√の値を入れた記法。2√3 → 2×1.732、√3/6 → 1.732/6 */
function putTerm(t: RT, p: Apv, lead: boolean): string {
  const a = qabs(t.c),
    s = t.c.n < 0 ? '-' : lead ? '' : '+';
  if (t.n === 1) return s + (a.d === 1 ? String(a.n) : `[${a.n}/${a.d}]`);
  const top = a.n === 1 ? p.s : `${a.n}×${p.s}`;
  return s + (a.d === 1 ? top : `[${top}/${a.d}]`);
}
/** 項の値。小数で書く */
const termQ = (t: RT, p: Apv): Rat => (t.n === 1 ? t.c : qmul(t.c, p.q));

const whyShape = (p: Apv, form: string): Why =>
  p.e.includes('/')
    ? why('なぜ、先に形を変えるの？', `分母に√があるまま値を入れると、**わる数が ${p.s}** の、たいへんなわり算になる。先に有理化しておくと、計算がずっと楽。`, [{ lines: [ctr(p.e), ctr(form)], note: `下の形なら、$${p.s}$ でわらなくてすむ` }])
    : why('なぜ、先に形を変えるの？', `分かっているのは $√{${p.n}}$ の値だけ。だから、式を **$√{${p.n}}$ が出てくる形**に書きかえる。`, [{ lines: [ctr(`${p.e}=${form}`)], note: '大きさは同じで、書き方だけがちがう数' }], `√の中の数が2倍でも、値は2倍にならない。$√{${p.n}}$ の値から、√の中の数だけを見て決めないようにしよう。`);

export const apv: Part<Apv> = {
  kind: {
    k: 'apv',
    name: '√の値を使う',
    group: '式の値・方程式',
    sub: '√3＝1.732 から √12 の値を出す',
    form: '√{0} ＝ {1} のとき、\n{2}\nの値を求める',
    f: [
      { name: '√の中の数', ops: '', size: 's' },
      { name: '√の値', ops: '.', size: 'm' },
      { name: '求める式', keys: ['root', 'frac', 'paren', 'sq'], size: 'l' },
    ],
    ex: [vals('apv', ['3', '1.732', '√{12}']), vals('apv', ['2', '1.414', '[1/√2]']), vals('apv', ['5', '2.236', '√{45}+√{20}']), vals('apv', ['3', '1.732', '√{0.03}']), vals('apv', ['2', '1.414', '√{50}-[6/√2]'])],
    note: '小数点を動かすだけの問題（√300 など）も、ここで解ける',
  },
  make(t: Tools, lv: number) {
    const [n, s] = t.pick([
      [2, '1.414'],
      [2, '1.41'],
      [3, '1.732'],
      [3, '1.73'],
      [5, '2.236'],
      [5, '2.24'],
      [6, '2.449'],
    ] as const);
    const r = (k: number): string => `√{${k * k * n}}`;
    if (lv <= 2) {
      const f = t.rng();
      /* 分母の数は、答えが割りきれるものだけ（6/√3 → 2√3、1/√2 → √2/2、1/√5 → √5/5） */
      if (f < 0.45) return vals('apv', [String(n), s, r(t.pick(n < 6 ? [2, 3, 4, 5, 10] : [2, 3, 10]))]);
      if (f < 0.9) return vals('apv', [String(n), s, `[${t.pick([1, 2, 3, 4].map((k) => k * n).concat(n === 2 || n === 5 ? [1, 3] : []))}/√{${n}}]`]);
      return vals('apv', [String(n), s, `√{0.0${n}}`]);
    }
    const [a, b] = t.shuffle([2, 3, 4, 5]);
    return vals('apv', [String(n), s, t.chance(0.6) ? `${r(Math.max(a, b))}${t.pick(['+', '-'])}${r(Math.min(a, b))}` : `${r(a)}+[${t.pick([1, 2, 3]) * n}/√{${n}}]`]);
  },
  read(v) {
    const n = rInt(v.f[0], '√の中の数', { min: 2, max: 200 }),
      q = rNum(v.f[1], '√の値', { pos: true, max: 20 }),
      s = nodesStr(v.f[1]);
    const { k, m } = simpRoot(n);
    if (m === 1) throw new UserError(`√${n} は、ちょうど ${k} です。√2 や √3 のように、√がはずれない数を入れてください`);
    if (k > 1) throw new UserError(`√${n} は ${plain(surdMx(k, m))} と簡単にできます。√${m} のように、簡単にした√の中の数と、その値を入れてください`);
    if (!/^\d+(\.\d{1,4})?$/.test(s)) throw new UserError('√の値は、1.732 のような、小数第4位までの小数で入れてください');
    if (Math.abs(q.n / q.d - Math.sqrt(n)) > 0.06) throw new UserError(`√${n} の値は、約 ${Math.sqrt(n).toFixed(3)} です。入れた値を見直してください`);
    const e = nodesStr(v.f[2]);
    rExpr(v.f[2], '求める式', { root: true });
    if (!e.includes('√')) throw new UserError('求める式には、√12 や 6/√3 のような、√の入った式を入れてください');
    if (mWidth(mx(e)) > 16) throw new UserError('求める式が長すぎます。2つに分けて入れてください');
    const b = steps(),
      c = new RootCalc(b, e, {});
    b.start(c.line(true));
    const w = c.run();
    const other = w.find((t) => t.n !== 1 && t.n !== n);
    if (other) throw new UserError(`求める式を簡単にすると、√${other.n} が残ります。√${n} の値だけでは求められないので、√${other.n} の値がひつようです`);
    if (!w.some((t) => t.n === n)) throw new UserError('求める式を計算すると、√が消えて、ちょうどの数になります。「√をふくむ式」で計算してみてください');
    if (w.some((t) => Math.abs(t.c.n) > 1000 || t.c.d > 1000) || b.done({ answer: '' }).S.length > 22) throw new UserError('求める式の数が大きすぎます。もう少し短い式・小さい数にしてください');
    return { n, s, q, e, v: w };
  },
  text: (p) => `√${p.n}＝${p.s} のときの ${plain(p.e)} の値`,
  ask: (p) => ({ text: `$√{${p.n}}=${p.s}$ として、次の値を求める。`, lines: [ctr(p.e)] }),
  start: (p) => `√${p.n} だけが残る形にして、値を入れる`,
  solve(p) {
    const b = steps(),
      c = new RootCalc(b, p.e, { quiz: true, fig: true }),
      fig = c.fig(),
      form = rMx(p.v);
    const ready = c.answer === form && plain(p.e) === plain(form);
    b.start(c.line(true), {
      label: '問題の式',
      desc: ready ? `もう、$√{${p.n}}$ だけの形になっている。すぐに値を入れられる` : `分かっているのは、$√{${p.n}}=${p.s}$ だけ。$√{${p.n}}$ が出てくる形に変えよう`,
      goal: ready ? `√${p.n} の所に、値を入れる` : `√${p.n} だけが残る形に変える`,
      ...(ready ? {} : { why: whyShape(p, form) }),
      ...(fig ? { fig } : {}),
    });
    c.run();
    /* 値を入れる */
    const put = p.v.map((t, i) => putTerm(t, p, i === 0)).join(''),
      rt = p.v.find((t) => t.n === p.n)!,
      k = qabs(rt.c),
      one = p.v.length === 1;
    const swap = (f: string): string => `$${p.v.map((t, i) => (t === rt ? `${t.c.n < 0 ? '-' : i ? '+' : ''}${f}` : putTerm(t, p, i === 0))).join('')}$`;
    b.add(next(put), {
      label: '√の値を入れる',
      goal: `√${p.n} の所に、${p.s} を入れる`,
      desc: `$√{${p.n}}$ の所を $${p.s}$ に変える${k.n > 1 ? `。$${surdMx(k.n, p.n)}$ は $${k.n}×√{${p.n}}$ のこと` : ''}`,
      why: why(`$√{${p.n}}$ の所に、数を入れていいの？`, `$√{${p.n}}$ は、$${p.s}$ くらいの**1つの数**。文字に数を代入するのと同じように、入れかえられる。`, [{ lines: [ctr(`√{${p.n}}=${Math.sqrt(p.n).toFixed(5)}"…"`)], note: `本当は、小数がどこまでも続く。この問題では $${p.s}$ と決めて計算する` }], k.n > 1 ? `$${surdMx(k.n, p.n)}$ は、かけ算の × をはぶいた形。$${k.n}+${p.s}$ ではないよ。` : undefined),
      quiz: chooseVal(`$√{${p.n}}=${p.s}$ を入れると、どれ？`, `$${put}$`, [
        k.n > 1 && [swap(k.d === 1 ? `${k.n}+${p.s}` : `[${k.n}+${p.s}/${k.d}]`), `$${surdMx(k.n, p.n)}$ の、$${k.n}$ と $√{${p.n}}$ の間には、何がはぶかれている？`],
        k.d > 1 && [swap(k.n === 1 ? p.s : `${k.n}×${p.s}`), '分母の数も、わすれずに書こう'],
        [swap(k.n === 1 && k.d === 1 ? String(p.n) : k.d === 1 ? `${k.n}×${p.n}` : `[${k.n === 1 ? '' : `${k.n}×`}${p.n}/${k.d}]`), `$${p.n}$ は√の中の数。√ごと、$${p.s}$ に入れかえるよ`],
      ]),
    });
    /* 計算する */
    const total = p.v.reduce((s, t) => qadd(s, termQ(t, p)), Q(0)),
      ans = dec(total),
      rough = exact(total) === null;
    if (put !== ans) {
      let now = put;
      b.group({ label: '小数の計算をする', goal: 'かけ算・わり算を先にして、1つの数にする', desc: `$${put}$ を計算する` });
      const slip = (q: Rat): string => `$${dec(q)}$`;
      b.ask(
        chooseVal('計算すると、いくつ？', `$${ans}$`, [
          [slip(qmul(total, Q(1, 10))), '小数点の場所を、たしかめよう。だいたいの大きさは？'],
          !one && [slip(qadd(total, qmul(termQ(rt, p), Q(-2)))), '＋ と − を、たしかめよう'],
          k.d > 1 && [slip(qmul(total, Q(k.d))), '分母でわるのを、わすれていないかな'],
          k.n > 1 && one && [slip(qadd(total, qmul(p.q, Q(-1, k.d)))), `$${p.s}$ を何倍するのか、式をもう一度見よう`],
          [slip(qmul(total, Q(10))), '小数点の場所を、たしかめよう。だいたいの大きさは？'],
        ]),
      );
      /* 分子のかけ算だけ先に（2×1.732/3 → 3.464/3） */
      if (k.n > 1 && k.d > 1) {
        const top = dec(qmul(p.q, Q(k.n)));
        now = p.v.map((t, i) => (t === rt ? `${t.c.n < 0 ? '-' : i ? '+' : ''}[${top}/${k.d}]` : putTerm(t, p, i === 0))).join('');
        b.step(next(now), { label: '分子を計算する', desc: `$${k.n}×${p.s}=${top}$` });
      }
      if (!one && (k.n > 1 || k.d > 1)) {
        const part = qmul(p.q, k);
        now = p.v.map((t, i) => (t === rt ? `${t.c.n < 0 ? '-' : i ? '+' : ''}${dec(part)}` : putTerm(t, p, i === 0))).join('');
        if (exact(part) !== null) b.step(next(now), { label: '√の項を計算する', desc: 'たし算・ひき算は、あとまわし。かけ算・わり算が先' });
      }
      /* わりきれないときは ＝ ではなく ≒ でつなぐ */
      b.step(rough ? eq(put, ans, '≒') : next(ans), { label: '計算する', desc: rough ? 'わりきれないので、小数第4位を四捨五入した' : one && k.d > 1 ? `$${dec(qmul(p.q, Q(k.n)))}÷${k.d}=${dec(qabs(total))}$` : `計算すると $${ans}$` });
    }
    /* たしかめ：1つの項だけなら2乗してくらべる。いくつもあるときは、もっとくわしい√の値でくらべる */
    const val = total.n / total.d,
      sq = qmul(p.v[0].c, qmul(p.v[0].c, Q(p.n)));
    const check = one
      ? `2乗して、たしかめよう。$${plain(p.e) === plain(form) ? form : `${p.e}=${form}`}$ を2乗すると ${exact(sq) ? '' : '約 '}$${dec(sq)}$。\n$${val < 0 ? `(${ans})` : ans}^2≒${(val * val).toFixed(4)}$ で、とても近い！`
      : `もっとくわしい $√{${p.n}}=${Math.sqrt(p.n).toFixed(5)}"…"$ で計算すると、約 $${rnum(p.v).toFixed(3)}$。\n$${ans}$ と、とても近い！`;
    return b.done({ answer: rough ? `約 $${ans}$` : `$${ans}$`, check, doneGoal: '√の値が、小数で分かった！' });
  },
};
