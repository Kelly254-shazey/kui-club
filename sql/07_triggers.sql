USE kui_club;
DELIMITER $$

-- Normalize canonical identifiers before constraints and unique indexes are evaluated.
CREATE TRIGGER bi_users_normalize
BEFORE INSERT ON users
FOR EACH ROW
BEGIN
  SET NEW.email = LOWER(TRIM(NEW.email));
  IF NEW.registration_no IS NOT NULL THEN
    SET NEW.registration_no = UPPER(TRIM(NEW.registration_no));
  END IF;
  IF NEW.display_name IS NOT NULL THEN
    SET NEW.display_name = TRIM(NEW.display_name);
  END IF;
END$$

CREATE TRIGGER bu_users_normalize
BEFORE UPDATE ON users
FOR EACH ROW
BEGIN
  SET NEW.email = LOWER(TRIM(NEW.email));
  IF NEW.registration_no IS NOT NULL THEN
    SET NEW.registration_no = UPPER(TRIM(NEW.registration_no));
  END IF;
  IF NEW.display_name IS NOT NULL THEN
    SET NEW.display_name = TRIM(NEW.display_name);
  END IF;
  IF OLD.account_status <> 'deleted' AND NEW.account_status = 'deleted' THEN
    SET NEW.deactivated_at = COALESCE(NEW.deactivated_at, UTC_TIMESTAMP(6));
  END IF;
END$$

CREATE TRIGGER bd_users_soft_delete_only
BEFORE DELETE ON users
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Physical user deletion is disabled; use account_status=deleted and the approved privacy-retention workflow.';
END$$

CREATE TRIGGER bi_content_items_publish_timestamp
BEFORE INSERT ON content_items
FOR EACH ROW
BEGIN
  IF NEW.lifecycle_status = 'published' AND COALESCE(@kui_content_state_change, 0) <> 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Initial publication must use an approved publication procedure.';
  END IF;
  IF NEW.lifecycle_status = 'published' AND NEW.published_at IS NULL THEN
    SET NEW.published_at = UTC_TIMESTAMP(6);
  END IF;
END$$

CREATE TRIGGER bu_content_items_publish_timestamp
BEFORE UPDATE ON content_items
FOR EACH ROW
BEGIN
  IF NEW.lifecycle_status <> OLD.lifecycle_status
     AND COALESCE(@kui_content_state_change, 0) <> 1
     AND NEW.lifecycle_status IN ('published','restricted','removed','archived') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Content lifecycle transitions must use an approved publication or moderation procedure.';
  END IF;
  IF NEW.lifecycle_status = 'published' AND OLD.lifecycle_status <> 'published' AND NEW.published_at IS NULL THEN
    SET NEW.published_at = UTC_TIMESTAMP(6);
  END IF;
END$$

-- Subtype guardrails: every subtype must point to the matching content_items.content_type.
CREATE TRIGGER bi_academic_resources_type
BEFORE INSERT ON academic_resources
FOR EACH ROW
BEGIN
  DECLARE v_type VARCHAR(32);
  SELECT content_type INTO v_type FROM content_items WHERE content_id = NEW.content_id;
  IF v_type IS NULL OR v_type <> 'academic_resource' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'academic_resources.content_id must reference academic_resource content.';
  END IF;
END$$

CREATE TRIGGER bi_project_media_validate_attachment
BEFORE INSERT ON project_media
FOR EACH ROW
BEGIN
  DECLARE v_content_id BIGINT UNSIGNED DEFAULT NULL;
  SELECT content_id INTO v_content_id FROM content_attachments WHERE attachment_id = NEW.attachment_id;
  IF v_content_id IS NULL OR v_content_id <> NEW.project_id THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Project media attachment must belong to the same project content item.';
  END IF;
END$$

CREATE TRIGGER bi_resource_version_validate_attachment
BEFORE INSERT ON academic_resource_versions
FOR EACH ROW
BEGIN
  DECLARE v_content_id BIGINT UNSIGNED DEFAULT NULL;
  IF NEW.attachment_id IS NOT NULL THEN
    SELECT content_id INTO v_content_id FROM content_attachments WHERE attachment_id = NEW.attachment_id;
    IF v_content_id IS NULL OR v_content_id <> NEW.content_id THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Resource version attachment must belong to the same resource content item.';
    END IF;
  END IF;
