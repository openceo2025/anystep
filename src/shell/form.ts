/* 「問題を入力」の画面（いろいろな型の欄をもつもの）。キットで作る単元で使う。
 *
 * 型（Kind）の form の文の中に、数や式の欄と、選択肢をうめこんで出す。
 *   例）1個 [ 120 ] 円のりんごと、1個 [ 80 ] 円のみかんを、合わせて [ 10 ] 個買う
 * 文章題も図形の問題も、この「型＋数字」で、好きな数の問題を解ける。
 * 方程式STEP の「左辺・右辺」の画面は input.ts（エディタの中身は同じ editor.ts）。 */
import { $, showScreen, store } from '../core/dom.ts';
import { createEditor, edBack, edFill, edInsert, edMove, edRender, sanitizeNodes, type Editor } from '../core/editor.ts';
import { paintIcons } from '../core/icons.ts';
import { maskMsg, track } from '../core/metrics.ts';
import { UserError, type EdNode, type FormDef } from '../core/step.ts';
import { tidy, type Scene } from '../figure/scene.ts';
import type { Kind } from '../kit/theme.ts';
import type { Vals } from '../kit/vals.ts';
import { rich } from '../math/m.ts';
import type { InputHandlers } from './input.ts';
import { createStage, type Stage } from './stage.ts';
import { onRefit } from './view.ts';

/** 下書きや共有コードで使ってよい文字 */
const CHARS = '0123456789.+-*/(),:=<>≦≧abcdefghijklmnopqrstuvwxyzπ';
const ALL_OPS = '+-*/.';

interface One {
  kind: Kind;
  ed: Editor;
  /** えらんでいる選択肢（値） */
  o: string[];
  /** 次に入れる例の番号 */
  ex: number;
}
let def: FormDef;
let handlers: InputHandlers;
let forms: One[] = [];
let at = 0;
let fig: Stage | null = null;
/** もう型をえらんだか（ホームから、型を決めて来たとき。一覧をひらかずに、すぐ欄を出す） */
let picked = false;
/** 上の行のキーが、いま何の並びになっているか（同じなら作り直さない） */
let keysNow = '';

const now = (): One => forms[at];
/* 入力の部品は、欄が無い型でも、空の欄を1つ持っている。それを数えてしまうと、「無い型のコード」になって開けない */
const valsOf = (f: One): Vals => ({ k: f.kind.k, f: f.ed.F.slice(0, f.kind.f.length), o: f.o });

/* ---- 欄と文を描く ---- */

