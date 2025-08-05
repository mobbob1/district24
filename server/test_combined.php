<?php
// Set error reporting to maximum
error_reporting(E_ALL);
ini_set('display_errors', 1);

// Allow cross-origin requests for testing
header("Access-Control-Allow-Origin: *");
header("Content-Type: application/json; charset=UTF-8");

// Output buffer to collect all debug information
ob_start();

echo "=== District24 Combined Registration and Order Test ===\n\n";
echo "Time: " . date('Y-m-d H:i:s') . "\n\n";

// Include database connection
require_once 'db_connect.php';

// Check if connection was successful
if (!$conn) {
    echo "✗ Database connection failed\n";
    $debug_output = ob_get_clean();
    echo json_encode(['success' => false, 'debug' => $debug_output]);
    exit();
}

echo "✓ Database connection successful\n\n";

// Step 1: Check if menu_items table exists and has data
echo "1. Checking menu_items table\n";
try {
    $stmt = $conn->query("SHOW TABLES LIKE 'menu_items'");
    $tableExists = $stmt->rowCount() > 0;
    
    if ($tableExists) {
        echo "✓ 'menu_items' table exists\n";
        
        // Check if there are any items in the table
        $stmt = $conn->query("SELECT COUNT(*) as count FROM menu_items");
        $result = $stmt->fetch();
        $itemCount = $result['count'];
        
        echo "- Found $itemCount menu items\n";
        
        if ($itemCount === 0) {
            echo "⚠ Warning: No menu items found. This might cause order creation to fail.\n";
            
            // Insert sample menu items
            echo "- Inserting sample menu items...\n";
            $sampleItems = [
                ['name' => 'Classic Burger', 'description' => 'Beef patty with lettuce, tomato, and special sauce', 'price' => 12.99, 'category' => 'Burgers', 'is_available' => 1],
                ['name' => 'Chicken Sandwich', 'description' => 'Grilled chicken breast with avocado and aioli', 'price' => 11.99, 'category' => 'Sandwiches', 'is_available' => 1],
                ['name' => 'Caesar Salad', 'description' => 'Romaine lettuce, croutons, parmesan, and Caesar dressing', 'price' => 9.99, 'category' => 'Salads', 'is_available' => 1]
            ];
            
            foreach ($sampleItems as $item) {
                $stmt = $conn->prepare("INSERT INTO menu_items (name, description, price, category, is_available) VALUES (:name, :description, :price, :category, :is_available)");
                $stmt->execute($item);
            }
            
            echo "✓ Sample menu items inserted\n";
        }
    } else {
        echo "✗ 'menu_items' table does not exist\n";
        echo "- Creating menu_items table...\n";
        
        $conn->exec("CREATE TABLE IF NOT EXISTS `menu_items` (
            `id` int(11) NOT NULL AUTO_INCREMENT,
            `name` varchar(100) NOT NULL,
            `description` text DEFAULT NULL,
            `price` decimal(10,2) NOT NULL,
            `category` varchar(50) NOT NULL,
            `image_url` varchar(255) DEFAULT NULL,
            `is_available` tinyint(1) NOT NULL DEFAULT 1,
            PRIMARY KEY (`id`),
            UNIQUE KEY `name` (`name`)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;");
        
        // Insert sample menu items
        echo "- Inserting sample menu items...\n";
        $sampleItems = [
            ['name' => 'Classic Burger', 'description' => 'Beef patty with lettuce, tomato, and special sauce', 'price' => 12.99, 'category' => 'Burgers', 'is_available' => 1],
            ['name' => 'Chicken Sandwich', 'description' => 'Grilled chicken breast with avocado and aioli', 'price' => 11.99, 'category' => 'Sandwiches', 'is_available' => 1],
            ['name' => 'Caesar Salad', 'description' => 'Romaine lettuce, croutons, parmesan, and Caesar dressing', 'price' => 9.99, 'category' => 'Salads', 'is_available' => 1]
        ];
        
        foreach ($sampleItems as $item) {
            $stmt = $conn->prepare("INSERT INTO menu_items (name, description, price, category, is_available) VALUES (:name, :description, :price, :category, :is_available)");
            $stmt->execute($item);
        }
        
        echo "✓ menu_items table created and sample items inserted\n";
    }
} catch (PDOException $e) {
    echo "✗ Error checking menu_items table: " . $e->getMessage() . "\n";
}

// Step 2: Test customer registration
echo "\n2. Testing customer registration\n";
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
    
    echo "✓ Customer registration successful (ID: $customerId)\n";
    
    // Step 3: Test order creation
    echo "\n3. Testing order creation\n";
    
    try {
        // Begin transaction
        $conn->beginTransaction();
        
        // Generate a unique order number
        $orderNumber = 'ORD-' . date('Ymd') . '-' . substr(uniqid(), -6);
        
        // Get menu items for the order
        $stmt = $conn->query("SELECT * FROM menu_items LIMIT 2");
        $menuItems = $stmt->fetchAll();
        
        if (count($menuItems) === 0) {
            throw new Exception("No menu items found for order creation test");
        }
        
        echo "- Using " . count($menuItems) . " menu items for test order\n";
        
        // Prepare order items
        $orderItems = [];
        $totalAmount = 0;
        
        foreach ($menuItems as $item) {
            $quantity = rand(1, 3);
            $orderItems[] = [
                'name' => $item['name'],
                'price' => $item['price'],
                'quantity' => $quantity,
                'notes' => 'Test note'
            ];
            $totalAmount += $item['price'] * $quantity;
        }
        
        // Create the order
        $stmt = $conn->prepare("INSERT INTO orders (customer_id, order_number, total_amount, notes, status) 
                              VALUES (:customer_id, :order_number, :total_amount, :notes, :status)");
        
        $notes = "Test order";
        $status = "pending";
        
        $stmt->bindParam(':customer_id', $customerId);
        $stmt->bindParam(':order_number', $orderNumber);
        $stmt->bindParam(':total_amount', $totalAmount);
        $stmt->bindParam(':notes', $notes);
        $stmt->bindParam(':status', $status);
        
        $stmt->execute();
        
        // Get the new order ID
        $orderId = $conn->lastInsertId();
        
        echo "- Order created with ID: $orderId\n";
        
        // Insert order items
        $stmt = $conn->prepare("INSERT INTO order_items (order_id, item_name, quantity, price, notes) 
                              VALUES (:order_id, :item_name, :quantity, :price, :notes)");
        
        foreach ($orderItems as $item) {
            $stmt->bindParam(':order_id', $orderId);
            $stmt->bindParam(':item_name', $item['name']);
            $stmt->bindParam(':quantity', $item['quantity']);
            $stmt->bindParam(':price', $item['price']);
            $stmt->bindParam(':notes', $item['notes']);
            $stmt->execute();
        }
        
        // Commit the transaction
        $conn->commit();
        
        echo "✓ Order creation successful\n";
        echo "- Order Number: $orderNumber\n";
        echo "- Total Amount: $totalAmount\n";
        
    } catch (Exception $e) {
        // Rollback the transaction if something failed
        $conn->rollBack();
        echo "✗ Order creation failed: " . $e->getMessage() . "\n";
    }
    
} catch (PDOException $e) {
    echo "✗ Customer registration failed: " . $e->getMessage() . "\n";
}

// Get the debug output
$debug_output = ob_get_clean();

// Return as JSON
echo json_encode([
    'success' => true,
    'debug' => $debug_output,
    'timestamp' => date('Y-m-d H:i:s')
]);