END$$

CREATE TRIGGER bi_projects_type
BEFORE INSERT ON projects
FOR EACH ROW
BEGIN
  DECLARE v_type VARCHAR(32);
  SELECT content_type INTO v_type FROM content_items WHERE content_id = NEW.content_id;
  IF v_type IS NULL OR v_type <> 'project' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'projects.content_id must reference project content.';
  END IF;
END$$

CREATE TRIGGER bi_project_ideas_type
BEFORE INSERT ON project_ideas
FOR EACH ROW
BEGIN
  DECLARE v_type VARCHAR(32);
  SELECT content_type INTO v_type FROM content_items WHERE content_id = NEW.content_id;
  IF v_type IS NULL OR v_type <> 'project_idea' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'project_ideas.content_id must reference project_idea content.';
  END IF;
END$$

CREATE TRIGGER bi_questions_type
BEFORE INSERT ON questions
FOR EACH ROW
BEGIN
  DECLARE v_type VARCHAR(32);
  SELECT content_type INTO v_type FROM content_items WHERE content_id = NEW.content_id;
  IF v_type IS NULL OR v_type <> 'question' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'questions.content_id must reference question content.';
  END IF;
END$$

CREATE TRIGGER bi_answers_type
BEFORE INSERT ON answers
FOR EACH ROW
BEGIN
  DECLARE v_type VARCHAR(32);
  SELECT content_type INTO v_type FROM content_items WHERE content_id = NEW.content_id;
  IF v_type IS NULL OR v_type <> 'answer' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'answers.content_id must reference answer content.';
  END IF;
END$$

CREATE TRIGGER bi_project_comments_type
BEFORE INSERT ON project_comments
FOR EACH ROW
BEGIN
  DECLARE v_type VARCHAR(32);
  SELECT content_type INTO v_type FROM content_items WHERE content_id = NEW.content_id;
  IF v_type IS NULL OR v_type <> 'project_comment' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'project_comments.content_id must reference project_comment content.';
  END IF;
END$$

CREATE TRIGGER bi_discussion_comments_type
BEFORE INSERT ON discussion_comments
FOR EACH ROW
BEGIN
  DECLARE v_type VARCHAR(32);
  SELECT content_type INTO v_type FROM content_items WHERE content_id = NEW.content_id;
  IF v_type IS NULL OR v_type <> 'discussion_comment' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'discussion_comments.content_id must reference discussion_comment content.';
  END IF;
END$$

CREATE TRIGGER bi_discussion_threads_type
BEFORE INSERT ON discussion_threads
FOR EACH ROW
BEGIN
  DECLARE v_type VARCHAR(32);
  SELECT content_type INTO v_type FROM content_items WHERE content_id = NEW.content_id;
  IF v_type IS NULL OR v_type <> 'discussion_thread' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'discussion_threads.content_id must reference discussion_thread content.';
  END IF;
END$$

CREATE TRIGGER bi_discussion_posts_type
BEFORE INSERT ON discussion_posts
FOR EACH ROW
BEGIN
  DECLARE v_type VARCHAR(32);
  SELECT content_type INTO v_type FROM content_items WHERE content_id = NEW.content_id;
  IF v_type IS NULL OR v_type <> 'discussion_post' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'discussion_posts.content_id must reference discussion_post content.';
  END IF;
END$$

-- Privileged state changes are performed through the routines in 08_business_logic.sql.
CREATE TRIGGER bi_memberships_guard_activation
BEFORE INSERT ON memberships
FOR EACH ROW
BEGIN
  IF NEW.status = 'active' AND COALESCE(@kui_membership_activation, 0) <> 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Membership activation must use an approved payment or administrator workflow.';
  END IF;
END$$

CREATE TRIGGER bi_payment_transactions_guard_success
BEFORE INSERT ON payment_transactions
FOR EACH ROW
BEGIN
  IF NEW.status = 'succeeded' AND COALESCE(@kui_payment_confirmation, 0) <> 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Payment success cannot be inserted directly; use the verified-payment procedure.';
  END IF;
