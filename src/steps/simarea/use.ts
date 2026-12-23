/* 相似の利用：量やねだんをくらべる（ピザ・すいか・容器）、何個分か、箱につめる球、地図の上の面積。
 *
 * どれも「長さの比 → 2乗か3乗かを決める → 量の比」という、同じ順で考える。 */
import { rInt, rNum } from '../../kit/vals.ts';
import { fixed, qnum } from '../../math/num.ts';
import { chooseR, chooseVal, ctr, easyStep, halfLow, LEN, nt, nv, nv2, powStep, Q, qdiv, qint, qmul, qsub, R, ratioOf, rOpt, rRatios, rVal, steps, unitStep, UserError, vals, vu, why, wrongVals, type Job, type Part, type Quiz, type Rat, type Scene, type Unit, type Vals } from './base.ts';
import { AKEY, RKEY, pv, pvQ } from './flat.ts';
import { circ, poly, seg, txt, type El } from '../../figure/scene.ts';
import { frame, pairFig, tag, W } from './figs.ts';
import { canTile3, manyFig, pair3, type Body } from './figs3.ts';
import { whyCu, whySq } from './whys.ts';

const G5 = '相似の利用';
const v0 = (q: Rat): { q: Rat; pi: boolean } => ({ q, pi: false });
type FO = { side?: [string, string]; val?: [string | undefined, string | undefined]; tags?: [number, number]; hot?: 0 | 1 | 2; tile?: boolean; top?: string; lit?: 'layer' };
/** 2乗か3乗かを決める問い */
const dirQuiz = (what: string, k: 2 | 3): Quiz => ({
  q: `${what}は、長さの比をどうした比になる？`,
  ok: k === 2 ? '2乗した比（面積の比）' : '3乗した比（体積の比）',
  ng: [
    { a: 'そのままの比', why: `長さだけが変わるわけではないよ。${what}は、いくつの方向に大きくなるかな？` },
    k === 2 ? { a: '3乗した比（体積の比）', why: '厚さ（高さ）の方向にも、同じ割合で大きくなるかな？' } : { a: '2乗した比（面積の比）', why: 'たて・よこだけでなく、高さの方向にも大きくなるよ' },
  ],
});

