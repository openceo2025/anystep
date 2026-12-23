/* 等式と不等式：数量の関係を、＝ や不等号の式にする。画面には依存しない。 */
import { why } from '../../kit/build.ts';
import { calc0, eq } from './lines.ts';
import type { OptDef, Why } from '../../kit/theme.ts';
import { rOpt, vals } from '../../kit/vals.ts';
import { bars, txt, type El, type Scene } from './el.ts';
import { at, brace, hue, PW, rangeRow, REL, sheet, tile, unitRow, type Block, type Rel, type UnitRow } from './figs.ts';
import { amt, letter, needLetter, relWord, solveRel, twoLetters, type Amt, type Env, type Mod, type Pre } from './flow.ts';
import { cnt, conv, F, NOTE, readScores, wConv } from './qty1.ts';
import { Q, qdiv, qmul } from './rat.ts';
import { err } from './tree.ts';
import { nMx } from '../../math/num.ts';

const RS = ['eq', 'le', 'ge', 'lt', 'gt'] as const;
const ROPT = (eqT: string, gt: string, name = '関係'): OptDef => ({ name, items: [{ v: 'eq', t: eqT }, { v: 'le', t: '以下' }, { v: 'ge', t: '以上' }, { v: 'lt', t: '未満' }, { v: 'gt', t: gt }] });
/** 問題文の中のことば */
const cueOf = (r: Rel, gt: string): string => (r === 'eq' ? '「ちょうど」' : r === 'gt' ? `「${gt}」` : `「${REL[r].name}」`);
const pickRel = (t: { pick<T>(a: readonly T[]): T }): Rel => t.pick(['le', 'ge', 'lt', 'gt', 'eq'] as const);

/** 上に場面の図、下に数直線の範囲 */
const relFig = (alt: string, top: (st: number) => ((y: number) => Block)[], r: Rel, mark: string | ((st: number) => string), what: string) => (st: number): Scene =>
  sheet(alt, [...top(st), (y) => rangeRow(st >= 1 ? r : null, hue(typeof mark === 'string' ? mark : mark(st)), what, y)], { gap: 2 });
/** 品物の箱のならびと、うしろに1つだけある、べつのもの（ふくろ・容器の箱） */
const plus = (o: Omit<UnitRow, 'id'>, extra: string) => (y: number): Block => {
  const r = unitRow({ id: 'u', max: 54, ...o, w: PW - 96 }, y);
  return { els: [...r.els, txt('pl', at(PW - 88, y + 44), '+', { size: 18, bold: true }), ...tile('bx', PW - 74, y + 28, 72, 32, extra, { pen: 'c' }), txt('bt', at(PW - 38, y + 14), '箱（1つ）', { size: 13, pen: 'c', bold: true })], h: r.h };
};
const box = (id: string, o: Omit<UnitRow, 'id'>) => (y: number): Block => unitRow({ id, max: 58, ...o }, y);

/* ---- 代金と金額 ---- */

interface RC {
  a: Amt;
  m: Amt;
  k: Amt | null;
  t: Amt;
  r: Rel;
  env: Env;
}
export const rcost: Mod<RC> = {
  kind: {
    k: 'rcost',
    name: '代金の関係',
    group: '等式と不等式',
    sub: '代金が○円以下・以上・ちょうど',
    form: '1個 {0} 円の品物 {1} 個と、{2} 円の箱を買うと、\n代金は {3} 円 {a}',
    f: [F('1個の値段', 'm'), F('個数'), F('箱の値段', 'm'), F('金額', 'm')],
    o: [ROPT('ちょうど', 'より高い')],
    ex: [vals('rcost', ['120', 'x', '80', '1000'], ['le']), vals('rcost', ['a', '3', '', 'b'], ['eq']), vals('rcost', ['x', '5', '100', '1500'], ['gt'])],
    note: '箱が無いときは、箱の値段を空のままにする',
  },
  make(t) {
    const [p, q] = twoLetters(t),
      r = pickRel(t);
    const c = t.ri(0, 3);
    const f = c === 0 ? [t.ri(5, 20) * 10, letter(t), t.ri(5, 15) * 10, t.pick([1000, 1500, 2000])] : c === 1 ? [letter(t), t.ri(3, 8), t.ri(5, 15) * 10, t.pick([1000, 2000])] : c === 2 ? [p, t.ri(3, 8), '', q] : [t.ri(5, 20) * 10, p, '', t.chance(0.5) ? q : 1000];
    return vals('rcost', f, [r]);
  },
  read(v) {
    const env: Env = {},
      r = rOpt(v, 0, RS);
    const a = amt(v.f[0], '1個の値段', env, 100, { max: 99999 }),
      m = amt(v.f[1], '個数', env, 4, { int: true, max: 999 }),
      k = v.f[2].length ? amt(v.f[2], '箱の値段', env, 80, { max: 99999, zero: true }) : null,
      t = amt(v.f[3], '金額', env, 1000, { max: 999999 });
    needLetter(k ? [a, m, k, t] : [a, m, t]);
    if (a.q && m.q && (!k || k.q)) throw err('1個の値段か、個数か、箱の値段の、どれかを文字にしてください');
    return { a, m, k: k && k.n === 0 ? null : k, t, r, env };
  },
  text: ({ a, m, k, t, r }) => `${a.mx}円${m.mx}個${k ? `と${k.mx}円の箱` : ''}の代金が${t.mx}円${r === 'eq' ? '' : r === 'gt' ? 'より高い' : REL[r].name}`,
  ask: ({ a, m, k, t, r }) => `1個 ${a.t} 円の品物を ${m.t} 個${k ? `、${k.t} 円の箱に入れて` : ''}買うと、代金は ${r === 'eq' ? `ちょうど ${t.t} 円になる` : r === 'gt' ? `${t.t} 円より高くなる` : `${t.t} 円${REL[r].name}になる`}。この関係を、${r === 'eq' ? '等式' : '不等式'}で表そう。`,
  start: ({ r }) => `代金の関係を、${r === 'eq' ? '等式' : '不等式'}で表す`,
  solve({ a, m, k, t, r, env }) {
    const expr = `${a.mx}×${m.mx}${k ? `+${k.mx}` : ''}`;
    return solveRel({
      what: k ? '代金の合計' : '代金',
      expr,
      exprDesc: `品物は $${a.mx}×${m.mx}$${k ? `、箱は ${k.t}。合わせてたす` : ''}`,
      exprNg: [...(k ? ([[`(${a.mx}+${k.mx})×${m.mx}`, '箱は1つだけだよ。品物の数だけ買うのではない'], [`${a.mx}×${m.mx}`, '箱の値段も、合計に入れよう']] as [string, string][]) : []), [`${a.mx}+${m.mx}${k ? `+${k.mx}` : ''}`, '1個の値段 × 個数 で、代金が出るよ'], [`${a.mx}÷${m.mx}${k ? `+${k.mx}` : ''}`, '個数がふえると、代金はふえるはずだよ']],
      right: t.mx,
      rightT: `${t.mx}円`,
      rel: r,
      cue: cueOf(r, 'より高い'),
      look: `代金と、${t.t} 円をくらべる`,
      fig: relFig('品物の箱と、代金の範囲を表す数直線', () => [k ? plus({ each: `${hue(a.mx)}円`, n: cnt(m), count: `${hue(m.mx)}個` }, `${hue(k.mx)}円`) : box('u', { each: `${hue(a.mx)}円`, n: cnt(m), count: `${hue(m.mx)}個` })], r, `${t.mx}円`, '代金'),
      env,
      note: '',
    });
  },
};

