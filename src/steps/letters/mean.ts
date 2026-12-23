/* 式の意味を読む（文字の式 → ことば）。画面には依存しない。 */
import { choose, steps, why } from '../../kit/build.ts';
import { calc, calc0, ctr, eq, say } from './lines.ts';
import type { Tools } from '../../kit/rng.ts';
import type { FieldDef, KitSolution, Why } from '../../kit/theme.ts';
import { nodesStr, rOpt, vals, type Vals } from '../../kit/vals.ts';
import type { EdNode } from '../../core/step.ts';
import { varsOf, type E } from '../../math/ast.ts';
import { monoKey, toPoly, type Poly } from '../../math/poly.ts';
import { nMx } from '../../math/num.ts';
import { bars, boxAt, seg, txt, type El, type Scene } from './el.ts';
import { at, hue, PW, REL, sheet, unitRow, type Rel } from './figs.ts';
import { bold, evalAt, exprE, relWord, subst, wRel, type Mod } from './flow.ts';
import { Q, qeq } from './rat.ts';
import { err, PEN, readE, sumMx, treeOf } from './tree.ts';

/* ---- 場面 ---- */

type SK = 'fee' | 'fruit' | 'pen';
interface Scn {
  t: string;
  /** 1つめ・2つめの名前と、数え方 */
  a: [string, string];
  b: [string, string];
  /** 量の名前（入館料・代金） */
  q: string;
  /** 数えるものの名前（人数・個数） */
  n: string;
}
const SC: Record<SK, Scn> = {
  fee: { t: '大人・子どもの入館料', a: ['大人', '人'], b: ['子ども', '人'], q: '入館料', n: '人数' },
  fruit: { t: 'りんご・みかんの代金', a: ['りんご', '個'], b: ['みかん', '個'], q: '代金', n: '個数' },
  pen: { t: 'ノート・ペンの代金', a: ['ノート', '冊'], b: ['ペン', '本'], q: '代金', n: '数' },
};
const SOPT = { name: '場面', items: (Object.keys(SC) as SK[]).map((v) => ({ v, t: SC[v].t })) };
const LF = (name: string): FieldDef => ({ name, keys: ['a', 'b', 'x', 'y'], ops: '', size: 's' });
const EF = (name: string): FieldDef => ({ name, keys: ['a', 'b', 'x', 'y', 'paren', 'frac'], ops: '+-*/.', size: 'l' });

const one = (n: readonly EdNode[], name: string): string => {
  const s = nodesStr(n);
  if (!s) throw err(`${name}が空です。文字を1つ入れてください（例：a）`);
  if (!/^[a-z]$/.test(s)) throw err(`${name}には、文字を1つだけ入れてください（例：a）`);
  return s;
};

/** 式を読みとったもの。k は、答えのことばの形 */
interface Phrase {
  k: 'one' | 'sum' | 'diff' | 'change' | 'amt';
  /** 1つめ・2つめの、いくつ分か */
  ca: number;
  cb: number;
  /** 出したお金など、文字のない（または、べつの文字の）部分 */
  n: string;
  t: string;
}
const cnt = (s: [string, string], c: number): string => `${s[0]} ${Math.abs(c)} ${s[1]}`;
function phrase(p: Poly, a: string, b: string, s: Scn, name: string, more = false): Phrase {
  let ca = 0,
    cb = 0;
  const rest: string[] = [];
  let sign = 1;
  for (const t of p) {
    const k = monoKey(t.m);
    if (t.c.d !== 1) throw err(`${name}の係数は、整数にしてください（${s.n}を表すため）`);
    if (k === monoKey({ [a]: 1 })) ca = t.c.n;
    else if (k === monoKey({ [b]: 1 })) cb = t.c.n;
    else {
      const ls = Object.entries(t.m);
      if (ls.length > 1 || (ls[0] && ls[0][1] > 1) || (ls[0] && t.c.n !== 1) || ls.some(([v]) => v === a || v === b)) throw err(`${name}に、この場面では意味の分からない項があります。$2a+3b$ や $1000-3a$ のような式にしてください`.replace(/\$/g, ''));
      rest.push(ls[0] ? ls[0][0] : String(Math.abs(t.c.n)));
      if (!ls[0] && t.c.n < 0) sign = -1;
    }
  }
  if (rest.length > 1) throw err(`${name}の、文字 ${a}・${b} の無い項は、1つだけにしてください`);
  if (Math.max(Math.abs(ca), Math.abs(cb)) > 99) throw err(`${name}の${s.n}は、99 までにしてください`);
  const A = cnt(s.a, ca),
    B = cnt(s.b, cb);
  if (rest.length) {
    if (!ca && !cb && sign > 0) return { k: 'amt', ca, cb, n: rest[0], t: `$${rest[0]}$ 円` };
    if (more && ca >= 0 && cb >= 0) return { k: 'amt', ca, cb, n: rest[0], t: `${ca && cb ? `${A}と${B}の${s.q}の合計` : `${ca ? A : B}の${s.q}`}${sign > 0 ? `に $${rest[0]}$ 円をたした金額` : `から $${rest[0]}$ 円をひいた金額`}` };
    if (sign < 0 || ca > 0 || cb > 0) throw err(`${name}は、「お金 − 代金」の形にしてください（例：1000−3${a}）`);
    const used = ca && cb ? `${A}と${B}` : ca ? A : B;
    return { k: 'change', ca, cb, n: rest[0], t: `$${rest[0]}$ 円出して、${used}の${s.q}をはらったおつり` };
  }
  if (!ca && !cb) throw err(`${name}に、文字 ${a} か ${b} を入れてください`);
  if (ca && cb) {
    if (ca > 0 && cb > 0) return { k: 'sum', ca, cb, n: '', t: `${A}と${B}の${s.q}の合計` };
    if (ca < 0 && cb < 0) throw err(`${name}が、いつも負の数になってしまいます。符号を見なおしてください`);
    return ca > 0 ? { k: 'diff', ca, cb, n: '', t: `${A}の${s.q}と、${B}の${s.q}との差` } : { k: 'diff', ca, cb, n: '', t: `${B}の${s.q}と、${A}の${s.q}との差` };
  }
  if ((ca || cb) < 0) throw err(`${name}が、いつも負の数になってしまいます。符号を見なおしてください`);
  return { k: 'one', ca, cb, n: '', t: `${ca ? A : B}の${s.q}` };
}

