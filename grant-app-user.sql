-- Least-privilege grants for the Laravel web application user.
-- Replace the placeholder host/password, then run as a DBA AFTER importing the installer.
-- Never grant CREATE, ALTER, DROP, TRIGGER, EVENT or GRANT OPTION to the web user.
-- sp_bootstrap_first_super_admin is deliberately excluded: it is a one-time DBA-only call.

-- CREATE USER 'kui_app'@'localhost' IDENTIFIED BY '<generate a strong secret>';
-- Store the secret only in backend/.env, never in source control.

GRANT SELECT, INSERT, UPDATE, DELETE ON kui_club.* TO 'kui_app'@'localhost';

GRANT EXECUTE ON PROCEDURE kui_club.sp_register_student TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_verify_student_email TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_approve_student_registration TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_assign_user_role TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_revoke_user_role TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_request_group_join TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_review_group_join_request TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_leave_group TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_register_for_event TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_cancel_event_registration TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_request_idea_collaboration TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_review_idea_collaboration TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_request_content_publication TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_moderate_content TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_process_verified_payment TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_reverse_verified_payment TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_grant_manual_membership TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_expire_memberships TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_mark_notification_read TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_publish_announcement TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_create_membership_checkout TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_record_provider_checkout TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_create_coding_group TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_respond_to_idea_invitation TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_rate_project TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_publish_event TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_cancel_event TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_submit_content_report TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_open_moderation_appeal TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_decide_moderation_appeal TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_reset_password_with_token TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_set_user_account_status TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_invite_user_to_event TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_respond_to_event_invitation TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_transfer_group_leadership TO 'kui_app'@'localhost';
GRANT EXECUTE ON PROCEDURE kui_club.sp_record_verified_payment_failure TO 'kui_app'@'localhost';

-- Verify:
-- SHOW GRANTS FOR 'kui_app'@'localhost';
-- 36 application procedures granted; sp_bootstrap_first_super_admin excluded.