/* ---- おつり・買えるかどうか ---- */

interface RB {
  t: Amt;
  a: Amt;
  m: Amt;
  c: 'ok' | 'over' | 'ng';
  env: Env;
}
const BUY: Record<RB['c'], { t: string; r: Rel; cue: string }> = {
  ok: { t: '買うことができた', r: 'le', cue: '「買うことができた」' },
  over: { t: '買えて、おつりがあった', r: 'lt', cue: '「おつりがあった」' },
  ng: { t: '買うことができなかった', r: 'gt', cue: '「買うことができなかった」' },
};
export const rbuy: Mod<RB> = {
  kind: {
    k: 'rbuy',
    name: '買えた・買えない',
    group: '等式と不等式',
    sub: 'おつりがあった、足りなかった',
    form: '{0} 円で、1個 {1} 円の品物を {2} 個 {a}',
    f: [F('持っているお金', 'm'), F('1個の値段', 'm'), F('個数')],
    o: [{ name: '結果', items: (['ok', 'over', 'ng'] as const).map((v) => ({ v, t: BUY[v].t })) }],
    ex: [vals('rbuy', ['1000', 'a', '6'], ['over']), vals('rbuy', ['500', '80', 'x'], ['ok']), vals('rbuy', ['a', '120', 'n'], ['ng'])],
    note: NOTE,
  },
  make(t) {
    const [p, q] = twoLetters(t),
      r = t.ri(0, 2);
    return vals('rbuy', r === 0 ? [t.pick([500, 1000, 2000]), letter(t), t.ri(3, 9)] : r === 1 ? [t.pick([500, 1000, 2000]), t.ri(6, 18) * 10, letter(t)] : [p, t.ri(6, 18) * 10, q], [t.pick(['ok', 'over', 'ng'])]);
  },
  read(v) {
    const env: Env = {},
      c = rOpt(v, 0, ['ok', 'over', 'ng'] as const);
    const t = amt(v.f[0], '持っているお金', env, 1000, { max: 999999 }),
      a = amt(v.f[1], '1個の値段', env, c === 'ng' ? 400 : 100, { max: 99999 }),
      m = amt(v.f[2], '個数', env, c === 'ng' ? 30 : 3, { int: true, max: 999 });
    needLetter([t, a, m]);
    if (a.q && m.q) throw err('1個の値段か個数の、どちらかを文字にしてください');
    return { t, a, m, c, env };
  },
  text: ({ t, a, m, c }) => `${t.mx}円で${a.mx}円の品物を${m.mx}個${c === 'ok' ? '買えた' : c === 'over' ? '買えておつりがある' : '買えない'}`,
  ask: ({ t, a, m, c }) => `${t.t} 円持っている。1個 ${a.t} 円の品物を ${m.t} 個${c === 'ok' ? '買うことができた' : c === 'over' ? '買ったら、おつりがあった' : '買おうとしたら、お金が足りなかった'}。この関係を、不等式で表そう。`,
  start: () => '代金と持っているお金の関係を、不等式で表す',
  solve({ t, a, m, c, env }) {
    const B = BUY[c];
    return solveRel({
      what: '代金',
      expr: `${a.mx}×${m.mx}`,
      exprDesc: `1個の値段は ${a.t}、個数は ${m.t}`,
      exprNg: [[`${a.mx}+${m.mx}`, '1個の値段 × 個数 で、代金が出るよ'], [`${t.mx}-${a.mx}×${m.mx}`, 'それは、おつりの式だよ。いまは、代金の式をつくろう'], [`${a.mx}÷${m.mx}`, '1個の値段 × 個数 で、代金が出るよ']],
      right: t.mx,
      rightT: `${t.mx}円`,
      rel: B.r,
      cue: c === 'ng' ? '「お金が足りなかった」' : B.cue,
      cueWhy: why(
        c === 'ok' ? '「買えた」に、＝ は入るの？' : c === 'over' ? '「おつりがあった」に、＝ は入らないの？' : '「足りない」は、どちらが大きい？',
        c === 'ok' ? '代金が、持っているお金と**ちょうど同じ**でも買える。だから、＝ も入る。' : c === 'over' ? '代金とお金がちょうど同じなら、おつりは 0 円。おつりがあったのだから、＝ は入らない。' : '代金のほうが大きいと、お金が足りない。ちょうど同じなら買えるので、＝ は入らない。',
        [{ lines: [eq('900円', '"おつり 100 円"', '"→"'), eq('1000円', '"ちょうど買える"', '"→"'), eq('1100円', '"100 円足りない"', '"→"')], note: '1000 円持っているとき、代金がいくらならどうなるかを、ならべてみた' }],
        '「以上・以下」と書いていなくても、場面を思いうかべると、記号が決まるよ。',
      ),
      look: `代金と、持っているお金 ${t.t} 円をくらべる`,
      fig: relFig('品物の箱と、代金の範囲を表す数直線', () => [box('u', { each: `${hue(a.mx)}円`, n: cnt(m), count: `${hue(m.mx)}個` })], B.r, `${t.mx}円`, '代金'),
      env,
      note: c === 'over' ? `「おつりは 0 円より多い」と考えて、$${t.mx}-$代金 $>0$ と書いてもよい。` : '',
    });
  },
};
export const rchange: Mod<Omit<RB, 'c'> & { b: Amt }> = {
  kind: {
    k: 'rchange',
    name: 'おつりの等式',
    group: '等式と不等式',
    sub: 'おつりが b 円だった',
    form: '{0} 円出して、1個 {1} 円の品物を {2} 個買うと、\nおつりは {3} 円',
    f: [F('出したお金', 'm'), F('1個の値段', 'm'), F('個数'), F('おつり', 'm')],
    ex: [vals('rchange', ['1000', 'a', '3', 'b']), vals('rchange', ['500', '80', 'x', 'y']), vals('rchange', ['x', '120', '4', '20'])],
    note: NOTE,
  },
  make(t) {
    const [p, q] = twoLetters(t),
      r = t.ri(0, 2);
    return vals('rchange', r === 0 ? [t.pick([1000, 2000]), p, t.ri(3, 8), q] : r === 1 ? [t.pick([500, 1000]), t.ri(5, 15) * 10, p, q] : [letter(t), t.ri(6, 15) * 10, t.ri(3, 6), t.ri(2, 9) * 10]);
  },
  read(v) {
    const env: Env = {};
    const t = amt(v.f[0], '出したお金', env, 1000, { max: 999999 }),
      a = amt(v.f[1], '1個の値段', env, 100, { max: 99999 }),
      m = amt(v.f[2], '個数', env, 3, { int: true, max: 999 }),
      b = amt(v.f[3], 'おつり', env, 700, { max: 999999, zero: true });
    needLetter([t, a, m, b]);
    if (t.q && a.q && m.q) throw err('出したお金・1個の値段・個数の、どれかを文字にしてください');
    return { t, a, m, b, env };
  },
  text: ({ t, a, m, b }) => `${t.mx}円で${a.mx}円の品物${m.mx}個、おつり${b.mx}円`,
  ask: ({ t, a, m, b }) => `${t.t} 円出して、1個 ${a.t} 円の品物を ${m.t} 個買うと、おつりは ${b.t} 円だった。この関係を、等式で表そう。`,
  start: () => 'おつりの関係を、等式で表す',
  solve({ t, a, m, b, env }) {
    return solveRel({
      what: 'おつり',
      expr: `${t.mx}-${a.mx}×${m.mx}`,
      exprDesc: `出したお金 ${t.t} から、代金 $${a.mx}×${m.mx}$ をひく`,
      exprNg: [[`${a.mx}×${m.mx}-${t.mx}`, 'ひく順番が逆だよ'], [`(${t.mx}-${a.mx})×${m.mx}`, 'ひくのは、代金ぜんぶだよ'], [`${t.mx}+${a.mx}×${m.mx}`, 'おつりは、出したお金より少ないよ']],
      right: b.mx,
      rightT: `${b.mx}円`,
      rel: 'eq',
      cue: `「おつりは ${b.mx} 円だった」`,
      look: `出したお金は、「代金」と「おつり ${b.t} 円」に分けられる`,
      fig: (st) =>
        sheet('出したお金を、代金とおつりに分けた帯', [
          (y) => bars('t', [{ parts: [{ n: 3, v: st < 2 ? '代金' : `代金 ${hue(`${a.mx}×${m.mx}`)}`, pen: 'a' }, { n: 2, v: `おつり ${hue(b.mx)}円`, pen: 'b', hot: st === 1 || st >= 4 }], up: [{ of: [0, 1], v: `出したお金 ${hue(t.mx)}円` }] }], { y, h: 32, size: 14.5 }),
          box('u', { name: '代金', each: `${hue(a.mx)}円`, n: cnt(m), count: `${hue(m.mx)}個` }),
        ], { gap: 10 }),
      env,
      note: `「代金 ＋ おつり ＝ 出したお金」と考えた式でも正しい。`,
    });
  },
};

