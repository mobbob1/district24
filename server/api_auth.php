<?php
// Allow CORS
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json");

// Create debug log file
$debug_log = fopen("auth_debug.log", "a");
fwrite($debug_log, "\n\n" . date('Y-m-d H:i:s') . " - New request\n");
fwrite($debug_log, "Request method: " . $_SERVER['REQUEST_METHOD'] . "\n");
fwrite($debug_log, "Request URI: " . $_SERVER['REQUEST_URI'] . "\n");

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    fwrite($debug_log, "OPTIONS request - returning 200\n");
    fclose($debug_log);
    exit();
}

// Include database connection
require_once 'db_connect.php';

// Get request method
$method = $_SERVER['REQUEST_METHOD'];

// Get endpoint from query parameter
$endpoint = isset($_GET['endpoint']) ? $_GET['endpoint'] : '';
fwrite($debug_log, "Endpoint: " . $endpoint . "\n");

// Get request data
$data = json_decode(file_get_contents('php://input'), true);
fwrite($debug_log, "Request data: " . print_r($data, true) . "\n");

// Initialize response
$response = [
    'success' => false,
    'message' => '',
    'data' => null
];

// Connect to database
try {
    $conn = new PDO("mysql:host={$db_host};dbname={$db_name}", $db_user, $db_pass);
    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    fwrite($debug_log, "Database connection successful\n");
} catch (PDOException $e) {
    $response['message'] = "Database connection failed: " . $e->getMessage();
    fwrite($debug_log, "Database connection failed: " . $e->getMessage() . "\n");
    echo json_encode($response);
    fclose($debug_log);
    exit();
}

// Generate JWT token
function generateJWT($user_id, $username, $role) {
    $secret_key = "district24_secret_key"; // In production, use a secure environment variable
    
    $issued_at = time();
    $expiration = $issued_at + (60 * 60 * 24 * 7); // Token valid for 7 days
    
    $payload = [
        'iat' => $issued_at,
        'exp' => $expiration,
        'user_id' => $user_id,
        'username' => $username,
        'role' => $role
    ];
    
    // Base64Url encode the header
    $header = json_encode(['typ' => 'JWT', 'alg' => 'HS256']);
    $base64UrlHeader = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($header));
    
    // Base64Url encode the payload
    $base64UrlPayload = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode(json_encode($payload)));
    
    // Create signature
    $signature = hash_hmac('sha256', $base64UrlHeader . "." . $base64UrlPayload, $secret_key, true);
    $base64UrlSignature = str_replace(['+', '/', '='], ['-', '_', ''], base64_encode($signature));
    
    // Create JWT
    $jwt = $base64UrlHeader . "." . $base64UrlPayload . "." . $base64UrlSignature;
    
    return $jwt;
}

