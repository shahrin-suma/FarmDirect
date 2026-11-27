<?php
require_once __DIR__ . '/../_init.php';

require_user(['admin']);
$pdo = db();

$summary = $pdo->query(
    "SELECT COUNT(*) AS order_count,
            COALESCE(SUM(
                CASE WHEN status <> 'cancelled' THEN total_amount ELSE 0 END
            ), 0) AS sales_total
     FROM orders"
)->fetch();

$summary['farmer_count'] = (int)$pdo
    ->query("SELECT COUNT(*) FROM users WHERE role = 'farmer'")
    ->fetchColumn();

$summary['customer_count'] = (int)$pdo
    ->query("SELECT COUNT(*) FROM users WHERE role = 'customer'")
    ->fetchColumn();

$summary['product_count'] = (int)$pdo
    ->query('SELECT COUNT(*) FROM products')
    ->fetchColumn();

$daily = $pdo->query(
    "SELECT DATE(created_at) AS sale_date,
            COUNT(*) AS orders,
            SUM(total_amount) AS sales
     FROM orders
     WHERE status <> 'cancelled'
     GROUP BY DATE(created_at)
     ORDER BY sale_date DESC
     LIMIT 14"
)->fetchAll();

respond(['summary' => $summary, 'daily' => $daily]);