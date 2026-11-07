USE kui_club;

-- One common content identity and lifecycle record; subtype tables hold domain-specific columns.
CREATE TABLE content_items (
  content_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  owner_id BIGINT UNSIGNED NOT NULL,
  content_type VARCHAR(32) NOT NULL,
  lifecycle_status VARCHAR(24) NOT NULL DEFAULT 'draft',
  visibility VARCHAR(20) NOT NULL DEFAULT 'public',
  title_search VARCHAR(300) NULL COMMENT 'Denormalized searchable title; maintained by the application.',
  published_at DATETIME(6) NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  deleted_at DATETIME(6) NULL,
  PRIMARY KEY (content_id),
  KEY ix_content_owner_type (owner_id, content_type, created_at),
  KEY ix_content_publication (content_type, lifecycle_status, visibility, published_at),
  KEY ix_content_status_updated (lifecycle_status, updated_at),
  CONSTRAINT fk_content_items_owner FOREIGN KEY (owner_id) REFERENCES users(user_id) ON DELETE RESTRICT,
  CONSTRAINT chk_content_type CHECK (content_type IN ('academic_resource','project','project_idea','question','answer','project_comment','discussion_comment','discussion_thread','discussion_post')),
  CONSTRAINT chk_content_status CHECK (lifecycle_status IN ('draft','pending_review','published','restricted','removed','archived')),
  CONSTRAINT chk_content_visibility CHECK (visibility IN ('public','members','group','private','unlisted')),
  CONSTRAINT chk_content_published_timestamp CHECK (lifecycle_status <> 'published' OR published_at IS NOT NULL)
) ENGINE=InnoDB;

CREATE TABLE tags (
  tag_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  tag_name VARCHAR(80) NOT NULL,
  tag_slug VARCHAR(100) NOT NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (tag_id),
  UNIQUE KEY uq_tags_name (tag_name),
  UNIQUE KEY uq_tags_slug (tag_slug)
) ENGINE=InnoDB;

