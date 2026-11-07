USE kui_club;

CREATE TABLE notifications (
  notification_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  notification_type VARCHAR(60) NOT NULL,
  title VARCHAR(240) NOT NULL,
  body VARCHAR(2000) NOT NULL,
  action_url VARCHAR(1000) NULL,
  source_type VARCHAR(60) NULL,
  source_id BIGINT UNSIGNED NULL,
  deduplication_key VARCHAR(180) NULL,
  priority VARCHAR(12) NOT NULL DEFAULT 'normal',
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  read_at DATETIME(6) NULL,
  archived_at DATETIME(6) NULL,
  PRIMARY KEY (notification_id),
  UNIQUE KEY uq_notifications_dedup (user_id, deduplication_key),
  KEY ix_notifications_user_inbox (user_id, read_at, archived_at, created_at),
  KEY ix_notifications_source (source_type, source_id),
  CONSTRAINT fk_notifications_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE RESTRICT,
  CONSTRAINT chk_notification_priority CHECK (priority IN ('low','normal','high','critical'))
) ENGINE=InnoDB;

CREATE TABLE notification_preferences (
  notification_preference_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NOT NULL,
  notification_type VARCHAR(60) NOT NULL,
  channel VARCHAR(16) NOT NULL,
  is_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (notification_preference_id),
  UNIQUE KEY uq_notification_preference (user_id, notification_type, channel),
  CONSTRAINT fk_notification_preferences_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
  CONSTRAINT chk_notification_channel CHECK (channel IN ('in_app','email','sms','push'))
) ENGINE=InnoDB;

CREATE TABLE notification_deliveries (
  notification_delivery_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  notification_id BIGINT UNSIGNED NOT NULL,
  channel VARCHAR(16) NOT NULL,
  attempt_no SMALLINT UNSIGNED NOT NULL DEFAULT 1,
  status VARCHAR(20) NOT NULL DEFAULT 'queued',
  scheduled_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  attempted_at DATETIME(6) NULL,
  sent_at DATETIME(6) NULL,
  provider_name VARCHAR(50) NULL,
  provider_message_id VARCHAR(180) NULL,
  error_code VARCHAR(100) NULL,
  error_message VARCHAR(1000) NULL,
  PRIMARY KEY (notification_delivery_id),
  UNIQUE KEY uq_notification_delivery_attempt (notification_id, channel, attempt_no),
  KEY ix_notification_deliveries_queue (status, scheduled_at),
  KEY ix_notification_deliveries_provider (provider_name, provider_message_id),
  CONSTRAINT fk_notification_deliveries_notification FOREIGN KEY (notification_id) REFERENCES notifications(notification_id) ON DELETE CASCADE,
  CONSTRAINT chk_notification_delivery_channel CHECK (channel IN ('in_app','email','sms','push')),
  CONSTRAINT chk_notification_delivery_status CHECK (status IN ('queued','processing','sent','delivered','failed','cancelled'))
) ENGINE=InnoDB;

CREATE TABLE content_reports (
  content_report_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  content_id BIGINT UNSIGNED NOT NULL,
  reported_by BIGINT UNSIGNED NOT NULL,
  reason_code VARCHAR(50) NOT NULL,
  details VARCHAR(2000) NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'submitted',
  assigned_to BIGINT UNSIGNED NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  assigned_at DATETIME(6) NULL,
  resolved_at DATETIME(6) NULL,
  active_reporter_id BIGINT UNSIGNED GENERATED ALWAYS AS (CASE WHEN status IN ('submitted','under_review') THEN reported_by ELSE NULL END) STORED,
  PRIMARY KEY (content_report_id),
  UNIQUE KEY uq_open_report_per_user (content_id, active_reporter_id),
  KEY ix_content_reports_queue (status, created_at),
  KEY ix_content_reports_content (content_id, status),
  KEY ix_content_reports_reporter (reported_by, created_at),
  CONSTRAINT fk_content_reports_content FOREIGN KEY (content_id) REFERENCES content_items(content_id) ON DELETE RESTRICT,
  CONSTRAINT fk_content_reports_reporter FOREIGN KEY (reported_by) REFERENCES users(user_id) ON DELETE RESTRICT,
  CONSTRAINT fk_content_reports_assignee FOREIGN KEY (assigned_to) REFERENCES users(user_id) ON DELETE SET NULL,
  CONSTRAINT chk_content_report_status CHECK (status IN ('submitted','under_review','resolved','dismissed','withdrawn')),
  CONSTRAINT chk_content_report_reason CHECK (reason_code IN ('copyright','spam','misinformation','harassment','personal_data','unsafe_file','incorrect_material','duplicate','other'))
) ENGINE=InnoDB;

CREATE TABLE moderation_actions (
  moderation_action_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  content_id BIGINT UNSIGNED NOT NULL,
  content_report_id BIGINT UNSIGNED NULL,
  actor_id BIGINT UNSIGNED NOT NULL,
  action VARCHAR(20) NOT NULL,
  previous_status VARCHAR(24) NULL,
  new_status VARCHAR(24) NULL,
  notes VARCHAR(2000) NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (moderation_action_id),
  KEY ix_moderation_actions_content (content_id, created_at),
  KEY ix_moderation_actions_report (content_report_id, created_at),
  CONSTRAINT fk_moderation_actions_content FOREIGN KEY (content_id) REFERENCES content_items(content_id) ON DELETE RESTRICT,
  CONSTRAINT fk_moderation_actions_report FOREIGN KEY (content_report_id) REFERENCES content_reports(content_report_id) ON DELETE SET NULL,
  CONSTRAINT fk_moderation_actions_actor FOREIGN KEY (actor_id) REFERENCES users(user_id) ON DELETE RESTRICT,
  CONSTRAINT chk_moderation_action CHECK (action IN ('approve','restrict','remove','restore','reject','hide','unhide'))
) ENGINE=InnoDB;

