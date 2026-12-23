/* 計算する型の解き方：多項式の計算（calc）・単項式の乗除（mono）・A と B の計算（two・ab）・（　）に入る式（hole）。画面には依存しない。 */
import { Q, qabs, qeq, qmul, qneg, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { lookOf, plainMx, sameExpr, sumLike, term1, termMx, tid, type Term } from '../../kit/algebra.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { calc, calc0, ctr, type Line } from '../../kit/line.ts';
import { monoCalc, monoCheck, monoMx, monoPic, readMono, type MonoEx } from '../../kit/monocalc.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { nodesOf, rExpr, type Vals } from '../../kit/vals.ts';
import { evalQ, parseE, varsOf, type E } from '../../math/ast.ts';
import { grid, mWidth, mx, row, sym, type M } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { monoKey, monoMx as litMx, pMxs, toPoly } from '../../math/poly.ts';
import { Calc, chu2, firstLook, ndsMx, nodes, polyCheck, varsNd, type G, type Nd, type T } from './calc.ts';
import { Stage, withStage, type Blk, type Zone } from './tiles.ts';
import { AZ, valOf } from './whys.ts';
import { pickEnv } from '../../kit/fracexp.ts';

const err = (m: string): UserError => new UserError(m);
/** 欄の式を読む。文字は3種類まで */
export function readExpr(v: Vals, i: number, name: string, max: number = 21): E {
  const e = rExpr(v.f[i], name, { vars: AZ });
  if (varsOf(e).length > 3) throw err(`${name}の文字が多すぎます。3種類までにしてください`);
  if (mWidth(mx(srcOf(e))) > max) throw err(`${name}が長すぎます。項をへらしてください`);
  return e;
}
const srcOf = (e: E): string => {
  try {
    return ndsMx(nodes(e), null);
  } catch {
    return '';
  }
};
const DONE = 'これ以上まとめられない形になった！';
/** 答えの文。分数の形なら、項ごとに分けた書き方もそえる */
export const ansText = (m: string, split: string): string => (split && split !== m ? `$${m}$\n（$${split}$ でもよい）` : `$${m}$`);

/* ---- 多項式の計算 ---- */

export function solveCalc(e: E): KitSolution {
  const vars = varsOf(e).sort();
  return chu2(
    withStage(vars, (st) => {
      const b = steps(),
        c = new Calc(b, nodes(e), { stage: st, vars, bars: !st });
      b.start(calc0(c.mx()), { label: '問題の式', ...firstLook(c.root), ...c.startFig() });
      const r = c.run();
      return b.done({ answer: ansText(r.mx, r.split), check: polyCheck(e, vars, r.mx), doneGoal: DONE });
    }),
  );
}

/* ---- 単項式の乗除 ---- */

export function solveMono(ex: MonoEx): KitSolution {
  const b = steps(),
    pic = monoPic(ex);
  const div = ex.fs.some((f) => f.o === '/'),
    pow = ex.fs.some((f) => f.pow > 1),
    /* (3ab)² だけの式には、かける相手が無い。「数どうしをかける」とは言わない */
    only = pow && ex.fs.length === 1;
  b.start(calc0(monoMx(ex)), {
    label: '問題の式',
    desc: only ? '指数は、**かっこの中ぜんぶ**についている。何を何回かけるのかを見よう' : `${pow ? 'まず、かっこの累乗を計算しよう。' : ''}${div ? '÷ のすぐあとの式が、**わる式**。分数の形にして約分する' : '× だけの式。**数どうし・文字どうし**をかける'}`,
    goal: only ? 'かっこの累乗を、計算する' : div ? '分数の形にして、約分する' : '数と文字に分けて、かける',
    ...(pic ? { fig: pic.first } : {}),
  });
  const r = monoCalc(b, ex, { line: calc, pic });
  /* a²a³ のように、数も × も無い式では、問いが1つもつかない。答えの式から、まちがえやすい形を作ってきく */
  if (!b.asked) {
    const [t] = toPoly(parseE(nodesOf(r.mx), { what: '式', vars: 'abcdefghijklmnopqrstuvwxyz' })),
      v = Object.keys(t.m)[0];
    b.ask(
      choose('計算すると、どれ？', `$${r.mx}$`, [
        v ? [`$${pMxs([{ c: t.c, m: { ...t.m, [v]: (t.m[v] ?? 0) + 1 } }])}$`, `$${v}$ が、ぜんぶで何個かけてあるかを数えよう`] : null,
        [`$${pMxs([{ c: qmul(t.c, Q(2)), m: t.m }])}$`, '文字の前の数は、数どうしをかけたもの。文字が何個あるかとは、べつだよ'],
      ]),
    );
  }
  return b.done({ answer: r.alt ? `$${r.mx}$\n（$${r.alt}$ でもよい）` : `$${r.mx}$`, check: monoCheck(ex, r), doneGoal: '1つの式になった！' });
}
export { readMono };

/* ---- A と B ---- */

export interface PAB {
  A: E;
  B: E;
  /** A、B にかける数 */
  m: Rat;
  n: Rat;
  col: boolean;
  /** B−A のとき */
  swap: boolean;
}
/** 「2A−3B」のような、式の名前で書いた式 */
export function nameMx(p: PAB): string {
  const [x, y] = p.swap ? ['B', 'A'] : ['A', 'B'];
  const c = (k: Rat, l: string, lead: boolean): string => `${k.n < 0 ? '-' : lead ? '' : '+'}${qeq(qabs(k), Q(1)) ? '' : nMx(qabs(k))}${l}`;
  return c(p.m, x, true) + c(p.n, y, false);
}
export const termsIn = (e: E, name: string): T[] => {
  const a = nodes(e);
  if (!a.every((n): n is T => n.k === 't' && n.raw === undefined)) throw err(`${/式$/.test(name) ? name : `${name} の式`}は、2x−3y のように、かっこの無い形で入れてください`);
  if (a.some((t) => t.c.n === 0)) throw err(`${/式$/.test(name) ? name : `${name} の式`}に、0 の項があります。0 ではない、2x−3y のような式を入れてください`);
  return a;
};
export function checkAB(p: PAB): void {
  const a = termsIn(p.A, 'A'),
    b = termsIn(p.B, 'B');
  if (new Set([...varsNd(a), ...varsNd(b)]).size > 3) throw err('文字は、A と B を合わせて3種類までにしてください');
  if (!varsNd(a).length && !varsNd(b).length) throw err('A か B に、2x−3y のような文字の式を入れてください');
  if (p.col) {
    const n = new Set([...a, ...b].map((t) => monoKey(t.m))).size;
    if (n > 4) throw err('項の種類が多すぎて、たてにならべられません。項をへらすか、「よこに書いて」をえらんでください');
    for (const x of [a, b]) if (new Set(x.map((t) => monoKey(t.m))).size < x.length) throw err('A と B は、同類項をまとめてから入れてください');
    if ([...a, ...b].some((t) => t.c.d !== 1)) throw err('たての計算では、係数を整数か小数にしてください');
  }
}
const sub = (A: readonly Term[], B: readonly Term[], p: PAB): Nd[] => {
  const g = (ts: readonly Term[], c: Rat): G => ({ k: 'g', id: tid(), c, how: qeq(qabs(c), Q(1)) ? 'plain' : 'head', in: ts.map((t) => ({ ...t })) });
  return p.swap ? [g(B, p.m), g(A, p.n)] : [g(A, p.m), g(B, p.n)];
};
const valueCheck = (p: PAB, vars: readonly string[], ans: string): string => {
  const f = (env: Record<string, Rat>): Rat => {
    const a = evalQ(p.A, env),
      b = evalQ(p.B, env),
      [x, y] = p.swap ? [b, a] : [a, b];
    const s = qmul(p.m, x),
      t = qmul(p.n, y);
    return Q(s.n * t.d + t.n * s.d, s.d * t.d);
  };
  const hit = pickEnv(vars, f, (v) => v.d === 1 && v.n !== 0) ?? pickEnv(vars, f);
  if (!hit) return `答えは $${ans}$。符号を、もう一度見直そう`;
  const v = valOf(ans, hit.env);
  if (!qeq(v, hit.v)) throw new Error('A と B の計算が合わない');
  return `${hit.text} なら、$A=${nMx(evalQ(p.A, hit.env))}$、$B=${nMx(evalQ(p.B, hit.env))}$ で、$${nameMx(p)}=${nMx(hit.v)}$。\n答えの $${ans}$ も $${nMx(v)}$ で、同じ！`;
};

export function solveAB(p: PAB): KitSolution {
  if (p.col) return solveCol(p);
  const vars = [...new Set([...varsOf(p.A), ...varsOf(p.B)])].sort();
  return chu2(
    withStage(vars, (st) => {
      const b = steps(),
        A = termsIn(p.A, 'A'),
        B = termsIn(p.B, 'B'),
        root = sub(A, B, p),
        name = nameMx(p);
      const [g1, g2] = root as [G, G];
      const look = lookOf(vars);
      const c = new Calc(b, root, { stage: st, vars });
      const [n1, n2] = p.swap ? ['B', 'A'] : ['A', 'B'];
      const box = (g: G, top: string): Zone => ({ id: g.id, rows: [(g.in as T[]).map((t) => st!.blk(t))], frame: true, top });
      b.start(calc0(name), {
        label: '問題の式',
        desc: `$A$ と $B$ は、式につけた名前。それぞれの式を入れて計算する`,
        goal: `$A$、$B$ に式を入れて、計算する`,
        ...(st ? st.show([box(g1, n1), box(g2, n2)], `A と B の式をタイルで表した図`) : {}),
      });
      /* かっこを忘れた式。3×3x−y のように、はじめの項にだけ数がかかる */
      const bare = (x: G, k: Rat, lead: boolean): string => {
        const one = qeq(qabs(k), Q(1)),
          s = plainMx(x.in as T[]),
          t = termMx((x.in as T[])[0]);
        const head = s.startsWith('-') && !(one && lead && k.n > 0) ? `(${t})${s.slice(t.length)}` : s;
        return `${k.n < 0 ? '-' : lead ? '' : '+'}${one ? '' : `${nMx(qabs(k))}×`}${head}`;
      };
      const okS = ndsMx(root, null);
      const back: Nd[] = [{ ...g2, c: g1.c }, { ...g1, c: g2.c }];
      const flip = ndsMx([g1, { ...g2, c: qneg(g2.c) }], null);
      const x2 = plainMx(g2.in as T[]);
      b.add(calc(ndsMx(root, look)), {
        label: 'A、B に式を入れる',
        goal: '式を、かっこをつけたまま入れる',
        desc: `$${n1}$ は $${plainMx(g1.in as T[])}$、$${n2}$ は $${x2}$。どちらもかっこでくるんで入れる`,
        why: why('なぜ、かっこをつけて入れるの？', `$${n2}$ は、$${x2}$ という**ひとまとまり**。かっこが無いと、うしろの項に前の符号や数がきかなくなる。`, [
          { lines: [calc0(`${p.n.n < 0 ? '-' : '+'}${qeq(qabs(p.n), Q(1)) ? '' : nMx(qabs(p.n))}${n2}`), calc(ndsMx([g2], null).replace(/^(?!-)/, '+'))], note: '前についた符号や数は、$' + n2 + '$ の全部の項にきく' },
          { text: '$10-B$ で $B=3+2$ のとき、$10-(3+2)=5$。かっこを忘れて $10-3+2$ とすると、$9$ になってしまう。' },
        ], 'ひくほうの式のかっこを忘れるまちがいが、とても多い。'),
        quiz: choose('A と B に式を入れると、どれ？', `$${okS}$`, [
          [`$${bare(g1, p.m, true)}${bare(g2, p.n, false)}$`, '式はひとまとまり。かっこをつけて入れよう'],
          !sameExpr(ndsMx(back, null), okS) && [`$${ndsMx(back, null)}$`, 'A と B が、入れかわっていないかな'],
          [`$${flip}$`, `$${name}$ の、まん中の符号をたしかめよう`],
        ], undefined, sameExpr),
        ...(st ? st.show(c.zones(), 'A と B の式をかっこでくるんで入れた図') : {}),
      });
      const r = c.run();
      return b.done({ answer: ansText(r.mx, r.split), check: valueCheck(p, vars, r.mx), doneGoal: DONE });
    }),
  );
}

/** たてにならべた計算 */
function solveCol(p: PAB): KitSolution {
  const vars = [...new Set([...varsOf(p.A), ...varsOf(p.B)])].sort();
  const minus = p.n.n < 0;
  return chu2(
    withStage(vars, (st) => {
      const b = steps(),
        A = termsIn(p.A, 'A'),
        B = termsIn(p.B, 'B'),
        [up, dn] = p.swap ? [B, A] : [A, B],
        [n1, n2] = p.swap ? ['B', 'A'] : ['A', 'B'],
        look = lookOf(vars),
        name = nameMx(p);
      const ks = [...new Set([...up, ...dn].map((t) => monoKey(t.m)))];
      /* 定数項は、いちばん右 */
      ks.sort((x, y) => (x ? 0 : 1) - (y ? 0 : 1));
      const at = (a: readonly Term[], k: string): Term | null => a.find((t) => monoKey(t.m) === k) ?? null;
      const chip = (t: Term, lead: boolean): string => `&${look(t.m)}@${t.id}{${t.c.n < 0 || lead ? '' : '+'}${termMx(t)}}`;
      const cells = (a: readonly Term[]): (M | null)[] => {
        const f = a.length ? ks.findIndex((k) => at(a, k)) : -1;
        return ks.map((k, i) => {
          const t = at(a, k);
          return t ? (i === f ? headless(mx(chip(t, true))) : mx(chip(t, false))) : null;
        });
      };
      const table = (d: readonly Term[], s: string, res?: readonly Term[]): Line => ctr(grid([[mx('""'), ...cells(up)], [mx(`"${s}）"`), ...cells(d)], ...(res ? [[null, ...cells(res)]] : [])], { align: 'l' + 'r'.repeat(ks.length), rules: [2] }));
      const zone = (z: Partial<Zone> & { rows: Zone['rows'] }): Zone => ({ id: 'c', ...z });
      const rowOf = (a: readonly Term[]): (Blk | null)[] => ks.map((k) => (at(a, k) ? st!.blk(at(a, k)!) : null));
      const list = (a: readonly Term[]): string => `$${plainMx(a)}$`;
      b.start(calc0(name), {
        label: '問題の式',
        desc: '$A$ と $B$ を、たてにならべて計算する',
        goal: '同類項をそろえて、たてに計算する',
        ...(st ? st.show([{ id: 'a', rows: [up.map((t) => st.blk(t))], frame: true, top: n1 }, { id: 'b', rows: [dn.map((t) => st.blk(t))], frame: true, top: n2 }], 'A と B の式をタイルで表した図') : {}),
      });
      const miss = ks.some((k) => !at(up, k) || !at(dn, k));
      /* 上と下の両方にある項。1つも無いとき（x−3y と 1 など）は、「どこに書く？」の聞き方を変える */
      const both = ks.find((k) => at(up, k) && at(dn, k)),
        first = both === undefined ? null : at(dn, both);
      b.add(table(dn, minus ? '−' : '＋'), {
        label: 'たてにならべる',
        goal: '同類項が、たてにそろうようにならべる',
        desc: `$${n1}$ の下に $${n2}$ を書く。同類項の位置をそろえる${miss ? '。無い項の所は、あけておく' : ''}`,
        why: why('なぜ、位置をそろえるの？', 'たてに見て計算できるのは、**同類項どうし**だけ。数の筆算で、位をそろえるのと同じ。', [{ lines: ctr(grid([['', '1', '2', '3'], ['＋）', '', '4', '5'], ['', '1', '6', '8']], { align: 'lrrr', rules: [2] })), note: '数の筆算も、一の位は一の位の下に書く' }], '式に無い項があるときは、そこをあけておこう。左からつめて書くと、ちがう種類の項がならんでしまう。'),
        quiz: first ? choose(`$${termMx(first)}$ は、どの項の下に書く？`, `$${termMx(at(up, monoKey(first.m))!)}$ の下`, up.filter((t) => monoKey(t.m) !== monoKey(first.m)).map((t) => [`$${termMx(t)}$ の下`, '文字の部分が同じ項の下に書くよ']))
          : choose(`$${termMx(dn[0])}$ は、どこに書く？`, 'だれの下でもない、あいている所', up.map((t) => [`$${termMx(t)}$ の下`, '文字の部分がちがう項は、たてにならべても計算できないよ'])),
        merge: {},
        ...(st ? st.show([zone({ rows: [rowOf(up), rowOf(dn)], side: [n1, minus ? `-${n2}` : n2], feet: ks.map(() => '') })], '同類項の位置をそろえて、たてにならべたタイル') : {}),
      });
      let D: Term[] = dn;
      if (minus) {
        D = dn.map((t) => ({ ...t, c: qneg(t.c) }));
        if (st) for (const t of D) st.put(t.id, Stage.turn(st.tiles(t)));
        const half = dn.map((t, i) => (i ? t : { ...t, c: qneg(t.c) }));
        b.add(table(D, '＋'), {
          label: 'ひく式の符号を変える',
          goal: 'ひき算を、たし算になおす',
          desc: `$${n2}$ の全部の項の符号を変えて、たし算にする。${list(dn)} は ${list(D)} になる`,
          flip: D.map((t) => t.id),
          merge: {},
          why: why('なぜ、全部の符号を変えるの？', `$${n2}$ を**まるごと**ひくから。ひくことは、符号を変えてたすことと同じ。`, [
            { lines: [calc0(`-(${plainMx(dn)})`), calc(plainMx(D))], note: 'よこに書いたときの、かっこをはずす手と同じ' },
            { text: '符号を変えておくと、あとは、たてにたすだけになる。' },
          ], 'はじめの項だけでなく、うしろの項の符号も変えよう。'),
          quiz: choose('下の式の符号を変えて、たし算にすると？', list(D), [
            dn.length > 1 && [list(half), 'うしろの項の符号も、全部変えるよ'],
            [list(dn), 'もとのままだよ。ひき算をたし算にするには？'],
          ], undefined, sameExpr),
          ...(st ? st.show([zone({ rows: [rowOf(up), rowOf(D)], side: [n1, `-${n2}`], feet: ks.map(() => '') })], '下の行のタイルを、全部うら返した図') : {}),
        });
      }
      const all = ks.map((k) => [at(up, k), at(D, k)].filter((t): t is Term => !!t));
      const res = all.map((x) => (x.length > 1 ? sumLike(x).ts[0] : { ...x[0], id: tid() }));
      const left = res.filter((t) => t.c.n !== 0),
        ans = left.length ? left : [term1(0)];
      const wrong = ks.map((_k, i) => (all[i].length > 1 ? { ...res[i], c: Q(all[i][0].c.n * all[i][1].c.d - all[i][1].c.n * all[i][0].c.d, all[i][0].c.d * all[i][1].c.d) } : res[i])).filter((t) => t.c.n !== 0);
      const one = ks.findIndex((_, i) => all[i].length > 1 && all[i][1].c.n !== 0 && res[i].c.n !== 0);
      const near = one >= 0 ? res.map((t, i) => (i === one ? { ...t, c: Q(all[i][0].c.n * all[i][1].c.d - all[i][1].c.n * all[i][0].c.d, all[i][0].c.d * all[i][1].c.d) } : t)).filter((t) => t.c.n !== 0) : null;
      b.group({ label: '列ごとに計算する', goal: 'たてに見て、同類項どうしを計算する', desc: ks.map((_, i) => (all[i].length > 1 ? `$${plainMx(all[i])}=${res[i].c.n ? termMx(res[i]) : '0'}$` : `$${termMx(res[i])}$ はそのまま`)).join('、') });
      b.ask(choose('列ごとに計算すると、どれ？', `$${plainMx(ans)}$`, [
        near && near.length ? [`$${plainMx(near)}$`, `$${plainMx(all[one])}$ を、符号に気をつけて計算しよう`] : null,
        wrong.length ? [`$${plainMx(wrong)}$`, 'たてに見て、たし算をしよう'] : null,
        [`$${plainMx(ans.map((t) => ({ ...t, c: qneg(t.c) })))}$`, '符号を、もう一度たしかめよう'],
      ], undefined, sameExpr));
      const posed = all.map((x) => (st ? x.map((t) => st.blk(t)) : []));
      const got: Term[] = [];
      ks.forEach((_k, i) => {
        const x = all[i],
          l = litMx(x[0].m);
        if (res[i].c.n !== 0) got.push(res[i]);
        let f = {};
        if (st) {
          const both = x.flatMap((t) => st.tiles(t)),
            plus = both.filter((t) => !t.neg),
            neg = both.filter((t) => t.neg),
            n = Math.min(plus.length, neg.length),
            base = plus.length >= neg.length ? plus : neg,
            oth = base === plus ? neg : plus,
            rest = base.slice(0, base.length - n);
          const rows = (blk: Blk): Zone => zone({ rows: [ks.map((_, j) => (j < i ? { id: res[j].id, ts: st.tiles(res[j]) } : j === i ? blk : (posed[j][0] ?? null))), ks.map((_, j) => (j > i ? (posed[j][1] ?? null) : null))], side: ['', ''], feet: ks.map((_, j) => (j < i ? (res[j].c.n ? termMx(res[j]) : '0') : j === i ? plainMx(x) : '')) });
          const via = n ? [rows({ id: res[i].id, ts: base, onto: oth.map((t, q) => [t, base[base.length - n + q].id] as const) })] : undefined;
          st.put(res[i].id, rest);
          const z = rows({ id: res[i].id, ts: rest });
          f = st.show([{ ...z, feet: ks.map((_, j) => (j <= i ? (res[j].c.n ? termMx(res[j]) : '0') : '')) }], `${i + 1} つめの列まで計算した図`, via);
        }
        b.step(table(D, '＋', got.length ? [...got] : [{ ...res[i] }]), {
          label: l ? `${mTextOf(l)} の列を計算する` : '数の列を計算する',
          desc: x.length > 1 ? `$${plainMx(x)}=${res[i].c.n ? termMx(res[i]) : '0'}$${res[i].c.n ? '' : '。0 になるので、答えには書かない'}` : `相手がいないので、$${termMx(res[i])}$ のまま`,
          merge: x.length > 1 && res[i].c.n ? { [res[i].id]: x.map((t) => t.id) } : {},
          ...f,
          ...(i === 0 ? { why: why('列ごとに計算して、いいの？', '同類項は、係数どうしを計算して1つにできる。たての列は、どれも**同類項どうし**になっている。', [{ lines: [calc0(plainMx(x)), calc(termMx(res[i]))] }, { text: 'よこに書いて、同類項を集めてからまとめるのと、同じ計算だよ。' }]) } : {}),
        });
      });
      const m = plainMx(ans);
      return b.done({ answer: `$${m}$`, check: valueCheck(p, vars, m), doneGoal: DONE });
    }),
  );
}
/** 表の2列めからは、札の + も書かれる。いちばん左の項には + を書かないので、前に、何も書かない記号を置く */
const headless = (m: M): M => row([sym('', 'u'), m]);
const mTextOf = (l: string): string => l.replace(/\^\{2\}/g, '²').replace(/\^\{3\}/g, '³').replace(/\^\{(\d)\}/g, '^$1');

/* ---- （　）に入る式 ---- */

export interface PHole {
  A: E;
  C: E;
  op: 'add' | 'sub';
}
export const HOLE = '("　　")';
export const holeMx = (p: PHole): string => {
  const a = ndsMx(nodes(p.A), null);
  return `${a}${p.op === 'add' ? '+' : '-'}${HOLE}=${ndsMx(nodes(p.C), null)}`;
};
export function checkHole(p: PHole): void {
  termsIn(p.A, '左の式');
  termsIn(p.C, '右の式');
  if (new Set([...varsOf(p.A), ...varsOf(p.C)]).size > 3) throw err('文字は、合わせて3種類までにしてください');
  if (!varsOf(p.A).length && !varsOf(p.C).length) throw err('2x−3y のような、文字のある式を入れてください');
}
export function solveHole(p: PHole): KitSolution {
  const vars = [...new Set([...varsOf(p.A), ...varsOf(p.C)])].sort(),
    add = p.op === 'add';
  return chu2(
    withStage(vars, (st) => {
      const b = steps(),
        A = termsIn(p.A, '左の式'),
        C = termsIn(p.C, '右の式');
      const g = (ts: readonly Term[], c: number): G => ({ k: 'g', id: tid(), c: Q(c), how: 'plain', in: ts.map((t) => ({ ...t })) });
      const gA = g(A, add ? -1 : 1),
        gC = g(C, add ? 1 : -1);
      const root: Nd[] = add ? [gC, gA] : [gA, gC];
      const c = new Calc(b, root, { stage: st, vars });
      const zA: Zone | null = st ? { id: gA.id, rows: [A.map((t) => st.blk({ ...t }))], frame: true } : null,
        zC: Zone | null = st ? { id: gC.id, rows: [C.map((t) => st.blk({ ...t }))], frame: true, head: '=' } : null;
      const a1 = plainMx(A),
        c1 = plainMx(C);
      b.start(ctr(holeMx(p)), {
        label: '問題の式',
        desc: `$${a1}$ ${add ? 'に、何をたすと' : 'から、何をひくと'} $${c1}$ になるか`,
        goal: '（　）を求める式をつくる',
        ...(st ? st.show([zA!, { id: 'q', rows: [], frame: true, head: add ? '+' : '-', word: '"？"' }, zC!], '左の式と、？ のわくと、右の式をタイルで表した図') : {}),
      });
      const ok = `(${c1})-(${a1})`,
        ok2 = `(${a1})-(${c1})`;
      const good = add ? ok : ok2,
        bad = add ? ok2 : ok;
      const [x, y, z] = [3, 5, 8];
      b.add(calc0(ndsMx(root, lookOf(vars))), {
        label: '（　）を求める式',
        goal: '数のときと同じように考えて、式をつくる',
        desc: add ? `（　）は、右の式から左の式をひいたもの` : `（　）は、左の式から右の式をひいたもの`,
        merge: {},
        why: why(add ? 'なぜ、ひき算で求められるの？' : 'なぜ、左から右をひくの？', add ? 'たし算の「たした数」は、**答え − はじめの数** で求められる。式でも同じ。' : 'ひき算の「ひいた数」は、**はじめの数 − 答え** で求められる。式でも同じ。', [
          { lines: add ? [ctr(`${x}+!{${y}}=${z}`), ctr(`!{${y}}=${z}-${x}`)] : [ctr(`${z}-!{${x}}=${y}`), ctr(`!{${x}}=${z}-${y}`)], note: '小さい数で考えると、どちらからどちらをひくかが分かる' },
        ], '式はかっこでくるんでから、ひくこと。'),
        quiz: choose('（　）を求める式は、どれ？', `$${good}$`, [
          [`$${bad}$`, `小さい数で考えよう。$${add ? '3+("　")=8' : '8-("　")=5'}$ なら、（　）は 3 と 5 のどっち？`],
          [`$(${c1})+(${a1})$`, add ? '$3+("　")=8$ なら、（　）は 8 より小さくなるね' : '$8-("　")=5$ なら、（　）は 8 より小さくなるね'],
          !(add ? a1 : c1).startsWith('-') && [add ? `$${c1}-${a1}$` : `$${a1}-${c1}$`, '式はひとまとまり。かっこをつけてひこう'],
        ], undefined, sameExpr),
        ...(st ? st.show(c.zones(), 'もとになる式から、もう1つの式をひく図') : {}),
      });
      const r = c.run();
      const back = add ? `(${a1})+(${r.mx})` : `(${a1})-(${r.mx})`;
      const hit = pickEnv(vars, (env) => valOf(back, env));
      if (hit && !qeq(valOf(back, hit.env), evalQ(p.C, hit.env))) throw new Error('（　）の答えが合わない');
      return b.done({ answer: ansText(r.mx, r.split), check: `（　）に入れて、計算してみよう。\n$${back}$ をまとめると $${c1}$。右の式と同じ！`, doneGoal: '（　）に入る式がわかった！' });
    }),
  );
}