/** 項ごとの箱の図 */
function termFig(ph: Phrase, a: string, b: string, s: Scn, st: number, name = ''): Scene {
  const rows: ((y: number) => ReturnType<typeof unitRow>)[] = [];
  if (ph.k === 'change') rows.push((y) => bars('t', [{ parts: [{ n: 3, v: st >= 1 ? s.q : '？', pen: 'a' }, { n: 2, v: st >= 2 ? 'おつり' : '？', pen: 'b', hot: st >= 2 }], up: [{ of: [0, 1], v: `出したお金 ${hue(ph.n)}円` }] }], { y, h: 28 }));
  const row = (id: string, w: [string, string], l: string, c: number, pen: 'a' | 'c'): void => {
    if (c) rows.push((y) => unitRow({ id, name: w[0], each: `${hue(l)}円`, n: Math.abs(c), count: st >= 1 ? `${Math.abs(c)}${w[1]}` : '', max: 60, pen, ...(st >= 1 && ph.k !== 'change' ? { total: `${hue(`${Math.abs(c) === 1 ? '' : Math.abs(c)}${l}`)}円` } : {}), keep: ph.k !== 'change' }, y));
  };
  row('u', s.a, a, ph.ca, 'a');
  row('w', s.b, b, ph.cb, 'c');
  return sheet(`${name}式の項ごとに、値段の箱をならべた図`, rows, { gap: 4 });
}

/** その問題の数で説明する。係数が 1 のときと、大きいときは 2 で */
const wTerm = (l: string, n0: number, w: [string, string], s: Scn): Why => {
  const n = n0 >= 2 && n0 <= 6 ? n0 : 2;
  return why(
    `${n}${l} は、${l} が何をしているの？`,
    `$${n}${l}$ は $${l}×${n}$ のこと。$${l}$ は「1つ分の値段」、${n} は「いくつ分」。`,
    [{ lines: [calc0(`${n}${l}`), calc(`${l}×${n}`), calc(Array(n).fill(l).join('+'))], note: `$${l}$ 円が ${n} つ分だから、${w[0]} ${n} ${w[1]}分の${s.q}` }],
    `数は${s.n}、文字は1つ分の値段。逆に読まないようにしよう。`,
  );
};
/** わかりやすい値段を入れた例で説明する。個数は、その問題の係数を使う */
function wJoin(ph: Phrase, k: Phrase['k'] = ph.k): Why {
  const m = Math.abs(ph.ca),
    n = Math.abs(ph.cb),
    /* 差の例は、ひかれるほうを高い値段にして、いつも正の数にする */
    [u, v] = ph.ca > 0 ? [m, n] : [n, m],
    big = 500 * u,
    small = Math.min(50, Math.floor((big - 10) / Math.max(v, 1) / 10) * 10) * v,
    used = [m ? `200×${m}` : '', n ? `100×${n}` : ''].filter(Boolean).join('+'),
    pay = 200 * m + 100 * n,
    have = Math.max(/^\d+$/.test(ph.n) ? Number(ph.n) : 1000, Math.ceil((pay + 1) / 1000) * 1000);
  return k === 'sum'
    ? why('＋ や − は、どう読むの？', '＋ でつながっていたら「合計」、− でつながっていたら「差」や「残り」。', [m && n ? { lines: [calc0(used), calc(String(pay))], note: `1つ 200 円と 100 円のとき。2つの金額をたして ${pay} 円。これが合計` } : { lines: [calc0('200×2+100×3'), calc('700')], note: '2つの金額をたして 700 円。これが合計' }], '$2a+3b$ を $5ab$ とまとめないように。値段のちがうものは、べつべつに計算するよ。')
    : k === 'diff'
      ? why('「差」は、何を表すの？', '− でつながっていたら、どれだけちがうか（差）を表す。', [{ lines: [calc0(`500×${u}-${small / Math.max(v, 1)}×${v}`), calc(`${big}-${small}`), calc(String(big - small))], note: `1つ 500 円と ${small / Math.max(v, 1)} 円のとき。${big} 円と ${small} 円のちがいは、${big - small} 円` }], '「合計」「差」「残り」。＋ と − を見て、読み分けよう。')
      : why('数や、ほかの文字から、ひいているのは？', '「出したお金 − 代金」の形なら、残りの「おつり」を表す。', [{ lines: [calc0(m && n ? `${have}-(${used})` : `${have}-${used}`), calc(`${have}-${pay}`), calc(String(have - pay))], note: `${pay} 円はらうので、${have} 円からひくと、おつりは ${have - pay} 円` }], '$100-20a$ を、$(100-20)a$ と読まないように。ひくのは $20a$ のまとまりだよ。');
}

