/* 証明の部品：図・仮定・結論をわたすと、証明を自動で見つけて、答案の文・1手ずつの途中式・印のついた図・問い・「なぜ？」まで作る。
 * 合同の証明（中2）が土台。直角三角形の合同条件・二等辺三角形・平行四辺形・相似・円周角のきまりは、たば（Pack）で足して使う。
 * 画面には依存しない（文字列と、図のデータを返すだけ）。1つの証明は、数ミリ秒で見つかる。
 *
 * ---- いちばん短い使い方（1問ぶん） ----
 *
 *   const src: Diagram = {
 *     pts: { A: [3, 6], B: [0, 0], C: [6, 0], D: [1.2, 2.4], E: [4.8, 2.4] },   // 見本の場所。仮定に、だいたい合っていればよい（あとで、ぴったりに直る）
 *     lines: ['ADB', 'AEC'],                    // 一直線にならぶ点（3点以上）を、ならぶ順に
 *     segs: ['AB', 'AC', 'BE', 'CD'],           // 引いてある線分。直線の上の小さい線分（AD・DB）は、書かなくてよい
 *     tris: ['ABE', 'ACD'],                     // 見くらべる三角形。答案に書きたい頂点の順で、対応する順にそろえて
 *   };
 *   const q = prepare(src, (d) => [given(d, eqS('AB', 'AC')), given(d, eqS('AE', 'AD'))], eqS('BE', 'CD'));
 *   if (!q) throw new UserError('この仮定では、図をかけません。…');      // わけは whyNot(src, 仮定) で調べられる（仮定どうしが合わない・つぶれる・辺が短すぎる …）
 *
 *   const b = steps(),
 *     alt = '線分 AB の上に点 D、線分 AC の上に点 E がある図',           // 読み上げの文。印のことは、自動で足される
 *     text = '$AB=AC$、$AE=AD$ **ならば** $BE=CD$';
 *   if (!q.proof) return b.done({ ...writeShort(b, q, { alt, sentence: text, cand }), doneGoal: '…' });     // この仮定だけでは言えないとき
 *   const w = new ProofWriter(b, q.proof, new ProofFig(q.d), { alt, overlap: true });
 *   b.start([say(text)], { label: '問題を読む', goal: '…', desc: '…', fig: w.F.scene(w.look([])) });        // はじめの行は、使う単元が出す
 *   w.all();                                    // 仮定と結論 → 方針 → 本文 → 清書 を、ぜんぶ足す
 *   return b.done({ answer: '$BE=CD$ が証明できた', check: checkText(q.proof), doneGoal: '…' });
 *
 *   答案の文だけがほしいとき：answerOf(q.proof)
 *     → ['$△ABE$ と $△ACD$ において、', '仮定より、', '　　$AB=AC$ …①', …]   テストに、このまま書ける形（1つが1行。rich）
 *
 * ---- 1. 図のつながり（Diagram → Dia） ----
 *   点は大文字1つ（A′ もよい）。図は「つながり」だけを書く。場所は、prepare（中で settle）が、仮定にぴったり合う所へ少しだけ動かす。
 *   ・tris は、答案に出したい三角形だけにする。省くと、3辺が引いてある三角形ぜんぶになり、遠回りな組を見つけることがある。
 *   ・∠B と ∠ABC の書き分けは自動（その頂点に角が1つなら ∠B）。いつも3文字で書きたい頂点は、long: 'BC'。
 *   ・点の名前が、弧や印に重なるときは、dir: { E: 90 } で、名前を置く向きを決める（度。0 が右、90 が上）。
 *   ・円は circles: [{ on: 'ABCD', o: 'O' }]（円の上の点を、まわる順に）。円は自動でかかれ、点は円の上のまま動く。
 *
 * ---- 2. 事実（Fact）と、仮定（Given） ----
 *   eqS('AO', 'BO')  AO＝BO                 eqA('AOC', 'BOD')  ∠AOC＝∠BOD           degA('ABC', 90)  ∠ABC＝90°
 *   parL('AC', 'DB') AC//DB                 perpL('PM', 'AB')  PM⊥AB
 *   congT('AOC', 'BOD')  △AOC≡△BOD        simT('ADE', 'ABC')  △ADE∽△ABC           …… 三角形は、対応する頂点の順に
 *   ratioF('AD', 'AB', 'AE', 'AC')  AD:AB＝AE:AC   …… 1つめと2つめ・3つめと4つめに、対応する辺を書く（相似から出てくる形）
 *   prodF('AB', 'AB', 'BD', 'BC')   AB²＝BD×BC    lenS('AB', 12, 'cm')  AB＝12cm   …… 長さは、図の座標の1を1とみる
 *   lenS('DE', 'x+2')  DE＝x+2       …… 数のかわりに文字を書くと、図の辺にそのまま出る（図の印に使う。図の形や、辺の比には使わない）
 *   isA('ABCD', '平行四辺形')  isA('ABC', '二等辺三角形')   …… 正三角形・直角三角形・長方形・ひし形・正方形も
 *
 *   仮定は { t: 問題文での言い方, f: そこから分かる事実ぜんぶ, why?: 答案に書く根拠, show?: 図に印をつける事実 }。given(d, 事実) は、式のままの仮定。
 *     { t: '点 $M$ は線分 $AB$ の中点', f: [eqS('AM', 'BM')] }
 *     { t: '$△ABC$ は正三角形', f: [eqS('AB', 'AC'), eqS('AC', 'BC'), degA('BAC', 60), …], why: '正三角形の辺や角は等しいから、', show: [eqS('AB', 'AC')] }
 *
 * ---- 3. 証明を見つける（Prover） ----
 *   仮定から言えることを、手間の少ない順に前向きに広げて、結論に届いたら、使ったものだけを答案の順にならべる。
 *     new Prover(d, givens, { packs: [BASE, ISO] })     // givens は、図 d の上で本当に成り立っていること（settle で合わせてから渡す）
 *       .prove(結論)       → Proof（言えなければ null）    .can(事実) → 言えるか    .everything() → 言えること、ぜんぶ
 *   prepare・ProofWriter の問いも、わたした packs の中だけで考える。まだ習っていないきまりは、使わない。
 *
 *   きまりのたば（使う単元で、習ったところまでをならべる）
 *     BASE    対頂角・錯角・同位角（逆も）・垂直・同じ大きさの角・等しいものをたす／ひく・A＝B＝C（平行も）・内角の和で残りの角・3つの合同条件・対応する辺と角
 *     RIGHT   直角三角形の合同条件（斜辺と1つの鋭角・斜辺と他の1辺）
 *     ISO     二等辺三角形の底角・2つの角が等しい → 2辺が等しい・頂角の二等分線・「二等辺三角形である」
 *     SUM     90°・60°・180° などから同じ角をひいた残り（直角二等辺三角形と2本の垂線・折り返し・正三角形の中の相似）
 *     PARA    平行四辺形の性質と、平行四辺形になるための5つの条件（へこみの無い四角形を、図から自動で見つける）
 *     SIM     3つの相似条件・対応する辺の比と角・比の式 → かけ算の式（長さの仮定は lenS で）
 *     CIRCLE  円の半径・同じ弧に対する円周角・半円の弧に対する円周角
 *
 * ---- 4. 数値で確かめる ----
 *   checkProof(proof, 6)   答案のどの行も、仮定に合ういくつもの形で成り立つか。おかしい行を返す（空ならよい）
 *   prover.odd             数値で成り立たないのに、きまりから出てきた事実（空ならよい。きまりか、図の書きまちがい）
 *   sway(d, 仮定の事実, 結論)   仮定は守ったまま、結論だけがくずれるように図を動かす（図のならび。見つからなければ null）
 *   missing(d, givens, 結論, 候補)   あと1つ足すと言えるようになる候補の番号
 *   settle（仮定に合わせる）・fine（図がつぶれていないか）・shapes（仮定に合う、いろいろな形）も、単独で使える。
 *
 * ---- 5. 図（ProofFig） ----
 *   色の役わりは決まっている：仮定＝緑、見つけたこと＝紫、結論＝赤、2つの三角形＝青とだいだい。等しい辺は ‖、角は弧の数で、同じ組は同じ数。
 *     const F = new ProofFig(d, { also: 動いたあとの形, extra: いつも足す部品, back: いちばん下にかく部品, room: わくに入れておきたい点 });
 *     F.scene({ alt, marks: [{ f: eqS('AB', 'AC'), role: 'given', hot: true }], tri: ['ABE', 'ACD'] })    もとの図
 *     F.apart / F.pull      2つの三角形を取り出して、向きをそろえてならべた図 / そこまでの動き（back を true にすると、もどる動き）
 *     F.joined / F.join     ならべた2つが、まん中で重なった図 / 動き（相似なら、大きさも変わって重なる）
 *     F.release             重なった三角形が、もとの場所へもどる動き        F.morph(sway の結果, d => look)   形が変わる動き
 *   印の「？」と長さの数は、点の名前・点・ほかの印をよけた所に、自動で置く。同じ角の □ は1つだけにして、あとの印の色で塗る。
 *   動きの途中で名前どうしがぶつかると、片方を自動でうすくする（自分で書いた動きの1枚には、hush(scene) を使う）。
 *   Look の part は「この線と点だけをかく」（補助線をひく前の図・作図のとちゅう）、extra は作図の弧や目もり（scene.ts の部品。図の座標で）。
 *   marksOf(proof, i) は「i 番目の行までに分かったこと」の印。decide は、合同条件で三角形が1つに決まるようすの4枚（ssa なら2つできる）。
 *
 * ---- 6. 問い ----
 *   askReason（その行の根拠は？）・askCond（どの条件？）・askOrder（対応する順は？）・askMissing（あと1つ何を使えば？）・askPair（どの三角形を見る？）
 *   どれも Quiz[]（choose の結果）を返す。まちがいの候補は、「いまの図では、まだ言えないこと」を Prover で確かめてから出している。
 *
 * ---- 7. 途中式に書き出す（ProofWriter）を、単元に合わせる ----
 *   w.all() のかわりに、w.splitGiven()・w.plan()・w.body()・w.whole() を1つずつ呼んで、間に b.add(…) で行を足してもよい。
 *     other       「どの三角形を見る？」の、まちがいの候補（省くと、図のほかの三角形の組）      overlap   重なっていて見にくいとき、いちど取り出してならべる
 *     desc・quiz・why   (m, i) => …   その行の説明・問い・「なぜ？」を差しかえる。null を返した行は、もとのまま
 *     skipGiven・skipOpen・skipWhole   仮定と結論・「△…と△…において」・清書のまとまりを書かない
 *   根拠の書き方だけを変えたいときは、Given の why。1まとまりずつ自分で書くときは、moveLines（行）・marksOf（図の印）・condDesc・whyCond を使う。
 *   事実を画面の文に入れるときは factText(d, f)。「△ABC は二等辺三角形である」は、名前だけを式にした、途中で折り返せる文になる。式だけがほしいときは factMx。
 *
 * ---- 8. あとから足す ----
 *   きまりは「分かっている事実（know）を見て、新しく言えることを say で出す関数」。言葉は、べつに defineRule で書く。
 *   例：中点連結定理（M、N が辺のまん中 → MN//BC、MN＝½BC）
 *
 *     // ① 新しい種類の事実（要るときだけ）。key：同じことなら同じ文字になる鍵、mx：式、err：数値でのずれ（0 なら成り立つ）
 *     const halfS = (a: string, b: string): Fact => ({ k: 'halfS', a, b });
 *     defineFact('halfS', {
 *       key: (d, f) => `${d.segKey(f.a)} ${d.segKey(f.b!)}`,
 *       mx: (_, f) => `${f.a}=[1/2]${f.b}`,
 *       err: (d, f) => [(d.len(f.a) - d.len(f.b!) / 2) / d.size],
 *     });                                                        // 図に印をつけたいときは els も（省くと、印はつかない）
 *     // ② きまり
 *     const midline: Rule = ({ d, know, say: tell }) => {
 *       for (const t of d.allTris())
 *         for (const i of [0, 1, 2]) {
 *           const [a, b, c] = [0, 1, 2].map((k) => names(t)[(i + k) % 3]);
 *           for (const m of d.between(a, b))
 *             for (const n of d.between(a, c)) {
 *               const from = [eqS(a + m, b + m), eqS(a + n, c + n)];                       // もとになる事実
 *               if (!d.drawn(m, n) || !from.every(know)) continue;                          // 図に線があって、ぜんぶ分かっているときだけ
 *               const by: By = { r: 'midline', t: '{*}、中点連結定理から、', from };          // t は、答案に書く根拠
 *               tell(parL(m + n, b + c), by);
 *               tell(halfS(m + n, b + c), by);
 *             }
 *         }
 *     };
 *     // ③ 言葉（問いの選択肢・手の名前・1文の説明・「なぜ？」・まちがいの候補）
 *     defineRule('midline', { word: '中点連結定理', src: '中点連結定理', label: '中点連結定理を使う', desc: …, ng: ['given', 'alt', 'look'], reply: …, why: … });
 *     // ④ たばにして渡す
 *     const MID: Pack = { rules: [midline] };       prepare(src, givens, goal, [BASE, MID])
 *
 *   根拠の文 t の中の記号
 *     {*}  使った事実の番号（「①、②より」）        {0} {1}  その事実（「①より」。番号の無い仮定なら「$AB//CD$ より」）
 *     {&}  番号か式をならべる（「$BE⊥AC$、②より」）   {#0} {#1}  「より」をつけずに、番号か式だけ        {=}  同じ大きさの角（仮定の文で言いきる）
 *     mute は「使ったけれど、1行として書き出さない事実」、w は手間（省くと 1。小さいほど先に使われる）、more は途中の式、show は結論の書き方。
 *     途中の式1つずつに、ちがう根拠を書くときは moreBy（SUM のたばが見本）。角の名前は、前の行に出た書き方に、自動でそろう。
 *   条件を足す（直角三角形の合同条件・相似条件のように「…から、△≡△」と書くもの）
 *     きまりでは say(congT(a, b), { r: 'cong', cond: '名前', t: `{*}、${COND['名前']}から、`, from: 使った事実 })（相似は simT と r: 'sim'）、
 *     言葉は defineCond('名前', { text, of: 'cong' か 'sim', desc, ng, why })。13 章の RIGHT と SIM が見本。
 *   図形の種類を足す：defineShape('台形', (p, 大きさ) => [ずれ, …])。 → isA('ABCD', '台形')
 *   同じ名前で2回書くと、あとの言葉になる。ほかの単元と名前がぶつからないように、読みこむときに1回だけ書く。
 *
 * ---- できること ----
 *   ・2段の証明（1組めの合同 → 新しく分かったこと → 2組めの合同）。同じ「なぜ？」は、2回めからは出さない。
 *   ・同じ角に、いくつも名前があるとき（∠AOC と ∠BOC など）の、同じ角の見分け。答案では、いま見ている三角形の頂点の名前で書く。
 *   ・使わなかった仮定（proof.unused）を知る。遠回りな道と近い道があるときは、手間の少ないほうをえらぶ。
 *   ・仮定が足りないときの途中式（writeShort）：材料を数える → 条件に当てはまらない → 図を動かすとくずれる → 何を足せばよいか。
 *
 * ---- できないこと・気をつけること ----
 *   ・補助線は、自分では見つけない。要る補助線は、はじめから Diagram に入れておく（図には、part で、ひいてから見せる）。
 *   ・sway が null でも「いつも成り立つ」とは言えない（くずれる形を、見つけられなかっただけのことがある）。まだ習っていないきまりで
 *     言えるだけのこともある。だから writeShort は、くずれる形が無いとき「この条件だけでは、証明できない」と、ひかえめに言う。
 *   ・三角形は、図（pts）で本当に合同（相似）に見える組だけを調べる。仮定に合わせる前の図を Prover に渡すと、何も見つからない。
 *   ・比の式は、対応する辺どうし（AD:AB＝AE:AC）の形だけ。となり合う辺の比（AD:AE＝AB:AC）は、使う単元で書きかえる。
 *   ・writeShort の言葉は、わたした packs に合わせて変わる（RIGHT なら直角三角形の合同条件、SIM なら相似条件、PARA なら平行四辺形になる条件も）。
 *     きまりのたばを足すときは、Pack の tell に、見落としやすい材料の名前（「底角」など）を書いておく。
 *   ・writeShort で見くらべる三角形は、結論の辺や角が入っている組。平行・垂直が結論のときなど、ちがう組にしたければ pair で決める。
 *   ・印がこみ合う図では、弧や □ が点の名前にふれることがある（よけるのは「？」と長さの数だけ）。dir（名前の向き）と show（印を減らす）で直す。
 *   ・点が動いて、つながりが変わる図（点が、辺から延長の上に出るなど）は、Diagram をべつに書く（たし算がひき算に変わるなど、答案も変わる）。
 *
 * ---- テストに入れるとよいこと ----
 *   どの仮定の組でも、prover.odd が空・checkProof が空・answerOf が思ったとおりの文・lintSolution が空（tests/themes/congruent.test.ts に例）。 */
import { add, angleAt, bounds, centroid, circumcenter, cross, dirOf, dist, dot, lerpP, mul, polar, signedArea, sub, unit, type P2 } from '../figure/geom.ts';
import { ang, angTxt, circ, dim, dotp, labelOf, labelRect, poly, sceneHeight, seg, transform, txt, vtxFree, type El, type Pen, type Scene, type TxtEl } from '../figure/scene.ts';
import { mWidth, mx, plain } from '../math/m.ts';
import { choose, type Builder } from './build.ts';
import { eq, left, say, type Line } from './line.ts';
import { seeded } from './rng.ts';
import type { Quiz, Why } from './theme.ts';

/* ================================================================
 * 1. 図のつながり（Diagram → Dia）
 * ================================================================ */

export interface Diagram {
  /** 点の名前と、見本の場所。名前は大文字1つ（A′ のように ′ をつけてもよい） */
  pts: Readonly<Record<string, P2>>;
  /** 一直線にならぶ点（3点以上のときだけ。ならぶ順に 'AOB'） */
  lines?: readonly string[];
  /** 図に引いてある線分（'AB'）。直線の上の小さい線分（AO・OB）は、lines があれば書かなくてよい */
  segs: readonly string[];
  /** 合同や相似を考える三角形（答案に書きたい頂点の順で）。省くと、3辺が引いてある三角形をぜんぶ */
  tris?: readonly string[];
  /** 点の名前を置く向き（度。0 が右、90 が上）。省くと、まわりの線に重ならない所に自動で置く。印と重なってしまう点だけに書く */
  dir?: Readonly<Record<string, number>>;
  /** 角を1文字で書かない頂点（'∠A' ではなく '∠BAC' と書く） */
  long?: string;
  /** 円。on は円の上の点（まわる順に）、o は中心の点（図に中心をかかないときは省く）。円は、図に自動でかかれる */
  circles?: readonly { on: string; o?: string }[];
}
/** 点の名前に分ける（'AB′C' → A, B′, C） */
export const names = (s: string): string[] => s.match(/[A-Z]′*/g) ?? [];
const pair = (a: string, b: string): string => (a < b ? a + b : b + a);

/** 図のつながりだけで決まることは、1回だけ調べて、とっておく */
const store = new WeakMap<Diagram, Map<string, readonly string[]>>();
function kept(src: Diagram, k: string, f: () => readonly string[]): readonly string[] {
  const m = store.get(src) ?? new Map<string, readonly string[]>();
  store.set(src, m);
  const v = m.get(k) ?? f();
  m.set(k, v);
  return v;
}
/** 図のつながりと、いまの点の場所。同じつながりで場所だけ変えるときは at(場所) */
export class Dia {
  readonly src: Diagram;
  readonly pts: readonly string[];
  readonly lines: readonly (readonly string[])[];
  readonly tris: readonly string[];
  P: Readonly<Record<string, P2>>;
  /** 図の大きさ（長さのずれを、これでわって比べる） */
  size: number;
  private readonly on = new Map<string, readonly string[]>();
  private readonly drawnSet = new Set<string>();
  private readonly raysOf = new Map<string, string[]>();
  /** 角の鍵（つながりだけで決まるので、1回だけ作って、とっておく） */
  private readonly keys = new Map<string, string>();

  constructor(src: Diagram) {
    this.src = src;
    this.P = src.pts;
    this.pts = Object.keys(src.pts);
    this.lines = (src.lines ?? []).map(names);
    this.size = sizeOf(src.pts);
    for (const L of this.lines) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) this.on.set(pair(L[i], L[j]), L);
    /* 引いてある線：直線の上は、となりどうしの小さいすき間に分けて、うまっているかを見る */
    const gap = new Set<string>();
    for (const s of src.segs) {
      const [p, q] = names(s);
      if (!src.pts[p] || !src.pts[q]) throw new Error(`図に無い点の線分：${s}`);
      const L = this.lineOf(p, q);
      if (!L) this.drawnSet.add(pair(p, q));
      else for (let i = Math.min(L.indexOf(p), L.indexOf(q)); i < Math.max(L.indexOf(p), L.indexOf(q)); i++) gap.add(pair(L[i], L[i + 1]));
    }
    for (const L of this.lines)
      for (let i = 0; i < L.length; i++)
        for (let j = i + 1; j < L.length; j++) {
          let ok = true;
          for (let k = i; k < j; k++) ok &&= gap.has(pair(L[k], L[k + 1]));
          if (ok) this.drawnSet.add(pair(L[i], L[j]));
        }
    for (const o of this.pts) {
      const r = new Set<string>();
      for (const x of this.pts) if (x !== o && this.drawn(o, x)) r.add(this.ray(o, x));
      this.raysOf.set(o, [...r]);
    }
    this.tris = src.tris ?? this.findTris();
  }
  /** 同じつながりで、点の場所だけ変えた図 */
  at(P: Readonly<Record<string, P2>>): Dia {
    const d = Object.create(Dia.prototype) as Dia;
    Object.assign(d, this, { P, size: sizeOf(P) });
    return d;
  }
  /** 図に引いてある線でできる三角形ぜんぶ（tris は、答案で使うものだけにしぼってあることがある） */
  allTris(): readonly string[] {
    return kept(this.src, 'tri', () => this.findTris());
  }
  /** 図に引いてある線でできる、へこみの無い四角形ぜんぶ（'ABCD' のように、まわる順に。いちばん若い文字から始める） */
  quads(): readonly string[] {
    return kept(this.src, 'quad', () => {
      const out: string[] = [],
        p = [...this.pts].sort(),
        P = this.src.pts;
      const turn = (a: string, b: string, c: string): number => {
        const x = cross(unit(sub(P[b], P[a])), unit(sub(P[c], P[b])));
        return Math.abs(x) < 1e-6 ? 0 : Math.sign(x);
      };
      for (let i = 0; i < p.length; i++)
        for (let j = i + 1; j < p.length; j++)
          for (let k = j + 1; k < p.length; k++)
            for (let l = k + 1; l < p.length; l++)
              for (const q of [
                [p[i], p[j], p[k], p[l]],
                [p[i], p[j], p[l], p[k]],
                [p[i], p[k], p[j], p[l]],
              ]) {
                const at = (n: number): string => q[n % 4];
                const t = [0, 1, 2, 3].map((n) => (this.drawn(at(n), at(n + 1)) ? turn(at(n), at(n + 1), at(n + 2)) : 0));
                if (t[0] && t.every((x) => x === t[0])) out.push(q.join(''));
              }
      return out;
    });
  }
  /** 円の中心と半径 */
  circleOf(c: { on: string; o?: string }): { c: P2; r: number } {
    const on = names(c.on);
    const o = c.o ? this.P[c.o] : circumcenter(this.P[on[0]], this.P[on[1]], this.P[on[2]]);
    return { c: o, r: dist(o, this.P[on[0]]) };
  }
  private findTris(): string[] {
    const out: string[] = [],
      p = this.pts;
    for (let i = 0; i < p.length; i++)
      for (let j = i + 1; j < p.length; j++)
        for (let k = j + 1; k < p.length; k++) {
          const L = this.lineOf(p[i], p[j]);
          if (L?.includes(p[k])) continue;
          if (this.drawn(p[i], p[j]) && this.drawn(p[j], p[k]) && this.drawn(p[k], p[i])) out.push(p[i] + p[j] + p[k]);
        }
    return out;
  }
  /** 2点をふくむ直線（3点以上のものだけ。無ければ null） */
  lineOf(a: string, b: string): readonly string[] | null {
    return this.on.get(pair(a, b)) ?? null;
  }
  /** 線分 ab のとちゅうにある点（a から b へ、ならぶ順に。両はしは入れない） */
  between(a: string, b: string): readonly string[] {
    const L = this.lineOf(a, b);
    if (!L) return [];
    const [i, j] = [L.indexOf(a), L.indexOf(b)];
    return i < j ? L.slice(i + 1, j) : L.slice(j + 1, i).reverse();
  }
  /** その線分が、図に引いてあるか */
  drawn(a: string, b: string): boolean {
    return this.drawnSet.has(pair(a, b));
  }
  /** 図に引いてある線分の一覧（直線の上は、となりどうしに分けたもの） */
  get edges(): [string, string][] {
    return [...this.drawnSet].map((s) => names(s) as [string, string]).filter(([a, b]) => {
      const L = this.lineOf(a, b);
      return !L || Math.abs(L.indexOf(a) - L.indexOf(b)) === 1;
    });
  }
  /** 半直線 OX を、いちばん近い点で表す（∠AOC と ∠BOC が同じ角になるのは、A と B が O から見て同じ側の一直線にあるとき） */
  ray(o: string, x: string): string {
    const L = this.lineOf(o, x);
    if (!L) return x;
    const i = L.indexOf(o);
    return L[i + (L.indexOf(x) > i ? 1 : -1)];
  }
  /** 点 o から出ている線（それぞれ、いちばん近い点の名前で） */
  rays(o: string): readonly string[] {
    return this.raysOf.get(o) ?? [];
  }
  /** 直線の名前（同じ直線なら同じになる） */
  lineId(s: string): string {
    const [a, b] = names(s);
    return this.lineOf(a, b)?.join('') ?? pair(a, b);
  }
  segKey(s: string): string {
    const [a, b] = names(s);
    return pair(a, b);
  }
  angKey(s: string): string {
    const old = this.keys.get(s);
    if (old) return old;
    const [a, o, b] = names(s);
    const k = `${o}:${[this.ray(o, a), this.ray(o, b)].sort().join('')}`;
    this.keys.set(s, k);
    return k;
  }
  /** 角の書き方。その頂点に角が1つしかなければ ∠B、いくつもあれば ∠ABC */
  angName(s: string): string {
    const o = names(s)[1];
    return this.rays(o).length === 2 && !this.src.long?.includes(o) ? `∠${o}` : `∠${s}`;
  }
  /** 線分の書き方。図に 'PM' と書いてあれば PM、無ければアルファベット順 */
  segName(s: string): string {
    const [a, b] = names(s);
    return this.src.segs.includes(a + b) ? a + b : this.src.segs.includes(b + a) ? b + a : pair(a, b);
  }
  /** 角の書き方を、アルファベット順の向きにそろえる（∠CBA → ∠ABC） */
  angSort(s: string): string {
    const [a, o, b] = names(s);
    return a < b ? s : b + o + a;
  }
  len(s: string): number {
    const [a, b] = names(s);
    return dist(this.P[a], this.P[b]);
  }
  deg(s: string): number {
    const [a, o, b] = names(s);
    return angleAt(this.P[a], this.P[o], this.P[b]);
  }
  poly(s: string): P2[] {
    return names(s).map((n) => this.P[n]);
  }
}
const sizeOf = (P: Readonly<Record<string, P2>>): number => {
  const b = bounds(Object.values(P));
  return Math.hypot(b.x1 - b.x0, b.y1 - b.y0) || 1;
};

/* ================================================================
 * 2. 事実（Fact）
 * ================================================================ */

/** 事実：「AO＝BO」「∠A＝∠B」「AC // DB」「△AOC≡△BOD」など。k は種類。作るときは、下の eqS・eqA … を使う */
export interface Fact {
  k: string;
  a: string;
  b?: string;
  c?: string;
  d?: string;
  /** 数（角の度など） */
  v?: number;
  /** 図形の種類など */
  n?: string;
  /** 長さを文字で書くときの、書き方（mx。'x' や 'x+2'） */
  t?: string;
}
/** 辺＝辺 */
export const eqS = (a: string, b: string): Fact => ({ k: 'seg', a, b });
/** 角＝角（まん中が頂点。'AOC'） */
export const eqA = (a: string, b: string): Fact => ({ k: 'ang', a, b });
/** 角＝ v° */
export const degA = (a: string, v: number): Fact => ({ k: 'deg', a, v });
/** 平行 */
export const parL = (a: string, b: string): Fact => ({ k: 'par', a, b });
/** 垂直 */
export const perpL = (a: string, b: string): Fact => ({ k: 'perp', a, b });
/** △a ≡ △b（対応する頂点の順に） */
export const congT = (a: string, b: string): Fact => ({ k: 'cong', a, b });
/** △a ∽ △b（対応する頂点の順に） */
export const simT = (a: string, b: string): Fact => ({ k: 'sim', a, b });
/** 辺の比 a:b＝c:d。a と b、c と d に、対応する辺を書く（AD:AB＝AE:AC なら ratioF('AD', 'AB', 'AE', 'AC')） */
export const ratioF = (a: string, b: string, c: string, d: string): Fact => ({ k: 'ratio', a, b, c, d });
/** かけ算の形 a×b＝c×d（AB²＝BD×BC なら prodF('AB', 'AB', 'BD', 'BC')） */
export const prodF = (a: string, b: string, c: string, d: string): Fact => ({ k: 'prod', a, b, c, d });
/** 辺の長さ。図の座標の1を、1cm（書かなければ、ただの1）とみる。
 *  v に 'x'・'x+2' のような文字（mx の記法）を書くと、図の辺に、その文字が出る。まだ分からない長さなので、図の形を決めるのにも、辺の比を出すのにも使わない */
export const lenS = (a: string, v: number | string, unit: string = ''): Fact => ({ k: 'len', a, ...(typeof v === 'number' ? { v } : { t: v }), ...(unit ? { n: unit } : {}) });
/** 図形の種類：isA('ABCD', '平行四辺形')、isA('ABC', '二等辺三角形')。頂点は、まわる順に */
export const isA = (a: string, n: string): Fact => ({ k: 'is', a, n });

/** 事実の種類ごとの決まり。あとから defineFact で足せる */
export interface FactDef {
  /** 同じことなら同じ文字になる鍵（AB＝CD と DC＝BA は同じ） */
  key(d: Dia, f: Fact): string;
  /** 式（mx の記法） */
  mx(d: Dia, f: Fact): string;
  /** 文（rich）で書くとき（省くと、式のまま）。w は、式の部分を $…$ でかこむ（色もつく）。
   *  「△ABC は二等辺三角形である」のように長いものを1つの式にすると、せまい画面で折り返せずに、はみ出すため */
  text?(d: Dia, f: Fact, w: (m: string) => string): string;
  /** 数値でのずれ（ぜんぶ 0 なら成り立つ）。長さは図の大きさでわり、角は度を 60 でわるくらいの大きさにそろえる */
  err(d: Dia, f: Fact): number[];
  /** 図につける印（省くと、印はつかない）。部品の id は、渡された id で始める */
  els?(d: Dia, f: Fact, id: string, m: Mark): El[];
}
const DEF: Record<string, FactDef> = {
  seg: {
    key: (d, f) => [d.segKey(f.a), d.segKey(f.b!)].sort().join('='),
    mx: (_, f) => `${f.a}=${f.b}`,
    err: (d, f) => [(d.len(f.a) - d.len(f.b!)) / d.size],
  },
  ang: {
    key: (d, f) => [d.angKey(f.a), d.angKey(f.b!)].sort().join('='),
    mx: (d, f) => angPair(d, f.a, f.b!),
    err: (d, f) => [(d.deg(f.a) - d.deg(f.b!)) / 60],
  },
  deg: {
    key: (d, f) => `${d.angKey(f.a)}=${f.v}`,
    mx: (d, f) => `${d.angName(f.a)}=${f.v}°`,
    err: (d, f) => [(d.deg(f.a) - f.v!) / 60],
  },
  par: {
    key: (d, f) => [d.lineId(f.a), d.lineId(f.b!)].sort().join('//'),
    mx: (_, f) => `${f.a}//${f.b}`,
    err: (d, f) => [cross(dirS(d, f.a), dirS(d, f.b!))],
  },
  perp: {
    key: (d, f) => [d.lineId(f.a), d.lineId(f.b!)].sort().join('⊥'),
    mx: (_, f) => `${f.a}⊥${f.b}`,
    err: (d, f) => [dot(dirS(d, f.a), dirS(d, f.b!))],
  },
  cong: {
    key: (_, f) => triKey(f),
    mx: (_, f) => `△${f.a}≡△${f.b}`,
    err: (d, f) => sidesOf(f.a, f.b!).map((s) => DEF.seg.err(d, s)[0]),
  },
  sim: {
    key: (_, f) => triKey(f),
    mx: (_, f) => `△${f.a}∽△${f.b}`,
    err: (d, f) => {
      const r = sidesOf(f.a, f.b!).map((s) => Math.log(d.len(s.a) / d.len(s.b!)));
      return [r[0] - r[1], r[1] - r[2]];
    },
  },
  ratio: {
    /* a:b＝c:d は、a×d＝b×c と同じこと。書き方がちがっても、同じ鍵になる */
    key: (d, f) => prodKey(d, f.a, f.d!, f.b!, f.c!),
    mx: (_, f) => `${f.a}:${f.b}=${f.c}:${f.d}`,
    err: (d, f) => [Math.log(d.len(f.a) / d.len(f.b!)) - Math.log(d.len(f.c!) / d.len(f.d!))],
  },
  prod: {
    key: (d, f) => prodKey(d, f.a, f.b!, f.c!, f.d!),
    mx: (d, f) => [[f.a, f.b!], [f.c!, f.d!]].map(([x, y]) => (d.segKey(x) === d.segKey(y) ? `${x}^2` : `${x}×${y}`)).join('='),
    err: (d, f) => [Math.log(d.len(f.a) * d.len(f.b!)) - Math.log(d.len(f.c!) * d.len(f.d!))],
  },
  /* 長さの分かっている2辺の比：a:b＝c:d（数）＝n（いちばん簡単な比） */
  rate: {
    key: (d, f) => [d.segKey(f.a), d.segKey(f.b!)].sort().join(':'),
    mx: (_, f) => `${f.a}:${f.b}=${f.c}:${f.d}${f.n === `${f.c}:${f.d}` ? '' : `=${f.n}`}`,
    err: (d, f) => [Math.log(d.len(f.a) / d.len(f.b!)) - Math.log(f.v!)],
  },
  len: {
    key: (d, f) => `${d.segKey(f.a)}=${f.t ?? f.v}`,
    mx: (_, f) => `${f.a}=${f.t && f.n && /[+\-−]/.test(f.t) ? `(${f.t})` : (f.t ?? f.v)}${f.n ? `'${f.n}'` : ''}`,
    /* 文字で書いた長さは、どんな長さでもよい（ずれは無い） */
    err: (d, f) => (f.v === undefined ? [] : [(d.len(f.a) - f.v) / d.size]),
  },
  is: {
    key: (_, f) => `${names(f.a).sort().join('')} ${f.n}`,
    mx: (_, f) => `${names(f.a).length === 3 ? `△${f.a}` : `"四角形"${f.a}`}"は${f.n}である"`,
    text: (_, f, w) => `${names(f.a).length === 3 ? w(`△${f.a}`) : `四角形 ${w(f.a)}`} は${f.n}である`,
    err: (d, f) => (SHAPE[f.n!] ?? fail(`図形の種類「${f.n}」が無い（defineShape で足す）`))(d.poly(f.a), d.size),
  },
};
const prodKey = (d: Dia, a: string, b: string, x: string, y: string): string => [[a, b], [x, y]].map((s) => s.map((t) => d.segKey(t)).sort().join('×')).sort().join('=');
/** 図形の種類ごとの、数値でのずれ（ぜんぶ 0 なら、その図形）。p は頂点の場所、s は図の大きさ */
type ShapeErr = (p: readonly P2[], s: number) => number[];
const half4 = (p: readonly P2[], s: number): number[] => [0, 1].map((i) => (p[0][i] + p[2][i] - p[1][i] - p[3][i]) / s);
const SHAPE: Record<string, ShapeErr> = {
  二等辺三角形: (p, s) => [[0, 1, 2].map((i) => (dist(p[i], p[(i + 1) % 3]) - dist(p[i], p[(i + 2) % 3])) / s).sort((x, y) => Math.abs(x) - Math.abs(y))[0]],
  正三角形: (p, s) => [0, 1].map((i) => (dist(p[i], p[(i + 1) % 3]) - dist(p[i], p[(i + 2) % 3])) / s),
  直角三角形: (p) => [[0, 1, 2].map((i) => (angleAt(p[(i + 1) % 3], p[i], p[(i + 2) % 3]) - 90) / 60).sort((x, y) => Math.abs(x) - Math.abs(y))[0]],
  平行四辺形: half4,
  長方形: (p, s) => [...half4(p, s), dot(unit(sub(p[1], p[0])), unit(sub(p[3], p[0])))],
  ひし形: (p, s) => [...half4(p, s), (dist(p[0], p[1]) - dist(p[0], p[3])) / s],
  正方形: (p, s) => [...half4(p, s), (dist(p[0], p[1]) - dist(p[0], p[3])) / s, dot(unit(sub(p[1], p[0])), unit(sub(p[3], p[0])))],
};
/** 図形の種類を足す（使う側の単元で、読みこむときに1回だけ） */
export const defineShape = (n: string, err: ShapeErr): void => {
  SHAPE[n] = err;
};
/** 事実の種類を足す（使う側の単元で、読みこむときに1回だけ） */
export const defineFact = (k: string, def: FactDef): void => {
  DEF[k] = def;
};
const def = (f: Fact): FactDef => DEF[f.k] ?? fail(`事実の種類「${f.k}」が無い（defineFact で足す）`);
const fail = (m: string): never => {
  throw new Error(m);
};
const dirS = (d: Dia, s: string): P2 => {
  const [a, b] = names(s);
  return unit(sub(d.P[b], d.P[a]));
};
/** 2つの角の書き方。片方でも3文字なら、両方3文字にそろえる（共通な角のときも、どの三角形の角か分かるように3文字） */
function angPair(d: Dia, a: string, b: string): string {
  const x = d.angName(a),
    y = d.angName(b);
  return x.length > 2 && y.length > 2 ? `${x}=${y}` : d.angKey(a) === d.angKey(b) || x.length > 2 || y.length > 2 ? `∠${a}=∠${b}` : `${x}=${y}`;
}
/** 三角形の対応を、書く順によらない鍵にする */
function triKey(f: Fact): string {
  const a = names(f.a),
    b = names(f.b!);
  const m1 = a.map((x, i) => x + b[i]).sort().join(''),
    m2 = b.map((x, i) => x + a[i]).sort().join('');
  return [m1, m2].sort()[0];
}
/** 対応する2つの線分の書き方：1つめを読みやすい向きにして、2つめも同じ向きにそろえる */
const tidyS = (d: Dia, f: Fact): Fact => {
  const [a, b] = names(f.a);
  return d.segName(f.a) === a + b ? f : { ...f, a: b + a, b: names(f.b!).reverse().join('') };
};
const tidyA = (d: Dia, f: Fact): Fact => (d.angSort(f.a) === f.a ? f : { ...f, a: d.angSort(f.a), b: names(f.b!).reverse().join('') });
/** 比の式：EA:BA のように、どちらも読みにくい向きなら、そろって逆にする（AE:AB）。
 *  片方だけを逆にすると、どの頂点とどの頂点が対応するのかが読みとれなくなるので、片方だけのときは、そのまま */
