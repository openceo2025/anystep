/* ホーム（テーマを選ぶページ）の HTML。scripts/pages.ts がページを作るときに使う（画面では動かない）。
 *
 * 単元の一覧は、JavaScript を待たずに出るように、はじめから HTML に書いておく。
 * 記録（星・つづきから）・さがす・学年の切りかえは、あとから main.ts がつける。 */
import { AREAS, READY, type ThemeInfo } from '../catalog.ts';
import { phraseHTML } from '../core/phrase.ts';
import { artSVG } from './art.ts';
import { DEMOS } from './demo.ts';

export const HOME_NAME = '中学数学STEP';
export const HOME_ABOUT = `中1〜中3の数学${READY.length > 9 ? `${READY.length}単元` : ''}を、式と図が1手ずつ動くアニメーションで学べます。自分の問題を入力すると、その問題の解き方が、理由つきで見られます。無料・登録なし。`;

const GRADES = [1, 2, 3] as const;
const ic = (n: string): string => `<i data-ic="${n}"></i>`;

/** 単元のカード */
function card(t: ThemeInfo): string {
  return `<a class="tcard" id="t-${t.id}" data-id="${t.id}" href="./${t.id}/" style="--c:var(${AREAS[t.area].color})"><span class="tart">${artSVG(t.id, t.name)}<small class="twhen">${t.when}</small></span><b class="tn">${phraseHTML(t.name)}</b><span class="td">${phraseHTML(t.desc)}</span><span class="pips" hidden></span></a>`;
}
/** 章ごとにまとめる（教科書の順） */
function chapters(list: readonly ThemeInfo[]): { unit: string; list: ThemeInfo[] }[] {
  const out: { unit: string; list: ThemeInfo[] }[] = [];
  for (const t of list) {
    const last = out[out.length - 1];
    if (last?.unit === t.unit) last.list.push(t);
    else out.push({ unit: t.unit, list: [t] });
  }
  return out;
}
const grade = (g: 1 | 2 | 3): string => {
  const list = READY.filter((t) => t.grade === g);
  return `<section class="grade" id="g${g}" data-g="${g}" aria-label="中学${g}年の単元">
<h2 class="gh">中学${g}年<small>${list.length}単元</small></h2>
<p class="gsum" hidden></p>
${list.length ? '' : '<p class="nohit">この学年の単元は、いま作っています。</p>'}${chapters(list)
  .map((c) => `<section class="ch" style="--n:${c.list.length}"><h3><span class="dot" style="--c:var(${AREAS[c.list[0].area].color})"></span>${c.unit}<small>${AREAS[c.list[0].area].name}</small></h3><div class="tcs">${c.list.map(card).join('')}</div></section>`)
  .join('\n')}
${list.length > 1 ? `<button class="mixbtn" data-mix="${g}">${ic('shuffle')}<span><b>いくつかの単元をまぜて練習する</b><small>テスト前の力だめしに。5問か10問</small></span>${ic('right')}</button>` : ''}
</section>`;
};

export const homeHTML = (): string => `<div class="hm">
<header class="hero">
  <div class="htxt">
    <h1>中学数学<span>STEP</span></h1>
    <p class="hlead">1手ずつ動くから、分かる。</p>
    <p class="hsub">中1〜中3の数学を、式と図のアニメーションで。<wbr>宿題の問題を入れれば、その問題の解き方も見られます。</p>
  </div>
  <div class="demo" id="demo" role="group" aria-label="動きの見本">
    <div class="dm-fig"></div>
    <p class="dm-say"></p>
    <div class="dm-bar"><div class="dm-tabs">${DEMOS.map((d, i) => `<button data-demo="${i}" aria-pressed="${i === 0}">${d.tab}</button>`).join('')}</div><button class="dm-stop" aria-label="止める">${ic('pause')}${ic('play')}</button><a class="dm-more" href="./" hidden>くわしく${ic('right')}</a></div>
  </div>
</header>

<section id="again" hidden></section>

<div class="tools">
  <div class="find" id="find" role="search">
    ${ic('search')}
    <input id="q" type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="単元や用語でさがす（移項など）" aria-label="単元や用語でさがす" aria-controls="hits">
    <button id="q-x" aria-label="消す" hidden>${ic('cross')}</button>
  </div>
  <button class="ask" id="ask" aria-pressed="false">${ic('pencil')}<span><b>自分の問題を解く</b><small>宿題やテストの問題を入れる</small></span></button>
</div>
<section class="hits" id="hits" aria-live="polite" hidden></section>

<section class="how" id="how" aria-label="使い方">
  <div>${ic('play')}<b>見て学ぶ</b><p>式と図が、<wbr>1手ずつ動く</p></div>
  <div>${ic('bulb')}<b>なぜ？</b><p>どの手にも、<wbr>わけの説明がある</p></div>
  <div>${ic('hand')}<b>やってみる</b><p>次の1手を、<wbr>自分でえらぶ</p></div>
</section>

<div class="gbar" id="gbar">
  <div class="gtabs" role="group" aria-label="学年">${GRADES.map((g) => `<button data-grade="${g}" aria-pressed="${g === 1}">中${g}</button>`).join('')}<span class="gthumb"></span></div>
  <p class="asking" id="asking" hidden><span>どの単元の問題？ <b>カードをえらんでね</b><small>問題に出てくる言葉でも、さがせるよ</small></span><button id="ask-x">やめる</button></p>
</div>
<main id="list">
${GRADES.map(grade).join('\n')}
</main>

<footer class="hfoot">
  <details><summary>つまずいたときは${ic('down')}</summary><div>
    <p>数学は、前に習ったことの上に積み重なっています。分からなくなったら、<b>前の単元にもどる</b>のが、いちばんの近道です。どの単元のページにも「先にやっておくとよい単元」を出しています。前の学年の単元でも、えんりょなくもどってください。</p>
  </div></details>
  <details><summary>おうちの方・先生へ${ic('down')}</summary><div>
    <p><b>どんな教材ですか</b><br>中学校3年間の数学を、${READY.length > 9 ? `${READY.length}の単元` : '単元ごと'}に分けて、途中式と図を1手ずつ動かして見せます。問題は4つの難しさがあり、開くたびに新しい問題が出ます。</p>
    <p><b>教科書とのちがい</b><br>学習指導要領の内容をもとに作っています。習う順番や時期、言葉の使い方は、教科書や学校によって少しちがうことがあります。</p>
    <p><b>お金と個人情報</b><br>無料で、登録もいりません。名前やメールアドレスは聞きません。学習の記録は、この端末の中だけに残ります。入力した問題は、どこへも送りません。</p>
  </div></details>
  <button class="wipe" id="wipe" hidden>${ic('trash')}この端末の記録を消す</button>
  <p class="fine">中学数学STEP</p>
</footer>
</div>
<dialog id="mixd" class="mixd" aria-labelledby="mix-t"></dialog>
<div id="toast" class="toast" role="status" aria-live="polite"></div>
<noscript><style>.demo,.tools,.gbar{display:none}</style></noscript>`;
