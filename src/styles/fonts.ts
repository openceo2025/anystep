/* 文字（フォント）。Google Fonts から読まずに、このサイトから配る。
 * 外のサービスへの通信をなくす（子どもの端末の情報を外へ出さない）ためと、外のサービスが止まっても同じ見た目で出すため。
 *
 * どちらも SIL Open Font License 1.1（自由に使い、配ってよい）。npm の @fontsource から、使う太さだけを読む。
 *   Zen Maru Gothic … 画面の文字（500 / 700 / 900）
 *   Noto Serif      … 式の文字（400 / 500、立体と斜体）
 * 文字の種類ごとに小さなファイルに分かれていて（unicode-range）、ブラウザは画面に出る文字のぶんだけを読みこむ。
 * 「−」(U+2212)「×」「÷」は、Noto Serif の latin の範囲に入っている。
 *   Root Sign       … 「√」の1文字だけ（root.css）
 *
 * CSS の @import ではなく、ここ（JS）から読む。vite.config.ts の woff2Only（woff の指定を消す）を通すため。 */
import '@fontsource/zen-maru-gothic/500.css';
import '@fontsource/zen-maru-gothic/700.css';
import '@fontsource/zen-maru-gothic/900.css';
import '@fontsource/noto-serif/400.css';
import '@fontsource/noto-serif/500.css';
import '@fontsource/noto-serif/400-italic.css';
import '@fontsource/noto-serif/500-italic.css';
import './root.css';