END$$

CREATE TRIGGER bu_memberships_guard_activation
BEFORE UPDATE ON memberships
FOR EACH ROW
BEGIN
  IF NEW.status = 'active' AND OLD.status <> 'active' AND COALESCE(@kui_membership_activation, 0) <> 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Membership activation must use an approved payment or administrator workflow.';
  END IF;
  IF NEW.status = 'active' AND (NEW.starts_at IS NULL OR NEW.expires_at IS NULL OR NEW.activated_at IS NULL) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Active memberships require start, expiry and activation timestamps.';
  END IF;
END$$

CREATE TRIGGER bu_payment_transactions_guard_success
BEFORE UPDATE ON payment_transactions
FOR EACH ROW
BEGIN
  IF NEW.status = 'succeeded' AND OLD.status <> 'succeeded' AND COALESCE(@kui_payment_confirmation, 0) <> 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Payment success must be recorded through the verified-payment procedure.';
  END IF;
  IF OLD.status = 'succeeded' AND NEW.status IN ('reversed','refunded') AND COALESCE(@kui_payment_reversal, 0) <> 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Payment reversal/refund must use the controlled reversal workflow.';
  END IF;
END$$

-- Auditing. API connections should SET @kui_actor_user_id, @kui_request_id and @kui_client_ip per request.
CREATE TRIGGER ai_users_audit
AFTER INSERT ON users
FOR EACH ROW
BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'user.created', 'users', CAST(NEW.user_id AS CHAR),
          JSON_OBJECT('account_status', NEW.account_status, 'department_id', NEW.department_id),
          @kui_request_id, @kui_client_ip);
END$$

CREATE TRIGGER au_users_audit
AFTER UPDATE ON users
FOR EACH ROW
BEGIN
  IF OLD.account_status <> NEW.account_status THEN
    INSERT INTO user_status_history(user_id, old_status, new_status, changed_by, reason)
    VALUES (NEW.user_id, OLD.account_status, NEW.account_status, NULLIF(@kui_actor_user_id, 0), @kui_status_change_reason);
  END IF;
  IF OLD.account_status <> NEW.account_status OR OLD.department_id <> NEW.department_id OR NOT (OLD.email_verified_at <=> NEW.email_verified_at) THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'user.updated_sensitive', 'users', CAST(NEW.user_id AS CHAR),
      JSON_OBJECT('account_status', OLD.account_status, 'department_id', OLD.department_id, 'email_verified', OLD.email_verified_at IS NOT NULL),
      JSON_OBJECT('account_status', NEW.account_status, 'department_id', NEW.department_id, 'email_verified', NEW.email_verified_at IS NOT NULL),
      @kui_request_id, @kui_client_ip);
  END IF;
END$$

CREATE TRIGGER ai_user_roles_audit
AFTER INSERT ON user_roles
FOR EACH ROW
BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'rbac.role_assigned', 'user_roles', CAST(NEW.user_role_id AS CHAR),
          JSON_OBJECT('user_id', NEW.user_id, 'role_id', NEW.role_id, 'expires_at', NEW.expires_at),
          @kui_request_id, @kui_client_ip);
END$$

CREATE TRIGGER au_user_roles_audit
AFTER UPDATE ON user_roles
FOR EACH ROW
BEGIN
  IF OLD.revoked_at IS NULL AND NEW.revoked_at IS NOT NULL THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'rbac.role_revoked', 'user_roles', CAST(NEW.user_role_id AS CHAR),
            JSON_OBJECT('user_id', OLD.user_id, 'role_id', OLD.role_id),
            JSON_OBJECT('user_id', NEW.user_id, 'role_id', NEW.role_id, 'reason', NEW.revoke_reason),
            @kui_request_id, @kui_client_ip);
  END IF;
END$$

CREATE TRIGGER ai_content_items_audit
AFTER INSERT ON content_items
FOR EACH ROW
BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'content.created', 'content_items', CAST(NEW.content_id AS CHAR),
          JSON_OBJECT('owner_id', NEW.owner_id, 'content_type', NEW.content_type, 'status', NEW.lifecycle_status, 'visibility', NEW.visibility),
          @kui_request_id, @kui_client_ip);
