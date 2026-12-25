#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
tmp=$(mktemp -d "${TMPDIR:-/tmp}/rider-test.XXXXXXXX")
cp -R app public portal-version.json "$tmp/"
cp tests/mock.php "$tmp/app/"
sed -e 's/\$this->https(...)/mockPortal(...)/' "$tmp/app/Portal.php" > "$tmp/app/injected.php"
mv "$tmp/app/injected.php" "$tmp/app/Portal.php"
sed -e "s|^\\\$base=.*|require __DIR__.'/mock.php'; \\\$base='https://rider.example.org';|" app/sso.php > "$tmp/app/sso.php"
"${PHP:-php}" tests/saml-http-fixture.php "$tmp/app" https://rider.example.org/portal-login init
cat > "$tmp/router.php" <<'PHP'
<?php
if(parse_url($_SERVER['REQUEST_URI'],PHP_URL_PATH)==='/portal-login'){
    $_SERVER['SCRIPT_NAME']='/portal-login.php';require __DIR__.'/public/portal-login.php';return true;
}
return false;
PHP
port=${RIDER_TEST_PORT:-18946}
"${PHP:-php}"  -S "127.0.0.1:$port" -t "$tmp/public" "$tmp/router.php" >"$tmp/server.log" 2>&1 &
server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
mkdir -p "$tmp/public/tools/rider"
cp -R public/. "$tmp/public/tools/rider/"
ln -sf "$tmp/public/index.php" "$tmp/public/tools/rider/index.php"
sleep 1
kill -0 "$server"
RIDER_MOCK_SCENARIO="$tmp/app/scenario" RIDER_SAML_FIXTURE="$tmp/app" node "${RIDER_BROWSER_TEST:-tests/editor.cjs}"
