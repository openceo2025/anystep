/* データの分析（中1）。
 *
 * この単元の考え方は1つ：**ばらばらの数を、階級ごとに積み上げると、形が見える。**
 * だから、図の主役は「1つのデータ＝1枚のカード」。カードが点になり、階級の箱に入り、棒になる。
 *
 *   model.ts   問題の形と、読みとり・数えかた     figs*.ts  図
 *   s-*.ts     解き方（途中式）                   make.ts   出題
 *   points.ts  まとめ                              このファイル  入力の型・問題文・つなぎ */
import { BASE_W, sceneHeight, type Scene } from '../../figure/scene.ts';
import type { Ask, FieldDef, Kind, KitSolution, OptDef, Theme } from '../../kit/theme.ts';
import { vals, type Vals } from '../../kit/vals.ts';
import { nMx } from '../../math/num.ts';
import type { Rat } from '../../core/rational.ts';
import { qdecPlaces } from '../../core/rational.ts';
import { typedFig } from './figs.ts';
import { make } from './make.ts';
import { allN, CTX_OPT, doT, dv, edge, fm, hitN, iru, PAIRS, readP, TOPIC_OPT, TOSS_OPT, uq, WARE_OPT, type Ctx, type Data, type P, type Tab } from './model.ts';
import { points } from './points.ts';
import { solveProb, solveRain, solveSel, solveStock, solveTrial } from './s-chance.ts';
import { solveLack, solveRaw, solveTbl, solveWid } from './s-data.ts';
import { sayText, solveAxis, solveCmp, solveGraph, solveSay, solveTwo } from './s-judge.ts';
import { solveFreq, solveMiss, solvePos, solveRead, solveRel } from './s-table.ts';
import { airy, airySol, listT, rowsT, tx } from './talk.ts';

const S = String;

/* ================ 問題文 ================ */

/** 「ハンドボール投げの記録」。単位の無い数だけのときは「データ」 */
const whatOf = (c: Ctx): string => (c.v === 'num' ? 'データ' : c.what);
const head = (c: Ctx, n: number): string => `**${whatOf(c)}**（$${n}$ ${c.n}${c.v === 'num' ? '' : '分'}${c.u ? `、単位は ${c.u}` : ''}）`;
const dataT = (D: Data): string => listT(D.v.map((q) => dv(D, q)), 40);
/** 「10 m から 5 m ごと」 */
const cut = (T: Tab, nl: string = ' '): string => `${uq(T.c, edge(T, 0))}から${nl}${uq(T.c, fm(T.w, T.dp))}ごと`;
const freqT = (T: Tab, x: number = -1): string => T.f.map((f, i) => `$${i === x ? 'x' : f}$`).join('、');
const table = (T: Tab, x?: number): string => `**${whatOf(T.c)}** を、${cut(T, '\n')}の階級に分けた。\n度数は、小さい階級から順に\n${freqT(T, x)}（${T.c.n}）${x === undefined ? `\n合計は $${T.N}$ ${T.c.n}` : ''}`;
/** 調べる値。表より細かい数を打たれたときは、そのけたまで書く */
const val = (T: Tab, q: Rat): string => fm(q, Math.max(T.dp, qdecPlaces(q)));

