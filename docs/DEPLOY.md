# 公開のしかた（VPS）

いまは、全50単元とホームを `https://step.mind-atlas.org/` で限定公開しています（検索に出さない。方程式STEPは 2026-12-08 から、ほかの単元とホームは 2026-12-24 から）。
ここには、サーバーのどこに何を置いたか、出し方、もどし方、計測の記録の見かたを書きます。
公開（出すこと）は、ユーザーの OK のあとで行います（[CLAUDE.md](../CLAUDE.md)）。

## 1. いまの形

- サイト：`https://step.mind-atlas.org/`（テーマを選ぶページ）と、`/<単元>/`（方程式STEPは `/equation/`）
- サーバー：mind-atlas.org と同じ VPS（ConoHa、Ubuntu 24.04、nginx 1.24）。IP アドレスは `160.251.141.158`。
- 入り方：Git Bash から `ssh -i ~/.ssh/mind-atlas-api-key-01.pem root@160.251.141.158`
  - PowerShell からスクリプトを ssh に流しこまない（文字コードと改行が化ける）。Git Bash の ssh を使う。
- 同じ nginx で、ほかのサイト（mind-atlas.org・beta・play・aurora など）が動いている。それらのファイルにはさわらない。

| サーバーの場所 | 中身 | 元（このリポジトリ） |
|---|---|---|
| `/var/www/anystep-step/releases/<日時>-<コミット>/` | ビルドしたもの。1回出すごとに1つ。新しい5つを残す | `dist/` |
| `/var/www/anystep-step/current` | いま配っている版へのリンク | — |
| `/var/www/anystep-step/acme/` | 証明書をとるときの確認用 | — |
| `/etc/nginx/sites-available/step-anystep`（`sites-enabled` にリンク） | nginx の設定 | `deploy/nginx/step-anystep.conf`（証明書の前は `step-anystep.http-only.conf`） |
| `/etc/logrotate.d/anystep` | 計測の記録を月ごとにまとめ、10年ぶん残す | `deploy/logrotate-anystep` |
| `/etc/letsencrypt/renewal-hooks/deploy/step-anystep-reload-nginx` | 証明書が更新されたら、nginx に読みなおさせる | `deploy/letsencrypt-reload-nginx` |
| `/var/log/anystep/metrics.log` | 計測の記録 | — |
| `/var/log/nginx/step-anystep.access.log`・`.error.log` | アクセスとエラーの記録（ほかの nginx の記録と同じく14日で消える） | — |

## 2. 出す

1. 変更をコミットする（コミットしていない変更があると、`deploy.sh` は止まる。版の名前にコミットを入れるため）。
2. Git Bash で `bash deploy/deploy.sh`。全部で10分ほど。
   - `npm run check` と `npm run e2e` を通す → `vite build --mode deploy` でビルドする（計測の送り先 `/m` が入る。`.env.deploy`）→ 1つの tar にして送る → `current` を一度に切りかえる → ページが新しい版になったか確かめる。
   - 最後に「確認できました」と出れば済み。
3. ブラウザで開いて、目で見る。

前の版の `assets/` は、新しい版にも写しておく。開いたままのページが、前の版のファイル（あとから読む文字のファイルなど）を読みに来ても、404 にしないため。

## 3. もどす

```bash
ssh -i ~/.ssh/mind-atlas-api-key-01.pem root@160.251.141.158
cd /var/www/anystep-step
ls releases
ln -sfn releases/<もどしたい版> current.tmp && mv -T current.tmp current
```

## 4. 計測の記録を見る

```bash
ssh -i ~/.ssh/mind-atlas-api-key-01.pem root@160.251.141.158 'cat /var/log/anystep/metrics.log'
```

