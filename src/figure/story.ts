/* 文章題の図の部品。帯（テープ・線分図）、道と歩く人、池のまわり、食塩水、1人分ずつ配る図、順に開く表、数の流れ。
 * 方程式の文章題・比例式・連立方程式の文章題・二次方程式の文章題・比例や一次関数の利用で使う。画面には依存しない。
 *
 * ■ 紙と、かたまり
 *   chart.ts と同じ「紙」の上に置く（幅 PW = 327、左上が (0, 0)、下へ y がふえる。1 が画面の 1px）。
 *   どの部品も、かたまり Block（部品の els と、下の端の位置 h）を返す。sheet で上から順に積むと、1枚の図（Scene）になる。
 *       sheet('りんごとみかんの個数と代金の図', [
 *         (y) => bars('t', [{ parts: [{ n: 4, v: 'りんご x個' }, { n: 6, v: 'みかん', pen: 'c' }], up: [{ of: [0, 1], v: '合わせて 10個' }] }], { y }),
 *         (y) => T.at(2, { y }),
 *       ])
 *   同じ id のものは、次の図へなめらかに動く。だから、手のたびに「このあと、こう見える」だけを書けばよい。
 *   手のたびに図の高さが変わると、下の式のカードが上下して読みにくい。sheet(…, { min: 180 }) で高さの下限をそろえられる。
 *   文字は、ぜんぶ数式の記法で書く。単位の英字は '…' で囲む（"300 'm'"）。囲まないと、文字式の m（斜体）になる。
 *   文字の幅は wOf(文字, 大きさ) で見積もれる。ただし、少しのずれはある。右や左の端にそろえるときは、見積もって真ん中を計算するより、
 *   txt の anchor: 'r'（右そろえ）・'l'（左そろえ）を使うほうが、はみ出さない。
 *
 * ■ 帯（bars）… 量の大きさを、帯の長さで表す。テープ図・線分図
 *       bars('t', [
 *         { name: '兄', parts: [{ n: 3000, v: '3000円' }, { n: 1200, v: '200x円', pen: 'a' }], up: [], down: [{ of: [0, 1], v: '兄の貯金' }] },
 *         { name: '妹', parts: [{ n: 1200, v: '1200円' }, { n: 3000, v: '500x円', pen: 'a' }] },
 *       ], { y })
 *     ・n は長さの割合（同じ図の中では、どの段も同じ縮尺）。n: 0 は見えない部品になり、次の図で n をふやすと「のびて出てくる」。
 *     ・up / down は、部分 of[0]〜of[1] にかぶせる波かっこ。[] と書くと、あとで出す場所だけあけておく（図の高さが変わらない）。
 *     ・cut: 5 で、その部分を5つに等しく区切る。dash: true で点線の部分（足りない分・なくなった分）。
 *     ・skip: 5 で、段の始まりを5だけ右へずらす。max を書くと、紙の幅いっぱいが、その長さになる（手のたびに縮尺が変わらない）。
 *     ・せまくて文字が入らない部分は、文字を小さくし、それでも入らなければ帯の下に出す。とても短い部分も、見えるだけの幅をとる。
 *     ・あとの手で波かっこの文字に分数が入るときは、はじめから tall: true にしておく（図の高さが変わらない）。
 *     ・返り値の X(i, 段) は、部分 i の左の端の位置（px）。i = 部分の数 なら、右の端。top(段) は、帯の上の端。
 *   波かっこだけを使いたいときは brace('id', 左, 右, y, 文字, { down: true })。ほかの線が文字の所を通るときは box: true（文字のうしろをぬる）。
 *
 * ■ 順に開く表（StepTable）… ますに順に式が入る。次に入るますには「？」を出す
 *       const T = new StepTable('w', [
 *         ['',        'りんご',            'みかん',                 '合計'],
 *         ['個数',    { v: 'x', at: 1 },   { v: '10-x', at: 2 },     '10'],
 *         ['代金',    { v: '120x', at: 3 }, { v: '80(10-x)', at: 3 }, '960'],
 *       ], { head: 'both' });
 *       T.at(0) … はじめから分かっているますだけ（at を書かないます）。T.at(1) … x が入り（青くぬる）、次の「10−x」のますに「？」。
 *       T.at(3, { set: { '1-1': '4' } }) … 1行1列のますだけ、べつの中身にする（答えの数を入れて確かめるとき）
 *       T.at(3, { hot: ['2-1', '2-2', '2-3'], signs: { row: 2, v: ['+', '='] } }) … 「代金」の行を目立たせて、ますの境目に ＋ と ＝ をのせる
 *         （表の横の1行が、そのまま方程式に見える。方程式をつくる手で使う）
 *     ・列の幅と行の高さは、ぜんぶ開いたときに合わせて先に決めるので、開いていくとちゅうで動かない。分数が入る表は、行が高くなる。
 *     ・ふつうの表でよければ、chart.ts の table を使う。
 *
 * ■ 道（Road）と、歩く人（walker）… 道のりの図。人・自転車・車が動く
 *       const R = new Road('r', { len: 900, lanes: 2, places: [{ name: '家', icon: 'house' }, { name: '駅', icon: 'bldg' }], y: 0 });
 *       sheet('…', [() => R.block([
 *         ...R.path('p1', 0, 300, 0, "300 'm'", { pen: 'c' }),       // レーン0 の、0m〜300m に色のついた線と、その下の文字
 *         ...R.walk('b', 300, 0, { name: '弟', pen: 'c' }),            // レーン0 の 300m の所に人
 *         ...R.walk('a', 0, 1, { name: '兄', pen: 'd', by: 'bike' }),
 *       ])])
 *     ・レーンは上から 0, 1。追いつく問題は、2人を別のレーンにすると、進んだ道のりを見くらべられる。出会う問題は1つのレーンでよい。
 *     ・by は 'walk'（省くとこれ）・'bike'・'car'・'train'。dir: -1 で左向き。歩く人は、進むと足が動く。
 *       はばの広い乗り物は、道のはしでは、少し内がわに止まる（家や駅の絵に重ならないように）。
 *     ・places に { name: '橋', at: 500 } のように at を書くと、とちゅうの場所になる（絵は道の上に出る。その分、図が高くなる）。
 *     ・道のり → px は R.X(m)、レーンの地面の高さは R.Y(レーン)。道の下に矢印や波かっこを足すときに使う。
 *     ・同じ時間に同時に動かすときは、位置だけを変えた次の図を書けばよい（まっすぐ動く）。
 *       速さのちがいや、出発のずれを正しく見せたいときは tween: (t) => 時刻 t の図 を書く。最後の形は、その手の fig と同じにする。
 *
 * ■ 池のまわり（Pond）
 *       const P = new Pond('p', { cx: 90, cy: 80, r: 56 });
 *       [...P.base(), ...P.path('a', 0, 0.6, { pen: 'c' }), ...P.token('A', 0.6, 'A', { pen: 'c' })]
 *     ・進んだ量は「何周ぶんか」で書く。正が時計まわり、負が反時計まわり。0 はいちばん上（スタート）。
 *     ・まわる動きは tween で書く（位置をまっすぐ動かすと、池の上を通ってしまう）。
 *     ・池の名前は base({ name: "1周\n1200 'm'" }) のように、\n で2行にできる。2人の線は、path の r（半径）を変えて、内がわと外がわに分ける。
 *
 * ■ 食塩水（beaker・saltBar）
 *       beaker('a', { x: 20, y: 20, level: 0.6, dark: shade(8), inside: '8%', above: "300 'g'" })     濃いほど、水の色がこくなる（shade に百分率を渡す）
 *       saltBar('sa', 60, 120, 24 / 40, "食塩 24 'g'")       食塩の量を、帯の長さで（まん中 x、上の端 y、長さの割合 0〜1、文字）
 *     ・水を加える・蒸発させる・まぜるは、level（水の高さ）と dark を変えた次の図を書くだけで、水の高さと色がなめらかに変わる。
 *     ・水そうの図にも使える（dark を同じにして、level だけを変える）。cups の flow で、水を入れる・ぬくの矢印がつく。
 *   cups … 入れものを横にならべ、下に食塩の帯をそろえる。「まぜる」「水を加える」の問題は、これだけで1枚の図になる
 *       cups('s', [
 *         { conc: 5, weight: "x 'g'", level: 0.4, salt: { k: 0.25, v: "[5/100]x" } },
 *         { conc: 10, weight: "(500-x) 'g'", level: 0.6, salt: { k: 0.75, v: '[10/100](500-x)' } },
 *         { conc: 8, weight: "500 'g'", level: 1, salt: { k: 1, v: "40 'g'" } },
 *       ], { y, ops: ['+', '→'], saltOps: ['+', '='] })
 *     ・ops は入れものの間の記号、saltOps は食塩の帯の間の記号（方程式をつくる手で出す）。
 *     ・salt.k は帯の長さの割合（いちばん長いものを 1）。split: [0.4, 0.6] と書くと、2色に分かれた帯になる（まぜた後の食塩の内わけ）。
 *       salt.ids で部品に名前をつけて、次の図で別の入れものの同じ名前にすると、食塩の帯がそこへ動いていく（「まぜる」が目で分かる）。
 *     ・flow: { dir: 'in', v: "毎分3 'L'" } で、水が入る矢印（'out' は、底から出ていく矢印）。'in' は入れものの上に出るので、weight とは重なる。
 *     ・食塩の文字が、手のとちゅうで分数に変わるときは、はじめから tall: true にする（図の高さが変わらない）。
 *
 * ■ 過不足の図（deal）… 1人に a 個ずつ配る・c 個ずつ配るを、上下にならべる
 *       deal('d', [{ each: 4, over: 6 }, { each: 5, over: -3 }], { y, need: ['4x個', '5x個'], total: '全部の個数' })
 *     ・箱が1人分、丸が1個。余りは箱の外のだいだい、足りない分は赤い白ぬきの丸。全部の個数の所に、上下を通るたての点線が引かれる。
 *     ・人数が分かるまでは、とちゅうを「…」にする。people: 9 と書くと、ほんとうの人数の箱がならぶ（多すぎて入らないときは「…」のまま）。
 *     ・数が大きくて丸がかけないときは、自動で、箱に数字を書き、余り・不足は帯にする（長さで大小をくらべる）。
 *     ・数え方は unit: '枚'。hot: 'over' | 'need' | 'total' で、余りと不足・配る個数・全部の個数の、どれかを目立たせる。
 *
 * ■ 数の流れ（chain）…「ある数の3倍に5をたす」を、左から右へ、箱と矢印で
 *       chain('n', [{ v: 'x' }, { v: '3x' }, { v: '3x+5' }], ['×3', '+5'], { y })
 *     ・v: null の箱は、点線の「？」になる。2つの流れを上下にならべると、「同じ数になる」（＝）が見える。
 *     ・返り値の box(i) は、箱 i の [左, 上, 幅, 高さ]。
 *
 * ■ できないこと
 *   ・人の顔・服のような、くわしい絵。坂道、曲がった道、川の流れ（道はまっすぐだけ）。
 *   ・池のまわりを4周以上まわる線（3周分まで）。入れものが4つ以上ならぶ食塩水（せまくて、文字が入らない）。
 *   ・グラフ（graph.ts・funcfig.ts を使う）、数直線（numline.ts）、図形の長さの記号（scene.ts の dim）。 */