function askT(p: P): string {
  switch (p.k) {
    case 'tbl':
      return `${head(p.D.c, p.D.n)}\n${dataT(p.D)}\n${cut(p.T)}に区切って、**${p.to === 't' ? '度数分布表' : p.to === 'h' ? 'ヒストグラム' : '度数折れ線'}** をつくろう。`;
    case 'wid':
      return `${head(p.D.c, p.D.n)}\n${dataT(p.D)}\n階級の幅を ${uq(p.D.c, fm(p.A.w, p.A.dp))}と ${uq(p.D.c, fm(p.B.w, p.B.dp))}にして、\nヒストグラムの形をくらべよう。\n（はじめの階級は ${uq(p.D.c, edge(p.A, 0))}から）`;
    case 'graph': {
      const { tp } = p,
        s = p.v.map((q) => fm(q, p.dp));
      if (tp.kind === 'q') return `「${tp.what}」を、$${S(p.v.reduce((a, q) => a + q.n, 0))}$ 人にきいた。\n${rowsT(s.map((x, i) => `${tp.cats[i]}：$${x}$`), '（人）')}\nどんなグラフに表すとよい？`;
      if (tp.kind === 's') return `「${tp.what}」を調べた（単位は ${tp.u}）。\n${rowsT(s.map((x, i) => `${tp.cats[i]}：$${x}$`))}\nどんなグラフに表すとよい？`;
      return `「${tp.what}」を、$${p.v.length}$ 人について調べた（単位は ${tp.u}）。\n${listT(s, 40)}\nどんなグラフに表すとよい？`;
    }
    case 'raw':
      return `${head(p.D.c, p.D.n)}\n${dataT(p.D)}\n**${{ range: '範囲', mean: '平均値', med: '中央値', mode: '最頻値', all: '範囲・平均値・中央値・最頻値' }[p.q]}** を求めよう。`;
    case 'lack':
      return `${head(p.c, p.v.length)}\n${p.v.map((q) => `$${q ? fm(q, p.dp) : 'x'}$`).join('、')}\n平均値が ${uq(p.c, nMx(p.m, true))}のとき、\n$x$ の値を求めよう。`;
    case 'read': {
      const c = p.T.c,
        v = uq(c, val(p.T, p.v));
      const q = {
        cls: `${v}の${c.who}は、どの階級に入る？`,
        mid: `${v}の${c.who}が入る階級の、**階級値** を求めよう。`,
        ge: `${v}以上の${c.who}は、何${c.n}${iru(c.n)}？`,
        lt: `${v}未満の${c.who}は、何${c.n}${iru(c.n)}？`,
        pge: `${v}以上の${c.who}は、全体の何%？`,
        plt: `${v}未満の${c.who}は、全体の何%？`,
      }[p.q];
      return `${table(p.T)}。\n${q}`;
    }
    case 'freq':
      return `${table(p.T)}。\n${{ mode: '**最頻値** を求めよう。', mean: 'この表から、**平均値** を求めよう。', med: '**中央値** が入る階級を求めよう。', rel: '階級ごとの **相対度数** を求めよう。', cum: '**累積度数** を求めよう。', crel: '**累積相対度数** を求めよう。' }[p.q]}`;
    case 'pos': {
      const c = p.T.c;
      return `${table(p.T)}。\n${p.side === 's' ? c.small : c.big}ほうから $${nMx(p.n, true)}$ ${p.by === 'n' ? '番目' : '%の所'}の${c.who}は、\nどの階級に${iru(c.n)}？`;
    }
    case 'rel':
      return p.by === 'all' ? `**${whatOf(p.c)}** を、$${p.n}$ ${p.c.n}分調べて、表にした。\nある階級の相対度数は $${nMx(p.r, true)}$ だった。\nこの階級の度数を求めよう。` : `**${whatOf(p.c)}** を調べて、表にした。\nある階級の度数は $${p.n}$ ${p.c.n}で、\n相対度数は $${nMx(p.r, true)}$ だった。\n度数の合計を求めよう。`;
    case 'miss': {
      const c = p.T.c,
        g = nMx(p.g, true);
      return `${table(p.T, p.at)}。\n${p.by === 'sum' ? `度数の合計は $${g}$ ${c.n}` : p.by === 'rel' ? `度数が $x$ の階級の相対度数は $${g}$` : `この表から求めた平均値は ${uq(c, g)}`}。$x$ を求めよう。`;
    }
    case 'two': {
      const c = p.A.c;
      return `**${whatOf(c)}** を、${cut(p.A, '\n')}の階級に分けた。\n度数は、小さい階級から順に\n${p.nm[0]}（$${p.A.N}$ ${c.n}）：${freqT(p.A)}\n${p.nm[1]}（$${p.B.N}$ ${c.n}）：${freqT(p.B)}\n2つの分布を、くらべよう。`;
    }
    case 'say':
      return `${table(p.T)}、平均値は ${uq(p.T.c, nMx(p.m, true))}。\n「${sayText(p)}」\nこの言い方は、正しい？`;
    case 'cmp': {
      const c = p.A.c;
      return `**${whatOf(c)}**${c.u ? `（単位は ${c.u}）` : ''}\nA さん：${dataT(p.A)}\nB さん：${dataT(p.B)}\n値が **${p.good === 'big' ? '大きい' : '小さい'}** ほうがよいとき、どちらをえらぶ？`;
    }
    case 'axis':
      return `棒グラフの値は、1回目から順に\n${p.v.map((q) => `$${fm(q, p.dp)}$`).join('、')}\nたての目もりは $${nMx(p.lo, true)}$ から始まっている。\n差は、見た目のとおりに大きい？`;
    case 'prob': {
      const w = p.w;
      return `${doT(w, S(p.n), 1)}ら、\n$${p.h}$ ${w.n}${w.j}${w.ev[1]}。\n同じように $${p.m}$ ${w.n}${w.do[0]}と、\n${w.ev[0]}のは、およそ何${w.n}？`;
    }
    case 'trial': {
      const w = p.w;
      /* 図の表の、上の段・中の段と同じならびで書く */
      return `${w.o}くり返し${w.do[1]}結果\n${allN(w)}：${p.n.map((n) => `$${n}$`).join('、')}\n${hitN(w)}：${p.h.map((h) => `$${h}$`).join('、')}\n${w.ev[0]}確率は、およそいくつ？`;
    }
    case 'sel': {
      const w = p.w;
      return `${w.o}${w.do[1]}結果\n${w.ab[0]}：$${p.a[0]}$ ${w.n}のうち $${p.a[1]}$ ${w.n}\n${w.ab[1]}：$${p.b[0]}$ ${w.n}のうち $${p.b[1]}$ ${w.n}\n${w.yo}のは、どちら？`;
    }
    case 'stock':
      return `ある店で売れた **${p.g.name}** の数\n${rowsT(p.sz.map((q, i) => `$${fm(q, p.dp)}$ cm：$${p.f[i]}$ ${p.g.n}`))}\n次に、ぜんぶで $${p.m}$ ${p.g.n}仕入れる。\nサイズごとに、何${p.g.n}ずつにするとよい？`;
    case 'rain':
      return `今日と似た天気の日は、\nこれまでに $${p.n}$ 日あった。\nそのうち、雨がふったのは $${p.h}$ 日。\n${p.to === 'mean' ? '今日の **降水確率** を求めて、意味を説明しよう。' : '今日の **降水確率** を求めて、かさを持っていくか決めよう。'}`;
  }
}
const ask = (p: P): Ask => ({ text: airy(askT(p)) });

