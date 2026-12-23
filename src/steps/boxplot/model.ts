/* 箱ひげ図STEP の問題の形（P）と、打ったものを読む所。画面には依存しない。
 * 解けないもの・答えが決まらないものは、ここで、わけと直し方を書いて断る。 */
import { Q, qadd, qdiv, qeq, qmul, qsub, type Rat } from '../../core/rational.ts';
import { UserError } from '../../core/step.ts';
import { nodesOf, nodesStr, rInt, rList, rNum, rOpt, type Vals } from '../../kit/vals.ts';
import { span } from './figs.ts';
import { candidates, fiveIn, hisCut, type Cand, type HisCut } from './hist.ts';
import { cmpQ, cut, dataOf, extra, meanOf, mean2, NAME5, okDec, one, readData, readFive, readList5, readN, readNum, rCtx, sure, V, X, type Ctx, type Data, type Dir, type Five } from './stat.ts';

type Field = Vals['f'][number];

export interface PRaw { k: 'raw'; D: Data; c: Ctx; to: 'q' | 'iqr' | 'box' }
export interface PPos { k: 'pos'; n: number }
export interface PFive { k: 'five'; f: Five; c: Ctx; to: 'box' | 'iqr' }
export interface PRead { k: 'read'; f: Five; c: Ctx; dir: 'yoko' | 'tate'; to: 'five' | 'iqr'; minor: number; major: number }
export type PartKey = 'le1' | 'ge1' | 'le2' | 'ge2' | 'le3' | 'ge3' | 'box';
export interface PRate { k: 'rate'; n: number; f: Five; c: Ctx; part: PartKey }
export interface PTwo { k: 'two'; c: Ctx; A: Five; B: Five; DA?: Data; DB?: Data; to: 'high' | 'spread' }
export interface PMonths { k: 'months'; c: Ctx; fs: readonly Five[]; to: 'med' | 'iqr' | 'range' | 'chg' }
export type SharePart = 'half' | 'most' | 'some';
/** 3つの箱ひげ図のうち、「v 以上（以下）が、全体の半分以上」などと言えるもの */
export interface PWhich { k: 'which'; c: Ctx; fs: readonly Five[]; v: Rat; dir: Dir; part: SharePart }
export interface PHis { k: 'his'; freq: number[]; from: Rat; step: Rat; to: 'cls' | 'box'; as: 'graph' | 'table'; cut: HisCut; cand: Cand[] }
export interface PMatch { k: 'match'; freqs: number[][]; from: Rat; step: Rat; cuts: HisCut[]; boxes: Five[]; order: number[] }
export interface PLeast { k: 'least'; n: number; f: Five; v: Rat; dir: Dir; c: Ctx }
export interface PJudge { k: 'judge'; n: number; f: Five; v: Rat; m: number; dir: Dir; c: Ctx }
export type What = 'mean' | 'med' | 'range' | 'iqr' | 'exist';
export interface PClaim { k: 'claim'; n: number; f: Five; what: What; v: Rat; c: Ctx }
export type Word = 'whisk' | 'boxhalf' | 'line' | 'dense' | 'up75';
export interface PWord { k: 'word'; n: number; f: Five; st: Word; c: Ctx }
export type Concl = 'tend' | 'all' | 'mean' | 'max' | 'spread' | 'cause';
export interface PConcl { k: 'concl'; A: Five; B: Five; c: Ctx; st: Concl }
/** 値を1つ加える（old は null）か、1つ直す。at は、変えた値の番号（打った順） */
export interface PAdd { k: 'add' | 'fix'; D: Data; E: Data; c: Ctx; old: Rat | null; neu: Rat; at: number }
export interface PBack { k: 'back'; known: Data; n: number; ix: number; k2: number; t: Rat; c: Ctx; sol: { kind: 'one' | 'le' | 'ge' | 'any'; v: Rat } }
export interface Unknown { v: string; r: number; kind: 'same' | 'pair' | 'free'; k?: number; other?: Rat; x: Rat; lo?: Rat; hi?: Rat }
export interface PGap { k: 'gap'; n: number; f: Five; S: Rat[]; un: Unknown[]; c: Ctx }
export type P = PRaw | PPos | PFive | PRead | PRate | PTwo | PMonths | PWhich | PHis | PMatch | PLeast | PJudge | PClaim | PWord | PConcl | PAdd | PBack | PGap;

/* ---- 小さな道具 ---- */

