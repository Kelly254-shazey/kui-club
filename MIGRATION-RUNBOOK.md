# KUI Club — database migration runbook (development branch)

This folder is the self-contained database hand-off for the `development` tree. It contains the
schema installer, a guarded import script, verification queries, least-privilege grants and this
runbook. **No database was changed while preparing it** — this sandbox has no MySQL/MariaDB server
and no PHP runtime, so every command below is meant to be run on your own server.

## 0. Files

| File | Purpose |
| :-- | :-- |
| `KUI_Club_MySQL_Production.sql` | The documented MySQL 8.4 / MariaDB installer (copied from the `database` branch at `a16c87b`). 67 tables, 35 views, 56 triggers, 37 procedures, 3 disabled events. Q&A objects are removed. |
| `install-kui-club.sh` | Guarded wrapper: backup → explicit confirmation → import → verify → optional Laravel migrations. |
| `verify.sql` | Read-only post-import checks (object inventory, required objects, seed data, Q&A absence, Laravel support tables). |
| `grant-app-user.sql` | Least-privilege grants for the Laravel DB user: DML on `kui_club.*` plus `EXECUTE` on 36 application procedures, excluding the DBA-only bootstrap procedure. |
| `INSTALLER-README.md` | Upstream architecture/install guide for the SQL installer. |
| `REGISTRATION-PROVISIONING.md` | DBA guidance for department / email-domain policy provisioning. See the divergence warning in §5. |
| `README.MD`, `kui_club_db.sql` | Pre-existing development-tree files. `kui_club_db.sql` is a **UTF-16LE mysqldump of a local development database**, not an installer — see §8. |

## 1. Read this first

1. **The installer is destructive.** It begins with `DROP DATABASE IF EXISTS kui_club; CREATE DATABASE kui_club ...`. Importing it deletes every row in that database. Never point it at a production or shared server without an approved, tested backup and a DBA present.
2. **This is not production-ready.** Per the project's own release notes, the payment webhook verifier, malware scanner, mail/SMS delivery and several moderation/visibility checks are unfinished. Importing a schema does not make the stack deployable.
3. **Do not import `kui_club_db.sql` into production.** It contains local test accounts, verification-token hashes, test payments and Q&A tables, and is UTF-16 encoded. It is only for disposable local databases (§8).
4. **The installer is a fresh-install schema, not a data migration.** Q&A tables (`questions`, `answers`, `question_categories`, `discussion_comments`) were removed on request; forums (`discussion_threads`, `discussion_posts`) remain. It does not migrate or delete rows from any existing installation.

## 2. Prerequisites

On the target host:

- MySQL 8.4 LTS (installer was validated on 8.4.13) or MariaDB 10.4+ (revised installer tested on a disposable MariaDB). `utf8mb4_unicode_ci` is used throughout for compatibility.
- `mysql` and `mysqldump` clients on `PATH`; `iconv` if you import the UTF-16 development dump.
- PHP 8.4.1+ and Composer for the Laravel backend (`composer install`).
- Node.js for the frontend (`npm ci`), though it is not needed for the database import.
- A private backup destination with enough space, and credentials for a DBA account that can `CREATE DATABASE`, create routines/triggers/events and grant privileges.

The import script reads credentials from the environment, so passwords do not appear in the process list:

```sh
export DB_HOST=127.0.0.1
export DB_PORT=3306
export DB_NAME=kui_club
export DB_USER=root
export DB_PASSWORD='<DBA password>'   # prefer a local .my.cnf / secrets manager in real deployments
```

`BACKUP_DIR` defaults to `./backups`; `BACKEND_DIR` defaults to `../backend`.

## 3. Recommended path — fresh, empty database

```sh
cd database

# 1. See exactly what would happen. Nothing is executed.
./install-kui-club.sh --dry-run --confirm-drop --run-laravel-migrations

# 2. Back up an existing DB automatically, then import (requires --confirm-drop).
./install-kui-club.sh --confirm-drop

# 3. Inspect the verification output. Every "required object" must be present.
./install-kui-club.sh --verify-only

# 4. Laravel support tables (cache, jobs, personal_access_tokens, migrations, etc.).
cd ../backend && php artisan migrate --force
```

Step 4 can be folded into step 2 with `--run-laravel-migrations`, but only after `backend/.env` is
configured (§6); otherwise `artisan` will fail and the script will stop.

If you omit `--confirm-drop`, the script prints the plan, may take a backup of an existing database,
and then **refuses to import**. That is deliberate.

## 4. What the script actually does

