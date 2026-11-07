# KUI Club Platform — Complete System Flow Guide

This guide explains how every feature of the KUI Club platform works from start to finish in plain, natural language. Every workflow follows the same three-layer pattern:

1. **React Frontend (Browser):** Collects user input and displays results.
2. **Laravel REST API (Backend):** Authenticates the user, validates input, and calls the database.
3. **MySQL 8.4 Database:** Enforces business rules inside transactions using stored procedures (`sp_*`), triggers, and views (`v_*`), and writes background job intents to `outbox_events`.

---

## Flow 1: Student Onboarding, Login & Role Management

### How It Works
Only eligible university students can register. Instead of hardcoding an email domain, the database checks the `email_domain_policies` table.

```mermaid
sequenceDiagram
    participant S as Student (React)
    participant API as Laravel API
    participant DB as MySQL 8.4
    participant W as Queue Worker / Email

    S->>API: POST /api/v1/auth/register (email, reg_no, password)
    API->>API: Hash password & generate verification token hash
    API->>DB: CALL sp_register_student(...)
    DB->>DB: Check email_domain_policies & create pending user
    DB-->>API: Return user_id & manual_approval_required
    API->>W: Queue verification email
    S->>API: POST /api/v1/auth/email/verify (token)
    API->>DB: CALL sp_verify_student_email(token_hash)
    alt Auto-Approval Policy
        DB->>DB: Set status = 'active' & assign 'student' role
    else Manual Approval Required
        DB->>DB: Set status = 'pending_approval'
        Note over API,DB: Admin later calls sp_approve_student_registration
    end
```

### Key Rules to Remember
- **Never send plaintext passwords or raw tokens to MySQL:** Laravel hashes passwords (Argon2id/bcrypt) and tokens (SHA-256) before calling `sp_register_student`, `sp_verify_student_email`, or `sp_reset_password_with_token`.
- **First Super Admin Bootstrap:** After the first administrator verifies their email, a DBA runs `CALL sp_bootstrap_first_super_admin(user_id)` **once** from a DBA console. This procedure is locked permanently once a super admin exists and is never granted to the web application.
- **Role Changes (`sp_assign_user_role` / `sp_revoke_user_role`):** Ordinary roles require `rbac.assign`. Admin and Super Admin roles require `rbac.assign_privileged`. The database blocks anyone from revoking or suspending the **last active Super Administrator**.

---

## Flow 2: Academic Resources & Safe File Uploads

### How It Works
All user-created content shares a parent record in `content_items` and a specific child record (such as `academic_resources` or `projects`) with the same `content_id`. Uploaded files are never stored inside MySQL or served directly from a public folder; they go through quarantine and malware scanning first.

```mermaid
flowchart TD
    A["1. Student Creates Resource Draft\nLaravel inserts content_items ('draft')\n+ academic_resources in one transaction"] --> B["2. File Uploaded to Quarantine Bucket\ncontent_attachments row created:\nscan_status = 'pending', storage_status = 'uploading'"]
    B --> C["3. Background Scanner Worker\nVerifies MIME type, SHA-256 checksum & scans for malware"]
    C -->|"Clean"| D["4. Update content_attachments:\nscan_status = 'clean', storage_status = 'available'"]
    C -->|"Infected / Invalid"| X["Quarantined / Failed\n(Cannot be published)"]
    D --> E["5. Student Submits for Publication\nCALL sp_request_content_publication(content_id, user_id)"]
    E -->|"Has resources.publish_trusted"| F["Immediately Published\n(lifecycle_status = 'published')"]
    E -->|"Standard Student"| G["Queued for Review\n(lifecycle_status = 'pending_review')"]
    G --> H["6. Moderator Reviews\nCALL sp_moderate_content(content_id, report_id, mod_id, 'approve', notes)"]
    H --> F
```

---

## Flow 3: Project Showcase, Comments & Ratings

### How It Works
1. **Create Showcase Project:** Laravel inserts a `content_items` row (`content_type = 'project'`) and a `projects` row, optionally linking technologies in `project_technologies` and screenshots in `project_media`.
2. **Publish (`sp_request_content_publication`):** Once all project media attachments have `scan_status = 'clean'` and `storage_status = 'available'`, calling `sp_request_content_publication` publishes the project.
3. **Rate Project (`sp_rate_project`):**
   - Any active student with `projects.rate` permission can rate a published public project from `1` to `5`.
   - Project owners **cannot** rate their own project (blocked by `sp_rate_project`).
   - Each student can only have one active rating per project; re-rating updates their existing score and feedback.
   - `v_project_rating_summary` and `v_public_projects` automatically calculate the average score and total ratings.

---

## Flow 4: Project Ideas & Team Collaboration

### How It Works
Students can post project ideas (`project_ideas`) and recruit teammates in two ways:

1. **Incoming Collaboration Request (`sp_request_idea_collaboration` -> `sp_review_idea_collaboration`):**
   - A student spots an open idea in `v_open_project_ideas` and calls `sp_request_idea_collaboration`.
   - The idea owner receives a notification and calls `sp_review_idea_collaboration` with `'accept'` or `'reject'`.
   - When accepted, the requester is added to `idea_collaborators` and the idea's status automatically moves from `'open'` to `'in_progress'`.
