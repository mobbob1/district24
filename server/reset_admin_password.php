<?php
// Reset admin password script
header('Content-Type: text/html');

// Include database connection
require_once 'db_connect.php';

echo "<h1>Admin Password Reset</h1>";

try {
    // Connect to database
    $conn = new PDO("mysql:host={$db_host};dbname={$db_name}", $db_user, $db_pass);
    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "<p style='color:green'>✓ Database connection successful</p>";
    
    // Generate a fresh password hash for 'admin123'
    $password = 'admin123';
    $hash = password_hash($password, PASSWORD_DEFAULT);
    
    echo "<p>Generated fresh hash for 'admin123': " . $hash . "</p>";
    
    // Update admin password
    $stmt = $conn->prepare("UPDATE users SET password = ? WHERE username = 'admin'");
    $stmt->execute([$hash]);
    
    if ($stmt->rowCount() > 0) {
        echo "<p style='color:green'>✓ Admin password updated successfully</p>";
    } else {
        echo "<p style='color:red'>✗ Failed to update admin password (user may not exist)</p>";
    }
    
    // Verify the password works
    $stmt = $conn->prepare("SELECT password FROM users WHERE username = 'admin'");
    $stmt->execute();
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($user && password_verify($password, $user['password'])) {
        echo "<p style='color:green'>✓ Password verification successful</p>";
    } else {
        echo "<p style='color:red'>✗ Password verification failed</p>";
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