/* ---- どちらが得か ---- */
const SHOPS = {
  pizza: { t: 'ピザ（厚さは同じ）', n: 'ピザ', len: '直径', k: 2, q: '面積' },
  melon: { t: 'すいか', n: 'すいか', len: '直径', k: 3, q: '体積' },
  jar: { t: 'びん入りのジャム', n: 'びん入りのジャム', len: '高さ', k: 3, q: '体積' },
} as const;
type Shop = keyof typeof SHOPS;
const yen = (q: Rat): string => `${nv(q)}円`;
/** われないときは、小数第1位までの、だいたいの値 */
const about = (q: Rat): string => (100 % q.d === 0 ? `=${yen(q)}` : `≒${fixed(q, 1)}円`);
/** 「何倍」の数。小数第2位までで書けないときは、だいたいの値 */
const mul = (q: Rat): string => (100 % q.d === 0 ? ` $${nv(q)}$ ` : `約 $${fixed(q, 1)}$ `);
function readShop(v: Vals): Job {
  const s = rOpt(v, 0, ['pizza', 'melon', 'jar'] as const) as Shop,
    S = SHOPS[s],
    x = rNum(v.f[0], `小の${S.len}`, LEN),
    p = rNum(v.f[1], '小のねだん', { ...LEN, int: true }),
    y = rNum(v.f[2], `大の${S.len}`, LEN),
    q = rNum(v.f[3], '大のねだん', { ...LEN, int: true });
  if (x.n * y.d >= y.n * x.d) throw new UserError(`大の${S.len}は、小の${S.len}より大きい数にしてください`);
  const r = ratioOf([x, y], `${S.len}の比`, 30),
    [a, b] = r.n,
    [A, B] = [a ** S.k, b ** S.k],
    fair = qmul(p, Q(B, A)),
    d = qsub(q, fair).n,
    win = d < 0 ? '大' : d > 0 ? '小' : null;
  const U = (i: number): string => `${nv(r.raw[i])}'cm'`;
  const F = (o: FO): Scene => {
    const c = { a, b, side: [U(0), U(1)] as [string, string], val: [yen(p), yen(q)] as [string, string], names: ['"小"', '"大"'] as [string, string], ...o };
    return s === 'pizza' ? pairFig({ ...c, shape: 'circ', alt: `大きさのちがう、丸い${S.n}が2つ` }) : pair3({ ...c, shape: s === 'melon' ? 'ball' : 'cyl', alt: `形が同じで、大きさのちがう${S.n}が2つ` });
  };
  return {
    text: `${S.n}、${nt(x)}cm${nt(p)}円と${nt(y)}cm${nt(q)}円、どちらが得`,
    ask: { text: `${s === 'pizza' ? '厚さが同じで、大きさだけがちがう丸いピザがある。' : s === 'melon' ? '球とみてよい、大小2つのすいかがある。' : 'びんの形が相似な、大小2つのジャムがある。中身は、びんいっぱいに入っている。'}\n小は${S.len} $${U(0)}$ で $${yen(p)}$、大は${S.len} $${U(1)}$ で $${yen(q)}$。\n量のわりに安いのは、どちら？` },
    start: '量のわりに、どちらが安いかを調べる',
    solve() {
      const b0 = steps();
      b0.start([ctr(`"小 "${U(0)}"、大 "${U(1)}`)], { label: '問題の図', desc: 'くらべるのは、長さとねだんではなく、**量とねだん**', goal: '量のわりに、どちらが安いかを調べる', fig: F({}) });
      b0.add([ctr(`"${S.len}の比"=${r.easy ? '' : `${R(r.raw)}=`}${a}:${b}`)], {
        label: '長さの比を求める',
        goal: '量をくらべるために、まず長さの比を求める',
        desc: `小と大の${S.len}の比は $${a}:${b}$`,
        why: why('なぜ、長さから始めるの？', `形が同じ（相似）なら、**1つの長さの比**だけで、面積の比も体積の比も分かる。`, [{ fig: F({ side: [String(a), String(b)] }), note: `くらべる長さは、${S.len}でなくてもよい` }]),
        quiz: chooseR(`${S.len}の比（小:大）は、どれ？`, [a, b], [[[b, a], '順番が逆になっているよ'], [[a * a, b * b], 'まずは、長さの比をそのまま簡単にしよう'], halfLow(r), [[a, a + b], 'たさなくてよいよ。2つの長さを、そのままくらべよう']]),
        fig: F({ side: [String(a), String(b)] }),
      });
      powStep(b0, { L: '"小の量":"大の量"', a, b, k: S.k, what: S.q, goal: `長さの比から、${S.q}（量）の比を求める`, rule: true, figs: [F({ side: [String(a), String(b)], tile: true, hot: 2 }), F({ side: [String(a), String(b)], tile: true, tags: [A, B] })], why: S.k === 2 ? whySq(a, b, 'circ') : whyCu(a, b) });
      const f = unitStep(b0, {
        from: { name: '小のねだん', n: A, v: v0(p) },
        to: { name: '小と同じ割合にしたときの、大のねだん', n: B },
        unit: 'yen',
        what: 'ねだん',
        label: '同じ割合のねだんを出す',
        goal: '大が、小と同じ割合なら何円かを求める',
        ng: [[qmul(p, Q(b, a)), '長さの比で計算しているよ。量の比を使おう'], [qmul(p, Q(b ** (5 - S.k), a ** (5 - S.k))), S.k === 2 ? '3乗の比で計算しているよ。厚さは同じだから、面積の比だね' : '2乗の比で計算しているよ。高さの方向にも、大きくなるね'], [q, 'それは、実際のねだん。小と同じ割合なら、いくらになるかな？']],
        figs: (st, one, g) => F({ side: [String(a), String(b)], tags: [A, B], ...(st === 'one' ? { hot: 0 as const, top: `"量の1つ分は "${nv(one.q)}円` } : { hot: 1 as const, top: `"同じ割合なら、大は "${nv(g.q)}円` }) }),
      });
      b0.add([ctr(win ? `"実際のねだん "${yen(q)}${d < 0 ? '<' : '>'}${yen(f.q)}` : `"実際のねだん "${yen(q)}=${yen(f.q)}`)], {
        label: '実際のねだんとくらべる',
        goal: '大の実際のねだんが、高いか安いかを見る',
        desc: win ? `同じ割合なら $${yen(f.q)}$。実際は $${yen(q)}$ だから、大は${d < 0 ? '割安' : '割高'}` : '同じ割合のねだんと、ぴったり同じ。どちらも得とはいえない',
        why: why('なぜ、これでくらべられるの？', '量がちがうままでは、ねだんだけを見てもくらべられない。**同じ量にそろえて**、ねだんをくらべている。', [{ lines: [ctr(`"量 ${B} のねだん（小の割合） "${yen(f.q)}`), ctr(`"量 ${B} のねだん（大） "${yen(q)}`)], note: '同じ量どうしなら、安いほうが得' }], `ねだんが${mul(qdiv(q, p))}倍、長さが${mul(Q(b, a))}倍、とくらべてはいけない。くらべるのは、**量**が何倍か。`),
        quiz: [{ q: '量のわりに安いのは、どちら？', ok: win ?? 'どちらも同じ', ng: ['小', '大', 'どちらも同じ'].filter((t) => t !== (win ?? 'どちらも同じ')).map((t) => ({ a: t, why: `大の実際のねだんと、同じ割合のねだんを、もう一度見くらべよう` })) }],
        fig: F({ tags: [A, B], hot: win === '大' ? 1 : win === '小' ? 0 : 2, top: win ? `"${win}が得"` : '"どちらも同じ割合"' }),
        fresh: true,
      });
      return b0.done({
        answer: win ? `${win}のほうが得（量のわりに安い）` : 'どちらも同じ割合',
        check: `「量の1つ分」のねだんでくらべても、小は $${nv(p)}÷${A}${about(qdiv(p, Q(A)))}$、大は $${nv(q)}÷${B}${about(qdiv(q, Q(B)))}$。${win ? `${win}のほうが安い！` : '同じになる！'}`,
        doneGoal: 'どちらが得かが分かった！',
      });
    },
  };
}

