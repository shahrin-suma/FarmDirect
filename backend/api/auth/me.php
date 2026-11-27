<?php
require_once __DIR__ . '/../_init.php';

$user = current_user();

if (!$user) {
    respond(['user' => null]);
}

$stmt = db()->prepare('SELECT is_active FROM users WHERE id = ?');
$stmt->execute([$user['id']]);

if (!(int)$stmt->fetchColumn()) {
    $_SESSION = [];
    session_destroy();
    respond(['user' => null]);
}

if ($user['role'] === 'farmer') {
    $stmt = db()->prepare('SELECT verified FROM farmers WHERE user_id = ?');
    $stmt->execute([$user['id']]);
    $user['verified'] = (bool)$stmt->fetchColumn();
    $_SESSION['user'] = $user;
}

respond(['user' => $user]);