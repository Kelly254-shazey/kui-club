# KUI Club Backend API Documentation

## 1. Introduction and API conventions

This document describes the API implemented in `routes/api.php` for the KUI Club Laravel backend. It is derived from the registered routes, controllers, Form Request classes, services, models, middleware, exception handling, and MySQL procedure calls inspected in the application.

Conventions:

- JSON is used for request and response bodies unless a route is explicitly described as multipart.
- Dates accepted by Laravel date validation should be ISO-8601-compatible strings, for example `2026-12-01T09:00:00Z`.
- `GET` routes also accept `HEAD` through Laravel's route matching.
- Validation failures normally return HTTP `422` with `message` and `errors`.
- Successful controller responses use application-specific `message`/`data` structures; there is no globally enforced single response resource.
- The implementation uses database views and stored procedures for several operations. Those names are listed where useful.

## 2. Base URL and versioning

The API routes are mounted under `/api`. Version 1 routes use `/api/v1`.

```text
<deployment-origin>/api/v1/<resource>
```

The concrete deployment origin is not established by this repository and must be supplied by the deployment environment. Do not include a value from `.env`; this document does not expose environment credentials or secrets.

Routes outside `/api/v1`, such as `/api/user`, are retained where they are part of the registered application API.

## 3. Authentication

### Registration and login

1. `POST /api/v1/auth/register` creates a user through `sp_register_student`, hashes the password, and sends an email verification token.
2. `POST /api/v1/auth/verify-email` verifies the 64-character token.
3. `POST /api/v1/auth/login` validates credentials and requires `account_status = active` and a non-null `email_verified_at`.
4. Successful login creates a Laravel Sanctum personal access token with the name `kui-api` and returns it as `data.access_token`.

### Sanctum bearer tokens

Send protected endpoints a bearer token:

```http
Authorization: Bearer <access-token>
Accept: application/json
```

The authentication middleware is `auth:sanctum`. Laravel exposes the authenticated account as `$request->user()`; controllers use it for ownership and permission checks.

Logout deletes only the access token used for that request. Resetting or changing a password revokes all Sanctum tokens for the user.

### Public endpoints

Public routes include authentication entry points, membership plans, public resource/idea/project/event/group listings, public `show` routes, and the membership webhook. Public route details are below.

### Unauthorized and forbidden requests

- Missing or invalid bearer credentials: HTTP `401`.
- A valid account can receive `403` from route permission middleware or controller/Form Request authorization.
- Permission checks use `App\Models\User::hasPermission()` against `v_user_effective_permissions`.
- Permission middleware is `permission:<permission-key>`.
- Controller/model authorization failures can also return `404` to avoid revealing whether an object or ownership relation exists.

## 4. Common headers

| Header | Required | Notes |
|---|---|---|
| `Accept: application/json` | Recommended | Ensures JSON rendering for API errors and resources. |
| `Authorization: Bearer <token>` | Protected routes | Sanctum bearer token. |
| `Content-Type: application/json` | JSON request bodies | Required for JSON request bodies. |
| `Content-Type: multipart/form-data` | File upload routes | Include boundaries automatically with the client. |
| `X-Request-ID` | Optional | Used as the database exception correlation identifier when present. |

Public webhook callbacks should send the provider payload in JSON. They do not use Sanctum bearer authentication.

## 5. Standard response format

There is no universal envelope:

- Most controllers use `{ "message": "...", "data": ... }`.
- Admin responses also use `success: true`.
- Registration uses `success`, `message`, and `data`.
- Project ratings and some resources may return a raw array or Laravel resource envelope.
- Laravel validation errors use a `message` plus `errors` object.

Example validation error:

```json
{
  "message": "The given data was invalid.",
  "errors": {
    "email": ["The email field is required."]
  }
}
```

## 6. Error handling

Standard:

| Status | Meaning |
|---|---|
| `400` | Empty or invalid webhook payload. |
| `401` | Missing/invalid Sanctum token or failed webhook verification. |
| `403` | Forbidden account state or missing permission/ownership. |
| `404` | Object not found or hidden from the caller. |
| `422` | Validation or business-rule violation. |
| `409` | Duplicate record, foreign-key restriction, or database conflict. |
| `500` | Unexpected application/database procedure failure. |
| `503` | Database unavailable or lock timeout. |

MySQL `SQLSTATE 45000` business errors are rendered as `422` with `BUSINESS_RULE_VIOLATION` and an approved procedure message; unapproved procedure text becomes a generic business-rule message. Integrity, numeric, date, conflict, lock, schema, and connectivity errors are mapped to the documented database error shape:

```json
{
  "message": "A record with the submitted value already exists.",
  "error_code": "DUPLICATE_RECORD"
}
```

## 7. Public endpoints

### Authentication

