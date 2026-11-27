<?php
require_once __DIR__ . '/config/database.php';

$pdo = db();
$adminExists = (int)$pdo
    ->query("SELECT COUNT(*) FROM users WHERE role = 'admin'")
    ->fetchColumn() > 0;

$message = '';

if (!$adminExists && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $name = trim($_POST['name'] ?? '');
    $email = strtolower(trim($_POST['email'] ?? ''));
    $password = $_POST['password'] ?? '';

    if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 8) {
        $message = 'Enter your name, a valid email, and a password with at least 8 characters.';
    } else {
        $stmt = $pdo->prepare(
            "INSERT INTO users (name, email, password, role, is_active)
             VALUES (?, ?, ?, 'admin', 1)"
        );

        try {
            $stmt->execute([
                $name,
                $email,
                password_hash($password, PASSWORD_DEFAULT),
            ]);
            $adminExists = true;
            $message = 'Administrator account created. You can now log in.';
        } catch (PDOException $error) {
            $message = 'That email may already be registered. Check the users table.';
        }
    }
}
?>

<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <title>Create FarmDirect administrator</title>
</head>
<body>
    <h1>Create the first FarmDirect administrator</h1>

    <?php if ($adminExists): ?>
        <p>An administrator account already exists. Setup is locked.</p>
    <?php else: ?>
        <p>Choose your own admin name, email, and password.</p>

        <?php if ($message !== ''): ?>
            <p><?= htmlspecialchars($message, ENT_QUOTES, 'UTF-8') ?></p>
        <?php endif; ?>

        <form method="post">
            <p><label>Name<br><input name="name" required></label></p>
            <p><label>Email<br><input name="email" type="email" required></label></p>
            <p><label>Password — at least 8 characters<br>
                <input name="password" type="password" minlength="8" required>
            </label></p>
            <button type="submit">Create administrator account</button>
        </form>
    <?php endif; ?>
</body>
</html>