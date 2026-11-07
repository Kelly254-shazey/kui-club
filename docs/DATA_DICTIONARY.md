# KUI Club Platform — Database Data Dictionary & Object Catalogue

This document provides a clear, plain-English reference for every table, view, stored procedure, trigger, and scheduled event in the KUI Club MySQL 8.4 database.

---

## 1. Database Object Summary

| Object Type | Count | Description |
| :--- | :--- | :--- |
| **Base Tables** | **71** | InnoDB transactional tables using `utf8mb4_0900_ai_ci` and UTC `DATETIME(6)` timestamps. |
| **Read Views** | **37** | `SQL SECURITY INVOKER` read projections for fast, clean API queries. |
| **Triggers** | **59** | Automatic input normalization, subtype validation, state guards, capacity updates, and audit logging. |
| **Stored Procedures** | **38** | Atomic, permission-checked workflows for every critical business state change. |
| **Scheduled Events** | **3** | Optional background maintenance jobs (created `DISABLE` by default). |
| **Full-Text Indexes** | **12** | Natural-language search indexes across resources, projects, ideas, Q&A, groups, events, and announcements. |

---

## 2. Table Catalogue (71 Tables)

### 2.0 Schema Versioning (`00_database.sql` — 1 Table)
| Table | Purpose |
| :--- | :--- |
| `schema_versions` | Tracks installed database baseline versions and SHA-256 checksums. |

### 2.1 Identity, Organization & Access (`01_identity_access.sql` — 17 Tables)
| Table | Purpose |
| :--- | :--- |
| `departments` | University academic departments (`CIS` — Computing and Informatics is seeded by default). |
| `users` | Core student and staff accounts, password hashes, email verification timestamps, and lifecycle statuses. |
| `email_domain_policies` | Approved university email domains (global or department-specific) and whether they require registration numbers or manual admin approval. |
| `user_profiles` | Public student bio, avatar storage key, GitHub, LinkedIn, portfolio links, and JSON interests. |
| `user_preferences` | Language locale, display timezone (`Africa/Nairobi` default), and notification digest settings. |
| `auth_tokens` | One-time, expiring SHA-256 token hashes for email verification, password reset, and account recovery. |
| `user_sessions` | Active login/refresh sessions with device metadata and revocation tracking. |
| `mfa_factors` | Multi-factor authentication factor metadata (references external KMS/secret manager; never stores raw TOTP secrets). |
| `mfa_recovery_codes` | Hashed one-time backup recovery codes for MFA. |
| `roles` | System RBAC roles (`super_admin`, `admin`, `moderator`, `trusted_contributor`, `group_leader`, `student`). |
| `permissions` | Catalogue of 31 atomic platform permissions. |
| `role_permissions` | Maps which permissions belong to each role. |
| `user_roles` | Assigns roles to users with optional expiry dates and revocation audit fields. |
| `user_permission_overrides` | Grants or denies specific permissions to an individual user with a reason and optional expiry. |
| `user_status_history` | Historical log of every account status transition (`pending_verification`, `active`, `suspended`, etc.). |
| `site_settings` | Public and internal JSON configuration settings for the platform. |
| `feature_flags` | Controls feature rollouts (`event_registration`, `sms_notifications`, `premium_membership`). |

### 2.2 Content, Learning Resources & Project Showcase (`02_content_learning_projects.sql` — 15 Tables)
| Table | Purpose |
| :--- | :--- |
| `content_items` | Shared parent table for all user-generated content (owner, content type, publication status, visibility, timestamps). |
| `tags` | Reusable topic tags and URL slugs. |
| `content_tags` | Links tags to any content item. |
| `content_attachments` | Metadata for uploaded files in private storage (object key, MIME type, size, SHA-256 checksum, malware scan status). |
| `resource_categories` | Categories for academic materials (Lecture Notes, Past Papers, Journals, Tutorials, Practicals, etc.). |
| `academic_terms` | University academic years and semesters/trimesters. |
| `course_units` | University course codes and unit titles linked to departments. |
| `academic_resources` | Subtype table for learning materials (linked to category, course unit, academic term, and sharing policy). |
| `academic_resource_versions` | Version history for academic resources, pointing to a scanned attachment or external URL. |
| `technologies` | Catalogue of programming languages, frameworks, and tools. |
| `projects` | Subtype table for student project showcases (descriptions, source code link, demo URL, collaboration flags). |
| `project_technologies` | Links projects to the technologies they use. |
| `project_media` | Links screenshot/demo attachments to a project in display order. |
| `project_comments` | Threaded comments and replies on student projects. |
| `project_ratings` | 1–5 star ratings and written feedback on published projects (one active rating per student per project). |