const need = (ok: boolean, msg: string): void => {
  if (!ok) throw new UserError(msg);
};
/** 5つの値が、小さい目もりにぴったりのるように、目もりのきざみを決める */
export function tickOf(f: Five, major: number, room: number): number | null {
  for (const d of [1, 2, 5, 10, 20]) {
    const m = major / d;
    if (f.every((q) => Math.abs(V(q) / m - Math.round(V(q) / m)) < 1e-6)) return (V(f[4]) - V(f[0])) / m <= room ? m : null;
  }
  return null;
}
/** 5つの値がぜんぶちがうこと（人数や「わからない」を考える問題で、同じ値が続くと、特別な場合ばかりになる） */
function apart(f: Five): Five {
  for (let i = 0; i < 4; i++) need(!qeq(f[i], f[i + 1]), `この型では、${NAME5[i]}と${NAME5[i + 1]}を、ちがう数にしてください`);
  return f;
}
const readMany = (a: Field): number => readN(a, '人数（個数）', 10, 200);

function readFreq(a: Field, name: string): number[] {
  const q = rList(a, name, { int: true, min: 0, max: 99, minLen: 3, maxLen: 8 }).map(V);
  const n = q.reduce((s, x) => s + x, 0);
  need(n >= 5, `${name}の合計が ${n} です。四分位数を考えられるように、合計を 5 以上にしてください`);
  need(n <= 200, `${name}の合計が ${n} です。合計を 200 以下にしてください`);
  return q;
}
const readFrom = (a: Field): Rat => okDec(rNum(a, 'はじめの数', { min: -999, max: 9999, noFrac: true }), 'はじめの数');
const readStep = (a: Field): Rat => okDec(rNum(a, '階級の幅', { pos: true, max: 1000, noFrac: true }), '階級の幅');

const isX = (s: string): boolean => /^[a-z]$/.test(s);
/** 「,」で区切った、数と文字のならび */
function tokens(a: Field, name: string): string[] {
  const t = nodesStr(a).split(',').map((s) => s.trim());
  need(t.length > 1 || t[0] !== '', `${name}を入れてください`);
  need(t.every((s) => s !== ''), `${name}の「,」と「,」の間に、数か文字を入れてください`);
  return t;
}
const numOf = (s: string, name: string): Rat => okDec(rNum(nodesOf(s), name, { min: -9999, max: 9999, noFrac: true }), name);

/* ---- 読む ---- */

function readBack(v: Vals): PBack {
  const ts = tokens(v.f[0], 'データ'),
    c = rCtx(v, 0),
    k = Number(rOpt(v, 1, ['q1', 'q2', 'q3']).slice(1));
  const xs = ts.filter((s) => s === 'x').length;
  need(!ts.some((s) => isX(s) && s !== 'x'), 'わからない値は、文字 x で書いてください');
  need(xs === 1, xs ? `x が ${xs}個あります。わからない値は 1つだけにしてください` : 'わからない値が 1つもありません。わからない所に x を入れてください');
  need(ts.length >= 6 && ts.length <= 25, `データは、x もふくめて 6個から 25個までにしてください（いまは ${ts.length}個）`);
  const ix = ts.indexOf('x'),
    known = dataOf(ts.filter((s) => s !== 'x').map((s) => numOf(s, 'データ'))),
    n = ts.length,
    t = readNum(v.f[1], NAME5[k]),
    pos = cut(n).pos[k];
  /* x が左はし・右はしにあるときの四分位数。この間しか動けない */
  const K = known.s,
    A = K[pos.a - 2],
    Z = K[one(pos) ? pos.a - 1 : pos.a],
    O = K[pos.a - 1],
    lo = one(pos) ? A : mean2(A, O),
    hi = one(pos) ? Z : mean2(O, Z);
  need(cmpQ(t, lo) >= 0 && cmpQ(t, hi) <= 0, `x にどんな数を入れても、${NAME5[k]}は ${X(lo)} 以上 ${X(hi)} 以下にしかなりません。${NAME5[k]}の値を見直してください`);
  const sol: PBack['sol'] = qeq(lo, hi) ? { kind: 'any', v: K[0] } : qeq(t, lo) ? { kind: 'le', v: A } : qeq(t, hi) ? { kind: 'ge', v: Z } : { kind: 'one', v: one(pos) ? t : qsub(qmul(t, Q(2)), O) };
  return { k: 'back', known, n, ix, k2: k, t, c, sol };
}

