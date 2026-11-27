<?php
require_once __DIR__ . '/../_init.php';

$pdo = db();
$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $search = '%' . trim((string)($_GET['search'] ?? '')) . '%';

    // Farmer sees only their own products.
    if (($_GET['mine'] ?? '') === '1') {
        $user = require_user(['farmer']);

        $stmt = $pdo->prepare(
            'SELECT id FROM farmers WHERE user_id = ?'
        );
        $stmt->execute([$user['id']]);
        $farmerId = $stmt->fetchColumn();

        if (!$farmerId) {
            respond(['products' => []]);
        }

        $stmt = $pdo->prepare(
            'SELECT p.id, p.farmer_id, p.category_id, p.name,
                    p.price, p.unit, p.stock, p.description,
                    c.category_name, f.farm_name
             FROM products p
             JOIN categories c ON c.id = p.category_id
             JOIN farmers f ON f.id = p.farmer_id
             WHERE p.farmer_id = ? AND p.name LIKE ?
             ORDER BY p.created_at DESC'
        );
        $stmt->execute([$farmerId, $search]);
        respond(['products' => $stmt->fetchAll()]);
    }

    // Customers only see in-stock products from approved farms.
    $stmt = $pdo->prepare(
        'SELECT p.id, p.farmer_id, p.category_id, p.name,
                p.price, p.unit, p.stock, p.description,
                c.category_name, f.farm_name
         FROM products p
         JOIN categories c ON c.id = p.category_id
         JOIN farmers f ON f.id = p.farmer_id
         WHERE p.stock > 0
           AND f.verified = 1
           AND (
             p.name LIKE ?
             OR c.category_name LIKE ?
             OR f.farm_name LIKE ?
           )
         ORDER BY p.created_at DESC'
    );
    $stmt->execute([$search, $search, $search]);
    respond(['products' => $stmt->fetchAll()]);
}

if ($method !== 'POST') {
    respond(['error' => 'Use GET or POST.'], 405);
}

$user = require_user(['farmer', 'admin']);
$data = input();

$name = trim((string)($data['name'] ?? ''));
$price = filter_var($data['price'] ?? null, FILTER_VALIDATE_FLOAT);
$stock = filter_var($data['stock'] ?? null, FILTER_VALIDATE_INT);
$categoryId = filter_var($data['category_id'] ?? null, FILTER_VALIDATE_INT);
$unit = trim((string)($data['unit'] ?? ''));

$allowedUnits = ['kg', '500 g', 'piece', 'bunch', 'dozen', 'box'];

if (
    $name === '' ||
    $price === false ||
    $price < 0 ||
    $stock === false ||
    $stock < 0 ||
    !$categoryId ||
    !in_array($unit, $allowedUnits, true)
) {
    respond([
        'error' => 'Enter a product name, category, price, unit, and stock quantity.'
    ], 422);
}

if ($user['role'] === 'farmer') {
    $stmt = $pdo->prepare(
        'SELECT id FROM farmers WHERE user_id = ?'
    );
    $stmt->execute([$user['id']]);
    $farmerId = $stmt->fetchColumn();
} else {
    $farmerId = filter_var(
        $data['farmer_id'] ?? null,
        FILTER_VALIDATE_INT
    );
}

if (!$farmerId) {
    respond(['error' => 'A valid farmer is required.'], 422);
}

$stmt = $pdo->prepare(
    'INSERT INTO products
        (farmer_id, category_id, name, price, unit, stock, description)
     VALUES (?, ?, ?, ?, ?, ?, ?)'
);

$stmt->execute([
    $farmerId,
    $categoryId,
    $name,
    $price,
    $unit,
    $stock,
    trim((string)($data['description'] ?? '')),
]);

respond([
    'id' => (int)$pdo->lastInsertId(),
    'message' => 'Product added.'
], 201);