const tidyR = (d: Dia, f: Fact): Fact => {
  const back = (s: string): string => names(s).reverse().join('');
  const two = (x: string, y: string): [string, string] => (d.segName(x) !== x && d.segName(y) !== y ? [back(x), back(y)] : [x, y]);
  const [a, b] = two(f.a, f.b!),
    [c, e] = two(f.c!, f.d!);
  return { ...f, a, b, c, d: e };
};
/** 対応する辺・角の書き方をととのえる（対応の順は、くずさない）。かけ算の式は、対応の順が無いので、1本ずつ読みやすい向きにする */
export const tidy = (d: Dia, f: Fact): Fact => {
  if (f.k === 'seg' || f.k === 'rate') return tidyS(d, f);
  if (f.k === 'ang') return tidyA(d, f);
  if (f.k === 'ratio') return tidyR(d, f);
  return f.k === 'prod' ? { ...f, a: d.segName(f.a), b: d.segName(f.b!), c: d.segName(f.c!), d: d.segName(f.d!) } : f;
};
/** 対応する3組の辺・3組の角（書く順をそろえて） */
export const sidesOf = (a: string, b: string): Fact[] => {
  const x = names(a),
    y = names(b);
  return [0, 1, 2].map((i) => eqS(x[i] + x[(i + 1) % 3], y[i] + y[(i + 1) % 3]));
};
export const anglesOf = (a: string, b: string): Fact[] => {
  const x = names(a),
    y = names(b);
  return [0, 1, 2].map((i) => eqA(x[(i + 2) % 3] + x[i] + x[(i + 1) % 3], y[(i + 2) % 3] + y[i] + y[(i + 1) % 3]));
};
export const factKey = (d: Dia, f: Fact): string => `${f.k} ${def(f).key(d, f)}`;
/** 事実を式（mx）にする */
export const factMx = (d: Dia, f: Fact): string => def(f).mx(d, f);
/** 事実を、画面の文（rich）にする。ふつうは、式を $…$ でかこむだけ。「△ABC は二等辺三角形である」は、名前だけを式にした文になる
 *  （途中で折り返せるように）。pen を書くと、式に色がつく */
export const factText = (d: Dia, f: Fact, pen?: Pen): string => {
  const w = (m: string): string => (pen ? `$#${pen}{${m}}$` : `$${m}$`);
  return def(f).text?.(d, f, w) ?? w(factMx(d, f));
};
/** 文の中に入れるときの形。式は、後ろに空きをつける。文で書く事実は、どこまでが1つか分かるように「」でかこむ */
const inText = (d: Dia, f: Fact): string => (def(f).text ? `「${factText(d, f)}」` : `${factText(d, f)} `);
/** 数値でのずれのうち、いちばん大きいもの */
export const factErr = (d: Dia, f: Fact): number => Math.max(...def(f).err(d, f).map(Math.abs));
/** その図で、数値として成り立つか */
export const holds = (d: Dia, f: Fact, tol: number = 1e-6): boolean => factErr(d, f) < tol;
/** 同じ辺・同じ角（共通な辺・共通な角） */
export const isCommon = (d: Dia, f: Fact): boolean => (f.k === 'seg' && d.segKey(f.a) === d.segKey(f.b!)) || (f.k === 'ang' && d.angKey(f.a) === d.angKey(f.b!));

/* ================================================================
 * 3. 仮定（Given）
 * ================================================================ */

export interface Given {
  /** 問題文に書く言い方（rich）。例：'$AO=BO$'、'点 $M$ は線分 $AB$ の中点' */
  t: string;
  /** ここから分かる事実 */
  f: readonly Fact[];
  /** 答案に書く根拠（rich）。省くと '仮定より、' */
  why?: string;
  /** 図に印をつける事実（省くと f ぜんぶ）。正三角形のように f が多いときに、印を少なくする */
  show?: readonly Fact[];
}
/** 事実をそのまま仮定にする（問題文の言い方も、式のまま） */
export const given = (d: Dia, f: Fact, t?: string, why?: string): Given => ({ t: t ?? factText(d, f), f: [f], ...(why ? { why } : {}) });

/* ================================================================
 * 4. きまり（Rule）
 * ================================================================ */

/** 新しく言えることの、根拠 */
export interface By {
  /** きまりの名前（'vert' 対頂角 など。問いを作るときに見る） */
  r: string;
  /** 答案に書く根拠の文（rich）。{0} {1}… は from の何番目かの事実（「①より」か「$AB//CD$ より」）、{*} は from ぜんぶの番号（「①、②、③より」）、{&} は from ぜんぶ（番号か式。「$BE⊥AC$、$CD⊥AB$ より」）、{#0} は「より」をつけない番号か式に置きかわる */
  t: string;
  /** もとになった事実。同じ辺・同じ角を書くと「共通」として数える */
  from: readonly Fact[];
  /** 使ったけれど、1行として書き出さない事実（根拠の文の中で言いきるもの。「$∠D=90°$ だから、」など） */
  mute?: readonly Fact[];
  /** 手間の大きさ（省くと 1）。同じことを言うのに道がいくつもあるとき、合計がいちばん小さい道をえらぶ */
  w?: number;
  /** 合同・相似で使った条件の名前（'sss' など） */
  cond?: string;
  /** 根拠の文と結論のあいだに書く、途中の式（mx）。左辺は {a}・{b} と書くと、結論の左がわ・右がわと同じ書き方になる（'{a}=60°+∠DCE'） */
  more?: readonly string[];
  /** 途中の式1つずつの根拠（rich。more と同じ数）。書くと「t・1つめの根拠 → 1つめの式 → 2つめの根拠 → 2つめの式」とならぶ。どの式も同じ根拠なら、t に1回だけ書く */
  moreBy?: readonly string[];
  /** 結論の書き方を変えたいとき（mx）。{f} は、いまの三角形の頂点の名前で書いた式になる。例：'{f}=90°' → ∠AEB=∠ADC=90° */
  show?: string;
}
export interface Ctx {
  d: Dia;
  /** もう分かっている事実か（同じ辺・同じ角も、分かっているとみなす） */
  know(f: Fact): boolean;
  /** 種類が k の、分かっている事実 */
  all(k: string): readonly Fact[];
  /** 新しく言えることを出す */
  say(f: Fact, by: By): void;
}
export type Rule = (c: Ctx) => void;
/** きまりのたば。単元ごとに要るものを足す */
export interface Pack {
  rules: readonly Rule[];
  /** 仮定が足りないときの文（writeShort）に出す言葉。easy：仮定に書いてなくても使える、見落としやすい材料。cond：ふえる合同条件の、短い言い方 */
  tell?: { easy?: readonly string[]; cond?: readonly string[] };
}

/** 合同条件の言葉 */
export const COND: Record<string, string> = {
  sss: '3組の辺がそれぞれ等しい',
  sas: '2組の辺とその間の角がそれぞれ等しい',
  asa: '1組の辺とその両端の角がそれぞれ等しい',
};

const PERM = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];
/** 図の三角形の組と、対応のさせ方をぜんぶ。ok で、数値として合うものだけにしぼる（しぼらないと、組の数がとても多くなる） */
export function eachPair(d: Dia, ok: (a: string, b: string) => boolean, f: (a: string, b: string) => void): void {
  for (let i = 0; i < d.tris.length; i++)
    for (let j = i + 1; j < d.tris.length; j++) {
      const y = names(d.tris[j]);
      for (const p of PERM) {
        const b = p.map((k) => y[k]).join('');
        if (ok(d.tris[i], b)) f(d.tris[i], b);
      }
    }
}
/** 辺や角を2つに分ける所（全体 = 前 + 後） */
interface Split {
  all: string;
  p: string;
  q: string;
}
const memo = new WeakMap<Diagram, { pairs: [string, string][]; ang: Split[]; seg: Split[]; flat: Split[] }>();
/** 図から決まること（合同に見える三角形の組、角や線分の分かれ目）。形が変わっても同じなので、1回だけ調べる */
const pairMemo = new WeakMap<Dia, [string, string][]>();
/** 図のつながりから決まること */
function shapeOf(d: Dia): { pairs: [string, string][]; ang: Split[]; seg: Split[]; flat: Split[] } {
  let pairs = pairMemo.get(d);
  if (!pairs) {
    const list: [string, string][] = [];
    eachPair(
      d,
      (a, b) => factErr(d, congT(a, b)) < 1e-6,
      (a, b) => list.push([a, b]),
    );
    pairs = list;
    pairMemo.set(d, pairs);
  }
  const old = memo.get(d.src);
  if (old) return { ...old, pairs };
  const angs: Split[] = [],
    flat: Split[] = [],
    segs: Split[] = [];
  for (const o of d.pts) {
    const r = d.rays(o),
      dir = (x: string): number => dirOf(d.P[o], d.P[x]);
    for (const x of r)
      for (const y of r) {
        if (x >= y) continue;
        for (const m of r) {
          if (m === x || m === y) continue;
          const w = angleAt(d.P[x], d.P[o], d.P[y]),
            u = angleAt(d.P[x], d.P[o], d.P[m]),
            v = angleAt(d.P[m], d.P[o], d.P[y]);
          const L = d.lineOf(x, y);
          if (L && L.includes(o)) flat.push({ all: x + o + y, p: x + o + m, q: y + o + m });
          else if (Math.abs(u + v - w) < 1e-6 && Math.abs(dir(x) - dir(m)) > 1e-6) angs.push({ all: x + o + y, p: x + o + m, q: m + o + y });
        }
      }
  }
  for (const L of d.lines) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) for (let k = j + 1; k < L.length; k++) segs.push({ all: L[i] + L[k], p: L[i] + L[j], q: L[j] + L[k] });
  const v = { pairs, ang: angs, seg: segs, flat };
  memo.set(d.src, v);
  return v;
}

interface Twins {
  ang: (readonly [Split, Split])[];
  seg: (readonly [Split, Split])[];
  /** 一直線の角（180°）を2つに分けた所 */
  flat: (readonly [Split, Split])[];
}
const twinMemo = new WeakMap<Dia, Twins>();
/** 分かれ目の組のうち、全体も、部分どうしも、同じ大きさのもの（たす・ひくで等しいと言えるのは、この中だけ。ぜんぶの組を調べると、とても時間がかかる） */
function twinsOf(d: Dia): Twins {
  const old = twinMemo.get(d);
  if (old) return old;
  const sh = shapeOf(d);
  const pick = (S: readonly Split[], size: (s: string) => number, tol: number, self: boolean = false): (readonly [Split, Split])[] => {
    const M = S.map((s) => ({ s, t: { all: s.all, p: s.q, q: s.p }, all: size(s.all), p: size(s.p), q: size(s.q) }));
    const out: (readonly [Split, Split])[] = [];
    for (let i = 0; i < M.length; i++)
      for (let j = self ? i : i + 1; j < M.length; j++) {
        const [x, y] = [M[i], M[j]];
        if (Math.abs(x.all - y.all) > tol) continue;
        const same = Math.abs(x.p - y.p) < tol,
          cross2 = Math.abs(x.p - y.q) < tol;
        if (same) out.push([x.s, y.s]);
        if (cross2) out.push([x.s, y.t], [x.t, y.s]);
        if (same) out.push([x.t, y.t]);
      }
    return out;
  };
  const deg = (s: string): number => d.deg(s);
  const v = { ang: pick(sh.ang, deg, 0.01), seg: pick(sh.seg, (s) => d.len(s), 1e-4 * d.size), flat: pick(sh.flat, deg, 0.01, true) };
  twinMemo.set(d, v);
  return v;
}

/** 対頂角 */
const vert: Rule = ({ d, say: tell }) => {
  for (const o of d.pts) {
    const on = d.lines.filter((L) => L.indexOf(o) > 0 && L.indexOf(o) < L.length - 1);
    for (let i = 0; i < on.length; i++)
      for (let j = i + 1; j < on.length; j++) {
        const [a, b] = [-1, 1].map((k) => on[i][on[i].indexOf(o) + k]),
          [c, e] = [-1, 1].map((k) => on[j][on[j].indexOf(o) + k]);
        if (![a, b, c, e].every((x) => d.drawn(o, x))) continue;
        tell(eqA(a + o + c, b + o + e), { r: 'vert', t: '対頂角は等しいから、', from: [] });
        tell(eqA(a + o + e, b + o + c), { r: 'vert', t: '対頂角は等しいから、', from: [] });
      }
  }
};
/** 直線 s（線分の名前）の上の点 */
const onLine = (d: Dia, s: string): readonly string[] => {
  const [a, b] = names(s);
  return d.lineOf(a, b) ?? [a, b];
};
/** 2直線と、それに交わる直線でできる錯角・同位角を、ぜんぶ出す。alt なら錯角 */
export function transversals(d: Dia, l: string, m: string, f: (x: string, y: string, alt: boolean) => void): void {
  const A = onLine(d, l),
    B = onLine(d, m);
  const u = unit(sub(d.P[A[A.length - 1]], d.P[A[0]])),
    v = unit(sub(d.P[B[B.length - 1]], d.P[B[0]]));
  const s = dot(u, v) < 0 ? -1 : 1;
  /* 直線 L の上の点 p から、向き k（+1 / −1）のとなりの点 */
  const next = (L: readonly string[], p: string, k: number): string | undefined => L[L.indexOf(p) + k];
  for (const p of A)
    for (const q of B) {
      if (p === q || !d.drawn(p, q)) continue;
      const T = d.lineOf(p, q);
      if (T && (T === d.lineOf(A[0], A[1]) || T === d.lineOf(B[0], B[1]))) continue;
      for (const k of [1, -1]) {
        const x = next(A, p, k),
          same = next(B, q, k * s),
          opp = next(B, q, -k * s);
        if (!x || !d.drawn(p, x)) continue;
        if (opp && d.drawn(q, opp)) f(x + p + q, opp + q + p, true);
        /* 同位角：交わる直線を、q の先・p の先にのばした所の角 */
        if (same && d.drawn(q, same) && T) {
          const beyondQ = T[T.indexOf(q) + Math.sign(T.indexOf(q) - T.indexOf(p))],
            beyondP = T[T.indexOf(p) + Math.sign(T.indexOf(p) - T.indexOf(q))];
          if (beyondQ && d.drawn(q, beyondQ)) f(x + p + q, same + q + beyondQ, false);
          if (beyondP && d.drawn(p, beyondP)) f(x + p + beyondP, same + q + p, false);
        }
      }
    }
}
/** 平行線の錯角・同位角 */
const parallel: Rule = ({ d, all, say: tell }) => {
  for (const g of all('par'))
    transversals(d, g.a, g.b!, (x, y, alt) =>
      tell(eqA(x, y), { r: alt ? 'alt' : 'cor', t: `{0}、平行線の${alt ? '錯角' : '同位角'}は等しいから、`, from: [g], w: alt ? 1.1 : 1.2 }),
    );
};
/** 錯角・同位角が等しい → 平行 */
const toParallel: Rule = ({ d, know, say: tell }) => {
  const L = [...new Set(d.edges.map(([a, b]) => d.lineId(a + b)))];
  for (let i = 0; i < L.length; i++)
    for (let j = i + 1; j < L.length; j++) {
      const a = names(L[i]),
        b = names(L[j]),
        f = parL(a[0] + a[a.length - 1], b[0] + b[b.length - 1]);
      if (know(f) || Math.abs(cross(dirS(d, f.a), dirS(d, f.b!))) > 1e-6) continue;
      transversals(d, f.a, f.b!, (x, y, alt) => {
        if (know(eqA(x, y))) tell(f, { r: alt ? 'byalt' : 'bycor', t: `${alt ? '錯角' : '同位角'}が等しいから、`, from: [eqA(x, y)], w: alt ? 1.1 : 1.2 });
      });
    }
};
/** 垂直 → 90°。垂直な線の両がわの角は、どちらも 90° で等しい */
const perp: Rule = ({ d, all, say: tell }) => {
  const made: { g: Fact; as: string[] }[] = [];
  for (const g of all('perp')) {
    const A = onLine(d, g.a),
      B = onLine(d, g.b!);
    const o = A.find((x) => B.includes(x));
    if (!o) continue;
    const nb = (L: readonly string[]): string[] => [L[L.indexOf(o) - 1], L[L.indexOf(o) + 1]].filter((x) => x && d.drawn(o, x));
    const as: string[] = [];
    for (const x of nb(A)) for (const y of nb(B)) as.push(x + o + y);
    for (const m of made) for (const x of m.as) for (const y of as) if (d.angKey(x) !== d.angKey(y)) tell(eqA(x, y), { r: 'perp', t: '{&}、', from: [m.g, g], w: 0.3, show: '{f}=90°' });
    made.push({ g, as });
    for (const x of as) tell(degA(x, 90), { r: 'perp', t: '{0}、', from: [g], w: 0.2 });
    for (let i = 0; i < as.length; i++) for (let j = i + 1; j < as.length; j++) tell(eqA(as[i], as[j]), { r: 'perp', t: '{0}、', from: [g], w: 0.4, show: '{f}=90°' });
  }
};
/** 同じ大きさの角（どちらも 90° など） */
const sameDeg: Rule = ({ all, say: tell }) => {
  const A = all('deg');
  for (let i = 0; i < A.length; i++)
    for (let j = i + 1; j < A.length; j++)
      if (A[i].v === A[j].v) tell(eqA(A[i].a, A[j].a), { r: 'deg', t: '{=}', from: [A[i], A[j]], w: 0.1, show: `{f}=${A[i].v}°` });
};
/** 90° → 垂直 */
const toPerp: Rule = ({ d, all, say: tell }) => {
  for (const g of all('deg')) {
    if (g.v !== 90) continue;
    const [a, o, b] = names(g.a);
    const f = (x: string): string => {
      const L = d.lineOf(o, x);
      return L && L.indexOf(o) > 0 && L.indexOf(o) < L.length - 1 ? L[0] + L[L.length - 1] : x + o;
    };
    tell(perpL(f(a), f(b)), { r: 'toperp', t: '{0}、', from: [g], w: 1 });
  }
};
/** となり合う2つの角が等しくて、合わせて 180° → どちらも 90° */
const halfTurn: Rule = ({ d, know, say: tell }) => {
  for (const s of shapeOf(d).flat) {
    const e = eqA(s.p, s.q);
    if (know(e)) for (const x of [s.p, s.q]) tell(degA(x, 90), { r: 'half', t: `$∠${s.p}+∠${s.q}=180°$ で、{0}、2つの角は等しいから、`, from: [e], w: 1, show: `∠${s.p}=∠${s.q}=90°` });
  }
};
/** A＝B、B＝C → A＝C。A//B、B//C → A//C */
const chain: Rule = ({ d, all, say: tell }) => {
  const L = all('par');
  for (let i = 0; i < L.length; i++)
    for (let j = i + 1; j < L.length; j++) {
      const x = [L[i].a, L[i].b!],
        y = [L[j].a, L[j].b!];
      for (const p of [0, 1]) for (const q of [0, 1]) if (d.lineId(x[p]) === d.lineId(y[q]) && d.lineId(x[1 - p]) !== d.lineId(y[1 - q])) tell(parL(x[1 - p], y[1 - q]), { r: 'pchain', t: '{&}、', from: [L[i], L[j]], w: 1.4 });
    }
  for (const k of ['seg', 'ang']) {
    const A = all(k);
    const id = k === 'seg' ? (s: string): string => d.segKey(s) : (s: string): string => d.angKey(s);
    for (let i = 0; i < A.length; i++)
      for (let j = i + 1; j < A.length; j++) {
        const x = [A[i].a, A[i].b!],
          y = [A[j].a, A[j].b!];
        for (const p of [0, 1]) for (const q of [0, 1]) if (id(x[p]) === id(y[q]) && id(x[1 - p]) !== id(y[1 - q])) tell({ k, a: x[1 - p], b: y[1 - q] }, { r: 'chain', t: '{*}、', from: [A[i], A[j]], w: 1.4 });
      }
  }
};
/** 等しいものに、等しいものをたす・ひく（角も線分も） */
const addSub: Rule = ({ d, know, all, say: tell }) => {
  for (const k of ['ang', 'seg'] as const) {
    const sort = (s: string): string => (k === 'ang' ? d.angSort(s) : d.segName(s));
    const nm = k === 'ang' ? (s: string): string => `∠${d.angSort(s)}` : (s: string): string => d.segName(s);
    const F = (a: string, b: string): Fact => ({ k, a, b });
    const val = (a: string): number | undefined => (k === 'ang' ? all('deg').find((g) => d.angKey(g.a) === d.angKey(a))?.v : undefined);
    for (const [s, t] of twinsOf(d)[k]) {
      const P = F(s.p, t.p),
        R = F(s.q, t.q),
        A = F(s.all, t.all);
      const kp = know(P),
        kr = know(R),
        ka = know(A);
      const cp = kp && isCommon(d, P),
        cr = kr && isCommon(d, R);
      if (kp && kr && !ka && !(cp && cr)) {
        /* たす：x＝y、共通な c → x＋c＝y＋c。大きさ（60° など）が分かっていれば、その数で書く */
        const [e, o] = cr ? [P, R] : [R, P];
        const v = val(e.a),
          w = val(e.b!);
        const num = v !== undefined && v === w;
        const L = (al: string, x: string, c: string): string => `${al}=${num ? `${v}°` : nm(x)}+${nm(c)}`;
        tell(A, {
          r: 'add',
          t: num ? `$${nm(sort(e.a))}=${nm(sort(e.b!))}=${v}°$ だから、` : cp || cr ? `{#0} の両方に、共通な $${nm(o.a)}$ をたすと、` : '{#0} に {#1} をたすと、',
          from: num ? [degA(e.a, v), degA(e.b!, v)] : cp || cr ? [e] : [e, o],
          w: 1.6,
          more: [L('{a}', e.a, o.a), L('{b}', e.b!, o.b!)],
        });
      }
      if (ka && kp && !kr && !isCommon(d, A)) {
        const L = (al: string, x: string, c: string): string => `${c}=${nm(sort(al))}-${nm(sort(x))}`;
        tell(R, {
          r: 'subtract',
          t: cp ? `{#0} の両方から、共通な $${nm(sort(P.a))}$ をひくと、` : '{#0} から {#1} をひくと、',
          from: cp ? [A] : [A, P],
          w: 1.6,
          more: [L(s.all, s.p, '{a}'), L(t.all, t.p, '{b}')],
        });
      }
    }
  }
};
/** となりの角（一直線で 180°）が等しければ、その残りも等しい */
const outer: Rule = ({ d, know, say: tell }) => {
  for (const [s, t] of twinsOf(d).flat) {
    const e = eqA(s.p, t.p),
      f = eqA(s.q, t.q);
    if (!isCommon(d, e) && know(e) && !know(f)) tell(f, { r: 'outer', t: '一直線の角は $180°$ だから、{0}、', from: [e], w: 1.8, more: [`{a}=180°-∠${s.p}`, `{b}=180°-∠${t.p}`] });
  }
};
/** 三角形の2組の角が等しい → 残りの角も等しい */
const rest: Rule = ({ d, know, say: tell }) => {
  for (const [a, b] of shapeOf(d).pairs) {
    const A = anglesOf(a, b);
    for (const i of [0, 1, 2]) {
      const [x, y] = [A[(i + 1) % 3], A[(i + 2) % 3]];
      if (!know(A[i]) && know(x) && know(y)) tell(A[i], { r: 'rest', t: '三角形の内角の和は $180°$ だから、{*}、', from: [x, y], w: 1 });
    }
  }
};
/** 三角形の合同条件 */
const congruent: Rule = ({ d, know, say: tell }) => {
  for (const [a, b] of shapeOf(d).pairs) {
    const S = sidesOf(a, b),
      A = anglesOf(a, b);
    const s = S.map(know),
      n = A.map(know);
    const f = congT(a, b);
    const put = (cond: string, from: Fact[]): void => tell(f, { r: 'cong', cond, t: `{*}、${COND[cond]}から、`, from, w: 1 });
    if (s[0] && s[1] && s[2]) put('sss', S);
    for (const i of [0, 1, 2]) {
      const h = (i + 2) % 3,
        j = (i + 1) % 3;
      /* 頂点 i をはさむ2辺は、辺 i（i と j）と、辺 h（h と i） */
      if (s[i] && s[h] && n[i]) put('sas', [S[h], A[i], S[i]]);
      if (s[i] && n[i] && n[j]) put('asa', [A[i], S[i], A[j]]);
    }
  }
};
/** 合同な図形の、対応する辺・角 */
const corresponding: Rule = ({ all, say: tell }) => {
  for (const g of all('cong')) {
    for (const f of sidesOf(g.a, g.b!)) tell(f, { r: 'cps', t: '合同な図形の対応する辺は等しいから、', from: [g] });
    for (const f of anglesOf(g.a, g.b!)) tell(f, { r: 'cpa', t: '合同な図形の対応する角は等しいから、', from: [g] });
  }
};
/** 中2の「合同と証明」で使ってよいきまり。どの単元でも、これが土台になる */
export const BASE: Pack = { rules: [vert, parallel, toParallel, perp, sameDeg, toPerp, halfTurn, chain, addSub, outer, rest, congruent, corresponding] };

/* ================================================================
 * 5. 証明を見つける（Prover）
 * ================================================================ */

interface Node {
  f: Fact;
  by: By;
  cost: number;
  /** 仮定なら、その番号 */
  g?: number;
}
/** 答案の1まとまり */
export interface Move {
  /** open：「△… と △… において」、fact：「（根拠）だから、（式）…①」、cong：「①、②、③より、（条件）から、△…≡△…」 */
  k: 'open' | 'fact' | 'cong';
  /** 根拠の文（rich）。open では空 */
  because: string;
  /** 途中の式（mx） */
  more: readonly string[];
  /** 途中の式1つずつの前に書く根拠（rich。'' なら書かない）。1つめの根拠は、because に入れてある */
  moreBy?: readonly string[];
  /** 式（mx） */
  math: string;
  /** 式の番号（0 なら番号なし） */
  no: number;
  f: Fact;
  /** きまりの名前 */
  r: string;
  /** 使った事実の番号 */
  use: readonly number[];
  /** 使った事実（合同なら3つ。対応する順にならぶ） */
  from: readonly Fact[];
  /** 合同条件・相似条件の名前 */
  cond?: string;
  /** いま見くらべている三角形（対応する順） */
  pair?: readonly [string, string];
  /** 仮定なら、何番目の仮定か（−1 は仮定でない） */
  g: number;
}
export interface Proof {
  d: Dia;
  goal: Fact;
  moves: readonly Move[];
  givens: readonly Given[];
  /** 使ってよかったきまり（問いの、まちがいの候補をえらぶときに使う） */
  packs: readonly Pack[];
  /** 使った仮定の番号・使わなかった仮定の番号 */
  used: readonly number[];
  unused: readonly number[];
}
const NUM = '①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳';
export const circled = (n: number): string => NUM[n - 1] ?? `(${n})`;
/** 式の番号をならべる（①、②、③） */
export const nums = (a: readonly number[]): string => [...a].sort((x, y) => x - y).map(circled).join('、');

export class Prover {
  readonly d: Dia;
  readonly givens: readonly Given[];
  private readonly N = new Map<string, Node>();
  private readonly byKind = new Map<string, Fact[]>();
  private readonly rules: readonly Rule[];
  private wait = new Map<string, Node>();
  /** 数値で成り立たないのに出てきた事実（きまりか図の書きまちがい。テストで空になることを確かめる） */
  readonly odd: string[] = [];
  private readonly limit: number;
  private readonly packs: readonly Pack[];
  private readonly skip: string;
  private begun = false;

  /** givens は、図 d の上で本当に成り立っていること（settle で合わせてから渡す）。
   *  skip は、言えないことにする事実（「この合同を使わずに、どこまで言えるか」を調べるとき） */
  constructor(d: Dia, givens: readonly Given[], o: { packs?: readonly Pack[]; limit?: number; skip?: Fact } = {}) {
    this.d = d;
    this.givens = givens;
    this.packs = o.packs ?? [BASE];
    this.rules = this.packs.flatMap((p) => p.rules);
    this.limit = o.limit ?? 40;
    this.skip = o.skip ? factKey(d, o.skip) : '';
    givens.forEach((g, i) => g.f.forEach((f) => this.put(f, { r: 'given', t: g.why ?? '仮定より、', from: [], w: 0.8 }, i)));
  }
  private readonly know = (f: Fact): boolean => isCommon(this.d, f) || this.N.has(factKey(this.d, f));
  private put(f: Fact, by: By, g?: number): void {
    if (isCommon(this.d, f)) return;
    const key = factKey(this.d, f);
    if (this.N.has(key) || key === this.skip) return;
    const cost = (by.w ?? 1) + [...by.from, ...(by.mute ?? [])].reduce((s, x) => s + (isCommon(this.d, x) ? 1 : (this.N.get(factKey(this.d, x))?.cost ?? fail(`根拠がまだ分かっていない：${factMx(this.d, x)}`))), 0);
    const old = this.wait.get(key);
    if (old && old.cost <= cost + 1e-9) return;
    if (!holds(this.d, f, 1e-5)) {
      this.odd.push(`${factMx(this.d, f)}（${by.r}）`);
      return;
    }
    this.wait.set(key, { f, by, cost, ...(g !== undefined ? { g } : {}) });
  }
  /** 言えることを、手間の少ないものから順に確かめていく。until が分かったら、そこで止める */
  private run(until?: string): void {
    const ctx: Ctx = { d: this.d, know: this.know, all: (k) => this.byKind.get(k) ?? [], say: (f, by) => this.put(f, by) };
    /* 仮定が1つも無くても言えること（対頂角・円周角など）があるので、はじめに1回は、きまりを試す */
    if (!this.begun) {
      this.begun = true;
      if (!this.wait.size) for (const r of this.rules) r(ctx);
    }
    while (this.wait.size && !(until && this.N.has(until))) {
      let min = Infinity;
      for (const n of this.wait.values()) min = Math.min(min, n.cost);
      if (min > this.limit) break;
      for (const [k, n] of [...this.wait]) {
        /* ほとんど同じ手間のものは、いっしょに確かめる（くり返しをへらすため） */
        if (n.cost > min + 0.25) continue;
        this.N.set(k, n);
        this.wait.delete(k);
        this.byKind.set(n.f.k, [...(this.byKind.get(n.f.k) ?? []), n.f]);
      }
      for (const r of this.rules) r(ctx);
    }
  }
  /** その事実が、仮定から言えるか */
  can(f: Fact): boolean {
    if (this.know(f)) return true;
    const key = factKey(this.d, f);
    this.run(key);
    return this.N.has(key);
  }
  /** 仮定から言えることを、ぜんぶ（仮定そのものは除く） */
  everything(): Fact[] {
    this.run();
    return [...this.N.values()].filter((n) => n.g === undefined).map((n) => n.f);
  }
  private node(f: Fact): Node {
    if (isCommon(this.d, f)) return { f, by: { r: f.k === 'seg' ? 'comS' : 'comA', t: `共通な${f.k === 'seg' ? '辺' : '角'}だから、`, from: [] }, cost: 1 };
    return this.N.get(factKey(this.d, f)) ?? fail(`証明されていない：${factMx(this.d, f)}`);
  }
  /** 合同・相似の結果を使って出てきた事実か */
  private late(f: Fact): boolean {
    const n = this.node(f);
    return n.by.r === 'cong' || n.by.r === 'sim' || [...n.by.from, ...(n.by.mute ?? [])].some((x) => this.late(x));
  }

