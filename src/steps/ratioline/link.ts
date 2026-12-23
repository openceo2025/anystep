/* 連比（比をそろえる）：a:b:c・線分の上の2点・平行四辺形の中の線分・補助線を1本ひく図。
 *
 * どれも「比の数を、同じ大きさのめもりにそろえる」ことが中心。線分を帯にして、めもりの大きさがそろうようすを見せる。 */
import { UserError } from '../../core/step.ts';
import { lerpP, type P2 } from '../../figure/geom.ts';
import { dotp, poly, seg, txt, type El, type Scene } from '../../figure/scene.ts';
import { choose, steps, why, type Builder } from '../../kit/build.ts';
import { ctr, say } from '../../kit/line.ts';
import type { Quiz, Why } from '../../kit/theme.ts';
import { rOpt, vals, type Vals } from '../../kit/vals.ts';
import type { Pen } from '../../math/m.ts';
import { fI, gcd, lcm, opt, rRat, type Job, type Part } from './base.ts';
import { Desk, Pic, ghost, key, ring, sheet, type Fill, type Lab } from './fig.ts';
import { clamp } from './tri.ts';

export const G_LINK = '比をそろえる';
const red = (a: number, b: number): [number, number] => {
  const g = gcd(a, b) || 1;
  return [a / g, b / g];
};
const red3 = (v: number[]): number[] => {
  const g = v.reduce((x, y) => gcd(x, y)) || 1;
  return v.map((x) => x / g);
};
const join = (v: readonly (number | string)[]): string => v.join(':');
/** 「=1:2」。もう簡単な比のときは、同じ比を2回書かないように、何も出さない */
const toLow = (a: number, b: number): string => (red(a, b)[0] === a ? '' : `=${join(red(a, b))}`);
const PEN: Pen[] = ['a', 'c', 'b'];
/** a:b:c を、色をつけて書く */
const col3 = (v: readonly (number | string)[]): string => v.map((x, i) => `#${PEN[i]}{${x}}`).join(':');
/** 比の問い。約分すると同じになるもの・同じ数のならびは、出さない */
function ratioQuiz(q: string, ok: number[], ng: readonly (readonly [number[], string] | null | false)[]): Quiz[] {
  const k = (v: number[]): string => red3(v).join();
  const seen = new Set([k(ok)]);
  const out: [string, string][] = [];
  for (const x of ng) {
    if (!x || x[0].some((n) => n <= 0 || !Number.isInteger(n)) || seen.has(k(x[0]))) continue;
    seen.add(k(x[0]));
    out.push([`$${join(x[0])}$`, x[1]]);
  }
  if (!out.length) out.push([`$${join(ok.map((n, i) => (i ? n : n + 1)))}$`, '計算を、もう一度たしかめよう']);
  return choose(q, `$${join(ok)}$`, out);
}

/* ---- 帯の図 ---- */
interface Bar {
  id: string;
  /** よこの長さ（px）、めもりの数 */
  w: number;
  n: number;
  pen: Pen;
  name: string;
  num?: string;
  sq?: boolean;
}
interface Row {
  x: number;
  y: number;
  bars: Bar[];
  /** 名前と数を、帯の下に書く */
  under?: boolean;
}
const X0 = 24,
  WID = 295,
  BH = 24;
function bars(h: number, alt: string, rows: readonly Row[], extra: readonly El[] = []): Scene {
  const els: El[] = [];
  const top: El[] = [];
  for (const r of rows) {
    let x = r.x;
    for (const b of r.bars) {
      els.push(poly(`b${b.id}`, [[x, r.y], [x + b.w, r.y], [x + b.w, r.y + BH], [x, r.y + BH]], { pen: b.pen, fill: 0.2, w: 2.2, enter: 'fade' }));
      /* めもりが細かすぎるときは、線をかかない */
      if (b.w / b.n >= 3.4) for (let i = 1; i < b.n; i++) els.push(seg(`t${b.id}${i}`, [x + (b.w * i) / b.n, r.y + 2], [x + (b.w * i) / b.n, r.y + BH - 2], { pen: b.pen, w: 1.3, enter: 'fade', o: 0.75 }));
      const cx = x + b.w / 2,
        cy = r.under ? r.y - 15 : r.y + BH + 15;
      const wide = b.w >= 50 && !!b.num;
      if (b.num) top.push(...ring(`b${b.id}`, [cx + (wide ? 11 + (b.name.length > 1 ? 5 : 0) : 0), cy], b.num, b.pen, { sq: b.sq }));
      if (b.name) top.push(txt(`n${b.id}`, [wide ? cx - 13 - (b.name.length > 1 ? 1 : 0) : cx, wide || !b.num ? cy : r.under ? cy - 19 : cy + 19], b.name, { pen: b.pen, size: 15, bold: true }));
      x += b.w;
    }
  }
  return sheet(h, alt, [...els, ...top, ...extra]);
}

/* ==== a:b と b:c ==== */

const readLink = (v: Vals): [number, number, number, number] => ['a（1つめ）', 'b（1つめ）', 'b（2つめ）', 'c（2つめ）'].map((n, i) => rRat(v, i, n)) as [number, number, number, number];
/** st 0：もとの比のまま　1：b をそろえた　2：1本にした */
function linkFig([a, b, c, d]: readonly [number, number, number, number], st: 0 | 1 | 2): Scene {
  const L = lcm(b, c),
    [k, m] = [L / b, L / c],
    A = a * k,
    C = d * m;
  const H = 176;
  if (st === 0) {
    const u = WID / (a + Math.max(b, c + d)),
      xb = X0 + a * u;
    return bars(H, `a:b が ${a}:${b}、b:c が ${c}:${d} の帯。b の長さが、上と下でちがう`, [
      { x: X0, y: 104, bars: [{ id: 'a', w: a * u, n: a, pen: 'a', name: 'a', num: `${a}` }, { id: 'b', w: b * u, n: b, pen: 'c', name: 'b', num: `${b}` }] },
      { x: xb, y: 52, under: true, bars: [{ id: 'B', w: c * u, n: c, pen: 'c', name: 'b', num: `${c}`, sq: true }, { id: 'c', w: d * u, n: d, pen: 'b', name: 'c', num: `${d}`, sq: true }] },
    ]);
  }
  const u = WID / (A + L + C);
  const xb = X0 + A * u;
  if (st === 1)
    return bars(
      H,
      `b を ${L} にそろえた帯。上と下で、b の長さがぴったり同じ`,
      [
        { x: X0, y: 104, bars: [{ id: 'a', w: A * u, n: A, pen: 'a', name: 'a', num: `${A}` }, { id: 'b', w: L * u, n: L, pen: 'c', name: 'b', num: `${L}` }] },
        { x: xb, y: 52, under: true, bars: [{ id: 'B', w: L * u, n: L, pen: 'c', name: 'b', num: `${L}` }, { id: 'c', w: C * u, n: C, pen: 'b', name: 'c', num: `${C}` }] },
      ],
      [xb, xb + L * u].map((x, i) => seg(`g${i}`, [x, 46], [x, 134], { pen: 'g', dash: true, w: 1.8 })),
    );
  return bars(H, `a:b:c が ${A}:${L}:${C} の帯`, [{ x: X0, y: 76, bars: [{ id: 'a', w: A * u, n: A, pen: 'a', name: 'a', num: `${A}` }, { id: 'b', w: L * u, n: L, pen: 'c', name: 'b', num: `${L}` }, { id: 'c', w: C * u, n: C, pen: 'b', name: 'c', num: `${C}` }] }]);
}
export const linkScenes = (v: readonly [number, number, number, number]): Scene[] => [linkFig(v, 0), linkFig(v, 1), linkFig(v, 2)];
const whyScale = (a: number, b: number, k: number): Why =>
  why(
    '比の数を、何倍かしてもいいの？',
    '比の両方の数に**同じ数をかけても、比は変わらない**。めもりを細かく切るだけで、長さは同じ。',
    [
      { play: [bars(96, `${a}:${b} の帯`, [{ x: X0, y: 44, bars: [{ id: 'p', w: (WID * a) / (a + b), n: a, pen: 'a', name: '', num: `${a}` }, { id: 'q', w: (WID * b) / (a + b), n: b, pen: 'c', name: '', num: `${b}` }] }]), bars(96, `${a * k}:${b * k} の帯`, [{ x: X0, y: 44, bars: [{ id: 'p', w: (WID * a) / (a + b), n: a * k, pen: 'a', name: '', num: `${a * k}` }, { id: 'q', w: (WID * b) / (a + b), n: b * k, pen: 'c', name: '', num: `${b * k}` }] }])], note: `めもりを1つずつ $${k}$ 個に切ると、$${a}:${b}$ は $${a * k}:${b * k}$ になる` },
    ],
    '片方の数だけに、かけないこと。',
  );