| Method and URL | Purpose | Request body / query | Success | Errors and restrictions |
|---|---|---|---|---|
| `POST /api/v1/auth/register` | Register an active student/pending-approval account and send verification instructions. | Required: `registration_no` string max 40 (lowercase normalized), `email` valid string max 254, `password` string min 8 plus `password_confirmation`, `first_name` string max 100, `last_name` string max 100, `department_id` integer existing department. Email must be `com...` or `bit...@student.kibu.ac.ke`; registration number must match `com/....../..` or `bit/..../..`; department/year consistency is enforced. | `201`: success, registration and account status. | `422` validation/unique/department mismatch; `500` procedure/email failures. Calls `sp_register_student`. |
| `POST /api/v1/auth/verify-email` | Consume a 64-character hexadecimal email verification token. | Required: `token` string exactly 64 hex characters. | `200`: `user_id`, `account_status`. | `422` validation; `500` if procedure returns no result. Calls `sp_verify_student_email`. |
| `POST /api/v1/auth/login` | Authenticate and issue a Sanctum bearer token. | Required: `email` valid max 254; `password` string. | `200`: `access_token`, `token_type: "Bearer"`, and basic user fields. | `401` invalid credentials; `403` inactive/unverified account. Records login security events. |
| `POST /api/v1/auth/forgot-password` | Request a password-reset token. | Required: `email` valid max 254. | `200` generic response does not disclose account existence. | Mail delivery failures are logged and the unemailed token is consumed. **Inconsistency:** implementation can return an array containing the reset token, contrary to the generic response intent; mark that response shape as sensitive/Needs verification. |
| `POST /api/v1/auth/reset-password` | Reset a password using a valid 64-character hex reset token. | Required: `token` exactly 64 hex characters; `password` string min 8 plus `password_confirmation`. | `200`: success message. | `422` validation; `500` procedure failure. Calls `sp_reset_password_with_token`; revokes all user tokens. |

Each auth route except protected logout/password is limited by `throttle:5,1` (5 attempts per minute).

### Public content and membership

| Method and URL | Purpose | Query/path/body | Success | Errors and restrictions |
|---|---|---|---|---|
| `GET /api/v1/resources` | List published, public academic resources. | Query optional: `search` max 300, `category_id`, `course_unit_id`, `academic_term_id`, `resource_type`, `publication_year`, `per_page` integer 1-50 (default 15). | `200`: paginated `data`. | `422` query validation. |
| `GET /api/v1/resources/categories` | List resource categories. | None. | `200`: `data`. | `404`/server/database errors as applicable. |
| `GET /api/v1/resources/{contentId}` | Show a published, public academic resource and available clean attachments. | Path `contentId` integer. | `200`: resource metadata and versions. | `404` for no public published resource or attachment unavailable state. |
| `GET /api/v1/projects` | **Public list route is registered with Sanctum middleware.** List projects. | Query: `search` optional max 150, `technology` optional max 120, `per_page` 1-50. | Laravel paginated `ProjectResource` collection. | `401` without/with invalid token despite intended public group placement. `422` query validation. |
| `GET /api/v1/projects/{id}/ratings` | List project ratings. | Path `id` integer. | `200`: raw ratings array. | Actual existence behavior is implemented by service/database calls; no explicit 404 mapping. |
| `GET /api/v1/projects/{id}` | Show a published project. | Path `id` integer. | `200`: `ProjectResource`. | `401` due to Sanctum middleware for this route; `404` project not found. |
| `GET /api/v1/ideas` | List project ideas. | Query: `search` max 200, `skill` max 100, `technology` max 100, `per_page` 1-50. | `200`: `message`, `data`. | `422` query validation. |
| `GET /api/v1/ideas/{id}` | Show a project idea. | Path `id` integer. | `200`: `message`, `data`. | `404` if absent. |
| `GET /api/v1/events` | List upcoming public events. | None. | `200`: `message`, `data`. | Database/server errors apply. |
| `GET /api/v1/events/{eventId}` | Show a public event. | Path `eventId` integer. | `200`: `message`, `data`. | Actual not-found behavior depends on `EventService`. |
| `GET /api/v1/groups` | Discover coding groups. | None. | `200`: `message`, `data`. | Database/server errors apply. |
| `GET /api/v1/groups/{groupId}` | Show public group details. | Path `groupId` integer. | `200`: `message`, `data`. | `404` for missing group. |
| `GET /api/v1/membership/plans` | List active membership plans. | None. | `200`: `message`, `data` with plan fields. | Database/server errors apply. |

The route registration does not expose a public status endpoint controller; `Api\StatusController` is not registered in `routes/api.php`.

## 8. Authenticated endpoints

Bearer authentication is required on all routes below unless a route module is explicitly public.

### Current user and profile

| Method and URL | Purpose | Request body/query | Success | Errors/restrictions |
|---|---|---|---|---|
| `GET /api/user` | Return the raw authenticated Sanctum user model. | None. | `200`: user model JSON. | `401` unauthenticated. Shape is model-dependent. |
| `POST /api/v1/auth/logout` | Revoke the current access token. | Empty body. | `200`: success message. | `401` unauthenticated. |
| `PATCH /api/v1/auth/password` | Change password and revoke all Sanctum tokens. | Required `current_password` string; `password` string min 8 plus `password_confirmation`. | `200`: success message. | `422` same password or incorrect current password. |
| `GET /api/v1/users` | List all users. | None. | `200`: `message`, `data`. | `401` unauthenticated. No route-level permission or pagination is implemented. |
| `GET /api/v1/users/profile` | Get authenticated user, department, profile, and preferences. | None. | `200`: structured `data`. | `401` unauthenticated. |
| `PATCH /api/v1/users/profile` | Update first/last name and create or update profile fields. | Optional: `first_name`, `last_name` nullable strings max 100; `bio` nullable max 1000; `avatar_storage_key` nullable max 500; `website_url`, `github_url`, `linkedin_url`, `portfolio_url` nullable valid URLs max 500/500/500/500; `interests` nullable array max 20 of strings max 50. | `200`: updated selected fields. | `422` validation. |
| `GET /api/v1/users/preferences` | Get authenticated preferences. | None. | `200`: preferences `data`. | `401` unauthenticated. |
| `PATCH /api/v1/users/preferences` | Create or update preferences. | Optional at least one: `locale` max 16; `timezone_name` valid timezone max 64; `email_notifications_enabled` boolean; `in_app_notifications_enabled` boolean; `digest_frequency` `immediate/daily/weekly/none`. | `200`: preference record. | `422` when no supported field is supplied or validation fails. |

