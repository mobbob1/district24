<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Content-Type: application/json");

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Include database connection
require_once 'db_connect.php';

// JWT functions
require_once 'jwt_functions.php';

// Get action from request
$action = isset($_GET['action']) ? $_GET['action'] : '';

// Check if token exists in the Authorization header
$headers = getallheaders();
$auth_header = isset($headers['Authorization']) ? $headers['Authorization'] : '';

// Extract token (remove 'Bearer ' prefix)
$token = '';
if (!empty($auth_header) && preg_match('/Bearer\s(\S+)/', $auth_header, $matches)) {
    $token = $matches[1];
}

// Verify token for protected endpoints
$protected_actions = ['submit'];

if (in_array($action, $protected_actions)) {
    if (empty($token)) {
        echo json_encode(['success' => false, 'msg' => 'Authentication required']);
        exit();
    }

    $decoded = verifyJWT($token);
    if (!$decoded) {
        echo json_encode(['success' => false, 'msg' => 'Invalid token']);
        exit();
    }

    // Check if the token is for a customer
    if ($decoded->type !== 'customer') {
        echo json_encode(['success' => false, 'msg' => 'Access denied']);
        exit();
    }

    // Set customer_id from token
    $customer_id = $decoded->customer_id;
}

// Log errors to file
function logError($message) {
    $log_file = 'feedback_api_errors.log';
    $timestamp = date('Y-m-d H:i:s');
    file_put_contents($log_file, "[$timestamp] $message" . PHP_EOL, FILE_APPEND);
}

// Handle different actions
switch ($action) {
    case 'submit':
        // Submit feedback for an order
        submitFeedback($conn, $customer_id);
        break;
        
    default:
        echo json_encode(['success' => false, 'msg' => 'Invalid action']);
        break;
}

/**
 * Submit feedback for an order
 */
function submitFeedback($conn, $customer_id) {
    // Start transaction
    $conn->beginTransaction();
    
    try {
        // Get request data
        $data = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($data['order_id']) || !isset($data['rating'])) {
            echo json_encode(['success' => false, 'msg' => 'Missing required fields']);
            return;
        }
        
        $order_id = $data['order_id'];
        $rating = $data['rating'];
        $comments = isset($data['comments']) ? $data['comments'] : '';
        
        // Verify order belongs to customer and exists
        $sql = "SELECT * FROM orders WHERE id = :order_id AND customer_id = :customer_id";
        $stmt = $conn->prepare($sql);
        $stmt->bindParam(':order_id', $order_id, PDO::PARAM_INT);
        $stmt->bindParam(':customer_id', $customer_id, PDO::PARAM_INT);
        $stmt->execute();
        
        $order = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$order) {
            echo json_encode(['success' => false, 'msg' => 'Order not found or does not belong to you']);
            return;
        }
        
        // Check if feedback already exists for this order
        $sql = "SELECT * FROM feedback WHERE order_id = :order_id";
        $stmt = $conn->prepare($sql);
        $stmt->bindParam(':order_id', $order_id, PDO::PARAM_INT);
        $stmt->execute();
        
        if ($stmt->rowCount() > 0) {
            echo json_encode(['success' => false, 'msg' => 'Feedback already submitted for this order']);
            return;
        }
        
        // Insert feedback
        $sql = "INSERT INTO feedback 
                (customer_id, order_id, rating, comments) 
                VALUES (:customer_id, :order_id, :rating, :comments)";
        $stmt = $conn->prepare($sql);
        $stmt->bindParam(':customer_id', $customer_id, PDO::PARAM_INT);
        $stmt->bindParam(':order_id', $order_id, PDO::PARAM_INT);
        $stmt->bindParam(':rating', $rating, PDO::PARAM_INT);
        $stmt->bindParam(':comments', $comments, PDO::PARAM_STR);
        $stmt->execute();
        
        $feedback_id = $conn->lastInsertId();
        
        // The after_feedback_insert trigger will handle:
        // 1. Adding loyalty points to the customer
        // 2. Creating a loyalty transaction record
        
        // Get updated loyalty points balance
        $sql = "SELECT * FROM loyalty_points WHERE customer_id = :customer_id";
        $stmt = $conn->prepare($sql);
        $stmt->bindParam(':customer_id', $customer_id, PDO::PARAM_INT);
        $stmt->execute();
        
        $loyalty_points = $stmt->fetch(PDO::FETCH_ASSOC);
        
        // Commit transaction
        $conn->commit();
        
        echo json_encode([
            'success' => true, 
            'msg' => 'Feedback submitted successfully',
            'feedback_id' => $feedback_id,
            'points_earned' => 10,
            'new_balance' => $loyalty_points['balance']
        ]);
    } catch (PDOException $e) {
        // Rollback transaction on error
        $conn->rollBack();
        logError("Database error in submitFeedback: " . $e->getMessage());
        echo json_encode(['success' => false, 'msg' => 'Database error']);
    }
}