/** form の文を、欄 {0}・選択 {a} の所で切る。$…$ の中の {} は式の記法なので、切らない */
function pieces(line: string): (string | { f: number } | { o: number })[] {
  const out: (string | { f: number } | { o: number })[] = [];
  let buf = '',
    math = false;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === '$') math = !math;
    const m = math ? null : /^\{(\d+|[a-z])\}/.exec(line.slice(i));
    if (m) {
      if (buf) out.push(buf);
      buf = '';
      out.push(/\d/.test(m[1]) ? { f: Number(m[1]) } : { o: m[1].charCodeAt(0) - 97 });
      i += m[0].length - 1;
    } else buf += line[i];
  }
  if (buf) out.push(buf);
  return out;
}
function optHTML(f: One, i: number, post = ''): string {
  const d = f.kind.o![i];
  /* 数が少なく短いものは、ならべて一目で見えるように。多いものと、すぐあとの文字（「は、」など）を
   * 入れると、せまい画面の行（300px）からはみ出すものは、端末の選択メニューで */
  const n = d.items.reduce((s, x) => s + x.t.length, 0);
  const wide = n > 14 || d.items.length > 4 || n * 14.5 + d.items.length * 22 + post.length * 16 > 300;
  if (wide)
    return `<select class="fopt" data-o="${i}" aria-label="${d.name}">${d.items.map((x) => `<option value="${x.v}"${x.v === f.o[i] ? ' selected' : ''}>${x.t}</option>`).join('')}</select>`;
  return `<span class="fseg" data-o="${i}" role="group" aria-label="${d.name}">${d.items.map((x) => `<button data-v="${x.v}" aria-pressed="${x.v === f.o[i]}">${x.t}</button>`).join('')}</span>`;
}
/** 欄や選択のすぐあとの、はなしたくない文字（単位・助詞・句読点・とじかっこ） */
const STICK = /^ ?(?:\/[A-Za-z0-9]{1,2}|(?:cm|mm|km|m|kg|g|mL|dL|L)[²³]?|°|％|%|円|人|個|本|枚|点|回|分|秒|時間|歳|才|年|日|倍|つ|番目|角形)?(?:[はがをにのともでへや]|から|より)?[、。，．）」』？！,)]*/;
/** 欄のすぐ前の、はなしたくない文字（ひらきかっこ） */
const OPEN = /[（「『(]+$/;
/** 型をえらんだときに、欄の置き場所を作る（中身は render が入れる） */
function layout(): void {
  const f = now();
  /* えらぶだけの型（欄が無い）では、数字のキーは要らない */
  $('input').classList.toggle('nokeys', !f.kind.f.length);
  $('fm-body').innerHTML = f.kind.form
    .split('\n')
    .map((line) => {
      const ps = pieces(line);
      const ft = (t: string): string => (t ? `<span class="ft">${rich(t)}</span>` : '');
      /* 先に、欄の前後の短い文字を、となりの文から切りとっておく。
       * のびる欄（l・full）は、行いっぱいに広がるので、そのまま */
      const stick = ps.map((p, i): [string, string] => {
        if (typeof p === 'string' || ('f' in p && ['l', 'full'].includes(f.kind.f[p.f].size ?? 'm'))) return ['', ''];
        const a = ps[i - 1],
          z = ps[i + 1];
        const pre = typeof a === 'string' && !/\$/.test(a) ? (OPEN.exec(a)?.[0] ?? '') : '',
          post = typeof z === 'string' ? STICK.exec(z)![0] : '';
        if (pre) ps[i - 1] = (a as string).slice(0, -pre.length);
        if (post) ps[i + 1] = (z as string).slice(post.length);
        return [pre, post];
      });
      const small = (i: number): boolean => {
        const p = ps[i];
        return p !== undefined && typeof p !== 'string' && 'f' in p && !['l', 'full'].includes(f.kind.f[p.f].size ?? 'm');
      };
      const pairs = (i: number): boolean => i >= 0 && small(i) && small(i + 2) && ps[i + 1] === '' && stick[i][0].endsWith('（') && /^ ?[，、,] ?$/.test(stick[i][1]) && /^ ?）/.test(stick[i + 2][1]);
      const h = ps
        .map((p, i) => {
          if (typeof p === 'string') return ft(p);
          const d = 'f' in p ? f.kind.f[p.f] : null;
          const el = d ? `<span class="fld ${d.size ?? 'm'}" data-f="${(p as { f: number }).f}" role="textbox" tabindex="0" aria-label="${d.name}"></span>` : optHTML(f, (p as { o: number }).o, stick[i][1]);
          const [pre, post] = stick[i];
          const one = `${ft(pre)}${el}${ft(post)}`;
          /* 「（□，□）」は、2つの欄をひとまとまりにする（かっこの途中で行が変わると、座標に見えない） */
          const first = pairs(i),
            second = pairs(i - 2);
          if (first || second) return `${first ? '<span class="fnw">' : ''}${one}${second ? '</span>' : ''}`;
          return pre || post ? `<span class="fnw">${one}</span>` : el;
        })
        .join('');
      const full = ps.some((p) => typeof p !== 'string' && 'f' in p && ['l', 'full'].includes(f.kind.f[p.f].size ?? 'm'));
      return `<div class="frow${full ? ' wide' : ''}">${h}</div>`;
    })
    .join('');
  document.querySelectorAll<HTMLElement>('#fm-kinds button').forEach((b) => {
    const on = Number(b.dataset.kind) === at;
    b.setAttribute('aria-selected', String(on));
    if (on && b.offsetParent) b.scrollIntoView({ block: 'nearest', inline: 'center' });
  });
  const name = document.getElementById('fm-now');
  if (name) name.textContent = f.kind.name;
  render();
}
/** 型の一覧をひらく・とじる。ひらいている間は、欄とキーをかくす */
function pick(open: boolean): void {
  const b = document.getElementById('fm-pick');
  if (!b) return;
  b.setAttribute('aria-expanded', String(open));
  $('fm-kinds').hidden = !open;
  $('input').classList.toggle('picking', open);
}

const FN: Record<string, string> = {
  frac: '<span class="fracg"><span>a</span><i></i><span>b</span></span>分数',
  paren: '<span class="g">( )</span>かっこ',
  sq: '<span class="g"><em>x</em><sup>2</sup></span>2乗',
  pow: '<span class="g"><em>x</em><sup>□</sup></span>累乗',
  root: '<span class="g">√</span>ルート',
  π: '<span class="g"><em>π</em></span>パイ',
  ',': '<span class="g">,</span>コンマ',
  ':': '<span class="g">:</span>比',
  '=': '<span class="g">=</span>等号',
};
function keypad(): void {
  const f = now(),
    { on } = edRender(f.ed);
  const d = f.kind.f[on];
  const keys = d?.keys ?? [];
  const ops = d?.ops ?? ALL_OPS;
  const id = `${keys.join(' ')}|${ops}`;
  if (id === keysNow) return;
  keysNow = id;
  const box = $('kp-fn');
  box.innerHTML =
    keys.map((k) => `<button class="fk${k === 'frac' ? ' frk' : ''}" data-k="${k}">${FN[k] ?? `<span class="g"><em>${k}</em></span>文字 ${k}`}</button>`).join('') +
    /* 欄が多い型では、「右へ」で次の欄へ進む。キーのすぐ上にあれば、指を動かさずに打ちつづけられる */
    '<button class="fk" data-mv="-1" id="mv-left" aria-label="左に移動"><i data-ic="left"></i>左へ</button><button class="fk" data-mv="1" id="mv-right" aria-label="右に移動"><i data-ic="right"></i>右へ</button>' +
    '<button class="fk" data-k="del" id="k-del"><i data-ic="backspace"></i>削除</button>';
  const n = keys.length + 3;
  box.style.gridTemplateColumns = `repeat(${n > 16 ? Math.ceil(n / 3) : n > 7 ? Math.ceil(n / 2) : n},1fr)`;
  paintIcons(box);
  document.querySelectorAll<HTMLButtonElement>('#kp button[data-k]').forEach((b) => {
    if (ALL_OPS.includes(b.dataset.k!)) b.disabled = !ops.includes(b.dataset.k!);
  });
}

function render(): void {
  const f = now(),
    v = edRender(f.ed);
  document.querySelectorAll<HTMLElement>('#fm-body .fld').forEach((el) => {
    const i = Number(el.dataset.f);
    el.innerHTML = v.html[i];
    el.classList.toggle('on', v.on === i);
  });
  keypad();
  /* 打っている欄が、下にとめたキーにかくれないように。キーの高さは、型によってちがうので、測る */
  const el = document.querySelector<HTMLElement>('#fm-body .fld.on'),
    kp = $('kp');
  if (el) {
    el.style.scrollMarginBottom = getComputedStyle(kp).position === 'sticky' ? `${kp.offsetHeight + 12}px` : '';
    el.scrollIntoView({ block: 'nearest' });
  }
  preview();
  save();
}
/** いま出ている図の型。型をかえたら、前の型の図は残さない */
let figKind = '';
/** はじめの図を作るまでの待ち時間の番号と、前に作ったときにかかった時間（ミリ秒） */
let timer = 0,
  spent = 0;
/** 打っているあいだの図。見本の図（preview）を書いていない型では、その問題のはじめの図を使う。
 *  はじめの図は、問題を解いて作る。1字打つたびに作ると、遅い端末では指についてこないので、手が止まってから作る */
function preview(): void {
  const f = now(),
    box = $('fm-fig'),
    { preview: own } = f.kind,
    first = def.first?.bind(def);
  clearTimeout(timer);
  if (figKind !== f.kind.k) {
    figKind = f.kind.k;
    box.hidden = true;
  }
  if (own) return picture(() => own(valsOf(f)));
  if (!first) return;
  timer = window.setTimeout(
    () => {
      /* 待っているあいだに、ほかの画面へ行っていたら、何もしない */
      if (!$('fm-body').offsetParent) return;
      const t0 = performance.now();
      picture(() => first(valsOf(f)));
      spent = performance.now() - t0;
    },
    box.hidden ? 60 : Math.min(1000, 200 + spent * 4),
  );
}
/** 図を出す。読めない間は、前の図をうすく残す（まだ1つも出していなければ、かくしておく） */
function picture(make: () => Scene | null): void {
  const box = $('fm-fig');
  let s = null;
  try {
    const raw = make();
    s = raw && tidy(raw);
  } catch (e) {
    if (!(e instanceof UserError)) console.warn('図を出せませんでした', e);
  }
  if (!s) {
    box.classList.add('stale');
    return;
  }
  box.classList.remove('stale');
  const first = box.hidden;
  box.hidden = false;
  if (!fig) {
    fig = createStage(box, { maxH: () => Math.max(120, window.innerHeight * 0.3) });
    onRefit(() => fig?.refit());
  }
  /* 型の一覧をひらいている間などに大きさが決まると、図の倍率がずれる。見えるようになったら、測りなおす */
  fig.refit();
  if (first) fig.show(s);
  else void fig.to(s, { ms: 350 });
}

function save(): void {
  store.set(def.draftKey, JSON.stringify({ k: now().kind.k, v: Object.fromEntries(forms.map((f) => [f.kind.k, { f: f.ed.F, o: f.o }])) }));
}
function load(): void {
  try {
    const dr = JSON.parse(store.get(def.draftKey) || 'null') as { k?: unknown; v?: Record<string, { f?: unknown; o?: unknown }> } | null;
    if (!dr || typeof dr !== 'object') return;
    const i = forms.findIndex((f) => f.kind.k === dr.k);
    if (i >= 0) at = i;
    for (const f of forms) {
      const d = dr.v?.[f.kind.k];
      if (!d || !Array.isArray(d.f) || d.f.length !== f.ed.F.length || !Array.isArray(d.o)) continue;
      const lists = (d.f as unknown[]).map((x) => sanitizeNodes(x, 0, CHARS, true));
      if (lists.some((l) => !l)) continue;
      edFill(f.ed, ...(lists as EdNode[][]));
      f.kind.o?.forEach((o, j) => {
        const v = (d.o as unknown[])[j];
        if (o.items.some((x) => x.v === v)) f.o[j] = v as string;
      });
    }
  } catch {
    /* こわれた下書きは使わない */
  }
}

/* ---- 操作 ---- */

function setMsg(err?: string): void {
  const m = $('emsg');
  if (err) {
    m.className = 'emsg err';
    m.textContent = err;
    m.scrollIntoView({ block: 'nearest' });
    return;
  }
  m.className = 'emsg';
  m.innerHTML = rich(now().kind.note ?? '');
}
/** 「例を入れる」。おすたびに、つぎの例にする */
function example(): void {
  const f = now(),
    ex = f.kind.ex[f.ex % f.kind.ex.length];
  f.ex++;
  fill(f, ex);
  layout();
  setMsg();
}
function fill(f: One, v: Vals): void {
  edFill(f.ed, ...structuredClone(v.f));
  f.o = [...v.o];
}
function keyPress(k: string): void {
  const ed = now().ed;
  if (k === 'del') edBack(ed);
  else edInsert(ed, k);
  render();
  setMsg();
}
function tap(e: MouseEvent): void {
  const t = e.target as HTMLElement,
    ed = now().ed;
  const seg = t.closest<HTMLElement>('.fseg button');
  if (seg) {
    const box = seg.closest<HTMLElement>('.fseg')!;
    now().o[Number(box.dataset.o)] = seg.dataset.v!;
    box.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === seg)));
    render();
    setMsg();
    return;
  }
  const fld = t.closest<HTMLElement>('.fld');
  if (!fld) return;
  const ek = t.closest<HTMLElement>('.ek'),
    slot = t.closest<HTMLElement>('[data-slot]');
  if (ek) {
    const arr = ed.lists[Number(ek.dataset.l)],
      i = Number(ek.dataset.i),
      r = ek.getBoundingClientRect();
    ed.cur = { arr, pos: e.clientX < r.left + r.width / 2 ? i : i + 1 };
  } else {
    const arr = slot ? ed.lists[Number(slot.dataset.slot)] : ed.F[Number(fld.dataset.f)];
    ed.cur = { arr, pos: arr.length };
  }
  render();
}
function goSolve(): void {
  try {
    const res = def.check(valsOf(now()));
    if (typeof res !== 'string') setMsg(res.error);
    else handlers.solve(res);
  } catch (e) {
    if (e instanceof UserError) {
      setMsg(e.message);
      track('input_error', { msg: maskMsg(e.message) });
    } else {
      setMsg('この問題はまだあつかえません。入れた数や式を確認してください');
      console.error(e);
      track('input_error', { msg: '(unexpected)' });
    }
  }
}

