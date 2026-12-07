#!/usr/bin/env bash
# いまのコミットをテストしてビルドし、VPS（step.mind-atlas.org）に出す。
#
# 使い方（Git Bash で）: bash deploy/deploy.sh
#   変えたいときだけ：ANYSTEP_HOST（送り先）、ANYSTEP_KEY（鍵）、ANYSTEP_SITE（確かめる URL）、
#   ANYSTEP_CURL_OPTS（確かめるときの curl に足すもの。DNS より前に試すときの --resolve など）
#
# サーバーでのしくみ（くわしくは docs/DEPLOY.md）：
#   /var/www/anystep-step/releases/<日時>-<コミット>/  1回ごとのビルド
#   /var/www/anystep-step/current                       nginx が配る版（上のどれかへのリンク）
# 新しい版を置ききってから current を一度に切りかえるので、出しているとちゅうに、こわれたページは見えない。
set -euo pipefail
cd "$(dirname "$0")/.."

HOST="${ANYSTEP_HOST:-root@160.251.141.158}"
KEY="${ANYSTEP_KEY:-$HOME/.ssh/mind-atlas-api-key-01.pem}"
SITE="${ANYSTEP_SITE:-https://step.mind-atlas.org}"
BASE=/var/www/anystep-step
remote() { ssh -i "$KEY" -o BatchMode=yes -o ConnectTimeout=15 "$HOST" "$@"; }

# 版の名前にコミットを入れて、何を出したか分かるようにする。そのため、コミットしていない変更があれば止める。
if [ -n "$(git status --porcelain)" ]; then
  echo "コミットしていない変更があります。コミットしてから出してください。" >&2
  exit 1
fi
NAME="$(date +%Y%m%d-%H%M%S)-$(git rev-parse --short HEAD)"
echo "== 出す版: $NAME"

# テストが通らないものは出さない
npm run check
npm run e2e

# 公開する版だけ、計測をサーバーの受け口（/m）へ送る（送り先は .env.deploy）。
# 開発中やテストのビルドは、どこへも送らない。
npm run build -- --mode deploy
if ! grep -q 'sendBeacon' dist/assets/*.js || ! grep -qE '[`"'"'"']/m[`"'"'"']' dist/assets/*.js; then
  echo "ビルドに計測の送り先（/m）が入っていません。" >&2
  exit 1
fi

# 小さなファイルが400ほどあるので、1つの tar にまとめて送る
tar -czf - -C dist . | remote "set -e; mkdir -p $BASE/releases/$NAME; tar --no-same-owner -xzf - -C $BASE/releases/$NAME"

remote "BASE=$BASE NAME=$NAME bash -s" <<'EOF'
set -euo pipefail
cd "$BASE"
new="releases/$NAME"
chmod -R u=rwX,go=rX "$new"
# 前の版の assets も、新しい版に写しておく。開いたままの古いページが、
# 前の版のファイル名（あとから読む文字のファイルなど）で読みに来ても、404 にしないため。
if [ -d current/assets ]; then cp -a --update=none current/assets/. "$new/assets/"; fi
# リンクを作ってから mv で置きかえると、切りかえが一瞬ですむ
ln -sfn "$new" current.tmp
mv -T current.tmp current
# 古い版は、新しい5つと、いま配っている版だけを残す
now="$(readlink current)"
ls -1d releases/*/ | sed 's:/$::' | sort | head -n -5 | while read -r d; do
  [ "$d" = "$now" ] || rm -rf -- "$d"
done
echo "== 配っている版: $now"
EOF

# 確かめる：配っているページが、いまビルドしたものか（JS のファイル名で比べる）
want="$(grep -o 'assets/[^"]*\.js' dist/equation/index.html | awk 'NR==1')"
# shellcheck disable=SC2086  # ANYSTEP_CURL_OPTS は、わざと空白で区切って渡す
got="$(curl -fsS ${ANYSTEP_CURL_OPTS:-} "$SITE/equation/" | grep -o 'assets/[^"]*\.js' | awk 'NR==1' || true)"
if [ -n "$want" ] && [ "$want" = "$got" ]; then
  echo "== 確認できました: $SITE/equation/ は新しい版です（$want）"
else
  echo "== 確認できませんでした: ほしいもの=$want / 実際=${got:-（ページが取れない）}" >&2
  exit 1
fi