### Projects

All project mutations require `auth:sanctum`, but only the route-level ownership/permission checks in the relevant service/controller are enforced.

| Method and URL | Body / path / query | Purpose and success | Errors/restrictions |
|---|---|---|---|
| `POST /api/v1/projects` | Required `project_title` max 300. Optional `technologies` array max 30 of distinct strings max 100; `short_description` max 1000; `full_description`; URLs; `collaboration_open` boolean; `seeking_testers` boolean. | Create project. `201` message/data. | `422` validation; database procedure/business errors. |
| `PUT /api/v1/projects/{id}` | Optional/sometimes: technologies and project fields; `project_status` one of `showcase/prototype/in_progress/completed/archived`. | Update owned project. `200` message/data resource. | `404` not found or not owner. |
| `DELETE /api/v1/projects/{id}` | Path `id`. | Delete owned project. `200` success message. | `404` not found/not authorized. |
| `POST /api/v1/projects/{id}/publish` | Path `id`. | Request project publication. `200` project/publication status. | Service ownership/publication restrictions; 422/403/404 as raised. |
| `POST /api/v1/projects/{id}/ratings` | Required `score` integer 1-5; optional `feedback` max 2000. | Rate project. `200` message/data. Calls `sp_rate_project`. | `422` validation/procedure rules. |
| `POST /api/v1/projects/{projectId}/media` | Multipart required `file` jpg/jpeg/png/webp/gif/mp4, max 51200 KB; optional `caption` max 300, `sort_order` 0-65535. | Upload owned-project media. `201` media resource. | `404` project/ownership; `422` file validation/upload failure. |
| `GET /api/v1/projects/{projectId}/media` | Path `projectId`. | Get available media for public or owned project. `200` media collection. | `404` project not visible. |
| `DELETE /api/v1/projects/{projectId}/media/{mediaId}` | Path IDs. | Delete media from owned project. `200` success message. | `404` media/project/ownership. |
| `POST /api/v1/projects/{projectId}/comments` | Required `body` max 5000; optional `parent_comment_id` existing project comment content ID. | Add comment/reply. `201` comment data. | `404` project absent; `422` validation/publication rules. |
| `GET /api/v1/projects/{projectId}/comments` | Path `projectId`. | List top-level comments and replies. `200` data. | Service behavior for missing project is implementation-dependent. |
| `PUT /api/v1/projects/{projectId}/comments/{commentId}` | Required `body` string max 5000. | Update comment/reply if authorized. `200` comment data. | `403/404/422` may be raised by service. |
| `DELETE /api/v1/projects/{projectId}/comments/{commentId}` | Path IDs. | Delete comment if authorized. `200` success message. | `403/404` may be raised. |

Note: project index and show are registered inside the protected project middleware group, despite also appearing in the public endpoint discussion above.

### Project ideas and collaboration

| Method and URL | Body/path | Purpose and success | Errors/restrictions |
|---|---|---|---|
| `POST /api/v1/ideas` | Required `idea_title` max 300, `problem_statement`, `proposed_solution`; optional `description`, `desired_team_size` 1-65535, `skills` array (`skill_name` required max 100; `required_level` beginner/intermediate/advanced/expert; `is_mandatory` boolean), `technologies` array of strings max 100. | Create idea. `201` message/data. | `422` validation. |
| `POST /api/v1/ideas/{id}/publish` | Path `id`. | Publish owned idea via service rules. `200`. | `403/404/422` ownership/publication states. Calls publication procedure. |
| `PUT /api/v1/ideas/{id}` | Same fields as create, marked sometimes/required when supplied. | Update idea. `200` message/data. | `403/404/422` ownership rules. |
| `DELETE /api/v1/ideas/{id}` | Path `id`. | Delete idea if authorized. `200`. | `403/404/422`. |
| `POST /api/v1/ideas/{id}/request-collaboration` | Optional `request_message` max 2000. Permission `collaboration.request` is route-protected. | Submit collaboration request. `201` data. | `403` missing permission; `404/422` procedure or state conflict. Calls `sp_request_idea_collaboration`. |
| `PUT /api/v1/ideas/collaboration-requests/{id}` | Required `decision` accept/reject; optional `collaborator_role` max 80. | Review collaboration request. `200` data. | `403/404/422`. Calls `sp_review_idea_collaboration`. |
| `GET /api/v1/ideas/collaboration-requests` | None. | Get requests submitted by the authenticated requester. `200`. | `401/403/404` as service determines. |
| `GET /api/v1/ideas/{id}/collaboration-requests` | Path idea `id`. | Get incoming requests for an owned idea. `200`. | `403` not owner. |
| `POST /api/v1/ideas/{id}/invitations/send` | Required `invited_user_id` existing user; optional `invitation_message` max 1500. | Send collaboration invitation. `201` data. | `422/403/404`. |
| `PUT /api/v1/ideas/invitations/{id}/respond` | Required `response` accept/decline. | Respond to invitation. `200` data. Calls `sp_respond_to_idea_invitation`. | `422/403/404`. |

### Events