// Handle login request
if ($method === 'POST' && $endpoint === 'login') {
    fwrite($debug_log, "Processing login request\n");
    
    // Validate input
    if (empty($data['username']) || empty($data['password'])) {
        $response['message'] = "Username and password are required";
        http_response_code(400);
        fwrite($debug_log, "Error: Username or password missing\n");
    } else {
        fwrite($debug_log, "Attempting login for username: " . $data['username'] . "\n");
        
        // Get user by username
        $stmt = $conn->prepare("SELECT id, username, password, full_name, email, role, status FROM users WHERE username = ?");
        $stmt->execute([$data['username']]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($user) {
            fwrite($debug_log, "User found in database\n");
            fwrite($debug_log, "User status: " . $user['status'] . "\n");
            fwrite($debug_log, "Stored password hash: " . substr($user['password'], 0, 20) . "...\n");
            
            // Test password verification
            $password_verify_result = password_verify($data['password'], $user['password']);
            fwrite($debug_log, "Password verification result: " . ($password_verify_result ? "TRUE" : "FALSE") . "\n");
            
            if ($password_verify_result) {
                // Check if user is active
                if ($user['status'] !== 'active') {
                    $response['message'] = "Your account is " . $user['status'] . ". Please contact an administrator.";
                    http_response_code(403); // Forbidden
                    fwrite($debug_log, "Error: User account is " . $user['status'] . "\n");
                } else {
                    // Generate JWT token
                    $token = generateJWT($user['id'], $user['username'], $user['role']);
                    fwrite($debug_log, "Generated token: " . substr($token, 0, 20) . "...\n");
                    
                    // Update last login time
                    try {
                        $stmt = $conn->prepare("UPDATE users SET last_login = NOW() WHERE id = ?");
                        $stmt->execute([$user['id']]);
                        fwrite($debug_log, "Updated last_login timestamp\n");
                    } catch (PDOException $e) {
                        fwrite($debug_log, "Warning: Failed to update last_login: " . $e->getMessage() . "\n");
                    }
                    
                    // Return user data and token
                    $response['success'] = true;
                    $response['message'] = "Login successful";
                    $response['data'] = [
                        'user' => [
                            'id' => $user['id'],
                            'username' => $user['username'],
                            'full_name' => $user['full_name'],
                            'email' => $user['email'],
                            'role' => $user['role']
                        ],
                        'token' => $token
                    ];
                    fwrite($debug_log, "Login successful\n");
                }
            } else {
                $response['message'] = "Invalid username or password";
                http_response_code(401); // Unauthorized
                fwrite($debug_log, "Error: Password verification failed\n");
                
                // Debug: Show what the correct hash should be
                $correctHash = password_hash($data['password'], PASSWORD_DEFAULT);
                fwrite($debug_log, "Expected hash for provided password: " . $correctHash . "\n");
            }
        } else {
            $response['message'] = "Invalid username or password";
            http_response_code(401); // Unauthorized
            fwrite($debug_log, "Error: User not found\n");
        }
    }
}

// Handle verify token request
elseif ($method === 'GET' && $endpoint === 'verify') {
    fwrite($debug_log, "Processing verify token request\n");
    
    // Get token from Authorization header
    $headers = getallheaders();
    $auth_header = isset($headers['Authorization']) ? $headers['Authorization'] : '';
    
    if (empty($auth_header) || !preg_match('/Bearer\s(\S+)/', $auth_header, $matches)) {
        $response['message'] = "No token provided";
        http_response_code(401); // Unauthorized
        fwrite($debug_log, "Error: No token provided\n");
    } else {
        $token = $matches[1];
        
        // Split token into parts
        $token_parts = explode('.', $token);
        
        if (count($token_parts) !== 3) {
            $response['message'] = "Invalid token format";
            http_response_code(401); // Unauthorized
            fwrite($debug_log, "Error: Invalid token format\n");
        } else {
            // Decode payload
            $payload = json_decode(base64_decode(str_replace(['-', '_'], ['+', '/'], $token_parts[1])), true);
            
            // Check if token has expired
            if (!isset($payload['exp']) || $payload['exp'] < time()) {
                $response['message'] = "Token has expired";
                http_response_code(401); // Unauthorized
                fwrite($debug_log, "Error: Token has expired\n");
            } else {
                // Check if user exists and is active
                $stmt = $conn->prepare("SELECT id, username, full_name, email, role, status FROM users WHERE id = ? AND status = 'active'");
                $stmt->execute([$payload['user_id']]);
                $user = $stmt->fetch(PDO::FETCH_ASSOC);
                
                if ($user) {
                    $response['success'] = true;
                    $response['message'] = "Token is valid";
                    $response['data'] = [
                        'user' => [
                            'id' => $user['id'],
                            'username' => $user['username'],
                            'full_name' => $user['full_name'],
                            'email' => $user['email'],
                            'role' => $user['role']
                        ]
                    ];
                    fwrite($debug_log, "Token verification successful\n");
                } else {
                    $response['message'] = "User not found or inactive";
                    http_response_code(401); // Unauthorized
                    fwrite($debug_log, "Error: User not found or inactive\n");
                }
            }
        }
    }
}

// Unsupported method or endpoint
else {
    $response['message'] = "Unsupported request";
    http_response_code(405); // Method Not Allowed
    fwrite($debug_log, "Error: Unsupported request\n");
}

// Return response
echo json_encode($response);
fclose($debug_log);