export function openForm(): void {
  showScreen('input');
  /* 型が多い単元で、まだ何も打っていないときは、型をえらぶ所から */
  pick(!picked && forms.every((f) => f.ed.F.every((x) => !x.length)));
  keysNow = '';
  layout();
  setMsg();
}
/** 型を決めてから開く（次の openForm で、その型の欄が出る） */
export function setKind(k: string): void {
  const i = forms.findIndex((f) => f.kind.k === k);
  if (i < 0) return;
  at = i;
  picked = true;
}
/** 解いていた問題を、入力の画面に入れておく（「数を変えてもう一度」のため） */
export function setForm(v: Vals): void {
  const i = forms.findIndex((f) => f.kind.k === v.k);
  if (i < 0 || v.f.length !== forms[i].kind.f.length) return;
  at = i;
  fill(forms[i], v);
}

export function initForm(d: FormDef, h: InputHandlers): void {
  def = d;
  handlers = h;
  forms = d.kinds.map((kind) => ({ kind, ed: { ...createEditor(kind.f.length), signs: true }, o: (kind.o ?? []).map((o) => o.items[0].v), ex: 0 }));
  load();
  /* どの型も、はじめは1つめの欄から */
  forms.forEach((f) => {
    f.ed.cur = { arr: f.ed.F[0], pos: f.ed.F[0].length };
  });
  $('in-back').onclick = () => handlers.back();
  const pk = document.getElementById('fm-pick');
  if (pk) pk.onclick = () => pick(pk.getAttribute('aria-expanded') !== 'true');
  $('kp').addEventListener('click', (e) => {
    const mv = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-mv]');
    if (mv) {
      edMove(now().ed, Number(mv.dataset.mv));
      render();
      return;
    }
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-k]');
    if (b && !b.disabled) keyPress(b.dataset.k!);
  });
  $('k-go').onclick = goSolve;
  $('fm-body').addEventListener('click', tap);
  $('fm-body').addEventListener('change', (e) => {
    const s = e.target as HTMLSelectElement;
    if (!s.matches('select[data-o]')) return;
    now().o[Number(s.dataset.o)] = s.value;
    render();
    setMsg();
  });
  /* Tab で欄に来たとき */
  $('fm-body').addEventListener('focusin', (e) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('.fld');
    if (!el || el.classList.contains('on')) return;
    const arr = now().ed.F[Number(el.dataset.f)];
    now().ed.cur = { arr, pos: arr.length };
    render();
  });
  $('ex-fill').onclick = example;
  document.getElementById('fm-kinds')?.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button[data-kind]');
    if (!b) return;
    at = Number(b.dataset.kind);
    pick(false);
    keysNow = '';
    $('fm-fig').hidden = true;
    layout();
    setMsg();
  });
}