import { mHeight, mWidth, mx } from '../math/m.ts';
import { PW, at, boxAt, paper, table, type Cell, type TableOpt } from './chart.ts';
import { arc, circ, curve, dotp, poly, seg, txt, type El, type P2, type Pen, type Scene, type TxtEl } from './scene.ts';

export { PW, at, boxAt };

/** 図のひとかたまり。h は、いちばん下の端の位置（px。y から数えた高さではなく、紙の上の位置） */
export interface Block {
  els: El[];
  h: number;
}
/** かたまりを上から順に積んで、1枚の図にする。min を書くと、紙の高さがそれより低くならない（手のたびに図の高さが変わるのを防ぐ） */
export function sheet(alt: string, blocks: readonly ((y: number) => Block)[], o: { gap?: number; min?: number } = {}): Scene {
  let y = 0;
  const els: El[] = [];
  blocks.forEach((f, i) => {
    const b = f(i ? y + (o.gap ?? 8) : 0);
    els.push(...b.els);
    y = b.h;
  });
  return paper(els, Math.round(Math.max(y, o.min ?? 0)), alt);
}

/** 記法の文字の幅・高さ（px）。ますや右の端に合わせるときに、はみ出さないよう、かっこの分を少し足す */
export const wOf = (v: string, size: number): number => (mWidth(mx(v)) + 0.08 * (v.match(/[()]/g)?.length ?? 0)) * size;
const hOf = (v: string, size: number): number => mHeight(mx(v)) * size * 1.2;
/** 幅 w の文字が、紙からはみ出さない所まで寄せる */
const inX = (x: number, w: number): number => Math.min(PW - w / 2, Math.max(w / 2, x));
/** 幅 max に入る大きさ（least より小さくはしない） */
const fit = (v: string, size: number, max: number, least: number): number => {
  const w = wOf(v, size);
  return w <= max ? size : Math.max(least, (size * max) / w);
};

/* ---- 波かっこ ---- */

export interface BraceOpt {
  /** 下にふくらむ（省くと上） */
  down?: boolean;
  pen?: Pen;
  size?: number;
  hot?: boolean;
  bold?: boolean;
  /** 文字のうしろを、ぬりつぶす（ほかの線が、文字の所を通るとき） */
  box?: boolean;
}
/** 左 x0 から右 x1 までの量を示す、波かっこと文字。y は、はしの高さ。id は線、文字は id-t */
export function brace(id: string, x0: number, x1: number, y: number, v: string = '', o: BraceOpt = {}): El[] {
  const s = o.down ? 1 : -1,
    h = 8,
    a = Math.min(x0, x1) + 1,
    b = Math.max(x0, x1) - 1,
    c = (a + b) / 2,
    r = Math.max(0.5, Math.min(5, (b - a) / 4)),
    size = o.size ?? 13.5;
  const N = 5;
  const ps: P2[] = [];
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * (Math.PI / 2);
    ps.push(at(a + r - r * Math.cos(t), y + (s * h * Math.sin(t)) / 2));
  }
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * (Math.PI / 2);
    ps.push(at(c - r + r * Math.sin(t), y + (s * h) / 2 + (s * h * (1 - Math.cos(t))) / 2));
  }
  /* 右半分は、左半分をうつしたもの */
  const right = ps
    .slice(0, -1)
    .reverse()
    .map((p): P2 => [2 * c - p[0], p[1]]);
  const pen = o.pen ?? 'g';
  const els: El[] = [curve(id, [...ps, ...right], { pen, w: 1.7, enter: 'draw', ...(o.hot ? { hot: true } : {}) })];
  if (v) els.push(txt(`${id}-t`, at(inX(c, wOf(v, size)), y + s * (h + 2 + hOf(v, size) / 2)), v, { size, ...(o.pen ? { pen: o.pen } : {}), ...(o.box ? { box: true } : {}), ...(o.bold || o.hot ? { bold: true } : {}) }));
  return els;
}

/* ---- 帯 ---- */

