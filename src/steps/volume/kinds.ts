/* 入力の型：打ったもの（Vals）を読んで、問題（P）にする。打っているあいだの図も、ここで作る。
 *
 * 1つの型は「見せ方（kind）・読み方（rd）・できる立体かどうかの確かめ（ck）・図の見本の数（base）」の組。
 * 空の欄があるときは、見本の数で図をかいて、数の代わりに欄の名前（「高さ」「ア」など）を書く。
 * どの欄が図のどこの長さなのかが、打つ前から分かるようにするため。 */
import { UserError } from '../../core/step.ts';
import type { Builder } from '../../kit/build.ts';
import type { Kind } from '../../kit/theme.ts';
import { rExpr, rNum, rOpt, type Vals } from '../../kit/vals.ts';
import { toPoly } from '../../math/poly.ts';
import { half, Q, qadd, qdiv, qeq, qmul, qnum, qt, sq, vals, Fm, type BackR, type CombShape, type P, type Qt, type Rat, type RevShape } from './base.ts';
import type { Scene } from './figs.ts';
import { solveOf } from './solve.ts';
import { radiusOf } from './sback.ts';
import { REV } from './scomp.ts';

const no = (m: string): UserError => new UserError(m);

/** 欄を読む道具。本物（打ったものを読む）と、図の見本（空の欄に見本の数を入れる）の2つがある */
interface Rd {
  dec: boolean;
  /** 長さ（0 より大きい数） */
  len: (i: number) => Rat;
  /** 空でもよい長さ */
  opt: (i: number) => Rat | null;
  int: (i: number, min: number, max: number) => number;
  /** 角度 */
  deg: (i: number) => Rat;
  /** 面積や体積（π がついてもよい） */
  /** π がついてもよい量。bare は、空の欄の見本に π をつけない */
  qty: (i: number, bare?: boolean) => Qt;
  o: <T extends string>(i: number, ok: readonly T[]) => T;
}
type Nums = (number | null)[];
interface Def {
  kind: Omit<Kind, 'preview'>;
  rd: (g: Rd) => P;
  /** できる立体かどうか。できないときは、やさしい文で断る */
  ck?: (p: P) => void;
  /** 図の見本の数。null の欄は、図に出てこない */
  base: (o: readonly string[]) => Nums;
  /** 空の欄の代わりに、図に書く名前。省くと、欄の名前 */
  lab?: (o: readonly string[]) => readonly string[];
}

/* ---- 確かめの道具 ---- */

/** 直角三角形の3辺（l がいちばん長い）として、だいたい合っているか。
 *  小数第1位で書いた長さ（5.2 など）でも通るように、少しのずれはゆるす */
const okHyp = (l: Rat, x: number, y: number): boolean => Math.abs(Math.hypot(x, y) - qnum(l)) <= 0.035 * qnum(l);
const leg = (l: Rat, h: Rat): number => Math.sqrt(Math.max(0, qnum(l) ** 2 - qnum(h) ** 2));
const need = (v: Rat | null, name: string, why: string): Rat => {
  if (!v) throw no(`${name}を入れてください。${why}`);
  return v;
};
const lessEq = (a: Rat, b: Rat): boolean => qnum(a) <= qnum(b) + 1e-9;
const less = (a: Rat, b: Rat): boolean => qnum(a) < qnum(b) - 1e-9;

/** 円錐の3つの長さが、そろっているか */
function ckCone(r: Rat, h: Rat | null, l: Rat | null, n: { r: string; h: string; l: string } = { r: '底面の半径', h: '高さ', l: '母線' }): void {
  if (l && !less(r, l)) throw no(`この長さでは、立体ができません。${n.l}は、${n.r}より長くしてください`);
  if (l && h && !less(h, l)) throw no(`この長さでは、立体ができません。${n.l}は、${n.h}より長くしてください`);
  if (l && h && !okHyp(l, qnum(r), qnum(h))) throw no(`この3つの長さでは、立体ができません。${n.r}・${n.h}・${n.l}は、3・4・5 や 6・8・10 のような組にするか、使わないほうを空にしてください`);
}
/** 面積・体積（π がついてもよい）を読む */
function readQty(a: Vals['f'][number], name: string): Qt {
  if (!a.length) throw no(`${name}が空です`);
  const p = toPoly(rExpr(a, name, { vars: 'π' }));
  if (p.length !== 1) throw no(`${name}には、数を1つだけ入れてください（例：45π）`);
  const { c, m } = p[0],
    e = m['π'] ?? 0;
  if (c.n <= 0) throw no(`${name}は、0 より大きい数にしてください`);
  if (e > 1) throw no(`${name}の π は、1つだけにしてください`);
  if (qnum(c) > 1e6) throw no(`${name}が大きすぎます。もう少し小さい数にしてください`);
  return qt(c, e === 1);
}
const wantPi = (g: Qt, name: string, body: string): void => {
  if (!g.pi) throw no(`${body}の${name}には、π がつきます。45π のように、π をつけて入れてください`);
};
const noPi = (g: Qt, name: string): Rat => {
  if (g.pi) throw no(`ここでは、${name}に π はつきません。数だけを入れてください`);
  return g.c;
};

/* ---- 型 ---- */

const L = (name: string, size: 's' | 'm' = 's'): Kind['f'][number] => ({ name, ops: '.', size });
const PI = (name: string): Kind['f'][number] => ({ name, keys: ['π'], ops: '.', size: 'm' });
const VS = { name: '求めるもの', items: [{ v: 'v', t: '体積' }, { v: 's', t: '表面積' }] };
const VSL = { name: '求めるもの', items: [{ v: 'v', t: '体積' }, { v: 's', t: '表面積' }, { v: 'l', t: '側面積' }] };
const RD = { name: '半径か直径か', items: [{ v: 'r', t: '半径' }, { v: 'd', t: '直径' }] };
const vsl = ['v', 's', 'l'] as const;
const vs = ['v', 's'] as const;
const SHAPES: { v: CombShape; t: string }[] = [
  { v: 'tower', t: '円柱の上に円錐' },
  { v: 'dome', t: '円柱の上に半球' },
  { v: 'drop', t: '半球の上に円錐' },
  { v: 'twin', t: '2つの円錐' },
  { v: 'bore', t: '円柱から円錐をくりぬく' },
  { v: 'scoop', t: '円柱から半球をくりぬく' },
  { v: 'pipe', t: '円柱から円柱をくりぬく' },
];
/** 組み合わせた立体で、ア〜オが表す長さ */
export const COMB_F: Record<CombShape, string[]> = {
  tower: ['底面の半径', '円柱の高さ', '円錐の高さ', '円錐の母線'],
  bore: ['底面の半径', '円柱の高さ', 'くりぬいた円錐の高さ', 'くりぬいた円錐の母線'],
  pipe: ['外の円の半径', '穴の円の半径', '高さ'],
  drop: ['半球の半径', '円錐の高さ', '円錐の母線'],
  dome: ['底面の半径', '円柱の高さ'],
  scoop: ['底面の半径', '円柱の高さ'],
  twin: ['底面の半径', '上の円錐の高さ', '下の円錐の高さ', '上の円錐の母線', '下の円錐の母線'],
};
const KANA = ['ア', 'イ', 'ウ', 'エ', 'オ'];
const REV1: RevShape[] = ['rect', 'rtri', 'semi', 'quar'];
const REV2: { v: RevShape; t: string }[] = [
  { v: 'trap', t: '台形（軸のほうが長い）' },
  { v: 'trapb', t: '台形（軸のほうが短い）' },
  { v: 'ell', t: 'L字の形' },
  { v: 'rectri', t: '長方形と直角三角形' },
  { v: 'dtri', t: '三角形（1辺が軸の上）' },
  { v: 'ring', t: '軸からはなれた長方形' },
  { v: 'qrect', t: '長方形と4分の1の円' },
  { v: 'qtri', t: '直角三角形と4分の1の円' },
];
const REV_BASE: Record<RevShape, Nums> = {
  rect: [3, 5, null],
  rtri: [3, 4, 5],
  semi: [3, null, null],
  quar: [3, null, null],
  trap: [3, 4, 8, 5, null],
  trapb: [3, 7, 3, 5, null],
  ell: [5, 2, 3, 4, null],
  rectri: [5, 3, 3, 4, 5],
  dtri: [4, 3, 3, 5, 5],
  ring: [2, 3, 5, null, null],
  qrect: [3, 5, null, null, null],
  qtri: [3, 4, 5, null, null],
};
const COMB_BASE: Record<CombShape, Nums> = { tower: [3, 5, 4, 5, null], bore: [3, 6, 4, 5, null], pipe: [5, 2, 6, null, null], drop: [3, 4, 5, null, null], dome: [3, 5, null, null, null], scoop: [3, 5, null, null, null], twin: [4, 3, 3, 5, 5] };

