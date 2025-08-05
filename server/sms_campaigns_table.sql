-- Create SMS campaigns table
CREATE TABLE IF NOT EXISTS `sms_campaigns` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `title` varchar(255) NOT NULL,
  `message` text NOT NULL,
  `recipients` text NOT NULL,
  `recipient_count` int(11) NOT NULL DEFAULT 0,
  `status` enum('pending', 'sent', 'failed') NOT NULL DEFAULT 'pending',
  `api_response` text DEFAULT NULL,
  `created_at` datetime NOT NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Create SMS templates table for storing reusable templates
CREATE TABLE IF NOT EXISTS `sms_templates` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `content` text NOT NULL,
  `created_at` datetime NOT NULL,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Insert some sample SMS templates
INSERT INTO `sms_templates` (`name`, `content`, `created_at`) VALUES
('Welcome Message', 'Welcome to District 24 Restaurant! Thank you for registering with us. Show this SMS to get 10% off on your first order.', NOW()),
('New Menu Alert', 'District 24 Restaurant has updated our menu! Check out our new dishes at [website]. Use code NEWMENU for 5% off your next order.', NOW()),
('Special Discount', 'Special offer for our valued customers! Get 15% off on all orders this weekend. Use promo code WEEKEND15 when ordering.', NOW()),
('Holiday Greetings', 'District 24 Restaurant wishes you happy holidays! We are open during the festive season with special holiday menu items.', NOW());
