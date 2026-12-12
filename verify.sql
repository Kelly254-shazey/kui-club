-- KUI Club post-import verification (read-only).
-- Run with: mysql --defaults-extra-file=<client.cnf> --table kui_club < verify.sql
-- Uses DATABASE() so DB_NAME from the install script is respected.

SELECT '--- object inventory ---' AS section;

SELECT object_type, COUNT(*) AS object_count
FROM (
  SELECT 'base_table' AS object_type FROM information_schema.TABLES
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'BASE TABLE'
  UNION ALL
  SELECT 'view' FROM information_schema.TABLES
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'VIEW'
  UNION ALL
  SELECT 'trigger' FROM information_schema.TRIGGERS
    WHERE TRIGGER_SCHEMA = DATABASE()
  UNION ALL
  SELECT 'stored_procedure' FROM information_schema.ROUTINES
    WHERE ROUTINE_SCHEMA = DATABASE() AND ROUTINE_TYPE = 'PROCEDURE'
  UNION ALL
  SELECT 'scheduled_event' FROM information_schema.EVENTS
    WHERE EVENT_SCHEMA = DATABASE()
) objects
GROUP BY object_type
ORDER BY object_type;

SELECT '--- required objects for the development backend ---' AS section;

SELECT object_name,
       MAX(CASE WHEN found > 0 THEN 'present' ELSE 'MISSING' END) AS status
FROM (
  SELECT 'v_user_effective_permissions' AS object_name, COUNT(*) AS found FROM information_schema.TABLES
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'v_user_effective_permissions'
  UNION ALL SELECT 'v_open_moderation_reports', COUNT(*) FROM information_schema.TABLES
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'v_open_moderation_reports'
  UNION ALL SELECT 'v_pending_moderation_appeals', COUNT(*) FROM information_schema.TABLES
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'v_pending_moderation_appeals'
  UNION ALL SELECT 'v_group_join_request_queue', COUNT(*) FROM information_schema.TABLES
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'v_group_join_request_queue'
  UNION ALL SELECT 'sp_register_student', COUNT(*) FROM information_schema.ROUTINES
    WHERE ROUTINE_SCHEMA = DATABASE() AND ROUTINE_NAME = 'sp_register_student'
  UNION ALL SELECT 'sp_assign_user_role', COUNT(*) FROM information_schema.ROUTINES
    WHERE ROUTINE_SCHEMA = DATABASE() AND ROUTINE_NAME = 'sp_assign_user_role'
  UNION ALL SELECT 'sp_mark_notification_read', COUNT(*) FROM information_schema.ROUTINES
    WHERE ROUTINE_SCHEMA = DATABASE() AND ROUTINE_NAME = 'sp_mark_notification_read'
  UNION ALL SELECT 'discussion_threads', COUNT(*) FROM information_schema.TABLES
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'discussion_threads'
  UNION ALL SELECT 'audit_logs_immutable_triggers', COUNT(*) FROM information_schema.TRIGGERS
    WHERE TRIGGER_SCHEMA = DATABASE() AND TRIGGER_NAME IN ('bu_audit_logs_immutable', 'bd_audit_logs_immutable')
) required
GROUP BY object_name
ORDER BY object_name;

SELECT '--- deployment marker ---' AS section;
SELECT version_name, checksum_sha256, installed_at FROM schema_versions ORDER BY version_id DESC LIMIT 5;

SELECT '--- seed data ---' AS section;
SELECT
  (SELECT COUNT(*) FROM departments) AS departments,
  (SELECT COUNT(*) FROM departments WHERE is_active = 1) AS active_departments,
  (SELECT COUNT(*) FROM email_domain_policies) AS email_domain_policies,
  (SELECT COUNT(*) FROM roles) AS roles,
  (SELECT COUNT(*) FROM permissions) AS permissions,
  (SELECT COUNT(*) FROM membership_plans WHERE is_active = 1) AS active_membership_plans,
  (SELECT COUNT(*) FROM site_settings) AS site_settings,
  (SELECT COUNT(*) FROM feature_flags) AS feature_flags;

SELECT '--- department codes (registration depends on these) ---' AS section;
SELECT department_id, department_code, department_name, is_active FROM departments ORDER BY department_id;

SELECT '--- Q&A objects removed from this installer (expect 0) ---' AS section;
SELECT COUNT(*) AS qa_tables FROM information_schema.TABLES
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('questions', 'answers', 'question_categories', 'discussion_comments');

SELECT '--- Laravel support tables (run artisan migrate for these) ---' AS section;
SELECT TABLE_NAME FROM information_schema.TABLES
WHERE TABLE_SCHEMA = DATABASE()
  AND TABLE_NAME IN ('cache', 'cache_locks', 'jobs', 'job_batches', 'failed_jobs', 'personal_access_tokens', 'migrations')
ORDER BY TABLE_NAME;