END$$

CREATE TRIGGER au_content_items_audit
AFTER UPDATE ON content_items
FOR EACH ROW
BEGIN
  IF OLD.lifecycle_status <> NEW.lifecycle_status OR OLD.visibility <> NEW.visibility OR OLD.owner_id <> NEW.owner_id THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'content.lifecycle_or_access_changed', 'content_items', CAST(NEW.content_id AS CHAR),
            JSON_OBJECT('owner_id', OLD.owner_id, 'status', OLD.lifecycle_status, 'visibility', OLD.visibility),
            JSON_OBJECT('owner_id', NEW.owner_id, 'status', NEW.lifecycle_status, 'visibility', NEW.visibility),
            @kui_request_id, @kui_client_ip);
  END IF;
END$$

CREATE TRIGGER ai_memberships_audit
AFTER INSERT ON memberships
FOR EACH ROW
BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'membership.created', 'memberships', CAST(NEW.membership_id AS CHAR),
          JSON_OBJECT('user_id', NEW.user_id, 'plan_id', NEW.membership_plan_id, 'status', NEW.status),
          @kui_request_id, @kui_client_ip);
END$$

CREATE TRIGGER au_memberships_audit
AFTER UPDATE ON memberships
FOR EACH ROW
BEGIN
  IF OLD.status <> NEW.status OR NOT (OLD.starts_at <=> NEW.starts_at) OR NOT (OLD.expires_at <=> NEW.expires_at) THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'membership.status_changed', 'memberships', CAST(NEW.membership_id AS CHAR),
            JSON_OBJECT('status', OLD.status, 'starts_at', OLD.starts_at, 'expires_at', OLD.expires_at),
            JSON_OBJECT('status', NEW.status, 'starts_at', NEW.starts_at, 'expires_at', NEW.expires_at),
            @kui_request_id, @kui_client_ip);
  END IF;
END$$

CREATE TRIGGER ai_payment_transactions_audit
AFTER INSERT ON payment_transactions
FOR EACH ROW
BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'payment.initiated', 'payment_transactions', CAST(NEW.payment_transaction_id AS CHAR),
          JSON_OBJECT('membership_id', NEW.membership_id, 'amount', NEW.amount, 'currency', NEW.currency, 'status', NEW.status, 'provider', NEW.provider_name),
          @kui_request_id, @kui_client_ip);
END$$

CREATE TRIGGER au_payment_transactions_audit
AFTER UPDATE ON payment_transactions
FOR EACH ROW
BEGIN
  IF OLD.status <> NEW.status THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'payment.status_changed', 'payment_transactions', CAST(NEW.payment_transaction_id AS CHAR),
            JSON_OBJECT('status', OLD.status), JSON_OBJECT('status', NEW.status, 'verified_at', NEW.verified_at, 'reversed_at', NEW.reversed_at),
            @kui_request_id, @kui_client_ip);
  END IF;
END$$

CREATE TRIGGER ai_moderation_actions_audit
AFTER INSERT ON moderation_actions
FOR EACH ROW
BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NEW.actor_id, CONCAT('moderation.', NEW.action), 'moderation_actions', CAST(NEW.moderation_action_id AS CHAR),
          JSON_OBJECT('content_id', NEW.content_id, 'report_id', NEW.content_report_id, 'previous_status', NEW.previous_status, 'new_status', NEW.new_status, 'notes', NEW.notes),
          @kui_request_id, @kui_client_ip);
END$$

CREATE TRIGGER ai_moderation_appeals_audit
AFTER INSERT ON moderation_appeals
FOR EACH ROW
BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NEW.appellant_id, 'moderation.appeal_submitted', 'moderation_appeals', CAST(NEW.moderation_appeal_id AS CHAR),
          JSON_OBJECT('report_id', NEW.content_report_id, 'status', NEW.status), @kui_request_id, @kui_client_ip);
END$$

