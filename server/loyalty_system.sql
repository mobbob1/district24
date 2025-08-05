-- Loyalty System Database Tables

-- Table for tracking customer loyalty points
CREATE TABLE IF NOT EXISTS loyalty_points (
    id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT NOT NULL,
    balance INT NOT NULL DEFAULT 0,
    total_earned INT NOT NULL DEFAULT 0,
    total_redeemed INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
    UNIQUE KEY (customer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Table for tracking loyalty point transactions
CREATE TABLE IF NOT EXISTS loyalty_transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT NOT NULL,
    type ENUM('earned', 'redemption') NOT NULL,
    points INT NOT NULL,
    description VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Table for available rewards
CREATE TABLE IF NOT EXISTS rewards (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    points_required INT NOT NULL,
    is_active TINYINT(1) NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Insert some sample rewards
INSERT INTO rewards (name, description, points_required, is_active) VALUES
('Free Dessert', 'Enjoy a complimentary dessert of your choice with your next order', 100, 1),
('10% Discount', 'Get 10% off your next order', 200, 1),
('Free Appetizer', 'Enjoy a free appetizer with your next meal', 150, 1),
('Free Delivery', 'Get free delivery on your next order', 75, 1),
('VIP Dining Experience', 'Special VIP table reservation with complimentary wine', 500, 1);

-- Add a trigger to create loyalty_points record when a new customer is registered
DELIMITER //
CREATE TRIGGER IF NOT EXISTS after_customer_insert
AFTER INSERT ON customers
FOR EACH ROW
BEGIN
    INSERT INTO loyalty_points (customer_id, balance, total_earned, total_redeemed)
    VALUES (NEW.id, 0, 0, 0);
END//
DELIMITER ;

-- Add a trigger to update loyalty_points when a new order is placed
-- This assumes there's a points_earned column in the orders table
-- If not, you'll need to modify this trigger or add the column
DELIMITER //
CREATE TRIGGER IF NOT EXISTS after_order_insert
AFTER INSERT ON orders
FOR EACH ROW
BEGIN
    -- Calculate points (1 point per $1 spent)
    DECLARE points_earned INT;
    SET points_earned = FLOOR(NEW.total_amount);
    
    -- Update loyalty points
    UPDATE loyalty_points
    SET 
        balance = balance + points_earned,
        total_earned = total_earned + points_earned
    WHERE customer_id = NEW.customer_id;
    
    -- Record transaction
    INSERT INTO loyalty_transactions (customer_id, type, points, description)
    VALUES (NEW.customer_id, 'earned', points_earned, CONCAT('Points from Order #', NEW.order_number));
END//
DELIMITER ;

-- Add a trigger to update loyalty_points when feedback is submitted
-- This assumes there's a feedback table with customer_id and order_id columns
DELIMITER //
CREATE TRIGGER IF NOT EXISTS after_feedback_insert
AFTER INSERT ON feedback
FOR EACH ROW
BEGIN
    -- Award 10 points for submitting feedback
    UPDATE loyalty_points
    SET 
        balance = balance + 10,
        total_earned = total_earned + 10
    WHERE customer_id = NEW.customer_id;
    
    -- Record transaction
    INSERT INTO loyalty_transactions (customer_id, type, points, description)
    VALUES (NEW.customer_id, 'earned', 10, CONCAT('Feedback bonus for Order #', (SELECT order_number FROM orders WHERE id = NEW.order_id)));
END//
DELIMITER ;
