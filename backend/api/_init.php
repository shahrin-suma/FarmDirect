<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

session_set_cookie_params([
    'httponly' => true,
    'secure' => false,
    'samesite' => 'Lax',
]);
session_start();

require_once __DIR__ . '/../config/database.php';

function respond(array $data, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function input(): array
{
    $data = json_decode(file_get_contents('php://input'), true);
    return is_array($data) ? $data : [];
}

function current_user(): ?array
{
    return $_SESSION['user'] ?? null;
}

function require_user(?array $roles = null): array
{
    $user = current_user();

    if (!$user) {
        respond(['error' => 'Please log in first.'], 401);
    }

    $stmt = db()->prepare('SELECT is_active FROM users WHERE id = ?');
    $stmt->execute([$user['id']]);

    if (!(int)$stmt->fetchColumn()) {
        $_SESSION = [];
        session_destroy();
        respond(['error' => 'This account is disabled.'], 403);
    }

    if ($roles && !in_array($user['role'], $roles, true)) {
        respond(['error' => 'You do not have permission for this action.'], 403);
    }

    return $user;
}

set_exception_handler(function (Throwable $error): void {
    error_log($error->__toString());
    respond(['error' => 'Server error. Check XAMPP and the database setup.'], 500);
});