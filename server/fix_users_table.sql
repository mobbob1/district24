-- Fix users table issues

-- 1. Add last_login column if it doesn't exist
ALTER TABLE `users` ADD COLUMN IF NOT EXISTS `last_login` datetime DEFAULT NULL;

-- 2. Update admin password to correct hash for 'admin123'
-- Using PHP's default bcrypt hash for 'admin123'
UPDATE `users` 
SET `password` = '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi' 
WHERE `username` = 'admin';
