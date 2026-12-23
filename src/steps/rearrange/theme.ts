/* 等式の変形STEP（中2）。入力の型・読みこみ・画面とのつなぎを、ここに書く。
 *   core.ts 項と等式／solve.ts 変形の手順／whys.ts なぜ？／strip.ts 帯の図／shapes.ts 公式の図
 *   forms.ts 公式の一覧／flow.ts 問題ごとの流れ／make.ts 出題／points.ts まとめ */
import { UserError } from '../../core/step.ts';
import type { EdNode } from '../../core/step.ts';
import { ctr, eq } from '../../kit/line.ts';
import type { FieldDef, FnKey, Kind, Theme } from '../../kit/theme.ts';
import { rInt, rNum, rOpt, rPoly, rSides, vals, type Vals } from '../../kit/vals.ts';
import { parseE, varsOf } from '../../math/ast.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { nMx } from '../../math/num.ts';
import type { Poly } from '../../math/poly.ts';
import { copyS, dispOf, eqMx, hasS, lettersOf, nm, sideMx, sideOf, withU, type Side } from './core.ts';
import { polyNum, solveCmp, solveFor, solveForm, solveSame, type PCmp, type PFor, type PForm, type PSame } from './flow.ts';
import { FORMS, formSides, symOf, type Form } from './forms.ts';
import { make } from './make.ts';
import { points } from './points.ts';
import { trial } from './solve.ts';

export type P = PFor | PForm | PSame | PCmp;

/* ---- 打ったものを読む ---- */

const ALL = 'abcdefhklmnpqrstuvwxyzπ';
/** 「左辺 = 右辺」を読む。disp は、打った文字 → 画面の文字 */
function rEq(a: readonly EdNode[], name: string, vars: string = ALL): { L: Side; R: Side; disp: (v: string) => string } {
  const [l, r] = rSides(a, name);
  const el = parseE(l, { what: `${name}の左辺`, vars }),
    er = parseE(r, { what: `${name}の右辺`, vars });
  const disp = dispOf([...new Set([...varsOf(el), ...varsOf(er)])]);
  const L = sideOf(el, disp),
    R = sideOf(er, disp);
  if (mWidth(mx(eqMx(L, R))) > 15) throw new UserError('式が長すぎます。項の数をへらすか、短い式にして入れてください');
  if (plain(sideMx(L)) === plain(sideMx(R))) throw new UserError('左辺と右辺が、同じ式です。ちがう式を入れてください');
  return { L, R, disp };
}
/** さいごまで解けるかを、先にためす（解けないときは、わけを書いた UserError になる） */
function tryIt(L: Side, R: Side, v: string): void {
  const { R: ans } = trial(L, R, v);
  if (mWidth(mx(`${v}=${sideMx(ans)}`)) > 20) throw new UserError('答えの式が長くなりすぎます。項の数や、数の大きさをへらしてください');
}

/** 等式の型の、文字のキー。幅 320 の画面では1行に8つまで（削除を入れて2行で16）しかならばないので、2つの型に分ける */
const V1 = ['x', 'y', 'z', 'a', 'b', 'c', 'd', 'f', 'k', 'l', 'm', 'n'] as const,
  V2 = ['h', 'r', 's', 'v', 'a', 'b', 'c', 'l', 't', 'x'] as const;
const optOf = (vs: readonly string[]): { name: string; items: { v: string; t: string }[] }[] => [{ name: '解く文字', items: vs.map((v) => ({ v, t: v === 's' ? 's（S）' : v === 'l' ? 'l（ℓ）' : v === 'v' ? 'v（V）' : v })) }];

