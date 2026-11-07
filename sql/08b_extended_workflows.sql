USE kui_club;
DELIMITER $$

-- Creates a pending subscription and payment intent; this does NOT activate membership.
CREATE PROCEDURE sp_create_membership_checkout(
  IN p_user_id BIGINT UNSIGNED,
  IN p_plan_id BIGINT UNSIGNED,
  IN p_provider_name VARCHAR(50),
  IN p_idempotency_key VARCHAR(120)
)
SQL SECURITY DEFINER
proc: BEGIN
  DECLARE v_user_status VARCHAR(24) DEFAULT NULL;
  DECLARE v_plan_active BOOLEAN DEFAULT FALSE;
  DECLARE v_amount DECIMAL(12,2) DEFAULT NULL;
  DECLARE v_currency CHAR(3) DEFAULT NULL;
  DECLARE v_membership_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_payment_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_existing_payment_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_existing_membership_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_existing_plan_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_existing_provider_name VARCHAR(50) DEFAULT NULL;
  DECLARE v_membership_feature_enabled BOOLEAN DEFAULT FALSE;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET @kui_actor_user_id = NULL; SET @kui_content_state_change = NULL; SET @kui_membership_activation = NULL; SET @kui_payment_confirmation = NULL; SET @kui_payment_reversal = NULL; SET @kui_status_change_reason = NULL; SET @kui_request_id = NULL; SET @kui_client_ip = NULL; RESIGNAL; END;
  START TRANSACTION;
  SET @kui_actor_user_id = p_user_id;
  SELECT account_status INTO v_user_status FROM users WHERE user_id = p_user_id FOR UPDATE;
  IF v_user_status IS NULL OR v_user_status <> 'active' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only active verified users can start a membership checkout.';
  END IF;
  IF p_idempotency_key IS NULL OR TRIM(p_idempotency_key) = ''
     OR p_provider_name IS NULL OR TRIM(p_provider_name) = '' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Provider name and idempotency key are required.';
  END IF;
  SELECT pt.payment_transaction_id, pt.membership_id, m.membership_plan_id, pt.provider_name
    INTO v_existing_payment_id, v_existing_membership_id, v_existing_plan_id, v_existing_provider_name
    FROM payment_transactions pt
    JOIN memberships m ON m.membership_id = pt.membership_id
   WHERE pt.user_id = p_user_id AND pt.idempotency_key = p_idempotency_key;
  IF v_existing_payment_id IS NOT NULL THEN
    IF v_existing_plan_id <> p_plan_id OR v_existing_provider_name <> p_provider_name THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Idempotency key was already used with different checkout parameters.';
    END IF;
    SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
    SELECT v_existing_payment_id AS payment_transaction_id, v_existing_membership_id AS membership_id,
           'existing_request' AS result_status;
    LEAVE proc;
  END IF;
  SELECT is_enabled INTO v_membership_feature_enabled
    FROM feature_flags WHERE feature_key = 'premium_membership';
  IF v_membership_feature_enabled IS NULL OR v_membership_feature_enabled = FALSE THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Paid KUI membership checkout is not currently enabled.';
  END IF;
  IF EXISTS (
    SELECT 1 FROM memberships m JOIN payment_transactions pt ON pt.membership_id = m.membership_id
     WHERE m.user_id = p_user_id AND m.status = 'pending' AND pt.status IN ('initiated','pending')
  ) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A membership checkout is already pending for this user.';
  END IF;
  SELECT is_active, price_amount, currency INTO v_plan_active, v_amount, v_currency
    FROM membership_plans WHERE membership_plan_id = p_plan_id FOR UPDATE;
  IF v_plan_active IS NULL OR v_plan_active = FALSE THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Membership plan is inactive or unavailable.';
  END IF;
  IF EXISTS (SELECT 1 FROM memberships WHERE user_id = p_user_id AND status = 'active' AND expires_at > UTC_TIMESTAMP(6)) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'User already has active KUI membership.';
  END IF;
  INSERT INTO memberships(user_id, membership_plan_id, status, activation_source)
  VALUES (p_user_id, p_plan_id, 'pending', 'payment');
  SET v_membership_id = LAST_INSERT_ID();
  INSERT INTO payment_transactions(membership_id, user_id, provider_name, idempotency_key, amount, currency, status)
  VALUES (v_membership_id, p_user_id, p_provider_name, p_idempotency_key, v_amount, v_currency, 'initiated');
  SET v_payment_id = LAST_INSERT_ID();
  SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT v_payment_id AS payment_transaction_id, v_membership_id AS membership_id,
         v_amount AS amount, v_currency AS currency, 'created' AS result_status;
