# KUI Club platform — quick start

This archive contains the complete platform: the Laravel API (`backend/` — the latest
uploaded backend branch), the React SPA (`frontend/`) and the MySQL/MariaDB installer
plus migration tooling (`database/`).

## 1. Read first

- `PLATFORM-MANIFEST.md` — what is inside, verification results, exclusions.
- `frontend/FRONTEND-COMPLETION.md` — route-to-endpoint map and contract notes.
- `database/MIGRATION-RUNBOOK.md` — **required** before any database import.
- `docs/KUI-CLUB-COMPLETION-SUMMARY.md` — overall hand-off summary.

## 2. Install dependencies (not bundled)

```sh
cd backend  && composer install && cp .env.example .env && php artisan key:generate
cd frontend && npm ci && cp .env.example .env.local
```

Backend needs PHP 8.4.1+ and Composer; frontend needs Node.js. Neither `vendor/`,
`node_modules/` nor `dist/` is included in this zip.

## 3. Database (DESTRUCTIVE installer — back up first)

```sh
cd database
export DB_PASSWORD='<DBA password>'
./install-kui-club.sh --dry-run --confirm-drop
./install-kui-club.sh --confirm-drop
./install-kui-club.sh --verify-only
```

Then configure `backend/.env` with `DB_*` values, run `php artisan migrate --force`,
provision departments / email-domain policies, and bootstrap the first Super Admin
(runbook sections 5-7). **Never run the installer against production data.**

## 4. Run locally

```sh
cd backend  && php artisan serve                  # http://127.0.0.1:8000
cd frontend && npm run dev                        # http://localhost:5173, proxies /api
cd frontend && npm test && npm run build && npm run lint
```

## 5. Status

Frontend: 110 tests passing, production build passing, lint 0 errors. A labelled
Light/Dark switch, plain human copy throughout, and every route, navigation link
and guide step checked end to end. Backend: the latest uploaded branch
(`a12cb8a`, 15 Dec 2026) — API contract verified identical to what the frontend uses.

The platform is **not production-ready**: payment webhook verification, malware
scanning, mail/SMS delivery, an audit-log API and a full security review remain open.
Screens for those features explain this in plain language instead of showing fake data.
