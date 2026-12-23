/* 式の値。
 *   val1 / val2   因数分解・展開をしてから代入する（どちらがよいかは、式の形から決める）
 *   sym           x+y（x−y）と xy の値から、x²+y² などを求める
 *   pmv           x+y と x−y の値から、x²−y² を求める
 * 図は「代入の流れ」。式を変形すると、計算するはこの数がへるのが見える。 */
import { Q, qadd, qeq, qmul, qneg, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { AreaFig, fitSize } from '../../figure/areafig.ts';
import { at, paper } from '../../figure/chart.ts';
import { txt, type El, type Scene } from '../../figure/scene.ts';
import { termsOf } from '../../kit/algebra.ts';
import { choose, steps, why, type Builder, type Ng } from '../../kit/build.ts';
import { Factor, factorOf, stripFig, type Fac } from '../../kit/factors.ts';
import { calc, calc0, ctr, eq, say } from '../../kit/line.ts';
import { hasPar, Multi, multOf } from '../../kit/multi.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { nodesStr, rExpr, rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import { evalQ, unpar, type E } from '../../math/ast.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { nMx, qnum } from '../../math/num.ts';
import { pMxs, pval, toPoly, type Mono, type Poly } from '../../math/poly.ts';
import { mxOf, sqMx, type FigStep, type Job, type Part } from './core.ts';
import { flowFig, LD_ROOM, Lfig, R, rectEl, inT, type FlowBox } from './figs.ts';
import { whyFirst } from './whys.ts';

type Env = Record<string, Rat>;
/** いままでにできた行の数（あとから図を付けかえるのに使う） */
const count = (b: Builder): number => b.done({ answer: '' }).S.length;
/** 展開や因数分解の手は、共通の部品がつくる。その最後の行の図を、「はこのへった図」に変える。
 *  done() は写しを返すので、覚えておいて、できあがった解答のほうに入れる */
class Late {
  private readonly figs: [number, Scene][] = [];
  set(b: Builder, from: number, fig: Scene): void {
    const n = count(b);
    if (n > from) this.figs.push([n - 1, fig]);
  }
  into(sol: KitSolution): KitSolution {
    for (const [i, fig] of this.figs) sol.S[i] = { ...sol.S[i], fig };
    return sol;
  }
}
/** 式のはじめと、かっこのはじめに来た負の数は、教科書のように、かっこをつけない：((−3)+3) → (−3+3) */
const bareLead = (s: string): string => s.replace(/(^|\()\((-(?:[\d.]+|\[[\d.]+\/[\d.]+\]))\)(?=[×+\-)]|$)/g, '$1$2').replace(/^\((-(?:[\d.]+|\[[\d.]+\/[\d.]+\]))\)\(/, '$1×(');

/* ---- 数の書き方 ---- */

/** 分数で打たれた数は分数、ほかは小数で書く */
class Num {
  readonly dec: boolean;
  constructor(dec: boolean) {
    this.dec = dec;
  }
  s(v: Rat): string {
    return nMx(v, this.dec);
  }
  /** 式の中に代入するとき（負の数はかっこ） */
  p(v: Rat, pow = false): string {
    const s = this.s(v);
    return v.n < 0 || (pow && s.includes('[')) ? `(${s})` : s;
  }
  sg(v: Rat): string {
    return v.n < 0 ? this.s(v) : `+${this.s(v)}`;
  }
}
const subMono = (m: Mono, env: Env, N: Num): string[] => Object.entries(m).map(([k, n]) => (n === 1 ? N.p(env[k]) : `${N.p(env[k], true)}^${n}`));
/** 1つの項に代入した形（4x → 4×98）。bare なら、代入する数のかっこを書かない（まちがいの選択肢用） */
function subTerm(t: { c: Rat; m: Mono }, env: Env, N: Num, lead: boolean, bare = false): string {
  const neg = t.c.n < 0,
    a = neg ? qneg(t.c) : t.c;
  const ms = subMono(t.m, env, N).map((x) => (bare ? x.replace(/^\((-[^()]*)\)/, '$1') : x));
  const body = !ms.length ? N.s(a) : (qeq(a, Q(1)) ? [] : [N.s(a)]).concat(ms).join('×');
  return (neg ? '-' : lead ? '' : '+') + body;
}
const valT = (t: { c: Rat; m: Mono }, env: Env): Rat => pval([t], env);
const subPoly = (p: Poly, env: Env, N: Num, bare = false): string => bareLead(p.map((t, i) => subTerm(t, env, N, i === 0, bare)).join(''));

/* ---- 1文字・2文字の式の値 ---- */

function boxesOf(p: Poly, env: Env, N: Num, st: 0 | 1): FlowBox[] {
  return p.map((t, i) => ({ e: pMxs([t]).replace(/^(?!-)/, i ? '+' : ''), v: st ? N.s(valT(t, env)) : undefined, pen: i % 2 ? 'd' : 'b' }) as FlowBox);
}
const inputs = (env: Env, N: Num): string[] => Object.entries(env).map(([k, v]) => `${k}=${N.s(v)}`);
const altFlow = (env: Env, N: Num, what: string): string => `${inputs(env, N).map((x) => plain(x)).join('、')} を入れて、${what} を計算する流れの図`;

/** 因数の積 c·m·(ts)^n… の、はこ */
function facBoxes(f: Fac, env: Env, N: Num, st: 0 | 1 | 2): { boxes: FlowBox[]; front?: string } {
  const out: FlowBox[] = [];
  Object.entries(f.m).forEach(([k, n]) => out.push({ e: n === 1 ? k : `${k}^${n}`, v: st ? N.s(pval([{ c: Q(1), m: { [k]: n } }], env)) : undefined, pen: 'c' }));
  f.fs.forEach((g, i) => {
    const s = mxOf(g.ts),
      v = pval(g.ts, env);
    out.push({ e: g.n === 1 ? s : `(${s})^${g.n}`, v: st ? (g.n === 1 ? N.s(v) : `${N.p(v, true)}^${g.n}`) : undefined, pen: i ? 'd' : 'b' });
  });
  return { boxes: out, ...(qeq(f.c, Q(1)) ? {} : { front: `${qeq(f.c, Q(-1)) ? '-' : N.s(f.c)}${qeq(f.c, Q(-1)) ? '' : '×'}` }) };
}
const facParts = (f: Fac): number => f.fs.length + Object.keys(f.m).length;
/** 因数分解した式に代入した形 */
function subFac(f: Fac, env: Env, N: Num, mode: 'put' | 'val' | 'bare'): string {
  const out: string[] = [];
  const neg1 = qeq(f.c, Q(-1));
  if (!qeq(f.c, Q(1)) && !neg1) out.push(N.p(f.c));
  Object.entries(f.m).forEach(([k, n]) => out.push(mode === 'bare' ? N.s(env[k]) + (n === 1 ? '' : `^${n}`) : n === 1 ? N.p(env[k]) : `${N.p(env[k], true)}^${n}`));
  for (const g of f.fs) {
    const v = pval(g.ts, env);
    const body = mode === 'val' ? N.p(v, g.n > 1) : `(${subPoly(g.ts, env, N, mode === 'bare')})`;
    out.push(g.n === 1 ? body : `${body}^${g.n}`);
  }
  let s = '';
  out.forEach((x, i) => {
    const pr = out[i - 1];
    /* (98+1)(98+2) のように、かっこどうしは × を省く。数どうしは × を書く */
    s += i && !(mode !== 'val' && x.startsWith('(') && /\)$|^\d+$/.test(pr) && /^\([^()]*[+-]|^\(\(/.test(x) && x.length > 5) ? `×${x}` : x;
  });
  return neg1 ? `-${s}` : bareLead(s);
}

interface ValP {
  s: string;
  e: E;
  env: Env;
  dec: boolean;
}
function solveVal(P: ValP): KitSolution {
  const { s, e, env } = P;
  const N = new Num(P.dec);
  const b = steps();
  const p = toPoly(e);
  const its = multOf(e);
  const answer = pval(p, env),
    ans = N.s(answer);
  const prod1 = its.length === 1 && its[0].k === 'p';
  const par = hasPar(its) && !prod1;
  /* かっこは無いけれど、同類項がまとめられる式（3x+5−x など） */
  const like = !par && !prod1 && its.length > p.length;
  const late = new Late();
  /* はじめの図：打ったままの式の、項ごとのはこ */
  const raw: FlowBox[] = its.length <= 4 ? its.map((_, i) => ({ e: partMx(s, i, its.length) ?? '', pen: i % 2 ? 'd' : 'b' }) as FlowBox) : [];
  const okRaw = raw.length && raw.every((r) => r.e);
  const boxes0: FlowBox[] = okRaw ? raw : [{ e: s.length > 16 ? '"もとの式"' : s, pen: 'b' }];
  const inp = inputs(env, N);
  const put0 = subRaw(e, env, N);
  let fac: Fac | null = null;
  const vs = Object.keys(env);
  if (!prod1 && p.length >= 2) {
    try {
      const f = factorOf(par || like ? pMxs(p) : e);
      /* 展開してまとめた式を、またくくるのは、2乗の形か、かっこ2つになるときだけ。
         −2xy−10y² を −2y(x+5y) にしても、計算は楽にならない */
      if (f.fs.some((g) => g.n > 1) || f.fs.length > 1 || (!par && f.fs.length === 1 && Object.keys(f.m).length)) fac = f;
    } catch {
      fac = null;
    }
  }
  if (fac && facParts(fac) > 4) fac = null;
  const how: 'fac' | 'exp' | 'both' | 'put' = prod1 ? 'put' : par || like ? (fac ? 'both' : 'exp') : fac ? 'fac' : 'put';
  b.start(calc0(s), { label: '問題の式', goal: `${vs.map((v) => `$${v}$`).join('、')} の値を入れて、式の値を求める`, desc: `${inp.map((x) => `$${x}$`).join('、')} を入れる。はこが、これから計算する所`, fig: flowFig(inp, boxes0, '', undefined, { alt: altFlow(env, N, 'もとの式') }) });

  /* 進め方をえらぶ */
  const short = fac ? subFac(fac, env, N, 'put') : subPoly(p, env, N);
  const first = like ? '同類項をまとめてから代入する' : '展開して、簡単な式にしてから代入する';
  const nameOf = { fac: '因数分解してから代入する', exp: first, both: first, put: 'そのまま代入する' } as const;
  if (how === 'put') {
    b.add(say('このまま代入する'), {
      label: '進め方を決める',
      goal: '先に変形すると楽になるか、しらべる',
      desc: prod1 ? 'もう、かけ算の形になっている。展開すると、かえって計算がふえる' : p.length < 2 ? '項が1つだけ。これ以上短くならない' : 'まとめられる項も、因数分解できる形も無い。このまま代入しよう',
      quiz: choose('この式は、どう進めると楽？', 'そのまま代入する', [
        prod1 ? ['展開してから代入する', '展開すると、項の数はふえる？ へる？'] : ['展開してから代入する', 'この式に、かっこの積はあるかな？'],
        prod1 ? null : ['因数分解してから代入する', 'かけて・たして、合う2つの数はあるかな？ 2乗の形かな？'],
      ]),
      why: why('いつも変形したほうがいいの？', '変形するのは、計算を**楽にするため**。もう短い形なら、そのままでよい。', [{ lines: [ctr('x^2+4x+4=(x+2)^2'), ctr('(x+2)(x-2)=x^2-4')], note: '3つの項が1つの2乗になる・まん中が消える、というときに変形する' }, { text: '式を見て「短くなるか」を考えるのが、最初の一歩だよ。' }]),
      fresh: true,
    });
  } else {
    b.add(say(nameOf[how]), {
      label: '進め方を決める',
      goal: '代入する前に、楽になる形をさがす',
      desc: how === 'fac' ? 'この式は、因数分解できる形をしている' : like ? '文字の部分が同じ項がある。先にまとめると、代入する回数がへる' : 'かっこの積が何組もある。先に展開してまとめると、短い式になる',
      quiz: choose('この式は、どう進めると楽？', nameOf[how], [
        ['そのまま代入する', 'まちがいではないけれど、計算する所が多くなるよ。先に短くできないかな？'],
        how === 'fac' || like ? ['展開してから代入する', 'この式には、展開するかっこが無いね'] : null,
      ]),
      why: whyFirst(put0, short),
      fresh: true,
    });
  }

  /* 変形する */
  if (how === 'exp' || how === 'both') {
    const from = count(b);
    b.step(calc0(s), { label: 'もとの式', desc: '代入は、まだしない。先に式だけを計算する', fresh: true });
    const M = new Multi(b, e, { fold: like ? '同類項をまとめる' : '展開してまとめる', goal: '同類項をまとめて、短い式にする', line: (m, f) => (f ? calc0(m) : calc(m)) });
    M.run();
    late.set(b, from, flowFig(inp, p.length ? boxesOf(p, env, N, 0).slice(0, 4) : [{ e: '0' }], '', undefined, { alt: altFlow(env, N, '簡単にした式') }));
    if (!p.length || p.every((t) => !Object.keys(t.m).length)) {
      b.add(calc0(`#e{${ans}}`), { label: '式の値を答える', goal: '文字が消えた式の値を答える', desc: `文字の項がぜんぶ消えた。何を代入しても、値はいつも $${ans}$`, fresh: true, fig: flowFig(inp, [{ e: pMxs(p) || '0', v: ans }], '', ans, { alt: altFlow(env, N, '簡単にした式') }) });
      return late.into(b.done({ answer: `$${ans}$`, check: `もとの式に代入しても、$${ans}$ になる`, doneGoal: '式の値が求まった！' }));
    }
  }
  if (fac) {
    const from = count(b);
    if (how === 'fac') b.step(calc0(s), { label: 'もとの式', desc: '代入は、まだしない。先に因数分解する', fresh: true });
    /* x²−y² は、もう「2乗−2乗」の形。部品は同じ式をもう一度書くので、そのときは言葉で言う */
    let seen = plain(how === 'fac' ? s : pMxs(p));
    const F = new Factor(b, how === 'fac' ? e : pMxs(p), {
      fold: '因数分解する',
      goal: 'かけ算の形にして、代入しやすくする',
      line: (m, f) => {
        const same = !f && plain(m) === seen;
        seen = plain(m);
        const t = p.map((x) => pMxs([{ ...x, c: x.c.n < 0 ? qneg(x.c) : x.c }]));
        return same ? say(p.length === 2 ? `$#a{○^2}-#c{△^2}=(#a{○}+#c{△})(#a{○}-#c{△})$ を使う` : `はじめの $${t[0]}$ と、おわりの $${t[t.length - 1]}$ を見る`) : f ? calc0(m) : calc(m);
      },
    });
    fac = F.run();
    const fb = facBoxes(fac, env, N, 0);
    late.set(b, from, flowFig(inp, fb.boxes, '×', undefined, { alt: altFlow(env, N, '因数分解した式'), front: fb.front }));
  }

  /* 代入して計算する */
  const sameNg = (list: (Ng | null | false)[]): Ng[] => list.filter((x): x is Ng => !!x);
  const negs = vs.filter((v) => env[v].n < 0);
  if (fac) {
    const f = fac;
    const put = subFac(f, env, N, 'put'),
      val = subFac(f, env, N, 'val');
    b.add(calc(put), {
      label: '代入する',
      goal: '因数分解した式に、数を入れる',
      desc: `${inp.map((x) => `$${x}$`).join('、')} を入れる${put.includes('(-') && negs.length ? '。負の数は、かっこに入れる' : ''}`,
      quiz: chooseVal('代入した式は、どれ？', `$${put}$`, sameNg([
        vs.length === 2 ? [`$${subFac(f, { [vs[0]]: env[vs[1]], [vs[1]]: env[vs[0]] }, N, 'put')}$`, `$${vs[0]}$ と $${vs[1]}$ に、入れる数が入れかわっていないかな？`] : null,
        [`$${subFac({ ...f, fs: f.fs.map((g) => ({ ts: g.ts.map((t, i) => (i ? { ...t, c: qneg(t.c) } : t)), n: g.n })) }, env, N, 'put')}$`, 'かっこの中の符号は、もとのままだよ'],
        f.fs.some((g) => g.n > 1) ? [`$${subFac({ ...f, fs: f.fs.map((g) => ({ ...g, n: 1 })) }, env, N, 'put')}$`, '2乗を、書きわすれていないかな？'] : null,
      ])),
      fig: flowFig(inp, facBoxes(f, env, N, 0).boxes.map((x, i) => ({ ...x, e: putBox(f, i, env, N) })), '×', undefined, { alt: altFlow(env, N, '因数分解した式'), front: facBoxes(f, env, N, 0).front }),
    });
    b.group({
      label: '計算する',
      goal: 'かっこの中から計算して、値を出す',
      desc: `かっこの中を計算すると $${val}$。答えは $${ans}$`,
      quiz: chooseVal('式の値は、いくつ？', `$${ans}$`, facNg(f, env, N, answer)),
    });
    const v1 = facBoxes(f, env, N, 1);
    if (val !== put) b.step(calc(val), { label: 'かっこの中を計算する', desc: 'たし算・ひき算で、きりのよい数や小さい数になる', fig: flowFig(inp, v1.boxes, '×', undefined, { alt: altFlow(env, N, '因数分解した式'), front: v1.front }), why: why('なぜ、かっこの中から計算するの？', 'かっこは「ここを先に計算する」の目印。ここで数が小さく、または、きりよくなるので、あとのかけ算が楽になる。', [{ lines: [ctr(put), calc(val)] }, { text: 'かっこをはずして展開すると、もとの長い式にもどってしまう。' }]) });
    if (val !== ans) b.step(calc(ans), { label: '答えを出す', desc: `$${val}=${ans}$`, fig: flowFig(inp, v1.boxes, '×', ans, { alt: altFlow(env, N, '因数分解した式'), front: v1.front }) });
  } else {
    const prod = prod1;
    const put = prod ? put0 : subPoly(p, env, N);
    const bx = prod ? boxes0 : boxesOf(p, env, N, 0);
    const okB = bx.length <= 4;
    const fg = (v: boolean, r?: string): Scene => flowFig(inp, prod || !okB ? boxes0.map((x) => ({ ...x, v: v && boxes0.length === 1 ? ans : undefined })) : boxesOf(p, env, N, v ? 1 : 0), '', r, { alt: altFlow(env, N, '式') });
    const bare = prod ? null : subPoly(p, env, N, true);
    b.add(calc(put), {
      label: '代入する',
      goal: '文字の所に、数を入れる',
      desc: `${inp.map((x) => `$${x}$`).join('、')} を入れる${put.includes('(-') && negs.length ? '。負の数は、かっこに入れる' : ''}`,
      quiz: chooseVal('代入した式は、どれ？', `$${put}$`, sameNg([
        negs.length && bare && !/[+×-]-/.test(bare) ? [`$${bare}$`, '負の数を入れるときは、かっこをつけよう'] : null,
        vs.length === 2 ? [`$${prod ? subRaw(e, { [vs[0]]: env[vs[1]], [vs[1]]: env[vs[0]] }, N) : subPoly(p, { [vs[0]]: env[vs[1]], [vs[1]]: env[vs[0]] }, N)}$`, `$${vs[0]}$ と $${vs[1]}$ に、入れる数が入れかわっていないかな？`] : null,
        ...vs.slice(0, 1).map((v): Ng => {
          const w = { ...env, [v]: qneg(env[v]) };
          return [`$${prod ? subRaw(e, w, N) : subPoly(p, w, N)}$`, `$${v}$ に入れる数の符号を、たしかめよう`];
        }),
      ])),
      fig: fg(false),
    });
    const row: string[] = [];
    if (prod) {
      const mid = midProd(e, env, N);
      if (mid && mid !== put && mid !== ans) row.push(mid);
    } else {
      const mid = p.map((t, i) => (i ? N.sg(valT(t, env)) : N.s(valT(t, env)))).join('');
      if (mid !== put && mid !== ans) row.push(mid);
    }
    b.group({ label: '計算する', goal: '計算の順番を守って、値を出す', desc: `計算すると、$${ans}$`, quiz: chooseVal('式の値は、いくつ？', `$${ans}$`, putNg(p, env, N, answer)) });
    if (row.length) b.step(calc(row[0]), { label: prod ? 'かっこの中を計算する' : '項ごとに計算する', desc: prod ? 'かっこの中を、先に計算する' : '累乗 → かけ算 の順に、項を1つずつ計算する', fig: fg(true) });
    b.step(calc(ans), {
      label: '答えを出す',
      desc: `式の値は $${ans}$`,
      fig: fg(true, ans),
      why: negs.length
        ? why('負の数を、かっこに入れるのはなぜ？', '2乗やかけ算が、**符号もふくめた数ぜんたい**にかかるようにするため。', [{ lines: [ctr(`${N.p(env[negs[0]], true)}^2=${N.s(qmul(env[negs[0]], env[negs[0]]))}`), ctr(`${N.s(env[negs[0]])}^2=${N.s(qneg(qmul(env[negs[0]], env[negs[0]])))}`)], note: 'かっこがあるか無いかで、答えの符号が変わる' }])
        : why('どの順番で計算する？', '累乗 → かけ算 → たし算・ひき算。文字に入れた数は、省かれていた × をもどして書く。', [{ lines: [ctr('x=3"のとき、"2x^2=2×3^2=18')] }]),
    });
  }
  return late.into(b.done({ answer: `$${ans}$`, check: checkVal(P, N, how, ans), doneGoal: '式の値が求まった！' }));
}
/** 打った式の i 番目の項を、そのままの形で取り出す（図のはこに書く） */
function partMx(s: string, i: number, n: number): string | null {
  const out: string[] = [];
  let d = 0,
    cur = '';
  for (const ch of s) {
    if ('([{'.includes(ch)) d++;
    if (')]}'.includes(ch)) d--;
    if (d === 0 && (ch === '+' || ch === '-') && cur && !/[×÷^(]$/.test(cur)) {
      out.push(cur);
      cur = ch;
    } else cur += ch;
  }
  out.push(cur);
  return out.length === n && out.every((x) => [...x].length <= 18) ? out[i] : null;
}
/** もとの式に、そのまま代入した形 */
function subRaw(e: E, env: Env, N: Num): string {
  const go = (x: E, ctx: '+' | '*' | '^'): string => {
    switch (x.k) {
      case 'n':
        return N.s(x.v);
      case 'v':
        return N.p(env[x.v], ctx === '^');
      case '+':
        return x.a.map((t, i) => (t.s < 0 ? '-' : i || t.plus ? '+' : '') + go(t.e, '+')).join('');
      case '*':
        return x.a
          .map((f, i) => {
            const u = go(f.e, '*');
            const pr = i ? go(x.a[i - 1].e, '*') : '';
            const join = f.o === '/' ? '÷' : f.o === '*' ? '×' : f.e.k === '(' && (pr.endsWith(')') || /^\d+$/.test(pr)) ? '' : '×';
            return i ? join + u : u;
          })
          .join('');
      case '^':
        return `${go(x.b, '^')}^${go(x.n, '^')}`;
      case '(':
        return `(${go(x.e, '+')})`;
      case '/':
        return `[${go(x.n, '+')}/${go(x.d, '+')}]`;
      default:
        return '';
    }
  };
  return bareLead(go(e, '+'));
}
/** かけ算の形の式：かっこの中だけを計算した形 */
function midProd(e: E, env: Env, N: Num): string {
  const x = unpar(e);
  const one = (u: E): string => {
    if (u.k === '^') return `${N.p(evalQ(u.b, env), true)}^${N.s(evalQ(u.n))}`;
    return N.p(evalQ(u, env));
  };
  if (x.k === '*' && x.a.every((f) => f.o !== '/')) return x.a.map((f) => one(f.e)).join('×').replace(/^\((-[^()]*)\)/, '$1');
  if (x.k === '^') return one(x);
  if (x.k === '+' && x.a.length === 1) return (x.a[0].s < 0 ? '-' : '') + midProd(x.a[0].e, env, N);
  return '';
}
const putBox = (f: Fac, i: number, env: Env, N: Num): string => {
  const m = Object.entries(f.m);
  if (i < m.length) return m[i][1] === 1 ? N.s(env[m[i][0]]) : `${N.p(env[m[i][0]], true)}^${m[i][1]}`;
  const g = f.fs[i - m.length];
  const s = subPoly(g.ts, env, N);
  return g.n === 1 ? s : `(${s})^${g.n}`;
};
function facNg(f: Fac, env: Env, N: Num, v: Rat): (Ng | null | false)[] {
  const out: (Ng | null | false)[] = [];
  const g = f.fs[0];
  const x = pval(g.ts, env);
  if (g.n === 2) out.push([`$${N.s(qmul(v, x.n ? qmul(Q(2), Q(x.d, x.n)) : Q(1)))}$`, `$${N.p(x, true)}^2$ は、$${N.p(x)}×${N.p(x)}$ だよ`]);
  if (!qeq(f.c, Q(1)) && f.c.n) out.push([`$${N.s(qmul(v, Q(f.c.d, f.c.n)))}$`, `前の $${N.s(f.c)}$ を、かけわすれていないかな？`]);
  if (f.fs.length === 2) out.push([`$${N.s(qadd(pval(f.fs[0].ts, env), pval(f.fs[1].ts, env)))}$`, '2つのかっこは、たすのではなくて、かけるよ']);
  if (v.n) out.push([`$${N.s(qneg(v))}$`, '符号を、たしかめよう']);
  out.push([`$${N.s(qmul(v.n ? v : Q(1), Q(10)))}$`, '位を、たしかめよう'], v.n === 0 && ['$1$', '0 をかけると、いくつになる？']);
  return out;
}
function putNg(p: Poly, env: Env, N: Num, v: Rat): (Ng | null | false)[] {
  const out: (Ng | null | false)[] = [];
  /* 負の数の2乗を、負のままにした */
  const bad = p.reduce((a, t) => {
    const x = valT(t, env);
    const wrong = Object.entries(t.m).some(([k, n]) => n % 2 === 0 && env[k].n < 0);
    return qadd(a, wrong ? qneg(x) : x);
  }, Q(0));
  out.push([`$${N.s(bad)}$`, '負の数の2乗は、正の数？ 負の数？']);
  const c = p.find((t) => !Object.keys(t.m).length);
  if (c && p.length > 1) out.push([`$${N.s(qsub(v, qmul(Q(2), c.c)))}$`, '数だけの項の符号を、たしかめよう'], [`$${N.s(qsub(v, c.c))}$`, '数だけの項も、わすれずに計算しよう']);
  const m = p.find((t) => Object.keys(t.m).length);
  if (m) out.push([`$${N.s(qsub(v, qmul(Q(2), valT(m, env))))}$`, `$${pMxs([m])}$ の値の符号を、たしかめよう`]);
  out.push([`$${N.s(qadd(v, Q(1)))}$`, 'もう一度、項を1つずつ計算してみよう']);
  return out;
}
function checkVal(P: ValP, N: Num, how: string, ans: string): string {
  const e = P.e;
  const x = unpar(e);
  /* もとの式の項を1つずつ計算して、くらべる */
  if (x.k === '+' && x.a.length >= 2) {
    const ts = x.a.map((t) => (t.s < 0 ? qneg(evalQ(t.e, P.env)) : evalQ(t.e, P.env)));
    const s = ts.map((t, i) => (i ? N.sg(t) : N.s(t))).join('');
    if (mWidth(mx(s)) < 24) return `もとの式にそのまま代入して、項ごとに計算しても、$${s}=${ans}$ で同じ`;
  }
  return how === 'put' ? `$${pMxs(toPoly(e))}$ に展開してから代入しても、$${ans}$ で同じ` : `もとの式に、そのまま代入しても、$${ans}$ になる`;
}

/* ---- x+y と xy から ---- */

const SYM = [
  ['sq', 'x^2+y^2', 'x²＋y²'],
  ['ds', '(x-y)^2', '(x−y)²'],
  ['ss', '(x+y)^2', '(x＋y)²'],
  ['tri', 'x^2+xy+y^2', 'x²＋xy＋y²'],
  ['trm', 'x^2-xy+y^2', 'x²−xy＋y²'],
  ['com', 'x^2y+xy^2', 'x²y＋xy²'],
  ['one', '(x+1)(y+1)', '(x＋1)(y＋1)'],
  ['inv', '[1/x]+[1/y]', '1/x＋1/y'],
  ['rat', '[y/x]+[x/y]', 'y/x＋x/y'],
] as const;
/** x−y と xy だけでは、値が1つに決まらない式 */
export const SUM_ONLY: readonly string[] = ['com', 'one', 'inv', 'rat'];
export type SymK = (typeof SYM)[number][0];
const T = termsOf;

/** 1辺 x+y の正方形を、風車の形に分けた図：まわりに xy が4つ、まん中に (x−y)² */
function millFig(st: 0 | 1 | 2 | 3): Scene {
  const D = 156,
    x0 = 82,
    y0 = 26,
    a = 104,
    c = D - a;
  const els: (El | null)[] = [];
  const four = [R(x0, y0, a, c), R(x0 + a, y0, c, a), R(x0 + c, y0 + a, a, c), R(x0, y0 + c, c, a)];
  const mid = R(x0 + c, y0 + c, a - c, a - c);
  if (st === 0) els.push(...rectEl('o', R(x0, y0, D, D), { pen: 'a', fill: 0.12 }), inT('to', R(x0, y0, D, D), '(x+y)^2', { pen: 'a', max: 19 }));
  else {
    four.forEach((r, i) => els.push(...rectEl(`f${i}`, r, st === 2 ? { pen: 'g', fill: 0, dash: true, o: 0.6 } : { pen: 'a', fill: 0.18, hot: st === 1 }), st === 2 ? txt(`g${i}`, at(r.cx, r.cy), '-xy', { size: 15, pen: 'g' }) : inT(`g${i}`, r, 'xy', { pen: 'a' })));
    els.push(...rectEl('m', mid, { pen: 'e', fill: 0.26, hot: st !== 1 }));
    if (st > 1) els.push(inT('tm', mid, '(x-y)^2', { pen: 'e', max: 13, box: true }));
  }
  els.push(txt('l1', at(x0 + a / 2, y0 - 12), 'x', { size: 16 }), txt('l2', at(x0 + a + c / 2, y0 - 12), 'y', { size: 16 }), txt('l3', at(x0 - 12, y0 + c / 2), 'y', { size: 16 }), txt('l4', at(x0 - 12, y0 + c + a / 2), 'x', { size: 16 }));
  return paper(els, y0 + D + 8, st === 0 ? '1辺が x＋y の正方形' : '1辺が x＋y の正方形を、たてよこが x と y の長方形4つと、まん中の正方形に分けた図');
}
/** x² と y² の正方形をならべて、xy の長方形2つと (x−y)² の正方形に切り直した図 */
function pairFig2(st: 0 | 1 | 2): Scene {
  const a = 132,
    c = 62,
    x0 = 66,
    y0 = 10,
    B = y0 + a;
  const els: (El | null)[] = [];
  if (st === 0) els.push(...rectEl('p', R(x0, y0, a, a), { pen: 'a', fill: 0.18 }), ...rectEl('q', R(x0 + a, B - c, c, c), { pen: 'c', fill: 0.22 }), inT('tp', R(x0, y0, a, a), 'x^2', { pen: 'a', max: 20 }), inT('tq', R(x0 + a, B - c, c, c), 'y^2', { pen: 'c', max: 18 }));
  else {
    const col = R(x0, y0, c, a),
      low = R(x0 + c, B - c, a, c),
      m = R(x0 + c, y0, a - c, a - c);
    els.push(...rectEl('u', col, { pen: 'd', fill: 0.22, hot: st === 1 }), ...rectEl('v', low, { pen: 'd', fill: 0.22, hot: st === 1 }), ...rectEl('m', m, { pen: 'e', fill: 0.26, hot: st === 2 }));
    els.push(inT('tu', col, 'xy', { pen: 'd' }), inT('tv', low, 'xy', { pen: 'd' }));
    if (st === 2) els.push(inT('tm', m, '(x-y)^2', { pen: 'e' }));
  }
  els.push(txt('l1', at(x0 + a / 2, B + 13), 'x', { size: 16 }), txt('l2', at(x0 + a + c / 2, B + 13), 'y', { size: 16 }), txt('l3', at(x0 - 12, y0 + a / 2), 'x', { size: 16 }));
  return paper(els, B + 26, st === 0 ? '1辺 x の正方形と、1辺 y の正方形をならべた図' : '2つの正方形を、たてよこが x と y の長方形2つと、残りの正方形に切り直した図');
}

/** y/x + x/y：通分すると、分子に x²+y² が出てくる（入試でよく出る形） */
function solveRat(p: Rat, q: Rat, N: Num): KitSolution {
  const b = steps();
  const [ps, qs] = [N.s(p), N.s(q)],
    target = '[y/x]+[x/y]';
  const up = qsub(qmul(p, p), qmul(Q(2), q)),
    val = qmul(up, Q(q.d, q.n)),
    div = p.d !== 1 || q.d !== 1,
    ans = div ? N.s(val) : nMx(val);
  const given = `$x+y=${ps}$、$xy=${qs}$`;
  /* 分数の中に分数や小数が入るとき（div）は、÷ で書く */
  const over = (n: string): string => (div ? `(${n})÷${N.p(q)}` : `[${n}/${qs}]`);
  const sqF = new AreaFig(T('x+y'), T('x+y'), { noTiles: true, noJoin: true });
  b.start(ctr(target), { label: '問題の式', goal: '分かっている2つの式を使って、値を求める', desc: `分かっているのは、${given}。図は、1辺が $x+y$ の正方形`, fig: sqF.view({ cut: 'none' }) });
  b.add(eq(target, '[y^2/xy]+[x^2/xy]'), {
    label: '通分する',
    goal: '分母を、分かっている xy にそろえる',
    desc: '$[y/x]$ の上下に $y$、$[x/y]$ の上下に $x$ をかける',
    quiz: chooseVal('通分すると、どれ？', '$[y^2/xy]+[x^2/xy]$', [['$[y/xy]+[x/xy]$', '分母にかけた文字は、分子にもかけよう'], ['$[y^2/x+y]+[x^2/x+y]$', '通分は、分母どうしの**積**にそろえよう'], ['$[2y/xy]+[2x/xy]$', '$y×y$ は、$2y$ かな？']]),
    why: why('文字の分数も、通分できるの？', '数の分数と同じ。上と下に同じものをかけても、大きさは変わらない。', [{ lines: [ctr('[3/2]+[2/3]=[9/6]+[4/6]=[13/6]')], note: '分子は $3^2$ と $2^2$、分母は $2×3$' }]),
  });
  b.add(calc('[x^2+y^2/xy]'), {
    label: '1つの分数にする',
    goal: '分子に、どんな式が出てくるか見る',
    desc: '分母がそろったので、分子をたす。分子は $x^2+y^2$ になる',
    quiz: chooseVal('1つの分数にすると、どれ？', '$[x^2+y^2/xy]$', [['$[x^2+y^2/2xy]$', '通分したあとは、分子だけをたすよ。分母はそのまま'], ['$[(x+y)^2/xy]$', '$x^2+y^2$ と $(x+y)^2$ は、同じかな？'], ['$[x^2y^2/xy]$', '分子は、たし算だよ']]),
  });
  b.add(calc('[#a{(x+y)^2}-2#b{xy}/#b{xy}]'), {
    label: '分子を書きかえる',
    goal: '分子も、分かっている式だけで表す',
    desc: '$x^2+y^2=(x+y)^2-2xy$ を使う',
    quiz: chooseVal('分子の $x^2+y^2$ を、$x+y$ と $xy$ で表すと？', '$(x+y)^2-2xy$', [['$(x+y)^2$', '展開すると、$2xy$ が出てくるよ'], ['$(x+y)^2-xy$', '正方形の中に、$xy$ の長方形はいくつある？'], ['$(x+y)^2+2xy$', 'たすのか、ひくのか、展開してたしかめよう']]),
    fig: sqF.view({ ghost: (i, j) => i + j === 1, hot: (i, j) => i === j }),
    why: why('分子を、このまま計算できないの？', '$x$ と $y$ の値は、1つずつは分かっていない。分かっている $x+y$ と $xy$ だけの形にすれば、値を入れられる。', [{ lines: [calc0('(x+y)^2-2xy'), calc('x^2+2xy+y^2-2xy'), calc('x^2+y^2')], note: '展開すると、もとの分子にもどる' }]),
  });
  const put = over(`${N.p(p, true)}^2-2×${N.p(q)}`);
  b.add(calc(put), {
    label: '代入する',
    goal: '分かっている値を入れる',
    desc: `${given}${div ? '。分数の線は、わり算と同じ' : ''}`,
    quiz: chooseVal('値を入れると、どれ？', `$${put}$`, [
      [`$${over(`${N.p(p, true)}^2`)}$`, '分子の $-2xy$ も、わすれずに入れよう'],
      [`$${over(`${ps}-2×${N.p(q)}`)}$`, '$(x+y)^2$ の2乗を、わすれていないかな？'],
    ]),
    why: why('x と y を求めなくて、本当にいいの？', '分子も分母も、もう $x+y$ と $xy$ だけでできている。この2つの値が分かっていれば、式の値は1つに決まる。', [{ lines: [ctr('x+y=3"、"xy=2')], note: '$x=1$、$y=2$ のとき。$[2/1]+[1/2]=[5/2]$' }, { lines: [ctr('[3^2-2×2/2]=[5/2]')], note: '和と積だけで計算しても、同じ値になる' }]),
  });
  const mid = over(`${N.s(qmul(p, p))}${N.sg(qmul(Q(-2), q))}`),
    mid2 = div ? `${N.s(up)}÷${N.p(q)}` : `[${N.s(up)}/${qs}]`;
  b.group({
    label: '計算する',
    goal: '計算して、式の値を求める',
    desc: `分子は $${N.s(up)}$、分母は $${qs}$。答えは $${ans}$`,
    quiz: chooseVal('式の値は、いくつ？', `$${ans}$`, [
      [`$${nMx(qmul(qmul(p, p), Q(q.d, q.n)))}$`, '分子から $2xy$ をひいたかな？'],
      up.n ? [`$${nMx(qmul(q, Q(up.d, up.n)))}$`, '分母と分子が、入れかわっていないかな？'] : null,
      val.n ? [`$${nMx(qneg(val))}$`, '符号を、たしかめよう'] : null,
      [`$${N.s(up)}$`, '分母でわるのを、わすれていないかな？'],
    ]),
  });
  b.step(calc(mid), { label: '2乗と積を計算する', desc: `$${N.p(p, true)}^2=${N.s(qmul(p, p))}$、$2×${N.p(q)}=${N.s(qmul(Q(2), q))}$` });
  if (mid2 !== ans) b.step(calc(mid2), { label: '分子を計算する', desc: `分子は $${N.s(up)}$` });
  b.step(calc(ans), { label: '答えを出す', desc: `$${target}$ の値は $${ans}$` });
  return b.done({ answer: `$${ans}$`, check: `$xy$ をかけると、$${val.d > 1 || val.n < 0 ? (val.n < 0 ? `(${ans})` : ans) : ans}×${N.p(q)}=${N.s(up)}$。$x^2+y^2=${N.s(qmul(p, p))}${N.sg(qmul(Q(-2), q))}=${N.s(up)}$ と同じ`, doneGoal: '式の値が求まった！' });
}

function solveSym(mode: 'sum' | 'dif', p: Rat, q: Rat, k: SymK, N: Num): KitSolution {
  if (k === 'rat') return solveRat(p, q, N);
  const b = steps();
  const A = mode === 'sum' ? 'x+y' : 'x-y';
  const target = SYM.find((s) => s[0] === k)![1];
  const [ps, qs] = [N.s(p), N.s(q)];
  const given = `$${A}=${ps}$、$xy=${qs}$`;
  const S2 = qmul(p, p);
  /* 目あての式 = (A)² + m·xy */
  const m = mode === 'sum' ? { sq: -2, ds: -4, ss: 0, tri: -1, trm: -3 } : { sq: 2, ds: 0, ss: 4, tri: 3, trm: 1 };
  const goal = `$${target}$ を、$${A}$ と $xy$ を使って表す`;
  const F = new AreaFig(T('x+y'), T('x+y'), { noTiles: true, noJoin: true });
  const ghost = (n: number): Scene => F.view({ ghost: (i, j) => i + j === 1 && (n > 1 || i === 1), hot: (i, j) => i === j });
  const noXY = '$x$ と $y$ を1つずつ求めなくてよい。もう分かっている式だけで表す';
  if (k === 'com' || k === 'one' || k === 'inv') {
    const f1 = k === 'com' ? stripFig({ g: 'xy', t: ['x^2y', 'xy^2'], cof: ['x', 'y'] }, 0) : k === 'one' ? new AreaFig(T('x+1'), T('y+1'), { noTiles: true, noJoin: true }).view({ cut: 'none' }) : undefined;
    const f2 = k === 'com' ? stripFig({ g: 'xy', t: ['x^2y', 'xy^2'], cof: ['x', 'y'] }, 2) : k === 'one' ? new AreaFig(T('x+1'), T('y+1'), { noTiles: true, noJoin: true }).view() : undefined;
    b.start(ctr(target), { label: '問題の式', goal, desc: `分かっているのは、${given}`, fig: f1 });
    const right = k === 'com' ? 'xy(x+y)' : k === 'one' ? 'xy+(x+y)+1' : '[x+y/xy]';
    const val = k === 'com' ? qmul(q, p) : k === 'one' ? qadd(qadd(q, p), Q(1)) : qmul(p, Q(q.d, q.n));
    if (k === 'inv')
      b.add(eq(target, '[y/xy]+[x/xy]'), {
        label: '通分する',
        goal: '分母を、分かっている xy にそろえる',
        desc: '$[1/x]$ の上下に $y$、$[1/y]$ の上下に $x$ をかける',
        quiz: chooseVal('通分すると、どれ？', '$[y/xy]+[x/xy]$', [['$[1/xy]+[1/xy]$', '分母にかけた文字は、分子にもかけよう'], ['$[1/x+y]+[1/x+y]$', '通分は、分母どうしの**積**にそろえよう']]),
        why: why('文字の分数も、通分できるの？', '数の分数と同じ。上と下に同じものをかけても、大きさは変わらない。', [{ lines: [ctr('[1/2]+[1/3]=[3/6]+[2/6]=[5/6]')], note: '分子は $3+2$、分母は $2×3$。和と積が出てくる' }]),
      });
    b.add(eq(target, right.replace('x+y', '#a{x+y}').replace(/xy/, '#b{xy}')), {
      label: k === 'com' ? '共通因数でくくる' : k === 'one' ? '展開する' : '1つの分数にする',
      goal: '分かっている式を、見つける',
      desc: k === 'com' ? '$xy$ が、どちらの項にもある' : k === 'one' ? '4つの部分に分けると、$xy$ と、$x$ と $y$ と、$1$' : '分子に $x+y$、分母に $xy$ が出てきた',
      quiz: chooseVal(`$${target}$ を変形すると？`, `$${right}$`, k === 'com' ? [['$xy(x+y)^2$', '$xy$ で1回くくると、残りは何かな？'], ['$(x+y)^2$', '展開して、もとの式にもどるか、たしかめよう'], ['$2xy(x+y)$', '前に $2$ は、つくかな？ 展開してみよう']] : k === 'one' ? [['$xy+1$', '図を見よう。$x$ と $y$ の長方形も残っているよ'], ['$xy+xy+1$', 'まん中は、$x$ と $y$ の**和**だよ'], ['$(x+y)+1$', '$x×y$ の長方形を、わすれていないかな？']] : [['$[1/x+y]$', '小さい数でためしてみよう。$[1/2]+[1/3]$ は $[1/5]$ かな？'], ['$[2/xy]$', '通分するとき、分子にもかけたかな？'], ['$[xy/x+y]$', '分母と分子が、入れかわっていないかな？']]),
      fig: f2,
      why: why('この形に変えるのは、なぜ？', `分かっているのは $x+y$ と $xy$ だけ。だから、この2つが出てくる形をめざす。`, [k === 'com' ? { lines: [calc0('x^2y+xy^2'), calc('xy×x+xy×y'), calc('xy(x+y)')] } : k === 'one' ? { lines: [calc0('(x+1)(y+1)'), calc('xy+x+y+1'), calc('xy+(x+y)+1')] } : { lines: [ctr('[y/xy]+[x/xy]=[x+y/xy]')] }, { text: noXY }]),
    });
    const put = k === 'com' ? bareLead(`${N.p(q)}×${N.p(p)}`) : k === 'one' ? `${N.s(q)}+${N.p(p)}+1` : null;
    const ans = N.s(val);
    if (put)
      b.add(calc(put), {
        label: '代入する',
        goal: '分かっている値を入れる',
        desc: given,
        quiz: chooseVal('値を入れると、どれ？', `$${put}$`, [
          [k === 'com' ? `$${N.p(q)}+${N.p(p)}$` : `$${N.s(q)}+1$`, k === 'com' ? '$xy$ と $(x+y)$ の間に省かれている記号は、何だった？' : '$x+y$ の値も入れよう'],
          [k === 'com' ? `$${N.p(q)}×${N.p(p)}^2$` : `$${N.s(q)}×${N.p(p)}+1$`, '式の形と、くらべてみよう'],
        ]),
      });
    b.add(calc(ans), {
      label: '答えを出す',
      goal: '計算して、式の値を求める',
      desc: k === 'inv' ? `分子に $${ps}$、分母に $${qs}$ を入れて、$${ans}$` : `計算すると、$${ans}$`,
      quiz: chooseVal('式の値は、いくつ？', `$${ans}$`, [k === 'inv' ? [`$${nMx(qmul(q, Q(p.d, p.n || 1)))}$`, '分母と分子を、たしかめよう'] : null, val.n ? [`$${N.s(qneg(val))}$`, '符号を、たしかめよう'] : null, k === 'one' ? [`$${N.s(qsub(val, Q(1)))}$`, '最後の $1$ も、わすれずに'] : null, [`$${N.s(qadd(val, Q(2)))}$`, 'もう一度、計算してみよう']]),
      why: why('x と y の値が、分からないままでいいの？', '求めたいのは式の値だけ。$x$ と $y$ のそれぞれの値は、答えに要らない。', [{ text: noXY }]),
    });
    return b.done({ answer: `$${ans}$`, check: k === 'com' ? `$${ans}÷${N.p(q)}=${ps}$ で、$x+y$ の値にもどる` : k === 'one' ? `$xy=${qs}$ と $x+y=${ps}$ と $1$ を、1つずつたしても $${ans}$` : `$xy$ をかけて分母をはらうと、$${ans}×${N.p(q)}=${ps}$。$x+y$ の値にもどる`, doneGoal: '式の値が求まった！' });
  }

  const c = m[k];
  const val = qadd(S2, qmul(Q(c), q)),
    ans = N.s(val);
  const usesMill = (mode === 'sum' && k === 'ds') || (mode === 'dif' && k === 'ss');
  const pair = mode === 'dif' && k !== 'ss' && k !== 'ds';
  const f0 = usesMill ? (mode === 'sum' ? millFig(0) : millFig(3)) : pair ? pairFig2(0) : mode === 'sum' ? F.view({ cut: 'none' }) : millFig(3);
  if (c === 0) {
    /* 聞かれている式が、分かっている式の2乗そのもの */
    b.start(ctr(target), { label: '問題の式', goal, desc: `分かっているのは、${given}`, fig: mode === 'sum' ? millFig(0) : millFig(3) });
    b.add(calc(`${N.p(p, true)}^2`), { label: '代入する', goal: '分かっている値を入れる', desc: `かっこの中が、ちょうど $${A}$。そのまま $${ps}$ を入れる`, quiz: chooseVal('値を入れると、どれ？', `$${N.p(p, true)}^2$`, [[`$${N.p(p, true)}^2-2×${N.p(q)}$`, 'かっこの中が、そのまま分かっているね'], [`$${ps}$`, '2乗を、わすれていないかな？'], [`$${ps}×2$`, '2乗は、2倍ではないよ']]), why: why('変形しなくていいの？', `$${A}$ の値が分かっているので、かっこの中にそのまま入れられる。$xy$ の値は使わない。`, [{ text: 'いらない値があることもある。式の形を見て、使うものをえらぼう。' }]) });
    b.add(calc(ans), { label: '答えを出す', goal: '計算して、式の値を求める', desc: `$${N.p(p, true)}^2=${ans}$`, quiz: chooseVal('式の値は、いくつ？', `$${ans}$`, [[`$${N.s(qmul(p, Q(2)))}$`, '2乗は、同じ数を2回かけるよ'], [`$${N.s(qneg(S2))}$`, '符号を、たしかめよう'], [`$${N.s(qadd(S2, Q(2)))}$`, 'もう一度、計算してみよう']]), why: why('2乗の答えの符号は？', '同じ数を2回かけるので、負の数の2乗も、正の数になる。', [{ lines: [ctr('(-3)^2=(-3)×(-3)=9')] }]) });
    return b.done({ answer: `$${ans}$`, check: `$${N.p(p)}×${N.p(p)}=${ans}$`, doneGoal: '式の値が求まった！' });
  }
  b.start(ctr(target), { label: '問題の式', goal, desc: `分かっているのは、${given}`, fig: f0 });
  /* 公式を思い出す */
  const E1 = mode === 'sum' ? '(x+y)^2=x^2+2xy+y^2' : '(x-y)^2=x^2-2xy+y^2';
  const s1 = mode === 'sum' ? '+' : '-';
  b.add(ctr(E1), {
    label: '公式を思い出す',
    goal: `$${A}$ の2乗を展開して、中身を見る`,
    desc: `$(${A})^2$ の中には、$x^2$ と $y^2$ のほかに、$${mode === 'sum' ? '' : '-'}2xy$ が入っている`,
    quiz: chooseVal(`$(${A})^2$ を展開すると？`, `$x^2${s1}2xy+y^2$`, [
      [mode === 'sum' ? '$x^2+y^2$' : '$x^2-y^2$', `図を見よう。まん中の $xy$ が、ぬけていないかな？`],
      [`$x^2${s1}xy+y^2$`, '$xy$ は、いくつ出てくる？'],
      mode === 'dif' ? ['$x^2-2xy-y^2$', 'おわりの項の符号を、たしかめよう'] : null,
    ]),
    fig: usesMill ? millFig(1) : pair ? pairFig2(1) : F.view(),
    fresh: true,
    why: why(
      `(${plain(A)})² は、x²${mode === 'sum' ? '＋' : '−'}y² ではないの？`,
      mode === 'sum' ? '正方形を4つに分けると、$x^2$ と $y^2$ のほかに、$xy$ の長方形が**2つ**ある。' : '$x^2$ から $xy$ を2回ひくと、角の $y^2$ を2回ひいてしまう。だから $y^2$ をたしてもどす。',
      [mode === 'sum' ? { fig: F.view() } : { lines: [calc0('(x-y)(x-y)'), calc('x^2-xy-xy+y^2'), calc('x^2-2xy+y^2')] }, { lines: [ctr(mode === 'sum' ? '(2+3)^2=25"、"2^2+3^2=13' : '(5-3)^2=4"、"5^2-3^2=16')], note: '数を入れると、ちがう式だと分かる' }],
    ),
  });
  /* 目あての形をつくる */
  const cx = `${c < 0 ? '-' : '+'}${Math.abs(c) === 1 ? '' : Math.abs(c)}xy`;
  const form = `(${A})^2${cx}`;
  const word: Record<string, string> = {
    'sum/sq': '正方形から $xy$ を2つとると、$x^2$ と $y^2$ が残る',
    'sum/ds': 'まわりの $xy$ を4つとると、まん中に1辺 $x-y$ の正方形が残る',
    'sum/tri': 'ほしい式には $xy$ が1つ。正方形には2つあるので、1つだけとる',
    'sum/trm': '$xy$ を2つとると $x^2+y^2$。さらに $xy$ を1つひくので、合わせて3つひく',
    'dif/sq': '2つの正方形を切り直すと、$xy$ が2つと、1辺 $x-y$ の正方形になる',
    'dif/ss': 'まん中の $(x-y)^2$ に、まわりの $xy$ を4つたすと、1辺 $x+y$ の正方形になる',
    'dif/tri': '$x^2+y^2=(x-y)^2+2xy$。さらに $xy$ を1つたすので、合わせて3つたす',
    'dif/trm': '$x^2+y^2=(x-y)^2+2xy$。そこから $xy$ を1つひくので、1つたすだけになる',
  };
  b.add(eq(target, `#a{(${A})^2}#b{${cx}}`), {
    label: '目あての形をつくる',
    goal,
    desc: word[`${mode}/${k}`],
    quiz: chooseVal(`$${target}$ を、$${A}$ と $xy$ で表すと？`, `$${form}$`, [
      [`$(${A})^2$`, `展開すると、$${mode === 'sum' ? '' : '-'}2xy$ が出てくるよ。ほしい式と同じかな？`],
      [`$(${A})^2${c < 0 ? '+' : '-'}${Math.abs(c) === 1 ? '' : Math.abs(c)}xy$`, 'たすのか、ひくのか、展開してたしかめよう'],
      [`$(${A})^2${c < 0 ? '-' : '+'}${Math.abs(c) === 2 ? '' : '2'}xy$`, '$xy$ を、いくつ直せばよいか、数えてみよう'],
    ]),
    fig: usesMill ? (mode === 'sum' ? millFig(2) : millFig(3)) : pair ? pairFig2(2) : ghost(k === 'tri' ? 1 : 2),
    why: why('x と y を求めなくても、分かるの？', noXY + '。', [{ lines: [calc0(form), calc(`x^2${s1}2xy+y^2${cx}`), calc(target === '(x-y)^2' ? 'x^2-2xy+y^2' : target === '(x+y)^2' ? 'x^2+2xy+y^2' : target)], note: '右の式を展開すると、ちゃんとほしい式になる' }]),
  });
  const put = `${N.p(p, true)}^2${c < 0 ? '-' : '+'}${Math.abs(c) === 1 ? '' : `${Math.abs(c)}×`}${N.p(q)}`;
  b.add(calc(put), {
    label: '代入する',
    goal: '分かっている値を入れる',
    desc: given,
    quiz: chooseVal('値を入れると、どれ？', `$${put}$`, [
      [`$${N.s(p)}${c < 0 ? '-' : '+'}${Math.abs(c) === 1 ? '' : `${Math.abs(c)}×`}${N.p(q)}$`, `$(${A})^2$ の2乗を、わすれていないかな？`],
      [`$${N.p(q, true)}^2${c < 0 ? '-' : '+'}${Math.abs(c) === 1 ? '' : `${Math.abs(c)}×`}${N.p(p)}$`, '入れる所が、入れかわっていないかな？'],
    ]),
  });
  const c0 = Math.abs(c),
    cq = qmul(Q(c0), q);
  /* xy=0 のときも、式と同じ −0 と書く（+0 だと、符号が変わったように見える） */
  const mid = `${N.s(S2)}${!cq.n ? (c < 0 ? '-0' : '+0') : N.sg(qmul(Q(c), q))}`;
  b.group({
    label: '計算する',
    goal: '計算して、式の値を求める',
    desc: `$${mid}=${ans}$`,
    quiz: chooseVal('式の値は、いくつ？', `$${ans}$`, [
      [`$${N.s(qsub(S2, qmul(Q(c), q)))}$`, 'うしろの項の符号を、たしかめよう'],
      [`$${N.s(S2)}$`, `$${cx.replace(/^\+/, '')}$ の分も、計算に入れよう`],
      [`$${N.s(qadd(qmul(p, Q(2)), qmul(Q(c), q)))}$`, '2乗は、2倍ではないよ'],
      [`$${N.s(qadd(val, Q(2)))}$`, 'もう一度、計算してみよう'],
    ]),
  });
  if (mid !== ans) b.step(calc(mid), { label: '2乗と積を計算する', desc: `$${N.p(p, true)}^2=${N.s(S2)}$${c0 === 1 ? (q.n < 0 ? `、$${c < 0 ? '-' : '+'}${N.p(q)}=${N.sg(qmul(Q(c), q))}$` : '') : `、$${c0}×${N.p(q)}=${N.s(cq)}$`}` });
  b.step(calc(ans), { label: '答えを出す', desc: `$${target}$ の値は $${ans}$`, fig: usesMill && mode === 'sum' ? millFig(3) : undefined });
  return b.done({ answer: `$${ans}$`, check: symCheck(mode, p, q, k, val, N), doneGoal: '式の値が求まった！' });
}
function symCheck(mode: 'sum' | 'dif', p: Rat, q: Rat, k: SymK, val: Rat, N: Num): string {
  /* x、y がきれいな数なら、本当に入れてみる */
  const D = qnum(qadd(qmul(p, p), qmul(Q(mode === 'sum' ? -4 : 4), q)));
  const r = Math.sqrt(D);
  if (p.d === 1 && q.d === 1 && Number.isInteger(r) && (p.n + r) % 2 === 0) {
    const x = (p.n + r) / 2,
      y = mode === 'sum' ? p.n - x : x - p.n;
    const f = (v: number): string => (v < 0 ? `(${v})` : `${v}`);
    const t: Partial<Record<SymK, string>> = { sq: `${f(x)}^2+${f(y)}^2`, ds: `(${x}-${f(y)})^2`, ss: `(${x}+${f(y)})^2`, tri: `${f(x)}^2+${f(x)}×${f(y)}+${f(y)}^2`, trm: `${f(x)}^2-${f(x)}×${f(y)}+${f(y)}^2` };
    return `たとえば $x=${x}$、$y=${y}$ がこの条件に合う。入れてみると、$${t[k]}=${N.s(val)}$ で同じ`;
  }
  const c = { sum: { sq: 2, ds: 4, tri: 1, trm: 3 }, dif: { sq: -2, ss: -4, tri: -3, trm: -1 } }[mode] as Record<string, number>;
  const n = c[k] ?? 0;
  return `答えに $${Math.abs(n) === 1 ? '' : Math.abs(n)}xy$ を${n > 0 ? 'たす' : 'ひく'}と、$${N.s(val)}${n > 0 ? '+' : '-'}${Math.abs(n) === 1 ? '' : `${Math.abs(n)}×`}${N.p(q)}=${N.s(qmul(p, p))}$。$${N.p(p, true)}^2$ にもどる`;
}

/* ---- x+y と x−y から ---- */

function solvePmv(s: Rat, d: Rat, N: Num): KitSolution {
  const b = steps();
  const L = { big: 'x', small: 'y', sqBig: undefined, diff: 'x-y', sum: 'x+y' };
  const x = qmul(qadd(s, d), Q(1, 2)),
    y = qmul(qsub(s, d), Q(1, 2));
  /* 面積の図は、x も y も正の数で、x のほうが大きいときだけ。長さ −4 の長方形は無いので、
     それ以外は「2つの数をかける」流れの図にする */
  const pic = y.n > 0 && qnum(x) > qnum(y);
  const inp = [`x+y=${N.s(s)}`, `x-y=${N.s(d)}`];
  const flow = (v: boolean, a?: string): FigStep => ({ fig: flowFig(inp, [{ e: 'x+y', v: v ? N.s(s) : undefined, pen: 'a' }, { e: 'x-y', v: v ? N.s(d) : undefined, pen: 'b' }], '×', a, { alt: `x＋y＝${N.s(s)} と x−y＝${N.s(d)} をかけて、x²−y² の値を求める流れの図` }) });
  const f = (st: 0 | 1 | 2, area?: string): ReturnType<typeof Lfig> => Lfig(qnum(x), qnum(y), st, { ...L, ...(st === 0 ? { sqSmall: 'y^2', sqBig: 'x^2' } : {}), area }, st === 0 ? '1辺 x の正方形の中に、1辺 y の正方形がある図' : st === 1 ? '1辺 x の正方形から、1辺 y の正方形をとった L の形' : 'よこ x＋y、たて x−y の長方形');
  const val = qmul(s, d),
    ans = N.s(val);
  b.start(ctr('x^2-y^2'), { label: '問題の式', goal: '分かっている2つの式を使って、値を求める', desc: `分かっているのは、$x+y=${N.s(s)}$、$x-y=${N.s(d)}$`, ...(pic ? { fig: f(0).fig } : { fig: flowFig(inp, [{ e: 'x^2-y^2', pen: 'd' }], '', undefined, { alt: `x＋y＝${N.s(s)}、x−y＝${N.s(d)} から、x²−y² の値を求める` }) }) });
  b.add(eq('x^2-y^2', '#a{(x+y)}#b{(x-y)}'), {
    label: '因数分解する',
    goal: '分かっている式が出てくる形にする',
    desc: pic ? '2乗の差は、和と差の積。L の形を切ってつなぐと、1つの長方形になる' : '2乗の差は、和と差の積。分かっている $x+y$ と $x-y$ が、そのまま出てくる',
    quiz: chooseVal('$x^2-y^2$ を因数分解すると？', '$(x+y)(x-y)$', [
      ['$(x-y)^2$', '展開してみよう。まん中の項が出てくるよ'],
      ['$(x+y)^2$', '展開してみよう。まん中の項が出てくるよ'],
      ['$xy(x-y)$', '展開して、もとの式にもどるか、たしかめよう'],
    ]),
    ...(pic ? f(2) : flow(false)),
    why: why('x と y を、先に求めなくていいの？', '連立方程式で $x$、$y$ を求めてもできる。でも、因数分解すると、分かっている2つの数をかけるだけですむ。', [pic ? { play: [f(0).fig!, f(1).fig!, f(2).fig!], note: 'よこが $x+y$、たてが $x-y$' } : { lines: [ctr('5^2-3^2=25-9=16'), ctr('(5+3)(5-3)=8×2=16')], note: '$x=5$、$y=3$ でためすと、たしかに同じ。負の数でも成り立つ' }, { text: '「求めたい式」を「分かっている式」で表すのが、この単元の考え方。' }]),
  });
  b.add(calc(bareLead(`${N.p(s)}×${N.p(d)}`)), {
    label: '代入する',
    goal: '分かっている値を入れる',
    desc: `$x+y=${N.s(s)}$、$x-y=${N.s(d)}$ を、そのまま入れる`,
    quiz: chooseVal('値を入れると、どれ？', `$${N.p(s).replace(/^\((-[^()]*)\)/, '$1')}×${N.p(d)}$`, [
      [`$${N.p(s, true)}^2-${N.p(d, true)}^2$`, `$${N.s(s)}$ は $x$ ではなくて、$x+y$ の値だよ`],
      [`$${N.s(s)}+${N.p(d)}$`, '2つのかっこの間に省かれている記号は、何だった？'],
    ]),
    ...(pic ? { fig: relab(f(2).fig!, N.s(s), N.s(d)) } : flow(true)),
    why: pic
      ? why('長方形で見ると？', 'よこの長さと、たての長さが、もう分かっている長方形の面積になる。', [{ fig: relab(f(2).fig!, N.s(s), N.s(d)) }], '$x^2$ や $y^2$ を、1つずつ求めようとしなくてよい。')
      : why('かっこの中に、そのまま入れていいの？', '$x+y$ は1つのかたまりで、値がもう分かっている。だから、かっこごと数におきかえられる。', [{ lines: [calc0('(x+y)(x-y)'), calc(bareLead(`${N.p(s)}×${N.p(d)}`))], note: `$x+y$ が $${N.s(s)}$、$x-y$ が $${N.s(d)}$` }], '$x^2$ や $y^2$ を、1つずつ求めようとしなくてよい。'),
  });
  b.add(calc(ans), { label: '答えを出す', goal: '計算して、式の値を求める', desc: `$${N.p(s).replace(/^\((-[^()]*)\)/, '$1')}×${N.p(d)}=${ans}$`, quiz: chooseVal('式の値は、いくつ？', `$${ans}$`, [[`$${N.s(qsub(qmul(s, s), qmul(d, d)))}$`, `$${N.s(s)}$ と $${N.s(d)}$ を2乗していないかな？ いるのは、かけ算だけ`], val.n ? [`$${N.s(qneg(val))}$`, '符号を、たしかめよう'] : null, [`$${N.s(qadd(s, d))}$`, 'たすのではなくて、かけるよ'], [`$${N.s(qmul(val.n ? val : Q(1), Q(2)))}$`, 'もう一度、計算してみよう']]), ...(pic ? { fig: relab(f(2, ans).fig!, N.s(s), N.s(d)) } : flow(true, ans)) });
  return b.done({ answer: `$${ans}$`, check: `連立方程式を解くと $x=${N.s(x)}$、$y=${N.s(y)}$。$${sqMx(N.s(x))}-${sqMx(N.s(y))}=${ans}$ で同じ`, doneGoal: '式の値が求まった！' });
}
const relab = (s: Scene, sum: string, dif: string): Scene => ({ ...s, els: s.els.map((e) => (e.k === 'txt' && e.id === 'lb' ? { ...e, v: `x+y=${sum}` } : e.k === 'txt' && e.id === 'ld' ? { ...e, v: dif, size: fitSize(dif, LD_ROOM, 15, 11) } : e)) });

/* ---- 入力 ---- */

const RANGE = { min: -1000, max: 1000 };
const hasFrac = (v: Vals, from: number): boolean => v.f.slice(from).some((f) => nodesStr(f).includes('['));
function readVal(v: Vals, names: string[]): Job {
  const e = rExpr(v.f[0], '式', { vars: names.join('') });
  const s = nodesStr(v.f[0]);
  const env: Env = {};
  names.forEach((n, i) => (env[n] = rNum(v.f[i + 1], `${n} の値`, RANGE)));
  const p = toPoly(e);
  const used = new Set(p.flatMap((t) => Object.keys(t.m)));
  const typed = new Set((s.match(/[a-z]/g) ?? []) as string[]);
  if (!typed.size) throw new UserError(`式に、文字 ${names.join('・')} が入っていません。x²＋4x＋4 のように入れてください`);
  if (names.length === 2 && typed.size < 2) throw new UserError('文字が1つだけの式です。「文字が1つの式の値」の型で入れてください');
  void used;
  if (mWidth(mx(s)) > 19) throw new UserError('式が長すぎます。項の数を少なくしてください');
  if (p.some((t) => Object.values(t.m).reduce((a, n) => a + n, 0) > 4)) throw new UserError('次数が高すぎます。4次までの式を入れてください');
  if (p.length > 6) throw new UserError('項が多すぎます。まとめて6つまでの式を入れてください');
  let its: ReturnType<typeof multOf>;
  try {
    its = multOf(e);
  } catch {
    throw new UserError('この形の式は、まだ解けません。かっこの積・2乗・たし算・ひき算だけの式にしてください');
  }
  if (its.length > 6 || its.some((x) => x.k === 'd')) throw new UserError('この形の式は、まだ解けません。わり算の無い、かっこの積・2乗・たし算・ひき算の式にしてください');
  if (/\[/.test(s)) throw new UserError('式の係数は、整数か小数で入れてください。分数は、代入する数に使えます');
  if (unpar(e).k === 'v') throw new UserError('文字1つだけでは、計算する所がありません。x²＋4x＋4 のような式を入れてください');
  const dec = !hasFrac(v, 1);
  const r = pval(p, env);
  if (Math.abs(qnum(r)) > 1e8) throw new UserError('答えが大きくなりすぎます。もっと小さい数を入れてください');
  const N = new Num(dec);
  const giv = inputs(env, N);
  /* 長すぎてこまるのは、本当に画面に出す行だけ。先に展開する式では、もとの式にそのまま代入した行は出さない */
  const one = its.length === 1 && its[0].k === 'p';
  if ((one && mWidth(mx(subRaw(e, env, N))) > 23) || (!one && p.length && mWidth(mx(subPoly(p, env, N))) > 22)) throw new UserError('代入した式が長くなりすぎます。けた数の少ない数を入れるか、項の数を少なくしてください');
  return {
    text: `${giv.map((x) => plain(x)).join('、')} のとき ${plain(s)} の値`.slice(0, 46),
    ask: { text: `${giv.map((x) => `$${x}$`).join('、')} のとき、つぎの式の値を求めよう。`, lines: [ctr(s)] },
    start: '式の値を、楽に求める',
    solve: () => solveVal({ s, e, env, dec }),
    data: { v: qnum(r) },
  };
}
const KEYS = ['x', 'y', 'sq', 'pow', 'paren'] as const;
export const VAL: Part[] = [
  {
    kind: {
      k: 'val1',
      name: '文字が1つの式の値',
      group: '式の値',
      sub: 'x＝98 のとき x²＋4x＋4',
      form: 'x= {1} のとき、\n{0} の値',
      f: [
        { name: '式', keys: ['x', 'sq', 'pow', 'paren'], size: 'full' },
        { name: 'x の値', keys: ['frac'], size: 'm' },
      ],
      ex: [vals('val1', ['x^2+4x+4', '98']), vals('val1', ['x^2-5x-24', '28']), vals('val1', ['(x+3)^2-(x+2)(x+5)', '27']), vals('val1', ['x^2-9', '-7']), vals('val1', ['(x-4)(x+4)-(x-2)^2', '[1/2]'])],
    },
    read: (v) => readVal(v, ['x']),
  },
  {
    kind: {
      k: 'val2',
      name: '文字が2つの式の値',
      group: '式の値',
      sub: 'x＝7.5、y＝2.5 のとき x²−y²',
      form: 'x= {1} 、y= {2} のとき、\n{0} の値',
      f: [
        { name: '式', keys: [...KEYS], size: 'full' },
        { name: 'x の値', keys: ['frac'], size: 'm' },
        { name: 'y の値', keys: ['frac'], size: 'm' },
      ],
      ex: [vals('val2', ['x^2-y^2', '7.5', '2.5']), vals('val2', ['x^2-2xy+y^2', '53', '23']), vals('val2', ['(x+y)^2-(x-y)^2', '25', '-4']), vals('val2', ['x^2y+xy^2', '-3', '13']), vals('val2', ['(x+2y)(x-2y)-(x-y)^2', '4', '[1/2]'])],
    },
    read: (v) => readVal(v, ['x', 'y']),
  },
  {
    kind: {
      k: 'sym',
      name: '和と積から求める',
      group: '式の値',
      sub: 'x＋y＝5、xy＝3 のとき x²＋y²',
      form: 'x {a} y= {0} 、xy= {1} のとき、\n{b} の値',
      f: [
        { name: '和（差）', keys: ['frac'], size: 's' },
        { name: '積', keys: ['frac'], size: 's' },
      ],
      o: [
        { name: '和か差か', items: [{ v: 'sum', t: '＋' }, { v: 'dif', t: '−' }] },
        { name: '求める式', items: SYM.map(([v, , t]) => ({ v, t })) },
      ],
      ex: [vals('sym', [5, 3], ['sum', 'sq']), vals('sym', [7, 10], ['sum', 'ds']), vals('sym', [3, 4], ['dif', 'sq']), vals('sym', [6, 4], ['sum', 'com']), vals('sym', [5, 2], ['sum', 'tri']), vals('sym', [4, 3], ['sum', 'inv']), vals('sym', [5, 3], ['sum', 'rat'])],
    },
    read(v) {
      const mode = rOpt(v, 0, ['sum', 'dif'] as const),
        k = rOpt(v, 1, SYM.map((s) => s[0]));
      const p = rNum(v.f[0], mode === 'sum' ? 'x＋y の値' : 'x−y の値', { min: -100, max: 100 }),
        q = rNum(v.f[1], 'xy の値', { min: -1000, max: 1000 });
      if (mode === 'dif' && SUM_ONLY.includes(k)) throw new UserError('x−y と xy だけでは、この式の値は1つに決まりません。「x＋y」のほうをえらぶか、求める式を変えてください');
      if ((k === 'inv' || k === 'rat') && q.n === 0) throw new UserError('xy が 0 だと、x か y が 0 になり、分母が 0 になってしまいます。0 でない数にしてください');
      if (qnum(qadd(qmul(p, p), qmul(Q(mode === 'sum' ? -4 : 4), q))) < 0) throw new UserError(mode === 'sum' ? 'この和と積になる2つの数はありません。xy の値を、もっと小さくしてください' : 'この差と積になる2つの数はありません。xy の値を、もっと大きくしてください');
      const N = new Num(!hasFrac(v, 0));
      const t = SYM.find((s) => s[0] === k)!;
      const A = mode === 'sum' ? 'x+y' : 'x-y';
      return {
        text: `${plain(`${A}=${N.s(p)}`)}、${plain(`xy=${N.s(q)}`)} のとき ${t[2]}`.slice(0, 46),
        ask: { text: `$${A}=${N.s(p)}$、$xy=${N.s(q)}$ のとき、つぎの式の値を求めよう。`, lines: [ctr(t[1])] },
        start: '分かっている式を使って、式の値を求める',
        solve: () => solveSym(mode, p, q, k, N),
        data: { mode, p: qnum(p), q: qnum(q), k },
      };
    },
  },
  {
    kind: {
      k: 'pmv',
      name: '和と差から求める',
      group: '式の値',
      sub: 'x＋y と x−y から x²−y²',
      form: 'x＋y= {0} 、x−y= {1} のとき、\nx²−y² の値',
      f: [
        { name: 'x＋y の値', keys: ['frac'], size: 's' },
        { name: 'x−y の値', keys: ['frac'], size: 's' },
      ],
      ex: [vals('pmv', [12, 5]), vals('pmv', [7, -3]), vals('pmv', ['2.5', 4])],
    },
    read(v) {
      const s = rNum(v.f[0], 'x＋y の値', { min: -1000, max: 1000 }),
        d = rNum(v.f[1], 'x−y の値', { min: -1000, max: 1000 });
      const N = new Num(!hasFrac(v, 0));
      return {
        text: `${plain(`x+y=${N.s(s)}`)}、${plain(`x-y=${N.s(d)}`)} のとき x²−y²`,
        ask: { text: `$x+y=${N.s(s)}$、$x-y=${N.s(d)}$ のとき、つぎの式の値を求めよう。`, lines: [ctr('x^2-y^2')] },
        start: '分かっている式を使って、式の値を求める',
        solve: () => solvePmv(s, d, N),
        data: { s: qnum(s), d: qnum(d) },
      };
    },
  },
];
