-- MySQL dump 10.13  Distrib 8.0.46, for Win64 (x86_64)
--
-- Host: localhost    Database: kui_club
-- ------------------------------------------------------
-- Server version	8.0.46

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `academic_resource_versions`
--

DROP TABLE IF EXISTS `academic_resource_versions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `academic_resource_versions` (
  `resource_version_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `content_id` bigint unsigned NOT NULL,
  `version_no` int unsigned NOT NULL,
  `attachment_id` bigint unsigned DEFAULT NULL,
  `external_url` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `change_summary` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `uploaded_by` bigint unsigned NOT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`resource_version_id`),
  UNIQUE KEY `uq_resource_version_number` (`content_id`,`version_no`),
  KEY `ix_resource_versions_attachment` (`attachment_id`),
  KEY `fk_resource_versions_uploader` (`uploaded_by`),
  CONSTRAINT `fk_resource_versions_attachment` FOREIGN KEY (`attachment_id`) REFERENCES `content_attachments` (`attachment_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_resource_versions_resource` FOREIGN KEY (`content_id`) REFERENCES `academic_resources` (`content_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_resource_versions_uploader` FOREIGN KEY (`uploaded_by`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_resource_version_source` CHECK (((`attachment_id` is not null) or (`external_url` is not null)))
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `academic_resource_versions`
--

LOCK TABLES `academic_resource_versions` WRITE;
/*!40000 ALTER TABLE `academic_resource_versions` DISABLE KEYS */;
INSERT INTO `academic_resource_versions` VALUES (1,1,1,1,NULL,NULL,4,'2026-12-06 00:11:53.113172');
/*!40000 ALTER TABLE `academic_resource_versions` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `bi_resource_version_validate_attachment` BEFORE INSERT ON `academic_resource_versions` FOR EACH ROW BEGIN
  DECLARE v_content_id BIGINT UNSIGNED DEFAULT NULL;
  IF NEW.attachment_id IS NOT NULL THEN
    SELECT content_id INTO v_content_id FROM content_attachments WHERE attachment_id = NEW.attachment_id;
    IF v_content_id IS NULL OR v_content_id <> NEW.content_id THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Resource version attachment must belong to the same resource content item.';
    END IF;
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `academic_resources`
--

DROP TABLE IF EXISTS `academic_resources`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `academic_resources` (
  `content_id` bigint unsigned NOT NULL,
  `category_id` bigint unsigned NOT NULL,
  `course_unit_id` bigint unsigned DEFAULT NULL,
  `academic_term_id` bigint unsigned DEFAULT NULL,
  `title` varchar(300) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `resource_type` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `publication_year` smallint unsigned DEFAULT NULL,
  `external_url` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `sharing_policy` varchar(24) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'club_approved',
  `copyright_note` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`content_id`),
  KEY `ix_academic_resources_category` (`category_id`,`resource_type`),
  KEY `ix_academic_resources_course` (`course_unit_id`,`academic_term_id`),
  KEY `fk_academic_resources_term` (`academic_term_id`),
  FULLTEXT KEY `ft_academic_resources_title_desc` (`title`,`description`),
  CONSTRAINT `fk_academic_resources_category` FOREIGN KEY (`category_id`) REFERENCES `resource_categories` (`category_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_academic_resources_content` FOREIGN KEY (`content_id`) REFERENCES `content_items` (`content_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_academic_resources_course` FOREIGN KEY (`course_unit_id`) REFERENCES `course_units` (`course_unit_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_academic_resources_term` FOREIGN KEY (`academic_term_id`) REFERENCES `academic_terms` (`academic_term_id`) ON DELETE SET NULL,
  CONSTRAINT `chk_academic_resource_sharing` CHECK ((`sharing_policy` in (_utf8mb4'club_approved',_utf8mb4'author_owned',_utf8mb4'licensed',_utf8mb4'restricted'))),
  CONSTRAINT `chk_academic_resource_source` CHECK (((`external_url` is not null) or (`description` is not null) or (`title` <> _utf8mb4''))),
  CONSTRAINT `chk_academic_resource_type` CHECK ((`resource_type` in (_utf8mb4'lecture_note',_utf8mb4'past_paper',_utf8mb4'journal',_utf8mb4'tutorial',_utf8mb4'practical',_utf8mb4'video_tutorial',_utf8mb4'reference',_utf8mb4'other')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `academic_resources`
--

LOCK TABLES `academic_resources` WRITE;
/*!40000 ALTER TABLE `academic_resources` DISABLE KEYS */;
INSERT INTO `academic_resources` VALUES (1,1,NULL,NULL,'Notes','Study notes','lecture_note',NULL,NULL,'author_owned',NULL);
/*!40000 ALTER TABLE `academic_resources` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `bi_academic_resources_type` BEFORE INSERT ON `academic_resources` FOR EACH ROW BEGIN
  DECLARE v_type VARCHAR(32);
  SELECT content_type INTO v_type FROM content_items WHERE content_id = NEW.content_id;
  IF v_type IS NULL OR v_type <> 'academic_resource' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'academic_resources.content_id must reference academic_resource content.';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `academic_terms`
--

DROP TABLE IF EXISTS `academic_terms`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `academic_terms` (
  `academic_term_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `term_code` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `term_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `academic_year` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `starts_on` date NOT NULL,
  `ends_on` date NOT NULL,
  `is_current` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`academic_term_id`),
  UNIQUE KEY `uq_academic_terms_code` (`term_code`),
  KEY `ix_academic_terms_dates` (`starts_on`,`ends_on`),
  CONSTRAINT `chk_academic_term_dates` CHECK ((`ends_on` >= `starts_on`))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `academic_terms`
--

LOCK TABLES `academic_terms` WRITE;
/*!40000 ALTER TABLE `academic_terms` DISABLE KEYS */;
/*!40000 ALTER TABLE `academic_terms` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `announcements`
--

DROP TABLE IF EXISTS `announcements`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `announcements` (
  `announcement_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `created_by` bigint unsigned NOT NULL,
  `related_event_id` bigint unsigned DEFAULT NULL,
  `title` varchar(300) COLLATE utf8mb4_unicode_ci NOT NULL,
  `body` mediumtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'draft',
  `audience` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'all',
  `publish_at` datetime(6) DEFAULT NULL,
  `expires_at` datetime(6) DEFAULT NULL,
  `published_at` datetime(6) DEFAULT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`announcement_id`),
  KEY `ix_announcements_publish` (`status`,`publish_at`,`expires_at`),
  KEY `ix_announcements_event` (`related_event_id`),
  KEY `fk_announcements_creator` (`created_by`),
  FULLTEXT KEY `ft_announcements_title_body` (`title`,`body`),
  CONSTRAINT `fk_announcements_creator` FOREIGN KEY (`created_by`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_announcements_event` FOREIGN KEY (`related_event_id`) REFERENCES `events` (`event_id`) ON DELETE SET NULL,
  CONSTRAINT `chk_announcement_audience` CHECK ((`audience` in (_utf8mb4'all',_utf8mb4'students',_utf8mb4'members',_utf8mb4'group_leaders',_utf8mb4'staff'))),
  CONSTRAINT `chk_announcement_dates` CHECK (((`expires_at` is null) or (`publish_at` is null) or (`expires_at` > `publish_at`))),
  CONSTRAINT `chk_announcement_status` CHECK ((`status` in (_utf8mb4'draft',_utf8mb4'scheduled',_utf8mb4'published',_utf8mb4'expired',_utf8mb4'withdrawn')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `announcements`
--

LOCK TABLES `announcements` WRITE;
/*!40000 ALTER TABLE `announcements` DISABLE KEYS */;
/*!40000 ALTER TABLE `announcements` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `ai_announcements_audit` AFTER INSERT ON `announcements` FOR EACH ROW BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'announcement.created', 'announcements', CAST(NEW.announcement_id AS CHAR),
          JSON_OBJECT('status', NEW.status, 'audience', NEW.audience, 'related_event_id', NEW.related_event_id),
          @kui_request_id, @kui_client_ip);
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `au_announcements_audit` AFTER UPDATE ON `announcements` FOR EACH ROW BEGIN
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
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `answers`
--

DROP TABLE IF EXISTS `answers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `answers` (
  `content_id` bigint unsigned NOT NULL,
  `question_id` bigint unsigned NOT NULL,
  `is_accepted` tinyint(1) NOT NULL DEFAULT '0',
  `accepted_at` datetime(6) DEFAULT NULL,
  `answer_body` mediumtext COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`content_id`),
  KEY `ix_answers_question` (`question_id`,`is_accepted`,`content_id`),
  FULLTEXT KEY `ft_answers_body` (`answer_body`),
  CONSTRAINT `fk_answers_content` FOREIGN KEY (`content_id`) REFERENCES `content_items` (`content_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_answers_question` FOREIGN KEY (`question_id`) REFERENCES `questions` (`content_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `answers`
--

LOCK TABLES `answers` WRITE;
/*!40000 ALTER TABLE `answers` DISABLE KEYS */;
/*!40000 ALTER TABLE `answers` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `bi_answers_type` BEFORE INSERT ON `answers` FOR EACH ROW BEGIN
  DECLARE v_type VARCHAR(32);
  SELECT content_type INTO v_type FROM content_items WHERE content_id = NEW.content_id;
  IF v_type IS NULL OR v_type <> 'answer' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'answers.content_id must reference answer content.';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `api_idempotency_keys`
--

DROP TABLE IF EXISTS `api_idempotency_keys`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `api_idempotency_keys` (
  `idempotency_record_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `actor_user_id` bigint unsigned DEFAULT NULL,
  `idempotency_key` varchar(160) COLLATE utf8mb4_unicode_ci NOT NULL,
  `request_hash` char(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `response_status` smallint unsigned DEFAULT NULL,
  `response_body` json DEFAULT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `expires_at` datetime(6) NOT NULL,
  PRIMARY KEY (`idempotency_record_id`),
  UNIQUE KEY `uq_api_idempotency_actor_key` (`actor_user_id`,`idempotency_key`),
  KEY `ix_api_idempotency_expiry` (`expires_at`),
  CONSTRAINT `fk_api_idempotency_actor` FOREIGN KEY (`actor_user_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `api_idempotency_keys`
--

LOCK TABLES `api_idempotency_keys` WRITE;
/*!40000 ALTER TABLE `api_idempotency_keys` DISABLE KEYS */;
/*!40000 ALTER TABLE `api_idempotency_keys` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `audit_logs`
--

DROP TABLE IF EXISTS `audit_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `audit_logs` (
  `audit_log_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `actor_user_id` bigint unsigned DEFAULT NULL,
  `action_key` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `entity_type` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `entity_id` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `before_data` json DEFAULT NULL,
  `after_data` json DEFAULT NULL,
  `request_id` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ip_address` varbinary(16) DEFAULT NULL,
  `user_agent_hash` char(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`audit_log_id`),
  KEY `ix_audit_entity` (`entity_type`,`entity_id`,`created_at`),
  KEY `ix_audit_actor` (`actor_user_id`,`created_at`),
  KEY `ix_audit_action` (`action_key`,`created_at`),
  KEY `ix_audit_request` (`request_id`),
  CONSTRAINT `fk_audit_actor` FOREIGN KEY (`actor_user_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB AUTO_INCREMENT=58 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `audit_logs`
--

LOCK TABLES `audit_logs` WRITE;
/*!40000 ALTER TABLE `audit_logs` DISABLE KEYS */;
INSERT INTO `audit_logs` VALUES (1,NULL,'config.site_setting_created','site_settings','platform_name',NULL,'{\"is_public\": 1, \"setting_value\": \"KUI Club\"}',NULL,NULL,NULL,'2026-11-26 16:14:34.165099'),(2,NULL,'config.site_setting_created','site_settings','default_timezone',NULL,'{\"is_public\": 0, \"setting_value\": \"Africa/Nairobi\"}',NULL,NULL,NULL,'2026-11-26 16:14:34.165099'),(3,NULL,'config.site_setting_created','site_settings','registration_policy',NULL,'{\"is_public\": 0, \"setting_value\": {\"department_scope\": \"Computing and Informatics\", \"email_domain_configured\": false, \"university_email_required\": true}}',NULL,NULL,NULL,'2026-11-26 16:14:34.165099'),(4,NULL,'config.feature_flag_created','feature_flags','event_registration',NULL,'{\"is_enabled\": 1, \"rollout_percent\": 100}',NULL,NULL,NULL,'2026-11-26 16:14:34.397688'),(5,NULL,'config.feature_flag_created','feature_flags','sms_notifications',NULL,'{\"is_enabled\": 0, \"rollout_percent\": 0}',NULL,NULL,NULL,'2026-11-26 16:14:34.397688'),(6,NULL,'config.feature_flag_created','feature_flags','premium_membership',NULL,'{\"is_enabled\": 0, \"rollout_percent\": 0}',NULL,NULL,NULL,'2026-11-26 16:14:34.397688'),(7,NULL,'membership.plan_created','membership_plans','1',NULL,'{\"currency\": \"KES\", \"is_active\": 1, \"plan_code\": \"student_weekly\", \"price_amount\": 30.00, \"duration_days\": 7}',NULL,NULL,NULL,'2026-11-26 16:14:35.208744'),(8,NULL,'membership.plan_created','membership_plans','2',NULL,'{\"currency\": \"KES\", \"is_active\": 1, \"plan_code\": \"student_monthly\", \"price_amount\": 100.00, \"duration_days\": 30}',NULL,NULL,NULL,'2026-11-26 16:14:35.208744'),(9,NULL,'membership.plan_created','membership_plans','3',NULL,'{\"currency\": \"KES\", \"is_active\": 1, \"plan_code\": \"student_semester\", \"price_amount\": 300.00, \"duration_days\": 120}',NULL,NULL,NULL,'2026-11-26 16:14:35.208744'),(10,NULL,'membership.plan_created','membership_plans','4',NULL,'{\"currency\": \"KES\", \"is_active\": 1, \"plan_code\": \"other_weekly\", \"price_amount\": 50.00, \"duration_days\": 7}',NULL,NULL,NULL,'2026-11-26 16:14:35.208744'),(11,NULL,'membership.plan_created','membership_plans','5',NULL,'{\"currency\": \"KES\", \"is_active\": 1, \"plan_code\": \"other_monthly\", \"price_amount\": 200.00, \"duration_days\": 30}',NULL,NULL,NULL,'2026-11-26 16:14:35.208744'),(12,NULL,'membership.plan_created','membership_plans','6',NULL,'{\"currency\": \"KES\", \"is_active\": 1, \"plan_code\": \"other_semester\", \"price_amount\": 400.00, \"duration_days\": 120}',NULL,NULL,NULL,'2026-11-26 16:14:35.208744'),(13,NULL,'config.feature_flag_changed','feature_flags','premium_membership','{\"is_enabled\": 0, \"rollout_percent\": 0}','{\"is_enabled\": 1, \"rollout_percent\": 0}',NULL,NULL,NULL,'2026-11-26 22:14:31.992979'),(14,NULL,'security.email_domain_policy_created','email_domain_policies','1',NULL,'{\"is_allowed\": 1, \"email_domain\": \"student.kibu.ac.ke\", \"department_id\": 1, \"requires_manual_approval\": 0}',NULL,NULL,NULL,'2026-11-27 10:28:30.383761'),(15,NULL,'security.email_domain_policy_created','email_domain_policies','2',NULL,'{\"is_allowed\": 1, \"email_domain\": \"student.kibu.ac.ke\", \"department_id\": 2, \"requires_manual_approval\": 0}',NULL,NULL,NULL,'2026-11-27 10:28:30.383761'),(16,NULL,'user.created','users','1',NULL,'{\"department_id\": 1, \"account_status\": \"pending_verification\"}',NULL,NULL,NULL,'2026-11-27 10:31:57.072836'),(17,NULL,'user.created','users','2',NULL,'{\"department_id\": 1, \"account_status\": \"pending_verification\"}',NULL,NULL,NULL,'2026-11-27 10:33:15.624295'),(18,NULL,'user.updated_sensitive','users','1','{\"department_id\": 1, \"account_status\": \"pending_verification\", \"email_verified\": false}','{\"department_id\": 1, \"account_status\": \"active\", \"email_verified\": true}',NULL,NULL,NULL,'2026-11-27 10:34:15.198770'),(19,NULL,'rbac.role_assigned','user_roles','1',NULL,'{\"role_id\": 6, \"user_id\": 1, \"expires_at\": null}',NULL,NULL,NULL,'2026-11-27 10:34:16.407346'),(20,NULL,'user.updated_sensitive','users','2','{\"department_id\": 1, \"account_status\": \"pending_verification\", \"email_verified\": false}','{\"department_id\": 1, \"account_status\": \"active\", \"email_verified\": true}',NULL,NULL,NULL,'2026-11-27 10:34:56.439522'),(21,NULL,'rbac.role_assigned','user_roles','2',NULL,'{\"role_id\": 6, \"user_id\": 2, \"expires_at\": null}',NULL,NULL,NULL,'2026-11-27 10:34:56.535104'),(22,1,'membership.created','memberships','1',NULL,'{\"status\": \"pending\", \"plan_id\": 1, \"user_id\": 1}',NULL,NULL,NULL,'2026-11-27 11:53:37.582958'),(23,1,'payment.initiated','payment_transactions','1',NULL,'{\"amount\": 30.00, \"status\": \"initiated\", \"currency\": \"KES\", \"provider\": \"payhero\", \"membership_id\": 1}',NULL,NULL,NULL,'2026-11-27 11:53:37.616782'),(24,1,'payment.status_changed','payment_transactions','1','{\"status\": \"initiated\"}','{\"status\": \"pending\", \"reversed_at\": null, \"verified_at\": null}',NULL,NULL,NULL,'2026-11-27 11:53:40.189971'),(25,2,'membership.created','memberships','2',NULL,'{\"status\": \"pending\", \"plan_id\": 1, \"user_id\": 2}',NULL,NULL,NULL,'2026-11-27 13:00:58.573274'),(26,2,'payment.initiated','payment_transactions','2',NULL,'{\"amount\": 30.00, \"status\": \"initiated\", \"currency\": \"KES\", \"provider\": \"payhero\", \"membership_id\": 2}',NULL,NULL,NULL,'2026-11-27 13:00:58.830283'),(27,2,'membership.created','memberships','3',NULL,'{\"status\": \"pending\", \"plan_id\": 1, \"user_id\": 2}',NULL,NULL,NULL,'2026-11-27 15:16:50.291958'),(28,2,'payment.initiated','payment_transactions','3',NULL,'{\"amount\": 30.00, \"status\": \"initiated\", \"currency\": \"KES\", \"provider\": \"payhero\", \"membership_id\": 3}',NULL,NULL,NULL,'2026-11-27 15:16:50.535767'),(29,2,'payment.status_changed','payment_transactions','3','{\"status\": \"initiated\"}','{\"status\": \"pending\", \"reversed_at\": null, \"verified_at\": null}',NULL,NULL,NULL,'2026-11-27 15:16:52.533605'),(30,1,'membership.created','memberships','4',NULL,'{\"status\": \"pending\", \"plan_id\": 1, \"user_id\": 1}',NULL,NULL,NULL,'2026-11-27 16:05:53.986588'),(31,1,'payment.initiated','payment_transactions','4',NULL,'{\"amount\": 30.00, \"status\": \"initiated\", \"currency\": \"KES\", \"provider\": \"payhero\", \"membership_id\": 4}',NULL,NULL,NULL,'2026-11-27 16:05:54.151852'),(32,1,'payment.status_changed','payment_transactions','4','{\"status\": \"initiated\"}','{\"status\": \"pending\", \"reversed_at\": null, \"verified_at\": null}',NULL,NULL,NULL,'2026-11-27 16:05:54.856267'),(33,2,'membership.created','memberships','5',NULL,'{\"status\": \"pending\", \"plan_id\": 1, \"user_id\": 2}',NULL,NULL,NULL,'2026-11-27 16:09:39.298113'),(34,2,'payment.initiated','payment_transactions','5',NULL,'{\"amount\": 30.00, \"status\": \"initiated\", \"currency\": \"KES\", \"provider\": \"payhero\", \"membership_id\": 5}',NULL,NULL,NULL,'2026-11-27 16:09:39.425342'),(35,2,'payment.status_changed','payment_transactions','5','{\"status\": \"initiated\"}','{\"status\": \"pending\", \"reversed_at\": null, \"verified_at\": null}',NULL,NULL,NULL,'2026-11-27 16:09:39.719792'),(36,1,'membership.created','memberships','6',NULL,'{\"status\": \"pending\", \"plan_id\": 1, \"user_id\": 1}',NULL,NULL,NULL,'2026-11-27 16:50:22.801316'),(37,1,'payment.initiated','payment_transactions','6',NULL,'{\"amount\": 30.00, \"status\": \"initiated\", \"currency\": \"KES\", \"provider\": \"payhero\", \"membership_id\": 6}',NULL,NULL,NULL,'2026-11-27 16:50:23.727729'),(38,NULL,'user.created','users','3',NULL,'{\"department_id\": 1, \"account_status\": \"pending_verification\"}',NULL,NULL,NULL,'2026-12-04 11:22:02.991316'),(39,NULL,'user.created','users','4',NULL,'{\"department_id\": 1, \"account_status\": \"pending_verification\"}',NULL,NULL,NULL,'2026-12-04 12:03:37.850028'),(40,NULL,'user.created','users','5',NULL,'{\"department_id\": 1, \"account_status\": \"pending_verification\"}',NULL,NULL,NULL,'2026-12-04 20:28:22.388144'),(41,NULL,'user.created','users','6',NULL,'{\"department_id\": 1, \"account_status\": \"pending_verification\"}',NULL,NULL,NULL,'2026-12-04 20:40:45.168496'),(42,NULL,'user.updated_sensitive','users','4','{\"department_id\": 1, \"account_status\": \"pending_verification\", \"email_verified\": false}','{\"department_id\": 1, \"account_status\": \"active\", \"email_verified\": true}',NULL,NULL,NULL,'2026-12-04 22:02:16.991409'),(43,NULL,'rbac.role_assigned','user_roles','3',NULL,'{\"role_id\": 6, \"user_id\": 4, \"expires_at\": null}',NULL,NULL,NULL,'2026-12-04 22:02:27.284943'),(44,NULL,'user.created','users','8',NULL,'{\"department_id\": 1, \"account_status\": \"pending_verification\"}',NULL,NULL,NULL,'2026-12-05 10:45:35.619877'),(45,4,'content.created','content_items','1',NULL,'{\"status\": \"draft\", \"owner_id\": 4, \"visibility\": \"public\", \"content_type\": \"academic_resource\"}','3edb0e7b-9d88-4676-84b8-d0db26c8e54f',_binary '127.0.0.1',NULL,'2026-12-06 00:11:48.713223'),(46,4,'content.lifecycle_or_access_changed','content_items','1','{\"status\": \"draft\", \"owner_id\": 4, \"visibility\": \"public\"}','{\"status\": \"pending_review\", \"owner_id\": 4, \"visibility\": \"public\"}','3edb0e7b-9d88-4676-84b8-d0db26c8e54f',_binary '127.0.0.1',NULL,'2026-12-06 00:11:53.964642'),(47,NULL,'rbac.role_assigned','user_roles','4',NULL,'{\"role_id\": 1, \"user_id\": 4, \"expires_at\": null}',NULL,NULL,NULL,'2026-12-06 16:00:42.786864'),(48,NULL,'rbac.first_super_admin_bootstrap','users','4',NULL,'{\"role_key\": \"super_admin\", \"bootstrap\": \"dba_only\"}',NULL,NULL,NULL,'2026-12-06 16:00:44.212666'),(49,4,'group.member_added','group_members','1',NULL,'{\"status\": \"active\", \"user_id\": 4, \"group_id\": 1, \"member_role\": \"leader\"}',NULL,NULL,NULL,'2026-12-06 16:02:26.274749'),(50,NULL,'security.email_domain_policy_created','email_domain_policies','3',NULL,'{\"is_allowed\": 1, \"email_domain\": \"gmail.com\", \"department_id\": null, \"requires_manual_approval\": 0}',NULL,NULL,NULL,'2026-12-06 18:12:21.987325'),(51,NULL,'security.email_domain_policy_created','email_domain_policies','4',NULL,'{\"is_allowed\": 1, \"email_domain\": \"gmail.com\", \"department_id\": null, \"requires_manual_approval\": 1}',NULL,NULL,NULL,'2026-12-06 20:31:28.248458'),(52,NULL,'user.created','users','13',NULL,'{\"department_id\": null, \"account_status\": \"pending_verification\"}',NULL,NULL,NULL,'2026-12-06 20:33:30.810954'),(53,NULL,'user.updated_sensitive','users','13','{\"department_id\": null, \"account_status\": \"pending_verification\", \"email_verified\": false}','{\"department_id\": null, \"account_status\": \"pending_approval\", \"email_verified\": true}',NULL,NULL,NULL,'2026-12-06 20:40:24.355111'),(54,NULL,'user.updated_sensitive','users','13','{\"department_id\": null, \"account_status\": \"pending_approval\", \"email_verified\": true}','{\"department_id\": null, \"account_status\": \"active\", \"email_verified\": true}',NULL,NULL,NULL,'2026-12-06 21:18:31.132789'),(55,NULL,'rbac.role_assigned','user_roles','5',NULL,'{\"role_id\": 4, \"user_id\": 13, \"expires_at\": null}',NULL,NULL,NULL,'2026-12-06 21:18:31.297533'),(56,4,'membership.created','memberships','7',NULL,'{\"status\": \"pending\", \"plan_id\": 1, \"user_id\": 4}',NULL,NULL,NULL,'2026-12-07 02:18:36.412980'),(57,4,'payment.initiated','payment_transactions','7',NULL,'{\"amount\": 30.00, \"status\": \"initiated\", \"currency\": \"KES\", \"provider\": \"payhero\", \"membership_id\": 7}',NULL,NULL,NULL,'2026-12-07 02:18:36.483165');
/*!40000 ALTER TABLE `audit_logs` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `bu_audit_logs_immutable` BEFORE UPDATE ON `audit_logs` FOR EACH ROW BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_logs is append-only; updates are prohibited.';
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `bd_audit_logs_immutable` BEFORE DELETE ON `audit_logs` FOR EACH ROW BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'audit_logs is append-only; deletes are prohibited.';
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `auth_tokens`
--

DROP TABLE IF EXISTS `auth_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `auth_tokens` (
  `auth_token_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `token_purpose` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `token_hash` char(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expires_at` datetime(6) NOT NULL,
  `consumed_at` datetime(6) DEFAULT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `request_ip` varbinary(16) DEFAULT NULL,
  PRIMARY KEY (`auth_token_id`),
  UNIQUE KEY `uq_auth_tokens_hash` (`token_hash`),
  KEY `ix_auth_tokens_user_purpose` (`user_id`,`token_purpose`,`expires_at`),
  CONSTRAINT `fk_auth_tokens_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  CONSTRAINT `chk_auth_token_purpose` CHECK ((`token_purpose` in (_utf8mb4'email_verification',_utf8mb4'password_reset',_utf8mb4'email_change',_utf8mb4'account_recovery')))
) ENGINE=InnoDB AUTO_INCREMENT=25 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `auth_tokens`
--

LOCK TABLES `auth_tokens` WRITE;
/*!40000 ALTER TABLE `auth_tokens` DISABLE KEYS */;
INSERT INTO `auth_tokens` VALUES (1,1,'email_verification','963ca3589313bb6f55f4fb0d4661360d04cb9b54c623927597cb7b0c32d1e587','2026-11-28 07:31:58.307913','2026-11-27 07:34:15.164280','2026-11-27 10:31:58.307913',NULL),(2,2,'email_verification','3053c11f65d4143481788bb3c6de4bac94dd951cb9179a7799a73d1ee65cff0d','2026-11-28 07:33:15.687662','2026-11-27 07:34:56.425525','2026-11-27 10:33:15.687662',NULL),(3,3,'email_verification','8da6a7e7535dd6b4743667ad39e6c4aefc3ed1934b5806beca8622b2f7ea7f7c','2026-12-05 08:22:03.895370','2026-12-05 20:10:39.012792','2026-12-04 11:22:03.895370',NULL),(4,4,'email_verification','5ae7f63d75f5bd16971b587ab3404074d73bd713150a0ec7db9b2970e2fc616c','2026-12-05 09:03:37.911803','2026-12-04 10:51:31.165964','2026-12-04 12:03:37.911803',NULL),(5,4,'email_verification','d0721c18d5a7f08ac040a92821b36c36fdf90affe532adbc1f770a7916463149','2026-12-05 10:51:31.277922','2026-12-04 10:54:54.308420','2026-12-04 10:51:31.277922',_binary '\0\0'),(6,4,'email_verification','190d081e54a4b7da41305a38bad42178fab266137c34adb9fde75d18582fef1b','2026-12-05 10:54:54.504388','2026-12-04 18:15:13.362726','2026-12-04 10:54:54.504388',_binary '\0\0'),(7,5,'email_verification','dbd050b4a61f9b397010740319d39e0d2fe28321cfc3e13d3225403f809c408a','2026-12-05 17:28:23.107636','2026-12-04 17:29:08.694100','2026-12-04 20:28:23.107636',NULL),(8,5,'email_verification','da2a57215525fb4a697b48580ac9932063337adfe224ea2bfc33f0f9a12e0530','2026-12-05 17:29:08.785090',NULL,'2026-12-04 17:29:08.785090',_binary '\0\0'),(9,6,'email_verification','fee930ada8e7f7d4c8839b7d7df7a960ca46ed5a253ac340e6b1ff2c39d32154','2026-12-05 17:40:45.443978','2026-12-04 17:41:20.555618','2026-12-04 20:40:45.443978',NULL),(10,6,'email_verification','3f6465dfdb92c40c860e9343cbf9b3f29f5fe9b08d5668ef87195e21c26f4796','2026-12-05 17:41:20.568081','2026-12-04 18:13:51.110890','2026-12-04 17:41:20.568081',_binary '\0\0'),(11,6,'email_verification','a3b21f519b0205b2fc969dd4966e80c440ff9dd5e11644a07c92189e17935eca','2026-12-05 18:13:51.112730','2026-12-04 18:14:07.989485','2026-12-04 18:13:51.112730',NULL),(12,6,'email_verification','a1c95b2969ecdd92f5c1edf8a09a734d6dc11b738c73e9dfe440657f25dfdd0a','2026-12-05 18:14:08.049773','2026-12-04 19:01:03.567313','2026-12-04 18:14:08.049773',NULL),(13,4,'email_verification','38f0f2d83e5903aca87c9428073b52d1869a91ebc712f0735412ec7714b30841','2026-12-05 18:15:13.390936','2026-12-04 18:35:11.010041','2026-12-04 18:15:13.390936',NULL),(14,4,'email_verification','5b4ddaf81b2db6dfbd26b224984c20bdbe28068cd75e817adccd42e311a3e585','2026-12-05 18:35:11.076514','2026-12-04 19:02:16.831886','2026-12-04 18:35:11.076514',_binary '\0\0'),(15,6,'email_verification','293ba7bc75ab77b54e94bd79eafe7ffa9e46b5a583d063e11440dbd34957a039','2026-12-05 19:01:03.569972','2026-12-05 19:16:57.815914','2026-12-04 19:01:03.569972',NULL),(16,4,'password_reset','787f0631d73c4162fca60d3b84506b95d322da67a21bc11a86b136ffdee0a868','2026-12-04 20:14:30.911902','2026-12-04 19:15:35.047445','2026-12-04 19:14:30.911902',_binary '\0\0'),(17,4,'password_reset','44b0622efe8b248c6040808ca8826d7cbe347315e7cbd1eda09e166e2dec40e9','2026-12-05 08:37:26.726946','2026-12-05 07:39:53.733810','2026-12-05 07:37:26.726946',_binary '\0\0'),(18,8,'email_verification','f6e7d17c64be46cc4fd429e8f645025055c2678102fa013474e1f986a549101c','2026-12-06 07:45:35.999109',NULL,'2026-12-05 10:45:35.999109',NULL),(19,6,'email_verification','dfb81bc97dfcd37ce28ec237f31c191b850b395a7972bf4e2d7282da5a25e49d','2026-12-06 19:16:57.976603','2026-12-05 19:17:32.768705','2026-12-05 19:16:57.976603',NULL),(20,6,'email_verification','a11505758f49d1a147f00b07684778a3fb30cc03dec1d32fb73a06197844f826','2026-12-06 19:24:18.414783','2026-12-05 19:25:01.291955','2026-12-05 19:24:18.414783',NULL),(21,6,'email_verification','f64e7286ba3173a2826ce1c928563e83576cc3c3b843a7222afc12400fa1c6c4','2026-12-06 19:25:01.306035',NULL,'2026-12-05 19:25:01.306035',NULL),(22,3,'email_verification','05bf7ad906c6df2fc669381ba56780add96f70107c31d629050bb08fab9714ad','2026-12-06 20:10:39.025085','2026-12-05 20:11:34.836316','2026-12-05 20:10:39.025085',NULL),(23,3,'email_verification','e2866b3b3093a5b15dc21826da0ea5534d12db14802f0132c78197f263355d6e','2026-12-06 20:11:34.837177',NULL,'2026-12-05 20:11:34.837177',NULL),(24,13,'email_verification','38d8fcfe715f051e9e54c0cc80c3e35d35cc998633343585319998768e50567b','2026-12-07 17:33:30.000000','2026-12-06 17:40:24.335776','2026-12-06 20:33:31.771206',NULL);
/*!40000 ALTER TABLE `auth_tokens` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cache`
--

DROP TABLE IF EXISTS `cache`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cache` (
  `key` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `value` mediumtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `expiration` bigint NOT NULL,
  PRIMARY KEY (`key`),
  KEY `cache_expiration_index` (`expiration`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cache`
--

LOCK TABLES `cache` WRITE;
/*!40000 ALTER TABLE `cache` DISABLE KEYS */;
/*!40000 ALTER TABLE `cache` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `cache_locks`
--

DROP TABLE IF EXISTS `cache_locks`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `cache_locks` (
  `key` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `owner` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expiration` bigint NOT NULL,
  PRIMARY KEY (`key`),
  KEY `cache_locks_expiration_index` (`expiration`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `cache_locks`
--

LOCK TABLES `cache_locks` WRITE;
/*!40000 ALTER TABLE `cache_locks` DISABLE KEYS */;
/*!40000 ALTER TABLE `cache_locks` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `coding_groups`
--

DROP TABLE IF EXISTS `coding_groups`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `coding_groups` (
  `group_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `created_by` bigint unsigned NOT NULL,
  `leader_id` bigint unsigned NOT NULL,
  `group_name` varchar(180) COLLATE utf8mb4_unicode_ci NOT NULL,
  `slug` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `objective` mediumtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` mediumtext COLLATE utf8mb4_unicode_ci,
  `team_size_limit` smallint unsigned NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'recruiting',
  `visibility` varchar(16) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'public',
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  `closed_at` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`group_id`),
  UNIQUE KEY `uq_coding_groups_slug` (`slug`),
  KEY `ix_coding_groups_discovery` (`status`,`visibility`,`created_at`),
  KEY `ix_coding_groups_leader` (`leader_id`,`status`),
  KEY `fk_coding_groups_creator` (`created_by`),
  FULLTEXT KEY `ft_coding_groups` (`group_name`,`objective`,`description`),
  CONSTRAINT `fk_coding_groups_creator` FOREIGN KEY (`created_by`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_coding_groups_leader` FOREIGN KEY (`leader_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_coding_group_size` CHECK ((`team_size_limit` > 0)),
  CONSTRAINT `chk_coding_group_status` CHECK ((`status` in (_utf8mb4'recruiting',_utf8mb4'full',_utf8mb4'closed'))),
  CONSTRAINT `chk_coding_group_visibility` CHECK ((`visibility` in (_utf8mb4'public',_utf8mb4'members',_utf8mb4'private')))
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `coding_groups`
--

LOCK TABLES `coding_groups` WRITE;
/*!40000 ALTER TABLE `coding_groups` DISABLE KEYS */;
INSERT INTO `coding_groups` VALUES (1,4,4,'KUI Backend Testing Group','kui-backend-testing-group','Testing backend development and database workflows.','A temporary group for testing KUI Club group management and notifications.',10,'recruiting','public','2026-12-06 16:02:26.055105','2026-12-06 16:02:26.055105',NULL);
/*!40000 ALTER TABLE `coding_groups` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `collaboration_requests`
--

DROP TABLE IF EXISTS `collaboration_requests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `collaboration_requests` (
  `collaboration_request_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `idea_id` bigint unsigned NOT NULL,
  `requester_id` bigint unsigned NOT NULL,
  `request_message` varchar(2000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `reviewed_by` bigint unsigned DEFAULT NULL,
  `requested_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `responded_at` datetime(6) DEFAULT NULL,
  `active_requester_id` bigint unsigned GENERATED ALWAYS AS ((case when (`status` = _utf8mb4'pending') then `requester_id` else NULL end)) STORED,
  PRIMARY KEY (`collaboration_request_id`),
  UNIQUE KEY `uq_collaboration_pending_per_user` (`idea_id`,`active_requester_id`),
  KEY `ix_collaboration_requests_idea_status` (`idea_id`,`status`,`requested_at`),
  KEY `ix_collaboration_requests_requester` (`requester_id`,`status`),
  KEY `fk_collaboration_requests_reviewer` (`reviewed_by`),
  CONSTRAINT `fk_collaboration_requests_idea` FOREIGN KEY (`idea_id`) REFERENCES `project_ideas` (`content_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_collaboration_requests_requester` FOREIGN KEY (`requester_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_collaboration_requests_reviewer` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `chk_collaboration_request_response` CHECK ((((`status` = _utf8mb4'pending') and (`responded_at` is null)) or (`status` <> _utf8mb4'pending'))),
  CONSTRAINT `chk_collaboration_request_status` CHECK ((`status` in (_utf8mb4'pending',_utf8mb4'accepted',_utf8mb4'rejected',_utf8mb4'withdrawn',_utf8mb4'cancelled')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `collaboration_requests`
--

LOCK TABLES `collaboration_requests` WRITE;
/*!40000 ALTER TABLE `collaboration_requests` DISABLE KEYS */;
/*!40000 ALTER TABLE `collaboration_requests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `content_attachments`
--

DROP TABLE IF EXISTS `content_attachments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `content_attachments` (
  `attachment_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `content_id` bigint unsigned NOT NULL,
  `uploaded_by` bigint unsigned NOT NULL,
  `storage_provider` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `storage_key` varchar(700) COLLATE utf8mb4_unicode_ci NOT NULL,
  `original_filename` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `mime_type` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_extension` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `byte_size` bigint unsigned NOT NULL,
  `checksum_sha256` char(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `media_role` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'document',
  `scan_status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `storage_status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'uploading',
  `is_primary` tinyint(1) NOT NULL DEFAULT '0',
  `sort_order` smallint unsigned NOT NULL DEFAULT '0',
  `uploaded_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `scanned_at` datetime(6) DEFAULT NULL,
  `deleted_at` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`attachment_id`),
  UNIQUE KEY `uq_content_attachment_storage` (`storage_provider`,`storage_key`),
  KEY `ix_content_attachments_content` (`content_id`,`media_role`,`sort_order`),
  KEY `ix_content_attachments_scan` (`scan_status`,`storage_status`,`uploaded_at`),
  KEY `fk_content_attachments_uploader` (`uploaded_by`),
  CONSTRAINT `fk_content_attachments_content` FOREIGN KEY (`content_id`) REFERENCES `content_items` (`content_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_content_attachments_uploader` FOREIGN KEY (`uploaded_by`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_attachment_media_role` CHECK ((`media_role` in (_utf8mb4'document',_utf8mb4'image',_utf8mb4'video',_utf8mb4'thumbnail',_utf8mb4'archive',_utf8mb4'other'))),
  CONSTRAINT `chk_attachment_scan_status` CHECK ((`scan_status` in (_utf8mb4'pending',_utf8mb4'clean',_utf8mb4'quarantined',_utf8mb4'failed',_utf8mb4'not_required'))),
  CONSTRAINT `chk_attachment_size` CHECK ((`byte_size` > 0)),
  CONSTRAINT `chk_attachment_storage_status` CHECK ((`storage_status` in (_utf8mb4'uploading',_utf8mb4'available',_utf8mb4'deleted',_utf8mb4'failed')))
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `content_attachments`
--

LOCK TABLES `content_attachments` WRITE;
/*!40000 ALTER TABLE `content_attachments` DISABLE KEYS */;
INSERT INTO `content_attachments` VALUES (1,1,4,'cloudinary','kui-club/academic-resources/bc436e6c-fee3-491b-88a7-0cd0cb223428.docx','csc 3130 Cat 2.docx','application/vnd.openxmlformats-officedocument.wordprocessingml.document','docx',473261,'62d70fbdff091fd509d6f52f1420d6151eb4e4ca05ba2816143ae1081a96ef17','document','clean','available',1,0,'2026-12-06 00:11:52.205767',NULL,NULL);
/*!40000 ALTER TABLE `content_attachments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `content_items`
--

DROP TABLE IF EXISTS `content_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `content_items` (
  `content_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `owner_id` bigint unsigned NOT NULL,
  `content_type` varchar(32) COLLATE utf8mb4_unicode_ci NOT NULL,
  `lifecycle_status` varchar(24) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'draft',
  `visibility` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'public',
  `title_search` varchar(300) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Denormalized searchable title; maintained by the application.',
  `published_at` datetime(6) DEFAULT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  `deleted_at` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`content_id`),
  KEY `ix_content_owner_type` (`owner_id`,`content_type`,`created_at`),
  KEY `ix_content_publication` (`content_type`,`lifecycle_status`,`visibility`,`published_at`),
  KEY `ix_content_status_updated` (`lifecycle_status`,`updated_at`),
  CONSTRAINT `fk_content_items_owner` FOREIGN KEY (`owner_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_content_published_timestamp` CHECK (((`lifecycle_status` <> _utf8mb4'published') or (`published_at` is not null))),
  CONSTRAINT `chk_content_status` CHECK ((`lifecycle_status` in (_utf8mb4'draft',_utf8mb4'pending_review',_utf8mb4'published',_utf8mb4'restricted',_utf8mb4'removed',_utf8mb4'archived'))),
  CONSTRAINT `chk_content_type` CHECK ((`content_type` in (_utf8mb4'academic_resource',_utf8mb4'project',_utf8mb4'project_idea',_utf8mb4'question',_utf8mb4'answer',_utf8mb4'project_comment',_utf8mb4'discussion_comment',_utf8mb4'discussion_thread',_utf8mb4'discussion_post'))),
  CONSTRAINT `chk_content_visibility` CHECK ((`visibility` in (_utf8mb4'public',_utf8mb4'members',_utf8mb4'group',_utf8mb4'private',_utf8mb4'unlisted')))
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `content_items`
--

LOCK TABLES `content_items` WRITE;
/*!40000 ALTER TABLE `content_items` DISABLE KEYS */;
INSERT INTO `content_items` VALUES (1,4,'academic_resource','pending_review','public','Notes',NULL,'2026-12-05 21:11:48.000000','2026-12-06 00:11:53.964642',NULL);
/*!40000 ALTER TABLE `content_items` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `bi_content_items_publish_timestamp` BEFORE INSERT ON `content_items` FOR EACH ROW BEGIN
  IF NEW.lifecycle_status = 'published' AND COALESCE(@kui_content_state_change, 0) <> 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Initial publication must use an approved publication procedure.';
  END IF;
  IF NEW.lifecycle_status = 'published' AND NEW.published_at IS NULL THEN
    SET NEW.published_at = UTC_TIMESTAMP(6);
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `ai_content_items_audit` AFTER INSERT ON `content_items` FOR EACH ROW BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'content.created', 'content_items', CAST(NEW.content_id AS CHAR),
          JSON_OBJECT('owner_id', NEW.owner_id, 'content_type', NEW.content_type, 'status', NEW.lifecycle_status, 'visibility', NEW.visibility),
          @kui_request_id, @kui_client_ip);
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `bu_content_items_publish_timestamp` BEFORE UPDATE ON `content_items` FOR EACH ROW BEGIN
  IF NEW.lifecycle_status <> OLD.lifecycle_status
     AND COALESCE(@kui_content_state_change, 0) <> 1
     AND NEW.lifecycle_status IN ('published','restricted','removed','archived') THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Content lifecycle transitions must use an approved publication or moderation procedure.';
  END IF;
  IF NEW.lifecycle_status = 'published' AND OLD.lifecycle_status <> 'published' AND NEW.published_at IS NULL THEN
    SET NEW.published_at = UTC_TIMESTAMP(6);
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `au_content_items_audit` AFTER UPDATE ON `content_items` FOR EACH ROW BEGIN
  IF OLD.lifecycle_status <> NEW.lifecycle_status OR OLD.visibility <> NEW.visibility OR OLD.owner_id <> NEW.owner_id THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'content.lifecycle_or_access_changed', 'content_items', CAST(NEW.content_id AS CHAR),
            JSON_OBJECT('owner_id', OLD.owner_id, 'status', OLD.lifecycle_status, 'visibility', OLD.visibility),
            JSON_OBJECT('owner_id', NEW.owner_id, 'status', NEW.lifecycle_status, 'visibility', NEW.visibility),
            @kui_request_id, @kui_client_ip);
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `content_reports`
--

DROP TABLE IF EXISTS `content_reports`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `content_reports` (
  `content_report_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `content_id` bigint unsigned NOT NULL,
  `reported_by` bigint unsigned NOT NULL,
  `reason_code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `details` varchar(2000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'submitted',
  `assigned_to` bigint unsigned DEFAULT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `assigned_at` datetime(6) DEFAULT NULL,
  `resolved_at` datetime(6) DEFAULT NULL,
  `active_reporter_id` bigint unsigned GENERATED ALWAYS AS ((case when (`status` in (_utf8mb4'submitted',_utf8mb4'under_review')) then `reported_by` else NULL end)) STORED,
  PRIMARY KEY (`content_report_id`),
  UNIQUE KEY `uq_open_report_per_user` (`content_id`,`active_reporter_id`),
  KEY `ix_content_reports_queue` (`status`,`created_at`),
  KEY `ix_content_reports_content` (`content_id`,`status`),
  KEY `ix_content_reports_reporter` (`reported_by`,`created_at`),
  KEY `fk_content_reports_assignee` (`assigned_to`),
  CONSTRAINT `fk_content_reports_assignee` FOREIGN KEY (`assigned_to`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_content_reports_content` FOREIGN KEY (`content_id`) REFERENCES `content_items` (`content_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_content_reports_reporter` FOREIGN KEY (`reported_by`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_content_report_reason` CHECK ((`reason_code` in (_utf8mb4'copyright',_utf8mb4'spam',_utf8mb4'misinformation',_utf8mb4'harassment',_utf8mb4'personal_data',_utf8mb4'unsafe_file',_utf8mb4'incorrect_material',_utf8mb4'duplicate',_utf8mb4'other'))),
  CONSTRAINT `chk_content_report_status` CHECK ((`status` in (_utf8mb4'submitted',_utf8mb4'under_review',_utf8mb4'resolved',_utf8mb4'dismissed',_utf8mb4'withdrawn')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `content_reports`
--

LOCK TABLES `content_reports` WRITE;
/*!40000 ALTER TABLE `content_reports` DISABLE KEYS */;
/*!40000 ALTER TABLE `content_reports` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `ai_content_reports_audit` AFTER INSERT ON `content_reports` FOR EACH ROW BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'moderation.report_submitted', 'content_reports', CAST(NEW.content_report_id AS CHAR),
          JSON_OBJECT('content_id', NEW.content_id, 'reported_by', NEW.reported_by,
                      'reason_code', NEW.reason_code, 'status', NEW.status), @kui_request_id, @kui_client_ip);
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `au_content_reports_audit` AFTER UPDATE ON `content_reports` FOR EACH ROW BEGIN
  IF OLD.status <> NEW.status OR NOT (OLD.assigned_to <=> NEW.assigned_to) THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'moderation.report_updated', 'content_reports', CAST(NEW.content_report_id AS CHAR),
            JSON_OBJECT('status', OLD.status, 'assigned_to', OLD.assigned_to),
            JSON_OBJECT('status', NEW.status, 'assigned_to', NEW.assigned_to), @kui_request_id, @kui_client_ip);
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `content_tags`
--

DROP TABLE IF EXISTS `content_tags`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `content_tags` (
  `content_id` bigint unsigned NOT NULL,
  `tag_id` bigint unsigned NOT NULL,
  `tagged_by` bigint unsigned DEFAULT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`content_id`,`tag_id`),
  KEY `ix_content_tags_tag` (`tag_id`,`content_id`),
  KEY `fk_content_tags_actor` (`tagged_by`),
  CONSTRAINT `fk_content_tags_actor` FOREIGN KEY (`tagged_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_content_tags_content` FOREIGN KEY (`content_id`) REFERENCES `content_items` (`content_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_content_tags_tag` FOREIGN KEY (`tag_id`) REFERENCES `tags` (`tag_id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `content_tags`
--

LOCK TABLES `content_tags` WRITE;
/*!40000 ALTER TABLE `content_tags` DISABLE KEYS */;
/*!40000 ALTER TABLE `content_tags` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `course_units`
--

DROP TABLE IF EXISTS `course_units`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `course_units` (
  `course_unit_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `department_id` bigint unsigned NOT NULL,
  `course_code` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `unit_name` varchar(180) COLLATE utf8mb4_unicode_ci NOT NULL,
  `academic_level` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `description` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`course_unit_id`),
  UNIQUE KEY `uq_course_units_department_code` (`department_id`,`course_code`),
  KEY `ix_course_units_name` (`unit_name`),
  CONSTRAINT `fk_course_units_department` FOREIGN KEY (`department_id`) REFERENCES `departments` (`department_id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `course_units`
--

LOCK TABLES `course_units` WRITE;
/*!40000 ALTER TABLE `course_units` DISABLE KEYS */;
/*!40000 ALTER TABLE `course_units` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `departments`
--

DROP TABLE IF EXISTS `departments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `departments` (
  `department_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `department_code` varchar(30) COLLATE utf8mb4_unicode_ci NOT NULL,
  `department_name` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`department_id`),
  UNIQUE KEY `uq_departments_code` (`department_code`),
  UNIQUE KEY `uq_departments_name` (`department_name`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `departments`
--

LOCK TABLES `departments` WRITE;
/*!40000 ALTER TABLE `departments` DISABLE KEYS */;
INSERT INTO `departments` VALUES (1,'COM','Computer Science',1,'2026-11-26 16:14:32.726517','2026-11-27 10:23:53.453131'),(2,'BIT','Business Information Technology',1,'2026-11-27 10:23:39.622220','2026-12-06 17:38:49.802252'),(3,'EDS','Education Science',1,'2026-12-06 21:31:09.000000','2026-12-06 21:32:20.000000');
/*!40000 ALTER TABLE `departments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `discussion_comments`
--

DROP TABLE IF EXISTS `discussion_comments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `discussion_comments` (
  `content_id` bigint unsigned NOT NULL,
  `question_id` bigint unsigned DEFAULT NULL,
  `answer_id` bigint unsigned DEFAULT NULL,
  `parent_comment_id` bigint unsigned DEFAULT NULL,
  `comment_body` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `edited_at` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`content_id`),
  KEY `ix_discussion_comments_question` (`question_id`,`content_id`),
  KEY `ix_discussion_comments_answer` (`answer_id`,`content_id`),
  KEY `ix_discussion_comments_parent` (`parent_comment_id`),
  FULLTEXT KEY `ft_discussion_comments_body` (`comment_body`),
  CONSTRAINT `fk_discussion_comments_answer` FOREIGN KEY (`answer_id`) REFERENCES `answers` (`content_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_discussion_comments_content` FOREIGN KEY (`content_id`) REFERENCES `content_items` (`content_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_discussion_comments_parent` FOREIGN KEY (`parent_comment_id`) REFERENCES `discussion_comments` (`content_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_discussion_comments_question` FOREIGN KEY (`question_id`) REFERENCES `questions` (`content_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_discussion_comment_target` CHECK ((((`question_id` is not null) and (`answer_id` is null)) or ((`question_id` is null) and (`answer_id` is not null))))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `discussion_comments`
--

LOCK TABLES `discussion_comments` WRITE;
/*!40000 ALTER TABLE `discussion_comments` DISABLE KEYS */;
/*!40000 ALTER TABLE `discussion_comments` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `bi_discussion_comments_type` BEFORE INSERT ON `discussion_comments` FOR EACH ROW BEGIN
  DECLARE v_type VARCHAR(32);
  SELECT content_type INTO v_type FROM content_items WHERE content_id = NEW.content_id;
  IF v_type IS NULL OR v_type <> 'discussion_comment' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'discussion_comments.content_id must reference discussion_comment content.';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `discussion_posts`
--

DROP TABLE IF EXISTS `discussion_posts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `discussion_posts` (
  `content_id` bigint unsigned NOT NULL,
  `thread_id` bigint unsigned NOT NULL,
  `parent_post_id` bigint unsigned DEFAULT NULL,
  `post_body` mediumtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `edited_at` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`content_id`),
  KEY `ix_discussion_posts_thread` (`thread_id`,`content_id`),
  KEY `ix_discussion_posts_parent` (`parent_post_id`),
  FULLTEXT KEY `ft_discussion_posts_body` (`post_body`),
  CONSTRAINT `fk_discussion_posts_content` FOREIGN KEY (`content_id`) REFERENCES `content_items` (`content_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_discussion_posts_parent` FOREIGN KEY (`parent_post_id`) REFERENCES `discussion_posts` (`content_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_discussion_posts_thread` FOREIGN KEY (`thread_id`) REFERENCES `discussion_threads` (`content_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `discussion_posts`
--

LOCK TABLES `discussion_posts` WRITE;
/*!40000 ALTER TABLE `discussion_posts` DISABLE KEYS */;
/*!40000 ALTER TABLE `discussion_posts` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `bi_discussion_posts_type` BEFORE INSERT ON `discussion_posts` FOR EACH ROW BEGIN
  DECLARE v_type VARCHAR(32);
  SELECT content_type INTO v_type FROM content_items WHERE content_id = NEW.content_id;
  IF v_type IS NULL OR v_type <> 'discussion_post' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'discussion_posts.content_id must reference discussion_post content.';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `discussion_threads`
--

DROP TABLE IF EXISTS `discussion_threads`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `discussion_threads` (
  `content_id` bigint unsigned NOT NULL,
  `thread_type` varchar(16) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'forum',
  `group_id` bigint unsigned DEFAULT NULL,
  `project_id` bigint unsigned DEFAULT NULL,
  `thread_title` varchar(300) COLLATE utf8mb4_unicode_ci NOT NULL,
  `thread_description` mediumtext COLLATE utf8mb4_unicode_ci,
  `is_pinned` tinyint(1) NOT NULL DEFAULT '0',
  `locked_at` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`content_id`),
  KEY `ix_discussion_threads_type_created` (`thread_type`,`content_id`),
  KEY `ix_discussion_threads_group` (`group_id`,`content_id`),
  KEY `ix_discussion_threads_project` (`project_id`,`content_id`),
  FULLTEXT KEY `ft_discussion_threads` (`thread_title`,`thread_description`),
  CONSTRAINT `fk_discussion_threads_content` FOREIGN KEY (`content_id`) REFERENCES `content_items` (`content_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_discussion_threads_group` FOREIGN KEY (`group_id`) REFERENCES `coding_groups` (`group_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_discussion_threads_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`content_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_discussion_thread_type` CHECK ((((`thread_type` = _utf8mb4'forum') and (`group_id` is null) and (`project_id` is null)) or ((`thread_type` = _utf8mb4'group') and (`group_id` is not null) and (`project_id` is null)) or ((`thread_type` = _utf8mb4'project') and (`project_id` is not null) and (`group_id` is null))))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `discussion_threads`
--

LOCK TABLES `discussion_threads` WRITE;
/*!40000 ALTER TABLE `discussion_threads` DISABLE KEYS */;
/*!40000 ALTER TABLE `discussion_threads` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `bi_discussion_threads_type` BEFORE INSERT ON `discussion_threads` FOR EACH ROW BEGIN
  DECLARE v_type VARCHAR(32);
  SELECT content_type INTO v_type FROM content_items WHERE content_id = NEW.content_id;
  IF v_type IS NULL OR v_type <> 'discussion_thread' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'discussion_threads.content_id must reference discussion_thread content.';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `email_domain_policies`
--

DROP TABLE IF EXISTS `email_domain_policies`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `email_domain_policies` (
  `domain_policy_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `email_domain` varchar(190) COLLATE utf8mb4_unicode_ci NOT NULL,
  `department_id` bigint unsigned DEFAULT NULL,
  `policy_scope_department_id` bigint unsigned GENERATED ALWAYS AS (coalesce(`department_id`,0)) STORED,
  `is_allowed` tinyint(1) NOT NULL DEFAULT '0',
  `requires_registration_no` tinyint(1) NOT NULL DEFAULT '1',
  `requires_manual_approval` tinyint(1) NOT NULL DEFAULT '0',
  `approved_by` bigint unsigned DEFAULT NULL,
  `approved_at` datetime(6) DEFAULT NULL,
  `policy_notes` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`domain_policy_id`),
  UNIQUE KEY `uq_email_domain_policy_scope` (`email_domain`,`policy_scope_department_id`),
  KEY `ix_email_domain_policies_department` (`department_id`,`is_allowed`),
  KEY `fk_email_domain_approved_by` (`approved_by`),
  CONSTRAINT `fk_email_domain_approved_by` FOREIGN KEY (`approved_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_email_domain_department` FOREIGN KEY (`department_id`) REFERENCES `departments` (`department_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_email_domain_format` CHECK (((`email_domain` = lower(trim(`email_domain`))) and (not((`email_domain` like _utf8mb4'@%')))))
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `email_domain_policies`
--

LOCK TABLES `email_domain_policies` WRITE;
/*!40000 ALTER TABLE `email_domain_policies` DISABLE KEYS */;
INSERT INTO `email_domain_policies` (`domain_policy_id`, `email_domain`, `department_id`, `is_allowed`, `requires_registration_no`, `requires_manual_approval`, `approved_by`, `approved_at`, `policy_notes`, `created_at`, `updated_at`) VALUES (1,'student.kibu.ac.ke',1,1,1,0,NULL,NULL,'Approved student email domain for Computer Science','2026-11-27 10:28:30.383761','2026-11-27 10:28:30.383761'),(4,'gmail.com',NULL,1,0,1,NULL,NULL,'Approved student email domain.','2026-12-06 20:31:28.248458','2026-12-06 20:31:28.248458');
/*!40000 ALTER TABLE `email_domain_policies` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `ai_email_domain_policies_audit` AFTER INSERT ON `email_domain_policies` FOR EACH ROW BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'security.email_domain_policy_created', 'email_domain_policies', CAST(NEW.domain_policy_id AS CHAR),
          JSON_OBJECT('email_domain', NEW.email_domain, 'department_id', NEW.department_id,
                      'is_allowed', NEW.is_allowed, 'requires_manual_approval', NEW.requires_manual_approval),
          @kui_request_id, @kui_client_ip);
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `au_email_domain_policies_audit` AFTER UPDATE ON `email_domain_policies` FOR EACH ROW BEGIN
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
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `event_change_logs`
--

DROP TABLE IF EXISTS `event_change_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `event_change_logs` (
  `event_change_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `event_id` bigint unsigned NOT NULL,
  `changed_by` bigint unsigned DEFAULT NULL,
  `change_type` varchar(24) COLLATE utf8mb4_unicode_ci NOT NULL,
  `old_starts_at` datetime(6) DEFAULT NULL,
  `new_starts_at` datetime(6) DEFAULT NULL,
  `old_venue` varchar(300) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `new_venue` varchar(300) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `change_note` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`event_change_id`),
  KEY `ix_event_change_logs_event` (`event_id`,`created_at`),
  KEY `fk_event_change_logs_actor` (`changed_by`),
  CONSTRAINT `fk_event_change_logs_actor` FOREIGN KEY (`changed_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_event_change_logs_event` FOREIGN KEY (`event_id`) REFERENCES `events` (`event_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_event_change_type` CHECK ((`change_type` in (_utf8mb4'created',_utf8mb4'updated',_utf8mb4'rescheduled',_utf8mb4'venue_changed',_utf8mb4'cancelled',_utf8mb4'published')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `event_change_logs`
--

LOCK TABLES `event_change_logs` WRITE;
/*!40000 ALTER TABLE `event_change_logs` DISABLE KEYS */;
/*!40000 ALTER TABLE `event_change_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `event_invitations`
--

DROP TABLE IF EXISTS `event_invitations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `event_invitations` (
  `event_invitation_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `event_id` bigint unsigned NOT NULL,
  `invited_user_id` bigint unsigned NOT NULL,
  `invited_by` bigint unsigned NOT NULL,
  `invitation_message` varchar(1500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `invited_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `responded_at` datetime(6) DEFAULT NULL,
  `active_invitee_id` bigint unsigned GENERATED ALWAYS AS ((case when (`status` in (_utf8mb4'pending',_utf8mb4'accepted')) then `invited_user_id` else NULL end)) STORED,
  PRIMARY KEY (`event_invitation_id`),
  UNIQUE KEY `uq_event_active_invitation` (`event_id`,`active_invitee_id`),
  KEY `ix_event_invitations_user` (`invited_user_id`,`status`,`invited_at`),
  KEY `fk_event_invitations_inviter` (`invited_by`),
  CONSTRAINT `fk_event_invitations_event` FOREIGN KEY (`event_id`) REFERENCES `events` (`event_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_event_invitations_invited_user` FOREIGN KEY (`invited_user_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_event_invitations_inviter` FOREIGN KEY (`invited_by`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_event_invitation_status` CHECK ((`status` in (_utf8mb4'pending',_utf8mb4'accepted',_utf8mb4'declined',_utf8mb4'revoked',_utf8mb4'expired')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `event_invitations`
--

LOCK TABLES `event_invitations` WRITE;
/*!40000 ALTER TABLE `event_invitations` DISABLE KEYS */;
/*!40000 ALTER TABLE `event_invitations` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `ai_event_invitations_audit` AFTER INSERT ON `event_invitations` FOR EACH ROW BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'event.invitation_created', 'event_invitations', CAST(NEW.event_invitation_id AS CHAR),
          JSON_OBJECT('event_id', NEW.event_id, 'invited_user_id', NEW.invited_user_id, 'status', NEW.status), @kui_request_id, @kui_client_ip);
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `au_event_invitations_audit` AFTER UPDATE ON `event_invitations` FOR EACH ROW BEGIN
  IF OLD.status <> NEW.status THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'event.invitation_status_changed', 'event_invitations', CAST(NEW.event_invitation_id AS CHAR),
            JSON_OBJECT('status', OLD.status), JSON_OBJECT('status', NEW.status), @kui_request_id, @kui_client_ip);
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `event_registrations`
--

DROP TABLE IF EXISTS `event_registrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `event_registrations` (
  `event_registration_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `event_id` bigint unsigned NOT NULL,
  `user_id` bigint unsigned NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'registered',
  `registered_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `cancelled_at` datetime(6) DEFAULT NULL,
  `attended_at` datetime(6) DEFAULT NULL,
  `source` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'website',
  `active_user_id` bigint unsigned GENERATED ALWAYS AS ((case when (`status` in (_utf8mb4'registered',_utf8mb4'waitlisted',_utf8mb4'attended')) then `user_id` else NULL end)) STORED,
  PRIMARY KEY (`event_registration_id`),
  UNIQUE KEY `uq_event_active_registration` (`event_id`,`active_user_id`),
  KEY `ix_event_registrations_status` (`event_id`,`status`,`registered_at`),
  KEY `ix_event_registrations_user` (`user_id`,`registered_at`),
  CONSTRAINT `fk_event_registrations_event` FOREIGN KEY (`event_id`) REFERENCES `events` (`event_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_event_registrations_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_event_registration_source` CHECK ((`source` in (_utf8mb4'website',_utf8mb4'admin',_utf8mb4'import'))),
  CONSTRAINT `chk_event_registration_status` CHECK ((`status` in (_utf8mb4'registered',_utf8mb4'waitlisted',_utf8mb4'cancelled',_utf8mb4'attended',_utf8mb4'no_show')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `event_registrations`
--

LOCK TABLES `event_registrations` WRITE;
/*!40000 ALTER TABLE `event_registrations` DISABLE KEYS */;
/*!40000 ALTER TABLE `event_registrations` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `ai_event_registrations_audit` AFTER INSERT ON `event_registrations` FOR EACH ROW BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'event.registration_created', 'event_registrations', CAST(NEW.event_registration_id AS CHAR),
          JSON_OBJECT('event_id', NEW.event_id, 'user_id', NEW.user_id, 'status', NEW.status), @kui_request_id, @kui_client_ip);
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `au_event_registrations_audit` AFTER UPDATE ON `event_registrations` FOR EACH ROW BEGIN
  IF OLD.status <> NEW.status THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'event.registration_status_changed', 'event_registrations', CAST(NEW.event_registration_id AS CHAR),
            JSON_OBJECT('status', OLD.status), JSON_OBJECT('status', NEW.status), @kui_request_id, @kui_client_ip);
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `events`
--

DROP TABLE IF EXISTS `events`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `events` (
  `event_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `created_by` bigint unsigned NOT NULL,
  `updated_by` bigint unsigned DEFAULT NULL,
  `title` varchar(300) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` mediumtext COLLATE utf8mb4_unicode_ci,
  `event_type` varchar(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  `starts_at` datetime(6) NOT NULL,
  `ends_at` datetime(6) NOT NULL,
  `venue` varchar(300) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `meeting_url` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `organizer_name` varchar(180) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'draft',
  `visibility` varchar(16) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'public',
  `registration_enabled` tinyint(1) NOT NULL DEFAULT '0',
  `capacity` int unsigned DEFAULT NULL,
  `registration_opens_at` datetime(6) DEFAULT NULL,
  `registration_closes_at` datetime(6) DEFAULT NULL,
  `published_at` datetime(6) DEFAULT NULL,
  `cancelled_at` datetime(6) DEFAULT NULL,
  `cancellation_reason` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`event_id`),
  KEY `ix_events_public_schedule` (`status`,`visibility`,`starts_at`,`ends_at`),
  KEY `ix_events_creator` (`created_by`,`created_at`),
  KEY `fk_events_updated_by` (`updated_by`),
  FULLTEXT KEY `ft_events_title_description` (`title`,`description`),
  CONSTRAINT `fk_events_creator` FOREIGN KEY (`created_by`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_events_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `chk_event_capacity` CHECK (((`capacity` is null) or (`capacity` > 0))),
  CONSTRAINT `chk_event_dates` CHECK ((`ends_at` > `starts_at`)),
  CONSTRAINT `chk_event_registration_dates` CHECK (((`registration_closes_at` is null) or (`registration_opens_at` is null) or (`registration_closes_at` >= `registration_opens_at`))),
  CONSTRAINT `chk_event_status` CHECK ((`status` in (_utf8mb4'draft',_utf8mb4'published',_utf8mb4'cancelled',_utf8mb4'completed',_utf8mb4'archived'))),
  CONSTRAINT `chk_event_type` CHECK ((`event_type` in (_utf8mb4'hackathon',_utf8mb4'coding_night',_utf8mb4'workshop',_utf8mb4'seminar',_utf8mb4'talk',_utf8mb4'competition',_utf8mb4'group_discussion',_utf8mb4'forum',_utf8mb4'other'))),
  CONSTRAINT `chk_event_visibility` CHECK ((`visibility` in (_utf8mb4'public',_utf8mb4'members',_utf8mb4'private')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `events`
--

LOCK TABLES `events` WRITE;
/*!40000 ALTER TABLE `events` DISABLE KEYS */;
/*!40000 ALTER TABLE `events` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `ai_events_audit` AFTER INSERT ON `events` FOR EACH ROW BEGIN
  INSERT INTO event_change_logs(event_id, changed_by, change_type, new_starts_at, new_venue, change_note)
  VALUES (NEW.event_id, NULLIF(@kui_actor_user_id, 0), 'created', NEW.starts_at, NEW.venue, 'Event created.');
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'event.created', 'events', CAST(NEW.event_id AS CHAR),
          JSON_OBJECT('title', NEW.title, 'status', NEW.status, 'starts_at', NEW.starts_at, 'ends_at', NEW.ends_at),
          @kui_request_id, @kui_client_ip);
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `au_events_audit` AFTER UPDATE ON `events` FOR EACH ROW BEGIN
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
      CONCAT('Event changed; status ', OLD.status, ' ΓåÆ ', NEW.status));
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
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `failed_jobs`
--

DROP TABLE IF EXISTS `failed_jobs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `failed_jobs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `uuid` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `connection` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `queue` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `payload` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `exception` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `failed_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `failed_jobs_uuid_unique` (`uuid`),
  KEY `failed_jobs_connection_queue_failed_at_index` (`connection`,`queue`,`failed_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `failed_jobs`
--

LOCK TABLES `failed_jobs` WRITE;
/*!40000 ALTER TABLE `failed_jobs` DISABLE KEYS */;
/*!40000 ALTER TABLE `failed_jobs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `feature_flags`
--

DROP TABLE IF EXISTS `feature_flags`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `feature_flags` (
  `feature_key` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_enabled` tinyint(1) NOT NULL DEFAULT '0',
  `rollout_percent` tinyint unsigned NOT NULL DEFAULT '100',
  `updated_by` bigint unsigned DEFAULT NULL,
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`feature_key`),
  KEY `fk_feature_flags_updated_by` (`updated_by`),
  CONSTRAINT `fk_feature_flags_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `chk_feature_rollout` CHECK ((`rollout_percent` between 0 and 100))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `feature_flags`
--

LOCK TABLES `feature_flags` WRITE;
/*!40000 ALTER TABLE `feature_flags` DISABLE KEYS */;
INSERT INTO `feature_flags` VALUES ('event_registration','Enable event registration workflows.',1,100,NULL,'2026-11-26 16:14:34.397688'),('premium_membership','Enable paid KUI membership and premium features after plans and payment provider are configured.',1,0,NULL,'2026-11-26 22:14:31.992979'),('sms_notifications','Enable SMS delivery after an SMS provider is integrated.',0,0,NULL,'2026-11-26 16:14:34.397688');
/*!40000 ALTER TABLE `feature_flags` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `ai_feature_flags_audit` AFTER INSERT ON `feature_flags` FOR EACH ROW BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'config.feature_flag_created', 'feature_flags', NEW.feature_key,
          JSON_OBJECT('is_enabled', NEW.is_enabled, 'rollout_percent', NEW.rollout_percent), @kui_request_id, @kui_client_ip);
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `au_feature_flags_audit` AFTER UPDATE ON `feature_flags` FOR EACH ROW BEGIN
  IF OLD.is_enabled <> NEW.is_enabled OR OLD.rollout_percent <> NEW.rollout_percent THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'config.feature_flag_changed', 'feature_flags', NEW.feature_key,
            JSON_OBJECT('is_enabled', OLD.is_enabled, 'rollout_percent', OLD.rollout_percent),
            JSON_OBJECT('is_enabled', NEW.is_enabled, 'rollout_percent', NEW.rollout_percent),
            @kui_request_id, @kui_client_ip);
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `group_join_requests`
--

DROP TABLE IF EXISTS `group_join_requests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `group_join_requests` (
  `group_join_request_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `group_id` bigint unsigned NOT NULL,
  `requester_id` bigint unsigned NOT NULL,
  `request_message` varchar(1500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `reviewed_by` bigint unsigned DEFAULT NULL,
  `requested_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `responded_at` datetime(6) DEFAULT NULL,
  `active_requester_id` bigint unsigned GENERATED ALWAYS AS ((case when (`status` = _utf8mb4'pending') then `requester_id` else NULL end)) STORED,
  PRIMARY KEY (`group_join_request_id`),
  UNIQUE KEY `uq_group_pending_request` (`group_id`,`active_requester_id`),
  KEY `ix_group_join_requests_queue` (`group_id`,`status`,`requested_at`),
  KEY `ix_group_join_requests_user` (`requester_id`,`status`),
  KEY `fk_group_join_requests_reviewer` (`reviewed_by`),
  CONSTRAINT `fk_group_join_requests_group` FOREIGN KEY (`group_id`) REFERENCES `coding_groups` (`group_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_group_join_requests_requester` FOREIGN KEY (`requester_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_group_join_requests_reviewer` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `chk_group_join_request_status` CHECK ((`status` in (_utf8mb4'pending',_utf8mb4'accepted',_utf8mb4'rejected',_utf8mb4'withdrawn',_utf8mb4'cancelled')))
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `group_join_requests`
--

LOCK TABLES `group_join_requests` WRITE;
/*!40000 ALTER TABLE `group_join_requests` DISABLE KEYS */;
INSERT INTO `group_join_requests` (`group_join_request_id`, `group_id`, `requester_id`, `request_message`, `status`, `reviewed_by`, `requested_at`, `responded_at`) VALUES (1,1,1,'I would like to join this group for backend development collaboration.','pending',NULL,'2026-12-06 16:06:09.088340',NULL);
/*!40000 ALTER TABLE `group_join_requests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `group_members`
--

DROP TABLE IF EXISTS `group_members`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `group_members` (
  `group_member_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `group_id` bigint unsigned NOT NULL,
  `user_id` bigint unsigned NOT NULL,
  `member_role` varchar(24) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'member',
  `status` varchar(16) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `joined_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `left_at` datetime(6) DEFAULT NULL,
  `added_by` bigint unsigned DEFAULT NULL,
  `active_user_id` bigint unsigned GENERATED ALWAYS AS ((case when (`status` = _utf8mb4'active') then `user_id` else NULL end)) STORED,
  PRIMARY KEY (`group_member_id`),
  UNIQUE KEY `uq_group_active_member` (`group_id`,`active_user_id`),
  KEY `ix_group_members_user` (`user_id`,`status`),
  KEY `fk_group_members_added_by` (`added_by`),
  CONSTRAINT `fk_group_members_added_by` FOREIGN KEY (`added_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_group_members_group` FOREIGN KEY (`group_id`) REFERENCES `coding_groups` (`group_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_group_members_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_group_member_role` CHECK ((`member_role` in (_utf8mb4'leader',_utf8mb4'co_leader',_utf8mb4'member'))),
  CONSTRAINT `chk_group_member_status` CHECK ((`status` in (_utf8mb4'active',_utf8mb4'left',_utf8mb4'removed')))
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `group_members`
--

LOCK TABLES `group_members` WRITE;
/*!40000 ALTER TABLE `group_members` DISABLE KEYS */;
INSERT INTO `group_members` (`group_member_id`, `group_id`, `user_id`, `member_role`, `status`, `joined_at`, `left_at`, `added_by`) VALUES (1,1,4,'leader','active','2026-12-06 16:02:26.274749',NULL,4);
/*!40000 ALTER TABLE `group_members` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `ai_group_members_audit` AFTER INSERT ON `group_members` FOR EACH ROW BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'group.member_added', 'group_members', CAST(NEW.group_member_id AS CHAR),
          JSON_OBJECT('group_id', NEW.group_id, 'user_id', NEW.user_id, 'member_role', NEW.member_role, 'status', NEW.status),
          @kui_request_id, @kui_client_ip);
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `ai_group_members_capacity` AFTER INSERT ON `group_members` FOR EACH ROW BEGIN
  UPDATE coding_groups cg
     SET cg.status = CASE
       WHEN (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = NEW.group_id AND gm.status = 'active') >= cg.team_size_limit THEN 'full'
       WHEN cg.status = 'full' THEN 'recruiting'
       ELSE cg.status END
   WHERE cg.group_id = NEW.group_id AND cg.status IN ('recruiting','full');
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `au_group_members_audit` AFTER UPDATE ON `group_members` FOR EACH ROW BEGIN
  IF OLD.status <> NEW.status OR OLD.member_role <> NEW.member_role THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'group.membership_changed', 'group_members', CAST(NEW.group_member_id AS CHAR),
            JSON_OBJECT('group_id', OLD.group_id, 'user_id', OLD.user_id, 'status', OLD.status, 'member_role', OLD.member_role),
            JSON_OBJECT('group_id', NEW.group_id, 'user_id', NEW.user_id, 'status', NEW.status, 'member_role', NEW.member_role),
            @kui_request_id, @kui_client_ip);
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `au_group_members_capacity` AFTER UPDATE ON `group_members` FOR EACH ROW BEGIN
  IF OLD.status <> NEW.status THEN
    UPDATE coding_groups cg
       SET cg.status = CASE
         WHEN (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = NEW.group_id AND gm.status = 'active') >= cg.team_size_limit THEN 'full'
         WHEN cg.status = 'full' THEN 'recruiting'
         ELSE cg.status END
     WHERE cg.group_id = NEW.group_id AND cg.status IN ('recruiting','full');
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `group_required_skills`
--

DROP TABLE IF EXISTS `group_required_skills`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `group_required_skills` (
  `group_id` bigint unsigned NOT NULL,
  `skill_id` bigint unsigned NOT NULL,
  `required_level` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_mandatory` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`group_id`,`skill_id`),
  KEY `ix_group_required_skills_skill` (`skill_id`,`group_id`),
  CONSTRAINT `fk_group_required_skills_group` FOREIGN KEY (`group_id`) REFERENCES `coding_groups` (`group_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_group_required_skills_skill` FOREIGN KEY (`skill_id`) REFERENCES `skills` (`skill_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_group_skill_level` CHECK (((`required_level` is null) or (`required_level` in (_utf8mb4'beginner',_utf8mb4'intermediate',_utf8mb4'advanced',_utf8mb4'expert'))))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `group_required_skills`
--

LOCK TABLES `group_required_skills` WRITE;
/*!40000 ALTER TABLE `group_required_skills` DISABLE KEYS */;
/*!40000 ALTER TABLE `group_required_skills` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `group_technologies`
--

DROP TABLE IF EXISTS `group_technologies`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `group_technologies` (
  `group_id` bigint unsigned NOT NULL,
  `technology_id` bigint unsigned NOT NULL,
  PRIMARY KEY (`group_id`,`technology_id`),
  KEY `ix_group_technologies_technology` (`technology_id`,`group_id`),
  CONSTRAINT `fk_group_technologies_group` FOREIGN KEY (`group_id`) REFERENCES `coding_groups` (`group_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_group_technologies_technology` FOREIGN KEY (`technology_id`) REFERENCES `technologies` (`technology_id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `group_technologies`
--

LOCK TABLES `group_technologies` WRITE;
/*!40000 ALTER TABLE `group_technologies` DISABLE KEYS */;
/*!40000 ALTER TABLE `group_technologies` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `idea_collaborators`
--

DROP TABLE IF EXISTS `idea_collaborators`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `idea_collaborators` (
  `idea_collaborator_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `idea_id` bigint unsigned NOT NULL,
  `user_id` bigint unsigned NOT NULL,
  `source_request_id` bigint unsigned DEFAULT NULL,
  `source_invitation_id` bigint unsigned DEFAULT NULL,
  `collaborator_role` varchar(80) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` varchar(16) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `joined_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `left_at` datetime(6) DEFAULT NULL,
  `active_user_id` bigint unsigned GENERATED ALWAYS AS ((case when (`status` = _utf8mb4'active') then `user_id` else NULL end)) STORED,
  PRIMARY KEY (`idea_collaborator_id`),
  UNIQUE KEY `uq_idea_active_collaborator` (`idea_id`,`active_user_id`),
  KEY `ix_idea_collaborators_user` (`user_id`,`status`),
  KEY `fk_idea_collaborators_request` (`source_request_id`),
  KEY `fk_idea_collaborators_invitation` (`source_invitation_id`),
  CONSTRAINT `fk_idea_collaborators_idea` FOREIGN KEY (`idea_id`) REFERENCES `project_ideas` (`content_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_idea_collaborators_invitation` FOREIGN KEY (`source_invitation_id`) REFERENCES `idea_invitations` (`invitation_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_idea_collaborators_request` FOREIGN KEY (`source_request_id`) REFERENCES `collaboration_requests` (`collaboration_request_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_idea_collaborators_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_idea_collaborator_status` CHECK ((`status` in (_utf8mb4'active',_utf8mb4'left',_utf8mb4'removed')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `idea_collaborators`
--

LOCK TABLES `idea_collaborators` WRITE;
/*!40000 ALTER TABLE `idea_collaborators` DISABLE KEYS */;
/*!40000 ALTER TABLE `idea_collaborators` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `idea_invitations`
--

DROP TABLE IF EXISTS `idea_invitations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `idea_invitations` (
  `invitation_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `idea_id` bigint unsigned NOT NULL,
  `invited_user_id` bigint unsigned NOT NULL,
  `invited_by` bigint unsigned NOT NULL,
  `invitation_message` varchar(1500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `invited_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `responded_at` datetime(6) DEFAULT NULL,
  `active_invited_user_id` bigint unsigned GENERATED ALWAYS AS ((case when (`status` = _utf8mb4'pending') then `invited_user_id` else NULL end)) STORED,
  PRIMARY KEY (`invitation_id`),
  UNIQUE KEY `uq_idea_pending_invitation` (`idea_id`,`active_invited_user_id`),
  KEY `ix_idea_invitations_user` (`invited_user_id`,`status`,`invited_at`),
  KEY `fk_idea_invitations_inviter` (`invited_by`),
  CONSTRAINT `fk_idea_invitations_idea` FOREIGN KEY (`idea_id`) REFERENCES `project_ideas` (`content_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_idea_invitations_invited_user` FOREIGN KEY (`invited_user_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_idea_invitations_inviter` FOREIGN KEY (`invited_by`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_idea_invitation_status` CHECK ((`status` in (_utf8mb4'pending',_utf8mb4'accepted',_utf8mb4'declined',_utf8mb4'revoked',_utf8mb4'expired')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `idea_invitations`
--

LOCK TABLES `idea_invitations` WRITE;
/*!40000 ALTER TABLE `idea_invitations` DISABLE KEYS */;
/*!40000 ALTER TABLE `idea_invitations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `idea_required_skills`
--

DROP TABLE IF EXISTS `idea_required_skills`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `idea_required_skills` (
  `idea_id` bigint unsigned NOT NULL,
  `skill_id` bigint unsigned NOT NULL,
  `required_level` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_mandatory` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`idea_id`,`skill_id`),
  KEY `ix_idea_required_skills_skill` (`skill_id`,`idea_id`),
  CONSTRAINT `fk_idea_required_skills_idea` FOREIGN KEY (`idea_id`) REFERENCES `project_ideas` (`content_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_idea_required_skills_skill` FOREIGN KEY (`skill_id`) REFERENCES `skills` (`skill_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_idea_skill_level` CHECK (((`required_level` is null) or (`required_level` in (_utf8mb4'beginner',_utf8mb4'intermediate',_utf8mb4'advanced',_utf8mb4'expert'))))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `idea_required_skills`
--

LOCK TABLES `idea_required_skills` WRITE;
/*!40000 ALTER TABLE `idea_required_skills` DISABLE KEYS */;
/*!40000 ALTER TABLE `idea_required_skills` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `idea_technologies`
--

DROP TABLE IF EXISTS `idea_technologies`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `idea_technologies` (
  `idea_id` bigint unsigned NOT NULL,
  `technology_id` bigint unsigned NOT NULL,
  PRIMARY KEY (`idea_id`,`technology_id`),
  KEY `ix_idea_technologies_technology` (`technology_id`,`idea_id`),
  CONSTRAINT `fk_idea_technologies_idea` FOREIGN KEY (`idea_id`) REFERENCES `project_ideas` (`content_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_idea_technologies_technology` FOREIGN KEY (`technology_id`) REFERENCES `technologies` (`technology_id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `idea_technologies`
--

LOCK TABLES `idea_technologies` WRITE;
/*!40000 ALTER TABLE `idea_technologies` DISABLE KEYS */;
/*!40000 ALTER TABLE `idea_technologies` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `job_batches`
--

DROP TABLE IF EXISTS `job_batches`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `job_batches` (
  `id` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `name` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `total_jobs` int NOT NULL,
  `pending_jobs` int NOT NULL,
  `failed_jobs` int NOT NULL,
  `failed_job_ids` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `options` mediumtext COLLATE utf8mb4_unicode_ci,
  `cancelled_at` int DEFAULT NULL,
  `created_at` int NOT NULL,
  `finished_at` int DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `job_batches`
--

LOCK TABLES `job_batches` WRITE;
/*!40000 ALTER TABLE `job_batches` DISABLE KEYS */;
/*!40000 ALTER TABLE `job_batches` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `jobs`
--

DROP TABLE IF EXISTS `jobs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `jobs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `queue` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `payload` longtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `attempts` smallint unsigned NOT NULL,
  `reserved_at` int unsigned DEFAULT NULL,
  `available_at` int unsigned NOT NULL,
  `created_at` int unsigned NOT NULL,
  PRIMARY KEY (`id`),
  KEY `jobs_queue_index` (`queue`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `jobs`
--

LOCK TABLES `jobs` WRITE;
/*!40000 ALTER TABLE `jobs` DISABLE KEYS */;
/*!40000 ALTER TABLE `jobs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `membership_plans`
--

DROP TABLE IF EXISTS `membership_plans`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `membership_plans` (
  `membership_plan_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `plan_code` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `plan_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `plan_category` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'student',
  `description` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `price_amount` decimal(12,2) NOT NULL,
  `currency` char(3) COLLATE utf8mb4_unicode_ci NOT NULL,
  `duration_days` smallint unsigned NOT NULL,
  `premium_features` json DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`membership_plan_id`),
  UNIQUE KEY `uq_membership_plans_code` (`plan_code`),
  KEY `ix_membership_plans_category` (`plan_category`,`is_active`),
  CONSTRAINT `chk_membership_plan_category` CHECK ((`plan_category` in (_utf8mb4'student',_utf8mb4'other'))),
  CONSTRAINT `chk_membership_plan_duration` CHECK ((`duration_days` > 0)),
  CONSTRAINT `chk_membership_plan_price` CHECK ((`price_amount` >= 0))
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `membership_plans`
--

LOCK TABLES `membership_plans` WRITE;
/*!40000 ALTER TABLE `membership_plans` DISABLE KEYS */;
INSERT INTO `membership_plans` VALUES (1,'student_weekly','Student Weekly','student','Weekly membership for students',30.00,'KES',7,NULL,1,'2026-11-26 16:14:35.208744','2026-11-26 16:14:35.208744'),(2,'student_monthly','Student Monthly','student','Monthly membership for students',100.00,'KES',30,NULL,1,'2026-11-26 16:14:35.208744','2026-11-26 16:14:35.208744'),(3,'student_semester','Student Semester','student','Semester membership for students',300.00,'KES',120,NULL,1,'2026-11-26 16:14:35.208744','2026-11-26 16:14:35.208744'),(4,'other_weekly','Standard Weekly','other','Weekly membership for non-students',50.00,'KES',7,NULL,1,'2026-11-26 16:14:35.208744','2026-11-26 16:14:35.208744'),(5,'other_monthly','Standard Monthly','other','Monthly membership for non-students',200.00,'KES',30,NULL,1,'2026-11-26 16:14:35.208744','2026-11-26 16:14:35.208744'),(6,'other_semester','Standard Semester','other','Semester membership for non-students',400.00,'KES',120,NULL,1,'2026-11-26 16:14:35.208744','2026-11-26 16:14:35.208744');
/*!40000 ALTER TABLE `membership_plans` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `ai_membership_plans_audit` AFTER INSERT ON `membership_plans` FOR EACH ROW BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'membership.plan_created', 'membership_plans', CAST(NEW.membership_plan_id AS CHAR),
          JSON_OBJECT('plan_code', NEW.plan_code, 'price_amount', NEW.price_amount, 'currency', NEW.currency,
                      'duration_days', NEW.duration_days, 'is_active', NEW.is_active), @kui_request_id, @kui_client_ip);
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `au_membership_plans_audit` AFTER UPDATE ON `membership_plans` FOR EACH ROW BEGIN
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
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `memberships`
--

DROP TABLE IF EXISTS `memberships`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `memberships` (
  `membership_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `membership_plan_id` bigint unsigned NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `activation_source` varchar(16) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'payment',
  `starts_at` datetime(6) DEFAULT NULL,
  `expires_at` datetime(6) DEFAULT NULL,
  `activated_at` datetime(6) DEFAULT NULL,
  `cancelled_at` datetime(6) DEFAULT NULL,
  `revoked_at` datetime(6) DEFAULT NULL,
  `cancellation_reason` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  `active_membership_user_id` bigint unsigned GENERATED ALWAYS AS ((case when (`status` = _utf8mb4'active') then `user_id` else NULL end)) STORED,
  PRIMARY KEY (`membership_id`),
  UNIQUE KEY `uq_memberships_one_active_per_user` (`active_membership_user_id`),
  KEY `ix_memberships_user_history` (`user_id`,`created_at`),
  KEY `ix_memberships_status_expiry` (`status`,`expires_at`),
  KEY `fk_memberships_plan` (`membership_plan_id`),
  CONSTRAINT `fk_memberships_plan` FOREIGN KEY (`membership_plan_id`) REFERENCES `membership_plans` (`membership_plan_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_memberships_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_active_membership_dates` CHECK (((`status` <> _utf8mb4'active') or ((`starts_at` is not null) and (`expires_at` is not null) and (`activated_at` is not null)))),
  CONSTRAINT `chk_membership_activation_source` CHECK ((`activation_source` in (_utf8mb4'payment',_utf8mb4'manual',_utf8mb4'comp',_utf8mb4'scholarship'))),
  CONSTRAINT `chk_membership_dates` CHECK ((((`starts_at` is null) and (`expires_at` is null)) or ((`starts_at` is not null) and (`expires_at` > `starts_at`)))),
  CONSTRAINT `chk_membership_status` CHECK ((`status` in (_utf8mb4'pending',_utf8mb4'active',_utf8mb4'expired',_utf8mb4'cancelled',_utf8mb4'suspended',_utf8mb4'revoked')))
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `memberships`
--

LOCK TABLES `memberships` WRITE;
/*!40000 ALTER TABLE `memberships` DISABLE KEYS */;
INSERT INTO `memberships` (`membership_id`, `user_id`, `membership_plan_id`, `status`, `activation_source`, `starts_at`, `expires_at`, `activated_at`, `cancelled_at`, `revoked_at`, `cancellation_reason`, `created_at`, `updated_at`) VALUES (4,1,1,'pending','payment',NULL,NULL,NULL,NULL,NULL,NULL,'2026-11-27 16:05:53.986588','2026-11-27 16:05:53.986588'),(5,2,1,'pending','payment',NULL,NULL,NULL,NULL,NULL,NULL,'2026-11-27 16:09:39.298113','2026-11-27 16:09:39.298113'),(6,1,1,'pending','payment',NULL,NULL,NULL,NULL,NULL,NULL,'2026-11-27 16:50:22.801316','2026-11-27 16:50:22.801316'),(7,4,1,'pending','payment',NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-07 02:18:36.412980','2026-12-07 02:18:36.412980');
/*!40000 ALTER TABLE `memberships` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `bi_memberships_guard_activation` BEFORE INSERT ON `memberships` FOR EACH ROW BEGIN
  IF NEW.status = 'active' AND COALESCE(@kui_membership_activation, 0) <> 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Membership activation must use an approved payment or administrator workflow.';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `ai_memberships_audit` AFTER INSERT ON `memberships` FOR EACH ROW BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'membership.created', 'memberships', CAST(NEW.membership_id AS CHAR),
          JSON_OBJECT('user_id', NEW.user_id, 'plan_id', NEW.membership_plan_id, 'status', NEW.status),
          @kui_request_id, @kui_client_ip);
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `bu_memberships_guard_activation` BEFORE UPDATE ON `memberships` FOR EACH ROW BEGIN
  IF NEW.status = 'active' AND OLD.status <> 'active' AND COALESCE(@kui_membership_activation, 0) <> 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Membership activation must use an approved payment or administrator workflow.';
  END IF;
  IF NEW.status = 'active' AND (NEW.starts_at IS NULL OR NEW.expires_at IS NULL OR NEW.activated_at IS NULL) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Active memberships require start, expiry and activation timestamps.';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `au_memberships_audit` AFTER UPDATE ON `memberships` FOR EACH ROW BEGIN
  IF OLD.status <> NEW.status OR NOT (OLD.starts_at <=> NEW.starts_at) OR NOT (OLD.expires_at <=> NEW.expires_at) THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'membership.status_changed', 'memberships', CAST(NEW.membership_id AS CHAR),
            JSON_OBJECT('status', OLD.status, 'starts_at', OLD.starts_at, 'expires_at', OLD.expires_at),
            JSON_OBJECT('status', NEW.status, 'starts_at', NEW.starts_at, 'expires_at', NEW.expires_at),
            @kui_request_id, @kui_client_ip);
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `mfa_factors`
--

DROP TABLE IF EXISTS `mfa_factors`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `mfa_factors` (
  `mfa_factor_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `factor_type` varchar(24) COLLATE utf8mb4_unicode_ci NOT NULL,
  `provider_reference` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'Reference to encrypted secret in a secrets manager; no raw TOTP secret here.',
  `verified_at` datetime(6) DEFAULT NULL,
  `last_used_at` datetime(6) DEFAULT NULL,
  `disabled_at` datetime(6) DEFAULT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`mfa_factor_id`),
  KEY `ix_mfa_factors_user_active` (`user_id`,`disabled_at`),
  CONSTRAINT `fk_mfa_factors_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  CONSTRAINT `chk_mfa_factor_type` CHECK ((`factor_type` in (_utf8mb4'totp',_utf8mb4'webauthn',_utf8mb4'email_otp',_utf8mb4'sms_otp',_utf8mb4'recovery')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `mfa_factors`
--

LOCK TABLES `mfa_factors` WRITE;
/*!40000 ALTER TABLE `mfa_factors` DISABLE KEYS */;
/*!40000 ALTER TABLE `mfa_factors` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `mfa_recovery_codes`
--

DROP TABLE IF EXISTS `mfa_recovery_codes`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `mfa_recovery_codes` (
  `recovery_code_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `code_hash` char(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `used_at` datetime(6) DEFAULT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`recovery_code_id`),
  UNIQUE KEY `uq_mfa_recovery_code_hash` (`code_hash`),
  KEY `ix_mfa_recovery_user_unused` (`user_id`,`used_at`),
  CONSTRAINT `fk_mfa_recovery_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `mfa_recovery_codes`
--

LOCK TABLES `mfa_recovery_codes` WRITE;
/*!40000 ALTER TABLE `mfa_recovery_codes` DISABLE KEYS */;
/*!40000 ALTER TABLE `mfa_recovery_codes` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `migrations`
--

DROP TABLE IF EXISTS `migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `migrations` (
  `id` int unsigned NOT NULL AUTO_INCREMENT,
  `migration` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `batch` int NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `migrations`
--

LOCK TABLES `migrations` WRITE;
/*!40000 ALTER TABLE `migrations` DISABLE KEYS */;
INSERT INTO `migrations` VALUES (1,'0001_01_01_000001_create_cache_table',1),(2,'0001_01_01_000002_create_jobs_table',1),(3,'2026_11_09_192517_create_personal_access_tokens_table',1),(4,'2026_12_06_154101_make_department_id_nullable_on_users_table',2);
/*!40000 ALTER TABLE `migrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `moderation_actions`
--

DROP TABLE IF EXISTS `moderation_actions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `moderation_actions` (
  `moderation_action_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `content_id` bigint unsigned NOT NULL,
  `content_report_id` bigint unsigned DEFAULT NULL,
  `actor_id` bigint unsigned NOT NULL,
  `action` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `previous_status` varchar(24) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `new_status` varchar(24) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `notes` varchar(2000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`moderation_action_id`),
  KEY `ix_moderation_actions_content` (`content_id`,`created_at`),
  KEY `ix_moderation_actions_report` (`content_report_id`,`created_at`),
  KEY `fk_moderation_actions_actor` (`actor_id`),
  CONSTRAINT `fk_moderation_actions_actor` FOREIGN KEY (`actor_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_moderation_actions_content` FOREIGN KEY (`content_id`) REFERENCES `content_items` (`content_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_moderation_actions_report` FOREIGN KEY (`content_report_id`) REFERENCES `content_reports` (`content_report_id`) ON DELETE SET NULL,
  CONSTRAINT `chk_moderation_action` CHECK ((`action` in (_utf8mb4'approve',_utf8mb4'restrict',_utf8mb4'remove',_utf8mb4'restore',_utf8mb4'reject',_utf8mb4'hide',_utf8mb4'unhide')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `moderation_actions`
--

LOCK TABLES `moderation_actions` WRITE;
/*!40000 ALTER TABLE `moderation_actions` DISABLE KEYS */;
/*!40000 ALTER TABLE `moderation_actions` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `ai_moderation_actions_audit` AFTER INSERT ON `moderation_actions` FOR EACH ROW BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NEW.actor_id, CONCAT('moderation.', NEW.action), 'moderation_actions', CAST(NEW.moderation_action_id AS CHAR),
          JSON_OBJECT('content_id', NEW.content_id, 'report_id', NEW.content_report_id, 'previous_status', NEW.previous_status, 'new_status', NEW.new_status, 'notes', NEW.notes),
          @kui_request_id, @kui_client_ip);
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `moderation_appeals`
--

DROP TABLE IF EXISTS `moderation_appeals`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `moderation_appeals` (
  `moderation_appeal_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `content_report_id` bigint unsigned NOT NULL,
  `appellant_id` bigint unsigned NOT NULL,
  `reason` mediumtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'submitted',
  `decided_by` bigint unsigned DEFAULT NULL,
  `decision_note` varchar(2000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `decided_at` datetime(6) DEFAULT NULL,
  `active_appeal_flag` tinyint GENERATED ALWAYS AS ((case when (`status` in (_utf8mb4'submitted',_utf8mb4'under_review')) then 1 else NULL end)) STORED,
  PRIMARY KEY (`moderation_appeal_id`),
  UNIQUE KEY `uq_one_open_appeal_per_report` (`content_report_id`,`active_appeal_flag`),
  KEY `ix_moderation_appeals_queue` (`status`,`created_at`),
  KEY `ix_moderation_appeals_appellant` (`appellant_id`,`created_at`),
  KEY `fk_moderation_appeals_decider` (`decided_by`),
  CONSTRAINT `fk_moderation_appeals_appellant` FOREIGN KEY (`appellant_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_moderation_appeals_decider` FOREIGN KEY (`decided_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_moderation_appeals_report` FOREIGN KEY (`content_report_id`) REFERENCES `content_reports` (`content_report_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_moderation_appeal_status` CHECK ((`status` in (_utf8mb4'submitted',_utf8mb4'under_review',_utf8mb4'upheld',_utf8mb4'overturned',_utf8mb4'withdrawn')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `moderation_appeals`
--

LOCK TABLES `moderation_appeals` WRITE;
/*!40000 ALTER TABLE `moderation_appeals` DISABLE KEYS */;
/*!40000 ALTER TABLE `moderation_appeals` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `ai_moderation_appeals_audit` AFTER INSERT ON `moderation_appeals` FOR EACH ROW BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NEW.appellant_id, 'moderation.appeal_submitted', 'moderation_appeals', CAST(NEW.moderation_appeal_id AS CHAR),
          JSON_OBJECT('report_id', NEW.content_report_id, 'status', NEW.status), @kui_request_id, @kui_client_ip);
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `au_moderation_appeals_audit` AFTER UPDATE ON `moderation_appeals` FOR EACH ROW BEGIN
  IF OLD.status <> NEW.status OR NOT (OLD.decided_by <=> NEW.decided_by) THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'moderation.appeal_decided', 'moderation_appeals', CAST(NEW.moderation_appeal_id AS CHAR),
            JSON_OBJECT('status', OLD.status), JSON_OBJECT('status', NEW.status, 'decided_by', NEW.decided_by, 'decision_note', NEW.decision_note),
            @kui_request_id, @kui_client_ip);
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `notification_deliveries`
--

DROP TABLE IF EXISTS `notification_deliveries`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notification_deliveries` (
  `notification_delivery_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `notification_id` bigint unsigned NOT NULL,
  `channel` varchar(16) COLLATE utf8mb4_unicode_ci NOT NULL,
  `attempt_no` smallint unsigned NOT NULL DEFAULT '1',
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'queued',
  `scheduled_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `attempted_at` datetime(6) DEFAULT NULL,
  `sent_at` datetime(6) DEFAULT NULL,
  `provider_name` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `provider_message_id` varchar(180) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `error_code` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `error_message` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`notification_delivery_id`),
  UNIQUE KEY `uq_notification_delivery_attempt` (`notification_id`,`channel`,`attempt_no`),
  KEY `ix_notification_deliveries_queue` (`status`,`scheduled_at`),
  KEY `ix_notification_deliveries_provider` (`provider_name`,`provider_message_id`),
  CONSTRAINT `fk_notification_deliveries_notification` FOREIGN KEY (`notification_id`) REFERENCES `notifications` (`notification_id`) ON DELETE CASCADE,
  CONSTRAINT `chk_notification_delivery_channel` CHECK ((`channel` in (_utf8mb4'in_app',_utf8mb4'email',_utf8mb4'sms',_utf8mb4'push'))),
  CONSTRAINT `chk_notification_delivery_status` CHECK ((`status` in (_utf8mb4'queued',_utf8mb4'processing',_utf8mb4'sent',_utf8mb4'delivered',_utf8mb4'failed',_utf8mb4'cancelled')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notification_deliveries`
--

LOCK TABLES `notification_deliveries` WRITE;
/*!40000 ALTER TABLE `notification_deliveries` DISABLE KEYS */;
/*!40000 ALTER TABLE `notification_deliveries` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notification_preferences`
--

DROP TABLE IF EXISTS `notification_preferences`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notification_preferences` (
  `notification_preference_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `notification_type` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL,
  `channel` varchar(16) COLLATE utf8mb4_unicode_ci NOT NULL,
  `is_enabled` tinyint(1) NOT NULL DEFAULT '1',
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`notification_preference_id`),
  UNIQUE KEY `uq_notification_preference` (`user_id`,`notification_type`,`channel`),
  CONSTRAINT `fk_notification_preferences_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  CONSTRAINT `chk_notification_channel` CHECK ((`channel` in (_utf8mb4'in_app',_utf8mb4'email',_utf8mb4'sms',_utf8mb4'push')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notification_preferences`
--

LOCK TABLES `notification_preferences` WRITE;
/*!40000 ALTER TABLE `notification_preferences` DISABLE KEYS */;
/*!40000 ALTER TABLE `notification_preferences` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `notifications`
--

DROP TABLE IF EXISTS `notifications`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `notifications` (
  `notification_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `notification_type` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(240) COLLATE utf8mb4_unicode_ci NOT NULL,
  `body` varchar(2000) COLLATE utf8mb4_unicode_ci NOT NULL,
  `action_url` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `source_type` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `source_id` bigint unsigned DEFAULT NULL,
  `deduplication_key` varchar(180) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `priority` varchar(12) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'normal',
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `read_at` datetime(6) DEFAULT NULL,
  `archived_at` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`notification_id`),
  UNIQUE KEY `uq_notifications_dedup` (`user_id`,`deduplication_key`),
  KEY `ix_notifications_user_inbox` (`user_id`,`read_at`,`archived_at`,`created_at`),
  KEY `ix_notifications_source` (`source_type`,`source_id`),
  CONSTRAINT `fk_notifications_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_notification_priority` CHECK ((`priority` in (_utf8mb4'low',_utf8mb4'normal',_utf8mb4'high',_utf8mb4'critical')))
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `notifications`
--

LOCK TABLES `notifications` WRITE;
/*!40000 ALTER TABLE `notifications` DISABLE KEYS */;
INSERT INTO `notifications` VALUES (1,4,'group.join_request','New group join request','A student has requested to join KUI Backend Testing Group.',NULL,'group_join_request',1,'group_join_request:1:leader','normal','2026-12-06 16:06:09.755477',NULL,NULL);
/*!40000 ALTER TABLE `notifications` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `outbox_events`
--

DROP TABLE IF EXISTS `outbox_events`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `outbox_events` (
  `outbox_event_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `event_key` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `aggregate_type` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `aggregate_id` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `event_payload` json NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  `occurred_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `available_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `claimed_at` datetime(6) DEFAULT NULL,
  `claimed_by` varchar(120) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `processed_at` datetime(6) DEFAULT NULL,
  `attempts` smallint unsigned NOT NULL DEFAULT '0',
  `last_error` varchar(2000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`outbox_event_id`),
  UNIQUE KEY `uq_outbox_event_key` (`event_key`),
  KEY `ix_outbox_ready` (`status`,`available_at`,`outbox_event_id`),
  KEY `ix_outbox_aggregate` (`aggregate_type`,`aggregate_id`,`occurred_at`),
  CONSTRAINT `chk_outbox_status` CHECK ((`status` in (_utf8mb4'pending',_utf8mb4'processing',_utf8mb4'processed',_utf8mb4'failed',_utf8mb4'dead_letter')))
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `outbox_events`
--

LOCK TABLES `outbox_events` WRITE;
/*!40000 ALTER TABLE `outbox_events` DISABLE KEYS */;
INSERT INTO `outbox_events` VALUES (1,'group.join_request.created:1','group_join_request','1','{\"group_id\": 1, \"leader_id\": 4, \"request_id\": 1}','pending','2026-12-06 16:06:09.900967','2026-12-06 16:06:09.900967',NULL,NULL,NULL,0,NULL);
/*!40000 ALTER TABLE `outbox_events` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payment_provider_events`
--

DROP TABLE IF EXISTS `payment_provider_events`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payment_provider_events` (
  `payment_provider_event_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `provider_name` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `provider_event_id` varchar(180) COLLATE utf8mb4_unicode_ci NOT NULL,
  `payment_transaction_id` bigint unsigned DEFAULT NULL,
  `event_type` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `signature_status` varchar(16) COLLATE utf8mb4_unicode_ci NOT NULL,
  `processing_status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'received',
  `payload_sha256` char(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `received_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `processed_at` datetime(6) DEFAULT NULL,
  `processing_note` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`payment_provider_event_id`),
  UNIQUE KEY `uq_provider_event` (`provider_name`,`provider_event_id`),
  KEY `ix_provider_events_payment` (`payment_transaction_id`,`received_at`),
  KEY `ix_provider_events_processing` (`processing_status`,`received_at`),
  CONSTRAINT `fk_provider_events_payment` FOREIGN KEY (`payment_transaction_id`) REFERENCES `payment_transactions` (`payment_transaction_id`) ON DELETE SET NULL,
  CONSTRAINT `chk_provider_event_processing` CHECK ((`processing_status` in (_utf8mb4'received',_utf8mb4'processing',_utf8mb4'processed',_utf8mb4'duplicate',_utf8mb4'rejected',_utf8mb4'failed'))),
  CONSTRAINT `chk_provider_event_signature` CHECK ((`signature_status` in (_utf8mb4'verified',_utf8mb4'invalid',_utf8mb4'not_checked')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payment_provider_events`
--

LOCK TABLES `payment_provider_events` WRITE;
/*!40000 ALTER TABLE `payment_provider_events` DISABLE KEYS */;
/*!40000 ALTER TABLE `payment_provider_events` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payment_refunds`
--

DROP TABLE IF EXISTS `payment_refunds`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payment_refunds` (
  `payment_refund_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `payment_transaction_id` bigint unsigned NOT NULL,
  `provider_refund_reference` varchar(180) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `amount` decimal(12,2) NOT NULL,
  `currency` char(3) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'requested',
  `reason` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `requested_by` bigint unsigned DEFAULT NULL,
  `requested_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `completed_at` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`payment_refund_id`),
  UNIQUE KEY `uq_payment_refund_provider_ref` (`provider_refund_reference`),
  KEY `ix_payment_refunds_transaction` (`payment_transaction_id`,`status`),
  KEY `fk_payment_refunds_requester` (`requested_by`),
  CONSTRAINT `fk_payment_refunds_requester` FOREIGN KEY (`requested_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_payment_refunds_transaction` FOREIGN KEY (`payment_transaction_id`) REFERENCES `payment_transactions` (`payment_transaction_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_payment_refund_amount` CHECK ((`amount` > 0)),
  CONSTRAINT `chk_payment_refund_status` CHECK ((`status` in (_utf8mb4'requested',_utf8mb4'processing',_utf8mb4'succeeded',_utf8mb4'failed',_utf8mb4'cancelled')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payment_refunds`
--

LOCK TABLES `payment_refunds` WRITE;
/*!40000 ALTER TABLE `payment_refunds` DISABLE KEYS */;
/*!40000 ALTER TABLE `payment_refunds` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payment_transactions`
--

DROP TABLE IF EXISTS `payment_transactions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payment_transactions` (
  `payment_transaction_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `membership_id` bigint unsigned NOT NULL,
  `user_id` bigint unsigned NOT NULL,
  `provider_name` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `provider_reference` varchar(160) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `idempotency_key` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `amount` decimal(12,2) NOT NULL,
  `currency` char(3) COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'initiated',
  `checkout_reference` varchar(160) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `webhook_token_hash` char(64) CHARACTER SET ascii COLLATE ascii_bin DEFAULT NULL,
  `webhook_token_consumed_at` datetime(6) DEFAULT NULL,
  `initiated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `verified_at` datetime(6) DEFAULT NULL,
  `failed_at` datetime(6) DEFAULT NULL,
  `reversed_at` datetime(6) DEFAULT NULL,
  `failure_code` varchar(80) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `failure_message` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`payment_transaction_id`),
  UNIQUE KEY `uq_payment_user_idempotency` (`user_id`,`idempotency_key`),
  UNIQUE KEY `uq_payment_provider_reference` (`provider_name`,`provider_reference`),
  UNIQUE KEY `uq_payment_webhook_token_hash` (`webhook_token_hash`),
  KEY `ix_payment_user_status` (`user_id`,`status`,`created_at`),
  KEY `ix_payment_membership` (`membership_id`,`status`),
  CONSTRAINT `fk_payment_membership` FOREIGN KEY (`membership_id`) REFERENCES `memberships` (`membership_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_payment_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_payment_amount` CHECK ((`amount` >= 0)),
  CONSTRAINT `chk_payment_status` CHECK ((`status` in (_utf8mb4'initiated',_utf8mb4'pending',_utf8mb4'succeeded',_utf8mb4'failed',_utf8mb4'cancelled',_utf8mb4'reversed',_utf8mb4'refunded')))
) ENGINE=InnoDB AUTO_INCREMENT=8 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payment_transactions`
--

LOCK TABLES `payment_transactions` WRITE;
/*!40000 ALTER TABLE `payment_transactions` DISABLE KEYS */;
INSERT INTO `payment_transactions` VALUES (6,6,1,'payhero',NULL,'kui-checkout-test-8d4f6254-ad10-4d8a-a706-17863cec5ae2',30.00,'KES','initiated',NULL,'461bbb1d45fda48bacf039bf7de6d747b336d74eec92414be0f67f64886edea4',NULL,'2026-11-27 16:50:23.727729',NULL,NULL,NULL,NULL,NULL,'2026-11-27 16:50:23.727729','2026-11-27 16:50:23.727729'),(7,7,4,'payhero',NULL,'7f8c2a9d-1234-4567-8901-abcdef123456',30.00,'KES','initiated',NULL,NULL,NULL,'2026-12-07 02:18:36.483165',NULL,NULL,NULL,NULL,NULL,'2026-12-07 02:18:36.483165','2026-12-07 02:18:36.483165');
/*!40000 ALTER TABLE `payment_transactions` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `bi_payment_transactions_guard_success` BEFORE INSERT ON `payment_transactions` FOR EACH ROW BEGIN
  IF NEW.status = 'succeeded' AND COALESCE(@kui_payment_confirmation, 0) <> 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Payment success cannot be inserted directly; use the verified-payment procedure.';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `ai_payment_transactions_audit` AFTER INSERT ON `payment_transactions` FOR EACH ROW BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'payment.initiated', 'payment_transactions', CAST(NEW.payment_transaction_id AS CHAR),
          JSON_OBJECT('membership_id', NEW.membership_id, 'amount', NEW.amount, 'currency', NEW.currency, 'status', NEW.status, 'provider', NEW.provider_name),
          @kui_request_id, @kui_client_ip);
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `bu_payment_transactions_guard_success` BEFORE UPDATE ON `payment_transactions` FOR EACH ROW BEGIN
  IF NEW.status = 'succeeded' AND OLD.status <> 'succeeded' AND COALESCE(@kui_payment_confirmation, 0) <> 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Payment success must be recorded through the verified-payment procedure.';
  END IF;
  IF OLD.status = 'succeeded' AND NEW.status IN ('reversed','refunded') AND COALESCE(@kui_payment_reversal, 0) <> 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Payment reversal/refund must use the controlled reversal workflow.';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `au_payment_transactions_audit` AFTER UPDATE ON `payment_transactions` FOR EACH ROW BEGIN
  IF OLD.status <> NEW.status THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'payment.status_changed', 'payment_transactions', CAST(NEW.payment_transaction_id AS CHAR),
            JSON_OBJECT('status', OLD.status), JSON_OBJECT('status', NEW.status, 'verified_at', NEW.verified_at, 'reversed_at', NEW.reversed_at),
            @kui_request_id, @kui_client_ip);
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `permissions`
--

DROP TABLE IF EXISTS `permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `permissions` (
  `permission_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `permission_key` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  PRIMARY KEY (`permission_id`),
  UNIQUE KEY `uq_permissions_key` (`permission_key`)
) ENGINE=InnoDB AUTO_INCREMENT=32 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `permissions`
--

LOCK TABLES `permissions` WRITE;
/*!40000 ALTER TABLE `permissions` DISABLE KEYS */;
INSERT INTO `permissions` VALUES (1,'users.manage','Manage user accounts and user status.'),(2,'rbac.assign','Assign and revoke ordinary application roles.'),(3,'rbac.assign_privileged','Assign or revoke administrator and super-administrator roles; reserved for super administrators.'),(4,'resources.upload','Upload academic resources for review.'),(5,'resources.publish_trusted','Publish eligible academic resources without prior review.'),(6,'resources.review','Review academic resource submissions.'),(7,'content.publish_own','Submit and publish eligible content owned by the actor.'),(8,'content.publish_any','Publish or manage content on behalf of the platform.'),(9,'projects.create','Create student project showcase listings.'),(10,'projects.manage_own','Edit and manage own project listings.'),(11,'projects.rate','Rate published projects.'),(12,'ideas.create','Create project ideas.'),(13,'ideas.review_any','Review collaboration requests for project ideas.'),(14,'collaboration.request','Request to collaborate on project ideas.'),(15,'groups.create','Create coding groups and hackathon teams.'),(16,'groups.manage_any','Manage any coding group as a platform administrator.'),(17,'groups.manage_own','Manage coding groups led by the actor.'),(18,'groups.review_requests','Review join requests for coding groups.'),(19,'groups.join','Request to join coding groups.'),(20,'qna.create','Create questions and answers.'),(21,'qna.manage_any','Manage Q&A content and select accepted answers on behalf of users.'),(22,'forum.create','Create forum threads and discussion posts.'),(23,'events.register','Register for eligible club events.'),(24,'events.manage','Create, publish, update and cancel club events.'),(25,'announcements.manage','Create and publish club announcements.'),(26,'notifications.manage','Manage platform notification operations.'),(27,'moderation.review','Review reports and approve, restrict, remove or restore content.'),(28,'reports.manage','Assign and resolve moderation reports.'),(29,'memberships.manage','Grant, suspend, reconcile or revoke memberships.'),(30,'payments.reconcile','Review and reconcile payment transactions.'),(31,'settings.manage','Manage system settings and feature flags.');
/*!40000 ALTER TABLE `permissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `personal_access_tokens`
--

DROP TABLE IF EXISTS `personal_access_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `personal_access_tokens` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `tokenable_type` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tokenable_id` bigint unsigned NOT NULL,
  `name` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `token` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `abilities` text COLLATE utf8mb4_unicode_ci,
  `last_used_at` timestamp NULL DEFAULT NULL,
  `expires_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `personal_access_tokens_token_unique` (`token`),
  KEY `personal_access_tokens_tokenable_type_tokenable_id_index` (`tokenable_type`,`tokenable_id`),
  KEY `personal_access_tokens_expires_at_index` (`expires_at`)
) ENGINE=InnoDB AUTO_INCREMENT=25 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `personal_access_tokens`
--

LOCK TABLES `personal_access_tokens` WRITE;
/*!40000 ALTER TABLE `personal_access_tokens` DISABLE KEYS */;
INSERT INTO `personal_access_tokens` VALUES (1,'App\\Models\\User',1,'kui-api','c20a3519f03e8e58e8cebaf87a0661e1567b48e4aa7b4720c58c08f82f844246','[\"*\"]','2026-12-06 19:12:53',NULL,'2026-11-27 04:54:19','2026-12-06 19:12:53'),(2,'App\\Models\\User',1,'kui-api','2635f4f7e71249b38b02c0453d13c261d6950cf95f1c3f91f0ebb90582f64a25','[\"*\"]',NULL,NULL,'2026-12-02 06:19:04','2026-12-02 06:19:04'),(3,'App\\Models\\User',1,'kui-api','5668145d58bdc9f50ef780c8dfdac24579d91112208501b77084effec7b112c6','[\"*\"]',NULL,NULL,'2026-12-04 04:06:42','2026-12-04 04:06:42'),(9,'App\\Models\\User',4,'kui-api','f271f00d1399bda6ea4e26f68528040c00e895e6f7cac86df11a8e89cf249cdf','[\"*\"]',NULL,NULL,'2026-12-05 15:37:38','2026-12-05 15:37:38'),(10,'App\\Models\\User',4,'kui-api','7a88bdf4ab06fef6be7cc0d0abc0cd33b2cbf0a144d4bf1ab14754e2c9bd69de','[\"*\"]',NULL,NULL,'2026-12-05 15:38:22','2026-12-05 15:38:22'),(11,'App\\Models\\User',4,'kui-api','06f950efe84fcd3e82145c8dd493b800ced0381f05768b01bd9a88c1cda487a7','[\"*\"]',NULL,NULL,'2026-12-05 15:40:57','2026-12-05 15:40:57'),(12,'App\\Models\\User',4,'kui-api','8012d8788b6ca5b9c69becc1ddec345eb61f7690bafae313a17a214ee38ef9d9','[\"*\"]','2026-12-05 19:15:03',NULL,'2026-12-05 16:12:01','2026-12-05 19:15:03'),(13,'App\\Models\\User',4,'kui-api','a28a3b348f4481cb76e4ecdbe67b87238ee1b629ce4154a0bb192414a68be11a','[\"*\"]',NULL,NULL,'2026-12-05 17:44:44','2026-12-05 17:44:44'),(14,'App\\Models\\User',4,'kui-api','853eabb785c27036b677aad467363664890e0c0211a35b2171318cadfcc6c096','[\"*\"]','2026-12-05 18:35:08',NULL,'2026-12-05 17:53:44','2026-12-05 18:35:08'),(15,'App\\Models\\User',4,'kui-api','6ed6dc0debcb22aa13af4f6834cbd9744b5311d0905316077e2cb429e6df7ecb','[\"*\"]','2026-12-05 18:29:59',NULL,'2026-12-05 17:58:19','2026-12-05 18:29:59'),(16,'App\\Models\\User',4,'kui-api','0db82aa4e0c5d86829084e3a84221275ac5713a17c48bb1d9f53f8215b0e031d','[\"*\"]','2026-12-06 11:04:08',NULL,'2026-12-06 10:49:41','2026-12-06 11:04:08'),(17,'App\\Models\\User',1,'kui-api','9c67919631678b33da1b8c1ae9a185ed828b2c38da00da9d62bc228de44f94a5','[\"*\"]','2026-12-06 11:04:24',NULL,'2026-12-06 10:50:59','2026-12-06 11:04:24'),(18,'App\\Models\\User',4,'kui-api','be3398c97b7fc83fd606bfed0f973acc162efa516cf446b35e018c8f6a1cbf32','[\"*\"]','2026-12-06 18:10:47',NULL,'2026-12-06 11:04:46','2026-12-06 18:10:47'),(19,'App\\Models\\User',1,'kui-api','79ff5286e4d15d234217e9686aa1d00618ccce85442995d6991a7d3f5f38ed7d','[\"*\"]',NULL,NULL,'2026-12-06 15:22:36','2026-12-06 15:22:36'),(20,'App\\Models\\User',13,'kui-api','206993cb803d71a5b2165fcaea595a7acd63effe370c92f562a0e88b348d1d82','[\"*\"]','2026-12-06 15:23:28',NULL,'2026-12-06 15:22:52','2026-12-06 15:23:28'),(21,'App\\Models\\User',13,'kui-api','a947d47acbba46176136d279e05a31f0a2dff8fe4f5919a0214b749e298a02a5','[\"*\"]','2026-12-06 18:13:24',NULL,'2026-12-06 15:23:41','2026-12-06 18:13:24'),(23,'App\\Models\\User',4,'kui-api','906c8f8179266b1c78cc4d1f5d311e904d3c3c254a7f16c412f21f7225b019e7','[\"*\"]','2026-12-06 17:22:01',NULL,'2026-12-06 17:20:52','2026-12-06 17:22:01'),(24,'App\\Models\\User',4,'kui-api','54817cad31aab8b7cc9d3df56bce9b91200f0f6a801e0a5baf9b1d2125dbc370','[\"*\"]','2026-12-06 20:26:49',NULL,'2026-12-06 18:11:33','2026-12-06 20:26:49');
/*!40000 ALTER TABLE `personal_access_tokens` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `project_comments`
--

DROP TABLE IF EXISTS `project_comments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `project_comments` (
  `content_id` bigint unsigned NOT NULL,
  `project_id` bigint unsigned NOT NULL,
  `parent_comment_id` bigint unsigned DEFAULT NULL,
  `body` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `edited_at` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`content_id`),
  KEY `ix_project_comments_project` (`project_id`,`content_id`),
  KEY `ix_project_comments_parent` (`parent_comment_id`),
  FULLTEXT KEY `ft_project_comments_body` (`body`),
  CONSTRAINT `fk_project_comments_content` FOREIGN KEY (`content_id`) REFERENCES `content_items` (`content_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_project_comments_parent` FOREIGN KEY (`parent_comment_id`) REFERENCES `project_comments` (`content_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_project_comments_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`content_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `project_comments`
--

LOCK TABLES `project_comments` WRITE;
/*!40000 ALTER TABLE `project_comments` DISABLE KEYS */;
/*!40000 ALTER TABLE `project_comments` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `bi_project_comments_type` BEFORE INSERT ON `project_comments` FOR EACH ROW BEGIN
  DECLARE v_type VARCHAR(32);
  SELECT content_type INTO v_type FROM content_items WHERE content_id = NEW.content_id;
  IF v_type IS NULL OR v_type <> 'project_comment' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'project_comments.content_id must reference project_comment content.';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `project_ideas`
--

DROP TABLE IF EXISTS `project_ideas`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `project_ideas` (
  `content_id` bigint unsigned NOT NULL,
  `idea_title` varchar(300) COLLATE utf8mb4_unicode_ci NOT NULL,
  `problem_statement` mediumtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `proposed_solution` mediumtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` mediumtext COLLATE utf8mb4_unicode_ci,
  `collaboration_status` varchar(24) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'open',
  `desired_team_size` smallint unsigned DEFAULT NULL,
  PRIMARY KEY (`content_id`),
  KEY `ix_project_ideas_collaboration_status` (`collaboration_status`),
  FULLTEXT KEY `ft_project_ideas` (`idea_title`,`problem_statement`,`proposed_solution`,`description`),
  CONSTRAINT `fk_project_ideas_content` FOREIGN KEY (`content_id`) REFERENCES `content_items` (`content_id`) ON DELETE CASCADE,
  CONSTRAINT `chk_project_ideas_status` CHECK ((`collaboration_status` in (_utf8mb4'open',_utf8mb4'in_progress',_utf8mb4'paused',_utf8mb4'completed'))),
  CONSTRAINT `chk_project_ideas_team_size` CHECK (((`desired_team_size` is null) or (`desired_team_size` > 0)))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `project_ideas`
--

LOCK TABLES `project_ideas` WRITE;
/*!40000 ALTER TABLE `project_ideas` DISABLE KEYS */;
/*!40000 ALTER TABLE `project_ideas` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `bi_project_ideas_type` BEFORE INSERT ON `project_ideas` FOR EACH ROW BEGIN
  DECLARE v_type VARCHAR(32);
  SELECT content_type INTO v_type FROM content_items WHERE content_id = NEW.content_id;
  IF v_type IS NULL OR v_type <> 'project_idea' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'project_ideas.content_id must reference project_idea content.';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `project_media`
--

DROP TABLE IF EXISTS `project_media`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `project_media` (
  `project_media_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `project_id` bigint unsigned NOT NULL,
  `attachment_id` bigint unsigned NOT NULL,
  `caption` varchar(300) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `sort_order` smallint unsigned NOT NULL DEFAULT '0',
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`project_media_id`),
  UNIQUE KEY `uq_project_media_attachment` (`attachment_id`),
  KEY `ix_project_media_order` (`project_id`,`sort_order`),
  CONSTRAINT `fk_project_media_attachment` FOREIGN KEY (`attachment_id`) REFERENCES `content_attachments` (`attachment_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_project_media_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`content_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `project_media`
--

LOCK TABLES `project_media` WRITE;
/*!40000 ALTER TABLE `project_media` DISABLE KEYS */;
/*!40000 ALTER TABLE `project_media` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `bi_project_media_validate_attachment` BEFORE INSERT ON `project_media` FOR EACH ROW BEGIN
  DECLARE v_content_id BIGINT UNSIGNED DEFAULT NULL;
  SELECT content_id INTO v_content_id FROM content_attachments WHERE attachment_id = NEW.attachment_id;
  IF v_content_id IS NULL OR v_content_id <> NEW.project_id THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Project media attachment must belong to the same project content item.';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `project_ratings`
--

DROP TABLE IF EXISTS `project_ratings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `project_ratings` (
  `rating_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `project_id` bigint unsigned NOT NULL,
  `rater_id` bigint unsigned NOT NULL,
  `score` tinyint unsigned NOT NULL,
  `feedback` varchar(2000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `rating_status` varchar(16) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  `active_project_id` bigint unsigned GENERATED ALWAYS AS ((case when (`rating_status` = _utf8mb4'active') then `project_id` else NULL end)) VIRTUAL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`rating_id`),
  UNIQUE KEY `uq_project_ratings_one_active` (`active_project_id`,`rater_id`),
  KEY `ix_project_ratings_project_status` (`project_id`,`rating_status`),
  KEY `fk_project_ratings_user` (`rater_id`),
  CONSTRAINT `fk_project_ratings_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`content_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_project_ratings_user` FOREIGN KEY (`rater_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_project_rating_score` CHECK ((`score` between 1 and 5)),
  CONSTRAINT `chk_project_rating_status` CHECK ((`rating_status` in (_utf8mb4'active',_utf8mb4'hidden',_utf8mb4'withdrawn')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `project_ratings`
--

LOCK TABLES `project_ratings` WRITE;
/*!40000 ALTER TABLE `project_ratings` DISABLE KEYS */;
/*!40000 ALTER TABLE `project_ratings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `project_technologies`
--

DROP TABLE IF EXISTS `project_technologies`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `project_technologies` (
  `project_id` bigint unsigned NOT NULL,
  `technology_id` bigint unsigned NOT NULL,
  `proficiency_note` varchar(300) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`project_id`,`technology_id`),
  KEY `ix_project_technologies_technology` (`technology_id`,`project_id`),
  CONSTRAINT `fk_project_technologies_project` FOREIGN KEY (`project_id`) REFERENCES `projects` (`content_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_project_technologies_technology` FOREIGN KEY (`technology_id`) REFERENCES `technologies` (`technology_id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `project_technologies`
--

LOCK TABLES `project_technologies` WRITE;
/*!40000 ALTER TABLE `project_technologies` DISABLE KEYS */;
/*!40000 ALTER TABLE `project_technologies` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `projects`
--

DROP TABLE IF EXISTS `projects`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `projects` (
  `content_id` bigint unsigned NOT NULL,
  `project_title` varchar(300) COLLATE utf8mb4_unicode_ci NOT NULL,
  `short_description` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `full_description` mediumtext COLLATE utf8mb4_unicode_ci,
  `source_code_url` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `demonstration_url` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `collaboration_open` tinyint(1) NOT NULL DEFAULT '0',
  `seeking_testers` tinyint(1) NOT NULL DEFAULT '0',
  `project_status` varchar(24) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'showcase',
  `completed_at` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`content_id`),
  KEY `ix_projects_collaboration` (`collaboration_open`,`seeking_testers`,`project_status`),
  FULLTEXT KEY `ft_projects_title_desc` (`project_title`,`short_description`,`full_description`),
  CONSTRAINT `fk_projects_content` FOREIGN KEY (`content_id`) REFERENCES `content_items` (`content_id`) ON DELETE CASCADE,
  CONSTRAINT `chk_project_status` CHECK ((`project_status` in (_utf8mb4'showcase',_utf8mb4'prototype',_utf8mb4'in_progress',_utf8mb4'completed',_utf8mb4'archived')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `projects`
--

LOCK TABLES `projects` WRITE;
/*!40000 ALTER TABLE `projects` DISABLE KEYS */;
/*!40000 ALTER TABLE `projects` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `bi_projects_type` BEFORE INSERT ON `projects` FOR EACH ROW BEGIN
  DECLARE v_type VARCHAR(32);
  SELECT content_type INTO v_type FROM content_items WHERE content_id = NEW.content_id;
  IF v_type IS NULL OR v_type <> 'project' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'projects.content_id must reference project content.';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `question_categories`
--

DROP TABLE IF EXISTS `question_categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `question_categories` (
  `question_category_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `category_key` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL,
  `category_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`question_category_id`),
  UNIQUE KEY `uq_question_categories_key` (`category_key`),
  UNIQUE KEY `uq_question_categories_name` (`category_name`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `question_categories`
--

LOCK TABLES `question_categories` WRITE;
/*!40000 ALTER TABLE `question_categories` DISABLE KEYS */;
INSERT INTO `question_categories` VALUES (1,'course_unit','Course Units','Questions related to specific course units.',1),(2,'programming','Programming Languages','Programming language and coding questions.',1),(3,'software_development','Software Development','Software engineering and development questions.',1),(4,'general_technology','General Technology','General computing and technology questions.',1);
/*!40000 ALTER TABLE `question_categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `questions`
--

DROP TABLE IF EXISTS `questions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `questions` (
  `content_id` bigint unsigned NOT NULL,
  `question_category_id` bigint unsigned NOT NULL,
  `course_unit_id` bigint unsigned DEFAULT NULL,
  `question_title` varchar(300) COLLATE utf8mb4_unicode_ci NOT NULL,
  `question_body` mediumtext COLLATE utf8mb4_unicode_ci NOT NULL,
  `accepted_answer_id` bigint unsigned DEFAULT NULL,
  PRIMARY KEY (`content_id`),
  KEY `ix_questions_category` (`question_category_id`,`content_id`),
  KEY `ix_questions_course` (`course_unit_id`,`content_id`),
  KEY `fk_questions_accepted_answer` (`accepted_answer_id`),
  FULLTEXT KEY `ft_questions` (`question_title`,`question_body`),
  CONSTRAINT `fk_questions_accepted_answer` FOREIGN KEY (`accepted_answer_id`) REFERENCES `answers` (`content_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_questions_category` FOREIGN KEY (`question_category_id`) REFERENCES `question_categories` (`question_category_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_questions_content` FOREIGN KEY (`content_id`) REFERENCES `content_items` (`content_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_questions_course` FOREIGN KEY (`course_unit_id`) REFERENCES `course_units` (`course_unit_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `questions`
--

LOCK TABLES `questions` WRITE;
/*!40000 ALTER TABLE `questions` DISABLE KEYS */;
/*!40000 ALTER TABLE `questions` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `bi_questions_type` BEFORE INSERT ON `questions` FOR EACH ROW BEGIN
  DECLARE v_type VARCHAR(32);
  SELECT content_type INTO v_type FROM content_items WHERE content_id = NEW.content_id;
  IF v_type IS NULL OR v_type <> 'question' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'questions.content_id must reference question content.';
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `resource_categories`
--

DROP TABLE IF EXISTS `resource_categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `resource_categories` (
  `category_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `category_key` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL,
  `category_name` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `sort_order` smallint NOT NULL DEFAULT '0',
  PRIMARY KEY (`category_id`),
  UNIQUE KEY `uq_resource_categories_key` (`category_key`),
  UNIQUE KEY `uq_resource_categories_name` (`category_name`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `resource_categories`
--

LOCK TABLES `resource_categories` WRITE;
/*!40000 ALTER TABLE `resource_categories` DISABLE KEYS */;
INSERT INTO `resource_categories` VALUES (1,'lecture_note','Lecture Notes','Lecture notes and academic learning material.',1,10),(2,'past_paper','Past Examination Papers','Past examination papers and revision material.',1,20),(3,'journal','Journals','Academic journals and scholarly references.',1,30),(4,'tutorial','Tutorials','Tutorials and guided learning resources.',1,40),(5,'practical','Practical Exercises','Laboratory, practical and assignment material.',1,50),(6,'video_tutorial','Video Tutorials','Video tutorials or externally hosted learning videos.',1,60),(7,'reference','References','Other approved reference material.',1,70),(8,'other','Other','Other approved academic resources.',1,90);
/*!40000 ALTER TABLE `resource_categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `role_permissions`
--

DROP TABLE IF EXISTS `role_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `role_permissions` (
  `role_id` bigint unsigned NOT NULL,
  `permission_id` bigint unsigned NOT NULL,
  `granted_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`role_id`,`permission_id`),
  KEY `fk_role_permissions_permission` (`permission_id`),
  CONSTRAINT `fk_role_permissions_permission` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`permission_id`) ON DELETE CASCADE,
  CONSTRAINT `fk_role_permissions_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`role_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `role_permissions`
--

LOCK TABLES `role_permissions` WRITE;
/*!40000 ALTER TABLE `role_permissions` DISABLE KEYS */;
INSERT INTO `role_permissions` VALUES (1,1,'2026-11-26 16:14:33.224450'),(1,2,'2026-11-26 16:14:33.224450'),(1,3,'2026-11-26 16:14:33.224450'),(1,4,'2026-11-26 16:14:33.224450'),(1,5,'2026-11-26 16:14:33.224450'),(1,6,'2026-11-26 16:14:33.224450'),(1,7,'2026-11-26 16:14:33.224450'),(1,8,'2026-11-26 16:14:33.224450'),(1,9,'2026-11-26 16:14:33.224450'),(1,10,'2026-11-26 16:14:33.224450'),(1,11,'2026-11-26 16:14:33.224450'),(1,12,'2026-11-26 16:14:33.224450'),(1,13,'2026-11-26 16:14:33.224450'),(1,14,'2026-11-26 16:14:33.224450'),(1,15,'2026-11-26 16:14:33.224450'),(1,16,'2026-11-26 16:14:33.224450'),(1,17,'2026-11-26 16:14:33.224450'),(1,18,'2026-11-26 16:14:33.224450'),(1,19,'2026-11-26 16:14:33.224450'),(1,20,'2026-11-26 16:14:33.224450'),(1,21,'2026-11-26 16:14:33.224450'),(1,22,'2026-11-26 16:14:33.224450'),(1,23,'2026-11-26 16:14:33.224450'),(1,24,'2026-11-26 16:14:33.224450'),(1,25,'2026-11-26 16:14:33.224450'),(1,26,'2026-11-26 16:14:33.224450'),(1,27,'2026-11-26 16:14:33.224450'),(1,28,'2026-11-26 16:14:33.224450'),(1,29,'2026-11-26 16:14:33.224450'),(1,30,'2026-11-26 16:14:33.224450'),(1,31,'2026-11-26 16:14:33.224450'),(2,1,'2026-11-26 16:14:33.369277'),(2,2,'2026-11-26 16:14:33.369277'),(2,4,'2026-11-26 16:14:33.369277'),(2,5,'2026-11-26 16:14:33.369277'),(2,6,'2026-11-26 16:14:33.369277'),(2,7,'2026-11-26 16:14:33.369277'),(2,8,'2026-11-26 16:14:33.369277'),(2,9,'2026-11-26 16:14:33.369277'),(2,10,'2026-11-26 16:14:33.369277'),(2,11,'2026-11-26 16:14:33.369277'),(2,12,'2026-11-26 16:14:33.369277'),(2,13,'2026-11-26 16:14:33.369277'),(2,14,'2026-11-26 16:14:33.369277'),(2,15,'2026-11-26 16:14:33.369277'),(2,16,'2026-11-26 16:14:33.369277'),(2,17,'2026-11-26 16:14:33.369277'),(2,18,'2026-11-26 16:14:33.369277'),(2,19,'2026-11-26 16:14:33.369277'),(2,20,'2026-11-26 16:14:33.369277'),(2,21,'2026-11-26 16:14:33.369277'),(2,22,'2026-11-26 16:14:33.369277'),(2,23,'2026-11-26 16:14:33.369277'),(2,24,'2026-11-26 16:14:33.369277'),(2,25,'2026-11-26 16:14:33.369277'),(2,26,'2026-11-26 16:14:33.369277'),(2,27,'2026-11-26 16:14:33.369277'),(2,28,'2026-11-26 16:14:33.369277'),(2,29,'2026-11-26 16:14:33.369277'),(2,30,'2026-11-26 16:14:33.369277'),(2,31,'2026-11-26 16:14:33.369277'),(3,27,'2026-11-26 16:14:33.467409'),(3,28,'2026-11-26 16:14:33.467409'),(4,4,'2026-11-26 16:14:33.592484'),(4,5,'2026-11-26 16:14:33.592484'),(4,7,'2026-11-26 16:14:33.592484'),(5,17,'2026-11-26 16:14:33.766113'),(6,4,'2026-11-26 16:14:33.865784'),(6,7,'2026-11-26 16:14:33.865784'),(6,9,'2026-11-26 16:14:33.865784'),(6,10,'2026-11-26 16:14:33.865784'),(6,11,'2026-11-26 16:14:33.865784'),(6,12,'2026-11-26 16:14:33.865784'),(6,14,'2026-11-26 16:14:33.865784'),(6,19,'2026-11-26 16:14:33.865784'),(6,20,'2026-11-26 16:14:33.865784'),(6,22,'2026-11-26 16:14:33.865784'),(6,23,'2026-11-26 16:14:33.865784');
/*!40000 ALTER TABLE `role_permissions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `roles`
--

DROP TABLE IF EXISTS `roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `roles` (
  `role_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `role_key` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_system_role` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`role_id`),
  UNIQUE KEY `uq_roles_key` (`role_key`),
  UNIQUE KEY `uq_roles_name` (`role_name`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `roles`
--

LOCK TABLES `roles` WRITE;
/*!40000 ALTER TABLE `roles` DISABLE KEYS */;
INSERT INTO `roles` VALUES (1,'super_admin','Super Administrator','Highest platform authority; tightly restricted and audited.',1,'2026-11-26 16:14:32.892227'),(2,'admin','Administrator','Manage users, settings, events, membership reconciliation and platform operations.',1,'2026-11-26 16:14:32.892227'),(3,'moderator','Moderator','Review reports, moderate content and handle appeals.',1,'2026-11-26 16:14:32.892227'),(4,'trusted_contributor','Trusted Contributor','Publish eligible academic resources without prior moderation.',1,'2026-11-26 16:14:32.892227'),(5,'group_leader','Group Leader','Manage assigned coding groups and decide join requests.',1,'2026-11-26 16:14:32.892227'),(6,'student','Registered Student','Verified eligible student with standard authenticated access.',1,'2026-11-26 16:14:32.892227');
/*!40000 ALTER TABLE `roles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `schema_versions`
--

DROP TABLE IF EXISTS `schema_versions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `schema_versions` (
  `version_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `version_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `checksum_sha256` char(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `installed_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `installed_by` varchar(128) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'deployment',
  PRIMARY KEY (`version_id`),
  UNIQUE KEY `uq_schema_versions_name` (`version_name`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `schema_versions`
--

LOCK TABLES `schema_versions` WRITE;
/*!40000 ALTER TABLE `schema_versions` DISABLE KEYS */;
INSERT INTO `schema_versions` VALUES (1,'1.0.0-kui-platform-mysql84',NULL,'2026-11-26 16:14:34.607898','deployment');
/*!40000 ALTER TABLE `schema_versions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `security_events`
--

DROP TABLE IF EXISTS `security_events`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `security_events` (
  `security_event_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned DEFAULT NULL,
  `event_type` varchar(60) COLLATE utf8mb4_unicode_ci NOT NULL,
  `outcome` varchar(20) COLLATE utf8mb4_unicode_ci NOT NULL,
  `ip_address` varbinary(16) DEFAULT NULL,
  `user_agent_hash` char(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `metadata` json DEFAULT NULL,
  `occurred_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`security_event_id`),
  KEY `ix_security_events_user` (`user_id`,`occurred_at`),
  KEY `ix_security_events_type` (`event_type`,`outcome`,`occurred_at`),
  CONSTRAINT `fk_security_events_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `chk_security_event_outcome` CHECK ((`outcome` in (_utf8mb4'success',_utf8mb4'failure',_utf8mb4'blocked',_utf8mb4'challenged')))
) ENGINE=InnoDB AUTO_INCREMENT=98 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `security_events`
--

LOCK TABLES `security_events` WRITE;
/*!40000 ALTER TABLE `security_events` DISABLE KEYS */;
INSERT INTO `security_events` VALUES (1,NULL,'login','failure',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-11-26 17:38:48.000000'),(2,NULL,'login','failure',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-11-26 17:38:58.000000'),(3,NULL,'login','failure',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-11-26 17:39:03.000000'),(4,1,'registration.created','success',NULL,NULL,'{\"domain\": \"student.kibu.ac.ke\", \"manual_approval_required\": 0}','2026-11-27 10:31:58.838475'),(5,2,'registration.created','success',NULL,NULL,'{\"domain\": \"student.kibu.ac.ke\", \"manual_approval_required\": 0}','2026-11-27 10:33:15.705800'),(6,1,'email_verification','success',NULL,NULL,NULL,'2026-11-27 10:34:16.622264'),(7,2,'email_verification','success',NULL,NULL,NULL,'2026-11-27 10:34:56.536686'),(8,1,'login','failure',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-11-27 07:35:25.000000'),(9,1,'login','success',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-11-27 07:35:31.000000'),(10,1,'login','success',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-11-27 07:54:19.000000'),(11,1,'login','success',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-02 09:19:02.000000'),(12,1,'login','success',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-04 07:06:42.000000'),(13,3,'registration.created','success',NULL,NULL,'{\"domain\": \"student.kibu.ac.ke\", \"manual_approval_required\": 0}','2026-12-04 11:22:04.284716'),(14,4,'registration.created','success',NULL,NULL,'{\"domain\": \"student.kibu.ac.ke\", \"manual_approval_required\": 0}','2026-12-04 12:03:38.089433'),(15,4,'login','failure',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-04 10:03:56.000000'),(16,4,'login','failure',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-04 10:04:59.000000'),(17,4,'login','failure',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-04 10:06:27.000000'),(18,4,'login','failure',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-04 10:12:22.000000'),(19,4,'login','failure',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-04 10:13:26.000000'),(20,4,'login','failure',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-04 10:14:00.000000'),(21,4,'login','failure',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-04 10:14:28.000000'),(22,4,'login','failure',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-04 10:15:36.000000'),(23,4,'login','failure',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-04 10:15:51.000000'),(24,4,'login','failure',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-04 10:21:47.000000'),(25,4,'login','blocked',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-04 10:22:03.000000'),(26,4,'login','blocked',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-04 10:34:51.000000'),(27,NULL,'login','failure',_binary '\0\0','1ccfb9908f431464f96ae60ba2c45a45783d15ccba913a1d21b66184b714f9ef',NULL,'2026-12-04 11:26:40.000000'),(28,4,'login','blocked',_binary '\0\0','1ccfb9908f431464f96ae60ba2c45a45783d15ccba913a1d21b66184b714f9ef',NULL,'2026-12-04 11:27:00.000000'),(29,4,'login','failure',_binary '\0\0','1ccfb9908f431464f96ae60ba2c45a45783d15ccba913a1d21b66184b714f9ef',NULL,'2026-12-04 11:27:11.000000'),(30,NULL,'login','failure',_binary '\0\0','1ccfb9908f431464f96ae60ba2c45a45783d15ccba913a1d21b66184b714f9ef',NULL,'2026-12-04 11:27:16.000000'),(31,NULL,'login','failure',_binary '\0\0','1ccfb9908f431464f96ae60ba2c45a45783d15ccba913a1d21b66184b714f9ef',NULL,'2026-12-04 11:33:34.000000'),(32,5,'registration.created','success',NULL,NULL,'{\"domain\": \"student.kibu.ac.ke\", \"manual_approval_required\": 0}','2026-12-04 20:28:23.244820'),(33,5,'login','blocked',_binary '\0\0','e6af617080eae9a744ce54fc63388936eb9be3159cce603761444e39ae0895a3',NULL,'2026-12-04 17:29:32.000000'),(34,6,'registration.created','success',NULL,NULL,'{\"domain\": \"student.kibu.ac.ke\", \"manual_approval_required\": 0}','2026-12-04 20:40:45.506036'),(35,6,'login','blocked',_binary '\0\0','e6af617080eae9a744ce54fc63388936eb9be3159cce603761444e39ae0895a3',NULL,'2026-12-04 17:41:40.000000'),(36,4,'email_verification','success',NULL,NULL,NULL,'2026-12-04 22:02:27.944889'),(37,NULL,'login','failure',_binary '\0\0','1ccfb9908f431464f96ae60ba2c45a45783d15ccba913a1d21b66184b714f9ef',NULL,'2026-12-04 19:11:19.000000'),(38,NULL,'login','failure',_binary '\0\0','1ccfb9908f431464f96ae60ba2c45a45783d15ccba913a1d21b66184b714f9ef',NULL,'2026-12-04 19:13:45.000000'),(39,NULL,'login','failure',_binary '\0\0','1ccfb9908f431464f96ae60ba2c45a45783d15ccba913a1d21b66184b714f9ef',NULL,'2026-12-04 19:13:53.000000'),(40,NULL,'login','failure',_binary '\0\0','1ccfb9908f431464f96ae60ba2c45a45783d15ccba913a1d21b66184b714f9ef',NULL,'2026-12-04 19:14:12.000000'),(41,NULL,'login','failure',_binary '\0\0','1ccfb9908f431464f96ae60ba2c45a45783d15ccba913a1d21b66184b714f9ef',NULL,'2026-12-04 19:14:17.000000'),(42,4,'password_reset','success',NULL,NULL,NULL,'2026-12-04 22:15:38.443467'),(43,NULL,'login','failure',_binary '\0\0','1ccfb9908f431464f96ae60ba2c45a45783d15ccba913a1d21b66184b714f9ef',NULL,'2026-12-04 19:15:57.000000'),(44,4,'login','failure',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-04 19:18:54.000000'),(45,4,'login','success',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-04 19:19:04.000000'),(46,4,'login','success',_binary '\0\0','1ccfb9908f431464f96ae60ba2c45a45783d15ccba913a1d21b66184b714f9ef',NULL,'2026-12-04 19:19:29.000000'),(47,4,'login','success',_binary '\0\0','1ccfb9908f431464f96ae60ba2c45a45783d15ccba913a1d21b66184b714f9ef',NULL,'2026-12-04 19:21:27.000000'),(48,4,'login','success',_binary '\0\0','1ccfb9908f431464f96ae60ba2c45a45783d15ccba913a1d21b66184b714f9ef',NULL,'2026-12-04 19:25:51.000000'),(49,NULL,'login','failure',_binary '\0\0','1ccfb9908f431464f96ae60ba2c45a45783d15ccba913a1d21b66184b714f9ef',NULL,'2026-12-05 07:35:27.000000'),(50,4,'login','success',_binary '\0\0','1ccfb9908f431464f96ae60ba2c45a45783d15ccba913a1d21b66184b714f9ef',NULL,'2026-12-05 07:35:49.000000'),(51,4,'password_reset','success',NULL,NULL,NULL,'2026-12-05 10:39:53.993915'),(52,8,'registration.created','success',NULL,NULL,'{\"domain\": \"student.kibu.ac.ke\", \"manual_approval_required\": 0}','2026-12-05 10:45:36.001153'),(53,NULL,'login','failure',_binary '\0\0','424a3f2b1e9815c9f4bd85a3c0f8e554013114b234b78d0f4e661c1539369cd3',NULL,'2026-12-05 09:11:15.000000'),(54,NULL,'login','failure',_binary '\0\0','424a3f2b1e9815c9f4bd85a3c0f8e554013114b234b78d0f4e661c1539369cd3',NULL,'2026-12-05 09:15:44.000000'),(55,4,'login','success',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-05 18:37:36.000000'),(56,4,'login','success',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-05 18:38:20.000000'),(57,4,'login','success',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-05 18:40:56.000000'),(58,4,'login','failure',_binary '\0\0','41e22f2fd17c97af33d3954b0148e28f1d89e9a2464fd70d160767864791f8e1',NULL,'2026-12-05 19:11:34.000000'),(59,4,'login','success',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-05 19:12:00.000000'),(60,4,'login','failure',_binary '\0\0','e6af617080eae9a744ce54fc63388936eb9be3159cce603761444e39ae0895a3',NULL,'2026-12-05 19:25:59.000000'),(61,NULL,'login','failure',_binary '\0\0','e6af617080eae9a744ce54fc63388936eb9be3159cce603761444e39ae0895a3',NULL,'2026-12-05 20:41:11.000000'),(62,NULL,'login','failure',_binary '\0\0','41e22f2fd17c97af33d3954b0148e28f1d89e9a2464fd70d160767864791f8e1',NULL,'2026-12-05 20:41:34.000000'),(63,NULL,'login','failure',_binary '\0\0','41e22f2fd17c97af33d3954b0148e28f1d89e9a2464fd70d160767864791f8e1',NULL,'2026-12-05 20:41:43.000000'),(64,4,'login','success',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-05 20:44:44.000000'),(65,3,'login','failure',_binary '\0\0','e6af617080eae9a744ce54fc63388936eb9be3159cce603761444e39ae0895a3',NULL,'2026-12-05 20:48:27.000000'),(66,3,'login','failure',_binary '\0\0','e6af617080eae9a744ce54fc63388936eb9be3159cce603761444e39ae0895a3',NULL,'2026-12-05 20:50:30.000000'),(67,3,'login','failure',_binary '\0\0','e6af617080eae9a744ce54fc63388936eb9be3159cce603761444e39ae0895a3',NULL,'2026-12-05 20:50:37.000000'),(68,3,'login','failure',_binary '\0\0','e6af617080eae9a744ce54fc63388936eb9be3159cce603761444e39ae0895a3',NULL,'2026-12-05 20:51:24.000000'),(69,3,'login','failure',_binary '\0\0','41e22f2fd17c97af33d3954b0148e28f1d89e9a2464fd70d160767864791f8e1',NULL,'2026-12-05 20:52:05.000000'),(70,3,'login','failure',_binary '\0\0','41e22f2fd17c97af33d3954b0148e28f1d89e9a2464fd70d160767864791f8e1',NULL,'2026-12-05 20:52:11.000000'),(71,4,'login','success',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-05 20:53:43.000000'),(72,3,'login','failure',_binary '\0\0','41e22f2fd17c97af33d3954b0148e28f1d89e9a2464fd70d160767864791f8e1',NULL,'2026-12-05 20:53:58.000000'),(73,3,'login','failure',_binary '\0\0','41e22f2fd17c97af33d3954b0148e28f1d89e9a2464fd70d160767864791f8e1',NULL,'2026-12-05 20:54:03.000000'),(74,3,'login','failure',_binary '\0\0','e6af617080eae9a744ce54fc63388936eb9be3159cce603761444e39ae0895a3',NULL,'2026-12-05 20:54:50.000000'),(75,3,'login','failure',_binary '\0\0','e6af617080eae9a744ce54fc63388936eb9be3159cce603761444e39ae0895a3',NULL,'2026-12-05 20:54:52.000000'),(76,4,'login','failure',_binary '\0\0','e6af617080eae9a744ce54fc63388936eb9be3159cce603761444e39ae0895a3',NULL,'2026-12-05 20:55:27.000000'),(77,4,'login','failure',_binary '\0\0','e6af617080eae9a744ce54fc63388936eb9be3159cce603761444e39ae0895a3',NULL,'2026-12-05 20:55:37.000000'),(78,3,'login','failure',_binary '\0\0','e6af617080eae9a744ce54fc63388936eb9be3159cce603761444e39ae0895a3',NULL,'2026-12-05 20:57:49.000000'),(79,3,'login','failure',_binary '\0\0','e6af617080eae9a744ce54fc63388936eb9be3159cce603761444e39ae0895a3',NULL,'2026-12-05 20:57:58.000000'),(80,4,'login','failure',_binary '\0\0','e6af617080eae9a744ce54fc63388936eb9be3159cce603761444e39ae0895a3',NULL,'2026-12-05 20:58:09.000000'),(81,4,'login','success',_binary '\0\0','e6af617080eae9a744ce54fc63388936eb9be3159cce603761444e39ae0895a3',NULL,'2026-12-05 20:58:19.000000'),(82,4,'login','success',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-06 13:49:40.000000'),(83,NULL,'login','failure',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-06 13:50:47.000000'),(84,6,'login','failure',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-06 13:50:51.000000'),(85,1,'login','success',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-06 13:50:59.000000'),(86,4,'login','success',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-06 14:04:45.000000'),(87,13,'email_verification','success',NULL,NULL,NULL,'2026-12-06 20:40:24.942777'),(88,13,'trusted_contributor_approved','success',NULL,NULL,'{\"approved_by\": 4, \"assigned_role\": \"trusted_contributor\"}','2026-12-06 18:18:31.000000'),(89,1,'login','success',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-06 18:22:36.000000'),(90,13,'login','success',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-06 18:22:52.000000'),(91,13,'login','success',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-06 18:23:41.000000'),(92,NULL,'login','failure',_binary '\0\0','e6af617080eae9a744ce54fc63388936eb9be3159cce603761444e39ae0895a3',NULL,'2026-12-06 20:18:59.000000'),(93,NULL,'login','failure',_binary '\0\0','e6af617080eae9a744ce54fc63388936eb9be3159cce603761444e39ae0895a3',NULL,'2026-12-06 20:19:15.000000'),(94,13,'login','success',_binary '\0\0','e6af617080eae9a744ce54fc63388936eb9be3159cce603761444e39ae0895a3',NULL,'2026-12-06 20:19:27.000000'),(95,4,'login','failure',_binary '\0\0','e6af617080eae9a744ce54fc63388936eb9be3159cce603761444e39ae0895a3',NULL,'2026-12-06 20:20:42.000000'),(96,4,'login','success',_binary '\0\0','e6af617080eae9a744ce54fc63388936eb9be3159cce603761444e39ae0895a3',NULL,'2026-12-06 20:20:52.000000'),(97,4,'login','success',_binary '\0\0','0aa65b31b9f456b1f0dd8956153346bb26cba7165a5a1cbf3bebaa7dc13f839c',NULL,'2026-12-06 21:11:32.000000');
/*!40000 ALTER TABLE `security_events` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `site_settings`
--

DROP TABLE IF EXISTS `site_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `site_settings` (
  `setting_key` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `setting_value` json NOT NULL,
  `description` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_public` tinyint(1) NOT NULL DEFAULT '0',
  `updated_by` bigint unsigned DEFAULT NULL,
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`setting_key`),
  KEY `fk_site_settings_updated_by` (`updated_by`),
  CONSTRAINT `fk_site_settings_updated_by` FOREIGN KEY (`updated_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `site_settings`
--

LOCK TABLES `site_settings` WRITE;
/*!40000 ALTER TABLE `site_settings` DISABLE KEYS */;
INSERT INTO `site_settings` VALUES ('default_timezone','\"Africa/Nairobi\"','Default display timezone; timestamps are stored in UTC.',0,NULL,'2026-11-26 16:14:34.165099'),('platform_name','\"KUI Club\"','Public platform name.',1,NULL,'2026-11-26 16:14:34.165099'),('registration_policy','{\"department_scope\": \"Computing and Informatics\", \"email_domain_configured\": false, \"university_email_required\": true}','Registration policy. Configure approved university email domains before opening registration.',0,NULL,'2026-11-26 16:14:34.165099');
/*!40000 ALTER TABLE `site_settings` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `ai_site_settings_audit` AFTER INSERT ON `site_settings` FOR EACH ROW BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'config.site_setting_created', 'site_settings', NEW.setting_key,
          JSON_OBJECT('setting_value', NEW.setting_value, 'is_public', NEW.is_public), @kui_request_id, @kui_client_ip);
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `au_site_settings_audit` AFTER UPDATE ON `site_settings` FOR EACH ROW BEGIN
  IF NOT (OLD.setting_value <=> NEW.setting_value) OR OLD.is_public <> NEW.is_public THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'config.site_setting_changed', 'site_settings', NEW.setting_key,
            JSON_OBJECT('setting_value', OLD.setting_value, 'is_public', OLD.is_public),
            JSON_OBJECT('setting_value', NEW.setting_value, 'is_public', NEW.is_public),
            @kui_request_id, @kui_client_ip);
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `skills`
--

DROP TABLE IF EXISTS `skills`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `skills` (
  `skill_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `skill_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `skill_slug` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `skill_category` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`skill_id`),
  UNIQUE KEY `uq_skills_name` (`skill_name`),
  UNIQUE KEY `uq_skills_slug` (`skill_slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `skills`
--

LOCK TABLES `skills` WRITE;
/*!40000 ALTER TABLE `skills` DISABLE KEYS */;
/*!40000 ALTER TABLE `skills` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `tags`
--

DROP TABLE IF EXISTS `tags`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `tags` (
  `tag_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `tag_name` varchar(80) COLLATE utf8mb4_unicode_ci NOT NULL,
  `tag_slug` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`tag_id`),
  UNIQUE KEY `uq_tags_name` (`tag_name`),
  UNIQUE KEY `uq_tags_slug` (`tag_slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `tags`
--

LOCK TABLES `tags` WRITE;
/*!40000 ALTER TABLE `tags` DISABLE KEYS */;
/*!40000 ALTER TABLE `tags` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `technologies`
--

DROP TABLE IF EXISTS `technologies`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `technologies` (
  `technology_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `technology_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `technology_slug` varchar(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  `technology_category` varchar(60) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`technology_id`),
  UNIQUE KEY `uq_technologies_name` (`technology_name`),
  UNIQUE KEY `uq_technologies_slug` (`technology_slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `technologies`
--

LOCK TABLES `technologies` WRITE;
/*!40000 ALTER TABLE `technologies` DISABLE KEYS */;
/*!40000 ALTER TABLE `technologies` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_permission_overrides`
--

DROP TABLE IF EXISTS `user_permission_overrides`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_permission_overrides` (
  `override_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `permission_id` bigint unsigned NOT NULL,
  `effect` varchar(8) COLLATE utf8mb4_unicode_ci NOT NULL,
  `reason` varchar(500) COLLATE utf8mb4_unicode_ci NOT NULL,
  `granted_by` bigint unsigned NOT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `expires_at` datetime(6) DEFAULT NULL,
  `revoked_at` datetime(6) DEFAULT NULL,
  PRIMARY KEY (`override_id`),
  KEY `ix_permission_overrides_user` (`user_id`,`permission_id`,`revoked_at`,`expires_at`),
  KEY `fk_permission_overrides_permission` (`permission_id`),
  KEY `fk_permission_overrides_granted_by` (`granted_by`),
  CONSTRAINT `fk_permission_overrides_granted_by` FOREIGN KEY (`granted_by`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_permission_overrides_permission` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`permission_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_permission_overrides_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_permission_override_effect` CHECK ((`effect` in (_utf8mb4'allow',_utf8mb4'deny'))),
  CONSTRAINT `chk_permission_override_expiry` CHECK (((`expires_at` is null) or (`expires_at` > `created_at`)))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_permission_overrides`
--

LOCK TABLES `user_permission_overrides` WRITE;
/*!40000 ALTER TABLE `user_permission_overrides` DISABLE KEYS */;
/*!40000 ALTER TABLE `user_permission_overrides` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `ai_user_permission_overrides_audit` AFTER INSERT ON `user_permission_overrides` FOR EACH ROW BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'rbac.permission_override_created', 'user_permission_overrides', CAST(NEW.override_id AS CHAR),
          JSON_OBJECT('user_id', NEW.user_id, 'permission_id', NEW.permission_id, 'effect', NEW.effect,
                      'reason', NEW.reason, 'expires_at', NEW.expires_at), @kui_request_id, @kui_client_ip);
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `au_user_permission_overrides_audit` AFTER UPDATE ON `user_permission_overrides` FOR EACH ROW BEGIN
  IF OLD.effect <> NEW.effect OR OLD.reason <> NEW.reason OR NOT (OLD.expires_at <=> NEW.expires_at)
     OR NOT (OLD.revoked_at <=> NEW.revoked_at) THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'rbac.permission_override_changed', 'user_permission_overrides', CAST(NEW.override_id AS CHAR),
            JSON_OBJECT('effect', OLD.effect, 'reason', OLD.reason, 'expires_at', OLD.expires_at, 'revoked_at', OLD.revoked_at),
            JSON_OBJECT('effect', NEW.effect, 'reason', NEW.reason, 'expires_at', NEW.expires_at, 'revoked_at', NEW.revoked_at),
            @kui_request_id, @kui_client_ip);
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `user_preferences`
--

DROP TABLE IF EXISTS `user_preferences`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_preferences` (
  `user_id` bigint unsigned NOT NULL,
  `locale` varchar(16) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'en-KE',
  `timezone_name` varchar(64) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'Africa/Nairobi',
  `email_notifications_enabled` tinyint(1) NOT NULL DEFAULT '1',
  `in_app_notifications_enabled` tinyint(1) NOT NULL DEFAULT '1',
  `digest_frequency` varchar(16) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'immediate',
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`user_id`),
  CONSTRAINT `fk_user_preferences_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE,
  CONSTRAINT `chk_user_digest_frequency` CHECK ((`digest_frequency` in (_utf8mb4'immediate',_utf8mb4'daily',_utf8mb4'weekly',_utf8mb4'none')))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_preferences`
--

LOCK TABLES `user_preferences` WRITE;
/*!40000 ALTER TABLE `user_preferences` DISABLE KEYS */;
INSERT INTO `user_preferences` VALUES (1,'en-KE','Africa/Nairobi',1,1,'immediate','2026-11-27 10:31:57.682280'),(2,'en-KE','Africa/Nairobi',1,1,'immediate','2026-11-27 10:33:15.678635'),(3,'en-KE','Africa/Nairobi',1,1,'immediate','2026-12-04 11:22:03.483064'),(4,'en-KE','Africa/Nairobi',1,1,'immediate','2026-12-04 12:03:37.911033'),(5,'en-KE','Africa/Nairobi',1,1,'immediate','2026-12-04 20:28:23.044870'),(6,'en-KE','Africa/Nairobi',1,1,'immediate','2026-12-04 20:40:45.388140'),(8,'en-KE','Africa/Nairobi',1,1,'immediate','2026-12-05 10:45:35.930629'),(13,'en-KE','Africa/Nairobi',1,1,'immediate','2026-12-06 20:33:31.790841');
/*!40000 ALTER TABLE `user_preferences` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_profiles`
--

DROP TABLE IF EXISTS `user_profiles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_profiles` (
  `user_id` bigint unsigned NOT NULL,
  `bio` varchar(1000) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `avatar_storage_key` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `website_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `github_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `linkedin_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `portfolio_url` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `interests` json DEFAULT NULL,
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`user_id`),
  CONSTRAINT `fk_user_profiles_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_profiles`
--

LOCK TABLES `user_profiles` WRITE;
/*!40000 ALTER TABLE `user_profiles` DISABLE KEYS */;
INSERT INTO `user_profiles` VALUES (1,'Computer Science student interested in web development.',NULL,'https://example.com','https://github.com/example','https://linkedin.com/in/example',NULL,'[\"Web Development\", \"Artificial Intelligence\", \"Django\", \"Laravel\", \"API\"]','2026-12-06 17:05:34.000000'),(4,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'2026-12-05 21:06:53.000000');
/*!40000 ALTER TABLE `user_profiles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_roles`
--

DROP TABLE IF EXISTS `user_roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_roles` (
  `user_role_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `role_id` bigint unsigned NOT NULL,
  `assigned_by` bigint unsigned DEFAULT NULL,
  `assigned_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `expires_at` datetime(6) DEFAULT NULL,
  `revoked_by` bigint unsigned DEFAULT NULL,
  `revoked_at` datetime(6) DEFAULT NULL,
  `revoke_reason` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `active_assignment` tinyint GENERATED ALWAYS AS ((case when (`revoked_at` is null) then 1 else NULL end)) STORED,
  PRIMARY KEY (`user_role_id`),
  UNIQUE KEY `uq_user_roles_one_active` (`user_id`,`role_id`,`active_assignment`),
  KEY `ix_user_roles_user_active` (`user_id`,`revoked_at`,`expires_at`),
  KEY `ix_user_roles_role` (`role_id`,`revoked_at`),
  KEY `fk_user_roles_assigned_by` (`assigned_by`),
  KEY `fk_user_roles_revoked_by` (`revoked_by`),
  CONSTRAINT `fk_user_roles_assigned_by` FOREIGN KEY (`assigned_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_user_roles_revoked_by` FOREIGN KEY (`revoked_by`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_user_roles_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`role_id`) ON DELETE RESTRICT,
  CONSTRAINT `fk_user_roles_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_user_roles_dates` CHECK (((`expires_at` is null) or (`expires_at` > `assigned_at`))),
  CONSTRAINT `chk_user_roles_revocation` CHECK ((((`revoked_at` is null) and (`revoked_by` is null)) or (`revoked_at` is not null)))
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_roles`
--

LOCK TABLES `user_roles` WRITE;
/*!40000 ALTER TABLE `user_roles` DISABLE KEYS */;
INSERT INTO `user_roles` (`user_role_id`, `user_id`, `role_id`, `assigned_by`, `assigned_at`, `expires_at`, `revoked_by`, `revoked_at`, `revoke_reason`) VALUES (1,1,6,NULL,'2026-11-27 10:34:16.407346',NULL,NULL,NULL,NULL),(2,2,6,NULL,'2026-11-27 10:34:56.535104',NULL,NULL,NULL,NULL),(3,4,6,NULL,'2026-12-04 22:02:27.284943',NULL,NULL,NULL,NULL),(4,4,1,NULL,'2026-12-06 16:00:42.786864',NULL,NULL,NULL,NULL),(5,13,4,4,'2026-12-06 21:18:31.297533',NULL,NULL,NULL,NULL);
/*!40000 ALTER TABLE `user_roles` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `ai_user_roles_audit` AFTER INSERT ON `user_roles` FOR EACH ROW BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'rbac.role_assigned', 'user_roles', CAST(NEW.user_role_id AS CHAR),
          JSON_OBJECT('user_id', NEW.user_id, 'role_id', NEW.role_id, 'expires_at', NEW.expires_at),
          @kui_request_id, @kui_client_ip);
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `au_user_roles_audit` AFTER UPDATE ON `user_roles` FOR EACH ROW BEGIN
  IF OLD.revoked_at IS NULL AND NEW.revoked_at IS NOT NULL THEN
    INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, before_data, after_data, request_id, ip_address)
    VALUES (NULLIF(@kui_actor_user_id, 0), 'rbac.role_revoked', 'user_roles', CAST(NEW.user_role_id AS CHAR),
            JSON_OBJECT('user_id', OLD.user_id, 'role_id', OLD.role_id),
            JSON_OBJECT('user_id', NEW.user_id, 'role_id', NEW.role_id, 'reason', NEW.revoke_reason),
            @kui_request_id, @kui_client_ip);
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Table structure for table `user_sessions`
--

DROP TABLE IF EXISTS `user_sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_sessions` (
  `session_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `refresh_token_hash` char(64) COLLATE utf8mb4_unicode_ci NOT NULL,
  `device_label` varchar(160) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `user_agent_hash` char(64) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `ip_address` varbinary(16) DEFAULT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `last_seen_at` datetime(6) DEFAULT NULL,
  `expires_at` datetime(6) NOT NULL,
  `revoked_at` datetime(6) DEFAULT NULL,
  `revoke_reason` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  PRIMARY KEY (`session_id`),
  UNIQUE KEY `uq_user_sessions_refresh_hash` (`refresh_token_hash`),
  KEY `ix_user_sessions_user_active` (`user_id`,`revoked_at`,`expires_at`),
  CONSTRAINT `fk_user_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_sessions`
--

LOCK TABLES `user_sessions` WRITE;
/*!40000 ALTER TABLE `user_sessions` DISABLE KEYS */;
/*!40000 ALTER TABLE `user_sessions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_status_history`
--

DROP TABLE IF EXISTS `user_status_history`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_status_history` (
  `status_history_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `old_status` varchar(24) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `new_status` varchar(24) COLLATE utf8mb4_unicode_ci NOT NULL,
  `changed_by` bigint unsigned DEFAULT NULL,
  `reason` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `changed_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`status_history_id`),
  KEY `ix_user_status_history_user` (`user_id`,`changed_at`),
  KEY `fk_user_status_history_actor` (`changed_by`),
  CONSTRAINT `fk_user_status_history_actor` FOREIGN KEY (`changed_by`) REFERENCES `users` (`user_id`) ON DELETE SET NULL,
  CONSTRAINT `fk_user_status_history_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_status_history`
--

LOCK TABLES `user_status_history` WRITE;
/*!40000 ALTER TABLE `user_status_history` DISABLE KEYS */;
INSERT INTO `user_status_history` VALUES (1,1,'pending_verification','active',NULL,NULL,'2026-11-27 10:34:15.198770'),(2,2,'pending_verification','active',NULL,NULL,'2026-11-27 10:34:56.439522'),(3,4,'pending_verification','active',NULL,NULL,'2026-12-04 22:02:16.991409'),(4,13,'pending_verification','pending_approval',NULL,NULL,'2026-12-06 20:40:24.355111'),(5,13,'pending_approval','active',NULL,NULL,'2026-12-06 21:18:31.132789');
/*!40000 ALTER TABLE `user_status_history` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `user_id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `registration_no` varchar(40) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `email` varchar(254) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `first_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `last_name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `display_name` varchar(160) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `department_id` bigint unsigned DEFAULT NULL,
  `account_status` varchar(24) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending_verification',
  `manual_approval_required` tinyint(1) NOT NULL DEFAULT '0',
  `email_verified_at` datetime(6) DEFAULT NULL,
  `last_login_at` datetime(6) DEFAULT NULL,
  `suspended_at` datetime(6) DEFAULT NULL,
  `deactivated_at` datetime(6) DEFAULT NULL,
  `created_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  `updated_at` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `uq_users_email` (`email`),
  UNIQUE KEY `uq_users_registration_no` (`registration_no`),
  KEY `ix_users_department_status` (`department_id`,`account_status`),
  KEY `ix_users_status_created` (`account_status`,`created_at`),
  CONSTRAINT `fk_users_department` FOREIGN KEY (`department_id`) REFERENCES `departments` (`department_id`) ON DELETE RESTRICT,
  CONSTRAINT `chk_users_status` CHECK ((`account_status` in (_utf8mb4'pending_verification',_utf8mb4'pending_approval',_utf8mb4'active',_utf8mb4'suspended',_utf8mb4'deactivated',_utf8mb4'deleted'))),
  CONSTRAINT `chk_users_verified_active` CHECK (((`account_status` <> _utf8mb4'active') or (`email_verified_at` is not null)))
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'COM/0001/24','com000124@student.kibu.ac.ke','$2y$12$Yh.vJ01lsfG6/a2ZRcgXOO6hgkxN567KEqXYQXbL0xCuZFGmDIXGy','Tester1','tester',NULL,1,'active',0,'2026-11-27 07:34:15.198770','2026-12-06 18:22:35.000000',NULL,NULL,'2026-11-27 10:31:57.072836','2026-12-06 21:22:35.963585'),(2,'COM/0002/24','com000224@student.kibu.ac.ke','$2y$12$hNiA6RVMKBxCZVZIyx5U.O5Vu992XlOw2q4GEQZ.r96p1aTHnpUSC','Tester2','Tester2',NULL,1,'active',0,'2026-11-27 07:34:56.439522',NULL,NULL,NULL,'2026-11-27 10:33:15.624295','2026-11-27 10:34:56.439522'),(3,'COM/0003/24','com000324@student.kibu.ac.ke','$2y$12$P.ThpcVDlp9OIA4VijanCOfV593M9vd8IcNQu2zUIbmcaiCYlD4u2','Tester3','Tester3',NULL,1,'pending_verification',0,NULL,NULL,NULL,NULL,'2026-12-04 11:22:02.991316','2026-12-04 11:22:02.991316'),(4,'COM/0085/24','com008524@student.kibu.ac.ke','$2y$12$P0.14Z3IqnOd3/9iZCww/uiC4CrL/dHs6H9pVKBEhPs70R2AP9BP6','Tester3','Tester',NULL,1,'active',0,'2026-12-04 19:02:16.991409','2026-12-06 21:11:32.000000',NULL,NULL,'2026-12-04 12:03:37.850028','2026-12-07 00:11:32.833073'),(5,'COM/008/24','com00824@student.kibu.ac.ke','$2y$12$NDhda34ywTNBslLuJ87wx.AKEWHSCOY38NtvYn/rLU/6KMfqfBTki','testert','tester',NULL,1,'pending_verification',0,NULL,NULL,NULL,NULL,'2026-12-04 20:28:22.388144','2026-12-04 20:28:22.388144'),(6,'COM/004/24','com00424@student.kibu.ac.ke','$2y$12$9wAWbiYCelcZ9VJCp1g2GebfWDstAnJIBDjFoIAf87fa/v9WcKM9u','testert','tester',NULL,1,'pending_verification',0,NULL,NULL,NULL,NULL,'2026-12-04 20:40:45.168496','2026-12-04 20:40:45.168496'),(8,'COM/0016/24','com001624@student.kibu.ac.ke','$2y$12$dCUn4wRjejHIkGX14iYfue4FUrK0RcSO0jiRqRaa18anAHZ73qOLe','jed','jed',NULL,1,'pending_verification',0,NULL,NULL,NULL,NULL,'2026-12-05 10:45:35.619877','2026-12-05 10:45:35.619877'),(13,NULL,'barazagilbert4@gmail.com','$2y$12$nNa7yaAIYS/hWcyCoM5tjOzf.0mwqWuqUEdl45SdaD2NxwKs2cprO','Gilbert','Baraza','Jed',NULL,'active',1,'2026-12-06 17:40:24.355111','2026-12-06 20:19:27.000000',NULL,NULL,'2026-12-06 20:33:30.810954','2026-12-06 23:19:27.366581');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `bi_users_normalize` BEFORE INSERT ON `users` FOR EACH ROW BEGIN
  SET NEW.email = LOWER(TRIM(NEW.email));
  IF NEW.registration_no IS NOT NULL THEN
    SET NEW.registration_no = UPPER(TRIM(NEW.registration_no));
  END IF;
  IF NEW.display_name IS NOT NULL THEN
    SET NEW.display_name = TRIM(NEW.display_name);
  END IF;
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `ai_users_audit` AFTER INSERT ON `users` FOR EACH ROW BEGIN
  INSERT INTO audit_logs(actor_user_id, action_key, entity_type, entity_id, after_data, request_id, ip_address)
  VALUES (NULLIF(@kui_actor_user_id, 0), 'user.created', 'users', CAST(NEW.user_id AS CHAR),
          JSON_OBJECT('account_status', NEW.account_status, 'department_id', NEW.department_id),
          @kui_request_id, @kui_client_ip);
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `bu_users_normalize` BEFORE UPDATE ON `users` FOR EACH ROW BEGIN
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
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `au_users_audit` AFTER UPDATE ON `users` FOR EACH ROW BEGIN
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
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;
/*!50003 SET @saved_cs_client      = @@character_set_client */ ;
/*!50003 SET @saved_cs_results     = @@character_set_results */ ;
/*!50003 SET @saved_col_connection = @@collation_connection */ ;
/*!50003 SET character_set_client  = utf8mb4 */ ;
/*!50003 SET character_set_results = utf8mb4 */ ;
/*!50003 SET collation_connection  = utf8mb4_unicode_ci */ ;
/*!50003 SET @saved_sql_mode       = @@sql_mode */ ;
/*!50003 SET sql_mode              = 'NO_AUTO_VALUE_ON_ZERO' */ ;
DELIMITER ;;
/*!50003 CREATE*/ /*!50017 DEFINER=`root`@`localhost`*/ /*!50003 TRIGGER `bd_users_soft_delete_only` BEFORE DELETE ON `users` FOR EACH ROW BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Physical user deletion is disabled; use account_status=deleted and the approved privacy-retention workflow.';
END */;;
DELIMITER ;
/*!50003 SET sql_mode              = @saved_sql_mode */ ;
/*!50003 SET character_set_client  = @saved_cs_client */ ;
/*!50003 SET character_set_results = @saved_cs_results */ ;
/*!50003 SET collation_connection  = @saved_col_connection */ ;

--
-- Temporary view structure for view `v_active_group_members`
--

DROP TABLE IF EXISTS `v_active_group_members`;
/*!50001 DROP VIEW IF EXISTS `v_active_group_members`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_active_group_members` AS SELECT 
 1 AS `group_member_id`,
 1 AS `group_id`,
 1 AS `group_name`,
 1 AS `user_id`,
 1 AS `display_name`,
 1 AS `member_role`,
 1 AS `joined_at`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_active_idea_collaborators`
--

DROP TABLE IF EXISTS `v_active_idea_collaborators`;
/*!50001 DROP VIEW IF EXISTS `v_active_idea_collaborators`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_active_idea_collaborators` AS SELECT 
 1 AS `idea_collaborator_id`,
 1 AS `idea_id`,
 1 AS `idea_title`,
 1 AS `user_id`,
 1 AS `display_name`,
 1 AS `collaborator_role`,
 1 AS `joined_at`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_active_kui_memberships`
--

DROP TABLE IF EXISTS `v_active_kui_memberships`;
/*!50001 DROP VIEW IF EXISTS `v_active_kui_memberships`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_active_kui_memberships` AS SELECT 
 1 AS `membership_id`,
 1 AS `user_id`,
 1 AS `membership_plan_id`,
 1 AS `plan_code`,
 1 AS `plan_name`,
 1 AS `premium_features`,
 1 AS `starts_at`,
 1 AS `expires_at`,
 1 AS `activated_at`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_active_user_roles`
--

DROP TABLE IF EXISTS `v_active_user_roles`;
/*!50001 DROP VIEW IF EXISTS `v_active_user_roles`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_active_user_roles` AS SELECT 
 1 AS `user_id`,
 1 AS `role_key`,
 1 AS `role_name`,
 1 AS `assigned_at`,
 1 AS `expires_at`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_admin_platform_kpis`
--

DROP TABLE IF EXISTS `v_admin_platform_kpis`;
/*!50001 DROP VIEW IF EXISTS `v_admin_platform_kpis`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_admin_platform_kpis` AS SELECT 
 1 AS `active_users`,
 1 AS `active_memberships`,
 1 AS `content_pending_review`,
 1 AS `open_reports`,
 1 AS `open_appeals`,
 1 AS `upcoming_events`,
 1 AS `pending_payments`,
 1 AS `failed_notification_deliveries`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_audit_log_admin`
--

DROP TABLE IF EXISTS `v_audit_log_admin`;
/*!50001 DROP VIEW IF EXISTS `v_audit_log_admin`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_audit_log_admin` AS SELECT 
 1 AS `audit_log_id`,
 1 AS `actor_user_id`,
 1 AS `action_key`,
 1 AS `entity_type`,
 1 AS `entity_id`,
 1 AS `before_data`,
 1 AS `after_data`,
 1 AS `request_id`,
 1 AS `ip_address`,
 1 AS `created_at`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_current_events`
--

DROP TABLE IF EXISTS `v_current_events`;
/*!50001 DROP VIEW IF EXISTS `v_current_events`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_current_events` AS SELECT 
 1 AS `event_id`,
 1 AS `title`,
 1 AS `description`,
 1 AS `event_type`,
 1 AS `starts_at`,
 1 AS `ends_at`,
 1 AS `venue`,
 1 AS `meeting_url`,
 1 AS `organizer_name`,
 1 AS `capacity`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_discoverable_coding_groups`
--

DROP TABLE IF EXISTS `v_discoverable_coding_groups`;
/*!50001 DROP VIEW IF EXISTS `v_discoverable_coding_groups`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_discoverable_coding_groups` AS SELECT 
 1 AS `group_id`,
 1 AS `group_name`,
 1 AS `slug`,
 1 AS `objective`,
 1 AS `description`,
 1 AS `leader_id`,
 1 AS `leader_name`,
 1 AS `status`,
 1 AS `visibility`,
 1 AS `team_size_limit`,
 1 AS `active_member_count`,
 1 AS `available_positions`,
 1 AS `created_at`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_event_attendance_register`
--

DROP TABLE IF EXISTS `v_event_attendance_register`;
/*!50001 DROP VIEW IF EXISTS `v_event_attendance_register`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_event_attendance_register` AS SELECT 
 1 AS `event_id`,
 1 AS `title`,
 1 AS `starts_at`,
 1 AS `ends_at`,
 1 AS `event_registration_id`,
 1 AS `user_id`,
 1 AS `registration_no`,
 1 AS `display_name`,
 1 AS `email`,
 1 AS `registration_status`,
 1 AS `registered_at`,
 1 AS `attended_at`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_event_registration_summary`
--

DROP TABLE IF EXISTS `v_event_registration_summary`;
/*!50001 DROP VIEW IF EXISTS `v_event_registration_summary`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_event_registration_summary` AS SELECT 
 1 AS `event_id`,
 1 AS `title`,
 1 AS `registered_count`,
 1 AS `waitlisted_count`,
 1 AS `attended_count`,
 1 AS `capacity`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_group_activity_summary`
--

DROP TABLE IF EXISTS `v_group_activity_summary`;
/*!50001 DROP VIEW IF EXISTS `v_group_activity_summary`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_group_activity_summary` AS SELECT 
 1 AS `group_id`,
 1 AS `group_name`,
 1 AS `status`,
 1 AS `active_members`,
 1 AS `pending_requests`,
 1 AS `team_size_limit`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_group_capacity`
--

DROP TABLE IF EXISTS `v_group_capacity`;
/*!50001 DROP VIEW IF EXISTS `v_group_capacity`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_group_capacity` AS SELECT 
 1 AS `group_id`,
 1 AS `group_name`,
 1 AS `status`,
 1 AS `team_size_limit`,
 1 AS `active_member_count`,
 1 AS `available_positions`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_group_join_request_queue`
--

DROP TABLE IF EXISTS `v_group_join_request_queue`;
/*!50001 DROP VIEW IF EXISTS `v_group_join_request_queue`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_group_join_request_queue` AS SELECT 
 1 AS `group_join_request_id`,
 1 AS `group_id`,
 1 AS `group_name`,
 1 AS `requester_id`,
 1 AS `requester_name`,
 1 AS `request_message`,
 1 AS `requested_at`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_membership_payment_history`
--

DROP TABLE IF EXISTS `v_membership_payment_history`;
/*!50001 DROP VIEW IF EXISTS `v_membership_payment_history`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_membership_payment_history` AS SELECT 
 1 AS `membership_id`,
 1 AS `user_id`,
 1 AS `plan_name`,
 1 AS `plan_code`,
 1 AS `membership_status`,
 1 AS `activation_source`,
 1 AS `starts_at`,
 1 AS `expires_at`,
 1 AS `payment_transaction_id`,
 1 AS `provider_name`,
 1 AS `provider_reference`,
 1 AS `amount`,
 1 AS `currency`,
 1 AS `payment_status`,
 1 AS `initiated_at`,
 1 AS `verified_at`,
 1 AS `reversed_at`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_memberships_expiring_next_30_days`
--

DROP TABLE IF EXISTS `v_memberships_expiring_next_30_days`;
/*!50001 DROP VIEW IF EXISTS `v_memberships_expiring_next_30_days`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_memberships_expiring_next_30_days` AS SELECT 
 1 AS `membership_id`,
 1 AS `user_id`,
 1 AS `email`,
 1 AS `display_name`,
 1 AS `plan_name`,
 1 AS `starts_at`,
 1 AS `expires_at`,
 1 AS `days_remaining`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_notification_delivery_failures`
--

DROP TABLE IF EXISTS `v_notification_delivery_failures`;
/*!50001 DROP VIEW IF EXISTS `v_notification_delivery_failures`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_notification_delivery_failures` AS SELECT 
 1 AS `notification_delivery_id`,
 1 AS `notification_id`,
 1 AS `user_id`,
 1 AS `channel`,
 1 AS `provider_name`,
 1 AS `error_code`,
 1 AS `error_message`,
 1 AS `attempt_no`,
 1 AS `attempted_at`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_open_moderation_reports`
--

DROP TABLE IF EXISTS `v_open_moderation_reports`;
/*!50001 DROP VIEW IF EXISTS `v_open_moderation_reports`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_open_moderation_reports` AS SELECT 
 1 AS `content_report_id`,
 1 AS `content_id`,
 1 AS `content_type`,
 1 AS `owner_id`,
 1 AS `reported_by`,
 1 AS `reason_code`,
 1 AS `details`,
 1 AS `status`,
 1 AS `assigned_to`,
 1 AS `created_at`,
 1 AS `assigned_at`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_open_project_ideas`
--

DROP TABLE IF EXISTS `v_open_project_ideas`;
/*!50001 DROP VIEW IF EXISTS `v_open_project_ideas`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_open_project_ideas` AS SELECT 
 1 AS `idea_id`,
 1 AS `idea_title`,
 1 AS `problem_statement`,
 1 AS `proposed_solution`,
 1 AS `description`,
 1 AS `collaboration_status`,
 1 AS `desired_team_size`,
 1 AS `owner_id`,
 1 AS `published_at`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_past_events`
--

DROP TABLE IF EXISTS `v_past_events`;
/*!50001 DROP VIEW IF EXISTS `v_past_events`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_past_events` AS SELECT 
 1 AS `event_id`,
 1 AS `title`,
 1 AS `description`,
 1 AS `event_type`,
 1 AS `starts_at`,
 1 AS `ends_at`,
 1 AS `venue`,
 1 AS `organizer_name`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_payment_reconciliation`
--

DROP TABLE IF EXISTS `v_payment_reconciliation`;
/*!50001 DROP VIEW IF EXISTS `v_payment_reconciliation`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_payment_reconciliation` AS SELECT 
 1 AS `payment_transaction_id`,
 1 AS `membership_id`,
 1 AS `user_id`,
 1 AS `provider_name`,
 1 AS `provider_reference`,
 1 AS `amount`,
 1 AS `currency`,
 1 AS `status`,
 1 AS `initiated_at`,
 1 AS `verified_at`,
 1 AS `provider_event_id`,
 1 AS `last_event_status`,
 1 AS `last_event_signature_status`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_pending_collaboration_requests`
--

DROP TABLE IF EXISTS `v_pending_collaboration_requests`;
/*!50001 DROP VIEW IF EXISTS `v_pending_collaboration_requests`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_pending_collaboration_requests` AS SELECT 
 1 AS `collaboration_request_id`,
 1 AS `idea_id`,
 1 AS `idea_title`,
 1 AS `requester_id`,
 1 AS `requester_name`,
 1 AS `requester_email`,
 1 AS `request_message`,
 1 AS `requested_at`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_pending_moderation_appeals`
--

DROP TABLE IF EXISTS `v_pending_moderation_appeals`;
/*!50001 DROP VIEW IF EXISTS `v_pending_moderation_appeals`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_pending_moderation_appeals` AS SELECT 
 1 AS `moderation_appeal_id`,
 1 AS `content_report_id`,
 1 AS `appellant_id`,
 1 AS `appellant_name`,
 1 AS `reason`,
 1 AS `status`,
 1 AS `created_at`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_project_comment_threads`
--

DROP TABLE IF EXISTS `v_project_comment_threads`;
/*!50001 DROP VIEW IF EXISTS `v_project_comment_threads`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_project_comment_threads` AS SELECT 
 1 AS `comment_id`,
 1 AS `project_id`,
 1 AS `project_title`,
 1 AS `commenter_id`,
 1 AS `parent_comment_id`,
 1 AS `body`,
 1 AS `lifecycle_status`,
 1 AS `created_at`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_project_rating_summary`
--

DROP TABLE IF EXISTS `v_project_rating_summary`;
/*!50001 DROP VIEW IF EXISTS `v_project_rating_summary`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_project_rating_summary` AS SELECT 
 1 AS `project_id`,
 1 AS `active_rating_count`,
 1 AS `average_score`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_public_academic_resources`
--

DROP TABLE IF EXISTS `v_public_academic_resources`;
/*!50001 DROP VIEW IF EXISTS `v_public_academic_resources`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_public_academic_resources` AS SELECT 
 1 AS `content_id`,
 1 AS `title`,
 1 AS `description`,
 1 AS `resource_type`,
 1 AS `category_name`,
 1 AS `course_code`,
 1 AS `unit_name`,
 1 AS `term_name`,
 1 AS `owner_id`,
 1 AS `published_at`,
 1 AS `external_url`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_public_projects`
--

DROP TABLE IF EXISTS `v_public_projects`;
/*!50001 DROP VIEW IF EXISTS `v_public_projects`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_public_projects` AS SELECT 
 1 AS `project_id`,
 1 AS `project_title`,
 1 AS `short_description`,
 1 AS `full_description`,
 1 AS `source_code_url`,
 1 AS `demonstration_url`,
 1 AS `collaboration_open`,
 1 AS `seeking_testers`,
 1 AS `project_status`,
 1 AS `owner_id`,
 1 AS `published_at`,
 1 AS `rating_count`,
 1 AS `average_score`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_public_user_directory`
--

DROP TABLE IF EXISTS `v_public_user_directory`;
/*!50001 DROP VIEW IF EXISTS `v_public_user_directory`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_public_user_directory` AS SELECT 
 1 AS `user_id`,
 1 AS `public_name`,
 1 AS `department_name`,
 1 AS `bio`,
 1 AS `avatar_storage_key`,
 1 AS `github_url`,
 1 AS `linkedin_url`,
 1 AS `portfolio_url`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_published_announcements`
--

DROP TABLE IF EXISTS `v_published_announcements`;
/*!50001 DROP VIEW IF EXISTS `v_published_announcements`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_published_announcements` AS SELECT 
 1 AS `announcement_id`,
 1 AS `title`,
 1 AS `body`,
 1 AS `audience`,
 1 AS `related_event_id`,
 1 AS `published_at`,
 1 AS `expires_at`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_published_questions`
--

DROP TABLE IF EXISTS `v_published_questions`;
/*!50001 DROP VIEW IF EXISTS `v_published_questions`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_published_questions` AS SELECT 
 1 AS `question_id`,
 1 AS `question_title`,
 1 AS `question_body`,
 1 AS `category_name`,
 1 AS `course_code`,
 1 AS `unit_name`,
 1 AS `owner_id`,
 1 AS `published_at`,
 1 AS `answer_count`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_question_answer_summary`
--

DROP TABLE IF EXISTS `v_question_answer_summary`;
/*!50001 DROP VIEW IF EXISTS `v_question_answer_summary`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_question_answer_summary` AS SELECT 
 1 AS `question_id`,
 1 AS `question_title`,
 1 AS `answer_count`,
 1 AS `accepted_answer_count`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_resource_catalog`
--

DROP TABLE IF EXISTS `v_resource_catalog`;
/*!50001 DROP VIEW IF EXISTS `v_resource_catalog`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_resource_catalog` AS SELECT 
 1 AS `content_id`,
 1 AS `title`,
 1 AS `description`,
 1 AS `resource_type`,
 1 AS `category_key`,
 1 AS `category_name`,
 1 AS `course_code`,
 1 AS `unit_name`,
 1 AS `term_code`,
 1 AS `term_name`,
 1 AS `academic_year`,
 1 AS `lifecycle_status`,
 1 AS `visibility`,
 1 AS `owner_id`,
 1 AS `published_at`,
 1 AS `created_at`,
 1 AS `updated_at`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_unread_notifications`
--

DROP TABLE IF EXISTS `v_unread_notifications`;
/*!50001 DROP VIEW IF EXISTS `v_unread_notifications`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_unread_notifications` AS SELECT 
 1 AS `notification_id`,
 1 AS `user_id`,
 1 AS `notification_type`,
 1 AS `title`,
 1 AS `body`,
 1 AS `action_url`,
 1 AS `priority`,
 1 AS `created_at`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_upcoming_events`
--

DROP TABLE IF EXISTS `v_upcoming_events`;
/*!50001 DROP VIEW IF EXISTS `v_upcoming_events`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_upcoming_events` AS SELECT 
 1 AS `event_id`,
 1 AS `title`,
 1 AS `description`,
 1 AS `event_type`,
 1 AS `starts_at`,
 1 AS `ends_at`,
 1 AS `venue`,
 1 AS `meeting_url`,
 1 AS `organizer_name`,
 1 AS `capacity`,
 1 AS `registration_enabled`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_user_access_summary`
--

DROP TABLE IF EXISTS `v_user_access_summary`;
/*!50001 DROP VIEW IF EXISTS `v_user_access_summary`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_user_access_summary` AS SELECT 
 1 AS `user_id`,
 1 AS `email`,
 1 AS `account_status`,
 1 AS `department_code`,
 1 AS `department_name`,
 1 AS `has_active_kui_membership`,
 1 AS `effective_permission_count`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_user_auth_lookup`
--

DROP TABLE IF EXISTS `v_user_auth_lookup`;
/*!50001 DROP VIEW IF EXISTS `v_user_auth_lookup`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_user_auth_lookup` AS SELECT 
 1 AS `user_id`,
 1 AS `email`,
 1 AS `password_hash`,
 1 AS `account_status`,
 1 AS `email_verified_at`,
 1 AS `suspended_at`,
 1 AS `deactivated_at`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_user_content_summary`
--

DROP TABLE IF EXISTS `v_user_content_summary`;
/*!50001 DROP VIEW IF EXISTS `v_user_content_summary`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_user_content_summary` AS SELECT 
 1 AS `user_id`,
 1 AS `total_content_items`,
 1 AS `published_items`,
 1 AS `pending_review_items`,
 1 AS `restricted_items`*/;
SET character_set_client = @saved_cs_client;

--
-- Temporary view structure for view `v_user_effective_permissions`
--

DROP TABLE IF EXISTS `v_user_effective_permissions`;
/*!50001 DROP VIEW IF EXISTS `v_user_effective_permissions`*/;
SET @saved_cs_client     = @@character_set_client;
/*!50503 SET character_set_client = utf8mb4 */;
/*!50001 CREATE VIEW `v_user_effective_permissions` AS SELECT 
 1 AS `user_id`,
 1 AS `permission_id`,
 1 AS `permission_key`*/;
SET character_set_client = @saved_cs_client;

--
-- Final view structure for view `v_active_group_members`
--

/*!50001 DROP VIEW IF EXISTS `v_active_group_members`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_active_group_members` AS select `gm`.`group_member_id` AS `group_member_id`,`gm`.`group_id` AS `group_id`,`cg`.`group_name` AS `group_name`,`gm`.`user_id` AS `user_id`,`u`.`display_name` AS `display_name`,`gm`.`member_role` AS `member_role`,`gm`.`joined_at` AS `joined_at` from ((`group_members` `gm` join `coding_groups` `cg` on((`cg`.`group_id` = `gm`.`group_id`))) join `users` `u` on((`u`.`user_id` = `gm`.`user_id`))) where (`gm`.`status` = 'active') */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_active_idea_collaborators`
--

/*!50001 DROP VIEW IF EXISTS `v_active_idea_collaborators`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_active_idea_collaborators` AS select `ic`.`idea_collaborator_id` AS `idea_collaborator_id`,`ic`.`idea_id` AS `idea_id`,`pi`.`idea_title` AS `idea_title`,`ic`.`user_id` AS `user_id`,`u`.`display_name` AS `display_name`,`ic`.`collaborator_role` AS `collaborator_role`,`ic`.`joined_at` AS `joined_at` from ((`idea_collaborators` `ic` join `project_ideas` `pi` on((`pi`.`content_id` = `ic`.`idea_id`))) join `users` `u` on((`u`.`user_id` = `ic`.`user_id`))) where (`ic`.`status` = 'active') */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_active_kui_memberships`
--

/*!50001 DROP VIEW IF EXISTS `v_active_kui_memberships`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_active_kui_memberships` AS select `m`.`membership_id` AS `membership_id`,`m`.`user_id` AS `user_id`,`m`.`membership_plan_id` AS `membership_plan_id`,`p`.`plan_code` AS `plan_code`,`p`.`plan_name` AS `plan_name`,`p`.`premium_features` AS `premium_features`,`m`.`starts_at` AS `starts_at`,`m`.`expires_at` AS `expires_at`,`m`.`activated_at` AS `activated_at` from (`memberships` `m` join `membership_plans` `p` on((`p`.`membership_plan_id` = `m`.`membership_plan_id`))) where ((`m`.`status` = 'active') and (`m`.`starts_at` <= utc_timestamp(6)) and (`m`.`expires_at` > utc_timestamp(6))) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_active_user_roles`
--

/*!50001 DROP VIEW IF EXISTS `v_active_user_roles`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_active_user_roles` AS select `ur`.`user_id` AS `user_id`,`r`.`role_key` AS `role_key`,`r`.`role_name` AS `role_name`,`ur`.`assigned_at` AS `assigned_at`,`ur`.`expires_at` AS `expires_at` from ((`user_roles` `ur` join `roles` `r` on((`r`.`role_id` = `ur`.`role_id`))) join `users` `u` on((`u`.`user_id` = `ur`.`user_id`))) where ((`ur`.`revoked_at` is null) and ((`ur`.`expires_at` is null) or (`ur`.`expires_at` > utc_timestamp(6))) and (`u`.`account_status` = 'active')) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_admin_platform_kpis`
--

/*!50001 DROP VIEW IF EXISTS `v_admin_platform_kpis`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_admin_platform_kpis` AS select (select count(0) from `users` where (`users`.`account_status` = 'active')) AS `active_users`,(select count(0) from `v_active_kui_memberships`) AS `active_memberships`,(select count(0) from `content_items` where (`content_items`.`lifecycle_status` = 'pending_review')) AS `content_pending_review`,(select count(0) from `content_reports` where (`content_reports`.`status` in ('submitted','under_review'))) AS `open_reports`,(select count(0) from `moderation_appeals` where (`moderation_appeals`.`status` in ('submitted','under_review'))) AS `open_appeals`,(select count(0) from `events` where ((`events`.`status` = 'published') and (`events`.`starts_at` > utc_timestamp(6)))) AS `upcoming_events`,(select count(0) from `payment_transactions` where (`payment_transactions`.`status` in ('initiated','pending'))) AS `pending_payments`,(select count(0) from `notification_deliveries` where (`notification_deliveries`.`status` = 'failed')) AS `failed_notification_deliveries` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_audit_log_admin`
--

/*!50001 DROP VIEW IF EXISTS `v_audit_log_admin`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_audit_log_admin` AS select `audit_logs`.`audit_log_id` AS `audit_log_id`,`audit_logs`.`actor_user_id` AS `actor_user_id`,`audit_logs`.`action_key` AS `action_key`,`audit_logs`.`entity_type` AS `entity_type`,`audit_logs`.`entity_id` AS `entity_id`,`audit_logs`.`before_data` AS `before_data`,`audit_logs`.`after_data` AS `after_data`,`audit_logs`.`request_id` AS `request_id`,`audit_logs`.`ip_address` AS `ip_address`,`audit_logs`.`created_at` AS `created_at` from `audit_logs` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_current_events`
--

/*!50001 DROP VIEW IF EXISTS `v_current_events`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_current_events` AS select `e`.`event_id` AS `event_id`,`e`.`title` AS `title`,`e`.`description` AS `description`,`e`.`event_type` AS `event_type`,`e`.`starts_at` AS `starts_at`,`e`.`ends_at` AS `ends_at`,`e`.`venue` AS `venue`,`e`.`meeting_url` AS `meeting_url`,`e`.`organizer_name` AS `organizer_name`,`e`.`capacity` AS `capacity` from `events` `e` where ((`e`.`status` = 'published') and (`e`.`starts_at` <= utc_timestamp(6)) and (`e`.`ends_at` >= utc_timestamp(6)) and (`e`.`visibility` = 'public')) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_discoverable_coding_groups`
--

/*!50001 DROP VIEW IF EXISTS `v_discoverable_coding_groups`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_discoverable_coding_groups` AS select `cg`.`group_id` AS `group_id`,`cg`.`group_name` AS `group_name`,`cg`.`slug` AS `slug`,`cg`.`objective` AS `objective`,`cg`.`description` AS `description`,`cg`.`leader_id` AS `leader_id`,`u`.`display_name` AS `leader_name`,`cg`.`status` AS `status`,`cg`.`visibility` AS `visibility`,`cg`.`team_size_limit` AS `team_size_limit`,coalesce(`gc`.`active_member_count`,0) AS `active_member_count`,coalesce(`gc`.`available_positions`,`cg`.`team_size_limit`) AS `available_positions`,`cg`.`created_at` AS `created_at` from ((`coding_groups` `cg` join `users` `u` on((`u`.`user_id` = `cg`.`leader_id`))) left join `v_group_capacity` `gc` on((`gc`.`group_id` = `cg`.`group_id`))) where ((`cg`.`status` = 'recruiting') and (`cg`.`visibility` = 'public')) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_event_attendance_register`
--

/*!50001 DROP VIEW IF EXISTS `v_event_attendance_register`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_event_attendance_register` AS select `e`.`event_id` AS `event_id`,`e`.`title` AS `title`,`e`.`starts_at` AS `starts_at`,`e`.`ends_at` AS `ends_at`,`er`.`event_registration_id` AS `event_registration_id`,`er`.`user_id` AS `user_id`,`u`.`registration_no` AS `registration_no`,`u`.`display_name` AS `display_name`,`u`.`email` AS `email`,`er`.`status` AS `registration_status`,`er`.`registered_at` AS `registered_at`,`er`.`attended_at` AS `attended_at` from ((`events` `e` join `event_registrations` `er` on((`er`.`event_id` = `e`.`event_id`))) join `users` `u` on((`u`.`user_id` = `er`.`user_id`))) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_event_registration_summary`
--

/*!50001 DROP VIEW IF EXISTS `v_event_registration_summary`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_event_registration_summary` AS select `e`.`event_id` AS `event_id`,`e`.`title` AS `title`,sum((case when (`er`.`status` = 'registered') then 1 else 0 end)) AS `registered_count`,sum((case when (`er`.`status` = 'waitlisted') then 1 else 0 end)) AS `waitlisted_count`,sum((case when (`er`.`status` = 'attended') then 1 else 0 end)) AS `attended_count`,`e`.`capacity` AS `capacity` from (`events` `e` left join `event_registrations` `er` on((`er`.`event_id` = `e`.`event_id`))) group by `e`.`event_id`,`e`.`title`,`e`.`capacity` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_group_activity_summary`
--

/*!50001 DROP VIEW IF EXISTS `v_group_activity_summary`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_group_activity_summary` AS select `cg`.`group_id` AS `group_id`,`cg`.`group_name` AS `group_name`,`cg`.`status` AS `status`,coalesce(`gm`.`active_members`,0) AS `active_members`,coalesce(`jr`.`pending_requests`,0) AS `pending_requests`,`cg`.`team_size_limit` AS `team_size_limit` from ((`coding_groups` `cg` left join (select `group_members`.`group_id` AS `group_id`,count(0) AS `active_members` from `group_members` where (`group_members`.`status` = 'active') group by `group_members`.`group_id`) `gm` on((`gm`.`group_id` = `cg`.`group_id`))) left join (select `group_join_requests`.`group_id` AS `group_id`,count(0) AS `pending_requests` from `group_join_requests` where (`group_join_requests`.`status` = 'pending') group by `group_join_requests`.`group_id`) `jr` on((`jr`.`group_id` = `cg`.`group_id`))) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_group_capacity`
--

/*!50001 DROP VIEW IF EXISTS `v_group_capacity`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_group_capacity` AS select `cg`.`group_id` AS `group_id`,`cg`.`group_name` AS `group_name`,`cg`.`status` AS `status`,`cg`.`team_size_limit` AS `team_size_limit`,count(`gm`.`group_member_id`) AS `active_member_count`,greatest((`cg`.`team_size_limit` - count(`gm`.`group_member_id`)),0) AS `available_positions` from (`coding_groups` `cg` left join `group_members` `gm` on(((`gm`.`group_id` = `cg`.`group_id`) and (`gm`.`status` = 'active')))) group by `cg`.`group_id`,`cg`.`group_name`,`cg`.`status`,`cg`.`team_size_limit` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_group_join_request_queue`
--

/*!50001 DROP VIEW IF EXISTS `v_group_join_request_queue`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_group_join_request_queue` AS select `gjr`.`group_join_request_id` AS `group_join_request_id`,`gjr`.`group_id` AS `group_id`,`cg`.`group_name` AS `group_name`,`gjr`.`requester_id` AS `requester_id`,`u`.`display_name` AS `requester_name`,`gjr`.`request_message` AS `request_message`,`gjr`.`requested_at` AS `requested_at` from ((`group_join_requests` `gjr` join `coding_groups` `cg` on((`cg`.`group_id` = `gjr`.`group_id`))) join `users` `u` on((`u`.`user_id` = `gjr`.`requester_id`))) where (`gjr`.`status` = 'pending') */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_membership_payment_history`
--

/*!50001 DROP VIEW IF EXISTS `v_membership_payment_history`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_membership_payment_history` AS select `m`.`membership_id` AS `membership_id`,`m`.`user_id` AS `user_id`,`mp`.`plan_name` AS `plan_name`,`mp`.`plan_code` AS `plan_code`,`m`.`status` AS `membership_status`,`m`.`activation_source` AS `activation_source`,`m`.`starts_at` AS `starts_at`,`m`.`expires_at` AS `expires_at`,`pt`.`payment_transaction_id` AS `payment_transaction_id`,`pt`.`provider_name` AS `provider_name`,`pt`.`provider_reference` AS `provider_reference`,`pt`.`amount` AS `amount`,`pt`.`currency` AS `currency`,`pt`.`status` AS `payment_status`,`pt`.`initiated_at` AS `initiated_at`,`pt`.`verified_at` AS `verified_at`,`pt`.`reversed_at` AS `reversed_at` from ((`memberships` `m` join `membership_plans` `mp` on((`mp`.`membership_plan_id` = `m`.`membership_plan_id`))) left join `payment_transactions` `pt` on((`pt`.`membership_id` = `m`.`membership_id`))) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_memberships_expiring_next_30_days`
--

/*!50001 DROP VIEW IF EXISTS `v_memberships_expiring_next_30_days`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_memberships_expiring_next_30_days` AS select `m`.`membership_id` AS `membership_id`,`m`.`user_id` AS `user_id`,`u`.`email` AS `email`,`u`.`display_name` AS `display_name`,`mp`.`plan_name` AS `plan_name`,`m`.`starts_at` AS `starts_at`,`m`.`expires_at` AS `expires_at`,timestampdiff(DAY,utc_timestamp(6),`m`.`expires_at`) AS `days_remaining` from ((`memberships` `m` join `users` `u` on((`u`.`user_id` = `m`.`user_id`))) join `membership_plans` `mp` on((`mp`.`membership_plan_id` = `m`.`membership_plan_id`))) where ((`m`.`status` = 'active') and (`m`.`expires_at` > utc_timestamp(6)) and (`m`.`expires_at` <= (utc_timestamp(6) + interval 30 day))) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_notification_delivery_failures`
--

/*!50001 DROP VIEW IF EXISTS `v_notification_delivery_failures`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_notification_delivery_failures` AS select `nd`.`notification_delivery_id` AS `notification_delivery_id`,`nd`.`notification_id` AS `notification_id`,`n`.`user_id` AS `user_id`,`nd`.`channel` AS `channel`,`nd`.`provider_name` AS `provider_name`,`nd`.`error_code` AS `error_code`,`nd`.`error_message` AS `error_message`,`nd`.`attempt_no` AS `attempt_no`,`nd`.`attempted_at` AS `attempted_at` from (`notification_deliveries` `nd` join `notifications` `n` on((`n`.`notification_id` = `nd`.`notification_id`))) where (`nd`.`status` = 'failed') */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_open_moderation_reports`
--

/*!50001 DROP VIEW IF EXISTS `v_open_moderation_reports`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_open_moderation_reports` AS select `cr`.`content_report_id` AS `content_report_id`,`cr`.`content_id` AS `content_id`,`ci`.`content_type` AS `content_type`,`ci`.`owner_id` AS `owner_id`,`cr`.`reported_by` AS `reported_by`,`cr`.`reason_code` AS `reason_code`,`cr`.`details` AS `details`,`cr`.`status` AS `status`,`cr`.`assigned_to` AS `assigned_to`,`cr`.`created_at` AS `created_at`,`cr`.`assigned_at` AS `assigned_at` from (`content_reports` `cr` join `content_items` `ci` on((`ci`.`content_id` = `cr`.`content_id`))) where (`cr`.`status` in ('submitted','under_review')) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_open_project_ideas`
--

/*!50001 DROP VIEW IF EXISTS `v_open_project_ideas`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_open_project_ideas` AS select `pi`.`content_id` AS `idea_id`,`pi`.`idea_title` AS `idea_title`,`pi`.`problem_statement` AS `problem_statement`,`pi`.`proposed_solution` AS `proposed_solution`,`pi`.`description` AS `description`,`pi`.`collaboration_status` AS `collaboration_status`,`pi`.`desired_team_size` AS `desired_team_size`,`ci`.`owner_id` AS `owner_id`,`ci`.`published_at` AS `published_at` from (`project_ideas` `pi` join `content_items` `ci` on((`ci`.`content_id` = `pi`.`content_id`))) where ((`ci`.`lifecycle_status` = 'published') and (`ci`.`visibility` = 'public') and (`ci`.`deleted_at` is null) and (`pi`.`collaboration_status` = 'open')) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_past_events`
--

/*!50001 DROP VIEW IF EXISTS `v_past_events`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_past_events` AS select `e`.`event_id` AS `event_id`,`e`.`title` AS `title`,`e`.`description` AS `description`,`e`.`event_type` AS `event_type`,`e`.`starts_at` AS `starts_at`,`e`.`ends_at` AS `ends_at`,`e`.`venue` AS `venue`,`e`.`organizer_name` AS `organizer_name` from `events` `e` where ((`e`.`status` in ('published','completed')) and (`e`.`ends_at` < utc_timestamp(6)) and (`e`.`visibility` = 'public')) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_payment_reconciliation`
--

/*!50001 DROP VIEW IF EXISTS `v_payment_reconciliation`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_payment_reconciliation` AS select `pt`.`payment_transaction_id` AS `payment_transaction_id`,`pt`.`membership_id` AS `membership_id`,`pt`.`user_id` AS `user_id`,`pt`.`provider_name` AS `provider_name`,`pt`.`provider_reference` AS `provider_reference`,`pt`.`amount` AS `amount`,`pt`.`currency` AS `currency`,`pt`.`status` AS `status`,`pt`.`initiated_at` AS `initiated_at`,`pt`.`verified_at` AS `verified_at`,`ppe`.`provider_event_id` AS `provider_event_id`,`ppe`.`processing_status` AS `last_event_status`,`ppe`.`signature_status` AS `last_event_signature_status` from (`payment_transactions` `pt` left join `payment_provider_events` `ppe` on(((`ppe`.`payment_transaction_id` = `pt`.`payment_transaction_id`) and (`ppe`.`payment_provider_event_id` = (select max(`ppe2`.`payment_provider_event_id`) from `payment_provider_events` `ppe2` where (`ppe2`.`payment_transaction_id` = `pt`.`payment_transaction_id`)))))) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_pending_collaboration_requests`
--

/*!50001 DROP VIEW IF EXISTS `v_pending_collaboration_requests`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_pending_collaboration_requests` AS select `cr`.`collaboration_request_id` AS `collaboration_request_id`,`cr`.`idea_id` AS `idea_id`,`pi`.`idea_title` AS `idea_title`,`cr`.`requester_id` AS `requester_id`,`u`.`display_name` AS `requester_name`,`u`.`email` AS `requester_email`,`cr`.`request_message` AS `request_message`,`cr`.`requested_at` AS `requested_at` from ((`collaboration_requests` `cr` join `project_ideas` `pi` on((`pi`.`content_id` = `cr`.`idea_id`))) join `users` `u` on((`u`.`user_id` = `cr`.`requester_id`))) where (`cr`.`status` = 'pending') */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_pending_moderation_appeals`
--

/*!50001 DROP VIEW IF EXISTS `v_pending_moderation_appeals`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_pending_moderation_appeals` AS select `ma`.`moderation_appeal_id` AS `moderation_appeal_id`,`ma`.`content_report_id` AS `content_report_id`,`ma`.`appellant_id` AS `appellant_id`,`u`.`display_name` AS `appellant_name`,`ma`.`reason` AS `reason`,`ma`.`status` AS `status`,`ma`.`created_at` AS `created_at` from (`moderation_appeals` `ma` join `users` `u` on((`u`.`user_id` = `ma`.`appellant_id`))) where (`ma`.`status` in ('submitted','under_review')) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_project_comment_threads`
--

/*!50001 DROP VIEW IF EXISTS `v_project_comment_threads`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_project_comment_threads` AS select `pc`.`content_id` AS `comment_id`,`pc`.`project_id` AS `project_id`,`p`.`project_title` AS `project_title`,`ci`.`owner_id` AS `commenter_id`,`pc`.`parent_comment_id` AS `parent_comment_id`,`pc`.`body` AS `body`,`ci`.`lifecycle_status` AS `lifecycle_status`,`ci`.`created_at` AS `created_at` from ((`project_comments` `pc` join `projects` `p` on((`p`.`content_id` = `pc`.`project_id`))) join `content_items` `ci` on((`ci`.`content_id` = `pc`.`content_id`))) where (`ci`.`deleted_at` is null) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_project_rating_summary`
--

/*!50001 DROP VIEW IF EXISTS `v_project_rating_summary`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_project_rating_summary` AS select `pr`.`project_id` AS `project_id`,count(0) AS `active_rating_count`,cast(avg(`pr`.`score`) as decimal(4,2)) AS `average_score` from `project_ratings` `pr` where (`pr`.`rating_status` = 'active') group by `pr`.`project_id` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_public_academic_resources`
--

/*!50001 DROP VIEW IF EXISTS `v_public_academic_resources`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_public_academic_resources` AS select `ci`.`content_id` AS `content_id`,`ar`.`title` AS `title`,`ar`.`description` AS `description`,`ar`.`resource_type` AS `resource_type`,`rc`.`category_name` AS `category_name`,`cu`.`course_code` AS `course_code`,`cu`.`unit_name` AS `unit_name`,`at`.`term_name` AS `term_name`,`ci`.`owner_id` AS `owner_id`,`ci`.`published_at` AS `published_at`,`ar`.`external_url` AS `external_url` from ((((`academic_resources` `ar` join `content_items` `ci` on((`ci`.`content_id` = `ar`.`content_id`))) join `resource_categories` `rc` on((`rc`.`category_id` = `ar`.`category_id`))) left join `course_units` `cu` on((`cu`.`course_unit_id` = `ar`.`course_unit_id`))) left join `academic_terms` `at` on((`at`.`academic_term_id` = `ar`.`academic_term_id`))) where ((`ci`.`lifecycle_status` = 'published') and (`ci`.`visibility` = 'public') and (`ci`.`deleted_at` is null) and (`ar`.`sharing_policy` <> 'restricted')) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_public_projects`
--

/*!50001 DROP VIEW IF EXISTS `v_public_projects`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_public_projects` AS select `p`.`content_id` AS `project_id`,`p`.`project_title` AS `project_title`,`p`.`short_description` AS `short_description`,`p`.`full_description` AS `full_description`,`p`.`source_code_url` AS `source_code_url`,`p`.`demonstration_url` AS `demonstration_url`,`p`.`collaboration_open` AS `collaboration_open`,`p`.`seeking_testers` AS `seeking_testers`,`p`.`project_status` AS `project_status`,`ci`.`owner_id` AS `owner_id`,`ci`.`published_at` AS `published_at`,coalesce(`rs`.`active_rating_count`,0) AS `rating_count`,`rs`.`average_score` AS `average_score` from ((`projects` `p` join `content_items` `ci` on((`ci`.`content_id` = `p`.`content_id`))) left join `v_project_rating_summary` `rs` on((`rs`.`project_id` = `p`.`content_id`))) where ((`ci`.`lifecycle_status` = 'published') and (`ci`.`visibility` = 'public') and (`ci`.`deleted_at` is null)) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_public_user_directory`
--

/*!50001 DROP VIEW IF EXISTS `v_public_user_directory`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_public_user_directory` AS select `u`.`user_id` AS `user_id`,coalesce(nullif(`u`.`display_name`,''),concat(`u`.`first_name`,' ',`u`.`last_name`)) AS `public_name`,`d`.`department_name` AS `department_name`,`up`.`bio` AS `bio`,`up`.`avatar_storage_key` AS `avatar_storage_key`,`up`.`github_url` AS `github_url`,`up`.`linkedin_url` AS `linkedin_url`,`up`.`portfolio_url` AS `portfolio_url` from ((`users` `u` join `departments` `d` on((`d`.`department_id` = `u`.`department_id`))) left join `user_profiles` `up` on((`up`.`user_id` = `u`.`user_id`))) where (`u`.`account_status` = 'active') */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_published_announcements`
--

/*!50001 DROP VIEW IF EXISTS `v_published_announcements`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_published_announcements` AS select `a`.`announcement_id` AS `announcement_id`,`a`.`title` AS `title`,`a`.`body` AS `body`,`a`.`audience` AS `audience`,`a`.`related_event_id` AS `related_event_id`,`a`.`published_at` AS `published_at`,`a`.`expires_at` AS `expires_at` from `announcements` `a` where ((`a`.`status` = 'published') and ((`a`.`publish_at` is null) or (`a`.`publish_at` <= utc_timestamp(6))) and ((`a`.`expires_at` is null) or (`a`.`expires_at` > utc_timestamp(6)))) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_published_questions`
--

/*!50001 DROP VIEW IF EXISTS `v_published_questions`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_published_questions` AS select `q`.`content_id` AS `question_id`,`q`.`question_title` AS `question_title`,`q`.`question_body` AS `question_body`,`qc`.`category_name` AS `category_name`,`cu`.`course_code` AS `course_code`,`cu`.`unit_name` AS `unit_name`,`ci`.`owner_id` AS `owner_id`,`ci`.`published_at` AS `published_at`,(select count(0) from `answers` `a` where (`a`.`question_id` = `q`.`content_id`)) AS `answer_count` from (((`questions` `q` join `content_items` `ci` on((`ci`.`content_id` = `q`.`content_id`))) join `question_categories` `qc` on((`qc`.`question_category_id` = `q`.`question_category_id`))) left join `course_units` `cu` on((`cu`.`course_unit_id` = `q`.`course_unit_id`))) where ((`ci`.`lifecycle_status` = 'published') and (`ci`.`visibility` = 'public') and (`ci`.`deleted_at` is null)) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_question_answer_summary`
--

/*!50001 DROP VIEW IF EXISTS `v_question_answer_summary`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_question_answer_summary` AS select `q`.`content_id` AS `question_id`,`q`.`question_title` AS `question_title`,count(`a`.`content_id`) AS `answer_count`,sum((case when (`a`.`is_accepted` = true) then 1 else 0 end)) AS `accepted_answer_count` from (`questions` `q` left join `answers` `a` on((`a`.`question_id` = `q`.`content_id`))) group by `q`.`content_id`,`q`.`question_title` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_resource_catalog`
--

/*!50001 DROP VIEW IF EXISTS `v_resource_catalog`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_resource_catalog` AS select `ci`.`content_id` AS `content_id`,`ar`.`title` AS `title`,`ar`.`description` AS `description`,`ar`.`resource_type` AS `resource_type`,`rc`.`category_key` AS `category_key`,`rc`.`category_name` AS `category_name`,`cu`.`course_code` AS `course_code`,`cu`.`unit_name` AS `unit_name`,`at`.`term_code` AS `term_code`,`at`.`term_name` AS `term_name`,`at`.`academic_year` AS `academic_year`,`ci`.`lifecycle_status` AS `lifecycle_status`,`ci`.`visibility` AS `visibility`,`ci`.`owner_id` AS `owner_id`,`ci`.`published_at` AS `published_at`,`ci`.`created_at` AS `created_at`,`ci`.`updated_at` AS `updated_at` from ((((`academic_resources` `ar` join `content_items` `ci` on((`ci`.`content_id` = `ar`.`content_id`))) join `resource_categories` `rc` on((`rc`.`category_id` = `ar`.`category_id`))) left join `course_units` `cu` on((`cu`.`course_unit_id` = `ar`.`course_unit_id`))) left join `academic_terms` `at` on((`at`.`academic_term_id` = `ar`.`academic_term_id`))) where (`ci`.`deleted_at` is null) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_unread_notifications`
--

/*!50001 DROP VIEW IF EXISTS `v_unread_notifications`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_unread_notifications` AS select `n`.`notification_id` AS `notification_id`,`n`.`user_id` AS `user_id`,`n`.`notification_type` AS `notification_type`,`n`.`title` AS `title`,`n`.`body` AS `body`,`n`.`action_url` AS `action_url`,`n`.`priority` AS `priority`,`n`.`created_at` AS `created_at` from `notifications` `n` where ((`n`.`read_at` is null) and (`n`.`archived_at` is null)) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_upcoming_events`
--

/*!50001 DROP VIEW IF EXISTS `v_upcoming_events`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_upcoming_events` AS select `e`.`event_id` AS `event_id`,`e`.`title` AS `title`,`e`.`description` AS `description`,`e`.`event_type` AS `event_type`,`e`.`starts_at` AS `starts_at`,`e`.`ends_at` AS `ends_at`,`e`.`venue` AS `venue`,`e`.`meeting_url` AS `meeting_url`,`e`.`organizer_name` AS `organizer_name`,`e`.`capacity` AS `capacity`,`e`.`registration_enabled` AS `registration_enabled` from `events` `e` where ((`e`.`status` = 'published') and (`e`.`starts_at` > utc_timestamp(6)) and (`e`.`visibility` = 'public')) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_user_access_summary`
--

/*!50001 DROP VIEW IF EXISTS `v_user_access_summary`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_user_access_summary` AS select `u`.`user_id` AS `user_id`,`u`.`email` AS `email`,`u`.`account_status` AS `account_status`,`d`.`department_code` AS `department_code`,`d`.`department_name` AS `department_name`,exists(select 1 from `v_active_kui_memberships` `am` where (`am`.`user_id` = `u`.`user_id`)) AS `has_active_kui_membership`,(select count(0) from `v_user_effective_permissions` `ep` where (`ep`.`user_id` = `u`.`user_id`)) AS `effective_permission_count` from (`users` `u` join `departments` `d` on((`d`.`department_id` = `u`.`department_id`))) */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_user_auth_lookup`
--

/*!50001 DROP VIEW IF EXISTS `v_user_auth_lookup`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_user_auth_lookup` AS select `users`.`user_id` AS `user_id`,`users`.`email` AS `email`,`users`.`password_hash` AS `password_hash`,`users`.`account_status` AS `account_status`,`users`.`email_verified_at` AS `email_verified_at`,`users`.`suspended_at` AS `suspended_at`,`users`.`deactivated_at` AS `deactivated_at` from `users` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_user_content_summary`
--

/*!50001 DROP VIEW IF EXISTS `v_user_content_summary`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_user_content_summary` AS select `ci`.`owner_id` AS `user_id`,count(0) AS `total_content_items`,sum((case when (`ci`.`lifecycle_status` = 'published') then 1 else 0 end)) AS `published_items`,sum((case when (`ci`.`lifecycle_status` = 'pending_review') then 1 else 0 end)) AS `pending_review_items`,sum((case when (`ci`.`lifecycle_status` = 'restricted') then 1 else 0 end)) AS `restricted_items` from `content_items` `ci` where (`ci`.`deleted_at` is null) group by `ci`.`owner_id` */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;

--
-- Final view structure for view `v_user_effective_permissions`
--

/*!50001 DROP VIEW IF EXISTS `v_user_effective_permissions`*/;
/*!50001 SET @saved_cs_client          = @@character_set_client */;
/*!50001 SET @saved_cs_results         = @@character_set_results */;
/*!50001 SET @saved_col_connection     = @@collation_connection */;
/*!50001 SET character_set_client      = utf8mb4 */;
/*!50001 SET character_set_results     = utf8mb4 */;
/*!50001 SET collation_connection      = utf8mb4_unicode_ci */;
/*!50001 CREATE ALGORITHM=UNDEFINED */
/*!50013 DEFINER=`root`@`localhost` SQL SECURITY INVOKER */
/*!50001 VIEW `v_user_effective_permissions` AS select distinct `granted`.`user_id` AS `user_id`,`granted`.`permission_id` AS `permission_id`,`p`.`permission_key` AS `permission_key` from ((select `ur`.`user_id` AS `user_id`,`rp`.`permission_id` AS `permission_id` from (((`user_roles` `ur` join `roles` `r` on((`r`.`role_id` = `ur`.`role_id`))) join `role_permissions` `rp` on((`rp`.`role_id` = `r`.`role_id`))) join `users` `u` on((`u`.`user_id` = `ur`.`user_id`))) where ((`ur`.`revoked_at` is null) and ((`ur`.`expires_at` is null) or (`ur`.`expires_at` > utc_timestamp(6))) and (`u`.`account_status` = 'active')) union select `upo`.`user_id` AS `user_id`,`upo`.`permission_id` AS `permission_id` from (`user_permission_overrides` `upo` join `users` `u` on((`u`.`user_id` = `upo`.`user_id`))) where ((`upo`.`effect` = 'allow') and (`upo`.`revoked_at` is null) and ((`upo`.`expires_at` is null) or (`upo`.`expires_at` > utc_timestamp(6))) and (`u`.`account_status` = 'active'))) `granted` join `permissions` `p` on((`p`.`permission_id` = `granted`.`permission_id`))) where exists(select 1 from `user_permission_overrides` `deny_override` where ((`deny_override`.`user_id` = `granted`.`user_id`) and (`deny_override`.`permission_id` = `granted`.`permission_id`) and (`deny_override`.`effect` = 'deny') and (`deny_override`.`revoked_at` is null) and ((`deny_override`.`expires_at` is null) or (`deny_override`.`expires_at` > utc_timestamp(6))))) is false */;
/*!50001 SET character_set_client      = @saved_cs_client */;
/*!50001 SET character_set_results     = @saved_cs_results */;
/*!50001 SET collation_connection      = @saved_col_connection */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-07  2:31:36
