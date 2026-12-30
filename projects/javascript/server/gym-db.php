<?php
/**
 * Gym tracker — shared DB, auth, and validation helpers for gym-api.php.
 *
 * Built-in exercises live in the frontend config (src/gym/gymExercises.js).
 * Exercises added from the stats page are stored in gym_custom_exercises.
 * Completions are one row per log in gym_logs.
 */

function gym_send_json_cors($methods = 'GET, POST, PATCH, DELETE, OPTIONS') {
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $allowed = ['https://citla.li', 'http://localhost:3000'];
    if (in_array($origin, $allowed, true)) {
        header('Access-Control-Allow-Origin: ' . $origin);
    } else {
        header('Access-Control-Allow-Origin: https://citla.li');
    }
    header('Content-Type: application/json; charset=utf-8');
    header('Access-Control-Allow-Methods: ' . $methods);
    header('Access-Control-Allow-Headers: Content-Type, Authorization');
}

function gym_read_json_body() {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}

function gym_json_ok($data = []) {
    echo json_encode(array_merge(['success' => true], $data));
    exit();
}

function gym_json_error($message, $status = 400) {
    http_response_code($status);
    echo json_encode(['success' => false, 'error' => $message]);
    exit();
}

/**
 * Load .env with INI_SCANNER_RAW so secrets containing $ or ! survive, then strip wrapping quotes.
 */
function gym_load_env() {
    static $env = null;
    if ($env !== null) {
        return $env;
    }
    $envFile = __DIR__ . '/.env';
    if (!file_exists($envFile)) {
        throw new Exception('.env file not found');
    }
    $parsed = parse_ini_file($envFile, false, INI_SCANNER_RAW);
    if ($parsed === false) {
        throw new Exception('Failed to parse .env file');
    }
    foreach ($parsed as $k => $v) {
        if (!is_string($v)) {
            continue;
        }
        $v = trim($v);
        $len = strlen($v);
        if ($len >= 2 && ($v[0] === '"' || $v[0] === "'") && $v[$len - 1] === $v[0]) {
            $v = substr($v, 1, -1);
        }
        $parsed[$k] = $v;
    }
    $env = $parsed;
    return $env;
}

function gym_env($key) {
    $env = gym_load_env();
    $value = $env[$key] ?? getenv($key);
    if ($value === false || $value === null) {
        return '';
    }
    return trim((string) $value);
}

function gym_db_connect() {
    $conn = new mysqli(
        '127.0.0.1',
        'citlwqfk_submissions',
        gym_env('MYSQL_PASSWORD'),
        'citlwqfk_submissions'
    );
    if ($conn->connect_error) {
        throw new Exception('Database connection failed');
    }
    $conn->set_charset('utf8mb4');
    return $conn;
}