/* ---- 過不足 ---- */

interface RD {
  t: Amt;
  a: Amt;
  m: Amt;
  b: Amt;
  c: 'over' | 'less';
  env: Env;
}
export const rdeal: Mod<RD> = {
  kind: {
    k: 'rdeal',
    name: '配ると余る・足りない',
    group: '等式と不等式',
    sub: '全部の個数・配る数・余り',
    form: '{0} 個のあめを、1人に {1} 個ずつ {2} 人に配ると、\n{3} 個 {a}',
    f: [F('全部の個数', 'm'), F('1人分'), F('人数'), F('余り・不足')],
    o: [{ name: '余るか足りないか', items: [{ v: 'over', t: '余る' }, { v: 'less', t: '足りない' }] }],
    ex: [vals('rdeal', ['x', '5', 'y', '3'], ['over']), vals('rdeal', ['50', 'a', '8', 'b'], ['less']), vals('rdeal', ['a', '4', 'b', '2'], ['less'])],
    note: NOTE,
  },
  make(t) {
    const [p, q] = twoLetters(t);
    return vals('rdeal', t.chance(0.6) ? [p, t.ri(3, 7), q, t.ri(1, 9)] : t.chance(0.5) ? [t.ri(4, 9) * 10, p, t.ri(5, 12), q] : [p, q, t.ri(5, 12), t.ri(1, 9)], [t.pick(['over', 'less'])]);
  },
  read(v) {
    const env: Env = {},
      c = rOpt(v, 0, ['over', 'less'] as const),
      o = { int: true, max: 9999 };
    const t = amt(v.f[0], '全部の個数', env, c === 'over' ? 23 : 18, o),
      a = amt(v.f[1], '1人分', env, 5, o),
      m = amt(v.f[2], '人数', env, 4, o),
      b = amt(v.f[3], '余りや不足', env, c === 'over' ? 3 : 2, o);
    needLetter([t, a, m, b]);
    if (a.q && m.q && b.q) throw err('1人分・人数・余り（不足）の、どれかを文字にしてください');
    return { t, a, m, b, c, env };
  },
  text: ({ t, a, m, b, c }) => `${t.mx}個を${a.mx}個ずつ${m.mx}人に配ると${b.mx}個${c === 'over' ? '余る' : '足りない'}`,
  ask: ({ t, a, m, b, c }) => `${t.t} 個のあめを、1人に ${a.t} 個ずつ ${m.t} 人に配ると、${b.t} 個${c === 'over' ? '余った' : '足りなかった'}。この関係を、等式で表そう。`,
  start: () => 'あめの個数の関係を、等式で表す',
  solve({ t, a, m, b, c, env }) {
    const over = c === 'over',
      o = over ? '+' : '-';
    return solveRel({
      what: over ? '配った数 ＋ 余り' : '要る数 − 不足',
      expr: `${a.mx}×${m.mx}${o}${b.mx}`,
      exprDesc: over ? `配ったのは $${a.mx}×${m.mx}$ 個。それに、余りの ${b.t} 個をたす` : `全員に配るには $${a.mx}×${m.mx}$ 個いる。${b.t} 個足りないので、その分をひく`,
      exprNg: [[`${a.mx}×${m.mx}${over ? '-' : '+'}${b.mx}`, over ? '余りは、配った分の外に残っている。たすと、全部の数だよ' : '足りないのだから、持っている数は、要る数より少ないよ'], [`${a.mx}+${m.mx}${o}${b.mx}`, '配る数は「1人分 × 人数」だよ'], [`${a.mx}×${m.mx}`, '余りや、足りない分も、式に入れよう']],
      right: t.mx,
      rightT: `全部の${t.mx}個`,
      rel: 'eq',
      cue: over ? '「余った」こと' : '「足りなかった」こと',
      cueWhy: why(
        over ? '余りは、たすの？ひくの？' : '足りない分は、たすの？ひくの？',
        over ? '全部の個数 ＝ 配った個数 ＋ 余り。余りは「まだ残っている分」だから、たす。' : '全部の個数 ＝ 要る個数 − 足りない分。持っている数は、要る数より少ないから、ひく。',
        [{ lines: over ? [calc0('5×4+3=23')] : [calc0('5×4-2=18')], note: over ? '23 個を 5 個ずつ 4 人に配ると、20 個配って 3 個余る' : '18 個を 5 個ずつ 4 人に配ろうとすると、20 個いるので 2 個足りない' }],
        '迷ったら、小さな数を入れて、たしかめてみよう。',
      ),
      look: `配る分は、1人に ${a.t} 個ずつ、${m.t} 人分。全部の ${t.t} 個とくらべる`,
      fig: (st) =>
        sheet(
          '1人分ずつの箱と、余りや不足の図',
          [
            (y) => {
              const w = 54,
                n = m.n !== null && m.n <= 4 ? m.n : 4,
                els: El[] = [];
              for (let i = 0; i < n; i++) {
                if (m.n !== n && i === 2) els.push(txt('dd', at(i * w + w / 2, y + 48), '…', { size: 20, pen: 'g', bold: true }));
                else els.push(...tile(`g${i}`, i * w + 1, y + 30, w - 3, 36, `${hue(a.mx)}個`, { pen: over || i < n - 1 ? 'a' : 'a' }));
              }
              const x = n * w;
              els.push(...brace('bb', 0, x - 2, y + 27, `${hue(m.mx)}人`, { size: 14 }));
              els.push(...tile('ov', over ? x + 4 : x + 4, y + 30, 100, 36, over ? `余り ${hue(b.mx)}個` : `不足 ${hue(b.mx)}個`, { pen: over ? 'b' : 'e', dash: !over, fill: over ? 0.18 : 0.04, hot: st === 1 || st === 2 }));
              if (over) els.push(...brace('al', 0, x + 104, y + 70, `全部で ${hue(t.mx)}個`, { size: 14, down: true, pen: 'd', hot: st >= 3 }));
              else els.push(txt('al-t', at(110, y + 90), `要る数より ${hue(b.mx)}個少ない ＝ ${hue(t.mx)}個`, { size: 14, pen: 'd', bold: true }));
              return { els, h: y + 104 };
            },
          ],
        ),
      env,
      note: over ? '「全部 − 配った数 ＝ 余り」の形で書いても正しい。' : '「要る数 − 全部 ＝ 不足」の形で書いても正しい。',
    });
  },
};

