/* 式の値：× を書きもどす → 文字の所に数を入れる → 計算する。計算そのものは共通の部品 Arith。画面には依存しない。 */
import { Arith } from '../../kit/arith.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { calc, calc0, ctr, eq } from './lines.ts';
import type { KitSolution, Why } from '../../kit/theme.ts';
import { rExpr, vals } from '../../kit/vals.ts';
import type { E } from '../../math/ast.ts';
import { plain } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import { valFig, type ValFig } from './figs.ts';
import { evalQ } from './evals.ts';
import { qadd, qeq, qneg, qmul, Q, type Rat } from './rat.ts';
import { allTerms, bodyMx, err, sumMx, treeOf, type Look, type Sum, type Term } from './tree.ts';
import { bFrac, bMul, Writer, type Phase } from './write.ts';

export interface ValP {
  e: E;
  /** 打ったとおりの式 */
  s: string;
  env: { v: string; q: Rat; dec: boolean }[];
}
export const envOf = (p: ValP): Record<string, Rat> => Object.fromEntries(p.env.map((x) => [x.v, x.q]));
const subOf = (p: ValP): Look['sub'] => Object.fromEntries(p.env.map((x) => [x.v, { v: x.q, dec: x.dec }]));

/** はぶかれた × と、分数の線を、記号にもどす（1手ずつの行は作らない） */
export function explicit(a: Sum, ph: readonly Phase[] = [bFrac, bMul]): Sum {
  for (const p of ph) for (let i = 0; i < 40 && allTerms(a).some((t) => p.f(t)); i++);
  return a;
}
/** 数を入れた式（記法） */
export const subText = (e: E, sub: Look['sub']): string => plainOf2(explicit(treeOf(e)), sub);
const plainOf2 = (a: Sum, sub: Look['sub']): string => sumMx(a, { pen: false, sub });

const sg = (s: string, first: boolean): string => (first || s.startsWith('-') ? s : `+${s}`);
/** 1つの項だけの式で、かけ合わされている − の個数。0 や、かっこのある式は、数えない（null） */
function minusIn(t: Term, env: Record<string, Rat>): number | null {
  let c = t.s < 0 ? 1 : 0;
  for (const { f } of [...t.up, ...(t.dn ?? [])]) {
    if (f.k !== 'n' && f.k !== 'v') return null;
    const n = f.k === 'n' ? f.v.n : env[f.v].n;
    if (!n) return null;
    if (n < 0) c += f.e ?? 1;
  }
  return c;
}
/** (−(−2)) のような「負の数の反対の数」。1つめのかっこの中身が、負の数 */
const OPP = /\(-(\(-((?:\[[^\]]*\]|[^()])+)\))\)(\^?)/g;
const wOpp: Why = why(
  '− が2つならぶと、なぜ + になるの？',
  '− は「反対の数」のしるし。反対の反対は、もとにもどる。',
  [{ lines: [eq('3 の反対', '-3'), eq('-3 の反対', '-(-3)=3')], note: '数直線で、0 をはさんで反対がわへ行って、もう一度もどってくる' }],
  '$(-x)^2$ と $-x^2$ は、ちがう式。かっこの中を、先に見よう。',
);
const one = (t: Term, L: Look): string => (t.s < 0 ? '-' : '') + bodyMx(t, L);

const wBox = (neg: boolean, v: string, k: string): Why =>
  neg
    ? why(
        'なぜ、（ ）をつけて入れるの？',
        '負の数は、− と数で1つの数。（ ）で1つにまとめてから、文字の場所に入れる。',
        [
          { lines: [calc0(`2×(${k})`), calc(nMx(qmul(Q(2), Q(Number(k)))))], note: `（ ）をわすれると、$2${k}$ のように、ひき算に見えてしまう` },
          { lines: [calc0('(-3)^2=(-3)×(-3)=9'), calc0('-3^2=-(3×3)=-9')], note: '累乗では、（ ）があるかどうかで、答えの符号が変わる' },
        ],
        `$${v}^2$ に $-3$ を入れるなら $(-3)^2$。$-${v}^2$ なら $-(-3)^2=-9$ だよ。`,
      )
    : why(
        '代入って、何をすること？',
        '文字は「数を入れる箱」。文字のかわりに数を入れることを、**代入する**という。',
        [
          { lines: [calc0(`2${v}`), calc(`2×${v}`), calc(`2×${k}`)], note: `$2${v}$ は、2 と $${v}$ のかけ算。箱に ${k.includes('[') ? `$${k}$` : k} を入れる` },
          { text: '計算して出てきた数を、**式の値**という。箱に入れる数が変わると、式の値も変わるよ。' },
        ],
        '$2x$ の $x$ に 3 を入れたら $2×3$。$23$ ではないよ。',
      );

