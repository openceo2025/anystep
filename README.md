# 方程式STEP

一次方程式の解き方を、式が1行ずつ動くアニメーションで見せる教材です（中学1年向け）。
どの手でも、その場で「なぜそうしていいの？」を開けます。問題はレベル別にランダムに出るほか、自分で入力もできます。
「〇〇STEP」シリーズの1つ目で、サーバーなしの静的サイトとして動きます（Vite + TypeScript、実行時に読みこむ外部ライブラリなし）。

計画・いまの状態・次にやることは [docs/PLAN.md](docs/PLAN.md)、Phase 1 の設計は [docs/PHASE1.md](docs/PHASE1.md)、作業のきまりは [CLAUDE.md](CLAUDE.md)、公開のしかたは [docs/DEPLOY.md](docs/DEPLOY.md) にあります。

いまは `https://step.mind-atlas.org/equation/` で限定公開しています（検索に出さない。2026-12-08 から）。

## 動かし方

Node 24 以上が要ります（`.ts` をそのまま実行するため）。

| コマンド | すること |
|---|---|
| `npm install` | 必要なものを入れる |
| `npm run dev` | 開発サーバー（http://localhost:8123/equation/） |
| `npm run check` | 型チェック＋テスト（約40秒） |
| `npm run test:full` | テストを、出荷条件の回数（ランダム10万問など）で回す（約60秒） |
| `npm run e2e` | ビルドして、ブラウザでテスト（約1.5分）。はじめての PC では先に `npx playwright install chromium` |
| `npm run build` | 本番用のファイルを `dist/` に作る |
| `npm run preview` | `dist/` を見る（http://localhost:8124/equation/） |
| `bash deploy/deploy.sh` | VPS（step.mind-atlas.org）に出す。Git Bash から。くわしくは [docs/DEPLOY.md](docs/DEPLOY.md) |

このPCではポート 5173 が使えないので、開発は 8123、preview は 8124、e2e は 8125 を使います。

### ビルド結果の大きさ（2026-12-15）

| もの | 大きさ | gzip |
|---|---|---|
| JS（方程式STEP） | 71KB | 26KB |
| CSS（方程式STEPのページ） | 20KB | 5KB |
| CSS（文字の指定。どのページも同じ共通ファイル `fonts-*.css`） | 283KB | 97KB |
| 文字のファイル（woff2、398個） | 合わせて 6.5MB | — |
| `dist/` 全体 | 6.9MB | — |

文字のファイルは、文字の種類ごとに小さく分かれています。ブラウザが読むのは、画面に出る文字のぶんだけです（入力画面で23個）。文字の CSS の大半は、その分け方の指定（unicode-range）です。文字の CSS は共通ファイルなので、ステップのページがふえても1回読めばすみます（`vite.config.ts` の `codeSplitting`）。

## フォルダの構成

```
legacy/equation-step.html   旧版（1ファイルのHTML）。テストの正解なので変更しない
index.html                  入口。いまは /equation/ へ送るだけ
equation/index.html         方程式STEPのページ（画面の骨組み）
src/core/                   どのステップでも使うもの（ステップ定義の型、入力エディタ、有理数、アニメーション、履歴、計測、共有、画面の道具）
src/shell/                  画面のわく（シェル）。ホーム・入力・解く画面・「なぜ？」シート・URL。中身はステップ定義からもらう
src/steps/equation/         方程式STEP
  model / render / steps / why / generate / parse / codec
                            エンジン。画面に依存しないので、Node のテストでそのまま動く
  ui/step.ts                ステップ定義（シェルに渡す、方程式ならではの中身）
  ui/view.ts                式の描画
  main.ts                   起動（startStep(equationStep) だけ）
src/styles/                 見た目（app.css）と文字（fonts.ts）
tests/                      Node のテスト（node --test）
e2e/                        ブラウザのテスト（Playwright）
deploy/                     VPS に出すしくみ（deploy.sh と、サーバーに置く設定の元）
.env.deploy                 公開する版だけの設定（計測の送り先）
docs/                       計画と設計、公開のしかた、子どもテストのやり方
```

くわしい地図は [docs/PLAN.md の 5.](docs/PLAN.md) にあります。

## テストの考え方