- 前の月までの分は `metrics.log-YYYYMM.gz`（月がかわると、logrotate がまとめる）。
- 1行が1件：`{"t": 受けとった時刻（日本時間）, "b": アプリが送った JSON を文字列にしたもの}`。`b` の中身は [README の「計測で送るもの・送らないもの」](../README.md) のとおり。
- 受け口に鍵は無いので、だれでも送れる。数えるときは、形のおかしい行を捨てる。
- ロボット（自動で見て回るプログラム）も来る。証明書を出すと公開の記録に載るので、それを見て、すぐに来る。2026-12-08 は、証明書を出して1分ほどで `/.env` などをさぐるアクセスがあり、JS を動かして `day`・`visit` を送ってきたものも2件あった。数えるときは、`start` の無い `day`・`visit` の扱いなどを考える。
- IP アドレス・端末の種類・Cookie は、どこにも書かない。受け口で断ったもの（405・413・429）は、アクセスの記録の方に、IP アドレスなしで残る。
- 再訪率の数え方は [src/core/metrics.ts](../src/core/metrics.ts) の先頭と、[PLAN.md](PLAN.md) の P0-2 にある。

## 5. nginx の設定を変える

1. このリポジトリの `deploy/nginx/step-anystep.conf` を直して、コミットする。
2. 写して、`nginx -t` が通ったときだけ読みこませる（通らなければ元にもどす）：

```bash
K=~/.ssh/mind-atlas-api-key-01.pem; H=root@160.251.141.158
ssh -i $K $H 'cat > /tmp/step-anystep.new' < deploy/nginx/step-anystep.conf
ssh -i $K $H 'F=/etc/nginx/sites-available/step-anystep; cp -a $F /tmp/step-anystep.old && install -m 644 /tmp/step-anystep.new $F && if nginx -t; then systemctl reload nginx; else install -m 644 /tmp/step-anystep.old $F; echo もどした; fi'
```

3. ほかのサイトが変わっていないかを見る（サーバーの中で）：
   - `curl -s -o /dev/null -w "%{http_code}" https://mind-atlas.org/` が 200
   - `curl -s -o /dev/null -w "%{http_code}" -H "Host: unknown.example" http://127.0.0.1/` が 308（名前の合わないアクセスは、いままでどおり aurora の設定が受ける）

## 6. はじめに一度だけすること（作り直すときも、この順で）

2026-12-08 にしたこと：

1. ディレクトリを作る：`/var/www/anystep-step/releases`、`/var/www/anystep-step/acme`（どれも 755）、`/var/log/anystep`（root:adm、755）
2. `step-anystep.http-only.conf` を `/etc/nginx/sites-available/step-anystep` に置き、`/etc/nginx/sites-enabled/` にリンクする → `nginx -t` → `systemctl reload nginx`
3. `logrotate-anystep` と `letsencrypt-reload-nginx` を置く（上の表の場所。hook は 755）
4. 出す。DNS の前だったので、名前を IP に向けて確かめた：
   `ANYSTEP_SITE=http://step.mind-atlas.org ANYSTEP_CURL_OPTS="--resolve step.mind-atlas.org:80:160.251.141.158" bash deploy/deploy.sh`
5. DNS：ムームーDNS の「カスタム設定」で、`mind-atlas.org` に `step` の A レコード（`160.251.141.158`）を足した（ユーザー）。
6. 証明書をとった（DNS が引けるようになってから。先に、確認用の場所に置いた試しのファイルが外から読めることを確かめた）：
   `certbot certonly --webroot -w /var/www/anystep-step/acme -d step.mind-atlas.org --non-interactive`
   - mind-atlas.org のほかの証明書と同じアカウント。期限は 2027-03-08。更新は certbot.timer が自動でする。更新のあとの nginx の読みなおしは、3. の hook がする。
   - `certbot renew --dry-run --cert-name step.mind-atlas.org` も通った（端末なしで動かすと、はじめにわざと数分待つ）。
7. `step-anystep.conf`（https あり）に置きかえた（5. の手順）。http は、証明書の確認用と `/m-sink` のほかは https へ案内する。
8. https で確かめた：`bash deploy/deploy.sh`（いつもの形）、curl、本物のブラウザ。

## 7. 気をつけること

