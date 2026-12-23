/* 解き方（その2）：約数・最大公約数と最小公倍数・2乗にする数・1からnまでの積。画面には依存しない。 */
import { choose as choose0, steps, type Builder } from '../../kit/build.ts';
import { calc0, ctr, eq, say, type Line } from '../../kit/line.ts';
import type { KitSolution, Quiz } from '../../kit/theme.ts';
import type { Scene } from '../../figure/scene.ts';
import { alignFig, group, pairFig, rungFig, treeFig, type Rung } from './figs.ts';
import { choiceFig, gridFig, pairsFig, stackFig } from './figs2.ts';
import { andMx, divisors, expOf, facMx, factor, flat, gcdAll, lcmAll, listMx, pensFor, primesOf, product, sameNum, type Fac, type Pens } from './num.ts';
import { facNg, factorSteps } from './s-basic.ts';
import { whyCheck, whyHalf, whyLeast, whyRung, whyStack, whySum } from './whys2.ts';
import { whyChoose, whyCount, whyEven, whyGcd, whyLadder, whyLcm, whyLoose, whyPairs, whyPrime } from './whys.ts';

type Ng = [string, string];
type NgList = Parameters<typeof choose0>[2];
/** まちがいの選択肢から、答えの数が同じになるものを除く */
const choose = (q: string, ok: string, ng: NgList, good?: string): Quiz[] => choose0(q, ok, ng, good, sameNum);

/* ---- 約数 ---- */

const powers = ([p, e]: readonly [number, number]): number[] => Array.from({ length: e + 1 }, (_, k) => p ** k);
const manyLine = (a: readonly number[], per: number = a[a.length - 1] >= 10000 ? 6 : 8): Line[] => {
  const out: Line[] = [];
  for (let i = 0; i < a.length; i += per) out.push(ctr(a.slice(i, i + per).join('"、"')));
  return out;
};
/** 表にするときの、たての素数と、よこの素数の組 */
export function split(f: Fac): { side: readonly [number, number]; rest: Fac } {
  const side = [...f].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0];
  return { side, rest: f.filter((x) => x !== side) };
}

