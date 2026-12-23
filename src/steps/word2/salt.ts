/* 食塩水の問題。salt 2種類をまぜて、決まった濃度をつくる   salt2 濃度の分からない2つを、2通りの量でまぜる */
import { UserError } from '../../core/step.ts';
import { cups, sheet, type Cup } from '../../figure/story.ts';
import type { Pen, Scene } from '../../figure/scene.ts';
import { why } from '../../kit/build.ts';
import { ctr, eq } from '../../kit/line.ts';
import { until } from '../../kit/rng.ts';
import { Simul } from '../../kit/simul.ts';
import type { Why } from '../../kit/theme.ts';
import { rNum, vals } from '../../kit/vals.ts';
import { Flow, Q, about, askAns, askE, askT, askXY, cardEq, cramer, fitPos, isPos, lin, name, nd, num, nx, pc, pd, qadd, qdiv, qmul, qsub, td, whyFit, type Kn, type Rat, type Word } from './word.ts';

const H = Q(100);
const r1 = (v: number): string => String(Math.round(v * 10) / 10);
const saltOf = (c: Rat, w: Rat): Rat => qdiv(qmul(c, w), H);
/** 食塩の量の出し方 */
const whyConc = (c: Rat): Why => why('食塩の量は、なぜこう書けるの？', '濃度は、食塩水の重さをもとにした、**食塩の割合**。だから、食塩の量 ＝ 食塩水の重さ × 濃度。', [{ lines: ctr(`100×${pc(c)}=${nd(c)}`), note: `${td(c)}% の食塩水 100 g には、食塩が $${nd(c)}$ g とけている` }, { lines: ctr(`x×${pc(c)}=${pc(c, 'x')}`), note: '$x$ g でも、同じように書ける' }]);
/** 2つをまぜる動き。keep は、入れる前の2つも、そのまま残してかく（まとめの、動かす図）。wa・wb は重さ、a・b は濃度（ただの数） */
export function mixing(wa: number, a: number, wb: number, b: number, u: number, keep: boolean = false): Scene {
  const ma = (wa * a) / 100,
    mb = (wb * b) / 100,
    big = wa + wb,
    sb = Math.max(ma + mb, 0.001);
  /* はじめに A を、つぎに B を入れる */
  const ua = Math.min(1, u * 2),
    ub = Math.max(0, u * 2 - 1),
    W = wa * ua + wb * ub,
    M = ma * ua + mb * ub;
  const cup = (w: number, c: number, m: number, left: number, pen: Pen, id: string): Cup => ({ conc: c, text: left > 0.02 ? `${r1(c)}"%"` : '', level: (0.92 * w * left) / big, salt: { k: Math.max(0, (m * left) / sb), pens: [pen], ids: [id], v: left > 0.02 ? `${r1(m * left)} 'g'` : '' } });
  return sheet(`${r1(a)}%の食塩水と${r1(b)}%の食塩水をまぜる図。まぜた食塩水は${W ? r1((100 * M) / W) : '0'}%`, [
    (y) => cups('mix', [cup(wa, a, ma, keep ? 1 : 1 - ua, 'a', 'mA'), cup(wb, b, mb, keep ? 1 : 1 - ub, 'c', 'mB'), { conc: W ? (100 * M) / W : 0, text: W ? `${r1((100 * M) / W)}"%"` : '', level: (0.92 * W) / big, salt: { k: M / sb, split: M ? [(ma * ua) / M, (mb * ub) / M] : [0.5, 0.5], pens: ['a', 'c'], ids: ['cA', 'cB'], v: M ? `${r1(M)} 'g'` : '' } }], { y, ops: ['+', '→'] }),
  ]);
}

