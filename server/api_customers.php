<?php
// Add after the first PHP opening tag
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

// Set up error handler to catch all errors
set_error_handler(function($errno, $errstr, $errfile, $errline) {
    logError("PHP Error", [
        'errno' => $errno,
        'errstr' => $errstr,
        'errfile' => $errfile,
        'errline' => $errline
    ]);
    return false; // Let PHP handle the error as well
});

// Set up exception handler to catch uncaught exceptions
set_exception_handler(function($exception) {
    logError("Uncaught Exception", [
        'message' => $exception->getMessage(),
        'code' => $exception->getCode(),
        'file' => $exception->getFile(),
        'line' => $exception->getLine(),
        'trace' => $exception->getTraceAsString()
    ]);
});

// Set up detailed error logging
function logError($message, $data = null) {
    $timestamp = date('Y-m-d H:i:s');
    $logFile = __DIR__ . '/registration_errors.log';
    
    $logMessage = "[{$timestamp}] ERROR: {$message}";
    if ($data !== null) {
        $logMessage .= "\nData: " . json_encode($data, JSON_PRETTY_PRINT);
    }
    $logMessage .= "\n" . str_repeat('-', 80) . "\n";
    
    file_put_contents($logFile, $logMessage, FILE_APPEND);
}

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

// Log all incoming requests
$requestMethod = $_SERVER['REQUEST_METHOD'];
$requestData = null;

if ($requestMethod === 'POST') {
    $requestData = json_decode(file_get_contents("php://input"), true);
    logError("Incoming POST request", [
        'headers' => getallheaders(),
        'data' => $requestData
    ]);
} elseif ($requestMethod === 'GET' && isset($_GET['phone'])) {
    logError("Phone lookup request", [
        'phone' => $_GET['phone']
    ]);
}

// Allow cross-origin requests
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS");
header("Content-Type: application/json; charset=UTF-8");

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Include database connection
require_once 'db_connect.php';

// Log successful database connection
try {
    $conn->query("SELECT 1");
    logError("Database connection successful", [
        'host' => $host ?? 'unknown',
        'database' => $dbname ?? 'unknown'
    ]);
} catch (PDOException $e) {
    logError("Database connection test failed", [
        'error' => $e->getMessage(),
        'code' => $e->getCode()
    ]);
}

// Check if connection was successful
if (!$conn) {
    http_response_code(500); // Internal Server Error
    echo json_encode(['success' => false, 'msg' => 'Database connection failed']);
    exit();
}

// Handle GET requests (check if phone exists or get customers)
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    // Get user information from token
    $userInfo = verifyToken();
    $isAttendant = $userInfo && isset($userInfo['role']) && $userInfo['role'] === 'restaurant attendant';
    
    // Extract user ID from token, checking both 'id' and 'user_id' fields
    $userId = null;
    if ($userInfo) {
        if (isset($userInfo['id'])) {
            $userId = $userInfo['id'];
        } elseif (isset($userInfo['user_id'])) {
            $userId = $userInfo['user_id'];
        }
    }
    
    // Check if type parameter is provided for dashboard stats
    if (isset($_GET['type']) && $_GET['type'] === 'count') {
        try {
            // Build the SQL query based on user role
            $sql = "SELECT COUNT(*) as count FROM customers";
            $params = [];
            
            // If user is restaurant attendant, only count their customers
            if ($isAttendant) {
                $sql .= " WHERE created_by = :user_id";
                $params[':user_id'] = $userId;
            }
            
            $stmt = $conn->prepare($sql);
            
            // Bind parameters if any
            foreach ($params as $param => $value) {
                $stmt->bindValue($param, $value);
            }
            
            $stmt->execute();
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            
            http_response_code(200);
            echo json_encode([
                'success' => true,
                'count' => (int)$result['count']
            ]);
            
            closeConnection();
            exit();
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'msg' => 'Error retrieving customer count']);
            closeConnection();
            exit();
        }
    }
    
    // Check if phone parameter is provided (phone lookup)
    if (isset($_GET['phone'])) {
        $phone = $_GET['phone'];
        
        try {
            // Check if phone number exists in database
            $stmt = $conn->prepare("SELECT * FROM customers WHERE phone = ? LIMIT 1");
            $stmt->bind_param("s", $phone);
            $stmt->execute();
            
            $result = $stmt->get_result();
            $customer = $result->fetch_assoc();
            
            if ($customer) {
                // If user is restaurant attendant, check if they created this customer
                if ($isAttendant && $customer['created_by'] !== $userId) {
                    http_response_code(403); // Forbidden
                    echo json_encode([
                        'success' => false,
                        'msg' => 'You do not have permission to access this customer'
                    ]);
                    exit();
                }
                
                // Phone number exists
                http_response_code(200);
                echo json_encode([
                    'success' => true,
                    'exists' => true,
                    'customer' => $customer
                ]);
            } else {
                // Phone number does not exist
                http_response_code(200);
                echo json_encode([
                    'success' => true,
                    'exists' => false
                ]);
            }
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'msg' => 'Error checking phone number']);
        }
        
        // Close the database connection
        closeConnection();
        exit();
    }
    
    // List all customers (with role-based filtering)
    try {
        // Get user information from token
        $userInfo = verifyToken();
        
        // If no token or invalid token, return error for listing customers
        if (!$userInfo) {
            http_response_code(401); // Unauthorized
            echo json_encode(['success' => false, 'msg' => 'Authentication required']);
            exit();
        }
        
        // Build the SQL query based on user role
        $sql = "SELECT * FROM customers";
        $params = [];
        
        // If user is restaurant attendant, only show their customers
        if ($userInfo['role'] === 'restaurant attendant') {
            $sql .= " WHERE created_by = :user_id";
            $params[':user_id'] = $userInfo['id'];
        }
        
        $sql .= " ORDER BY created_at DESC";
        
        $stmt = $conn->prepare($sql);
        
        // Bind parameters if any
        foreach ($params as $param => $value) {
            $stmt->bindValue($param, $value);
        }
        
        $stmt->execute();
        $customers = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        http_response_code(200);
        echo json_encode([
            'success' => true,
            'customers' => $customers
        ]);
        
        closeConnection();
        exit();
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'msg' => 'Error retrieving customers']);
        closeConnection();
        exit();
    }
    
    // If no specific parameter is provided, return error
    http_response_code(400);
    echo json_encode(['success' => false, 'msg' => 'Invalid request']);
    closeConnection();
    exit();
}