  /** 証明を見つける。見つからなければ null（この仮定だけでは言えない） */
  prove(goal: Fact): Proof | null {
    if (!this.can(goal)) return null;
    const { d } = this;
    const moves: Move[] = [],
      no = new Map<string, number>(),
      used = new Set<number>();
    let cnt = 0,
      now: readonly [string, string] | undefined;
    const key = (f: Fact): string => (isCommon(d, f) ? `共通 ${def(f).key(d, f)}` : factKey(d, f));
    /** 番号をつけずに、文の中に書いてしまう仮定（平行・垂直・大きさの分かっている角） */
    const inline = (f: Fact): boolean => {
      const n = this.node(f);
      return n.g !== undefined && f.k !== 'seg' && f.k !== 'ang' && f.k !== 'cong' && f.k !== 'ratio';
    };
    const ref = (f: Fact): string => (no.has(key(f)) ? `${circled(no.get(key(f))!)}より` : def(f).text ? factText(d, f).replace(/である$/, 'だから') : `$${factMx(d, f)}$ より`);
    const mark = (f: Fact): void => {
      const n = this.node(f);
      if (n.g !== undefined) used.add(n.g);
    };
    /** 前の行で書いた、同じ角の名前（無ければ、そのまま） */
    const said = (x: string): string => moves.flatMap((m) => (m.k === 'fact' && m.f.k === 'ang' ? [m.f.a, m.f.b!] : [])).find((y) => d.angKey(y) === d.angKey(x)) ?? x;
    /** 前の行に書いた、同じ角の書き方（∠B か、∠ABC か、∠CBA か）。まだ出ていなければ null */
    const wrote = (x: string): string | null => {
      for (const m of moves) {
        if (m.k !== 'fact' || m.f.k !== 'ang') continue;
        const w = m.math.split('='),
          i = [m.f.a, m.f.b!].findIndex((y) => d.angKey(y) === d.angKey(x));
        if (i >= 0) return w[i];
      }
      return null;
    };
    /** 文や式の中の角の名前を、先に出た書き方にそろえる（∠ABC と書いた角を、次の行で ∠CBA や ∠B と書かない） */
    const level = (t: string): string =>
      t.replace(/∠((?:[A-Z]′*)+)/g, (all: string, y: string) => {
        const n = names(y),
          r = n.length === 1 ? d.rays(n[0]) : [];
        const x = n.length === 3 ? y : r.length === 2 ? r[0] + n[0] + r[1] : '';
        return (x && wrote(x)) || all;
      });
    /** 1つの行にしないで、文の中に式で書いてしまえる「〜＝v°」（仮定そのものか、仮定の垂直から、すぐに言えるもの） */
    const fold = (x: Fact): boolean => {
      const y = this.node(x);
      return y.g !== undefined || (y.by.r === 'perp' && y.by.from.every(inline));
    };
    /* 行に書き出さない事実も、もとの仮定までたどって「使った」とする */
    const trace = (f: Fact): void => {
      if (isCommon(d, f)) return;
      mark(f);
      const n = this.node(f);
      if (n.g === undefined) [...n.by.from, ...(n.by.mute ?? [])].forEach(trace);
    };
    const emit = (f0: Fact, last: boolean, how: 'goal' | 'part' | 'free' = 'free'): void => {
      if (no.has(key(f0))) return;
      const n = this.node(f0);
      /* 仮定は、問題文に書いてあるとおりの書き方で（三角形を取り出したあとは、左右だけ、その三角形の順にそろえる） */
      let f = f0;
      if (how !== 'goal' && !isCommon(d, f0)) {
        if (n.g !== undefined && (f.k === 'seg' || f.k === 'ang')) f = (how === 'free' && !now) || def(f).key(d, { ...f, a: n.f.a, b: n.f.a }) === def(f).key(d, { ...f, a: f.a, b: f.a }) ? n.f : { ...n.f, a: n.f.b!, b: n.f.a };
        else if (n.g !== undefined && (f.k === 'ratio' || f.k === 'prod')) f = n.f;
        else f = how === 'free' && f0.k === 'seg' && !LATE.has(n.by.r) ? { ...f0, a: d.segName(f0.a), b: d.segName(f0.b!) } : tidy(d, f0);
      } else if (how !== 'goal') f = tidy(d, f0);
      mark(f);
      if (n.by.r === 'cong' || n.by.r === 'sim') {
        triangles(f, n);
        return;
      }
      let from = n.by.from;
      n.by.mute?.forEach(trace);
      if (LATE.has(n.by.r)) {
        let c = orient(d, from[0], f);
        const at = (t: string): number => d.tris.findIndex((x) => names(x).every((y) => names(t).includes(y)));
        if (how !== 'goal' && at(c.a) > at(c.b!)) {
          c = orientSelf(d, { ...c, a: c.b!, b: c.a });
          if (how === 'free') f = { ...f, a: f.b!, b: f.a, ...(f.c && f.d ? { c: f.d, d: f.c } : {}) };
        }
        if (!moves.some((m) => m.k === 'cong' && key(m.f) === key(c))) emit(c, false);
        from = [c];
        /* 合同のすぐあとに書く角・辺は、その三角形の頂点の名前で書く */
        if (how === 'free') f = tidy(d, [...sidesOf(c.a, c.b!), ...anglesOf(c.a, c.b!)].find((x) => key(x) === key(f)) ?? f);
      } else {
        if (n.by.r === 'byalt' || n.by.r === 'bycor') from = from.map((x) => (angOn(d, x.a, f.a) ? x : { ...x, a: x.b!, b: x.a }));
        /* どれも仮定なら、問題文に出てくる順に書く */
        const at = (x: Fact): number => (isCommon(d, x) ? -1 : (this.node(x).g ?? -1));
        const row = from.every((x) => at(x) >= 0) ? [...from].sort((x, y) => at(x) - at(y)) : from;
        for (const x of row) if (!inline(x) && !(n.by.t.includes('{=}') && fold(x))) emit(x, false);
        /* 三角形を取り出す前は、前の行で書いた名前を使う（∠FBD と書いた角を、つぎの行で ∠DBF と書かない） */
        if (how === 'free' && !now && f.k === 'ang' && n.g === undefined) f = { ...f, a: said(f.a), b: said(f.b!) };
        if (how !== 'goal' && f.k === 'deg' && n.g === undefined) f = { ...f, a: said(f.a) };
        /* 前の行に書いた辺・角は、そこでの名前で言う（∠ABC と書いたものを、∠ABE とよばない） */
        from = from.map((x) => {
          const y = moves.find((q) => q.k === 'fact' && key(q.f) === key(x))?.f;
          if (!y || !y.b) return x;
          const id = (s: string): string => (x.k === 'ang' ? d.angKey(s) : d.segKey(s));
          return x.k !== 'ang' && x.k !== 'seg' ? x : id(y.a) === id(x.a) ? y : { ...y, a: y.b, b: y.a };
        });
      }
      from.forEach(mark);
      const use = from.map((x) => no.get(key(x)) ?? 0).filter((x) => x > 0);
      /* どちらも仮定で分かっている同じ大きさの角（∠B＝∠D＝90° など）は、仮定の文で書く。仮定の文の中の名前は、問題文のままにする */
      const own = n.g !== undefined || n.by.t.includes('{=}');
      const words = n.by.t.includes('{=}') ? sameSize(from) : fill(n.by.t, from, use);
      if (n.by.t.includes('{=}')) from.forEach(trace);
      /* 途中の式の左辺を、結論と同じ書き方・同じ順にそろえる */
      const side = (x: string): string => (f.k === 'ang' ? d.angKey(x) : d.segKey(x));
      const same = !n.by.more || side(n.f.a) === side(f.a);
      const turn = (a: readonly string[] = []): string[] => (same ? [...a] : [...a].reverse());
      const [L, R] = f.k === 'ang' ? angPair(d, f.a, f.b!).split('=') : [f.a, f.b ?? ''];
      const more = turn(n.by.more).map((x) => (f.k === 'ang' ? level(x) : x).replace('{a}', same ? L : R).replace('{b}', same ? R : L));
      const by = turn(n.by.moreBy).map(level);
      const because = (own ? words : level(words)) + (by[0] ?? '');
      const num = last ? 0 : ++cnt;
      if (num) no.set(key(f), num);
      /* 「∠AMB＝∠AMC＝90°」のように、きまりのほうで書き方を決めてある行も、角の名前は、前の行にそろえる（{f} の行は、もう、そろっている） */
      const show = n.by.show?.includes('{f}') ? n.by.show.replace('{f}', factMx(d, f)) : n.by.show && level(n.by.show);
      moves.push({ k: 'fact', because, more, ...(by.length > 1 ? { moreBy: ['', ...by.slice(1)] } : {}), math: show && !last ? show : factMx(d, f), no: num, f, r: n.by.r, use, from, g: n.g ?? -1, ...(now ? { pair: now } : {}) });
    };
    /** 同じ大きさの角（{=}）の根拠。どれも仮定の文で言えるなら、その文で。番号のついた行や、べつべつの仮定がまざるときは、番号や式をならべる */
    const sameSize = (from: readonly Fact[]): string => {
      const own = (x: Fact): string => {
        const y = this.node(x);
        return no.has(key(x)) ? '' : fill(y.by.t, y.by.from);
      };
      const why = [...new Set(from.map(own))];
      const word = from.some((x) => this.node(x).g !== undefined && this.givens[this.node(x).g!].why);
      if (why.every(Boolean) && (why.length === 1 || word)) return why.map((x, i) => (i < why.length - 1 ? x.replace(/だから、$/, 'で、') : x)).join('');
      const list = from.map((x) => {
        const y = this.node(x);
        if (no.has(key(x))) return circled(no.get(key(x))!);
        return y.g !== undefined ? `$${factMx(d, y.f)}$` : y.by.from.map((z) => `$${factMx(d, z)}$`).join('、');
      });
      /* 番号を先に、式をあとに書く */
      const uniq = [...new Set(list)].sort((x, y) => Number(x.startsWith('$')) - Number(y.startsWith('$')));
      return `${uniq.join('、').replace(/\$$/, '$ ')}より、`;
    };
    const fill = (t0: string, from: readonly Fact[], use: readonly number[] = []): string => {
      const num = (x: Fact | undefined): number => (x && no.get(key(x))) ?? 0;
      const word = (x: Fact): string => (def(x).text ? inText(d, x) : `$${factMx(d, x)}$`);
      /* たす順は、どちらが先でも同じ。番号の小さいほうから書く（「②に①をたす」としない） */
      const t = num(from[1]) && num(from[0]) > num(from[1]) ? t0.replace('{#0} に {#1} を', '{#1} に {#0} を') : t0;
      /* ならべる番号も、小さい順に（式は、その場所のまま） */
      const up = from.map(num).filter((x) => x > 0).sort((x, y) => x - y);
      return t
        .replace(/\{\*\}/g, `${nums(use)}より`)
        .replace(/\{&\}/g, () => `${from.map((x) => (num(x) ? circled(up.shift()!) : word(x))).join('、').replace(/\$$/, '$ ')}より`)
        .replace(/ ?\{#(\d)\} ?/g, (_, i: string) => (num(from[Number(i)]) ? circled(num(from[Number(i)])) : ` ${word(from[Number(i)])} `))
        .trimStart()
        .replace(/\{(\d)\}/g, (_, i: string) => ref(from[Number(i)]));
    };
    const triangles = (f: Fact, n: Node): void => {
      const parts = align(d, f, n);
      /* 前の段の合同から出てくるものは、「△… と △… において」より先に書いておく */
      parts.filter((x) => !isCommon(d, x) && this.late(x)).forEach((x) => emit(x, false, 'part'));
      now = [f.a, f.b!];
      moves.push({ k: 'open', because: '', more: [], math: `△${f.a}`, no: 0, f, r: 'open', use: [], from: parts, pair: now, g: -1 });
      /* 使う仮定を、はじめにまとめて書く（あとで別の角を出すために使うものも） */
      const need: Fact[] = [];
      const dig = (x: Fact): void => {
        if (isCommon(d, x) || no.has(key(x)) || this.late(x)) return;
        const y = this.node(x);
        if (y.g === undefined) y.by.from.forEach(dig);
        else if (!inline(x)) need.push(x);
      };
      parts.forEach(dig);
      need.sort((x, y) => this.node(x).g! - this.node(y).g!).forEach((x) => emit(x, false, 'part'));
      /* 仮定 → 共通 → そのほか、の順に書く */
      const rank = (x: Fact): number => (x.k === 'rate' ? -1 : isCommon(d, x) ? 50 : this.node(x).g !== undefined ? this.node(x).g! : 60);
      [...parts].sort((x, y) => rank(x) - rank(y)).forEach((x) => emit(x, false, 'part'));
      const use = parts.map((x) => no.get(key(x)) ?? 0).filter((x) => x > 0);
      moves.push({ k: 'cong', because: fill(n.by.t, parts, use), more: [], math: factMx(d, f), no: 0, f, r: n.by.r, use, from: parts, cond: n.by.cond, pair: now, g: -1 });
      no.set(key(f), 0);
    };
    const g = goal.k === 'cong' ? orientSelf(d, goal) : goal;
    emit(g, true, 'goal');
    const u = [...used].sort((a, b) => a - b);
    return { d, goal: g, moves, givens: this.givens, packs: this.packs, used: u, unused: this.givens.map((_, i) => i).filter((i) => !used.has(i) && this.givens[i].f.length) };
  }
}
/** 合同・相似が言えたあとに使うきまり（対応する辺・角・辺の比） */
const LATE = new Set(['cps', 'cpa', 'cpr', 'csa']);
/** 三角形の名前を、図で決めた書き順（d.tris）にそろえる。相手も、同じならびかえで動かす */
function orientSelf(d: Dia, f: Fact): Fact {
  const a = names(f.a),
    b = names(f.b!);
  const want = d.tris.map(names).find((t) => a.every((x) => t.includes(x)));
  if (!want) return f;
  const at = want.map((x) => a.indexOf(x));
  return { ...f, a: at.map((i) => a[i]).join(''), b: at.map((i) => b[i]).join('') };
}
/** 角 a の辺の1つが、直線 l（線分の名前）の上にあるか */
function angOn(d: Dia, a: string, l: string): boolean {
  const [x, o, y] = names(a);
  return d.lineId(o + x) === d.lineId(l) || d.lineId(o + y) === d.lineId(l);
}
/** 合同 c を、f の左がわ（f.a）が1つめの三角形に入る向きにする */
function orient(d: Dia, c: Fact, f: Fact): Fact {
  const same = (x: Fact): boolean => (x.k === 'seg' ? d.segKey(x.a) === d.segKey(f.a) && d.segKey(x.b!) === d.segKey(f.b!) : d.angKey(x.a) === d.angKey(f.a) && d.angKey(x.b!) === d.angKey(f.b!));
  /* 比の式 a:b＝c:d は、a:b の組だけを見れば、どちらの三角形が先かが分かる */
  const list = (x: Fact): Fact[] => (f.k === 'seg' || f.k === 'ratio' ? sidesOf(x.a, x.b!) : f.k === 'ang' ? anglesOf(x.a, x.b!) : []);
  const back = { ...c, a: c.b!, b: c.a };
  return orientSelf(d, list(c).some(same) || !list(back).some(same) ? c : back);
}
/** 合同で使った3つの事実を、f の書き順にそろえる */
function align(d: Dia, f: Fact, n: Node): Fact[] {
  const S = [...sidesOf(f.a, f.b!), ...anglesOf(f.a, f.b!)];
  return n.by.from.map((x) => {
    /* 長さの比は、1つめの三角形の辺を先に書く */
    if (x.k === 'rate') return S.some((y) => y.k === 'seg' && d.segKey(y.a) === d.segKey(x.a) && d.segKey(y.b!) === d.segKey(x.b!)) ? x : turnRate(x);
    return S.find((y) => y.k === x.k && def(y).key(d, y) === def(x).key(d, x)) ?? x;
  });
}
/** a:b＝12:4＝3:1 を、b:a＝4:12＝1:3 にする */
const turnRate = (f: Fact): Fact => ({ ...f, a: f.b!, b: f.a, c: f.d, d: f.c, v: 1 / f.v!, n: f.n!.split(':').reverse().join(':') });

/* ================================================================
 * 6. 図を、仮定に合わせる（数値）
 * ================================================================ */

/** 仮定がぜんぶ成り立つように、点を少しずつ動かして合わせる。はじめの形から、できるだけ動かさない。合わせられなければ null。
 *  （ずれを 0 に近づける計算を、くり返すだけ。答えが1つに決まらないときは、いちばん近い形になる）
 *  push を書くと、その事実のずれが、ちょうど v になる形をさがす（「結論だけがくずれた形」を作るとき） */
export function settle(d: Dia, facts: readonly Fact[], start: Readonly<Record<string, P2>> = d.P, push?: { f: Fact; v: number }): Dia | null {
  const n = d.pts.length * 2;
  const at = (x: readonly number[]): Dia => d.at(Object.fromEntries(d.pts.map((p, i) => [p, [x[2 * i], x[2 * i + 1]] as P2])));
  const size = sizeOf(start);
  const off = (x: readonly number[]): number[] => {
    const e = at(x);
    const out: number[] = [];
    /* 一直線の点は、一直線のまま */
    for (const L of d.lines)
      for (let i = 1; i < L.length - 1; i++) {
        const a = e.P[L[0]],
          b = e.P[L[L.length - 1]];
        out.push(cross(unit(sub(b, a)), sub(e.P[L[i]], a)) / size);
      }
    /* 円の上の点は、円の上のまま */
    for (const c of d.src.circles ?? []) {
      const { c: o, r } = e.circleOf(c);
      for (const p of names(c.on).slice(c.o ? 1 : 3)) out.push((dist(o, e.P[p]) - r) / size);
    }
    for (const f of facts) out.push(...def(f).err(e, f));
    if (push) out.push(def(push.f).err(e, push.f)[0] - push.v);
    return out;
  };
  let x = d.pts.flatMap((p) => [...start[p]]);
  const h = 1e-6 * size;
  let r = off(x);
  for (let it = 0; it < 80; it++) {
    const now = Math.hypot(...r);
    if (now < 1e-12 || !r.length) break;
    const m = r.length;
    const J = Array.from({ length: m }, () => new Array<number>(n).fill(0));
    for (let j = 0; j < n; j++) {
      const y = x.slice();
      y[j] += h;
      const q = off(y);
      for (let i = 0; i < m; i++) J[i][j] = ((q[i] - r[i]) / h) * size;
    }
    /* いちばん小さい動きで、ずれを消す：dx = −Jᵀ (J Jᵀ)⁻¹ r（同じことを2回言う仮定があってもこわれないように、少しだけ足す） */
    const A = J.map((a, i) => J.map((b, k) => a.reduce((s, v, j) => s + v * b[j], 0) + (i === k ? 1e-9 : 0)));
    const y = solveLin(A, r);
    if (!y) return null;
    const step = Array.from({ length: n }, (_, j) => -J.reduce((s, a, i) => s + a[j] * y[i], 0) * size);
    /* 1回に動かしすぎない */
    const big = Math.max(...step.map(Math.abs)) / size;
    let k = Math.min(1, 0.25 / (big || 1));
    let nx = x,
      nr = r;
    for (let t = 0; t < 12; t++) {
      nx = x.map((v, j) => v + step[j] * k);
      nr = off(nx);
      if (Math.hypot(...nr) < now) break;
      k /= 2;
    }
    if (Math.hypot(...nr) >= now * (1 - 1e-9)) break;
    x = nx;
    r = nr;
  }
  return Math.max(0, ...r.map(Math.abs)) < 1e-8 ? at(x) : null;
}
/** 連立一次方程式を解く（はき出し法） */
function solveLin(A0: readonly (readonly number[])[], b0: readonly number[]): number[] | null {
  const n = b0.length,
    A = A0.map((r, i) => [...r, b0[i]]);
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let k = i + 1; k < n; k++) if (Math.abs(A[k][i]) > Math.abs(A[p][i])) p = k;
    if (Math.abs(A[p][i]) < 1e-14) return null;
    [A[i], A[p]] = [A[p], A[i]];
    for (let k = i + 1; k < n; k++) {
      const m = A[k][i] / A[i][i];
      if (m) for (let j = i; j <= n; j++) A[k][j] -= m * A[i][j];
    }
  }
  const x = new Array<number>(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    let s = A[i][n];
    for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j];
    x[i] = s / A[i][i];
  }
  return x;
}
/** 図をかけないわけ（whyNot の結果） */
export interface NoFig {
  /** clash：仮定どうしが合わない ／ flat：点が重なる・一直線につぶれる ／ short：辺が短すぎる ／ turn：点の順や、線の交わり方が、見本の図と変わる */
  k: 'clash' | 'flat' | 'short' | 'turn';
  /** どこがおかしいか（点・辺・三角形・角の名前。clash では、それを1つはずすと図をかけるようになる仮定の t） */
  at: readonly string[];
  /** わけ（1文。rich） */
  t: string;
}
/** 図として、おかしい所（一直線の点の順・三角形の向きが、見本とちがう。つぶれている、など）。無ければ null */
function flaw(d: Dia, opt: { min?: number; side?: number } = {}): NoFig | null {
  const base = d.src.pts,
    { min = 14, side = 0.09 } = opt;
  const far = (a: string, b: string): number => dist(d.P[a], d.P[b]) / d.size;
  const meet = (a: string, b: string): NoFig => ({ k: 'flat', at: [a, b], t: `点 $${a}$ と点 $${b}$ が重なる` });
  for (const L of d.lines)
    for (let i = 0; i + 2 < L.length; i++) {
      const [a, b, c] = [L[i], L[i + 1], L[i + 2]];
      if (dot(sub(d.P[b], d.P[a]), sub(d.P[c], d.P[b])) > 0) continue;
      const hit = [[a, b], [b, c], [a, c]].find(([x, y]) => far(x, y) < 0.01);
      return hit ? meet(hit[0], hit[1]) : { k: 'turn', at: [L.join('')], t: `一直線の上の点が、$${L.join('')}$ の順にならばない` };
    }
  for (const [a, b] of d.edges) if (far(a, b) < side) return far(a, b) < 0.01 ? meet(a, b) : { k: 'short', at: [d.segName(a + b)], t: `辺 $${d.segName(a + b)}$ が短すぎる` };
  for (let i = 0; i < d.pts.length; i++)
    for (let j = i + 1; j < d.pts.length; j++) {
      const [a, b] = [d.pts[i], d.pts[j]];
      if (far(a, b) < side * 0.8) return far(a, b) < 0.01 ? meet(a, b) : { k: 'flat', at: [a, b], t: `点 $${a}$ と点 $${b}$ が近すぎて、重なって見える` };
    }
  for (const t of d.tris) {
    const p = d.poly(t);
    if (signedArea(p) * signedArea(names(t).map((x) => base[x])) <= 0)
      return Math.abs(signedArea(p)) < 1e-3 * d.size ** 2 ? { k: 'flat', at: [t], t: `$△${t}$ が、一直線につぶれる` } : { k: 'turn', at: [t], t: `$△${t}$ が、見本の図と裏返しになる` };
    if ([0, 1, 2].some((i) => angleAt(p[(i + 1) % 3], p[i], p[(i + 2) % 3]) < min)) return { k: 'flat', at: [t], t: `$△${t}$ が、細くなりすぎる` };
  }
  /* 一直線でない所が、一直線に見えたり、2本の線が重なって見えたりしないか */
  for (const o of d.pts) {
    const r = d.rays(o);
    for (let i = 0; i < r.length; i++)
      for (let j = i + 1; j < r.length; j++) {
        const L = d.lineOf(r[i], r[j]);
        if (L && L.includes(o)) continue;
        const w = angleAt(d.P[r[i]], d.P[o], d.P[r[j]]),
          s = r[i] + o + r[j];
        if (w < min * 0.6) return { k: 'flat', at: [s], t: `$∠${s}$ がせますぎて、2本の線が重なって見える` };
        if (w > 171) return { k: 'flat', at: [s], t: `$∠${s}$ が、一直線に見える` };
      }
  }
  /* 線が、見本と同じ所で交わっているか（引いてある線どうしの、まじわり方） */
  return crossings(d.at(base)) === crossings(d) ? null : { k: 'turn', at: [], t: '線の交わり方が、見本の図と変わる' };
}
/** 図として、おかしくないか：一直線の点の順・三角形の向きが、見本と同じで、つぶれていない */
export function fine(d: Dia, o: { min?: number; side?: number } = {}): boolean {
  return !flaw(d, o);
}
/** 引いてある線どうしが交わるかどうかを、文字列にする（図のつながり方がくずれていないかを見くらべる） */
function crossings(d: Dia): string {
  const E = d.edges,
    sg = (a: P2, b: P2, c: P2): number => Math.sign(cross(sub(b, a), sub(c, a)));
  let s = '';
  for (let i = 0; i < E.length; i++)
    for (let j = i + 1; j < E.length; j++) {
      const [a, b] = E[i],
        [p, q] = E[j];
      if (a === p || a === q || b === p || b === q) continue;
      const [A, B, C, D] = [a, b, p, q].map((x) => d.P[x]);
      s += sg(A, B, C) * sg(A, B, D) < 0 && sg(C, D, A) * sg(C, D, B) < 0 ? '1' : '0';
    }
  return s;
}
/** 仮定に合う、いろいろな形の図を n 個つくる（証明の行が、いつでも成り立つかを調べるため） */
export function shapes(d: Dia, facts: readonly Fact[], n: number, seed: string = '', wide: number = 0.16): Dia[] {
  const rng = seeded(`${seed}|${d.src.segs.join()}`);
  const out: Dia[] = [];
  for (let i = 0; i < n * 14 && out.length < n; i++) {
    const w = wide * (0.5 + rng());
    const P = Object.fromEntries(d.pts.map((p) => [p, [d.src.pts[p][0] + (rng() - 0.5) * 2 * w * d.size, d.src.pts[p][1] + (rng() - 0.5) * 2 * w * d.size] as P2]));
    const e = settle(d, facts, P);
    if (e && fine(e)) out.push(e);
  }
  return out;
}
/** 証明のどの行も、仮定に合ういくつもの形で、数値として成り立つかを調べる。おかしい所を文で返す（よければ空） */
export function checkProof(p: Proof, n: number = 4, seed: string = ''): string[] {
  const S = [p.d, ...shapes(p.d, p.givens.flatMap((g) => g.f), n, seed)];
  const out: string[] = [];
  if (S.length < 2) out.push('仮定に合うほかの形を、作れなかった');
  for (const m of p.moves) {
    if (m.k === 'open') continue;
    if (S.some((d) => !holds(d, m.f, 1e-5))) out.push(`いつも成り立つとはかぎらない：${m.math}（${m.r}）`);
  }
  return out;
}

/** 仮定はそのままで、結論だけがくずれるように図を動かす（これだけでは証明できない、を見せる）。
 *  はじめの形 → くずれた形 までを、n+1 枚にして返す。くずれた形が見つからなければ null。
 *  null は「いつも成り立つ」という意味ではない（見つけられなかっただけのことがある）ので、画面では言い切らない */
export function sway(d: Dia, facts: readonly Fact[], goal: Fact, n: number = 16, seed: string = ''): Dia[] | null {
  /* まず、結論のずれを少しずつ大きくしていく（いちばん小さい動きで、結論だけがくずれる） */
  const [top, low] = goal.k === 'seg' ? [0.2, 0.06] : [0.42, 0.14];
  let best: Dia[] = [];
  const e0 = def(goal).err(d, goal)[0];
  for (const sg of [1, -1]) {
    const path = [d];
    for (let i = 1; i <= n; i++) {
      const prev = path[i - 1];
      const e = settle(d, facts, prev.P, { f: goal, v: e0 + (sg * top * i) / n });
      if (!e || !fine(e, { min: 13, side: 0.07 }) || Math.max(...d.pts.map((p) => dist(e.P[p], prev.P[p]))) > 0.12 * d.size) break;
      path.push(e);
    }
    if (((path.length - 1) / n) * top >= low && path.length > best.length) best = path;
  }
  if (best.length) return best;
  /* だめなら、いろいろな形をためす（2辺とその間にない角のように、とちゅうで形が枝分かれするとき） */
  const rng = seeded(`sway|${seed}|${d.src.segs.join()}`);
  const found: { e: Dia; s: number }[] = [];
  for (let i = 0; i < 90 && found.length < 14; i++) {
    const w = 0.08 + 0.3 * rng();
    const P = Object.fromEntries(d.pts.map((p) => [p, [d.P[p][0] + (rng() - 0.5) * 2 * w * d.size, d.P[p][1] + (rng() - 0.5) * 2 * w * d.size] as P2]));
    const e0 = settle(d, facts, P);
    if (!e0) continue;
    const e = near(e0, d);
    if (!fine(e, { min: 20, side: 0.12 })) continue;
    /* ちがいが目で見えて、しかも、もとの形から離れすぎないもの */
    const gap = Math.min(0.5, factErr(e, goal)),
      far = Math.max(...d.pts.map((p) => dist(e.P[p], d.P[p]))) / d.size;
    if (gap > 0.09) found.push({ e, s: gap - 0.35 * far });
  }
  found.sort((x, y) => y.s - x.s);
  for (const { e } of found.slice(0, 8)) {
    const path = walk(d, e, facts, n);
    if (path) return path;
  }
  return null;
}
/** 形 e を、d にできるだけ重なるように、ずらす・回す・大きさを変える（形そのものは変えない） */
function near(e: Dia, d: Dia): Dia {
  const p = d.pts.map((x) => e.P[x]),
    q = d.pts.map((x) => d.P[x]);
  const cp = centroid(p),
    cq = centroid(q);
  let a = 0,
    b = 0,
    m = 0;
  p.forEach((x, i) => {
    const u = sub(x, cp),
      v = sub(q[i], cq);
    a += dot(u, v);
    b += cross(u, v);
    m += dot(u, u);
  });
  const [co, si] = [a / m, b / m];
  return e.at(Object.fromEntries(d.pts.map((x, i) => {
    const u = sub(p[i], cp);
    return [x, [cq[0] + co * u[0] - si * u[1], cq[1] + si * u[0] + co * u[1]] as P2];
  })));
}
/** 仮定を守ったまま、形 d から形 e まで少しずつ動かす。とちゅうで図がおかしくなったら null */
function walk(d: Dia, e: Dia, facts: readonly Fact[], n: number): Dia[] | null {
  const out: Dia[] = [d];
  for (let i = 1; i <= n; i++) {
    const prev = out[i - 1];
    const next = i === n ? e : settle(d, facts, Object.fromEntries(d.pts.map((p) => [p, lerpP(prev.P[p], e.P[p], 1 / (n - i + 1))])));
    if (!next || !fine(next, { min: 8, side: 0.04 })) return null;
    /* 動きが、とちゅうでとんでいないか */
    if (Math.max(...d.pts.map((p) => dist(next.P[p], prev.P[p]))) > (0.5 * d.size) / Math.sqrt(n)) return null;
    out.push(next);
  }
  return out;
}
/** 図のならび（sway の結果など）の、t（0〜1）の所の形 */
export function along(D: readonly Dia[], t: number): Dia {
  const x = Math.min(D.length - 1, Math.max(0, t * (D.length - 1))),
    i = Math.min(D.length - 2, Math.floor(x));
  if (D.length < 2) return D[0];
  return D[0].at(Object.fromEntries(D[0].pts.map((p) => [p, lerpP(D[i].P[p], D[i + 1].P[p], x - i)])));
}
/** 1問ぶんの材料（prepare の結果） */
export interface Ready {
  /** 仮定に合わせた図 */
  d: Dia;
  givens: readonly Given[];
  goal: Fact;
  /** 証明。この仮定だけでは言えないときは null */
  proof: Proof | null;
  packs: readonly Pack[];
}
/** 図・仮定・結論から、1問ぶんをまとめて用意する。出題でも、入力された問題でも、ここを通せばよい。
 *  - 仮定をぜんぶ守る図がかけない（つぶれる）ときは null。画面では「この仮定では、図をかけません」と言って、えらびなおしてもらう
 *  - この仮定だけでは言えないときは、proof が null。図は「結論が成り立って見える形」にしておく（見た目にだまされないことを学ぶため）→ writeShort へ */
export function prepare(src: Diagram, giv: readonly Given[] | ((d: Dia) => readonly Given[]), goal: Fact, packs: readonly Pack[] = [BASE]): Ready | null {
  const d0 = new Dia(src);
  const givens = typeof giv === 'function' ? giv(d0) : giv;
  const facts = givens.flatMap((x) => x.f);
  const d1 = settle(d0, facts);
  if (!d1 || !fine(d1)) return null;
  const proof = new Prover(d1, givens, { packs }).prove(goal);
  const d2 = proof ? d1 : settle(d1, [...facts, goal]);
  return { d: d2 && fine(d2) ? d2 : d1, givens, goal, proof, packs };
}
/** prepare が null を返すわけ（問題を作っているときに調べる。画面に出す文は、使う単元で書く）。図をかけるときは null。
 *  引数は prepare と同じならびで、図をかけるかどうかには、結論は関係ないので省ける */
export function whyNot(src: Diagram, giv: readonly Given[] | ((d: Dia) => readonly Given[]), _goal?: Fact, _packs?: readonly Pack[]): NoFig | null {
  const d0 = new Dia(src);
  const givens = typeof giv === 'function' ? giv(d0) : giv;
  const fit = (g: readonly Given[]): Dia | null => settle(d0, g.flatMap((x) => x.f));
  const d1 = fit(givens);
  if (d1) return flaw(d1);
  /* どの仮定が合わないのかは、1つずつはずしてみて、図をかけるようになるかで分かる */
  const at = givens.filter((_, i) => fit(givens.filter((_g, j) => j !== i))).map((g) => g.t);
  return { k: 'clash', at, t: `仮定どうしが合わない${at.length > 1 ? `（${at.join('、')} のうち、どれか1つをはずすと合う）` : at.length ? `（${at[0]} をはずすと合う）` : ''}` };
}
/** たりないものをさがす：候補のうち、1つ足すと結論が言えるようになるもの（候補の番号） */
export function missing(d: Dia, givens: readonly Given[], goal: Fact, cand: readonly Given[], packs?: readonly Pack[]): number[] {
  const out: number[] = [];
  cand.forEach((c, i) => {
    const G = [...givens, c];
    const e = settle(
      d,
      G.flatMap((g) => g.f),
    );
    if (e && new Prover(e, G, { packs }).can(goal)) out.push(i);
  });
  return out;
}

/* ================================================================
 * 7. 図をかく（ProofFig）
 * ================================================================ */

/** 図形 a を、同じ形の b に重ねる動き（t = 0 で a、t = 1 で b）。向きが同じなら回しながら、裏返しなら裏返しながら。大きさがちがえば、のびちぢみもする */
export function carryTo(a: readonly P2[], b: readonly P2[]): (t: number) => P2[] {
  const ca = centroid(a),
    cb = centroid(b);
  const da = dirOf(a[0], a[1]),
    db = dirOf(b[0], b[1]);
  const s1 = dist(b[0], b[1]) / (dist(a[0], a[1]) || 1);
  const flip = signedArea(a) * signedArea(b) < 0;
  let th = db - da;
  th = ((((th + 180) % 360) + 360) % 360) - 180;
  if (th <= -179.999) th = 180;
  const ax = ((da + db) / 2) * (Math.PI / 180),
    u: P2 = [Math.cos(ax), Math.sin(ax)],
    v: P2 = [-u[1], u[0]];
  return (t) => {
    const c = lerpP(ca, cb, t),
      k = 1 + (s1 - 1) * t;
    return a.map((p) => {
      const q = sub(p, ca);
      if (!flip) {
        const r = th * t * (Math.PI / 180),
          co = Math.cos(r),
          si = Math.sin(r);
        return [c[0] + k * (q[0] * co - q[1] * si), c[1] + k * (q[0] * si + q[1] * co)];
      }
      const x = dot(q, u) * k,
        y = dot(q, v) * k * Math.cos(Math.PI * t);
      return [c[0] + u[0] * x + v[0] * y, c[1] + u[1] * x + v[1] * y];
    });
  };
}

/** 図の印の役わり。色で見分ける：仮定（わかっていること）＝緑、自分で見つけたこと＝紫、結論（示したいこと）＝赤。2つの三角形は青とだいだい */
export type Role = 'given' | 'found' | 'goal';
export const ROLE_PEN: Record<Role, Pen> = { given: 'c', found: 'd', goal: 'e' };
export interface Mark {
  f: Fact;
  role: Role;
  /** いま注目しているもの（太く光る） */
  hot?: boolean;
  /** うすくする */
  o?: number;
  /** 等しい印（‖ や弧の数）をつけるか。省くと、結論いがいにつける（結論は、まだ等しいと言えていないので、太い線だけにする） */
  equal?: boolean;
  /** 「？」をつける（これから示すこと） */
  ask?: boolean;
}
export interface Look {
  /** 読み上げの文 */
  alt: string;
  marks?: readonly Mark[];
  /** 色をつける2つの三角形（青・だいだい） */
  tri?: readonly [string, string];
  /** 三角形いがいの線をうすくする（省くと、tri があるときだけ、うすくする） */
  dim?: boolean;
  /** 形を変えるとき（sway の途中など） */
  d?: Dia;
  /** 頂点の名前のずらし（px）。省くと、線に重ならない所に自動で置く */
  at?: Readonly<Record<string, readonly [number, number]>>;
  /** この線分と、この点の名前だけをかく（作図のとちゅうや、補助線をひく前の図） */
  part?: { segs: readonly string[]; pts: readonly string[] };
  /** 足す部品。書くと、ProofFig にあずけた extra のかわりに、これを出す */
  extra?: readonly El[];
  /** 線の下にかく部品。書くと、ProofFig にあずけた back のかわりに、これを出す */
  back?: readonly El[];
}
/** 図の幅（スマホの幅にそろえた、基準の幅） */
const W = 343;
const PAD = 25;
const RAD = Math.PI / 180;
const clamp01 = (t: number): number => Math.min(1, Math.max(0, t));

/* ---- 文字の置き場所：「？」と長さの数は、図の部品がぜんぶそろってから、点の名前・点・ほかの印をよけた所をえらぶ ---- */

/** 画面の上の四角（px） */
interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}
/** 1つの文字の、置いてよい所の候補。c は文字（場所だけがちがう）、w はその場所の「いやさ」（0 がいちばんよい）。
 *  on は、その文字がのる辺（この線にかぶるのは、かまわない）、skip は、その文字がのる点線の弧の id */