function readForm(f: Form, v: Vals): PForm {
  let i = 0,
    n = 2,
    m = 0,
    o = 0;
  if (f.k === 'buy') {
    n = rInt(v.f[i++], '鉛筆の本数', { min: 1, max: 20 });
    m = rInt(v.f[i++], 'ノートの冊数', { min: 1, max: 20 });
  } else if (f.count) n = rInt(v.f[i++], f.count.name, { min: f.count.min, max: f.count.max });
  if (f.k === 'mean') n = rOpt(v, o++, ['n2', 'n3'] as const) === 'n3' ? 3 : 2;
  const t = f.to.length > 1 ? rOpt(v, o, f.to) : f.to[0];
  if (f.k === 'mean' && n === 2 && t === 'c') throw new UserError('2つの数の平均には、c がありません。a か b をえらぶか、「3つ」にしてください');
  const ls = f.ls(n);
  const got: Record<string, Poly> = {},
    lack: string[] = [];
  ls.forEach((s, j) => {
    if (s.k === t) return;
    const a = v.f[i + j];
    if (!a.length) {
      lack.push(s.name);
      return;
    }
    if (s.pi) {
      const p = rPoly(a, s.name, { vars: 'π', maxDeg: 1 });
      if (!(polyNum(p) > 0)) throw new UserError(`${s.name}は、0 より大きい数にしてください`);
      got[s.k] = p;
    } else {
      const q = rNum(a, s.name, s.any ? { min: -999, max: 9999 } : { pos: true, max: 99999 });
      got[s.k] = q.n ? [{ c: q, m: {} }] : [];
    }
  });
  const none = lack.length === ls.length - 1;
  if (!none && lack.length) throw new UserError(`${lack[0]}の数が空です。値を求めるときは、求める文字いがいの数を、ぜんぶ入れてください`);
  const p: PForm = { k: 'form', f, n, m, t, vals: none ? null : got };
  if (f.k === 'road' && got.b && got.x && polyNum(got.b) <= polyNum(got.x)) throw new UserError('道の幅が、土地のよこの長さ以上になっています。道の幅を、よこの長さより小さくしてください');
  if (f.k === 'tape' && got.a && got.b && polyNum(got.a) <= polyNum(got.b)) throw new UserError('のりしろが、テープの長さ以上になっています。のりしろを、テープより短くしてください');
  if (p.vals && ls[0].pi) {
    const pi = got[ls[0].k]?.some((x) => 'π' in x.m);
    if (!pi) throw new UserError(`${ls[0].name}は、円周率 π を使って「${f.k === 'track' ? '200+60π' : f.k === 'circ' ? '10π' : '45π'}」のように入れてください`);
  }
  solveForm(p);
  return p;
}

function read(v: Vals): P {
  if (v.k === 'for' || v.k === 'fm') {
    const { L, R, disp } = rEq(v.f[0], '等式');
    const t = disp(rOpt(v, 0, v.k === 'fm' ? V2 : V1));
    if (!hasS(L, t) && !hasS(R, t)) throw new UserError(`式の中に、文字 ${nm(t)} がありません。式の中にある文字をえらんでください`);
    if (lettersOf([L, R]).filter((x) => x !== 'π').length < 2) throw new UserError(`文字が ${nm(t)} だけの式です。x と y のように、2種類以上の文字がある式を入れてください`);
    tryIt(L, R, t);
    return { k: 'for', L, R, v: t };
  }
  if (v.k === 'val') {
    const { L, R } = rEq(v.f[0], '等式', 'xy');
    if (!hasS(L, 'y') && !hasS(R, 'y')) throw new UserError('式の中に、文字 y がありません。x と y の両方がある式を入れてください');
    if (!hasS(L, 'x') && !hasS(R, 'x')) throw new UserError('式の中に、文字 x がありません。x と y の両方がある式を入れてください');
    tryIt(L, R, 'y');
    const n = rNum(v.f[1], 'x の値', { min: -999, max: 999 });
    const p: PFor = { k: 'val', L, R, v: 'y', put: { v: 'x', n } };
    solveFor(p);
    return p;
  }
  if (v.k === 'same') {
    const one = (i: number): [Side, Side] => {
      const w = i ? '②の等式' : '①の等式';
      const { L, R } = rEq(v.f[i], w, 'xy');
      if (!hasS(L, 'y') && !hasS(R, 'y')) throw new UserError(`${w}に、文字 y がありません。y のある式を入れてください`);
      if ([...L.ts, ...R.ts].some((t) => t.dn.length || t.up.some((f) => f.k === 'v' && f.n > 1) || t.up.length > 1)) throw new UserError(`${w}は、x と y の一次の式にしてください（x の2乗や、x と y の積はくらべられません）`);
      tryIt(L, R, 'y');
      return [L, R];
    };
    return { k: 'same', A: one(0), B: one(1) };
  }
  if (v.k === 'cmp') {
    const r = rInt(v.f[0], '半径の倍', { min: 1, max: 9 });
    if (r < 2) throw new UserError('半径の倍は、2 から 9 の整数にしてください。1 倍だと、半径が変わりません');
    return { k: 'cmp', r, v: rNum(v.f[1], '体積の倍', { pos: true, max: 99 }) };
  }
  const f = FORMS.find((x) => x.k === v.k);
  if (!f) throw new UserError('この型の問題は、まだあつかえません');
  return readForm(f, v);
}

