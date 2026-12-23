/* 「問題を入力」に、いろいろな数や式を大量に入れてみて、解けるか・やさしく断るかを確かめる道具。
 *
 *   node scripts/fuzz.ts linear            型ごとに 200 個ためす
 *   node scripts/fuzz.ts linear -n 1000    数をふやす        -s 名前  ちがう入力にする      -k 型  その型だけ
 *   node scripts/fuzz.ts linear --say      断った文も、種類ごとに1つずつ見せる
 *
 * 入れるものは、型の例と、レベルの問題をもとにして、数を取りかえたり、式を少しこわしたりして作る（その欄で打てる字だけを使う）。
 * 見つけるもの：
 *   落ちた    UserError いがいの例外（画面では「うまく解けませんでした」になってしまう）
 *   くずれた  解けたが、共通の約束（lint）を守れていない（はみ出し・文字の重なり・おかしな文字）か、＝でつながる行の値が変わっている
 *   おそい    1問に 0.8 秒より長くかかる（打つたびに図を作るので、スマホでは固まって見える） */
import { UserError } from '../src/core/step.ts';
import { encodeVals } from '../src/kit/codec.ts';
import { lintVals } from '../src/kit/lint.ts';
import { makeTools, seeded } from '../src/kit/rng.ts';
import type { FieldDef, Kind, Theme } from '../src/kit/theme.ts';
import { nodesOf, nodesStr, type Vals } from '../src/kit/vals.ts';
import { brokenEqs, brokenRows } from './rows.ts';

const args = process.argv.slice(2);
const flag = (n: string, d: string): string => (args.includes(n) ? (args[args.indexOf(n) + 1] ?? d) : d);
const id = args.find((a, i) => !a.startsWith('-') && !['-n', '-s', '-k'].includes(args[i - 1]));
if (!id) throw new Error('単元の id を書いてください（例：node scripts/fuzz.ts linear）');
const N = Number(flag('-n', '200')),
  seed = flag('-s', 'fz'),
  only = flag('-k', ''),
  say = args.includes('--say');
const { theme } = (await import(`../src/steps/${id}/theme.ts`)) as { theme: Theme };

/** その欄で打てる字だけでできているか */
function typed(s: string, d: FieldDef): boolean {
  const ops = d.ops ?? '+-*/.';
  const keys = new Set<string>(d.keys ?? []);
  for (const m of s.replace(/−/g, '-').matchAll(/[^0-9 {}]/g)) {
    const c = m[0];
    if ('+-.'.includes(c) && !ops.includes(c)) return false;
    if (c === '×' && !ops.includes('*')) return false;
    if (c === '÷' && !ops.includes('/')) return false;
    if ('[]/'.includes(c) && !keys.has('frac')) return false;
    if ('()'.includes(c) && !keys.has('paren')) return false;
    if (c === '^' && !keys.has('sq') && !keys.has('pow')) return false;
    if (c === '√' && !keys.has('root')) return false;
    if (/[a-zπ,:=]/.test(c) && !keys.has(c)) return false;
  }
  return true;
}
const NUMS = ['0', '1', '-1', '2', '-2', '3', '-3', '4', '5', '-5', '6', '7', '8', '9', '10', '12', '-12', '15', '20', '24', '25', '30', '36', '45', '48', '60', '72', '90', '99', '100', '120', '144', '180', '200', '360', '999', '1000', '12345', '1000000', '0.5', '-0.5', '1.5', '2.5', '0.25', '3.14', '0.01', '12.75', '[1/2]', '-[1/2]', '[1/3]', '[2/3]', '-[3/4]', '[5/2]', '[7/3]', '[11/12]', '[0/3]', '[4/2]', '007', '1.', '.5'];
const ODD = ['', '-', '+', '--3', '3-', '×', '()', '(', ')', '1.2.3', '[/]', '[1/0]', '0.0', '-0', '99999999999', '123456789.123'];