export interface BarPart {
  /** 長さの割合。0 なら、見えない部品（あとでのばすときのために置いておく） */
  n: number;
  v?: string;
  pen?: Pen;
  /** 塗りのこさ（省くと 0.2） */
  fill?: number;
  /** 点線の部分（足りない分・なくなった分） */
  dash?: boolean;
  /** この数に、等しく区切る */
  cut?: number;
  hot?: boolean;
  o?: number;
  /** 部品の id（省くと 0, 1, 2…）。別の段へ動かすときや、順番が変わるときに、同じ名前にする */
  id?: string;
}
export interface BarSpan {
  /** 部分の番号。[0, 1] なら、0番目と1番目をあわせた長さ */
  of: readonly [number, number];
  v: string;
  pen?: Pen;
  hot?: boolean;
  id?: string;
}
export interface BarRow {
  /** 左に書く名前 */
  name?: string;
  pen?: Pen;
  parts: readonly BarPart[];
  up?: readonly BarSpan[];
  down?: readonly BarSpan[];
  /** 左をこの長さだけあけて始める */
  skip?: number;
}
export interface BarsOpt {
  y?: number;
  /** 紙の幅いっぱいが、どれだけの長さにあたるか（省くと、いちばん長い段） */
  max?: number;
  /** 帯の太さ（省くと 28） */
  h?: number;
  /** 段と段のあいだ */
  gap?: number;
  size?: number;
  /** 名前の列の幅 */
  nameW?: number;
  /** あとの手で、波かっこの文字に分数が入るとき true（はじめから、場所を高くとる。図の高さが変わらない） */
  tall?: boolean;
}
/** 横にならぶ文字が重なるときに、右へ・左へ少しずつはなす（せまい部分がとなりあう、波かっこの文字など） */
function apart(els: readonly El[]): El[] {
  const t = els.map((e, i) => ({ e, i })).filter((q): q is { e: TxtEl; i: number } => q.e.k === 'txt');
  if (t.length < 2) return [...els];
  t.sort((a, b) => a.e.p[0] - b.e.p[0]);
  const w = t.map(({ e }) => wOf(e.v, e.size ?? 15)),
    x = t.map(({ e }) => e.p[0]);
  const gap = (i: number): number => (w[i - 1] + w[i]) / 2 + 6;
  for (let i = 1; i < t.length; i++) x[i] = Math.max(x[i], x[i - 1] + gap(i));
  for (let i = t.length - 1; i >= 0; i--) x[i] = Math.min(x[i], i < t.length - 1 ? x[i + 1] - gap(i + 1) : Math.max(PW - w[i] / 2, t[i].e.p[0]));
  const out = [...els];
  t.forEach(({ e, i }, j) => (out[i] = { ...e, p: [x[j], e.p[1]] }));
  return out;
}
export interface Bars extends Block {
  /** 部分 i の左の端（i = 部分の数 なら右の端） */
  X(i: number, row?: number): number;
  /** 段の、帯の上の端 */
  top(row: number): number;
}
export function bars(id: string, rows: readonly BarRow[], o: BarsOpt = {}): Bars {
  const h = o.h ?? 28,
    gap = o.gap ?? 8,
    size = o.size ?? 14;
  /* 波かっこと文字の場所。文字に分数があれば、高くとる */
  const room = (list: readonly BarSpan[]): number => Math.max(o.tall ? 44 : 27, ...list.map((b) => (hOf(b.v, 13.5) > 13.5 * 1.7 ? 13 + hOf(b.v, 13.5) : 0)));
  const nameW = o.nameW ?? Math.max(0, ...rows.map((r) => (r.name ? wOf(r.name, 13.5) + 9 : 0)));
  const W = PW - nameW - 2;
  const sum = (r: BarRow): number => (r.skip ?? 0) + r.parts.reduce((s, p) => s + p.n, 0);
  const max = o.max ?? Math.max(1e-9, ...rows.map(sum));
  const els: El[] = [];
  const xs: number[][] = [],
    tops: number[] = [];
  let y = o.y ?? 0;
  rows.forEach((r, ri) => {
    const rid = `${id}-${ri}`;
    if (r.up) y += room(r.up);
    tops.push(y);
    /* 短すぎる部分も、見えるだけの幅をとる。ふえた分は、いちばん長い部分からもらう（段の長さは変えない） */
    const w = r.parts.map((p) => (p.n > 0 ? Math.max(11, (p.n / max) * W) : 0));
    const over = w.reduce((a, b) => a + b, 0) - ((sum(r) - (r.skip ?? 0)) / max) * W;
    if (over > 0.01) {
      const k = w.indexOf(Math.max(...w));
      w[k] = Math.max(11, w[k] - over);
    }
    const X = [nameW + 1 + ((r.skip ?? 0) / max) * W];
    w.forEach((v) => X.push(X[X.length - 1] + v));
    xs.push(X);
    if (r.name) els.push(txt(`${rid}-name`, at(0, y + h / 2), r.name, { size: fit(r.name, 13.5, nameW - 4, 10), anchor: 'l', bold: true, enter: 'none', ...(r.pen ? { pen: r.pen } : {}) }));
    let outs: { id: string; x: number; w: number; v: string; pen?: Pen; hot?: boolean }[] = [];
    r.parts.forEach((p, i) => {
      const pid = p.id ? `${id}-${p.id}` : `${rid}-${i}`;
      const pen = p.pen ?? 'a';
      els.push(boxAt(pid, X[i], y, w[i], h, { pen, fill: p.fill ?? (p.dash ? 0.06 : 0.2), w: 1.8, ...(p.dash ? { dash: true } : {}), ...(p.n > 0 ? (p.o !== undefined ? { o: p.o } : {}) : { o: 0 }), ...(p.hot ? { hot: true } : {}) }));
      for (let k = 1; k < (p.cut ?? 1) && w[i] / p.cut! > 2.4; k++) {
        const cx = X[i] + (w[i] * k) / p.cut!;
        /* 文字があるときは、文字の上を通らないように、上と下の端だけに区切りの線を出す */
        if (p.v) els.push(seg(`${pid}-c${k}`, at(cx, y + 1), at(cx, y + h * 0.22), { pen, w: 1.3, o: 0.75, enter: 'fade' }), seg(`${pid}-e${k}`, at(cx, y + h * 0.78), at(cx, y + h - 1), { pen, w: 1.3, o: 0.75, enter: 'fade' }));
        else els.push(seg(`${pid}-c${k}`, at(cx, y + 2), at(cx, y + h - 2), { pen, w: 1.2, o: 0.65, enter: 'fade' }));
      }
      if (!p.v || p.n <= 0) return;
      const need = wOf(p.v, size),
        tall = hOf(p.v, size) > h + 2;
      const s = tall ? Math.min(size, (size * (h + 2)) / hOf(p.v, size)) : size;
      /* 帯のふちに文字がつかないように、左右に4ずつあける */
      if (need * (s / size) <= w[i] - 8) els.push(txt(`${pid}-t`, at(X[i] + w[i] / 2, y + h / 2), p.v, { size: s, ...(p.o !== undefined ? { o: p.o } : {}), ...(p.hot ? { bold: true } : {}) }));
      else {
        const f = fit(p.v, s, w[i] - 8, 0);
        if (f >= 10.5) els.push(txt(`${pid}-t`, at(X[i] + w[i] / 2, y + h / 2), p.v, { size: f }));
        else outs.push({ id: `${pid}-t`, x: X[i] + w[i] / 2, w: wOf(p.v, 12.5), v: p.v, pen, ...(p.hot ? { hot: true } : {}) });
      }
    });
    y += h;
    if (outs.length) {
      /* 多すぎて1列にならばないときは、となりと同じ文字を省く（「25、25、25…」は、1つ書けば分かる） */
      if (outs.reduce((a, q) => a + q.w + 7, -7) > PW) outs = outs.filter((q, i) => !i || q.v !== outs[i - 1].v);
      /* 入らなかった文字は、帯の下にならべる。となりと重ならないように、左から順にずらす */
      outs.forEach((q, i) => (q.x = Math.max(inX(q.x, q.w), i ? outs[i - 1].x + (outs[i - 1].w + q.w) / 2 + 7 : 0)));
      for (let i = outs.length - 1, lim = PW; i >= 0; i--) {
        outs[i].x = Math.min(outs[i].x, lim - outs[i].w / 2);
        lim = outs[i].x - outs[i].w / 2 - 7;
      }
      const dy = Math.max(...outs.map((q) => hOf(q.v, 12.5))) / 2 + 3;
      outs.forEach((q) => els.push(txt(q.id, at(q.x, y + dy), q.v, { size: 12.5, pen: q.pen, box: true, ...(q.hot ? { bold: true } : {}) })));
      y += dy * 2 - 2;
    }
    for (const [list, down] of [
      [r.up, false],
      [r.down, true],
    ] as const)
      if (list) els.push(...apart(list.flatMap((b, i) => brace(`${rid}-${down ? 'd' : 'u'}${b.id ?? i}`, X[b.of[0]], X[b.of[1] + 1], down ? y + 3 : tops[ri] - 3, b.v, { down, ...(b.pen ? { pen: b.pen } : {}), ...(b.hot ? { hot: true } : {}) }))));
    if (r.down) y += room(r.down);
    if (ri < rows.length - 1) y += gap;
  });
  return { els, h: y, X: (i, row = 0) => xs[row][i], top: (row) => tops[row] };
}

