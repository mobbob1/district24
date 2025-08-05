<?php
// Allow CORS
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json");

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Include database connection
require_once 'db_connect.php';

// Get request method
$method = $_SERVER['REQUEST_METHOD'];

// Get request path
$request_uri = $_SERVER['REQUEST_URI'];
$uri_parts = explode('/', trim(parse_url($request_uri, PHP_URL_PATH), '/'));
$endpoint = end($uri_parts);

// Get request data
$data = json_decode(file_get_contents('php://input'), true);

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
} catch (PDOException $e) {
    $response['message'] = "Database connection failed: " . $e->getMessage();
    echo json_encode($response);
    exit();
}

// Helper function to hash passwords
function hashPassword($password) {
    return password_hash($password, PASSWORD_DEFAULT);
}

// Helper function to validate user input
function validateUserInput($data, $isUpdate = false) {
    $errors = [];
    
    if (!$isUpdate) {
        // Username validation (only for new users)
        if (empty($data['username'])) {
            $errors[] = "Username is required";
        } elseif (strlen($data['username']) < 3) {
            $errors[] = "Username must be at least 3 characters";
        }
        
        // Password validation (only for new users)
        if (empty($data['password'])) {
            $errors[] = "Password is required";
        } elseif (strlen($data['password']) < 8) {
            $errors[] = "Password must be at least 8 characters";
        }
    }
    
    // Full name validation
    if (isset($data['full_name']) && empty($data['full_name'])) {
        $errors[] = "Full name is required";
    }
    
    // Email validation
    if (isset($data['email'])) {
        if (empty($data['email'])) {
            $errors[] = "Email is required";
        } elseif (!filter_var($data['email'], FILTER_VALIDATE_EMAIL)) {
            $errors[] = "Invalid email format";
        }
    }
    
    // Role validation
    if (isset($data['role']) && !in_array($data['role'], ['admin', 'manager', 'attendant'])) {
        $errors[] = "Invalid role";
    }
    
    return $errors;
}

