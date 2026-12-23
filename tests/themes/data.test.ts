/* データの分析：答えを、解き方とは別の方法（JavaScript の数で、はじめから数えなおす）で確かめる。
 *
 * 解き方は分数（Rat）と累積度数を使っている。ここでは、値を100倍した整数にして、1つずつ数えて同じ答えになるかを見る。
 * 途中式も、行ごとに左右を計算して、＝ と ≒ が正しいかを調べる。 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Scene } from '../../src/figure/scene.ts';
import { lineText } from '../../src/kit/line.ts';
import type { KitSolution } from '../../src/kit/theme.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { TOPIC } from '../../src/steps/data/model.ts';
import { runs } from '../../src/steps/data/points.ts';
import { theme } from '../../src/steps/data/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/* ---- 打った値を、ふつうの数で読む ---- */

const num = (s: string): number => Number(s.replace('−', '-'));
/** 100倍の整数。0.1 + 0.2 のような、小数のずれを避ける */
const H = (s: string): number => Math.round(num(s) * 100);
const strs = (v: Vals, i: number = 0): string[] => nodesStr(v.f[i]).split(',');
const list = (v: Vals, i: number = 0): number[] => strs(v, i).map(H);
const ints = (v: Vals, i: number = 0): number[] => strs(v, i).map(num);
const at = (v: Vals, i: number): number => H(nodesStr(v.f[i]));
const n0 = (v: Vals, i: number): number => num(nodesStr(v.f[i]));
const sum = (a: readonly number[]): number => a.reduce((x, y) => x + y, 0);
const sorted = (a: readonly number[]): number[] => [...a].sort((x, y) => x - y);

