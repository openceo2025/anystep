/* 箱ひげ図STEP の解説（5）：3つの箱ひげ図から「○以上が、全体の半分以上」と言えるものをえらぶ。
 *
 * 「半分以上」は中央値、「約75%以上」「約25%以上」は第1・第3四分位数と、見る所が1つに決まる。
 * その値を、基準の線とくらべるだけで答えが出ることを、図の線で見せる。 */
import { type Scene } from '../../figure/scene.ts';
import { steps, why, type Ng } from '../../kit/build.ts';
import { say } from '../../kit/line.ts';
import type { KitSolution } from '../../kit/theme.ts';
import { columns, linkFig, wd, type Col } from './figs.ts';
import type { PWhich, SharePart } from './model.ts';
import { chooseVal2 } from './quart.ts';
import { whoOf } from './s-read.ts';
import { cmpQ, N5, NAME5, PEN5, T, U, V, X, type Ctx, type Dir, type Five } from './stat.ts';

/** 3つの名前（A組・B組・C組） */
export const abc = (c: Ctx): string[] => ['A', 'B', 'C'].map((x) => c.ab[0].replace('A', x));
const dirT = (d: Dir): string => (d === 'ge' ? '以上' : '以下');
/** その割合を言うのに見る値の番号。「以上で 75%」は第1四分位数、「以下で 75%」は第3四分位数 */
export const keyOf = (part: SharePart, dir: Dir): 1 | 2 | 3 => (part === 'half' ? 2 : (part === 'most') === (dir === 'ge') ? 1 : 3);
export const SHARE: Record<SharePart, string> = { half: '全体の半分以上', most: '全体の約 $75$%以上', some: '全体の約 $25$%以上' };
export const whichT = (p: PWhich): string => `${U(p.v, p.c)} ${dirT(p.dir)}の${whoOf(p.c)}が、${SHARE[p.part]}${p.c.c === '人' ? 'いる' : 'ある'}`;
const hit = (q: Five[number], p: PWhich): boolean => (p.dir === 'ge' ? cmpQ(q, p.v) >= 0 : cmpQ(q, p.v) <= 0);

