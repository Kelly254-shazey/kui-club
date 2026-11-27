> **Local integration status:** This inherited architecture guide describes intended capabilities, not verified implementation. The webhook verifier and malware scanner are not configured or implemented, the React integration is incomplete, and the system is not production-ready. Read `../frontend/docs/API-INTEGRATION.md` for current tested behavior and blockers. The supplied SQL installer is destructive.

# KUI Club Platform — Database Architecture & System Flow Guide

The KUI Club Laravel REST API is maintained in this backend. The MySQL installer is maintained separately on the [database branch](https://github.com/Kelly254-shazey/kui-club/blob/database/KUI_Club_MySQL_Production.sql). This guide explains how the database, backend, and React frontend work together.

---

## 1. System Overview (In Plain English)

The KUI Club platform is an academic and community portal for university students (starting with the Department of Computing and Informatics). It runs as **three clearly separated layers**:

1. **React Frontend (Browser SPA):** Displays pages, forms, and dashboards to students and admins. It communicates **only** with the Laravel API using HTTPS JSON requests. **It never connects directly to MySQL.**
2. **Laravel REST API & Queue Workers (Backend):** Authenticates users, checks permissions, validates input, queries database read views (`v_*`), calls stored procedures (`sp_*`) for business state transitions, verifies payment webhooks, and processes background tasks (emails, SMS, file malware scans).
3. **MySQL / MariaDB Database:** The schema installer is maintained on the [database branch](https://github.com/Kelly254-shazey/kui-club/blob/database/KUI_Club_MySQL_Production.sql). It stores data in UTC (`utf8mb4_unicode_ci`), enforces relationships and `CHECK` rules, maintains an audit trail, and runs multi-step workflows inside transactions.

```mermaid
flowchart TD
    subgraph Client["1. Student / Admin Browser"]
        React["React SPA Frontend"]
    end

    subgraph Backend["2. Laravel Application Layer"]
        API["Laravel REST API (/api/v1)"]
        Worker["Laravel Queue Workers"]
    end

    subgraph Database["3. Private MySQL 8.4 Database"]
        Views["37 Read Views (v_*)"]
        Procs["38 Stored Procedures (sp_*)"]
        Tables[("71 Base Tables\n+ 59 Triggers")]
        Outbox[("outbox_events &\nnotifications")]
    end

    subgraph External["4. External Services"]
        Storage["Private Object Storage\n+ Malware Scanner"]
        Gateway["Payment Gateway\n(Signed Webhooks)"]
        Mail["Email / SMS Provider"]
    end

    React <-->|"HTTPS JSON + Sanctum Auth"| API
    API -->|"Fast Read Queries"| Views
    API -->|"Safe State Transitions"| Procs
    Views --> Tables
    Procs --> Tables
    Tables -->|"Triggers & Procedures Emit"| Outbox
    Outbox -->|"Polled with SKIP LOCKED"| Worker
    Worker -->|"Quarantine & Scan Uploads"| Storage
    Worker -->|"Send Emails & SMS"| Mail
    Gateway -->|"Signed Webhook Callback"| API
```

---

## 2. Database Inventory at a Glance

| Database Object | Count | Role in the System |
| :--- | :---: | :--- |
| **Tables** | **71** | Canonical InnoDB storage across Identity, Content, Community, Events, Memberships, and Audit. |
| **Read Views (`v_*`)** | **37** | Pre-joined `SQL SECURITY INVOKER` read models for clean, fast API queries. |
| **Triggers** | **59** | Normalize emails/IDs, guard protected statuses, update group capacity, and write append-only audit logs. |
| **Stored Procedures (`sp_*`)** | **38** | Atomic, permission-checked workflows for every critical business action. |
| **Scheduled Events (`ev_*`)** | **3** | Optional maintenance jobs for membership and announcement expiry (created `DISABLE` by default). |
| **Full-Text Indexes (`ft_*`)** | **12** | Fast keyword search across resources, projects, ideas, Q&A, coding groups, events, and announcements. |

---

## 3. Step-by-Step System Flows

Every core feature follows a strict, predictable flow from the student's browser through Laravel into MySQL.

### Flow 1: Student Registration, Email Verification & Approval
Only students with an approved university email domain (configured in `email_domain_policies`) can sign up. Passwords and tokens are hashed by Laravel before reaching MySQL.

```mermaid
flowchart LR
    A["1. Student Signs Up\nPOST /api/v1/auth/register"] --> B["2. CALL sp_register_student\nValidates email domain policy\nCreates user ('pending_verification')"]
    B --> C["3. Student Clicks Email Link\nCALL sp_verify_student_email"]
    C -->|"Auto-Approve Domain"| D["4a. Account 'active'\n+ 'student' Role Assigned"]
    C -->|"Manual Review Domain"| E["4b. Status: 'pending_approval'"]
    E --> F["5. Admin Approves\nCALL sp_approve_student_registration"]
    F --> D
```

- **First Super Admin Bootstrap:** Once the first administrator has verified their email, a DBA runs `CALL sp_bootstrap_first_super_admin(user_id)` **once**. The procedure permanently locks itself once a Super Admin exists and is never exposed to the API.
- **Role & Account Management:** Admins manage roles via `sp_assign_user_role` and `sp_revoke_user_role`, and account states via `sp_set_user_account_status`. The database prevents anyone from revoking or suspending the **last active Super Administrator**.
- **Password Reset:** `sp_reset_password_with_token` consumes a one-time reset token hash, updates the password hash, and immediately revokes all active login sessions for that user.

---

### Flow 2: Uploading & Publishing Academic Resources (With File Quarantine)
All user-generated items share a parent row in `content_items` and a matching child row (such as `academic_resources` or `projects`) with the same `content_id`. Uploaded files are never stored in MySQL or published before passing a malware scan.

```mermaid
flowchart LR
    A["1. Create Draft\nInsert content_items ('draft')\n+ academic_resources"] --> B["2. Upload to Quarantine\nInsert content_attachments\n(scan_status='pending')"]
    B --> C["3. Worker Scans File\nUpdates scan_status='clean'\n& storage_status='available'"]
    C --> D["4. Submit for Publication\nCALL sp_request_content_publication"]
    D -->|"Trusted Contributor / Admin"| E["5a. Published Immediately"]
    D -->|"Regular Student"| F["5b. Status: 'pending_review'"]
    F --> G["6. Moderator Approves\nCALL sp_moderate_content"]
    G --> E
```

---

### Flow 3: Student Projects, Comments & Ratings
1. **Create & Publish:** A student creates a project (`content_items` + `projects`), attaches screenshots (`project_media`), tags technologies (`project_technologies`), and publishes via `sp_request_content_publication`.
2. **Rate Project (`sp_rate_project`):**
   - Any active student with `projects.rate` permission can rate a published public project from `1` to `5`.
   - Project owners cannot rate their own projects.
   - Each student has at most one active rating per project (updating their score if they rate again).
   - `v_project_rating_summary` and `v_public_projects` automatically expose the live rating count and average score.

---

### Flow 4: Project Ideas & Team Collaboration
Students pitch project ideas (`project_ideas`) and form teams through two paths:
- **Student Requests to Join (`sp_request_idea_collaboration` -> `sp_review_idea_collaboration`):** A student requests to collaborate on an open idea. The idea owner accepts or rejects the request. Accepting adds the student to `idea_collaborators` and moves the idea from `'open'` to `'in_progress'`.
- **Owner Invites a Student (`idea_invitations` -> `sp_respond_to_idea_invitation`):** The idea owner invites a specific student, who accepts or declines.

---

### Flow 5: Q&A and Discussion Forums
- **Questions & Answers:** Students post questions (`questions`) and answers (`answers`), and add comments (`discussion_comments`).
- **Accepting the Best Answer (`sp_accept_question_answer`):** The question owner (or a Q&A moderator) marks one answer as accepted. The procedure unmarks any previously accepted answer and updates `questions.accepted_answer_id` in one transaction.
- **Discussion Forums (`discussion_threads` & `discussion_posts`):** Supports general club forums, coding-group threads, and project-specific discussion threads.

---

### Flow 6: Coding Groups & Automatic Capacity Control
Students create coding groups (`coding_groups`) with a maximum `team_size_limit`.

```mermaid
flowchart LR
    A["1. Create Group\nsp_create_coding_group\n(Creator becomes 'leader')"] --> B["2. Request to Join\nsp_request_group_join\n(Checks eligibility & space)"]
    B --> C["3. Leader Reviews\nsp_review_group_join_request"]
    C -->|"Accepted & Seats Full"| D["Group Status -> 'full'"]
    C -->|"Accepted & Seats Left"| E["Group Status -> 'recruiting'"]
    D --> F["Member Leaves\nsp_leave_group"]
    F -->|"Spot Opens Up"| E
```

- **Leadership Transfer (`sp_transfer_group_leadership`):** A group leader cannot leave a group without first transferring leadership to another active member, ensuring no group is ever left without a leader.

---

### Flow 7: Club Events, Capacity Locking & Automatic Waitlist Promotion
1. **Publish or Cancel (`sp_publish_event` / `sp_cancel_event`):** Event managers publish draft events or cancel events (which automatically cancels active registrations and logs the reason).
2. **Register (`sp_register_for_event`):**
   - Locks the event row (`FOR UPDATE`) to prevent overbooking when many students register at once.
   - Enforces event visibility (`public`, `members` requiring active KUI membership, or `private` requiring an accepted invitation via `sp_invite_user_to_event` and `sp_respond_to_event_invitation`).
   - Enforces registration opening/closing timestamps.
   - Marks the student `'registered'` if seats are available, or `'waitlisted'` if `capacity` is reached.
3. **Cancel & Auto-Promote (`sp_cancel_event_registration`):**
   - When a `'registered'` student cancels on a full event, the procedure automatically promotes the earliest `'waitlisted'` student to `'registered'` and sends them an in-app/outbox notification.

```mermaid
flowchart TD
    A["Student Calls sp_register_for_event"] --> B{"Seats Available?"}
    B -->|"Yes (registered < capacity)"| C["Status: 'registered'"]
    B -->|"No (Event Full)"| D["Status: 'waitlisted'"]
    C --> E["Registered Student Cancels\nsp_cancel_event_registration"]
    E --> F["Oldest Waitlisted Student\nPromoted to 'registered' + Notified"]
```

---

### Flow 8: Paid KUI Membership & Verified Payment Webhooks
> **Core Rule:** KUI Membership is a dated subscription record in `memberships`, separate from RBAC roles. Membership is **never** activated by a browser redirect—only after Laravel verifies the payment provider's cryptographic webhook signature.

```mermaid
sequenceDiagram
    participant S as Student (React)
    participant API as Laravel API
    participant Pay as Payment Provider
    participant DB as MySQL 8.4

    S->>API: POST /api/v1/membership/checkout (plan_id + Idempotency-Key)
    API->>DB: CALL sp_create_membership_checkout(user, plan, provider, key)
    DB-->>API: Pending membership_id + payment_transaction_id
    API->>Pay: Initialize Checkout Session
    Pay-->>API: provider_reference + checkout_reference
    API->>DB: CALL sp_record_provider_checkout(...)
    Pay->>API: POST /api/v1/webhooks/payments/{provider} (Signed Webhook)
    API->>API: Verify Webhook Signature
    alt Payment Succeeded
        API->>DB: CALL sp_process_verified_payment(...)
        DB->>DB: Validate event idempotency, amount & currency -> Activate Membership
    else Payment Failed
        API->>DB: CALL sp_record_verified_payment_failure(...)
        DB->>DB: Mark payment 'failed' & membership 'cancelled'
    else Payment Reversed / Refunded
        API->>DB: CALL sp_reverse_verified_payment(...)
        DB->>DB: Mark payment 'reversed' & membership 'revoked'
    end
```

---

### Flow 9: Content Reporting, Moderation, Appeals & Audit Log
1. **Report (`sp_submit_content_report`):** Students flag content for copyright, spam, unsafe files, or inaccuracies.
2. **Moderate (`sp_moderate_content`):** Moderators `approve`, `restrict`, `remove`, `restore`, `reject`, `hide`, or `unhide` content.
3. **Appeal (`sp_open_moderation_appeal` -> `sp_decide_moderation_appeal`):** Content owners can appeal once per report. If `'overturned'`, the database checks that attachments are clean and restores the content to its prior status.
4. **Immutable Audit Trail (`audit_logs`):** Triggers automatically record sensitive changes across users, roles, content, groups, events, memberships, payments, and moderation. Two triggers (`bu_audit_logs_immutable` and `bd_audit_logs_immutable`) block any `UPDATE` or `DELETE` on `audit_logs`, and `bd_users_soft_delete_only` blocks physical deletion of `users`.

---

## 4. Domain Table Reference (All 71 Tables)

| Domain | Tables |
| :--- | :--- |
| **0. Versioning (1)** | `schema_versions` |
| **1. Identity & RBAC (17)** | `departments`, `users`, `email_domain_policies`, `user_profiles`, `user_preferences`, `auth_tokens`, `user_sessions`, `mfa_factors`, `mfa_recovery_codes`, `roles`, `permissions`, `role_permissions`, `user_roles`, `user_permission_overrides`, `user_status_history`, `site_settings`, `feature_flags` |
| **2. Learning & Projects (15)** | `content_items`, `tags`, `content_tags`, `content_attachments`, `resource_categories`, `academic_terms`, `course_units`, `academic_resources`, `academic_resource_versions`, `technologies`, `projects`, `project_technologies`, `project_media`, `project_comments`, `project_ratings` |
| **3. Community & Groups (18)** | `skills`, `project_ideas`, `idea_required_skills`, `idea_technologies`, `collaboration_requests`, `idea_invitations`, `idea_collaborators`, `question_categories`, `questions`, `answers`, `discussion_comments`, `coding_groups`, `group_required_skills`, `group_technologies`, `group_join_requests`, `group_members`, `discussion_threads`, `discussion_posts` |
| **4. Events & Payments (10)** | `events`, `event_registrations`, `event_invitations`, `event_change_logs`, `announcements`, `membership_plans`, `memberships`, `payment_transactions`, `payment_provider_events`, `payment_refunds` |
| **5. Notifications & Audit (10)** | `notifications`, `notification_preferences`, `notification_deliveries`, `content_reports`, `moderation_actions`, `moderation_appeals`, `audit_logs`, `outbox_events`, `api_idempotency_keys`, `security_events` |

---

## 5. Laravel API & React Integration Rules

1. **Read Path (`v_*` Views):** Query the 37 `SQL SECURITY INVOKER` views (`v_public_academic_resources`, `v_public_projects`, `v_open_project_ideas`, `v_published_questions`, `v_discoverable_coding_groups`, `v_upcoming_events`, `v_unread_notifications`, etc.) and return paginated Laravel API Resources. Keep `v_user_auth_lookup` restricted to the login service and never serialize `password_hash`.
2. **Write Path (`sp_*` Procedures):** Call stored procedures with positional parameter bindings (`CALL sp_name(?, ?, ?)`). Do **not** wrap procedures that manage their own `START TRANSACTION`/`COMMIT` inside an outer `DB::transaction()`.
3. **Session Context Cleanup:** For direct table writes outside stored procedures, set `@kui_actor_user_id`, `@kui_request_id`, and `@kui_client_ip = INET6_ATON(?)` on the connection, and **always reset them to `NULL` in a `finally` block** so context never leaks across pooled connections.
4. **Least-Privilege MySQL User:** The Laravel API database user must only have `SELECT, INSERT, UPDATE, DELETE` on `kui_club.*` and `EXECUTE` on the 37 application procedures (excluding `sp_bootstrap_first_super_admin`). Never grant `CREATE`, `ALTER`, `DROP`, `TRIGGER`, `EVENT`, or `GRANT OPTION` to the web application.

---

## 6. SQL Revisions & Fixes Applied

The installer on the [database branch](https://github.com/Kelly254-shazey/kui-club/blob/database/KUI_Club_MySQL_Production.sql) was imported successfully in an isolated MySQL 8.4.13 environment. Other MySQL and MariaDB versions were not tested in that run.

1. **Fixed Missing Full-Text Index Column (Error 1072) in `project_comments`:** Updated `FULLTEXT KEY ft_project_comments_body (comment_body)` to `(body)` to match the table's `body` column.
2. **Fixed Unescaped Apostrophe Syntax Error (Error 1064) in `sp_review_group_join_request`:** Escaped `'Only this group''s leader...'` so the procedure compiles cleanly.
3. **Fixed `CHECK` Constraint + `FOREIGN KEY` Referential Action Conflicts (MySQL 8.0.16+ / 8.4 Error 3823):** In MySQL 8.x, columns referenced in a `CHECK` constraint cannot use `ON DELETE SET NULL` or `ON DELETE CASCADE` in a foreign key. Updated `fk_user_roles_revoked_by`, `fk_resource_versions_attachment`, `fk_discussion_comments_question`, `fk_discussion_comments_answer`, `fk_discussion_threads_group`, and `fk_discussion_threads_project` to `ON DELETE RESTRICT`.
4. **Fixed Universal Collation Compatibility (XAMPP / MariaDB Error 1273):** Replaced the MySQL-8-only `utf8mb4_0900_ai_ci` collation with `utf8mb4_unicode_ci` so the script runs cleanly in MySQL Workbench (MySQL 8.x), XAMPP, and MariaDB 10.4+.
5. **Fixed InnoDB Full-Text Rebuild Ordering on `questions` (MariaDB / XAMPP Compatibility):** Moved `ADD FULLTEXT KEY ft_questions (question_title, question_body)` into the `ALTER TABLE questions` statement alongside `fk_questions_accepted_answer` so MariaDB does not rebuild an existing InnoDB FTS tablespace during schema creation.
6. **Fixed `ROW_COUNT()` Reset Bug in `sp_expire_memberships`:** Captured `SET v_expired_count = ROW_COUNT();` immediately after `UPDATE memberships` before resetting `@kui_actor_user_id = NULL`, so the procedure accurately returns the number of expired memberships.
7. **Fixed Session Variable Leak in `sp_mark_notification_read`:** Captured `ROW_COUNT()` into `v_rows_updated` and reset `SET @kui_actor_user_id = NULL;` before returning.
8. **Improved Procedure Validation & View Consistency:** Moved the empty-reason check before DML in `sp_grant_manual_membership`, added a null check on `v_student_role_id` in `sp_approve_student_registration`, guarded `RELEASE_LOCK` in `sp_bootstrap_first_super_admin`, removed unused local variables, and standardized `SUM(CASE WHEN ...)` in `v_user_content_summary`.

---

## 7. Quick Installation (MySQL Workbench, XAMPP & MariaDB)

Download the installer from the [database branch](https://github.com/Kelly254-shazey/kui-club/blob/database/KUI_Club_MySQL_Production.sql), or check out that branch before using the commands below.

### Option A: XAMPP / MariaDB / MySQL Command Line (Recommended)
```bash
# Standard MySQL / MariaDB CLI
mysql -u root -p < KUI_Club_MySQL_Production.sql

# XAMPP on Windows (Command Prompt / PowerShell)
"C:\xampp\mysql\bin\mysql.exe" -u root < "KUI_Club_MySQL_Production.sql"
```

### Option B: MySQL Workbench
1. Open **MySQL Workbench** and connect to your server.
2. Go to **Server -> Data Import**.
3. Select **Import from Self-Contained File** and browse to `KUI_Club_MySQL_Production.sql`.
4. Click **Start Import** (the script automatically creates and selects `kui_club`).

### Option C: XAMPP phpMyAdmin
1. Open `http://localhost/phpmyadmin`.
2. Click the **Import** tab at the top, choose `KUI_Club_MySQL_Production.sql`, and click **Import** (if `KUI_Club_MySQL_Production.sql` exceeds phpMyAdmin's upload limit or timeout, use the XAMPP CLI command in Option A which finishes in ~3 seconds).