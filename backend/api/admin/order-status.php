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
    'confirmed',
    'shipped',
    'delivered',
    'cancelled',
];

if (
    $orderId < 1 ||
    !in_array($status, $allowedStatuses, true)
) {
    respond(['error' => 'Invalid order or status.'], 422);
}

$pdo = db();
$pdo->beginTransaction();

$stmt = $pdo->prepare(
    'SELECT status
     FROM orders
     WHERE id = ?
     FOR UPDATE'
);
$stmt->execute([$orderId]);
$oldStatus = $stmt->fetchColumn();

if ($oldStatus === false) {
    $pdo->rollBack();
    respond(['error' => 'Order not found.'], 404);
}

if ($status === $oldStatus) {
    $pdo->commit();
    respond(['message' => 'Order status unchanged.']);
}

$nextStatuses = [
    'pending' => ['confirmed', 'cancelled'],
    'confirmed' => ['shipped', 'cancelled'],
    'shipped' => ['delivered'],
    'delivered' => [],
    'cancelled' => [],
];

if (!in_array($status, $nextStatuses[$oldStatus] ?? [], true)) {
    $pdo->rollBack();
    respond([
        'error' => 'Use the order steps: pending, confirmed, shipped, delivered.'
    ], 409);
}

if ($status === 'cancelled') {
    $stmt = $pdo->prepare(
        'SELECT product_id, quantity
         FROM order_items
         WHERE order_id = ?'
    );
    $stmt->execute([$orderId]);

    $restoreStock = $pdo->prepare(
        'UPDATE products
         SET stock = stock + ?
         WHERE id = ?'
    );

    foreach ($stmt->fetchAll() as $item) {
        $restoreStock->execute([
            $item['quantity'],
            $item['product_id'],
        ]);
    }
}

$stmt = $pdo->prepare(
    'UPDATE orders SET status = ? WHERE id = ?'
);
$stmt->execute([$status, $orderId]);

$pdo->commit();

respond(['message' => 'Order status updated.']);