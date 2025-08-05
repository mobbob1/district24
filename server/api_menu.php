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

// Check if connection was successful
if (!$conn) {
    http_response_code(500); // Internal Server Error
    echo json_encode(['success' => false, 'msg' => 'Database connection failed']);
    exit();
}

// Route the request based on the HTTP method
$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        // Get menu items
        handleGetRequest();
        break;
    case 'POST':
        // Create a new menu item
        handlePostRequest();
        break;
    case 'PUT':
        // Update a menu item
        handlePutRequest();
        break;
    case 'DELETE':
        // Delete a menu item
        handleDeleteRequest();
        break;
    default:
        http_response_code(405); // Method Not Allowed
        echo json_encode(['success' => false, 'msg' => 'Method not allowed']);
        break;
}

// Close the database connection
closeConnection();

// Handle GET requests (retrieve menu items)
function handleGetRequest() {
    global $conn;
    
    // Check if a specific category ID is provided
    if (isset($_GET['category_id'])) {
        $categoryId = $_GET['category_id'];
        
        try {
            $stmt = $conn->prepare("SELECT * FROM menu_items WHERE category_id = :category_id AND is_available = 1 ORDER BY name");
            $stmt->bindParam(':category_id', $categoryId);
            $stmt->execute();
            $items = $stmt->fetchAll();
            
            http_response_code(200);
            echo json_encode(['success' => true, 'data' => $items]);
            
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'msg' => 'Error retrieving menu items']);
        }
    }
    // Check if a specific item ID is provided
    else if (isset($_GET['id'])) {
        $itemId = $_GET['id'];
        
        try {
            $stmt = $conn->prepare("SELECT * FROM menu_items WHERE id = :id");
            $stmt->bindParam(':id', $itemId);
            $stmt->execute();
            $item = $stmt->fetch();
            
            if (!$item) {
                http_response_code(404);
                echo json_encode(['success' => false, 'msg' => 'Menu item not found']);
                return;
            }
            
            http_response_code(200);
            echo json_encode(['success' => true, 'data' => $item]);
            
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'msg' => 'Error retrieving menu item']);
        }
    }
    // If no specific ID is provided, return all menu items
    else {
        try {
            // First get all categories
            if (isset($_GET['categories'])) {
                $stmt = $conn->prepare("SELECT * FROM menu_categories ORDER BY display_order");
                $stmt->execute();
                $categories = $stmt->fetchAll();
                
                http_response_code(200);
                echo json_encode(['success' => true, 'data' => $categories]);
                return;
            }
            
            // Get all menu items
            $stmt = $conn->prepare("SELECT * FROM menu_items WHERE is_available = 1 ORDER BY name");
            $stmt->execute();
            $items = $stmt->fetchAll();
            
            http_response_code(200);
            echo json_encode(['success' => true, 'data' => $items]);
            
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'msg' => 'Error retrieving menu items']);
        }
    }
}

// Handle POST requests (create new menu item)
function handlePostRequest() {
    global $conn;
    
    // Get POST data
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (!$data) {
        http_response_code(400); // Bad Request
        echo json_encode(['success' => false, 'msg' => 'Invalid data format']);
        return;
    }
    
    // Check if creating a category or an item
    if (isset($data['is_category']) && $data['is_category']) {
        // Create a new menu category
        if (!isset($data['name']) || empty($data['name'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'msg' => 'Category name is required']);
            return;
        }
        
        try {
            $stmt = $conn->prepare("INSERT INTO menu_categories (name, description, display_order) VALUES (:name, :description, :display_order)");
            $stmt->bindParam(':name', $data['name']);
            $stmt->bindParam(':description', $data['description'] ?? '');
            $stmt->bindParam(':display_order', $data['display_order'] ?? 0);
            $stmt->execute();
            
            $categoryId = $conn->lastInsertId();
            
            http_response_code(201); // Created
            echo json_encode(['success' => true, 'msg' => 'Category created successfully', 'data' => ['id' => $categoryId]]);
            
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'msg' => 'Error creating category']);
        }
    } else {
        // Create a new menu item
        if (!isset($data['name']) || empty($data['name']) || !isset($data['price'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'msg' => 'Name and price are required']);
            return;
        }
        
        try {
            $stmt = $conn->prepare("INSERT INTO menu_items (name, description, price, category_id, is_available) VALUES (:name, :description, :price, :category_id, :is_available)");
            $stmt->bindParam(':name', $data['name']);
            $stmt->bindParam(':description', $data['description'] ?? '');
            $stmt->bindParam(':price', $data['price']);
            $stmt->bindParam(':category_id', $data['category_id'] ?? null);
            $stmt->bindParam(':is_available', $data['is_available'] ?? 1);
            $stmt->execute();
            
            $itemId = $conn->lastInsertId();
            
            http_response_code(201); // Created
            echo json_encode(['success' => true, 'msg' => 'Menu item created successfully', 'data' => ['id' => $itemId]]);
            
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'msg' => 'Error creating menu item']);
        }
    }
}

