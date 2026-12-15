# Frontend completion report — `development` tree

Date: 11 Dec 2026. Scope chosen with the user: **wire every placeholder route that has a real
`development` backend endpoint**, keep **honest "not connected" states** for features with no
working backend, and leave the finished backend untouched. All work is in
`kui-club-checkouts/development/frontend/`.

## 1. Route → endpoint map

Every route below previously rendered `Unavailable` ("Not connected yet").

| Route | New screen | Laravel endpoints |
| :-- | :-- | :-- |
| `/resources/upload` | `ResourceUpload.tsx` | `GET /resources/categories`, `POST /resources` (JSON or multipart `file`) |
| `/projects/new` | `ProjectForm.tsx` | `POST /projects` |
| `/projects/:id/edit` | `ProjectForm.tsx` | `GET/PUT /projects/{id}`, `POST /projects/{id}/publish`, `GET/POST/DELETE /projects/{id}/media[/{mediaId}]` |
| `/groups/:id/manage` | `GroupManage.tsx` | `GET /groups/{id}`, `GET /groups/{id}/join-requests`, `PATCH /groups/join-requests/{id}/review`, `GET/DELETE /groups/{id}/members`, `PATCH /groups/{id}/co-leader`, `PATCH /groups/{id}/leadership`, `PUT /groups/{id}`, `POST /groups/{id}/leave` |
| `/moderation` | `Moderation.tsx` | `GET /moderation/reports`, `GET /moderation/reports/{id}`, `POST /moderation/actions`, `POST /moderation/appeals/{id}/decision` |
| `/my/reports` | `MyReports.tsx` | `POST /moderation/content-reports`, `POST /moderation/appeals` |
| `/admin/users` | `AdminUsers.tsx` | `GET /users`, `GET /rbac/roles`, `POST /rbac/assign-role`, `POST /rbac/revoke-role`, `GET /admin/trusted-contributors/pending`, `POST /admin/trusted-contributors/approve` |
| `/admin/events` | `AdminEvents.tsx` | `GET/POST /events`, `PATCH /events/{id}/publish`, `PATCH /events/{id}/cancel`, `DELETE /events/{id}`, `POST /events/{id}/invitations`, `GET /events/my-event-invitations`, `GET /events/my-sent-event-invitations`, `PATCH /events/{invitationId}/respond` |
| `/admin/reports` | `Moderation.tsx` (admin variant) | Same moderation endpoints |
| `/admin/settings` | `AdminSettings.tsx` | `GET/PUT /admin/settings[/{key}]`, `GET/PUT /admin/feature-flags[/{key}]`, `GET/POST/PUT/PATCH /admin/departments[/{id}]`, `GET/POST /admin/email-domain-policies` |
| `/pending-approval` | `Unsupported.tsx` | No endpoint — now an informative page with verification/approval steps |
| `/admin/payments` | `Unsupported.tsx` | **Honest state**: no payment list/refund/reconciliation endpoint; checkout disabled |
| `/admin/audit` | `Unsupported.tsx` | **Honest state**: `v_audit_log_admin` is a DB view, no API route |
| `/search` | `Unsupported.tsx` | **Honest state**: no cross-domain search endpoint |
| `/discord`, `/discord/recordings` | `Unsupported.tsx` | **Honest state**: no endpoints or storage integration |

Additional features wired into existing screens (not placeholder routes):

- Resource detail: version list, external links, and signed download links via
  `GET /resources/{contentId}/download/{attachmentId}`.
- Project detail: `GET/POST /projects/{id}/comments`, `GET/POST /projects/{id}/ratings`, plus
  "Edit project" link.
- Directory lists: "Share a resource" and "New project" actions for signed-in users; group detail
  links to management; resource detail links to reporting.
- Notifications: `GET /notifications/preferences` and `PUT /notifications/preferences`.

## 2. Contract corrections (frontend was written for the older `backend` branch)

The `development` backend is a different API contract. Without these fixes, even previously
"connected" screens would have failed:

| Change | Why |
| :-- | :-- |
| `AuthContext.signIn` sends `{ identifier, password }` | `LoginRequest` requires `identifier` (email **or** registration number), not `email`. `SignIn.tsx` now accepts either and labels the field accordingly. |
| Registration sends `department_id` | `RegisterRequest` requires an integer `department_id` and checks that email + registration number start with that department's code. `Account.tsx` now has a Department selector auto-filled from the registration prefix, still user-overridable. The "Category: …" preview is retained. |
| `parsePage()` / `parseDirectoryPage()` rewritten | `ApiResponse::paginatedPaginator` returns `{ data: T[], meta: { pagination: { current_page, last_page } } }`, while resource collections return `{ data: { data: T[], current_page, last_page } }`. The parser now handles both plus plain arrays, and still throws on malformed shapes. Used by directories, forums, moderation, events. |
| `Notifications.tsx` rewritten | Endpoint returns `{ data: { notifications, unread_count }, meta: { pagination } }`; mark-all is `POST /notifications/read-all` (not `PATCH`), and there is **no single-notification read route**. Per-item "Mark read" was removed rather than simulated. |
| `useUnreadCount` reads `data.unread_count` | Previously expected a root-level `unread_count`. |
| `Forums.tsx` uses `parsePage` | Forum threads/posts use `paginatedPaginator`, not a nested paginator. |
| `http.form()` added | File endpoints validate a multipart `file` field; the old client always sent JSON. FormData now omits `Content-Type` so the browser sets the boundary. |
| `useAction` shared hook | Every write shows success only after the server responds, and surfaces real HTTP/validation errors. |