/* ---- 順に開く表 ---- */

export interface StepCell extends Cell {
  /** 何番目に開くます か（1, 2, 3…）。省くと、はじめから見えている */
  at?: number;
}
export class StepTable {
  readonly id: string;
  readonly o: TableOpt;
  private readonly rows: (StepCell | null)[][];
  private readonly cols: number[];
  constructor(id: string, rows: readonly (readonly (string | StepCell | null)[])[], o: TableOpt = {}) {
    this.id = id;
    this.o = o;
    this.rows = rows.map((r) => r.map((c) => (c === null || c === '' ? null : typeof c === 'string' ? { v: c } : c)));
    const size = o.size ?? 14,
      n = Math.max(...rows.map((r) => r.length));
    const need = Array.from({ length: n }, (_, c) => Math.max(26, ...this.rows.map((r) => (r[c] ? wOf(r[c]!.v, size) + 12 : 0))));
    const W = o.w ?? PW,
      total = need.reduce((a, b) => a + b, 0);
    /* 余った幅は、見出しの列いがいに同じだけ配る */
    this.cols = o.cols ?? (total >= W ? need : need.map((w, i) => (i === 0 && o.head !== 'row' && o.head !== 'none' ? w : w + (W - total) / (n - (o.head !== 'row' && o.head !== 'none' ? 1 : 0)))));
  }
  /** n 番目まで開いた表。n 番目のますは青くぬる。
   *    ask  「？」を出すます。省くと、次（n+1 番目）のます。false なら出さない。['3-1', '3-2'] のように、行-列で選べる
   *    set  べつの中身にするます（行-列 → 中身）
   *    hot  だいだいで目立たせるます
   *    signs  ますとますの境目に出す記号。{ row: 3, v: ['+', '='] } なら、3行目の1列目と2列目のあいだに +、その次に = */
  at(n: number, o: { y?: number; ask?: boolean | readonly string[]; set?: Record<string, string | Cell>; hot?: readonly string[]; signs?: { row: number; v: readonly (string | null)[]; from?: number } } = {}): Block {
    const cells = this.rows.map((r, i) =>
      r.map((c, j): Cell | null => {
        const s = o.set?.[`${i}-${j}`];
        const hot = o.hot?.includes(`${i}-${j}`);
        if (s !== undefined) return { ...(c ? { pen: c.pen } : {}), ...(typeof s === 'string' ? { v: s } : s), ...(hot ? { fill: 'b' as Pen, bold: true } : {}) };
        if (!c) return null;
        const { at: k, ...cell } = c;
        if (k === undefined || k < n) return hot ? { ...cell, fill: 'b', bold: true } : cell;
        if (k === n) return { ...cell, fill: hot ? 'b' : 'a', bold: true };
        return (Array.isArray(o.ask) ? o.ask.includes(`${i}-${j}`) : k === n + 1 && o.ask !== false) ? { v: '？', pen: 'e', fill: 'e', bold: true } : null;
      }),
    );
    const y = o.y ?? 0;
    const size = this.o.size ?? 14;
    const tall = Math.max(...[...this.rows.flat(), ...cells.flat()].map((c) => (c ? hOf(c.v, size) : 0)));
    const t = table(this.id, cells, { ...this.o, size, rowH: Math.max(this.o.rowH ?? 27, tall > size * 1.7 ? tall + 1 : 0), cols: this.cols, y });
    const g = o.signs;
    g?.v.forEach((v, i) => {
      if (!v) return;
      const [x, top, w, h] = t.cell(g.row, (g.from ?? 1) + i);
      t.els.push(dotp(`${this.id}-sg${i}`, at(x + w, top + h / 2), { r: 8, hollow: true, pen: 'b' }), txt(`${this.id}-st${i}`, at(x + w, top + h / 2), v, { size: 14, bold: true, pen: 'b' }));
    });
    return { els: t.els, h: t.h };
  }
}

/* ---- 歩く人・乗り物 ---- */

export type Mover = 'walk' | 'bike' | 'car' | 'train';
export interface WalkerOpt {
  name?: string;
  pen?: Pen;
  by?: Mover;
  /** 1 右向き、-1 左向き */
  dir?: 1 | -1;
  o?: number;
}
/** 絵のはばの半分（px） */
const HALF: Record<Mover, number> = { walk: 5, bike: 13, car: 16, train: 23 };
/** 足もとが (x, y) の人・乗り物。名前は頭の上。高さは、名前をふくめて 44px くらい */
export function walker(id: string, x: number, y: number, o: WalkerOpt = {}): El[] {
  const d = o.dir ?? 1,
    pen = o.pen ?? 'k',
    c = { pen, ...(o.o !== undefined ? { o: o.o } : {}), enter: 'fade' as const };
  const p = (dx: number, up: number): P2 => at(x + d * dx, y - up);
  const els: El[] = [];
  let top = 29;
  switch (o.by ?? 'walk') {
    case 'walk': {
      /* 進むと足が開いたり閉じたりする（位置で決めるので、動きの途中も、止まった形も、つながって見える） */
      const s = 1.6 + 3 * Math.abs(Math.cos(x / 7));
      els.push(
        seg(`${id}-l1`, p(0, 11), p(s, 0.8), { ...c, w: 2.6 }),
        seg(`${id}-l2`, p(0, 11), p(-s, 0.8), { ...c, w: 2.6 }),
        seg(`${id}-b`, p(0, 11), p(0, 19), { ...c, w: 3.4 }),
        seg(`${id}-a1`, p(0, 18), p(s * 0.95, 12), { ...c, w: 2.2 }),
        seg(`${id}-a2`, p(0, 18), p(-s * 0.95, 12), { ...c, w: 2.2 }),
        circ(`${id}-h`, p(0.6, 25), 4.1, { ...c, fill: 1, w: 1 }),
      );
      break;
    }
    case 'bike':
      top = 34;
      els.push(
        circ(`${id}-w1`, p(-8, 5.5), 5, { ...c, w: 1.9 }),
        circ(`${id}-w2`, p(8, 5.5), 5, { ...c, w: 1.9 }),
        curve(`${id}-f`, [p(-8, 5.5), p(-3, 13), p(5.5, 13), p(8, 5.5)], { ...c, w: 1.9 }),
        curve(`${id}-b`, [p(1, 6), p(-3, 15), p(1.5, 23), p(6, 15.5)], { ...c, w: 2.7 }),
        circ(`${id}-h`, p(3.6, 28.5), 3.9, { ...c, fill: 1, w: 1 }),
      );
      break;
    case 'car':
      top = 20;
      els.push(
        poly(`${id}-b`, [p(-15, 4), p(-15, 10), p(-9, 11), p(-5, 17), p(5, 17), p(9, 11), p(15, 9.5), p(15, 4)], { ...c, fill: 0.32, w: 2 }),
        circ(`${id}-w1`, p(-8, 4), 3.4, { ...c, fill: 1, w: 1 }),
        circ(`${id}-w2`, p(8.5, 4), 3.4, { ...c, fill: 1, w: 1 }),
      );
      break;
    case 'train':
      top = 20;
      els.push(
        poly(`${id}-b`, [p(-22, 3), p(-22, 17), p(15, 17), p(21, 10), p(22, 3)], { ...c, fill: 0.28, w: 2 }),
        ...[-16, -7, 2].map((k, i) => poly(`${id}-m${i}`, [p(k, 9), p(k, 14), p(k + 6, 14), p(k + 6, 9)], { ...c, w: 1.3 })),
        circ(`${id}-w1`, p(-13, 2.5), 2.4, { ...c, fill: 1, w: 1 }),
        circ(`${id}-w2`, p(12, 2.5), 2.4, { ...c, fill: 1, w: 1 }),
      );
      break;
  }
  if (o.name) els.push(txt(`${id}-n`, at(inX(x, wOf(o.name, 12.5)), y - top - 8), o.name, { ...c, size: 12.5, bold: true }));
  return els;
}

