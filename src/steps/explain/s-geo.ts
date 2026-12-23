/* 図形への利用：円のまわり（road・rope）、半円の弧（semi）、何倍かしたときの長さ・面積・体積（flat・vol）。
 *
 * どれも「もとの長さを文字にする → 式を計算する → 消えた文字・残った文字の意味を、言葉にもどす」。 */
import { Q, qadd, qmul, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { choose, steps, why, type Ng } from '../../kit/build.ts';
import { calc, calc0, ctr, eq, say, type Line } from '../../kit/line.ts';
import { rInt, rNum, rOpt, vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import { coefMx, fixed, nMx, nTxt, qnum } from '../../math/num.ts';
import type { Scene } from '../../figure/scene.ts';
import type { Job, Part } from './core.ts';
import { flatFig, ringFig, semiFig, solidFig, type SolidId } from './geofigs.ts';

/* ---- 円のまわり ---- */

const PLACE = {
  earth: { t: '地球の赤道', it: '赤道', who: '地球の半径', body: '地球を、半径 $r$ m の球と見る。' },
  pond: { t: '円い池', it: '池のふち', who: '池の半径', body: '' },
  track: { t: 'トラック', it: '内がわの線', who: '半円の半径', body: 'トラックは、長さ $a$ m の直線2つと、半径 $r$ m の半円2つでできている。' },
} as const;
type PlaceId = keyof typeof PLACE;
const dec = (v: Rat): boolean => [1, 2, 4, 5, 10, 20, 25, 50, 100].includes(v.d);
const nm = (v: Rat): string => nMx(v, dec(v));

function roadJob(h: Rat, id: PlaceId): Job {
  const P = PLACE[id];
  const track = id === 'track';
  const w = nm(h),
    d2 = qmul(h, Q(2));
  const ans = coefMx(d2, 'π', true, dec(d2));
  const R = `r+${w}`;
  const pre = track ? '2a+' : '';
  const f = (stage: 0 | 1 | 2 | 3, r?: number): Scene => ringFig({ stage, track, w: `${w}'m'`, diff: ans, r, l1: '"内がわの1周"', l2: '"外がわの1周"', alt: `${P.t}の、内がわの1周と、${nTxt(h, dec(h))} m 外がわの1周の図` });
  const wide = Number(fixed(d2, 6)) * 3.14159265;
  return {
    text: `${P.t}の${nTxt(h, dec(h))}m外がわを回ると何m長い？`,
    ask: { text: track ? `${P.body}\n内がわの線より $${w}$ m 外がわを1周すると、1周の長さは何 m 長くなるか。円周率を π として求めよう。` : `${P.t}のまわりを1周する。${P.it}より $${w}$ m 外がわを1周すると、1周の長さは何 m 長くなるか。\n円周率を π として求めよう。` },
    start: '1周の長さの差を、文字の式で求める',
    solve() {
      const b = steps();
      const A: Line[] = [];
      b.start(ctr('"（外がわの1周）"-"（内がわの1周）"'), { label: '問題を読む', goal: '何と何の差を求めるか、つかむ', desc: `青が内がわの1周、だいだいが $${w}$ m 外がわの1周。${id === 'earth' ? '地球の半径の数は、使わない' : '半径の数は、書かれていない'}`, fig: f(0) });
      const l1 = [say(track ? `内がわの半円の半径を $r$ m、直線の長さを $a$ m とすると、` : `${P.who}を $r$ m とすると、`), say(`外がわの${track ? '半円' : '円'}の半径は $(${R})$ m と表せる。`)];
      A.push(...l1);
      b.add(l1, {
        label: '半径を文字で表す', goal: '分からない長さを、文字にする', desc: `外がわは、半径が $${w}$ m だけ大きい`,
        quiz: chooseVal(`もとの半径が $r$ m のとき、外がわの半径は？`, `$(${R})$ m`, [[`$(r+${nm(d2)})$ m`, 'それは、直径がのびる長さだね。半径は、いくつのびる？'], h.n === h.d ? ['$r$ m', `それは、内がわの半径だね。外がわは、何 m 長い？`] : [`$${coefMx(h, 'r', true, dec(h))}$ m`, '「何倍」ではなくて、「何 m 長い」だよ'], [`$(r-${w})$ m`, '外がわのほうが、大きい円だよ']]),
        why: why('なぜ、半径が分からなくても進めるの？', '分からない長さは、文字にすれば式が書ける。計算したあとで、その文字が残るか、消えるかを見よう。', [{ play: (track ? [20, 30, 38] : [26, 40, 52]).map((x) => f(1, x)), note: `もとの円が大きくても小さくても、幅は同じ $${w}$ m` }]), fig: f(1), fresh: true,
      });
      const in1 = `${pre}2πr`,
        out1 = `${pre}2π(${R})`;
      const l2 = [say(`内がわの1周は $${in1}$ (m)、`), say(`外がわの1周は $${out1}$ (m)。`)];
      A.push(...l2);
      b.add(l2, {
        label: '1周の長さを表す', goal: `${track ? '直線と半円を合わせて、' : ''}1周の長さを式にする`, desc: track ? '半円2つで、円1つ分。直線の部分は、内も外も $a$ m が2つ' : '（円周）＝（直径）×π＝2π×（半径）',
        quiz: chooseVal('外がわの1周の長さは？', `$${out1}$`, [[`$${pre}π(${R})$`, '円周は「直径×π」。直径は、半径の何倍？'], [`$${pre}π(${R})^2$`, 'それは面積の式だね。長さの式を思い出そう'], [`$${pre}2πr+${w}$`, `のびるのは半径。円周が $${w}$ m のびるわけではないよ`]]),
        why: track ? why('なぜ、半円2つで 2πr なの？', '左右の半円を合わせると、1つの円になる。', [{ lines: [eq('"半円1つ"', '2πr×[1/2]=πr'), eq('"半円2つ"', 'πr×2=2πr')], note: 'まっすぐな所は、内がわも外がわも同じ長さ' }]) : why('なぜ、円周は 2πr なの？', '円周は、直径の π 倍。直径は半径の2倍だから、$2×r×π=2πr$。', [{ lines: [ctr('"直径" ×π=2r×π=2πr')] }], '円周 $2πr$ と、面積 $πr^2$ をとりちがえないように。'),
        fig: f(2), fresh: true,
      });
      const big = `${pre}2πr+${ans}`;
      b.add([say('外がわの1周と、内がわの1周の差は、'), calc0(track ? `\\{${out1}\\}-(${in1})` : `${out1}-${in1}`)], { label: '差を式にする', goal: '外がわから、内がわをひく', desc: track ? 'ひく式を、かっこに入れる' : '「長くなる分」は、ひき算で求める', fresh: true });
      A.push(say('その差は、'), calc0(track ? `\\{${out1}\\}-(${in1})` : `${out1}-${in1}`));
      b.group({ label: '差を計算する', goal: 'かっこをはずして、まとめる', desc: `$2πr$ が消えて、$${ans}$ が残る`, quiz: chooseVal('計算すると、残るのは？', `$${ans}$`, [[`$${w === '1' ? '' : w}π$`, `$2π×${w}$ は、いくつかな？`], [`$2πr+${ans}$`, '$2πr$ は、ひくとどうなる？'], [`$${w}$`, `半径の差が、そのまま1周の差になるかな？`]]) });
      const line3 = track ? `2a+2πr+${ans}-2a-2πr` : `2πr+${ans}-2πr`;
      b.step(calc(line3), { label: 'かっこをはずす', desc: `$2π×(${R})$ は、$2πr$ と $2π×${w}=${ans}$ に分かれる`, why: why('なぜ、うしろにもかけるの？', '分配法則。かっこの外の数は、中のどの項にもかける。', [{ lines: [calc0(`2π(${R})`), calc(`2π×r+2π×${w}`), calc(big.replace('2a+', ''))] }]) });
      b.step(calc(ans), { label: '消える項を消す', desc: `$${track ? '2a$ と $2πr' : '2πr'}$ が消えて、$${ans}$ だけが残った`, fig: f(3), why: why('r が消えたのは、どういう意味？', '答えに半径が出てこない。つまり、もとの円がどんな大きさでも、差は同じになる。', [{ play: (track ? [20, 30, 38] : [24, 40, 52]).map((x) => f(3, x)), note: '円を大きくしても、赤い部分（差）の長さは変わらない' }], '「地球のように大きければ、差も大きいはず」と思いこみやすい。式で、たしかめよう。') });
      A.push(calc(line3), calc(ans));
      const l4 = [say(`したがって、${track ? '半円の半径にも、直線の長さにも' : 'もとの半径に'}関係なく、`), say(`外がわの1周は $${ans}$ m 長くなる。`)];
      A.push(...l4);
      b.add(l4, { label: '意味を言葉にもどす', goal: '式から分かることを、言葉で書く', desc: `$${ans}$ は、およそ $${fixed(Q(Math.round(wide * 1000), 1000), 2)}$。1周で、約 $${fixed(Q(Math.round(wide * 1000), 1000), 1)}$ m の差`, quiz: choose('もとの半径が2倍だったら、差はどうなる？', '変わらない', [['2倍になる', `$${ans}$ の中に、$r$ は残っているかな？`], ['半分になる', `$${ans}$ の中に、$r$ は残っているかな？`]]), fresh: true });
      b.add(A, { label: '答案にまとめる', goal: 'テストに書く形に、つなげて書く', desc: `「文字で表す → 計算 → 意味を言葉にする」の順${track ? '。となりのコースのスタート位置は、この差だけ前にずらす' : ''}`, fresh: true });
      const r1 = 10,
        o1 = qmul(Q(2), qadd(Q(r1), h));
      return b.done({ answer: `$${ans}$ m 長くなる（もとの半径に関係ない）`, check: `$r=${r1}$ として、数でたしかめよう。外がわは $2π×${nm(qadd(Q(r1), h))}=${coefMx(o1, 'π', true, dec(o1))}$、内がわは $2π×${r1}=${2 * r1}π$。${track ? '直線の部分は同じだから、' : ''}差は $${ans}$ m で、同じになった。`, doneGoal: '差が、文字で求められた！' });
    },
  };
}

function ropeJob(L: Rat, id: 'earth' | 'ball'): Job {
  const t = id === 'earth' ? '地球の赤道' : '半径 11 cm のボール';
  const l = nm(L);
  const half = qmul(L, Q(1, 2));
  const a = half.d === 1 ? `[${half.n}/π]` : `[${L.n}/${2 * L.d}π]`;
  const v = qnum(L) / (2 * Math.PI);
  const uc = id === 'earth' ? 'm' : 'cm';
  const f = (stage: 0 | 1 | 2 | 3, r?: number): Scene => ringFig({ stage, w: 'h', diff: `${l}'${uc}'`, r, l1: '"表面にそった長さ"', l2: '"ロープの長さ"', alt: `${t}のまわりに、ロープを少しうかせて1周まいた図` });
  const near = fixed(Q(Math.round(v * 1000), 1000), 2);
  return {
    text: `${id === 'earth' ? '地球' : 'ボール'}にまいたロープを${nTxt(L, dec(L))}${uc}長くすると？`,
    ask: { text: `${t}に、ロープをぴったり1周まく。ロープを $${l}$ ${uc} だけ長くして、どこも同じ高さにうかせると、表面から何 ${uc} うくか。\n円周率を π として求めよう。` },
    start: 'うく高さを、文字の式で求める',
    solve() {
      const b = steps();
      const A: Line[] = [];
      b.start(ctr(`"（ロープ）"-"（表面の1周）"=${l}`), { label: '問題を読む', goal: '分かっている差を、つかむ', desc: `だいだいがロープ、青が表面。ロープは、表面の1周より $${l}$ ${uc} 長い`, fig: f(0) });
      const l1 = [say(`もとの円の半径を $r$ ${uc}、うく高さを $h$ ${uc} とすると、`), say(`ロープの円の半径は $(r+h)$ ${uc} と表せる。`)];
      A.push(...l1);
      b.add(l1, { label: '長さを文字で表す', goal: '分からない長さを、文字にする', desc: id === 'earth' ? '半径の数は書かれていないので $r$、求めたい高さを $h$ とする' : '半径は 11 cm と分かっているけれど、$r$ のまま計算する。答えに半径が関係するかも、分かるから', quiz: chooseVal('ロープが作る円の半径は？', '$r+h$', [['$r+2h$', 'それだと、高さを2回たしているよ。中心からロープまでの長さは？'], ['$rh$', '長さをたすのか、かけるのか、図で見よう'], ['$h$', '中心からの長さで考えよう']]), why: why('なぜ、半径も文字でいいの？', '半径の数を知らなくても、文字のまま計算できる。いらない文字なら、計算の中で消えていく。', [{ play: [f(1, 26), f(1, 40), f(1, 52)], note: 'もとの円の大きさを変えた図' }]), fig: f(1), fresh: true });
      const l2 = [say(`ロープは、表面の1周より $${l}$ ${uc} 長いから、`), eq('2π(r+h)-2πr', l)];
      A.push(...l2);
      b.add(l2, { label: '差で式を立てる', goal: 'ロープの長さの差を、等式にする', desc: '（ロープの長さ）−（表面の1周）が、長くした分', quiz: choose('長くした分を表す式は？', '$2π(r+h)-2πr$', [['$π(r+h)-πr$', '円周は「直径×π」。直径は、半径の2倍だよ'], ['$π(r+h)^2-πr^2$', 'それは、面積の差だね'], ['$2πr-2π(r+h)$', '長いほうから、短いほうをひこう']]), why: why('なぜ、差を考えるの？', '「長くした分」は、新しい長さともとの長さのちがい。だから、ひき算が、そのまま等式になる。', [{ fig: f(2), note: '2本の帯の、長さのちがいが、ロープを長くした分' }]), fig: f(2), fresh: true });
      b.group({ label: '左辺を計算する', goal: 'かっこをはずして、短くする', desc: 'かっこをはずすと、$2πr$ が消える', quiz: chooseVal('左辺を計算すると？', '$2πh$', [['$2πr+2πh$', '$2πr$ は、ひくとどうなる？'], ['$πh$', '$2π×h$ だから…'], ['$2h$', 'π は、消えずに残るよ']]) });
      b.step(eq('2πr+2πh-2πr', l), { label: 'かっこをはずす', desc: '$2π$ を、$r$ にも $h$ にもかける' });
      b.step(eq('2πh', l), { label: '消える項を消す', desc: '$2πr$ から $2πr$ をひくと、0。$2πh$ だけが残る', why: why('r が消えたのは、どういう意味？', 'うく高さは、もとの円の大きさに関係しない、ということ。', [{ play: [f(3, 24), f(3, 40), f(3, 52)], note: '赤い部分（長くした分）が同じなら、うく高さも同じ' }]), fig: f(3) });
      A.push(eq('2πr+2πh-2πr', l), eq('2πh', l));
      b.add(eq('h', a), { label: 'hを求める', goal: '両辺を、同じ数でわる', desc: '両辺を $2π$ でわる', quiz: choose('$h$ は、どうやって求める？', '両辺を $2π$ でわる', [['両辺から $2π$ をひく', '$2πh$ は、$2π×h$ という意味だよ'], ['両辺に $2π$ をかける', '$h$ だけを残すには、何をすればいい？']]) });
      A.push(eq('h', a));
      const l3 = [say(`したがって、もとの円の大きさに関係なく、`), say(`$${a}$ ${uc} うく。`)];
      A.push(...l3);
      b.add(l3, { label: '意味を言葉にもどす', goal: '式から分かることを、言葉で書く', desc: `$${a}$ を小数になおすと、およそ $${near}$。${id === 'ball' ? '11 cm という半径は、使わなかった' : '地球の大きさは、関係なかった'}`, quiz: choose(`もっと大きい球で、同じことをすると？`, '同じ高さだけうく', [['もっと少ししか、うかない', `$h=${a}$ に、$r$ は入っているかな？`], ['もっと高くうく', `$h=${a}$ に、$r$ は入っているかな？`]]), fresh: true });
      b.add(A, { label: '答案にまとめる', goal: 'テストに書く形に、つなげて書く', desc: '「文字で表す → 等式 → 計算 → 意味を言葉にする」の順', why: why('答えに r が無いと、何がいえるの？', '半径が 1 でも 100 でも、同じ答えになる。だから「いつでも」といえる。', [{ lines: [ctr(`h=${a}`)], note: '式の中の文字を見れば、何で決まる数かが分かる' }]), fresh: true });
      return b.done({ answer: `$${a}$ ${uc}（約 $${near}$ ${uc}）`, check: `逆に、半径が $${a}$ ${uc} 大きい円の円周は、$2π×${a}=${l}$ ${uc} だけ長い。問題と合っている。`, doneGoal: 'うく高さが、求められた！' });
    },
  };
}

/* ---- 半円の弧 ---- */

function semiJob(n: number, same: boolean): Job {
  const L = ['a', 'b', 'c'];
  const rs = same ? Array.from({ length: n }, () => 1) : n === 2 ? [2, 1] : [3, 2, 1.5];
  const names = same ? rs.map(() => 'r') : L.slice(0, n);
  const big = same ? `${n}r` : names.join('+');
  const smalls = same ? `πr×${n}` : names.map((x) => `π${x}`).join('+');
  const tot = same ? `${n}πr` : names.map((x) => `π${x}`).join('+');
  const f = (stage: 0 | 1 | 2 | 3, lab = true, withBig = false): Scene => semiFig(rs, { names: lab ? names : undefined, big: withBig ? big : undefined, stage, alt: `AB を直径とする大きい半円の中に、小さい半円が ${n} 個ならんだ図` });
  return {
    text: `大きい半円と、${n}つの小さい半円の弧の長さ`,
    ask: { text: `線分 AB を直径とする半円をかく。AB を${same ? `${n} 等分して` : `${n} つに分けて`}、それぞれを直径とする小さい半円をかく。\n大きい半円の弧の長さと、小さい半円の弧の長さの合計をくらべ、文字を使って説明しよう。` },
    start: '弧の長さの合計を、くらべる',
    solve() {
      const b = steps();
      const A: Line[] = [];
      b.start(ctr(`"青の弧"  "と"  "${same ? 'だいだいの弧' : '中の弧'}の合計"`), { label: '問題を読む', goal: 'くらべる長さを、図で見る', desc: 'A から B まで、大きい弧を1つ通る道と、小さい弧を順に通る道をくらべる', fig: f(0, false) });
      const l1 = [say(same ? '小さい半円の半径を $r$ とすると、' : `小さい半円の半径を、順に $${names.join(', ')}$ とすると、`), say(`大きい半円の半径は $${big}$ と表せる。`)];
      A.push(...l1);
      b.add(l1, {
        label: '半径を文字で表す', goal: '小さい半円の半径を、文字にする', desc: same ? `AB の長さは $2r×${n}=${2 * n}r$。半径は、その半分` : `AB の長さは $${names.map((x) => `2${x}`).join('+')}$。半径は、その半分`,
        quiz: chooseVal('大きい半円の半径は？', `$${big}$`, [[same ? `$${2 * n}r$` : `$${names.map((x) => `2${x}`).join('+')}$`, 'それは AB の長さ、つまり直径だね。半径は？'], same ? [`$r+${n}$`, `小さい直径が ${n} 個ならんでいるよ`] : [`$${names.join('')}$`, '長さは、かけるのではなくて、たすよ'], [same ? `$${n + 1}r$` : `$2${big}$`, 'はじめの1つだけ、直径になっていないかな？']]),
        why: !same ? why('なぜ、半径をたせばいいの？', '小さい直径をつなげると、大きい直径 AB になる。その半分だから、小さい半径の合計が、大きい半径になる。', [{ lines: [calc0(`"AB"=${names.map((x) => `2${x}`).join('+')}`), calc0(`"半径"=(${names.map((x) => `2${x}`).join('+')})×[1/2]`), calc(big)], note: '分ける場所が自由なので、小さい半径は、それぞれちがう文字にする' }]) : why('なぜ、小さいほうを文字にするの？', '大きい半径を文字にすると、小さい半径が分数になる。小さいほうを文字にすれば、分数が出てこない。', [{ lines: [ctr(`R=${n}r`)], note: '大きい半径 $R$ は、たし算やかけ算だけで表せる' }]), fig: f(0, true, true), fresh: true,
      });
      const l2 = [say(`小さい半円の弧の長さの合計は、`), calc0(smalls), ...(same ? [calc(tot)] : [])];
      A.push(...l2);
      b.add(l2, {
        label: '小さい弧をたす', goal: '小さい弧の長さの合計を、式にする', desc: `半円の弧は、円周の半分。${same ? '$2πr×[1/2]=πr$' : '半径 $a$ なら $2πa×[1/2]=πa$'}`,
        quiz: chooseVal(`半径 $${names[0]}$ の半円の弧の長さは？`, `$π${names[0]}$`, [[`$2π${names[0]}$`, 'それは、円1周の長さだよ。半円だから…'], [`$π${names[0]}^2$`, 'それは、円の面積の式だね'], [`$[1/2]π${names[0]}$`, '円周 $2π×$（半径）の、半分だよ']]),
        why: why('なぜ、直径の部分は入れないの？', '「弧の長さ」は、まるい部分だけの長さ。「まわりの長さ」なら、直径もたす。', [{ fig: f(1), note: '光っている、まるい線だけをたす' }], '「弧」と「まわり」を、問題文で見分けよう。'), fig: f(1), fresh: true,
      });
      const l3 = [say('大きい半円の弧の長さは、'), calc0(same ? `2π×${big}×[1/2]` : `2π(${big})×[1/2]`), calc(same ? tot : `π(${big})`), ...(same ? [] : [calc(tot)])];
      A.push(...l3);
      b.group({ label: '大きい弧を求める', goal: '大きい半円の弧の長さも、式にする', desc: `半径 $${big}$ の円周の、半分`, quiz: chooseVal('大きい半円の弧の長さは？', same ? `$${tot}$` : `$π(${big})$`, [[same ? `$${2 * n}πr$` : `$2π(${big})$`, 'それは、円1周の長さだよ'], [same ? `$${n * n}πr$` : `$π${names.join('')}$`, `半径は $${big}$ だよ。もう一度、式に入れよう`], [same ? `$${n + 1}πr$` : `$π(${big})^2$`, '（円周の半分）＝ π×（半径）']]) });
      b.step(l3.slice(0, 2), { label: '式をつくる', desc: `半径 $${big}$ の円周の、半分`, fig: f(2, true, true), fresh: true });
      b.step(l3[2], { label: '数をかける', desc: same ? `$2×${n}×[1/2]=${n}$` : '$2×[1/2]=1$ だから、$π×$（半径）になる' });
      if (!same) b.step(l3[3], { label: 'かっこをはずす', desc: `$π$ を、どの文字にもかける。小さい弧の合計と、くらべやすい形になる` });
      const l4 = [say('どちらも同じ式になるから、'), say('弧の長さの合計は、大きい半円の弧の長さと等しい。')];
      A.push(...l4);
      b.add(l4, {
        label: '結論を書く', goal: '2つの式をくらべて、言葉で書く', desc: `どちらも $${tot}$。どちらの道を通っても、長さは同じ`, quiz: choose('2つの長さをくらべると？', '等しい', [['大きい弧のほうが長い', '2つの式を、ならべてくらべよう'], ['小さい弧の合計のほうが長い', '2つの式を、ならべてくらべよう']]),
        why: why(same ? 'なぜ、分ける数を変えても同じなの？' : 'なぜ、分ける場所を変えても同じなの？', '弧の長さは、直径に比例する。直径の合計がいつも AB だから、弧の合計も変わらない。', [{ play: same ? [2, 3, 4, 6].map((k) => semiFig(Array.from({ length: k }, () => 1), { stage: 1, alt: `小さい半円が ${k} 個の図` })) : [[1, 1], [2, 1], [4, 1], [1, 3]].map((q) => semiFig(q, { stage: 1, alt: 'AB を2つに分けた、小さい半円の図' })), note: same ? '個数がふえると、1つの弧は短くなる。合計は同じ' : 'どこで分けても、合計は同じ' }]), fig: f(3, true, true), fresh: true,
      });
      b.add(A, { label: '答案にまとめる', goal: 'テストに書く形に、つなげて書く', desc: '「文字で表す → それぞれの長さ → くらべる → 結論」の順', fresh: true });
      const nr = same ? 5 : 0;
      return b.done({ answer: '等しい', check: same ? `$r=${nr}$ とすると、小さい弧は $5π$ が ${n} つで $${5 * n}π$。大きい弧は $2π×${5 * n}×[1/2]=${5 * n}π$。同じになる。` : `$${names.map((x, i) => `${x}=${[6, 3, 2][i]}`).join(', ')}$ とすると、小さい弧の合計は $${names.map((_, i) => `${[6, 3, 2][i]}π`).join('+')}=${[6, 3, 2].slice(0, n).reduce((x, y) => x + y, 0)}π$。大きい弧も $${[6, 3, 2].slice(0, n).reduce((x, y) => x + y, 0)}π$ で、同じになる。`, doneGoal: '「いつでも等しい」といえた！' });
    },
  };
}

/* ---- 何倍かしたとき ---- */

/* 倍率は、2乗や約分がしやすいように、いつも分数で書く（0.5 と打っても 1/2） */
const kx = (k: Rat, v: string): string => coefMx(k, v, true);
const sq = (k: Rat): Rat => qmul(k, k);
const kt = (k: Rat): string => nMx(k);
/** 累乗にする前の形。(2r)^2 */
const kpow = (k: Rat, v: string): string => (k.n === 1 && k.d === 1 ? `${v}^2` : `(${kx(k, v)})^2`);

const FLAT = {
  circle: { name: '円', len: '半径', v: 'r', around: { t: '円周', form: (x: string) => `2π×${x}`, base: '2πr' }, area: { t: '面積', base: 'πr^2' } },
  square: { name: '正方形', len: '1辺の長さ', v: 'a', around: { t: 'まわりの長さ', form: (x: string) => `4×${x}`, base: '4a' }, area: { t: '面積', base: 'a^2' } },
} as const;
function flatJob(id: 'circle' | 'square', k: Rat, area: boolean): Job {
  const D = FLAT[id],
    W = area ? D.area : D.around;
  const v = D.v,
    nv = kx(k, v);
  const pi = id === 'circle' && area ? 'π' : '';
  const r2 = area ? sq(k) : k;
  const base = W.base;
  const res = area ? `${kx(r2, `${pi}${v}^2`)}` : kx(qmul(k, Q(id === 'circle' ? 2 : 4)), id === 'circle' ? 'πr' : 'a');
  const sub = area ? (pi ? `π×${kpow(k, v)}` : kpow(k, v)) : (W as typeof D.around).form(nv);
  const f = (stage: 0 | 1 | 2): Scene => flatFig(id, qnum(k), { a: v, b: stage === 0 ? '"？"' : nv, area, stage, alt: `もとの${D.name}と、${D.len}を ${nTxt(k)} 倍にした${D.name}` });
  const ex: Ng[] = area
    ? [[`$${kt(k)}$ 倍`, `たてもよこも $${kt(k)}$ 倍になるよ。面積では、$${kt(k)}$ を何回かける？`], [`$${kt(qmul(k, Q(2)))}$ 倍`, '2乗は、2倍とはちがうよ'], [`$${kt(qmul(sq(k), k))}$ 倍`, '$2$ 乗だから、かけるのは2回だよ']]
    : [[`$${kt(sq(k))}$ 倍`, 'それは、面積のときだね。長さは、1方向だけだよ'], [`$${kt(qmul(k, Q(id === 'circle' ? 2 : 4)))}$ 倍`, `もとの $${base}$ とくらべて、何倍かを答えよう`]];
  return {
    text: `${D.len}を${nTxt(k)}倍にした${D.name}の${W.t}`,
    ask: { text: `${D.name}の${D.len}を $${kt(k)}$ 倍にすると、${W.t}はもとの何倍になるか。\n文字を使って説明しよう。` },
    start: `${W.t}が何倍になるかを求める`,
    solve() {
      const b = steps();
      const A: Line[] = [];
      b.start(ctr(`"もとの${D.name} → ${D.len}を "${kt(k)}" 倍"`), { label: '問題を読む', goal: '何と何をくらべるか、つかむ', desc: `左がもとの${D.name}、右が${D.len}を $${kt(k)}$ 倍にした${D.name}`, fig: f(0) });
      const l1 = [say(`もとの${D.name}の${D.len}を $${v}$ とすると、`), say(`新しい${D.name}の${D.len}は $${nv}$ と表せる。`)];
      A.push(...l1);
      b.add(l1, { label: '長さを文字で表す', goal: 'もとの長さを、文字にする', desc: `$${kt(k)}$ 倍だから、$${v}$ に $${kt(k)}$ をかける`, quiz: chooseVal(`${D.len}を $${kt(k)}$ 倍にすると？`, `$${nv}$`, [[`$${v}+${kt(k)}$`, '「何倍」は、かけ算だよ'], [`$${v}^2$`, `$${v}$ に $${v}$ をかけるわけではないよ`], [`$${kx(qmul(k, Q(2)), v)}$`, `$${kt(k)}×${v}$ を、× を使わずに書こう`]]), why: why('なぜ、文字を使うの？', `「もとの長さが 5 のとき」だけでなく、どんな大きさの${D.name}でも成り立つことを示すため。`, [{ play: [f(1), flatFig(id, qnum(k), { a: v, b: nv, area, stage: 0, alt: 'もとの図形と、大きさを変えた図形' })], note: `$${v}$ が何でも、右はいつも左の $${kt(k)}$ 倍` }]), fig: f(1), fresh: true });
      const l2 = say(`もとの${W.t}は、$${base}$。`);
      A.push(l2);
      b.add(l2, { label: `もとの${W.t}を表す`, goal: 'くらべるもとになる式を書く', desc: id === 'circle' ? (area ? '（円の面積）＝ π×（半径）の2乗' : '（円周）＝2π×（半径）') : area ? '（正方形の面積）＝（1辺）×（1辺）' : '辺が4本ある', quiz: chooseVal(`もとの${W.t}は？`, `$${base}$`, id === 'circle' ? [[area ? '$2πr$' : '$πr^2$', area ? 'それは、円周の式だね' : 'それは、面積の式だね'], ['$πr$', area ? '半径は、2回かけるよ' : '円周は「直径×π」だよ']] : [[area ? '$4a$' : '$a^2$', area ? 'それは、まわりの長さだね' : 'それは、面積の式だね'], ['$2a$', '辺が何本あるか、図で見よう']]), fresh: true });
      b.group({ label: `新しい${W.t}を計算する`, goal: `新しい長さを入れて、${W.t}を求める`, desc: `$${sub}=${res}$`, quiz: chooseVal(area ? `$${kpow(k, v)}$ を計算すると？` : `$${sub}$ を計算すると？`, area ? `$${kx(r2, `${v}^2`)}$` : `$${res}$`, area ? [[`$${kx(k, `${v}^2`)}$`, `かっこの2乗は、$${kt(k)}$ も2回かけるよ`], [`$${kx(qmul(k, Q(2)), `${v}^2`)}$`, `$${kt(k)}^2$ は、$${kt(k)}×2$ ではないよ`], [`$${kx(r2, v)}$`, `$${v}×${v}$ は、$${v}^2$ だよ`]] : [[`$${kx(qadd(k, Q(id === 'circle' ? 2 : 4)), id === 'circle' ? 'πr' : 'a')}$`, '数どうしは、かけるよ'], [`$${kx(k, id === 'circle' ? 'πr' : 'a')}$`, 'もとの式の係数も、わすれずにかけよう']]) });
      b.step([say(`新しい${W.t}は、`), calc0(sub)], { label: '新しい長さを入れる', desc: `$${v}$ の所に、$${nv}$ を${area ? '、かっこをつけて' : ''}入れる`, fresh: true });
      if (area) b.step(calc(`${pi ? 'π×' : ''}${kt(k)}×${v}×${kt(k)}×${v}`), { label: '2乗をほどく', desc: `$${kpow(k, v)}$ は、$${nv}$ を2回かけること`, why: why(`なぜ、${'$'}${kt(k)}${'$'} も2回かけるの？`, 'かっこの2乗は、かっこの中の全部を2回かけること。', [{ lines: [calc0(kpow(k, v)), calc(`${kt(k)}×${v}×${kt(k)}×${v}`), calc(kx(r2, `${v}^2`))] }, { fig: f(2), note: 'たてもよこも、同じ倍率で変わる' }], `$${kpow(k, v)}$ を $${kx(k, `${v}^2`)}$ としてしまうまちがいが多い。`) });
      b.step(calc(res), { label: 'まとめる', desc: '数は数、文字は文字でまとめる', fig: f(2), ...(area ? {} : { why: why('なぜ、長さは同じ倍率なの？', `${W.t}の式に、${D.len}は1回だけ出てくる。だから、倍率もそのまま1回かかる。`, [{ lines: [calc0(base), calc0(`${base.replace(v, '')}×${v}`)], note: `$${v}$ が1つだけ` }]) }) });
      A.push(say(`新しい${W.t}は、`), calc0(sub), calc(res));
      const cmp = area ? `${kt(r2)}×${pi}${v}^2` : `${kt(r2)}×${base}`;
      const l3 = [say(`$${res}=${cmp}$ だから、`), say(`${W.t}は、もとの $${kt(r2)}$ 倍になる。`)];
      A.push(...l3);
      b.add(l3, { label: '何倍かを読み取る', goal: 'もとの式と、くらべる', desc: r2.d === 1 ? `もとの $${base}$ が、ちょうど $${kt(r2)}$ 個分` : `もとの $${base}$ に、$${kt(r2)}$ をかけた大きさ`, quiz: chooseVal(`$${res}$ は、もとの $${base}$ の何倍？`, `$${kt(r2)}$ 倍`, ex), why: why(area ? 'なぜ、2回かかるの？' : `なぜ、${kt(k).length < 4 && k.d === 1 ? kt(k) : '同じ'}倍なの？`, area ? '面積は、2つの方向に広がるから。たてで1回、よこで1回、倍率がかかる。' : '長さは、1つの方向だけだから。', [{ fig: flatFig('square', 2, { a: 'a', b: '2a', area: true, stage: 2, alt: '1辺を2倍にした正方形の中に、もとの正方形が4つ入る図' }), note: '正方形で見ると、1辺が2倍なら、面積は $2×2=4$ 倍。まわりの長さは2倍' }]), fresh: true });
      b.add(A, { label: '答案にまとめる', goal: 'テストに書く形に、つなげて書く', desc: '「文字で表す → もとの式 → 新しい式 → くらべる」の順', fresh: true });
      const t = 6,
        n1 = qmul(k, Q(t));
      const pt = (q: Rat): string => (id === 'circle' ? coefMx(q, 'π', true) : kt(q));
      const o1 = area ? Q(t * t) : Q((id === 'circle' ? 2 : 4) * t),
        o2 = area ? sq(n1) : qmul(n1, Q(id === 'circle' ? 2 : 4));
      return b.done({ answer: `$${kt(r2)}$ 倍`, check: `${D.len}が 6 のときでたしかめよう。もとは $${pt(o1)}$、新しいほうは $${pt(o2)}$。$${kt(o2)}÷${kt(o1)}=${kt(r2)}$ で、合っている。`, doneGoal: '何倍になるか、説明できた！' });
    },
  };
}

const VOL: Record<SolidId, { t: string; base: string; rad: string; v: string; pre: string; third: boolean }> = {
  cyl: { t: '円柱', base: '底面の半径', rad: '半径', v: 'r', pre: 'π', third: false },
  cone: { t: '円錐', base: '底面の半径', rad: '半径', v: 'r', pre: 'π', third: true },
  prism: { t: '正四角柱', base: '底面の1辺', rad: '1辺', v: 'a', pre: '', third: false },
  pyr: { t: '正四角錐', base: '底面の1辺', rad: '1辺', v: 'a', pre: '', third: true },
};
function volJob(id: SolidId, ka: Rat, kb: Rat): Job {
  const D = VOL[id];
  const v = D.v;
  const third = D.third ? '[1/3]' : '';
  const one = `${D.pre}${v}^2h`;
  const base = `${third}${one}`;
  const a2 = sq(ka),
    k = qmul(a2, kb);
  const na = kx(ka, v),
    nh = kx(kb, 'h');
  const sub = `${third ? `${third}×` : ''}${D.pre ? 'π×' : ''}${kpow(ka, v)}×${nh}`;
  const mid = `${third ? `${third}×` : ''}${D.pre ? 'π×' : ''}${kx(a2, `${v}^2`)}×${nh}`;
  const k1 = k.n === k.d,
    b1 = kb.n === kb.d;
  const res = k1 ? base : `${kt(k)}×${base}`;
  const f = (new2: boolean, hot?: 'base' | 'h'): Scene => solidFig(id, qnum(ka), qnum(kb), { l1: [v, 'h'], l2: new2 ? [na, nh] : ['"？"', '"？"'], hot, alt: `もとの${D.t}と、${D.base}と高さを変えた${D.t}` });
  const a1 = ka.n === ka.d;
  return {
    text: `${D.base}${a1 ? 'そのまま' : `${nTxt(ka)}倍`}・高さ${b1 ? 'そのまま' : `${nTxt(kb)}倍`}の${D.t}の体積`,
    ask: { text: `${D.t}の${D.base}${a1 ? 'は変えないで' : `を $${kt(ka)}$ 倍${b1 ? 'にして' : ''}`}、高さ${b1 ? 'は変えないと' : `を $${kt(kb)}$ 倍にすると`}、体積はもとの何倍になるか。\n文字を使って説明しよう。` },
    start: '体積が何倍になるかを求める',
    solve() {
      const b = steps();
      const A: Line[] = [];
      b.start(ctr(`${a1 ? `"${D.rad} そのまま"` : `"${D.rad} "${kt(ka)}" 倍"`}"、"${b1 ? '"高さ そのまま"' : `"高さ "${kt(kb)}" 倍"`}`), { label: '問題を読む', goal: '何が何倍になるか、つかむ', desc: `左がもとの${D.t}、右が新しい${D.t}。図の大きさは、正確ではない`, fig: f(false) });
      const l1 = [say(`もとの${D.t}の${D.base}を $${v}$、高さを $h$ とすると、`), say(`新しい${D.t}の${D.base}は $${na}$、高さは $${nh}$ と表せる。`)];
      A.push(...l1);
      b.add(l1, { label: '長さを文字で表す', goal: 'もとの長さを、文字にする', desc: `${D.rad}と高さは、別々の長さ。だから、別の文字を使う`, quiz: chooseVal(`新しい${D.t}の、${D.base}と高さは？`, `$${na}$ と $${nh}$`, [[`$${v}+${kt(ka)}$ と $h+${kt(kb)}$`, '「何倍」は、かけ算だよ'], [`$${kx(kb, v)}$ と $${kx(ka, 'h')}$`, '倍率が、入れかわっていないかな？'], [`$${v}^2$ と $h^2$`, '「2乗」と「何倍」は、ちがうよ']]), why: why('なぜ、2種類の文字を使うの？', `${D.rad}と高さは、関係なく決まる長さだから。同じ文字にすると、${D.rad}と高さが等しい形だけの話になってしまう。`, [{ fig: solidFig(id, 1, 1, { l1: [v, 'h'], alt: `${D.base}が ${v}、高さが h の${D.t}` }), note: `どんな形の${D.t}にも使える` }]), fig: f(true), fresh: true });
      const l2 = say(`もとの体積は、$${base}$。`);
      A.push(l2);
      b.add(l2, { label: 'もとの体積を表す', goal: 'くらべるもとになる式を書く', desc: `（体積）＝${third ? '$[1/3]×$' : ''}（底面積）×（高さ）。底面積は $${D.pre}${v}^2$`, quiz: chooseVal('もとの体積は？', `$${base}$`, [[third ? `$${one}$` : `$[1/3]${one}$`, third ? `それは、柱の体積だね。とがった立体は、その何分の1？` : 'それは、とがった立体（錐）の体積だね'], [`$${third ? (D.pre ? '[2/3]πrh' : '[4/3]ah') : D.pre ? '2πrh' : '4ah'}$`, `底面の「まわりの長さ」ではなくて、「面積」を使うよ`], [`$${third}${D.pre}${v}h$`, `底面積では、$${v}$ を何回かける？`]]), fresh: true });
      b.group({ label: '新しい体積を計算する', goal: '新しい長さを入れて、体積を求める', desc: a1 ? `底面はそのまま、高さだけが $${kt(kb)}$ 倍` : `$${kpow(ka, v)}=${kx(a2, `${v}^2`)}$ に気をつける`, quiz: a1 ? chooseVal('新しい体積の式は？', `$${mid}$`, [[`$${third ? `${third}×` : ''}${D.pre ? 'π×' : ''}${v}^2×(h+${kt(kb)})$`, '「何倍」は、かけ算だよ'], [`$${third ? `${third}×` : ''}${D.pre ? 'π×' : ''}${kpow(kb, v)}×h$`, '何倍になったのは、半径かな？ 高さかな？']]) : chooseVal(`$${kpow(ka, v)}$ を計算すると？`, `$${kx(a2, `${v}^2`)}$`, [[`$${kx(ka, `${v}^2`)}$`, `かっこの2乗は、$${kt(ka)}$ も2回かけるよ`], [`$${kx(qmul(ka, Q(2)), `${v}^2`)}$`, `$${kt(ka)}^2$ は、$${kt(ka)}×2$ ではないよ`], [`$${kx(a2, v)}$`, `$${v}×${v}$ は、$${v}^2$ だよ`]]) });
      b.step([say('新しい体積は、'), calc0(a1 ? mid : sub)], { label: '新しい長さを入れる', desc: a1 ? `$h$ に $${nh}$ を入れる。$${v}$ はそのまま` : b1 ? `$${v}$ に $${na}$ を入れる。$h$ はそのまま` : `$${v}$ に $${na}$、$h$ に $${nh}$ を入れる`, fig: f(true, 'base'), fresh: true });
      if (!a1) b.step(calc(mid), { label: '2乗を計算する', desc: `$${kpow(ka, v)}=${kt(ka)}×${v}×${kt(ka)}×${v}=${kx(a2, `${v}^2`)}$`, why: why('なぜ、倍率を2回かけるの？', '底面は、たてとよこの2つの方向にのびる。だから、底面積には、倍率が2回かかる。', [{ fig: flatFig(D.pre ? 'circle' : 'square', qnum(ka), { a: v, b: na, area: true, stage: 2, alt: '底面だけを取り出して、くらべた図' }), note: `底面積は $${kt(ka)}×${kt(ka)}=${kt(a2)}$ 倍` }], `$${kpow(ka, v)}$ を $${kx(ka, `${v}^2`)}$ としてしまうまちがいが多い。`) });
      b.step(calc(res), { label: 'もとの式をさがす', desc: `${a1 || b1 ? '数だけを前に出す' : `数だけを前に集めると、$${kt(a2)}×${kt(kb)}=${kt(k)}$`}。${k1 ? `残るのは、もとの体積 $${base}$ だけ` : `うしろに、もとの体積 $${base}$ が見える`}`, fig: f(true, 'h'), ...(a1 ? { why: why('なぜ、数を前に集めるの？', 'かけ算は、順番を変えても答えが同じ。もとの式と同じ形を残すと、何倍かが見える。', [{ lines: [ctr(`${res}`)], note: k.d === 1 ? `もとの体積が $${kt(k)}$ 個分` : `もとの体積に、$${kt(k)}$ をかけた大きさ` }]) } : {}) });
      A.push(say('新しい体積は、'), calc0(a1 ? mid : sub), ...(a1 ? [] : [calc(mid)]), calc(res));
      const l3 = say(k1 ? 'したがって、体積は、もとの 1 倍。つまり、変わらない。' : `したがって、体積は、もとの $${kt(k)}$ 倍になる。`);
      A.push(l3);
      b.add(l3, {
        label: '何倍かを読み取る', goal: 'もとの式と、くらべる', desc: a1 ? `底面積はそのまま、高さで $${kt(kb)}$ 倍` : b1 ? `底面積で $${kt(a2)}$ 倍、高さはそのまま` : `底面積で $${kt(a2)}$ 倍、高さで $${kt(kb)}$ 倍。合わせて $${kt(k)}$ 倍`,
        quiz: chooseVal('体積は、もとの何倍？', `$${kt(k)}$ 倍`, [[`$${kt(qmul(ka, kb))}$ 倍`, `${D.rad}の倍率は、底面積に2回かかるよ`], [`$${kt(qadd(ka, kb))}$ 倍`, '倍率は、たすのではなくて、かけるよ'], [`$${kt(qmul(qmul(ka, Q(2)), kb))}$ 倍`, `$${kt(ka)}$ の2乗は、$${kt(ka)}×2$ ではないよ`], [`$${kt(a2)}$ 倍`, '高さの倍率も、わすれずにかけよう']]),
        why: why(third ? '1/3 は、どうして関係ないの？' : 'なぜ、文字が消えなくてもいいの？', third ? 'もとの体積にも、新しい体積にも、同じ $[1/3]$ がかかっている。くらべるときは、おたがいに同じだから、倍率に関係しない。' : '求めたいのは「何倍か」。もとの体積と同じ式が残れば、その前の数が答えになる。', [{ lines: [eq('"もとの体積"', `${base}`), eq('"新しい体積"', res)], note: k1 ? '2つの式が、まったく同じ' : 'うしろの部分が、まったく同じ' }]), fresh: true,
      });
      b.add(A, { label: '答案にまとめる', goal: 'テストに書く形に、つなげて書く', desc: '「文字で表す → もとの体積 → 新しい体積 → くらべる」の順', fresh: true });
      const v0 = D.pre ? 'π' : '';
      const o1 = Q(6 * 6 * (third ? 1 : 3)),
        o2 = qmul(o1, k);
      const pt = (q: Rat): string => (v0 ? coefMx(q, 'π', true) : kt(q));
      return b.done({ answer: k1 ? '1 倍（変わらない）' : `$${kt(k)}$ 倍`, check: `$${v}=6$、$h=3$ でたしかめよう。もとの体積は $${pt(o1)}$。新しい体積は、${D.rad} $${kt(qmul(ka, Q(6)))}$、高さ $${kt(qmul(kb, Q(3)))}$ で $${pt(o2)}$。ちょうど $${kt(k)}$ 倍。`, doneGoal: '何倍になるか、説明できた！' });
    },
  };
}

const ratio = (v: Rat, name: string): Rat => {
  if (qnum(v) > 10 || qnum(v) < 0.1) throw new UserError(`${name}は、0.1 から 10 までの数にしてください`);
  if (v.d > 10) throw new UserError(`${name}の分母は、10 までにしてください`);
  return v;
};

export const GEO: Part[] = [
  {
    kind: {
      k: 'road', name: '外がわを1周する', group: '表・図形', sub: '赤道・池・トラックの1周の差',
      form: '{a}の {0} m 外がわを\n1周すると、何 m 長くなる？',
      f: [{ name: '外がわへの長さ', ops: '.', size: 's' }],
      o: [{ name: '場所', items: (Object.keys(PLACE) as PlaceId[]).map((v) => ({ v, t: PLACE[v].t })) }],
      ex: [vals('road', [1], ['track']), vals('road', [2], ['earth']), vals('road', ['1.5'], ['pond'])],
    },
    read(v) {
      const h = rNum(v.f[0], '外がわへの長さ', { pos: true, max: 100 });
      if (!dec(h)) throw new UserError('外がわへの長さは、小数第2位までの数にしてください');
      return roadJob(h, rOpt(v, 0, Object.keys(PLACE) as PlaceId[]));
    },
  },
  {
    kind: {
      k: 'rope', name: 'ロープを長くする', group: '表・図形', sub: '地球にまいたロープは何mうく？',
      form: '{a}にまいたロープを\n{0} だけ長くすると、どれだけうく？',
      f: [{ name: '長くする分', ops: '.', size: 's' }],
      o: [{ name: 'まくもの', items: [{ v: 'earth', t: '地球の赤道（m）' }, { v: 'ball', t: 'ボール（cm）' }] }],
      ex: [vals('rope', [10], ['earth']), vals('rope', [1], ['earth']), vals('rope', [6], ['ball'])],
    },
    read(v) {
      const L = rNum(v.f[0], '長くする分', { pos: true, max: 1000 });
      if (!dec(L)) throw new UserError('長くする分は、小数第2位までの数にしてください');
      return ropeJob(L, rOpt(v, 0, ['earth', 'ball']));
    },
  },
  {
    kind: {
      k: 'semi', name: '半円の弧くらべ', group: '表・図形', sub: '大きい弧と、小さい弧の合計',
      form: '半円の直径を {0} つに{a}、\n小さい半円をかく。弧の合計は？',
      f: [{ name: '分ける数', ops: '', size: 's' }],
      o: [{ name: '分け方', items: [{ v: 'same', t: '等分して' }, { v: 'free', t: '好きな所で分けて' }] }],
      ex: [vals('semi', [2], ['same']), vals('semi', [2], ['free']), vals('semi', [4], ['same'])],
    },
    read(v) {
      const same = rOpt(v, 0, ['same', 'free']) === 'same';
      return semiJob(rInt(v.f[0], '分ける数', { min: 2, max: same ? 6 : 3 }), same);
    },
  },
  {
    kind: {
      k: 'flat', name: '長さ・面積は何倍', group: '表・図形', sub: '円・正方形を大きくする',
      form: '{a}を {0} 倍にすると、\n{b}は何倍？',
      f: [{ name: '倍率', keys: ['frac'], ops: '.', size: 's' }],
      o: [{ name: '変える長さ', items: [{ v: 'circle', t: '円の半径' }, { v: 'square', t: '正方形の1辺' }] }, { name: '求めるもの', items: [{ v: 'around', t: 'まわりの長さ' }, { v: 'area', t: '面積' }] }],
      ex: [vals('flat', [3], ['circle', 'area']), vals('flat', [2], ['square', 'area']), vals('flat', [4], ['circle', 'around']), vals('flat', ['[1/2]'], ['circle', 'area'])],
    },
    read(v) {
      const k = ratio(rNum(v.f[0], '倍率', { pos: true }), '倍率');
      if (k.n === k.d) throw new UserError('1倍では、大きさが変わりません。1 ではない数にしてください');
      return flatJob(rOpt(v, 0, ['circle', 'square']), k, rOpt(v, 1, ['around', 'area']) === 'area');
    },
  },
  {
    kind: {
      k: 'vol', name: '体積は何倍', group: '表・図形', sub: '半径と高さを変えた立体',
      form: '{a}の半径（底面の1辺）を {0} 倍、\n高さを {1} 倍にすると、体積は何倍？',
      f: [{ name: '底面の長さの倍率', keys: ['frac'], ops: '.', size: 's' }, { name: '高さの倍率', keys: ['frac'], ops: '.', size: 's' }],
      o: [{ name: '立体', items: (Object.keys(VOL) as SolidId[]).map((v) => ({ v, t: VOL[v].t })) }],
      ex: [vals('vol', [2, 3], ['cyl']), vals('vol', [3, '[1/2]'], ['cone']), vals('vol', [2, 1], ['cyl']), vals('vol', ['[1/2]', 4], ['pyr'])],
    },
    read(v) {
      const a = ratio(rNum(v.f[0], '底面の長さの倍率', { pos: true }), '底面の長さの倍率'),
        h = ratio(rNum(v.f[1], '高さの倍率', { pos: true }), '高さの倍率');
      if (a.n === a.d && h.n === h.d) throw new UserError('どちらも1倍では、大きさが変わりません。どちらかを、1 ではない数にしてください');
      return volJob(rOpt(v, 0, Object.keys(VOL) as SolidId[]), a, h);
    },
  },
];