/** 回転体：できる立体の長さが、つじつまの合うものか */
function ckRev(p: P): void {
  if (p.k !== 'rev') return;
  const f = REV[p.s].f,
    letter = p.s === 'rect' || p.s === 'rtri' || p.s === 'semi' || p.s === 'quar' ? f.map((n) => (n === '半径' ? '横（半径）' : n)) : f.map((n, i) => `${KANA[i]}（${n}）`);
  const x = p.x,
    get = (i: number, w: string): Rat => need(x[i], letter[i], w);
  const S = p.w === 's',
    v = '体積を求めるのに使います',
    s = '表面積を求めるのに使います';
  get(0, 'この長さは、いつも使います');
  /** 半径 r・高さ h・母線 l の円錐の部分 */
  const tip = (ri: number, h: Rat | null, li: number, hn: string): void => ckCone(x[ri]!, h, x[li], { r: letter[ri], h: hn, l: letter[li] });
  switch (p.s) {
    case 'rect':
      get(1, 'この長さは、いつも使います');
      break;
    case 'rtri':
      get(S ? 2 : 1, S ? s : v);
      tip(0, x[1], 2, letter[1]);
      break;
    case 'semi':
    case 'quar':
      break;
    case 'trap':
    case 'trapb': {
      const short = p.s === 'trap' ? 1 : 2,
        long = p.s === 'trap' ? 2 : 1;
      get(1, 'この長さは、いつも使います');
      get(2, 'この長さは、いつも使います');
      if (S) get(3, s);
      if (!less(x[short]!, x[long]!)) throw no(`${letter[long]}は、${letter[short]}より長くしてください`);
      tip(0, Q(x[long]!.n * x[short]!.d - x[short]!.n * x[long]!.d, x[long]!.d * x[short]!.d), 3, '2つのたての長さの差');
      break;
    }
    case 'ell':
      [1, 2, 3].forEach((i) => get(i, 'この長さは、いつも使います'));
      if (!less(x[2]!, x[0]!)) throw no(`${letter[0]}は、${letter[2]}より長くしてください`);
      break;
    case 'rectri':
      get(1, 'この長さは、いつも使います');
      get(2, 'この長さは、いつも使います');
      get(S ? 4 : 3, S ? s : v);
      if (!less(x[2]!, x[0]!)) throw no(`${letter[0]}は、${letter[2]}より長くしてください`);
      tip(2, x[3], 4, letter[3]);
      break;
    case 'dtri':
      if (S) {
        get(3, s);
        get(4, s);
      } else {
        get(1, v);
        get(2, v);
      }
      tip(0, x[1], 3, letter[1]);
      tip(0, x[2], 4, letter[2]);
      break;
    case 'ring':
      get(1, 'この長さは、いつも使います');
      get(2, 'この長さは、いつも使います');
      break;
    case 'qrect':
      get(1, 'この長さは、いつも使います');
      break;
    default:
      get(S ? 2 : 1, S ? s : v);
      tip(0, x[1], 2, letter[1]);
  }
}
/** 組み合わせた立体：必要な長さがそろっているか */
function ckComb(p: P): void {
  if (p.k !== 'comb') return;
  const n = COMB_F[p.s].map((s, i) => `${KANA[i]}（${s}）`),
    x = p.x,
    S = p.w === 's';
  const get = (i: number): Rat => need(x[i], n[i], S ? '表面積を求めるのに使います' : '体積を求めるのに使います');
  get(0);
  const tip = (h: number, l: number): void => ckCone(x[0]!, x[h], x[l], { r: n[0], h: n[h], l: n[l] });
  switch (p.s) {
    case 'tower':
    case 'bore':
      get(1);
      get(S ? 3 : 2);
      tip(2, 3);
      if (p.s === 'bore' && x[2] && !lessEq(x[2], x[1]!)) throw no(`${n[2]}は、${n[1]}までにしてください。それより長いと、底に穴があいてしまいます`);
      break;
    case 'pipe':
      get(1);
      get(2);
      if (!less(x[1]!, x[0]!)) throw no(`${n[0]}は、${n[1]}より長くしてください`);
      break;
    case 'drop':
      get(S ? 2 : 1);
      tip(1, 2);
      break;
    case 'dome':
      get(1);
      break;
    case 'scoop':
      if (less(get(1), x[0]!)) throw no(`${n[1]}は、${n[0]}と同じか、それより長くしてください。短いと、底に穴があいてしまいます`);
      break;
    default:
      if (S) {
        get(3);
        get(4);
      } else {
        get(1);
        get(2);
      }
      tip(1, 3);
      tip(2, 4);
  }
}

