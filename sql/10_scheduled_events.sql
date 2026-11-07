USE kui_club;

-- These events are created DISABLED by default. A DBA must enable event_scheduler and review policy before enabling.
-- The application should normally process notifications/outbox events using its worker, not SQL EVENT callbacks.
CREATE EVENT IF NOT EXISTS ev_kui_expire_memberships_daily
  ON SCHEDULE EVERY 1 DAY
  STARTS CURRENT_TIMESTAMP + INTERVAL 1 DAY
  ON COMPLETION PRESERVE
  DISABLE
  DO CALL sp_expire_memberships();

CREATE EVENT IF NOT EXISTS ev_kui_publish_scheduled_announcements
  ON SCHEDULE EVERY 1 MINUTE
  STARTS CURRENT_TIMESTAMP + INTERVAL 1 MINUTE
  ON COMPLETION PRESERVE
  DISABLE
  DO UPDATE announcements
        SET status = 'published', published_at = UTC_TIMESTAMP(6)
      WHERE status = 'scheduled'
        AND publish_at IS NOT NULL
        AND publish_at <= UTC_TIMESTAMP(6)
        AND (expires_at IS NULL OR expires_at > UTC_TIMESTAMP(6));

CREATE EVENT IF NOT EXISTS ev_kui_expire_announcements
  ON SCHEDULE EVERY 1 HOUR
  STARTS CURRENT_TIMESTAMP + INTERVAL 1 HOUR
  ON COMPLETION PRESERVE
  DISABLE
  DO UPDATE announcements
        SET status = 'expired'
      WHERE status = 'published'
        AND expires_at IS NOT NULL
        AND expires_at <= UTC_TIMESTAMP(6);
