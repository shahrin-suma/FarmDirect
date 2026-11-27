<?php
require_once __DIR__ . '/../_init.php';

require_user(['admin']);

$stmt = db()->query(
    'SELECT u.id, u.name, u.email, u.role, u.is_active, u.created_at,
            f.id AS farmer_id, f.farm_name, f.verified
     FROM users u
     LEFT JOIN farmers f ON f.user_id = u.id
     ORDER BY u.created_at DESC'
);

respond(['users' => $stmt->fetchAll()]);