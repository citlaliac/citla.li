-- Gym tracker tables. Production creates these via gym_ensure_tables in gym-db.php;
-- local dev (gym-routes.js) runs this file on first request.

CREATE TABLE IF NOT EXISTS gym_sessions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  token_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_gym_session_token (token_hash),
  INDEX idx_gym_session_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- One row per completed exercise. performed_on is the client's local date.
CREATE TABLE IF NOT EXISTS gym_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  exercise_slug VARCHAR(48) NOT NULL,
  performed_on DATE NOT NULL,
  value DECIMAL(10, 2) NULL,
  unit VARCHAR(8) NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_gym_logs_date (performed_on),
  INDEX idx_gym_logs_slug (exercise_slug, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Exercises added from the stats page. Built-in ones stay in gymExercises.js.
-- track_kind is weight, time, or empty for a plain checkbox.
CREATE TABLE IF NOT EXISTS gym_custom_exercises (
  id INT AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(48) NOT NULL,
  name VARCHAR(80) NOT NULL,
  category VARCHAR(32) NOT NULL,
  track_kind VARCHAR(16) NOT NULL DEFAULT '',
  unit VARCHAR(8) NOT NULL DEFAULT '',
  step DECIMAL(8, 2) NOT NULL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_gym_custom_slug (slug),
  INDEX idx_gym_custom_category (category, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
