#!/usr/bin/env bash
# KUI Club — safe wrapper around the destructive MySQL installer.
#
# The bundled installer starts with:
#   DROP DATABASE IF EXISTS kui_club; CREATE DATABASE kui_club ...
# This script therefore NEVER imports by default. It:
#   1. Checks prerequisites and detects UTF-16 sources (the development dump).
#   2. Backs up an existing kui_club database with mysqldump (unless it is empty/absent).
#   3. Requires --confirm-drop before doing anything destructive.
#   4. Imports, runs verify.sql, and (optionally) runs Laravel migrations.
#
# Credentials come from environment variables, never from the command line.
#   DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD, BACKUP_DIR, BACKEND_DIR
#
# Usage examples:
#   ./install-kui-club.sh --dry-run --confirm-drop
#   DB_PASSWORD='...' ./install-kui-club.sh --confirm-drop --run-laravel-migrations
#   ./install-kui-club.sh --verify-only

set -Eeuo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
INSTALLER="$SCRIPT_DIR/KUI_Club_MySQL_Production.sql"
VERIFY_SQL="$SCRIPT_DIR/verify.sql"

DRY_RUN=0
CONFIRM_DROP=0
VERIFY_ONLY=0
RUN_MIGRATIONS=0
SOURCE="$INSTALLER"
DISPLAY_SOURCE=""

DB_HOST="${DB_HOST:-127.0.0.1}"
DB_PORT="${DB_PORT:-3306}"
DB_NAME="${DB_NAME:-kui_club}"
DB_USER="${DB_USER:-root}"
DB_PASSWORD="${DB_PASSWORD:-}"
BACKUP_DIR="${BACKUP_DIR:-$SCRIPT_DIR/backups}"
BACKEND_DIR="${BACKEND_DIR:-$SCRIPT_DIR/../backend}"

log()  { printf '[kui-db] %s\n' "$*"; }
die()  { printf '[kui-db] ERROR: %s\n' "$*" >&2; exit 1; }
note() { printf '          %s\n' "$*"; }

usage() {
  cat <<'EOF'
Usage: install-kui-club.sh [options]

  --dry-run                 Print every command without touching the database.
  --confirm-drop            REQUIRED to allow the destructive import.
  --verify-only             Only run verify.sql against the current database.
  --source PATH             SQL file to import (default: bundled production installer).
                            UTF-16LE sources are converted automatically.
  --run-laravel-migrations  After import, run `php artisan migrate --force`.
  -h, --help                Show this help.

Environment: DB_HOST (127.0.0.1), DB_PORT (3306), DB_NAME (kui_club),
DB_USER (root), DB_PASSWORD, BACKUP_DIR, BACKEND_DIR.
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --dry-run) DRY_RUN=1 ;;
    --confirm-drop) CONFIRM_DROP=1 ;;
    --verify-only) VERIFY_ONLY=1 ;;
    --run-laravel-migrations) RUN_MIGRATIONS=1 ;;
    --source) shift; [[ $# -gt 0 ]] || die "--source needs a path"; SOURCE="$1" ;;
    -h|--help) usage; exit 0 ;;
    *) die "Unknown option: $1 (see --help)" ;;
  esac
  shift
done

DEFAULTS_FILE=""
TMP_SOURCE=""
cleanup() {
  [[ -n "$DEFAULTS_FILE" && -f "$DEFAULTS_FILE" ]] && rm -f "$DEFAULTS_FILE"
  [[ -n "$TMP_SOURCE" && -f "$TMP_SOURCE" ]] && rm -f "$TMP_SOURCE"
}
trap cleanup EXIT

for tool in mysql mysqldump; do
  command -v "$tool" >/dev/null 2>&1 || die "$tool client is not installed or not on PATH."
done
[[ -f "$VERIFY_SQL" ]] || die "Verification script not found: $VERIFY_SQL"
[[ "$DB_NAME" =~ ^[A-Za-z0-9_]+$ ]] || die "DB_NAME must contain only letters, digits and underscores (got: $DB_NAME)"

make_defaults() {
  DEFAULTS_FILE="$(mktemp)"
  chmod 600 "$DEFAULTS_FILE"
  {
    printf '[client]\n'
    printf 'host=%s\n' "$DB_HOST"
    printf 'port=%s\n' "$DB_PORT"
    printf 'user=%s\n' "$DB_USER"
    printf 'password=%s\n' "$DB_PASSWORD"
  } > "$DEFAULTS_FILE"
}

mysql_cmd() { mysql --defaults-extra-file="$DEFAULTS_FILE" "$@"; }

run_verify() {
  log "Running post-import verification..."
  if [[ $DRY_RUN -eq 1 ]]; then
    printf '[dry-run] mysql --defaults-extra-file=<tmp> --table %s < %s\n' "$DB_NAME" "$VERIFY_SQL"
    return
  fi
  mysql_cmd --table "$DB_NAME" < "$VERIFY_SQL"
}

if [[ $VERIFY_ONLY -eq 1 ]]; then
  make_defaults
  log "Verify-only mode: no changes will be made to $DB_NAME on $DB_HOST:$DB_PORT."
  run_verify
  exit 0
fi

[[ -f "$SOURCE" ]] || die "SQL source not found: $SOURCE"
[[ -r "$SOURCE" ]] || die "SQL source is not readable: $SOURCE"

