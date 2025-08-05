-- Feedback Database Table

-- Table for storing customer feedback on orders
CREATE TABLE IF NOT EXISTS feedback (
    id INT AUTO_INCREMENT PRIMARY KEY,
    customer_id INT NOT NULL,
    order_id INT NOT NULL,
    rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comments TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
    UNIQUE KEY (order_id) -- Ensure only one feedback per order
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Add an endpoint to the orders API to get recent orders eligible for feedback
-- This will be implemented in the api_orders.php file

-- Add a trigger to update order status when feedback is submitted
DELIMITER //
CREATE TRIGGER IF NOT EXISTS after_feedback_update_order
AFTER INSERT ON feedback
FOR EACH ROW
BEGIN
    -- Update the order to mark it as having received feedback
    -- This could be a new column in the orders table or a status update
    -- For now, we'll just add a comment to the order notes
    UPDATE orders
    SET notes = CONCAT(IFNULL(notes, ''), ' [Feedback received: ', NEW.rating, ' stars]')
    WHERE id = NEW.order_id;
END//
DELIMITER ;
