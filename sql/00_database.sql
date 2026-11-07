-- KUI Club Website Platform - MySQL production schema
-- Target: MySQL 8.4 LTS, InnoDB, utf8mb4, UTC timestamps.
-- Run with an administrative deployment account. Do not expose this account to the application.

CREATE DATABASE IF NOT EXISTS kui_club
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;
USE kui_club;
SET NAMES utf8mb4 COLLATE utf8mb4_0900_ai_ci;
SET time_zone = '+00:00';

-- Deployment marker. The application must not read or write secrets here.
CREATE TABLE IF NOT EXISTS schema_versions (
  version_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  version_name VARCHAR(100) NOT NULL,
  checksum_sha256 CHAR(64) NULL,
  installed_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  installed_by VARCHAR(128) NOT NULL DEFAULT 'deployment',
  PRIMARY KEY (version_id),
  UNIQUE KEY uq_schema_versions_name (version_name)
) ENGINE=InnoDB;
