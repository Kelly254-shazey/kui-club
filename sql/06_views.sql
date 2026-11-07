USE kui_club;

-- SECURITY INVOKER is intentional: the querying account must have appropriate base-table privileges.
CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_user_effective_permissions AS
SELECT DISTINCT granted.user_id, granted.permission_id, p.permission_key
FROM (
  SELECT ur.user_id, rp.permission_id
  FROM user_roles ur
  JOIN roles r ON r.role_id = ur.role_id
  JOIN role_permissions rp ON rp.role_id = r.role_id
  JOIN users u ON u.user_id = ur.user_id
  WHERE ur.revoked_at IS NULL
    AND (ur.expires_at IS NULL OR ur.expires_at > UTC_TIMESTAMP(6))
    AND u.account_status = 'active'
  UNION
  SELECT upo.user_id, upo.permission_id
  FROM user_permission_overrides upo
  JOIN users u ON u.user_id = upo.user_id
  WHERE upo.effect = 'allow'
    AND upo.revoked_at IS NULL
    AND (upo.expires_at IS NULL OR upo.expires_at > UTC_TIMESTAMP(6))
    AND u.account_status = 'active'
) AS granted
JOIN permissions p ON p.permission_id = granted.permission_id
WHERE NOT EXISTS (
  SELECT 1
  FROM user_permission_overrides deny_override
  WHERE deny_override.user_id = granted.user_id
    AND deny_override.permission_id = granted.permission_id
    AND deny_override.effect = 'deny'
    AND deny_override.revoked_at IS NULL
    AND (deny_override.expires_at IS NULL OR deny_override.expires_at > UTC_TIMESTAMP(6))
);

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_active_kui_memberships AS
SELECT m.membership_id, m.user_id, m.membership_plan_id, p.plan_code, p.plan_name,
       p.premium_features, m.starts_at, m.expires_at, m.activated_at
FROM memberships m
JOIN membership_plans p ON p.membership_plan_id = m.membership_plan_id
WHERE m.status = 'active'
  AND m.starts_at <= UTC_TIMESTAMP(6)
  AND m.expires_at > UTC_TIMESTAMP(6);

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_user_access_summary AS
SELECT u.user_id, u.email, u.account_status, d.department_code, d.department_name,
       EXISTS(SELECT 1 FROM v_active_kui_memberships am WHERE am.user_id = u.user_id) AS has_active_kui_membership,
       (SELECT COUNT(*) FROM v_user_effective_permissions ep WHERE ep.user_id = u.user_id) AS effective_permission_count
FROM users u
JOIN departments d ON d.department_id = u.department_id;

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_public_academic_resources AS
SELECT ci.content_id, ar.title, ar.description, ar.resource_type,
       rc.category_name, cu.course_code, cu.unit_name, at.term_name,
       ci.owner_id, ci.published_at, ar.external_url
FROM academic_resources ar
JOIN content_items ci ON ci.content_id = ar.content_id
JOIN resource_categories rc ON rc.category_id = ar.category_id
LEFT JOIN course_units cu ON cu.course_unit_id = ar.course_unit_id
LEFT JOIN academic_terms at ON at.academic_term_id = ar.academic_term_id
WHERE ci.lifecycle_status = 'published'
  AND ci.visibility = 'public'
  AND ci.deleted_at IS NULL
  AND ar.sharing_policy <> 'restricted';

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_resource_catalog AS
SELECT ci.content_id, ar.title, ar.description, ar.resource_type,
       rc.category_key, rc.category_name,
       cu.course_code, cu.unit_name,
       at.term_code, at.term_name, at.academic_year,
       ci.lifecycle_status, ci.visibility, ci.owner_id,
       ci.published_at, ci.created_at, ci.updated_at
