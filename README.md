# KUI Club Platform — MySQL 8.4 Production Database

Welcome to the official database repository for the **KUI Club Website Platform**. This repository contains the complete, error-free **MySQL 8.4 LTS** database installer, modular SQL source files, automated verification scripts, and plain-English engineering documentation.

---

## 1. What This Database Does (In Plain English)

The KUI Club platform serves university students (starting with Computing and Informatics) as a central hub for learning, building projects together, and participating in club activities. The database is organized into **five simple areas**:

1. **Identity & Access (`01_identity_access.sql`)** — Handles student sign-ups using approved university email domains, email verification, user profiles, and Role-Based Access Control (Student, Group Leader, Trusted Contributor, Moderator, Admin, Super Admin).
2. **Learning Resources & Project Showcase (`02_content_learning_projects.sql`)** — Stores lecture notes, past papers, tutorials, and student projects, along with file scan states, versions, comments, and 1–5 star ratings.
3. **Collaboration, Q&A & Coding Groups (`03_collaboration_community.sql`)** — Lets students pitch project ideas, request or invite collaborators, ask and answer course/programming questions, form coding groups (with automatic team-size limits), and post in discussion forums.
4. **Events, Announcements & Paid Memberships (`04_events_membership_payments.sql`)** — Manages club events (hackathons, workshops, coding nights) with automatic capacity and waitlist promotion, club announcements, and optional paid KUI memberships backed by verified payment webhooks.
5. **Notifications, Moderation & Audit Trail (`05_notifications_moderation_audit.sql`)** — Powers in-app/email/SMS notifications, a transactional outbox for background workers, content reporting and appeals, and a tamper-proof (append-only) audit log.

---

## 2. How the Whole System Flows Together

The platform uses **two separate applications** that talk to one private MySQL database through a strict security boundary:

- **React Frontend (SPA):** Runs in the student's browser. It displays pages and forms and sends JSON requests to the Laravel API. **It never connects to MySQL directly.**
- **Laravel REST API & Queue Workers:** Validates requests, checks permissions, queries database read views (`v_*`), and calls database stored procedures (`sp_*`) for important state changes.
- **MySQL 8.4 Database:** Enforces data rules, foreign keys, `CHECK` constraints, triggers, audit logs, and atomic transactions.

```mermaid
flowchart TD
    subgraph Browser["1. Student Browser"]
        React["React Frontend (SPA)"]
    end

    subgraph Backend["2. Application Backend"]
        Laravel["Laravel REST API (/api/v1)"]
        Worker["Laravel Queue Workers"]
    end

    subgraph Database["3. Private Network Database"]
        MySQL[("MySQL 8.4 LTS\n71 Tables | 37 Views\n38 Procedures | 59 Triggers")]
        Outbox[("outbox_events &\nnotifications")]
    end

    subgraph External["4. External Services"]
        Pay["Payment Provider\n(Signed Webhooks)"]
        Store["Private Object Storage\n& Malware Scanner"]
        Mail["Email / SMS Provider"]
    end

    React <-->|"HTTPS JSON + Sanctum Cookie"| Laravel
    Laravel -->|"Read Queries (v_* Views)\n& Safe Writes (sp_* Procedures)"| MySQL
    MySQL -->|"Triggers & Procedures Write"| Outbox
    Outbox -->|"Polled with SKIP LOCKED"| Worker
    Worker -->|"Send Emails / SMS"| Mail
    Worker -->|"Quarantine & Scan Files"| Store
    Pay -->|"Verified Webhook Callback"| Laravel
```

---

## 3. Core Database Workflows (Step-by-Step)

Every major action on the platform follows a predictable, safe flow through stored procedures (`sp_*`) so data can never be left in a broken or half-finished state.

### 3.1 Student Registration & Approval Flow
1. **Sign Up (`sp_register_student`):** A student submits their university email, registration number, and password. Laravel hashes the password and verification token and calls `sp_register_student`. The database checks `email_domain_policies` to confirm the email domain is allowed and creates the user in `pending_verification` status.
2. **Verify Email (`sp_verify_student_email`):** The student clicks the verification link in their email. Laravel hashes the token and calls `sp_verify_student_email`.
   - If the email domain does **not** require manual approval, the account immediately becomes `active` and receives the `student` role.
   - If manual approval **is** required, the account moves to `pending_approval`.
3. **Admin Approval (`sp_approve_student_registration`):** An admin reviews the pending student and calls `sp_approve_student_registration`, activating the account and granting the `student` role.

```mermaid
flowchart LR
    A["Student Submits Sign-Up"] --> B["sp_register_student\n(Status: pending_verification)"]
    B --> C["Student Clicks Email Link\nsp_verify_student_email"]
    C -->|"Auto-Approve Policy"| D["Account Active\n+ 'student' Role Assigned"]
    C -->|"Manual Approval Policy"| E["Status: pending_approval"]
    E --> F["Admin Runs\nsp_approve_student_registration"]
    F --> D
```

---

