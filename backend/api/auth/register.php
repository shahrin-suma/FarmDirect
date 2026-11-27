<?php
require_once __DIR__ . '/../_init.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(['error' => 'Use POST.'], 405);
}

$data = input();
$name = trim((string)($data['name'] ?? ''));
$email = strtolower(trim((string)($data['email'] ?? '')));
$password = (string)($data['password'] ?? '');
$role = (string)($data['role'] ?? 'customer');

if (
    $name === '' ||
    !filter_var($email, FILTER_VALIDATE_EMAIL) ||
    strlen($password) < 8 ||
    !in_array($role, ['customer', 'farmer'], true)
) {
    respond(['error' => 'Enter your name, valid email, password of at least 8 characters, and choose customer or farmer.'], 422);
}

if ($role === 'farmer' && trim((string)($data['farm_name'] ?? '')) === '') {
    respond(['error' => 'Enter your farm name.'], 422);
}

$pdo = db();
$pdo->beginTransaction();

try {
    $stmt = $pdo->prepare(
        'INSERT INTO users (name, email, password, role, is_active)
         VALUES (?, ?, ?, ?, 1)'
    );
    $stmt->execute([
        $name,
        $email,
        password_hash($password, PASSWORD_DEFAULT),
        $role,
    ]);

    $userId = (int)$pdo->lastInsertId();

    if ($role === 'customer') {
        $stmt = $pdo->prepare(
            'INSERT INTO customers (user_id, address, phone) VALUES (?, ?, ?)'
        );
        $stmt->execute([
            $userId,
            trim((string)($data['address'] ?? '')),
            trim((string)($data['phone'] ?? '')),
        ]);
    } else {
        $stmt = $pdo->prepare(
            'INSERT INTO farmers (user_id, farm_name, location, verified)
             VALUES (?, ?, ?, 0)'
        );
        $stmt->execute([
            $userId,
            trim((string)$data['farm_name']),
            trim((string)($data['location'] ?? '')),
        ]);
    }

    $pdo->commit();
    session_regenerate_id(true);

    $_SESSION['user'] = [
        'id' => $userId,
        'name' => $name,
        'email' => $email,
        'role' => $role,
    ];

    if ($role === 'farmer') {
        $_SESSION['user']['verified'] = false;
    }

    respond(['user' => $_SESSION['user']], 201);
} catch (PDOException $error) {
    $pdo->rollBack();

    if ($error->getCode() === '23000') {
        respond(['error' => 'That email is already registered.'], 409);
    }

    throw $error;
}