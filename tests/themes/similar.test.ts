/* 相似な図形：答えを、解き方とは別の方法で確かめる。
 *   ・長さ … 比の式を使わずに、座標・角の余弦・面積などから計算して、画面の答えとくらべる
 *   ・相似条件 … 3つの角を数で出して、同じ形かどうかを調べる
 *   ・証明 … 答案のどの行も、仮定に合うほかの形の図で成り立つかを調べる（checkProof） */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lintVals } from '../../src/kit/lint.ts';
import { answerOf, checkProof } from '../../src/kit/proof.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { DEFS, def } from '../../src/steps/similar/defs.ts';
import { proofOf } from '../../src/steps/similar/special.ts';
import { theme } from '../../src/steps/similar/theme.ts';
import { checkTheme, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

/* ---- 数を読む ---- */

/** 記法の数（9、4.5、[60/13]、2√{5}、[1+√{5}/2] など）を、小数に */
function num(s: string): number {
  const js = s
    .replace(/'[a-z]+'/g, '')
    .replace(/−/g, '-')
    .replace(/\[([^\]/]+)\/([^\]]+)\]/g, '(($1)/($2))')
    .replace(/(\d|\))√/g, '$1*√')
    .replace(/(\d)\(/g, '$1*(')
    .replace(/√\{([^}]+)\}/g, 'Math.sqrt($1)');
  assert.match(js.replace(/Math\.sqrt/g, ''), /^[\d+\-*/(). ]+$/, `数として読めない：${s}`);
  return Function(`return (${js})`)() as number;
}
/** 答えの「CE=3'cm'」から、CE の数。名前を省くと、はじめの「…'m'」 */
function got(ans: string, name?: string): number {
  const all = [...ans.matchAll(/\$([^$]*)\$/g)].map((m) => m[1].replace(/[、。]$/, ''));
  const hit = name ? all.flatMap((x) => x.split('、')).find((x) => [name, [...name].reverse().join('')].some((q) => x.startsWith(`${q}=`))) : all[0];
  assert.ok(hit, `答えに ${name} が無い：${ans}`);
  return num(name ? hit.slice(hit.indexOf('=') + 1) : hit);
}
const near = (a: number, b: number, m: string, e: number = 1e-6): void => assert.ok(Math.abs(a - b) < e * Math.max(1, Math.abs(b)), `${m}：${a} ≠ ${b}`);
const f = (v: Vals, i: number): number => num(nodesStr(v.f[i]));
const rad = (d: number): number => (d * Math.PI) / 180;
/** f(x)=0 の解を、2分法で */
function root(g: (x: number) => number, a: number, b: number): number {
  let [p, q] = [a, b];
  const s = Math.sign(g(p));
  for (let i = 0; i < 200; i++) {
    const m = (p + q) / 2;
    if (Math.sign(g(m)) === s) p = m;
    else q = m;
  }
  return p;
}

/* ---- 長さ ---- */