/* ---- 入力の型 ---- */

const kindOfForm = (f: Form): Kind => {
  const n = 2,
    ls = f.k === 'mean' ? f.ls(3) : f.ls(n);
  const off = f.k === 'buy' ? 2 : f.count ? 1 : 0,
    oo = f.k === 'mean' ? 1 : 0;
  const [L, R] = f.k === 'buy' ? [null, null] : formSides(f, f.count?.def ?? 2);
  const many = f.to.length > 1;
  const pick = many ? `{${'ab'[oo]}}` : `$${symOf(f, n, f.to[0]).v}$`;
  const head =
    f.k === 'buy'
      ? `1本 $a$ 円の鉛筆を {0} 本と、\n1冊 $b$ 円のノートを {1} 冊買うと $c$ 円。\n${pick} について解く`
      : f.k === 'tape'
        ? `長さ $a'cm'$ のテープ {0} 枚を、のりしろ $b'cm'$ でつなぐと、全体は $ℓ'cm'$。\n${pick} について解く`
        : f.k === 'mean'
          ? `{a} の数の平均 $m$ の式を、${pick} について解く`
          : f.model
            ? `$${eqMx(L!, R!)}$ を\n${pick} について解く`
            : `公式 $${eqMx(L!, R!)}$ を\n${pick} について解く`;
  const keysOf = (pi: boolean): FnKey[] => (pi ? ['frac', 'π'] : ['frac']);
  const fields: FieldDef[] = [
    ...(f.k === 'buy' ? [{ name: '鉛筆の本数', ops: '', size: 's' as const }, { name: 'ノートの冊数', ops: '', size: 's' as const }] : f.count ? [{ name: f.count.name, ops: '', size: 's' as const }] : []),
    ...ls.map((s): FieldDef => ({ name: s.name, keys: keysOf(!!s.pi), ops: s.any ? '-.' : s.pi ? '+.' : '.', size: s.pi ? 'm' : 's' })),
  ];
  const short = (s: string): string => (f.k === 'mean' ? s.replace(/つめの点数/, 'つめ') : s.replace(/^1/, ''));
  const row = ls.map((s, i) => `${short(s.name)} $${s.v}$ {${i + off}} ${s.ut}`);
  const lines: string[] = [];
  /* せまい画面で、名前と欄が別の行に分かれないように、1行に1つずつ書く */
  lines.push(...row);
  return {
    k: f.k,
    name: f.name,
    group: f.group,
    sub: f.sub,
    form: `${head}\n${lines.join('\n')}`,
    f: fields,
    ...(many || oo
      ? {
          o: [
            ...(oo ? [{ name: '数の個数', items: [{ v: 'n2', t: '2つ' }, { v: 'n3', t: '3つ' }] }] : []),
            ...(many ? [{ name: '求める文字', items: f.to.map((k) => ({ v: k, t: plain((f.k === 'mean' ? f.ls(3) : f.ls(n)).find((s) => s.k === k)!.v) })) }] : []),
          ],
        }
      : {}),
    ex: exOf(f),
    note: '数は、入れなくてもよい（式の変形だけをする）。値も求めるときは、求める文字の欄だけを空にする',
    ...(f.draw
      ? {
          preview: (v: Vals) => {
            const nn = f.k === 'mean' ? (v.o[0] === 'n3' ? 3 : 2) : f.count ? Math.min(f.count.max, Math.max(f.count.min, Number(v.f[0].map((x) => (x.t === 'c' ? x.v : '')).join('')) || f.count.def)) : 2;
            const t = many ? v.o[oo] : f.to[0];
            const s = f.ls(nn).find((x) => x.k === t);
            return s ? (f.draw!({ ph: 'role', t: s.v, lab: (x) => x, n: nn }).fig ?? null) : null;
          },
        }
      : {}),
  };
};
function exOf(f: Form): Vals[] {
  switch (f.k) {
    case 'rect':
      return [vals('rect', ['', '', ''], ['b']), vals('rect', [45, 5, ''], ['b']), vals('rect', [24, '', 8], ['a'])];
    case 'peri':
      return [vals('peri', ['', '', ''], ['a']), vals('peri', [26, '', 8], ['a']), vals('peri', [30, 6, ''], ['b'])];
    case 'tri':
      return [vals('tri', ['', '', ''], ['h']), vals('tri', [24, 6, ''], ['h']), vals('tri', ['', '', ''], ['a']), vals('tri', [15, '', 5], ['a'])];
    case 'trap':
      return [vals('trap', ['', '', '', ''], ['h']), vals('trap', ['', '', '', ''], ['a']), vals('trap', [32, 6, 10, ''], ['h']), vals('trap', [30, 4, '', 5], ['b'])];
    case 'circ':
      return [vals('circ', ['', '']), vals('circ', ['10π', '']), vals('circ', ['9π', ''])];
    case 'box':
      return [vals('box', ['', '', '', ''], ['c']), vals('box', [120, 4, 6, ''], ['c']), vals('box', [90, '', 5, 6], ['a'])];
    case 'cyl':
      return [vals('cyl', ['', '', '']), vals('cyl', ['45π', 3, '']), vals('cyl', ['80π', 4, ''])];
    case 'cone':
      return [vals('cone', ['', '', '']), vals('cone', ['12π', 3, '']), vals('cone', ['50π', 5, ''])];
    case 'mean':
      return [vals('mean', ['', '', '', ''], ['n2', 'a']), vals('mean', [75, 68, '', ''], ['n2', 'b']), vals('mean', ['', '', '', ''], ['n3', 'c']), vals('mean', [80, 72, 83, ''], ['n3', 'c'])];
    case 'speed':
      return [vals('speed', ['', '', ''], ['t']), vals('speed', [4, 12, ''], ['t']), vals('speed', [60, '', 3], ['x'])];
    case 'pct':
      return [vals('pct', ['', '', ''], ['x']), vals('pct', [36, 30, ''], ['x']), vals('pct', [18, '', 120], ['a'])];
    case 'temp':
      return [vals('temp', ['', '']), vals('temp', [86, '']), vals('temp', [14, ''])];
    case 'road':
      return [vals('road', ['', '', '', ''], ['x']), vals('road', [180, 10, 20, ''], ['x']), vals('road', ['', '', '', ''], ['b']), vals('road', [96, 8, '', 3], ['b'])];
    case 'tape':
      return [vals('tape', [3, '', '', ''], ['b']), vals('tape', [3, 56, 20, ''], ['b']), vals('tape', [4, '', '', ''], ['a']), vals('tape', [5, 92, '', 2], ['a'])];
    case 'track':
      return [vals('track', ['', '', ''], ['a']), vals('track', ['', '', ''], ['r']), vals('track', ['160+40π', '', 20], ['a']), vals('track', ['200+60π', 100, ''], ['r'])];
    default:
      return [vals('buy', [5, 3, '', '', ''], ['b']), vals('buy', [4, 2, '', '', ''], ['a']), vals('buy', [5, 3, 850, 80, ''], ['b'])];
  }
}