| Method and URL | Body/path | Purpose and success | Errors/restrictions |
|---|---|---|---|
| `POST /api/v1/events` | Required title max 300, event_type enum, starts_at future date, ends_at after start, visibility enum, registration_enabled boolean. Optional description, venue, meeting URL, organizer name, capacity min 1, opening/closing dates. | Create event. `201` data. | `422` validation. |
| `POST /api/v1/events/{eventId}/register` | Path event ID; no body. | Register authenticated user. `201` data. Calls `sp_register_for_event`. | `422/403/404` capacity/registration state. |
| `PATCH /api/v1/events/{eventId}/publish` | Path event ID; no body. | Publish event. `200` data. Calls `sp_publish_event`. | Ownership/publication rules. |
| `PATCH /api/v1/events/{eventId}/cancel` | Required `reason` string max 1000. | Cancel event. `200` data. Calls `sp_cancel_event`. | `422/403/404`. |
| `PUT /api/v1/events/{eventId}` | Any supplied update field using event update validation; start/end must remain ordered. | Update event. `200` data. | `422/403/404`. |
| `DELETE /api/v1/events/{eventId}` | Path event ID. | Permanently delete event. `200` success message. | Ownership rules; database restrictions. |
| `PATCH /api/v1/events/{registrationId}/cancel-registrations` | Path registration ID; no body. | Cancel registration. `200` data. Calls `sp_cancel_event_registration`. | `403/404/422`. |
| `POST /api/v1/events/{eventId}/invitations` | Required `invited_user_id` existing user; optional `invitation_message` max 1500. | Send event invitation. `201` data. Calls `sp_invite_user_to_event`. | `422/403/404`. |
| `PATCH /api/v1/events/{invitationId}/respond` | Required `response` accept/decline. | Respond to invitation. `200` data. Calls `sp_respond_to_event_invitation`. | `422/403/404`. |
| `GET /api/v1/events/my-event-invitations` | None. | List received invitations. `200` data. | `401`. |
| `GET /api/v1/events/my-sent-event-invitations` | None. | List sent invitations. `200` data. | `401`. |

### Coding groups

| Method and URL | Body/path | Purpose and success | Errors/restrictions |
|---|---|---|---|
| `POST /api/v1/groups` | Required `group_name` max 180, `slug` max 200 alpha_dash unique, `objective`, `team_size_limit` integer 1-65535, `visibility` public/members/private; optional `description`. Form authorization requires `groups.create`. | Create coding group. `201` data. Calls `sp_create_coding_group`. | `403` missing permission, `422` validation/duplicate, database conflicts. |
| `PUT /api/v1/groups/{groupId}` | Any: `group_name`, `slug`, `objective`, `description`, `team_size_limit`, `visibility` with update rules. | Update owned/authorized group. `200` data. | `403/404/422`; slug unique. |
| `POST /api/v1/groups/{groupId}/join-requests` | Optional `message` max 1500. Form authorization requires `groups.join`. | Submit join request. `201` data. Calls `sp_request_group_join`. | `403` missing permission, `404/422` state. |
| `PATCH /api/v1/groups/join-requests/{requestId}/review` | Required `decision` accept/reject; optional `note` max 1000. | Review join request. `200` data. Calls `sp_review_group_join_request`. | `403/404/422`. |
| `POST /api/v1/groups/{groupId}/leave` | No body. | Leave group. `200` data. Calls `sp_leave_group`. | `403/404/422`. |
| `PATCH /api/v1/groups/{groupId}/leadership` | Required `new_leader_id` existing user and not current user. | Transfer leadership. `200` data. Calls `sp_transfer_group_leadership`. | `403/404/422`. |
| `GET /api/v1/groups/{groupId}/join-requests` | Path group ID. | List pending join requests. `200` data. | `403/404`. |
| `GET /api/v1/groups/{groupId}/members` | Path group ID. | List active group members. `200` data. | `403/404` if private or unauthorized. |
| `DELETE /api/v1/groups/{groupId}/members` | Required `member_user_id` existing user. | Remove group member. `200` data. | `403/404/422`. |
| `PATCH /api/v1/groups/{groupId}/co-leader` | Required `member_user_id` existing user. | Assign co-leader. `200` data. | `403/404/422`. |

### Discussions

| Method and URL | Body/path | Purpose and success | Errors/restrictions |
|---|---|---|---|
| `GET /api/v1/discussions/forum` | None. | List general forum threads. `200` data. | `401`; service group visibility. |
| `POST /api/v1/discussions/threads` | Required `thread_title` max 300, `thread_type` forum/group; optional `thread_description`; `group_id` required for group and existing. Form authorization requires `forum.create`. | Create thread. `201` data. | `403` missing permission, `422` validation. |
| `GET /api/v1/discussions/groups/{groupId}` | Path group ID. | List group threads. `200` data. | `403/404` membership/thread visibility. |
| `GET /api/v1/discussions/threads/{threadId}/posts` | Path thread ID. | List posts/replies. `200` data. | `403/404` locked/visibility state. |
| `POST /api/v1/discussions/threads/{threadId}/posts` | Required `post_body`; optional `parent_post_id` existing post. Form authorization requires `forum.create`. | Create post/reply. `201` data. | `403/404/422`. |
| `PATCH /api/v1/discussions/posts/{postId}` | Required `post_body`. | Update post if authorized. `200` data. | `403/404/422`. |
| `POST /api/v1/discussions/content/{contentId}/moderate` | Required `action` approve/restrict/remove/restore/reject/hide/unhide; optional report ID and notes max 2000. Form authorization requires `moderation.review`. | Moderate discussion content. `200` data. Calls `sp_moderate_content`. | `403/404/422`. |

### RBAC