/** Inline DDL so a fresh deploy works without running schema-gym.sql by hand. */
function gym_ensure_tables($conn) {
    $conn->query('CREATE TABLE IF NOT EXISTS gym_sessions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        token_hash CHAR(64) NOT NULL,
        expires_at DATETIME NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uk_gym_session_token (token_hash),
        INDEX idx_gym_session_expires (expires_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');

    $conn->query('CREATE TABLE IF NOT EXISTS gym_logs (
        id INT AUTO_INCREMENT PRIMARY KEY,
        exercise_slug VARCHAR(48) NOT NULL,
        performed_on DATE NOT NULL,
        value DECIMAL(10, 2) NULL,
        unit VARCHAR(8) NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_gym_logs_date (performed_on),
        INDEX idx_gym_logs_slug (exercise_slug, id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');

    $conn->query('CREATE TABLE IF NOT EXISTS gym_custom_exercises (
        id INT AUTO_INCREMENT PRIMARY KEY,
        slug VARCHAR(48) NOT NULL,
        name VARCHAR(80) NOT NULL,
        category VARCHAR(32) NOT NULL,
        track_kind VARCHAR(16) NOT NULL DEFAULT \'\',
        unit VARCHAR(8) NOT NULL DEFAULT \'\',
        step DECIMAL(8, 2) NOT NULL DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY uk_gym_custom_slug (slug),
        INDEX idx_gym_custom_category (category, id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4');
}

/** Category ids the add-exercise form may use. Keep in sync with GYM_CATEGORIES. */
function gym_category_ids() {
    return ['warmup', 'cardio', 'lower', 'upper', 'core', 'classes', 'recovery'];
}

/**
 * Built-in slugs and names. A new exercise must not reuse either, or old logs
 * would attach to the wrong row. Keep in sync with GYM_EXERCISES.
 */
function gym_builtin_exercises() {
    return [
        ['slug' => 'walk-warm-up', 'name' => 'Walk warm-up'],
        ['slug' => 'bike', 'name' => 'Bike'],
        ['slug' => 'arm-bike', 'name' => 'Arm bike'],
        ['slug' => 'stretch', 'name' => 'Stretch'],
        ['slug' => 'long-walk', 'name' => 'Long walk'],
        ['slug' => 'run', 'name' => 'Run'],
        ['slug' => 'long-bike', 'name' => 'Long bike'],
        ['slug' => 'leg-extension', 'name' => 'Leg extension'],
        ['slug' => 'leg-press', 'name' => 'Leg press'],
        ['slug' => 'hip-abduction', 'name' => 'Hip abduction'],
        ['slug' => 'hip-adduction', 'name' => 'Hip adduction'],
        ['slug' => 'hip-thrust', 'name' => 'Hip thrusts'],
        ['slug' => 'heel-raise', 'name' => 'Heel raises'],
        ['slug' => 'shoulder-press', 'name' => 'Shoulder press'],
        ['slug' => 'row-pull', 'name' => 'Row pulls'],
        ['slug' => 'ab-crunch-machine', 'name' => 'Ab crunch machine'],
        ['slug' => 'plank', 'name' => 'Plank'],
        ['slug' => 'hollow-hold', 'name' => 'Hollow hold'],
        ['slug' => 'scapular-punch', 'name' => 'Scapular punch stabilizers'],
        // Renamed; slugs keep their old wording so past logs still match.
        ['slug' => 'dead-hang', 'name' => 'Full Hanging L-sit'],
        ['slug' => 'hanging-l-sit', 'name' => 'Forearm Sits'],
        ['slug' => 'scapular-pull-up', 'name' => 'Scapular pull-ups'],
        ['slug' => 'yoga', 'name' => 'Yoga'],
        ['slug' => 'flying-trapeze', 'name' => 'Flying trapeze'],
        ['slug' => 'theragun', 'name' => 'Theragun'],
        ['slug' => 'boots', 'name' => 'Boots'],
        ['slug' => 'shake-plate', 'name' => 'Shake plate'],
        ['slug' => 'sauna-steam', 'name' => 'Sauna / steam'],
    ];
}

function gym_normalize_exercise_name($name) {
    $clean = preg_replace('/\s+/', ' ', trim((string) $name));
    return is_string($clean) ? $clean : '';
}

/** Lowercase slug from a display name. Falls back to "exercise" if nothing usable remains. */
function gym_slug_from_name($name) {
    $ascii = @iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', gym_normalize_exercise_name($name));
    if ($ascii === false) {
        $ascii = gym_normalize_exercise_name($name);
    }
    $slug = strtolower($ascii);
    $slug = preg_replace('/[^a-z0-9]+/', '-', $slug);
    $slug = trim((string) $slug, '-');
    $slug = substr($slug, 0, 40);
    return $slug !== '' ? $slug : 'exercise';
}

function gym_custom_exercise_from_row($row) {
    $exercise = [
        'slug' => $row['slug'],
        'name' => $row['name'],
        'category' => $row['category'],
    ];
    if ($row['track_kind'] === 'weight' || $row['track_kind'] === 'time') {
        $exercise['track'] = [
            'kind' => $row['track_kind'],
            'unit' => $row['unit'],
            'step' => (float) $row['step'],
        ];
    }
    return $exercise;
}

/** Default gym passcode when the server .env does not set GYM_ADMIN_PASSWORD. */
const GYM_DEFAULT_PASSCODE = '8873';

/**
 * Gym passcode. GYM_ADMIN_PASSWORD_HASH or GYM_ADMIN_PASSWORD in .env wins;
 * otherwise the default passcode. The finance password is not accepted here.
 */
function gym_verify_password($password) {
    $hash = gym_env('GYM_ADMIN_PASSWORD_HASH');
    if ($hash !== '') {
        return password_verify($password, $hash);
    }
    $plain = gym_env('GYM_ADMIN_PASSWORD');
    if ($plain === '') {
        $plain = GYM_DEFAULT_PASSCODE;
    }
    return hash_equals($plain, $password);
}

function gym_hash_token($token) {
    return hash('sha256', $token);
}

function gym_issue_session($conn, $days) {
    $days = max(1, min(365, (int) $days));
    $token = bin2hex(random_bytes(32));
    $hash = gym_hash_token($token);
    $expires = date('Y-m-d H:i:s', time() + $days * 24 * 60 * 60);
    $stmt = $conn->prepare('INSERT INTO gym_sessions (token_hash, expires_at) VALUES (?, ?)');
    $stmt->bind_param('ss', $hash, $expires);
    $stmt->execute();
    $stmt->close();
    return ['token' => $token, 'expiresAt' => $expires, 'days' => $days];
}

function gym_authenticate($conn) {
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? ($_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
    if (!preg_match('/^Bearer\s+(\S+)$/i', $header, $m)) {
        return false;
    }
    $hash = gym_hash_token($m[1]);
    $stmt = $conn->prepare('SELECT id FROM gym_sessions WHERE token_hash = ? AND expires_at > NOW() LIMIT 1');
    $stmt->bind_param('s', $hash);
    $stmt->execute();
    $ok = (bool) $stmt->get_result()->fetch_assoc();
    $stmt->close();
    return $ok;
}

function gym_is_iso_date($value) {
    if (!is_string($value) || !preg_match('/^\d{4}-\d{2}-\d{2}$/', $value)) {
        return false;
    }
    [$y, $m, $d] = array_map('intval', explode('-', $value));
    return checkdate($m, $d, $y);
}

function gym_is_valid_slug($value) {
    return is_string($value) && preg_match('/^[a-z0-9-]{1,48}$/', $value) === 1;
}

/** Null when absent; throws a 400 for non-numeric or out-of-range input. */
function gym_parse_value($raw) {
    if ($raw === null || $raw === '') {
        return null;
    }
    if (!is_numeric($raw)) {
        gym_json_error('Value must be a number');
    }
    $value = round((float) $raw, 2);
    if ($value < 0 || $value > 99999) {
        gym_json_error('Value is out of range');
    }
    return $value;
}

function gym_parse_unit($raw) {
    $unit = trim((string) ($raw ?? ''));
    return $unit === '' ? null : substr($unit, 0, 8);
}

function gym_log_from_row($row) {
    return [
        'id' => (int) $row['id'],
        'exerciseSlug' => $row['exercise_slug'],
        'performedOn' => $row['performed_on'],
        'value' => $row['value'] !== null ? (float) $row['value'] : null,
        'unit' => $row['unit'],
        'createdAt' => $row['created_at'],
    ];
}

function gym_fetch_log($conn, $id) {
    $stmt = $conn->prepare(
        'SELECT id, exercise_slug, performed_on, value, unit, created_at FROM gym_logs WHERE id = ?'
    );
    $stmt->bind_param('i', $id);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    $stmt->close();
    return $row ? gym_log_from_row($row) : null;
}