/* ---- 小の量から、大の量 ---- */
const USES = {
  water: { t: '容積（いっぱいの水の量 mL）', n: '容積', u: 'mL', k: 3, body: 'cyl', th: '容器', ver: '容積は、容器の中いっぱいに入る水の**体積**' },
  mass: { t: '重さ（g）', n: '重さ', u: 'g', k: 3, body: 'cone', th: '鉄の置き物', ver: '同じ材料なら、重さは**体積**に比例する' },
  paint: { t: '表面にぬるペンキの量（mL）', n: '表面にぬるペンキの量', u: 'mL', k: 2, body: 'pyr', th: '置き物', ver: 'ペンキをぬるのは表面。同じ厚さにぬるので、量は**表面積**に比例する' },
  paper: { t: 'まわりにはる紙の面積（cm²）', n: 'まわりにはる紙の面積', u: 'cm2', k: 2, body: 'cube', th: '箱', ver: '紙をはるのは、まわりの面。必要な紙は**表面積**と同じ' },
} as const;
type Use = keyof typeof USES;
function readUse(v: Vals): Job {
  const s = rOpt(v, 0, ['water', 'mass', 'paint', 'paper'] as const) as Use,
    S = USES[s],
    r = rRatios(v, [0, 1], '高さの比', 30),
    val = rVal(v.f[2], S.n),
    [a, b] = r.n,
    [A, B] = [a ** S.k, b ** S.k],
    U = (i: number): string => `${nv(r.raw[i])}'cm'`,
    unit = S.u as Unit,
    W1 = S.k === 3 ? '体積' : '表面積';
  if (a === b) throw new UserError('2つの高さが同じだと、量も同じになります。ちがう高さにしてください');
  const F = (o: FO & { skin?: boolean }, g?: string): Scene => pair3({ a, b, shape: S.body as Body, side: [U(0), U(1)], val: [vu(val, unit), g ?? '"?"'], ...o });
  return {
    text: `高さ${nt(r.raw[0])}cmと${nt(r.raw[1])}cmの相似な${S.th}、${S.n}`,
    ask: { text: `形が相似で、大きさのちがう2つの${S.th} P、Q がある。高さは、P が $${U(0)}$、Q が $${U(1)}$。\nP の${S.n}が $${vu(val, unit)}$ のとき、Q の${S.n}を求めよう。` },
    start: `Q の${S.n}を求める`,
    solve() {
      const b0 = steps();
      b0.start([ctr(`"高さ："${U(0)}"と"${U(1)}`)], { label: '問題の図', desc: `${S.n}が、長さ・面積・体積のどれと同じように変わるかを考える`, goal: `Q の${S.n}を求める`, fig: F({}) });
      if (!r.easy) easyStep(b0, r, { L: '"高さの比"', name: '高さの比', fig: F({ side: [String(a), String(b)] }) });
      b0.group({ label: '2乗か3乗かを決める', goal: `${S.n}は、何の比と同じになるかを考える`, desc: `${S.ver}。だから、相似比の $${S.k}$ 乗の比になる`, quiz: dirQuiz(S.n, S.k) });
      const L = `"P の量":"Q の量"`;
      b0.step([ctr(`${L}=${a}^${S.k}:${b}^${S.k}`)], { label: `相似比を${S.k}乗する`, desc: S.ver, why: S.k === 3 ? whyCu(a, b) : whySkin2(a, b), fig: F({ side: [String(a), String(b)], hot: 2, skin: S.k === 2 }) });
      b0.step([ctr(`${L}=${A}:${B}`)], { label: `${S.k}乗を計算する`, desc: `$${a}^${S.k}=${A}$、$${b}^${S.k}=${B}$`, fig: F({ side: [String(a), String(b)], tags: [A, B], skin: S.k === 2 }) });
      const got = unitStep(b0, {
        from: { name: 'P の量', n: A, v: val },
        to: { name: `Q の${S.n}`, n: B },
        unit,
        what: '量',
        label: 'Q の量を求める',
        ng: [[qmul(val.q, Q(b, a)), '長さの比で計算しているよ'], [qmul(val.q, Q(b ** (5 - S.k), a ** (5 - S.k))), S.k === 3 ? '2乗の比で計算しているよ。中身は、体積だね' : '3乗の比で計算しているよ。ぬったりはったりするのは、面だね']],
        figs: (st, one, g) => F({ side: [String(a), String(b)], tags: [A, B], hot: st === 'one' ? 0 : 1, skin: S.k === 2, ...(st === 'one' ? { top: `"比の1つ分は "${vu(one, unit)}` } : {}) }, st === 'got' ? vu(g, unit) : undefined),
      });
      return b0.done({ answer: `$${vu(got, unit)}$`, check: `Q の高さは P の $${nv2(Q(b, a))}$ 倍。${W1}は $${nv2(Q(B, A))}$ 倍だから、$${nv(val.q)}×${nv2(Q(B, A))}=${nv(got.q)}$ で合っている！`, doneGoal: '量が求められた！' });
    },
  };
}
const whySkin2 = (a: number, b: number): ReturnType<typeof why> =>
  why('なぜ、体積ではなく表面積で考えるの？', 'ぬる・はるのは、立体の**表面だけ**だから。中身がどれだけあるかは、関係ない。', [
    { fig: pair3({ a, b, shape: 'cube', side: [String(a), String(b)], tile: true, skin: true }), note: `面は、たてとよこの2つの方向に大きくなる。だから $${a}^2:${b}^2$` },
  ], '「立体だから3乗」と決めつけないようにしよう。**何の量なのか**で決まる。');

