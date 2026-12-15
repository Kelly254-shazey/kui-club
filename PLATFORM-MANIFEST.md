# Platform manifest — kui-club-platform.zip

Created: 12 Dec 2026 (final build)
Sources:
- `backend/` — **`backend` branch tip `a12cb8a` "Update backend from backend.zip (15 Dec 2026)"**,
  the latest uploaded backend. The `main` branch's older 296-file copy is NOT used.
- `frontend/` — the completed, humanised frontend from the `development` tree.
- `database/` — migration tooling from the `development` tree.

## Contents

| Path | Files | Description |
| :-- | --: | :-- |
| `backend/` | 316 | Latest uploaded Laravel 13 REST API (PHP ^8.3 in composer.json; 8.4.1+ for the locked Symfony packages), routes, controllers, services, tests, OpenAPI spec, docs, migrations, `composer.json` + lockfile, `.env.example`. |
| `frontend/` | 181 | React + TypeScript + Vite SPA, all screens wired to real endpoints, `package.json` + lockfile, `.env.example`, tests, `README.MD`, `FRONTEND-COMPLETION.md`. |
| `database/` | 9 | `KUI_Club_MySQL_Production.sql`, guarded `install-kui-club.sh`, `verify.sql`, `grant-app-user.sql`, `MIGRATION-RUNBOOK.md`, upstream guides, and the UTF-16LE dev dump `kui_club_db.sql`. |
| `docs/` | 2 | Completion summary and the original branch pull report. |
| `README.md`, `.gitignore` | 2 | Architecture guide and repo ignore rules. |
| `QUICKSTART.md`, `PLATFORM-MANIFEST.md` | 2 | Setup steps and this manifest. |

Total: **512 files**, 6.2 MiB uncompressed.

## Verification performed in this workspace

- `frontend`: `npm ci` → `npm test` **110 passed / 22 files** → `npm run build` passed →
  `npm run lint` **0 errors** (style warnings only). The suite walks every route, every visible
  navigation link, every guide chip and the theme switch.
- Backend comparison: `routes/api.php` plus the login, registration, notification, moderation,
  admin-settings and envelope classes are byte-for-byte identical between the uploaded backend
  and the contract the frontend was finished against, so no frontend change was needed.
- `database/install-kui-club.sh`: `bash -n` clean; exercised in `--help`, `--dry-run`,
  `--verify-only`, refusal-without-`--confirm-drop`, and UTF-16LE-source modes with local stubs.
- `git diff --check` clean; no `.env`, secrets, `console.log`, `TODO` or debug code in the new frontend.
- Polish pass: labelled light/dark switch, department derived (not shown) at signup, plain human
  copy throughout, and every route / nav link / guide step audited.
- **No live database was imported** — this sandbox has no PHP or MySQL/MariaDB server.
- PHP syntax/composer tests were not run (no PHP runtime available here).

## Deliberately excluded

`node_modules/`, `dist/`, `vendor/`, `.git/`, `backups/`, `coverage/`, log files,
`.phpunit.cache/`, and any real `.env` files. Rebuild with `npm ci` (frontend) and
`composer install` (backend). The archive is source + documentation, not installed artifacts.

## Safety notes

1. `database/KUI_Club_MySQL_Production.sql` begins with `DROP DATABASE IF EXISTS kui_club`.
   The install script enforces a backup and an explicit `--confirm-drop`; still, use a disposable
   or approved staging server.
2. `database/kui_club_db.sql` is a UTF-16LE **development dump containing test accounts and
   token hashes**. It is included for completeness only — never import it into production.
3. Registration needs provisioned departments + `email_domain_policies` (the installer seeds only
   `CIS`); see `database/MIGRATION-RUNBOOK.md` section 5.
4. Outstanding platform blockers: PayHero webhook verification, malware-scan worker, mail/SMS
   delivery, audit-log API, and a full security review. The frontend states these plainly.
5. All workspace changes are uncommitted in the `development` git worktree; review them before
   committing.