/** タイトルと共有の文（ただの文字） */
function text(p: P): string {
  const w = (c: Ctx): string => tx(whatOf(c)).replace(/ /g, '');
  const n = (q: Rat): string => tx(nMx(q, true));
  switch (p.k) {
    case 'tbl':
      return `${w(p.D.c)}${p.D.n}${p.D.c.n}分を${p.to === 't' ? '度数分布表' : p.to === 'h' ? 'ヒストグラム' : '度数折れ線'}に`;
    case 'wid':
      return `${w(p.D.c)}${p.D.n}${p.D.c.n}分：階級の幅 ${n(p.A.w)} と ${n(p.B.w)}`;
    case 'graph':
      return `「${tx(p.tp.what).replace(/ /g, '')}」に合うグラフ`;
    case 'raw':
      return `${w(p.D.c)}${p.D.n}${p.D.c.n}分の${{ range: '範囲', mean: '平均値', med: '中央値', mode: '最頻値', all: '代表値と範囲' }[p.q]}`;
    case 'lack':
      return `平均値 ${n(p.m)} から、わからない値を求める`;
    case 'read':
      return `${w(p.T.c)}：${n(p.v)}${p.T.c.u}${{ cls: 'が入る階級', mid: 'が入る階級の階級値', ge: `以上の${p.T.c.n}数`, lt: `未満の${p.T.c.n}数`, pge: '以上の割合', plt: '未満の割合' }[p.q]}`;
    case 'freq':
      return `${w(p.T.c)}の表から${{ mode: '最頻値', mean: '平均値', med: '中央値の階級', rel: '相対度数', cum: '累積度数', crel: '累積相対度数' }[p.q]}`;
    case 'pos':
      return `${w(p.T.c)}：${p.side === 's' ? p.T.c.small : p.T.c.big}ほうから${n(p.n)}${p.by === 'n' ? '番目' : '%'}の階級`;
    case 'rel':
      return p.by === 'all' ? `合計${p.n}${p.c.n}、相対度数${n(p.r)}の階級の度数` : `度数${p.n}、相対度数${n(p.r)}のときの合計`;
    case 'miss':
      return `${p.by === 'sum' ? '合計' : p.by === 'rel' ? '相対度数' : '平均値'}から、わからない度数を求める`;
    case 'two':
      return `${w(p.A.c)}：${p.nm[0]}と${p.nm[1]}の分布をくらべる`;
    case 'say':
      return `「平均値が${n(p.m)}だから…」は正しい？`;
    case 'cmp':
      return `${w(p.A.c)}：AさんとBさんのどちらをえらぶ？`;
    case 'axis':
      return `目もりが${n(p.lo)}から始まる棒グラフ`;
    case 'prob':
      return `${p.n}${p.w.n}のうち${p.h}${p.w.n}：${p.m}${p.w.n}ならおよそ何${p.w.n}？`;
    case 'trial':
      return `${tx(p.w.ev[0]).replace(/\$/g, '')}確率を、くり返しの結果から見つもる`;
    case 'sel':
      return `${p.w.ab[0]}と${p.w.ab[1]}：${p.w.v === 'girl' ? 'どちらの割合が大きい？' : 'どちらが起こりやすい？'}`;
    case 'stock':
      return `${p.g.name}を${p.m}${p.g.n}仕入れるときのサイズの分け方`;
    case 'rain':
      return `似た天気の${p.n}日のうち${p.h}日が雨：降水確率`;
  }
}
function start(p: P): string {
  switch (p.k) {
    case 'tbl':
      return p.to === 't' ? '度数分布表をつくる' : p.to === 'h' ? 'ヒストグラムをかく' : '度数折れ線をかく';
    case 'wid':
      return '階級の幅を変えて、形をくらべる';
    case 'graph':
      return 'データに合うグラフをえらぶ';
    case 'raw':
      return { range: '範囲を求める', mean: '平均値を求める', med: '中央値を求める', mode: '最頻値を求める', all: '範囲と、3つの代表値を求める' }[p.q];
    case 'lack':
      return '平均値から、わからない値を求める';
    case 'read':
      return { cls: '値が入る階級を見つける', mid: '階級値を求める', ge: `あてはまる${p.T.c.n}数を求める`, lt: `あてはまる${p.T.c.n}数を求める`, pge: 'あてはまる割合を求める', plt: 'あてはまる割合を求める' }[p.q];
    case 'freq':
      return { mode: '最頻値を求める', mean: '表から平均値を求める', med: '中央値が入る階級を見つける', rel: '相対度数を求める', cum: '累積度数を求める', crel: '累積相対度数を求める' }[p.q];
    case 'pos':
      return 'その位置のデータが入る階級を見つける';
    case 'rel':
      return p.by === 'all' ? '相対度数から、度数を求める' : '相対度数から、度数の合計を求める';
    case 'miss':
      return 'わからない度数を求める';
    case 'two':
      return '2つの分布を、公平にくらべる';
    case 'say':
      return '言い方が正しいかを、分布で確かめる';
    case 'cmp':
      return '根拠をつけて、どちらかをえらぶ';
    case 'axis':
      return '本当の差を読みとる';
    case 'prob':
      return `起こる${p.w.n}数を予想する`;
    case 'trial':
      return '確率を見つもる';
    case 'sel':
      return p.w.v === 'girl' ? '割合が大きいほうを決める' : '起こりやすいほうを決める';
    case 'stock':
      return 'サイズごとの仕入れる数を決める';
    case 'rain':
      return p.to === 'mean' ? '降水確率を求めて、意味を考える' : '降水確率を求めて、かさを持つか決める';
  }
}
const solve = (p: P): KitSolution => airySol(solveRaw0(p));
function solveRaw0(p: P): KitSolution {
  switch (p.k) {
    case 'tbl':
      return solveTbl(p);
    case 'wid':
      return solveWid(p);
    case 'graph':
      return solveGraph(p);
    case 'raw':
      return solveRaw(p);
    case 'lack':
      return solveLack(p);
    case 'read':
      return solveRead(p);
    case 'freq':
      return solveFreq(p);
    case 'pos':
      return solvePos(p);
    case 'rel':
      return solveRel(p);
    case 'miss':
      return solveMiss(p);
    case 'two':
      return solveTwo(p);
    case 'say':
      return solveSay(p);
    case 'cmp':
      return solveCmp(p);
    case 'axis':
      return solveAxis(p);
    case 'prob':
      return solveProb(p);
    case 'trial':
      return solveTrial(p);
    case 'sel':
      return solveSel(p);
    case 'stock':
      return solveStock(p);
    case 'rain':
      return solveRain(p);
  }
}

