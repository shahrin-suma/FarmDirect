<?php
require_once __DIR__ . '/../_init.php';

$user = require_user(['farmer', 'admin']);
$id = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT);

if (!$id) {
    respond(['error' => 'A valid product id is required.'], 422);
}

$pdo = db();
$stmt = $pdo->prepare(
    'SELECT p.*, f.user_id
     FROM products p
     JOIN farmers f ON f.id = p.farmer_id
     WHERE p.id = ?'
);
$stmt->execute([$id]);
$product = $stmt->fetch();

if (!$product) {
    respond(['error' => 'Product not found.'], 404);
}

if (
    $user['role'] === 'farmer' &&
    (int)$product['user_id'] !== (int)$user['id']
) {
    respond(['error' => 'You can only change your own products.'], 403);
}

if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
    $data = input();

    $name = trim((string)($data['name'] ?? $product['name']));
    $categoryId = filter_var(
        $data['category_id'] ?? $product['category_id'],
        FILTER_VALIDATE_INT
    );
    $price = filter_var(
        $data['price'] ?? $product['price'],
        FILTER_VALIDATE_FLOAT
    );
    $unit = trim((string)($data['unit'] ?? ($product['unit'] ?? 'kg')));
    $stock = filter_var(
        $data['stock'] ?? $product['stock'],
        FILTER_VALIDATE_INT
    );

    $allowedUnits = ['kg', '500 g', 'piece', 'bunch', 'dozen', 'box'];

    if (
        $name === '' ||
        !$categoryId ||
        $price === false ||
        $price < 0 ||
        $stock === false ||
        $stock < 0 ||
        !in_array($unit, $allowedUnits, true)
    ) {
        respond([
            'error' => 'Enter a valid name, category, price, unit, and stock quantity.'
        ], 422);
    }

    $stmt = $pdo->prepare(
        'UPDATE products
         SET name = ?, category_id = ?, price = ?, unit = ?,
             stock = ?, description = ?
         WHERE id = ?'
    );

    $stmt->execute([
        $name,
        $categoryId,
        $price,
        $unit,
        $stock,
        trim((string)($data['description'] ?? $product['description'])),
        $id,
    ]);

    respond(['message' => 'Product updated.']);
}

if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    try {
        $stmt = $pdo->prepare('DELETE FROM products WHERE id = ?');
        $stmt->execute([$id]);
    } catch (PDOException $error) {
        if ($error->getCode() === '23000') {
            respond([
                'error' => 'This product is in an order history, so it cannot be deleted. Set its stock to 0 instead.'
            ], 409);
        }

        throw $error;
    }

    respond(['message' => 'Product deleted.']);
}

respond(['error' => 'Use PUT or DELETE.'], 405);