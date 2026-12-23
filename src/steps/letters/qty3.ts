/* 数量を文字で表す（あとから足した、教科書の定番）。画面には依存しない。
 *   left   残りの量（5 m のリボンから x m を 3 本切り取った残り）
 *   trap   台形の面積
 *   solid  直方体・立方体の体積 */
import { why } from '../../kit/build.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { nMx } from '../../math/num.ts';
import { qadd } from '../../core/rational.ts';
import { bars, poly, seg, txt, type El, type Scene } from './el.ts';
import { at, hue, sheet, unitRow } from './figs.ts';
import { amt, needLetter, solveQty, twoLetters, type Amt, type Env, type Mod } from './flow.ts';
import { calc, calc0 } from './lines.ts';
import { cnt, F, NOTE } from './qty1.ts';
import { pts, xyFig } from './qty2.ts';
import { err } from './tree.ts';

/* ---- 残りの量 ---- */

interface Left {
  t: Amt;
  a: Amt;
  m: Amt;
  u: string;
  env: Env;
}
/** 場面ごとの、単位とことば */
const LU: Record<string, { u: string; thing: string; n: string; act: string; one: string }> = {
  m: { u: "'m'", thing: 'リボン', n: '本', act: '切り取った', one: '1本の長さ' },
  cm: { u: "'cm'", thing: 'テープ', n: '本', act: '切り取った', one: '1本の長さ' },
  ml: { u: "'mL'", thing: 'ジュース', n: '人', act: '配った', one: '1人分' },
  l: { u: "'L'", thing: '水', n: '回', act: 'くみ出した', one: '1回の量' },
  mai: { u: '枚', thing: '折り紙', n: '人', act: '配った', one: '1人分' },
  ko: { u: '個', thing: 'あめ', n: '人', act: '配った', one: '1人分' },
};
const val = (x: Amt, env: Env): number => x.n ?? Number(env[/[a-z]/.exec(x.mx)?.[0] ?? '']?.n ?? 1);
export const left: Mod<Left> = {
  kind: {
    k: 'left',
    name: '残りの量',
    group: '単位・1つあたり',
    sub: 'リボンを切り取った残り など',
    form: '{0} {a} から、{1} ずつ\n{2} 本（人・回）分を使った残り',
    f: [F('全部の量', 'm'), F('1つ分の量'), F('いくつ分')],
    o: [{ name: '何の量か', items: Object.entries(LU).map(([v, x]) => ({ v, t: `${x.u.replace(/'/g, '')}（${x.thing}）` })) }],
    ex: [vals('left', ['5', 'x', '3'], ['m']), vals('left', ['a', '8', 'n'], ['mai']), vals('left', ['x', '3', '5'], ['ko'])],
    note: NOTE,
  },
  make(t) {
    const [p, q] = twoLetters(t);
    return t.pick([
      () => vals('left', [t.ri(3, 9), p, t.ri(2, 5)], [t.pick(['m', 'l'])]),
      () => vals('left', [p, t.ri(2, 9), t.ri(2, 8)], [t.pick(['ko', 'mai'])]),
      () => vals('left', [p, t.ri(2, 9), q], [t.pick(['ko', 'mai'])]),
      () => vals('left', [t.ri(5, 15) * 100, p, t.ri(2, 6)], ['ml']),
    ])();
  },
  read(v) {
    const env: Env = {},
      u = rOpt(v, 0, Object.keys(LU));
    const whole = u === 'mai' || u === 'ko';
    const t = amt(v.f[0], '全部の量', env, 100, { max: 99999, int: whole }),
      a = amt(v.f[1], '1つ分の量', env, 2, { max: 99999, int: whole }),
      m = amt(v.f[2], 'いくつ分', env, 3, { int: true, max: 999 });
    needLetter([t, a, m]);
    if (t.n && a.n && m.n && a.n * m.n > t.n) throw err('使う量が、全部の量より多くなっています。数を見直してください');
    /* 全部の量も1つ分も数のときは、もとの量をこえない数をためしの値にする */
    if (t.n && !(a.n && m.n)) for (const k of Object.keys(env)) if (val(a, env) * val(m, env) > t.n) env[k] = { n: 1, d: 1 };
    return { t, a, m, u, env };
  },
  text: ({ t, a, m, u }) => `${t.mx}${LU[u].u.replace(/'/g, '')}から${a.mx}${LU[u].u.replace(/'/g, '')}を${m.mx}${LU[u].n}分使った残り`,
  ask: ({ t, a, m, u }) => `$${t.mx}${LU[u].u}$ の${LU[u].thing}から、$${a.mx}${LU[u].u}$ ずつ ${m.t} ${LU[u].n === '本' ? '本' : `${LU[u].n}${LU[u].n === '人' ? 'に' : ''}`}${LU[u].act}。残りの量を、文字の式で表そう。`,
  start: () => '残りの量を、文字の式で表す',
  solve({ t, a, m, u, env }) {
    const { u: U, thing, n, act, one } = LU[u];
    const r = Math.min(0.75, Math.max(0.35, (val(a, env) * val(m, env)) / val(t, env) || 0.5));
    return solveQty({
      what: '残りの量',
      env,
      unit: U,
      fig: (st) =>
        sheet(
          '全部の量から、使った量をひいた残りの図',
          [
            (y) => bars('t', [{ parts: [{ n: r, v: st < 2 ? '使った量' : `使った量 ${hue(`${a.mx}×${m.mx}`)}`, pen: 'a' }, { n: 1 - r, v: '残り', pen: 'b', hot: st === 1 || st === 3 }], up: [{ of: [0, 1], v: `全部 ${hue(t.mx)}${U}` }] }], { y, h: 32, size: 14.5 }),
            (y) => unitRow({ id: 'u', name: '使った量', each: `${hue(a.mx)}${U}`, n: cnt(m), count: `${hue(m.mx)}${n}分`, max: 60 }, y),
          ],
          { gap: 10 },
        ),
      look: `全部の${thing}は、「使った量」と「残り」に分けられる`,
      words: `全部の量-${one}×${n === '本' ? '本数' : n === '人' ? '人数' : '回数'}`,
      wordsDesc: `全部の量から、${act}分をひいた残り`,
      wordsNg: [
        [`${one}×${n === '本' ? '本数' : n === '人' ? '人数' : '回数'}-全部の量`, '大きいほうから、小さいほうをひこう'],
        [`全部の量-${one}`, 'これでは、1つ分しかひいていないよ'],
        [`全部の量+${one}×${n === '本' ? '本数' : n === '人' ? '人数' : '回数'}`, '使ったのだから、残りは少なくなるはずだよ'],
      ],
      wordsWhy: why('なぜ、ひき算になるの？', '全部から、使った分をとった残りだから、ひき算。', [{ lines: [calc0('10-2×3'), calc('10-6'), calc('4')], note: `$10$ から $2$ ずつ $3$ つ分使うと、残りは $4$。文字のときも、同じ考え方` }], '1つ分だけではなく、使った分を**ぜんぶ**ひこう。'),
      expr: `${t.mx}-${a.mx}×${m.mx}`,
      exprDesc: `${act}分は $${a.mx}×${m.mx}$。それを ${t.t} からひく`,
      exprNg: [[`(${t.mx}-${a.mx})×${m.mx}`, 'ひくのは、1つ分ではなく、使った分ぜんぶだよ'], [`${a.mx}×${m.mx}-${t.mx}`, 'ひく順番が逆だよ'], [`${t.mx}-${a.mx}-${m.mx}`, '使った分は、「1つ分 × いくつ分」のかけ算だよ']],
      exprWhy: why('かけ算とひき算、どちらが先？', 'かけ算（使った分）を先に計算してから、全部の量からひく。', [{ lines: [calc0('10-2×3'), calc('10-6'), calc('4')], note: 'かけ算が先。だから、かっこは要らない' }]),
    });
  },
};

