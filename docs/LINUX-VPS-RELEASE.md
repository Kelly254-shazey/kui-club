# Linux VPS release checklist

This is a release plan, not a claim of production readiness. Obtain a security and operations review and resolve all blockers in `API-INTEGRATION.md` before going live. Do not enter credentials or real values into the repository, frontend build, test fixtures or the archive.

## Before provisioning

- Agree supported Linux, PHP (at least 8.4.1 for the current lockfile), Node, MySQL 8.4 and web-server versions with the maintainers; pin versions and patch them. Define a hostname, TLS certificate, data retention, users, administrators and least-privilege database grants. Restrict SSH, firewall rules and maintenance access. Set up alerting and a backup/restore owner.
- Inventory the existing production database. Back it up and test a restore separately. **The supplied database installer drops `kui_club`; never run it on a server containing existing data.** Have a DBA prepare and rehearse versioned, non-destructive migrations, including reviewed COM/BIT/Others records and approved domain policies. Neither departments nor domain policies are seeded by this package.
- Complete endpoint-level authorization, dependency, upload, logging, session, abuse and security review. Rehearse against a staging environment using the exact production versions and realistic permissions. Check account verification and email recovery end-to-end.

## Deployment design

- Serve the built frontend with a hardened web server over HTTPS. Configure SPA fallback for frontend paths while routing `/api` to Laravel; do not let the fallback return HTML for failed API routes. Serve Laravel using the web server and PHP-FPM, with Laravel's `public` directory as its only public document root; never expose `.env`, storage, source, Composer files or database files. Do not use Vite or `php artisan serve` in production.
- Use a single origin for frontend and `/api` where possible. Configure trusted proxies, host validation, HTTPS redirects, secure cookies if cookies are used, appropriate security headers and caching. Define a reviewed content security policy and test all required resources. Set upload/body limits and timeouts consistently across proxy, PHP and application.
- Create a private production environment file outside version control: set `APP_ENV=production`, `APP_DEBUG=false`, a unique `APP_KEY`, correct `APP_URL`, the least-privileged MySQL credentials and real mail/storage settings. `MAIL_MAILER=log` leaks verification and reset tokens into logs and is not suitable for production. Secure file ownership/permissions and never use a privileged DB account for normal application requests. Do not reuse test keys.
- Install locked PHP dependencies with Composer using production options; build frontend with `npm ci` and `npm run build` in a controlled build environment. Run only reviewed migrations and Laravel's standard production caches after environment configuration. Make only Laravel's required storage and bootstrap cache paths writable by the app. Establish deployment, cache invalidation and rollback procedures; don't copy developer `.env`, `vendor`, logs or test databases into a release artifact.
- If queue or scheduler features are enabled, configure supervised workers and scheduler, least privilege, timeouts, retry/failure alerts and deploy restarts after confirming their responsibilities and database setup. Avoid enabling email, uploads or payment workflows until each has been tested securely.

## Go-live gates

- All required features are implemented and pass end-to-end tests with approved data; roles/permissions and denial cases are verified against actual MySQL. Confirm data isolation, concurrency and soft deletion across content types.
- Implement and verify an approved file scanner before making pending uploads accessible. Review all pre-existing attachments marked clean; do not infer they were scanned.
- Payment callbacks currently fail closed with the unconfigured verifier. Implement a provider-approved verifier, replay protection and reconciliation, then run sandbox and controlled live tests before enabling checkout.
- Establish encrypted offsite backups, test restores, security updates, log redaction/retention, uptime checks, error monitoring, access review and incident contacts. Confirm TLS renewal, DNS, firewall, public endpoints and health checks.
- Record product, security, DBA and operations sign-off, a deployment window and tested rollback. The included tests and MariaDB smoke checks are not substitutes for this review.