CREATE TRIGGER ai_events_audit
AFTER INSERT ON events
FOR EACH ROW
BEGIN
  INSERT INTO event_change_logs(event_id, changed_by, change_type, new_starts_at, new_venue, change_note)
  VALUES (NEW.event_id, NULLIF(@kui_actor_user_id, 0), 'created', NEW.starts_at, NEW.venue, 'Event created.');
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'event.created', 'events', CAST(NEW.event_id AS CHAR),
          JSON_OBJECT('title', NEW.title, 'status', NEW.status, 'starts_at', NEW.starts_at, 'ends_at', NEW.ends_at),
          @kui_request_id, @kui_client_ip);
END$$

CREATE TRIGGER au_events_audit
AFTER UPDATE ON events
FOR EACH ROW
BEGIN
  IF OLD.status <> NEW.status OR NOT (OLD.starts_at <=> NEW.starts_at)
     OR NOT (OLD.venue <=> NEW.venue) OR OLD.title <> NEW.title THEN
    INSERT INTO event_change_logs(event_id, changed_by, change_type, old_starts_at, new_starts_at,
                                  old_venue, new_venue, change_note)
    VALUES (NEW.event_id, NULLIF(@kui_actor_user_id, 0),
      CASE WHEN OLD.status <> NEW.status AND NEW.status = 'cancelled' THEN 'cancelled'
           WHEN NOT (OLD.starts_at <=> NEW.starts_at) THEN 'rescheduled'
           WHEN NOT (OLD.venue <=> NEW.venue) THEN 'venue_changed'
           WHEN OLD.status <> NEW.status AND NEW.status = 'published' THEN 'published'
           ELSE 'updated' END,
      OLD.starts_at, NEW.starts_at, OLD.venue, NEW.venue,
      CONCAT('Event changed; status ', OLD.status, ' → ', NEW.status));
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'event.updated', 'events', CAST(NEW.event_id AS CHAR),
      JSON_OBJECT('title', OLD.title, 'status', OLD.status, 'starts_at', OLD.starts_at, 'ends_at', OLD.ends_at, 'venue', OLD.venue),
      JSON_OBJECT('title', NEW.title, 'status', NEW.status, 'starts_at', NEW.starts_at, 'ends_at', NEW.ends_at, 'venue', NEW.venue),
      @kui_request_id, @kui_client_ip);
    INSERT IGNORE INTO outbox_events(event_key, aggregate_type, aggregate_id, event_payload)
    VALUES (CONCAT('event.updated:', NEW.event_id, ':', DATE_FORMAT(NEW.updated_at, '%Y%m%d%H%i%s%f')),
      'event', CAST(NEW.event_id AS CHAR),
      JSON_OBJECT('event_id', NEW.event_id, 'old_status', OLD.status, 'new_status', NEW.status,
                  'old_starts_at', OLD.starts_at, 'new_starts_at', NEW.starts_at, 'old_venue', OLD.venue, 'new_venue', NEW.venue));
  END IF;
END$$

CREATE TRIGGER ai_announcements_audit
AFTER INSERT ON announcements
FOR EACH ROW
BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'announcement.created', 'announcements', CAST(NEW.announcement_id AS CHAR),
          JSON_OBJECT('status', NEW.status, 'audience', NEW.audience, 'related_event_id', NEW.related_event_id),
          @kui_request_id, @kui_client_ip);
END$$

CREATE TRIGGER au_announcements_audit
AFTER UPDATE ON announcements
FOR EACH ROW
BEGIN
  IF OLD.status <> NEW.status OR NOT (OLD.publish_at <=> NEW.publish_at)
     OR NOT (OLD.expires_at <=> NEW.expires_at) THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'announcement.status_or_schedule_changed', 'announcements', CAST(NEW.announcement_id AS CHAR),
      JSON_OBJECT('status', OLD.status, 'publish_at', OLD.publish_at, 'expires_at', OLD.expires_at),
      JSON_OBJECT('status', NEW.status, 'publish_at', NEW.publish_at, 'expires_at', NEW.expires_at),
      @kui_request_id, @kui_client_ip);
    IF OLD.status <> NEW.status AND NEW.status = 'published' THEN
      INSERT IGNORE INTO outbox_events(event_key, aggregate_type, aggregate_id, event_payload)
      VALUES (CONCAT('announcement.published:', NEW.announcement_id), 'announcement', CAST(NEW.announcement_id AS CHAR),
              JSON_OBJECT('announcement_id', NEW.announcement_id, 'audience', NEW.audience, 'related_event_id', NEW.related_event_id));
    END IF;
  END IF;