export function solveDivs(n: number, what: 'all' | 'cnt'): KitSolution {
  const f = factor(n),
    ds = divisors(n),
    pens = pensFor(f.map((x) => x[0]));
  const b = steps();
  const goal = what === 'all' ? `${n} の約数を ぜんぶ見つける` : `${n} の約数の個数を求める`;
  if (n === 1) {
    b.start(ctr('1'), { label: '問題の数', desc: '$1$ をわりきる自然数を考える', goal, fig: pairsFig(1, [1]) });
    b.add(ctr('1=1×1'), { label: '約数を書き出す', goal: '1 をわりきる数をさがす', desc: '$1$ をわりきる自然数は、$1$ だけ', why: whyPairs(1), quiz: choose('$1$ の約数は？', '$1$ だけ', [['$1$ と $2$', '$1÷2$ は、わりきれないよ'], ['1つもない', '$1÷1=1$ で、わりきれるよ']]) });
    return b.done({ answer: what === 'all' ? '$1$' : '$1$ こ', check: '$1$ は、約数が1つしかない、ただ1つの自然数。だから素数ではない。', doneGoal: '約数が見つかった！' });
  }
  b.start(ctr(`${n}`), { label: '問題の数', desc: `$${n}$ をわりきる数が約数。素因数の組み合わせで、もれなく作る`, goal, fig: treeFig(n, flat(f), 0, pens) });
  factorSteps(b, n, pens, { goal: '約数のもとになる、素数を見つける' });
  const cnt = f.map((x) => x[1] + 1),
    total = product(cnt);
  const [p0, e0] = [...f].sort((x, y) => y[1] - x[1])[0];
  b.group({
    label: '素数のえらび方',
    goal: '素数ごとに、何枚使えるかを考える',
    desc: `1枚も使わない（$1$）もえらべる。だから、えらび方は**指数より1つ多い**`,
    quiz: choose(`$${p0}$ を使う枚数は、何とおり？`, `$${e0 + 1}$ とおり`, [
      [`$${e0}$ とおり`, `「1枚も使わない」も、えらび方の1つだよ`],
      [`$${e0 + 2}$ とおり`, `$0$ 枚から $${e0}$ 枚まで、指を折って数えてみよう`],
      [`$${p0 * e0}$ とおり`, `$${p0}$ のカードは $${e0}$ 枚あるよ。何枚使うかを考えよう`],
    ]),
  });
  f.forEach(([p, e], i) => {
    const v = powers([p, e]);
    b.step(ctr(`#${pens(p)}{${v.length <= 7 ? v.join('"、"') : `${v.slice(0, 4).join('"、"')}"、"…"、"${v[v.length - 1]}`}}"  の ${e + 1} とおり"`), { label: `${p} のえらび方`, desc: `$${p}$ は $${e}$ 枚。使うのは $0$ 枚${e > 1 ? `から $${e}$ 枚まで` : 'か $1$ 枚'}の $${e + 1}$ とおり`, fig: choiceFig(f, i + 1, pens), ...(i === 0 ? { why: whyChoose(n, f, pens) } : {}) });
  });
  if (what === 'cnt') {
    const s = cnt.join('×');
    b.add(f.length > 1 ? [...(f.length > 5 ? [] : [ctr(f.map(([p, e]) => `(#${pens(p)}{${e}+1})`).join('×'))]), ctr(`${s}=#c{${total}}`)] : ctr(`#${pens(p0)}{${e0}+1}=${total}`), {
      label: f.length > 1 ? 'えらび方をかける' : 'えらび方を数える',
      goal: '約数の個数を求める',
      desc: f.length > 1 ? `どの組み合わせも、ちがう約数になる。だから $${s}=${total}$（こ）` : `えらび方の数が、そのまま約数の個数。$${total}$ こ`,
      fig: choiceFig(f, f.length, pens, f.length > 1 ? `${s}=${total}"（こ）"` : `${total}"こ"`),
      why: whyCount(f, pens),
      quiz: choose('約数の個数は？', `$${f.length > 1 ? `${s}=` : ''}${total}$（こ）`, [
        f.length > 1 ? [`$${cnt.join('+')}=${cnt.reduce((x, y) => x + y, 0)}$（こ）`, 'どれとどれを組み合わせてもよいから、たすのではなく、かけるよ'] : null,
        [`$${f.length > 1 ? `${f.map((x) => x[1]).join('×')}=` : ''}${product(f.map((x) => x[1]))}$（こ）`, '「1枚も使わない」も入れると、指数より1つ多くなるよ'],
        [`$${total - 1}$（こ）`, '$1$ も、その数自身も約数だよ'],
      ]),
    });
    return b.done({ answer: `$${total}$ こ`, check: ds.length <= 14 ? `書き出してみると、${listMx(ds)}。たしかに $${total}$ こある。` : `小さいほうから $${ds.slice(0, 5).join('"、"')}"、"…$ と、かけて $${n}$ になる組にしていくと、$${total % 2 ? `${(total - 1) / 2}$ 組と1つ` : `${total / 2}$ 組`}できる。`, doneGoal: '約数の個数が分かった！' });
  }
  /* 表で、ぜんぶの組み合わせを作る */
  if (f.length > 1) {
    const { side, rest } = split(f);
    let top = powers(rest[0]);
    let topPen = pens(rest[0][0]);
    if (rest.length > 1) {
      b.group({
        label: `${rest.map((x) => x[0]).join(' と ')} で表を作る`,
        goal: '先に、2種類の素数を組み合わせる',
        desc: `まず $${rest.map((x) => x[0]).join('$ と $')}$ だけで作れる約数を、ぜんぶ出す`,
        quiz: choose(`$${rest.map((x) => x[0]).join('$ と $')}$ だけで作れる約数は、いくつ？`, `$${product(rest.map((x) => x[1] + 1))}$ こ`, [
          [`$${rest.reduce((s, x) => s + x[1] + 1, 0) === product(rest.map((x) => x[1] + 1)) ? rest.length : rest.reduce((s, x) => s + x[1] + 1, 0)}$ こ`, '表のますの数を考えよう。たて×よこだよ'],
          [`$${product(rest.map((x) => x[1] + 1)) - 1}$ こ`, 'どちらも使わないとき（$1$）も入れよう'],
        ]),
      });
      for (const r of rest.slice(1)) {
        const s = powers(r),
          next = s.flatMap((v) => top.map((t) => v * t));
        const pn = { side: pens(r[0]), top: topPen };
        b.step(ctr(next.length <= 9 ? next.join('"、"') : `${next.slice(0, 7).join('"、"')}"、"…`), { label: `${r[0]} をかける`, desc: `よこの数に、$${s.join('$、$')}$ をそれぞれかける`, fig: gridFig(s, top, s.length, pn) });
        top = next;
        topPen = 'k';
      }
    }
    const s = powers(side);
    const pn = { side: pens(side[0]), top: topPen };
    b.group({
      label: 'かけ算の表をうめる',
      goal: '組み合わせを、もれなく作る',
      desc: `たて $${s.length}$ とおり、よこ $${top.length}$ とおり。ますは $${s.length}×${top.length}=${total}$ こ`,
      quiz: choose(`表のますは、いくつになる？`, `$${s.length}×${top.length}=${total}$（こ）`, [
        [`$${s.length}+${top.length}=${s.length + top.length}$（こ）`, 'たてとよこの、どの組み合わせも1つのますになるよ'],
        s.length > 1 && top.length > 1 ? [`$${s.length - 1}×${top.length - 1}=${(s.length - 1) * (top.length - 1)}$（こ）`, '$1$ の行と、$1$ の列も数えよう'] : null,
      ]),
    });
    const inOne = s.length <= 5;
    if (inOne) s.forEach((v, i) => b.step(ctr(top.length <= 9 ? top.map((t) => v * t).join('"、"') : `${top.slice(0, 6).map((t) => v * t).join('"、"')}"、"…`), { label: i === 0 ? '1 をかける' : `${v} をかける`, desc: i === 0 ? `$${side[0]}$ を使わないとき。$1$ をかけるので、よこの数がそのままならぶ` : `$${side[0]}$ を $${i}$ 枚使うとき。よこの数に $${v}$ をかける`, fig: gridFig(s, top, i + 1, pn), ...(i === 1 ? { why: whyCount(f, pens) } : {}) }));
    else b.step(ctr(`${s.length}×${top.length}=${total}`), { label: '表をうめる', desc: 'たての数と、よこの数をかけて、ますをうめる', fig: gridFig(s, top, s.length, pn, { all: true }), why: whyCount(f, pens) });
  }
  b.add(manyLine(ds), {
    label: '小さい順にならべる',
    goal: 'もれがないかを見ながら、答えを書く',
    desc: ds.length === 2 ? `$${n}$ は素数だから、約数は $1$ と $${n}$ の2つだけ` : `$1$ と $${n}$ も入れて、ぜんぶで $${ds.length}$ こ`,
    fig: pairsFig(n, ds),
    why: whyPairs(n),
    quiz: choose(`$${n}$ の約数は、どれ？`, ds.length <= 9 ? listMx(ds) : `${listMx(ds.slice(0, 6))}、…、$${n}$`, [
      ds.length > 2 ? [ds.length - 2 <= 9 ? listMx(ds.slice(1, -1)) : `${listMx(ds.slice(1, 7))}、…、$${ds[ds.length - 2]}$`, `$1$ と、$${n}$ 自身も約数だよ`] : ['$1$ だけ', `$${n}$ 自身も、$${n}$ をわりきるよ`],
      [listMx([1, ...new Set(flat(f))]), '素因数だけでなく、かけ合わせた数も約数だよ'],
      [listMx(flat(f)), '素因数をならべただけ。かけ合わせた数も約数だよ'],
    ]),
  });
  const half = ds.slice(0, Math.ceil(ds.length / 2));
  return b.done({ answer: listMx(ds), check: `両はしから組にすると、$${half.slice(0, 5).map((d) => `${d}×${n / d}`).join('$、$')}$${half.length > 5 ? ' …' : ''}。どれも $${n}$ になる。`, doneGoal: '約数がぜんぶ見つかった！' });
}

