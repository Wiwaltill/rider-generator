#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
cp -R app public portal-version.json "$tmp/"
cp tests/mock.php "$tmp/app/"
sed -e 's/\$this->https(...)/mockPortal(...)/' "$tmp/app/Portal.php" > "$tmp/app/injected.php"
mv "$tmp/app/injected.php" "$tmp/app/Portal.php"
sed -e "s|^\\\$base=.*|require __DIR__.'/mock.php'; \\\$base='https://rider.example.org';|" app/sso.php > "$tmp/app/sso.php"
"${PHP:-php}"  -S 127.0.0.1:18946 -t "$tmp/public" >"$tmp/server.log" 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
mkdir -p "$tmp/public/tools/rider"
cp -R public/. "$tmp/public/tools/rider/"
ln -sf "$tmp/public/index.php" "$tmp/public/tools/rider/index.php"
sleep 1
kill -0 "$server"
RIDER_MOCK_SCENARIO="$tmp/app/scenario" node tests/editor.cjs
