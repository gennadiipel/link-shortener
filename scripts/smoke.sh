#!/usr/bin/env bash
# Run against a disposable Compose stack. This check stops and restarts Redis.
set -euo pipefail

api=http://localhost:8080/api
origin=http://localhost:3000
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
  headers=$(curl -sS --max-time 3 -D - -o /dev/null "$1" | tr -d '\r')
  grep -Eq '^HTTP/.* 302 ' <<<"$headers"
  grep -Fxiq "location: $destination" <<<"$headers"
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
test "$(curl -sS -o /dev/null -w '%{http_code}' http://localhost:8080/not-a-code)" = 404