const link: Part = {
  kind: {
    k: 'link',
    name: '2つの比を1つに',
    group: G_LINK,
    sub: 'a:b と b:c から a:b:c',
    form: 'a : b = {0} : {1}\nb : c = {2} : {3}\nのとき、a : b : c を求める',
    f: ['a', 'b', 'b', 'c'].map(fI),
    ex: [vals('link', [2, 3, 5, 2]), vals('link', [3, 4, 6, 5]), vals('link', [5, 2, 3, 4]), vals('link', [2, 3, 3, 7])],
    note: '比の数は、1 から 12 までの整数',
    preview: (v) => linkFig(readLink(v), 0),
  },
  read(v): Job {
    const t = readLink(v),
      [a, b0, c, d] = t;
    const L = lcm(b0, c),
      k = L / b0,
      m = L / c,
      R = [a * k, L, d * m],
      S = red3(R);
    return {
      text: `a:b=${a}:${b0}、b:c=${c}:${d} → a:b:c`,
      ask: { text: `$a:b=${a}:${b0}$、$b:c=${c}:${d}$ のとき、$a:b:c$ を、いちばん簡単な整数の比で表そう。` },
      start: '両方に出てくる b の数を、そろえる',
      solve() {
        const b = steps();
        b.start([ctr(`#a{a}:#c{b}=#a{${a}}:#c{${b0}}`), ctr(`#c{b}:#b{c}=#c{${c}}:#b{${d}}`)], { label: '2つの比をならべる', goal: '両方の比に出てくる文字を見つける', desc: b0 === c ? 'どちらの比にも $b$ がある。$b$ の数は、もう同じ' : 'どちらの比にも $b$ がある。でも、$b$ の数がちがう', fig: linkFig(t, 0) });
        const same = b0 === c;
        b.group({
          label: 'b の数をそろえる',
          goal: 'b が同じ数になるように、比を書きかえる',
          desc: same ? `$b$ は、どちらも $${L}$。そのままつなげる` : `$${b0}$ と $${c}$ の最小公倍数 $${L}$ にそろえる`,
          quiz: choose('$b$ の数を、いくつにそろえる？', `$${L}$`, [
            !same && b0 + c !== L && [`$${b0 + c}$`, 'たすのではなく、どちらの数の倍数にもなる数をさがそう'],
            same && [`$${b0 * c}$`, 'もう同じ数だから、かけなくてもよいよ'],
            !same && Math.max(b0, c) !== L && [`$${Math.max(b0, c)}$`, `$${Math.max(b0, c)}$ は、$${Math.min(b0, c)}$ の倍数かな？`],
            !same && b0 * c !== L && [`$${b0 * c}$`, 'それでもできるけれど、もっと小さい数でそろえられるよ'],
            !same && [`$${Math.min(b0, c)}$`, `$${Math.min(b0, c)}$ は、$${Math.max(b0, c)}$ の倍数かな？`],
            same && [`$${2 * L}$`, 'それでもそろうけれど、もう同じ数。2倍しなくてよいよ'],
          ].filter((x): x is [string, string] => !!x).slice(0, 3)),
        });
        const whyL = why('なぜ、$b$ をそろえるの？', '$b$ は**同じ1つの長さ**。それなのに数がちがうのは、めもり1つの大きさがちがうから。数をそろえると、めもりの大きさもそろう。', [{ play: [linkFig(t, 0), linkFig(t, 1)], ms: 1600, note: '$b$ の両はしが、上と下でぴったり合う' }], '$b$ の数がちがうまま、$a$ と $c$ をならべないこと。');
        if (same) b.step(ctr(`#a{a}:#c{b}=#a{${a}}:#c{${b0}}、#c{b}:#b{c}=#c{${c}}:#b{${d}}`), { label: 'b の数を見くらべる', desc: 'めもり1つの大きさが、上と下で同じ', fig: linkFig(t, 1), why: whyL });
        else {
          b.step(ctr(`#a{a}:#c{b}=#a{${a}}:#c{${b0}}${k > 1 ? `=#a{${a * k}}:#c{${L}}` : ''}`), { label: '1つめの比をなおす', desc: k > 1 ? `両方の数に $${k}$ をかける` : `$b$ は $${L}$ なので、そのままでよい`, fig: linkFig(t, 0), why: whyL });
          b.step(ctr(`#c{b}:#b{c}=#c{${c}}:#b{${d}}${m > 1 ? `=#c{${L}}:#b{${d * m}}` : ''}`), { label: '2つめの比をなおす', desc: m > 1 ? `両方の数に $${m}$ をかける。$b$ の長さがそろった` : `$b$ は $${L}$ なので、そのままでよい`, fig: linkFig(t, 1), ...(k > 1 || m > 1 ? { why: k > 1 ? whyScale(a, b0, k) : whyScale(c, d, m) } : {}) });
        }
        b.add(ctr(`#a{a}:#c{b}:#b{c}=${col3(R)}${S[0] === R[0] ? '' : `=${col3(S)}`}`), {
          label: '1つの比にまとめる',
          goal: 'b をはさんで、a、b、c をならべる',
          desc: S[0] === R[0] ? '同じ大きさのめもりで数えたので、そのままならべてよい' : `ならべてから、3つとも $${R[0] / S[0]}$ でわって、簡単にする`,
          quiz: ratioQuiz('$a:b:c$ は、どれ？', S, [
            !same && [[a, b0, d], '$b$ の数がちがうまま、つなげていないかな？'],
            !same && [[a, b0 + c, d], '$b$ の数は、たすのではなく、そろえるよ'],
            !same && [[a, L, d], '$b$ をかけ算したら、$a$ や $c$ にも同じ数をかけよう'],
            same && [[a, b0 + c, d], '$b$ は1つの長さ。2回たさなくてよいよ'],
            [[R[2], R[1], R[0]], 'ならべる順は $a$、$b$、$c$ だよ'],
          ]),
          why: why('3つならべた比は、どう読むの？', '$a:b:c$ は、**どの2つを取り出しても正しい比**になっている書き方。連比という。', [{ lines: [ctr(`#a{a}:#c{b}=#a{${S[0]}}:#c{${S[1]}}${toLow(S[0], S[1])}`), ctr(`#c{b}:#b{c}=#c{${S[1]}}:#b{${S[2]}}${toLow(S[1], S[2])}`)], note: '2つずつ取り出すと、はじめの比にもどる' }]),
          fig: linkFig(t, 2),
        });
        return b.done({ answer: `$a:b:c=${join(S)}$`, check: `2つずつ取り出すと、$a:b=${S[0]}:${S[1]}${toLow(S[0], S[1])}$、$b:c=${S[1]}:${S[2]}${toLow(S[1], S[2])}$。はじめの比と合っている！`, doneGoal: '2つの比を、1つにまとめられた！' });
      },
    };
  },
};

/* ==== 同じ線分の上の2点（合計をそろえる） ==== */

interface Uni {
  /** 線分の両はしと、その間の2点（はしから近い順） */
  A: string;
  P: string;
  Q: string;
  B: string;
  r1: [number, number];
  r2: [number, number];
}
interface Uv {
  s1: number;
  s2: number;
  L: number;
  k: number;
  m: number;
  R: number[];
  S: number[];
}
const uv = (u: Uni): Uv => {
  const s1 = u.r1[0] + u.r1[1],
    s2 = u.r2[0] + u.r2[1],
    L = lcm(s1, s2),
    k = L / s1,
    m = L / s2,
    R = [u.r1[0] * k, u.r2[0] * m - u.r1[0] * k, u.r2[1] * m];
  return { s1, s2, L, k, m, R, S: red3(R) };
};
/** st 0：それぞれの比のまま　1：合計をそろえた　2：3つに分けた */
function uniFig(u: Uni, st: 0 | 1 | 2, h: number): Scene {
  const { L, k, m, R } = uv(u),
    [f, g] = st === 0 ? [1, 1] : [k, m];
  const w = (x: number): number => (WID * x) / L;
  const y1 = h / 2 + 22,
    y2 = h / 2 - 46,
    ym = h / 2 - 12;
  const xp = X0 + w(R[0]),
    xq = X0 + w(R[0] + R[1]);
  /* 名前は、線分の両はしと P、Q */
  const names = (y: number, pts: [string, number][]): El[] => pts.flatMap(([n, x]) => [dotp(`o${n}`, [x, y], { r: 3.4 }), txt(`v${n}`, [x, y], n, { dy: -12, size: 15, dx: xq - xp < 18 ? (n === u.P ? -7 : n === u.Q ? 7 : 0) : 0 })]);
  if (st === 2)
    return bars(h, `${u.A}${u.B} が ${join(R)} に分かれた帯`, [{ x: X0, y: ym - 14, under: true, bars: R.map((n, i) => ({ id: ['p', 'q', 'r'][i], w: w(n), n, pen: PEN[i], name: '', num: `${n}` })) }], names(ym + 26, [[u.A, X0], [u.P, xp], [u.Q, xq], [u.B, X0 + WID]]).concat(seg('ln', [X0, ym + 26], [X0 + WID, ym + 26], { w: 2 })));
  return bars(
    h,
    st === 0 ? `同じ線分を、上は ${join(u.r1)}、下は ${join(u.r2)} に分けた帯。めもりの大きさがちがう` : `上も下も、合計が ${L} になるように、めもりをそろえた帯`,
    [
      { x: X0, y: y1 - 2, under: false, bars: [{ id: 'a', w: w(u.r1[0] * k), n: u.r1[0] * f, pen: 'a', name: u.A + u.P, num: `${u.r1[0] * f}` }, { id: 'b', w: w(u.r1[1] * k), n: u.r1[1] * f, pen: 'd', name: u.P + u.B, num: `${u.r1[1] * f}` }] },
      { x: X0, y: y2, under: true, bars: [{ id: 'c', w: w(u.r2[0] * m), n: u.r2[0] * g, pen: 'd', name: u.A + u.Q, num: `${u.r2[0] * g}`, sq: st === 0 }, { id: 'd', w: w(u.r2[1] * m), n: u.r2[1] * g, pen: 'b', name: u.Q + u.B, num: `${u.r2[1] * g}`, sq: st === 0 }] },
    ],
    st === 0 ? [] : [seg('gp', [xp, y2], [xp, y1 + BH - 2], { pen: 'g', dash: true, w: 1.8 }), seg('gq', [xq, y2], [xq, y1 + BH - 2], { pen: 'g', dash: true, w: 1.8 })],
  );
}
/** 合計をそろえて、AP:PQ:QB を出す手。returns いちばん簡単な比 */
function unify(b: Builder, u: Uni, h: number, last?: (rings: Lab[]) => Scene): number[] {
  const { s1, s2, L, k, m, R, S } = uv(u);
  const AB = u.A + u.B,
    n1 = [u.A + u.P, u.P + u.B],
    n2 = [u.A + u.Q, u.Q + u.B];
  const same = s1 === s2;
  const l1 = `#a{${n1[0]}}:#d{${n1[1]}}=#a{${u.r1[0]}}:#d{${u.r1[1]}}`,
    l2 = `#d{${n2[0]}}:#b{${n2[1]}}=#d{${u.r2[0]}}:#b{${u.r2[1]}}`;
  b.group({
    label: '合計をそろえる',
    goal: `同じ線分 ${AB} を、同じ数のめもりで表す`,
    desc: same ? `どちらの比も、合計は $${s1}$。めもりの大きさは、もう同じ` : `合計は $${s1}$ と $${s2}$。最小公倍数の $${L}$ にそろえる`,
    quiz: choose(`$${AB}$ 全体を、いくつのめもりにそろえる？`, `$${L}$`, [
      !same && s1 + s2 !== L && [`$${s1 + s2}$`, 'たすのではなく、どちらの合計の倍数にもなる数をさがそう'],
      !same && ![s1, s2, L].includes(lcm(u.r1[1], u.r2[1])) && [`$${lcm(u.r1[1], u.r2[1])}$`, 'そろえるのは、部分ではなく**合計**だよ'],
      !same && Math.max(s1, s2) !== L && [`$${Math.max(s1, s2)}$`, `$${Math.max(s1, s2)}$ は、$${Math.min(s1, s2)}$ の倍数かな？`],
      !same && [`$${Math.min(s1, s2)}$`, `$${Math.min(s1, s2)}$ は、$${Math.max(s1, s2)}$ の倍数かな？`],
      same && [`$${2 * L}$`, 'もう同じ数だから、そのままでよいよ'],
      same && [`$${Math.max(u.r1[1], u.r2[1])}$`, 'それは部分のめもり。全体は、合計の数になるよ'],
    ].filter((x): x is [string, string] => !!x)),
  });
  const wh = why('なぜ、合計をそろえるの？', `どちらの比も、分けているのは**同じ1本の線分 $${AB}$**。全体の数がちがうと、めもり1つの大きさがちがうので、数をくらべられない。`, [{ play: [uniFig(u, 0, 176), uniFig(u, 1, 176)], ms: 1700, note: '上と下で、めもり1つの大きさがそろう' }], 'そろえる前の数を、そのままひかないこと。');
  b.step([ctr(`${l1}  "（合計"${s1}"）"`), ctr(`${l2}  "（合計"${s2}"）"`)], { label: '合計を出す', desc: `$${u.r1[0]}+${u.r1[1]}=${s1}$、$${u.r2[0]}+${u.r2[1]}=${s2}$`, fig: uniFig(u, 0, h), why: wh });
  if (!same)
    b.step([ctr(k > 1 ? `#a{${n1[0]}}:#d{${n1[1]}}=#a{${u.r1[0] * k}}:#d{${u.r1[1] * k}}` : l1), ctr(m > 1 ? `#d{${n2[0]}}:#b{${n2[1]}}=#d{${u.r2[0] * m}}:#b{${u.r2[1] * m}}` : l2)], {
      label: `合計を ${L} にする`,
      desc: [k > 1 ? `上の比は $${k}$ 倍` : '上の比はそのまま', m > 1 ? `下の比は $${m}$ 倍` : '下の比はそのまま'].join('、') + '。めもりの大きさがそろった',
      fig: uniFig(u, 1, h),
      why: whyScale(k > 1 ? u.r1[0] : u.r2[0], k > 1 ? u.r1[1] : u.r2[1], k > 1 ? k : m),
    });
  const PQ = u.P + u.Q;
  b.add(ctr(`#c{${PQ}}=#d{${n2[0]}}-#a{${n1[0]}}=#d{${u.r2[0] * m}}-#a{${R[0]}}=#c{${R[1]}}`), {
    label: 'まん中の部分を出す',
    goal: `${PQ} にあたるめもりの数を求める`,
    desc: `$${PQ}$ は、$${n2[0]}$ から $${n1[0]}$ をのぞいた部分`,
    quiz: choose(`$${PQ}$ は、めもりいくつ分？`, `$${R[1]}$`, [
      [`$${u.r2[0] * m + R[0]}$`, `$${n2[0]}$ と $${n1[0]}$ は重なっているよ。たすのではなく、どうする？`],
      !same && u.r2[0] - u.r1[0] > 0 && u.r2[0] - u.r1[0] !== R[1] && [`$${u.r2[0] - u.r1[0]}$`, 'そろえる前の数で、ひいていないかな？'],
      R[2] !== R[1] && R[2] !== u.r2[0] * m + R[0] && [`$${R[2]}$`, `それは $${n2[1]}$ のめもりだよ`],
    ].filter((x): x is [string, string] => !!x)),
    fig: uniFig(u, 2, h),
    why: why('比の数どうしを、ひいていいの？', '**めもり1つの大きさが同じ**になったから、個数として、たしたりひいたりできる。', [{ fig: uniFig(u, 1, 176), note: `上の帯で $${n1[0]}$ は $${R[0]}$ 個、下の帯で $${n2[0]}$ は $${u.r2[0] * m}$ 個` }]),
  });
  const rings: Lab[] = [
    { s: n1[0], r: `${S[0]}`, rpen: 'a' },
    { s: PQ, r: `${S[1]}`, rpen: 'c' },
    { s: n2[1], r: `${S[2]}`, rpen: 'b' },
  ];
  b.add(ctr(`${col3([n1[0], PQ, n2[1]])}=${col3(R)}${S[0] === R[0] ? '' : `=${col3(S)}`}`), {
    label: '3つの比をならべる',
    goal: `${n1[0]}、${PQ}、${n2[1]} を、1つの比で表す`,
    desc: S[0] === R[0] ? `端から順にならべる。合計は $${L}$` : `ならべてから、3つとも $${R[0] / S[0]}$ でわって簡単にする`,
    quiz: ratioQuiz(`$${n1[0]}:${PQ}:${n2[1]}$ は、どれ？`, S, [
      !same && [[u.r1[0], Math.abs(u.r2[0] - u.r1[0]), u.r2[1]], '合計をそろえる前の数を、使っていないかな？'],
      [[R[2], R[1], R[0]], `$${n1[0]}$ の数から順に、ならべよう`],
      [[u.r1[0] * k, u.r2[0] * m, u.r2[1] * m], `まん中は $${PQ}$ だけの長さ。$${n2[0]}$ になっていないかな？`],
    ]),
    fig: last ? last(rings) : uniFig(u, 2, h),
  });
  return S;
}
const checkUni = (u: Uni): void => {
  if (u.r1[0] * (u.r2[0] + u.r2[1]) >= u.r2[0] * (u.r1[0] + u.r1[1])) throw new UserError('この比だと、A からの順が A、P、Q、B になりません。P が Q より A に近くなるようにしてください');
};
const readLine = (v: Vals): Uni => {
  const [a, b, c, d] = ['AP', 'PB', 'AQ', 'QB'].map((n, i) => rRat(v, i, n));
  const u: Uni = { A: 'A', P: 'P', Q: 'Q', B: 'B', r1: red(a, b), r2: red(c, d) };
  checkUni(u);
  return u;
};
const line: Part = {
  kind: {
    k: 'line',
    name: '線分の上の2点',
    group: G_LINK,
    sub: '合計をそろえる',
    form: '線分 AB 上に点 P、Q がある\nAP : PB = {0} : {1}\nAQ : QB = {2} : {3}\nのとき、AP : PQ : QB を求める',
    f: ['AP', 'PB', 'AQ', 'QB'].map(fI),
    ex: [vals('line', [2, 3, 5, 2]), vals('line', [1, 2, 3, 1]), vals('line', [1, 4, 2, 3]), vals('line', [1, 3, 5, 1])],
    note: '比の数は、1 から 12 までの整数。P が Q より A に近くなるように入れる',
    preview: (v) => uniFig(readLine(v), 0, 196),
  },
  read(v): Job {
    const u = readLine(v);
    return {
      text: `線分の上の2点 AP:PB=${join(u.r1)}、AQ:QB=${join(u.r2)}`,
      ask: { text: `線分 $AB$ 上に2点 $P$、$Q$ があり、$AP:PB=${join(u.r1)}$、$AQ:QB=${join(u.r2)}$ である。\n$AP:PQ:QB$ を、いちばん簡単な整数の比で表そう。` },
      start: '同じ線分を、同じめもりではかる',
      solve() {
        const b = steps(),
          h = 196;
        b.start([ctr(`#a{AP}:#d{PB}=#a{${u.r1[0]}}:#d{${u.r1[1]}}`), ctr(`#d{AQ}:#b{QB}=#d{${u.r2[0]}}:#b{${u.r2[1]}}`)], { label: '2つの比をならべる', goal: '同じ線分が、2通りに分けられているのを見る', desc: '上の帯も下の帯も、同じ線分 $AB$。めもり1つの大きさがちがう', fig: uniFig(u, 0, h) });
        const S = unify(b, u, h);
        return b.done({ answer: `$AP:PQ:QB=${join(S)}$`, check: `$PB$ は $${S[1]}+${S[2]}=${S[1] + S[2]}$ なので、$AP:PB=${S[0]}:${S[1] + S[2]}${toLow(S[0], S[1] + S[2])}$。はじめの比と合っている！`, doneGoal: 'めもりをそろえて、比がつながった！' });
      },
    };
  },
};

/* ==== 平行四辺形 ==== */

const PG = { A: [96, 194] as P2, B: [44, 30] as P2, C: [248, 30] as P2, D: [300, 194] as P2 };
const cross = (a: P2, b: P2, c: P2, d: P2): P2 => {
  const r: P2 = [b[0] - a[0], b[1] - a[1]],
    s: P2 = [d[0] - c[0], d[1] - c[1]];
  return lerpP(a, b, ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / (r[0] * s[1] - r[1] * s[0]));
};
const PH = 220;
/** AD//BC の砂時計形から BP:PD を出す手 */
function hourP(b: Builder, d: Desk, a: number, c: number): void {
  const F: Fill[] = [
    { id: 'tp', t: 'PBE', pen: 'a', f: 0.28 },
    { id: 'bt', t: 'PDA', pen: 'b', f: 0.18 },
  ];
  const s = a + c;
  const f1 = d.look({ fill: F });
  b.group({
    label: 'BP：PD を求める',
    goal: 'BD と AE がつくる砂時計形を見つける',
    desc: '$BE//AD$ なので、点 $P$ で向かい合う #a{$△PBE$} と #b{$△PDA$} は相似',
    quiz: choose('$BP:PD$ が分かる、相似な三角形は？', '$△PBE$ と $△PDA$', [['$△PBE$ と $△PAB$', '平行な辺 $BE$ と $AD$ を、1つずつもつ三角形をさがそう'], ['$△ABE$ と $△ABD$', '$P$ を頂点にして向かい合う、2つの三角形をさがそう']]),
  });
  b.step(ctr('#a{△PBE}∽#b{△PDA}'), { label: '砂時計形を見つける', desc: '平行線の錯角と、対頂角が等しい', fig: f1, ...ghost(f1, d.pic.pts('PBE'), d.pic.pts('PDA'), 'a', { spin: { c: d.pic.P.P, deg: 180 } }) });
  b.step(ctr(`#b{AD}=BC=${a}+${c}=#b{${s}}`), {
    label: 'AD の比を出す',
    desc: `平行四辺形の向かい合う辺は等しい。$BE$ が $${a}$ なら、$AD$ は $${s}$`,
    fig: d.look({ fill: F, hi: [{ s: 'AD', pen: 'b', hot: true }, { s: 'BC', pen: 'd', o: 0.5 }], labs: [{ s: 'AD', r: `${s}`, rpen: 'b' }] }),
    why: why('$AD$ の長さは、書いていないよ？', '平行四辺形だから、$AD=BC$。$BC$ は $BE$ と $EC$ を合わせた長さなので、**同じめもりで数えられる**。', [{ lines: [ctr(`BC=#a{${a}}+${c}=${s}`), ctr(`AD=BC=#b{${s}}`)], note: '$BE:EC$ のめもりを、$AD$ にも使う' }]),
  });
  b.step(ctr(`#a{BP}:#b{PD}=#a{BE}:#b{AD}=#a{${a}}:#b{${s}}`), {
    label: '対応する辺の比',
    desc: '$B$ と $D$、$E$ と $A$ が対応する',
    fig: d.look({ fill: F, hi: [{ s: 'BE', pen: 'a' }, { s: 'AD', pen: 'b' }, { s: 'BP', pen: 'a', hot: true }, { s: 'PD', pen: 'b', hot: true }], labs: [{ s: 'AD', r: `${s}`, rpen: 'b' }, { s: 'BP', r: `${a}`, rpen: 'a' }, { s: 'PD', r: `${s}`, rpen: 'b' }] }),
    why: why('$BE:EC$ が、そのまま $BP:PD$ ではないの？', '砂時計形の下の辺は $BE$、上の辺は **$AD$**。$EC$ は、この2つの三角形の辺ではない。', [{ fig: d.pic.scene({ fill: F, hi: [{ s: 'BE', pen: 'a' }, { s: 'AD', pen: 'b' }] }), note: '向かい合う平行な辺は、$BE$ と $AD$' }]),
  });
}
const readPara1 = (v: Vals): { a: number; c: number; w: 'pd' | 'po' } => {
  const [a, c] = red(rRat(v, 0, 'BE'), rRat(v, 1, 'EC'));
  return { a, c, w: rOpt(v, 0, ['pd', 'po'] as const) };
};
function para1Desk(t: ReturnType<typeof readPara1>): Desk {
  const E = lerpP(PG.B, PG.C, clamp(t.a / (t.a + t.c), 0.14, 0.86));
  const P = cross(PG.A, E, PG.B, PG.D);
  const po = t.w === 'po';
  const d = new Desk(new Pic({ P: { ...PG, E, P, ...(po ? { O: lerpP(PG.B, PG.D, 0.5) } : {}) }, h: PH, edges: ['AB', 'BC', 'CD', 'DA', 'AE', 'BD', ...(po ? ['AC'] : [])], alt: `平行四辺形 ABCD で、辺 BC の上の点 E と A を結んだ線分が、対角線 BD と点 P で交わる図${po ? '。O は対角線の交点' : ''}` }));
  d.rings = [{ s: 'BE', r: `${t.a}`, rpen: 'a' }, { s: 'EC', r: `${t.c}`, rpen: 'k' }];
  return d;
}
const para1: Part = {
  kind: {
    k: 'para1',
    name: '平行四辺形と線分',
    group: G_LINK,
    sub: '対角線が分けられる比',
    form: '平行四辺形 ABCD の辺 BC 上に E\nBE : EC = {0} : {1}\nP は AE と対角線 BD の交点\nO は2本の対角線の交点\nこのとき、{a} は？',
    f: [fI('BE'), fI('EC')],
    o: [opt('求める比', [['pd', 'BP : PD'], ['po', 'BP : PO : OD']])],
    ex: [vals('para1', [2, 1], ['pd']), vals('para1', [1, 1], ['po']), vals('para1', [3, 2], ['pd']), vals('para1', [2, 1], ['po'])],
    note: '比の数は、1 から 12 までの整数',
    preview: (v) => para1Desk(readPara1(v)).look(),
  },
  read(v): Job {
    const t = readPara1(v),
      s = t.a + t.c,
      po = t.w === 'po';
    return {
      text: `平行四辺形 BE:EC=${t.a}:${t.c} → ${po ? 'BP:PO:OD' : 'BP:PD'}`,
      ask: { text: `平行四辺形 $ABCD$ の辺 $BC$ 上に点 $E$ があり、$BE:EC=${t.a}:${t.c}$ である。$AE$ と対角線 $BD$ の交点を $P$${po ? '、対角線 $AC$ と $BD$ の交点を $O$' : ''} とする。\n$${po ? 'BP:PO:OD' : 'BP:PD'}$ を、いちばん簡単な整数の比で求めよう。` },
      start: '平行四辺形の中から、砂時計形をさがす',
      solve() {
        const b = steps(),
          d = para1Desk(t);
        b.start(say(`$BE:EC=${t.a}:${t.c}$\n求めるのは $${po ? 'BP:PO:OD' : 'BP:PD'}$`), { label: '図に書きこむ', goal: '分かっている比を、図に書く', desc: '○の数は、長さではなく比。$AD//BC$ をつかう', fig: d.look() });
        hourP(b, d, t.a, t.c);
        if (!po) return b.done({ answer: `$BP:PD=${t.a}:${s}$`, check: `$BD$ 全体は $${t.a}+${s}=${t.a + s}$。まん中は $${(t.a + s) / 2}$ なので、$P$ はまん中より $B$ に近い。図のようすと合っている！`, doneGoal: '平行四辺形の中の比が分かった！' });
        const u: Uni = { A: 'B', P: 'P', Q: 'O', B: 'D', r1: [t.a, s], r2: [1, 1] };
        b.add(ctr('BO:OD=1:1'), {
          label: 'O の場所を言う',
          goal: '平行四辺形の性質から、O の分け方を言う',
          desc: '平行四辺形の対角線は、それぞれのまん中で交わる',
          quiz: choose('$BO:OD$ は？', '$1:1$', [[`$${t.a}:${s}$`, 'それは $BP:PD$。$O$ は対角線の交点だよ'], [t.a === t.c ? '$1:2$' : `$${t.a}:${t.c}$`, 'それは $BC$ の上の比。対角線の性質を思い出そう']]),
          fig: d.look({ hi: [{ s: 'BO', pen: 'd' }, { s: 'OD', pen: 'b' }] }),
        });
        const S = unify(b, u, PH, (r) => d.look({ hi: [{ s: 'BP', pen: 'a' }, { s: 'PO', pen: 'c' }, { s: 'OD', pen: 'b' }], labs: r }));
        return b.done({ answer: `$BP:PO:OD=${join(S)}$`, check: `$BO$ は $${S[0]}+${S[1]}=${S[0] + S[1]}$、$OD$ は $${S[2]}$。同じ長さになっている！`, doneGoal: '対角線の分かれ方が分かった！' });
      },
    };
  },
};

interface Para {
  a: number;
  c: number;
  e: number;
  f: number;
}
const readPara = (v: Vals): Para => {
  const [a, c] = red(rRat(v, 0, 'BE', 9), rRat(v, 1, 'EC', 9)),
    [e, f] = red(rRat(v, 2, 'CF', 9), rRat(v, 3, 'FD', 9));
  return { a, c, e, f };
};
function paraDesk(t: Para): Desk {
  const E = lerpP(PG.B, PG.C, clamp(t.a / (t.a + t.c), 0.14, 0.86)),
    F = lerpP(PG.C, PG.D, clamp(t.e / (t.e + t.f), 0.14, 0.86));
  const d = new Desk(new Pic({ P: { ...PG, E, F, P: cross(PG.A, E, PG.B, PG.D), Q: cross(PG.A, F, PG.B, PG.D) }, h: PH, edges: ['AB', 'BC', 'CD', 'DA', 'AE', 'AF', 'BD'], alt: '平行四辺形 ABCD で、辺 BC の上の点 E、辺 CD の上の点 F と A を結ぶ線分が、対角線 BD と点 P、Q で交わる図' }));
  d.rings = [
    { s: 'BE', r: `${t.a}`, rpen: 'k' },
    { s: 'EC', r: `${t.c}`, rpen: 'k' },
    { s: 'CF', r: `${t.e}`, rpen: 'k', sq: true },
    { s: 'FD', r: `${t.f}`, rpen: 'k', sq: true },
  ];
  return d;
}
const para: Part = {
  kind: {
    k: 'para',
    name: '平行四辺形の連比',
    group: G_LINK,
    sub: 'BP:PQ:QD を求める',
    form: '平行四辺形 ABCD の\n辺 BC 上に E、辺 CD 上に F\nBE : EC = {0} : {1}\nCF : FD = {2} : {3}\nP、Q は AE、AF と BD の交点\nBP : PQ : QD は？',
    f: ['BE', 'EC', 'CF', 'FD'].map(fI),
    ex: [vals('para', [2, 1, 1, 1]), vals('para', [1, 1, 1, 1]), vals('para', [1, 2, 2, 1]), vals('para', [1, 1, 1, 2])],
    note: '比の数は、1 から 9 までの整数',
    preview: (v) => paraDesk(readPara(v)).look(),
  },
  read(v): Job {
    const t = readPara(v);
    return {
      text: `平行四辺形 BE:EC=${t.a}:${t.c}、CF:FD=${t.e}:${t.f} → BP:PQ:QD`,
      ask: { text: `平行四辺形 $ABCD$ の辺 $BC$ 上に点 $E$、辺 $CD$ 上に点 $F$ があり、$BE:EC=${t.a}:${t.c}$、$CF:FD=${t.e}:${t.f}$ である。$AE$、$AF$ と対角線 $BD$ の交点を、それぞれ $P$、$Q$ とする。\n$BP:PQ:QD$ を、いちばん簡単な整数の比で求めよう。` },
      start: '砂時計形を2つ見つけて、比をそろえる',
      solve() {
        const b = steps(),
          d = paraDesk(t),
          s = t.e + t.f;
        b.start(say(`$BE:EC=${t.a}:${t.c}$、$CF:FD=${t.e}:${t.f}$\n求めるのは $BP:PQ:QD$`), { label: '図に書きこむ', goal: '分かっている比を、図に書く', desc: '○と□は、べつの比。めもり1つの大きさがちがうので、まぜて使えない', fig: d.look() });
        hourP(b, d, t.a, t.c);
        const G: Fill[] = [
          { id: 'tp', t: 'QAB', pen: 'a', f: 0.2 },
          { id: 'bt', t: 'QFD', pen: 'b', f: 0.3 },
        ];
        const f1 = d.look({ fill: G });
        b.group({
          label: 'BQ：QD を求める',
          goal: 'BD と AF がつくる砂時計形を見つける',
          desc: '$AB//FD$ なので、点 $Q$ で向かい合う #a{$△QAB$} と #b{$△QFD$} は相似',
          quiz: choose('$BQ:QD$ は、どの辺の比と等しい？', '$AB:FD$', [['$CF:FD$', '$CF$ は、$Q$ で向かい合う三角形の辺ではないよ'], ['$FD:AB$', '$BQ$ をふくむ三角形は、$AB$ のほうだよ'], ['$BE:AD$', 'それは、$P$ のほうの砂時計形で使った比だよ']]),
        });
        b.step(ctr('#a{△QAB}∽#b{△QFD}'), { label: '2つめの砂時計形', desc: '今度は、$AB$ と $CD$ が平行なことを使う', fig: f1, ...ghost(f1, d.pic.pts('QAB'), d.pic.pts('QFD'), 'a', { spin: { c: d.pic.P.Q, deg: 180 } }) });
        b.step(ctr(`#a{BQ}:#b{QD}=#a{AB}:#b{FD}=#a{${s}}:#b{${t.f}}`), {
          label: '対応する辺の比',
          desc: `$AB=CD$ で、$CD$ は $${t.e}+${t.f}=${s}$ にあたる`,
          fig: d.look({ fill: G, hi: [{ s: 'AB', pen: 'a' }, { s: 'FD', pen: 'b' }, { s: 'BQ', pen: 'a', hot: true }, { s: 'QD', pen: 'b', hot: true }], labs: [{ s: 'AB', r: `${s}`, rpen: 'a', sq: true }] }),
        });
        const S = unify(b, { A: 'B', P: 'P', Q: 'Q', B: 'D', r1: [t.a, t.a + t.c], r2: [s, t.f] }, PH, (r) => d.look({ hi: [{ s: 'BP', pen: 'a' }, { s: 'PQ', pen: 'c' }, { s: 'QD', pen: 'b' }], labs: r }));
        return b.done({ answer: `$BP:PQ:QD=${join(S)}$`, check: `$PD$ は $${S[1]}+${S[2]}=${S[1] + S[2]}$ なので、$BP:PD=${S[0]}:${S[1] + S[2]}${toLow(S[0], S[1] + S[2])}$。はじめに求めた比と合っている！`, doneGoal: '2つの砂時計形の比が、つながった！' });
      },
    };
  },
};

/* ==== 補助線を1本ひく ==== */

interface Aux {
  a: number;
  b: number;
  c: number;
  d: number;
  w: 'af' | 'cf';
}
const readAux = (v: Vals): Aux => {
  const [a, b] = red(rRat(v, 0, 'AD', 9), rRat(v, 1, 'DB', 9)),
    [c, d] = red(rRat(v, 2, 'BE', 9), rRat(v, 3, 'EC', 9));
  return { a, b, c, d, w: rOpt(v, 0, ['af', 'cf'] as const) };
};
function auxDesk(t: Aux): Desk {
  const A: P2 = [136, 206],
    B: P2 = [46, 30],
    C: P2 = [296, 30];
  const D = lerpP(A, B, clamp(t.a / (t.a + t.b), 0.2, 0.8)),
    E = lerpP(B, C, clamp(t.c / (t.c + t.d), 0.2, 0.8)),
    F = cross(A, E, C, D);
  /* 補助線の相手の点 G。図の中の比（少しずらすことがある）に合わせて、本当に平行になる所へ置く */
  const G = t.w === 'af' ? cross(E, [E[0] + D[0] - C[0], E[1] + D[1] - C[1]], A, B) : cross(D, [D[0] + E[0] - A[0], D[1] + E[1] - A[1]], B, C);
  const d = new Desk(new Pic({ P: { A, B, C, D, E, F, G }, h: 232, edges: ['AB', 'BC', 'CA', 'AE', 'CD'], later: 'G', auxs: [t.w === 'af' ? 'EG' : 'DG'], alt: '三角形 ABC の辺 AB の上に点 D、辺 BC の上に点 E があり、AE と CD が点 F で交わる図' }));
  /* はじめに使うほうの比（頂点をふくむ辺）を○、補助線で渡してくるほうを□にする。あとの手の「○の比」「□の比」と合わせるため */
  const af = t.w === 'af';
  d.rings = [
    { s: 'AD', r: `${t.a}`, rpen: 'k', sq: !af },
    { s: 'DB', r: `${t.b}`, rpen: 'k', sq: !af },
    { s: 'BE', r: `${t.c}`, rpen: 'k', sq: af },
    { s: 'EC', r: `${t.d}`, rpen: 'k', sq: af },
  ];
  return d;
}
const auxk: Part = {
  kind: {
    k: 'aux',
    name: '補助線を1本ひく',
    group: G_LINK,
    sub: '三角形の中で交わる線',
    form: '△ABC の辺 AB 上に D、\n辺 BC 上に E がある\nAD : DB = {0} : {1}\nBE : EC = {2} : {3}\nF は AE と CD の交点\n{a} は？',
    f: ['AD', 'DB', 'BE', 'EC'].map(fI),
    o: [opt('求める比', [['af', 'AF : FE'], ['cf', 'CF : FD']])],
    ex: [vals('aux', [1, 2, 1, 1], ['af']), vals('aux', [2, 3, 2, 1], ['af']), vals('aux', [1, 1, 2, 1], ['cf']), vals('aux', [3, 2, 1, 2], ['cf'])],
    note: '比の数は、1 から 9 までの整数',
    preview: (v) => auxDesk(readAux(v)).look(),
  },
  read(v): Job {
    const t = readAux(v),
      af = t.w === 'af',
      tgt = af ? 'AF:FE' : 'CF:FD';
    return {
      text: `補助線を1本 AD:DB=${t.a}:${t.b}、BE:EC=${t.c}:${t.d} → ${tgt}`,
      ask: { text: `$△ABC$ の辺 $AB$ 上に点 $D$、辺 $BC$ 上に点 $E$ があり、$AD:DB=${t.a}:${t.b}$、$BE:EC=${t.c}:${t.d}$ である。$AE$ と $CD$ の交点を $F$ とする。\n$${tgt}$ を、いちばん簡単な整数の比で求めよう。` },
      start: '平行線を1本ひいて、ピラミッド形をつくる',
      solve() {
        const b = steps(),
          d = auxDesk(t);
        /* AF:FE と CF:FD は、左右を入れかえただけの同じ問題。名前と数を置きかえて、同じ手で解く
         * X 頂点、Y その辺の上の点、Z もう1つの線のはし、W 平行にする線の先。XY:YB = p:q、BG:GY = r:s */
        const n = af ? { X: 'A', Y: 'D', Z: 'E', W: 'C', p: t.a, q: t.b, r: t.c, s: t.d } : { X: 'C', Y: 'E', Z: 'D', W: 'A', p: t.d, q: t.c, r: t.b, s: t.a };
        const { X, Y, Z, W, p, q, r, s } = n;
        const side = af ? 'AB' : 'BC',
          ZG = Z + 'G',
          WY = af ? 'CD' : 'AE',
          BZ = af ? 'BE' : 'BD',
          ZW = af ? 'EC' : 'DA',
          YB = af ? 'DB' : 'EB',
          GY = 'G' + Y,
          XY = X + Y,
          XF = X + 'F',
          FZ = 'F' + Z;
        const sum = r + s,
          L = lcm(q, sum),
          k = L / q,
          m = L / sum,
          P1 = p * k,
          G1 = s * m;
        const ans = red(P1, G1);
        b.start(say(`$AD:DB=${t.a}:${t.b}$、$BE:EC=${t.c}:${t.d}$\n求めるのは $${tgt}$`), { label: '図に書きこむ', goal: '分かっている比を、図に書く', desc: '○と□は、べつの比。このままでは、平行な線が1本もない', fig: d.look() });
        d.aux = [ZG];
        d.pts = 'G';
        const par = { par: [[WY, 1], [ZG, 1]] as [string, number][] };
        const F1: Fill[] = [
          { id: 'q1', t: X + 'G' + Z, pen: 'b', f: 0.13 },
          { id: 'q2', t: X + Y + 'F', pen: 'a', f: 0.26 },
        ];
        const F2: Fill[] = [
          { id: 'q1', t: 'B' + Y + W, pen: 'b', f: 0.13 },
          { id: 'q2', t: 'BG' + Z, pen: 'a', f: 0.26 },
        ];
        b.add(ctr(`#c{${ZG}}//${WY}`), {
          label: '平行線を1本ひく',
          goal: '比を使えるように、平行線をつくる',
          desc: `点 $${Z}$ を通り $${WY}$ に平行な線をひき、$${side}$ との交点を $G$ とする`,
          quiz: choose(`$${tgt}$ を出すには、どんな補助線がよい？`, `$${Z}$ を通り、$${WY}$ に平行な線`, [[`$${Z}$ から $${side}$ への垂線`, '垂線をひいても、比の分かる相似な形はできないよ'], ['$F$ と $B$ を結ぶ線', '結ぶだけでは、平行線ができないよ。ピラミッド形がほしい']]),
          why: why('どこに平行線をひけばいいの？', `求めたいのは $${X}${Z}$ の上の比。**$${X}${Z}$ のはしの $${Z}$** から平行線をひくと、$${X}${Z}$ を1辺にもつピラミッド形ができる。`, [{ play: [d.pic.scene({ ...par, aux: [ZG], pts: 'G', fill: F2 }), d.pic.scene({ ...par, aux: [ZG], pts: 'G', fill: F1 })], ms: 1600, note: 'ピラミッド形が2つできる。1つめで比を出して、2つめで答えを出す' }]),
          fig: d.look(par),
        });
        const f2 = d.look({ ...par, fill: F2 });
        const g2: Lab[] = [{ s: 'BG', r: `${r}`, rpen: 'a', sq: true }, { s: GY, r: `${s}`, rpen: 'b', sq: true }];
        b.group({
          label: `BG：G${Y} を求める`,
          goal: `頂点 B のピラミッド形から、${YB} の分かれ方を求める`,
          desc: `$△B${Y}${W}$ で $${ZG}//${WY}$ だから、$BG:${GY}=${BZ}:${ZW}$`,
          quiz: choose(`$BG:${GY}$ は、どの比と等しい？`, `$${BZ}:${ZW}$`, [r !== s && [`$${ZW}:${BZ}$`, '$BG$ は、頂点 $B$ に近いほう。順をそろえよう'], p * s !== q * r && [`$${XY}:${YB}$`, `$BG$ と $${GY}$ は、$${YB}$ をさらに分けたものだよ`], [`$${BZ}:B${W}$`, `$B${W}$ は全体の長さ。$${GY}$ に対応するのは、残りの部分だよ`]]),
        });
        b.step(ctr(`#a{BG}:#b{${GY}}=#a{${BZ}}:#b{${ZW}}`), { label: '比の式を書く', desc: '平行線が、2つの辺を同じ比に切り分ける', why: why('なぜ、この比になるの？', `頂点 $B$ のピラミッド形で、$${ZG}//${WY}$。平行線は、**2つの辺を同じ比**に切り分ける。`, [{ fig: d.pic.scene({ ...par, aux: [ZG], pts: 'G', fill: F2, hi: [{ s: 'BG', pen: 'a' }, { s: BZ, pen: 'a' }, { s: GY, pen: 'b' }, { s: ZW, pen: 'b' }] }), note: '青どうし、だいだいどうしが対応する' }]), fig: f2, ...ghost(f2, d.pic.pts('BG' + Z), d.pic.pts('B' + Y + W), 'a') });
        b.step(ctr(`#a{BG}:#b{${GY}}=#a{${r}}:#b{${s}}`), { label: '比を書きこむ', desc: `$${YB}$ は、$G$ で $${r}:${s}$ に分かれる`, fig: d.look({ ...par, fill: F2, hi: [{ s: 'BG', pen: 'a', hot: true }, { s: GY, pen: 'b', hot: true }], labs: g2 }) });
        const same = q === sum;
        const after: Lab[] = [{ s: XY, r: `${P1}`, rpen: 'a' }, { s: GY, r: `${G1}`, rpen: 'b' }, { s: 'BG', r: `${r * m}`, rpen: 'k' }];
        /* そろえたあとは、DB 全体の印（もとの数）を消す */
        const keep = d.rings.filter((x) => ![key(YB), key(XY)].includes(key(x.s)));
        b.group({
          label: `${YB} のめもりをそろえる`,
          goal: `${XY} と ${GY} を、同じ大きさのめもりで表す`,
          desc: same ? `$${YB}$ は、○でも□でも $${q}$。もうそろっている` : `$${YB}$ は、○では $${q}$、□では $${r}+${s}=${sum}$。最小公倍数の $${L}$ にそろえる`,
          quiz: ratioQuiz(`$${XY}:${Y}G$ は、どれ？`, ans, [
            [[p, s], '○の数と□の数を、そのままならべていないかな？ めもりの大きさがちがうよ'],
            [[P1, L], `$${YB}$ 全体ではなく、$${GY}$ の部分とくらべよう`],
            [[P1, r * m], `それは $BG$ とくらべた比だよ`],
            [[G1, P1], `$${XY}$ の数を、先に書こう`],
          ]),
        });
        if (!same) b.step([ctr(`#a{${XY}}:${YB}=${p}:${q}${k > 1 ? `=#a{${P1}}:${L}` : ''}`), ctr(`BG:#b{${GY}}=${r}:${s}${m > 1 ? `=${r * m}:#b{${G1}}` : ''}`)], { label: `${YB} を ${L} にする`, desc: `${k > 1 ? `○の比は $${k}$ 倍` : '○の比はそのまま'}、${m > 1 ? `□の比は $${m}$ 倍` : '□の比はそのまま'}`, fig: lookKeep(d, keep, { ...par, hi: [{ s: XY, pen: 'a' }, { s: GY, pen: 'b' }], labs: after }), why: k > 1 ? whyScale(p, q, k) : whyScale(r, s, m) });
        b.step(ctr(`#a{${XY}}:#b{${Y}G}=#a{${P1}}:#b{${G1}}${ans[0] === P1 ? '' : `=#a{${ans[0]}}:#b{${ans[1]}}`}`), { label: '必要な2つを取り出す', desc: `同じめもりで数えたので、$${XY}$ と $${Y}G$ をくらべられる`, why: why('○と□を、そのままくらべてもいいの？', same ? `$${YB}$ が、○でも□でも同じ $${q}$ のときだけ、くらべられる。**めもり1つの大きさが同じ**だから。` : `$${YB}$ は**同じ1本の線分**なのに、○では $${q}$、□では $${sum}$。めもりの大きさがちがうと、数の大小で長さをくらべられない。`, [{ lines: [ctr(`${YB}"：○で"${q}"、□で"${sum}`)], note: same ? 'この問題では同じ数なので、そのまま使えた' : `どちらも $${L}$ にすれば、めもりがそろう` }]), fig: lookKeep(d, keep, { ...par, hi: [{ s: XY, pen: 'a', hot: true }, { s: GY, pen: 'b', hot: true }], labs: after }) });
        const f1 = lookKeep(d, keep, { ...par, fill: F1, labs: after });
        const fin: Lab[] = [...after, { s: XF, r: `${P1}`, rpen: 'a' }, { s: FZ, r: `${G1}`, rpen: 'b' }];
        b.group({
          label: `${tgt.replace(':', '：')} を求める`,
          goal: `頂点 ${X} のピラミッド形から、答えの比を出す`,
          desc: `$△${X}G${Z}$ で $${Y}F//${ZG}$ だから、$${XF}:${FZ}=${XY}:${Y}G$`,
          quiz: choose(`$${XF}:${FZ}$ は、どの比と等しい？`, `$${XY}:${Y}G$`, [[`$${XY}:${YB}$`, `平行線がつくるピラミッド形は、$B$ ではなく $G$ までだよ`], ans[0] !== ans[1] && [`$${Y}G:${XY}$`, `$${XF}$ は、頂点 $${X}$ に近いほう。順をそろえよう`]]),
        });
        b.step(ctr(`#a{${XF}}:#b{${FZ}}=#a{${XY}}:#b{${Y}G}`), { label: '比の式を書く', desc: '2つめのピラミッド形で、比を渡す', fig: f1, ...ghost(f1, d.pic.pts(X + Y + 'F'), d.pic.pts(X + 'G' + Z), 'a') });
        b.step(ctr(`#a{${XF}}:#b{${FZ}}=#a{${ans[0]}}:#b{${ans[1]}}`), { label: '比を書く', desc: 'そろえた比の数を、そのまま使う', fig: lookKeep(d, keep, { ...par, fill: F1, hi: [{ s: XF, pen: 'a', hot: true }, { s: FZ, pen: 'b', hot: true }], labs: fin }) });
        return b.done({ answer: `$${tgt}=${join(ans)}$`, check: `$${side}$ 全体は $${P1}+${G1}+${r * m}=${P1 + L}$。$${XY}:${YB}=${P1}:${L}${red(P1, L)[0] === P1 ? '' : `=${join(red(P1, L))}`}$ で、はじめの比と合っている！`, doneGoal: '補助線1本で、比がつながった！' });
      },
    };
  },
};
/** 比の印を、いくつか消して図を出す */
function lookKeep(d: Desk, keep: Lab[], l: Parameters<Desk['look']>[0]): Scene {
  const old = d.rings;
  d.rings = keep;
  const s = d.look(l);
  d.rings = old;
  return s;
}
export const LINK: Part[] = [link, line, para1, para, auxk];