/** 型ごとの、べつの求め方。返すのは [辺の名前, 長さ] */
const LEN: Record<string, (v: Vals) => [string | undefined, number]> = {
  rat(v) {
    const k = f(v, 1) / f(v, 0),
      z = f(v, 2);
    return ({ bc: ['EF', z * k], ca: ['FD', z * k], ef: ['BC', z / k], fd: ['CA', z / k] } as Record<string, [string, number]>)[v.o[0]];
  },
  ratq(v) {
    const k = f(v, 1) / f(v, 0),
      z = f(v, 2);
    return ({ bc: ['FG', z * k], cd: ['GH', z * k], da: ['HE', z * k], fg: ['BC', z / k], gh: ['CD', z / k], he: ['DA', z / k] } as Record<string, [string, number]>)[v.o[0]];
  },
  para(v) {
    /* D を通って BC に平行な線：高さの割合で */
    const t = v.o[0] === 'ab' ? f(v, 0) / f(v, 1) : f(v, 0) / (f(v, 0) + f(v, 1)),
      z = f(v, 2);
    return ({ de: ['BC', z / t], bc: ['DE', z * t], ae: ['AC', z / t], ac: ['AE', z * t] } as Record<string, [string, number]>)[v.o[1]];
  },
  hour(v) {
    const t = f(v, 1) / f(v, 0),
      z = f(v, 2);
    return ({ ab: ['CD', z * t], cd: ['AB', z / t], ob: ['OC', z * t], oc: ['OB', z / t] } as Record<string, [string, number]>)[v.o[0]];
  },
  trap(v) {
    /* 座標：A(0,1)・D(a,1)・B(0,0)・C(c,0) の対角線の交点の高さ c/(a+c) から */
    const [a, c, z] = [f(v, 0), f(v, 1), f(v, 2)];
    const y = c / (a + c),
      part: Record<string, number> = { oa: 1 - y, od: 1 - y, oc: y, ob: y, ac: 1, bd: 1 };
    return [v.o[1].toUpperCase(), (z * part[v.o[1]]) / part[v.o[0]]];
  },
  pg(v) {
    const [a, e, z] = [f(v, 0), f(v, 1), f(v, 2)];
    const y = a / (a + e); /* F の高さ（A・D が 1、B・E が 0 とすると、F は e/(a+e)） */
    const part: Record<string, number> = { af: y, ef: 1 - y, df: y, bf: 1 - y };
    const w = ({ af: 'ef', ef: 'af', df: 'bf', bf: 'df' } as Record<string, string>)[v.o[0]];
    return [w.toUpperCase(), (z * part[w]) / part[v.o[0]]];
  },
  anti(v) {
    /* ∠A を 50°と決めて、正弦の比で */
    const [ad, ac, z] = [f(v, 0), f(v, 1), f(v, 2)];
    const k = ac / ad;
    return ({ ae: ['AB', z * k], ab: ['AE', z / k], de: ['BC', z * k], bc: ['DE', z / k] } as Record<string, [string, number]>)[v.o[0]];
  },
  share(v) {
    /* B のまわりの角が等しい → AB は、B・C・D を通る円の接線：AB²＝AD×AC */
    const [ad, z] = [f(v, 0), f(v, 1)];
    const ac = v.o[0] === 'ac' ? z : v.o[0] === 'dc' ? ad + z : (z * z) / ad;
    return [v.o[1].toUpperCase(), { ac, dc: ac - ad, ab: Math.sqrt(ad * ac) }[v.o[1]]!];
  },
  rar(v) {
    /* 余弦で ∠A を出してから、DE を計算 */
    const [ab, ac, ad, ae, bc] = [0, 1, 2, 3, 4].map((i) => f(v, i));
    const c = (ab * ab + ac * ac - bc * bc) / (2 * ab * ac);
    return ['DE', Math.sqrt(ad * ad + ae * ae - 2 * ad * ae * c)];
  },
  alt(v) {
    const [ab, bc, ca] = [0, 1, 2].map((i) => f(v, i));
    const ad = (ab * ca) / bc; /* 面積 */
    return [v.o[0].toUpperCase(), { ad, bd: Math.sqrt(ab * ab - ad * ad), cd: Math.sqrt(ca * ca - ad * ad) }[v.o[0]]!];
  },
  alt2(v) {
    /* A は、BC を直径とする円の上 */
    const [b, c] = [f(v, 0), f(v, 1)],
      r = (b + c) / 2,
      h = Math.sqrt(r * r - (r - b) ** 2);
    return [v.o[0].toUpperCase(), { ad: h, ab: Math.hypot(b, h), ac: Math.hypot(c, h) }[v.o[0]]!];
  },
  sq(v) {
    /* AE⊥EF（内積が 0） */
    const [ab, be, ec] = [0, 1, 2].map((i) => f(v, i));
    return ['CF', root((y) => be * ec - ab * y, 0, 1000)];
  },
  eq60(v) {
    const [s, d] = [f(v, 0), f(v, 1)];
    const A = [s / 2, (s * Math.sqrt(3)) / 2];
    const ang = (x: number): number => {
      const E = [s - x / 2, (x * Math.sqrt(3)) / 2];
      return Math.atan2(A[1], A[0] - d) - Math.atan2(E[1], E[0] - d) - Math.PI / 3;
    };
    return ['CE', root(ang, 0, s)];
  },
  fold(v) {
    const [ab, bf, ad] = [0, 1, 2].map((i) => f(v, i));
    const ce = root((x) => ab - x - Math.hypot(x, ad - bf), 0, ab);
    return [v.o[0].toUpperCase(), v.o[0] === 'ce' ? ce : ab - ce];
  },
  tri60(v) {
    const [bd, bf, df] = [0, 1, 2].map((i) => f(v, i));
    const s = bd + df,
      c = s - bf;
    const ce = root((x) => s - x - Math.sqrt(x * x + c * c - x * c), 0, s);
    return [v.o[0].toUpperCase(), v.o[0] === 'ce' ? ce : s - ce];
  },
  cen: (v) => ['A′B′', f(v, 0) * f(v, 3)],
  cfind(v) {
    const [s, t, d] = [0, 1, 2].map((i) => f(v, i));
    /* O を 0、A を x、A′ を kx とする */
    const k = (v.o[0] === 'opp' ? -1 : 1) * (t / s);
    return ['OA', d / Math.abs(k - 1)];
  },
  sca: (v) => [undefined, v.o[0] === 'map' ? (f(v, 0) * f(v, 1)) / 100 : (f(v, 1) * 100) / f(v, 0)],
  shad: (v) => [undefined, f(v, 2) * Math.tan(Math.atan2(f(v, 0), f(v, 1)))],
  wall: (v) => [undefined, f(v, 3) + f(v, 2) * Math.tan(Math.atan2(f(v, 0), f(v, 1)))],
  lamp: (v) => [undefined, (f(v, 1) + f(v, 2)) * Math.tan(Math.atan2(f(v, 0), f(v, 2)))],
  river: (v) => [undefined, f(v, 0) * Math.tan(Math.atan2(f(v, 2), f(v, 1)))],
};
/** 縮図は、mm まで はかるので、だいたいの数 */
const ABOUT: Record<string, (v: Vals) => [number, number]> = {
  map: (v) => [f(v, 0) * Math.tan(rad(f(v, 1))) + f(v, 2), (0.05 * f(v, 3)) / 100],
  pond: (v) => [Math.sqrt(f(v, 0) ** 2 + f(v, 1) ** 2 - 2 * f(v, 0) * f(v, 1) * Math.cos(rad(f(v, 2)))), (0.05 * f(v, 3)) / 100],
};