END$$

-- The backend calls this after creating the checkout with the selected payment provider.
CREATE PROCEDURE sp_record_provider_checkout(
  IN p_payment_transaction_id BIGINT UNSIGNED,
  IN p_user_id BIGINT UNSIGNED,
  IN p_provider_reference VARCHAR(160),
  IN p_checkout_reference VARCHAR(160)
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_status VARCHAR(20) DEFAULT NULL;
  DECLARE v_existing_reference VARCHAR(160) DEFAULT NULL;
  DECLARE v_existing_checkout_reference VARCHAR(160) DEFAULT NULL;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET @kui_actor_user_id = NULL; SET @kui_content_state_change = NULL; SET @kui_membership_activation = NULL; SET @kui_payment_confirmation = NULL; SET @kui_payment_reversal = NULL; SET @kui_status_change_reason = NULL; SET @kui_request_id = NULL; SET @kui_client_ip = NULL; RESIGNAL; END;
  START TRANSACTION;
  SET @kui_actor_user_id = p_user_id;
  SELECT status, provider_reference, checkout_reference
    INTO v_status, v_existing_reference, v_existing_checkout_reference
    FROM payment_transactions
   WHERE payment_transaction_id = p_payment_transaction_id AND user_id = p_user_id
   FOR UPDATE;
  IF v_status IS NULL OR v_status NOT IN ('initiated','pending') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Payment is not awaiting provider checkout details.';
  END IF;
  IF p_provider_reference IS NULL OR p_provider_reference = '' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Provider reference is required.';
  END IF;
  IF v_existing_reference IS NOT NULL AND v_existing_reference <> p_provider_reference THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A different provider reference is already attached to this payment.';
  END IF;
  IF v_existing_checkout_reference IS NOT NULL
     AND (p_checkout_reference IS NULL OR v_existing_checkout_reference <> p_checkout_reference) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A different checkout reference is already attached to this payment.';
  END IF;
  UPDATE payment_transactions
     SET provider_reference = p_provider_reference, checkout_reference = p_checkout_reference, status = 'pending'
   WHERE payment_transaction_id = p_payment_transaction_id;
  SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT p_payment_transaction_id AS payment_transaction_id, 'pending' AS payment_status;
END$$

CREATE PROCEDURE sp_create_coding_group(
  IN p_creator_id BIGINT UNSIGNED,
  IN p_group_name VARCHAR(180),
  IN p_slug VARCHAR(200),
  IN p_objective MEDIUMTEXT,
  IN p_description MEDIUMTEXT,
  IN p_team_size_limit SMALLINT UNSIGNED,
  IN p_visibility VARCHAR(16)
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_allowed INT DEFAULT 0;
  DECLARE v_group_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET @kui_actor_user_id = NULL; SET @kui_content_state_change = NULL; SET @kui_membership_activation = NULL; SET @kui_payment_confirmation = NULL; SET @kui_payment_reversal = NULL; SET @kui_status_change_reason = NULL; SET @kui_request_id = NULL; SET @kui_client_ip = NULL; RESIGNAL; END;
  START TRANSACTION;
  SET @kui_actor_user_id = p_creator_id;
  SELECT COUNT(*) INTO v_allowed FROM v_user_effective_permissions
   WHERE user_id = p_creator_id AND permission_key = 'groups.create';
  IF v_allowed = 0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Actor does not have groups.create permission.'; END IF;
  IF p_team_size_limit < 1 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Group team size must be at least one.'; END IF;
  INSERT INTO coding_groups(created_by, leader_id, group_name, slug, objective, description, team_size_limit, status, visibility)
  VALUES (p_creator_id, p_creator_id, p_group_name, p_slug, p_objective, p_description, p_team_size_limit, 'recruiting', p_visibility);
  SET v_group_id = LAST_INSERT_ID();
  INSERT INTO group_members(group_id, user_id, member_role, status, added_by)
  VALUES (v_group_id, p_creator_id, 'leader', 'active', p_creator_id);
  SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT group_id, status AS group_status FROM coding_groups WHERE group_id = v_group_id;
END$$

CREATE PROCEDURE sp_respond_to_idea_invitation(
  IN p_invitation_id BIGINT UNSIGNED,
  IN p_invited_user_id BIGINT UNSIGNED,
  IN p_response VARCHAR(12)
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_idea_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_status VARCHAR(20) DEFAULT NULL;
  DECLARE v_collaboration_status VARCHAR(24) DEFAULT NULL;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET @kui_actor_user_id = NULL; SET @kui_content_state_change = NULL; SET @kui_membership_activation = NULL; SET @kui_payment_confirmation = NULL; SET @kui_payment_reversal = NULL; SET @kui_status_change_reason = NULL; SET @kui_request_id = NULL; SET @kui_client_ip = NULL; RESIGNAL; END;
  IF p_response NOT IN ('accept','decline') THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Response must be accept or decline.'; END IF;
  START TRANSACTION;
  SET @kui_actor_user_id = p_invited_user_id;
  SELECT idea_id, status INTO v_idea_id, v_status
    FROM idea_invitations WHERE invitation_id = p_invitation_id AND invited_user_id = p_invited_user_id FOR UPDATE;
  IF v_idea_id IS NULL OR v_status <> 'pending' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pending invitation for this user was not found.';
  END IF;
  SELECT collaboration_status INTO v_collaboration_status FROM project_ideas WHERE content_id = v_idea_id FOR UPDATE;
  IF p_response = 'accept' THEN
    IF v_collaboration_status NOT IN ('open','in_progress') THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This project idea is no longer accepting collaborators.';
    END IF;
    INSERT INTO idea_collaborators(idea_id, user_id, source_invitation_id, status)
    VALUES (v_idea_id, p_invited_user_id, p_invitation_id, 'active');
    UPDATE idea_invitations SET status = 'accepted', responded_at = UTC_TIMESTAMP(6) WHERE invitation_id = p_invitation_id;
    UPDATE project_ideas SET collaboration_status = 'in_progress'
     WHERE content_id = v_idea_id AND collaboration_status = 'open';
  ELSE
    UPDATE idea_invitations SET status = 'declined', responded_at = UTC_TIMESTAMP(6) WHERE invitation_id = p_invitation_id;
  END IF;
  SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT p_invitation_id AS invitation_id, p_response AS response;
END$$

CREATE PROCEDURE sp_accept_question_answer(
  IN p_question_id BIGINT UNSIGNED,
  IN p_answer_id BIGINT UNSIGNED,
  IN p_actor_id BIGINT UNSIGNED
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_question_owner BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_answer_question BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_allowed INT DEFAULT 0;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET @kui_actor_user_id = NULL; SET @kui_content_state_change = NULL; SET @kui_membership_activation = NULL; SET @kui_payment_confirmation = NULL; SET @kui_payment_reversal = NULL; SET @kui_status_change_reason = NULL; SET @kui_request_id = NULL; SET @kui_client_ip = NULL; RESIGNAL; END;
  START TRANSACTION;
  SET @kui_actor_user_id = p_actor_id;
  SELECT ci.owner_id INTO v_question_owner
    FROM questions q JOIN content_items ci ON ci.content_id = q.content_id
   WHERE q.content_id = p_question_id FOR UPDATE;
  SELECT question_id INTO v_answer_question FROM answers WHERE content_id = p_answer_id FOR UPDATE;
  SELECT COUNT(*) INTO v_allowed FROM v_user_effective_permissions
   WHERE user_id = p_actor_id AND permission_key = 'qna.manage_any';
  IF v_question_owner IS NULL OR v_answer_question IS NULL OR v_answer_question <> p_question_id THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Answer does not belong to the specified question.';
  END IF;
  IF p_actor_id <> v_question_owner AND v_allowed = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only the question owner or an authorized Q&A administrator may accept an answer.';
  END IF;
  UPDATE answers SET is_accepted = FALSE, accepted_at = NULL WHERE question_id = p_question_id;
  UPDATE answers SET is_accepted = TRUE, accepted_at = UTC_TIMESTAMP(6) WHERE content_id = p_answer_id;
  UPDATE questions SET accepted_answer_id = p_answer_id WHERE content_id = p_question_id;
  SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT p_question_id AS question_id, p_answer_id AS accepted_answer_id;
END$$

CREATE PROCEDURE sp_rate_project(
  IN p_project_id BIGINT UNSIGNED,
  IN p_rater_id BIGINT UNSIGNED,
  IN p_score TINYINT UNSIGNED,
  IN p_feedback VARCHAR(2000)
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_owner_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_is_published BOOLEAN DEFAULT FALSE;
  DECLARE v_allowed INT DEFAULT 0;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET @kui_actor_user_id = NULL; SET @kui_content_state_change = NULL; SET @kui_membership_activation = NULL; SET @kui_payment_confirmation = NULL; SET @kui_payment_reversal = NULL; SET @kui_status_change_reason = NULL; SET @kui_request_id = NULL; SET @kui_client_ip = NULL; RESIGNAL; END;
  START TRANSACTION;
  SET @kui_actor_user_id = p_rater_id;
  SELECT owner_id, (lifecycle_status = 'published' AND visibility = 'public')
    INTO v_owner_id, v_is_published
    FROM content_items WHERE content_id = p_project_id AND content_type = 'project' FOR UPDATE;
  SELECT COUNT(*) INTO v_allowed FROM v_user_effective_permissions WHERE user_id = p_rater_id AND permission_key = 'projects.rate';
  IF v_owner_id IS NULL OR v_is_published = FALSE THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only published public projects can be rated.'; END IF;
  IF v_owner_id = p_rater_id THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Project owners cannot rate their own projects.'; END IF;
  IF v_allowed = 0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Actor does not have projects.rate permission.'; END IF;
  IF p_score < 1 OR p_score > 5 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Rating must be between 1 and 5.'; END IF;
  INSERT INTO project_ratings(project_id, rater_id, score, feedback, rating_status)
  VALUES (p_project_id, p_rater_id, p_score, p_feedback, 'active')
  ON DUPLICATE KEY UPDATE score = VALUES(score), feedback = VALUES(feedback), rating_status = 'active', updated_at = UTC_TIMESTAMP(6);
  SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT p_project_id AS project_id, p_score AS score;
END$$

CREATE PROCEDURE sp_publish_event(
  IN p_event_id BIGINT UNSIGNED,
  IN p_actor_id BIGINT UNSIGNED
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_allowed INT DEFAULT 0;
  DECLARE v_status VARCHAR(20) DEFAULT NULL;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET @kui_actor_user_id = NULL; SET @kui_content_state_change = NULL; SET @kui_membership_activation = NULL; SET @kui_payment_confirmation = NULL; SET @kui_payment_reversal = NULL; SET @kui_status_change_reason = NULL; SET @kui_request_id = NULL; SET @kui_client_ip = NULL; RESIGNAL; END;
  START TRANSACTION;
  SET @kui_actor_user_id = p_actor_id;
  SELECT status INTO v_status FROM events WHERE event_id = p_event_id FOR UPDATE;
  IF v_status IS NULL OR v_status <> 'draft' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only draft events can be published.'; END IF;
  SELECT COUNT(*) INTO v_allowed FROM v_user_effective_permissions WHERE user_id = p_actor_id AND permission_key = 'events.manage';
  IF v_allowed = 0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Actor does not have events.manage permission.'; END IF;
  UPDATE events SET status = 'published', published_at = UTC_TIMESTAMP(6), updated_by = p_actor_id WHERE event_id = p_event_id;
  SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT p_event_id AS event_id, 'published' AS event_status;
END$$

CREATE PROCEDURE sp_cancel_event(
  IN p_event_id BIGINT UNSIGNED,
  IN p_actor_id BIGINT UNSIGNED,
  IN p_reason VARCHAR(1000)
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_allowed INT DEFAULT 0;
  DECLARE v_status VARCHAR(20) DEFAULT NULL;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET @kui_actor_user_id = NULL; SET @kui_content_state_change = NULL; SET @kui_membership_activation = NULL; SET @kui_payment_confirmation = NULL; SET @kui_payment_reversal = NULL; SET @kui_status_change_reason = NULL; SET @kui_request_id = NULL; SET @kui_client_ip = NULL; RESIGNAL; END;
  START TRANSACTION;
  SET @kui_actor_user_id = p_actor_id;
  SELECT status INTO v_status FROM events WHERE event_id = p_event_id FOR UPDATE;
  IF v_status IS NULL OR v_status IN ('cancelled','completed','archived') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Event cannot be cancelled in its current state.';
  END IF;
  SELECT COUNT(*) INTO v_allowed FROM v_user_effective_permissions WHERE user_id = p_actor_id AND permission_key = 'events.manage';
  IF v_allowed = 0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Actor does not have events.manage permission.'; END IF;
  UPDATE events SET status = 'cancelled', cancelled_at = UTC_TIMESTAMP(6), cancellation_reason = p_reason,
                    updated_by = p_actor_id, registration_enabled = FALSE WHERE event_id = p_event_id;
  UPDATE event_registrations SET status = 'cancelled', cancelled_at = UTC_TIMESTAMP(6)
   WHERE event_id = p_event_id AND status IN ('registered','waitlisted');
  SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT p_event_id AS event_id, 'cancelled' AS event_status;
END$$

CREATE PROCEDURE sp_submit_content_report(
  IN p_content_id BIGINT UNSIGNED,
  IN p_reporter_id BIGINT UNSIGNED,
  IN p_reason_code VARCHAR(50),
  IN p_details VARCHAR(2000)
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_owner_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_report_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET @kui_actor_user_id = NULL; SET @kui_content_state_change = NULL; SET @kui_membership_activation = NULL; SET @kui_payment_confirmation = NULL; SET @kui_payment_reversal = NULL; SET @kui_status_change_reason = NULL; SET @kui_request_id = NULL; SET @kui_client_ip = NULL; RESIGNAL; END;
  START TRANSACTION;
  SET @kui_actor_user_id = p_reporter_id;
  SELECT owner_id INTO v_owner_id FROM content_items WHERE content_id = p_content_id AND deleted_at IS NULL FOR UPDATE;
  IF v_owner_id IS NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Reportable content was not found.'; END IF;
  IF v_owner_id = p_reporter_id THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Users cannot report their own content.'; END IF;
  INSERT INTO content_reports(content_id, reported_by, reason_code, details)
  VALUES (p_content_id, p_reporter_id, p_reason_code, p_details);
  SET v_report_id = LAST_INSERT_ID();
  INSERT INTO outbox_events(event_key, aggregate_type, aggregate_id, event_payload)
  VALUES (CONCAT('content.report.created:', v_report_id), 'content_report', CAST(v_report_id AS CHAR),
          JSON_OBJECT('content_id', p_content_id, 'report_id', v_report_id, 'reporter_id', p_reporter_id));
  SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT v_report_id AS content_report_id, 'submitted' AS report_status;
END$$

CREATE PROCEDURE sp_open_moderation_appeal(
  IN p_report_id BIGINT UNSIGNED,
  IN p_appellant_id BIGINT UNSIGNED,
  IN p_reason MEDIUMTEXT
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_owner_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_report_status VARCHAR(20) DEFAULT NULL;
  DECLARE v_appeal_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET @kui_actor_user_id = NULL; SET @kui_content_state_change = NULL; SET @kui_membership_activation = NULL; SET @kui_payment_confirmation = NULL; SET @kui_payment_reversal = NULL; SET @kui_status_change_reason = NULL; SET @kui_request_id = NULL; SET @kui_client_ip = NULL; RESIGNAL; END;
  START TRANSACTION;
  SET @kui_actor_user_id = p_appellant_id;
  SELECT ci.owner_id, cr.status INTO v_owner_id, v_report_status
    FROM content_reports cr JOIN content_items ci ON ci.content_id = cr.content_id
   WHERE cr.content_report_id = p_report_id FOR UPDATE;
  IF v_owner_id IS NULL OR v_owner_id <> p_appellant_id OR v_report_status NOT IN ('resolved','dismissed') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only the content owner may appeal a resolved or dismissed report.';
  END IF;
  INSERT INTO moderation_appeals(content_report_id, appellant_id, reason, status)
  VALUES (p_report_id, p_appellant_id, p_reason, 'submitted');
  SET v_appeal_id = LAST_INSERT_ID();
  INSERT INTO outbox_events(event_key, aggregate_type, aggregate_id, event_payload)
  VALUES (CONCAT('moderation.appeal.created:', v_appeal_id), 'moderation_appeal', CAST(v_appeal_id AS CHAR),
          JSON_OBJECT('report_id', p_report_id, 'appeal_id', v_appeal_id, 'appellant_id', p_appellant_id));
  SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT v_appeal_id AS moderation_appeal_id, 'submitted' AS appeal_status;
END$$

CREATE PROCEDURE sp_decide_moderation_appeal(
  IN p_appeal_id BIGINT UNSIGNED,
  IN p_decider_id BIGINT UNSIGNED,
  IN p_decision VARCHAR(12),
  IN p_decision_note VARCHAR(2000)
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_report_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_content_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_appeal_status VARCHAR(20) DEFAULT NULL;
  DECLARE v_current_content_status VARCHAR(24) DEFAULT NULL;
  DECLARE v_original_status VARCHAR(24) DEFAULT NULL;
  DECLARE v_allowed INT DEFAULT 0;
  DECLARE v_unclean INT DEFAULT 0;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET @kui_actor_user_id = NULL; SET @kui_content_state_change = NULL; SET @kui_membership_activation = NULL; SET @kui_payment_confirmation = NULL; SET @kui_payment_reversal = NULL; SET @kui_status_change_reason = NULL; SET @kui_request_id = NULL; SET @kui_client_ip = NULL; RESIGNAL; END;
  IF p_decision NOT IN ('upheld','overturned') THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Decision must be upheld or overturned.'; END IF;
  START TRANSACTION;
  SET @kui_actor_user_id = p_decider_id;
  SELECT ma.content_report_id, ma.status, cr.content_id
    INTO v_report_id, v_appeal_status, v_content_id
    FROM moderation_appeals ma JOIN content_reports cr ON cr.content_report_id = ma.content_report_id
   WHERE ma.moderation_appeal_id = p_appeal_id FOR UPDATE;
  IF v_report_id IS NULL OR v_appeal_status NOT IN ('submitted','under_review') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pending moderation appeal not found.';
  END IF;
  SELECT COUNT(*) INTO v_allowed FROM v_user_effective_permissions
   WHERE user_id = p_decider_id AND permission_key = 'moderation.review';
  IF v_allowed = 0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Actor does not have moderation.review permission.'; END IF;
  IF p_decision = 'overturned' THEN
    SELECT lifecycle_status INTO v_current_content_status FROM content_items WHERE content_id = v_content_id FOR UPDATE;
    SELECT previous_status INTO v_original_status FROM moderation_actions
     WHERE content_report_id = v_report_id ORDER BY created_at DESC, moderation_action_id DESC LIMIT 1;
    SET v_original_status = COALESCE(v_original_status, 'published');
    IF v_original_status = 'published' THEN
      SELECT COUNT(*) INTO v_unclean FROM content_attachments
       WHERE content_id = v_content_id AND (scan_status NOT IN ('clean','not_required') OR storage_status <> 'available' OR deleted_at IS NOT NULL);
      IF v_unclean > 0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Appeal cannot restore content while an attachment is unsafe or unavailable.'; END IF;
    END IF;
    SET @kui_content_state_change = 1;
    UPDATE content_items SET lifecycle_status = v_original_status WHERE content_id = v_content_id;
    SET @kui_content_state_change = 0;
    INSERT INTO moderation_actions(content_id, content_report_id, actor_id, action, previous_status, new_status, notes)
    VALUES (v_content_id, v_report_id, p_decider_id, 'restore', v_current_content_status, v_original_status, p_decision_note);
  END IF;
  UPDATE moderation_appeals SET status = p_decision, decided_by = p_decider_id,
         decision_note = p_decision_note, decided_at = UTC_TIMESTAMP(6)
   WHERE moderation_appeal_id = p_appeal_id;
  SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT p_appeal_id AS moderation_appeal_id, p_decision AS appeal_decision;
END$$

DELIMITER ;