END$$

CREATE TRIGGER ai_event_registrations_audit
AFTER INSERT ON event_registrations
FOR EACH ROW
BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'event.registration_created', 'event_registrations', CAST(NEW.event_registration_id AS CHAR),
          JSON_OBJECT('event_id', NEW.event_id, 'user_id', NEW.user_id, 'status', NEW.status), @kui_request_id, @kui_client_ip);
END$$

CREATE TRIGGER au_event_registrations_audit
AFTER UPDATE ON event_registrations
FOR EACH ROW
BEGIN
  IF OLD.status <> NEW.status THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'event.registration_status_changed', 'event_registrations', CAST(NEW.event_registration_id AS CHAR),
            JSON_OBJECT('status', OLD.status), JSON_OBJECT('status', NEW.status), @kui_request_id, @kui_client_ip);
  END IF;
END$$

CREATE TRIGGER au_content_reports_audit
AFTER UPDATE ON content_reports
FOR EACH ROW
BEGIN
  IF OLD.status <> NEW.status OR NOT (OLD.assigned_to <=> NEW.assigned_to) THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'moderation.report_updated', 'content_reports', CAST(NEW.content_report_id AS CHAR),
            JSON_OBJECT('status', OLD.status, 'assigned_to', OLD.assigned_to),
            JSON_OBJECT('status', NEW.status, 'assigned_to', NEW.assigned_to), @kui_request_id, @kui_client_ip);
  END IF;
END$$

CREATE TRIGGER au_moderation_appeals_audit
AFTER UPDATE ON moderation_appeals
FOR EACH ROW
BEGIN
  IF OLD.status <> NEW.status OR NOT (OLD.decided_by <=> NEW.decided_by) THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'moderation.appeal_decided', 'moderation_appeals', CAST(NEW.moderation_appeal_id AS CHAR),
            JSON_OBJECT('status', OLD.status), JSON_OBJECT('status', NEW.status, 'decided_by', NEW.decided_by, 'decision_note', NEW.decision_note),
            @kui_request_id, @kui_client_ip);
  END IF;
END$$

CREATE TRIGGER au_group_members_audit
AFTER UPDATE ON group_members
FOR EACH ROW
BEGIN
  IF OLD.status <> NEW.status OR OLD.member_role <> NEW.member_role THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'group.membership_changed', 'group_members', CAST(NEW.group_member_id AS CHAR),
            JSON_OBJECT('group_id', OLD.group_id, 'user_id', OLD.user_id, 'status', OLD.status, 'member_role', OLD.member_role),
            JSON_OBJECT('group_id', NEW.group_id, 'user_id', NEW.user_id, 'status', NEW.status, 'member_role', NEW.member_role),
            @kui_request_id, @kui_client_ip);
  END IF;
END$$

CREATE TRIGGER ai_event_invitations_audit
AFTER INSERT ON event_invitations
FOR EACH ROW
BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'event.invitation_created', 'event_invitations', CAST(NEW.event_invitation_id AS CHAR),
          JSON_OBJECT('event_id', NEW.event_id, 'invited_user_id', NEW.invited_user_id, 'status', NEW.status), @kui_request_id, @kui_client_ip);
END$$

CREATE TRIGGER au_event_invitations_audit
AFTER UPDATE ON event_invitations
FOR EACH ROW
BEGIN
  IF OLD.status <> NEW.status THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'event.invitation_status_changed', 'event_invitations', CAST(NEW.event_invitation_id AS CHAR),
            JSON_OBJECT('status', OLD.status), JSON_OBJECT('status', NEW.status), @kui_request_id, @kui_client_ip);
  END IF;
END$$

CREATE TRIGGER ai_group_members_audit
AFTER INSERT ON group_members
FOR EACH ROW
BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'group.member_added', 'group_members', CAST(NEW.group_member_id AS CHAR),
          JSON_OBJECT('group_id', NEW.group_id, 'user_id', NEW.user_id, 'member_role', NEW.member_role, 'status', NEW.status),
          @kui_request_id, @kui_client_ip);
