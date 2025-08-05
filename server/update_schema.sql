-- Add created_by column to orders table
ALTER TABLE orders ADD COLUMN created_by INT NULL;

-- Add foreign key constraint to link to users table
ALTER TABLE orders ADD CONSTRAINT fk_orders_users 
FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;

-- Add created_by column to customers table
ALTER TABLE customers ADD COLUMN created_by INT NULL;

-- Add foreign key constraint to link to users table
ALTER TABLE customers ADD CONSTRAINT fk_customers_users 
FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;