const kinds: Kind[] = [
  {
    k: 'for',
    name: '等式を変形する',
    group: '式を変形する',
    sub: 'x・y・a・b などの式',
    form: '{0}\nを {a} について解く',
    f: [{ name: '等式', keys: ['=', 'frac', 'paren', ...V1], size: 'full' }],
    o: optOf(V1),
    ex: [
      vals('for', ['2x+3y=12'], ['y']),
      vals('for', ['6x+2y=1'], ['y']),
      vals('for', ['m=[a+b/2]'], ['a']),
      vals('for', ['c=2(a+b)'], ['a']),
      vals('for', ['[x/2]-[y/3]=1'], ['y']),
      vals('for', ['ax+b=cx+d'], ['x']),
      vals('for', ['[1/a]+[1/b]=[1/c]'], ['c']),
    ],
    note: '長さの $ℓ$ は、小文字の l で打つ。$\\S$・$\\V$・$h$・$r$・$π$ や2乗は、「公式の形の等式」で打つ',
  },
  {
    k: 'fm',
    name: '公式の形の等式',
    group: '式を変形する',
    sub: 'S・V・h・r・π のある式',
    form: '{0}\nを {a} について解く',
    f: [{ name: '等式', keys: ['=', 'frac', 'paren', 'sq', 'π', ...V2], size: 'full' }],
    o: optOf(V2),
    ex: [
      vals('fm', ['s=[1/2]ah'], ['h']),
      vals('fm', ['v=[1/3]πr^2h'], ['h']),
      vals('fm', ['s=2πrh'], ['r']),
      vals('fm', ['s=[1/2](a+b)h'], ['b']),
      vals('fm', ['v=[x/t]'], ['t']),
    ],
    note: '面積の $\\S$、体積の $\\V$、長さの $ℓ$ は、小文字の s・v・l で打つ',
  },
  {
    k: 'val',
    name: '変形して値を求める',
    group: '式を変形する',
    sub: 'x の値から y を求める',
    form: '{0}\nを $y$ について解いて、\n$x=$ {1} のときの $y$ の値を求める',
    f: [
      { name: '等式', keys: ['=', 'frac', 'paren', 'x', 'y'], size: 'full' },
      { name: 'x の値', keys: ['frac'], ops: '-.', size: 's' },
    ],
    ex: [vals('val', ['2x+3y=12', 3], []), vals('val', ['5x-2y=10', -2], []), vals('val', ['[x/2]+[y/3]=1', 4], [])],
  },
  {
    k: 'same',
    name: '2つの式をくらべる',
    group: '式を変形する',
    sub: '同じ関係を表しているか',
    form: '①　{0}\n②　{1}\nは、同じ関係を表している？',
    f: [
      { name: '①の等式', keys: ['=', 'frac', 'paren', 'x', 'y'], size: 'l' },
      { name: '②の等式', keys: ['=', 'frac', 'paren', 'x', 'y'], size: 'l' },
    ],
    ex: [vals('same', ['2x+3y=6', 'y=-[2/3]x+2'], []), vals('same', ['3x-2y=4', '4y=6x-8'], []), vals('same', ['x+2y=8', 'y=4-2x'], [])],
  },
  ...FORMS.map(kindOfForm),
  {
    k: 'cmp',
    name: '円柱をくらべる',
    group: '図や文から式をつくる',
    sub: '半径を変えたときの高さ',
    form: '円柱の半径を {0} 倍にして、\n体積をもとの {1} 倍にする。\n高さは、もとの何倍？',
    f: [
      { name: '半径の倍', ops: '', size: 's' },
      { name: '体積の倍', keys: ['frac'], ops: '.', size: 's' },
    ],
    ex: [vals('cmp', [2, 1], []), vals('cmp', [3, 1], []), vals('cmp', [2, 3], [])],
    note: '体積を変えないときは、$1$ 倍にする',
  },
];

