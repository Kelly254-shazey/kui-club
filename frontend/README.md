# KUI Informatics Club frontend

Responsive React + TypeScript + Vite frontend for the Kibabii University Informatics Club. It includes a public club website and a member workspace authenticated with Laravel Sanctum bearer tokens. This project changes the frontend only; it does not implement or modify the backend.

## Run locally

1. Use Node.js 20 or newer.
2. Install packages: `npm install`
3. Copy `.env.example` to `.env.local` and set `VITE_API_BASE_URL` to the backend API root (for example `http://127.0.0.1:8000/api/v1`).
4. Start Vite: `npm run dev`
5. Verify the production build: `npm run build`

In development, configure the backend to allow the Vite origin via CORS. Requests send bearer access tokens. Laravel does not expose a refresh-token endpoint; a 401 clears the local session and returns the user to login. Protected mutations and role checks must still be enforced on the server.

## Frontend routes

- Public: `/`, `/about`, `/resources`, `/events`, `/projects`, `/membership`, `/contact`
- Auth: `/login`, `/register`, `/verify-email`, `/reset-password`
- Member workspace: `/app` with resource library, projects, ideas, forums, groups, events, membership, notifications, profile, reports and settings
- Restricted operations: `/app/admin` (Admin and Super Admin UI roles)

## API contract adapter

All API paths are centralized in `src/api/endpoints.ts`; bearer token handling and Laravel validation errors are in `src/api/client.ts`. Authentication uses these Laravel routes:

- `GET /departments`, `POST /auth/register`, `POST /auth/login`, `POST /auth/verify-email`, `POST /auth/resend-verification`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `POST /auth/logout`, and authenticated `GET /users/profile` (all under `/api/v1`)

Registration requires `registration_no`, `email`, `first_name`, `last_name`, `department_id`, `password`, and `password_confirmation`. Login requires `registration_no` and `password`. Department options come from `GET /departments`; resend verification accepts the account email.

Other frontend API operations currently target the routes described below and may need adapter updates to match the Laravel routes where they differ:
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

Login returns a Sanctum `access_token` inside the `data` object. The client stores it in session storage and sends it as a bearer token. Paginated list endpoints may return either an array or `{results, count, next}`.

Password reset uses a single-use token link sent to the user's university email. The reset page accepts `/reset-password?token=…` and submits the token, password, and password confirmation to Laravel. The forgot-password response does not include the token.

### Domain A resource and project flow

The public `/resources` catalog searches published material and requests file downloads through the API. Resource/project/idea submission, project ratings and comments, and owner-reviewed collaboration requests are available in the authenticated `/app` workspace. The UI limits resource uploads to 25 MB and checks supported formats, but the backend must enforce file validation, publication state, ownership, permissions, and all other access controls. Keep file bytes in object storage; persist metadata and storage keys in the database, and return short-lived API-authorized download URLs rather than public storage paths. Successful collaboration decisions should notify participants through the notifications API.

The KUI logo file was not present in the supplied frontend workspace, so the interface currently uses a text wordmark and a simple club icon. Replace the wordmark icon in `src/PublicSite.tsx` and `src/App.tsx` with the official logo asset when available.
