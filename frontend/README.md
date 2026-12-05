# KUI Informatics Club frontend

Responsive React + TypeScript + Vite frontend for the Kibabii University Informatics Club. It includes a public club website and a JWT-authenticated member workspace. This project changes the frontend only; it does not implement or modify the backend.

## Run locally

1. Use Node.js 20 or newer.
2. Install packages: `npm install`
3. Set `VITE_API_BASE_URL` in the workspace-root `.env` file to the backend API root. Vite loads that file from the parent directory and proxies local development API calls through the configured endpoint. In production, configure the backend to allow the deployed frontend origin via CORS.
4. Start Vite: `npm run dev`
5. Verify the production build: `npm run build`

In development, configure the backend to allow the Vite origin via CORS. Requests send credentials and bearer access tokens. The API client refreshes access tokens after a 401 when a refresh token is available; protected mutations and role checks must still be enforced on the server.

## Frontend routes

- Public: `/`, `/about`, `/resources`, `/events`, `/projects`, `/membership`, `/contact`
- Auth: `/login`, `/register`
- Member workspace: `/app` with resource library, projects, ideas, forums, groups, events, membership, notifications, profile, reports and settings
- Restricted operations: `/app/admin` (Admin and Super Admin UI roles)

## API contract adapter

All API paths are centralized in `src/api/endpoints.ts`; the fetch/JWT implementation is in `src/api/client.ts`. Expected API operations are:

- `POST /auth/login/`, `POST /auth/register/`, `POST /auth/refresh/`, `GET /auth/me/`, `GET /auth/departments/`, `POST /auth/password/reset/`, `POST /auth/password/reset/confirm/`
- `GET /resources/?search=…&page=…` (public catalog; only published/approved content should be returned to guests), `POST /resources/` or `POST /resources/upload/`, `GET /resources/:id/download/` (returns an API-authorized `download_url`), `POST /resources/:id/report/`
- `GET|POST /projects/`, `PATCH /projects/:id/`, `POST /projects/:id/rate/`, `GET|POST /projects/:id/comments/`
- `GET|POST /ideas/`, `POST /ideas/:id/collaborate/`, `GET /ideas/:id/collaboration-requests/`, `POST /ideas/:id/collaboration-requests/:requestId/decision/`
- `GET|POST /forums/threads/`, `/groups/`, `/events/`, `/reports/`
- Item workflows use `POST /forums/threads/:id/replies/`, `/groups/:id/join/`, `/events/:id/register/`, `/projects/:id/rate/`, and `/ideas/:id/collaborate/`
- Leader review: `GET /groups/join-requests/`, `POST /groups/join-requests/:id/{approve|reject}/`
- `GET /notifications/`, `PATCH /notifications/:id/`, `POST /notifications/read-all/`
- `GET /membership/plans/`, `GET /membership/status/`, `POST /payments/checkout/`, `GET /payments/verify/?reference=...`
- `GET|PATCH /profile/`
- `GET /admin/users/`, `GET /admin/departments/`, `GET /admin/reports/`, `GET /admin/audit-logs/`, `POST /admin/users/:id/roles/`, `POST /admin/departments/:id/approve/`, `POST /admin/reports/:id/decision/`
- `POST /contact/`

Authentication supports `{access, refresh, user}` (also `access_token` / `refresh_token`). Paginated list endpoints may return either an array or `{results, count, next}`. If the existing backend uses different paths, field names, or response wrappers, adjust the frontend adapter to match its published API contract; no backend routes or data models are added here.

The auth form submits `registration_number` and `password` to `/auth/login/`. Registration submits `registration_number` alongside the existing name, university email, password, and department fields. Registration numbers use `XXX/sequence/YY` (for example `EDS/776J/25`); the sequence is alphanumeric, the year is two digits, and registration checks that `XXX` matches the first three letters of the selected department name. At registration, the complete email must match the registration number with slashes removed plus `@student.kibu.ac.ke`, case-insensitively (for example `EDS/776J/25` matches `EDS776J25@STUDENT.KIBU.AC.KE`). The backend must support these registration-number fields and enforce the same rules; password reset and email verification continue to use university email.

Password reset is confirmed through a single-use token sent to the user's university email. Configure the reset email link to open `/reset-password?token=…`; the user chooses and confirms a new password there, and the frontend submits `{token, password}` to `/auth/password/reset/confirm/`. The request page only confirms that instructions were sent and never resets an account from an email address alone.

### Domain A resource and project flow

The public `/resources` catalog searches published material and requests file downloads through the API. Resource/project/idea submission, project ratings and comments, and owner-reviewed collaboration requests are available in the authenticated `/app` workspace. The UI limits resource uploads to 25 MB and checks supported formats, but the backend must enforce file validation, publication state, ownership, permissions, and all other access controls. Keep file bytes in object storage; persist metadata and storage keys in the database, and return short-lived API-authorized download URLs rather than public storage paths. Successful collaboration decisions should notify participants through the notifications API.

The KUI logo file was not present in the supplied frontend workspace, so the interface currently uses a text wordmark and a simple club icon. Replace the wordmark icon in `src/PublicSite.tsx` and `src/App.tsx` with the official logo asset when available.