/** 入力画面でのキー操作（パソコンのキーボードでも打てるように） */
export function formKey(e: KeyboardEvent): void {
  if (e.target instanceof HTMLSelectElement || $('input').classList.contains('picking')) return;
  const f = now(),
    { on } = edRender(f.ed),
    d = f.kind.f[on];
  const keys = d?.keys ?? [],
    ops = d?.ops ?? ALL_OPS;
  const has = (k: string): boolean => (keys as string[]).includes(k);
  let k: string | null = null;
  const c = e.key;
  if (/^[0-9]$/.test(c)) k = c;
  else if (c.length === 1 && ALL_OPS.includes(c) && c !== '/') k = ops.includes(c) ? c : null;
  else if (c === '/') k = has('frac') ? 'frac' : ops.includes('/') ? '/' : null;
  else if (c === '(') k = has('paren') ? 'paren' : null;
  else if (c === '^') k = has('pow') ? 'pow' : has('sq') ? 'sq' : null;
  else if (c === ',' || c === ':' || c === '=') k = has(c) ? c : null;
  else if (/^[a-zA-Z]$/.test(c)) k = has(c.toLowerCase()) ? c.toLowerCase() : null;
  if (k) {
    keyPress(k);
    e.preventDefault();
  } else if (c === ')' || c === 'ArrowRight' || c === 'ArrowLeft') {
    edMove(f.ed, c === 'ArrowLeft' ? -1 : 1);
    render();
    e.preventDefault();
  } else if (c === 'Backspace') {
    keyPress('del');
    e.preventDefault();
  } else if (c === 'Enter' && !(e.target instanceof HTMLButtonElement)) {
    goSolve();
    e.preventDefault();
  }
}
