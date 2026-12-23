/* 箱ひげ図STEP（中2・データの比較）。入力の型・問題文・全体のまとめ役。
 *   stat.ts   データと四分位数の計算、何のデータか
 *   hist.ts   ヒストグラムと箱ひげ図の対応
 *   model.ts  問題の形と、打ったものを読む所
 *   figs.ts   図
 *   quart.ts  四分位数を求める共通の手
 *   s-raw.ts・s-read.ts・s-his.ts・s-judge.ts  解説
 *   s-which.ts  3つの箱ひげ図から「半分以上」と言えるものをえらぶ
 *   make.ts   出題、points.ts  まとめ */
import type { Scene } from '../../figure/scene.ts';
import { say } from '../../kit/line.ts';
import type { FieldDef, KitSolution, Kind, OptDef, Theme } from '../../kit/theme.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { make } from './make.ts';
import { read, type P } from './model.ts';
import { points } from './points.ts';
import { solveHis, solveMatch } from './s-his.ts';
import { claimT, conclT, solveClaim, solveConcl, solveJudge, solveLeast, solveWord, wordT } from './s-judge.ts';
import { solveAdd, solveBack, solveFive, solveGap, solvePos, solveRaw } from './s-raw.ts';
import { MON, partT, solveMonths, solveRate, solveRead, solveTwo, whoOf } from './s-read.ts';
import { SHARE, abc, solveWhich, whichT } from './s-which.ts';
import { listRows } from './quart.ts';
import { CTX_OPT, five5T, NAME5, T, U, X, type Ctx } from './stat.ts';

/** 「26分 以上」「中央値 に」のように、単位や色つきの名前のあとに残った空きをとる。
 *  文をつなぐ所ごとに書くと、もれが出るので、できあがった文を最後にまとめて直す（英字の単位 m・g のあとは、あけたまま） */