## 3. Honest behaviour for missing backend features

- No payment list, no checkout button, no membership status: `AdminPaymentsUnavailable` explains
  that only a verified provider webhook may activate membership and that the verifier is unconfigured.
- No audit API: `AdminAuditUnavailable` points to the DB view instead of inventing records.
- No global search: `SearchUnavailable`; the command palette still filters page links only.
- No Discord/recordings: explicit missing-endpoint lists.
- No "my report history": `MyReports` shows only server confirmations from the current session.
- No appeal queue listing: moderation decides appeals by an id the moderator already has.
- Uploads: the UI states that `scan_status` stays `pending` because no malware-scan worker exists.
- Dashboard: existing hint about activity/statistics remains honest.
- Permission-gated screens show a note that Laravel remains the final authority; a 403 is displayed
  as an error, never as an empty success.

## 4. Verification

```sh
cd kui-club-checkouts/development/frontend
npm ci
npm test        # 22 files, 110 tests passed
npm run build   # tsc -b + vite build passed
npm run lint    # 0 errors (style warnings only)
```

New/updated tests: `Completion.test.tsx` (resource submission, admin setting, friendly unavailable
pages), `NavigationFlow.test.tsx` (every route, every visible nav link, every guide chip, theme
switch), `Account.test.tsx` (department derived from registration number, no visible selector),
`Notifications.test.tsx` (envelope, mark-all, error handling), `laravel.test.ts` (pagination,
multipart), `AuthContext.test.tsx` (login `identifier`), `ThemeContext.test.tsx` (theme applied to
page and browser chrome). All other existing tests remain green.

## 4b. Polish pass (after the first delivery)

- **Light mode**: the switch now shows a visible Light/Dark label, sets `data-theme` on both the
  page and the body, updates `color-scheme` and the browser `theme-color`, and the stylesheet pins
  the page background to the chosen theme. Covered by a real app-shell test.
- **Signup**: the department selector was removed. The department is still worked out from the
  registration number and sent to the server, but students never see or choose it.
- **Human copy**: removed every endpoint name, permission key, table/procedure name and
  "simulated / invented / not connected" phrase from screens, dashboard headlines, the command
  palette, the guide and legacy components. Unavailable pages now say what is coming, plainly.
- **Navigation flow**: relaxed guards that sent legitimate leaders/admins to a 403, hid protected
  footer/palette links from guests, expanded dashboard shortcuts to every main area, rewrote the
  guide so every chip gets a real answer and every link goes to a real page, and added an automated
  walk through all routes, all visible links and all guide steps.

## 5. Backend observations (not changed — the user marked the backend finished)

These are notes for the next backend review, not fixes applied here:

1. `app/Services/Auth/RegistrationService.php::register()` calls
   `DB::table('users')->insertGetId(['display_name' => …])` after `sp_register_student` has already
   created the user. It appears to insert an extra, mostly-empty `users` row; worth checking against
   the table's NOT NULL constraints and registration tests.
2. `NotificationController::markAsRead()` exists but has no route in `routes/api.php`; only
   `POST /notifications/read-all` is exposed.
3. `ModerationAppealQueueController` exists but no appeal-list route is registered; the frontend
   therefore cannot show a pending-appeals queue.
4. No `/admin/audit` or payment-administration routes, and no global search endpoint.
5. `StoreAcademicResourceRequest` accepts `file` uploads, but no malware-scan/release worker is
   wired; attachments stay quarantined.
6. The `development` backend dropped the older branch's COM/BIT/OTHERS auto-classification in favour
   of an explicit `department_id`; the database installer still seeds only `CIS`. Provisioning is
   required before registration (see `../database/MIGRATION-RUNBOOK.md` §5).

## 6. Files

Added: `src/features/live/{ResourceUpload,ProjectForm,GroupManage,Moderation,MyReports,AdminUsers,AdminEvents,AdminSettings,Unsupported,shared,useAction}.tsx/.ts`,
`src/features/live/Completion.test.tsx`, `FRONTEND-COMPLETION.md`.
Changed: `src/app/Router.tsx`, `src/api/http.ts`, `src/api/laravel.ts`,
`src/auth/AuthContext.tsx`, `src/features/auth/SignIn.tsx`,
`src/features/live/{Account,Notifications,Directory,Forums}.tsx`, `useUnreadCount.ts`,
`README.MD`, and their tests.

The legacy `src/api/index.ts` stub (`ApiNotAvailableError`) remains for unrouted blueprint
components; none of the newly wired screens use it.
