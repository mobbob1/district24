<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization");
header("Content-Type: application/json");

// Handle preflight OPTIONS request
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Include database connection
require_once 'db_connect.php';

// Mnotify API configuration
$mnotify_api_key = "YOUR_MNOTIFY_API_KEY"; // Replace with actual API key
$mnotify_url = "https://api.mnotify.com/api/sms/quick";

/**
 * Send SMS via Mnotify API
 * 
 * @param string $recipient Phone number(s) to send SMS to (comma separated)
 * @param string $message Message content
 * @param string $sender_id Sender ID (must be registered with Mnotify)
 * @return array API response
 */
function sendSMS($recipient, $message, $sender_id = "DISTRICT24") {
    global $mnotify_api_key, $mnotify_url;
    
    $data = [
        'recipient' => $recipient,
        'sender' => $sender_id,
        'message' => $message,
        'is_schedule' => false,
        'schedule_date' => ''
    ];
    
    $ch = curl_init();
    curl_setopt($ch, CURLOPT_URL, $mnotify_url);
    curl_setopt($ch, CURLOPT_POST, 1);
    curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
    curl_setopt($ch, CURLOPT_HTTPHEADER, [
        'Content-Type: application/json',
        'Authorization: ' . $mnotify_api_key
    ]);
    
    $response = curl_exec($ch);
    $err = curl_error($ch);
    curl_close($ch);
    
    if ($err) {
        return ['success' => false, 'message' => 'cURL Error: ' . $err];
    }
    
    return json_decode($response, true);
}

/**
 * Log SMS campaign details to database
 */
function logSMSCampaign($title, $message, $recipients, $recipient_count, $status, $response) {
    global $pdo;
    
    try {
        $stmt = $pdo->prepare("
            INSERT INTO sms_campaigns (title, message, recipients, recipient_count, status, api_response, created_at)
            VALUES (?, ?, ?, ?, ?, ?, NOW())
        ");
        
        $stmt->execute([
            $title,
            $message,
            $recipients,
            $recipient_count,
            $status,
            json_encode($response)
        ]);
        
        return $pdo->lastInsertId();
    } catch (PDOException $e) {
        return false;
    }
}

// Handle GET request - retrieve SMS campaigns
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    try {
        if (isset($_GET['id'])) {
            // Get specific campaign
            $stmt = $pdo->prepare("SELECT * FROM sms_campaigns WHERE id = ?");
            $stmt->execute([$_GET['id']]);
            $campaign = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if ($campaign) {
                echo json_encode(['success' => true, 'campaign' => $campaign]);
            } else {
                echo json_encode(['success' => false, 'message' => 'Campaign not found']);
            }
        } else {
            // Get all campaigns
            $stmt = $pdo->prepare("SELECT * FROM sms_campaigns ORDER BY created_at DESC");
            $stmt->execute();
            $campaigns = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo json_encode(['success' => true, 'campaigns' => $campaigns]);
        }
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Database error: ' . $e->getMessage()]);
    }
}

// Handle POST request - send SMS
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    // Get JSON data
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (!$data) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid request data']);
        exit();
    }
    
    // Validate required fields
    if (empty($data['message'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Message is required']);
        exit();
    }
    
    if (empty($data['title'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Campaign title is required']);
        exit();
    }
    
    try {
        $recipients = [];
        $recipient_numbers = '';
        
        // Check if we're sending to specific customers or all
        if (!empty($data['customer_ids']) && is_array($data['customer_ids'])) {
            // Send to specific customers
            $placeholders = str_repeat('?,', count($data['customer_ids']) - 1) . '?';
            $stmt = $pdo->prepare("SELECT phone FROM customers WHERE id IN ($placeholders)");
            $stmt->execute($data['customer_ids']);
            
            while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                $recipients[] = $row['phone'];
            }
        } else {
            // Send to all customers
            $stmt = $pdo->prepare("SELECT phone FROM customers");
            $stmt->execute();
            
            while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
                $recipients[] = $row['phone'];
            }
        }
        
        // If no recipients, return error
        if (empty($recipients)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'No recipients found']);
            exit();
        }
        
        // Format recipient numbers for Mnotify (comma separated)
        $recipient_numbers = implode(',', $recipients);
        
        // Set sender ID if provided
        $sender_id = !empty($data['sender_id']) ? $data['sender_id'] : 'DISTRICT24';
        
        // Send SMS
        $response = sendSMS($recipient_numbers, $data['message'], $sender_id);
        
        // Determine status
        $status = isset($response['status']) && $response['status'] === 'success' ? 'sent' : 'failed';
        
        // Log campaign
        $campaign_id = logSMSCampaign(
            $data['title'],
            $data['message'],
            $recipient_numbers,
            count($recipients),
            $status,
            $response
        );
        
        if ($status === 'sent') {
            echo json_encode([
                'success' => true, 
                'message' => 'SMS sent successfully',
                'recipients' => count($recipients),
                'campaign_id' => $campaign_id,
                'response' => $response
            ]);
        } else {
            http_response_code(500);
            echo json_encode([
                'success' => false, 
                'message' => 'Failed to send SMS',
                'response' => $response
            ]);
        }
        
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Database error: ' . $e->getMessage()]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => 'Error: ' . $e->getMessage()]);
    }
}
?>