CREATE TABLE moderation_appeals (
  moderation_appeal_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  content_report_id BIGINT UNSIGNED NOT NULL,
  appellant_id BIGINT UNSIGNED NOT NULL,
  reason MEDIUMTEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'submitted',
  decided_by BIGINT UNSIGNED NULL,
  decision_note VARCHAR(2000) NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  decided_at DATETIME(6) NULL,
  active_appeal_flag TINYINT GENERATED ALWAYS AS (CASE WHEN status IN ('submitted','under_review') THEN 1 ELSE NULL END) STORED,
  PRIMARY KEY (moderation_appeal_id),
  UNIQUE KEY uq_one_open_appeal_per_report (content_report_id, active_appeal_flag),
  KEY ix_moderation_appeals_queue (status, created_at),
  KEY ix_moderation_appeals_appellant (appellant_id, created_at),
  CONSTRAINT fk_moderation_appeals_report FOREIGN KEY (content_report_id) REFERENCES content_reports(content_report_id) ON DELETE RESTRICT,
  CONSTRAINT fk_moderation_appeals_appellant FOREIGN KEY (appellant_id) REFERENCES users(user_id) ON DELETE RESTRICT,
  CONSTRAINT fk_moderation_appeals_decider FOREIGN KEY (decided_by) REFERENCES users(user_id) ON DELETE SET NULL,
  CONSTRAINT chk_moderation_appeal_status CHECK (status IN ('submitted','under_review','upheld','overturned','withdrawn'))
) ENGINE=InnoDB;

-- Append-only audit trail. Actor is populated by the API connection using SET @kui_actor_user_id.
CREATE TABLE audit_logs (
  audit_log_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  actor_user_id BIGINT UNSIGNED NULL,
  action_key VARCHAR(100) NOT NULL,
  entity_type VARCHAR(80) NOT NULL,
  entity_id VARCHAR(100) NOT NULL,
  before_data JSON NULL,
  after_data JSON NULL,
  request_id VARCHAR(100) NULL,
  ip_address VARBINARY(16) NULL,
  user_agent_hash CHAR(64) NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (audit_log_id),
  KEY ix_audit_entity (entity_type, entity_id, created_at),
  KEY ix_audit_actor (actor_user_id, created_at),
  KEY ix_audit_action (action_key, created_at),
  KEY ix_audit_request (request_id),
  CONSTRAINT fk_audit_actor FOREIGN KEY (actor_user_id) REFERENCES users(user_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE outbox_events (
  outbox_event_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  event_key VARCHAR(120) NOT NULL,
  aggregate_type VARCHAR(80) NOT NULL,
  aggregate_id VARCHAR(100) NOT NULL,
  event_payload JSON NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  occurred_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  available_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  claimed_at DATETIME(6) NULL,
  claimed_by VARCHAR(120) NULL,
  processed_at DATETIME(6) NULL,
  attempts SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  last_error VARCHAR(2000) NULL,
  PRIMARY KEY (outbox_event_id),
  UNIQUE KEY uq_outbox_event_key (event_key),
  KEY ix_outbox_ready (status, available_at, outbox_event_id),
  KEY ix_outbox_aggregate (aggregate_type, aggregate_id, occurred_at),
  CONSTRAINT chk_outbox_status CHECK (status IN ('pending','processing','processed','failed','dead_letter'))
) ENGINE=InnoDB;

CREATE TABLE api_idempotency_keys (
  idempotency_record_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  actor_user_id BIGINT UNSIGNED NULL,
  idempotency_key VARCHAR(160) NOT NULL,
  request_hash CHAR(64) NOT NULL,
  response_status SMALLINT UNSIGNED NULL,
  response_body JSON NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  expires_at DATETIME(6) NOT NULL,
  PRIMARY KEY (idempotency_record_id),
  UNIQUE KEY uq_api_idempotency_actor_key (actor_user_id, idempotency_key),
  KEY ix_api_idempotency_expiry (expires_at),
  CONSTRAINT fk_api_idempotency_actor FOREIGN KEY (actor_user_id) REFERENCES users(user_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE security_events (
  security_event_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NULL,
  event_type VARCHAR(60) NOT NULL,
  outcome VARCHAR(20) NOT NULL,
  ip_address VARBINARY(16) NULL,
  user_agent_hash CHAR(64) NULL,
  metadata JSON NULL,
  occurred_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (security_event_id),
  KEY ix_security_events_user (user_id, occurred_at),
  KEY ix_security_events_type (event_type, outcome, occurred_at),
  CONSTRAINT fk_security_events_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE SET NULL,
  CONSTRAINT chk_security_event_outcome CHECK (outcome IN ('success','failure','blocked','challenged'))
) ENGINE=InnoDB;