interface Slot {
  c: readonly TxtEl[];
  w: readonly number[];
  on?: readonly [P2, P2];
  skip?: string;
}
const SLOT = new WeakMap<El, Slot>();
const slot = (s: Slot): El => {
  const e: El = { ...s.c[0] };
  SLOT.set(e, s);
  return e;
};
/** 何番目の候補をえらんだか（id ごと） */
type Picked = ReadonlyMap<string, number>;
/** 候補から、出す文字を決める */
type Spots = (id: string, s: Slot) => TxtEl;
const still = (a: Picked): Spots => (id, s) => s.c[a.get(id) ?? 0];
/** 形が変わる動きでは、はじめの置き場所から終わりの置き場所へ、少しずつうつす（1枚ごとにえらぶと、場所がとぶ） */
const glide = (a: Picked, b: Picked, t: number): Spots => (id, s) => {
  const p = s.c[a.get(id) ?? b.get(id) ?? 0],
    q = s.c[b.get(id) ?? a.get(id) ?? 0];
  const mix = (x: number = 0, y: number = 0): number => x + (y - x) * t;
  return { ...p, p: lerpP(p.p, q.p, t), dx: mix(p.dx, q.dx), dy: mix(p.dy, q.dy) };
};
/** 辺の上の置き場所（はしからの割合）と、そのいやさ。まん中がいちばんよい */
const SPREAD = [[0.5, 0], [0.42, 1.5], [0.58, 1.5], [0.34, 3], [0.66, 3], [0.27, 5], [0.73, 5], [0.2, 7], [0.8, 7]] as const;

const fat = (r: Box, x: number, y: number): Box => ({ x0: r.x0 - x, x1: r.x1 + x, y0: r.y0 - y, y1: r.y1 + y });
const around = (p: P2, r: number): Box => ({ x0: p[0] - r, x1: p[0] + r, y0: p[1] - r, y1: p[1] + r });
/** 2つの四角のすき間（px）。重なっていれば、マイナス */
const room = (a: Box, b: Box): number => {
  const x = Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1),
    y = Math.max(a.y0, b.y0) - Math.min(a.y1, b.y1);
  return x > 0 && y > 0 ? Math.hypot(x, y) : Math.max(x, y);
};
/** 線分 pq のうち、四角の中にある長さ */
function inBox(p: P2, q: P2, r: Box): number {
  let [t0, t1] = [0, 1];
  for (const [i, lo, hi] of [[0, r.x0, r.x1], [1, r.y0, r.y1]] as const) {
    const v = q[i] - p[i];
    if (Math.abs(v) < 1e-9) {
      if (p[i] < lo || p[i] > hi) return 0;
      continue;
    }
    const [a, b] = [(lo - p[i]) / v, (hi - p[i]) / v];
    t0 = Math.max(t0, Math.min(a, b));
    t1 = Math.min(t1, Math.max(a, b));
  }
  return t1 > t0 ? (t1 - t0) * dist(p, q) : 0;
}
/** どの候補がいちばんよいかを、文字ごとにえらぶ。点の名前や点そのものをかくすのがいちばん悪く、つぎが印、そのつぎが、ほかの線 */
function spotsOf(s: Scene): Picked {
  const H = sceneHeight(s, W),
    T = transform(s, W, H),
    px = (p: P2): P2 => [T.x(p), T.y(p)];
  const tags: Box[] = [],
    pts: Box[] = [],
    signs: Box[] = [],
    nums: Box[] = [],
    lines: { id: string; a: P2; b: P2 }[] = [];
  const chain = (id: string, p: readonly P2[]): void => p.slice(1).forEach((b, i) => lines.push({ id, a: p[i], b }));
  for (const e of s.els) {
    if ((e.o ?? 1) < 0.1 || SLOT.has(e)) continue;
    const l = labelOf(e, T);
    if (l) tags.push(fat(labelRect(l), l.box ? 3 : 0, -2));
    if (e.k === 'dot' || (e.k === 'txt' && /^[ab]?v[A-Z\d]/.test(e.id))) pts.push(around(px(e.p), 3));
    if (e.k === 'seg' && (e.tick || e.par)) signs.push(around(px(lerpP(e.a, e.b, 0.5)), 6));
    else if (e.k === 'ang') {
      const c = px(e.c),
        r = e.r ?? 18;
      const at = (a: number, k: number): P2 => [c[0] + k * Math.cos(a * RAD), c[1] - k * Math.sin(a * RAD)];
      chain(e.id, e.right ? [at(e.a0, r), at((e.a0 + e.a1) / 2, r * Math.SQRT2), at(e.a1, r)] : Array.from({ length: 6 }, (_, i) => at(e.a0 + ((e.a1 - e.a0) * i) / 5, r)));
    } else if (e.k === 'dim') {
      const [a, b] = [px(e.a), px(e.b)],
        n = dist(a, b) || 1;
      chain(e.id, Array.from({ length: 9 }, (_, i): P2 => {
        const t = i / 8,
          h = (4 * (e.off ?? 16) * t * (1 - t)) / n;
        return [a[0] + (b[0] - a[0]) * t + (b[1] - a[1]) * h, a[1] + (b[1] - a[1]) * t - (b[0] - a[0]) * h];
      }));
    } else if (e.k !== 'poly' || e.line !== false) for (const [a, b] of strokes(e)) lines.push({ id: e.id, a: px(a), b: px(b) });
  }
  const got = new Map<string, number>(),
    mate = new Map<string, number>();
  for (const e of s.els) {
    const S = SLOT.get(e);
    if (!S) continue;
    /* のっている辺と、同じ直線の上の線は、かぶってもよい */
    const on = S.on && ([px(S.on[0]), px(S.on[1])] as const);
    const off = (p: P2): number => (on ? Math.abs(cross(unit(sub(on[1], on[0])), sub(p, on[0]))) : 99);
    const near = lines.filter((l) => l.id !== S.skip && (off(l.a) > 1.5 || off(l.b) > 1.5));
    const toll = (r: Box): number => {
      let c = 0,
        cut = 0;
      for (const b of tags) {
        const g = room(r, b);
        c += g < 0 ? 60 - 6 * g : g < 3 ? 3 * (3 - g) : 0;
      }
      for (const b of pts) {
        const g = room(r, b);
        c += g < 0 ? 40 - 3 * g : g < 2 ? 2 - g : 0;
      }
      for (const b of signs) if (room(r, b) < 0) c += 25;
      /* 長さの数が2つ近くにならぶと、5 と 8 が「58」に見えるので、間をあける */
      if (S.c[0].v !== '？') for (const b of nums) c += 0.6 * Math.max(0, 14 - Math.max(0, room(r, b)));
      for (const l of near) {
        const n = inBox(l.a, l.b, r);
        if (n > 0.5) cut = Math.max(cut, 9 + 0.5 * n);
      }
      const out = Math.max(1 - r.x0, 1 - r.y0, r.x1 - W + 1, r.y1 - H + 1);
      return c + cut + (out > 0 ? 80 + 5 * out : 0);
    };
    /* 2つで1組の「？」は、できるだけ同じ割合の所に置く（左右でそろって見えるように） */
    const pal = e.id.replace(/[12]q$/, '');
    let best = 0,
      low = Infinity,
      at: Box | null = null;
    S.c.forEach((c, i) => {
      const r = fat(labelRect(labelOf(c, T)!), 3, 0),
        v = S.w[i] + toll(r) + ((mate.get(pal) ?? i) === i ? 0 : 1.2);
      if (v < low - 1e-9) [best, low, at] = [i, v, r];
    });
    got.set(e.id, best);
    mate.set(pal, best);
    if (at) tags.push(fat(at, 0, -2));
    if (at && S.c[0].v !== '？') nums.push(at);
  }
  return got;
}
/** 動きの途中の1枚で、文字どうしがぶつかったら、片方をうすくする（どちらも読めないより、片方だけでも読めるほうがよい。はなれれば、また出てくる）。
 *  残すのは、もとの図の文字（id が g で始まる）→ 数や「？」→ 1つめの三角形の名前（av）→ 2つめの三角形の名前（bv）の順 */
export function hush(s: Scene): Scene {
  const T = transform(s, W, sceneHeight(s, W));
  const rank = (id: string): number => (/^bv\d/.test(id) ? 0 : /^av\d/.test(id) ? 1 : id.startsWith('g') ? 3 : 2);
  const L = s.els
    .flatMap((e, i) => {
      const l = labelOf(e, T);
      return l && l.o > 0 ? [{ i, n: rank(e.id), r: labelRect(l), o: l.o }] : [];
    })
    .sort((a, b) => b.n - a.n || a.i - b.i);
  L.forEach((x, k) => {
    /* はなれているほど、また、相手がうすいほど、はっきり出す */
    x.o *= L.slice(0, k).reduce((m, y) => Math.min(m, Math.max(clamp01(room(x.r, y.r) / 4), clamp01(1 - y.o / 0.2))), 1);
  });
  const o = new Map(L.map((x) => [x.i, x.o]));
  return { ...s, els: s.els.map((e, i) => (o.has(i) && o.get(i)! < (e.o ?? 1) ? { ...e, o: o.get(i)! } : e)) };
}

export class ProofFig {
  readonly d: Dia;
  readonly h: number;
  readonly view: { x0: number; y0: number; x1: number; y1: number };
  /** 図の座標の 1 が、何 px か */
  readonly k: number;
  /** 辺・角ごとの、印の数（‖ の本数・弧の数） */
  private readonly book = new Map<string, number>();
  private readonly cnt: Record<string, number> = {};
  /** 外がわの弧につける印の場所（弧の上の 0〜1） */
  private readonly spot = new Map<string, number>();

  /** いつも足しておく部品（円・折る前の点線・作図の弧など。図の座標で書く） */
  private readonly extra: readonly El[];
  /** いちばん下にかく部品（池・川・色をつけた面など） */
  private readonly back: readonly El[];

  /** also：動いたあとの形。extra：いつも足しておく部品（線の上にかく）。room：わくに入れておきたい点。この3つは、わくに入りきるように、いっしょに見て大きさを決める。
   *  back：線の下にかく部品（川など、わくのはしまで広げる背景）。大きさを決めるのには使わない */
  constructor(d: Dia, o: { h?: number; also?: readonly Dia[]; extra?: readonly El[]; back?: readonly El[]; room?: readonly P2[] } = {}) {
    this.d = d;
    this.extra = o.extra ?? [];
    this.back = o.back ?? [];
    const b = bounds([...[d, ...(o.also ?? [])].flatMap((e) => [...Object.values(e.P), ...rings(e).flatMap(corners)]), ...this.extra.flatMap(corners), ...(o.room ?? [])]);
    const vw = b.x1 - b.x0 || 1,
      vh = b.y1 - b.y0 || 1;
    this.view = b;
    /* とちゅうに点がある線分の長さは、外がわの弧で示す（tick）。その線が図の上か下のふちにあるときは、弧の分だけ、ふちを広くする */
    const g = centroid(Object.values(d.P));
    const wide = { t: false, b: false };
    for (const L of d.lines) {
      const [p, q] = [d.P[L[0]], d.P[L[L.length - 1]]];
      const n = unit(sub(q, p));
      if (Math.abs(n[0]) < 0.8) continue;
      const low = (p[1] + q[1]) / 2 < g[1];
      if (low && Math.max(p[1], q[1]) - b.y0 < 0.06 * vh) wide.b = true;
      if (!low && b.y1 - Math.min(p[1], q[1]) < 0.06 * vh) wide.t = true;
    }
    const [pt, pb] = [wide.t ? 35 : PAD, wide.b ? 35 : PAD];
    this.pad = [pt, PAD, pb, PAD];
    this.h = o.h ?? Math.round(Math.min(216, Math.max(128, (vh / vw) * (W - 2 * PAD) + pt + pb)));
    this.k = Math.min((W - 2 * PAD) / vw, (this.h - pt - pb) / vh);
  }
  private readonly pad: readonly [number, number, number, number];
  /** わくぜんたい（図の座標） */
  get box(): { x0: number; y0: number; x1: number; y1: number } {
    const { x0, y0, x1, y1 } = this.view,
      [pt, , pb] = this.pad,
      sx = (W - (x1 - x0) * this.k) / 2 / this.k,
      sy = (this.h - pt - pb - (y1 - y0) * this.k) / 2 / this.k;
    return { x0: x0 - sx, x1: x1 + sx, y0: y0 - sy - pb / this.k, y1: y1 + sy + pt / this.k };
  }
  /** 文字が、わくの外に出ないように、ずらしをちぢめる（p は図の座標、dx・dy は px、w は文字の半分の幅） */
  private inside(p: P2, dx: number, dy: number, w: number): { dx: number; dy: number } {
    const b = this.box,
      X = (p[0] - b.x0) * this.k,
      Y = (b.y1 - p[1]) * this.k;
    return { dx: Math.min(W - w, Math.max(w, X + dx)) - X, dy: Math.min(this.h - 10, Math.max(10, Y + dy)) - Y };
  }
  private frame(alt: string, els: El[]): Scene {
    return { view: this.view, h: this.h, pad: this.pad, alt, els };
  }
  /** 印の数を決める。前に印をつけた辺・角と同じ組なら、同じ数にする */
  private count(kind: string, a: string, b: string): number {
    const x = this.book.get(`${kind}${a}`),
      y = this.book.get(`${kind}${b}`);
    const n = x ?? y ?? (this.cnt[kind] = (this.cnt[kind] ?? 0) + 1);
    this.book.set(`${kind}${a}`, n);
    this.book.set(`${kind}${b}`, n);
    return Math.min(4, n);
  }
  /** 頂点の名前の場所（まわりの線に重ならない向き） */
  names(d: Dia = this.d): Record<string, readonly [number, number]> {
    const L = [...d.edges.map(([a, b]) => [d.P[a], d.P[b]] as const), ...rings(d).flatMap(strokes), ...this.extra.flatMap(strokes)],
      g = centroid(Object.values(d.P));
    return Object.fromEntries(
      d.pts.map((p) => {
        const a = d.src.dir?.[p];
        if (a !== undefined) return [p, [13 * Math.cos(a * RAD), -13 * Math.sin(a * RAD)] as const];
        const t = vtxFree(p, d.P[p], p, L, this.k, { from: g, d: 13 });
        return [p, [t.dx ?? 0, t.dy ?? 0] as const];
      }),
    );
  }
  /** 長さが等しい印。まん中に短い線をつける。とちゅうに点がある線分は、外がわの点線の弧につける（どこからどこまでかが分かるように） */
  private tick(id: string, d: Dia, s: string, n: number, pen: Pen, m: Mark): El[] {
    const [a, b] = names(s),
      A = d.P[a],
      B = d.P[b],
      k = this.k,
      L = dist(A, B) * k;
    const o = m.o !== undefined ? { o: m.o } : {};
    const line = d.lineOf(a, b);
    const long = !!line && Math.abs(line.indexOf(a) - line.indexOf(b)) > 1;
    const out: El[] = [];
    const bare = !(m.equal ?? m.role !== 'goal');
    if (m.hot || bare) out.push(seg(`${id}h`, A, B, { pen, w: 5, ...(m.hot ? { hot: true } : {}), enter: 'fade', ...o }));
    if (m.ask) out.push(this.askOn(`${id}q`, d, A, B, { pen, ...o }));
    if (bare) return out;
    const e = Math.min(0.3, (3 + 2.3 * n) / L);
    if (!long) {
      out.push(seg(id, lerpP(A, B, 0.5 - e), lerpP(A, B, 0.5 + e), { pen, tick: n, w: m.hot ? 5 : 2.6, enter: 'fade', ...o }));
      return out;
    }
    const g = centroid(Object.values(d.P)),
      u = unit(sub(B, A));
    let nv: P2 = [-u[1], u[0]];
    const c = lerpP(A, B, 0.5);
    if (dot(nv, sub(c, g)) < 0) nv = [-nv[0], -nv[1]];
    const off = 23,
      left0 = cross(u, nv) > 0;
    /* 弧の上の、t（0〜1）の所と、そこでの弧の向き */
    const on = (t: number): P2 => add(lerpP(A, B, t), mul(nv, (4 * off * t * (1 - t)) / k));
    const way = (t: number): P2 => unit(add(sub(B, A), mul(nv, (4 * off * (1 - 2 * t)) / k)));
    /* 印が、とちゅうの点の名前（D や E）に重ならない所をえらぶ。形が動いているとちゅうで場所が変わらないように、はじめの1回だけ決める */
    let t = this.spot.get(s);
    if (t === undefined) {
      const tag = this.names(d);
      const room = (x: number): number => Math.min(...d.pts.map((p) => dist(mul(on(x), k), add(mul(d.P[p], k), [tag[p][0], -tag[p][1]]))));
      const T = [0.5, 0.4, 0.6, 0.32, 0.68];
      t = T.find((x) => room(x) > 19) ?? [...T].sort((x, y) => room(y) - room(x))[0];
      this.spot.set(s, t);
    }
    const q = on(t),
      w = mul(way(t), e * (L / k));
    out.push(dim(`${id}d`, A, B, '', { off: left0 ? off : -off, pen, ...o }));
    out.push(seg(id, sub(q, w), add(q, w), { pen, tick: n, w: 1.6, enter: 'fade', ...o }));
    return out;
  }
  private arc(id: string, d: Dia, s: string, n: number, pen: Pen, m: Mark, right: boolean, up: number): El[] {
    const [a, o, b] = names(s);
    const w = d.deg(s);
    const op = m.o !== undefined ? { o: m.o } : {};
    if (right) return [ang(id, d.P[a], d.P[o], d.P[b], { pen, right: true, r: 11, w: m.hot ? 3 : 2, ...(m.hot ? { hot: true } : {}), enter: 'fade', ...op })];
    /* せまい角ほど、頂点から遠くに書く */
    const r = Math.min(34, Math.max(17, 8.5 / Math.sin((Math.min(w, 170) / 2) * RAD))) + 4 * (n - 1) + 6 * up;
    const q = m.ask ? [this.askIn(`${id}q`, d.P[a], d.P[o], d.P[b], r, { pen, ...op })] : [];
    return [...q, ang(id, d.P[a], d.P[o], d.P[b], { pen, n, r, w: m.hot ? 2.6 : 2, fill: m.hot ? 0.32 : 0.12, ...(m.hot ? { hot: true } : {}), ...op })];
  }
  /** 図のまん中（どちらが外がわかを知るため）。取り出した三角形では、その三角形のまん中 */
  private core(d: Dia): P2 {
    return d instanceof PlainDia ? d.mid : centroid(Object.values(d.P));
  }
  /** 辺につける「？」。まん中が、点の名前や交点とぶつかるときのために、辺の上の別の所と、少し外（だめなら内）も候補にする。短い辺では、辺がかくれてしまうので、はじめから外がよい */
  private askOn(id: string, d: Dia, A: P2, B: P2, o: { pen: Pen; o?: number }): El {
    const n = unit([A[1] - B[1], B[0] - A[0]]),
      out = dot(n, sub(lerpP(A, B, 0.5), this.core(d))) < 0 ? mul(n, -1) : n;
    const c: TxtEl[] = [],
      w: number[] = [];
    for (const [s, w0] of [[0, Math.max(0, (48 - dist(A, B) * this.k) * 0.6)], [14, 8], [-14, 11]])
      for (const [t, w1] of SPREAD) {
        c.push(txt(id, lerpP(A, B, t), '？', { dx: s * out[0], dy: -s * out[1], size: 12.5, box: true, ...o }));
        w.push(w0 + w1);
      }
    return slot({ c, w, on: [A, B] });
  }
  /** 角につける「？」。弧のすぐ外がふつう。ほかの線や名前とぶつかるときのために、頂点から遠い所と、広い角なら少し横も候補にする */
  private askIn(id: string, a: P2, o: P2, b: P2, r: number, op: { pen: Pen; o?: number }): El {
    const u = angTxt(id, a, o, b, '？', { d: 1 }),
      wide = angleAt(a, o, b),
      /* 角からはなれすぎると、どの角の「？」か分からなくなるので、短いほうの辺の7割まで */
      end = 0.7 * Math.min(dist(a, o), dist(b, o)) * this.k;
    const c: TxtEl[] = [],
      w: number[] = [];
    for (const [turn, w0] of wide > 44 ? [[0, 0], [0.22, 2.5], [-0.22, 2.5]] : [[0, 0]])
      for (const [far, w1] of [[11, 0], [17, 1.5], [24, 3], [32, 5], [40, 7], [48, 9]]) {
        if (far > 11 && r + far > end) break;
        const v = rotV([u.dx ?? 0, -(u.dy ?? 0)], turn * wide);
        c.push(txt(id, o, '？', { dx: (r + far) * v[0], dy: -(r + far) * v[1], size: 12.5, ...op }));
        w.push(w0 + w1);
      }
    return slot({ c, w });
  }
  /** 辺の長さの数（や文字）。辺のまん中の、外がわがふつう。from は、数を置かないがわの点 */
  private numOn(id: string, a: P2, b: P2, v: string, from: P2, o: { pen: Pen; o?: number }): El {
    const n = unit([a[1] - b[1], b[0] - a[0]]),
      out = dot(n, sub(lerpP(a, b, 0.5), from)) < 0 ? mul(n, -1) : n;
    /* x+2 のように横に長い文字は、たての辺にかぶらないように、もう少しはなす */
    const d = Math.max(12, 5 + (Math.abs(out[0]) * mWidth(mx(v)) * 13) / 2 + Math.abs(out[1]) * 6.5);
    const c: TxtEl[] = [],
      w: number[] = [];
    for (const [s, w0] of [[1, 0], [-1, 6]])
      for (const [t, w1] of SPREAD) {
        c.push(txt(id, lerpP(a, b, t), v, { dx: s * d * out[0], dy: -s * d * out[1], size: 13, box: true, ...o }));
        w.push(w0 + w1);
      }
    return slot({ c, w, on: [a, b] });
  }
  /** とちゅうに点がある辺の長さの数。外がわにふくらんだ点線の弧の上に置く（どこからどこまでの長さかが分かるように）。まん中の点の名前とぶつかるときは、弧の上でずらす */
  private numArc(id: string, a: P2, b: P2, v: string, from: P2, o: { pen: Pen; o?: number }): El[] {
    const left0 = cross(sub(b, a), sub(from, a)) < 0,
      n = unit([a[1] - b[1], b[0] - a[0]]),
      out = left0 ? n : mul(n, -1);
    const off = Math.max(23, 6 + (Math.abs(out[0]) * mWidth(mx(v)) * 13) / 2 + Math.abs(out[1]) * 6.5);
    const c = SPREAD.map(([t]) => txt(`${id}t`, lerpP(a, b, t), v, { dx: 4 * off * t * (1 - t) * out[0], dy: -4 * off * t * (1 - t) * out[1], size: 13, box: true, ...o }));
    return [dim(`${id}d`, a, b, '', { off: left0 ? off : -off, ...o }), slot({ c, w: SPREAD.map(([, w]) => w), skip: `${id}d` })];
  }
  /** 長さの数と、比でくらべる辺の印。where は、その辺がある場所（はしの2点と、数を置かないがわの点。とちゅうに点があれば long） */
  private sizeEls(m: Mark, pre: string, where: (s: string) => readonly { a: P2; b: P2; from: P2; long?: boolean }[]): El[] {
    const f = m.f,
      pen = ROLE_PEN[m.role],
      op = m.o !== undefined ? { o: m.o } : {},
      hot = m.hot ? { hot: true } : {};
    const list = f.k === 'len' ? [f.a] : f.k === 'rate' ? [f.a, f.b!] : [f.a, f.b!, f.c!, f.d!];
    return [...new Set(list)].flatMap((s) =>
      where(s).flatMap(({ a, b, from, long }, j): El[] => {
        const id = `${pre}${f.k}${this.d.segKey(s)}${j}`;
        const line = f.k !== 'len' || m.hot ? [seg(`${id}h`, a, b, { pen, w: 5, enter: 'fade', ...hot, ...op })] : [];
        if (f.k !== 'len') return line;
        const v = f.t ?? String(f.v);
        return [...line, ...(long ? this.numArc(id, a, b, v, from, { pen, ...op }) : [this.numOn(`${id}t`, a, b, v, from, { pen, ...op })])];
      }),
    );
  }
  /** 1つの事実の印。左の形と右の形がちがう（取り出してならべる）ときは、どちらの図にかくかを side で決める。all は、同じ図の印ぜんぶ */
  private markEls(m: Mark, d1: Dia, d2: Dia, pre: string, turn: Map<string, number>, all: readonly Mark[] = []): El[] {
    const f = m.f,
      pen = ROLE_PEN[m.role],
      id = `${pre}${factKey(this.d, f).replace(/\s+/g, '')}`;
    const up = (s: string): number => {
      const o = names(s)[1],
        i = turn.get(pre + o) ?? 0;
      turn.set(pre + o, i + 1);
      return i;
    };
    switch (f.k) {
      case 'seg': {
        const n = m.equal ?? m.role !== 'goal' ? this.count('s', this.d.segKey(f.a), this.d.segKey(f.b!)) : 1;
        return [...this.tick(`${id}1`, d1, f.a, n, pen, m), ...(d1 === d2 && isCommon(this.d, f) ? [] : this.tick(`${id}2`, d2, f.b!, n, pen, m))];
      }
      case 'ang': {
        const right = this.isSquare(d1, m, f.a);
        const n = right || !(m.equal ?? m.role !== 'goal') ? 1 : this.count('a', this.d.angKey(f.a), this.d.angKey(f.b!));
        const name = (s: string, i: number): string => (right ? this.sqId(pre, s, d1 === d2 ? '' : String(i)) : `${id}${i}`);
        return [...this.arc(name(f.a, 1), d1, f.a, n, pen, m, right, up(f.a)), ...(d1 === d2 && isCommon(this.d, f) ? [] : this.arc(name(f.b!, 2), d2, f.b!, n, pen, m, right, d1 === d2 ? up(f.b!) : 0))];
      }
      case 'deg': {
        const right = f.v === 90;
        const [a, o, b] = names(f.a),
          i = up(f.a);
        return [
          ...this.arc(right ? this.sqId(pre, f.a) : `${id}1`, d1, f.a, 1, pen, m, right, i),
          ...(right ? [] : [angTxt(`${id}t`, d1.P[a], d1.P[o], d1.P[b], `${f.v}°`, { pen, size: 12.5, d: 34 + 17 * i, box: true, ...(m.o !== undefined ? { o: m.o } : {}) })]),
        ];
      }
      case 'par': {
        const n = this.count('p', this.d.lineId(f.a), this.d.lineId(f.b!));
        return [f.a, f.b!].map((s, i) => {
          const [a, b] = names(s);
          /* 平行の印の矢の向きを、2本でそろえる */
          const [A, B] = i && dot(dirS(d1, f.a), dirS(d1, f.b!)) < 0 ? [d1.P[b], d1.P[a]] : [d1.P[a], d1.P[b]];
          const op = m.o !== undefined ? { o: m.o } : {},
            w = m.hot ? 4.5 : 2.4,
            e = Math.min(0.2, (6 + 3 * n) / (dist(A, B) * this.k));
          /* 矢の印は、まん中より少し先につける（まん中には、長さが等しい印がつくことがあるため） */
          return [seg(`${id}${i}`, A, B, { pen, w, enter: 'fade', ...(m.hot ? { hot: true } : {}), ...op }), seg(`${id}${i}m`, lerpP(A, B, 0.66 - e), lerpP(A, B, 0.66 + e), { pen, par: n, w, enter: 'fade', ...op })];
        }).flat();
      }
      case 'perp': {
        const o = onLine(d1, f.a).find((x) => onLine(d1, f.b!).includes(x));
        if (!o) return [];
        const nb = (s: string): string => {
          const L = onLine(d1, s);
          return L[L.indexOf(o) + 1] ?? L[L.indexOf(o) - 1];
        };
        /* 同じ所の直角を、ほかの印（∠AMP＝∠BMP＝90° など）も書いているとき：あとの印が書くなら、ここでは書かない。先の印が書いてあるなら、その □ を、この印の色に塗りかえる */
        const keys = this.corners(d1, f),
          here = all.indexOf(m);
        const same = all.flatMap((x, j) => (x.f.k === 'deg' || x.f.k === 'ang' ? [x.f.a, x.f.b ?? x.f.a].filter((s) => keys.includes(this.d.angKey(s)) && this.isSquare(d1, x, s)).map((s) => ({ s, j })) : []));
        if (same.some((x) => x.j > here)) return [];
        return [...new Set(same.length ? same.map((x) => x.s) : [nb(f.a) + o + nb(f.b!)])].flatMap((s) => this.arc(this.sqId(pre, s), d1, s, 1, pen, m, true, 0));
      }
      case 'len':
      case 'rate':
      case 'ratio':
      case 'prod':
        return this.sizeEls(m, pre, (s) => {
          const [a, b] = names(s),
            L = d1.lineOf(a, b);
          /* その辺をふくむ三角形があれば、その外がわに数を書く */
          const t = this.d.tris.map(names).find((x) => x.includes(a) && x.includes(b));
          return [{ a: d1.P[a], b: d1.P[b], from: centroid((t ?? this.d.pts).map((x) => d1.P[x])), long: !!L && Math.abs(L.indexOf(a) - L.indexOf(b)) > 1 }];
        });
      case 'is':
        return [poly(`${id}p`, d1.poly(f.a), { pen, fill: m.hot ? 0.24 : 0.12, w: m.hot ? 3.4 : 2.4, enter: 'fade', ...(m.hot ? { hot: true } : {}), ...(m.o !== undefined ? { o: m.o } : {}) })];
      default:
        return def(f).els?.(d1, f, id, m) ?? [];
    }
  }
  /** 直角の印（□）で書く角 */
  private readonly squares = new Set<string>();
  /** その事実から、直角だと分かる角（垂直なら、交わる所のまわりの角ぜんぶ） */
  private corners(d: Dia, f: Fact): string[] {
    if (f.k === 'deg') return f.v === 90 ? [this.d.angKey(f.a)] : [];
    const o = f.k === 'perp' ? onLine(d, f.a).find((x) => onLine(d, f.b!).includes(x)) : undefined;
    if (!o) return [];
    const both = (s: string): string[] => {
      const L = onLine(d, s);
      return [L[L.indexOf(o) - 1], L[L.indexOf(o) + 1]].filter(Boolean);
    };
    return both(f.a).flatMap((x) => both(f.b!).map((y) => this.d.angKey(x + o + y)));
  }
  /** その角を、直角の印（□）で書くか */
  private isSquare(d: Dia, m: Mark, s: string): boolean {
    return m.f.k === 'deg' ? m.f.v === 90 : m.f.k === 'ang' && m.role !== 'goal' && Math.abs(d.deg(s) - 90) < 1e-4 && this.squares.has(this.d.angKey(s));
  }
  /** □ の id は、角で決める。同じ角の印が2つあっても、id が同じなので1つだけ残り、あとの色になる */
  private sqId(pre: string, s: string, i: string = ''): string {
    return `${pre}R${i}${this.d.angKey(s)}`;
  }

  /** もとの図 */
  scene(l: Look): Scene {
    return this.fit(l.alt, this.sheet(l));
  }
  /** 部品をならべて、1枚の図にする。「？」や長さの数の置き場所は、ここで決める（at があれば、それを使う） */
  private fit(alt: string, els: readonly El[], at?: Spots): Scene {
    const s = this.frame(alt, dedupe(els));
    if (!s.els.some((e) => SLOT.has(e))) return s;
    const got = at ?? still(spotsOf(s));
    return {
      ...s,
      els: s.els.map((e) => {
        const c = SLOT.get(e);
        return c ? got(e.id, c) : e;
      }),
    };
  }
  /** もとの図の部品（「？」や長さの数の置き場所は、まだ決めていない） */
  private sheet(l: Look): El[] {
    const d = l.d ?? this.d,
      at = l.at ?? this.names(d);
    const els: El[] = [...(l.back ?? this.back), ...rings(d)];
    const tri = l.tri;
    const inTri = (a: string, b: string): boolean => !!tri && tri.some((t) => [0, 1, 2].some((i) => onSide(d, names(t)[i] + names(t)[(i + 1) % 3], a, b)));
    const dimmed = l.dim ?? !!tri;
    if (tri) tri.forEach((t, i) => els.push(poly(`f${i}`, d.poly(t), { pen: i ? 'b' : 'a', fill: 0.17, line: false, enter: 'fade' })));
    for (const [a, b] of d.edges) if (!l.part || l.part.segs.some((s) => onSide(d, s, a, b))) els.push(seg(`s${pair(a, b)}`, d.P[a], d.P[b], { enter: 'none', w: 2, ...(dimmed && !inTri(a, b) ? { o: 0.32 } : {}) }));
    if (tri) tri.forEach((t, i) => els.push(poly(`t${i}`, d.poly(t), { pen: i ? 'b' : 'a', w: 2.8, enter: 'draw' })));
    const turn = new Map<string, number>(),
      marks = l.marks ?? [];
    /* 直角の角は、先にぜんぶ覚えておく（印のならび順によらず、また、あとの図で角だけの話になっても、□ で書けるように） */
    for (const m of marks) for (const k of this.corners(d, m.f)) this.squares.add(k);
    for (const m of marks) els.push(...this.markEls(m, d, d, 'm', turn, marks));
    for (const p of d.pts) if (!l.part || l.part.pts.includes(p)) els.push(txt(`v${p}`, d.P[p], p, { dx: at[p][0], dy: at[p][1], size: 15, enter: 'none' }));
    els.push(...(l.extra ?? this.extra));
    return els;
  }
  /** 形が変わる動き（sway の結果を渡す）。t = 0〜1 */
  morph(D: readonly Dia[], look: (d: Dia) => Look): (t: number) => Scene {
    const a = this.names(D[0]),
      b = this.names(D[D.length - 1]);
    let ends: readonly [Picked, Picked] | null = null;
    const pick = (d: Dia, at: Look['at']): Picked => spotsOf(this.frame('', dedupe(this.sheet({ ...look(d), d, at }))));
    return (t) => {
      ends ??= [pick(D[0], a), pick(D[D.length - 1], b)];
      const d = along(D, t);
      const at = Object.fromEntries(d.pts.map((p) => [p, [a[p][0] + (b[p][0] - a[p][0]) * t, a[p][1] + (b[p][1] - a[p][1]) * t] as const]));
      const l = { ...look(d), d, at };
      return this.fit(l.alt, this.sheet(l), glide(ends[0], ends[1], t));
    };
  }

  /* ---- 2つの三角形を取り出して、向きをそろえてならべる ---- */

