<?php
// Database connection parameters
$db_host = 'localhost';
$db_name = 'district24';
$db_user = 'root';  // Default XAMPP username
$db_pass = 'pass';      // Try with empty password (default XAMPP setup)

// Set up detailed error logging
function logDbError($message, $data = null) {
    $timestamp = date('Y-m-d H:i:s');
    $logFile = __DIR__ . '/db_connection.log';
    
    $logMessage = "[{$timestamp}] ERROR: {$message}";
    if ($data !== null) {
        $logMessage .= "\nData: " . json_encode($data, JSON_PRETTY_PRINT);
    }
    $logMessage .= "\n" . str_repeat('-', 80) . "\n";
    
    file_put_contents($logFile, $logMessage, FILE_APPEND);
}

// Log connection attempt
logDbError("Connection attempt", [
    'host' => $db_host,
    'database' => $db_name,
    'user' => $db_user,
    'using_password' => !empty($db_pass) ? 'YES' : 'NO'
]);

// Create connection using MySQLi
$conn = new mysqli($db_host, $db_user, $db_pass, $db_name);

// Check connection
if ($conn->connect_error) {
    logDbError("Connection failed", [
        'error_code' => $conn->connect_errno,
        'error_message' => $conn->connect_error
    ]);
    die("Connection failed: " . $conn->connect_error);
} else {
    logDbError("Connection successful", [
        'server_info' => $conn->server_info,
        'host_info' => $conn->host_info
    ]);
}

// Function to close the database connection
function closeConnection() {
    global $conn;
    $conn->close();
}