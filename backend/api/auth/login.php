<?php
require_once __DIR__ . '/../_init.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(['error' => 'Use POST.'], 405);
}

$data = input();
$email = strtolower(trim((string)($data['email'] ?? '')));
$password = (string)($data['password'] ?? '');

$stmt = db()->prepare(
    'SELECT id, name, email, password, role, is_active
     FROM users WHERE email = ? LIMIT 1'
);
$stmt->execute([$email]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, $user['password'])) {
    respond(['error' => 'Email or password is incorrect.'], 401);
}

if (!(int)$user['is_active']) {
    respond(['error' => 'This account is disabled. Contact the administrator.'], 403);
}

session_regenerate_id(true);

if ($user['role'] === 'farmer') {
    $stmt = db()->prepare('SELECT verified FROM farmers WHERE user_id = ?');
    $stmt->execute([$user['id']]);
    $user['verified'] = (bool)$stmt->fetchColumn();
}

unset($user['password'], $user['is_active']);
$_SESSION['user'] = $user;

respond(['user' => $user]);