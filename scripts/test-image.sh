#!/usr/bin/env bash
# Builds the image and checks it with the limits of the cluster.
# Needs Docker and a finished `pnpm build`, so it runs in CI.
set -euo pipefail

base=http://127.0.0.1:8080
policy=$(sed -n 's/.*add_header Content-Security-Policy "\(.*\)" always;/\1/p' default.conf)

docker build --quiet --target production --tag site-test .
trap 'docker logs site-test; docker rm --force site-test > /dev/null' EXIT
docker run --detach --name site-test --user 1000:0 --read-only --tmpfs /tmp:size=16m \
  --cap-drop ALL --security-opt no-new-privileges --memory 128m \
  --publish 127.0.0.1:8080:8080 site-test
curl --silent --output /dev/null --retry 20 --retry-delay 1 --retry-all-errors "$base/"

# check <path> <status> <type>
check() {
  local head
  head=$(curl --silent --show-error --output /dev/null --dump-header - "$base$1" | tr -d '\r')
  fail() { printf 'FAIL %s: %s\n%s\n' "$1" "$2" "$head"; exit 1; }
  grep -q "^HTTP/1.1 $2 " <<< "$head" || fail "$1" "expected status $2"
  grep -qi "^content-type: $3" <<< "$head" || fail "$1" "expected type $3"
  grep -qx 'Server: nginx' <<< "$head" || fail "$1" "shows more than the name nginx"
  [ "$(grep -ci '^content-security-policy:' <<< "$head")" = 1 ] || fail "$1" "expected one policy"
  grep -qxF "Content-Security-Policy: $policy" <<< "$head" || fail "$1" "wrong policy"
}

[ -n "$policy" ] || { echo 'FAIL no policy in default.conf'; exit 1; }
check / 200 text/html
check /missing 404 text/html
check "$(sed -n 's/.*href="\(\/_astro\/[^"]*\.css\)".*/\1/p' dist/index.html | head -1)" 200 text/css
check /instructions 200 text/html
check /instructions/ 200 text/html
check /character-sheet 200 text/html
check /images/bg.png 200 image/png
echo PASS
