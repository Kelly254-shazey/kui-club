# KUI Informatics Club — frontend

React frontend for the Kibabii University club platform. Dark is the default; the theme control can switch to light. The frontend calls Laravel, never the database directly. This is a **partial integration**, not a production-ready system: see `docs/API-INTEGRATION.md` for the tested scope, outstanding features and security/deployment blockers.

## Run

Requires Node.js and the separately configured Laravel backend.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Vite forwards `/api` to `LARAVEL_ORIGIN` (default `http://127.0.0.1:8000`) from its own server. The browser uses the relative `/api/v1` prefix. For production, configure your web server to proxy `/api` to Laravel. Never put database credentials, payment secrets, storage credentials or tokens in Vite environment variables.

Run `npm test`, `npm run lint`, and `npm run build` for frontend checks. Tests use synthetic values and a stubbed fetch; these are not application data.

## Current behaviour

- Removed seeded frontend mock data and demo-role switching, plus legacy fabricated dashboards, group requests, events and simulated payment/upload/account/admin actions. The command palette filters page links locally and says content search is unavailable. Sign-in uses Laravel Sanctum tokens and `/rbac/my-access`; authorization remains Laravel's responsibility.
- The token is held **only in memory**: reloading or closing the tab signs the user out locally. Logout attempts server-side token revocation. This is not a persistent or cookie session.
- Laravel-backed list/detail views: public resources, ideas, groups and upcoming public events; projects require sign-in as defined by the backend. Event registration, group join requests and idea collaboration requests use the corresponding backend routes.
- Laravel-backed account forms, profile, settings, notification inbox, general forums, membership plan list and admin overview. Registration automatically classifies COM as Computer Science, BIT as IT, and other accepted prefixes as Others; the supplied CIS-only seed cannot support it until the three category records and approved domain policies are provisioned. Membership checkout and membership state are **not connected**.
- Other, not-yet-connected screens show “Not connected yet” rather than invent data or simulate success. Some older components remain in the source for future integration but are not routed.

The supplied Laravel backend and database branch are included separately in the integration package. The installer **drops and recreates `kui_club`**. Never import it into an existing or production database without an explicit approved migration and backup.

For the connected request/response scope and tested limits, see `docs/FRONTEND-CONTRACT.md`. For Linux VPS planning and launch gates, see `docs/LINUX-VPS-RELEASE.md`.
