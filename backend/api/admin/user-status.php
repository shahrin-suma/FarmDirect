<?php
require_once __DIR__ . '/../_init.php';

if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
    respond(['error' => 'Use PUT.'], 405);
}

$admin = require_user(['admin']);
$data = input();
$userId = (int)($data['user_id'] ?? 0);
$active = !empty($data['is_active']) ? 1 : 0;

if ($userId < 1 || $userId === (int)$admin['id'] && !$active) {
    respond(['error' => 'Invalid user or action.'], 422);
}

$stmt = db()->prepare(
    "UPDATE users SET is_active = ? WHERE id = ? AND role <> 'admin'"
);
$stmt->execute([$active, $userId]);

if (!$stmt->rowCount()) {
    respond(['error' => 'User not found or already has that status.'], 404);
}

respond(['message' => $active ? 'Account enabled.' : 'Account disabled.']);