/* ---- 何個分・何杯分 ---- */
const CUPS = {
  cup: { t: '水をくむ：大は小の何杯分？', body: 'cyl', len: '高さ', th: 'カップ' },
  melt: { t: '鉄の球をとかす：小は何個？', body: 'ball', len: '直径', th: '鉄の球' },
  dice: { t: '立方体：大は小の何個分？', body: 'cube', len: '1辺', th: '立方体' },
} as const;
type Cup = keyof typeof CUPS;
function readCup(v: Vals): Job {
  const s = rOpt(v, 0, ['cup', 'melt', 'dice'] as const) as Cup,
    S = CUPS[s],
    x = rNum(v.f[0], `小の${S.len}`, LEN),
    y = rNum(v.f[1], `大の${S.len}`, LEN);
  if (x.n * y.d >= y.n * x.d) throw new UserError(`大の${S.len}は、小の${S.len}より大きい数にしてください`);
  const r = ratioOf([x, y], `${S.len}の比`, 30),
    [a, b] = r.n,
    [A, B] = [a ** 3, b ** 3],
    n = Q(B, A),
    whole = n.d === 1,
    fl = Math.floor(B / A),
    unit = s === 'cup' ? '杯' : '個';
  const U = (i: number): string => `${nv(r.raw[i])}'cm'`;
  const F = (o: FO): Scene => pair3({ a, b, shape: S.body as Body, side: [U(0), U(1)], names: ['"小"', '"大"'], ...o });
  const ask = { cup: '小さいカップで水を運んで、空の大きいカップに入れる。何杯で、大きいカップがいっぱいになる？', melt: '大きい球1個をとかして、小さい球を作る。小さい球は、何個できる？', dice: '大きい立方体の体積は、小さい立方体の何個分？' }[s];
  const ans = whole ? `$${B / A}$${unit}` : s === 'cup' ? `$${fl + 1}$杯目でいっぱいになる` : s === 'melt' ? `$${fl}$個できる（少しあまる）` : `$${nv2(n)}$個分`;
  return {
    text: `${S.len}${nt(x)}cmと${nt(y)}cmの${s === 'cup' ? '相似な' : ''}${S.th}、${s === 'cup' ? '何杯分' : '何個分'}`,
    ask: { text: `${s === 'cup' ? '形が相似な、大小2つのカップ' : `大小2つの${S.th}`}がある。${S.len}は、小が $${U(0)}$、大が $${U(1)}$。\n${ask}` },
    start: `大は、小の何${unit}分かを求める`,
    solve() {
      const b0 = steps();
      b0.start([ctr(`"${S.len}："${U(0)}"と"${U(1)}`)], { label: '問題の図', desc: `何${unit}分かは、**体積**が何倍かで決まる`, goal: `大は、小の何${unit}分かを求める`, fig: F({}) });
      b0.add([ctr(`"相似比"=${r.easy ? '' : `${R(r.raw)}=`}${a}:${b}`)], {
        label: '相似比を求める',
        goal: `${S.len}の比から、相似比を求める`,
        desc: `小と大の相似比は $${a}:${b}$`,
        quiz: chooseR('相似比（小:大）は、どれ？', [a, b], [[[b, a], '順番が逆になっているよ'], [[a ** 3, b ** 3], '3乗するのは、このあと。まずは長さの比から'], halfLow(r), [[a, a + b], 'たさなくてよいよ。2つの長さを、そのままくらべよう']]),
        fig: F({ side: [String(a), String(b)] }),
      });
      powStep(b0, { L: '"小の体積":"大の体積"', a, b, k: 3, what: '体積', q: '小と大の体積の比は、どれ？', figs: [F({ side: [String(a), String(b)], tile: true, lit: 'layer' }), F({ side: [String(a), String(b)], tile: true, tags: [A, B] })], why: whyCu(a, b) });
      b0.add([ctr(`${B}÷${A}=${whole ? B / A : `${nv2(n)}`}`)], {
        label: `何${unit}分かを求める`,
        goal: '大の体積を、小の体積でわる',
        desc: whole ? `大の $${B}$ は、小の $${A}$ の $${B / A}$ 倍。だから $${B / A}$${unit}分` : `$${B}÷${A}$ はわりきれない。$${fl}$${unit}では足りず、$${fl + 1}$${unit}では多い`,
        why: why('なぜ、わり算になるの？', `「大の中に、小がいくつ入るか」を調べているから。`, [{ lines: [ctr(`${A}×□=${B}`), ctr(`□=${B}÷${A}`)] }], `長さが $${nv2(Q(b, a))}$ 倍だから $${nv2(Q(b, a))}$${unit}、とはならないよ。`),
        quiz: chooseVal(`大は、小の何${unit}分？`, `$${nv2(n)}$`, [[`$${nv2(Q(b, a))}$`, '長さは、その倍率。体積は、3つの方向に大きくなるよ'], [`$${nv2(Q(b * b, a * a))}$`, 'それは面積の倍率だよ'], [`$${nv2(Q(3 * b, a))}$`, '3倍ではなく、3回かけよう'], [`$${nv2(Q(B - A, A))}$`, 'ひき算ではなく、わり算をしよう']]),
        /* わりきれるときは、小さい立体をじっさいにならべて見せる */
        fig: whole && b <= 4 ? manyFig(S.body as Body, b, `大1${unit} ＝ 小${B}${unit}分`) : F({ side: [String(a), String(b)], tile: true, tags: [A, B], hot: 1, top: whole ? `"大は、小の${B / A}${unit}分"` : `"${fl}${unit}より多く、${fl + 1}${unit}より少ない"` }),
        fresh: true,
      });
      if (!whole && s !== 'dice')
        b0.add([ctr(s === 'cup' ? `"${fl}杯では足りない → ${fl + 1}杯目でいっぱい"` : `"${fl}個できて、少しあまる"`)], {
          label: '場面に合わせて答える',
          goal: '整数になおして、場面に合う答えにする',
          desc: s === 'cup' ? `$${fl}$杯ではまだいっぱいにならない。$${fl + 1}$杯目のとちゅうで、いっぱいになる` : `$${fl + 1}$個めを作るには、鉄が足りない`,
          quiz: [{ q: '場面に合う答えは、どれ？', ok: s === 'cup' ? `$${fl + 1}$杯目でいっぱい` : `$${fl}$個`, ng: [{ a: s === 'cup' ? `$${fl}$杯目でいっぱい` : `$${fl + 1}$個`, why: s === 'cup' ? 'まだ、少し足りないよ' : '最後の1個には、鉄が足りないよ' }] }],
          fig: F({ hot: 1 }),
          fresh: true,
        });
      return b0.done({
        answer: ans,
        check: s === 'dice' && whole ? `1辺に小さい立方体が $${b / a}$個ずつならぶ。$${b / a}×${b / a}×${b / a}=${B / A}$ で、合っている！` : `長さは $${nv2(Q(b, a))}$ 倍。たて・よこ・高さがどれも $${nv2(Q(b, a))}$ 倍だから、体積は $${nv2(Q(b, a))}×${nv2(Q(b, a))}×${nv2(Q(b, a))}=${nv2(n)}$ 倍で合っている！`,
        doneGoal: `何${unit}分かが分かった！`,
      });
    },
  };
}