/** 式の中に入れてある「、」や単位（行の折れ方のため）を、文にもどす（単位の前は、あけてそろえる） */
const bare = (s: string): string =>
  s.replace(/\$([^$]+)\$/g, (_, f: string) => {
    const [, a = '', m, z] = /^(?:"([「『（]+)")?(.*?)((?:'[^']*'|"[^"]*")*)$/.exec(f)!,
      tail = z.replace(/['"\u00a0]/g, '');
    return `${a}$${m}$${/^[^、。，．？！」』）]/.test(tail) ? ' ' : ''}${tail}`;
  })
    /* 名前のとちゅうの、折れない空白も、ふつうの空白にもどす */
    .replace(/\u00a0/g, ' ');
/** 答えの文の $…$ の中の数 */
const numsIn = (s: string): number[] => mathIn(s).map(num);
/** 四捨五入して書いた数が、本当の値と合うか。「およそ・約」がついていなければ、ぴったりのはず */
function close(got: number, want: number, dp: number, exact: boolean, msg: string): void {
  const room = exact ? 1e-9 : 0.5 * 10 ** -dp + 1e-9;
  assert.ok(Math.abs(got - want) <= room, `${msg}：${want} のはずが ${got}`);
}
const places = (s: string): number => (s.split('.')[1] ?? '').length;

/** 「15以上20未満」→ 何番目の階級か（0 から）。幅が合っているかも見る */
function clsIn(s: string, lo: number, w: number): number[] {
  return [...s.matchAll(/([−-]?[\d.]+)以上([−-]?[\d.]+)未満/g)].map((m) => {
    assert.equal(H(m[2]) - H(m[1]), w, `階級の幅がちがう：${m[0]}`);
    return (H(m[1]) - lo) / w;
  });
}
/** 1つずつ箱に入れて数える */
function tally(data: readonly number[], lo: number, w: number): number[] {
  const k = Math.floor((Math.max(...data) - lo) / w) + 1;
  return Array.from({ length: k }, (_, i) => data.filter((x) => x >= lo + w * i && x < lo + w * (i + 1)).length);
}
/** 度数の表を、階級値のデータの列にもどす（表からの平均値・中央値の階級を、数えて確かめるため） */
const spread = (f: readonly number[]): number[] => f.flatMap((n, i) => Array.from({ length: n }, () => i));
const tops = (f: readonly number[]): number[] => f.map((_, i) => i).filter((i) => f[i] === Math.max(...f));
/** 山の数：同じ高さの続きを1つにちぢめて、両どなりより高い所を数える */
function hills(f: readonly number[]): number {
  const g = f.filter((x, i) => i === 0 || x !== f[i - 1]);
  return g.filter((x, i) => x > (g[i - 1] ?? 0) && x > (g[i + 1] ?? 0)).length;
}
const mid = (a: readonly number[]): number => {
  const s = sorted(a),
    h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};
const modes = (a: readonly number[]): number[] => {
  const m = new Map<number, number>();
  for (const x of a) m.set(x, (m.get(x) ?? 0) + 1);
  const top = Math.max(...m.values());
  return top === 1 ? [] : sorted([...m].filter(([, n]) => n === top).map(([x]) => x));
};

/* ---- 型ごとの、答えの確かめ ---- */

type Check = (v: Vals, a: string) => void;
const same = (a: readonly number[], b: readonly number[], msg: string): void => assert.deepEqual([...a], [...b], msg);

const CHECK: Record<string, Check> = {
  tbl(v, a) {
    const f = tally(list(v), at(v, 1), at(v, 2));
    if (v.o[1] === 't') same(numsIn(a), f, a);
    else {
      same(clsIn(a, at(v, 1), at(v, 2)), tops(f), a);
      if (v.o[1] === 'h') assert.equal(num(mathIn(a).at(-1)!), Math.max(...f), a);
    }
  },
  wid(v, a) {
    const d = list(v),
      ws = [at(v, 2), at(v, 3)],
      hs = ws.map((w) => hills(tally(d, at(v, 1), w)));
    /* 山の数が同じなら「幅 10 でも、幅 5 でも、山が 2 つ」、ちがうなら「幅 10 では 山が 1 つ、幅 5 では …」 */
    same(numsIn(a), hs[0] === hs[1] ? [...ws.map((w) => w / 100), hs[0]] : ws.flatMap((w, i) => [w / 100, hs[i]]), a);
  },
  graph(v, a) {
    const kind = TOPIC.find((t) => t.v === v.o[0])!.kind;
    assert.match(a, kind === 'q' ? /^質的データ.*棒グラフ/ : kind === 's' ? /^量的データ.*折れ線グラフ/ : /^量的データ.*ヒストグラム/);
    /* 背番号や丁目は、数字でも「量」ではない */
    if (v.o[0] === 'back' || v.o[0] === 'town') assert.match(a, /^質的/);
  },
  raw(v, a) {
    const d = list(v),
      s = sorted(d);
    const mean = (t: string): void => {
      const m = mathIn(t)[0];
      close(num(m), sum(d) / d.length / 100, places(m), !/およそ|約/.test(t), a);
    };
    const mode = (t: string): void => {
      const m = modes(d);
      if (m.length) same(numsIn(t).map((x) => Math.round(x * 100)), m, a);
      else assert.match(t, /決まらない|なし/);
    };
    const med = (t: string): void => close(numsIn(t)[0], mid(d) / 100, 0, true, a);
    const range = (t: string): void => close(numsIn(t)[0], (s[s.length - 1] - s[0]) / 100, 0, true, a);
    switch (v.o[1]) {
      case 'range':
        return range(a);
      case 'mean':
        return mean(a);
      case 'med':
        return med(a);
      case 'mode':
        return mode(a);
      default: {
        const [r, me, md, mo] = a.split('\n');
        range(r);
        mean(me);
        med(md);
        mode(mo);
      }
    }
  },
  lack(v, a) {
    const x = H(mathIn(a)[0].replace('x=', '')),
      d = strs(v).map((s) => (s === 'x' ? x : H(s)));
    assert.equal(sum(d), at(v, 1) * d.length, `x を入れても、平均値にならない：${a}`);
  },
  read(v, a) {
    const f = ints(v),
      [lo, w, x] = [at(v, 1), at(v, 2), at(v, 3)],
      i = Math.floor((x - lo) / w),
      N = sum(f);
    const lt = sum(f.filter((_, j) => lo + w * (j + 1) <= x)),
      ge = N - lt;
    switch (v.o[1]) {
      case 'cls':
        same(clsIn(a, lo, w), [i], a);
        return assert.equal(num(mathIn(a)[1]), f[i], a);
      case 'mid':
        return close(numsIn(a)[0], (lo + w * i + w / 2) / 100, 0, true, a);
      case 'ge':
        return same(numsIn(a), [ge], a);
      case 'lt':
        return same(numsIn(a), [lt], a);
      default: {
        const m = mathIn(a)[0];
        close(num(m), ((v.o[1] === 'pge' ? ge : lt) / N) * 100, places(m), !/およそ/.test(a), a);
      }
    }
  },
  freq(v, a) {
    const f = ints(v),
      [lo, w] = [at(v, 1), at(v, 2)],
      N = sum(f),
      all = spread(f);
    const upto = f.map((_, i) => all.filter((x) => x <= i).length);
    const rel = (got: string[], want: number[]): void => {
      assert.equal(got.length, want.length, a);
      got.forEach((s, i) => close(num(s), want[i] / N, places(s), false, a));
      /* わり切れるときは、四捨五入していないはず */
      if (want.every((x) => Number.isInteger((x * 1000) / N))) got.forEach((s, i) => close(num(s), want[i] / N, 3, true, a));
    };
    switch (v.o[1]) {
      case 'mode':
        return same(numsIn(a).map((x) => Math.round(x * 1000)), tops(f).map((i) => (lo + w * i + w / 2) * 10), a);
      case 'mean': {
        const m = mathIn(a)[0];
        return close(num(m), sum(all.map((i) => lo + w * i + w / 2)) / N / 100, places(m), !/およそ/.test(a), a);
      }
      case 'med': {
        const h = N % 2 ? [all[(N - 1) / 2]] : [all[N / 2 - 1], all[N / 2]];
        return same(clsIn(a, lo, w), [...new Set(h)], a);
      }
      case 'rel':
        return rel(mathIn(a), f);
      case 'crel':
        return rel(mathIn(a), upto);
      default:
        return same(numsIn(a), upto, a);
    }
  },
  pos(v, a) {
    const f = ints(v),
      all = spread(f),
      n = n0(v, 3),
      k = v.o[2] === 'n' ? n : Math.ceil((n * all.length) / 100 - 1e-9);
    same(clsIn(a, at(v, 1), at(v, 2)), [v.o[1] === 's' ? all[k - 1] : all[all.length - k]], a);
  },
  rel(v, a) {
    const n = n0(v, 0),
      r = n0(v, 1);
    close(numsIn(a)[0], v.o[1] === 'all' ? n * r : n / r, 0, !/およそ/.test(a), a);
  },
  miss(v, a) {
    const x = num(mathIn(a)[0].replace('x=', '')),
      f = strs(v).map((s) => (s === 'x' ? x : num(s))),
      N = sum(f),
      g = nodesStr(v.f[3]);
    if (v.o[1] === 'sum') assert.equal(N, num(g), a);
    else if (v.o[1] === 'rel') close(num(g), x / N, places(g), false, a);
    else close(num(g), sum(f.map((n, i) => n * (at(v, 1) + at(v, 2) * i + at(v, 2) / 2))) / N / 100, 0, true, a);
  },
  two(v, a) {
    const [A, B] = [ints(v, 0), ints(v, 1)],
      [na, nb] = [sum(A), sum(B)];
    const less = (f: number[], i: number): number => sum(f.slice(0, i + 1));
    /* 境目ごとに「それより小さい割合」をくらべる。いつも同じほうが大きければ、分布がずれている */
    const d = A.map((_, i) => less(A, i) * nb - less(B, i) * na);
    const up = d.some((x) => x < 0),
      down = d.some((x) => x > 0);
    if (/2つの分布は同じ/.test(a)) return assert.ok(A.every((x, i) => x * nb === B[i] * na), a);
    /* どの境目で区切っても、割合の差が 0.05 より小さいときだけ「ほとんど同じ」と言ってよい */
    const far = Math.max(...d.map((x) => Math.abs(x / na / nb)));
    if (/ほとんど同じ/.test(a)) return assert.ok(far > 0 && far < 0.05, a);
    assert.ok(far >= 0.05, a);
    if (/言い切れない/.test(a)) return assert.ok(up && down, a);
    const NAME: Record<string, string> = { ab: 'A|B', kumi: '1組|2組', nen: '1年|3年', han: 'A 班|B 班' };
    const [x, y] = NAME[v.o[1]].split('|');
    assert.ok(up !== down, a);
    assert.ok(a.replace(/^(\S+) (?=の)/, '$1').startsWith(`${up ? x : y}のほうが`), a);
  },
  say(v, a) {
    const f = ints(v),
      [lo, w, m] = [at(v, 1), at(v, 2), at(v, 3)],
      i = Math.floor((m - lo) / w),
      N = sum(f);
    /* 平均値の階級にいる人が、どれだけ平均値以上かは分からない。いちばん少ない場合と多い場合を考える */
    const min = sum(f.slice(i + 1)) + (m === lo + w * i ? f[i] : 0),
      max = sum(f.slice(i));
    const verdict = /正しくない/.test(a) ? 'no' : /言い切れない/.test(a) ? 'unknown' : 'yes';
    switch (v.o[1]) {
      case 'near':
        return assert.equal(verdict, tops(f).includes(i) ? 'yes' : 'no', a);
      case 'half':
        return assert.equal(verdict, max < N / 2 || min > N / 2 ? 'no' : min === max ? 'yes' : 'unknown', a);
      default: {
        /* 平均値より上の人が、平均値の階級より上だけで半分をこえるなら、みんなは上位半分に入れない。
         * 平均値の階級の人を全部入れても半分までなら、みんな入る。その間なら、表だけでは決められない */
        const sure = sum(f.slice(i + 1));
        return assert.equal(verdict, sure * 2 > N ? 'no' : max * 2 <= N ? 'yes' : 'unknown', a);
      }
    }
  },
  cmp(v, a) {
    const [A, B] = [list(v, 0), list(v, 1)],
      up = v.o[1] === 'big' ? 1 : -1;
    const range = (x: number[]): number => Math.max(...x) - Math.min(...x);
    /* 正なら A がよい、負なら B がよい */
    const w = [up * (sum(A) * B.length - sum(B) * A.length), up * (mid(A) - mid(B)), range(B) - range(A)].map(Math.sign);
    const WORD = [/平均値[がも]/, /中央値[がも]/, /範囲[がも]/];
    if (w.every((x) => x === 0)) return assert.match(a, /決められない/);
    if (w.every((x) => x >= 0)) assert.ok(a.startsWith('**A さん** をえらぶ'), a);
    else if (w.every((x) => x <= 0)) assert.ok(a.startsWith('**B さん** をえらぶ'), a);
    else {
      assert.match(a, /^根拠があれば、どちらでもよい/);
      const [pa, pb] = [a.slice(a.indexOf('A さん'), a.indexOf('B さん')), a.slice(a.indexOf('B さん'))];
      WORD.forEach((t, i) => {
        assert.equal(t.test(pa), w[i] > 0, `${a}／${t}`);
        assert.equal(t.test(pb), w[i] < 0, `${a}／${t}`);
      });
      return;
    }
    WORD.forEach((t, i) => assert.equal(t.test(a), w[i] !== 0, `${a}／${t}`));
  },
  axis(v, a) {
    const d = list(v),
      lo = at(v, 1),
      [s, l] = sorted([d[0], d[d.length - 1]]);
    const got = mathIn(a),
      real = got.at(-1)!,
      see = got.at(-2)!;
    close(num(real), l / s, places(real), !/約 \$[\d.]+\$ 倍$/.test(a), a);
    if (lo) close(num(see), (l - lo) / (s - lo), places(see), !/約 \$[\d.]+\$ 倍(に見える|、)/.test(a), a);
    else assert.match(a, /^見た目のとおり/);
  },
  prob(v, a) {
    const [n, h, m] = [n0(v, 0), n0(v, 1), n0(v, 2)],
      [r, , g] = mathIn(a);
    close(num(r), h / n, places(r), !/約/.test(a), a);
    /* 予想する数は、四捨五入した相対度数で計算してよいので、そのぶんのずれまでは許す */
    assert.ok(Math.abs(num(g) - (m * h) / n) <= 0.5 + m * 0.5 * 10 ** -places(r) + 1e-9, a);
  },
  trial(v, a) {
    const n = ints(v, 0),
      h = ints(v, 1);
    /* 「1の目が出る確率は、およそ 0.17」のように、答えの数はさいごに書いてある */
    const g = mathIn(a).at(-1)!;
    close(num(g), h[h.length - 1] / n[n.length - 1], places(g), false, a);
  },
  sel(v, a) {
    const [n, h, N2, h2] = [0, 1, 2, 3].map((i) => n0(v, i)),
      gap = h / n - h2 / N2;
    if (Math.abs(gap) < 1e-12) assert.match(a, /(起こりやすさ|割合)は同じくらい/);
    else if (Math.abs(gap) < 0.01) assert.match(a, /ほとんど同じ/);
    else {
      const got = mathIn(a).at(-1)!.split('>');
      assert.ok(num(got[0]) > num(got[1]), a);
      close(num(got[0]), Math.max(h / n, h2 / N2), places(got[0]), false, a);
      close(num(got[1]), Math.min(h / n, h2 / N2), places(got[1]), false, a);
      assert.match(a, gap > 0 ? /^\*\*(キャップ A|画びょう A|コップ A|さいころ A|A さん|くじ A|A 市)\*\*/ : /^\*\*(キャップ B|画びょう B|コップ B|さいころ B|B さん|くじ B|B 市)\*\*/);
    }
  },
  stock(v, a) {
    const f = ints(v),
      m = n0(v, 3),
      got = numsIn(a),
      N = sum(f);
    assert.equal(Math.round(got[0] * 100), at(v, 1), a);
    const n = got.slice(1);
    assert.equal(n.length, f.length, a);
    assert.equal(sum(n), m, a);
    /* どのサイズも、割合どおりに分けた数との差が1より小さい */
    n.forEach((x, i) => assert.ok(Math.abs(x - (m * f[i]) / N) < 1, a));
  },
  rain(v, a) {
    const p = (n0(v, 1) / n0(v, 0)) * 100,
      t = numsIn(a)[0];
    assert.equal(t % 10, 0, a);
    assert.ok(Math.abs(t - p) <= 5 + 1e-9, a);
    if (v.o[0] === 'bag') assert.match(a, t > 50 ? /ふる日のほうが多い/ : t <= 20 ? /ふりにくい/ : t < 50 ? /ふらない日のほうが多い/ : /半々/);
  },
};

test('data：どのレベルの答えも、はじめから数えなおした結果と合う', () => {
  const seen = new Set<string>();
  for (const lv of [1, 2, 3, 4])
    for (const { v, sol, code } of problems(theme, lv)) {
      seen.add(v.k);
      try {
        CHECK[v.k](v, bare(sol.answer));
      } catch (e) {
        throw new Error(`Lv${lv} ?q=${code}\n${(e as Error).message}`);
      }
    }
  /* 4つのレベルを合わせると、型がぜんぶ出てくる */
  same([...seen].sort().map((k) => theme.kinds.findIndex((x) => x.k === k)).sort((a, b) => a - b), theme.kinds.map((_, i) => i), '出題されない型がある');
});

test('data：入力の型の例も、数えなおした結果と合う', () => {
  for (const k of theme.kinds) for (const v of k.ex) CHECK[k.k](v, bare(theme.solve(theme.read(v)).answer));
});

/* ---- 途中式の計算 ---- */

/** 数と計算の記号だけでできた式を計算する。ことばや文字がまじっていれば null */
function calc(s: string): number | null {
  const t = s
    .replace(/#[a-g]\{([^{}]*)\}/g, '$1')
    .replace(/'[^']*'|"[^"]*"/g, '')
    .replace(/\[([^[\]/]+)\/([^[\]/]+)\]/g, '(($1)/($2))')
    .replace(/(人|日|個|回|点|分|秒|冊|時間|足|組|cm|kg|m|g|℃|％)(?=$|[^\w])/g, '')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/\s/g, '');
  if (!/^[-+*/().\d]+$/.test(t) || !/\d/.test(t)) return null;
  try {
    return Number(new Function(`return ${t}`)());
  } catch {
    return null;
  }
}
/** 「a=b=c」「a≒b」の、となりどうしが等しいか。prev は、前の行の値（「= …」で始まる行のため） */
function chain(s: string, prev: number | null, where: string): number | null {
  const ps = s.split(/([=≒])/);
  let last = ps[0].trim() ? calc(ps[0]) : prev;
  for (let i = 1; i < ps.length; i += 2) {
    const x = calc(ps[i + 1]);
    if (last !== null && x !== null) {
      const dp = places(ps[i + 1].match(/[\d.]+/)?.[0] ?? '');
      assert.ok(Math.abs(last - x) <= (ps[i] === '=' ? 1e-9 : 0.5 * 10 ** -dp + 1e-9), `${where}：${s}（${last} と ${x}）`);
    }
    last = x;
  }
  return last;
}
/** 解き方の中の、すべての行と文の計算を確かめる */
function arithmetic(sol: KitSolution, code: string): number {
  let n = 0;
  const text = (s: string | undefined, w: string): void => {
    for (const m of mathIn(s ?? '')) if (/[=≒]/.test(m)) (chain(m, null, `?q=${code} ${w}`), n++);
  };
  let prev: number | null = null,
    open = '';
  sol.S.forEach((st, i) => {
    const w = `${i + 1}行目「${st.label}」`;
    for (const l of st.lines) {
      if (l.kind === 'text') continue;
      const t = lineText(l).replace(/^.*? : /, '');
      /* 1行に入りきらないたし算は、次の行の「+」からつづく */
      const s: string = /^\+/.test(t) ? open + t : t;
      prev = chain(s, prev, `?q=${code} ${w}`);
      open = /[=≒]/.test(s) ? '' : s;
      n++;
    }
    text(st.desc, w);
    for (const b of st.why?.blocks ?? []) {
      if ('text' in b) text(b.text, `${w} のなぜ`);
      if ('note' in b) text(b.note, `${w} のなぜ`);
      if ('lines' in b) for (const l of Array.isArray(b.lines) ? b.lines : [b.lines]) if (l.kind !== 'text') chain(lineText(l).replace(/^.*? : /, ''), null, `?q=${code} ${w} のなぜ`);
    }
  });
  for (const g of sol.G) text(g.desc, `まとまり「${g.label}」`);
  text(sol.check, 'たしかめ');
  text(sol.answer, '答え');
  return n;
}

test('data：途中式と説明の中の計算が、ぜんぶ正しい', () => {
  let n = 0;
  for (const lv of [1, 2, 3, 4]) for (const { sol, code } of problems(theme, lv, undefined, 'rows')) n += arithmetic(sol, code);
  for (const k of theme.kinds) for (const v of k.ex) n += arithmetic(theme.solve(theme.read(v)), k.k);
  /* 数だけの行が、ほとんど調べられていない、ということが無いように */
  assert.ok(n > 1500, `調べた式が少ない（${n}）`);
});

test('data：問いの正解と、まちがいの選択肢は、値がちがう', () => {
  for (const lv of [1, 2, 3, 4])
    for (const { sol, code } of problems(theme, lv, undefined, 'quiz'))
      for (const g of sol.G)
        for (const q of g.quiz ?? []) {
          const val = (s: string): string => {
            const x = mathIn(s).length === 1 && /^\$[^$]*\$$/.test(s.trim()) ? calc(mathIn(s)[0]) : null;
            return x === null ? s : String(Math.round(x * 1e6));
          };
          for (const n of q.ng) assert.notEqual(val(n.a), val(q.ok), `?q=${code}「${q.q ?? g.label}」：${n.a} は、正解と同じ値`);
        }
});

/* ---- 1つずつ確かめたい、特別な場合 ---- */

const ans = (k: string, f: (string | number)[], o: string[] = []): string => bare(solveOf(theme, k, f, o).answer);

test('data：境目の値は、上の階級に入る', () => {
  /* 15 は「15以上20未満」 */
  assert.match(ans('tbl', ['10,14,15,20,24', 10, 5], ['ball', 't']), /\$2\$、\$1\$、\$2\$/);
  same(clsIn(ans('read', ['3,6,9,5,2', 10, 5, 20], ['ball', 'cls']), 1000, 500), [2], '20 は「20以上25未満」');
  same(clsIn(ans('read', ['1,4,9,7,3,1', '6.5', '0.5', '7.5'], ['run', 'cls']), 650, 50), [2], '7.5 は「7.5以上8.0未満」');
});

test('data：代表値の、まちがえやすい場合', () => {
  /* ならべかえてから真ん中／偶数個なら2つの平均／最頻値は回数ではなく値 */
  assert.equal(ans('raw', ['9,1,5'], ['num', 'med']), '$5$');
  assert.equal(ans('raw', ['1,2,3,10'], ['num', 'med']), '$2.5$');
  assert.equal(ans('raw', ['6,8,8,8,2'], ['pt', 'mode']), '$8$ 点');
  assert.match(ans('raw', ['1,2,2,3,3'], ['num', 'mode']), /\$2\$ と \$3\$/);
  assert.match(ans('raw', ['1,2,3,4'], ['num', 'mode']), /決まらない/);
  assert.equal(ans('raw', ['5,5,5'], ['num', 'range']), '$0$');
  /* 負の数・小数でも、同じように求められる */
  assert.equal(ans('raw', ['-3,-1,4'], ['temp', 'mean']), '$0$ ℃');
  assert.equal(ans('raw', ['-3,-1,4'], ['temp', 'range']), '$7$ ℃');
  assert.equal(ans('raw', ['0.1,0.2,0.3'], ['num', 'mean']), '$0.2$');
  /* わり切れない平均は、四捨五入して「およそ」をつける */
  assert.match(ans('raw', ['1,2,2'], ['num', 'mean']), /^およそ \$1\.7\$/);
});

test('data：真ん中の2つが、ちがう階級に分かれるとき', () => {
  const a = ans('freq', ['3,2,3,2', 0, 10], ['min', 'med']);
  same(clsIn(a, 0, 1000), [1, 2], a);
  assert.match(a, /境目の \$20\$/);
  /* 間に、度数 0 の階級があるとき。境目は1つに決まらない */
  assert.match(ans('freq', ['5,0,0,5', 10, 5], ['ball', 'med']), /その間の \$15\$ から \$25\$ のあたり/);
});

test('data：2つの分布の、ずれ・重なり・交わりを見分ける', () => {
  assert.match(ans('two', ['1,2,3', '2,4,6', 0, 5], ['num', 'ab']), /2つの分布は同じ/);
  assert.match(ans('two', ['3,2,1', '2,4,6', 0, 5], ['num', 'ab']), /^B のほうが/);
  assert.match(ans('two', ['1,6,1', '3,2,3', 0, 5], ['num', 'ab']), /言い切れない.*A のほうが、1つの所に集まっている/);
  /* 50 m 走は、値が大きいほうが遅い */
  assert.match(ans('two', ['3,2,1', '1,2,3', '7.0', '0.5'], ['run', 'ab']), /B のほうが、50 m 走の記録が遅い/);
  /* 合計も度数も同じ */
  assert.match(ans('two', ['3,8,6', '3,8,6', 0, 5], ['num', 'ab']), /度数までぜんぶ同じ/);
  /* ほんの少しのずれで「大きい傾向がある」と言わない */
  assert.match(ans('two', ['2,6,10,2', '5,15,24,6', -5, 5], ['temp', 'han']), /ほとんど同じ/);
});

test('data：平均値だけで言えることと、言えないこと', () => {
  assert.match(ans('say', ['9,8,4,3,2,2', 0, 5, '11.3'], ['min', 'near']), /正しくない/);
  assert.match(ans('say', ['2,5,9,5,2', 0, 10, 25], ['min', 'near']), /正しい/);
  assert.match(ans('say', ['1,3,4,6,12,10', 40, 10, '80.6'], ['pt', 'upper']), /正しくない|言い切れない/);
  /* 平均値がちょうど境目なら、平均値以上の人数が、はっきり分かる */
  assert.match(ans('say', ['4,6,10', 0, 10, 20], ['num', 'half']), /ちょうど半分/);
  assert.match(ans('say', ['10,2,2,2,4', 0, 10, 20], ['num', 'half']), /正しくない.*8/);
  /* 平均値の階級の人を全部入れても半分までなら、みんな上位半分に入る */
  assert.match(ans('say', ['10,2,2,2,4', 0, 10, 18], ['num', 'upper']), /正しい/);
});

test('data：もとのデータのならび方に、文を合わせる', () => {
  const first = (list: string): string => solveOf(theme, 'raw', [list], ['num', 'med']).G[0].desc;
  assert.match(first('3,5,7,9'), /小さい順にならんでいる/);
  assert.match(first('9,7,5'), /大きい順にならんでいる/);
  assert.match(first('7,3,9'), /ばらばらにならんでいる/);
  /* 「,」のあとの負の数が、ひき算に見えない */
  assert.equal(lineText(solveOf(theme, 'raw', ['2,-1,-3,5,0'], ['num', 'med']).S[1].lines[0]).replace(/\s/g, ' '), '−3, −1, 0, 2, 5');
});

test('data：平均値から度数を求めるとき、負の数・0・1 の書き方がくずれない', () => {
  const rows = (list: string, lo: number, w: number, m: number | string, ctx: string): string[] =>
    solveOf(theme, 'miss', [list, lo, w, String(m)], [ctx, 'mean']).S.flatMap((s) => s.lines.map((l) => lineText(l).replace(/\s/g, '')));
  assert.equal(ans('miss', ['2,x,3,1', -10, 5, '-1.25'], ['temp', 'mean']), '$x=6$（$6$ 日）');
  /* 分かっている合計が負の数。「＋−45」ではなく「−45」とつなぐ */
  assert.ok(rows('8,x,3,1', -10, 5, -4, 'temp').includes('−2.5x−45=−4(x+12)'));
  /* 分かっている合計が 0、平均値が 0、階級値が 1 */
  assert.ok(rows('2,x,3,1', -10, 5, '-1.25', 'temp').includes('−2.5x=−1.25(x+6)'));
  assert.ok(rows('2,x,3,4', -10, 5, 0, 'temp').includes('−2.5x+22.5=0'));
  assert.ok(rows('x,5,3', 0, 2, 2, 'sleep').includes('x+30=2(x+8)'));
});

test('data：起こりやすさは、回数ではなく割合で決める', () => {
  /* A のほうが起こった回数は多いけれど、割合は B のほうが大きい */
  assert.match(ans('sel', [100, 40, 50, 25], ['cap']), /^\*\*キャップ B\*\*/);
  assert.match(ans('sel', [50, 20, 100, 40], ['cap']), /同じくらい/);
  assert.match(ans('sel', [1000, 501, 1000, 500], ['girl']), /ほとんど同じ/);
  /* 1度も起こらなくても、いつも起こっても、こわれない */
  assert.match(ans('prob', [50, 0, 100], ['cap']), /およそ \$0\$ 回/);
  assert.match(ans('prob', [50, 50, 100], ['cap']), /およそ \$100\$ 回/);
});

test('data：降水確率は、10％きざみにする', () => {
  assert.match(ans('rain', [120, 101], ['mean']), /^降水確率は \$80\$ ％/);
  assert.match(ans('rain', [50, 0], ['bag']), /^降水確率は \$0\$ ％/);
  assert.match(ans('rain', [50, 50], ['bag']), /^降水確率は \$100\$ ％/);
});

test('data：棒グラフの目もりが 0 から始まるときは、見た目のとおり', () => {
  assert.match(ans('axis', ['36,40,45', 0]), /見た目のとおり。3回目は、1回目の \$1\.25\$ 倍/);
  assert.match(ans('axis', ['205,214', 200]), /^見た目ほど大きくない。2回目は1回目の \$2\.8\$ 倍に見えるけれど、じっさいは約 \$1\.04\$ 倍$/);
});

test('data：図の代替の文と、まとめの実験の数', () => {
  const alt = (s: Scene | undefined): string => s?.alt ?? '';
  const sol = solveOf(theme, 'freq', ['2,5,8,4,1', 10, 5], ['ball', 'cum']);
  assert.match(alt(sol.S.at(-1)!.fig), /累積度数のグラフ。15未満は 2、20未満は 7、25未満は 15、30未満は 19、35未満は 20/);
  /* まとめの「キャップを投げる」：回数は減らず、10回ずつの間に11回以上ふえることは無く、1000回では 0.4 に近い */
  for (let k = 1; k <= 5; k++) {
    const h = runs(k);
    assert.equal(h.length, 100);
    h.forEach((x, i) => assert.ok(x >= (h[i - 1] ?? 0) && x - (h[i - 1] ?? 0) <= 10));
    assert.ok(Math.abs(h[99] / 1000 - 0.4) < 0.03, `${k}人目：${h[99]}`);
  }
});

test('data：四捨五入した平均値からでも、もとのデータに合う数を答える', () => {
  assert.match(ans('lack', ['1,2,x', '3.33'], ['pt']), /^\$x=7\$/);
  assert.match(ans('lack', ['7.1,x,7.4', '7.27'], ['run']), /^\$x=7\.3\$/);
  /* 四捨五入では説明できない数は、そのまま答えて、おかしいと知らせる */
  assert.match(ans('lack', ['7,8,x', '7.25'], ['pt']), /^\$x=6\.75\$/);
  assert.match(solveOf(theme, 'lack', ['7,8,x', '7.25'], ['pt']).check ?? '', /おかしい/);
});

test('data：問いの答えの階級が、すぐ前の手の説明に、もう書いてあることが無い', () => {
  for (const v of [vals('pos', ['2,5,8,4,1', 10, 5, 12], ['ball', 's', 'n']), vals('pos', ['3,6,9,5,2', 15, 5, 40], ['grip', 's', 'p']), vals('freq', ['4,7,8,6,3,2', 0, 5], ['min', 'med'])]) {
    const q = theme.solve(theme.read(v)).G.at(-1)!.quiz![0];
    assert.match(q.q ?? '', /なぜいえる/);
    assert.ok(!/以上/.test(q.ok), q.ok);
  }
});

test('data：階級の数と度数の合計が同じ表では、「階級の数でわる」を、まちがいに出さない', () => {
  for (const q of ['mean', 'rel'])
    for (const g of solveOf(theme, 'freq', ['1,1,1', 0, 5], ['min', q]).G)
      for (const z of g.quiz ?? []) for (const n of z.ng) assert.ok(!n.a.includes('階級の数'), n.a);
});

test('data：動いている途中で、前の図の目もりと、新しい目もりが重ならない', () => {
  const yn = (s: Scene, t: number): string[] => s.els.filter((e) => /^yn/.test(e.id) && (e.o ?? 1) > 0.15 && t > 0).map((e) => (e.k === 'txt' ? `${e.v}|${Math.round(e.p[1])}` : ''));
  const S = solveOf(theme, 'two', ['6,10,12,8,4', '1,3,6,7,3', 15, 5], ['grip', 'nen']).S.find((s) => s.label === '相対度数の折れ線')!;
  for (let t = 0.05; t < 1; t += 0.05) {
    const y = yn(S.tween!(t), t).map((x) => Number(x.split('|')[1])).sort((a, b) => a - b);
    for (let i = 1; i < y.length; i++) assert.ok(y[i] - y[i - 1] > 10, `t=${t.toFixed(2)}：目もりの数字が近すぎる（${y}）`);
  }
});

test('data：解けない入力は、どうすればよいかが分かる文で断る', () => {
  throwsUser(theme, 'tbl', ['7,7,7,7,7', '0', '5'], ['num', 't'], 'ぜんぶ同じ値');
  /* 表をつくる */
  throwsUser(theme, 'tbl', ['8,12,15,20,23', '10', '5'], ['ball', 't'], 'はじめの階級に入りません');
  throwsUser(theme, 'tbl', ['1,50,99,120,300', '0', '5'], ['num', 't'], '幅を大きくして');
  throwsUser(theme, 'tbl', ['11,12,13,14,15', '10', '20'], ['num', 't'], '幅を小さくして');
  throwsUser(theme, 'tbl', ['11,12', '10', '5'], ['num', 't'], '5個以上');
  throwsUser(theme, 'tbl', ['11,12,13,14,15', '10', '0'], ['num', 't']);
  throwsUser(theme, 'tbl', ['1.234,2,3,4,5', '0', '2'], ['num', 't'], '小数第2位まで');
  throwsUser(theme, 'wid', ['1,5,9,12,14', '0', '5', '5'], ['num'], '2つの幅が同じ');
  throwsUser(theme, 'raw', [''], ['num', 'mean']);
  throwsUser(theme, 'raw', ['3,,5'], ['num', 'mean']);
  throwsUser(theme, 'raw', ['3,5'], ['num', 'mean'], '3個以上');
  /* わからない数 */
  throwsUser(theme, 'lack', ['7,8,6', '7'], ['num'], 'x を入れて');
  throwsUser(theme, 'lack', ['x,8,x', '7'], ['num'], '1つだけ');
  throwsUser(theme, 'miss', ['3,6,5', '10', '5', '25'], ['ball', 'sum'], 'x を入れて');
  throwsUser(theme, 'miss', ['3,6,x,5', '10', '5', '12'], ['ball', 'sum'], '14 以上');
  throwsUser(theme, 'miss', ['3,6,x,5', '10', '5', '1'], ['ball', 'rel'], '1 より小さい');
  throwsUser(theme, 'miss', ['3,6,x,5', '10', '5', '90'], ['ball', 'mean'], '間の数');
  throwsUser(theme, 'miss', ['2,x,2', '10', '5', '17.5'], ['ball', 'mean'], 'x が決まりません');
  /* 表を読む */
  throwsUser(theme, 'read', ['3,6,9', '10', '5', '40'], ['ball', 'cls'], '表の外');
  throwsUser(theme, 'freq', ['0,0,0', '10', '5'], ['ball', 'mean'], 'ぜんぶ 0');
  throwsUser(theme, 'freq', ['3,5', '10', '5'], ['ball', 'mean'], '3個以上');
  throwsUser(theme, 'freq', ['3,2.5,4', '10', '5'], ['ball', 'mean']);
  throwsUser(theme, 'pos', ['3,6,9', '10', '5', '19'], ['ball', 's', 'n'], '18 以下');
  throwsUser(theme, 'rel', ['40', '1.5'], ['ball', 'all'], '1 より大きくなりません');
  /* くらべる */
  throwsUser(theme, 'two', ['3,6,9', '3,6', '10', '5'], ['ball', 'ab']);
  throwsUser(theme, 'two', ['3,6,9', '3,6,2,1', '10', '5'], ['ball', 'ab'], '階級の数がちがいます');
  throwsUser(theme, 'say', ['3,6,9', '10', '5', '40'], ['ball', 'near'], 'この表とあいません');
  throwsUser(theme, 'axis', ['412,430', '412'], [], 'より小さく');
  throwsUser(theme, 'axis', ['412,430,412', '400'], [], '同じ');
  /* 起こりやすさ */
  throwsUser(theme, 'prob', ['50', '51', '100'], ['cap'], 'こえています');
  throwsUser(theme, 'trial', ['50,100', '20,41'], ['cap'], '3個以上');
  throwsUser(theme, 'trial', ['50,100,200', '20,41'], ['cap']);
  throwsUser(theme, 'trial', ['100,50,200', '20,41,60'], ['cap'], '小さい順');
  throwsUser(theme, 'trial', ['50,100,200', '20,18,60'], ['cap'], 'とちゅうまでの合計');
  throwsUser(theme, 'trial', ['50,100,200', '5,60,70'], ['cap'], 'ふえ方');
  throwsUser(theme, 'sel', ['50', '51', '40', '20'], ['cap'], 'こえています');
  throwsUser(theme, 'rain', ['50', '60'], ['mean'], 'こえています');
  throwsUser(theme, 'graph', ['0,0,0'], ['food'], 'ぜんぶ 0');
});

test('data：共有リンクの値から、同じ問題にもどる', () => {
  /* 小数のけた（7.0 の 0）は、書き方がちがっても同じ問題 */
  assert.equal(theme.text(theme.read(vals('raw', ['7.0,7.5,8'], ['run', 'mean']))), theme.text(theme.read(vals('raw', ['7,7.5,8.0'], ['run', 'mean']))));
});