const DEFS: Def[] = [
  /* ---- 柱 ---- */
  {
    kind: {
      k: 'box',
      name: '直方体・立方体',
      group: '柱',
      sub: '横・おく行き・高さから',
      form: '横 {0} cm、おく行き {1} cm、\n高さ {2} cm の直方体の {a}',
      f: [L('横'), L('おく行き'), L('高さ')],
      o: [VSL],
      ex: [vals('box', [5, 4, 3], ['v']), vals('box', [6, 6, 10], ['s']), vals('box', [4, 4, 4], ['s']), vals('box', [7, 3, 5], ['l'])],
      note: '3つとも同じ長さなら、立方体になる。',
    },
    rd: (g) => ({ k: 'box', a: g.len(0), b: g.len(1), h: g.len(2), w: g.o(0, vsl), dec: g.dec }),
    base: () => [5, 4, 3],
  },
  {
    kind: {
      k: 'tri',
      name: '三角柱',
      group: '柱',
      sub: '底面の三角形の底辺・高さから',
      form: '底面は、底辺 {0} cm、\n高さ {1} cm の三角形。\nほかの2辺は {2} cm と {3} cm\n柱の高さ {4} cm の三角柱の {a}\n置き方 {b}',
      f: [L('底辺'), L('三角形の高さ'), L('左の辺'), L('右の辺'), L('柱の高さ')],
      o: [VS, { name: '置き方', items: [{ v: 'up', t: '立てる' }, { v: 'lie', t: 'たおす' }] }],
      ex: [vals('tri', [6, 4, 5, 5, 10], ['v', 'up']), vals('tri', [8, 6, 6, 10, 9], ['s', 'up']), vals('tri', [4, 3, '', '', 7], ['v', 'lie']), vals('tri', [14, 12, 15, 13, 10], ['s', 'up'])],
      note: '体積だけなら、ほかの2辺は空のままでよい。',
    },
    rd: (g) => ({ k: 'tri', a: g.len(0), h: g.len(1), p: g.opt(2), q: g.opt(3), H: g.len(4), w: g.o(0, vs), lie: g.o(1, ['up', 'lie']) === 'lie', dec: g.dec }),
    ck: (p) => {
      if (p.k !== 'tri') return;
      if (p.w === 's') {
        need(p.p, '左の辺', '表面積では、底面の3つの辺がぜんぶいります');
        need(p.q, '右の辺', '表面積では、底面の3つの辺がぜんぶいります');
      }
      for (const [v, n] of [[p.p, '左の辺'], [p.q, '右の辺']] as const) if (v && !lessEq(p.h, v)) throw no(`${n}は、三角形の高さと同じか、それより長くしてください`);
      if (p.p && p.q) {
        const x = leg(p.p, p.h),
          y = leg(p.q, p.h),
          a = qnum(p.a);
        if (Math.min(Math.abs(x + y - a), Math.abs(Math.abs(x - y) - a)) > 0.035 * a) throw no('この長さでは、底面の三角形ができません。底辺 6・高さ 4・ほかの辺 5 と 5 のような組にするか、体積なら、ほかの2辺を空にしてください');
      }
    },
    base: () => [6, 4, 5, 5, 8],
  },
  {
    kind: {
      k: 'trap',
      name: '底面が台形の柱',
      group: '柱',
      sub: '上底・下底・高さから',
      form: '底面は、上底 {0} cm、\n下底 {1} cm、高さ {2} cm\nの台形。ほかの2辺は\n{3} cm と {4} cm\n柱の高さ {5} cm の四角柱の {a}',
      f: [L('上底'), L('下底'), L('台形の高さ'), L('左の辺'), L('右の辺'), L('柱の高さ')],
      o: [VS],
      ex: [vals('trap', [4, 10, 4, 5, 5, 8], ['v']), vals('trap', [3, 6, 4, 4, 5, 10], ['s']), vals('trap', [5, 7, 3, '', '', 6], ['v'])],
      note: '体積だけなら、ほかの2辺は空のままでよい。図は、長いほうの底辺を下にかく。',
    },
    /* 上底のほうが長いときは、上下をひっくり返した図でかく（長いほうが下。左右の辺は、そのまま） */
    rd: (g) => {
      const [x, y] = [g.len(0), g.len(1)],
        up = less(y, x);
      return { k: 'trap', c: up ? y : x, a: up ? x : y, h: g.len(2), p: g.opt(3), q: g.opt(4), H: g.len(5), w: g.o(0, vs), dec: g.dec };
    },
    ck: (p) => {
      if (p.k !== 'trap') return;
      if (p.w === 's') {
        need(p.p, '左の辺', '表面積では、底面の4つの辺がぜんぶいります');
        need(p.q, '右の辺', '表面積では、底面の4つの辺がぜんぶいります');
      }
      for (const [v, n] of [[p.p, '左の辺'], [p.q, '右の辺']] as const) if (v && !lessEq(p.h, v)) throw no(`${n}は、台形の高さと同じか、それより長くしてください`);
      if (p.p && p.q) {
        const x = leg(p.p, p.h),
          y = leg(p.q, p.h),
          d = qnum(p.a) - qnum(p.c),
          tol = 0.035 * Math.max(qnum(p.a), qnum(p.c));
        if (Math.min(...[x + y, x - y, y - x, -x - y].map((v) => Math.abs(v - d))) > tol) throw no('この長さでは、底面の台形ができません。上底 4・下底 10・高さ 4・ほかの辺 5 と 5 のような組にするか、体積なら、ほかの2辺を空にしてください');
      }
    },
    base: () => [4, 10, 4, 5, 5, 7],
  },
  {
    kind: {
      k: 'quad',
      name: 'ひし形などの柱',
      group: '柱',
      sub: '底面がひし形・平行四辺形',
      form: '底面は {a}\nア {0} cm、イ {1} cm\n柱の高さ {2} cm の四角柱の体積',
      f: [L('ア'), L('イ'), L('柱の高さ')],
      o: [{ name: '底面の形', items: [{ v: 'rhom', t: 'ひし形' }, { v: 'para', t: '平行四辺形' }] }],
      ex: [vals('quad', [6, 8, 10], ['rhom']), vals('quad', [7, 4, 6], ['para']), vals('quad', [5, 6, 8], ['rhom'])],
      note: 'ひし形は2本の対角線、平行四辺形は底辺と高さを、アとイに入れる。',
    },
    rd: (g) => ({ k: 'quad', s: g.o(0, ['rhom', 'para']), a: g.len(0), h: g.len(1), H: g.len(2), dec: g.dec }),
    base: (o) => (o[0] === 'rhom' ? [6, 5, 7] : [6, 4, 7]),
    lab: () => ['ア', 'イ', '柱の高さ'],
  },
  {
    kind: {
      k: 'ell',
      name: 'L字の形の柱',
      group: '柱',
      sub: '長方形の角が欠けた形',
      form: '横 {0} cm、たて {1} cm\nの長方形から、横 {2} cm、\nたて {3} cm の長方形が\n欠けた形。柱の高さ {4} cm\nのときの {a}',
      f: [L('大きい長方形の横'), L('大きい長方形のたて'), L('欠けた所の横'), L('欠けた所のたて'), L('柱の高さ')],
      o: [VS],
      ex: [vals('ell', [8, 6, 3, 2, 5], ['v']), vals('ell', [7, 5, 4, 3, 6], ['s']), vals('ell', [10, 8, 6, 5, 4], ['v'])],
      note: '図のような、角が1つ欠けた形。',
    },
    rd: (g) => ({ k: 'ell', W: g.len(0), T: g.len(1), a: g.len(2), h: g.len(3), H: g.len(4), w: g.o(0, vs), dec: g.dec }),
    ck: (p) => {
      if (p.k === 'ell' && (!less(p.a, p.W) || !less(p.h, p.T))) throw no('欠けた所の横とたては、大きい長方形の横とたてより短くしてください');
    },
    base: () => [8, 6, 4, 3, 7],
    lab: () => ['横', 'たて', '欠けた横', '欠けたたて', '柱の高さ'],
  },
  {
    kind: {
      k: 'stair',
      name: '階段の形の柱',
      group: '柱',
      sub: '同じ大きさの段がならぶ形',
      form: '同じ大きさの段が {0} だんの階段。\n全体の横 {1} cm、たて {2} cm、\nはば {3} cm のときの {a}',
      f: [{ name: '段の数', ops: '', size: 's' }, L('全体の横'), L('全体のたて'), L('階段のはば')],
      o: [VS],
      ex: [vals('stair', [3, 9, 6, 5], ['v']), vals('stair', [2, 8, 6, 5], ['s']), vals('stair', [4, 8, 12, 5], ['v'])],
      note: '段の数は、2〜4だん。',
    },
    rd: (g) => ({ k: 'stair', n: g.int(0, 2, 4), W: g.len(1), T: g.len(2), H: g.len(3), w: g.o(0, vs), dec: g.dec }),
    ck: (p) => {
      if (p.k !== 'stair') return;
      const nice = (v: Rat): boolean => [1, 2, 4, 5, 10, 20, 25, 50, 100].includes(qdiv(v, Q(p.n)).d);
      if (!nice(p.W) || !nice(p.T)) throw no(`全体の横とたては、段の数（${p.n}）でわりやすい長さにしてください`);
    },
    base: () => [3, 9, 6, 5],
    lab: () => ['', '横', 'たて', 'はば'],
  },
  {
    kind: {
      k: 'cyl',
      name: '円柱',
      group: '柱',
      sub: '半径（直径）と高さから',
      form: '底面の {a} が {0} cm、\n高さが {1} cm の円柱の {b}',
      f: [L('底面の半径（直径）'), L('高さ')],
      o: [RD, VSL],
      ex: [vals('cyl', [3, 5], ['r', 'v']), vals('cyl', [4, 10], ['r', 's']), vals('cyl', [10, 6], ['d', 'v']), vals('cyl', [2.5, 8], ['r', 'l'])],
    },
    rd: (g) => {
      const d = g.o(0, ['r', 'd']) === 'd',
        x = g.len(0);
      return { k: 'cyl', r: d ? half(x) : x, d, h: g.len(1), w: g.o(1, vsl), dec: g.dec };
    },
    base: (o) => [o[0] === 'd' ? 6 : 3, 5],
    lab: (o) => [o[0] === 'd' ? '直径' : '半径', '高さ'],
  },
  {
    kind: {
      k: 'pie',
      name: '底面がおうぎ形の柱',
      group: '柱',
      sub: '円柱を切り分けた形・半円の柱',
      form: '底面は、半径 {0} cm、\n中心角 {1}° のおうぎ形。\n高さ {2} cm の柱の {a}',
      f: [L('底面の半径'), L('中心角'), L('柱の高さ')],
      o: [VS],
      ex: [vals('pie', [6, 60, 10], ['v']), vals('pie', [6, 120, 10], ['s']), vals('pie', [4, 180, 9], ['s'])],
      note: '底面が半円のときは、中心角を 180 にする。中心角は 180° まで。',
    },
    rd: (g) => ({ k: 'pie', r: g.len(0), g: g.deg(1), h: g.len(2), w: g.o(0, vs), dec: g.dec }),
    /* 180° をこえると、展開図の底面と側面が重なって、図がかけない */
    ck: (p) => {
      if (p.k === 'pie' && qnum(p.g) > 180) throw no('中心角は、180° までにしてください。それより大きい形の体積は、円柱ぜんぶの体積から、欠けた所の体積をひくと求められます');
    },
    base: () => [6, 60, 10],
    lab: () => ['半径', '中心角', '高さ'],
  },
  {
    kind: {
      k: 'area',
      name: '底面積が分かる立体',
      group: '柱',
      sub: '底面積と高さから体積',
      form: '底面積が {0} cm²、\n高さが {1} cm の {a} の体積',
      f: [PI('底面積'), L('高さ')],
      o: [{ name: '立体の種類', items: [{ v: 'pri', t: '柱' }, { v: 'cone', t: '錐' }] }],
      ex: [vals('area', [15, 8], ['pri']), vals('area', [24, 7], ['cone']), vals('area', ['9π', 7], ['pri'])],
      note: '柱は、同じ太さのままつづく立体。錐は、先がとがった立体。底面が円なら、9π のように π をつける。',
    },
    rd: (g) => {
      const S = g.qty(0, true);
      if (g.dec && 100 % S.c.d !== 0) throw no('底面積は、小数第2位までの数にしてください');
      return { k: 'area', s: g.o(0, ['pri', 'cone']), S, h: g.len(1), dec: g.dec };
    },
    base: () => [15, 6],
  },
  /* ---- 錐 ---- */
  {
    kind: {
      k: 'pyr',
      name: '正四角錐',
      group: '錐',
      sub: '底面の1辺と高さから',
      form: '底面は1辺 {0} cm の正方形。\n高さ {1} cm\n側面の三角形の高さ {2} cm\nの正四角錐の {a}',
      f: [L('底面の1辺'), L('高さ'), L('側面の三角形の高さ')],
      o: [VSL],
      ex: [vals('pyr', [6, 4, 5], ['v']), vals('pyr', [6, 4, 5], ['s']), vals('pyr', [5, 6, ''], ['v']), vals('pyr', [4, '', 7], ['s'])],
      note: '体積なら高さ、表面積なら側面の三角形の高さだけでもよい。',
    },
    rd: (g) => ({ k: 'pyr', a: g.len(0), h: g.opt(1), l: g.opt(2), w: g.o(0, vsl), dec: g.dec }),
    ck: (p) => {
      if (p.k !== 'pyr') return;
      if (p.w === 'v') need(p.h, '高さ', '体積を求めるのに使います');
      else need(p.l, '側面の三角形の高さ', '側面の面積を求めるのに使います');
      ckCone(half(p.a), p.h, p.l, { r: '底面の1辺の半分', h: '高さ', l: '側面の三角形の高さ' });
    },
    base: () => [6, 4, 5],
    lab: () => ['1辺', '高さ', '側面の高さ'],
  },
  {
    kind: {
      k: 'tpyr',
      name: '三角錐',
      group: '錐',
      sub: '底面の三角形と高さから',
      form: '底面は、底辺 {0} cm、\n高さ {1} cm の三角形。\n立体の高さ {2} cm\n側面の三角形の高さ {3} cm\nの三角錐の {a}',
      f: [L('底辺'), L('底面の三角形の高さ'), L('立体の高さ'), L('側面の三角形の高さ')],
      o: [VSL],
      ex: [vals('tpyr', [6, 4, 5, ''], ['v']), vals('tpyr', [6, 5.2, '', 8], ['s']), vals('tpyr', [9, 7, 8, ''], ['v'])],
      note: '表面積・側面積は、底面が正三角形のとき（1辺 6 cm なら、高さは約 5.2 cm）。',
    },
    rd: (g) => {
      const w = g.o(0, vsl);
      return { k: 'tpyr', a: g.len(0), h: g.len(1), H: g.opt(2), l: w === 'v' ? null : g.opt(3), w, dec: g.dec };
    },
    ck: (p) => {
      if (p.k !== 'tpyr') return;
      if (p.w === 'v') {
        need(p.H, '立体の高さ', '体積を求めるのに使います');
        return;
      }
      const reg = (qnum(p.a) * Math.sqrt(3)) / 2;
      if (Math.abs(qnum(p.h) - reg) > 0.03 * reg) throw no(`表面積と側面積は、底面が正三角形の三角錐で計算します。底辺が ${new Fm(true).p(p.a)} cm なら、底面の三角形の高さを ${Math.round(reg * 10) / 10} cm にしてください`);
      need(p.l, '側面の三角形の高さ', '側面の面積を求めるのに使います');
      ckCone(qdiv(p.h, Q(3)), p.H, p.l, { r: '底面の三角形の高さの3分の1', h: '立体の高さ', l: '側面の三角形の高さ' });
    },
    base: (o) => (o[0] === 'v' ? [6, 4, 5, null] : [6, 5.2, null, 6]),
    lab: () => ['底辺', '底面の高さ', '高さ', '側面の高さ'],
  },
  {
    kind: {
      k: 'cone',
      name: '円錐',
      group: '錐',
      sub: '半径（直径）・高さ・母線から',
      form: '底面の {a} が {0} cm、\n高さが {1} cm、母線が {2} cm の\n円錐の {b}',
      f: [L('底面の半径（直径）'), L('高さ'), L('母線')],
      o: [RD, VSL],
      ex: [vals('cone', [3, 4, 5], ['r', 'v']), vals('cone', [3, 4, 5], ['r', 's']), vals('cone', [6, 7, ''], ['r', 'v']), vals('cone', [8, '', 9], ['d', 's']), vals('cone', [5, '', 12], ['r', 'l'])],
      note: '体積なら高さ、表面積・側面積なら母線だけでもよい。',
    },
    rd: (g) => {
      const d = g.o(0, ['r', 'd']) === 'd',
        x = g.len(0);
      return { k: 'cone', r: d ? half(x) : x, d, h: g.opt(1), l: g.opt(2), w: g.o(1, vsl), dec: g.dec };
    },
    ck: (p) => {
      if (p.k !== 'cone') return;
      if (p.w === 'v') need(p.h, '高さ', '体積を求めるのに使います');
      else need(p.l, '母線', '側面の面積を求めるのに使います');
      ckCone(p.r, p.h, p.l);
    },
    base: (o) => [o[0] === 'd' ? 6 : 3, 4, 5],
    lab: (o) => [o[0] === 'd' ? '直径' : '半径', '高さ', '母線'],
  },
  {
    kind: {
      k: 'fan',
      name: '円錐の展開図',
      group: '錐',
      sub: 'おうぎ形の中心角から求める',
      form: '底面の半径が {0} cm、\n母線が {1} cm の円錐。\n展開図を使って {a} を求める',
      f: [L('底面の半径'), L('母線')],
      o: [{ name: '求めるもの', items: [{ v: 'ang', t: '中心角' }, { v: 'l', t: '側面積' }, { v: 's', t: '表面積' }] }],
      ex: [vals('fan', [3, 9], ['ang']), vals('fan', [4, 10], ['s']), vals('fan', [5, 12], ['ang']), vals('fan', [2, 8], ['l'])],
      note: '面積も、中心角を使って求める。中心角を使わない求め方は「円錐」の型で見られる。',
    },
    rd: (g) => ({ k: 'fan', r: g.len(0), l: g.len(1), w: g.o(0, ['ang', 'l', 's']), dec: g.dec }),
    ck: (p) => {
      if (p.k === 'fan') ckCone(p.r, null, p.l);
    },
    base: () => [3, 8],
  },
  {
    kind: {
      k: 'fan2',
      name: 'おうぎ形から円錐',
      group: '錐',
      sub: '展開図の半径と中心角から',
      form: '側面が、半径 {0} cm、\n中心角 {1}° のおうぎ形になる円錐。\n{a} は？',
      f: [L('おうぎ形の半径'), L('中心角')],
      o: [{ name: '求めるもの', items: [{ v: 'r', t: '底面の半径' }, { v: 'l', t: '側面積' }, { v: 's', t: '表面積' }] }],
      ex: [vals('fan2', [12, 150], ['r']), vals('fan2', [9, 120], ['s']), vals('fan2', [8, 90], ['l'])],
    },
    rd: (g) => ({ k: 'fan2', l: g.len(0), g: g.deg(1), w: g.o(0, ['r', 'l', 's']), dec: g.dec }),
    base: () => [9, 120],
    lab: () => ['半径', '中心角'],
  },
  /* ---- 球 ---- */
  {
    kind: {
      k: 'ball',
      name: '球・半球',
      group: '球',
      sub: '半径（直径）から',
      form: '{a} が {0} cm の {b} の {c}',
      f: [L('半径（直径）')],
      o: [RD, { name: '形', items: [{ v: 'full', t: '球' }, { v: 'half', t: '半球' }] }, VS],
      ex: [vals('ball', [3], ['r', 'full', 'v']), vals('ball', [5], ['r', 'full', 's']), vals('ball', [6], ['r', 'half', 's']), vals('ball', [12], ['d', 'full', 'v'])],
    },
    rd: (g) => {
      const d = g.o(0, ['r', 'd']) === 'd',
        x = g.len(0);
      return { k: 'ball', r: d ? half(x) : x, d, half: g.o(1, ['full', 'half']) === 'half', w: g.o(2, vs), dec: g.dec };
    },
    base: (o) => [o[0] === 'd' ? 6 : 3],
    lab: (o) => [o[0] === 'd' ? '直径' : '半径'],
  },
  {
    kind: {
      k: 'fit',
      name: '球が入る円柱',
      group: '球',
      sub: '球と円柱をくらべる',
      form: '半径 {0} cm の球が、円柱の中に\nちょうど入っている。\n{a}',
      f: [L('球の半径')],
      o: [{ name: '求めるもの', items: [{ v: 'v', t: '球の体積は、円柱の何倍か' }, { v: 's', t: '球の表面積と円柱の側面積' }, { v: 'gap', t: 'すきまの体積' }] }],
      ex: [vals('fit', [3], ['v']), vals('fit', [5], ['s']), vals('fit', [6], ['gap'])],
    },
    rd: (g) => ({ k: 'fit', r: g.len(0), w: g.o(0, ['v', 's', 'gap']), dec: g.dec }),
    base: () => [3],
    lab: () => ['半径'],
  },
  /* ---- くらべる・読みとる ---- */
  {
    kind: {
      k: 'ratio',
      name: '体積は何倍か',
      group: 'くらべる・投影図',
      sub: '2つの円柱・円錐をくらべる',
      form: 'ア 半径 {0} cm、\n高さ {1} cm の {a}\nイ 半径 {2} cm、\n高さ {3} cm の {b}\nイの体積は、アの体積の何倍？',
      f: [L('アの半径'), L('アの高さ'), L('イの半径'), L('イの高さ')],
      o: [
        { name: 'アの形', items: [{ v: 'cyl', t: '円柱' }, { v: 'cone', t: '円錐' }] },
        { name: 'イの形', items: [{ v: 'cyl', t: '円柱' }, { v: 'cone', t: '円錐' }] },
      ],
      ex: [vals('ratio', [3, 5, 6, 5], ['cyl', 'cyl']), vals('ratio', [4, 6, 4, 6], ['cyl', 'cone']), vals('ratio', [2, 9, 6, 3], ['cone', 'cone'])],
    },
    rd: (g) => ({ k: 'ratio', s1: g.o(0, ['cyl', 'cone']), r1: g.len(0), h1: g.len(1), s2: g.o(1, ['cyl', 'cone']), r2: g.len(2), h2: g.len(3), dec: g.dec }),
    base: () => [2, 4, 4, 4],
    lab: () => ['半径', '高さ', '半径', '高さ'],
  },
  {
    kind: {
      k: 'proj',
      name: '投影図の立体',
      group: 'くらべる・投影図',
      sub: '投影図を読んで体積',
      form: '立面図は {a}\n平面図は {b}\n横 {0} cm、高さ {1} cm\n平面図のたて {2} cm\nこの立体の体積',
      f: [L('横'), L('高さ'), L('平面図のたて')],
      o: [
        { name: '立面図の形', items: [{ v: 'rect', t: '長方形' }, { v: 'tri', t: '二等辺三角形' }] },
        { name: '平面図の形', items: [{ v: 'circ', t: '円' }, { v: 'quad', t: '四角形' }, { v: 'tri', t: '三角形' }] },
      ],
      ex: [vals('proj', [6, 7, ''], ['rect', 'circ']), vals('proj', [6, 5, ''], ['tri', 'circ']), vals('proj', [6, 8, 6], ['tri', 'quad']), vals('proj', [6, 9, 4], ['rect', 'tri'])],
      note: '平面図が円のときは、横の長さが直径になる。平面図のたては空でよい。',
    },
    rd: (g) => {
      const t = g.o(1, ['circ', 'quad', 'tri']),
        w = g.len(0);
      const y = t === 'circ' ? g.opt(2) : null;
      if (y && !qeq(y, w)) throw no('平面図が円のときは、横とたてが同じ長さになります。平面図のたては、空にしてください');
      return { k: 'proj', f: g.o(0, ['rect', 'tri']), t, w, h: g.len(1), d: t === 'circ' ? w : g.len(2), dec: g.dec };
    },
    base: (o) => (o[1] === 'circ' ? [6, 7, null] : [6, 7, o[1] === 'tri' ? 5 : 4]),
    lab: () => ['横', '高さ', 'たて'],
  },
  /* ---- 回転体・組み合わせ ---- */
  {
    kind: {
      k: 'rev',
      name: '回転体',
      group: '回転体・組み合わせ',
      sub: '長方形・三角形・円を回す',
      form: '{a} を、\n直線 ℓ のまわりに1回転させる。\n横 {0} cm、たて {1} cm\nななめ {2} cm\nできる立体の {b}',
      f: [L('横（半径）'), L('たて'), L('ななめ')],
      o: [{ name: '図形', items: [{ v: 'rect', t: '長方形' }, { v: 'rtri', t: '直角三角形' }, { v: 'semi', t: '半円' }, { v: 'quar', t: '4分の1の円' }] }, VS],
      ex: [vals('rev', [3, 5, ''], ['rect', 'v']), vals('rev', [3, 4, 5], ['rtri', 's']), vals('rev', [6, '', ''], ['semi', 'v']), vals('rev', [6, 8, 10], ['rtri', 'v'])],
      note: '円の形のときは、横のらんに半径を入れる。図にない長さは、空のままでよい。',
    },
    rd: (g) => {
      const s = g.o(0, REV1),
        n = REV[s].f.length;
      return { k: 'rev', s, x: [0, 1, 2, 3, 4].map((i) => (i < n ? g.opt(i) : null)), w: g.o(1, vs), dec: g.dec };
    },
    ck: ckRev,
    base: (o) => REV_BASE[o[0] as RevShape] ?? REV_BASE.rect,
    lab: (o) => (o[0] === 'semi' || o[0] === 'quar' ? ['半径', '', ''] : ['横', 'たて', 'ななめ']),
  },
  {
    kind: {
      k: 'rev2',
      name: '回転体（組み合わせ）',
      group: '回転体・組み合わせ',
      sub: '台形・L字などを回す',
      form: '{a} を、\n直線 ℓ のまわりに1回転させる。\nア {0} cm、イ {1} cm\nウ {2} cm、エ {3} cm\nオ {4} cm\nできる立体の {b}',
      f: [L('ア'), L('イ'), L('ウ'), L('エ'), L('オ')],
      o: [{ name: '図形', items: REV2 }, VS],
      ex: [vals('rev2', [3, 5, 9, 5, ''], ['trap', 'v']), vals('rev2', [5, 2, 3, 4, ''], ['ell', 's']), vals('rev2', [5, 3, 3, 4, 5], ['rectri', 'v']), vals('rev2', [2, 3, 6, '', ''], ['ring', 'v']), vals('rev2', [4, 3, 3, 5, 5], ['dtri', 's'])],
      note: 'ア〜オは、図の文字の所の長さ。図にない文字は、空のままでよい。',
    },
    rd: (g) => {
      const s = g.o(0, REV2.map((x) => x.v)),
        n = REV[s].f.length;
      return { k: 'rev', s, x: [0, 1, 2, 3, 4].map((i) => (i < n ? g.opt(i) : null)), w: g.o(1, vs), dec: g.dec };
    },
    ck: ckRev,
    base: (o) => REV_BASE[o[0] as RevShape] ?? REV_BASE.trap,
    lab: () => KANA,
  },
  {
    kind: {
      k: 'comb',
      name: '組み合わせた立体',
      group: '回転体・組み合わせ',
      sub: 'のせる・くりぬく',
      form: '{a} 立体。\nア {0} cm、イ {1} cm\nウ {2} cm、エ {3} cm\nオ {4} cm\nこの立体の {b}',
      f: [L('ア'), L('イ'), L('ウ'), L('エ'), L('オ')],
      o: [{ name: '組み合わせ', items: SHAPES }, VS],
      ex: [vals('comb', [3, 5, 4, 5, ''], ['tower', 'v']), vals('comb', [3, 4, 5, '', ''], ['drop', 's']), vals('comb', [5, 2, 6, '', ''], ['pipe', 's']), vals('comb', [3, 7, 4, 5, ''], ['bore', 'v']), vals('comb', [3, 6, '', '', ''], ['dome', 'v'])],
      note: 'ア〜オは、図の文字の所の長さ。図にない文字は、空のままでよい。',
    },
    rd: (g) => {
      const s = g.o(0, SHAPES.map((x) => x.v)),
        n = COMB_F[s].length;
      return { k: 'comb', s, x: [0, 1, 2, 3, 4].map((i) => (i < n ? g.opt(i) : null)), w: g.o(1, vs), dec: g.dec };
    },
    ck: ckComb,
    base: (o) => COMB_BASE[o[0] as CombShape] ?? COMB_BASE.tower,
    lab: () => KANA,
  },
  {
    kind: {
      k: 'house',
      name: '四角柱と四角錐',
      group: '回転体・組み合わせ',
      sub: '直方体の上に四角錐をのせた形',
      form: '底面は1辺 {0} cm の正方形。\n高さ {1} cm の正四角柱に、\n高さ {2} cm、\n側面の三角形の高さ {3} cm\nの正四角錐をのせた立体の {a}',
      f: [L('底面の1辺'), L('柱の高さ'), L('錐の高さ'), L('側面の三角形の高さ')],
      o: [VS],
      ex: [vals('house', [6, 5, 4, ''], ['v']), vals('house', [6, 5, 4, 5], ['s']), vals('house', [10, 8, '', 13], ['s'])],
      note: '体積なら錐の高さ、表面積なら側面の三角形の高さだけでもよい。',
    },
    rd: (g) => ({ k: 'house', a: g.len(0), h: g.len(1), t: g.opt(2), l: g.opt(3), w: g.o(0, vs), dec: g.dec }),
    ck: (p) => {
      if (p.k !== 'house') return;
      if (p.w === 'v') need(p.t, '錐の高さ', '体積を求めるのに使います');
      else need(p.l, '側面の三角形の高さ', '側面の面積を求めるのに使います');
      ckCone(half(p.a), p.t, p.l, { r: '底面の1辺の半分', h: '錐の高さ', l: '側面の三角形の高さ' });
    },
    base: () => [6, 5, 4, 5],
    lab: () => ['1辺', '柱の高さ', '錐の高さ', '三角形の高さ'],
  },
  {
    kind: {
      k: 'frus',
      name: '円錐を切った立体',
      group: '回転体・組み合わせ',
      sub: '上の小さい円錐を取った形',
      form: '半径 {0} cm、高さ {1} cm\n母線 {2} cm の円錐から、\n半径 {3} cm、高さ {4} cm\n母線 {5} cm の上の円錐を\n切り取った立体の {a}',
      f: [L('大きい円錐の半径'), L('大きい円錐の高さ'), L('大きい円錐の母線'), L('小さい円錐の半径'), L('小さい円錐の高さ'), L('小さい円錐の母線')],
      o: [VS],
      ex: [vals('frus', [6, 8, 10, 3, 4, 5], ['v']), vals('frus', [6, 8, 10, 3, 4, 5], ['s']), vals('frus', [9, 12, '', 3, 4, ''], ['v'])],
      note: '体積だけなら、母線は空のままでよい。',
    },
    rd: (g) => ({ k: 'frus', R: g.len(0), H: g.len(1), L: g.opt(2), r: g.len(3), h: g.len(4), l: g.opt(5), w: g.o(0, vs), dec: g.dec }),
    ck: (p) => {
      if (p.k !== 'frus') return;
      if (!less(p.r, p.R) || !less(p.h, p.H)) throw no('小さい円錐の半径と高さは、大きい円錐より短くしてください');
      const k = qnum(p.r) / qnum(p.R),
        far = (a: Rat, A: Rat): boolean => Math.abs(qnum(a) / qnum(A) - k) > 0.035 * k;
      if (far(p.h, p.H)) throw no('底面と平行に切ると、小さい円錐は、大きい円錐の縮図になります。半径と高さを、同じ割合にしてください（例：半径 6 と 3、高さ 8 と 4）');
      if (p.w === 's') {
        need(p.L, '大きい円錐の母線', '側面の面積を求めるのに使います');
        need(p.l, '小さい円錐の母線', '側面の面積を求めるのに使います');
      }
      ckCone(p.R, p.H, p.L, { r: '大きい円錐の半径', h: '高さ', l: '母線' });
      ckCone(p.r, p.h, p.l, { r: '小さい円錐の半径', h: '高さ', l: '母線' });
    },
    base: () => [6, 8, 10, 3, 4, 5],
    lab: () => ['半径', '高さ', '母線', '半径', '高さ', '母線'],
  },
  /* ---- 切る・折る ---- */
  {
    kind: {
      k: 'cut',
      name: '直方体を切る',
      group: '切る・折る',
      sub: '角の三角錐を切り取る',
      form: '横 {0} cm、おく行き {1} cm\n高さ {2} cm の直方体。\n1つの角から、横に {3} cm、\nおくに {4} cm、たてに {5} cm\nの点を通る平面で切る。\n{a} の体積',
      f: [L('横'), L('おく行き'), L('高さ'), L('横にはかった長さ'), L('おくにはかった長さ'), L('たてにはかった長さ')],
      o: [{ name: '求めるもの', items: [{ v: 'cut', t: '切り取った三角錐' }, { v: 'rest', t: '残り' }] }],
      ex: [vals('cut', [6, 6, 6, 6, 6, 6], ['cut']), vals('cut', [6, 6, 6, 3, 3, 6], ['rest']), vals('cut', [8, 6, 5, 4, 3, 5], ['cut'])],
      note: '直方体の辺と同じ長さを入れると、頂点を通る平面になる。',
    },
    rd: (g) => ({ k: 'cut', a: g.len(0), b: g.len(1), h: g.len(2), x: g.len(3), y: g.len(4), z: g.len(5), w: g.o(0, ['cut', 'rest']), dec: g.dec }),
    ck: (p) => {
      if (p.k === 'cut' && (!lessEq(p.x, p.a) || !lessEq(p.y, p.b) || !lessEq(p.z, p.h))) throw no('切る点は、直方体の辺の上にとります。はかった長さを、辺の長さまでにしてください');
    },
    base: () => [6, 6, 6, 4, 4, 5],
    lab: () => ['横', 'おく行き', '高さ', '横に', 'おくに', 'たてに'],
  },
  {
    kind: {
      k: 'wedge',
      name: '三角柱を切る',
      group: '切る・折る',
      sub: '四角錐に分けて考える',
      form: '底面は、直角をはさむ2辺が\nAB {0} cm、BC {1} cm\nの直角三角形。柱の高さ {2} cm\nBP {3} cm、CQ {4} cm の点と\n頂点 A を通る平面で切る。\n{a} の体積',
      f: [L('AB'), L('BC'), L('柱の高さ'), L('BP'), L('CQ')],
      o: [{ name: '求めるもの', items: [{ v: 'cut', t: '下の四角錐' }, { v: 'rest', t: '上の立体' }] }],
      ex: [vals('wedge', [6, 4, 6, 6, 6], ['cut']), vals('wedge', [6, 5, 9, 3, 5], ['cut']), vals('wedge', [4, 6, 8, 5, 5], ['rest'])],
      note: 'P・Q は、頂点 B・C からまっすぐ上にのびる辺の上の点。',
    },
    rd: (g) => ({ k: 'wedge', a: g.len(0), b: g.len(1), H: g.len(2), p: g.len(3), q: g.len(4), w: g.o(0, ['cut', 'rest']), dec: g.dec }),
    ck: (p) => {
      if (p.k === 'wedge' && (!lessEq(p.p, p.H) || !lessEq(p.q, p.H))) throw no('BP と CQ は、柱の高さまでにしてください');
    },
    base: () => [6, 5, 8, 3, 5],
    lab: () => ['AB', 'BC', '柱の高さ', 'BP', 'CQ'],
  },
  {
    kind: {
      k: 'slant',
      name: 'ななめに切った円柱',
      group: '切る・折る',
      sub: '同じ立体を2つ合わせる',
      form: '底面の半径 {0} cm の円柱を、\nななめに切った。\nいちばん低い所の高さ {1} cm\nいちばん高い所の高さ {2} cm\nこの立体の体積',
      f: [L('底面の半径'), L('低い所の高さ'), L('高い所の高さ')],
      ex: [vals('slant', [3, 4, 8]), vals('slant', [2, 5, 7]), vals('slant', [4, 3, 6])],
    },
    rd: (g) => {
      /* 逆に打っても、低いほうを先に読む */
      const [x, y] = [g.len(1), g.len(2)],
        ok = lessEq(x, y);
      return { k: 'slant', r: g.len(0), a: ok ? x : y, b: ok ? y : x, dec: g.dec };
    },
    ck: (p) => {
      if (p.k === 'slant' && qeq(p.a, p.b)) throw no('2つの高さが同じだと、ふつうの円柱になります。「円柱」の型で求めるか、高さをちがう数にしてください');
    },
    base: () => [3, 4, 7],
    lab: () => ['半径', '低い高さ', '高い高さ'],
  },
  {
    kind: {
      k: 'fold',
      name: '紙を折る三角錐',
      group: '切る・折る',
      sub: '正方形の紙から作る',
      form: '1辺 {0} cm の正方形の紙を、\n2つの辺のまん中を使って折ってできる\n三角錐の {a}',
      f: [L('紙の1辺')],
      o: [{ name: '求めるもの', items: [{ v: 'v', t: '体積' }, { v: 's', t: '表面積' }, { v: 'h', t: '底面を変えた高さ' }] }],
      ex: [vals('fold', [6], ['v']), vals('fold', [12], ['h']), vals('fold', [10], ['s'])],
    },
    rd: (g) => ({ k: 'fold', a: g.len(0), w: g.o(0, ['v', 's', 'h']), dec: g.dec }),
    base: () => [6],
    lab: () => ['1辺'],
  },
  {
    kind: {
      k: 'octa',
      name: '正八面体',
      group: '切る・折る',
      sub: '立方体の面のまん中を結ぶ',
      form: '1辺 {0} cm の立方体の、\n6つの面のまん中の点を結んでできる\n正八面体の体積',
      f: [L('立方体の1辺')],
      ex: [vals('octa', [6]), vals('octa', [12]), vals('octa', [4])],
    },
    rd: (g) => ({ k: 'octa', a: g.len(0), dec: g.dec }),
    base: () => [6],
    lab: () => ['1辺'],
  },
  /* ---- 逆に求める ---- */
  {
    kind: {
      k: 'back',
      name: '高さ・母線を求める',
      group: '逆に求める',
      sub: '体積や表面積から',
      form: '底面の半径が {0} cm で、\n{a} が\n{1} の {b}\n高さ（円錐の面積からなら母線）は？',
      f: [L('底面の半径'), PI('体積・面積')],
      o: [{ name: '分かっているもの', items: [{ v: 'v', t: '体積' }, { v: 'l', t: '側面積' }, { v: 's', t: '表面積' }] }, { name: '立体', items: [{ v: 'cyl', t: '円柱' }, { v: 'cone', t: '円錐' }] }],
      ex: [vals('back', [3, '45π'], ['v', 'cyl']), vals('back', [6, '96π'], ['v', 'cone']), vals('back', [4, '88π'], ['s', 'cyl']), vals('back', [3, '24π'], ['s', 'cone'])],
      note: '体積は cm³、面積は cm² で考える。π のキーで、45π のように打つ。',
    },
    rd: (g) => ({ k: 'back', r: g.len(0), G: g.qty(1), g: g.o(0, vsl), s: g.o(1, ['cyl', 'cone']), dec: g.dec }),
    ck: (p) => {
      if (p.k !== 'back') return;
      const w = p.g === 'v' ? '体積' : p.g === 's' ? '表面積' : '側面積',
        body = p.s === 'cyl' ? '円柱' : '円錐';
      wantPi(p.G, w, body);
      const S = qmul(sq(p.r), Q(p.g !== 's' ? 0 : p.s === 'cyl' ? 2 : 1));
      if (!less(S, p.G.c)) throw no('表面積が、底面の面積より小さくなっています。表面積を大きくするか、半径を短くしてください');
      if (p.s === 'cone' && p.g !== 'v') {
        const l = qdiv(Q(p.G.c.n * S.d - S.n * p.G.c.d, p.G.c.d * S.d), p.r);
        if (!less(p.r, l)) throw no(`この数だと、母線が底面の半径より短くなって、円錐ができません。${w}を大きくするか、半径を短くしてください`);
      }
    },
    base: (o) => [3, o[0] === 'v' ? (o[1] === 'cyl' ? 45 : 12) : o[0] === 'l' ? (o[1] === 'cyl' ? 30 : 15) : o[1] === 'cyl' ? 48 : 24],
    lab: () => ['半径', ''],
  },
  {
    kind: {
      k: 'backr',
      name: '半径を求める',
      group: '逆に求める',
      sub: '体積や面積から半径',
      form: '{a} が {0} で、\n高さ（円錐の側面積は母線）が\n{1} cm のとき、半径は？',
      f: [PI('体積・面積'), L('高さ（母線）')],
      o: [{ name: '分かっているもの', items: [{ v: 'cyl', t: '円柱の体積' }, { v: 'cone', t: '円錐の体積' }, { v: 'ball', t: '球の体積' }, { v: 'balls', t: '球の表面積' }, { v: 'cyll', t: '円柱の側面積' }, { v: 'conel', t: '円錐の側面積' }] }],
      ex: [vals('backr', ['45π', 5], ['cyl']), vals('backr', ['36π', ''], ['ball']), vals('backr', ['12π', 4], ['cone']), vals('backr', ['64π', ''], ['balls']), vals('backr', ['60π', 10], ['cyll'])],
      note: '球のときは、高さは空のままでよい。π のキーで、45π のように打つ。',
    },
    rd: (g) => {
      const s = g.o(0, ['cyl', 'cone', 'ball', 'balls', 'cyll', 'conel'] as const);
      return { k: 'backr', s, G: g.qty(0), h: s === 'ball' || s === 'balls' ? null : g.len(1), dec: g.dec };
    },
    ck: (p) => {
      if (p.k !== 'backr') return;
      wantPi(p.G, p.s === 'cyl' || p.s === 'cone' || p.s === 'ball' ? '体積' : '面積', p.s === 'cyl' || p.s === 'cyll' ? '円柱' : p.s === 'cone' || p.s === 'conel' ? '円錐' : '球');
      const { pow, v, r } = radiusOf(p.s, p.G, p.h);
      const R = Q(Math.round(r * 100), 100);
      const back = pow === 1 ? R : pow === 2 ? sq(R) : qmul(sq(R), R);
      if (R.n <= 0 || !qeq(back, v)) throw no(`この数だと、半径がきれいな数になりません。${EXR[p.s]}`);
      if (p.s === 'conel' && !less(R, p.h!)) throw no('この数だと、母線が底面の半径より短くなって、円錐ができません。母線を長くしてください');
    },
    base: (o) => ({ cyl: [45, 5], cone: [12, 4], ball: [36, null], balls: [36, null], cyll: [30, 5], conel: [15, 5] })[o[0] as BackR] ?? [45, 5],
    lab: (o) => ['', o[0] === 'conel' ? '母線' : '高さ'],
  },
  {
    kind: {
      k: 'backp',
      name: '角柱・角錐の高さ',
      group: '逆に求める',
      sub: '体積と底面から高さ',
      form: '底面の {a} が\n{0} で、体積が {1} cm³ の\n{b} の高さは？',
      f: [L('底面積・1辺', 'm'), L('体積', 'm')],
      o: [{ name: '底面で分かっているもの', items: [{ v: 'area', t: '面積' }, { v: 'side', t: '1辺（正方形）' }] }, { name: '立体', items: [{ v: 'pri', t: '柱' }, { v: 'pyr', t: '錐' }] }],
      ex: [vals('backp', [12, 60], ['area', 'pri']), vals('backp', [6, 48], ['side', 'pyr']), vals('backp', [20, 40], ['area', 'pyr']), vals('backp', [5, 200], ['side', 'pri'])],
      note: '面積は cm²、1辺は cm で考える。',
    },
    rd: (g) => ({ k: 'backp', g: g.o(0, ['area', 'side']) === 'area' ? 'S' : 'sq', s: g.o(1, ['pri', 'pyr']), a: g.len(0), V: noPi(g.qty(1), '体積'), dec: g.dec }),
    base: (o) => (o[0] === 'area' ? [12, o[1] === 'pri' ? 60 : 24] : [6, o[1] === 'pri' ? 216 : 72]),
    lab: (o) => [o[0] === 'area' ? '底面積' : '1辺', ''],
  },
  /* ---- 水 ---- */
  {
    kind: {
      k: 'water',
      name: '水の深さ',
      group: '水の問題',
      sub: '容器に入れた水の深さ',
      form: '{a} の容器に、\n水が {2} cm³ 入っている。\n底面は、横（半径） {0} cm、\nおく行き {1} cm\n水の深さは？',
      f: [L('横（半径）'), L('おく行き'), PI('水の体積')],
      o: [{ name: '容器の形', items: [{ v: 'box', t: '直方体' }, { v: 'cyl', t: '円柱' }] }],
      ex: [vals('water', [10, 8, 400], ['box']), vals('water', [5, '', '150π'], ['cyl']), vals('water', [12, 10, 900], ['box'])],
      note: '円柱のときは、横のらんに半径を入れる。水の体積には π をつける。',
    },
    rd: (g) => {
      const s = g.o(0, ['box', 'cyl']);
      return { k: 'water', s, a: g.len(0), b: s === 'box' ? g.len(1) : null, V: g.qty(2), dec: g.dec };
    },
    ck: (p) => {
      if (p.k !== 'water') return;
      if (p.s === 'cyl') wantPi(p.V, '水の体積', '円柱の容器');
      else noPi(p.V, '水の体積');
    },
    base: (o) => (o[0] === 'box' ? [10, 8, 400] : [5, null, 150]),
    lab: (o) => (o[0] === 'box' ? ['横', 'おく行き', '水の体積'] : ['半径', '', '水の体積']),
  },
  {
    kind: {
      k: 'tilt',
      name: 'かたむけた容器の水',
      group: '水の問題',
      sub: '残った水の体積・深さ',
      form: '横 {0} cm、おく行き {1} cm\n高さ {2} cm の直方体の容器\nいっぱいの水を、かたむけてこぼす。\n水面が {a}\n残りの高さ {3} cm\n{b} は？',
      f: [L('横'), L('おく行き'), L('高さ'), L('残りの高さ')],
      o: [
        { name: 'かたむけ方', items: [{ v: 'wedge', t: '底の辺に着くまで' }, { v: 'trap', t: 'とちゅうの高さまで' }, { v: 'tetra', t: '3つの頂点を通るまで' }] },
        { name: '求めるもの', items: [{ v: 'v', t: '残った水の体積' }, { v: 'd', t: 'もどしたときの深さ' }] },
      ],
      ex: [vals('tilt', [10, 6, 8, ''], ['wedge', 'v']), vals('tilt', [10, 6, 8, 4], ['trap', 'd']), vals('tilt', [9, 6, 8, ''], ['tetra', 'v'])],
      note: '残りの高さは、「とちゅうの高さまで」のときだけ入れる。',
    },
    rd: (g) => {
      const s = g.o(0, ['wedge', 'trap', 'tetra']);
      return { k: 'tilt', s, a: g.len(0), b: g.len(1), h: g.len(2), x: s === 'trap' ? g.len(3) : null, w: g.o(1, ['v', 'd']), dec: g.dec };
    },
    ck: (p) => {
      if (p.k === 'tilt' && p.x && !less(p.x, p.h)) throw no('残りの高さは、容器の高さより短くしてください');
    },
    base: (o) => [10, 6, 8, o[0] === 'trap' ? 4 : null],
  },
  {
    kind: {
      k: 'pour',
      name: '水をうつす',
      group: '水の問題',
      sub: '別の容器に入れた深さ',
      form: '半径 {0} cm、深さ {1} cm の\n{a} いっぱいの水を、\n底面の半径（1辺）が {2} cm の\n{b} の容器にうつす。\n深さは？',
      f: [L('はじめの容器の半径'), L('はじめの容器の深さ'), L('うつす容器の半径（1辺）')],
      o: [
        { name: 'はじめの容器', items: [{ v: 'cone', t: '円錐' }, { v: 'cyl', t: '円柱' }, { v: 'half', t: '半球' }] },
        { name: 'うつす容器', items: [{ v: 'cyl', t: '円柱' }, { v: 'cube', t: '正四角柱' }] },
      ],
      ex: [vals('pour', [6, 9, 3], ['cone', 'cyl']), vals('pour', [3, '', 3], ['half', 'cyl']), vals('pour', [4, 9, 6], ['cyl', 'cyl']), vals('pour', [5, 12, 10], ['cone', 'cube'])],
      note: '半球のときは、深さは空のままでよい（半径と同じになる）。',
    },
    rd: (g) => {
      const s = g.o(0, ['cone', 'cyl', 'half']);
      return { k: 'pour', f: s, r: g.len(0), h: s === 'half' ? null : g.len(1), t: g.o(1, ['cyl', 'cube']), R: g.len(2), dec: g.dec };
    },
    base: (o) => [4, o[0] === 'half' ? null : 6, 4],
    lab: (o) => ['半径', '深さ', o[1] === 'cube' ? '1辺' : '半径'],
  },
  {
    kind: {
      k: 'sink',
      name: '球をしずめる',
      group: '水の問題',
      sub: '水面が何 cm 上がるか',
      form: '底面の半径 {0} cm の円柱の\n容器に、水が入っている。\n半径 {1} cm の鉄の球を\n{2} 個しずめると、\n水面は何 cm 上がる？',
      f: [L('容器の半径'), L('球の半径'), { name: '球の数', ops: '', size: 's' }],
      ex: [vals('sink', [6, 3, 1]), vals('sink', [6, 3, 2]), vals('sink', [8, 6, 1])],
      note: '水はあふれず、球はぜんぶ水にかくれるとして考える。',
    },
    rd: (g) => ({ k: 'sink', R: g.len(0), r: g.len(1), n: g.int(2, 1, 20), dec: g.dec }),
    ck: (p) => {
      if (p.k === 'sink' && !lessEq(p.r, p.R)) throw no('球が容器に入りません。球の半径を、容器の半径までにしてください');
    },
    base: () => [6, 3, 1],
    lab: () => ['半径', '半径', ''],
  },
  {
    kind: {
      k: 'fill',
      name: '球の入った容器',
      group: '水の問題',
      sub: '水を入れたあとの水面',
      form: '底面の半径 {0} cm の円柱の\n容器に、半径 {1} cm の球が\n入っている。水を {2} cm³\n入れると、水面の高さは？',
      f: [L('容器の半径'), L('球の半径'), PI('水の体積')],
      ex: [vals('fill', [6, 3, '252π']), vals('fill', [4, 3, '108π']), vals('fill', [5, 3, '214π'])],
      note: '水の体積には π をつける（例：252π）。',
    },
    rd: (g) => ({ k: 'fill', R: g.len(0), r: g.len(1), V: g.qty(2), dec: g.dec }),
    ck: (p) => {
      if (p.k !== 'fill') return;
      if (!lessEq(p.r, p.R)) throw no('球が容器に入りません。球の半径を、容器の半径までにしてください');
      wantPi(p.V, '水の体積', '円柱の容器');
      const x = (qnum(p.V.c) + (4 / 3) * qnum(p.r) ** 3) / qnum(p.R) ** 2;
      if (x < 2 * qnum(p.r) - 1e-9) throw no('この水の量だと、球が水の上に出てしまいます。水をふやしてください');
    },
    base: () => [6, 3, 252],
    lab: () => ['半径', '半径', ''],
  },
  /* ---- 転がす ---- */
  {
    kind: {
      k: 'roll',
      name: '円錐を転がす',
      group: '転がす・合わせる',
      sub: '何回転でもどるか・紙コップ',
      form: '{a} を、台の上で転がす。\n側面のななめの長さ {0} cm\n底面（コップは口）の半径 {1} cm\n紙コップの底の半径 {2} cm\nもとの場所にもどるまでに、\n何回転する？',
      f: [L('側面のななめの長さ'), L('底面（口）の半径'), L('紙コップの底の半径')],
      o: [{ name: '転がすもの', items: [{ v: 'cone', t: '円錐' }, { v: 'cup', t: '紙コップ' }] }],
      ex: [vals('roll', [12, 3, ''], ['cone']), vals('roll', [9, 4, 1], ['cup']), vals('roll', [15, 6, ''], ['cone'])],
      note: '円錐のときは、側面のななめの長さが母線。紙コップの底の半径は、空のままでよい。',
    },
    rd: (g) => {
      const s = g.o(0, ['cone', 'cup']);
      return { k: 'roll', s, l: g.len(0), r: g.len(1), r2: s === 'cup' ? g.len(2) : null, w: 'n', dec: g.dec };
    },
    ck: (p) => {
      if (p.k !== 'roll') return;
      if (p.r2) {
        if (!less(p.r2, p.r)) throw no('紙コップの口の半径は、底の半径より長くしてください');
        if (qnum(p.r) - qnum(p.r2) >= qnum(p.l)) throw no('この長さでは、紙コップの形ができません。側面のななめの長さを、もっと長くしてください');
      } else ckCone(p.r, null, p.l, { r: '底面の円の半径', h: '高さ', l: '側面のななめの長さ（母線）' });
    },
    base: (o) => (o[0] === 'cup' ? [9, 4, 1] : [12, 3, null]),
    lab: (o) => (o[0] === 'cup' ? ['ななめ', '口の半径', '底の半径'] : ['母線', '半径', '']),
  },
  {
    kind: {
      k: 'roll2',
      name: '回転の数から母線',
      group: '転がす・合わせる',
      sub: '転がした円錐の母線',
      form: '底面の半径 {0} cm の円錐を、\n頂点を中心にして台の上で転がすと、\nちょうど {1} 回転してもどった。\n母線の長さは？',
      f: [L('底面の半径'), L('回転の数')],
      ex: [vals('roll2', [3, 4]), vals('roll2', [4, 2.5]), vals('roll2', [2, 6])],
    },
    rd: (g) => ({ k: 'roll', s: 'cone', r: g.len(0), l: g.len(1), r2: null, w: 'l', dec: g.dec }),
    ck: (p) => {
      if (p.k === 'roll' && !less(Q(1), p.l)) throw no('母線は底面の半径より長いので、回転の数は 1 より大きくなります。回転の数を大きくしてください');
    },
    base: () => [3, 4],
    lab: () => ['半径', '回転の数'],
  },
  {
    kind: {
      k: 'join',
      name: '2つの円錐の側面',
      group: '転がす・合わせる',
      sub: '展開図を合わせると円',
      form: '母線の長さが同じ2つの円錐。\n底面の半径は {0} cm と {1} cm\n側面を合わせると、\nちょうど1つの円になる。\n{a} は？',
      f: [L('左の円錐の半径'), L('右の円錐の半径')],
      o: [{ name: '求めるもの', items: [{ v: 'l', t: '母線の長さ' }, { v: 'a', t: '左の側面の中心角' }] }],
      ex: [vals('join', [3, 2], ['l']), vals('join', [3, 6], ['a']), vals('join', [5, 7], ['l'])],
    },
    rd: (g) => ({ k: 'join', r1: g.len(0), r2: g.len(1), w: g.o(0, ['l', 'a']), dec: g.dec }),
    base: () => [3, 2],
    lab: () => ['半径', '半径'],
  },
];
/** 半径がきれいにならなかったときに出す、うまくいく例 */
const EXR: Record<BackR, string> = {
  cyl: '体積 45π・高さ 5 のような数にしてください',
  cone: '体積 12π・高さ 4 のような数にしてください',
  ball: '体積 36π や 288π のような数にしてください',
  balls: '表面積 36π や 100π のような数にしてください',
  cyll: '側面積 60π・高さ 10 のような数にしてください',
  conel: '側面積 15π・母線 5 のような数にしてください',
};