2. **Owner-Initiated Invitation (`idea_invitations` -> `sp_respond_to_idea_invitation`):**
   - The idea owner invites a specific student.
   - The invited student calls `sp_respond_to_idea_invitation` with `'accept'` or `'decline'`.

---

## Flow 5: Coding Groups & Automatic Capacity Management

### How It Works
Students form coding groups and hackathon teams (`coding_groups`) with a strict `team_size_limit`.

```mermaid
flowchart LR
    A["sp_create_coding_group\nCreates group ('recruiting')\n+ adds creator as 'leader'"] --> B["sp_request_group_join\nChecks visibility, membership\n& open capacity"]
    B --> C["sp_review_group_join_request\nLeader accepts or rejects"]
    C -->|"Accepted & seats full"| D["Status automatically becomes 'full'"]
    C -->|"Accepted & seats remain"| E["Status stays 'recruiting'"]
    D --> F["Member leaves via sp_leave_group"]
    F -->|"Seat opens up"| E
```

- **Leadership Safety:** A group leader cannot abandon their group using `sp_leave_group`. They must first transfer leadership to another active member using `sp_transfer_group_leadership`.

---

## Flow 6: Club Events, Capacity Locks & Waitlist Promotion

### How It Works
Club administrators create workshops, hackathons, and coding nights in `events`.

1. **Publish (`sp_publish_event`):** Makes a draft event live and records an audit/outbox event.
2. **Register (`sp_register_for_event`):**
   - Locks the event row (`FOR UPDATE`) so two students clicking "Register" at the exact same millisecond cannot exceed `capacity`.
   - Checks visibility (`public`, `members` requiring active KUI membership, or `private` requiring an accepted invitation via `sp_invite_user_to_event` and `sp_respond_to_event_invitation`).
   - Enforces `registration_opens_at`, `registration_closes_at`, and `starts_at` windows.
   - Places the student in `'registered'` status if seats remain, or `'waitlisted'` if full.
3. **Cancel & Promote (`sp_cancel_event_registration`):**
   - Cancels the student's registration.
   - If the student held a confirmed `'registered'` seat on a capacity-limited event, the database immediately selects the first `'waitlisted'` student (`ORDER BY registered_at, event_registration_id LIMIT 1`), upgrades them to `'registered'`, and sends them a notification.

---

## Flow 7: Paid KUI Membership & Verified Webhooks

### How It Works
KUI Club supports optional paid memberships (`membership_plans` and `memberships`) gated by the `premium_membership` feature flag.

```mermaid
sequenceDiagram
    participant S as Student (React)
    participant API as Laravel API
    participant Pay as Payment Gateway
    participant DB as MySQL 8.4

    S->>API: POST /api/v1/membership/checkout (plan_id + Idempotency-Key)
    API->>DB: CALL sp_create_membership_checkout(user_id, plan_id, provider, key)
    DB-->>API: Return payment_transaction_id & membership_id ('pending')
    API->>Pay: Create Checkout Session (server-to-server)
    Pay-->>API: Return provider_reference & checkout_url
    API->>DB: CALL sp_record_provider_checkout(payment_id, user_id, provider_ref, checkout_ref)
    API-->>S: Redirect student to Payment Gateway
    Pay->>API: POST /api/v1/webhooks/payments/{provider} (Signed Webhook)
    API->>API: Verify cryptographic webhook signature
    alt Payment Succeeded
        API->>DB: CALL sp_process_verified_payment(...)
        DB->>DB: Verify amount/currency/idempotency -> Activate membership
    else Payment Failed
        API->>DB: CALL sp_record_verified_payment_failure(...)
        DB->>DB: Mark payment 'failed' & membership 'cancelled'
    else Payment Reversed / Chargeback
        API->>DB: CALL sp_reverse_verified_payment(...)
        DB->>DB: Mark payment 'reversed' & membership 'revoked'
    end
```

---

## Flow 8: Content Moderation, Appeals & Audit Trail

### How It Works
1. **Report Content (`sp_submit_content_report`):** Any student (except the content owner) can report published content for copyright, spam, misinformation, unsafe files, or inaccuracies.
2. **Moderate (`sp_moderate_content`):** A Moderator calls `sp_moderate_content` with an action (`approve`, `restrict`, `remove`, `restore`, `reject`, `hide`, `unhide`). The database updates `content_items.lifecycle_status`, logs the decision in `moderation_actions`, resolves the report in `content_reports`, and writes an immutable entry to `audit_logs`.
3. **Appeal (`sp_open_moderation_appeal` -> `sp_decide_moderation_appeal`):**
   - The content owner can submit one open appeal per resolved/dismissed report via `sp_open_moderation_appeal`.
   - A Moderator/Admin reviews the appeal via `sp_decide_moderation_appeal` (`'upheld'` or `'overturned'`). If overturned, the database verifies all attachments are clean and restores the content to its previous status.