/* ---- 数の文章 ---- */

interface RN {
  x: Amt;
  k: Amt;
  p: Amt | null;
  o: 'add' | 'sub';
  t: Amt;
  r: Rel;
  env: Env;
}
export const rnum: Mod<RN> = {
  kind: {
    k: 'rnum',
    name: '数の関係',
    group: '等式と不等式',
    sub: 'x の3倍に5をたすと20より大きい',
    form: '{0} の {1} 倍{a} {2} をした数は、\n{3} {b}',
    f: [F('もとの数'), F('何倍'), F('たす数・ひく数'), F('くらべる数', 'm')],
    o: [{ name: 'たすかひくか', items: [{ v: 'add', t: 'に、たし算 ＋' }, { v: 'sub', t: 'から、ひき算 −' }] }, ROPT('に等しい', 'より大きい')],
    ex: [vals('rnum', ['x', '3', '5', '20'], ['add', 'gt']), vals('rnum', ['a', '4', '7', 'b'], ['sub', 'eq']), vals('rnum', ['x', '2', '', '10'], ['add', 'lt'])],
    note: 'たす数・ひく数が無いときは、空のままにする',
  },
  make(t) {
    const [p, q] = twoLetters(t);
    return vals('rnum', [t.chance(0.6) ? letter(t) : p, t.ri(2, 9), t.ri(1, 15), 0].map((x, i) => (i === 3 ? (t.chance(0.65) ? String(t.ri(10, 50)) : q) : x)) as string[], [t.pick(['add', 'sub']), pickRel(t)]);
  },
  read(v) {
    const env: Env = {},
      o = rOpt(v, 0, ['add', 'sub'] as const),
      r = rOpt(v, 1, RS);
    const x = amt(v.f[0], 'もとの数', env, 8, { max: 9999 }),
      k = amt(v.f[1], '何倍かの数', env, 3, { max: 999 }),
      p = v.f[2].length ? amt(v.f[2], 'たす数・ひく数', env, 5, { max: 9999, zero: true }) : null,
      t = amt(v.f[3], 'くらべる数', env, 20, { max: 99999, zero: true });
    needLetter([x, k, t]);
    if (x.q && k.q) throw err('もとの数か、何倍かの数を、文字にしてください');
    return { x, k, p: p && p.n === 0 ? null : p, o, t, r, env };
  },
  text: ({ x, k, p, o, t, r }) => `${x.mx}の${k.mx}倍${p ? `${o === 'add' ? 'に' : 'から'}${p.mx}を${o === 'add' ? 'たす' : 'ひく'}` : ''}と${r === 'eq' ? `${t.mx}に等しい` : `${t.mx}${r === 'gt' ? 'より大きい' : REL[r].name}`}`,
  ask: ({ x, k, p, o, t, r }) => `${x.t} を ${k.t} 倍${p ? `して、${p.t} を${o === 'add' ? 'たした' : 'ひいた'}` : 'した'}数は、${r === 'eq' ? `${t.t} に等しい` : r === 'gt' ? `${t.t} より大きい` : `${t.t} ${REL[r].name}である`}。この関係を、${r === 'eq' ? '等式' : '不等式'}で表そう。`,
  start: ({ r }) => `数の関係を、${r === 'eq' ? '等式' : '不等式'}で表す`,
  solve({ x, k, p, o, t, r, env }) {
    const s = o === 'add' ? '+' : '-';
    const chain = (st: number) => (y: number): Block => {
      const cells = [hue(x.mx), st >= 2 ? hue(`${k.mx}×${x.mx}`) : '？', ...(p ? [st >= 2 ? hue(`${k.mx}×${x.mx}${s}${p.mx}`) : '？'] : [])],
        ops = [`×${k.mx}`, ...(p ? [`${s}${p.mx}`] : [])];
      const w = [56, 78, 104],
        gap = 44;
      let cx = p ? 0 : 60;
      const els: El[] = [];
      cells.forEach((c, i) => {
        els.push(...tile(`c${i}`, cx, y + 14, w[i], 34, c, { pen: i === cells.length - 1 ? 'a' : 'g', size: 16 }));
        if (ops[i]) els.push(txt(`o${i}`, at(cx + w[i] + gap / 2 - 1, y + 14), hue(ops[i]), { size: 15, bold: true }), txt(`w${i}`, at(cx + w[i] + gap / 2 - 1, y + 34), '"→"', { size: 18, pen: 'g' }));
        cx += w[i] + gap;
      });
      return { els, h: y + 56 };
    };
    return solveRel({
      what: 'できた数',
      expr: `${x.mx}×${k.mx}${p ? `${s}${p.mx}` : ''}`,
      exprDesc: `${x.t} を ${k.t} 倍${p ? `してから、${p.t} を${o === 'add' ? 'たす' : 'ひく'}` : 'する'}`,
      exprNg: [...(p ? ([[`(${x.mx}${s}${p.mx})×${k.mx}`, '先に「倍」にしてから、たしたりひいたりするよ'], [`${x.mx}×${k.mx}${s === '+' ? '-' : '+'}${p.mx}`, 'たすのか、ひくのかを、問題の文で見よう']] as [string, string][]) : []), [`${x.mx}+${k.mx}${p ? `${s}${p.mx}` : ''}`, '「倍」は、かけ算だよ'], [`${x.mx}÷${k.mx}`, '「倍」は、かけ算だよ']],
      right: t.mx,
      rightT: t.mx,
      rel: r,
      cue: r === 'eq' ? '「等しい」' : cueOf(r, 'より大きい'),
      look: `${x.t} から順に、どんな計算をしているかを見る`,
      fig: relFig('もとの数からの計算の流れと、できた数の範囲', (st) => [chain(st)], r, t.mx, 'できた数'),
      env,
      note: '',
    });
  },
};

/* ---- 残りの道のり ---- */