### 2.3 Ideas, Collaboration, Q&A, Coding Groups & Forums (`03_collaboration_community.sql` — 18 Tables)
| Table | Purpose |
| :--- | :--- |
| `skills` | Catalogue of technical and project skills (`beginner` to `expert`). |
| `project_ideas` | Subtype table for student project pitches (problem statement, proposed solution, desired team size). |
| `idea_required_skills` | Skills needed for a project idea. |
| `idea_technologies` | Technologies planned for a project idea. |
| `collaboration_requests` | Requests from students asking to join an open project idea. |
| `idea_invitations` | Invitations sent by an idea owner to recruit specific students. |
| `idea_collaborators` | Active and past team members collaborating on a project idea. |
| `question_categories` | Q&A categories (`course_unit`, `programming`, `software_development`, `general_technology`). |
| `questions` | Subtype table for student Q&A questions, including `accepted_answer_id`. |
| `answers` | Subtype table for answers posted to a question. |
| `discussion_comments` | Comments attached to either a question or an answer. |
| `coding_groups` | Student coding groups and hackathon teams with leader, objective, visibility, and `team_size_limit`. |
| `group_required_skills` | Skills sought by a coding group. |
| `group_technologies` | Technologies used by a coding group. |
| `group_join_requests` | Student requests to join a recruiting coding group. |
| `group_members` | Active and past members of a coding group (`leader`, `co_leader`, `member`). |
| `discussion_threads` | Forum threads (general forum, coding-group-specific, or project-specific). |
| `discussion_posts` | Replies and nested posts inside a discussion thread. |

### 2.4 Events, Announcements, Memberships & Payments (`04_events_membership_payments.sql` — 10 Tables)
| Table | Purpose |
| :--- | :--- |
| `events` | Club events (hackathons, coding nights, workshops, talks) with schedule, venue, visibility, and seat capacity. |
| `event_registrations` | Student event registrations, waitlists, cancellations, and attendance records. |
| `event_invitations` | Invitations for private club events. |
| `event_change_logs` | Automatic history of event creation, rescheduling, venue changes, publications, and cancellations. |
| `announcements` | Club news and announcements with optional scheduled publish/expiry times and target audience. |
| `membership_plans` | Subscription plans defining price, ISO currency, duration in days, and JSON premium features. |
| `memberships` | Dated KUI membership periods per student (kept separate from RBAC roles). |
| `payment_transactions` | Checkout and payment ledger with user idempotency keys and provider references. |
| `payment_provider_events` | Webhook event ledger ensuring every payment gateway callback is processed at most once. |
| `payment_refunds` | Tracks refund requests and completed provider refunds. |

### 2.5 Notifications, Moderation, Audit & Integration (`05_notifications_moderation_audit.sql` — 10 Tables)
| Table | Purpose |
| :--- | :--- |
| `notifications` | In-app notification inbox with priority levels and deduplication keys. |
| `notification_preferences` | Per-user opt-in/opt-out settings per notification type and delivery channel (`in_app`, `email`, `sms`, `push`). |
| `notification_deliveries` | Tracks external delivery attempts, provider message IDs, and error messages. |
| `content_reports` | User-submitted reports flagging unsafe, inaccurate, duplicate, or copyright-violating content. |
| `moderation_actions` | Immutable log of moderator decisions (`approve`, `restrict`, `remove`, `restore`, `reject`, `hide`, `unhide`). |
| `moderation_appeals` | Appeals filed by content owners and the resulting moderator decisions (`upheld` or `overturned`). |
| `audit_logs` | Append-only audit trail capturing actor, action, before/after JSON snapshots, request ID, and IP address. |
| `outbox_events` | Transactional outbox table polled by Laravel workers for reliable asynchronous background processing. |
| `api_idempotency_keys` | Stores idempotency keys and response metadata for safe API retries. |
| `security_events` | Records security-sensitive events such as registrations, email verifications, and password resets. |

---

## 3. Stored Procedures Catalogue (38 Procedures)

### Identity & Access (8)
- `sp_register_student` — Validates department and email domain policy; creates pending user, preferences, and verification token.
- `sp_verify_student_email` — Verifies one-time email token; activates student or queues for manual approval.
- `sp_approve_student_registration` — Admin approval for accounts requiring manual review.
- `sp_assign_user_role` — Assigns an RBAC role with permission and privilege checks.
- `sp_revoke_user_role` — Revokes an active role assignment while protecting the last Super Admin.
- `sp_set_user_account_status` — Transitions user between `active`, `suspended`, and `deactivated` with last-Super-Admin protection.
- `sp_reset_password_with_token` — Consumes a password reset token, updates the password hash, and revokes all active sessions.
- `sp_bootstrap_first_super_admin` — **DBA-only** one-time procedure to promote the first verified user to `super_admin`.

