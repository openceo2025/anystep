/* 多項式の計算の「なぜ？」。どれも、その問題の数で説明する。画面には依存しない。 */
import { Q, Q1, qabs, qadd, qeq, qmul, type Rat } from '../../core/rational.ts';
import type { Scene } from '../../figure/scene.ts';
import { coefSum, expandOne, listTerms, plainMx, sumLike, term1, termMx, type Group, type Term } from '../../kit/algebra.ts';
import { why, tsu } from '../../kit/build.ts';
import { calc, calc0 } from '../../kit/line.ts';
import type { Why, WhyBlock } from '../../kit/theme.ts';
import { evalQ } from '../../math/ast.ts';
import { parseE } from '../../math/ast.ts';
import { plain } from '../../math/m.ts';
import { nMx, pMx } from '../../math/num.ts';
import { monoDeg, monoKey, monoMx } from '../../math/poly.ts';
import { nodesOf } from '../../kit/vals.ts';
import { SIZES, Stage, TooWide, NoFig, tilesFig, type Zone } from './tiles.ts';

export const AZ = 'abcdefghijklmnopqrstuvwxyzπ';
/** 記法の式の値 */
export const valOf = (s: string, env: Record<string, Rat>): Rat => evalQ(parseE(nodesOf(s), { what: '', vars: AZ }), env);

const letters = (ts: readonly Term[]): string[] => [...new Set(ts.flatMap((t) => Object.keys(t.m)))].sort();
/** タイルの図を作る。できなければ、その部分を省く */
function films(vars: readonly string[], f: (st: Stage) => { zs: Zone[]; alt: string }[], note: string): WhyBlock[] {
  for (const s of SIZES) {
    try {
      const st = new Stage(s, vars);
      const play: Scene[] = f(st).map((x) => st.show(x.zs, x.alt).fig!);
      st.finish();
      return play.length > 1 ? [{ play, note }] : [{ fig: play[0], note }];
    } catch (e) {
      if (e instanceof TooWide) continue;
      if (e instanceof NoFig) break;
      throw e;
    }
  }
  return [];
}

/** 項をならべかえてよいわけ */
export function whyGather(ts: readonly Term[], g: readonly Term[]): Why {
  const neg = g.find((t, i) => t.c.n < 0 && i > 0 && ts[i]?.id !== t.id) ?? ts.find((t) => t.c.n < 0);
  return why('項をならべかえてもいいの？', '多項式は、**項のたし算**。たし算は、順番を変えても答えが同じ。', [
    { lines: [calc0(plainMx(ts)), calc(plainMx(g))], note: neg ? `$${termMx(neg)}$ は「$${termMx(neg)}$ をたす」と見て、$-$ ごと動かす` : '前の符号も、項といっしょに動かす' },
    { text: '$5-3$ は $5+(-3)$ のこと。だから $-3+5$ とならべかえても、同じ $2$ になるよ。' },
  ], '符号は、うしろの項の持ちもの。置いていかないようにしよう。');
}

/** x と x² は、なぜまとめられないの？ */
export function whySquare(x: string): Why {
  const a = term1(1, { [x]: 2 }),
    b = term1(1, { [x]: 1 });
  return why(`なぜ、${x}² と ${x} はまとめられないの？`, `同類項は、**文字も指数も同じ**項のこと。$${x}^2$ と $${x}$ は指数がちがうので、同類項ではない。`, [
    { fig: tilesFig([a, b], [x], `1辺が ${x} の正方形と、細長い ${x} の棒`), note: `$${x}^2$ は1辺が $${x}$ の正方形。$${x}$ は細い棒。形がちがうから、まとめて数えられない` },
    { text: `$${x}=3$ なら、$${x}^2$ は $9$、$${x}$ は $3$。1つ分の大きさもちがうね。` },
  ], `$${x}^2+${x}$ は、$2${x}^2$ にも $${x}^3$ にもならない。`);
}