interface RW {
  d: Amt;
  v: Amt;
  t: Amt;
  l: Amt;
  r: Rel;
  env: Env;
}
export const rway: Mod<RW> = {
  kind: {
    k: 'rway',
    name: '残りの道のり',
    group: '等式と不等式',
    sub: '進んだあとの、残りの道のり',
    form: '{0} km の道のりを、時速 {1} km で {2} 時間進むと、\n残りは {3} km {a}',
    f: [F('全体の道のり', 'm'), F('時速'), F('時間'), F('残り')],
    o: [ROPT('になる（ちょうど）', 'より長い')],
    ex: [vals('rway', ['20', '4', 'x', 'y'], ['eq']), vals('rway', ['a', '5', '3', '2'], ['le']), vals('rway', ['100', 'x', '2', '10'], ['lt'])],
    note: NOTE,
  },
  make(t) {
    const [p, q] = twoLetters(t);
    const c = t.ri(0, 2);
    return vals('rway', c === 0 ? [t.ri(12, 30), t.ri(3, 5), p, q] : c === 1 ? [p, t.ri(3, 6), t.ri(2, 4), t.ri(2, 9)] : [t.ri(8, 15) * 10, p, t.ri(2, 3), t.ri(1, 3) * 10], [c === 0 && t.chance(0.7) ? 'eq' : pickRel(t)]);
  },
  read(v) {
    const env: Env = {},
      r = rOpt(v, 0, RS);
    const d = amt(v.f[0], '全体の道のり', env, 20, { max: 9999 }),
      s = amt(v.f[1], '時速', env, 4, { max: 999 }),
      t = amt(v.f[2], '時間', env, 3, { max: 999 }),
      l = amt(v.f[3], '残り', env, 8, { max: 9999, zero: true });
    needLetter([d, s, t, l]);
    if (d.q && s.q && t.q) throw err('全体の道のり・時速・時間の、どれかを文字にしてください');
    return { d, v: s, t, l, r, env };
  },
  text: ({ d, v, t, l, r }) => `${d.mx}kmを時速${v.mx}kmで${t.mx}時間、残り${l.mx}km${r === 'eq' ? '' : r === 'gt' ? 'より長い' : REL[r].name}`,
  ask: ({ d, v, t, l, r }) => `$${d.mx}'km'$ の道のりを、時速 $${v.mx}'km'$ で ${t.t} 時間進むと、残りの道のりは $${l.mx}'km'$ ${r === 'eq' ? 'になった' : r === 'gt' ? 'より長かった' : `${REL[r].name}になった`}。この関係を、${r === 'eq' ? '等式' : '不等式'}で表そう。`,
  start: ({ r }) => `残りの道のりの関係を、${r === 'eq' ? '等式' : '不等式'}で表す`,
  solve({ d, v, t, l, r, env }) {
    return solveRel({
      what: '残りの道のり',
      expr: `${d.mx}-${v.mx}×${t.mx}`,
      exprDesc: `進んだのは $${v.mx}×${t.mx}$。全体の ${d.t} からひく`,
      exprNg: [[`${d.mx}-${v.mx}÷${t.mx}`, '道のりは「速さ × 時間」だよ'], [`${v.mx}×${t.mx}-${d.mx}`, 'ひく順番が逆だよ'], [`${v.mx}×${t.mx}`, 'それは、進んだ道のりだよ。残りはどう出す？']],
      exprWhy: why('残りは、どう求めるの？', '「全体 − 進んだ道のり」。進んだ道のりは「速さ × 時間」。', [{ lines: [calc0('20-4×3=20-12=8')], note: '20 km のうち、時速 4 km で 3 時間進むと、残りは 8 km' }], 'かけ算が先。$(20-4)×3$ ではないよ。'),
      right: l.mx,
      rightT: `${l.mx}'km'`,
      rel: r,
      cue: r === 'eq' ? '「残りは ○ km になった」こと' : cueOf(r, 'より長い'),
      look: `全体 $${d.mx}'km'$ を、「進んだ分」と「残り」に分ける`,
      fig: relFig(
        '全体の道のりを、進んだ分と残りに分けた帯',
        (st) => [(y) => bars('t', [{ parts: [{ n: 3, v: st < 2 ? '進んだ分' : hue(`${v.mx}×${t.mx}`), pen: 'a' }, { n: 2, v: '残り', pen: 'b', hot: st >= 1 }], up: [{ of: [0, 1], v: `全体 ${hue(d.mx)}'km'` }] }], { y, h: 30 })],
        r,
        `${l.mx}'km'`,
        '残り',
      ),
      env,
      note: '',
    });
  },
};

/* ---- かかる時間 ---- */

interface RT {
  d: Amt;
  v: Amt;
  t: Amt;
  u: 'mmin' | 'kmh';
  r: Rel;
  env: Env;
}
const TU2 = { mmin: { pre: '分速', d: "'m'", t: '分' }, kmh: { pre: '時速', d: "'km'", t: '時間' } } as const;
export const rtime: Mod<RT> = {
  kind: {
    k: 'rtime',
    name: '時間の関係',
    group: '等式と不等式',
    sub: '着くまでに何分以上かかる、など',
    form: '{0} の道のりを、{a} {1} で進むと、\nかかる時間は {2} {b}',
    f: [F('道のり', 'm'), F('速さ', 'm'), F('時間')],
    o: [{ name: '速さの単位', items: [{ v: 'mmin', t: '分速（m）' }, { v: 'kmh', t: '時速（km）' }] }, ROPT('ちょうど', 'より長い')],
    ex: [vals('rtime', ['x', '60', '20'], ['mmin', 'ge']), vals('rtime', ['a', '4', 'b'], ['kmh', 'eq']), vals('rtime', ['1200', 'x', '15'], ['mmin', 'lt'])],
    note: '分速なら道のりは m、時間は分。時速なら道のりは km、時間は「時間」で入れる',
  },
  make(t) {
    const [p, q] = twoLetters(t),
      c = t.ri(0, 3),
      r = c === 1 ? t.pick(['eq', 'le', 'ge'] as const) : pickRel(t);
    if (c === 0) return vals('rtime', [letter(t), t.pick([60, 70, 80]), t.ri(2, 6) * 5], ['mmin', r]);
    if (c === 1) return vals('rtime', [p, t.pick([60, 70, 80]), q], ['mmin', r]);
    if (c === 2) return vals('rtime', [t.ri(4, 12) * 200, letter(t), t.ri(2, 5) * 5], ['mmin', r]);
    return vals('rtime', [letter(t), t.pick([4, 5, 40, 50]), t.ri(2, 4)], ['kmh', r]);
  },
  read(v) {
    const env: Env = {},
      u = rOpt(v, 0, ['mmin', 'kmh'] as const),
      r = rOpt(v, 1, RS);
    const d = amt(v.f[0], '道のり', env, u === 'mmin' ? 1200 : 12, { max: 99999 }),
      s = amt(v.f[1], '速さ', env, u === 'mmin' ? 60 : 4, { max: 9999 }),
      t = amt(v.f[2], '時間', env, u === 'mmin' ? 20 : 3, { max: 9999 });
    needLetter([d, s, t]);
    if (d.q && s.q) throw err('道のりか速さの、どちらかを文字にしてください');
    if (!d.q && !s.q && d.mx.slice(-1) === s.mx.slice(-1)) throw err('道のりと速さには、ちがう文字を使ってください');
    return { d, v: s, t, u, r, env };
  },
  text: ({ d, v, t, u, r }) => `${d.mx}${u === 'mmin' ? 'm' : 'km'}を${TU2[u].pre}${v.mx}${u === 'mmin' ? 'm' : 'km'}で${t.mx}${TU2[u].t}${r === 'eq' ? 'かかる' : r === 'gt' ? 'より長い' : REL[r].name}`,
  ask: ({ d, v, t, u, r }) => {
    const U = TU2[u];
    return `$${d.mx}${U.d}$ の道のりを、${U.pre} $${v.mx}${U.d}$ で進むと、かかる時間は ${r === 'eq' ? `ちょうど $${t.mx}${U.t}$ になる` : r === 'gt' ? `$${t.mx}${U.t}$ より長くなる` : `$${t.mx}${U.t}$ ${REL[r].name}になる`}。この関係を、${r === 'eq' ? '等式' : '不等式'}で表そう。`;
  },
  start: ({ r }) => `かかる時間の関係を、${r === 'eq' ? '等式' : '不等式'}で表す`,
  solve({ d, v, t, u, r, env }) {
    const U = TU2[u];
    return solveRel({
      what: 'かかる時間',
      expr: `${d.mx}÷${v.mx}`,
      exprDesc: `時間は「道のり ÷ 速さ」。道のりは ${d.t}、速さは ${v.t}`,
      exprNg: [[`${v.mx}÷${d.mx}`, `わられる数と、わる数が逆だよ。道のりの中に、1${U.t}に進む分がいくつあるかな`], [`${d.mx}×${v.mx}`, '速く進むほど、かかる時間は短くなるよ'], [`${d.mx}-${v.mx}`, '道のりから速さは、ひけないよ']],
      exprWhy: why('時間は、なぜ「道のり ÷ 速さ」なの？', `1${U.t}に進む分が、道のりの中に**いくつあるか**を数えるから、わり算。`, [{ lines: u === 'mmin' ? [calc0('180÷60=3')] : [calc0('12÷4=3')], note: u === 'mmin' ? '分速 60 m で 180 m 進むと、60 m が 3 つ分だから 3 分' : '時速 4 km で 12 km 進むと、4 km が 3 つ分だから 3 時間' }], '速さの単位と、道のり・時間の単位がそろっているかも、たしかめよう。'),
      right: t.mx,
      rightT: `${t.mx}${U.t}`,
      rel: r,
      cue: cueOf(r, 'より長い'),
      look: `道のりの中に、1${U.t}に進む $${v.mx}${U.d}$ がいくつあるかで、時間が決まる`,
      fig: relFig('道のりを、1' + U.t + 'に進む分で区切った図と、時間の範囲', (st) => [(y) => unitRow({ id: 'u', each: `${hue(v.mx)}${U.d}`, n: null, max: 62, count: st < 2 ? `？${U.t}` : `${hue(`${d.mx}÷${v.mx}`)} ${U.t}`, total: `道のり ${hue(d.mx)}${U.d}`, ...(st === 2 ? { hot: 'count' as const } : {}) }, y)], r, `${t.mx}${U.t}`, '時間'),
      env,
      note: '',
    });
  },
};