function readGap(v: Vals): PGap {
  const ts = tokens(v.f[0], 'データ'),
    f = readList5(v.f[1], '5つの値'),
    c = rCtx(v, 0),
    n = ts.length,
    C = cut(n).pos;
  need(n >= 6 && n <= 25, `データは、文字もふくめて 6個から 25個までにしてください（いまは ${n}個）`);
  const vs = ts.filter(isX);
  need(vs.length > 0, 'わからない値が 1つもありません。わからない所に x や y を入れてください');
  need(vs.length <= 3, 'わからない値は、3つまでにしてください');
  need(new Set(vs).size === vs.length, '同じ文字が 2回出てきます。わからない値には、x、y、z と、ちがう文字を使ってください');
  const S: (Rat | null)[] = ts.map((s) => (isX(s) ? null : numOf(s, 'データ')));
  const know = S.filter((q): q is Rat => !!q);
  for (let i = 1; i < know.length; i++) need(cmpQ(know[i - 1], know[i]) <= 0, `データを、小さい順にならべて入れてください（${X(know[i - 1])} のあとに ${X(know[i])} があります）`);
  const un: Unknown[] = [];
  for (let k = 0; k < 5; k++) {
    const p = C[k],
      a = S[p.a - 1],
      b = S[p.b - 1],
      wrong = `${NAME5[k]}が、データと合いません`;
    if (one(p)) {
      if (a) need(qeq(a, f[k]), `${wrong}。データでは ${X(a)} です`);
      else {
        S[p.a - 1] = f[k];
        un.push({ v: ts[p.a - 1], r: p.a, kind: 'same', k, x: f[k] });
      }
    } else if (a && b) need(qeq(mean2(a, b), f[k]), `${wrong}。データでは ${X(mean2(a, b))} です`);
    else {
      need(!!a || !!b, `${NAME5[k]}を決める 2つの値が、どちらもわかりません。1つに決まらないので、どちらかを数にしてください`);
      const other = (a ?? b)!,
        r = a ? p.b : p.a,
        x = qsub(qmul(f[k], Q(2)), other);
      S[r - 1] = x;
      un.push({ v: ts[r - 1], r, kind: 'pair', k, other, x });
    }
  }
  const full = (S.filter((q): q is Rat => !!q)).every((q, i, a) => i === 0 || cmpQ(a[i - 1], q) <= 0);
  need(full, `わからない値を求めると ${un.map((u) => `${u.v}＝${X(u.x)}`).join('、')} になり、小さい順になりません。5つの値を見直してください`);
  ts.forEach((s, i) => {
    if (S[i] || !isX(s)) return;
    let a = i,
      b = i;
    while (!S[a] || (ts[a] !== s && isX(ts[a]) && un.some((u) => u.v === ts[a] && u.kind === 'free'))) a--;
    while (!S[b]) b++;
    un.push({ v: s, r: i + 1, kind: 'free', x: S[a]!, lo: S[a]!, hi: S[b]! });
    S[i] = S[a];
  });
  un.sort((a, b) => (a.kind === 'free' ? 1 : 0) - (b.kind === 'free' ? 1 : 0) || a.r - b.r);
  return { k: 'gap', n, f, S: S as Rat[], un, c };
}

