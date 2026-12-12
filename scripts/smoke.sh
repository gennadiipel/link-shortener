#!/usr/bin/env bash
# Run against a disposable Compose stack. This check stops and restarts Redis.
set -euo pipefail

proxy=${SMOKE_PROXY_URL:-http://localhost:8080}
origin=${SMOKE_FRONTEND_URL:-http://localhost:3000}
api=$proxy/api
destination=https://example.com/
redis() { docker compose exec -T redis redis-cli --raw "$@"; }
expect_opens() {
  for _ in {1..30}; do
    [[ $(redis GET "opens:$1") == "$2" ]] && return 0
    sleep 0.1
  done
  echo "Timed out waiting for $2 opens on $1" >&2
  return 1
}
create() {
  curl -fsS -H 'Content-Type: application/json' -d '{"targetUrl":"https://example.com/"}' "$api/links"
}
expect_redirect() {
  local headers
  local target=${2:-$destination}
  headers=$(curl -sS --max-time 3 -D - -o /dev/null "$1" | tr -d '\r')
  grep -Eq '^HTTP/.* 302 ' <<<"$headers"
  grep -Fxiq "location: $target" <<<"$headers"
  grep -Fxiq 'cache-control: no-store' <<<"$headers"
}

curl -fsS "$origin/" >/dev/null
curl -fsS "$api/hello" | jq -e '.message == "Hello, world!"' >/dev/null
headers=$(curl -fsS -X OPTIONS -H "Origin: $origin" -H 'Access-Control-Request-Method: DELETE' \
  -D - -o /dev/null "$api/links/abc1234" | tr -d '\r')
grep -Fxiq "access-control-allow-origin: $origin" <<<"$headers"
grep -Eiq '^access-control-allow-methods: .*DELETE' <<<"$headers"

created=$(create)
hot=$(jq -er .shortUrl <<<"$created")
code=${hot##*/}
secret=$(jq -er .secretCode <<<"$created")
expect_redirect "$hot"
# Removing the Redis target proves the following requests hit shared memory.
redis DEL "url:$code" >/dev/null
for _ in {1..16}; do expect_redirect "$hot"; done
expect_opens "$code" 17
dashboard="$api/links/$code/dashboard?secretCode=$secret"
curl -fsS "$dashboard" | jq -e '.isDeleted == false' >/dev/null
test "$(curl -sS -X DELETE -o /dev/null -w '%{http_code}' "$api/links/$code?secretCode=$secret")" = 204
curl -fsS "$dashboard" | jq -e '.isDeleted and .opens == "17"' >/dev/null
test "$(curl -sS -o /dev/null -w '%{http_code}' "$api/links/$code/redirect")" = 404
curl -sS "$api/links/$code/redirect" | jq -e '.message == "Link not found."' >/dev/null

expect_redirect "$proxy/void000" "$origin/404"
expect_redirect "$proxy/not-a-code" "$origin/404"
created=$(create)
deleted=$(jq -er .shortUrl <<<"$created")
secret=$(jq -er .secretCode <<<"$created")
test "$(curl -sS -X DELETE -o /dev/null -w '%{http_code}' "$api/links/${deleted##*/}?secretCode=$secret")" = 204
expect_redirect "$deleted" "$origin/404"

cold=$(create | jq -er .shortUrl)
code=${cold##*/}
[[ $code =~ ^[a-z0-9]{7}$ ]]
redis DEL "opens:$code" >/dev/null
docker compose exec -T postgres psql -v ON_ERROR_STOP=1 -U "${POSTGRES_USER:-link_shortener}" -d "${POSTGRES_DB:-link_shortener}" \
  -c "UPDATE links SET opens = 9007199254740993 WHERE code = '$code'" >/dev/null
expect_redirect "$cold"
test "$(redis GET "opens:$code")" = 9007199254740994

# Redis may process a lookup after OpenResty has already fallen back to Bun.
slow=$(create | jq -er .shortUrl)
redis CLIENT PAUSE 150 ALL >/dev/null
expect_redirect "$slow"
expect_opens "${slow##*/}" 1

outage=$(create | jq -er .shortUrl)
redis DEL "url:${outage##*/}" >/dev/null
trap 'docker compose start redis >/dev/null' EXIT
docker compose stop redis
expect_redirect "$outage"
docker compose start redis
trap - EXIT
for _ in {1..20}; do
  expect_redirect "$outage"
  [[ $(redis GET "url:${outage##*/}") == "$destination" ]] && break
  sleep 0.25
done
test "$(redis GET "url:${outage##*/}")" = "$destination"