- **旧版が正解。** 旧版のスクリプトを Node でそのまま動かし、同じ種の乱数で、同じ問題・同じ途中式・同じ描画・同じ「なぜ？」・同じエラー文言が出るかを比べます。入力エディタも、ランダムなキー操作で旧版と同じ中身・カーソル・描画になるかを見ます。
- **途中式の性質。** どの行でも解が変わらない（等式が保たれる）こと、正しい答えで終わることを、ランダムな出題と入力式でたくさん確かめます（ふだんは各レベル1万問と入力式3万本、`test:full` では各レベル2.5万問と入力式10万本）。
- **前に配ったリンク。** 共有URLのコードと開いたときの式を `tests/data/frozen-codes.ts` に固定し、いつまでも同じ式に開くことを確かめます。この表の行は消しません。
- **文言の棚卸し。** 旧版の画面に出ていた日本語が、新しいソースのどこかに残っているかを確かめます。意図して変えた文言は、理由つきで表に書きます。
- **ブラウザで（e2e）。** ビルドしたものを開き、ひととおりの流れ、スマホ幅で式がはみ出さないか（各レベル2,000問から長い50問 × 幅 320 / 375 / 768）、アニメーションの時間と目印、このサイトの外への通信が無いことを確かめます。

## 共有URLのしくみ

URL が正です。画面は URL から作るので、再読みこみしても、リンクを人に送っても、同じ問題・同じ途中式が開きます。

| URL | 画面 |
|---|---|
| `/equation/` | ホーム（レベルをえらぶ） |
| `/equation/?s=input` | 問題を入力 |
| `/equation/?q=コード` | その式を解く（入力した問題） |
| `/equation/?q=コード&lv=2` | その式を解く（中級として出題された問題） |
| `/equation/?lv=2` | 中級の問題を1問つくって、上の形に置きかえる |

コードは、LINE やメールでリンクが途中で切れないよう、英数字と `-` `.` だけで書きます。

| コード | 意味 | コード | 意味 |
|---|---|---|---|
| `0-9` `.` `x` | そのまま | `P` | + |
| `-` | − | `T` | × |
| `D` | ÷ | `O` `C` | ( ) |
| `F` 分子 `V` 分母 `Z` | 分数 | `E` | ＝（左辺と右辺の区切り） |

例：`4x − 9 = 11` → `4x-9E11`、`(2x+3)/4 = x − 1/2` → `F2xP3V4ZEx-F1V2Z`

- 入力した式は「打ったとおり」をコードにします（分数と ÷ を区別できます）。出題された式も、同じ形のコードにします。
- コードは 240 文字まで、分数の中の分数は 3 段までです。
- 一度配ったコードは、ずっと同じ式に開くようにします（コードの形を変えるときも、前の形を読めるようにする）。

## 計測で送るもの・送らないもの

利用者はほぼ全員が子どもなので、だれが使ったかは知らなくてよい、という考えで作っています（約束はコードの [src/core/metrics.ts](src/core/metrics.ts) の先頭にも書いてあります）。

- 送り先（`VITE_METRICS_URL`）が無いビルドは、何も送りません（`npm run dev`・`preview`・`e2e` はこれ）。公開している版（`deploy.sh` が `.env.deploy` を使ってビルドする）だけが、同じサーバーの受け口 `/m` に送ります。ブラウザで「追跡しないでください」（DNT / GPC）が有効なときも送りません。
- **送るもの**：サービス名、ステップ名、出来事の名前と中身、「はじめて使った週の月曜日」、「使った日数の区分」（1 / 2 / 3-6 / 7-13 / 14+）。
  - 出来事：`visit`（ページを開いた）、`day`（その日の最初の1回）、`start`（問題を開いた）、`done`（最後まで進んだ）、`why`（「なぜ？」を開いた）、`mode`（ふつう／こまかく）、`share`（共有した）、`input_error`（入力のエラー。決まった文言だけ）、`bad_link`（開けないリンク）。
- **送らないもの**：名前・メール・端末を見分ける番号、Cookie、入力した式。
- **受け口で残すもの**：受けとった中身と、受けとった時刻だけ。IP アドレスや端末の種類は残しません（nginx の設定は `deploy/nginx/`、記録の見かたは [docs/DEPLOY.md](docs/DEPLOY.md)）。
- **端末に保存するもの**（localStorage）：`as-first` `as-days` `as-last` `as-week`（計測のための日付と日数）、`hs-draft`（入力中の式の下書き）、`hs-fine`（途中式のくわしさ）。

## 文字（フォント）

Google Fonts は使わず、このサイトから配ります（外への通信をなくすため）。

- [Zen Maru Gothic](https://fonts.google.com/specimen/Zen+Maru+Gothic)（画面の文字）、[Noto Serif](https://fonts.google.com/noto/specimen/Noto+Serif)（式の文字）
- どちらも SIL Open Font License 1.1。npm の [@fontsource](https://fontsource.org/) から入れています（[src/styles/fonts.ts](src/styles/fonts.ts)）。
