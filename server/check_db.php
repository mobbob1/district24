<?php
// Database check script
header('Content-Type: text/html');

// Include database connection
require_once 'db_connect.php';

echo "<h1>Database Check</h1>";

try {
    // Connect to database
    $conn = new PDO("mysql:host={$db_host};dbname={$db_name}", $db_user, $db_pass);
    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "<p style='color:green'>✓ Database connection successful</p>";
    
    // Check if users table exists
    $stmt = $conn->query("SHOW TABLES LIKE 'users'");
    $tableExists = $stmt->rowCount() > 0;
    
    if ($tableExists) {
        echo "<p style='color:green'>✓ Users table exists</p>";
        
        // Check if admin user exists
        $stmt = $conn->query("SELECT id, username, password, role, status FROM users WHERE username = 'admin'");
        $adminExists = $stmt->rowCount() > 0;
        
        if ($adminExists) {
            $admin = $stmt->fetch(PDO::FETCH_ASSOC);
            echo "<p style='color:green'>✓ Admin user exists</p>";
            echo "<p>Admin ID: {$admin['id']}</p>";
            echo "<p>Admin Role: {$admin['role']}</p>";
            echo "<p>Admin Status: {$admin['status']}</p>";
            echo "<p>Password Hash: " . substr($admin['password'], 0, 20) . "...</p>";
            
            // Verify if the default password works
            $defaultPassword = 'admin123';
            $passwordVerifies = password_verify($defaultPassword, $admin['password']);
            
            if ($passwordVerifies) {
                echo "<p style='color:green'>✓ Default password verification successful</p>";
            } else {
                echo "<p style='color:red'>✗ Default password verification failed</p>";
                
                // Show what the correct hash should be
                $correctHash = password_hash($defaultPassword, PASSWORD_DEFAULT);
                echo "<p>Expected hash for 'admin123': " . $correctHash . "</p>";
            }
        } else {
            echo "<p style='color:red'>✗ Admin user does not exist</p>";
            
            // Show SQL to create admin user
            echo "<h3>SQL to create admin user:</h3>";
            echo "<pre>
INSERT INTO `users` (`username`, `password`, `full_name`, `email`, `role`, `created_at`)
VALUES ('admin', '" . password_hash('admin123', PASSWORD_DEFAULT) . "', 'Administrator', 'admin@district24.com', 'admin', NOW());

UPDATE `users` SET `created_by` = 1 WHERE `id` = 1;
</pre>";
        }
    } else {
        echo "<p style='color:red'>✗ Users table does not exist</p>";
        
        // Show SQL to create users table
        echo "<h3>SQL to create users table:</h3>";
        echo "<pre>
CREATE TABLE IF NOT EXISTS `users` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `username` varchar(50) NOT NULL UNIQUE,
  `password` varchar(255) NOT NULL,
  `full_name` varchar(100) NOT NULL,
  `email` varchar(100) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `role` enum('admin','manager','attendant') NOT NULL DEFAULT 'attendant',
  `status` enum('active','inactive','suspended') NOT NULL DEFAULT 'active',
  `profile_image` varchar(255) DEFAULT NULL,
  `created_by` int(11) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `created_by` (`created_by`),
  CONSTRAINT `users_ibfk_1` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Insert default admin user (password: admin123)
INSERT INTO `users` (`username`, `password`, `full_name`, `email`, `role`, `created_at`)
VALUES ('admin', '" . password_hash('admin123', PASSWORD_DEFAULT) . "', 'Administrator', 'admin@district24.com', 'admin', NOW());

-- Update the first user's created_by to reference itself
UPDATE `users` SET `created_by` = 1 WHERE `id` = 1;
</pre>";
    }
    
    // Check for last_login column
    if ($tableExists) {
        $stmt = $conn->query("SHOW COLUMNS FROM users LIKE 'last_login'");
        $lastLoginExists = $stmt->rowCount() > 0;
        
        if (!$lastLoginExists) {
            echo "<p style='color:orange'>⚠ last_login column is missing from users table</p>";
            echo "<h3>SQL to add last_login column:</h3>";
            echo "<pre>ALTER TABLE `users` ADD COLUMN `last_login` datetime DEFAULT NULL;</pre>";
        }
    }
    
} catch (PDOException $e) {
    echo "<p style='color:red'>✗ Database error: " . $e->getMessage() . "</p>";
}
?>
