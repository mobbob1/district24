<?php
// Fix users table script
header('Content-Type: text/html');

// Include database connection
require_once 'db_connect.php';

echo "<h1>Users Table Fix</h1>";

try {
    // Connect to database
    $conn = new PDO("mysql:host={$db_host};dbname={$db_name}", $db_user, $db_pass);
    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "<p style='color:green'>✓ Database connection successful</p>";
    
    // 1. Add last_login column if it doesn't exist
    $stmt = $conn->query("SHOW COLUMNS FROM users LIKE 'last_login'");
    $lastLoginExists = $stmt->rowCount() > 0;
    
    if (!$lastLoginExists) {
        $conn->exec("ALTER TABLE `users` ADD COLUMN `last_login` datetime DEFAULT NULL");
        echo "<p style='color:green'>✓ Added last_login column to users table</p>";
    } else {
        echo "<p style='color:blue'>ℹ last_login column already exists</p>";
    }
    
    // 2. Update admin password to correct hash for 'admin123'
    $correctHash = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';
    $stmt = $conn->prepare("UPDATE `users` SET `password` = ? WHERE `username` = 'admin'");
    $stmt->execute([$correctHash]);
    
    if ($stmt->rowCount() > 0) {
        echo "<p style='color:green'>✓ Updated admin password hash</p>";
    } else {
        echo "<p style='color:orange'>⚠ Admin password hash was not changed (may already be correct)</p>";
    }
    
    // Verify fixes
    echo "<h2>Verification</h2>";
    
    // Check admin password
    $stmt = $conn->query("SELECT password FROM users WHERE username = 'admin'");
    $admin = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($admin && $admin['password'] === $correctHash) {
        echo "<p style='color:green'>✓ Admin password hash is now correct</p>";
    } else {
        echo "<p style='color:red'>✗ Admin password hash is still incorrect</p>";
    }
    
    // Check last_login column
    $stmt = $conn->query("SHOW COLUMNS FROM users LIKE 'last_login'");
    if ($stmt->rowCount() > 0) {
        echo "<p style='color:green'>✓ last_login column exists</p>";
    } else {
        echo "<p style='color:red'>✗ last_login column is still missing</p>";
    }
    
    echo "<h2>Next Steps</h2>";
    echo "<p>Try logging in with:</p>";
    echo "<ul>";
    echo "<li>Username: <strong>admin</strong></li>";
    echo "<li>Password: <strong>admin123</strong></li>";
    echo "</ul>";
    echo "<p><a href='../client/'>Go to Login Page</a></p>";
    
} catch (PDOException $e) {
    echo "<p style='color:red'>✗ Database error: " . $e->getMessage() . "</p>";
}
?>
