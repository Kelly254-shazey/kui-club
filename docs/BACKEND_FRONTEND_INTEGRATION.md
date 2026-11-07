# KUI Club Platform — Laravel API & React Frontend Integration Guide

This guide explains how the **Laravel REST API** and the **independent React SPA frontend** connect to the KUI Club MySQL 8.4 database safely and cleanly.

---

## 1. Architecture Boundary

Laravel and React are **two separate applications**:
- **React Frontend:** Owns pages, forms, navigation, and client-side state. It talks **only** to the Laravel REST API (`/api/v1/*`) over HTTPS using JSON. It never holds database credentials or payment secrets.
- **Laravel Backend:** Owns authentication, permission checks, input validation, file upload quarantine, webhook verification, and all MySQL connections.
- **MySQL 8.4 Database:** Runs on a private network reachable only by Laravel API servers and background workers.

---

## 2. How Laravel Reads and Writes Data

| Operation Type | What Laravel Should Do |
| :--- | :--- |
| **Reading Public / Dashboard Data** | Query the 37 `v_*` read views using Laravel's Query Builder, apply user/visibility filters, paginate results, and format with Laravel API Resources. |
| **Simple Controlled Writes** | Use transactions with Eloquent or Query Builder for creating drafts (`content_items` + subtype row), updating `user_profiles`, or updating `user_preferences`. Always set session audit variables first. |
| **Critical State Transitions** | Always call the corresponding `sp_*` stored procedure (`CALL sp_...`). Never manually `UPDATE` status columns for registrations, roles, publications, group joins, event registrations, memberships, or payments. |
| **Emails, SMS & File Scanning** | Never call external APIs inside an open MySQL transaction. Commit the database change first, then let queue workers process `outbox_events` and `notification_deliveries`. |

---

## 3. Calling Stored Procedures Safely in Laravel

Stored procedures that contain their own `START TRANSACTION` and `COMMIT` must **not** be wrapped inside an outer `DB::transaction()` call in Laravel. Always bind parameters positionally (`?`) and drain all result sets so the PDO connection is ready for its next query:

```php
<?php

namespace App\Services\Database;

use Illuminate\Support\Facades\DB;
use PDO;
use RuntimeException;

final class StoredProcedureExecutor
{
    public function call(string $callSql, array $bindings = []): array
    {
        if (! preg_match('/^CALL\s+sp_[a-z0-9_]+\s*\(/i', $callSql)) {
            throw new RuntimeException('Only approved stored procedures may be called.');
        }

        $pdo = DB::connection('mysql')->getPdo();
        $statement = $pdo->prepare($callSql);

        try {
            $statement->execute($bindings);
            $lastNonEmptyResult = [];
            do {
                $rows = $statement->fetchAll(PDO::FETCH_ASSOC);
                if ($rows !== []) {
                    $lastNonEmptyResult = $rows;
                }
            } while ($statement->nextRowset());

            return $lastNonEmptyResult;
        } finally {
            $statement->closeCursor();
        }
    }
}
```

---

## 4. Setting & Clearing Session Audit Variables

When Laravel performs approved direct table writes (outside a stored procedure), MySQL audit triggers read `@kui_actor_user_id`, `@kui_request_id`, and `@kui_client_ip`. Always clear them in a `finally` block so they never leak across pooled requests:

```php
$connection = DB::connection('mysql');

try {
    $connection->statement(
        'SET @kui_actor_user_id = ?, @kui_request_id = ?, @kui_client_ip = INET6_ATON(?)',
        [$request->user()?->user_id, $requestId, $request->ip()]
    );

    // Perform approved direct table write here...
} finally {
    $connection->statement(
        'SET @kui_actor_user_id = NULL, @kui_request_id = NULL, @kui_client_ip = NULL, '
        . '@kui_content_state_change = NULL, @kui_membership_activation = NULL, '
        . '@kui_payment_confirmation = NULL, @kui_payment_reversal = NULL, '
        . '@kui_status_change_reason = NULL'
    );
}
```

---

## 5. REST API Endpoint Map (`/api/v1`)