interface SaltP {
  a: Rat;
  b: Rat;
  c: Rat;
  W: Rat;
}
export const salt: Word<SaltP> = {
  kind: {
    k: 'salt',
    name: '2種類の食塩水をまぜる',
    group: '食塩水・成分',
    sub: '5%と10%で、8%を300g',
    form: '{0}% の食塩水と、\n{1}% の食塩水をまぜて、\n{2}% の食塩水を {3} g つくる',
    f: [
      { name: '1つめの濃度', ops: '.', size: 's' },
      { name: '2つめの濃度', ops: '.', size: 's' },
      { name: 'できる食塩水の濃度', ops: '.', size: 's' },
      { name: 'できる食塩水の重さ', ops: '.', size: 's' },
    ],
    ex: [vals('salt', [5, 10, 8, 300]), vals('salt', [4, 12, 9, 400]), vals('salt', [0, 15, 6, 250])],
    note: '濃度を 0 にすると、水をまぜる問題になる',
  },
  make: (t) =>
    until(() => {
      const a = t.chance(0.12) ? 0 : t.ri(2, 9),
        b = t.ri(a + 3, 20),
        c = t.ri(a + 1, b - 1),
        W = t.ri(2, 12) * 50,
        y = (W * (c - a)) / (b - a),
        [p, q] = t.chance(0.7) ? [a, b] : [b, a];
      return y % 10 === 0 && y * 2 !== W && (W * c) % 100 === 0 && vals('salt', [p, q, c, W]);
    }),
  read: (v) => {
    const [a, b, c] = [0, 1, 2].map((i) => rNum(v.f[i], salt.kind.f[i].name, { min: 0, max: 100, noFrac: true })),
      W = rNum(v.f[3], 'できる食塩水の重さ', { pos: true, max: 1000000, noFrac: true });
    if (nd(a) === nd(b)) throw new UserError('2つの濃度が同じだと、まぜる量が1つに決まりません。ちがう濃度にしてください');
    if (!c.n) throw new UserError('できる食塩水の濃度は、0 より大きくしてください');
    return { a, b, c, W };
  },
  text: (p) => `${p.a.n ? `${td(p.a)}%の食塩水` : '水'}と${p.b.n ? `${td(p.b)}%の食塩水` : '水'}で、${td(p.c)}%を${td(p.W)}gつくる`,
  ask: (p) => `${p.a.n ? `濃度が ${td(p.a)}% の食塩水` : '水'}と、${p.b.n ? `濃度が ${td(p.b)}% の食塩水` : '水'}をまぜて、濃度が ${td(p.c)}% の食塩水を ${td(p.W)} g つくりたい。${p.a.n && p.b.n ? '2種類の食塩水を、' : ''}それぞれ何 g まぜればよい？`,
  start: () => 'まぜる2つの重さを求める',
  solve(p) {
    const { a, b, c, W } = p,
      M = saltOf(c, W),
      r = cramer(1, 1, W, a, b, qmul(M, H))!,
      { x, y } = r,
      ok = isPos(x) && isPos(y);
    const nm = (q: Rat): string => (q.n ? `${td(q)}%の食塩水` : '水');
    const [A, B] = [nm(a), nm(b)];
    const f = new Flow(new Simul(`x+y=${nd(W)}`, `${lin(a, b)}=${nd(qmul(M, H))}`));
    const cell = (q: Rat, v: string): string => (q.n ? pc(q, v) : '0');
    const fig = (k: number, v: Kn = {}): Scene => {
      const known = !!(v.x && v.y && ok);
      const lx = known ? num(x) / num(W) : 0.45,
        ly = known ? num(y) / num(W) : 0.55;
      const [ma, mb] = [num(a) * lx, num(b) * ly],
        sb = Math.max(ma + mb, 0.001);
      const h1 = k === 2 || v.on === 0 || !!v.both,
        h2 = k === 6 || v.on === 1 || !!v.both;
      const sv = (q: Rat, z: Rat | undefined, s: string, n: number): string => (z ? `${nd(saltOf(q, z))} 'g'` : k >= n ? `${cell(q, s)} 'g'` : k ? '食塩 ？' : '');
      const L: Cup[] = [
        { conc: num(a), text: a.n ? `${nd(a)}"%"` : '水', weight: v.x ? `${nd(v.x)} 'g'` : k ? "x 'g'" : '？', pen: k ? 'a' : 'g', hot: h1, level: 0.92 * Math.max(0.14, lx), salt: { k: ma / sb, v: sv(a, v.x, 'x', 3), pens: ['a'], ids: ['sA'], hot: h2 } },
        { conc: num(b), text: b.n ? `${nd(b)}"%"` : '水', weight: v.y ? `${nd(v.y)} 'g'` : k ? "y 'g'" : '？', pen: k ? 'c' : 'g', hot: h1, level: 0.92 * Math.max(0.14, ly), salt: { k: mb / sb, v: sv(b, v.y, 'y', 4), pens: ['c'], ids: ['sB'], hot: h2 } },
        { conc: num(c), text: `${nd(c)}"%"`, weight: `${nd(W)} 'g'`, hot: h1, level: 0.92, salt: { k: 1, v: k >= 5 || v.x || v.y ? `${nd(M)} 'g'` : k ? '食塩 ？' : '', split: [ma / sb, mb / sb], pens: ['a', 'c'], hot: h2 } },
      ];
      return sheet(`${A}と${B}をまぜて、${td(c)}%の食塩水 ${td(W)}g をつくる図。下の帯は食塩の量${k ? `。重さは ${v.x ? td(v.x) : 'x'}g と ${v.y ? td(v.y) : 'y'}g` : ''}`, [(yy) => cups('s', L, { y: yy, ops: ['+', k === 2 ? '=' : '→'], saltOps: h2 ? ['+', '='] : [null, null], tall: true, h: 84 })]);
    };
    f.draw({ fig: fig(0), desc: '入れものの下の帯は、とけている食塩の量。水の色がこいほど、濃度が高い' });
    f.let(`${A}の重さ`, 'g', `${B}の重さ`, 'g', {
      fig: fig(1),
      quiz: askXY(`${A}の重さ と ${B}の重さ`, [
        [`${A}の食塩の量 と ${B}の食塩の量`, 'きかれているのは、食塩水そのものの重さだよ'],
        ['できる食塩水の重さ と 濃度', `$${nd(W)}$ g と ${td(c)}% で、もう分かっているよ`],
      ]),
      why: why('まん中の濃度なら、半分ずつでいいの？', `半分ずつまぜると、$(${nd(a)}+${nd(b)})÷2=${nd(qdiv(qadd(a, b), Q(2)))}$（%）になる。つくりたい ${td(c)}% に${nd(qdiv(qadd(a, b), Q(2))) === nd(c) ? 'なる' : 'はならない'}。`, [{ fig: mixing(50, num(a), 50, num(b), 1), note: '50 g ずつまぜたとき。濃度を変えるには、量を変える' }], '濃度どうしをたしたり、平均したりできるのは、同じ重さのときだけ。'),
    });
    f.eq(0, {
      fig: fig(2),
      label: '重さの式をつくる',
      desc: `まぜると、食塩水の重さは合わせた分になる。全部で $${nd(W)}$ g`,
      quiz: askE('「食塩水の重さ」の式は、どれ？', `x+y=${nd(W)}`, [
        [`x+y=${nd(c)}`, `${td(c)} は、濃度（%）だよ。重さではないね`],
        [`${lin(a, b)}=${nd(W)}`, `$${nd(W)}$ g は、食塩水そのものの重さだよ`],
        [`x-y=${nd(W)}`, 'まぜて、いっしょにするから、たすよ'],
      ]),
    });
    const lead = a.n ? a : b,
      lv = a.n ? 'x' : 'y';
    f.put2({
      label: '食塩の量を x、y で表す',
      goal: 'それぞれにふくまれる、食塩の量を書く',
      desc: `食塩の量 ＝ 食塩水の重さ × 濃度。$${cell(a, 'x')}$ g と、$${cell(b, 'y')}$ g`,
      quiz: askE(`${td(lead)}% の食塩水 $${lv}$ g の、食塩の量は？`.replace(/\$([xy])\$/, ' $$$1$$ ').replace(/  /g, ' '), pc(lead, lv), [
        [nx(lead, lv), `${td(lead)}% は $${pc(lead)}$ だよ。このままだと、食塩水より重くなってしまうね`],
        [`${lv}+${nd(lead)}`, `${td(lead)} は濃度。重さとは、たせないよ`],
        [`[100/${nd(lead)}]${lv}`, `$${lv}$ が 100 のとき、${td(lead)} g になるかな？`],
      ]),
    }, [
      { lines: [name(`${A}の食塩`, `${cell(a, 'x')} 'g'`)], o: { label: '1つめの食塩', desc: a.n ? `$x$ g の ${td(a)}% が食塩だから、$x×${pc(a)}=${pc(a, 'x')}$` : '水には、食塩が入っていない。だから 0 g', fig: fig(3), ...(a.n ? { why: whyConc(a) } : {}) } },
      { lines: [name(`${A}の食塩`, `${cell(a, 'x')} 'g'`), name(`${B}の食塩`, `${cell(b, 'y')} 'g'`)], o: { label: '2つめの食塩', desc: b.n ? `$y$ g の ${td(b)}% が食塩だから、$y×${pc(b)}=${pc(b, 'y')}$` : '水には、食塩が入っていない。だから 0 g', fig: fig(4), ...(a.n ? {} : { why: whyConc(b) }) } },
    ]);
    f.put(name('できる食塩水の食塩', `${nd(W)}×${pc(c)}=${nd(M)} 'g'`), {
      label: 'できる食塩水の食塩',
      goal: 'まぜたあとの、食塩の量を出す',
      desc: `$${nd(W)}$ g の ${td(c)}% だから、$${nd(M)}$ g`,
      fig: fig(5),
      quiz: askT('できる食塩水の、食塩の量は？', `$${nd(W)}×${pc(c)}=${nd(M)}$（g）`, [
        [`$${nd(c)}$ g`, `${td(c)} は濃度だよ。${td(c)} g になるのは、100 g のときだね`],
        [`$${nd(W)}×${nd(c)}=${nd(qmul(W, c))}$（g）`, '食塩水よりも、食塩のほうが重くなってしまうよ'],
      ]),
    });
    /* 食塩の量の和。水には食塩が無いので、その項は書かない */
    const sum = !a.n ? pc(b, 'y') : !b.n ? pc(a, 'x') : `${pc(a, 'x')}+${pc(b, 'y')}`;
    f.eq(1, {
      raw: a.n && b.n ? cardEq(pc(a, 'x'), `+${pc(b, 'y')}`, nd(M), '②') : eq(a.n ? `&x{${pc(a, 'x')}}` : `&y{${pc(b, 'y')}}`, `&c{${nd(M)}}`, '=', { tag: '②' }),
      fig: fig(6),
      label: '食塩の式をつくる',
      desc: a.n && b.n ? `まぜる前の食塩を合わせると、まぜたあとの食塩 $${nd(M)}$ g と等しい` : `水の食塩は 0 g。だから、${a.n ? A : B}の食塩が、そのまま、まぜたあとの食塩 $${nd(M)}$ g になる`,
      quiz: askE('「食塩の量」の式は、どれ？', `${sum}=${nd(M)}`, [
        [`${nd(a)}+${nd(b)}=${nd(c)}`, a.n ? `濃度どうしは、たせないよ。${td(a)}% と ${td(b)}% をまぜても、${td(qadd(a, b))}% にはならないね` : '濃度をたすのではなく、食塩の量（g）をたすよ'],
        [`${sum}=${nd(c)}`, `左辺は食塩の重さ。右辺の ${td(c)} は濃度だよ`],
        [`${sum}=${nd(W)}`, `$${nd(W)}$ g は、食塩水全体の重さだよ`],
      ]),
      why: why('なぜ、食塩の量で式をつくるの？', '濃度はたせない。でも、**食塩の重さは、まぜても増えも減りもしない**。だから、たして ＝ でむすべる。', [{ play: [0, 0.25, 0.5, 0.75, 1].map((u) => (ok ? mixing(num(x), num(a), num(y), num(b), u) : mixing(50, num(a), 50, num(b), u))), note: '下の帯に注目しよう。まぜると、2本の帯がそのままつながる', ms: 800 }]),
    });
    f.tidy({
      label: '両辺を100倍する',
      badge: '×100',
      goal: '分数をなくして、整数だけの式にする',
      desc: '②の両辺に 100 をかける。分母の 100 が消える',
      fig: fig(7),
      quiz: askE('②の両辺を 100 倍すると？', `${lin(a, b)}=${nd(qmul(M, H))}`, [
        [`${lin(a, b)}=${nd(M)}`, '右辺にも、わすれずに 100 をかけよう'],
        [`${lin(qmul(a, H), qmul(b, H))}=${nd(qmul(M, H))}`, '分数に 100 をかけると、分母の 100 が消えるよ'],
      ]),
      why: why('なぜ、100 をかけていいの？', '等しいものに同じ数をかけても、**等しいまま**だから。', [{ lines: ctr(`${pc(lead, lv)}×100=${nx(lead, lv)}`), note: '分母の 100 と、かけた 100 が約分される' }], '右辺にも 100 をかける。かけわすれが、いちばん多いまちがい。'),
    });
    f.solve((v) => fig(7, v));
    const [sa, sb2] = [saltOf(a, x), saltOf(b, y)];
    const lines = [name('食塩水の重さ', `${nd(x)}+${pd(y)}=${nd(W)}`), name('食塩の量', `${nd(sa)}+${pd(sb2)}=${nd(M)}`)];
    if (!ok) {
      const [q, z] = isPos(x) ? [y, B] : [x, A];
      f.check(lines, { ok: false, fig: fig(7, r), desc: `計算は合っている。でも、${z}が $${nd(q)}$ g は、おかしい`, why: fitPos('重さ') });
      return f.none(q.n ? `この数だと、${z}の重さが負の数になる` : `この数だと、${z}は 0 g。まぜることにならない`, { desc: 'まぜても、この濃度にはできない', check: `まぜたあとの濃度は、かならず ${td(a)}% と ${td(b)}% の**間**になる。${td(c)}% は、その間に入っていない。` });
    }
    f.check(lines, { fig: fig(7, r), desc: 'どちらも 0 より大きい。重さも、食塩の量も、問題と合う', why: fitPos('重さ') });
    f.answer(`${A} **${td(x)} g**${about(x, 'g')}、${B} **${td(y)} g**${about(y, 'g')}`, {
      desc: `$x$ は${A}、$y$ は${B}の重さ。単位の g をつけて答える`,
      quiz: askAns(`${A} $${nd(x)}$ g、${B} $${nd(y)}$ g`, [
        nd(x) !== nd(y) && [`${A} $${nd(y)}$ g、${B} $${nd(x)}$ g`, '$x$ は、どちらの重さだったかな？'],
        [`${A} $${nd(sa)}$ g、${B} $${nd(sb2)}$ g`, 'それは、食塩の量だよ。きかれているのは、食塩水の重さだね'],
      ]),
    });
    const [da, db] = [qsub(c, a), qsub(b, c)].map((q) => (q.n < 0 ? Q(-q.n, q.d) : q));
    return f.done(`べつの見方：${td(c)}% との差は、${A}が $${nd(da)}$、${B}が $${nd(db)}$。重さをかけると $${nd(da)}×${pd(x)}=${nd(qmul(da, x))}$ と $${nd(db)}×${pd(y)}=${nd(qmul(db, y))}$ で、うすい分とこい分がつりあう。`);
  },
};

