# KUI Club — frontend completion + database migration hand-off

Date: 11 Dec 2026. Work was done in the **`development`** worktree
(`/home/user/workspace/kui-club-checkouts/development/`), which is the tree the user selected as
the source of truth. The backend was left untouched. This sandbox has Node but **no PHP or
MySQL/MariaDB server**, so the database part is delivered as reviewed scripts + a runbook, not as a
live import.

## What was delivered

### 1. Frontend finished against the `development` Laravel API

- **Every placeholder route that has a real endpoint is now wired**: resource upload, project
  create/edit/publish/media, group management, moderation queue/actions/appeals, my reports,
  admin users & roles, admin events, admin reports, admin settings/feature flags/departments/email
  policies, plus a real pending-approval information page.
- **Existing screens gained real endpoints**: resource download links, project comments/ratings,
  notification preferences, forum pagination fixes, action links between list/detail/management
  screens.
- **Honest "Not connected yet" states** remain for payment checkout/admin, audit log, global
  search, Discord/recordings and dashboard statistics. No mock data, simulated success or fake
  lists were introduced. Upload screens explicitly say files stay quarantined until a scanner is
  configured.
- **Contract fixes** were required because the frontend had been written for the older `backend`
  branch: login now sends `identifier`, registration sends the required `department_id` (with an
  auto-filled Department selector), pagination handles `meta.pagination`, notifications use the
  `{data:{notifications,unread_count}}` envelope and `POST /notifications/read-all`, and
  `http.form()` supports multipart uploads.
- Verification: **110 tests pass (22 files)**, `npm run build` passes, `npm run lint` has **0
  errors** (style warnings only). Includes a full navigation-flow walk through every route,
  every visible link, every guide chip and the theme switch.
- **Polish pass:** light mode now has a visible Light/Dark control and applies to the page, body
  and browser chrome; the signup department dropdown was removed (still derived from the
  registration number); all endpoint names, permission keys and robotic messages were replaced
  with plain human copy; dashboard shortcuts, footer links and the guide were corrected so no
  navigation step ends in a dead end.

Full route → endpoint map, contract table and backend observations:
`kui-club-checkouts/development/frontend/FRONTEND-COMPLETION.md`.

### 2. Migration scripts + runbook

In `kui-club-checkouts/development/database/`:

| File | What it does |
| :-- | :-- |
| `install-kui-club.sh` | Backup → explicit `--confirm-drop` → import → verify → optional Laravel migrations. Credentials via env only; `--dry-run`, `--verify-only`, `--source` (auto-converts UTF-16LE), `--run-laravel-migrations`. Refuses to proceed if a backup fails. |
| `MIGRATION-RUNBOOK.md` | Prerequisites, step-by-step commands, `.env` setup, department/policy provisioning, first Super Admin bootstrap, least-privilege grants, verification checklist, rollback, troubleshooting and remaining blockers. |
| `verify.sql` | Read-only checks: object counts, required views/procedures/triggers for this backend, `schema_versions`, seed data, Q&A absence, Laravel support tables. |
| `grant-app-user.sql` | DML on `kui_club.*` + `EXECUTE` on 36 application procedures, excluding the DBA-only `sp_bootstrap_first_super_admin`. |
| `KUI_Club_MySQL_Production.sql`, `INSTALLER-README.md`, `REGISTRATION-PROVISIONING.md` | Copies of the documented installer and its guides from the `database` branch, so the development tree is self-contained. |

The script was syntax-checked and exercised in `--dry-run`, `--verify-only`, refusal-without-confirm,
and UTF-16LE-source modes using local stubs. **No real database was touched.**

Quick start on your own server:

```sh
cd kui-club-checkouts/development/database
export DB_PASSWORD='<DBA password>'
./install-kui-club.sh --dry-run --confirm-drop --run-laravel-migrations
./install-kui-club.sh --confirm-drop
./install-kui-club.sh --verify-only
```

Then configure `../backend/.env`, run `php artisan migrate --force`, provision departments /
email-domain policies, and bootstrap the first Super Admin (runbook §§5–7).

## Important caveats

- The installer begins with `DROP DATABASE IF EXISTS kui_club`. Never run it against production or
  a shared server without an approved, tested backup.
- `development/database/kui_club_db.sql` is a **UTF-16LE dev mysqldump containing test accounts and
  token hashes** — local/disposable use only, never production.
- The `development` backend requires an explicit `department_id` at registration, but the installer
  seeds only `CIS`. Provision departments + email-domain policies before enabling sign-up.
- The platform is still not production-ready: payment webhook verification, malware scanning,
  mail/SMS delivery, an audit-log API, and a full security review remain outstanding.
- Backend observations (not changed): a stray extra `users` insert in `RegistrationService`, a
  `markAsRead` controller method with no route, and an unrouted appeals-queue controller. See
  `FRONTEND-COMPLETION.md` §5.

## Latest backend (used in the final build)

- Compared the backend in `main` (a stale copy last changed 7 Dec 2026, 296 files) with the
  `backend` branch. The `backend` branch is the latest: tip `a12cb8a` "Update backend from
  backend.zip (15 Dec 2026)", 316 files. It contains every file in `main`'s copy (293 identical,
  a blank line in `bootstrap/app.php` plus the Dec 12 `DatabaseActorContext` import fixes) and
  20 further files (Laravel web scaffolding, OpenAPI spec, extra tests). `routes/api.php` and
  all the request/response classes the frontend depends on are byte-for-byte identical, so the
  polished frontend needs no contract change. The final ZIP's `backend/` is exactly this
  uploaded branch; the `main` copy is not used.

## Related files

- `KUI-CLUB-PULL-REPORT.md` — branch tips and divergence notes from the original pull.
- `pull-kui-latest.sh` — re-sync all branches.
- All changes are uncommitted in the `development` worktree (`git status` shows 15 modified and
  20 new files), ready for review before commit.