/* ---- 道 ---- */

export interface PlaceDef {
  name: string;
  /** 省くと、旗 */
  icon?: 'house' | 'bldg' | 'flag' | 'none';
  /** スタートからの道のり。省くと、1つめは 0、最後は道の終わり */
  at?: number;
}
export interface RoadOpt {
  /** 道の長さ（道のりの数。m でも km でもよい） */
  len: number;
  /** レーンの数（省くと 1） */
  lanes?: number;
  places?: readonly PlaceDef[];
  y?: number;
  /** レーンの間の高さ（省くと 58。人の名前と、道の下の文字の分） */
  laneH?: number;
  /** 左右の、場所の絵のためのあき（省くと 32） */
  side?: number;
}
export class Road {
  readonly id: string;
  readonly o: RoadOpt;
  readonly h: number;
  private readonly y0: number;
  private readonly lh: number;
  private readonly side: number;
  private readonly n: number;
  private readonly mid: boolean;
  /** 道の下の文字を置いてよい、左と右のはし（場所の名前の手前） */
  private readonly edges: [number, number];
  constructor(id: string, o: RoadOpt) {
    this.id = id;
    this.o = o;
    this.lh = o.laneH ?? 58;
    this.side = o.side ?? 32;
    this.n = o.lanes ?? 1;
    /* とちゅうの場所の絵は、人の名前より上に置く。その分だけ、上をあける */
    this.mid = (o.places ?? []).some((p) => p.at !== undefined && p.at > 0 && p.at < o.len);
    this.y0 = (o.y ?? 0) + (this.mid ? 64 : 39);
    this.h = this.y0 + (this.n - 1) * this.lh + 21;
    const ps = o.places ?? [],
      nameW = (p: PlaceDef | undefined): number => (p && this.n === 1 ? wOf(p.name, 12) : 0);
    const l = nameW(ps.find((p, i) => (p.at ?? (i === 0 ? 0 : o.len)) === 0)),
      r = nameW(ps.find((p, i) => (p.at ?? (i === 0 ? 0 : o.len)) === o.len));
    this.edges = [Math.max(this.side - 2, Math.max(l / 2, this.side - 20) + l / 2 + 3), Math.min(PW - this.side + 2, Math.min(PW - l / 2 - (r - l) / 2, PW - this.side + 20) - r / 2 - 3)];
  }
  /** 道のり → よこの位置（px） */
  X(m: number): number {
    return this.side + (m / (this.o.len || 1)) * (PW - 2 * this.side);
  }
  /** レーンの、地面の高さ（px） */
  Y(lane: number = 0): number {
    return this.y0 + lane * this.lh;
  }
  /** 道と場所に、els（walk・path など）をのせた、ひとかたまり */
  block(els: readonly El[]): Block {
    return { els: [...this.base(), ...els], h: this.h };
  }
  /** 道と、場所の絵 */
  base(): El[] {
    const id = this.id,
      els: El[] = [];
    const ps = this.o.places ?? [];
    const mid = (this.Y(0) + this.Y(this.n - 1)) / 2;
    ps.forEach((p, i) => {
      const m = p.at ?? (i === 0 ? 0 : this.o.len),
        x = this.X(m);
      /* その場所を示す、たての点線。レーンがいくつあっても、同じ場所だと分かるように */
      const edge = Math.abs(x - this.side) < 1 ? -1 : Math.abs(x - (PW - this.side)) < 1 ? 1 : 0;
      els.push(seg(`${id}-v${i}`, at(x, this.Y(0) - (edge ? 14 : 46)), at(x, this.Y(this.n - 1) + 5), { pen: 'g', w: 1.3, dash: true, enter: 'none' }));
      const w = wOf(p.name, 12);
      if (edge) {
        const cx = x + edge * 20;
        els.push(...icon(`${id}-i${i}`, cx, mid, p.icon ?? 'flag'), txt(`${id}-n${i}`, at(inX(cx, w), mid + 9), p.name, { size: 12, pen: 'g', enter: 'none' }));
      } else {
        els.push(...icon(`${id}-i${i}`, x, this.Y(0) - 46, p.icon ?? 'flag', 0.85), txt(`${id}-n${i}`, at(x + 12 + w / 2 > PW ? x - 12 - w / 2 : x + 12 + w / 2, this.Y(0) - 54), p.name, { size: 12, pen: 'g', enter: 'none' }));
      }
    });
    for (let i = 0; i < this.n; i++) els.push(seg(`${id}-g${i}`, at(this.side, this.Y(i)), at(PW - this.side, this.Y(i)), { pen: 'g', w: 5, o: 0.32, enter: 'none' }));
    return els;
  }
  /** 道のり a から b までに引く、色のついた線と、その下の文字。up: true なら文字を上に */
  path(key: string, a: number, b: number, lane: number, v: string = '', o: { pen?: Pen; hot?: boolean; up?: boolean; dash?: boolean; size?: number; arrow?: boolean } = {}): El[] {
    const id = `${this.id}-${key}`,
      y = this.Y(lane),
      x0 = this.X(a),
      x1 = this.X(b),
      size = o.size ?? 13.5;
    const els: El[] = [seg(id, at(x0, y), at(x1, y), { pen: o.pen ?? 'a', w: 4.6, enter: 'draw', ...(o.dash ? { dash: true } : {}), ...(o.hot ? { hot: true } : {}), ...(o.arrow && Math.abs(x1 - x0) > 14 ? { ends: '>' } : {}) })];
    /* 短い道のりの文字が、左右のはしの場所の名前に重ならないように、道の内がわに寄せる */
    const w = wOf(v, size) / 2,
      [L, Rt] = this.edges;
    if (v) els.push(txt(`${id}-t`, at(Math.min(Rt - w - 7, Math.max(L + w + 7, (x0 + x1) / 2)), o.up ? y - 13 : y + 13), v, { size, pen: o.pen ?? 'a', bold: true }));
    return els;
  }
  /** 道のり m の所にいる人・乗り物。自転車や車は、はばが広いので、道のはしでは少しだけ内がわに止める（家や駅の絵に重ならないように） */
  walk(key: string, m: number, lane: number, o: WalkerOpt = {}): El[] {
    const inner = this.side + Math.max(0, HALF[o.by ?? 'walk'] - 8);
    return walker(`${this.id}-${key}`, Math.min(PW - inner, Math.max(inner, this.X(m))), this.Y(lane) - 1, o);
  }
}
/** 家・建物・旗。(x, y) は、下の端のまん中 */
export function icon(id: string, x: number, y: number, kind: 'house' | 'bldg' | 'flag' | 'none', k: number = 1): El[] {
  const c = { pen: 'g' as Pen, w: 1.7, enter: 'none' as const };
  const p = (dx: number, up: number): P2 => at(x + dx * k, y - up * k);
  if (kind === 'house')
    return [
      poly(`${id}-r`, [p(-10, 10), p(0, 19), p(10, 10)], { ...c, fill: 0.35 }),
      poly(`${id}-w`, [p(-7.5, 0), p(-7.5, 10), p(7.5, 10), p(7.5, 0)], { ...c, fill: 0.12 }),
      poly(`${id}-d`, [p(-2, 0), p(-2, 5.5), p(2, 5.5), p(2, 0)], { ...c, fill: 0.5, w: 1 }),
    ];
  if (kind === 'bldg')
    return [
      poly(`${id}-w`, [p(-9.5, 0), p(-9.5, 17), p(9.5, 17), p(9.5, 0)], { ...c, fill: 0.14 }),
      ...[-5.5, 1.5].flatMap((dx, i) => [9.5, 4].map((up, j) => poly(`${id}-m${i}${j}`, [p(dx, up), p(dx, up + 3.6), p(dx + 4, up + 3.6), p(dx + 4, up)], { ...c, fill: 0.5, w: 0.8 }))),
    ];
  if (kind === 'flag') return [seg(`${id}-p`, p(0, 0), p(0, 17), { ...c, w: 2 }), poly(`${id}-f`, [p(0, 17), p(10, 13), p(0, 9)], { ...c, fill: 0.45 })];
  return [];
}

