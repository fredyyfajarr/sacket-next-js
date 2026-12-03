-- =============================================================================
-- SACKET - Sistem Informasi Pemesanan Tiket Online
-- PostgreSQL Schema & Initial Seed Data (Compatible with Neon / PostgreSQL 15+)
-- =============================================================================

-- Cleanup existing objects (optional for fresh import)
DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS promo_codes CASCADE;
DROP TABLE IF EXISTS ticket_categories CASCADE;
DROP TABLE IF EXISTS events CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS role_permissions CASCADE;
DROP TABLE IF EXISTS permissions CASCADE;
DROP TABLE IF EXISTS roles CASCADE;
DROP TYPE IF EXISTS "PromoType";
DROP TYPE IF EXISTS "OrderStatus";

-- Enums
CREATE TYPE "PromoType" AS ENUM ('fixed', 'percentage');
CREATE TYPE "OrderStatus" AS ENUM ('pending', 'paid', 'expired', 'canceled');

-- 1. Roles Table (RBAC)
CREATE TABLE roles (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    label VARCHAR(150) NOT NULL,
    description TEXT,
    is_system BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. Permissions Table (RBAC)
CREATE TABLE permissions (
    id SERIAL PRIMARY KEY,
    key VARCHAR(100) NOT NULL UNIQUE,
    label VARCHAR(150) NOT NULL,
    module VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 3. Role-Permissions Pivot Table (RBAC)
CREATE TABLE role_permissions (
    role_id INTEGER NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    permission_id INTEGER NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
    PRIMARY KEY (role_id, permission_id)
);

-- 4. Users Table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role_id INTEGER NOT NULL REFERENCES roles(id),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 5. Events Table
CREATE TABLE events (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(255) NOT NULL UNIQUE,
    description TEXT NOT NULL,
    location VARCHAR(255) NOT NULL,
    start_date TIMESTAMP(3) NOT NULL,
    end_date TIMESTAMP(3) NOT NULL,
    image TEXT,
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 6. Ticket Categories Table
CREATE TABLE ticket_categories (
    id SERIAL PRIMARY KEY,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    price INTEGER NOT NULL,
    stock INTEGER NOT NULL,
    sale_start_date TIMESTAMP(3),
    sale_end_date TIMESTAMP(3),
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 7. Promo Codes Table
CREATE TABLE promo_codes (
    id SERIAL PRIMARY KEY,
    code VARCHAR(100) NOT NULL UNIQUE,
    type "PromoType" NOT NULL,
    value INTEGER NOT NULL,
    max_uses INTEGER,
    uses INTEGER NOT NULL DEFAULT 0,
    expires_at TIMESTAMP(3),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 8. Orders Table
CREATE TABLE orders (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
    promo_code_id INTEGER REFERENCES promo_codes(id) ON DELETE SET NULL,
    order_number VARCHAR(100) NOT NULL UNIQUE,
    customer_name VARCHAR(255) NOT NULL,
    customer_email VARCHAR(255) NOT NULL,
    subtotal INTEGER NOT NULL,
    discount_amount INTEGER NOT NULL DEFAULT 0,
    total_price INTEGER NOT NULL,
    status "OrderStatus" NOT NULL DEFAULT 'pending',
    payment_method VARCHAR(100),
    snap_token VARCHAR(255),
    paid_at TIMESTAMP(3),
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 9. Order Items (Individual E-Tickets) Table
CREATE TABLE order_items (
    id SERIAL PRIMARY KEY,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    ticket_category_id INTEGER NOT NULL REFERENCES ticket_categories(id),
    quantity INTEGER NOT NULL DEFAULT 1,
    price INTEGER NOT NULL,
    unique_code VARCHAR(120) NOT NULL UNIQUE,
    checked_in_at TIMESTAMP(3),
    checked_in_by_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- =============================================================================
-- SEED DATA
-- =============================================================================

INSERT INTO roles (id, name, label, description, is_system) VALUES
(1, 'admin', 'Administrator', 'Akses penuh seluruh sistem manajemen event, transaksi, pengguna, dan RBAC', TRUE),
(2, 'scanner', 'Petugas Scanner', 'Petugas gate lapangan untuk memindai QR Code dan check-in tiket peserta', TRUE),
(3, 'user', 'Pembeli (Customer)', 'Pengguna umum untuk menjelajah event, membeli tiket, dan mengunduh E-Ticket', TRUE);

INSERT INTO permissions (id, key, label, module, description) VALUES
(1, 'dashboard.view', 'Lihat Dashboard & Statistik', 'Dashboard', 'Mengakses halaman ringkasan pendapatan dan grafik penjualan tiket'),
(2, 'events.manage', 'Kelola Event Konser (CRUD)', 'Events', 'Membuat, melihat, mengubah, dan menghapus data event konser'),
(3, 'categories.manage', 'Kelola Kategori Tiket (CRUD)', 'Categories', 'Membuat, mengubah harga/stok, dan menghapus kategori tiket'),
(4, 'promos.manage', 'Kelola Kode Promo (CRUD)', 'Promos', 'Membuat, mengubah, dan menghapus kode promo diskon'),
(5, 'orders.view_all', 'Lihat Semua Transaksi', 'Orders', 'Melihat seluruh transaksi pemesanan tiket dari semua pengguna'),
(6, 'orders.manage', 'Kelola Status Transaksi', 'Orders', 'Mengubah status pembayaran atau membatalkan/menghapus pesanan'),
(7, 'scanner.access', 'Akses QR Ticket Scanner', 'Scanner', 'Memindai QR Code dan melakukan check-in tiket di lokasi acara'),
(8, 'users.manage', 'Kelola Pengguna (CRUD)', 'Users', 'Membuat, mengubah, menetapkan role, dan menghapus pengguna'),
(9, 'rbac.manage', 'Kelola Role & Hak Akses (RBAC)', 'RBAC', 'Mengatur role dan matriks izin akses setiap role secara dinamis'),
(10, 'tickets.purchase', 'Beli & Unduh E-Ticket', 'Storefront', 'Melakukan pemesanan tiket, checkout, dan mengunduh E-Ticket PDF');

INSERT INTO role_permissions (role_id, permission_id) VALUES
(1, 1), (1, 2), (1, 3), (1, 4), (1, 5), (1, 6), (1, 7), (1, 8), (1, 9), (1, 10),
(2, 7), (2, 10),
(3, 10);

-- Demo Users (password for all accounts: password123)
INSERT INTO users (id, name, email, password_hash, role_id, is_active) VALUES
(1, 'Admin Sacket', 'admin@sacket.test', '$2b$10$hIu..VOqziO172BrjFxvsOoVprxdVwUFaa0ujXwjSa5t0oWSAEfIO', 1, TRUE),
(2, 'Petugas Gate 1', 'scanner@sacket.test', '$2b$10$hIu..VOqziO172BrjFxvsOoVprxdVwUFaa0ujXwjSa5t0oWSAEfIO', 2, TRUE),
(3, 'Fredy Customer', 'user@sacket.test', '$2b$10$hIu..VOqziO172BrjFxvsOoVprxdVwUFaa0ujXwjSa5t0oWSAEfIO', 3, TRUE);

INSERT INTO events (id, name, slug, description, location, start_date, end_date, image, is_featured) VALUES
(1, 'Jakarta Sonic Fest (Hari Ini)', 'jakarta-sonic-fest-2027', 'Festival musik lintas genre terbesar di Jakarta dengan 3 panggung spektakuler.', 'GBK Madya Stadium, Jakarta', CURRENT_DATE + TIME '10:00:00', CURRENT_DATE + TIME '23:59:00', '/images/event-1.jpg', TRUE),
(2, 'Bandung Indie Night Vol. 5', 'bandung-indie-night-vol-5', 'Malam penuh melodi hangat bersama band indie kebanggaan kota kembang.', 'Eldorado Dome, Bandung', '2027-03-06 18:30:00', '2027-03-06 23:00:00', '/images/event-2.jpg', TRUE),
(3, 'Senja Jazz & Soul Surabaya', 'senja-jazz-soul-surabaya', 'Alunan saksofon, piano akustik, dan vokal soul di tepi kawasan modern Surabaya.', 'Grand City Convention Hall, Surabaya', '2027-03-20 17:00:00', '2027-03-20 22:30:00', '/images/event-3.jpg', TRUE),
(4, 'Neon Electro Rave Bali', 'neon-electro-rave-bali', 'Pesta musik elektronik tepi pantai dengan deretan DJ internasional.', 'GWK Cultural Park, Bali', '2027-04-10 19:00:00', '2027-04-11 01:00:00', '/images/event-4.jpg', FALSE);

INSERT INTO ticket_categories (id, event_id, name, price, stock) VALUES
(1, 1, 'Early Bird Festival', 350000, 120),
(2, 1, 'Regular Standing', 500000, 250),
(3, 1, 'VIP Lounge + Fast Track', 950000, 60),
(4, 2, 'Presale 1', 175000, 100),
(5, 2, 'Normal Festival', 250000, 180),
(6, 3, 'Silver Seated', 275000, 90),
(7, 3, 'Gold Seated', 425000, 70),
(8, 4, 'General Admission', 400000, 300);

INSERT INTO promo_codes (id, code, type, value, max_uses, uses, expires_at, is_active) VALUES
(1, 'HEMAT20', 'percentage', 20, 100, 1, '2027-12-31 23:59:59', TRUE),
(2, 'DISKON50K', 'fixed', 50000, 50, 1, '2027-12-31 23:59:59', TRUE),
(3, 'FESTIVAL15', 'percentage', 15, 200, 0, '2027-12-31 23:59:59', TRUE);

INSERT INTO orders (id, user_id, event_id, promo_code_id, order_number, customer_name, customer_email, subtotal, discount_amount, total_price, status, payment_method, paid_at) VALUES
(1, 3, 1, 1, 'ORD-SACKET-1001', 'Fredy Customer', 'user@sacket.test', 1000000, 200000, 800000, 'paid', 'QRIS Simulator', CURRENT_TIMESTAMP),
(2, 3, 2, NULL, 'ORD-SACKET-1002', 'Fredy Customer', 'user@sacket.test', 350000, 0, 350000, 'paid', 'BCA Virtual Account', CURRENT_TIMESTAMP);

INSERT INTO order_items (id, order_id, ticket_category_id, quantity, price, unique_code) VALUES
(1, 1, 2, 1, 500000, 'TCK-1-1-1000'),
(2, 1, 2, 1, 500000, 'TCK-1-2-1137'),
(3, 2, 4, 1, 175000, 'TCK-2-1-1000'),
(4, 2, 4, 1, 175000, 'TCK-2-2-1137');

-- Reset sequences after explicit IDs
SELECT setval('roles_id_seq', COALESCE((SELECT MAX(id) FROM roles), 1));
SELECT setval('permissions_id_seq', COALESCE((SELECT MAX(id) FROM permissions), 1));
SELECT setval('users_id_seq', COALESCE((SELECT MAX(id) FROM users), 1));
SELECT setval('events_id_seq', COALESCE((SELECT MAX(id) FROM events), 1));
SELECT setval('ticket_categories_id_seq', COALESCE((SELECT MAX(id) FROM ticket_categories), 1));
SELECT setval('promo_codes_id_seq', COALESCE((SELECT MAX(id) FROM promo_codes), 1));
SELECT setval('orders_id_seq', COALESCE((SELECT MAX(id) FROM orders), 1));
SELECT setval('order_items_id_seq', COALESCE((SELECT MAX(id) FROM order_items), 1));