/* ---- はしご算（最大公約数・最小公倍数） ---- */

export function rungs(a: readonly number[], what: 'g' | 'l'): Rung[] {
  const out: Rung[] = [];
  let cur = [...a];
  for (;;) {
    const p = primesOf(cur.map(factor)).find((q) => {
      const n = cur.filter((v) => v % q === 0).length;
      return what === 'g' ? n === cur.length : n >= 2;
    });
    if (!p) break;
    out.push({ p, a: cur });
    cur = cur.map((v) => (v % p ? v : v / p));
  }
  out.push({ a: cur });
  return out;
}
const name = (what: 'g' | 'l'): string => (what === 'g' ? '最大公約数' : '最小公倍数');

/** 1段分のわり算。「12÷2=6、18÷2=9」。長いときは、1つずつ行を分ける */
const divLines = (a: readonly number[], p: number): Line | Line[] => {
  const s = a.map((x) => (x % p ? `#g{${x}"はそのまま"}` : `${x}÷${p}=${x / p}`));
  return a.length > 2 || a.join('').length > 8 ? s.map((x) => ctr(x)) : ctr(s.join('"、"'));
};

/** はしご算の手（わる → 左（と下）をかける）。答えの数を返す。fold なら、1まとまりにする */
export function rungSteps(b: Builder, a: readonly number[], what: 'g' | 'l', o: { fold?: boolean; goal?: string } = {}): number {
  const R = rungs(a, what),
    n = R.length - 1,
    v = what === 'g' ? gcdAll(a) : lcmAll(a),
    left = R.slice(0, n).map((r) => r.p!),
    low = R[n].a;
  const nm = name(what),
    all = a.length > 2 ? 'ぜんぶ' : '両方';
  const low1 = low.filter((x) => x > 1);
  /* わる回数がとても多いときは、左の数を指数でまとめて書く */
  const lx = left.length > 7 ? facMx(group(left)) : left.join('×');
  const expr = what === 'g' ? lx : [...(left.length ? [lx] : []), ...low1].join('×');
  const cand = [2, 3, 5, 7, 11, 13];
  const first = n ? left[0] : 0;
  const g = gcdAll(a),
    l = lcmAll(a);
  const calcQuiz = (): Quiz[] =>
    choose(`${nm}は、どれ？`, `$${v}$`, [
      what === 'g' ? [`$${l}$`, '下の数までかけると、最小公倍数になるよ'] : [`$${g}$`, product(left) === g ? '左の数だけだと、最大公約数。下の数もかけよう' : 'それは最大公約数。どの数の倍数にもなる数をさがそう'],
      what === 'g' && left.length > 1 ? [`$${left[0]}$`, '左の数は、ぜんぶかけるよ'] : null,
      what === 'l' ? [`$${product(a)}$`, 'もとの数をそのままかけると、共通な素数を2回かけてしまうよ'] : [`$${left.reduce((x, y) => x + y, 0)}$`, '左の数は、たすのではなく、かけるよ'],
      [`$${v * 2}$`, what === 'g' ? 'もとの数を、わりきれるかな' : 'もっと小さい公倍数があるよ'],
    ]);
  const firstQuiz = (): Quiz[] => {
    const two = (p: number): boolean => a.filter((x) => x % p === 0).length > 1;
    if (what === 'l' && a.length > 2 && first && !a.every((x) => x % first === 0))
      return choose('2つ以上の数を、わりきれる素数は？', `$${first}$`, [
        ['ない', '3つぜんぶがわれなくても、2つがわれればよいよ'],
        ...cand.filter((p) => !two(p)).map((p): Ng => [`$${p}$`, a.some((x) => x % p === 0) ? `$${p}$ でわれるのは、$${a.find((x) => x % p === 0)}$ だけだよ` : `どれも、$${p}$ ではわりきれないよ`]),
        ['$1$', '$1$ でわっても、数が変わらないよ。$1$ は素数でもないね'],
      ]);
    return choose(
      `${andMx(a)} を、${all}わりきる素数は？`,
      first && a.every((x) => x % first === 0) ? `$${first}$` : 'ない',
      [
        ...cand.filter((p) => a.some((x) => x % p === 0) && !a.every((x) => x % p === 0)).map((p): Ng => [`$${p}$`, `$${a.find((x) => x % p)}$ は、$${p}$ でわりきれないよ`]),
        ['$1$', '$1$ でわっても、数が変わらないよ。$1$ は素数でもないね'],
        ...cand.filter((p) => a.every((x) => x % p)).map((p): Ng => [`$${p}$`, `どちらも、$${p}$ ではわりきれないよ`.replace('どちらも', a.length > 2 ? 'どれも' : 'どちらも')]),
      ],
    );
  };
  const label = 'はしご算でわる';
  b.group({
    label: o.fold ? `${nm}を求める` : label,
    goal: o.goal ?? (what === 'l' && a.length > 2 ? '2つ以上われる素数で、われるだけわる' : '共通な素数で、われるだけわる'),
    desc: o.fold ? `${andMx(a)} の${nm}は $${v}$` : n ? `共通にわれる素数は ${listMx(left)}。もう、${what === 'l' && a.length > 2 ? 'どの2つにも' : ''}共通にわれる素数はない` : '共通にわれる素数は、1つもない',
    quiz: o.fold ? calcQuiz() : firstQuiz(),
  });
  /* われない数を、はじめて下へおろす段。なぜ？は、ここに1回だけ */
  const loose = R.findIndex((r) => r.p && r.a.some((x) => x % r.p!));
  if (!n) b.step(ctr(`${a.join('"、"')}"  に共通な素数はない"`), { label: '共通な素数がない', desc: `${andMx(a)} を、${all}わりきる素数はない`, fig: rungFig(R, 1) });
  for (let k = 0; k < n; k++) {
    const skip = R[k].a.filter((x) => x % R[k].p!);
    b.step(divLines(R[k].a, R[k].p!), {
      label: `${R[k].p} でわる`,
      desc: skip.length ? `$${R[k].p}$ でわれるものだけをわる。$${skip.join('$、$')}$ はわれないので、そのまま下におろす` : `$${R[k].p}$ で、${all}われる。答えを下に書く`,
      fig: rungFig([...R.slice(0, k + 1), { a: R[k + 1].a }], R.length),
      ...(skip.length && k === loose ? { why: whyLoose() } : k === 0 ? { why: whyRung() } : {}),
    });
  }
  const last: Scene = rungFig(R, R.length, { mark: what === 'g' ? 'left' : 'both', res: `"${nm}："${expr && expr !== `${v}` ? `${expr}=` : ''}${v}` });
  const row = eq(`"${nm}"`, n || what === 'l' ? (expr && expr !== `${v}` ? `${expr}=#c{${v}}` : `#c{${v}}`) : '#c{1}');
  const desc = what === 'g' ? (n ? `**左の数**をぜんぶかける。$${expr}${left.length > 1 ? `=${v}` : ''}$` : '共通な素数がないとき、公約数は $1$ だけ。だから最大公約数は $1$') : `**左と下の数**を、L字にぜんぶかける。${expr === `${v}` ? `$${v}$` : `$${expr}=${v}$`}`;
  const lab = what === 'g' ? (n ? '左の数をかける' : '1 が答え') : '左と下をかける';
  const whyL = what === 'g' ? whyGcd(a, 'lad') : whyLcm(a, 'lad');
  if (o.fold) b.step(row, { label: lab, desc, fig: last, why: whyL });
  else b.add(row, { label: lab, goal: `${nm}を求める`, desc, fig: last, why: whyL, quiz: calcQuiz() });
  return v;
}

