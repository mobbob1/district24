<?php
// Test script for user management API endpoints
header('Content-Type: text/html');

// Configuration
$base_url = 'http://localhost/district24/server';
$admin_credentials = [
    'username' => 'admin',
    'password' => 'admin123'
];

// Helper function to make API requests
function makeRequest($url, $method = 'GET', $data = null, $token = null) {
    $ch = curl_init();
    
    $headers = ['Content-Type: application/json'];
    if ($token) {
        $headers[] = "Authorization: Bearer $token";
    }
    
    curl_setopt($ch, CURLOPT_URL, $url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
    
    if ($method === 'POST') {
        curl_setopt($ch, CURLOPT_POST, true);
        if ($data) {
            curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
        }
    } elseif ($method === 'PUT') {
        curl_setopt($ch, CURLOPT_CUSTOMREQUEST, 'PUT');
        if ($data) {
            curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data));
        }
    } elseif ($method === 'DELETE') {
        curl_setopt($ch, CURLOPT_CUSTOMREQUEST, 'DELETE');
    }
    
    $response = curl_exec($ch);
    $http_code = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);
    
    return [
        'status' => $http_code,
        'response' => json_decode($response, true)
    ];
}

// Output helper
function outputResult($title, $result) {
    echo "<h3>$title</h3>";
    echo "<p>Status Code: {$result['status']}</p>";
    echo "<pre>" . print_r($result['response'], true) . "</pre>";
    echo "<hr>";
}

// Start tests
echo "<h1>User Management API Test</h1>";

// Test 1: Login as admin
echo "<h2>1. Authentication Tests</h2>";
$login_result = makeRequest("$base_url/api_auth.php?endpoint=login", 'POST', $admin_credentials);
outputResult("1.1 Admin Login", $login_result);

if ($login_result['status'] !== 200 || !isset($login_result['response']['data']['token'])) {
    die("Login failed, cannot continue tests");
}

$token = $login_result['response']['data']['token'];

// Test 2: Verify token
$verify_result = makeRequest("$base_url/api_auth.php?endpoint=verify", 'GET', null, $token);
outputResult("1.2 Verify Token", $verify_result);

// Test 3: Get all users
echo "<h2>2. User Management Tests</h2>";
$users_result = makeRequest("$base_url/api_users.php", 'GET', null, $token);
outputResult("2.1 Get All Users", $users_result);

// Test 4: Create a new user
$new_user = [
    'username' => 'testuser_' . time(),
    'password' => 'password123',
    'full_name' => 'Test User',
    'email' => 'test' . time() . '@example.com',
    'phone' => '1234567890',
    'role' => 'attendant'
];

$create_user_result = makeRequest("$base_url/api_users.php", 'POST', $new_user, $token);
outputResult("2.2 Create New User", $create_user_result);

if ($create_user_result['status'] === 200 && isset($create_user_result['response']['user_id'])) {
    $user_id = $create_user_result['response']['user_id'];
    
    // Test 5: Get user by ID
    $get_user_result = makeRequest("$base_url/api_users.php?id=$user_id", 'GET', null, $token);
    outputResult("2.3 Get User by ID", $get_user_result);
    
    // Test 6: Update user
    $update_data = [
        'full_name' => 'Updated Test User',
        'email' => 'updated' . time() . '@example.com',
        'role' => 'manager'
    ];
    
    $update_user_result = makeRequest("$base_url/api_users.php?id=$user_id", 'PUT', $update_data, $token);
    outputResult("2.4 Update User", $update_user_result);
    
    // Test 7: Reset password
    $reset_password_result = makeRequest("$base_url/api_users.php?id=$user_id&endpoint=reset-password", 'PUT', ['password' => 'newpassword123'], $token);
    outputResult("2.5 Reset User Password", $reset_password_result);
    
    // Test 8: Delete user
    $delete_user_result = makeRequest("$base_url/api_users.php?id=$user_id", 'DELETE', null, $token);
    outputResult("2.6 Delete User", $delete_user_result);
}

echo "<h2>Test Complete</h2>";
?>
