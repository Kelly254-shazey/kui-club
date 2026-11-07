USE kui_club;
DELIMITER $$

-- One-time password reset. The application validates the request and supplies a strong password hash.
-- Plaintext passwords and raw reset tokens must never be sent to or stored in this database.
CREATE PROCEDURE sp_reset_password_with_token(
  IN p_token_hash CHAR(64),
  IN p_new_password_hash VARCHAR(255)
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_user_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_account_status VARCHAR(24) DEFAULT NULL;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET @kui_actor_user_id = NULL;
    SET @kui_content_state_change = NULL;
    SET @kui_membership_activation = NULL;
    SET @kui_payment_confirmation = NULL;
    SET @kui_payment_reversal = NULL;
    SET @kui_status_change_reason = NULL;
    SET @kui_request_id = NULL;
    SET @kui_client_ip = NULL;
    RESIGNAL;
  END;
  IF p_new_password_hash IS NULL OR p_new_password_hash = '' OR p_token_hash IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A new password hash and reset token hash are required.';
  END IF;
  START TRANSACTION;
  SET @kui_actor_user_id = NULL;
  SELECT user_id INTO v_user_id
    FROM auth_tokens
   WHERE token_hash = p_token_hash
     AND token_purpose = 'password_reset'
     AND consumed_at IS NULL
     AND expires_at > UTC_TIMESTAMP(6)
   FOR UPDATE;
  IF v_user_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Password reset token is invalid, expired or already used.';
  END IF;
  SELECT account_status INTO v_account_status FROM users WHERE user_id = v_user_id FOR UPDATE;
  IF v_account_status IS NULL OR v_account_status IN ('deactivated','deleted') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This account cannot reset its password.';
  END IF;
  UPDATE auth_tokens SET consumed_at = UTC_TIMESTAMP(6) WHERE token_hash = p_token_hash;
  SET @kui_actor_user_id = v_user_id;
  UPDATE users SET password_hash = p_new_password_hash WHERE user_id = v_user_id;
  UPDATE user_sessions
     SET revoked_at = UTC_TIMESTAMP(6), revoke_reason = 'password_reset'
   WHERE user_id = v_user_id AND revoked_at IS NULL;
  INSERT INTO security_events(user_id, event_type, outcome)
  VALUES (v_user_id, 'password_reset', 'success');
  SET @kui_actor_user_id = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT v_user_id AS user_id, 'password_reset' AS result_status;
END$$

-- Account status changes are auditable and centrally guarded.
-- Allowed operational states: active, suspended, deactivated. Deleted accounts are not reactivated here.
CREATE PROCEDURE sp_set_user_account_status(
  IN p_user_id BIGINT UNSIGNED,
  IN p_actor_id BIGINT UNSIGNED,
  IN p_new_status VARCHAR(24),
  IN p_reason VARCHAR(1000)
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_old_status VARCHAR(24) DEFAULT NULL;
  DECLARE v_verified_at DATETIME(6) DEFAULT NULL;
  DECLARE v_allowed INT DEFAULT 0;
  DECLARE v_privileged_allowed INT DEFAULT 0;
  DECLARE v_target_is_super_admin INT DEFAULT 0;
  DECLARE v_target_is_admin INT DEFAULT 0;
  DECLARE v_other_active_super_admins INT DEFAULT 0;
  DECLARE v_super_admin_role_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET @kui_actor_user_id = NULL;
    SET @kui_status_change_reason = NULL;
    SET @kui_request_id = NULL;
    SET @kui_client_ip = NULL;
    RESIGNAL;
  END;
  IF p_new_status IS NULL OR p_new_status NOT IN ('active','suspended','deactivated') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'New account status must be active, suspended or deactivated.';
  END IF;
  IF p_reason IS NULL OR TRIM(p_reason) = '' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A reason is required for account status changes.';
  END IF;
  IF p_actor_id IS NULL OR p_actor_id = p_user_id THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A different authenticated administrator must perform this account status change.';
  END IF;
  START TRANSACTION;
  SET @kui_actor_user_id = NULL;
  SELECT account_status, email_verified_at INTO v_old_status, v_verified_at
    FROM users WHERE user_id = p_user_id FOR UPDATE;
  IF v_old_status IS NULL OR v_old_status = 'deleted' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Account not found or permanently marked deleted.';
  END IF;
  IF p_new_status = 'active' AND v_verified_at IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'An account must have a verified email before activation.';
  END IF;
  SELECT COUNT(*) INTO v_allowed FROM v_user_effective_permissions
   WHERE user_id = p_actor_id AND permission_key = 'users.manage';
  IF v_allowed = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Actor does not have users.manage permission.';
  END IF;
  SELECT COUNT(*) INTO v_target_is_super_admin
    FROM user_roles ur JOIN roles r ON r.role_id = ur.role_id
   WHERE ur.user_id = p_user_id AND r.role_key = 'super_admin'
     AND ur.revoked_at IS NULL AND (ur.expires_at IS NULL OR ur.expires_at > UTC_TIMESTAMP(6));
  SELECT COUNT(*) INTO v_target_is_admin
    FROM user_roles ur JOIN roles r ON r.role_id = ur.role_id
   WHERE ur.user_id = p_user_id AND r.role_key = 'admin'
     AND ur.revoked_at IS NULL AND (ur.expires_at IS NULL OR ur.expires_at > UTC_TIMESTAMP(6));
  IF v_target_is_super_admin > 0 OR v_target_is_admin > 0 THEN
    SELECT COUNT(*) INTO v_privileged_allowed FROM v_user_effective_permissions
     WHERE user_id = p_actor_id AND permission_key = 'rbac.assign_privileged';
    IF v_privileged_allowed = 0 THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only a super administrator may change an administrator account status.';
    END IF;
  END IF;
  IF v_target_is_super_admin > 0 THEN
    IF p_new_status <> 'active' AND v_old_status = 'active' THEN
      -- Serialize this check against concurrent super-admin suspensions/deactivations.
      SELECT role_id INTO v_super_admin_role_id FROM roles WHERE role_key = 'super_admin' FOR UPDATE;
      SELECT COUNT(*) INTO v_other_active_super_admins
        FROM user_roles ur JOIN roles r ON r.role_id = ur.role_id
        JOIN users u ON u.user_id = ur.user_id
       WHERE r.role_key = 'super_admin' AND ur.revoked_at IS NULL
         AND (ur.expires_at IS NULL OR ur.expires_at > UTC_TIMESTAMP(6))
         AND u.account_status = 'active' AND u.user_id <> p_user_id;
      IF v_other_active_super_admins = 0 THEN
        SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'The final active super administrator cannot be suspended or deactivated.';
      END IF;
    END IF;
  END IF;
  SET @kui_actor_user_id = p_actor_id;
  SET @kui_status_change_reason = p_reason;
  UPDATE users
     SET account_status = p_new_status,
         suspended_at = CASE WHEN p_new_status = 'suspended' THEN UTC_TIMESTAMP(6) ELSE NULL END,
         deactivated_at = CASE WHEN p_new_status = 'deactivated' THEN UTC_TIMESTAMP(6) ELSE NULL END
   WHERE user_id = p_user_id;
  SET @kui_actor_user_id = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT p_user_id AS user_id, v_old_status AS previous_status, p_new_status AS account_status;
END$$


-- DBA-ONLY: establish the first super administrator after a verified user exists.
-- Do not grant EXECUTE on this procedure to the application database account.
CREATE PROCEDURE sp_bootstrap_first_super_admin(
  IN p_user_id BIGINT UNSIGNED
)
SQL SECURITY DEFINER
proc: BEGIN
  DECLARE v_lock INT DEFAULT 0;
  DECLARE v_existing INT DEFAULT 0;
  DECLARE v_role_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_user_status VARCHAR(24) DEFAULT NULL;
  DECLARE v_verified_at DATETIME(6) DEFAULT NULL;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    IF v_lock = 1 THEN
      DO RELEASE_LOCK('kui.bootstrap.first_super_admin');
    END IF;
    RESIGNAL;
  END;
  SELECT GET_LOCK('kui.bootstrap.first_super_admin', 15) INTO v_lock;
  IF v_lock <> 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Could not acquire the super-admin bootstrap lock.';
  END IF;
  START TRANSACTION;
  SELECT account_status, email_verified_at INTO v_user_status, v_verified_at
    FROM users WHERE user_id = p_user_id FOR UPDATE;
  IF v_user_status <> 'active' OR v_verified_at IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Bootstrap target must be an active user with verified email.';
  END IF;
  SELECT COUNT(*) INTO v_existing
    FROM user_roles ur JOIN roles r ON r.role_id = ur.role_id
   WHERE r.role_key = 'super_admin' AND ur.revoked_at IS NULL
     AND (ur.expires_at IS NULL OR ur.expires_at > UTC_TIMESTAMP(6));
  IF v_existing > 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A super administrator already exists; bootstrap is permanently closed.';
  END IF;
  SELECT role_id INTO v_role_id FROM roles WHERE role_key = 'super_admin';
  IF v_role_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'The super_admin role seed is missing.';
  END IF;
  INSERT INTO user_roles(user_id, role_id, assigned_by)
  VALUES (p_user_id, v_role_id, NULL);
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data)
  VALUES (NULL, 'rbac.first_super_admin_bootstrap', 'users', CAST(p_user_id AS CHAR),
          JSON_OBJECT('role_key','super_admin','bootstrap','dba_only'));
  COMMIT;
  DO RELEASE_LOCK('kui.bootstrap.first_super_admin');
  SELECT p_user_id AS user_id, 'super_admin' AS assigned_role;
  LEAVE proc;
END$$


-- Create an invitation for private club events. Only event managers may invite participants.
CREATE PROCEDURE sp_invite_user_to_event(
  IN p_event_id BIGINT UNSIGNED,
  IN p_invited_user_id BIGINT UNSIGNED,
  IN p_actor_id BIGINT UNSIGNED,
  IN p_message VARCHAR(1500)
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_event_status VARCHAR(20) DEFAULT NULL;
  DECLARE v_invited_status VARCHAR(24) DEFAULT NULL;
  DECLARE v_allowed INT DEFAULT 0;
  DECLARE v_invitation_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET @kui_actor_user_id = NULL;
    SET @kui_content_state_change = NULL;
    SET @kui_membership_activation = NULL;
    SET @kui_payment_confirmation = NULL;
    SET @kui_payment_reversal = NULL;
    SET @kui_status_change_reason = NULL;
    SET @kui_request_id = NULL;
    SET @kui_client_ip = NULL;
    RESIGNAL;
  END;
  START TRANSACTION;
  SET @kui_actor_user_id = p_actor_id;
  SELECT status INTO v_event_status FROM events WHERE event_id = p_event_id FOR UPDATE;
  SELECT account_status INTO v_invited_status FROM users WHERE user_id = p_invited_user_id FOR UPDATE;
  IF v_event_status IS NULL OR v_event_status IN ('cancelled','completed','archived') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Event is not available for invitations.';
  END IF;
  IF v_invited_status IS NULL OR v_invited_status <> 'active' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only active users can be invited to an event.';
  END IF;
  SELECT COUNT(*) INTO v_allowed FROM v_user_effective_permissions
   WHERE user_id = p_actor_id AND permission_key = 'events.manage';
  IF v_allowed = 0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Actor does not have events.manage permission.'; END IF;
  INSERT INTO event_invitations(event_id, invited_user_id, invited_by, invitation_message)
  VALUES (p_event_id, p_invited_user_id, p_actor_id, p_message);
  SET v_invitation_id = LAST_INSERT_ID();
  INSERT INTO notifications(user_id, notification_type, title, body, source_type, source_id, deduplication_key)
  VALUES (p_invited_user_id, 'event.invitation', 'You have been invited to a KUI event',
          COALESCE(p_message, 'A club administrator has invited you to an event.'),
          'event_invitation', v_invitation_id, CONCAT('event_invitation:', v_invitation_id));
  INSERT INTO outbox_events(event_key, aggregate_type, aggregate_id, event_payload)
  VALUES (CONCAT('event.invitation.created:', v_invitation_id), 'event_invitation', CAST(v_invitation_id AS CHAR),
          JSON_OBJECT('invitation_id', v_invitation_id, 'event_id', p_event_id, 'user_id', p_invited_user_id));
  SET @kui_actor_user_id = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT v_invitation_id AS event_invitation_id, 'pending' AS invitation_status;
END$$

CREATE PROCEDURE sp_respond_to_event_invitation(
  IN p_invitation_id BIGINT UNSIGNED,
  IN p_user_id BIGINT UNSIGNED,
  IN p_response VARCHAR(12)
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_event_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_inviter_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_status VARCHAR(20) DEFAULT NULL;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET @kui_actor_user_id = NULL;
    SET @kui_content_state_change = NULL;
    SET @kui_membership_activation = NULL;
    SET @kui_payment_confirmation = NULL;
    SET @kui_payment_reversal = NULL;
    SET @kui_status_change_reason = NULL;
    SET @kui_request_id = NULL;
    SET @kui_client_ip = NULL;
    RESIGNAL;
  END;
  IF p_response IS NULL OR p_response NOT IN ('accept','decline') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Invitation response must be accept or decline.';
  END IF;
  START TRANSACTION;
  SET @kui_actor_user_id = p_user_id;
  SELECT event_id, invited_by, status INTO v_event_id, v_inviter_id, v_status
    FROM event_invitations
   WHERE event_invitation_id = p_invitation_id AND invited_user_id = p_user_id FOR UPDATE;
  IF v_event_id IS NULL OR v_status <> 'pending' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pending invitation for this user was not found.';
  END IF;
  UPDATE event_invitations
     SET status = CASE WHEN p_response = 'accept' THEN 'accepted' ELSE 'declined' END,
         responded_at = UTC_TIMESTAMP(6)
   WHERE event_invitation_id = p_invitation_id;
  INSERT INTO notifications(user_id, notification_type, title, body, source_type, source_id, deduplication_key)
  VALUES (v_inviter_id, 'event.invitation_response', 'Event invitation response',
          CONCAT('A participant has ', CASE WHEN p_response = 'accept' THEN 'accepted' ELSE 'declined' END, ' the event invitation.'),
          'event_invitation', p_invitation_id, CONCAT('event_invitation_response:', p_invitation_id));
  INSERT INTO outbox_events(event_key, aggregate_type, aggregate_id, event_payload)
  VALUES (CONCAT('event.invitation.responded:', p_invitation_id), 'event_invitation', CAST(p_invitation_id AS CHAR),
          JSON_OBJECT('invitation_id', p_invitation_id, 'event_id', v_event_id, 'user_id', p_user_id, 'response', p_response));
  SET @kui_actor_user_id = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT p_invitation_id AS event_invitation_id,
         CASE WHEN p_response = 'accept' THEN 'accepted' ELSE 'declined' END AS invitation_status;
END$$

-- Transfer coding-group leadership without allowing an old leader to leave the group orphaned.
CREATE PROCEDURE sp_transfer_group_leadership(
  IN p_group_id BIGINT UNSIGNED,
  IN p_current_leader_id BIGINT UNSIGNED,
  IN p_new_leader_id BIGINT UNSIGNED
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_actual_leader_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_new_member_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_allowed INT DEFAULT 0;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET @kui_actor_user_id = NULL;
    SET @kui_content_state_change = NULL;
    SET @kui_membership_activation = NULL;
    SET @kui_payment_confirmation = NULL;
    SET @kui_payment_reversal = NULL;
    SET @kui_status_change_reason = NULL;
    SET @kui_request_id = NULL;
    SET @kui_client_ip = NULL;
    RESIGNAL;
  END;
  START TRANSACTION;
  SET @kui_actor_user_id = p_current_leader_id;
  SELECT leader_id INTO v_actual_leader_id FROM coding_groups WHERE group_id = p_group_id FOR UPDATE;
  IF v_actual_leader_id IS NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Coding group was not found.'; END IF;
  SELECT group_member_id INTO v_new_member_id FROM group_members
   WHERE group_id = p_group_id AND user_id = p_new_leader_id AND status = 'active' FOR UPDATE;
  IF v_new_member_id IS NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'The new leader must already be an active group member.'; END IF;
  SELECT COUNT(*) INTO v_allowed FROM v_user_effective_permissions
   WHERE user_id = p_current_leader_id AND permission_key = 'groups.manage_any';
  IF p_current_leader_id <> v_actual_leader_id AND v_allowed = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only the current group leader or a platform group administrator can transfer leadership.';
  END IF;
  IF p_new_leader_id = v_actual_leader_id THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'The selected user is already the group leader.';
  END IF;
  UPDATE group_members SET member_role = 'member'
   WHERE group_id = p_group_id AND user_id = v_actual_leader_id AND status = 'active';
  UPDATE group_members SET member_role = 'leader'
   WHERE group_id = p_group_id AND user_id = p_new_leader_id AND status = 'active';
  UPDATE coding_groups SET leader_id = p_new_leader_id WHERE group_id = p_group_id;
  INSERT INTO notifications(user_id, notification_type, title, body, source_type, source_id, deduplication_key)
  VALUES (p_new_leader_id, 'group.leadership_assigned', 'You are now the group leader',
          'You have been assigned leadership of a KUI coding group.', 'coding_group', p_group_id,
          CONCAT('group.leader:', p_group_id, ':', p_new_leader_id));
  INSERT INTO outbox_events(event_key, aggregate_type, aggregate_id, event_payload)
  VALUES (CONCAT('group.leadership.transferred:', p_group_id, ':', DATE_FORMAT(UTC_TIMESTAMP(6), '%Y%m%d%H%i%s%f')),
          'coding_group', CAST(p_group_id AS CHAR), JSON_OBJECT('group_id', p_group_id, 'old_leader_id', v_actual_leader_id, 'new_leader_id', p_new_leader_id));
  SET @kui_actor_user_id = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT p_group_id AS group_id, p_new_leader_id AS new_leader_id;
END$$

-- Record a verified provider failure and close its pending checkout; webhook signature verification stays in the backend.
CREATE PROCEDURE sp_record_verified_payment_failure(
  IN p_payment_transaction_id BIGINT UNSIGNED,
  IN p_provider_name VARCHAR(50),
  IN p_provider_event_id VARCHAR(180),
  IN p_provider_reference VARCHAR(160),
  IN p_failure_code VARCHAR(80),
  IN p_failure_message VARCHAR(500),
  IN p_payload_sha256 CHAR(64)
)
SQL SECURITY DEFINER
proc: BEGIN
  DECLARE v_inserted INT DEFAULT 0;
  DECLARE v_user_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_membership_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_status VARCHAR(20) DEFAULT NULL;
  DECLARE v_stored_reference VARCHAR(160) DEFAULT NULL;
  DECLARE v_existing_event_payment_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET @kui_actor_user_id = NULL;
    SET @kui_content_state_change = NULL;
    SET @kui_membership_activation = NULL;
    SET @kui_payment_confirmation = NULL;
    SET @kui_payment_reversal = NULL;
    SET @kui_status_change_reason = NULL;
    SET @kui_request_id = NULL;
    SET @kui_client_ip = NULL;
    RESIGNAL;
  END;
  START TRANSACTION;
  SET @kui_actor_user_id = NULL;
  INSERT IGNORE INTO payment_provider_events(provider_name, provider_event_id, payment_transaction_id,
       event_type, signature_status, processing_status, payload_sha256)
  VALUES (p_provider_name, p_provider_event_id, p_payment_transaction_id,
       'payment_failed', 'verified', 'processing', p_payload_sha256);
  SET v_inserted = ROW_COUNT();
  IF v_inserted = 0 THEN
    SELECT payment_transaction_id INTO v_existing_event_payment_id
      FROM payment_provider_events
     WHERE provider_name = p_provider_name AND provider_event_id = p_provider_event_id;
    IF v_existing_event_payment_id IS NULL OR v_existing_event_payment_id <> p_payment_transaction_id THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Provider event id is already bound to a different payment transaction.';
    END IF;
    SET @kui_actor_user_id = NULL;
    SET @kui_request_id = NULL;
    SET @kui_client_ip = NULL;
    COMMIT;
    SELECT 'duplicate_event' AS result_status;
    LEAVE proc;
  END IF;
  SELECT user_id, membership_id, status, provider_reference
    INTO v_user_id, v_membership_id, v_status, v_stored_reference
    FROM payment_transactions
   WHERE payment_transaction_id = p_payment_transaction_id AND provider_name = p_provider_name
   FOR UPDATE;
  IF v_user_id IS NULL OR v_status NOT IN ('initiated','pending') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Payment is not in a state that can be marked failed.';
  END IF;
  IF p_provider_reference IS NULL OR p_provider_reference = '' OR v_stored_reference IS NULL OR p_provider_reference <> v_stored_reference THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Provider reference does not match the pending payment.';
  END IF;
  UPDATE payment_transactions
     SET status = 'failed', failed_at = UTC_TIMESTAMP(6), failure_code = p_failure_code, failure_message = p_failure_message
   WHERE payment_transaction_id = p_payment_transaction_id;
  UPDATE memberships SET status = 'cancelled', cancelled_at = UTC_TIMESTAMP(6), cancellation_reason = 'Payment failed'
   WHERE membership_id = v_membership_id AND status = 'pending';
  UPDATE payment_provider_events SET processing_status = 'processed', processed_at = UTC_TIMESTAMP(6), processing_note = p_failure_message
   WHERE provider_name = p_provider_name AND provider_event_id = p_provider_event_id;
  INSERT INTO notifications(user_id, notification_type, title, body, source_type, source_id, deduplication_key)
  VALUES (v_user_id, 'membership.payment_failed', 'Membership payment failed',
          'Your membership payment was not completed. You can start a new checkout.',
          'payment', p_payment_transaction_id, CONCAT('payment_failed:', p_payment_transaction_id));
  INSERT INTO outbox_events(event_key, aggregate_type, aggregate_id, event_payload)
  VALUES (CONCAT('payment.failed:', p_payment_transaction_id), 'payment', CAST(p_payment_transaction_id AS CHAR),
          JSON_OBJECT('payment_id', p_payment_transaction_id, 'membership_id', v_membership_id, 'user_id', v_user_id));
  SET @kui_actor_user_id = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT 'payment_failed' AS result_status, p_payment_transaction_id AS payment_transaction_id;
END$$

DELIMITER ;
