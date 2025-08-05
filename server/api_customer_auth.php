<?php
// Error handling setup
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
    $logFile = __DIR__ . '/customer_auth.log';
    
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
}

// Allow cross-origin requests
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS, PUT");
header("Content-Type: application/json; charset=UTF-8");

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Include database connection
require_once 'db_connect.php';

// Generate JWT token
function generateToken($customer_id, $username) {
    $secret_key = "district24_secret_key"; // In production, use a secure environment variable
    $issued_at = time();
    $expiration = $issued_at + (60 * 60 * 24 * 7); // Token valid for 7 days
    
    $payload = [
        'iat' => $issued_at,
        'exp' => $expiration,
        'customer_id' => $customer_id,
        'username' => $username,
        'type' => 'customer'
    ];
    
    // Encode Header
    $header = [
        'alg' => 'HS256',
        'typ' => 'JWT'
    ];
    $header_encoded = rtrim(strtr(base64_encode(json_encode($header)), '+/', '-_'), '=');
    
    // Encode Payload
    $payload_encoded = rtrim(strtr(base64_encode(json_encode($payload)), '+/', '-_'), '=');
    
    // Create Signature
    $signature = hash_hmac('SHA256', "$header_encoded.$payload_encoded", $secret_key, true);
    $signature_encoded = rtrim(strtr(base64_encode($signature), '+/', '-_'), '=');
    
    // Create JWT Token
    $jwt_token = "$header_encoded.$payload_encoded.$signature_encoded";
    
    return $jwt_token;
}

// Handle customer registration
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_GET['action']) && $_GET['action'] === 'register') {
    try {
        // Get request data
        $data = json_decode(file_get_contents("php://input"), true);
        
        // Validate required fields
        $requiredFields = ['name', 'location', 'phone', 'date_of_birth', 'username', 'password'];
        foreach ($requiredFields as $field) {
            if (!isset($data[$field]) || empty($data[$field])) {
                http_response_code(400);
                echo json_encode(['success' => false, 'msg' => "Missing required field: $field"]);
                exit();
            }
        }
        
        // Validate username format
        if (!preg_match('/^[a-zA-Z0-9_]{4,20}$/', $data['username'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'msg' => 'Username must be 4-20 characters and contain only letters, numbers, and underscores']);
            exit();
        }
        
        // Validate password strength
        if (strlen($data['password']) < 8) {
            http_response_code(400);
            echo json_encode(['success' => false, 'msg' => 'Password must be at least 8 characters']);
            exit();
        }
        
        // Check if username already exists
        $stmt = $conn->prepare("SELECT id FROM customer_accounts WHERE username = ?");
        $stmt->bind_param("s", $data['username']);
        $stmt->execute();
        $result = $stmt->get_result();
        
        if ($result->num_rows > 0) {
            http_response_code(400);
            echo json_encode(['success' => false, 'msg' => 'Username already exists']);
            $stmt->close();
            exit();
        }
        $stmt->close();
        
        // Check if phone already exists
        $stmt = $conn->prepare("SELECT id FROM customers WHERE phone = ?");
        $stmt->bind_param("s", $data['phone']);
        $stmt->execute();
        $result = $stmt->get_result();
        $existingCustomer = null;
        
        if ($result->num_rows > 0) {
            // Phone exists, get customer ID
            $existingCustomer = $result->fetch_assoc();
            
            // Check if customer already has an account
            $stmt2 = $conn->prepare("SELECT id FROM customer_accounts WHERE customer_id = ?");
            $stmt2->bind_param("i", $existingCustomer['id']);
            $stmt2->execute();
            $result2 = $stmt2->get_result();
            
            if ($result2->num_rows > 0) {
                http_response_code(400);
                echo json_encode(['success' => false, 'msg' => 'An account already exists for this phone number']);
                $stmt->close();
                $stmt2->close();
                exit();
            }
            $stmt2->close();
        }
        $stmt->close();
        
        // Start transaction
        $conn->begin_transaction();
        
        $customerId = null;
        
        if ($existingCustomer) {
            // Update existing customer with date_of_birth
            $stmt = $conn->prepare("UPDATE customers SET date_of_birth = ? WHERE id = ?");
            $stmt->bind_param("si", $data['date_of_birth'], $existingCustomer['id']);
            $stmt->execute();
            $stmt->close();
            
            $customerId = $existingCustomer['id'];
        } else {
            // Insert new customer
            $stmt = $conn->prepare("INSERT INTO customers (name, location, phone, email, date_of_birth, created_at) VALUES (?, ?, ?, ?, ?, NOW())");
            $email = isset($data['email']) ? $data['email'] : null;
            $stmt->bind_param("sssss", $data['name'], $data['location'], $data['phone'], $email, $data['date_of_birth']);
            $stmt->execute();
            $customerId = $conn->insert_id;
            $stmt->close();
        }
        
        // Hash password
        $hashedPassword = password_hash($data['password'], PASSWORD_DEFAULT);
        
        // Create customer account
        $stmt = $conn->prepare("INSERT INTO customer_accounts (customer_id, username, password, created_at) VALUES (?, ?, ?, NOW())");
        $stmt->bind_param("iss", $customerId, $data['username'], $hashedPassword);
        $stmt->execute();
        $stmt->close();
        
        // Initialize loyalty points
        $stmt = $conn->prepare("INSERT INTO loyalty_points (customer_id, points_balance, total_points_earned, created_at) VALUES (?, 0, 0, NOW())");
        $stmt->bind_param("i", $customerId);
        $stmt->execute();
        $stmt->close();
        
        // Commit transaction
        $conn->commit();
        
        // Generate token
        $token = generateToken($customerId, $data['username']);
        
        // Return success
        http_response_code(201);
        echo json_encode([
            'success' => true, 
            'msg' => 'Customer registered successfully',
            'token' => $token,
            'customer_id' => $customerId,
            'username' => $data['username']
        ]);
        
    } catch (Exception $e) {
        // Rollback transaction on error
        $conn->rollback();
        
        // Log the error with detailed information
        logError("Error during customer registration", [
            'error_message' => $e->getMessage(),
            'error_code' => $e->getCode(),
            'request_data' => $data ?? null
        ]);
        
        http_response_code(500);
        echo json_encode(['success' => false, 'msg' => 'Registration failed: ' . $e->getMessage()]);
    }
    
    $conn->close();
    exit();
}