| Method and URL | Body/path | Purpose and success | Errors/restrictions |
|---|---|---|---|
| `GET /api/v1/rbac/roles` | None. | List roles. `200` data. | `401`. |
| `GET /api/v1/rbac/my-access` | None. | List active roles and effective permissions for authenticated user. `200` roles/permissions. | `401`. |
| `POST /api/v1/rbac/assign-role` | Required `user_id` existing, `role_key` existing; optional `expires_at` future date. Permission `rbac.assign`. | Assign role. `201` success message. Calls `sp_assign_user_role`. | `403/422/409`. |
| `POST /api/v1/rbac/revoke-role` | Required `user_role_id` existing, `reason` max 500. Permission `rbac.assign`. | Revoke role. `200` success. Calls `sp_revoke_user_role`. | `403/422/409`. |
| `POST /api/v1/rbac/overrides` | Required `user_id`, `permission_key` existing, `effect` allow/deny, `reason` max 500; optional future `expires_at`. Permission `rbac.assign_privileged` plus controller check. | Create permission override. `201` override ID. | `403/422/409`. Sets audit session variables. |
| `GET /api/v1/rbac/{userId}/overrides` | Path existing/target user ID. Permission `rbac.assign_privileged`. | List overrides for a user. `200` data. | `403/404` controller behavior. |
| `PATCH /api/v1/rbac/overrides/{overrideId}/revoke` | Path override ID. Permission `rbac.assign_privileged`. | Revoke override; `200`, `404` not found, `409` already revoked. | `403` missing privileged permission. |

### Moderation

| Method and URL | Body/path/query | Purpose and success | Errors/restrictions |
|---|---|---|---|
| `POST /api/v1/moderation/content-reports` | Required `content_id` min 1, `reason_code` enum; optional `details` max 2000. | Submit content report. `201` data. Calls `sp_submit_content_report`. | `401/422/409`. |
| `GET /api/v1/moderation/reports` | Query optional `status` submitted/under_review, `per_page` 1-100 (default 15). Permission `moderation.review`. | List open moderation reports. `200` data. | `403/422`. |
| `GET /api/v1/moderation/reports/{reportId}` | Path report ID. No route-level permission middleware, only auth. | Show open moderation report. `200` data or `404`. | `401/404`; no route-level explicit review-permission check is registered. |
| `POST /api/v1/moderation/actions` | Required `content_id`, `action` enum, optional `report_id`, `notes` max 2000. Form authorization requires `moderation.review`. | Moderate content. `200` data. Calls `sp_moderate_content`. | `403/422/409`. |
| `POST /api/v1/moderation/appeals` | Required `report_id` min 1, `reason` 10-10000. | Submit appeal. `201` data. | `422/409`. |
| `POST /api/v1/moderation/appeals/{appealId}/decision` | Required `decision` upheld/overturned; optional note max 2000. Permission via Form Request `moderation.review`. | Record appeal decision. `200` data. | `403/422/409`. |

## 9. Role- and permission-protected endpoints

The following explicit route/authorization rules supplement Sanctum:

| Permission or rule | Endpoints |
|---|---|
| `users.manage` | `GET /api/v1/admin/dashboard` |
| `settings.manage` | Admin settings and feature-flags routes |
| `rbac.assign` | Assign/revoke role |
| `rbac.assign_privileged` | Create/list/revoke permission overrides |
| `resources.upload` and `content.publish_own` | Create academic resource |
| `collaboration.request` | Request project-idea collaboration |
| `moderation.review` | Moderation queues/actions/discussion moderation/appeal decision |
| `groups.create` | Form Request authorization for creating a coding group |
| `groups.join` | Form Request authorization for join requests |
| `forum.create` | Creating/updating discussion threads/posts in implementations with authorization checks |

There is no Spatie package in `composer.json`; permission data is implemented with application models/views and `App\Models\User::hasPermission()`.

## 10. Membership and payment endpoints

### Membership plan retrieval

`GET /api/v1/membership/plans` is public and returns active rows from `membership_plans`, ordered by price. Fields: `membership_plan_id`, `plan_code`, `plan_name`, `description`, `price_amount`, `currency`, `duration_days`, and `premium_features`.

### Checkout initiation

`POST /api/v1/membership/checkout` is protected by Sanctum.

Required JSON:

| Field | Type | Validation |
|---|---|---|
| `membership_plan_id` | integer | Required, exists in `membership_plans.membership_plan_id` |
| `idempotency_key` | string | Required, max 120 |
| `phone_number` | string | Required, max 16, Kenyan M-Pesa pattern `^(?:\+254\|254\|0)?[17]\d{8}$` |

Example request:

```http
POST /api/v1/membership/checkout
Authorization: Bearer <access-token>
Accept: application/json
Content-Type: application/json

{
  "membership_plan_id": 1,
  "idempotency_key": "checkout-20261126-001",
  "phone_number": "0712345678"
}
```

Success is `201` with:

```json
{
  "message": "Membership checkout initiated successfully.",
  "data": {
    "payment_transaction_id": 123,
    "membership_id": 45,
    "provider_reference": "PH-example-reference",
    "checkout_reference": "ws_example_checkout_id",
    "checkout_url": null,
    "status": "pending"
  }
}
```

This response means the provider accepted/queued a checkout only where references were produced. It does **not** prove that payment was confirmed.

### Idempotency and transaction states

The service calls `sp_create_membership_checkout(user_id, membership_plan_id, provider_name, idempotency_key)`. It then reads `payment_transactions`. If the transaction already has a `provider_reference` and status `pending`, it returns the existing pending checkout without starting another provider request.

Likely/state fields are implementation-controlled:

