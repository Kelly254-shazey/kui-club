# KUI Club — latest pull (11 Dec 2026)

> **Update (same day):** the frontend was completed against the `development` backend and a
> database migration script + runbook were added. See `KUI-CLUB-COMPLETION-SUMMARY.md`,
> `kui-club-checkouts/development/frontend/FRONTEND-COMPLETION.md` and
> `kui-club-checkouts/development/database/MIGRATION-RUNBOOK.md`.

Source: `https://github.com/Kelly254-shazey/kui-club.git`
Method: fresh clone + `git fetch --all --prune`, then a `git pull --ff-only` for every branch. All branches reported **"Already up to date"** — the workspace now holds the current remote tips. All five working trees are clean (no local modifications).

## Where the code is

| Layer | Path | Branch tip | Date (EAT) |
| :-- | :-- | :-- | :-- |
| Backend (Laravel API) | `kui-club-checkouts/backend/` | `bc06a90` · "Sync KUI-project-no-QA zip: backend" | 2026-11-30 09:25 |
| Database (MySQL installer) | `kui-club-checkouts/database/` | `a16c87b` · "Sync KUI-project-no-QA zip: database" | 2026-11-30 09:26 |
| Frontend (React + Vite SPA) | `kui-club-checkouts/frontend/` | `c499847` · "Update footer to Kibabii with heart" | 2026-11-30 09:42 |
| **Combined, newest tree** | `kui-club-checkouts/development/` | `10f1666` · "Merge branch 'development'…" | **2026-12-10 10:02** |
| Root docs / repo clone | `kui-club/` (on `main`) | `d13add3` · "Merge PR #21 from development" | 2026-12-07 14:21 |

Each folder is a real **git worktree** of the same clone (not a copied snapshot), so you can `git status`, commit, and push from any of them. Other fetched branches: `alvin/frontend` (a separate older React app, Dec 6), `gh-pages` (deployed build), `main`, `development`.

Re-sync any time with:

```sh
./pull-kui-latest.sh
```

## What was pulled

- **Backend** — Laravel 13 / PHP 8.3 API, 268 files: `app/`, `routes/`, `config/`, `database/` (migrations, seeders, `kui_club_db.sql`), `tests/`, `docs/`, `scripts/`, `composer.json`, `.env.example`. Includes Sanctum, Reverb, Cloudinary.
- **Database** — 3 files: `KUI_Club_MySQL_Production.sql` (228 KB installer: 71 tables, `v_*` views, `sp_*` procedures, triggers), `README.md`, `REGISTRATION-PROVISIONING.md`.
- **Frontend** — React + TypeScript + Vite SPA, 172 files: `src/`, `public/`, `e2e/`, `package.json`, `.env.example`, plus 5 integration/release docs in `docs/`.
- **development (combined)** — 467 files in one tree: `backend/` (296), `frontend/` (167), `database/` (2), plus the architecture README. This is the newest place where all three layers exist together.

## Important: the branches have diverged

The repo README says the three layers live on separate branches, but those branches were last synced on **30 Nov**, while `development` has work up to **10 Dec**. Neither line is a strict superset of the other:

| Comparison | Finding |
| :-- | :-- |
| `development/frontend` vs `frontend` | **All 166 shared source files are byte-identical.** `frontend` branch additionally has `docs/` (API-INTEGRATION, FRONTEND-CONTRACT, LINUX-VPS-RELEASE, REALTIME, REPORT) and `README.md`; `development` has only `README.MD` there. |
| `development/backend` vs `backend` | 248 shared files, 63 changed; `development` adds 48 files (auth/registration services, email-domain-policy & department admin, trusted-contributor approval, notification prefs, refactored PayHero client). `backend` branch holds 20 files absent from `development` (e.g. `app/Events/ForumChanged.php`, `app/Services/ForumBroadcast.php`, `config/reverb.php`, `routes/channels.php`, PayHero/forum/permission tests, `docs/database-exception-handling.md`). |
| `main` | Has `backend/` and `database/`, but `frontend/` is just a README stub. |
| Database SQL | The `database` branch installer (`KUI_Club_MySQL_Production.sql`) is the documented, hand-written MySQL 8.4/MariaDB schema installer. `development/database/kui_club_db.sql` (also duplicated at `development/backend/database/kui_club_db.sql`) is a **different** 661 KB UTF-16 `mysqldump` from MySQL 8.0.46 containing data. They are not interchangeable. |

⚠️ **Destructive installer:** `KUI_Club_MySQL_Production.sql` starts with `DROP DATABASE IF EXISTS kui_club; CREATE DATABASE ...`. Only import it into a disposable/empty MySQL or MariaDB instance. The project's own READMEs also state the stack is a partial integration and not production-ready (webhook verifier and malware scanner not configured).

## Quick start (from the pulled checkouts)

```sh
# 1. Database — destructive, use an empty local server only
mysql -u root -p < kui-club-checkouts/database/KUI_Club_MySQL_Production.sql

# 2. Backend
cd kui-club-checkouts/backend
composer install
cp .env.example .env          # set DB credentials + APP_URL
php artisan key:generate
php artisan serve             # http://127.0.0.1:8000

# 3. Frontend (separate terminal)
cd kui-club-checkouts/frontend
npm ci
cp .env.example .env.local    # optional: LARAVEL_ORIGIN, default http://127.0.0.1:8000
npm run dev                   # Vite proxies /api to Laravel
```

Use the `kui-club-checkouts/development/` worktree instead if you want the newest combined tree; its subfolders follow the same layout (`backend/`, `database/`, `frontend/`) but note its frontend has no `docs/` and its database file is the dump, not the installer.

## Suggested next decision

If you want a single canonical working tree, pick one of: (a) the three dedicated branches (stable, documented, includes frontend docs), (b) `development` (newest commits, all layers in one place), or (c) a merge of the two backend lines. I have not merged or overwritten anything — all tips are preserved untouched.
