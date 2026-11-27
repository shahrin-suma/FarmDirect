<?php
require_once __DIR__ . '/../_init.php';

$pdo = db();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $productId = (int)($_GET['product_id'] ?? 0);

    if ($productId < 1) {
        respond(['error' => 'A valid product id is required.'], 422);
    }

    $stmt = $pdo->prepare(
        'SELECT r.id, r.rating, r.comment, r.created_at,
                u.name AS customer_name
         FROM reviews r
         JOIN customers c ON c.id = r.customer_id
         JOIN users u ON u.id = c.user_id
         WHERE r.product_id = ?
         ORDER BY r.created_at DESC'
    );
    $stmt->execute([$productId]);

    respond(['reviews' => $stmt->fetchAll()]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(['error' => 'Use GET or POST.'], 405);
}

$user = require_user(['customer']);
$data = input();
$productId = (int)($data['product_id'] ?? 0);
$rating = filter_var($data['rating'] ?? null, FILTER_VALIDATE_INT);
$comment = trim((string)($data['comment'] ?? ''));

if ($productId < 1 || $rating === false || $rating < 1 || $rating > 5) {
    respond(['error' => 'Choose a product and a rating from 1 to 5.'], 422);
}

$stmt = $pdo->prepare(
    "SELECT c.id
     FROM customers c
     JOIN orders o ON o.customer_id = c.id
     JOIN order_items oi ON oi.order_id = o.id
     WHERE c.user_id = ? AND oi.product_id = ? AND o.status = 'delivered'
     LIMIT 1"
);
$stmt->execute([$user['id'], $productId]);
$customerId = $stmt->fetchColumn();

if (!$customerId) {
    respond(['error' => 'You can review a product after its order is delivered.'], 403);
}

try {
    $stmt = $pdo->prepare(
        'INSERT INTO reviews (customer_id, product_id, rating, comment)
         VALUES (?, ?, ?, ?)'
    );
    $stmt->execute([$customerId, $productId, $rating, $comment]);
} catch (PDOException $error) {
    if ($error->getCode() === '23000') {
        respond(['error' => 'You have already reviewed this product.'], 409);
    }

    throw $error;
}

respond(['message' => 'Review saved.'], 201);