export function read(v: Vals): P {
  switch (v.k) {
    case 'raw':
      return { k: 'raw', D: notFlat(readData(v.f[0], 'データ')), c: rCtx(v, 0), to: rOpt(v, 1, ['q', 'iqr', 'box']) };
    case 'pos':
      return { k: 'pos', n: readN(v.f[0], '個数', 5, 200) };
    case 'five':
      return { k: 'five', f: readFive(v), c: rCtx(v, 0), to: rOpt(v, 1, ['box', 'iqr']) };
    case 'read': {
      const f = readFive(v),
        dir = rOpt(v, 1, ['yoko', 'tate']),
        major = span(f.map(V), dir === 'tate' ? 6 : 7).st,
        minor = tickOf(f, major, 60);
      if (minor === null) throw new UserError('細かすぎて、目もりから読み取れない値があります。目もりにぴったり合う、きりのよい数にしてください');
      return { k: 'read', f, c: rCtx(v, 0), dir, to: rOpt(v, 2, ['five', 'iqr']), minor, major };
    }
    case 'rate':
      return { k: 'rate', n: readMany(v.f[0]), f: apart(readFive(v, 1)), c: rCtx(v, 0), part: rOpt(v, 1, ['le1', 'ge1', 'le2', 'ge2', 'le3', 'ge3', 'box']) };
    case 'two': {
      const DA = notFlat(readData(v.f[0], '1つめのデータ', 5, 20)),
        DB = notFlat(readData(v.f[1], '2つめのデータ', 5, 20));
      return { k: 'two', DA, DB, A: DA.five, B: DB.five, c: rCtx(v, 0), to: rOpt(v, 1, ['high', 'spread']) };
    }
    case 'cmp':
      return { k: 'two', A: readList5(v.f[0], '1つめの図'), B: readList5(v.f[1], '2つめの図'), c: rCtx(v, 0), to: rOpt(v, 1, ['high', 'spread']) };
    case 'months':
      return { k: 'months', fs: ['4月', '5月', '6月'].map((n, i) => readList5(v.f[i], n)), c: rCtx(v, 0), to: rOpt(v, 1, ['med', 'iqr', 'range', 'chg']) };
    case 'which': {
      const fs = ['A', 'B', 'C'].map((n, i) => readList5(v.f[i], n)),
        q = readNum(v.f[3], '基準の値'),
        lo = fs.map((f) => f[0]).reduce((a, x) => (cmpQ(x, a) < 0 ? x : a)),
        hi = fs.map((f) => f[4]).reduce((a, x) => (cmpQ(x, a) > 0 ? x : a));
      need(cmpQ(q, lo) >= 0 && cmpQ(q, hi) <= 0, `基準の値が、3つの図の外にあります。${X(lo)} から ${X(hi)} までの数にしてください`);
      return { k: 'which', c: rCtx(v, 0), fs, v: q, dir: rOpt(v, 1, ['ge', 'le']), part: rOpt(v, 2, ['half', 'most', 'some']) };
    }
    case 'his': {
      const freq = readFreq(v.f[0], '度数'),
        from = readFrom(v.f[1]),
        step = readStep(v.f[2]),
        to = rOpt(v, 1, ['cls', 'box']),
        c = hisCut(freq),
        cand = to === 'box' ? candidates(freq, from, step, c) : [];
      if (to === 'box' && cand.length < 3) throw new UserError('データが集まりすぎていて、ちがいのわかる箱ひげ図の候補が作れません。「四分位数が入る階級」をえらぶか、度数を変えてください');
      return { k: 'his', freq, from, step, as: rOpt(v, 0, ['graph', 'table']), to, cut: c, cand };
    }
    case 'match': {
      const names = ['ア', 'イ', 'ウ'],
        freqs = names.map((n, i) => readFreq(v.f[i], `${n}の度数`)),
        from = readFrom(v.f[3]),
        step = readStep(v.f[4]);
      need(new Set(freqs.map((f) => f.length)).size === 1, 'ア・イ・ウの階級の数を、同じにしてください');
      const cuts = freqs.map(hisCut),
        boxes = freqs.map((f) => fiveIn(f, from, step));
      cuts.forEach((c, i) =>
        boxes.forEach((b, j) => {
          if (i !== j && c.fits(b, from, step)) throw new UserError(`${names[i]}と${names[j]}の形がにていて、箱ひげ図が 1つに決まりません。山の場所がちがう度数にしてください`);
        }),
      );
      /* ①②③ のならび順は、度数から決める（開き直しても同じ） */
      const seed = freqs.flat().reduce((s, f, i) => s + f * (i + 1), 0),
        orders = [[1, 2, 0], [2, 0, 1], [1, 0, 2], [2, 1, 0], [0, 2, 1]];
      return { k: 'match', freqs, from, step, cuts, boxes, order: orders[seed % orders.length] };
    }
    case 'least':
    case 'judge': {
      const n = readMany(v.f[0]),
        f = apart(readFive(v, 1)),
        q = readNum(v.f[6], '基準の値'),
        dir = rOpt(v, 1, ['ge', 'le']),
        c = rCtx(v, 0),
        other: Dir = dir === 'ge' ? 'le' : 'ge';
      need(cmpQ(q, f[0]) >= 0 && cmpQ(q, f[4]) <= 0, `基準の値は、最小値 ${X(f[0])} から最大値 ${X(f[4])} までの数にしてください`);
      const m = v.k === 'judge' ? rInt(v.f[7], '文の中の数', { min: 1, max: n }) : 0,
        least = sure(n, f, q, dir).k,
        most = n - sure(n, f, q, other, true).k;
      /* 答えが変わってしまうときだけ断る（ほかの数なら、1人ちがっても「正しい・正しくない」は同じ） */
      if ((extra(n, f, q, dir) && (v.k === 'least' || m === least + 1)) || (v.k === 'judge' && m === most && extra(n, f, q, other, true)))
        throw new UserError(`${X(q)} では、四分位数を求める 2つの値の組み合わせまで考えないと、答えが決まりません。${v.k === 'judge' ? '文の中の数を 1つ変えるか、' : ''}基準の値を、四分位数（${f.slice(1, 4).map(X).join('、')}）のどれかにしてください`);
      if (v.k === 'least') return { k: 'least', n, f, v: q, dir, c };
      return { k: 'judge', n, f, v: q, m, dir, c };
    }
    case 'claim':
      return { k: 'claim', n: readMany(v.f[0]), f: apart(readFive(v, 1)), what: rOpt(v, 1, ['mean', 'med', 'range', 'iqr', 'exist']), v: readNum(v.f[6], '文の中の値'), c: rCtx(v, 0) };
    case 'word': {
      const f = apart(readFive(v, 1)),
        st = rOpt(v, 1, ['whisk', 'boxhalf', 'line', 'dense', 'up75']);
      if (st === 'whisk') need(!qeq(qsub(f[1], f[0]), qsub(f[4], f[3])), '左右のひげの長さが同じです。ひげの長さがちがう値にしてください');
      if (st === 'dense') need(!qeq(qsub(f[2], f[1]), qsub(f[3], f[2])), '箱の左がわと右がわの長さが同じです。長さがちがう値にしてください');
      return { k: 'word', n: readMany(v.f[0]), f, st, c: rCtx(v, 0) };
    }
    case 'concl':
      return { k: 'concl', A: readList5(v.f[0], '1つめの図'), B: readList5(v.f[1], '2つめの図'), c: rCtx(v, 0), st: rOpt(v, 1, ['tend', 'all', 'mean', 'max', 'spread', 'cause']) };
    case 'add': {
      const D = notFlat(readData(v.f[0], 'データ', 5, 25)),
        x = readNum(v.f[1], '加える値');
      return { k: 'add', D, E: dataOf([...D.v, x]), c: rCtx(v, 0), old: null, neu: x, at: D.n };
    }
    case 'fix': {
      const D = notFlat(readData(v.f[0], 'データ', 5, 25)),
        a = readNum(v.f[1], 'まちがっていた値'),
        x = readNum(v.f[2], '正しい値'),
        i = D.v.findIndex((q) => qeq(q, a));
      need(i >= 0, `データの中に ${X(a)} がありません。データにある値を入れてください`);
      need(!qeq(a, x), '直す前と後の値が同じです。ちがう値を入れてください');
      const w = [...D.v];
      w[i] = x;
      return { k: 'fix', D, E: notFlat(dataOf(w)), c: rCtx(v, 0), old: a, neu: x, at: i };
    }
    case 'back':
      return readBack(v);
    case 'gap':
      return readGap(v);
  }
  throw new UserError('この問題の形は読めません');
}
function notFlat(D: Data): Data {
  need(!qeq(D.s[0], D.s[D.n - 1]), 'データがぜんぶ同じ値です。散らばりを調べられるように、ちがう値も入れてください');
  return D;
}

/** 平均値がとりうる範囲（人数が決まっているとき） */
export const meanSpan = (n: number, f: Five, lean: (n: number, f: Five, up: boolean) => Rat[]): [Rat, Rat] => [meanOf(lean(n, f, false)), meanOf(lean(n, f, true))];
/** 人数がわからないときの、平均値の範囲（4つの組の、下のはし・上のはしの平均） */
export const meanBand = (f: Five): [Rat, Rat] => [qdiv(qadd(qadd(f[0], f[1]), qadd(f[2], f[3])), Q(4)), qdiv(qadd(qadd(f[1], f[2]), qadd(f[3], f[4])), Q(4))];

/** その文は正しいか。y 正しい、n 正しくない、u この図からはわからない */
export type Verdict = 'y' | 'n' | 'u';
export function judgeOf(p: PJudge): { v: Verdict; least: number; most: number } {
  const least = sure(p.n, p.f, p.v, p.dir).k,
    most = p.n - sure(p.n, p.f, p.v, p.dir === 'ge' ? 'le' : 'ge', true).k;
  return { v: least >= p.m ? 'y' : most < p.m ? 'n' : 'u', least, most };
}