/* ---- 式は何を表すか ---- */

interface Mean {
  a: string;
  b: string;
  s: SK;
  e: E;
  src: string;
  ph: Phrase;
}
function readPair(v: Vals): { a: string; b: string; s: SK } {
  const s = rOpt(v, 0, Object.keys(SC) as SK[]);
  const a = one(v.f[0], `${SC[s].a[0]}の値段`),
    b = one(v.f[1], `${SC[s].b[0]}の値段`);
  if (a === b) throw err('2つの値段には、ちがう文字を使ってください');
  return { a, b, s };
}
const polyOf = (e: E): Poly => toPoly(e);
const costs = (a: string, b: string, s: Scn): string => `${s.a[0]}1${s.a[1]}の${s.q}を $${a}$ 円、${s.b[0]}1${s.b[1]}の${s.q}を $${b}$ 円とする`;

/** 項を1つずつ読む手（mean と mrel で共通） */
function readTerms(b: ReturnType<typeof steps>, ph: Phrase, p: { a: string; b: string; s: SK }, fig: (st: number) => Scene, whys: boolean): void {
  const s = SC[p.s];
  const ts = [
    { w: s.a, l: p.a, c: ph.ca, o: s.b },
    { w: s.b, l: p.b, c: ph.cb, o: s.a },
  ].filter((t) => t.c);
  ts.forEach((t, i) => {
    const n = Math.abs(t.c),
      mx = `${n === 1 ? '' : n}${t.l}`;
    b.add([eq(hue(mx), `${hue(t.l)}×${hue(String(n))}`), say(`${t.w[0]} **${n} ${t.w[1]}分**の${s.q}`)], {
      label: `${t.w[0]}の項を読む`,
      goal: '項を1つずつ、ことばになおす',
      desc: `$${t.l}$ は${t.w[0]}1${t.w[1]}の${s.q}。それが ${n} ${t.w[1]}分`,
      why: whys && i === 0 ? wTerm(t.l, n, t.w, s) : undefined,
      quiz: choose(`$${mx}$ は、何を表す？`, `${t.w[0]} ${n} ${t.w[1]}の${s.q}`, [
        [`${t.w[0]}の${s.n}の ${n} 倍`, `$${t.l}$ は${s.n}ではなく、1${t.w[1]}分の${s.q}だよ`],
        [`${t.o[0]} ${n} ${t.o[1]}の${s.q}`, `$${t.l}$ が何の値段かを、問題の文で見よう`],
        [`${t.w[0]} 1 ${t.w[1]}の${s.q}と ${n} 円の合計`, `くっついているのは、かけ算だよ`],
      ]),
      fig: fig(1),
      fresh: true,
    });
  });
}
const KW: Record<Phrase['k'], string> = { sum: '合計', diff: '差', change: 'おつり', one: 'それだけ', amt: '' };