interface Salt2P {
  p: Rat;
  q: Rat;
  c: Rat;
  r: Rat;
  s: Rat;
  d: Rat;
}
export const salt2: Word<Salt2P> = {
  kind: {
    k: 'salt2',
    name: '2通りの量でまぜる',
    group: '食塩水・成分',
    sub: 'もとの濃度を求める',
    form: '濃度の分からない食塩水 A、B がある。\nA {0} g と B {1} g で {2}%。\nA {3} g と B {4} g で {5}%',
    f: [
      { name: '1回目の A の重さ', ops: '.', size: 's' },
      { name: '1回目の B の重さ', ops: '.', size: 's' },
      { name: '1回目の濃度', ops: '.', size: 's' },
      { name: '2回目の A の重さ', ops: '.', size: 's' },
      { name: '2回目の B の重さ', ops: '.', size: 's' },
      { name: '2回目の濃度', ops: '.', size: 's' },
    ],
    ex: [vals('salt2', [200, 300, 8, 300, 200, 7]), vals('salt2', [100, 200, 10, 200, 100, 8]), vals('salt2', [300, 100, 6, 100, 300, 10])],
    note: 'A と B の濃度を求める',
  },
  make: (t) =>
    until(() => {
      const x = t.ri(2, 16),
        y = t.ri(2, 20),
        [p, q] = t.pick([[1, 2], [2, 3], [1, 3], [1, 4], [2, 1], [3, 2], [3, 1]] as const),
        [r, s] = t.chance(0.6) ? [q, p] : t.pick([[1, 1], [2, 1], [3, 1], [1, 2]] as const);
      const c = (p * x + q * y) / (p + q),
        d = (r * x + s * y) / (r + s);
      return Math.abs(x - y) >= 3 && p * s !== q * r && c % 1 === 0 && d % 1 === 0 && vals('salt2', [p * 100, q * 100, c, r * 100, s * 100, d]);
    }),
  read: (v) => {
    const [p, q, c, r, s, d] = v.f.map((x, i) => rNum(x, salt2.kind.f[i].name, { min: 0, max: i % 3 === 2 ? 100 : 100000, noFrac: true }));
    for (const [i, z] of [p, q, r, s].entries()) if (z.n <= 0) throw new UserError(`${salt2.kind.f[[0, 1, 3, 4][i]].name}は、0 より大きい数にしてください`);
    if (!cramer(p, q, 1, r, s, 1)) throw new UserError('1回目と2回目が、同じ割合でまぜたことになっています。これでは1つに決まらないので、重さを変えてください');
    return { p, q, c, r, s, d };
  },
  text: (z) => `A ${td(z.p)}gとB ${td(z.q)}gで${td(z.c)}%、A ${td(z.r)}gとB ${td(z.s)}gで${td(z.d)}%の食塩水`,
  ask: (z) => `濃度の分からない、2種類の食塩水 A、B がある。A を ${td(z.p)} g と B を ${td(z.q)} g まぜると、濃度は ${td(z.c)}% になった。A を ${td(z.r)} g と B を ${td(z.s)} g まぜると、濃度は ${td(z.d)}% になった。A と B の濃度は、それぞれ何%？`,
  start: () => 'A と B の濃度を求める',
  solve(z) {
    const { p, q, c, r: g, s, d } = z,
      W1 = qadd(p, q),
      W2 = qadd(g, s),
      M1 = saltOf(c, W1),
      M2 = saltOf(d, W2);
    const r = cramer(p, q, qmul(M1, H), g, s, qmul(M2, H))!,
      { x, y } = r;
    const T = (w: Rat, v: string): string => nx(qdiv(w, H), v);
    const f = new Flow(new Simul(`${T(p, 'x')}+${T(q, 'y')}=${nd(M1)}`, `${T(g, 'x')}+${T(s, 'y')}=${nd(M2)}`));
    const valid = (n: Rat): boolean => n.n >= 0 && num(n) <= 100;
    const ok = valid(x) && valid(y);
    /* part は、いま書いている回の食塩を、いくつ目まで書いたか（A → B → まぜたあと） */
    const fig = (k: number, v: Kn = {}, part = 3): Scene => {
      const known = !!(v.x && v.y && ok);
      const [cx, cy] = known ? [num(x), num(y)] : [8, 12];
      const line = (id: string, w1: Rat, w2: Rat, W: Rat, cc: Rat, M: Rat, on: number, hot: boolean) => (yy: number) => {
        const [ma, mb] = [num(w1) * cx, num(w2) * cy],
          sb = Math.max(ma + mb, 0.001);
        const sv = (w: Rat, n: Rat | undefined, l: string, j: number): string => (n ? `${nd(saltOf(n, w))} 'g'` : on >= j ? `${T(w, l)} 'g'` : k ? '食塩 ？' : '');
        return cups(id, [
          { conc: cx, text: v.x ? `${nd(v.x)}"%"` : k ? `x"%"` : '"A" ？', weight: `"A "${nd(w1)} 'g'`, pen: k ? 'a' : 'g', level: (0.92 * num(w1)) / num(W), salt: { k: ma / sb, v: sv(w1, v.x, 'x', 1), pens: ['a'], hot } },
          { conc: cy, text: v.y ? `${nd(v.y)}"%"` : k ? `y"%"` : '"B" ？', weight: `"B "${nd(w2)} 'g'`, pen: k ? 'c' : 'g', level: (0.92 * num(w2)) / num(W), salt: { k: mb / sb, v: sv(w2, v.y, 'y', 2), pens: ['c'], hot } },
          { conc: num(cc), text: `${nd(cc)}"%"`, weight: `${nd(W)} 'g'`, level: 0.92, salt: { k: 1, v: on >= 3 || known ? `${nd(M)} 'g'` : k ? '食塩 ？' : '', split: [ma / sb, mb / sb], pens: ['a', 'c'], hot } },
        ], { y: yy, ops: ['+', '→'], saltOps: hot ? ['+', '='] : [null, null], h: 40, ...([p, q, g, s].some((n) => nd(qdiv(n, H)).includes('[')) ? { tall: true } : {}) });
      };
      return sheet(`A と B を2通りの量でまぜる図。1回目は ${td(c)}%、2回目は ${td(d)}%${k ? `。A は ${v.x ? td(v.x) : 'x'}%、B は ${v.y ? td(v.y) : 'y'}%` : ''}`, [line('p', p, q, W1, c, M1, k > 2 ? 3 : k === 2 ? part : 0, k === 3 || v.on === 0 || !!v.both), line('q', g, s, W2, d, M2, k > 4 ? 3 : k === 4 ? part : 0, k === 5 || v.on === 1 || !!v.both)], { gap: 10 });
    };
    f.draw({ fig: fig(0), desc: '上が1回目、下が2回目。A と B の濃度は、どちらの回も同じ' });
    f.let('A の濃度', '%', 'B の濃度', '%', {
      fig: fig(1),
      quiz: askXY('A の濃度 と B の濃度', [
        ['A の重さ と B の重さ', '重さは、2回とも分かっているよ'],
        ['1回目の濃度 と 2回目の濃度', 'どちらも、問題に書いてあるよ'],
      ]),
      why: why('まぜた濃度は、A と B の平均ではないの？', '同じ重さずつまぜたときだけ、平均になる。**重さがちがうと、多いほうに近づく**。', [{ play: [0, 0.25, 0.5, 0.75, 1].map((u) => mixing(100, 5, 300, 13, u)), note: '5% を 100 g、13% を 300 g まぜると 11%。真ん中の 9% ではなく、多く入れた 13% に近い', ms: 800 }]),
    });
    const one = (i: 0 | 1): void => {
      const [w1, w2, W, cc, M] = i ? [g, s, W2, d, M2] : [p, q, W1, c, M1],
        n = i ? '2回目' : '1回目',
        o = i ? M1 : M2;
      const [la, lb, lm] = [name('A の食塩', `${T(w1, 'x')} 'g'`), name('B の食塩', `${T(w2, 'y')} 'g'`), name('まぜたあとの食塩', `${nd(M)} 'g'`)];
      f.put2({
        label: `${n}の食塩の量`,
        goal: `${n}の、食塩の量を3つとも書く`,
        desc: `A は $${nd(w1)}×[x/100]=${T(w1, 'x')}$。まぜたあとは $${nd(W)}×${pc(cc)}=${nd(M)}$`,
        quiz: askE(`$x$% の A ${td(w1)} g の、食塩の量は？`, T(w1, 'x'), [
          [nx(w1, 'x'), `$x$% は $[x/100]$ だよ。100 でわるのを、わすれていないかな`],
          [`${nd(w1)}+x`, '重さと濃度は、たせないよ'],
          [`[${nd(w1)}/x]`, '濃度が高いほど、食塩は多くなるはずだよ'],
        ]),
      }, [
        { lines: [la], o: { label: 'A の食塩', desc: `$${nd(w1)}$ g の $x$% が食塩。$${nd(w1)}×[x/100]=${T(w1, 'x')}$`, fig: fig(2 + i * 2, {}, 1), ...(i ? {} : { why: why('なぜ、100 でわるの？', `$x$% は、$[x/100]$ のこと。`, [{ lines: ctr(`${nd(w1)}×[x/100]=${T(w1, 'x')}`), note: `たとえば $x=10$ なら、${td(w1)} g の 10% で $${nd(qdiv(w1, Q(10)))}$ g。$${T(w1, 'x')}$ の $x$ に 10 を入れた数と同じ` }]) }) } },
        { lines: [la, lb], o: { label: 'B の食塩', desc: `$${nd(w2)}$ g の $y$% が食塩。$${nd(w2)}×[y/100]=${T(w2, 'y')}$`, fig: fig(2 + i * 2, {}, 2) } },
        { lines: [la, lb, lm], o: { label: 'まぜたあとの食塩', desc: `食塩水は合わせて $${nd(W)}$ g で、濃度は ${td(cc)}%。$${nd(W)}×${pc(cc)}=${nd(M)}$`, fig: fig(2 + i * 2) } },
      ]);
      f.eq(i, {
        fig: fig(3 + i * 2),
        label: `${n}の式をつくる`,
        desc: `A の食塩と B の食塩を合わせると、まぜたあとの食塩 $${nd(M)}$ g`,
        quiz: askE(`${n}の、食塩の量の式は、どれ？`, `${T(w1, 'x')}+${T(w2, 'y')}=${nd(M)}`, [
          [`[(x+y)/2]=${nd(cc)}`, '濃度は、平均にはならないよ。重さがちがうね'],
          [`${T(w1, 'x')}+${T(w2, 'y')}=${nd(cc)}`, `${td(cc)} は濃度だよ。左辺は、食塩の重さだね`],
          [`${T(w1, 'x')}+${T(w2, 'y')}=${nd(W)}`, `$${nd(W)}$ g は、食塩水全体の重さだよ`],
          nd(o) !== nd(M) && [`${T(w1, 'x')}+${T(w2, 'y')}=${nd(o)}`, `それは、${i ? '1' : '2'}回目の食塩の量だよ`],
        ]),
        ...(i ? {} : { why: why('なぜ、食塩の量で式をつくるの？', '濃度はたせない。でも、**食塩の重さは、まぜても増えも減りもしない**。だから、たして ＝ でむすべる。', [{ play: [0, 0.25, 0.5, 0.75, 1].map((u) => mixing(100, 6, 150, 12, u)), note: '下の帯に注目しよう。まぜると、2本の帯がそのままつながる', ms: 800 }]) }),
      });
    };
    one(0);
    one(1);
    f.solve((v) => fig(6, v));
    const lines = [name('1回目の食塩', `${nd(saltOf(x, p))}+${pd(saltOf(y, q))}=${nd(M1)}`), name('2回目の食塩', `${nd(saltOf(x, g))}+${pd(saltOf(y, s))}=${nd(M2)}`)];
    const wf = whyFit('濃度は、**0% から 100% まで**でないとおかしい。', '解が負の数や 100 より大きい数になったら、そんな食塩水は無い。', [{ text: `また、${td(c)}% と ${td(d)}% は、A の濃度と B の濃度の**間**にあるはず。` }]);
    if (!ok) {
      f.check(lines, { ok: false, fig: fig(6, r), desc: `計算は合っている。でも、A が $${nd(x)}$%、B が $${nd(y)}$% は、おかしい`, why: wf });
      return f.none('この数だと、濃度が 0% から 100% の間にならない', { desc: '式の解が、いつも答えになるとはかぎらない', check: 'まぜる重さの変え方にくらべて、濃度が変わりすぎている。2回の濃度を見直そう。' });
    }
    f.check(lines, { fig: fig(6, r), desc: '1回目も2回目も、食塩の量が合う', why: wf });
    f.answer(`A **${td(x)}%**${about(x, '%')}、B **${td(y)}%**${about(y, '%')}`, {
      desc: '$x$ は A の濃度、$y$ は B の濃度。% をつけて答える',
      quiz: askAns(`A $${nd(x)}$%、B $${nd(y)}$%`, [
        nd(x) !== nd(y) && [`A $${nd(y)}$%、B $${nd(x)}$%`, '$x$ は、どちらの濃度だったかな？'],
        [`A $${nd(x)}$ g、B $${nd(y)}$ g`, 'きかれているのは濃度だよ。単位を見直そう'],
      ]),
    });
    if (qsub(x, y).n === 0) return f.done('A と B の濃度が同じなので、どんな量でまぜても、濃度は変わらない。1回目と2回目の濃度が同じことと合う。');
    const gap = (m: Rat, n: Rat): Rat => (num(m) < num(n) ? qsub(n, m) : qsub(m, n));
    const bal = (n: string, cc: Rat, w1: Rat, w2: Rat): string => `${n}の ${td(cc)}% との差は、A が $${nd(gap(cc, x))}$、B が $${nd(gap(cc, y))}$。重さをかけると $${nd(gap(cc, x))}×${nd(w1)}=${nd(qmul(gap(cc, x), w1))}$ と $${nd(gap(cc, y))}×${nd(w2)}=${nd(qmul(gap(cc, y), w2))}$`;
    return f.done(`べつの見方：${bal('1回目', c, p, q)}。${bal('2回目', d, g, s)}。どちらの回も、うすい分とこい分がつりあう。`);
  },
};
