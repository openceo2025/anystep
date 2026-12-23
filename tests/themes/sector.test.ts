/* 円とおうぎ形：答えを、公式とは別の方法で確かめる。
 *   面積   … 図形を細かいますに分けて、「中に入っているます」を数える（円の面積の公式は使わない）
 *   長さ   … 曲がった線を、短いまっすぐな線にこまかく分けて、たし合わせる
 *   ころがる・しばる・つなぐ … 点を本当に動かす／いちばん短い道をはかる */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { lintVals } from '../../src/kit/lint.ts';
import { makeTools, seeded } from '../../src/kit/rng.ts';
import { nodesStr, vals, type Vals } from '../../src/kit/vals.ts';
import { theme } from '../../src/steps/sector/theme.ts';
import { checkTheme, mathIn, problems, solveOf, throwsUser } from '../theme-kit.ts';

checkTheme(theme);

type P = [number, number];
/** 記法の式を、JavaScript の数にする */
function js(s: string): number {
  const t = s
    .replace(/∠[A-Z]+=/, '')
    .replace(/'(cm|m)'(\^2)?/g, '')
    .replace(/°/g, '')
    .replace(/−/g, '-')
    .replace(/\[([^[\]/]+)\/([^[\]/]+)\]/g, '(($1)/($2))')
    .replace(/([\d)])π/g, '$1*Math.PI')
    .replace(/(^|[^.\w])π/g, '$1Math.PI');
  return Number(new Function(`return ${t}`)());
}
const N = 420;
/** 四角い範囲を N×N のますに分けて、中に入っている分の面積を数える */
function area(inside: (x: number, y: number) => boolean, x0: number, x1: number, y0: number, y1: number): number {
  let n = 0;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (inside(x0 + ((x1 - x0) * (i + 0.5)) / N, y0 + ((y1 - y0) * (j + 0.5)) / N)) n++;
  return (n * (x1 - x0) * (y1 - y0)) / (N * N);
}
/** 点の動き（0〜1）の道のりを、短い線をたして求める */
function length(at: (t: number) => P, n = 4000): number {
  let s = 0,
    a = at(0);
  for (let i = 1; i <= n; i++) {
    const b = at(i / n);
    s += Math.hypot(b[0] - a[0], b[1] - a[1]);
    a = b;
  }
  return s;
}
const R = Math.PI / 180;
const arc = (cx: number, cy: number, r: number, a0: number, a1: number): number => length((t) => [cx + r * Math.cos((a0 + (a1 - a0) * t) * R), cy + r * Math.sin((a0 + (a1 - a0) * t) * R)]);
const deg = (x: number, y: number): number => ((Math.atan2(y, x) / R) % 360 + 360) % 360;
const inSec = (x: number, y: number, r: number, a: number): boolean => Math.hypot(x, y) <= r && deg(x, y) <= a;
const secArea = (r: number, a: number): number => area((x, y) => inSec(x, y, r, a), -r, r, -r, r);
const turnBy = (p: P, c: P, a: number): P => {
  const [s, k] = [Math.sin(a * R), Math.cos(a * R)],
    [x, y] = [p[0] - c[0], p[1] - c[1]];
  return [c[0] + x * k - y * s, c[1] + x * s + y * k];
};
/** 図形を右へころがして、点 A の道のりを、はかる（中心は、そのときいちばん右下のかど） */
function rollA(ps: P[], a: number, times: number): number {
  let s = 0;
  for (let i = 0; i < times; i++) {
    const c = ps.filter((p) => Math.abs(p[1]) < 1e-6).sort((p, q) => q[0] - p[0])[0];
    const A = ps[0];
    s += length((t) => turnBy(A, c, -a * t));
    ps = ps.map((p) => turnBy(p, c, -a));
  }
  return s;
}