  /** ならべたときの、2つの三角形の場所 */
  private places(a: string, b: string): { A: P2[]; B: P2[]; one: P2[] } {
    const p = this.d.poly(a),
      q0 = this.d.poly(b);
    const cx = (this.view.x0 + this.view.x1) / 2,
      cy = (this.view.y0 + this.view.y1) / 2,
      hw = W / 2 / this.k,
      hh = this.h / 2 / this.k,
      pad = 26 / this.k;
    /* 2つめは、1つめと同じ向きになるように、回すか裏返す */
    const same = signedArea(p) * signedArea(q0) > 0;
    const da = dirOf(p[0], p[1]),
      db = dirOf(q0[0], q0[1]);
    const turned = q0.map((x) => {
      const v = sub(x, q0[0]);
      const y: P2 = same ? v : reflectDir(v, db);
      return rotV(y, da - db);
    });
    const bp = bounds(p),
      bq = bounds(turned);
    const w = Math.max(bp.x1 - bp.x0, bq.x1 - bq.x0),
      h = Math.max(bp.y1 - bp.y0, bq.y1 - bq.y0);
    const side = Math.min((hw - 2 * pad) / w, (2 * hh - 2 * pad) / h),
      over = Math.min((2 * hw - 3 * pad) / w, (hh - 1.55 * pad) / h);
    const put = (g: readonly P2[], o: P2, s: number = Math.max(side, over)): P2[] => {
      const bb = bounds(g),
        m: P2 = [(bb.x0 + bb.x1) / 2, (bb.y0 + bb.y1) / 2];
      return g.map((x) => [o[0] + (x[0] - m[0]) * s, o[1] + (x[1] - m[1]) * s]);
    };
    const [wp, hp] = [bp.x1 - bp.x0, bp.y1 - bp.y0];
    const one = put(p, [cx, cy], Math.min((2 * hw - 4 * pad) / wp, (2 * hh - 2.2 * pad) / hp, 1.5 * Math.max(side, over) * Math.max(w / wp, h / hp)));
    return over > side * 1.02 ? { A: put(p, [cx, cy + hh / 2 - 0.08 * pad]), B: put(turned, [cx, cy - hh / 2 - 0.08 * pad]), one } : { A: put(p, [cx - hw / 2, cy]), B: put(turned, [cx + hw / 2, cy]), one };
  }
  private twin(a: string, b: string, A: readonly P2[], B: readonly P2[], l: Look, o: number = 1, join: boolean = false): El[] {
    const na = names(a),
      nb = names(b);
    const els: El[] = [];
    const op = o < 1 ? { o } : {};
    const tags = (ps: readonly P2[], ns: readonly string[], pre: string, pen: Pen): El[] => {
      const g = centroid(ps);
      return ps.map((p, i) => {
        const r = dirOf(g, p) * RAD;
        return txt(`${pre}v${i}`, p, join ? `#a{${na[i]}}・#b{${nb[i]}}` : ns[i], { ...this.inside(p, (join ? 25 : 13) * Math.cos(r), -(join ? 15 : 13) * Math.sin(r), join ? 21 : 9), pen, size: 15, enter: 'none', ...op });
      });
    };
    els.push(poly('f0', A, { pen: 'a', fill: 0.17, line: false, enter: 'none' }), poly('t0', A, { pen: 'a', w: 2.8, enter: 'none' }));
    els.push(poly('f1', B, { pen: 'b', fill: 0.17, line: false, enter: 'none' }), poly('t1', B, { pen: 'b', w: 2.8, enter: 'none' }));
    /* 印は、それぞれの三角形の頂点の場所で書く */
    const d1 = this.d.at({ ...this.d.P, ...Object.fromEntries(na.map((x, i) => [x, A[i]])) }),
      d2 = this.d.at({ ...this.d.P, ...Object.fromEntries(nb.map((x, i) => [x, B[i]])) });
    const turn = new Map<string, number>();
    for (const m of l.marks ?? []) for (const k of this.corners(this.d, m.f)) this.squares.add(k);
    const S = [...sidesOf(a, b), ...anglesOf(a, b)];
    /* 名前が s の辺がある場所（共通な辺なら、どちらの三角形にもある） */
    const where = (s: string): { a: P2; b: P2; from: P2 }[] =>
      [{ n: na, p: A }, { n: nb, p: B }].filter(({ n }) => names(s).every((x) => n.includes(x))).map(({ n, p }) => ({ a: p[n.indexOf(names(s)[0])], b: p[n.indexOf(names(s)[1])], from: centroid(p) }));
    for (const m of l.marks ?? []) {
      if (['len', 'rate', 'ratio', 'prod'].includes(m.f.k)) {
        els.push(...this.sizeEls({ ...m, ...(o < 1 ? { o } : {}) }, 'w', where));
        continue;
      }
      /* 三角形の辺・角になっているものだけ。名前も、その三角形の頂点で書きなおす */
      const f = S.find((x) => x.k === m.f.k && factKey(this.d, x) === factKey(this.d, m.f)) ?? S.find((x) => isCommon(this.d, x) && isCommon(this.d, m.f) && x.k === m.f.k && (x.k === 'seg' ? this.d.segKey(x.a) === this.d.segKey(m.f.a) : this.d.angKey(x.a) === this.d.angKey(m.f.a)));
      if (!f) continue;
      els.push(...this.markEls({ ...m, f, ...(o < 1 ? { o } : {}) }, new PlainDia(d1, centroid(A)), new PlainDia(d2, centroid(B)), 'w', turn));
    }
    if (join) els.push(...tags(A, na, 'a', 'k'));
    else els.push(...tags(A, na, 'a', 'a'), ...tags(B, nb, 'b', 'b'));
    return els;
  }
  /** 2つの三角形だけを、向きをそろえてならべた図。l.marks のうち、三角形の辺・角になっているものに印をつける */
  apart(a: string, b: string, l: Look): Scene {
    const { A, B } = this.places(a, b);
    return this.fit(l.alt, this.twin(a, b, A, B, l));
  }
  /** ならべた図での、「？」や長さの数の置き場所。取り出す動き・重なる動きの途中でも、ずっと同じ割合の所に置く */
  private spots(a: string, b: string, l: Look): Spots {
    const { A, B } = this.places(a, b);
    return still(spotsOf(this.frame('', dedupe(this.twin(a, b, A, B, l)))));
  }
  /** もとの図から取り出して、ならべる動き。back なら、逆の動き（もとの図にもどす） */
  pull(a: string, b: string, l: Look, back: boolean = false): (t: number) => Scene {
    const { A, B } = this.places(a, b),
      ma = carryTo(this.d.poly(a), A),
      mb = carryTo(this.d.poly(b), B);
    const base = this.scene({ ...l, tri: [a, b] });
    let at: Spots | null = null;
    return (t0) => {
      at ??= this.spots(a, b, l);
      const t = back ? 1 - t0 : t0,
        u = ease3(Math.min(1, t / 0.9));
      /* もとの図の名前や数は、先に消す。取り出した三角形の名前は、それと入れかわりに出す（同じ名前が2つ重なって見えないように） */
      const ghost = base.els.filter((e) => !['f0', 'f1', 't0', 't1'].includes(e.id)).map((e) => ({ ...e, id: `g${e.id}`, hot: false, o: (e.o ?? 1) * Math.max(0, 1 - t * (e.k === 'txt' || e.k === 'dim' ? 4 : 1.6)) }));
      const s = this.fit(l.alt, [...ghost.filter((e) => e.o > 0.01), ...this.twin(a, b, ma(u), mb(u), l)], at),
        come = clamp01((t - 0.06) / 0.2);
      return hush({ ...s, els: s.els.map((e) => (e.k === 'txt' && !e.id.startsWith('g') ? { ...e, o: (e.o ?? 1) * come } : e)) });
    };
  }
  /** 重ねた三角形が、もとの図の場所へもどる動き */
  release(a: string, b: string, l: Look): (t: number) => Scene {
    const { one } = this.places(a, b),
      ma = carryTo(one, this.d.poly(a)),
      mb = carryTo(one, this.d.poly(b));
    const base = this.scene({ ...l, tri: [a, b] });
    return (t) => {
      const u = ease3(Math.min(1, t / 0.8)),
        s = Math.max(0, (t - 0.45) / 0.55);
      if (t > 0.985) return base;
      const back = base.els.filter((e) => !['f0', 'f1', 't0', 't1'].includes(e.id)).map((e) => ({ ...e, hot: false, o: (e.o ?? 1) * s }));
      const pa = ma(u),
        pb = mb(u);
      return this.frame(
        l.alt,
        dedupe([
          poly('f0', pa, { pen: 'a', fill: 0.17, line: false, enter: 'none' }),
          poly('f1', pb, { pen: 'b', fill: 0.17, line: false, enter: 'none' }),
          ...back.filter((e) => e.o > 0.01),
          poly('t0', pa, { pen: 'a', w: 2.8, enter: 'none' }),
          poly('t1', pb, { pen: 'b', w: 2.8, enter: 'none' }),
        ]),
      );
    };
  }
  /** ならべた2つの三角形が、まん中で重なった図・重なるまでの動き */
  joined(a: string, b: string, l: Look): Scene {
    const { one } = this.places(a, b);
    return this.frame(l.alt, dedupe(this.twin(a, b, one, one, { ...l, marks: [] }, 1, true)));
  }
  join(a: string, b: string, l: Look): (t: number) => Scene {
    const { A, B, one } = this.places(a, b),
      m1 = carryTo(A, one),
      m2 = carryTo(B, one);
    let at: Spots | null = null;
    return (t) => {
      at ??= this.spots(a, b, l);
      const u = ease3(Math.min(1, t / 0.85));
      return t > 0.93 ? this.joined(a, b, l) : hush(this.fit(l.alt, this.twin(a, b, m1(u), m2(u), l), at));
    };
  }
}
/** 図の円（つながりの circles に書いてあるもの） */
const rings = (d: Dia): El[] =>
  (d.src.circles ?? []).map((x, i) => {
    const { c, r } = d.circleOf(x);
    return circ(`ring${i}`, c, r, { w: 1.8, enter: 'none' });
  });
/** 部品の線を、短い線分に分けたもの（点の名前が、弧や円に重ならないようにするため） */
function strokes(e: El): (readonly [P2, P2])[] {
  const chain = (p: readonly P2[]): (readonly [P2, P2])[] => p.slice(1).map((x, i) => [p[i], x] as const);
  if (e.k === 'seg') return [[e.a, e.b]];
  if (e.k === 'poly') return chain(e.open ? e.p : [...e.p, e.p[0]]);
  if (e.k === 'circ') return chain(Array.from({ length: 25 }, (_, i) => polar(e.c, e.r, i * 15)));
  if (e.k === 'arc') return chain(Array.from({ length: 7 }, (_, i) => polar(e.c, e.r, e.a0 + ((e.a1 - e.a0) * i) / 6)));
  return [];
}
/** 部品の、はしの点（わくの大きさを決めるため） */
function corners(e: El): P2[] {
  if (e.k === 'seg') return [e.a, e.b];
  if (e.k === 'poly') return [...e.p];
  if (e.k === 'circ') return [0, 90, 180, 270].map((a) => polar(e.c, e.r, a));
  if (e.k === 'arc') return Array.from({ length: 9 }, (_, i) => polar(e.c, e.r, e.a0 + ((e.a1 - e.a0) * i) / 8));
  return [];
}
/** 三角形を1つだけ取り出したときは、その辺のとちゅうに点が無いものとして印をつける */
class PlainDia extends Dia {
  /** その三角形のまん中（どちらが外がわかを知るため） */
  readonly mid: P2;
  constructor(d: Dia, mid: P2) {
    super({ pts: d.P, segs: [] });
    this.mid = mid;
  }
}
const ease3 = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const rotV = (v: P2, deg: number): P2 => {
  const c = Math.cos(deg * RAD),
    s = Math.sin(deg * RAD);
  return [v[0] * c - v[1] * s, v[0] * s + v[1] * c];
};
/** 向き deg の直線について折り返した向き */
const reflectDir = (v: P2, deg: number): P2 => {
  const c = Math.cos(2 * deg * RAD),
    s = Math.sin(2 * deg * RAD);
  return [v[0] * c + v[1] * s, v[0] * s - v[1] * c];
};
/** 線分 ab が、線分 s の上にあるか */
function onSide(d: Dia, s: string, a: string, b: string): boolean {
  const [p, q] = names(s);
  if (pair(p, q) === pair(a, b)) return true;
  const L = d.lineOf(p, q);
  if (!L || !L.includes(a) || !L.includes(b)) return false;
  const [i, j] = [L.indexOf(p), L.indexOf(q)].sort((x, y) => x - y);
  return [a, b].every((x) => L.indexOf(x) >= i && L.indexOf(x) <= j);
}
/** 同じ id の部品が2回出てきたら、あとのほうを残す */
function dedupe(els: readonly El[]): El[] {
  const at = new Map<string, El>();
  for (const e of els) at.set(e.id, e);
  const seen = new Set<string>();
  return els.filter((e) => at.get(e.id) === e && !seen.has(e.id) && seen.add(e.id));
}

/* ================================================================
 * 8. 答案の文にする
 * ================================================================ */

/** その行の役わり（色を決める）：仮定 緑・見つけたこと 紫・結論 赤 */
export const roleOf = (p: Proof, m: Move): Role => (m.g >= 0 ? 'given' : m === p.moves[p.moves.length - 1] ? 'goal' : 'found');
const colored = (pen: Pen, m: string): string => `#${pen}{${m}}`;
/** 三角形の合同・相似の式。1つめの三角形は青、2つめはだいだい（図と同じ色） */
const triMx = (f: Fact, rel: string = '≡'): string => `#a{△${f.a}}${rel}#b{△${f.b}}`;

/** 1まとまりを、画面の行にする（根拠の文 → 途中の式 → 式と番号） */
export function moveLines(p: Proof, m: Move): Line[] {
  const tag = m.no ? { tag: circled(m.no) } : {};
  if (m.k === 'open') return [left(`#a{△${m.f.a}}と#b{△${m.f.b}}において、`)];
  if (m.k === 'cong') return [...splitWhy(m.because).map(say), left(m.f.k === 'cong' ? triMx(m.f) : m.f.k === 'sim' ? triMx(m.f, '∽') : m.math, tag)];
  const pen = ROLE_PEN[roleOf(p, m)];
  /* 「△ABC は二等辺三角形である」は、式の行ではなく、文の行にする（式の行は折り返せないので、せまい画面でカードの外へ出てしまう） */
  const end = def(m.f).text ? say(`${factText(p.d, m.f, pen)}${m.no ? ` …${circled(m.no)}` : ''}`) : left(colored(pen, m.math), tag);
  return [...(m.because ? [say(m.because)] : []), ...m.more.flatMap((x, i) => [...(m.moreBy?.[i] ? [say(m.moreBy[i])] : []), left(x)]), ...(m.more.length ? [say('よって、')] : []), end];
}
/** 「①、②、③より、」と「3組の辺が…から、」を、べつの行に分ける（長い1行にしない） */
const splitWhy = (t: string): string[] => {
  const i = t.indexOf('より、');
  return i > 0 && i + 3 < t.length ? [t.slice(0, i + 3), t.slice(i + 3)] : [t];
};
/** 同じ根拠の行（仮定がつづく所など）を1つにまとめた、画面の行 */
export function groupLines(p: Proof, ms: readonly Move[]): Line[] {
  const out: Line[] = [];
  ms.forEach((m, i) => {
    const L = moveLines(p, m);
    out.push(...(i && ms[i - 1].k === 'fact' && ms[i - 1].because === m.because && m.k === 'fact' && !m.more.length ? L.slice(1) : L));
  });
  return out;
}
const SP = '　';
/** 答案ぜんぶ（定期テストで、このまま書ける形）。1行が1つの文字列（rich） */
export function answerOf(p: Proof): string[] {
  const out: string[] = [];
  let before = '';
  for (const m of p.moves) {
    const no = m.no ? ` …${circled(m.no)}` : '';
    if (m.k === 'open') {
      out.push(`$△${m.f.a}$ と $△${m.f.b}$ において、`);
      before = '';
      continue;
    }
    if (m.k === 'cong') {
      out.push(m.because, `${SP}${SP}$${m.math}$${no}`);
      before = '';
      continue;
    }
    const math = def(m.f).text ? factText(p.d, m.f) : `$${m.math}$`;
    if (m.more.length) {
      out.push(...(m.because ? [m.because] : []), ...m.more.flatMap((x, i) => [...(m.moreBy?.[i] ? [m.moreBy[i]] : []), `${SP}${SP}$${x}$`]), `よって、${math}${no}`);
    } else if (!m.because || m.because === before) out.push(`${SP}${SP}${math}${no}`);
    else out.push(m.because, `${SP}${SP}${math}${no}`);
    before = m.because;
  }
  return out;
}
/** 図につける印：仮定ぜんぶと、i 番目のまとまりまでに出てきた事実。i 番目のものは光らせる（i を省くと、仮定だけ） */
export function marksOf(p: Proof, i: number = -1, o: { hot?: boolean } = {}): Mark[] {
  const { hot = true } = o;
  const out: Mark[] = p.givens.flatMap((g) => (g.show ?? g.f).map((f): Mark => ({ f, role: 'given' })));
  p.moves.slice(0, i + 1).forEach((m, j) => {
    if (m.k !== 'fact') return;
    const old = out.find((x) => factKey(p.d, x.f) === factKey(p.d, m.f));
    const now = hot && j === i;
    if (old && !isCommon(p.d, m.f)) {
      if (now) old.hot = true;
    } else out.push({ f: m.f, role: roleOf(p, m), ...(now ? { hot: true } : {}) });
  });
  return out;
}

/** 図の印になる事実か（「平行四辺形である」「合同」などは、印がつかない） */
const drawn = (f: Fact): boolean => !['is', 'cong', 'sim'].includes(f.k);
/** 図の印の色の説明。図に出ている色だけを書く（同じ角に、仮定の直角と、見つけた 90° が重なると、あとの色だけが見える） */
function colorNote(s: Scene): string {
  const on = (r: Role): boolean => s.els.some((e) => e.pen === ROLE_PEN[r] && (e.o ?? 1) > 0.2);
  const names = [on('given') && '緑＝仮定', on('found') && '紫＝見つけたこと', on('goal') && '赤＝結論'].filter(Boolean).join('、');
  return on('goal') ? `${names}。赤は、さいごの行だけに出てくる` : names ? `${names}。結論は、さいごの行だけに書く` : '結論は、さいごの行だけに書く';
}

/** 結論からさかのぼった道すじ。want を言うには need が言えればよい。最後の need が、三角形の合同（か相似） */
export interface Back {
  want: Fact;
  need: Fact;
  /** want を need から言うときのきまり */
  r: string;
  /** 文（rich） */
  t: string;
}
export function planOf(p: Proof): Back[] {
  const out: Back[] = [];
  const by = (f: Fact): Move | undefined => p.moves.find((m) => factKey(p.d, m.f) === factKey(p.d, f) && m.k !== 'open');
  let m: Move | undefined = p.moves[p.moves.length - 1];
  for (let i = 0; i < 8 && m && m.k === 'fact'; i++) {
    /* いちばんおそく分かったものが、つぎに示すべきこと */
    const raw: Fact | undefined = [...m.from].filter((x) => !isCommon(p.d, x)).sort((x, y) => p.moves.indexOf(by(y)!) - p.moves.indexOf(by(x)!))[0];
    if (!raw) break;
    const need = by(raw)?.f ?? raw;
    const w = inText(p.d, m.f),
      n = inText(p.d, need);
    const t: Record<string, string> = {
      cps: `${w}を言うには、$${m.f.a}$ と $${m.f.b}$ が対応する辺になる、2つの三角形の合同を示せばよい`,
      cpa: `${w}を言うには、この2つの角をふくむ、2つの三角形の合同を示せばよい`,
      csa: `${w}を言うには、この2つの角をふくむ、2つの三角形の相似を示せばよい`,
      cpr: `${w}を言うには、$${m.f.a}$ と $${m.f.b}$、$${m.f.c}$ と $${m.f.d}$ が対応する辺になる、2つの三角形の相似を示せばよい`,
      byalt: `${w}を言うには、錯角 ${n}を示せばよい`,
      bycor: `${w}を言うには、同位角 ${n}を示せばよい`,
      toperp: `${w}を言うには、${n}を示せばよい`,
      half: `となり合う2つの角の和は $180°$。だから、${n}が言えれば、どちらも $90°$`,
    };
    out.push({ want: m.f, need, r: m.r, t: TEXT[m.r]?.plan?.(w.trimEnd(), n.trimEnd()) ?? t[m.r] ?? `${w}を言うには、${n}を示せばよい` });
    m = by(raw);
  }
  return out;
}

/* ================================================================
 * 9. 問いをつくる（やってみる）
 * ================================================================ */

/** 根拠の言い方（選択肢に出す文） */
export const WORD: Record<string, string> = {
  given: '仮定（問題文に書いてある）',
  vert: '対頂角は等しい',
  alt: '平行線の錯角は等しい',
  cor: '平行線の同位角は等しい',
  comS: '2つの三角形に共通な辺',
  comA: '2つの三角形に共通な角',
  perp: '垂直だから、どちらも $90°$',
  deg: '同じ大きさの角',
  add: '等しいものに、同じものをたした',
  subtract: '等しいものから、同じものをひいた',
  chain: 'どちらも、同じものに等しい',
  pchain: 'どちらも、同じ直線に平行',
  rest: '三角形の内角の和は $180°$',
  outer: '一直線の角は $180°$',
  half: 'となり合う2つの角の和は $180°$',
  cps: '合同な図形の対応する辺は等しい',
  cpa: '合同な図形の対応する角は等しい',
  byalt: '錯角が等しい',
  bycor: '同位角が等しい',
  look: '図で、同じくらいに見える',
  goal: '結論に書いてある',
};
/** きまりの言葉。あとから足すきまりには、defineRule で1つずつ書く（答案に出る文は、きまりの say に書いた t がそのまま出る） */
export interface RuleText {
  /** 根拠の言い方（「なぜ？」の問いの選択肢に出る、短い文） */
  word: string;
  /** 手の名前（18字まで） */
  label: string;
  /** たしかめの文（checkText）に「$∠B=∠C$（底角）」のように出す、短い出どころ */
  src?: string;
  /** 1文の説明。省くと「これで、〜が言えた」 */
  desc?: (p: Proof, m: Move) => string;
  /** 「なぜ？」シート。now は、その行の図 */
  why?: (w: ProofWriter, m: Move, now: Scene) => Why;
  /** 根拠を問う問いで、まちがいの候補にするきまりの名前（3つまで） */
  ng?: readonly string[];
  /** この根拠を、まちがってえらんだときの一言 */
  reply?: string;
  /** 結論からさかのぼるときの文（want を言うには、need が言えればよい）。want・need は「$AB=CD$」か「「$△ABC$ は二等辺三角形である」」の形 */
  plan?: (want: string, need: string) => string;
}
const TEXT: Record<string, RuleText> = {};
/** きまりの言葉を足す（使う側の単元で、読みこむときに1回だけ） */
export const defineRule = (r: string, t: RuleText): void => {
  TEXT[r] = t;
  WORD[r] = t.word;
  LABEL[r] = t.label;
};
/** 合同条件・相似条件の言葉。3つの合同条件いがいは、defineCond で足す */
export interface CondText {
  /** 答案に書く言葉（「〜から、」の前まで） */
  text: string;
  /** 合同か、相似か */
  of: 'cong' | 'sim';
  /** 1文の説明（①は直角、②は斜辺…） */
  desc: (p: Proof, m: Move) => string;
  /** 「どの条件が使える？」の問いの、まちがいの候補（3つまで）と、一言 */
  ng: readonly (readonly [string, string])[];
  /** 「なぜ？」シート */
  why: (d: Dia, m: Move, F?: ProofFig) => Why;
}
const CTEXT: Record<string, CondText> = {};
/** 条件を足す（使う側の単元で、読みこむときに1回だけ）。きまりの say に書く cond と、同じ名前にする */
export const defineCond = (c: string, t: CondText): void => {
  CTEXT[c] = t;
  COND[c] = t.text;
};
/** その事実に、何番がついているか（番号をつけていなければ 0） */
export const noOf = (p: Proof, f: Fact): number => p.moves.find((x) => x.k === 'fact' && factKey(p.d, x.f) === factKey(p.d, f))?.no ?? 0;
/** 合同の話なら「合同」、相似の話なら「相似」 */
const kindOf = (f: Fact): string => (f.k === 'sim' ? '相似' : '合同');
/** まちがえてえらんだ根拠への、一言（責めずに、どこを見なおすかを伝える） */
function reply(p: Proof, m: Move, x: string): string {
  const own = TEXT[x]?.reply;
  if (own) return own;
  const hasPar = p.givens.some((g) => g.f.some((f) => f.k === 'par')),
    seg = m.f.k === 'seg';
  switch (x) {
    case 'given':
      return `問題文に、${inText(p.d, m.f)}と書いてあったかな？`;
    case 'look':
      return '図の見た目は、根拠にならないよ。図は、正確とはかぎらないんだ';
    case 'goal':
      return '結論は、これから示すこと。証明のとちゅうでは、まだ使えないよ';
    case 'vert':
      return seg ? 'いま言いたいのは、角ではなく辺のことだよ' : '対頂角は、2本の直線が交わった所の、向かい合った角。この2つは、そうなっているかな？';
    case 'alt':
    case 'cor':
      return hasPar ? (x === 'alt' ? '錯角は、平行な2直線の内がわで、ななめに向かい合う角。場所をたしかめよう' : '同位角は、平行な2直線の、同じがわ・同じ位置の角。場所をたしかめよう') : '平行な2直線に、もう1本の直線が交わってできた角のときに使うよ。この2つは、そうなっているかな？';
    case 'comS':
    case 'comA':
      return `${x === 'comS' ? '辺' : '角'}が共通というのは、2つの三角形のどちらにも入っていること。そうなっているかな？`;
    case 'cps':
    case 'cpa':
      return p.moves.indexOf(m) < p.moves.findIndex((y) => y.k === 'cong') || !p.moves.some((y) => y.k === 'cong') ? '合同が言えたあとで使えるきまりだよ。いまは、合同を言うための材料を集めているところ' : `示したいのは、辺と角の、どちらかな？`;
    case 'byalt':
      return '錯角は、2直線の内がわで、ななめに向かい合う角。いま等しいとわかった角は、どこにあるかな？';
    case 'bycor':
      return '同位角は、2直線の、同じがわ・同じ位置の角。いま等しいとわかった角は、どこにあるかな？';
    default:
      return '図の、その場所をもう一度見てみよう';
  }
}
/** 「同じ大きさの角」の理由は、何度なのかまで言う（「仮定」とだけ言うと、どこから出てきた角かが分からない） */
function howManyDeg(m: Move): string | undefined {
  const v = m.r === 'deg' ? m.from.find((f) => f.v !== undefined)?.v : undefined;
  return v === undefined ? undefined : `どちらも $${v}°$`;
}
/** 「なぜ、そう言える？」の問い */
export function askReason(p: Proof, m: Move, q?: string): Quiz[] {
  const ok = howManyDeg(m) ?? WORD[m.r];
  if (!ok) return [];
  const seg = m.f.k === 'seg';
  const C: Record<string, string[]> = {
    vert: ['given', 'alt', 'look', 'cpa'],
    alt: ['vert', 'cor', 'given', 'look'],
    cor: ['alt', 'vert', 'given', 'look'],
    comS: ['given', 'cps', 'look'],
    comA: ['given', 'vert', 'look', 'cpa'],
    cps: ['cpa', 'given', 'look'],
    cpa: ['cps', 'alt', 'look'],
    byalt: ['bycor', 'vert', 'look'],
    bycor: ['byalt', 'vert', 'look'],
    /* 大きさのもとは仮定にあるので、「仮定」は、まちがいとは言いきれない */
    deg: ['vert', 'comA', 'look'],
    perp: ['vert', 'comA', 'look'],
  };
  const ng = TEXT[m.r]?.ng ?? C[m.r] ?? (seg ? ['given', 'cps', 'look'] : ['given', 'vert', 'look']);
  return choose(
    q ?? `${inText(p.d, m.f)}と言えるのは、なぜ？`,
    ok,
    ng.map((x) => [WORD[x], reply(p, m, x)] as [string, string]),
  );
}
/** 「どの合同条件が使える？」の問い */
export function askCond(_p: Proof, m: Move): Quiz[] {
  const own = CTEXT[m.cond ?? ''];
  if (own) return choose(`${nums(m.use)}から、どの${kindOf(m.f)}条件が使える？`, own.text, own.ng.map(([a, w]): [string, string] => [a, w]));
  const kinds = m.from.map((f) => (f.k === 'seg' ? '辺' : '角'));
  const s = kinds.filter((x) => x === '辺').length;
  const cnt = `${nums(m.use)}は、辺がいくつ、角がいくつかな？`;
  const all: [string, string][] = [
    ...(m.cond === 'sas'
      ? ([
          ['2組の辺と1組の角がそれぞれ等しい', '角の場所まで言おう。2つの辺に、はさまれた角かどうかが大事だよ'],
          ['1組の辺とその間の角がそれぞれ等しい', '「間の角」は、2つの辺にはさまれた角のこと。辺が1組だと、「間」ができないよ'],
        ] as [string, string][])
      : []),
    ...(m.cond === 'asa'
      ? ([
          ['1組の辺とその間の角がそれぞれ等しい', '言葉がまざっているよ。角は、その辺のどこにあるかな？'],
          ['2組の角がそれぞれ等しい', '角だけだと、形は同じでも、大きさがちがうことがあるよ。辺はいくつ使えるかな？'],
        ] as [string, string][])
      : []),
    ...(m.cond === 'sss' ? ([['3組の角がそれぞれ等しい', '等しいとわかったのは、辺かな、角かな？ それに、角だけでは大きさが決まらないよ']] as [string, string][]) : []),
    [COND.sas, s === 2 ? cnt : `${nums(m.use)}の中に、辺は ${s}つだよ`],
    [COND.asa, s === 1 ? cnt : `${nums(m.use)}の中に、辺は ${s}つだよ`],
    [COND.sss, s === 3 ? cnt : `${nums(m.use)}の中に、辺は ${s}つだよ`],
  ];
  return choose(`${nums(m.use)}から、どの合同条件が使える？`, COND[m.cond ?? ''] ?? '', all);
}
/** 「合同を表す式は？」の問い（対応する順に書けているか） */
export function askOrder(m: Move): Quiz[] {
  const a = names(m.f.a),
    b = names(m.f.b!);
  const mk = (p: readonly number[]): string => `$△${m.f.a}${m.f.k === 'sim' ? '∽' : '≡'}△${p.map((i) => b[i]).join('')}$`;
  const ng = [
    [1, 0, 2],
    [2, 1, 0],
    [0, 2, 1],
    [1, 2, 0],
  ].map((p): [string, string] => {
    const i = p.findIndex((x, j) => x !== j);
    return [mk(p), `頂点 $${a[i]}$ に重なるのは、どの頂点かな？ 対応する順に書こう`];
  });
  return choose(`${kindOf(m.f)}を表す式は、どれ？`, mk([0, 1, 2]), ng);
}
/** 「あと1つ、何を使えば合同？」の問い。m は、これから言う事実（共通な辺・対頂角など）。まちがいの候補は、まだ言えない辺や角と、結論 */
export function askMissing(p: Proof, m: Move): Quiz[] {
  const d = p.d,
    i = p.moves.indexOf(m);
  const c = p.moves.slice(i).find((x) => x.k === 'cong');
  if (!c || !c.use.includes(m.no)) return [];
  /* 相似では、2組の角が等しければ残りの角も等しいので、まちがいの候補は「辺が等しい」だけにする */
  const sim = c.f.k === 'sim';
  const S = sim ? sidesOf(c.f.a, c.f.b!).filter((f) => !holds(d, f, 1e-3)) : [...sidesOf(c.f.a, c.f.b!), ...anglesOf(c.f.a, c.f.b!)];
  const used = new Set(c.from.map((f) => factKey(d, f)));
  const goal = factKey(d, p.goal);
  /* 使わなかっただけで、いまでも言えるものは、まちがいに入れない。
   * 二等辺三角形の底角は、その単元で使わないことにしていても、知っている子がいる。正しいのに「まちがい」と言わないように、いつも調べる */
  const free = new Prover(d, p.givens, { packs: [...new Set([...p.packs, ISO])], skip: c.f });
  const ng = S.filter((f) => !used.has(factKey(d, f)) && !free.can(f))
    .sort((x, y) => Number(factKey(d, y) === goal) - Number(factKey(d, x) === goal))
    .map((f): [string, string] => {
      /* 結論は、問題文と同じ書き方で出す（∠BCA を ∠ACB と書くと、結論だと気づけない） */
      if (factKey(d, f) === goal) return [`$${factMx(d, p.goal)}$`, 'それは結論。まだ言えていないので、材料には使えないよ'];
      return [`$${factMx(d, tidy(d, f))}$`, sim ? (m.f.k === 'ang' ? `その2つの辺は、長さがちがうよ。${c.cond === 'aa' ? '等しい角' : '等しい角や、同じ比になる辺'}をさがそう` : 'その2つは、等しくないよ。対応する辺の比をくらべよう') : 'それが等しいとは、まだ言えていないよ。理由を言えるものをさがそう'];
    });
  const rest = c.from.filter((f) => (p.moves.find((x) => factKey(d, x.f) === factKey(d, f) && x.k === 'fact')?.no ?? 99) > (p.moves[i - 1]?.no ?? 0)).length;
  return choose(rest > 1 ? 'ほかに、等しいと言えるのは、どれ？' : `あと1つ、何を使えば${kindOf(c.f)}が言える？`, `$${factMx(d, m.f)}$`, ng);
}
/** 「どの2つの三角形の合同を示す？」の問い。other は、まちがいの候補（三角形の組） */
export function askPair(p: Proof, other: readonly (readonly [string, string])[] = []): Quiz[] {
  const last = [...p.moves].reverse().find((m) => m.k === 'cong');
  if (!last) return [];
  const nm = (a: string, b: string): string => `$△${a}$ と $△${b}$`;
  const g = planOf(p).slice(-1)[0]?.want ?? p.goal;
  /* 示すのが三角形の合同・相似そのものなら、問いの文に答えの三角形が出てしまうので、聞かない */
  if (g.k === 'cong' || g.k === 'sim') return [];
  /* 角の書き方（∠B か ∠ABC か）は、答案の式とそろえる */
  const what = g.k === 'seg' || g.k === 'ratio' ? `辺 $${g.a}$ と辺 $${g.b}$` : `$${factMx(p.d, g).replace('=', '$ と $')}$`;
  const T = p.d.tris;
  const auto: [string, string][] = [];
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) auto.push([T[i], T[j]]);
  const key = (a: string, b: string): string => [a, b].map((t) => names(t).sort().join('')).sort().join('|');
  /* 示したいものが1つずつ入っている組は、遠回りなだけで、まちがいとは言えない */
  const inT = (x: string, t: string): boolean =>
    g.k === 'ang' ? names(t).includes(names(x)[1]) && [0, 2].every((i) => names(t).some((y) => y !== names(x)[1] && p.d.ray(names(x)[1], y) === p.d.ray(names(x)[1], names(x)[i]))) : names(x).every((y) => names(t).includes(y));
  const both = (a: string, b: string): boolean => !!g.b && ((inT(g.a, a) && inT(g.b, b)) || (inT(g.a, b) && inT(g.b, a)));
  return choose(
    `${what} を対応させるには、どの三角形を見る？`,
    nm(last.f.a, last.f.b!),
    [...other, ...auto].filter(([a, b]) => key(a, b) !== key(last.f.a, last.f.b!) && !both(a, b)).map(([a, b]): [string, string] => [nm(a, b), `その2つの三角形に、${what} は、1つずつ入っているかな？`]),
  );
}

/* ================================================================
 * 10. 三角形が「1つに決まる」ようすの図
 * ================================================================ */

export type Cond = 'sss' | 'sas' | 'asa' | 'ssa' | 'rha' | 'rhs';
/** 頂点の名前と場所 */
export interface Named3 {
  p: readonly P2[];
  n: readonly string[];
}
/** 3つのことから、三角形が1つに決まるようすを、順に図にする（コンパス・分度器でかく順）。
 *  i は、sas ではその角の頂点、asa では辺のはじめの頂点（辺は i と i+1）、sss では底にする辺のはじめの頂点、
 *  ssa（決まらない場合）では角の頂点（辺は i と i+1、もう1つは i+1 の向かいへ）、
 *  rha（直角三角形の斜辺と鋭角）と rhs（斜辺と他の1辺）では直角の頂点（鋭角・他の1辺は、i+1 のほう）。頂点は 0・1・2 の順に回る。
 *  ticks・arcs：もとの図と印の数をそろえたいとき、辺 0-1・1-2・2-0 の ‖ の本数と、頂点 0・1・2 の弧の数を渡す。 */