export const mean: Mod<Mean> = {
  kind: {
    k: 'mean',
    name: '式の意味',
    group: '式を読む',
    sub: '2a＋3b は何を表す？',
    form: '{a}\n1つめが1つ {0} 円、2つめが1つ {1} 円のとき、\n式 {2} は何を表す？',
    f: [LF('1つめの値段'), LF('2つめの値段'), EF('式')],
    o: [SOPT],
    ex: [vals('mean', ['a', 'b', '2a+3b'], ['fee']), vals('mean', ['x', 'y', '1000-(3x+y)'], ['fruit']), vals('mean', ['a', 'b', '5a-2b'], ['pen'])],
    note: '値段は文字で入れる。式は $2a+3b$、$1000-3a$ のように',
  },
  make: (t) => {
    const s = t.pick(['fee', 'fruit', 'pen'] as const),
      [a, b] = t.pick([['a', 'b'], ['x', 'y']] as const);
    const m = t.ri(2, 5),
      n = t.ri(2, 6);
    return vals('mean', [a, b, t.pick([`${m}${a}+${n}${b}`, `${m}${a}+${b}`, `${t.pick([1000, 2000, 5000])}-${m}${a}`, `1000-(${m}${a}+${n}${b})`, `${a}-${b}`, `${m}${a}-${n}${b}`, `2000-${m}${a}-${n}${b}`])], [s]);
  },
  read(v) {
    const p = readPair(v);
    const e = readE(v.f[2], '式');
    if (varsOf(e).includes('π')) throw err('この場面では、π は使いません');
    if (e.k === 'v' || e.k === 'n') throw err(`$2${p.a}+3${p.b}$ のように、計算のある式を入れてください`.replace(/\$/g, ''));
    const ph = phrase(polyOf(e), p.a, p.b, SC[p.s], '式');
    if (ph.k === 'amt') throw err(`式に、文字 ${p.a} か ${p.b} を入れてください`);
    return { ...p, e, src: nodesStr(v.f[2]), ph };
  },
  text: ({ src, s }) => `式 ${src.replace(/-/g, '−')} の意味（${SC[s].t}）`,
  ask: ({ a, b, s, src }) => `${costs(a, b, SC[s])}。式 $${src}$ は、何を表しているか。`,
  start: () => '式が表す意味を、ことばで答える',
  solve(p): KitSolution {
    const { ph, src } = p,
      s = SC[p.s],
      b = steps();
    const fig = (st: number): Scene => termFig(ph, p.a, p.b, s, st);
    b.start(ctr(sumMx(treeOf(p.e), PEN)), { label: '式を項に分けて見る', desc: `$${p.a}$ は${s.a[0]}、$${p.b}$ は${s.b[0]}の値段（1${s.a[1] === s.b[1] ? s.a[1] : 'つ'}分）`, goal: '式を、項ごとに区切って読む', fig: fig(0) });
    readTerms(b, ph, p, fig, true);
    if (ph.k !== 'one') {
      const word = KW[ph.k];
      b.add([ctr(hue(src)), say(ph.k === 'change' ? `$${ph.n}$ 円から、代金をひいた残り` : `2つの${s.q}の${word}`)], {
        label: '＋ と − を読む',
        goal: '項と項を、どうつないでいるかを見る',
        desc: ph.k === 'sum' ? '＋ でつながっているから、合計' : ph.k === 'diff' ? '− でつながっているから、差' : `出したお金 $${ph.n}$ 円から、${s.q}をひいている。残りは、おつり`,
        why: wJoin(ph),
        quiz: choose('つなぎ方から、何が分かる？', ph.k === 'change' ? '代金をはらった残り（おつり）' : `2つの${s.q}の${word}`, [
          ph.k !== 'sum' && [`2つの${s.q}の合計`, '合計なら、＋ でつながっているはずだよ'],
          ph.k !== 'diff' && [`2つの${s.q}の差`, ph.k === 'sum' ? '差なら、− でつながっているはずだよ' : '何から何をひいているかを、もう一度見よう'],
          [`2つの${s.n}の合計`, `$${p.a}$ や $${p.b}$ は、${s.n}ではなく値段だよ`],
          ph.k !== 'change' && ['出したお金のおつり', '出したお金を表す数は、式の中にあるかな'],
        ]),
        fig: fig(2),
        fresh: true,
      });
    }
    b.add([ctr(hue(src)), say(`${bold(ph.t)}（円）`)], {
      label: 'ことばで答える',
      goal: '単位もつけて、意味をまとめる',
      desc: '値段 × 数 なので、単位は「円」',
      quiz: choose('この式の単位は、どれ？', '円', [[`${s.a[1]}`, `$${p.a}$ は${s.n}ではなく、値段（円）だよ`], ['単位はない', '値段をたしたり、ひいたりした結果だよ']]),
      why: ph.k === 'one' ? wJoin(ph, 'sum') : undefined,
      fig: fig(2),
    });
    const env = { [p.a]: Q(p.s === 'fee' ? 500 : 120), [p.b]: Q(p.s === 'fee' ? 200 : 50), ...Object.fromEntries(varsOf(p.e).filter((v) => v !== p.a && v !== p.b).map((v) => [v, Q(10000)])) };
    const on = Object.fromEntries(Object.entries(env).filter(([k]) => varsOf(p.e).includes(k)));
    return b.done({ answer: `${ph.t}（円）`, check: `${Object.entries(on).map(([k, v]) => `$${k}=${nMx(v)}$`).join('、')} なら、$${subst(src, on)}=${nMx(evalAt(src, on))}$（円）。${ph.t.replace(/\$/g, '').length > 0 ? 'ことばのとおりに計算しても、同じになる。' : ''}`, doneGoal: '式を、ことばで読めた！' });
  },
};

