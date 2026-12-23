/* 「2つとり出す」問題の、共通の数え方。玉・くじ・カード・係えらびは、どれもこの形になる。
 *
 *   same 同時に2つ（順番を区別しない） ／ keep 1つずつ、もどさない ／ back 1つずつ、もどす
 * 同時のときは、5つまでは樹形図、6つからは表。順番があるときは、いつも表で数える。 */
import { why, type Builder } from '../../kit/build.ts';
import { ctr, type Line } from '../../kit/line.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import type { Scene } from '../../figure/scene.ts';
import { gridFig, treeFig, type GridDef, type Look, type TN } from './figs.ts';
import { cntLine, askN, pEq, range, S, sumLine } from './base.ts';

export type Mode = 'same' | 'keep' | 'back';
export interface PairU {
  items: Look[];
  mode: Mode;
  hit: (i: number, j: number) => boolean;
  /** ますや枝の先に書くもの（和など） */
  val?: (i: number, j: number) => string;
  /** 1つめ・2つめの名前（表の見出し。3字まで） */
  rn: string;
  cn: string;
  /** 数えるものの名前（玉・カード・人） */
  it: string;
  /** 読み上げ用の、問題の短い説明 */
  alt: string;
}
export const totOf = (u: PairU): number => {
  const n = u.items.length;
  return u.mode === 'back' ? n * n : u.mode === 'keep' ? n * (n - 1) : (n * (n - 1)) / 2;
};
export const useTree = (u: PairU): boolean => u.mode === 'same' && u.items.length <= 5;
const cellOk = (u: PairU, i: number, j: number): boolean => (u.mode === 'back' ? true : u.mode === 'keep' ? i !== j : i < j);
export const hitsOf = (u: PairU): [number, number][] => u.items.flatMap((_, i) => u.items.flatMap((_b, j): [number, number][] => (cellOk(u, i, j) && u.hit(i, j) ? [[i, j]] : [])));
const gridOf = (u: PairU): GridDef => ({ rows: u.items, cols: u.items, rn: `"${u.rn}"`, cn: `"${u.cn === '副委員長' ? '副' : u.cn}"`, val: u.val ?? (() => ''), hit: u.hit, off: (i, j) => (u.mode === 'back' ? null : i === j ? 'x' : u.mode === 'same' && i > j ? 'd' : null), alt: u.alt });
const rootsOf = (u: PairU): TN[] => u.items.slice(0, -1).map((L, i) => ({ L, to: u.items.slice(i + 1).map((M, k) => ({ L: M, hit: u.hit(i, i + 1 + k), ...(u.val ? { note: `"→ "${u.val(i, i + 1 + k)}` } : {}) })) }));
/** 図。r は見せる行（根）の数 */
export function pairFig(u: PairU, st: { r?: number; vals?: boolean; hits?: boolean; dup?: boolean; foot?: string } = {}): Scene {
  const foot = st.foot ? { foot: st.foot } : {};
  if (useTree(u)) return treeFig(rootsOf(u), { ...(st.r ? { r: st.r } : {}), notes: !!st.vals, hits: !!st.hits, ...foot }, { heads: [`"${u.rn || '1つめ'}"`, `"${u.cn || '2つめ'}"`], alt: `${u.alt}の樹形図${st.hits ? '。当てはまる枝に色がついている' : ''}` });
  const plainOff = (i: number, j: number): 'x' | null => (i === j ? 'x' : null);
  return gridFig({ ...gridOf(u), ...(u.mode === 'same' && !st.dup ? { off: plainOff } : {}) }, { ...(st.r ? { rows: st.r } : {}), vals: !!st.vals, hits: !!st.hits, dup: !!st.dup, ...foot });
}
/** 行（根）ごとに数えた式 */
export const rowsLine = (u: PairU, hs: readonly [number, number][] = hitsOf(u)): Line | null => sumLine(u.items.map((_, i) => hs.filter((h) => h[0] === i).length));