- **https は必須。** mind-atlas.org が `Strict-Transport-Security`（`includeSubDomains; preload`）を出しているので、mind-atlas.org を開いたことのあるブラウザは、step.mind-atlas.org も https でしか開かない。証明書が切れると、そのブラウザでは開けなくなる（`certbot renew --dry-run` で、更新できるか試せる）。
- **名前の合わないアクセスを横取りしない。** nginx は default_server の指定が無いと、最初に読んだ server を、名前の合わないアクセスの受け手にする。設定のファイル名（`step-anystep`）は、`aurora` より後ろに並ぶ名前にしてある。
- **listen にオプション（http2 など）を足さない。** 同じポートのほかのサイトにも効いてしまう。
- **server ごとに access_log を書く。** http の段（`conf.d`）に mind-atlas の解析用の記録があり、書かないと、そこへ IP アドレスつきで流れこむ。
- **Git Bash から、パスに見える値（`/m` など）を環境変数で Windows のプログラム（node など）に渡さない。** `M:/` に書きかえられる。計測の送り先を `.env.deploy` に書いてあるのはこのため（2026-12-08、`deploy.sh` の確かめで見つかった）。

## 8. 全単元をはじめて出したとき（2026-12-24）

ユーザーの OK（2026-12-24「限定公開して」）のあと、この順でした。出した版は `releases/20261224-205737-0e9e4b7`。

- 出す前の版（方程式STEPだけ。`/` は `/equation/` へ送る）は `releases/20261208-214309-45ec81a`。もどすときは「3. もどす」の手順で、ここへ。
- 出したあと、本物のブラウザで、全50単元を開いて確かめた（レベル1の問題を答えまで・入力・まとめ・共有リンク）。同じサーバーのほかのサイトは、前と同じ返事のままだった。
- スマホの実機では、まだ見ていない。

0. **型を足したり直したりしていたら、`node scripts/freeze.ts` を動かしてコミットする。** 出したあとは、共有リンクのコードを変えられない（`tests/data/frozen-kinds.json` が、いまの形を覚えている）。**これからも、出すたびに同じ。**
1. **`/` の転送のことを知っておく。** これまでの版は、`/` の `index.html` が `/equation/` へ送るだけのページだった（nginx ではなく、ページの中身）。新しい版では、`/` がテーマを選ぶページになる。前に配ったリンクは、どちらも残る：
   - `/equation/?q=…`（方程式の共有リンク）は、いままでどおり開く。
   - `/?q=…`・`/?lv=…`・`/?s=…` は、新しいホームが `/equation/` へ送る（`scripts/pages.ts` が `<head>` に入れる1行）。
2. **nginx の設定に足したもの**（`deploy/nginx/step-anystep.conf`。5. の手順で写した）：
   - `manifest.webmanifest` の種類：nginx 1.24 の mime.types に無いので、`application/octet-stream` になる。そこで `location = /manifest.webmanifest { default_type application/manifest+json; … }` を足した。**location の中で add_header を書くと、上の段の5つが受けつがれなくなる**ので、書かない。
   - `gzip_types` に `application/manifest+json` を足した。
   - `/og/*.png`・`/icon-*.png` は、毎回確かめる設定（`no-cache`）のままでよい。画像を作りなおしたとき、すぐ変わる。
3. `bash deploy/deploy.sh`。送る量は `dist/` 全部で約22MB。`npm run check` と `npm run e2e` を通すので、10分ほどかかる。
4. 目で見る：`/`、3つの学年、単元をいくつか（式・関数・図形・データから1つずつ）、入力、プリント。スマホの実機でも。
5. リンクの画像：`og:image` は `https://step.mind-atlas.org/og/<id>.png` を指している（`scripts/pages.ts` の `SITE`）。ドメインを変えるときは、ここも変える。LINE などは前の画像を覚えているので、変わるまで時間がかかる。
6. 検索に出すとき（公開）は、`scripts/pages.ts` の `noindex` と、nginx の `X-Robots-Tag` の両方を外す（[PLAN.md](PLAN.md) の 8.）。