END$$

CREATE TRIGGER ai_group_members_capacity
AFTER INSERT ON group_members
FOR EACH ROW
BEGIN
  UPDATE coding_groups cg
     SET cg.status = CASE
       WHEN (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = NEW.group_id AND gm.status = 'active') >= cg.team_size_limit THEN 'full'
       WHEN cg.status = 'full' THEN 'recruiting'
       ELSE cg.status END
   WHERE cg.group_id = NEW.group_id AND cg.status IN ('recruiting','full');
END$$

CREATE TRIGGER au_group_members_capacity
AFTER UPDATE ON group_members
FOR EACH ROW
BEGIN
  IF OLD.status <> NEW.status THEN
    UPDATE coding_groups cg
       SET cg.status = CASE
         WHEN (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = NEW.group_id AND gm.status = 'active') >= cg.team_size_limit THEN 'full'
         WHEN cg.status = 'full' THEN 'recruiting'
         ELSE cg.status END
     WHERE cg.group_id = NEW.group_id AND cg.status IN ('recruiting','full');
  END IF;
END$$


CREATE TRIGGER ai_email_domain_policies_audit
AFTER INSERT ON email_domain_policies
FOR EACH ROW
BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'security.email_domain_policy_created', 'email_domain_policies', CAST(NEW.domain_policy_id AS CHAR),
          JSON_OBJECT('email_domain', NEW.email_domain, 'department_id', NEW.department_id,
                      'is_allowed', NEW.is_allowed, 'requires_manual_approval', NEW.requires_manual_approval),
          @kui_request_id, @kui_client_ip);
END$$

CREATE TRIGGER au_email_domain_policies_audit
AFTER UPDATE ON email_domain_policies
FOR EACH ROW
BEGIN
  IF OLD.email_domain <> NEW.email_domain OR NOT (OLD.department_id <=> NEW.department_id)
     OR OLD.is_allowed <> NEW.is_allowed OR OLD.requires_manual_approval <> NEW.requires_manual_approval THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'security.email_domain_policy_changed', 'email_domain_policies', CAST(NEW.domain_policy_id AS CHAR),
            JSON_OBJECT('email_domain', OLD.email_domain, 'department_id', OLD.department_id,
                        'is_allowed', OLD.is_allowed, 'requires_manual_approval', OLD.requires_manual_approval),
            JSON_OBJECT('email_domain', NEW.email_domain, 'department_id', NEW.department_id,
                        'is_allowed', NEW.is_allowed, 'requires_manual_approval', NEW.requires_manual_approval),
            @kui_request_id, @kui_client_ip);
  END IF;
END$$

CREATE TRIGGER ai_user_permission_overrides_audit
AFTER INSERT ON user_permission_overrides
FOR EACH ROW
BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'rbac.permission_override_created', 'user_permission_overrides', CAST(NEW.override_id AS CHAR),
          JSON_OBJECT('user_id', NEW.user_id, 'permission_id', NEW.permission_id, 'effect', NEW.effect,
                      'reason', NEW.reason, 'expires_at', NEW.expires_at), @kui_request_id, @kui_client_ip);
END$$

CREATE TRIGGER au_user_permission_overrides_audit
AFTER UPDATE ON user_permission_overrides
FOR EACH ROW
BEGIN
  IF OLD.effect <> NEW.effect OR OLD.reason <> NEW.reason OR NOT (OLD.expires_at <=> NEW.expires_at)
     OR NOT (OLD.revoked_at <=> NEW.revoked_at) THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'rbac.permission_override_changed', 'user_permission_overrides', CAST(NEW.override_id AS CHAR),
            JSON_OBJECT('effect', OLD.effect, 'reason', OLD.reason, 'expires_at', OLD.expires_at, 'revoked_at', OLD.revoked_at),
            JSON_OBJECT('effect', NEW.effect, 'reason', NEW.reason, 'expires_at', NEW.expires_at, 'revoked_at', NEW.revoked_at),
            @kui_request_id, @kui_client_ip);
  END IF;
END$$

