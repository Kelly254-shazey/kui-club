#!/usr/bin/env bash
set -euo pipefail
PATH="/usr/sbin:/usr/bin:$PATH"
root=$(cd "$(dirname "$0")/.." && pwd)
sql="$root/../database/KUI_Club_MySQL_Production.sql"
for program in mariadb-install-db mariadbd mariadb-admin mariadb php openssl; do
  command -v "$program" >/dev/null || { echo "Missing required tool: $program" >&2; exit 1; }
done
[ -f "$sql" ] || { echo "Missing bundled SQL installer" >&2; exit 1; }
tmp=$(mktemp -d "/tmp/kui-isolated-db.XXXXXXXX")
server_pid=''
cleanup() {
  if [ -n "$server_pid" ]; then
    mariadb-admin --no-defaults --socket="$tmp/db.sock" --user=root shutdown >/dev/null 2>&1 || kill "$server_pid" 2>/dev/null || true
    wait "$server_pid" 2>/dev/null || true
  fi
  rm -rf -- "$tmp"
}
trap cleanup EXIT INT TERM
mariadb-install-db --no-defaults --datadir="$tmp/data" --auth-root-authentication-method=normal --skip-test-db >"$tmp/init.log" 2>&1
mariadbd --no-defaults --datadir="$tmp/data" --socket="$tmp/db.sock" --pid-file="$tmp/db.pid" --skip-networking --skip-log-bin >"$tmp/server.log" 2>&1 &
server_pid=$!
mariadb-admin --no-defaults --socket="$tmp/db.sock" --user=root --wait=20 ping >/dev/null
# The destructive installer runs only on the fresh, network-disabled temporary server.
mariadb --no-defaults --socket="$tmp/db.sock" --user=root < "$sql" >/dev/null
export APP_ENV=testing APP_KEY="base64:$(openssl rand -base64 32)" DB_CONNECTION=mysql DB_SOCKET="$tmp/db.sock" DB_HOST=localhost DB_DATABASE=kui_club DB_USERNAME=root DB_PASSWORD='' KUI_ISOLATED_INTEGRATION_TESTS=1 MAIL_MAILER=array CACHE_STORE=array SESSION_DRIVER=array QUEUE_CONNECTION=sync
cd "$root"
php artisan migrate --force --no-interaction
php artisan test --filter=IsolatedDatabaseIntegrationTest
