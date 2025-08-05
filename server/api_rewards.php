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
$protected_actions = ['list', 'transactions', 'redeem'];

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
    $log_file = 'rewards_api_errors.log';
    $timestamp = date('Y-m-d H:i:s');
    file_put_contents($log_file, "[$timestamp] $message" . PHP_EOL, FILE_APPEND);
}

// Handle different actions
switch ($action) {
    case 'list':
        // Get list of available rewards
        getAvailableRewards($conn);
        break;
        
    case 'transactions':
        // Get loyalty transactions for a customer
        getLoyaltyTransactions($conn, $customer_id);
        break;
        
    case 'redeem':
        // Redeem points for a reward
        redeemReward($conn, $customer_id);
        break;
        
    default:
        echo json_encode(['success' => false, 'msg' => 'Invalid action']);
        break;
}

/**
 * Get list of available rewards
 */
function getAvailableRewards($conn) {
    try {
        $sql = "SELECT * FROM rewards WHERE is_active = 1 ORDER BY points_required ASC";
        $stmt = $conn->prepare($sql);
        $stmt->execute();
        
        $rewards = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        echo json_encode(['success' => true, 'rewards' => $rewards]);
    } catch (PDOException $e) {
        logError("Database error in getAvailableRewards: " . $e->getMessage());
        echo json_encode(['success' => false, 'msg' => 'Database error']);
    }
}

/**
 * Get loyalty transactions for a customer
 */
function getLoyaltyTransactions($conn, $customer_id) {
    try {
        $sql = "SELECT * FROM loyalty_transactions 
                WHERE customer_id = :customer_id 
                ORDER BY created_at DESC";
        $stmt = $conn->prepare($sql);
        $stmt->bindParam(':customer_id', $customer_id, PDO::PARAM_INT);
        $stmt->execute();
        
        $transactions = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        echo json_encode(['success' => true, 'transactions' => $transactions]);
    } catch (PDOException $e) {
        logError("Database error in getLoyaltyTransactions: " . $e->getMessage());
        echo json_encode(['success' => false, 'msg' => 'Database error']);
    }
}

/**
 * Redeem points for a reward
 */
function redeemReward($conn, $customer_id) {
    // Start transaction
    $conn->beginTransaction();
    
    try {
        // Get request data
        $data = json_decode(file_get_contents('php://input'), true);
        
        if (!isset($data['reward_id']) || !isset($data['points'])) {
            echo json_encode(['success' => false, 'msg' => 'Missing required fields']);
            return;
        }
        
        $reward_id = $data['reward_id'];
        $points = $data['points'];
        
        // Verify reward exists and is active
        $sql = "SELECT * FROM rewards WHERE id = :reward_id AND is_active = 1";
        $stmt = $conn->prepare($sql);
        $stmt->bindParam(':reward_id', $reward_id, PDO::PARAM_INT);
        $stmt->execute();
        
        $reward = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$reward) {
            echo json_encode(['success' => false, 'msg' => 'Reward not found or inactive']);
            return;
        }
        
        // Verify points match the reward requirement
        if ($points != $reward['points_required']) {
            echo json_encode(['success' => false, 'msg' => 'Points mismatch']);
            return;
        }
        
        // Check if customer has enough points
        $sql = "SELECT * FROM loyalty_points WHERE customer_id = :customer_id";
        $stmt = $conn->prepare($sql);
        $stmt->bindParam(':customer_id', $customer_id, PDO::PARAM_INT);
        $stmt->execute();
        
        $loyalty_points = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if (!$loyalty_points || $loyalty_points['balance'] < $points) {
            echo json_encode(['success' => false, 'msg' => 'Insufficient points']);
            return;
        }
        
        // Update loyalty points balance
        $new_balance = $loyalty_points['balance'] - $points;
        $new_total_redeemed = $loyalty_points['total_redeemed'] + $points;
        
        $sql = "UPDATE loyalty_points 
                SET balance = :balance, total_redeemed = :total_redeemed 
                WHERE customer_id = :customer_id";
        $stmt = $conn->prepare($sql);
        $stmt->bindParam(':balance', $new_balance, PDO::PARAM_INT);
        $stmt->bindParam(':total_redeemed', $new_total_redeemed, PDO::PARAM_INT);
        $stmt->bindParam(':customer_id', $customer_id, PDO::PARAM_INT);
        $stmt->execute();
        
        // Record transaction
        $sql = "INSERT INTO loyalty_transactions 
                (customer_id, type, points, description) 
                VALUES (:customer_id, 'redemption', :points, :description)";
        $stmt = $conn->prepare($sql);
        $description = "Redeemed: " . $reward['name'];
        $stmt->bindParam(':customer_id', $customer_id, PDO::PARAM_INT);
        $stmt->bindParam(':points', $points, PDO::PARAM_INT);
        $stmt->bindParam(':description', $description, PDO::PARAM_STR);
        $stmt->execute();
        
        $transaction_id = $conn->lastInsertId();
        
        // Commit transaction
        $conn->commit();
        
        echo json_encode([
            'success' => true, 
            'msg' => 'Reward redeemed successfully', 
            'transaction_id' => $transaction_id,
            'new_balance' => $new_balance
        ]);
    } catch (PDOException $e) {
        // Rollback transaction on error
        $conn->rollBack();
        logError("Database error in redeemReward: " . $e->getMessage());
        echo json_encode(['success' => false, 'msg' => 'Database error']);
    }
}
