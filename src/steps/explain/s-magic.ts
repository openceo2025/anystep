/* 数のふしぎ：前の2つをたす列（fib）、誕生日当て（bday）。 */
import { UserError } from '../../core/step.ts';
import { choose, steps, why } from '../../kit/build.ts';
import { calc, calc0, ctr, say } from '../../kit/line.ts';
import { rInt, rOpt, vals } from '../../kit/vals.ts';
import { chooseVal } from '../../kit/value.ts';
import { at, boxAt as box, paper, PW } from '../../figure/chart.ts';
import { seg, txt, type El, type Pen, type Scene } from '../../figure/scene.ts';
import { mxOf, pol, Shiki, type Job, type Part } from './core.ts';
import { fitSize } from './figs.ts';
import { whyExample } from './whys.ts';

/* ---- 前の2つをたす列 ---- */

/** i 番目（1から）の、a と b の係数 */
export const coefs = (i: number): [number, number] => {
  let p: [number, number] = [1, 0],
    q: [number, number] = [0, 1];
  for (let k = 1; k < i; k++) [p, q] = [q, [p[0] + q[0], p[1] + q[1]]];
  return p;
};
const term = (i: number): string => mxOf(pol({ a: coefs(i)[0], b: coefs(i)[1] }));

/** ますをならべた図。show 番目まで書く */
function listFig(n: number, show: number, text: (i: number) => string, hot: Record<number, Pen>, alt: string): Scene {
  const cols = n > 10 ? 3 : 2,
    rows = Math.ceil(n / cols);
  const w = PW / cols,
    h = n > 10 ? 27 : 30;
  const els: El[] = [];
  for (let i = 1; i <= n; i++) {
    const c = Math.floor((i - 1) / rows),
      r = (i - 1) % rows;
    const x = c * w,
      y = r * h;
    els.push(box(`c${i}`, x + 1.5, y + 1.5, w - 3, h - 3, { pen: hot[i] ?? 'g', fill: hot[i] ? 0.25 : 0.07, w: hot[i] ? 2 : 1, enter: 'none' }));
    els.push(txt(`k${i}`, at(x + 15, y + h / 2), `${i}`, { size: 11.5, pen: 'g', enter: 'none' }));
    if (i <= show) els.push(txt(`v${i}`, at(x + 26 + (w - 30) / 2, y + h / 2), text(i), { size: fitSize(text(i), w - 32, 16), bold: true, ...(hot[i] ? { pen: hot[i] } : {}) }));
  }
  return paper(els, rows * h, alt);
}
function fibJob(a: number, b0: number, last: boolean): Job {
  const n = last ? 17 : 10;
  const v = (i: number): number => coefs(i)[0] * a + coefs(i)[1] * b0;
  const fN = (show: number, hot: Record<number, Pen> = {}): Scene => listFig(n, show, (i) => `${v(i)}`, hot, `1番目 ${a}、2番目 ${b0} から、前の2つの数をたしてならべた列`);
  const fL = (show: number, hot: Record<number, Pen> = {}): Scene => listFig(n, show, term, hot, '1番目を a、2番目を b として、列の数を文字で表した図');
  const sum = Array.from({ length: 10 }, (_, i) => v(i + 1)).reduce((x, y) => x + y, 0);
  return {
    text: last ? `${a}、${b0}、…の列の、17番目の一の位` : `${a}、${b0}、…の列の、10番目までの和`,
    ask: { text: `1番目を $${a}$、2番目を $${b0}$ とし、3番目からは、**前の2つの数の和**をならべていく。\n${last ? '17番目の数の一の位が、2番目の数だけで決まるわけ' : '10番目までの和が、7番目の数の 11 倍になるわけ'}を、文字を使って説明しよう。` },
    start: last ? '17番目の一の位の、きまりを見つける' : '10番目までの和の、きまりを見つける',
    solve() {
      const b = steps(),
        S = new Shiki(b);
      b.start(ctr(`${a}, ${b0}, ${v(3)}, "…"`), { label: '問題を読む', goal: '列の作り方を、つかむ', desc: `3番目は $${a}+${b0}=${v(3)}$`, fig: fN(3) });
      S.example([`${v(2)}+${v(3)}=${v(4)}`, `${v(3)}+${v(4)}=${v(5)}`, `${v(4)}+${v(5)}=${v(6)}`], {
        label: '数で作ってみる', goal: '列を、最後まで作る',
        desc: last ? `17番目は $${v(17)}$。一の位は $${v(17) % 10}$` : `7番目は $${v(7)}$。10番目までの和は $${sum}$`,
        quiz: chooseVal('4番目の数は？', `$${v(4)}$`, [[`$${v(3) + a}$`, '前の2つは、2番目と3番目だよ'], [`$${v(3) + 1}$`, '前の2つの数をたそう'], [`$${2 * v(3)}$`, '3番目を2倍するのではなくて、2番目をたすよ']]),
        fig: fN(n, last ? { 17: 'e', 2: 'c' } : { 7: 'e' }),
        why: whyExample(),
      });
      S.letters(['1番目の数を $a$、2番目の数を $b$ とすると、', '3番目は $a+b$、4番目は $a+2b$、5番目は $2a+3b$、… と表せる。'], {
        goal: 'はじめの2つの数を、文字にする', desc: '数のときと同じように、前の2つの式をたしていく',
        quiz: chooseVal('3番目が $a+b$ のとき、4番目は？', '$a+2b$', [['$2a+b$', '4番目は、2番目の $b$ と、3番目の $a+b$ の和だよ'], ['$a+b+1$', '1 ずつふえる列ではないよ'], ['$2a+2b$', '3番目の2倍ではないよ。前の2つをたそう']]),
        fig: fL(5),
        why: why('なぜ、文字は2つでいいの？', '3番目からあとは、はじめの2つで決まる。だから、文字は $a$ と $b$ だけで足りる。', [{ play: [fL(2), fL(3), fL(4), fL(5), fL(6)], note: '前の2つのますの式をたすと、次の式になる' }]),
      });
      if (last) {
        b.add([say('これを続けると、17番目は、'), calc0('610a+987b')], { label: '17番目の式', goal: '同じ計算を、17番目まで続ける', desc: '$a$ の係数どうし、$b$ の係数どうしをたしていく', fig: fL(17, { 17: 'e' }), quiz: chooseVal('15番目が $233a+377b$、16番目が $377a+610b$。17番目は？', '$610a+987b$', [['$610a+610b$', '$b$ の係数も、2つをたそう'], ['$754a+1220b$', '16番目の2倍ではないよ'], ['$377a+987b$', '$a$ の係数も、2つをたそう']]), fresh: true });
        S.A.push(say('これを続けると、17番目は、'), calc0('610a+987b'));
        b.group({ label: '10でくくる', goal: '一の位に関係する部分だけを、残す', desc: '$987b$ を $980b$ と $7b$ に分けて、$10$ でくくる', quiz: chooseVal('$610a+987b$ を、$10×(整数)$ と残りに分けると？', '$10(61a+98b)+7b$', [['$10(61a+98b)$', '$987$ は、10 でわりきれないよ。残りは？'], ['$10(61a+987b)$', '$987b$ も、10 でわった分だけを入れよう'], ['$10(61a+98)+7b$', '$980b$ を 10 でわると、文字はどうなる？']]) });
        b.step(calc('610a+980b+#b{7b}'), { label: '987bを分ける', desc: '$987=980+7$', why: why('なぜ、10 でくくるの？', '10×（整数）の一の位は、いつも 0。だから、一の位を調べるときは、10 でくくれる部分を考えなくてよい。', [{ lines: [calc0('10×61=610'), calc0('10×98=980'), calc0('980+35=1015')], note: '一の位の 5 は、あとからたした 35 の 5 で決まっている' }]) });
        b.step(calc('#c{10}(61a+98b)+#b{7b}'), { label: 'かっこの外に出す', desc: '共通の $10$ を外に出す' });
        S.A.push(calc('10(61a+98b)+7b'));
        const l = [say('$61a+98b$ は整数だから、$10(61a+98b)$ の一の位は 0。'), say('したがって、17番目の数の一の位は、$7b$ の一の位と同じになる。')];
        S.A.push(...l);
        b.add(l, { label: '結論を書く', goal: '式の意味を、言葉で書く', desc: '$b$ は2番目の数。1番目の $a$ は、一の位に関係しない', quiz: choose('一の位を決めているのは、どの部分？', '$7b$', [['$61a+98b$', 'これには 10 がかかっているよ。一の位は、どうなる？'], ['$610a$', '$610a$ の一の位は、いつも何かな？']]), fig: fL(17, { 17: 'e', 2: 'c' }), fresh: true });
        b.add(S.A, { label: '答案にまとめる', goal: 'テストに書く形に、つなげて書く', desc: '「文字で表す → 計算 → 理由 → 結論」の順', why: why('なぜ、17番目を計算しなくていいの？', '2番目の数を 7 倍した、一の位を見ればよいから。', [{ lines: [calc0(`7×${b0}=${7 * b0}`), calc0(`"17番目："${v(17)}`)], note: `どちらも、一の位は $${v(17) % 10}$` }]), fresh: true });
        return b.done({ answer: `一の位は $${v(17) % 10}$（2番目の数の 7 倍の一の位）`, check: `2番目は $${b0}$。$7×${b0}=${7 * b0}$ で、一の位は $${(7 * b0) % 10}$。本当の17番目は $${v(17)}$ で、一の位が同じ！`, doneGoal: '数のふしぎを、説明できた！' });
      }
      b.add([say('7番目は $5a+8b$。10番目までの和は、'), calc0('55a+88b')], { label: '和を計算する', goal: '10番目までの式を、全部たす', desc: '$a$ の係数の和は $1+0+1+1+2+3+5+8+13+21=55$', quiz: choose('$b$ の係数 0、1、1、2、3、5、8、13、21、34 の和は？', '$88$', [['$55$', 'それは、$a$ の係数の和だよ'], ['$54$', '34 まで、全部たそう'], ['$89$', 'もう一度、順にたしてみよう']]), fig: fL(10, { 7: 'e' }), why: why('なぜ、係数だけをたせばいいの？', '同じ文字の項は、係数をたすと1つにまとまるから。', [{ lines: [calc0('(2a+3b)+(3a+5b)'), calc('(2+3)a+(3+5)b'), calc('5a+8b')], note: '5番目と6番目をたして、7番目を作る計算' }]), fresh: true });
      S.A.push(say('7番目は $5a+8b$。10番目までの和は、'), calc0('55a+88b'));
      S.factor(pol({ a: 55, b: 88 }), 11);
      const l = [say('$5a+8b$ は、7番目の数。'), say('したがって、10番目までの和は、7番目の数の 11 倍になる。')];
      S.A.push(...l);
      b.add(l, { label: '結論を書く', goal: 'かっこの中の式が、何を表すか読む', desc: '列の7番目と、同じ式になっている', quiz: choose('$5a+8b$ は、何番目の数？', '7番目', [['5番目', '5番目は $2a+3b$ だよ。図で見よう'], ['8番目', '8番目は $8a+13b$ だよ。図で見よう']]), fresh: true });
      b.add(S.A, { label: '答案にまとめる', goal: 'テストに書く形に、つなげて書く', desc: '「文字で表す → 計算 → 結論」の順', why: why('なぜ、すぐに和が分かるの？', '10個をたさなくても、7番目を 11 倍すればよいから。', [{ lines: [calc0(`11×${v(7)}=${sum}`)], note: '7番目が出てきたとたんに、10番目までの和が言える' }]), fresh: true });
      return b.done({ answer: `7番目の数の 11 倍（$${sum}$）`, check: `順にたすと、和は $${sum}$。7番目は $${v(7)}$ で、$11×${v(7)}=${11 * v(7)}$。同じになった！`, doneGoal: '数のふしぎを、説明できた！' });
    },
  };
}