### 3.2 Uploading & Publishing Academic Resources
1. **Create Draft:** Laravel creates a parent row in `content_items` (`status = 'draft'`) and a matching row in `academic_resources` inside one transaction.
2. **Quarantine & Scan File:** The file is uploaded to private storage with `scan_status = 'pending'`. A background worker checks the file for malware and marks `scan_status = 'clean'` and `storage_status = 'available'` in `content_attachments`.
3. **Request Publication (`sp_request_content_publication`):**
   - First, the procedure blocks publication if any attached file has not passed security scanning.
   - If the uploader is a **Trusted Contributor** (or Admin), the resource is published immediately (`status = 'published'`).
   - Otherwise, it moves to `pending_review` for a Moderator to approve via `sp_moderate_content`.

```mermaid
flowchart LR
    A["Create Draft\n(content_items + academic_resources)"] --> B["Upload File to Quarantine\nScan -> Clean & Available"]
    B --> C["Call sp_request_content_publication"]
    C -->|"Trusted Contributor / Admin"| D["Published Immediately"]
    C -->|"Regular Student"| E["Status: pending_review"]
    E --> F["Moderator Runs\nsp_moderate_content('approve')"]
    F --> D
```

---

### 3.3 Coding Groups & Team Capacity Flow
1. **Create Group (`sp_create_coding_group`):** A student creates a group with a maximum team size (`team_size_limit`) and is automatically added as the active `leader`.
2. **Request to Join (`sp_request_group_join`):** Another student requests to join. The database verifies the group is `recruiting`, checks membership eligibility, and notifies the group leader.
3. **Review Request (`sp_review_group_join_request`):** The group leader accepts or rejects the request. When the last open seat is filled, both the procedure and the `ai_group_members_capacity` trigger automatically switch the group status from `recruiting` to `full`.
4. **Leave or Transfer Leadership (`sp_leave_group` / `sp_transfer_group_leadership`):** Members can leave at any time (which automatically re-opens the group to `recruiting` if a spot frees up). A leader must transfer leadership to another active member before leaving so a group is never left leaderless.

---

### 3.4 Event Registration & Automatic Waitlist Flow
1. **Publish Event (`sp_publish_event`):** An event manager publishes a draft event.
2. **Register (`sp_register_for_event`):** The procedure locks the event row so concurrent requests cannot overbook seats:
   - If seats are available (`registered < capacity`), the student is marked `registered`.
   - If the event is full, the student is automatically placed on the waitlist (`waitlisted`).
3. **Cancel & Auto-Promote (`sp_cancel_event_registration`):** If a registered student cancels, the database automatically finds the earliest `waitlisted` student, promotes them to `registered`, and queues a notification alerting them that they got a spot.

```mermaid
flowchart TD
    A["Student Calls sp_register_for_event"] --> B{"Seats Available?"}
    B -->|"Yes"| C["Status: registered"]
    B -->|"No (At Capacity)"| D["Status: waitlisted"]
    C --> E["Registered Student Cancels\nsp_cancel_event_registration"]
    E --> F["Oldest Waitlisted Student\nAuto-Promoted to 'registered'\n+ Notification Sent"]
```

---

### 3.5 Paid KUI Membership & Verified Payment Flow
> **Important Rule:** KUI Membership is a dated subscription record in `memberships`, separate from RBAC roles. Membership is **never** activated from a browser redirect—only from a signature-verified payment webhook.

1. **Start Checkout (`sp_create_membership_checkout`):** Creates a `pending` membership and an `initiated` payment transaction protected by an `idempotency_key`.
2. **Attach Provider Reference (`sp_record_provider_checkout`):** After Laravel initializes checkout with the payment gateway, it saves the provider reference and moves the payment to `pending`.
3. **Process Webhook (`sp_process_verified_payment`):** When the payment provider sends a signed webhook, Laravel verifies the cryptographic signature and calls `sp_process_verified_payment`. The database verifies the event ID is not a duplicate, checks that the exact amount and currency match the plan, marks the payment `succeeded`, activates the membership for `duration_days`, and queues a high-priority confirmation notification.
   - Failed payments call `sp_record_verified_payment_failure`.
   - Chargebacks/reversals call `sp_reverse_verified_payment`, which revokes the membership.

---

## 4. SQL Errors Fixed in This Revision

The production SQL script (`KUI_Club_MySQL_Production.sql`) and modular files (`sql/*.sql`) have been thoroughly audited and revised to eliminate all syntax, DDL, and runtime logic errors:

