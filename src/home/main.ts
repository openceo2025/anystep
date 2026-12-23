/* ホーム（テーマを選ぶページ）の動き。一覧そのものは、はじめから HTML に入っている（markup.ts）。 */
import '../styles/fonts.ts';
import { themeOf, type ThemeInfo } from '../catalog.ts';
import { $, store, toast } from '../core/dom.ts';
import { paintIcons } from '../core/icons.ts';
import { phraseHTML } from '../core/phrase.ts';
import { initMetrics, track } from '../core/metrics.ts';
import { clearRec, loadMiss, loadRec, stars, today, type LevelRec } from '../core/rec.ts';
import { DEMOS } from './demo.ts';
import { startDemo } from './player.ts';
import { makeKindFind, type KindHit } from './kinds.ts';
import { loadMix, mixLeft, openMix, showMixResult } from './mix.ts';
import { due, missed, recent } from './review.ts';
import { makeFind } from './search.ts';
import { monthsOf } from './when.ts';

type Grade = 1 | 2 | 3;
const cards = [...document.querySelectorAll<HTMLAnchorElement>('.tcard')];
const cardOf = new Map(cards.map((c) => [c.dataset.id!, c]));
let grade: Grade = 1;
/** 「自分の問題を解く」：カードをおすと、その単元の入力の画面へ行く */
let asking = false;

const hrefOf = (id: string): string => `./${id}/${asking ? '?s=input' : ''}`;
const artOf = (id: string): string => cardOf.get(id)?.querySelector('.art')?.outerHTML ?? '';