export function solveGcm(a: readonly number[], what: 'g' | 'l', how: 'lad' | 'exp'): KitSolution {
  const b = steps(),
    nm = name(what),
    v = what === 'g' ? gcdAll(a) : lcmAll(a);
  const goal = `${a.join(' と ')} の${nm}を求める`;
  const fs = a.map(factor),
    ps = primesOf(fs),
    pens = pensFor(ps);
  if (how === 'lad') {
    b.start(ctr(a.join('"、"')), { label: '問題の数', desc: what === 'g' ? 'どの数もわりきる、いちばん大きい数をさがす。数を横にならべて書く' : 'どの数の倍数にもなる、いちばん小さい数をさがす。数を横にならべて書く', goal, fig: rungFig([{ a }], rungs(a, what).length) });
    rungSteps(b, a, what);
  } else {
    const rows = a.map((x, i) => ({ name: `${x}`, f: fs[i] }));
    b.start(ctr(a.join('"、"')), { label: '問題の数', desc: '素因数分解して、素数のカードの枚数をくらべる', goal, fig: alignFig(rows, ps, pens, { show: 0 }) });
    b.group({
      label: 'それぞれ素因数分解する',
      goal: '素数ごとに、枚数をくらべられるようにする',
      desc: '同じ素数が、たてにそろうようにならべる',
      quiz: choose(`$${a[0]}$ を素因数分解すると、どれ？`, `$${facMx(fs[0])}$`, a[0] > 1 ? facNg(a[0], fs[0]) : []),
    });
    a.forEach((x, i) => b.step(eq(`${x}`, facMx(fs[i], pens)), { label: `${x} を分ける`, desc: flat(fs[i]).length > 1 ? `小さい素数から順にわると、$${x}=${facMx(fs[i])}$` : `$${x}$ は素数`, fig: alignFig(rows, ps, pens, { show: i + 1 }), ...(i === 0 ? { why: flat(fs[i]).length > 1 ? whyLadder(x, flat(fs[i]), pens) : whyPrime(x) } : {}) }));
    /* 素数ごとに、いちばん少ない（多い）段をえらぶ */
    const src = ps.map((p) => {
      const es = fs.map((f) => expOf(f, p)),
        m = what === 'g' ? Math.min(...es) : Math.max(...es);
      return m === 0 ? -1 : es.indexOf(m);
    });
    const es0 = fs.map((f) => expOf(f, ps[0]));
    const small = a.length > 2 ? 'いちばん小さいもの' : '小さいほう',
      large = a.length > 2 ? 'いちばん大きいもの' : '大きいほう';
    /* 同じ素数を、2つ以上の数がもっているか（もっていなければ、たしても大きいほうと同じになる） */
    const share = ps.some((p) => fs.filter((f) => expOf(f, p) > 0).length > 1);
    const pick: (number | undefined)[] = ps.map(() => undefined);
    b.group({
      label: what === 'g' ? '共通なカードをえらぶ' : '全部そろう枚数をえらぶ',
      goal: `指数の${what === 'g' ? small : large}をえらぶ`,
      desc: what === 'g' ? `どの数にも入っている枚数（指数の**${small}**）だけをとる` : `どの数もふくむように、指数の**${large}**をとる`,
      quiz: choose(`${nm}に使うのは、指数の…？`, what === 'g' ? small : large, [
        what === 'g' ? [large, '少ないほうの数が、わりきれなくなってしまうよ'] : [small, '多いほうの数の倍数に、ならなくなってしまうよ'],
        what === 'g' || share ? ['ぜんぶたしたもの', what === 'g' ? '少ないほうの数に、そんなに枚数が入っているかな' : 'たすと、同じ枚数を2回数えてしまうよ'] : null,
      ]),
    });
    ps.forEach((p, i) => {
      pick[i] = src[i];
      const es = fs.map((f) => expOf(f, p)),
        m = what === 'g' ? Math.min(...es) : Math.max(...es);
      b.step(ctr(`#${pens(p)}{${p}}"：${es.map((e) => `${e}枚`).join('、')} → "#${pens(p)}{${m}"枚"}`), {
        label: `${p} の枚数をくらべる`,
        desc: m ? (fs.every((f) => expOf(f, p) === m) ? `$${p}$ は、どの数にも $${m}$ 枚ずつ。だから $${m}$ 枚をとる` : `$${p}$ は、${a.length > 2 ? (what === 'g' ? 'いちばん少ない' : 'いちばん多い') : what === 'g' ? '少ないほうの' : '多いほうの'} $${m}$ 枚をとる`) : `$${p}$ が入っていない数がある。だから、とらない`,
        fig: alignFig(rows, ps, pens, { src, pick: [...pick], hot: i, res: nm }),
        ...(i === 0 ? { why: what === 'g' ? whyGcd(a, 'exp') : whyLcm(a, 'exp') } : {}),
      });
    });
    const rf = factor(v);
    const rev = ps.map((p) => p ** (what === 'g' ? Math.max(...fs.map((f) => expOf(f, p))) : Math.min(...fs.map((f) => expOf(f, p)))));
    b.add(eq(`"${nm}"`, v === 1 ? '#c{1}' : facMx(rf, pens) === `#${pens(v)}{${v}}` ? `#c{${v}}` : `${facMx(rf, pens)}=#c{${v}}`), {
      label: 'えらんだ数をかける',
      goal: `${nm}を求める`,
      desc: v === 1 ? '共通なカードが1枚もない。このとき、最大公約数は $1$' : `えらんだカードをぜんぶかけて、$${v}$`,
      fig: alignFig(rows, ps, pens, { src, pick: src, res: nm, done: `"${nm}："${v}` }),
      why: whyCheck(a, what),
      quiz: choose(`${nm}は、どれ？`, `$${v}$`, [
        [`$${product(rev)}$`, what === 'g' ? 'それは、指数の大きいほうをとった数だよ' : 'それは、指数の小さいほうをとった数だよ'],
        [`$${product(a)}$`, 'もとの数をかけただけでは、求められないよ'],
        [`$${product(ps)}$`, '指数も見て、枚数をくらべよう'],
        [`$${v * es0[0] + 1}$`, 'えらんだカードを、もう一度かけてみよう'],
      ]),
    });
  }
  const low = a.map((x) => (what === 'g' ? x / v : v / x));
  return b.done({
    answer: `$${v}$`,
    check: what === 'g' ? `$${a.map((x, i) => `${x}÷${v}=${low[i]}`).join('$、$')}$。${andMx(low)} には、もう共通な約数がない（$1$ だけ）。` : `$${a.map((x, i) => `${v}÷${x}=${low[i]}`).join('$、$')}$。どの数でもわりきれる。`,
    doneGoal: `${nm}が求められた！`,
  });
}

