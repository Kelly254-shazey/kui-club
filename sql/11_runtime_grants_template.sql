-- ============================================================================
-- KUI CLUB PLATFORM — LEAST-PRIVILEGE RUNTIME GRANTS TEMPLATE
-- Run as DBA after installing KUI_Club_MySQL_Production.sql.
-- Replace placeholders (<APP_DB_HOST>, <STRONG_PASSWORD>) before execution.
-- Never grant DDL privileges or EXECUTE on sp_bootstrap_first_super_admin to the API.
-- ============================================================================

-- 1. Create dedicated API runtime account (TLS required, private subnet only)
CREATE USER IF NOT EXISTS 'kui_api_runtime'@'<APP_DB_HOST>'
  IDENTIFIED BY '<STRONG_PASSWORD>'
  REQUIRE SSL;

-- 2. Base table DML privileges (physical deletes on users and audit_logs are blocked by triggers)
GRANT SELECT, INSERT, UPDATE, DELETE ON kui_club.* TO 'kui_api_runtime'@'<APP_DB_HOST>';

-- 3. Stored procedure execution privileges (37 application routines; excludes sp_bootstrap_first_super_admin)
GRANT EXECUTE ON PROCEDURE kui_club.sp_register_student TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_verify_student_email TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_approve_student_registration TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_assign_user_role TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_revoke_user_role TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_set_user_account_status TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_reset_password_with_token TO 'kui_api_runtime'@'<APP_DB_HOST>';

GRANT EXECUTE ON PROCEDURE kui_club.sp_request_content_publication TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_moderate_content TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_rate_project TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_accept_question_answer TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_submit_content_report TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_open_moderation_appeal TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_decide_moderation_appeal TO 'kui_api_runtime'@'<APP_DB_HOST>';

GRANT EXECUTE ON PROCEDURE kui_club.sp_request_idea_collaboration TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_review_idea_collaboration TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_respond_to_idea_invitation TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_create_coding_group TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_request_group_join TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_review_group_join_request TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_leave_group TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_transfer_group_leadership TO 'kui_api_runtime'@'<APP_DB_HOST>';

GRANT EXECUTE ON PROCEDURE kui_club.sp_publish_event TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_cancel_event TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_register_for_event TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_cancel_event_registration TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_invite_user_to_event TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_respond_to_event_invitation TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_publish_announcement TO 'kui_api_runtime'@'<APP_DB_HOST>';

GRANT EXECUTE ON PROCEDURE kui_club.sp_create_membership_checkout TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_record_provider_checkout TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_process_verified_payment TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_record_verified_payment_failure TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_reverse_verified_payment TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_grant_manual_membership TO 'kui_api_runtime'@'<APP_DB_HOST>';
GRANT EXECUTE ON PROCEDURE kui_club.sp_expire_memberships TO 'kui_api_runtime'@'<APP_DB_HOST>';

GRANT EXECUTE ON PROCEDURE kui_club.sp_mark_notification_read TO 'kui_api_runtime'@'<APP_DB_HOST>';

FLUSH PRIVILEGES;