/* ---- 箱につめる球 ---- */
function boxFig(n: readonly [number, number], o: { tags?: [number | string, number | string]; hot?: 0 | 1 | 2; val?: [string, string]; row?: boolean } = {}): Scene {
  const s = 126,
    els: El[] = [],
    X = [22, W - 22 - s],
    y = 58;
  n.forEach((k, i) => {
    const id = i ? 'q' : 'p',
      pen = i ? 'b' : 'a',
      u = s / k;
    els.push(poly(id, [[X[i], y], [X[i] + s, y], [X[i] + s, y + s], [X[i], y + s]], { w: 2.4, ...(o.hot === i || o.hot === 2 ? { hot: true } : {}) }));
    for (let r = 0; r < k; r++) for (let c = 0; c < k; c++) els.push(circ(`${id}${r}_${c}`, [X[i] + u * (c + 0.5), y + u * (r + 0.5)], u / 2 - 0.6, { pen: o.row && r === 0 ? 'e' : pen, fill: o.row && r === 0 ? 0.4 : 0.2, w: k > 5 ? 1.2 : 1.8 }));
    els.push(txt(`${id}n`, [X[i] + s / 2, y + s + 12], i ? 'イ' : 'ア', { pen, size: 15, bold: true }));
    if (o.val) els.push(txt(`${id}v`, [X[i] + s / 2, y - 13], o.val[i], { pen: 'c', size: 14, bold: true }));
    if (o.tags) els.push(...tag(`${id}t`, [X[i] + s / 2, 15], o.tags[i], { pen }));
  });
  return frame(els, y + s + 22, '同じ大きさの箱を正面から見た図。アとイの球が、たてよこにきちんとならんでいる');
}
/** 箱に入る球の数は、なぜ「1列の数」を3回かけるか */
function whyBox(n: readonly [number, number]): ReturnType<typeof why> {
  const own = canTile3(n[0], n[1]),
    [x, y] = own ? n : [2, 3],
    f = (lit: 'one' | 'row' | 'layer' | undefined, top: string): Scene => pair3({ a: x, b: y, shape: 'cube', tile: true, lit, top, side: [`"1列に${x}個"`, `"1列に${y}個"`], names: own ? ['"ア"', '"イ"'] : ['"1列に2個の箱"', '"1列に3個の箱"'] });
  return why('なぜ、1列の数を3回かけるの？', '球を1個ずつ、**ぴったり入る小さい立方体**に入れて考える。1列 → 1だん → 箱全体、と数えると、同じ数を**3回**かけることになる。', [
    { play: [f('one', '"小さい立方体1つに、球が1個"'), f('row', `"1列：${x}個 と ${y}個"`), f('layer', `"1だん：${x * x}個 と ${y * y}個"`), f(undefined, `"箱全体：${x ** 3}個 と ${y ** 3}個"`)], note: `$${x}×${x}×${x}=${x ** 3}$、$${y}×${y}×${y}=${y ** 3}$` },
  ], '正面から見える数だけを数えないように。奥にも、同じ数だけならんでいる。');
}
function readBox(v: Vals): Job {
  const s = rNum(v.f[0], '箱の1辺', LEN),
    d = [rNum(v.f[1], 'アの直径', LEN), rNum(v.f[2], 'イの直径', LEN)];
  const n = d.map((x, i) => {
    const k = qdiv(s, x);
    if (!qint(k)) throw new UserError(`${'アイ'[i]}の球が、箱にぴったりならびません。箱の1辺をわりきれる直径にしてください`);
    if (k.n > 10) throw new UserError(`${'アイ'[i]}の球が小さすぎます。1列に 10個までになる直径にしてください`);
    return k.n;
  }) as [number, number];
  if (n[0] === n[1]) throw new UserError('アとイの直径が同じです。ちがう直径にしてください');
  const r = ratioOf(d, '直径の比'),
    [a, b] = r.n,
    N = n.map((x) => x ** 3),
    T = [N[0] * a ** 3, N[1] * b ** 3];
  const V: [string, string] = [`"直径 "${nv(d[0])}'cm'`, `"直径 "${nv(d[1])}'cm'`];
  const cu = ([`${n[0]}^3`, `${n[1]}^3`] as const);
  return {
    text: `1辺${nt(s)}cmの箱に直径${nt(d[0])}cmと${nt(d[1])}cmの球をつめる`,
    ask: { text: `1辺が $${nv(s)}'cm'$ の立方体の箱が2つある。アの箱には直径 $${nv(d[0])}'cm'$ の球を、イの箱には直径 $${nv(d[1])}'cm'$ の球を、たて・よこ・高さにきちんとならべて、いっぱいにつめる。\n球の体積の合計は、アとイでどちらが大きい？` },
    start: '球の体積の合計をくらべる',
    solve() {
      const b0 = steps();
      b0.start([ctr(`"ア "${V[0]}"、イ "${V[1]}`.replace(/""/g, ''))], { label: '問題の図', desc: '箱を正面から見た図。まず、どちらが多く入りそうか予想してみよう', goal: '球の体積の合計をくらべる', fig: boxFig(n, { val: V }) });
      b0.group({
        label: '球の個数を求める',
        goal: '箱に入る球の数を、それぞれ求める',
        desc: `アは $${n[0]}^3=${N[0]}$（個）、イは $${n[1]}^3=${N[1]}$（個）`,
        quiz: chooseVal(`${n[0] > n[1] ? 'ア' : 'イ'}の箱に入る球は、何個？`, `$${Math.max(...N)}$個`, [[`$${Math.max(...n) ** 2}$個`, 'それは、正面から見える数。奥にもならんでいるよ'], [`$${Math.max(...n) * 3}$個`, 'たて・よこ・高さの数を、かけ合わせよう'], [`$${Math.max(...n)}$個`, 'それは、1列の数だよ']]),
      });
      b0.step([ctr(`"1列："${nv(s)}÷${nv(d[0])}=${n[0]}"、"${nv(s)}÷${nv(d[1])}=${n[1]}`)], { label: '1列の個数を求める', desc: '箱の1辺の中に、直径がいくつ入るか', fig: boxFig(n, { val: V, row: true }), fresh: true });
      b0.step([ctr(`"全部："${cu[0]}=${N[0]}"、"${cu[1]}=${N[1]}`)], { label: '全部の個数を求める', desc: 'たて・よこ・高さに、同じ数ずつならぶので、3回かける', why: whyBox(n), fig: boxFig(n, { val: V, tags: N as [number, number] }), fresh: true });
      powStep(b0, { L: '"ア1個":"イ1個"', a, b, k: 3, what: '体積', q: 'アとイの球、1個の体積の比は？', goal: '球1個の、体積の比を求める', figs: [boxFig(n, { val: [String(a), String(b)], hot: 2 }), boxFig(n, { val: [String(a), String(b)] })], why: whyCu(a, b) });
      b0.add([ctr(`"合計の比"=${a ** 3}×${N[0]}:${b ** 3}×${N[1]}`), ctr(`=${T[0]}:${T[1]}=1:1`)], {
        label: '合計の体積をくらべる',
        goal: '1個の体積の比に、個数をかける',
        desc: 'どちらも同じ数になる。球の体積の合計は、**等しい**',
        why: why('なぜ、ちょうど同じになるの？', '直径を $[1/k]$ にすると、1個の体積は $[1/k^3]$、入る個数は $k^3$ 倍。**かけると $1$** になって、打ち消し合う。', [{ fig: boxFig([1, 2], { val: ['"1個"', '"8個（1個は "[1/8]"）"'] }), note: 'たとえば、直径を半分にすると、1個の体積は $[1/8]$ で、個数は8倍' }], '小さい球のほうが、すきまが少ないように見えるけれど、すきまの合計も同じになる。'),
        quiz: [{ q: '球の体積の合計は、どちらが大きい？', ok: '同じ', ng: [{ a: 'ア', why: '1個の体積の比と、個数の比を、かけ合わせてみよう' }, { a: 'イ', why: '1個の体積の比と、個数の比を、かけ合わせてみよう' }] }],
        fig: boxFig(n, { val: ['"合計は同じ"', '"合計は同じ"'], hot: 2 }),
        fresh: true,
      });
      return b0.done({ answer: '体積の合計は同じ', check: `箱を小さい立方体に分けて見ると、どの球も、自分がぴったり入る立方体の中で**同じ割合**をしめている。だから、箱全体でも同じ割合になる！`, doneGoal: '体積の合計がくらべられた！' });
    },
  };
}