/* ---- ある自然数の2乗（3乗）にする ---- */

export function solveSq(n: number, op: 'x' | 'd', k: 2 | 3): KitSolution {
  const f = factor(n),
    pens = pensFor(f.map((x) => x[0]));
  const need: Fac = f.flatMap(([p, e]) => (e % k ? [[p, op === 'x' ? k - (e % k) : e % k] as const] : []));
  const m = product(need.map(([p, e]) => p ** e)),
    out: Fac = f.map(([p, e]) => [p, op === 'x' ? Math.ceil(e / k) * k : Math.floor(e / k) * k] as const),
    v = op === 'x' ? n * m : n / m,
    root = product(out.map(([p, e]) => p ** (e / k))),
    rf: Fac = out.map(([p, e]) => [p, e / k] as const);
  const verb = op === 'x' ? 'かける' : 'わる',
    cond = k === 2 ? '偶数' : '3 の倍数',
    condMx = k === 2 ? '偶数' : ' $3$ の倍数',
    sg = op === 'x' ? '×' : '÷';
  const b = steps();
  b.start(ctr(op === 'x' ? `${n}×□=○^${k}` : `${n}÷□=○^${k}`), { label: '求めること', desc: `□ は、できるだけ小さい自然数。○ も自然数になるようにする`, goal: `${n} ${op === 'x' ? 'に何をかける' : 'を何でわる'}と ${k}乗になる？`, fig: treeFig(n, flat(f), 0, pens) });
  factorSteps(b, n, pens, { goal: '素数のカードに分けて、枚数を見る' });
  const oddP = need.map((x) => x[0]);
  b.add(ctr(`"指数："${f.map(([p, e]) => `#${pens(p)}{${p}"は"${e}}`).join('"、"')}`), {
    label: `${k}段にならべる`,
    goal: `同じ組を ${k} つ作れるかを見る`,
    desc: need.length ? `指数が${condMx}でないのは ${andMx(oddP)}。${op === 'x' ? 'カードがたりない所がある' : 'はんぱなカードがある'}` : `どの指数も${condMx}。もう、同じ組が $${k}$ つできている`,
    fig: pairFig(f, k, op, 'slots', pens),
    why: whyEven(k, root),
    quiz: choose(`指数が${condMx}になっていないのは？`, need.length ? andMx(oddP) : 'ない', [
      ...f.filter(([, e]) => e % k === 0).map(([p, e]): Ng => [`$${p}$`, `$${p}$ の指数は $${e}$。$${k}$ でわりきれるよ`]),
      need.length ? ['ない', '指数の無い素数は、指数が $1$ だよ'] : [`$${f[0][0]}$`, `$${f[0][0]}$ の指数は $${f[0][1]}$。$${k}$ でわりきれるよ`],
      f.length > 1 && need.length < f.length ? [andMx(f.map((x) => x[0])), '指数を、1つずつ見てみよう'] : null,
      need.length > 1 ? [`$${need[0][0]}$ だけ`, 'ほかの素数の指数も見よう'] : null,
    ]),
  });
  const ex = need.length ? facMx(need, pens) : '1';
  b.add(need.length ? ctr(`(${facMx(f, pens)})${sg}${need.length > 1 || need[0][1] > 1 ? `(${ex})` : ex}`) : ctr(`${n}${sg}1`), {
    label: `${verb}数を決める`,
    goal: `指数をぜんぶ ${cond}にする`,
    desc: need.length ? (op === 'x' ? `たりない ${need.map(([p, e]) => `$${p}$ を $${e}$ 枚`).join('、')} たす。かける数は $${m}$` : `はんぱな ${need.map(([p, e]) => `$${p}$ を $${e}$ 枚`).join('、')} 取りのぞく。わる数は $${m}$`) : `はじめから ${k}乗の形。${verb}数は $1$ でよい`,
    fig: pairFig(f, k, op, 'fix', pens),
    why: whyLeast(need.length ? need[0][0] : f[0][0], expOf(f, need.length ? need[0][0] : f[0][0]), k, op),
    quiz: choose(`${verb}数は、いくつ？`, `$${m}$`, [
      [`$${root}$`, `それは、${k}乗される もとの数。${verb}数は、${op === 'x' ? 'たりない' : 'はんぱな'}カードの積だよ`],
      need.length && m !== n ? [`$${n}$`, op === 'd' ? `$${n}÷${n}=1$ も $1$ の${k}乗だけれど、もっと小さい数があるよ` : `それでも${k}乗になる${k === 2 ? 'けれど、もっと小さい数があるよ' : 'かな。カードの枚数を見よう'}`] : null,
      need.length > 1 ? [`$${need[0][0] ** need[0][1]}$`, `まだ、指数が${condMx}でない素数があるよ`] : null,
      need.length ? [`$${need.reduce((s, [p, e]) => s + p * e, 0) === m ? m * 2 : need.reduce((s, [p, e]) => s + p * e, 0)}$`, 'カードの数は、たすのではなく、かけるよ'] : ['$2$', 'もう、そろっているよ'],
      [`$${m * f[0][0]}$`, 'もう一度、指数を数えなおそう'],
    ]),
  });
  const one = v === 1;
  /* 指数の行だけで、もう「○の2乗」の形になっているとき */
  const already = !one && root === rf.filter((x) => x[1] > 0)[0]?.[0];
  b.group({
    label: `何の ${k}乗かを求める`,
    goal: `○ にあたる、もとの数を求める`,
    desc: one ? `カードがなくなって $1$。$1=1^${k}$ と考える` : `1段分をかけると $${root}$。$${v}=${root}^${k}$`,
    quiz: choose(`$${n}${sg}${m}$ は、何の${k}乗？`, `$${root}$ の${k}乗`, [
      m !== root ? [`$${m}$ の${k}乗`, `$${m}$ は、${verb}数だよ`] : null,
      [`$${v}$ の${k}乗`, `$${v}$ は、${k}乗したあとの数だよ`],
      !one && v / k !== root ? [`$${k === 2 && v % 2 === 0 ? v / 2 : root + 1}$ の${k}乗`, `${k}乗は、同じ数を $${k}$ 回かけること。1段分のカードをかけよう`] : null,
    ]),
  });
  b.step(eq(`${n}${sg}${m}`, one ? '1' : facMx(out.filter((x) => x[1] > 0), pens)), { label: `指数が ${cond}になる`, desc: one ? 'カードがぜんぶなくなり、$1$ になった' : `どの指数も${condMx}になった`, fig: pairFig(f, k, op, 'root', pens) });
  if (!one && !already) b.step(eq(`${n}${sg}${m}`, `(${facMx(rf.filter((x) => x[1] > 0), pens)})^${k}`), { label: `${k}つの組に分ける`, desc: `指数を $${k}$ でわると、1段分になる`, why: whyHalf(k) });
  if (!already) b.step(eq(`${n}${sg}${m}`, `#c{${root}^${k}}`), { label: 'もとの数を計算する', desc: one ? `$1=1^${k}$` : `1段分をかけて、$${root}$`, ...(one ? { why: whyHalf(k) } : {}) });
  return b.done({
    answer: `${verb}数は $${m}$。$${n}${sg}${m}=${v}$ は、$${root}$ の${k}乗`,
    check: `$${n}${sg}${m}=${v}$、$${Array(k).fill(root).join('×')}=${v}$。同じ数になる！${need.length ? '' : `（$${n}$ は、はじめから $${root}$ の${k}乗）`}`,
    doneGoal: `${k}乗の形になった！`,
  });
}