/* ---- 台形 ---- */

interface Trap {
  a: Amt;
  b: Amt;
  h: Amt;
  env: Env;
}
export const trap: Mod<Trap> = {
  kind: {
    k: 'trap',
    name: '台形の面積',
    group: '図形',
    sub: '(上底＋下底)×高さ÷2',
    form: '上底 {0} cm、下底 {1} cm、\n高さ {2} cm の台形の面積',
    f: [F('上底'), F('下底'), F('高さ')],
    ex: [vals('trap', ['a', 'b', 'h']), vals('trap', ['a', 'b', '6']), vals('trap', ['x', '7', '4'])],
    note: NOTE,
  },
  make: (t) => t.pick([() => vals('trap', ['a', 'b', 'h']), () => vals('trap', ['a', 'b', t.ri(3, 9)]), () => vals('trap', ['x', t.ri(4, 9), t.ri(3, 9)])])(),
  read(v) {
    const env: Env = {};
    const a = amt(v.f[0], '上底', env, 3, { max: 9999 }),
      b = amt(v.f[1], '下底', env, 5, { max: 9999 }),
      h = amt(v.f[2], '高さ', env, 4, { max: 9999 });
    needLetter([a, b, h]);
    if (a.mx === b.mx) throw err('上底と下底が同じ長さだと、平行四辺形になります。ちがう長さにしてください');
    return { a, b, h, env };
  },
  text: ({ a, b, h }) => `上底${a.mx}cm、下底${b.mx}cm、高さ${h.mx}cmの台形の面積`,
  ask: ({ a, b, h }) => `上底 $${a.mx}'cm'$、下底 $${b.mx}'cm'$、高さ $${h.mx}'cm'$ の台形がある。面積を、文字の式で表そう。`,
  start: () => '台形の面積を、文字の式で表す',
  solve({ a, b, h, env }) {
    /* 上底のほうが長いと分かっているときは、上を長くかく */
    const up = !!(a.n && b.n && a.n > b.n);
    const fig = (st: number): Scene => {
      const y = 28,
        H = 84,
        x = 46;
      const top: [number, number] = up ? [x, x + 132] : [x + 30, x + 30 + 80],
        bot: [number, number] = up ? [x + 30, x + 30 + 80] : [x, x + 132];
      const els: El[] = [poly('f', pts([[top[0], y], [top[1], y], [bot[1], y + H], [bot[0], y + H]]), { pen: 'a', fill: st >= 1 ? 0.2 : 0.1, w: 2.4 })];
      /* 同じ台形を、さかさまにしてつなげると平行四辺形 */
      if (st >= 1) {
        const w = bot[1] - bot[0];
        els.push(poly('g', pts([[top[1], y], [top[1] + w, y], [bot[1] + (top[1] - top[0]), y + H], [bot[1], y + H]]), { pen: 'g', fill: 0.05, dash: true, w: 1.5 }));
      }
      const hx = up ? bot[0] + 14 : top[0] + 14;
      els.push(
        seg('hh', at(hx, y), at(hx, y + H), { pen: 'c', w: 2, dash: true }),
        txt('ht', at(hx + 26, y + H / 2), `${hue(h.mx)}'cm'`, { size: 15, pen: 'c', bold: true, box: true }),
        txt('tt', at((top[0] + top[1]) / 2, y - 14), `${hue(a.mx)}'cm'`, { size: 15.5, bold: true }),
        txt('bt', at((bot[0] + bot[1]) / 2, y + H + 15), `${hue(b.mx)}'cm'`, { size: 15.5, bold: true }),
      );
      return xyFig(els, y + H + 28, `上底${a.mx}cm、下底${b.mx}cm、高さ${h.mx}cmの台形`);
    };
    /* 上底も下底も数のときは、和を先に計算しておく（答えに (9+3) を残さない） */
    const sum = a.q && b.q ? nMx(qadd(a.q, b.q), true) : null;
    const ab = sum ?? `(${a.mx}+${b.mx})`;
    return solveQty({
      what: '面積',
      env,
      unit: "'cm'^2",
      fig,
      look: '平行な2つの辺が、上底と下底。その間の長さが、高さ',
      words: '(上底+下底)×高さ÷2',
      wordsDesc: '台形の面積の公式',
      wordsNg: [['(上底+下底)×高さ', '同じ台形を2つ合わせた、平行四辺形の面積になるよ'], ['上底×下底×高さ÷2', '上底と下底は、たすよ'], ['上底+下底×高さ÷2', 'かっこが無いと、下底だけに高さをかけることになるよ']],
      wordsWhy: why('台形の面積は、なぜ ÷2 をするの？', '同じ台形をさかさまにしてつなげると、底辺が（上底＋下底）の平行四辺形になる。台形は、その半分。', [{ fig: fig(1), note: 'うすい台形と合わせると、平行四辺形' }, { lines: [calc0('(3+5)×4÷2'), calc('16')], note: '上底 3 cm、下底 5 cm、高さ 4 cm なら 16 cm²' }], '÷2 をわすれやすい。図で「半分」を思い出そう。'),
      expr: `${ab}×${h.mx}÷2`,
      exprDesc: sum ? `上底と下底の和は $${a.mx}+${b.mx}=${sum}$。高さは ${h.t}` : `上底は ${a.t}、下底は ${b.t}、高さは ${h.t}`,
      exprNg: [[`${ab}×${h.mx}`, '÷2 をわすれていないかな'], [`${a.mx}+${b.mx}×${h.mx}÷2`, '上底と下底の和には、かっこが要るよ'], [`${a.mx}×${b.mx}×${h.mx}÷2`, '上底と下底は、たすよ']],
    });
  },
};

