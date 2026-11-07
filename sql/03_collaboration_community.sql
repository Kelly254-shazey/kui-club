USE kui_club;

CREATE TABLE skills (
  skill_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  skill_name VARCHAR(100) NOT NULL,
  skill_slug VARCHAR(120) NOT NULL,
  skill_category VARCHAR(60) NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (skill_id),
  UNIQUE KEY uq_skills_name (skill_name),
  UNIQUE KEY uq_skills_slug (skill_slug)
) ENGINE=InnoDB;

CREATE TABLE project_ideas (
  content_id BIGINT UNSIGNED NOT NULL,
  idea_title VARCHAR(300) NOT NULL,
  problem_statement MEDIUMTEXT NOT NULL,
  proposed_solution MEDIUMTEXT NOT NULL,
  description MEDIUMTEXT NULL,
  collaboration_status VARCHAR(24) NOT NULL DEFAULT 'open',
  desired_team_size SMALLINT UNSIGNED NULL,
  PRIMARY KEY (content_id),
  FULLTEXT KEY ft_project_ideas (idea_title, problem_statement, proposed_solution, description),
  KEY ix_project_ideas_collaboration_status (collaboration_status),
  CONSTRAINT fk_project_ideas_content FOREIGN KEY (content_id) REFERENCES content_items(content_id) ON DELETE CASCADE,
  CONSTRAINT chk_project_ideas_status CHECK (collaboration_status IN ('open','in_progress','paused','completed')),
  CONSTRAINT chk_project_ideas_team_size CHECK (desired_team_size IS NULL OR desired_team_size > 0)
) ENGINE=InnoDB;

CREATE TABLE idea_required_skills (
  idea_id BIGINT UNSIGNED NOT NULL,
  skill_id BIGINT UNSIGNED NOT NULL,
  required_level VARCHAR(20) NULL,
  is_mandatory BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (idea_id, skill_id),
  KEY ix_idea_required_skills_skill (skill_id, idea_id),
  CONSTRAINT fk_idea_required_skills_idea FOREIGN KEY (idea_id) REFERENCES project_ideas(content_id) ON DELETE CASCADE,
  CONSTRAINT fk_idea_required_skills_skill FOREIGN KEY (skill_id) REFERENCES skills(skill_id) ON DELETE RESTRICT,
  CONSTRAINT chk_idea_skill_level CHECK (required_level IS NULL OR required_level IN ('beginner','intermediate','advanced','expert'))
) ENGINE=InnoDB;

