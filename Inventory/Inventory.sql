CREATE DATABASE inventory_management;
USE inventory_management;
CREATE TABLE IF NOT EXISTS products (
    product_id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS locations (
    location_id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    address TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS product_movements (
    movement_id INTEGER PRIMARY KEY AUTO_INCREMENT,
    timestamp DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    product_id VARCHAR(50) NOT NULL,
    from_location VARCHAR(50) NULL, -- NULL for incoming stock from suppliers
    to_location VARCHAR(50) NULL,   -- NULL for outgoing stock (sales/disposal)
    quantity INTEGER NOT NULL CHECK (quantity > 0),

    -- MySQL doesn't support CASE expressions directly inside ENUM
    movement_type ENUM('INBOUND', 'OUTBOUND', 'TRANSFER') NOT NULL,

    notes TEXT,
    created_by VARCHAR(100),

    FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE,
    FOREIGN KEY (from_location) REFERENCES locations(location_id) ON DELETE SET NULL,
    FOREIGN KEY (to_location) REFERENCES locations(location_id) ON DELETE SET NULL
);


CREATE INDEX idx_movements_product ON product_movements(product_id);
CREATE INDEX idx_movements_timestamp ON product_movements(timestamp);
CREATE INDEX idx_movements_from_location ON product_movements(from_location);
CREATE INDEX idx_movements_to_location ON product_movements(to_location);
CREATE INDEX idx_movements_type ON product_movements(movement_type);
CREATE VIEW current_stock AS
SELECT 
    p.product_id,
    p.name as product_name,
    l.location_id,
    l.name as location_name,
    COALESCE(
        (SELECT SUM(quantity) FROM product_movements WHERE product_id = p.product_id AND to_location = l.location_id), 0
    ) - COALESCE(
        (SELECT SUM(quantity) FROM product_movements WHERE product_id = p.product_id AND from_location = l.location_id), 0
    ) as current_quantity
FROM products p
CROSS JOIN locations l
HAVING current_quantity >= 0;

INSERT INTO products (product_id, name, description) VALUES
('PROD-001', 'Laptop Computer', 'High-performance laptop for business use'),
('PROD-002', 'Wireless Mouse', 'Ergonomic wireless mouse'),
('PROD-003', 'Office Chair', 'Comfortable ergonomic office chair'),
('PROD-004', 'Monitor 24"', '24-inch LED monitor');

INSERT INTO locations (location_id, name, address) VALUES
('LOC-001', 'Main Warehouse', '123 Industrial Ave, City Center'),
('LOC-002', 'Retail Store', '456 Shopping St, Downtown'),
('LOC-003', 'Storage Room A', 'Building B, Floor 2');

INSERT INTO product_movements (product_id, to_location, quantity, notes) VALUES
('PROD-001', 'LOC-001', 50, 'Initial stock - Laptops'),
('PROD-002', 'LOC-001', 100, 'Initial stock - Mice'),
('PROD-003', 'LOC-001', 25, 'Initial stock - Chairs'),
('PROD-004', 'LOC-001', 30, 'Initial stock - Monitors');

INSERT INTO product_movements (product_id, from_location, to_location, quantity, notes) VALUES
('PROD-001', 'LOC-001', 'LOC-002', 10, 'Transfer to retail store'),
('PROD-002', 'LOC-001', 'LOC-002', 20, 'Transfer to retail store'),
('PROD-003', 'LOC-001', 'LOC-003', 5, 'Temporary storage');

INSERT INTO product_movements (product_id, from_location, quantity, notes) VALUES
('PROD-001', 'LOC-002', 2, 'Sold to customer'),
('PROD-002', 'LOC-002', 5, 'Sold to customer');
select * from products;

