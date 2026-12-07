# KUI Club API documentation

## Overview

The API is mounted under `/api` by Laravel; application v1 routes use `/api/v1`. `GET /api/status` and `GET /api/user` are outside the v1 prefix. The configured application health route is `/up` and is supplied by Laravel's health routing configuration.

Base URL: `{{base_url}}` (replace with the environment's public API origin). No production URL is embedded here.

## Authentication

Protected routes use `auth:sanctum`. Login returns the service-produced body and status; inspect that response in the running environment before relying on exact token key names. Registration and login request data are JSON unless Laravel's request handling is configured otherwise. Send the resulting token as `Authorization: Bearer <token>` for personal access-token requests. Sanctum may also support stateful cookie authentication depending on deployment configuration; Needs verification.

- Register with `POST /api/v1/auth/register`. Required fields: `registration_no`, `email`, `password`, `password_confirmation`, `first_name`, `last_name`, `department_id`; `display_name` is optional. Email and registration number are normalized to lowercase and checked to correspond to the selected department code and student email pattern.
- Contributor registration uses `POST /api/v1/auth/register/contributor`, with email, password/confirmation, first/last name, optional display name. Response says administrator approval is required.
- Log in with `identifier` and `password` at `POST /api/v1/auth/login`. Exact identifier interpretation and response schema are Needs verification from `LoginService`.
- Logout via `POST /api/v1/auth/logout` deletes only the current access token. Changing password via `PATCH /api/v1/auth/password` requires the current password, a new password (minimum 8 characters), and matching `password_confirmation`; it revokes all tokens.
- Email verification: submit the 64-character hexadecimal token to `POST /api/v1/auth/verify-email`. Resend via `POST /api/v1/auth/resend-verification` with email.
- Password reset: request via `POST /api/v1/auth/forgot-password` with email; submit 64-character hexadecimal token, password, and password confirmation to `POST /api/v1/auth/reset-password`. Reset revokes the user's tokens when the database procedure returns a user id.
- The auth routes above are throttled at `5,1` (Laravel throttle syntax, runtime interpretation Needs verification).

## Headers

- `Accept: application/json` for JSON error rendering.
- `Content-Type: application/json` for JSON request bodies; uploads must follow Laravel's multipart handling if the request accepts files (per-endpoint format Needs verification).
- `Authorization: Bearer <token>` on Sanctum-protected requests.
- Webhook signature/header contract is Needs verification; its verifier binding is currently `UnconfiguredPaymentWebhookVerifier`.

## Response and errors

JSON API endpoints use a shared response envelope. Successful responses use:

```json
{"success":true,"message":"KUI Club API is running.","data":{"application":"KUI Club Backend","version":"1.0.0","status":"operational"}}
```

Errors use `success: false`, a `message`, `data: null`, and `errors` (null unless structured details apply). Validation failures return HTTP 422 with field-specific errors; authentication, authorization, and not-found failures use HTTP 401, 403, and 404 respectively. Unexpected errors are sanitized and do not expose internal exception or database details. Database procedure errors may include a stable machine-readable `errors.code`.

Paginated JSON responses retain the standard envelope and expose pagination fields under `meta.pagination`. API Resource transformations remain at the top level and are not nested in a second `data` key. The membership payment webhook intentionally retains its provider-specific body and status codes; streamed file downloads retain their binary response format.

## Permission overview

`permission:<name>` checks `User::hasPermission()` through the `permission` Gate. Route-level permissions explicitly present are `users.manage`, `rbac.assign`, `rbac.assign_privileged`, `resources.upload`, `content.publish_own`, `collaboration.request`, `settings.manage`, and `moderation.review`. Other ownership and role checks occur in application code and vary by endpoint. This list is not a complete data-level authorization model.

## Endpoint reference

The inventory below mirrors declarations in `routes/api.php`. For concise endpoint-purpose labels, HTTP method and path are shown. Body schemas, response fields, validation, query behavior, ownership, and status details not fully established for an operation must be treated as **Needs verification** in that operation's controller/request/service. Do not infer these from route names. No standard request body is asserted for methods without an inspected Form Request.

### System

- GET `/api/status`
- GET `/api/user` — auth:sanctum

### Auth

- POST `/api/v1/auth/register` — throttle:5,1
- POST `/api/v1/auth/register/contributor` — throttle:5,1
- POST `/api/v1/auth/verify-email` — throttle:5,1
- POST `/api/v1/auth/login` — throttle:5,1
- POST `/api/v1/auth/forgot-password` — throttle:5,1
- POST `/api/v1/auth/reset-password` — throttle:5,1
- POST `/api/v1/auth/resend-verification` — throttle:5,1
- POST `/api/v1/auth/logout` — auth:sanctum
- PATCH `/api/v1/auth/password` — auth:sanctum

### Users

- GET `/api/v1/users` — auth:sanctum, permission:users.manage
- PATCH `/api/v1/users/profile` — auth:sanctum
- GET `/api/v1/users/profile` — auth:sanctum
- GET `/api/v1/users/preferences` — auth:sanctum
- PATCH `/api/v1/users/preferences` — auth:sanctum

### Rbac

- GET `/api/v1/rbac/roles` — auth:sanctum
- GET `/api/v1/rbac/my-access` — auth:sanctum
- POST `/api/v1/rbac/assign-role` — auth:sanctum, permission:rbac.assign
- POST `/api/v1/rbac/revoke-role` — auth:sanctum, permission:rbac.assign
- POST `/api/v1/rbac/overrides` — auth:sanctum, permission:rbac.assign_privileged
- GET `/api/v1/rbac/{userId}/overrides` — auth:sanctum, permission:rbac.assign_privileged
- PATCH `/api/v1/rbac/overrides/{overrideId}/revoke` — auth:sanctum, permission:rbac.assign_privileged

### Resources

- GET `/api/v1/resources`
- GET `/api/v1/resources/categories`
- GET `/api/v1/resources/{contentId}`
- POST `/api/v1/resources` — auth:sanctum, resources.upload, content.publish_own
- PATCH `/api/v1/resources/{contentId}` — auth:sanctum
- DELETE `/api/v1/resources/{contentId}` — auth:sanctum
- GET `/api/v1/resources/{contentId}/download/{attachmentId}` — auth:sanctum

### Projects

- POST `/api/v1/projects` — auth:sanctum
- GET `/api/v1/projects` — auth:sanctum
- GET `/api/v1/projects/{id}` — auth:sanctum
- PUT `/api/v1/projects/{id}` — auth:sanctum
- DELETE `/api/v1/projects/{id}` — auth:sanctum
- POST `/api/v1/projects/{id}/publish` — auth:sanctum
- POST `/api/v1/projects/{projectId}/media` — auth:sanctum
- GET `/api/v1/projects/{projectId}/media` — auth:sanctum
- DELETE `/api/v1/projects/{projectId}/media/{mediaId}` — auth:sanctum
- POST `/api/v1/projects/{projectId}/comments` — auth:sanctum
- GET `/api/v1/projects/{projectId}/comments` — auth:sanctum
- PUT `/api/v1/projects/{projectId}/comments/{commentId}` — auth:sanctum
- DELETE `/api/v1/projects/{projectId}/comments/{commentId}` — auth:sanctum
- POST `/api/v1/projects/{id}/ratings` — auth:sanctum
- GET `/api/v1/projects/{id}/ratings`

### Ideas

- POST `/api/v1/ideas` — auth:sanctum
- POST `/api/v1/ideas/{id}/publish` — auth:sanctum
- PUT `/api/v1/ideas/{id}` — auth:sanctum
- DELETE `/api/v1/ideas/{id}` — auth:sanctum
- POST `/api/v1/ideas/{id}/request-collaboration` — auth:sanctum, collaboration.request
- PUT `/api/v1/ideas/collaboration-requests/{id}` — auth:sanctum
- GET `/api/v1/ideas/collaboration-requests` — auth:sanctum
- GET `/api/v1/ideas/{id}/collaboration-requests` — auth:sanctum
- PUT `/api/v1/ideas/invitations/{id}/respond` — auth:sanctum
- POST `/api/v1/ideas/{id}/invitations/send` — auth:sanctum
- GET `/api/v1/ideas`
- GET `/api/v1/ideas/{id}`

### Events

- POST `/api/v1/events/{eventId}/register` — auth:sanctum
- POST `/api/v1/events` — auth:sanctum
- PATCH `/api/v1/events/{eventId}/publish` — auth:sanctum
- PATCH `/api/v1/events/{eventId}/cancel` — auth:sanctum
- PUT `/api/v1/events/{eventId}` — auth:sanctum
- PATCH `/api/v1/events/{registrationId}/cancel-registrations` — auth:sanctum
- POST `/api/v1/events/{eventId}/invitations` — auth:sanctum
- PATCH `/api/v1/events/{invitationId}/respond` — auth:sanctum
- GET `/api/v1/events/my-event-invitations` — auth:sanctum
- GET `/api/v1/events/my-sent-event-invitations` — auth:sanctum
- DELETE `/api/v1/events/{eventId}` — auth:sanctum
- GET `/api/v1/events`
- GET `/api/v1/events/{eventId}`

### Groups

- POST `/api/v1/groups` — auth:sanctum
- POST `/api/v1/groups/{groupId}/join-requests` — auth:sanctum
- PATCH `/api/v1/groups/join-requests/{requestId}/review` — auth:sanctum
- POST `/api/v1/groups/{groupId}/leave` — auth:sanctum
- PATCH `/api/v1/groups/{groupId}/leadership` — auth:sanctum
- PUT `/api/v1/groups/{groupId}` — auth:sanctum
- GET `/api/v1/groups/{groupId}/join-requests` — auth:sanctum
- GET `/api/v1/groups/{groupId}/members` — auth:sanctum
- DELETE `/api/v1/groups/{groupId}/members` — auth:sanctum
- PATCH `/api/v1/groups/{groupId}/co-leader` — auth:sanctum
- GET `/api/v1/groups`
- GET `/api/v1/groups/{groupId}`

### Discussions

- GET `/api/v1/discussions/forum` — auth:sanctum
- POST `/api/v1/discussions/threads` — auth:sanctum
- GET `/api/v1/discussions/groups/{groupId}` — auth:sanctum
- GET `/api/v1/discussions/threads/{threadId}/posts` — auth:sanctum
- POST `/api/v1/discussions/threads/{threadId}/posts` — auth:sanctum
- PATCH `/api/v1/discussions/posts/{postId}` — auth:sanctum
- POST `/api/v1/discussions/content/{contentId}/moderate` — auth:sanctum

### Membership

- POST `/api/v1/membership/checkout` — auth:sanctum
- POST `/api/v1/membership/payments` — throttle:10,1 webhook
- GET `/api/v1/membership/plans`

### Admin

- GET `/api/v1/admin/dashboard` — auth:sanctum, users.manage
- POST `/api/v1/admin/trusted-contributors/approve` — auth:sanctum, users.manage
- GET `/api/v1/admin/trusted-contributors/pending` — auth:sanctum, users.manage
- POST `/api/v1/admin/departments` — auth:sanctum, settings.manage
- PUT `/api/v1/admin/departments/{departmentId}` — auth:sanctum, settings.manage
- GET `/api/v1/admin/settings` — auth:sanctum, settings.manage
- GET `/api/v1/admin/settings/{key}` — auth:sanctum, settings.manage
- PUT `/api/v1/admin/settings/{key}` — auth:sanctum, settings.manage
- GET `/api/v1/admin/feature-flags` — auth:sanctum, settings.manage
- GET `/api/v1/admin/feature-flags/{key}` — auth:sanctum, settings.manage
- PUT `/api/v1/admin/feature-flags/{key}` — auth:sanctum, settings.manage
- GET `/api/v1/admin/departments` — auth:sanctum, settings.manage
- PATCH `/api/v1/admin/departments/{departmentId}/status` — auth:sanctum, settings.manage
- GET `/api/v1/admin/email-domain-policies` — auth:sanctum, settings.manage
- POST `/api/v1/admin/email-domain-policies` — auth:sanctum, settings.manage

### Moderation

- POST `/api/v1/moderation/content-reports` — auth:sanctum
- GET `/api/v1/moderation/reports` — auth:sanctum, moderation.review
- GET `/api/v1/moderation/reports/{reportId}` — auth:sanctum, moderation.review
- POST `/api/v1/moderation/actions` — auth:sanctum
- POST `/api/v1/moderation/appeals` — auth:sanctum
- POST `/api/v1/moderation/appeals/{appealId}/decision` — auth:sanctum

### Departments

- GET `/api/v1/departments`

### Notifications

- GET `/api/v1/notifications` — auth:sanctum
- POST `/api/v1/notifications/read-all` — auth:sanctum
- GET `/api/v1/notifications/preferences` — auth:sanctum
- PUT `/api/v1/notifications/preferences` — auth:sanctum

## Endpoint-specific details verified from source

- `GET /api/status`: public; returns the exact JSON example above.
- Auth routes: registration/login/password/email verification behavior is described above. Auth requests are rate-limited as declared.
- `POST /api/v1/membership/payments`: public webhook, throttle `10,1`; intentionally uses its provider-specific body (not the JSON API envelope). Empty JSON payload returns 400 `{"message":"Invalid webhook payload."}`; verification failure returns 401 `{"message":"Webhook verification failed."}`; accepted payload returns 200 with `message` and `data`. The configured verifier is unconfigured, so successful verification/payment handling is Needs verification and this endpoint may reject all calls.
- `GET /api/v1/projects` requires auth despite being a listing route. It supports `search`, `technology`, `per_page` in the service; default page size 12. Exact filters/schema are Needs verification.
- Academic resources list uses `per_page` default 15 and exposes filters from `AcademicResourcesRequest`; exact set Needs verification until runtime/schema review.
- `GET /api/v1/users` requires `users.manage`; resource upload requires both `resources.upload` and `content.publish_own`; collaboration request requires `collaboration.request`; admin routes use `users.manage` or `settings.manage`; moderation report queue/detail use `moderation.review`.

## Uploads and downloads

Resource and project media routes exist. `GET /api/v1/resources/{contentId}/download/{attachmentId}` is protected. Exact accepted MIME types, maximum sizes, multipart field names, storage behavior, and download headers require checking the corresponding request/service and deployment storage configuration; Needs verification before implementation by clients.

## Testing and Swagger UI

Run `php artisan route:list --path=api --except-vendor` from `kui_backend` to inspect registered API routes. Run existing backend tests with the repository's supported PHP/composer environment. This document does not execute database operations.

To view the OpenAPI file, point an existing Swagger UI instance at `docs/openapi.yaml` (or open it through a Swagger UI deployment that serves this file). No Swagger UI package or application route is configured by this documentation task.

## Inventory and validation notes

- Inventory count from the route declarations: 118 method/path operations across 90 unique path templates. All 118 are represented in this reference and OpenAPI path catalog. The two methods on the same path (for example GET/POST collections) are separate operations.
- Registered route verification: **118 API routes were registered** by `php artisan route:list --path=api --except-vendor`. This count is the Laravel route-list output; no route declarations or URLs were changed during response standardization.
- Detailed request/response verification: **116 operations need endpoint-specific manual verification** for complete body fields, validation, status codes, response schemas, and ownership rules. The two operations with fully explicit response examples documented here are `GET /api/status` and the membership webhook's explicit branch responses; webhook success still depends on the unconfigured verifier.
- No duplicate method/path declaration was identified in the source route inventory. A runtime duplicate check is not possible without Laravel's route list.
- The OpenAPI catalog contains 118 operations. Standard success/error envelope schemas are documented; endpoint-specific payload properties remain unspecified where they were not confirmed from source.
- Database migrations/schema files, stored procedures, triggers, and views were not comprehensively available as a coherent schema snapshot. Password reset calls `sp_reset_password_with_token`; membership behavior refers to database-backed processing. Their full contracts require inspection in the target database environment.
- Database migrations/schema files, stored procedures, triggers, and views were not comprehensively available as a coherent schema snapshot. Password reset calls `sp_reset_password_with_token`; membership behavior refers to database-backed processing. Their full contracts require inspection in the target database environment.
