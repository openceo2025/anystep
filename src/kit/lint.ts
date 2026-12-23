/* 単元が、共通の約束を守っているかを調べる。テスト（tests/themes/）と、scripts/trace.ts から使う。画面には出ない。
 *
 * ここで見るのは「どの単元でも守ること」だけ。答えが正しいかは、単元ごとのテストで、解き方とは別の方法で確かめる。 */
import { THEMES } from '../catalog.ts';
import { sceneProblems, tidy, type Scene } from '../figure/scene.ts';
import { rich, richText } from '../math/m.ts';
import { MAX_CODE, decodeVals, encodeVals } from './codec.ts';
import { lineMinWidth, lineText, type Line } from './line.ts';
import type { KitSolution, Quiz, Theme, Why } from './theme.ts';
import type { Vals } from './vals.ts';
import { numOf } from './value.ts';

/** 1行の幅の上限（em）。幅 320px のスマホで、いちばん小さい文字（11px）でも入る長さ */
export const MAX_EM = 23.5;
/** 「こまかく」の行の数の上限。これより長いと、最後まで見てもらえない */
export const MAX_ROWS = 32;

/** 文章（rich）を調べる */
function checkText(where: string, s: string | undefined, out: string[], o: { empty?: boolean; max?: number } = {}): void {
  if (s === undefined || s === '') {
    if (!o.empty) out.push(`${where}：文が無い`);
    return;
  }
  let t: string;
  try {
    rich(s);
    t = richText(s);
  } catch (e) {
    out.push(`${where}：記法がおかしい「${s}」（${(e as Error).message}）`);
    return;
  }
  const bad = /undefined|NaN|Infinity|null|\[object|\{|\}|\$|\\/.exec(t);
  if (bad && !/[{}]/.test(bad[0])) out.push(`${where}：おかしな文字「${bad[0]}」→「${t}」`);
  if (/-/.test(t.replace(/STEP/g, ''))) out.push(`${where}：半角の - が画面に出る（マイナスは $…$ の中に書くか − を使う）→「${t}」`);
  if (/#[a-g]\{/.test(t)) out.push(`${where}：色ペンの記法が、そのまま画面に出る →「${t}」`);
  if (/<\/?[a-z]/i.test(t)) out.push(`${where}：HTML は書けない →「${t}」`);
  const tsu = /(?:^|[^0-9.])[1-9][0-9]+ ?つ(?=分|の|に|を|が|は|で|と|ず|あ|$|[、。）])/.exec(t);
  if (tsu) out.push(`${where}：10以上の数に「つ」がついている（「個」にする）→「${t}」`);
  if (o.max && [...t].length > o.max) out.push(`${where}：長すぎる（${[...t].length}字、${o.max}字まで）→「${t}」`);
}
/** かっこの外の = で分ける */
function sidesOf(s: string): string[] {
  const out = [''];
  let depth = 0;
  for (const c of s) {
    if ('([{'.includes(c)) depth++;
    else if (')]}'.includes(c)) depth--;
    if (c === '=' && !depth) out.push('');
    else out[out.length - 1] += c;
  }
  return out;
}
/** 文に出てくる「数だけの等式」が、左右で等しいか。
 *  計算の説明で「2−7＝5」のように符号がぬけていても、式の行は正しいので、答えのテストでは見つからない。
 *  わざと合わない形は見ない：単位をかえる式（1m＝100cm）、あまりのあるわり算（9÷4＝2 あまり 1）、
 *  成り立たないことを言う式（0＝−4）。√ と π は、およその値で書くことがあるので、ゆるく見る */
function checkEqual(where: string, s: string | undefined, out: string[]): void {
  /* 長い式は、折り返せるように「$…$$−…$」と切って書くことがある。1つの式にもどしてから見る */
  for (const m of (s ?? '').replace(/\$\s*\$(?=\s*[-+×÷])/g, '').matchAll(/\$([^$]+)\$/g)) {
    const t = m[1];
    if (!t.includes('=') || /["'≒≠<>≦≧]/.test(t)) continue;
    const v = sidesOf(t).map((x) => ({ x, n: x.trim() ? numOf(x) : null }));
    for (let i = 1; i < v.length; i++) {
      const a = v[i - 1],
        b = v[i];
      if (a.n === null || b.n === null) continue;
      if (!/[-+×÷/√^(]/.test(a.x.replace(/^\s*-/, '')) && !/[-+×÷/√^(]/.test(b.x.replace(/^\s*-/, ''))) continue;
      if (a.x.includes('÷') && b.n === Math.floor(a.n)) continue;
      const near = /[√π]/.test(t) ? 1e-3 : 1e-6;
      if (Math.abs(a.n - b.n) > near * Math.max(1, Math.abs(a.n), Math.abs(b.n))) out.push(`${where}：式の左と右の値がちがう →「${richText(`$${t}$`)}」`);
    }
  }
}
function checkLines(where: string, ls: readonly Line[], out: string[]): void {
  ls.forEach((l, i) => {
    if (l.kind === 'text') {
      checkText(`${where} の文`, l.t, out);
      return;
    }
    const w = lineMinWidth(l),
      t = lineText(l);
    if (w > MAX_EM) out.push(`${where} の ${i + 1}行目：長すぎる（${w.toFixed(1)}em、${MAX_EM}em まで）→「${t}」`);
    if (/undefined|NaN|Infinity|null/.test(t)) out.push(`${where} の ${i + 1}行目：おかしな文字 →「${t}」`);
  });
}
function checkScene(where: string, s: Scene, out: string[]): void {
  for (const p of sceneProblems(s)) out.push(`${where}：${p}`);
  if (!s.alt) out.push(`${where}：図の alt（どんな図かの文）が無い`);
  else if (/\$|\*\*|#[a-g]\{|undefined|NaN|\[object/.test(s.alt)) out.push(`${where}：alt に記法や、おかしな文字が残っている（ただの文字で書く）→「${s.alt}」`);
}
function checkWhy(where: string, w: Why, out: string[]): void {
  checkText(`${where} の なぜ？ の題`, w.title, out, { max: 34 });
  checkText(`${where} の なぜ？ のきまり`, w.rule, out, { max: 90 });
  checkText(`${where} の なぜ？ の注意`, w.warn, out, { empty: true });
  checkEqual(`${where} の なぜ？ のきまり`, w.rule, out);
  if (!w.blocks.length) out.push(`${where} の なぜ？：中身（式・図・文）が無い`);
  w.blocks.forEach((b, i) => {
    const n = `${where} の なぜ？ ${i + 1}つめ`;
    checkEqual(n, 'text' in b ? b.text : b.note, out);
    if ('text' in b) checkText(n, b.text, out);
    else {
      checkText(`${n} の説明`, b.note, out, { empty: true });
      if ('lines' in b) checkLines(n, Array.isArray(b.lines) ? b.lines : [b.lines], out);
      else if ('fig' in b) checkScene(n, b.fig, out);
      else if (!('play' in b) || !Array.isArray(b.play)) out.push(`${n}：使えない部品（${Object.keys(b).join('・')}）。text・lines・fig・play のどれかで書く`);
      else {
        if (b.play.length < 2) out.push(`${n}：play は2枚より多く`);
        b.play.forEach((s, j) => checkScene(`${n} の ${j + 1}枚目`, s, out));
      }
    }
  });
}
function checkQuiz(where: string, q: Quiz, out: string[]): void {
  checkText(`${where} の問い`, q.q ?? '次の行は、どれ？', out, { max: 44 });
  checkText(`${where} の正解`, q.ok, out);
  checkText(`${where} の good`, q.good, out, { empty: true });
  for (const s of [q.q, q.ok, q.good]) checkEqual(`${where} の問い`, s, out);
  if (q.ng.length < 1 || q.ng.length > 3) out.push(`${where}：まちがいの選択肢は1〜3つ（いま ${q.ng.length}）`);
  const seen = new Set<string>();
  try {
    seen.add(richText(q.ok));
  } catch {
    /* 上で報告ずみ */
  }
  q.ng.forEach((n, i) => {
    checkText(`${where} のまちがい${i + 1}`, n.a, out);
    checkText(`${where} のまちがい${i + 1} の一言`, n.why, out);
    try {
      const t = richText(n.a);
      if (seen.has(t)) out.push(`${where}：同じ選択肢が2つある「${t}」`);
      seen.add(t);
    } catch {
      /* 上で報告ずみ */
    }
  });
}

/** 1問の解き方を調べる */
export function lintSolution(sol: KitSolution): string[] {
  const out: string[] = [];
  const { S, G } = sol;
  if (!S.length) return ['行が1つもない'];
  const rows = S.filter((s) => !s.mid).length;
  if (rows > MAX_ROWS) out.push(`行が多すぎる（${rows}行、${MAX_ROWS}行まで）`);
  if (G.length < 2) out.push('手が1つもない');
  let g = 0;
  const hasFig = !!S[0].fig;
  S.forEach((s, i) => {
    const w = `${i + 1}行目「${s.label}」`;
    if (s.g < g || s.g > g + 1) out.push(`${w}：まとまりの番号がとんでいる`);
    g = s.g;
    if (s.mid) return;
    checkText(`${w} の名前`, s.label, out, { max: 18 });
    if (/\$/.test(s.label)) out.push(`${w}：名前に $…$ は使えない`);
    checkText(`${w} の説明`, s.desc, out);
    checkEqual(`${w} の説明`, s.desc, out);
    if (!s.lines.length && !s.fig) out.push(`${w}：式も図も無い`);
    checkLines(w, s.lines, out);
    if (s.fig) {
      checkScene(`${w} の図`, s.fig, out);
      if (!hasFig) out.push(`${w}：とちゅうから図が出ている（はじめの行 start にも図をつける）`);
    }
    if (s.tween) for (const t of [0, 0.5, 1]) for (const p of sceneProblems(s.tween(t))) if (!p.includes('重なる')) out.push(`${w} の動き t=${t}：${p}`);
    if (s.why) checkWhy(w, s.why, out);
  });
  G.forEach((x, i) => {
    const w = `まとまり${i}「${x.label}」`;
    if (!S.some((s) => s.g === i && !s.mid)) out.push(`${w}：行が無い`);
    checkText(`${w} の名前`, x.label, out, { max: 18 });
    if (/\$/.test(x.label)) out.push(`${w}：名前に $…$ は使えない`);
    checkText(`${w} の目的`, x.goal, out, { max: 40 });
    checkText(`${w} の説明`, x.desc, out);
    for (const s of [x.goal, x.desc]) checkEqual(w, s, out);
    x.quiz?.forEach((q, j) => checkQuiz(`${w} の問い${j + 1}`, q, out));
  });
  /* 「なぜ？」は、この教材のいちばんの売り。手のまとまりの半分より多くにつける */
  const why = G.filter((_, i) => i > 0 && S.some((s) => s.g === i && s.why)).length;
  if (why * 2 < G.length - 1) out.push(`「なぜ？」が少ない（${G.length - 1}まとまりのうち ${why}）`);
  const asks = G.filter((x) => x.quiz?.length).length;
  if (!asks) out.push('やってみるの問いが1つも無い');
  checkText('答え', sol.answer, out);
  checkText('たしかめ', sol.check, out);
  checkText('終わりの目的', sol.doneGoal, out, { empty: true, max: 30 });
  for (const s of [sol.answer, sol.check]) checkEqual('答えとたしかめ', s, out);
  return out;
}

/** 打ったもの1つを、コードの往復もふくめて調べる。UserError はそのまま投げる */
export function lintVals<P>(t: Theme<P>, v: Vals): { problems: string[]; p: P; sol: KitSolution; code: string } {
  const out: string[] = [];
  const kind = t.kinds.find((k) => k.k === v.k);
  if (!kind) throw new Error(`型「${v.k}」が kinds に無い`);
  if (v.f.length !== kind.f.length) out.push(`型「${v.k}」の欄の数が合わない（${v.f.length} / ${kind.f.length}）`);
  if (v.o.length !== (kind.o?.length ?? 0)) out.push(`型「${v.k}」の選択の数が合わない`);
  kind.o?.forEach((o, i) => {
    if (!o.items.some((x) => x.v === v.o[i])) out.push(`型「${v.k}」の選択 ${o.name} に「${v.o[i]}」が無い`);
  });
  const code = encodeVals(v);
  if (code.length > MAX_CODE) out.push(`共有コードが長すぎる（${code.length}）`);
  if (JSON.stringify(decodeVals(code)) !== JSON.stringify(v)) out.push(`共有コードが往復しない：${code}`);
  const p = t.read(v);
  const sol = t.solve(p);
  out.push(...lintSolution(sol));
  const tx = t.text(p);
  if (!tx || /[$\\]|undefined|NaN/.test(tx) || /-/.test(tx)) out.push(`タイトルの文がおかしい：「${tx}」`);
  if ([...tx].length > 46) out.push(`タイトルの文が長すぎる（${[...tx].length}字）：「${tx}」`);
  const ask = t.ask(p);
  if (!ask.text && !ask.lines?.length) out.push('問題の欄が空');
  checkText('問題文', ask.text, out, { empty: true });
  checkLines('問題の式', ask.lines ?? [], out);
  checkText('はじめの目的', t.start(p), out, { max: 40 });
  if (kind.preview) {
    const raw = kind.preview(v),
      s = raw && tidy(raw);
    if (s) checkScene('入力の図', s, out);
  }
  return { problems: out, p, sol, code };
}

/** 単元の、問題によらない部分（入力の型・まとめ・カタログ）を調べる */
export function lintTheme<P>(t: Theme<P>): string[] {
  const out: string[] = [];
  const info = THEMES.find((x) => x.id === t.id);
  if (!info) out.push(`カタログに無い：${t.id}`);
  const ks = new Set<string>();
  for (const k of t.kinds) {
    if (ks.has(k.k)) out.push(`型の名前が2回：${k.k}`);
    ks.add(k.k);
    if (!/^[a-z][a-z0-9]*$/.test(k.k)) out.push(`型の名前は英小文字と数字だけ：${k.k}`);
    k.f.forEach((_, i) => {
      if (k.form.split(`{${i}}`).length !== 2) out.push(`型「${k.k}」の form に {${i}} が1回だけ出てくるようにする`);
    });
    k.o?.forEach((o, i) => {
      if (k.form.split(`{${String.fromCharCode(97 + i)}}`).length !== 2) out.push(`型「${k.k}」の form に {${String.fromCharCode(97 + i)}} が1回だけ出てくるようにする`);
      if (o.items.some((x) => !/^[a-z0-9]+$/.test(x.v))) out.push(`型「${k.k}」の選択 ${o.name} の値は英小文字と数字だけ`);
    });
    checkText(`型「${k.k}」の案内`, k.note, out, { empty: true });
    if ([...k.name].length > 14) out.push(`型「${k.k}」の名前が長い（${[...k.name].length}字、14字まで）`);
    if (k.sub && [...k.sub].length > 24) out.push(`型「${k.k}」の説明が長い（${[...k.sub].length}字、24字まで）`);
    /* 型が多いと、一覧からえらぶ画面になる。見出しと説明が無いと、自分の問題の型を見つけられない */
    if (t.kinds.length > 5 && (!k.group || !k.sub)) out.push(`型「${k.k}」に、見出し（group）と説明（sub）をつける（型が6つ以上の単元）`);
    if (!k.ex.length) out.push(`型「${k.k}」に例が無い`);
    k.ex.forEach((v, i) => {
      if (v.k !== k.k) out.push(`型「${k.k}」の例${i + 1} の型がちがう`);
      try {
        out.push(...lintVals(t, v).problems.map((x) => `型「${k.k}」の例${i + 1}：${x}`));
      } catch (e) {
        out.push(`型「${k.k}」の例${i + 1} が解けない：${(e as Error).message}`);
      }
    });
  }
  if (t.points.length < 6) out.push(`まとめが少ない（${t.points.length}、6つ以上）`);
  if (t.points.filter((p) => p.lab).length < 2) out.push('まとめに、動かせる図（lab）が2つ以上いる');
  t.points.forEach((p, i) => {
    const w = `まとめ${i + 1}「${p.title}」`;
    checkText(`${w} の題`, p.title, out, { max: 26 });
    checkText(`${w} の文`, p.text, out);
    checkText(`${w} の注意`, p.warn, out, { empty: true });
    checkLines(w, p.lines ?? [], out);
    if (p.fig) checkScene(w, p.fig, out);
    /* 画面に出るのは、1つだけ（lab → play → fig の順）。書いた図が、だまって消えないように */
    if ([p.lab, p.play, p.fig].filter(Boolean).length > 1) out.push(`${w}：動かす図（lab）・続きの図（play）・図（fig）は、どれか1つだけにする`);
    p.play?.forEach((s, j) => checkScene(`${w} の ${j + 1}枚目`, s, out));
    if (p.ex) {
      try {
        lintVals(t, p.ex);
      } catch (e) {
        out.push(`${w} の例題が解けない：${(e as Error).message}`);
      }
    }
    const L = p.lab;
    if (L) {
      checkText(`${w} の案内`, L.hint, out, { empty: true });
      const base = Object.fromEntries(L.params.map((q) => [q.id, q.init]));
      const cases = [base, ...L.params.flatMap((q) => [q.min, q.max, (q.min + q.max) / 2].map((v) => ({ ...base, [q.id]: Math.round((v - q.min) / q.step) * q.step + q.min })))];
      for (const v of cases) {
        try {
          checkScene(`${w} の図 ${JSON.stringify(v)}`, L.scene(v), out);
          checkText(`${w} の言葉 ${JSON.stringify(v)}`, L.say(v), out);
        } catch (e) {
          out.push(`${w} の図 ${JSON.stringify(v)} が作れない：${(e as Error).message}`);
        }
      }
      for (const d of L.drag ?? []) if (!L.scene(base).els.some((e) => e.id === d.id && e.k === 'dot')) out.push(`${w}：動かす点 ${d.id} が図に無い（dotp で書く）`);
    }
  });
  return out;
}
