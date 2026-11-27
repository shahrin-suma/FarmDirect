<?php
require_once __DIR__ . '/../_init.php';

if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
    respond(['error' => 'Use PUT.'], 405);
}

require_user(['admin']);

$data = input();
$orderId = (int)($data['order_id'] ?? 0);
$status = (string)($data['status'] ?? '');

$allowedStatuses = [
    'pending',
    'paid',
    'failed',
    'refunded',
];

if (
    $orderId < 1 ||
    !in_array($status, $allowedStatuses, true)
) {
    respond(['error' => 'Invalid order or payment status.'], 422);
}

$pdo = db();

$check = $pdo->prepare(
    'SELECT id FROM payments WHERE order_id = ?'
);
$check->execute([$orderId]);

if (!$check->fetchColumn()) {
    respond(['error' => 'Payment record not found.'], 404);
}

$stmt = $pdo->prepare(
    'UPDATE payments SET status = ? WHERE order_id = ?'
);
$stmt->execute([$status, $orderId]);

respond(['message' => 'Payment status updated.']);