- Checkout pending: `payment_transaction_id.status = pending`
- Checkout provider acceptance: PayHero `success=true` and `status=QUEUED`
- Verified payment: handled only after webhook verification
- Verified failure: separate verified-failure procedure
- Membership activation: stored procedure `sp_process_verified_payment` must produce the activation result

The `data.status` returned by checkout initiation is hard-coded to `pending`; provider-specific accepted responses do not change it to paid/active.

### Payment webhook

Actual registered URL:

```text
POST /api/v1/membership/payments/webhook
```

Route middleware:

- `api`
- `throttle:10,1`
- No `auth:sanctum`

No custom webhook-signature middleware is registered on the route. Verification is delegated to `PaymentWebhookVerifierInterface`.

Webhook behavior:

- Empty JSON payload: `400 {"message":"Invalid webhook payload."}`
- Verification exception: `401 {"message":"Webhook verification failed."}`
- Verified payload: `200 {"message":"Webhook processed.","data": <procedure result>}`

The application currently binds `PaymentWebhookVerifierInterface` to `UnconfiguredPaymentWebhookVerifier`, which always throws verification failure. Therefore webhook confirmation is **not operational until a concrete verifier is bound**.

When a real verifier is implemented/bound, `PaymentWebhookHandler` passes the verified `VerifiedPaymentData` to `sp_process_verified_payment(...7 arguments...)`. A separate `processVerifiedFailure()` method calls `sp_record_verified_payment_failure(...7 arguments...)`, but no route currently invokes verified-failure handling directly.

### PayHero integration boundaries

The provider manager supports `payhero` or `mock`; the default provider is `unconfigured`. PayHero initiation:

- POST `/payments` on the PayHero base URL
- Basic authentication, JSON, configured timeout
- M-Pesa phone number validation
- KES only
- Whole KES amount only
- External reference `KUI-MEM-{payment_transaction_id}`
- Callback URL configuration

A valid PayHero response requires `success=true`, `status=QUEUED`, non-empty `reference`, and non-empty `CheckoutRequestID`. This is only checkout acceptance; the membership remains pending until a verified provider event reaches `sp_process_verified_payment`, and activation is represented by the procedure/database state rather than the checkout response.

No provider verification implementation or signature/header validation is present in the current binding.

## 11. Endpoint summary table

The route list `php artisan route:list --path=api -v` currently reports 102 API route rows (including `/api/user`). The list below accounts for all routes registered in `routes/api.php`.

