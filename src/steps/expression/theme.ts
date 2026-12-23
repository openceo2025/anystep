/* 文字式の計算（中1）。ここには、入力の型と、画面に出す文を書く。
 *
 *   calc.ts    式を計算する（計算そのものは engine.ts）      pair.ts   A・B と名前をつけた2つの式
 *   parts.ts   項と係数・一次式を選ぶ                         back.ts   □ にあてはまる式・まちがいをなおす
 *   make.ts    出題                                          points.ts まとめ
 *   tree.ts    打った式を、1手ずつ変えられる木にする          stage.ts・tiles.ts タイルの図
 *   whys.ts・quiz.ts・figs.ts・flow.ts  なぜ？・問い・説明の図 */
import { UserError } from '../../core/step.ts';
import { choose } from '../../kit/build.ts';
import { ctr, lineMinWidth } from '../../kit/line.ts';
import { MAX_EM, MAX_ROWS } from '../../kit/lint.ts';
import type { Ask, KitSolution, Theme } from '../../kit/theme.ts';
import { nodesStr, rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { mWidth, mx, plain } from '../../math/m.ts';
import { readBack, solveBack, type PBack } from './back.ts';
import { readCalc, solveCalc, type PCalc } from './calc.ts';
import { make } from './make.ts';
import { nameMx, readPair, solvePair, type PPair } from './pair.ts';
import { readPick, readTerms, solvePick, solveTerms, type PPick, type PTerms } from './parts.ts';
import { points } from './points.ts';

export type P = PCalc | PPair | PTerms | PPick | PBack;

/** 英字の名前のうしろは、1字あけると読みやすい（A が空です） */
const jp = (n: string): string => (/[A-Za-z]$/.test(n) ? `${n} ` : n);
/** 欄が1つでも空なら、先に知らせる */
function filled(v: Vals, names: readonly string[]): string[] {
  names.forEach((n, i) => {
    if (!v.f[i]?.length) throw new UserError(`${jp(n)}が空です。式を入れてください`);
  });
  return v.f.map(nodesStr);
}
/** 共通の読みとり部品が出す短い文に、「どうすればよいか」を書きたす */
const HELP: readonly (readonly [string, string])[] = [
  ['0 でわることはできません', 'わる数を、0 でない数にしてください'],
  ['分母が 0 です', '分母を、0 でない数にしてください'],
  ['かっこが閉じていません', '「 ) 」を入れてください'],
  ['式が ＋ や − で終わっています', 'つづきの数や文字を入れてください'],
  ['式が途中で終わっています', 'つづきの数や文字を入れてください'],
  ['「=」は、ここでは使えません', '= の無い式を入れてください'],
];
function read(v: Vals): P {
  try {
    return readKind(v);
  } catch (e) {
    const h = e instanceof UserError && HELP.find(([a]) => e.message.endsWith(a));
    throw h ? new UserError(`${(e as UserError).message}。${h[1]}`) : e;
  }
}
function readKind(v: Vals): P {
  switch (v.k) {
    case 'calc': {
      const [s] = filled(v, ['式']);
      return readCalc(v.f[0], s);
    }
    case 'two': {
      const [a, b] = filled(v, ['A', 'B']);
      return readPair(v, a, b, { k: 'two', op: rOpt(v, 0, ['add', 'sub', 'rsub']), col: rOpt(v, 1, ['row', 'col']) === 'col' });
    }
    case 'ab': {
      const [a, b] = filled({ ...v, f: v.f.slice(0, 2) }, ['A', 'B']);
      /* 数が空なら 1（A のまま）と読む */
      const num = (i: number, n: string): ReturnType<typeof rNum> => (v.f[i]?.length ? rNum(v.f[i], `${jp(n)}の前の数`, { nz: true, min: -99, max: 99 }) : { n: 1, d: 1 });
      const ka = num(2, 'A'),
        kb = num(3, 'B');
      if (kb.n < 0) throw new UserError('B の前の数は、正の数で入れてください。ひくときは「−」をえらびます');
      return readPair(v, a, b, { k: 'ab', op: rOpt(v, 0, ['add', 'sub']), col: false, ka, kb });
    }
    case 'terms': {
      const [s] = filled(v, ['式']);
      return readTerms(v.f[0], s);
    }
    case 'pick':
      return readPick(v, filled(v, ['ア', 'イ', 'ウ', 'エ']));
    case 'back':
    case 'miss': {
      const [p, r] = filled(v, v.k === 'back' ? ['□ の右の式', '答えの式'] : ['たす（ひく）式', 'まちがえた答え']);
      return readBack(v, v.k, rOpt(v, 0, ['add', 'sub']), p, r);
    }
    default:
      throw new UserError('えらんだものを確認してください');
  }
}

const minus = (s: string): string => plain(s);
function text(p: P): string {
  const cut = (s: string, or: string): string => ([...s].length <= 44 ? s : or);
  switch (p.k) {
    case 'calc':
      return cut(minus(p.s), '文字式の計算');
    case 'two':
    case 'ab':
      return cut(`A=${minus(p.sa)}、B=${minus(p.sb)} のとき ${minus(nameMx(p))}`, `${minus(nameMx(p))} の計算`);
    case 'terms':
      return cut(`${minus(p.s)} の項と係数`, '項と係数');
    case 'pick':
      return cut(`一次式を選ぶ：${p.es.map((e) => minus(e.s)).join('、')}`, '一次式を選ぶ');
    case 'back':
      return cut(`□${p.op === 'add' ? '+' : '−'}(${minus(p.sp)})=${minus(p.sr)}`, '□ にあてはまる式');
    default:
      return cut(`${minus(p.sp)} を、まちがえて${p.op === 'add' ? 'ひいた' : 'たした'}計算`, '計算まちがいをなおす');
  }
}
function ask(p: P): Ask {
  switch (p.k) {
    case 'calc':
      return { lines: [ctr(p.s)] };
    case 'two':
    case 'ab':
      return { text: `つぎの A、B について、$${nameMx(p)}$ を${p.col ? '、たてに書いて' : ''}計算しよう。`, lines: [ctr(`A=${p.sa}`), ctr(`B=${p.sb}`)] };
    case 'terms':
      return { text: 'つぎの式の **項**と、文字の項の **係数**を答えよう。一次式かどうかも調べよう。', lines: [ctr(p.s)] };
    case 'pick': {
      const s = p.es.map((e, i) => `"${'アイウエ'[i]}　"${e.s}`);
      const pair = [0, 2].map((i) => `${s[i]}"　　"${s[i + 1]}`);
      return { text: 'つぎの中から、**一次式**をすべて選ぼう。', lines: pair.every((x) => mWidth(mx(x)) < 19) ? pair.map((x) => ctr(x)) : s.map((x) => ctr(x)) };
    }
    case 'back':
      return { text: '□ にあてはまる式を求めよう。', lines: [ctr(`□${p.op === 'add' ? '+' : '-'}${wrap(p.sp)}=${p.sr}`)] };
    default:
      return { text: p.op === 'add' ? `ある式に $${p.sp}$ をたすところを、まちがえて**ひいて**しまい、答えが $${p.sr}$ になった。正しい答えを求めよう。` : `ある式から $${p.sp}$ をひくところを、まちがえて**たして**しまい、答えが $${p.sr}$ になった。正しい答えを求めよう。` };
  }
}
/** 項が1つだけの正の式なら、（ ）は書かない */
const wrap = (s: string): string => (/^[0-9.]*[a-z]?$/.test(s) || /^\[[^+-]*\][a-z]?$/.test(s) ? s : `(${s})`);

/** 2文の説明が1行に入らないときは、文の切れ目で改行する（行がふえないときだけ）。文のとちゅうで折れるより、読みやすい */
const LINE = 22;
const wide = (s: string): number => s.split('$').reduce((w, p, i) => w + (i % 2 ? mWidth(mx(p)) : [...p.replace(/\*\*/g, '')].reduce((a, c) => a + (/[ -~]/.test(c) ? 0.56 : 1), 0)), 0);
const rows = (s: string): number => Math.max(1, Math.ceil(wide(s) / LINE));
function tidy(s: string): string {
  const cut = s.replace(/。(?![」）]|$)/g, '。\n').split('\n');
  return !s.includes('\n') && cut.length > 1 && wide(s) > LINE && cut.reduce((n, x) => n + rows(x), 0) <= rows(s) ? cut.join('\n') : s;
}

function solve(p: P): KitSolution {
  const sol = p.k === 'calc' ? solveCalc(p) : 'A' in p ? solvePair(p) : p.k === 'terms' ? solveTerms(p) : p.k === 'pick' ? solvePick(p) : solveBack(p);
  if (sol.S.length > MAX_ROWS) throw new UserError('とちゅうの行が多くなりすぎます。式を2つに分けて入れてください');
  /* 問いが1つも作れなかったとき（0 になる式など）は、答えをたずねる */
  if (!sol.G.some((g) => g.quiz?.length)) {
    const q = choose('計算すると、どれ？', sol.answer.split('（')[0], [
      ['$1$', 'もう一度、順に計算してみよう'],
      ['$x$', '文字の項が残るか、たしかめよう'],
      ['$0$', '残る項が無いか、たしかめよう'],
    ]);
    if (q.length) sol.G[sol.G.length - 1].quiz = q;
  }
  /* 長い小数や分数を打つと、問いや「なぜ？」の式が画面に入らないことがある。問いは短く言いかえ、入らない行は省く（はじめと終わりの行は残るので、意味は通じる） */
  for (const g of sol.G) for (const q of g.quiz ?? []) if (q.q && q.q.split('$').reduce((n, x, i) => n + (i % 2 ? plain(x) : x).length, 0) > 44) q.q = q.q.replace(/^\$[^$]+\$ (?:は、どう書ける|のかっこをはずすと|を計算すると、どれ).*$/, 'ここを計算すると、どれ？');
  for (const { why } of sol.S)
    for (const b of why?.blocks ?? []) {
      if (!('lines' in b) || !b.lines) continue;
      const all = [b.lines].flat(),
        ok = all.filter((l) => lineMinWidth(l) <= MAX_EM);
      if (ok.length && ok.length < all.length) b.lines = ok;
    }
  [...sol.S, ...sol.G].forEach((x) => (x.desc = tidy(x.desc)));
  /* なぜ？の題は、ただの文字で出る。式のとちゅうや、「3x」と「は」のあいだで折れないように、折れない空白（U+00A0）にする */
  for (const { why } of sol.S) if (why) why.title = why.title.split('$').map((x, i) => (i % 2 ? plain(x).replace(/ /g, '\u00a0') : i ? x.replace(/^ /, '\u00a0') : x)).join('');
  return sol;
}

const ALL = ['x', 'y', 'a', 'b', 'frac', 'paren'] as const;
const EX = (s: string): Vals => vals('calc', [s]);

export const theme: Theme<P> = {
  id: 'expression',
  kinds: [
    {
      k: 'calc',
      name: '式を計算する',
      group: '計算する',
      sub: 'まとめる・かっこ・分数',
      form: '{0}',
      f: [{ name: '式', keys: [...ALL], size: 'full' }],
      ex: [EX('3x-5+2x+4'), EX('(3x+4)-(x-5)'), EX('2(3x-1)-3(x-4)'), EX('(9x-6)÷3'), EX('12x÷(-4)'), EX('[2x-1/3]-[x+2/4]'), EX('5x-(3x-2(x-1))'), EX('3a-2b-a+5b')],
      note: 'かけ算の × は、$2(x+3)$ のように、はぶいてもよい',
    },
    {
      k: 'two',
      name: 'A と B の和と差',
      group: '計算する',
      sub: 'よこに書く・たてに書く',
      form: 'A＝{0}、\nB＝{1} のとき、\n{a} を {b} 計算する',
      f: [
        { name: 'A', keys: [...ALL], size: 'l' },
        { name: 'B', keys: [...ALL], size: 'l' },
      ],
      o: [
        {
          name: '計算するもの',
          items: [
            { v: 'add', t: 'A＋B' },
            { v: 'sub', t: 'A−B' },
            { v: 'rsub', t: 'B−A' },
          ],
        },
        {
          name: '書き方',
          items: [
            { v: 'row', t: 'よこに書いて' },
            { v: 'col', t: 'たてに書いて' },
          ],
        },
      ],
      ex: [vals('two', ['3x+4', 'x-5'], ['sub', 'row']), vals('two', ['4x-3', '2x-7'], ['sub', 'col']), vals('two', ['2x-3', 'x+1'], ['add', 'col']), vals('two', ['5a-2', '3a+4'], ['rsub', 'row'])],
      note: '「A−B」は、A の式から B の式をひくこと',
    },
    {
      k: 'ab',
      name: '2A−3B の計算',
      group: '計算する',
      sub: 'A、B に式を入れて計算',
      form: 'A＝{0}、\nB＝{1} のとき、\n{2} A {a} {3} B\nを計算する',
      f: [
        { name: 'A', keys: [...ALL], size: 'l' },
        { name: 'B', keys: [...ALL], size: 'l' },
        { name: 'A の前の数', keys: ['frac'], ops: '-', size: 's' },
        { name: 'B の前の数', keys: ['frac'], ops: '', size: 's' },
      ],
      o: [
        {
          name: '記号',
          items: [
            { v: 'add', t: '＋' },
            { v: 'sub', t: '−' },
          ],
        },
      ],
      ex: [vals('ab', ['3x-1', 'x-4', 2, 3], ['sub']), vals('ab', ['x+2', '2x-3', 3, 2], ['add']), vals('ab', ['2a+1', 'a-3', 1, 4], ['sub'])],
      note: '前の数が無いとき（A や B のまま）は、空のままでもよい',
    },
    {
      k: 'terms',
      name: '項と係数',
      group: '式を読む',
      sub: '項・係数・一次式',
      form: '{0}\nの項と、文字の項の係数を答える',
      f: [{ name: '式', keys: ['x', 'y', 'a', 'b', 'frac', 'sq'], size: 'full' }],
      ex: [vals('terms', ['3x-5']), vals('terms', ['-x+2']), vals('terms', ['[x/3]-4']), vals('terms', ['2a-b+3']), vals('terms', ['x^2-4x+1'])],
      note: 'かっこの無い、項をならべた式を入れる',
    },
    {
      k: 'pick',
      name: '一次式を選ぶ',
      group: '式を読む',
      sub: '4つの式を見分ける',
      form: 'ア {0}\nイ {1}\nウ {2}\nエ {3}\nの中から、一次式を選ぶ',
      f: ['ア', 'イ', 'ウ', 'エ'].map((name) => ({ name, keys: ['x', 'y', 'a', 'frac', 'sq', 'paren'] as const, size: 'l' as const })).map((f) => ({ ...f, keys: [...f.keys] })),
      ex: [vals('pick', ['3x-5', 'x^2+1', '[x/2]+3', '[6/x]']), vals('pick', ['8', '-x', '2x^2', '7-2x']), vals('pick', ['0.5x+1', '[3/x]+2', 'x^2-3x', '4x'])],
      note: '数だけの式や、$x^2$ のある式、分母に $x$ がある式も入れてよい',
    },
    {
      k: 'back',
      name: '□にあてはまる式',
      group: '逆に考える',
      sub: 'もとの式にもどる',
      form: '□ {a} ( {0} )\n＝ {1}\nの □ にあてはまる式を求める',
      f: [
        { name: '□ の右の式', keys: [...ALL], size: 'l' },
        { name: '答えの式', keys: [...ALL], size: 'l' },
      ],
      o: [
        {
          name: '記号',
          items: [
            { v: 'add', t: '＋' },
            { v: 'sub', t: '−' },
          ],
        },
      ],
      ex: [vals('back', ['2x-3', '5x+1'], ['add']), vals('back', ['x-4', '2x+3'], ['sub']), vals('back', ['3a+5', 'a-2'], ['add'])],
      note: 'どんな式を入れると、＝ の右の式になるかを考える',
    },
    {
      k: 'miss',
      name: 'まちがいをなおす',
      group: '逆に考える',
      sub: 'たす・ひくをまちがえた',
      form: '{0} を、ある式\n{a}\n答えが {1} になった。\n正しい答えを求める',
      f: [
        { name: 'たす（ひく）式', keys: [...ALL], size: 'l' },
        { name: 'まちがえた答え', keys: [...ALL], size: 'l' },
      ],
      o: [
        {
          name: 'まちがい方',
          items: [
            { v: 'add', t: 'にたすところを、ひいてしまい、' },
            { v: 'sub', t: 'からひくところを、たしてしまい、' },
          ],
        },
      ],
      ex: [vals('miss', ['3x-2', '5x+4'], ['add']), vals('miss', ['x+5', '4x-1'], ['sub']), vals('miss', ['2a-3', 'a+7'], ['add'])],
      note: 'まず「ある式」にもどってから、正しい計算をする',
    },
  ],
  make,
  read,
  text,
  ask,
  start(p) {
    switch (p.k) {
      case 'terms':
        return '項に分けて、係数を見つける';
      case 'pick':
        return '一次式を、すべて見つける';
      case 'back':
        return '□ にあてはまる式を求める';
      case 'miss':
        return 'まちがいをなおして、正しい答えを求める';
      default:
        return 'いちばん簡単な式にする';
    }
  },
  solve,
  points,
};
