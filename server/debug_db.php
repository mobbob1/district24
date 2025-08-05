<?php
// Set error reporting to maximum
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Allow cross-origin requests for testing
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");

// Output buffer to collect all debug information
ob_start();

echo "=== District24 Database Connection Debug Tool ===\n\n";
echo "Time: " . date('Y-m-d H:i:s') . "\n\n";

// Database connection parameters from the actual file
require_once 'db_connect.php';

// Test database connection
echo "1. Testing Database Connection\n";
if ($conn) {
    echo "✓ Connection successful\n";
    echo "PDO attributes:\n";
    echo "- Driver name: " . $conn->getAttribute(PDO::ATTR_DRIVER_NAME) . "\n";
    echo "- Server version: " . $conn->getAttribute(PDO::ATTR_SERVER_VERSION) . "\n";
    echo "- Client version: " . $conn->getAttribute(PDO::ATTR_CLIENT_VERSION) . "\n";
} else {
    echo "✗ Connection failed\n";
    echo "Please check your database credentials in db_connect.php\n";
    echo "Current settings:\n";
    echo "- Host: $db_host\n";
    echo "- Database: $db_name\n";
    echo "- User: $db_user\n";
    echo "- Password: " . (empty($db_pass) ? "(empty)" : "(set)") . "\n";
    
    // End here if no connection
    $debug_output = ob_get_clean();
    echo json_encode(['success' => false, 'debug' => $debug_output]);
    exit();
}

// Test if the customers table exists
echo "\n2. Testing Customers Table\n";
try {
    $stmt = $conn->query("SHOW TABLES LIKE 'customers'");
    $tableExists = $stmt->rowCount() > 0;
    
    if ($tableExists) {
        echo "✓ 'customers' table exists\n";
        
        // Check table structure
        $stmt = $conn->query("DESCRIBE customers");
        $columns = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        echo "Table structure:\n";
        foreach ($columns as $column) {
            echo "- " . $column['Field'] . " (" . $column['Type'] . ")" . 
                 ($column['Null'] === 'NO' ? " NOT NULL" : "") . 
                 ($column['Key'] === 'PRI' ? " PRIMARY KEY" : "") . "\n";
        }
        
        // Check for required columns
        $requiredColumns = ['id', 'name', 'location', 'phone', 'email', 'age_range'];
        $foundColumns = array_column($columns, 'Field');
        $missingColumns = array_diff($requiredColumns, $foundColumns);
        
        if (empty($missingColumns)) {
            echo "✓ All required columns exist\n";
        } else {
            echo "✗ Missing columns: " . implode(', ', $missingColumns) . "\n";
            echo "Please add these columns to your table\n";
        }
    } else {
        echo "✗ 'customers' table does not exist\n";
        echo "SQL to create the table:\n";
        echo "CREATE TABLE `customers` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(100) NOT NULL,
  `location` varchar(255) NOT NULL,
  `phone` varchar(20) NOT NULL,
  `email` varchar(100) DEFAULT NULL,
  `age_range` varchar(20) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `phone` (`phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;\n";
    }
} catch (PDOException $e) {
    echo "✗ Error checking table: " . $e->getMessage() . "\n";
}

// Test sample insert (without actually inserting)
echo "\n3. Testing Sample Insert Query\n";
try {
    // Sample data that would come from the form
    $sampleData = [
        'name' => 'Test User',
        'location' => 'Test Location',
        'phone' => '1234567890',
        'email' => 'test@example.com',
        'ageRange' => '25-34'
    ];
    
    // Prepare the statement (but don't execute)
    $sql = "INSERT INTO customers (name, location, phone, email, age_range) VALUES (:name, :location, :phone, :email, :age_range)";
    $stmt = $conn->prepare($sql);
    
    // Bind parameters
    $stmt->bindParam(':name', $sampleData['name']);
    $stmt->bindParam(':location', $sampleData['location']);
    $stmt->bindParam(':phone', $sampleData['phone']);
    $stmt->bindParam(':email', $sampleData['email']);
    $stmt->bindParam(':age_range', $sampleData['ageRange']);
    
    echo "✓ Query preparation successful\n";
    echo "SQL: $sql\n";
    echo "Parameters:\n";
    foreach ($sampleData as $key => $value) {
        echo "- $key: $value\n";
    }
    
    // Check if the column names match
    if ($tableExists) {
        $mismatchedColumns = [];
        $columnMap = [
            'name' => 'name',
            'location' => 'location',
            'phone' => 'phone',
            'email' => 'email',
            'ageRange' => 'age_range'
        ];
        
        foreach ($columnMap as $formField => $dbColumn) {
            if (!in_array($dbColumn, $foundColumns)) {
                $mismatchedColumns[] = "$formField -> $dbColumn";
            }
        }
        
        if (empty($mismatchedColumns)) {
            echo "✓ All column mappings are correct\n";
        } else {
            echo "✗ Column mapping issues: " . implode(', ', $mismatchedColumns) . "\n";
        }
    }
} catch (PDOException $e) {
    echo "✗ Error preparing insert: " . $e->getMessage() . "\n";
}

// Check PHP error log
echo "\n4. Recent PHP Errors\n";
$errorLog = ini_get('error_log');
if (file_exists($errorLog)) {
    $errors = shell_exec("tail -n 20 " . escapeshellarg($errorLog));
    echo "Last 20 lines from error log ($errorLog):\n$errors\n";
} else {
    echo "Could not find PHP error log at: $errorLog\n";
    echo "Check your php.ini file for the error_log setting\n";
}

// Get the debug output
$debug_output = ob_get_clean();

// Return as JSON
echo json_encode([
    'success' => true,
    'debug' => $debug_output,
    'timestamp' => date('Y-m-d H:i:s')
]);