/* ---- 等式・不等式は何を表すか ---- */

interface MRel extends Mean {
  r: Rel;
  e2: E;
  src2: string;
  p2: Phrase;
}
const ROPT = { name: '記号', items: [{ v: 'eq', t: '＝' }, { v: 'le', t: '≦' }, { v: 'ge', t: '≧' }, { v: 'lt', t: '＜' }, { v: 'gt', t: '＞' }] };
const RT = ['eq', 'le', 'ge', 'lt', 'gt'] as const;
const tail = (r: Rel, right: string, rest: boolean): string => (r === 'eq' ? `${right}と等しい` : r === 'gt' ? `${right}より${rest ? '多い' : '高い'}` : r === 'lt' ? `${right}未満である` : relWord(r, right) + 'である');
export const mrel: Mod<MRel> = {
  kind: {
    k: 'mrel',
    name: '関係の式の意味',
    group: '式を読む',
    sub: '等式・不等式を、ことばで読む',
    form: '{a}\n1つめが1つ {0} 円、2つめが1つ {1} 円のとき、\n{2} {b} {3}\nは、どんなことを表す？',
    f: [LF('1つめの値段'), LF('2つめの値段'), EF('左辺'), EF('右辺')],
    o: [SOPT, ROPT],
    ex: [vals('mrel', ['a', 'b', '2a+3b', '3000'], ['fee', 'le']), vals('mrel', ['a', 'b', 'a', 'b+50'], ['fruit', 'eq']), vals('mrel', ['a', 'b', '1000-3a', 'c'], ['pen', 'eq'])],
    note: '左辺と右辺を、べつべつの欄に入れる',
  },
  make: (t) => {
    const s = t.pick(['fee', 'fruit', 'pen'] as const),
      [a, b] = t.pick([['a', 'b'], ['x', 'y']] as const);
    const m = t.ri(2, 5),
      n = t.ri(2, 6);
    const r = t.pick(['le', 'ge', 'lt', 'gt'] as const);
    const f = t.pick([
      [`${m}${a}+${n}${b}`, String(t.pick([1000, 2000, 3000])), r],
      [`${m}${a}+${b}`, String(t.pick([500, 1000, 2000])), r],
      [`${m}${a}`, `${n + 1}${b}`, t.pick(['eq', 'gt', 'lt'] as const)],
      [`1000-${m}${a}`, 'c', 'eq'],
      [`${a}+${b}`, 'c', 'eq'],
      [a, `${b}+${t.ri(2, 12) * 10}`, 'eq'],
      [`${m}${a}+${n}${b}`, '1000', 'eq'],
    ] as const);
    return vals('mrel', [a, b, f[0], f[1]], [s, f[2]]);
  },
  read(v) {
    const p = readPair(v),
      r = rOpt(v, 1, RT);
    const e = readE(v.f[2], '左辺'),
      e2 = readE(v.f[3], '右辺');
    const ph = phrase(polyOf(e), p.a, p.b, SC[p.s], '左辺'),
      p2 = phrase(polyOf(e2), p.a, p.b, SC[p.s], '右辺', true);
    if (ph.k === 'amt') throw err(`左辺に、文字 ${p.a} か ${p.b} の入った式を入れてください。右辺にあるときは、左辺と右辺を入れかえてください`);
    return { ...p, e, src: nodesStr(v.f[2]), ph, r, e2, src2: nodesStr(v.f[3]), p2 };
  },
  text: ({ src, src2, r, s }) => `${src}${REL[r].s}${src2} の意味（${SC[s].q}）`.replace(/-/g, '−'),
  ask: ({ a, b, s, src, src2, r }) => `${costs(a, b, SC[s])}。$${src}${REL[r].s}${src2}$ は、どんなことを表しているか。`,
  start: () => '式が表す関係を、ことばで答える',
  solve(p): KitSolution {
    const { ph, p2, r } = p,
      s = SC[p.s],
      sy = REL[r].s,
      b = steps();
    const fig = (st: number): Scene => termFig(ph, p.a, p.b, s, st);
    const all = `${hue(p.src)}${sy}${hue(p.src2)}`;
    b.start(ctr(all), { label: '左辺と右辺に分ける', desc: `$${sy}$ の左がわ（左辺）と、右がわ（右辺）を、べつべつに読む`, goal: 'まず、左辺が何を表すかを読む', fig: fig(0) });
    readTerms(b, ph, p, fig, true);
    const L = ph.t,
      R = p2.t;
    b.add([say(`左辺：${bold(L)}`), say(`右辺：${bold(R)}`)], {
      label: '左辺と右辺をことばに',
      goal: '左辺と右辺を、それぞれことばにする',
      desc: ph.k === 'sum' ? '＋ だから、左辺は合計' : ph.k === 'change' ? '出したお金から、代金をひいた残りは、おつり' : ph.k === 'diff' ? '− だから、左辺は差' : `左辺は、1つの項だけ${p2.k === 'amt' && (p2.ca || p2.cb) ? '。右辺は、代金と、文字のない金額に分けて読む' : ''}`,
      why: wJoin(ph, ph.k === 'one' ? 'sum' : ph.k),
      quiz: choose('左辺は、何を表す？', `${L}`, [ph.k !== 'one' && [`${ph.k === 'sum' ? L.replace('合計', '差') : `${cnt(s.a, ph.ca || 1)}の${s.q}`}`, '＋ か − かを、もう一度見よう'], [`${s.a[0]}と${s.b[0]}の${s.n}の合計`, `文字は${s.n}ではなく、値段だよ`], ph.k === 'one' && [`${s.a[0]}の${s.n}`, `文字は${s.n}ではなく、値段だよ`]]),
      fig: fig(2),
      fresh: true,
    });
    const full = `${L}は、${tail(r, R, ph.k === 'change')}`;
    const bad = (x: Rel, w: string): [string, string] => [`${L}は、${tail(x, R, ph.k === 'change')}`, w];
    const inc = 'その数をふくむかどうか、記号の下の線を見よう',
      dir = '口が開いているほうが、大きいよ';
    b.add([ctr(all), say(bold(full))], {
      label: '関係をことばで答える',
      goal: `左右をつなぐ記号 ${sy === '>' ? '＞' : sy === '<' ? '＜' : sy === '=' ? '＝' : sy} を読む`,
      desc: r === 'eq' ? '＝ は、左辺と右辺が等しいことを表す' : `$${sy}$ は、左辺が右辺${r === 'gt' ? 'より大きい' : r === 'lt' ? 'より小さい' : REL[r].name}ことを表す`,
      why: wRel(r),
      quiz: choose('この式は、どんな関係？', full, r === 'eq' ? [bad('gt', '＝ は「等しい」の記号だよ'), bad('lt', '＝ は「等しい」の記号だよ')] : r === 'le' ? [bad('lt', inc), bad('ge', dir), bad('eq', '等号だけではなく、不等号がついているよ')] : r === 'ge' ? [bad('gt', inc), bad('le', dir), bad('eq', '等号だけではなく、不等号がついているよ')] : r === 'lt' ? [bad('le', inc), bad('gt', dir)] : [bad('ge', inc), bad('lt', dir)]),
      fig: fig(2),
      fresh: true,
    });
    /* a=b+50 は「みかんより 50 円高い」と読んでもよい */
    const plus = /^(.*)に (\$[^$]*\$ 円)をたした金額$/.exec(R),
      also = r === 'eq' && ph.k === 'one' && plus ? `「${L}は、${plus[1]}より ${plus[2]}高い」と答えても、同じ意味。` : '';
    return b.done({ answer: full, check: `${also}もう一度、ことばから式にもどしてみよう。「${full}」は、左から順に $${p.src}$、$${sy}$、$${p.src2}$。もとの式と同じになる。`, doneGoal: '関係を、ことばで読めた！' });
  },
};