/* ---- 池のまわり ---- */

export interface PondOpt {
  /** 池のまん中と、道の半径（px） */
  cx: number;
  cy: number;
  r: number;
}
export class Pond {
  readonly id: string;
  readonly o: PondOpt;
  constructor(id: string, o: PondOpt) {
    this.id = id;
    this.o = o;
  }
  /** スタート（いちばん上）から lap 周ぶん進んだ所（px）。正は時計まわり */
  at(lap: number, r: number = this.o.r): [number, number] {
    const t = lap * 2 * Math.PI;
    return [this.o.cx + r * Math.sin(t), this.o.cy - r * Math.cos(t)];
  }
  base(o: { name?: string; start?: string } = {}): El[] {
    const { cx, cy, r } = this.o,
      id = this.id;
    const s = this.at(0);
    return [
      circ(`${id}-w`, at(cx, cy), r - 9, { pen: 'a', fill: 0.13, line: false, enter: 'none' }),
      circ(`${id}-r`, at(cx, cy), r, { pen: 'g', w: 6, o: 0.3, enter: 'none' }),
      seg(`${id}-s`, at(s[0], s[1] - 7), at(s[0], s[1] + 7), { w: 2.4, pen: 'g', enter: 'none' }),
      /* 名前は \n で2行に分けられる（内がわを回るこまと重ならないように） */
      ...(o.name ?? '').split('\n').filter(Boolean).map((v, i, a) => txt(`${id}-n${i || ''}`, at(cx, cy + (i - (a.length - 1) / 2) * 17), v, { size: 13, enter: 'none' })),
      ...(o.start ? [txt(`${id}-sn`, at(s[0], s[1] + 15), o.start, { size: 11.5, pen: 'g', enter: 'none' })] : []),
    ];
  }
  /** a 周 から b 周 までに進んだ道。1周をこえた分は、少し外がわにかく（3周分まで） */
  path(key: string, a: number, b: number, o: { pen?: Pen; hot?: boolean; r?: number } = {}): El[] {
    const { cx, cy, r } = this.o,
      R = o.r ?? r,
      s = b >= a ? 1 : -1,
      L = Math.abs(b - a);
    const els: El[] = [];
    for (let k = 0; k === 0 || (k < 3 && k < L - 1e-9); k++) {
      const p = a + s * k,
        q = a + s * Math.min(k + 1, L);
      els.push(arc(`${this.id}-${key}${k || ''}`, at(cx, cy), R + k * 5, 90 - 360 * p, 90 - 360 * q, { pen: o.pen ?? 'a', w: 4.4, enter: 'draw', ...(o.hot ? { hot: true } : {}) }));
    }
    return els;
  }
  /** 名前の1文字が入った、丸いこま */
  token(key: string, lap: number, letter: string, o: { pen?: Pen; r?: number } = {}): El[] {
    const [x, y] = this.at(lap, o.r ?? this.o.r);
    return [dotp(`${this.id}-${key}`, at(x, y), { r: 9, hollow: true, pen: o.pen ?? 'k' }), txt(`${this.id}-${key}-t`, at(x, y), letter, { size: 12, bold: true, pen: o.pen ?? 'k', enter: 'fade' })];
  }
}

/* ---- 食塩水 ---- */

/** 濃度（%）→ 水の色のこさ。5%・10%・20% のちがいが、目で分かるくらいに */
export const shade = (percent: number): number => Math.min(0.72, 0.1 + 0.03 * Math.max(0, percent));

export interface BeakerOpt {
  /** 入れものの、左上（px）と大きさ */
  x: number;
  y: number;
  w?: number;
  h?: number;
  /** 水の高さ（0〜1） */
  level: number;
  /** 水の色のこさ（shade(濃度) など） */
  dark?: number;
  pen?: Pen;
  /** 水の中の文字（濃度など） */
  inside?: string;
  /** 入れものの上の文字（重さなど） */
  above?: string;
  /** 入れものの下の文字（名前など） */
  name?: string;
  hot?: boolean;
}
/** 水の入った入れもの。水そうにも使える */
export function beaker(id: string, o: BeakerOpt): El[] {
  const w = o.w ?? 66,
    h = o.h ?? 62,
    { x, y } = o;
  const lv = Math.min(1, Math.max(0, o.level)),
    top = y + h - 2 - lv * (h - 6);
  const pen = o.pen ?? 'a';
  const els: El[] = [
    boxAt(`${id}-w`, x + 2, top, w - 4, y + h - 2 - top, { pen, fill: o.dark ?? 0.25, line: false, enter: 'fade' }),
    seg(`${id}-s`, at(x + 2, top), at(x + w - 2, top), { pen, w: 2, enter: 'fade', ...(lv <= 0 ? { o: 0 } : {}) }),
    curve(`${id}-g`, [at(x - 4, y - 2), at(x, y + 2), at(x, y + h), at(x + w, y + h), at(x + w, y + 2), at(x + w + 4, y - 2)], { pen: 'g', w: 2.2, enter: 'none', ...(o.hot ? { hot: true } : {}) }),
  ];
  if (o.inside) {
    /* 水が少ないときは、水の上のあいた所に書く */
    const deep = y + h - top > 21;
    els.push(txt(`${id}-i`, at(x + w / 2, deep ? (top + y + h) / 2 : top - 11), o.inside, { size: fit(o.inside, 15, w - 6, 10), bold: true }));
  }
  if (o.above) els.push(txt(`${id}-a`, at(inX(x + w / 2, wOf(o.above, 13.5)), y - 11), o.above, { size: 13.5, bold: true }));
  if (o.name) els.push(txt(`${id}-n`, at(inX(x + w / 2, wOf(o.name, 12.5)), y + h + 11), o.name, { size: 12.5, pen: 'g' }));
  return els;
}
/** ふくまれる食塩の量を、帯の長さで表す。cx はまん中、y は帯の上、k は長さの割合（0〜1。1 で幅 W） */
export function saltBar(id: string, cx: number, y: number, k: number, v: string = '', o: { W?: number; pen?: Pen; h?: number; hot?: boolean; size?: number } = {}): El[] {
  const w = Math.max(3, k * (o.W ?? 90)),
    h = o.h ?? 13,
    pen = o.pen ?? 'b',
    size = o.size ?? 13;
  const x = inX(cx, w);
  return [
    boxAt(id, x - w / 2, y, w, h, { pen, fill: 0.55, w: 1.6, ...(o.hot ? { hot: true } : {}) }),
    ...(v ? [txt(`${id}-t`, at(inX(cx, wOf(v, size)), y + h + 3 + hOf(v, size) / 2), v, { size, pen, bold: true })] : []),
  ];
}

