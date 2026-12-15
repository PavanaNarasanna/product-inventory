-- ============================================================
-- Product Inventory — MySQL Schema
-- Run this once to create the database and seed data
-- ============================================================

CREATE DATABASE IF NOT EXISTS inventory_db
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE inventory_db;

-- ── Categories ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS categories (
    id          BIGINT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(255),
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ── Products ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS products (
    id           BIGINT AUTO_INCREMENT PRIMARY KEY,
    name         VARCHAR(150) NOT NULL,
    description  TEXT,
    price        DECIMAL(10,2) NOT NULL,
    stock        INT NOT NULL DEFAULT 0,
    sku          VARCHAR(50) UNIQUE,
    category_id  BIGINT,
    created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_product_category FOREIGN KEY (category_id)
        REFERENCES categories(id) ON DELETE SET NULL
);

-- ── Seed Data ────────────────────────────────────────────────
INSERT IGNORE INTO categories (name, description) VALUES
    ('Electronics',  'Electronic gadgets and devices'),
    ('Clothing',     'Apparel and fashion items'),
    ('Food',         'Grocery and food products'),
    ('Furniture',    'Home and office furniture'),
    ('Books',        'Books and educational material');

INSERT IGNORE INTO products (name, description, price, stock, sku, category_id) VALUES
    ('Wireless Mouse',    'Bluetooth mouse, ergonomic design',  29.99,  150, 'ELEC-001', 1),
    ('Mechanical Keyboard','RGB backlit mechanical keyboard',   79.99,   80, 'ELEC-002', 1),
    ('Office Chair',      'Adjustable lumbar support chair',   249.99,  30, 'FURN-001', 4),
    ('Spring T-Shirt',    'Cotton crew-neck t-shirt',           19.99, 200, 'CLTH-001', 2),
    ('Java Programming',  'Effective Java — 3rd Edition',       45.00,  60, 'BOOK-001', 5);
