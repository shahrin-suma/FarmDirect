<?php
require_once __DIR__ . '/../_init.php';

$user = require_user();
$pdo = db();

if ($user['role'] === 'customer') {
    $stmt = $pdo->prepare(
        'SELECT id FROM customers WHERE user_id = ?'
    );
    $stmt->execute([$user['id']]);
    $customerId = $stmt->fetchColumn();

    if (!$customerId) {
        respond(['orders' => []]);
    }

    $stmt = $pdo->prepare(
        'SELECT o.id, o.total_amount, o.status, o.created_at,
                c.address AS delivery_address,
                c.phone AS customer_phone,
                pay.method AS payment_method,
                pay.status AS payment_status
         FROM orders o
         JOIN customers c ON c.id = o.customer_id
         LEFT JOIN payments pay ON pay.order_id = o.id
         WHERE o.customer_id = ?
         ORDER BY o.created_at DESC'
    );
    $stmt->execute([$customerId]);
} elseif ($user['role'] === 'admin') {
    $stmt = $pdo->query(
        'SELECT o.id, o.total_amount, o.status, o.created_at,
                c.address AS delivery_address,
                c.phone AS customer_phone,
                pay.method AS payment_method,
                pay.status AS payment_status,
                u.name AS customer_name
         FROM orders o
         JOIN customers c ON c.id = o.customer_id
         JOIN users u ON u.id = c.user_id
         LEFT JOIN payments pay ON pay.order_id = o.id
         ORDER BY o.created_at DESC'
    );
} else {
    $stmt = $pdo->prepare(
        'SELECT DISTINCT o.id, o.total_amount, o.status, o.created_at,
                c.address AS delivery_address,
                c.phone AS customer_phone,
                pay.method AS payment_method,
                pay.status AS payment_status,
                u.name AS customer_name
         FROM orders o
         JOIN order_items oi ON oi.order_id = o.id
         JOIN products p ON p.id = oi.product_id
         JOIN farmers f ON f.id = p.farmer_id
         JOIN customers c ON c.id = o.customer_id
         JOIN users u ON u.id = c.user_id
         LEFT JOIN payments pay ON pay.order_id = o.id
         WHERE f.user_id = ?
         ORDER BY o.created_at DESC'
    );
    $stmt->execute([$user['id']]);
}

$orders = $stmt->fetchAll();

if (count($orders) > 0) {
    $orderIds = array_column($orders, 'id');
    $placeholders = implode(
        ',',
        array_fill(0, count($orderIds), '?')
    );

    if ($user['role'] === 'farmer') {
        // A farmer only receives the details of their own products.
        $itemsStmt = $pdo->prepare(
            "SELECT oi.order_id, oi.product_id, oi.quantity,
                    oi.unit, oi.unit_price, p.name AS product_name
             FROM order_items oi
             JOIN products p ON p.id = oi.product_id
             JOIN farmers f ON f.id = p.farmer_id
             WHERE oi.order_id IN ($placeholders)
               AND f.user_id = ?"
        );
        $itemsStmt->execute([...$orderIds, $user['id']]);
    } else {
        $itemsStmt = $pdo->prepare(
            "SELECT oi.order_id, oi.product_id, oi.quantity,
                    oi.unit, oi.unit_price, p.name AS product_name
             FROM order_items oi
             JOIN products p ON p.id = oi.product_id
             WHERE oi.order_id IN ($placeholders)"
        );
        $itemsStmt->execute($orderIds);
    }

    $itemsByOrder = [];

    foreach ($itemsStmt->fetchAll() as $item) {
        $itemsByOrder[$item['order_id']][] = $item;
    }

    foreach ($orders as &$order) {
        $order['items'] = $itemsByOrder[$order['id']] ?? [];
    }
    unset($order);
}

respond(['orders' => $orders]);