// Only allow POST requests for registration
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405); // Method Not Allowed
    echo json_encode(['success' => false, 'msg' => 'Method not allowed']);
    exit();
}

// Get the posted data
$data = json_decode(file_get_contents("php://input"), true);

// Log the raw data for debugging
logError("Raw POST data", [
    'raw_input' => file_get_contents("php://input"),
    'parsed_data' => $data
]);

// Validate required fields
if (!isset($data['name']) || !isset($data['location']) || !isset($data['phone']) || !isset($data['age_range'])) {
    logError("Validation failed - missing required fields", $data);
    http_response_code(400); // Bad Request
    echo json_encode(['success' => false, 'msg' => 'Missing required fields']);
    exit();
}

// Basic validation
if (empty($data['name']) || empty($data['location']) || empty($data['phone']) || empty($data['age_range'])) {
    logError("Validation failed - empty required fields", $data);
    http_response_code(400); // Bad Request
    echo json_encode(['success' => false, 'msg' => 'All fields are required']);
    exit();
}

// Get user information from token
$userInfo = verifyToken();
// Check if user info exists and has an id field, otherwise try user_id field
$userId = null;
if ($userInfo) {
    if (isset($userInfo['id'])) {
        $userId = $userInfo['id'];
    } elseif (isset($userInfo['user_id'])) {
        $userId = $userInfo['user_id'];
    }
}

try {
    // Check if phone number already exists
    $stmt = $conn->prepare("SELECT id FROM customers WHERE phone = ? LIMIT 1");
    $stmt->bind_param("s", $data['phone']);
    $stmt->execute();
    
    $result = $stmt->get_result();
    if ($result->num_rows > 0) {
        // Phone number already exists
        $customer = $result->fetch_assoc();
        $customerId = $customer['id'];
        
        logError("Phone number already exists", [
            'phone' => $data['phone'],
            'customer_id' => $customerId
        ]);
        
        http_response_code(200); // OK
        echo json_encode([
            'success' => true,
            'msg' => 'Phone number already exists',
            'data' => [
                'id' => $customerId,
                'exists' => true
            ]
        ]);
        exit();
    }
    
    // Log before insert
    logError("Preparing to insert customer", [
        'sql' => "INSERT INTO customers (name, location, phone, email, age_range, created_by) VALUES (?, ?, ?, ?, ?, ?)",
        'data' => $data,
        'user_id' => $userId
    ]);
    
    // Insert the new customer
    $stmt = $conn->prepare("INSERT INTO customers (name, location, phone, email, age_range, created_by) VALUES (?, ?, ?, ?, ?, ?)");
    
    // Fix for email parameter - create a variable first
    $email = isset($data['email']) ? $data['email'] : null;
    
    // Bind parameters
    $stmt->bind_param("sssssi", $data['name'], $data['location'], $data['phone'], $email, $data['age_range'], $userId);
    
    // Log parameter binding
    logError("Parameters bound", [
        'name' => $data['name'],
        'location' => $data['location'],
        'phone' => $data['phone'],
        'email' => $email,
        'age_range' => $data['age_range'],
        'created_by' => $userId
    ]);
    
    try {
        $stmt->execute();
        
        // Log execution result
        logError("Statement execution result", [
            'success' => 'true'
        ]);
        
        // Get the ID of the newly inserted customer
        $customerId = $conn->insert_id;
        
        // Debug log - after insert
        logError("Customer inserted successfully with ID", [
            'customer_id' => $customerId
        ]);
    } catch (mysqli_sql_exception $e) {
        // Log the specific SQL error
        logError("SQL Error during customer insertion", [
            'error_message' => $e->getMessage(),
            'error_code' => $e->getCode(),
            'sql_state' => $e->sqlstate ?? 'unknown',
            'driver_error_code' => $e->errno ?? 'unknown',
            'driver_error_message' => $e->error ?? 'unknown'
        ]);
        throw $e; // Re-throw to be caught by the outer catch block
    }
    
    // Return success response
    http_response_code(201); // Created
    echo json_encode([
        'success' => true,
        'msg' => 'Customer registered successfully',
        'data' => [
            'id' => $customerId,
            'name' => $data['name'],
            'timestamp' => date('Y-m-d H:i:s')
        ]
    ]);
} catch (mysqli_sql_exception $e) {
    // Log the error with detailed information
    logError("Database error during customer registration", [
        'error_message' => $e->getMessage(),
        'error_code' => $e->getCode(),
        'sql_state' => $e->sqlstate ?? 'unknown',
        'driver_error_code' => $e->errno ?? 'unknown',
        'driver_error_message' => $e->error ?? 'unknown',
        'trace' => $e->getTraceAsString(),
        'customer_data' => $data
    ]);
    
    // Return error response
    http_response_code(500); // Internal Server Error
    echo json_encode(['success' => false, 'msg' => 'Error registering customer: ' . $e->getMessage()]);
} finally {
    // Close the database connection
    closeConnection();
}