/** 係数だけを計算するわけ */
export function whyCoef(g: readonly Term[], others: readonly Term[]): Why {
  const l = monoMx(g[0].m),
    r = sumLike(g).ts[0],
    one = g.find((t) => qeq(qabs(t.c), Q1));
  if (!l) return why('数の項は、どう計算するの？', '文字の無い項（定数項）も、同類項どうし。ふつうの正負の数の計算をする。', [{ lines: [calc0(plainMx(g)), calc(termMx(r))] }]);
  const o = others.find((t) => monoDeg(t.m) && monoKey(t.m) !== monoKey(g[0].m));
  return why('なぜ、係数だけを計算するの？', `$${l}$ が**何個分あるか**を数えている。だから、計算するのは係数だけで、$${l}$ はそのまま。`, [
    { lines: [calc0(plainMx(g)), calc(coefSum(g)), ...(coefSum(g) === termMx(r) ? [] : [calc(r.c.n === 0 ? '0' : termMx(r))])], note: one ? `$${termMx(one)}$ の係数は $${nMx(one.c)}$。1 を書かないだけで、ちゃんとある` : `$${l}$ を1つのまとまりと見る` },
    ...(o ? [{ text: `$${l}$ と $${monoMx(o.m)}$ は、${monoKey(o.m).replace(/[0-9]/g, '') === monoKey(g[0].m).replace(/[0-9]/g, '') ? '指数' : '文字'}がちがう。べつべつに数えよう。` }] : []),
  ], `$${l}$ どうしをたしても、$${l}$ の指数はふえない。`);
}

/** これ以上まとめられないわけ */
export function whyStop(ts: readonly Term[]): Why {
  const [a, b] = ts,
    x = monoMx(a.m),
    y = monoMx(b.m);
  if (Object.keys(a.m).join() === Object.keys(b.m).join() && x && y) return whySquare(Object.keys(a.m)[0]);
  const vars = letters([a, b]),
    env = Object.fromEntries(vars.map((v, i) => [v, Q(i + 2)]));
  const c = qadd(a.c, b.c),
    wrong = `${nMx(c)}${x}${y}`,
    s = plainMx([a, b]);
  const v1 = valOf(s, env),
    v2 = valOf(wrong, env);
  return why(y ? `なぜ、${plain(x)} と ${plain(y)} はまとめられないの？` : `なぜ、${plain(x)} と数はまとめられないの？`, '文字の部分がちがう項は、**種類がちがうもの**。1つの項にはできない。', [
    ...films(vars, (st) => [{ zs: [{ id: 'z', rows: [[st.blk(a), st.blk(b)]] }], alt: `${plain(s)} のタイル。形がちがう` }], '形がちがうタイルは、まとめて「何個」と数えられない'),
    ...(qeq(v1, v2) ? [] : [{ text: `${vars.map((v) => `$${v}=${nMx(env[v])}$`).join('、')} を入れると、$${s}$ は $${nMx(v1)}$。$${wrong}$ だと $${nMx(v2)}$ になって、ちがう式だと分かるよ。` }]),
  ], `$${wrong}$ とまとめないように。`);
}