/** 順番を区別するか、しないか */
export function whyOrder(u: PairU): Why {
  const n = u.items.length,
    g = { ...u, hit: () => false };
  const all = n * (n - 1);
  const plainOff = (i: number, j: number): 'x' | null => (i === j ? 'x' : null);
  const grid = (dup: boolean): Scene => gridFig({ ...gridOf({ ...g, mode: 'same' }), rn: '"1つめ"', cn: '"2つめ"', ...(dup ? {} : { off: plainOff }) }, { dup, foot: dup ? `${all}÷2=${all / 2}"（通り）"` : `${n}×${n - 1}=${all}"（通り）"` });
  if (u.mode === 'same')
    return why(
      '順番は、区別しなくていいの？',
      '**同時に** えらぶ（役わりの差が無い）ときは、「1と2」も「2と1」も同じ組。1通りに数える。',
      [{ play: [grid(false), grid(true)], ms: 1000, note: 'ななめを境に、同じ組が2回ずつ出てくる。片方だけを数えるので、半分になる' }],
      '「1個ずつ順に」「委員長と副委員長」のように、**1つめと2つめがちがう** ときは、順番を区別する。',
    );
  const keep = u.mode === 'keep';
  return why(
    'なぜ、順番を区別するの？',
    `「${u.rn}」と「${u.cn}」は、ちがうことがら。だから、入れかわったものは **別の1通り** に数える。`,
    [{ fig: gridFig(gridOf(g), { foot: keep ? `${n}×${n - 1}=${all}"（通り）"` : `${n}×${n}=${n * n}"（通り）"` }), note: keep ? '同じものは2回えらべないので、ななめのますは無い' : 'もどすので、同じものをもう一度とることもある' }],
    keep ? '1つめをえらぶと、2つめのえらび方は1つへる。' : '「もどす」ときは、2つめも、はじめと同じ数だけある。',
  );
}
/** 全部の場合を数える手 */
export function growPairs(b: Builder, u: PairU, o: { goal: string; first: string; other: string }): void {
  const n = u.items.length,
    tot = totOf(u),
    U: PairU = { ...u, hit: () => false };
  const q: Quiz[] = askN(
    '全部で、何通り？',
    tot,
    u.mode === 'same'
      ? [
          [n * (n - 1), '順番だけがちがう組を、2回数えていないかな？'],
          [n * n, `同じ${u.it}は、2回えらべないよ`],
          [n, `それは、${u.it}の数だよ`],
        ]
      : u.mode === 'keep'
        ? [
            [n * n, '2つめは、1つへるよ'],
            [(n * (n - 1)) / 2, '順番がちがうものは、別に数えよう'],
            [2 * n - 1, 'たすのではなく、かけよう'],
          ]
        : [
            [n * (n - 1), 'もどすので、2つめも同じ数だけあるよ'],
            [2 * n, 'たすのではなく、かけよう'],
          ],
  );
  if (useTree(u)) {
    b.group({ label: '樹形図をかく', goal: o.goal, desc: `枝の先は #a{$${tot}$ 本}。全部で #a{$${tot}$ 通り}`, quiz: q });
    b.step([ctr(`${n - 1}"（通り）"`)], { label: '1つめを決める', desc: `${o.first}、${o.other}は $${n - 1}$ 通り`, fig: pairFig(U, { r: 1 }), fresh: true });
    b.step([ctr(`${range(n - 1).map((i) => n - 1 - i).join('+')}${n > 2 ? `=#a{${tot}}` : ''}"（通り）"`), pEq(null, S(tot))], { label: 'のこりの枝をかく', desc: 'もう出た組は、くり返して書かない。枝は1本ずつへっていく', fig: pairFig(U), why: whyOrder(u) });
    return;
  }
  const m = u.mode === 'back' ? n : n - 1;
  b.group({ label: '表をつくる', goal: o.goal, desc: u.mode === 'same' ? `同じ組を1回だけ数えると、全部で #a{$${tot}$ 通り}` : `表のます1つが1通り。全部で #a{$${tot}$ 通り}`, quiz: q });
  b.step([ctr(`${m}"（通り）"`)], { label: '1行だけ考える', desc: `${o.first}、${o.other}は $${m}$ 通り`, fig: pairFig(U, { r: 1 }), fresh: true });
  if (u.mode === 'same') {
    b.step([ctr(`${n}×${m}=${n * m}"（通り）"`)], { label: '全部の行を考える', desc: `どの行にも $${m}$ 通りずつ。同じ${u.it}は2回えらべないので、ななめは無い`, fig: pairFig(U) });
    b.step([ctr(`${n * m}÷2=#a{${tot}}"（通り）"`), pEq(null, S(tot))], { label: '同じ組をまとめる', desc: '順番だけがちがう組は、同じもの。片方だけを数える', fig: pairFig(U, { dup: true }), why: whyOrder(u) });
  } else b.step([ctr(`${n}×${m}=#a{${n * m}}"（通り）"`), pEq(null, S(tot))], { label: '全部の行を考える', desc: u.mode === 'back' ? `どの行にも $${n}$ 通りずつ。もどすので、同じ${u.it}が2回出ることもある` : `どの行にも $${m}$ 通りずつ。同じ${u.it}は2回えらべないので、ななめは無い`, fig: pairFig(U), why: whyOrder(u) });
}
/** 当てはまるものに色をつける手 */
export function hitPairs(b: Builder, u: PairU, o: { ev: string; quiz: Quiz[]; why?: Why; desc?: string; noteDesc?: string; lines?: Line[] }): number {
  const hs = hitsOf(u),
    hit = hs.length,
    tot = totOf(u),
    tr = useTree(u);
  b.group({ label: tr ? '当てはまる枝を数える' : '当てはまるますを数える', goal: `「${o.ev}」のは、何通りか数える`, desc: o.desc ?? `${o.ev}のは #b{$${hit}$ 通り}`, quiz: o.quiz });
  if (u.val) b.step([pEq(null, S(tot))], { label: tr ? '枝の先に書く' : 'ますに書く', desc: o.noteDesc ?? '', fig: pairFig(u, { vals: true, dup: true }) });
  const sl = o.lines ?? [rowsLine(u, hs)].filter((x): x is Line => !!x);
  b.step(sl.length ? sl : [cntLine(hit)], { label: '色をつけて数える', desc: hit ? `${o.ev}のは #b{$${hit}$ 通り}` : `${o.ev}場合は、1つもない`, fig: pairFig(u, { vals: !!u.val, hits: true, dup: true }), ...(o.why ? { why: o.why } : {}) });
  return hit;
}
