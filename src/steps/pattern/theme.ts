/* 規則性（中1）。図・数の列・表のきまりを見つけて、n 番目を式にする。
 * 増え方を色で分けて「はじめの分＋増える分×回数」と見るのが、この単元の中心。 */
import { qeq, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import type { Ask, Kind, KitSolution, Theme } from '../../kit/theme.ts';
import { rInt, rList, rNum, rOpt, vals, type Vals } from '../../kit/vals.ts';
import { ctr } from '../../kit/line.ts';
import { nMx, qnum } from '../../math/num.ts';
import { spc } from './base.ts';
import { calFig, FR, solveCal, WEEK, WV } from './cal.ts';
import { three, type Geo } from './figs.ts';
import { solveFig, solveRevFig } from './flow.ts';
import { FAM, howFig, HOWS, solveHow } from './how.ts';
import { magicFig, solveMagic, type Magic } from './magic.ts';
import { make } from './make.ts';
import { points } from './points.ts';
import { pyrFig, solvePyr, solveTbl, solveTblr, tblFig, type PyrAsk } from './table.ts';
import { solveLoop } from './loop.ts';
import { ringFig } from './ringfig.ts';
import { RING, solveRing, solveYaku, yakuAny } from './ring.ts';
import { findRule, listMx, seqFig, solveSeq, valueAt, wideOf, type SeqP } from './seq.ts';
import { countOf, GEOS, shapeOf } from './shapes.ts';
import { solveTape, tapeFig } from './tape.ts';

export interface P {
  k: string;
  text: string;
  ask: Ask;
  start: string;
  solve: () => KitSolution;
}
const V = (v: number | Rat): string => nMx(v, true).replace(/-/g, '−');
const int = (v: Vals, i: number, name: string, min: number, max: number): number => rInt(v.f[i], name, { min, max });

/** 図の説明（1番目がどんな図か） */
const FIRST: Partial<Record<Geo, string>> = {
  gosq: '1番目は1辺が 2 個、2番目は1辺が 3 個。',
  gotri: '1番目は1辺が 2 個、2番目は1辺が 3 個。',
  tile: '1番目は白いタイルが 1 枚、2番目は1辺が 2 枚の正方形。',
  full: '1番目は1辺が 1 個、2番目は1辺が 2 個。',
  rect: '1番目はたて 1 個・横 2 個、2番目はたて 2 個・横 3 個。',
  table: '1番目はテーブルが 1 台、2番目は 2 台。',
  stairs: '1番目は 1 段、2番目は 2 段。',
  peri: '1番目は 1 段、2番目は 2 段。',
};

const readers: Record<string, (v: Vals) => P> = {
  fig(v) {
    const g = rOpt(v, 0, GEOS),
      n = int(v, 0, '番号', 1, 1000);
    const s = shapeOf(g);
    return {
      k: 'fig',
      text: `${s.name}：n番目の式と、${n}番目`,
      ask: { text: `${s.ask}${FIRST[g] ?? ''}\n$${n}$ 番目の${s.what}は${s.how}？ $n$ 番目を、$n$ の式で表そう。` },
      start: `${n}番目の数と、n 番目の式を求める`,
      solve: () => solveFig(g, n),
    };
  },
  rev(v) {
    const g = rOpt(v, 0, GEOS),
      s = shapeOf(g),
      T = int(v, 0, '全部の数', 1, 100000);
    const first = countOf(g, 1);
    if (T < first) throw new UserError(spc(`この図は、1番目でも ${first}${s.unit} あります。${first} 以上の数にしてください`));
    return {
      k: 'rev',
      text: spc(`${s.name}：${T}${s.unit}になるのは何番目`),
      ask: { text: spc(`${s.ask}${FIRST[g] ?? ''}\n${s.what}が、ちょうど $${T}$ ${s.unit}になるのは何番目？`) },
      start: spc(`${T}${s.unit}になる番号を求める`),
      solve: () => solveRevFig(g, T),
    };
  },
  ring(v) {
    const id = rOpt(v, 0, Object.keys(RING)),
      side = rOpt(v, 1, ['side', 'all']) === 'side';
    const { k, name } = RING[id];
    const x = side ? int(v, 0, '1辺の個数', 2, 1000) : int(v, 0, '全部の個数', 1, 100000);
    if (!side && x < k) throw new UserError(`${name}の形にするには、かどだけで ${k} 個いります。${k} 以上の数にしてください`);
    return {
      k: 'ring',
      text: `碁石を${name}の周りに：${side ? `1辺が${x}個` : `全部で${x}個`}`,
      ask: { text: `碁石を、${name}の周りに、1辺に同じ数ずつならべる。どのかどにも、1個ずつ置く。\n${side ? `1辺が $n$ 個のときの全部の個数を式で表し、1辺が $${x}$ 個のときの個数を求めよう。` : `全部で $${x}$ 個のとき、1辺は何個？`}` },
      start: side ? '全部の個数を、n を使った式で表す' : `全部で ${x}個 になる、1辺の個数を求める`,
      solve: () => solveRing(id, side ? { n: x } : { T: x }),
    };
  },
  how(v) {
    const id = rOpt(v, 0, Object.keys(HOWS)),
      n = int(v, 0, '図の n ', 3, 6);
    const h = HOWS[id],
      F = FAM[h.fam];
    return {
      k: 'how',
      text: `${F.name}：${h.f.replace(/-/g, '−')} の数え方`,
      ask: { text: `${F.ask}全部の${F.what}の数を、次の式で表した。図のどこを、どう数えた式？`, lines: [ctr(h.f)] },
      start: `${h.f.replace(/-/g, '−')} が、図のどこを数えたものか説明する`,
      solve: () => solveHow(id, n),
    };
  },
  tape(v) {
    const L = int(v, 0, '紙の長さ', 2, 200),
      s = int(v, 1, 'のりしろ', 1, 199),
      len = rOpt(v, 0, ['len', 'cm']) === 'len';
    if (s >= L) throw new UserError('のりしろは、紙の長さより短くしてください');
    const x = len ? int(v, 2, '枚数', 1, 1000) : int(v, 2, '全体の長さ', 1, 100000);
    if (!len && x < L) throw new UserError(`1枚だけでも ${L} cm あります。${L} 以上の長さにしてください`);
    return {
      k: 'tape',
      text: `${L} cm の紙を、のりしろ ${s} cm で${len ? `${x}枚つなぐ` : ` ${x} cm に`}`,
      ask: { text: `長さ $${L}$ cm の紙を、のりしろ $${s}$ cm で、まっすぐにつないでいく。\n${len ? `$n$ 枚つないだときの長さを式で表し、$${x}$ 枚のときの長さを求めよう。` : `全体の長さがちょうど $${x}$ cm になるのは、何枚つないだとき？`}` },
      start: len ? `${x}枚つないだときの長さを求める` : `全体が ${x} cm になる枚数を求める`,
      solve: () => solveTape(L, s, len ? { n: x } : { T: x }),
    };
  },
  seq(v) {
    const xs = rList(v.f[0], '数の列', { minLen: 1, maxLen: 16, min: -9999, max: 9999 });
    /* 「1、4、7、…」のように、3つだけの列も本によくある。差が同じときだけは、3つでも受ける */
    const even3 = xs.length === 3 && qeq(qsub(xs[1], xs[0]), qsub(xs[2], xs[1]));
    if (xs.length < 4 && !even3) throw new UserError('きまりをたしかめるために、数を 4 つ以上、「,」で区切って入れてください。つづきの数を、もう少し足してみよう');
    if (xs.some((x) => 1000 % x.d !== 0)) throw new UserError('数の列は、整数か小数で入れてください');
    const rule = findRule(xs);
    const at = rOpt(v, 0, ['at', 'find']) === 'at';
    const p: SeqP = { xs, rule };
    if (at) {
      p.n = int(v, 1, '番号', 1, 1000);
      if (rule.k === 'geo' && Math.abs(qnum(rule.c)) * rule.r ** (p.n - 1) > 1e7) throw new UserError('数がとても大きくなります。もっと小さい番号にしてください');
      valueAt(xs, rule, p.n);
    } else {
      p.T = rNum(v.f[1], 'さがす数', { min: -100000, max: 100000 });
      if (1000 % p.T.d !== 0) throw new UserError('さがす数は、整数か小数で入れてください');
      if (rule.k === 'quad' && Math.abs(qnum(p.T)) > 50000) throw new UserError('さがす数は、50000 までにしてください');
    }
    const l = xs.slice(0, 5).map(V).join(', ');
    const goal = at ? `きまりを見つけて、${p.n}番目の数を求める` : `きまりを見つけて、${V(p.T!)} が何番目かを求める`;
    return {
      k: 'seq',
      text: [...l].length > 26 ? `数の列：${at ? `${p.n}番目の数` : `${V(p.T!)}は何番目`}` : `${l}, … ${at ? `${p.n}番目の数` : `${V(p.T!)}は何番目`}`,
      ask: { text: `あるきまりで、数がならんでいる。\n${rule.k === 'rep' ? '' : '$n$ 番目の数を $n$ の式で表そう。'}${at ? `$${p.n}$ 番目の数は？` : `$${nMx(p.T!, true)}$ は、何番目に出てくる？`}`, lines: [ctr(listMx(xs, rule.k === 'rep' ? wideOf(xs) : 6))] },
      start: goal,
      solve: () => solveSeq(p),
    };
  },
  loop(v) {
    const one = rList(v.f[0], '1回分の数', { minLen: 1, maxLen: 8, min: -999, max: 999 });
    if (one.length < 2) throw new UserError('くり返す1回分の数を、2 つ以上、「,」で区切って入れてください');
    if (one.some((x) => 1000 % x.d !== 0)) throw new UserError('1回分の数は、整数か小数で入れてください');
    if (one.every((x) => qeq(x, one[0]))) throw new UserError(`${V(one[0])} だけがならぶので、何番目でも ${V(one[0])} です。ちがう数がまじった、1回分を入れてください`);
    const n = int(v, 1, '番号', 1, 10000),
      sum = rOpt(v, 0, ['at', 'sum']) === 'sum';
    /* 1,2,1,2 と打たれたら、1回分は 1,2 と見る。図で くり返しが見えるように、長くならべておく */
    const kk = [...one.keys()].find((q) => q > 0 && one.length % q === 0 && one.every((x, i) => qeq(x, one[i % q]))) ?? one.length;
    const xs = Array.from({ length: Math.max(kk * 2, 10) }, (_, i) => one[i % kk]);
    if (sum && n < kk) throw new UserError(`1回分が ${kk} 個なので、番号は ${kk} 以上にしてください`);
    const names = one.slice(0, kk).map((x) => `$${nMx(x, true)}$`).join('、');
    const goal = sum ? `1番目から${n}番目までの和を求める` : `${n}番目の数を求める`;
    return {
      k: 'loop',
      text: `${one.slice(0, kk).map(V).join(', ')} のくり返し：${sum ? `${n}番目までの和` : `${n}番目の数`}`,
      ask: { text: `${names} の $${kk}$ 個の数を、この順に、くり返しならべる。\n${sum ? `$1$ 番目から $${n}$ 番目までの数の和は？` : `$${n}$ 番目の数は？`}`, lines: [ctr(listMx(xs, wideOf(xs)))] },
      start: goal,
      solve: () => solveLoop({ xs, rule: { k: 'rep', p: kk }, n }, kk, sum),
    };
  },
  cal(v) {
    const id = rOpt(v, 0, Object.keys(FR)),
      w = WV.indexOf(rOpt(v, 1, WV)),
      T = int(v, 0, '和', 1, 1000);
    const m = FR[id].at.length,
      c = id === 'sq4' ? 16 : 0;
    if (T < m + c) throw new UserError(`${FR[id].name}かこんだ数の和としては、小さすぎます。もっと大きい数にしてください`);
    return {
      k: 'cal',
      text: `カレンダー：${FR[id].name}、和が${T}`,
      ask: { text: `下のカレンダーで、数を${FR[id].name}かこむ。かこんだ数の和が $${T}$ になるのは、どの数をかこんだとき？` },
      start: `数の和が ${T} になる場所をさがす`,
      solve: () => solveCal(id, w, T),
    };
  },
  tbl(v) {
    const k = int(v, 0, '1段の個数', 2, 10),
      r = int(v, 1, '段', 1, 1000),
      c = int(v, 2, '左からの番号', 1, 1000);
    if (c > k) throw new UserError(`1段には ${k} 個しかならんでいません。左からの番号は、${k} までにしてください`);
    return {
      k: 'tbl',
      text: `1段に${k}個の表：${r}段目の左から${c}番目`,
      ask: { text: `1から順に、1段に $${k}$ 個ずつ数をならべた表がある。\n$n$ 段目の、左から $${c}$ 番目の数を式で表し、$${r}$ 段目の数を求めよう。` },
      start: `n段目の数を式にして、${r}段目の数を求める`,
      solve: () => solveTbl(k, r, c),
    };
  },
  tblr(v) {
    const k = int(v, 0, '1段の個数', 2, 10),
      X = int(v, 1, 'さがす数', 1, 10000);
    return {
      k: 'tblr',
      text: `1段に${k}個の表：${X}はどこにある`,
      ask: { text: `1から順に、1段に $${k}$ 個ずつ数をならべた表がある。\n$${X}$ は、何段目の、左から何番目にある？` },
      start: `${X} が、何段目の左から何番目かを求める`,
      solve: () => solveTblr(k, X),
    };
  },
  pyr(v) {
    const n = int(v, 0, '段', 2, 1000),
      a = rOpt(v, 0, ['r', 'l', 'cnt', 'mid']) as PyrAsk;
    const nm = { r: '右はしの数', l: '左はしの数', cnt: '数の個数', mid: 'まん中の数' }[a];
    return {
      k: 'pyr',
      text: `三角の形の数の表：${n}段目の${nm}`,
      ask: { text: `図のように、1から順に数をならべる。1段目は 1 個、2段目は 3 個、3段目は 5 個。\n$n$ 段目の${nm}を式で表し、$${n}$ 段目を求めよう。` },
      start: `n段目の${nm}を式にして、${n}段目を求める`,
      solve: () => solvePyr(n, a),
    };
  },
  magic(v) {
    const p = int(v, 0, 'たす数', 1, 50),
      q = int(v, 1, '何倍', 2, 20),
      s = int(v, 2, 'ひく数', 1, 1000),
      R = rInt(v.f[3], '答え', { min: -10000, max: 10000 });
    const m: Magic = { p, q, s, R };
    return {
      k: 'magic',
      text: `数あて：${p}をたして${q}倍、${s}をひいて${V(R)}`,
      ask: { text: `「好きな数を思いうかべて、$${p}$ をたして、$${q}$ 倍して、$${s}$ をひいてください」\n答えは $${R}$ だった。はじめに思った数は？ どうして当てられるのかも、式で説明しよう。` },
      start: `答えの ${V(R)} から、思った数を当てる`,
      solve: () => solveMagic(m),
    };
  },
  yaku(v) {
    const r = int(v, 0, 'さいごの列の個数', 1, 500);
    return {
      k: 'yaku',
      text: `碁石の数あて（薬師算）：さいごの列が${r}個`,
      ask: { text: `碁石を、正方形の周りの形にならべる。次に、1辺の石はそのままにして、のこりの石を、その1辺にそろえてならべなおす。\nさいごの列が $${r}$ 個になったとき、碁石は全部で何個？` },
      start: 'さいごの列の個数から、全部の個数を当てる',
      solve: () => solveYaku(r),
    };
  },
};

const preview =
  (f: (v: Vals) => ReturnType<typeof three>) =>
  (v: Vals): ReturnType<typeof three> | null => {
    try {
      return f(v);
    } catch {
      return null;
    }
  };
const num = (name: string, size: 's' | 'm' = 's', ops = ''): Kind['f'][number] => ({ name, ops, size });
const figOpt = { name: '図', items: GEOS.map((g) => ({ v: g, t: shapeOf(g).name })) };

const kinds: Kind[] = [
  {
    k: 'fig', name: '図のn番目', group: '図のならび', sub: 'マッチ棒・碁石・タイルの個数',
    form: '{a}を、\n1番目、2番目、…と大きくしていく。\n{0} 番目の数と、n 番目の式は？',
    f: [num('番号')], o: [figOpt],
    ex: [vals('fig', [10], ['sq']), vals('fig', [20], ['tri']), vals('fig', [15], ['gosq']), vals('fig', [12], ['tile']), vals('fig', [10], ['stairs']), vals('fig', [12], ['full'])],
    preview: preview((v) => three(rOpt(v, 0, GEOS), shapeOf(rOpt(v, 0, GEOS)).name)),
  },
  {
    k: 'rev', name: '何番目かを求める', group: '図のならび', sub: '100本になるのは何番目',
    form: '{a}で、\n全部の数がちょうど {0} になるのは、何番目？',
    f: [num('全部の数', 'm')], o: [figOpt],
    ex: [vals('rev', [100], ['sq']), vals('rev', [51], ['tri']), vals('rev', [60], ['table']), vals('rev', [144], ['full']), vals('rev', [55], ['stairs'])],
    preview: preview((v) => three(rOpt(v, 0, GEOS), shapeOf(rOpt(v, 0, GEOS)).name)),
  },
  {
    k: 'ring', name: '周りにならべる', group: '図のならび', sub: '1辺に n 個・かどに注意',
    form: '碁石を、{a}の周りに、\n1辺に同じ数ずつならべる。\n{b} {0} 個のとき、もう一方の個数は？',
    f: [num('個数', 'm')],
    o: [{ name: '形', items: Object.entries(RING).map(([v, r]) => ({ v, t: r.name })) }, { name: '分かっている数', items: [{ v: 'side', t: '1辺が' }, { v: 'all', t: '全部で' }] }],
    ex: [vals('ring', [10], ['sq', 'side']), vals('ring', [12], ['tri', 'side']), vals('ring', [60], ['pen', 'all']), vals('ring', [48], ['sq', 'all'])],
    preview: preview((v) => ringFig(RING[rOpt(v, 0, Object.keys(RING))].k, 6, 'plain', { side: 'n"個"', dots: true })),
  },
  {
    k: 'how', name: '式の意味', group: '図のならび', sub: '式から、数え方を説明する',
    form: '{a}\nは、図のどこを、どう数えた式？\n（n＝{0} の図で考える）',
    f: [num('図の n')],
    o: [{ name: '式', items: Object.entries(HOWS).map(([v, h]) => ({ v, t: `${FAM[h.fam].name} ${h.f.replace(/-/g, '−').replace(/\+/g, '＋')}` })) }],
    ex: [vals('how', [4], ['m3']), vals('how', [5], ['q1']), vals('how', [4], ['m2']), vals('how', [5], ['q3']), vals('how', [5], ['t2'])],
    note: '図の n は、3 から 6 までの数',
    preview: preview((v) => howFig(rOpt(v, 0, Object.keys(HOWS)), int(v, 0, '図の n ', 3, 6))),
  },
  {
    k: 'tape', name: '紙をつなぐ', group: '図のならび', sub: 'のりしろを重ねた長さ',
    form: '長さ {0} cm の紙を、のりしろ {1} cm でつなぐ。\n{2} {a}',
    f: [num('紙の長さ'), num('のりしろ'), num('枚数か長さ', 'm')],
    o: [{ name: '求めるもの', items: [{ v: 'len', t: '枚つなぐと、何 cm？' }, { v: 'cm', t: 'cmになるのは、何枚？' }] }],
    ex: [vals('tape', [20, 3, 10], ['len']), vals('tape', [15, 2, 132], ['cm']), vals('tape', [30, 5, 8], ['len'])],
    preview: preview((v) => {
      const L = int(v, 0, '紙の長さ', 2, 200),
        s = int(v, 1, 'のりしろ', 1, L - 1);
      return tapeFig(L, s, 'plain');
    }),
  },
  {
    k: 'seq', name: '数の列', group: '数の列・数あて', sub: 'ならんだ数から、式を見つける',
    form: '数の列 {0}\n{1} {a}',
    f: [{ name: '数の列', keys: [','], ops: '-.', size: 'full' }, num('番号か数', 'm', '-.')],
    o: [{ name: '求めるもの', items: [{ v: 'at', t: '番目の数は？' }, { v: 'find', t: 'が出るのは、何番目？' }] }],
    ex: [vals('seq', ['7,11,15,19', 20], ['at']), vals('seq', ['3,7,11,15', 99], ['find']), vals('seq', ['50,47,44,41', 10], ['at']), vals('seq', ['2,5,10,17,26', 12], ['at']), vals('seq', ['1,3,6,10,15', 20], ['at']), vals('seq', ['3,6,12,24', 8], ['at']), vals('seq', ['1,2,3,1,2,3,1', 50], ['at'])],
    note: '数を 4 つ以上、「,」で区切って入れる（同じだけ増える列なら 3 つでもよい）',
    preview: preview((v) => {
      const xs = rList(v.f[0], '数の列', { minLen: 1, maxLen: 16, min: -9999, max: 9999 });
      if (xs.some((x) => 1000 % x.d !== 0)) throw new UserError('小数で');
      return seqFig(xs);
    }),
  },
  {
    k: 'loop', name: 'くり返し', group: '数の列・数あて', sub: '同じならびを、くり返す列',
    form: '{0} を、\nこの順にくり返しならべる。\n{1} 番目{a}は？',
    f: [{ name: '1回分の数', keys: [','], ops: '-.', size: 'full' }, num('番号', 'm')],
    o: [{ name: '求めるもの', items: [{ v: 'at', t: 'の数' }, { v: 'sum', t: 'までの和' }] }],
    ex: [vals('loop', ['3,1,4', 50], ['at']), vals('loop', ['1,4,2,8,5,7', 50], ['at']), vals('loop', ['3,1,4', 50], ['sum']), vals('loop', ['1,0,0', 40], ['sum'])],
    note: '1回分の数を「,」で区切る。○●● の ○ の個数は、○を 1、●を 0 とした和で求められる',
    preview: preview((v) => {
      const one = rList(v.f[0], '1回分の数', { minLen: 2, maxLen: 8, min: -999, max: 999 });
      return seqFig(Array.from({ length: 10 }, (_, i) => one[i % one.length]), { cyc: one.length });
    }),
  },
  {
    k: 'magic', name: '数あて', group: '数の列・数あて', sub: '思った数を当てるしくみ',
    form: '思った数に {0} をたして、{1} 倍して、\n{2} をひいたら、{3} になった。\n思った数は？',
    f: [num('たす数'), num('何倍'), num('ひく数'), num('答え', 'm', '-')],
    ex: [vals('magic', [3, 2, 6, 14]), vals('magic', [5, 3, 7, 50]), vals('magic', [4, 5, 20, 60])],
    preview: preview((v) => {
      const p = int(v, 0, 'たす数', 1, 50),
        q = int(v, 1, '何倍', 2, 20);
      return magicFig({ p, q, s: 1, R: 0 }, 2);
    }),
  },
  {
    k: 'yaku', name: '薬師算', group: '数の列・数あて', sub: 'ならべなおして、石の数を当てる',
    form: '碁石を、正方形の周りにならべる。\n1辺にそろえて、のこりの石をならべなおすと、\nさいごの列が {0} 個になった。全部で何個？',
    f: [num('さいごの列の個数')],
    ex: [vals('yaku', [3]), vals('yaku', [5]), vals('yaku', [8])],
    preview: preview((v) => {
      int(v, 0, 'さいごの列の個数', 1, 500);
      return yakuAny(0, { side: 'n"個"' });
    }),
  },
  {
    k: 'cal', name: 'カレンダー', group: '数の表', sub: 'かこんだ数の和から求める',
    form: '1日が {b} のカレンダーで、\n数を{a}かこむ。\n和が {0} になるのは？',
    f: [num('和', 'm')],
    o: [{ name: 'かこみ方', items: Object.entries(FR).map(([v, f]) => ({ v, t: f.name })) }, { name: '1日の曜日', items: WV.map((v, i) => ({ v, t: `${WEEK[i]}曜日` })) }],
    ex: [vals('cal', [80], ['x5', 'wed']), vals('cal', [48], ['h3', 'mon']), vals('cal', [45], ['v3', 'fri']), vals('cal', [64], ['sq4', 'sun']), vals('cal', [135], ['sq9', 'tue'])],
    note: '31日まである月として考える',
    preview: preview((v) => calFig(WV.indexOf(rOpt(v, 1, WV)), null)),
  },
  {
    k: 'tbl', name: '数の表の数', group: '数の表', sub: 'n 段目の、左から□番目',
    form: '1から順に、1段に {0} 個ずつ数をならべる。\n{1} 段目の、左から {2} 番目の数は？',
    f: [num('1段の個数'), num('段'), num('左からの番号')],
    ex: [vals('tbl', [6, 20, 4]), vals('tbl', [7, 15, 7]), vals('tbl', [5, 30, 1])],
    note: '1段の個数は、10 個まで',
    preview: preview((v) => tblFig(int(v, 0, '1段の個数', 2, 10))),
  },
  {
    k: 'tblr', name: '表のどこにある', group: '数の表', sub: '□は何段目の何番目',
    form: '1から順に、1段に {0} 個ずつ数をならべる。\n{1} は、何段目の、左から何番目？',
    f: [num('1段の個数'), num('さがす数', 'm')],
    ex: [vals('tblr', [6, 100]), vals('tblr', [7, 84]), vals('tblr', [5, 123])],
    note: '1段の個数は、10 個まで',
    preview: preview((v) => tblFig(int(v, 0, '1段の個数', 2, 10))),
  },
  {
    k: 'pyr', name: '三角の形の表', group: '数の表', sub: '段ごとに 2 個ずつ増える表',
    form: '1段目に1、2段目に2から4、3段目に5から9と、\n三角の形に数をならべる。\n{0} 段目の{a}は？',
    f: [num('段')],
    o: [{ name: '求めるもの', items: [{ v: 'r', t: '右はしの数' }, { v: 'l', t: '左はしの数' }, { v: 'cnt', t: '数の個数' }, { v: 'mid', t: 'まん中の数' }] }],
    ex: [vals('pyr', [10], ['r']), vals('pyr', [12], ['l']), vals('pyr', [15], ['cnt']), vals('pyr', [8], ['mid'])],
    preview: preview(() => pyrFig()),
  },
];

export const theme: Theme<P> = {
  id: 'pattern',
  kinds,
  make,
  read(v) {
    const r = readers[v.k];
    if (!r) throw new UserError('この形の問題は、読みとれませんでした');
    return r(v);
  },
  text: (p) => p.text,
  ask: (p) => p.ask,
  start: (p) => p.start,
  solve: (p) => p.solve(),
  points,
};