/** 問題の数だけから、答えを別の方法で出す。null は、数でくらべない型 */
function truth(v: Vals): number | null {
  const f = v.f.map((x) => js(nodesStr(x))),
    [a, b, c] = f,
    o = v.o;
  switch (v.k) {
    case 'circ': {
      const r = o[0] === 'd' ? a / 2 : a;
      return o[1] === 'len' ? arc(0, 0, r, 0, 360) : secArea(r, 360);
    }
    case 'cback': {
      /* 周や面積が a になる半径を、はさみうちでさがす */
      let [lo, hi] = [0, 1000];
      const g = (r: number): number => (o[0] === 'len' ? length((t) => [r * Math.cos(360 * t * R), r * Math.sin(360 * t * R)], 720) : 0.5 * r * length((t) => [r * Math.cos(360 * t * R), r * Math.sin(360 * t * R)], 720));
      for (let i = 0; i < 50; i++) {
        const m = (lo + hi) / 2;
        if (g(m) < a) lo = m;
        else hi = m;
      }
      return o[1] === 'r' ? lo : o[1] === 'd' ? 2 * lo : o[1] === 'area' ? secArea(lo, 360) : arc(0, 0, lo, 0, 360);
    }
    case 'chord': {
      if (o[0] === 'tan') return a;
      let m = 0;
      for (let t = 0; t <= 360; t++) m = Math.max(m, Math.hypot(a * Math.cos(t * R) - a, a * Math.sin(t * R)));
      return m;
    }
    case 'tang': {
      /* 座標をとって、角を本当にはかる */
      const at = (p: P, q: P, s: P): number => {
        const d = Math.abs(deg(p[0] - q[0], p[1] - q[1]) - deg(s[0] - q[0], s[1] - q[1]));
        return Math.min(d, 360 - d);
      };
      const A: P = [Math.cos(a * R), Math.sin(a * R)];
      if (o[0] === 'apo') return at(A, [1 / Math.cos(a * R), 0], [0, 0]);
      if (o[0] === 'oab') return at([0, 0], A, [1, 0]);
      const h = (a / 2) * R,
        T: P = [1 / Math.cos(h), 0];
      return at([Math.cos(h), Math.sin(h)], T, [Math.cos(h), -Math.sin(h)]);
    }
    case 'div':
      return (360 / a) * b;
    case 'part':
      return secArea(1, a) / secArea(1, 360);
    case 'arc':
      return o[0] === 'area' ? secArea(a, b) : arc(0, 0, a, 0, b) + (o[0] === 'per' ? 2 * a : 0);
    case 'prop':
      return (b / a) * c;
    case 'cen':
      return o[0] === 'arc' ? (b / arc(0, 0, a, 0, 360)) * 360 : (b / secArea(a, 360)) * 360;
    case 'rad':
      return o[0] === 'arc' ? b / arc(0, 0, 1, 0, a) : Math.sqrt(b / secArea(1, a));
    case 'sl':
      return secArea(b, (a / b) * (1 / R));
    case 'sla':
      return arc(0, 0, a, 0, (b / secArea(a, 360)) * 360);
    case 'slr': {
      const r = (2 * b) / a;
      assert.ok(Math.abs(secArea(r, a / r / R) - b) < 0.01 * b, '弧と面積が合わない');
      return o[0] === 'r' ? r : a / r / R;
    }
    case 'fig': {
      const s = o[0],
        h = a / 2;
      if (o[1] === 'per')
        return s === 'leaf' ? arc(0, 0, a, 0, 90) + arc(a, a, a, 180, 270) : s === 'corner' ? 2 * a + arc(0, 0, a, 0, 90) : s === 'four' ? 4 * arc(0, 0, h, 0, 90) : s === 'wave' ? arc(0, 0, h, 0, 180) + 2 * arc(0, 0, h / 2, 0, 180) : s === 'qsemi' ? a + arc(0, 0, a, 0, 90) + arc(h, 0, h, 0, 180) : 3 * arc(0, 0, a, 0, 60);
      const q = (x: number, y: number, r: number): boolean => Math.hypot(x, y) <= r;
      if (s === 'leaf') return area((x, y) => q(x, y, a) && q(x - a, y - a, a), 0, a, 0, a);
      if (s === 'corner') return area((x, y) => !q(x, y, a), 0, a, 0, a);
      if (s === 'four') return area((x, y) => !q(x, y, h) && !q(x - a, y, h) && !q(x, y - a, h) && !q(x - a, y - a, h), 0, a, 0, a);
      if (s === 'segm') return area((x, y) => q(x, y, a) && x + y >= a, 0, a, 0, a);
      if (s === 'qsemi') return area((x, y) => q(x, y, a) && !q(x - h, y, h), 0, a, 0, a);
      /* B が原点。対角線 AC の下で半円の外（左）と、対角線の上で半円の中（右） */
      if (s === 'diag') return area((x, y) => (x + y <= a && !q(x - h, y, h) && x <= h) || (x + y >= a && q(x - h, y, h)), 0, a, 0, a);
      /* C が原点。上の大きい半円から左の半円をとり、右の下に半円をつける */
      return area((x, y) => (y >= 0 ? q(x, y, h) && !q(x + h / 2, y, h / 2) : q(x - h / 2, y, h / 2)), -h, h, -h, h);
    }
    case 'semi': {
      const r = (a + b) / 2;
      if (o[0] === 'per') return arc(0, 0, r, 0, 180) + arc(0, 0, a / 2, 0, 180) + arc(0, 0, b / 2, 0, 180);
      return area((x, y) => Math.hypot(x - r, y) <= r && Math.hypot(x - a / 2, y) > a / 2 && Math.hypot(x - a - b / 2, y) > b / 2, 0, 2 * r, 0, r);
    }
    case 'turn': {
      if (o[0] === 'per') return 2 * arc(0, 0, a / 2, 0, 180) + arc(0, 0, a, 0, b);
      /* まわしている間に半円が通った所から、はじめの半円をのぞく */
      const half = (x: number, y: number): boolean => y >= 0 && Math.hypot(x - a / 2, y) <= a / 2;
      const [s, k] = [Math.sin(b * R), Math.cos(b * R)];
      return area((x, y) => !half(x, y) && (inSec(x, y, a, b) || half(x * k + y * s, y * k - x * s)), -a, a, 0, 2 * a);
    }
    case 'track': {
      const r = a / 2;
      if (o[0] === 'per') return 2 * b + 2 * arc(0, 0, r, -90, 90);
      return area((x, y) => Math.abs(y) <= r && (Math.abs(x) <= b / 2 || Math.hypot(Math.abs(x) - b / 2, y) <= r), -b / 2 - r, b / 2 + r, -r, r);
    }
    case 'ring':
      if (o[0] === 'per') return arc(0, 0, a, 0, c) + arc(0, 0, b, 0, c) + (c === 360 ? 0 : 2 * (a - b));
      return area((x, y) => inSec(x, y, a, c) && Math.hypot(x, y) > b, -a, a, -a, a);
    case 'belt': {
      /* ぴったりしばった長さ ＝ どの向きから見た「はば」も、向きについて平均したもの（コーシーの公式） */
      const n = Number(o[0].slice(1));
      const cs: P[] = n === 2 ? [[0, 0], [2, 0]] : n === 3 ? [[0, 0], [2, 0], [1, Math.sqrt(3)]] : [[0, 0], [2, 0], [2, 2], [0, 2]];
      let s = 0;
      for (let i = 0; i < 3600; i++) s += Math.max(...cs.map(([x, y]) => a * (x * Math.cos((i / 10) * R) + y * Math.sin((i / 10) * R)))) + a;
      return (s * 2 * Math.PI) / 3600;
    }
    case 'roll':
      return rollA([[0, a], [0, 0], [b, 0], [b, a]], 90, 4);
    case 'rollt':
      return rollA([[0, 0], [a, 0], [a / 2, (a * Math.sqrt(3)) / 2]], 120, 2);
    case 'around': {
      const far = (x: number, y: number): number => Math.hypot(Math.max(0, Math.abs(x) - c / 2), Math.max(0, Math.abs(y) - b / 2));
      const [X, Y] = [c / 2 + 2 * a, b / 2 + 2 * a];
      if (o[0] === 'area') return area((x, y) => far(x, y) > 0 && far(x, y) <= 2 * a, -X, X, -Y, Y);
      /* 中心の道：四角形の中から見た各方向で、きょりがちょうど a の所をさがして、つなぐ */
      return length((t) => {
        const [k, s] = [Math.cos(2 * Math.PI * t), Math.sin(2 * Math.PI * t)];
        let [lo, hi] = [0, b + c + 2 * a];
        for (let i = 0; i < 40; i++) {
          const m = (lo + hi) / 2;
          if (far(m * k, m * s) < a) lo = m;
          else hi = m;
        }
        return [lo * k, lo * s];
      }, 3000);
    }
    case 'rope': {
      /* P が原点、小屋は左上。小屋をよけた、いちばん短い道のりが、ロープより短い所 */
      const way = (x: number, y: number): number => {
        if (x > 0 || y < 0) return Math.hypot(x, y);
        const left = x < -b ? b + Math.hypot(x + b, y) : Infinity,
          top = y > a ? a + Math.hypot(x, y - a) : Infinity;
        return Math.min(left, top);
      };
      return area((x, y) => way(x, y) <= c, -c, c, -c, c);
    }
  }
  return null;
}
const same = (got: number, want: number, msg: string): void => assert.ok(Math.abs(got - want) <= 0.006 * Math.max(1, Math.abs(want)), `${msg}：${got} のはずが、別の計算では ${want}`);
const ansOf = (s: string): number => js(mathIn(s)[0]);

