/* ステップのページの画面（ホーム・問題を入力・解く・まとめ）の HTML を、ステップ定義から組み立てる。
 *
 * もとは equation/index.html に直接書いていたもの（P1-1 で移した）。ステップがふえても、画面の作りは1か所で直せる。
 * <head>（タイトル・説明・OGP）と <noscript> は、検索やリンクの表示に要るので、各ページの HTML に残す。 */
import { AREAS, READY, around, themeOf, type ThemeInfo } from '../catalog.ts';
import { phraseHTML } from '../core/phrase.ts';
import { stars, type LevelRec } from '../core/rec.ts';
import { isForm, type FormDef, type InputDef, type LevelDef } from '../core/step.ts';
import { printHTML } from './print.ts';

/** シェルが組み立てるのに要るもの（StepDef の一部） */
export interface ShellPage {
  id: string;
  name: string;
  levels: LevelDef[];
  homeFoot: string;
  input: InputDef | FormDef;
  points?: unknown[];
  quiz?: unknown;
}

function levelCard(l: LevelDef): string {
  return `<button class="card ${l.cls}" data-lv="${l.lv}" id="go-lv${l.lv}"><span class="ic"><i data-ic="${l.icon}"></i></span><span class="ctx"><span class="t1">${l.name}</span><span class="t2" style="display:block">${l.sub}</span><span class="t3" data-rec="${l.lv}"></span></span><i class="chev" data-ic="right"></i></button>`;
}
/** レベルのカードに出す記録（やってみるでクリアした数と星） */
export function recLine(r: LevelRec | undefined): string {
  if (!r || (!r[0] && !r[1])) return '';
  const n = stars(r);
  const st = `<span class="stars" aria-label="星 ${n}つ">${'★'.repeat(n)}<i>${'★'.repeat(3 - n)}</i></span>`;
  if (r[1]) return `${st}クリア ${r[2]}問`;
  return '見て学んだ';
}

/** 左上の「もどる」、まん中のステップ名、右のボタン（無ければ空） */
const header = (name: string, backId: string, right: string): string => `  <header class="hdr">
    <button class="circ" id="${backId}" aria-label="もどる"><i data-ic="left"></i></button>
    <div><div class="ttl">${name}</div><span class="bar"></span></div>
    ${right}
  </header>`;

/** つまずいたときに、もどる単元。前に習ったことがあいまいなまま進むと、どんな説明を読んでも分からないので */
function preLinks(t: ThemeInfo | undefined): string {
  const list = (t?.pre ?? []).map(themeOf).filter((x): x is ThemeInfo => !!x && READY.includes(x));
  if (!list.length) return '';
  return `<section class="pres" aria-label="先にやっておくとよい単元"><p>むずかしいと感じたら、先にこの単元へ</p><div>${list.map((x) => `<a href="../${x.id}/"><small>中${x.grade}</small>${x.name}</a>`).join('')}</div></section>`;
}
function nearLinks(id: string): string {
  const { prev, next } = around(id);
  if (!prev && !next) return '';
  const a = (t: ThemeInfo | undefined, dir: 'prev' | 'next'): string =>
    t
      ? `<a class="near ${dir}" href="../${t.id}/">${dir === 'prev' ? '<i data-ic="left"></i>' : ''}<span><small>${dir === 'prev' ? '前の単元' : '次の単元'}</small>${t.name}</span>${dir === 'next' ? '<i data-ic="right"></i>' : ''}</a>`
      : '<span></span>';
  return `<nav class="nears" aria-label="前後の単元">${a(prev, 'prev')}${a(next, 'next')}</nav>`;
}

/** 入力の画面：左辺・右辺の2つの欄（方程式STEP） */
function sidesInput(d: InputDef): string {
  const [sL, sR] = d.sides;
  return `  <div class="icard">
    <div class="sidelbl"><span id="lbl-L" class="on">${sL}</span><span class="mid"></span><span id="lbl-R">${sR}</span></div>
    <div class="edwrap">
      <div class="eside on" id="ed-L" role="textbox" aria-label="${sL}" tabindex="0"></div>
      <div class="eeq">=</div>
      <div class="eside" id="ed-R" role="textbox" aria-label="${sR}" tabindex="0"></div>
    </div>
${MOVE}
    <div class="emsg" id="emsg"></div>
  </div>`;
}
const MOVE = `    <div class="mv">
      <button id="mv-left"><i data-ic="left"></i>左に移動</button>
      <button id="mv-right">右に移動<i data-ic="right"></i></button>
    </div>`;
