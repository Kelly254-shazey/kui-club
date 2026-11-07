USE kui_club;
DELIMITER $$

-- Registration uses an explicit allow-list of university email domains; configure the allow-list before enabling sign-up.
CREATE PROCEDURE sp_register_student(
  IN p_registration_no VARCHAR(40),
  IN p_email VARCHAR(254),
  IN p_password_hash VARCHAR(255),
  IN p_first_name VARCHAR(100),
  IN p_last_name VARCHAR(100),
  IN p_department_id BIGINT UNSIGNED,
  IN p_email_verification_token_hash CHAR(64)
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_email VARCHAR(254) DEFAULT NULL;
  DECLARE v_domain VARCHAR(190) DEFAULT NULL;
  DECLARE v_policy_department BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_allowed BOOLEAN DEFAULT FALSE;
  DECLARE v_requires_reg_no BOOLEAN DEFAULT TRUE;
  DECLARE v_manual_approval BOOLEAN DEFAULT FALSE;
  DECLARE v_department_active BOOLEAN DEFAULT FALSE;
  DECLARE v_user_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET @kui_actor_user_id = NULL; SET @kui_content_state_change = NULL; SET @kui_membership_activation = NULL; SET @kui_payment_confirmation = NULL; SET @kui_payment_reversal = NULL; SET @kui_status_change_reason = NULL; SET @kui_request_id = NULL; SET @kui_client_ip = NULL; RESIGNAL; END;

  SET v_email = LOWER(TRIM(p_email));
  SET v_domain = SUBSTRING_INDEX(v_email, '@', -1);
  IF v_email NOT REGEXP '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$'
     OR p_password_hash IS NULL OR p_password_hash = ''
     OR p_email_verification_token_hash IS NULL
     OR p_first_name IS NULL OR TRIM(p_first_name) = ''
     OR p_last_name IS NULL OR TRIM(p_last_name) = '' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A valid email, name, verification token hash and application-generated password hash are required.';
  END IF;
  START TRANSACTION;
  SET @kui_actor_user_id = NULL;
  SELECT department_id, is_allowed, requires_registration_no, requires_manual_approval
    INTO v_policy_department, v_allowed, v_requires_reg_no, v_manual_approval
    FROM email_domain_policies
   WHERE email_domain = v_domain AND (department_id = p_department_id OR department_id IS NULL)
   ORDER BY (department_id IS NOT NULL) DESC
   LIMIT 1 FOR UPDATE;
  IF v_allowed IS NULL OR v_allowed = FALSE THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This email domain is not approved for KUI registration.';
  END IF;
  IF v_policy_department IS NOT NULL AND v_policy_department <> p_department_id THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'The email domain is not approved for the selected department.';
  END IF;
  SELECT is_active INTO v_department_active FROM departments WHERE department_id = p_department_id;
  IF v_department_active IS NULL OR v_department_active = FALSE THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Selected department is inactive or does not exist.';
  END IF;
  IF v_requires_reg_no = TRUE AND (p_registration_no IS NULL OR TRIM(p_registration_no) = '') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A university registration number is required by the approved email-domain policy.';
  END IF;
  INSERT INTO users(registration_no, email, password_hash, first_name, last_name, department_id,
                    account_status, manual_approval_required)
  VALUES (p_registration_no, v_email, p_password_hash, TRIM(p_first_name), TRIM(p_last_name), p_department_id,
          'pending_verification', v_manual_approval);
  SET v_user_id = LAST_INSERT_ID();
  INSERT INTO user_preferences(user_id) VALUES (v_user_id);
  INSERT INTO auth_tokens(user_id, token_purpose, token_hash, expires_at)
  VALUES (v_user_id, 'email_verification', p_email_verification_token_hash, UTC_TIMESTAMP(6) + INTERVAL 24 HOUR);
  INSERT INTO security_events(user_id, event_type, outcome, metadata)
  VALUES (v_user_id, 'registration.created', 'success', JSON_OBJECT('domain', v_domain, 'manual_approval_required', v_manual_approval));
  SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT v_user_id AS user_id, 'pending_verification' AS account_status, v_manual_approval AS manual_approval_required;
END$$

CREATE PROCEDURE sp_verify_student_email(
  IN p_email_verification_token_hash CHAR(64)
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_user_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_manual_approval BOOLEAN DEFAULT FALSE;
  DECLARE v_account_status VARCHAR(24) DEFAULT NULL;
  DECLARE v_student_role_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET @kui_actor_user_id = NULL; SET @kui_content_state_change = NULL; SET @kui_membership_activation = NULL; SET @kui_payment_confirmation = NULL; SET @kui_payment_reversal = NULL; SET @kui_status_change_reason = NULL; SET @kui_request_id = NULL; SET @kui_client_ip = NULL; RESIGNAL; END;
  START TRANSACTION;
  SET @kui_actor_user_id = NULL;
  SELECT user_id INTO v_user_id
    FROM auth_tokens
   WHERE token_hash = p_email_verification_token_hash
     AND token_purpose = 'email_verification'
     AND consumed_at IS NULL
     AND expires_at > UTC_TIMESTAMP(6)
   FOR UPDATE;
  IF v_user_id IS NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Email verification token is invalid, expired or already used.'; END IF;
  SELECT manual_approval_required, account_status
    INTO v_manual_approval, v_account_status
    FROM users WHERE user_id = v_user_id FOR UPDATE;
  IF v_account_status <> 'pending_verification' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Account is not awaiting email verification.';
  END IF;
  UPDATE auth_tokens SET consumed_at = UTC_TIMESTAMP(6) WHERE token_hash = p_email_verification_token_hash;
  UPDATE users
     SET email_verified_at = UTC_TIMESTAMP(6),
         account_status = CASE WHEN v_manual_approval = TRUE THEN 'pending_approval' ELSE 'active' END
   WHERE user_id = v_user_id;
  IF v_manual_approval = FALSE THEN
    SELECT role_id INTO v_student_role_id FROM roles WHERE role_key = 'student';
    IF v_student_role_id IS NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Student role seed data is missing.'; END IF;
    INSERT INTO user_roles(user_id, role_id, assigned_by) VALUES (v_user_id, v_student_role_id, NULL);
  END IF;
  INSERT INTO security_events(user_id, event_type, outcome)
  VALUES (v_user_id, 'email_verification', 'success');
  SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT v_user_id AS user_id,
         CASE WHEN v_manual_approval = TRUE THEN 'pending_approval' ELSE 'active' END AS account_status;
END$$

CREATE PROCEDURE sp_approve_student_registration(
  IN p_user_id BIGINT UNSIGNED,
  IN p_admin_id BIGINT UNSIGNED
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_allowed INT DEFAULT 0;
  DECLARE v_verified DATETIME(6) DEFAULT NULL;
  DECLARE v_status VARCHAR(24) DEFAULT NULL;
  DECLARE v_student_role_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET @kui_actor_user_id = NULL; SET @kui_content_state_change = NULL; SET @kui_membership_activation = NULL; SET @kui_payment_confirmation = NULL; SET @kui_payment_reversal = NULL; SET @kui_status_change_reason = NULL; SET @kui_request_id = NULL; SET @kui_client_ip = NULL; RESIGNAL; END;
  START TRANSACTION;
  SET @kui_actor_user_id = p_admin_id;
  SELECT email_verified_at, account_status INTO v_verified, v_status
    FROM users WHERE user_id = p_user_id FOR UPDATE;
  IF v_status <> 'pending_approval' OR v_verified IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'User must have a verified email and be pending manual approval.';
  END IF;
  SELECT COUNT(*) INTO v_allowed FROM v_user_effective_permissions
   WHERE user_id = p_admin_id AND permission_key = 'users.manage';
  IF v_allowed = 0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Actor does not have users.manage permission.'; END IF;
  SELECT role_id INTO v_student_role_id FROM roles WHERE role_key = 'student';
  IF v_student_role_id IS NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Student role seed data is missing.'; END IF;
  UPDATE users SET account_status = 'active' WHERE user_id = p_user_id;
  INSERT INTO user_roles(user_id, role_id, assigned_by) VALUES (p_user_id, v_student_role_id, p_admin_id);
  SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT p_user_id AS user_id, 'active' AS account_status;
END$$

-- Ordinary role changes require a verified actor; the first super-admin is bootstrapped by a separate DBA-only routine.
CREATE PROCEDURE sp_assign_user_role(
  IN p_user_id BIGINT UNSIGNED,
  IN p_role_key VARCHAR(60),
  IN p_assigned_by BIGINT UNSIGNED,
  IN p_expires_at DATETIME(6)
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_role_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_user_status VARCHAR(24) DEFAULT NULL;
  DECLARE v_allowed INT DEFAULT 0;
  DECLARE v_privileged_allowed INT DEFAULT 0;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET @kui_actor_user_id = NULL; SET @kui_content_state_change = NULL; SET @kui_membership_activation = NULL; SET @kui_payment_confirmation = NULL; SET @kui_payment_reversal = NULL; SET @kui_status_change_reason = NULL; SET @kui_request_id = NULL; SET @kui_client_ip = NULL; RESIGNAL; END;

  START TRANSACTION;
  SET @kui_actor_user_id = NULL;
  SELECT account_status INTO v_user_status FROM users WHERE user_id = p_user_id FOR UPDATE;
  IF v_user_status IS NULL OR v_user_status <> 'active' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only active verified users can receive application roles.';
  END IF;
  SELECT role_id INTO v_role_id FROM roles WHERE role_key = p_role_key;
  IF v_role_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Unknown role_key.';
  END IF;
  IF p_assigned_by IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A verified actor is required; use the DBA-only bootstrap routine for the first super administrator.';
  END IF;
  SELECT COUNT(*) INTO v_allowed FROM v_user_effective_permissions
    WHERE user_id = p_assigned_by AND permission_key = 'rbac.assign';
  IF v_allowed = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Actor does not have rbac.assign permission.';
  END IF;
  IF p_role_key = 'super_admin' AND p_expires_at IS NOT NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Super-administrator assignments must be permanent; use an ordinary admin role for temporary access.';
  END IF;
  IF p_role_key IN ('admin','super_admin') THEN
    SELECT COUNT(*) INTO v_privileged_allowed FROM v_user_effective_permissions
      WHERE user_id = p_assigned_by AND permission_key = 'rbac.assign_privileged';
    IF v_privileged_allowed = 0 THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only a super administrator may assign administrator-level roles.';
    END IF;
  END IF;
  -- Expired assignments retain their generated active key until revoked; close them before re-assigning.
  SET @kui_actor_user_id = p_assigned_by;
  UPDATE user_roles
     SET revoked_by = p_assigned_by, revoked_at = UTC_TIMESTAMP(6),
         revoke_reason = 'Expired assignment closed before reassignment.'
   WHERE user_id = p_user_id AND role_id = v_role_id
     AND revoked_at IS NULL AND expires_at IS NOT NULL AND expires_at <= UTC_TIMESTAMP(6);
  INSERT INTO user_roles(user_id, role_id, assigned_by, expires_at)
  VALUES (p_user_id, v_role_id, p_assigned_by, p_expires_at);
  SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
END$$

CREATE PROCEDURE sp_revoke_user_role(
  IN p_user_role_id BIGINT UNSIGNED,
  IN p_revoked_by BIGINT UNSIGNED,
  IN p_reason VARCHAR(500)
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_allowed INT DEFAULT 0;
  DECLARE v_privileged_allowed INT DEFAULT 0;
  DECLARE v_role_key VARCHAR(60) DEFAULT NULL;
  DECLARE v_target_user_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_super_admin_role_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_other_active_super_admins INT DEFAULT 0;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET @kui_actor_user_id = NULL; SET @kui_content_state_change = NULL; SET @kui_membership_activation = NULL; SET @kui_payment_confirmation = NULL; SET @kui_payment_reversal = NULL; SET @kui_status_change_reason = NULL; SET @kui_request_id = NULL; SET @kui_client_ip = NULL; RESIGNAL; END;
  START TRANSACTION;
  SET @kui_actor_user_id = NULL;
  SELECT ur.user_id, r.role_key INTO v_target_user_id, v_role_key
    FROM user_roles ur JOIN roles r ON r.role_id = ur.role_id
   WHERE ur.user_role_id = p_user_role_id AND ur.revoked_at IS NULL FOR UPDATE;
  IF v_role_key IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Active role assignment not found.';
  END IF;
  SELECT COUNT(*) INTO v_allowed FROM v_user_effective_permissions
    WHERE user_id = p_revoked_by AND permission_key = 'rbac.assign';
  IF v_allowed = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Actor does not have rbac.assign permission.';
  END IF;
  IF v_role_key IN ('admin','super_admin') THEN
    SELECT COUNT(*) INTO v_privileged_allowed FROM v_user_effective_permissions
      WHERE user_id = p_revoked_by AND permission_key = 'rbac.assign_privileged';
    IF v_privileged_allowed = 0 THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only a super administrator may revoke administrator-level roles.';
    END IF;
  END IF;
  IF p_reason IS NULL OR TRIM(p_reason) = '' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A reason is required when revoking a role.';
  END IF;
  IF v_role_key = 'super_admin' THEN
    -- Serialize last-super-admin checks so two concurrent revocations cannot remove the final authority.
    SELECT role_id INTO v_super_admin_role_id FROM roles WHERE role_key = 'super_admin' FOR UPDATE;
    SELECT COUNT(*) INTO v_other_active_super_admins
      FROM user_roles ur JOIN users u ON u.user_id = ur.user_id
     WHERE ur.role_id = v_super_admin_role_id AND ur.user_id <> v_target_user_id
       AND ur.revoked_at IS NULL AND (ur.expires_at IS NULL OR ur.expires_at > UTC_TIMESTAMP(6))
       AND u.account_status = 'active';
    IF v_other_active_super_admins = 0 THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'The final active super administrator role cannot be revoked.';
    END IF;
  END IF;
  SET @kui_actor_user_id = p_revoked_by;
  UPDATE user_roles
     SET revoked_by = p_revoked_by, revoked_at = UTC_TIMESTAMP(6), revoke_reason = p_reason
   WHERE user_role_id = p_user_role_id;
  SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
END$$

-- Submit a group join request. Membership is created only after leader approval.
CREATE PROCEDURE sp_request_group_join(
  IN p_group_id BIGINT UNSIGNED,
  IN p_requester_id BIGINT UNSIGNED,
  IN p_message VARCHAR(1500)
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_group_status VARCHAR(20) DEFAULT NULL;
  DECLARE v_leader_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_member_count INT DEFAULT 0;
  DECLARE v_group_limit INT DEFAULT 0;
  DECLARE v_group_visibility VARCHAR(16) DEFAULT NULL;
  DECLARE v_has_membership INT DEFAULT 0;
  DECLARE v_join_allowed INT DEFAULT 0;
  DECLARE v_existing INT DEFAULT 0;
  DECLARE v_request_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET @kui_actor_user_id = NULL; SET @kui_content_state_change = NULL; SET @kui_membership_activation = NULL; SET @kui_payment_confirmation = NULL; SET @kui_payment_reversal = NULL; SET @kui_status_change_reason = NULL; SET @kui_request_id = NULL; SET @kui_client_ip = NULL; RESIGNAL; END;
  START TRANSACTION;
  SET @kui_actor_user_id = p_requester_id;
  SELECT status, leader_id, team_size_limit, visibility INTO v_group_status, v_leader_id, v_group_limit, v_group_visibility
    FROM coding_groups WHERE group_id = p_group_id FOR UPDATE;
  IF v_group_status IS NULL OR v_group_status <> 'recruiting' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This group is not accepting join requests.';
  END IF;
  SELECT COUNT(*) INTO v_join_allowed FROM v_user_effective_permissions
   WHERE user_id = p_requester_id AND permission_key = 'groups.join';
  IF v_join_allowed = 0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Actor does not have groups.join permission.'; END IF;
  IF v_group_visibility = 'private' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Private groups require an invitation or an administrator-managed membership workflow.';
  END IF;
  IF v_group_visibility = 'members' THEN
    SELECT COUNT(*) INTO v_has_membership FROM memberships
     WHERE user_id = p_requester_id AND status = 'active' AND starts_at <= UTC_TIMESTAMP(6) AND expires_at > UTC_TIMESTAMP(6);
    IF v_has_membership = 0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Active KUI membership is required to request access to this group.'; END IF;
  END IF;
  SELECT COUNT(*) INTO v_member_count FROM group_members WHERE group_id = p_group_id AND status = 'active';
  IF v_member_count >= v_group_limit THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This group has reached its team size limit.';
  END IF;
  SELECT COUNT(*) INTO v_existing FROM group_members WHERE group_id = p_group_id AND user_id = p_requester_id AND status = 'active';
  IF v_existing > 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'You are already an active member of this group.';
  END IF;
  INSERT INTO group_join_requests(group_id, requester_id, request_message)
  VALUES (p_group_id, p_requester_id, p_message);
  SET v_request_id = LAST_INSERT_ID();
  INSERT INTO notifications(user_id, notification_type, title, body, source_type, source_id, deduplication_key, priority)
  VALUES (v_leader_id, 'group.join_request', 'New group join request',
          CONCAT('A student has requested to join ', (SELECT group_name FROM coding_groups WHERE group_id = p_group_id), '.'),
          'group_join_request', v_request_id, CONCAT('group_join_request:', v_request_id, ':leader'), 'normal');
  INSERT INTO outbox_events(event_key, aggregate_type, aggregate_id, event_payload)
  VALUES (CONCAT('group.join_request.created:', v_request_id), 'group_join_request', CAST(v_request_id AS CHAR),
          JSON_OBJECT('group_id', p_group_id, 'request_id', v_request_id, 'leader_id', v_leader_id));
  SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT v_request_id AS group_join_request_id, 'pending' AS request_status;
END$$

CREATE PROCEDURE sp_review_group_join_request(
  IN p_request_id BIGINT UNSIGNED,
  IN p_reviewer_id BIGINT UNSIGNED,
  IN p_decision VARCHAR(12),
  IN p_note VARCHAR(1000)
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_group_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_requester_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_leader_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_group_status VARCHAR(20) DEFAULT NULL;
  DECLARE v_team_limit INT DEFAULT NULL;
  DECLARE v_member_count INT DEFAULT 0;
  DECLARE v_request_status VARCHAR(20) DEFAULT NULL;
  DECLARE v_allowed INT DEFAULT 0;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET @kui_actor_user_id = NULL; SET @kui_content_state_change = NULL; SET @kui_membership_activation = NULL; SET @kui_payment_confirmation = NULL; SET @kui_payment_reversal = NULL; SET @kui_status_change_reason = NULL; SET @kui_request_id = NULL; SET @kui_client_ip = NULL; RESIGNAL; END;
  IF p_decision NOT IN ('accept','reject') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Decision must be accept or reject.';
  END IF;
  START TRANSACTION;
  SET @kui_actor_user_id = p_reviewer_id;
  SELECT group_id, requester_id, status INTO v_group_id, v_requester_id, v_request_status
    FROM group_join_requests WHERE group_join_request_id = p_request_id FOR UPDATE;
  IF v_group_id IS NULL OR v_request_status <> 'pending' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pending group join request not found.';
  END IF;
  SELECT leader_id, status, team_size_limit INTO v_leader_id, v_group_status, v_team_limit
    FROM coding_groups WHERE group_id = v_group_id FOR UPDATE;
  SELECT COUNT(*) INTO v_allowed FROM v_user_effective_permissions
    WHERE user_id = p_reviewer_id AND permission_key = 'groups.manage_any';
  IF p_reviewer_id <> v_leader_id AND v_allowed = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only this group''s leader or a platform group administrator may decide this request.';
  END IF;
  IF p_decision = 'accept' THEN
    IF v_group_status NOT IN ('recruiting','full') THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Closed groups cannot accept new members.';
    END IF;
    SELECT COUNT(*) INTO v_member_count FROM group_members WHERE group_id = v_group_id AND status = 'active';
    IF v_member_count >= v_team_limit THEN
      UPDATE coding_groups SET status = 'full' WHERE group_id = v_group_id;
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Group capacity has been reached.';
    END IF;
    INSERT INTO group_members(group_id, user_id, member_role, status, added_by)
    VALUES (v_group_id, v_requester_id, 'member', 'active', p_reviewer_id);
    UPDATE group_join_requests SET status = 'accepted', reviewed_by = p_reviewer_id, responded_at = UTC_TIMESTAMP(6)
      WHERE group_join_request_id = p_request_id;
    IF v_member_count + 1 >= v_team_limit THEN
      UPDATE coding_groups SET status = 'full' WHERE group_id = v_group_id;
    END IF;
  ELSE
    UPDATE group_join_requests SET status = 'rejected', reviewed_by = p_reviewer_id, responded_at = UTC_TIMESTAMP(6)
      WHERE group_join_request_id = p_request_id;
  END IF;
  SET @kui_actor_user_id = p_reviewer_id;
  INSERT INTO notifications(user_id, notification_type, title, body, source_type, source_id, deduplication_key, priority)
  VALUES (v_requester_id, CONCAT('group.join_', p_decision), 'Group join request update',
          CONCAT('Your request to join the coding group has been ', p_decision, '. ', COALESCE(p_note,'')),
          'group_join_request', p_request_id, CONCAT('group_join_request:', p_request_id, ':', p_decision), 'normal');
  INSERT INTO outbox_events(event_key, aggregate_type, aggregate_id, event_payload)
  VALUES (CONCAT('group.join_request.', p_decision, ':', p_request_id), 'group_join_request', CAST(p_request_id AS CHAR),
          JSON_OBJECT('request_id', p_request_id, 'group_id', v_group_id, 'user_id', v_requester_id, 'decision', p_decision));
  SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT p_request_id AS group_join_request_id, p_decision AS decision;
END$$

CREATE PROCEDURE sp_leave_group(
  IN p_group_id BIGINT UNSIGNED,
  IN p_user_id BIGINT UNSIGNED
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_leader_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_member_count INT DEFAULT 0;
  DECLARE v_limit INT DEFAULT 0;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET @kui_actor_user_id = NULL; SET @kui_content_state_change = NULL; SET @kui_membership_activation = NULL; SET @kui_payment_confirmation = NULL; SET @kui_payment_reversal = NULL; SET @kui_status_change_reason = NULL; SET @kui_request_id = NULL; SET @kui_client_ip = NULL; RESIGNAL; END;
  START TRANSACTION;
  SET @kui_actor_user_id = p_user_id;
  SELECT leader_id, team_size_limit INTO v_leader_id, v_limit
    FROM coding_groups WHERE group_id = p_group_id FOR UPDATE;
  IF v_leader_id IS NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Group not found.'; END IF;
  IF v_leader_id = p_user_id THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'The group leader must transfer leadership before leaving.';
  END IF;
  UPDATE group_members SET status = 'left', left_at = UTC_TIMESTAMP(6)
   WHERE group_id = p_group_id AND user_id = p_user_id AND status = 'active';
  IF ROW_COUNT() = 0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Active group membership not found.'; END IF;
  SELECT COUNT(*) INTO v_member_count FROM group_members WHERE group_id = p_group_id AND status = 'active';
  IF v_member_count < v_limit THEN UPDATE coding_groups SET status = 'recruiting' WHERE group_id = p_group_id AND status = 'full'; END IF;
  SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT 'left' AS membership_status;
END$$

-- Event registration serializes on the event row, preventing overbooking under concurrent requests.
CREATE PROCEDURE sp_register_for_event(
  IN p_event_id BIGINT UNSIGNED,
  IN p_user_id BIGINT UNSIGNED
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_status VARCHAR(20) DEFAULT NULL;
  DECLARE v_visibility VARCHAR(16) DEFAULT NULL;
  DECLARE v_registration_enabled BOOLEAN DEFAULT FALSE;
  DECLARE v_capacity INT DEFAULT NULL;
  DECLARE v_registered INT DEFAULT 0;
  DECLARE v_starts DATETIME(6) DEFAULT NULL;
  DECLARE v_opens DATETIME(6) DEFAULT NULL;
  DECLARE v_closes DATETIME(6) DEFAULT NULL;
  DECLARE v_registration_status VARCHAR(20) DEFAULT 'registered';
  DECLARE v_registration_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_event_feature_enabled BOOLEAN DEFAULT FALSE;
  DECLARE v_allowed INT DEFAULT 0;
  DECLARE v_has_membership INT DEFAULT 0;
  DECLARE v_has_invitation INT DEFAULT 0;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET @kui_actor_user_id = NULL; SET @kui_content_state_change = NULL; SET @kui_membership_activation = NULL; SET @kui_payment_confirmation = NULL; SET @kui_payment_reversal = NULL; SET @kui_status_change_reason = NULL; SET @kui_request_id = NULL; SET @kui_client_ip = NULL; RESIGNAL; END;
  START TRANSACTION;
  SET @kui_actor_user_id = p_user_id;
  SELECT status, visibility, registration_enabled, capacity, starts_at, registration_opens_at, registration_closes_at
    INTO v_status, v_visibility, v_registration_enabled, v_capacity, v_starts, v_opens, v_closes
    FROM events WHERE event_id = p_event_id FOR UPDATE;
  IF v_status IS NULL OR v_status <> 'published' OR v_registration_enabled = FALSE THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Event registration is not available.';
  END IF;
  SELECT is_enabled INTO v_event_feature_enabled FROM feature_flags WHERE feature_key = 'event_registration';
  IF v_event_feature_enabled IS NULL OR v_event_feature_enabled = FALSE THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Event registration is disabled by platform policy.';
  END IF;
  SELECT COUNT(*) INTO v_allowed FROM v_user_effective_permissions
   WHERE user_id = p_user_id AND permission_key = 'events.register';
  IF v_allowed = 0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Actor does not have events.register permission.'; END IF;
  IF v_visibility = 'members' THEN
    SELECT COUNT(*) INTO v_has_membership FROM memberships
     WHERE user_id = p_user_id AND status = 'active' AND starts_at <= UTC_TIMESTAMP(6) AND expires_at > UTC_TIMESTAMP(6);
    IF v_has_membership = 0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Active KUI membership is required for this event.'; END IF;
  ELSEIF v_visibility = 'private' THEN
    SELECT COUNT(*) INTO v_has_invitation FROM event_invitations
     WHERE event_id = p_event_id AND invited_user_id = p_user_id AND status = 'accepted';
    IF v_has_invitation = 0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'An accepted invitation is required for this private event.'; END IF;
  END IF;
  IF UTC_TIMESTAMP(6) >= v_starts THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Registration for this event has closed.';
  END IF;
  IF v_opens IS NOT NULL AND UTC_TIMESTAMP(6) < v_opens THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Event registration has not opened.';
  END IF;
  IF v_closes IS NOT NULL AND UTC_TIMESTAMP(6) > v_closes THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Event registration has closed.';
  END IF;
  SELECT COUNT(*) INTO v_registered FROM event_registrations
   WHERE event_id = p_event_id AND status IN ('registered','attended');
  IF v_capacity IS NOT NULL AND v_registered >= v_capacity THEN SET v_registration_status = 'waitlisted'; END IF;
  INSERT INTO event_registrations(event_id, user_id, status) VALUES (p_event_id, p_user_id, v_registration_status);
  SET v_registration_id = LAST_INSERT_ID();
  INSERT INTO notifications(user_id, notification_type, title, body, source_type, source_id, deduplication_key)
  VALUES (p_user_id, 'event.registration', 'Event registration received',
          CONCAT('Your registration status is ', v_registration_status, '.'),
          'event_registration', v_registration_id, CONCAT('event_registration:', v_registration_id));
  SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT v_registration_id AS event_registration_id, v_registration_status AS registration_status;
END$$

CREATE PROCEDURE sp_cancel_event_registration(
  IN p_event_registration_id BIGINT UNSIGNED,
  IN p_user_id BIGINT UNSIGNED
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_event_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_capacity INT DEFAULT NULL;
  DECLARE v_status VARCHAR(20) DEFAULT NULL;
  DECLARE v_promote_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_promote_user BIGINT UNSIGNED DEFAULT NULL;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET @kui_actor_user_id = NULL; SET @kui_content_state_change = NULL; SET @kui_membership_activation = NULL; SET @kui_payment_confirmation = NULL; SET @kui_payment_reversal = NULL; SET @kui_status_change_reason = NULL; SET @kui_request_id = NULL; SET @kui_client_ip = NULL; RESIGNAL; END;
  START TRANSACTION;
  SET @kui_actor_user_id = p_user_id;
  SELECT event_id, status INTO v_event_id, v_status
    FROM event_registrations WHERE event_registration_id = p_event_registration_id AND user_id = p_user_id FOR UPDATE;
  IF v_event_id IS NULL OR v_status NOT IN ('registered','waitlisted') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Active event registration not found.';
  END IF;
  SELECT capacity INTO v_capacity FROM events WHERE event_id = v_event_id FOR UPDATE;
  UPDATE event_registrations SET status = 'cancelled', cancelled_at = UTC_TIMESTAMP(6)
   WHERE event_registration_id = p_event_registration_id;
  IF v_status = 'registered' AND v_capacity IS NOT NULL THEN
    SET v_promote_id = NULL;
    SELECT event_registration_id, user_id INTO v_promote_id, v_promote_user
      FROM event_registrations
     WHERE event_id = v_event_id AND status = 'waitlisted'
     ORDER BY registered_at, event_registration_id LIMIT 1 FOR UPDATE;
    IF v_promote_id IS NOT NULL THEN
      UPDATE event_registrations SET status = 'registered' WHERE event_registration_id = v_promote_id;
      INSERT INTO notifications(user_id, notification_type, title, body, source_type, source_id, deduplication_key)
      VALUES (v_promote_user, 'event.waitlist_promoted', 'You are registered',
              'A place has become available and you have been moved from the waitlist to registered.',
              'event_registration', v_promote_id, CONCAT('event_waitlist_promoted:', v_promote_id));
    END IF;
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
  SELECT 'cancelled' AS registration_status;
END$$

-- Project idea collaboration: a request is not membership until the owner accepts it.
CREATE PROCEDURE sp_request_idea_collaboration(
  IN p_idea_id BIGINT UNSIGNED,
  IN p_requester_id BIGINT UNSIGNED,
  IN p_message VARCHAR(2000)
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_owner_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_idea_status VARCHAR(24) DEFAULT NULL;
  DECLARE v_content_status VARCHAR(24) DEFAULT NULL;
  DECLARE v_request_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_allowed INT DEFAULT 0;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET @kui_actor_user_id = NULL; SET @kui_content_state_change = NULL; SET @kui_membership_activation = NULL; SET @kui_payment_confirmation = NULL; SET @kui_payment_reversal = NULL; SET @kui_status_change_reason = NULL; SET @kui_request_id = NULL; SET @kui_client_ip = NULL; RESIGNAL; END;
  START TRANSACTION;
  SET @kui_actor_user_id = p_requester_id;
  SELECT ci.owner_id, pi.collaboration_status, ci.lifecycle_status
    INTO v_owner_id, v_idea_status, v_content_status
    FROM project_ideas pi JOIN content_items ci ON ci.content_id = pi.content_id
   WHERE pi.content_id = p_idea_id FOR UPDATE;
  IF v_owner_id IS NULL OR v_idea_status <> 'open' OR v_content_status <> 'published' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This idea is not open for collaboration.';
  END IF;
  IF v_owner_id = p_requester_id THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'The idea owner cannot request to collaborate on their own idea.';
  END IF;
  SELECT COUNT(*) INTO v_allowed FROM v_user_effective_permissions
   WHERE user_id = p_requester_id AND permission_key = 'collaboration.request';
  IF v_allowed = 0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Actor does not have collaboration.request permission.'; END IF;
  INSERT INTO collaboration_requests(idea_id, requester_id, request_message)
  VALUES (p_idea_id, p_requester_id, p_message);
  SET v_request_id = LAST_INSERT_ID();
  INSERT INTO notifications(user_id, notification_type, title, body, source_type, source_id, deduplication_key)
  VALUES (v_owner_id, 'idea.collaboration_request', 'New collaboration request',
          'A student has requested to collaborate on your project idea.',
          'collaboration_request', v_request_id, CONCAT('idea_collaboration:', v_request_id, ':owner'));
  INSERT INTO outbox_events(event_key, aggregate_type, aggregate_id, event_payload)
  VALUES (CONCAT('idea.collaboration.created:', v_request_id), 'collaboration_request', CAST(v_request_id AS CHAR),
          JSON_OBJECT('idea_id', p_idea_id, 'request_id', v_request_id, 'owner_id', v_owner_id));
  SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT v_request_id AS collaboration_request_id, 'pending' AS request_status;
END$$

CREATE PROCEDURE sp_review_idea_collaboration(
  IN p_request_id BIGINT UNSIGNED,
  IN p_reviewer_id BIGINT UNSIGNED,
  IN p_decision VARCHAR(12),
  IN p_collaborator_role VARCHAR(80)
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_idea_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_requester_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_request_status VARCHAR(20) DEFAULT NULL;
  DECLARE v_owner_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_idea_status VARCHAR(24) DEFAULT NULL;
  DECLARE v_content_status VARCHAR(24) DEFAULT NULL;
  DECLARE v_allowed INT DEFAULT 0;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET @kui_actor_user_id = NULL; SET @kui_content_state_change = NULL; SET @kui_membership_activation = NULL; SET @kui_payment_confirmation = NULL; SET @kui_payment_reversal = NULL; SET @kui_status_change_reason = NULL; SET @kui_request_id = NULL; SET @kui_client_ip = NULL; RESIGNAL; END;
  IF p_decision NOT IN ('accept','reject') THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Decision must be accept or reject.'; END IF;
  START TRANSACTION;
  SET @kui_actor_user_id = p_reviewer_id;
  SELECT idea_id, requester_id, status INTO v_idea_id, v_requester_id, v_request_status
    FROM collaboration_requests WHERE collaboration_request_id = p_request_id FOR UPDATE;
  IF v_idea_id IS NULL OR v_request_status <> 'pending' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Pending collaboration request not found.';
  END IF;
  SELECT ci.owner_id, pi.collaboration_status, ci.lifecycle_status
    INTO v_owner_id, v_idea_status, v_content_status
    FROM content_items ci JOIN project_ideas pi ON pi.content_id = ci.content_id
   WHERE ci.content_id = v_idea_id FOR UPDATE;
  SELECT COUNT(*) INTO v_allowed FROM v_user_effective_permissions WHERE user_id = p_reviewer_id AND permission_key = 'ideas.review_any';
  IF p_reviewer_id <> v_owner_id AND v_allowed = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only the idea owner or an authorized reviewer may decide this request.';
  END IF;
  IF p_decision = 'accept' AND (v_idea_status NOT IN ('open','in_progress') OR v_content_status <> 'published') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This idea is no longer accepting collaborators.';
  END IF;
  IF p_decision = 'accept' THEN
    INSERT INTO idea_collaborators(idea_id, user_id, source_request_id, collaborator_role, status)
    VALUES (v_idea_id, v_requester_id, p_request_id, p_collaborator_role, 'active');
    UPDATE project_ideas SET collaboration_status = 'in_progress' WHERE content_id = v_idea_id AND collaboration_status = 'open';
    UPDATE collaboration_requests SET status = 'accepted', reviewed_by = p_reviewer_id, responded_at = UTC_TIMESTAMP(6)
      WHERE collaboration_request_id = p_request_id;
  ELSE
    UPDATE collaboration_requests SET status = 'rejected', reviewed_by = p_reviewer_id, responded_at = UTC_TIMESTAMP(6)
      WHERE collaboration_request_id = p_request_id;
  END IF;
  INSERT INTO notifications(user_id, notification_type, title, body, source_type, source_id, deduplication_key)
  VALUES (v_requester_id, CONCAT('idea.collaboration_', p_decision), 'Collaboration request update',
          CONCAT('Your collaboration request has been ', p_decision, '.'),
          'collaboration_request', p_request_id, CONCAT('idea_collaboration:', p_request_id, ':', p_decision));
  SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT p_request_id AS collaboration_request_id, p_decision AS decision;
END$$

-- Content publication: trusted contributors can directly publish eligible resources; other student uploads go to review.
CREATE PROCEDURE sp_request_content_publication(
  IN p_content_id BIGINT UNSIGNED,
  IN p_actor_id BIGINT UNSIGNED
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_owner_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_content_type VARCHAR(32) DEFAULT NULL;
  DECLARE v_status VARCHAR(24) DEFAULT NULL;
  DECLARE v_allowed_own INT DEFAULT 0;
  DECLARE v_allowed_any INT DEFAULT 0;
  DECLARE v_trusted INT DEFAULT 0;
  DECLARE v_unclean_attachments INT DEFAULT 0;
  DECLARE v_next_status VARCHAR(24) DEFAULT 'pending_review';
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET @kui_actor_user_id = NULL; SET @kui_content_state_change = NULL; SET @kui_membership_activation = NULL; SET @kui_payment_confirmation = NULL; SET @kui_payment_reversal = NULL; SET @kui_status_change_reason = NULL; SET @kui_request_id = NULL; SET @kui_client_ip = NULL; RESIGNAL; END;
  START TRANSACTION;
  SET @kui_actor_user_id = p_actor_id;
  SELECT owner_id, content_type, lifecycle_status INTO v_owner_id, v_content_type, v_status
    FROM content_items WHERE content_id = p_content_id FOR UPDATE;
  IF v_owner_id IS NULL OR v_status IN ('removed','archived') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Content not found or no longer publishable.';
  END IF;
  SELECT COUNT(*) INTO v_allowed_any FROM v_user_effective_permissions WHERE user_id = p_actor_id AND permission_key = 'content.publish_any';
  SELECT COUNT(*) INTO v_allowed_own FROM v_user_effective_permissions WHERE user_id = p_actor_id AND permission_key = 'content.publish_own';
  IF p_actor_id <> v_owner_id AND v_allowed_any = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Actor is not the content owner or an authorized publisher.';
  END IF;
  IF p_actor_id = v_owner_id AND v_allowed_own = 0 AND v_allowed_any = 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Actor does not have content.publish_own permission.';
  END IF;
  SELECT COUNT(*) INTO v_unclean_attachments
    FROM content_attachments
   WHERE content_id = p_content_id
     AND (scan_status NOT IN ('clean','not_required') OR storage_status <> 'available' OR deleted_at IS NOT NULL);
  IF v_unclean_attachments > 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'All attached files must be available and pass security scanning before publication.';
  END IF;
  IF v_content_type = 'academic_resource' THEN
    SELECT COUNT(*) INTO v_trusted FROM v_user_effective_permissions WHERE user_id = p_actor_id AND permission_key = 'resources.publish_trusted';
    IF v_trusted > 0 OR v_allowed_any > 0 THEN SET v_next_status = 'published'; END IF;
  ELSE
    SET v_next_status = 'published';
  END IF;
  SET @kui_content_state_change = 1;
  UPDATE content_items SET lifecycle_status = v_next_status WHERE content_id = p_content_id;
  SET @kui_content_state_change = 0;
  SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT p_content_id AS content_id, v_next_status AS publication_status;
END$$

CREATE PROCEDURE sp_moderate_content(
  IN p_content_id BIGINT UNSIGNED,
  IN p_report_id BIGINT UNSIGNED,
  IN p_actor_id BIGINT UNSIGNED,
  IN p_action VARCHAR(20),
  IN p_notes VARCHAR(2000)
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_old_status VARCHAR(24) DEFAULT NULL;
  DECLARE v_new_status VARCHAR(24) DEFAULT NULL;
  DECLARE v_allowed INT DEFAULT 0;
  DECLARE v_unclean_attachments INT DEFAULT 0;
  DECLARE v_report_content_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET @kui_actor_user_id = NULL; SET @kui_content_state_change = NULL; SET @kui_membership_activation = NULL; SET @kui_payment_confirmation = NULL; SET @kui_payment_reversal = NULL; SET @kui_status_change_reason = NULL; SET @kui_request_id = NULL; SET @kui_client_ip = NULL; RESIGNAL; END;
  IF p_action NOT IN ('approve','restrict','remove','restore','reject','hide','unhide') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Unsupported moderation action.';
  END IF;
  START TRANSACTION;
  SET @kui_actor_user_id = p_actor_id;
  SELECT lifecycle_status INTO v_old_status FROM content_items WHERE content_id = p_content_id FOR UPDATE;
  IF v_old_status IS NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Content not found.'; END IF;
  IF p_report_id IS NOT NULL THEN
    SELECT content_id INTO v_report_content_id FROM content_reports WHERE content_report_id = p_report_id FOR UPDATE;
    IF v_report_content_id IS NULL OR v_report_content_id <> p_content_id THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'The moderation report does not belong to the specified content.';
    END IF;
  END IF;
  SELECT COUNT(*) INTO v_allowed FROM v_user_effective_permissions WHERE user_id = p_actor_id AND permission_key = 'moderation.review';
  IF v_allowed = 0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Actor does not have moderation.review permission.'; END IF;
  SET v_new_status = CASE p_action
    WHEN 'approve' THEN 'published'
    WHEN 'restore' THEN 'published'
    WHEN 'unhide' THEN 'published'
    WHEN 'restrict' THEN 'restricted'
    WHEN 'hide' THEN 'restricted'
    WHEN 'remove' THEN 'removed'
    WHEN 'reject' THEN 'removed'
    ELSE v_old_status END;
  IF v_new_status = 'published' THEN
    SELECT COUNT(*) INTO v_unclean_attachments FROM content_attachments
     WHERE content_id = p_content_id
       AND (scan_status NOT IN ('clean','not_required') OR storage_status <> 'available' OR deleted_at IS NOT NULL);
    IF v_unclean_attachments > 0 THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Cannot publish content with unsafe or unavailable attachments.';
    END IF;
  END IF;
  SET @kui_content_state_change = 1;
  UPDATE content_items SET lifecycle_status = v_new_status WHERE content_id = p_content_id;
  SET @kui_content_state_change = 0;
  INSERT INTO moderation_actions(content_id, content_report_id, actor_id, action, previous_status, new_status, notes)
  VALUES (p_content_id, p_report_id, p_actor_id, p_action, v_old_status, v_new_status, p_notes);
  IF p_report_id IS NOT NULL THEN
    UPDATE content_reports SET status = CASE WHEN p_action = 'reject' THEN 'dismissed' ELSE 'resolved' END,
           resolved_at = UTC_TIMESTAMP(6)
     WHERE content_report_id = p_report_id;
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
  SELECT p_content_id AS content_id, v_new_status AS lifecycle_status;
END$$

-- Called only after the API has verified the provider signature and authenticated the webhook.
-- The routine independently validates provider reference, expected amount/currency, and event idempotency.
CREATE PROCEDURE sp_process_verified_payment(
  IN p_payment_transaction_id BIGINT UNSIGNED,
  IN p_provider_name VARCHAR(50),
  IN p_provider_event_id VARCHAR(180),
  IN p_provider_reference VARCHAR(160),
  IN p_amount DECIMAL(12,2),
  IN p_currency CHAR(3),
  IN p_payload_sha256 CHAR(64)
)
SQL SECURITY DEFINER
proc: BEGIN
  DECLARE v_event_inserted INT DEFAULT 0;
  DECLARE v_membership_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_user_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_expected_amount DECIMAL(12,2) DEFAULT NULL;
  DECLARE v_expected_currency CHAR(3) DEFAULT NULL;
  DECLARE v_expected_provider_reference VARCHAR(160) DEFAULT NULL;
  DECLARE v_existing_event_payment_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_payment_status VARCHAR(20) DEFAULT NULL;
  DECLARE v_duration_days SMALLINT UNSIGNED DEFAULT NULL;
  DECLARE v_membership_status VARCHAR(20) DEFAULT NULL;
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
       'payment_success', 'verified', 'processing', p_payload_sha256);
  SET v_event_inserted = ROW_COUNT();
  IF v_event_inserted = 0 THEN
    SELECT payment_transaction_id INTO v_existing_event_payment_id
      FROM payment_provider_events
     WHERE provider_name = p_provider_name AND provider_event_id = p_provider_event_id;
    IF v_existing_event_payment_id IS NULL OR v_existing_event_payment_id <> p_payment_transaction_id THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Provider event id is already bound to a different payment transaction.';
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
    SELECT 'duplicate_event' AS result_status;
    LEAVE proc;
  END IF;
  SELECT pt.membership_id, pt.user_id, pt.amount, pt.currency, pt.provider_reference, pt.status,
         mp.duration_days, m.status
    INTO v_membership_id, v_user_id, v_expected_amount, v_expected_currency, v_expected_provider_reference,
         v_payment_status, v_duration_days, v_membership_status
    FROM payment_transactions pt
    JOIN memberships m ON m.membership_id = pt.membership_id
    JOIN membership_plans mp ON mp.membership_plan_id = m.membership_plan_id
   WHERE pt.payment_transaction_id = p_payment_transaction_id
     AND pt.provider_name = p_provider_name
   FOR UPDATE;
  IF v_membership_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Payment transaction/provider combination not found.';
  END IF;
  IF v_payment_status = 'succeeded' THEN
    UPDATE payment_provider_events SET processing_status = 'duplicate', processed_at = UTC_TIMESTAMP(6),
           processing_note = 'Payment was already successfully processed.'
     WHERE provider_name = p_provider_name AND provider_event_id = p_provider_event_id;
    SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
    SELECT 'already_processed' AS result_status;
    LEAVE proc;
  END IF;
  IF v_payment_status NOT IN ('initiated','pending') OR v_membership_status <> 'pending' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Payment or membership is not in a payable state.';
  END IF;
  IF p_provider_reference IS NULL OR p_provider_reference = '' OR v_expected_provider_reference IS NULL
     OR p_provider_reference <> v_expected_provider_reference THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Provider reference does not match the initiated payment.';
  END IF;
  IF p_amount IS NULL OR p_currency IS NULL OR p_amount <> v_expected_amount
     OR UPPER(p_currency) <> UPPER(v_expected_currency) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Verified provider amount/currency does not match the expected payment.';
  END IF;
  SET @kui_payment_confirmation = 1;
  UPDATE payment_transactions
     SET status = 'succeeded', verified_at = UTC_TIMESTAMP(6), provider_reference = p_provider_reference
   WHERE payment_transaction_id = p_payment_transaction_id;
  SET @kui_membership_activation = 1;
  UPDATE memberships
     SET status = 'active', starts_at = UTC_TIMESTAMP(6),
         expires_at = DATE_ADD(UTC_TIMESTAMP(6), INTERVAL v_duration_days DAY),
         activated_at = UTC_TIMESTAMP(6), activation_source = 'payment'
   WHERE membership_id = v_membership_id;
  SET @kui_payment_confirmation = 0;
  SET @kui_membership_activation = 0;
  UPDATE payment_provider_events SET processing_status = 'processed', processed_at = UTC_TIMESTAMP(6),
         processing_note = 'Payment verified and membership activated.'
   WHERE provider_name = p_provider_name AND provider_event_id = p_provider_event_id;
  INSERT INTO notifications(user_id, notification_type, title, body, source_type, source_id, deduplication_key, priority)
  VALUES (v_user_id, 'membership.activated', 'KUI membership activated',
          'Your KUI membership payment has been verified and membership is now active.',
          'membership', v_membership_id, CONCAT('membership_activated:', v_membership_id), 'high');
  INSERT INTO outbox_events(event_key, aggregate_type, aggregate_id, event_payload)
  VALUES (CONCAT('membership.activated:', v_membership_id), 'membership', CAST(v_membership_id AS CHAR),
          JSON_OBJECT('membership_id', v_membership_id, 'user_id', v_user_id, 'payment_id', p_payment_transaction_id));
  SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT 'membership_activated' AS result_status, v_membership_id AS membership_id;
END$$

CREATE PROCEDURE sp_reverse_verified_payment(
  IN p_payment_transaction_id BIGINT UNSIGNED,
  IN p_provider_name VARCHAR(50),
  IN p_provider_event_id VARCHAR(180),
  IN p_reason VARCHAR(1000),
  IN p_payload_sha256 CHAR(64)
)
SQL SECURITY DEFINER
proc: BEGIN
  DECLARE v_membership_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_user_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_payment_status VARCHAR(20) DEFAULT NULL;
  DECLARE v_inserted INT DEFAULT 0;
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
       'payment_reversed', 'verified', 'processing', p_payload_sha256);
  SET v_inserted = ROW_COUNT();
  IF v_inserted = 0 THEN
    SELECT payment_transaction_id INTO v_existing_event_payment_id
      FROM payment_provider_events
     WHERE provider_name = p_provider_name AND provider_event_id = p_provider_event_id;
    IF v_existing_event_payment_id IS NULL OR v_existing_event_payment_id <> p_payment_transaction_id THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Provider event id is already bound to a different payment transaction.';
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
    SELECT 'duplicate_event' AS result_status;
    LEAVE proc;
  END IF;
  SELECT membership_id, user_id, status INTO v_membership_id, v_user_id, v_payment_status
    FROM payment_transactions
   WHERE payment_transaction_id = p_payment_transaction_id AND provider_name = p_provider_name
   FOR UPDATE;
  IF v_membership_id IS NULL OR v_payment_status <> 'succeeded' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Only a successfully paid transaction can be reversed.';
  END IF;
  SET @kui_payment_reversal = 1;
  UPDATE payment_transactions SET status = 'reversed', reversed_at = UTC_TIMESTAMP(6), failure_message = p_reason
   WHERE payment_transaction_id = p_payment_transaction_id;
  SET @kui_payment_reversal = 0;
  UPDATE memberships SET status = 'revoked', revoked_at = UTC_TIMESTAMP(6), cancellation_reason = p_reason
   WHERE membership_id = v_membership_id AND status = 'active';
  UPDATE payment_provider_events SET processing_status = 'processed', processed_at = UTC_TIMESTAMP(6), processing_note = p_reason
   WHERE provider_name = p_provider_name AND provider_event_id = p_provider_event_id;
  INSERT INTO notifications(user_id, notification_type, title, body, source_type, source_id, deduplication_key, priority)
  VALUES (v_user_id, 'membership.revoked', 'Membership status changed',
          'A verified payment reversal has changed your KUI membership status. Contact the club administrator for assistance.',
          'membership', v_membership_id, CONCAT('membership_revoked:', v_membership_id), 'high');
  INSERT INTO outbox_events(event_key, aggregate_type, aggregate_id, event_payload)
  VALUES (CONCAT('membership.revoked:', v_membership_id), 'membership', CAST(v_membership_id AS CHAR),
          JSON_OBJECT('membership_id', v_membership_id, 'user_id', v_user_id, 'payment_id', p_payment_transaction_id, 'reason', p_reason));
  SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT 'payment_reversed' AS result_status, v_membership_id AS membership_id;
END$$

CREATE PROCEDURE sp_grant_manual_membership(
  IN p_user_id BIGINT UNSIGNED,
  IN p_plan_id BIGINT UNSIGNED,
  IN p_admin_id BIGINT UNSIGNED,
  IN p_reason VARCHAR(1000)
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_allowed INT DEFAULT 0;
  DECLARE v_active INT DEFAULT 0;
  DECLARE v_duration SMALLINT UNSIGNED DEFAULT 0;
  DECLARE v_membership_id BIGINT UNSIGNED DEFAULT NULL;
  DECLARE v_user_status VARCHAR(24) DEFAULT NULL;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET @kui_actor_user_id = NULL; SET @kui_content_state_change = NULL; SET @kui_membership_activation = NULL; SET @kui_payment_confirmation = NULL; SET @kui_payment_reversal = NULL; SET @kui_status_change_reason = NULL; SET @kui_request_id = NULL; SET @kui_client_ip = NULL; RESIGNAL; END;
  START TRANSACTION;
  SET @kui_actor_user_id = p_admin_id;
  SELECT account_status INTO v_user_status FROM users WHERE user_id = p_user_id FOR UPDATE;
  IF v_user_status IS NULL OR v_user_status <> 'active' THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Manual membership requires an active user.'; END IF;
  SELECT COUNT(*) INTO v_allowed FROM v_user_effective_permissions WHERE user_id = p_admin_id AND permission_key = 'memberships.manage';
  IF v_allowed = 0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Actor does not have memberships.manage permission.'; END IF;
  SELECT COUNT(*) INTO v_active FROM memberships WHERE user_id = p_user_id AND status = 'active' AND expires_at > UTC_TIMESTAMP(6);
  IF v_active > 0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'User already has an active membership.'; END IF;
  IF p_reason IS NULL OR TRIM(p_reason) = '' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'A reason is required for manual membership grants.';
  END IF;
  SELECT duration_days INTO v_duration FROM membership_plans WHERE membership_plan_id = p_plan_id AND is_active = TRUE;
  IF v_duration IS NULL OR v_duration = 0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Membership plan is inactive or unavailable.'; END IF;
  INSERT INTO memberships(user_id, membership_plan_id, status, activation_source)
  VALUES (p_user_id, p_plan_id, 'pending', 'manual');
  SET v_membership_id = LAST_INSERT_ID();
  SET @kui_actor_user_id = p_admin_id;
  SET @kui_membership_activation = 1;
  UPDATE memberships SET status = 'active', starts_at = UTC_TIMESTAMP(6),
       expires_at = DATE_ADD(UTC_TIMESTAMP(6), INTERVAL v_duration DAY),
       activated_at = UTC_TIMESTAMP(6), cancellation_reason = p_reason
   WHERE membership_id = v_membership_id;
  SET @kui_membership_activation = 0;
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (p_admin_id, 'membership.manually_granted', 'memberships', CAST(v_membership_id AS CHAR),
          JSON_OBJECT('user_id', p_user_id, 'plan_id', p_plan_id, 'reason', p_reason), @kui_request_id, @kui_client_ip);
  SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT v_membership_id AS membership_id, 'active' AS membership_status;
END$$

CREATE PROCEDURE sp_expire_memberships()
SQL SECURITY DEFINER
BEGIN
  DECLARE v_expired_count INT DEFAULT 0;
  SET @kui_actor_user_id = NULL;
  UPDATE memberships
     SET status = 'expired'
   WHERE status = 'active' AND expires_at <= UTC_TIMESTAMP(6);
  SET v_expired_count = ROW_COUNT();
  SET @kui_actor_user_id = NULL;
  SELECT v_expired_count AS memberships_expired;
END$$

CREATE PROCEDURE sp_mark_notification_read(
  IN p_notification_id BIGINT UNSIGNED,
  IN p_user_id BIGINT UNSIGNED
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_rows_updated INT DEFAULT 0;
  SET @kui_actor_user_id = p_user_id;
  UPDATE notifications
     SET read_at = COALESCE(read_at, UTC_TIMESTAMP(6))
   WHERE notification_id = p_notification_id AND user_id = p_user_id AND archived_at IS NULL;
  SET v_rows_updated = ROW_COUNT();
  SET @kui_actor_user_id = NULL;
  SELECT v_rows_updated AS rows_updated;
END$$


CREATE PROCEDURE sp_publish_announcement(
  IN p_announcement_id BIGINT UNSIGNED,
  IN p_actor_id BIGINT UNSIGNED
)
SQL SECURITY DEFINER
BEGIN
  DECLARE v_allowed INT DEFAULT 0;
  DECLARE v_status VARCHAR(20) DEFAULT NULL;
  DECLARE v_publish_at DATETIME(6) DEFAULT NULL;
  DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; SET @kui_actor_user_id = NULL; SET @kui_content_state_change = NULL; SET @kui_membership_activation = NULL; SET @kui_payment_confirmation = NULL; SET @kui_payment_reversal = NULL; SET @kui_status_change_reason = NULL; SET @kui_request_id = NULL; SET @kui_client_ip = NULL; RESIGNAL; END;
  START TRANSACTION;
  SET @kui_actor_user_id = p_actor_id;
  SELECT status, publish_at INTO v_status, v_publish_at
    FROM announcements WHERE announcement_id = p_announcement_id FOR UPDATE;
  IF v_status IS NULL OR v_status NOT IN ('draft','scheduled') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Announcement is not in a publishable state.';
  END IF;
  IF v_publish_at IS NOT NULL AND v_publish_at > UTC_TIMESTAMP(6) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'This announcement is scheduled for a future time.';
  END IF;
  SELECT COUNT(*) INTO v_allowed FROM v_user_effective_permissions
    WHERE user_id = p_actor_id AND permission_key = 'announcements.manage';
  IF v_allowed = 0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Actor does not have announcements.manage permission.'; END IF;
  UPDATE announcements SET status = 'published', published_at = UTC_TIMESTAMP(6)
   WHERE announcement_id = p_announcement_id;
  SET @kui_actor_user_id = NULL;
  SET @kui_content_state_change = NULL;
  SET @kui_membership_activation = NULL;
  SET @kui_payment_confirmation = NULL;
  SET @kui_payment_reversal = NULL;
  SET @kui_status_change_reason = NULL;
  SET @kui_request_id = NULL;
  SET @kui_client_ip = NULL;
  COMMIT;
  SELECT p_announcement_id AS announcement_id, 'published' AS announcement_status;
END$$

DELIMITER ;