const h = (g: Group): string => nMx(g.c, !!g.dec);
const par = (t: Term): string => (t.c.n < 0 ? `(${termMx(t)})` : termMx(t));
/** かっこの前の数を、なぜ全部にかけるの？ */
export function whyDist(g: Group): Why {
  const out = expandOne(g),
    vars = letters(g.ts),
    k = Math.abs(g.c.n),
    neg = g.c.n < 0,
    m = g.c.d !== 1 || neg ? `(${h(g)})` : h(g);
  const wrong = plainMx([out[0], ...g.ts.slice(1).map((t) => ({ ...t, id: `${t.id}q` }))]);
  const pic =
    g.c.d === 1 && k > 1 && k <= 6 && !g.dec
      ? films(
          vars,
          (st) => {
            const one = g.ts.map((t) => st.blk(t, true)),
              rows = Array.from({ length: k }, (_, i) => (i ? one.map((b) => ({ ...b, id: `${b.id}r${i}`, ts: st.copy(b.ts) })) : one));
            return [
              { zs: [{ id: 'z', rows: [one], frame: true }], alt: `${plain(plainMx(g.ts))} のタイル` },
              { zs: [{ id: 'z', rows, frame: true, feet: g.ts.map((t) => termMx({ ...t, c: qmul(t.c, Q(k)) })) }], alt: `同じ行が ${k} つならんだタイル` },
            ];
          },
          `$${plainMx(g.ts)}$ が ${k} つ分。どの項も ${k} つ分になる${neg ? '。前が $-$ なら、さらに符号が変わる' : ''}`,
        )
      : [];
  return why('なぜ、全部の項にかけるの？', `かっこは**ひとまとまり**。$${h(g)}$ は、中の${g.ts.map((t) => ` $${termMx(t)}$ `).join('にも')}にもかかる（分配法則）。`, [
    ...pic,
    { lines: [calc0(plainMx([g])), calc(g.ts.map((t) => `#e{${m}}×${par(t)}`).join('+')), calc(plainMx(out))] },
  ], `$${wrong}$ は、うしろの項にかけ忘れたまちがい。`);
}
/** かっこの前の − */
export function whyMinus(g: Group): Why {
  const out = expandOne(g),
    vars = letters(g.ts);
  return why('なぜ、中の符号が全部変わるの？', 'かっこの前の $-$ は、「**中のもの全部をひく**」という意味。だから、どの項の符号も変わる。', [
    ...films(
      vars,
      (st) => {
        const a = g.ts.map((t) => st.blk(t));
        return [
          { zs: [{ id: 'z', rows: [a], frame: true, head: '-' }], alt: `かっこの前に − がついたタイル` },
          { zs: [{ id: 'z', rows: [a.map((b, i) => ({ ...b, label: termMx(out[i]), ts: Stage.turn(b.ts) }))] }], alt: '全部うら返したタイル' },
        ];
      },
      '$-$ がつくと、かっこの中のタイルが**全部**うら返る',
    ),
    { lines: [calc0('10-(3+2)=10-5=5'), calc0('10-3-2=5')], note: '数で考えても、2つともひかないと 5 にならない（$10-3+2$ は 9）' },
  ], 'うしろの項の符号を変え忘れるまちがいが、いちばん多い。');
}
export const whyPlus = (g: Group, lead: boolean = false): Why =>
  lead
    ? why('前に何も無いかっこは、どうするの？', 'いちばん前では、$+$ をはぶいて書いている。「中のものを全部たす」だけなので、**符号は変わらない**。', [
        { lines: [calc0(plainMx([{ ...g, c: Q1 }])), calc(plainMx(g.ts))] },
        { lines: [calc0('(3-2)+10=1+10=11'), calc0('3-2+10=11')], note: '数で考えても、かっこがあっても無くても同じ' },
      ], 'かっこの前が $-$ のときは、中の符号が全部変わる。かならず、かっこの前を見てからはずそう。')
    : why('＋ のかっこは、そのままはずせるの？', 'かっこの前が $+$ のときは「中のものを全部たす」だけ。**符号は変わらない**。', [
        { lines: [calc0(`${plainMx([{ ...g, c: Q1 }]).replace(/^\(/, '+(')}`), calc(plainMx(g.ts).replace(/^(?!-)/, '+'))] },
        { lines: calc0('10+(3-2)=10+3-2=11'), note: '数で考えても同じ' },
      ]);