export function solveVal(p: ValP): KitSolution {
  const b = steps();
  const tree = treeOf(p.e),
    sub = subOf(p),
    env = envOf(p);
  const names = p.env.map((x) => x.v);
  const dec = p.env.some((x) => x.dec) || /\d\.\d/.test(p.s);
  /* 2つめの文字は緑。図の札の色と、式の中の色を合わせる */
  const vpen = p.env[1] ? { [p.env[1].v]: 'c' } : undefined,
    look: Look = { pen: true, ...(vpen ? { vpen } : {}) },
    pic: Look = { pen: false, hue: true, ...(vpen ? { vpen } : {}) };
  /* 図に使う、項ごとの文字 */
  const full = explicit(treeOf(p.e));
  const tv = full.map((t) => evalQ(rExpr(vals('v', [one(t, { pen: false, sub })]).f[0], '式'), {}));
  const total = evalQ(p.e, env);
  const F: ValFig = {
    env: p.env.map((x) => [x.v, nMx(x.q, x.dec)]),
    terms: full.map((t, i) => ({
      raw: sg(one(treeOf(p.e)[i], pic), !i),
      full: sg(one(t, pic), !i),
      sub: sg(one(t, { ...pic, sub }), !i),
      val: sg(nMx(tv[i], dec), !i),
    })),
    total: nMx(total, dec),
  };
  const say = p.env.map((x) => `$${x.v}=${nMx(x.q, x.dec)}$`).join('、');
  b.start([ctr(sumMx(tree, look))], { label: '問題の式', desc: `文字は、数を入れる箱。${say} を入れて計算する`, goal: sumMx(explicit(treeOf(p.e)), { pen: false }) === sumMx(tree, { pen: false }) ? '文字の所に、数を入れる' : 'はぶかれている記号を、書きもどす', fig: valFig(F, 0) });
  const w = new Writer(b, tree, { line: ctr, phases: [bFrac, bMul], ...(vpen ? { vpen } : {}) });
  if (w.run()) b.done({ answer: '' }).S.slice(1).forEach((s) => (s.fig = valFig(F, 1)));
  /* 数を入れる */
  const neg = p.env.find((x) => x.q.n < 0);
  const text = sumMx(tree, { pen: false, sub });
  const bare: [string, string][] = [];
  const naked = (s: string): string => s.replace(/\((-[^()]*)\)/g, '$1');
  const bareText = naked(text);
  /* 4(x+6) の x に入れるときの（ ）なしや、ab の a と b を入れかえたものは、値が正解と同じになる。まちがいには入れない */
  const wrong = (s: string): boolean => {
    if (/[×÷+-]-/.test(s)) return true;
    try {
      return !qeq(evalQ(rExpr(vals('v', [s]).f[0], '式'), {}), total);
    } catch {
      return true;
    }
  };
  if (neg && bareText !== text && !/^-[^()]*$/.test(bareText) && wrong(bareText)) bare.push([`$${naked(text)}$`, '負の数は、（ ）をつけて、1つの数として入れよう']);
  const glued = p.s.match(new RegExp(`(\\d)([${names.join('')}])`));
  const x0 = p.env.find((x) => glued && x.v === glued[2]);
  if (glued && x0 && x0.q.n > 0 && x0.q.d === 1) bare.push([`$${p.s.replace(glued[0], `${glued[1]}${nMx(x0.q)}`).replace(/[a-z]/g, (c) => nMx(env[c] ?? Q(1)))}$`, `$${glued[0]}$ は $${glued[1]}×${glued[2]}$。間に × があるよ`]);
  const maybe = (s: string, w: string): void => void (wrong(s) && bare.push([`$${s}$`, w]));
  if (p.env.length > 1) maybe(sumMx(tree, { pen: false, sub: { [names[0]]: sub![names[1]], [names[1]]: sub![names[0]] } }), `どちらの文字に、どちらの数を入れるか、もう一度見よう`);
  for (const q of p.env) {
    /* 2乗のときは、符号をまちがえても値が同じになるので、出ない */
    if (bare.length < 3 && q.q.n) maybe(sumMx(tree, { pen: false, sub: { ...sub, [q.v]: { v: qneg(q.q), dec: q.dec } } }), `$${q.v}$ に入れるのは $${nMx(q.q, q.dec)}$。符号をたしかめよう`);
  }
  const k = nMx(p.env[0].q, p.env[0].dec);
  b.add(ctr(sumMx(tree, { ...look, sub })), {
    label: '数を代入する',
    goal: '文字の所に、数を入れる',
    desc: neg ? `文字の所に、数を入れる。負の数 $${nMx(neg.q, neg.dec)}$ は（ ）をつける` : `文字の所に、${say} を入れる`,
    quiz: choose(`${say} を入れると、どれ？`, `$${text}$`, bare),
    fig: valFig(F, 2),
    why: neg ? wBox(true, neg.v, neg.q.d === 1 ? nMx(neg.q) : '-3') : wBox(false, p.env[0].v, k),
  });
  /* (−(−2))² のように、かっこの中が「負の数の反対の数」なら、先に1つの数になおす */
  const flat = text.replace(OPP, (_, _in: string, k: string, up: string) => (up && k.startsWith('[') ? `(${k})^` : k + up));
  if (flat !== text) {
    const inn = [...text.matchAll(OPP)][0],
      keep = text.replace(OPP, '$1$3');
    b.add(ctr(flat), {
      label: 'かっこの中をなおす',
      goal: 'かっこの中を、1つの数にする',
      desc: `$-${inn[1]}$ は、$-${inn[2]}$ の反対の数。だから、$${inn[2]}$`,
      why: wOpp,
      quiz: choose('かっこの中をなおすと、どれ？', `$${flat}$`, [
        ...(wrong(keep) ? ([[`$${keep}$`, '− が2つあるよ。反対の反対は、どうなるかな']] as [string, string][]) : []),
        ...(wrong(`-${flat}`) ? ([[`$-${flat}$`, '前の − は、かっこの中にあるよ']] as [string, string][]) : []),
      ]),
      fig: valFig(F, 2),
    });
  }
  /* 計算する */
  const e2 = rExpr(vals('v', [flat]).f[0], '式');
  const from = b.done({ answer: '' }).S.length;
  const a = new Arith(b, e2, { quiz: true, line: (m) => ctr(m) });
  let got = false;
  if (e2.k !== 'n') {
    a.run();
    got = true;
  }
  const S = b.done({ answer: '' }).S;
  const last = F.terms.length > 1 ? 4 : 3;
  let stage = 2;
  for (let i = from; i < S.length; i++) {
    const t = S[i].lines.map((l) => (l.kind === 'text' ? '' : plain(l.R))).join('');
    if (i === S.length - 1) stage = last;
    else if (stage < 3 && F.terms.length > 1 && !/[×÷²³⁴⁵⁶(]/.test(t)) stage = 3;
    S[i].fig = valFig(F, stage);
  }
  /* x=0 のときなど、まちがいの選択肢がつくれなかったときも、答えは問う */
  if (!b.asked) b.ask(choose('式の値は、どれ？', `$${nMx(total, dec)}$`, [[`$${nMx(qadd(total, Q(1)), dec)}$`, '1つずつ、順番に計算しなおしてみよう'], [`$${nMx(qadd(total, Q(2)), dec)}$`, '入れた数を、もう一度見よう']]));
  const ans = nMx(total, dec),
    minus = full.length === 1 ? minusIn(full[0], env) : null;
  if (!got) S[S.length - 1].fig = valFig(F, last);
  /* もう1つの数を入れて、値が変わることを見せる */
  const other = p.env.map((x) => ({ ...x, q: x.q.n === 0 ? Q(1) : Q(0), dec: false }));
  let more = '';
  try {
    const o2 = evalQ(p.e, Object.fromEntries(other.map((x) => [x.v, x.q])));
    more = `${other.map((x) => `$${x.v}=${nMx(x.q)}$`).join('、')} を入れると $${nMx(o2, dec)}$。入れる数が変わると、式の値も変わる。`;
  } catch {
    more = '0 でわることはできないので、分母の文字に 0 は入れられない。';
  }
  return b.done({
    answer: `$${ans}$`,
    check: `${F.terms.length > 1 ? `項ごとに見ると、$${F.terms.map((t) => t.val).join('')}=${ans}$。` : minus ? `符号だけを見ると、− が ${minus} 個かかっている。${minus % 2 ? '奇数個だから、答えは負の数' : '偶数個だから、答えは正の数'}。` : a.order ? `計算した順番は、${a.order}。` : ''}${more}`,
    doneGoal: '式が、1つの数になった！',
  });
}
export { eq, err };