### Content, Projects, Q&A & Moderation (7)
- `sp_request_content_publication` — Verifies all attachments are clean; publishes immediately for trusted contributors or queues for review.
- `sp_moderate_content` — Applies moderator decisions to content and resolves associated reports.
- `sp_rate_project` — Validates and records a 1–5 star rating on a published project.
- `sp_accept_question_answer` — Marks an answer as accepted by the question owner or Q&A moderator.
- `sp_submit_content_report` — Submits a content report and queues an outbox event.
- `sp_open_moderation_appeal` — Allows a content owner to appeal a resolved or dismissed moderation report.
- `sp_decide_moderation_appeal` — Records the appeal decision (`upheld` or `overturned`) and restores content if overturned.

### Ideas, Coding Groups & Collaboration (8)
- `sp_request_idea_collaboration` — Sends a request to join an open project idea.
- `sp_review_idea_collaboration` — Idea owner accepts or rejects a collaboration request.
- `sp_respond_to_idea_invitation` — Invited student accepts or declines an idea invitation.
- `sp_create_coding_group` — Creates a coding group and adds the creator as its active leader.
- `sp_request_group_join` — Submits a request to join a recruiting coding group.
- `sp_review_group_join_request` — Group leader accepts or rejects a join request with capacity enforcement.
- `sp_leave_group` — Removes a member from a group and re-opens recruiting if capacity frees up.
- `sp_transfer_group_leadership` — Transfers leadership from the current leader to another active group member.

### Events & Announcements (7)
- `sp_publish_event` — Publishes a draft event.
- `sp_cancel_event` — Cancels an event and cancels all active/waitlisted registrations.
- `sp_register_for_event` — Registers a student for an event or places them on the waitlist if full.
- `sp_cancel_event_registration` — Cancels a registration and automatically promotes the first waitlisted student.
- `sp_invite_user_to_event` — Sends an invitation to a private event.
- `sp_respond_to_event_invitation` — Accepts or declines a private event invitation.
- `sp_publish_announcement` — Publishes a draft or due scheduled announcement.

### Memberships, Payments & Notifications (8)
- `sp_create_membership_checkout` — Creates an idempotent pending membership and initiated payment transaction.
- `sp_record_provider_checkout` — Binds external payment gateway references to a pending checkout.
- `sp_process_verified_payment` — Verifies webhook event idempotency, amount, and currency, then activates membership.
- `sp_record_verified_payment_failure` — Marks a pending payment as failed and cancels the pending membership.
- `sp_reverse_verified_payment` — Processes a payment reversal/chargeback and revokes the active membership.
- `sp_grant_manual_membership` — Allows an authorized admin to grant a manual membership with an audited reason.
- `sp_expire_memberships` — Marks active memberships whose `expires_at` has passed as `expired`.
- `sp_mark_notification_read` — Marks an in-app notification as read for its owner.

---

## 4. Read Views Catalogue (37 Views)

- **Access & Identity (6):** `v_user_effective_permissions`, `v_active_kui_memberships`, `v_user_access_summary`, `v_user_auth_lookup` *(Restricted to Auth Service)*, `v_public_user_directory`, `v_active_user_roles`.
- **Resources & Projects (6):** `v_public_academic_resources`, `v_resource_catalog`, `v_project_rating_summary`, `v_public_projects`, `v_user_content_summary`, `v_project_comment_threads`.
- **Ideas, Q&A & Groups (10):** `v_open_project_ideas`, `v_pending_collaboration_requests` *(Restricted)*, `v_active_idea_collaborators`, `v_published_questions`, `v_question_answer_summary`, `v_active_group_members`, `v_group_capacity`, `v_discoverable_coding_groups`, `v_group_join_request_queue` *(Restricted)*, `v_group_activity_summary`.
- **Events & Announcements (6):** `v_upcoming_events`, `v_current_events`, `v_past_events`, `v_event_registration_summary`, `v_event_attendance_register` *(Restricted)*, `v_published_announcements`.
- **Notifications, Payments, Moderation & Admin (9):** `v_unread_notifications`, `v_notification_delivery_failures` *(Restricted)*, `v_payment_reconciliation` *(Restricted)*, `v_memberships_expiring_next_30_days`, `v_membership_payment_history`, `v_open_moderation_reports` *(Restricted)*, `v_pending_moderation_appeals` *(Restricted)*, `v_admin_platform_kpis` *(Restricted)*, `v_audit_log_admin` *(Restricted)*.