/* ---- 平均点 ---- */

interface RA {
  as: Amt[];
  t: Amt;
  r: Rel;
  env: Env;
}
export const ravg: Mod<RA> = {
  kind: {
    k: 'ravg',
    name: '平均点の関係',
    group: '等式と不等式',
    sub: '平均点が○点以上、など',
    form: '点数が {0} 点のとき、\n平均点は {1} 点 {a}',
    f: [{ name: '点数のならび', keys: ['a', 'b', 'c', 'x', ','], ops: '.', size: 'l' }, F('平均点')],
    o: [ROPT('ちょうど', 'より高い')],
    ex: [vals('ravg', ['a,b,c', '80'], ['ge']), vals('ravg', ['70,x', '75'], ['gt']), vals('ravg', ['a,b', 'm'], ['eq'])],
    note: '点数は「,」で区切って、2〜5個ならべる。数でも文字でもよい',
  },
  make: (t) => vals('ravg', [t.pick([() => 'a,b,c', () => 'x,y', () => `${t.ri(12, 18) * 5},x`, () => `a,b,${t.ri(12, 18) * 5}`])(), t.chance(0.75) ? t.ri(12, 18) * 5 : 'm'], [pickRel(t)]),
  read(v) {
    const env: Env = {},
      r = rOpt(v, 0, RS),
      as = readScores(v, env),
      t = amt(v.f[1], '平均点', env, 70, { max: 1000, zero: true });
    return { as, t, r, env };
  },
  text: ({ as, t, r }) => `${as.map((a) => a.mx).join('点、')}点の平均が${t.mx}点${r === 'eq' ? '' : r === 'gt' ? 'より高い' : REL[r].name}`,
  ask: ({ as, t, r }) => `${as.length} 回のテストの点数が、${as.map((a) => `${a.t} 点`).join('、')}で、平均点は ${r === 'eq' ? `ちょうど ${t.t} 点だった` : r === 'gt' ? `${t.t} 点より高かった` : `${t.t} 点${REL[r].name}だった`}。この関係を、${r === 'eq' ? '等式' : '不等式'}で表そう。`,
  start: ({ r }) => `平均点の関係を、${r === 'eq' ? '等式' : '不等式'}で表す`,
  solve({ as, t, r, env }) {
    const n = as.length,
      ns = as.filter((a) => a.q),
      tot = ns.reduce((s, a) => Q(s.n * a.q!.d + a.q!.n * s.d, s.d * a.q!.d), Q(0)),
      /* 数が2つ以上あるときは、先にたして、1つにしておく */
      sum = ns.length > 1 ? [...as.filter((a) => !a.q).map((a) => a.mx), nMx(tot, true)].join('+') : as.map((a) => a.mx).join('+');
    /* たしかめの数は、どの点数も平均の近くにしておく（100点をこえないように） */
    if (t.n !== null && t.n <= 100) for (const k of Object.keys(env)) env[k] = Q(Math.min(100, Math.max(1, Math.round(t.n))));
    return solveRel({
      what: '平均点',
      cap: 100,
      expr: `(${sum})÷${n}`,
      exprDesc: `${ns.length > 1 ? `数だけ先にたすと、$${ns.map((a) => a.mx).join('+')}=${nMx(tot, true)}$。` : ''}合計は $${sum}$。（ ）でまとめて、回数の ${n} でわる`,
      exprNg: [[`${sum}÷${n}`, 'これでは、最後の1つだけをわることになるよ'], [sum, 'それは合計だよ。1回分にするには、どうする？'], [`(${sum})×${n}`, '平均は、わり算で求めるよ']],
      exprWhy: why('なぜ、（ ）をつけてからわるの？', '平均は、**合計のぜんぶ**を回数でわった数。（ ）が無いと、最後の1つだけをわってしまう。', [{ lines: [calc0('(80+60)÷2=70')], note: '80 点と 60 点の平均は、70 点' }, { lines: [calc0('80+60÷2=110')], note: '（ ）が無いと 110 点。どちらの点数よりも高くなって、おかしい' }], '分数の形で書くと、分数の線が（ ）の代わりをするよ。'),
      right: t.mx,
      rightT: `${t.mx}点`,
      rel: r,
      cue: cueOf(r, 'より高い'),
      look: '点数を全部たして、回数でわったものが、平均点',
      fig: relFig(
        '点数の合計を、回数で等しく分けた帯と、平均点の範囲',
        (st) => [(y) => bars('t', [{ parts: as.map((a, i) => ({ n: 1, v: hue(a.mx), pen: (['a', 'c', 'd', 'a', 'c'] as const)[i] })), up: [{ of: [0, n - 1], v: st < 2 ? '合計 ？点' : `合計 $${sum}$ 点`.replace(/\$([^$]*)\$/, (_, m: string) => hue(m)) }], down: [{ of: [0, n - 1], v: `${n}つに等しく分ける` }] }], { y, h: 30, size: 15 })],
        r,
        `${t.mx}点`,
        '平均点',
      ),
      env,
      note: '',
    });
  },
};

/* ---- 重さと単位 ---- */