function* inputs(k: Kind): Generator<Vals> {
  const r = seeded(`${seed}/${id}/${k.k}`);
  const int = (n: number): number => Math.floor(r() * n),
    pick = <T>(a: readonly T[]): T => a[int(a.length)];
  /* もとにする問題：例と、4つのレベルで出たもの */
  const base: Vals[] = [...k.ex];
  for (let i = 0; i < 240 && base.length < 40; i++) {
    const v = theme.make(1 + (i % 4), makeTools(seeded(`${seed}/base/${i}`)));
    if (v.k === k.k) base.push(v);
  }
  /** 欄の中身を、1か所だけ変える */
  const change = (s: string): string => {
    const nums = [...s.matchAll(/\d+(?:\.\d+)?/g)];
    switch (int(9)) {
      case 0:
      case 1:
      case 2: {
        if (!nums.length) return pick(NUMS);
        const m = pick(nums);
        const v = r() < 0.5 ? String(Math.max(0, Number(m[0]) + int(7) - 3)) : pick(NUMS.filter((x) => /^\d+(\.\d+)?$/.test(x)));
        return s.slice(0, m.index) + v + s.slice(m.index + m[0].length);
      }
      case 3:
        return s.startsWith('-') ? s.slice(1) : `-${s}`;
      case 4:
        return s.replace(/[+-]/g, (c) => (r() < 0.5 ? c : c === '+' ? '-' : '+'));
      case 5: {
        const i = int(s.length + 1);
        return s.slice(0, i) + s.slice(i + 1);
      }
      case 6:
        return r() < 0.35 ? pick(ODD) : pick(NUMS);
      case 7:
        return nums.length ? s.replace(nums[0][0], pick(NUMS)) : s + pick(NUMS);
      default:
        return pick(NUMS);
    }
  };
  for (let i = 0; i < N; i++) {
    const v = pick(base);
    const f = v.f.map(nodesStr);
    if (f.length) {
      const how = r();
      if (how < 0.5) {
        const j = int(f.length);
        f[j] = change(f[j]);
      } else if (how < 0.65) {
        const a = int(f.length),
          b = int(f.length);
        [f[a], f[b]] = [f[b], f[a]];
      } else if (how < 0.9) for (let j = 0; j < f.length; j++) if (r() < 0.6) f[j] = change(f[j]);
      if (how > 0.93) f.fill(f[0]);
    }
    const o = v.o.map((x, j) => (r() < 0.35 && k.o?.[j] ? pick(k.o[j].items).v : x));
    if (!f.every((s, j) => typed(s, k.f[j]))) continue;
    try {
      yield { k: k.k, f: f.map(nodesOf), o };
    } catch {
      /* 打てない形になったものは、とばす */
    }
  }
}

interface Hit {
  n: number;
  msg: string;
  at: string;
}
const add = (m: Map<string, Hit>, key: string, msg: string, at: string): void => {
  const h = m.get(key);
  if (h) h.n++;
  else m.set(key, { n: 1, msg, at });
};
const show = (v: Vals): string => `-k ${v.k} ${v.f.map((x) => `'${nodesStr(x)}'`).join(' ')} ${v.o.map((x) => `:${x}`).join(' ')}`.trim();
const crash = new Map<string, Hit>(),
  broken = new Map<string, Hit>(),
  slow = new Map<string, Hit>(),
  said = new Map<string, Hit>();
let all = 0,
  ok = 0;
for (const k of theme.kinds) {
  if (only && k.k !== only) continue;
  for (const v of inputs(k)) {
    all++;
    const t0 = performance.now();
    try {
      const { problems, sol } = lintVals(theme, v);
      ok++;
      for (const b of brokenRows(sol, `${id}.${k.k}`).bad) problems.push(`${b.where}：＝でつながっていない →「${b.say}」`);
      for (const b of brokenEqs(sol, `${id}.${k.k}`).bad) problems.push(`${b.where}：${b.say}`);
      for (const p of problems) if (!/^型「|共有コードが長すぎる/.test(p)) add(broken, `${k.k}/${p.replace(/「[^」]*」/g, '「」').replace(/[0-9.]+/g, '#')}`, p, `${show(v)}   ?q=${encodeVals(v)}`);
    } catch (e) {
      if (e instanceof UserError) add(said, `${k.k}/${e.message.replace(/[0-9.−-]+/g, '#')}`, e.message, show(v));
      else add(crash, `${k.k}/${String((e as Error).message).replace(/[0-9.]+/g, '#').slice(0, 60)}`, `${(e as Error).message}`.slice(0, 160), `${show(v)}   ${(((e as Error).stack ?? '').split('\n').find((l) => l.includes('src/')) ?? '').trim().replace(/^.*src\//, 'src/').replace(/\)$/, '')}`);
    }
    const ms = performance.now() - t0;
    if (ms > 800) add(slow, k.k, `${Math.round(ms)}ms`, show(v));
  }
}
const list = (title: string, m: Map<string, Hit>, max: number): void => {
  if (!m.size) return;
  console.log(`\n■ ${title}（${m.size}種類）`);
  [...m.values()].sort((a, b) => b.n - a.n).slice(0, max).forEach((h) => console.log(`  ${h.n}回　${h.msg}\n       ${h.at}`));
  if (m.size > max) console.log(`  ……ほか ${m.size - max} 種類`);
};
console.log(`${id}：${all}個ためして、解けた ${ok}・断った ${[...said.values()].reduce((s, h) => s + h.n, 0)}・落ちた ${[...crash.values()].reduce((s, h) => s + h.n, 0)}・くずれた ${broken.size}種類・おそい ${slow.size}種類`);
list('落ちた', crash, 20);
list('くずれた', broken, 30);
list('おそい', slow, 10);
if (say) list('断った文', said, 200);