/** これより型が多い単元は、一覧からえらぶ */
const MANY_KINDS = 5;
/** 型の一覧。えらんでいる型の名前のボタンをおすと、ひらく（form.ts） */
function kindList(d: FormDef): string {
  const groups: { name: string; html: string }[] = [];
  d.kinds.forEach((k, i) => {
    const name = k.group ?? '';
    let g = groups.find((x) => x.name === name);
    if (!g) groups.push((g = { name, html: '' }));
    g.html += `<button data-kind="${i}" aria-selected="false"><b>${k.name}</b>${k.sub ? `<small>${k.sub}</small>` : ''}</button>`;
  });
  return `  <button class="kpick" id="fm-pick" aria-expanded="false" aria-controls="fm-kinds"><span><small>問題の型</small><b id="fm-now"></b></span><span class="kchg">ほかの型<i data-ic="down"></i></span></button>
  <div class="klist" id="fm-kinds" role="group" aria-label="問題の型" hidden>${groups.map((g) => `${g.name ? `<h3>${g.name}</h3>` : ''}<div>${g.html}</div>`).join('')}</div>\n`;
}
/** 入力の画面：いろいろな型の欄（中身は form.ts が作る） */
function formInput(d: FormDef): string {
  /* 型が少なければ、チップをならべて一目で。多ければ、見出しで分けた一覧からえらぶ */
  const tabs =
    d.kinds.length > MANY_KINDS
      ? kindList(d)
      : d.kinds.length > 1
        ? `  <div class="kinds" id="fm-kinds" role="tablist" aria-label="問題の型">${d.kinds.map((k, i) => `<button role="tab" data-kind="${i}" aria-selected="false">${k.name}</button>`).join('')}</div>\n`
        : '';
  return `${tabs}  <div class="icard form">
    <div class="fmbody" id="fm-body"></div>
    <div class="emsg" id="emsg"></div>
    <div class="fmfig" id="fm-fig" hidden></div>
${MOVE}
  </div>`;
}