export interface Cup {
  /** 濃度（%）。水の色のこさになる。中の文字は text（省くと「8%」） */
  conc: number;
  text?: string;
  /** 入れものの上の文字（重さ） */
  weight?: string;
  /** 水の高さ（0〜1） */
  level: number;
  name?: string;
  /** 重さの文字の色 */
  pen?: Pen;
  hot?: boolean;
  /** 下にならべる食塩の帯。k は長さの割合（いちばん長い帯を 1）、split は内わけ（合わせて 1）、pens は内わけの色。
   *  ids は帯の部品の名前。別の入れものへ動かすとき（まぜる動き）に、同じ名前にする */
  salt?: { k: number; v?: string; pen?: Pen; hot?: boolean; split?: readonly number[]; pens?: readonly Pen[]; ids?: readonly string[] };
  /** 水の出入りの矢印。in は上から入る、out は底から出ていく。v は「毎分3 L」のような短い文字、side は左右どちらに出すか（省くと右） */
  flow?: { dir: 'in' | 'out'; v?: string; side?: 1 | -1; pen?: Pen };
}
export interface CupsOpt {
  y?: number;
  /** 入れものの間の記号。'→' は矢印になる。{ up: '水 x g' } のように書くと、矢印の上に文字をのせる */
  ops?: readonly (string | { up?: string; down?: string } | null)[];
  /** 食塩の帯の間の記号 */
  saltOps?: readonly (string | null)[];
  /** 入れものの高さ（省くと 54） */
  h?: number;
  /** 食塩の帯の文字に分数が入るとき true（はじめから、場所を高くとる） */
  tall?: boolean;
}
/** 食塩水の入れものを横にならべ、下に、ふくまれる食塩の量を帯でそろえた図 */
export function cups(id: string, list: readonly Cup[], o: CupsOpt = {}): Block {
  const n = list.length,
    col = PW / n,
    w = Math.min(76, col - 36),
    h = o.h ?? 54,
    y = o.y ?? 0;
  const top = y + (list.some((c) => c.weight) ? 23 : 4),
    named = list.some((c) => c.name),
    sy = top + h + (named ? 24 : 9);
  const X = (i: number): number => col * (i + 0.5);
  const els: El[] = [];
  const max = col - 12;
  list.forEach((c, i) => {
    const cid = `${id}-${i}`;
    els.push(...beaker(cid, { x: X(i) - w / 2, y: top, w, h, level: c.level, dark: shade(c.conc), ...(c.text === '' ? {} : { inside: c.text ?? `${c.conc}"%"` }), ...(c.name ? { name: c.name } : {}), ...(c.hot ? { hot: true } : {}) }));
    if (c.weight) els.push(txt(`${cid}-a`, at(X(i), top - 13), c.weight, { size: fit(c.weight, 13.5, col - 6, 10), bold: true, ...(c.pen ? { pen: c.pen } : {}) }));
    const f = c.flow;
    if (f) {
      const d = f.side ?? 1,
        p = f.pen ?? 'a',
        x0 = X(i) + (d * w) / 2,
        side = (col - w) / 2,
        inn = f.dir === 'in';
      els.push(seg(`${cid}-f`, inn ? at(x0 - d * 13, top - 20) : at(x0 + d * 3, top + h - 7), inn ? at(x0 - d * 13, top + 9) : at(x0 + d * Math.min(30, side - 4), top + h - 7), { pen: p, w: 3, ends: '>', enter: 'none' }));
      if (f.v) els.push(txt(`${cid}-ft`, at(x0 + (d * side) / 2 + d * 2, inn ? top - 11 : top + h - 22), f.v, { size: fit(f.v, 12.5, side + 2, 9.5), pen: p, enter: 'none' }));
    }
    const s = c.salt;
    if (!s) return;
    const all = Math.max(3, s.k * max),
      sp = s.split ?? [1];
    let x = X(i) - all / 2;
    /* 食塩が 0 のとき（水）は、帯をかかない。細い帯が見えると、少しだけ入っているように見える */
    if (s.k > 0) sp.forEach((k, j) => {
      els.push(boxAt(s.ids?.[j] ? `${id}-m${s.ids[j]}` : `${cid}-s${j}`, x, sy, k * all, 13, { pen: s.pens?.[j] ?? s.pen ?? 'b', fill: 0.55, w: 1.5, ...(s.hot ? { hot: true } : {}) }));
      x += k * all;
    });
    if (s.v) els.push(txt(`${cid}-st`, at(X(i), sy + 13 + (o.tall ? 19 : 4 + hOf(s.v, 13) / 2)), s.v, { size: fit(s.v, 13, col - (o.saltOps?.some(Boolean) ? 24 : 8), 9.5), pen: s.pen ?? 'b', bold: true }));
  });
  o.ops?.forEach((p, i) => {
    if (p === null) return;
    const x = col * (i + 1),
      m = top + h / 2,
      half = Math.min(34, (col - w) / 2 - 6);
    if (typeof p === 'string' && p !== '→') return void els.push(txt(`${id}-op${i}`, at(x, m), p, { size: 20, bold: true, pen: 'g', enter: 'none' }));
    els.push(seg(`${id}-op${i}`, at(x - half, m), at(x + half, m), { pen: 'g', w: 2.6, ends: '>', enter: 'none' }));
    if (typeof p === 'object') {
      if (p.up) els.push(txt(`${id}-ou${i}`, at(x, m - 15), p.up, { size: fit(p.up, 13.5, col - w - 6, 10), bold: true }));
      if (p.down) els.push(txt(`${id}-od${i}`, at(x, m + 15), p.down, { size: fit(p.down, 12.5, col - w - 6, 10) }));
    }
  });
  const bottom = Math.max(...list.map((c) => (c.salt ? sy + 13 + (c.salt.v ? (o.tall ? 38 : 6 + hOf(c.salt.v, 13)) : 2) : top + h + (named ? 20 : 3))));
  const end = o.tall && list.some((c) => c.salt) ? sy + 51 : bottom;
  o.saltOps?.forEach((v, i) => {
    if (!v) return;
    const p = at(col * (i + 1), sy + 13 + (o.tall ? 19 : 12));
    els.push(dotp(`${id}-sg${i}`, p, { r: 8, hollow: true, pen: 'b' }), txt(`${id}-sv${i}`, p, v, { size: 14, bold: true, pen: 'b' }));
  });
  return { els, h: end };
}

/* ---- 過不足 ---- */

export interface DealRow {
  /** 1人に配る個数 */
  each: number;
  /** 余る個数（正）、足りない個数（負）、ちょうど（0） */
  over: number;
  /** 段の名前（省くと「1人に 4個ずつ」） */
  title?: string;
}
export interface DealOpt {
  y?: number;
  /** 人数。書かないと「…」で省いてかく */
  people?: number | null;
  /** 配るのに要る個数の文字（箱の下の波かっこ） */
  need?: readonly (string | null)[];
  /** たての点線の下に書く文字 */
  total?: string;
  /** 数え方（省くと「個」） */
  unit?: string;
  /** 目立たせる所 */
  hot?: 'over' | 'need' | 'total';
}
/** 1人分の箱に分けて配る図を、上下にならべる。かき方は3つあって、数の大きさで、自動でえらぶ。
 *  ① 人数が分かっていて、箱が細くなりすぎない：ほんとうの長さで、ぜんぶの箱をかく
 *  ② 人数が分からない：左の箱 … 右の箱。余る・足りないは、丸の数もほんとうの数
 *  ③ 数が大きくて、丸がかけない：箱には数字。余る・足りないは帯にして、長さで大小をくらべる */