// Handle GET requests - List users or get a specific user
if ($method === 'GET') {
    // Check if a specific user ID is provided
    if (isset($_GET['id'])) {
        $user_id = $_GET['id'];
        
        // Get user by ID
        $stmt = $conn->prepare("SELECT id, username, full_name, email, phone, role, status, profile_image, created_at FROM users WHERE id = ?");
        $stmt->execute([$user_id]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($user) {
            $response['success'] = true;
            $response['data'] = $user;
        } else {
            $response['message'] = "User not found";
            http_response_code(404);
        }
    } else {
        // Get all users
        $stmt = $conn->query("SELECT id, username, full_name, email, phone, role, status, profile_image, created_at FROM users ORDER BY id DESC");
        $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        $response['success'] = true;
        $response['users'] = $users;
    }
}

// Handle POST requests - Create a new user
elseif ($method === 'POST') {
    // Validate input
    $errors = validateUserInput($data);
    
    if (!empty($errors)) {
        $response['message'] = implode(", ", $errors);
        http_response_code(400);
    } else {
        // Check if username already exists
        $stmt = $conn->prepare("SELECT id FROM users WHERE username = ?");
        $stmt->execute([$data['username']]);
        
        if ($stmt->rowCount() > 0) {
            $response['message'] = "Username already exists";
            http_response_code(409); // Conflict
        } else {
            // Create new user
            $stmt = $conn->prepare("
                INSERT INTO users (username, password, full_name, email, phone, role, created_by)
                VALUES (?, ?, ?, ?, ?, ?, ?)
            ");
            
            $created_by = isset($data['created_by']) ? $data['created_by'] : 1; // Default to admin
            
            $stmt->execute([
                $data['username'],
                hashPassword($data['password']),
                $data['full_name'],
                $data['email'],
                $data['phone'] ?? null,
                $data['role'] ?? 'attendant',
                $created_by
            ]);
            
            $user_id = $conn->lastInsertId();
            
            $response['success'] = true;
            $response['message'] = "User created successfully";
            $response['user_id'] = $user_id;
        }
    }
}

// Handle PUT requests - Update an existing user
elseif ($method === 'PUT') {
    // Check if a specific user ID is provided in the URL
    if (isset($_GET['id'])) {
        $user_id = $_GET['id'];
        
        // Check if user exists
        $stmt = $conn->prepare("SELECT id FROM users WHERE id = ?");
        $stmt->execute([$user_id]);
        
        if ($stmt->rowCount() === 0) {
            $response['message'] = "User not found";
            http_response_code(404);
        } else {
            // Validate input
            $errors = validateUserInput($data, true);
            
            if (!empty($errors)) {
                $response['message'] = implode(", ", $errors);
                http_response_code(400);
            } else {
                // Build update query dynamically based on provided fields
                $updateFields = [];
                $params = [];
                
                if (isset($data['full_name'])) {
                    $updateFields[] = "full_name = ?";
                    $params[] = $data['full_name'];
                }
                
                if (isset($data['email'])) {
                    $updateFields[] = "email = ?";
                    $params[] = $data['email'];
                }
                
                if (isset($data['phone'])) {
                    $updateFields[] = "phone = ?";
                    $params[] = $data['phone'];
                }
                
                if (isset($data['role'])) {
                    $updateFields[] = "role = ?";
                    $params[] = $data['role'];
                }
                
                if (isset($data['status'])) {
                    $updateFields[] = "status = ?";
                    $params[] = $data['status'];
                }
                
                if (isset($data['profile_image'])) {
                    $updateFields[] = "profile_image = ?";
                    $params[] = $data['profile_image'];
                }
                
                // Add user_id to params
                $params[] = $user_id;
                
                if (!empty($updateFields)) {
                    $query = "UPDATE users SET " . implode(", ", $updateFields) . " WHERE id = ?";
                    $stmt = $conn->prepare($query);
                    $stmt->execute($params);
                    
                    $response['success'] = true;
                    $response['message'] = "User updated successfully";
                } else {
                    $response['message'] = "No fields to update";
                    http_response_code(400);
                }
            }
        }
    } else {
        $response['message'] = "User ID is required";
        http_response_code(400);
    }
}

// Handle DELETE requests - Delete a user
elseif ($method === 'DELETE') {
    // Check if a specific user ID is provided in the URL
    if (isset($_GET['id'])) {
        $user_id = $_GET['id'];
        
        // Check if user exists
        $stmt = $conn->prepare("SELECT id FROM users WHERE id = ?");
        $stmt->execute([$user_id]);
        
        if ($stmt->rowCount() === 0) {
            $response['message'] = "User not found";
            http_response_code(404);
        } else {
            // Don't allow deleting the admin user (ID 1)
            if ($user_id == 1) {
                $response['message'] = "Cannot delete the main administrator account";
                http_response_code(403); // Forbidden
            } else {
                // Delete user
                $stmt = $conn->prepare("DELETE FROM users WHERE id = ?");
                $stmt->execute([$user_id]);
                
                $response['success'] = true;
                $response['message'] = "User deleted successfully";
            }
        }
    } else {
        $response['message'] = "User ID is required";
        http_response_code(400);
    }
}

// Handle password reset
elseif ($method === 'PUT' && $endpoint === 'reset-password') {
    // Check if a specific user ID is provided in the URL
    if (isset($_GET['id'])) {
        $user_id = $_GET['id'];
        
        // Check if user exists
        $stmt = $conn->prepare("SELECT id FROM users WHERE id = ?");
        $stmt->execute([$user_id]);
        
        if ($stmt->rowCount() === 0) {
            $response['message'] = "User not found";
            http_response_code(404);
        } else {
            // Validate password
            if (empty($data['password'])) {
                $response['message'] = "Password is required";
                http_response_code(400);
            } elseif (strlen($data['password']) < 8) {
                $response['message'] = "Password must be at least 8 characters";
                http_response_code(400);
            } else {
                // Update password
                $stmt = $conn->prepare("UPDATE users SET password = ? WHERE id = ?");
                $stmt->execute([hashPassword($data['password']), $user_id]);
                
                $response['success'] = true;
                $response['message'] = "Password reset successfully";
            }
        }
    } else {
        $response['message'] = "User ID is required";
        http_response_code(400);
    }
}

// Unsupported method
else {
    $response['message'] = "Unsupported request method";
    http_response_code(405); // Method Not Allowed
}

// Return response
echo json_encode($response);