/* ---- 誕生日当て ---- */

function flowFig(cells: (string | null)[], hot: number, alt: string, split?: [string, string]): Scene {
  const ops = ['×4', '+9', '×25', '"＋日"', '-225'];
  const els: El[] = [];
  const w = 82,
    gap = (PW - 3 * w) / 2,
    h = 38;
  const pos = (i: number): [number, number] => [(i % 3) * (w + gap), i < 3 ? 14 : 92];
  for (let i = 0; i < 6; i++) {
    const [x, y] = pos(i);
    els.push(box(`f${i}`, x, y, w, h, { pen: i === hot ? 'b' : i === 0 ? 'a' : 'g', fill: i === hot ? 0.3 : 0.1, w: i === hot ? 2.2 : 1.2, enter: 'none' }));
    const c = cells[i];
    if (c) els.push(txt(`t${i}`, at(x + w / 2, y + h / 2), c, { size: fitSize(c, w, 17), bold: true }));
    if (i < 5) {
      if (i === 2) {
        els.push(seg('a2', at(x + w / 2, y + h + 3), at(x + w / 2, y + h + 14), { pen: 'g', w: 1.6, enter: 'none' }), seg('a2b', at(x + w / 2, y + h + 14), at(w / 2, y + h + 14), { pen: 'g', w: 1.6, enter: 'none' }), seg('a2c', at(w / 2, y + h + 14), at(w / 2, 90), { pen: 'g', w: 1.6, ends: '>', enter: 'none' }));
        els.push(txt('o2', at(PW / 2, y + h + 14), ops[2], { size: 14, pen: 'd', bold: true, box: true, enter: 'none' }));
      } else {
        els.push(seg(`a${i}`, at(x + w + 3, y + h / 2), at(x + w + gap - 3, y + h / 2), { pen: 'g', w: 1.6, ends: '>', enter: 'none' }));
        els.push(txt(`o${i}`, at(x + w + gap / 2, y + h / 2 - 12), ops[i], { size: 12, pen: 'd', bold: true, enter: 'none' }));
      }
    }
  }
  if (split) {
    const x = 2 * (w + gap);
    els.push(txt('s1', at(x + 18, 92 + h + 12), `"${split[0]}"`, { size: 13, pen: 'a', bold: true }), txt('s2', at(x + 62, 92 + h + 12), `"${split[1]}"`, { size: 13, pen: 'c', bold: true }));
  }
  return paper(els, 92 + h + (split ? 24 : 6), alt);
}
function bdayJob(m: number, d: number): Job {
  const seqN = [m, 4 * m, 4 * m + 9, 25 * (4 * m + 9), 25 * (4 * m + 9) + d, 100 * m + d];
  const L = ['x', '4x', '4x+9', '100x+225', '100x+y+225', '100x+y'];
  const f = (n: number): Scene => flowFig(seqN.map((v, i) => (i <= n ? `${v}` : null)), n, '計算の順を、箱でならべた図', n === 5 ? [`${m}月`, `${d}日`] : undefined);
  const g = (n: number): Scene => flowFig(L.map((v, i) => (i <= n ? v : null)), n, '計算の順を、文字の式でならべた図', n === 5 ? ['月', '日'] : undefined);
  return {
    text: `誕生日当て（${m}月${d}日）`,
    ask: { text: `生まれた月に 4 をかけ、9 をたす。それを 25 倍して、生まれた日をたす。\nこの答えを聞いて 225 をひくと、誕生日が分かる。\n$${m}$ 月 $${d}$ 日の人で試して、そのわけを説明しよう。` },
    start: '誕生日が分かる、しくみを見つける',
    solve() {
      const b = steps(),
        S = new Shiki(b);
      b.start(say(`${m}月${d}日の人の計算`), { label: '問題を読む', goal: '計算の順を、つかむ', desc: '箱を、左上から順に進んでいく', fig: f(0) });
      b.group({ label: '数で計算する', goal: 'まず、誕生日の数で計算してみる', desc: `最後の答えは $${seqN[5]}$。${m}月${d}日の数字が出てきた`, quiz: chooseVal(`月の $${m}$ に 4 をかけて 9 をたすと？`, `$${seqN[2]}$`, [[`$${m * 13}$`, '先に 4 をかけてから、9 をたそう'], [`$${4 * (m + 9)}$`, '9 をたすのは、4 をかけたあとだよ'], [`$${m + 13}$`, '4 は、たすのではなくて、かけるよ']]) });
      b.step([calc0(`${m}×4+9=${seqN[2]}`)], { label: '4倍して9をたす', desc: `$${4 * m}+9=${seqN[2]}$`, fig: f(2), fresh: true });
      b.step([calc0(`${seqN[2]}×25+${d}=${seqN[4]}`)], { label: '25倍して日をたす', desc: `$${seqN[3]}+${d}=${seqN[4]}$`, fig: f(4), fresh: true });
      b.step([calc0(`${seqN[4]}-225=${seqN[5]}`)], { label: '225をひく', desc: `$${seqN[5]}$ の下2けたが日、その上が月になっている`, fig: f(5), why: whyExample(), fresh: true });
      S.letters(['生まれた月を $x$、日を $y$ とする。'], { goal: 'だれの誕生日でもよいように、文字にする', desc: '月も日も、人によって変わる数。だから、別の文字を使う', fig: g(0), why: why('なぜ、文字にするの？', `$${m}$ 月 $${d}$ 日で当たっても、ほかの誕生日でも当たるかは分からない。文字なら、全部の人について、いっぺんに調べられる。`, [{ text: '月は 1 から 12、日は 1 から 31 の整数。どれを入れても、同じ計算になる。' }]) });
      b.add([say('月に 4 をかけて 9 をたし、25 倍すると、'), calc0('25(4x+9)'), calc('100x+225')], { label: '25倍まで計算する', goal: '計算の順に、式にしていく', desc: '分配法則で、$25×4x=100x$、$25×9=225$', quiz: chooseVal('$25(4x+9)$ のかっこをはずすと？', '$100x+225$', [['$100x+9$', '25 は、うしろの 9 にもかけよう'], ['$29x+225$', '$25×4$ は、たし算ではないよ'], ['$100x+34$', '$25×9$ を計算しよう']]), fig: g(3), why: why('なぜ、4 と 25 なの？', '$4×25=100$。100 倍すると、月の数が2けた左に動いて、下に日を書く場所があく。', [{ lines: [ctr(`${m}×100=${m * 100}`), ctr(`${m * 100}+${d}=${seqN[5]}`)], note: '日は大きくても 31。2けたの場所に、ちょうど入る' }]), fresh: true });
      b.add([say('日をたして、225 をひくと、'), calc0('(100x+225)+y-225'), calc('100x+y')], { label: '日をたして225をひく', goal: 'じゃまな数を、消す', desc: '$+225$ と $-225$ が、ちょうど消える', quiz: chooseVal('$100x+225+y-225$ をまとめると？', '$100x+y$', [['$100xy$', '文字がちがう項は、1つにまとめられないよ'], ['$100x+y+450$', '$+225$ と $-225$ を合わせると？'], ['$101x$', '$x$ と $y$ は、ちがう文字だよ']]), fig: g(5), why: why('なぜ、9 をたしたり、225 をひいたりするの？', 'たねを、かくすため。9 は 25 倍されて 225 になるから、最後に 225 をひけば、もとにもどる。', [{ lines: [calc0('9×25=225')], note: '9 をたさなければ、225 をひかなくてもよい。でも、それだと、しくみがすぐ分かってしまう' }]), fresh: true });
      const l = [say('$100x+y$ は、下2けたが $y$、その上の位が $x$ の数。'), say('したがって、答えを見れば、月と日が分かる。')];
      b.add(l, { label: '結論を書く', goal: '式の意味を、言葉で書く', desc: '$10a+b$ が2けたの数を表すのと、同じ考え方', quiz: choose('$100x+y$ の下2けたが表すのは？', '生まれた日', [['生まれた月', '$x$ は 100 倍されているよ。どの位にくる？'], ['月と日の和', '$100x$ と $y$ は、ちがう位に入るよ']]), fresh: true });
      S.A.push(say('月に 4 をかけて 9 をたし、25 倍して日をたし、225 をひくと、'), calc0('25(4x+9)+y-225'), calc('100x+225+y-225'), calc('100x+y'), ...l);
      b.add(S.A, { label: '答案にまとめる', goal: 'テストに書く形に、つなげて書く', desc: '「文字で表す → 計算 → 結論」の順', fresh: true });
      const [p, q] = m === 12 && d === 3 ? [6, 21] : [12, 3];
      return b.done({ answer: '答えは $100x+y$。上の位が月、下2けたが日', check: `$${p}$ 月 $${q}$ 日なら、$25×(4×${p}+9)+${q}-225=${100 * p + q}$。下2けたの ${String(q).padStart(2, '0')} が日、その上の $${p}$ が月。`, doneGoal: 'しくみを、説明できた！' });
    },
  };
}
const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