FROM academic_resources ar
JOIN content_items ci ON ci.content_id = ar.content_id
JOIN resource_categories rc ON rc.category_id = ar.category_id
LEFT JOIN course_units cu ON cu.course_unit_id = ar.course_unit_id
LEFT JOIN academic_terms at ON at.academic_term_id = ar.academic_term_id
WHERE ci.deleted_at IS NULL;

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_project_rating_summary AS
SELECT pr.project_id,
       COUNT(*) AS active_rating_count,
       CAST(AVG(pr.score) AS DECIMAL(4,2)) AS average_score
FROM project_ratings pr
WHERE pr.rating_status = 'active'
GROUP BY pr.project_id;

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_public_projects AS
SELECT p.content_id AS project_id, p.project_title, p.short_description,
       p.full_description, p.source_code_url, p.demonstration_url,
       p.collaboration_open, p.seeking_testers, p.project_status,
       ci.owner_id, ci.published_at,
       COALESCE(rs.active_rating_count, 0) AS rating_count,
       rs.average_score
FROM projects p
JOIN content_items ci ON ci.content_id = p.content_id
LEFT JOIN v_project_rating_summary rs ON rs.project_id = p.content_id
WHERE ci.lifecycle_status = 'published'
  AND ci.visibility = 'public'
  AND ci.deleted_at IS NULL;

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_open_project_ideas AS
SELECT pi.content_id AS idea_id, pi.idea_title, pi.problem_statement,
       pi.proposed_solution, pi.description, pi.collaboration_status,
       pi.desired_team_size, ci.owner_id, ci.published_at
FROM project_ideas pi
JOIN content_items ci ON ci.content_id = pi.content_id
WHERE ci.lifecycle_status = 'published'
  AND ci.visibility = 'public'
  AND ci.deleted_at IS NULL
  AND pi.collaboration_status = 'open';

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_pending_collaboration_requests AS
SELECT cr.collaboration_request_id, cr.idea_id, pi.idea_title,
       cr.requester_id, u.display_name AS requester_name, u.email AS requester_email,
       cr.request_message, cr.requested_at
FROM collaboration_requests cr
JOIN project_ideas pi ON pi.content_id = cr.idea_id
JOIN users u ON u.user_id = cr.requester_id
WHERE cr.status = 'pending';

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_active_idea_collaborators AS
SELECT ic.idea_collaborator_id, ic.idea_id, pi.idea_title, ic.user_id,
       u.display_name, ic.collaborator_role, ic.joined_at
FROM idea_collaborators ic
JOIN project_ideas pi ON pi.content_id = ic.idea_id
JOIN users u ON u.user_id = ic.user_id
WHERE ic.status = 'active';

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_published_questions AS
SELECT q.content_id AS question_id, q.question_title, q.question_body,
       qc.category_name, cu.course_code, cu.unit_name,
       ci.owner_id, ci.published_at,
       (SELECT COUNT(*) FROM answers a WHERE a.question_id = q.content_id) AS answer_count
FROM questions q
JOIN content_items ci ON ci.content_id = q.content_id
JOIN question_categories qc ON qc.question_category_id = q.question_category_id
LEFT JOIN course_units cu ON cu.course_unit_id = q.course_unit_id
WHERE ci.lifecycle_status = 'published'
  AND ci.visibility = 'public'
  AND ci.deleted_at IS NULL;

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_question_answer_summary AS
SELECT q.content_id AS question_id, q.question_title,
       COUNT(a.content_id) AS answer_count,
       SUM(CASE WHEN a.is_accepted = TRUE THEN 1 ELSE 0 END) AS accepted_answer_count
FROM questions q
LEFT JOIN answers a ON a.question_id = q.content_id
GROUP BY q.content_id, q.question_title;

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_active_group_members AS
SELECT gm.group_member_id, gm.group_id, cg.group_name, gm.user_id,
       u.display_name, gm.member_role, gm.joined_at