/* ---- 直方体・立方体の体積 ---- */

interface Solid {
  a: Amt;
  b: Amt;
  c: Amt;
  env: Env;
}
export const solid: Mod<Solid> = {
  kind: {
    k: 'solid',
    name: '直方体の体積',
    group: '図形',
    sub: '立方体もできる',
    form: 'たて {0} cm、よこ {1} cm、\n高さ {2} cm の直方体の体積',
    f: [F('たて'), F('よこ'), F('高さ')],
    ex: [vals('solid', ['a', 'b', '5']), vals('solid', ['a', 'a', 'a']), vals('solid', ['x', 'x', '3'])],
    note: '3つとも同じ文字にすると、立方体になる',
  },
  make: (t) => t.pick([() => vals('solid', ['a', 'b', t.ri(2, 9)]), () => vals('solid', ['a', 'b', 'c']), () => vals('solid', ['a', 'a', 'a']), () => vals('solid', ['x', 'x', t.ri(2, 9)])])(),
  read(v) {
    const env: Env = {};
    const a = amt(v.f[0], 'たて', env, 3, { max: 9999 }),
      b = amt(v.f[1], 'よこ', env, 5, { max: 9999 }),
      c = amt(v.f[2], '高さ', env, 4, { max: 9999 });
    needLetter([a, b, c]);
    return { a, b, c, env };
  },
  text: ({ a, b, c }) => (a.mx === b.mx && b.mx === c.mx ? `1辺${a.mx}cmの立方体の体積` : `たて${a.mx}cm、よこ${b.mx}cm、高さ${c.mx}cmの直方体の体積`),
  ask: ({ a, b, c }) => (a.mx === b.mx && b.mx === c.mx ? `1辺が $${a.mx}'cm'$ の立方体がある。体積を、文字の式で表そう。` : `たて $${a.mx}'cm'$、よこ $${b.mx}'cm'$、高さ $${c.mx}'cm'$ の直方体がある。体積を、文字の式で表そう。`),
  start: ({ a, b, c }) => `${a.mx === b.mx && b.mx === c.mx ? '立方体' : '直方体'}の体積を、文字の式で表す`,
  solve({ a, b, c, env }) {
    const cube = a.mx === b.mx && b.mx === c.mx;
    const T = cube ? '立方体' : '直方体';
    const fig = (st: number): Scene => {
      const x = 76,
        y = 38,
        w = cube ? 84 : 128,
        h = 84,
        d = 34;
      const P = (px: number, py: number, back: boolean): [number, number] => [x + px + (back ? d : 0), y + py - (back ? d * 0.8 : 0)];
      const els: El[] = [
        poly('top', pts([P(0, 0, false), P(w, 0, false), P(w, 0, true), P(0, 0, true)]), { pen: 'a', fill: st >= 1 ? 0.3 : 0.12, w: 2 }),
        poly('front', pts([P(0, 0, false), P(w, 0, false), P(w, h, false), P(0, h, false)]), { pen: 'a', fill: 0.1, w: 2.2 }),
        poly('side', pts([P(w, 0, false), P(w, 0, true), P(w, h, true), P(w, h, false)]), { pen: 'a', fill: 0.18, w: 2 }),
        txt('bt', at(x + w / 2, y + h + 15), `${hue(b.mx)}'cm'`, { size: 15.5, bold: true }),
        txt('ct', at(x - 8, y + h / 2), `${hue(c.mx)}'cm'`, { size: 15.5, bold: true, anchor: 'r' }),
        txt('at', at(x + w + d / 2 + 12, y + h - 4), `${hue(a.mx)}'cm'`, { size: 15.5, bold: true, anchor: 'l' }),
      ];
      return xyFig(els, y + h + 28, `たて${a.mx}cm、よこ${b.mx}cm、高さ${c.mx}cmの${T}`);
    };
    return solveQty({
      what: '体積',
      env,
      unit: "'cm'^3",
      fig,
      look: cube ? '立方体は、たて・よこ・高さが、ぜんぶ同じ長さ' : 'たて・よこ・高さの、3つの長さに注目する',
      words: cube ? '1辺×1辺×1辺' : 'たて×よこ×高さ',
      wordsDesc: `${T}の体積の公式`,
      wordsNg: cube
        ? [['1辺×3', '3つの長さは、たすのではなく、かけるよ'], ['1辺×1辺', 'それは、1つの面の面積だよ'], ['1辺×1辺×6', 'それは、6つの面の面積の合計だよ']]
        : [['たて+よこ+高さ', '体積は、かけ算で求めるよ'], ['たて×よこ', 'それは、上の面の面積だよ'], ['(たて+よこ)×高さ', 'たてとよこも、かけるよ']],
      wordsWhy: why('体積は、なぜ3つをかけるの？', '1辺が $1\'cm\'$ の立方体が、いくつ入るかを数えている。', [{ lines: [calc0('3×5×4'), calc('60')], note: '1だんに $3×5=15$ 個。それが $4$ だんで $60$ 個' }], '体積の単位は $\'cm\'^3$、面積の単位は $\'cm\'^2$。長さを3回かけるから、$\'cm\'^3$ だよ。'),
      expr: `${a.mx}×${b.mx}×${c.mx}`,
      exprDesc: cube ? `1辺の長さは ${a.t}` : `たては ${a.t}、よこは ${b.t}、高さは ${c.t}`,
      exprNg: [[`${a.mx}+${b.mx}+${c.mx}`, '体積は、かけ算で求めるよ'], [`${a.mx}×${b.mx}`, '3つの長さを、ぜんぶかけるよ'], [`(${a.mx}+${b.mx})×${c.mx}`, 'たてとよこも、かけるよ']],
    });
  },
};