/* ---- 1 から n までの積に、素数 p は何枚？ ---- */

export function solveFact(n: number, p: number): KitSolution {
  const pen = pensFor([p])(p),
    cs: { q: number; c: number }[] = [];
  for (let q = p; q <= n; q *= p) cs.push({ q, c: Math.floor(n / q) });
  const sum = cs.reduce((s, x) => s + x.c, 0),
    m = cs[0].c;
  const why0 = {
    title: 'なぜ、p の倍数だけを見るの？'.replace('p', `${p}`),
    rule: `$${p}$ は素数。だから、$${p}$ が出てくるのは $${p}$ の**倍数**からだけ。`,
    blocks: [{ lines: [calc0(`${p}×1=#${pen}{${p}}×1`), calc0(`${p}×2=#${pen}{${p}}×2`), ...(p < 50 ? [calc0(`${p}×2+1=${2 * p + 1}`)] : [])], note: `$${2 * p + 1}$ のように、$${p}$ の倍数でない数の中に、$${p}$ は入っていない` }],
  };
  const b = steps();
  b.start(ctr(`1×2×3×…×${n}`), { label: '問題の積', desc: `ぜんぶかけた数を作らなくても、$${p}$ のカードの枚数だけを数えればよい`, goal: `積の中に ${p} が何枚あるかを数える`, fig: stackFig(n, p, 0, pen) });
  cs.forEach(({ q, c }, i) => {
    b.add(ctr(`${n}÷${q}=#${pen}{${c}}${n % q ? `" あまり "${n % q}` : ''}`), {
      label: i === 0 ? `${p} の倍数を数える` : `${q} の倍数を数える`,
      goal: i === 0 ? `${p} が入っている数を見つける` : `${p} が ${i + 1}枚以上入っている数をさがす`,
      desc: i === 0 ? `$${p}$ の倍数は $${c}$ こ。まず、1枚ずつ数える` : `$${q}$ の倍数は $${c}$ こ。$${p}$ の $${i + 1}$ 枚めが入っている`,
      fig: stackFig(n, p, i + 1, pen),
      why: i === 0 ? why0 : whyStack(p, i + 1),
      quiz:
        i === 0
          ? choose(`$1$ から $${n}$ までに、$${p}$ の倍数はいくつ？`, `$${c}$ こ`, [[`$${c + 1}$ こ`, `$${p}×${c + 1}=${p * (c + 1)}$ は、$${n}$ をこえるよ`], c > 1 ? [`$${c - 1}$ こ`, `$${p}×${c}=${p * c}$ も、$${n}$ 以下だよ`] : null, [`$${p}$ こ`, `$${n}÷${p}$ を計算してみよう`]])
          : choose(`$${q}$ には、$${p}$ が何枚入っている？`, `$${i + 1}$ 枚`, [['$1$ 枚', `$${q}=${Array(Math.min(i + 1, 5)).fill(p).join('×')}${i > 4 ? '×…' : ''}$ と分けられるよ`], [`$${i + 2}$ 枚`, `$${p}$ を何回かけると $${q}$ になるかな`]]),
    });
  });
  const next = p ** (cs.length + 1);
  b.add(ctr(cs.length > 1 ? `${cs.map((x) => x.c).join('+')}=#${pen}{${sum}}` : `#${pen}{${sum}"枚"}`), {
    label: 'ぜんぶの枚数をたす',
    goal: `${p} の指数を求める`,
    desc: `次の $${next}$ は $${n}$ をこえるので、ここまで。積の中の $${p}$ は、ぜんぶで $${sum}$ 枚`,
    fig: stackFig(n, p, cs.length, pen),
    why: whySum(n, p),
    quiz: choose(`$${p}$ の指数は、いくつ？`, `$${sum}$`, [
      cs.length > 1 ? [`$${m}$`, `$${p * p}$ の倍数には、$${p}$ が2枚以上入っているよ`] : null,
      cs.length > 1 ? [`$${cs.reduce((s, x, i) => s + x.c * (i + 1), 0)}$`, '同じカードを、2回数えていないかな'] : null,
      [`$${sum + 1}$`, '段ごとの枚数を、もう一度たしてみよう'],
      [`$${n}$`, `$${p}$ の倍数だけを数えよう`],
    ]),
  });
  return b.done({
    answer: `$${sum}$`,
    check: m <= 12 ? `$${p}$ の倍数ごとに数えると、$${Array.from({ length: m }, (_, i) => expOf(factor(p * (i + 1)), p)).join('+')}=${sum}$。同じになる。` : `図の点を、下の段から $${cs.map((x) => x.c).join('$、$')}$ と数えて、ぜんぶで $${sum}$。`,
    doneGoal: '指数が求められた！',
  });
}
export { say, type Pens };