const tidyT = (s: string): string => s.replace(/(\$(?:点|分|冊|℃|人|個|日)) (?=[\u3040-\u30ff\u4e00-\u9fff])/g, '$1').replace(/(#[a-g]\{[^$}]*\}) (?=[\u3040-\u309f])/g, '$1');
const TEXTS = new Set(['desc', 'goal', 'title', 'rule', 'text', 'note', 'warn', 'q', 'ok', 'a', 'why', 'good', 'answer', 'check', 't']);
function tidy<T>(x: T): T {
  if (Array.isArray(x)) return x.map(tidy) as unknown as T;
  if (!x || typeof x !== 'object') return x;
  /* 図（Scene）と式（M）の中は、さわらない */
  if ('els' in x || ('kind' in x && (x as { kind: string }).kind !== 'text')) return x;
  return Object.fromEntries(Object.entries(x).map(([k, v]) => [k, typeof v === 'string' && TEXTS.has(k) ? tidyT(v) : typeof v === 'object' ? tidy(v) : v])) as T;
}
const solve = (p: P): KitSolution => tidy(solve0(p));
function solve0(p: P): KitSolution {
  switch (p.k) {
    case 'raw':
      return solveRaw(p);
    case 'pos':
      return solvePos(p);
    case 'five':
      return solveFive(p);
    case 'read':
      return solveRead(p);
    case 'rate':
      return solveRate(p);
    case 'two':
      return solveTwo(p);
    case 'months':
      return solveMonths(p);
    case 'which':
      return solveWhich(p);
    case 'his':
      return solveHis(p);
    case 'match':
      return solveMatch(p);
    case 'least':
      return solveLeast(p);
    case 'judge':
      return solveJudge(p);
    case 'claim':
      return solveClaim(p);
    case 'word':
      return solveWord(p);
    case 'concl':
      return solveConcl(p);
    case 'add':
    case 'fix':
      return solveAdd(p);
    case 'back':
      return solveBack(p);
    case 'gap':
      return solveGap(p);
  }
}

/* ---- 問題文 ---- */

const few = (a: readonly string[], m: number = 4): string => (a.length > m ? `${a.slice(0, m).join('、')}、…` : a.join('、'));
const RAWTO = { q: '四分位数', iqr: '範囲と四分位範囲', box: '箱ひげ図' };
/** ただの文字にする（$ をとり、マイナスをそろえる） */
const flat = (s: string): string => s.replace(/[$*]/g, '').replace(/(点|分|冊|℃|人|個|日) (?=以)/g, '$1').replace(/\s+/g, ' ').replace(/-/g, '−');
const short = (s: string, n: number = 44): string => ([...s].length > n ? `${[...s].slice(0, n - 1).join('')}…` : s);
/** 分からない値を、データの中の順にならべる */
const names = <U extends { r: number }>(u: readonly U[]): U[] => [...u].sort((a, b) => a.r - b.r);
function text(p: P): string {
  switch (p.k) {
    case 'raw':
      return `データ ${few(p.D.v.map(X))} の${RAWTO[p.to]}`;
    case 'pos':
      return `${p.n}個のデータの四分位数は何番目？`;
    case 'five':
      return `5つの値 ${p.f.map(X).join('、')} の${p.to === 'box' ? '箱ひげ図' : '四分位範囲'}`;
    case 'read':
      return `${p.dir === 'tate' ? 'たて向きの' : ''}箱ひげ図から${p.to === 'five' ? '5つの値' : '範囲と四分位範囲'}を読む`;
    case 'rate':
      return short(flat(`箱ひげ図で、${partT(p)}の${whoOf(p.c)}は約何%？`));
    case 'two':
      return `${p.c.ab.join('と')}の箱ひげ図をくらべる（${p.to === 'high' ? '傾向' : '散らばり'}）`;
    case 'months':
      return `3か月の箱ひげ図をくらべる（${{ med: '中央値', iqr: '四分位範囲', range: '範囲', chg: '変わり方' }[p.to]}）`;
    case 'which':
      return short(flat(`${U(p.v, p.c)} ${p.dir === 'ge' ? '以上' : '以下'}が${SHARE[p.part].replace('全体の', '')}と言えるのはどれ？`));
    case 'his':
      return `${p.as === 'table' ? '度数分布表' : 'ヒストグラム'}（${few(p.freq.map(String), 5)}）${p.to === 'box' ? 'に合う箱ひげ図' : 'の四分位数の階級'}`;
    case 'match':
      return '3つのヒストグラムに合う箱ひげ図';
    case 'least':
      return flat(`${p.n}${p.c.c}の箱ひげ図で、${U(p.v, p.c)} ${p.dir === 'ge' ? '以上' : '以下'}は少なくとも何${p.c.c}？`);
    case 'judge':
      return flat(`「${U(p.v, p.c)} ${p.dir === 'ge' ? '以上' : '以下'}は ${p.m}${p.c.c}以上」は正しい？`);
    case 'claim':
      return short(flat(`「${claimT(p)}」は図から分かる？`));
    case 'word':
      return short(flat(`「${wordT(p)}」は正しい？`));
    case 'concl':
      return short(flat(`「${conclT(p.st, p.c)}」と言える？`));
    case 'add':
      return `データに ${X(p.neu)} を加えたときの箱ひげ図`;
    case 'fix':
      return `データの ${X(p.old!)} を ${X(p.neu)} に直したときの箱ひげ図`;
    case 'back':
      return `${NAME5[p.k2]}が ${X(p.t)} になる x を求める`;
    case 'gap':
      return `箱ひげ図から、分からない値 ${names(p.un).map((u) => u.v).join('、')} を求める`;
  }
}
const about = (c: Ctx, n?: number): string => (c.v === 'none' ? (n ? `$${n}$個のデータ` : 'あるデータ') : `${n ? `$${n}$${c.c === '日' ? '日間' : c.c}の` : ''}${c.t}`);
const unit = (c: Ctx): string => (c.u ? `（単位は${/^[a-z]/.test(c.u) ? ' ' : ''}${c.u}）` : '');

function ask(p: P): { text?: string; lines?: ReturnType<typeof listRows> } {
  switch (p.k) {
    case 'raw':
      return { text: `次の数は、${about(p.c, p.D.n)}${unit(p.c)}。${{ q: '四分位数を求めよう。', iqr: '範囲と四分位範囲を求めよう。', box: '箱ひげ図をかこう。' }[p.to]}`, lines: listRows(p.D.v.map(T)) };
    case 'pos':
      return { text: `$${p.n}$個のデータを、小さい順にならべた。第1四分位数・中央値・第3四分位数は、それぞれ小さいほうから何番目の値で決まる？` };
    case 'five':
      return { text: `${about(p.c)}の5つの値は、${five5T(p.f, p.c)}。${p.to === 'box' ? '箱ひげ図をかこう。' : '範囲と四分位範囲を求めよう。'}` };
    case 'read':
      return { text: `図は、${about(p.c)}${unit(p.c)}の箱ひげ図。${p.to === 'five' ? '5つの値を読み取ろう。' : '目もりを読んで、範囲と四分位範囲を求めよう。'}` };
    case 'rate':
      return { text: `図は、${about(p.c, p.n)}の箱ひげ図。${partT(p)}の${whoOf(p.c)}は、全体の約何%？ また、約何${p.c.c}？` };
    case 'two':
      return {
        text: `${p.DA ? '' : '図は、'}${p.c.ab.join('と')}の${p.c.v === 'none' ? 'データ' : p.c.t}${unit(p.c)}${p.DA ? '。' : 'の箱ひげ図。'}${p.to === 'high' ? `どちらのほうが、${p.c.hi}傾向がある？` : 'どちらのほうが、散らばりが大きい？'} 値を根拠にして説明しよう。`,
        lines: p.DA && p.DB ? [say(`#a{${p.c.ab[0]}}`), ...listRows(p.DA.v.map(T)), say(`#c{${p.c.ab[1]}}`), ...listRows(p.DB.v.map(T))] : undefined,
      };
    case 'months':
      return { text: `図は、4月・5月・6月の${p.c.v === 'none' ? 'データ' : p.c.t}${unit(p.c)}の箱ひげ図。${{ med: '中央値がいちばん大きいのは、何月？', iqr: '四分位範囲がいちばん大きいのは、何月？', range: '範囲がいちばん大きいのは、何月？', chg: '中央値と四分位範囲は、どう変わった？' }[p.to]}` };
    case 'which':
      return { text: `図は、${abc(p.c).join('・')}の${p.c.v === 'none' ? 'データ' : p.c.t}${unit(p.c)}の箱ひげ図。「${whichT(p)}」と、図から言えるものを、すべてえらぼう。` };
    case 'his':
      return { text: `図は、あるデータの${p.as === 'table' ? '度数分布表' : 'ヒストグラム'}。${p.to === 'cls' ? '3つの四分位数は、それぞれどの階級に入る？' : '同じデータの箱ひげ図は、ア・イ・ウのどれ？'}` };
    case 'match':
      return { text: '左のヒストグラム ア・イ・ウ と、同じデータの箱ひげ図は、右の ①・②・③ のどれ？' };
    case 'least':
      return { text: `図は、${about(p.c, p.n)}の箱ひげ図。${U(p.v, p.c)} ${p.dir === 'ge' ? '以上' : '以下'}の${whoOf(p.c)}は、少なくとも何${p.c.c}${p.c.c === '人' ? 'いる' : 'ある'}と言える？` };
    case 'judge':
      return { text: `図は、${about(p.c, p.n)}の箱ひげ図。「${U(p.v, p.c)} ${p.dir === 'ge' ? '以上' : '以下'}の${whoOf(p.c)}は、$${p.m}$${p.c.c}以上${p.c.c === '人' ? 'いる' : 'ある'}」は、正しい？ 正しくない？ この図からは分からない？` };
    case 'claim':
      return { text: `図は、${about(p.c, p.n)}の箱ひげ図。「${claimT(p)}」は、正しい？ 正しくない？ この図からは分からない？` };
    case 'word':
      return { text: `図は、${about(p.c, p.n)}の箱ひげ図。「${wordT(p)}」は、正しい？` };
    case 'concl':
      return { text: `図は、${p.c.ab.join('と')}の${p.c.v === 'none' ? 'データ' : p.c.t}の箱ひげ図。友だちは「${conclT(p.st, p.c)}」と結論を書いた。この結論は、図から言える？` };
    case 'add':
      return { text: `次の数は、${about(p.c, p.D.n)}${unit(p.c)}。あとから $${T(p.neu)}$ が1つ加わった。箱ひげ図の5つの値と四分位範囲は、どう変わる？`, lines: listRows(p.D.v.map(T)) };
    case 'fix':
      return { text: `次の数は、${about(p.c, p.D.n)}${unit(p.c)}。見直すと、$${T(p.old!)}$ は $${T(p.neu)}$ のまちがいだった。直すと、箱ひげ図の5つの値と四分位範囲は、どう変わる？`, lines: listRows(p.D.v.map(T)) };
    case 'back':
      return { text: `次の $${p.n}$個のデータの${NAME5[p.k2]}は $${T(p.t)}$。$x$ の値を求めよう。`, lines: listRows([...p.known.v.slice(0, p.ix).map(T), '#c{x}', ...p.known.v.slice(p.ix).map(T)]) };
    case 'gap':
      return {
        text: `小さい順にならべた $${p.n}$個のデータの一部が、分からなくなった。箱ひげ図の5つの値は、図の中の表のとおり。${names(p.un).map((u) => `$${u.v}$`).join('、')} は、どんな値？`,
        lines: listRows(p.S.map((q, i) => { const u = p.un.find((x) => x.r === i + 1); return u ? `#c{${u.v}}` : T(q); })),
      };
  }
}
const START: Record<P['k'], (p: never) => string> = {
  raw: (p: { to: 'q' | 'iqr' | 'box' }) => ({ q: '四分位数を求める', iqr: '範囲と四分位範囲を求める', box: '箱ひげ図をかく' })[p.to],
  pos: () => '四分位数が、何番目かを求める',
  five: (p: { to: 'box' | 'iqr' }) => (p.to === 'box' ? '箱ひげ図をかく' : '範囲と四分位範囲を求める'),
  read: () => '箱ひげ図の目もりを読む',
  rate: () => '当てはまる割合と数を求める',
  two: (p: { to: 'high' | 'spread' }) => (p.to === 'high' ? '全体の傾向をくらべる' : '散らばりの大きさをくらべる'),
  months: () => '3つの箱ひげ図をくらべる',
  which: () => '図から言えるものを、すべてえらぶ',
  his: (p: { to: 'cls' | 'box' }) => (p.to === 'box' ? '合う箱ひげ図をえらぶ' : '四分位数が入る階級を求める'),
  match: () => 'ヒストグラムに合う箱ひげ図を見つける',
  least: () => 'かならず言える数を求める',
  judge: () => 'この文が正しいかを調べる',
  claim: () => 'この文が、図から分かることかを調べる',
  word: () => 'この文が正しいかを調べる',
  concl: () => 'この結論が、図から言えるかを調べる',
  add: () => '値を加えたあとの箱ひげ図を求める',
  fix: () => '値を直したあとの箱ひげ図を求める',
  back: () => '$x$ の値を求める',
  gap: () => '分からない値を求める',
};

/* ---- 入力の型 ---- */

const preview = (v: Vals): Scene | null => {
  try {
    return solve(read(v)).S[0].fig ?? null;
  } catch {
    return null;
  }
};
const DATA: FieldDef = { name: 'データ', keys: [','], ops: '.-', size: 'full' };
const FREQ: FieldDef = { name: '度数', keys: [','], ops: '', size: 'full' };
const LIST5: FieldDef = { name: '5つの値', keys: [','], ops: '.-', size: 'full' };
const FROM: FieldDef = { name: 'はじめの数', ops: '.-', size: 's' };
const STEP: FieldDef = { name: '階級の幅', ops: '.', size: 's' };
const F5: FieldDef[] = NAME5.map((name) => ({ name, ops: '.-', size: 's' }));
const NN: FieldDef = { name: '人数（個数）', ops: '', size: 's' };
const opt = (name: string, items: readonly (readonly [string, string])[]): OptDef => ({ name, items: items.map(([v, t]) => ({ v, t })) });
/** 5つの値の欄。i は、はじめの欄の番号 */
const form5 = (i: number): string => `最小値 {${i}}　第1四分位数 {${i + 1}}\n中央値 {${i + 2}}　第3四分位数 {${i + 3}}\n最大値 {${i + 4}}`;
const DIR = opt('以上・以下', [['ge', '以上'], ['le', '以下']]);
const NOTE_D = 'データは、「,」で区切って入れる';
const NOTE_5 = '最小値・第1四分位数・中央値・第3四分位数・最大値を、この順に「,」で区切って入れる';
const G1 = '四分位数・箱ひげ図をかく',
  G2 = '箱ひげ図を読む',
  G3 = 'くらべる',
  G4 = 'ヒストグラムとの対応',
  G5 = '正しいかを判断する',
  G6 = 'もとのデータを考える';

const kinds: Kind[] = [
  {
    k: 'raw',
    name: 'データから求める',
    group: G1,
    sub: '四分位数・四分位範囲・箱ひげ図',
    form: '{a} のデータ\n{0}\nの {b} を求める',
    f: [DATA],
    o: [CTX_OPT, opt('求めるもの', [['q', '四分位数'], ['iqr', '範囲と四分位範囲'], ['box', '箱ひげ図']])],
    ex: [vals('raw', ['7,15,3,12,9,20,5,14,8,11,17'], ['pt', 'q']), vals('raw', ['18,25,12,21,30,16,23,19'], ['ball', 'box']), vals('raw', ['6,2,9,4,12,7,3,5,8'], ['book', 'iqr']), vals('raw', ['22,25,19,28,31,24,27,20,23,26,30,29,21,18,33,27,25,24,22,26'], ['temp', 'box'])],
    note: `${NOTE_D}（$5$〜$40$個）`,
    preview,
  },
  {
    k: 'pos',
    name: '何番目か',
    group: G1,
    sub: '個数だけから、場所を求める',
    form: 'データが {0} 個のとき、\n四分位数は、小さいほうから何番目？',
    f: [{ name: '個数', ops: '', size: 's' }],
    ex: [vals('pos', [35]), vals('pos', [40]), vals('pos', [18]), vals('pos', [9])],
    note: '$5$〜$200$ の整数',
    preview,
  },
  {
    k: 'five',
    name: '5つの値から',
    group: G1,
    sub: '箱ひげ図をかく・四分位範囲',
    form: `{a} の5つの値\n${form5(0)}\nの {b} を求める`,
    f: F5,
    o: [CTX_OPT, opt('求めるもの', [['box', '箱ひげ図'], ['iqr', '範囲と四分位範囲']])],
    ex: [vals('five', [4, 9, 13, 20, 30], ['pt', 'box']), vals('five', [8, 15, 21, 30, 38], ['ball', 'iqr']), vals('five', ['-3', 2, '4.5', 8, 14], ['none', 'box'])],
    preview,
  },
  {
    k: 'read',
    name: '図を読む',
    group: G2,
    sub: '目もりから値を読み取る',
    form: `{a} の {b} の箱ひげ図\n${form5(0)}\nから、{c} を読み取る`,
    f: F5,
    o: [CTX_OPT, opt('図の向き', [['yoko', '横向き'], ['tate', 'たて向き']]), opt('読み取るもの', [['five', '5つの値'], ['iqr', '範囲と四分位範囲']])],
    ex: [vals('read', [10, 18, 26, 32, 44], ['min', 'yoko', 'five']), vals('read', [12, 20, 23, 29, 36], ['temp', 'tate', 'five']), vals('read', [5, 15, 20, 35, 50], ['pt', 'yoko', 'iqr'])],
    note: '読み取りたい図の値を入れると、目もりつきの図になる',
    preview,
  },
  {
    k: 'rate',
    name: '割合と人数',
    group: G2,
    sub: '○以上の人は約何%？ 約何人？',
    form: `{a}、全部で {0}\n${form5(1)}\n{b} は、約何%？ 約いくつ？`,
    f: [NN, ...F5],
    o: [CTX_OPT, opt('調べる所', [['ge1', '第1四分位数以上'], ['le1', '第1四分位数以下'], ['ge2', '中央値以上'], ['le2', '中央値以下'], ['ge3', '第3四分位数以上'], ['le3', '第3四分位数以下'], ['box', '箱の中']])],
    ex: [vals('rate', [40, 8, 15, 21, 30, 38], ['ball', 'ge1']), vals('rate', [32, 5, 12, 18, 26, 40], ['min', 'box']), vals('rate', [30, 12, 19, 23, 28, 34], ['temp', 'ge3'])],
    note: '人数（個数）は $10$〜$200$',
    preview,
  },
  {
    k: 'two',
    name: '2つのデータ',
    group: G3,
    sub: 'データから箱ひげ図にして、くらべる',
    form: '{a} の、1つめのデータ\n{0}\n2つめのデータ\n{1}\n{b}',
    f: [{ ...DATA, name: '1つめのデータ' }, { ...DATA, name: '2つめのデータ' }],
    o: [CTX_OPT, opt('くらべること', [['high', '全体の傾向をくらべる'], ['spread', '散らばりをくらべる']])],
    ex: [vals('two', ['12,18,25,9,21,30,16,14', '22,19,28,24,31,17,26'], ['ball', 'high']), vals('two', ['3,8,5,12,7,1,9,6,15', '6,7,5,8,9,6,7,10,8'], ['book', 'spread'])],
    note: `${NOTE_D}（$5$〜$20$個ずつ。個数がちがってもよい）`,
    preview,
  },
  {
    k: 'cmp',
    name: '2つの箱ひげ図',
    group: G3,
    sub: '傾向・散らばりを、根拠つきで説明',
    form: '{a} の、1つめの5つの値\n{0}\n2つめの5つの値\n{1}\n{b}',
    f: [{ ...LIST5, name: '1つめ' }, { ...LIST5, name: '2つめ' }],
    o: [CTX_OPT, opt('くらべること', [['high', '全体の傾向をくらべる'], ['spread', '散らばりをくらべる']])],
    ex: [vals('cmp', ['8,14,20,26,38', '12,21,27,30,36'], ['pt', 'high']), vals('cmp', ['5,12,18,26,40', '8,16,19,23,44'], ['min', 'spread']), vals('cmp', ['10,14,22,25,30', '12,18,20,28,35'], ['temp', 'high'])],
    note: NOTE_5,
    preview,
  },
  {
    k: 'months',
    name: '3か月の変化',
    group: G3,
    sub: 'たて向きの箱ひげ図をならべて読む',
    form: `{a}\n${MON.map((m, i) => `${m} {${i}}`).join('\n')}\nの {b}`,
    f: MON.map((m) => ({ ...LIST5, name: m })),
    o: [CTX_OPT, opt('読み取ること', [['med', '中央値がいちばん大きい月'], ['iqr', '四分位範囲がいちばん大きい月'], ['range', '範囲がいちばん大きい月'], ['chg', '変わり方']])],
    ex: [vals('months', ['8,13,16,20,25', '12,17,21,24,30', '16,20,23,27,33'], ['temp', 'chg']), vals('months', ['2,5,8,11,18', '1,6,9,16,20', '3,5,7,10,15'], ['book', 'iqr']), vals('months', ['10,16,24,30,41', '14,22,27,33,40', '8,19,25,36,45'], ['pt', 'med'])],
    note: NOTE_5,
    preview,
  },
  {
    k: 'which',
    name: 'どれが言える？',
    group: G3,
    sub: '○以上が半分以上なのは？',
    form: '{a} の5つの値\nA {0}\nB {1}\nC {2}\n「{3} {b} が、{c} いる（ある）」と言えるのは？',
    f: [...['A', 'B', 'C'].map((name) => ({ ...LIST5, name })), { name: '基準の値', ops: '.-', size: 's' }],
    o: [CTX_OPT, DIR, opt('割合', [['half', '全体の半分以上'], ['most', '全体の約75%以上'], ['some', '全体の約25%以上']])],
    ex: [vals('which', ['8,14,20,26,38', '12,21,27,30,36', '5,11,17,31,44', 20], ['pt', 'ge', 'half']), vals('which', ['12,18,22,27,35', '10,14,19,25,38', '15,20,24,30,33', 18], ['ball', 'ge', 'most']), vals('which', ['5,12,18,26,40', '8,16,21,24,30', '3,9,15,20,35'].concat(['15']), ['min', 'le', 'half'])],
    note: NOTE_5,
    preview,
  },
  {
    k: 'his',
    name: '度数と箱ひげ図',
    group: G4,
    sub: '四分位数の階級・合う箱ひげ図',
    form: '度数が、左から順に\n{0}\nの {a}（{1} から、幅 {2} ごと）\n{b}',
    f: [FREQ, FROM, STEP],
    o: [opt('表し方', [['graph', 'ヒストグラム'], ['table', '度数分布表']]), opt('求めるもの', [['cls', '四分位数が入る階級'], ['box', '合う箱ひげ図']])],
    ex: [vals('his', ['3,9,8,5,3,2', 0, 5], ['graph', 'box']), vals('his', ['2,5,9,8,6', 10, 5], ['table', 'cls']), vals('his', ['1,3,5,8,11,7', 20, 10], ['graph', 'cls']), vals('his', ['2,3,6,10,7', 0, 10], ['table', 'box'])],
    note: '度数は、「,」で区切って $3$〜$8$個',
    preview,
  },
  {
    k: 'match',
    name: '3つを対応させる',
    group: G4,
    sub: 'ヒストグラム3つと箱ひげ図3つ',
    form: '度数が、左から順に\nア {0}\nイ {1}\nウ {2}\nの3つのヒストグラム（{3} から、幅 {4} ごと）と、箱ひげ図の対応',
    f: [{ ...FREQ, name: 'アの度数' }, { ...FREQ, name: 'イの度数' }, { ...FREQ, name: 'ウの度数' }, FROM, STEP],
    ex: [vals('match', ['2,4,9,5,4', '9,7,4,3,1', '1,3,4,7,9', 0, 10]), vals('match', ['8,9,5,3,2,1', '1,2,3,5,9,8', '2,5,8,7,4,2', 10, 5]), vals('match', ['1,3,8,8,3,1', '7,6,3,3,2,3', '2,2,3,3,6,8', 0, 5])],
    note: '階級の数は、3つとも同じにする。形のちがうものを入れると、対応が1つに決まる',
    preview,
  },
  {
    k: 'judge',
    name: '○人以上いる？',
    group: G5,
    sub: '正しい・正しくない・分からない',
    form: `{a}、全部で {0}\n${form5(1)}\n「{6} {b} は、{7} 以上いる（ある）」は正しい？`,
    f: [NN, ...F5, { name: '基準の値', ops: '.-', size: 's' }, { name: '文の中の数', ops: '', size: 's' }],
    o: [CTX_OPT, DIR],
    ex: [vals('judge', [35, 5, 12, 18, 26, 40, 26, 9], ['min', 'ge']), vals('judge', [32, 8, 15, 21, 30, 38, 21, 20], ['ball', 'ge']), vals('judge', [40, 10, 22, 31, 38, 48, 22, 25], ['pt', 'le'])],
    note: '「正しい」「正しくない」「この図からは分からない」のどれかを、人数の限りから決める',
    preview,
  },
  {
    k: 'least',
    name: '少なくとも何人',
    group: G5,
    sub: 'かならず言える人数を求める',
    form: `{a}、全部で {0}\n${form5(1)}\n{6} {b} は、少なくともいくつ？`,
    f: [NN, ...F5, { name: '基準の値', ops: '.-', size: 's' }],
    o: [CTX_OPT, DIR],
    ex: [vals('least', [35, 5, 12, 18, 26, 40, 26], ['min', 'ge']), vals('least', [40, 8, 15, 21, 30, 38, 15], ['ball', 'le']), vals('least', [30, 10, 22, 31, 38, 48, 30], ['pt', 'ge'])],
    preview,
  },
  {
    k: 'claim',
    name: '平均値は○？',
    group: G5,
    sub: '図から分かること・分からないこと',
    form: `{a}、全部で {0}\n${form5(1)}\n「{b} {6}」は正しい？`,
    f: [NN, ...F5, { name: '文の中の値', ops: '.-', size: 's' }],
    o: [CTX_OPT, opt('文の内容', [['mean', '平均値は'], ['med', '中央値は'], ['range', '範囲は'], ['iqr', '四分位範囲は'], ['exist', 'かならずあるデータの値は']])],
    ex: [vals('claim', [32, 5, 12, 18, 26, 40, 18], ['min', 'mean']), vals('claim', [36, 8, 15, 21, 30, 38, 21], ['ball', 'exist']), vals('claim', [35, 10, 22, 31, 38, 48, 38], ['pt', 'iqr']), vals('claim', [35, 10, 22, 31, 38, 48, 31], ['pt', 'exist'])],
    preview,
  },
  {
    k: 'word',
    name: '長さと人数の文',
    group: G5,
    sub: '「長いから多い」は正しい？',
    form: `{a}、全部で {0}\n${form5(1)}\n{b} の文は正しい？`,
    f: [NN, ...F5],
    o: [CTX_OPT, opt('文', [['whisk', 'ひげが長いほうが多い'], ['boxhalf', '箱の中は約半分'], ['line', '箱の中の線は平均値'], ['dense', '箱の短いがわに集まっている'], ['up75', '第1四分位数以上は約75%']])],
    ex: [vals('word', [40, 8, 15, 21, 30, 48], ['pt', 'whisk']), vals('word', [32, 5, 12, 15, 26, 40], ['min', 'dense']), vals('word', [30, 12, 19, 23, 28, 34], ['temp', 'line'])],
    preview,
  },
  {
    k: 'concl',
    name: '結論を見直す',
    group: G5,
    sub: 'データから言える結論か',
    form: '{a} の、1つめの5つの値\n{0}\n2つめの5つの値\n{1}\n結論「{b}」は、図から言える？',
    f: [{ ...LIST5, name: '1つめ' }, { ...LIST5, name: '2つめ' }],
    o: [CTX_OPT, opt('結論', [['tend', '2つめのほうが、大きい傾向'], ['all', '2つめは、どれも1つめより大きい'], ['mean', '平均値は、2つめのほうが大きい'], ['max', 'いちばん大きい値は、2つめ'], ['spread', 'まん中の半分は、2つめのほうが散らばっている'], ['cause', 'ちがう理由は、これだ']])],
    ex: [vals('concl', ['8,14,20,26,38', '12,21,27,30,36'], ['pt', 'tend']), vals('concl', ['8,14,20,26,38', '12,21,27,30,36'], ['pt', 'all']), vals('concl', ['10,16,22,28,35', '14,20,26,31,40'], ['min', 'mean']), vals('concl', ['8,14,20,26,38', '12,21,27,30,36'], ['ball', 'cause'])],
    note: NOTE_5,
    preview,
  },
  {
    k: 'gap',
    name: '分からない値',
    group: G6,
    sub: '小さい順の列の x、y を求める',
    form: '小さい順にならべた {a} のデータ\n{0}\nの、箱ひげ図の5つの値が\n{1}\nのとき、分からない値を求める',
    f: [{ ...DATA, keys: [',', 'x', 'y', 'z'] }, LIST5],
    o: [CTX_OPT],
    ex: [vals('gap', ['3,x,8,9,12,y,17,20', '3,6,10.5,16,20'], ['pt']), vals('gap', ['5,8,x,12,15,y,21,24,26,30', '5,10,17,24,30'], ['ball']), vals('gap', ['x,6,9,11,14,18,y', '2,6,11,18,25'], ['none'])],
    note: '分からない所に $x$、$y$、$z$ を入れる（$3$つまで）',
    preview,
  },
  {
    k: 'back',
    name: '四分位数から x',
    group: G6,
    sub: 'どこに入るか分からない x を求める',
    form: '{a} のデータ（分からない所は x）\n{0}\nの {b} が {1} のとき、x を求める',
    f: [
      { ...DATA, keys: [',', 'x'] },
      { name: '四分位数の値', ops: '.-', size: 'm' },
    ],
    o: [CTX_OPT, opt('分かっている値', [['q1', '第1四分位数'], ['q2', '中央値'], ['q3', '第3四分位数']])],
    ex: [vals('back', ['12,x,7,15,9,20,4,18', 13], ['pt', 'q2']), vals('back', ['21,16,x,30,25,19,28,33,24', 30], ['ball', 'q3']), vals('back', ['8,3,12,x,6,10,5', 5], ['book', 'q1'])],
    note: `$x$ は1つだけ。${NOTE_D}（$x$ もふくめて $6$〜$25$個）`,
    preview,
  },
  {
    k: 'add',
    name: '1つ加える',
    group: G6,
    sub: 'かけはなれた値が入ると？',
    form: '{a} のデータ\n{0}\nに、{1} を加えると、箱ひげ図はどう変わる？',
    f: [DATA, { name: '加える値', ops: '.-', size: 's' }],
    o: [CTX_OPT],
    ex: [vals('add', ['12,18,15,9,21,16,14', 48], ['min']), vals('add', ['5,8,3,6,10,7,4,9', 30], ['book']), vals('add', ['82,90,96,88,101,93,85,98,91', 94], ['mikan'])],
    note: `${NOTE_D}（$5$〜$25$個）`,
    preview,
  },
  {
    k: 'fix',
    name: '1つ直す',
    group: G6,
    sub: 'まちがいを直すと？',
    form: '{a} のデータ\n{0}\nの {1} は、正しくは {2}。\n箱ひげ図はどう変わる？',
    f: [DATA, { name: 'まちがっていた値', ops: '.-', size: 's' }, { name: '正しい値', ops: '.-', size: 's' }],
    o: [CTX_OPT],
    ex: [vals('fix', ['12,18,25,9,21,30,16,14', 30, 20], ['ball']), vals('fix', ['35,42,28,47,31,39,44,26,33', 26, 46], ['pt']), vals('fix', ['6,2,9,4,12,7,3,5,8', 12, 20], ['book'])],
    note: `${NOTE_D}（$5$〜$25$個）`,
    preview,
  },
];

export const theme: Theme<P> = {
  id: 'boxplot',
  kinds,
  make,
  read,
  text,
  ask: (p) => tidy(ask(p)),
  start: (p) => (START[p.k] as (p: P) => string)(p),
  solve,
  points,
};
