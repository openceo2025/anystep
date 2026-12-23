/* ホームの「まぜて練習」：範囲・むずかしさ・問題の数をえらぶ画面と、結果の画面。中身のきまりは src/core/mix.ts。 */
import { themeOf } from '../catalog.ts';
import { $, toast } from '../core/dom.ts';
import { track } from '../core/metrics.ts';
import { loadMix, mixEnd, mixHref, mixOk, pickMix, saveMix, type Mix, type MixMark } from '../core/mix.ts';
import { phraseHTML } from '../core/phrase.ts';

const LEVELS: readonly { name: string; lvs: number[] }[] = [
  { name: '基本', lvs: [1, 2] },
  { name: '標準', lvs: [2, 3] },
  { name: '力だめし', lvs: [3, 4] },
];
const COUNTS = [5, 10] as const;
/** 前にえらんだもの（ページを開いている間だけ） */
let level = 0,
  count: number = COUNTS[0];
const picked = new Set<string>();

const chip = (on: boolean, attr: string, text: string): string => `<button type="button" class="mixch" ${attr} aria-pressed="${on}">${text}</button>`;
const box = (): HTMLDialogElement => $<HTMLDialogElement>('mixd');

function go(m: Mix): void {
  if (!saveMix(m)) {
    toast('この画面の設定では、まぜて練習を使えません');
    return;
  }
  location.href = `./${mixHref(m.list[m.i])}`;
}
function begin(g: number, ids: string[], lvs: number[], n: number): void {
  track('mix', { g, n, lv: lvs.join('-'), units: ids.length });
  go({ g, ids, lvs, list: pickMix(ids, lvs, n), i: 0 });
}

/** えらぶ画面。範囲は章ごと（テスト範囲は、章で言われることが多い） */
export function openMix(g: number, touched: (id: string) => boolean): void {
  const chapters = [...document.querySelectorAll<HTMLElement>(`#g${g} .ch`)].map((c) => ({
    name: c.querySelector('h3')!.childNodes[1].textContent!.trim(),
    ids: [...c.querySelectorAll<HTMLElement>('.tcard')].map((x) => x.dataset.id!),
  }));
  /* はじめて開いたときは、もう学習した章をえらんでおく */
  if (!chapters.some((c) => picked.has(`${g}/${c.name}`))) for (const c of chapters) if (c.ids.some(touched)) picked.add(`${g}/${c.name}`);
  const d = box();
  const paint = (): void => {
    const ids = chapters.filter((c) => picked.has(`${g}/${c.name}`)).flatMap((c) => c.ids);
    d.innerHTML = `<h2 id="mix-t" tabindex="-1" autofocus>まぜて練習<small>中${g}</small></h2>
<p class="mixp">${phraseHTML('えらんだ範囲の単元から、まぜて出します。どの単元の考え方を使うかを、自分で見きわめる練習になります。')}</p>
<h3>範囲</h3><div class="mixcs">${chapters.map((c, i) => chip(picked.has(`${g}/${c.name}`), `data-ch="${i}"`, c.name)).join('')}</div>
<h3>むずかしさ</h3><div class="mixcs">${LEVELS.map((l, i) => chip(level === i, `data-lv="${i}"`, l.name)).join('')}</div>
<h3>問題の数</h3><div class="mixcs">${COUNTS.map((n) => chip(count === n, `data-n="${n}"`, `${n}問`)).join('')}</div>
<div class="mixb"><button type="button" class="btn" id="mix-x">やめる</button><button type="button" class="btn go" id="mix-go"${ids.length ? '' : ' disabled'}>${ids.length ? 'はじめる' : '範囲をえらんでね'}</button></div>`;
    $('mix-x').onclick = () => d.close();
    $('mix-go').onclick = () => begin(g, ids, LEVELS[level].lvs, count);
    d.querySelectorAll<HTMLElement>('.mixch').forEach((b) => {
      b.onclick = () => {
        const { ch, lv, n } = b.dataset;
        if (ch) {
          const k = `${g}/${chapters[Number(ch)].name}`;
          if (!picked.delete(k)) picked.add(k);
        } else if (lv) level = Number(lv);
        else count = Number(n);
        paint();
        /* 作りなおしたので、おしたボタンにフォーカスをもどす（キーボードで続けてえらべるように） */
        const sel = ch ? `[data-ch="${ch}"]` : lv ? `[data-lv="${lv}"]` : `[data-n="${n}"]`;
        d.querySelector<HTMLElement>(sel)?.focus();
      };
    });
  };
  paint();
  d.showModal();
}

const MARK: Record<MixMark, readonly [sign: string, name: string, cls: string]> = {
  o: ['○', 'できた', 'o'],
  x: ['△', 'まちがえた', 'x'],
  '-': ['−', 'とばした', 's'],
};
/** 結果の画面 */
export function showMixResult(m: Mix): void {
  const ok = mixOk(m),
    n = m.list.length,
    miss = m.list.some((x) => x.r === 'x');
  const say = ok === n ? 'ぜんぶできた！　この範囲は、ばっちりです。' : miss ? '△ の問題は、おすと解き方が見られます。まちがえた問題は、その単元のページで、もう一度解けます。' : 'とばした問題も、おすと解き方が見られます。';
  const d = box();
  d.innerHTML = `<h2 id="mix-t" tabindex="-1" autofocus>まぜて練習の結果</h2>
<p class="mixs"><b${ok ? '' : ' class="z"'}>${ok}</b><span>／ ${n}問できた</span></p>
<p class="mixp">${phraseHTML(say)}</p>
<ol class="mixl">${m.list
    .map((x) => {
      const t = themeOf(x.id),
        [sign, name, cls] = MARK[x.r ?? '-'];
      return `<li><a href="./${x.id}/${x.code ? `?q=${x.code}&lv=${x.lv}` : ''}"><i class="${cls}" role="img" aria-label="${name}">${sign}</i><span><b>${t?.name ?? x.id}</b><small>${t?.levels[x.lv - 1]?.name ?? ''}</small></span></a></li>`;
    })
    .join('')}</ol>
<div class="mixb"><button type="button" class="btn" id="mix-x">とじる</button><button type="button" class="btn go" id="mix-go">同じ範囲で、もう${n}問</button></div>`;
  $('mix-x').onclick = () => d.close();
  $('mix-go').onclick = () => begin(m.g, m.ids, m.lvs, n);
  track('mix_done', { n, ok, skip: m.list.filter((x) => x.r === '-' || !x.r).length });
  d.showModal();
}

/** とちゅうのもの（1問以上進んでいて、まだ終わっていない）。ホームの「つづきから」に出す */
export function mixLeft(ready: (id: string) => boolean): { href: string; id: string; at: string } | null {
  const m = loadMix();
  const it = m?.list[m.i];
  return m && it && (m.i > 0 || it.code) && ready(it.id) ? { href: `./${mixHref(it)}`, id: it.id, at: `${m.i + 1}/${m.list.length}問め` } : null;
}
export { loadMix, mixEnd };