export function deal(id: string, rows: readonly DealRow[], o: DealOpt = {}): Block {
  const u1 = o.unit ?? '個',
    W = PW - 4,
    G = 30;
  const pos = (r: DealRow): number => Math.max(0, r.over),
    neg = (r: DealRow): number => Math.max(0, -r.over);
  const lack = Math.max(...rows.map(neg)),
    most = Math.max(...rows.map((r) => r.each));
  const titles = rows.map((r) => r.title ?? `1人に ${r.each}${u1}ずつ`);
  /* 右の端に、つづけてかく箱の数。足りない分がぜんぶ入るだけ、ならべる（足りない分は、かならず点線より右にある） */
  const tail = rows.map((r) => Math.max(1, Math.ceil(neg(r) / r.each)));
  let u = 0,
    k = 3,
    n = o.people ?? null;
  if (n !== null) {
    u = W / Math.max(...rows.map((r) => n! * r.each + pos(r)));
    /* 箱が細くなりすぎるときは、「…」の図にする */
    if (n < 1 || n > 40 || !Number.isInteger(n) || Math.min(...rows.map((r) => r.each)) * u < 6.5) n = null;
  }
  if (n === null) {
    /* 点線が、段の名前にかからないように、足りない分の長さもおさえる */
    const room = W - Math.max(...titles.map((t) => wOf(t, 13))) - 6;
    for (k = 3; k >= 1; k--) {
      u = Math.min(12.5, ...rows.map((r, i) => (W - G) / ((k + tail[i]) * r.each + lack + r.over)), lack ? room / lack : 99);
      if (u >= 5.4) break;
    }
  }
  const band = n === null && k < 1,
    dot = !band && u >= 5 && most <= 14,
    rad = Math.min(4, u * 0.36);
  if (band) k = 2;
  /* 余る・足りないの長さ。帯のときは、いちばん大きいものとくらべた長さにする */
  const big = Math.max(1, ...rows.map((r) => Math.abs(r.over)));
  const len = (v: number): number => (band ? (v ? Math.max(16, (v / big) * 92) : 0) : v * u);
  const need = (r: DealRow): number => n! * r.each * u;
  /* 全部の個数の位置。2つの段で、かならず同じ所になる（配っても、個数は変わらないから） */
  const end = n !== null ? need(rows[0]) + rows[0].over * u : W - len(lack);
  const els: El[] = [];
  let y = o.y ?? 0;
  const y0 = y;
  rows.forEach((r, i) => {
    const rid = `${id}-${i}`,
      less = neg(r),
      bw = band ? Math.max(22, (34 * r.each) / most) : r.each * u,
      stop = n !== null ? need(r) : end + len(less) - len(pos(r)),
      h = 24,
      top = y + 19;
    els.push(txt(`${rid}-title`, at(0, y + 8), titles[i], { size: 13, anchor: 'l', bold: true, box: true, enter: 'none' }));
    /* かく箱：左の端の位置と、右から何番目か（「…」の左の箱は null）。
     * 右の箱の id は、右から数える（「…」の図から、ほんとうの人数の図へ動くときに、右の端に残るように） */
    const right = band ? (less ? 0 : 1) : tail[i];
    const list: { x: number; q: number | null; key: string }[] = [];
    if (n !== null) for (let j = 0; j < n; j++) list.push({ x: j * bw, q: n - 1 - j, key: n - 1 - j < right ? `z${n - 1 - j || ''}` : `${j}` });
    else {
      for (let j = 0; j < k; j++) list.push({ x: j * bw, q: null, key: `${j}` });
      for (let q = right - 1; q >= 0; q--) list.push({ x: stop - (q + 1) * bw, q, key: `z${q || ''}` });
    }
    for (const { x, q, key } of list) {
      const bid = `${rid}-b${key}`;
      /* この箱より右にある個数 */
      const after = q === null || band ? less : q * r.each;
      const bad = less > after;
      els.push(boxAt(bid, x + 1, top, bw - 2, h, { pen: bad ? 'e' : 'a', fill: bad ? 0.07 : 0.14, w: 1.6, ...(bad ? { dash: true } : {}) }));
      if (dot) {
        for (let p = 0; p < r.each; p++) {
          const miss = after + (r.each - 1 - p) < less;
          els.push(dotp(`${bid}-${p}`, at(x + (p + 0.5) * u, top + h / 2), { r: rad, pen: miss ? 'e' : 'a', ...(miss ? { hollow: true } : {}), enter: 'fade' }));
        }
        continue;
      }
      /* 箱のとちゅうから足りないとき：ある分だけを、青くぬる（点線と重なるので、数字は書かない） */
      const part = bad && x + 3 < end;
      if (part) els.push(boxAt(`${bid}-p`, x + 1, top, end - x - 1, h, { pen: 'a', fill: 0.14, w: 1.6 }));
      if (bw > 13 && !part) els.push(txt(`${bid}-t`, at(x + bw / 2, top + h / 2), String(r.each), { size: fit(String(r.each), 13, bw - 4, 8) }));
    }
    if (band && less) els.push(boxAt(`${rid}-bz`, end + 1, top, stop - end - 2, h, { pen: 'e', fill: 0.07, w: 1.6, dash: true }));
    if (n === null) els.push(txt(`${rid}-etc`, at((k * bw + (band && less ? end : stop - right * bw)) / 2, top + h / 2), '…', { size: 17, bold: true, pen: 'a' }));
    if (r.over > 0) {
      if (dot && r.over <= 40) for (let q = 0; q < r.over; q++) els.push(dotp(`${rid}-o${q}`, at(stop + (q + 0.5) * u, top + h / 2), { r: rad, pen: 'b', enter: 'fade', ...(o.hot === 'over' ? { hot: true } : {}) }));
      else els.push(boxAt(`${rid}-ob`, stop + 1, top + 3, len(r.over) - 2, h - 6, { pen: 'b', fill: 0.3, line: false }));
    }
    const say = r.over > 0 ? `${r.over}${u1}余る` : less ? `${less}${u1}足りない` : 'ちょうど',
      sw = wOf(say, 12.5);
    const cx = r.over ? (stop + end) / 2 : stop - 20;
    els.push(txt(`${rid}-say`, at(Math.max(wOf(titles[i], 13) + 8 + sw / 2, inX(cx, sw)), top - 9), say, { size: 12.5, bold: true, box: true, pen: r.over > 0 ? 'b' : less ? 'e' : 'c', enter: 'none' }));
    const nv = o.need?.[i];
    if (nv) els.push(...brace(`${rid}-need`, 0, stop, top + h + 2, nv, { down: true, pen: 'a', box: true, ...(o.hot === 'need' ? { hot: true } : {}) }));
    y = top + h + 28;
  });
  els.push(seg(`${id}-end`, at(end, y0 + 16), at(end, y - 2), { pen: 'k', w: 1.6, dash: true, enter: 'draw', ...(o.hot === 'total' ? { hot: true } : {}) }));
  if (o.total) {
    els.push(txt(`${id}-total`, at(inX(end - wOf(o.total, 13) / 2 + 8, wOf(o.total, 13)), y + 7), o.total, { size: 13, bold: true, ...(o.hot === 'total' ? { hot: true } : {}) }));
    y += 16;
  }
  return { els, h: y };
}

/* ---- 数の流れ ---- */

export interface ChainCell {
  /** 箱の中身。null なら「？」 */
  v: string | null;
  pen?: Pen;
  hot?: boolean;
}
/** 箱 → 箱 → 箱 の流れ。ops は、矢印の上の文字（箱より1つ少ない） */
export function chain(id: string, cells: readonly ChainCell[], ops: readonly string[], o: { y?: number; name?: string; w?: number; gap?: number; h?: number; size?: number } = {}): Block & { box(i: number): [number, number, number, number] } {
  const n = cells.length,
    h = o.h ?? 34,
    top = (o.y ?? 0) + (o.name ? 18 : 6),
    gap = o.gap ?? 44,
    w = o.w ?? Math.min(86, (PW - 4 - gap * (n - 1)) / n);
  const all = w * n + gap * (n - 1),
    x0 = (PW - all) / 2;
  const X = (i: number): number => x0 + i * (w + gap);
  const els: El[] = [];
  if (o.name) els.push(txt(`${id}-name`, at(x0, top - 10), o.name, { size: 12.5, anchor: 'l', bold: true, pen: 'g', enter: 'none' }));
  cells.forEach((c, i) => {
    const pen = c.pen ?? (c.v === null ? 'g' : 'a');
    els.push(boxAt(`${id}-b${i}`, X(i), top, w, h, { pen, fill: c.v === null ? 0.05 : c.hot ? 0.26 : 0.13, w: c.hot ? 2.4 : 1.7, enter: 'none', ...(c.v === null ? { dash: true } : {}), ...(c.hot ? { hot: true } : {}) }));
    const v = c.v ?? '？';
    els.push(txt(`${id}-t${i}`, at(X(i) + w / 2, top + h / 2), v, { size: fit(v, o.size ?? 17, w - 6, 9.5), ...(c.v === null ? { pen: 'g' as Pen } : {}), ...(c.hot ? { bold: true } : {}) }));
    if (i < n - 1) {
      els.push(seg(`${id}-a${i}`, at(X(i) + w + 4, top + h / 2 + 5), at(X(i + 1) - 4, top + h / 2 + 5), { pen: 'b', w: 2.2, ends: '>', enter: 'none' }));
      els.push(txt(`${id}-o${i}`, at(X(i) + w + gap / 2, top + h / 2 - 8), ops[i], { size: fit(ops[i], 14.5, gap - 2, 9.5), pen: 'b', bold: true, enter: 'none' }));
    }
  });
  return { els, h: top + h + 2, box: (i) => [X(i), top, w, h] };
}