CREATE TRIGGER ai_site_settings_audit
AFTER INSERT ON site_settings
FOR EACH ROW
BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'config.site_setting_created', 'site_settings', NEW.setting_key,
          JSON_OBJECT('setting_value', NEW.setting_value, 'is_public', NEW.is_public), @kui_request_id, @kui_client_ip);
END$$

CREATE TRIGGER au_site_settings_audit
AFTER UPDATE ON site_settings
FOR EACH ROW
BEGIN
  IF NOT (OLD.setting_value <=> NEW.setting_value) OR OLD.is_public <> NEW.is_public THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'config.site_setting_changed', 'site_settings', NEW.setting_key,
            JSON_OBJECT('setting_value', OLD.setting_value, 'is_public', OLD.is_public),
            JSON_OBJECT('setting_value', NEW.setting_value, 'is_public', NEW.is_public),
            @kui_request_id, @kui_client_ip);
  END IF;
END$$

CREATE TRIGGER ai_feature_flags_audit
AFTER INSERT ON feature_flags
FOR EACH ROW
BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'config.feature_flag_created', 'feature_flags', NEW.feature_key,
          JSON_OBJECT('is_enabled', NEW.is_enabled, 'rollout_percent', NEW.rollout_percent), @kui_request_id, @kui_client_ip);
END$$

CREATE TRIGGER au_feature_flags_audit
AFTER UPDATE ON feature_flags
FOR EACH ROW
BEGIN
  IF OLD.is_enabled <> NEW.is_enabled OR OLD.rollout_percent <> NEW.rollout_percent THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'config.feature_flag_changed', 'feature_flags', NEW.feature_key,
            JSON_OBJECT('is_enabled', OLD.is_enabled, 'rollout_percent', OLD.rollout_percent),
            JSON_OBJECT('is_enabled', NEW.is_enabled, 'rollout_percent', NEW.rollout_percent),
            @kui_request_id, @kui_client_ip);
  END IF;
END$$

CREATE TRIGGER ai_membership_plans_audit
AFTER INSERT ON membership_plans
FOR EACH ROW
BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'membership.plan_created', 'membership_plans', CAST(NEW.membership_plan_id AS CHAR),
          JSON_OBJECT('plan_code', NEW.plan_code, 'price_amount', NEW.price_amount, 'currency', NEW.currency,
                      'duration_days', NEW.duration_days, 'is_active', NEW.is_active), @kui_request_id, @kui_client_ip);
END$$

CREATE TRIGGER au_membership_plans_audit
AFTER UPDATE ON membership_plans
FOR EACH ROW
BEGIN
  IF OLD.price_amount <> NEW.price_amount OR OLD.currency <> NEW.currency
     OR OLD.duration_days <> NEW.duration_days OR OLD.is_active <> NEW.is_active
     OR NOT (OLD.premium_features <=> NEW.premium_features) THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'membership.plan_changed', 'membership_plans', CAST(NEW.membership_plan_id AS CHAR),
            JSON_OBJECT('price_amount', OLD.price_amount, 'currency', OLD.currency, 'duration_days', OLD.duration_days,
                        'is_active', OLD.is_active, 'premium_features', OLD.premium_features),
            JSON_OBJECT('price_amount', NEW.price_amount, 'currency', NEW.currency, 'duration_days', NEW.duration_days,
                        'is_active', NEW.is_active, 'premium_features', NEW.premium_features),
            @kui_request_id, @kui_client_ip);
  END IF;
END$$

CREATE TRIGGER ai_content_reports_audit
AFTER INSERT ON content_reports
FOR EACH ROW
BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'moderation.report_submitted', 'content_reports', CAST(NEW.content_report_id AS CHAR),
          JSON_OBJECT('content_id', NEW.content_id, 'reported_by', NEW.reported_by,
                      'reason_code', NEW.reason_code, 'status', NEW.status), @kui_request_id, @kui_client_ip);
END$$

CREATE TRIGGER bu_audit_logs_immutable
BEFORE UPDATE ON audit_logs
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_logs is append-only; updates are prohibited.';
END$$

CREATE TRIGGER bd_audit_logs_immutable
BEFORE DELETE ON audit_logs
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_logs is append-only; deletes are prohibited.';
END$$

DELIMITER ;
