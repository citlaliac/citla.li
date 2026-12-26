<?php
/**
 * Gym tracker API (production). Local dev mirror: gym-routes.js.
 *
 *   POST   ?resource=auth&action=login     { password, rememberDays }
 *   GET    ?resource=logs&start=&end=       logs with performed_on in [start, end]
 *   POST   ?resource=logs                   { exerciseSlug, performedOn, value?, unit? }
 *   PATCH  ?resource=logs&id=               { value, unit? }
 *   DELETE ?resource=logs&id=
 *   GET    ?resource=last-values            most recent weight/time per exercise
 */
require_once __DIR__ . '/gym-db.php';

gym_send_json_cors();
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit();
}

/** Longest range a single logs query may span (a leap year plus slack). */
const GYM_MAX_RANGE_DAYS = 370;

$method = $_SERVER['REQUEST_METHOD'];
$resource = isset($_GET['resource']) ? trim($_GET['resource']) : '';
$action = isset($_GET['action']) ? trim($_GET['action']) : '';
$id = isset($_GET['id']) ? (int) $_GET['id'] : 0;

try {
    $conn = gym_db_connect();
    gym_ensure_tables($conn);

    if ($resource === 'auth' && $method === 'POST' && $action === 'login') {
        gym_handle_login($conn);
    }

    if (!gym_authenticate($conn)) {
        gym_json_error('Not authenticated', 401);
    }

    switch ($resource) {
        case 'logs':
            gym_handle_logs($conn, $method, $id);
            break;
        case 'last-values':
            gym_handle_last_values($conn);
            break;
        default:
            gym_json_error('Unknown resource. Use resource=auth|logs|last-values', 404);
    }
} catch (Exception $e) {
    error_log('gym-api: ' . $e->getMessage());
    gym_json_error('Server error', 500);
}

function gym_handle_login($conn) {
    $body = gym_read_json_body();
    $password = (string) ($body['password'] ?? '');
    if ($password === '') {
        gym_json_error('Password is required');
    }
    if (!gym_verify_password($password)) {
        gym_json_error('Invalid password', 401);
    }
    $session = gym_issue_session($conn, $body['rememberDays'] ?? 90);
    gym_json_ok($session);
}

function gym_handle_logs($conn, $method, $id) {
    if ($method === 'GET') {
        $start = $_GET['start'] ?? '';
        $end = $_GET['end'] ?? '';
        if (!gym_is_iso_date($start) || !gym_is_iso_date($end) || $start > $end) {
            gym_json_error('start and end must be YYYY-MM-DD with start <= end');
        }
        $days = (strtotime($end) - strtotime($start)) / 86400;
        if ($days > GYM_MAX_RANGE_DAYS) {
            gym_json_error('Range is too long');
        }
        $stmt = $conn->prepare(
            'SELECT id, exercise_slug, performed_on, value, unit, created_at
             FROM gym_logs WHERE performed_on BETWEEN ? AND ?
             ORDER BY performed_on ASC, id ASC'
        );
        $stmt->bind_param('ss', $start, $end);
        $stmt->execute();
        $result = $stmt->get_result();
        $logs = [];
        while ($row = $result->fetch_assoc()) {
            $logs[] = gym_log_from_row($row);
        }
        $stmt->close();
        gym_json_ok(['logs' => $logs]);
    }

    if ($method === 'POST') {
        $body = gym_read_json_body();
        $slug = $body['exerciseSlug'] ?? '';
        $performedOn = $body['performedOn'] ?? '';
        if (!gym_is_valid_slug($slug)) {
            gym_json_error('exerciseSlug is invalid');
        }
        if (!gym_is_iso_date($performedOn)) {
            gym_json_error('performedOn must be YYYY-MM-DD');
        }
        $value = gym_parse_value($body['value'] ?? null);
        $unit = $value === null ? null : gym_parse_unit($body['unit'] ?? null);

        $stmt = $conn->prepare(
            'INSERT INTO gym_logs (exercise_slug, performed_on, value, unit) VALUES (?, ?, ?, ?)'
        );
        $stmt->bind_param('ssds', $slug, $performedOn, $value, $unit);
        $stmt->execute();
        $newId = (int) $stmt->insert_id;
        $stmt->close();
        gym_json_ok(['log' => gym_fetch_log($conn, $newId)]);
    }

    if ($method === 'PATCH' && $id > 0) {
        $body = gym_read_json_body();
        $value = gym_parse_value($body['value'] ?? null);
        $unit = $value === null ? null : gym_parse_unit($body['unit'] ?? null);
        $stmt = $conn->prepare('UPDATE gym_logs SET value = ?, unit = COALESCE(?, unit) WHERE id = ?');
        $stmt->bind_param('dsi', $value, $unit, $id);
        $stmt->execute();
        $stmt->close();
        $log = gym_fetch_log($conn, $id);
        if (!$log) {
            gym_json_error('Log not found', 404);
        }
        gym_json_ok(['log' => $log]);
    }

    if ($method === 'DELETE' && $id > 0) {
        $stmt = $conn->prepare('DELETE FROM gym_logs WHERE id = ?');
        $stmt->bind_param('i', $id);
        $stmt->execute();
        $stmt->close();
        gym_json_ok([]);
    }

    gym_json_error('Method not allowed', 405);
}

/** Latest non-null value per exercise, used to prefill the weight/time modal. */
function gym_handle_last_values($conn) {
    $result = $conn->query(
        'SELECT l.exercise_slug, l.value, l.unit
         FROM gym_logs l
         JOIN (
             SELECT exercise_slug, MAX(id) AS max_id
             FROM gym_logs WHERE value IS NOT NULL
             GROUP BY exercise_slug
         ) latest ON latest.max_id = l.id'
    );
    $values = new stdClass();
    while ($row = $result->fetch_assoc()) {
        $values->{$row['exercise_slug']} = [
            'value' => (float) $row['value'],
            'unit' => $row['unit'],
        ];
    }
    gym_json_ok(['lastValues' => $values]);
}