export function decide(t: Named3, cond: Cond, i: number, o: { alt?: string; pen?: Pen; ticks?: readonly number[]; arcs?: readonly number[] } = {}): Scene[] {
  const pen = o.pen ?? 'c';
  const j = (i + 1) % 3,
    k = (i + 2) % 3;
  const [V, U, X] = [t.p[i], t.p[j], t.p[k]];
  /* 辺 V-U・V-X・U-X と、頂点 V・U の印の数 */
  const nVU = o.ticks?.[i] ?? 1,
    nVX = o.ticks?.[k] ?? 2,
    nUX = o.ticks?.[j] ?? (cond === 'ssa' ? 2 : 3),
    aV = o.arcs?.[i] ?? 1,
    aU = o.arcs?.[j] ?? 2;
  const all: P2[] = [...t.p];
  const r1 = dist(V, X),
    r2 = dist(U, X);
  /* ssa：もう1つの交点 */
  let X2: P2 | null = null;
  if (cond === 'ssa') {
    const d = unit(sub(X, V)),
      f = dot(sub(U, V), d);
    const m: P2 = [V[0] + d[0] * f, V[1] + d[1] * f];
    X2 = [2 * m[0] - X[0], 2 * m[1] - X[1]];
    all.push(X2);
  }
  const b = bounds(all),
    w = b.x1 - b.x0 || 1,
    h = b.y1 - b.y0 || 1;
  const H = Math.round(Math.min(190, Math.max(120, (h / w) * (W - 90) + 60)));
  const s = Math.min((W - 90) / w, (H - 60) / h);
  const g = centroid(t.p);
  const name = (q: number, id: string = `v${q}`): El => {
    const r = dirOf(g, t.p[q]) * RAD;
    return txt(id, t.p[q], t.n[q], { dx: 14 * Math.cos(r), dy: -14 * Math.sin(r), size: 15 });
  };
  /** 3つめの頂点の名前。角をとった線や円に重ならないように、U と反対のがわに置く */
  const top = (): El => {
    const d = unit(sub(X, V));
    let m: P2 = [-d[1], d[0]];
    if (dot(m, sub(U, V)) > 0) m = [-m[0], -m[1]];
    const c: P2 = cond === 'sas' ? [m[0] * 12 + d[0] * 5, m[1] * 12 + d[1] * 5] : [14 * Math.cos(dirOf(g, X) * RAD), 14 * Math.sin(dirOf(g, X) * RAD)];
    return txt(`v${k}`, X, t.n[k], { dx: c[0], dy: -c[1], size: 15, box: true });
  };
  const S = (alt: string, els: El[]): Scene => ({ view: b, h: H, pad: [30, 45, 30, 45], alt: `${o.alt ?? `△${t.n.join('')} をかく順`}：${alt}`, els });
  const side = (id: string, p: P2, q: P2, n: number): El => seg(id, p, q, { pen, tick: n, w: 3 });
  const far = (p: P2, q: P2, m: number): P2 => {
    const d = unit(sub(q, p));
    return [p[0] + d[0] * (dist(p, q) + m / s), p[1] + d[1] * (dist(p, q) + m / s)];
  };
  const face = (p: readonly P2[], id: string = 'f', c: Pen = 'a'): El => poly(id, p, { pen: c, fill: 0.2, line: false, enter: 'fade' });
  const arcAt = (id: string, c: P2, r: number, to: P2, sw: number = 24): El => ({ k: 'arc', id, c, r, a0: dirOf(c, to) - sw, a1: dirOf(c, to) + sw, pen: 'g', w: 1.8 });
  const base = [side('s1', V, U, nVU), name(i), name(j)];
  const square = ang('sq', U, V, X, { pen, right: true, r: 12, w: 2.2 });
  if (cond === 'rhs') {
    /* 直角の向かい（斜辺）の長さの円は、直角からのびる線と、上がわでは1か所でしか交わらない */
    const ray = seg('ray', V, far(V, X, 30), { pen: 'g', dash: true, w: 1.8 });
    return [
      S('直角をはさむ1つの辺をひく', base),
      S('その端に、直角をとる', [...base, square, ray]),
      S('もう片方の端から、斜辺の長さの円をかくと、1か所で交わる', [...base, square, ray, arcAt('c1', U, r2, X), dotp('px', X, { pen: 'a', r: 5 })]),
      S('交わった点が、残りの頂点', [face(t.p), ...base, square, arcAt('c1', U, r2, X), seg('s2', V, X, { pen: 'a', w: 3 }), side('s3', U, X, nUX), dotp('px', X, { pen: 'a', r: 5 }), top()]),
    ];
  }
  if (cond === 'rha') {
    /* 斜辺 U-X をひいて、U に鋭角をとる。X からその線にひいた垂線の足が、直角の頂点 V */
    const hyp = [side('s3', U, X, nUX), name(j), top()],
      ray = seg('ray', U, far(U, V, 30), { pen: 'g', dash: true, w: 1.8 }),
      an = ang('an', V, U, X, { pen, r: 24, n: aU, fill: 0.2 });
    return [
      S('斜辺をひく', hyp),
      S('片方の端に、決まった大きさの鋭角をとる', [...hyp, an, ray]),
      S('もう片方の端から垂線をひくと、直角の場所は1か所に決まる', [...hyp, an, ray, seg('s2', X, V, { pen: 'a', w: 3 }), square, dotp('pv', V, { pen: 'a', r: 5 })]),
      S('三角形が1つに決まる', [face(t.p), ...hyp, an, seg('s2', X, V, { pen: 'a', w: 3 }), seg('s1', V, U, { pen: 'a', w: 3 }), square, dotp('pv', V, { pen: 'a', r: 5 }), name(i)]),
    ];
  }
  if (cond === 'sas') {
    const ray = seg('ray', V, far(V, X, 26), { pen: 'g', dash: true, w: 1.8 }),
      an = ang('an', U, V, X, { pen, r: 22, n: aV, fill: 0.2 });
    return [
      S('1つめの辺をひく', base),
      S('その端に、決まった大きさの角をとる', [...base, an, ray]),
      S('角のもう1つの辺の上に、決まった長さをとる', [...base, an, ray, side('s2', V, X, nVX), dotp('px', X, { pen }), top()]),
      S('残りの辺は、結ぶだけで決まる', [face(t.p), ...base, an, side('s2', V, X, nVX), seg('s3', X, U, { pen: 'a', w: 3 }), dotp('px', X, { pen }), top()]),
    ];
  }
  if (cond === 'asa') {
    const ra = seg('ra', V, far(V, X, 30), { pen: 'g', dash: true, w: 1.8 }),
      rb = seg('rb', U, far(U, X, 30), { pen: 'g', dash: true, w: 1.8 });
    const aa = ang('aa', U, V, X, { pen, r: 22, n: aV, fill: 0.2 }),
      ab = ang('ab', V, U, X, { pen, r: 24, n: aU, fill: 0.2 });
    return [
      S('辺をひく', base),
      S('片方の端に、角をとる', [...base, aa, ra]),
      S('もう片方の端にも角をとると、線は1か所で交わる', [...base, aa, ra, ab, rb, dotp('px', X, { pen: 'a', r: 5 })]),
      S('交わった点が、残りの頂点', [face(t.p), ...base, aa, ab, seg('s2', V, X, { pen: 'a', w: 3 }), seg('s3', U, X, { pen: 'a', w: 3 }), dotp('px', X, { pen: 'a', r: 5 }), top()]),
    ];
  }
  if (cond === 'sss')
    return [
      S('1つめの辺をひく', base),
      S('片方の端から、2つめの長さの円をかく', [...base, arcAt('c1', V, r1, X)]),
      S('もう片方の端から、3つめの長さの円をかくと、1か所で交わる', [...base, arcAt('c1', V, r1, X), arcAt('c2', U, r2, X), dotp('px', X, { pen: 'a', r: 5 })]),
      S('交わった点が、残りの頂点', [face(t.p), ...base, arcAt('c1', V, r1, X), arcAt('c2', U, r2, X), side('s2', V, X, nVX), side('s3', U, X, nUX), dotp('px', X, { pen: 'a', r: 5 }), top()]),
    ];
  /* ssa：2つできてしまう */
  const [near, away] = dist(V, X2!) < dist(V, X) ? [X2!, X] : [X, X2!];
  const ray = seg('ray', V, far(V, away, 26), { pen: 'g', dash: true, w: 1.8 }),
    an = ang('an', U, V, X, { pen, r: 24, n: aV, fill: 0.2 });
  const lo = Math.min(dirOf(U, near), dirOf(U, away)),
    hi = Math.max(dirOf(U, near), dirOf(U, away));
  const [a0, a1] = hi - lo > 180 ? [hi, lo + 360] : [lo, hi];
  const c: El = { k: 'arc', id: 'c1', c: U, r: r2, a0: a0 - 14, a1: a1 + 14, pen: 'g', w: 1.8 };
  const lab = (id: string, p: P2, n: string): El => {
    const r = dirOf(U, p) * RAD;
    return txt(id, p, n, { dx: 15 * Math.cos(r), dy: -15 * Math.sin(r), size: 15, box: true });
  };
  return [
    S('辺をひいて、端に角をとる', [...base, an, ray]),
    S('もう片方の端から、決まった長さの円をかくと、2か所で交わる', [...base, an, ray, c, dotp('p1', near, { pen: 'e', r: 5 }), dotp('p2', away, { pen: 'e', r: 5 })]),
    S('1つめの三角形', [face([V, U, away], 'f', 'b'), ...base, an, ray, c, side('s2', U, away, nUX), dotp('p1', near, { pen: 'e', r: 5 }), dotp('p2', away, { pen: 'e', r: 5 }), lab('l2', away, t.n[k])]),
    S('形のちがう、2つめの三角形もできる', [face([V, U, near], 'f1', 'e'), ...base, an, ray, c, side('s2', U, near, nUX), dotp('p1', near, { pen: 'e', r: 5 }), dotp('p2', away, { pen: 'e', r: 5 }), lab('l1', near, t.n[k])]),
  ];
}

/* ================================================================
 * 11. 証明を、途中式の形に書き出す（writeProof）
 * ================================================================ */

/** 読み上げの文に、図の印をつけたす */
export const altOf = (d: Dia, base: string, marks: readonly Mark[] = [], tail: string = ''): string => {
  const w = (r: Role): string => marks.filter((m) => m.role === r).map((m) => plain(factMx(d, m.f))).join('、');
  return [base.replace(/。$/, ''), w('given') && `仮定の印 ${w('given')}`, w('found') && `見つけたこと ${w('found')}`, w('goal') && `結論 ${w('goal')}`, tail].filter(Boolean).join('。');
};
export interface WriteOpt {
  /** 図の読み上げの文（どんな図か） */
  alt: string;
  /** どの三角形を見るか、の問いで、まちがいの候補にする三角形の組 */
  other?: readonly (readonly [string, string])[];
  /** 2つの三角形が重なっていて見にくいとき true（方針の所で、いちど取り出してならべる） */
  overlap?: boolean;
  /** 仮定の書きかた。省くと、given の t をならべる */
  givenText?: string;
  /** 仮定・結論を分けるまとまりを、書かない（もう書いてあるとき） */
  skipGiven?: boolean;
  /** 「なぜ？」を足す・差しかえる。null を返すと、もとのまま */
  why?: (m: Move, i: number) => Why | null;
  /** 1文の説明を差しかえる。null を返すと、もとのまま */
  desc?: (m: Move, i: number) => string | null;
  /** 問いを差しかえる（[] なら、問いを出さない）。null を返すと、もとのまま */
  quiz?: (m: Move, i: number) => Quiz[] | null;
  /** 最後の清書のまとまりを書かない */
  skipWhole?: boolean;
  /** 「△… と △… において」の行を書かない（合同な三角形を見つけるだけの問題のとき） */
  skipOpen?: boolean;
}
const LABEL: Record<string, string> = {
  vert: '対頂角を使う',
  alt: '錯角を使う',
  cor: '同位角を使う',
  comS: '共通な辺を使う',
  comA: '共通な角を使う',
  perp: '垂直を使う',
  deg: '同じ大きさの角',
  add: '同じものをたす',
  subtract: '同じものをひく',
  chain: '等しいものをつなぐ',
  pchain: '平行をつなぐ',
  rest: '残りの角も等しい',
  outer: '一直線の角を使う',
  half: '90°になるわけ',
  toperp: '垂直を言う',
  cps: '対応する辺を言う',
  cpa: '対応する角を言う',
  byalt: '錯角から平行を言う',
  bycor: '同位角から平行を言う',
};

export class ProofWriter {
  readonly p: Proof;
  readonly F: ProofFig;
  readonly o: WriteOpt;
  private readonly b: Builder;
  /** いま、三角形を取り出した図になっているか */
  private out: 'no' | 'apart' | 'joined' = 'no';
  /** もう出した「なぜ？」。合同を2回言う証明で、同じ説明をくり返さない */
  private readonly told = new Set<string>();
  private once(key: string, w: Why): { why?: Why } {
    if (this.told.has(key)) return {};
    this.told.add(key);
    return { why: w };
  }

  constructor(b: Builder, p: Proof, F: ProofFig, o: WriteOpt) {
    this.b = b;
    this.p = p;
    this.F = F;
    this.o = o;
  }
  /** 図（もとの形）。印は i 番目のまとまりまで */
  look(marks: readonly Mark[], tri?: readonly [string, string]): Look {
    return { alt: altOf(this.p.d, this.o.alt, marks), marks, ...(tri ? { tri } : {}) };
  }
  private m$(f: Fact): string {
    return factText(this.p.d, f);
  }
  /** 事実を1行に（「△ABC は二等辺三角形である」は、折り返せる文の行に） */
  private row(f: Fact, pen: Pen): Line {
    return def(f).text ? say(factText(this.p.d, f, pen)) : left(`#${pen}{${factMx(this.p.d, f)}}`);
  }

  /** 仮定と結論を分ける */
  splitGiven(): void {
    const { b, p, F } = this;
    const G = p.givens.map((g) => g.t),
      goal = this.m$(p.goal),
      said = inText(p.d, p.goal),
      cong = p.moves.find((m) => m.k === 'cong');
    const gl = (this.o.givenText ?? G.join('、')).replace(/\$([^$]*)\$/g, '$#c{$1}$');
    const M = marksOf(p);
    /* 仮定が「平行四辺形である」「円の上にある」だけのときは、図につける印がない。「印をつける」と書くと、さがしてしまう */
    const seen = M.some((m) => drawn(m.f));
    const L1 = say(`**仮定**（わかっていること）\n${gl}`),
      L2 = say(`**結論**（これから示すこと）\n${factText(p.d, p.goal, 'e')}`);
    b.group({
      label: '仮定と結論を分ける',
      goal: '使ってよいことと、示すことを分ける',
      desc: seen ? '仮定は緑の印、結論は赤で、図に書きこむ' : '仮定を読みとって、結論を赤で図に書きこむ',
      quiz: choose('結論（これから示すこと）は、どれ？', goal, [...p.givens.map((g): [string, string] => [g.t, 'それは「わかっていること」。証明の材料として使えるよ']), ['図から見えること、ぜんぶ', '図の見た目は、仮定にも結論にもならないよ']], '仮定は使ってよい。結論は、まだ使えない'),
    });
    b.step([L1], {
      label: seen ? '仮定を図に書く' : '仮定を確かめる',
      desc: seen ? '「〜のとき」「〜ならば」の前が、仮定。図に **緑の印** をつける。同じ印どうしが等しい' : '「〜のとき」「〜ならば」の前が、仮定。「等しい」と書いてある辺や角は無いので、図には、まだ印をつけない',
      fig: F.scene(this.look(M.map((m) => ({ ...m, hot: true })))),
      why: seen
        ? {
            title: 'なぜ、図に印をつけるの？',
            rule: '文だけだと、どこの話か分からなくなる。印をつけると、**使える材料** が一目で見える。',
            blocks: [{ fig: F.scene(this.look(M)), note: '緑の印が、証明で使ってよい材料。印のない所は、まだ「等しい」と言えない' }],
            warn: '図の見た目が等しそうでも、仮定に無いことは、印をつけない。図は正確とはかぎらない。',
          }
        : {
            title: 'なぜ、まだ印をつけないの？',
            rule: '仮定に書いてあるのは、図形の名前や、点の場所だけ。等しい辺や角は、**その図形の性質**を使って、これから1つずつ見つける。',
            blocks: [{ fig: F.scene(this.look(M)), note: '見つけるたびに、わけといっしょに、印をつけていく' }],
            warn: '図の見た目が等しそうでも、わけが言えるまでは、印をつけない。図は正確とはかぎらない。',
          },
    });
    b.step([L1, L2], {
      label: '結論を図で見る',
      /* 「？」がつくのは、辺と角だけ（平行・垂直は、赤い線で示す） */
      desc: `示したいのは ${said.trimEnd()}。まだ言えていないので、${p.goal.k === 'seg' || p.goal.k === 'ang' ? '「？」のまま' : '**赤** で目立たせておく'}`,
      fig: F.scene(this.look([...M, { f: p.goal, role: 'goal', hot: true, ask: true }])),
      why: {
        title: 'なぜ、結論を使ってはいけないの？',
        rule: '結論は、これから示すこと。とちゅうで使うと、「正しいから正しい」と言っているだけになる。',
        blocks: [
          { fig: F.scene(this.look([...M, { f: p.goal, role: 'goal', ask: true }])), note: `${seen ? '緑（仮定）' : '仮定'}から出発して、${drawn(p.goal) ? '赤（結論）' : '結論'}にたどり着く道をつくる` },
          { text: cong && p.goal.k !== 'is' ? `たとえば「${goal} だから、${kindOf(cong.f)}」「${kindOf(cong.f)}だから、${goal}」と書くと、同じ所をぐるぐる回って、何も説明していない。` : '示したいことを、先に「そうだ」と決めてしまうと、何を書いても、説明したことにならない。' },
        ],
        warn: `証明のとちゅうに、${said}を理由として書いていないか、最後に見なおそう。`,
      },
    });
  }

  /** 方針を立てる（結論からさかのぼる） */
  plan(): void {
    const { b, p, F } = this;
    const back = planOf(p);
    const last = [...p.moves].reverse().find((m) => m.k === 'cong');
    if (!last) return;
    const pr: [string, string] = [last.f.a, last.f.b!];
    const M = marksOf(p);
    const g = back[back.length - 1]?.want ?? p.goal;
    const twoStep = p.moves.filter((m) => m.k === 'cong').length > 1;
    const kind = kindOf(last.f);
    b.group({
      label: '方針を立てる',
      goal: `どの三角形の${kind}を示せばよいか決める`,
      desc: `結論からさかのぼって、$△${pr[0]}$ と $△${pr[1]}$ に注目する`,
      quiz: askPair(p, this.o.other),
    });
    /* 平行・垂直など、合同の前にもう1つ言いかえがいるとき */
    back.slice(0, -1).forEach((x) =>
      b.step([this.row(x.want, 'e'), say(def(x.want).text ? 'と言うには？' : 'を言うには？'), this.row(x.need, 'e'), say(def(x.need).text ? 'と言えればよい' : 'が言えればよい')], {
        label: '結論を言いかえる',
        desc: x.t,
        fig: F.scene(this.look([...M, { f: x.need, role: 'goal', hot: true, ask: true }])),
      }),
    );
    const whole = g.k === 'cong' || g.k === 'sim';
    const what = g.k === 'seg' || g.k === 'ratio' ? `$${g.a}$ と $${g.b}$ は` : g.k === 'ang' ? `${this.m$(g).replace('=', '$ と $')} は` : '';
    const line = [...(whole ? [] : [this.row(g, 'e'), say('をふくむ三角形は？')]), left(`#a{△${pr[0]}}と#b{△${pr[1]}}`)];
    b.step(line, {
      label: '三角形をえらぶ',
      desc: what ? `${what}、青とだいだいの三角形の${g.k === 'ang' ? '角' : '辺'}。この2つが${kind}なら、${this.m$(g)} と言える` : 'この2つの三角形について、等しい辺や角を集める',
      fig: F.scene(this.look([...M, ...(whole ? [] : [{ f: g, role: 'goal' as const, hot: true }])], pr)),
      why: {
        title: 'どうやって三角形をえらぶの？',
        rule: '**結論からさかのぼる**。示したい辺や角が、1つずつ入っている三角形を2つさがす。',
        blocks: [
          {
            play: [F.scene(this.look([...M, { f: whole ? p.goal : g, role: 'goal', hot: true }])), F.scene(this.look([...M, ...(whole ? [] : [{ f: g, role: 'goal' as const }])], pr)), F.apart(pr[0], pr[1], this.look([...M]))],
            note: '重なって見にくいときは、三角形を取り出して、向きをそろえてならべてみよう',
          },
          ...(twoStep ? [{ text: `この2つの${kind}を言う材料が、仮定だけでは足りない。だから先に、**別の三角形の合同** を示して、材料をふやす。` }] : []),
        ],
        warn: `結論の辺や角が入っていない三角形で${kind}を言っても、結論にはたどり着けない。`,
      },
    });
    if (this.o.overlap) this.take(pr, whole ? [] : [{ f: g, role: 'goal' }]);
  }

  /** 重なった2つの三角形を、取り出してならべる（そのあとの行で、もとの図へもどる）。marks は、ならべた図につける印 */
  take(pr: readonly [string, string], marks: readonly Mark[] = []): void {
    const l = { ...this.look([], pr), marks };
    this.b.step([left(`#a{△${pr[0]}}と#b{△${pr[1]}}`)], {
      label: '取り出してならべる',
      desc: '重なっていて見にくいので、取り出して、向きをそろえてならべてみる。同じ場所どうしが対応する',
      fig: this.F.apart(pr[0], pr[1], l),
      tween: this.F.pull(pr[0], pr[1], l),
      ms: 2000,
    });
    this.out = 'apart';
  }
  /** 取り出してならべた（重ねた）図から、もとの図へもどる動き */
  private home(pr: readonly [string, string] | undefined, l: Look): { tween?: (t: number) => Scene; ms?: number } {
    const was = this.out;
    this.out = 'no';
    if (!pr || was === 'no') return {};
    return was === 'apart' ? { tween: this.F.pull(pr[0], pr[1], l, true), ms: 1500 } : { tween: this.F.release(pr[0], pr[1], { ...l, tri: pr }), ms: 1600 };
  }

  /** 証明の本文 */
  body(): void {
    const { b, p, F } = this;
    const ms = p.moves;
    let i = 0;
    let stage = 0;
    const stages = ms.filter((m) => m.k === 'cong').length;
    /* 方針でえらんだ三角形（2段の証明では、あとのほうの組） */
    const aim = [...ms].reverse().find((m) => m.k === 'open')!;
    while (i < ms.length) {
      const m = ms[i];
      const pr = m.pair ? ([m.pair[0], m.pair[1]] as [string, string]) : undefined;
      const marks = marksOf(p, i);
      if (m.k === 'open') {
        stage++;
        if (this.o.skipOpen) {
          i++;
          continue;
        }
        const l = this.look(marksOf(p, i, { hot: false }), pr);
        b.add(moveLines(p, m), {
          label: stage > 1 ? '次の三角形を見る' : '書き出す',
          goal: stage > 1 ? `もう1組の三角形の${kindOf(m.f)}を示す` : stages > 1 ? `まず、1組めの三角形の${kindOf(m.f)}を示す` : '証明を書きはじめる',
          desc: this.o.desc?.(m, i) ?? (stage > 1 ? '新しく分かったことを使って、次の2つの三角形を見る' : stages > 1 ? `$△${aim.f.a}$ と $△${aim.f.b!}$ には、まだ材料が足りない。だから、先にこの2つを見る` : 'どの2つの三角形の話かを、はじめに書く。頂点は、対応する順にならべておく'),
          fig: F.scene(l),
          ...this.home(pr, l),
          ...this.once(
            'open',
            this.o.why?.(m, i) ?? {
              title: 'なぜ「〜において」と書くの？',
              rule: '図には、三角形がいくつもある。**どの2つを見くらべるのか** を先に言うと、読む人に伝わる。',
              blocks: [{ fig: F.apart(m.f.a, m.f.b!, this.look([], pr)), note: `$△${m.f.a}$ と $△${m.f.b}$ は、${names(m.f.a).map((x, j) => `$${x}$ と $${names(m.f.b!)[j]}$`).join('、')} が対応する。この順で書く` }],
            },
          ),
        });
        i++;
        continue;
      }
      if (m.k === 'cong') {
        this.cong(m, i, pr!);
        i++;
        continue;
      }
      /* つづけて書く仮定は、1つにまとめる */
      if (m.g >= 0) {
        let j = i;
        while (j < ms.length && ms[j].k === 'fact' && ms[j].g >= 0) j++;
        const part = ms.slice(i, j);
        const hot = marksOf(p, j - 1, { hot: false }).map((x) => (part.some((y) => factKey(p.d, y.f) === factKey(p.d, x.f)) ? { ...x, hot: true } : x));
        b.add(groupLines(p, part), {
          label: '仮定を書く',
          goal: '仮定から言えることを書く',
          desc: `図の緑の印のうち、${pr ? '2つの三角形に入っているもの' : 'いま使うもの'}を書く。あとで使うので、${nums(part.map((x) => x.no))} と番号をつける`,
          fig: F.scene(this.look(hot, pr)),
          ...this.home(pr, this.look(hot, pr)),
          ...this.once(
            'given',
            this.o.why?.(m, i) ?? {
              title: 'なぜ「仮定より」と書くの？',
              rule: '「等しい」と言うときは、**かならず理由をつける**。問題文に書いてあることの理由は「仮定より」。',
              blocks: [{ fig: F.scene(this.look(hot, pr)), note: '番号をつけておくと、あとで「①より」と、短く書ける' }],
              warn: '「見た目が等しいから」「はかったら同じだったから」は、理由にならない。',
            },
          ),
        });
        i = j;
        continue;
      }
      this.fact(m, i, marks, pr);
      i++;
    }
  }

  /** 見つけたこと・結論 */
  private fact(m: Move, i: number, marks: Mark[], pr?: [string, string]): void {
    const { b, p, F } = this;
    const last = i === p.moves.length - 1;
    const after = p.moves.slice(0, i).some((x) => x.k === 'cong') && LATE.has(m.r);
    const cong = p.moves.find((x) => x.k === 'cong');
    const l = this.look(last ? marks.map((x) => (x.role === 'goal' ? { ...x, equal: true } : { ...x, o: 0.35 })) : marks, last || after ? undefined : pr);
    const fig = this.out === 'joined' && pr ? F.scene({ ...l, tri: pr }) : F.scene(l);
    const back = this.home(pr, l);
    const quiz = this.o.quiz?.(m, i) ?? (last || after || ['byalt', 'bycor', 'half', 'toperp'].includes(m.r) ? askReason(p, m) : [...askMissing(p, m), ...askReason(p, m)]);
    b.add(moveLines(p, m), {
      label: last ? '結論を言う' : (LABEL[m.r] ?? '次のことを言う'),
      goal: last ? '示したかった結論をみちびく' : after ? `${kindOf(m.from[0])}から、次に使うことを言う` : p.moves.slice(i).every((x) => x.k !== 'cong') ? '分かったことを、結論につなげる' : `${kindOf(cong!.f)}を言うのに、たりないものを見つける`,
      desc: this.o.desc?.(m, i) ?? this.descOf(m, last),
      fig,
      ...back,
      quiz,
      ...this.once(m.r === 'toperp' ? 'half' : m.r, this.o.why?.(m, i) ?? this.whyFact(m, marks, pr)),
    });
  }
  private descOf(m: Move, last: boolean): string {
    const { p } = this,
      d = p.d,
      f = this.m$(m.f);
    const end = last ? '。これで、示したいことが言えた' : '';
    const own = TEXT[m.r]?.desc;
    if (own) return own(p, m) + end;
    const par = m.from[0];
    switch (m.r) {
      case 'vert':
        return '2本の直線が交わってできた、向かい合う角。仮定に書いていなくても、いつも等しい';
      case 'alt':
        return `平行な2直線に、もう1本の直線が交わっている。内がわの、ななめに向かい合う角が等しい`;
      case 'cor':
        return '平行な2直線に、もう1本の直線が交わっている。同じ位置にある角が等しい';
      case 'comS':
        return `辺 $${m.f.a}$ は、どちらの三角形にも入っている。同じ1本の辺だから、長さは等しい`;
      case 'comA':
        return `どちらの三角形にも、この角が入っている。同じ1つの角だから、大きさは等しい`;
      case 'perp':
        return `垂直に交わっている所の角は $90°$。どちらも同じ大きさだから、等しい${end}`;
      case 'deg':
        return `どちらも同じ大きさだから、等しい${end}`;
      case 'chain':
        return `どちらも、同じ${m.f.k === 'seg' ? '長さ' : '大きさ'}のものに等しい。だから、この2つも等しい${end}`;
      case 'pchain':
        return `どちらも、同じ直線に平行。だから、この2本も平行${end}`;
      case 'outer':
        return `一直線の角 $180°$ から、等しい角をひいた残りだから、等しい${end}`;
      case 'add':
        return '等しいものの両方に、重なっている同じ部分をたすと、やはり等しい';
      case 'subtract':
        return '等しいものの両方から、同じだけひくと、残りも等しい';
      case 'rest':
        return '三角形の3つの角の和は $180°$。2つが等しければ、残りの1つも等しい';
      case 'half':
        return '一直線の角 $180°$ を、等しい2つに分けているから、1つは $90°$';
      case 'toperp':
        return `$90°$ で交わっているので、${f}${end}`;
      case 'byalt':
        return `錯角 ${this.m$(par)} が等しいので、2直線は平行${end}`;
      case 'bycor':
        return `同位角 ${this.m$(par)} が等しいので、2直線は平行${end}`;
      case 'cps':
        return `ぴったり重なるのだから、対応する辺の $${m.f.a}$ と $${m.f.b}$ は等しい${end}`;
      case 'cpa':
        return `ぴったり重なるのだから、対応する角 $${d.angName(m.f.a)}$ と $${d.angName(m.f.b!)}$ も等しい${end}`;
      default:
        return `これで、${inText(d, m.f)}が言えた`;
    }
  }

  /** 合同条件 → 合同 */
  private cong(m: Move, i: number, pr: [string, string]): void {
    const { b, p, F } = this;
    const marks = marksOf(p, i, { hot: false });
    const lines = moveLines(p, m);
    const part = m.from.map((f) => factKey(p.d, f));
    /* 使う3つだけを光らせる */
    const use = marks.map((x) => ({ ...x, hot: part.includes(factKey(p.d, x.f)) })).filter((x) => x.hot);
    const l = this.look(use, pr);
    const kind = kindOf(m.f),
      sim = m.f.k === 'sim';
    b.add(lines.slice(0, -1), {
      label: `${kind}条件を言う`,
      goal: sim ? '集めたことから、相似条件をえらぶ' : '集めた3つから、合同条件をえらぶ',
      desc: this.o.desc?.(m, i) ?? condDesc(p, m),
      fig: F.apart(pr[0], pr[1], l),
      tween: F.pull(pr[0], pr[1], l),
      ms: 2200,
      quiz: this.o.quiz?.(m, i) ?? askCond(p, m),
      ...this.once(`cong ${m.cond}`, this.o.why?.(m, i) ?? whyCond(p.d, m, F)),
    });
    b.add([lines[lines.length - 1]], {
      label: `${kind}を式で書く`,
      goal: `${kind}を、対応する順に書く`,
      desc: `${sim ? '大きさをそろえて重ねると' : '重ねると'}、${names(pr[0]).map((x, j) => `$${x}$ と $${names(pr[1])[j]}$`).join('、')} が重なる。この順にそろえて書く`,
      fig: F.joined(pr[0], pr[1], l),
      tween: F.join(pr[0], pr[1], l),
      ms: 1700,
      quiz: askOrder(m),
      ...this.once('order', whyOrder(F, pr, l, sim)),
    });
    this.out = 'joined';
  }

  /** 清書 */
  whole(): void {
    const { b, p, F } = this;
    const fin = p.moves.length - 1;
    const marks = marksOf(p, fin, { hot: false }).map((x) => (x.role === 'goal' ? { ...x, equal: true } : x));
    const c = [...p.moves].reverse().find((m) => m.k === 'cong');
    const tri = c ? ([c.f.a, c.f.b!] as [string, string]) : undefined;
    const sim = c?.f.k === 'sim';
    b.add(answerOf(p).map(say), {
      label: '証明を清書する',
      goal: '証明を、はじめから順に書く',
      desc: c ? `「どの三角形か → 等しいこと${sim ? '' : '3つ'}と理由 → ${kindOf(c.f)}条件 → ${kindOf(c.f)} → 結論」の順。テストでも、この形で書ける` : '「理由 → 言えること」を、1行ずつ順に書く。テストでも、この形で書ける',
      fig: F.scene(this.look(marks, tri)),
      ...(this.out === 'joined' && tri ? { tween: F.release(tri[0], tri[1], this.look(marks, tri)), ms: 1600 } : {}),
      why: {
        title: 'どこを見なおせばいい？',
        rule: '1行ずつ、「**理由が書いてあるか**」「**対応する順になっているか**」「**結論を先に使っていないか**」を見る。',
        blocks: [
          { fig: F.scene(this.look(marks, tri)), note: colorNote(F.scene(this.look(marks, tri))) },
          { text: '仮定から始めて、正しいと分かっているきまりだけで1つずつ進む。だから、**どんな形の図でも** 成り立つ。1つの図をはかって確かめるのとは、ここがちがう。' },
        ],
        warn: !c ? '理由を書かずに「等しい」とだけ書いた行が無いか、たしかめよう。' : sim ? '相似条件は、短くしないで書く。「2つの角が等しい」ではなく「2組の角が **それぞれ** 等しい」。' : '合同条件は、短くしないで書く。「3組の辺が等しい」ではなく「3組の辺が **それぞれ** 等しい」。',
      },
    });
    this.out = 'no';
  }
  /** ぜんぶ書く */
  all(): void {
    if (!this.o.skipGiven) this.splitGiven();
    this.plan();
    this.body();
    if (!this.o.skipWhole) this.whole();
  }

  /* ---- なぜ？ ---- */

