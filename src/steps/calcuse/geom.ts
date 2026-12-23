/* 図形の性質の証明。
 *   road・rroad・track・fan  道の面積 S＝aℓ
 *   geo                      線分 AB 上の点と、正方形・円の面積
 * どちらも「左がわ（面積）を計算する → 右がわを計算する → 同じ式になった」と進める。 */
import { Q, qadd, qmul, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { at, paper, PW } from '../../figure/chart.ts';
import { circ, curve, poly, seg, txt, type El, type P2, type Scene } from '../../figure/scene.ts';
import { term1, termMx } from '../../kit/algebra.ts';
import { choose, steps, why, type Ng } from '../../kit/build.ts';
import { calc, calc0, say, type Line } from '../../kit/line.ts';
import type { KitSolution, Quiz, Why } from '../../kit/theme.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import { Proof, type FigStep, type Part, type Piece } from './core.ts';
import { inT, R, rectEl } from './figs.ts';
import { roadFig, type Road, type RoadLab } from './roadfig.ts';

interface Hand extends FigStep {
  label: string;
  goal: string;
  desc: string;
  lines: Line[];
  quiz?: Quiz[];
  why?: Why;
}
interface GeoSpec {
  start: Hand;
  /** 数でためす手 */
  nums: Hand[];
  letters: { lines: string[]; desc: string; quiz: Quiz[]; why?: Why } & FigStep;
  set: { head: string; ps: Piece[]; desc: string; quiz: Quiz[]; why?: Why } & FigStep;
  ans: string;
  descX?: string;
  figS?: FigStep;
  /** 右がわの計算（答案にも入れる） */
  right: Hand[];
  reason: string[];
  end: string;
  endQuiz: Quiz[];
  endWhy: Why;
  endFig?: FigStep;
  answer: string;
  check: string;
}
function run(s: GeoSpec): KitSolution {
  const b = steps(),
    P = new Proof(b);
  const { lines: l0, quiz: _q, ...st } = s.start;
  b.start(l0, st);
  for (const { lines, ...h } of s.nums) b.add(lines, { fresh: true, ...h });
  const { lines, ...le } = s.letters;
  P.letters(lines, { goal: 'どんな大きさでもよいように、文字を使う', ...le });
  P.setup(s.set.ps, { goal: '面積を、文字の式にする', ...s.set });
  P.expand(s.set.ps, { ans: s.ans, descX: s.descX, figS: s.figS });
  for (const { lines: l, ...h } of s.right) {
    P.A.push(...l);
    b.add(l, { fresh: true, ...h });
  }
  P.conclude({ goal: s.right.length ? '2つの式をくらべて、結論を書く' : 'できた式を、言葉で読む', desc: s.right.length ? '左がわと右がわを**べつべつに**計算して、同じ式になった' : '$a$ と $b$ が図のどこの長さだったかを、思い出そう', reason: s.reason, end: s.end, quiz: s.endQuiz, why: s.endWhy, ...s.endFig });
  P.sheet();
  return b.done({ answer: s.answer, check: s.check, doneGoal: 'どんな大きさでも成り立つ！' });
}

/* ---- 道の面積 ---- */

const d1 = (v: number): string => String(Math.round(v * 100) / 100);
/** 数×文字 */
const co = (q: Rat, m = 'π'): string => termMx(term1(q, { [m]: 1 }), true);

function roadSpec(g: Road, a: number, nm: string): GeoSpec {
  const mid = g.t === 'fan' ? 'はば' : '道';
  const alt = (s: string): string => (g.t === 'fan' ? `おうぎ形の外がわの、はば ${a} m の帯の図。${s}` : `${nm}のまわりの、はば ${a} m の道の図。${s}`);
  const sq = g.t === 'rect' && g.w === g.h;
  const F = (st: Parameters<typeof roadFig>[2], L: RoadLab, s: string): FigStep => roadFig(g, a, st, L, alt(s));
  /* 数と文字 */
  const N: RoadLab = { a: `${a}`, name: g.t === 'fan' ? undefined : g.t === 'track' ? 'しばふ' : g.t === 'circle' ? '池' : '土地' },
    M: RoadLab = { a: 'a', name: N.name };
  let sNum: Line[], sVal: string, lNum: Line[], lVal: string, sNg: Ng[], lNg: Ng[], outQ: string, midQ: string;
  let letters: GeoSpec['letters'], ps: Piece[], S: string, setNg: Ng[], ell: Line[], ellS: string, midNg: Ng[], head = '道の面積 $S$ は、';
  let lDesc: string, mDesc: string, tail: Line[];
  if (g.t === 'rect') {
    const { w, h } = g;
    Object.assign(N, sq ? { in: `${w}`, out: `${w + 2 * a}`, mid: `${w + a}` } : { in: `${w}`, in2: `${h}`, out: `${w + 2 * a}`, out2: `${h + 2 * a}`, mid: `${w + a}`, mid2: `${h + a}` });
    Object.assign(M, sq ? { in: 'p', out: 'p+2a', mid: 'p+a' } : { in: 'q', in2: 'p', out: 'q+2a', out2: 'p+2a', mid: 'q+a', mid2: 'p+a' });
    const s = (w + 2 * a) * (h + 2 * a) - w * h;
    sNum = sq ? [calc0(`S=${w + 2 * a}^2-${w}^2`), calc(`${(w + 2 * a) ** 2}-${w * w}`), calc(`${s}`)] : [calc0(`S=${h + 2 * a}×${w + 2 * a}-${h}×${w}`), calc(`${(w + 2 * a) * (h + 2 * a)}-${w * h}`), calc(`${s}`)];
    sVal = `${s}`;
    outQ = sq ? `外がわの正方形の1辺は、何 m？` : `外がわの長方形の、よこの長さは何 m？`;
    sNg = [[`$${w + a}$ m`, '道は、左にも右にもあるよ。はばは、いくつ分たす？'], [`$${w}$ m`, 'それは、内がわの長さだよ']];
    const l = 2 * (w + a) + 2 * (h + a);
    lNum = [calc0(sq ? `ℓ=${w + a}×4=${l}` : `ℓ=2×${h + a}+2×${w + a}=${l}`), calc0(`a×ℓ=${a}×${l}=${a * l}`)];
    lVal = `${l}`;
    midQ = sq ? 'まん中を通る線の1辺は、何 m？' : 'まん中を通る線の、よこの長さは何 m？';
    lNg = [[`$${w + 2 * a}$ m`, 'それは、外がわの長さだよ。線は、道のまん中を通るね'], [`$${w}$ m`, 'それは、内がわの長さだよ。線は、道のまん中を通るね'], [`$${d1(w + a / 2)}$ m`, '道の半分のはばは、左にも右にもあるよ']];
    letters = sq
      ? { lines: ['土地の1辺を $p$ m、道のはばを $a$ m、', '道の面積を $S$ m²、', 'まん中を通る線の長さを $ℓ$ m とする。'], desc: 'どんな大きさの正方形でもよいように、$p$ と $a$ でおく', quiz: choose('外がわの正方形の1辺を、文字で表すと？', '$p+2a$', [['$p+a$', '道は、左にも右にもあるよ'], ['$2ap$', '長さをつなぐときは、たし算だよ'], ['$p$', 'それは、内がわの1辺だよ']]) }
      : { lines: ['土地のたてを $p$ m、よこを $q$ m、', '道のはばを $a$ m、面積を $S$ m²、', 'まん中を通る線の長さを $ℓ$ m とする。'], desc: 'たてとよこは、べつの長さなので、$p$ と $q$ の2つの文字を使う', quiz: choose('外がわの長方形のたて・よこを表すと？', '$p+2a$、$q+2a$', [['$p+a$、$q+a$', '道は、両がわにあるよ'], ['$2ap$、$2aq$', '長さをつなぐときは、たし算だよ'], ['$p$、$q$', 'それは、内がわの長さだよ']]) };
    ps = sq ? [{ sq: 'p+2a' }, { s: -1, sq: 'p' }] : [{ f: 'p+2a', g: 'q+2a' }, { s: -1, t: 'pq' }];
    S = sq ? '4ap+4a^2' : '2ap+2aq+4a^2';
    setNg = sq
      ? [['$(p+a)^2-p^2$', '外がわの1辺は、はばを2つ分たした長さだよ'], ['$(p+2a)^2+p^2$', '道は、外がわから内がわを、とった残りだよ'], ['$4(p+2a)-4p$', 'それは、まわりの長さの式だよ。面積を考えよう']]
      : [['$(p+a)(q+a)-pq$', '外がわの長さは、はばを2つ分たした長さだよ'], ['$(p+2a)(q+2a)+pq$', '道は、外がわから内がわを、とった残りだよ'], ['$2(p+2a)+2(q+2a)-pq$', 'それは、まわりの長さの式だよ。面積を考えよう']];
    ell = sq ? [calc0('ℓ=4(p+a)'), calc('4p+4a')] : [calc0('ℓ=2(p+a)+2(q+a)'), calc('2p+2q+4a')];
    ellS = sq ? '4p+4a' : '2p+2q+4a';
    midNg = sq ? [['$ℓ=4(p+2a)$', 'それは、外がわのまわりの長さだよ'], ['$ℓ=4p$', 'それは、内がわのまわりの長さだよ'], ['$ℓ=4(p+[a/2])$', '道の半分のはばは、左にも右にもあるよ']] : [['$ℓ=2(p+2a)+2(q+2a)$', 'それは、外がわのまわりの長さだよ'], ['$ℓ=2p+2q$', 'それは、内がわのまわりの長さだよ'], ['$ℓ=(p+a)(q+a)$', 'それは面積の式だよ。長さを考えよう']];
    lDesc = `外がわは、内がわの両はしに、はば $${a}$ m を1つずつたした長さ`;
    mDesc = 'まん中の線は、道のはばの半分ずつ、両がわに出ている。合わせて、はば1つ分長い';
    tail = [calc0(`aℓ=a(${ellS})`), calc(S)];
  } else {
    const f = g.t === 'fan' ? Q(g.x, 360) : Q(1),
      r = g.r,
      full = g.t !== 'fan';
    const ratio = full ? '' : `×[${(g as { x: number }).x}/360]`;
    const fk = f.n === 1 && f.d === 1 ? '' : `[${f.n}/${f.d}]`;
    const w = g.t === 'track' ? g.w : 0;
    const rm = d1(r + a / 2);
    Object.assign(N, { in: `${r}`, in2: w ? `${w}` : undefined, out: `${r + a}`, mid: rm });
    Object.assign(M, { in: 'r', in2: w ? 'p' : undefined, out: 'r+a', mid: 'r+[a/2]' });
    const cS = qmul(f, Q((r + a) ** 2 - r * r)),
      cL = qmul(f, Q(2 * r + a)),
      cA = qmul(cL, Q(a));
    if (w) {
      sNum = [calc0(`S=2×${a}×${w}+π×${r + a}^2-π×${r}^2`), calc(`${2 * a * w}+${(r + a) ** 2}π-${r * r}π`), calc(`${2 * a * w}+${co(cS)}`)];
      sVal = `${2 * a * w}+${co(cS)}`;
      lNum = [calc0(`ℓ=2×${w}+2π×${rm}=${2 * w}+${co(cL)}`), calc0(`a×ℓ=${a}×(${2 * w}+${co(cL)})`), calc(`${2 * a * w}+${co(cA)}`)];
      lVal = `${2 * w}+${co(cL)}`;
    } else {
      const t1 = qmul(f, Q((r + a) ** 2)),
        t2 = qmul(f, Q(r * r));
      sNum = [calc0(full ? `S=π×${r + a}^2-π×${r}^2` : `S=π×${r + a}^2${ratio}-π×${r}^2${ratio}`), ...(full ? [calc(`${co(t1)}-${co(t2)}`)] : [calc(`(${(r + a) ** 2}-${r * r})π${ratio}`)]), calc(co(cS))];
      sVal = co(cS);
      lNum = [calc0(`ℓ=2π×${rm}${ratio}=${co(cL)}`), calc0(`a×ℓ=${a}×${co(cL)}=${co(cA)}`)];
      lVal = co(cL);
    }
    outQ = `外がわの${full ? '円' : 'おうぎ形'}の半径は、何 m？`;
    sNg = [[`$${r + 2 * a}$ m`, '半径は、中心から片がわだけ。はばは、いくつ分たす？'], [`$${r}$ m`, 'それは、内がわの半径だよ']];
    midQ = `まん中を通る線の半径は、何 m？`;
    lNg = [[`$${r + a}$ m`, `それは、外がわの半径だよ。線は、${mid}の**まん中**を通るね`], [`$${r}$ m`, `それは、内がわの半径だよ。線は、${mid}の**まん中**を通るね`], [`$${d1(a / 2)}$ m`, '中心から、線までの長さを考えよう']];
    letters = w
      ? { lines: ['直線部分を $p$ m、内がわの半径を $r$ m、', '道のはばを $a$ m、面積を $S$ m²、', 'まん中を通る線の長さを $ℓ$ m とする。'], desc: '直線の所と、まがった所に分けて考える', quiz: choose('外がわの半円の半径を表すと？', '$r+a$', [['$r+2a$', '半径は、中心から片がわだけだよ'], ['$ar$', '長さをつなぐときは、たし算だよ'], ['$p+a$', '$p$ は、直線部分の長さだよ']]) }
      : { lines: [full ? '池の半径を $r$ m、道のはばを $a$ m、' : '内がわの半径を $r$ m、はばを $a$ m、', `${full ? '道の' : ''}面積を $S$ m²、`, 'まん中を通る線の長さを $ℓ$ m とする。'], desc: 'どんな大きさでもよいように、$r$ と $a$ でおく', quiz: choose(`外がわの半径を、文字で表すと？`, '$r+a$', [['$r+2a$', '半径は、中心から片がわだけだよ'], ['$ar$', '長さをつなぐときは、たし算だよ'], ['$r+[a/2]$', 'それは、まん中の線までの長さだよ']]) };
    const k = `${fk}π`;
    ps = [...(w ? [{ t: '2ap' } as Piece] : []), { k, sq: 'r+a' }, { s: -1, k, sq: 'r' }];
    const t2 = `${termMx(term1(qmul(f, Q(2)), { π: 1, a: 1, r: 1 }), true)}`,
      t3 = `${termMx(term1(f, { π: 1, a: 2 }), true)}`;
    S = `${w ? '2ap+' : ''}${t2}+${t3}`;
    if (!full) head = '図形の面積 $S$ は、';
    const pre = w ? '2ap+' : '';
    setNg = [
      [`$${pre}${k}(r+2a)^2-${k}r^2$`, '半径にたすはばは、片がわ1つ分だよ'],
      w ? ['$ap+π(r+a)^2-πr^2$', '直線の道は、上と下に2本あるよ'] : [`$${k}a^2$`, `半径 $a$ の${full ? '円' : 'おうぎ形'}の面積になってしまうよ`],
      [`$${pre}2π(r+a)${fk && '×' + fk}-2πr${fk && '×' + fk}$`, 'それは、長さの式だよ。面積を考えよう'],
    ];
    const e1 = termMx(term1(qmul(f, Q(2)), { π: 1, r: 1 }), true),
      e2 = termMx(term1(f, { π: 1, a: 1 }), true);
    ellS = `${w ? '2p+' : ''}${e1}+${e2}`;
    ell = [calc0(`ℓ=${w ? '2p+' : ''}2π(r+[a/2])${ratio}`), calc(ellS)];
    const p2 = w ? '2p+' : '';
    midNg = [[`$ℓ=${p2}2π(r+a)${ratio}$`, 'それは、外がわの線の長さだよ'], [`$ℓ=${p2}2πr${ratio}$`, 'それは、内がわの線の長さだよ'], [`$ℓ=${p2}π(r+[a/2])^2${ratio}$`, 'それは面積の式だよ。円周の長さは $2π×$（半径）']];
    lDesc = `外がわの半径は、内がわの半径に、はば $${a}$ m を1つたした長さ`;
    mDesc = `まん中の線の半径は、内がわの半径に、はばの**半分**をたした長さ。$${r}+${a}÷2=${rm}$`;
    tail = [calc0(`aℓ=a(${ellS})`), calc(S)];
  }
  const w = g.t === 'track' ? g.w : 0;
  const ok1 = g.t === 'rect' ? `$${g.w + 2 * a}$ m` : `$${g.r + a}$ m`,
    ok2 = g.t === 'rect' ? `$${g.w + a}$ m` : `$${d1(g.r + a / 2)}$ m`;
  const dd = (x: Ng[], ok: string): Ng[] => x.filter(([v], i) => v !== ok && x.findIndex(([u]) => u === v) === i);
  const curved = g.t !== 'rect';
  const road = g.t === 'fan' ? 'この図形' : '道';
  const stripN = F('strip', { a: `${a}`, len: `ℓ=${lVal}` }, 'まっすぐにならべた図'),
    stripM = F('strip', { a: 'a', len: 'ℓ' }, 'まっすぐにならべた図');
  return {
    start: { label: '問題を読む', goal: `${road}の面積 S が、aℓ と同じか調べる`, desc: `#c{緑}が${road}。$a$ は、はば。$ℓ$ は、${mid}のまん中を通る線の長さ`, lines: [calc0('S=aℓ"？"')], ...F('base', N, '内がわの長さと、はば') },
    nums: [
      { label: '面積を数で求める', goal: '外がわから、内がわをひく', desc: lDesc, lines: sNum, quiz: choose(outQ, ok1, dd(sNg, ok1)), ...F('out', N, '外がわの長さ'), why: why('なぜ、ひき算なの？', `${g.t === 'fan' ? '帯の形' : '道'}だけの面積は、すぐに求める公式がない。大きい形から小さい形を**とった残り**と見ると、公式が使える。`, [{ play: [F('base', N, '内がわの長さ').fig!, F('out', N, '外がわの長さ').fig!] }]) },
      { label: 'aℓを数で求める', goal: 'まん中の線の長さを求めて、はばをかける', desc: mDesc, lines: lNum, quiz: choose(midQ, ok2, dd(lNg, ok2)), ...F('mid', N, 'まん中を通る線'), why: why('まん中の線の長さは、どう決まる？', curved ? '内がわの半径に、はばの**半分**をたす。外がわの半径でも、内がわの半径でもない。' : '左と右に、はばの半分ずつ出ている。合わせると、内がわの長さに、はば**1つ分**をたした長さ。', [{ fig: F('mid', N, 'まん中を通る線').fig!, note: `#e{赤い線}が、${mid}のまん中を通る線` }], curved ? '内がわの半径のまま計算してしまうまちがいが多い。' : '外がわの長さや、内がわの長さのまま計算してしまうまちがいが多い。') },
      {
        label: 'ならべて見る',
        goal: '同じ数になるわけを、図で見る',
        desc: curved ? '細かく切って、上下を交互にならべる。切り方を細かくするほど、長方形に近づく' : 'かどを斜めに切って、上下を交互にならべると、長方形になる',
        lines: [say(`どちらも $${sVal}$ になった。`), calc0('S=aℓ"？"')],
        quiz: choose('ならべてできた長方形の、よこの長さは？', 'まん中を通る線の長さ $ℓ$', [['外がわのまわりの長さ', '上下を交互にすると、長いほうと短いほうが、ならされるよ'], ['内がわのまわりの長さ', '上下を交互にすると、長いほうと短いほうが、ならされるよ']]),
        ...stripN,
        why: why('図で分かったのに、式でも証明するの？', '図は、この大きさのときの話。**どんな大きさでも**同じになることは、文字の式で示す。', [{ play: [F('mid', N, 'まん中を通る線').fig!, stripN.fig!] }]),
      },
    ],
    letters: { ...letters, ...F('base', M, '文字で表した長さ'), why: why('何を文字でおくの？', '変わるかもしれない長さを、ぜんぶ文字にする。大きさと、はばの両方が文字になる。', [{ fig: F('out', M, '文字で表した、外がわの長さ').fig!, note: '外がわの長さは、文字の式で表す' }]) },
    set: { head, ps, desc: '数のときと同じ。外がわの面積から、内がわの面積をひく', quiz: chooseVal('$S$ を表す式は、どれ？', `$${ps.map((p, i) => (p.s === -1 ? '-' : i ? '+' : '') + (p.t ?? (p.k ?? '') + (p.sq ? (p.sq.length > 1 ? `(${p.sq})^2` : `${p.sq}^2`) : `(${p.f})(${p.g})`))).join('')}$`, setNg), ...F('out', M, '外がわの長さ') },
    ans: S,
    descX: curved ? `$(r+a)^2=r^2+2ar+a^2$ を展開して、${g.t === 'fan' ? 'かっこの前の数と $π$ を、どの項にもかける' : '$π$ をかける'}` : undefined,
    right: [
      { label: 'ℓを求める', goal: 'まん中の線の長さを、文字で表す', desc: g.t === 'fan' ? `半径 $r+[a/2]$ の円周の $[${g.x}/360]$` : curved ? (w ? '直線が2本と、半円が2つ（合わせて円1つ）' : '半径 $r+[a/2]$ の円周の長さ') : sq ? '1辺が $p+a$ の正方形の、まわりの長さ' : 'たて $p+a$、よこ $q+a$ の長方形の、まわりの長さ', lines: ell, quiz: chooseVal('$ℓ$ を表す式は、どれ？', `$${ell[0] && ellHead(ell[0], g, sq)}$`, midNg), ...F('mid', M, 'まん中を通る線'), why: why('ℓ の式を、まちがえないコツは？', '式を書く前に、図の**まん中の線**を指でなぞる。どの長さをたどるかを、たしかめてから式にする。', [{ fig: F('mid', M, 'まん中を通る線').fig! }]) },
      { label: 'aℓを計算する', goal: 'a をかけて、S とくらべる', desc: `かっこの中の、どの項にも $a$ をかける。$S$ と**同じ式**になった`, lines: tail, quiz: chooseVal(`$a(${ellS})$ を計算すると？`, `$${S}$`, [[`$${S.replace(/a\^2$/, 'a')}$`, '$a×a$ は、いくつになる？'], [`$a${ellS.replace(/^(\[.*?\]|\d*)/, (m) => m).replace(/^(\d|\[)/, '×$1')}$`, 'うしろの項にも、$a$ をかけよう'], [`$${S.replace(/\+[^+]*$/, '')}$`, 'おわりの項を、わすれていないかな？']]), ...stripM, why: why('なぜ、べつべつに計算するの？', '$S=aℓ$ は、これから示すこと。はじめから使うと、証明にならない。両方を計算して、**同じ式**になることを見せる。', [{ lines: [calc0(`S=${S}`), calc0(`aℓ=${S}`)] }], 'はじめから $S=aℓ$ と書いて、変形していくのは×。') },
    ],
    reason: [`$S$ と $aℓ$ は、どちらも $${S}$ になる。`],
    end: 'したがって、$S=aℓ$ である。',
    endQuiz: choose('$S=aℓ$ といえるのは、なぜ？', '$S$ と $aℓ$ を計算すると、同じ式になるから', [['数でためしたら、同じになったから', '数だけでは、ほかの大きさのときが分からないね'], ['$S$ の式の中に、$a$ があるから', '$a$ があるだけでは、わけにならないよ。$aℓ$ の式とくらべよう']]),
    endWhy: why('この S＝aℓ は、いつでも使えるの？', 'はばが一定なら、四角でも円でも、面積は「はば × まん中の線の長さ」になる。', [{ fig: stripM.fig!, note: '切ってならべると、いつも長方形になる' }], 'はばが場所によって変わる図形では、使えない。'),
    answer: `$S=aℓ$ が成り立つ（どちらも $${S}$）`,
    check: g.t === 'rect' ? `はじめの数を入れると、$S=${sVal}$、$aℓ=${a}×${lVal}=${sVal}$ で同じ` : `はじめの数を入れると、$S$ も $aℓ$ も $${sVal}$ で同じ`,
  };
}
/** 問いの答えにする、ℓ の1行目の式 */
function ellHead(_: Line, g: Road, sq: boolean): string {
  if (g.t === 'rect') return sq ? 'ℓ=4(p+a)' : 'ℓ=2(p+a)+2(q+a)';
  return `ℓ=${g.t === 'track' ? '2p+' : ''}2π(r+[a/2])${g.t === 'fan' ? `×[${g.x}/360]` : ''}`;
}

/* ---- 線分 AB 上の点 ---- */

type GK = 'sum' | 'dif' | 'rec' | 'knife' | 'ring';
const GEO: Record<GK, string> = {
  sum: '2つの正方形の面積の和',
  dif: '2つの正方形の面積の差',
  rec: 'AP と PB でつくる長方形の面積',
  knife: '3つの半円にかこまれた面積',
  ring: '大きい円から、2つの円をとった面積',
};
/** 線分 AB と、点 P・中点 M。上に、正方形・長方形・円 */
function abFig(k: GK, a: number, b: number, st: 0 | 1 | 2, L: { ap?: string; pb?: string; am?: string; mp?: string; A?: string; B?: string }, alt: string): Scene {
  const W = k === 'knife' ? 250 : 212,
    x0 = (PW - W) / 2;
  /* 形がつぶれないように、比をそろえる */
  const t = Math.min(0.8, Math.max(0.56, a / (a + b)));
  const ap = W * t,
    pb = W - ap,
    xp = x0 + ap,
    xm = x0 + W / 2,
    x1 = x0 + W;
  const els: (El | null)[] = [];
  const pt = (id: string, x: number, y: number, n: string, dx = 0): void => void els.push(circ(id, at(x, y), 2.6, { pen: 'k', fill: 1 }), txt(`${id}t`, at(x + dx, y + 13), n, { size: 14, bold: true }));
  const br = (id: string, p: number, q: number, y: number, v: string | undefined, pen: 'a' | 'b' | 'c' | 'e'): void => {
    if (v) els.push(seg(id, at(p, y), at(q, y), { pen, w: 1.6, ends: '<>' }), txt(`${id}t`, at((p + q) / 2, y), v, { size: 14.5, pen, bold: true, box: true }));
  };
  if (k === 'ring') {
    const R0 = 78,
      cy = 88,
      u = (2 * R0) / W;
    const X0 = PW / 2 - R0,
      XP = X0 + ap * u;
    const [ra, rb] = [(ap * u) / 2, (pb * u) / 2];
    /* st が 1 のときは、小さい円をとった残りだけに色をつける（外がわを1周してから、内がわの円を逆に回る） */
    if (st) {
      const arc = (cx: number, r: number, from: number, to: number): P2[] => Array.from({ length: 33 }, (_, i) => at(cx + r * Math.cos(from + ((to - from) * i) / 32), cy - r * Math.sin(from + ((to - from) * i) / 32)));
      const π = Math.PI;
      els.push(poly('om', [...arc(PW / 2, R0, π, -π), ...arc(X0 + ra, ra, -π, 0), ...arc(XP + rb, rb, -π, π), ...arc(X0 + ra, ra, 0, π)], { pen: 'c', fill: 0.3, line: false }));
    }
    els.push(circ('o', at(PW / 2, cy), R0, { pen: 'c', fill: st ? 0 : 0.12 }), circ('p', at(X0 + ra, cy), ra, { pen: 'a', fill: st ? 0 : 0.16 }), circ('q', at(XP + rb, cy), rb, { pen: 'b', fill: st ? 0 : 0.22 }));
    els.push(seg('ab', at(X0, cy), at(X0 + 2 * R0, cy), { pen: 'k', w: 1.4 }), circ('A', at(X0, cy), 2.4, { fill: 1 }), circ('P', at(XP, cy), 2.4, { fill: 1 }), circ('B', at(X0 + 2 * R0, cy), 2.4, { fill: 1 }));
    els.push(txt('At', at(X0 - 11, cy), 'A', { size: 14, bold: true }), txt('Bt', at(X0 + 2 * R0 + 11, cy), 'B', { size: 14, bold: true }), txt('Pt', at(XP, cy + 13), 'P', { size: 14, bold: true, box: true }));
    if (L.ap) els.push(txt('la', at(X0 + (ap * u) / 2, cy - 14), L.ap, { size: 14.5, bold: true, pen: 'a' }), txt('lb', at(XP + (pb * u) / 2, cy - 14), L.pb!, { size: 14.5, bold: true, pen: 'b' }));
    return paper(els, cy + R0 + 10, alt);
  }
  if (k === 'knife') {
    const y = 140;
    const half = (id: string, cx: number, r: number, o: object): El => {
      const p: P2[] = [];
      for (let i = 0; i <= 24; i++) p.push(at(cx - r * Math.cos((Math.PI * i) / 24), y - r * Math.sin((Math.PI * i) / 24)));
      return curve(id, p, { open: false, ...o } as object);
    };
    /* st が 1 のときは、小さい半円をとった残りだけに色をつける */
    if (st) {
      const arc = (cx: number, r: number, back: boolean): P2[] => Array.from({ length: 33 }, (_, i) => ((g) => at(cx - r * Math.cos(g), y - r * Math.sin(g)))((Math.PI * (back ? 32 - i : i)) / 32));
      els.push(poly('om', [...arc((x0 + x1) / 2, W / 2, false), ...arc(xp + pb / 2, pb / 2, true), ...arc(x0 + ap / 2, ap / 2, true)], { pen: 'c', fill: 0.3, line: false }));
    }
    els.push(half('o', (x0 + x1) / 2, W / 2, { pen: 'c', fill: st ? 0 : 0.14 }), half('p', x0 + ap / 2, ap / 2, { pen: 'a', fill: st ? 0 : 0.16 }), half('q', xp + pb / 2, pb / 2, { pen: 'b', fill: st ? 0 : 0.22 }));
    pt('A', x0, y, 'A');
    pt('P', xp, y, 'P');
    pt('B', x1, y, 'B');
    if (L.ap) els.push(txt('la', at(x0 + ap / 2, y - 16), L.ap, { size: 15, bold: true, pen: 'a' }), txt('lb', at(xp + pb / 2, y - 16), L.pb!, { size: 15, bold: true, pen: 'b' }));
    return paper(els, y + 24, alt);
  }
  const top = 12,
    y = k === 'rec' ? top + pb + 6 : top + ap;
  if (k === 'rec') {
    els.push(...rectEl('p', R(x0, y - pb, ap, pb), { pen: 'c', fill: st ? 0.26 : 0.16 }));
    els.push(inT('tp', R(x0, y - pb, ap, pb), L.A, { pen: 'c' }));
  } else {
    els.push(...rectEl('p', R(x0, y - ap, ap, ap), { pen: 'a', fill: 0.16 }), ...rectEl('q', R(xp, y - pb, pb, pb), { pen: 'b', fill: 0.22 }));
    els.push(inT('tp', R(x0, y - ap, ap, ap), L.A, { pen: 'a' }), inT('tq', R(xp, y - pb, pb, pb), L.B, { pen: 'b' }));
  }
  els.push(seg('ab', at(x0, y), at(x1, y), { pen: 'k', w: 2 }));
  pt('A', x0, y, 'A');
  pt('B', x1, y, 'B');
  /* M と P が近いと、2つの名前がくっついて「MP」と読めてしまうので、左右に少し離す */
  const gap = L.am ? Math.max(0, (24 - (xp - xm)) / 2) : 0;
  pt('P', xp, y, 'P', gap);
  let yy = y + 32;
  if (L.am) {
    pt('M', xm, y, 'M', -gap);
    br('dm', x0, xm, yy, L.am, 'e');
    br('dn', xm, x1, yy, L.am, 'e');
    yy += 24;
    if (L.mp) els.push(seg('dq', at(xm, yy), at(xp, yy), { pen: 'c', w: 1.8, ends: xp - xm > 24 ? '<>' : undefined }), txt('dqt', at(xp + 8, yy), L.mp, { size: 14.5, pen: 'c', bold: true, anchor: 'l' }));
    yy += 24;
  }
  if (L.ap) {
    br('da', x0, xp, yy, L.ap, 'a');
    br('db', xp, x1, yy, L.pb, 'b');
    yy += 20;
  }
  return paper(els, yy - 4, alt);
}

function geoSpec(k: GK, a: number, b: number): GeoSpec {
  const cm = ' cm';
  const m = d1((a + b) / 2),
    q = d1((a - b) / 2);
  const alt = `線分 AB 上に点 P をとった図。${GEO[k]}`;
  const f = (st: 0 | 1 | 2, L: Parameters<typeof abFig>[4]): FigStep => ({ fig: abFig(k, a, b, st, L, alt) });
  const same: GeoSpec['endWhy'] = why('同じ式になれば、いつでも等しいの？', '文字には、どんな長さを入れてもよい。同じ式なら、何を入れても、同じ値になる。', [{ text: '数でためすのは、そのうちの1つの場合。文字の計算は、**ぜんぶの場合**をまとめて調べたことになる。' }], '数でためしただけで「成り立つ」と書くのは×。');
  if (k === 'sum' || k === 'dif' || k === 'rec') {
    const NL = { ap: `${a}`, pb: `${b}` },
      XL = { ap: 'x+y', pb: 'x-y', am: 'x', mp: 'y' };
    const claim = { sum: '$AP^2+PB^2=2(AM^2+MP^2)$', dif: '$AP^2-PB^2=2×AB×MP$', rec: '$AP×PB=AM^2-MP^2$' }[k];
    const lv = { sum: a * a + b * b, dif: a * a - b * b, rec: a * b }[k];
    const L1 = { sum: [calc0(`${a}^2+${b}^2`), calc(`${a * a}+${b * b}`), calc(`${lv}`)], dif: [calc0(`${a}^2-${b}^2`), calc(`${a * a}-${b * b}`), calc(`${lv}`)], rec: [calc0(`${a}×${b}`), calc(`${lv}`)] }[k];
    const M2 = d1(((a + b) / 2) ** 2),
      Q2 = d1(((a - b) / 2) ** 2);
    const L2 = { sum: [calc0(`2×(${m}^2+${q}^2)`), calc(`2×(${M2}+${Q2})`), calc(`${lv}`)], dif: [calc0(`2×${a + b}×${q}`), calc(`${lv}`)], rec: [calc0(`${m}^2-${q}^2`), calc(`${M2}-${Q2}`), calc(`${lv}`)] }[k];
    const ps: Piece[] = { sum: [{ sq: 'x+y' }, { sq: 'x-y' }], dif: [{ sq: 'x+y' }, { s: -1, sq: 'x-y' }], rec: [{ f: 'x+y', g: 'x-y' }] }[k] as Piece[];
    const src = { sum: '(x+y)^2+(x-y)^2', dif: '(x+y)^2-(x-y)^2', rec: '(x+y)(x-y)' }[k];
    const S = { sum: '2x^2+2y^2', dif: '4xy', rec: 'x^2-y^2' }[k];
    const rs = { sum: '2(x^2+y^2)', dif: '2×2x×y', rec: 'x^2-y^2' }[k];
    const rname = { sum: '2(AM^2+MP^2)', dif: '2×AB×MP', rec: 'AM^2-MP^2' }[k];
    return {
      start: { label: '問題を読む', goal: '2つの面積の関係を、たしかめる', desc: `M は、AB の**まん中**の点。${claim} が成り立つか調べる`, lines: [calc0(claim.replace(/\$/g, '') + '"？"')], ...f(0, NL) },
      nums: [
        { label: '左がわを数で求める', goal: 'AP と PB の長さを入れて、計算する', desc: `$AP=${a}$、$PB=${b}$ を入れる`, lines: L1, quiz: choose(`$AB$ のまん中が M のとき、$AM$ は何${cm}？`, `$${m}$${cm}`, ([[`$${a}$${cm}`, 'それは AP の長さだよ。M は AB のまん中'], [`$${a + b}$${cm}`, 'それは AB ぜんたいの長さだよ'], [`$${q}$${cm}`, 'それは MP の長さだよ']] as Ng[]).filter(([v], i, z) => v !== `$${m}$${cm}` && z.findIndex(([u]) => u === v) === i)), ...f(1, { ...NL, A: k === 'rec' ? `${a * b}` : `${a * a}`, B: `${b * b}` }), why: why('AM の長さは、どう求めるの？', `M は AB のまん中。$AB=${a}+${b}=${a + b}$ の半分で、$AM=${m}$。`, [{ fig: abFig(k, a, b, 0, { am: m, mp: q }, alt), note: `$MP=AP-AM=${a}-${m}=${q}$` }]) },
        { label: '右がわを数で求める', goal: '同じ数になるか、くらべる', desc: `$AM=${m}$、$MP=${a}-${m}=${q}$。どちらも $${lv}$ になった`, lines: L2, quiz: choose('$MP$ の長さは、どうすれば求められる？', '$AP-AM$', [['$AB-AP$', 'それは PB の長さだよ'], ['$AP+AM$', 'M は、A と P の間にあるよ'], ['$AB-AM$', 'それは MB の長さだよ']]), ...f(1, { am: m, mp: q }), why: why('数で合えば、証明になるの？', `$AP=${a}$、$PB=${b}$ のときに成り立つと分かっただけ。P がほかの場所でも成り立つかは、文字で調べる。`, [{ play: [0.6, 0.68, 0.76].map((t) => abFig(k, t, 1 - t, 0, {}, alt)), note: 'P は、AB の上のどこにあってもよい' }]) },
      ],
      letters: {
        lines: ['$AM=x$ cm、$MP=y$ cm とすると、', 'M は AB のまん中だから、$MB=x$ cm。', '$AP=x+y$、$PB=x-y$ と表せる。'],
        desc: 'P は M より右にある。$AP$ は $x$ に $y$ をたした長さ、$PB$ は $x$ から $y$ をひいた長さ',
        quiz: choose('$PB$ を、$x$ と $y$ で表すと？', '$x-y$', [['$y-x$', '図で、MB から MP をとってみよう'], ['$x+y$', 'それは AP の長さだよ'], ['$2x-y$', '$2x$ は AB ぜんたい。B から P までを見よう']]),
        ...f(0, XL),
        why: why('なぜ、AP＝x としないの？', 'まん中の M を使うと、$AP$ と $PB$ が $x+y$ と $x-y$ の**そろった形**になる。計算がすっきりする。', [{ fig: abFig(k, a, b, 0, XL, alt) }, { text: '$AP=a$、$PB=b$ とおいても証明できる。そのときは $AM=[a+b/2]$ と、分数が出てくる。' }]),
      },
      set: { head: { sum: '2つの正方形の面積の和は、', dif: '2つの正方形の面積の差は、', rec: '長方形の面積は、' }[k], ps, desc: '$AP=x+y$、$PB=x-y$ を入れる。かっこをつけて書く', quiz: chooseVal('左がわを、式にすると？', `$${src}$`, { sum: [['$(x+y+x-y)^2$', '1つずつ2乗してから、たそう'], ['$x^2+y^2$', '$AP$ と $PB$ は、$x$ と $y$ ではないよ']], dif: [['$\\{(x+y)-(x-y)\\}^2$', 'それは「差の2乗」。いまほしいのは「2乗の差」だよ'], ['$x^2-y^2$', '$AP$ と $PB$ は、$x$ と $y$ ではないよ']], rec: [['$(x+y)+(x-y)$', '面積は、たて×よこだよ'], ['$xy$', '$AP$ と $PB$ は、$x$ と $y$ ではないよ']] }[k] as Ng[]), ...f(1, { ...XL, ...(k === 'rec' ? { A: '(x+y)(x-y)' } : { A: '(x+y)^2', B: '(x-y)^2' }) }) },
      ans: S,
      right: [
        {
          label: '右がわを計算する',
          goal: '右がわも、x と y の式にしてくらべる',
          desc: k === 'dif' ? '$AB=2x$、$MP=y$ を入れる。左がわと同じ式になった' : '$AM=x$、$MP=y$ を入れる。左がわと同じ式になった',
          lines: k === 'rec' ? [calc0(`${rname}=${rs}`)] : [calc0(`${rname}=${rs}`), calc(S)],
          quiz: chooseVal('右がわを、$x$ と $y$ で表すと？', `$${rs}$`, { sum: [['$2(x+y)^2$', '「2乗の和」と「和の2乗」は、ちがうよ'], ['$x^2+y^2$', '前の $2$ は、どこへいった？']], dif: [['$2×x×y$', '$AB$ は、$x$ の何倍？'], ['$2×2x×2y$', '$MP$ は $y$ だよ']], rec: [['$(x-y)^2$', '「2乗の差」と「差の2乗」は、ちがうよ'], ['$x^2+y^2$', '間の記号を、もう一度見よう']] }[k] as Ng[]),
          why: why('なぜ、べつべつに計算するの？', '「等しい」は、これから示すこと。はじめから使うと、証明にならない。両方を計算して、**同じ式**になることを見せる。', [{ lines: [calc0(`${src}=${S}`), calc0(`${rname}=${S}`)] }]),
        },
      ],
      reason: [`どちらも $${S}$ になる。`],
      end: `したがって、${claim} が成り立つ。`,
      endQuiz: choose('2つが等しいといえるのは、なぜ？', '計算すると、同じ式になるから', [['数でためしたら、同じになったから', '数だけでは、P がほかの場所のときが分からないね'], ['M が AB のまん中だから', 'それは、長さを文字で表すときに使ったことだよ']]),
      endWhy: same,
      answer: `${claim} が成り立つ`,
      check: `はじめの数では、左がわが $${lv}$、右がわも $${lv}$ で同じ`,
    };
  }
  /* 半円・円 */
  const half = k === 'knife',
    hk = half ? '[1/2]π' : 'π';
  const ra = d1(a / 2),
    rb = d1(b / 2),
    rc = d1((a + b) / 2);
  const area = half ? qmul(Q(a * b), Q(1, 4)) : qmul(Q(a * b), Q(1, 2));
  const sh = half ? '半円' : '円',
    S = half ? 'πab' : '2πab';
  const hs = half ? '[1/2]×' : '';
  const sum2 = qadd(qmul(Q((a + b) ** 2), Q(1, half ? 8 : 4)), Q(0));
  return {
    start: { label: '問題を読む', goal: '緑の部分の面積を、簡単な式にする', desc: `大きい${sh}から、2つの小さい${sh}をとった、残りの部分`, lines: [say(`$AP=${a}$ cm、$PB=${b}$ cm のとき`)], ...f(0, { ap: `${a}`, pb: `${b}` }) },
    nums: [
      {
        label: '数で求めてみる',
        goal: `大きい${sh}から、小さい${sh}を2つひく`,
        desc: `半径は、直径の半分。$${rc}$、$${ra}$、$${rb}$`,
        lines: [calc0(`${hs}π×${rc}^2-${hs}π×${ra}^2-${hs}π×${rb}^2`), calc(`${hs}π×(${d1(((a + b) / 2) ** 2)}-${d1((a / 2) ** 2)}-${d1((b / 2) ** 2)})`), calc(co(area))],
        quiz: choose(`いちばん大きい${sh}の半径は、何 cm？`, `$${rc}$ cm`, [[`$${a + b}$ cm`, 'それは直径だよ。半径は、その半分'], ...(ra !== rc ? [[`$${ra}$ cm`, `それは、AP を直径とする${sh}の半径だよ`] as Ng] : [])]),
        ...f(1, { ap: `${a}`, pb: `${b}` }),
        why: why('この形の面積は、どう考えるの？', '名前のない形は、**知っている形のたし算・ひき算**で考える。', [{ lines: [say(`（大きい${sh}）−（小さい${sh}）−（小さい${sh}）`)] }, { text: `大きい${sh}の面積だけなら、$${co(sum2)}$ cm²。` }]),
      },
    ],
    letters: {
      lines: ['$AP=2a$ cm、$PB=2b$ cm とすると、', `3つの${sh}の半径は、`, '$a$ cm、$b$ cm、$(a+b)$ cm と表せる。'],
      desc: '直径を $2a$、$2b$ とおくと、半径が $a$、$b$ になって、分数が出てこない',
      quiz: choose(`いちばん大きい${sh}の半径を表すと？`, '$a+b$', [['$2a+2b$', 'それは直径 AB だよ'], ['$ab$', '長さをつなぐときは、たし算だよ'], ['$[a+b/2]$', '$AB=2a+2b$ の半分を、計算してみよう']]),
      ...f(0, { ap: '2a', pb: '2b' }),
      why: why('なぜ、直径を 2a とおくの？', '面積の計算で使うのは**半径**。直径を $2a$ とおけば、半径は $a$。計算に分数が出てこない。', [{ lines: [calc0('π×a^2=πa^2'), calc0('π×([a/2])^2=[πa^2/4]')], note: '下は、直径を $a$ とおいたとき。証明はできるけれど、計算がめんどう' }]),
    },
    set: {
      head: '緑の部分の面積は、',
      ps: [{ k: hk, sq: 'a+b' }, { s: -1, k: hk, sq: 'a' }, { s: -1, k: hk, sq: 'b' }],
      desc: `大きい${sh}から、2つの小さい${sh}をひく`,
      quiz: chooseVal('緑の部分の面積を、式にすると？', `$${hk}(a+b)^2-${hk}a^2-${hk}b^2$`, [[`$${hk}(a+b)^2-${hk}a^2+${hk}b^2$`, `小さい${sh}は、どちらもとるよ`], [`$${hk}(2a+2b)^2-${hk}a^2-${hk}b^2$`, '$2a+2b$ は直径。面積に使うのは半径だよ'], [`$2π(a+b)-2πa-2πb$`, 'それは、長さの式だよ']]),
      ...f(1, { ap: '2a', pb: '2b' }),
    },
    ans: S,
    descX: `$(a+b)^2=a^2+2ab+b^2$ を展開して、$${hk}$ をかける`,
    figS: f(2, { ap: '2a', pb: '2b' }),
    right: [],
    reason: [`緑の部分の面積は、$${S}$ cm² と表せる。`],
    end: `したがって、この面積は $${half ? '' : '2'}π×$（2つの小さい${sh}の半径の積）になる。`,
    endQuiz: choose(`$${S}$ を、言葉で読むと？`, `$${half ? '' : '2'}π×$（小さい${sh}の半径の積）`, [[`$${half ? '' : '2'}π×$（小さい${sh}の半径の和）`, '$ab$ は、$a$ と $b$ の何？'], [`$${half ? '' : '2'}π×$（大きい${sh}の半径の2乗）`, `大きい${sh}の半径は $a+b$ だよ`]]),
    endWhy: why('答えが、とても短くなったのは？', '$a^2$ と $b^2$ の項が、ちょうど消えて、$2ab$ の項だけが残ったから。', [{ lines: [calc0('(a+b)^2-a^2-b^2'), calc('a^2+2ab+b^2-a^2-b^2'), calc('2ab')], note: '$(a+b)^2$ と $a^2+b^2$ の**ちがい**は、いつも $2ab$' }], '$(a+b)^2=a^2+b^2$ としてしまうと、面積が $0$ になる。おかしいと気づこう。'),
    answer: `$${S}$ cm²`,
    check: `はじめの数では $a=${ra}$、$b=${rb}$。$${half ? '' : '2'}π×${ra}×${rb}=${co(area)}$ で、数で求めた面積と同じ`,
  };
}

/* ---- 入力 ---- */

const G = '図形・規則性';
const R0 = { min: 1, max: 100 } as const;
const wideErr = (a: number, big: number): void => {
  if (a > big) throw new UserError('道のはばが大きすぎて、図がかけません。はばは、内がわの長さより小さい数にしてください');
};
export const GEOM: Part[] = [
  {
    kind: {
      k: 'road',
      name: '道の面積 S＝aℓ',
      group: G,
      sub: '正方形・円のまわりの道',
      form: '{a} の土地のまわりの道\n1辺・半径 {0} m、はば {1} m',
      f: [{ name: '1辺・半径', ops: '', size: 's' }, { name: 'はば', ops: '', size: 's' }],
      o: [{ name: '土地の形', items: [{ v: 'sq', t: '正方形' }, { v: 'ci', t: '円' }] }],
      ex: [vals('road', [10, 2], ['sq']), vals('road', [10, 2], ['ci']), vals('road', [6, 3], ['ci'])],
    },
    read(v) {
      const p = rInt(v.f[0], '1辺・半径', R0),
        a = rInt(v.f[1], 'はば', R0),
        c = rOpt(v, 0, ['sq', 'ci'] as const) === 'ci';
      wideErr(a, p);
      const g: Road = c ? { t: 'circle', r: p } : { t: 'rect', w: p, h: p };
      const nm = c ? '円の形の池' : '正方形の土地';
      return { text: `${c ? '円' : '正方形'}のまわりの道：${c ? '半径' : '1辺'} ${p} m、はば ${a} m`, ask: { text: `${nm}のまわりに、はばが一定の道がある。\n道の面積を $S$、道のはばを $a$、道のまん中を通る線の長さを $ℓ$ とするとき、$S=aℓ$ となることを証明しよう。\nはじめに、${c ? '半径' : '1辺'} $${p}$ m、はば $${a}$ m でためす。`, fig: roadFig(g, a, 'base', { in: `${p}`, a: `${a}`, name: c ? '池' : '土地' }, `${nm}のまわりの道の図`).fig }, start: 'S＝aℓ となることを証明する', solve: () => run(roadSpec(g, a, nm)), data: { g, a } };
    },
  },
  {
    kind: {
      k: 'rroad',
      name: '長方形のまわりの道',
      group: G,
      sub: 'たて・よこがちがうとき',
      form: '長方形の土地のまわりの道\nたて {0} m、よこ {1} m、\nはば {2} m',
      f: [{ name: 'たて', ops: '', size: 's' }, { name: 'よこ', ops: '', size: 's' }, { name: 'はば', ops: '', size: 's' }],
      ex: [vals('rroad', [8, 12, 2]), vals('rroad', [6, 10, 1])],
    },
    read(v) {
      const h = rInt(v.f[0], 'たて', R0),
        w = rInt(v.f[1], 'よこ', R0),
        a = rInt(v.f[2], 'はば', R0);
      if (h === w) throw new UserError('たてとよこが同じなら正方形です。「道の面積 S＝aℓ」の型で、正方形をえらんでください');
      wideErr(a, Math.min(h, w));
      const g: Road = { t: 'rect', w, h };
      return { text: `長方形のまわりの道：たて ${h} m、よこ ${w} m、はば ${a} m`, ask: { text: `長方形の土地のまわりに、はばが一定の道がある。\n道の面積を $S$、道のはばを $a$、道のまん中を通る線の長さを $ℓ$ とするとき、$S=aℓ$ となることを証明しよう。\nはじめに、たて $${h}$ m、よこ $${w}$ m、はば $${a}$ m でためす。`, fig: roadFig(g, a, 'base', { in: `${w}`, in2: `${h}`, a: `${a}`, name: '土地' }, '長方形の土地のまわりの道の図').fig }, start: 'S＝aℓ となることを証明する', solve: () => run(roadSpec(g, a, '長方形の土地')), data: { g, a } };
    },
  },
  {
    kind: {
      k: 'track',
      name: 'トラックの道',
      group: G,
      sub: '直線と半円をつないだ形',
      form: '直線と半円をつないだ形の\nまわりの道。直線 {0} m、\n半円の半径 {1} m、はば {2} m',
      f: [{ name: '直線の長さ', ops: '', size: 's' }, { name: '半円の半径', ops: '', size: 's' }, { name: 'はば', ops: '', size: 's' }],
      ex: [vals('track', [50, 20, 4]), vals('track', [20, 10, 3])],
    },
    read(v) {
      const w = rInt(v.f[0], '直線の長さ', R0),
        r = rInt(v.f[1], '半円の半径', R0),
        a = rInt(v.f[2], 'はば', R0);
      wideErr(a, r);
      const g: Road = { t: 'track', w, r };
      return { text: `トラックの道：直線 ${w} m、半径 ${r} m、はば ${a} m`, ask: { text: `長方形の両はしに半円をつけた形のしばふのまわりに、はばが一定の道がある。\n道の面積を $S$、道のはばを $a$、道のまん中を通る線の長さを $ℓ$ とするとき、$S=aℓ$ となることを証明しよう。\nはじめに、直線 $${w}$ m、半円の半径 $${r}$ m、はば $${a}$ m でためす。`, fig: roadFig(g, a, 'base', { in: `${r}`, in2: `${w}`, a: `${a}`, name: 'しばふ' }, '直線と半円をつないだ形のまわりの道の図').fig }, start: 'S＝aℓ となることを証明する', solve: () => run(roadSpec(g, a, '直線と半円をつないだ形')), data: { g, a } };
    },
  },
  {
    kind: {
      k: 'fan',
      name: 'おうぎ形の帯',
      group: G,
      sub: '中心角のある、まがった道',
      form: 'おうぎ形の外がわの、\nはばが一定の帯。半径 {0} m、\nはば {1} m、中心角 {2} 度',
      f: [{ name: '内がわの半径', ops: '', size: 's' }, { name: 'はば', ops: '', size: 's' }, { name: '中心角', ops: '', size: 's' }],
      ex: [vals('fan', [6, 2, 90]), vals('fan', [9, 4, 120])],
    },
    read(v) {
      const r = rInt(v.f[0], '内がわの半径', R0),
        a = rInt(v.f[1], 'はば', R0),
        x = rInt(v.f[2], '中心角', { min: 0, max: 360 });
      if (x < 20 || x > 340) throw new UserError(x === 360 ? '360 度だと円です。「道の面積 S＝aℓ」の型で、円をえらんでください' : '中心角は、20 度から 340 度までの整数にしてください');
      wideErr(a, r);
      const g: Road = { t: 'fan', r, x };
      return { text: `おうぎ形の帯：半径 ${r} m、はば ${a} m、中心角 ${x}°`, ask: { text: `中心角が $${x}°$ の、2つのおうぎ形にはさまれた、はばが一定の図形がある。\n面積を $S$、はばを $a$、はばのまん中を通る線の長さを $ℓ$ とするとき、$S=aℓ$ となることを証明しよう。\nはじめに、内がわの半径 $${r}$ m、はば $${a}$ m でためす。`, fig: roadFig(g, a, 'base', { in: `${r}`, a: `${a}` }, 'おうぎ形の外がわにある、はばが一定の図形').fig }, start: 'S＝aℓ となることを証明する', solve: () => run(roadSpec(g, a, 'おうぎ形')), data: { g, a } };
    },
  },
  {
    kind: {
      k: 'geo',
      name: '線分上の点と面積',
      group: G,
      sub: '2つの正方形・半円・円',
      form: '線分 AB 上に点 P がある。\nAP ＝ {0} cm、PB ＝ {1} cm\n{a}',
      f: [{ name: 'AP', ops: '', size: 's' }, { name: 'PB', ops: '', size: 's' }],
      o: [{ name: '調べる面積', items: (['sum', 'dif', 'rec', 'knife', 'ring'] as const).map((v) => ({ v, t: GEO[v] })) }],
      ex: [vals('geo', [8, 4], ['sum']), vals('geo', [6, 4], ['knife']), vals('geo', [7, 3], ['rec']), vals('geo', [8, 6], ['ring'])],
    },
    read(v) {
      const a = rInt(v.f[0], 'AP', R0),
        b = rInt(v.f[1], 'PB', R0),
        k = rOpt(v, 0, ['sum', 'dif', 'rec', 'knife', 'ring'] as const);
      if (a <= b) throw new UserError('点 P を B に近いほうにとります。AP を PB より長くしてください');
      const q: Record<GK, string> = {
        sum: `線分 AB の中点を M とし、線分 MB 上に点 P をとる。\nAP、PB を1辺とする正方形の面積の和は、AM、MP を1辺とする正方形の面積の和の 2 倍になることを証明しよう。`,
        dif: `線分 AB の中点を M とし、線分 MB 上に点 P をとる。\nAP、PB を1辺とする正方形の面積の差は、$2×AB×MP$ に等しいことを証明しよう。`,
        rec: `線分 AB の中点を M とし、線分 MB 上に点 P をとる。\nAP、PB を2辺とする長方形の面積は、$AM^2-MP^2$ に等しいことを証明しよう。`,
        knife: `線分 AB 上に点 P をとり、AB、AP、PB を直径とする半円を、同じがわにかく。\n3つの半円にかこまれた部分の面積を、簡単な式で表そう。`,
        ring: `線分 AB 上に点 P をとり、AB、AP、PB を直径とする円をかく。\n大きい円から、2つの小さい円をとった部分の面積を、簡単な式で表そう。`,
      };
      return { text: `線分上の点：${GEO[k]}（AP ${a} cm、PB ${b} cm）`, ask: { text: `${q[k]}\nはじめに、$AP=${a}$ cm、$PB=${b}$ cm でためす。`, fig: abFig(k, a, b, 0, { ap: `${a}`, pb: `${b}` }, `線分 AB 上に点 P をとった図。${GEO[k]}`) }, start: k === 'knife' || k === 'ring' ? '面積を、簡単な式で表す' : '等しくなることを証明する', solve: () => run(geoSpec(k, a, b)), data: { k, a, b } };
    },
  },
];
