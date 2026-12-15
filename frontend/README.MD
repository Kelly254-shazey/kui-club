# KUI Informatics Club — frontend (`development` tree)

React + TypeScript + Vite SPA for the Kibabii University club platform. Dark is the default; the
theme control can switch to light. The frontend calls the Laravel API only — **never MySQL
directly**. This is a working integration against the `development` backend, but the platform as a
whole is still not production-ready (see "Honest gaps" below).

## Run

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Vite proxies `/api` to `LARAVEL_ORIGIN` (default `http://127.0.0.1:8000`). The browser uses the
relative `/api/v1` prefix. In production, reverse-proxy `/api` to Laravel. Never put database
credentials, payment secrets, storage credentials or tokens in Vite environment variables.

Checks: `npm test`, `npm run lint`, `npm run build`. Tests use synthetic values and a stubbed
`fetch`; they are not application data. Current baseline: **110 tests passing, build passing,
lint 0 errors**. The suite walks every route, every navigation link and every guide step.

## What is connected

- Auth: registration (the department is worked out from the registration number, with no extra
  field to fill in), email verification, resend,
  password reset/change, sign-in with `identifier` (email **or** registration number), sign-out,
  Sanctum bearer token held in memory, and `/rbac/my-access` permissions.
- Directories: resources, projects, ideas, groups, events (list + detail). Resource download links,
  project comments and ratings, event registration, group join requests and idea collaboration
  requests are wired to Laravel.
- Creation/management: resource upload (`POST /resources`, JSON or multipart), project create/edit/
  publish/media, group management (join-request review, members, co-leader, leadership transfer,
  group details, leave), event management (create, publish, cancel, delete, invitations and
  responses).
- Moderation: queue + report detail + actions + appeal decisions, plus report/appeal submission.
- Admin: overview KPIs, users & roles (RBAC assign/revoke, pending trusted contributors),
  settings, feature flags, departments, email-domain policies, reports & appeals.
- Account: profile, settings, notification inbox/preferences, membership plan list.
- Forums: general threads, thread posts and replies.

See `FRONTEND-COMPLETION.md` for the complete route → endpoint map and contract fixes.

## Honest gaps (no fabricated data)

These screens say so plainly, in everyday language, because the platform does not offer them yet:

- Payment checkout, payment administration and membership state (webhook verifier is unconfigured).
- Discord and session recordings (no endpoints, no storage integration).
- Global content search (the command palette only filters page links, as before).
- Admin audit log (`v_audit_log_admin` exists in MySQL but is not exposed by the API).
- Dashboard activity/personal statistics (no endpoint).
- Malware scanning: file uploads are accepted by the API but remain `pending`/quarantined; the UI
  says so rather than implying a successful publish or download.

The legacy blueprint components in `src/features/*` that use the `ApiNotAvailableError` stub remain
unrouted. They were deliberately not re-enabled — the repo's release notes require backend and
security review before that.

## Deployment notes

The database installer in `../database` **drops and recreates `kui_club`**. Read
`../database/MIGRATION-RUNBOOK.md` before importing it. The `development` backend requires
provisioned departments and email-domain policies before registration works. Tokens are not
persisted across reloads; Laravel remains the authorization boundary for every action.