| Domain | Endpoints | Underlying Database Views / Procedures |
| :--- | :--- | :--- |
| **Authentication** | `POST /auth/register`<br>`POST /auth/email/verify`<br>`POST /auth/login`<br>`POST /auth/logout`<br>`POST /auth/reset-password` | `sp_register_student`<br>`sp_verify_student_email`<br>`v_user_auth_lookup`<br>`sp_reset_password_with_token` |
| **User Profile** | `GET /me`<br>`PATCH /me/profile`<br>`PATCH /me/preferences` | `v_user_access_summary`, `user_profiles`, `user_preferences` |
| **Academic Resources** | `GET /resources`<br>`POST /resources`<br>`POST /resources/{id}/submit`<br>`POST /content/{id}/report` | `v_public_academic_resources`, `v_resource_catalog`<br>`content_items` + `academic_resources`<br>`sp_request_content_publication`<br>`sp_submit_content_report` |
| **Projects** | `GET /projects`<br>`POST /projects`<br>`PUT /projects/{id}/rating` | `v_public_projects`, `v_project_rating_summary`<br>`content_items` + `projects`<br>`sp_rate_project` |
| **Project Ideas** | `GET /ideas`<br>`POST /ideas/{id}/collaboration-requests`<br>`POST /collaboration-requests/{id}/decision`<br>`POST /idea-invitations/{id}/response` | `v_open_project_ideas`<br>`sp_request_idea_collaboration`<br>`sp_review_idea_collaboration`<br>`sp_respond_to_idea_invitation` |
| **Q&A & Forums** | `GET /questions`<br>`POST /questions/{id}/accept-answer`<br>`POST /threads` | `v_published_questions`, `v_question_answer_summary`<br>`sp_accept_question_answer`<br>`discussion_threads`, `discussion_posts` |
| **Coding Groups** | `GET /groups`<br>`POST /groups`<br>`POST /groups/{id}/join-requests`<br>`POST /group-join-requests/{id}/decision`<br>`POST /groups/{id}/leave`<br>`POST /groups/{id}/transfer-leadership` | `v_discoverable_coding_groups`, `v_group_capacity`<br>`sp_create_coding_group`<br>`sp_request_group_join`<br>`sp_review_group_join_request`<br>`sp_leave_group`<br>`sp_transfer_group_leadership` |
| **Events & News** | `GET /events`<br>`POST /events/{id}/publish`<br>`POST /events/{id}/cancel`<br>`POST /events/{id}/registrations`<br>`DELETE /event-registrations/{id}`<br>`POST /announcements/{id}/publish` | `v_upcoming_events`, `v_current_events`, `v_past_events`<br>`sp_publish_event`, `sp_cancel_event`<br>`sp_register_for_event`<br>`sp_cancel_event_registration`<br>`sp_publish_announcement` |
| **Memberships & Payments** | `GET /membership/plans`<br>`POST /membership/checkout`<br>`POST /webhooks/payments/{provider}` | `v_active_kui_memberships`, `v_membership_payment_history`<br>`sp_create_membership_checkout`, `sp_record_provider_checkout`<br>`sp_process_verified_payment`, `sp_record_verified_payment_failure`, `sp_reverse_verified_payment` |
| **Moderation & Admin** | `GET /admin/moderation/reports`<br>`POST /admin/moderation/{id}/decision`<br>`POST /admin/appeals/{id}/decision`<br>`POST /admin/users/{id}/roles` | `v_open_moderation_reports`, `v_pending_moderation_appeals`<br>`sp_moderate_content`<br>`sp_decide_moderation_appeal`<br>`sp_assign_user_role`, `sp_revoke_user_role`, `sp_set_user_account_status` |

---

## 6. Handling Database Errors in the API

When a stored procedure or trigger blocks an invalid action, it raises `SQLSTATE '45000'` with a clear human-readable `MESSAGE_TEXT`:
- **Map `SQLSTATE 45000`** to HTTP `422 Unprocessable Entity` or `409 Conflict` with the friendly rule message.
- **Map unique constraint collisions (`SQLSTATE 23000` / Error 1062)** to HTTP `409 Conflict`.
- **Never expose raw SQL queries, table names, or stack traces** in JSON responses sent to the React frontend.