/** なぜ、全部の項をわるの？ */
export function whyShare(ts: readonly Term[], d: number): Why {
  const r = ts.map((t) => ({ ...t, c: qmul(t.c, Q(1, d)) }));
  const wrong = plainMx([r[0], ...ts.slice(1).map((t) => ({ ...t, id: `${t.id}q` }))]);
  const pic =
    d <= 6 && ts.every((t) => t.c.n % d === 0)
      ? films(
          letters(ts),
          (st) => {
            const all = ts.map((t) => ({ t, a: st.tiles(t), q: Math.abs(t.c.n) / d }));
            const rows = Array.from({ length: d }, (_, i) => all.map(({ t, a, q }) => ({ id: `${t.id}r${i}`, ts: a.slice(i * q, (i + 1) * q), per: Math.max(1, q) })));
            return [
              { zs: [{ id: 'z', rows, frame: true, feet: ts.map((t) => termMx(t)) }], alt: `${plain(plainMx(ts))} を ${d} つの行に分けたタイル` },
              { zs: [{ id: 'z', rows, feet: r.map((t) => termMx(t)), dim: Array.from({ length: d - 1 }, (_, i) => i + 1) }], alt: '1行だけを残したタイル' },
            ];
          },
          `${tsu(d)}に分けた1つ分。どの種類のタイルも、$[1/${d}]$ になる`,
        )
      : [];
  return why('なぜ、全部の項をわるの？', `$${plainMx(ts)}$ の**全体**を${tsu(d)}に分ける。だから、どの項も $${d}$ でわる。`, [...pic, { lines: [calc0(`(${plainMx(ts)})÷${d}`), calc(ts.map((t, i) => `${t.c.n < 0 ? '-' : i ? '+' : ''}[${termMx({ ...t, c: qabs(t.c) })}/${d}]`).join('')), calc(plainMx(r))] }], `$${wrong}$ は、うしろの項をわり忘れたまちがい。`);
}
/** 分数でわる */
export const whyInvNum = (d: Rat): Why =>
  why('なぜ、逆数をかけるの？', `$${pMx(d)}$ でわることは、その逆数 $${pMx(Q(d.d * Math.sign(d.n), Math.abs(d.n)))}$ をかけることと同じ。`, [
    { lines: [calc0('6÷[2/3]=9'), calc0('6×[3/2]=9')], note: '6 の中に $[2/3]$ は 9 こある。逆数をかけても 9' },
    { lines: calc0(`${nMx(d)}×${pMx(Q(d.d * Math.sign(d.n), Math.abs(d.n)))}=1`), note: 'かけて 1 になる数どうしが、逆数' },
  ], '分母と分子を入れかえるだけ。符号は変わらない。');
/** 内側のかっこから */
export const whyInner = (): Why =>
  why('なぜ、内側のかっこから？', '外のかっこの中は「1つの式」。先に**中を簡単にしておく**と、外をはずすときに符号をまちがえにくい。', [
    { lines: [calc0('10-(7-(3-1))'), calc('10-(7-2)'), calc('10-5=5')], note: '数の計算でも、内側から順に計算する' },
  ], '1回に、はずすかっこは1つだけにしよう。');
/** かけ算・わり算が先 */
export const whyMulFirst = (from: string, to: string): Why =>
  why('なぜ、かけ算・わり算が先なの？', '計算の順番は、文字の式でも同じ。**× と ÷ を先に**計算して、1つの項にしておく。', [{ lines: [calc0('2+3×4=2+12')], note: '数の計算でも、かけ算が先' }, { lines: calc0(`${from}=${to}`), note: 'この部分が、1つの項になる' }]);
/** なぜ、代入の前に簡単にするの？ */
export function whySimple(src: string, res: string | null): Why {
  const count = (s: string): number => (s.match(/[a-z]/g) ?? []).length;
  return why('なぜ、代入の前に簡単にするの？', '式を簡単にしても、**値は変わらない**。先に簡単にすると、代入する回数がへって、まちがいにくい。', [
    { text: res && res !== src ? `もとの式には文字が ${count(src)} か所、簡単にした $${res}$ には ${count(res)} か所。入れる回数がへったね。` : `$${src}$ には、文字が ${count(src)} か所もある。このまま代入すると、${count(src)} 回も数を入れることになる。` },
    { lines: [calc0('5×7-3×7=14'), calc0('(5-3)×7=14')], note: '$5x-3x$ に $x=7$ を入れるのと、$2x$ に入れるのは同じ。うしろのほうが、らく' },
  ], 'いきなり代入すると、負の数の計算が何回も出てきて、まちがえやすい。');
}
/** 負の数の代入 */
export const whyParen = (v: string, x: Rat, sample: string): Why =>
  why('なぜ、かっこをつけて代入するの？', '文字は「1つのまとまり」。負の数や分数を入れるときは、**かっこをつけて**まとまりのまま入れる。', [
    { lines: [calc0(`${v}=${nMx(x)}`), calc0(sample)], note: '数と文字のあいだの、かくれた × も書く' },
    { lines: [calc0('(-3)^2=9'), calc0('-3^2=-9')], note: 'かっこが無いと、2乗するときに符号がちがってしまう' },
  ], '$3×-2$ のように、記号を2つ続けて書かない。');
export { listTerms };