interface RG {
  b: Amt;
  a: Amt;
  m: Amt;
  t: Amt;
  u: 'g' | 'kg';
  r: Rel;
  env: Env;
}
export const rweight: Mod<RG> = {
  kind: {
    k: 'rweight',
    name: '全体の重さ',
    group: '等式と不等式',
    sub: 'g と kg をそろえてから式にする',
    form: '{0} g の箱に、1個 {1} g の品物を {2} 個入れると、\n全体の重さは {3} {a} {b}',
    f: [F('箱の重さ', 'm'), F('1個の重さ', 'm'), F('個数'), F('全体の重さ', 'm')],
    o: [{ name: '重さの単位', items: [{ v: 'g', t: 'g' }, { v: 'kg', t: 'kg' }] }, ROPT('ちょうど', 'より重い')],
    ex: [vals('rweight', ['300', '80', 'x', '2000'], ['g', 'ge']), vals('rweight', ['200', 'a', '10', '3'], ['kg', 'le']), vals('rweight', ['a', '50', 'b', '1500'], ['g', 'eq'])],
    note: NOTE,
  },
  make(t) {
    const [p, q] = twoLetters(t),
      kg = t.chance(0.5);
    const c = t.ri(0, 2);
    return vals('rweight', [c === 2 ? p : t.ri(1, 6) * 100, c === 1 ? letter(t) : t.ri(4, 20) * 10, c === 1 ? t.ri(4, 12) : c === 2 ? q : letter(t), kg ? t.ri(2, 5) : t.ri(2, 6) * 500], [kg ? 'kg' : 'g', pickRel(t)]);
  },
  read(v) {
    const env: Env = {},
      u = rOpt(v, 0, ['g', 'kg'] as const),
      r = rOpt(v, 1, RS);
    const b = amt(v.f[0], '箱の重さ', env, 200, { max: 99999 }),
      a = amt(v.f[1], '1個の重さ', env, 100, { max: 99999 }),
      m = amt(v.f[2], '個数', env, 10, { int: true, max: 999 }),
      t = amt(v.f[3], '全体の重さ', env, u === 'kg' ? 2 : 2000, { max: 999999 });
    needLetter([b, a, m, t]);
    if (b.q && a.q && m.q) throw err('箱の重さ・1個の重さ・個数の、どれかを文字にしてください');
    return { b, a, m, t, u, r, env };
  },
  text: ({ b, a, m, t, u, r }) => `${b.mx}gの箱に${a.mx}gを${m.mx}個、全体が${t.mx}${u}${r === 'eq' ? '' : r === 'gt' ? 'より重い' : REL[r].name}`,
  ask: ({ b, a, m, t, u, r }) => `重さ $${b.mx}'g'$ の箱に、1個 $${a.mx}'g'$ の品物を ${m.t} 個入れると、全体の重さは ${r === 'eq' ? `ちょうど $${t.mx}'${u}'$ になる` : `$${t.mx}'${u}'$ ${r === 'gt' ? 'より重くなる' : `${REL[r].name}になる`}`}。この関係を、${r === 'eq' ? '等式' : '不等式'}で表そう。`,
  start: ({ r }) => `全体の重さの関係を、${r === 'eq' ? '等式' : '不等式'}で表す`,
  solve({ b, a, m, t, u, r, env }) {
    const pre: Pre[] = [];
    let R = t.mx;
    if (u === 'kg') {
      const c = conv(t, "'kg'", "'g'", 1000, 1, wConv("'kg'", 1000, "'g'"));
      R = c.mx;
      pre.push(c.pre);
    }
    return solveRel({
      what: '全体の重さ',
      pre,
      expr: `${a.mx}×${m.mx}+${b.mx}`,
      exprDesc: `品物は $${a.mx}×${m.mx}$、箱は ${b.t}。合わせてたす`,
      exprNg: [[`(${a.mx}+${b.mx})×${m.mx}`, '箱は1つだけだよ'], [`${a.mx}×${m.mx}`, '箱の重さも、全体に入るよ'], [`${a.mx}+${m.mx}+${b.mx}`, '1個の重さ × 個数 で、品物の重さが出るよ']],
      right: R,
      rightT: `${R}'g'`,
      rel: r,
      cue: cueOf(r, 'より重い'),
      look: `全体の重さは、箱の重さと、品物の重さを合わせたもの${u === 'kg' ? '。単位が g と kg で、ちがっている' : ''}`,
      fig: relFig('箱の中の品物と、全体の重さの範囲', () => [plus({ each: `${hue(a.mx)}'g'`, n: cnt(m), count: `${hue(m.mx)}個` }, `${hue(b.mx)}'g'`)], r, (st) => (st < 1 ? `${t.mx}'${u}'` : `${R}'g'`), '全体の重さ'),
      env,
      note: u === 'kg' ? '両辺を g にそろえたので、くらべることができる。' : '',
    });
  },
};

/* ---- 割引・2つの代金 ---- */

