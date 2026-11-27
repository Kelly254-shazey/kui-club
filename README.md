# KUI integration workspace

This package contains:

- `frontend/` — the updated React application.
- `backend/` — a copy of GitHub's `backend` branch at `78bcbfeb3e52a5cbf97a27fa7ddd44c509f99af6`, with the local integration/security fixes described in `frontend/docs/API-INTEGRATION.md`.
- `database/` — the unmodified GitHub `database` branch installer, upstream README (with a safety warning), and DBA review guidance at `91e63cb94d6b6f182711cd07125e7c5fdc98915e`.

**This is a partial integration, not production ready.** Read `frontend/docs/API-INTEGRATION.md` before running or deploying. Many frontend screens are intentionally unavailable rather than simulated, registration needs approved COM/BIT/Others category records and domain policy provisioning, uploads need scanning, and payments and other features are incomplete. The test results do not replace a full security or production review. The integration was pushed to the `frontend`, `backend`, and `database` branches.

**The database installer drops and recreates `kui_club` and destroys existing data.** Never run it against production or any server with an existing `kui_club` database. Use an isolated test server, and have a DBA review deployment and migrations.

The archive excludes `vendor`, `node_modules`, build outputs, runtime logs and local `.env` credentials. Install dependencies and configure secrets locally following the documentation; do not put secrets into frontend variables.

For DBA review guidance, see `database/REGISTRATION-PROVISIONING.md`.

For a Linux VPS release checklist, see `frontend/docs/LINUX-VPS-RELEASE.md`.

Run the opt-in isolated MariaDB integration checks with `backend/scripts/test-isolated-mariadb.sh` after reading the frontend integration notes and ensuring the required local tools are installed. The runner creates and destroys a private temporary database server; it is not a test of a production database.
