/* ステップのページの画面（ホーム・問題を入力・解く）の HTML を、ステップ定義から組み立てる。
 *
 * もとは equation/index.html に直接書いていたもの（P1-1 で移した）。ステップがふえても、画面の作りは1か所で直せる。
 * 見た目を変えないよう、要素・id・クラス・文言は前と同じにしてある（e2e/screens.spec.ts の画面写真で確かめる）。
 * <head>（タイトル・説明・OGP）と <noscript> は、検索やリンクの表示に要るので、各ページの HTML に残す。 */
import type { InputDef, LevelDef } from '../core/step.ts';

/** シェルが組み立てるのに要るもの（StepDef の一部） */
export interface ShellPage {
  name: string;
  levels: LevelDef[];
  homeFoot: string;
  input: InputDef;
}

function levelCard(l: LevelDef): string {
  return `<button class="card ${l.cls}" data-lv="${l.lv}" id="go-lv${l.lv}"><span class="ic"><i data-ic="${l.icon}"></i></span><span class="ctx"><span class="t1">${l.name}</span><span class="t2" style="display:block">${l.sub}</span></span><i class="chev" data-ic="right"></i></button>`;
}

/** 左上の「もどる」、まん中のステップ名、右のボタン（無ければ空） */
const header = (name: string, backId: string, right: string): string => `  <header class="hdr">
    <button class="circ" id="${backId}" aria-label="もどる"><i data-ic="left"></i></button>
    <div><div class="ttl">${name}</div><span class="bar"></span></div>
    ${right}
  </header>`;

export function pageHTML(d: ShellPage): string {
  const [sL, sR] = d.input.sides;
  return `

<section id="home" class="scr">
  <div class="home-top">
    <h1>${d.name}</h1>
    <span class="bar"></span>
  </div>
  <nav class="menu">
${d.levels.map((l) => '    ' + levelCard(l)).join('\n')}
    <button class="card c5" id="go-input"><span class="ic"><i data-ic="pencil"></i></span><span class="ctx"><span class="t1">問題を入力</span></span><i class="chev" data-ic="right"></i></button>
  </nav>
  <p class="foot">${d.homeFoot}</p>
</section>

<section id="input" class="scr" hidden>
${header(d.name, 'in-back', '<span></span>')}
  <h2 class="h2">問題を入力</h2>
  <div class="icard">
    <div class="sidelbl"><span id="lbl-L" class="on">${sL}</span><span class="mid"></span><span id="lbl-R">${sR}</span></div>
    <div class="edwrap">
      <div class="eside on" id="ed-L" role="textbox" aria-label="${sL}" tabindex="0"></div>
      <div class="eeq">=</div>
      <div class="eside" id="ed-R" role="textbox" aria-label="${sR}" tabindex="0"></div>
    </div>
    <div class="mv">
      <button id="mv-left"><i data-ic="left"></i>左に移動</button>
      <button id="mv-right">右に移動<i data-ic="right"></i></button>
    </div>
    <div class="emsg" id="emsg"></div>
  </div>
  <div class="kp" id="kp">
    <div class="fn4">
${d.input.fnKeys}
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
    <div class="eqbox" id="sv-prob"></div>
    <div class="goal" id="sv-goal"><i data-ic="bulb"></i><div><div class="gl">いまの目的</div><div class="gt" id="sv-goal-t"></div></div></div>
  </div>
  <div class="lhead">
    <span class="lt">途中式</span>
    <div class="seg" role="group" aria-label="途中式のくわしさ">
      <button id="md-n" aria-pressed="false">ふつう</button><button id="md-f" aria-pressed="true">こまかく</button>
    </div>
  </div>
  <ol class="steps" id="steps"></ol>
  <div id="done"></div>
  <div class="spacer"></div>
  <div class="ctrl">
    <button id="c-first"><i data-ic="first"></i>最初へ</button>
    <button id="c-prev"><i data-ic="prev"></i>1つもどる</button>
    <button id="c-play" aria-label="いまの手順のアニメーションをもう一度再生"><i data-ic="play"></i><span>再生</span></button>
    <button id="c-next" class="pri"><span class="tip">ここをおしてスタート</span><i data-ic="next"></i>1つすすむ</button>
  </div>
</section>

`;
}
