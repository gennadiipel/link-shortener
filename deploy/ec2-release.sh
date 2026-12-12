#!/usr/bin/env bash
set -euo pipefail
umask 077

region=$1
bucket=$2
release_id=$3
stage=$(cd "$(dirname "$0")" && pwd)
root=/opt/link-shortener
release="$root/releases/$release_id"
runtime="$root/runtime.env"

exec 9>/run/link-shortener-deploy.lock
flock -w 120 9
if ! command -v docker >/dev/null; then
  dnf install -y --setopt=ip_resolve=4 docker
fi
install -D -m 0755 "$stage/docker-compose" /usr/local/lib/docker/cli-plugins/docker-compose
systemctl enable --now docker

install -d -m 0700 "$release"
if [[ ! -f $runtime ]]; then
  openssl rand -hex 32 | sed 's/^/POSTGRES_PASSWORD=/' > "$runtime.new"
  mv -f "$runtime.new" "$runtime"
fi
install -m 0600 "$stage/compose.yaml" "$stage/release.env" "$release/"
docker load -i "$stage/images.tar.gz"

compose_for() {
  local directory=$1
  shift
  docker compose -p link-shortener-demo --env-file "$runtime" --env-file "$directory/release.env" \
    -f "$directory/compose.yaml" "$@"
}

compose_for "$release" config --quiet
compose_for "$release" up -d --wait --wait-timeout 90 postgres redis

backup=$(mktemp "$root/.backup.XXXXXX")
trap 'rm -f -- "$backup"' EXIT
compose_for "$release" exec -T postgres pg_dump -U link_shortener -d link_shortener -Fc > "$backup"
aws s3 cp --region "$region" --only-show-errors "$backup" "s3://$bucket/backups/$release_id.dump"
compose_for "$release" run --rm --no-deps api bun src/migrate.ts

if ! compose_for "$release" up -d --wait --wait-timeout 90 api nginx ||
   ! curl --noproxy '*' -fsS --max-time 10 http://127.0.0.1/api/hello >/dev/null; then
  echo "Release $release_id failed health checks." >&2
  if [[ -L $root/current ]]; then
    previous=$(readlink "$root/current")
    printf 'Restoring application release %s.\n' "${previous##*/}" >&2
    compose_for "$previous" up -d --wait --wait-timeout 90 api nginx
  else
    compose_for "$release" stop nginx api
  fi
  exit 1
fi

if [[ -L $root/current && $(readlink "$root/current") != "$release" ]]; then
  ln -sfn "$(readlink "$root/current")" "$root/previous"
fi
ln -sfn "$release" "$root/current"
printf 'Deployed %s\n' "$release_id"