/* ---- 相似かどうか ---- */

/** 分かっていることから、3つの角（A、B、C の順）。間にない角のときは null */
function angles(v: Vals, base: number): number[] | null {
  const s: (number | undefined)[] = [undefined, undefined, undefined],
    a: (number | undefined)[] = [undefined, undefined, undefined];
  for (let j = 0; j < 3; j++) {
    const o = v.o[base + j];
    if (o === 'x0') continue;
    (o[0] === 's' ? s : a)[Number(o[1])] = f(v, base + j);
  }
  const known = a.filter((x) => x !== undefined);
  if (known.length >= 2) return a.map((x) => x ?? 180 - known[0]! - known[1]!);
  const i = a.findIndex((x) => x !== undefined);
  if (i >= 0) {
    const [p, q] = [s[i], s[(i + 2) % 3]];
    if (p === undefined || q === undefined) return null;
    s[(i + 1) % 3] = Math.sqrt(p * p + q * q - 2 * p * q * Math.cos(rad(a[i]!)));
  }
  /* 角 i は、辺 i（i→i+1）と辺 i−1 の間 */
  return [0, 1, 2].map((k) => {
    const [p, q, r] = [s[k]!, s[(k + 2) % 3]!, s[(k + 1) % 3]!];
    return (Math.acos((p * p + q * q - r * r) / (2 * p * q)) * 180) / Math.PI;
  });
}
const alike = (x: number[], y: number[]): boolean => [...x].sort((p, q) => p - q).every((a, i) => Math.abs(a - [...y].sort((p, q) => p - q)[i]) < 1e-6);
function checkCond(v: Vals, ans: string): void {
  const [x, y] = [angles(v, 0), angles(v, 3)];
  const m = /△ABC∽△([DEF]{3})/.exec(ans);
  if (!x || !y) return assert.ok(!m, `間にない角なのに相似：${ans}`);
  assert.equal(!!m, alike(x, y), `${v.o.join(' ')} → ${ans}`);
  if (m) [...m[1]].forEach((c, i) => near(y['DEF'.indexOf(c)], x[i], '対応する角'));
}
const MORE: Record<string, string> = { ab: 'b', bc: 'c', ca: 'a' };
function checkOther(v: Vals, ans: string): void {
  if (v.k === 'cond') return checkCond(v, ans);
  if (v.k === 'more') {
    const [p, q] = v.o;
    const ok = p.length === q.length || MORE[p.length === 2 ? p : q] === (p.length === 1 ? p : q);
    return assert.equal(!ans.includes('とはいえない'), ok, ans);
  }
  if (v.k === 'name') return assert.ok(ans.includes(`△ABC∽△${v.o.join('').toUpperCase()}`), ans);
  if (v.k === 'alw') return assert.equal(!ans.includes('とはかぎらない'), ['sq', 'tri', 'rit', 'hex', 'circ', 'same'].includes(v.o[0]), ans);
  if (v.k === 'sel') {
    const T = [0, 1, 2].map((i) => nodesStr(v.f[i]).split(',').map(Number).sort((a, b) => a - b));
    const eq = (p: number[], q: number[]): boolean => p[0] * q[1] === p[1] * q[0] && p[0] * q[2] === p[2] * q[0];
    const [ab, ac, bc] = [eq(T[0], T[1]), eq(T[0], T[2]), eq(T[1], T[2])];
    const want = ab && bc ? 'アとイとウ' : ab ? 'アとイ' : ac ? 'アとウ' : bc ? 'イとウ' : '相似な組は無い';
    return assert.ok(ans.startsWith(want), `${ans} / ${want}`);
  }
  if (v.k === 'grid') {
    const k = { x2: 2, x3: 3, h2: 1 / 2, h3: 1 / 3 }[v.o[0]]!;
    const w = [0, 1, 2].map((i) => Math.round(f(v, i) * k));
    const n = [...ans.matchAll(/\$(\d+)\$/g)].map((m) => Number(m[1]));
    return assert.deepEqual(n, w);
  }
  if (v.k === 'multi') {
    const T = [0, 1, 2].map((i) => f(v, i));
    const want = [...new Set(T)].sort((a, b) => a - b).map((s) => ((T[0] + T[1] + T[2]) * f(v, 3)) / s);
    const all = [...ans.matchAll(/\$([^$]*)'cm'[、。]?\$/g)].map((m) => num(m[1]));
    assert.equal(all.length, want.length, ans);
    return all.forEach((x, i) => near(x, want[i], 'まわりの長さ'));
  }
  if (v.k === 'paper') {
    const x = got(ans) / f(v, 0);
    /* 切ったあとの紙の「長い辺÷短い辺」が、もとと同じか */
    const [p, q] = v.o[0] === 'sq' ? [x - 1, 1] : [x / Number(v.o[0][1]), 1];
    return near(Math.max(p, q) / Math.min(p, q), x, '紙の比');
  }
  if (v.k === 'pf') return assert.ok(ans.includes('証明できた'));
  assert.fail(`確かめ方が無い型：${v.k}`);
}
function verify(v: Vals, ans: string): void {
  if (LEN[v.k]) {
    const [n, x] = LEN[v.k](v);
    return near(got(ans, n), x, `${v.k} ${v.f.map(nodesStr).join(',')} ${v.o.join(',')} → ${ans}`, 1e-6);
  }
  if (ABOUT[v.k]) {
    const [x, e] = ABOUT[v.k](v);
    return assert.ok(Math.abs(got(ans) - x) <= e + 1e-9 && ans.startsWith('約'), `${v.k}：${ans} / ${x}`);
  }
  checkOther(v, ans);
}