interface RP {
  a: Amt;
  p: Amt;
  t: Amt;
  r: Rel;
  env: Env;
}
export const roff: Mod<RP> = {
  kind: {
    k: 'roff',
    name: '割引の関係',
    group: '等式と不等式',
    sub: '定価の3割引きが○円以下',
    form: '定価 {0} 円の品物を {1} 割引きで買うと、\n代金は {2} 円 {a}',
    f: [F('定価', 'm'), F('何割引き'), F('金額', 'm')],
    o: [ROPT('ちょうど', 'より高い')],
    ex: [vals('roff', ['a', '3', '1000'], ['le']), vals('roff', ['a', '2', 'b'], ['eq']), vals('roff', ['2000', 'x', '1500'], ['lt'])],
    note: NOTE,
  },
  make: (t) => vals('roff', t.chance(0.5) ? [letter(t), t.ri(1, 5), t.pick([500, 800, 1000, 2000])] : t.chance(0.6) ? ['a', t.ri(1, 5), 'b'] : [t.ri(1, 5) * 1000, letter(t), t.pick([700, 900, 1500])], [pickRel(t)]),
  read(v) {
    const env: Env = {},
      r = rOpt(v, 0, RS);
    const a = amt(v.f[0], '定価', env, 1000, { max: 999999 }),
      p = amt(v.f[1], '割引の割合', env, 2, { max: 9.9 }),
      t = amt(v.f[2], '金額', env, 800, { max: 999999 });
    needLetter([a, p, t]);
    if (a.q && p.q) throw err('定価か、割引の割合を、文字にしてください');
    if (!a.q && !p.q && a.mx.slice(-1) === p.mx.slice(-1)) throw err('定価と割合には、ちがう文字を使ってください');
    return { a, p, t, r, env };
  },
  text: ({ a, p, t, r }) => `定価${a.mx}円の${p.mx}割引きが${t.mx}円${r === 'eq' ? '' : r === 'gt' ? 'より高い' : REL[r].name}`,
  ask: ({ a, p, t, r }) => `定価 ${a.t} 円の品物を、$${p.mx}$ 割引きで買うと、代金は ${r === 'eq' ? `ちょうど ${t.t} 円になる` : r === 'gt' ? `${t.t} 円より高くなる` : `${t.t} 円${REL[r].name}になる`}。この関係を、${r === 'eq' ? '等式' : '不等式'}で表そう。`,
  start: ({ r }) => `割引した代金の関係を、${r === 'eq' ? '等式' : '不等式'}で表す`,
  solve({ a, p, t, r, env }) {
    const one = p.q ? nMx(qdiv(p.q, Q(10)), true) : /^[a-z]$/.test(p.mx) ? `[${p.mx}/10]` : `[${p.mx}/10]`;
    const left = p.q ? nMx(qdiv(Q(10 * p.q.d - p.q.n, p.q.d), Q(10)), true) : `(1-${one})`;
    const k = p.n !== null ? p.n / 10 : 0.3;
    return solveRel({
      what: '代金',
      pre: [
        {
          lines: [eq(`${hue(p.mx)}割`, hue(one)), eq('残りの割合', p.q ? `1-${one}=${hue(left)}` : `1-${hue(one)}`)],
          label: '残りの割合を求める',
          goal: '定価を 1 として、代金の割合を考える',
          desc: `$${p.mx}$ 割引きなら、残りは $1-${one}$`,
          why: why('「3割引き」は、なぜ × 0.7 なの？', '定価を 1 とすると、3割ひいた残りは $1-0.3=0.7$。', [{ lines: [calc0('1000-1000×0.3=700'), calc0('1000×0.7=700')], note: '300 円を値引きしても、0.7 をかけても、同じ 700 円' }], '$×0.3$ は、「値引きされる金額」のほうだよ。'),
          quiz: [{ q: '残りの割合は、どれ？', ok: `$${p.q ? left : left.slice(1, -1)}$`, ng: [{ a: `$${one}$`, why: 'それは、値引きされる分の割合だよ' }, { a: `$${p.q ? nMx(qdiv(Q(10 * p.q.d + p.q.n, p.q.d), Q(10)), true) : `1+${one}`}$`, why: '引くのだから、1 より小さくなるよ' }].filter((_, i) => i > 0 || !p.q || one !== left) }],
        },
      ],
      expr: `${a.mx}×${left}`,
      exprDesc: `定価 ${a.t} に、残りの割合 $${left}$ をかける`,
      exprNg: [[`${a.mx}×${one}`, 'それは、値引きされる金額だよ'], [`${a.mx}-${one}`, '割合は、定価にかけて使うよ'], [`${a.mx}×${p.mx}`, '割を、小数や分数になおしてから使おう']],
      right: t.mx,
      rightT: `${t.mx}円`,
      rel: r,
      cue: cueOf(r, 'より高い'),
      look: '定価の帯から、割引の分をとった残りが、代金',
      fig: relFig('定価の帯を、代金と値引きに分けた図', (st) => [(y) => bars('t', [{ parts: [{ n: 1 - k, v: '代金', pen: 'a', hot: st >= 1 }, { n: k, v: `${hue(p.mx)}割`, pen: 'e', dash: true, fill: 0.05 }], up: [{ of: [0, 1], v: `定価 ${hue(a.mx)}円` }] }], { y, h: 30 })], r, `${t.mx}円`, '代金'),
      env,
      note: '',
    });
  },
};
interface R2 {
  a: Amt;
  m: Amt;
  b: Amt;
  n: Amt;
  r: 'eq' | 'gt' | 'lt';
  env: Env;
}
export const rtwo: Mod<R2> = {
  kind: {
    k: 'rtwo',
    name: '2つの代金をくらべる',
    group: '等式と不等式',
    sub: 'りんごの代金とみかんの代金',
    form: '1個 {0} 円のりんご {1} 個の代金は、\n1個 {2} 円のみかん {3} 個の代金 {a}',
    f: [F('りんご1個の値段', 'm'), F('りんごの個数'), F('みかん1個の値段', 'm'), F('みかんの個数')],
    o: [{ name: '関係', items: [{ v: 'eq', t: 'と等しい' }, { v: 'gt', t: 'より高い' }, { v: 'lt', t: 'より安い' }] }],
    ex: [vals('rtwo', ['a', '3', 'b', '7'], ['eq']), vals('rtwo', ['x', '5', 'y', '8'], ['gt']), vals('rtwo', ['120', 'x', '50', 'y'], ['lt'])],
    note: NOTE,
  },
  make(t) {
    const [p, q] = twoLetters(t);
    return vals('rtwo', t.chance(0.7) ? [p, t.ri(2, 6), q, t.ri(3, 9)] : [t.ri(8, 20) * 10, p, t.ri(3, 7) * 10, q], [t.pick(['eq', 'gt', 'lt'])]);
  },
  read(v) {
    const env: Env = {},
      r = rOpt(v, 0, ['eq', 'gt', 'lt'] as const);
    const a = amt(v.f[0], 'りんご1個の値段', env, 120, { max: 99999 }),
      m = amt(v.f[1], 'りんごの個数', env, 3, { int: true, max: 999 }),
      b = amt(v.f[2], 'みかん1個の値段', env, 40, { max: 99999 }),
      n = amt(v.f[3], 'みかんの個数', env, 5, { int: true, max: 999 });
    if (a.q && m.q) throw err('りんごの値段か個数を、文字にしてください');
    if (b.q && n.q) throw err('みかんの値段か個数を、文字にしてください');
    return { a, m, b, n, r, env };
  },
  text: ({ a, m, b, n, r }) => `${a.mx}円${m.mx}個の代金は${b.mx}円${n.mx}個の代金${r === 'eq' ? 'と等しい' : r === 'gt' ? 'より高い' : 'より安い'}`,
  ask: ({ a, m, b, n, r }) => `1個 ${a.t} 円のりんご ${m.t} 個の代金は、1個 ${b.t} 円のみかん ${n.t} 個の代金${r === 'eq' ? 'と等しい' : r === 'gt' ? 'より高い' : 'より安い'}。この関係を、${r === 'eq' ? '等式' : '不等式'}で表そう。`,
  start: ({ r }) => `2つの代金の関係を、${r === 'eq' ? '等式' : '不等式'}で表す`,
  solve({ a, m, b, n, r, env }) {
    return solveRel({
      what: 'りんごの代金',
      expr: `${a.mx}×${m.mx}`,
      exprDesc: `りんごは、1個 ${a.t} 円が ${m.t} 個`,
      exprNg: [[`${a.mx}+${m.mx}`, '1個の値段 × 個数 で、代金が出るよ'], [`${b.mx}×${n.mx}`, 'それは、みかんの代金だよ'], [`${a.mx}×${n.mx}`, 'りんごの個数を、もう一度見よう']],
      right: `${b.mx}×${n.mx}`,
      rightT: 'みかんの代金',
      rightExpr: { what: 'みかんの代金', expr: `${b.mx}×${n.mx}`, desc: `みかんは、1個 ${b.t} 円が ${n.t} 個`, ng: [[`${b.mx}+${n.mx}`, '1個の値段 × 個数 で、代金が出るよ'], [`${b.mx}×${m.mx}`, 'みかんの個数を、もう一度見よう']] },
      rel: r,
      cue: r === 'eq' ? '「等しい」' : r === 'gt' ? '「より高い」' : '「より安い」',
      look: 'りんごの代金と、みかんの代金を、べつべつに考えてからくらべる',
      fig: (st) =>
        sheet('りんごの代金と、みかんの代金の図', [
          (y) => unitRow({ id: 'u', name: 'りんご', each: `${hue(a.mx)}円`, n: cnt(m), count: `${hue(m.mx)}個`, max: 60 }, y),
          (y) => ({ els: [txt('rel', at(180, y + 12), st >= 1 ? (r === 'eq' ? '"＝ 等しい"' : r === 'gt' ? '"上のほうが高い"' : '"下のほうが高い"') : '？', { size: 15, bold: true, pen: st >= 1 ? 'e' : 'g' })], h: y + 22 }),
          (y) => unitRow({ id: 'w', name: 'みかん', each: `${hue(b.mx)}円`, n: cnt(n), count: `${hue(n.mx)}個`, max: 50, pen: 'c' }, y),
        ]),
      env,
      note: '',
    });
  },
};
export const RELS = [rcost, rbuy, rchange, rdeal, rnum, rway, rtime, ravg, rweight, roff, rtwo];
export type { Why };
export { relWord, qmul };