/* ---- 地図の上の面積 ---- */
function mapFig(o: { a: string; m?: string; one?: string; got?: string; hot?: 0 | 1 }): Scene {
  const els: El[] = [
    poly('mp', [[24, 40], [118, 40], [118, 128], [24, 128]], { pen: 'g', w: 1.4, dash: true }),
    poly('m1', [[52, 66], [90, 66], [90, 102], [52, 102]], { pen: 'a', fill: 0.26, w: 2.4, ...(o.hot === 0 ? { hot: true } : {}) }),
    txt('mt', [71, 142], '"地図"', { size: 14, pen: 'a', bold: true }),
    txt('ma', [71, 54], o.m ?? "1'cm'", { size: 14, pen: 'c', bold: true }),
    txt('mb', [71, 24], o.a, { size: 14, pen: 'a', bold: true }),
    seg('ar', [130, 84], [164, 84], { ends: '>', pen: 'g', w: 2 }),
    poly('r1', [[182, 40], [282, 40], [282, 132], [182, 132]], { pen: 'b', fill: 0.2, w: 2.4, ...(o.hot === 1 ? { hot: true } : {}) }),
    txt('rt', [232, 146], '"実際"', { size: 14, pen: 'b', bold: true }),
  ];
  if (o.one) els.push(txt('ra', [232, 52], o.one, { size: 14, pen: 'c', bold: true }));
  els.push(txt('rb', [232, 24], o.got ?? '"?"', { size: 14, pen: 'b', bold: true }));
  return frame(els, 158, '左に地図の上の小さい正方形、右に実際の土地の大きい正方形');
}
function readMap(v: Vals): Job {
  const n = rInt(v.f[0], '縮尺の分母', { min: 100, max: 1000000 }),
    s = rNum(v.f[1], '地図の上の面積', { pos: true, max: 1000 });
  const m = Q(n, 100),
    one = qmul(m, m),
    got = qmul(s, one),
    km = qdiv(got, Q(1000000)),
    big = qnum(got) >= 100000 && 10000 % km.d === 0;
  const M = (q: Rat): string => `${big1(q)}'m'`,
    M2 = (q: Rat): string => `${big1(q)}'m'^2`,
    K2 = `${nv(km)}'km'^2`;
  if (10000 % one.d !== 0 || 10000 % got.d !== 0) throw new UserError('小数が細かくなりすぎます。縮尺の分母を 100、500、25000 のような数にしてください');
  const A = `${nv(s)}'cm'^2`;
  return {
    text: `縮尺1/${n}の地図で${nt(s)}cm²の土地の、実際の面積`,
    ask: { text: `縮尺 $[1/${n}]$ の地図の上で、面積が $${A}$ の土地がある。\n実際の面積は、何 $'m'^2$？` },
    start: '実際の土地の面積を求める',
    solve() {
      const b0 = steps();
      b0.start([ctr(`"縮尺 "[1/${n}]"、地図の上で "${A}`)], { label: '問題の図', desc: '縮尺は、**長さ**の比。面積の比ではないことに注意', goal: '実際の土地の面積を求める', fig: mapFig({ a: A }) });
      b0.add([ctr(`1'cm' → ${n}'cm'=${M(m)}`)], {
        label: '1 cm の実際の長さ',
        goal: '地図の 1 cm が、実際は何 m かを求める',
        desc: `実際の長さは、地図の $${n}$ 倍。$${n}'cm'$ は $${M(m)}$`,
        why: why('縮尺って、何の比？', `縮尺 $[1/${n}]$ は、地図と実際の**相似比**が $1:${n}$ ということ。`, [{ lines: [ctr(`1'm'=100'cm'`), ctr(`${n}÷100=${big1(m)}`)], note: 'cm を m になおすには、100 でわる' }]),
        quiz: chooseVal('地図の $1\'cm\'$ は、実際は何 m？', `$${M(m)}$`, [[`$${M(qdiv(m, Q(10)))}$`, `$1'm'$ は $100'cm'$ だよ`], [`$${M(Q(n))}$`, 'cm のままになっているよ。m になおそう'], [`$${M(qmul(m, Q(10)))}$`, `$1'm'$ は $100'cm'$ だよ`]]),
        fig: mapFig({ a: A, one: M(m), hot: 0 }),
        fresh: true,
      });
      b0.add([ctr(`1'cm'^2 → ${big1(m)}×${big1(m)}=${M2(one)}`)], {
        label: '1 cm² の実際の面積',
        goal: '地図の 1 cm² が、実際は何 m² かを求める',
        desc: `$1'cm'^2$ は、1辺 $1'cm'$ の正方形。実際は、1辺 $${M(m)}$ の正方形`,
        why: why('なぜ、2回かけるの？', '地図の正方形は、**たてもよこも**実際より小さくかかれている。もどすときは、たてで1回、よこで1回。', [{ play: [mapFig({ a: "1'cm'^2" }), mapFig({ a: "1'cm'^2", one: M(m) }), mapFig({ a: "1'cm'^2", one: M(m), got: M2(one), hot: 1 })] }], `長さが $${n}$ 倍なら、面積は $${n}^2$ 倍。$${n}$ 倍ではない。`),
        quiz: chooseVal('地図の $1\'cm\'^2$ は、実際は何 $\'m\'^2$？', `$${M2(one)}$`, [[`$${M2(m)}$`, '1辺の長さのままだよ。正方形の面積は、どう求める？'], [`$${M2(qmul(m, Q(2)))}$`, '2倍ではなく、たて × よこ だよ'], [`$${M2(qmul(m, Q(4)))}$`, 'それは、まわりの長さの計算だよ']]),
        fig: mapFig({ a: A, one: M(m), hot: 1 }),
        fresh: true,
      });
      b0.group({
        label: '実際の面積を求める',
        goal: `${nt(s)} cm² 分の、実際の面積を求める`,
        desc: `$1'cm'^2$ の $${nv(s)}$ 倍で $${M2(got)}$`,
        quiz: chooseVal('実際の面積は、どれ？', `$${M2(got)}$`, wrongVals(v0(got), 'cm2', [[qmul(s, m), '長さの比のまま計算しているよ'], [qmul(qmul(s, s), one), '面積の数は、2乗しなくてよいよ'], [one, `それは、$1'cm'^2$ の分だよ`], [qmul(got, Q(2)), 'かけ算を、もう一度たしかめよう']]).map(([t, w]) => [`$${M2(qOf(t))}$`, w])),
      });
      b0.step([ctr(`${big1(one)}×${nv(s)}=${M2(got)}`)], { label: '面積をかける', desc: `地図の上で $${A}$ だから、$${nv(s)}$ 倍する`, fig: mapFig({ a: A, one: M(m), got: M2(got), hot: 1 }), fresh: true });
      if (big) b0.step([ctr(`${M2(got)}=${K2}`)], { label: 'km² になおす', desc: `$1'km'^2=1000'm'×1000'm'=1000000'm'^2$`, fig: mapFig({ a: A, one: M(m), got: K2, hot: 1 }) });
      return b0.done({
        answer: `$${M2(got)}$${big ? `（$${K2}$）` : ''}`,
        check: `逆にもどしてみる。1辺 $${M(m)}$ の正方形が $${nv(s)}$個分で $${M2(got)}$。地図では、その正方形が1辺 $1'cm'$ だから、$${A}$ にもどる！`,
        doneGoal: '実際の面積が求められた！',
      });
    },
  };
}
/** 大きい数（コンマは、式の中では使わない） */
const big1 = (q: Rat): string => nv(q);
/** 「$12'cm'^2$」から、数だけを取り出す（単位をつけかえるため） */
const qOf = (t: string): Rat => {
  const m = /^\$(?:\[(\d+)\/(\d+)\]|(\d+)(?:\.(\d+))?)/.exec(t)!;
  if (m[1]) return Q(Number(m[1]), Number(m[2]));
  const d = m[4]?.length ?? 0;
  return Q(Number(m[3] + (m[4] ?? '')), 10 ** d);
};