/* ================ 入力の型 ================ */

/** 打っている間の図は、解き方の1枚目と同じもの（打った表やグラフが、そのまま見える）。1つずつの値を打つ型では、個数も出す。
 *  型の一覧をひらいている間に画面の大きさが変わると、図の舞台が倍率をまちがえて、図の右がはみ出したままになる。
 *  つぎの図の高さが前とちがえば計算しなおしてくれるので、型が変わるたびに、高さを 1 だけ変える */
let lastKind = '',
  nudge = 0;
const preview = (v: Vals): Scene | null => {
  const p = readP(v),
    s = 'D' in p ? typedFig(p.D) : solve(p).S[0].fig;
  if (v.k !== lastKind) {
    lastKind = v.k;
    nudge = 1 - nudge;
  }
  return s ? { ...s, h: sceneHeight(s, BASE_W) + nudge } : null;
};

const F_DATA: FieldDef = { name: 'データ', keys: [','], ops: '.-', size: 'full' };
const F_FREQ: FieldDef = { name: '度数', keys: [','], ops: '', size: 'full' };
const F_LO: FieldDef = { name: 'はじめの数', ops: '.-', size: 's' };
const F_W: FieldDef = { name: '階級の幅', ops: '.', size: 's' };
const opt = (name: string, items: readonly (readonly [string, string])[]): OptDef => ({ name, items: items.map(([v, t]) => ({ v, t })) });
const COMMA = '「,」で区切って入れる';
/* 欄の文（「回」）は、えらんだものによって変えられないので、ことわりを書いておく */
const NOTE_GIRL = '「生まれた子が女の子」のときは、「回」を「人」とみる';
/** 2人の記録をくらべる問題で、えらべるもの（気温やたまごの重さは、「A さんの記録」にならない） */
const CTX_ME: OptDef = { ...CTX_OPT, items: CTX_OPT.items.filter((x) => x.v !== 'temp' && x.v !== 'egg') };

