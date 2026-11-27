<?php
require_once __DIR__ . '/../_init.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(['error' => 'Use POST.'], 405);
}

$user = require_user(['customer']);
$data = input();
$orderId = (int)($data['order_id'] ?? 0);

if ($orderId < 1) {
    respond(['error' => 'Invalid order number.'], 422);
}

$pdo = db();
$pdo->beginTransaction();

$stmt = $pdo->prepare(
    "UPDATE orders o
     JOIN customers c ON c.id = o.customer_id
     SET o.status = 'cancelled'
     WHERE o.id = ?
       AND c.user_id = ?
       AND o.status = 'pending'"
);
$stmt->execute([$orderId, $user['id']]);

if ($stmt->rowCount() === 0) {
    $pdo->rollBack();
    respond([
        'error' => 'Order not found, or it can no longer be cancelled.'
    ], 409);
}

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

$pdo->commit();

respond(['message' => 'Order cancelled and stock restored.']);