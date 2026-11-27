<?php
require_once __DIR__ . '/../_init.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(['error' => 'Use POST.'], 405);
}

$user = require_user(['customer']);
$data = input();
$items = $data['items'] ?? [];
$address = trim((string)($data['address'] ?? ''));
$phone = trim((string)($data['phone'] ?? ''));

if (!is_array($items) || count($items) === 0) {
    respond(['error' => 'Your basket is empty.'], 422);
}

if ($address === '' || $phone === '') {
    respond([
        'error' => 'Enter your delivery address and phone number.'
    ], 422);
}

$pdo = db();
$stmt = $pdo->prepare('SELECT id FROM customers WHERE user_id = ?');
$stmt->execute([$user['id']]);
$customerId = $stmt->fetchColumn();

if (!$customerId) {
    respond(['error' => 'Customer profile not found.'], 403);
}

$pdo->beginTransaction();

try {
    // Save the contact information used for this checkout.
    $stmt = $pdo->prepare(
        'UPDATE customers SET address = ?, phone = ? WHERE id = ?'
    );
    $stmt->execute([$address, $phone, $customerId]);

    $stmt = $pdo->prepare(
        "INSERT INTO orders (customer_id, total_amount, status)
         VALUES (?, 0, 'pending')"
    );
    $stmt->execute([$customerId]);
    $orderId = (int)$pdo->lastInsertId();

    $findProduct = $pdo->prepare(
        'SELECT id, price, unit, stock
         FROM products
         WHERE id = ?
         FOR UPDATE'
    );

    $addItem = $pdo->prepare(
        'INSERT INTO order_items
            (order_id, product_id, quantity, unit, unit_price)
         VALUES (?, ?, ?, ?, ?)'
    );

    $reduceStock = $pdo->prepare(
        'UPDATE products SET stock = stock - ? WHERE id = ?'
    );

    $total = 0;

    foreach ($items as $item) {
        $productId = (int)($item['product_id'] ?? 0);
        $quantity = (int)($item['quantity'] ?? 0);

        if ($productId < 1 || $quantity < 1) {
            throw new DomainException('A basket item is invalid.');
        }

        $findProduct->execute([$productId]);
        $product = $findProduct->fetch();

        if (!$product || (int)$product['stock'] < $quantity) {
            throw new DomainException(
                'A product is unavailable or there is not enough stock.'
            );
        }

        $price = (float)$product['price'];

        // Save the product unit and price as they were when ordered.
        $addItem->execute([
            $orderId,
            $productId,
            $quantity,
            $product['unit'],
            $price,
        ]);

        $reduceStock->execute([$quantity, $productId]);
        $total += $price * $quantity;
    }

    $stmt = $pdo->prepare(
        'UPDATE orders SET total_amount = ? WHERE id = ?'
    );
    $stmt->execute([round($total, 2), $orderId]);

    $stmt = $pdo->prepare(
        "INSERT INTO payments (order_id, method, status)
         VALUES (?, 'cash_on_delivery', 'pending')"
    );
    $stmt->execute([$orderId]);

    $pdo->commit();

    respond([
        'order_id' => $orderId,
        'total_amount' => round($total, 2),
        'status' => 'pending',
        'payment_method' => 'cash_on_delivery',
    ], 201);
} catch (DomainException $error) {
    $pdo->rollBack();
    respond(['error' => $error->getMessage()], 422);
} catch (Throwable $error) {
    $pdo->rollBack();
    throw $error;
}