# The development branch ships a UTF-16LE mysqldump. Convert it so mysql can read it.
bom="$(head -c 2 "$SOURCE" | od -An -tx1 | tr -d ' \n')"
if [[ "${bom,,}" == "fffe" ]]; then
  command -v iconv >/dev/null 2>&1 || die "iconv is required to convert the UTF-16LE dump."
  TMP_SOURCE="$(mktemp)"
  # Skip the two-byte UTF-16LE BOM (FF FE), then decode to UTF-8.
  tail -c +3 "$SOURCE" | iconv -f UTF-16LE -t UTF-8 > "$TMP_SOURCE" \
    || die "UTF-16LE to UTF-8 conversion failed."
  DISPLAY_SOURCE="$SOURCE (UTF-16LE, converted in memory)"
  log "Converted UTF-16LE source to UTF-8 (temporary file)."
  note "WARNING: this development dump contains local test accounts, token hashes and payment rows."
  note "         Never import it into production; it is for disposable local databases only."
  SOURCE="$TMP_SOURCE"
fi

if [[ -z "$DISPLAY_SOURCE" && "$SOURCE" == "$INSTALLER" ]]; then
  log "Source: production installer (KUI_Club_MySQL_Production.sql)."
else
  log "Source: ${DISPLAY_SOURCE:-$SOURCE} (review its DROP/CREATE statements before continuing)."
fi

make_defaults

if [[ $DRY_RUN -eq 1 ]]; then
  db_exists="unknown"
  log "Dry run: skipping the live database-exists check."
else
  db_exists="$(mysql_cmd -Nse "SELECT COUNT(*) FROM information_schema.SCHEMATA WHERE SCHEMA_NAME='${DB_NAME}'" 2>/dev/null || echo unknown)"
  [[ "$db_exists" != "unknown" ]] || die "Could not connect to MySQL/MariaDB with the supplied credentials."
fi

log "Target: $DB_NAME on $DB_HOST:$DB_PORT as $DB_USER"

# 1. Always back up an existing database; refuse if the backup fails.
if [[ "$db_exists" == "1" ]]; then
  if [[ $DRY_RUN -eq 1 ]]; then
    backup_file="$BACKUP_DIR/${DB_NAME}_before_$(date +%Y%m%d_%H%M%S).sql"
    printf '[dry-run] mysqldump --single-transaction --routines --triggers --events --databases %s > %s\n' "$DB_NAME" "$backup_file"
  else
    mkdir -p "$BACKUP_DIR" || die "Cannot create backup directory: $BACKUP_DIR"
    chmod 700 "$BACKUP_DIR" 2>/dev/null || true
    backup_file="$BACKUP_DIR/${DB_NAME}_before_$(date +%Y%m%d_%H%M%S).sql"
    log "Backing up existing $DB_NAME to $backup_file ..."
    mysqldump --defaults-extra-file="$DEFAULTS_FILE" \
      --single-transaction --routines --triggers --events --databases "$DB_NAME" \
      > "$backup_file" || die "Backup failed. Aborting before any destructive change."
    [[ -s "$backup_file" ]] || die "Backup file is empty. Aborting before any destructive change."
    chmod 600 "$backup_file"
    log "Backup verified: $(wc -c < "$backup_file") bytes."
  fi
elif [[ $DRY_RUN -eq 1 ]]; then
  log "Dry run: would back up $DB_NAME here if it exists, before any import."
else
  log "No existing $DB_NAME database to back up (new install)."
fi

# 2. Explicit confirmation is mandatory.
if [[ $CONFIRM_DROP -ne 1 ]]; then
  log "Nothing was imported."
  die "The installer DROPS and recreates $DB_NAME. Re-run with --confirm-drop after reviewing the backup."
fi

# 3. Import.
if [[ $DRY_RUN -eq 1 ]]; then
  printf '[dry-run] mysql --defaults-extra-file=<tmp> -e "CREATE DATABASE IF NOT EXISTS %s CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"\n' "$DB_NAME"
  printf '[dry-run] mysql --defaults-extra-file=<tmp> %s < %s\n' "$DB_NAME" "$SOURCE"
else
  log "Ensuring $DB_NAME exists with utf8mb4_unicode_ci ..."
  mysql_cmd -e "CREATE DATABASE IF NOT EXISTS \`$DB_NAME\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
  log "Importing $SOURCE ..."
  mysql_cmd "$DB_NAME" < "$SOURCE" || die "Import failed. Restore from the backup taken above and investigate."
  log "Import completed."
fi

# 4. Verify.
run_verify

# 5. Optional Laravel migrations.
if [[ $RUN_MIGRATIONS -eq 1 ]]; then
  log "Laravel migrations in $BACKEND_DIR (requires a configured .env)."
  if [[ $DRY_RUN -eq 1 ]]; then
    printf '[dry-run] (cd %s && php artisan migrate --force)\n' "$BACKEND_DIR"
  else
    command -v php >/dev/null 2>&1 || die "php is required for --run-laravel-migrations."
    [[ -f "$BACKEND_DIR/artisan" ]] || die "Laravel artisan not found in BACKEND_DIR=$BACKEND_DIR"
    ( cd "$BACKEND_DIR" && php artisan migrate --force )
  fi
fi

cat <<EOF

[kui-db] Done. Next steps (see MIGRATION-RUNBOOK.md):
  1. Review the verification output above; every required object must be 'present'.
  2. Configure backend/.env (DB_*, APP_URL, FRONTEND_URL, mail, queue, storage).
  3. Provision departments and email domain policies before enabling registration.
  4. Create the first Super Admin with the DBA-only sp_bootstrap_first_super_admin procedure.
  5. Grant the web application a least-privilege MySQL user (no DDL / GRANT rights).
  6. Only then run workers, webhooks and the frontend against this database.
EOF