/* ---- 読む ---- */

const BY = new Map(DEFS.map((d) => [d.kind.k, d]));
const isDec = (v: Vals): boolean => v.f.some((a) => a.some((n) => n.t === 'c' && n.v === '.'));
function real(d: Def, v: Vals): Rd {
  const name = (i: number): string => d.kind.f[i].name;
  const num = (i: number, o: { max: number }): Rat => {
    const x = rNum(v.f[i], name(i), { pos: true, noFrac: true, max: o.max });
    if (100 % x.d !== 0) throw no(`${name(i)}は、小数第2位までの数にしてください`);
    return x;
  };
  const len = (i: number): Rat => num(i, { max: d.kind.f[i].size === 'm' ? 100000 : 1000 });
  return {
    dec: isDec(v),
    len,
    opt: (i) => (v.f[i].length ? len(i) : null),
    int: (i, min, max) => rNum(v.f[i], name(i), { int: true, min, max }).n,
    deg: (i) => {
      const x = num(i, { max: 1000 });
      if (qnum(x) >= 360) throw no(`${name(i)}は、360 より小さい数にしてください`);
      return x;
    },
    qty: (i) => readQty(v.f[i], name(i)),
    o: (i, ok) => rOpt(v, i, ok),
  };
}
export function readP(v: Vals): P {
  const d = BY.get(v.k);
  if (!d) throw no('問題の型を確認してください');
  const p = d.rd(real(d, v));
  d.ck?.(p);
  return p;
}

