<?php
require_once __DIR__ . '/../_init.php';

$user = require_user(['customer']);
$pdo = db();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $stmt = $pdo->prepare(
        'SELECT address, phone
         FROM customers
         WHERE user_id = ?'
    );
    $stmt->execute([$user['id']]);

    $profile = $stmt->fetch();

    respond([
        'profile' => $profile ?: [
            'address' => '',
            'phone' => '',
        ],
    ]);
}

if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
    $data = input();
    $address = trim((string)($data['address'] ?? ''));
    $phone = trim((string)($data['phone'] ?? ''));

    if ($address === '' || $phone === '') {
        respond([
            'error' => 'Enter your delivery address and phone number.'
        ], 422);
    }

    $stmt = $pdo->prepare(
        'UPDATE customers
         SET address = ?, phone = ?
         WHERE user_id = ?'
    );
    $stmt->execute([$address, $phone, $user['id']]);

    respond([
        'profile' => [
            'address' => $address,
            'phone' => $phone,
        ],
    ]);
}

respond(['error' => 'Use GET or PUT.'], 405);