  private whyFact(m: Move, marks: readonly Mark[], pr?: [string, string]): Why {
    const { p, F } = this,
      d = p.d,
      f = this.m$(m.f);
    const now = F.scene(this.look(marks.map((x) => ({ ...x, ...(x.hot ? {} : { o: 0.3 }) })), pr));
    const own = TEXT[m.r]?.why;
    if (own) return own(this, m, now);
    switch (m.r) {
      case 'vert': {
        const [a, o, c] = names(m.f.a),
          [b2] = names(m.f.b!);
        const L = d.lineOf(a, b2) ?? d.lineOf(a, o) ?? [a, o, b2];
        const other = L[L.indexOf(o) + (L.indexOf(a) < L.indexOf(o) ? 1 : -1)];
        return {
          title: 'なぜ、対頂角は等しいの？',
          rule: 'どちらの角も、**同じとなりの角** とあわせると、一直線の $180°$ になるから。',
          blocks: [{ fig: now }, { lines: [left(`∠${a + o + c}=180°-∠${c + o + other}`), left(`∠${names(m.f.b!).join('')}=180°-∠${c + o + other}`)], note: '右がわが同じだから、2つの角は等しい' }],
          warn: '対頂角は、問題文には書いていない。図の中の「×の形」を見つけたら、思い出そう。',
        };
      }
      case 'alt':
      case 'cor': {
        const g = m.from[0];
        return {
          title: `なぜ、${m.r === 'alt' ? '錯角' : '同位角'}は等しいの？`,
          rule: `${this.m$(g)} だから。平行な2直線は、もう1本の直線に対して、**同じかたむき** で交わる。`,
          blocks: [
            { fig: F.scene(this.look([{ f: g, role: 'given', hot: true }, { f: m.f, role: 'found', hot: true }])), note: '「＞」の印の2本が平行' },
            ...(m.r === 'alt' ? [{ text: '同位角が等しいことと、対頂角が等しいことを合わせると、錯角も等しいと分かる。' }] : []),
          ],
          warn: '平行でない2直線では、錯角も同位角も等しくならない。「平行だから」を、かならず書く。',
        };
      }
      case 'comS':
      case 'comA': {
        const s = m.r === 'comS';
        return {
          title: `なぜ、共通な${s ? '辺' : '角'}と書くの？`,
          rule: `図では1${s ? '本' : 'つ'}だけれど、**2つの三角形のどちらにも入っている**。取り出すと、両方にあることが分かる。`,
          blocks: pr ? [{ play: [F.scene(this.look([{ f: m.f, role: 'found', hot: true }], pr)), F.apart(pr[0], pr[1], this.look([{ f: m.f, role: 'found', hot: true }], pr))], note: `取り出すと、${s ? `辺 $${m.f.a}$` : 'この角'} が、どちらの三角形にもある` }] : [{ fig: now }],
          warn: `仮定に書いていないので、見落としやすい。三角形を取り出して、同じ${s ? '辺' : '角'}が無いか見よう。`,
        };
      }
      case 'add':
      case 'subtract':
        return {
          title: m.r === 'add' ? 'なぜ、たしても等しいの？' : 'なぜ、ひいても等しいの？',
          rule: m.r === 'add' ? '等しい2つに、**同じ大きさ** をたすから。天びんの両方に、同じおもりをのせるのと同じ。' : '等しい2つから、**同じ大きさ** をひくから。天びんの両方から、同じおもりをおろすのと同じ。',
          blocks: [{ fig: F.scene(this.look([{ f: m.f, role: 'found', hot: true }], pr)), note: '重なっている部分が「共通」' }, ...(m.more.length ? [{ lines: m.more.map((x) => left(x)) }] : [])],
          warn: 'いきなり「等しい」とだけ書かずに、どこをたした（ひいた）のかを式で書く。',
        };
      case 'rest':
        return {
          title: 'なぜ、残りの角も等しいの？',
          rule: 'どんな三角形でも、内角の和は $180°$。2つの角が同じなら、$180°$ からひいた残りも同じ。',
          blocks: [{ fig: now }],
          warn: '「1組の辺とその両端の角」を使うには、辺の **両はし** の角が要る。はしの角でないときは、残りの角を先に出しておく。',
        };
      case 'cps':
      case 'cpa':
        return {
          title: `なぜ、対応する${m.r === 'cps' ? '辺' : '角'}は等しいの？`,
          rule: '合同な図形は、**ぴったり重なる**。重なる辺どうし、重なる角どうしは、同じ大きさ。',
          blocks: pr ? [{ play: [F.apart(pr[0], pr[1], this.look([{ f: m.f, role: 'goal', hot: true }], pr)), F.joined(pr[0], pr[1], this.look([], pr))], note: `重ねると、${m.r === 'cps' ? `辺 $${m.f.a}$ と辺 $${m.f.b}$` : `$${d.angName(m.f.a)}$ と $${d.angName(m.f.b!)}$`} は同じ場所にくる` }] : [{ fig: now }],
          warn: '理由は「合同な図形の対応する〜は等しいから」と書く。「合同だから」だけでは、足りない。',
        };
      case 'byalt':
      case 'bycor':
        return {
          title: `なぜ、${m.r === 'byalt' ? '錯角' : '同位角'}が等しいと平行なの？`,
          rule: `2本の直線が、もう1本の直線に対して **同じかたむき** になっているから、どこまでのばしても交わらない。`,
          blocks: [{ fig: F.scene(this.look([{ f: m.from[0], role: 'found', hot: true }, { f: m.f, role: 'goal' }])), note: `${this.m$(m.from[0])} だから、${f}` }],
          warn: '「平行だから錯角が等しい」と「錯角が等しいから平行」は、向きが反対。いまは、角が等しいことから平行を言っている。',
        };
      case 'perp':
      case 'deg': {
        const v = m.from.find((x) => x.v !== undefined)?.v ?? 90;
        return {
          title: 'なぜ、この2つの角は等しいの？',
          rule: m.r === 'perp' ? '「垂直」は、**直角に交わる** ということ。直角は、どれも $90°$ で、同じ大きさ。' : `どちらも $${v}°$ と分かっているから。**大きさが同じ** なら、等しいと言える。`,
          blocks: [{ fig: now }],
          warn: m.r === 'perp' ? '「垂直だから」だけで終わらせずに、どの角が $90°$ なのかを、式で書く。' : '見た目で同じくらい、ではだめ。大きさが分かる理由も、かならず書く。',
        };
      }
      case 'chain':
        return {
          title: 'なぜ、つなげてもよいの？',
          rule: '2つのものが、どちらも **同じもの** に等しいなら、その2つも等しい。',
          blocks: [{ fig: now }, { lines: m.from.map((x) => left(factMx(d, x))), note: '両方に出てくるものを見つけて、つなぐ' }],
          warn: 'まん中のものが、本当に同じ1つのものか、図で場所をたしかめよう。',
        };
      case 'pchain':
        return {
          title: 'なぜ、平行をつなげてよいの？',
          rule: '2本の直線が、どちらも **同じ直線** に平行なら、かたむきが同じ。だから、その2本も平行。',
          blocks: [{ fig: now }, { lines: m.from.map((x) => left(factMx(d, x))), note: '両方に出てくる直線を見つけて、つなぐ' }],
          warn: 'まん中の直線が、本当に同じ1本の直線か、図で場所をたしかめよう。',
        };
      case 'outer':
        return {
          title: 'なぜ、となりの角も等しいの？',
          rule: '一直線の角は $180°$。等しい角をひいた **残り** も、等しい。',
          blocks: [{ fig: now }, { lines: m.more.map((x) => left(x)) }],
          warn: 'いきなり「等しい」と書かずに、$180°$ からひいたことを式で書く。',
        };
      case 'half':
      case 'toperp':
        return {
          title: 'なぜ、90° と言えるの？',
          rule: 'となり合う2つの角は、合わせて一直線の $180°$。それが等しいなら、$180°÷2=90°$。',
          blocks: [{ fig: now }, { lines: [left('180°÷2=90°')] }],
          warn: '「直角に見えるから」では、理由にならない。$180°$ を使って言う。',
        };
      default:
        return { title: 'なぜ、そう言えるの？', rule: `前に分かったことから、${inText(d, m.f)}が言える。`, blocks: [{ fig: now }] };
    }
  }
}
/** 合同条件のまとまりの説明：①②③が、辺か角か。角（辺）の場所も言う */
export function condDesc(p: Proof, m: Move): string {
  const own = CTEXT[m.cond ?? ''];
  if (own) return own.desc(p, m);
  const at = (f: Fact): string => circled(noOf(p, f));
  const S = m.from.filter((f) => f.k === 'seg').map(at),
    A = m.from.filter((f) => f.k === 'ang').map(at);
  const j = (a: string[]): string => [...a].sort().join('・');
  if (m.cond === 'sss') return `${j(S)} は、どれも辺。3組の辺が、ぜんぶそろった`;
  if (m.cond === 'sas') return `${j(S)} は辺、${j(A)} は、その2つの辺に **はさまれた角**。だから、この条件が使える`;
  if (m.cond === 'asa') return `${j(S)} は辺、${j(A)} は、その辺の **両はしの角**。だから、この条件が使える`;
  return '3つがそろったので、条件が使える';
}
/** 合同条件の「なぜ？」：3つが決まると、三角形が1つに決まるようすを、いまの三角形でかく */
export function whyCond(d: Dia, m: Move, F?: ProofFig): Why {
  const own = CTEXT[m.cond ?? ''];
  if (own) return own.why(d, m, F);
  const n = names(m.f.a),
    P = d.poly(m.f.a);
  const S = sidesOf(m.f.a, m.f.b!),
    A = anglesOf(m.f.a, m.f.b!);
  const has = (f: Fact): boolean => m.from.some((x) => factKey(d, x) === factKey(d, f));
  const cond = (m.cond ?? 'sss') as Cond;
  let i = 0;
  if (cond === 'sas') i = [0, 1, 2].find((k) => has(A[k])) ?? 0;
  else if (cond === 'asa') i = [0, 1, 2].find((k) => has(S[k]) && has(A[k]) && has(A[(k + 1) % 3])) ?? 0;
  else i = [0, 1, 2].sort((x, y) => d.len(S[y].a) - d.len(S[x].a))[0];
  const a = n[i],
    b = n[(i + 1) % 3],
    c = n[(i + 2) % 3];
  const tx: Record<string, string> = {
    sss: `$${a + b}$、$${b + c}$、$${c + a}$ の長さが決まると、コンパスの円の交わる所が1か所に決まる`,
    sas: `$${a + b}$ と $${a + c}$ の長さと、その間の角が決まると、残りの辺 $${b + c}$ は、結ぶだけで決まる`,
    asa: `$${a + b}$ の長さと、両はしの角が決まると、2本の線は1か所で交わる。そこが $${c}$`,
  };
  const wr: Record<string, string> = {
    sss: '3つの **角** が等しいだけでは、だめ。形は同じでも、大きさがちがうことがある。',
    sas: '角は、かならず **2つの辺の間** の角。間にない角だと、形のちがう三角形ができることがある。',
    asa: '角は、かならず辺の **両はし** の角。はしにない角は、そのままでは使えない。',
  };
  return {
    title: 'なぜ、この3つで合同と言えるの？',
    rule: `この3つが決まると、三角形は **1つに決まる**。同じ3つをもつ三角形は、みんなぴったり重なる。`,
    blocks: [{ play: decide({ p: P, n }, cond, i), note: tx[cond] }],
    warn: wr[cond],
  };
}
/** 対応する順に書くわけ。sim なら相似の言葉で */
export function whyOrder(F: ProofFig, pr: readonly [string, string], l: Look, sim: boolean = false): Why {
  const a = names(pr[0]),
    b = names(pr[1]);
  return {
    title: 'なぜ、対応する順に書くの？',
    rule: sim ? '順がそろっていると、**図を見なくても**、どの辺とどの辺が対応するかを、式から読みとれる。' : '順がそろっていると、**図を見なくても**、どの辺・どの角が等しいかを、式から読みとれる。',
    blocks: [
      { fig: F.joined(pr[0], pr[1], l), note: `${a.map((x, i) => `$${x}$ と $${b[i]}$`).join('、')} が重なる` },
      sim
        ? { lines: [left(triMx(simT(pr[0], pr[1]), '∽'))], note: `1番目と2番目の文字を見ると、$${a[0] + a[1]}$ と $${b[0] + b[1]}$ が対応すると分かる` }
        : { lines: [left(triMx(congT(pr[0], pr[1])))], note: `1番目と2番目の文字を見ると、$${a[0] + a[1]}=${b[0] + b[1]}$ と分かる` },
    ],
    warn: sim ? '順がばらばらだと、ちがう辺どうしで比をつくってしまう。' : '順がばらばらだと、ちがう辺が等しいという意味になってしまう。',
  };
}

/* ================================================================
 * 12. 仮定が足りないとき（「これだけでは証明できない」を見せる）
 * ================================================================ */

/** その行の出どころの、短い言い方。仮定でも、根拠の文（「正三角形の辺や角は等しいから」など）があれば、そちらを出す（式そのものは、問題文に書いてないので） */
const whereOf = (p: Proof, m: Move): string => {
  const why = m.g >= 0 ? (p.givens[m.g].why ?? '').replace(/、$/, '') : '';
  return why && !why.startsWith('仮定') ? why : (howManyDeg(m) ?? TEXT[m.r]?.src ?? WHERE[m.r] ?? 'とちゅうで示した');
};
/** たしかめの文：使った3つの材料と、その出どころを見なおす */
export function checkText(p: Proof): string {
  const c = [...p.moves].reverse().find((m) => m.k === 'cong');
  if (!c) {
    const why = p.moves.flatMap((m) => [m.because, ...(m.moreBy ?? [])]).filter(Boolean);
    return `使った理由は、${[...new Set(why.map((x) => x.replace(/、$/, '')))].map((x) => `「${x}」`).join('')}。見た目やはかった値は、使っていない。`;
  }
  // ならべる順は、答案の①②③と同じにする（見くらべながら確かめられるように）
  const at = (f: Fact): number => p.moves.findIndex((x) => x.k === 'fact' && factKey(p.d, x.f) === factKey(p.d, f));
  const src = [...c.from]
    .sort((a, b) => at(a) - at(b))
    .map((f) => {
      const m = p.moves[at(f)];
      return m ? `$${factMx(p.d, m.f)}$（${whereOf(p, m)}）` : `$${factMx(p.d, f)}$`;
    });
  return `使った${src.length}つは、${src.join('、')}。どれも理由があり、結論の${def(p.goal).text ? '' : ' '}${inText(p.d, p.goal)}は、とちゅうで使っていない。`;
}
const WHERE: Record<string, string> = { given: '仮定', comS: '共通な辺', comA: '共通な角', vert: '対頂角', alt: '錯角', cor: '同位角', perp: '垂直', deg: '仮定', rest: '残りの角', add: '同じものをたした', subtract: '同じものをひいた' };

export interface ShortOpt {
  /** 図の読み上げの文（どんな図か） */
  alt: string;
  /** はじめに出す「〜ならば…」の文（rich） */
  sentence: string;
  /** あと1つ足す候補（問題の図でえらべる、ほかの仮定）。この中から、足せば証明できるものをさがす */
  cand: readonly Given[];
  /** 見くらべる2つの三角形。省くと、結論の辺や角をふくむ組 */
  pair?: readonly [string, string];
  /** ProofFig に渡す、いつも足しておく部品 */
  extra?: readonly El[];
}
/** 結論の辺・角をふくむ三角形の組。どれにもふくまれないとき（平行・垂直など）は、いちばん合同に近い組 */
function pairFor(d: Dia, goal: Fact, P: Prover): readonly [string, string] | null {
  const T = d.tris;
  /* 相似・比の式・かけ算の式が結論なら、その式の辺がならんでいる、相似な三角形の組 */
  if (goal.k === 'sim') return [goal.a, goal.b!];
  if (goal.k === 'ratio' || goal.k === 'prod') {
    const key = def(goal).key(d, goal);
    const hit = simPairs(d).find(([a, b]) => ratiosOf(a, b).some((f) => def(f).key(d, f) === key));
    if (hit) {
      const c = orientSelf(d, simT(hit[0], hit[1]));
      return [c.a, c.b!];
    }
  }
  const parts = (a: string, b: string): Fact[] => [...sidesOf(a, b), ...anglesOf(a, b)];
  const inBoth = (a: string, b: string): boolean => parts(a, b).some((f) => f.k === goal.k && factKey(d, f) === factKey(d, goal));
  /* 図の三角形は、対応する順に書いてあることが多いので、まず、そのままの順で見る */
  for (let i = 0; i < T.length; i++) for (let j = i + 1; j < T.length; j++) if (inBoth(T[i], T[j])) return [T[i], T[j]];
  /* 書いてある順で合わなければ、対応のさせ方をぜんぶためして、言えることがいちばん多いものにする */
  let best: readonly [string, string] | null = null,
    top = -1;
  const has = goal.k === 'seg' || goal.k === 'ang';
  eachPair(
    d,
    (a, b) => !has || inBoth(a, b),
    (a, b) => {
      const n = parts(a, b).filter((f) => P.can(f)).length;
      if (n > top) [best, top] = [[a, b], n];
    },
  );
  return best;
}
/** わたされたきまりで、使えるようになる言葉（見落としやすい材料・ふえる合同条件） */
const easyOf = (packs: readonly Pack[]): string[] => [...new Set(packs.flatMap((p) => p.tell?.easy ?? []))];
const condsOf = (packs: readonly Pack[]): string[] => packs.flatMap((p) => p.tell?.cond ?? []);
/** 材料が辺 nS・ぜんぶで n のとき、合同条件に当てはまらないわけ（1文）。packs をわたすと、習ったきまりに合わせる（省くと、3つの合同条件だけ） */
export function shortReason(nS: number, n: number, packs: readonly Pack[] = [BASE]): string {
  if (n < 3) return `等しいと言えるのは ${n}つだけ。\n合同条件には、**3つ** 要る`;
  if (nS === 0) return '等しいと言えるのは、角ばかり。\n**辺が1つも無い** と、大きさが決まらない';
  if (nS === 2) return `辺が2つと、角が1つ。\nでも、角が2つの辺の **間に無い**${condsOf(packs).length ? 'し、**直角** とも言えない' : ''}`;
  return 'この3つの組み合わせは、\n合同条件の **どれにも当てはまらない**';
}
/** 合同条件に当てはまらないわけの「なぜ？」。材料は、辺 nS・角 nA */
export function whyShort(nS: number, nA: number, packs: readonly Pack[] = [BASE]): Why {
  const more = nS + nA < 3;
  const right = condsOf(packs).length ? '角が **直角** のときだけは、間に無くても1つに決まる。それが、直角三角形の「斜辺と他の1辺」。' : '';
  return {
    title: more ? 'なぜ、2つでは足りないの？' : nS === 0 ? 'なぜ、3つの角ではだめなの？' : 'なぜ、間の角でないとだめなの？',
    rule: more ? '2つしか決まっていないと、残りの辺や角は、まだ **自由に変えられる**。だから、ちがう形ができてしまう。' : nS === 0 ? '角がぜんぶ同じでも、**大きさのちがう** 三角形ができるから。' : '間に無い角だと、同じ3つをもつ、**形のちがう三角形が2つ** できることがあるから。',
    blocks: [{ text: more ? '合同条件は、「それだけ決まれば、もう形が変えられない」という3つの組み合わせ。だから、3つそろうまで待つ。' : nS === 0 ? 'コピー機で大きくした三角形は、角は同じだけれど、ぴったり重ならない。' : `「2組の辺とその **間の** 角」と、角の場所まで言うのは、このため。${right}` }],
    warn: '「あと少しで言えそう」でも、合同条件に当てはまらなければ、合同とは言えない。',
  };
}
/** 「材料を数える」「条件を調べる」の2つの手に出すもの。合同・相似・平行四辺形で、数えるものも、言葉も変わる */
interface Stock {
  /** 条件の名前（「合同条件」など） */
  cond: string;
  /** 言えること（図に印をつけ、1行ずつ書く） */
  known: readonly Fact[];
  /** 数える手：はじめの行・目的・説明・問い・「なぜ？」 */
  head: Line;
  goal: string;
  desc: string;
  quiz: Quiz[];
  why: { title: string; rule: string; note: string; warn: string };
  /** 条件を調べる手：当てはまらないわけ・条件の一覧・問い・「なぜ？」 */
  reason: string;
  list: string;
  ask: Quiz[];
  whyCond: Why;
}
const LOOKS: readonly [string, string] = ['見た目が同じだから、言える', '図は、1つの例をかいただけ。見た目は理由にならないよ'];
const pairHead = (pr: readonly [string, string], tail: string): Line => left(`#a{△${pr[0]}}と#b{△${pr[1]}}で、${tail}`);
/** 合同で考えるとき */
function stockCong(d: Dia, P: Prover, pr: readonly [string, string], packs: readonly Pack[]): Stock {
  const known = [...sidesOf(pr[0], pr[1]), ...anglesOf(pr[0], pr[1])].filter((f) => P.can(f)).map((f) => tidy(d, f));
  const n = known.length,
    nS = known.filter((f) => f.k === 'seg').length,
    nA = n - nS;
  const easy = easyOf(packs),
    more = condsOf(packs);
  return {
    cond: '合同条件',
    known,
    head: pairHead(pr, '等しいと言えるのは'),
    goal: '等しいと言えるものを、ぜんぶ集める',
    desc: `${['対頂角や共通な辺', ...easy].join('・')}もふくめて、理由を言えるものは **${n}つ**（辺 ${nS}、角 ${nA}）`,
    quiz: choose(`辺や角で、等しいと言えるのは、いくつ？`, `$${n}$つ`, [
      [`$${n + 1}$つ`, '見た目で等しそうなものを、数えていないかな？ 理由を言えるものだけを数えよう'],
      n > 1 ? [`$${n - 1}$つ`, `${['対頂角', '共通な辺', '共通な角', '錯角', ...easy].join('・')}を、見落としていないかな？`] : [`$${n + 2}$つ`, '理由を言えるものだけを数えよう'],
      ['$6$つ', '6つとも等しいと言えるのは、合同だと分かったあとだよ'],
    ]),
    why: {
      title: 'なぜ、3つ集めるの？',
      rule: '三角形は、**3つのこと**（合同条件）がそろうと、1つに決まる。2つまでだと、ちがう形がいくつもできる。',
      note: `いまの材料は、辺 ${nS}つ、角 ${nA}つ`,
      warn: `${['対頂角', '共通な辺', '共通な角', ...easy].join('・')}は、仮定に書いてなくても使える。見落としやすいので、かならず確かめよう。`,
    },
    reason: shortReason(nS, n, packs),
    list: more.length ? `合同条件は「3組の辺」「2組の辺とその間の角」「1組の辺とその両端の角」。直角三角形なら${more.map((x) => `「${x}」`).join('')}も使える` : '3つの合同条件は「3組の辺」「2組の辺とその間の角」「1組の辺とその両端の角」だけ',
    ask: choose('この材料で、合同と言える？', 'まだ言えない', [
      ['3組の辺がそれぞれ等しいから、言える', `等しいと言える辺は、${nS}組だけだよ`],
      more.length > 0 && nS > 0 && [`直角三角形の${more[more.length - 1]}がそれぞれ等しいから、言える`, 'それを使えるのは、**直角** と **斜辺** が、どちらも等しいと言えるときだけ。図の印を見よう'],
      ['2組の辺とその間の角がそれぞれ等しいから、言える', '2つの辺にはさまれた角が、等しいと言えるかな？ 図の印を見よう'],
      LOOKS as [string, string],
    ]),
    whyCond: whyShort(nS, nA, packs),
  };
}
/** 相似で考えるとき */
function stockSim(d: Dia, P: Prover, pr: readonly [string, string]): Stock {
  const S = sidesOf(pr[0], pr[1]),
    A = anglesOf(pr[0], pr[1]).filter((f) => P.can(f)).map((f) => tidy(d, f));
  const all = P.everything().filter((f) => f.k === 'rate');
  /* 比は、いつも「1つめの三角形：2つめの三角形」の順に書く */
  const rates = S.flatMap((s) => all.filter((f) => factKey(d, f) === factKey(d, { ...s, k: 'rate' })).map((f) => (d.segKey(f.a) === d.segKey(s.a) ? f : turnRate(f))));
  const eqR = rates.length > 1 ? [] : ratiosOf(pr[0], pr[1]).filter((f) => P.can(f)).map((f) => tidy(d, f));
  const [nA, nR] = [A.length, rates.length + 2 * eqR.length];
  const why = (title: string, rule: string): Why => ({
    title,
    rule,
    blocks: [{ text: '相似条件は、「それだけ決まれば、もう形が変えられない」という組み合わせ。そろうまでは、相似とは書けない。' }],
    warn: '「あと少しで言えそう」でも、相似条件に当てはまらなければ、相似とは言えない。',
  });
  return {
    cond: '相似条件',
    known: [...rates, ...eqR, ...A],
    head: pairHead(pr, '言えるのは'),
    goal: '等しい角と、辺の比を、ぜんぶ集める',
    desc: `共通な角や対頂角・平行線の角もふくめて、等しいと言える角は **${nA}組**、比の分かる辺は **${nR}組**`,
    quiz: choose('等しいと言える角は、何組？', `$${nA}$組`, [
      [`$${nA + 1}$組`, '見た目で等しそうな角を、数えていないかな？ 理由を言えるものだけを数えよう'],
      nA > 0 ? [`$${nA - 1}$組`, '共通な角・対頂角・錯角・同位角を、見落としていないかな？'] : ['$2$組', '2組の角が等しいと言えたら、もう相似と言えるよ'],
      ['$3$組', '3組とも等しいと言えるのは、相似だと分かったあとだよ'],
    ]),
    why: {
      title: 'なぜ、角や辺の比を集めるの？',
      rule: '三角形の **形** は、2組の角や、2組の辺の比とその間の角が決まると、1つに決まるから。',
      note: `いまの材料は、等しい角 ${nA}組、辺の比 ${nR}組`,
      warn: '共通な角・対頂角・平行線の角は、仮定に書いてなくても使える。見落としやすいので、かならず確かめよう。',
    },
    reason:
      !nA && !nR
        ? '使える材料が、1つも無い。\n相似条件には、**等しい角** か **辺の比** が要る'
        : !nA
          ? '分かっているのは、辺の比だけ。\nその辺の **間の角** か、**3組めの辺の比** も要る'
          : !nR
            ? `等しいと言える角は、${nA}組だけ。\n**もう1組の角** か、その角をはさむ **辺の比** が要る`
            : nR === 1
              ? '等しい角が1組と、辺の比が1組だけ。\n**もう1組の角** か、**もう1組の辺の比** が要る'
              : '等しい角も、辺の比もある。\nでも、その角が、比の等しい辺の **間に無い**',
    list: '3つの相似条件は「2組の角」「2組の辺の比とその間の角」「3組の辺の比」だけ',
    ask: choose('この材料で、相似と言える？', 'まだ言えない', [
      ['2組の角がそれぞれ等しいから、言える', `等しいと言える角は、${nA}組だけだよ`],
      ['2組の辺の比とその間の角がそれぞれ等しいから、言える', nR < 2 ? '辺の比が、2組そろっているかな？ 図の印を見よう' : 'その角は、比の等しい2つの辺に、はさまれているかな？'],
      ['見た目が同じ形だから、言える', LOOKS[1]],
    ]),
    whyCond: !nA ? why('なぜ、辺の比だけでは足りないの？', '2組の辺の比が同じでも、間の角を開いたり閉じたりすると、**形のちがう** 三角形ができるから。') : nR > 1 ? why('なぜ、間の角でないとだめなの？', '間に無い角だと、同じ比と角をもつ、**形のちがう三角形が2つ** できることがあるから。') : why('なぜ、これだけでは足りないの？', '角が1組同じだけだと、残りの2つの角は、まだ **自由に変えられる**。だから、ちがう形ができてしまう。'),
  };
}
/** 「平行四辺形である」が結論のとき */
function stockPara(d: Dia, P: Prover, goal: Fact): Stock {
  const q = names(goal.a),
    [A, B, C, D] = q,
    O = crossPt(d, q);
  const known = [parL(A + B, D + C), parL(A + D, B + C), eqS(A + B, D + C), eqS(A + D, B + C), eqA(D + A + B, B + C + D), eqA(A + B + C, C + D + A), ...(O ? [eqS(A + O, C + O), eqS(B + O, D + O)] : [])].filter((f) => P.can(f));
  const n = known.length;
  return {
    cond: '平行四辺形になる条件',
    known,
    head: say(`四角形 $${goal.a}$ で、言えるのは`),
    goal: '辺や角について、言えることを集める',
    desc: `向かい合う辺や角${O ? '、対角線' : ''}について、理由を言えるものは **${n}つ**`,
    quiz: choose(`向かい合う辺や角${O ? '、対角線' : ''}で、言えることはいくつ？`, `$${n}$つ`, [
      [`$${n + 1}$つ`, '見た目でそう見えるものを、数えていないかな？ 理由を言えるものだけを数えよう'],
      n > 1 ? [`$${n - 1}$つ`, '平行の印と、長さの印を、べつべつに数えよう'] : [`$${n + 2}$つ`, '理由を言えるものだけを数えよう'],
      ['ぜんぶ', 'ぜんぶ言えるのは、平行四辺形だと分かったあとだよ'],
    ]),
    why: {
      title: 'なぜ、2つのことが要るの？',
      rule: '1つだけだと、**台形** のような、平行四辺形でない四角形もできてしまうから。',
      note: `いま言えることは、${n}つ`,
      warn: '「平行四辺形の向かい合う辺は等しい」などの性質は、まだ使えない。平行四辺形だと、言えていないから。',
    },
    reason: n < 2 ? `言えるのは ${n}つだけ。\n平行四辺形になる条件には、**2つ** 要る` : `言えるのは ${n}つ。\nでも、5つの条件の **どれにも当てはまらない**`,
    list: '条件は「2組の辺が平行」「2組の辺が等しい」「2組の角が等しい」「対角線が中点で交わる」「1組の辺が平行で等しい」の5つ',
    ask: choose('この材料で、平行四辺形と言える？', 'まだ言えない', [
      ['1組の辺が平行だから、言える', '1組が平行なだけなら、**台形** かもしれないよ'],
      ['平行な辺の組と、等しい辺の組があるから、言える', 'それは、**同じ組** の話かな？ べつの組だと、台形のことがあるよ'],
      ['見た目が平行四辺形だから、言える', LOOKS[1]],
    ]),
    whyCond: {
      title: 'なぜ、どの組なのかまで見るの？',
      rule: '1組が平行で、**べつの組** が等しいだけだと、左右がつり合った台形のことがあるから。',
      blocks: [{ text: '**同じ1組** の辺が、平行で、しかも長さも等しいなら、平行四辺形と言える。' }],
      warn: '「あと少しで言えそう」でも、5つの条件のどれかに当てはまらなければ、平行四辺形とは言えない。',
    },
  };
}
/** 仮定が足りないときの途中式：仮定と結論 → 材料を数える → 条件を調べる → 図を動かしてみる → 足りないものを見つける。
 *  q は prepare の結果（proof が null のもの）。答えとたしかめの文を返すので、b.done に渡す。
 *  言葉は、q.packs（習ったきまり）と結論に合わせる：ふつうは合同条件（RIGHT があれば、直角三角形のものも）、相似の話なら相似条件、「平行四辺形である」なら5つの条件 */
export function writeShort(b: Builder, q: Ready, o: ShortOpt): { answer: string; check: string } {
  const { d, givens, goal, packs } = q;
  const gm = inText(d, goal),
    text = !!def(goal).text;
  const facts = givens.flatMap((g) => g.f);
  const D = sway(d, facts, goal);
  const F = new ProofFig(d, { extra: o.extra, ...(D ? { also: [D[D.length - 1], D[Math.floor(D.length / 2)]] } : {}) });
  const M = givens.flatMap((g) => (g.show ?? g.f).map((x): Mark => ({ f: x, role: 'given' })));
  const look = (marks: readonly Mark[], tri?: readonly [string, string], tail?: string): Look => ({ alt: altOf(d, o.alt, marks, tail), marks, ...(tri ? { tri } : {}) });
  b.start([say(o.sentence)], { label: '問題を読む', goal: '何を証明するのかを、つかむ', desc: '「〜ならば…」の形の文。本当に言えるか、材料を集めてみよう', fig: F.scene(look([])) });
  b.add([say(`**仮定**（わかっていること）\n${givens.map((g) => g.t).join('、').replace(/\$([^$]*)\$/g, '$#c{$1}$')}`), say(`**結論**（示したいこと）\n${factText(d, goal, 'e')}`)], {
    label: '仮定と結論を分ける',
    goal: '使ってよいことと、示すことを分ける',
    desc: `仮定は緑の印、結論は赤で書く。図では、${gm}に見える`,
    fig: F.scene(look([...M.map((m) => ({ ...m, hot: true })), { f: goal, role: 'goal', ask: true }])),
    quiz: choose('結論（これから示すこと）は、どれ？', factText(d, goal), [...givens.filter((g) => /^\$[^$]*\$$/.test(g.t)).map((g): [string, string] => [g.t, 'それは「わかっていること」。証明の材料として使えるよ']), ['図から見えること、ぜんぶ', '図の見た目は、仮定にも結論にもならないよ']]),
    why: {
      title: 'なぜ「図で等しそう」では、だめなの？',
      rule: '図は、**1つの例** をかいただけ。仮定を守ったまま形を変えると、等しくなくなることがある。',
      blocks: D ? [{ play: [D[0], D[Math.floor(D.length / 2)], D[D.length - 1]].map((e) => F.scene({ ...look([...M, { f: goal, role: 'goal' }]), d: e })), note: `緑の印（仮定）は守られているのに、赤の所は変わっていく` }] : [{ fig: F.scene(look(M)), note: '印のない所は、まだ「等しい」と言えない' }],
      warn: 'はかって同じだったとしても、「いつでも等しい」とは言えない。',
    },
  });
  /* 結論をふくむ2つの三角形（平行四辺形が結論なら、その四角形）で、言えることを数える */
  const P = new Prover(d, givens, { packs });
  const quad = !o.pair && goal.k === 'is' && goal.n === '平行四辺形' && packs.includes(PARA);
  const pr = quad ? null : (o.pair ?? pairFor(d, goal, P));
  const sim = !!pr && packs.includes(SIM) && (['sim', 'ratio', 'prod'].includes(goal.k) || !holds(d, congT(pr[0], pr[1]), 1e-3));
  const st = quad ? stockPara(d, P, goal) : !pr ? null : sim ? stockSim(d, P, pr) : stockCong(d, P, pr, packs);
  const goalKey = factKey(d, goal);
  const isGiven = (f: Fact): boolean => M.some((m) => factKey(d, m.f) === factKey(d, f));
  if (st) {
    const kn = st.known.map((f): Mark => ({ f, role: isGiven(f) ? 'given' : 'found' })),
      tri = pr ?? undefined;
    b.add([st.head, ...(st.known.length ? st.known.map((f) => left(`#${isGiven(f) ? 'c' : 'd'}{${factMx(d, f)}}${isCommon(d, f) ? '　"（共通）"' : ''}`)) : [say('1つも無い')])], {
      label: '材料を数える',
      goal: st.goal,
      desc: st.desc,
      fig: F.scene(look(kn.map((m) => ({ ...m, hot: true })), tri)),
      quiz: st.quiz,
      why: { title: st.why.title, rule: st.why.rule, blocks: [{ fig: F.scene(look(kn, tri)), note: st.why.note }], warn: st.why.warn },
    });
    b.add([say(st.reason)], { label: `${st.cond}を調べる`, goal: `${st.cond}に当てはまるか調べる`, desc: st.list, quiz: st.ask, why: st.whyCond });
  }
  if (D) {
    const last = D[D.length - 1];
    const mv = F.morph(D, () => look([...M, { f: goal, role: 'goal' }], undefined, '仮定を守ったまま、形を変えたところ'));
    const broken = text ? say(factText(d, goal, 'e').replace(/である$/, 'ではない')) : left(factMx(d, goal).includes('=') ? `#e{${factMx(d, goal).replace('=', '≠')}}` : `#e{${plain(factMx(d, goal))} "ではない"}`);
    b.add([say(`仮定を守ったまま、図を動かすと…`), broken], {
      label: '図を動かしてみる',
      goal: '仮定を守ったまま、形を変えられるか見る',
      desc: `緑の印（仮定）は守ったままなのに、${gm}${text ? 'とは言えなくなる' : 'ではなくなる'}。だから、この仮定だけでは言えない`,
      fig: F.scene({ ...look([...M, { f: goal, role: 'goal', hot: true }], undefined, '仮定を守ったまま、形を変えたところ'), d: last }),
      tween: mv,
      ms: 2600,
      why: {
        title: '1つ、くずれる例があると、どうなるの？',
        rule: '「〜ならば…」が正しいのは、**どんな形でも** 成り立つとき。くずれる例が1つでもあれば、正しくない。',
        blocks: [{ play: [0, 0.5, 1].map((t) => mv(t)), note: '仮定の印は、3枚とも同じ。結論の所だけが変わっている' }],
        warn: '反対に、成り立つ例をいくつ集めても、証明にはならない。',
      },
    });
  }
  /* 何を足せばよいか */
  const cand = o.cand.filter((h) => !h.f.some((f) => factKey(d, f) === goalKey));
  const add1 = missing(d, givens, goal, cand, packs).map((i) => cand[i]);
  const show = add1.slice(0, 4).map((h) => h.t);
  /** それを足した証明で、本当に使う条件の名前（二等辺三角形の定理だけで言えるときなどは、条件を使わない） */
  const fits = (h: Given): string => {
    const G = [...givens, h],
      e = settle(d, G.flatMap((g) => g.f));
    const c = [...((e && new Prover(e, G, { packs }).prove(goal)?.moves) || [])].reverse().find((m) => m.k === 'cong');
    return c ? `${kindOf(c.f)}条件に当てはまる` : '結論まで、つながる';
  };
  b.add(add1.length ? [say(`あと1つ、次の${show.length > 2 ? 'どれか' : show.length > 1 ? 'どちらか' : 'こと'}があれば、証明できる`), ...show.map((t) => say(`・${t}`))] : [say('この図の仮定を1つ足すだけでは、まだ足りない')], {
    label: '足りないものを見つける',
    goal: '何があれば証明できるか考える',
    desc: add1.length ? `たとえば ${show[0]} が加わると、${fits(add1[0])}` : '仮定を2つ以上変えて、もう一度考えてみよう',
    fig: F.scene(look([...M, ...(add1.length ? add1[0].f.map((f): Mark => ({ f, role: 'found', hot: true })) : [])], pr ?? undefined)),
    quiz: add1.length
      ? choose('あと1つ、何があれば証明できる？', show[0], [
          [factText(d, goal), 'それは結論。示したいことを、材料に使うことはできないよ'],
          ...cand.filter((h) => !add1.includes(h)).map((h): [string, string] => [h.t, `それを加えても、${st ? `${st.cond}に当てはまらない` : '結論まで、とどかない'}よ。図に印をつけて、たしかめよう`]),
          ['図が正確なこと', '図が正確でも、理由にはならないよ'],
        ])
      : undefined,
  });
  return {
    /* くずれる形が見つからないものは、「言えない」と決めつけない（あとの単元のきまりで言えることがある） */
    answer: `${D ? 'この仮定だけでは' : packs.every((p) => p === BASE) ? '3つの合同条件だけでは' : 'この材料だけでは'}、${gm}は証明できない`,
    check:
      (D ? '' : '図で成り立って見えても、理由を言えなければ、証明にはならない。') +
      (add1.length ? `${show.join('、')} の${show.length > 2 ? 'どれか1つ' : show.length === 2 ? 'どちらか1つ' : 'こと'}が仮定に加われば、証明できる。仮定をえらびなおして、もう一度やってみよう。` : '仮定をえらびなおして、もう一度やってみよう。'),
  };
}

/* ================================================================
 * 13. ほかの単元で使う、きまりのたば
 *     new Prover(d, givens, { packs: [BASE, RIGHT, ISO] }) のように、BASE に足して使う。
 *     下は、どれも「きまり（Rule）＋ 言葉（defineRule・defineCond）」の形。足すときの見本にもなる
 * ================================================================ */

/* ---- 直角三角形の合同条件 ---- */
const rightTri: Rule = ({ d, know, say: tell }) => {
  for (const [a, b] of shapeOf(d).pairs) {
    const S = sidesOf(a, b),
      A = anglesOf(a, b);
    for (const i of [0, 1, 2]) {
      /* i が直角の頂点。斜辺は、直角の向かいの辺 */
      const j = (i + 1) % 3,
        h = (i + 2) % 3;
      if (!know(S[j]) || !know(A[i]) || !(know(degA(A[i].a, 90)) || know(degA(A[i].b!, 90)))) continue;
      const put = (cond: string, last: Fact): void => tell(congT(a, b), { r: 'cong', cond, t: `{*}、${COND[cond]}から、`, from: [A[i], S[j], last], w: 0.9 });
      for (const q of [j, h]) if (know(A[q])) put('rha', A[q]);
      for (const q of [i, h]) if (know(S[q])) put('rhs', S[q]);
    }
  }
};
/** 直角三角形の合同条件 */
export const RIGHT: Pack = { rules: [rightTri], tell: { cond: ['斜辺と1つの鋭角', '斜辺と他の1辺'] } };
/** 直角の頂点が 0 番になるように、三角形を回した見本（decide に渡す） */
function rightAt(d: Dia, m: Move): { t: Named3; i: number } {
  const n = names(m.f.a),
    right = names(m.from[0].a)[1];
  const i = n.indexOf(right);
  /* 使う鋭角・辺が i+1 のほうに来るように、必要なら逆まわりに読む */
  const q = names(m.from[2].a);
  const near = m.from[2].k === 'ang' ? q[1] : q.find((x) => x !== right)!;
  const ns = n[(i + 1) % 3] === near ? n : [n[2], n[1], n[0]];
  return { t: { p: ns.map((x) => d.P[x]), n: ns }, i: ns.indexOf(right) };
}
/** 直角・斜辺・もう1つが、何番の式か。番号の小さい順にならべる（答案を上から見ながら、確かめられるように） */
const rightParts = (p: Proof, m: Move, last: string): string =>
  m.from
    .map((f, i): [number, string] => [noOf(p, f), ['は直角', 'は **斜辺**（直角の向かいの辺）', `は${last}`][i]])
    .sort((x, y) => x[0] - y[0])
    .map(([n, t]) => `${circled(n)} ${t}`)
    .join('、');