for (const lv of [1, 2, 3, 4])
  test(`レベル${lv}：答えが、べつの求め方と合う`, () => {
    for (const { v, sol } of problems(theme, lv, 200)) verify(v, sol.answer);
  });
test('どの型の例も、答えが、べつの求め方と合う', () => {
  for (const k of theme.kinds) for (const v of k.ex) verify(v, theme.solve(theme.read({ ...v, f: [...v.f], o: [...v.o] })).answer);
});

/* ---- 証明 ---- */

test('どの図の証明も、仮定に合うほかの形で成り立つ', () => {
  for (const d of DEFS)
    for (const g of ['sim', 'ratio', 'prod'] as const) {
      if (g === 'prod' && !d.prod) continue;
      assert.deepEqual(checkProof(proofOf(d, g).q.proof!, 4), [], `${d.v} ${g}`);
    }
});
test('垂線の図の答案', () => {
  const a = answerOf(proofOf(def('alt'), 'prod').q.proof!).join('\n');
  assert.match(a, /2組の角がそれぞれ等しい/);
  assert.match(a, /△ABC∽△DBA/);
  assert.match(a, /AB\^2=/);
});

/* ---- 手で確かめた問題 ---- */

test('教科書や入試の、よく出る数', () => {
  const ans = (k: string, x: (string | number)[], o: string[] = []): string => solveOf(theme, k, x, o).answer;
  near(got(ans('rat', [6, 9, 4], ['bc', 'pair']), 'EF'), 6, 'rat');
  near(got(ans('rat', [6, 9, 4], ['bc', 'side']), 'EF'), 6, 'rat side');
  near(got(ans('trap', [6, 9, 10], ['ac', 'oa']), 'OA'), 4, 'trap');
  near(got(ans('alt2', [4, 9], ['ad']), 'AD'), 6, 'alt2');
  near(got(ans('fold', [8, 6, 10], ['ce']), 'CE'), 3, 'fold');
  near(got(ans('tri60', [16, 6, 14], ['ef']), 'EF'), 21, 'tri60');
  assert.match(ans('multi', [2, 3, 4, 12]), /54.*36.*27/);
  assert.match(ans('multi', [4, 4, 4, 12]), /\$1\$ 通り/);
  assert.match(ans('multi', [4, 4, 6, 12]), /\$2\$ 通り/);
  assert.match(ans('paper', [1], ['c2']), /√\{2\}/);
  assert.match(ans('paper', [1], ['c4']), /\$2'cm'\$/);
  assert.match(ans('sel', ['2,3,4', '4,6,8', '6,9,12']), /アとイとウ/);
});
/* ---- 見直しで見つかったまちがいを、くり返さないための検査 ---- */