/* ---- 打っているあいだの図 ---- */

/** 見本の数につける、ほかと重ならない小さな端数。計算したあとの数からも、どの欄の数かを見つけられる */
const TAIL = [101, 103, 107, 109, 113, 127];
/** 決まった数だけを、文字の名前に置きかえて書く */
class Names extends Fm {
  constructor(dec: boolean, map: ReadonlyMap<string, string>) {
    super(dec);
    const n0 = this.n,
      u0 = this.u,
      hit = (v: unknown): string | undefined => (typeof v === 'object' && v !== null && 'n' in v ? map.get(`${(v as Rat).n}/${(v as Rat).d}`) : 'c' in (v as Qt) ? hit((v as Qt).c) : undefined);
    this.n = (v) => (typeof v === 'number' ? undefined : hit(v)) ?? n0(v);
    this.u = (a, u) => hit(a) ?? u0(a, u);
  }
}
/** 解き方の、はじめの図だけをもらう（start がよばれた所で止める） */
class Head {
  readonly fig: Scene | undefined;
  readonly goal: string;
  constructor(fig: Scene | undefined, goal: string) {
    this.fig = fig;
    this.goal = goal;
  }
}
export function headOf(p: P, f: Fm): Head {
  const stop = {
    start: (_: unknown, o: { fig?: Scene; goal?: string }): never => {
      throw new Head(o.fig, o.goal ?? '');
    },
  } as unknown as Builder;
  try {
    solveOf(stop, p, f);
  } catch (e) {
    if (e instanceof Head) return e;
    throw e;
  }
  return new Head(undefined, '');
}
function preview(d: Def, v: Vals): Scene | null {
  /* いる数がそろっていれば、解き方のはじめの図と同じ図にする（空のままでよい欄の名前は、もう出さない） */
  try {
    const p = readP(v);
    return headOf(p, new Fm(p.dec)).fig ?? null;
  } catch (e) {
    if (v.f.every((a) => a.length)) throw e;
  }
  const base = d.base(v.o),
    lab = d.lab?.(v.o) ?? d.kind.f.map((x) => x.name);
  const typed = real(d, v),
    names = new Map<string, string>();
  /* 打った長さに合わせて、見本の長さも大きくしたり小さくしたりする（打つたびに形がつぶれないように） */
  let k = 1;
  for (let i = 0; i < base.length; i++) {
    const b = base[i];
    if (b && v.f[i].length && d.kind.f[i].ops === '.' && !d.kind.f[i].keys) {
      k = qnum(typed.len(i)) / b;
      break;
    }
  }
  let blank = false;
  const sample = (i: number, s: number = k): Rat => {
    blank = true;
    const x = qadd(Q(Math.max(1, Math.round((base[i] ?? 1) * s * 10)), 10), Q(1, TAIL[i]));
    names.set(`${x.n}/${x.d}`, lab[i]);
    return x;
  };
  const has = (i: number): boolean => v.f[i].length > 0;
  const g: Rd = {
    dec: typed.dec,
    len: (i) => (has(i) ? typed.len(i) : sample(i)),
    opt: (i) => (has(i) ? typed.len(i) : base[i] === null || base[i] === undefined ? null : sample(i)),
    int: (i, min, max) => (has(i) ? typed.int(i, min, max) : ((blank = true), base[i] ?? min)),
    deg: (i) => (has(i) ? typed.deg(i) : sample(i, 1)),
    qty: (i, bare) => (has(i) ? typed.qty(i) : qt(sample(i, 1), !bare)),
    o: typed.o,
  };
  const p = d.rd(g);
  if (!blank) d.ck?.(p);
  return headOf(p, new Names(g.dec, names)).fig ?? null;
}
export const KINDS: Kind[] = DEFS.map((d) => ({ ...d.kind, preview: (v) => preview(d, v) }));
