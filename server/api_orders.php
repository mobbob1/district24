<?php
// Allow cross-origin requests
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");
header("Access-Control-Allow-Methods: POST, GET, PUT, DELETE, OPTIONS");
header("Content-Type: application/json; charset=UTF-8");

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Include database connection
require_once 'db_connect.php';

// Function to verify JWT token and extract user info
function verifyToken() {
    $headers = getallheaders();
    
    // Check if Authorization header exists
    if (!isset($headers['Authorization'])) {
        return null;
    }
    
    $authHeader = $headers['Authorization'];
    $token = str_replace('Bearer ', '', $authHeader);
    
    // Secret key - should match the one used to create the token
    $secret_key = "district24_secret_key"; // In production, use a secure environment variable
    
    try {
        // Split the token
        $tokenParts = explode('.', $token);
        if (count($tokenParts) != 3) {
            return null;
        }
        
        // Get payload
        $payload = base64_decode(str_replace(['-', '_'], ['+', '/'], $tokenParts[1]));
        $payload = json_decode($payload, true);
        
        // Check if token is expired
        if (isset($payload['exp']) && $payload['exp'] < time()) {
            return null;
        }
        
        return $payload;
    } catch (Exception $e) {
        return null;
    }
}

// Check if connection was successful
if (!$conn) {
    http_response_code(500); // Internal Server Error
    echo json_encode(['success' => false, 'msg' => 'Database connection failed']);
    exit();
}

// Helper function to generate a unique order number
function generateOrderNumber() {
    return 'ORD-' . date('Ymd') . '-' . substr(uniqid(), -6);
}

// Set up detailed error logging
function logOrderError($message, $data = null) {
    try {
        $timestamp = date('Y-m-d H:i:s');
        $logMessage = "[$timestamp] $message\n";
        
        if ($data !== null) {
            $logMessage .= "Data: " . json_encode($data, JSON_PRETTY_PRINT) . "\n";
        }
        
        $logMessage .= "--------------------------------------------------------------------------------\n";
        
        // Use absolute path for the log file
        $logFile = __DIR__ . '/order_errors.log';
        
        // Check if file exists and is writable, or if we can create it
        if ((file_exists($logFile) && is_writable($logFile)) || is_writable(dirname($logFile))) {
            file_put_contents($logFile, $logMessage, FILE_APPEND);
        } else {
            // Log to PHP error log if we can't write to our log file
            error_log("Could not write to order_errors.log. Message was: $message");
        }
    } catch (Exception $e) {
        // Fallback to PHP error log
        error_log("Error writing to order log: " . $e->getMessage());
    }
}

// Route the request based on the HTTP method
$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        // Get order(s)
        handleGetRequest();
        break;
    case 'POST':
        // Create a new order
        handlePostRequest();
        break;
    case 'PUT':
        // Update order status
        handlePutRequest();
        break;
    case 'DELETE':
        // Cancel an order
        handleDeleteRequest();
        break;
    default:
        http_response_code(405); // Method Not Allowed
        echo json_encode(['success' => false, 'msg' => 'Method not allowed']);
        break;
}

// Close the database connection
closeConnection();

