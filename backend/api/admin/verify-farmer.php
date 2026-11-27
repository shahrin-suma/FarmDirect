<?php
require_once __DIR__ . '/../_init.php';

if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
    respond(['error' => 'Use PUT.'], 405);
}

require_user(['admin']);
$data = input();
$farmerId = (int)($data['farmer_id'] ?? 0);
$verified = !empty($data['verified']) ? 1 : 0;

$stmt = db()->prepare('UPDATE farmers SET verified = ? WHERE id = ?');
$stmt->execute([$verified, $farmerId]);

respond(['message' => 'Farmer verification updated.']);