const G1 = 'データを整理する',
  G2 = '代表値と範囲',
  G3 = '度数分布表を使う',
  G4 = 'くらべる・判断する',
  G5 = '起こりやすさ';

const kinds: Kind[] = [
  {
    k: 'tbl',
    name: '表・グラフをつくる',
    group: G1,
    sub: '度数分布表・ヒストグラム・折れ線',
    form: '{a} のデータ\n{0}\nを、{1} から {2} ごとに区切って、\n{b} にする',
    f: [F_DATA, F_LO, F_W],
    o: [CTX_OPT, opt('つくるもの', [['t', '度数分布表'], ['h', 'ヒストグラム'], ['p', '度数折れ線']])],
    ex: [
      vals('tbl', ['18,25,12,21,30,16,23,20,14,27,22,19', 10, 5], ['ball', 't']),
      vals('tbl', ['12,8,21,15,5,10,17,25,13,9,14', 5, 5], ['min', 'h']),
      vals('tbl', ['7.8,8.1,7.4,8.6,7.9,8.0,7.5,8.3,7.7,9.1', 7, '0.5'], ['run', 'p']),
    ],
    note: `データは、${COMMA}（$40$ 個まで）。いちばん小さい値が、はじめの階級に入るように区切る`,
    preview,
  },
  {
    k: 'wid',
    name: '階級の幅を変える',
    group: G1,
    sub: '幅で、ヒストグラムの形が変わる',
    form: '{a} のデータ\n{0}\nを、{1} から区切る。\n階級の幅を {2} にしたときと、{3} にしたときをくらべる',
    f: [F_DATA, F_LO, { ...F_W, name: '1つめの幅' }, { ...F_W, name: '2つめの幅' }],
    o: [CTX_OPT],
    ex: [vals('wid', ['6,8,12,11,13,10,14,12,18,22,26,28,25,27,31,33,7,16', 0, 10, 5], ['min']), vals('wid', ['45,52,58,55,62,38,51,85,88,82,91,86,73,49,57,80', 20, 20, 10], ['pt']), vals('wid', ['18,22,24,21,23,27,36,38,35,37,31,42,19,24,36', 10, 10, 5], ['grip'])],
    note: `データは、${COMMA}（$40$ 個まで）`,
    preview,
  },
  {
    k: 'graph',
    name: '合うグラフをえらぶ',
    group: G1,
    sub: '質的データと量的データ',
    form: '{a} を調べた結果\n{0}\nを、合うグラフに表す',
    f: [{ name: '調べた結果', keys: [','], ops: '.-', size: 'full' }],
    o: [TOPIC_OPT],
    ex: [vals('graph', ['9,7,5,4,3'], ['food']), vals('graph', ['12,8,21,15,5,10,17,25,13,9,14'], ['min']), vals('graph', ['5.2,6.0,9.4,14.6,19.1,22.3,26.0,27.1,23.5,17.9,12.4,7.6'], ['mtemp']), vals('graph', ['8,6,5,3,2'], ['back'])],
    note: '種類で答えるもの（給食・教科など）は、**種類ごとの人数**。量（時間・長さなど）は、**1つずつの値** を、「,」で区切って入れる',
    preview,
  },
  {
    k: 'raw',
    name: '平均値・中央値など',
    group: G2,
    sub: '範囲・平均値・中央値・最頻値',
    form: '{a} のデータ\n{0}\nの {b} を求める',
    f: [F_DATA],
    o: [CTX_OPT, opt('求めるもの', [['range', '範囲'], ['mean', '平均値'], ['med', '中央値'], ['mode', '最頻値'], ['all', '4つぜんぶ']])],
    ex: [vals('raw', ['7,9,4,8,6,10,5'], ['pt', 'med']), vals('raw', ['18,25,12,21,30,16,23,19'], ['ball', 'mean']), vals('raw', ['3,5,2,3,4,3,24,4,2,5'], ['book', 'all']), vals('raw', ['6,8,7,8,5,9,8,6,7,8'], ['pt', 'mode']), vals('raw', ['7.8,8.1,7.4,8.6,7.9,9.1'], ['run', 'range'])],
    note: `データは、${COMMA}（$3$〜$40$ 個）`,
    preview,
  },
  {
    k: 'lack',
    name: 'わからない値',
    group: G2,
    sub: '平均値から、残りの1つを求める',
    form: '{a} のデータ（わからない所は x）\n{0}\nの平均値が {1} のとき、x を求める',
    f: [
      { ...F_DATA, keys: [',', 'x'] },
      { name: '平均値', ops: '.-', size: 'm' },
    ],
    o: [CTX_OPT],
    ex: [vals('lack', ['7,x,8,6,9', '7.2'], ['pt']), vals('lack', ['18,25,x,21,30,16', 23], ['ball']), vals('lack', ['12,8,21,15,x', '13.4'], ['min'])],
    note: `わからない所に、文字の $x$ を1つ入れる`,
    preview,
  },
  {
    k: 'read',
    name: '階級や人数を読む',
    group: G3,
    sub: '入る階級・階級値・○以上の人数',
    form: '{a} の度数（小さい階級から順に）\n{0}\n{1} から {2} ごとの階級で、\n{3} {b} を求める',
    f: [F_FREQ, F_LO, F_W, { name: '調べる値', ops: '.-', size: 's' }],
    o: [CTX_OPT, opt('求めるもの', [['cls', 'が入る階級'], ['mid', 'が入る階級の階級値'], ['ge', '以上の人数'], ['lt', '未満の人数'], ['pge', '以上の割合'], ['plt', '未満の割合']])],
    ex: [vals('read', ['3,6,9,5,2', 10, 5, 20], ['ball', 'cls']), vals('read', ['3,6,9,5,2', 10, 5, 25], ['ball', 'ge']), vals('read', ['4,7,8,6,3,2', 0, 5, 15], ['min', 'lt']), vals('read', ['2,5,8,3,2', 50, 10, 74], ['pt', 'mid']), vals('read', ['2,7,10,4,2', 15, 5, 25], ['grip', 'plt'])],
    note: `度数は、${COMMA}。データの無い階級は $0$`,
    preview,
  },
  {
    k: 'freq',
    name: '表から求める',
    group: G3,
    sub: '最頻値・平均値・相対度数・累積度数',
    form: '{a} の度数（小さい階級から順に）\n{0}\n{1} から {2} ごとの階級で、\n{b} を求める',
    f: [F_FREQ, F_LO, F_W],
    o: [CTX_OPT, opt('求めるもの', [['mode', '最頻値'], ['mean', '平均値'], ['med', '中央値の階級'], ['rel', '相対度数'], ['cum', '累積度数'], ['crel', '累積相対度数']])],
    ex: [vals('freq', ['2,5,8,4,1', 10, 5], ['ball', 'mean']), vals('freq', ['4,7,8,6,3,2', 0, 5], ['min', 'mode']), vals('freq', ['3,6,9,5,2', 15, 5], ['grip', 'rel']), vals('freq', ['1,4,9,7,3,1', '6.5', '0.5'], ['run', 'cum']), vals('freq', ['2,5,8,3,2', 50, 10], ['pt', 'crel']), vals('freq', ['4,7,8,6,3,2', 0, 5], ['min', 'med'])],
    note: `度数は、${COMMA}。データの無い階級は $0$`,
    preview,
  },
  {
    k: 'pos',
    name: '何番目・何%の位置',
    group: G3,
    sub: '小さいほうから○番目が入る階級',
    form: '{a} の度数（小さい階級から順に）\n{0}\n{1} から {2} ごとの階級で、\n{b} から {3} {c} が入る階級を求める',
    f: [F_FREQ, F_LO, F_W, { name: '何番目か', ops: '.', size: 's' }],
    o: [CTX_OPT, opt('どちらから', [['s', '小さいほう'], ['l', '大きいほう']]), opt('数え方', [['n', '番目'], ['p', '%の所']])],
    ex: [vals('pos', ['2,5,8,4,1', 10, 5, 12], ['ball', 's', 'n']), vals('pos', ['3,6,9,5,2', 15, 5, 40], ['grip', 's', 'p']), vals('pos', ['4,7,8,6,3,2', 0, 5, 8], ['min', 'l', 'n'])],
    note: `度数は、${COMMA}。データの無い階級は $0$`,
    preview,
  },
  {
    k: 'miss',
    name: 'わからない度数',
    group: G3,
    sub: '合計・相対度数・平均値から求める',
    form: '{a} の度数（わからない所は x）\n{0}\n{1} から {2} ごとの階級で、\n{b} が {3} のとき、x を求める',
    f: [{ ...F_FREQ, keys: [',', 'x'] }, F_LO, F_W, { name: 'わかっている数', ops: '.-', size: 'm' }],
    o: [CTX_OPT, opt('わかっているもの', [['sum', '度数の合計'], ['rel', 'x の相対度数'], ['mean', '平均値']])],
    ex: [vals('miss', ['3,6,x,5,2', 10, 5, 25], ['ball', 'sum']), vals('miss', ['2,5,x,3,2', 50, 10, '0.4'], ['pt', 'rel']), vals('miss', ['2,x,8,4,1', 10, 5, '21.75'], ['ball', 'mean'])],
    note: `わからない所に、文字の $x$ を1つ入れる`,
    preview,
  },
  {
    k: 'rel',
    name: '相対度数と人数',
    group: G3,
    sub: '相対度数から、度数や合計を求める',
    form: '{a} の表で、\n{b} が {0}\nある階級の相対度数が {1} のとき、\nわからないほうの数を求める',
    f: [
      { name: '人数', ops: '', size: 'm' },
      { name: '相対度数', ops: '.', size: 'm' },
    ],
    o: [CTX_OPT, opt('わかっているほう', [['all', '度数の合計'], ['one', 'その階級の度数']])],
    ex: [vals('rel', [40, '0.35'], ['ball', 'all']), vals('rel', [12, '0.15'], ['min', 'one']), vals('rel', [250, '0.28'], ['grip', 'all'])],
    preview,
  },
  {
    k: 'two',
    name: '2つの分布をくらべる',
    group: G4,
    sub: '人数がちがう2つを、相対度数で',
    form: '{a} を、{b} で調べた\n1つめの度数（小さい階級から順に）\n{0}\n2つめの度数\n{1}\n{2} から {3} ごとの階級',
    f: [{ ...F_FREQ, name: '1つめの度数' }, { ...F_FREQ, name: '2つめの度数' }, F_LO, F_W],
    o: [CTX_OPT, opt('2つの名前', Object.entries(PAIRS).map(([k, [a, b]]) => [k, `${a}と${b}`] as const))],
    ex: [vals('two', ['3,8,6,2,1', '4,8,15,14,9', 10, 5], ['ball', 'kumi']), vals('two', ['6,10,12,8,4', '1,3,6,7,3', 15, 5], ['grip', 'nen']), vals('two', ['2,4,8,4,2', '10,8,12,10,10', 40, 10], ['pt', 'ab'])],
    note: '2つの表は、階級の数をそろえる。データの無い階級は $0$',
    preview,
  },
  {
    k: 'say',
    name: 'その言い方は正しい？',
    group: G4,
    sub: '平均値だけで判断してよいか',
    form: '{a} の度数（小さい階級から順に）\n{0}\n{1} から {2} ごとの階級で、\n平均値が {3} のとき、\n{b} は正しい？',
    f: [F_FREQ, F_LO, F_W, { name: '平均値', ops: '.-', size: 's' }],
    o: [CTX_OPT, opt('言い方', [['near', '「平均値くらいがいちばん多い」'], ['half', '「平均値以上がちょうど半分」'], ['upper', '「平均値より上なら上位半分」']])],
    ex: [vals('say', ['9,8,4,3,2,2', 0, 5, '11.3'], ['min', 'near']), vals('say', ['9,8,4,3,2,2', 0, 5, '11.3'], ['min', 'half']), vals('say', ['3,4,5,5,10,9', 40, 10, '76.7'], ['pt', 'upper'])],
    note: `度数は、${COMMA}。平均値は、もとのデータから求めたもの`,
    preview,
  },
  {
    k: 'cmp',
    name: 'どちらをえらぶ？',
    group: G4,
    sub: '平均値・中央値・範囲を根拠に',
    form: '{a} の、2人の記録\nA さん\n{0}\nB さん\n{1}\n値が {b} ほうがよいとき、どちらをえらぶ？',
    f: [
      { ...F_DATA, name: 'A さんの記録' },
      { ...F_DATA, name: 'B さんの記録' },
    ],
    o: [CTX_ME, opt('よいほう', [['big', '大きい'], ['small', '小さい']])],
    ex: [vals('cmp', ['24,31,18,27,30', '25,27,26,24,28'], ['ball', 'big']), vals('cmp', ['7.6,8.3,7.5,8.1,7.5', '7.8,7.9,7.7,7.8,7.8'], ['run', 'small']), vals('cmp', ['190,212,186,205,197', '198,201,196,199,196'], ['jump', 'big'])],
    note: `記録は、${COMMA}（$3$〜$25$ 個）`,
    preview,
  },
  {
    k: 'axis',
    name: 'グラフの目もり',
    group: G4,
    sub: '差が大きく見えるグラフを見ぬく',
    form: '棒グラフの値（順に）\n{0}\nたての目もりが {1} から始まっているとき、\n本当の差を読みとる',
    f: [
      { name: '値', keys: [','], ops: '.', size: 'full' },
      { name: '目もりのはじまり', ops: '.', size: 'm' },
    ],
    ex: [vals('axis', ['412,418,425,430', 400]), vals('axis', ['205,214', 200]), vals('axis', ['36,40,45', 0])],
    note: `値は、${COMMA}（$6$ つまで）`,
    preview,
  },
  {
    k: 'prob',
    name: '起こる回数を予想',
    group: G5,
    sub: '相対度数を、確率の目安にする',
    form: '起こること：{a}\n{0} 回ためしたら、\n{1} 回起こった。\n{2} 回ためすと、およそ何回起こる？',
    f: [
      { name: 'ためした回数', ops: '', size: 'm' },
      { name: '起こった回数', ops: '', size: 'm' },
      { name: '予想する回数', ops: '', size: 'm' },
    ],
    o: [TOSS_OPT],
    ex: [vals('prob', [200, 82, 500], ['cap']), vals('prob', [50, 32, 80], ['shot']), vals('prob', [300, 51, 600], ['dice'])],
    note: NOTE_GIRL,
    preview,
  },
  {
    k: 'trial',
    name: '回数をふやしていく',
    group: G5,
    sub: '相対度数が、近づく値を読む',
    form: '起こること：{a}\nくり返しためした回数（そこまでの合計）\n{0}\n起こった回数（そこまでの合計）\n{1}',
    f: [
      { name: 'ためした回数', keys: [','], ops: '', size: 'full' },
      { name: '起こった回数', keys: [','], ops: '', size: 'full' },
    ],
    o: [TOSS_OPT],
    ex: [vals('trial', ['50,100,200,500,1000', '27,45,86,208,411'], ['cap']), vals('trial', ['20,50,100,200,400', '15,31,63,124,250'], ['pin']), vals('trial', ['100,300,600,1200', '21,46,103,199'], ['dice'])],
    note: `どちらも、とちゅうまでの **合計** を、${COMMA}`,
    preview,
  },
  {
    k: 'sel',
    name: 'どちらが起こりやすい',
    group: G5,
    sub: '回数がちがう2つを、割合で',
    form: '起こること：{a}\nA：{0} 回中 {1} 回\nB：{2} 回中 {3} 回\n起こりやすいのは、どちら？',
    f: [
      { name: 'A のためした回数', ops: '', size: 'm' },
      { name: 'A の起こった回数', ops: '', size: 'm' },
      { name: 'B のためした回数', ops: '', size: 'm' },
      { name: 'B の起こった回数', ops: '', size: 'm' },
    ],
    o: [TOSS_OPT],
    ex: [vals('sel', [80, 36, 50, 27], ['cap']), vals('sel', [40, 26, 25, 18], ['shot']), vals('sel', [500, 243, 800, 392], ['girl'])],
    note: NOTE_GIRL,
    preview,
  },
  {
    k: 'stock',
    name: '仕入れる数の予想',
    group: G5,
    sub: '売れた割合から、次の数を決める',
    form: '{a} の売れた数（小さいサイズから順に）\n{0}\nいちばん小さいサイズは {1} cm で、{2} cm きざみ。\n次に {3} 仕入れるときの、サイズごとの数は？',
    f: [
      { name: '売れた数', keys: [','], ops: '', size: 'full' },
      { name: 'いちばん小さいサイズ', ops: '.', size: 's' },
      { name: 'サイズのきざみ', ops: '.', size: 's' },
      { name: '仕入れる数', ops: '', size: 'm' },
    ],
    o: [WARE_OPT],
    ex: [vals('stock', ['6,14,24,20,11,5', 23, '0.5', 200], ['shoe']), vals('stock', ['4,10,16,14,6', '22.5', '0.5', 150], ['uwa']), vals('stock', ['5,12,17,6', 54, 2, 100], ['hat'])],
    note: `売れた数は、${COMMA}`,
    preview,
  },
  {
    k: 'rain',
    name: '降水確率',
    group: G5,
    sub: '似た天気の日の記録から考える',
    form: '今日と似た天気の日は、これまでに {0} 日。\nそのうち、雨がふった日は {1} 日。\n降水確率を求めて、{a}',
    f: [
      { name: '似た天気の日の数', ops: '', size: 'm' },
      { name: '雨がふった日の数', ops: '', size: 'm' },
    ],
    o: [opt('考えること', [['mean', '意味を考える'], ['bag', 'かさを持つか決める']])],
    ex: [vals('rain', [50, 30], ['mean']), vals('rain', [40, 12], ['bag']), vals('rain', [120, 101], ['bag'])],
    preview,
  },
];

export const theme: Theme<P> = { id: 'data', kinds: kinds.map((k) => (k.note ? { ...k, note: airy(k.note) } : k)), make, read: readP, text, ask, start, solve, points };