defineCond('rha', {
  text: '直角三角形の斜辺と1つの鋭角がそれぞれ等しい',
  of: 'cong',
  desc: (p, m) => `${rightParts(p, m, '鋭角')}。だから、この条件が使える`,
  ng: [
    ['直角三角形の斜辺と他の1辺がそれぞれ等しい', '直角と斜辺のほかに等しいのは、辺かな、角かな？'],
    ['1組の辺とその両端の角がそれぞれ等しい', '直角は、斜辺の両はしの角ではないよ。斜辺の向かいにある角だね'],
    ['直角三角形の2つの角がそれぞれ等しい', '角だけでは、大きさが決まらないよ。等しい辺も使おう'],
  ],
  why: (d, m) => {
    const { t, i } = rightAt(d, m);
    return {
      title: 'なぜ、この3つで合同と言えるの？',
      rule: '直角と1つの鋭角が同じなら、**残りの鋭角も同じ**。すると、斜辺とその両はしの角がそろう。',
      blocks: [{ play: decide(t, 'rha', i), note: '斜辺と鋭角が決まると、直角の場所は1か所に決まる' }],
      warn: '斜辺は、**直角の向かいの辺**。斜辺が等しいと言えないときは、この条件は使えない。',
    };
  },
});
defineCond('rhs', {
  text: '直角三角形の斜辺と他の1辺がそれぞれ等しい',
  of: 'cong',
  desc: (p, m) => `${rightParts(p, m, '他の1辺')}。だから、この条件が使える`,
  ng: [
    ['直角三角形の斜辺と1つの鋭角がそれぞれ等しい', '直角と斜辺のほかに等しいのは、辺かな、角かな？'],
    ['2組の辺とその間の角がそれぞれ等しい', '直角は、この2つの辺の間にあるかな？ 斜辺は、直角の向かいの辺だよ'],
    ['直角三角形の2組の辺がそれぞれ等しい', 'どの辺なのかまで言おう。斜辺が入っていることが大事だよ'],
  ],
  why: (d, m) => {
    const { t, i } = rightAt(d, m);
    return {
      title: 'なぜ、この3つで合同と言えるの？',
      rule: '直角・斜辺・他の1辺が決まると、三角形は **1つに決まる**。',
      blocks: [
        { play: decide(t, 'rhs', i), note: '直角をかいて、斜辺の長さの円をかくと、1か所で交わる' },
        { text: '等しい辺どうしをくっつけると、二等辺三角形になる。底角が等しいので、残りの角も等しい、と考えてもよい。' },
      ],
      warn: '直角があるときだけの条件。直角でない角だと、形のちがう三角形が2つできることがある。',
    };
  },
});

/* ---- 二等辺三角形 ---- */
const isosceles: Rule = ({ d, know, say: tell }) => {
  for (const t of d.allTris()) {
    const n = names(t);
    for (const i of [0, 1, 2]) {
      const [o, x, y] = [n[i], n[(i + 1) % 3], n[(i + 2) % 3]].map((q, k, a) => (k && a[1] > a[2] ? a[3 - k] : q));
      const sides = eqS(o + x, o + y),
        base = eqA(o + x + y, o + y + x);
      if (know(base)) tell(sides, { r: 'toiso', t: '{0}、2つの角が等しい三角形は二等辺三角形だから、', from: [base] });
      if (!know(sides)) continue;
      tell(base, { r: 'iso', t: '{0}、二等辺三角形の底角は等しいから、', from: [sides] });
      tell(isA(t, '二等辺三角形'), { r: 'isiso', t: '{0}、2つの辺が等しいから、', from: [sides] });
      /* 頂角の二等分線 */
      for (const m of d.between(x, y)) {
        const cut = eqA(x + o + m, y + o + m);
        if (!d.drawn(o, m) || !know(cut)) continue;
        const by = { r: 'apex', t: '{*}、二等辺三角形の頂角の二等分線は、底辺を垂直に2等分するから、', from: [sides, cut], w: 1.2 };
        tell(eqS(x + m, y + m), by);
        tell(perpL(o + m, x + y), by);
      }
    }
  }
};
/** 二等辺三角形の性質（底角・頂角の二等分線）と、二等辺三角形になる条件 */
export const ISO: Pack = { rules: [isosceles], tell: { easy: ['底角'] } };
defineRule('iso', {
  word: '二等辺三角形の底角は等しい',
  src: '底角', label: '底角を使う',
  desc: (p, m) => `$${factMx(p.d, m.from[0])}$ の二等辺三角形。等しい辺の向かいにある2つの角（底角）は等しい`,
  ng: ['toiso', 'given', 'look'],
  reply: '辺が等しいことから、角が等しいと言うきまりだよ。いま分かっているのは、辺かな、角かな？',
  why: (_w, m, now) => ({
    title: 'なぜ、底角は等しいの？',
    rule: '頂角を2等分する線で折ると、**左右がぴったり重なる** から。',
    blocks: [{ fig: now }, { text: '左右の三角形は、2組の辺とその間の角がそれぞれ等しいので、合同。だから、対応する底角も等しい。' }],
    warn: `底角は、等しい2つの辺 $${m.from[0].a}$ と $${m.from[0].b}$ の **向かいの角**。図の下にあるとはかぎらない。`,
  }),
});
defineRule('toiso', {
  word: '2つの角が等しい三角形は、二等辺三角形',
  src: '二等辺三角形', label: '角から辺を言う',
  desc: (p, m) => `$${factMx(p.d, m.from[0])}$ だから、その向かいにある2つの辺も等しい`,
  ng: ['iso', 'given', 'look'],
  reply: '角が等しいことから、辺が等しいと言うきまりだよ。いま言いたいのは、辺かな、角かな？',
  why: (_w, _m, now) => ({
    title: 'なぜ、2つの角が等しいと、辺も等しいの？',
    rule: '残りの角を2等分する線をひくと、左右の三角形は **角がぜんぶ同じ**。二等分線は共通なので、合同になる。',
    blocks: [{ fig: now }],
    warn: '「辺が等しい → 角が等しい」と「角が等しい → 辺が等しい」は、向きが反対。どちらを使うのかを、はっきりさせよう。',
  }),
});
defineRule('isiso', {
  word: '2つの辺が等しい三角形は、二等辺三角形',
  label: '二等辺三角形と言う',
  desc: () => '2つの辺が等しい三角形が、二等辺三角形',
  ng: ['iso', 'cps', 'look'],
  reply: '二等辺三角形とは、どんな三角形のことだったかな？',
  plan: (want, need) => `${want}と言うには、2つの辺が等しいこと（${need}）を示せばよい`,
  why: (_w, _m, now) => ({ title: 'なぜ、辺が等しいと言えばよいの？', rule: '**2つの辺が等しい三角形** を、二等辺三角形という。これは、言葉の約束（定義）。', blocks: [{ fig: now }], warn: '見た目が二等辺三角形でも、2つの辺（か角）が等しいと言うまでは、二等辺三角形とは書けない。' }),
});
defineRule('apex', {
  word: '頂角の二等分線は、底辺を垂直に2等分する',
  src: '頂角の二等分線', label: '頂角の二等分線',
  desc: () => '二等辺三角形では、頂角を2等分する線が、底辺のまん中を垂直に通る',
  ng: ['iso', 'given', 'look'],
  reply: '二等辺三角形の、頂角を2等分する線があるときに使うきまりだよ',
  why: (_w, _m, now) => ({ title: 'なぜ、垂直に2等分するの？', rule: '頂角の二等分線で折ると、左右が **ぴったり重なる** から。', blocks: [{ fig: now }, { text: '重なる2つの角は等しくて、合わせて $180°$。だから、どちらも $90°$。' }], warn: '二等辺三角形でない三角形では、角の二等分線は、辺のまん中を通るとはかぎらない。' }),
});

/* ---- 決まった大きさ（180°・90° など）から、同じ角をひく ---- */
interface Rest {
  /** ∠x ＋ ∠y ＝ sum° */
  x: string;
  y: string;
  sum: number;
  /** 式での書き方（90° や 180°-60°） */
  ex: string;
  g: Fact;
  /** 2つの和が決まるわけ：一直線の角（line）・三角形の内角の和（tri）・大きさの分かっている角が、2つに分かれている（part） */
  why: 'line' | 'tri' | 'part';
}
const LINE180 = '一直線の角は $180°$',
  TRI180 = '三角形の内角の和は $180°$';
const sameRest: Rule = ({ d, know, all, say: tell }) => {
  const D = all('deg'),
    R: Rest[] = [];
  const val = (s: string): Fact | undefined => D.find((g) => d.angKey(g.a) === d.angKey(s));
  const ex = (v: number): string => (v === 90 ? '90°' : `180°-${v}°`);
  const nm = (s: string): string => d.angName(d.angSort(s));
  /* 三角形の1つの角の大きさが分かっている → 残りの2つの和が決まる */
  for (const t of d.allTris()) {
    const n = names(t),
      at = (k: number): string => n[(k + 2) % 3] + n[k % 3] + n[(k + 1) % 3];
    for (const i of [0, 1, 2]) {
      const g = val(at(i));
      if (g) R.push({ x: at(i + 1), y: at(i + 2), sum: 180 - g.v!, ex: ex(g.v!), g, why: 'tri' });
    }
  }
  /* 一直線の角が3つに分かれていて、まん中の大きさが分かっている → 両わきの2つの和が決まる */
  for (const L of d.lines)
    for (let i = 1; i < L.length - 1; i++) {
      const [x, o, y] = [L[i - 1], L[i], L[i + 1]];
      const side = (p: string): number => Math.sign(cross(sub(d.P[y], d.P[x]), sub(d.P[p], d.P[o])));
      const far = (p: string): number => angleAt(d.P[x], d.P[o], d.P[p]);
      const r = d.rays(o).filter((p) => p !== x && p !== y);
      for (const p of r)
        for (const q of r) {
          if (p === q || side(p) !== side(q) || far(p) >= far(q)) continue;
          const g = val(p + o + q);
          if (g) R.push({ x: x + o + p, y: q + o + y, sum: 180 - g.v!, ex: ex(g.v!), g, why: 'line' });
        }
    }
  /* 大きさの分かっている角が、2つに分かれている */
  for (const s of shapeOf(d).ang) {
    const g = val(s.all);
    if (g) R.push({ x: s.p, y: s.q, sum: g.v!, ex: `${g.v}°`, g, why: 'part' });
  }
  for (let i = 0; i < R.length; i++)
    for (let j = i + 1; j < R.length; j++) {
      if (Math.abs(R[i].sum - R[j].sum) > 1e-9) continue;
      for (const [c1, r1] of [[R[i].x, R[i].y], [R[i].y, R[i].x]])
        for (const [c2, r2] of [[R[j].x, R[j].y], [R[j].y, R[j].x]]) {
          const same = eqA(c1, c2),
            f = eqA(r1, r2);
          if (!know(same) || know(f)) continue;
          const [p, q] = [R[i].g, R[j].g];
          const deg = d.angKey(p.a) === d.angKey(q.a) ? [p] : [p, q];
          /* なぜ、たすと決まった大きさになるのか（一直線か、内角の和か）を書く。2つの式でわけがちがうときは、式1つずつに書く */
          const why = (x: string, w: Rest['why']): string => `$${x}$ ${w === 'part' ? '' : `で、${w === 'line' ? LINE180 : TRI180} `}だから、`;
          const one = R[i].why === R[j].why,
            head = isCommon(d, same) ? '' : '{0}、';
          tell(f, {
            r: 'comp',
            t: one ? head + why(deg.length === 1 ? factMx(d, p) : `${angPair(d, p.a, q.a)}=${p.v}°`, R[i].why) : head,
            from: isCommon(d, same) ? [] : [same],
            mute: deg,
            w: 2,
            more: [`{a}=${R[i].ex}-${nm(c1)}`, `{b}=${R[j].ex}-${nm(c2)}`],
            ...(one ? {} : { moreBy: [why(factMx(d, p), R[i].why), why(factMx(d, q), R[j].why)] }),
          });
        }
    }
};
/** 180° や 90° などの決まった大きさから、同じ角をひいた残りは等しい（直角のある図・折り返した図・正三角形の中の相似で使う） */
export const SUM: Pack = { rules: [sameRest], tell: { easy: ['残りの角'] } };
/** 「90° − 同じ角」の2行（きまり comp）の、説明と「なぜ？」。それぞれの行の2つの角の和が、何から決まるのかを言う。
 *  同じ頂点の角どうしなら一直線、ちがう頂点なら三角形の内角の和、1つの角が分かれているなら、もとの角 */
export function compTalk(m: Move): { desc: string; why: Why } {
  const rows = m.more.map((x, i) => {
    const [, k, ex, s] = /^(∠[^=]+)=(.+)-(∠.+)$/.exec(x) ?? fail(`「決まった大きさ − 角」の形でない：${x}`);
    const by = m.moreBy?.[i] || m.because;
    const why: Rest['why'] = by.includes(LINE180) ? 'line' : by.includes(TRI180) ? 'tri' : 'part';
    return { k, s, ex, why, v: Number(/(\d+(?:\.\d+)?)°$/.exec(ex)![1]) };
  });
  const [x, y] = rows,
    big = x.why === 'part' ? y : x,
    sum = big.why === 'part' ? big.v : 180 - big.v;
  const word = ({ k, s, why, v }: (typeof rows)[number]): string =>
    why === 'part' ? `$${k}$ と $${s}$ は、$${v}°$ の角を2つに分けたもの` : why === 'line' ? `$${k}$ と $${s}$ は、${v === 90 ? '直角' : `$${v}°$ の角`}をはさんで一直線にならぶ` : v === 90 ? `$${k}$ と $${s}$ は、直角三角形の2つの鋭角` : `$${k}$ と $${s}$ は、$${v}°$ の角がある三角形の、残りの2つの角`;
  const has = (w: Rest['why']): boolean => rows.some((r) => r.why === w);
  const from = has('line') && has('tri') ? '一直線の角と、三角形の内角の和は、どちらも $180°$。' : has('line') ? `${LINE180}。` : `${TRI180}。`;
  return {
    desc: `${rows.map(word).join('。')}。だから、たすとどちらも $${sum}°$`,
    why: {
      title: `なぜ、${sum}° からひいた残りになるの？`,
      rule: big.why === 'part' ? `$${sum}°$ の角を2つに分けると、2つの角の和は、いつも $${sum}°$ になる。` : `${from}${big.v === 90 ? '直角の ' : ''}$${big.v}°$ をとると、残りの2つの角の和は、いつも $${sum}°$ になる。`,
      blocks: [
        ...rows.map((r) => ({
          lines: [r.why === 'part' ? eq(`${r.k}+${r.s}`, `${r.v}°`) : eq(`${r.k}+${r.v}°+${r.s}`, '180°'), eq(r.k, `${r.ex}-${r.s}`)],
          note: r.why === 'part' ? `$${r.v}°$ の角が、2つに分かれている` : r.why === 'line' ? LINE180 : TRI180,
        })),
        { text: `どちらも、$${sum}°$ から ${x.s === y.s ? `**同じ角**（$${x.s}$）` : `**等しい角**（$${x.s}$ と $${y.s}$）`}をひいている。だから、$${x.k}=${y.k}$。` },
      ],
      warn: `「$${big.v}°$ だから等しい」だけでは足りない。**何度から、どの角をひいたのか** を、2行に分けて書こう。`,
    },
  };
}
defineRule('comp', {
  word: '決まった大きさから、同じ角をひいた',
  src: '残りの角', label: '残りの角をくらべる',
  desc: (_p, m) => compTalk(m).desc,
  ng: ['given', 'vert', 'look'],
  reply: '「90° − 同じ角」の形で書ける2つの角があるかな？',
  why: (_w, m, now) => {
    const { why } = compTalk(m);
    return { ...why, blocks: [{ fig: now }, ...why.blocks] };
  },
});

/* ---- 平行四辺形 ---- */
const PARAS = ['平行四辺形', '長方形', 'ひし形', '正方形'];
/** 四角形の対角線の交点（図に点があるとき） */
const crossPt = (d: Dia, q: readonly string[]): string | undefined => d.lineOf(q[0], q[2])?.find((x) => !q.includes(x) && d.lineOf(q[1], q[3])?.includes(x));
const fromPara: Rule = ({ d, all, say: tell }) => {
  const G = all('is').filter((g) => PARAS.includes(g.n!));
  for (const g of G) {
    const q = names(g.a),
      [A, B, C, D] = q,
      w = G.length > 1 ? `${g.n} $${g.a}$ の` : `${g.n}の`;
    const put = (r: string, t: string, F: Fact[]): void => F.forEach((f) => tell(f, { r, t: `${w}${t}から、`, from: [g] }));
    put('pdef', '向かい合う辺は平行だ', [parL(A + B, D + C), parL(A + D, B + C)]);
    put('pside', '向かい合う辺は等しい', [eqS(A + B, D + C), eqS(A + D, B + C)]);
    put('pang', '向かい合う角は等しい', [eqA(D + A + B, B + C + D), eqA(A + B + C, C + D + A)]);
    const O = crossPt(d, q);
    if (O) put('pdia', '対角線は、それぞれの中点で交わる', [eqS(A + O, C + O), eqS(B + O, D + O)]);
  }
};
const toPara: Rule = ({ d, know, say: tell }) => {
  for (const name of d.quads()) {
    const q = names(name),
      [A, B, C, D] = q,
      f = isA(name, '平行四辺形');
    if (know(f) || !holds(d, f)) continue;
    const [p1, p2, s1, s2] = [parL(A + B, D + C), parL(A + D, B + C), eqS(A + B, D + C), eqS(A + D, B + C)];
    const put = (r: string, t: string, from: Fact[]): void => {
      if (from.every(know)) tell(f, { r, t: `{&}、${t}から、`, from });
    };
    put('topp', '2組の向かい合う辺がそれぞれ平行だ', [p1, p2]);
    put('tops', '2組の向かい合う辺がそれぞれ等しい', [s1, s2]);
    put('topa', '2組の向かい合う角がそれぞれ等しい', [eqA(D + A + B, B + C + D), eqA(A + B + C, C + D + A)]);
    const O = crossPt(d, q);
    if (O) put('topm', '対角線がそれぞれの中点で交わる', [eqS(A + O, C + O), eqS(B + O, D + O)]);
    put('top1', '1組の向かい合う辺が平行でその長さが等しい', [p1, s1]);
    put('top1', '1組の向かい合う辺が平行でその長さが等しい', [p2, s2]);
  }
};
/** 平行四辺形の性質と、平行四辺形になるための5つの条件 */
export const PARA: Pack = { rules: [fromPara, toPara], tell: { easy: ['平行四辺形の性質'] } };
{
  const use = (r: string, word: string, label: string, ng: string[], reply1: string, rule: string, warn: string): void =>
    defineRule(r, {
      word: `平行四辺形の${word}`,
      src: '平行四辺形',
      label,
      desc: (p, m) => `四角形 $${m.from[0].a}$ は${m.from[0].n}だから、$${factMx(p.d, m.f)}$ と言える`,
      ng,
      reply: reply1,
      why: (_w, _m, now) => ({ title: 'なぜ、そう言えるの？', rule, blocks: [{ fig: now }], warn }),
    });
  use('pdef', '向かい合う辺は平行', '平行を使う', ['pside', 'given', 'look'], '平行かどうかの話かな？ 長さの話かな？', '**向かい合う2組の辺が平行な四角形** を、平行四辺形という。これは、言葉の約束（定義）。', '「平行」と「長さが等しい」は、べつのこと。どちらを使ったのかを書く。');
  use('pside', '向かい合う辺は等しい', '向かい合う辺', ['pdef', 'pdia', 'look'], '等しいと言いたいのは、向かい合う辺かな？', '半回転させると、平行四辺形は **自分にぴったり重なる**。向かい合う辺どうしが重なるので、長さは等しい。', '等しいのは **向かい合う** 辺。となり合う辺は、等しいとはかぎらない。');
  use('pang', '向かい合う角は等しい', '向かい合う角', ['alt', 'pside', 'look'], '等しいと言いたいのは、向かい合う角かな？', '半回転させると、平行四辺形は **自分にぴったり重なる**。向かい合う角どうしが重なるので、大きさは等しい。', '等しいのは **向かい合う** 角。となり合う角は、合わせて $180°$。');
  use('pdia', '対角線は、それぞれの中点で交わる', '対角線のまん中', ['pside', 'given', 'look'], '対角線が交わる点で分けた、2つの長さの話かな？', '交わる点を中心に半回転させると、**自分にぴったり重なる**。だから、交わる点は、どちらの対角線のまん中でもある。', '2本の対角線の長さが等しい、とは言っていない。1本ずつが、まん中で分けられるということ。');
  const to = (r: string, word: string): void =>
    defineRule(r, {
      word,
      label: '平行四辺形と言う',
      desc: () => `平行四辺形になるための条件「${word}」に当てはまる`,
      ng: ['tops', 'top1', 'topm', 'topa', 'topp'].filter((x) => x !== r).slice(0, 2).concat('look'),
      reply: 'それを言うための材料は、そろっているかな？ 番号のついた式を見なおそう',
      plan: (want, need) => `${want}と言うには、5つの条件のどれかがあればよい。ここでは、${need} を示す`,
      why: (_w, _m, now) => ({
        title: '平行四辺形になるための条件は？',
        rule: '5つのうち、**どれか1つ** に当てはまれば、平行四辺形と言える。',
        blocks: [
          { fig: now },
          { lines: ['2組の向かい合う辺がそれぞれ平行', '2組の向かい合う辺がそれぞれ等しい', '2組の向かい合う角がそれぞれ等しい', '対角線がそれぞれの中点で交わる', '1組の向かい合う辺が平行でその長さが等しい'].map((x, i): Line => say(`${i + 1}．${x}`)) },
        ],
        warn: '5つめは、**同じ1組の辺** が、平行で、長さも等しいこと。べつの組の話をまぜると、平行四辺形とはかぎらない。',
      }),
    });
  to('topp', '2組の向かい合う辺がそれぞれ平行');
  to('tops', '2組の向かい合う辺がそれぞれ等しい');
  to('topa', '2組の向かい合う角がそれぞれ等しい');
  to('topm', '対角線がそれぞれの中点で交わる');
  to('top1', '1組の向かい合う辺が平行でその長さが等しい');
}

/* ---- 相似 ---- */
const simMemo = new WeakMap<Dia, [string, string][]>();
/** 相似に見える三角形の組（合同なものは除く） */
function simPairs(d: Dia): [string, string][] {
  const old = simMemo.get(d);
  if (old) return old;
  const out: [string, string][] = [];
  eachPair(
    d,
    (a, b) => factErr(d, simT(a, b)) < 1e-6 && factErr(d, congT(a, b)) > 1e-6,
    (a, b) => out.push([a, b]),
  );
  simMemo.set(d, out);
  return out;
}
/** 12 と 4 → '3:1'（小数があってもよい） */
export function simplest(a: number, b: number): string {
  let [x, y] = [a, b];
  for (let i = 0; i < 6 && !(Number.isInteger(x) && Number.isInteger(y)); i++) [x, y] = [+(x * 10).toFixed(6), +(y * 10).toFixed(6)];
  const g = (m: number, n: number): number => (n ? g(n, m % n) : m);
  const k = g(x, y) || 1;
  return `${x / k}:${y / k}`;
}
const similar: Rule = ({ d, know, all, say: tell }) => {
  /* x や x+2 と書いた長さは、まだ分からないので、比をつくるのには使わない */
  const size = new Map(all('len').filter((g) => g.v !== undefined).map((g) => [d.segKey(g.a), g] as const));
  const rate = (s: Fact): Fact | undefined => all('rate').find((g) => factKey(d, g) === factKey(d, { ...s, k: 'rate' }));
  for (const [a, b] of simPairs(d)) {
    const S = sidesOf(a, b),
      A = anglesOf(a, b);
    for (const s of S) {
      const x = size.get(d.segKey(s.a)),
        y = size.get(d.segKey(s.b!));
      if (x && y) tell({ k: 'rate', a: s.a, b: s.b, c: String(x.v), d: String(y.v), v: x.v! / y.v!, n: simplest(x.v!, y.v!) }, { r: 'rate', t: '仮定の長さから、', from: [], mute: [x, y], w: 0.5 });
    }
    const R = S.map(rate);
    const put = (cond: string, from: Fact[]): void => tell(simT(a, b), { r: 'sim', cond, t: `{*}、${COND[cond]}から、`, from, w: 1 });
    for (const i of [0, 1, 2]) {
      const h = (i + 2) % 3,
        j = (i + 1) % 3;
      if (!know(A[i])) continue;
      if (know(A[j])) put('aa', [A[i], A[j]]);
      if (R[h] && R[i]) put('rar', [...[R[h]!, R[i]!].sort((x, y) => (d.segName(x.a) < d.segName(y.a) ? -1 : 1)), A[i]]);
      const q = ratioF(S[h].a, S[h].b!, S[i].a, S[i].b!);
      if (know(q)) put('rar', [q, A[i]]);
    }
    if (R[0] && R[1] && R[2]) put('rrr', [R[0], R[1], R[2]]);
  }
};
/** 相似な2つの三角形の、対応する辺の比の式（3つ） */
function ratiosOf(a: string, b: string): Fact[] {
  const S = sidesOf(a, b);
  return [[0, 1], [1, 2], [2, 0]].map(([i, j]) => ratioF(S[i].a, S[i].b!, S[j].a, S[j].b!));
}
/** 相似な図形の、対応する辺の比・対応する角 */
const similarParts: Rule = ({ all, say: tell }) => {
  for (const g of all('sim')) {
    for (const f of ratiosOf(g.a, g.b!)) tell(f, { r: 'cpr', t: '相似な図形の対応する辺の比は等しいから、', from: [g] });
    for (const f of anglesOf(g.a, g.b!)) tell(f, { r: 'csa', t: '相似な図形の対応する角は等しいから、', from: [g] });
  }
};
/** 比の式 → かけ算の形（外側の積＝内側の積） */
const product: Rule = ({ all, say: tell }) => {
  for (const g of all('ratio')) tell(prodF(g.a, g.d!, g.b!, g.c!), { r: 'prod', t: '{0}、外側の積と内側の積は等しいから、', from: [g] });
};
/** 相似条件と、相似な図形の対応する辺の比・角 */
export const SIM: Pack = { rules: [similar, similarParts, product] };
{
  const grow = (d: Dia, m: Move, F: ProofFig | undefined, note: string): Why['blocks'] => {
    if (!F) return [{ text: note }];
    const [a, b] = [m.f.a, m.f.b!],
      l: Look = { alt: altOf(d, `△${a} と △${b} をならべた図`, []), marks: m.from.map((f): Mark => ({ f, role: 'given' })) };
    return [{ play: [F.apart(a, b, l), F.join(a, b, l)(0.45), F.joined(a, b, { ...l, alt: `△${b} の大きさを変えて、△${a} に重ねたところ` })], note }];
  };
  const both = (p: Proof, m: Move): string => m.from.map((f) => noOf(p, f)).sort((x, y) => x - y).map(circled).join('・');
  defineCond('aa', {
    text: '2組の角がそれぞれ等しい',
    of: 'sim',
    desc: (p, m) => `${both(p, m)} は、どちらも角。角が2組そろえば、相似と言える`,
    ng: [
      ['2組の辺の比とその間の角がそれぞれ等しい', '等しいと分かったのは、角かな、辺の比かな？'],
      ['1組の辺とその両端の角がそれぞれ等しい', 'それは、合同条件だよ。いまは、大きさがちがう三角形だね'],
      ['3組の角がそれぞれ等しい', '2組が等しければ、残りの1組も等しいと決まるよ。言うのは2組でよいね'],
    ],
    why: (d, m, F) => ({
      title: 'なぜ、角2つだけで相似と言えるの？',
      rule: '三角形の内角の和は $180°$。2つの角が同じなら **残りの角も同じ** で、形が決まる。',
      blocks: grow(d, m, F, '大きさをそろえると、ぴったり重なる'),
      warn: '角だけでは、大きさは決まらない。だから「合同」ではなく「相似」。',
    }),
  });
  defineCond('rar', {
    text: '2組の辺の比とその間の角がそれぞれ等しい',
    of: 'sim',
    desc: () => '辺の比が2組そろって、角は、その2つの辺に **はさまれた角**。だから、相似と言える',
    ng: [
      ['2組の角がそれぞれ等しい', '等しいと分かった角は、いくつかな？'],
      ['2組の辺とその間の角がそれぞれ等しい', 'それは、合同条件だよ。いま等しいのは、辺の長さではなく、辺の **比** だね'],
      ['3組の辺の比がすべて等しい', '比が分かっている辺は、何組かな？'],
    ],
    why: (d, m, F) => ({
      title: 'なぜ、この3つで相似と言えるの？',
      rule: '2つの辺を **同じ倍率** でのばすと、その間の角が同じなら、残りの辺も同じ倍率になる。',
      blocks: grow(d, m, F, '同じ倍率で大きくすると、ぴったり重なる'),
      warn: '角は、比が等しい2つの辺の **間の角**。間にない角だと、相似とはかぎらない。',
    }),
  });
  defineCond('rrr', {
    text: '3組の辺の比がすべて等しい',
    of: 'sim',
    desc: () => '3組の辺が、どれも同じ比。だから、相似と言える',
    ng: [
      ['2組の辺の比とその間の角がそれぞれ等しい', '角が等しいことは、使っているかな？'],
      ['3組の辺がそれぞれ等しい', 'それは、合同条件だよ。いま等しいのは、辺の長さではなく、辺の **比** だね'],
      ['2組の角がそれぞれ等しい', '等しいと分かったのは、角かな、辺の比かな？'],
    ],
    why: (d, m, F) => ({
      title: 'なぜ、この3つで相似と言えるの？',
      rule: '3つの辺を **同じ倍率** でのばすと、もとの三角形とぴったり重なる。',
      blocks: grow(d, m, F, '同じ倍率で大きくすると、ぴったり重なる'),
      warn: '長い辺どうし、短い辺どうしを組にして、比をくらべる。',
    }),
  });
}
defineRule('rate', { word: '長さから求めた比', src: '仮定の長さ', label: '辺の比を求める', desc: () => '対応しそうな辺どうしで比をつくって、いちばん簡単な整数の比にする', ng: ['given', 'look'], why: (_w, _m, now) => ({ title: 'どの辺どうしをくらべるの？', rule: '長い辺どうし、短い辺どうしというように、**対応しそうな辺** を組にする。', blocks: [{ fig: now }], warn: '比の順は、いつも「1つめの三角形：2つめの三角形」にそろえる。' }) });
defineRule('cpr', {
  word: '相似な図形の対応する辺の比は等しい',
  label: '辺の比を言う',
  desc: (_p, m) => `$${m.f.a}$ と $${m.f.b}$、$${m.f.c}$ と $${m.f.d}$ が、対応する辺。その比は、どれも同じ`,
  ng: ['cps', 'given', 'look'],
  reply: '相似が言えたあとで使えるきまりだよ',
  why: (_w, _m, now) => ({ title: 'なぜ、比が等しいの？', rule: '相似な図形は、**同じ倍率** で大きくした（小さくした）形。どの辺も、同じ倍率でのびている。', blocks: [{ fig: now }], warn: '対応する辺どうしで比をつくる。相似の式の、文字の順を見るとまちがえにくい。' }),
});
defineRule('csa', {
  word: '相似な図形の対応する角は等しい',
  label: '対応する角を言う',
  desc: (p, m) => `形が同じだから、対応する角 $${p.d.angName(m.f.a)}$ と $${p.d.angName(m.f.b!)}$ は等しい`,
  ng: ['cpr', 'given', 'look'],
  reply: '相似が言えたあとで使えるきまりだよ',
  why: (_w, _m, now) => ({ title: 'なぜ、角は等しいの？', rule: '大きくしても小さくしても、**形は変わらない**。角の大きさは、同じまま。', blocks: [{ fig: now }], warn: '相似で変わるのは、辺の長さ。角の大きさは変わらない。' }),
});
defineRule('prod', {
  word: '比の外側の積と内側の積は等しい',
  label: 'かけ算の式にする',
  desc: () => '比の式の、外側の2つをかけたものと、内側の2つをかけたものは等しい',
  ng: ['cpr', 'given', 'look'],
  reply: '比の式から、かけ算の式をつくるきまりだよ',
  why: (_w, m, now) => ({ title: 'なぜ、かけ算の式になるの？', rule: '$a:b=c:d$ のとき、$a×d=b×c$。**外側どうし・内側どうし** をかけると、同じになる。', blocks: [{ fig: now }, { lines: [left(m.math)] }], warn: '外側は、いちばん左といちばん右。内側は、「＝」の両どなり。' }),
});

/* ---- 円 ---- */
const onCircle: Rule = ({ d, say: tell }) => {
  for (const c of d.src.circles ?? []) {
    const on = names(c.on),
      o = c.o;
    const R = o ? on.filter((p) => d.drawn(o, p)) : [];
    for (let i = 0; i < R.length; i++) for (let j = i + 1; j < R.length; j++) tell(eqS(o + R[i], o + R[j]), { r: 'rad', t: '円の半径だから、', from: [], w: 0.8 });
    for (let i = 0; i < on.length; i++)
      for (let j = i + 1; j < on.length; j++) {
        const [A, B] = [on[i], on[j]].sort();
        const see = on.filter((p) => p !== A && p !== B && d.drawn(p, A) && d.drawn(p, B));
        const side = (p: string): number => Math.sign(cross(sub(d.P[B], d.P[A]), sub(d.P[p], d.P[A])));
        for (const p of see) for (const q of see) if (p < q && side(p) === side(q)) tell(eqA(A + p + B, A + q + B), { r: 'insc', t: `$⌒{${A + B}}$ に対する円周角は等しいから、`, from: [] });
        if (o && d.lineOf(A, B)?.includes(o)) for (const p of see) tell(degA(A + p + B, 90), { r: 'dia', t: '半円の弧に対する円周角は $90°$ だから、', from: [] });
      }
  }
};
/** 円の半径・同じ弧に対する円周角・半円の弧に対する円周角（Diagram の circles に、円の上の点を書いておく） */
export const CIRCLE: Pack = { rules: [onCircle], tell: { easy: ['半径', '円周角'] } };
defineRule('rad', { word: '円の半径だから', src: '半径', label: '半径を使う', desc: () => '同じ円の半径は、どれも同じ長さ', ng: ['given', 'comS', 'look'], reply: '円の中心から、円の上の点までの線かな？', why: (_w, _m, now) => ({ title: 'なぜ、半径は等しいの？', rule: '円は、中心から **同じきょり** にある点の集まり。だから、半径はどれも同じ長さ。', blocks: [{ fig: now }], warn: '中心を通っていても、円の上の点まで行っていない線は、半径ではない。' }) });
defineRule('insc', { word: '同じ弧に対する円周角は等しい', src: '円周角', label: '円周角を使う', desc: (_p, m) => `どちらも $⌒{${[names(m.f.a)[0], names(m.f.a)[2]].join('')}}$ に対する円周角。頂点が円の上のどこにあっても、大きさは同じ`, ng: ['vert', 'given', 'look'], reply: '2つの角が、同じ弧を見こんでいるかな？', why: (_w, _m, now) => ({ title: 'なぜ、円周角は等しいの？', rule: '円周角は、同じ弧に対する **中心角の半分**。中心角は1つだから、円周角もみんな同じ。', blocks: [{ fig: now }], warn: '**同じ弧** に対する角だけ。どの弧に対する円周角なのかを、かならず書く。' }) });
defineRule('dia', { word: '半円の弧に対する円周角は $90°$', src: '直径', label: '直径を使う', desc: () => '直径の両はしと、円の上の点を結ぶと、いつも直角になる', ng: ['insc', 'given', 'look'], reply: 'その角の向かいにある線は、直径かな？', why: (_w, _m, now) => ({ title: 'なぜ、直角になるの？', rule: '円周角は中心角の半分。直径なら中心角は $180°$ だから、**その半分** の $90°$。', blocks: [{ fig: now }], warn: '直径（中心を通る弦）のときだけ。中心を通っているかを、たしかめよう。' }) });