FROM group_members gm
JOIN coding_groups cg ON cg.group_id = gm.group_id
JOIN users u ON u.user_id = gm.user_id
WHERE gm.status = 'active';

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_group_capacity AS
SELECT cg.group_id, cg.group_name, cg.status, cg.team_size_limit,
       COUNT(gm.group_member_id) AS active_member_count,
       GREATEST(cg.team_size_limit - COUNT(gm.group_member_id), 0) AS available_positions
FROM coding_groups cg
LEFT JOIN group_members gm ON gm.group_id = cg.group_id AND gm.status = 'active'
GROUP BY cg.group_id, cg.group_name, cg.status, cg.team_size_limit;

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_discoverable_coding_groups AS
SELECT cg.group_id, cg.group_name, cg.slug, cg.objective, cg.description,
       cg.leader_id, u.display_name AS leader_name,
       cg.status, cg.visibility, cg.team_size_limit,
       COALESCE(gc.active_member_count, 0) AS active_member_count,
       COALESCE(gc.available_positions, cg.team_size_limit) AS available_positions,
       cg.created_at
FROM coding_groups cg
JOIN users u ON u.user_id = cg.leader_id
LEFT JOIN v_group_capacity gc ON gc.group_id = cg.group_id
WHERE cg.status = 'recruiting' AND cg.visibility = 'public';

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_group_join_request_queue AS
SELECT gjr.group_join_request_id, gjr.group_id, cg.group_name,
       gjr.requester_id, u.display_name AS requester_name,
       gjr.request_message, gjr.requested_at
FROM group_join_requests gjr
JOIN coding_groups cg ON cg.group_id = gjr.group_id
JOIN users u ON u.user_id = gjr.requester_id
WHERE gjr.status = 'pending';

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_upcoming_events AS
SELECT e.event_id, e.title, e.description, e.event_type,
       e.starts_at, e.ends_at, e.venue, e.meeting_url,
       e.organizer_name, e.capacity, e.registration_enabled
FROM events e
WHERE e.status = 'published'
  AND e.starts_at > UTC_TIMESTAMP(6)
  AND e.visibility = 'public';

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_current_events AS
SELECT e.event_id, e.title, e.description, e.event_type,
       e.starts_at, e.ends_at, e.venue, e.meeting_url,
       e.organizer_name, e.capacity
FROM events e
WHERE e.status = 'published'
  AND e.starts_at <= UTC_TIMESTAMP(6)
  AND e.ends_at >= UTC_TIMESTAMP(6)
  AND e.visibility = 'public';

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_past_events AS
SELECT e.event_id, e.title, e.description, e.event_type,
       e.starts_at, e.ends_at, e.venue, e.organizer_name
FROM events e
WHERE (e.status IN ('published','completed') AND e.ends_at < UTC_TIMESTAMP(6))
  AND e.visibility = 'public';

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_event_registration_summary AS
SELECT e.event_id, e.title,
       SUM(CASE WHEN er.status = 'registered' THEN 1 ELSE 0 END) AS registered_count,
       SUM(CASE WHEN er.status = 'waitlisted' THEN 1 ELSE 0 END) AS waitlisted_count,
       SUM(CASE WHEN er.status = 'attended' THEN 1 ELSE 0 END) AS attended_count,
       e.capacity
FROM events e
LEFT JOIN event_registrations er ON er.event_id = e.event_id
GROUP BY e.event_id, e.title, e.capacity;

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_published_announcements AS
SELECT a.announcement_id, a.title, a.body, a.audience,
       a.related_event_id, a.published_at, a.expires_at
FROM announcements a
WHERE a.status = 'published'
  AND (a.publish_at IS NULL OR a.publish_at <= UTC_TIMESTAMP(6))
  AND (a.expires_at IS NULL OR a.expires_at > UTC_TIMESTAMP(6));

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_unread_notifications AS
SELECT n.notification_id, n.user_id, n.notification_type,
       n.title, n.body, n.action_url, n.priority, n.created_at