const num = (q: Rat): number => q.n / q.d;
export const USE: Part[] = [
  {
    kind: {
      k: 'shop',
      name: 'どちらが得か',
      group: G5,
      sub: 'ピザ・すいか・びんの、量とねだん',
      form: '形が同じ {a}\n小：{0} cm で {1} 円\n大：{2} cm で {3} 円\nどちらが得？',
      f: [{ name: '小の長さ', ...RKEY }, { name: '小のねだん', ops: '', size: 'm' }, { name: '大の長さ', ...RKEY }, { name: '大のねだん', ops: '', size: 'm' }],
      o: [{ name: '品物', items: (Object.keys(SHOPS) as Shop[]).map((k) => ({ v: k, t: SHOPS[k].t })) }],
      ex: [vals('shop', [20, 1200, 30, 2400], ['pizza']), vals('shop', [16, 1600, 24, 4800], ['melon']), vals('shop', [6, 320, 9, 1150], ['jar'])],
      note: 'cm は、ピザとすいかは直径、びんは高さ',
      preview: (v) =>
        pv(() => {
          const [x, y] = [num(rNum(v.f[0], 'x', LEN)), num(rNum(v.f[2], 'y', LEN))],
            c = { a: x, b: y, names: ['"小"', '"大"'] as [string, string] };
          return v.o[0] === 'pizza' ? pairFig({ ...c, shape: 'circ' }) : pair3({ ...c, shape: v.o[0] === 'melon' ? 'ball' : 'cyl' });
        }),
    },
    read: readShop,
  },
  {
    kind: {
      k: 'use',
      name: '相似な物の量',
      group: G5,
      sub: '水・重さ・ペンキ・紙。2乗か3乗か',
      form: '形が相似な2つの物 P、Q\n高さは、P が {0} cm、\nQ が {1} cm\nP の {a} が {2}\nQ では？',
      f: [{ name: 'P の高さ', ...RKEY }, { name: 'Q の高さ', ...RKEY }, { name: 'P の量', ...AKEY, keys: ['frac'] }],
      o: [{ name: '量', items: (Object.keys(USES) as Use[]).map((k) => ({ v: k, t: USES[k].t })) }],
      ex: [vals('use', [10, 15, 240], ['water']), vals('use', [6, 12, 50], ['paint']), vals('use', [20, 10, 1600], ['mass'])],
      preview: (v) => pv(() => pair3({ a: num(rNum(v.f[0], 'x', LEN)), b: num(rNum(v.f[1], 'y', LEN)), shape: USES[v.o[0] as Use].body as Body, side: [`${nv(rNum(v.f[0], 'x', LEN))}'cm'`, `${nv(rNum(v.f[1], 'y', LEN))}'cm'`] })),
    },
    read: readUse,
  },
  {
    kind: {
      k: 'cup',
      name: '何杯分・何個分',
      group: G5,
      sub: 'カップ・とかした球・立方体',
      form: '小 {0} cm、大 {1} cm\n{a}',
      f: [{ name: '小の長さ', ...RKEY }, { name: '大の長さ', ...RKEY }],
      o: [{ name: '場面', items: (Object.keys(CUPS) as Cup[]).map((k) => ({ v: k, t: CUPS[k].t })) }],
      ex: [vals('cup', [5, 10], ['cup']), vals('cup', [4, 12], ['melt']), vals('cup', [6, 9], ['cup']), vals('cup', [2, 8], ['dice'])],
      note: '長さは、カップは高さ、球は直径、立方体は1辺',
      preview: (v) => pv(() => pair3({ a: num(rNum(v.f[0], 'x', LEN)), b: num(rNum(v.f[1], 'y', LEN)), shape: CUPS[v.o[0] as Cup].body as Body, names: ['"小"', '"大"'] })),
    },
    read: readCup,
  },
  {
    kind: {
      k: 'box',
      name: '箱につめる球',
      group: G5,
      sub: '大きい球と小さい球、体積の合計',
      form: '1辺 {0} cm の立方体の箱に、\n球をきちんとならべてつめる\nア：直径 {1} cm の球\nイ：直径 {2} cm の球\n体積の合計は、どちらが大きい？',
      f: [{ name: '箱の1辺', ...RKEY }, { name: 'アの直径', ...RKEY }, { name: 'イの直径', ...RKEY }],
      ex: [vals('box', [12, 6, 4]), vals('box', [20, 10, 5]), vals('box', [12, 12, 4])],
      preview: pvQ(readBox),
    },
    read: readBox,
  },
  {
    kind: {
      k: 'map',
      name: '地図の上の面積',
      group: G5,
      sub: '縮尺から、実際の面積',
      form: '縮尺が {0} 分の1 の地図で、\n面積 {1} cm² の土地の、\n実際の面積は？',
      f: [{ name: '縮尺の分母', ops: '', size: 'm' }, { name: '地図の上の面積', ...RKEY }],
      ex: [vals('map', [1000, 6]), vals('map', [25000, 4]), vals('map', [500, '2.5'])],
      note: '縮尺 1/25000 なら、25000 と入れる',
      preview: pvQ(readMap),
    },
    read: readMap,
  },
];