1. Validates `DB_NAME` and checks for `mysql` / `mysqldump`.
2. Detects a UTF-16LE BOM and converts the source to UTF-8 in a temporary file (removed on exit).
3. Connects and checks whether `kui_club` already exists. If it does, it runs
   `mysqldump --single-transaction --routines --triggers --events --databases kui_club` into
   `backups/kui_club_before_<timestamp>.sql` (mode 600). **A failed or empty backup aborts the run.**
4. Requires `--confirm-drop` before any write.
5. Creates the database with `utf8mb4_unicode_ci` if needed, imports the SQL, and runs `verify.sql`.
6. Optionally runs `php artisan migrate --force` in `BACKEND_DIR`.
7. Prints the remaining manual steps.

It never stores the DBA password in a file that persists: a mode-600 temporary `--defaults-extra-file`
is created and deleted by an `EXIT` trap.

## 5. Provisioning before registration (important divergence)

The `development` backend's `RegisterRequest` requires an **explicit `department_id`** and validates
that both the university email and registration number begin with that department's code, for example
`COM/1234/25` + `com123425@student.kibu.ac.ke` for a `COM` department. The frontend now sends the
selected department id and lets the user override the auto-detected one.

The bundled installer seeds only a `CIS` department. Registration therefore **will not work** until
a DBA provisions the correct active department rows and `email_domain_policies`. Note that
`REGISTRATION-PROVISIONING.md` was written for the older backend branch that auto-classified
COM/BIT/OTHERS on the server; its sentence "the frontend does not choose an ID" no longer applies
to this tree. Keep its DBA review steps, but adapt the policy values to the explicit-selector flow.

Template for review on staging (do not run blind on production — inventory existing rows, check the
independent unique constraints on codes/names, and preserve existing IDs):

```sql
USE kui_club;

INSERT INTO departments (department_code, department_name, is_active)
SELECT 'COM', 'Computer Science', 1
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE department_code = 'COM');

-- Repeat for BIT / IT and OTHERS / Others as approved by the university.
-- Then review domain policy scope (department-specific vs global):
SELECT domain_policy_id, email_domain, department_id, is_allowed,
       requires_registration_no, requires_manual_approval
FROM email_domain_policies ORDER BY email_domain, department_id;

-- Example only — obtain authorization for the exact values and avoid conflicting unique scopes.
-- INSERT INTO email_domain_policies
--   (email_domain, department_id, is_allowed, requires_registration_no,
--    requires_manual_approval, policy_notes)
-- VALUES ('student.kibu.ac.ke', <COM department_id>, 1, 1, 0, 'Reviewed by DBA');
```

The frontend's **Admin → Settings** screen exposes `GET/POST /admin/email-domain-policies`,
`GET/POST/PUT/PATCH /admin/departments`, `GET/PUT /admin/settings` and `GET/PUT /admin/feature-flags`
for these records after an admin exists.

## 6. Configure the backend to use the imported database

```sh
cd ../backend
cp .env.example .env
php artisan key:generate
```

Set at minimum:

```dotenv
APP_ENV=local              # or staging/production with reviewed settings
APP_URL=https://your-api-host
FRONTEND_URL=https://your-frontend-host     # used to build verification links

DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=kui_club
DB_USERNAME=kui_app        # the least-privilege user from §7
DB_PASSWORD=<secret>

QUEUE_CONNECTION=database  # workers process outbox_events / notifications
```

Then run `php artisan migrate --force`. The active migrations add Laravel's own `cache`,
`cache_locks`, `jobs`, `job_batches`, `failed_jobs`, `personal_access_tokens` and `migrations`
tables, and make `users.department_id` nullable. The disabled
`0001_01_01_000000_create_users_table.php.disabled` is intentionally not run — the installer owns
the application schema.

Do not grant the web user DDL rights. After the migrations, apply `grant-app-user.sql` (or revoke
broader rights) and confirm with:

```sh
mysql -e "SHOW GRANTS FOR 'kui_app'@'localhost';"
```

## 7. First Super Admin and least privilege

1. Register and verify the first administrator's email through the app.
2. As a DBA (never through the API), run **once**:

   ```sql
   USE kui_club;
   SELECT user_id, email, account_status FROM users WHERE email_verified_at IS NOT NULL;
   CALL sp_bootstrap_first_super_admin(<verified_user_id>);
   ```

   The procedure permanently locks itself after the first Super Admin exists. It is deliberately
   excluded from `grant-app-user.sql`.