/* ---- 学年 ---- */
function showGrade(g: Grade, save: boolean = true): void {
  grade = g;
  document.querySelectorAll<HTMLElement>('.grade').forEach((s) => {
    s.hidden = Number(s.dataset.g) !== g;
  });
  document.querySelectorAll<HTMLElement>('[data-grade]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.grade) === g)));
  $('gbar').style.setProperty('--g', String(g - 1));
  if (!save) return;
  store.set('as-grade', String(g));
  /* もどってきたときや、リンクを送ったときに、同じ学年が出るように */
  history.replaceState(history.state, '', location.pathname + (g === 1 ? '' : `?g=${g}`));
}

/* ---- 記録 ---- */
const pips = (lv: Record<string, LevelRec> | undefined, n: number): string =>
  Array.from({ length: n }, (_, i) => `<i class="s${stars(lv?.[i + 1])}"></i>`).join('');
const touched = (lv: Record<string, LevelRec> | undefined): boolean => !!lv && Object.values(lv).some((a) => a[0] + a[1] + a[2] > 0);

function paintRec(): void {
  const r = loadRec();
  const has = (id: string): boolean => cardOf.has(id);
  document.querySelectorAll<HTMLElement>('.grade').forEach((g) => {
    const list = [...g.querySelectorAll<HTMLElement>('.tcard')];
    const done = list.filter((c) => touched(r.t[c.dataset.id!])).length,
      st = list.reduce((s, c) => s + Object.values(r.t[c.dataset.id!] ?? {}).reduce((x, a) => x + stars(a), 0), 0);
    const p = g.querySelector<HTMLElement>('.gsum')!;
    p.hidden = !done;
    p.innerHTML = `<span class="gbarline"><i style="width:${((done / Math.max(1, list.length)) * 100).toFixed(0)}%"></i></span>${list.length}単元のうち <b>${done}</b> 単元を学習${st ? `　<span class="gst">★ ${st}</span>` : ''}`;
  });
  for (const [id, c] of cardOf) {
    const p = c.querySelector<HTMLElement>('.pips')!;
    const lv = r.t[id];
    p.hidden = !touched(lv);
    if (p.hidden) continue;
    const n = themeOf(id)?.levels.length ?? 4;
    p.innerHTML = pips(lv, n);
    p.setAttribute('role', 'img');
    p.setAttribute('aria-label', `学習の記録：${Array.from({ length: n }, (_, i) => `レベル${i + 1} 星${stars(lv?.[i + 1])}つ`).join('、')}`);
  }
  const last = r.last && has(r.last) ? themeOf(r.last) : undefined;
  $('again').hidden = !last;
  $('wipe').hidden = !r.last && !Object.keys(r.t).length;
  /* 使い方は、はじめての人にだけ、大きく出す */
  $('how').hidden = !!last;
  document.body.classList.toggle('back', !!last);
  if (last) paintAgain(last, r);
}
function paintAgain(t: ThemeInfo, r: ReturnType<typeof loadRec>): void {
  const day = today();
  const n = recent(r, day);
  const d = due(r, day, (id) => cardOf.has(id));
  const small = (id: string, href: string, top: string, sub: string, cls: string): string => {
    const x = themeOf(id)!;
    return `<a class="ag ${cls}" href="${href}" style="${cardOf.get(id)!.getAttribute('style')}"><span class="agart">${artOf(id)}</span><span class="agt"><small>${top}</small><b>${x.name}</b><span>${sub}</span></span><i data-ic="right"></i></a>`;
  };
  /* まぜて練習のとちゅうなら、そのつづき */
  const mx = mixLeft((id) => cardOf.has(id));
  /* まちがえた問題がたまっている単元（いちばん前にまちがえたもの）を1つ */
  const m = missed(loadMiss(), (id) => cardOf.has(id));
  const cleared = Object.values(r.t[t.id] ?? {}).reduce((s, a) => s + a[2], 0);
  $('again').innerHTML = `${n.week ? `<p class="agn">きょう <b>${n.today}</b>問　この7日間で <b>${n.week}</b>問</p>` : ''}<div class="ags">${small(t.id, `./${t.id}/`, 'つづきから', cleared ? `クリア ${cleared}問` : phraseHTML(t.desc), 'main')}${mx ? small(mx.id, mx.href, 'まぜて練習のつづき', mx.at, 'due') : ''}${m ? small(m.id, `./${m.id}/#miss`, 'まちがえた問題', `${m.n}問を、もう一度解いてみよう`, 'miss') : ''}${d
    .filter((x) => x.id !== m?.id)
    .map((x) => small(x.id, `./${x.id}/?lv=${x.lv}&m=t`, `そろそろ復習（${x.days}日前）`, `${themeOf(x.id)!.levels[x.lv - 1]?.name ?? ''}を1問`, 'due'))
    .join('')}</div>`;
  paintIcons($('again'));
}

/* ---- さがす ---- */
const find = makeFind();
const q = $<HTMLInputElement>('q');
const MAX_HITS = 12;
/** 型も見つかったときに、型より先に出す単元の数 */
const FIRST = 4;
const MAX_KINDS = 10;
/** 問題の型をさがすもの。型の一覧は、さがしはじめたときに読む（はじめから読むと、ホームが重くなる） */
let findKind: ((q: string) => KindHit[]) | null = null;
let reading = false;
function readKinds(): void {
  if (reading) return;
  reading = true;
  import('virtual:kinds').then(
    ({ KINDS }) => {
      findKind = makeKindFind(KINDS);
      if (q.value.trim()) search();
    },
    /* 読めなくても、単元はさがせる。次にさわったときに、もう一度読む */
    () => {
      reading = false;
    },
  );
}
const kindRow = ({ t, k, name, sub }: KindHit): string =>
  `<a class="hit kd" href="./${t.id}/?s=input${k ? `&k=${k}` : ''}" style="${cardOf.get(t.id)?.getAttribute('style') ?? ''}"><i class="kdi" data-ic="pencil"></i><span class="agt"><small>${t.name}</small><b>${phraseHTML(name)}</b><span>${phraseHTML(sub)}</span></span><i data-ic="right"></i></a>`;
function search(): void {
  const s = q.value;
  $('q-x').hidden = !s;
  const on = !!s.trim();
  $('hits').hidden = !on;
  $('list').hidden = on;
  $('gbar').classList.toggle('flat', on);
  /* スマホでは、画面の下半分がキーボードになる。結果がすぐ見えるように、上の説明をたたむ */
  if (on !== document.body.classList.contains('finding')) {
    document.body.classList.toggle('finding', on);
    window.scrollTo(0, 0);
  }
  if (!on) return;
  const hs = find(s);
  const row = ({ t, word }: (typeof hs)[number]): string =>
    `<a class="hit" href="${hrefOf(t.id)}" style="${cardOf.get(t.id)?.getAttribute('style') ?? ''}"><span class="agart">${artOf(t.id)}</span><span class="agt"><small>中${t.grade}・${t.unit}</small><b>${t.name}</b><span>${word ? `<em>${word}</em>` : phraseHTML(t.desc)}</span></span><i data-ic="${asking ? 'pencil' : 'right'}"></i></a>`;
  const ks = (findKind?.(s) ?? []).filter((x) => cardOf.has(x.t.id)).slice(0, MAX_KINDS);
  /* 型も見つかったら、単元 → 問題の型 → 残りの単元 の順に出す。「自分の問題を解く」のときは、型から */
  const kinds = ks.length ? `<h3 class="hh">自分の問題を入れて解く<small>問題の型</small></h3>${ks.map(kindRow).join('')}` : '';
  const units = hs.slice(0, MAX_HITS).map(row);
  const n = !kinds ? units.length : asking ? 0 : FIRST;
  const rest = units.slice(n).join('');
  $('hits').innerHTML =
    units.slice(0, n).join('') + kinds + (kinds && rest ? `<h3 class="hh">${n ? 'ほかの単元' : '単元からえらぶ'}</h3>` : '') + rest ||
    `<p class="nohit">「<b></b>」は見つかりませんでした。<br>短い言葉や、ひらがなでもさがせます。</p>`;
  const b = $('hits').querySelector('.nohit b');
  if (b) b.textContent = s.trim();
  paintIcons($('hits'));
}

/* ---- 自分の問題を解く ---- */
function setAsking(on: boolean): void {
  asking = on;
  $('ask').setAttribute('aria-pressed', String(on));
  $('asking').hidden = !on;
  document.body.classList.toggle('askmode', on);
  q.placeholder = on ? '問題に出てくる言葉（食塩水、円錐…）' : '単元や用語でさがす（移項など）';
  if (on) readKinds();
  for (const [id, c] of cardOf) c.href = hrefOf(id);
  if (q.value.trim()) search();
}

function start(): void {
  paintIcons();
  initMetrics('home');
  /* いまごろ学校で習う単元に、印をつける */
  const month = new Date().getMonth() + 1;
  for (const [id, c] of cardOf) {
    const t = themeOf(id);
    if (!t || !monthsOf(t.when).includes(month)) continue;
    const w = c.querySelector<HTMLElement>('.twhen')!;
    w.classList.add('now');
    w.textContent = 'いまごろ';
    w.title = `習う時期の目安：${t.when}`;
  }

  /* どの学年を出すか：リンクの指定 → もどってきた単元 → 前に見ていた学年 → つづきの単元 → 中1 */
  const g = new URLSearchParams(location.search).get('g');
  const at = themeOf(location.hash.slice(1));
  const from = at && cardOf.has(at.id) ? at : undefined;
  const last = themeOf(loadRec().last ?? '');
  const pick = Number(from?.grade ?? g ?? store.get('as-grade') ?? last?.grade ?? 1);
  showGrade(pick === 2 || pick === 3 ? pick : 1, false);
  paintRec();
  if (from) {
    /* 単元のページから「すべての単元」で来たとき：その単元のカードが見える所へ */
    history.replaceState(history.state, '', location.pathname + (from.grade === 1 ? '' : `?g=${from.grade}`));
    const c = cardOf.get(from.id)!;
    c.classList.add('here');
    requestAnimationFrame(() => c.scrollIntoView({ block: 'center' }));
  }

  document.querySelectorAll<HTMLElement>('[data-grade]').forEach((b) =>
    b.addEventListener('click', () => {
      const to = Number(b.dataset.grade) as Grade;
      if (q.value) {
        q.value = '';
        search();
      }
      if (to !== grade) showGrade(to);
      /* 一覧の途中で切りかえたら、その学年のはじめから見せる */
      const bar = $('gbar');
      const top = $('list').getBoundingClientRect().top + window.scrollY - bar.offsetHeight - 8;
      if (window.scrollY > top) window.scrollTo(0, top);
    }),
  );
  q.addEventListener('focus', readKinds);
  q.addEventListener('input', search);
  $('q-x').onclick = () => {
    q.value = '';
    search();
    q.focus();
  };
  q.addEventListener('keydown', (e) => {
    /* 変換中の Enter では動かない */
    if (e.key !== 'Enter' || e.isComposing) return;
    const first = $('hits').querySelector<HTMLAnchorElement>('.hit');
    if (first) location.href = first.href;
  });
  $('ask').onclick = () => {
    setAsking(!asking);
    /* さがす欄と、単元の一覧の、両方が見える所まで動かす */
    if (asking) $('find').scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
  $('ask-x').onclick = () => setAsking(false);
  $('wipe').onclick = () => {
    if (!window.confirm('この端末にある学習の記録（星・つづきから）を、すべて消します。もとにはもどせません。消しますか？')) return;
    clearRec();
    paintRec();
    toast('記録を消しました');
  };
  document.querySelectorAll<HTMLElement>('[data-mix]').forEach((b) => {
    b.onclick = () => openMix(Number(b.dataset.mix), (id) => touched(loadRec().t[id]));
  });
  const mixd = $<HTMLDialogElement>('mixd');
  /* まわりの暗い所をおしても、とじる */
  mixd.addEventListener('click', (e) => {
    if (e.target === mixd) mixd.close();
  });
  if (location.hash === '#mix') {
    history.replaceState(history.state, '', location.pathname + location.search);
    const m = loadMix();
    if (m && m.i >= m.list.length) showMixResult(m);
  }
  /* 端末の「もどる」で帰ってきたとき（ページが残っている場合）にも、記録を新しくする */
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) paintRec();
  });
  startDemo($('demo'), DEMOS, (id) => (cardOf.has(id) ? `./${id}/` : null));
  track('visit', { from: 'top' });
}
start();