FROM notifications n
WHERE n.read_at IS NULL AND n.archived_at IS NULL;

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_notification_delivery_failures AS
SELECT nd.notification_delivery_id, nd.notification_id, n.user_id,
       nd.channel, nd.provider_name, nd.error_code, nd.error_message,
       nd.attempt_no, nd.attempted_at
FROM notification_deliveries nd
JOIN notifications n ON n.notification_id = nd.notification_id
WHERE nd.status = 'failed';

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_payment_reconciliation AS
SELECT pt.payment_transaction_id, pt.membership_id, pt.user_id,
       pt.provider_name, pt.provider_reference, pt.amount, pt.currency,
       pt.status, pt.initiated_at, pt.verified_at,
       ppe.provider_event_id, ppe.processing_status AS last_event_status,
       ppe.signature_status AS last_event_signature_status
FROM payment_transactions pt
LEFT JOIN payment_provider_events ppe
  ON ppe.payment_transaction_id = pt.payment_transaction_id
 AND ppe.payment_provider_event_id = (
   SELECT MAX(ppe2.payment_provider_event_id)
   FROM payment_provider_events ppe2
   WHERE ppe2.payment_transaction_id = pt.payment_transaction_id
 );

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_memberships_expiring_next_30_days AS
SELECT m.membership_id, m.user_id, u.email, u.display_name,
       mp.plan_name, m.starts_at, m.expires_at,
       TIMESTAMPDIFF(DAY, UTC_TIMESTAMP(6), m.expires_at) AS days_remaining
FROM memberships m
JOIN users u ON u.user_id = m.user_id
JOIN membership_plans mp ON mp.membership_plan_id = m.membership_plan_id
WHERE m.status = 'active'
  AND m.expires_at > UTC_TIMESTAMP(6)
  AND m.expires_at <= UTC_TIMESTAMP(6) + INTERVAL 30 DAY;

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_open_moderation_reports AS
SELECT cr.content_report_id, cr.content_id, ci.content_type,
       ci.owner_id, cr.reported_by, cr.reason_code, cr.details,
       cr.status, cr.assigned_to, cr.created_at, cr.assigned_at
FROM content_reports cr
JOIN content_items ci ON ci.content_id = cr.content_id
WHERE cr.status IN ('submitted','under_review');

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_pending_moderation_appeals AS
SELECT ma.moderation_appeal_id, ma.content_report_id,
       ma.appellant_id, u.display_name AS appellant_name,
       ma.reason, ma.status, ma.created_at
FROM moderation_appeals ma
JOIN users u ON u.user_id = ma.appellant_id
WHERE ma.status IN ('submitted','under_review');

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_admin_platform_kpis AS
SELECT
  (SELECT COUNT(*) FROM users WHERE account_status = 'active') AS active_users,
  (SELECT COUNT(*) FROM v_active_kui_memberships) AS active_memberships,
  (SELECT COUNT(*) FROM content_items WHERE lifecycle_status = 'pending_review') AS content_pending_review,
  (SELECT COUNT(*) FROM content_reports WHERE status IN ('submitted','under_review')) AS open_reports,
  (SELECT COUNT(*) FROM moderation_appeals WHERE status IN ('submitted','under_review')) AS open_appeals,
  (SELECT COUNT(*) FROM events WHERE status = 'published' AND starts_at > UTC_TIMESTAMP(6)) AS upcoming_events,
  (SELECT COUNT(*) FROM payment_transactions WHERE status IN ('initiated','pending')) AS pending_payments,
  (SELECT COUNT(*) FROM notification_deliveries WHERE status = 'failed') AS failed_notification_deliveries;

-- Authentication and directory projections; keep these views restricted to the application service account.
CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_user_auth_lookup AS
SELECT user_id, email, password_hash, account_status, email_verified_at,
       suspended_at, deactivated_at
