<?php
// Set error reporting to maximum
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Allow cross-origin requests for testing
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");

// Include database connection
require_once 'db_connect.php';

// Check if connection was successful
if (!$conn) {
    echo json_encode(['success' => false, 'msg' => 'Database connection failed']);
    exit();
}

echo json_encode([
    'success' => true, 
    'msg' => 'Database connection successful',
    'test_type' => 'connection'
]);

// Test customer registration
$customerData = [
    'name' => 'Test Customer',
    'location' => 'Test Location',
    'phone' => '1234567890' . rand(100, 999), // Random suffix to avoid duplicate
    'email' => 'test' . rand(100, 999) . '@example.com',
    'ageRange' => '25-34'
];

try {
    // Insert customer
    $stmt = $conn->prepare("INSERT INTO customers (name, location, phone, email, age_range) VALUES (:name, :location, :phone, :email, :age_range)");
    
    // Bind parameters
    $stmt->bindParam(':name', $customerData['name']);
    $stmt->bindParam(':location', $customerData['location']);
    $stmt->bindParam(':phone', $customerData['phone']);
    $stmt->bindParam(':email', $customerData['email']);
    $stmt->bindParam(':age_range', $customerData['ageRange']);
    
    // Execute the statement
    $stmt->execute();
    
    // Get the ID of the newly inserted customer
    $customerId = $conn->lastInsertId();
    
    echo json_encode([
        'success' => true,
        'msg' => 'Customer registration test successful',
        'customer_id' => $customerId,
        'test_type' => 'customer_registration'
    ]);
    
} catch (PDOException $e) {
    echo json_encode([
        'success' => false,
        'msg' => 'Customer registration test failed: ' . $e->getMessage(),
        'test_type' => 'customer_registration'
    ]);
}

// Close the database connection
$conn = null;