| Method | Full application-relative URL | Controller action | Auth |
|---|---|---|---|
| GET|HEAD | `/api/user` | closure | Sanctum |
| GET|HEAD | `/api/v1/admin/dashboard` | AdminDashboardController@index | Sanctum, `users.manage` |
| GET|HEAD | `/api/v1/admin/feature-flags` | FeatureFlagController@index | Sanctum, `settings.manage` |
| GET|HEAD | `/api/v1/admin/feature-flags/{key}` | FeatureFlagController@show | Sanctum, `settings.manage` |
| PUT | `/api/v1/admin/feature-flags/{key}` | FeatureFlagController@update | Sanctum, `settings.manage` |
| GET|HEAD | `/api/v1/admin/settings` | AdminSettingsController@index | Sanctum, `settings.manage` |
| GET|HEAD | `/api/v1/admin/settings/{key}` | AdminSettingsController@show | Sanctum, `settings.manage` |
| PUT | `/api/v1/admin/settings/{key}` | AdminSettingsController@update | Sanctum, `settings.manage` |
| POST | `/api/v1/auth/forgot-password` | ForgotPasswordController@store | Public, throttle 5/min |
| POST | `/api/v1/auth/login` | LoginController@store | Public, throttle 5/min |
| POST | `/api/v1/auth/logout` | LogoutController@store | Sanctum |
| PATCH | `/api/v1/auth/password` | ChangePasswordController@update | Sanctum |
| POST | `/api/v1/auth/register` | RegisterController@store | Public, throttle 5/min |
| POST | `/api/v1/auth/reset-password` | ResetPasswordController@store | Public, throttle 5/min |
| POST | `/api/v1/auth/verify-email` | VerifyEmailController@store | Public, throttle 5/min |
| POST | `/api/v1/discussions/content/{contentId}/moderate` | DiscussionController@moderateContent | Sanctum, Form Request `moderation.review` |
| GET|HEAD | `/api/v1/discussions/forum` | DiscussionController@forumThreads | Sanctum |
| GET|HEAD | `/api/v1/discussions/groups/{groupId}` | DiscussionController@groupThreads | Sanctum |
| PATCH | `/api/v1/discussions/posts/{postId}` | DiscussionController@updatePost | Sanctum |
| POST | `/api/v1/discussions/threads` | DiscussionController@storeThread | Sanctum, Form Request `forum.create` |
| GET|HEAD | `/api/v1/discussions/threads/{threadId}/posts` | DiscussionController@threadPosts | Sanctum |
| POST | `/api/v1/discussions/threads/{threadId}/posts` | DiscussionController@storePost | Sanctum, Form Request `forum.create` |
| POST | `/api/v1/events` | EventController@store | Sanctum |
| GET|HEAD | `/api/v1/events` | EventController@index | Public |
| GET|HEAD | `/api/v1/events/my-event-invitations` | EventController@myInvitations | Sanctum |
| GET|HEAD | `/api/v1/events/my-sent-event-invitations` | EventController@sentInvitations | Sanctum |
| PUT | `/api/v1/events/{eventId}` | EventController@update | Sanctum |
| DELETE | `/api/v1/events/{eventId}` | EventController@destroy | Sanctum |
| GET|HEAD | `/api/v1/events/{eventId}` | EventController@show | Public |
| PATCH | `/api/v1/events/{eventId}/cancel` | EventController@cancel | Sanctum |
| POST | `/api/v1/events/{eventId}/invitations` | EventController@inviteUser | Sanctum |
| PATCH | `/api/v1/events/{eventId}/publish` | EventController@publish | Sanctum |
| POST | `/api/v1/events/{eventId}/register` | EventController@register | Sanctum |
| PATCH | `/api/v1/events/{invitationId}/respond` | EventController@respondToInvitation | Sanctum |
| PATCH | `/api/v1/events/{registrationId}/cancel-registrations` | EventController@cancelRegistration | Sanctum |
| POST | `/api/v1/groups` | GroupController@store | Sanctum, `groups.create` |
| GET|HEAD | `/api/v1/groups` | GroupController@index | Public |
| PATCH | `/api/v1/groups/join-requests/{requestId}/review` | GroupMembershipController@reviewRequest | Sanctum |
| PUT | `/api/v1/groups/{groupId}` | GroupController@update | Sanctum |
| GET|HEAD | `/api/v1/groups/{groupId}` | GroupController@show | Public |
| PATCH | `/api/v1/groups/{groupId}/co-leader` | GroupMembershipController@assignCoLeader | Sanctum |
| POST | `/api/v1/groups/{groupId}/join-requests` | GroupMembershipController@requestToJoin | Sanctum, `groups.join` |
| GET|HEAD | `/api/v1/groups/{groupId}/join-requests` | GroupMembershipController@pendingRequests | Sanctum |
| PATCH | `/api/v1/groups/{groupId}/leadership` | GroupMembershipController@transferLeadership | Sanctum |
| POST | `/api/v1/groups/{groupId}/leave` | GroupMembershipController@leaveGroup | Sanctum |
| GET|HEAD | `/api/v1/groups/{groupId}/members` | GroupController@members | Sanctum |
| DELETE | `/api/v1/groups/{groupId}/members` | GroupMembershipController@removeMember | Sanctum |
| POST | `/api/v1/ideas` | ProjectIdeaController@store | Sanctum |
| GET|HEAD | `/api/v1/ideas` | ProjectIdeaController@index | Public |
| GET|HEAD | `/api/v1/ideas/collaboration-requests` | ProjectIdeaController@myCollaborationRequests | Sanctum |
| PUT | `/api/v1/ideas/collaboration-requests/{id}` | ProjectIdeaController@reviewCollaborationRequest | Sanctum |
| PUT | `/api/v1/ideas/invitations/{id}/respond` | ProjectIdeaController@respondToInvitation | Sanctum |
| PUT | `/api/v1/ideas/{id}` | ProjectIdeaController@update | Sanctum |
| DELETE | `/api/v1/ideas/{id}` | ProjectIdeaController@destroy | Sanctum |
| GET|HEAD | `/api/v1/ideas/{id}` | ProjectIdeaController@show | Public |
| GET|HEAD | `/api/v1/ideas/{id}/collaboration-requests` | ProjectIdeaController@incomingCollaborationRequests | Sanctum |
| POST | `/api/v1/ideas/{id}/invitations/send` | ProjectIdeaController@sendInvitation | Sanctum |
| POST | `/api/v1/ideas/{id}/publish` | ProjectIdeaController@publish | Sanctum |
| POST | `/api/v1/ideas/{id}/request-collaboration` | ProjectIdeaController@requestCollaboration | Sanctum, `collaboration.request` |
| POST | `/api/v1/membership/checkout` | MembershipController@initiateCheckout | Sanctum |
| POST | `/api/v1/membership/payments/webhook` | MembershipPaymentWebhookController@handle | Public, throttle 10/min |
| GET|HEAD | `/api/v1/membership/plans` | MembershipController@plans | Public |
| POST | `/api/v1/moderation/actions` | ModerationActionController@store | Sanctum, `moderation.review` |
| POST | `/api/v1/moderation/appeals` | ModerationAppealController@store | Sanctum |
| POST | `/api/v1/moderation/appeals/{appealId}/decision` | ModerationAppealController@decide | Sanctum, `moderation.review` |
| POST | `/api/v1/moderation/content-reports` | ContentReportController@store | Sanctum |
| GET|HEAD | `/api/v1/moderation/reports` | ModerationQueueController@index | Sanctum, `moderation.review` |
| GET|HEAD | `/api/v1/moderation/reports/{reportId}` | ModerationQueueController@show | Sanctum |
| POST | `/api/v1/projects` | ProjectController@store | Sanctum |
| GET|HEAD | `/api/v1/projects` | ProjectController@index | Sanctum |
| GET|HEAD | `/api/v1/projects/{id}` | ProjectController@show | Sanctum |
| PUT | `/api/v1/projects/{id}` | ProjectController@update | Sanctum |
| DELETE | `/api/v1/projects/{id}` | ProjectController@destroy | Sanctum |
| POST | `/api/v1/projects/{id}/publish` | ProjectController@publish | Sanctum |
| POST | `/api/v1/projects/{id}/ratings` | ProjectController@rate | Sanctum |
| GET|HEAD | `/api/v1/projects/{id}/ratings` | ProjectController@ratings | Public |
| POST | `/api/v1/projects/{projectId}/comments` | ProjectCommentController@store | Sanctum |
| GET|HEAD | `/api/v1/projects/{projectId}/comments` | ProjectCommentController@index | Sanctum |
| PUT | `/api/v1/projects/{projectId}/comments/{commentId}` | ProjectCommentController@update | Sanctum |
| DELETE | `/api/v1/projects/{projectId}/comments/{commentId}` | ProjectCommentController@destroy | Sanctum |
| POST | `/api/v1/projects/{projectId}/media` | ProjectMediaController@store | Sanctum |
| GET|HEAD | `/api/v1/projects/{projectId}/media` | ProjectMediaController@index | Sanctum |
| DELETE | `/api/v1/projects/{projectId}/media/{mediaId}` | ProjectMediaController@destroy | Sanctum |
| POST | `/api/v1/rbac/assign-role` | RbacController@assignRole | Sanctum, `rbac.assign` |
| GET|HEAD | `/api/v1/rbac/my-access` | RbacController@myAccess | Sanctum |
| POST | `/api/v1/rbac/overrides` | RbacController@createOverride | Sanctum, `rbac.assign_privileged` |
| PATCH | `/api/v1/rbac/overrides/{overrideId}/revoke` | RbacController@revokeOverride | Sanctum, `rbac.assign_privileged` |
| POST | `/api/v1/rbac/revoke-role` | RbacController@revokeRole | Sanctum, `rbac.assign` |
| GET|HEAD | `/api/v1/rbac/roles` | RbacController@roles | Sanctum |
| GET|HEAD | `/api/v1/rbac/{userId}/overrides` | RbacController@userOverrides | Sanctum, `rbac.assign_privileged` |
| GET|HEAD | `/api/v1/resources` | AcademicResourceController@index | Public |
| POST | `/api/v1/resources` | AcademicResourceController@store | Sanctum, `resources.upload`, `content.publish_own` |
| GET|HEAD | `/api/v1/resources/categories` | ResourceCategoryController@index | Public |
| GET|HEAD | `/api/v1/resources/{contentId}` | AcademicResourceController@show | Public |
| PATCH | `/api/v1/resources/{contentId}` | AcademicResourceController@update | Sanctum |
| DELETE | `/api/v1/resources/{contentId}` | AcademicResourceController@destroy | Sanctum |
| GET|HEAD | `/api/v1/resources/{contentId}/download/{attachmentId}` | AcademicResourceController@download | Sanctum |
| GET|HEAD | `/api/v1/users` | ProfileController@index | Sanctum |
| GET|HEAD | `/api/v1/users/preferences` | PreferenceController@show | Sanctum |
| PATCH | `/api/v1/users/preferences` | PreferenceController@update | Sanctum |
| PATCH | `/api/v1/users/profile` | ProfileController@update | Sanctum |
| GET|HEAD | `/api/v1/users/profile` | ProfileController@show | Sanctum |