export function pageHTML(d: ShellPage): string {
  const info = themeOf(d.id);
  const canTry = !!d.quiz;
  return `

<section id="home" class="scr">
  <div class="home-bar"><a class="allbtn" href="../${info ? `#${d.id}` : ''}"><i data-ic="grid"></i>すべての単元</a>${info ? `<span class="where">中${info.grade}・${AREAS[info.area].name}</span>` : ''}</div>
  <div class="home-top">
    <h1>${d.name}</h1>
    <span class="bar"></span>
    ${info ? `<p class="lead">${phraseHTML(info.desc)}</p>` : ''}
  </div>
${
  canTry
    ? `  <div class="modes" role="group" aria-label="学び方">
    <button id="mode-see" aria-pressed="true"><i data-ic="play"></i><b>見て学ぶ</b><small>1手ずつ動く</small></button>
    <button id="mode-try" aria-pressed="false"><i data-ic="hand"></i><b>やってみる</b><small>次の手をえらぶ</small></button>
    <button id="mode-paper" aria-pressed="false"><i data-ic="note"></i><b>紙で解く</b><small>答え合わせをする</small></button>
  </div>\n`
    : ''
}  <nav class="menu">
${d.levels.map((l) => '    ' + levelCard(l)).join('\n')}
${canTry ? '    <button class="card c7" id="go-miss" hidden><span class="ic"><i data-ic="again"></i></span><span class="ctx"><span class="t1">まちがえた問題</span><span class="t2" style="display:block">もう一度解いて、できるようにしよう</span><span class="t3" id="miss-n"></span></span><i class="chev" data-ic="right"></i></button>\n' : ''}    <button class="card c5" id="go-input"><span class="ic"><i data-ic="pencil"></i></span><span class="ctx"><span class="t1">問題を入力</span>${isForm(d.input) ? '<span class="t2" style="display:block">自分の問題を、解説つきで解く</span>' : ''}</span><i class="chev" data-ic="right"></i></button>
${d.points?.length ? '    <button class="card c6" id="go-points"><span class="ic"><i data-ic="book"></i></span><span class="ctx"><span class="t1">まとめ</span><span class="t2" style="display:block">きまり・公式・動かせる図</span></span><i class="chev" data-ic="right"></i></button>\n' : ''}  </nav>
  <button class="mini" id="go-print"><i data-ic="print"></i>プリントにして印刷する</button>
  <p class="foot">${d.homeFoot}</p>
  ${preLinks(info)}
  ${nearLinks(d.id)}
</section>

<section id="input" class="scr" hidden>
${header(d.name, 'in-back', '<span></span>')}
${isForm(d.input) ? '  <div class="h2row"><h2 class="h2">問題を入力</h2><button class="exf" id="ex-fill">例を入れる</button></div>' : '  <h2 class="h2">問題を入力</h2>'}
${isForm(d.input) ? formInput(d.input) : sidesInput(d.input)}
  <div class="kp" id="kp">
    <div class="fn4" id="kp-fn">
${isForm(d.input) ? '' : d.input.fnKeys}
    </div>
    <button class="digit" data-k="7">7</button><button class="digit" data-k="8">8</button><button class="digit" data-k="9">9</button>
    <button class="opk" data-k="+" aria-label="たす">+</button><button class="opk" data-k="-" aria-label="ひく">−</button>
    <button class="digit" data-k="4">4</button><button class="digit" data-k="5">5</button><button class="digit" data-k="6">6</button>
    <button class="opk" data-k="*" aria-label="かける">×</button><button class="opk" data-k="/" aria-label="わる">÷</button>
    <button class="digit" data-k="1">1</button><button class="digit" data-k="2">2</button><button class="digit" data-k="3">3</button>
    <button class="go" id="k-go"><span>この問題を<wbr>解く</span><i data-ic="right"></i></button>
    <button class="digit zero" data-k="0">0</button><button class="digit" data-k=".">.</button>
  </div>
</section>

<section id="solve" class="scr" hidden>
${header(d.name, 'sv-back', '<button class="circ" id="sv-new" aria-label="別の問題"><i data-ic="shuffle"></i></button>')}
  <div style="text-align:center"><span class="lvtag" id="sv-lv"></span></div>
  <div class="pcard">
    <div><span class="chip">問題</span></div>
    <div class="ptext" id="sv-text" hidden></div>
    <div class="eqbox" id="sv-prob"></div>
    <div class="goal" id="sv-goal"><i data-ic="bulb"></i><div><div class="gl">いまの目的</div><div class="gt" id="sv-goal-t"></div></div></div>
  </div>
  <div class="figcard" id="sv-fig" hidden></div>
  <div class="lhead">
    <span class="lt">途中式</span>
    <div class="seg" role="group" aria-label="途中式のくわしさ" id="sv-seg">
      <button id="md-n" aria-pressed="false">ふつう</button><button id="md-f" aria-pressed="true">こまかく</button>
    </div>
  </div>
  <ol class="steps" id="steps"></ol>
  <div id="quiz" class="quiz kit" hidden aria-live="polite"></div>
  <div id="done"></div>
  <div class="spacer"></div>
  <div class="ctrl" id="ctrl-see">
    <button id="c-first"><i data-ic="first"></i>最初へ</button>
    <button id="c-prev"><i data-ic="prev"></i>1つもどる</button>
    <button id="c-play" aria-label="いまの手順のアニメーションをもう一度再生"><i data-ic="play"></i><span>再生</span></button>
    <button id="c-next" class="pri"><span class="tip">ここをおしてスタート</span><i data-ic="next"></i><span class="lb">1つすすむ</span></button>
  </div>
  <div class="ctrl" id="ctrl-try" hidden>
    <button id="t-again"><i data-ic="first"></i>やりなおす</button>
    <button id="t-play" aria-label="いまの手順のアニメーションをもう一度再生"><i data-ic="play"></i>再生</button>
    <button id="t-hint"><i data-ic="bulb"></i>ヒント</button>
    <button id="t-see"><i data-ic="next"></i>見るにかえる</button>
  </div>
  <div class="ctrl" id="ctrl-paper" hidden>
    <button id="p-first"><i data-ic="first"></i>最初へ</button>
    <button id="p-peek"><i data-ic="bulb"></i>1手だけ見る</button>
    <button id="p-ans" class="pri"><i data-ic="check"></i>答え合わせ</button>
  </div>
</section>
${
  d.points?.length
    ? `
<section id="points" class="scr kit" hidden>
${header(d.name, 'pt-back', '<span></span>')}
  <h2 class="h2">まとめ</h2>
  <div id="pt-list" class="ptlist"></div>
</section>`
    : ''
}
<section id="print" class="scr kit" hidden>
${header(d.name, 'pr-back', '<button class="circ" id="pr-new" aria-label="別の問題にする"><i data-ic="shuffle"></i></button>')}
${printHTML(d.levels)}
</section>
`;
}