CREATE TABLE content_tags (
  content_id BIGINT UNSIGNED NOT NULL,
  tag_id BIGINT UNSIGNED NOT NULL,
  tagged_by BIGINT UNSIGNED NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (content_id, tag_id),
  KEY ix_content_tags_tag (tag_id, content_id),
  CONSTRAINT fk_content_tags_content FOREIGN KEY (content_id) REFERENCES content_items(content_id) ON DELETE CASCADE,
  CONSTRAINT fk_content_tags_tag FOREIGN KEY (tag_id) REFERENCES tags(tag_id) ON DELETE RESTRICT,
  CONSTRAINT fk_content_tags_actor FOREIGN KEY (tagged_by) REFERENCES users(user_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- File bytes live in private object storage. This table stores metadata and object keys only.
CREATE TABLE content_attachments (
  attachment_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  content_id BIGINT UNSIGNED NOT NULL,
  uploaded_by BIGINT UNSIGNED NOT NULL,
  storage_provider VARCHAR(40) NOT NULL,
  storage_key VARCHAR(700) NOT NULL,
  original_filename VARCHAR(255) NOT NULL,
  mime_type VARCHAR(150) NOT NULL,
  file_extension VARCHAR(20) NULL,
  byte_size BIGINT UNSIGNED NOT NULL,
  checksum_sha256 CHAR(64) NOT NULL,
  media_role VARCHAR(30) NOT NULL DEFAULT 'document',
  scan_status VARCHAR(20) NOT NULL DEFAULT 'pending',
  storage_status VARCHAR(20) NOT NULL DEFAULT 'uploading',
  is_primary BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  uploaded_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  scanned_at DATETIME(6) NULL,
  deleted_at DATETIME(6) NULL,
  PRIMARY KEY (attachment_id),
  UNIQUE KEY uq_content_attachment_storage (storage_provider, storage_key),
  KEY ix_content_attachments_content (content_id, media_role, sort_order),
  KEY ix_content_attachments_scan (scan_status, storage_status, uploaded_at),
  CONSTRAINT fk_content_attachments_content FOREIGN KEY (content_id) REFERENCES content_items(content_id) ON DELETE CASCADE,
  CONSTRAINT fk_content_attachments_uploader FOREIGN KEY (uploaded_by) REFERENCES users(user_id) ON DELETE RESTRICT,
  CONSTRAINT chk_attachment_size CHECK (byte_size > 0),
  CONSTRAINT chk_attachment_scan_status CHECK (scan_status IN ('pending','clean','quarantined','failed','not_required')),
  CONSTRAINT chk_attachment_storage_status CHECK (storage_status IN ('uploading','available','deleted','failed')),
  CONSTRAINT chk_attachment_media_role CHECK (media_role IN ('document','image','video','thumbnail','archive','other'))
) ENGINE=InnoDB;

CREATE TABLE resource_categories (
  category_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  category_key VARCHAR(60) NOT NULL,
  category_name VARCHAR(120) NOT NULL,
  description VARCHAR(500) NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order SMALLINT NOT NULL DEFAULT 0,
  PRIMARY KEY (category_id),
  UNIQUE KEY uq_resource_categories_key (category_key),
  UNIQUE KEY uq_resource_categories_name (category_name)
) ENGINE=InnoDB;

CREATE TABLE academic_terms (
  academic_term_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  term_code VARCHAR(40) NOT NULL,
  term_name VARCHAR(120) NOT NULL,
  academic_year VARCHAR(20) NOT NULL,
  starts_on DATE NOT NULL,
  ends_on DATE NOT NULL,
  is_current BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (academic_term_id),
  UNIQUE KEY uq_academic_terms_code (term_code),
  KEY ix_academic_terms_dates (starts_on, ends_on),
  CONSTRAINT chk_academic_term_dates CHECK (ends_on >= starts_on)
) ENGINE=InnoDB;

CREATE TABLE course_units (
  course_unit_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  department_id BIGINT UNSIGNED NOT NULL,
  course_code VARCHAR(40) NOT NULL,
  unit_name VARCHAR(180) NOT NULL,
  academic_level VARCHAR(60) NULL,
  description VARCHAR(1000) NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (course_unit_id),
  UNIQUE KEY uq_course_units_department_code (department_id, course_code),
  KEY ix_course_units_name (unit_name),
  CONSTRAINT fk_course_units_department FOREIGN KEY (department_id) REFERENCES departments(department_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE academic_resources (
  content_id BIGINT UNSIGNED NOT NULL,
  category_id BIGINT UNSIGNED NOT NULL,
  course_unit_id BIGINT UNSIGNED NULL,
  academic_term_id BIGINT UNSIGNED NULL,
  title VARCHAR(300) NOT NULL,
  description TEXT NULL,
  resource_type VARCHAR(40) NOT NULL,
  publication_year SMALLINT UNSIGNED NULL,
  external_url VARCHAR(1000) NULL,
  sharing_policy VARCHAR(24) NOT NULL DEFAULT 'club_approved',
  copyright_note VARCHAR(1000) NULL,
  PRIMARY KEY (content_id),
  FULLTEXT KEY ft_academic_resources_title_desc (title, description),
  KEY ix_academic_resources_category (category_id, resource_type),
  KEY ix_academic_resources_course (course_unit_id, academic_term_id),
  CONSTRAINT fk_academic_resources_content FOREIGN KEY (content_id) REFERENCES content_items(content_id) ON DELETE CASCADE,
  CONSTRAINT fk_academic_resources_category FOREIGN KEY (category_id) REFERENCES resource_categories(category_id) ON DELETE RESTRICT,
  CONSTRAINT fk_academic_resources_course FOREIGN KEY (course_unit_id) REFERENCES course_units(course_unit_id) ON DELETE SET NULL,
  CONSTRAINT fk_academic_resources_term FOREIGN KEY (academic_term_id) REFERENCES academic_terms(academic_term_id) ON DELETE SET NULL,
  CONSTRAINT chk_academic_resource_type CHECK (resource_type IN ('lecture_note','past_paper','journal','tutorial','practical','video_tutorial','reference','other')),
  CONSTRAINT chk_academic_resource_sharing CHECK (sharing_policy IN ('club_approved','author_owned','licensed','restricted')),
  CONSTRAINT chk_academic_resource_source CHECK (external_url IS NOT NULL OR description IS NOT NULL OR title <> '')
) ENGINE=InnoDB;

CREATE TABLE academic_resource_versions (
  resource_version_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  content_id BIGINT UNSIGNED NOT NULL,
  version_no INT UNSIGNED NOT NULL,
  attachment_id BIGINT UNSIGNED NULL,
  external_url VARCHAR(1000) NULL,
  change_summary VARCHAR(1000) NULL,
  uploaded_by BIGINT UNSIGNED NOT NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (resource_version_id),
  UNIQUE KEY uq_resource_version_number (content_id, version_no),
  KEY ix_resource_versions_attachment (attachment_id),
  CONSTRAINT fk_resource_versions_resource FOREIGN KEY (content_id) REFERENCES academic_resources(content_id) ON DELETE CASCADE,
  CONSTRAINT fk_resource_versions_attachment FOREIGN KEY (attachment_id) REFERENCES content_attachments(attachment_id) ON DELETE RESTRICT,
  CONSTRAINT fk_resource_versions_uploader FOREIGN KEY (uploaded_by) REFERENCES users(user_id) ON DELETE RESTRICT,
  CONSTRAINT chk_resource_version_source CHECK (attachment_id IS NOT NULL OR external_url IS NOT NULL)
) ENGINE=InnoDB;

CREATE TABLE technologies (
  technology_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  technology_name VARCHAR(100) NOT NULL,
  technology_slug VARCHAR(120) NOT NULL,
  technology_category VARCHAR(60) NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (technology_id),
  UNIQUE KEY uq_technologies_name (technology_name),
  UNIQUE KEY uq_technologies_slug (technology_slug)
) ENGINE=InnoDB;

CREATE TABLE projects (
  content_id BIGINT UNSIGNED NOT NULL,
  project_title VARCHAR(300) NOT NULL,
  short_description VARCHAR(1000) NULL,
  full_description MEDIUMTEXT NULL,
  source_code_url VARCHAR(1000) NULL,
  demonstration_url VARCHAR(1000) NULL,
  collaboration_open BOOLEAN NOT NULL DEFAULT FALSE,
  seeking_testers BOOLEAN NOT NULL DEFAULT FALSE,
  project_status VARCHAR(24) NOT NULL DEFAULT 'showcase',
  completed_at DATETIME(6) NULL,
  PRIMARY KEY (content_id),
  FULLTEXT KEY ft_projects_title_desc (project_title, short_description, full_description),
  KEY ix_projects_collaboration (collaboration_open, seeking_testers, project_status),
  CONSTRAINT fk_projects_content FOREIGN KEY (content_id) REFERENCES content_items(content_id) ON DELETE CASCADE,
  CONSTRAINT chk_project_status CHECK (project_status IN ('showcase','prototype','in_progress','completed','archived'))
) ENGINE=InnoDB;

CREATE TABLE project_technologies (
  project_id BIGINT UNSIGNED NOT NULL,
  technology_id BIGINT UNSIGNED NOT NULL,
  proficiency_note VARCHAR(300) NULL,
  PRIMARY KEY (project_id, technology_id),
  KEY ix_project_technologies_technology (technology_id, project_id),
  CONSTRAINT fk_project_technologies_project FOREIGN KEY (project_id) REFERENCES projects(content_id) ON DELETE CASCADE,
  CONSTRAINT fk_project_technologies_technology FOREIGN KEY (technology_id) REFERENCES technologies(technology_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE project_media (
  project_media_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  project_id BIGINT UNSIGNED NOT NULL,
  attachment_id BIGINT UNSIGNED NOT NULL,
  caption VARCHAR(300) NULL,
  sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  PRIMARY KEY (project_media_id),
  UNIQUE KEY uq_project_media_attachment (attachment_id),
  KEY ix_project_media_order (project_id, sort_order),
  CONSTRAINT fk_project_media_project FOREIGN KEY (project_id) REFERENCES projects(content_id) ON DELETE CASCADE,
  CONSTRAINT fk_project_media_attachment FOREIGN KEY (attachment_id) REFERENCES content_attachments(attachment_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE project_comments (
  content_id BIGINT UNSIGNED NOT NULL,
  project_id BIGINT UNSIGNED NOT NULL,
  parent_comment_id BIGINT UNSIGNED NULL,
  body TEXT NOT NULL,
  edited_at DATETIME(6) NULL,
  PRIMARY KEY (content_id),
  FULLTEXT KEY ft_project_comments_body (body),
  KEY ix_project_comments_project (project_id, content_id),
  KEY ix_project_comments_parent (parent_comment_id),
  CONSTRAINT fk_project_comments_content FOREIGN KEY (content_id) REFERENCES content_items(content_id) ON DELETE CASCADE,
  CONSTRAINT fk_project_comments_project FOREIGN KEY (project_id) REFERENCES projects(content_id) ON DELETE CASCADE,
  CONSTRAINT fk_project_comments_parent FOREIGN KEY (parent_comment_id) REFERENCES project_comments(content_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE project_ratings (
  rating_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  project_id BIGINT UNSIGNED NOT NULL,
  rater_id BIGINT UNSIGNED NOT NULL,
  score TINYINT UNSIGNED NOT NULL,
  feedback VARCHAR(2000) NULL,
  rating_status VARCHAR(16) NOT NULL DEFAULT 'active',
  active_project_id BIGINT UNSIGNED GENERATED ALWAYS AS (CASE WHEN rating_status = 'active' THEN project_id ELSE NULL END) STORED,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  PRIMARY KEY (rating_id),
  UNIQUE KEY uq_project_ratings_one_active (active_project_id, rater_id),
  KEY ix_project_ratings_project_status (project_id, rating_status),
  CONSTRAINT fk_project_ratings_project FOREIGN KEY (project_id) REFERENCES projects(content_id) ON DELETE CASCADE,
  CONSTRAINT fk_project_ratings_user FOREIGN KEY (rater_id) REFERENCES users(user_id) ON DELETE RESTRICT,
  CONSTRAINT chk_project_rating_score CHECK (score BETWEEN 1 AND 5),
  CONSTRAINT chk_project_rating_status CHECK (rating_status IN ('active','hidden','withdrawn'))
) ENGINE=InnoDB;
