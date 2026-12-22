/* 日本語の短い文を、文節の切れ目だけで折り返すようにする。画面には依存しない。
 *
 * ブラウザは、日本語をどの字の間でも折り返すので、「方／程式」のように言葉の途中で切れることがある。
 * CSS の word-break:auto-phrase は iPhone（Safari）では使えないので、切ってよい所を自分で決める。
 * 見出しやカードの一言のような、短い文に使う（長い文章は、ふつうの折り返しのほうが読みやすい）。 */

const KANJI = /[一-龥々〆ァ-ヶA-Za-z0-9０-９√「『（(]/;
/** 文節に分ける。「を」と読点のあとはいつでも、ほかの助詞のあとは、次が漢字・カタカナ・数・かっこのときに切る */
export function phrases(s: string): string[] {
  const out: string[] = [];
  let cur = '';
  const cs = [...s];
  cs.forEach((c, i) => {
    cur += c;
    const n = cs[i + 1];
    if (n === undefined || /[、。」』）)！？!?・〜]/.test(n)) return;
    const fr = /分の$/.test(cur) && /[0-9０-９]/.test(n);
    if (/[、。！？!?・]/.test(c) || c === 'を' || (/[にではがのともへるくすたて]/.test(c) && KANJI.test(n) && !fr)) {
      out.push(cur);
      cur = '';
    }
  });
  if (cur) out.push(cur);
  return out;
}
const esc = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/** 折り返してよい所だけで折り返す HTML（.w は kit.css） */
export const phraseHTML = (s: string): string =>
  phrases(s)
    .map((p) => `<span class="w">${esc(p)}</span>`)
    .join('');