export const MAGIC: Part[] = [
  {
    kind: {
      k: 'fib', name: '前の2つをたす列', group: '数のふしぎ', sub: '17番目の一の位・10番目までの和',
      form: '1番目が {0}、2番目が {1}。\n前の2つの和をならべる列の、\n{a}は？',
      f: [{ name: '1番目の数', ops: '', size: 's' }, { name: '2番目の数', ops: '', size: 's' }],
      o: [{ name: '調べること', items: [{ v: 'last', t: '17番目の一の位' }, { v: 'sum', t: '10番目までの和' }] }],
      ex: [vals('fib', [3, 5], ['last']), vals('fib', [2, 6], ['sum']), vals('fib', [7, 4], ['last'])],
    },
    read: (v) => fibJob(rInt(v.f[0], '1番目の数', { min: 1, max: 99 }), rInt(v.f[1], '2番目の数', { min: 1, max: 99 }), rOpt(v, 0, ['last', 'sum']) === 'last'),
  },
  {
    kind: {
      k: 'bday', name: '誕生日当て', group: '数のふしぎ', sub: '計算すると、月と日が出てくる',
      form: '{0} 月 {1} 日生まれの人で、\n誕生日当ての計算を調べる',
      f: [{ name: '月', ops: '', size: 's' }, { name: '日', ops: '', size: 's' }],
      ex: [vals('bday', [7, 15]), vals('bday', [11, 3]), vals('bday', [2, 28])],
      note: '計算は「月を4倍 → 9をたす → 25倍 → 日をたす → 225をひく」',
    },
    read(v) {
      const m = rInt(v.f[0], '月', { min: 1, max: 12 }),
        d = rInt(v.f[1], '日', { min: 1, max: 31 });
      if (d > DAYS[m - 1]) throw new UserError(`${m}月に ${d}日はありません。日を見なおしてください`);
      return bdayJob(m, d);
    },
  },
];