CREATE TABLE idea_technologies (
  idea_id BIGINT UNSIGNED NOT NULL,
  technology_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (idea_id, technology_id),
  KEY ix_idea_technologies_technology (technology_id, idea_id),
  CONSTRAINT fk_idea_technologies_idea FOREIGN KEY (idea_id) REFERENCES project_ideas(content_id) ON DELETE CASCADE,
  CONSTRAINT fk_idea_technologies_technology FOREIGN KEY (technology_id) REFERENCES technologies(technology_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE collaboration_requests (
  collaboration_request_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  idea_id BIGINT UNSIGNED NOT NULL,
  requester_id BIGINT UNSIGNED NOT NULL,
  request_message VARCHAR(2000) NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  reviewed_by BIGINT UNSIGNED NULL,
  requested_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  responded_at DATETIME(6) NULL,
  active_requester_id BIGINT UNSIGNED GENERATED ALWAYS AS (CASE WHEN status = 'pending' THEN requester_id ELSE NULL END) STORED,
  PRIMARY KEY (collaboration_request_id),
  UNIQUE KEY uq_collaboration_pending_per_user (idea_id, active_requester_id),
  KEY ix_collaboration_requests_idea_status (idea_id, status, requested_at),
  KEY ix_collaboration_requests_requester (requester_id, status),
  CONSTRAINT fk_collaboration_requests_idea FOREIGN KEY (idea_id) REFERENCES project_ideas(content_id) ON DELETE CASCADE,
  CONSTRAINT fk_collaboration_requests_requester FOREIGN KEY (requester_id) REFERENCES users(user_id) ON DELETE RESTRICT,
  CONSTRAINT fk_collaboration_requests_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(user_id) ON DELETE SET NULL,
  CONSTRAINT chk_collaboration_request_status CHECK (status IN ('pending','accepted','rejected','withdrawn','cancelled')),
  CONSTRAINT chk_collaboration_request_response CHECK ((status = 'pending' AND responded_at IS NULL) OR status <> 'pending')
) ENGINE=InnoDB;

CREATE TABLE idea_invitations (
  invitation_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  idea_id BIGINT UNSIGNED NOT NULL,
  invited_user_id BIGINT UNSIGNED NOT NULL,
  invited_by BIGINT UNSIGNED NOT NULL,
  invitation_message VARCHAR(1500) NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  invited_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  responded_at DATETIME(6) NULL,
  active_invited_user_id BIGINT UNSIGNED GENERATED ALWAYS AS (CASE WHEN status = 'pending' THEN invited_user_id ELSE NULL END) STORED,
  PRIMARY KEY (invitation_id),
  UNIQUE KEY uq_idea_pending_invitation (idea_id, active_invited_user_id),
  KEY ix_idea_invitations_user (invited_user_id, status, invited_at),
  CONSTRAINT fk_idea_invitations_idea FOREIGN KEY (idea_id) REFERENCES project_ideas(content_id) ON DELETE CASCADE,
  CONSTRAINT fk_idea_invitations_invited_user FOREIGN KEY (invited_user_id) REFERENCES users(user_id) ON DELETE RESTRICT,
  CONSTRAINT fk_idea_invitations_inviter FOREIGN KEY (invited_by) REFERENCES users(user_id) ON DELETE RESTRICT,
  CONSTRAINT chk_idea_invitation_status CHECK (status IN ('pending','accepted','declined','revoked','expired'))
) ENGINE=InnoDB;

CREATE TABLE idea_collaborators (
  idea_collaborator_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  idea_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  source_request_id BIGINT UNSIGNED NULL,
  source_invitation_id BIGINT UNSIGNED NULL,
  collaborator_role VARCHAR(80) NULL,
  status VARCHAR(16) NOT NULL DEFAULT 'active',
  joined_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  left_at DATETIME(6) NULL,
  active_user_id BIGINT UNSIGNED GENERATED ALWAYS AS (CASE WHEN status = 'active' THEN user_id ELSE NULL END) STORED,
  PRIMARY KEY (idea_collaborator_id),
  UNIQUE KEY uq_idea_active_collaborator (idea_id, active_user_id),
  KEY ix_idea_collaborators_user (user_id, status),
  CONSTRAINT fk_idea_collaborators_idea FOREIGN KEY (idea_id) REFERENCES project_ideas(content_id) ON DELETE CASCADE,
  CONSTRAINT fk_idea_collaborators_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE RESTRICT,
  CONSTRAINT fk_idea_collaborators_request FOREIGN KEY (source_request_id) REFERENCES collaboration_requests(collaboration_request_id) ON DELETE SET NULL,
  CONSTRAINT fk_idea_collaborators_invitation FOREIGN KEY (source_invitation_id) REFERENCES idea_invitations(invitation_id) ON DELETE SET NULL,
  CONSTRAINT chk_idea_collaborator_status CHECK (status IN ('active','left','removed'))
) ENGINE=InnoDB;

CREATE TABLE question_categories (
  question_category_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  category_key VARCHAR(60) NOT NULL,
  category_name VARCHAR(120) NOT NULL,
  description VARCHAR(500) NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  PRIMARY KEY (question_category_id),
  UNIQUE KEY uq_question_categories_key (category_key),
  UNIQUE KEY uq_question_categories_name (category_name)
) ENGINE=InnoDB;

CREATE TABLE questions (
  content_id BIGINT UNSIGNED NOT NULL,
  question_category_id BIGINT UNSIGNED NOT NULL,
  course_unit_id BIGINT UNSIGNED NULL,
  question_title VARCHAR(300) NOT NULL,
  question_body MEDIUMTEXT NOT NULL,
  accepted_answer_id BIGINT UNSIGNED NULL,
  PRIMARY KEY (content_id),
  FULLTEXT KEY ft_questions (question_title, question_body),
  KEY ix_questions_category (question_category_id, content_id),
  KEY ix_questions_course (course_unit_id, content_id),
  CONSTRAINT fk_questions_content FOREIGN KEY (content_id) REFERENCES content_items(content_id) ON DELETE CASCADE,
  CONSTRAINT fk_questions_category FOREIGN KEY (question_category_id) REFERENCES question_categories(question_category_id) ON DELETE RESTRICT,
  CONSTRAINT fk_questions_course FOREIGN KEY (course_unit_id) REFERENCES course_units(course_unit_id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE answers (
  content_id BIGINT UNSIGNED NOT NULL,
  question_id BIGINT UNSIGNED NOT NULL,
  is_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  accepted_at DATETIME(6) NULL,
  answer_body MEDIUMTEXT NOT NULL,
  PRIMARY KEY (content_id),
  FULLTEXT KEY ft_answers_body (answer_body),
  KEY ix_answers_question (question_id, is_accepted, content_id),
  CONSTRAINT fk_answers_content FOREIGN KEY (content_id) REFERENCES content_items(content_id) ON DELETE CASCADE,
  CONSTRAINT fk_answers_question FOREIGN KEY (question_id) REFERENCES questions(content_id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- A comment targets exactly one question or answer (enforced by CHECK).
CREATE TABLE discussion_comments (
  content_id BIGINT UNSIGNED NOT NULL,
  question_id BIGINT UNSIGNED NULL,
  answer_id BIGINT UNSIGNED NULL,
  parent_comment_id BIGINT UNSIGNED NULL,
  comment_body TEXT NOT NULL,
  edited_at DATETIME(6) NULL,
  PRIMARY KEY (content_id),
  FULLTEXT KEY ft_discussion_comments_body (comment_body),
  KEY ix_discussion_comments_question (question_id, content_id),
  KEY ix_discussion_comments_answer (answer_id, content_id),
  KEY ix_discussion_comments_parent (parent_comment_id),
  CONSTRAINT fk_discussion_comments_content FOREIGN KEY (content_id) REFERENCES content_items(content_id) ON DELETE CASCADE,
  CONSTRAINT fk_discussion_comments_question FOREIGN KEY (question_id) REFERENCES questions(content_id) ON DELETE RESTRICT,
  CONSTRAINT fk_discussion_comments_answer FOREIGN KEY (answer_id) REFERENCES answers(content_id) ON DELETE RESTRICT,
  CONSTRAINT fk_discussion_comments_parent FOREIGN KEY (parent_comment_id) REFERENCES discussion_comments(content_id) ON DELETE SET NULL,
  CONSTRAINT chk_discussion_comment_target CHECK ((question_id IS NOT NULL AND answer_id IS NULL) OR (question_id IS NULL AND answer_id IS NOT NULL))
) ENGINE=InnoDB;

CREATE TABLE coding_groups (
  group_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  created_by BIGINT UNSIGNED NOT NULL,
  leader_id BIGINT UNSIGNED NOT NULL,
  group_name VARCHAR(180) NOT NULL,
  slug VARCHAR(200) NOT NULL,
  objective MEDIUMTEXT NOT NULL,
  description MEDIUMTEXT NULL,
  team_size_limit SMALLINT UNSIGNED NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'recruiting',
  visibility VARCHAR(16) NOT NULL DEFAULT 'public',
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  closed_at DATETIME(6) NULL,
  PRIMARY KEY (group_id),
  UNIQUE KEY uq_coding_groups_slug (slug),
  FULLTEXT KEY ft_coding_groups (group_name, objective, description),
  KEY ix_coding_groups_discovery (status, visibility, created_at),
  KEY ix_coding_groups_leader (leader_id, status),
  CONSTRAINT fk_coding_groups_creator FOREIGN KEY (created_by) REFERENCES users(user_id) ON DELETE RESTRICT,
  CONSTRAINT fk_coding_groups_leader FOREIGN KEY (leader_id) REFERENCES users(user_id) ON DELETE RESTRICT,
  CONSTRAINT chk_coding_group_size CHECK (team_size_limit > 0),
  CONSTRAINT chk_coding_group_status CHECK (status IN ('recruiting','full','closed')),
  CONSTRAINT chk_coding_group_visibility CHECK (visibility IN ('public','members','private'))
) ENGINE=InnoDB;

CREATE TABLE group_required_skills (
  group_id BIGINT UNSIGNED NOT NULL,
  skill_id BIGINT UNSIGNED NOT NULL,
  required_level VARCHAR(20) NULL,
  is_mandatory BOOLEAN NOT NULL DEFAULT FALSE,
  PRIMARY KEY (group_id, skill_id),
  KEY ix_group_required_skills_skill (skill_id, group_id),
  CONSTRAINT fk_group_required_skills_group FOREIGN KEY (group_id) REFERENCES coding_groups(group_id) ON DELETE CASCADE,
  CONSTRAINT fk_group_required_skills_skill FOREIGN KEY (skill_id) REFERENCES skills(skill_id) ON DELETE RESTRICT,
  CONSTRAINT chk_group_skill_level CHECK (required_level IS NULL OR required_level IN ('beginner','intermediate','advanced','expert'))
) ENGINE=InnoDB;

CREATE TABLE group_technologies (
  group_id BIGINT UNSIGNED NOT NULL,
  technology_id BIGINT UNSIGNED NOT NULL,
  PRIMARY KEY (group_id, technology_id),
  KEY ix_group_technologies_technology (technology_id, group_id),
  CONSTRAINT fk_group_technologies_group FOREIGN KEY (group_id) REFERENCES coding_groups(group_id) ON DELETE CASCADE,
  CONSTRAINT fk_group_technologies_technology FOREIGN KEY (technology_id) REFERENCES technologies(technology_id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE group_join_requests (
  group_join_request_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  group_id BIGINT UNSIGNED NOT NULL,
  requester_id BIGINT UNSIGNED NOT NULL,
  request_message VARCHAR(1500) NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  reviewed_by BIGINT UNSIGNED NULL,
  requested_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  responded_at DATETIME(6) NULL,
  active_requester_id BIGINT UNSIGNED GENERATED ALWAYS AS (CASE WHEN status = 'pending' THEN requester_id ELSE NULL END) STORED,
  PRIMARY KEY (group_join_request_id),
  UNIQUE KEY uq_group_pending_request (group_id, active_requester_id),
  KEY ix_group_join_requests_queue (group_id, status, requested_at),
  KEY ix_group_join_requests_user (requester_id, status),
  CONSTRAINT fk_group_join_requests_group FOREIGN KEY (group_id) REFERENCES coding_groups(group_id) ON DELETE CASCADE,
  CONSTRAINT fk_group_join_requests_requester FOREIGN KEY (requester_id) REFERENCES users(user_id) ON DELETE RESTRICT,
  CONSTRAINT fk_group_join_requests_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(user_id) ON DELETE SET NULL,
  CONSTRAINT chk_group_join_request_status CHECK (status IN ('pending','accepted','rejected','withdrawn','cancelled'))
) ENGINE=InnoDB;

CREATE TABLE group_members (
  group_member_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  group_id BIGINT UNSIGNED NOT NULL,
  user_id BIGINT UNSIGNED NOT NULL,
  member_role VARCHAR(24) NOT NULL DEFAULT 'member',
  status VARCHAR(16) NOT NULL DEFAULT 'active',
  joined_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  left_at DATETIME(6) NULL,
  added_by BIGINT UNSIGNED NULL,
  active_user_id BIGINT UNSIGNED GENERATED ALWAYS AS (CASE WHEN status = 'active' THEN user_id ELSE NULL END) STORED,
  PRIMARY KEY (group_member_id),
  UNIQUE KEY uq_group_active_member (group_id, active_user_id),
  KEY ix_group_members_user (user_id, status),
  CONSTRAINT fk_group_members_group FOREIGN KEY (group_id) REFERENCES coding_groups(group_id) ON DELETE CASCADE,
  CONSTRAINT fk_group_members_user FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE RESTRICT,
  CONSTRAINT fk_group_members_added_by FOREIGN KEY (added_by) REFERENCES users(user_id) ON DELETE SET NULL,
  CONSTRAINT chk_group_member_role CHECK (member_role IN ('leader','co_leader','member')),
  CONSTRAINT chk_group_member_status CHECK (status IN ('active','left','removed'))
) ENGINE=InnoDB;

CREATE TABLE discussion_threads (
  content_id BIGINT UNSIGNED NOT NULL,
  thread_type VARCHAR(16) NOT NULL DEFAULT 'forum',
  group_id BIGINT UNSIGNED NULL,
  project_id BIGINT UNSIGNED NULL,
  thread_title VARCHAR(300) NOT NULL,
  thread_description MEDIUMTEXT NULL,
  is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
  locked_at DATETIME(6) NULL,
  PRIMARY KEY (content_id),
  FULLTEXT KEY ft_discussion_threads (thread_title, thread_description),
  KEY ix_discussion_threads_type_created (thread_type, content_id),
  KEY ix_discussion_threads_group (group_id, content_id),
  KEY ix_discussion_threads_project (project_id, content_id),
  CONSTRAINT fk_discussion_threads_content FOREIGN KEY (content_id) REFERENCES content_items(content_id) ON DELETE CASCADE,
  CONSTRAINT fk_discussion_threads_group FOREIGN KEY (group_id) REFERENCES coding_groups(group_id) ON DELETE RESTRICT,
  CONSTRAINT fk_discussion_threads_project FOREIGN KEY (project_id) REFERENCES projects(content_id) ON DELETE RESTRICT,
  CONSTRAINT chk_discussion_thread_type CHECK ((thread_type = 'forum' AND group_id IS NULL AND project_id IS NULL) OR (thread_type = 'group' AND group_id IS NOT NULL AND project_id IS NULL) OR (thread_type = 'project' AND project_id IS NOT NULL AND group_id IS NULL))
) ENGINE=InnoDB;

CREATE TABLE discussion_posts (
  content_id BIGINT UNSIGNED NOT NULL,
  thread_id BIGINT UNSIGNED NOT NULL,
  parent_post_id BIGINT UNSIGNED NULL,
  post_body MEDIUMTEXT NOT NULL,
  edited_at DATETIME(6) NULL,
  PRIMARY KEY (content_id),
  FULLTEXT KEY ft_discussion_posts_body (post_body),
  KEY ix_discussion_posts_thread (thread_id, content_id),
  KEY ix_discussion_posts_parent (parent_post_id),
  CONSTRAINT fk_discussion_posts_content FOREIGN KEY (content_id) REFERENCES content_items(content_id) ON DELETE CASCADE,
  CONSTRAINT fk_discussion_posts_thread FOREIGN KEY (thread_id) REFERENCES discussion_threads(content_id) ON DELETE CASCADE,
  CONSTRAINT fk_discussion_posts_parent FOREIGN KEY (parent_post_id) REFERENCES discussion_posts(content_id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- Added after both sides of the Q&A relationship exist to resolve the accepted-answer cycle.
ALTER TABLE questions
  ADD CONSTRAINT fk_questions_accepted_answer
  FOREIGN KEY (accepted_answer_id) REFERENCES answers(content_id) ON DELETE SET NULL;
