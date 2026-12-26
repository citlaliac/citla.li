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