3. Apply `grant-app-user.sql`, which grants `SELECT, INSERT, UPDATE, DELETE` on `kui_club.*` and
   `EXECUTE` on the 36 application procedures only. Review the list against your own deployment
   before running it; do not add `GRANT ALL`, `CREATE`, `ALTER`, `DROP`, `TRIGGER`, `EVENT` or
   `GRANT OPTION`.

## 8. Optional: importing the development dump for local work only

`kui_club_db.sql` is a `mysqldump` from MySQL 8.0.46 (Win64), UTF-16LE, ~338 KB once converted. It
contains local test users, verification-token hashes, payment/membership rows and Q&A tables that
the installer removed. Treat it as untrusted local sample data.

```sh
# Disposable local database only. The script converts UTF-16LE automatically.
./install-kui-club.sh --dry-run --confirm-drop --source ./kui_club_db.sql
./install-kui-club.sh --confirm-drop --source ./kui_club_db.sql
```

If you convert it manually instead: `tail -c +3 kui_club_db.sql | iconv -f UTF-16LE -t UTF-8 > /tmp/kui_dev.sql`
(the first two bytes are the BOM). Do not use this dump for any environment with real users.

## 9. Verification checklist

After `verify.sql` runs, expect roughly:

| Object | Expected from installer |
| :-- | :-- |
| Base tables | 67 |
| Views (`v_*`) | 35 |
| Triggers | 56 |
| Stored procedures (`sp_*`) | 37 |
| Scheduled events (disabled) | 3 |
| Q&A tables | 0 |
| `schema_versions` | one row: `1.0.0-kui-platform-mysql84` |
| `membership_plans` (active) | 6 (review prices before any real use) |
| Required objects | all `present` |

Also confirm `departments`, `roles`, `permissions`, `site_settings` and `feature_flags` are seeded,
that `v_user_effective_permissions` exists (the login flow reads it), and that Laravel's support
tables appear after `artisan migrate`. If any required object is `MISSING`, do not proceed — you
probably imported the development dump or an older SQL file.

## 10. Rollback

The script's backup is a full logical dump including `CREATE DATABASE`. To restore (this destroys
the current `kui_club` again, so confirm the file first):

```sh
BACKUP=backups/kui_club_before_YYYYMMDD_HHMMSS.sql
head -30 "$BACKUP"                          # inspect before restoring
mysql -u root -p -e "DROP DATABASE IF EXISTS kui_club;"
mysql -u root -p < "$BACKUP"
./install-kui-club.sh --verify-only
```

Rehearse backup **and** restore on staging before any scheduled change. Keep the backup outside the
database host and protect it (mode 600).

## 11. Troubleshooting

| Symptom | Likely cause / action |
| :-- | :-- |
| `ERROR 1273` unknown collation | An older installer used `utf8mb4_0900_ai_ci`. Use the bundled file, which uses `utf8mb4_unicode_ci`. |
| `ERROR 3823` FK / CHECK conflict | Older SQL used `ON DELETE SET NULL/CASCADE` on CHECK-referenced columns. Bundled installer uses `RESTRICT`. |
| `ERROR 1072` / full-text rebuild errors | Older SQL referenced a wrong column or rebuilt InnoDB FTS too early. Bundled installer has the fixes. |
| `Access denied; you need SUPER privilege` for routines/events | Import with a DBA account; scheduled events are created `DISABLE` and should stay that way until a reviewed scheduler policy exists. |
| `Unknown column 'department_id'` at login/registration | Wrong database selected, or the dev dump was imported. Check `DB_DATABASE` and the verification inventory. |
| Registration returns 422 | Departments / email domain policies not provisioned (§5), or `department_id` missing from the request. |
| `v_user_effective_permissions` missing | Wrong/partial import. Re-run the installer on a disposable database. |
| `artisan migrate` fails | `.env` not configured, or the web user rather than a DBA is being used. Migrations need DDL rights once; the app user should not keep them. |

## 12. Outstanding work after a successful import

- Provider-approved PayHero webhook verification and reconciliation (checkout is intentionally disabled).
- Malware scanning and safe release of quarantined attachments; uploads currently stay `pending`.
- Real mail/SMS delivery and notification worker; outbound delivery is untested.
- A reviewed, authorized API for the immutable `audit_logs` / `v_audit_log_admin` view if admins need it.
- Security review of stored-procedure visibility/deletion races, session revocation, rate limits, and a full MySQL 8.4 staging rehearsal with backup/restore.

The frontend changes delivered alongside this runbook keep honest "Not connected yet" states for
these missing features; they do not simulate payments, scans, audit data or global search.