test('ふつうの数なのに「図がつぶれる」と断らない', () => {
  const ok = (k: string, x: string[], o: string[] = []): void => verify(vals(k, x, o), solveOf(theme, k, x, o).answer);
  ok('eq60', ['12', '2']);
  ok('eq60', ['8', '2']);
  ok('eq60', ['12', '3']);
  ok('alt2', ['5', '5'], ['ad']);
  ok('alt2', ['6', '6'], ['ab']);
  ok('tri60', ['4', '4', '4'], ['ef']);
  ok('sq', ['2', '4', '0.5']);
});
test('となり合う辺の比で解いたときも、たしかめの比は △ABC のほうが先', () => {
  for (const s of ['bc', 'ca', 'ef', 'fd']) {
    const c = (solveOf(theme, 'rat', [10, 5, 4], [s, 'side']).check ?? '').replace(/\$/g, '');
const m = /AB:DE=([\d:=.]+)、(\w\w):(\w\w)=([\d:=.]+)。/.exec(c);
    assert.ok(m, c);
    assert.ok(/[ABC]{2}/.test(m[2]) && /[DEF]{2}/.test(m[3]), c);
    for (const r of [m[1], m[4]].flatMap((x) => x.split('='))) near(num(r.split(':')[0]) / num(r.split(':')[1]), 2, c);
  }
});
test('たし算の式のまちがいの選択肢は、たまたま正しい答えにならない', () => {
  let n = 0;
  for (const lv of [2, 3, 4])
    for (const { sol } of problems(theme, lv, 60)) {
      const qs = sol.G.flatMap((g) => g.quiz ?? []);
      const x = qs.filter((q) => (q.q ?? '').startsWith('$x$ の値')).map((q) => num(q.ok.replace(/\$|x=|'[a-z]+'/g, '')));
      for (const g of qs.flatMap((q) => q.ng)) {
        const m = /^\$x\+([^=$]+)=([^+$]+)\+([^$]+)\$$/.exec(g.a);
        if (!m) continue;
        n++;
        const w = num(m[2]) + num(m[3]) - num(m[1]);
        assert.ok(x.length > 0 && x.every((v) => Math.abs(v - w) > 1e-9), `${g.a} が正解と同じ解になる`);
      }
    }
  assert.ok(n > 20, `調べた選択肢が少ない：${n}`);
});
test('問題の文に、同じ長さを2回書かない', () => {
  for (const k of theme.kinds)
    for (const v of k.ex) {
      const t = theme.read({ ...v, f: [...v.f], o: [...v.o] }).ask.text ?? '';
      const len = [...t.matchAll(/([A-Z]′?[A-Z]′?)=[\d.]+/g)].map((m) => m[1]);
      assert.equal(new Set(len).size, len.length, `${v.k}：${t}`);
    }
});
test('解けない数は、わけを言って断る', () => {
  throwsUser(theme, 'para', ['9', '6', '4'], ['ab', 'de'], 'AB より短く');
  throwsUser(theme, 'hour', ['5', '5', '4'], ['ab'], '合同');
  throwsUser(theme, 'alt', ['5', '6', '7'], ['ad'], '90°');
  throwsUser(theme, 'fold', ['8', '5', '10'], ['ce'], '重なりません');
  throwsUser(theme, 'tri60', ['8', '3', '6'], ['ce'], '重なりません');
  throwsUser(theme, 'share', ['4', '9'], ['ac', 'dc'], 'たし算');
  throwsUser(theme, 'rar', ['9', '12', '4', '5', '12'], [], '見つかりません');
  throwsUser(theme, 'sq', ['2', '6', '6'], [], '外に');
  throwsUser(theme, 'cond', ['1', '2', '5', '2', '4', '10'], ['s0', 's1', 's2', 's0', 's1', 's2'], 'かけません');
  throwsUser(theme, 'cond', ['6', '6', '50', '6', '6', '50'], ['s0', 's0', 'a0', 's0', 's2', 'a0'], '2回');
  throwsUser(theme, 'cond', ['5', '8', '40', '10', '16', '40'], ['s0', 's1', 'a0', 's0', 's1', 'a0'], '間の角');
  throwsUser(theme, 'multi', ['1', '2', '4', '8'], [], '三角形ができません');
  throwsUser(theme, 'sel', ['1,2,5', '2,3,4', '4,5,6'], [], '三角形ができません');
  throwsUser(theme, 'pf', [], ['para', 'prod'], 'かけ算');
  throwsUser(theme, 'name', [], ['d', 'd', 'e'], '1回ずつ');
  throwsUser(theme, 'more', [], ['a', 'a'], '同じもの');
  throwsUser(theme, 'cfind', ['4', '4', '3'], ['same'], '平行');
  throwsUser(theme, 'map', ['20', '35', '1.5', '10'], [], '縮尺');
  throwsUser(theme, 'cen', ['1', '3', '4', '3'], ['same'], '重なります');
  throwsUser(theme, 'grid', ['5', '1', '3'], ['h2'], 'わりきれる');
});

/* でたらめな入力をためす道具（scripts/fuzz.ts）が見つけて、直したもの。また同じ所がこわれたら、ここで気づけるようにする */
test('similar：でたらめな入力で見つけた不具合が、もどっていない', () => {
  const ok = (k: string, f: string[], o: string[] = []): void => assert.deepEqual(lintVals(theme, vals(k, f, o)).problems, [], `${k} ${f.join(' ; ')}`);
  ok('multi', ['2', '2', '2', '2']); // なぜ？の動く図が、1枚だけだった
  /* 長さ・角の大きさ・頂点の名前が、かさなっていた */
  ok('ratq', ['6', '10', '3', '100', '85', '48'], ['bc']);
  ok('cond', ['6', '12', '40', '21', '10', '40'], ['s1', 's2', 'a2', 's0', 'a2', 'a1']);
  ok('river', ['14', '8', '7']);
  ok('wall', ['1', '1.5', '6', '12.75']);
  ok('shad', ['12.75', '2', '12'], ['pole']);
  ok('cen', ['2', '4', '3', '3'], ['same']);
  ok('cen', ['[1/2]', '4', '8', '6'], ['same']);
});