FROM users;

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_public_user_directory AS
SELECT u.user_id,
       COALESCE(NULLIF(u.display_name, ''), CONCAT(u.first_name, ' ', u.last_name)) AS public_name,
       d.department_name,
       up.bio,
       up.avatar_storage_key,
       up.github_url,
       up.linkedin_url,
       up.portfolio_url
FROM users u
JOIN departments d ON d.department_id = u.department_id
LEFT JOIN user_profiles up ON up.user_id = u.user_id
WHERE u.account_status = 'active';

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_active_user_roles AS
SELECT ur.user_id, r.role_key, r.role_name, ur.assigned_at, ur.expires_at
FROM user_roles ur
JOIN roles r ON r.role_id = ur.role_id
JOIN users u ON u.user_id = ur.user_id
WHERE ur.revoked_at IS NULL
  AND (ur.expires_at IS NULL OR ur.expires_at > UTC_TIMESTAMP(6))
  AND u.account_status = 'active';

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_membership_payment_history AS
SELECT m.membership_id, m.user_id, mp.plan_name, mp.plan_code,
       m.status AS membership_status, m.activation_source,
       m.starts_at, m.expires_at,
       pt.payment_transaction_id, pt.provider_name, pt.provider_reference,
       pt.amount, pt.currency, pt.status AS payment_status,
       pt.initiated_at, pt.verified_at, pt.reversed_at
FROM memberships m
JOIN membership_plans mp ON mp.membership_plan_id = m.membership_plan_id
LEFT JOIN payment_transactions pt ON pt.membership_id = m.membership_id;

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_user_content_summary AS
SELECT ci.owner_id AS user_id,
       COUNT(*) AS total_content_items,
       SUM(CASE WHEN ci.lifecycle_status = 'published' THEN 1 ELSE 0 END) AS published_items,
       SUM(CASE WHEN ci.lifecycle_status = 'pending_review' THEN 1 ELSE 0 END) AS pending_review_items,
       SUM(CASE WHEN ci.lifecycle_status = 'restricted' THEN 1 ELSE 0 END) AS restricted_items
FROM content_items ci
WHERE ci.deleted_at IS NULL
GROUP BY ci.owner_id;

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_project_comment_threads AS
SELECT pc.content_id AS comment_id, pc.project_id, p.project_title,
       ci.owner_id AS commenter_id, pc.parent_comment_id,
       pc.body, ci.lifecycle_status, ci.created_at
FROM project_comments pc
JOIN projects p ON p.content_id = pc.project_id
JOIN content_items ci ON ci.content_id = pc.content_id
WHERE ci.deleted_at IS NULL;

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_group_activity_summary AS
SELECT cg.group_id, cg.group_name, cg.status,
       COALESCE(gm.active_members, 0) AS active_members,
       COALESCE(jr.pending_requests, 0) AS pending_requests,
       cg.team_size_limit
FROM coding_groups cg
LEFT JOIN (
  SELECT group_id, COUNT(*) AS active_members
  FROM group_members WHERE status = 'active' GROUP BY group_id
) gm ON gm.group_id = cg.group_id
LEFT JOIN (
  SELECT group_id, COUNT(*) AS pending_requests
  FROM group_join_requests WHERE status = 'pending' GROUP BY group_id
) jr ON jr.group_id = cg.group_id;

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_event_attendance_register AS
SELECT e.event_id, e.title, e.starts_at, e.ends_at,
       er.event_registration_id, er.user_id, u.registration_no,
       u.display_name, u.email, er.status AS registration_status,
       er.registered_at, er.attended_at
FROM events e
JOIN event_registrations er ON er.event_id = e.event_id
JOIN users u ON u.user_id = er.user_id;

CREATE OR REPLACE SQL SECURITY INVOKER VIEW v_audit_log_admin AS
SELECT audit_log_id, actor_user_id, action_key, entity_type, entity_id,
       before_data, after_data, request_id, ip_address, created_at
FROM audit_logs;