// Handle GET requests (retrieve orders)
function handleGetRequest() {
    global $conn;
    
    // Verify token and get user info
    $user = verifyToken();
    $isRestaurantAttendant = $user && $user['role'] === 'restaurant attendant';
    
    // Get query parameters
    $id = isset($_GET['id']) ? $_GET['id'] : null;
    $status = isset($_GET['status']) ? $_GET['status'] : null;
    $type = isset($_GET['type']) ? $_GET['type'] : null;
    $orderNumber = isset($_GET['order_number']) ? $_GET['order_number'] : null;
    $customerId = isset($_GET['customer_id']) ? $_GET['customer_id'] : null;
    
    try {
        // Handle dashboard statistics request
        if ($type === 'stats') {
            $totalOrdersQuery = "SELECT COUNT(*) as total FROM orders";
            $avgDeliveryTimeQuery = "SELECT AVG(TIMESTAMPDIFF(MINUTE, created_at, updated_at)) as avg_time 
                                    FROM orders 
                                    WHERE status = 'delivered'";
            
            // If restaurant attendant, restrict to their orders only
            if ($isRestaurantAttendant) {
                $totalOrdersQuery .= " WHERE created_by = ?";
                $avgDeliveryTimeQuery .= " AND created_by = ?";
            }
            
            // Get total orders
            $stmt = $conn->prepare($totalOrdersQuery);
            if ($isRestaurantAttendant) {
                $stmt->bind_param("i", $user['id']);
            }
            $stmt->execute();
            $result = $stmt->get_result();
            $totalOrders = $result->fetch_assoc();
            
            // Get average delivery time
            $stmt = $conn->prepare($avgDeliveryTimeQuery);
            if ($isRestaurantAttendant) {
                $stmt->bind_param("i", $user['id']);
            }
            $stmt->execute();
            $result = $stmt->get_result();
            $avgTime = $result->fetch_assoc();
            
            // Return stats
            http_response_code(200);
            echo json_encode([
                'success' => true,
                'totalOrders' => (int)$totalOrders['total'],
                'averageDeliveryTime' => $avgTime['avg_time'] ? round((float)$avgTime['avg_time']) : 0
            ]);
            return;
        }
        
        // Handle recent orders request
        if ($type === 'recent') {
            $recentOrdersQuery = "SELECT o.id, o.order_number, o.total_amount, o.status, 
                                 o.created_at as order_time, o.updated_at as delivery_time,
                                 c.name as customer_name, c.phone as customer_phone
                                 FROM orders o
                                 JOIN customers c ON o.customer_id = c.id
                                 ORDER BY o.created_at DESC
                                 LIMIT 5";
            
            // If restaurant attendant, restrict to their orders only
            if ($isRestaurantAttendant) {
                $recentOrdersQuery = "SELECT o.id, o.order_number, o.total_amount, o.status, 
                                     o.created_at as order_time, o.updated_at as delivery_time,
                                     c.name as customer_name, c.phone as customer_phone
                                     FROM orders o
                                     JOIN customers c ON o.customer_id = c.id
                                     WHERE o.created_by = ?
                                     ORDER BY o.created_at DESC
                                     LIMIT 5";
            }
            
            $stmt = $conn->prepare($recentOrdersQuery);
            if ($isRestaurantAttendant) {
                $stmt->bind_param("i", $user['id']);
            }
            $stmt->execute();
            $result = $stmt->get_result();
            $recentOrders = [];
            while ($row = $result->fetch_assoc()) {
                $recentOrders[] = $row;
            }
            
            // Return recent orders
            http_response_code(200);
            echo json_encode([
                'success' => true,
                'orders' => $recentOrders
            ]);
            return;
        }
        
        if ($id) {
            // Get a specific order by ID
            $query = "SELECT o.*, c.name as customer_name, c.phone as customer_phone, 
                     (SELECT COUNT(*) FROM order_items WHERE order_id = o.id) as item_count 
                     FROM orders o
                     JOIN customers c ON o.customer_id = c.id
                     WHERE o.id = ?";
            
            // If restaurant attendant, restrict to their orders only
            if ($isRestaurantAttendant) {
                $query .= " AND o.created_by = ?";
            }
            
            $stmt = $conn->prepare($query);
            
            if ($isRestaurantAttendant) {
                $stmt->bind_param("ii", $id, $user['id']);
            } else {
                $stmt->bind_param("i", $id);
            }
            
            $stmt->execute();
            $result = $stmt->get_result();
            $order = $result->fetch_assoc();
            
            if (!$order) {
                http_response_code(404);
                echo json_encode(['success' => false, 'msg' => 'Order not found']);
                return;
            }
            
            // Get order items
            $stmt = $conn->prepare("SELECT * FROM order_items WHERE order_id = ?");
            $stmt->bind_param("i", $id);
            $stmt->execute();
            $result = $stmt->get_result();
            $items = [];
            while ($row = $result->fetch_assoc()) {
                $items[] = $row;
            }
            
            $order['items'] = $items;
            
            http_response_code(200);
            echo json_encode([
                'success' => true, 
                'order' => $order,
                'data' => [
                    'id' => $order['id'],
                    'order_number' => $order['order_number'],
                    'total_amount' => $order['total_amount'],
                    'customer_name' => $order['customer_name'],
                    'created_at' => $order['created_at'],
                    'items' => $items
                ]
            ]);
        } else {
            // Get all orders or filter by status
            $query = "SELECT o.*, c.name as customer_name, c.phone as customer_phone, 
                     (SELECT COUNT(*) FROM order_items WHERE order_id = o.id) as item_count 
                     FROM orders o
                     JOIN customers c ON o.customer_id = c.id";
            
            $params = [];
            $whereAdded = false;
            
            // Check for order_number parameter
            if (isset($_GET['order_number']) && !empty($_GET['order_number'])) {
                $query .= " WHERE o.order_number = ?";
                $params[] = $_GET['order_number'];
                $whereAdded = true;
            }
            
            // Check for customer_id parameter
            if (isset($_GET['customer_id']) && !empty($_GET['customer_id'])) {
                if ($whereAdded) {
                    $query .= " AND o.customer_id = ?";
                } else {
                    $query .= " WHERE o.customer_id = ?";
                    $whereAdded = true;
                }
                $params[] = $_GET['customer_id'];
            }
            
            // Add status filter if provided
            if ($status && $status !== 'all') {
                if ($whereAdded) {
                    $query .= " AND o.status = ?";
                } else {
                    $query .= " WHERE o.status = ?";
                    $whereAdded = true;
                }
                $params[] = $status;
            }
            
            // If restaurant attendant, restrict to their orders only
            if ($isRestaurantAttendant) {
                if ($whereAdded) {
                    $query .= " AND o.created_by = ?";
                } else {
                    $query .= " WHERE o.created_by = ?";
                }
                $params[] = $user['id'];
            }
            
            $query .= " ORDER BY o.created_at DESC";
            
            $stmt = $conn->prepare($query);
            foreach ($params as $i => $param) {
                $stmt->bind_param(str_repeat("s", count($params)), ...array_values($params));
            }
            $stmt->execute();
            $result = $stmt->get_result();
            $orders = [];
            while ($row = $result->fetch_assoc()) {
                $orders[] = $row;
            }
            
            http_response_code(200);
            echo json_encode(['success' => true, 'orders' => $orders]);
        }
    } catch (mysqli_sql_exception $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'msg' => 'Database error: ' . $e->getMessage()]);
    }
}