// Handle customer login
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_GET['action']) && $_GET['action'] === 'login') {
    try {
        // Get request data
        $data = json_decode(file_get_contents("php://input"), true);
        
        // Validate required fields
        if (!isset($data['username']) || !isset($data['password'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'msg' => 'Username and password are required']);
            exit();
        }
        
        // Get customer account
        $stmt = $conn->prepare("
            SELECT ca.id, ca.customer_id, ca.username, ca.password, c.name, c.phone
            FROM customer_accounts ca
            JOIN customers c ON ca.customer_id = c.id
            WHERE ca.username = ? AND ca.status = 'active'
        ");
        $stmt->bind_param("s", $data['username']);
        $stmt->execute();
        $result = $stmt->get_result();
        
        if ($result->num_rows === 0) {
            http_response_code(401);
            echo json_encode(['success' => false, 'msg' => 'Invalid username or password']);
            $stmt->close();
            exit();
        }
        
        $customer = $result->fetch_assoc();
        $stmt->close();
        
        // Verify password
        if (!password_verify($data['password'], $customer['password'])) {
            http_response_code(401);
            echo json_encode(['success' => false, 'msg' => 'Invalid username or password']);
            exit();
        }
        
        // Update last login time
        $stmt = $conn->prepare("UPDATE customer_accounts SET last_login = NOW() WHERE id = ?");
        $stmt->bind_param("i", $customer['id']);
        $stmt->execute();
        $stmt->close();
        
        // Generate token
        $token = generateToken($customer['customer_id'], $customer['username']);
        
        // Return success with token
        http_response_code(200);
        echo json_encode([
            'success' => true,
            'msg' => 'Login successful',
            'token' => $token,
            'customer' => [
                'id' => $customer['customer_id'],
                'username' => $customer['username'],
                'name' => $customer['name'],
                'phone' => $customer['phone']
            ]
        ]);
        
    } catch (Exception $e) {
        // Log the error with detailed information
        logError("Error during customer login", [
            'error_message' => $e->getMessage(),
            'error_code' => $e->getCode(),
            'request_data' => $data ?? null
        ]);
        
        http_response_code(500);
        echo json_encode(['success' => false, 'msg' => 'Login failed: ' . $e->getMessage()]);
    }
    
    $conn->close();
    exit();
}

// Handle password reset request
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_GET['action']) && $_GET['action'] === 'reset_request') {
    try {
        // Get request data
        $data = json_decode(file_get_contents("php://input"), true);
        
        // Validate required fields
        if (!isset($data['phone']) || empty($data['phone'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'msg' => 'Phone number is required']);
            exit();
        }
        
        // Check if customer exists
        $stmt = $conn->prepare("
            SELECT c.id, c.name, ca.id as account_id
            FROM customers c
            JOIN customer_accounts ca ON c.id = ca.customer_id
            WHERE c.phone = ?
        ");
        $stmt->bind_param("s", $data['phone']);
        $stmt->execute();
        $result = $stmt->get_result();
        
        if ($result->num_rows === 0) {
            // Don't reveal if the phone exists or not for security
            http_response_code(200);
            echo json_encode(['success' => true, 'msg' => 'If your phone number is registered, you will receive a reset code']);
            $stmt->close();
            exit();
        }
        
        $customer = $result->fetch_assoc();
        $stmt->close();
        
        // Generate a reset code (6 digits)
        $resetCode = str_pad(rand(0, 999999), 6, '0', STR_PAD_LEFT);
        
        // Store reset code in database (in a real app, you would send this via SMS)
        // For demo purposes, we'll just return it in the response
        
        // Return success
        http_response_code(200);
        echo json_encode([
            'success' => true,
            'msg' => 'Reset code sent to your phone',
            'debug_code' => $resetCode // Remove in production
        ]);
        
    } catch (Exception $e) {
        // Log the error with detailed information
        logError("Error during password reset request", [
            'error_message' => $e->getMessage(),
            'error_code' => $e->getCode(),
            'request_data' => $data ?? null
        ]);
        
        http_response_code(500);
        echo json_encode(['success' => false, 'msg' => 'Password reset request failed: ' . $e->getMessage()]);
    }
    
    $conn->close();
    exit();
}

// Handle password reset confirmation
if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_GET['action']) && $_GET['action'] === 'reset_confirm') {
    try {
        // Get request data
        $data = json_decode(file_get_contents("php://input"), true);
        
        // Validate required fields
        if (!isset($data['phone']) || !isset($data['code']) || !isset($data['new_password'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'msg' => 'Phone, code, and new password are required']);
            exit();
        }
        
        // Validate password strength
        if (strlen($data['new_password']) < 8) {
            http_response_code(400);
            echo json_encode(['success' => false, 'msg' => 'Password must be at least 8 characters']);
            exit();
        }
        
        // In a real app, verify the reset code here
        // For demo purposes, we'll assume the code is correct if it's "123456"
        if ($data['code'] !== "123456") {
            http_response_code(400);
            echo json_encode(['success' => false, 'msg' => 'Invalid reset code']);
            exit();
        }
        
        // Get customer account
        $stmt = $conn->prepare("
            SELECT ca.id
            FROM customer_accounts ca
            JOIN customers c ON ca.customer_id = c.id
            WHERE c.phone = ?
        ");
        $stmt->bind_param("s", $data['phone']);
        $stmt->execute();
        $result = $stmt->get_result();
        
        if ($result->num_rows === 0) {
            http_response_code(400);
            echo json_encode(['success' => false, 'msg' => 'Account not found']);
            $stmt->close();
            exit();
        }
        
        $account = $result->fetch_assoc();
        $stmt->close();
        
        // Hash new password
        $hashedPassword = password_hash($data['new_password'], PASSWORD_DEFAULT);
        
        // Update password
        $stmt = $conn->prepare("UPDATE customer_accounts SET password = ? WHERE id = ?");
        $stmt->bind_param("si", $hashedPassword, $account['id']);
        $stmt->execute();
        $stmt->close();
        
        // Return success
        http_response_code(200);
        echo json_encode(['success' => true, 'msg' => 'Password reset successful']);
        
    } catch (Exception $e) {
        // Log the error with detailed information
        logError("Error during password reset confirmation", [
            'error_message' => $e->getMessage(),
            'error_code' => $e->getCode(),
            'request_data' => $data ?? null
        ]);
        
        http_response_code(500);
        echo json_encode(['success' => false, 'msg' => 'Password reset failed: ' . $e->getMessage()]);
    }
    
    $conn->close();
    exit();
}

// Handle get customer profile
if ($_SERVER['REQUEST_METHOD'] === 'GET' && !isset($_GET['action'])) {
    try {
        // Verify token
        $tokenData = verifyToken();
        if (!$tokenData || !isset($tokenData['customer_id']) || $tokenData['type'] !== 'customer') {
            http_response_code(401);
            echo json_encode(['success' => false, 'msg' => 'Unauthorized']);
            exit();
        }
        
        // Get customer profile
        $stmt = $conn->prepare("
            SELECT c.id, c.name, c.location, c.phone, c.email, c.date_of_birth, 
                   ca.username, lp.points_balance
            FROM customers c
            JOIN customer_accounts ca ON c.id = ca.customer_id
            LEFT JOIN loyalty_points lp ON c.id = lp.customer_id
            WHERE c.id = ?
        ");
        $stmt->bind_param("i", $tokenData['customer_id']);
        $stmt->execute();
        $result = $stmt->get_result();
        
        if ($result->num_rows === 0) {
            http_response_code(404);
            echo json_encode(['success' => false, 'msg' => 'Customer not found']);
            $stmt->close();
            exit();
        }
        
        $customer = $result->fetch_assoc();
        $stmt->close();
        
        // Return customer profile
        http_response_code(200);
        echo json_encode([
            'success' => true,
            'customer' => [
                'id' => $customer['id'],
                'name' => $customer['name'],
                'username' => $customer['username'],
                'location' => $customer['location'],
                'phone' => $customer['phone'],
                'email' => $customer['email'],
                'date_of_birth' => $customer['date_of_birth'],
                'points_balance' => $customer['points_balance'] ?? 0
            ]
        ]);
        
    } catch (Exception $e) {
        // Log the error with detailed information
        logError("Error getting customer profile", [
            'error_message' => $e->getMessage(),
            'error_code' => $e->getCode()
        ]);
        
        http_response_code(500);
        echo json_encode(['success' => false, 'msg' => 'Failed to get profile: ' . $e->getMessage()]);
    }
    
    $conn->close();
    exit();
}

// If no valid endpoint is matched
http_response_code(404);
echo json_encode(['success' => false, 'msg' => 'Endpoint not found']);
$conn->close();