export function solveWhich(p: PWhich): KitSolution {
  const b = steps(),
    { fs, v, dir, part, c } = p,
    ge = dir === 'ge',
    k = keyOf(part, dir),
    need = { half: 2, most: 3, some: 1 }[part],
    nm = abc(c),
    w = whoOf(c),
    iru = c.c === '人' ? 'いる' : 'ある';
  const win = [0, 1, 2].filter((i) => hit(fs[i][k], p)),
    names = (a: readonly number[]): string => (a.length ? a.map((i) => nm[i]).join('・') : 'どれも言えない');
  const alt = `たて向きの箱ひげ図が3つ（${c.t}）。${fs.map((f, i) => `${nm[i]}は ${f.map(X).join('、')}`).join('。')}`;
  /** line：基準の線、upto：何番目の図までくらべたか、now：いま見ている図 */
  const F = (o: { line?: boolean; upto?: number; now?: number; look?: boolean; end?: boolean } = {}): Scene =>
    columns(
      fs.map((f, i): Col => {
        const seen = (o.upto ?? -1) >= i,
          on = o.now === undefined ? !o.end || win.includes(i) : o.now === i;
        return { id: `m${i}`, name: nm[i], f, pen: 'a', o: on ? undefined : 0.45, hot: (o.look && on) || o.now === i ? (k === 2 ? 'med' : 'box') : undefined, note: seen ? `${T(f[k])}${wd(hit(f[k], p) ? ' ○' : ' ×')}` : undefined, notePen: PEN5[k] };
      }),
      `${alt}${o.line ? `。${X(v)} の所に点線` : ''}${o.end ? `。言えるのは${names(win)}` : ''}`,
      { noted: true, guides: o.line ? [{ v: V(v), pen: 'k', t: T(v) }] : [] },
    );
  /* 4つの部分のうち、見る値より大きい（小さい）ほうの部分 */
  const on = [0, 1, 2, 3].filter((i) => (ge ? i >= k : i < k)),
    pct = need * 25,
    side = ge ? '上' : '下';
  b.start(fs.map((f, i) => say(`${nm[i]}：${f.map((q) => `$${T(q)}$`).join('、')}`)), { label: '3つの箱ひげ図', desc: `「${whichT(p)}」と、図から言えるものをえらぶ`, goal: `「${SHARE[part]}」と言えるものを見つける`, fig: F() });
  b.add(say(`「${SHARE[part]}」 → ${N5(k)}を見る`), {
    label: '見る所を決める',
    goal: `「${SHARE[part]}」を調べるのに、どの値を見るかを決める`,
    desc: `${N5(k)}より${side}には、4つの部分のうち $${need}$つ、${part === 'half' ? '約半分' : `約 $${pct}$%`}が入っている`,
    fig: F({ look: true }),
    why: why(`なぜ、${NAME5[k]}を見るの？`, `箱ひげ図は、データを約 $25$%ずつに分けた図。${NAME5[k]}で切ると、${ge ? '大きい' : '小さい'}ほうに **約 $${pct}$%** が入る。`, [
      { fig: linkFig(fs[0], { n: 24, c: c.c, on, foot: `${wd('約')}${pct}'%'`, alt: `${nm[0]}の箱ひげ図と、24${c.c}を小さい順にならべた列。${NAME5[k]}より${ge ? '大きい' : '小さい'}ほうに色がついている` }) },
      { text: `$24$${c.c}で考えると、色のついた所は $${need * 6}$${c.c}。${NAME5[k]}が ${U(v, c)} ${dirT(dir)}なら、この $${need * 6}$${c.c}は、ぜんぶ ${U(v, c)} ${dirT(dir)}になる。` },
    ], '上の図は横向き。たて向きの図では、上へいくほど大きい。'),
    quiz: chooseVal2(`「${U(v, c)} ${dirT(dir)}が、${SHARE[part]}」を調べたい。どの値を見る？`, NAME5[k], [
      [NAME5[ge ? 4 : 0], 'それは、はしの1つだけの値。どのくらいの割合かは、わからないよ'],
      [NAME5[2], `中央値で切ると、約 $50$%ずつに分かれるよ`],
      [NAME5[4 - k], `「${dirT(dir)}」は図のどちらがわかな。そこに、4つの部分がいくつあるか数えよう`],
      [NAME5[1], `${NAME5[1]}より${side}に、4つの部分がいくつあるか数えよう`],
    ]),
  });
  b.add(say(`$${T(v)}$ の所に線をひく`), { label: '基準の線をひく', goal: 'くらべるための線を、図にかく', desc: `線より${side}が、${U(v, c)} ${dirT(dir)}の所`, fig: F({ line: true }) });
  const other = (j: number): number[] => [0, 1, 2].filter((i) => hit(fs[i][j], p));
  b.group({
    label: '線とくらべる',
    goal: `${NAME5[k]}が、線より${side}にあるかを調べる`,
    desc: `${N5(k)}が ${U(v, c)} ${dirT(dir)}なのは、${win.length ? names(win) : '1つも無い'}`,
    quiz: chooseVal2(`「${whichT(p)}」と言えるのは？`, names(win), [
      [names(other(ge ? 4 : 0)), `ひげの先がとどいていても、そこに${iru}のは1つだけかもしれないよ`],
      ...[1, 2, 3].filter((j) => j !== k).map((j): Ng => [names(other(j)), `見る所は、本当に${NAME5[j]}かな。4つの部分がいくつ分かを数えよう`]),
      [names([0, 1, 2].filter((i) => !win.includes(i))), `線より${side}にあるほうが、${dirT(dir)}だよ`],
      [names([0, 1, 2]), `${NAME5[k]}を、1つずつ線とくらべよう`],
    ]),
  });
  fs.forEach((f, i) => {
    const ok = hit(f[k], p);
    b.step(say(`${nm[i]}の${N5(k)} $${T(f[k])}$ … ${ok ? '言える' : '言えない'}`), {
      label: `${nm[i]}を調べる`,
      desc: `$${T(f[k])}$ は $${T(v)}$ ${ok ? (cmpQ(f[k], v) === 0 ? `と同じ。「${dirT(dir)}」は、その数もふくむので、言える` : `より${ge ? '大きい' : '小さい'}。だから、言える`) : `より${ge ? '小さい' : '大きい'}。だから、言えない`}`,
      fig: F({ line: true, upto: i, now: i }),
    });
  });
  const bad = [0, 1, 2].find((i) => !win.includes(i));
  b.add(say(`→ **${names(win)}**`), {
    label: '言えるものを決める',
    goal: '調べたことを、1つにまとめる',
    desc: win.length ? `${N5(k)}が ${U(v, c)} ${dirT(dir)}なので、「${whichT(p)}」と言える` : `3つとも、${N5(k)}が ${U(v, c)} ${dirT(dir)}ではない`,
    fig: F({ line: true, upto: 2, end: true }),
    why: why('最大値や最小値で決めてはだめなの？', `はしの値は、たった1つのデータ。「${SHARE[part]}」のような **割合** は、四分位数で考える。`, [
      { fig: F({ line: true, upto: 2 }) },
      { text: bad === undefined ? `3つとも、${NAME5[k]}が線より${side}にある。だから、どの図でも、約 $${pct}$%の${w}が ${U(v, c)} ${dirT(dir)}。` : `${nm[bad]}は、${NAME5[ge ? 4 : 0]}が $${T(fs[bad][ge ? 4 : 0])}$。${hit(fs[bad][ge ? 4 : 0], p) ? `線をこえているけれど、${NAME5[k]}は $${T(fs[bad][k])}$ で、とどいていない。だから、${SHARE[part]}とは言えない。` : 'はしの値も、線にとどいていない。'}` },
    ]),
  });
  /* 線の上（下）に、丸ごと入っている部分の数 */
  const whole = (f: Five): number => [0, 1, 2, 3].filter((i) => hit(f[ge ? i : i + 1], p)).length;
  return b.done({
    answer: win.length ? `**${names(win)}**（${NAME5[k]}が ${U(v, c)} ${dirT(dir)}）` : `**どれも言えない**（${NAME5[k]}が ${U(v, c)} ${dirT(dir)}のものが無い）`,
    check: `4つの部分を数える。線より${side}に丸ごと入るのは、${fs.map((f, i) => `${nm[i]}が $${whole(f)}$つ`).join('、')}。$${need}$つ以上あれば、「${SHARE[part]}」と言える。`,
    doneGoal: '図から言えるものがわかった',
  });
}