// Handle PUT requests (update menu item)
function handlePutRequest() {
    global $conn;
    
    // Check if an ID is provided
    if (!isset($_GET['id'])) {
        http_response_code(400); // Bad Request
        echo json_encode(['success' => false, 'msg' => 'Item ID is required']);
        return;
    }
    
    $itemId = $_GET['id'];
    
    // Get PUT data
    $data = json_decode(file_get_contents('php://input'), true);
    
    if (!$data) {
        http_response_code(400); // Bad Request
        echo json_encode(['success' => false, 'msg' => 'Invalid data format']);
        return;
    }
    
    // Check if updating availability only
    if (isset($_GET['toggle_availability'])) {
        try {
            $stmt = $conn->prepare("UPDATE menu_items SET is_available = NOT is_available WHERE id = :id");
            $stmt->bindParam(':id', $itemId);
            $stmt->execute();
            
            // Get the updated item
            $stmt = $conn->prepare("SELECT * FROM menu_items WHERE id = :id");
            $stmt->bindParam(':id', $itemId);
            $stmt->execute();
            $item = $stmt->fetch();
            
            http_response_code(200);
            echo json_encode(['success' => true, 'msg' => 'Availability updated', 'data' => $item]);
            
        } catch (PDOException $e) {
            http_response_code(500);
            echo json_encode(['success' => false, 'msg' => 'Error updating availability']);
        }
        
        return;
    }
    
    // Update menu item
    try {
        // Build the update query based on provided fields
        $updateFields = [];
        $params = [':id' => $itemId];
        
        if (isset($data['name'])) {
            $updateFields[] = "name = :name";
            $params[':name'] = $data['name'];
        }
        
        if (isset($data['description'])) {
            $updateFields[] = "description = :description";
            $params[':description'] = $data['description'];
        }
        
        if (isset($data['price'])) {
            $updateFields[] = "price = :price";
            $params[':price'] = $data['price'];
        }
        
        if (isset($data['category_id'])) {
            $updateFields[] = "category_id = :category_id";
            $params[':category_id'] = $data['category_id'];
        }
        
        if (isset($data['is_available'])) {
            $updateFields[] = "is_available = :is_available";
            $params[':is_available'] = $data['is_available'];
        }
        
        if (empty($updateFields)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'msg' => 'No fields to update']);
            return;
        }
        
        $query = "UPDATE menu_items SET " . implode(", ", $updateFields) . " WHERE id = :id";
        $stmt = $conn->prepare($query);
        
        foreach ($params as $key => $value) {
            $stmt->bindValue($key, $value);
        }
        
        $stmt->execute();
        
        // Get the updated item
        $stmt = $conn->prepare("SELECT * FROM menu_items WHERE id = :id");
        $stmt->bindParam(':id', $itemId);
        $stmt->execute();
        $item = $stmt->fetch();
        
        http_response_code(200);
        echo json_encode(['success' => true, 'msg' => 'Menu item updated successfully', 'data' => $item]);
        
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'msg' => 'Error updating menu item']);
    }
}

// Handle DELETE requests (delete menu item)
function handleDeleteRequest() {
    global $conn;
    
    // Check if an ID is provided
    if (!isset($_GET['id'])) {
        http_response_code(400); // Bad Request
        echo json_encode(['success' => false, 'msg' => 'Item ID is required']);
        return;
    }
    
    $itemId = $_GET['id'];
    
    try {
        // Check if item exists
        $stmt = $conn->prepare("SELECT * FROM menu_items WHERE id = :id");
        $stmt->bindParam(':id', $itemId);
        $stmt->execute();
        $item = $stmt->fetch();
        
        if (!$item) {
            http_response_code(404);
            echo json_encode(['success' => false, 'msg' => 'Menu item not found']);
            return;
        }
        
        // Delete the item
        $stmt = $conn->prepare("DELETE FROM menu_items WHERE id = :id");
        $stmt->bindParam(':id', $itemId);
        $stmt->execute();
        
        http_response_code(200);
        echo json_encode(['success' => true, 'msg' => 'Menu item deleted successfully']);
        
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'msg' => 'Error deleting menu item']);
    }
}