## 12. Known limitations and items requiring verification

- **Route list reconciliation:** `php artisan route:list --path=api -v` reports 102 API route rows. They are all accounted for in this document. No application endpoint is omitted. No documented endpoint not found by route listing was added.
- **Public/private inconsistency:** project index/show and media index are nested under `auth:sanctum`, despite project ratings/public idea/event/group/resource routes being public. The project section now reflects actual middleware.
- **Forgot-password response inconsistency:** the successful branch builds a generic response but then returns `[$genericResponse, $token]`, which can expose a reset token in the JSON array. It should be considered Needs verification and must not be treated as an intentional public contract.
- **Webhook unconfigured:** `PaymentWebhookVerifierInterface` is bound to `UnconfiguredPaymentWebhookVerifier`, so all currently processed non-empty webhooks return `401`. Membership activation cannot be proven from webhook code alone.
- **Provider default:** `KUI_PAYMENT_PROVIDER` defaults to `unconfigured`; no valid provider can initiate a checkout unless `payhero` or `mock` is selected. `mock` currently throws “not configured”.
- **Membership procedure states:** SQL procedure internals were not accessible in the inspected PHP/files; exact pending/success/active enum values and activation timestamps require database procedure/view verification.
- **Membership activation:** only `sp_process_verified_payment`/verified-failure procedures define final payment and membership state transitions. They must be inspected in MySQL before specifying exact provider/payment/membership enum values.
- **Academic download:** the download route may return a Cloudinary URL or return no result. Exact file authorization and scan-status behavior live in `AcademicResourceService` and require verification.
- **Public moderation show:** `/api/v1/moderation/reports/{reportId}` has Sanctum middleware but no route-level `moderation.review` middleware. Form Request/permission behavior is not implemented on `show`; therefore this is a potential authorization inconsistency and Needs verification.
- **Admin dashboard:** it has both route middleware `users.manage` and an additional controller check for `users.manage`.
- **Resource update/delete/download:** routes are Sanctum protected, but route-level permissions are not attached; ownership and permission restrictions are partially implemented inside `AcademicResourceService`.
- **Project comments/publication:** project comment route index is protected because it is in the Sanctum project group, and project comment publication rules depend on `sp_request_content_publication`.
- **Status controller:** `App\Http\Controllers\Api\V1\Api\StatusController` exists but is not registered in `routes/api.php`.
- **RBAC permissions action:** `RbacController::permissions()` exists but no route is registered for it.
- **Moderation appeal queue:** `ModerationAppealQueueController` exists but no route is registered for it.
- **Stored procedure source:** database migrations inspected do not contain procedure definitions; exact procedure parameter/result behavior Needs verification directly against MySQL.
- **Sensitive values:** this document intentionally omits passwords, API secrets, database credentials, environment values, and actual bearer/provider tokens.

