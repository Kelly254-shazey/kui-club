USE kui_club;

-- Only values explicitly established by the KUI requirements are seeded.
-- No default admin account, password, student email domain, or subscription price is invented.

INSERT IGNORE INTO departments(department_code, department_name)
VALUES ('CIS', 'Computing and Informatics');

INSERT IGNORE INTO roles(role_key, role_name, description, is_system_role) VALUES
('super_admin', 'Super Administrator', 'Highest platform authority; tightly restricted and audited.', TRUE),
('admin', 'Administrator', 'Manage users, settings, events, membership reconciliation and platform operations.', TRUE),
('moderator', 'Moderator', 'Review reports, moderate content and handle appeals.', TRUE),
('trusted_contributor', 'Trusted Contributor', 'Publish eligible academic resources without prior moderation.', TRUE),
('group_leader', 'Group Leader', 'Manage assigned coding groups and decide join requests.', TRUE),
('student', 'Registered Student', 'Verified eligible student with standard authenticated access.', TRUE);

INSERT IGNORE INTO permissions(permission_key, description) VALUES
('users.manage', 'Manage user accounts and user status.'),
('rbac.assign', 'Assign and revoke ordinary application roles.'),
('rbac.assign_privileged', 'Assign or revoke administrator and super-administrator roles; reserved for super administrators.'),
('resources.upload', 'Upload academic resources for review.'),
('resources.publish_trusted', 'Publish eligible academic resources without prior review.'),
('resources.review', 'Review academic resource submissions.'),
('content.publish_own', 'Submit and publish eligible content owned by the actor.'),
('content.publish_any', 'Publish or manage content on behalf of the platform.'),
('projects.create', 'Create student project showcase listings.'),
('projects.manage_own', 'Edit and manage own project listings.'),
('projects.rate', 'Rate published projects.'),
('ideas.create', 'Create project ideas.'),
('ideas.review_any', 'Review collaboration requests for project ideas.'),
('collaboration.request', 'Request to collaborate on project ideas.'),
('groups.create', 'Create coding groups and hackathon teams.'),
('groups.manage_any', 'Manage any coding group as a platform administrator.'),
('groups.manage_own', 'Manage coding groups led by the actor.'),
('groups.review_requests', 'Review join requests for coding groups.'),
('groups.join', 'Request to join coding groups.'),
('qna.create', 'Create questions and answers.'),
('qna.manage_any', 'Manage Q&A content and select accepted answers on behalf of users.'),
('forum.create', 'Create forum threads and discussion posts.'),
('events.register', 'Register for eligible club events.'),
('events.manage', 'Create, publish, update and cancel club events.'),
('announcements.manage', 'Create and publish club announcements.'),
('notifications.manage', 'Manage platform notification operations.'),
('moderation.review', 'Review reports and approve, restrict, remove or restore content.'),
('reports.manage', 'Assign and resolve moderation reports.'),
('memberships.manage', 'Grant, suspend, reconcile or revoke memberships.'),
('payments.reconcile', 'Review and reconcile payment transactions.'),
('settings.manage', 'Manage system settings and feature flags.');

-- Super administrators receive the full permission catalogue.
INSERT IGNORE INTO role_permissions(role_id, permission_id)
SELECT r.role_id, p.permission_id
FROM roles r CROSS JOIN permissions p
WHERE r.role_key = 'super_admin';

-- Administrators receive all currently defined permissions. The super_admin role remains a separate elevation.
INSERT IGNORE INTO role_permissions(role_id, permission_id)
SELECT r.role_id, p.permission_id
FROM roles r CROSS JOIN permissions p
WHERE r.role_key = 'admin' AND p.permission_key <> 'rbac.assign_privileged';

INSERT IGNORE INTO role_permissions(role_id, permission_id)
SELECT r.role_id, p.permission_id
FROM roles r JOIN permissions p ON p.permission_key IN ('moderation.review','reports.manage')
WHERE r.role_key = 'moderator';

INSERT IGNORE INTO role_permissions(role_id, permission_id)
SELECT r.role_id, p.permission_id
FROM roles r JOIN permissions p ON p.permission_key IN ('resources.upload','resources.publish_trusted','content.publish_own')
WHERE r.role_key = 'trusted_contributor';

INSERT IGNORE INTO role_permissions(role_id, permission_id)
SELECT r.role_id, p.permission_id
FROM roles r JOIN permissions p ON p.permission_key IN ('groups.manage_own')
WHERE r.role_key = 'group_leader';

INSERT IGNORE INTO role_permissions(role_id, permission_id)
SELECT r.role_id, p.permission_id
FROM roles r JOIN permissions p ON p.permission_key IN (
  'resources.upload','content.publish_own','projects.create','projects.manage_own','projects.rate',
  'ideas.create','collaboration.request','groups.join','qna.create','forum.create','events.register'
)
WHERE r.role_key = 'student';

INSERT IGNORE INTO resource_categories(category_key, category_name, description, sort_order) VALUES
('lecture_note', 'Lecture Notes', 'Lecture notes and academic learning material.', 10),
('past_paper', 'Past Examination Papers', 'Past examination papers and revision material.', 20),
('journal', 'Journals', 'Academic journals and scholarly references.', 30),
('tutorial', 'Tutorials', 'Tutorials and guided learning resources.', 40),
('practical', 'Practical Exercises', 'Laboratory, practical and assignment material.', 50),
('video_tutorial', 'Video Tutorials', 'Video tutorials or externally hosted learning videos.', 60),
('reference', 'References', 'Other approved reference material.', 70),
('other', 'Other', 'Other approved academic resources.', 90);

INSERT IGNORE INTO question_categories(category_key, category_name, description) VALUES
('course_unit', 'Course Units', 'Questions related to specific course units.'),
('programming', 'Programming Languages', 'Programming language and coding questions.'),
('software_development', 'Software Development', 'Software engineering and development questions.'),
('general_technology', 'General Technology', 'General computing and technology questions.');

INSERT IGNORE INTO site_settings(setting_key, setting_value, description, is_public) VALUES
('platform_name', JSON_QUOTE('KUI Club'), 'Public platform name.', TRUE),
('default_timezone', JSON_QUOTE('Africa/Nairobi'), 'Default display timezone; timestamps are stored in UTC.', FALSE),
('registration_policy', JSON_OBJECT('department_scope','Computing and Informatics','university_email_required',TRUE,'email_domain_configured',FALSE), 'Registration policy. Configure approved university email domains before opening registration.', FALSE);

INSERT IGNORE INTO feature_flags(feature_key, description, is_enabled, rollout_percent) VALUES
('event_registration', 'Enable event registration workflows.', TRUE, 100),
('sms_notifications', 'Enable SMS delivery after an SMS provider is integrated.', FALSE, 0),
('premium_membership', 'Enable paid KUI membership and premium features after plans and payment provider are configured.', FALSE, 0);

INSERT IGNORE INTO schema_versions(version_name, checksum_sha256)
VALUES ('1.0.0-kui-platform-mysql84', NULL);