test('sector：入力の型の例が、別の計算と合う', () => {
  const kinds = new Set<string>();
  for (const k of theme.kinds)
    for (const e of k.ex) {
      const w = truth(e);
      if (w === null) continue;
      kinds.add(e.k);
      same(ansOf(theme.solve(theme.read(e)).answer), w, `${e.k} ${e.f.map(nodesStr).join()} ${e.o.join()}`);
    }
  /* ことば（word）と作図（draw）のほかは、ぜんぶ数で確かめている */
  assert.equal(kinds.size, theme.kinds.length - 2);
});

for (const lv of [1, 2, 3, 4])
  test(`sector：レベル${lv} の答えが、別の計算と合う`, () => {
    const done = new Set<string>();
    for (const { v, sol, code } of problems(theme, lv, 200, 'truth')) {
      if (done.has(code)) continue;
      done.add(code);
      const w = truth(v);
      if (w !== null) same(ansOf(sol.answer), w, `?q=${code}`);
    }
  });

test('sector：問いの正解と同じ値が、まちがいの選択肢に入っていない', () => {
  const val = (s: string): number | null => {
    try {
      const n = js(s.replace(/#[a-z]\{([^{}]*)\}/g, '$1').replace(/×/g, '*').replace(/÷/g, '/').replace(/\^2/g, '**2').replace(/(\d)\(/g, '$1*('));
      return Number.isFinite(n) ? n : null;
    } catch {
      return null;
    }
  };
  let n = 0;
  for (const lv of [1, 2, 3, 4])
    for (const { sol, code } of problems(theme, lv, 60, 'quiz'))
      for (const q of sol.G.flatMap((g) => g.quiz ?? [])) {
        const a = val(mathIn(q.ok)[0] ?? q.ok);
        if (a === null) continue;
        for (const x of q.ng) {
          const b = val(mathIn(x.a)[0] ?? x.a);
          n++;
          assert.ok(b === null || Math.abs(a - b) > 1e-9, `?q=${code}：「${q.q}」の「${x.a}」は正解と同じ値`);
        }
      }
  assert.ok(n > 300, `選択肢を調べられていない（${n}）`);
});

test('sector：小数・分数・半円などの、とくべつな数も解ける', () => {
  const eq = (k: string, f: (string | number)[], o: string[], want: number): void => same(ansOf(solveOf(theme, k, f, o).answer), want, `${k} ${f.join()} ${o.join()}`);
  eq('circ', ['0.5'], ['r', 'area'], 0.25 * Math.PI);
  eq('circ', [1], ['r', 'len'], 2 * Math.PI);
  eq('arc', [1, 1], ['arc'], Math.PI / 180);
  eq('arc', [7, 180], ['per'], 7 * Math.PI + 14);
  eq('arc', [6, 359], ['area'], (36 * 359 * Math.PI) / 360);
  eq('arc', ['2.5', 90], ['arc'], 1.25 * Math.PI);
  eq('cback', ['5π'], ['len', 'r'], 2.5);
  eq('fig', [5], ['four', 'area'], 25 - 6.25 * Math.PI);
  eq('belt', ['1.5'], ['n3'], 3 * Math.PI + 9);
  eq('ring', [6, 4, 270], ['area'], 15 * Math.PI);
  eq('ring', [5, 3, 360], ['area'], 16 * Math.PI);
  eq('ring', [5, 3, 360], ['per'], 16 * Math.PI);
  eq('fig', [8], ['qsemi', 'area'], 8 * Math.PI);
  eq('fig', [8], ['qsemi', 'per'], 8 * Math.PI + 8);
  eq('sla', [6, '15π'], [], 5 * Math.PI);
  eq('sla', [2, 'π'], [], Math.PI);
  /* 弧の長さに π がついていない問題（6cm など）も、くらべるだけなら解ける */
  eq('prop', [40, 6, 100], ['arc'], 15);
  eq('rope', [6, 8, 5], [], 18.75 * Math.PI);
  eq('rope', [6, 6, 6], [], 27 * Math.PI);
});

test('sector：できない問題は、やさしい文で断る', () => {
  throwsUser(theme, 'circ', ['0'], ['r', 'len']);
  throwsUser(theme, 'circ', [''], ['r', 'len']);
  throwsUser(theme, 'arc', ['6', '360'], ['arc'], '360');
  throwsUser(theme, 'arc', ['6', '400'], ['area'], '360');
  throwsUser(theme, 'part', ['0']);
  throwsUser(theme, 'cen', ['6', '12π'], ['arc'], '1周');
  throwsUser(theme, 'tang', ['90'], ['apo'], '90°');
  throwsUser(theme, 'tang', ['180'], ['apb'], '180°');
  throwsUser(theme, 'ring', ['4', '6', '90'], ['area'], '短く');
  throwsUser(theme, 'roll', ['3', '4', '6'], [], '対角線');
  throwsUser(theme, 'rope', ['4', '6', '11'], [], '重な');
  throwsUser(theme, 'turn', ['8', '120'], ['area'], '90°');
  throwsUser(theme, 'slr', ['20π', '10π'], ['r'], '1周');
  throwsUser(theme, 'fig', ['10'], ['segm', 'per']);
  throwsUser(theme, 'cback', ['50π'], ['area', 'r']);
});

test('sector：π は文字のまま答える（3.14 にしない）', () => {
  assert.equal(solveOf(theme, 'arc', [6, 120], ['area']).answer, "$12π'cm'^2$");
  assert.equal(solveOf(theme, 'arc', [8, 45], ['per']).answer, "$(2π+16)'cm'$");
  assert.equal(solveOf(theme, 'part', [150]).answer, '$[5/12]$');
});

/* 見直しで見つけた、めずらしい数のときだけ起きるまちがい。同じことが起きないように、数を多くして確かめる */
test('sector：出題は、どれも断られずに読める（各レベル500問）', () => {
  for (const lv of [1, 2, 3, 4])
    for (let i = 0; i < 500; i++) {
      const v = theme.make(lv, makeTools(seeded(`読める${lv}-${i}`)));
      assert.doesNotThrow(() => theme.read(v), `レベル${lv} ${v.k} ${v.f.map(nodesStr).join()} ${v.o.join()}`);
    }
});

test('sector：角の大きさや分数で、図の文字がぶつかって断られない', () => {
  for (let a = 1; a < 180; a++) for (const o of ['oab', 'apb', ...(a < 90 ? ['apo'] : [])]) assert.doesNotThrow(() => theme.read(vals('tang', [a], [o])), `tang ${a} ${o}`);
  for (const a of ['[3/2]', '[4/3]', '[7/2]', '2.5']) {
    for (const s of ['leaf', 'corner', 'four', 'segm', 'diag', 'wave']) assert.doesNotThrow(() => theme.read(vals('fig', [a], [s, 'area'])), `fig ${a} ${s}`);
    for (const d of [30, 72, 120, 270]) for (const w of ['arc', 'area', 'per']) assert.doesNotThrow(() => theme.read(vals('arc', [a, d], [w])), `arc ${a} ${d} ${w}`);
    assert.doesNotThrow(() => theme.read(vals('circ', [a], ['d', 'area'])), `circ ${a}`);
  }
  assert.doesNotThrow(() => theme.read(vals('rope', [1, 20, 20], [])));
});

test('sector：中心角がわからない問題で、読み上げの文が中心角を言わない', () => {
  for (const [k, f, o] of [['sl', ['6π', 9], []], ['slr', ['6π', '27π'], ['r']], ['slr', ['6π', '27π'], ['a']]] as [string, (string | number)[], string[]][]) {
    const sol = solveOf(theme, k, f, o);
    const alt = sol.S[0].fig?.alt ?? '';
    assert.ok(alt.length > 0 && !alt.includes('120'), `${k}：${alt}`);
  }
});

/* でたらめな入力をためす道具（scripts/fuzz.ts）が見つけて、直したもの。また同じ所がこわれたら、ここで気づけるようにする */
test('sector：でたらめな入力で見つけた不具合が、もどっていない', () => {
  const ok = (k: string, f: string[], o: string[] = []): void => assert.deepEqual(lintVals(theme, vals(k, f, o)).problems, [], `${k} ${f.join(' ; ')}`);
  ok('semi', ['0.01', '12'], ['area']); // なぜ？の中の式が、はみ出していた
});