/* ---- 長方形の式の意味 ---- */

interface MRect {
  a: string;
  b: string;
  src: string;
  e: E;
  c: 'area' | 'peri' | 'half' | 'aa' | 'bb' | 'ab' | 'ba' | 'tri';
}
const MR: Record<MRect['c'], { t: string; u: string; read: string }> = {
  area: { t: '長方形の面積', u: "'cm'^2", read: 'たて × よこ' },
  peri: { t: '長方形のまわりの長さ', u: "'cm'", read: 'たて2本と、よこ2本を合わせた長さ' },
  half: { t: 'たてとよこの長さの和', u: "'cm'", read: 'たて1本と、よこ1本を合わせた長さ' },
  aa: { t: 'たての辺2本の長さの和', u: "'cm'", read: 'たてが 2 本分' },
  bb: { t: 'よこの辺2本の長さの和', u: "'cm'", read: 'よこが 2 本分' },
  ab: { t: 'たてとよこの長さの差', u: "'cm'", read: 'たてが、よこより長い分' },
  ba: { t: 'よことたての長さの差', u: "'cm'", read: 'よこが、たてより長い分' },
  tri: { t: '対角線で分けた三角形1つの面積', u: "'cm'^2", read: 'たて × よこ の半分' },
};
export const mrect: Mod<MRect> = {
  kind: {
    k: 'mrect',
    name: '長方形の式の意味',
    group: '式を読む',
    sub: '2(a＋b) は、どこの長さ？',
    form: 'たて {0} cm、よこ {1} cm の長方形で、\n式 {2} は何を表す？',
    f: [LF('たて'), LF('よこ'), EF('式')],
    ex: [vals('mrect', ['a', 'b', '2(a+b)']), vals('mrect', ['a', 'b', 'ab']), vals('mrect', ['x', 'y', '2x'])],
    note: '式は $2(a+b)$、$ab$、$a+b$ のように',
  },
  make: (t) => {
    const [a, b] = t.pick([['a', 'b'], ['x', 'y']] as const);
    return vals('mrect', [a, b, t.pick([`2(${a}+${b})`, `2${a}+2${b}`, `${a}${b}`, `${a}+${b}`, `2${a}`, `2${b}`, `${b}-${a}`, `[${a}${b}/2]`])]);
  },
  read(v) {
    const a = one(v.f[0], 'たて'),
      b = one(v.f[1], 'よこ');
    if (a === b) throw err('たてとよこには、ちがう文字を使ってください');
    const e = readE(v.f[2], '式');
    const p = toPoly(e);
    const c = (m: Record<string, number>, n: number, d: number = 1): boolean => p.some((t) => monoKey(t.m) === monoKey(m) && qeq(t.c, Q(n, d)));
    const A = { [a]: 1 },
      B = { [b]: 1 },
      AB = { [a]: 1, [b]: 1 };
    const L = p.length;
    const k: MRect['c'] | null = L === 1 ? (c(AB, 1) ? 'area' : c(AB, 1, 2) ? 'tri' : c(A, 2) ? 'aa' : c(B, 2) ? 'bb' : null) : L === 2 ? (c(A, 2) && c(B, 2) ? 'peri' : c(A, 1) && c(B, 1) ? 'half' : c(A, 1) && c(B, -1) ? 'ab' : c(A, -1) && c(B, 1) ? 'ba' : null) : null;
    if (!k) throw err(`その式は、この長方形の何を表すかを、ここでは説明できません。${a}${b}、2(${a}+${b})、${a}+${b}、2${a} のような式を入れてください`);
    return { a, b, e, src: nodesStr(v.f[2]), c: k };
  },
  text: ({ src }) => `長方形で、式 ${src.replace(/\[(.*)\/(.*)\]/, '$1/$2').replace(/-/g, '−')} が表すもの`,
  ask: ({ a, b, src }) => `たて $${a}'cm'$、よこ $${b}'cm'$ の長方形がある。式 $${src}$ は、何を表しているか。`,
  start: () => '式が表す意味を、図の中に見つける',
  solve(p): KitSolution {
    const { a, b: bb, c, src } = p,
      R = MR[c],
      b = steps();
    const area = c === 'area' || c === 'tri';
    const fig = (st: number): Scene => {
      const W = 160,
        H = 96,
        x = (PW - W) / 2,
        y = 26;
      const els: El[] = [boxAt('r', x, y, W, H, { pen: 'a', fill: c === 'area' && st >= 1 ? 0.24 : 0.02, line: false })];
      const on = (k: string): boolean => st >= 1 && (c === 'peri' || (c === 'half' && (k === 's4' || k === 's1')) || (c === 'aa' && (k === 's2' || k === 's4')) || (c === 'bb' && (k === 's1' || k === 's3')));
      const s = (id: string, u: [number, number], v: [number, number], pen: 'a' | 'c'): El => seg(id, at(...u), at(...v), { pen, w: on(id) ? 5 : 2.2, ...(on(id) ? { hot: true } : {}) });
      if (c === 'tri' && st >= 1) els.push(seg('dg', at(x, y), at(x + W, y + H), { pen: 'e', w: 2.4 }));
      els.push(s('s1', [x, y], [x + W, y], 'c'), s('s2', [x + W, y], [x + W, y + H], 'a'), s('s3', [x + W, y + H], [x, y + H], 'c'), s('s4', [x, y + H], [x, y], 'a'));
      els.push(txt('l1', at(x - 26, y + H / 2), `${hue(a)}'cm'`, { size: 15.5, bold: true }), txt('l2', at(x + W / 2, y - 13), `${hue(bb)}'cm'`, { size: 15.5, bold: true }));
      if ((c === 'ab' || c === 'ba') && st >= 1) els.push(...bars('df', [{ name: c === 'ab' ? 'たて' : 'よこ', parts: [{ n: 5, v: hue(c === 'ab' ? a : bb), pen: c === 'ab' ? 'a' : 'c' }] }, { name: c === 'ab' ? 'よこ' : 'たて', parts: [{ n: 3, v: hue(c === 'ab' ? bb : a), pen: c === 'ab' ? 'c' : 'a' }, { n: 2, v: '差', pen: 'b', dash: true, fill: 0.05 }] }], { y: y + H + 6, h: 20, gap: 4 }).els);
      return sheet(`たて${a}cm、よこ${bb}cmの長方形`, [() => ({ els, h: y + H + (c === 'ab' || c === 'ba' ? 56 : 12) })]);
    };
    b.start(ctr(sumMx(treeOf(p.e), PEN)), { label: '式と図を見くらべる', desc: `$${a}$ はたて、$${bb}$ はよこの長さ。式の形を見る`, goal: '式の文字が、図のどこかを見つける', fig: fig(0) });
    const parts: string[] = area ? [`たて × よこ${c === 'tri' ? ' ÷ 2' : ''}`] : [R.read];
    b.add([ctr(hue(src)), say(parts[0])], {
      label: '式を図の中で読む',
      goal: 'どの辺を、どう計算しているかを読む',
      desc: area ? `$${a}$ と $${bb}$ がくっついているから、かけ算` : c === 'peri' ? `$${a}$ と $${bb}$ が、2つずつある` : c === 'aa' || c === 'bb' ? `$${c === 'aa' ? a : bb}$ が 2 つ分` : c === 'half' ? '＋ だから、2つの長さを合わせている' : '− だから、2つの長さのちがい',
      quiz: choose('この式は、どう計算している？', parts[0], [
        !area && ['たて × よこ', 'くっついている文字（かけ算）が、あるかな'],
        c !== 'peri' && ['たて2本と、よこ2本を合わせた長さ', `$${a}$ と $${bb}$ は、何本ずつあるかな`],
        c !== 'half' && ['たて1本と、よこ1本を合わせた長さ', area ? '文字がくっついているのは、かけ算だよ' : '式の中の数や、＋・− を見よう'],
        c !== 'aa' && ['たてが 2 本分', '式の中の文字を、もう一度見よう'],
      ]),
      why: why('式から意味を読むコツは？', '**文字が何の長さか**を思い出して、図の中でたどる。', [{ lines: [eq(`2${a}`, `${a}+${a}`), eq(`${a}+${bb}`, `"たて"+"よこ"`), eq(`${a}${bb}`, `"たて"×"よこ"`)], note: 'かけ算なら面積、たし算なら長さの合計になる' }], `$2(${a}+${bb})$ と $2${a}+2${bb}$ は、同じまわりの長さを表しているよ。`),
      fig: fig(1),
      fresh: true,
    });
    b.add([ctr(hue(src)), say(`**${R.t}**（$${R.u}$）`)], {
      label: 'ことばで答える',
      goal: '単位もつけて、意味をまとめる',
      desc: area ? '長さ × 長さ なので、単位は $\'cm\'^2$' : '長さをたしたり、ひいたりしているので、単位は $\'cm\'$',
      why: why('単位は、どう決まるの？', "長さと長さを**かける**と面積（$'cm'^2$）。長さを**たす・ひく**と、長さのまま（$'cm'$）。", [{ lines: [ctr("3'cm'×5'cm'=15'cm'^2"), ctr("3'cm'+5'cm'=8'cm'")] }], '数を何倍かするだけなら、長さのまま。$2a$ の単位は $\'cm\'$ だよ。'),
      quiz: choose('この式の単位は、どれ？', `$${R.u}$`, [[area ? "$'cm'$" : "$'cm'^2$", area ? '長さと長さを、かけているよ' : '長さどうしを、かけてはいないよ'], ["$'cm'^3$", 'それは、体積の単位だよ']]),
      fig: fig(1),
      fresh: true,
    });
    const env = { [a]: Q(c === 'ab' ? 8 : 3), [bb]: Q(5) };
    return b.done({ answer: `${R.t}（$${R.u}$）`, check: `$${a}=${nMx(env[a])}$、$${bb}=5$ なら、$${subst(src, env)}=${nMx(evalAt(src, env), true)}$（$${R.u}$）。図の長方形で計算しても、同じになる。`, doneGoal: '式を、図の中で読めた！' });
  },
};
export const MEAN = [mean, mrect, mrel];
export { exprE, type Tools };
