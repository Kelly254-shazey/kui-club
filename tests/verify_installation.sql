-- ============================================================================
-- KUI CLUB PLATFORM — POST-INSTALLATION VERIFICATION SCRIPT
-- Run after importing KUI_Club_MySQL_Production.sql to verify object counts
-- and baseline seed records.
-- ============================================================================

USE kui_club;

SELECT 'base_tables' AS check_item, COUNT(*) AS actual_count, 71 AS expected_count,
       CASE WHEN COUNT(*) = 71 THEN 'PASS' ELSE 'FAIL' END AS status
  FROM information_schema.tables
 WHERE table_schema = 'kui_club' AND table_type = 'BASE TABLE'
UNION ALL
SELECT 'views', COUNT(*), 37,
       CASE WHEN COUNT(*) = 37 THEN 'PASS' ELSE 'FAIL' END
  FROM information_schema.views
 WHERE table_schema = 'kui_club'
UNION ALL
SELECT 'triggers', COUNT(*), 59,
       CASE WHEN COUNT(*) = 59 THEN 'PASS' ELSE 'FAIL' END
  FROM information_schema.triggers
 WHERE trigger_schema = 'kui_club'
UNION ALL
SELECT 'stored_procedures', COUNT(*), 38,
       CASE WHEN COUNT(*) = 38 THEN 'PASS' ELSE 'FAIL' END
  FROM information_schema.routines
 WHERE routine_schema = 'kui_club' AND routine_type = 'PROCEDURE'
UNION ALL
SELECT 'scheduled_events', COUNT(*), 3,
       CASE WHEN COUNT(*) = 3 THEN 'PASS' ELSE 'FAIL' END
  FROM information_schema.events
 WHERE event_schema = 'kui_club'
UNION ALL
SELECT 'fulltext_indexes', COUNT(DISTINCT index_name), 12,
       CASE WHEN COUNT(DISTINCT index_name) = 12 THEN 'PASS' ELSE 'FAIL' END
  FROM information_schema.statistics
 WHERE table_schema = 'kui_club' AND index_type = 'FULLTEXT'
UNION ALL
SELECT 'seed_departments', COUNT(*), 1,
       CASE WHEN COUNT(*) >= 1 THEN 'PASS' ELSE 'FAIL' END
  FROM departments
UNION ALL
SELECT 'seed_roles', COUNT(*), 6,
       CASE WHEN COUNT(*) = 6 THEN 'PASS' ELSE 'FAIL' END
  FROM roles
UNION ALL
SELECT 'seed_permissions', COUNT(*), 31,
       CASE WHEN COUNT(*) = 31 THEN 'PASS' ELSE 'FAIL' END
  FROM permissions
UNION ALL
SELECT 'seed_resource_categories', COUNT(*), 8,
       CASE WHEN COUNT(*) = 8 THEN 'PASS' ELSE 'FAIL' END
  FROM resource_categories
UNION ALL
SELECT 'seed_question_categories', COUNT(*), 4,
       CASE WHEN COUNT(*) = 4 THEN 'PASS' ELSE 'FAIL' END
  FROM question_categories
UNION ALL
SELECT 'seed_site_settings', COUNT(*), 3,
       CASE WHEN COUNT(*) = 3 THEN 'PASS' ELSE 'FAIL' END
  FROM site_settings
UNION ALL
SELECT 'seed_feature_flags', COUNT(*), 3,
       CASE WHEN COUNT(*) = 3 THEN 'PASS' ELSE 'FAIL' END
  FROM feature_flags
UNION ALL
SELECT 'seed_schema_versions', COUNT(*), 1,
       CASE WHEN COUNT(*) = 1 THEN 'PASS' ELSE 'FAIL' END
  FROM schema_versions;