| # | Location | Original Issue | Fix Applied |
| :--- | :--- | :--- | :--- |
| **1** | `project_comments` (`02_content_learning_projects.sql`) | **MySQL Error 1072 (Missing Key Column):** `FULLTEXT KEY ft_project_comments_body (comment_body)` referenced `comment_body`, but the table's column is named `body`. | Updated full-text index definition to `FULLTEXT KEY ft_project_comments_body (body)`. |
| **2** | `sp_review_group_join_request` (`08_business_logic.sql`) | **MySQL Error 1064 (Syntax Error):** Unescaped apostrophe in `'Only this group's leader...'` broke string parsing across the procedure block. | Escaped the single quote as `'Only this group''s leader...'`. |
| **3** | `user_roles`, `academic_resource_versions`, `discussion_comments`, `discussion_threads` | **MySQL Error 3823 (`ER_CHECK_CONSTRAINT_CLAUSE_USING_FK_REFER_ACTION_COLUMN`):** MySQL 8.0.16+ and 8.4 forbid columns used inside a `CHECK` constraint from also having a `FOREIGN KEY` with `ON DELETE SET NULL` or `ON DELETE CASCADE` (`revoked_by`, `attachment_id`, `question_id`, `answer_id`, `group_id`, `project_id`). | Changed those 6 foreign keys to `ON DELETE RESTRICT`, preserving all `CHECK` constraints and matching the platform's soft-delete retention model. |
| **4** | `sp_expire_memberships` (`08_business_logic.sql`) | **Row Count Bug:** `SET @kui_actor_user_id = NULL;` was executed *before* `SELECT ROW_COUNT() AS memberships_expired;`, causing `ROW_COUNT()` to always return `0`. | Captured `SET v_expired_count = ROW_COUNT();` immediately after `UPDATE memberships` before resetting the session variable. |
| **5** | `sp_mark_notification_read` (`08_business_logic.sql`) | **Session Variable Leak:** Set `@kui_actor_user_id = p_user_id` without clearing it to `NULL` before returning, risking actor context leakage on pooled connections. | Captured `ROW_COUNT()` into `v_rows_updated` and reset `SET @kui_actor_user_id = NULL;` prior to returning. |
| **6** | `sp_grant_manual_membership`, `sp_approve_student_registration`, `sp_bootstrap_first_super_admin`, `v_user_content_summary` | **Validation & Hygiene:** Reason validation in `sp_grant_manual_membership` ran after DML; `sp_approve_student_registration` lacked a null check on `v_student_role_id`; `v_user_content_summary` used implicit boolean sums; unused local variables existed in two procedures. | Moved validation before DML, added seed check, guarded `RELEASE_LOCK` in bootstrap handler, standardized `SUM(CASE WHEN ...)` in `v_user_content_summary`, and removed unused local variables. |

---

## 5. Repository Structure

```text
.
├── KUI_Club_MySQL_Production.sql          # Complete single-file MySQL 8.4 production installer
├── README.md                              # Project overview, visual flows, and quick start
├── sql/                                   # Modular SQL source files
│   ├── 00_database.sql                    # Schema creation, UTF-8/UTC settings, schema_versions
│   ├── 01_identity_access.sql             # Users, departments, email policies, sessions, MFA, RBAC
│   ├── 02_content_learning_projects.sql   # Content parent, academic resources, projects, ratings
│   ├── 03_collaboration_community.sql     # Project ideas, Q&A, coding groups, discussion forums
│   ├── 04_events_membership_payments.sql  # Events, registrations, announcements, memberships, payments
│   ├── 05_notifications_moderation_audit.sql # Notifications, reports, appeals, audit log, outbox
│   ├── 06_views.sql                       # 37 SQL SECURITY INVOKER read views
│   ├── 07_triggers.sql                    # 59 normalization, guard, capacity, and audit triggers
│   ├── 08_business_logic.sql              # Core workflow stored procedures
│   ├── 08b_extended_workflows.sql         # Extended checkout, group, Q&A, event, and moderation routines
│   ├── 08c_security_workflows.sql         # Password reset, account status, super-admin bootstrap, failure routines
│   ├── 09_reference_seed.sql              # Official roles, 31 permissions, categories, settings, flags
│   ├── 10_scheduled_events.sql            # 3 scheduled maintenance events (disabled by default)
│   └── 11_runtime_grants_template.sql     # Least-privilege grants template for the Laravel API account
├── tests/
│   ├── static_validate.py                 # Automated static validator for DDL, FKs, CHECKs, triggers & routines
│   └── verify_installation.sql            # Post-import SQL check for object counts and seed data
└── docs/
    ├── SYSTEM_FLOW_GUIDE.md               # Step-by-step plain-English guide to every platform workflow
    ├── DATA_DICTIONARY.md                 # Complete reference of all 71 tables, 37 views & 38 procedures
    ├── BACKEND_FRONTEND_INTEGRATION.md    # Laravel REST API + React SPA integration contract
    └── SECURITY_AND_PRODUCTION_RUNBOOK.md # Production baseline, privilege rules & deployment checklist
```

---

## 6. Quick Start & Verification

### Step 1: Run the Static Validator (No Database Required)
Verify that all 71 tables, 37 views, 59 triggers, 38 stored procedures, 3 events, and 12 full-text indexes pass static validation:

```bash
python tests/static_validate.py
```

### Step 2: Install on MySQL 8.4 LTS
Using a persistent deployment/DBA account on a clean MySQL 8.4 instance:

```bash
mysql -u <deployment_user> -p < KUI_Club_MySQL_Production.sql
```

### Step 3: Verify the Installation
Run the verification script to confirm all object counts and seed records return `PASS`:

```bash
mysql -u <deployment_user> -p < tests/verify_installation.sql
```

### Step 4: Configure Least-Privilege API Access
Edit the placeholders in `sql/11_runtime_grants_template.sql` and run it as your DBA to provision the `kui_api_runtime` account for your Laravel backend.
