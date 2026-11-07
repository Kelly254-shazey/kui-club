# KUI Club Platform — Security and Production Runbook

## 1. Database Server Baseline

- **Engine & Charset:** MySQL 8.4.x LTS; InnoDB only; `utf8mb4` / `utf8mb4_0900_ai_ci`.
- **Timestamps:** Store all timestamps in UTC (`SET time_zone = '+00:00'`). Convert to `Africa/Nairobi` (or the user's configured timezone) in the API or React presentation layer.
- **Network & TLS:** Require TLS for all client connections. Bind MySQL to a private network interface and restrict inbound traffic strictly to the Laravel API and worker subnet.
- **Scheduled Events:** Keep `event_scheduler=OFF` (or leave the 3 events in `sql/10_scheduled_events.sql` disabled) unless explicitly reviewed and enabled by a DBA. Prefer Laravel's queue worker/scheduler for background tasks.
- **Backups & Recovery:** Enable binary logging, point-in-time recovery (PITR), and automated encrypted off-site backups. Regularly test backup restoration on a staging server.

---

## 2. Database Accounts and Least-Privilege Access

Maintain separate MySQL accounts for different responsibilities:

1. **DBA / Break-Glass Administrator:** Interactive use only, MFA-protected, never used by the web application.
2. **Deployment / Definer Identity:** Used to install schemas, views, triggers, procedures, and events. Must remain present so `SQL SECURITY DEFINER` routines continue to function, but must never be used by normal application traffic.
3. **API Runtime Account (`kui_api_runtime`):** Provisioned via `sql/11_runtime_grants_template.sql`. Private-network only, TLS required, granted only `SELECT, INSERT, UPDATE, DELETE` on base tables/views and `EXECUTE` on the 37 application procedures.
   - **Never grant** `CREATE`, `ALTER`, `DROP`, `TRIGGER`, `EVENT`, `CREATE ROUTINE`, `ALTER ROUTINE`, `GRANT OPTION`, or `EXECUTE` on `sp_bootstrap_first_super_admin`.

---

## 3. Required Pre-Launch Configuration

### 3.1 University Identity Policy
- Insert approved university email domains into `email_domain_policies` and link them to the appropriate department(s) in `departments`.
- Set `requires_registration_no` and `requires_manual_approval` in `email_domain_policies` according to official club and faculty rules.

### 3.2 Membership Plans & Payment Gateway
- Insert approved plans into `membership_plans` with price, ISO 4217 currency code (e.g., `KES`), duration in days, and JSON feature flags.
- Keep `feature_flags.premium_membership.is_enabled = FALSE` until payment gateway credentials, cryptographic webhook signature checks, and sandbox tests pass.
- Store all payment gateway secrets in the backend environment/secret manager—never in MySQL or frontend code.

### 3.3 File Storage & Malware Scanning
- Store uploaded files in private object storage using opaque keys.
- Upload new files to a quarantine bucket first, verify actual file content and SHA-256 checksum, scan for malware, and only then update `content_attachments` to `scan_status = 'clean'` and `storage_status = 'available'`.

### 3.4 Transactional Outbox & Notifications
- Poll `outbox_events` from a Laravel worker using short transactions (`SELECT ... FOR UPDATE SKIP LOCKED`).
- Ensure worker jobs are idempotent by `event_key`, retry transient failures with exponential backoff, and move poison messages to `dead_letter`.

---

## 4. Production Deployment Checklist

- [ ] Clean MySQL 8.4 LTS instance provisioned with private networking and TLS enforced.
- [ ] `python tests/static_validate.py` passes with 0 errors.
- [ ] `KUI_Club_MySQL_Production.sql` imported cleanly using the dedicated deployment account.
- [ ] `tests/verify_installation.sql` executed and all 14 checks return `PASS`.
- [ ] `sql/11_runtime_grants_template.sql` customized and applied for the Laravel API runtime user.
- [ ] Approved university email domain(s) added to `email_domain_policies`.
- [ ] First Super Administrator verified and promoted once via `CALL sp_bootstrap_first_super_admin(user_id)`.
- [ ] Laravel audit session variables (`@kui_actor_user_id`, `@kui_request_id`, `@kui_client_ip`) verified to reset in a `finally` block on every request.
- [ ] Upload quarantine, malware scan, and payment webhook signature verification tested end to end.
- [ ] Automated backup and restore drill completed successfully.