// Handle POST requests (create new order)
function handlePostRequest() {
    global $conn;
    
    // Get the posted data
    $data = json_decode(file_get_contents("php://input"), true);
    
    // Verify token and get user info
    $user = verifyToken();
    
    // Log the incoming order request
    logOrderError('Incoming order request', $data);
    
    // Validate required fields
    if (!isset($data['customer_id']) || !isset($data['items']) || empty($data['items'])) {
        logOrderError('Missing required fields', $data);
        http_response_code(400);
        echo json_encode(['success' => false, 'msg' => 'Missing required fields']);
        return;
    }
    
    try {
        // Begin transaction
        $conn->begin_transaction();
        logOrderError('Transaction started');
        
        // Generate a unique order number
        $orderNumber = generateOrderNumber();
        logOrderError('Order number generated', ['order_number' => $orderNumber]);
        
        // Calculate total amount
        $totalAmount = 0;
        foreach ($data['items'] as $item) {
            $totalAmount += $item['price'] * $item['quantity'];
        }
        logOrderError('Total amount calculated', ['total_amount' => $totalAmount]);
        
        // Create the order
        $stmt = $conn->prepare("INSERT INTO orders (customer_id, order_number, total_amount, notes, status, created_by) 
                              VALUES (?, ?, ?, ?, ?, ?)");
        
        $status = $data['status'] ?? 'pending';
        $notes = $data['notes'] ?? null;
        
        // Check if user info exists and has an id field, otherwise try user_id field
        $userId = null;
        if ($user) {
            if (isset($user['id'])) {
                $userId = $user['id'];
            } elseif (isset($user['user_id'])) {
                $userId = $user['user_id'];
            }
        }
        
        logOrderError('Preparing to insert order', [
            'customer_id' => $data['customer_id'],
            'order_number' => $orderNumber,
            'total_amount' => $totalAmount,
            'notes' => $notes,
            'status' => $status,
            'created_by' => $userId
        ]);
        
        // Bind parameters using MySQLi bind_param
        $stmt->bind_param("isdssi", $customerId, $orderNumber, $totalAmount, $notes, $status, $userId);
        
        $customerId = (int)$data['customer_id'];
        
        try {
            $stmt->execute();
            logOrderError('Order insert result', ['success' => 'true']);
            
            if (!$stmt->affected_rows) {
                logOrderError('Order insert failed', [
                    'error_info' => $stmt->error_list,
                    'error_code' => $stmt->errno
                ]);
                throw new mysqli_sql_exception('Failed to insert order');
            }
        } catch (mysqli_sql_exception $e) {
            logOrderError('MySQLi Exception during order insert', [
                'error_message' => $e->getMessage(),
                'error_code' => $e->getCode(),
                'error_state' => $e->sqlstate ?? 'unknown',
                'error_number' => $e->errno ?? 'unknown'
            ]);
            throw $e;
        }
        
        // Get the new order ID
        $orderId = $conn->insert_id;
        logOrderError('Order ID generated', ['order_id' => $orderId]);
        
        // Insert order items
        $stmt = $conn->prepare("INSERT INTO order_items (order_id, item_name, quantity, price, notes) 
                              VALUES (?, ?, ?, ?, ?)");
        
        logOrderError('Preparing to insert order items', ['item_count' => count($data['items'])]);
        
        foreach ($data['items'] as $item) {
            // Create variables for binding
            $itemName = $item['name'];
            $quantity = (int)$item['quantity'];
            $price = (float)$item['price'];
            $itemNotes = $item['notes'] ?? null;
            
            logOrderError('Binding order item parameters', [
                'order_id' => $orderId,
                'item_name' => $itemName,
                'quantity' => $quantity,
                'price' => $price,
                'notes' => $itemNotes
            ]);
            
            // Bind parameters using MySQLi bind_param
            $stmt->bind_param("isids", $orderId, $itemName, $quantity, $price, $itemNotes);
            
            try {
                $stmt->execute();
                logOrderError('Order item insert result', [
                    'success' => 'true',
                    'item_name' => $itemName
                ]);
                
                if (!$stmt->affected_rows) {
                    logOrderError('Order item insert failed', [
                        'error_info' => $stmt->error_list,
                        'error_code' => $stmt->errno
                    ]);
                    throw new mysqli_sql_exception('Failed to insert order item');
                }
            } catch (mysqli_sql_exception $e) {
                logOrderError('MySQLi Exception during order item insert', [
                    'error_message' => $e->getMessage(),
                    'error_code' => $e->getCode(),
                    'error_state' => $e->sqlstate ?? 'unknown',
                    'error_number' => $e->errno ?? 'unknown'
                ]);
                throw $e;
            }
        }
        
        // Commit the transaction
        $conn->commit();
        logOrderError('Transaction committed successfully');
        
        // Get customer name for the response
        $stmt = $conn->prepare("SELECT name FROM customers WHERE id = ?");
        $stmt->bind_param("i", $data['customer_id']);
        $stmt->execute();
        $result = $stmt->get_result();
        $customer = $result->fetch_assoc();
        $customerName = $customer ? $customer['name'] : 'Unknown';
        
        // Get current timestamp for the response
        $currentDate = date('Y-m-d H:i:s');
        
        http_response_code(201);
        echo json_encode([
            'success' => true, 
            'msg' => 'Order placed successfully', 
            'data' => [
                'id' => $orderId,
                'order_number' => $orderNumber,
                'total_amount' => $totalAmount,
                'customer_name' => $customerName,
                'created_at' => $currentDate,
                'items' => $data['items']
            ]
        ]);
        
    } catch (mysqli_sql_exception $e) {
        // Rollback the transaction if something failed
        $conn->rollback();
        
        logOrderError('Error creating order', ['error' => $e->getMessage(), 'data' => $data]);
        
        http_response_code(500);
        echo json_encode(['success' => false, 'msg' => 'Error creating order: ' . $e->getMessage()]);
    }
}

// Handle PUT requests (update order status)
function handlePutRequest() {
    global $conn;
    
    // Get the PUT data
    $data = json_decode(file_get_contents("php://input"), true);
    
    // Verify token and get user info
    $user = verifyToken();
    $isRestaurantAttendant = $user && $user['role'] === 'restaurant attendant';
    
    // Validate required fields
    if (!isset($data['id']) || !isset($data['status'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'msg' => 'Missing required fields']);
        return;
    }
    
    try {
        // If restaurant attendant, check if they created this order
        if ($isRestaurantAttendant) {
            $stmt = $conn->prepare("SELECT created_by FROM orders WHERE id = ?");
            $stmt->bind_param("i", $data['id']);
            $stmt->execute();
            $result = $stmt->get_result();
            $order = $result->fetch_assoc();
            
            if (!$order || $order['created_by'] != $user['id']) {
                http_response_code(403);
                echo json_encode(['success' => false, 'msg' => 'You can only update orders you created']);
                return;
            }
        }
        
        // Update order status and set updated_at to current timestamp
        $stmt = $conn->prepare("UPDATE orders SET status = ?, updated_at = NOW() WHERE id = ?");
        $stmt->bind_param("si", $data['status'], $data['id']);
        $stmt->execute();
        
        if (!$stmt->affected_rows) {
            http_response_code(404);
            echo json_encode(['success' => false, 'msg' => 'Order not found']);
            return;
        }
        
        http_response_code(200);
        echo json_encode(['success' => true, 'msg' => 'Order status updated successfully']);
        
    } catch (mysqli_sql_exception $e) {
        logOrderError('Error updating order status', ['error' => $e->getMessage(), 'data' => $data]);
        
        http_response_code(500);
        echo json_encode(['success' => false, 'msg' => 'Error updating order status']);
    }
}

// Handle DELETE requests (cancel an order)
function handleDeleteRequest() {
    global $conn;
    
    // Get the ID from the query string
    $id = isset($_GET['id']) ? $_GET['id'] : null;
    
    // Verify token and get user info
    $user = verifyToken();
    $isRestaurantAttendant = $user && $user['role'] === 'restaurant attendant';
    
    if (!$id) {
        http_response_code(400);
        echo json_encode(['success' => false, 'msg' => 'Order ID is required']);
        return;
    }
    
    try {
        // If restaurant attendant, check if they created this order
        if ($isRestaurantAttendant) {
            $stmt = $conn->prepare("SELECT created_by FROM orders WHERE id = ?");
            $stmt->bind_param("i", $id);
            $stmt->execute();
            $result = $stmt->get_result();
            $order = $result->fetch_assoc();
            
            if (!$order || $order['created_by'] != $user['id']) {
                http_response_code(403);
                echo json_encode(['success' => false, 'msg' => 'You can only cancel orders you created']);
                return;
            }
        }
        
        // Update order status to cancelled
        $stmt = $conn->prepare("UPDATE orders SET status = 'cancelled', updated_at = NOW() WHERE id = ?");
        $stmt->bind_param("i", $id);
        $stmt->execute();
        
        if (!$stmt->affected_rows) {
            http_response_code(404);
            echo json_encode(['success' => false, 'msg' => 'Order not found']);
            return;
        }
        
        http_response_code(200);
        echo json_encode(['success' => true, 'msg' => 'Order cancelled successfully']);
        
    } catch (mysqli_sql_exception $e) {
        logOrderError('Error cancelling order', ['error' => $e->getMessage(), 'order_id' => $id]);
        
        http_response_code(500);
        echo json_encode(['success' => false, 'msg' => 'Error cancelling order']);
    }
}
