# Frontend / Laravel contract review

The frontend is a presentation client of the Laravel API; it does not connect to the database or decide authorization. This document covers the connected flows, not every backend route. The platform is not production-ready.

| Flow | Input the frontend sends | Server response / constraints |
|---|---|---|
| Registration | `first_name`, `last_name`, `registration_no`, `email`, `password`, `password_confirmation` | Server normalizes registration and email, derives COM, BIT or OTHERS, checks active category and matching `@student.kibu.ac.ke` email, and returns pending verification. Configure category rows and domain policy before use. The current prefix restriction must be confirmed with the university. |
| Verify / resend | A 64-character hexadecimal `token`; resend takes `email` | Verification consumes a valid token. Resend uses a generic response; real delivery requires configured mail. |
| Forgot / reset | `email`; then `token`, `password`, `password_confirmation` | Forgot response is deliberately generic. Reset requires a valid one-use token. Real email is required. |
| Login / logout | `email`, `password`; bearer token on protected calls | Effective roles and permissions come from `/rbac/my-access`. A reload clears the in-memory token locally. Laravel remains the authorization boundary. |
| Profile / preferences | First/last name and optional bio; notification booleans, digest frequency and IANA time zone | Laravel validates lengths, choices and time zone. Field validation messages are shown. |
| Change password | Current password, new password and confirmation | Laravel validates and revokes tokens; frontend clears its session and redirects to sign-in. |
| Resources, projects, groups, ideas and events | Paginated GET requests; IDs from API records | Handles Laravel paginator/resource formats, and nested group details. Projects require sign-in. Unexpected group detail shapes are rejected rather than displayed as empty content. |
| Event registration | Event ID; no body | Server returns registration status and enforces eligibility and capacity. |
| Group / idea requests | Group `message` or idea `request_message` | Optional message; backend permissions and procedure checks remain authoritative. |
| Forum | `thread_type: forum`, title, optional description; `post_body` for replies | Authenticated forum list and thread posts; permission required to create and reply. |
| Notifications | No client-selected owner; ID for mark-read | Backend filters by authenticated user and enforces ownership. |
| Membership plans / admin overview | No input beyond authentication where required | Displays backend values only. The bundled SQL contains plan seed values; they must be reviewed and approved before using them as real prices. Checkout and membership status are not connected. |

## Verification and limits

- Latest frontend tests: 94 passed; build passed; lint 0 errors and 13 warnings.
- Real browser → Laravel → disposable MariaDB 11.8 smoke test used synthetic records: registration, verification, login, resource/project/group/idea/event list and detail, event registration, group join request, idea collaboration request, plans, profile, valid and invalid preferences, forum creation and reply. A separate browser check covered forgot password → reset → sign-in. Email was captured by a test log transport, not sent externally. Browser checks do not cover all routes, permissions, race conditions or services.
- Backend suite: 60 passed, 2 intentionally skipped isolated tests, 254 assertions; the separate disposable MariaDB suite ran those two tests with 119 assertions.
- The frontend does not yet implement content search, uploads, project management, recordings, checkout, membership status or most administration/moderation. Do not enable simulated screens or assert these features are complete.
- Repeat with production-equivalent MySQL, an approved schema and department/domain records, real configured email and provider sandboxes; test all permission boundaries, failures, accessibility and concurrency. Payment verification, malware scanning and password-reset/session revocation atomicity remain launch blockers. See `API-INTEGRATION.md` and `LINUX-VPS-RELEASE.md`.