/* ---- 単元 ---- */

const givenText = (p: PForm): string =>
  p.f
    .ls(p.n)
    .filter((s) => s.k !== p.t)
    .map((s) => `${s.name}が $${withU(p.vals![s.k], s.u)}$`)
    .join('、');

export const theme: Theme<P> = {
  id: 'rearrange',
  kinds,
  make,
  read,
  text(p) {
    if (p.k === 'for') return `${plain(eqMx(p.L, p.R))} を ${nm(p.v)} について解く`;
    if (p.k === 'val') return `${plain(eqMx(p.L, p.R))}、x＝${plain(nMx(p.put!.n))} のときの y`;
    if (p.k === 'same') return `${plain(eqMx(...p.A))} と ${plain(eqMx(...p.B))} をくらべる`;
    if (p.k === 'cmp') return `半径が ${p.r} 倍、体積が${p.v.n === p.v.d ? '同じ' : ` ${plain(nMx(p.v))} 倍の`}円柱の高さ`;
    const T = symOf(p.f, p.n, p.t);
    return p.vals ? `${p.f.title}の式から、${T.name.replace(/^(\d)つめの/, '$1つめの')}を求める` : `${p.f.title}の式を ${nm(T.v)} について解く`;
  },
  ask(p) {
    if (p.k === 'for') return { text: `次の等式を、$${p.v}$ について解こう。`, lines: [ctr(eqMx(p.L, p.R))] };
    if (p.k === 'val') return { text: `次の等式を $y$ について解いて、$x=${nMx(p.put!.n)}$ のときの $y$ の値を求めよう。`, lines: [ctr(eqMx(p.L, p.R))] };
    if (p.k === 'same') return { text: '次の2つの等式は、同じ関係を表しているかな。$y$ について解いて、くらべよう。', lines: [eq(sideMx(p.A[0]), sideMx(p.A[1]), '=', { tag: '①' }), eq(sideMx(p.B[0]), sideMx(p.B[1]), '=', { tag: '②' })] };
    if (p.k === 'cmp') return { text: `円柱の底面の半径を $${p.r}$ 倍にして、体積は${p.v.n === p.v.d ? 'もとと同じ' : `もとの $${nMx(p.v)}$ 倍`}にしたい。高さは、もとの何倍にすればよいかな。` };
    const { f, n, m } = p,
      T = symOf(f, n, p.t),
      [L, R] = formSides(f, n, m);
    if (f.model) {
      const s0 = f.ls(n)[0];
      return { text: `${f.model(n, m).ask}\n$${s0.v}$ を表す等式をつくり、$${T.v}$ について解こう。${p.vals ? `\nまた、${givenText(p)} のとき、${T.name}を求めよう。` : ''}` };
    }
    const mean = f.k === 'mean' ? `${n}つの数 $${['a', 'b', 'c'].slice(0, n).join('$、$')}$ の平均 $m$ の式` : `${f.title}の公式`;
    return { text: `${mean}を、$${T.v}$ について解こう。${p.vals ? `\nまた、${givenText(p)} のとき、${T.name}を求めよう。` : ''}`, lines: [ctr(eqMx(L, R))] };
  },
  start(p) {
    if (p.k === 'for') return `${nm(p.v)}＝… の形にする`;
    if (p.k === 'val') return 'y について解いて、値を求める';
    if (p.k === 'same') return '2つの等式が、同じ関係かをくらべる';
    if (p.k === 'cmp') return '高さが、もとの何倍かを求める';
    const T = symOf(p.f, p.n, p.t);
    return p.vals ? `${T.name}を求める式に変えて、値も求める` : `${T.name} ${nm(T.v)} を求める式に変える`;
  },
  solve(p) {
    if (p.k === 'for' || p.k === 'val') return solveFor(p);
    if (p.k === 'same') return solveSame(p);
    if (p.k === 'cmp') return solveCmp(p);
    return solveForm(p);
  },
  points,
};
export { copyS };
