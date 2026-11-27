<?php
require_once __DIR__ . '/../_init.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    $stmt = db()->query(
        'SELECT id, category_name
         FROM categories
         ORDER BY category_name'
    );

    respond(['categories' => $stmt->fetchAll()]);
}

if ($method === 'POST') {
    require_user(['admin']);

    $data = input();
    $name = trim((string)($data['category_name'] ?? ''));

    if ($name === '') {
        respond(['error' => 'Enter a category name.'], 422);
    }

    try {
        $stmt = db()->prepare(
            'INSERT INTO categories (category_name)
             VALUES (?)'
        );
        $stmt->execute([$name]);
    } catch (PDOException $error) {
        if ($error->getCode() === '23000') {
            respond(['error' => 'That category already exists.'], 409);
        }

        throw $error;
    }

    respond([
        'id' => (int)db()->lastInsertId(),
        'category_name' => $name,
    ], 201);
}

if ($method === 'DELETE') {
    require_user(['admin']);

    $id = filter_var(
        $_GET['id'] ?? null,
        FILTER_VALIDATE_INT
    );

    if (!$id) {
        respond(['error' => 'Choose a valid category.'], 422);
    }

    try {
        $stmt = db()->prepare(
            'DELETE FROM categories WHERE id = ?'
        );
        $stmt->execute([$id]);
    } catch (PDOException $error) {
        if ($error->getCode() === '23000') {
            respond([
                'error' => 'A product uses this category. Remove or reassign that product first.'
            ], 409);
        }

        throw $error;
    }

    respond(['message' => 'Category removed.']);
}

respond(['error' => 'Use GET, POST, or DELETE.'], 405);